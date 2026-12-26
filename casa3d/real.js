// "Fotorealist" graphics: physical materials, lamps that light only their own room, daylight by the hour, and a still image
// that refines itself: many frames with moved sun, sky and pixel offsets are averaged, which gives soft shadows and clean edges.
import * as T from 'three'; import { RoomEnvironment } from './RoomEnvironment.js'; import { PIATRA, DALA, poza, dale } from './dale.js';
export const stare = { real: false, ready: null }; const tl = new T.TextureLoader(), tex = new Map();
const T1 = (n, srgb) => { const k = n; if (!tex.has(k)) { const t = tl.load(`./real/t/${n}.webp`, () => stare.ready?.()); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; tex.set(k, t) } return tex.get(k) };
const cu = (n, q, srgb) => { const k = n + '@' + q; if (!tex.has(k)) { const s = T1(n, srgb), t = new T.Texture(); t.source = s.source; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = s.colorSpace; t.repeat.set(1 / q, 1 / q); const go = () => { if (s.image) { t.needsUpdate = true; stare.ready?.() } else setTimeout(go, 60) }; go(); tex.set(k, t) } return tex.get(k) }; // same picture, other scale: one copy in memory
// ---- lamps: up to 16, each clipped to the box of its room, so light never leaks through a wall
export const NL = 16, U = { uLp: { value: Array.from({ length: NL }, () => new T.Vector3()) }, uLc: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLb: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLy: { value: Array.from({ length: NL }, () => new T.Vector2()) }, uInv: { value: new T.Matrix4() } };
const GL0 = `\nuniform vec3 uLp[${NL}]; uniform vec4 uLc[${NL}]; uniform vec4 uLb[${NL}]; uniform vec2 uLy[${NL}]; uniform mat4 uInv;\n`;
const GL1 = `
{ vec3 wp = (uInv * vec4(-vViewPosition, 1.)).xyz; IncidentLight q;
  for (int i = 0; i < ${NL}; i++) { if (uLc[i].w <= 0.) continue; vec4 b = uLb[i]; if (wp.x < b.x || wp.x > b.z || wp.z < b.y || wp.z > b.w || wp.y < uLy[i].x || wp.y > uLy[i].y) continue;
    vec3 d = (viewMatrix * vec4(uLp[i], 1.)).xyz - geometryPosition; float r = dot(d, d); q.direction = normalize(d); q.color = uLc[i].rgb / (r + .35); q.visible = true;
    RE_Direct(q, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    reflectedLight.indirectDiffuse += uLc[i].rgb * .045 * material.diffuseColor; } }
#include <lights_fragment_end>`;
export function clip(m) { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + GL0).replace('#include <lights_fragment_end>', GL1) }; m.customProgramCacheKey = () => 'lampi'; return m }
// o: r roughness, m metalness, t texture name, q tile size in metres; the rest goes to the material
export function mat(c, { r = .62, m = 0, t, q = 1, n = 1, ...o } = {}) { if (!stare.real) return aprinde(new T.MeshLambertMaterial({ color: c === '#ffffff' && t === 'stejar' ? '#b58a62' : c, ...o }), c); const x = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }); if (t) { x.map = cu(t + '_c', q, 1); x.normalMap = cu(t + '_n', q); x.normalScale.setScalar(n); if (r === .62) { x.roughnessMap = cu(t + '_r', q); x.roughness = 1 } } return aprinde(clip(x), c) }
export const PODELE = { parchet: ['Parchet stejar', '#ffffff', 2], spic: ['Parchet spic', '#ffffff', 1.6], gresie: ['Gresie', '#ffffff', 1.2], beton: ['Beton', '#d8d4cf', 2.4], mocheta: ['Mochetă', '#a8a097', .5], iarba: ['Iarbă', '#b9c9a0', 2.6], pavaj: ['Pavaj', '#ffffff', 1.2], pietris: ['Pietriș', '#ffffff', 1], asfalt: ['Asfalt', '#5a5a5c', 2.6], lemn: ['Lemn de exterior', '#a98a6c', 1.6], ...Object.fromEntries(Object.entries(PIATRA).map(([k, v]) => [k, [v[0], v[1], v[2]]])) };
// ---- walls: finish per room and for the outside. [name, default colour, tile in metres, plain colour for the simple graphics, texture]
export const PERETI = { vopsea: ['Vopsea lavabilă', '#efebe5', 1, 0, 'vopsea'], tencuiala: ['Tencuială decorativă', '#e9e2d6', 1.5, 0, 'tencuiala'], caramida: ['Cărămidă aparentă', '#ffffff', 1, '#a0624c'], caramida_v: ['Cărămidă vopsită', '#f1eee8', 1, 0, 'caramida'], piatra: ['Piatră naturală', '#ffffff', 1.2, '#9d958a'], lambriu: ['Lambriu de lemn', '#ffffff', 1, '#a87a50'], faianta: ['Faianță', '#ffffff', .6, 0, 'faianta'], beton: ['Beton aparent', '#d8d4cf', 2.4, '#aaa7a2'], tapet: ['Tapet cu dungi', '#e9e1d2', .6, 0, 'tapet'] };
export const NEON = ['#ff2bd6', '#ff0055', '#ff3d00', '#ff9100', '#ffe600', '#b6ff00', '#39ff14', '#00ffc8', '#00e5ff', '#2b6bff', '#9d2bff', '#f4fbff']; // these colours give off light, wherever they are used
export const CULORI = { 'Naturale': ['#f4f1ec', '#e9e2d6', '#d9cbb6', '#c8b79e', '#dfe3e0', '#c3cec4', '#8fa395', '#cfdbe4', '#8ea9bd', '#48617a', '#e8cfc4', '#c98f78', '#a9543f', '#d9b45a', '#8d8790', '#3f3d42'], 'Nuanțate': ['#f3d9d2', '#f6e3c5', '#f4efc6', '#dcead0', '#cfe6df', '#d2e4ef', '#d6d8ee', '#e6d8ea', '#cbb8a9', '#a7b5a0', '#8fa3ad', '#b49aa6'], 'Vii': ['#e53935', '#f4511e', '#fb8c00', '#fdd835', '#7cb342', '#00897b', '#039be5', '#3949ab', '#8e24aa', '#d81b60'], 'Neon, care luminează': NEON };
const lum = new Set(NEON); export const aprinde = (m, c, k = 1) => { if (lum.has(c) && m.emissive) { m.emissive.set(c); m.emissiveIntensity = (stare.real ? 1 : .65) * k; if (stare.real) m.color.multiplyScalar(.3) } return m };
// The texture runs along the wall in metres, so bricks keep their size and line up from piece to piece.
export function matPerete(f, o = {}) {
  const k = PERETI[f?.m] ? f.m : 'vopsea', [, col, q, , t] = PERETI[k], c = f?.cul || col, m = k === 'caramida_v' ? mat(c, { r: .8, ...o }) : mat(c, { t: t || k, q: 1, n: k === 'vopsea' ? .35 : .9, ...o }); if (k === 'caramida_v') { m.normalMap = cu('caramida_n', 1); m.normalScale.setScalar(.8) }
  const a = m.onBeforeCompile; m.onBeforeCompile = s => { a(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
{ vec4 zw = modelMatrix * vec4(position, 1.); vec2 zd = normalize(modelMatrix[0].xz); vec2 zu = vec2(dot(zw.xz, zd), zw.y) / ${q.toFixed(3)};
#ifdef USE_MAP
vMapUv = zu;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv = zu;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv = zu;
#endif
}`) }; m.customProgramCacheKey = () => 'zid' + q; return m
}
const n0 = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const podeaDe = c => PODELE[c.pard] ? c.pard : c.lawn ? 'iarba' : c.out ? 'lemn' : /garaj|garage|beci|subsol/.test(n0(c.nume)) ? 'beton' : /baie|toalet|bucat|tehnic|intrare|wc|dus/.test(n0(c.nume)) ? 'gresie' : 'parchet';
// the lawn melts into the background instead of ending in a cut edge
const topire = (m, [x, z, w, d]) => { const a = m.onBeforeCompile, u = { value: new T.Vector4(x + w / 2, z + d / 2, w / 2, d / 2) }; m.transparent = true; m.onBeforeCompile = s => { a(s); s.uniforms.uT = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uT;').replace('#include <opaque_fragment>', '{ vec2 e = ((uInv * vec4(-vViewPosition, 1.)).xz - uT.xy) / uT.zw; diffuseColor.a *= 1. - smoothstep(.62, .98, length(e)); }\n#include <opaque_fragment>') }; m.customProgramCacheKey = () => 'iarba'; return m };
// a floor that passes slowly from one colour to another, along its longer side
export function nuanta(m, c) { if (!c.podea2) return m; const [x, z, w, d] = c.r, A = new T.Color(c.podea || '#ffffff'), B = new T.Color(c.podea2), a = m.onBeforeCompile, k = m.customProgramCacheKey(), u = { nC: { value: B }, nD: { value: w >= d ? new T.Vector3(1 / w, 0, -x / w) : new T.Vector3(0, 1 / d, -z / d) }, nE: { value: aprinde(new T.MeshLambertMaterial(), c.podea2).emissive.clone().multiplyScalar(stare.real ? 1 : .65) } };
  m.onBeforeCompile = s => { a(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNu = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNu; uniform vec3 nC, nD, nE; float nuT() { float q = clamp(dot(vec3(vNu.xz, 1.), nD), 0., 1.); return q * q * (3. - 2. * q); }').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), nC / max(diffuse, vec3(.004)), nuT());').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, nE, nuT());') }; m.customProgramCacheKey = () => 'nuanta' + k; return m }
export function matPodea(c) { const k = podeaDe(c); if (PIATRA[k]) { const d = { ...DALA, ...c.dala }; return nuanta(dale(mat(c.podea || '#dcdcdc', { r: .75 - .0062 * d.luciu, map: poza(k, () => stare.ready?.()) }), k, d, c.r, stare.real), c) } const [, col, q] = PODELE[k], t = { mocheta: 'panza', lemn: 'stejar', asfalt: 'beton' }[k] || k; const m = mat(c.podea || col, k === 'iarba' ? { t, q, n: .5, r: .97 } : { t, q, n: .8 }); /* grass without shine: tiny highlights were flickering */ return c.lawn ? topire(m, c.r) : nuanta(m, c) }

// ---- daylight. Position for the middle of Romania; good enough for light and shadow, and tells nothing about the house.
export function soare(date, mod) {
  if (mod === 'zi') return { az: 2.5, el: .82 }; if (mod === 'seara') return { az: 4.4, el: -.2 };
  const r = Math.PI / 180, d = (date - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + .98560028 * d) * r, L = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const h = (280.46061837 + 360.98564736629 * d + 25) * r - ra, la = 45.9 * r, el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h)); return { az: Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(h)), el }
}
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r };
export class Cadru {
  constructor(R, S) {
    this.R = R; this.S = S; this.n = 0; this.N = 48; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.autoClear = false;
    const pm = new T.PMREMGenerator(R); this.env = pm.fromScene(new RoomEnvironment(), .03); S.environment = this.env.texture; pm.dispose();
    const L = (s, i) => { const l = new T.DirectionalLight('#fff', i); l.castShadow = true; l.shadow.mapSize.set(s, s); l.shadow.bias = -.0006; l.shadow.normalBias = .03; S.add(l, l.target); return l }; this.sun = L(2048, 3); this.sky = L(1024, 1.5);
    const o = { type: T.HalfFloatType, depthBuffer: true, samples: 4 }; this.a = new T.WebGLRenderTarget(4, 4, { ...o, depthTexture: new T.DepthTexture(4, 4) }); /* what is laid over the picture uses this depth to hide behind furniture and walls */ this.b = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }); this.d = this.b.clone(); this.moale = false; // b: image being refined, d: last finished one
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.q); this.qc = new T.Camera(); const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    this.mix = new T.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(24.)), k); }', transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.out = new T.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: null }, k: { value: 1 }, s: { value: 0 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform sampler2D d; uniform float k; uniform float s; varying vec2 v; void main(){ vec2 c = v - .5; vec3 q = mix(texture2D(d, v).rgb, texture2D(t, v).rgb, k) * (1. - .35 * dot(c, c)); q = mix(q, mix(vec3(dot(q, vec3(.3, .6, .1))), q, .35) * .16 + vec3(.012, .011, .014), s); gl_FragColor = vec4(q, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', depthTest: false, depthWrite: false });
    this.zi({ az: 2.5, el: .8 })
  }
  size(w, h, pr) { this.a.setSize(w * pr | 0, h * pr | 0); this.b.setSize(w * pr | 0, h * pr | 0); this.d.setSize(w * pr | 0, h * pr | 0); this.w = w; this.h = h; this.n = 0; this.moale = false }
  // Start the picture again. While the camera moves (tare) only the first sample is shown, always lit the same way. Once it stands still,
  // that image (or the finished one, if just a value changed) stays on screen and melts once into the refined one. The average of the
  // first few samples is never shown bare: its shadows still jump, and on a slow phone that was the flicker.
  #k() { const k = this.moale ? Math.min(1, Math.max(0, (this.n - 8) / (this.N - 10))) : 1; return k * k * (3 - 2 * k) }
  #pastreaza() { const R = this.R; this.q.material = this.mix; this.mix.uniforms.t.value = this.b.texture; this.mix.uniforms.k.value = this.#k(); R.setRenderTarget(this.d); R.render(this.qs, this.qc); R.setRenderTarget(null); this.moale = true }
  reia(tare) { if (tare) this.moale = false; else if (this.n && this.#k() > 0) this.#pastreaza(); this.n = 0 }
  // centre and radius of what the light must cover
  incadrare(c, r) { this.c = c; this.r = r; for (const l of [this.sun, this.sky]) { const k = l.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = .1; k.far = r * 4; k.updateProjectionMatrix() } }
  zi({ az, el }) { // night keeps a little cool light, so the plan stays readable
    const d = T.MathUtils.smoothstep(el, -.12, .35), a = T.MathUtils.smoothstep(el, -.02, .3); this.az = az; this.el = Math.max(el, .16); this.z = d; this.sun.intensity = 3.4 * a; this.sun.color.setRGB(1, .72 + .23 * a, .42 + .42 * a); this.sky.intensity = .42 + 1.5 * d; this.sky.color.setRGB(.55 + .4 * d, .68 + .29 * d, 1); this.S.environmentIntensity = .14 + .33 * d }
  // one more sample of the still image; false = finished. sharp = icons and names, drawn on top and never averaged
  pas(C, view, sus) {
    const R = this.R, i = this.n; if (i < this.N) {
      if (i === 1 && !this.moale) this.#pastreaza();
      const jx = i ? hal(i, 2) - .5 : 0, jy = i ? hal(i, 3) - .5 : 0, c = this.c || new T.Vector3(), r = this.r || 12; C.setViewOffset(view.w, view.h, view.x + jx, view.y + jy, view.w, view.h); C.updateMatrixWorld(); U.uInv.value.copy(C.matrixWorld);
      const az = this.az + (hal(i, 5) - .5) * .07, el = this.el + (hal(i, 7) - .5) * .06; this.sun.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(r * 2).add(c); this.sun.target.position.copy(c);
      const u = i ? hal(i, 2) : .06, f = i ? hal(i, 3) * 6.2832 : .8, s = Math.sqrt(u) * .94; this.sky.position.set(Math.cos(f) * s, Math.sqrt(1 - s * s), Math.sin(f) * s).multiplyScalar(r * 2).add(c); this.sky.target.position.copy(c);
      C.layers.set(0); R.setRenderTarget(this.a); R.clear(); R.render(this.S, C);
      this.q.material = this.mix; this.mix.uniforms.t.value = this.a.texture; this.mix.uniforms.k.value = 1 / (i + 1); R.setRenderTarget(this.b); if (!i) R.clear(); R.render(this.qs, this.qc); R.setRenderTarget(null); this.n++; C.setViewOffset(view.w, view.h, view.x, view.y, view.w, view.h)
    } else if (!sus) return false;
    this.q.material = this.out; this.out.uniforms.t.value = this.b.texture; this.out.uniforms.d.value = this.d.texture; this.out.uniforms.k.value = this.#k(); this.out.uniforms.s.value = this.stins || 0; R.setRenderTarget(null); R.clear(); R.render(this.qs, this.qc); const bg = this.S.background, sh = R.shadowMap.enabled; this.S.background = null; C.layers.set(1); R.shadowMap.autoUpdate = false; if (!this.faraSus) R.render(this.S, C); R.shadowMap.autoUpdate = true; this.S.background = bg; C.layers.set(0); return true
  }
  free() { this.a.dispose(); this.b.dispose(); this.d.dispose(); this.env.dispose(); this.out.dispose(); this.mix.dispose() }
}
