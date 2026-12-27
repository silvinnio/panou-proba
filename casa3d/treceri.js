// The way from one floor to another: the view stays where it is, the floors go up or down and one fades into the other.
// fel(k, s, H) says where the floors stand at the time k (0..1); s = 1 up, -1 down; H = the height between the two floors.
//   a, b: how high the old and the new floor stand (m, 0 = its usual place); ga, gb: how much of its height is there (1 = whole)
// taie: the moments when the picture changes over: [when, until when it fades, the old floor stays, the new floor is there, 'perdea' = uncovered from an edge]
const e3 = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, q = (k, a, b) => e3((k - a) / (b - a)), PLAT = .04;
export const TRECERI = {
  lift: ['Lift', 'Etajul vechi pleacă în jos sau în sus, iar cel nou vine în locul lui. Se topesc unul în altul la mijloc.', () => ({ taie: [[.4, .8, 0, 1]], la: (k, s) => ({ a: -s * 7 * e3(k * .9), b: s * 7 * (1 - e3(.1 + k * .9)) }) })],
  capac: ['Capac', 'Doar etajul de sus se mișcă: se ridică și dispare, sau coboară și se așază peste cel de jos.', s => s < 0 ? { taie: [[.38, .85, 0, 1]], la: (k, s, H) => ({ a: 7 * q(k, 0, .8) , b: -H * (1 - q(k, .1, 1)) }) } : { taie: [[0, .45, 1, 1], [.84, 1, 0, 1]], la: (k, s, H) => ({ a: -H * q(k, 0, .8), b: 7 * (1 - q(k, 0, .84)) }) }],
  pereti: ['Pereții cresc', 'La urcare pereții etajului nou cresc din podea; la coborâre se retrag și apare etajul de dedesubt.', s => s < 0 ? { taie: [[.52, .85, 0, 1]], la: (k, s, H) => ({ a: 0, ga: 1 - (1 - PLAT) * q(k, 0, .54), b: -H * .5 * (1 - q(k, .4, 1)) }) } : { taie: [[.15, .5, 0, 1]], la: (k, s, H) => ({ a: -H * .5 * q(k, 0, .6), b: 0, gb: PLAT + (1 - PLAT) * q(k, .32, 1) }) }],
  topire: ['Estompare', 'Nimic nu se mișcă: un etaj se topește în celălalt. Cea mai liniștită.', () => ({ taie: [[0, 1, 0, 1]], la: () => ({ a: 0, b: 0 }) })],
  perdea: ['Perdea', 'Etajul nou se descoperă ca o perdea: de jos în sus la urcare, de sus în jos la coborâre.', () => ({ taie: [[0, 1, 0, 1, 'perdea']], la: () => ({ a: 0, b: 0 }) })]
};
export const trecere = (id, s, H) => { const f = (TRECERI[id] || TRECERI.lift)[2](s); return { taie: f.taie, la: k => ({ ga: 1, gb: 1, ...f.la(k, s, H) }) } };
// The picture as it was at a cut, over the live one; the browser fades it by itself, so a heavy frame under it is not seen.
export class Poza {
  constructor(cv) { const c = this.c = document.createElement('canvas'); c.style.cssText = `position:absolute;pointer-events:none;display:none;z-index:${getComputedStyle(cv).zIndex}`; cv.after(c); this.cv = cv }
  ia() { const { c, cv } = this, k = Math.min(1, 2400 / Math.max(cv.width, cv.height)); this.stop?.cancel(); c.width = cv.width * k; c.height = cv.height * k; const r = cv.getBoundingClientRect(), g = c.getContext('2d', { alpha: false }); Object.assign(c.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: r.width + 'px', height: r.height + 'px', display: 'block', opacity: 1, clipPath: 'none' }); g.drawImage(cv, 0, 0, c.width, c.height) }
  pleaca(ms, fel, s) { const c = this.c; this.stop?.cancel(); const a = this.stop = c.animate(fel === 'perdea' ? [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: s > 0 ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: Math.max(60, ms), easing: 'ease-in-out', fill: 'forwards' }); a.onfinish = () => { c.style.display = 'none' } }
  gata() { this.c.style.display = 'none'; this.stop?.cancel() }
  free() { this.c.remove() }
}
