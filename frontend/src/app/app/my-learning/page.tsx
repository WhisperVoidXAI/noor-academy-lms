"use client";

import { GraduationCap } from "lucide-react";
import { CourseCard } from "@/components/course-card";
import { Button, EmptyState, ErrorState, PageHeader, Skeleton } from "@/components/ui";
import { useLocale } from "@/lib/providers";
import type { CourseCard as Course } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function MyLearningPage() {
  const { t } = useLocale();
  const { data, error, loading, reload } = useApi<Course[]>("/api/me/courses");
  const inProgress = data?.filter((c) => (c.progress ?? 0) < 100) ?? [];
  const done = data?.filter((c) => (c.progress ?? 0) >= 100) ?? [];
  return (
    <div className="space-y-8">
      <PageHeader title={t("nav_my_learning")} subtitle={data ? `${data.length} ${t("nav_courses")}` : undefined} />
      {error && <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />}
      {loading && <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-80" />)}</div>}
      {data?.length === 0 && <EmptyState icon={<GraduationCap className="size-5" />} title={t("no_results")} action={<Button href="/app/courses" size="sm">{t("catalog_title")}</Button>} />}
      {inProgress.length > 0 && (
        <section><h2 className="mb-4 text-lg font-semibold">{t("continue_learning")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{inProgress.map((c) => <CourseCard key={c.id} course={c} />)}</div></section>
      )}
      {done.length > 0 && (
        <section><h2 className="mb-4 text-lg font-semibold">{t("completed")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{done.map((c) => <CourseCard key={c.id} course={c} />)}</div></section>
      )}
    </div>
  );
}
