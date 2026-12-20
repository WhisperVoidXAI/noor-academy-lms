import { clsx, type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const COVERS: Record<string, string> = {
  indigo: "from-indigo-500 via-violet-500 to-fuchsia-500",
  sky: "from-sky-500 via-cyan-500 to-teal-400",
  amber: "from-amber-400 via-orange-500 to-rose-500",
  emerald: "from-emerald-500 via-teal-500 to-cyan-500",
  rose: "from-rose-500 via-pink-500 to-purple-500",
  violet: "from-violet-600 via-purple-500 to-indigo-500",
};

export const coverClass = (cover: string) => COVERS[cover] ?? COVERS.indigo;

export function formatDuration(minutes: number, locale: string): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "ar") return h ? `${h} س ${m ? `${m} د` : ""}`.trim() : `${m} دقيقة`;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m} min`;
}

export function initials(name: string): string {
  return name
    .replace(/^(Dr\.|د\.)\s*/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function scoreTone(score: number | null | undefined): "good" | "ok" | "bad" | "none" {
  if (score == null) return "none";
  return score >= 80 ? "good" : score >= 60 ? "ok" : "bad";
}

export const isArabic = (text: string) => /[\u0600-\u06FF]/.test(text);
