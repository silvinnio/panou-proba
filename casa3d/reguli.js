// Pure rules: device classification, command allowlist, room matching. No DOM, no network.
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const cleanZone = s => String(s ?? '').replace(/[^\p{L}\p{N}\s.\-]/gu, '').replace(/^\s*\d+\s*\.\s*/, '').trim();

const LIGHT_CAPS = ['onoff', 'dim', 'light_hue', 'light_saturation', 'light_temperature', 'light_mode'];
// Never commanded, whatever class someone gives them in Homey.
const DENY = /ariston|centrala|siren|pompa|robinet|releu usa|usa garaj|frigider|dedurizator|dezumidificator|\bups\b/;

// Stage 1: only lights. Everything else is read only.
export function mayCommand(dev, cap, val) {
  if (dev.class !== 'light' || dev.available === false) return false;
  if (DENY.test(norm(dev.name))) return false;
  if (!LIGHT_CAPS.includes(cap) || !(cap in dev.caps)) return false;
  if (cap === 'onoff') return typeof val === 'boolean';
  if (cap === 'light_mode') return val === 'color' || val === 'temperature';
  return typeof val === 'number' && val >= 0 && val <= 1;
}

export function kindOf(d) {
  const c = d.caps, has = k => k in c, n = norm(d.name);
  if (d.class === 'light' && has('onoff')) return 'lumina';
  if (d.class === 'camera' || d.class === 'doorbell') return 'camera';
  if (has('alarm_smoke')) return 'fum';
  if (has('alarm_water')) return 'apa';
  if (d.class === 'garagedoor') return 'poarta';
  if (has('locked')) return 'yala';
  if (has('windowcoverings_set')) return 'rulou';
  if (has('target_temperature')) return 'termostat';
  if (d.class === 'car' && has('measure_battery')) return 'masina';
  if (has('alarm_presence')) return 'prezenta';
  if (has('alarm_motion') && d.class === 'sensor') return 'prezenta';
  if (has('alarm_contact') && d.class === 'sensor') return 'contact';
  if (has('measure_temperature') && has('measure_humidity') && !/frigider/.test(n)) return 'climat';
  if (has('measure_power') && has('onoff')) return 'priza';
  return null; // timers, routers, virtual devices: not on the map
}

// Which room does a device belong to? Zone first; generic zones fall back to words in the device name.
export function roomOf(dev, zones, rooms) {
  const byZone = new Map(); rooms.forEach(r => (r.zone || [r.nume]).forEach(z => byZone.set(norm(z), r)));
  const path = []; let z = zones[dev.zone], guard = 0;
  while (z && guard++ < 12) { path.push(z); z = zones[z.parent]; }
  let hit = null;
  for (const p of path) { hit = byZone.get(norm(cleanZone(p.name))); if (hit) break; }
  if (!hit) return null; // test zones and the like stay unplaced
  const cam = dev.class === 'camera' || dev.class === 'doorbell';
  if (!hit.generic && !cam) return hit;
  // longest room name contained in the device name wins ("Baie etaj" before "Baie")
  const n = ' ' + norm(dev.name) + ' ';
  if (cam) { const o = rooms.find(r => (r.alias || []).some(a => n.includes(' ' + norm(a) + ' ')) && !/garaj/.test(norm(r.nume))); if (o) return o; }
  const named = rooms.filter(r => !r.generic && [r.nume, ...(r.alias || [])].some(a => n.includes(' ' + norm(a) + ' ')))
    .sort((a, b) => norm(b.nume).length - norm(a.nume).length)[0];
  return named || hit;
}

