"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";

async function requireAdmin(): Promise<{ userId: string }> {
  const session = await getSession();
  if (!session) throw new Error("Non authentifié.");
  if (session.profile.role !== "admin") throw new Error("Accès réservé aux administrateurs.");
  return { userId: session.userId };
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
function errMessage(e: unknown): string {
  const err = e as { code?: string; message?: string };
  if (err.code === "23505") return "Cette valeur existe déjà.";
  return err.message ?? "Erreur inconnue.";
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
  await requireAdmin();
  const sql = getSql();
  const id = text(fd, "id");
  const name = text(fd, "name");
  if (name.length < 2) return { error: "Le nom est obligatoire." };
  if (name.length > 60) return { error: "Le nom est limité à 60 caractères." };

  const description = text(fd, "description") || null;
  const icon = text(fd, "icon") || null;
  const imageUrl = text(fd, "image_url") || null;
  const color = /^#[0-9a-fA-F]{6}$/.test(text(fd, "color")) ? text(fd, "color") : "#D9482B";
  const sortOrder = int(fd, "sort_order");
  const isActive = bool(fd, "is_active");

  try {
    if (id) {
      await sql`
        update public.categories
        set name = ${name}, description = ${description}, icon = ${icon}, image_url = ${imageUrl},
            color = ${color}, sort_order = ${sortOrder}, is_active = ${isActive}
        where id = ${id}::uuid`;
    } else {
      const base = slugify(text(fd, "slug") || name);
      let slug = base;
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          await sql`
            insert into public.categories (slug, name, description, icon, image_url, color, sort_order, is_active)
            values (${slug}, ${name}, ${description}, ${icon}, ${imageUrl}, ${color}, ${sortOrder}, ${isActive})`;
          slug = "";
          break;
        } catch (e) {
          if ((e as { code?: string }).code !== "23505") throw e;
          slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
        }
      }
      if (slug) return { error: "Impossible de générer un identifiant unique pour cette catégorie." };
    }
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  if (!id) return { success: `Catégorie « ${name} » créée.` };
  return { success: "Catégorie mise à jour." };
}

export async function deleteCategory(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  await sql`delete from public.categories where id = ${text(fd, "id")}::uuid`;
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
}

// ---------- NIVEAUX ----------
export async function saveLevel(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const id = text(fd, "id");
  const name = text(fd, "name");
  if (name.length < 2) return { error: "Le nom est obligatoire." };

  const requiredId = text(fd, "required_level_id") || null;
  if (id && requiredId === id) return { error: "Un niveau ne peut pas dépendre de lui-même." };

  if (id && requiredId) {
    const all = (await sql`select id, required_level_id from public.levels`) as { id: string; required_level_id: string | null }[];
    const parent = new Map(all.map((l) => [l.id, l.required_level_id]));
    let cursor: string | null = requiredId;
    let hops = 0;
    while (cursor && hops < 50) {
      if (cursor === id) return { error: "Dépendance circulaire : ce niveau dépendrait d'un niveau qui dépend de lui." };
      cursor = parent.get(cursor) ?? null;
      hops++;
    }
  }

  const description = text(fd, "description") || null;
  const difficulty = Math.min(5, Math.max(1, int(fd, "difficulty", 1)));
  const questionCount = Math.min(50, Math.max(1, int(fd, "question_count", 10)));
  const passScore = Math.min(100, Math.max(0, int(fd, "pass_score", 70)));
  const pointsReward = Math.max(0, int(fd, "points_reward", 50));
  const rewardLabel = text(fd, "reward_label") || null;
  const sortOrder = int(fd, "sort_order");
  const isActive = bool(fd, "is_active");

  try {
    if (id) {
      await sql`
        update public.levels
        set name = ${name}, description = ${description}, difficulty = ${difficulty},
            question_count = ${questionCount}, pass_score = ${passScore}, points_reward = ${pointsReward},
            reward_label = ${rewardLabel}, required_level_id = ${requiredId}::uuid,
            sort_order = ${sortOrder}, is_active = ${isActive}
        where id = ${id}::uuid`;
    } else {
      await sql`
        insert into public.levels (name, description, difficulty, question_count, pass_score, points_reward,
          reward_label, required_level_id, sort_order, is_active)
        values (${name}, ${description}, ${difficulty}, ${questionCount}, ${passScore}, ${pointsReward},
          ${rewardLabel}, ${requiredId}::uuid, ${sortOrder}, ${isActive})`;
    }
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }

  revalidatePath("/admin/niveaux");
  revalidatePath("/", "layout");
  return { success: id ? "Niveau mis à jour." : `Niveau « ${name} » créé.` };
}

