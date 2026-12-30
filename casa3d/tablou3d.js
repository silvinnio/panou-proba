// What lives on the boards of equipment in the house: a small light and the name of every object, and the place where a finger touches it.
// The solids themselves are a piece of furniture like any other (tabloul.js, through forme.js).
import * as T from 'three'; import { aseaza, normal } from './tabloul.js';
const BEC = { '': '#4dd884', at: '#ffb347', rau: '#ff5a44' };
export class Tablouri {
  constructor(casa) { this.casa = casa; this.B = new Map() }
  uita() { for (const b of this.B.values()) this.#scoate(b); this.B.clear() }
  #scoate(b) { b.g.parent?.remove(b.g); b.g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } }) }
  // Q: [{ id, e, m: the piece of the plan, S: { object: state } }]
  pune(Q = []) {
    const K = this.casa, vii = new Set(Q.map(q => q.id)); for (const [i, b] of this.B) if (!vii.has(i)) { this.#scoate(b); this.B.delete(i) }
    for (const q of Q) { const k = [K.stamp, JSON.stringify([q.m.s, q.m.p, q.m.x, q.m.z, q.m.y, q.m.rot, K.opt.ff])].join('|'); let b = this.B.get(q.id); if (b && b.k !== k) { this.#scoate(b); b = null } if (!b) { b = this.#fa(q); b.k = k; this.B.set(q.id, b) } for (const [i, o] of b.bec) { const s = q.S[i]; o.visible = s != null; if (s != null) o.material.color.set(BEC[s] ?? BEC['']) } b.rau = Object.values(q.S).includes('rau') }
  }
  #fa({ id, e, m }) {
    const K = this.casa, g = new T.Group(), [W, H, D] = m.s, { L, k } = aseaza(normal(m.p).ob, W, H), bec = new Map(); K.G[e]?.add(g); g.position.set(m.x, .05 + (m.y || 0), m.z); g.rotation.y = (m.rot || 0) * Math.PI / 180;
    // the names: one picture, cut into a strip for every object, which hangs just under its front edge (from above, the wall under it is hidden)
    const N = L.length || 1, lh = .062 * Math.min(1.6, Math.max(.8, k)), px = 700, cw = Math.ceil((Math.max(.2, ...L.map(q => q.w)) + .05) * px), ch = Math.ceil(lh * px), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cw; cv.height = ch * N; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const ff = K.opt.ff || 'system-ui,sans-serif', t = new T.CanvasTexture(cv), mt = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    L.forEach(({ o, x: X, y, w, d }, i) => { const lw = (w + .045) * px; let f = ch * .72, s = o.n; x.font = `600 ${f}px ${ff}`; const l = x.measureText(s).width; if (l > lw - 8) { f = Math.max(f * .55, f * (lw - 8) / l); x.font = `600 ${f}px ${ff}` } while (s.length > 3 && x.measureText(s).width > lw - 8) s = s.slice(0, -2) + '…'; x.lineWidth = f * .28; x.strokeStyle = '#1b181dcc'; x.fillStyle = '#fff'; x.strokeText(s, cw / 2, (i + .5) * ch); x.fillText(s, cw / 2, (i + .5) * ch); const ge = new T.PlaneGeometry(cw / px, lh), u = ge.attributes.uv; for (let v = 0; v < 4; v++) u.setY(v, 1 - (i + 1 - u.getY(v)) / N); const e = new T.Mesh(ge, mt); e.position.set(X, y - lh * .55, -D / 2 + .024 + Math.min(d, D - .03)); e.renderOrder = 3; if (K.real) e.layers.set(1); g.add(e) }); t.needsUpdate = true;
    for (const { o, x: X, y, w, h, d } of L) { const r = Math.min(.016 * k, h * .12), b = new T.Mesh(new T.SphereGeometry(Math.max(.007, r), 12, 10), new T.MeshBasicMaterial({ color: '#4dd884', toneMapped: false })); b.position.set(X + w / 2 - r * 2, y + h - r * 1.6, -D / 2 + .025 + Math.min(d, D - .03)); g.add(b); bec.set(o.id, b); const tt = new T.Mesh(new T.BoxGeometry(w + .04, h + .07, Math.min(d, D) + .02), new T.MeshBasicMaterial()); tt.visible = false; tt.position.set(X, y + h / 2 - .015, -D / 2 + d / 2 + .02); tt.userData.tb = [id, o.id]; g.add(tt) }
    const f = new T.Mesh(new T.BoxGeometry(W, H, .03), new T.MeshBasicMaterial()); f.visible = false; f.position.set(0, H / 2, -D / 2 + .02); f.userData.tb = [id, '']; g.add(f); return { g, bec }
  }
  get forme() { return [...this.B.values()].map(b => b.g) }
  atins(o) { return o.userData.tb || null }
}
