// The user's own 3D model of the car: a .glb kept only on this device (IndexedDB), never part of the app or of the configuration file.
import * as T from 'three';
const baza = () => new Promise((da, nu) => { const r = indexedDB.open('casa3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('modele'); r.onsuccess = () => da(r.result); r.onerror = () => nu(r.error) });
export const cu = async (mod, f) => { const b = await baza(); try { return await new Promise((da, nu) => { const t = b.transaction('modele', mod), r = f(t.objectStore('modele')); t.oncomplete = () => da(r.result); t.onerror = t.onabort = () => nu(t.error) }) } finally { b.close() } };
export const citeste = () => cu('readonly', s => s.get('auto')).catch(() => null), scoate = () => cu('readwrite', s => s.delete('auto'));
async function deschide(x) { // -> what piese.js places: the scene, its middle, size and lowest point
  const { GLTFLoader } = await import('./gltf.min.js'), g = await new GLTFLoader().parseAsync(x.date, ''); let n = 0; g.scene.traverse(o => { if (o.isMesh) n += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3 }); if (!n) throw new Error('Fișierul nu conține niciun obiect 3D.');
  const b = new T.Box3().setFromObject(g.scene); return { o: g.scene, c: b.getCenter(new T.Vector3()), s: b.getSize(new T.Vector3()), y: b.min.y, n: Math.round(n), autor: g.asset?.copyright || '' }
}
export async function pune(f) { // checks before keeping
  if (f.size > 40e6) throw new Error('Fișierul are peste 40 MB. Alege unul mai mic.'); const date = await f.arrayBuffer(); if (new DataView(date).getUint32(0, true) !== 0x46546C67) throw new Error('Nu este un model .glb.');
  const q = await deschide({ date }); if (q.s.z < q.s.x) throw new Error('Mașina trebuie să fie cu botul spre axa Z a modelului.'); await cu('readwrite', s => s.put({ date, nume: f.name, autor: q.autor, n: q.n, mb: f.size / 1e6 }, 'auto')); return q
}
let P = null; export const model = () => P ??= citeste().then(x => x ? deschide(x) : null).catch(x => { console.warn(x); return null }), uita = () => { P = null };
