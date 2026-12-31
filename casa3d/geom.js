// Plan geometry in metres, seen from above (x right, z down). Pure functions, no DOM, no three.js.
import { MIC, TREC } from './ziduri.js';
export const cl = (v, a, b) => Math.max(a, Math.min(b, v)), snap = (v, s = .1) => +(Math.round(v / s) * s).toFixed(3);
export const poly = c => c.poly || [[c.r[0], c.r[1]], [c.r[0] + c.r[2], c.r[1]], [c.r[0] + c.r[2], c.r[1] + c.r[3]], [c.r[0], c.r[1] + c.r[3]]];
export const area = p => p.reduce((s, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * z }, 0) / 2;
export const box = p => { const x = p.map(q => q[0]), z = p.map(q => q[1]), a = Math.min(...x), b = Math.min(...z); return [a, b, Math.max(...x) - a, Math.max(...z) - b].map(v => +v.toFixed(3)) };
export const inside = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r } return r };
// A point surely inside the room, for its label.
export function middle(c) { const p = poly(c), [x, z, w, d] = c.r; if (inside(p, x + w / 2, z + d / 2)) return [x + w / 2, z + d / 2]; let best = null, m = -1; for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const q = [x + w * i / 12, z + d * j / 12]; if (!inside(p, ...q)) continue; const t = Math.min(...p.map((a, k) => segDist(q, a, p[(k + 1) % p.length]).d)); if (t > m) { m = t; best = q } } return best || [x + w / 2, z + d / 2] }
export function segDist([x, z], [a, b], [c, d]) { const ux = c - a, uz = d - b, L = ux * ux + uz * uz || 1e-9, t = cl(((x - a) * ux + (z - b) * uz) / L, 0, 1), px = a + ux * t, pz = b + uz * t; return { d: Math.hypot(x - px, z - pz), x: px, z: pz, t } }
export const lShape = (c, k = 0) => { const [x, z, w, d] = c.r, a = x + w, b = z + d, m = x + w / 2, n = z + d / 2; return [[[x, z], [m, z], [m, n], [a, n], [a, b], [x, b]], [[x, z], [a, z], [a, n], [m, n], [m, b], [x, b]], [[x, z], [a, z], [a, b], [m, b], [m, n], [x, n]], [[m, z], [a, z], [a, b], [x, b], [x, n], [m, n]]][k % 4] };

