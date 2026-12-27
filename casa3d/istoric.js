// History of the configuration kept on this device: what every setting was before each change, so that anything can be brought back.
// An entry holds only what changed (a „patch” with the old values), never a full copy. Homey is not touched.
const PE_CHEI = new Set(['cfg', 'loc', 'ui', 'vederi', 'iconuri', 'pivoti']), INTREGI = new Set(['plan', 'ramane', 'extra']);
const TRECATOARE = new Set(['vedere', 'poz', 'cam']); // what is being looked at, not a setting
const MAX = 40, MARE = 1.2e6, UI_MS = 6e5;
export const urmarit = k => PE_CHEI.has(k) || INTREGI.has(k), baza = k => k.split('|')[0];
const J = s => { try { return JSON.parse(s) ?? null } catch { return null } }, S = JSON.stringify, are = (o, k) => !!o && Object.hasOwn(o, k);
let H = null, ult = 0, titlu = null, IO = null; // IO: { citeste, scrie, sterge } of the raw text
export const leaga = io => { IO = io; H = null; ult = 0; titlu = null }, lista = () => H ??= (x => Array.isArray(x) ? x.filter(e => e?.p && e.t) : [])(J(IO.citeste()));
export const eticheta = n => titlu = n; // the next change is one named step of its own
export function petic(k, a, b) { // a, b = text before and after; null = nothing worth keeping
  if (a === b) return null; const A = J(a), B = J(b); if (INTREGI.has(k)) return S(A) === S(B) ? null : A;
  const p = {}; for (const i of new Set([...Object.keys(A || {}), ...Object.keys(B || {})])) if (!(k === 'ui' && TRECATOARE.has(i)) && S(A?.[i]) !== S(B?.[i])) p[i] = A?.[i] ?? null; return Object.keys(p).length ? p : null
}
export function nota(k, a, b) {
  if (!urmarit(k)) return; const acum = Date.now(), v = petic(k, a, b); if (v === null && !(INTREGI.has(k) && a !== b && J(a) === null && J(b) !== null)) return;
  const L = lista(), u = L.at(-1), doarUi = u && !u.n && Object.keys(u.p).join() === 'ui', lipit = titlu === null && u && (acum - ult < 1500 || k === 'ui' && doarUi && acum - u.t < UI_MS); ult = acum;
  if (!lipit) L.push({ t: acum, ...(titlu ? { n: titlu } : {}), p: { [k]: v } }); else if (!are(u.p, k)) u.p[k] = v; else if (PE_CHEI.has(k)) { let nou = false; for (const i in v) if (!are(u.p[k], i)) { u.p[k][i] = v[i]; nou = true } if (!nou) return } else return;
  titlu = null; salveaza()
}
function salveaza() { const L = lista(); while (L.length > MAX) L.shift(); let s = S(L); while (s.length > MARE && L.length > 1) { L.shift(); s = S(L) } for (; ;) { if (IO.scrie(s) || L.length < 2) return; L.splice(0, Math.ceil(L.length / 2)); s = S(L) } }
export const goleste = () => { H = []; IO.sterge() };
const pune = (o, k, v) => { if (!PE_CHEI.has(k)) return void (o[k] = v); const x = { ...o[k] }; for (const i in v) v[i] === null ? delete x[i] : x[i] = v[i]; o[k] = x };
export function inainteDe(i, get) { const o = {}; lista().slice(i).reverse().forEach(e => { for (const k in e.p) { if (!are(o, k)) o[k] = get(k); pune(o, k, e.p[k]) } }); return o } // everything as it was before entry i, only the keys touched since
export function aleLui(id, get) { // the states one device had, newest first; each one different from the one after it
  const s = { cfg: get('cfg') || {}, loc: get('loc') || {} }, poza = () => ({ cfg: s.cfg[id] ?? null, loc: Object.fromEntries(Object.entries(s.loc).filter(([k]) => baza(k) === id).sort()) }), R = []; let prev = S(poza());
  for (const e of [...lista()].reverse()) { if (!(are(e.p.cfg, id) || Object.keys(e.p.loc || {}).some(k => baza(k) === id))) continue; for (const k of ['cfg', 'loc']) if (e.p[k]) pune(s, k, e.p[k]); const x = poza(), t = S(x); if (t !== prev && t !== S({ cfg: (get('cfg') || {})[id] ?? null, loc: Object.fromEntries(Object.entries(get('loc') || {}).filter(([k]) => baza(k) === id).sort()) })) R.push({ t: e.t, ...x }); prev = t } return R
}
export function faraSetari(ids, cfg, loc, cuLoc, pseudo = () => false) { // back to the recommended values. What was forbidden or must be confirmed on a device stays: it is a protection, not a look
  const c = { ...cfg }, l = { ...loc }, I = new Set(ids); for (const id of I) { const v = c[id]; if (v) { const r = {}; if (v.pol) r.pol = v.pol; if (v.nu?.length) r.nu = v.nu; Object.keys(r).length ? c[id] = r : delete c[id] } } if (cuLoc) for (const k in l) if (I.has(baza(k))) { if (k === baza(k) && l[k] && pseudo(k)) l[k] = [l[k][0]]; else delete l[k] } return { cfg: c, loc: l }
}
// names of what changed, for the lists
const CE = { nume: 'Numele', ic: 'Iconul', icA: 'Iconul când e pornit', mar: 'Mărimea', dim: 'Dimensiunile', lat: 'Lățimea', y: 'Înălțimea', cul: 'Culoarea', tip: 'Forma 3D', vezi: 'Când apare', parti: 'Ce arată fișa', px: 'Rolurile valorilor', arataNume: 'Numele lângă el', arataVal: 'Valoarea lângă el', cap: 'Valoarea scrisă pe hartă', but: 'Butonul', st: 'De unde vine starea', conf: 'Confirmarea', pol: 'Protecția comenzii', apas: 'Atingerea lui pe hartă', nu: 'Comenzile oprite', grup: 'Dispozitivele grupate', grupOn: 'Dispozitivele grupate', placa: 'Numărul mașinii', prez: 'Prezența mașinii', cuv: 'Cuvintele căutate', umbra: 'Umbra', unghi: 'Unghiul', raza: 'Raza', erF: 'Erorile', ultF: 'Ultima schimbare', alr: 'Alarmele pe hartă', alA: 'Efectul alarmei', alE: 'Efectul avertizărilor' };
export const UI = { tema: 'Tema', temaF: 'Fundalul temei', temaA: 'Culoarea de accent', temaZ: 'Tema de zi', temaN: 'Tema de noapte', fundal: 'Fundalul din spatele casei', start: 'Ecranul de pornire', apasare: 'Atingerea unui dispozitiv', ...Object.fromEntries('lum pri box rul but cri alt tot'.split(' ').map(k => ['ap_' + k, 'Atingerea unui dispozitiv'])), grafica: 'Calitatea imaginii', cal: 'Calitatea imaginii', exact: 'Lumina exactă', viu: 'Imaginea când miști casa', lumina: 'Lumina de afară', uma: 'Direcția soarelui', umh: 'Înălțimea soarelui', umi: 'Tăria umbrelor', umm: 'Cât de moi sunt umbrele', glow: 'Strălucirea neon', margine: 'Marginea pereților', stil: 'Stilul casei', mobila: 'Mobilierul', etichete: 'Etichetele', mici: 'Iconurile celor oprite', pi: 'Pereții interiori', pe: 'Pereții exteriori', pr: 'Prin câți pereți vezi', pm: 'Pereții din față', pj: 'Înălțimea de tăiere', stari: 'Stările pe camere', efecte: 'Efectele', but: 'Butoanele', forma: 'Colțurile butoanelor', icm: 'Mărimea iconurilor', ics: 'Stilul iconurilor', gest: 'Degetele pe hartă', piv: 'Punctul de rotire', ...Object.fromEntries([...'ABCDEFG'].map(k => ['al_' + k, 'Efectul alarmelor'])), al_er: 'Efectul alarmelor', al_mar: 'Mărimea alarmelor' };
const cateva = (L, n = 3) => L.length > n ? `${L.slice(0, n).join(', ')} și încă ${L.length - n}` : L.join(', '), unice = L => [...new Set(L)];
export function descrie(e, nume) { const p = e.p, R = []; if (p.cfg) R.push(`Setări: ${cateva(Object.keys(p.cfg).map(nume))}`); if (p.loc) R.push(`Locul pe hartă: ${cateva(unice(Object.keys(p.loc).map(k => nume(baza(k)))))}`); if (are(p, 'plan')) R.push('Planul casei'); if (p.ui) R.push(`Aplicația: ${cateva(unice(Object.keys(p.ui).map(k => UI[k] || (k.startsWith('er_') ? 'Erorile arătate' : /^v[rk]_/.test(k) ? 'Vremea de afară' : 'altele'))))}`); if (p.vederi || p.pivoti) R.push('Vederea casei'); if (p.iconuri) R.push('Imaginile tale pentru iconuri'); if (are(p, 'ramane') || are(p, 'extra')) R.push('Lista dispozitivelor de pe hartă'); return R }
const val = (k, v) => v == null || v === '' ? 'implicit' : typeof v === 'boolean' ? v ? 'da' : 'nu' : k === 'mar' ? v + '%' : k === 'y' ? Math.round(v * 100) + ' cm' : typeof v === 'number' || k === 'nume' || k === 'cul' || k === 'placa' ? String(v) : null;
export function deosebiri(a, b, camera) { // what changes on a device from a (now) to b
  const A = a.cfg || {}, B = b.cfg || {}, R = []; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { if (S(A[k]) === S(B[k])) continue; const x = val(k, A[k]), y = val(k, B[k]); R.push(`${CE[k] || 'Altă setare'}${x !== null && y !== null ? `: ${x}, revine la ${y}` : ''}`) }
  if (S(a.loc) !== S(b.loc)) { const f = l => { const v = Object.entries(l).find(([k]) => !k.includes('|'))?.[1]; return v === 0 ? 'scos de pe hartă' : v ? camera(v[0]) || 'nicio cameră' : 'camera din Homey' }, x = f(a.loc), y = f(b.loc); R.push(x === y ? 'Locul în cameră' : `Camera: ${x}, revine la ${y}`) } return unice(R)
}
