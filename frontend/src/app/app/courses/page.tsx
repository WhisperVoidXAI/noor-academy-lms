"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { CourseCard } from "@/components/course-card";
import { Button, EmptyState, ErrorState, PageHeader, Select, Skeleton } from "@/components/ui";
import { useLocale } from "@/lib/providers";
import type { CourseCard as Course } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

function Catalog() {
  const { t } = useLocale();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState("popular");
  const query = useMemo(() => {
    const s = new URLSearchParams({ sort });
    if (q) s.set("q", q);
    if (category) s.set("category", category);
    if (level) s.set("level", level);
    if (language) s.set("language", language);
    return s.toString();
  }, [q, category, level, language, sort]);
  const { data: categories } = useApi<{ name: string; courses: number }[]>("/api/categories");
  const { data, error, loading, reload } = useApi<Course[]>(`/api/courses?${query}`);
  const clear = () => { setCategory(""); setLevel(""); setLanguage(""); };

  return (
    <div>
      <PageHeader title={t("catalog_title")} subtitle={q ? `“${q}”` : t("catalog_sub")} />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {[{ name: "", courses: 0 }, ...(categories ?? [])].map((c) => (
          <button key={c.name || "all"} onClick={() => setCategory(c.name)}
            className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition", category === c.name ? "border-brand-600 bg-brand-600 text-white shadow-glow" : "border-line bg-surface text-muted hover:border-brand-300 hover:text-ink")}>
            {c.name || t("all")}{c.courses ? <span className="ms-1.5 opacity-60">{c.courses}</span> : null}
          </button>
        ))}
        <div className="ms-auto flex flex-wrap gap-2">
          <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label={t("level")}>
            <option value="">{t("level")}: {t("all")}</option>
            {(["beginner", "intermediate", "advanced"] as const).map((l) => <option key={l} value={l}>{t(l)}</option>)}
          </Select>
          <Select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label={t("language")}>
            <option value="">{t("language")}: {t("all")}</option><option value="en">English</option><option value="ar">العربية</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t("sort")}>
            <option value="popular">{t("sort_popular")}</option><option value="rating">{t("sort_rating")}</option>
            <option value="newest">{t("sort_newest")}</option><option value="title">{t("sort_title")}</option>
          </Select>
        </div>
      </div>
      {error && <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {loading && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-80" />)}
        {!loading && data?.map((c) => <CourseCard key={c.id} course={c} />)}
      </div>
      {!loading && data?.length === 0 && (
        <EmptyState icon={<SearchX className="size-5" />} title={t("no_results")} action={<Button variant="secondary" size="sm" onClick={clear}>{t("clear_filters")}</Button>} />
      )}
    </div>
  );
}

export default function CoursesPage() {
  return <Suspense><Catalog /></Suspense>;
}
