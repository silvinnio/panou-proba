// Colour games: a string of lights, a tree, an LED strip or any lamp shown with several colours that move. Only a drawing: nothing is sent to the
// lamp, because Homey knows one colour of a Twinkly string, not the effect it plays. Kept on the device as cfg.joc = { p, c, m, v }.
import * as T from 'three'; import { CAP } from './efecte2.js';
export const JOCURI = { craciun: ['Crăciun', ['#ff1e1e', '#12c93a', '#ffb52e', '#2a5bff']], rosualb: ['Roșu și alb', ['#ff1a1a', '#fff1dc']], auriu: ['Auriu', ['#ffb347', '#ffe2a8', '#ff8a1f']], gheata: ['Gheață', ['#e8f6ff', '#5cc4ff', '#1f5cff']], curcubeu: ['Curcubeu', ['#ff2020', '#ff9a1a', '#ffe81a', '#22d63c', '#1f8bff', '#a02bff']], apus: ['Apus', ['#ff5a1f', '#ff2f7a', '#8a2bff', '#ffb03a']], aurora: ['Auroră', ['#19ff9a', '#14d5ff', '#7a3bff']], foc: ['Foc', ['#ff3a0a', '#ff8a12', '#ffd23a']], padure: ['Pădure', ['#1fbf4a', '#a5e02a', '#ffe08a']], meu: ['Culorile mele', []] };
export const MODURI = { curge: 'Curg pe ea', clipoce: 'Clipesc pe rând', rand: 'Toată odată' }, VITEZE = { incet: ['Încet', .5], normal: ['Normal', 1], repede: ['Repede', 2.2] };
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4) }, HEX = /^#[0-9a-f]{6}$/i;
export const culori = j => { const L = (j?.p === 'meu' ? j.c || [] : JOCURI[j?.p]?.[1] || []).filter(c => HEX.test(c)).slice(0, 6); return L };
export const media = L => { const s = [0, 0, 0]; for (const c of L) lin(c).forEach((x, i) => s[i] += x / L.length); return s };
const pas = j => 6 / (VITEZE[j.v] || VITEZE.normal)[1];
// the light such a lamp throws into the room at second t: steady for a string, one colour after another for a single lamp
export const lumina = (j, sir, t) => { const L = culori(j); return !L.length ? null : sir && j.m !== 'rand' ? media(L) : lin(L[Math.floor(t / pas(j)) % L.length]) };
const VS = 'attribute vec4 h; attribute float r; varying vec2 v; varying vec3 w; varying float u; void main() { v = uv; u = h.w; vec4 q = modelMatrix * vec4(h.xyz, 1.); w = q.xyz; q = viewMatrix * q; q.xy += position.xy * r; q.z += r * .4; gl_Position = projectionMatrix * q; }';
const FS = CAP + `uniform vec3 pal[6]; uniform int n, fel; uniform float vit, tare; varying float u; float hz(float x) { return fract(sin(x * 91.7 + 3.1) * 43758.5453); }
vec3 cul(float x) { x = mod(x, float(n)); int i = int(floor(x)), j = (i + 1) % n; return mix(pal[i], pal[j], smoothstep(.6, 1., fract(x))); }
void main() { float d = length(v - .5) * 2., T = t * vit, f = 1.; vec3 c; if (fel == 0) c = cul(u * float(n) * 2. - T * .6); else if (fel == 1) { float k = floor(u * 997.), s = T * .7 + hz(k) * 9.; c = pal[int(floor(hz(k + floor(s)) * float(n) * .999))]; f = .25 + .75 * smoothstep(0., .25, fract(s)) * smoothstep(1., .7, fract(s)); } else c = pal[int(mod(floor(t * vit / 6.), float(n)))];
  float miez = smoothstep(.42, .2, d), o = (miez + exp(-d * 3.6) * .75 * smoothstep(1., .7, d)) * f * tare * ascuns(); if (o < .01) discard; c = pow(c, vec3(1. / 2.2)); gl_FragColor = vec4(mix(c, vec3(1.), miez * .35), min(1., o)); }`;
