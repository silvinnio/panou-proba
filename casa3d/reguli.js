// Pure rules: device classification, command allowlist, room matching. No DOM, no network.
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const cleanZone = s => String(s ?? '').replace(/[^\p{L}\p{N}\s.\-]/gu, '').replace(/^\s*\d+\s*\.\s*/, '').trim();

const num01 = v => typeof v === 'number' && v >= 0 && v <= 1, bool = v => typeof v === 'boolean';
const CAPS = {
  lumina: { onoff: bool, dim: num01, light_hue: num01, light_saturation: num01, light_temperature: num01, light_mode: v => v === 'color' || v === 'temperature' },
  rulou: { windowcoverings_set: num01, windowcoverings_state: v => ['up', 'idle', 'down'].includes(v) },
  priza: { onoff: bool }, tv: { onoff: bool }, boxa: { speaker_playing: bool, volume_set: num01, volume_mute: bool },
};
// Never commanded from here, whatever class or policy someone gives them.
const DENY = /ariston|centrala|siren|pompa|robinet|vana|sprinkler|releu usa|usa garaj|frigider|dedurizator|dezumidificator|watchdog|termostat|inundatie|\bups\b/;
const BLOCK = ['lock', 'garagedoor', 'heatpump', 'siren', 'homealarm', 'valve', 'waterheater', 'boiler', 'thermostat', 'heater', 'evcharger', 'car'];
const ASK = /raspberry|synology|\bnas\b|router|server|spalat|xbox/; // switching these off can lose data or a running job
// 'interzis' (fixed) | 'citire' | 'confirmare' | 'direct'
export function politica(dev) {
  const k = dev.kind || kindOf(dev); if (!CAPS[k] || BLOCK.includes(dev.class) || BLOCK.includes(dev.realClass) || DENY.test(norm(dev.name))) return CAPS[k] || k === 'tehnic' || BLOCK.includes(dev.class) ? 'interzis' : 'citire';
  const p = ['citire', 'confirmare', 'direct'].includes(dev.pol) ? dev.pol : ['lumina', 'boxa'].includes(k) ? 'direct' : ['tv', 'rulou'].includes(k) ? 'confirmare' : 'citire'; return p === 'direct' && ASK.test(norm(dev.name)) ? 'confirmare' : p
}
export function mayCommand(dev, cap, val) {
  if (dev.available === false || !(cap in dev.caps)) return false;
  const p = politica(dev), f = CAPS[dev.kind || kindOf(dev)]?.[cap]; return (p === 'direct' || p === 'confirmare') && !!f && f(val)
}

// Water and heating equipment: always read-only, shown with its real state.
const TEHNIC = /^(pompa apa|centrala ariston|centrala\b|robinet apa|vana apa|dedurizator)/, AVARIE = /^(lipsa apa|presiune joasa)/;
export const PRAG = 20; // W. Measured over 24 h on 2026-12-25: water pump 2-4 W idle, 63 W or more running; boiler 6 W idle, about 55 W working
export function tehnic(d) { // -> { on, merge, text }
  const n = norm(d.name), w = d.caps.measure_power, on = d.caps.onoff; if (/^(robinet|vana)/.test(n)) return { on: on === true, merge: false, text: typeof on === 'boolean' ? (on ? 'Deschis' : 'Închis') : 'Stare necunoscută' };
  if (typeof w !== 'number') return { on: on === true, merge: false, text: typeof on === 'boolean' ? (on ? 'Alimentată' : 'Fără alimentare') : 'Stare necunoscută' };
  const merge = w > PRAG, W = `${Math.round(w)} W`; if (/^dedurizator/.test(n)) return { on: on !== false, merge: false, text: on === false ? 'Fără alimentare' : `Alimentat, ${W}` }; return { on: merge, merge, text: on === false ? 'Fără alimentare' : merge ? `Funcționează, ${W}` : `În așteptare, ${W}` }
}