export async function deleteLevel(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  await sql`delete from public.levels where id = ${text(fd, "id")}::uuid`;
  revalidatePath("/admin/niveaux");
  revalidatePath("/", "layout");
}

// ---------- QUESTIONS ----------
export async function saveQuestion(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const id = text(fd, "id");
  const levelId = text(fd, "level_id");
  const prompt = text(fd, "prompt");
  if (!levelId) return { error: "Choisissez un niveau." };
  if (prompt.length < 5) return { error: "L'intitulé de la question est trop court." };

  const parsed = parseOptions(fd);
  if (!parsed.ok) return { error: parsed.error };

  const categoryId = text(fd, "category_id") || null;
  const explanation = text(fd, "explanation") || null;
  const imageUrl = text(fd, "image_url") || null;
  const difficulty = Math.min(5, Math.max(1, int(fd, "difficulty", 1)));
  const isActive = bool(fd, "is_active");

  let questionId = id;
  try {
    if (id) {
      await sql`
        update public.questions
        set level_id = ${levelId}::uuid, category_id = ${categoryId}::uuid, prompt = ${prompt},
            explanation = ${explanation}, image_url = ${imageUrl}, difficulty = ${difficulty}, is_active = ${isActive}
        where id = ${id}::uuid`;
      await sql`delete from public.question_options where question_id = ${id}::uuid`;
    } else {
      const rows = await sql`
        insert into public.questions (level_id, category_id, prompt, explanation, image_url, difficulty, is_active)
        values (${levelId}::uuid, ${categoryId}::uuid, ${prompt}, ${explanation}, ${imageUrl}, ${difficulty}, ${isActive})
        returning id`;
      questionId = rows[0].id as string;
    }
    for (let i = 0; i < parsed.options.length; i++) {
      const o = parsed.options[i];
      await sql`
        insert into public.question_options (question_id, label, is_correct, sort_order)
        values (${questionId}::uuid, ${o.label}, ${o.is_correct}, ${i})`;
    }
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }

  revalidatePath("/admin/questions");
  revalidatePath("/", "layout");
  redirect("/admin/questions?ok=1");
}

export async function deleteQuestion(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  await sql`delete from public.questions where id = ${text(fd, "id")}::uuid`;
  revalidatePath("/admin/questions");
  revalidatePath("/", "layout");
}

export async function toggleQuestion(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  await sql`update public.questions set is_active = ${bool(fd, "next")} where id = ${text(fd, "id")}::uuid`;
  revalidatePath("/admin/questions");
  revalidatePath("/", "layout");
}

