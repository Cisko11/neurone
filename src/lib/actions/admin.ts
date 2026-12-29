"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function requireAdmin(): Promise<{ supabase: Supabase; userId: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Non authentifié.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") throw new Error("Accès réservé aux administrateurs.");
  return { supabase, userId: user.id };
}

function text(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}
function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === "on" || fd.get(key) === "true";
}
function int(fd: FormData, key: string, fallback = 0): number {
  const n = Number(fd.get(key));
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}
function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "element";
}

type OptionInput = { label?: string; is_correct?: boolean };

function parseOptions(fd: FormData): { ok: true; options: { label: string; is_correct: boolean }[] } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text(fd, "options") || "[]");
  } catch {
    return { ok: false, error: "Propositions illisibles." };
  }
  if (!Array.isArray(raw)) return { ok: false, error: "Propositions illisibles." };
  const options = (raw as OptionInput[])
    .map((o) => ({ label: String(o.label ?? "").trim(), is_correct: Boolean(o.is_correct) }))
    .filter((o) => o.label.length > 0);
  if (options.length < 2) return { ok: false, error: "Il faut au moins deux propositions non vides." };
  if (options.length > 6) return { ok: false, error: "Six propositions au maximum." };
  if (options.filter((o) => o.is_correct).length !== 1)
    return { ok: false, error: "Définissez exactement une bonne réponse." };
  return { ok: true, options };
}

// ---------- CATÉGORIES ----------
export async function saveCategory(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const name = text(fd, "name");
  if (name.length < 2) return { error: "Le nom est obligatoire." };
  if (name.length > 60) return { error: "Le nom est limité à 60 caractères." };

  const payload = {
    name,
    description: text(fd, "description") || null,
    icon: text(fd, "icon") || null,
    image_url: text(fd, "image_url") || null,
    color: /^#[0-9a-fA-F]{6}$/.test(text(fd, "color")) ? text(fd, "color") : "#D9482B",
    sort_order: int(fd, "sort_order"),
    is_active: bool(fd, "is_active"),
  };

  if (id) {
    const { error } = await supabase.from("categories").update(payload).eq("id", id);
    if (error) return { error: "Enregistrement impossible : " + error.message };
  } else {
    const base = slugify(text(fd, "slug") || name);
    let slug = base;
    for (let attempt = 0; attempt < 5; attempt++) {
      const { error } = await supabase.from("categories").insert({ ...payload, slug });
      if (!error) {
        slug = "";
        break;
      }
      if (error.code !== "23505") return { error: "Création impossible : " + error.message };
      slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    }
    if (slug) return { error: "Impossible de générer un identifiant unique pour cette catégorie." };
  }
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  if (!id) return { success: `Catégorie « ${name} » créée.` };
  return { success: "Catégorie mise à jour." };
}

