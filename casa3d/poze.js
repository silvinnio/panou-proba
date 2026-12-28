// Small pictures of materials, doors, walls, roofs and pieces, for the lists where they are chosen. A picture is named by a code:
//   ic|<icon>   pod|<floor>|{dala}|colour   zid|<finish>|colour   per|<kind of wall>   usa|<type>|{fel,can,cul}   acop|<type>   pi|<piece>|{options}|colour   disp|<look>
// Materials are always drawn with their real picture, also when the house is in the plain style. Drawn once, then kept.
import * as T from 'three'; import { Atelier } from './catalog.js'; import { stare, mat, matPodea, matPerete } from './real.js'; import { MOBILA, TIP } from './modele.js'; import { PAR, implicit } from './forme.js'; import { canat } from './geom.js'; import { svgIcon } from './iconuri.js';
export const LAT = 256, INALT = 176; const tinute = new Map(), coada = new Set(); let A = null, AR = null, lucru = 0, tic = 0;
const cuReal = f => { const v = stare.real; stare.real = true; try { return f() } finally { stare.real = v } };
const cutie = (g, m, [w, h, d], [x, y, z]) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o };
const J = s => { try { return s ? JSON.parse(s) : {} } catch { return {} } };

function podea(k, dala, cul) { const g = new T.Group(), W = 2.4, D = 1.9, s = new T.Shape([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].map(q => new T.Vector2(...q))), G = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); G.rotateX(Math.PI / 2); g.add(new T.Mesh(G, matPodea({ id: 'x', nume: '', r: [-W / 2, -D / 2, W, D], pard: k, dala, podea: cul || undefined }))); return g }
function zid(k, cul) { const g = new T.Group(); cutie(g, k ? matPerete({ m: k, cul: cul || undefined }) : mat('#efe6dc', { r: .85 }), [2.2, 1.6, .12], [0, .8, 0]); return g }
function usa(tip, o) {
  const [w, jos, sus] = { usa: [.9, 0, 2.1], dubla: [1.6, 0, 2.1], fereastra: [1.3, .9, 2.2], fus: [1.7, 0, 2.2], glisanta: [2.2, 0, 2.2], garaj: [2.4, 0, 2.2], deschis: [1.2, 0, 2.3] }[tip] || [1, 0, 2.1], g = new T.Group(), H = 2.6, W = w + (tip === 'usa' || o.fel === 'culis' ? 1.5 : .9), P = mat('#d9cfc3', { r: .9 }), R = mat(['usa', 'dubla'].includes(tip) ? '#8a6a4e' : '#3b3a3c', { r: .5 }), S = mat('#cfe3ec', { r: .05, transparent: true, opacity: .45 }), L = mat(o.cul || '#b98a5e', { t: 'stejar', q: .7, n: .4 }), gl = ['fereastra', 'glisanta', 'fus'].includes(tip), h = sus - jos;
  cutie(g, P, [(W - w) / 2, H, .14], [-(W + w) / 4, H / 2, 0]); cutie(g, P, [(W - w) / 2, H, .14], [(W + w) / 4, H / 2, 0]); cutie(g, P, [w, H - sus, .14], [0, (H + sus) / 2, 0]); if (jos) cutie(g, P, [w, jos, .14], [0, jos / 2, 0]); if (tip === 'deschis') return g;
  for (const x of [-1, 1]) cutie(g, R, [.05, h, .18], [x * w / 2, jos + h / 2, 0]); cutie(g, R, [w + .05, .05, .18], [0, sus, 0]); if (jos) cutie(g, R, [w + .05, .05, .2], [0, jos, 0]);
  if (tip === 'garaj') { for (let i = 0; i < 3; i++) cutie(g, mat('#d9d7d3', { r: .5 }), [w - .06, h / 5 - .02, .05], [0, sus - (i + .5) * h / 5, 0]); return g }
  const foaie = (b, k) => { const f = new T.Group(), c = b * k / 2; if (gl) { cutie(f, S, [b - .08, h - .1, .012], [c, h / 2, 0]); for (const x of [.03, b - .03]) cutie(f, R, [.06, h - .05, .05], [x * k, h / 2, 0]); for (const y of [.05, h - .05]) cutie(f, R, [b, .06, .05], [c, y, 0]) } else { cutie(f, L, [b, h - .03, .045], [c, h / 2, 0]); cutie(f, R, [.13, .025, .13], [(b - .1) * k, h * .48, 0]) } f.position.y = jos; g.add(f); return f };
  const c = canat({ tip, w, fel: o.fel, can: o.can && +o.can }, 1, 0, -1), a = (gl ? 42 : 58) * Math.PI / 180;
  if (c.fel === 'bal') { if (tip === 'fus') { const f = foaie(w / 2, 1), q = foaie(w / 2, 1); f.position.x = -w / 2; q.position.x = 0; f.rotation.y = -a } else if (c.dub) { const f = foaie(w / 2, 1), q = foaie(w / 2, -1); f.position.x = -w / 2; q.position.x = w / 2; f.rotation.y = -a; q.rotation.y = a } else { const f = foaie(w, 1); f.position.x = -w / 2; f.rotation.y = -a } }
  else if (c.fel === 'glis') { const f = foaie(w / 2, 1), q = foaie(w / 2, 1); f.position.x = -w / 2; q.position.set(-w / 2 + w * .22, jos, .06) } else if (c.fel === 'perete') { if (c.dub) { const f = foaie(w / 2, 1), q = foaie(w / 2, 1); f.position.set(-w / 2 - w * .3, 0, .11); q.position.set(w * .3, 0, .11) } else { const f = foaie(w, 1); f.position.set(-w / 2 + w * .6, jos, .11) } } else { const f = foaie(w, 1); f.position.x = -w / 2; f.rotation.x = .24 }
  return g
}
function acoperis(k) { const g = new T.Group(), W = 3.4, D = 2.4, h = 1.3, P = mat('#e6ddd0', { r: .9 }), R = mat('#a83f33', { r: .8, side: T.DoubleSide }); cutie(g, P, [W, h, D], [0, h / 2, 0]); if (k === 'plat') cutie(g, mat('#8d8790'), [W + .2, .12, D + .2], [0, h + .06, 0]); else if (k !== 'fara') { const a = W / 2 + .2, b = D / 2 + .2, r = k === 'doua' ? a : a - b * .95, y = h + 1, v = [[-a, h, b], [a, h, b], [r, y, 0], [-r, y, 0], [a, h, -b], [-a, h, -b]], F = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]], G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(F.flatMap(f => f.flatMap(i => v[i])), 3)); G.computeVertexNormals(); g.add(new T.Mesh(G, R)) } return g }

