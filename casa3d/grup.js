// Groups, devices whose button starts a flow, and states read from words. Pure: no DOM, no network, no three.js.
import { norm, poateApasa } from './reguli.js';
const curat = t => String(t ?? '').replace(/\s+/g, ' ').trim(), litere = t => (String(t ?? '').match(/\p{L}/gu) || []).length;
// "🟢  Aprinsă" and "🟢Aprinsă" are the same text; a text without letters is compared as it is.
export const cheieText = t => norm(t) || curat(t);

// ---- the words of a device: DeviceCapabilities keeps them in the unit of a number, others in a text value
const eText = (d, k) => { const u = d.unit?.[k]; return typeof u === 'string' && litere(u) >= 4 && (/status/.test(k) || d.caps[k] === 0) };
export const capText = d => { if (!d?.caps) return null; const K = Object.keys(d.caps); return K.find(k => /devicecapabilities/.test(k) && eText(d, k)) || K.find(k => /^devicecapabilities_text/.test(k) && typeof d.caps[k] === 'string' && litere(d.caps[k])) || null };
export const textDin = (d, k = capText(d)) => { if (!k) return ''; if (typeof d.caps[k] === 'string') return curat(d.caps[k]); const v = d.caps[k], u = curat(d.unit?.[k]); return v ? `${v.toLocaleString('ro', { maximumFractionDigits: 1 })} ${u}` : u };
export const areTextStare = eText;

// ---- one text or value -> on | off | ast (waiting) | nes (unknown)
export const STARE = { on: 'Pornit, aprins, deschis', off: 'Oprit, stins, închis', ast: 'În așteptare', nes: 'Necunoscut' };
export function dinText(t, harta) {
  const s = curat(t); if (!s) return 'nes'; const own = harta?.[cheieText(s)]; if (own) return own; const n = norm(s);
  if (/🟡|🟠|⏳|⌛/u.test(s) || /\b(asteptare|asteapta|se (aprinde|stinge|porneste|opreste))\b/.test(n)) return 'ast';
  if (/\b(stins[aei]?|oprit[aei]?|inchis[aei]?|inactiv[aei]?|off|nu|dezactivat[aei]?)\b/.test(n)) return 'off'; if (/\b(aprins[aei]?|pornit[aei]?|deschis[aei]?|activ[aei]?|on|da|canta|merge|activat[aei]?)\b/.test(n)) return 'on';
  return /🟢/u.test(s) ? 'on' : /🔴|⚫|⚪/u.test(s) ? 'off' : 'nes'
}
export function dinValoare(v, st = {}) { // st.val = the value that means "on", chosen by the user
  if (v === null || v === undefined || v === '') return 'nes'; if (st.val != null && st.val !== '') return cheieText(typeof v === 'boolean' ? (v ? 'da' : 'nu') : v) === cheieText(/^true$/i.test(st.val) ? 'da' : /^false$/i.test(st.val) ? 'nu' : st.val) || typeof v === 'number' && v === parseFloat(String(st.val).replace(',', '.')) ? 'on' : 'off';
  return typeof v === 'boolean' ? (v ? 'on' : 'off') : typeof v === 'number' ? (v !== 0 ? 'on' : 'off') : dinText(v, st.harta)
}
// Where the state comes from. src: 'text' | 'c:cap' | 'v:variable' | ['d:id~cap', …] (on when any of them is on). -> { s, t: words, lipsa }
export function citeste(d, src, st, cx) {
  if (Array.isArray(src)) { const V = src.map(r => { const [i, k] = r.slice(2).split('~'), x = cx.dev.get(i); return x && x.available !== false ? dinValoare(x.caps[k], {}) : 'nes' }); return { s: V.includes('on') ? 'on' : V.length && V.every(v => v === 'off') ? 'off' : 'nes', t: '' } }
  if (src === 'text') { const k = capText(d), t = textDin(d, k); return { s: k ? dinText(t, st?.harta) : 'nes', t } }
  if (src?.[0] === 'v') { const v = cx.vars?.get(src.slice(2)); return v ? { s: dinValoare(v.value, st), t: typeof v.value === 'string' ? curat(v.value) : '' } : { s: 'nes', t: '' } }
  if (src?.[0] === 'c') { const k = src.slice(2); return areTextStare(d, k) ? { s: dinText(textDin(d, k), st?.harta), t: textDin(d, k) } : { s: dinValoare(d.caps[k], st), t: typeof d.caps[k] === 'string' ? curat(d.caps[k]) : '' } } return { s: 'nes', t: '' }
}
// The source used when the user chose none: the words of the device, if it has some. null = no state source, only a value
export const sursa = (d, c) => c?.st?.din || (d.pseudo ? null : capText(d) ? 'text' : null);
export const stareDe = (d, c, cx) => { const src = sursa(d, c) || (c?.ca && d.pseudo === 'var' ? 'v:' + d.ref : null); return src ? citeste(d, src, c?.st, cx) : null };
export const sursaConf = (d, c) => c?.conf || sursa(d, c);
export const CUVINTE = { lumina: ['Aprinsă', 'Stinsă'], poarta: ['Deschisă', 'Închisă'], contact: ['Deschis', 'Închis'], prezenta: ['Mișcare sau prezență', 'Nimeni'], boxa: ['Cântă', 'Oprită'] };
export const scrieStare = (r, ca) => r.t?.replace(/^[^\p{L}\d]+/u, '') || r.t || (r.s === 'on' ? (CUVINTE[ca] || ['Pornit'])[0] : r.s === 'off' ? (CUVINTE[ca] || [0, 'Oprit'])[1] : r.s === 'ast' ? 'În așteptare' : 'Stare necunoscută');

