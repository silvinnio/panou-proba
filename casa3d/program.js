// The weekly schedule and the presence temperature of a room, kept by the Climate app. They are asked and saved through the mailbox device of
// the user's own hub app "Panou Casă", which checks and reads back; nothing is written from here to any other device.
import { deschide } from './ferestre.js';
const CERE = 'panel_request', RASPUNS = 'panel_response', CUTIE = 'homey:app:com.silvinnio.panou:mailbox';
export const cutie = tot => [...tot].find(d => d.driver === CUTIE && CERE in d.caps && RASPUNS in d.caps) || null;
export const MESAJ = {
  no_climate: 'Aplicația Climate nu este instalată sau este oprită.', no_plan: 'Planul nu mai există în Climate.', changed: 'Planul a fost schimbat între timp din altă parte. L-am recitit; modificările tale nu au fost salvate.', version: 'Versiunea asta de Climate nu a fost verificată pentru salvare. Schimbă setarea în Climate.',
  not_ready: 'Climate încă pornește. Încearcă din nou peste un minut.', not_editable: 'Programul acestui plan se poate schimba doar în Climate.', no_presence: 'Prezența nu este configurată în Climate pentru acest plan.', bad_schedule: 'Programul nu este valid.', bad_temperature: 'Temperatura nu este validă.', bad_date: 'Sfârșitul ales nu este valid.',
  no_query: 'Climate a răspuns doar pentru ultimele ore, nu pentru ziua cerută. Spune-i lui Claude: istoricul pe zile are nevoie de altă cale.', no_room: 'Camera nu mai există în Climate.', too_big: 'Ziua are prea multe date ca să fie trimisă.', bad_answer: 'Climate a răspuns altfel decât mă așteptam.', bad_request: 'Ziua cerută nu este valabilă.',
  mismatch: 'Climate a primit salvarea, dar arată altceva. Verifică valorile de mai jos.', unknown: 'Climate nu a confirmat salvarea. Am recitit planul: verifică valorile de mai jos.', timeout: 'Climate nu a răspuns.'
};
class Eroare extends Error { constructor(cod, t) { super(t); this.cod = cod } }
// One request, the answer that carries the same id. Never repeated from here.
export function intreabaHub(m, d, op, x = {}, ms = 45000, ver = '0.0.5') {
  const id = 'c3d-' + (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now()); return new Promise((ok, no) => {
    const f = (i, k, v) => { if (i !== d.id || k !== RASPUNS) return; let r; try { r = JSON.parse(v) } catch { return } if (r?.id !== id) return; gata(); r.ok ? ok(r) : no(r.error === 'op not allowed' ? new Eroare('vechi', `Instalează pe Homey „Panou Casă” ${ver}, apoi deschide din nou pagina.`) : new Eroare(r.code || 'refused', MESAJ[r.code] || `Climate a refuzat: ${r.error || 'fără motiv'}`)) };
    const t = setTimeout(() => { gata(); no(new Eroare('mut', '„Panou Casă” nu a răspuns.')) }, ms), gata = () => { clearTimeout(t); m.ascultatori.delete(f) }; m.ascultatori.add(f); m.hub.set(d.id, CERE, JSON.stringify({ id, op, ...x })).catch(e => { gata(); no(new Eroare('mut', e.message)) })
  })
}
// ---- the week: a list of [day 0 = Sunday, minute of the day, °C]
export const ZILE = [[1, 'Lu', 'Luni'], [2, 'Ma', 'Marți'], [3, 'Mi', 'Miercuri'], [4, 'Jo', 'Joi'], [5, 'Vi', 'Vineri'], [6, 'Sâ', 'Sâmbătă'], [0, 'Du', 'Duminică']];
const rang = p => ((p[0] + 6) % 7) * 1440 + p[1];
export const ordine = L => [...L].sort((a, b) => rang(a) - rang(b));
export const alZilei = (L, z) => ordine(L).filter(p => p[0] === z);
export const dinainte = (L, z) => { const O = ordine(L), r = rang([z, 0]); return O.filter(p => rang(p) < r).at(-1) || O.at(-1) || null }; // what still holds at midnight
export const copiaza = (L, z, in_) => { const S = alZilei(L, z), T = new Set(in_.filter(i => i !== z)); return S.length ? ordine([...L.filter(p => !T.has(p[0])), ...[...T].flatMap(i => S.map(p => [i, p[1], p[2]]))]) : L };
export const dublura = L => { const O = ordine(L); return O.find((p, i) => i && rang(p) === rang(O[i - 1])) || null };
export const ora = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const minut = s => { const x = /^(\d\d):(\d\d)/.exec(s || ''); return x && +x[1] < 24 && +x[2] < 60 ? +x[1] * 60 + +x[2] : null };
export const gr = v => `${String(v).replace('.', ',')}°`, la = (a, b, v) => Math.min(b, Math.max(a, v)), pas = (v, x) => la(5, 30, x > 0 ? Math.floor(v * 2 + 1 + 1e-6) / 2 : Math.ceil(v * 2 - 1 - 1e-6) / 2), ciudat = v => v < 16 || v > 26, S = JSON.stringify;
export const planulCamerei = (P, d, tot) => { const c = new Set([...tot].filter(x => x.room && x.room === d.room).map(x => x.id)), L = P.filter(p => p.devices.some(i => c.has(i))); return L.find(p => p.on && p.type === 'heating') || L.find(p => p.on) || L[0] || null };

