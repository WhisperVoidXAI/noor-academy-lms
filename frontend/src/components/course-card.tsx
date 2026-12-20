"use client";

import Link from "next/link";
import { Clock, PlayCircle, Star, Users } from "lucide-react";
import { useLocale } from "@/lib/providers";
import type { CourseCard as Course } from "@/lib/types";
import { cn, coverClass, formatDuration } from "@/lib/utils";
import { Avatar, Badge, ProgressBar } from "./ui";

const levelTone = { beginner: "green", intermediate: "amber", advanced: "red" } as const;

export function CourseCover({ course, className, compact }: { course: Pick<Course, "cover" | "title" | "category" | "language">; className?: string; compact?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br", coverClass(course.cover), className)}>
      <div className="bg-grid absolute inset-0 opacity-40 mix-blend-overlay" />
      <div className="absolute -bottom-10 -end-6 size-40 rounded-full bg-white/15 blur-2xl" />
      {!compact && <div className="absolute start-4 top-4 flex gap-2">
        <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{course.category}</span>
        {course.language === "ar" && <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">عربي</span>}
      </div>}
      <p dir="auto" className="absolute inset-x-4 bottom-4 line-clamp-2 text-lg font-bold leading-snug text-white drop-shadow-sm">{course.title}</p>
    </div>
  );
}

export function CourseCard({ course }: { course: Course }) {
  const { t, locale } = useLocale();
  return (
    <Link href={`/app/courses/${course.slug}`} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/10">
      <CourseCover course={course} className="h-40" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p dir="auto" className="line-clamp-2 text-sm text-muted">{course.subtitle}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={levelTone[course.level]}>{t(course.level)}</Badge>
          <span className="flex items-center gap-1 text-xs text-muted"><PlayCircle className="size-3.5" />{course.lesson_count} {t("lessons")}</span>
          <span className="flex items-center gap-1 text-xs text-muted"><Clock className="size-3.5" />{formatDuration(course.duration_min, locale)}</span>
        </div>
        {course.progress != null ? (
          <div className="mt-auto space-y-1.5 pt-2">
            <div className="flex justify-between text-xs"><span className="text-muted">{t("progress")}</span><span className="font-semibold">{course.progress}%</span></div>
            <ProgressBar value={course.progress} />
          </div>
        ) : (
          <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
            <div className="flex items-center gap-2">
              <Avatar name={course.teacher.name} size="sm" />
              <span className="text-xs font-medium">{course.teacher.name}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="flex items-center gap-1"><Star className="size-3.5 fill-accent-400 text-accent-400" />{course.rating.toFixed(1)}</span>
              <span className="flex items-center gap-1"><Users className="size-3.5" />{course.students}</span>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}