// Room edges -> walls. Edges on the same line are merged; a stretch with rooms on both sides is one inner wall (t = 0).
// Wall: point(s) = u*s + n*off for s in [a,b]; outward direction = n*t. parti = its stretches, one per pair of neighbours, each with a key.
// alese: key -> { fel: 'fara' (no wall) | 'jos' (low, h metres) | 'sticla' }. The key names the rooms, not the place, so it survives resizing.
export function walls(rooms, h0 = 2.5, alese) {
  const lines = new Map();
  for (const c of rooms) {
    if (c.faraPereti) continue; const p = poly(c), o = Math.sign(area(p)) || 1;
    p.forEach((A, i) => {
      const B = p[(i + 1) % p.length]; let ux = B[0] - A[0], uz = B[1] - A[1]; const L = Math.hypot(ux, uz); if (L < .02) return; ux /= L; uz /= L; const ex = uz * o, ez = -ux * o;
      if (ux < -1e-6 || Math.abs(ux) <= 1e-6 && uz < 0) { ux = -ux; uz = -uz } const nx = -uz, nz = ux, off = A[0] * nx + A[1] * nz, sA = A[0] * ux + A[1] * uz, sB = B[0] * ux + B[1] * uz;
      const ang = Math.round(Math.atan2(uz, ux) * 180 / Math.PI * 2) / 2; let ln = [ang === 90 || ang === -90 ? 90 : ang].flatMap(a => [...lines.values()].filter(l => l.ang === a && Math.abs(l.off - off) < .06))[0];
      if (!ln) lines.set(lines.size, ln = { ang: ang === -90 ? 90 : ang, ux, uz, nx, nz, off, e: [] });
      ln.e.push([Math.round(Math.min(sA, sB) * 100) / 100, Math.round(Math.max(sA, sB) * 100) / 100, Math.sign(ex * nx + ez * nz), c.inalt || h0, c.id])
    })
  }
  const out = [], S = [], nrk = new Map();
  for (const { e, ang, ...l } of lines.values()) {
    const cut = [...new Set(e.flatMap(i => [i[0], i[1]]))].sort((a, b) => a - b), L = []; S.push([l, L]);
    for (let i = 0; i < cut.length - 1; i++) {
      const [a, b] = [cut[i], cut[i + 1]], on = e.filter(s => s[0] <= a && s[1] >= b); if (!on.length) continue;
      const pos = on.some(s => s[2] > 0), neg = on.some(s => s[2] < 0), t = pos && neg ? 0 : pos ? 1 : -1, h = Math.max(...on.map(s => s[3]));
      const k0 = [...new Set(on.map(s => s[4]))].sort().join('+') + `|${ang}|${t}`, K = nrk.get(k0) || nrk.set(k0, []).get(k0); if (!K.includes(l.off)) K.push(l.off); L.push({ a, b, t, h, k0, off: l.off, poz: on.find(s => s[2] < 0)?.[4] || '', neg: on.find(s => s[2] > 0)?.[4] || '' })
    }
  }
  for (const K of nrk.values()) K.sort((a, b) => a - b);
  for (const [l, L] of S) { let cur = null; for (const { a, b, t, h, k0, off, poz, neg } of L) {
    const i = nrk.get(k0).indexOf(off), key = i ? `${k0}#${i}` : k0, p = alese?.[key], fel = p?.fel || '', H = MIC.has(fel) ? Math.min(h, p.h || 1) : h, gr = p?.gr || 0, sem = fel ? `${p.h || ''}|${p.cul || ''}` : '', x = { a, b, key, poz, neg }; // the rooms on its +n and -n sides
   
    if (cur && cur.t === t && cur.h === H && cur.fel === fel && cur.gr === gr && cur.sem === sem && cur.b === a) { cur.b = b; const u = cur.parti.at(-1); u.key === key ? u.b = b : cur.parti.push(x) } else out.push(cur = { ...l, a, b, t, h: H, fel, gr, sem, hp: p?.h || 1, cul: p?.cul, parti: [x] })
  } }
  return out
}
export const at = (w, s) => [w.ux * s + w.nx * w.off, w.uz * s + w.nz * w.off];
// Nearest wall to a point: {w, s, d}
export function nearWall(W, x, z, max = .6) { let r = null; for (const w of W) { const d = Math.abs(x * w.nx + z * w.nz - w.off), s = x * w.ux + z * w.uz; if (s < w.a - .3 || s > w.b + .3 || d > max || r && d >= r.d) continue; r = { w, s: cl(s, w.a, w.b), d } } return r }
// Solid pieces of a wall around its openings: [from, to, bottom, top]
export function pieces(w, ops) {
  const P = [], O = ops.map(o => [Math.max(w.a, o.s - o.w / 2), Math.min(w.b, o.s + o.w / 2), Math.min(o.jos || 0, w.h), Math.min(o.sus ?? 2.1, w.h)]).sort((a, b) => a[0] - b[0]); let c = w.a;
  for (const [a, b, l, h] of O) { if (a > c + .01) P.push([c, a, 0, w.h]); const f = Math.max(a, c); if (b > f) { if (l > .01) P.push([f, b, 0, l]); if (h < w.h - .01) P.push([f, b, h, w.h]) } c = Math.max(c, b) }
  if (c < w.b - .01) P.push([c, w.b, 0, w.h]); return P
}
// Put the back of a piece against the closest wall of its room. depth = piece depth. rot in degrees; 0 = faces down (+z).
export function toWall(c, x, z, depth, max = .5) {
  const p = poly(c), o = Math.sign(area(p)) || 1; let r = null;
  p.forEach((A, i) => { const B = p[(i + 1) % p.length], q = segDist([x, z], A, B), L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .1 || q.d - depth / 2 > max || r && q.d >= r.d) return; const ix = -(B[1] - A[1]) / L * o, iz = (B[0] - A[0]) / L * o; r = { d: q.d, x: +(q.x + ix * (depth / 2 + .07)).toFixed(3), z: +(q.z + iz * (depth / 2 + .07)).toFixed(3), rot: Math.round(Math.atan2(ix, iz) * 180 / Math.PI) || 0 } });
  return r
}
// 1 = solid, about 0.07 = see through. dx,dz: horizontal direction to the camera; up: 0 level, 1 straight above.
// A wall fades only as far as its slider allows (int = inner, ext = outer) and only while it stands in the way: it faces the camera, the
// camera is not straight above, and for an inner wall also only on the near side of the point looked at (fata, metres towards the camera).
export function wallOpacity(w, dx, dz, up, { int = .6, ext = .15, fata = 9 } = {}) { const n = w.nx * dx + w.nz * dz, z = v => { v = cl(v, 0, 1); return v * v * (3 - 2 * v) }, f = (w.t === 0 ? Math.abs(n) * .9 : n * w.t) * (1 - up ** 4), s = z((f - .08) / .32) * (w.t === 0 ? z((fata + 1) / 2.5) : 1); return 1 - (1 - (w.t === 0 ? int : ext)) * s }

