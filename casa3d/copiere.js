// The settings of one room given to others: what can be copied, and the copying. Works on the plan only; the editor asks and shows.
import { walls, nearWall, poly, inside, middle } from './geom.js'; import { podeaDe, PODELE, PERETI } from './real.js'; import { PIATRA } from './dale.js';
const cl = s => structuredClone(s), pune = (o, k, v) => { v === undefined || v === '' ? delete o[k] : o[k] = cl(v) };
export const CE = { pod: 'Pardoseala: materialul și modelul plăcii', podc: 'Pardoseala: culorile', per: 'Pereții: materialul și culoarea', inalt: 'Înălțimea pereților', usi: 'Culoarea ușilor și a geamurilor', nume: 'Numele pe hartă: arătat sau ascuns', mob: 'Mobilierul, la aceeași distanță de pereți (se adaugă)' };
const etajul = (P, c) => P.etaje.find(e => e.camere.includes(c)), usile = (P, c) => { const e = etajul(P, c); if (!e) return []; const W = walls(e.camere, e.h, e.pereti); return (e.usi || []).filter(u => { const n = nearWall(W, u.x, u.z), p = n?.w.parti.find(p => n.s >= p.a && n.s <= p.b); return p && (p.poz === c.id || p.neg === c.id) }) };
// the finish of the walls: what the room says, or, when its walls were painted one by one, the finish with most metres
function pereti(P, c) {
  const e = etajul(P, c); if (!e) return undefined; const N = new Map(); for (const w of walls(e.camere, e.h, e.pereti)) for (const p of w.parti) if (p.poz === c.id || p.neg === c.id) { const f = e.pereti?.[p.key]?.fin?.[c.id] || c.perete || null, k = JSON.stringify(f); N.set(k, (N.get(k) || 0) + p.b - p.a) }
  const b = [...N].sort((a, b) => b[1] - a[1])[0]; return b ? JSON.parse(b[0]) || undefined : c.perete
}
const piese = (P, c) => { const e = etajul(P, c), M = e ? e.mobila : P.extMobila; return (M || []).filter(m => m.m !== 'scara_m' && inside(poly(c), m.x, m.z)) };
// what this room has to give: key -> words about it
export function areDeDat(P, c) {
  const inn = !!etajul(P, c), k = podeaDe(c), R = { pod: PODELE[k]?.[0] || '', podc: c.podea || c.podea2 ? [c.podea, c.podea2].filter(Boolean) : 'a materialului' };
  if (inn) { const f = pereti(P, c), u = usile(P, c).find(u => u.cul); if (!c.faraPereti) { R.per = f ? PERETI[f.m]?.[0] + (f.cul ? ` ${f.cul}` : '') : 'Vopsea albă'; R.inalt = c.inalt ? `${String(c.inalt).replace('.', ',')} m` : 'ca etajul' } if (u) R.usi = [u.cul] }
  R.nume = c.faraNume ? 'ascuns' : 'arătat'; const m = piese(P, c).length; if (m) R.mob = m === 1 ? 'o piesă' : `${m} piese`; return R
}
export const DINTAI = ['pod', 'podc', 'per', 'usi']; // ticked at the start; the rest only when asked for
export function copiaza(P, c, tinte, ce, newId) {
  const k = podeaDe(c), f = ce.has('per') && pereti(P, c), cu = ce.has('usi') && usile(P, c).find(u => u.cul)?.cul, M = ce.has('mob') ? piese(P, c) : []; let piesePuse = 0;
  for (const t of tinte) {
    if (t === c) continue; const e = etajul(P, t);
    if (ce.has('pod')) { t.pard = k; if (PIATRA[k]) pune(t, 'dala', c.dala); else delete t.dala } if (ce.has('podc')) { pune(t, 'podea', c.podea); pune(t, 'podea2', c.podea2) }
    if (ce.has('per') && e) { pune(t, 'perete', f || undefined); for (const [q, o] of Object.entries(e.pereti || {})) if (o.fin?.[t.id]) { delete o.fin[t.id]; if (!Object.keys(o.fin).length) delete o.fin; if (!Object.keys(o).length) delete e.pereti[q] } }
    if (ce.has('inalt') && e) pune(t, 'inalt', c.inalt); if (ce.has('nume')) c.faraNume ? t.faraNume = true : delete t.faraNume; if (cu) for (const u of usile(P, t)) u.cul = cu;
    if (M.length) { // each piece keeps its distance to the nearer wall; one that does not fit stays out
      const L = e ? e.mobila ||= [] : P.extMobila ||= [], gr = new Map(), ax = (v, a, l, a2, l2) => { const x = v - a; return a2 + (x <= l / 2 ? Math.min(x, l2 / 2) : l2 - Math.min(l - x, l2 / 2)) };
      for (const m of M) { const x = ax(m.x, c.r[0], c.r[2], t.r[0], t.r[2]), z = ax(m.z, c.r[1], c.r[3], t.r[1], t.r[3]), i = Math.abs(Math.sin((m.rot || 0) * Math.PI / 180)) > .7, w = m.s[i ? 2 : 0], d = m.s[i ? 0 : 2]; if (!inside(poly(t), x, z) || w > t.r[2] || d > t.r[3]) continue; const n = { ...cl(m), id: newId('m'), x: +x.toFixed(3), z: +z.toFixed(3) }; if (m.gr) n.gr = gr.get(m.gr) || gr.set(m.gr, newId('g')).get(m.gr); L.push(n); piesePuse++ }
    }
  } return { piese: piesePuse, cerute: M.length * tinte.length }
}
