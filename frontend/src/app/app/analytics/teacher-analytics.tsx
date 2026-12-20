"use client";

import Link from "next/link";
import { Activity, AlertTriangle, BookOpen, CheckCircle2, Star, Target, TrendingUp, Users } from "lucide-react";
import { SimpleBars, TrendArea } from "@/components/charts";
import { Avatar, Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton, StatCard } from "@/components/ui";
import { useLocale } from "@/lib/providers";
import type { TeacherDashboard } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { scoreTone } from "@/lib/utils";

const toneBadge = { good: "green", ok: "amber", bad: "red", none: "gray" } as const;

export function TeacherAnalytics() {
  const { t, locale } = useLocale();
  const { data, error, loading, reload } = useApi<TeacherDashboard>("/api/dashboard/teacher");

  if (error) return <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />;
  if (loading || !data) {
    return <div className="space-y-6"><Skeleton className="h-16 w-80" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div><Skeleton className="h-80" /></div>;
  }

  const k = data.kpis;
  const fmt = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
  const trend = data.enrollments_by_week.map((w) => ({ label: fmt.format(new Date(w.week)), enrollments: w.enrollments, completions: w.completions }));

  return (
    <div className="space-y-6">
      <PageHeader title={t("analytics_title")} subtitle={t("analytics_sub")} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("kpi_students")} value={k.students} icon={<Users className="size-5" />} hint={`${k.enrollments} ${t("enrollments")}`} />
        <StatCard label={t("kpi_active")} value={k.active_students_30d} icon={<Activity className="size-5" />} tone="green" hint={`${Math.round((k.active_students_30d / Math.max(1, k.students)) * 100)}%`} />
        <StatCard label={t("kpi_completion")} value={`${k.completion_rate}%`} icon={<CheckCircle2 className="size-5" />} tone="amber" />
        <StatCard label={t("avg_score")} value={k.average_score != null ? `${k.average_score}%` : "—"} icon={<Target className="size-5" />} tone="rose" hint={`${k.quiz_attempts} ${t("kpi_attempts")}`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title={t("enrol_trend")} icon={<TrendingUp className="size-5" />} />
          <div className="p-3 sm:p-5">
            <TrendArea data={trend} series={[{ key: "enrollments", name: t("enrollments"), color: "#6366f1" }, { key: "completions", name: t("completions"), color: "#f59e0b" }]} />
          </div>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title={t("score_dist")} icon={<Target className="size-5" />} />
          <div className="p-3 sm:p-5"><SimpleBars data={data.score_distribution.map((d) => ({ label: d.range, value: d.attempts }))} color="#8b5cf6" height={260} /></div>
        </Card>
      </div>

      <Card>
        <CardHeader title={t("course_perf")} icon={<BookOpen className="size-5" />} />
        <div className="overflow-x-auto p-2 sm:p-4">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-start text-xs uppercase tracking-wider text-muted">
              <th className="p-3 text-start font-medium">{t("course")}</th><th className="p-3 text-start font-medium">{t("kpi_students")}</th>
              <th className="p-3 text-start font-medium">{t("completion")}</th><th className="p-3 text-start font-medium">{t("avg_score")}</th><th className="p-3 text-start font-medium">{t("rating")}</th>
            </tr></thead>
            <tbody className="divide-y divide-line">
              {data.courses.map((c) => (
                <tr key={c.id} className="transition hover:bg-surface-2/60">
                  <td className="p-3"><Link href={`/app/courses/${c.slug}`} dir="auto" className="font-semibold hover:text-brand-600">{c.title}</Link></td>
                  <td className="p-3">{c.students}</td>
                  <td className="p-3"><div className="flex items-center gap-3"><ProgressBar value={c.completion_rate} className="w-28" /><span className="text-xs text-muted">{c.completion_rate}%</span></div></td>
                  <td className="p-3"><Badge tone={toneBadge[scoreTone(c.average_score)]}>{c.average_score != null ? `${c.average_score}%` : "—"}</Badge></td>
                  <td className="p-3"><span className="flex items-center gap-1"><Star className="size-4 fill-accent-400 text-accent-400" />{c.rating.toFixed(1)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("at_risk")} subtitle={`${data.at_risk.length}`} icon={<AlertTriangle className="size-5" />} />
        <div className="grid gap-3 p-5 sm:p-6 md:grid-cols-2">
          {data.at_risk.length === 0 && <EmptyState icon={<CheckCircle2 className="size-5" />} title={t("no_risk")} />}
          {data.at_risk.map((s, i) => (
            <div key={i} className="flex gap-3 rounded-2xl border border-line p-4">
              <Avatar name={s.student} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{s.student}</p>
                  <Badge tone={s.risk >= 70 ? "red" : s.risk >= 45 ? "amber" : "gray"}>{t("risk")} {s.risk}</Badge>
                </div>
                <p dir="auto" className="truncate text-xs text-muted">{s.course}</p>
                <div className="mt-2 flex items-center gap-2"><ProgressBar value={s.progress} className="flex-1" /><span className="text-xs text-muted">{s.progress}%</span></div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {s.reasons.map((r) => <span key={r} className="rounded-lg bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{r}</span>)}
                  <span className="rounded-lg bg-surface-2 px-2 py-0.5 text-[11px] text-muted">{t("last_active")}: {s.last_active_days} {t("days_ago")}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