// Moving one side of a room moves the whole wall: every room edge on the same line that overlaps it, and the openings in it.
// -> null for a slanted side | { k: 0 = moves along x, 1 = along z, muta: [{ c, q, i: [vertices] }], usi }
export function latura(rooms, usi, c, i, comun = true) {
  const p = poly(c), A = p[i], B = p[(i + 1) % p.length], k = Math.abs(A[0] - B[0]) < .02 ? 0 : Math.abs(A[1] - B[1]) < .02 ? 1 : -1; if (k < 0) return null;
  const at = A[k], iv = [[Math.min(A[1 - k], B[1 - k]), Math.max(A[1 - k], B[1 - k])]], M = new Map([[c, new Set([i, (i + 1) % p.length])]]), seen = new Set([c.id + i]), hit = (a, b) => iv.some(v => Math.min(v[1], b) - Math.max(v[0], a) > .05);
  for (let more = comun; more;) { more = false; for (const o of rooms) poly(o).forEach((a, j, q) => { const b = q[(j + 1) % q.length], id = o.id + j; if (o === c || o.faraPereti !== c.faraPereti && (o.faraPereti || c.faraPereti) || seen.has(id) || Math.abs(a[k] - at) > .06 || Math.abs(b[k] - at) > .06) return; const lo = Math.min(a[1 - k], b[1 - k]), hi = Math.max(a[1 - k], b[1 - k]); if (hi - lo < .02 || !hit(lo, hi)) return; seen.add(id); iv.push([lo, hi]); const s = M.get(o) || M.set(o, new Set).get(o); s.add(j); s.add((j + 1) % q.length); more = true }) }
  return { k, at, muta: [...M].map(([c, s]) => ({ c, q: poly(c).map(v => [...v]), i: [...s] })), usi: (usi || []).filter(u => Math.abs([u.x, u.z][k] - at) < .1 && iv.some(v => [u.x, u.z][1 - k] > v[0] - .05 && [u.x, u.z][1 - k] < v[1] + .05)) }
}

