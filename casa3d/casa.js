// 3D view. Draws a plan, its furniture and the devices; knows nothing about Homey. Renders only when something changed.
import * as T from 'three'; import { OrbitControls } from './OrbitControls.js'; import { walls, wallOpacity, poly, middle, at, nearWall, pieces } from './geom.js'; import { TIP } from './modele.js'; import { piesa, free } from './piese.js'; import { stare, mat, matPodea, Cadru, soare, U, NL } from './real.js';
const IC = { tehnic: 'M32 14a18 18 0 1 0 .1 0M32 24v8l7 5M14 32h-6M56 32h-6', presiune: 'M32 12a20 20 0 1 0 .1 0M32 32l9-9M18 32h3M43 32h3M32 18v3', avarie: 'M32 10L56 50H8zM32 26v11M32 43v1',  lumina: 'M32 12a14 14 0 0 1 8 25v7H24v-7a14 14 0 0 1 8-25M25 50h14', rulou: 'M14 14h36M16 22h32M16 30h32M16 38h32M32 38v12', prezenta: 'M32 12a7 7 0 1 1 0 14a7 7 0 1 1 0-14M18 50c0-22 28-22 28 0', contact: 'M18 12h28v40H18zM38 32h1', fum: 'M20 48c-8-14 10-14 2-30M34 48c-8-14 10-14 2-30M48 48c-8-14 10-14 2-30', apa: 'M32 10c8 12 14 18 14 26a14 14 0 0 1-28 0c0-8 6-14 14-26', priza: 'M32 12v18M20 20a17 17 0 1 0 24 0', yala: 'M18 30h28v20H18zM24 30v-7a8 8 0 0 1 16 0v7', poarta: 'M10 26l22-14 22 14v26H10zM18 34h28M18 42h28', masina: 'M10 38l6-14h32l6 14v10H10zM18 48v5M46 48v5', camera: 'M10 22h28v20H10zM38 30l14-8v20l-14-8', termostat: 'M32 10a6 6 0 0 1 6 6v18a10 10 0 1 1-12 0V16a6 6 0 0 1 6-6', climat: 'M32 10a6 6 0 0 1 6 6v18a10 10 0 1 1-12 0V16a6 6 0 0 1 6-6', tv: 'M10 16h44v28H10zM24 52h16', boxa: 'M18 10h28v44H18zM32 30a7 7 0 1 1 0 14a7 7 0 1 1 0-14M32 18v1' };
const ALARM = '#ff6a4d'; const TEMA = { inchis: { fond: '#1b181d', podea: '#a59a92', iarba: '#3b4a3a', terasa: '#8c7d72', perete: '#efe6dc', cer: ['#fff4ea', '#3a3040', 1.5, 1.3], text: ['#f3eee8', '#1b181d'], luminare: 1 }, deschis: { fond: '#e9e4de', podea: '#d6c8b8', iarba: '#a9bd98', terasa: '#c3b09e', perete: '#ffffff', cer: ['#ffffff', '#b9ada6', 2.1, 1.7], text: ['#2a252c', '#f6f2ed'], luminare: .8 } };
const rad = g => (g || 0) * Math.PI / 180;
export class Casa {
  constructor({ onRoom, onDevice, real, lumina, onPierdut }) {
    this.real = stare.real = !!real; this.lumina = lumina || 'ora'; stare.ready = () => this.need();
    this.cb = { onRoom, onDevice }; this.opt = { mobila: true, nume: false, valori: true }; this.tema = 'inchis';
    const R = this.R = new T.WebGLRenderer({ antialias: !real, powerPreference: real ? 'high-performance' : 'low-power' }); R.setPixelRatio(Math.min(devicePixelRatio, real && innerWidth < 1000 ? 1.75 : 2)); R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!this.mort) onPierdut?.() }); document.body.prepend(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
    this.S = new T.Scene(); this.S.background = new T.Color(); this.C = new T.PerspectiveCamera(40, 1, .1, 300);
    this.O = new OrbitControls(this.C, R.domElement); Object.assign(this.O, { enableDamping: true, dampingFactor: .12, maxPolarAngle: 1.5, minDistance: 2, maxDistance: 80 }); this.O.addEventListener('change', () => this.need());
    this.hemi = new T.HemisphereLight(); this.sun = new T.DirectionalLight('#ffe9d2', 1.3); this.sun.position.set(-8, 16, -6); this.view = { w: innerWidth, h: innerHeight, x: 0, y: 0 }; if (real) this.cadru = new Cadru(R, this.S); else this.S.add(this.hemi, this.sun);
    this.box = new T.BoxGeometry(1, 1, 1); this.ic = {}; this.dirty = 2; this.et = 'tot'; this.vedere = '3d';
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(.95, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); this.glow = new T.CanvasTexture(c); this.dungi = this.#dungi(); this.inel = this.#inel();
    this.setTema('inchis'); this.#input(); this.rs = () => { this.#size(); this.fly(this.sel) }; addEventListener('resize', this.rs); this.#size(); this.#tick();
  }
  need() { this.dirty = 2 }
  // Switching the graphics builds a new view; this one must let go of everything.
  opreste() { this.mort = true; removeEventListener('resize', this.rs); this.off?.(); if (this.root) this.#clear(this.root); this.cadru?.free(); this.O.dispose(); this.R.dispose(); this.R.forceContextLoss(); this.R.domElement.remove() }
  setLumina(l) { this.lumina = l; this.#zi() }
  #zi() { if (this.cadru) { this.cadru.zi(soare(Date.now(), this.cl ? 'zi' : this.lumina)); this.ziua = Date.now(); this.need() } }
  #sus(o) { if (this.real) { o.layers.set(1); if (o.material) o.material.toneMapped = false } return o } // drawn sharp, on top of the averaged image
  #dungi() { const c = document.createElement('canvas'); c.width = 8; c.height = 32; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 32); l.addColorStop(0, '#4a4642'); l.addColorStop(.12, '#ffffff'); l.addColorStop(.8, '#e6e0d8'); l.addColorStop(1, '#9d958b'); g.fillStyle = l; g.fillRect(0, 0, 8, 32); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t }
  #inel() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64, 64, 57, i * 2.094, i * 2.094 + 1.15); g.stroke() } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t }
  setTema(t) { const m = TEMA[this.tema = t], [a, b, i, s] = m.cer; this.S.background.set(m.fond); this.hemi.color.set(a); this.hemi.groundColor.set(b); this.hemi.intensity = i; this.sun.intensity = s; this.#zi(); if (this.plan) this.setPlan(this.plan) }
  #fade() { const v = this.C.position.clone().sub(this.O.target).normalize(), h = Math.hypot(v.x, v.z) || 1; for (const w of this.W) { const o = wallOpacity(w, v.x / h, v.z / h, Math.max(0, v.y)); w.mat.opacity = this.real && o < .95 ? o * o : o; w.mat.depthWrite = o > .95; for (const m of w.usi || []) { m.opacity = Math.min(m.userData.o, Math.max(this.real ? .09 : .16, o)); m.depthWrite = m.opacity > .95 } } }
  // Icons and names never get smaller than a finger can hit, whatever the distance.
  #sizes() { const k = 2 * Math.tan(this.C.fov * Math.PI / 360) / innerHeight, all = this.et === 'tot', p = new T.Vector3(); for (const o of this.mk.values()) if (o.k.visible) { const d = o.k.getWorldPosition(p).distanceTo(this.C.position) * k; o.k.scale.setScalar(Math.max(o.k.userData.s || .5, d * (all ? 22 : 32))); if (o.in) o.in.scale.setScalar(o.k.scale.x * 1.42); if (o.t?.visible) { const h = Math.max(.24, d * 17), q = o.t.scale.x / o.t.scale.y; o.t.scale.set(h * q, h, 1); o.t.position.y = o.k.position.y - o.k.scale.y * .5 - h * .4 } } for (const c of Object.values(this.cam)) if (c.at?.visible) c.at.scale.setScalar(Math.max(.4, c.at.getWorldPosition(p).distanceTo(this.C.position) * k * 24)); for (const c of Object.values(this.cam)) if (c.l?.visible) { const h = Math.max(.32, c.l.getWorldPosition(p).distanceTo(this.C.position) * k * 21) * (c.l.userData.rand || 1), q = c.l.scale.x / c.l.scale.y; c.l.scale.set(h * q, h, 1) } }
  #size() { this.R.setSize(innerWidth, innerHeight); this.view = { w: innerWidth, h: innerHeight, x: 0, y: this.view?.y || 0 }; this.cadru?.size(innerWidth, innerHeight, this.R.getPixelRatio()); this.C.aspect = innerWidth / innerHeight; this.C.updateProjectionMatrix(); this.need() }
  #text(t, s = 44) { const [fg, bg] = TEMA[this.tema].text, c = document.createElement('canvas'), g = c.getContext('2d'), f = `600 ${s}px system-ui,sans-serif`, L = t.split('\n'); g.font = f; c.width = Math.ceil(Math.max(...L.map(x => g.measureText(x).width))) + 28; c.height = (s + 8) * L.length + 14; g.font = f; g.fillStyle = fg; g.shadowColor = bg; g.shadowBlur = 9; g.textBaseline = 'middle'; g.textAlign = 'center'; for (let k = 0; k < 3; k++) L.forEach((x, i) => g.fillText(x, c.width / 2, 7 + (s + 8) * (i + .5))); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return [x, c.width / c.height] }
  #label(o, t, size) { if (o.userData.t === t + this.tema) return; o.userData.t = t + this.tema; o.material.map?.dispose(); const [m, q] = this.#text(t || ' '); o.userData.rand = t.split('\n').length; size *= o.userData.rand; o.material.map = m; o.material.needsUpdate = true; o.scale.set(size * q, size, 1) }
  #sprite(order) { const s = this.#sus(new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true }))); s.renderOrder = order; return s }
  #icon(k, bg, fg) { return this.ic[k + bg] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.translate(20, 20); g.scale(.875, .875); g.strokeStyle = fg; g.lineWidth = 4.5; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(IC[k])); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map: x, depthTest: false, transparent: true, toneMapped: !this.real }) })() }
  #floor(c, hole = .02) { const p = poly(c), s = new T.Shape(p.map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g }
  #clear(root) { root.traverse(o => { if (o.isSprite) { if (!Object.values(this.ic).includes(o.material)) { o.material.map?.dispose(); o.material.dispose() } } else if (o.userData.own) { o.geometry.dispose(); if (o.material.map !== this.glow) o.material.map?.dispose(); o.material.dispose() } }); this.S.remove(root) }
  setPlan(plan) {
    if (this.root) this.#clear(this.root); const TM = TEMA[this.tema];
    this.plan = plan; this.root = new T.Group(); this.S.add(this.root); this.G = {}; this.cam = {}; this.pick = []; this.mk = new Map(); this.W = []; this.usi = []; this.mob = []; this.ef = new Map();
    for (const e of [...plan.etaje, { id: 'afara', y: -.12, h: 0, camere: plan.exterior || [] }]) {
      const g = this.G[e.id] = new T.Group(); g.userData = { ...e, ty: null }; g.position.y = e.y; this.root.add(g);
      for (const c of e.camere) {
        const [, , w, d] = c.r, out = !e.h, lawn = out && w * d > 100, o = this.cam[c.id] = { ...c, e: e.id, out, lawn, h: c.inalt || e.h, base: c.podea || (lawn ? TM.iarba : out ? TM.terasa : TM.podea) };
        o.f = new T.Mesh(this.#floor(c), this.real ? matPodea(o) : new T.MeshLambertMaterial({ color: o.base })); if (this.real) { o.base = '#' + o.f.material.color.getHexString(); o.f.receiveShadow = true; o.f.castShadow = !out } o.f.userData = { own: 1, room: c.id }; o.f.position.y = out && !lawn ? .1 : .05; g.add(o.f); this.pick.push(o.f); const [mx, mz] = middle(c);
        if (!out) { o.v = this.#sprite(8); o.v.position.set(mx, .5, mz - .35); o.v.visible = false; g.add(o.v) }
        if (!lawn) { // alarm and attention cover, seen through walls and floors
          const f = new T.ShapeGeometry(new T.Shape(poly(c).map(q => new T.Vector2(...q)))); f.rotateX(Math.PI / 2); o.al = this.#sus(new T.Mesh(f, new T.MeshBasicMaterial({ color: ALARM, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: T.DoubleSide }))); o.al.userData.own = 1; o.al.position.y = .09; o.al.renderOrder = 3; o.al.visible = false; g.add(o.al);
          o.at = this.#sus(new T.Sprite(this.#icon('avarie', '#ffb35c', '#1b181d'))); o.at.renderOrder = 6; o.at.visible = false; o.at.userData.room = c.id; o.at.position.set(mx + Math.min(.9, w * .3), .3, mz + Math.min(1.1, d * .25) - .55); g.add(o.at); this.pick.push(o.at)
        }
        if (!lawn && !c.faraNume) { o.l = this.#sprite(7); this.#label(o.l, c.nume, .42); o.l.position.set(mx, .25, mz + Math.min(1.1, d * .25)); g.add(o.l) }
      }
      if (!e.h) continue;
      const wl = walls(e.camere, e.h), ops = new Map();
      for (const u of e.usi || []) { const n = nearWall(wl, u.x, u.z); if (n) (ops.get(n.w) || ops.set(n.w, []).get(n.w)).push({ ...u, s: n.s }) } // an opening with no wall near is not drawn
      for (const q of wl) {
        const zid = this.real ? mat('#efebe5', { r: .93, transparent: true }) : new T.MeshLambertMaterial({ color: TM.perete, transparent: true }), L = ops.get(q) || [], ry = -Math.atan2(q.uz, q.ux), gw = new T.Group(); g.add(gw); q.mat = zid; this.W.push(q); let cap, pl; if (this.real) { cap = mat('#6b665f', { r: .9 }); pl = mat('#fbfaf7', { r: .5 }); q.usi = [cap, pl]; for (const m of q.usi) { m.transparent = true; m.userData.o = 1 } }
        const put = (a, b, lo, hi, m, th = .12) => { const [x, z] = at(q, (a + b) / 2), k = new T.Mesh(this.box, m); k.scale.set(b - a, hi - lo, th); k.position.set(x, (lo + hi) / 2, z); k.rotation.y = ry; k.renderOrder = 1; k.castShadow = k.receiveShadow = this.real; gw.add(k); return k };
        for (const [a, b, lo, hi] of pieces(q, L.map(o => o.tip === 'deschis' ? { ...o, jos: 0, sus: q.h } : o))) { const A = a - (a === q.a ? .06 : 0), B = b + (b === q.b ? .06 : 0); put(A, B, lo, hi, zid); if (cap && hi > q.h - .01) put(A, B, hi, hi + .004, cap, .121).castShadow = false; if (pl && lo < .01) put(A, B, .05, .12, pl, .142).castShadow = false }
        for (const o of L) if (o.tip !== 'deschis') this.usi.push(this.#opening(gw, q, o, ry))
      }
      if (this.opt.mobila) for (const m of e.mobila || []) { const p = piesa(m.m, m.s, m.cul, () => this.need()); p.position.set(m.x, .05 + (m.y || 0), m.z); p.rotation.y = rad(m.rot); if (m.ogl) p.scale.x = -1; g.add(p); this.mob.push(p) }
    }
    if (!this.G[this.et]) this.et = 'tot'; this.need()
  }
  // Door, window, sliding or garage door. The leaf turns or lifts by the linked sensor; a blind hangs as far as it is closed.
  #opening(g, q, o, ry) {
    const lo = o.jos || 0, hi = Math.min(o.sus ?? 2.1, q.h), h = hi - lo, [x, z] = at(q, o.s), P = new T.Group(); P.position.set(x, lo, z); P.rotation.y = ry; g.add(P);
    const sticla = o.tip === 'fereastra' || o.tip === 'glisanta', foaie = this.real ? (sticla ? mat('#d3e4ea', { r: .03, transparent: true, opacity: .2 }) : o.tip === 'garaj' ? mat(o.cul || '#d9d7d3', { r: .5, map: this.#rand(h / .5) }) : mat(o.cul || '#c79a6e', { t: 'stejar', q: .7, n: .4 })) : new T.MeshLambertMaterial(sticla ? { color: '#bcd6e6', transparent: true, opacity: .38 } : { color: o.cul || (o.tip === 'garaj' ? '#cfc8c2' : '#8a6a50') }), leaf = new T.Group(), m = new T.Mesh(this.box, foaie), pan = o.tip === 'glisanta' ? .5 : 1;
    leaf.position.x = -o.w / 2; m.scale.set(o.w * pan, h, .05); m.position.set(o.w * pan / 2, h / 2, 0); leaf.add(m); P.add(leaf); const fr = this.real ? mat(sticla ? '#3a3b3e' : '#f3f1ec', { r: .45 }) : new T.MeshLambertMaterial({ color: '#5a5058' }); fr.userData.c = '#' + fr.color.getHexString(); let mn; if (this.real && (o.tip === 'usa' || o.tip === 'dubla')) { mn = mat('#c9ccd0', { r: .25, m: 1 }); for (const z of [-1, 1]) { const b = new T.Mesh(this.box, mn); b.scale.set(.13, .018, .018); b.position.set(o.w - .13, 1.02 - lo, z * .06); leaf.add(b) } } if (this.real && sticla) for (const [w, k, X, Y] of [[.045, h, .0225, h / 2], [.045, h, o.w * pan - .0225, h / 2], [o.w * pan, .045, o.w * pan / 2, .0225], [o.w * pan, .045, o.w * pan / 2, h - .0225]]) { const b = new T.Mesh(this.box, fr); b.scale.set(w, k, .055); b.position.set(X, Y, 0); leaf.add(b) }
    for (const [w, k, X, Y] of [[.05, h, -o.w / 2, h / 2], [.05, h, o.w / 2, h / 2], [o.w, .05, 0, h], ...(lo ? [[o.w, .05, 0, 0]] : [])]) { const b = new T.Mesh(this.box, fr); b.scale.set(w, k, .14); b.position.set(X, Y, 0); P.add(b) }
    if (pan < 1) { const b = new T.Mesh(this.box, foaie); b.scale.set(o.w / 2, h, .05); b.position.set(o.w / 4, h / 2, .06); P.add(b) }
    let r = null; if (o.rulou) { { const t = this.dungi.clone(); t.needsUpdate = true; r = new T.Mesh(this.box, this.real ? mat('#8b8178', { r: .5, map: t }) : new T.MeshLambertMaterial({ color: '#a89a8c', map: t })); r.userData.t = t } r.position.z = (q.t || 1) * .1; r.scale.set(o.w + .04, .001, .03); P.add(r) }
    q.usi ??= []; P.traverse(k => { if (k.isMesh && this.real) { k.castShadow = !(k.material === foaie && sticla); k.receiveShadow = true } }); for (const m of [foaie, fr, mn, r?.material]) if (m) { m.userData.o = m.opacity; m.transparent = true; q.usi.push(m) } return { o, leaf, fr, r, h, dir: q.t || 1 }
  }
  #rand(n) { const t = this.dungi.clone(); t.needsUpdate = true; t.repeat.set(1, n); return t }
  // items: [{key, id, kind, room, poz:[a,b]|null, rot, tip, s, y, cul, nume, arata}]
  place(items) {
    for (const o of this.mk.values()) { o.g.parent?.remove(o.g); free(o.p); if (o.gl) { o.gl.geometry.dispose(); o.gl.material.dispose() } if (o.t) { o.t.material.map?.dispose(); o.t.material.dispose() } }
    this.mk.clear(); this.pick = this.pick.filter(o => o.userData.room); const by = {}; items.forEach(i => (by[i.room] ??= []).push(i));
    for (const [rid, L] of Object.entries(by)) {
      const c = this.cam[rid]; if (!c) continue; const [x, z, w, d] = c.r, li = L.filter(i => i.kind === 'lumina'), re = L.filter(i => i.kind !== 'lumina');
      const put = (i, fx, fz) => {
        const [a, b] = i.poz || [fx, fz], X = x + w * a, Z = z + d * b, g = new T.Group(), def = TIP[i.tip] || TIP.punct, y = i.y ?? def[4]?.y ?? 0, s = i.s || def[3]; g.position.set(X, 0, Z); this.G[c.e].add(g);
        const p = piesa(i.tip, s, i.cul, () => { this.#lum(o); this.need() }); p.position.y = y + .05; p.rotation.y = rad(i.rot); p.visible = !!i.poz; g.add(p); p.traverse(q => q.userData.dev = i.id);
        const k = this.#sus(new T.Sprite(this.#icon(i.kind, '#3a343d', '#b5abb0'))); k.position.y = i.poz && s[1] ? Math.min(y + s[1] + .32, 2.9) : i.kind === 'lumina' ? 2 : 1.2; k.renderOrder = 5; k.userData = { dev: i.id }; g.add(k); this.pick.push(k);
        const o = { g, p, k, i, dim: 0, tinta: 0 }; if (i.arata) { o.t = this.#sprite(6); o.t.position.y = k.position.y - .42; g.add(o.t) }
        if (i.kind === 'tehnic') { o.in = this.#sprite(6); o.in.material.map = this.inel; o.in.visible = false; o.in.position.copy(k.position); g.add(o.in) }
        if (i.kind === 'lumina' && !this.real) { // light on the floor, cut by the room outline, so walls stop it
          const f = new T.ShapeGeometry(new T.Shape(poly(c).map(q => new T.Vector2(...q)))), P = f.attributes.position, U = f.attributes.uv, r = i.tip === 'banda' ? 1.8 : 3; for (let n = 0; n < P.count; n++) U.setXY(n, (P.getX(n) - X) / (2 * r) + .5, (P.getY(n) - Z) / (2 * r) + .5); f.rotateX(Math.PI / 2);
          o.gl = new T.Mesh(f, new T.MeshBasicMaterial({ map: this.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, side: T.DoubleSide })); o.gl.position.set(-X, .075 + this.mk.size * .0005, -Z); g.add(o.gl)
        }
        this.mk.set(i.key, o)
      };
      this.lampiNoi = 1; li.forEach((i, k) => put(i, (k % 4 + 1) / (Math.min(4, li.length - (k >> 2) * 4) + 1), li.length > 4 ? .3 + .25 * (k >> 2) : .4));
      re.forEach((i, k) => { const n = Math.ceil(re.length / 2), top = k < n; put(i, ((top ? k : k - n) + 1) / ((top ? n : re.length - n) + 1), top ? .1 : .94) })
    }
    this.need()
  }
  #lum(o) { const l = o.p.userData.lum; if (l?.emissive) { l.emissive.setRGB(...(o.rgb || [1, 1, 1])); l.emissiveIntensity = o.dim * (this.real ? 2.4 : .95) } if (o.gl) { o.gl.material.opacity = Math.min(1, o.dim * TEMA[this.tema].luminare); o.gl.visible = o.dim > .01; if (o.rgb) o.gl.material.color.setRGB(...o.rgb) } }
  #lampi() { // the brightest lamps on the floors now in view
    const L = [], zi = 1 - .6 * (this.cadru?.z || 0); for (const o of this.mk.values()) { const c = this.cam[o.i.room], g = c && this.G[c.e]; if (!c || !g?.visible || o.dim < .01 || !(o.i.kind === 'lumina' || o.i.tip === 'tv')) continue; const p = o.g.position, y = g.position.y, m = c.out ? 4 : .02, [a, b, w, d] = c.r; L.push([zi * o.dim * (o.i.tip === 'tv' ? 1.6 : o.i.tip === 'banda' || o.i.tip === 'ghirlanda' ? 6 : o.i.tip === 'veioza' || o.i.tip === 'brad' ? 7 : 13), p.x, y + Math.max(.5, Math.min(c.h || 2.6, o.p.position.y + .02) - (o.p.position.y > 1.9 ? .16 : 0)), p.z, o.rgb || [1, .82, .6], a - m, b - m, a + w + m, b + d + m, y - .2, y + (c.h || 3) + .2]) }
    L.sort((a, b) => b[0] - a[0]); for (let i = 0; i < NL; i++) { const l = L[i]; if (!l) { U.uLc.value[i].set(0, 0, 0, 0); continue } const k = l[0]; U.uLp.value[i].set(l[1], l[2], l[3]); U.uLc.value[i].set(l[4][0] * k, l[4][1] * k, l[4][2] * k, 1); U.uLb.value[i].set(l[5], l[6], l[7], l[8]); U.uLy.value[i].set(l[9], l[10]) }
  }
  #incadrare() { const B = new T.Box3(); for (const e of this.plan.etaje) { const g = this.G[e.id]; if (!g.visible) continue; for (const c of e.camere) { const [x, z, w, d] = c.r, y = g.userData.ty || 0; B.expandByPoint(new T.Vector3(x, y, z)); B.expandByPoint(new T.Vector3(x + w, y + (c.inalt || e.h), z + d)) } } const s = B.getBoundingSphere(new T.Sphere()); this.cadru.incadrare(s.center, s.radius + 1) }
  // Water on the floor, rings that spread, smoke: only while an alarm is on.
  #balta(c, cheie, x, z) { const w = c.r[2], d = c.r[3], R = Math.min(1.5, Math.min(w, d) * .36), g = new T.Group(), s = new T.Shape(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, r = R * (.82 + .13 * Math.sin(3 * a + 1) + .08 * Math.sin(5 * a)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } const f = new T.ShapeGeometry(s); f.rotateX(-Math.PI / 2); const m = new T.Mesh(f, this.real ? mat('#2f6f9a', { r: .02, m: .35, transparent: true, opacity: .62, depthWrite: false }) : new T.MeshBasicMaterial({ color: '#4aa3dc', transparent: true, opacity: .55, depthWrite: false })); m.position.y = .085; m.receiveShadow = this.real; g.add(m); g.userData = { inele: [0, 1, 2].map(i => { const k = this.#sus(new T.Mesh(new T.RingGeometry(.93, 1, 48), new T.MeshBasicMaterial({ color: '#9fdcff', transparent: true, depthTest: false, side: T.DoubleSide }))); k.rotation.x = -Math.PI / 2; k.position.y = .1; k.renderOrder = 4; k.userData.f = i / 3; g.add(k); return k }), R, cheie }; g.position.set(T.MathUtils.clamp(x, c.r[0] + R, c.r[0] + w - R), 0, T.MathUtils.clamp(z, c.r[1] + R, c.r[1] + d - R)); this.G[c.e].add(g); return g }
  #fum(c, x, z) { const g = new T.Group(); g.position.set(x, .4, z); g.userData.fum = Array.from({ length: 7 }, (_, i) => { const s = this.#sprite(4); s.material.map = this.glow; s.material.color.set('#8f8a88'); s.userData.f = i / 7; g.add(s); return s }); this.G[c.e].add(g); return g }
  #efecte(t) { const p = .5 + .5 * Math.sin(t * 4.2); for (const c of Object.values(this.cam)) if (c.al?.visible) c.al.material.opacity = c.al.userData.rau ? .16 + .34 * p : .13; for (const g of this.ef.values()) { for (const k of g.userData.inele || []) { const f = (t * .45 + k.userData.f) % 1; k.scale.setScalar(g.userData.R * (.25 + f * 1.1)); k.material.opacity = .9 * (1 - f) } for (const s of g.userData.fum || []) { const f = (t * .22 + s.userData.f) % 1; s.position.set(Math.sin(s.userData.f * 40 + f * 3) * .35 * f, f * 2.4, Math.cos(s.userData.f * 30) * .3 * f); s.scale.setScalar(.6 + f * 1.6); s.material.opacity = .75 * Math.sin(f * Math.PI) } } for (const o of this.mk.values()) if (o.in?.visible) o.in.material.rotation = -t * 3 }
  // look: Map id -> {on, alarm, show, off, bri, rgb, val}; rooms: id -> {color, value, alarm}; caps: id -> values
  paint(look, rooms, climat, caps) {
    if (this.cl !== climat) { this.cl = climat; this.#zi() } // room colours are read by day, whatever the hour
    const all = this.et === 'tot', g0 = this.plan.parter || this.plan.etaje[0].id, i0 = this.plan.etaje.findIndex(e => e.id === g0);
    this.plan.etaje.forEach((e, i) => { const g = this.G[e.id]; g.visible = all || this.et === e.id; g.userData.ty = all ? e.y + (i - i0) * 1.5 : 0 }); this.G.afara.visible = all || this.et === g0;
    for (const [id, c] of Object.entries(this.cam)) {
      const r = rooms[id] || {}; c.f.material.color.set(climat && !c.out ? r.color : c.base); if (c.al) { c.al.visible = !!(r.alarm || r.atentie); c.al.userData.rau = !!r.alarm; c.al.material.color.set(r.alarm ? ALARM : '#ffb35c'); c.at.visible = !!(r.atentie || r.alarm) } if (c.l && !c.out) this.#label(c.l, c.nume + (r.value && !climat ? '\n' + r.value : ''), .42);
      if (c.v) { c.v.visible = climat; if (climat) this.#label(c.v, r.value || 'fără senzor', r.value ? .55 : .36) } if (c.l) c.l.visible = !all
    }
    for (const o of this.mk.values()) {
      const l = look.get(o.i.id) || {}, k = o.i.kind; o.k.visible = !!(l.alarm || l.show && (!all || l.on)); const P = o.p.userData; if (P.ac && typeof l.nr === 'number') P.ac.rotation.z = (135 - 45 * Math.max(0, Math.min(6, l.nr))) * Math.PI / 180; if (P.mn) P.mn.rotation.y = l.on ? 0 : Math.PI / 2; if (o.in) o.in.visible = o.k.visible && !!l.merge; o.k.material = l.alarm ? this.#icon(k, ALARM, '#1b181d') : l.off ? this.#icon(k, '#241f26', '#6d666c') : l.on ? this.#icon(k, k === 'lumina' ? '#ffe2b0' : '#f3eee8', '#1b181d') : this.#icon(k, '#3a343d', '#b5abb0'); o.k.userData.s = l.alarm ? 1 : o.i.poz ? .4 : .55;
      if (l.rgb) o.rgb = l.rgb; o.tinta = l.on && !l.off ? climat ? .25 * (l.bri ?? 1) : l.bri ?? 1 : 0; if (o.i.tip === 'tv') o.rgb = [.35, .5, .8]; else if (k === 'tehnic') { o.rgb = o.i.tip === 'centrala' ? [1, .45, .08] : [.2, 1, .35]; o.tinta = l.merge ? 1 : 0 } else if (k !== 'lumina') o.tinta = 0;
      if (o.t) { const t = [o.i.arata.nume && o.i.nume, o.i.arata.val && (l.eticheta ?? l.val)].filter(Boolean).join(' · '); o.t.visible = o.k.visible && !!t && !all; if (t) this.#label(o.t, t, .26) }
    }
    for (const [id, l] of look) { const o = this.mk.get(id), k = o?.i.kind, vrea = l.alarm && (k === 'apa' || k === 'fum'), are = this.ef.get(id); if (vrea && !are) { const c = this.cam[o.i.room]; this.ef.set(id, k === 'apa' ? this.#balta(c, id, o.g.position.x, o.g.position.z) : this.#fum(c, o.g.position.x, o.g.position.z)) } else if (!vrea && are) { are.parent?.remove(are); this.ef.delete(id) } }
    this.viu = this.ef.size > 0 || Object.values(rooms).some(r => r.alarm) || [...this.mk.values()].some(o => o.in?.visible); if (this.cadru) this.#incadrare();
    for (const u of this.usi) {
      const s = u.o.senzor && caps(u.o.senzor), open = s ? s.alarm_contact === true || s.garagedoor_closed === false || (!('alarm_contact' in s) && s.onoff === true) : false; u.fr.color.set(open ? '#ff9a3d' : u.fr.userData.c); if (this.real) { u.fr.emissive.set(open ? '#ff7a18' : '#000000'); u.fr.emissiveIntensity = open ? .55 : 0 }
      if (u.o.tip === 'garaj') { u.leaf.scale.y = open ? .12 : 1; u.leaf.position.y = open ? u.h * .88 : 0 } else if (u.o.tip === 'glisanta') u.leaf.position.x = open ? 0 : -u.o.w / 2; else u.leaf.rotation.y = open ? u.dir * (u.o.tip === 'fereastra' ? .5 : 1.2) : 0;
      if (u.r) { const v = caps(u.o.rulou)?.windowcoverings_set, k = typeof v === 'number' ? Math.max(.04, 1 - v) * u.h : .04; u.r.scale.y = k; u.r.position.y = u.h - k / 2; u.r.userData.t.repeat.set(1, Math.max(1, Math.round(k / .09))) }
    }
    this.need()
  }
  #bounds(cs) { const b = [1e9, 1e9, -1e9, -1e9]; cs.forEach(({ r: [x, z, w, d] }) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x + w); b[3] = Math.max(b[3], z + d) }); return b }
  setVedere(v) { this.vedere = v; this.O.enableRotate = v === '3d'; this.fly(this.sel) }
  fly(roomId, now) {
    if (!this.plan) return; this.sel = roomId; const p = innerWidth < innerHeight, all = this.et === 'tot', c = roomId && this.cam[roomId], E = this.plan.etaje, i0 = E.findIndex(e => e.id === (this.plan.parter || E[0].id));
    const L = c ? [[c.r, this.G[c.e].userData.ty || 0, c.out ? 1 : 2]] : (all ? E : E.filter(e => e.id === this.et)).map((e, i) => [this.#bounds(e.camere), all ? e.y + (i - i0) * 1.5 : 0, all ? e.h : 1]), P = L.flatMap(([[x, z, w, d], y, h]) => [x, x + w].flatMap(a => [z, z + d].flatMap(b => [y, y + h].map(q => new T.Vector3(a, q, b))))), B = new T.Box3().setFromPoints(P), t = B.getCenter(new T.Vector3()), s = B.getSize(new T.Vector3());
    const v = this.vedere === '2d' ? new T.Vector3(0, 1, .001) : this.vedere === '25d' ? new T.Vector3(-.6, .9, .6) : all ? new T.Vector3(-.62, .5, -.75) : new T.Vector3(-.4, .95, .75);
    if (p && !c && s.x > s.z * 1.1 && !all) v.set(-v.z, v.y, v.x); // long floors stand upright on a phone
    v.normalize(); const right = new T.Vector3(0, 1, 0).cross(v).normalize(), up = v.clone().cross(right), tv = Math.tan(this.C.fov * Math.PI / 360), H = innerHeight, top = 128, bot = c ? (p ? H * .5 : 90) : p ? 125 : 64, fh = Math.max(.25, (H - top - bot) / H) * tv, fw = tv * innerWidth / H * (p ? .93 : .8);
    let r = c ? 5 : 6; for (const q of P) { q.sub(t); const n = q.dot(v); r = Math.max(r, Math.abs(q.dot(right)) / fw + n, Math.abs(q.dot(up)) / fh + n) } r = Math.min(r, 78);
    this.view = { w: innerWidth, h: H, x: 0, y: (bot - top) / 2 }; this.C.setViewOffset(innerWidth, H, 0, (bot - top) / 2, innerWidth, H);
    this.an = { a: this.C.position.clone(), b: t.clone().add(v.multiplyScalar(r)), c: this.O.target.clone(), d: t, k: now || matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0 }; this.need()
  }
  #input() {
    const ray = new T.Raycaster(), cv = this.R.domElement, stop = new AbortController(), S = { signal: stop.signal }; let dn, n = 0; ray.layers.enable(1); this.off = () => stop.abort();
    cv.addEventListener('pointerdown', e => { n++; dn = n === 1 ? [e.clientX, e.clientY, performance.now()] : null; this.an = null });
    addEventListener('pointercancel', () => { n = 0; dn = null }, S);
    addEventListener('pointerup', e => { n = Math.max(0, n - 1); const s = dn; if (!n) dn = null; if (e.target !== cv || !s || !this.plan || Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 8) return;
      ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.C); const h = ray.intersectObjects(this.pick.filter(o => o.visible && o.parent.visible && (o.parent.parent?.visible ?? true)), false), d = h.find(x => x.object.userData.dev);
      if (d) return this.cb.onDevice(d.object.userData.dev, performance.now() - s[2] > 450); if (h[0]) this.cb.onRoom(h[0].object.userData.room) }, S)
    cv.addEventListener('contextmenu', e => e.preventDefault())
  }
  // screen position of a marker (tests)
  where(key) { const v = this.mk.get(key).k.getWorldPosition(new T.Vector3()).project(this.C); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] }
  #tick() {
    const f = () => {
      if (this.mort) return; requestAnimationFrame(f); if (document.hidden || !this.plan) return; this.O.update(); if (this.cadru && Date.now() - this.ziua > 3e5) this.#zi();
      const a = this.an; if (a) { a.k = Math.min(1, a.k + .04); const q = 1 - (1 - a.k) ** 3; this.C.position.lerpVectors(a.a, a.b, q); this.O.target.lerpVectors(a.c, a.d, q); if (a.k === 1) this.an = null; this.need() }
      for (const g of Object.values(this.G)) { const ty = g.userData.ty; if (ty != null && Math.abs(g.position.y - ty) > .005) { g.position.y += (ty - g.position.y) * .18; this.need() } }
      for (const o of this.mk.values()) { const d = o.tinta - o.dim; if (d || o.luat !== o.rgb) { o.dim = Math.abs(d) < .01 ? o.tinta : o.dim + d * .14; o.luat = o.rgb; this.#lum(o); this.need() } } // lamps fade on and off
      if (this.run) this.need(); const t = performance.now(), fx = this.viu && t - (this.tfx || 0) > 45; if (fx) { this.tfx = t; this.#efecte(t / 1000) } const m = this.dirty > 0; if (this.cadru) { if (m && this.mis) { this.sum = (this.sum || 0) + Math.min(t - this.mis, 400); if (++this.nr >= 40) { if (this.sum / this.nr > 42 && this.R.getPixelRatio() > 1) { this.R.setPixelRatio(Math.max(1, this.R.getPixelRatio() * .75)); this.#size() } this.sum = this.nr = 0 } } else this.sum = this.nr = 0; this.mis = m ? t : 0 } /* a slow phone gets fewer pixels, not a slow picture */ if (m) { this.dirty--; this.#fade(); this.#sizes() }
      if (this.cadru) { if (m) { this.#lampi(); this.cadru.n = 0 } if (this.cadru.pas(this.C, this.view, m || fx)) this.cadre = (this.cadre || 0) + 1 } else if (m || fx) { this.R.render(this.S, this.C); this.cadre = (this.cadre || 0) + 1 }
    }; f()
  }
  measure() { return new Promise(ok => { this.run = 1; this.O.autoRotate = true; this.O.autoRotateSpeed = 6; const t0 = performance.now(); let n = 0, w = 0, l = t0; const f = t => { n++; w = Math.max(w, t - l); l = t; if (t - t0 < 5000) return requestAnimationFrame(f); this.run = 0; this.O.autoRotate = false; ok([Math.round(n / (t - t0) * 1000), Math.round(w)]) }; requestAnimationFrame(f) }) }
}
