// How fingers and mouse move the house. Three ways, chosen in Settings:
//   casa  = as before: one finger turns, two fingers zoom and move (OrbitControls does everything)
//   doua  = one finger turns; two fingers zoom, turn with the twist and move, around the point between them
//   harta = like a map: one finger moves; two fingers zoom, turn and, moved up or down together, tilt
// The turn of one finger goes around a pivot: 'ecran' the middle of the screen, 'deget' the point under the finger, 'punct' a point chosen on the floor.
import * as T from 'three';
const Y = new T.Vector3(0, 1, 0), PMIN = .02, PMAX = 1.5;
export class Gesturi {
  constructor(casa) {
    this.casa = casa; this.C = casa.C; this.O = casa.O; this.cv = casa.R.domElement; this.mod = 'casa'; this.piv = 'ecran'; this.puncte = {}; this.pt = new Map(); this.v = null; this.stop = new AbortController(); const S = { signal: this.stop.signal };
    this.cv.addEventListener('pointerdown', e => this.#jos(e), S); addEventListener('pointermove', e => this.#misca(e), S); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => this.#sus(e), S);
    this.semn = Object.assign(document.createElement('div'), { id: 'pivot', hidden: true }); document.body.append(this.semn);
  }
  free() { this.stop.abort(); this.semn.remove() }
  set({ mod, piv, puncte }) {
    this.mod = ['doua', 'harta'].includes(mod) ? mod : 'casa'; this.piv = piv || 'ecran'; this.puncte = puncte || {}; const a = this.mod !== 'casa', O = this.O;
    O.touches = a ? { ONE: -1, TWO: -1 } : { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN }; O.mouseButtons = a ? { LEFT: -1, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.PAN } : { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.PAN }; O.zoomToCursor = a; this.pt.clear(); this.v = null
  }
  // the point of the floor under a place of the screen; the horizon gives a point as far as the middle one
  sol(x, y, h = this.O.target.y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.C); const d = r.ray.direction, o = r.ray.origin, t = (h - o.y) / d.y; return t > 0 && t < 200 && Math.abs(d.y) > .03 ? o.clone().addScaledVector(d, t) : null }
  #pivot(x, y) { const c = this.casa, p = this.puncte[c.et]; if (this.piv === 'punct' && p) return new T.Vector3(p[0], (c.G[c.et]?.position.y || 0) + (p[1] || 0), p[2]); if (this.piv === 'deget') { const q = this.sol(x, y); if (q) { const b = c.limite(); q.x = T.MathUtils.clamp(q.x, b[0], b[2]); q.z = T.MathUtils.clamp(q.z, b[1], b[3]); return q } } return this.O.target.clone() }
  // turn the camera around a point: `a` around the vertical, `b` up or down
  roteste(P, a, b) {
    const C = this.C, O = this.O, v = C.position.clone().sub(O.target), phi = Math.acos(T.MathUtils.clamp(v.y / v.length(), -1, 1)), b1 = T.MathUtils.clamp(phi + b, PMIN, Math.min(PMAX, O.maxPolarAngle)) - phi, q = new T.Quaternion().setFromAxisAngle(Y, a), ax = Y.clone().cross(v).normalize(); if (ax.lengthSq() > .5 && Math.abs(b1) > 1e-6) q.multiply(new T.Quaternion().setFromAxisAngle(ax, b1));
    C.position.sub(P).applyQuaternion(q).add(P); O.target.sub(P).applyQuaternion(q).add(P); this.#gata()
  }
  // zoom so that a point keeps its place on the screen
  apropie(P, k) { const C = this.C, O = this.O, r = C.position.distanceTo(O.target), k1 = T.MathUtils.clamp(r * k, O.minDistance, O.maxDistance) / r; C.position.sub(P).multiplyScalar(k1).add(P); O.target.sub(P).multiplyScalar(k1).add(P); this.#gata() }
  #gata() { // the target goes back to its height, along the line of sight, so later turns stay natural
    const C = this.C, O = this.O; C.lookAt(O.target); const d = O.target.clone().sub(C.position), h = this.h0; if (h != null && d.y < -.02 * d.length()) { const t = (h - C.position.y) / d.y; if (t > .05 && t * d.length() < O.maxDistance * 1.3) O.target.copy(C.position).addScaledVector(d, t) } C.updateMatrixWorld(); this.casa.misc = 1; this.casa.atins = performance.now()
  }
  #arata(P, sigur) { this.P = P; this.semn.hidden = !P; this.semn.classList.toggle('fix', !!sigur); this.plaseaza() }
  plaseaza() { if (this.semn.hidden || !this.P) return; const v = this.P.clone().project(this.C); this.semn.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px)` }
  #jos(e) {
    if (this.casa.peste) return;
    if (this.mod === 'casa' || this.casa.peste || e.pointerType === 'mouse' && e.button) return; this.pt.set(e.pointerId, [e.clientX, e.clientY]); this.v = null; this.h0 = this.O.target.y; this.misc = false;
    if (this.pt.size === 1) { this.a = [e.clientX, e.clientY]; this.P = this.#pivot(...this.a) } else if (this.pt.size === 2) { this.#doua0(); this.semn.hidden = true }
  }
  #doua0() { const [a, b] = [...this.pt.values()]; this.d0 = { a: [...a], b: [...b], m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l: Math.hypot(a[0] - b[0], a[1] - b[1]), u: Math.atan2(b[1] - a[1], b[0] - a[0]) }; this.s0 = { ...this.d0, inc: null } }
  #misca(e) {
    const q = this.pt.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; const O = this.O, rot = O.enableRotate, now = performance.now();
    if (this.pt.size === 1) {
      if (!this.misc) { if (Math.hypot(e.clientX - this.a[0], e.clientY - this.a[1]) < 6) return; this.misc = true; if (this.mod === 'doua' && rot) this.#arata(this.P, this.piv === 'punct') }
      if (this.mod === 'doua' && rot) { const k = 2 * Math.PI / innerHeight; this.roteste(this.P, -dx * k, -dy * k); this.v = { t: now, a: -dx * k, b: -dy * k, P: this.P } } else this.#muta(e.clientX - dx, e.clientY - dy, e.clientX, e.clientY); this.plaseaza(); return
    }
    if (this.pt.size !== 2) return; this.misc = true; const [a, b] = [...this.pt.values()], o = this.d0, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]), u = Math.atan2(b[1] - a[1], b[0] - a[0]), P = this.sol(...m) || this.O.target.clone(), s = this.s0;
    let du = u - o.u; if (du > Math.PI) du -= 2 * Math.PI; if (du < -Math.PI) du += 2 * Math.PI; let tot = u - s.u; if (tot > Math.PI) tot -= 2 * Math.PI; if (tot < -Math.PI) tot += 2 * Math.PI;
    if (!s.inc) { // the first few pixels tell a tilt (both fingers go the same way, up or down) from the rest
      const ya = a[1] - s.a[1], yb = b[1] - s.b[1], xa = a[0] - s.a[0], xb = b[0] - s.b[0]; if (Math.max(Math.hypot(xa, ya), Math.hypot(xb, yb)) < 9) return; s.inc = this.mod === 'harta' && rot && ya * yb > 0 && Math.min(Math.abs(ya), Math.abs(yb)) > 5 && Math.abs(ya) > 1.6 * Math.abs(xa) && Math.abs(yb) > 1.6 * Math.abs(xb) && Math.abs(l / s.l - 1) < .12 ? 'inclina' : 'liber'; this.d0 = { a: [...a], b: [...b], m, l, u }; return }
    if (s.inc === 'inclina') this.roteste(this.O.target.clone(), 0, -(m[1] - o.m[1]) * 1.6 * Math.PI / innerHeight);
    else { if (Math.abs(tot) > .1 || s.rot) { if (!s.rot) { s.rot = 1; du = 0 } if (rot) this.roteste(P, du, 0) } if (l > 20 && o.l > 20) this.apropie(this.sol(...m) || P, o.l / l); this.#muta(...o.m, ...m) }
    this.d0 = { a: [...a], b: [...b], m, l, u }
  }
  #muta(x0, y0, x1, y1) { const A = this.sol(x0, y0), B = this.sol(x1, y1); if (!A || !B) return; const d = A.sub(B); if (d.length() > 6) d.setLength(6); const L = this.casa.limite(8), t = this.O.target; d.x = T.MathUtils.clamp(t.x + d.x, L[0], L[2]) - t.x; d.z = T.MathUtils.clamp(t.z + d.z, L[1], L[3]) - t.z; t.add(d); this.C.position.add(d); this.#gata() }
  #sus(e) { if (!this.pt.delete(e.pointerId)) return; if (!this.pt.size) { if (this.v && performance.now() - this.v.t > 60) this.v = null; clearTimeout(this.ts); this.ts = setTimeout(() => { this.semn.hidden = true }, 700) } else if (this.pt.size === 2) this.#doua0(); else if (this.pt.size === 1) { this.v = null; this.a = [...[...this.pt.values()][0]]; this.P = this.#pivot(...this.a); this.misc = false } }
  pas() { const v = this.v; if (v && !this.pt.size) { v.a *= .88; v.b *= .88; if (Math.abs(v.a) + Math.abs(v.b) < 2e-4) this.v = null; else this.roteste(v.P, v.a, v.b) } this.plaseaza() }
}