// The straight cut through a room at a point: dir 'v' = up-down line at x, 'o' = left-right line at z. Ends on the two nearest walls.
export function coarda(p, x, z, dir) {
  const k = dir === 'v' ? 0 : 1, at = [x, z][k], o = [x, z][1 - k]; let lo = null, hi = null;
  p.forEach((A, i) => { const B = p[(i + 1) % p.length]; if ((A[k] <= at) === (B[k] <= at)) return; const v = A[1 - k] + (at - A[k]) * (B[1 - k] - A[1 - k]) / (B[k] - A[k]), e = { i, v, p: k ? [v, at] : [at, v] }; if (v <= o && (!lo || v > lo.v)) lo = e; if (v > o && (!hi || v < hi.v)) hi = e });
  return lo && hi && inside(p, x, z) ? [lo, hi] : null
}
export function taie(p, x, z, dir) { // -> two outlines or null
  const c = coarda(p, x, z, dir); if (!c) return null; let [a, b] = c; if (a.i > b.i) [a, b] = [b, a]; const r = v => [+v[0].toFixed(3), +v[1].toFixed(3)], n = p.length, A = [r(a.p)], B = [r(b.p)];
  for (let i = a.i + 1; i <= b.i; i++) A.push(p[i]); A.push(r(b.p)); for (let i = b.i + 1; i <= a.i + n; i++) B.push(p[i % n]); B.push(r(a.p));
  const cur = q => { q = q.filter((v, i) => { const w = q[(i + 1) % q.length]; return Math.hypot(v[0] - w[0], v[1] - w[1]) > .005 }); return q.filter((v, i) => { const u = q[(i + q.length - 1) % q.length], w = q[(i + 1) % q.length]; return Math.abs((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0])) > 1e-4 }) };
  const o = [cur(A), cur(B)]; return o.every(q => q.length > 2 && Math.abs(area(q)) > .15) ? o : null
}
// Set a room outline; a plain rectangle needs no list of corners.
export function contur(c, p) { c.r = box(p); const [x, z, w, d] = c.r, dr = p.length === 4 && p.every(q => (Math.abs(q[0] - x) < .004 || Math.abs(q[0] - x - w) < .004) && (Math.abs(q[1] - z) < .004 || Math.abs(q[1] - z - d) < .004)); if (dr) delete c.poly; else c.poly = p.map(q => [...q]); return c }

// Devices that are a door or window: their spot is the opening itself. pref(id, rooms beside it) picks the side.
export const LEGATURI = ['senzor', 'rulou', 'yala', 'comanda'];
export function locLegate(plan, are, pref) {
  const out = {};
  for (const e of plan.etaje) {
    if (!e.usi?.length) continue; const W = walls(e.camere, e.h || 2.6, e.pereti);
    for (const u of e.usi) {
      const L = LEGATURI.map(k => u[k]).filter(i => i && are(i)), n = L.length && nearWall(W, u.x, u.z); if (!n) continue;
      L.forEach((id, k) => {
        const [x, z] = at(n.w, n.s + (k - (L.length - 1) / 2) * .4), q = [1, -1].map(d => e.camere.find(c => !c.faraPereti && inside(poly(c), x + n.w.nx * d * .15, z + n.w.nz * d * .15))).filter(Boolean), c = q.length > 1 ? pref(id, q) || q[0] : q[0];
        if (c) out[id] = [c.id, +cl((x - c.r[0]) / c.r[2], 0, 1).toFixed(3), +cl((z - c.r[1]) / c.r[3], 0, 1).toFixed(3), 0]
      })
    }
  }
  return out
}

