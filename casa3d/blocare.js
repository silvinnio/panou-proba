// „Mod blocat”: on this device the app only shows and controls what was set up for it; nothing can be changed by mistake.
// Not a security barrier: it guards against accidents. The PIN is kept only as a salted hash; unlocking lasts until the page is loaded again.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), oct = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const amprenta = async (pin, s) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: oct(s), iterations: 150000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']), 256));
export const pinBun = p => /^\d{4,8}$/.test(p), bun = b => !!b && /^[0-9a-f]{32}$/.test(b.s) && /^[0-9a-f]{64}$/.test(b.h);
export async function sigiliu(pin) { const s = hex(crypto.getRandomValues(new Uint8Array(16))); return { s, h: await amprenta(pin, s) } }
export const potrivit = async (b, pin) => pinBun(pin) && await amprenta(pin, b.s) === b.h;
// What still works while locked. Anything not listed here does nothing, so a new button is locked until somebody thinks about it.
const ID = new Set(['al', 'ba', 'bw', 'bm', 'bl', 'bs', 'bp', 'bv', 'bdr', 'vnb', 'bkd', 'li']), DATE = ['c', 'pp', 'st', 'ste', 'dsf', 'kl', 'dep', 'pl', 'go', 'e', 's', 'x', 'cl', 'cs', 'ax', 'ms', 'exp', 'fl', 'crd', 'crn', 'vz', 'kstr', 'kv', 'kx', 'kre', 'mm', 'mp', 'mx', 'mz'];
const voie = b => ID.has(b.id) || b.classList.contains('drp') || DATE.some(k => k in b.dataset) || !!b.dataset.kam, camp = t => 'sl' in t.dataset || 'mz' in t.dataset || ['bkp', 'ci', 'cc', 'q', 'mq', 'mc', 'pf'].includes(t.id);
export function pazeste(blocat, spune) {
  const stop = e => { e.stopImmediatePropagation(); e.preventDefault() };
  addEventListener('click', e => { const b = blocat() && e.target.closest?.('button'); if (b && !voie(b)) { stop(e); spune() } }, true);
  for (const n of ['change', 'input']) addEventListener(n, e => { if (blocat() && !camp(e.target)) stop(e) }, true);
  addEventListener('pointerdown', e => { if (blocat() && e.target.closest?.('#fo h2, #ad h2')) e.stopImmediatePropagation() }, true)
}
// Settings: the whole page while locked, or one section of it while not
const pin = (id, l) => `<label for="${id}">${l}</label><input id="${id}" type="password" inputmode="numeric" autocomplete="off" maxlength="8">`;
export const pagina = (con, eroare = '') => `<h3>Aplicația e blocată pe acest aparat</h3><p class="m">Vezi casa și comanzi tot ce a fost pregătit aici. Modificările sunt oprite.</p>${eroare ? `<p class="err" role="alert">${eroare}</p>` : ''}${pin('bkp', 'PIN')}<p><button id="bkd" class="pri">Deblochează</button></p><h3>Configurație nouă</h3><p class="m">Ai primit un fișier nou de la cine se ocupă de aplicație? Îl încarci aici și înlocuiește tot ce e pe hartă. Conectarea la Homey rămâne.</p><input id="pf" class="fis" type="file" accept=".json,application/json"><label class="fb" for="pf">Alege fișierul .json</label>${con ? `<details><summary>Conectarea cu Homey</summary>${con}</details>` : ''}`;
export const sectiune = are => `<h3>Mod blocat</h3>${are ? `<p class="m">Deblocată până reîncarci pagina.</p><p><button id="bkb" class="pri">Blochează din nou</button> <button id="bkx">Scoate blocarea de tot</button></p><p><button id="bkf">Salvează configurația blocată, pentru alt telefon</button></p>` : `<p class="m">Pentru telefonul cuiva care doar folosește casa: harta, comenzile, camerele și mesajele merg, iar editorul, setările și mutatul nu. Se deblochează cu PIN-ul tău. Oprește greșelile, nu un om hotărât: cine șterge datele browserului scapă de blocare, dar și de toată configurația.</p>${pin('bkn', 'PIN nou, 4 până la 8 cifre')}<p><button id="bkf" class="pri">Salvează configurația blocată, pentru alt telefon</button> <button id="bkb">Blochează acest aparat</button></p>`}`;
