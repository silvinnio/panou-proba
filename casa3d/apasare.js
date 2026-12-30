// What one tap on a device of the map does. Chosen per group in the settings (ui.ap_<group>) and, over it, per device (cfg.apas).
// auto = its page or the exploded view, as set on the device; direct = the command leaves; sigur = a question first; fisa = its page; expl = exploded view
import { norm, politica, poateApasa } from './reguli.js'; import { butonul } from './grup.js';
export const MOD = { auto: 'Automat, după dispozitiv', direct: 'Acționează direct', sigur: 'Întreabă „Sigur?”, apoi acționează', fisa: 'Deschide pagina lui', expl: 'Deschide vederea explodată' };
export const GRUPE = [['lum', 'Lumini'], ['pri', 'Prize și televizoare'], ['box', 'Boxe'], ['rul', 'Rulouri'], ['but', 'Butoane și flow-uri'], ['cri', 'Yale, garaj, pompă, robinete, aparate importante'], ['alt', 'Senzori și restul']];
// a critical device is never commanded without a question; a sensor has nothing to command
export const moduri = g => Object.entries(MOD).filter(([k]) => !(g === 'cri' && k === 'direct') && !(g === 'alt' && ['direct', 'sigur'].includes(k)));
const LUM = /^(ilumin|lumin|lamp|bec|veioz|plafon|lustr|aplic[ae]\b)/;
export function grupa(d, c = {}) {
  if (d.pseudo === 'flow') return 'but'; const k = d.kind;
  if (k === 'altul' && !d.pseudo) { const b = butonul(d, c); if (b && poateApasa(d, b)) return c.ca === 'poarta' ? 'cri' : c.ca === 'lumina' || !c.ca && LUM.test(norm(d.name)) ? 'lum' : c.ca === 'boxa' ? 'box' : 'but' }
  if (politica(d) === 'critic') return 'cri'; return { lumina: 'lum', priza: 'pri', tv: 'pri', boxa: 'box', rulou: 'rul' }[k] || 'alt'
}
// `apasare: 'comanda'` is the only choice there was before 0.10.3: lamps and speakers at once, buttons only where that was ticked
export const alGrupei = (ui, g) => { const v = ui['ap_' + g] || (ui.apasare === 'comanda' && ['lum', 'box'].includes(g) ? 'direct' : 'auto'); return moduri(g).some(([k]) => k === v) ? v : 'auto' };
export const modul = (d, c = {}, ui = {}) => { const g = grupa(d, c), al = c.apas === 'act' || MOD[c.apas] ? c.apas : alAltora(d, c, ui, g); if (!['act', 'direct', 'sigur'].includes(al)) return al; if (g === 'cri') return 'sigur'; // whether it asks first is one choice of the device (pol), the same for its icon and for the buttons on its page
  return c.pol === 'direct' ? 'direct' : c.pol === 'confirmare' ? 'sigur' : al === 'act' ? alGrupei(ui, g) === 'direct' ? 'direct' : 'sigur' : al };
const alAltora = (d, c, ui, g) => { return g === 'but' && !ui.ap_but && ui.apasare === 'comanda' && c.but?.[butonul(d, c)]?.direct ? 'direct' : alGrupei(ui, g) };
export const sectiune = (ui, capH, pick) => `${capH('Apăsarea pe hartă', ['apasare', ...GRUPE.map(([g]) => 'ap_' + g), 'ap_tot'].join(' '))}${GRUPE.map(([g, n]) => pick('u_ap_' + g, n, moduri(g), alGrupei(ui, g))).join('')}<label class="ck"><input type="checkbox" id="u_ap_tot"${ui.ap_tot !== false ? ' checked' : ''}> Acționează și din vederea „Toată casa”</label><p class="m">„Automat” deschide pagina dispozitivului sau vederea explodată, cum e setat la fiecare. Dacă ții apăsat pe icon, se deschide mereu pagina lui. Un dispozitiv poate avea regula lui, din „Setările lui”: ce face atingerea și dacă întreabă înainte. Regula lui trece înaintea celei de aici. Yalele, garajul, pompa, robinetele și aparatele importante întreabă de fiecare dată.</p>`;
