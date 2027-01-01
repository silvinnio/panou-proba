// Exact light: once the house stands still, rays are followed from every point of the picture (sky, sun, lamps, colour thrown from
// wall to wall) and the result melts in over the quick picture. The quick picture still gives the edges, textures, glass and the sun
// that falls directly; the rays give all the rest, so nothing has to be prepared in advance.
import * as T from 'three'; import { MeshBVH, MeshBVHUniformStruct, SAH, bvh_struct_definitions, common_functions } from './bvh.min.js'; import { U, NL } from './real.js';
const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', med = new Map(), c1 = typeof document === 'object' ? document.createElement('canvas') : null; if (c1) c1.width = c1.height = 8;
// mean colour of a picture, linear: what a wall or a cloth throws back is the mean of its texture
function mediu(t) { const im = t?.image; if (!im || !im.width) return [1, 1, 1]; const k = t.source.uuid; if (med.has(k)) return med.get(k); let r = [1, 1, 1]; try { const g = c1.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 8, 8); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data, l = x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; let s = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; n += a; for (let j = 0; j < 3; j++) s[j] += l(d[i + j]) * a } if (n) r = s.map(x => x / n) } catch { /* a picture from elsewhere cannot be read */ } med.set(k, r); return r }
const vizibil = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true };
const faraRaze = o => { for (let p = o; p; p = p.parent) if (p.userData.lampa) return true; return false };

const RAZE = `${common_functions}\n${bvh_struct_definitions}
uniform BVH bvh; uniform sampler2D cul; bool spate = false; // spate: the last hit was the back of a surface
bool cutie(vec3 o, vec3 inv, uint n, float lim, out float d) { vec3 a = (texelFetch1D(bvh.bvhBounds, n * 2u).xyz - o) * inv, b = (texelFetch1D(bvh.bvhBounds, n * 2u + 1u).xyz - o) * inv, m = min(a, b), M = max(a, b); d = max(max(m.x, m.y), max(m.z, 0.)); return min(min(M.x, M.y), M.z) >= d && d < lim; }
// nearest hit closer than lim; with orice = true it stops at the first one found
bool raza(vec3 o, vec3 d, float lim, bool orice, out float dist, out vec3 nor, out uint vf) {
  vec3 inv = 1. / (d + vec3(equal(d, vec3(0.))) * 1e-9); uint st[40]; int p = 0; st[0] = 0u; bool g = false; float q; dist = lim; nor = vec3(0., 1., 0.); vf = 0u;
  while (p > -1 && p < 39) { uint n = st[p--]; if (!cutie(o, inv, n, dist, q)) continue; uvec2 f = uTexelFetch1D(bvh.bvhContents, n).xy;
    if ((f.x & 0xffff0000u) != 0u) { uint c = f.x & 0xffffu; for (uint i = f.y; i < f.y + c; i++) { uvec3 k = uTexelFetch1D(bvh.index, i).xyz; vec3 a = texelFetch1D(bvh.position, k.x).xyz, e = texelFetch1D(bvh.position, k.y).xyz - a, h = texelFetch1D(bvh.position, k.z).xyz - a, x = cross(e, h); float t = -dot(d, x); if (abs(t) < 1e-12) continue; t = 1. / t; vec3 s = o - a, y = cross(s, d); float u = dot(h, y) * t, w = -dot(e, y) * t, l = dot(s, x) * t; if (u < 0. || w < 0. || u + w > 1. || l <= 0. || l >= dist) continue; if (l < .8 && dot(x, d) > 0.) { float c = texelFetch1D(cul, k.x).a; if (c > .989 && c < .995) continue; } g = true; dist = l; nor = x; vf = k.x; if (orice) return true; } }
    else { uint a = n + 1u, b = n + f.y; bool s = d[f.x & 0xffffu] >= 0.; st[++p] = s ? b : a; st[++p] = s ? a : b; } }
  if (g) { spate = dot(nor, d) > 0.; nor = normalize(spate ? -nor : nor); } return g; }`;

