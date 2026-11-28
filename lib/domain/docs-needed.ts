/** Maps checklist wording to the document it needs, so the roadmap can show document status per route. Pure. */
const RULES: [RegExp, RegExp][] = [
  [/pasaporte|passport/i, /pasaporte|passport/i],
  [/notas|transcript|calificaciones/i, /notas|transcript/i],
  [/diploma|t[ií]tulo|bachiller/i, /diploma|t[ií]tulo/i],
  [/ielts|toefl|ingl[eé]s|duolingo/i, /ielts|toefl/i],
  [/csca/i, /csca/i],
  [/m[eé]dic|physical/i, /m[eé]dic|physical/i],
  [/antecedentes|penal|police/i, /antecedentes|penal/i],
  [/foto/i, /foto/i],
  [/ensayo|declaraci[oó]n|carta de motivaci|personal statement|plan de estudio/i, /motivaci|ensayo|statement/i],
  [/ranking|constancia/i, /ranking|constancia/i],
];
export function docsFor(items: string[], docs: { name: string; status: string }[]) {
  const out: { name: string; status: string }[] = [];
  for (const [itemRe, docRe] of RULES) {
    if (!items.some((i) => itemRe.test(i))) continue;
    const d = docs.find((x) => docRe.test(x.name));
    if (d && !out.includes(d)) out.push(d);
    if (!d) out.push({ name: items.find((i) => itemRe.test(i))!, status: "missing" });
  }
  return out;
}