// The holes that stairs cut in the floor of a room p: q = convex outlines, they may overlap, reach past a wall or go around a corner of the room.
// Every hole ends a finger away from the edge of the floor and from the next hole: one that touches or crosses it would make the whole floor wrong.
const semiplan = (A, B) => v => (B[0] - A[0]) * (v[1] - A[1]) - (B[1] - A[1]) * (v[0] - A[0]);
const parte = (r, s, semn = 1) => { const o = []; r.forEach((v, j) => { const w = r[(j + 1) % r.length], a = s(v) * semn, b = s(w) * semn; if (a >= 0) o.push(v); if (a > 0 !== b > 0 && a !== b) { const t = a / (a - b); o.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]) } }); return curat(o) };
const sens = q => area(q) < 0 ? [...q].reverse() : q, taiat = (r, q) => q.reduce((o, A, i) => o.length ? parte(o, semiplan(A, q[(i + 1) % q.length])) : o, r);
const strans = (q, m) => { q = sens(curat(q)); const n = q.length; return n < 3 ? null : q.map((B, i) => { const A = q[(i + n - 1) % n], C = q[(i + 1) % n], d = (P, Q) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1; return [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l] }, u = d(A, B), v = d(B, C), k = u[0] * v[1] - u[1] * v[0], a = [-u[1], u[0]], b = [-v[1], v[0]], c = 1 + a[0] * b[0] + a[1] * b[1]; return Math.abs(k) < 1e-6 || c < .1 ? [B[0] + a[0] * m, B[1] + a[1] * m] : [B[0] + (a[0] + b[0]) * m / c, B[1] + (a[1] + b[1]) * m / c] }) };
const ingust = (q, m) => q.reduce((o, A, i) => { const B = q[(i + 1) % q.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, x = -(B[1] - A[1]) / l * m, z = (B[0] - A[0]) / l * m; return o.length ? parte(o, semiplan([A[0] + x, A[1] + z], [B[0] + x, B[1] + z])) : o }, q); // the same, for a convex piece however thin
// pulled in towards the middle: how every hole was made until 0.10.12. Kept where it is right, so that the saved light of that floor stays good.
const spreMijloc = r => { const c = r.reduce((s, v) => [s[0] + v[0] / r.length, s[1] + v[1] / r.length], [0, 0]); return r.map(([x, z]) => { const d = Math.hypot(x - c[0], z - c[1]) || 1, k = Math.max(.5, 1 - .09 / d); return [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k] }) };
const peste = (a, b, c, d) => { const s = semiplan(a, b), t = semiplan(c, d); return s(c) > 0 !== s(d) > 0 && t(a) > 0 !== t(b) > 0 }; // two edges cross
export function goluri(p, Q, fix = [], m = .01) { // fix: holes that are there already
  const L = fix.map(sens), vechi = new Set; for (let q of Q) { q = sens(q); let R = [q]; for (const g of L) R = R.flatMap(r => { const o = []; g.forEach((A, i) => { const s = semiplan(A, g[(i + 1) % g.length]), f = parte(r, s, -1); if (f.length > 2 && Math.abs(area(f)) > 1e-3) o.push(f); r = parte(r, s); if (r.length < 3 || Math.abs(area(r)) < 1e-3) r = [] }); return o }); if (R.length === 1 && R[0] === q) vechi.add(q); L.push(...R) }
  const bun = (h, r) => h && area(h) > 0 && Math.abs(area(h)) < Math.abs(area(r)) && h.every((v, i) => inside(p, ...v) && p.every((A, j) => !peste(v, h[(i + 1) % h.length], A, p[(j + 1) % p.length])) && h.every((A, j) => j === i || j === (i + 1) % h.length || i === (j + 1) % h.length || !peste(v, h[(i + 1) % h.length], A, h[(j + 1) % h.length])));
  return L.slice(fix.length).flatMap(q => { const r = taiat(sens(p), q); if (r.length < 3 || Math.abs(area(r)) < (vechi.has(q) ? .2 : .02)) return []; const h = vechi.has(q) && spreMijloc(r); if (bun(h, r)) return [h]; const k = strans(r, m); if (bun(k, r)) return [k];
    return bucatiG(p).map(t => taiat(t, q)).filter(t => t.length > 2 && Math.abs(area(t)) > .01).map(t => ingust(sens(curat(t)), m)).filter(t => t.length > 2 && area(t) > .005) })
}
const bucatiG = p => { let q = sens(curat(p)).map(v => [...v]); const T = []; for (let n = 0; q.length > 3 && n < 500; n++) { const k = q.findIndex((B, i) => { const A = q[(i + q.length - 1) % q.length], C = q[(i + 1) % q.length], s = [semiplan(A, B), semiplan(B, C), semiplan(C, A)]; return s[0](C) > 1e-9 && !q.some(v => v !== A && v !== B && v !== C && s.every(f => f(v) >= 0)) }); if (k < 0) break; T.push([q[(k + q.length - 1) % q.length], q[k], q[(k + 1) % q.length]]); q.splice(k, 1) } return [...T, q] }; // ears
// Rooms that light and air reach from this one, because no wall stands between them.
export const deschise = W => { const M = {}; for (const w of W) if (TREC.has(w.fel) && w.t === 0) for (const p of w.parti) { const c = p.key.split('|')[0].split('+'); for (const a of c) for (const b of c) if (a !== b) (M[a] ??= new Set).add(b) } return M };

// How much of a wall stands behind other walls, seen from the camera: 0 = first in line, 1 = one wall before it, 1.4 = one before most of it, two before the rest.
export function rand(W, w, cx, cz) {
  let s = 0; for (let i = 0; i < 9; i++) { const [x, z] = at(w, w.a + (w.b - w.a) * (i + .5) / 9); for (const o of W) if (o !== w && o.fel !== 'fara' && taieZid(o, x, z, cx, cz, .15) >= 0) s++ } return s / 9
}
// Where the line from a point to the camera meets a wall: 0..1 along the line, or -1. dmin = ignore a wall closer than this to the point.
export function taieZid(w, x, z, cx, cz, dmin = .12) { const a = x * w.nx + z * w.nz - w.off, b = cx * w.nx + cz * w.nz - w.off; if (a > 0 === b > 0 || Math.abs(a) < dmin) return -1; const t = a / (a - b), s = (x + (cx - x) * t) * w.ux + (z + (cz - z) * t) * w.uz; return s > w.a && s < w.b ? t : -1 }

// ---- one big outline cut into zones, and zones joined back
const rot3 = v => [+v[0].toFixed(3), +v[1].toFixed(3)], curat0 = q => { q = q.filter((v, i) => { const w = q[(i + 1) % q.length]; return Math.hypot(v[0] - w[0], v[1] - w[1]) > .005 }); return q.filter((v, i) => { const u = q[(i + q.length - 1) % q.length], w = q[(i + 1) % q.length]; return Math.abs((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0])) > 1e-4 }) };
export const curat = curat0, margine = (p, x, z) => { let r = null; p.forEach((A, i) => { const s = segDist([x, z], A, p[(i + 1) % p.length]); if (!r || s.d < r.d) r = { ...s, i } }); return r };
// Cut along a line with any number of corners; both ends lie on the outline. -> two outlines or null
export function taieDrum(p, D) {
  if (D.length < 2) return null; const n = p.length, a = margine(p, ...D[0]), b = margine(p, ...D.at(-1)); if (a.d > .05 || b.d > .05) return null; const L = [[a.x, a.z], ...D.slice(1, -1), [b.x, b.z]];
  for (let k = 1; k < L.length; k++) { const [A, B] = [L[k - 1], L[k]], l = Math.hypot(B[0] - A[0], B[1] - A[1]), m = Math.max(4, Math.ceil(l / .05)); for (let i = 1; i < m; i++) { const q = [A[0] + (B[0] - A[0]) * i / m, A[1] + (B[1] - A[1]) * i / m]; if (!inside(p, ...q)) return null } }
  const mers = (u, v) => { const o = [], plin = u.i === v.i && v.t < u.t; if (u.i === v.i && !plin) return o; for (let i = u.i + 1; i <= u.i + n; i++) { o.push(p[i % n]); if ((i % n) === v.i) break } return o }; // the corners met going forward from u to v
  const o = [curat([...L, ...mers(b, a)].map(rot3)), curat([...[...L].reverse(), ...mers(a, b)].map(rot3))]; return o.every(q => q.length > 2 && Math.abs(area(q)) > .15) ? o : null
}
// A rectangle taken out of an outline -> { zona, rest: [...] } | 'insula' when it touches no wall | null
export function taieDrept(p, [x, z, w, d]) {
  const R = [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], bucati = []; R.forEach((A, k) => { // each side, broken where it meets the outline
    const B = R[(k + 1) % 4], T = [0, 1]; p.forEach((P, i) => { const Q = p[(i + 1) % p.length], ax = B[0] - A[0], az = B[1] - A[1], bx = Q[0] - P[0], bz = Q[1] - P[1], det = ax * bz - az * bx; if (Math.abs(det) > 1e-9) { const t = ((P[0] - A[0]) * bz - (P[1] - A[1]) * bx) / det, s = ((P[0] - A[0]) * az - (P[1] - A[1]) * ax) / det; if (t > 0 && t < 1 && s >= -1e-6 && s <= 1 + 1e-6) T.push(t) } for (const V of [P]) { const s = segDist(V, A, B); if (s.d < .004) T.push(s.t) } });
    T.sort((a, b) => a - b); for (let i = 1; i < T.length; i++) { if (T[i] - T[i - 1] < 1e-4) continue; const q = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], m = q((T[i] + T[i - 1]) / 2); bucati.push({ a: q(T[i - 1]), b: q(T[i]), in: inside(p, ...m) && margine(p, ...m).d > .01 }) }
  });
  if (!bucati.some(b => b.in)) return null; if (bucati.every(b => b.in)) return 'insula'; const s = bucati.findIndex(b => !b.in), L = [...bucati.slice(s), ...bucati.slice(0, s)], D = []; let cur = null; for (const b of L) { if (!b.in) { cur = null; continue } if (!cur) D.push(cur = [b.a]); cur.push(b.b) }
  let piese = [p]; for (const d of D) { const m = [(d[0][0] + d[1][0]) / 2, (d[0][1] + d[1][1]) / 2], k = piese.findIndex(q => inside(q, ...m)); if (k < 0) return null; const t = taieDrum(piese[k], d); if (!t) return null; piese.splice(k, 1, ...t) }
  const inR = q => { const [a, b] = middle({ r: box(q), poly: q }); return a > x && a < x + w && b > z && b < z + d }, zona = piese.filter(inR); return zona.length === 1 ? { zona: zona[0], rest: piese.filter(q => q !== zona[0]) } : null
}
// Two outlines that share a wall -> one outline, or null when they only touch or would close a hole
export function unire(p, q, tol = .06) {
  const poz = v => (area(v) < 0 ? [...v].reverse() : v).map(rot3); p = poz(p); q = poz(q).map(v => { const c = p.find(u => Math.hypot(u[0] - v[0], u[1] - v[1]) < tol); if (c) return [...c]; const m = margine(p, ...v); return m.d < tol ? [m.x, m.z] : v });
  const E = []; for (const [A, B] of [[p, q], [q, p]]) A.forEach((a, i) => { const b = A[(i + 1) % A.length], V = B.map(v => ({ v, s: segDist(v, a, b) })).filter(o => o.s.d < .012 && o.s.t > 1e-4 && o.s.t < 1 - 1e-4).sort((m, n) => m.s.t - n.s.t).map(o => o.v); let u = a; for (const v of [...V, b]) { if (Math.hypot(v[0] - u[0], v[1] - u[1]) > .004) E.push([u, v]); u = v } });
  const ac = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .015, R = E.filter((e, i) => !E.some((f, j) => i !== j && ac(e[0], f[1]) && ac(e[1], f[0]))); if (R.length === E.length || !R.length) return null;
  const o = [R.shift()]; while (R.length) { const k = R.findIndex(e => ac(e[0], o.at(-1)[1])); if (k < 0) return null; o.push(R.splice(k, 1)[0]); if (ac(o.at(-1)[1], o[0][0])) break } if (R.length || !ac(o.at(-1)[1], o[0][0])) return null; return curat(o.map(e => rot3(e[0])))
}
export function unireToate(L) { let [p, ...R] = L; while (R.length) { const k = R.findIndex(q => unire(p, q)); if (k < 0) return null; p = unire(p, R.splice(k, 1)[0]) } return p }
// Free distance from a box to the walls around it: [left, right, up, down] in metres, null where nothing stands
export function distante(p, x, z, hw, hd) { const r = [null, null, null, null]; p.forEach((A, i) => { const B = p[(i + 1) % p.length]; for (const k of [0, 1]) { const c = [x, z][1 - k], a = A[1 - k], b = B[1 - k]; if (a <= c === b <= c) continue; const v = A[k] + (B[k] - A[k]) * (c - a) / (b - a) - [x, z][k], j = k * 2 + (v > 0 ? 1 : 0), g = Math.abs(v) - [hw, hd][k]; if (r[j] === null || g < r[j]) r[j] = +g.toFixed(3) } }); return r }