// Provisional layout built from the live zone tree: nothing about the house is stored in the public code.
export function planFromZones(zones) {
  const all = Object.values(zones), root = all.find(z => !z.parent);
  const real = z => /\p{L}/u.test(cleanZone(z.name));
  const order = z => +(/^\D*(\d+)\s*\./.exec(z.name)?.[1] ?? 99);
  const kids = z => all.filter(k => k.parent === z.id && real(k)).sort((a, b) => order(a) - order(b));
  const OUT = /curte|terasa|gradina|balcon/, SKIP = /^(test|v\d+)$/, TOP = /mansarda|pod/, LOW = /beci|subsol|pivnita/, TECH = /tehnica/, GAR = /garaj|garage/;
  const etaje = [], ext = [], extra = [], low = [], top = [];
  const room = (z, o = {}) => ({ id: z.id, nume: GAR.test(norm(z.name)) ? 'Garaj' : cleanZone(z.name), zone: [cleanZone(z.name)], alias: GAR.test(norm(z.name)) ? ['garaj', 'garage'] : [], ...o });
  for (const z of root ? kids(root) : []) {
    const n = norm(cleanZone(z.name));
    if (SKIP.test(n)) continue;
    if (OUT.test(n)) { ext.push(room(z, /curte|gradina/.test(n) ? { alias: ['curte', 'poarta', 'alee'] } : {})); continue; }
    if (TOP.test(n)) { top.push(room(z)); continue; }
    if (TECH.test(n)) { extra.push(room(z, { generic: true })); continue; }
    if (GAR.test(n)) { extra.push(room(z)); continue; }
    const k = kids(z);
    if (k.length < 2) { extra.push(room(z)); continue; }
    low.push(...k.filter(x => LOW.test(norm(x.name))).map(x => room(x)));
    etaje.push({ id: z.id, nume: cleanZone(z.name), camere: k.filter(x => !LOW.test(norm(x.name))).map(x => room(x)) });
  }
  if (!etaje.length) etaje.push({ id: 'casa', nume: 'Casa', camere: [] });
  etaje[0].camere.push(...extra);
  const pack = (rs, W = 11) => { // rows of 2-3 rooms, 4 m deep
    const rows = []; let i = 0; while (i < rs.length) { const left = rs.length - i, n = left === 4 ? 2 : Math.min(3, left); rows.push(rs.slice(i, i + n)); i += n; }
    rows.forEach((row, r) => row.forEach((c, k) => { const w = W / row.length; c.r = [+(k * w).toFixed(2), r * 4, +w.toFixed(2), 4]; })); return rows.length * 4;
  };
  const depth = Math.max(...etaje.map(e => pack(e.camere)), 4);
  const out = [];
  if (low.length) { pack(low, 6); out.push({ id: 'jos', nume: low.length === 1 ? low[0].nume : 'Subsol', camere: low }); }
  out.push(...etaje);
  if (top.length) { top.forEach((c, i) => c.r = [i * 11 / top.length, 0, 11 / top.length, Math.min(depth, 8)]); out.push({ id: 'sus', nume: top.length === 1 ? top[0].nume : 'Mansardă', camere: top }); }
  const g = out.findIndex(e => e === etaje[0]); out.forEach((e, i) => { e.y = (i - g) * 3; e.h = 2.6; });
  const court = ext.find(c => /curte|gradina/.test(norm(c.nume))); let x = 0;
  ext.forEach(c => { if (c === court) c.r = [-3, -6, 17, depth + 9]; else { c.r = [x, -3.3, 5, 3]; x += 5.3; } });
  return { v: 1, provizoriu: true, parter: etaje[0].id, etaje: out, exterior: court ? [...ext.filter(c => c !== court), court] : ext };
}

export function checkPlan(p) {
  if (!p || p.v !== 1 || !Array.isArray(p.etaje) || !p.etaje.length) throw new Error('Fișierul nu este un plan Casa 3D (v1).');
  const ids = new Set();
  for (const c of [...p.etaje.flatMap(e => e.camere), ...(p.exterior || [])]) {
    if (!c.id || !c.nume || !Array.isArray(c.r) || c.r.length !== 4 || !c.r.every(Number.isFinite) || c.r[2] <= 0 || c.r[3] <= 0) throw new Error('Cameră greșită în plan: ' + (c.nume || c.id || '?'));
    if (ids.has(c.id)) throw new Error('Cameră dublată în plan: ' + c.nume); ids.add(c.id);
  }
  return p;
}
const near = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 0.03 : a === b;

