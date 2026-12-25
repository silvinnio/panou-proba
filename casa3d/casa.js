// 3D view. Draws a plan and device markers; knows nothing about Homey. Renders only when something changed.
import * as T from 'three'; import { OrbitControls } from './OrbitControls.js'; import { walls, wallOpacity } from './reguli.js';
const IC = { lumina: 'M32 12a14 14 0 0 1 8 25v7H24v-7a14 14 0 0 1 8-25M25 50h14', rulou: 'M14 14h36M16 22h32M16 30h32M16 38h32M32 38v12', prezenta: 'M32 12a7 7 0 1 1 0 14a7 7 0 1 1 0-14M18 50c0-22 28-22 28 0', contact: 'M18 12h28v40H18zM38 32h1', fum: 'M20 48c-8-14 10-14 2-30M34 48c-8-14 10-14 2-30M48 48c-8-14 10-14 2-30', apa: 'M32 10c8 12 14 18 14 26a14 14 0 0 1-28 0c0-8 6-14 14-26', priza: 'M32 12v18M20 20a17 17 0 1 0 24 0', yala: 'M18 30h28v20H18zM24 30v-7a8 8 0 0 1 16 0v7', poarta: 'M10 26l22-14 22 14v26H10zM18 34h28M18 42h28', masina: 'M10 38l6-14h32l6 14v10H10zM18 48v5M46 48v5', camera: 'M10 22h28v20H10zM38 30l14-8v20l-14-8', termostat: 'M32 10a6 6 0 0 1 6 6v18a10 10 0 1 1-12 0V16a6 6 0 0 1 6-6', climat: 'M32 10a6 6 0 0 1 6 6v18a10 10 0 1 1-12 0V16a6 6 0 0 1 6-6' };
const FLOOR = '#a59a92', LAWN = '#3b4a3a', DECK = '#8c7d72', ALARM = '#ff6a4d';
export class Casa {
  constructor({ onRoom, onDevice }) {
    this.cb = { onRoom, onDevice };
    const R = this.R = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); document.body.prepend(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
    this.S = new T.Scene(); this.S.background = new T.Color('#1b181d'); this.C = new T.PerspectiveCamera(40, 1, .1, 300);
    this.O = new OrbitControls(this.C, R.domElement); Object.assign(this.O, { enableDamping: true, dampingFactor: .12, maxPolarAngle: 1.5, minDistance: 3, maxDistance: 80 });
    this.O.addEventListener('change', () => this.need());
    this.S.add(new T.HemisphereLight('#fff4ea', '#3a3040', 1.5)); const sun = new T.DirectionalLight('#ffe9d2', 1.3); sun.position.set(-8, 16, -6); this.S.add(sun);
    this.box = new T.BoxGeometry(1, 1, 1); this.mats = {}; this.dirty = 2; this.et = 'tot'; this.sus = false;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.45, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); this.glow = new T.CanvasTexture(c);
    this.#input(); addEventListener('resize', () => { this.#size(); this.fly(this.sel) }); this.#size(); this.#tick();
  }
  need() { this.dirty = 2 }
  #fade() { const v = this.C.position.clone().sub(this.O.target).normalize(), h = Math.hypot(v.x, v.z) || 1; for (const w of this.W) { const o = wallOpacity(w, v.x / h, v.z / h, Math.max(0, v.y)); w.m.material.opacity = o; w.m.material.depthWrite = o > .95 } }
  #size() { this.R.setSize(innerWidth, innerHeight); this.C.aspect = innerWidth / innerHeight; this.C.updateProjectionMatrix(); this.need() }
  #text(t, s = 44) { const c = document.createElement('canvas'), g = c.getContext('2d'), f = `600 ${s}px system-ui,sans-serif`; g.font = f; c.width = Math.ceil(g.measureText(t).width) + 24; c.height = s + 20; g.font = f; g.fillStyle = '#f3eee8'; g.shadowColor = '#1b181d'; g.shadowBlur = 8; g.textBaseline = 'middle'; g.fillText(t, 12, c.height / 2); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return [x, c.width / c.height] }
  #icon(k, bg, fg) { return this.mats[k + bg] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.translate(20, 20); g.scale(.875, .875); g.strokeStyle = fg; g.lineWidth = 4.5; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(IC[k])); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map: x, depthTest: false, transparent: true }) })() }
  setPlan(plan) {
    if (this.root) { this.S.remove(this.root); this.root.traverse(o => { if (o.isSprite || o.isMesh) { if (o.geometry !== this.box) o.geometry?.dispose(); if (!Object.values(this.mats).includes(o.material)) { if (o.material.map !== this.glow) o.material.map?.dispose(); o.material.dispose() } } }) }
    this.plan = plan; this.root = new T.Group(); this.S.add(this.root); this.G = {}; this.cam = {}; this.pick = []; this.mk = new Map(); this.W = [];
    for (const e of [...plan.etaje, { id: 'afara', y: -.12, h: 0, camere: plan.exterior || [] }]) {
      const g = this.G[e.id] = new T.Group(); g.userData = { ...e, ty: null }; g.position.y = e.y; this.root.add(g); 
      for (const c of e.camere) {
        const [x, z, w, d] = c.r, out = !e.h, lawn = out && w * d > 100, o = this.cam[c.id] = { ...c, e: e.id, out, lawn, base: lawn ? LAWN : out ? DECK : FLOOR };
        o.f = new T.Mesh(this.box, new T.MeshLambertMaterial({ color: o.base })); o.f.scale.set(w - .04, .1, d - .04); o.f.position.set(x + w / 2, out && !lawn ? .06 : 0, z + d / 2); o.f.userData.room = c.id; g.add(o.f); this.pick.push(o.f);
        if (!out) {
          o.g = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: this.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); o.g.rotation.x = -Math.PI / 2; o.g.position.set(x + w / 2, .07, z + d / 2); g.add(o.g);
          o.v = new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true })); o.v.position.set(x + w / 2, .5, z + d * .42); o.v.renderOrder = 4; o.v.visible = false; g.add(o.v)
        }
        if (!lawn) { const [m, r] = this.#text(c.nume), s = o.l = new T.Sprite(new T.SpriteMaterial({ map: m, depthTest: false, transparent: true })); s.scale.set(.42 * r, .42, 1); s.position.set(x + w / 2, .25, z + d * .8); s.renderOrder = 3; g.add(s) }
      }
      if (e.h) for (const q of walls(e.camere)) { // one mesh per wall, so each can fade by itself
        const L = q.b - q.a + .12, m = new T.Mesh(this.box, new T.MeshLambertMaterial({ color: '#efe6dc', transparent: true })); q.ax === 'x' ? (m.scale.set(L, e.h, .12), m.position.set((q.a + q.b) / 2, e.h / 2, q.at)) : (m.scale.set(.12, e.h, L), m.position.set(q.at, e.h / 2, (q.a + q.b) / 2)); m.renderOrder = 1; g.add(m); this.W.push({ ...q, m })
      }
    }
    if (!this.G[this.et]) this.et = 'tot'; this.need()
  }
  // items: [{id, kind, room, poz?}] ; fixed spots: lights in the middle, the rest along the edges
  place(items) {
    for (const s of this.mk.values()) s.parent.remove(s); this.mk.clear(); this.pick = this.pick.filter(o => o.userData.room);
    const by = {}; items.forEach(i => (by[i.room] ??= []).push(i));
    for (const [rid, L] of Object.entries(by)) {
      const c = this.cam[rid]; if (!c) continue; const [x, z, w, d] = c.r, li = L.filter(i => i.kind === 'lumina'), re = L.filter(i => i.kind !== 'lumina');
      const put = (i, fx, fz) => { const [a, b] = i.poz || [fx, fz], s = new T.Sprite(this.#icon(i.kind, '#3a343d', '#b5abb0')); s.position.set(x + w * a, i.kind === 'lumina' ? 2 : 1.2, z + d * b); s.scale.setScalar(.62); s.renderOrder = 5; s.userData = { dev: i.id, kind: i.kind }; this.G[c.e].add(s); this.mk.set(i.id, s); this.pick.push(s) };
      li.forEach((i, k) => put(i, (k % 4 + 1) / (Math.min(4, li.length - (k >> 2) * 4) + 1), li.length > 4 ? .3 + .25 * (k >> 2) : .4));
      re.forEach((i, k) => { const n = Math.ceil(re.length / 2), top = k < n; put(i, ((top ? k : k - n) + 1) / ((top ? n : re.length - n) + 1), top ? .1 : .94) })
    }
    this.need()
  }
  // look: Map id -> {on, alarm, show, dim} ; rooms: id -> {glow:[r,g,b]|null, strength, color, value, alarm}
  paint(look, rooms, climat) {
    const all = this.et === 'tot', g0 = this.plan.parter || this.plan.etaje[0].id, i0 = this.plan.etaje.findIndex(e => e.id === g0);
    this.plan.etaje.forEach((e, i) => { const g = this.G[e.id]; g.visible = all || this.et === e.id; g.userData.ty = all ? e.y + (i - i0) * 1.5 : 0 }); this.G.afara.visible = all || this.et === g0;
    for (const [id, c] of Object.entries(this.cam)) {
      const r = rooms[id] || {}; c.f.material.color.set(r.alarm ? ALARM : climat && !c.out ? r.color : c.base);
      if (c.g) { c.g.material.opacity = !climat && r.glow ? r.strength : 0; if (r.glow) c.g.material.color.setRGB(...r.glow) }
      if (c.v) { const t = r.value || 'fără senzor', k = r.value ? 1 : .6; c.v.visible = climat; if (climat && c.vt !== t) { c.vt = t; c.v.material.map?.dispose(); const [m, q] = this.#text(t, 56); c.v.material.map = m; c.v.material.needsUpdate = true; c.v.scale.set(.62 * q * k, .62 * k, 1) } }
      if (c.l) c.l.visible = !all
    }
    for (const [id, s] of this.mk) { const l = look.get(id) || {}; s.visible = !!(l.alarm || l.show && (!all || l.on)); s.material = l.alarm ? this.#icon(s.userData.kind, ALARM, '#1b181d') : l.off ? this.#icon(s.userData.kind, '#241f26', '#6d666c') : l.on ? this.#icon(s.userData.kind, s.userData.kind === 'lumina' ? '#ffe2b0' : '#f3eee8', '#1b181d') : this.#icon(s.userData.kind, '#3a343d', '#b5abb0'); s.scale.setScalar(l.alarm ? 1 : .62) }
    this.need()
  }
  #bounds(cs) { const b = [1e9, 1e9, -1e9, -1e9]; cs.forEach(({ r: [x, z, w, d] }) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x + w); b[3] = Math.max(b[3], z + d) }); return b }
  fly(roomId, now) {
    if (!this.plan) return; this.sel = roomId; const p = innerWidth < innerHeight, all = this.et === 'tot'; let t, r;
    if (roomId && this.cam[roomId]) { const c = this.cam[roomId], [x, z, w, d] = c.r; t = new T.Vector3(x + w / 2, this.G[c.e].userData.ty || 0, z + d / 2); r = Math.max(w, d, 3.5) * (p ? 5.2 : 3.2) }
    else { const cs = all ? this.plan.etaje.flatMap(e => e.camere) : this.plan.etaje.find(e => e.id === this.et).camere, b = this.#bounds(cs), sz = Math.hypot(b[2] - b[0], b[3] - b[1]), n = this.plan.etaje.length; t = new T.Vector3((b[0] + b[2]) / 2, all ? 2.2 : 0, (b[1] + b[3]) / 2); r = Math.max(8, all ? sz * 1.6 + n * 2 : sz * 1.45) * (p ? 1.75 : 1) }
    const v = this.sus ? new T.Vector3(0, 1, .001) : all ? new T.Vector3(-.62, .5, -.75) : new T.Vector3(-.45, .85, .75);
    p ? this.C.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (roomId ? .2 : .05), innerWidth, innerHeight) : this.C.clearViewOffset();
    this.an = { a: this.C.position.clone(), b: t.clone().add(v.normalize().multiplyScalar(r)), c: this.O.target.clone(), d: t, k: now || matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0 }; this.need()
  }
  #input() {
    const ray = new T.Raycaster(), cv = this.R.domElement; let dn, n = 0;
    cv.addEventListener('pointerdown', e => { n++; dn = n === 1 ? [e.clientX, e.clientY, performance.now()] : null; this.an = null });
    addEventListener('pointercancel', () => { n = 0; dn = null });
    addEventListener('pointerup', e => { n = Math.max(0, n - 1); const s = dn; if (!n) dn = null; if (e.target !== cv || !s || Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 8) return;
      ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.C); const h = ray.intersectObjects(this.pick.filter(o => o.visible && o.parent.visible), false), d = h.find(x => x.object.userData.dev);
      if (d) return this.cb.onDevice(d.object.userData.dev, performance.now() - s[2] > 450); const f = h[0]; if (f) this.cb.onRoom(f.object.userData.room) })
    cv.addEventListener('contextmenu', e => e.preventDefault())
  }
  // screen position of a marker (tests)
  where(id) { const s = this.mk.get(id), v = s.getWorldPosition(new T.Vector3()).project(this.C); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] }
  #tick() {
    const f = () => {
      requestAnimationFrame(f); if (document.hidden || !this.plan) return; this.O.update();
      const a = this.an; if (a) { a.k = Math.min(1, a.k + .04); const q = 1 - (1 - a.k) ** 3; this.C.position.lerpVectors(a.a, a.b, q); this.O.target.lerpVectors(a.c, a.d, q); if (a.k === 1) this.an = null; this.need() }
      for (const g of Object.values(this.G)) { const ty = g.userData.ty; if (ty != null && Math.abs(g.position.y - ty) > .005) { g.position.y += (ty - g.position.y) * .18; this.need() } }
      if (this.run) this.need(); if (this.dirty > 0) { this.dirty--; this.#fade(); this.R.render(this.S, this.C); this.cadre = (this.cadre || 0) + 1 }
    }; f()
  }
  measure() { return new Promise(ok => { this.run = 1; this.O.autoRotate = true; this.O.autoRotateSpeed = 6; const t0 = performance.now(); let n = 0, w = 0, l = t0; const f = t => { n++; w = Math.max(w, t - l); l = t; if (t - t0 < 5000) return requestAnimationFrame(f); this.run = 0; this.O.autoRotate = false; ok([Math.round(n / (t - t0) * 1000), Math.round(w)]) }; requestAnimationFrame(f) }) }
}