// ---------- TESTS DE RAISONNEMENT ----------
export async function saveTest(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const id = text(fd, "id");
  const title = text(fd, "title");
  if (title.length < 2) return { error: "Le titre est obligatoire." };
  const duration = int(fd, "duration_seconds", 300);
  if (duration < 60 || duration > 7200) return { error: "La durée doit être comprise entre 60 et 7200 secondes (1 à 120 minutes)." };

  const description = text(fd, "description") || null;
  const difficulty = Math.min(5, Math.max(1, int(fd, "difficulty", 1)));
  const imageUrl = text(fd, "image_url") || null;
  const sortOrder = int(fd, "sort_order");
  const isActive = bool(fd, "is_active");

  try {
    if (id) {
      await sql`
        update public.reasoning_tests
        set title = ${title}, description = ${description}, difficulty = ${difficulty},
            duration_seconds = ${duration}, image_url = ${imageUrl}, sort_order = ${sortOrder}, is_active = ${isActive}
        where id = ${id}::uuid`;
    } else {
      await sql`
        insert into public.reasoning_tests (title, description, difficulty, duration_seconds, image_url, sort_order, is_active)
        values (${title}, ${description}, ${difficulty}, ${duration}, ${imageUrl}, ${sortOrder}, ${isActive})`;
    }
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }
  revalidatePath("/admin/tests");
  revalidatePath("/", "layout");
  return { success: id ? "Test mis à jour." : `Test « ${title} » créé.` };
}

export async function deleteTest(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  await sql`delete from public.reasoning_tests where id = ${text(fd, "id")}::uuid`;
  revalidatePath("/admin/tests");
  revalidatePath("/", "layout");
  redirect("/admin/tests");
}

export async function saveExercise(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const id = text(fd, "id");
  const testId = text(fd, "test_id");
  const prompt = text(fd, "prompt");
  if (!testId) return { error: "Test introuvable." };
  if (prompt.length < 5) return { error: "L'énoncé est trop court." };

  const parsed = parseOptions(fd);
  if (!parsed.ok) return { error: parsed.error };

  const explanation = text(fd, "explanation") || null;
  const imageUrl = text(fd, "image_url") || null;
  const points = Math.max(1, int(fd, "points", 10));
  const sortOrder = int(fd, "sort_order");

  let exerciseId = id;
  try {
    if (id) {
      await sql`
        update public.reasoning_exercises
        set test_id = ${testId}::uuid, prompt = ${prompt}, explanation = ${explanation},
            image_url = ${imageUrl}, points = ${points}, sort_order = ${sortOrder}
        where id = ${id}::uuid`;
      await sql`delete from public.reasoning_options where exercise_id = ${id}::uuid`;
    } else {
      const rows = await sql`
        insert into public.reasoning_exercises (test_id, prompt, explanation, image_url, points, sort_order)
        values (${testId}::uuid, ${prompt}, ${explanation}, ${imageUrl}, ${points}, ${sortOrder})
        returning id`;
      exerciseId = rows[0].id as string;
    }
    for (let i = 0; i < parsed.options.length; i++) {
      const o = parsed.options[i];
      await sql`
        insert into public.reasoning_options (exercise_id, label, is_correct, sort_order)
        values (${exerciseId}::uuid, ${o.label}, ${o.is_correct}, ${i})`;
    }
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }

  revalidatePath(`/admin/tests/${testId}`);
  revalidatePath("/", "layout");
  return { success: id ? "Exercice mis à jour." : "Exercice ajouté." };
}

export async function deleteExercise(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const testId = text(fd, "test_id");
  await sql`delete from public.reasoning_exercises where id = ${text(fd, "id")}::uuid`;
  revalidatePath(`/admin/tests/${testId}`);
  revalidatePath("/", "layout");
}

// ---------- DÉFIS QUOTIDIENS ----------
export async function saveChallenge(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const id = text(fd, "id");
  const day = text(fd, "day");
  const title = text(fd, "title");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Choisissez une date valide." };
  if (title.length < 2) return { error: "Le titre est obligatoire." };

  const description = text(fd, "description") || null;
  const levelId = text(fd, "level_id") || null;
  const categoryId = text(fd, "category_id") || null;
  const questionCount = Math.min(30, Math.max(1, int(fd, "question_count", 5)));
  const pointsReward = Math.max(0, int(fd, "points_reward", 30));
  const isActive = bool(fd, "is_active");

  try {
    if (id) {
      await sql`
        update public.daily_challenges
        set day = ${day}::date, title = ${title}, description = ${description},
            level_id = ${levelId}::uuid, category_id = ${categoryId}::uuid,
            question_count = ${questionCount}, points_reward = ${pointsReward}, is_active = ${isActive}
        where id = ${id}::uuid`;
    } else {
      await sql`
        insert into public.daily_challenges (day, title, description, level_id, category_id,
          question_count, points_reward, is_active)
        values (${day}::date, ${title}, ${description}, ${levelId}::uuid, ${categoryId}::uuid,
          ${questionCount}, ${pointsReward}, ${isActive})`;
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: "Un défi existe déjà pour cette date." };
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }
  revalidatePath("/admin/defis");
  revalidatePath("/", "layout");
  return { success: id ? "Défi mis à jour." : "Défi créé." };
}

