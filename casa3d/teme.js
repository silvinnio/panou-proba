// Colour themes for the whole app: windows, buttons, editor, and the background and labels of the 3D house.
// The colours of alarms and errors are the same in every theme, on purpose.
const h2 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hx = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k) => { const A = h2(a), B = h2(b); return hx(A.map((v, i) => v + (B[i] - v) * k)) };
const lum = c => h2(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };
const spre = (c, fund, min) => { const t = lum(fund) > .3 ? '#000000' : '#ffffff'; let r = c; for (let k = .06; contrast(r, fund) < min && k <= 1.01; k += .06) r = mix(c, t, Math.min(1, k)); return r }; // moves a colour away from its background until it can be read
export function deriva(bg, ac) { // the whole palette from a background and an accent
  const luminos = lum(bg) > .3, ink = mix(luminos ? '#000000' : '#ffffff', bg, luminos ? .12 : .06), pan = luminos ? mix(bg, '#ffffff', .65) : mix(bg, '#ffffff', .075), at = spre(ac, pan, 3);
  return { b: luminos ? 'deschis' : 'inchis', bg, pan, ink, mut: spre(mix(ink, bg, .34), pan, 4.6), ln: mix(ink, bg, luminos ? .74 : .76), pr: at, pi: contrast(at, '#15121a') >= contrast(at, '#ffffff') ? '#15121a' : '#ffffff', at }
}
const T = (n, bg, ac, o) => [n, { ...deriva(bg, ac), ...o }];
export const TEME = {
  inchis: ['Prună', { b: 'inchis', bg: '#1b181d', pan: '#29252c', ink: '#f3eee8', mut: '#b5abb0', ln: '#453e48', pr: '#ffe2b0', pi: '#1b181d', at: '#ffb35c' }],
  grafit: T('Grafit', '#16181b', '#7fd1c7'), noapte: T('Albastru de noapte', '#0f1726', '#7fb2ff'), padure: T('Pădure', '#121d17', '#8fd694'), cupru: T('Cupru', '#211712', '#f0925a'), vin: T('Vin roșu', '#240f18', '#ff9ab0'), neon: T('Neon', '#0d0a1a', '#39f5d0'), negru: T('Negru complet', '#000000', '#ffd28a'),
  deschis: ['Fildeș', { b: 'deschis', bg: '#f6f2ed', pan: '#ffffff', ink: '#2a252c', mut: '#6b626a', ln: '#cfc6bf', pr: '#ffe2b0', pi: '#1b181d', at: '#b86a12', fond: '#e9e4de' }],
  alb: T('Alb curat', '#ffffff', '#1f6feb', { pan: '#f3f5f8' }), nisip: T('Nisip', '#efe5d3', '#a8561e'), menta: T('Mentă', '#e6f1ec', '#0f7a5f'), cer: T('Cer senin', '#e5eef7', '#1d5fa8'),
  contrast: T('Contrast mare', '#000000', '#ffe100', { ink: '#ffffff', mut: '#e6e6e6', ln: '#ffffff', pan: '#0a0a0a' })
};
const bunaCul = c => /^#[0-9a-f]{6}$/i.test(c || ''), propriu = ui => deriva(bunaCul(ui.temaF) ? ui.temaF : '#1c2430', bunaCul(ui.temaA) ? ui.temaA : '#ffb35c');
const cheia = (ui, luminos) => ui.tema === 'telefon' ? (luminos ? ui.temaZ in TEME ? ui.temaZ : 'deschis' : ui.temaN in TEME ? ui.temaN : 'inchis') : ui.tema;
export const paleta = (ui, luminos) => { const k = cheia(ui, luminos); return k === 'propriu' ? propriu(ui) : (TEME[k] || TEME.inchis)[1] };
// Writes the palette on the page and returns what the 3D house needs.
export function aplica(ui, luminos, r = document.documentElement) {
  const p = paleta(ui, luminos); r.dataset.tema = p.b; for (const k of ['bg', 'pan', 'ink', 'mut', 'ln', 'pr', 'pi', 'at']) r.style.setProperty('--' + k, p[k]); r.style.setProperty('--ra', { drept: '4px', pastila: '22px' }[ui.forma] || '12px');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.bg); return { b: p.b, fond: p.fond || p.bg, text: [p.ink, p.bg], cer: ui.fundal === 'tema' ? [mix(p.fond || p.bg, '#000000', p.b === 'deschis' ? .1 : .35), p.fond || p.bg, mix(p.fond || p.bg, p.at, .16)] : null }
}
const mostra = (p, n, k, on) => `<button class="tm" data-tm="${k}" aria-pressed="${on}" style="background:${p.bg};color:${p.ink};border-color:${on ? p.at : p.ln}"><i style="background:${p.pan};border-color:${p.ln}"><u style="background:${p.at}"></u></i>${n}</button>`;
export function sectiune(ui, real) { // the block in Settings
  const L = (id, l, b, v) => `<label for="${id}">${l}</label><select id="${id}">${Object.entries(TEME).filter(([, [, p]]) => p.b === b).map(([k, [n]]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')}</select>`, C = (id, l, v) => `<div class="cul"><input type="color" id="${id}" value="${v}"><label for="${id}">${l}</label></div>`;
  return `<h3>Temă</h3><div class="tms">${Object.entries(TEME).map(([k, [n, p]]) => mostra(p, n, k, ui.tema === k)).join('')}${mostra(propriu(ui), 'Culorile mele', 'propriu', ui.tema === 'propriu')}<button class="tm" data-tm="telefon" aria-pressed="${ui.tema === 'telefon'}">Ca telefonul (zi și noapte)</button></div>${ui.tema === 'propriu' ? C('t_f', 'Fundalul', bunaCul(ui.temaF) ? ui.temaF : '#1c2430') + C('t_a', 'Culoarea de accent', bunaCul(ui.temaA) ? ui.temaA : '#ffb35c') + '<p class="m">Textul și chenarele se aleg singure, ca să se citească pe orice fundal.</p>' : ''}${ui.tema === 'telefon' ? L('u_temaZ', 'Când telefonul e pe luminos', 'deschis', ui.temaZ || 'deschis') + L('u_temaN', 'Când telefonul e pe întunecat', 'inchis', ui.temaN || 'inchis') : ''}${real ? `<label for="u_fundal">Fundalul din spatele casei</label><select id="u_fundal"><option value="cer">Cerul, după oră</option><option value="tema"${ui.fundal === 'tema' ? ' selected' : ''}>Culorile temei</option></select>` : ''}<p class="m">Tema se aplică peste tot: hartă, ferestre, butoane, editor. Alarmele și erorile rămân roșii în orice temă.</p>`
}