// ---- groups: one main device that also shows values and buttons of others. cfg[id].grup = { memberId: { ascuns: 1 } }
export const membri = c => [...new Set([...Object.keys(c?.grup || {}), ...(c?.parti || []).filter(k => k[0] === 'd').map(k => k.slice(2).split('~')[0])])];
// member id -> main id, for the ones that hide behind a main device which is itself on the map
export function ascunsi(cfg, peHarta) { const A = new Map(); for (const [i, c] of Object.entries(cfg)) if (c.grup && peHarta(i)) for (const [m, o] of Object.entries(c.grup)) if (o.ascuns && m !== i && !A.has(m) && !A.has(i) && !(cfg[m]?.grup?.[i]?.ascuns && A.get(i) === m)) A.set(m, i); return A }
// every device the settings refer to: their changes must be listened to, on the map or not
export const legati = cfg => { const S = new Set(), r = k => typeof k === 'string' && k[0] === 'd' && S.add(k.slice(2).split('~')[0]); for (const c of Object.values(cfg)) { membri(c).forEach(i => S.add(i)); for (const x of [c.st?.din, c.conf]) (Array.isArray(x) ? x : [x]).forEach(r); r(c.prez) } return S };

// ---- buttons
export const butoaneDe = d => Object.keys(d?.caps || {}).filter(k => poateApasa(d, k)).sort((a, b) => a.localeCompare(b, 'ro', { numeric: true }));
export const butonul = (d, c) => { const B = butoaneDe(d); return B.includes(c?.but?.cap) ? c.but.cap : B[0] };
// The flows that a button starts and what they do. -> [{ id, name, enabled, pasi: [{ t: words, cond, dupa }] }]
const IESIRI = ['outputSuccess', 'outputTrue', 'outputFalse', 'outputError', 'outputDone'], numarul = s => /(?:^|[.\s_-])(?:button)?(\d+)$/i.exec(String(s ?? ''))?.[1];
export function potriveste(card, d, cap) { // is this the "button was pressed" trigger of that button?
  if (!card?.id?.startsWith(`homey:device:${d.id}:`)) return false; const nume = card.id.split(':').slice(3).join(':'); if (!/button|press|apas/i.test(nume)) return false; const f = Object.values(card.args || {}).find(a => a && typeof a === 'object' && (a.id || a.name)); if (!f) return !/^homey|devicecapabilities/.test(nume) && (!/\d/.test(nume) || nume.includes(cap)) || nume === cap + '_pressed';
  const a = numarul(f.id), b = numarul(cap); return a && b ? a === b : f.name && d.titlu?.[cap] ? norm(f.name) === norm(d.titlu[cap]) : !b && (!a || a === '1')
}
export function ceFace(d, cap, flows, cx) {
  const out = []; for (const f of flows) {
    if (f.cards) { const C = f.cards, start = Object.entries(C).filter(([, c]) => c.type === 'trigger' && potriveste(c, d, cap)).map(x => x[0]); if (!start.length) continue; const vaz = new Set(), pasi = [], Q = start.map(i => [i, false]); while (Q.length) { const [i, cond] = Q.shift(), c = C[i]; if (!c || vaz.has(i)) continue; vaz.add(i); if (c.type === 'action') pasi.push({ t: scrieCard(c, cx), cond }); for (const o of IESIRI) for (const n of c[o] || []) Q.push([n, cond || c.type === 'condition' || o === 'outputError']) } out.push({ id: f.id, name: f.name, enabled: f.enabled !== false, pasi }) }
    else if (f.trigger && potriveste(f.trigger, d, cap)) out.push({ id: f.id, name: f.name, enabled: f.enabled !== false, pasi: (f.actions || []).map(a => ({ t: scrieCard(a, cx), cond: !!f.conditions?.length || a.group === 'else' })) })
  } return out
}
// Devices the flows of this button switch both on and off: good witnesses that a press worked
export const comandate = (d, cap, flows) => { flows = [...flows]; const F = new Set(ceFace(d, cap, flows, {}).map(f => f.id)), on = new Set(), off = new Set(); for (const f of flows) if (F.has(f.id)) for (const c of f.cards ? Object.values(f.cards).filter(c => c.type === 'action') : f.actions || []) { const p = (c.id || '').split(':'); if (p[1] !== 'device' || p[2] === d.id) continue; if (/^(on|toggle)$/.test(p[3])) on.add(p[2]); if (/^(off|toggle)$/.test(p[3])) off.add(p[2]) } return [...on].filter(i => off.has(i)) };
const arg = v => v == null ? '' : typeof v === 'object' ? String(v.name ?? v.id ?? '') : typeof v === 'boolean' ? (v ? 'da' : 'nu') : curat(v);
export function scrieCard(c, cx) { // one card in words; cards = Map of card id -> Homey's own title, when it could be read
  const id = c.id || '', a = c.args || {}, p = id.split(':'), k = p.slice(3).join(':'), D = p[1] === 'device' ? cx.dev?.get(p[2]) : null, nd = D ? (cx.nume?.(D) || D.name) : p[1] === 'device' ? 'un dispozitiv care nu mai există' : '';
  if (/^variable_set/.test(k)) return `Variabila „${arg(a.variable)}”: ${'value' in a ? arg(a.value) : 'valoare calculată'}`; if (/set_status$/.test(k)) return `„${nd}” scrie: ${arg(a.text)}`; if (/philips\.hue/.test(id) && k === 'setScene') return `Scena Hue „${arg(a.scene)}”`; if (/philips\.hue/.test(id) && k === 'groupOff') return `Stinge grupul Hue${a.group ? ` „${arg(a.group)}”` : ''}`;
  if (D && k === 'on') return `Pornește „${nd}”`; if (D && k === 'off') return `Oprește „${nd}”`; if (D && k === 'toggle') return `Pornește sau oprește „${nd}”`; if (p[1] === 'manager' && p[2] === 'flow') return `Pornește flow-ul „${arg(a.flow || Object.values(a)[0])}”`;
  const T = cx.carduri?.get(id), t = T ? (T.f || T.t || '').replace(/\[\[(.*?)\]\]/g, (_, x) => arg(a[x]) || '…').replace(/!\{\{.*?\}\}/g, '').trim() : k.replace(/[_:.]/g, ' '); return nd ? `„${nd}”: ${t}` : t
}
// All the texts some flow writes on this device: the user says what each one means.
export const texteScrise = (d, flows) => { const M = new Map(); for (const f of flows) for (const c of f.cards ? Object.values(f.cards) : f.actions || []) if (c.id?.startsWith(`homey:device:${d.id}:`) && /set_status|set_text|text/.test(c.id) && typeof c.args?.text === 'string' && !/\[\[/.test(c.args.text)) { const t = curat(c.args.text); if (t && !M.has(cheieText(t))) M.set(cheieText(t), t) } return M };

// ---- one press: sent -> waiting for the state to change -> confirmed | not confirmed. Never presses twice.
export class Apasari {
  constructor({ send, read, onChange, wait = 10000, lung = 75000, timer = (f, ms) => setTimeout(f, ms), now = () => Date.now() }) { Object.assign(this, { send, read, onChange, wait, lung, timer, now }); this.p = new Map() }
  state(id) { return this.p.get(id) } busy(id) { return this.p.get(id)?.st === 'trimis' }
  #gata(id, c, st, keep) { if (c.st !== 'trimis' && c.st !== 'asteapta') return; c.st = st; this.onChange(id, c); this.timer(() => { if (this.p.get(id) === c) { this.p.delete(id); this.onChange(id, null) } }, keep) }
  // stare() -> { s, t } of the confirmation source, or null when there is none
  async apasa(id, cap, val, stare) {
    if (this.p.has(id) && ['trimis', 'asteapta'].includes(this.p.get(id).st)) return 'ocupat'; const c = { st: 'trimis', cap, t0: this.now(), inainte: stare?.()?.s, stare }; this.p.set(id, c); this.onChange(id, c);
    try { await this.send(id, cap, val) } catch (e) { c.er = e?.message || String(e); this.#gata(id, c, 'eroare', 8000); return 'eroare' }
    if (!stare) { this.#gata(id, c, 'primit', 6000); return 'ok' } this.vezi(id);
    for (const ms of [1200, 3000, 6000]) this.timer(() => this.#reciteste(id, c), ms); this.timer(async () => { await this.#reciteste(id, c); if (c.st !== 'trimis') return; if (c.stare()?.s === 'ast') { c.st = 'asteapta'; this.onChange(id, c); this.timer(async () => { await this.#reciteste(id, c); this.#gata(id, c, 'neconfirmat', 12000) }, this.lung - this.wait) } else this.#gata(id, c, 'neconfirmat', 12000) }, this.wait); return 'ok'
  }
  async #reciteste(id, c) { if (c.st !== 'trimis' && c.st !== 'asteapta') return; try { await this.read(id) } catch { } this.vezi(id) }
  vezi(id) { // called whenever something changed in the house
    const c = this.p.get(id); if (!c?.stare || c.st !== 'trimis' && c.st !== 'asteapta') return; const r = c.stare(); if (!r || !['on', 'off'].includes(r.s) || r.s === c.inainte) return; c.rez = r; this.#gata(id, c, 'confirmat', 6000)
  }
  toate() { for (const id of [...this.p.keys()]) this.vezi(id) }
}
