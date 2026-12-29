import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export async function getSessionProfile(): Promise<{ userId: string; email: string | null; profile: Profile | null } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, role, total_points, created_at")
    .eq("id", user.id)
    .maybeSingle();
  return { userId: user.id, email: user.email ?? null, profile: profile as Profile | null };
}

const FALLBACK_CONTENT: Record<string, string> = {
  "home.eyebrow": "Culture générale · Raisonnement",
  "home.title": "Affûtez votre esprit, une question à la fois.",
  "home.subtitle":
    "Neurone mêle culture générale progressive et tests de raisonnement chronométrés. Chaque bonne réponse rapproche du niveau suivant.",
  "home.cta_primary": "Commencer la culture générale",
  "home.cta_secondary": "Tenter un test de raisonnement",
  "home.modes_title": "Deux façons de muscler votre cerveau",
  "home.modes_subtitle": "Des parcours courts, exigeants, et toujours explicables.",
  "home.culture_desc":
    "Des niveaux à débloquer un à un. Réussissez un niveau pour ouvrir le suivant et gagner des points.",
  "home.reasoning_desc":
    "Des séries chronométrées de logique, suites et calcul. Un indice de performance mesure votre précision.",
  "home.daily_title": "Le défi du jour",
  "home.daily_empty": "Aucun défi n'est programmé aujourd'hui. Revenez demain.",
  "home.leaderboard_title": "Le classement",
  "footer.tagline": "Un terrain d'entraînement pour l'esprit : culture solide, logique claire.",
  "culture.title": "Culture générale",
  "culture.subtitle":
    "Progressez niveau par niveau. Chaque niveau se débloque en réussissant le précédent.",
  "reasoning.title": "Tests de raisonnement",
  "reasoning.subtitle":
    "Des séries chronométrées pour mesurer votre logique. Votre indice de performance est calculé à partir des points obtenus.",
  "grades.excellent": "Excellent",
  "grades.good": "Solide",
  "grades.average": "À renforcer",
  "grades.weak": "À retravailler",
};

export async function getContent(): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("site_content").select("key, value");
  const result: Record<string, string> = { ...FALLBACK_CONTENT };
  for (const row of data ?? []) {
    result[row.key] = row.value;
  }
  return result;
}

export type ScoringSettings = { points_per_correct: number };

export async function getScoring(): Promise<ScoringSettings> {
  const supabase = await createClient();
  const { data } = await supabase.from("game_settings").select("value").eq("key", "scoring").maybeSingle();
  const v = (data?.value ?? {}) as Partial<ScoringSettings>;
  return { points_per_correct: Number(v.points_per_correct ?? 10) || 10 };
}

export function gradeLabel(percent: number, content: Record<string, string>) {
  if (percent >= 90) return content["grades.excellent"] || "Excellent";
  if (percent >= 70) return content["grades.good"] || "Solide";
  if (percent >= 50) return content["grades.average"] || "À renforcer";
  return content["grades.weak"] || "À retravailler";
}
