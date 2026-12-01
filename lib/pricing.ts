import { ADD, PK, PkgKey, parseISO } from "./config";

export type PriceInput = { pkg: PkgKey; hours: number; date?: string; addons?: string[]; km?: number };

/** Price breakdown. Used in the browser for the live ticket and on the server as the source of truth. */
export function calc(b: PriceInput) {
  const p = PK[b.pkg] ?? PK.gold;
  const rows: [string, number][] = [];
  let sub = p.price;
  rows.push([`${p.name} փաթեթ (${p.hours} ժ)`, p.price]);
  const ex = Math.max(0, (b.hours || 0) - p.hours);
  if (ex) {
    sub += ex * p.extra;
    rows.push([`+${ex} ժամ`, ex * p.extra]);
  }
  if (b.date) {
    const d = parseISO(b.date);
    const w = d.getDay();
    let m = 0;
    if (w === 0 || w === 6) {
      m += 0.15;
      rows.push(["Շաբաթ/կիրակի +15%", sub * 0.15]);
    }
    if (d.getMonth() === 11) {
      m += 0.2;
      rows.push(["Դեկտեմբեր +20%", sub * 0.2]);
    }
    sub = sub * (1 + m);
  }
  for (const a of b.addons || []) {
    if (p.inc.includes(a)) continue;
    const A = ADD.find((x) => x[0] === a);
    if (A) {
      sub += A[2];
      rows.push([A[1], A[2]]);
    }
  }
  const km = Number(b.km) || 0;
  if (km > 15) {
    const t = (km - 15) * 2 * 300;
    sub += t;
    rows.push([`Ճանապարհ (${km} կմ)`, t]);
  }
  return { rows, total: Math.round(sub / 1000) * 1000, pre: Math.round((sub * 0.3) / 1000) * 1000 };
}
