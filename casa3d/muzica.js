// Music through the short Homey flows: which flow starts which station in which room, which one joins a room to another, who plays together.
// A flow is recognised by what it does, never by its name, and only when everything it does is on one speaker: such a flow may be started with one tap,
// because what follows is known. Anything else in it (a condition, another device, a script) and it stays an ordinary flow, with its question. No DOM.
import { norm } from './reguli.js';
const ACT = /^homey:device:([^:]+):(volume_set|volume_mute|sonos_ungroup|sonos_play_favorite|sonos_group_with|speaker_play|play)$/, TIP = ['note', 'start', 'trigger', 'action', 'delay'];
export function descrie(f) { // -> { box, post } | { box, cu } | null
  if (!f || f.tip !== 'a' || f.enabled === false || f.porneste === false) return null; const C = Object.values(f.cards || {}); if (!C.length || C.some(c => !TIP.includes(c.type)) || !C.some(c => c.type === 'start')) return null;
  let box = null, post = '', cu = '', vol = null;
  for (const c of C) if (c.type === 'action') { const m = ACT.exec(c.id || ''); if (!m || box && m[1] !== box) return null; box = m[1]; if (m[2] === 'sonos_play_favorite') post = String(c.args?.favorite?.name || ''); if (m[2] === 'sonos_group_with') cu = String(c.args?.target_device?.id || ''); if (m[2] === 'volume_set' && typeof c.args?.volume_set === 'number') vol = c.args.volume_set }
  return !box || !post === !cu || cu === box ? null : post ? { f, box, post, vol } : { f, box, cu, vol }
}
export function harta(flows) { // -> { posturi: [[station, Map box -> d]], uniri: Map box -> d }
  const P = new Map(), U = new Map(); for (const f of flows) { const d = descrie(f); if (!d) continue; if (d.cu) U.has(d.box) || U.set(d.box, d); else { const M = P.get(d.post) || P.set(d.post, new Map()).get(d.post); M.has(d.box) || M.set(d.box, d) } }
  return { posturi: [...P].sort((a, b) => a[0].localeCompare(b[0], 'ro')), uniri: U }
}
// the speakers say with whom they play as words („Living, Garage”); two with the same list of two or more play together. null = not known
const membri = d => { const t = d?.available !== false && d?.caps.sonos_group_members; return typeof t === 'string' && t.trim() ? t.split(',').map(s => s.trim()).filter(Boolean).sort() : null };
export const impreuna = (a, b) => { const A = membri(a), B = membri(b); return A && B ? A.length > 1 && A.join('|') === B.join('|') : null };
export const canta = (d, post) => d.available !== false && d.caps.speaker_playing === true && [d.caps.speaker_track, d.caps.speaker_artist, d.caps.speaker_album].some(t => t && norm(t).includes(norm(post).replace(/ romania$/, '')));
export function gazda(M, B) { // the room the others join: where the joining flows point, otherwise the first one with a station
  const n = {}; for (const u of M.uniri.values()) n[u.cu] = (n[u.cu] || 0) + 1; const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return B.get(k) || M.posturi.flatMap(([, m]) => [...m.keys()]).map(i => B.get(i)).find(d => d && 'sonos_group_members' in d.caps) || null
}
// One request per speaker at a time; the speaker has the last word, not the flow. fel: 'post' | 'cu' | 'fara'
export class Muzica {
  constructor(o) { Object.assign(this, { wait: 15000, timer: (f, ms) => setTimeout(f, ms) }, o); this.p = new Map() } // dev(id), flow(f), set(id, k, v), read(id), spune(t, err), nume(d), schimbat()
  stare(id) { return this.p.get(id)?.fel || '' }
  gata(c) { const d = this.dev(c.id), g = this.dev(c.cu); return !!d && (c.fel === 'post' ? d.caps.speaker_playing === true : c.fel === 'cu' ? impreuna(d, g) === true : impreuna(d, g) === false || membri(d)?.length === 1) }
  vazut() { for (const c of [...this.p.values()]) if (c.trimis && this.gata(c)) this.p.delete(c.id) } // called at every redraw
  async cere(fel, id, { f, cu, ce }) {
    if (this.p.has(id)) return 'ocupat'; const c = { fel, id, cu }; this.p.set(id, c); this.schimbat(); const N = this.nume(this.dev(id)), stop = t => { if (this.p.get(id) !== c) return; this.p.delete(id); if (t) this.spune(t, 1); this.schimbat() };
    try { fel === 'fara' ? await this.set(id, 'sonos_ungroup', true) : await this.flow(f) } catch (e) { stop(`${N}: ${ce} nu a pornit. ${e?.message || e}`); return 'eroare' }
    c.trimis = true; this.vazut(); this.schimbat();
    this.timer(async () => { if (this.p.get(id) !== c) return; try { for (const i of [id, cu]) if (i) Object.assign(this.dev(i).caps, await this.read(i)) } catch { } stop(this.gata(c) ? '' : `${N}: Homey a primit cererea, dar boxa nu a confirmat. Verifică boxa.`) }, this.wait); return 'ok'
  }
}
// ---- the panel. x = the context of straturi.js, plus flows, mz (Muzica), poate(d)
export function comenzi(x) {
  const M = harta(x.flows()), B = new Map([...x.tot, ...x.dev]), e = x.esc, loc = d => x.roomName(d.room) || x.nume(d), bun = d => d.available !== false, poate = id => { const d = B.get(id); return d && x.poate(d) ? d : null }; const g = gazda(M, B); x.mz.vazut();
  const P = M.posturi.map(([n, m]) => [n, [...m].map(([i, d]) => [poate(i), d]).filter(q => q[0]).sort((a, b) => (b[0] === g) - (a[0] === g) || loc(a[0]).localeCompare(loc(b[0]), 'ro'))]).filter(q => q[1].length);
  const vol = [...new Set(P.flatMap(q => q[1].map(z => z[1].vol)).filter(v => v != null))].map(v => Math.round(v * 100));
  const post = ([n, L]) => `<div class="rd"><b>${e(n)}</b><div class="mzp">${L.map(([d]) => { const s = x.mz.stare(d.id); return `<button data-mz="p" data-n="${e(n)}" data-i="${e(d.id)}" aria-pressed="${canta(d, n)}"${s || !bun(d) || x.offline ? ' disabled' : ''}>${s === 'post' ? 'Pornește…' : e(loc(d)) + (bun(d) ? '' : ': nu răspunde')}</button>` }).join(' ')}</div></div>`;
  const alt = g ? [...B.values()].filter(d => d.kind === 'boxa' && d.id !== g.id && (d.room || M.uniri.has(d.id)) && 'sonos_group_members' in d.caps && x.poate(d)).sort((a, b) => loc(a).localeCompare(loc(b), 'ro')) : [], G = g && loc(g);
  const cu = d => { const s = x.mz.stare(d.id), u = M.uniri.get(d.id), are = u && u.cu === g.id, i = impreuna(d, g), on = s === 'cu' || s !== 'fara' && i === true, stins = !!s || x.offline || !bun(d) || !bun(g) || !on && !are || i === null; return `<label class="ck"><input type="checkbox" data-mz="${on ? 'f' : 'c'}" data-i="${e(d.id)}" data-g="${e(g.id)}"${on ? ' checked' : ''}${stins ? ' disabled' : ''}> <span>${e(loc(d))}</span><span class="m">${s === 'cu' ? 'se unește…' : s === 'fara' ? 'se desparte…' : !bun(d) ? 'boxa nu răspunde' : !bun(g) ? `boxa din ${e(G)} nu răspunde` : i === null ? 'grup necunoscut' : on ? `cântă cu ${e(G)}` : are ? 'separat' : 'flow-ul nu e pornit în Homey'}</span></label>` };
  return `${P.length ? `<h3>Pornește un post</h3>${P.map(post).join('')}${vol.length ? `<p class="m">Pornește la volumul ${vol.join('% sau ')}%. Îl schimbi mai jos.</p>` : ''}` : `<p class="m">${x.faraFlow ? 'Aplicația nu are voie să citească flow-urile din Homey, deci nu știe posturile.' : 'Niciun flow de muzică pornit în Homey. Posturile apar aici după ce pornești flow-ul lor.'}</p>`}${alt.length ? `<h3>Împreună cu ${e(G)}</h3>${alt.map(cu).join('')}<p class="m">Camerele bifate cântă ce cântă ${e(G)}, și când pornești ${e(G)}.</p>` : ''}`
}