// where the bulbs of a model are: [x, y, z, size] in the axes of the floor; [] for a lamp with a single light
export function becuri(o, G) {
  const m = o.p.userData.lum, B = [], b = new T.Box3(), v = new T.Vector3(), L = []; if (!m) return B; o.p.updateWorldMatrix(true, true); const inv = G.matrixWorld.clone().invert(); o.p.traverse(x => { if (x.isMesh && [x.material].flat().includes(m)) L.push(x) });
  if (L.length >= 4) for (const x of L) { x.geometry.computeBoundingSphere(); const s = x.geometry.boundingSphere, k = x.matrixWorld.getMaxScaleOnAxis(); v.copy(s.center).applyMatrix4(x.matrixWorld).applyMatrix4(inv); B.push([v.x, v.y, v.z, Math.max(.035, Math.min(.2, s.radius * k * 2.6))]) }
  else for (const x of L) { x.geometry.computeBoundingBox(); b.copy(x.geometry.boundingBox); const s = b.getSize(new T.Vector3()), M = x.matrixWorld, e = [0, 1, 2].map(i => s.getComponent(i) * v.setFromMatrixColumn(M, i).length()), i = e.indexOf(Math.max(...e)), rest = e.filter((_, k) => k !== i); if (e[i] < .7 || Math.max(...rest) > e[i] * .2) continue; const N = Math.min(120, Math.round(e[i] / .07)), c = b.getCenter(new T.Vector3()); for (let k = 0; k < N; k++) { v.copy(c).setComponent(i, b.min.getComponent(i) + s.getComponent(i) * (k + .5) / N).applyMatrix4(M).applyMatrix4(inv); B.push([v.x, v.y, v.z, .075]) } }
  return B
}
export class Jocuri {
  constructor(fx) { this.fx = fx; this.L = new Map() }
  // L: [[object, game, how strong]] of the lamps that are on. true while something moves
  pune(L) {
    const K = this.fx.casa, V = new Map(L.map(x => [x[0], x])); for (const [o, q] of this.L) if (V.get(o) === undefined || q.ch !== this.#cheia(...V.get(o))) this.#scoate(o);
    for (const x of L) { const [o, j, tare] = x; if (this.L.has(o)) continue; const G = K.G[K.cam[o.i.room]?.e], C = culori(j), B = G && C.length ? becuri(o, G) : [], q = { ch: this.#cheia(...x), sir: B.length > 3 }; this.L.set(o, q); if (!q.sir) continue;
      const P = [], U = [], H = [], R = [], I = []; B.forEach((b, i) => { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(a, c, 0); U.push((a + 1) / 2, (c + 1) / 2); H.push(b[0], b[1], b[2], (i + .5) / B.length); R.push(b[3]) } I.push(...[0, 1, 2, 0, 2, 3].map(k => i * 4 + k)) }); const g = new T.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); at('position', P, 3); at('uv', U, 2); at('h', H, 4); at('r', R, 1); g.setIndex(I);
      const pal = Array.from({ length: 6 }, (_, i) => new T.Vector3(...lin(C[i % C.length]))); q.g = this.fx.pune(g, this.fx.mat(FS, VS, ['#000000', '#ffffff'], { pal: { value: pal }, n: { value: C.length }, fel: { value: { curge: 0, clipoce: 1, rand: 2 }[j.m] ?? 0 }, vit: { value: (VITEZE[j.v] || VITEZE.normal)[1] }, tare: { value: .45 + .55 * Math.sqrt(tare) } }, { TOL: '.12' }), K.cam[o.i.room].e, 4); q.g.raycast = () => { } }
    return this.L.size > 0
  }
  sir(o) { return !!this.L.get(o)?.sir }
  #cheia(o, j, tare) { o.p.updateWorldMatrix(true, false); let n = 0; o.p.traverse(() => n++); return [JSON.stringify(j), Math.round(tare * 20), n, ...o.p.matrixWorld.elements.slice(0, 15).map(x => x.toFixed(2)), this.fx.casa.real].join() }
  #scoate(o) { const q = this.L.get(o); this.L.delete(o); if (q?.g) { q.g.parent?.remove(q.g); q.g.geometry.dispose(); q.g.material.dispose() } }
  uita() { for (const o of [...this.L.keys()]) this.#scoate(o) }
}
// ---- the choice in the window of the device, with a row of bulbs that shows it at once
export function sectiune(c, esc) {
  const j = c.joc || {}, L = culori(j), v = (VITEZE[j.v] || VITEZE.normal)[1], n = L.length, op = (O, a) => O.map(([k, t]) => `<option value="${k}"${a === k ? ' selected' : ''}>${esc(t)}</option>`).join(''), T0 = j.m === 'rand' ? n * 6 / v : j.m === 'clipoce' ? n * 1.4 / v : n * 1.7 / v;
  const N = 14, bec = n ? `<style>@keyframes jocc{${[...L, L[0]].map((x, i) => `${(i / n * 100).toFixed(1)}%{background:${x};box-shadow:0 0 12px ${x}}`).join('')}}</style><div class="jocb" aria-hidden="true">${Array.from({ length: N }, (_, i) => `<i style="animation:jocc ${T0.toFixed(2)}s ${j.m === 'curge' || !j.m ? 'linear' : 'step-end'} infinite;animation-delay:-${(j.m === 'rand' ? 0 : j.m === 'clipoce' ? (i * 7.3 % n) / n * T0 : i / N * T0 * 2).toFixed(2)}s"></i>`).join('')}</div>` : '';
  return `<h3>Joc de culori</h3><label for="w_jp">Culorile pe hartă, cât e aprinsă</label><select id="w_jp" data-joc><option value="">Culoarea ei din Homey</option>${op(Object.entries(JOCURI).map(([k, [t]]) => [k, t]), j.p)}</select>${bec}${j.p === 'meu' ? `<div class="jocc">${(j.c || []).map((x, i) => `<span><input type="color" data-joc data-jc="${i}" value="${esc(x)}" aria-label="Culoarea ${i + 1}">${j.c.length > 2 ? `<button data-w="jx" data-i="${i}" aria-label="Scoate culoarea ${i + 1}">✕</button>` : ''}</span>`).join('')}${(j.c || []).length < 6 ? '<button data-w="jp">Adaugă o culoare</button>' : ''}</div>` : ''}${j.p ? `<div class="g2"><div><label for="w_jm">Cum se schimbă</label><select id="w_jm" data-joc>${op(Object.entries(MODURI), j.m || 'curge')}</select></div><div><label for="w_jv">Cât de repede</label><select id="w_jv" data-joc>${op(Object.entries(VITEZE).map(([k, [t]]) => [k, t]), j.v || 'normal')}</select></div></div>` : ''}<p class="m">Se schimbă doar desenul. Homey nu primește de la Twinkly culorile efectului, așa că le alegi aici ca să semene cu cele din aplicația lui.</p>`
}
// reads one change of that section into the draft; true = it was one of ours
export function ales(c, t) {
  if (t.dataset?.joc === undefined) return false; if (t.id === 'w_jp') { if (!t.value) delete c.joc; else c.joc = { m: 'curge', v: 'normal', ...c.joc, p: t.value, ...(t.value === 'meu' && !(c.joc?.c?.length) ? { c: culori(c.joc).length > 1 ? culori(c.joc) : ['#ff1e1e', '#12c93a', '#2a5bff'] } : {}) } } else if (t.dataset.jc !== undefined) c.joc.c[+t.dataset.jc] = t.value; else c.joc[t.id === 'w_jm' ? 'm' : 'v'] = t.value; return true
}
