// Search in every long choice: a picker over long selects, and a filter box over long lists of ticks. Self-contained, used by the app and the editor.
const PRAG = 8, simplu = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), BIFE = ['data-ak', 'data-q', 'data-fn', 'data-c', 'data-ex', 'data-ck', 'data-cs', 'data-cf2'], Q = {};
const potrivit = (text, q) => simplu(q).split(/\s+/).every(w => simplu(text).includes(w));
const css = document.createElement('style');
css.textContent = '#cauta{position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:flex-start;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px 12px}#cauta>div{background:var(--pan,#29252c);color:var(--ink,inherit);border:1px solid #8886;border-radius:16px;width:min(460px,100%);max-height:min(78vh,640px);display:flex;flex-direction:column;overflow:hidden}#cauta header{position:static;inset:auto;width:auto;pointer-events:auto;background:none;display:flex;gap:8px;padding:10px}#cauta input{flex:1;min-width:0;font:inherit;padding:10px 12px;border-radius:10px}#cauta ul{list-style:none;margin:0;padding:0 10px 10px;overflow:auto}#cauta li>button{width:100%;text-align:left;margin:2px 0}#cauta li canvas{position:static;inset:auto;display:block;width:100%;height:auto;aspect-ratio:22/15;touch-action:auto;border-radius:8px;margin-bottom:6px}#cauta ul.mz{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;align-content:start}#cauta ul.mz li.g{grid-column:1/-1}#cauta ul.mz li>button{margin:0;height:100%;padding:6px 6px 8px;line-height:1.25;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start}#cauta li>button[aria-selected=true]{outline:2px solid var(--at,#ffc56b)}#cauta li.g{opacity:.7;padding:8px 2px 2px;font-size:.9em}.caut{display:block;width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border-radius:10px;margin:6px 0}';
document.head.append(css);

let cutie = null;
const inchide = () => { cutie?.remove(); cutie = null };
function deschide(s) {
  inchide();
  const cheie = s.id ? '#' + CSS.escape(s.id) : 'select' + [...s.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  const titlu = s.getAttribute('aria-label') || s.labels?.[0]?.childNodes[0]?.textContent || document.querySelector(`label[for="${CSS.escape(s.id)}"]`)?.textContent || 'Alege';
  cutie = document.createElement('div'); cutie.id = 'cauta'; cutie.setAttribute('role', 'dialog'); cutie.setAttribute('aria-label', titlu);
  cutie.innerHTML = '<div><header><input type="search" autocomplete="off" placeholder="Caută…" aria-label="Caută în listă"><button type="button" aria-label="Închide">✕</button></header><ul></ul></div>';
  const mz = s.dataset.mo, i = cutie.querySelector('input'), u = cutie.querySelector('ul'); u.classList.toggle('mz', !!mz); if (mz) cutie.firstElementChild.style.width = 'min(640px,100%)'; // effects are shown moving, not only named
  const O = [...s.options].map(o => ({ v: o.value, t: o.text, g: o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '', d: o.disabled, a: o.selected }));
  const scrie = () => {
    let g = ''; u.textContent = '';
    for (const o of O) if (potrivit(o.t + ' ' + o.g, i.value)) {
      if (o.g !== g) { g = o.g; if (g) u.append(Object.assign(document.createElement('li'), { className: 'g', textContent: g })) }
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = o.t; if (mz && o.v !== '') b.prepend(Object.assign(document.createElement('canvas'), { width: 264, height: 180, className: 'mo' })), b.firstChild.dataset.mo = `${mz}:${o.v}`, b.firstChild.setAttribute('aria-hidden', 'true'); b.disabled = o.d; b.setAttribute('aria-selected', o.a);
      b.onclick = () => { const t = document.querySelector(cheie) || s; inchide(); t.value = o.v; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })) };
      li.append(b); u.append(li);
    }
    if (!u.children.length) u.append(Object.assign(document.createElement('li'), { className: 'g', textContent: 'Nimic găsit.' }));
  };
  i.oninput = e => { e.stopPropagation(); scrie() };
  for (const n of ['click', 'pointerdown', 'mousedown', 'change', 'input']) cutie.addEventListener(n, e => { e.stopPropagation(); if (n === 'click' && (e.target === cutie || e.target.closest('header button'))) inchide() });
  cutie.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') inchide(); if (e.key === 'Enter' && e.target === i) u.querySelector('button:not(:disabled)')?.click() });
  document.body.append(cutie); scrie();
  u.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'center' });
  if (matchMedia('(pointer:fine)').matches) i.focus(); // on a phone the keyboard opens only when the box is touched
}
const lunga = e => { const s = e.target.closest?.('select'); return s && !s.disabled && !s.multiple && (s.options.length >= PRAG || s.dataset.mo) ? s : null };
for (const n of ['mousedown', 'click']) document.addEventListener(n, e => { const s = lunga(e); if (!s) return; e.preventDefault(); e.stopPropagation(); if (n === 'click') deschide(s) }, true);
document.addEventListener('keydown', e => { const s = lunga(e); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); deschide(s) } }, true);

const alor = (p, a) => p.querySelectorAll(`:scope > label:has(> input[type=checkbox][${a}])`); // only the ticks of this list, not the other fields of the window
const filtreaza = (cutieBife, a, q) => { for (const l of alor(cutieBife, a)) l.style.display = potrivit(l.textContent, q) ? '' : 'none' };
function bife() {
  for (const a of BIFE) {
    const prim = document.querySelector(`label > input[type=checkbox][${a}]`); if (!prim) continue;
    for (const p of new Set([...document.querySelectorAll(`label > input[type=checkbox][${a}]`)].map(x => x.parentElement.parentElement))) {
      if (p.querySelector(':scope > .caut') || alor(p, a).length < PRAG) continue;
      const i = document.createElement('input'); i.type = 'search'; i.className = 'caut'; i.placeholder = 'Caută în listă…'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Caută în listă'); i.value = Q[a + (p.dataset.lista || '')] || '';
      i.oninput = e => { e.stopPropagation(); Q[a + (p.dataset.lista || '')] = i.value; filtreaza(p, a, i.value) }; i.onchange = e => e.stopPropagation();
      p.insertBefore(i, alor(p, a)[0]); if (i.value) filtreaza(p, a, i.value); if (Q.activ === a + (p.dataset.lista || '')) i.focus();
      i.onfocus = () => { Q.activ = a + (p.dataset.lista || '') }; i.onblur = () => setTimeout(() => { if (i.isConnected && document.activeElement !== i) Q.activ = '' });
    }
  }
}
new MutationObserver(bife).observe(document.body, { childList: true, subtree: true });
export { potrivit, simplu };
