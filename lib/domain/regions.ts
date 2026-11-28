/** Country (as written in the data, ES/EN) → region. Unknown → "Global". Pure. */
const R: [RegExp, string][] = [
  [/ee\.? ?uu|estados unidos|usa|united states|canad/i, "Norteamérica"],
  [/m[eé]xic|guatemal|salvador|hondur|nicarag|costa rica|panam|cuba|dominic|colombi|venezuel|ecuador|per[uú]|bolivi|chile|argentin|urugu|paragu|brasil|brazil|latino/i, "Latinoamérica"],
  [/reino unido|uk|inglaterra|escocia|irlanda|alemania|germany|francia|france|italia|italy|espa[ñn]a|spain|portugal|holanda|pa[ií]ses bajos|netherlands|b[eé]lgica|suiza|switzerland|austria|suecia|sweden|noruega|norway|dinamarca|denmark|finlandia|finland|polonia|poland|chequ|hungr|grecia|rumania|europa|europe|erasmus|islandia|luxemburgo|eston|letoni|lituani|eslov|croac|serbi|ucrani|turqu[ií]a|turkey/i, "Europa"],
  [/china|hong kong|macao|taiw[aá]n|jap[oó]n|japan|corea|korea|singapur|singapore|malasia|malaysia|tailandia|thailand|indonesia|filipinas|vietnam|india|brun[eé]i|asia/i, "Asia"],
  [/australia|nueva zelanda|new zealand|ocean[ií]a/i, "Oceanía"],
  [/arabia|emiratos|uae|qatar|catar|kuwait|om[aá]n|bahr[eé]in|israel|jordania|egipto|marruecos|sud[aá]frica|kenia|nigeria|ghana|rwanda|ruanda|[aá]frica/i, "Medio Oriente y África"],
];
export const regionOf = (country: string | null | undefined) => (country ? R.find(([re]) => re.test(country))?.[1] ?? "Global" : "Global");
export const REGIONS = ["Europa", "Asia", "Norteamérica", "Latinoamérica", "Oceanía", "Medio Oriente y África", "Global"] as const;
export const isFullCoverage = (text: string | null | undefined) => !!text && /complet|100\s?%|full|todo pagado|integral|matr[ií]cula,? (alojamiento|vivienda)|tuition.*(living|stipend)/i.test(text);
