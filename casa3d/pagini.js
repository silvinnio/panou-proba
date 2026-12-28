// Which page is open and what was open before it. Every opened page is one step in the browser's own history, so the Back button of the phone
// closes one page, not the application. The page that opens the others is never lost: closing a page shows the one it was opened from, at the same place.
// A page = { t: kind, ... }; t = '' is the house itself. `a` says what is open now and can show a page again.
const cheie = p => JSON.stringify([p.t, p.sec, p.f, p.id, p.foaie, p.ales, p.sel]);
export class Pagini {
  constructor(a) { this.a = a; this.S = [{ t: '' }]; this.h = 0; this.lucru = 0; try { history.replaceState({ ...history.state, c3d: 0 }, '') } catch { } addEventListener('popstate', e => this.#pop(e)) }
  get sus() { return this.S.at(-1) } get parinte() { return this.S.length > 2 ? this.S.at(-2) : null }
  memoreaza() { if (!this.lucru && cheie(this.a.acum()) === cheie(this.sus)) this.sus.y = this.a.loc(this.sus) }
  cere() { if (this.ce) return; this.ce = setTimeout(() => { this.ce = 0; this.pas() }) }
  sesiune(L = this.S) { return L.some(p => this.a.sesiune(p)) }
  async tine(f) { this.lucru++; try { return await f() } finally { this.lucru--; this.cere() } }
  // something was opened or closed: put it in its place
  pas() {
    if (this.lucru) return; const { S, a } = this, c = a.acum(), top = this.sus;
    if (cheie(c) === cheie(top)) Object.assign(top, c); else {
      const i = S.findIndex(p => cheie(p) === cheie(c)); if (S.length > 2 && (top.t !== 'fo' ? i < S.length - 2 && i >= 0 : !c.t && S.at(-2).t !== 'fo')) return this.#inapoiLa(); // a window that closed itself: what stood under it is not always the page it was opened from
      const j = a.dinHarta() && c.t === 'fo' ? S.findIndex(p => p.t === 'fo' && p.foaie === c.foaie) : -1, nou = !c.t ? [S[0]] : i > 0 ? S.slice(0, i + 1) : [...(j > 0 ? S.slice(0, j) : S), c];
      if (this.sesiune() && !this.sesiune(nou) && a.nesalvat()) return void this.tine(async () => { await a.arata(top); const r = await a.intreaba('setari'); if (r === 's') a.salveaza(); else if (r === 'r') await a.renunta(); else return; this.S = nou; await a.arata(c) });
      this.S = nou
    }
    a.decor(); this.#sincron()
  }
  async #inapoiLa() { this.S.pop(); await this.tine(() => this.a.arata(this.sus)); }
  // one step back: from the X, the Back button of the page, the phone, or Escape. false = nothing was open
  async inapoi(sigur) {
    if (this.lucru) return true; const { a } = this; if (a.modal()) { a.inchideModal(); this.cere(); return true } if (cheie(a.acum()) !== cheie(this.sus)) this.pas(); if (this.S.length < 2 || this.lucru) return this.S.length > 1; const top = this.sus;
    if (top.t === 'edt') { a.inchideEditorul(); this.cere(); return true }
    await this.tine(async () => {
      if (top.t === 'ad' && !sigur && a.adSchimbat()) { const r = await a.intreaba('ad'); if (r === 's') { if (!a.adSalveaza()) return } else if (r !== 'r') return }
      else if (this.sesiune() && !this.sesiune(this.S.slice(0, -1)) && a.nesalvat()) { const r = await a.intreaba('setari'); if (r === 's') a.salveaza(); else if (r === 'r') await a.renunta(); else return }
      this.S.pop(); await a.arata(this.sus)
    }); return true
  }
  // the X of Settings and of the pages opened from there: everything closes at once, the house stays. „Înapoi” is the one that goes back one page
  async inchide() {
    if (this.lucru || !this.S.some(p => p.t === 'se')) return this.inapoi(); const { a } = this; if (a.modal()) { a.inchideModal(); this.cere(); return true } if (cheie(a.acum()) !== cheie(this.sus)) this.pas(); if (this.S.length < 2 || this.lucru) return this.S.length > 1;
    await this.tine(async () => {
      if (this.sus.t === 'ad' && a.adSchimbat()) { const r = await a.intreaba('ad'); if (r === 's') { if (!a.adSalveaza()) return } else if (r !== 'r') return }
      if (this.sesiune() && a.nesalvat()) { const r = await a.intreaba('setari'); if (r === 's') a.salveaza(); else if (r === 'r') await a.renunta(); else return }
      this.S = [this.S[0]]; await a.arata(this.S[0])
    }); return true
  }
  // ---- the browser's history follows the pages
  #sincron() { if (this.pe) return; const d = this.S.length - 1 + (this.a.modal() ? 1 : 0); try { if (this.h < d) while (this.h < d) history.pushState({ c3d: ++this.h }, ''); else if (this.h > d) { this.pe = setTimeout(() => { this.pe = 0; this.h = history.state?.c3d ?? 0 }, 600); history.go(d - this.h) } } catch { this.h = d } }
  #pop(e) {
    this.h = e.state?.c3d ?? 0; if (this.pe) { clearTimeout(this.pe); this.pe = 0; return this.cere() } const d = this.S.length - 1 + (this.a.modal() ? 1 : 0); if (this.h >= d) return this.cere();
    if (this.lucru && this.a.modal()) this.a.inchideModal(); else this.inapoi().then(() => this.cere())
  }
}
// Save, give up or stay. Answers 's', 'r' or null
let gataI = null; export const inchideIntrebarea = () => { const f = gataI; gataI = null; document.getElementById('in3').hidden = true; f?.(null) }, intrebareDeschisa = () => !!gataI;
export function trei(t, m, B = [['s', 'Salvez'], ['r', 'Renunț la modificări'], ['', 'Rămân']]) {
  inchideIntrebarea(); const h = document.getElementById('in3'); h.hidden = false; h.innerHTML = `<h2></h2><p></p><p>${B.map(([k, n]) => `<button data-i3="${k}"${k === 's' ? ' class="pri"' : ''}>${n}</button>`).join(' ')}</p>`; h.children[0].textContent = t; h.children[1].textContent = m; h.querySelector('button').focus();
  return new Promise(ok => { gataI = ok; h.onclick = e => { const b = e.target.closest('[data-i3]'); if (!b) return; e.stopPropagation(); gataI = null; h.hidden = true; ok(b.dataset.i3 || null) } })
}
