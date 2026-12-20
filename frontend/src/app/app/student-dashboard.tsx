"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Flame, Send, Sparkles, Target, Timer, Trophy } from "lucide-react";
import { ActivityBars } from "@/components/charts";
import { CourseCover } from "@/components/course-card";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, ProgressRing, Skeleton, StatCard } from "@/components/ui";
import { api } from "@/lib/api";
import { useLocale } from "@/lib/providers";
import type { StudentDashboard as Data, TutorReply } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { scoreTone } from "@/lib/utils";

const toneBadge = { good: "green", ok: "amber", bad: "red", none: "gray" } as const;

function greeting(t: (k: "greeting_morning" | "greeting_afternoon" | "greeting_evening") => string) {
  const h = new Date().getHours();
  return h < 12 ? t("greeting_morning") : h < 18 ? t("greeting_afternoon") : t("greeting_evening");
}

function QuickTutor({ courseId }: { courseId?: number }) {
  const { t } = useLocale();
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<TutorReply | null>(null);
  const [loading, setLoading] = useState(false);
  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (question.trim().length < 2) return;
    setLoading(true);
    try {
      setReply(await api<TutorReply>("/api/ai/tutor", { method: "POST", json: { question, course_id: courseId } }));
    } finally {
      setLoading(false);
    }
  }
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-violet-500 to-fuchsia-500" />
      <CardHeader title={t("ask_tutor")} subtitle={t("ask_tutor_sub")} icon={<Sparkles className="size-5" />} />
      <form onSubmit={ask} className="flex gap-2 p-5 sm:p-6">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("ask_placeholder")}
          className="h-11 flex-1 rounded-xl border border-line bg-surface-2/60 px-3.5 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/15" />
        <Button type="submit" loading={loading} aria-label={t("ask")}><Send className="size-4 rtl:-scale-x-100" /></Button>
      </form>
      {reply && (
        <div className="mx-5 mb-5 animate-fade-up rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed sm:mx-6">
          <p dir="auto" className="whitespace-pre-line">{reply.answer}</p>
          {reply.sources[0] && <p className="mt-3 text-xs text-muted">📚 {reply.sources.map((s) => s.lesson).join(" · ")}</p>}
        </div>
      )}
    </Card>
  );
}

export function StudentDashboard() {
  const { t, locale } = useLocale();
  const { data, error, loading, reload } = useApi<Data>("/api/dashboard/student");

  if (error) return <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />;
  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  const weekday = new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", { weekday: "short" });
  const activity = data.weekly_activity.map((d) => ({ label: weekday.format(new Date(d.date)), value: d.minutes }));
  const s = data.stats;

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-600 p-6 text-white sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-25" />
        <div className="absolute -end-16 -top-16 size-64 rounded-full bg-accent-400/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-white/75">{greeting(t)},</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{data.user.name} 👋</h1>
            <p className="mt-2 text-white/80">{t("dash_sub")}</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-5 py-3 backdrop-blur">
            <Flame className="size-8 text-accent-400" />
            <div><p className="text-2xl font-bold leading-none">{s.streak_days}</p><p className="text-xs text-white/75">{t("streak")}</p></div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("kpi_enrolled")} value={s.enrolled} icon={<BookOpen className="size-5" />} hint={`${s.completed} ${t("completed")}`} />
        <StatCard label={t("kpi_lessons")} value={s.lessons_completed} icon={<CheckCircle2 className="size-5" />} tone="green" />
        <StatCard label={t("kpi_hours")} value={s.hours_learned} icon={<Clock className="size-5" />} tone="amber" />
        <StatCard label={t("kpi_avg")} value={s.average_score != null ? `${s.average_score}%` : "—"} icon={<Target className="size-5" />} tone="rose" />
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("continue_learning")}</h2>
          <Link href="/app/my-learning" className="flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-300">{t("view_all")}<ArrowRight className="size-4 rtl:rotate-180" /></Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {data.continue_learning.map((c) => (
            <Link key={c.id} href={`/app/courses/${c.slug}`} className="group flex items-center gap-4 rounded-3xl border border-line bg-surface p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lg">
              <CourseCover compact course={{ ...c, title: "" }} className="size-16 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p dir="auto" className="line-clamp-2 text-sm font-semibold">{c.title}</p>
                <p className="mt-1 text-xs text-muted">{c.teacher.name}</p>
              </div>
              <ProgressRing value={c.progress ?? 0} size={50} stroke={5} />
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={t("weekly_activity")} subtitle={`${activity.reduce((a, d) => a + d.value, 0)} ${t("minutes")}`} icon={<Timer className="size-5" />} />
          <div className="p-3 sm:p-5"><ActivityBars data={activity} unit={t("minutes")} /></div>
        </Card>
        <Card>
          <CardHeader title={t("upcoming_quizzes")} icon={<Trophy className="size-5" />} />
          <ul className="space-y-2 p-5 sm:p-6">
            {data.upcoming_quizzes.length === 0 && <EmptyState icon={<Trophy className="size-5" />} title={t("no_upcoming")} />}
            {data.upcoming_quizzes.map((q) => (
              <li key={q.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="truncate text-sm font-semibold">{q.title}</p>
                  <p dir="auto" className="truncate text-xs text-muted">{q.course} · {q.questions} Q · {q.time_limit_min}′</p>
                </div>
                <Button href={`/app/quizzes/${q.id}`} size="sm">{t("start_quiz")}</Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2"><QuickTutor courseId={data.continue_learning[0]?.id} /></div>
        <Card>
          <CardHeader title={t("recent_results")} icon={<Target className="size-5" />} />
          <ul className="divide-y divide-line px-5 pb-3 sm:px-6">
            {data.recent_results.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0"><p dir="auto" className="truncate text-sm font-medium">{r.quiz}</p><p className="text-xs text-muted">{new Date(r.date).toLocaleDateString(locale)}</p></div>
                <Badge tone={toneBadge[scoreTone(r.score)]}>{Math.round(r.score)}%</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
