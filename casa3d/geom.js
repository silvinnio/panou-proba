// Plan geometry in metres, seen from above (x right, z down). Pure functions, no DOM, no three.js.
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
// Wall: point(s) = u*s + n*off for s in [a,b]; outward direction = n*t.
export function walls(rooms, h0 = 2.5) {
  const lines = new Map();
  for (const c of rooms) {
    if (c.faraPereti) continue; const p = poly(c), o = Math.sign(area(p)) || 1;
    p.forEach((A, i) => {
      const B = p[(i + 1) % p.length]; let ux = B[0] - A[0], uz = B[1] - A[1]; const L = Math.hypot(ux, uz); if (L < .02) return; ux /= L; uz /= L; const ex = uz * o, ez = -ux * o;
      if (ux < -1e-6 || Math.abs(ux) <= 1e-6 && uz < 0) { ux = -ux; uz = -uz } const nx = -uz, nz = ux, off = A[0] * nx + A[1] * nz, sA = A[0] * ux + A[1] * uz, sB = B[0] * ux + B[1] * uz;
      const ang = Math.round(Math.atan2(uz, ux) * 180 / Math.PI * 2) / 2; let ln = [ang === 90 || ang === -90 ? 90 : ang].flatMap(a => [...lines.values()].filter(l => l.ang === a && Math.abs(l.off - off) < .06))[0];
      if (!ln) lines.set(lines.size, ln = { ang: ang === -90 ? 90 : ang, ux, uz, nx, nz, off, e: [] });
      ln.e.push([Math.round(Math.min(sA, sB) * 100) / 100, Math.round(Math.max(sA, sB) * 100) / 100, Math.sign(ex * nx + ez * nz), c.inalt || h0])
    })
  }
  const out = [];
  for (const { e, ang, ...l } of lines.values()) {
    const cut = [...new Set(e.flatMap(i => [i[0], i[1]]))].sort((a, b) => a - b); let cur = null;
    for (let i = 0; i < cut.length - 1; i++) {
      const [a, b] = [cut[i], cut[i + 1]], on = e.filter(s => s[0] <= a && s[1] >= b); if (!on.length) { cur = null; continue }
      const pos = on.some(s => s[2] > 0), neg = on.some(s => s[2] < 0), t = pos && neg ? 0 : pos ? 1 : -1, h = Math.max(...on.map(s => s[3]));
      if (cur && cur.t === t && cur.h === h && cur.b === a) cur.b = b; else out.push(cur = { ...l, a, b, t, h })
    }
  }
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
export function wallOpacity(w, dx, dz, up) { const n = w.nx * dx + w.nz * dz, f = (w.t === 0 ? Math.abs(n) * .9 : n * w.t) * (1 - up ** 4), s = cl((f - .08) / .32, 0, 1); return 1 - .93 * s * s * (3 - 2 * s) }
