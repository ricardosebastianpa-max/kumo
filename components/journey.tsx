import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { NextAction, Station } from "@/lib/server/journey";
import { Kumo } from "@/components/kumo";

/** The one thing to do now: big, unmissable, one tap. */
export function NextStep({ next, station, total, index }: { next: NextAction; station: Station; total: number; index: number }) {
  return (
    <section aria-labelledby="next-step" className="relative grid gap-5 overflow-hidden rounded-3xl border-2 border-[var(--sky-deep)] bg-[var(--sky)] p-6 text-white shadow-[0_6px_0_var(--sky-deep)] sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-7">
      <Kumo state="cheering" size={96} className="max-sm:hidden" />
      <div className="grid gap-1.5">
        <p className="text-sm font-black uppercase tracking-wide text-white/85">Tu siguiente paso · Etapa {index + 1} de {total}: {station.title}</p>
        <h2 id="next-step" className="text-[clamp(1.5rem,3vw,2.1rem)] leading-tight text-white">{next.title}</h2>
        <p className="font-bold text-white/90">{next.why}</p>
      </div>
      <Link href={next.href} className="btn3d inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white px-7 text-lg font-black text-[var(--sky-deep)] [--edge:#cfe3f5]" data-testid="next-cta">
        {next.cta}<ArrowRight size={22} strokeWidth={3} aria-hidden />
      </Link>
    </section>
  );
}

const ring = (p: number) => `conic-gradient(var(--leaf) ${Math.round(p * 360)}deg, var(--line) 0)`;

/** Compact horizontal path for Today. Every station is a link. */
export function PathStrip({ stations, current }: { stations: Station[]; current: number }) {
  return (
    <ol className="flex items-start gap-1 overflow-x-auto pb-2">
      {stations.map((st, k) => {
        const here = k === current;
        return (
          <li key={st.key} className="flex min-w-[92px] flex-1 flex-col items-center gap-2 text-center">
            <div className="flex w-full items-center">
              <span className={`h-1.5 flex-1 rounded-full ${k === 0 ? "opacity-0" : st.done || here ? "bg-[var(--leaf)]" : "bg-line"}`} />
              <Link href={st.href} title={st.what} aria-current={here ? "step" : undefined}
                className={`grid size-12 shrink-0 place-items-center rounded-full border-2 text-lg font-black transition-transform hover:-translate-y-0.5 ${here ? "border-[var(--sky-deep)] bg-[var(--sky)] text-white shadow-[0_4px_0_var(--sky-deep)]" : st.done ? "border-[var(--leaf-deep)] bg-[var(--leaf)] text-white shadow-[0_4px_0_var(--leaf-deep)]" : "border-line bg-card text-mute shadow-[0_4px_0_var(--line-strong)]"}`}>
                {st.done ? <Check size={22} strokeWidth={3.5} aria-hidden /> : k + 1}
              </Link>
              <span className={`h-1.5 flex-1 rounded-full ${k === stations.length - 1 ? "opacity-0" : st.done ? "bg-[var(--leaf)]" : "bg-line"}`} />
            </div>
            <span className={`text-xs font-bold ${here ? "text-[var(--sky-deep)]" : "text-ink-2"}`}>{st.title}</span>
            {here && <span className="rounded-full bg-[var(--sun)] px-2 py-0.5 text-[10px] font-black text-[#5A3E00]">Estás aquí</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Duolingo-style vertical path: zig-zag nodes, the current one big with its CTA bubble. */
export function PathVertical({ stations, current, next }: { stations: Station[]; current: number; next: NextAction }) {
  const offs = [0, 56, 84, 56, 0, -56, -84, -56];
  return (
    <ol className="relative mx-auto grid w-full max-w-xl gap-4 py-2">
      {stations.map((st, k) => {
        const here = k === current;
        return (
          <li key={st.key} className="grid justify-items-center gap-2" style={{ transform: `translateX(${offs[k % offs.length]}px)` }}>
            {here && (
              <div className="relative grid max-w-xs gap-2 rounded-2xl border-2 border-line bg-card p-4 text-center shadow-[0_4px_0_var(--line-strong)] after:absolute after:-bottom-2 after:left-1/2 after:size-3.5 after:-translate-x-1/2 after:rotate-45 after:border-b-2 after:border-r-2 after:border-line after:bg-card">
                <p className="text-xs font-black uppercase tracking-wide text-[var(--sky-deep)]">Ahora: {st.title}</p>
                <p className="font-bold leading-snug">{next.title}</p>
                <Link href={next.href} className="btn3d mt-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[var(--sky)] px-5 font-black text-white [--edge:var(--sky-deep)]">{next.cta}<ArrowRight size={18} strokeWidth={3} aria-hidden /></Link>
              </div>
            )}
            <Link href={st.href} aria-current={here ? "step" : undefined} aria-label={`${st.title}: ${st.detail}`}
              className="grid place-items-center rounded-full p-1.5" style={{ background: ring(st.progress) }}>
              <span className={`grid place-items-center rounded-full border-2 font-black ${here ? "size-20 border-[var(--sky-deep)] bg-[var(--sky)] text-2xl text-white shadow-[0_6px_0_var(--sky-deep)]" : st.done ? "size-16 border-[var(--leaf-deep)] bg-[var(--leaf)] text-white shadow-[0_5px_0_var(--leaf-deep)]" : "size-16 border-line bg-card text-mute shadow-[0_5px_0_var(--line-strong)]"}`}>
                {st.done ? <Check size={28} strokeWidth={3.5} aria-hidden /> : k + 1}
              </span>
            </Link>
            <div className="grid max-w-[16rem] gap-0.5 text-center">
              <p className={`font-black ${here ? "text-[var(--sky-deep)]" : ""}`}>{st.title}</p>
              <p className="text-sm text-ink-2">{st.what}</p>
              <p className="text-xs font-bold text-mute">{st.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
