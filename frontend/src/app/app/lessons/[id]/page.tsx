"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, Check, CheckCircle2, Lightbulb, NotebookPen, Send, Sparkles } from "lucide-react";
import { Button, Card, ErrorState, Skeleton, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useLocale } from "@/lib/providers";
import type { Lesson, TutorReply } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { cn, formatDuration } from "@/lib/utils";

interface Message { role: "user" | "assistant"; content: string; sources?: TutorReply["sources"]; followUps?: string[] }

function Tutor({ lesson }: { lesson: Lesson }) {
  const { t } = useLocale();
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: t("tutor_hello") }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  async function ask(question: string) {
    if (question.trim().length < 2 || loading) return;
    const history = messages.slice(1).map(({ role, content }) => ({ role, content })).slice(-6);
    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setLoading(true);
    try {
      const r = await api<TutorReply>("/api/ai/tutor", { method: "POST", json: { question, lesson_id: lesson.id, history } });
      setMessages((m) => [...m, { role: "assistant", content: r.answer, sources: r.sources, followUps: r.follow_ups }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: e instanceof Error ? e.message : "Error" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[560px] flex-col">
      <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-2.5 animate-fade-up", m.role === "user" && "flex-row-reverse")}>
            {m.role === "assistant" && <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white"><Bot className="size-4" /></div>}
            <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed", m.role === "user" ? "rounded-se-sm bg-brand-600 text-white" : "rounded-ss-sm bg-surface-2")}>
              <p dir="auto" className="whitespace-pre-line">{m.content}</p>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-line pt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{t("sources")}</p>
                  {m.sources.slice(0, 2).map((s, j) => <p key={j} dir="auto" className="rounded-lg bg-surface px-2 py-1.5 text-xs text-muted"><b className="text-ink">{s.lesson}:</b> {s.excerpt}</p>)}
                </div>
              )}
              {m.followUps && m.followUps.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {m.followUps.map((f) => <button key={f} onClick={() => ask(f)} dir="auto" className="rounded-full border border-brand-200 bg-surface px-2.5 py-1 text-xs text-brand-700 transition hover:bg-brand-50 dark:border-brand-500/30 dark:text-brand-200">{f}</button>)}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && <div className="flex gap-1.5 ps-12">{[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: `${i * 120}ms` }} />)}</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void ask(input); }} className="flex gap-2 border-t border-line p-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("ask_placeholder")} dir="auto"
          className="h-11 flex-1 rounded-xl border border-line bg-surface-2/60 px-3.5 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-500/15" />
        <Button type="submit" disabled={loading} aria-label={t("ask")}><Send className="size-4 rtl:-scale-x-100" /></Button>
      </form>
    </div>
  );
}

function Notes({ lesson }: { lesson: Lesson }) {
  const { t } = useLocale();
  const [body, setBody] = useState(lesson.note);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  async function save() {
    setState("saving");
    await api(`/api/lessons/${lesson.id}/note`, { method: "PUT", json: { body } });
    setState("saved");
    setTimeout(() => setState("idle"), 1800);
  }
  return (
    <div className="space-y-3 p-4">
      <Textarea dir="auto" rows={16} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("notes_placeholder")} />
      <Button onClick={save} loading={state === "saving"} variant={state === "saved" ? "secondary" : "primary"} className="w-full">
        {state === "saved" ? <><Check className="size-4 text-emerald-500" />{t("saved")}</> : t("save_notes")}
      </Button>
    </div>
  );
}

export default function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, locale } = useLocale();
  const { data: lesson, error, loading, reload, setData } = useApi<Lesson>(`/api/lessons/${id}`);
  const [tab, setTab] = useState<"tutor" | "notes">("tutor");
  const [completing, setCompleting] = useState(false);

  if (error) return <ErrorState title={t("error_title")} message={error} onRetry={reload} retry={t("retry")} />;
  if (loading || !lesson) return <div className="grid gap-6 xl:grid-cols-3"><Skeleton className="h-[600px] xl:col-span-2" /><Skeleton className="h-[600px]" /></div>;

  async function complete() {
    setCompleting(true);
    try {
      setData(await api<Lesson>(`/api/lessons/${id}/complete`, { method: "POST" }));
    } finally {
      setCompleting(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <div>
          <Link href={`/app/courses/${lesson.course_slug}`} dir="auto" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">{lesson.course_title}</Link>
          <h1 dir="auto" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{lesson.title}</h1>
          <p className="mt-1 text-sm text-muted">{t("lesson")} {lesson.position} · {formatDuration(lesson.duration_min, locale)}</p>
        </div>
        {lesson.key_points.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/60 p-5 dark:border-amber-500/20 dark:bg-amber-500/5">
            <p className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300"><Lightbulb className="size-5" />{t("key_points")}</p>
            <ul className="mt-3 space-y-2">
              {lesson.key_points.map((p, i) => <li key={i} dir="auto" className="flex gap-2 text-sm leading-relaxed"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" />{p}</li>)}
            </ul>
          </Card>
        )}
        <Card className="p-6 sm:p-8">
          <article dir="auto" className="prose-lesson text-[15px] text-ink/90">
            {lesson.content.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          </article>
        </Card>
        <div className="flex flex-wrap items-center gap-3">
          {lesson.prev_id && <Button href={`/app/lessons/${lesson.prev_id}`} variant="secondary"><ArrowLeft className="size-4 rtl:rotate-180" />{t("prev_lesson")}</Button>}
          <Button onClick={complete} loading={completing} disabled={lesson.completed} variant={lesson.completed ? "secondary" : "primary"} className="ms-auto">
            <CheckCircle2 className={cn("size-4", lesson.completed && "text-emerald-500")} />{lesson.completed ? t("completed_lesson") : t("mark_complete")}
          </Button>
          {lesson.next_id && <Button href={`/app/lessons/${lesson.next_id}`} variant="secondary">{t("next_lesson")}<ArrowRight className="size-4 rtl:rotate-180" /></Button>}
        </div>
      </div>
      <Card className="h-fit overflow-hidden xl:sticky xl:top-24">
        <div className="flex border-b border-line p-1.5">
          {([["tutor", Sparkles, t("tab_tutor")], ["notes", NotebookPen, t("tab_notes")]] as const).map(([key, Icon, label]) => (
            <button key={key} onClick={() => setTab(key)} className={cn("flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium transition", tab === key ? "bg-surface-2 text-ink" : "text-muted hover:text-ink")}>
              <Icon className="size-4" />{label}
            </button>
          ))}
        </div>
        {tab === "tutor" ? <Tutor key={lesson.id} lesson={lesson} /> : <Notes key={lesson.id} lesson={lesson} />}
      </Card>
    </div>
  );
}