// Command tracker: sent -> confirmed | unconfirmed | overridden | error. Never retries.
export class Comenzi {
  constructor({ send, read, onChange, wait = 5000, watch = 6000, now = () => Date.now(), timer = (f, ms) => setTimeout(f, ms) }) { Object.assign(this, { send, read, onChange, wait, watch, now, timer }); this.p = new Map(); }
  state(id) { return this.p.get(id)?.st ?? ''; }
  busy(id) { return this.p.get(id)?.st === 'trimis'; }
  #end(id, c, st, keep = 4000) { c.st = st; c.at = this.now(); this.onChange(id, st); this.timer(() => { if (this.p.get(id) === c && c.st === st) { this.p.delete(id); this.onChange(id, ''); } }, keep); }
  async run(dev, want) {
    if (this.busy(dev.id)) return 'ocupat';
    for (const [k, v] of Object.entries(want)) if (!mayCommand(dev, k, v)) return 'interzis';
    const c = { want, st: 'trimis' }; this.p.set(dev.id, c); this.onChange(dev.id, 'trimis');
    this.timer(async () => { // timeout: read again before saying anything
      if (c.st !== 'trimis') return;
      try { const caps = await this.read(dev.id); if (c.st !== 'trimis') return; Object.entries(want).every(([k, v]) => near(caps[k], v)) ? this.#end(dev.id, c, 'confirmat', this.watch) : this.#end(dev.id, c, 'neconfirmat', 8000); }
      catch { if (c.st === 'trimis') this.#end(dev.id, c, 'neconfirmat', 8000); }
    }, this.wait);
    try { for (const [k, v] of Object.entries(want)) await this.send(dev.id, k, v); }
    catch (e) { c.err = e?.message || String(e); if (c.st === 'trimis') this.#end(dev.id, c, 'eroare', 8000); return 'eroare'; }
    this.seen(dev.id, dev.caps); return 'ok';
  }
  // Called for every value that arrives from Homey, and after the send is accepted.
  seen(id, caps) {
    const c = this.p.get(id); if (!c) return;
    const ok = Object.entries(c.want).every(([k, v]) => near(caps[k], v));
    if (c.st === 'trimis' && ok) this.#end(id, c, 'confirmat', this.watch);
    else if (c.st === 'confirmat' && !ok) this.#end(id, c, 'anulat', 8000);
  }
}

// Split room edges into walls: shared parts become one inner wall, the rest are outer walls with an outward normal.
export function walls(rooms) {
  const lines = new Map(), k = v => Math.round(v * 100) / 100, add = (ax, at, a, b, side) => { const key = ax + k(at); if (!lines.has(key)) lines.set(key, { ax, at: k(at), e: [] }); lines.get(key).e.push([k(a), k(b), side]) };
  for (const { r: [x, z, w, d] } of rooms) { add('x', z, x, x + w, 1); add('x', z + d, x, x + w, -1); add('z', x, z, z + d, 1); add('z', x + w, z, z + d, -1) }
  const out = [];
  for (const { ax, at, e } of lines.values()) {
    const cut = [...new Set(e.flatMap(i => [i[0], i[1]]))].sort((a, b) => a - b); let cur = null;
    for (let i = 0; i < cut.length - 1; i++) {
      const [a, b] = [cut[i], cut[i + 1]], on = e.filter(s => s[0] <= a && s[1] >= b), pos = on.some(s => s[2] === 1), neg = on.some(s => s[2] === -1), t = pos && neg ? 0 : pos ? -1 : neg ? 1 : null;
      if (cur && cur.t === t && cur.b === a) cur.b = b; else { cur = { ax, at, a, b, t }; if (t !== null) out.push(cur) }
    }
  }
  return out; // t: 0 inner, -1/+1 outward direction on the other axis
}
// 1 = solid, ~0.07 = see through. dx,dz: horizontal direction to the camera; up: 0 level, 1 straight above.
export function wallOpacity(w, dx, dz, up) { const n = w.ax === 'x' ? dz : dx, f = (w.t === 0 ? Math.abs(n) * .9 : n * w.t) * (1 - up ** 4), s = Math.max(0, Math.min(1, (f - .08) / .32)); return 1 - .93 * s * s * (3 - 2 * s) }
export const snap = (v, s = .25) => Math.round(v / s) * s;
