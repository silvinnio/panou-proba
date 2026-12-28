// Stone floors drawn by the app: marble, travertine, granite, terrazzo and plain tiles, in tiles of any size.
// The stone is a picture made once in the browser; the tiles, their joints and the turn of each tile are worked out by the graphics card.
import * as T from 'three';
// name, base colour, size of the picture in metres
export const PIATRA = {
  marmura: ['Marmură albă Carrara', '#eeeeec', 2.2], calacatta: ['Marmură Calacatta, vine aurii', '#f5f2ec', 2.6], statuario: ['Marmură Statuario, vine groase', '#f6f6f5', 2.8],
  crem: ['Marmură Crema Marfil', '#e6d6bb', 2], gri: ['Marmură gri Pietra', '#5b5d60', 2.4], neagra: ['Marmură neagră Marquina', '#17181a', 2.6],
  verde: ['Marmură verde Guatemala', '#23402f', 1.8], maro: ['Marmură maro Emperador', '#4c352a', 1.8], roz: ['Marmură roz Portogallo', '#e2b9a7', 2], albastra: ['Marmură albastră Azul', '#8fa9bb', 2],
  travertin: ['Travertin', '#dccbb0', 1.6], onix: ['Onix miere', '#e2a95c', 1.8], granit: ['Granit gri', '#8f8f8e', .7], granit_n: ['Granit negru', '#26272a', .7], terrazzo: ['Terrazzo (mozaic)', '#e9e5dd', 1.1], portelan: ['Plăci porțelanate uni', '#d9d5ce', 2.4]
};
export const MARIMI = { '30x30': [30, 30], '45x45': [45, 45], '60x60': [60, 60], '80x80': [80, 80], '100x100': [100, 100], '120x120': [120, 120], '30x60': [60, 30], '20x120': [120, 20], '60x120': [120, 60], '120x240': [240, 120], '10x10': [10, 10] }, MONTAJ = { drept: 'Drept', jumatate: 'Decalat la jumătate, ca zidăria', treime: 'Decalat la o treime', romb: 'În romb, la 45°', intreg: 'Fără rosturi, dintr-o bucată' };
export const DALA = { l: 60, w: 60, rost: 2, culr: '#b9b4ab', mod: 'drept', luciu: 80 };
const N = 512, tab = new Map(); let foaie; // all stones are in one picture, 4 by 4, in the order above (drawn by unelte/piatra-generator.js)
export function poza(k, gata) {
  if (tab.has(k)) return tab.get(k); const i = Object.keys(PIATRA).indexOf(k), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = N; cv.dataset.piatra = 1; g.fillStyle = PIATRA[k][1]; g.fillRect(0, 0, N, N); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; tab.set(k, t);
  if (!foaie) { foaie = new Image(); foaie.src = './real/t/piatra.webp' } foaie.decode().then(() => { g.drawImage(foaie, i % 4 * N, (i >> 2) * N, N, N, 0, 0, N, N); t.needsUpdate = true; gata?.() }, () => { }); return t
}
// Lays the stone in tiles. m = a material whose picture is `poza(k)`; the pattern is set out from the middle of the room, as a tiler does.
// or, in an open space, from the middle of its largest room, so the joints run on from one room into the next.
export function dale(m, k, d, [x, z, w, h], real) {
  const o = { ...DALA, ...d }, a = m.onBeforeCompile, fara = o.mod === 'intreg', U = { dDim: { value: new T.Vector4(Math.max(3, o.l) / 100, Math.max(3, o.w) / 100, fara ? 0 : Math.max(0, o.rost) / 2000, PIATRA[k][2]) }, dOr: { value: new T.Vector3(x + w / 2, z + h / 2, o.mod === 'romb' ? Math.SQRT1_2 : 1) }, dMod: { value: fara ? -1 : o.mod === 'jumatate' ? .5 : o.mod === 'treime' ? 1 / 3 : 0 }, dRo: { value: new T.Color(o.culr) }, dLu: { value: o.lum ? real ? 1.1 : .8 : 0 } };
  m.onBeforeCompile = s => { a(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDl = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDl; uniform vec4 dDim; uniform vec3 dOr, dRo; uniform float dMod, dLu; float dRost = 0.; float dH(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }')
      .replace('#include <map_fragment>', `{ vec2 p = vDl.xz - dOr.xy; if (dOr.z < 1.) p = vec2(p.x + p.y, p.y - p.x) * dOr.z; vec2 g = p / dDim.w, gx = dFdx(g), gy = dFdy(g); float px = max(length(dFdx(p)), length(dFdy(p)));
if (dMod >= 0.) { vec2 q = p / dDim.xy; float r = floor(q.y); q.x += dMod * r; vec2 c = floor(q), f = (q - c) * dDim.xy, e = min(f, dDim.xy - f); float h = dH(c), hh = dH(c + 7.3); g = (h > .5 ? -1. : 1.) * g + vec2(h, hh) * 13.; if (h > .5) { gx = -gx; gy = -gy; }
  float d = min(e.x, e.y), l = dDim.z; dRost = smoothstep(l + px * .7, l - px * .7, d) * clamp(l * 3. / max(px, 1e-5), .4, 1.); diffuseColor.rgb *= .965 + .07 * hh; }
vec3 st = textureGrad(map, g, gx, gy).rgb; diffuseColor.rgb = mix(diffuseColor.rgb * st, dRo, dRost); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, dRo * dLu, dRost);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, dRost);') }; m.customProgramCacheKey = () => 'dale'; return m
}
