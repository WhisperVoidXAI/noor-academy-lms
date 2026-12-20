"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, RotateCcw, Trophy, XCircle } from "lucide-react";
import { Badge, Button, Card, ErrorState, Input, ProgressBar, ProgressRing, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { useLocale } from "@/lib/providers";
import type { AttemptResult, Quiz } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

export default function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useLocale();
  const { data: quiz, error, loading, reload } = useApi<Quiz>(`/api/quizzes/${id}`);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const started = useRef(Date.now());

  useEffect(() => {
    if (quiz && remaining === null) setRemaining(quiz.time_limit_min * 60);
  }, [quiz, remaining]);

  useEffect(() => {
    if (remaining === null || result) return;
    if (remaining <= 0) { void submit(); return; }
    const timer = setTimeout(() => setRemaining((r) => (r ?? 1) - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, result]);

  async function submit() {
    if (!quiz || submitting) return;
    setSubmitting(true);
    try {
      const body = { answers: quiz.questions.map((q) => ({ question_id: q.id, answer: answers[q.id] ?? null })), duration_sec: Math.round((Date.now() - started.current) / 1000) };
      setResult(await api<AttemptResult>(`/api/quizzes/${id}/attempts`, { method: "POST", json: body }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  function retake() {
    setResult(null); setAnswers({}); setIndex(0); setRemaining(quiz ? quiz.time_limit_min * 60 : null); started.current = Date.now();
  }

  if (error) return <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />;
  if (loading || !quiz) return <Skeleton className="mx-auto h-[520px] max-w-3xl" />;

  if (result) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
        <Card className="relative overflow-hidden p-8 text-center">
          <div className={cn("absolute inset-x-0 top-0 h-1.5", result.passed ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-amber-400 to-rose-500")} />
          <div className="mx-auto w-fit"><ProgressRing value={result.score} size={120} stroke={10} /></div>
          <h1 className="mt-5 flex items-center justify-center gap-2 text-2xl font-bold">{result.passed ? <Trophy className="size-6 text-amber-500" /> : null}{result.passed ? t("passed") : t("failed")}</h1>
          <p dir="auto" className="mt-1 text-muted">{quiz.title} · {result.correct}/{result.total} {t("correct")}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="secondary" onClick={retake}><RotateCcw className="size-4" />{t("retake")}</Button>
            <Button href="/app">{t("nav_dashboard")}</Button>
          </div>
        </Card>
        <h2 className="text-lg font-semibold">{t("review_answers")}</h2>
        {result.results.map((r, i) => (
          <Card key={r.question_id} className={cn("p-5", r.correct ? "border-emerald-200 dark:border-emerald-500/20" : "border-rose-200 dark:border-rose-500/20")}>
            <div className="flex gap-3">
              {r.correct ? <CheckCircle2 className="size-6 shrink-0 text-emerald-500" /> : <XCircle className="size-6 shrink-0 text-rose-500" />}
              <div className="min-w-0 space-y-2">
                <p dir="auto" className="font-medium">{i + 1}. {r.prompt}</p>
                <p className="text-sm"><span className="text-muted">{t("your_answer")}: </span><span dir="auto" className={r.correct ? "text-emerald-600" : "text-rose-600"}>{r.given ?? `— ${t("unanswered")}`}</span></p>
                {!r.correct && <p className="text-sm"><span className="text-muted">{t("correct_answer")}: </span><b dir="auto">{r.correct_answer}</b></p>}
                {r.explanation && <p dir="auto" className="rounded-xl bg-surface-2 p-3 text-sm text-muted">{r.explanation}</p>}
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  const q = quiz.questions[index];
  const answered = Object.keys(answers).length;
  const minutes = Math.floor((remaining ?? 0) / 60);
  const seconds = String((remaining ?? 0) % 60).padStart(2, "0");
  const values = q.type === "true_false" && q.choices.length === 0 ? ["True", "False"] : q.choices;
  const options = values.map((v) => (v === "True" ? t("true") : v === "False" ? t("false") : v));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/app" dir="auto" className="text-sm text-brand-600 dark:text-brand-300">{quiz.course_title}</Link>
          <h1 dir="auto" className="text-2xl font-bold tracking-tight">{quiz.title}</h1>
        </div>
        <div className={cn("flex items-center gap-2 rounded-2xl border px-4 py-2 font-mono text-lg font-bold tabular-nums", (remaining ?? 99) < 60 ? "border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-500/10" : "border-line bg-surface")}>
          <Clock className="size-5" />{minutes}:{seconds}
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-muted"><span>{t("question")} {index + 1} {t("of")} {quiz.questions.length}</span><span>{answered}/{quiz.questions.length}</span></div>
        <ProgressBar value={((index + 1) / quiz.questions.length) * 100} />
      </div>
      <Card key={q.id} className="animate-fade-up p-6 sm:p-8">
        <Badge tone="brand">{q.type === "mcq" ? t("type_mcq") : q.type === "true_false" ? t("type_tf") : t("type_short")}</Badge>
        <h2 dir="auto" className="mt-4 text-xl font-semibold leading-relaxed">{q.prompt}</h2>
        <div className="mt-6 space-y-3">
          {q.type === "short" ? (
            <Input dir="auto" value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} placeholder={t("type_answer")} className="h-12 text-base" />
          ) : (
            options.map((label, i) => {
              const selected = answers[q.id] === values[i];
              return (
                <button key={values[i]} onClick={() => setAnswers({ ...answers, [q.id]: values[i] })} dir="auto"
                  className={cn("flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-start transition", selected ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10" : "border-line hover:border-brand-200 hover:bg-surface-2/50")}>
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl text-sm font-bold", selected ? "bg-brand-600 text-white" : "bg-surface-2 text-muted")}>{String.fromCharCode(65 + i)}</span>
                  <span className="font-medium">{label}</span>
                </button>
              );
            })
          )}
        </div>
      </Card>
      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setIndex(index - 1)} disabled={index === 0}><ChevronLeft className="size-4 rtl:rotate-180" />{t("previous")}</Button>
        <div className="hidden gap-1.5 sm:flex">
          {quiz.questions.map((qq, i) => (
            <button key={qq.id} onClick={() => setIndex(i)} aria-label={`${t("question")} ${i + 1}`}
              className={cn("size-2.5 rounded-full transition", i === index ? "w-6 bg-brand-600" : answers[qq.id] ? "bg-brand-300" : "bg-line")} />
          ))}
        </div>
        {index < quiz.questions.length - 1 ? (
          <Button onClick={() => setIndex(index + 1)}>{t("next")}<ChevronRight className="size-4 rtl:rotate-180" /></Button>
        ) : (
          <Button variant="accent" onClick={submit} loading={submitting}>{t("submit")}</Button>
        )}
      </div>
    </div>
  );
}
