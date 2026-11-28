"use client";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { ShortlistToggle } from "@/components/client/stage";
import { ConfidenceBadge, inputCls } from "@/components/ui";
import type { Stage } from "@/app/actions/list";
import { REGIONS } from "@/lib/domain/regions";

export interface SchRow { id: string; slug: string; name: string; country: string | null; region: string; scope: string | null; confidence: "confirmed" | "estimated" | "unverified"; coverage: string | null; full: boolean; deadline: string | null; days: number | null; stage: Stage; eligible: "yes" | "no" | "check" | null; discarded: boolean; tags: string[]; deadlineLabel: string | null }
const SCOPES: Record<string, string> = { institutional: "Institucional", government: "Gobierno", local_government: "Gobierno local", private: "Privada" };
const CONF: Record<string, string> = { confirmed: "Confirmado", estimated: "Estimado", unverified: "Por verificar" };
const REGION_TINT: Record<string, string> = { Europa: "#2E4A8C", Asia: "#A51C30", Norteamérica: "#0E1B33", Latinoamérica: "#2F9E61", Oceanía: "#1E86D1", "Medio Oriente y África": "#B8902F", Global: "#5F6A80" };

/** Scholarship hub: regions, a 90-day deadline radar, rich filters (URL-seeded) and visual cards. */
export function SchHub({ rows, contexts = [], canList, initial = {} }: { rows: SchRow[]; contexts?: { country: string; name: string; summary: string }[]; canList: boolean; initial?: Record<string, string | undefined> }) {
  const locale = useLocale();
  const [q, setQ] = useState(initial.q ?? "");
  const [region, setRegion] = useState(() => { const r = (initial.region ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().slice(0, 4); return r ? REGIONS.find((g) => g.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().startsWith(r)) ?? (r === "euro" ? "Europa" : r === "nort" ? "Norteamérica" : "") : ""; });
  const [country, setCountry] = useState(initial.country ?? "");
  const [scope, setScope] = useState(initial.scope ?? "");
  const [full, setFull] = useState(initial.full === "1");
  const [win, setWin] = useState(initial.window ?? (initial.upcoming === "0" ? "all" : "open"));
  const [mine, setMine] = useState(initial.mine === "1");
  const [elig, setElig] = useState(initial.eligible === "1");
  const [showDiscarded, setShowDiscarded] = useState(false);
  const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const shown = useMemo(() => rows.filter((r) =>
    (!region || r.region === region) && (!country || r.country === country) && (!scope || r.scope === scope) && (!full || r.full) && (!mine || r.stage === "shortlist" || r.stage === "pursuing") && (!elig || r.eligible === "yes") && (showDiscarded || !r.discarded) &&
    (win === "all" || (win === "open" ? r.days === null || r.days >= 0 : r.days !== null && r.days >= 0 && r.days <= Number(win))) &&
    (!q.trim() || norm(`${r.name} ${r.country ?? ""} ${r.coverage ?? ""}`).includes(norm(q.trim())))), [rows, region, country, scope, full, win, mine, q, elig, showDiscarded]);
  const countries = useMemo(() => { const m = new Map<string, number>(); for (const r of rows) if (r.country && (!region || r.region === region)) m.set(r.country, (m.get(r.country) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [rows, region]);
  const byRegion = (g: string) => rows.filter((r) => r.region === g).length;
  const radar = rows.filter((r) => r.days !== null && r.days >= 0 && r.days <= 90);
  const fmt = (d: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const chip = (on: boolean) => `min-h-10 rounded-full border px-3.5 text-sm font-bold transition-colors ${on ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]" : "border-line bg-card hover:border-[var(--line-strong)]"}`;
  const reset = () => { setQ(""); setRegion(""); setCountry(""); setScope(""); setFull(false); setWin("open"); setMine(false); setElig(false); setShowDiscarded(false); };

  return (
    <div className="grid gap-8">
      <header className="grid gap-2">
        <p className="eyebrow">Becas · Hub</p>
        <h1 className="text-[clamp(2.2rem,4.5vw,3.25rem)] leading-[1.05]">Encuentra, compara y profundiza</h1>
        <p className="max-w-[68ch] text-lg text-ink-2">{rows.length} becas en {new Set(rows.map((r) => r.country).filter(Boolean)).size} países. {rows.filter((r) => r.full).length} con cobertura completa; {radar.length} cierran en los próximos 90 días.</p>
      </header>

      {/* Regions */}
      <section className="grid gap-3" aria-labelledby="reg"><h2 id="reg" className="section-title">Regiones</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {REGIONS.filter((g) => byRegion(g)).map((g) => (
            <button key={g} type="button" onClick={() => { setRegion(region === g ? "" : g); setCountry(""); }} aria-pressed={region === g}
              className={`card-x relative grid gap-1 overflow-hidden p-4 text-left ${region === g ? "ring-2 ring-[var(--ink)]" : ""}`}>
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: REGION_TINT[g] }} />
              <span className="font-display text-3xl tabular-nums" style={{ color: REGION_TINT[g] }}>{byRegion(g)}</span>
              <span className="text-sm font-bold">{g}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 90-day radar */}
      {radar.length > 0 && (
        <section className="grid gap-3" aria-labelledby="radar"><h2 id="radar" className="section-title">Radar de plazos · 90 días</h2>
          <div className="card-x relative h-28 overflow-hidden px-4">
            {[0, 30, 60, 90].map((d) => <span key={d} className="absolute inset-y-0 border-l border-dashed border-line" style={{ left: `calc(16px + ${(d / 90) * 100}% - ${(d / 90) * 32}px)` }}><span className="label-sc absolute bottom-1 left-1">{d === 0 ? "hoy" : `${d} d`}</span></span>)}
            {radar.map((r, i) => (
              <Link key={r.id} href={`/app/scholarships/${r.slug}`} title={`${fmt(r.deadline!)} · ${r.name}`} aria-label={`${r.name}: ${fmt(r.deadline!)}`}
                className="absolute size-3.5 -translate-x-1/2 rounded-full border-2 border-[var(--card)] transition-transform hover:scale-150"
                style={{ left: `calc(16px + ${(r.days! / 90) * 100}% - ${(r.days! / 90) * 32}px)`, top: `${14 + (i % 5) * 14}px`, background: REGION_TINT[r.region], outline: r.stage === "pursuing" || r.stage === "shortlist" ? "2px solid var(--brand)" : undefined }} />
            ))}
          </div>
        </section>
      )}

      {/* Filters */}
      <section className="grid gap-3" aria-label="Filtros">
        <div className="grid gap-3 sm:grid-cols-[1fr_260px]">
          <label className="relative"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, país o cobertura" aria-label="Buscar" className={`${inputCls} pl-11`} /></label>
          <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="País" className={inputCls} data-testid="country"><option value="">{region ? `Todo ${region}` : "Todos los países"}</option>{countries.map(([c, n]) => <option key={c} value={c}>{c} · {n}</option>)}</select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(SCOPES).map(([k, v]) => <button key={k} type="button" onClick={() => setScope(scope === k ? "" : k)} aria-pressed={scope === k} className={chip(scope === k)}>{v}</button>)}
          <span className="mx-1 h-6 w-px bg-line" aria-hidden />
          <button type="button" onClick={() => setFull(!full)} aria-pressed={full} className={chip(full)}>Cobertura completa</button>
          <button type="button" onClick={() => setMine(!mine)} aria-pressed={mine} className={chip(mine)}>Solo mi lista</button>
          <button type="button" onClick={() => setElig(!elig)} aria-pressed={elig} className={chip(elig)}>Elegibles para Nicaragua</button>
          {rows.some((r) => r.discarded) && <button type="button" onClick={() => setShowDiscarded(!showDiscarded)} aria-pressed={showDiscarded} className={chip(showDiscarded)}>Ver descartadas</button>}
          <select value={win} onChange={(e) => setWin(e.target.value)} aria-label="Plazo" className="min-h-10 rounded-full border border-line bg-card px-3.5 text-sm font-bold">
            <option value="open">Abiertas o sin fecha</option><option value="30">Cierran en 30 días</option><option value="90">Cierran en 90 días</option><option value="all">Todas, incluso cerradas</option>
          </select>
          <button type="button" onClick={reset} className="ml-auto min-h-10 px-2 text-sm font-bold text-ink-2 underline underline-offset-4">Limpiar</button>
        </div>
        <p className="label-sc" aria-live="polite">{shown.length} de {rows.length}</p>
      </section>

      {/* Country context (not scholarships): how studying there works */}
      {country && contexts.filter((c) => c.country === country).map((c) => (
        <aside key={c.name} className="card-x grid gap-1 border-l-[6px] p-5" style={{ borderLeftColor: "var(--sky)" }}>
          <p className="eyebrow">Contexto · {c.country}</p><p className="font-bold">{c.name.replace(/^Contexto:\s*/, "")}</p><p className="text-ink-2">{c.summary}</p>
        </aside>
      ))}

      {/* Cards */}
      {shown.length === 0 ? <p className="card-x p-6 text-ink-2">Nada coincide con tus filtros. Prueba quitar alguno.</p> : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map((r) => (
            <li key={r.id} className="card-x group relative grid grid-rows-[auto_1fr_auto] overflow-hidden" data-testid="sch-card">
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: REGION_TINT[r.region] }} />
              <div className="flex items-start justify-between gap-3 p-5 pb-2">
                <div className="grid gap-1">
                  <span className="label-sc">{[r.country, r.scope ? SCOPES[r.scope] ?? r.scope : null].filter(Boolean).join(" · ")}</span>
                  <Link href={`/app/scholarships/${r.slug}`} className="font-display text-xl leading-snug hover:underline">{r.name}</Link>
                </div>
                {canList && <ShortlistToggle kind="scholarship" refId={r.id} stage={r.stage} compact />}
              </div>
              <div className="grid content-start gap-2 px-5">
                <p className="line-clamp-3 text-sm text-ink-2">{r.coverage ?? "Cobertura por confirmar."}</p>
                <div className="flex flex-wrap gap-1.5">
                  {r.tags.map((t) => <span key={t} className="rounded-full bg-[var(--sky-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--sky-deep)]">{t}</span>)}
                  {r.eligible && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.eligible === "yes" ? "bg-[color-mix(in_srgb,var(--leaf)_15%,transparent)] text-[var(--leaf-deep)]" : r.eligible === "no" ? "bg-lacquer-soft text-[var(--lacquer)]" : "bg-paper-2 text-ink-2"}`}>{r.eligible === "yes" ? "Nicaragua: sí" : r.eligible === "no" ? "Nicaragua: no" : "Nicaragua: verificar"}</span>}
                  {r.discarded && <span className="rounded-full bg-paper-2 px-2.5 py-0.5 text-xs font-bold text-mute">Descartada</span>}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 border-t border-line px-5 py-3">
                <div className="grid">
                  {r.days !== null ? <><span className={`font-display text-2xl leading-none tabular-nums ${r.days <= 14 ? "text-[var(--brand)]" : ""}`}>{r.days < 0 ? "Cerrada" : r.days === 0 ? "Hoy" : `${r.days} d`}</span><span className="text-xs text-mute">{fmt(r.deadline!)}</span></> : <span className="text-sm text-mute">{r.deadlineLabel && !/^\d{4}-/.test(r.deadlineLabel) ? r.deadlineLabel : "Sin fecha publicada"}</span>}
                </div>
                {r.full && <span className="rounded-full bg-[color-mix(in_srgb,var(--leaf)_14%,transparent)] px-2.5 py-1 text-xs font-bold text-[var(--leaf-deep)]">Completa</span>}
                <ConfidenceBadge level={r.confidence} label={CONF[r.confidence]} />
                <Link href={`/app/scholarships/${r.slug}`} className="ml-auto inline-flex min-h-10 items-center gap-1 text-sm font-bold text-[var(--brand)]">Profundizar<ArrowRight size={16} aria-hidden /></Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
