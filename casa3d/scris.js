// The writing of the whole app: which font, how large on the screen, how large on the map. The fonts are files of the app (folder
// fonturi, licence OFL); one is read only when somebody chooses it, then it stays on the device and works without internet.
const BAZA = 'system-ui,sans-serif';
export const FONTURI = { '': ['Al aparatului', 'Fontul telefonului, al tabletei sau al calculatorului.'], inter: ['Inter', 'Drept și curat, făcut pentru ecrane.'], atkinson: ['Atkinson Hyperlegible', 'Literele care seamănă între ele sunt ușor de deosebit. Bun de la distanță.'], nunito: ['Nunito', 'Rotunjit, mai cald.'], condensat: ['Roboto Condensed', 'Îngust: încape mai mult text pe rând.'], lora: ['Lora', 'Cu serife, ca într-o carte.'] };
const L = 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215', X = 'U+100-130,U+132-151,U+154-2BA,U+300-304,U+308-309,U+1E00-1EFF';
const familie = k => k && FONTURI[k] ? `"c3d ${k}",${BAZA}` : BAZA, m = (v, a, b) => Math.max(a, Math.min(b, +v || 100));
let pus = '';
function fete() { if (document.getElementById('fnt')) return; const s = document.createElement('style'); s.id = 'fnt'; s.textContent = Object.keys(FONTURI).filter(Boolean).map(k => [['', L], ['-ext', X]].map(([e, u]) => `@font-face{font-family:"c3d ${k}";font-weight:400 700;font-display:swap;src:url(fonturi/${k}${e}.woff2) format("woff2");unicode-range:${u}}`).join('')).join(''); document.head.append(s) }
export function aplica(ui, casa) {
  const f = familie(ui.fnt), r = document.documentElement.style; if (ui.fnt) fete(); const e = m(ui.fnm, 80, 150) / 100; r.setProperty('--ff', f); r.setProperty('--fs', e); if (!casa) return; const h = m(ui.fnh, 60, 250) / 100, k = f + h; if (casa.scrisK === k) return; casa.scrisK = k; pus = k; const gata = () => { if (!casa.mort && casa.scrisK === k) casa.setScris(f, h) }; if (!ui.fnt) return gata();
  Promise.all([document.fonts.load(`600 40px ${f}`, 'Aa21,5°C'), document.fonts.load(`600 40px ${f}`, 'ășțâî')]).then(gata, gata) // the words of the map are pictures: they are drawn when the font is here
}
export const spune = ui => `${FONTURI[ui.fnt || '']?.[0] || 'Al aparatului'}, ${m(ui.fnm, 80, 150)}%`;
export function sectiune(ui, capH, gl) {
  fete(); return `${capH('Scrisul', 'fnt fnm fnh')}${gl('u_fnm', 'Mărimea scrisului în ferestre și pe butoane', ui.fnm, '%', 80, 150, 5, 100, ' data-lum="%"')}${gl('u_fnh', 'Mărimea scrisului de pe hartă', ui.fnh, '%', 60, 250, 10, 100, ' data-lum="%"')}<h3>Fontul</h3>${Object.entries(FONTURI).map(([k, [n, t]]) => `<label class="ck fnr"><input type="radio" name="fntr" data-fnt="${k}"${(ui.fnt || '') === k ? ' checked' : ''}> <span style='font-family:${familie(k)}'><b>${n}</b><br><small class="m">${t}</small><br>Ușa din față este închisă. 21,5 °C</span></label>`).join('')}<p class="m">Vezi schimbarea pe loc. Alegerea este a acestui aparat: pe tabletă poți avea alt scris decât pe telefon.</p>`
}
