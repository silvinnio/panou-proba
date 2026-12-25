// Builds the 3D pieces: furniture and device models from files (Kenney, Quaternius, CC0) or simple shapes drawn here.
import * as T from 'three'; import { MOBILA, TIP } from './modele.js';
import { stare, clip, mat } from './real.js'; let PR = null; export const cuReal = async () => { PR ??= await import('./piese_real.js') };
const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(.5, .5, 1, 20), cone = new T.ConeGeometry(.5, 1, 14), ball = new T.SphereGeometry(.5, 14, 10), shared = new Set([box, cyl, cone, ball]);
const files = new Map(); let loader = null;
const load = f => { if (!files.has(f)) files.set(f, (loader ??= import('./gltf.min.js').then(m => new m.GLTFLoader())).then(l => l.loadAsync(`./${f.includes('_') || f === 'x' ? 'real' : 'modele'}/${f}.glb`)).then(g => { const b = new T.Box3().setFromObject(g.scene); return { o: g.scene, c: b.getCenter(new T.Vector3()), s: b.getSize(new T.Vector3()), y: b.min.y } }).catch(e => { files.delete(f); throw e })); return files.get(f) };
const M = (c, o = {}) => stare.real ? mat(c, o) : new T.MeshLambertMaterial({ color: c, ...o });
const add = (g, geo, mat, s, p, r) => { const m = new T.Mesh(geo, mat); m.scale.set(...s); m.position.set(...p); if (r) m.rotation.set(...r); g.add(m); return m };
// Simple shapes; w,h,d are real sizes, y = 0 is the base, back towards -z. Returns the glowing material, if any.
const DRAW = {
  tavan(g, w, h, d, c) { const l = M(c || '#f6efe4'); add(g, cyl, l, [w, h, d], [0, h / 2, 0]); return l },
  spot(g, w, h, d, c) { const l = M('#f6efe4'); add(g, cyl, M(c || '#d8d4d0'), [w, h, d], [0, h / 2, 0]); add(g, cyl, l, [w * .7, h * .3, d * .7], [0, 0, 0]); return l },
  pendul(g, w, h, d, c) { const l = M(c || '#e9ddcc', { side: 2 }); add(g, cyl, M('#3a343d'), [.015, .7, .015], [0, h + .35, 0]); const m = new T.Mesh(new T.CylinderGeometry(.25, .5, 1, 20, 1, true), l); m.scale.set(w, h, d); m.position.y = h / 2; g.add(m); const b = M('#fff4e0'); add(g, ball, b, [w * .3, w * .3, w * .3], [0, h * .3, 0]); return l },
  aplica(g, w, h, d, c) { const l = M(c || '#f6efe4'); add(g, cyl, l, [w, h, d], [0, h / 2, 0]); return l },
  banda(g, w, h, d, c) { const l = M(c || '#f6efe4'); add(g, box, l, [w, h, d], [0, h / 2, 0]); return l },
  brad(g, w, h, d, c) { const v = M(c || '#2f6b3f'), l = M('#ffd48a'); add(g, cyl, M('#6b4a34'), [w * .12, h * .15, w * .12], [0, h * .07, 0]); [[1, .42, .3], [.78, .38, .53], [.52, .36, .77]].forEach(([k, a, y]) => add(g, cone, v, [w * k, h * a, d * k], [0, h * y, 0])); for (let i = 0; i < 16; i++) { const y = .16 + .7 * i / 16, r = (1 - y) * .52, a = i * 2.4; add(g, ball, l, [.055, .055, .055], [Math.cos(a) * w * r, h * y, Math.sin(a) * d * r]) } add(g, ball, l, [.13, .13, .13], [0, h * .97, 0]); return l },
  ghirlanda(g, w, h) { const l = M('#ffe2b0'); for (let i = 0; i < 6; i++) for (let j = 0; j < 4 + i % 3; j++) add(g, ball, l, [.045, .045, .045], [(i / 5 - .5) * w, h - j * h / 7, .02]); return l },
  termostat(g, w, h, d, c) { add(g, box, M(c || '#f3eee8'), [w, h, d], [0, h / 2, 0]); add(g, box, M('#2b2730'), [w * .6, h * .4, .005], [0, h * .55, d / 2]) },
  calorifer(g, w, h, d, c) { const m = M(c || '#f3eee8'), n = Math.max(3, Math.round(w / .09)); for (let i = 0; i < n; i++) add(g, box, m, [w / n * .8, h, d], [(i + .5) / n * w - w / 2, h / 2, 0]) },
  ac(g, w, h, d, c) { add(g, box, M(c || '#f6f3ef'), [w, h, d], [0, h / 2, 0]); add(g, box, M('#8f8890'), [w * .85, .03, .02], [0, .04, d / 2]) },
  dezumid(g, w, h, d, c) { add(g, box, M(c || '#e9e4de'), [w, h, d], [0, h / 2, 0]); for (let i = 0; i < 4; i++) add(g, box, M('#8f8890'), [w * .7, .015, .01], [0, h * (.6 + i * .08), d / 2]) },
  robot(g, w, h, d, c) { add(g, cyl, M(c || '#3a3a40'), [w, h, d], [0, h / 2, 0]); add(g, cyl, M('#b5abb0'), [w * .3, .03, d * .3], [0, h + .01, 0]) },
  centrala(g, w, h, d, c) { add(g, box, M(c || '#f3eee8'), [w, h, d], [0, h / 2, 0]); add(g, box, M('#2b2730'), [w * .5, h * .1, .01], [0, h * .25, d / 2]) },
  priza(g, w, h, d, c) { add(g, box, M(c || '#f3eee8'), [w, h, d], [0, h / 2, 0]); add(g, cyl, M('#8f8890'), [w * .6, .01, w * .6], [0, h / 2, d / 2], [Math.PI / 2, 0, 0]) },
  senzor(g, w, h, d, c) { add(g, box, M(c || '#f3eee8'), [w, h, d], [0, h / 2, 0]); add(g, ball, M('#cfc7cf'), [w * .5, h * .5, d], [0, h * .4, d / 2]) },
  senzor_jos(g, w, h, d, c) { add(g, cyl, M(c || '#dfe8ee'), [w, h, d], [0, h / 2, 0]) }, fum(g, w, h, d, c) { add(g, cyl, M(c || '#f3eee8'), [w, h, d], [0, h / 2, 0]) },
  camera(g, w, h, d, c) { add(g, box, M(c || '#f3eee8'), [w, h, d], [0, h / 2, 0]); add(g, cyl, M('#1b181d'), [w * .7, .02, w * .7], [0, h / 2, d / 2], [Math.PI / 2, 0, 0]) },
  auto(g, w, h, d, c) { const m = M(c || '#5f6b78'), k = M('#1f1d22'); add(g, box, m, [w, h * .42, d], [0, h * .4, 0]); add(g, box, k, [w * .86, h * .36, d * .55], [0, h * .78, -d * .06]); add(g, box, m, [w * .84, h * .05, d * .45], [0, h * .97, -d * .06]); for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, cyl, k, [.7, .24, .7], [x * w * .45, .35, z * d * .31], [0, 0, Math.PI / 2]); add(g, box, M('#fff4e0'), [w * .8, .1, .02], [0, h * .48, d / 2]) },
  pompa(g, w, h, d, c) { const l = M('#5b6b7a'); add(g, cyl, M(c || '#2f6fae'), [h * .7, w * .6, h * .7], [w * .08, h * .5, 0], [0, 0, Math.PI / 2]); add(g, cyl, M('#b9bcc0'), [h * .8, w * .18, h * .8], [-w * .3, h * .5, 0], [0, 0, Math.PI / 2]); add(g, box, M('#2b2730'), [w * .8, .03, d * .6], [0, .015, 0]); add(g, box, l, [.08, .03, .08], [w * .1, h * .9, 0]); return l },
  manometru(g, w, h, d) { add(g, cyl, M('#b9bcc0'), [w, d, w], [0, h / 2, 0], [Math.PI / 2, 0, 0]); add(g, cyl, M('#fbfaf6'), [w * .88, .004, w * .88], [0, h / 2, d / 2 + .002], [Math.PI / 2, 0, 0]); const a = new T.Group(); a.position.set(0, h / 2, d / 2 + .008); add(a, box, M('#c33322'), [w * .05, w * .4, .004], [0, w * .14, 0]); g.add(a); g.userData.ac = a },
  robinet(g, w, h) { const b = M('#b98a4a'); add(g, cyl, b, [h * .32, w, h * .32], [0, h * .4, 0], [0, 0, Math.PI / 2]); add(g, ball, b, [h * .55, h * .5, h * .5], [0, h * .4, 0]); const a = new T.Group(); a.position.y = h * .86; add(a, box, M('#c33322'), [w * .85, .03, .04], [w * .28, 0, 0]); g.add(a); g.userData.mn = a },
  dedurizator(g, w, h, d, c) { add(g, box, M(c || '#eceae5'), [w, h * .75, d], [0, h * .375, 0]); add(g, box, M('#2f4458'), [w * .9, h * .25, d * .9], [0, h * .87, 0]) },
  covor(g, w, h, d, c) { add(g, box, M(c || '#8a5a52'), [w, h, d], [0, h / 2, 0]) }, cutie(g, w, h, d, c) { add(g, box, M(c || '#b79f88'), [w, h, d], [0, h / 2, 0]) },
  scara_jos(g, w, h, d, c) { const m = M(c || '#a98767'), n = 14; for (let i = 0; i < n; i++) add(g, box, m, [w, .06, d / n + .02], [0, -h * (i + 1) / n + h / n - .03, -d / 2 + (i + .5) * d / n]) }, // seen through the hole in the floor
  scara(g, w, h, d, c) { const m = M(c || '#a98767'), n = 14; for (let i = 0; i < n; i++) add(g, box, m, [w, h * (i + 1) / n, d / n], [0, h * (i + 1) / n / 2, d / 2 - (i + .5) * d / n]) },
};
// Returns a group at once; file models fill it when loaded. ready() is called after that. g.userData.lum = glowing material
const umbre = g => g.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true } });
export function piesa(k, s, color, ready) {
  const def = MOBILA[k] || TIP[k], g = new T.Group(); if (!def || !s[1]) return g; const [w, h, d] = s, R = stare.real && PR, file = R ? PR.FISIER[k]?.[0] : def[2];
  if (!file) { g.userData.lum = ((R && PR.REAL[k]) || DRAW[k] || DRAW.cutie)(g, w, h, d, color) || null; if (R) umbre(g); return g }
  load(file).then(({ o, c, s: b, y }) => {
    if (g.userData.dead) return; const m = o.clone(true), own = new Map(); let big = null, most = 0;
    m.traverse(q => { if (!q.isMesh) return; q.material = own.get(q.material) || (() => { let z; if (R) { z = q.material.clone(); z.userData = {}; clip(z) } else z = M(q.material.color, { map: q.material.map || null }); own.set(q.material, z); z.userData.nume = q.material.name; return z })(); const n = q.geometry.index?.count || q.geometry.attributes.position.count, t = (q.material.userData.n = (q.material.userData.n || 0) + n); if (t > most) { most = t; big = q.material } });
    if (color && big) big.color.set(color); const f = new T.Group(); m.position.set(m.position.x - c.x, m.position.y - y, m.position.z - c.z); f.add(m); const r = R ? PR.FISIER[k][1] ?? 0 : def[4]?.r ?? 180; /* the small models face away from us, the scanned ones towards us */ f.rotation.y = r * Math.PI / 180; if (Math.abs(r) === 90) f.scale.set(d / (b.x || 1), h / (b.y || 1), w / (b.z || 1)); else f.scale.set(w / (b.x || 1), h / (b.y || 1), d / (b.z || 1)); g.add(f); if (R) umbre(g);
    if (TIP[k]) { let l = null; m.traverse(q => { if (q.isMesh && /lamp|light|glass|screen|white/i.test(q.material.userData.nume || '')) l = q.material }); g.userData.lum = l } ready?.(g)
  }).catch(() => { DRAW.cutie(g, w, h, d, color); ready?.(g) }); return g
}
export function free(g) { g.userData.dead = true; g.traverse(o => { if (o.isMesh) o.material.dispose?.() }) } // shapes and files stay cached for the next draw
