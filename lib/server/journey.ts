import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { CSCA } from "@/lib/csca/data";

/**
 * The student's journey as 8 stations, each with a clear "done" rule, what it means, and where to act.
 * Also returns the single next action, so every screen can say: this is what you do now.
 */
export type Station = { key: string; title: string; what: string; href: string; done: boolean; progress: number; detail: string };
export type NextAction = { title: string; why: string; href: string; cta: string; station: string };

export async function journey(ws: string): Promise<{ stations: Station[]; current: number; next: NextAction }> {
  const [list, route, apps, docs, essays, recs] = await Promise.all([
    db.select({ st: s.targetListItem.status }).from(s.targetListItem).where(and(eq(s.targetListItem.workspaceId, ws), isNull(s.targetListItem.deletedAt))),
    db.select({ key: s.studyResource.externalKey, done: s.studyResource.done, n: s.studyResource.position }).from(s.studyResource).where(and(eq(s.studyResource.workspaceId, ws), eq(s.studyResource.kind, "route"))).orderBy(asc(s.studyResource.position)),
    db.select().from(s.application).where(and(eq(s.application.workspaceId, ws), isNull(s.application.deletedAt))),
    db.select({ name: s.document.name, status: s.document.status }).from(s.document).where(and(eq(s.document.workspaceId, ws), isNull(s.document.deletedAt))),
    db.select({ id: s.essay.id, body: s.essay.body }).from(s.essay).where(and(eq(s.essay.workspaceId, ws), isNull(s.essay.deletedAt))),
    db.select({ status: s.recommender.status }).from(s.recommender).where(and(eq(s.recommender.workspaceId, ws), isNull(s.recommender.deletedAt))),
  ]);
  const items = apps.length ? await db.select().from(s.applicationItem).where(inArray(s.applicationItem.applicationId, apps.map((a) => a.id))).orderBy(asc(s.applicationItem.position)) : [];
  const shortlisted = list.filter((l) => l.st === "shortlist" || l.st === "pursuing").length;
  const pursuing = list.filter((l) => l.st === "pursuing").length;
  const routeDone = route.filter((r) => r.done).length, routeTotal = route.length || CSCA.filter((c) => c.kind === "route").length;
  const nextStep = route.find((r) => !r.done);
  const nextStepItem = nextStep ? CSCA.find((c) => c.key === nextStep.key) : CSCA.find((c) => c.kind === "route");
  const essaysWritten = essays.filter((e) => e.body.trim().split(/\s+/).length >= 150).length;
  const docsReady = docs.filter((d) => !["missing", "in_progress"].includes(d.status)).length;
  const submitted = apps.filter((a) => !["preparing"].includes(a.status)).length;
  const decided = apps.some((a) => ["admitted", "accepted"].includes(a.status));
  const accepted = apps.some((a) => a.status === "accepted");
  const openItem = apps.filter((a) => a.status === "preparing").flatMap((a) => items.filter((i) => i.applicationId === a.id && !i.done).map((i) => ({ a, i })))[0];

  const stations: Station[] = [
    { key: "explore", title: "Explorar", what: "Descubre universidades y becas que encajan contigo.", href: "/app/universities", done: shortlisted >= 3, progress: Math.min(1, shortlisted / 3), detail: `${shortlisted}/3 opciones que te interesan` },
    { key: "list", title: "Elegir", what: "Compara y decide a cuáles vas a aplicar.", href: "/app/list", done: pursuing >= 1, progress: pursuing ? 1 : 0, detail: pursuing ? `${pursuing} en “Voy por ella”` : "Marca al menos una como “Voy por ella”" },
    { key: "exams", title: "Exámenes", what: "Prepara el CSCA y tu certificado de inglés.", href: "/app/csca", done: routeTotal > 0 && routeDone / routeTotal >= 0.9, progress: routeTotal ? routeDone / routeTotal : 0, detail: `${routeDone}/${routeTotal} pasos de la ruta CSCA` },
    { key: "writing", title: "Escritura", what: "Tu ensayo base y las cartas de recomendación.", href: "/app/essays", done: essaysWritten >= 1 && recs.length > 0 && recs.every((r) => r.status === "sent" || r.status === "thanked"), progress: Math.min(1, essaysWritten * 0.5 + (recs.length ? recs.filter((r) => r.status === "sent" || r.status === "thanked").length / recs.length / 2 : 0)), detail: `${essaysWritten} ensayo${essaysWritten === 1 ? "" : "s"} · ${recs.filter((r) => r.status === "sent").length}/${recs.length} cartas` },
    { key: "docs", title: "Documentos", what: "Pasaporte, notas, certificados: todo listo y apostillado.", href: "/app/documents", done: docs.length > 0 && docsReady === docs.length, progress: docs.length ? docsReady / docs.length : 0, detail: docs.length ? `${docsReady}/${docs.length} listos` : "Crea tu lista de documentos" },
    { key: "submit", title: "Envíos", what: "Completa cada checklist y envía tus solicitudes.", href: "/app/applications", done: apps.length > 0 && submitted === apps.length, progress: apps.length ? submitted / apps.length : 0, detail: apps.length ? `${submitted}/${apps.length} enviadas` : "Aún sin solicitudes" },
    { key: "decide", title: "Decisión", what: "Compara ofertas y acepta la mejor.", href: "/app/compare", done: accepted, progress: accepted ? 1 : decided ? 0.5 : 0, detail: decided ? "Tienes ofertas que comparar" : "Esperando resultados" },
    { key: "depart", title: "Partida", what: "Visa, seguro, pasaje y alojamiento.", href: "/app/applications", done: false, progress: 0, detail: accepted ? "Empieza los trámites de viaje" : "Después de aceptar" },
  ];
  const current = Math.max(0, stations.findIndex((x) => !x.done));

  // One next action: the open application step beats everything once you're applying; otherwise follow the stations.
  let next: NextAction;
  const st = stations[current];
  if (openItem && current >= 3) next = { title: openItem.i.label, why: `Siguiente paso de tu solicitud a ${openItem.a.title}.`, href: "/app/applications", cta: "Continuar solicitud", station: st.key };
  else if (st.key === "exams" && nextStepItem) next = { title: `${nextStepItem.topic ?? nextStepItem.title}`, why: `Paso ${nextStepItem.n} de ${routeTotal} de tu ruta CSCA: ${nextStepItem.title}.`, href: `/app/csca?k=${nextStepItem.key}`, cta: "Continuar lección", station: st.key };
  else if (st.key === "explore") next = { title: "Elige 3 opciones que te llamen", why: "Toca la nube en las universidades o becas que te interesen.", href: "/app/universities", cta: "Explorar", station: st.key };
  else if (st.key === "list") next = { title: "Decide a cuál vas primero", why: "Compara tus opciones y marca una como “Voy por ella”: se crea su checklist.", href: "/app/list", cta: "Ir a Mi lista", station: st.key };
  else if (st.key === "writing") next = { title: essaysWritten ? "Pide tus cartas de recomendación" : "Empieza tu ensayo base", why: essaysWritten ? "Agrega a tus profesores y envíales su enlace." : "Un borrador de 150+ palabras es suficiente para empezar.", href: essaysWritten ? "/app/people" : "/app/essays", cta: "Empezar", station: st.key };
  else if (st.key === "docs") next = { title: docs.length ? `Avanza: ${docs.find((d) => d.status === "missing")?.name ?? docs.find((d) => d.status === "in_progress")?.name ?? "tus documentos"}` : "Crea tu lista de documentos", why: "Los trámites tardan semanas: empieza por el pasaporte y las notas.", href: "/app/documents", cta: "Ver documentos", station: st.key };
  else next = { title: st.title, why: st.what, href: st.href, cta: "Continuar", station: st.key };
  return { stations, current, next };
}
