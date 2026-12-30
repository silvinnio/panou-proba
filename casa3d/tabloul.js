// The board of the electrical and IT equipment: what hangs on it, where, and what every fuse feeds. Pure: no DOM, no drawing.
// Kept in the plan, in the piece itself: p = { nume, ob: [{ id, t, n, d, x, L, pr, s: [fuses] }] }. d = the device it stands for, x = a note.
export const OB = { // name, size in metres, what one can write about it
  sig: ['Bloc de siguranțe', [.3, .3, .1]], contor: ['Contor electric', [.19, .3, .12]], router: ['Router Wi-Fi', [.26, .2, .05]], modem: ['Modem sau ONT', [.19, .14, .04]], sw: ['Switch de rețea', [.32, .06, .16]], nas: ['NAS', [.2, .22, .22]], pi: ['Raspberry Pi', [.11, .08, .04]], nvr: ['NVR camere', [.38, .07, .24]], ups: ['UPS', [.14, .26, .28]], homey: ['Homey', [.13, .13, .13]], priza: ['Prelungitor cu prize', [.42, .06, .05]], alt: ['Alt echipament', [.2, .15, .1]] };
export const FEL = { aut: ['Automată', 1], dif: ['Diferențială', 2], comb: ['Automată cu diferențial', 2], gen: ['Întrerupător general', 2], sup: ['Protecție la supratensiune', 2], cont: ['Contactor sau releu', 1], gol: ['Loc liber', 1] };
export const AMP = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63], RIND = 12, MAXS = 96;
const txt = (v, n = 60) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const late = f => Math.max(1, Math.min(4, +f.p || FEL[f.f]?.[1] || 1));
// what comes from a file or from an older version is brought to what the rest of the code expects
export function normal(p) { if (p == null) return nou(); // a board fresh from the catalogue: a fuse block, a router, a switch
  const ids = new Set(), ob = (Array.isArray(p?.ob) ? p.ob : []).filter(o => OB[o?.t]).slice(0, 40).map((o, i) => { let id = /^[a-z0-9]{1,12}$/.test(o.id || '') ? o.id : 'o' + i; while (ids.has(id)) id += 'x'; ids.add(id); const q = { id, t: o.t, n: txt(o.n) || OB[o.t][0] }; if (o.d) q.d = String(o.d); if (o.x) q.x = txt(o.x, 300); if (o.t === 'sig') { q.pr = Math.max(4, Math.min(24, Math.round(+o.pr) || RIND)); q.s = (Array.isArray(o.s) ? o.s : []).slice(0, MAXS).map(f => { const z = { f: FEL[f?.f] ? f.f : 'aut' }; if (z.f !== 'gol') { z.n = txt(f?.n); z.a = Math.max(0, Math.min(125, +f?.a || 0)); z.c = /^[BCDK]$/.test(f?.c) ? f.c : ''; if (f?.x) z.x = txt(f.x, 300); if (f?.d) z.d = String(f.d) } if (+f?.p) z.p = Math.max(1, Math.min(4, Math.round(+f.p))); return z }) } return q });
  return { nume: txt(p?.nume) || 'Tablou electric și IT', ob };
}
export const nou = () => normal({ ob: [{ t: 'sig', s: Array.from({ length: 12 }, (_, i) => i ? { f: 'aut', a: 16, c: 'C' } : { f: 'gen', a: 40 }) }, { t: 'router' }, { t: 'sw' }] });
// fuses on rows of `pr` places: [[{ i, x, w }]]; the number of a fuse counts all but the empty places
export function randuri(o) { const R = [[]]; let x = 0, k = 0; o.s.forEach((f, i) => { const w = Math.min(o.pr, late(f)); if (x + w > o.pr) { R.push([]); x = 0 } R.at(-1).push({ i, x, w, nr: f.f === 'gol' ? 0 : ++k }); x += w }); return R }
export const marime = o => { if (o.t !== 'sig') return OB[o.t][1]; const n = randuri(o).length; return [o.pr * .0178 + .07, n * .135 + .06, .1] };
// every object keeps its real size, all of them grow or shrink together until they fill the board: { k, L: [{ o, x, y, w, h, d }] }, x from the middle, y from below
export function aseaza(ob, W, H) {
  const g = .05, S = ob.map(o => ({ o, m: marime(o) })), incearca = k => { const L = []; let x = 0, y = 0, rand = 0, inR = []; const gata = () => { const lib = (W - g * 2 - (x - g)) / 2; for (const q of inR) q.x += lib; x = 0; y += rand + g + .035; rand = 0; inR = [] }; for (const { o, m } of S) { const w = m[0] * k, h = m[1] * k; if (w > W - 2 * g) return null; if (x + w > W - 2 * g + 1e-6) gata(); const q = { o, x, y, w, h, d: m[2] * Math.min(k, 1.25) }; L.push(q); inR.push(q); x += w + g; rand = Math.max(rand, h) } gata(); return y + g > H ? null : { k, L, tot: y } };
  let a = .15, b = 3, bun = incearca(a) || { k: a, L: [], tot: 0 }; for (let i = 0; i < 18; i++) { const m = (a + b) / 2, r = incearca(m); if (r) { a = m; bun = r } else b = m } const jos = Math.max(0, (H - bun.tot - g) / 2); return { k: bun.k, L: bun.L.map(q => ({ ...q, x: q.x + g + q.w / 2 - W / 2, y: H - g - jos - q.y - q.h })) };
}
// the solids of the board, for forme.js: B = box, C = cylinder, both standing on their base
export function forma(s, p, B, C) {
  const [W, H, D] = s, z = -D / 2, o = [B('corp', [W, H, .02], [0, 0, z + .01], .006)], { L, k } = aseaza(normal(p).ob, W, H); for (const e of [-1, 1]) o.push(B('gri', [.018, H, .035], [e * (W / 2 - .009), 0, z + .018], .003)); o.push(B('gri', [W, .018, .035], [0, 0, z + .018], .003), B('gri', [W, .018, .035], [0, H - .018, z + .018], .003));
  for (const { o: q, x, y, w, h, d: d0 } of L) { const d = Math.min(d0, D - .03), f = z + .02, m = f + d / 2, fa = f + d; const cutie = (c, r = .012) => o.push(B(c, [w, h, d], [x, y, m], r)), fel = q.t;
    if (fel === 'sig') { cutie('alb', .01); const R = randuri(q), hr = (h - .06 * k) / R.length, u = .0178 * k; R.forEach((r, j) => { const yr = y + h - .03 * k - (j + 1) * hr, x0 = x - q.pr * u / 2; o.push(B('negru', [q.pr * u + .008, hr * .68, .004], [x, yr + hr * .16, fa + .002], .001)); for (const { i, x: xf, w: wf } of r) { const t = q.s[i].f; if (t === 'gol') { o.push(B('gri', [u * wf * .94, hr * .3, .003], [x0 + (xf + wf / 2) * u, yr + hr * .35, fa + .005], .001)); continue } o.push(B('fix', [u * wf * .92, hr * .6, .012 * k], [x0 + (xf + wf / 2) * u, yr + hr * .2, fa + .004 + .006 * k], .001), B(t === 'dif' || t === 'comb' ? 'albastru' : t === 'gen' ? 'rosu' : t === 'cont' || t === 'sup' ? 'gri' : 'negru', [u * Math.min(wf, 2) * .5, hr * .15, .012 * k], [x0 + (xf + wf / 2) * u, yr + hr * .46, fa + .008 + .014 * k], .001)) } }) }
    else if (fel === 'router') { o.push(B('alb', [w, h * .3, d], [x, y, m], .012)); for (const e of [-.42, -.14, .14, .42]) o.push(C('negru', .006 * k, h * .72, [x + e * w, y + h * .28, m])) }
    else if (fel === 'modem') { cutie('alb'); o.push(B('negru', [w * .8, h * .1, .003], [x, y + h * .72, fa], .001)) }
    else if (fel === 'sw') { cutie('antr', .006); for (let i = 0; i < 8; i++) o.push(B('negru', [w * .075, h * .42, .004], [x - w * .3 + i * w * .092, y + h * .3, fa], .001)) }
    else if (fel === 'nas') { cutie('negru', .01); for (let i = 0; i < 4; i++) o.push(B('gri', [w * .2, h * .74, .006], [x - w * .345 + i * w * .23, y + h * .16, fa], .003)) }
    else if (fel === 'pi') { o.push(B('frunze', [w, h, .006], [x, y, f + .02], .002), B('inox', [w * .22, h * .34, .02], [x + w * .34, y + h * .1, f + .034], .002), B('inox', [w * .22, h * .3, .02], [x + w * .34, y + h * .58, f + .034], .002), B('negru', [w * .24, h * .32, .008], [x - w * .08, y + h * .34, f + .027], .001)) }
    else if (fel === 'nvr') { cutie('negru', .006); o.push(B('antr', [w * .5, h * .5, .004], [x - w * .15, y + h * .25, fa], .002)) }
    else if (fel === 'ups') { cutie('negru', .015); o.push(B('antr', [w * .72, h * .2, .004], [x, y + h * .7, fa], .002)); for (let i = 0; i < 4; i++) o.push(B('gri', [w * .7, h * .012, .004], [x, y + h * (.14 + i * .07), fa], .001)) }
    else if (fel === 'homey') o.push(C('alb', w * .5, h * .55, [x, y, f + w * .5]), C('gri', w * .52, h * .06, [x, y + h * .2, f + w * .5]))
    else if (fel === 'contor') { cutie('alb', .015); o.push(B('geam', [w * .72, h * .4, .006], [x, y + h * .5, fa], .004), B('negru', [w * .56, h * .14, .005], [x, y + h * .66, fa + .001], .002), B('gri', [w * .8, h * .22, .01], [x, y + h * .06, fa], .004)) }
    else if (fel === 'priza') { cutie('alb', .008); for (let i = 0; i < 6; i++) o.push(C('gri', h * .33, .004, [x - w * .4 + i * w * .16, y + h / 2, fa + .001], [Math.PI / 2, 0, 0])) }
    else cutie('gri'); } return { o };
}
// How an object or a fuse does, from its device: '' fine, 'at' look at it, 'rau' bad, null = not known (nothing is linked)
export const starea = (d, alarma) => !d ? null : d.available === false ? 'rau' : alarma?.(d) ? 'rau' : d.caps?.onoff === false ? 'at' : '';
export const stareOb = (o, g, al) => { if (o.t !== 'sig') return starea(g(o.d), al); let r = starea(g(o.d), al); for (const f of o.s) { const q = starea(g(f.d), al); if (q === 'rau' || q === 'at' && r !== 'rau' || r === null) r = q ?? r } return r };
export const dispozitive = p => [...new Set((p?.ob || []).flatMap(o => [o.d, ...(o.s || []).map(f => f.d)]).filter(Boolean))];
// "16 Prize bucătărie" or "C16; Prize bucătărie", one on a line
export const dinText = t => String(t).split(/\n/).map(l => l.trim()).filter(Boolean).slice(0, MAXS).map(l => { l = l.replace(/^\d{1,2}\s*[.)]\s+/, ''); if (/^(liber|gol|-)$/i.test(l)) return { f: 'gol' }; const m = /^([BCDK])?\s*(\d{1,3})\s*A?\b[\s;:,|-]*(.*)$/i.exec(l), n = m ? m[3] : l; const f = /^(dif|rcd|rccb|diferen)/i.test(n) ? 'dif' : /general/i.test(n) ? 'gen' : 'aut'; return { f, a: m ? +m[2] : 0, c: m?.[1]?.toUpperCase() || '', n: txt(n) } });
