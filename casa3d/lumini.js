// How far the light of a lamp goes on its floor. Walls stop it; open sides, low walls, glass and open doors let it through.
// For 256 directions around the lamp: the line of the first wall met. A point is lit when it stands on the lamp's side of that line,
// so the edge of the light is soft, starts at the corner that makes it and never shows on the wall itself.
import { at } from './geom.js'; import { TREC } from './ziduri.js';
export const DIR = 256, REACH = 11;
const TRECE = q => q.fel === 'fara' || q.fel === 'sticla' || TREC.has(q.fel);
// W = walls of the floor, usi = openings placed on them ({ q, o: { s, w, tip }, stat: how far it is open }). -> [{ x1, z1, x2, z2, u }]; u = the door that has to be shut for this piece to count
export function blocaje(W, usi) {
  const o = []; for (const q of W) {
    if (TRECE(q)) continue; const G = usi.filter(u => u.q === q && u.o.tip !== 'fereastra').map(u => [Math.max(q.a, u.o.s - u.o.w / 2), Math.min(q.b, u.o.s + u.o.w / 2), u]).filter(g => g[1] > g[0]).sort((a, b) => a[0] - b[0]);
    const pune = (a, b, u) => { if (b - a < .01) return; const [x1, z1] = at(q, a), [x2, z2] = at(q, b); o.push({ x1, z1, x2, z2, u }) }; let s = q.a; for (const [a, b, u] of G) { pune(s, a); if (u.o.tip !== 'deschis') pune(Math.max(s, a), b, u); s = Math.max(s, b) } pune(s, q.b)
  } return o
}
// Fills 4 numbers for every direction: normal of the wall, its distance along that normal, distance along the ray
export function raze(S, x, z, out, de = 0) {
  for (let i = 0; i < DIR; i++) { const k = de + i * 4; out[k] = 1; out[k + 1] = 0; out[k + 2] = 1e4; out[k + 3] = 1e4 }
  for (const s of S) {
    if (s.u && s.u.stat > .15) continue; const ax = s.x1 - x, az = s.z1 - z, bx = s.x2 - x, bz = s.z2 - z, l = Math.hypot(bx - ax, bz - az); let nx = -(bz - az) / l, nz = (bx - ax) / l, d = ax * nx + az * nz; if (Math.abs(d) < 1e-3) continue; if (d < 0) { nx = -nx; nz = -nz; d = -d }
    let a = Math.atan2(az, ax), b = Math.atan2(bz, bx), w = b - a; if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; if (w < 0) { a = b; w = -w } const u = (a / (2 * Math.PI) + .5) * DIR - .5, v = u + w / (2 * Math.PI) * DIR;
    for (let i = Math.ceil(u - .02); i <= v + .02; i++) { const j = (i % DIR + DIR) % DIR, t = ((j + .5) / DIR - .5) * 2 * Math.PI, c = Math.cos(t) * nx + Math.sin(t) * nz; if (c < 1e-3) continue; const r = d / c, k = de + j * 4; if (r < out[k + 3]) { out[k] = nx; out[k + 1] = nz; out[k + 2] = d; out[k + 3] = r } }
  } return out
}
// A lamp drawn on the middle line of a wall belongs to the room it hangs in
export function inCamera(S, x, z, [mx, mz]) { for (const s of S) { const l = Math.hypot(s.x2 - s.x1, s.z2 - s.z1), ux = (s.x2 - s.x1) / l, uz = (s.z2 - s.z1) / l, t = (x - s.x1) * ux + (z - s.z1) * uz; if (t < -.02 || t > l + .02) continue; const d = (z - s.z1) * ux - (x - s.x1) * uz, m = (mz - s.z1) * ux - (mx - s.x1) * uz; if (Math.abs(d) < .07) { const k = (m < 0 ? -.07 : .07) - d; x -= uz * k; z += ux * k } } return [x, z] }
// the same reach as a flat shape, for the plain style
export function forma(V, R) { const p = []; for (let i = 0; i < DIR; i++) { const t = ((i + .5) / DIR - .5) * 2 * Math.PI, r = Math.min(R, V[i * 4 + 3]); p.push([Math.cos(t) * r, Math.sin(t) * r]) } return p }
