// More ways to show warmth, air, assisted ventilation, openings and errors. Each style compiles only its own few lines (FEL), so an unused one costs nothing.
// Called by efecte.js, which owns the list of what is on the screen; E gives mat() and pune().
import * as T from 'three'; import { poly, middle } from './geom.js';
export const NE = 44, C = c => new T.Color().setStyle(c, T.LinearSRGBColorSpace), hazard = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x) }; // colours go to the screen as they are
export const CAP = 'uniform float t, k, viu; uniform vec3 a, b; uniform sampler2D tD; uniform vec2 res; uniform float real; varying vec2 v; varying vec3 w;\n#include <clipping_planes_pars_fragment>\n#ifndef TOL\n#define TOL .05\n#endif\nfloat dep(float d) { return 75. / (300. - d * 299.75); } float ascuns() { return real > .5 && dep(gl_FragCoord.z) > dep(texture2D(tD, gl_FragCoord.xy / res).r) + TOL ? 0. : 1.; }\n';
export const VS = 'varying vec2 v; varying vec3 w; void main() { v = uv; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
export const ZG = 'float hz(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float zg(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hz(i), hz(i + vec2(1., 0.)), f.x), mix(hz(i + vec2(0., 1.)), hz(i + 1.), f.x), f.y); }\n';
const FB = 'float fb(vec2 p) { return zg(p) * .5 + zg(p * 2.1 + 3.7) * .27 + zg(p * 4.3 + 1.9) * .15 + zg(p * 8.7) * .08; }\n', PI = '#define PI 3.14159265\n';
const GATA = ' o = min(1., o * k) * ascuns(); if (o < .005) discard; gl_FragColor = vec4(c, o); }';
const nr = (o, s) => o[s]; // number of a style inside its shader

// Floors: p = metres, d = metres to the nearest wall, s = source and reach
const F = { lava: 1, termo: 2, apa: 3, led: 4, hex: 5, front: 7, elice: 8, radar: 9, evantai: 11 };
const PODEA = `${PI}uniform vec4 m[${NE}]; uniform float lg[${NE}]; uniform float tot; uniform int n; uniform vec4 s; uniform float rece;
vec2 marg(vec2 p) { float d = 99., l = 0.; for (int i = 0; i < ${NE}; i++) { if (i >= n) break; vec2 A = m[i].xy, e = m[i].zw - A, q = p - A; float h = clamp(dot(q, e) / dot(e, e), 0., 1.), r = length(q - e * h); if (r < d) { d = r; l = lg[i] + h * length(e); } } return vec2(d, l); }
vec4 hexa(vec2 p) { vec2 r = vec2(1., 1.7320508), h = r * .5, q = mod(p, r) - h, u = mod(p - h, r) - h, g = dot(q, q) < dot(u, u) ? q : u, l = abs(g); return vec4(.5 - max(dot(l, normalize(r)), l.x), p - g, 0.); }
void main() { vec2 p = v, ml = marg(p), q = p - s.xy; float d = ml.x, r = length(q), o = 0., mg = smoothstep(0., .18, d); vec3 c = a;
#if FEL == 1
  vec2 u = p * .75 + vec2(t * .03, t * .015); float n1 = fb(u + 1.7 * vec2(fb(u * 1.3 + t * .05), fb(u * 1.3 + 7. - t * .04))), vn = 1. - abs(n1 * 2. - 1.); vn = pow(vn, 7.); float cr = fb(p * 7.); c = mix(vec3(.05, .025, .03) + cr * .05, mix(a, b, smoothstep(.45, 1., vn)), smoothstep(.1, .5, vn)); o = mix(.6 + .2 * cr, .97, smoothstep(.1, .5, vn)) * mg;
#elif FEL == 2
  float x = clamp(1.05 - r / s.z * .62 + .22 * (fb(p * .8 + t * .08) - .5) - .1 * exp(-d * 3.), 0., 1.); if (rece > .5) x = .42 - x * .4; else x = .3 + x * .7; c = mix(vec3(.08, .02, .38), vec3(.1, .35, .95), smoothstep(0., .2, x)); c = mix(c, vec3(.1, .8, .55), smoothstep(.2, .38, x)); c = mix(c, vec3(.98, .85, .1), smoothstep(.38, .58, x)); c = mix(c, vec3(.98, .3, .06), smoothstep(.58, .8, x)); c = mix(c, vec3(1., .95, .88), smoothstep(.86, 1., x)); float iz = abs(fract(x * 12.) - .5); o = (.62 + .2 * smoothstep(.08, 0., iz)) * mg;
#elif FEL == 3
  vec2 u = mod(p * 2.3, 6.2831853) - 250., i = u; float x = 1., T0 = t * .55 + 20.; for (int j = 0; j < 4; j++) { float T1 = T0 * (1. - 3.5 / float(j + 1)); i = u + vec2(cos(T1 - i.x) + sin(T1 + i.y), sin(T1 - i.y) + cos(T1 + i.x)); x += 1. / length(vec2(u.x / (sin(i.x + T1) / .005), u.y / (cos(i.y + T1) / .005))); } x = pow(abs(1.17 - pow(x / 4., 1.4)), 8.); c = mix(a, b, clamp(x, 0., 1.)); o = (.16 + .95 * clamp(x, 0., 1.)) * mg;
#elif FEL == 4
  vec2 g = fract(p / .26) - .5, i = floor(p / .26); float u = .5 + .5 * sin(length((i + .5) * .26 - s.xy) * 3.4 - t * 2.4), h = hz(i), R = .2 + .2 * u * (.6 + .4 * h), x = smoothstep(R, R - .1, length(g)); c = mix(a, b, u * .85); o = (x * (.5 + .5 * u) + exp(-length(g) * 4.) * .4 * u + .08) * smoothstep(.05, .2, d);
#elif FEL == 5
  vec4 h = hexa(p / .52); float hh = hz(floor(h.yz * 7. + .5)), u = pow(.5 + .5 * sin(t * (.7 + hh * .9) + hh * 40.), 2.), l = smoothstep(.07, .02, h.x), i = smoothstep(.02, .1, h.x); c = mix(a, b, u * .8); o = (i * (.1 + .62 * u) + l * .55) * mg;
#elif FEL == 7
  float ph = fract(t / 7.), R = ph * s.z * 2.6, vf = fb(p * 1.6 + t * .15), x = r + (vf - .5) * .9, um = smoothstep(R, R - 1.4, x) * (1. - smoothstep(.72, 1., ph)), fr = exp(-abs(x - R) * 5.) * (1. - smoothstep(.8, 1., ph)); c = mix(a, b, clamp(fr + vf * .5, 0., 1.)); o = (um * (.18 + .34 * vf) + fr * .75) * mg;
#elif FEL == 8
  float g = atan(q.y, q.x) - t * 1.7, x = fract(g / (2. * PI) * 3.), R = s.w, bl = smoothstep(0., .03, x) * pow(1. - x, 2.2), ex = smoothstep(R, R - .12, r) * smoothstep(.12, .2, r), ax = smoothstep(.14, .1, r), in_ = smoothstep(.03, .01, abs(r - R)); c = mix(a, b, clamp(bl * 1.1 + ax, 0., 1.)); o = (bl * ex * .85 + ax * .9 + in_ * .6) * mg;
#elif FEL == 9
  float g = fract((atan(q.y, q.x) - t * 1.15) / (2. * PI)), R = s.z * 1.5, x = pow(g, 5.), cr = smoothstep(.03, 0., abs(fract(r / .8) - .5) * .8 - .0) * .35; c = mix(a, b, x); o = (x * .8 + cr * (.25 + x) + smoothstep(.992, 1., g) * .5) * smoothstep(R, R * .6, r) * mg;
#elif FEL == 11
  vec2 dr = normalize(vec2(cos(s.w), sin(s.w))); float g = atan(dr.x * q.y - dr.y * q.x, dot(dr, q)), am = smoothstep(.62, .5, abs(g)), fs = smoothstep(.36, .5, abs(fract(g * 5.5) - .5)), u = fract(r / 1.1 - t * .8 + hz(vec2(floor(g * 5.5), 1.)) * .9), dl = pow(u, 2.) * smoothstep(1., .92, u); c = mix(a, b, dl); o = am * (fs * dl * 1.5 + .22) * exp(-r / s.z * .3) * smoothstep(.1, .3, r) * mg;
#endif
 ${GATA}`;
