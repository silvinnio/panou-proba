// The cold water installation, as Homey reports it: which devices make it up, where the water passes now, and the regeneration of the softener.
// Pure: no DOM. Order: town -> pressure switch (0.5 bar) -> motor valve -> tank -> pump -> softener -> pressure switch (2 bar) -> house.
import { norm, PRAG } from './reguli.js';
export const FAZE = { spalare: ['Spălare inversă', 245, 'Apa urcă prin rășină, o afânează și scoate mizeria la canal.'], sara: ['Saramură și clătire lentă', 1205, 'Saramura coboară încet prin rășină și ia locul calcarului, care pleacă la canal.'], ump: ['Reumplere cu apă', 1205, 'Apa intră în vasul cu sare și pregătește saramura pentru data viitoare.'], clat: ['Clătire rapidă', 485, 'Apa curată spală resturile de saramură din rășină și merge la canal.'] };
const care = t => { const n = norm(t); return /invers/.test(n) ? 'spalare' : /saramur|lenta/.test(n) ? 'sara' : /umpl/.test(n) ? 'ump' : /clatire|rapid/.test(n) ? 'clat' : null }, sec = t => { const m = /(\d+):(\d\d)/.exec(t); return m ? +m[1] * 60 + +m[2] : null };
export const ceas = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
// The parts whose device can be chosen by hand, and the alarms of the installation itself: [name, sign, how serious by itself, what to do, is it on?]
export const ROLURI = { presr: 'Presostat rețea', robinet: 'Robinet general', pompa: 'Pompă de presiune', ded: 'Dedurizator, etapele', priza: 'Dedurizator, priza', presc: 'Presostat casă', reteaN: 'Presiunea din rețea, în bar', casaN: 'Presiunea din casă, în bar' };
// The pieces one may not have, and what may be called otherwise: [name, the devices that can play it, always there?]
export const PIESE_APA = { retea: ['Rețeaua orașului', [], 1], presr: ['Presostat rețea', ['presr', 'reteaN']], robinet: ['Robinet general', ['robinet']], rezervor: ['Rezervor', []], pompa: ['Pompă de presiune', ['pompa']], dedurizator: ['Dedurizator', ['ded', 'priza']], presc: ['Presostat casă', ['presc', 'casaN']], casa: ['Casa', [], 1] };
export const ALARME = {
  retea: ['Rețeaua orașului nu are apă', 'A10', 'critic', 'Casa mai are apă doar cât ține rezervorul.', S => S.retea === false, 'presr'],
  pompa: ['Pompa este oprită', 'A10', 'critic', 'Casa nu are presiune. Pornește pompa dacă nu ai oprit-o tu.', S => S.alim === false, 'pompa'],
  joasa: ['Presiunea din casă este sub 2 bar', 'A10', 'critic', 'Se folosește multă apă, pompa nu merge sau este o scurgere.', S => S.joasa === true && !S.f, 'presc'],
  robinet: ['Robinetul general este închis', 'F4', 'avert', 'Rezervorul nu se mai umple.', S => S.robinet === false, 'robinet'],
  inund: ['Inundație sau blocaj de inundație', 'A5', 'critic', 'Verifică detectoarele și robinetul general.', S => S.ud.length > 0 || S.bloc, 'robinet'],
  ded: ['Dedurizatorul cere o verificare', 'F4', 'avert', 'Vezi aplicația Dedurizator din Homey.', (S, G) => G.ded?.available !== false && G.ded?.caps.alarm_dedurizator === true, 'ded'],
  regen: ['Dedurizatorul se regenerează', 'F4', 'nu', 'Presiunea mai mică este normală cât durează.', S => !!S.f, 'ded'],
  legatura: ['O piesă nu mai are legătură cu Homey', 'F4', 'avert', 'Starea ei nu se mai cunoaște.', (S, G) => Object.keys(ROLURI).some(k => G[k]?.available === false), 'presr'] };
