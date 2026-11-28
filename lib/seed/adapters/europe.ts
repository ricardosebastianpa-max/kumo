/**
 * Adapter: "becas-europa-2027" research pack → SeedPack v1 (scholarships + events).
 * Follows the pack's import_rules: upsert by slug, kind=contexto_pais becomes a country note (scope "context"),
 * status=descartada is kept but hidden by default, estimated/unverified dates stay flagged, and entries already
 * present in the global list (same normalised name) are skipped by the caller.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SeedPack } from "../schema";

const SCOPE: Record<string, string> = { institucional: "institutional", gobierno: "government", gobierno_regional: "local_government", privada: "private", fundacion: "private", "fundación": "private" };
const CONF: Record<string, "confirmed" | "estimated" | "unverified"> = { confirmada: "confirmed", estimada: "estimated", "por verificar": "unverified" };
const PRIO: Record<string, "critical" | "high" | "medium" | "low"> = { "crítica": "critical", alta: "high", media: "medium", baja: "low" };
export const normName = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function isEuropePack(j: any): boolean { return !!j?.seed_pack?.slug && Array.isArray(j?.scholarships) && j.scholarships.some((x: any) => String(x.slug ?? "").startsWith("eu-")); }

export function convertEurope(j: any, existingNames: Set<string> = new Set()): SeedPack {
  const sch: SeedPack["scholarships"] = [];
  const events: SeedPack["events"] = [];
  const kept = new Set<string>();
  for (const x of j.scholarships as any[]) {
    if (x.kind === "beca" && (x.tags ?? []).includes("ya-en-licenciatura") && existingNames.has(normName(x.name))) continue;
    kept.add(x.slug);
    const host = (() => { try { return new URL(x.source?.url).hostname.replace(/^www\./, ""); } catch { return null; } })();
    sch.push({
      slug: x.slug, name: x.name, country: x.country ?? undefined, region: x.region ?? undefined,
      scope: x.kind === "contexto_pais" ? "context" : SCOPE[x.scope] ?? x.scope,
      coverage: { ...x.coverage, summary: x.coverage?.summary ?? null },
      eligibility: { ...x.eligibility, fieldsFit: x.fields_fit ?? null, layer: x.layer_label ?? null, status: x.status ?? null, tags: x.tags ?? [], deadlineLabel: x.deadline?.label ?? null },
      howToApply: x.how_to_apply ?? undefined, deadlineText: x.deadline?.label ?? undefined, notes: x.notes ?? undefined,
      confidence: CONF[x.source?.confidence ?? x.deadline?.confidence] ?? "unverified",
      source: x.source?.url ? { url: x.source.url, title: host ?? x.source.url } : null,
    });
  }
  const seen = new Set<string>();
  for (const e of j.events as any[]) {
    if (e.related && !kept.has(e.related)) continue;
    seen.add(`${e.related}|${e.date}`);
    events.push({ key: `eu-ev:${e.related ?? "x"}:${e.date}`, kind: e.type === "window_open" ? "window" : e.type ?? "deadline", title: e.title, notes: e.notes || undefined, date: e.date, endDate: e.end_date ?? null, time: null,
      timezone: "Europe/Madrid", confidence: CONF[e.confidence] ?? "unverified", priority: PRIO[e.priority] ?? "medium", related: e.related ?? null, source: e.source ? { url: e.source, title: e.source.replace(/^https?:\/\/(www\.)?/, "") } : null });
  }
  for (const x of j.scholarships as any[]) {
    const d = x.deadline?.date;
    if (x.kind !== "beca" || !d || !kept.has(x.slug) || seen.has(`${x.slug}|${d}`)) continue;
    events.push({ key: `eu:${x.slug}`, kind: "deadline", title: `Cierre beca: ${x.name}`, date: d, timezone: "Europe/Madrid", confidence: CONF[x.deadline.confidence] ?? "unverified", priority: "medium", related: x.slug, source: null });
  }
  return { schemaVersion: 1, slug: j.seed_pack.slug, version: j.seed_pack.version ?? "1", title: j.seed_pack.name ?? "Becas Europa", budgets: [], fx: [], institutions: [], programs: [], scholarships: sch, exams: [], events, targetList: [], requirementTemplates: [], studyGoals: [], studyPlans: [], studyResources: [] };
}
