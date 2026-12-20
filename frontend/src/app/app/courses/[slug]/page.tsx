"use client";

import Link from "next/link";
import { use, useState } from "react";
import { BookOpen, CheckCircle2, Circle, Clock, Lock, PlayCircle, Star, Trophy, Users } from "lucide-react";
import { CourseCover } from "@/components/course-card";
import { Avatar, Badge, Button, Card, CardHeader, ErrorState, ProgressRing, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth, useLocale } from "@/lib/providers";
import type { CourseDetail } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { formatDuration } from "@/lib/utils";

export default function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { t, locale } = useLocale();
  const { user } = useAuth();
  const { data: course, error, loading, reload, setData } = useApi<CourseDetail>(`/api/courses/${slug}`);
  const [enrolling, setEnrolling] = useState(false);

  if (error) return <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />;
  if (loading || !course) return <div className="space-y-6"><Skeleton className="h-72" /><Skeleton className="h-96" /></div>;

  const nextLesson = course.lessons.find((l) => !l.completed) ?? course.lessons[0];
  const canOpen = course.enrolled || user?.role !== "student";

  async function enroll() {
    setEnrolling(true);
    try {
      setData(await api<CourseDetail>(`/api/courses/${slug}/enroll`, { method: "POST" }));
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[2rem]">
        <CourseCover course={{ ...course, title: "" }} className="h-72 sm:h-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
          <div className="flex flex-wrap gap-2"><Badge className="bg-white/15 text-white ring-white/20">{t(course.level)}</Badge>{course.tags.slice(0, 3).map((tag) => <Badge key={tag} className="bg-white/15 text-white ring-white/20">#{tag}</Badge>)}</div>
          <h1 dir="auto" className="mt-3 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">{course.title}</h1>
          <p dir="auto" className="mt-2 max-w-2xl text-white/80">{course.subtitle}</p>
          <div className="mt-4 flex flex-wrap gap-5 text-sm text-white/85">
            <span className="flex items-center gap-1.5"><Star className="size-4 fill-accent-400 text-accent-400" />{course.rating.toFixed(1)}</span>
            <span className="flex items-center gap-1.5"><Users className="size-4" />{course.students} {t("students")}</span>
            <span className="flex items-center gap-1.5"><PlayCircle className="size-4" />{course.lesson_count} {t("lessons")}</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4" />{formatDuration(course.duration_min, locale)}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold">{t("about_course")}</h2>
            <p dir="auto" className="mt-3 leading-relaxed text-muted">{course.description}</p>
          </Card>
          <Card>
            <CardHeader title={t("course_content")} subtitle={`${course.lesson_count} ${t("lessons")} · ${formatDuration(course.duration_min, locale)}`} icon={<BookOpen className="size-5" />} />
            <ol className="space-y-2 p-5 sm:p-6">
              {course.lessons.map((l) => {
                const body = (
                  <>
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-sm font-bold text-muted">{l.position}</span>
                    <div className="min-w-0 flex-1">
                      <p dir="auto" className="font-medium">{l.title}</p>
                      <p dir="auto" className="line-clamp-1 text-xs text-muted">{l.summary}</p>
                    </div>
                    <span className="text-xs text-muted">{formatDuration(l.duration_min, locale)}</span>
                    {!canOpen ? <Lock className="size-4 text-muted" /> : l.completed ? <CheckCircle2 className="size-5 text-emerald-500" /> : <Circle className="size-5 text-line" />}
                  </>
                );
                return (
                  <li key={l.id}>
                    {canOpen ? (
                      <Link href={`/app/lessons/${l.id}`} className="flex items-center gap-4 rounded-2xl border border-line p-3 transition hover:border-brand-300 hover:bg-surface-2/50">{body}</Link>
                    ) : (
                      <div className="flex items-center gap-4 rounded-2xl border border-line p-3 opacity-80">{body}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="sticky top-24 p-6">
            {course.enrolled ? (
              <div className="flex items-center gap-4">
                <ProgressRing value={course.progress ?? 0} size={72} stroke={7} />
                <div><p className="text-sm text-muted">{t("progress")}</p><p className="font-semibold">{course.lessons.filter((l) => l.completed).length}/{course.lesson_count} {t("lessons")}</p></div>
              </div>
            ) : (
              <p className="text-sm text-muted">{t("tagline")}</p>
            )}
            <div className="mt-5">
              {course.enrolled || user?.role !== "student" ? (
                nextLesson && <Button href={`/app/lessons/${nextLesson.id}`} size="lg" className="w-full">{course.progress ? t("continue") : t("start_course")}</Button>
              ) : (
                <Button size="lg" className="w-full" onClick={enroll} loading={enrolling}>{t("enroll")}</Button>
              )}
            </div>
            <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
              <Avatar name={course.teacher.name} size="lg" />
              <div><p className="text-xs text-muted">{t("instructor")}</p><p className="font-semibold">{course.teacher.name}</p><p className="text-xs text-muted">{course.teacher.headline}</p></div>
            </div>
          </Card>
          {course.quizzes.length > 0 && (
            <Card>
              <CardHeader title={t("quizzes")} icon={<Trophy className="size-5" />} />
              <ul className="space-y-2 p-5 sm:p-6">
                {course.quizzes.map((q) => (
                  <li key={q.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                    <div className="min-w-0 flex-1"><p dir="auto" className="truncate text-sm font-semibold">{q.title}</p><p className="text-xs text-muted">{q.questions} Q · {q.time_limit_min}′{q.best_score != null && ` · ${t("best_score")} ${Math.round(q.best_score)}%`}</p></div>
                    {canOpen && <Button href={`/app/quizzes/${q.id}`} size="sm" variant={q.best_score != null ? "secondary" : "primary"}>{t("start_quiz")}</Button>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
