// The buttons of the user's own Climate app, pressed from here. Climate decides: it may refuse, and its words are shown as they are.
// Only devices made by the Climate app are commanded, known by their driver, never by name. The physical thermostats are not: Climate would
// take a value written on them for a change made by hand. Everything not listed in VOIE is refused.
const APP = 'homey:app:com.silvinnio.climate:', TIP = { camera: 'camera', casa: 'casa', garage: 'garaj' };
export const tip = d => { const s = String(d?.driver || ''); return s.startsWith(APP) && Object.hasOwn(TIP, s.slice(APP.length)) ? TIP[s.slice(APP.length)] : null };
const din = (...L) => v => L.includes(v), da = v => v === true, bool = v => typeof v === 'boolean', num = v => typeof v === 'number' && Number.isFinite(v), grade = (a, b) => v => num(v) && v >= a && v <= b && Number.isInteger(v * 2);
const VOIE = {
  camera: { target_temperature: grade(4, 35), climate_btn_incalzire: da, climate_btn_racire: da, climate_btn_oprit: da, climate_btn_revino: da, climate_btn_prezenta_temp: da, climate_prezenta_alege: din('da', 'nu'), climate_aerisire_alege: din('respectata', 'ignorata'), climate_asistata_alege: din('da', 'nu'), climate_anticiclare_alege: din('da', 'nu') },
  casa: { climate_anotimp: din('heating', 'cooling', 'off'), climate_mod: din('0', '1', '2', '3', '4', '5'), climate_apa_alege: din('respectata', 'ignorata'), climate_blocaj_alege: din('respectat', 'ignorat'), climate_btn_centrala_ok: da },
  garaj: { target_temperature: grade(1, 20), onoff: bool }
};
// Whether Climate believes its sensors: like the temperatures, only from a device that was allowed to (senzori)
export const SENZORI = ['climate_prezenta_alege', 'climate_aerisire_alege', 'climate_apa_alege', 'climate_blocaj_alege'];
export const permis = (d, k, v) => !!d && d.available !== false && d.pol !== 'citire' && Object.hasOwn(d.caps, k) && d.set?.[k] !== false && !!tip(d) && Object.hasOwn(VOIE[tip(d)], k) && VOIE[tip(d)][k](v);
const LIM = { camera: [4, 35, 16, 26], garaj: [1, 20, 3, 15] }; // what Climate takes; then what is sent without another tap
const tr = v => `${String(v).replace('.', ',')}°`;

// What must be asked first: [yes, words] or null
export function intrebare(d, k, v) {
  const Q = {
    'climate_btn_oprit true': ['Oprește', 'Camera nu mai este încălzită sau răcită, până apeși „Încălzire” sau „Răcire”.'],
    'climate_btn_racire true': ['Pornește răcirea', 'Camera trece pe răcire. Climate refuză dacă anotimpul casei este altul.'],
    'climate_anotimp heating': ['Treci pe încălzire', 'Toată casa trece pe încălzire.'], 'climate_anotimp cooling': ['Treci pe răcire', 'Toată casa trece pe răcire. Încălzirea se oprește în toate camerele.'],
    'climate_anotimp off': ['Oprește', 'Climate oprește încălzirea și răcirea în toată casa.'], 'climate_mod 4': ['Pornește vacanța', 'Toată casa trece pe temperaturile de vacanță, până alegi „Automat”.'],
    'climate_mod 5': ['Treci în afara sezonului', 'Toată casa trece pe modul „În afara sezonului”, până alegi „Automat”.'],
    'climate_blocaj_alege ignorat': ['Ignoră blocajul', 'Climate va cere căldură chiar dacă centrala pare defectă.'], 'climate_btn_centrala_ok true': ['Reia', 'Confirmi că ai verificat centrala. Climate reia încălzirea.'],
    'onoff false': ['Oprește protecția', 'Garajul nu mai este ferit de îngheț.']
  };
  return Q[`${k} ${v}`] || null
}
const PULS = ['climate_btn_revino', 'climate_btn_centrala_ok']; // no state of their own to wait for

