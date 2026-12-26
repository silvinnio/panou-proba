// The "Neon" look: every room gets a vivid colour of its own, windows glow warm, wall tops are dark with light in the corners, and the ground is a circuit board.
// Pure over the plan: it returns a painted copy, so the user's own colours and finishes are never touched.
import { walls, poly } from './geom.js';
export const PAL = [['#ff1f9c', '#e0128a'], ['#1fb4ff', '#0e8fe0'], ['#ff8a12', '#f07a08'], ['#5bd81c', '#48b812'], ['#8a45ff', '#7230ea'], ['#ff4a3a', '#e8382a'], ['#ffc61f', '#eaa90c'], ['#14d8b8', '#0cb89c']]; // [walls, floor]
export const vii = new Set([...PAL.flat(), '#1c47c8']);
export function stilNeon(plan) {
  const P = structuredClone(plan); P.fatada = { m: 'vopsea', cul: '#1c47c8' }; let rand = 0;
  for (const e of P.etaje) {
    const V = new Map(); for (const w of walls(e.camere, e.h || 2.6, e.pereti)) for (const p of w.parti) if (p.poz && p.neg) for (const [a, b] of [[p.poz, p.neg], [p.neg, p.poz]]) (V.get(a) || V.set(a, new Set()).get(a)).add(b);
    const ales = new Map(), folosit = PAL.map(() => 0); for (const c of [...e.camere].sort((a, b) => (V.get(b.id)?.size || 0) - (V.get(a.id)?.size || 0))) { // neighbours never share a colour, and the colours are used evenly
      const ocup = new Set([...(V.get(c.id) || [])].map(v => ales.get(v))), k = PAL.map((_, i) => i).filter(i => !ocup.has(i)).sort((a, b) => folosit[a] - folosit[b] || (a - rand + 8) % 8 - (b - rand + 8) % 8)[0] ?? 0; ales.set(c.id, k); folosit[k]++; c.perete = { m: 'vopsea', cul: PAL[k][0] }; c.podea = PAL[k][1]; delete c.podea2; c.pard = 'beton' }
    rand += 3; for (const k in e.pereti || {}) if (e.pereti[k]?.fin) delete e.pereti[k].fin
  }
  for (const c of P.exterior || []) { const mare = c.r[2] * c.r[3] > 100; c.podea = mare ? '#0b1236' : '#1a2566'; delete c.podea2; c.pard = 'beton' }
  return P
}
// Board lines round the house: dark tiles, copper-like tracks in cyan and magenta, small pads. Drawn once, always the same.
export function placa(T) {
  const c = document.createElement('canvas'), N = c.width = c.height = 1024, g = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#070b24'; g.fillRect(0, 0, N, N); g.strokeStyle = '#122056'; g.lineWidth = 1; for (let i = 0; i <= N; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, N); g.moveTo(0, i); g.lineTo(N, i); g.stroke() }
  for (let i = 0; i < 64; i++) { let x = (r() * 32 | 0) * 32, y = (r() * 32 | 0) * 32; const col = r() < .7 ? '#19c8ff' : r() < .6 ? '#ff2bb0' : '#ff8a3a', L = [[x, y]]; let d = r() * 4 | 0; for (let k = 0; k < 4; k++) { const n = (1 + r() * 5 | 0) * 32, [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; x += a * n; y += b * n; L.push([x, y]); d = (d + (r() < .5 ? 1 : 3)) % 4 } for (const [w, a] of [[9, .16], [4, .35], [1.6, 1]]) { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); L.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.stroke() } g.globalAlpha = 1; g.fillStyle = col; for (const q of [L[0], L.at(-1)]) { g.beginPath(); g.arc(q[0], q[1], 5, 0, 7); g.fill() } }
  const h = document.createElement('canvas'); h.width = h.height = 128; const k = h.getContext('2d'), q = k.createRadialGradient(64, 64, 20, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); k.fillStyle = q; k.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); t.anisotropy = 8; const m = new T.Mesh(new T.CircleGeometry(34, 48), new T.MeshBasicMaterial({ map: t, alphaMap: new T.CanvasTexture(h), transparent: true })); m.rotation.x = -Math.PI / 2; m.userData.own = 1; return m
}
// Where walls meet: one point of light for each corner of the rooms, no two in the same place
export function colturi(e) { const L = []; for (const c of e.camere) if (!c.faraPereti) for (const p of poly(c)) if (!L.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .4)) L.push(p); return L }