// How the leaf of a door or window moves, in the axes of its own opening (x along the wall, z across it).
// o.bal: hinges at the end with the larger (1) or smaller (-1) coordinate of the house; o.sp: opens towards the larger or smaller side; o.jum: the
// half that moves, or the way a sliding door goes; o.fel: '' hinges, 'culis' slides, 'jos' tips in at the top. Kept in the coordinates of the house, so
// a wall that is drawn the other way round changes nothing. t = which side is outside (the opening looks to -t from the inside), 0 = a wall between rooms
export function canat(o, ux, uz, t) {
  const L = Math.abs(ux) >= Math.abs(uz), su = Math.sign(L ? ux : uz) || 1, sn = Math.sign(L ? ux : -uz) || 1, g = o.tip === 'garaj', gl = o.tip === 'glisanta', fus = o.tip === 'fus', f = o.tip === 'fereastra', cu = o.fel === 'culis' && !gl && !g && !fus, fel = g ? 'garaj' : gl || f && cu ? 'glis' : cu ? 'perete' : f && o.fel === 'jos' ? 'jos' : 'bal';
  const dir = o.sp ? -o.sp * sn : t || 1, jum = o.jum ? o.jum * su : -1, k = o.bal ? -o.bal * su : fus ? -jum : 1, dub = fel === 'bal' && (o.tip === 'dubla' || f && (o.can ? o.can === 2 : o.w > 1.3)) || fel === 'perete' && o.tip === 'dubla'; // k = 1: hinges at -x, the leaf reaches to +x; opens towards z = -dir
  return { fel, dir, jum, k, dub, su, sn, zi: fel === 'glis' ? -(t || dir) : -dir } // zi = where the person stands who says left and right
}
export const DESCHIS = { usa: 77, dubla: 77, fereastra: 46, fus: 77 }; // degrees, when nothing is chosen
// 'st' or 'dr' as seen from inside, for the hinges ('bal') and for the half that moves ('jum'), and back
export const parteV = (c, ce) => (ce === 'bal' ? -c.k : c.jum) === c.zi ? 'dr' : 'st', punePV = (c, v) => (v === 'dr' ? c.zi : -c.zi) * c.su;

