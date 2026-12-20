"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BookOpen, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { TopControls } from "@/components/shell";
import { Button, Input, Label } from "@/components/ui";
import { useAuth, useLocale } from "@/lib/providers";

const DEMO = [
  { key: "demo_student", email: "student@noor.dev", icon: GraduationCap },
  { key: "demo_teacher", email: "teacher@noor.dev", icon: BookOpen },
  { key: "demo_admin", email: "admin@noor.dev", icon: ShieldCheck },
] as const;

export default function LoginPage() {
  const { t } = useLocale();
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("student@noor.dev");
  const [password, setPassword] = useState("noor12345");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/"><Logo label={t("brand")} /></Link>
          <TopControls compact />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12 animate-fade-up">
          <h1 className="text-3xl font-bold tracking-tight">{t("login_title")}</h1>
          <p className="mt-2 text-muted">{t("login_sub")}</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div><Label htmlFor="email">{t("email")}</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div><Label htmlFor="password">{t("password")}</Label><Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
            <Button type="submit" size="lg" className="w-full" loading={loading}>{t("sign_in")}<ArrowRight className="size-4 rtl:rotate-180" /></Button>
          </form>
          <div className="mt-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{t("demo_accounts")}</p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO.map(({ key, email: demo, icon: Icon }) => (
                <button key={key} type="button" onClick={() => { setEmail(demo); setPassword("noor12345"); }}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-medium transition ${email === demo ? "border-brand-400 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200" : "border-line text-muted hover:border-brand-200"}`}>
                  <Icon className="size-5" />{t(key)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-violet-700 to-fuchsia-700 lg:block">
        <div className="bg-grid absolute inset-0 opacity-30" />
        <div className="absolute -end-24 -top-24 size-96 rounded-full bg-accent-400/30 blur-3xl" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <Sparkles className="size-10 text-accent-400" />
          <h2 className="mt-6 max-w-md text-4xl font-bold leading-tight">{t("login_side_title")}</h2>
          <p className="mt-4 max-w-md text-lg text-white/75">{t("login_side_sub")}</p>
          <div className="mt-10 max-w-md space-y-3 rounded-3xl bg-white/10 p-5 backdrop-blur">
            <p className="rounded-2xl rounded-ss-sm bg-white/15 px-4 py-2.5 text-sm">ما الفرق بين التعلم الموجّه وغير الموجّه؟</p>
            <p className="rounded-2xl rounded-se-sm bg-white px-4 py-2.5 text-sm text-slate-800">التعلم الموجّه يستخدم بيانات معنونة بالإجابة الصحيحة، أما غير الموجّه فيكتشف الأنماط دون عناوين…</p>
          </div>
        </div>
      </div>
    </div>
  );
}
