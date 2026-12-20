"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, BookOpen, GraduationCap, LayoutDashboard, Languages, LogOut, Menu, Moon, Search, Sparkles, Sun, X } from "lucide-react";
import { useAuth, useLocale, useTheme } from "@/lib/providers";
import type { DictKey } from "@/lib/i18n-dict";
import { cn } from "@/lib/utils";
import { Avatar } from "./ui";
import { Logo } from "./logo";

interface NavItem { href: string; label: DictKey; icon: React.ComponentType<{ className?: string }>; roles?: string[] }
const NAV: { section: DictKey; items: NavItem[] }[] = [
  { section: "nav_main", items: [
    { href: "/app", label: "nav_dashboard", icon: LayoutDashboard },
    { href: "/app/courses", label: "nav_courses", icon: BookOpen },
    { href: "/app/my-learning", label: "nav_my_learning", icon: GraduationCap, roles: ["student"] },
  ] },
  { section: "nav_teaching", items: [
    { href: "/app/studio", label: "nav_studio", icon: Sparkles, roles: ["teacher", "admin"] },
    { href: "/app/analytics", label: "nav_analytics", icon: BarChart3, roles: ["teacher", "admin"] },
  ] },
];

export function TopControls({ compact }: { compact?: boolean }) {
  const { t, toggle } = useLocale();
  const { dark, toggle: toggleTheme } = useTheme();
  return (
    <div className="flex items-center gap-1">
      <button onClick={toggle} className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-ink" aria-label="Language">
        <Languages className="size-4" />{!compact && <span>{t("switch_lang")}</span>}
      </button>
      <button onClick={toggleTheme} className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-ink" aria-label={t("theme")}>
        {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const { t } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center"><Logo className="animate-pulse" /></div>;
  }

  const sidebar = (
    <aside className="flex h-full flex-col gap-6 p-5">
      <Link href="/app"><Logo label={t("brand")} /></Link>
      <nav className="flex-1 space-y-6">
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.roles || i.roles.includes(user.role));
          if (!items.length) return null;
          return (
            <div key={group.section}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/80">{t(group.section)}</p>
              <ul className="space-y-1">
                {items.map(({ href, label, icon: Icon }) => {
                  const active = href === "/app" ? pathname === "/app" : pathname.startsWith(href);
                  return (
                    <li key={href}>
                      <Link href={href} className={cn("group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                        active ? "bg-brand-600 text-white shadow-glow" : "text-muted hover:bg-surface-2 hover:text-ink")}>
                        <Icon className={cn("size-[18px]", active ? "text-white" : "text-muted group-hover:text-brand-500")} />
                        {t(label)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="rounded-2xl bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-600 p-4 text-white">
        <Sparkles className="size-5 text-accent-400" />
        <p className="mt-2 text-sm font-semibold">{t("ask_tutor")}</p>
        <p className="mt-1 text-xs text-white/75">{t("ask_tutor_sub")}</p>
      </div>
      <div className="flex items-center gap-3 rounded-2xl border border-line p-3">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs capitalize text-muted">{user.role}</p>
        </div>
        <button onClick={logout} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-rose-500" aria-label={t("nav_logout")} title={t("nav_logout")}>
          <LogOut className="size-4 rtl:rotate-180" />
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen">
      <div className="fixed inset-y-0 start-0 z-30 hidden w-72 border-e border-line bg-surface lg:block">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 start-0 w-72 animate-fade-up bg-surface">
            <button className="absolute end-3 top-5 grid size-9 place-items-center rounded-xl text-muted" onClick={() => setOpen(false)} aria-label="Close"><X className="size-5" /></button>
            {sidebar}
          </div>
        </div>
      )}
      <div className="lg:ps-72">
        <header className="glass sticky top-0 z-20 border-b border-line">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-8">
            <button className="grid size-9 place-items-center rounded-xl text-muted hover:bg-surface-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="size-5" /></button>
            <form className="relative max-w-md flex-1" onSubmit={(e) => { e.preventDefault(); router.push(`/app/courses?q=${encodeURIComponent(query)}`); }}>
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search_placeholder")}
                className="h-10 w-full rounded-xl border border-line bg-surface-2/60 ps-10 pe-3 text-sm outline-none transition focus:border-brand-400 focus:bg-surface focus:ring-4 focus:ring-brand-500/15" />
            </form>
            <div className="ms-auto"><TopControls /></div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl animate-fade-up px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