export async function program(m, id) {
  const { esc } = m, d = m.dev.get(id) || m.tot.get(id), box = cutie(m.tot.values()); let P = [], a = null, n = null, zi = new Date().getDay(), st = 'citesc', er = '', bun = '', sigur = false, inapoi = null, scrie = false;
  const mod = () => !!a && !!n && (S(n.L) !== S(a.schedule) || n.t !== a.presence?.t), JOS = '<button class="pri" data-pg="ok" disabled>Salvează</button><button data-ax>Închide</button>';
  const tr = (k, v, nume, i = '') => `<div class="klt"><button data-pg="${k}-" data-n="${i}" aria-label="${nume}: mai rece cu o jumătate de grad"${v <= 5 || !scrie ? ' disabled' : ''}>−</button><output>${gr(v)}</output><button data-pg="${k}+" data-n="${i}" aria-label="${nume}: mai cald cu o jumătate de grad"${v >= 30 || !scrie ? ' disabled' : ''}>+</button></div>`;
  const prezenta = () => { const p = a.presence; return `<h3>Când e cineva în cameră</h3>${p ? `${tr('p', n.t, 'Când e cineva în cameră')}<p class="m">La încălzire, Climate ține valoarea mai mare dintre aceasta și program.${p.on ? '' : ' Acum prezența este oprită în Climate, deci valoarea nu are efect.'}${p.windows ? ' Contează doar în zilele și orele alese în Climate.' : ''}</p>` : `<p class="m">${MESAJ.no_presence}</p>`}` };
  const saptamana = () => {
    if (!n.L) return `<h3>Programul săptămânii</h3><p class="m">${MESAJ.not_editable}</p>`; const Z = alZilei(n.L, zi), i0 = dinainte(n.L, zi), nz = ZILE.find(z => z[0] === zi)[2];
    return `<h3>Programul săptămânii</h3><div class="ch pgz" role="group" aria-label="Ziua">${ZILE.map(z => `<button data-pg="zi" data-n="${z[0]}" aria-pressed="${z[0] === zi}" aria-label="${z[2]}">${z[1]}</button>`).join('')}</div>${i0 && Z[0]?.[1] !== 0 ? `<p class="m">${nz}, de la 00:00: ${gr(i0[2])}, rămasă din ziua dinainte.</p>` : ''}${Z.map(p => { const k = n.L.indexOf(p), o = ora(p[1]); return `<div class="pgr"><input type="time" id="pgt${k}" data-n="${k}" value="${o}" aria-label="Ora"${scrie ? '' : ' disabled'}>${tr('t', p[2], `De la ${o}`, k)}${scrie ? `<button data-pg="scoate" data-n="${k}" aria-label="Scoate ora ${o}">✕</button>` : ''}</div>` }).join('')}${scrie ? `<p class="ch"><button data-pg="adauga">Adaugă o oră</button></p>${Z.length ? `<p class="m">Copiază ziua de ${nz.toLowerCase()} în:</p><p class="ch"><button data-pg="cop" data-n="1,2,3,4,5">Luni–vineri</button><button data-pg="cop" data-n="6,0">Weekend</button><button data-pg="cop" data-n="1,2,3,4,5,6,0">Toate zilele</button></p>` : ''}` : ''}`
  };
  const corp = () => {
    if (st === 'citesc') return '<p class="m" role="status">Citesc din Climate…</p>'; const alt = P.length > 1 ? `<label for="pgp">Planul din Climate</label><select id="pgp"${mod() || st ? ' disabled' : ''}>${a ? '' : '<option value="">Alege planul</option>'}${P.map(p => `<option value="${esc(p.id)}"${p.id === a?.id ? ' selected' : ''}>${esc(p.name)}${p.on ? '' : ' (oprit)'}</option>`).join('')}</select>` : '';
    return `${er ? `<p class="err" role="alert">${esc(er)}</p>` : ''}${bun ? `<p role="status">${esc(bun)}${inapoi ? ' <button data-pg="inapoi">Pune la loc ce era</button>' : ''}</p>` : ''}${alt}${a ? `${a.on ? '' : '<p class="m">Planul este oprit în Climate: se poate schimba, dar nu are efect până nu îl pornești.</p>'}${a.sim ? '<p class="m">Climate doar simulează în camera asta: termostatul nu este comandat.</p>' : ''}${scrie ? '' : `<p class="m">${MESAJ.version}</p>`}${prezenta()}${saptamana()}` : er ? '<p><button data-pg="iar">Încearcă din nou</button></p>' : '<p class="m">Nu știu care plan este al acestei camere. Alege-l din listă.</p>'}`
  };
  const w = deschide(m, `${esc(d ? m.nume(d).replace(/^Climate\s*[-–]\s*/, '') : 'Climate')}: program și prezență`, corp, JOS), h = w.h, al = () => !h.hidden && h.contains(w.z);
  const re = () => { if (!al()) return; w.re(); const s = mod(); if (!s) delete h.dataset.schimbat; const b = h.querySelector('[data-pg=ok]'); b.disabled = !s || !scrie || !!st; b.textContent = st === 'salvez' ? 'Se salvează…' : sigur ? 'Salvează oricum' : 'Salvează'; if (st === 'salvez') for (const x of w.z.querySelectorAll('button,input,select')) x.disabled = true; if (er || bun) h.firstElementChild.scrollTop = h.scrollTop = 0 };
  const ia = p => { a = p; n = { t: p.presence?.t, L: p.schedule && p.schedule.map(x => [...x]) } }, cere = async (op, x) => { const r = await intreabaHub(m, box, op, x); scrie = r.write === true; return r }, schimba = () => { er = bun = ''; inapoi = null; sigur = false; re() };
  const citeste = async i => { st = 'citesc'; re(); try { if (!box) throw new Eroare('vechi', 'Pe Homey lipsește dispozitivul „Panou Casă – mailbox”.'); if (m.offline()) throw new Eroare('mut', 'Fără legătură cu Homey.'); await m.asculta([box.id]); if (!P.length) P = (await cere('plans.list')).plans; const p = i || planulCamerei(P, d || {}, m.tot.values())?.id; if (p) ia((await cere('plan.get', { plan: p })).plan) } catch (e) { er = e.message } st = ''; re() };
  // Presence first, then the week; each is believed only after "Panou Casă" has read it back. t, L = what to save
  const salveaza = async (t, L, spune, undo) => {
    if (m.offline()) { er = 'Fără legătură cu Homey. Nimic nu a fost salvat.'; return re() } const v = { t: a.presence?.t, L: a.schedule }, i = a.id; let facut = 0; st = 'salvez'; er = bun = ''; re();
    try { if (a.presence && t !== a.presence.t) { a = (await cere('plan.presence.set', { plan: i, rev: a.rev, t })).plan; facut++ } if (a.schedule && S(L) !== S(a.schedule)) { a = (await cere('plan.schedule.set', { plan: i, rev: a.rev, schedule: L })).plan; facut++ } ia(a); bun = spune; inapoi = undo ? v : null }
    catch (e) { er = `${facut ? 'Temperatura de prezență s-a salvat, programul nu. ' : ''}${e.cod === 'mut' ? 'Nu știu dacă s-a salvat: „Panou Casă” nu a răspuns. Am recitit planul: verifică valorile de mai jos.' : e.message}`; inapoi = null; if (['changed', 'mismatch', 'unknown', 'mut', 'timeout'].includes(e.cod)) try { ia((await cere('plan.get', { plan: i })).plan) } catch { a = n = null; er = 'Nu știu dacă s-a salvat și planul nu a putut fi recitit. Încearcă din nou peste un minut.' } }
    st = ''; sigur = false; re()
  };
  h.onclick = e => {
    const b = e.target.closest('[data-pg]'); if (!b || b.disabled || !al()) return; const k = b.dataset.pg, i = +b.dataset.n; if (k === 'iar') return citeste(a?.id); if (!n || st) return;
    if (k === 'zi') { zi = i; return re() } if (k === 'inapoi') { const v = inapoi; return void salveaza(v.t, v.L, 'Am pus la loc ce era înainte.', false) }
    if (k === 'ok') {
      const x = dublura(n.L || []); if (x) { zi = x[0]; er = `${ZILE.find(z => z[0] === zi)[2]} are de două ori ora ${ora(x[1])}. Schimbă una dintre ele.`; return re() }
      const vechi = new Set((a.schedule || []).map(p => p[2])), rau = [...(n.t !== a.presence?.t ? [n.t] : []), ...(n.L || []).map(p => p[2]).filter(v => !vechi.has(v))].find(ciudat);
      if (rau != null && !sigur) { sigur = true; er = `${gr(rau)} este o temperatură neobișnuită pentru casă. Dacă așa vrei, apasă încă o dată „Salvează oricum”.`; return re() } return void salveaza(n.t, n.L && ordine(n.L), 'Salvat în Climate.', true)
    }
    if (k === 'p-' || k === 'p+') n.t = pas(n.t, k === 'p+' ? 1 : -1); else if (k === 't-' || k === 't+') n.L[i][2] = pas(n.L[i][2], k === 't+' ? 1 : -1);
    else if (k === 'scoate') { if (n.L.length < 2) { er = 'Programul are nevoie de cel puțin o oră.'; return re() } n.L.splice(i, 1) }
    else if (k === 'adauga') { const Z = alZilei(n.L, zi), u = Z.at(-1), o = u ? (u[1] <= 1379 ? u[1] + 60 : [...Array(24).keys()].map(x => x * 60).find(x => !Z.some(p => p[1] === x)) ?? null) : 420; if (o == null || n.L.length >= 84) { er = 'Ziua e plină. Schimbă o oră care există deja.'; return re() } n.L = ordine([...n.L, [zi, o, (u || dinainte(n.L, zi))?.[2] ?? 21]]) }
    else if (k === 'cop') n.L = copiaza(n.L, zi, b.dataset.n.split(',').map(Number)); schimba()
  };
  h.onchange = e => { const t = e.target; if (!al() || st) return; if (t.id === 'pgp') { if (t.value) { a = n = null; er = bun = ''; citeste(t.value) } return } if (t.type === 'time' && n) { const v = minut(t.value), p = n.L[+t.dataset.n]; if (v == null || !p) return re(); p[1] = v; n.L = ordine(n.L); schimba() } };
  await citeste()
}