export async function deleteChallenge(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  await sql`delete from public.daily_challenges where id = ${text(fd, "id")}::uuid`;
  revalidatePath("/admin/defis");
  revalidatePath("/", "layout");
}

// ---------- UTILISATEURS ----------
export async function setUserRole(_prev: { error?: string; success?: string } | null, fd: FormData) {
  const { userId } = await requireAdmin();
  const sql = getSql();
  const target = text(fd, "user_id");
  const role = text(fd, "role");
  if (role !== "user" && role !== "admin") return { error: "Rôle invalide." };
  if (target === userId && role !== "admin") return { error: "Vous ne pouvez pas retirer votre propre rôle administrateur." };
  try {
    await sql`update public.profiles set role = ${role}, updated_at = now() where id = ${target}::uuid`;
  } catch (e) {
    return { error: "Modification impossible : " + errMessage(e) };
  }
  revalidatePath("/admin/utilisateurs");
  return { success: role === "admin" ? "Rôle administrateur accordé." : "Rôle utilisateur rétabli." };
}

export async function resetUserProgress(fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const target = text(fd, "user_id");
  if (!target) throw new Error("Utilisateur introuvable.");
  await sql`delete from public.level_progress where user_id = ${target}::uuid`;
  await sql`delete from public.game_attempts where user_id = ${target}::uuid`;
  await sql`delete from public.test_attempts where user_id = ${target}::uuid`;
  await sql`delete from public.daily_completions where user_id = ${target}::uuid`;
  await sql`update public.profiles set total_points = 0, updated_at = now() where id = ${target}::uuid`;
  revalidatePath("/admin/utilisateurs");
  revalidatePath("/", "layout");
}

// ---------- CONTENU ET PARAMÈTRES ----------
const CONTENT_KEY_RE = /^[a-z][a-z0-9_]*\.[a-z0-9_]+$/;

export async function saveContent(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const rows: { key: string; value: string }[] = [];
  for (const [key, value] of fd.entries()) {
    if (typeof value !== "string") continue;
    if (!CONTENT_KEY_RE.test(key)) continue;
    rows.push({ key, value: value.trim() });
  }
  if (rows.length === 0) return { error: "Aucun texte à enregistrer." };

  try {
    for (const row of rows) {
      await sql`
        insert into public.site_content (key, value, updated_at)
        values (${row.key}, ${row.value}, now())
        on conflict (key) do update set value = excluded.value, updated_at = now()`;
    }
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/contenu");
  return { success: `${rows.length} texte(s) enregistré(s).` };
}

export async function saveScoring(_prev: { error?: string; success?: string } | null, fd: FormData) {
  await requireAdmin();
  const sql = getSql();
  const ppc = int(fd, "points_per_correct", 10);
  if (ppc < 0 || ppc > 1000) return { error: "Le nombre de points par bonne réponse doit être entre 0 et 1000." };
  try {
    const value = JSON.stringify({ points_per_correct: ppc });
    await sql`
      insert into public.game_settings (key, value, label, updated_at)
      values ('scoring', ${value}::jsonb, 'Barème des points', now())
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
  } catch (e) {
    return { error: "Enregistrement impossible : " + errMessage(e) };
  }
  revalidatePath("/admin/contenu");
  revalidatePath("/", "layout");
  return { success: "Paramètres du jeu enregistrés." };
}