export function kindOf(d) {
  const c = d.caps, has = k => k in c, n = norm(d.name);
  if (AVARIE.test(n) && has('onoff')) return 'avarie';
  if (TEHNIC.test(n) && has('onoff')) return 'tehnic';
  if (d.presiune) return 'presiune';
  if (d.class === 'light' && has('onoff')) return 'lumina';
  if (d.class === 'speaker' && (has('speaker_playing') || has('volume_set'))) return 'boxa';
  if (d.class === 'tv' && has('onoff')) return 'tv';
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
  const byZone = new Map(), byId = new Map(); rooms.forEach(r => { if (r.zona) byId.set(r.zona, r); else (r.zone || [r.nume]).forEach(z => byZone.set(norm(z), r)) });
  const path = []; let z = zones[dev.zone], guard = 0;
  while (z && guard++ < 12) { path.push(z); z = zones[z.parent]; }
  let hit = null, tehnica = false;
  for (const p of path) { hit = byId.get(p.id) || byZone.get(norm(cleanZone(p.name))); if (hit) { tehnica = hit.generic || /tehnic/.test(norm(cleanZone(p.name))); break } } // the technical zone holds devices that sit in other rooms: their names say where
  const alias = r => r.alias || (/curte|gradina/.test(norm(r.nume)) ? ['curte', 'poarta', 'alee'] : /garaj|garage/.test(norm(r.nume)) ? ['garaj', 'garage'] : []);
  if (!hit) return null; // test zones and the like stay unplaced
  const cam = dev.class === 'camera' || dev.class === 'doorbell';
  if (!tehnica && !cam) return hit;
  // longest room name contained in the device name wins ("Baie etaj" before "Baie")
  const n = ' ' + norm(dev.name) + ' ';
  if (cam) { const o = rooms.find(r => alias(r).some(a => n.includes(' ' + norm(a) + ' ')) && !/garaj/.test(norm(r.nume))); if (o) return o; }
  const named = rooms.filter(r => r !== hit && !r.generic && [r.nume, ...(r.zona ? r.zone || [] : []), ...alias(r)].some(a => n.includes(' ' + norm(a) + ' ')))
    .sort((a, b) => norm(b.nume).length - norm(a.nume).length)[0];
  return named || hit;
}

// Homey zones a room can stand for: [{id, name, path, dev}]. Zones without a readable name belong to their parent.
const citibil = z => /\p{L}/u.test(cleanZone(z.name));
export function listaZone(zones) {
  const out = [], walk = (p, path) => Object.values(zones).filter(z => z.parent === p).sort((a, b) => a.name.localeCompare(b.name, 'ro', { numeric: true })).forEach(z => { const n = cleanZone(z.name), ok = citibil(z); if (ok) out.push({ id: z.id, name: n, path }); walk(z.id, ok ? [...path, n] : path) });
  Object.values(zones).filter(z => !z.parent).forEach(r => walk(r.id, [])); return out
}
// The room zone that owns a device: the closest zone upwards that some room stands for.
export function zonaLui(zone, zones, folosite) { let z = zones[zone], g = 0; while (z && g++ < 12) { if (folosite.has(z.id)) return z.id; z = zones[z.parent] } return null }

// Provisional layout built from the live zone tree: nothing about the house is stored in the public code.
export function planFromZones(zones) {
  const all = Object.values(zones), root = all.find(z => !z.parent);
  const real = z => /\p{L}/u.test(cleanZone(z.name));
  const order = z => +(/^\D*(\d+)\s*\./.exec(z.name)?.[1] ?? 99);
  const kids = z => all.filter(k => k.parent === z.id && real(k)).sort((a, b) => order(a) - order(b));
  const OUT = /curte|terasa|gradina|balcon/, SKIP = /^(test|v\d+)$/, TOP = /mansarda|pod/, LOW = /beci|subsol|pivnita/, TECH = /tehnica/, GAR = /garaj|garage/;
  const etaje = [], ext = [], extra = [], low = [], top = [];
  const room = (z, o = {}) => ({ id: z.id, nume: GAR.test(norm(z.name)) ? 'Garaj' : cleanZone(z.name), zone: [cleanZone(z.name)], zona: z.id, alias: GAR.test(norm(z.name)) ? ['garaj', 'garage'] : [], ...o });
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
    if (c.poly && (!Array.isArray(c.poly) || c.poly.length < 3 || !c.poly.every(q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)))) throw new Error('Contur greșit la camera ' + c.nume);
  }
  for (const e of p.etaje) {
    for (const o of e.usi || []) if (![o.x, o.z, o.w].every(Number.isFinite) || o.w <= 0) throw new Error('Ușă sau fereastră greșită pe ' + e.nume);
    for (const m of e.mobila || []) if (![m.x, m.z].every(Number.isFinite) || !Array.isArray(m.s) || !m.s.every(v => Number.isFinite(v) && v > 0)) throw new Error('Mobilă greșită pe ' + e.nume);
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
  async run(dev, want, wait = this.wait) {
    if (this.busy(dev.id) && want.windowcoverings_state !== 'idle') return 'ocupat'; // Stop always goes through
    for (const [k, v] of Object.entries(want)) if (!mayCommand(dev, k, v)) return 'interzis';
    const old = this.p.get(dev.id); if (old?.st === 'trimis') old.st = 'inlocuit'; const c = { want, st: 'trimis' }; this.p.set(dev.id, c); this.onChange(dev.id, 'trimis');
    this.timer(async () => { // timeout: read again before saying anything
      if (c.st !== 'trimis') return;
      try { const caps = await this.read(dev.id); if (c.st !== 'trimis') return; Object.entries(want).every(([k, v]) => near(caps[k], v)) ? this.#end(dev.id, c, 'confirmat', this.watch) : this.#end(dev.id, c, 'neconfirmat', 8000); }
      catch { if (c.st === 'trimis') this.#end(dev.id, c, 'neconfirmat', 8000); }
    }, wait);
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
