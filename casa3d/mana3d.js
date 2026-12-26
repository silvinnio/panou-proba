// Editing in the 3D view: the same piece and the same handles as on the plan, drawn over the picture as SVG, so the picture itself is not redrawn for them.
// The editor keeps the data (`ed`); this file only turns finger movements into metres along an axis of the piece.
import * as T from 'three';
const nr = v => v.toLocaleString('ro', { maximumFractionDigits: 2 }), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), V = (x, y, z) => new T.Vector3(x, y, z);
const PORT = '#ff6a4d', COTA = '#ffb35c', ALB = '#ffffff', VERDE = '#8fe3a8';
export class Mana3d {
  constructor(casa, ed) {
    this.casa = casa; this.ed = ed; this.dr = null; this.ms = null; const s = this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'g3'; document.body.append(s); this.stop = new AbortController(); const S = { signal: this.stop.signal };
    s.addEventListener('pointerdown', e => this.#jos(e), S); s.addEventListener('pointermove', e => this.#misca(e), S); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => this.#sus(), S);
    casa.ed3 = (x, y, b) => this.#atinge(x, y, b); const f = () => { if (this.mort) return; requestAnimationFrame(f); this.#deseneaza() }; f()
  }
  free() { this.mort = true; this.stop.abort(); this.svg.remove(); this.casa.ed3 = null }
  get y0() { return this.casa.G[this.ed.et === 'afara' ? 'afara' : this.ed.et]?.position.y || 0 }
  #ec(v) { const p = v.clone().project(this.casa.C); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z] }
  #raza(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.casa.C); return r }
  // where the line of sight meets the plane at height h
  #plan(x, y, h) { const { origin: o, direction: d } = this.#raza(x, y).ray, t = (h - o.y) / d.y; return t > 0 && t < 200 ? o.clone().addScaledVector(d, t) : null }
  // ---- what can be pulled now: [key, point, axis in the world, icon]
  #manere() {
    const ed = this.ed, b = ed.piesa(), y = this.y0 + .05 + (b ? this.casa.inaltat(ed.et, b.x, b.z) : 0), L = []; if (b && !b.punct && !ed.blocat) {
      const a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [w, h, d] = b.s, P = (l, u, f) => V(b.x + l * c + f * s, y + b.y + u, b.z - l * s + f * c), ax = V(c, 0, -s), az = V(s, 0, c), up = V(0, 1, 0), O = P(0, h / 2, 0);
      return { b, O, cutie: [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(([i, j, k]) => P(i * w / 2, j * h, k * d / 2)), L: [['x-', P(-w / 2, h / 2, 0), ax.clone().negate()], ['x+', P(w / 2, h / 2, 0), ax], ...(b.fix ? [] : [['z-', P(0, h / 2, -d / 2), az.clone().negate()], ['z+', P(0, h / 2, d / 2), az]]), ['h', P(0, h, 0), up], ['rot', P(0, 0, d / 2), az, 46], ['sus', P(0, h, 0), up, 40], ['muta', O, null]] }
    }
    const u = ed.usa(); if (u) { const ax = V(u.ux, 0, u.uz), up = V(0, 1, 0), P = (l, k) => V(u.x + u.ux * l, y + k, u.z + u.uz * l), w = u.w / 2, m = (u.jos + u.sus) / 2; return { b: null, u, O: P(0, m), cutie: [P(-w, u.jos), P(w, u.jos), P(w, u.sus), P(-w, u.sus)], L: [['ux-', P(-w, m), ax.clone().negate()], ['ux+', P(w, m), ax], ['ujos', P(0, u.jos), up.clone().negate()], ['usus', P(0, u.sus), up], ['umuta', P(0, m), ax]] } }
    const l = ed.laturi(); if (l) return { b: null, c: l, O: null, cutie: null, L: l.L.map(q => ['l' + q.i, V((q.A[0] + q.B[0]) / 2, y + .35, (q.A[1] + q.B[1]) / 2), V(q.nx, 0, q.nz)]) }; return null
  }
  #deseneaza() {
    const s = this.svg, ed = this.ed; if (document.hidden) return; const M = this.dr?.M || this.#manere(), y = this.y0 + .06; let h = ''; s.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
    const lin = (A, B, col, w = 1.6, dash = '') => { const a = this.#ec(A), b = this.#ec(B); if (a[2] > 1 || b[2] > 1) return ''; return `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dash && `stroke-dasharray="${dash}"`}/>` };
    const txt = (P, t, col, dy = 0) => { const a = this.#ec(P); return a[2] > 1 ? '' : `<text x="${a[0].toFixed(1)}" y="${(a[1] + dy).toFixed(1)}" fill="${col}">${esc(t)}</text>` }, cota = (A, B, col, t) => { const L = A.distanceTo(B); return L < .02 ? '' : lin(A, B, col, 1.8) + txt(A.clone().lerp(B, .5), t || nr(L) + ' m', col, 4) };
    for (const q of ed.cote3()) h += cota(V(q[0], y + (q[4] || 0), q[1]), V(q[2], y + (q[5] || 0), q[3]), VERDE); if (this.ms) h += `<circle cx="${this.#ec(this.ms)[0]}" cy="${this.#ec(this.ms)[1]}" r="6" fill="${PORT}" stroke="#fff" stroke-width="2"/>`;
    for (const p of ed.fantoma()) h += p.map((q, i) => lin(V(q[0], y, q[1]), V(...[p[(i + 1) % p.length]].flatMap(r => [r[0], y, r[1]])), '#7db4ff', 1.4, '5 4')).join('');
    for (const q of ed.ales()) { if (q.p) { h += q.p.map((a, i) => lin(V(a[0], y, a[1]), V(q.p[(i + 1) % q.p.length][0], y, q.p[(i + 1) % q.p.length][1]), COTA, 2.6)).join(''); continue } const b = q.b, a = b.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(([i, j, k]) => { const l = i * (b.s[0] / 2 + .03), f = k * (b.s[2] / 2 + .03); return V(b.x + l * c + f * s, y + b.y + j * b.s[1], b.z - l * s + f * c) }); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) h += lin(k[i], k[j], COTA, 2) }
    if (M) {
      const C = M.cutie; if (C) for (const [i, j] of C.length === 8 ? [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] : [[0, 1], [1, 2], [2, 3], [3, 0]]) h += lin(C[i], C[j], PORT, 1.3, '4 3');
      const b = M.b; if (b) { const D = ed.distante(); if (D) { const [x, z, hw, hd, r] = D, k = y; for (const [a, c, d] of [[-1, 0, r[0]], [1, 0, r[1]], [0, -1, r[2]], [0, 1, r[3]]]) if (d > .02) h += cota(V(x + a * hw, k, z + c * hd), V(x + a * (hw + d), k, z + c * (hd + d)), COTA, nr(d)) } if (b.y > .05) h += cota(V(b.x, y, b.z), V(b.x, y + b.y, b.z), COTA, nr(b.y)); h += txt(C[6].clone().lerp(C[7], .5), nr(b.s[0]), ALB, -7) + txt(C[5].clone().lerp(C[6], .5), nr(b.s[2]), ALB, -7) + txt(C[2].clone().lerp(C[6], .5), nr(b.s[1]), ALB) }
      if (M.u) { const u = M.u; h += txt(C[2].clone().lerp(C[3], .5), nr(u.w), ALB, -16) + txt(C[1].clone().lerp(C[2], .5), nr(u.sus - u.jos), ALB); if (u.jos > .03) h += cota(V(u.x, y, u.z), V(u.x, y + u.jos, u.z), COTA, nr(u.jos)) }
      if (M.c) for (const q of M.c.L) h += lin(V(q.A[0], y, q.A[1]), V(q.B[0], y, q.B[1]), PORT, 2.5) + txt(V((q.A[0] + q.B[0]) / 2, y, (q.A[1] + q.B[1]) / 2), nr(q.L) + ' m', ALB, 20);
      const o = M.O && this.#ec(M.O); this.poz = {}; for (const [k, P, ax, afara] of M.L) {
        let [x, z, ad] = this.#ec(P); if (ad > 1) continue; if (ax && o && k !== 'umuta') { const q = this.#ec(P.clone().addScaledVector(ax, .1)); let dx = q[0] - x, dz = q[1] - z, l = Math.hypot(dx, dz); if (l < .8 && !afara) continue; /* the axis points at the eye: pulling it would mean nothing */ if (l < .8) { dx = 0; dz = 1; l = 1 } dx /= l; dz /= l; if (afara) { x += dx * afara; z += dz * afara } else { const r = (x - o[0]) * dx + (z - o[1]) * dz; if (r < 30) { x += dx * (30 - r); z += dz * (30 - r) } } }
        if (k === 'sus' && this.poz.h) { const q = this.poz.h; x = q[0]; z = Math.min(z, q[1] - 27) }
        this.poz[k] = [x, z]; const on = this.dr?.k === k, g = k === 'muta' || k === 'umuta' ? `<circle r="13" fill="#1b181dcc" stroke="${ALB}" stroke-width="2"/><path d="${k === 'muta' ? 'M0-8V8M-8 0H8M-3-5L0-8 3-5M-3 5L0 8 3 5M-5-3L-8 0-5 3M5-3L8 0 5 3' : 'M-8 0H8M-5-3L-8 0-5 3M5-3L8 0 5 3'}" stroke="#fff" stroke-width="1.7" fill="none"/>` : k === 'rot' ? `<circle r="12" fill="#1b181dcc" stroke="${PORT}" stroke-width="2"/><path d="M-5 2A5.5 5.5 0 1 1 3 4.5M3.5 8.5V4H8" stroke="#ffe2b0" stroke-width="1.8" fill="none"/>` : k === 'sus' ? `<circle r="12" fill="#1b181dcc" stroke="#7db4ff" stroke-width="2"/><path d="M0-7V7M-3-4L0-7 3-4M-3 4L0 7 3 4" stroke="#cfe2ff" stroke-width="1.8" fill="none"/>` : `<circle r="${on ? 10 : 8}" fill="${/^(h|usus|ujos)$/.test(k) ? '#7db4ff' : PORT}" stroke="#fff" stroke-width="2.2"/>`; h += `<g data-k="${k}" transform="translate(${x.toFixed(1)} ${z.toFixed(1)})"><circle r="21" fill="transparent"/>${g}</g>` }
    }
    if (h !== this.h) { this.h = h; s.innerHTML = h }
  }
  #jos(e) {
    const g = e.target.closest('[data-k]'); if (!g || this.dr) return; e.preventDefault(); e.stopPropagation(); this.svg.setPointerCapture(e.pointerId); const M = this.#manere(), k = Object.entries(this.poz).map(([k, p]) => [Math.hypot(p[0] - e.clientX, p[1] - e.clientY), k]).sort((a, b) => a[0] - b[0])[0]?.[1], L = M?.L.find(q => q[0] === k); if (!L) return; const ed = this.ed; ed.incepe();
    const d = this.dr = { k, s: [e.clientX, e.clientY], b: M.b, u: M.u, D: ed.distante()?.[4], mv: 0 }; if (L[2]) { const a = this.#ec(L[1]), q = this.#ec(L[1].clone().addScaledVector(L[2], .2)); d.a = [(q[0] - a[0]) / .2, (q[1] - a[1]) / .2] } if (k === 'muta') d.p = this.#plan(...d.s, L[1].y); if (k === 'rot' || k === 'muta') d.h = L[1].y; if (k[0] === 'l') d.l = ed.apucaLatura(+k.slice(1)); this.casa.O.enabled = false
  }
  #misca(e) {
    const d = this.dr; if (!d) return; const dx = e.clientX - d.s[0], dy = e.clientY - d.s[1], ed = this.ed, k = d.k; if (!d.mv && Math.hypot(dx, dy) < 4) return; d.mv = 1; const m = d.a ? (dx * d.a[0] + dy * d.a[1]) / Math.max(80, d.a[0] ** 2 + d.a[1] ** 2) : 0, liber = ed.magnet !== e.shiftKey, px = d.a ? 1 / Math.max(9, Math.hypot(...d.a)) : .01, sn = v => liber ? Math.round(v * 20) / 20 : +v.toFixed(3);
    if (k === 'muta') { const q = this.#plan(e.clientX, e.clientY, d.h); if (q && d.p) ed.muta(d.b, d.b.x + q.x - d.p.x, d.b.z + q.z - d.p.z, liber) }
    else if (k === 'rot') { const q = this.#plan(e.clientX, e.clientY, d.h); if (q) { let g = Math.atan2(q.x - d.b.x, q.z - d.b.z) * 180 / Math.PI; const t = Math.round(g / 15) * 15; g = liber && Math.abs(g - t) < 6 ? t : Math.round(g); ed.pune({ rot: (g + 540) % 360 - 180 }) } }
    else if (k === 'sus') ed.pune({ y: Math.max(0, Math.min(6, sn(d.b.y + m))) }); else if (k === 'h') ed.pune({ s: [d.b.s[0], Math.max(.02, Math.min(6, sn(d.b.s[1] + m))), d.b.s[2]] });
    else if (/^[xz][-+]$/.test(k)) { const i = k[1] === '-' ? -1 : 1; ed.pune(ed.intinde(d.b, d.D, k[0] === 'x' ? i : 0, k[0] === 'z' ? i : 0, k[0] === 'x' ? m * i : 0, k[0] === 'z' ? m * i : 0, liber, px)) }
    else if (k[0] === 'u') ed.puneUsa(d.u, k, m, liber); else if (d.l) ed.trageLatura(d.l, m);
    if (d.b) this.#arata(d.b)
  }
  // while the finger moves, the piece already in the scene is moved and stretched; it is built again, properly, when the finger lifts
  #arata(b0) { const b = this.ed.piesa(), c = this.casa, ni = c.inaltat(this.ed.et, b.x, b.z), k = b.s.map((v, i) => v / b0.s[i]), r = b.rot * Math.PI / 180; if (b.t === 'm') { for (const p of c.mob) if (p.userData.mid === b.id) { const o = p.userData.og ??= Math.sign(p.scale.x) || 1; p.position.set(b.x, .05 + b.y + ni, b.z); p.rotation.y = r; p.scale.set(o * k[0], k[1], k[2]) } } else { const o = c.mk.get(b.id); if (o) { o.g.position.x = b.x; o.g.position.z = b.z; o.p.position.y = b.y + .05 + ni; o.p.rotation.y = r; o.p.scale.set(...k) } } c.need('editare') }
  #sus() { const d = this.dr; if (!d) return; this.dr = null; this.casa.O.enabled = true; this.ed.gata(!!d.mv) }
  // a tap chooses what is under it: a piece, a device, a door or window, and in the rooms screen the floor
  #atinge(x, y, b = 0) {
    if (b === 2) { this.ms = null; if (this.ed.mode === 'sel') this.ed.alege(null); return } // right click: drop the first point, the next tap starts a new measure
    const c = this.casa, ed = this.ed, vede = o => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true }, L = []; if (ed.mode === 'masor') return b ? null : this.#masoara(x, y); if (ed.unealta()) { const q = this.#plan(x, y, this.y0 + .05); return q && ed.atinge(q.x, q.z) } const Pz = this.#plan(x, y, this.y0 + .05), sf = [Pz?.x || 0, Pz?.z || 0], MOD = ['sel', 'fin'].includes(ed.mode);
    let best = null; if (ed.mode === 'disp' || MOD && ed.poate('d')) for (const [k, o] of c.mk) { if (!vede(o.k)) continue; const p = this.#ec(o.k.getWorldPosition(V(0, 0, 0))), d = Math.hypot(p[0] - x, p[1] - y); if (d < 26 && (!best || d < best[0])) best = [d, k] } if (best) return ed.alege('d', best[1], sf);
    if (ed.poate('m')) for (const p of c.mob) if (p.userData.mid && vede(p)) L.push(p); if (ed.poate('d')) for (const o of c.mk.values()) if (vede(o.p)) L.push(o.p); if (ed.poate('u')) for (const u of c.usi) if (u.e === ed.et && vede(u.P) && !(u.q.o < .3 && ed.mode !== 'usi')) L.push(u.P); for (const o of c.pick) if (o.userData.room && !o.isSprite && vede(o)) L.push(o);
    const chei = new Map([...c.mk].map(([k, o]) => [o.p, k])), us = new Map(c.usi.map(u => [u.P, u.o.id])); // a wall has no name in the scene: the place touched on it finds it on the plan. One faded by the camera lets the tap through.
    const zd = MOD || ed.mode === 'pereti' ? this.#raza(x, y).intersectObject(c.G[ed.et] || c.root, true).find(h => h.object.isMesh && vede(h.object) && h.point.y - this.y0 > .12 && h.object.layers.mask & 1 && (Array.isArray(h.object.material) ? h.object.material[0] : h.object.material).opacity > .5 && c.WE[ed.et]?.some(w => Math.abs(h.point.x * w.nx + h.point.z * w.nz - w.off) < .24)) : null;
    const H = this.#raza(x, y).intersectObjects(L, true); if (zd && !(H[0]?.distance < zd.distance + .02)) { const k = ed.zidLa(zd.point.x, zd.point.z); if (k) { const n = this.C0(zd); return ed.alege('p', k, [zd.point.x + n[0] * .1, zd.point.z + n[1] * .1]) } }
    for (const h of H) { for (let o = h.object; o; o = o.parent) { if (o.userData.mid) return ed.alege('m', o.userData.mid, sf); if (chei.has(o)) return ed.alege('d', chei.get(o), sf); if (us.has(o)) return ed.alege('u', us.get(o), sf); if (o.userData.room) return ed.alege('c', o.userData.room, sf) } } ed.alege(null)
  }
  C0(h) { const d = this.casa.C.position, x = d.x - h.point.x, z = d.z - h.point.z, l = Math.hypot(x, z) || 1; return [x / l, z / l] } // towards the eye: tells which face of a wall was touched
  #masoara(x, y) { // the real point touched: floor, wall, top of a table
    const c = this.casa, vede = o => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true }, g = c.G[this.ed.et]; if (!g) return; const h = this.#raza(x, y).intersectObject(g, true).find(h => h.object.isMesh && !h.object.userData.usa && vede(h.object) && (h.object.material.opacity ?? 1) > .5 && h.object.layers.mask & 1); if (!h) return; const P = h.point.clone(), q = P.y - this.y0 < .12 ? this.ed.prinde2(P.x, P.z) : null; if (q) { P.x = q[0]; P.z = q[1]; P.y = this.y0 + .05 }
    if (!this.ms) { this.ms = P; return } const a = this.ms, f = v => +v.toFixed(3), k = v => Math.max(0, f(v - this.y0 - .05)); this.ms = null; if (a.distanceTo(P) > .03) this.ed.cotaNoua([f(a.x), f(a.z), f(P.x), f(P.z), k(a.y), k(P.y)])
  }
}