// What is on now, the most serious first: [{ k, t, ef, niv, sfat, d }]. ales = { alarm: { niv, ef } } as chosen by the user
export const alarmeApa = (G, S, ales = {}) => Object.entries(ALARME).map(([k, [t, ef, niv, sfat, f, p]]) => ({ k, t, ef: ales[k]?.ef || ef, niv: ales[k]?.niv || niv, sfat, on: f(S, G), d: k === 'legatura' ? Object.keys(ROLURI).map(r => G[r]).find(d => d?.available === false) : G[p] })).filter(a => a.on && a.niv !== 'nu').sort((a, b) => ['critic', 'avert', 'info'].indexOf(a.niv) - ['critic', 'avert', 'info'].indexOf(b.niv));
export function aduna(D, dis = {}) {
  const A = [...D].filter(d => d.caps), g = (re, f) => A.find(d => re.test(norm(d.name)) && f(d.caps)), on = c => 'onoff' in c, nrc = d => d && (d.presiune || Object.keys(d.caps).find(k => /status1$/.test(k) && typeof d.caps[k] === 'number'));
  const casaN = g(/^apa rece casa/, () => true), reteaN = g(/^apa rece retea/, () => true);
  const G = { presr: g(/^lipsa apa/, on), robinet: g(/^(robinet|vana)\b/, on), pompa: g(/^pompa\b.*\bapa\b/, on), ded: A.find(d => 'ded_faza' in d.caps), priza: g(/^dedurizator/, c => on(c) && !('ded_faza' in c)), presc: g(/^presiune joasa/, on), casaN: nrc(casaN) ? casaN : undefined, reteaN: nrc(reteaN) ? reteaN : undefined, det: A.filter(d => 'alarm_water' in d.caps) }; for (const k in ROLURI) if (dis[k] === '-') G[k] = undefined; else if (dis[k]) G[k] = A.find(d => d.id === dis[k]) || G[k]; return G
}
export const areApa = G => !!(G.robinet || G.pompa) && [G.presr, G.robinet, G.pompa, G.ded || G.priza, G.presc].filter(Boolean).length >= 2;
// Where the regeneration is: { k: stage, i, t: seconds in it, d: its usual length, L: all stages in their order } or null
export function etapa(d, acum = Date.now()) {
  const c = d?.caps; if (!c || d.available === false || c.ded_activ !== true) return null; const k = care(c.ded_faza), tm = String(c.ded_calibrare_stare || '').match(/\d+:\d\d/g)?.map(sec);
  const n = +/^(\d)/.exec(c.ded_faza || '')?.[1] - 2, tip = k === 'ump' && n === 3 || k === 'clat' && n === 2 ? ['spalare', 'sara', 'clat', 'ump'] : ['spalare', 'sara', 'ump', 'clat'], i = k ? tip.indexOf(k) : n >= 0 && n < 4 ? n : 0, L = tip.map((q, j) => [q, tm?.length === 4 && /^Normal/.test(c.ded_calibrare_stare) ? tm[j] : FAZE[q][1]]), dur = L[i][1], at = d.at?.ded_faza || 0; let t = at ? (acum - at) / 1000 : 0; if (t < 0 || t > dur * 3) t = 0;
  return { k: tip[i], i, t, d: dur, L, ramas: String(c.ded_ramas || '') };
}
export function starea(G, vars, acum) {
  const v = d => d && d.available !== false && typeof d.caps.onoff === 'boolean' ? d.caps.onoff : null, nn = d => { if (!d || d.available === false) return null; const x = d.caps[d.presiune || Object.keys(d.caps).find(k => /status1$/.test(k))]; return typeof x === 'number' ? x : null };
  const lr = v(G.presr), retea = lr != null ? !lr : nn(G.reteaN) != null ? nn(G.reteaN) >= .5 : null, robinet = v(G.robinet), alim = v(G.pompa), W = G.pompa?.available !== false && typeof G.pompa?.caps.measure_power === 'number' ? G.pompa.caps.measure_power : null, run = alim !== false && W != null && W > PRAG, jc = v(G.presc), joasa = jc != null ? jc : nn(G.casaN) != null ? nn(G.casaN) < 2 : null;
  const ud = G.det.filter(d => d.available !== false && d.caps.alarm_water === true), bloc = [...(vars?.values?.() || [])].some(x => /^apa blocaj inundatie$/.test(norm(x.name)) && x.value === true), e = etapa(G.ded, acum), f = e?.k || null, casa = run && !f, umple = run && retea !== false && robinet !== false, c = (ok, q) => ok === false ? 'gol' : q ? 'curge' : 'sta';
  const S = { retea, robinet, alim, W, run, joasa, ud, bloc, e, f, casa, umple, plin: retea !== false && robinet !== false, s1: c(retea, umple), s2: c(retea !== false && robinet !== false, umple), s3: c(true, run), s4: c(alim, run), s5: c(alim, casa), can: f && f !== 'ump' ? 'curge' : 'gol' };
  const necun = [[G.presr || G.reteaN, retea, 'presiunea din rețea'], [G.robinet, robinet, 'robinetul'], [G.pompa, alim, 'pompa'], [G.presc || G.casaN, joasa, 'presiunea din casă']].filter(q => q[0] && q[1] == null).map(q => q[2]); let t, n, r = '';
  if (ud.length) [t, n, r] = [`Inundație: ${ud.length === 1 ? 'un detector este ud' : `${ud.length} detectoare sunt ude`}`, `${robinet === false && alim === false ? 'Robinetul general este închis și pompa este oprită.' : robinet === false ? 'Robinetul general este închis, dar pompa mai are tensiune.' : 'Robinetul general nu este închis. Regula din Homey îl închide; dacă nu, îl închizi de aici.'} Apa se redeschide după ce totul e uscat.`, 'rau'];
  else if (bloc) [t, n, r] = ['Blocajul de inundație este activ în Homey', 'Detectoarele sunt uscate, dar apa rămâne oprită până scoți blocajul din Homey.', 'rau'];
  else if (alim === false) [t, n, r] = ['Pompa este oprită, casa nu are presiune', 'Rezervorul nu poate da presiune singur. Pornește pompa dacă nu ai oprit-o tu.', 'rau'];
  else if (f) [t, n, r] = [`Dedurizatorul se regenerează: ${FAZE[f][0].toLowerCase()}${e.ramas ? `, ${/^întârzie/i.test(e.ramas) ? e.ramas.toLowerCase() : 'mai sunt ' + e.ramas}` : ''}`, 'Presiunea mai mică din casă este normală cât durează.', 'at'];
  else if (retea === false) [t, n, r] = ['Rețeaua orașului nu are apă', 'Casa mai are apă doar cât ține rezervorul. Folosește-o cu economie.', 'at'];
  else if (robinet === false) [t, n, r] = ['Robinetul general este închis', 'Rezervorul nu se mai umple. Casa mai are apă doar cât ține el.', 'at'];
  else if (joasa) [t, n, r] = [run ? 'Pompa merge, dar presiunea din casă este sub 2 bar' : 'Presiunea din casă este sub 2 bar', run ? 'Se folosește multă apă acum sau este o scurgere. Dacă ține mult, verifică instalația.' : 'Pompa nu trage curent. Verific-o.', 'rau'];
  else if (run) [t, n] = ['Apa curge spre casă', 'Pompa ține presiunea, iar rezervorul se umple la loc din rețea.']; else [t, n] = ['Totul este în regulă, nu se folosește apă', 'Presiunea este bună și pompa așteaptă.'];
  if (necun.length) { n += ` Nu știu acum: ${necun.join(', ')}.`; r ||= 'at' } if (G.ded?.caps.alarm_dedurizator === true && G.ded.available !== false) { n += ' Dedurizatorul cere o verificare.'; r ||= 'at' } return { ...S, t, n, r };
}
// The parts: name, its device, what it says now, what one should know about it
export function piese(G, S, q) {
  const st = (v, a, b) => v == null ? 'necunoscut' : v ? a : b, w = S.W == null ? '' : `${S.W.toLocaleString('ro', { maximumFractionDigits: S.W < 10 ? 1 : 0 })} W`, d = G.ded?.caps, u = G.det.filter(x => x.available === false).length;
  const P = {
    retea: ['Rețeaua orașului', 'Orașul', G.presr || G.reteaN, st(S.retea, 'are apă', 'fără apă'), S.retea === false, 'Nu are senzor propriu. Starea vine de la presostatul următor.'],
    presr: ['Presostat rețea', 'Rețea', G.presr || G.reteaN, st(S.retea, 'peste 0,5 bar', 'sub 0,5 bar'), S.retea === false, 'Este un contact: spune doar dacă rețeaua are cel puțin 0,5 bar.'],
    robinet: ['Robinet general', 'Robinet', G.robinet, st(S.robinet, 'deschis', 'închis'), S.robinet === false, 'Poziția este cea raportată de robinet, nu una măsurată.'],
    rezervor: ['Rezervor', 'Rezervor', null, S.plin ? 'se ține plin' : 'nu se umple', !S.plin, 'Nu are senzor de nivel, de aceea nu apare un procent. Umplerea este dedusă din robinet, rețea și pompă.'],
    pompa: ['Pompă de presiune', 'Pompă', G.pompa, S.alim === false ? 'oprită' : w ? `${S.run ? 'merge' : 'așteaptă'}, ${w}` : st(S.alim, 'alimentată', 'oprită'), S.alim === false, `Peste ${PRAG} W înseamnă că merge, deci că se folosește apă. Nu există contor de litri.`],
    dedurizator: ['Dedurizator', 'Dedurizator', G.ded || G.priza, S.f ? `etapa ${S.e.i + 1} din 4` : d ? 'așteaptă' : st(G.priza?.caps.onoff ?? null, 'alimentat', 'fără curent'), d?.alarm_dedurizator === true, ''],
    presc: ['Presostat casă', 'Presiune casă', G.presc || G.casaN, st(S.joasa == null ? null : !S.joasa, 'peste 2 bar', 'sub 2 bar'), S.joasa === true && !S.f, 'Este un contact cu prag la 2 bar. Cei 3 bar sunt reglajul pompei, nu o măsurătoare.'],
    casa: ['Casa', 'Casa', null, S.ud.length ? 'inundație' : S.casa ? 'primește apă' : S.alim === false ? 'fără presiune' : 'nu consumă', S.ud.length > 0, `${G.det.length} ${G.det.length === 1 ? 'detector' : 'detectoare'} de apă: ${S.ud.length ? `ude: ${S.ud.length}` : 'toate uscate'}${u ? `, ${u} fără legătură` : ''}.`],
    canal: ['Canal', 'Canal', null, S.can === 'curge' ? 'primește apa din regenerare' : 'uscat', false, 'Aici ajunge apa din regenerare.'] }; for (const [k, n] of Object.entries(q?.nume || {})) if (P[k]) P[k][0] = P[k][1] = n; return P
}
