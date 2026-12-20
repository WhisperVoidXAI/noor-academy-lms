import { cn } from "@/lib/utils";

export function Logo({ className, label }: { className?: string; label?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <span className="relative grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 via-violet-500 to-fuchsia-500 text-white shadow-glow">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3v3M12 18v3M4.2 7.5l2.6 1.5M17.2 15l2.6 1.5M4.2 16.5l2.6-1.5M17.2 9l2.6-1.5" />
          <circle cx="12" cy="12" r="3.2" fill="currentColor" />
        </svg>
        <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-accent-400 ring-2 ring-surface" />
      </span>
      {label && <span className="text-lg">{label}</span>}
    </span>
  );
}