export async function deleteCategory(fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("categories").delete().eq("id", text(fd, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
}

// ---------- NIVEAUX ----------
export async function saveLevel(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const name = text(fd, "name");
  if (name.length < 2) return { error: "Le nom est obligatoire." };

  const requiredId = text(fd, "required_level_id") || null;
  if (id && requiredId === id) return { error: "Un niveau ne peut pas dépendre de lui-même." };

  if (id && requiredId) {
    const { data: all } = await supabase.from("levels").select("id, required_level_id");
    const parent = new Map((all ?? []).map((l) => [l.id, l.required_level_id as string | null]));
    let cursor: string | null = requiredId;
    let hops = 0;
    while (cursor && hops < 50) {
      if (cursor === id) return { error: "Dépendance circulaire : ce niveau dépendrait d'un niveau qui dépend de lui." };
      cursor = parent.get(cursor) ?? null;
      hops++;
    }
  }

  const payload = {
    name,
    description: text(fd, "description") || null,
    difficulty: Math.min(5, Math.max(1, int(fd, "difficulty", 1))),
    question_count: Math.min(50, Math.max(1, int(fd, "question_count", 10))),
    pass_score: Math.min(100, Math.max(0, int(fd, "pass_score", 70))),
    points_reward: Math.max(0, int(fd, "points_reward", 50)),
    reward_label: text(fd, "reward_label") || null,
    required_level_id: requiredId,
    sort_order: int(fd, "sort_order"),
    is_active: bool(fd, "is_active"),
  };

  const { error } = id
    ? await supabase.from("levels").update(payload).eq("id", id)
    : await supabase.from("levels").insert(payload);
  if (error) return { error: "Enregistrement impossible : " + error.message };

  revalidatePath("/admin/niveaux");
  revalidatePath("/", "layout");
  return { success: id ? "Niveau mis à jour." : `Niveau « ${name} » créé.` };
}

export async function deleteLevel(fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("levels").delete().eq("id", text(fd, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/niveaux");
  revalidatePath("/", "layout");
}

// ---------- QUESTIONS ----------
export async function saveQuestion(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const level_id = text(fd, "level_id");
  const prompt = text(fd, "prompt");
  if (!level_id) return { error: "Choisissez un niveau." };
  if (prompt.length < 5) return { error: "L'intitulé de la question est trop court." };

  const parsed = parseOptions(fd);
  if (!parsed.ok) return { error: parsed.error };

  const payload = {
    level_id,
    category_id: text(fd, "category_id") || null,
    prompt,
    explanation: text(fd, "explanation") || null,
    image_url: text(fd, "image_url") || null,
    difficulty: Math.min(5, Math.max(1, int(fd, "difficulty", 1))),
    is_active: bool(fd, "is_active"),
  };

  let questionId = id;
  if (id) {
    const { error } = await supabase.from("questions").update(payload).eq("id", id);
    if (error) return { error: "Enregistrement impossible : " + error.message };
    const { error: delError } = await supabase.from("question_options").delete().eq("question_id", id);
    if (delError) return { error: "Options non mises à jour : " + delError.message };
  } else {
    const { data, error } = await supabase.from("questions").insert(payload).select("id").single();
    if (error || !data) return { error: "Création impossible : " + (error?.message ?? "") };
    questionId = data.id;
  }

  const { error: optError } = await supabase.from("question_options").insert(
    parsed.options.map((o, i) => ({
      question_id: questionId,
      label: o.label,
      is_correct: o.is_correct,
      sort_order: i,
    })),
  );
  if (optError) return { error: "Question enregistrée, mais options en échec : " + optError.message };

  revalidatePath("/admin/questions");
  revalidatePath("/", "layout");
  redirect("/admin/questions?ok=1");
}

export async function deleteQuestion(fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("questions").delete().eq("id", text(fd, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/questions");
  revalidatePath("/", "layout");
}

export async function toggleQuestion(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const next = bool(fd, "next");
  const { error } = await supabase.from("questions").update({ is_active: next }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/questions");
  revalidatePath("/", "layout");
}

// ---------- TESTS DE RAISONNEMENT ----------
export async function saveTest(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const title = text(fd, "title");
  if (title.length < 2) return { error: "Le titre est obligatoire." };
  const duration = int(fd, "duration_seconds", 300);
  if (duration < 60 || duration > 7200) return { error: "La durée doit être comprise entre 60 et 7200 secondes (1 à 120 minutes)." };

  const payload = {
    title,
    description: text(fd, "description") || null,
    difficulty: Math.min(5, Math.max(1, int(fd, "difficulty", 1))),
    duration_seconds: duration,
    image_url: text(fd, "image_url") || null,
    sort_order: int(fd, "sort_order"),
    is_active: bool(fd, "is_active"),
  };
  const { error } = id
    ? await supabase.from("reasoning_tests").update(payload).eq("id", id)
    : await supabase.from("reasoning_tests").insert(payload);
  if (error) return { error: "Enregistrement impossible : " + error.message };
  revalidatePath("/admin/tests");
  revalidatePath("/", "layout");
  return { success: id ? "Test mis à jour." : `Test « ${title} » créé.` };
}

export async function deleteTest(fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("reasoning_tests").delete().eq("id", text(fd, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/tests");
  revalidatePath("/", "layout");
  redirect("/admin/tests");
}

export async function saveExercise(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const test_id = text(fd, "test_id");
  const prompt = text(fd, "prompt");
  if (!test_id) return { error: "Test introuvable." };
  if (prompt.length < 5) return { error: "L'énoncé est trop court." };

  const parsed = parseOptions(fd);
  if (!parsed.ok) return { error: parsed.error };

  const payload = {
    test_id,
    prompt,
    explanation: text(fd, "explanation") || null,
    image_url: text(fd, "image_url") || null,
    points: Math.max(1, int(fd, "points", 10)),
    sort_order: int(fd, "sort_order"),
  };

  let exerciseId = id;
  if (id) {
    const { error } = await supabase.from("reasoning_exercises").update(payload).eq("id", id);
    if (error) return { error: "Enregistrement impossible : " + error.message };
    const { error: delError } = await supabase.from("reasoning_options").delete().eq("exercise_id", id);
    if (delError) return { error: "Options non mises à jour : " + delError.message };
  } else {
    const { data, error } = await supabase.from("reasoning_exercises").insert(payload).select("id").single();
    if (error || !data) return { error: "Création impossible : " + (error?.message ?? "") };
    exerciseId = data.id;
  }

  const { error: optError } = await supabase.from("reasoning_options").insert(
    parsed.options.map((o, i) => ({
      exercise_id: exerciseId,
      label: o.label,
      is_correct: o.is_correct,
      sort_order: i,
    })),
  );
  if (optError) return { error: "Exercice enregistré, mais options en échec : " + optError.message };

  revalidatePath(`/admin/tests/${test_id}`);
  revalidatePath("/", "layout");
  return { success: id ? "Exercice mis à jour." : "Exercice ajouté." };
}

export async function deleteExercise(fd: FormData) {
  const { supabase } = await requireAdmin();
  const testId = text(fd, "test_id");
  const { error } = await supabase.from("reasoning_exercises").delete().eq("id", text(fd, "id"));
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/tests/${testId}`);
  revalidatePath("/", "layout");
}

// ---------- DÉFIS QUOTIDIENS ----------
export async function saveChallenge(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const day = text(fd, "day");
  const title = text(fd, "title");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Choisissez une date valide." };
  if (title.length < 2) return { error: "Le titre est obligatoire." };

  const payload = {
    day,
    title,
    description: text(fd, "description") || null,
    level_id: text(fd, "level_id") || null,
    category_id: text(fd, "category_id") || null,
    question_count: Math.min(30, Math.max(1, int(fd, "question_count", 5))),
    points_reward: Math.max(0, int(fd, "points_reward", 30)),
    is_active: bool(fd, "is_active"),
  };
  const { error } = id
    ? await supabase.from("daily_challenges").update(payload).eq("id", id)
    : await supabase.from("daily_challenges").insert(payload);
  if (error) {
    if (error.code === "23505") return { error: "Un défi existe déjà pour cette date." };
    return { error: "Enregistrement impossible : " + error.message };
  }
  revalidatePath("/admin/defis");
  revalidatePath("/", "layout");
  return { success: id ? "Défi mis à jour." : "Défi créé." };
}

export async function deleteChallenge(fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("daily_challenges").delete().eq("id", text(fd, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/defis");
  revalidatePath("/", "layout");
}

// ---------- UTILISATEURS ----------
export async function setUserRole(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase, userId } = await requireAdmin();
  const target = text(fd, "user_id");
  const role = text(fd, "role");
  if (role !== "user" && role !== "admin") return { error: "Rôle invalide." };
  if (target === userId && role !== "admin") return { error: "Vous ne pouvez pas retirer votre propre rôle administrateur." };
  const { error } = await supabase.from("profiles").update({ role }).eq("id", target);
  if (error) return { error: "Modification impossible : " + error.message };
  revalidatePath("/admin/utilisateurs");
  return { success: role === "admin" ? "Rôle administrateur accordé." : "Rôle utilisateur rétabli." };
}

export async function resetUserProgress(fd: FormData) {
  const { supabase } = await requireAdmin();
  const target = text(fd, "user_id");
  if (!target) throw new Error("Utilisateur introuvable.");
  await supabase.from("level_progress").delete().eq("user_id", target);
  await supabase.from("game_attempts").delete().eq("user_id", target);
  await supabase.from("test_attempts").delete().eq("user_id", target);
  await supabase.from("daily_completions").delete().eq("user_id", target);
  const { error } = await supabase.from("profiles").update({ total_points: 0 }).eq("id", target);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/utilisateurs");
  revalidatePath("/", "layout");
}

// ---------- CONTENU ET PARAMÈTRES ----------
const CONTENT_KEY_RE = /^[a-z][a-z0-9_]*\.[a-z0-9_]+$/;

export async function saveContent(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const rows: { key: string; value: string }[] = [];
  for (const [key, value] of fd.entries()) {
    if (typeof value !== "string") continue;
    if (!CONTENT_KEY_RE.test(key)) continue;
    rows.push({ key, value: value.trim() });
  }
  if (rows.length === 0) return { error: "Aucun texte à enregistrer." };

  const { error } = await supabase.from("site_content").upsert(rows, { onConflict: "key" });
  if (error) return { error: "Enregistrement impossible : " + error.message };
  revalidatePath("/", "layout");
  revalidatePath("/admin/contenu");
  return { success: `${rows.length} texte(s) enregistré(s).` };
}

export async function saveScoring(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { supabase } = await requireAdmin();
  const ppc = int(fd, "points_per_correct", 10);
  if (ppc < 0 || ppc > 1000) return { error: "Le nombre de points par bonne réponse doit être entre 0 et 1000." };
  const { error } = await supabase
    .from("game_settings")
    .upsert({ key: "scoring", value: { points_per_correct: ppc }, label: "Barème des points", updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) return { error: "Enregistrement impossible : " + error.message };
  revalidatePath("/admin/contenu");
  revalidatePath("/", "layout");
  return { success: "Paramètres du jeu enregistrés." };
}
