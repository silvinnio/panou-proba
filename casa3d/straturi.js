// The bottom bar: the live word under each layer button, and the panel with the list of the shown layer. Only reads; commands stay in app.js.
// x = { L, dev, tot, esc, nr, nume, stare, rows, row, roomName, rooms, plan, et, areTermo, clima, asc, W, put, mayCommand, armat, offline, camere, grila, temp, E, energieH }
import { comenzi } from './muzica.js';
const num = v => typeof v === 'number' && Number.isFinite(v), pl = (n, una, multe) => `${n} ${n === 1 ? una : multe}`;
const gr = (L, x) => { const m = Math.round(Math.min(...L)), M = Math.round(Math.max(...L)); return m === M ? `${m}°` : `${m}–${M}°` };
const vii = (x, f) => x.L(d => d.room && !x.asc.has(d.id) && f(d));
export const PANOU = ['lumini', 'climat', 'muz', 'cam', 'sig', 'teh', 'cons', 'en'];

// the floors as the buttons show them; the one on the screen comes first
export const etaje = x => { const E = [...[...x.plan.etaje].reverse().map(e => ({ id: e.id, nume: e.nume, c: new Set(e.camere.map(c => c.id)) })), ...(x.plan.exterior?.length ? [{ id: 'curte', nume: 'Curtea', c: new Set(x.plan.exterior.map(c => c.id)) }] : [])]; return [...E.filter(e => e.id === x.et), ...E.filter(e => e.id !== x.et)] };
export const aprinse = (x, id) => { const E = id === 'tot' ? null : etaje(x).find(e => e.id === id); return x.L(d => d.kind === 'lumina' && d.available && d.caps.onoff === true && (!E || E.c.has(d.room))) };

// ---- a missing reading is said as missing, never taken as dry, closed or off
const deschis = d => d.available && (['contact'].includes(d.kind) && d.caps.alarm_contact === true || d.kind === 'poarta' && d.caps.garagedoor_closed === false || d.kind === 'yala' && d.caps.locked === false);
const CAP = { apa: 'alarm_water', fum: 'alarm_smoke' }, mut = d => !d.available || typeof d.caps[CAP[d.kind]] !== 'boolean';
const ud = d => d.caps[CAP[d.kind]] === true;
export const termostate = x => x.rooms().map(r => ({ r, d: x.clima(r.id) })).filter(q => q.d);
export function cuvant(k, x) {
  if (k === 'lumini') { const n = aprinse(x, 'tot').length; return n ? pl(n, 'aprinsă', 'aprinse') : 'stinse' }
  if (k === 'climat') { const T = termostate(x).filter(q => q.d.available && num(q.d.caps.measure_temperature) && !/garaj|garage/.test(x.norm(q.r.nume))).map(q => q.d.caps.measure_temperature); return T.length ? gr(T) : 'fără date' }
  if (k === 'muz') { const B = vii(x, d => d.kind === 'boxa'), c = B.filter(d => d.available && d.caps.speaker_playing === true); return !B.length ? 'nicio boxă' : c.length ? c.length === 1 ? `în ${x.roomName(c[0].room)}` : `în ${c.length} camere` : B.some(d => d.available) ? 'oprită' : 'fără date' }
  if (k === 'cam') { const C = x.camere(), m = C.filter(d => d.available !== false && ['alarm_doorbell', 'alarm_person', 'alarm_motion'].some(c => d.caps?.[c] === true)); return !C.length ? 'niciuna' : m.length ? m.some(d => d.caps.alarm_doorbell === true) ? 'sună' : 'mișcare' : pl(C.length, 'cameră', 'camere') }
  if (k === 'sig') { const S = x.L(d => CAP[d.kind]), u = S.filter(ud); if (u.length) return u.some(d => d.kind === 'fum') ? 'FUM' : 'APĂ'; const o = vii(x, deschis).length; if (o) return pl(o, 'deschisă', 'deschise'); const f = S.filter(mut).length; return f ? `${f} fără date` : S.length ? 'uscat, închis' : 'închis' }
  if (k === 'teh') { if (x.tehRau()) return 'alarmă'; const p = x.L(d => d.kind === 'presiune' && /casa/.test(x.norm(d.name)))[0]; return p ? x.stare(p) : x.centrala() }
  if (k === 'cons') return x.E.w == null ? 'fără date' : x.W(x.E.w);
  if (k === 'en') { const n = vii(x, d => ['priza', 'tv'].includes(d.kind) && d.available && d.caps.onoff === true).length; return n ? pl(n, 'pornit', 'pornite') : 'oprite' }
  return ''
}

