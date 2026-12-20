export type Role = "student" | "teacher" | "admin";
export type Level = "beginner" | "intermediate" | "advanced";

export interface User { id: number; name: string; email: string; role: Role; headline?: string | null }
export interface Teacher { id: number; name: string; headline?: string | null }

export interface CourseCard {
  id: number; slug: string; title: string; subtitle: string; category: string; level: Level; language: "en" | "ar";
  cover: string; tags: string[]; rating: number; teacher: Teacher; lesson_count: number; duration_min: number;
  students: number; progress: number | null;
}
export interface LessonBrief { id: number; position: number; title: string; summary: string; duration_min: number; completed: boolean }
export interface QuizBrief { id: number; title: string; questions: number; time_limit_min: number; best_score: number | null }
export interface CourseDetail extends CourseCard { description: string; lessons: LessonBrief[]; quizzes: QuizBrief[]; enrolled: boolean }

export interface Lesson {
  id: number; course_id: number; course_slug: string; course_title: string; position: number; title: string;
  summary: string; content: string; duration_min: number; video_url: string | null; completed: boolean; note: string;
  key_points: string[]; prev_id: number | null; next_id: number | null;
}

export interface QuestionPublic { id: number; type: "mcq" | "true_false" | "short"; prompt: string; choices: string[] }
export interface Quiz { id: number; title: string; course_id: number; course_title: string; time_limit_min: number; pass_score: number; questions: QuestionPublic[] }
export interface AnswerResult { question_id: number; prompt: string; given: string | null; correct_answer: string; correct: boolean; explanation: string }
export interface AttemptResult { id: number; quiz_id: number; score: number; passed: boolean; correct: number; total: number; submitted_at: string; results: AnswerResult[] }

export interface GeneratedQuestion {
  type: "mcq" | "true_false" | "short"; prompt: string; choices: string[]; answer: string; explanation: string;
  difficulty: "easy" | "medium" | "hard"; quality_score: number; quality_issues: string[];
}
export interface GenerationResult { questions: GeneratedQuestion[]; engine: string; language: string }
export interface TutorReply { answer: string; sources: { lesson: string; excerpt: string }[]; engine: string; follow_ups: string[] }

export interface StudentDashboard {
  user: { name: string; headline: string | null };
  stats: { enrolled: number; completed: number; lessons_completed: number; hours_learned: number; average_score: number | null; streak_days: number };
  continue_learning: CourseCard[];
  weekly_activity: { date: string; minutes: number }[];
  upcoming_quizzes: { id: number; title: string; course: string; questions: number; time_limit_min: number }[];
  recent_results: { quiz: string; score: number; date: string }[];
}

export interface TeacherDashboard {
  kpis: { courses: number; students: number; active_students_30d: number; enrollments: number; completion_rate: number; average_score: number | null; quiz_attempts: number };
  enrollments_by_week: { week: string; enrollments: number; completions: number }[];
  score_distribution: { range: string; attempts: number }[];
  courses: { id: number; slug: string; title: string; students: number; completion_rate: number; average_score: number | null; rating: number }[];
  at_risk: { student: string; email: string; course: string; progress: number; average_score: number | null; last_active_days: number; risk: number; reasons: string[] }[];
}
