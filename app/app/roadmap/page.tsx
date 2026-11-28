import Link from "next/link";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { AlertTriangle, CalendarClock, Check, FileText, Flag, UserRoundPen } from "lucide-react";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { requireWorkspace } from "@/lib/server/session";
import { can } from "@/lib/domain/permissions";
import { boardCards } from "@/lib/server/list";
import { dateInZone, daysBetween } from "@/lib/domain/time";
import { monthStart } from "@/lib/domain/calendar";
import { docsFor } from "@/lib/domain/docs-needed";
import { Cover } from "@/components/cover";
import { CategoryChip } from "@/components/ui";
import { RoadTimeline } from "./timeline";
import { journey } from "@/lib/server/journey";
import { PathVertical } from "@/components/journey";

export const metadata = { title: "Mi ruta" };
const DOC_COLOR: Record<string, string> = { missing: "var(--lacquer)", in_progress: "var(--conf-estimated)", ready: "var(--leaf-deep)", translated: "var(--leaf-deep)", apostilled: "var(--leaf-deep)" };
const DOC_LABEL: Record<string, string> = { missing: "Falta", in_progress: "En trámite", ready: "Listo", translated: "Traducido", apostilled: "Apostillado" };

export default async function Roadmap() {
  const ctx = await requireWorkspace();
  const ws = ctx.workspace.id;
  if (!can(ctx.actor, "view", { workspaceId: ws, module: "applications" })) redirect("/app");
  const tz = ctx.user.timezone || ctx.workspace.timezone;
  const locale = await getLocale();
  const today = dateInZone(new Date(), tz);
  const cards = (await boardCards(ws, tz)).filter((c) => c.stage === "pursuing" || c.stage === "shortlist");
  const pursuing = cards.filter((c) => c.stage === "pursuing");
  const [events, apps, docs, recs, jr] = await Promise.all([
    db.select().from(s.event).where(and(eq(s.event.workspaceId, ws), isNull(s.event.deletedAt))).orderBy(asc(s.event.startsAt)),
    db.select().from(s.application).where(and(eq(s.application.workspaceId, ws), isNull(s.application.deletedAt))),
    db.select().from(s.document).where(and(eq(s.document.workspaceId, ws), isNull(s.document.deletedAt))),
    db.select().from(s.recommender).where(and(eq(s.recommender.workspaceId, ws), isNull(s.recommender.deletedAt))),
    journey(ws),
  ]);
  const items = apps.length ? await db.select().from(s.applicationItem).where(inArray(s.applicationItem.applicationId, apps.map((a) => a.id))).orderBy(asc(s.applicationItem.position)) : [];
  const ev = events.map((e) => ({ ...e, date: dateInZone(e.startsAt, e.allDay ? e.timezone : tz), ref: e.institutionId ?? e.scholarshipId }));
  const fmt = (d: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

  const routes = pursuing.map((c) => {
    const app = apps.find((a) => a.institutionId === c.refId || a.scholarshipId === c.refId);
    const its = app ? items.filter((i) => i.applicationId === app.id) : [];
    const mine = ev.filter((e) => e.ref === c.refId);
    const upcoming = mine.filter((e) => e.date >= today && !e.completedAt);
    return { c, app, its, done: its.filter((i) => i.done).length, upcoming, next: its.find((i) => !i.done) ?? null, docs: docsFor(its.map((i) => i.label), docs), unverified: upcoming.filter((e) => e.confidence !== "confirmed").length, events: mine };
  });
  const soon = ev.filter((e) => e.date >= today && daysBetween(today, e.date) <= 45 && !e.completedAt && e.kind !== "study_block");
  const missingDocs = docs.filter((d) => d.status === "missing" || d.status === "in_progress");
  const recsPending = recs.filter((r) => r.status !== "sent" && r.status !== "thanked");
  const unverified = soon.filter((e) => e.confidence !== "confirmed");
  const from = monthStart(today), MONTHS = 7;
  const tlRows = routes.map((r) => ({ key: r.c.refId, name: r.c.name, href: r.c.kind === "institution" ? `/app/universities/${r.c.slug}` : `/app/scholarships/${r.c.slug}`, stage: "pursuing", events: r.events.map((e) => ({ id: e.id, date: e.date, kind: e.kind, title: e.title, done: !!e.completedAt, estimated: e.confidence !== "confirmed" })) }));
  const weeks = new Map<number, typeof soon>(); for (const e of soon) { const w = Math.floor(daysBetween(today, e.date) / 7); (weeks.get(w) ?? weeks.set(w, []).get(w)!).push(e); }

  return (
    <div className="grid gap-10">
      <header className="grid gap-2">
        <p className="eyebrow">Mapa del proceso</p>
        <h1 className="text-[clamp(2.2rem,4.5vw,3.25rem)] leading-[1.05]">Mi ruta</h1>
        <p className="max-w-[68ch] text-lg text-ink-2">Ocho etapas, de explorar a partir. Estás en la {jr.current + 1}: <b>{jr.stations[jr.current].title}</b>. Abajo: tus fechas, lo que ya tienes y lo que falta{pursuing.length ? ` en tus ${pursuing.length} ${pursuing.length === 1 ? "solicitud" : "solicitudes"}` : ""}.</p>
      </header>

      <section aria-label="Tu camino" className="card-x overflow-hidden bg-[color-mix(in_srgb,var(--sky-soft)_60%,var(--card))] px-4 py-8">
        <PathVertical stations={jr.stations} current={jr.current} next={jr.next} />
      </section>

      {/* What's missing / what's coming — the executive summary */}
      <section className="grid gap-4 md:grid-cols-4" aria-label="Resumen">
        {[
          { icon: CalendarClock, n: soon.length, label: "fechas en 45 días", href: "#soon", c: "var(--sky-deep)" },
          { icon: FileText, n: missingDocs.length, label: "documentos pendientes", href: "/app/documents", c: "var(--lacquer)" },
          { icon: UserRoundPen, n: recsPending.length, label: "cartas por recibir", href: "/app/people", c: "#7C6CF2" },
          { icon: AlertTriangle, n: unverified.length, label: "fechas por verificar", href: "#soon", c: "var(--conf-estimated)" },
        ].map((x) => (
          <Link key={x.label} href={x.href} className="card-x grid gap-1 p-5">
            <x.icon size={20} strokeWidth={2} style={{ color: x.c }} aria-hidden />
            <span className="font-display text-4xl tabular-nums" style={{ color: x.c }}>{x.n}</span>
            <span className="text-sm font-bold text-ink-2">{x.label}</span>
          </Link>
        ))}
      </section>

      {routes.length === 0 ? (
        <div className="card-x grid justify-items-start gap-3 p-8"><h2 className="text-2xl">Aún no hay rutas</h2><p className="text-ink-2">Marca una universidad o beca como “Voy por ella” y aparecerá aquí con su checklist, fechas y documentos.</p><Link href="/app/list" className="font-bold underline">Ir a Mi lista</Link></div>
      ) : (
        <>
          <section className="grid gap-3" aria-labelledby="tl"><h2 id="tl" className="section-title">Línea de tiempo</h2>
            <RoadTimeline rows={tlRows} from={from} months={MONTHS} today={today} />
          </section>

          <section className="grid gap-4" aria-labelledby="routes"><h2 id="routes" className="section-title">Tus rutas</h2>
            <div className="grid gap-5 lg:grid-cols-2">
              {routes.map((r) => {
                const pct = r.its.length ? Math.round((r.done / r.its.length) * 100) : 0;
                const href = r.c.kind === "institution" ? `/app/universities/${r.c.slug}` : `/app/scholarships/${r.c.slug}`;
                return (
                  <article key={r.c.refId} className="card-x overflow-hidden" data-testid="route-card">
                    <div className="grid grid-cols-[120px_1fr]">
                      <Cover src={r.c.cover} seed={r.c.slug} category={r.c.category} alt="" className="h-full min-h-32" />
                      <div className="grid gap-2 p-5">
                        <div className="flex flex-wrap items-center gap-2">{r.c.category && <CategoryChip category={r.c.category} label={r.c.category} />}<span className="text-xs font-bold text-mute">{r.app ? r.app.status : "sin solicitud"}</span></div>
                        <Link href={href} className="font-display text-xl leading-snug hover:underline">{r.c.name}</Link>
                        <div className="grid gap-1"><div className="flex justify-between text-xs font-bold text-ink-2"><span>Checklist</span><span className="tabular-nums">{r.done}/{r.its.length}</span></div>
                          <div className="h-2 overflow-hidden rounded-full bg-paper-2"><div className="h-full rounded-full bg-[var(--leaf)]" style={{ width: `${pct}%` }} /></div></div>
                      </div>
                    </div>
                    <div className="grid gap-4 border-t border-line p-5 sm:grid-cols-2">
                      <div className="grid content-start gap-2">
                        <p className="label-sc">Próximas fechas</p>
                        {r.upcoming.length ? r.upcoming.slice(0, 4).map((e) => <Link key={e.id} href={`/app/calendar?e=${e.id}`} className="flex justify-between gap-2 text-sm"><span className="truncate font-bold">{e.title}</span><span className="shrink-0 tabular-nums text-mute">{fmt(e.date)}{e.confidence !== "confirmed" ? " · est." : ""}</span></Link>) : <p className="text-sm text-mute">Sin fechas próximas</p>}
                      </div>
                      <div className="grid content-start gap-2">
                        <p className="label-sc">Documentos</p>
                        {r.docs.length ? r.docs.map((d) => <p key={d.name} className="flex justify-between gap-2 text-sm"><span className="truncate">{d.name}</span><span className="shrink-0 font-bold" style={{ color: DOC_COLOR[d.status] }}>{DOC_LABEL[d.status] ?? d.status}</span></p>) : <p className="text-sm text-mute">—</p>}
                      </div>
                    </div>
                    {r.next && <Link href="/app/applications" className="flex items-center gap-2 border-t border-line bg-paper-2/60 px-5 py-3 text-sm font-bold"><Flag size={16} className="text-[var(--brand)]" aria-hidden />Siguiente paso: {r.next.label}</Link>}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      <section id="soon" className="grid gap-4" aria-labelledby="soon-t"><h2 id="soon-t" className="section-title">Qué se aproxima</h2>
        {[...weeks.entries()].sort((a, b) => a[0] - b[0]).map(([w, list]) => (
          <div key={w} className="grid gap-2 sm:grid-cols-[140px_1fr]">
            <p className="label-sc pt-1">{w === 0 ? "Esta semana" : w === 1 ? "Próxima semana" : `En ${w} semanas`}</p>
            <ul className="card-x divide-y divide-[var(--line)]">{list.map((e) => (
              <li key={e.id}><Link href={`/app/calendar?e=${e.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-paper-2/60">
                <span className="w-14 shrink-0 text-sm font-bold tabular-nums text-ink-2">{fmt(e.date)}</span>
                <span className="min-w-0 flex-1 truncate font-bold">{e.title}</span>
                {e.confidence !== "confirmed" ? <span className="text-xs font-bold text-[var(--conf-estimated)]">por verificar</span> : <Check size={14} className="text-[var(--leaf-deep)]" aria-label="confirmada" />}
              </Link></li>))}</ul>
          </div>
        ))}
      </section>
    </div>
  );
}
