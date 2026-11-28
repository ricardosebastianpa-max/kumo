"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookOpen, Bot, Route, CalendarDays, ClipboardCheck, Compass, FileText, Gauge, Heart, HeartHandshake, MoreHorizontal, NotebookPen, Sun, Timer, TrendingUp, UserRoundPen } from "lucide-react";

const GROUPS = [
  { key: "main", items: [{ href: "/app", key: "today", icon: Sun, exact: true }, { href: "/app/roadmap", key: "roadmap", icon: Route }, { href: "/app/universities", key: "explore", icon: Compass, also: ["/app/scholarships"] }, { href: "/app/list", key: "list", icon: Heart, also: ["/app/compare"] }, { href: "/app/csca", key: "study", icon: BookOpen, also: ["/app/study"] }, { href: "/app/calendar", key: "calendar", icon: CalendarDays }] },
  { key: "process", items: [{ href: "/app/applications", key: "applications", icon: ClipboardCheck }, { href: "/app/documents", key: "documents", icon: FileText }, { href: "/app/people", key: "people", icon: UserRoundPen }, { href: "/app/essays", key: "essays", icon: NotebookPen }] },
  { key: "familyG", compact: true, items: [{ href: "/app/progress", key: "progress", icon: TrendingUp }, { href: "/app/focus", key: "focus", icon: Timer }, { href: "/app/family", key: "family", icon: HeartHandshake }, { href: "/app/copilot", key: "copilot", icon: Bot }, { href: "/app/model", key: "model", icon: Gauge }, { href: "/app/more", key: "more", icon: MoreHorizontal }] },
] as const;
export const NAV_COLORS: Record<string, string> = { roadmap: "var(--gold)", documents: "#4FB3BF", people: "#FF8FA3", essays: "#7C6CF2", progress: "var(--leaf)", focus: "#FF9F43", family: "#FF6F91", copilot: "var(--sky)", model: "#8D99AE" };
const COLORS: Record<string, string> = { ...NAV_COLORS, today: "var(--sun)", calendar: "var(--sky)", list: "var(--brand)", explore: "var(--leaf)", applications: "#A570FF", study: "#FF9F43", more: "var(--mute)" };
const ITEMS = [
  { href: "/app", key: "today", icon: Sun, exact: true },
  { href: "/app/roadmap", key: "roadmap", icon: Route },
  { href: "/app/csca", key: "study", icon: BookOpen, also: ["/app/study"] },
  { href: "/app/universities", key: "explore", icon: Compass, also: ["/app/scholarships", "/app/list", "/app/compare"] },
  { href: "/app/more", key: "more", icon: MoreHorizontal },
] as const;

/** Desktop: left rail. Mobile: 5-item bottom bar in the thumb zone. */
export function AppNav({ part = "both" }: { part?: "desktop" | "mobile" | "both" }) {
  const t = useTranslations("nav");
  const path = usePathname();
  const under = (h: string) => path === h || path.startsWith(h + "/");
  const active = (href: string, exact?: boolean, also?: readonly string[]) => (exact ? path === href : under(href) || !!also?.some(under));
  return (
    <>
      {part !== "mobile" && <nav aria-label={t("main")} className="hidden flex-col gap-5 lg:flex">
        {GROUPS.map((g) => "compact" in g ? (
          <div key={g.key} className="grid gap-1.5">
            <p className="px-3 text-xs font-black uppercase tracking-wide text-mute">{t(`groups.${g.key}`)}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {g.items.map((it) => {
                const on = active(it.href);
                const Icon = it.icon;
                return (
                  <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} title={t(it.key)}
                    className={`grid justify-items-center gap-0.5 rounded-xl border-2 px-1 py-2 text-[11px] font-bold leading-tight ${on ? "border-[var(--sky)] bg-[var(--sky-soft)] text-[var(--sky-deep)]" : "border-transparent text-ink-2 hover:bg-paper-2"}`}>
                    <Icon size={20} strokeWidth={2.25} aria-hidden style={{ color: COLORS[it.key] }} /><span className="w-full truncate text-center">{t(it.key)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div key={g.key} className="grid gap-1">
            {g.key !== "main" && <p className="px-3 text-xs font-black uppercase tracking-wide text-mute">{t(`groups.${g.key}`)}</p>}
            {g.items.map((it) => {
              const on = active(it.href, "exact" in it, "also" in it ? it.also : undefined);
              const Icon = it.icon;
              const big = g.key === "main";
              return (
                <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-3 font-bold transition-colors ${big ? "h-12 text-[1rem]" : "h-10 text-[0.94rem]"} ${on ? "border-[var(--sky)] bg-[var(--sky-soft)] text-[var(--sky-deep)]" : "border-transparent text-ink-2 hover:bg-paper-2 hover:text-ink"}`}>
                  <Icon size={big ? 24 : 20} strokeWidth={2.25} aria-hidden style={{ color: COLORS[it.key] }} />{t(it.key)}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>}
      {part !== "desktop" && <nav aria-label={t("main")} className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {ITEMS.map(({ href, key, icon: Icon, ...r }) => {
            const on = active(href, "exact" in r, "also" in r ? r.also : undefined);
            return (
              <li key={href}>
                <Link href={href} aria-current={on ? "page" : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${on ? "text-[var(--sky-deep)]" : "text-mute"}`}>
                  <Icon size={24} strokeWidth={2.25} aria-hidden style={{ color: on ? "var(--sky)" : COLORS[key] }} />{t(key)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>}
    </>
  );
}
