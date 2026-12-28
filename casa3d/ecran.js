// A television that is on: a moving picture on its screen and a soft light on the floor in front of it. Drawn by the graphics chip from a formula: no
// film, no file, nothing about what is really on. The screen is found on the model itself, so it fits every television and every size.
import * as T from 'three'; import { poly, inside } from './geom.js'; import { CAP, VS } from './efecte2.js';
const FEL = { program: -1, peisaj: 0, meci: 1, stiri: 2, film: 3, desene: 4, toate: 5 };
const SCENE = `uniform float fel, f0, asp; float hs(float n) { return fract(sin(n * 78.233 + 1.7) * 43758.5453); }
float care(float s) { return fel > -.5 ? fel : floor(hs(floor(s / 6.) + f0) * 4.999); }
vec3 ton(float c) { return c < .5 ? vec3(.62, .6, .55) : c < 1.5 ? vec3(.3, .72, .38) : c < 2.5 ? vec3(.35, .5, .95) : c < 3.5 ? vec3(.8, .5, .28) : vec3(.9, .6, .75); }`;
const ECRAN = CAP + SCENE + `
vec3 peisaj(vec2 p, float s) { vec3 c = mix(vec3(1., .66, .36), vec3(.2, .44, .82), smoothstep(.35, 1., p.y)); vec2 q = p - vec2(asp * .7 - s * .02, .72); c += vec3(1., .85, .5) * (smoothstep(.1, .085, length(q)) + .35 * exp(-length(q) * 5.));
  for (int i = 0; i < 3; i++) { float f = float(i), h = .46 - f * .13 + .07 * sin(p.x * (2.3 + f * 1.7) + s * (.12 + .22 * f) + f * 2.1) + .02 * sin(p.x * 9. + s * (.3 + .4 * f)); c = mix(c, mix(vec3(.3, .4, .5), vec3(.07, .24, .11), f * .5), smoothstep(.006, -.006, p.y - h)); } return c; }
vec3 meci(vec2 p, float s) { float d = s * .1 + .35 * sin(s * .5); vec3 c = mix(vec3(.13, .47, .18), vec3(.18, .56, .22), step(.5, fract((p.x + d) * 1.7))); float x = p.x + d - asp * .5 - .35, l = max(smoothstep(.012, .006, abs(x)), smoothstep(.012, .006, abs(length(vec2(x, (p.y - .5) * 1.25)) - .24))); l = max(l, smoothstep(.012, .006, min(abs(p.y - .07), abs(p.y - .93)))); c = mix(c, vec3(.92), l * .8);
  for (int i = 0; i < 10; i++) { float f = float(i), a = hs(f + f0); vec2 q = vec2(asp * hs(f * 3. + 1.) + .16 * sin(s * (.7 + a) + f), .14 + .72 * hs(f * 5. + 2.) + .07 * cos(s * (.9 + a) + f * 2.)); c = mix(c, vec3(.05, .16, .07), .6 * smoothstep(.05, .02, length((p - q + vec2(.012, .03)) * vec2(1., 2.)))); c = mix(c, i < 5 ? vec3(.92, .16, .14) : vec3(.95, .95, 1.), smoothstep(.032, .024, length((p - q) * vec2(1.5, .8)))); }
  c = mix(c, vec3(1.), smoothstep(.016, .01, length(p - vec2(asp * (.5 + .34 * sin(s * .9)), .5 + .3 * sin(s * 1.7))))); return mix(c, vec3(.06, .09, .2), step(p.x, asp * .26) * step(.86, p.y)); }
vec3 stiri(vec2 p, float s) { vec3 c = mix(vec3(.05, .12, .34), vec3(.12, .4, .8), p.y); c += .16 * smoothstep(.42, .5, abs(fract((p.x + p.y * .5) * 1.4 - s * .05) - .5)); c = mix(c, vec3(.75, .87, 1.), .5 * step(abs(p.x - asp * .74), asp * .17) * step(abs(p.y - .63), .19) * (.5 + .5 * sin(p.x * 14. + s) * sin(p.y * 17. - s * .7)));
  float n = .008 * sin(s * 2.3), hx = p.x - asp * .33 - n; float um = smoothstep(.01, -.01, length(vec2(hx / .23, (p.y - .1) / .36)) - 1.), cap = smoothstep(.01, -.01, length(vec2(hx / .085, (p.y - .59 - n * .6) / .12)) - 1.), par = smoothstep(.01, -.01, length(vec2(hx / .096, (p.y - .64 - n * .6) / .1)) - 1.); c = mix(c, vec3(.13, .14, .2), um); c = mix(c, vec3(.9), um * smoothstep(.03, .02, abs(hx)) * step(p.y, .46)); c = mix(c, vec3(.24, .15, .1), par); c = mix(c, vec3(.88, .67, .54), cap * step(p.y, .665)); c = mix(c, vec3(.55, .2, .2), smoothstep(.022, .015, length(vec2(hx, (p.y - .53) * (2.6 - 1.4 * abs(sin(s * 7.)))))));
  if (p.y < .2) { c = p.y > .1 ? vec3(.78, .1, .12) : vec3(.95); float r = p.y > .1 ? 0. : s * .12, x = (p.x + r) * 9., w = step(.18, fract(x * 1.6)) * step(.25, hs(floor(x) + 3.)); vec3 k = p.y > .1 ? vec3(1.) : vec3(.12); if (p.y > .1 ? p.y > .13 && p.y < .17 && p.x > asp * .06 && p.x < asp * .7 : p.y > .035 && p.y < .07) c = mix(c, k, w); } return c; }
vec3 film(vec2 p, float s) { vec3 c = mix(vec3(.1, .06, .1), vec3(.32, .16, .1), p.y * .8); for (int i = 0; i < 9; i++) { float f = float(i), r = .07 + .1 * hs(f + 4.); vec2 q = vec2(mod(asp * hs(f * 2.) + s * (.03 + .05 * hs(f)), asp + .4) - .2, .2 + .6 * hs(f * 7. + 1.)); float d = length(p - q); c += mix(vec3(1., .6, .25), vec3(.4, .6, 1.), step(.65, hs(f * 9.))) * (.3 * smoothstep(r, r * .85, d) + .12 * smoothstep(r * .25, 0., abs(d - r))) * (.7 + .3 * sin(s + f)); }
  float hx = p.x - asp * (.42 + .1 * sin(s * .25)); float um = smoothstep(.02, -.01, length(vec2(hx / .2, (p.y - .08) / .4)) - 1.) + smoothstep(.02, -.01, length(vec2(hx / .085, (p.y - .56) / .12)) - 1.); c = mix(c, vec3(.04, .03, .05), min(1., um)); return c * step(.11, p.y) * step(p.y, .89); }
vec3 desene(vec2 p, float s) { vec2 q = p - vec2(asp * .5, .42); float a = atan(q.y, q.x) + s * .3; vec3 c = mix(vec3(.35, .75, 1.), vec3(.55, .87, 1.), step(.5, fract(a * 1.273))); c = mix(c, vec3(.42, .8, .35), step(p.y, .2 + .05 * sin(p.x * 5. + s * 1.4))); float b = abs(sin(s * 2.4)), x = asp * (.5 + .3 * sin(s * .7)); vec2 z = p - vec2(x, .32 + .34 * b); z.y *= 1. + .25 * smoothstep(.25, 0., b); c = mix(c, vec3(.1), smoothstep(.17, .163, length(z))); c = mix(c, vec3(1., .78, .15), smoothstep(.157, .15, length(z))); for (int i = -1; i < 2; i += 2) { vec2 e = z - vec2(.055 * float(i), .035); c = mix(c, vec3(1.), smoothstep(.042, .036, length(e))); c = mix(c, vec3(.08), smoothstep(.02, .015, length(e - vec2(.012 * sin(s), 0.)))); } return mix(c, vec3(.8, .15, .2), step(length(z - vec2(0., -.03)), .085) * step(z.y, -.05)); }
void main() { float s = t + f0 * 7., c = care(s); vec2 p = vec2(v.x * asp, v.y); vec3 q; float m = 0.;
  if (fel > 4.5) { // all of them together: two on the upper row, three on the lower one, thin black lines between
    float sus = step(.42, v.y), n = mix(3., 2., sus), i = floor(v.x * n), a = asp / n / (sus > .5 ? .58 : .42); vec2 z = vec2(fract(v.x * n), sus > .5 ? (v.y - .42) / .58 : v.y / .42); c = sus > .5 ? i + 1. : i < .5 ? 0. : i + 2.; p = vec2(z.x * asp, z.y); if (a < asp * .75) p.x = (z.x - .5) * a + asp * .5; vec2 l = min(z, 1. - z); m = step(min(l.x * a, l.y), .018); }
  q = c < .5 ? peisaj(p, s) : c < 1.5 ? meci(p, s) : c < 2.5 ? stiri(p, s) : c < 3.5 ? film(p, s) : desene(p, s); q *= 1. - m;
  if (ascuns() < .5) discard; vec2 e = min(v, 1. - v); gl_FragColor = vec4(q * (.82 + .18 * smoothstep(0., .12, min(e.x, e.y))), 1.); }`;