// Flames that stand on the floor along the walls: v.x = metres, v.y = way up
const FASIE = `void main() { float y = v.y, x = v.x, o; vec3 c;
  float n = zg(vec2(x * 4.2, y * 1.6 - t * 1.5)) * .55 + zg(vec2(x * 9. + 4., y * 3.4 - t * 2.7)) * .3 + zg(vec2(x * 19., y * 6. - t * 4.)) * .15, h = .42 + .5 * zg(vec2(x * 1.3, t * .5)), f = n * 1.25 - y / h * .95 + .22; o = smoothstep(.04, .3, f) * smoothstep(0., .04, y); c = mix(a, b, smoothstep(.18, .55, f)); c = mix(c, vec3(1., .97, .85), smoothstep(.6, .85, f) * .8);
 ${GATA}`;
// Many small things that rise, fall or travel along a path. h = four random numbers, o = place on the floor
const DR = 'uniform vec4 D[32]; vec4 drum(float u) { float q = clamp(u, 0., .9999) * 31.; int i = int(q); return mix(D[i], D[i + 1], fract(q)); }\n';
const ROI = { scantei: 1, fulgi: 2, nori: 5, licurici: 6, cristale: 7, bule: 9 };
const ROI_V = `attribute vec4 h; attribute vec3 o; uniform float t, vit, mar, inalt; uniform vec2 dim; varying vec2 v; varying vec3 w; varying float f, z; ${DR}
void main() { v = uv; z = h.x; f = fract(h.x + t * vit * (.75 + .5 * h.y)); vec3 c, dx, dy; float g = 1.;
#if PE_DRUM
  vec4 p = drum(f), q0 = drum(max(0., f - .02)), q1 = drum(min(1., f + .02)); vec3 tg = vec3(q1.x - q0.x, 0., q1.y - q0.y); tg = length(tg) > 1e-4 ? normalize(tg) : vec3(1., 0., 0.); vec3 n = vec3(-tg.z, 0., tg.x); c = vec3(p.x, p.z, p.y) + n * ((h.z * 2. - 1.) * p.w * dim.x + .1 * sin(t * 1.3 + h.w * 40.)) + vec3(0., (h.w - .5) * inalt + .08 * sin(t * 1.9 + h.z * 30.), 0.);
#else
  c = o; c.y += SUS > 0 ? f * inalt : (1. - f) * inalt; c.xz += .13 * vec2(sin(t * 1.1 + h.w * 40.), cos(t * .9 + h.z * 40.)) * f; vec3 n = vec3(1., 0., 0.);
#endif
  c = (modelMatrix * vec4(c, 1.)).xyz; vec3 dr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), ss = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); dx = dr; dy = ss;
#if FEL == 7
  float r1 = t * (h.y - .5) * 2. + h.w * 6.; dx = dr * cos(r1) + ss * sin(r1); dy = ss * cos(r1) - dr * sin(r1);
#elif FEL == 5
  g = .6 + .9 * f;
#endif
  vec3 q = c + (dx * position.x + dy * position.y) * mar * g * (.6 + .8 * h.y); w = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
const ROI_F = `varying float f, z; void main() { vec2 p = v * 2. - 1.; float r = length(p), o, e = smoothstep(0., .1, f) * smoothstep(1., .75, f); vec3 c = mix(a, b, z);
#if FEL == 1
  o = (exp(-r * r * 9.) + exp(-r * r * 60.)) * smoothstep(1., .6, r) * (.6 + .4 * sin(t * 9. + z * 50.)); c = mix(a, b, exp(-r * r * 12.));
#elif FEL == 2 || FEL == 7
  float g = mod(atan(p.y, p.x), 1.0471976) - .5235988; vec2 q = r * vec2(cos(g), sin(g)); g = abs(g); float br = smoothstep(.09, .03, abs(r * sin(g - .5235988 * 0.)) ) * step(r, .92), cr = smoothstep(.07, .02, abs(abs(q.y) - max(0., .32 - abs(q.x - .62)) * .9)) * step(.4, q.x) * step(q.x, .8); o = max(br, cr) * .95 + exp(-r * 4.) * .35; c = mix(b, vec3(1.), .5);
#elif FEL == 5
  float n = fb(p * 1.5 + z * 20. + vec2(0., -t * .22)); o = smoothstep(1., .15, r + (n - .5) * .9) * (.35 + .75 * n) * .75; c = mix(a, b, clamp(n * 1.3 + p.y * .25, 0., 1.));
#elif FEL == 6
  o = (exp(-r * r * 40.) * 1.2 + exp(-r * r * 6.) * .4) * smoothstep(1., .5, r) * pow(.5 + .5 * sin(t * 2.3 + z * 60.), 1.5); c = mix(a, vec3(1.), exp(-r * r * 30.));
#elif FEL == 9
  float x = smoothstep(.96, .9, r) * pow(r, 3.) * .75, l = exp(-dot(p - vec2(-.38, .42), p - vec2(-.38, .42)) * 26.); o = x + l * .9 + smoothstep(.96, .9, r) * .06; c = mix(mix(a, b, .5 + .5 * sin(atan(p.y, p.x) * 2. + z * 9.)), vec3(1.), l);
#endif
  o *= e; ${GATA}`;
// Ribbons laid along the path
const PAN = { sageti: 1, rau: 2, aurora: 3 };
const PAN_V = `uniform float t, faza, inalt; varying vec2 v; varying vec3 w; ${DR} void main() { v = uv; vec4 p = drum(uv.x), q0 = drum(max(0., uv.x - .015)), q1 = drum(min(1., uv.x + .015)); vec3 tg = vec3(q1.x - q0.x, 0., q1.y - q0.y); tg = length(tg) > 1e-4 ? normalize(tg) : vec3(1., 0., 0.); vec3 n = vec3(-tg.z, 0., tg.x), c = vec3(p.x, 0., p.y); float y = uv.y * 2. - 1.;
#if FEL <= 2
  c += n * y * p.w * (FEL == 1 ? .75 : 1.15); c.y = inalt;
#else
  c += n * (faza * p.w * .6 + .22 * sin(uv.x * 11. - t * .9 + faza * 3.) + .1 * sin(uv.x * 23. + t * 1.3)); c.y = .12 + uv.y * inalt * (.8 + .2 * sin(uv.x * 7. + t * .7 + faza));
#endif
  vec4 q = modelMatrix * vec4(c, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`;
const PAN_F = `uniform float lung, faza; void main() { float u = v.x * lung, y = v.y * 2. - 1., o, e = smoothstep(0., .06, v.x) * smoothstep(1., .9, v.x); vec3 c;
#if FEL == 1
  float g = fract((u + abs(y) * .42) / .85 - t * .75), l = smoothstep(0., .06, g) * smoothstep(.42, .36, g) * smoothstep(1., .88, abs(y)), lu = .45 + .55 * pow(.5 + .5 * sin(v.x * 9. - t * 3.), 2.); o = l * lu * .95; c = mix(a, b, lu * .7);
#elif FEL == 2
  float n = fb(vec2(u * .7 - t * .9, y * 2.4 + .5 * sin(u * 1.3 - t))), s = smoothstep(.52, .75, zg(vec2(u * .55 - t * 1.3, y * 9.))), m = smoothstep(1., .55, abs(y) + (n - .5) * .3); o = m * (.22 + .45 * n + .5 * s); c = mix(a, b, clamp(s + n * .4, 0., 1.));
#elif FEL == 3
  float r = zg(vec2(u * 5. + t * .3, 1.)) * .6 + zg(vec2(u * 13. - t * .5, 4.)) * .4, h = v.y; o = pow(1. - h, 1.3) * smoothstep(0., .08, h) * (.25 + .95 * r); c = mix(a, b, clamp(1.2 * (1. - h) * r + .1, 0., 1.)); c = mix(c, vec3(.55, .35, .95), h * .45);
#endif
  o *= e; ${GATA}`;
// Cloth at the opening, dome, error shapes
const PANZA_V = 'uniform float t; varying vec2 v; varying vec3 w; varying float cu; void main() { v = uv; vec3 p = position; float j = 1. - uv.y, s = sin(uv.x * 17. + 1.3 * sin(t * .8)); p.z += j * (.38 + .3 * sin(t * 1.1 + uv.x * 2.2) + .16 * sin(t * 2.3 - uv.y * 5.)) + .05 * s; p.y += .1 * j * j * sin(t * 1.1 + 1.); cu = s; vec4 q = modelMatrix * vec4(p, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
const PANZA_F = `varying float cu; void main() { vec3 c = mix(a, b, .55 + .4 * cu); float o = (.5 + .16 * cu) * smoothstep(0., .02, v.x) * smoothstep(1., .98, v.x); ${GATA}`;
const CUP_V = 'uniform float t, faza; varying vec2 v; varying vec3 w; varying float ev, ph; void main() { v = uv; ph = fract(t * .28 + faza); vec4 q = modelMatrix * vec4(position * (.15 + .85 * sqrt(ph)), 1.); vec3 n = normalize(mat3(modelMatrix) * (normal / vec3(1.))); ev = 1. - abs(dot(normalize(cameraPosition - q.xyz), n)); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
const CUP_F = `varying float ev, ph; void main() { float o = (pow(ev, 2.6) * .95 + .05) * (1. - ph) * smoothstep(0., .08, ph) * 1.25 + exp(-w.y * 0.) * 0.; vec3 c = mix(a, b, ev * ev); ${GATA}`;

// Openings. Plane over the frame: dim = size of the opening, lat = margin around it
const USA = { scan: 1, camp: 2, alerg: 4, dublu: 5 };
const USA_F = `uniform vec2 dim; uniform float lat; float cad(vec2 p, vec2 h) { vec2 q = abs(p) - h; return max(q.x, q.y) > 0. ? length(max(q, 0.)) : max(q.x, q.y); }
vec4 hexa(vec2 p) { vec2 r = vec2(1., 1.7320508), h = r * .5, q = mod(p, r) - h, u = mod(p - h, r) - h, g = dot(q, q) < dot(u, u) ? q : u, l = abs(g); return vec4(.5 - max(dot(l, normalize(r)), l.x), p - g, 0.); }
void main() { vec2 p = (v - .5) * (dim + lat * 2.), h = dim * .5; float d = cad(p, h), in_ = step(d, 0.), o; vec3 c = a;
#if FEL == 1
  float y = (abs(fract(t * .22) * 2. - 1.) * 2. - 1.) * h.y, x = p.y - y, sg = fract(t * .22) < .5 ? 1. : -1.; o = in_ * (smoothstep(.03, .008, abs(x)) + exp(-max(0., x * sg) * 4.) * step(0., x * sg) * .5 + .06) + smoothstep(.02, .008, abs(d)) * .7; c = mix(a, b, smoothstep(.06, 0., abs(x)));
#elif FEL == 2
  vec4 q = hexa(p / .17); float hh = hz(floor(q.yz * 5. + .5)), l = smoothstep(.09, .02, q.x), u = pow(.5 + .5 * sin(p.y * 4. + p.x * 2. - t * 2.2), 4.), s = step(.8, hh) * pow(.5 + .5 * sin(t * 2. + hh * 60.), 3.); o = in_ * (l * (.35 + .6 * u) + s * .4 + .07 + exp(d * 9.) * .35) + smoothstep(.022, .008, abs(d)) * .8; c = mix(a, b, clamp(u * l + s, 0., 1.));
#elif FEL == 4
  float P = 2. * (dim.x + dim.y), l; vec2 q = clamp(p, -h, h); if (h.x - abs(q.x) < h.y - abs(q.y)) l = q.x > 0. ? dim.x + h.y - q.y : 2. * dim.x + dim.y + h.y + q.y; else l = q.y > 0. ? h.x + q.x : dim.x + dim.y + h.x - q.x; float x = fract(l / P * 2. - t * .38), cp = pow(x, 5.); o = smoothstep(.05, .025, abs(d)) * (.35 + .9 * cp) + exp(-abs(d) * 10.) * (cp * .75 + .1); c = mix(a, b, cp);
#else
  float d1 = abs(d), d2 = abs(d + .1), u = .5 + .5 * sin(t * 2.); o = smoothstep(.042, .022, d1) * (.5 + .5 * u) + smoothstep(.034, .018, d2) * (1. - .55 * u) + exp(-d1 * 12.) * .4 * u + exp(-d2 * 14.) * .3 * (1. - u); c = mix(a, b, smoothstep(.0, .06, d + .06) < .5 ? 1. : .15);
#endif
  o *= smoothstep(lat, lat * .6, d); ${GATA}`;
// Floor by the opening: p.y runs from the threshold into the room, dim = width of the opening, length of the plane
const PRAG = { sagprag: 1, geam: 3, undeprag: 4 };
const PRAG_F = `${PI}uniform vec2 dim; uniform float lat; void main() { vec2 p = vec2((v.x - .5) * lat, v.y * dim.y); float x = abs(p.x), W = dim.x * .5, o; vec3 c;
#if FEL == 1
  float g = fract((p.y - x * .55) / .5 - t * .85), l = smoothstep(0., .08, g) * smoothstep(.5, .42, g) * smoothstep(W, W - .1, x); o = l * (1. - v.y) * smoothstep(0., .06, v.y); c = mix(a, b, 1. - v.y);
#elif FEL == 3
  float y = p.y / dim.y, L = W * (1. + .45 * y), m = smoothstep(L + .04 + .1 * y, L - .02 - .1 * y, x), gx = abs(fract(p.x / L * 1.5) - .5), bx = smoothstep(.03, .07 + .05 * y, abs(p.x / L - 0.)), by = smoothstep(.02, .06 + .04 * y, abs(y - .42)); o = m * (.25 + .75 * bx * by) * pow(1. - y, .7) * (.62 + .1 * zg(p * 3. + t * .2)); c = mix(b, a, y * .8);
#else
  float r = length(p), q = fract(r / .62 - t * .55); o = pow(q, 4.) * smoothstep(1., .93, q) * smoothstep(dim.y, .3, r) + smoothstep(.05, .02, p.y) * smoothstep(W, W - .05, x) * .7; c = mix(a, b, pow(q, 6.));
#endif
  ${GATA}`;

// Errors
const ERR = { triunghi: 1, fulgere: 2, fum: 3, blit: 4, tinta: 5, flacara: 6, semnal: 7, semn: 8 };
const ERR_F = `${PI}float tri(vec2 p) { p.y += .12; return max(abs(p.x) * .866 + p.y * .5, -p.y) - .42; }
void main() { vec2 p = v * 2. - 1.; float r = length(p), o, u = .5 + .5 * sin(t * 3.4); vec3 c;
#if FEL == 1
  p.y += .04 * sin(t * 2.); float d = tri(p), r1 = smoothstep(.02, -.02, abs(d + .04) - .045), in_ = smoothstep(.0, -.02, d), sm = smoothstep(.06, .035, length(vec2(p.x, max(abs(p.y + .0) - .15, 0.)))) + smoothstep(.065, .04, length(p + vec2(0., .32))); o = max(in_ * .75, r1) + exp(-max(0., d) * 9.) * (.25 + .35 * u); c = mix(vec3(.13, .03, .03), a, max(r1, step(0., d))); c = mix(c, vec3(1.), clamp(sm, 0., 1.) * in_);
#elif FEL == 2
  o = 0.; float g0 = floor(t * 7.); for (int i = 0; i < 5; i++) { float fi = float(i), g = hz(vec2(fi, floor(g0 / 2. + fi * .37))) * 6.283; vec2 dr = vec2(cos(g), sin(g)); float al = dot(p, dr), pe = dot(p, vec2(-dr.y, dr.x)), z = (zg(vec2(al * 7. + g0 * 3., fi * 9.)) - .5) * .42 * al + (zg(vec2(al * 19. + g0, fi * 5.)) - .5) * .12, x = abs(pe - z); o += (smoothstep(.028, .004, x) + exp(-x * 22.) * .35) * step(.06, al) * smoothstep(.95, .5, al) * step(.35, hz(vec2(g0, fi))); } o += exp(-r * 6.) * (.6 + .3 * u); c = mix(a, vec3(1.), clamp(o * .55, 0., 1.));
#elif FEL == 3
  vec2 q = vec2(p.x, v.y); float l = .16 + .55 * q.y, n = fb(vec2(q.x * 2.2 + .5 * sin(q.y * 4. - t * .8), q.y * 2.6 - t * .55)); o = smoothstep(l + .15, l * .3, abs(q.x + .12 * sin(q.y * 5. - t))) * smoothstep(.22, .7, n) * pow(1. - q.y, .8) * 1.5 * smoothstep(0., .05, q.y); c = mix(mix(a, vec3(.12, .11, .12), smoothstep(0., .3, q.y)), vec3(.55), n * .45 * smoothstep(.1, .5, q.y));
#elif FEL == 4
  float q = fract(t / 1.7), f = exp(-max(0., q) * 26.) + step(.13, q) * exp(-(q - .13) * 22.); o = f * (exp(-r * 2.4) + .35 * pow(max(0., 1. - abs(p.y) * 9.), 2.) * smoothstep(1., 0., abs(p.x)) + .35 * pow(max(0., 1. - abs(p.x) * 9.), 2.) * smoothstep(1., 0., abs(p.y))) * 1.3 + exp(-r * 9.) * .5; o *= smoothstep(1., .75, r); c = mix(a, vec3(1.), f * exp(-r * 3.));
#elif FEL == 5
  float g = t * .7, R = .62 + .06 * u, an = atan(p.y, p.x), ar = abs(fract((an + g) / (PI * .5)) - .5) * 2.; o = smoothstep(.035, .015, abs(r - R)) * step(ar, .62) + smoothstep(.022, .008, abs(r - .4)) * step(.4, abs(fract((an - g * 1.6) / PI) - .5) * 2.) + smoothstep(.02, .006, min(abs(p.x), abs(p.y))) * step(.68, r) * step(r, .92) + exp(-r * 7.) * .6; c = mix(a, b, .3 * u);
#elif FEL == 6
  vec2 q = vec2(p.x, v.y); float n = zg(vec2(q.x * 3., q.y * 2.2 - t * 1.7)) * .6 + zg(vec2(q.x * 7., q.y * 5. - t * 3.)) * .4, l = .42 * pow(max(0., sin(pow(q.y, .55) * PI * .98)), .9), f = l - abs(q.x + (n - .5) * .5 * q.y) + (n - .5) * .14; o = smoothstep(.0, .09, f) * .95; c = mix(a, b, smoothstep(.03, .2, f)); c = mix(c, vec3(1., .98, .86), smoothstep(.16, .3, f) * (1. - q.y));
#elif FEL == 7
  vec2 q = p + vec2(0., .62); float R = length(q), g = abs(atan(q.x, q.y)), s = floor(R / .3), i = fract(R / .3), act = smoothstep(0., .25, fract(t * .55) * 5. - s) * smoothstep(1., .8, fract(t * .55)); o = smoothstep(.22, .3, i) * smoothstep(.62, .54, i) * step(g, .75) * step(.9, s) * step(s, 3.1) * (.2 + .8 * act) + smoothstep(.13, .1, R); c = mix(a, b, act * .6);
#else
  float y = p.y + .05 * sin(t * 2.2), R = length(vec2(p.x, y)), sg = max(abs(p.x) - .42 * smoothstep(-.42, .1, -y) * step(y, .12), 0.); float br = smoothstep(.07, .05, abs(p.x)) * step(abs(y - .12), .26), cp = smoothstep(.05, .02, abs(y + .16 + .0 - (abs(p.x) * 1. - .16))) * step(abs(p.x), .3); o = smoothstep(.05, .025, abs(R - .72)) + max(br, cp) + smoothstep(.72, .7, R) * .18 + exp(-abs(R - .72) * 14.) * .35; c = mix(a, b, max(br, cp));
#endif
  o *= smoothstep(1., .97, max(abs(p.x), abs(p.y))); o = min(1., o * k); if (o < .006) discard; gl_FragColor = vec4(c, o); }`;
const CIL_F = 'void main() { float q = fract(v.y * 3.2 - t * .7), o = (smoothstep(.86, .93, q) * smoothstep(1., .96, q) + pow(q, 5.) * .4) * pow(1. - v.y, .9); o = min(1., o * k); if (o < .006) discard; gl_FragColor = vec4(mix(a, b, pow(q, 9.)), o); }';
const CATRE = 'varying vec2 v; varying vec3 w; void main() { v = uv; vec4 c = modelMatrix * vec4(0., 0., 0., 1.); vec3 d = normalize(cameraPosition - c.xyz), r = normalize(cross(vec3(0., 1., 0.), d)), u = DREPT > 0 ? vec3(0., 1., 0.) : cross(d, r); vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); vec4 q = vec4(c.xyz + r * position.x * s.x + u * position.y * s.y, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';

const rnd = (n, s) => hazard(n * 7.31 + s * 13.7), eGol = (c, x, z) => (c.goluri || []).some(([a, b, w, d]) => x > a && x < a + w && z > b && z < b + d);
function forma(c) { const P = poly(c), s = new T.Shape(P.map(q => new T.Vector2(...q))); for (const [x, z, w, d] of c.goluri || []) s.holes.push(new T.Path([[x, z], [x, z + d], [x + w, z + d], [x + w, z]].map(q => new T.Vector2(...q)))); const g = new T.ShapeGeometry(s); g.rotateX(Math.PI / 2); return g }
function podea(E, c, fel, cul, sursa, raza, extra = 0, rece = 0) {
  const P = poly(c), lg = [], m = Array.from({ length: NE }, (_, i) => { const A = P[i], B = P[(i + 1) % P.length]; return A ? new T.Vector4(...A, ...B) : new T.Vector4() }); let s = 0; for (let i = 0; i < NE; i++) { lg.push(s); if (P[i]) s += Math.hypot(m[i].z - m[i].x, m[i].w - m[i].y) }
  const o = E.pune(forma(c), E.mat(CAP + ZG + FB + PODEA, VS, cul, { m: { value: m }, lg: { value: lg }, tot: { value: s }, n: { value: Math.min(NE, P.length) }, rece: { value: rece }, s: { value: new T.Vector4(...(sursa || middle(c)), raza, extra) } }, { FEL: nr(F, fel) }), c.e, 2); o.position.y = .078; return o
}
function fasie(E, c, cul, H) { const P = poly(c), pos = [], uv = [], ix = [], o = P.reduce((s, [x, z], i) => { const [a, b] = P[(i + 1) % P.length]; return s + x * b - a * z }, 0) > 0 ? 1 : -1; let L = 0; P.forEach((A, i) => { const B = P[(i + 1) % P.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < .05) return; const ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, nx = -uz * o * .07, nz = ux * o * .07, v = pos.length / 3; for (const [q, s] of [[A, 0], [B, l]]) for (const y of [0, 1]) { pos.push(q[0] + nx, .06 + y * H, q[1] + nz); uv.push(L + s, y) } ix.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); L += l }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return E.pune(g, E.mat(CAP + ZG + FASIE, VS, cul), c.e, 5) }
function insts(N, loc) { const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; const h = [], o = []; for (let i = 0; i < N; i++) { h.push((i + rnd(i, 1) * .6) / N, rnd(i, 2), rnd(i, 3), rnd(i, 4)); o.push(...(loc ? loc(i) : [0, 0, 0])) } g.setAttribute('h', new T.InstancedBufferAttribute(new Float32Array(h), 4)); g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(o), 3)); g.instanceCount = N; return g }
const drum = (P, y) => { const cv = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p.x, p.l, p.z)), false, 'centripetal'), v = cv.getSpacedPoints(31), L = P.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - P[i].x, q.z - P[i].z), 0); return { L, D: { value: v.map(p => new T.Vector4(p.x, p.z, y, Math.max(.08, p.y))) } } };
const roiU = (vit, mar, inalt, lat = 1) => ({ vit: { value: vit }, mar: { value: mar }, inalt: { value: inalt }, dim: { value: new T.Vector2(lat, 1) } });
function roiCamera(E, c, fel, cul, dens, vit, mar, inalt, sus) { const [x0, z0, W, H] = c.r, P = poly(c), in_ = (x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) r = !r } return r && !eGol(c, x, z) }; const N = Math.max(12, Math.min(c.grup ? 340 : 130, Math.round(W * H * dens))); return E.pune(insts(N, i => { for (let k = 0; k < 9; k++) { const x = x0 + .25 + rnd(i, 5 + k) * (W - .5), z = z0 + .25 + rnd(i, 25 + k) * (H - .5); if (in_(x, z)) return [x, .08, z] } const [x, z] = middle(c); return [x, .08, z] }), E.mat(CAP + ZG + FB + ROI_F, ROI_V, cul, { ...roiU(vit, mar, inalt), D: { value: Array.from({ length: 32 }, () => new T.Vector4()) } }, { FEL: nr(ROI, fel), PE_DRUM: 0, SUS: sus ? 1 : 0 }), c.e, 5) }
function roiDrum(E, P, fel, cul, e, N, vit, mar, y, inalt, lat) { const d = drum(P, y); return E.pune(insts(N), E.mat(CAP + ZG + FB + ROI_F, ROI_V, cul, { ...roiU(vit / Math.max(1, d.L), mar, inalt, lat), D: d.D }, { FEL: nr(ROI, fel), PE_DRUM: 1, SUS: 1 }), e, 5) }
function panglica(E, P, fel, cul, e, inalt, faza = 0) { const d = drum(P, 0); return E.pune(new T.PlaneGeometry(1, 1, 80, 6), E.mat(CAP + ZG + FB + PAN_F, PI + PAN_V, cul, { D: d.D, lung: { value: d.L }, inalt: { value: inalt }, faza: { value: faza } }, { FEL: nr(PAN, fel) }), e, 4.5 + faza * .01) }
export const cald = { // c = room, s = [x, z] of the heater or null, rece = cooling
  lava: (E, c, cul) => podea(E, c, 'lava', cul, null, 1), termo: (E, c, cul, s, rece) => podea(E, c, 'termo', cul, s, Math.max(2, Math.hypot(c.r[2], c.r[3]) * .62), 0, +rece), apa: (E, c, cul) => podea(E, c, 'apa', cul, null, 1), led: (E, c, cul, s) => podea(E, c, 'led', cul, s, 1), hex: (E, c, cul) => podea(E, c, 'hex', cul, null, 1),
  scantei: (E, c, cul, s, rece) => rece ? roiCamera(E, c, 'fulgi', cul, 3.2, .12, .26, 2.1, false) : roiCamera(E, c, 'scantei', cul, 4.5, .2, .3, 1.9, true), flacari: (E, c, cul) => fasie(E, c, cul, .75)
};
export const aer = { // tr = { P, usa, e, u }
  sageti: (E, c, cul, tr) => panglica(E, tr.P, 'sageti', cul, tr.e, .13), nori: (E, c, cul, tr) => roiDrum(E, tr.P, 'nori', cul, tr.e, 16, .45, 1.25, .8, .5, .5), rau: (E, c, cul, tr) => panglica(E, tr.P, 'rau', cul, tr.e, .11), front: (E, c, cul, tr) => podea(E, c, 'front', cul, tr.usa, Math.max(2, Math.hypot(c.r[2], c.r[3]) * .5)),
  licurici: (E, c, cul, tr) => roiDrum(E, tr.P, 'licurici', cul, tr.e, 60, .5, .42, 1.1, 1.7, 1.1), aurora: (E, c, cul, tr) => [-.8, .1, .9].map(f => panglica(E, tr.P, 'aurora', cul, tr.e, 1.9, f)), cristale: (E, c, cul, tr) => roiDrum(E, tr.P, 'cristale', cul, tr.e, 40, .5, .36, 1.05, 1.6, 1),
  perdea: (E, c, cul, tr) => { const u = tr.u, h = u.h + (u.o.jos > .3 ? .5 : .05), o = E.pune(new T.PlaneGeometry(u.o.w * 1.25, h, 40, 24), E.mat(CAP + PANZA_F, PANZA_V, ['#aebccc', '#ffffff'], {}), tr.e, 5); o.position.set(tr.usa[0], (u.o.jos || 0) + u.h + .06 - h / 2, tr.usa[1]); o.rotation.y = Math.atan2(-u.q.nx * u.q.t, -u.q.nz * u.q.t); return [o, panglica(E, tr.P, 'rau', cul, tr.e, .11)] }
};
const reach = c => Math.max(2, Math.hypot(c.r[2], c.r[3]) * .42);
export const vent = { // P = path to the room or across it, a = [x, z] of the device
  elice: (E, c, cul) => podea(E, c, 'elice', cul, null, 1, Math.min(c.grup ? 2.6 : 1.5, Math.min(c.r[2], c.r[3]) * .42)), radar: (E, c, cul) => podea(E, c, 'radar', cul, null, reach(c)), evantai: (E, c, cul, P, a) => { const s = a || [P[0].x, P[0].z], m = middle(c); return podea(E, c, 'evantai', cul, s, reach(c), Math.atan2(m[1] - s[1], m[0] - s[0])) },
  cupola: (E, c, cul) => { const [mx, mz] = middle(c), R = Math.min(c.r[2], c.r[3]) * .5; return [0, .5].map(f => { const o = E.pune(new T.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), E.mat(CAP + CUP_F, CUP_V, cul, { faza: { value: f } }), c.e, 5); o.position.set(mx, .08, mz); o.scale.set(R, Math.min(2, R), R); return o }) },
  bule: (E, c, cul, P) => roiDrum(E, P, 'bule', cul, c.e, 26, .4, .34, 1.1, 1.3, 1)
};
export const usi = { scan: 1, camp: 1, alerg: 1, dublu: 1, sagprag: 1, geam: 1, undeprag: 1, semn: 1 }; // all while it is open
export function usa(E, s, u, cul, spre) { // spre = 1 or -1: which side of the leaf is the room
  if (USA[s]) { const l = .32, g = new T.PlaneGeometry(u.o.w + l * 2, u.h + l * 2); g.translate(0, u.h / 2, 0); return [g, E.mat(CAP + ZG + USA_F, VS, cul, { dim: { value: new T.Vector2(u.o.w + .04, u.h + .04) }, lat: { value: l } }, { FEL: nr(USA, s), TOL: '.45' }), 4] }
  if (PRAG[s]) { const L = s === 'geam' ? 2.6 : 2.3, W = u.o.w * (s === 'undeprag' ? 0 : 1.9) + (s === 'undeprag' ? L * 2 : 0), g = new T.PlaneGeometry(W, L); g.rotateX(-Math.PI / 2); g.translate(0, 0, -L / 2); if (spre > 0) g.rotateY(Math.PI); g.translate(0, .085 - (u.o.jos || 0), 0); return [g, E.mat(CAP + ZG + FB + PRAG_F, VS, cul, { dim: { value: new T.Vector2(u.o.w, L) }, lat: { value: W } }, { FEL: nr(PRAG, s) }), 3] }
  const m = E.mat(CAP + ZG + ERR_F, CATRE, cul, {}, { FEL: nr(ERR, 'semn'), DREPT: 0 }); m.depthTest = false; return [new T.PlaneGeometry(1, 1), m, 6, o => { o.position.y = u.h + .5; o.scale.setScalar(.9) }]
}
export const err = { triunghi: [1.3, 1.3, .7, 0, 1], fulgere: [2.8, 2.8, 0], fum: [1.9, 3, 1.3, 1, 1], blit: [3.6, 3.6, 0], tinta: [2.2, 2.2, 0], flacara: [1.25, 1.8, .75, 1, 1], semnal: [1.7, 1.7, .75, 0, 1], inele: 1 }; // width, height, how far above the device; stands upright; measured from its top
export function eroare(E, s, cul, y, sus) {
  if (s === 'inele') return [new T.CylinderGeometry(.62, .62, 2.6, 48, 1, true), E.mat(CAP + CIL_F, VS, cul), o => { o.position.y = 1.3 }];
  const [w, h, d, dr, vf] = err[s]; return [new T.PlaneGeometry(1, 1), E.mat(CAP + ZG + FB + ERR_F, CATRE, cul, {}, { FEL: nr(ERR, s), DREPT: dr ? 1 : 0 }), o => { o.scale.set(w, h, 1); o.position.y = (vf ? sus : y) + d }]
}