export class Exact {
  constructor(R, S) {
    this.R = R; this.S = S; this.n = 0; this.N = 96; this.amb = new T.AmbientLight('#fff', 0); S.add(this.amb); this.sig = ''; this.scara = .42; this.parte = .12; this.y = 0;
    const F = T.FloatType, H = T.HalfFloatType, rt = (t, o) => new T.WebGLRenderTarget(4, 4, { type: t, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, ...o });
    this.g = rt(F); this.e = rt(R.getContext().getExtension('EXT_float_blend') ? F : H); this.f = [rt(H), rt(H)]; this.a = rt(H); this.al = rt(H); this.o = rt(H, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.z = new T.WebGLRenderTarget(4, 4, { type: H, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.q); this.qc = new T.Camera();
    const m = (u, f, o) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...o }), M4 = () => new T.Matrix4(), V = () => new T.Vector3();
    // place and direction of every point, in metres of the house
    this.mN = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying vec3 w; void main(){ vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, w - cameraPosition) > 0.) n = -n; gl_FragColor = vec4(n, 1.); }', toneMapped: false });
    this.mG = m({ z: null, nr: null, I: M4(), cam: V() }, `uniform highp sampler2D z; uniform sampler2D nr; uniform mat4 I; uniform vec3 cam; varying vec2 v; void main() { ivec2 S = textureSize(z, 0), p = min(ivec2(v * vec2(S)), S - 1); float d = texelFetch(z, p, 0).x; if (d >= 1.) { gl_FragColor = vec4(0.); return; } vec4 q = I * vec4(vec3((vec2(p) + .5) / vec2(S), d) * 2. - 1., 1.); gl_FragColor = vec4(normalize(texelFetch(nr, p, 0).xyz), distance(q.xyz / q.w, cam)); }`);
    this.mE = m({ g: null, bvh: new MeshBVHUniformStruct(), cul: null, I: M4(), cam: V(), s: 0, sd: V(), sc: V(), cer: V(), cerJ: V(), mn: V(), nl: 0, lp: Array.from({ length: NL }, V), lc: Array.from({ length: NL }, V) }, `${RAZE}
      #ifdef PUNCTE
uniform sampler2D gp;
#endif
uniform sampler2D g; uniform mat4 I; uniform vec3 cam, sd, sc, cer, cerJ, mn; uniform int s, nl; uniform vec3 lp[${NL}], lc[${NL}]; varying vec2 v;
      uint sem; float al() { sem = sem * 747796405u + 2891336453u; uint w = ((sem >> ((sem >> 28u) + 4u)) ^ sem) * 277803737u; return float((w >> 22u) ^ w) * 2.3283064365e-10; }
      int dim; float ur() { float h = al(); dim++; return fract(h + float(s) * fract(float(dim) * .7548776662 + .6180339887)); } // same start for every sample of a pixel, moved by a fixed step: the samples spread evenly
      vec3 cos1(vec3 n) { float u = ur() * 2. - 1., w = ur() * 6.2831853, l = sqrt(max(0., 1. - u * u)); return normalize(n + .9995 * vec3(l * cos(w), l * sin(w), u)); }
      vec3 cerul(vec3 d) { return mix(cerJ, cer, smoothstep(-.15, .35, d.y)); }
      float t0; vec3 n0; uint f0;
      vec3 lampi(vec3 p, vec3 n) { if (nl == 0) return vec3(0.); float w[${NL}], S = 0.; for (int i = 0; i < nl; i++) { vec3 d = lp[i] - p; float r = dot(d, d), c = max(dot(d, n), 0.) / sqrt(r + 1e-6); w[i] = c * max(lc[i].r, max(lc[i].g, lc[i].b)) / (r + .35); S += w[i]; } if (S <= 1e-6) return vec3(0.);
        float a = ur() * S; int k = nl - 1; for (int i = 0; i < nl; i++) { a -= w[i]; if (a <= 0.) { k = i; break; } } if (w[k] <= 0.) return vec3(0.);
        float u = ur() * 2. - 1., z = ur() * 6.2831853, l = sqrt(1. - u * u); vec3 d = lp[k] + .07 * vec3(l * cos(z), u, l * sin(z)) - p; float L = length(d); d /= L; if (dot(d, n) <= 0. || raza(p, d, L - .09, true, t0, n0, f0)) return vec3(0.); return lc[k] / max(lc[k].r, max(lc[k].g, lc[k].b)) * S; }
      vec3 soare(vec3 p, vec3 n) { float c = dot(sd, n); if (c <= 0. || sc.r <= 0. || raza(p, sd, 80., true, t0, n0, f0)) return vec3(0.); return sc * c; }
      void main() { ivec2 px = ivec2(gl_FragCoord.xy); vec4 G = texelFetch(g, px, 0); if (G.w <= 0.) { gl_FragColor = vec4(0.); return; } sem = uint(px.x) * 1973u + uint(px.y) * 9277u * 65537u + 26699u; al(); dim = 0;
#ifdef PUNCTE
        vec3 n = G.xyz, p = texelFetch(gp, px, 0).xyz + n * .006; float asc = 0.;
#else
        vec4 q = I * vec4(v * 2. - 1., 1., 1.); vec3 n = G.xyz, p = cam + normalize(q.xyz / q.w - cam) * G.w + n * (.004 + G.w * .0006);
#endif
        vec3 E = lampi(p, n), k = vec3(3.14159265); // irradiance: what reaches the point, before its own colour
        for (int b = 0; b < SALT; b++) { vec3 d = cos1(n); float t; vec3 m; uint f; bool h = raza(p, d, 90., false, t, m, f); if (b == 0) E += k * mn * (h ? smoothstep(0., 1.8, t) : 1.); if (!h) { E += k * cerul(d); break; }
#ifdef PUNCTE
          if (b == 0 && spate && t < .6) asc = 1.;
#endif
          vec4 c = texelFetch1D(cul, f); p += d * t + m * .003; n = m; if (c.a < .99) { E += k * c.rgb * (c.a * 6.); break; } k *= c.rgb; E += k * (soare(p, n) + lampi(p, n)) * .31830989; if (b == SALT - 1) E += k * cer * .12; }
#ifdef PUNCTE
        gl_FragColor = vec4(min(E, vec3(40.)), asc);
#else
        gl_FragColor = vec4(min(E, vec3(40.)), 1.);
#endif
      }`, { defines: { SALT: 3 } });
    this.mM = m({ t: null, k: 1 }, 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(24.)), k); }', { transparent: true });
    this.mE.transparent = true; // blended into the mean of the samples: alpha comes from `opac`
    this.mE.blending = T.CustomBlending; this.mE.blendSrc = T.ConstantAlphaFactor; this.mE.blendDst = T.OneMinusConstantAlphaFactor;
    // grain is smoothed only along the same surface, with less and less reach as samples add up
    const VEC = `float vecin(vec4 A, vec3 pa, vec4 B, vec3 pb, float r) { if (B.w <= 0.) return 0.; float h = abs(dot(pb - pa, A.xyz)); return pow(max(dot(A.xyz, B.xyz), 0.), 24.) * exp(-h / (.004 + r)); }`;
    const LOC = 'uniform mat4 I; uniform vec3 cam; vec3 pct(vec2 u, float d) { vec4 q = I * vec4(u * 2. - 1., 1., 1.); return cam + normalize(q.xyz / q.w - cam) * d; }';
    this.mF = m({ t: null, g: null, I: M4(), cam: V(), pas: 1, r: .02 }, `uniform sampler2D t, g; uniform int pas; uniform float r; varying vec2 v; ${LOC} ${VEC}
      void main() { ivec2 p = ivec2(gl_FragCoord.xy), M = textureSize(g, 0); vec4 A = texelFetch(g, p, 0); if (A.w <= 0.) { gl_FragColor = vec4(0.); return; } vec3 pa = pct(v, A.w), S = vec3(0.); float W = 0.;
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { ivec2 u = p + ivec2(x, y) * pas; if (any(lessThan(u, ivec2(0))) || any(greaterThanEqual(u, M))) continue; vec4 B = texelFetch(g, u, 0); float w = exp(-float(x * x + y * y) * .4) * vecin(A, pa, B, pct((vec2(u) + .5) / vec2(M), B.w), r); S += texelFetch(t, u, 0).rgb * w; W += w; } gl_FragColor = vec4(W > 0. ? S / W : texelFetch(t, p, 0).rgb, 1.); }`);
    this.mO = m({ a: null, al: null, e: null, g: null, z: null, nr: null, IP: M4(), I: M4(), cam: V() }, `uniform sampler2D a, al, e, g, nr; uniform highp sampler2D z; uniform mat4 IP; varying vec2 v; ${LOC} ${VEC}
      vec3 l3(vec2 u) { vec4 q = IP * vec4(vec3(u, texture2D(z, u).x) * 2. - 1., 1.); return q.xyz / q.w; }
      void main() { vec3 A = texture2D(a, v).rgb; float d = texture2D(z, v).x; if (d >= 1.) { gl_FragColor = vec4(A, 1.); return; } vec3 o = l3(v), n = normalize(texture2D(nr, v).xyz);
        vec2 M = vec2(textureSize(g, 0)), f = v * M - .5; ivec2 b = ivec2(floor(f)); vec2 r = fract(f); vec3 S = vec3(0.); float W = 0.; for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) { ivec2 u = clamp(b + ivec2(x, y), ivec2(0), ivec2(M) - 1); vec4 B = texelFetch(g, u, 0); vec2 h = vec2(x, y) - r; vec3 pb = pct((vec2(u) + .5) / M, B.w); float w = (exp(-dot(h, h) * 1.4) + 1e-4) * step(1e-6, B.w) * (vecin(vec4(n, d), o, B, pb, .01 + B.w * .001) + .02 * exp(-distance(pb, o) / (.01 + B.w * .0015)) + 1e-9); S += texelFetch(e, u, 0).rgb * w; W += w; }
        gl_FragColor = vec4(A + texture2D(al, v).rgb * (W > 0. ? S / W : vec3(0.)) * .31830989, 1.); { float y = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (y > .55) gl_FragColor.rgb *= (.55 + (y - .55) / (1. + (y - .55) * 1.1)) / y; } }`);
    this.mE.uniforms.bvh.value = this.bv = this.mE.uniforms.bvh.value
  }
  #t(m, r) { this.q.material = m; this.R.setRenderTarget(r); this.R.render(this.qs, this.qc) }
  size(w, h) { this.w = w; this.h = h; for (const t of [this.a, this.al, this.o, this.z]) t.setSize(w, h); const a = Math.max(4, w * this.scara | 0), b = Math.max(4, h * this.scara | 0); for (const t of [this.g, this.e, ...this.f]) t.setSize(a, b); this.n = 0 }
  // all that stands in the way of light, as one list of triangles with the mean colour of each surface
  aduna() {
    const L = []; let sg = ''; this.S.traverseVisible(o => { if (!o.isMesh || !o.layers.isEnabled(0)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || (m.userData.o ?? m.opacity) < .5 || faraRaze(o)) return; L.push([o, m]); const e = o.matrixWorld.elements; sg += o.geometry.id + ':' + m.id + ':' + (m.color?.getHex() || 0) + e[0].toFixed(3) + e[2].toFixed(3) + e[5].toFixed(3) + e[12].toFixed(3) + e[13].toFixed(3) + e[14].toFixed(3) + ';' });
    if (sg === this.sig) return 0; const t0 = performance.now(); this.sig = sg; let nv = 0, ni = 0; for (const [o] of L) { const p = o.geometry.attributes.position; nv += p.count; ni += o.geometry.index?.count ?? p.count }
    const P = new Float32Array(nv * 3), I = new Uint32Array(ni), wT = Math.min(4096, Math.ceil(Math.sqrt(nv))), C = new Uint8Array(4 * wT * Math.ceil(nv / wT)), v = new T.Vector3(); let a = 0, b = 0;
    const cul = m => { const k = m.map ? mediu(m.map) : [1, 1, 1], em = m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * m.emissiveIntensity > .5, c = em ? m.emissive : m.color || { r: .8, g: .8, b: .8 }, mt = em ? 1 : 1 - .3 * (m.metalness || 0); return [...[c.r, c.g, c.b].map((x, i) => Math.min(em ? 1 : .88, x * (em ? 1 : k[i]) * mt) * 255), em ? Math.min(250, m.emissiveIntensity / 6 * 255) : m.userData.o !== undefined ? 253 : 255] };
    for (const [o, m] of L) { const p = o.geometry.attributes.position, ix = o.geometry.index, M = o.matrixWorld, pune = (j, r) => { C[j * 4] = r[0]; C[j * 4 + 1] = r[1]; C[j * 4 + 2] = r[2]; C[j * 4 + 3] = r[3] }, r = cul(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); const j = a + i; P[j * 3] = v.x; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z; pune(j, r) } if (ix) for (let i = 0; i < ix.count; i++) I[b++] = ix.getX(i) + a; else for (let i = 0; i < p.count; i++) if (!m.alphaTest || !((i / 12 | 0) & 1)) I[b++] = a + i;
      if (Array.isArray(o.material)) for (const g of o.geometry.groups) { const m = o.material[g.materialIndex]; if (!m) continue; const r = cul(m); for (let i = g.start; i < g.start + g.count; i++) pune(a + (ix ? ix.getX(i) : i), r) } a += p.count }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(b < ni ? I.slice(0, b) : I, 1)); const t1 = performance.now(), B = new MeshBVH(g, { strategy: this.sah ? SAH : 0, maxLeafSize: 4, maxDepth: 38 }); const t2 = performance.now(); this.bv.updateFrom(B); this.cul?.dispose(); this.cul = new T.DataTexture(C, wT, C.length / 4 / wT); this.cul.needsUpdate = true; this.mE.uniforms.cul.value = this.cul; this.info = { tri: ni / 3, adun: t1 - t0 | 0, bvh: t2 - t1 | 0, tot: performance.now() - t0 | 0 }; return 1
  }
  // all that can change the picture, apart from the camera: when nothing did, the finished picture stays
  cheie(k) { const zi = k.sun.intensity > .01; let s = [zi ? Math.round(k.az * 20) : 0, zi ? Math.round(k.el * 20) : 0, Math.round(k.sun.intensity * 10), Math.round(k.sky.intensity * 20), k.glow].join(); /* the sun moves all day: a new picture about every ten minutes is enough */ for (let j = 0; j < NL; j++) if (U.uLc.value[j].w > 0) s += '|' + [...U.uLp.value[j].toArray(), ...U.uLc.value[j].toArray()].map(x => x.toFixed(3)); this.S.updateMatrixWorld(); this.S.traverseVisible(o => { if (!(o.isMesh || o.isSprite) || !o.layers.isEnabled(0)) return; const e = o.matrixWorld.elements; s += ';' + o.geometry.id; for (const m of Array.isArray(o.material) ? o.material : [o.material]) s += ',' + m.id + (m.color?.getHex() ?? '') + (m.emissive ? m.emissive.getHex() + '*' + m.emissiveIntensity.toFixed(2) : '') + m.opacity.toFixed(2) + (m.map?.version ?? ''); s += e[0].toFixed(3) + e[2].toFixed(3) + e[5].toFixed(3) + e[12].toFixed(3) + e[13].toFixed(3) + e[14].toFixed(3) }); return s }
  reia() { this.n = 0; this.y = 0 }
  // how much of the picture one step may trace, after how long the last steps took: as much as the phone can do and still answer a touch.
  // Steps that also draw the house again are left out of the measure, they say nothing about the rays.
  ritm(ms) { if (this.greu) return; this.ms = this.ms ? this.ms * .6 + ms * .4 : ms; if (this.ms > 34) { this.parte = Math.max(.06, this.parte * .7); this.stai = 25; this.ms = 24 } else if (this.ms < 26 && !(this.stai-- > 0)) this.parte = Math.min(4, this.parte * 1.15) }
  // one step; k = the Cadru that owns the quick picture. Returns how much of the exact picture may show (0..1)
  pas(k, C, view) {
    const R = this.R, S = this.S, i = this.n, u = this.mE.uniforms, viz = (x, y) => { C.setViewOffset(view.w, view.h, view.x + x, view.y + y, view.w, view.h); C.updateMatrixWorld(); U.uInv.value.copy(C.matrixWorld) };
    if (i === 0 && this.y === 0) { S.updateMatrixWorld(); this.aduna(); viz(0, 0); const I = new T.Matrix4().multiplyMatrices(C.matrixWorld, C.projectionMatrixInverse); C.layers.set(0); const au = R.shadowMap.autoUpdate, bg = S.background, asc = []; S.traverseVisible(o => { if (o.isSprite || o.isLine || o.isMesh && (m => m.isMeshBasicMaterial || m.isShaderMaterial || m.transparent && (m.opacity < .95 || !m.depthWrite))(Array.isArray(o.material) ? o.material[0] : o.material)) asc.push(o) }); for (const o of asc) o.visible = false;
      R.shadowMap.autoUpdate = false; S.background = null; S.overrideMaterial = this.mN; R.setRenderTarget(this.z); R.setClearColor(0, 0); R.clear(); R.render(S, C); S.overrideMaterial = null; S.background = bg; R.shadowMap.autoUpdate = au; for (const o of asc) o.visible = true; this.mG.uniforms.nr.value = this.mO.uniforms.nr.value = this.z.texture;
      this.mG.uniforms.z.value = this.mO.uniforms.z.value = this.z.depthTexture; this.mO.uniforms.IP.value.copy(I); for (const m of [this.mG, this.mE, this.mF, this.mO]) { m.uniforms.I.value.copy(I); m.uniforms.cam.value.copy(C.position).setFromMatrixPosition(C.matrixWorld) } this.#t(this.mG, this.g);
      let n = 0; const vz = new Set(); for (let j = 0; j < NL; j++) { const c = U.uLc.value[j], p = U.uLp.value[j], h = p.toArray().map(x => x.toFixed(2)).join() + [c.x, c.y, c.z].map(x => (x / Math.max(c.x, c.y, c.z, 1e-9)).toFixed(1)); if (c.w <= 0 || vz.has(h)) continue; vz.add(h); u.lp.value[n].copy(p); u.lc.value[n++].set(c.x, c.y, c.z).multiplyScalar(1.15) } u.nl.value = n;
      u.sd.value.copy(k.sun.position).sub(k.sun.target.position).normalize(); u.sc.value.set(k.sun.color.r, k.sun.color.g, k.sun.color.b).multiplyScalar(k.sun.intensity); const q = k.sky.intensity * (this.cer ?? .42); u.cer.value.set(k.sky.color.r, k.sky.color.g, k.sky.color.b).multiplyScalar(q); { const z = 1 - (k.z ?? 1), a = this.noapte ?? .08; u.mn.value.set(.8, .92, 1.1).multiplyScalar((.012 + a * z) * (k.fn ?? 1)) } u.cerJ.value.copy(u.cer.value).multiply(new T.Vector3(.42, .44, .3)); u.g.value = this.g.texture; this.tE = 0 }
    // picture without the light that the rays bring, and the bare colours: some samples with moved edges
    const MJ = this.MJ || 16; if (i < MJ && this.y === 0) { const [jx, jy] = [T.MathUtils.euclideanModulo(i * .7548776662 + .5, 1) - .5, T.MathUtils.euclideanModulo(i * .5698402910 + .5, 1) - .5], sk = k.sky.intensity, si = k.sun.intensity, ei = S.environmentIntensity, bg = S.background, r = k.r || 12, c = k.c; viz(jx, jy); C.layers.set(0);
      const az = k.az + (T.MathUtils.euclideanModulo(i * .618034 + .5, 1) - .5) * .05 * k.umbre.moale, el = Math.max(.08, k.el + (T.MathUtils.euclideanModulo(i * .414214 + .5, 1) - .5) * .045 * k.umbre.moale); k.sun.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(r * 2).add(c);
      k.sky.intensity = 0; U.uEx.value = 1; this.mM.uniforms.k.value = 1 / (i + 1); R.setRenderTarget(k.a); R.clear(); R.render(S, C); this.mM.uniforms.t.value = k.a.texture; if (!i) { R.setRenderTarget(this.a); R.clear(); R.setRenderTarget(this.al); R.clear() } this.#t(this.mM, this.a);
      const asc = []; S.traverseVisible(o => { if (o.isSprite || o.isLine || o.isMesh && (o.material.isMeshBasicMaterial || o.material.isShaderMaterial)) { asc.push(o) } }); for (const o of asc) o.visible = false; k.sun.intensity = 0; S.environmentIntensity = 0; S.background = null; this.amb.intensity = Math.PI; U.uEx.value = 2; R.shadowMap.autoUpdate = false; R.setRenderTarget(k.a); R.setClearColor(0, 0); R.clear(); R.render(S, C); R.shadowMap.autoUpdate = true; this.mM.uniforms.t.value = k.a.texture; this.#t(this.mM, this.al);
      for (const o of asc) o.visible = true; k.sun.intensity = si; k.sky.intensity = sk; S.environmentIntensity = ei; S.background = bg; this.amb.intensity = 0; U.uEx.value = 0; viz(0, 0) }
    // rays: a strip of the picture, or several whole samples when the phone is fast
    this.greu = i < MJ && this.y === 0; this.nou = false; const H = this.e.height; for (let r = Math.max(1, Math.round(H * this.parte)); r > 0 && this.n < this.N;) { const a = this.y, b = Math.min(H, a + r); u.s.value = this.n; this.mE.blendAlpha = 1 / (this.n + 1); this.e.scissorTest = true; this.e.scissor.set(0, a, this.e.width, b - a); this.#t(this.mE, this.e); r -= b - a; this.y = b; if (b === H) { this.y = 0; this.n++; this.nou = true; if (this.n < MJ) break } }
    R.setRenderTarget(null); viz(0, 0); return this.n
  }
  compune() {
    const n = this.n, L = n < 6 ? [1, 2, 4, 8, 16] : n < 16 ? [1, 2, 4, 8] : n < 64 ? [1, 2, 4] : [1, 2], u = this.mF.uniforms; let s = this.e.texture, j = 0; if (this.brut) L.length = 0; for (const p of L) { u.t.value = s; u.g.value = this.g.texture; u.pas.value = p; u.r.value = .006 * p; this.#t(this.mF, this.f[j]); s = this.f[j].texture; j ^= 1 }
    const o = this.mO.uniforms; o.a.value = this.a.texture; o.al.value = this.al.texture; o.e.value = s; o.g.value = this.g.texture; this.#t(this.mO, this.o); this.R.setRenderTarget(null); return this.o.texture
  }
  free() { for (const t of [this.g, this.e, ...this.f, this.a, this.al, this.o, this.z]) t.dispose(); for (const m of [this.mG, this.mE, this.mM, this.mF, this.mO]) m.dispose(); this.bv.dispose(); this.cul?.dispose(); this.amb.removeFromParent() }
}
