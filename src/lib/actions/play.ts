"use server";

import { createClient } from "@/lib/supabase/server";
import type { SubmitResult } from "@/lib/types";
import { readableError } from "@/lib/errors";

export async function submitQuiz(
  sessionId: string,
  answers: Record<string, string>,
  durationSeconds: number,
): Promise<SubmitResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_session", {
    p_session_id: sessionId,
    p_answers: answers,
    p_duration_seconds: Math.max(0, Math.round(durationSeconds)),
  });
  if (error) {
    return {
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
      error: readableError(error.message),
    };
  }
  return data as SubmitResult;
}
