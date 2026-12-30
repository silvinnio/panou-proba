// Moving pictures of the effects, for the lists where they are chosen: <canvas data-mo="cald:lava">, "vr:ploaie:2" (weather), "vk:3" (weather
// together) or "sem:A5" (alarm sign). The effects of the house are the real ones, drawn on a small model room by a small renderer of its own,
// which lives only while such a picture is on the screen.
import * as T from 'three'; import { Efecte, STILURI, PALETE } from './efecte.js'; import { Incarcare } from './incarcare.js'; import { CAT, COMBO } from './vremea.js'; import { semn, picteaza } from './alarme.js';
const LAT = 264, INALT = 180, PAS = 60; let R = null, pornit = 0, optiuni = () => ({}); const S = new Map();
export const leaga = f => { optiuni = f }; // f() -> what is chosen now: colours, strength
export const mostra = (cod, cls = '') => `<canvas class="mo ${cls}" width="${LAT}" height="${INALT}" data-mo="${cod}" aria-hidden="true"></canvas>`;
const M = c => new T.MeshLambertMaterial({ color: c }), cutie = (p, m, [w, h, d], [x, y, z]) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o };

// ---- the model: one room, a door in its back wall, a heater, a sensor; or a garage with a car on the charger
function scena(fel, stil) {
  const s = new T.Scene(), G = new T.Group(), W = 4.4, D = 3.2, cam = new T.PerspectiveCamera(34, LAT / INALT, .1, 40); s.background = new T.Color('#17141a'); s.add(new T.HemisphereLight('#fff4e4', '#3a3440', 2.6), G); const zid = M('#8d857c'), pod = M('#4d3a2c');
  const c = { id: 'c', e: 'x', r: [0, 0, W, D] }, K = { cam: { c }, G: { x: G }, usi: [], treceri: { x: [] }, mk: new Map(), plan: { etaje: [{ id: 'x', mobila: [] }] }, stamp: 1, real: false }, o = { ...optiuni(), [fel]: stil }, fx = new Efecte(K); fx.set(o); K.fx = fx; let tic = null;
  cutie(G, pod, [W, .05, D], [W / 2, .025, D / 2]);
  if (fel === 'inc') {
    cutie(G, zid, [W, 1.5, .1], [W / 2, .75, -.05]); const g = new T.Group(), p = new T.Group(), V = M('#dfe3e8'), N = M('#23262b'), L = 3.3, w = 1.5, h = 1.15; g.position.set(W / 2, 0, D / 2 + .25); p.position.y = .05; p.rotation.y = -Math.PI / 2; g.add(p); G.add(g);
    cutie(p, V, [w, h * .42, L], [0, h * .42, 0]); cutie(p, N, [w * .84, h * .34, L * .52], [0, h * .78, -.15]); cutie(p, V, [w * .8, .05, L * .46], [0, h * .97, -.15]); for (const x of [-1, 1]) for (const z of [-1, 1]) { const r = new T.Mesh(new T.CylinderGeometry(.26, .26, .2, 20), N); r.rotation.z = Math.PI / 2; r.position.set(x * (w / 2 - .06), .26, z * L * .31); p.add(r) }
    const I = new Incarcare(K); I.pune({ i: { room: 'c', poz: 1, key: 'm', id: 'm' }, g, p, s: [w, h, L] }, { la: true, curge: true, soc: 62, kw: 7.4, rest: '' }); const sus = stil.includes('ecran'); cam.position.set(W / 2 + .5, sus ? 2.7 : 3.1, sus ? 7.4 : 6.2); cam.lookAt(W / 2 - .1, sus ? 1 : .6, 1.2)
  } else if (fel === 'err') {
    const g = new T.Group(), p = new T.Group(); p.position.y = .05; g.position.set(W / 2, 0, D / 2); g.add(p); G.add(g); cutie(p, M('#cfd3d8'), [.5, .5, .4], [0, .25, 0]); fx.erori([{ i: { poz: 1, s: [.5, .5, .4], id: 'd' }, g, p }]); const sus = ['coloana', 'fum', 'inele', 'triunghi', 'flacara', 'semnal'].includes(stil); cam.position.set(W / 2, sus ? 1.9 : 2.7, sus ? 5.9 : 4.8); cam.lookAt(W / 2, sus ? 1.05 : .3, D / 2)
  } else if (fel === 'tv') {
    cutie(G, zid, [W, 1.9, .1], [W / 2, .95, -.05]); cutie(G, M('#8a5a3a'), [2, .42, .42], [W / 2, .25, .24]); const g = new T.Group(), p = new T.Group(); g.position.set(W / 2, 0, .22); p.position.y = .5; g.add(p); G.add(g); cutie(p, M('#15171a'), [1.75, 1, .06], [0, .55, 0]); K.cam.c.r = [0, 0, W, D]; fx.tv.pune([{ i: { poz: 1, key: 'tv', id: 'tv', room: 'c' }, s: [1.75, 1.1, .1], g, p }]); cam.position.set(W / 2 + .5, 1.75, 4.5); cam.lookAt(W / 2, .82, .3)
  } else {
    const uw = 1.05, uh = 1.9, ux = W * .66, perete = fel === 'usi' ? 2.25 : 1.95; cutie(G, zid, [ux - uw / 2, perete, .1], [(ux - uw / 2) / 2, perete / 2, -.05]); cutie(G, zid, [W - ux - uw / 2, perete, .1], [W - (W - ux - uw / 2) / 2, perete / 2, -.05]); if (perete > uh) cutie(G, zid, [uw, perete - uh, .1], [ux, uh + (perete - uh) / 2, -.05]); if (fel !== 'usi') cutie(G, zid, [.1, perete, D], [-.05, perete / 2, D / 2]);
    // the door: hung on the left, open outwards
    const P = new T.Group(); P.position.set(ux, 0, -.05); G.add(P); const foaie = M('#a9784f'), canat = new T.Group(); canat.position.x = -uw / 2; canat.rotation.y = 1.15; cutie(canat, foaie, [uw, uh, .05], [uw / 2, uh / 2, 0]); P.add(canat); const rama = M('#6b5442'); for (const x of [-1, 1]) cutie(P, rama, [.06, uh, .14], [x * uw / 2, uh / 2, 0]); cutie(P, rama, [uw + .06, .06, .14], [0, uh, 0]);
    const u = { e: 'x', o: { s: ux, w: uw, h: uh, jos: 0 }, h: uh, P, deschis: true, q: { t: -1, ux: 1, uz: 0, nx: 0, nz: 1, off: 0, parti: [{ poz: 'c', a: 0, b: W }] } }; K.usi.push(u);
    if (fel === 'cald' || fel === 'vent') { const a = new T.Group(), p = new T.Group(); a.position.set(W * .27, 0, .12); a.add(p); G.add(a); cutie(p, M('#e6e8ea'), [1.1, .55, .1], [0, .4, 0]); K.mk.set('a', { i: { room: 'c', poz: 1, tip: 'calorifer', kind: 'termostat' }, g: a, p }) }
    if (fel === 'usi') {
      if (stil === 'puls') tic = t => { u.stFx = 'inchis'; if (!(u.panaLa > performance.now() + 900)) fx.deschidere(u, true, false, performance.now()) }; else fx.deschidere(u, true, false, 0); const f = fx.foaie(true); if (f) foaie.color.set(f); if (stil === 'contur') rama.color.set('#ff9a3d');
      const sus = ['semn', 'puls', 'punct'].includes(stil); cam.position.set(ux - .35, sus ? 2 : 2.3, sus ? 5.1 : 4.6); cam.lookAt(ux - .05, stil === 'semn' ? 1.42 : 1, .2)
    } else { fx.camere({ c: { ef: [{ tip: fel }] } }); if (fel === 'cald' && stil === 'contur') { const q = new T.LineLoop(new T.BufferGeometry().setFromPoints([[.05, .05], [W - .05, .05], [W - .05, D - .05], [.05, D - .05]].map(([x, z]) => new T.Vector3(x, .1, z))), new T.LineBasicMaterial({ color: '#ff9a3d' })); G.add(q) } const sus = ['abur', 'scantei', 'flacari'].includes(stil) || fel !== 'cald'; cam.position.set(W / 2 + .8, sus ? 4.1 : 5, sus ? 6.4 : 5.6); cam.lookAt(W / 2, sus ? .45 : .2, D / 2 - .1) }
  }
  s.traverse(x => { if (x.isMesh && x.material.isShaderMaterial) x.frustumCulled = false });
  return { s, cam, fx, tic };
}
const numai = { mic: '#d8872f', fara: '#7b7480' }; // no picture on the house: only the small icon, or nothing
function doarSemn(g, w, h, stil, t) { g.fillStyle = '#17141a'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); const r = h * .27; g.globalAlpha = stil === 'mic' ? .75 + .25 * Math.sin(t * 3) : 1; g.fillStyle = numai[stil]; if (stil === 'mic') { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#17141a'; g.beginPath(); g.arc(0, 0, r * .38, 0, 7); g.fill() } else { g.strokeStyle = numai.fara; g.lineWidth = r * .16; g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.moveTo(-r * .56, r * .56); g.lineTo(r * .56, -r * .56); g.stroke() } g.restore() }
function casa3(g, w, h, fel, stil, t, acum) {
  if (stil in numai) return doarSemn(g, w, h, stil, t); if (!STILURI[fel]?.[1][stil.split(',')[0]]) return; const O = optiuni(), k = fel + stil; let q = S.get(k); const ch = O.paleta + O.putere; if (!q || q.ch !== ch) { if (q) gata(q); q = scena(fel, stil); q.ch = ch; S.set(k, q) }
  if (!R) { R = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); R.setPixelRatio(1); R.setSize(LAT, INALT, false); R.outputColorSpace = T.SRGBColorSpace; R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); inchide() }) }
  q.tic?.(t); q.fx.tick(t, acum); q.fx.ecran(R, null); R.render(q.s, q.cam); g.drawImage(R.domElement, 0, 0, w, h);
}
// ---- the weather: a small house in a yard, with the drawing around it
const HA = 7; function curte(g, w, h, L, t) {
  const y0 = h * .72, sc = h / 9.5, p = (x, y, z) => { const k = 1 + z * .045; return [w / 2 + (x * .94 + z * .12) * sc * k, y0 - y * sc * k * .86 + z * sc * .36 * k, sc * k] }, poli = (c, ...Q) => { g.fillStyle = c; g.beginPath(); Q.forEach((q, i) => { const [x, y] = p(...q); i ? g.lineTo(x, y) : g.moveTo(x, y) }); g.fill() };
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#26364a'); q.addColorStop(.55, '#41546a'); q.addColorStop(.56, '#2c4a2b'); q.addColorStop(1, '#1f3620'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  const cas = () => { poli('#d9d2c8', [-1.7, 0, 1], [1.7, 0, 1], [1.7, 1.9, 1], [-1.7, 1.9, 1]); poli('#a83f33', [-2, 1.85, 1.1], [2, 1.85, 1.1], [1.3, 3.1, 0], [-1.3, 3.1, 0]); poli('#ffd98a', [-1.1, .7, 1], [-.3, .7, 1], [-.3, 1.4, 1], [-1.1, 1.4, 1]); poli('#6b4a35', [.4, 0, 1], [1, 0, 1], [1, 1.35, 1], [.4, 1.35, 1]) }; cas();
  const v = { g, t, p, W: w, H: h, rx: 1, rz: 0, cx: 0, cz: 0, A: HA, w: .55, q: .7, n: .42, z: 1, az: 2.5 }; for (const f of L) { g.save(); f(v); g.restore() }
}
const VREMI = [['soare', 'ploaie'], ['ploaie'], ['ploaie', 'fulger'], ['soare', 'nori'], ['nori'], ['ninge'], ['ploaie', 'ninge'], ['soare'], ['nori'], ['soare', 'ninge']];
function deseneaza(c, t, acum) {
  const [f, a, b] = c.dataset.mo.split(':'), g = c.getContext('2d'), w = c.width, h = c.height; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
  if (f === 'sem') { if (semn[a]) { g.fillStyle = '#17141a'; g.fillRect(0, 0, w, h); picteaza(g, semn[a], t, w / 2, h / 2, h * .94) } } else if (f === 'vr') { const e = CAT[a]?.[2][+b]; if (e) curte(g, w, h, [e[1]], a === 'fulger' ? t * 1.8 : t) } else if (f === 'vk') { const e = COMBO[+a]; if (e) curte(g, w, h, [...(VREMI[+a] || []).map(k => CAT[k][2][0][1]), e[3]], t) } else casa3(g, w, h, f, a, t, acum);
}
const gata = q => { q.fx.uita(); q.s.traverse(x => { x.geometry?.dispose(); if (x.material) { x.material.map?.dispose?.(); x.material.dispose() } }) };
function inchide() { for (const q of S.values()) gata(q); S.clear(); const r = R; R = null; if (r) { r.dispose(); r.forceContextLoss() } }
// One loop for all of them; when none is left it ends and gives the memory back. When movement is turned off in the system: one still picture.
export function porneste() {
  if (pornit) return; pornit = 1; const lin = matchMedia('(prefers-reduced-motion:reduce)').matches; let u = 0, gol = 0, med = 0; const f = t => {
    const L = [...document.querySelectorAll('canvas[data-mo]')]; if (!L.length) { if (++gol > 90) { pornit = 0; inchide(); return } requestAnimationFrame(f); return } gol = 0; requestAnimationFrame(f); if (document.hidden || t - u < Math.max(PAS, med * 2.5)) return; u = t; const a = performance.now(); let nou = 0;
    for (const c of L) { const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || c.clientHeight && c.closest('ul,#fo,.foaie')?.getBoundingClientRect().bottom < r.top) continue; const k = c.dataset.mo + optiuni().paleta + optiuni().putere, prim = c.dataset.gata !== k; if (lin && !prim) continue; if (prim && ++nou > 2) continue; /* two new ones at a time, so the list opens at once */ try { deseneaza(c, lin ? 1.35 : t / 1000, t) } catch (e) { if (!c.dataset.err) { c.dataset.err = 1; console.warn('preview', c.dataset.mo, e) } } c.dataset.gata = k }
    if (!nou) med += (performance.now() - a - med) * .2;
  }; requestAnimationFrame(f);
}
new MutationObserver(() => { if (!pornit && document.querySelector('canvas[data-mo]')) porneste() }).observe(document.body, { childList: true, subtree: true });