export class Clima {
  // send(id, k, v) rejects with Climate's words; read(id) -> fresh values
  constructor({ send, read, onChange, spune, grade = () => false, senzori = () => false, timer = (f, ms) => setTimeout(f, ms), stop = t => clearTimeout(t), stat = 1500 }) { Object.assign(this, { send, read, onChange, spune, grade, senzori, timer, stop, stat }); this.p = new Map(); this.c = new Map() }
  stare(id) { return this.p.get(id) || null }
  ciorna(id) { return this.c.get(id)?.v ?? null }
  ocupat(id) { return this.p.get(id)?.st === 'trimis' }
  #pune(id, st, t, ms) { const o = { st, t }; this.p.set(id, o); this.onChange(id); if (ms) this.timer(() => { if (this.p.get(id) === o) { this.p.delete(id); this.onChange(id) } }, ms) }
  // Temperatures leave from here only where this device was allowed to (grade); everything else of Climate does not depend on it
  // − and +: taps in a row make one command, sent a moment after the last one. Far values wait for one more tap.
  pas(d, x) {
    const L = LIM[tip(d)], a = this.c.get(d.id), de = a?.v ?? d.caps.target_temperature; if (!this.grade() || !L || !num(de) || this.ocupat(d.id)) return;
    const v = Math.min(L[1], Math.max(L[0], Math.round((de + x) * 2) / 2)); if (a) this.stop(a.t);
    if (v === d.caps.target_temperature) { this.c.delete(d.id); return this.onChange(d.id) }
    const o = { v, cere: v < L[2] || v > L[3] }; this.c.set(d.id, o); o.t = this.timer(() => { if (this.c.get(d.id) !== o) return; if (o.cere) { this.c.delete(d.id); this.spune(d, `${tr(v)} nu a fost trimis.`, 1); this.onChange(d.id) } else this.trimiteCiorna(d) }, o.cere ? 15000 : 1300); this.onChange(d.id)
  }
  cere(id) { return this.c.get(id)?.cere === true }
  renunta(id) { const o = this.c.get(id); if (o) { this.stop(o.t); this.c.delete(id); this.onChange(id) } }
  trimiteCiorna(d) { const o = this.c.get(d.id); if (!o) return; this.stop(o.t); this.c.delete(d.id); return this.trimite(d, 'target_temperature', o.v) }
  async trimite(d, k, v) {
    if (this.ocupat(d.id)) { this.spune(d, 'așteaptă comanda dinainte.', 1); return 'ocupat' }
    if (k === 'target_temperature' && !this.grade()) { this.spune(d, 'temperaturile se schimbă doar în aplicația Climate.', 1); return 'interzis' }
    if (SENZORI.includes(k) && !this.senzori()) { this.spune(d, 'senzorii nu se pot ignora de pe acest aparat.', 1); return 'interzis' }
    if (!permis(d, k, v)) { this.spune(d, 'nu se poate comanda acum.', 1); return 'interzis' }
    const era = d.caps[k]; this.#pune(d.id, 'trimis', 'Trimis către Climate…');
    try {
      if (k === 'climate_btn_prezenta_temp' && (await this.read(d.id))[k] !== era) { this.#pune(d.id, 'schimbat', 'S-a schimbat între timp. Uită-te din nou.', 8000); return 'schimbat' } // a toggle: the same press would do the opposite
      await this.send(d.id, k, v)
    } catch (e) { const m = String(e?.message || e).slice(0, 220); this.#pune(d.id, 'refuzat', m, 12000); this.spune(d, m, 1); return 'refuzat' }
    if (PULS.includes(k)) { this.#pune(d.id, 'primit', 'Climate a primit comanda.', 6000); this.spune(d, 'Climate a primit comanda.'); return 'primit' }
    // Climate redraws its values a moment after it takes a command: only what it shows then is believed
    await new Promise(r => this.timer(r, this.stat)); let c; try { c = await this.read(d.id) } catch { this.#pune(d.id, 'neconfirmat', 'Trimis, dar Homey nu a confirmat.', 10000); this.spune(d, 'trimis, dar Homey nu a confirmat.', 1); return 'neconfirmat' }
    const bun = k === 'climate_btn_prezenta_temp' ? c[k] !== era : num(v) ? num(c[k]) && Math.abs(c[k] - v) < .05 : c[k] === v;
    if (bun) { this.#pune(d.id, 'confirmat', k === 'target_temperature' ? `Climate ține ${tr(v)}.` : 'Confirmat de Climate.', 6000); this.spune(d, k === 'target_temperature' ? `Climate ține ${tr(v)}.` : 'confirmat de Climate.'); return 'confirmat' }
    const m = k === 'target_temperature' && num(c[k]) ? `Climate arată ${tr(c[k])}, nu ${tr(v)}.` : 'Climate nu arată încă schimbarea.'; this.#pune(d.id, 'neconfirmat', m, 10000); this.spune(d, m, 1); return 'neconfirmat'
  }
}

// ---- what is drawn. x = { K (Clima), esc, offline }
const B = (d, x, k, v, t, ap) => permis(d, k, v) ? `<button data-kl="${x.esc(JSON.stringify([k, v]))}" data-i="${x.esc(d.id)}"${ap == null ? '' : ` aria-pressed="${ap}"`}${x.offline || x.K.ocupat(d.id) ? ' disabled' : ''}>${t}</button>` : '';
const alege = (d, x, k, nume, O) => { const h = O.map(([v, t]) => B(d, x, k, v, t, d.caps[k] === v)).join(''); return h ? `<div class="klr" role="group" aria-label="${nume}"><span>${nume}</span><div class="ch">${h}</div></div>` : '' };
// without the switch: only a word where a sensor is ignored right now
const senzor = (d, x, k, nume, da, nu) => x.K.senzori() ? alege(d, x, k, nume, [[da, 'Se respectă'], [nu, 'Se ignoră']]) : d.caps[k] === nu ? `<p class="m">${nume}: se ignoră.</p>` : '';
const spus = (d, x) => { const s = x.K.stare(d.id); return `<p class="kls${['refuzat', 'neconfirmat', 'schimbat'].includes(s?.st) ? ' err' : ''}" role="status">${s ? x.esc(s.t) : ''}</p>` };
export function trepte(d, x) {
  const t = d.caps.target_temperature, L = LIM[tip(d)], c = x.K.ciorna(d.id), v = c ?? t, i = x.esc(d.id), nu = x.offline || x.K.ocupat(d.id) ? ' disabled' : ''; if (!x.K.grade() || !L || !num(t) || !permis(d, 'target_temperature', L[0])) return '';
  return `<div class="klt"><button data-kl="-" data-i="${i}" aria-label="Mai rece cu o jumătate de grad"${nu || v <= L[0] ? ' disabled' : ''}>−</button><output class="${c == null ? '' : 'nou'}">${tr(v)}</output><button data-kl="+" data-i="${i}" aria-label="Mai cald cu o jumătate de grad"${nu || v >= L[1] ? ' disabled' : ''}>+</button>${x.K.cere(d.id) ? `<button class="pri" data-kl="da" data-i="${i}">Trimite ${tr(v)}</button><button data-kl="nu" data-i="${i}">Renunță</button>` : c == null ? '' : '<small>se trimite…</small>'}</div>`
}
export const scurt = (d, x) => { const T = trepte(d, x), r = tip(d) === 'camera' ? B(d, x, 'climate_btn_revino', true, 'Revino la plan') : ''; return T || r ? `<div class="kl">${T}${r}</div>${spus(d, x)}` : '' };
const doar = (d, x) => x.K.grade() || !num(d.caps.target_temperature) ? '' : `<p class="m">Climate cere ${tr(d.caps.target_temperature)}. Temperaturile se schimbă doar în aplicația Climate.</p>`;
const cat = d => d.caps.climate_override_duration === 'resume' ? 'până apeși „Revino la plan”' : 'până la miezul nopții, până apeși „Revino la plan” sau până pleacă toți din cameră';
export function plin(d, x) {
  const t = tip(d), c = d.caps, S = k => typeof c[k] === 'string' && c[k] ? `<small>${x.esc(c[k])}</small>` : ''; if (!t) return '';
  if (t === 'camera') {
    const T = trepte(d, x), sim = /^simulare/i.test(String(c.climate_ventilator || c.climate_motiv || ''));
    const pt = 'climate_btn_prezenta_temp' in c ? B(d, x, 'climate_btn_prezenta_temp', true, c.climate_btn_prezenta_temp === true ? 'Oprește prezența temporară' : 'Prezență temporară') : '';
    return `<div class="kl plin">${sim ? '<p class="m">Climate doar simulează în camera asta: termostatul nu este comandat.</p>' : ''}${T ? `<h3>Temperatura cerută</h3>${T}<p class="m">Schimbarea ține ${cat(d)}. Climate o numește „manual”.</p>` : sim ? '' : doar(d, x) || '<p class="m">Climate nu cere acum nicio temperatură aici.</p>'}<p class="act">${B(d, x, 'climate_btn_revino', true, 'Revino la plan')}${pt}</p>${pt ? `<p class="m">${x.esc(c.climate_prezenta_temp_stare || '')}</p>` : ''}${spus(d, x)}${x.program && x.K.grade() ? `<p><button data-kpr="${x.esc(d.id)}">Program și prezență</button></p>` : ''}<div class="klr" role="group" aria-label="Modul camerei"><span>Modul camerei</span><div class="ch">${B(d, x, 'climate_btn_incalzire', true, 'Încălzire', c.climate_btn_incalzire === true)}${B(d, x, 'climate_btn_racire', true, 'Răcire', c.climate_btn_racire === true)}${B(d, x, 'climate_btn_oprit', true, 'Oprit', c.climate_btn_oprit === true)}</div></div>${senzor(d, x, 'climate_prezenta_alege', 'Senzorul de prezență', 'da', 'nu')}${senzor(d, x, 'climate_aerisire_alege', 'Aerisirea (geam deschis)', 'respectata', 'ignorata')}${alege(d, x, 'climate_asistata_alege', 'Clima asistată', [['da', 'Da'], ['nu', 'Nu']])}${alege(d, x, 'climate_anticiclare_alege', 'Anti-ciclare', [['da', 'Da'], ['nu', 'Nu']])}</div>`
  }
  if (t === 'garaj') return `<div class="kl plin">${x.K.grade() ? `<h3>Temperatura cerută în garaj</h3>${trepte(d, x)}` : doar(d, x)}${spus(d, x)}<div class="klr" role="group" aria-label="Protecție la îngheț"><span>Protecție la îngheț</span><div class="ch">${B(d, x, 'onoff', true, 'Pornită', c.onoff === true)}${B(d, x, 'onoff', false, 'Oprită', c.onoff === false)}</div></div></div>`;
  const bl = !!c.climate_blocaj_stare && !/^inactiv/i.test(String(c.climate_blocaj_stare));
  return `<div class="kl plin">${S('climate_stare') ? `<p class="m">${x.esc(c.climate_stare)}</p>` : ''}${spus(d, x)}${bl ? `<p class="err">Centrala: ${x.esc(c.climate_blocaj_stare)}</p><p>${B(d, x, 'climate_btn_centrala_ok', true, 'Centrala verificată, reia')}</p>` : ''}${alege(d, x, 'climate_mod', 'Modul casei', [['0', 'Automat'], ['1', 'O zi acasă'], ['2', 'O zi plecat'], ['3', 'Somn'], ['4', 'Vacanță'], ['5', 'În afara sezonului']])}${c.climate_mod_pana && !/^fără sfârșit/i.test(c.climate_mod_pana) ? `<p class="m">${x.esc(c.climate_mod_pana)}</p>` : ''}${x.vacanta ? `<p><button data-kvc="${x.esc(d.id)}">Vacanța: până când și ce temperaturi</button></p>` : ''}${alege(d, x, 'climate_anotimp', 'Anotimp', [['heating', 'Încălzire'], ['cooling', 'Răcire'], ['off', 'Oprit']])}${senzor(d, x, 'climate_apa_alege', 'Apa caldă', 'respectata', 'ignorata')}${senzor(d, x, 'climate_blocaj_alege', 'Blocajul centralei', 'respectat', 'ignorat')}</div>`
}
