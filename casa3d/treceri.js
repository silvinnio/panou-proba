// The way from one floor to another: the view stays where it is, the floors go up or down and one fades into the other. No floor jumps:
// when the picture changes over, each floor stands where it stood before (both at zero, or one storey apart as in the real house).
// fel(k, s, H) says where the floors stand at the time k (0..1); s = 1 up, -1 down; H = the height between the two floors.
//   a, b: how high the old and the new floor stand (m, 0 = its usual place); ga, gb: how much of its height is there (1 = whole)
// taie: the moments when the picture changes over: [when, until when it fades, the old floor stays, the new floor is there, 'perdea' = uncovered from an edge]
const e3 = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, q = (k, a, b) => e3((k - a) / (b - a)), PLAT = .04;
// Slice by slice: ca, cb = which slice of the old and the new floor is there (m above its own floor);
// Written for going up; going down is the same film played backwards.
const Z0 = -.6, Z1 = 3.3, SUS = 99, inapoi = f => (k, s, H) => { const z = f(1 - k, 1, H); return { a: z.b, b: z.a, ca: z.cb, cb: z.ca } };
const turn = (k, s, H) => { const j = q(k, .04, .44), n = q(k, .44, .84), m = q(k, .5, .96); return { a: -H * m, b: H * (1 - m), ca: [j <= 0 ? Z0 : j * H, j >= 1 ? -1 : SUS], cb: [Z0, n <= 0 && j < 1 ? Z0 : .02 + n * Z1] } };
const schimb = (k, s, H) => { const n = q(k, .06, .92), y = n * Z1; return { a: 0, b: 0, ca: [n <= 0 ? Z0 : y, n >= 1 ? -1 : SUS], cb: [Z0, .02 + y] } };
export const TRECERI = {
  impr: ['Etaj peste etaj', 'La urcare parterul se șterge de la podea spre tavan, apoi pereții etajului cresc deasupra lui. La coborâre este exact invers: pereții etajului coboară, apoi pereții parterului se construiesc de la tavan spre podea.', s => s > 0 ? { taie: [[0, .16, 1, 1], [.44, .56, 1, 1], [.86, 1, 0, 1]], la: turn } : { taie: [[0, .14, 1, 1], [.56, .66, 1, 1], [.88, 1, 0, 1]], la: inapoi(turn) }],
  morf: ['Transformare', 'Un singur plan trece prin casă. La urcare, sub el apare etajul, iar deasupra lui parterul dispare treptat. La coborâre planul merge de la tavan spre podea și lasă în urmă parterul.', s => ({ taie: [[0, .2, 1, 1], [.88, 1, 0, 1]], la: s > 0 ? schimb : inapoi(schimb) })],
  lift: ['Lift', 'Cele două etaje stau exact unul peste altul, ca în realitate, și se mișcă împreună până când etajul nou ajunge în locul celui vechi.', s => s > 0 ? { taie: [[0, .25, 1, 1], [.8, 1, 0, 1]], la: (k, s, H) => ({ a: -H * q(k, .1, .8), b: H * (1 - q(k, .1, .8)) }) } : { taie: [[0, .2, 1, 1], [.72, 1, 0, 1]], la: (k, s, H) => ({ a: H * q(k, .1, .75), b: -H * (1 - q(k, .1, .75)) }) }],
  capac: ['Capac', 'La fel ca liftul, dar etajul de sus se și desprinde de cel de jos, ca un capac.', s => s > 0 ? { taie: [[0, .25, 1, 1], [.84, 1, 0, 1]], la: (k, s, H) => ({ a: -H * q(k, .4, .84), b: 2.2 * (1 - q(k, 0, .5)) + H * (1 - q(k, .4, .84)) }) } : { taie: [[0, .2, 1, 1], [.66, .95, 0, 1]], la: (k, s, H) => ({ a: H * q(k, .05, .5) + 2.2 * q(k, .35, .8), b: -H * (1 - q(k, .05, .5)) }) }],
  pereti: ['Pereții cresc', 'Podeaua rămâne pe loc. La urcare pereții etajului nou cresc din ea; la coborâre se retrag și apare etajul de dedesubt.', s => s < 0 ? { taie: [[.52, .85, 0, 1]], la: k => ({ a: 0, ga: 1 - (1 - PLAT) * q(k, 0, .54), b: 0 }) } : { taie: [[.05, .4, 0, 1]], la: k => ({ a: 0, b: 0, gb: PLAT + (1 - PLAT) * q(k, .2, 1) }) }],
  topire: ['Estompare', 'Nimic nu se mișcă: un etaj se topește în celălalt. Cea mai liniștită.', () => ({ taie: [[0, 1, 0, 1]], la: () => ({ a: 0, b: 0 }) })],
  perdea: ['Perdea', 'Etajul nou se descoperă ca o perdea: de jos în sus la urcare, de sus în jos la coborâre.', () => ({ taie: [[0, 1, 0, 1, 'perdea']], la: () => ({ a: 0, b: 0 }) })]
};
export const trecere = (id, s, H) => { const f = (TRECERI[id] || TRECERI.lift)[2](s); H = Math.min(H, 3.2); return { taie: f.taie, la: k => ({ ga: 1, gb: 1, ...f.la(k, s, H) }) } };
// The picture as it was at a cut, over the live one; the browser fades it by itself, so a heavy frame under it is not seen.
export class Poza {
  constructor(cv) { const c = this.c = document.createElement('canvas'); c.style.cssText = `position:absolute;pointer-events:none;display:none;z-index:${getComputedStyle(cv).zIndex}`; cv.after(c); this.cv = cv }
  ia() { const { c, cv } = this, k = Math.min(1, 2400 / Math.max(cv.width, cv.height)); this.stop?.cancel(); c.width = cv.width * k; c.height = cv.height * k; const r = cv.getBoundingClientRect(), g = c.getContext('2d', { alpha: false }); Object.assign(c.style, { left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: r.width + 'px', height: r.height + 'px', display: 'block', opacity: 1, clipPath: 'none' }); g.drawImage(cv, 0, 0, c.width, c.height) }
  pleaca(ms, fel, s) { const c = this.c; this.stop?.cancel(); const a = this.stop = c.animate(fel === 'perdea' ? [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: s > 0 ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: Math.max(60, ms), easing: 'ease-in-out', fill: 'forwards' }); a.onfinish = () => { c.style.display = 'none' } }
  gata() { this.c.style.display = 'none'; this.stop?.cancel() }
  free() { this.c.remove() }
}
