// One search over the whole Settings menu: pages, every choice and text inside them, devices, rooms, flows, variables. The pages are read as they are written
// on the screen, so a new setting is found without being listed anywhere. No commands from here: a result only opens the place where the thing is.
const simplu = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%.]+/g, ' ').trim(), curat = s => String(s ?? '').replace(/\s+/g, ' ').trim();
// „eticheta”, „etichete”, „etichetelor” are one word for whoever searches: the ending is dropped, but never below four letters
export const radacina = w => w.length < 5 ? w : w.replace(/^(.{4,}?)(ului|elor|ilor|ile|ele|ul|ii|[aeiu])$/, '$1');
// what stands in the settings window of every device; the window depends on the device, so these are names, not places
export const DISP = [['Nume', 'numele afișat, etichetă, denumire'], ['Camera', 'locul pe hartă, mutare'], ['Când apare iconul', 'ascuns, vizibil'], ['Iconul, imaginea sau emoji', 'poză'], ['Culoarea și mărimea', 'dimensiune'], ['Valoarea scrisă pe hartă', 'text, valoare lângă el'], ['Când îl ating pe hartă', 'atingere, apăsare'], ['Întreabă înainte de comandă?', 'confirmare, doar citire, parolă'], ['Butonul din fișă', 'nume buton, la apăsare'], ['Iconul apare aprins când', 'stare, pornit'], ['Este alarmă când', 'prag, alertă'], ['Eroare și ultima notificare', 'mesaj'], ['Date vechi după', 'ore, expirat'], ['Dispozitivele grupate cu el', 'grup, adaugă un dispozitiv']];
const ELEM = 'label, h3, h4, summary, button, p, b';
const alUi = e => { // the words of one element, without the words of what stands in it
  if (e.tagName === 'LABEL') { const c = e.cloneNode(true); for (const x of c.querySelectorAll('select, input, output, small')) x.remove(); const s = e.control?.tagName === 'SELECT' ? [...e.control.options].map(o => o.text).join(', ') : ''; return [curat(c.textContent).replace(/:$/, ''), s + ' ' + [...e.querySelectorAll('small')].map(x => x.textContent).join(' ')] }
  return [curat(e.textContent), '']
};
export function pagina(rad, k, titlu) { // -> [{ k, titlu, t, plus, fel }]
  const V = new Set(), out = []; for (const e of rad.querySelectorAll(ELEM)) {
    if (e.closest('nav') || e.classList.contains('x') || e.classList.contains('bk') || e.tagName === 'B' && e.closest('label, button, p') || e.tagName !== 'LABEL' && e.closest('label')) continue;
    const [t, plus] = alUi(e); if (!/[\p{L}]{2}/u.test(t) || V.has(t)) continue; V.add(t); out.push({ k, titlu, t, plus: curat(plus), opt: e.control?.tagName === 'SELECT' ? [...e.control.options].map(o => o.text) : undefined, fel: e.tagName === 'P' ? 'text' : e.tagName === 'BUTTON' ? 'buton' : 'setare' })
  } return out
}
export const gaseste = (rad, t) => [...rad.querySelectorAll(ELEM)].find(e => !e.closest('nav') && alUi(e)[0] === t) || null;
export function cauta(q, { meniu, texte, disp, rest }) { // the words may stand in any order; at least one must be in the thing itself, the others may be in the name of its page
  const W = simplu(q).split(' ').filter(Boolean).map(radacina); if (W.join('').length < 2) return null;
  const are = (s, w) => s.includes(w), bun = (own, tot) => W.every(w => are(tot, w)) && W.some(w => are(own, w)), scor = t => { const s = simplu(t), i = s.indexOf(W[0]); return i === 0 ? 0 : i < 0 ? 3 : s[i - 1] === ' ' ? 1 : 2 }, ord = L => L.map((x, i) => [scor(x.t), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  const f = L => ord(L.filter(x => { const own = simplu(`${x.t} ${x.plus || ''}`); return bun(own, own + ' ' + simplu(x.titlu)) }));
  const T = f(texte); return { meniu: f(meniu), setari: T.filter(x => x.fel !== 'text'), texte: T.filter(x => x.fel === 'text'), disp: f(disp), inDisp: f(DISP.map(([t, plus]) => ({ t, plus }))), rest: f(rest) }
}
let R = []; export const ales = i => R[i];
const scurt = (t, q) => { if (t.length <= 110) return t; const w = radacina(simplu(q).split(' ')[0]), i = Math.max(0, t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().indexOf(w)), a = i < 60 ? 0 : t.lastIndexOf(' ', i - 30) + 1; return (a ? '…' : '') + t.slice(a, a + 110).replace(/\s\S*$/, '') + '…' };
const alegerea = (x, q) => { if (!x.opt) return ''; const W = simplu(q).split(' ').map(radacina).filter(w => w && !simplu(x.t).includes(w)), o = W.length && x.opt.find(o => W.some(w => simplu(o).includes(w))); return o ? `, alegerea „${o}”` : '' };
export function scrie(G, q, esc) { // the list of results; every line knows its place in R
  R = []; if (!G) return ''; const l = (x, sub) => { R.push(x); return `<button data-cse="${R.length}"><b>${esc(scurt(x.t, q))}</b><span>${esc(sub)}</span></button>` };
  const g = (t, L, max, sub) => L.length ? `<h3>${t}</h3>${L.slice(0, max).map(x => l(x, sub(x))).join('')}${L.length > max ? `<p class="m">Încă ${L.length - max}. Scrie mai mult ca să le restrângi.</p>` : ''}` : '';
  const out = g('Pagini', G.meniu, 12, x => x.plus) + g('Setări', G.setari, 20, x => `în „${x.titlu}”${alegerea(x, q)}`) + g('Dispozitive', G.disp, 20, x => x.sub) + (G.inDisp.length ? `<h3>La fiecare dispozitiv</h3><p class="m">${G.inDisp.map(x => `„${esc(x.t)}”`).join(', ')}: în pagina dispozitivului, la „Setările lui”.</p>` : '') + g('Camere, flow-uri și variabile', G.rest, 15, x => x.sub) + g('Explicații', G.texte, 10, x => `în „${x.titlu}”`);
  return out || '<p class="m">Nimic găsit. Încearcă un singur cuvânt.</p>'
}
