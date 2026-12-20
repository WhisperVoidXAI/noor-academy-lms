"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, BookOpenCheck, Brain, CheckCircle2, Globe2, Lock, MessageSquareQuote, Sparkles, Star, Trophy, Wand2 } from "lucide-react";
import { CourseCard } from "@/components/course-card";
import { Logo } from "@/components/logo";
import { TopControls } from "@/components/shell";
import { Button, Card, Skeleton } from "@/components/ui";
import { useLocale } from "@/lib/providers";
import type { DictKey } from "@/lib/i18n-dict";
import type { CourseCard as Course } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const FEATURES: { icon: React.ComponentType<{ className?: string }>; title: DictKey; body: DictKey; tone: string }[] = [
  { icon: Brain, title: "f_tutor", body: "f_tutor_d", tone: "from-indigo-500 to-violet-500" },
  { icon: Wand2, title: "f_quiz", body: "f_quiz_d", tone: "from-amber-400 to-orange-500" },
  { icon: BarChart3, title: "f_analytics", body: "f_analytics_d", tone: "from-sky-500 to-cyan-500" },
  { icon: Globe2, title: "f_bilingual", body: "f_bilingual_d", tone: "from-emerald-500 to-teal-500" },
  { icon: Trophy, title: "f_progress", body: "f_progress_d", tone: "from-rose-500 to-pink-500" },
  { icon: Lock, title: "f_private", body: "f_private_d", tone: "from-slate-600 to-slate-800" },
];

function HeroPreview() {
  const { t } = useLocale();
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-brand-500/30 via-violet-500/20 to-accent-400/30 blur-3xl" />
      <Card className="relative overflow-hidden p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted">{t("continue_learning")}</p>
            <p className="font-semibold">Machine Learning Foundations</p>
          </div>
          <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">🔥 7 {t("streak")}</div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-surface-2"><div className="h-2 w-3/4 rounded-full bg-gradient-to-r from-brand-500 to-violet-500" /></div>
        <div className="mt-5 grid grid-cols-7 items-end gap-2">
          {[35, 60, 20, 80, 55, 95, 70].map((h, i) => (
            <div key={i} className="rounded-lg bg-gradient-to-t from-brand-500 to-violet-400" style={{ height: `${h}px`, opacity: 0.35 + h / 160 }} />
          ))}
        </div>
        <div className="mt-5 space-y-2 rounded-2xl bg-surface-2 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-300"><Sparkles className="size-3.5" /> {t("tutor")}</p>
          <p className="rounded-xl rounded-ss-sm bg-surface px-3 py-2 text-sm shadow-sm">What is overfitting?</p>
          <p className="rounded-xl rounded-se-sm bg-brand-600 px-3 py-2 text-sm text-white">Overfitting happens when a model memorises the training data and performs poorly on new data…</p>
        </div>
      </Card>
      <Card className="absolute -bottom-6 -start-6 hidden items-center gap-3 p-3 pe-5 sm:flex">
        <div className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15"><BookOpenCheck className="size-5" /></div>
        <div><p className="text-xs text-muted">{t("score")}</p><p className="font-bold">92%</p></div>
      </Card>
    </div>
  );
}

export default function Landing() {
  const { t } = useLocale();
  const { data: courses, loading } = useApi<Course[]>("/api/courses?sort=popular");
  const stats: [string, DictKey][] = [["12k+", "stat_learners"], ["60+", "stat_courses"], ["87%", "stat_completion"], ["4.8", "stat_rating"]];

  return (
    <div className="overflow-hidden">
      <header className="glass fixed inset-x-0 top-0 z-30 border-b border-line/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-8">
          <Link href="/"><Logo label={t("brand")} /></Link>
          <nav className="ms-8 hidden gap-6 text-sm font-medium text-muted md:flex">
            <a href="#features" className="hover:text-ink">{t("nav_features")}</a>
            <a href="#courses" className="hover:text-ink">{t("nav_courses")}</a>
            <a href="#how" className="hover:text-ink">{t("how_title")}</a>
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <TopControls compact />
            <Button href="/login" variant="secondary" size="sm" className="hidden sm:inline-flex">{t("cta_login")}</Button>
            <Button href="/login" size="sm">{t("cta_start")}</Button>
          </div>
        </div>
      </header>

      <section className="relative pt-32 pb-24">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="absolute start-1/2 top-0 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-b from-brand-500/20 to-transparent blur-3xl rtl:translate-x-1/2" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-8 lg:grid-cols-2">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200">
              <Sparkles className="size-3.5" /> {t("hero_badge")}
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
              {t("hero_title_1")}{" "}
              <span className="bg-gradient-to-r from-brand-600 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">{t("hero_title_2")}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/login" size="lg">{t("cta_start")}<ArrowRight className="size-4 rtl:rotate-180" /></Button>
              <Button href="#courses" size="lg" variant="secondary">{t("cta_demo")}</Button>
            </div>
            <div className="mt-10 grid max-w-lg grid-cols-4 gap-4">
              {stats.map(([value, label]) => (
                <div key={label}><p className="text-2xl font-bold">{value}</p><p className="text-xs text-muted">{t(label)}</p></div>
              ))}
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("features_title")}</h2>
          <p className="mt-3 text-muted">{t("features_sub")}</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body, tone }) => (
            <Card key={title} className="group p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/10">
              <div className={`grid size-12 place-items-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg transition group-hover:scale-110`}><Icon className="size-6" /></div>
              <h3 className="mt-5 text-lg font-semibold">{t(title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t(body)}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="how" className="bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">{t("how_title")}</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {(["how_1", "how_2", "how_3"] as const).map((key, i) => (
              <div key={key} className="relative rounded-3xl border border-line p-6">
                <span className="text-5xl font-black text-brand-500/15">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold">{t(key)}</h3>
                <p className="mt-2 text-sm text-muted">{t(`${key}_d` as DictKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="courses" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-bold tracking-tight">{t("popular_courses")}</h2>
          <Link href="/login" className="flex items-center gap-1 text-sm font-semibold text-brand-600">{t("view_all")}<ArrowRight className="size-4 rtl:rotate-180" /></Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-80" />)}
          {courses?.slice(0, 6).map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      </section>

      <section className="bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight">{t("testimonials_title")}</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {(["t1", "t2", "t3"] as const).map((key) => (
              <Card key={key} className="p-6">
                <MessageSquareQuote className="size-8 text-brand-400" />
                <p className="mt-4 leading-relaxed">“{t(key)}”</p>
                <div className="mt-5 flex items-center justify-between">
                  <p className="text-sm font-semibold text-muted">{t(`${key}_who` as DictKey)}</p>
                  <div className="flex">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-4 fill-accent-400 text-accent-400" />)}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-600 p-10 text-white sm:p-16">
          <div className="bg-grid absolute inset-0 opacity-30" />
          <div className="relative flex flex-wrap items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold sm:text-4xl">{t("cta_band_title")}</h2>
              <p className="mt-3 text-white/80">{t("cta_band_sub")}</p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
                {(["f_tutor", "f_quiz", "f_analytics"] as const).map((k) => <li key={k} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-accent-400" />{t(k)}</li>)}
              </ul>
            </div>
            <Button href="/login" size="lg" variant="accent">{t("cta_start")}<ArrowRight className="size-4 rtl:rotate-180" /></Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-sm text-muted sm:px-8">
          <Logo label={t("brand")} />
          <p>© {new Date().getFullYear()} {t("footer_rights")}</p>
        </div>
      </footer>
    </div>
  );
}
