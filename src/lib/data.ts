import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import type { Profile } from "@/lib/types";

export async function getSessionProfile(): Promise<{ userId: string; email: string | null; profile: Profile | null } | null> {
  const session = await getSession();
  if (!session) return null;
  return { userId: session.userId, email: session.email || null, profile: session.profile };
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
  const sql = getSql();
  const rows = (await sql`select key, value from public.site_content`) as { key: string; value: string }[];
  const result: Record<string, string> = { ...FALLBACK_CONTENT };
  for (const row of rows) result[row.key] = row.value;
  return result;
}

export type ScoringSettings = { points_per_correct: number };

export async function getScoring(): Promise<ScoringSettings> {
  const sql = getSql();
  const rows = await sql`select value from public.game_settings where key = 'scoring' limit 1`;
  const v = ((rows[0]?.value ?? {}) as Partial<ScoringSettings>) || {};
  return { points_per_correct: Number(v.points_per_correct ?? 10) || 10 };
}

export function gradeLabel(percent: number, content: Record<string, string>) {
  if (percent >= 90) return content["grades.excellent"] || "Excellent";
  if (percent >= 70) return content["grades.good"] || "Solide";
  if (percent >= 50) return content["grades.average"] || "À renforcer";
  return content["grades.weak"] || "À retravailler";
}