// ---- the panels
const cap = t => `<button class="x" data-x aria-label="Închide">✕</button><h2>${t}</h2>`;
const lin = (x, d, dr, cls = '', sub = '') => `<button class="slr ${cls}" data-dsf="${x.esc(d.id)}"><span><b>${x.esc(x.nume(d))}</b><small>${x.esc(sub || x.roomName(d.room) || '')}</small></span><i>${x.esc(dr)}</i></button>`;
const P = {
  lumini(x) {
    const T = aprinse(x, 'tot').length, G = etaje(x).map(e => {
      const A = x.L(d => d.kind === 'lumina' && e.c.has(d.room)), on = aprinse(x, e.id); if (!A.length) return '';
      const st = on.filter(d => x.mayCommand(d, 'onoff', false)), C = x.rooms().filter(r => e.c.has(r.id)).map(r => [r, A.filter(d => d.room === r.id)]).filter(q => q[1].length);
      return `<h3>${x.esc(e.nume)} <small class="sln">${on.length ? `${on.length} din ${A.length} aprinse` : 'totul stins'}</small></h3>${st.length ? `<p><button data-ste="${x.esc(e.id)}"${x.offline ? ' disabled' : ''}>${x.armat('ste:' + e.id) ? 'Sigur? Apasă încă o dată' : `Stinge tot etajul (${st.length})`}</button></p>` : ''}<div class="ch">${C.map(([r, D]) => { const n = D.filter(d => on.includes(d)).length; return `<button data-go="${x.esc(r.id)}" class="${n ? 'slon' : ''}">${x.esc(r.nume)} <small>${n} din ${D.length}</small></button>` }).join('')}</div>${on.length ? x.rows([...on]) : ''}`
    }).join(''), R = vii(x, d => d.kind === 'rulou'), U = aprinse(x, 'tot').filter(d => !d.room);
    return `${cap('Lumini')}<p class="m">${T ? pl(T, 'lumină aprinsă', 'lumini aprinse') + ' în toată casa' : 'Nicio lumină aprinsă în casă'}</p>${G || '<p class="m">Nicio lumină pusă pe hartă.</p>'}${U.length ? `<h3>Neplasate pe hartă</h3>${x.rows(U)}` : ''}${R.length ? `<h3>Rulouri</h3>${x.rows(R)}` : ''}`
  },
  climat(x) {
    const T = termostate(x), t = v => num(v) ? `${x.nr(v)}°` : 'fără date', M = T.map(q => ({ ...q, m: x.mod(q.d) })), n = k => M.filter(q => q.m?.mod === k).length, off = T.filter(q => !q.d.available).length;
    const sum = [n('incalzeste') && pl(n('incalzeste'), 'încălzește', 'încălzesc'), n('raceste') && pl(n('raceste'), 'răcește', 'răcesc'), n('aerisire') && pl(n('aerisire'), 'în aerisire', 'în aerisire'), off && pl(off, 'indisponibil', 'indisponibile')].filter(Boolean).join(', ') || 'nimic nu încălzește acum';
    const K = x.restK(new Set(T.map(q => q.d.id))), alt = x.rooms().filter(r => !x.clima(r.id)).map(r => [r, x.temp(r.id)]).filter(q => q[1]);
    return `${cap('Climat')}<p class="m">${pl(T.length, 'cameră cu termostat', 'camere cu termostat')}, ${sum}.</p>${etaje(x).map(e => { const D = M.filter(q => e.c.has(q.r.id)); return D.length ? `<h3>${x.esc(e.nume)}</h3>${D.map(({ r, d, m }) => `<button class="slr${m?.mod === 'incalzeste' ? ' cald' : m?.mod === 'raceste' ? ' rece' : ''}" data-dsf="${x.esc(d.id)}"><span><b>${x.esc(r.nume)}</b><small>${x.esc(!d.available ? 'Indisponibil în Homey' : m ? x.NMOD[m.mod] : '')}</small></span><i>${d.available ? `${t(d.caps.measure_temperature)}<small>cere ${num(d.caps.target_temperature) ? t(d.caps.target_temperature) : 'nimic'}</small>` : '–'}</i></button>`).join('')}` : '' }).join('')}${K.length ? `<h3>Fără loc pe hartă</h3>${K.map(d => lin(x, d, d.available ? t(d.caps.measure_temperature) : '–', '', d.available ? `cere ${num(d.caps.target_temperature) ? t(d.caps.target_temperature) : 'nimic'}` : 'Indisponibil în Homey')).join('')}` : ''}${alt.length ? `<h3>Doar cu senzor</h3>${alt.map(([r, d]) => lin(x, d, t(d.caps.measure_temperature), '', r.nume)).join('')}` : ''}${K.length || T.some(q => q.d.driver?.includes('silvinnio.climate')) ? '<p class="m">Atinge o cameră pentru comenzile ei. Trec prin Climate.</p>' : ''}${x.casaK() ? `<h3>Toată casa</h3>${x.klPlin(x.casaK())}` : ''}`
  },
  muz(x) {
    const B = vii(x, d => d.kind === 'boxa'), c = B.filter(d => d.available && d.caps.speaker_playing === true), p = d => [d.caps.speaker_track, d.caps.speaker_artist].filter(Boolean).join(' · ');
    return `${cap('Muzică')}<p class="m">${c.length ? c.map(d => `${x.esc(x.roomName(d.room))}${p(d) ? `: ${x.esc(p(d))}` : ''}`).join('<br>') : 'Nu cântă nimic acum.'}</p>${comenzi(x)}${B.length ? `<h3>Boxe</h3>${x.rows([...B])}` : '<p class="m">Nicio boxă pusă pe hartă. O adaugi din camera ei, cu „Alege dispozitivele”.</p>'}`
  },
  cam: x => `${cap('Camere')}${x.grila()}`,
  sig(x) {
    const S = x.L(d => CAP[d.kind]), o = (a, b) => ud(b) - ud(a) || mut(b) - mut(a) || x.nume(a).localeCompare(x.nume(b), 'ro'), G = (t, k, bun, rau) => { const D = S.filter(d => d.kind === k).sort(o); return D.length ? `<h3>${t}</h3>${D.map(d => lin(x, d, ud(d) ? rau : mut(d) ? 'Fără date' : bun, ud(d) ? 'rau' : mut(d) ? 'at' : 'bun')).join('')}` : '' };
    const C = vii(x, d => d.kind === 'contact').sort((a, b) => deschis(b) - deschis(a) || x.nume(a).localeCompare(x.nume(b), 'ro')), Y = vii(x, d => ['yala', 'poarta'].includes(d.kind));
    return `${cap('Siguranță')}<p><button data-dep="at">Alarme și de verificat</button></p>${Y.length ? `<h3>Încuietori și porți</h3>${x.rows(Y)}` : ''}${C.length ? `<h3>Uși și ferestre</h3>${C.map(d => lin(x, d, x.stare(d), deschis(d) ? 'at' : !d.available || typeof d.caps.alarm_contact !== 'boolean' ? 'at' : 'bun')).join('')}` : ''}${G('Detectoare de apă', 'apa', 'Uscat', 'APĂ')}${G('Detectoare de fum', 'fum', 'Fără fum', 'FUM')}`
  },
  teh(x) { const D = vii(x, d => ['tehnic', 'presiune', 'avarie'].includes(d.kind)); return `${cap('Apă și centrală')}<p class="act">${x.cuApa ? '<button data-dep="ap">Instalația de apă</button> ' : ''}<button data-dep="ct">Camera tehnică</button></p>${D.length ? x.rows(D) : '<p class="m">Niciun echipament pus pe hartă.</p>'}` },
  cons: x => x.energieH(),
  en(x) { const D = vii(x, d => ['priza', 'tv', 'masina'].includes(d.kind)), on = d => d.available && d.caps.onoff === true, A = D.filter(on), B = D.filter(d => !on(d)); return `${cap('Aparate')}${A.length ? `<h3>Pornite</h3>${x.rows(A)}` : ''}${B.length ? `<h3>${A.length ? 'Celelalte' : 'Toate'}</h3>${x.rows(B)}` : ''}` }
};
export const panou = (k, x) => P[k]?.(x) || '';