// the light it throws: the colour of the picture, never a flash
const LUCE = CAP + SCENE + 'void main() { float s = t + f0 * 7.; vec3 c = fel > 4.5 ? vec3(.62, .62, .6) : ton(care(s)); vec2 q = vec2((v.x - .5) * 2., 1. - v.y); float o = smoothstep(1., .15, length(q * vec2(.95 / (.45 + .55 * q.y), 1.))) * .34 * (.86 + .1 * sin(s * 1.7) + .04 * sin(s * 5.3)) * smoothstep(0., .06, q.y) * k * ascuns(); if (o < .004) discard; gl_FragColor = vec4(c, o); }';

// where the glass is: rays from the front, on a grid; what lies as deep as the middle belongs to the screen. [x, y, w, h, z] in the axes of the model
function sticla(p, [w, h]) {
  p.updateWorldMatrix(true, true); const r = new T.Raycaster(), a = new T.Vector3(), b = new T.Vector3(), N = 61, M = 41, Z = [], M0 = p.matrixWorld, inv = M0.clone().invert(); b.set(0, 0, -1).transformDirection(M0);
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { a.set(((i + .5) / N - .5) * w, (j + .5) / M * h, 3).applyMatrix4(M0); r.set(a, b); const q = r.intersectObject(p, true).find(q => !q.object.userData.ecran); Z.push(q ? q.point.clone().applyMatrix4(inv).z : null) }
  const mij = Z.filter((z, k) => z !== null && Math.abs(k % N - N / 2) < N * .25 && Math.abs((k / N | 0) - M * .55) < M * .2).sort((x, y) => x - y), z0 = mij[mij.length >> 1]; if (z0 === undefined) return null;
  const e = Z.map(z => z !== null && Math.abs(z - z0) < .02), col = [...Array(N)].map((_, i) => [...Array(M)].filter((_, j) => e[j * N + i]).length), rand = [...Array(M)].map((_, j) => [...Array(N)].filter((_, i) => e[j * N + i]).length), lim = (L, n) => { const m = Math.max(...L) * .7, I = L.map((v, i) => v >= m ? i : -1).filter(i => i >= 0); return [I[0] / n, (I.at(-1) + 1) / n] };
  const [x0, x1] = lim(col, N), [y0, y1] = lim(rand, M), m = .006; return [((x0 + x1) / 2 - .5) * w, (y0 + y1) / 2 * h, (x1 - x0) * w - 2 * m, (y1 - y0) * h - 2 * m, Math.max(...Z.filter((z, k) => e[k]))]
}
const plase = p => { let n = 0; p.traverse(o => { if (o.isMesh) n += o.geometry.attributes.position?.count || 0 }); return n };
export class Ecrane {
  constructor(fx) { this.fx = fx; this.L = new Map() }
  // L: the devices of the scene that are switched on and have a screen
  pune(L) {
    const { fx } = this, s = fx.o.tv; for (const [o, q] of this.L) if (!L.includes(o) || q.userData.ch !== this.#cheia(o, s)) this.#scoate(o); if (s === 'fara') return false;
    for (const o of L) if (!this.L.has(o)) { const g = this.#fa(o, s); if (g) { g.userData.ch = this.#cheia(o, s); this.L.set(o, g) } } return this.L.size > 0
  }
  #cheia(o, s) { return [s, fx0(this.fx), plase(o.p), o.s?.join()].join() }
  #scoate(o) { const g = this.L.get(o); this.L.delete(o); g?.parent?.remove(g); g?.traverse(x => { x.geometry?.dispose(); x.material?.dispose() }) }
  #fa(o, s) {
    const K = this.fx.casa, q = o.i.poz && o.s?.[1] ? sticla(o.p, o.s) : null; if (!q || q[2] < .05 || q[3] < .05) return null; const g = new T.Group(); g.position.copy(o.p.position); g.rotation.copy(o.p.rotation); let f0 = 0; for (const c of String(o.i.key || o.i.id)) f0 = (f0 * 31 + c.charCodeAt(0)) % 97;
    const U = () => ({ fel: { value: FEL[s] ?? -1 }, f0: { value: f0 }, asp: { value: q[2] / q[3] } }), pune = (geo, fs, ord) => { const m = new T.Mesh(geo, this.fx.mat(fs, VS, ['#000', '#fff'], U())); m.userData.ecran = 1; m.raycast = () => { }; if (K.real) m.layers.set(1); m.renderOrder = ord; m.frustumCulled = false; g.add(m); return m };
    if (s !== 'lumina') pune(new T.PlaneGeometry(q[2], q[3]), ECRAN, 3).position.set(q[0], q[1], q[4] + .012);
    // as far as the wall in front of it
    const c = K.cam[o.i.room], P = c && poly(c), a = o.p.rotation.y, d = [Math.sin(a), Math.cos(a)], w = Math.max(1.2, q[2] * 1.9); let l = .3; if (P) while (l < 2.2 && inside(P, o.g.position.x + d[0] * (l + .1), o.g.position.z + d[1] * (l + .1))) l += .1;
    const f = pune(new T.PlaneGeometry(w, l), LUCE, 2); f.material.blending = T.AdditiveBlending; f.rotation.x = -Math.PI / 2; f.position.set(q[0], .1 - o.p.position.y, l / 2 + .02); o.g.add(g); return g
  }
  uita() { for (const o of [...this.L.keys()]) this.#scoate(o) }
}
const fx0 = fx => fx.o.putere;