const studio = real => { if (real) return AR ??= cuReal(() => new Atelier()); return A ??= new Atelier() }, inchide = () => { A?.free(); AR?.free(); A = AR = null };
const asteapta = ms => new Promise(r => setTimeout(r, ms));
async function face(cod) {
  const [f, k, p, cul] = cod.split('|'), cv = document.createElement('canvas'); cv.width = LAT; cv.height = INALT; let S, u = .5, v = .3, z = 1.04;
  if (f === 'ic') { const s = svgIcon(k), im = new Image(), q = s.match(/<img[^>]*src="([^"]+)"/)?.[1]; im.src = q || 'data:image/svg+xml,' + encodeURIComponent(s.replace(/<svg/, '<svg xmlns="http://www.w3.org/2000/svg" color="#f3eee8" width="96" height="96" ').replace(/ class="[^"]*"/, ' fill="none" stroke="#f3eee8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"')); await im.decode(); cv.getContext('2d').drawImage(im, (LAT - 96) / 2, (INALT - 96) / 2, 96, 96); return { cv, picta() { }, S: {} } }
  if (f === 'pi' || f === 'disp') { S = studio(false); const d = f === 'pi' ? MOBILA[k] : TIP[k]; if (!d) return null; const o = J(p); S.pune({ m: k, s: o.jos ? [d[3][0], 1, d[3][2]] : [...d[3]], p: PAR[k] ? { ...implicit(k), ...o } : undefined, cul: cul || undefined }); for (let i = 0; i < 70 && !S.g.children.length; i++) await asteapta(40); if (f === 'disp' && d[3][0] > d[3][2] * 2.5) u = .35 }
  else { S = studio(true); const g = cuReal(() => f === 'pod' ? podea(k, p ? J(p) : undefined, cul) : f === 'zid' ? zid(k, p) : f === 'usa' ? usa(k, J(p)) : f === 'acop' ? acoperis(k) : null); if (!g) return null; S.grup(g); if (f === 'pod') { v = .75; u = .4; z = 1.1 } else if (f === 'zid') { u = .3; v = .12; z = 1.2 } else if (f === 'usa') { u = .45; v = .2 } }
  const picta = () => S.poza(cv, u, v, z); picta(); return { cv, picta, S }
}
// The textures arrive after the shapes: every picture is drawn at once as it is, and once more when nothing new has come for a while.
const iar = new Set(); let nou = 0;
async function lucreaza() {
  if (lucru) return; lucru = 1; clearTimeout(tic);
  while (coada.size || iar.size) {
    if (!coada.size) { for (let i = 0; i < 5; i++) { await asteapta(80); if (nou) { nou = 0; i = 0 } if (coada.size) break } if (coada.size) continue; for (const c of iar) coada.add(c); iar.clear() }
    const cod = coada.values().next().value, q = tinute.get(cod); coada.delete(cod); if (!q || q.gata) continue;
    try { const r = await face(cod); if (!r) { q.gata = 1; continue } r.S.nou = () => nou = 1; q.cv = r.cv; arata(cod); if (q.dat) q.gata = 1; else { q.dat = 1; iar.add(cod) } await asteapta(0) } catch (e) { q.gata = 1; console.warn('picture', cod, e) }
  }
  lucru = 0; tic = setTimeout(() => { if (!lucru) inchide() }, 15000)
}
const arata = cod => { const q = tinute.get(cod); for (const c of document.querySelectorAll('canvas[data-pz]')) if (c.dataset.pz === cod) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(q.cv, 0, 0, c.width, c.height) } };
const chei = () => stare.real ? 'r' : 's'; let stil = '';
export function cere(c) { const cod = c.dataset.pz; if (stil !== chei()) { stil = chei(); for (const k of [...tinute.keys()]) if (/^(pi|disp)/.test(k)) tinute.delete(k) } let q = tinute.get(cod); if (!q) tinute.set(cod, q = {}); if (q.cv) arata(cod); if (!q.gata) { coada.add(cod); lucreaza() } }
export const poza = (cod, cls = '') => `<canvas class="pz ${cls}" width="${LAT}" height="${INALT}" data-pz="${cod.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" aria-hidden="true"></canvas>`;