// Open spaces of a floor: room id -> the rooms that are one space with it (itself included, the largest first). Found by itself where there is no wall
// between them; a room with `spatiu` set is in the space of that name, and '' keeps it alone.
export function spatii(e, W = walls(e.camere, e.h, e.pereti)) {
  const T = new Map(e.camere.map(c => [c.id, c.id])), cap = i => { while (T.get(i) !== i) i = T.get(i); return i }, leg = (a, b) => { if (T.has(a) && T.has(b)) T.set(cap(a), cap(b)) }, C = new Map(e.camere.map(c => [c.id, c])), auto = i => C.get(i) && C.get(i).spatiu === undefined, K = {};
  for (const w of W) if (w.fel === 'fara' && w.t === 0) for (const p of w.parti) if (p.poz && p.neg && auto(p.poz) && auto(p.neg)) leg(p.poz, p.neg);
  for (const u of e.usi || []) if (u.tip === 'deschis') { const n = nearWall(W, u.x, u.z), p = n?.w.parti.find(p => n.s >= p.a && n.s <= p.b); if (p?.poz && p.neg && auto(p.poz) && auto(p.neg)) leg(p.poz, p.neg) }
  for (const c of e.camere) if (c.spatiu) { if (K[c.spatiu]) leg(c.id, K[c.spatiu]); else K[c.spatiu] = c.id }
  const G = {}, R = new Map(); for (const c of e.camere) (G[cap(c.id)] ??= []).push(c); for (const L of Object.values(G)) { L.sort((a, b) => b.r[2] * b.r[3] - a.r[2] * a.r[3]); for (const c of L) R.set(c.id, L) } return R
}
