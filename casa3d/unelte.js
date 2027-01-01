// The editor's tools that do not depend on its screen: icons and buttons of the bar, work on several pieces at once, copies in a row
// or in a circle, and the yard (fence along a line, gate in a fence, terrace along a wall).
import { poly, walls, nearWall, at, unireToate, area } from './geom.js'; import { implicit } from './forme.js';
const r3 = v => +v.toFixed(3), rad = g => (g || 0) * Math.PI / 180, unghi = g => ((g + 540) % 360 + 360) % 360 - 180;

// ---- the bar
const I = {
  sel: 'M5 3l13 9-6 1 4 7-3 1-3-7-5 4z', zone: 'M4 4h16v16H4zM4 12h9V4', camere: 'M4 20V9l8-6 8 6v11zM10 20v-6h4v6', pereti: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 9.7v4.6M9 14.3V19', usi: 'M6 21V3h12v18M3 21h18M14.5 12v1.5', mobila: 'M4 11V7a2 2 0 012-2h12a2 2 0 012 2v4M3 11h3v4h12v-4h3v7H3zM6 18v2M18 18v2', curte: 'M12 21v-7M12 14a5 5 0 01-5-5 5 5 0 0110-1 4 4 0 01-1 6zM3 21h18', disp: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.700 1-2.500A6 6 0 0012 3z', masor: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2.500 2.500M13 6l2 2', fin: 'M4 4h13v6H4zM17 7h3v5h-9v3M9.500 15h3v6h-3z', nume: 'M4 6V4h16v2M12 4v16M9 20h6', poza: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.500 9h.01', afis: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  lupa: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.5 4.5', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3', magnet: 'M5 4h4v8a3 3 0 006 0V4h4v8a7 7 0 01-14 0zM5 8h4M15 8h4', inch: 'M6 6l12 12M18 6L6 18',
};
export const ic = k => `<svg class="ei" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const TAB = [['sel', 'Selectează'], ['zone', 'Contur, zone'], ['camere', 'Camere'], ['pereti', 'Pereți'], ['usi', 'Uși, geamuri'], ['mobila', 'Mobilier'], ['curte', 'Curte'], ['disp', 'Dispozitive'], ['masor', 'Măsoară'], ['fin', 'Finisaje'], ['nume', 'Etichete'], ['poza', 'Poza']];
export const bara = viu => `${viu ? `<div class="edh" title="Trage de aici ca să muți fereastra"><i aria-hidden="true"></i><button class="em" data-a="undo2" aria-label="Înapoi un pas">${ic('undo')}</button><button class="em" data-a="redo2" aria-label="Refă pasul">${ic('redo')}</button><button data-a="mic">Probă</button></div>` : ''}<div class="eb es1"><button data-a="save" class="pri" title="Salvează și rămâi aici">Salvează</button><button data-a="cauta" class="edca" aria-label="Caută în casă" title="Caută orice dispozitiv sau obiect (tasta /)">${ic('lupa')}<span>Caută în casă…</span></button><button data-a="savei">Salvează și ieși</button><button data-a="undo" aria-label="Înapoi un pas" title="Înapoi un pas">${ic('undo')}</button><button data-a="redo" aria-label="Refă pasul" title="Refă pasul">${ic('redo')}</button>${viu ? `<span class="gv" role="group" aria-label="Cum lucrez">${[['2d', '2D'], ['imp', '2D + 3D'], ['3d', '3D']].map(([k, t]) => `<button data-a="ved" data-k="${k}">${t}</button>`).join('')}</span>` : ''}<button data-a="magnet" title="Prinde de pereți, colțuri și ghidaje">${ic('magnet')} Magnet</button><button data-a="afis" aria-expanded="false">${ic('afis')} Afișare</button><button data-a="close">Renunță</button></div>
<div class="eb es2" id="efa" hidden><button data-a="dim">Dimensiuni</button><button data-a="fit">Încadrează</button><button data-a="xr" data-k="jos"><i class="xr" style="--c:#5fb2ff"></i>Pereții de sub</button><button data-a="xr" data-k="sus"><i class="xr" style="--c:#ff9a5a"></i>Pereții de deasupra</button><button data-a="nudi">Numele dispozitivelor</button><button data-a="jos0">Mobila de sub</button><button data-a="comun">Pereți comuni</button><button data-a="blocat">Blochează camerele</button>${[['mobila', 'Mobilier'], ['disp', 'Dispozitive'], ['usi', 'Uși, geamuri']].map(([k, t]) => `<button data-a="str" data-k="${k}"></button>`).join('')}<button data-a="vezi">Vezi în 3D, pe tot ecranul</button></div>
<div class="eb" id="ef"></div><div class="et0" role="tablist">${TAB.map(([k, n]) => `<button data-m="${k}">${ic(k)}<span>${n}</span></button>`).join('')}</div>`;
export const STRAT = { mobila: 'Mobilier', disp: 'Dispozitive', usi: 'Uși, geamuri' }, STARE = { '': 'se văd', bloc: 'blocate', asc: 'ascunse' };

// ---- several pieces at once. b = { x, z, hw, hd }: centre and half sizes as they lie on the plan
export const cuprins = L => [Math.min(...L.map(b => b.x - b.hw)), Math.min(...L.map(b => b.z - b.hd)), Math.max(...L.map(b => b.x + b.hw)), Math.max(...L.map(b => b.z + b.hd))];
// new centres for: l, cx, r (left, middle, right), t, cz, j (top, middle, bottom), dx, dz (equal gaps along x or z)
export function aliniate(L, k) {
  const [x0, z0, x1, z1] = cuprins(L), f = { l: b => [x0 + b.hw, b.z], r: b => [x1 - b.hw, b.z], cx: b => [(x0 + x1) / 2, b.z], t: b => [b.x, z0 + b.hd], j: b => [b.x, z1 - b.hd], cz: b => [b.x, (z0 + z1) / 2] }[k]; if (f) return L.map(b => f(b).map(r3));
  const [c, h] = k === 'dx' ? ['x', 'hw'] : ['z', 'hd'], O = [...L].sort((a, b) => a[c] - b[c]), gol = ((k === 'dx' ? x1 - x0 : z1 - z0) - O.reduce((s, b) => s + 2 * b[h], 0)) / Math.max(1, O.length - 1), out = new Map(); let p = k === 'dx' ? x0 : z0;
  for (const b of O) { out.set(b, r3(p + b[h])); p += 2 * b[h] + gol } return L.map(b => k === 'dx' ? [out.get(b), b.z] : [b.x, out.get(b)])
}
// the whole group turned by g degrees around its middle: [x, z] for each
export function rotite(L, g) { const [x0, z0, x1, z1] = cuprins(L), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(rad(g)), s = Math.sin(rad(g)); return L.map(b => { const x = b.x - cx, z = b.z - cz; return [r3(cx + x * c + z * s), r3(cz - x * s + z * c)] }) }
// copies of one piece: `n` in all, `pas` metres from middle to middle, along dir (degrees on the plan, 0 = right, 90 = down)
export const inSir = (m, n, pas, dir) => Array.from({ length: Math.max(0, n - 1) }, (_, i) => ({ x: r3(m.x + Math.cos(rad(dir)) * pas * (i + 1)), z: r3(m.z + Math.sin(rad(dir)) * pas * (i + 1)), rot: m.rot || 0 }));
// `n` in all around a point, at the distance the piece already has, each turned the same way towards the middle
export const inCerc = (m, n, cx, cz) => Array.from({ length: Math.max(0, n - 1) }, (_, i) => { const a = 2 * Math.PI * (i + 1) / n, x = m.x - cx, z = m.z - cz, c = Math.cos(a), s = Math.sin(a); return { x: r3(cx + x * c + z * s), z: r3(cz - x * s + z * c), rot: Math.round(unghi((m.rot || 0) + a * 180 / Math.PI)) } });

// ---- the yard
export const SUPRAF = { iarba: 'Gazon', pavaj: 'Pavele', pietris: 'Pietriș', lemn: 'Lemn (deck)', beton: 'Beton', asfalt: 'Asfalt', gresie: 'Gresie' };
const GROS = { sipca: .1, fier: .1, plasa: .1, zid: .2 };
// one fence piece on every side of a drawn line; an earlier corner touched again closes it
export function gardPe(P, { tip = 'sipca', h = 1.5, cul } = {}, id) {
  return P.slice(1).map((B, i) => { const A = P[i], w = Math.hypot(B[0] - A[0], B[1] - A[1]); return w < .15 ? null : { id: id(), m: 'gard', x: r3((A[0] + B[0]) / 2), z: r3((A[1] + B[1]) / 2), rot: Math.round(unghi(-Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI) * 100) / 100, s: [r3(w), h, GROS[tip] || .1], p: { ...implicit('gard'), tip }, ...(cul ? { cul } : {}) } }).filter(Boolean);
}
const capete = g => { const c = Math.cos(rad(g.rot)), s = Math.sin(rad(g.rot)); return { ux: c, uz: -s, A: [g.x - c * g.s[0] / 2, g.z + s * g.s[0] / 2] } };
export function langaGard(L, x, z, d = .6) { let b = null; for (const g of L || []) if (g.m === 'gard') { const { ux, uz, A } = capete(g), t = (x - A[0]) * ux + (z - A[1]) * uz, q = Math.abs((x - A[0]) * -uz + (z - A[1]) * ux); if (t > 0 && t < g.s[0] && q < d && (!b || q < b.q)) b = { g, t, q } } return b }
// A gate in a fence: the piece touched becomes a fence, the gate, a fence. w = width of the gate
export function poartaIn({ g, t }, w, tip, id) {
  const L = g.s[0], { ux, uz, A } = capete(g), post = .32, tot = w + 2 * post; if (L < tot + .1) return null; const c = Math.max(tot / 2, Math.min(L - tot / 2, t)), buc = (a, b) => ({ ...structuredClone(g), id: id(), x: r3(A[0] + ux * (a + b) / 2), z: r3(A[1] + uz * (a + b) / 2), s: [r3(b - a), g.s[1], g.s[2]] });
  return { gard: [[0, c - tot / 2], [c + tot / 2, L]].filter(([a, b]) => b - a > .15).map(q => buc(...q)), poarta: { id: id(), m: 'poarta', x: r3(A[0] + ux * c), z: r3(A[1] + uz * c), rot: g.rot, s: [w, g.s[1], .1], p: { ...implicit('poarta'), tip } } };
}
// A terrace along the outer wall nearest to the point touched: as long as the wall (or `lat` metres around the point), `ad` metres deep.
export function terasaLa(e, x, z, { ad = 3, lat = 0 } = {}) {
  const W = walls(e.camere, e.h, e.pereti).filter(w => w.t), n = nearWall(W, x, z, 4); if (!n) return null; const w = n.w; let a = w.a, b = w.b; if (lat && lat < b - a) { const c = Math.max(a + lat / 2, Math.min(b - lat / 2, n.s)); a = c - lat / 2; b = c + lat / 2 }
  const out = w.t * .18, A = at(w, a), B = at(w, b), mut = (p, d) => [r3(p[0] + w.nx * d), r3(p[1] + w.nz * d)], s = Math.sign(w.t); return [mut(A, out), mut(B, out), mut(B, out + s * ad), mut(A, out + s * ad)];
}
// sides of an outside surface that do not touch the house: where a rail or a fence may stand
export function laturiLibere(p, e) { const W = walls(e.camere, e.h, e.pereti).filter(w => w.t); return p.map((A, i) => [A, p[(i + 1) % p.length]]).filter(([A, B]) => [.2, .5, .8].some(t => !nearWall(W, A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, .35))) }
export const contururi = e => { const p = unireToate(e.camere.filter(c => !c.faraPereti).map(poly)); return p && Math.abs(area(p)) > 1 ? p : null };
