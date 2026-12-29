export type Role = "user" | "admin";

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  role: Role;
  total_points: number;
  created_at: string;
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  color: string;
  sort_order: number;
  is_active: boolean;
};

export type Level = {
  id: string;
  name: string;
  description: string | null;
  difficulty: number;
  question_count: number;
  pass_score: number;
  points_reward: number;
  reward_label: string | null;
  required_level_id: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Question = {
  id: string;
  level_id: string;
  category_id: string | null;
  prompt: string;
  explanation: string | null;
  image_url: string | null;
  difficulty: number;
  is_active: boolean;
};

export type QuestionOption = {
  id: string;
  question_id: string;
  label: string;
  is_correct: boolean;
  sort_order: number;
};

export type ReasoningTest = {
  id: string;
  title: string;
  description: string | null;
  difficulty: number;
  duration_seconds: number;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
};

export type ReasoningExercise = {
  id: string;
  test_id: string;
  prompt: string;
  explanation: string | null;
  image_url: string | null;
  points: number;
  sort_order: number;
};

export type ReasoningOption = {
  id: string;
  exercise_id: string;
  label: string;
  is_correct: boolean;
  sort_order: number;
};

export type DailyChallenge = {
  id: string;
  day: string;
  title: string;
  description: string | null;
  level_id: string | null;
  category_id: string | null;
  question_count: number;
  points_reward: number;
  is_active: boolean;
};

export type QuizOption = { id: string; label: string };
export type QuizQuestion = {
  id: string;
  prompt: string;
  image_url: string | null;
  points?: number;
  options: QuizOption[];
};

export type QuizPayload = {
  session_id: string;
  meta: Record<string, unknown>;
  questions: QuizQuestion[];
};

export type AttemptDetail = {
  question_id: string;
  prompt: string;
  explanation: string | null;
  points?: number;
  selected_option_id: string | null;
  correct_option_id: string | null;
  is_correct: boolean;
};

export type SubmitResult = {
  attempt_id: string;
  kind: "level" | "reasoning" | "daily" | "category";
  correct_count: number;
  total_count: number;
  score_points: number;
  max_points: number;
  score_percent: number;
  performance_index: number;
  points_earned: number;
  passed: boolean;
  new_total_points: number;
  error?: string;
};
