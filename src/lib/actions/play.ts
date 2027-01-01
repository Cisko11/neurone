"use server";

import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import type { SubmitResult } from "@/lib/types";
import { readableError } from "@/lib/errors";

const EMPTY: SubmitResult = {
  attempt_id: "",
  kind: "level",
  correct_count: 0,
  total_count: 0,
  score_points: 0,
  max_points: 0,
  score_percent: 0,
  performance_index: 0,
  points_earned: 0,
  passed: false,
  new_total_points: 0,
};

export async function submitQuiz(
  sessionId: string,
  answers: Record<string, string>,
  durationSeconds: number,
): Promise<SubmitResult> {
  const session = await getSession();
  if (!session) return { ...EMPTY, error: readableError("AUTH_REQUIRED") };

  try {
    const sql = getSql();
    const rows = await sql`
      select public.submit_session(
        ${session.userId}::uuid,
        ${sessionId}::uuid,
        ${JSON.stringify(answers)}::jsonb,
        ${Math.max(0, Math.round(durationSeconds))}::int
      ) as result`;
    const data = rows[0]?.result as SubmitResult | undefined;
    if (!data) return { ...EMPTY, error: "Une erreur est survenue. Réessayez." };
    return data;
  } catch (e) {
    return { ...EMPTY, error: readableError((e as Error).message ?? "") };
  }
}
