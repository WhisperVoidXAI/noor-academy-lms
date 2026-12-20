"use client";

import { useState } from "react";
import { AlertTriangle, BookMarked, CheckCircle2, Cpu, Sparkles, Trash2, Wand2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, EmptyState, Input, Label, PageHeader, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useLocale } from "@/lib/providers";
import type { CourseCard, GeneratedQuestion, GenerationResult } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

const SAMPLE = `Photosynthesis is the process by which green plants convert light energy into chemical energy. It takes place mainly in the chloroplasts of leaf cells, which contain the green pigment chlorophyll. During photosynthesis, plants absorb carbon dioxide from the air and water from the soil. Using energy from sunlight, they produce glucose and release oxygen as a by-product.

The process has two main stages. The light-dependent reactions occur in the thylakoid membranes and produce ATP and NADPH. The Calvin cycle takes place in the stroma and uses ATP and NADPH to fix carbon dioxide into glucose. Factors such as light intensity, carbon dioxide concentration and temperature affect the rate of photosynthesis.`;

type QType = "mcq" | "true_false" | "short";

function QualityPill({ score }: { score: number }) {
  const tone = score >= 80 ? "green" : score >= 60 ? "amber" : "red";
  return <Badge tone={tone}>{Math.round(score)}</Badge>;
}

export default function StudioPage() {
  const { t } = useLocale();
  const { data: courses } = useApi<CourseCard[]>("/api/courses?sort=title");
  const [text, setText] = useState("");
  const [types, setTypes] = useState<QType[]>(["mcq", "true_false", "short"]);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState(6);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [courseId, setCourseId] = useState<number | "">("");
  const [title, setTitle] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function generate() {
    setLoading(true); setError(null); setSaved(false);
    try {
      const r = await api<GenerationResult>("/api/ai/quiz", { method: "POST", json: { text, count, types, difficulty } });
      setResult(r); setQuestions(r.questions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    if (!courseId || !questions.length) return;
    setSaving(true); setError(null);
    try {
      await api("/api/quizzes", { method: "POST", json: { course_id: courseId, title: title || "AI quiz", time_limit_min: Math.max(5, questions.length * 2), questions } });
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  const toggle = (type: QType) => setTypes((cur) => (cur.includes(type) ? (cur.length > 1 ? cur.filter((x) => x !== type) : cur) : [...cur, type]));
  const avg = questions.length ? questions.reduce((a, q) => a + q.quality_score, 0) / questions.length : 0;

  return (
    <div>
      <PageHeader title={t("studio_title")} subtitle={t("studio_sub")} />
      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="h-fit xl:sticky xl:top-24 xl:col-span-2">
          <CardHeader title={t("lesson_text")} icon={<Wand2 className="size-5" />} action={<button onClick={() => setText(SAMPLE)} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">{t("use_sample")}</button>} />
          <div className="space-y-5 p-5 sm:p-6">
            <Textarea dir="auto" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("lesson_text_ph")} />
            <p className="-mt-3 text-end text-xs text-muted">{text.length} / 80+</p>
            <div>
              <Label>{t("question_types")}</Label>
              <div className="flex flex-wrap gap-2">
                {([["mcq", t("type_mcq")], ["true_false", t("type_tf")], ["short", t("type_short")]] as const).map(([key, label]) => (
                  <button key={key} onClick={() => toggle(key)} className={cn("rounded-xl border px-3 py-2 text-sm font-medium transition", types.includes(key) ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200" : "border-line text-muted")}>{label}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t("difficulty")}</Label>
                <div className="flex rounded-xl border border-line p-1">
                  {(["easy", "medium", "hard"] as const).map((d) => (
                    <button key={d} onClick={() => setDifficulty(d)} className={cn("flex-1 rounded-lg py-1.5 text-xs font-medium transition", difficulty === d ? "bg-brand-600 text-white" : "text-muted")}>{t(d)}</button>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="count">{t("count")}: <b>{count}</b></Label>
                <input id="count" type="range" min={1} max={15} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-3 w-full accent-brand-600" />
              </div>
            </div>
            {error && <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"><AlertTriangle className="size-4" />{error}</p>}
            <Button size="lg" className="w-full" onClick={generate} loading={loading} disabled={text.trim().length < 80}>
              <Sparkles className="size-4" />{loading ? t("generating") : t("generate")}
            </Button>
          </div>
        </Card>

        <div className="space-y-4 xl:col-span-3">
          {!result && <EmptyState icon={<Sparkles className="size-5" />} title={t("studio_empty")} />}
          {result && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <Card className="p-4"><p className="text-xs text-muted">{t("generated")}</p><p className="text-2xl font-bold">{questions.length}</p></Card>
                <Card className="p-4"><p className="text-xs text-muted">{t("quality")}</p><p className="text-2xl font-bold">{Math.round(avg)}<span className="text-sm text-muted">/100</span></p></Card>
                <Card className="p-4"><p className="flex items-center gap-1 text-xs text-muted"><Cpu className="size-3.5" />{t("engine")}</p><p className="text-lg font-bold capitalize">{result.engine}</p></Card>
              </div>
              {questions.map((q, i) => (
                <Card key={i} className="animate-fade-up p-5" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">{i + 1}</span>
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="brand">{q.type === "mcq" ? t("type_mcq") : q.type === "true_false" ? t("type_tf") : t("type_short")}</Badge>
                        <Badge>{t(q.difficulty)}</Badge>
                        <span className="ms-auto flex items-center gap-1.5 text-xs text-muted">{t("quality")} <QualityPill score={q.quality_score} /></span>
                      </div>
                      <p dir="auto" className="font-medium leading-relaxed">{q.prompt}</p>
                      {q.choices.length > 0 && (
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {q.choices.map((c) => (
                            <li key={c} dir="auto" className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-sm", c === q.answer ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200" : "border-line")}>
                              {c === q.answer && <CheckCircle2 className="size-4 shrink-0" />}{c}
                            </li>
                          ))}
                        </ul>
                      )}
                      {q.type === "short" && <p className="text-sm"><span className="text-muted">{t("answer")}: </span><b dir="auto">{q.answer}</b></p>}
                      {q.quality_issues.length > 0 && <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{q.quality_issues.join(" · ")}</p>}
                    </div>
                    <button onClick={() => setQuestions(questions.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" aria-label={t("remove")}><Trash2 className="size-4" /></button>
                  </div>
                </Card>
              ))}
              {questions.length > 0 && (
                <Card className="p-5">
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <div><Label htmlFor="qt">{t("quiz_title")}</Label><Input id="qt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Photosynthesis check-in" /></div>
                    <div><Label htmlFor="qc">{t("course")}</Label>
                      <Select id="qc" className="h-11 w-full" value={courseId} onChange={(e) => setCourseId(e.target.value ? Number(e.target.value) : "")}>
                        <option value="">—</option>{courses?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                      </Select>
                    </div>
                    <Button size="lg" onClick={save} loading={saving} disabled={!courseId || saved} variant={saved ? "secondary" : "primary"}>
                      {saved ? <><CheckCircle2 className="size-4 text-emerald-500" />{t("saved_quiz")}</> : <><BookMarked className="size-4" />{t("save_quiz")}</>}
                    </Button>
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
