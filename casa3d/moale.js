// Soft parts shared by sofas and beds: cushions, pillows and a quilt, simulated as cloth in Blender (blender/parti.py, plapuma.py).
// One shape serves every size: the edges and their folds keep their real width, only the middle stretches.
import * as T from 'three';
let P = null; const G = new Map(); export const gata = () => !!P;
export const incarca = async () => { if (P) return; const { GLTFLoader } = await import('./gltf.min.js'), g = await new GLTFLoader().loadAsync('./real/parti.glb'), q = {}; g.scene.updateMatrixWorld(true); const v = new T.Vector3(), b = new T.Box3();
  g.scene.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, p = new Float32Array(a.count * 3); b.makeEmpty(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); b.expandByPoint(v); v.toArray(p, i * 3) } q[o.name] = { p, i: o.geometry.index.array, a: b.min.toArray(), b: b.max.toArray() } }); P = q };
// uv in metres, seen from the side each corner faces
const uvMetri = g => { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); u[i * 2] = y >= x && y >= z || z >= x ? p.getX(i) : p.getZ(i); u[i * 2 + 1] = y >= x && y >= z ? p.getZ(i) : p.getY(i) } g.setAttribute('uv', new T.BufferAttribute(u, 2)) };
const intinde = (x, a, A, m) => { m = Math.min(m, a * .8, A * .8); const s = Math.abs(x), r = a - m; return Math.sign(x) * (s <= r ? s / r * (A - m) : A - a + s) };
const forma = (k, f) => { if (!G.has(k)) { const [p, i] = f(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(i, 1)); g.computeVertexNormals(); uvMetri(g); G.set(k, g) } return G.get(k) };
// like a box of [w, h, d]; the thinnest side is the thickness of the cushion
export function perna(k, w, h, d) {
  const ax = h <= w && h <= d ? 1 : d <= w ? 2 : 0; return forma([k, w, h, d].map(q => q.toFixed?.(2) ?? q) + '', () => {
    const { p, i, a, b } = P[k], q = new Float32Array(p.length), c = a.map((v, j) => (v + b[j]) / 2), e = a.map((v, j) => (b[j] - v) / 2), S = [ax === 0 ? d : w, ax === 0 ? w : ax === 1 ? h : d, ax === 1 ? d : h]; for (let j = 0; j < p.length; j += 3) { const x = intinde(p[j] - c[0], e[0], S[0] / 2, .12), y = (p[j + 1] - c[1]) / e[1] * S[1] / 2, z = intinde(p[j + 2] - c[2], e[2], S[2] / 2, .12); const [X, Y, Z] = ax === 1 ? [x, y, z] : [x, -z, y]; q[j] = ax ? X : Z; q[j + 1] = Y; q[j + 2] = ax ? Z : -X } return [q, i] })
}
// quilt over a mattress of width w: origin in the middle of the mattress width, at its top and its foot; l long, hanging `jos` on three sides
export const plapuma = (w, l, jos) => forma(`pl${w.toFixed(2)},${l.toFixed(2)},${jos.toFixed(2)}`, () => { const { p, i, a, b } = P.plapuma, q = new Float32Array(p.length), sus = .47, picior = 1; for (let j = 0; j < p.length; j += 3) { const y = p[j + 1] - sus, z = p[j + 2] - picior; q[j] = intinde(p[j], .8, w / 2, .3); q[j + 1] = y < 0 ? y * jos / sus : y; q[j + 2] = z > -.35 ? z : -.35 + (z + .35) * (l - .35) / (picior - a[2] - .35) } void b; return [q, i] })
