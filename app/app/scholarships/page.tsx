import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { and, eq, isNull, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { requireWorkspace } from "@/lib/server/session";
import { can } from "@/lib/domain/permissions";
import { stagesFor } from "@/lib/server/list";
import { dateInZone, daysBetween } from "@/lib/domain/time";
import { isFullCoverage, regionOf } from "@/lib/domain/regions";
import { ExploreTabs } from "@/components/explore-tabs";
import { SchHub, type SchRow } from "./hub";
import { ensureEurope } from "@/lib/server/europe";

export async function generateMetadata() { return { title: (await getTranslations("catalog"))("schTitle") }; }
export default async function Scholarships({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const ctx = await requireWorkspace();
  const ws = ctx.workspace.id;
  if (!can(ctx.actor, "view", { workspaceId: ws, module: "catalog" })) redirect("/app");
  await ensureEurope(ws, ctx.user.id);
  const tz = ctx.user.timezone || ctx.workspace.timezone;
  const today = dateInZone(new Date(), tz);
  const [rows, evs] = await Promise.all([
    db.select().from(s.scholarship).where(and(eq(s.scholarship.workspaceId, ws), isNull(s.scholarship.deletedAt))),
    db.select({ sid: s.event.scholarshipId, at: s.event.startsAt, tz: s.event.timezone }).from(s.event).where(and(eq(s.event.workspaceId, ws), isNull(s.event.deletedAt), isNotNull(s.event.scholarshipId))),
  ]);
  const stages = await stagesFor(ws, rows.map((x) => x.id));
  const next = new Map<string, string>();
  for (const e of evs) { const d = dateInZone(e.at, e.tz); if (d >= today && (!next.has(e.sid!) || d < next.get(e.sid!)!)) next.set(e.sid!, d); }
  const contexts = rows.filter((x) => x.scope === "context").map((x) => ({ country: x.country ?? "", name: x.name, summary: (x.coverage as { summary?: string } | null)?.summary ?? x.notes ?? "" }));
  const list: SchRow[] = rows.filter((x) => x.scope !== "context").map((x) => {
    const cov = x.coverage as { text?: string; summary?: string; items?: string[]; type?: string; tuition_pct?: number | null; tuition_pct_max?: number | null; housing?: unknown; monthly_stipend?: { amount: number; currency: string } | null } | null;
    const el = (x.eligibility ?? {}) as { nicaragua?: string; status?: string; fieldsFit?: string; layer?: string };
    const tags: string[] = [];
    if (cov?.tuition_pct != null) tags.push(cov.tuition_pct >= 100 ? "Matrícula 100%" : `Matrícula ${cov.tuition_pct}${cov.tuition_pct_max && cov.tuition_pct_max !== cov.tuition_pct ? `–${cov.tuition_pct_max}` : ""}%`);
    if (cov?.monthly_stipend?.amount) tags.push(`${cov.monthly_stipend.currency === "EUR" ? "€" : ""}${cov.monthly_stipend.amount}/mes`);
    if (cov?.housing) tags.push("Alojamiento");
    const coverage = (cov?.summary ?? cov?.text ?? (cov?.items ?? []).join(", ")) || null;
    const d = next.get(x.id) ?? null;
    return { id: x.id, slug: x.slug, name: x.name, country: x.country, region: regionOf(x.country ?? x.region), scope: x.scope, confidence: x.confidence, coverage,
      full: (cov?.tuition_pct ?? 0) >= 100 && !!(cov?.housing || cov?.monthly_stipend) || isFullCoverage(`${coverage ?? ""} ${cov?.type ?? ""}`), deadline: d, days: d ? daysBetween(today, d) : null, stage: stages.get(x.id) ?? "exploring",
      eligible: (el.nicaragua === "si" ? "yes" : el.nicaragua === "no" ? "no" : el.nicaragua ? "check" : null) as SchRow["eligible"], discarded: el.status === "descartada", tags, deadlineLabel: x.deadlineText };
  }).sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));
  return (
    <div className="grid gap-8">
      <ExploreTabs active="schs" />
      <SchHub key={JSON.stringify(sp)} rows={list} contexts={contexts} canList={can(ctx.actor, "edit", { workspaceId: ws, module: "list" })} initial={sp} />
    </div>
  );
}
