// Taschenrechner-Casino fürs iPhone – Hauptteil (Rechner, Hebel, Walzen, Shows, Themes, Erfolge, Glücksrad, Shop, Statistik)
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const easeOutBack = u => { const c1 = 1.70158, c3 = c1 + 1, x = u - 1; return 1 + c3 * x * x * x + c1 * x * x; };
const N = v => Math.round(v).toLocaleString('de-DE');
const rand = () => Math.random();

// ---------- Bild-für-Bild-Animationen ----------
const anim = (() => {
  let list = [], running = false;
  function frame() {
    const now = performance.now() / 1000;
    for (const t of list.slice()) {
      if (t.dead) continue;
      const u = Math.min(1, Math.max(0, (now - t.start) / t.dur));
      try { t.step && t.step(u); } catch (e) { console.error(e); }
      if (u >= 1 && !t.dead) { t.dead = true; list = list.filter(x => x !== t); try { t.done && t.done(); } catch (e) { console.error(e); } }
    }
    if (list.length) requestAnimationFrame(frame); else running = false;
  }
  return {
    add(dur, step, done, tag) { list.push({ start: performance.now() / 1000, dur: Math.max(0.001, dur), step, done, tag: ' ' + (tag || '') + ' ' }); if (!running) { running = true; requestAnimationFrame(frame); } },
    cancel(tag) { for (const t of list) if (t.tag.includes(' ' + tag + ' ')) t.dead = true; list = list.filter(t => !t.dead); },
  };
})();

// ---------- Spielstand ----------
const KEY = 'taschenrechner-casino-v1';
const S = Object.assign({ mem: 0, sound: true, theme: 'klassik', coins: 0, wheelDay: '', bonus: 0, knob: 'standard', first: '', max: null,
  owned: [], stats: {}, ach: [], hist: [], pending: null }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
const stat = k => S.stats[k] || 0;
const inc = k => { S.stats[k] = stat(k) + 1; };
const addStat = (k, n) => { if (n) S.stats[k] = stat(k) + n; };
const setStat = (k, v) => { if (stat(k) < v) S.stats[k] = v; };
const give = n => { S.coins = Math.min(999999999, S.coins + n); };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
if (!S.first) S.first = today();

// ---------- Themes ----------
const G = {
  GOLD: 'linear-gradient(180deg,#FFF6C4,#E9C55B 25%,#B8861B 50%,#F6DC8A 75%,#8C6412)',
  GOLD_H: 'linear-gradient(90deg,#7A5A10,#E9C55B 25%,#FFF6C4 50%,#C8961E 75%,#6E500E)',
  CHROME: 'linear-gradient(180deg,#FFFFFF,#C9CED6 25%,#8A9099 50%,#E6E9EE 75%,#6E747D)',
  CHROME_H: 'linear-gradient(90deg,#5E6169,#F2F2F4 33%,#A3A6AE 66%,#484B52)',
  PLATIN: 'linear-gradient(180deg,#FFFFFF,#DCE3EE 25%,#A9B4C6 50%,#EEF2F8 75%,#8592A8)',
  WOOD: 'linear-gradient(135deg,#8A5428,#B97A3E 25%,#6A3A17 50%,#A86B35 75%,#4E2A10)',
};
const C = SkinArt.col;
const lv = (...c) => `linear-gradient(180deg,${c.map(C).join(',')})`;
const lh = (...c) => `linear-gradient(90deg,${c.map(C).join(',')})`;
const rg = (a, b, c) => `radial-gradient(ellipse 85% 85% at 50% 35%,${a},${b} 50%,${c})`;
const sun = (top, bottom, ray, count) => `repeating-conic-gradient(from 90deg at 50% -60px,${C(ray)} 0 ${(90 / count).toFixed(3)}deg,transparent 0 ${(180 / count).toFixed(3)}deg),linear-gradient(${top},${bottom})`;
const svgUri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const suitsTile = (col, size) => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g fill="${C(col)}" font-size="${size * 0.2}" font-family="Arial">${[['♠', .12, .08], ['♥', .62, .14], ['♦', .14, .58], ['♣', .6, .6]].map(q => `<text x="${q[1] * size}" y="${(q[2] + .2) * size}">${q[0]}</text>`).join('')}</g></svg>`);
const latticeTile = (col, size, dots) => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><path d="M${size / 2},0 L${size},${size / 2} L${size / 2},${size} L0,${size / 2} Z" fill="none" stroke="${C(col)}"/>${dots ? `<circle cx="${size / 2}" cy="${size / 2}" r="2.4" fill="${C(col)}"/>` : ''}</svg>`);
const gridTile = (col, size) => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><path d="M0,.5 H${size} M.5,0 V${size}" stroke="${C(col)}"/></svg>`);

const THEMES = [
  { id: 'klassik', name: 'Klassik', ui: '#C2C4CC', uiSoft: '#8E919B', body: '#1F2024', accent: '#FF7A3D', bg: '#1F2024',
    keyBg: '#33353D', keyFg: '#F6F3EF', fnBg: '#4A4D57', fnFg: '#F6F3EF', opBg: '#FF7A3D', opFg: '#fff', selBg: '#F6F3EF', selFg: '#FF7A3D',
    smFg: '#9A9CA6', smBorder: '#34363E', marqBg: '#2A2B31', scrBg: '#121316', scrSolid: '#121316', disp: '#F6F3EF',
    bulbOn: '#FFD27A', bulbIdle: '#6E4A33', bulbOff: '#3A2A23', bulb: 9, knob: '#FF7A3D', rod: G.CHROME_H },
  { id: 'vegas', name: 'Royal Gold', ui: '#F0DCA6', uiSoft: '#BFA46A', unlock: 'glueck', body: '#0B0906', accent: '#FFC23D', bg: sun('#1A140B', '#050403', '#16D4A017', 36),
    cabBg: lv('#1E170D', '#0A0805'), cabBorder: G.GOLD, cabW: 3, cabGlow: '#D4A017',
    keyBg: lv('#2C251B', '#120E09'), keyBorder: lv('#9C7A32', '#4A3612'), keyW: 1.2, keyFg: '#F3E2B3',
    fnBg: lv('#3C3121', '#1C160D'), fnBorder: lv('#9C7A32', '#4A3612'), fnFg: '#F3E2B3',
    opBg: G.GOLD, opFg: '#2A1A00', selBg: '#0B0906', selFg: '#FFD36B', smFg: '#C9A55A', smBorder: '#6B5226',
    marqBg: lv('#2A1F0E', '#110C05'), marqBorder: G.GOLD, marqW: 2, scrBg: '#050403', scrSolid: '#050403', scrBorder: '#7A5A10', scrW: 1.5, disp: '#FFE7A3', dispGlow: '#FFB627',
    sign: ['ROYAL ✦ GOLD'], signFont: '"Bodoni 72","Bodoni MT Black",Didot,Georgia,serif', signBrush: G.GOLD, signGlow: '#FFB627',
    bulbOn: '#FFE7A3', bulbIdle: '#5A4418', bulbOff: '#2A1F0A', bulb: 11, knob: '#C8102E', rod: G.GOLD_H },
  { id: 'galaxie', name: 'Pokertisch', ui: '#F2F7F0', uiSoft: '#BFD8C6', unlock: 'antwort', body: '#0C3A20', accent: '#E8C25A', bg: rg('#2F8A55', '#1B6338', '#0A2E18'),
    decor: suitsTile('#1C000000', 150), tile: 150, cabBg: lv('#1A4A2E', '#0F2E1C'), cabBorder: G.WOOD, cabW: 9,
    keyBg: lv('#FFFDF5', '#E6DEC8'), keyBorder: '#BFB69C', keyW: 1, keyFg: '#1A1A1A', fnBg: lv('#246B44', '#123822'), fnBorder: '#E8DDBB', fnFg: '#F3F0E6',
    opBg: lv('#EE3A44', '#A3161F'), opFg: '#fff', selBg: '#FFFDF5', selFg: '#C21E2E', smFg: '#D6EEDD', smBorder: '#4A8A62',
    marqBg: G.WOOD, marqBorder: '#2E1808', marqW: 1.5, scrBg: lv('#0E2E1B', '#071A0F'), scrSolid: '#0B2416', scrBorder: '#3E2410', scrW: 2, disp: '#F3F0E6',
    sign: ['♠ ', '#F3F0E6', '♥ ', '#EE3A44', 'POKER', '#F3E9C6', ' ♦', '#EE3A44', ' ♣', '#F3F0E6'], signFont: 'Georgia,serif', signGlow: '#000000',
    bulbOn: '#FFF1C2', bulbIdle: '#6A5A2A', bulbOff: '#2E2410', bulb: 10, knob: '#E0313B', rod: G.CHROME_H },
  { id: 'neon', name: 'Neon Strip', ui: '#A8F7FF', uiSoft: '#C2AEEA', unlock: 'bandit', body: '#0D0718', accent: '#2EF2FF', bg: rg('#2E0F46', '#13061F', '#05020A'),
    decor: gridTile('#18FF2E97', 46), tile: 46, fall: true, cabBg: C('#E60A0614'), cabBorder: lh('#FF2E97', '#B26BFF', '#2EF2FF'), cabW: 2.5, cabGlow: '#FF2E97',
    keyBg: lv('#1A1030', '#0E081C'), keyBorder: '#2EF2FF', keyW: 1.5, keyFg: '#DFFBFF', fnBg: lv('#22123A', '#140A26'), fnBorder: '#B26BFF', fnFg: '#F1E2FF',
    opBg: lv('#FF5CB0', '#E0157A'), opFg: '#fff', selBg: '#140C24', selFg: '#FF5CB0', opGlow: '#FF2E97', smFg: '#2EF2FF', smBorder: '#2EF2FF',
    marqBg: '#0D0718', marqBorder: '#FF2E97', marqW: 2, scrBg: '#05030A', scrSolid: '#05030A', scrBorder: '#2EF2FF', scrW: 1.5, disp: '#9DFBFF', dispGlow: '#2EF2FF',
    sign: ['Las Vegas'], signFont: '"Snell Roundhand","Segoe Script","Brush Script MT",cursive', signColor: '#FF7FD0', signGlow: '#FF2E97', flicker: true,
    bulbOn: '#B8FFFF', bulbIdle: '#3A2A6A', bulbOff: '#1A1030', bulb: 10, knob: '#FF2E97', rod: G.CHROME_H },
  { id: 'retro', name: 'Retro-Slots', ui: '#FFF4DC', uiSoft: '#FFD9A8', unlock: 'marathon', body: '#3A1204', accent: '#FFC400', bg: sun('#8A3A12', '#3A1204', '#30FFB347', 24),
    cabBg: lv('#C4192A', '#7A0B14'), cabBorder: G.CHROME, cabW: 5,
    keyBg: lv('#FFF8E7', '#E6D9BC'), keyBorder: '#C9B99A', keyW: 1, keyFg: '#3A1A0A', fnBg: lv('#F8CF45', '#D49A14'), fnBorder: '#A87810', fnFg: '#3A1A0A',
    opBg: G.CHROME, opFg: '#8A0B16', selBg: '#7A0B14', selFg: '#fff', smFg: '#FFE9C9', smBorder: '#F0A8A8',
    marqBg: lv('#2A0A0E', '#14050A'), marqBorder: G.CHROME, marqW: 3, scrBg: lv('#102010', '#081208'), scrSolid: '#0C1A0C', scrBorder: G.CHROME, scrW: 2, disp: '#8CFF7A',
    dispFont: 'Menlo,"Courier New",monospace', dispGlow: '#3CFF3C',
    sign: ['★ JACKPOT ★'], signFont: '"Futura-CondensedExtraBold","Arial Black",Impact,sans-serif', signBrush: lv('#FFF6A0', '#FFC400', '#FF8A00'), signGlow: '#FF6A00',
    bulbOn: '#FFF6C8', bulbIdle: '#7A4A18', bulbOff: '#3A2208', bulb: 12, knob: '#FFC400', rod: G.CHROME_H },
  { id: 'rubin', name: 'Roter Samt', ui: '#F6DBA4', uiSoft: '#D8AFA4', unlock: 'mega', body: '#22030A', accent: '#E8C25A', bg: rg('#951532', '#5A0A1C', '#1E0208'),
    decor: latticeTile('#22FFD27A', 64, true), tile: 64, cabBg: lv('#3E0714', '#1A0207'), cabBorder: G.GOLD, cabW: 3.5, cabGlow: '#FF3D6A',
    keyBg: lv('#661126', '#3A0613'), keyBorder: lv('#C99A3A', '#6B4A10'), keyW: 1, keyFg: '#FCE9D6', fnBg: lv('#82172F', '#4E0A19'), fnBorder: lv('#C99A3A', '#6B4A10'), fnFg: '#FCE9D6',
    opBg: G.GOLD, opFg: '#3A0613', selBg: '#3A0613', selFg: '#FFD36B', smFg: '#E8C27A', smBorder: '#8C5A20',
    marqBg: lv('#4A0816', '#1E0208'), marqBorder: G.GOLD, marqW: 2, scrBg: '#12020A', scrSolid: '#12020A', scrBorder: '#8C6412', scrW: 1.5, disp: '#FFE0C2', dispGlow: '#FF4D6D',
    sign: ['♦ Casino Royale ♦'], signFont: '"Bodoni 72",Didot,Georgia,serif', signBrush: G.GOLD, signGlow: '#FF4D6D',
    bulbOn: '#FFE6C2', bulbIdle: '#6A1C24', bulbOff: '#2A060C', bulb: 11, knob: '#E0234E', rod: G.GOLD_H },
  { id: 'diamant', name: 'Monte Carlo', ui: '#DCE8FF', uiSoft: '#A3B6DA', unlock: 'sammler', body: '#060E22', accent: '#9FD6FF', bg: rg('#1F3E76', '#0F2148', '#050B1C'),
    decor: latticeTile('#1EBFD6FF', 56, false), tile: 56, cabBg: lv('#10204A', '#07122A'), cabBorder: G.PLATIN, cabW: 3, cabGlow: '#7FD4FF',
    keyBg: lv('#1C3060', '#0E1C3A'), keyBorder: '#8FA3C7', keyW: 1, keyFg: '#EAF2FF', fnBg: lv('#28427A', '#162852'), fnBorder: '#8FA3C7', fnFg: '#FFFFFF',
    opBg: G.PLATIN, opFg: '#0F1C3A', selBg: '#0F1C3A', selFg: '#DCE3EE', smFg: '#B9C8E6', smBorder: '#3B5288',
    marqBg: lv('#13254A', '#0A1530'), marqBorder: G.PLATIN, marqW: 2, scrBg: '#040A18', scrSolid: '#040A18', scrBorder: '#8FA3C7', scrW: 1.5, disp: '#EAF6FF', dispGlow: '#7FD4FF',
    sign: ['◆ MONTE CARLO ◆'], signFont: '"Bodoni 72",Didot,Georgia,serif', signBrush: G.PLATIN, signGlow: '#7FD4FF',
    bulbOn: '#E8F6FF', bulbIdle: '#2A3E6A', bulbOff: '#121F3D', bulb: 10, knob: '#2F6BFF', rod: G.CHROME_H },
];
let theme = THEMES[0];

function hexRgb(h) { h = C(h); if (h.startsWith('rgba')) return h.match(/[\d.]+/g).slice(0, 3).map(Number); return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function blend(h, to, k) { const a = hexRgb(h), b = to === 'w' ? [255, 255, 255] : [0, 0, 0]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; }
const bulbFill = c => `radial-gradient(circle at 40% 35%,#fff,${blend(c, 'w', .3)} 35%,${C(c)} 70%,${blend(c, 'b', .35)})`;
let BULB_ON, BULB_IDLE, BULB_OFF, BULB_RED, BULB_WHITE;

function applyTheme(th) {
  theme = th; S.theme = th.id;
  const r = document.documentElement.style, set = (k, v) => r.setProperty(k, v == null ? '' : v);
  // reine Farben als Verlauf, weil nur die letzte Hintergrund-Ebene eine Farbe sein darf
  const L = v => !v ? 'linear-gradient(transparent,transparent)' : v.includes('gradient') ? v : `linear-gradient(${C(v)},${C(v)})`;
  set('--body', th.body); set('--accent', th.accent); set('--bg', th.bg); set('--ui', th.ui); set('--ui-soft', th.uiSoft);
  set('--decor', th.decor || 'none'); set('--tile', (th.tile || 64) + 'px'); set('--drift', th.id === 'galaxie' ? '40s' : '30s');
  set('--cab-bg', L(th.cabBg)); set('--cab-border', L(th.cabBorder)); set('--cab-w', (th.cabW || 0) + 'px'); set('--cab-glow', th.cabGlow || 'transparent');
  set('--key-bg', L(th.keyBg)); set('--key-border', L(th.keyBorder)); set('--key-w', (th.keyBorder ? th.keyW : 0) + 'px'); set('--key-fg', th.keyFg);
  set('--fn-bg', L(th.fnBg)); set('--fn-border', L(th.fnBorder)); set('--fn-w', (th.fnBorder ? Math.max(1, th.keyW || 1) : 0) + 'px'); set('--fn-fg', th.fnFg);
  set('--op-bg', th.opBg); set('--op-fg', th.opFg); set('--sel-bg', th.selBg); set('--sel-fg', th.selFg); set('--op-glow', th.opGlow ? `0 0 16px ${th.opGlow}` : 'none');
  set('--sm-fg', th.smFg); set('--sm-border', th.smBorder);
  set('--marq-bg', L(th.marqBg)); set('--marq-border', L(th.marqBorder)); set('--marq-w', (th.marqBorder ? th.marqW : 0) + 'px');
  set('--scr-bg', L(th.scrBg)); set('--scr-solid', th.scrSolid); set('--scr-border', L(th.scrBorder)); set('--scr-w', (th.scrBorder ? th.scrW : 0) + 'px');
  set('--disp', th.disp); set('--disp-font', th.dispFont || 'inherit'); set('--disp-glow', th.dispGlow ? `0 0 9px ${th.dispGlow}, 0 0 18px ${C(th.dispGlow)}` : 'none');
  set('--bulb', th.bulb + 'px'); set('--bulb-idle', th.bulbIdle); set('--bulb-on', th.bulbOn); set('--rod', th.rod); set('--knob-glow', th.knob);
  set('--sign-font', th.signFont || 'inherit'); set('--sign-glow', th.signGlow || 'transparent'); set('--sign-brush', th.signBrush || 'none');
  $('#val').style.fontWeight = th.dispFont ? '400' : '300';
  $('#cabinet').classList.toggle('glow', !!th.cabGlow);
  document.querySelector('meta[name=theme-color]').content = th.body;
  BULB_ON = bulbFill(th.bulbOn); BULB_IDLE = th.bulbIdle; BULB_OFF = th.bulbOff; BULB_RED = bulbFill('#FF4D4D'); BULB_WHITE = '#FFF6E8';
  // Leuchtschild statt "Rechner"
  const brand = $('#brand'); brand.className = ''; brand.innerHTML = ''; brand.style.color = '';
  if (!th.sign) { brand.textContent = 'Rechner'; $('#dot').style.display = ''; }
  else {
    $('#dot').style.display = 'none'; brand.classList.add('sign');
    if (th.sign.length === 1) brand.textContent = th.sign[0];
    else for (let i = 0; i + 1 < th.sign.length; i += 2) { const s = el('span'); s.textContent = th.sign[i]; s.style.color = th.sign[i + 1]; brand.appendChild(s); }
    if (th.signBrush) brand.classList.add('grad'); else if (th.signColor) brand.style.color = th.signColor;
    if (th.flicker) brand.classList.add('flicker');
  }
  Sfx.setStyle(THEMES.indexOf(th));
  idleBulbs(); buildBgFx(); renderKnob(); render(); save();
}
const themeFree = th => !th.unlock || S.ach.includes(th.unlock);

// ---------- Symbole ----------
const ICO = {
  wheel: ['S:M10,3.4 A6.6,6.6 0 1 1 9.99,3.4 Z', 'S:M10,3.4 L10,16.6 M3.4,10 L16.6,10 M5.3,5.3 L14.7,14.7 M14.7,5.3 L5.3,14.7', 'F:M10,8.2 A1.8,1.8 0 1 1 9.99,8.2 Z', 'F:M7.6,0.2 L12.4,0.2 L10,3.8 Z'],
  casino: ['F:M10,1.6 C11.8,5.6 17.4,8 17.4,12 C17.4,15 13.4,15.8 11.2,13.6 L12.6,18.4 L7.4,18.4 L8.8,13.6 C6.6,15.8 2.6,15 2.6,12 C2.6,8 8.2,5.6 10,1.6 Z'],
  shop: ['F:M3.5,7 L16.5,7 L15.4,17.5 L4.6,17.5 Z', 'S:M7,8.5 L7,5.6 A3,3 0 0 1 13,5.6 L13,8.5'],
  ach: ['F:M5.5,2.5 L14.5,2.5 L14.5,7 C14.5,9.8 12.5,11.6 10,11.6 C7.5,11.6 5.5,9.8 5.5,7 Z', 'F:M9,11 L11,11 L11,14.5 L9,14.5 Z', 'F:M6,14.5 L14,14.5 L14.6,17.5 L5.4,17.5 Z', 'S:M5.5,4.2 L3.2,4.2 C3.2,7.2 4.4,8.6 6,8.8', 'S:M14.5,4.2 L16.8,4.2 C16.8,7.2 15.6,8.6 14,8.8'],
  stats: ['F:M3,17.5 L3,11 L6,11 L6,17.5 Z', 'F:M8.5,17.5 L8.5,4.5 L11.5,4.5 L11.5,17.5 Z', 'F:M14,17.5 L14,8 L17,8 L17,17.5 Z'],
  hist: ['S:M10,3 A7,7 0 1 1 3.4,7.6', 'S:M10,6.2 L10,10.4 L13,12.2', 'S:M1.6,4.6 L3.4,7.8 L6.6,6'],
  pin: ['F:M7,2.5 L13,2.5 L12.2,8.2 L15,11 L5,11 L7.8,8.2 Z', 'S:M10,11 L10,18.2'],
  soundOn: ['F:M2.5,7.5 L6,7.5 L10.5,3.5 L10.5,16.5 L6,12.5 L2.5,12.5 Z', 'S:M13.2,7.2 Q15,10 13.2,12.8', 'S:M15.6,5 Q19,10 15.6,15'],
  soundOff: ['F:M2.5,7.5 L6,7.5 L10.5,3.5 L10.5,16.5 L6,12.5 L2.5,12.5 Z', 'S:M13.5,7.5 L18,12.5 M18,7.5 L13.5,12.5'],
};
const COIN_SVG = '<svg class="coin-ic" viewBox="0 0 20 20"><defs><radialGradient id="cgr" cx=".38" cy=".33" r=".75"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".55" stop-color="#FFC93D"/><stop offset="1" stop-color="#B8741A"/></radialGradient></defs><circle cx="10" cy="10" r="9.2" fill="url(#cgr)" stroke="#9A5E12" stroke-width="1.3"/><circle cx="10" cy="10" r="5.6" fill="none" stroke="#C8961E" stroke-width="1.2"/></svg>';
document.querySelector('#coinPill .coin').outerHTML = COIN_SVG;
const icon = parts => `<svg viewBox="0 0 20 20">${parts.map(p => p[0] === 'F' ? `<path d="${p.slice(2)}" fill="currentColor"/>` : `<path d="${p.slice(2)}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
function drawTools() {
  for (const b of document.querySelectorAll('#tools button')) {
    const a = b.dataset.act, badge = b.querySelector('.badge');
    b.innerHTML = icon(a === 'sound' ? (S.sound ? ICO.soundOn : ICO.soundOff) : ICO[a]);
    if (badge) b.appendChild(badge);
    b.title = a === 'sound' ? (S.sound ? 'Ton an (klicken zum Ausschalten)' : 'Ton aus (klicken zum Einschalten)') : b.getAttribute('aria-label');
  }
}

// ---------- Tasten und Lichter ----------
const btn = {};
let acBtn;
(function buildKeys() {
  const rows = [['mc:MC:sm', 'mr:MR:sm', 'm+:M+:sm', 'm-:M−:sm'], ['(:(:fn', '):):fn', 'sq:x²:fn', 'sqrt:√:fn'], ['ac:AC:fn', 'neg:±:fn', '%:%:fn', '/:÷:op'],
    ['7:7:', '8:8:', '9:9:', '*:×:op'], ['4:4:', '5:5:', '6:6:', '-:−:op'], ['1:1:', '2:2:', '3:3:', '+:+:op'], ['back:⌫:fn', '0:0:wide', '.:,:']];
  const g = $('#keys');
  for (const r of rows) for (const it of r) {
    const [k, label, kind] = it.split(':');
    const b = el('button', 'k ' + (kind === 'wide' ? 'wide' : kind || ''), label);
    b.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); Sfx.unlock(); press(k); b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 90); });
    g.appendChild(b); btn[k] = b; if (k === 'ac') acBtn = b;
  }
})();
const bulbs = [];
(function buildBulbs() {
  const top = $('#bulbsTop'), bot = $('#bulbsBot'), b2 = [];
  for (let i = 0; i < 13; i++) { const a = el('i'); top.appendChild(a); bulbs.push(a); const b = el('i'); bot.appendChild(b); b2.push(b); }
  bulbs.push(...b2.reverse());
})();
function setBulbs(f) { for (let i = 0; i < bulbs.length; i++) { const v = f(i); if (bulbs[i]._v !== v) { bulbs[i]._v = v; bulbs[i].style.background = v; } } }
function idleBulbs() { setBulbs(() => BULB_IDLE); }

// ---------- Rechenlogik ----------
let toks = [], cur = '', done = false, err = false, result = 0, lastExpr = '', lastWasCalc = false, lastDivZero = false;
const isOp = t => t === '+' || t === '-' || t === '*' || t === '/';
const last = () => toks.length ? toks[toks.length - 1] : null;
const prec = s => s === '+' || s === '-' ? 1 : 2;
const openParens = () => toks.filter(t => t === '(').length - toks.filter(t => t === ')').length;
function fmt(n) {
  if (!isFinite(n)) return 'Fehler';
  const a = Math.abs(n); let s;
  if (n !== 0 && (a >= 1e15 || a < 1e-9)) {
    const [m, e] = n.toExponential(8).split('e');
    s = m.replace(/\.?0+$/, '').replace('.', ',') + 'E' + (e[0] === '-' ? '-' : '+') + e.replace(/^[+-]/, '');
  } else s = Number(n.toPrecision(14)).toLocaleString('de-DE', { maximumFractionDigits: 12 });
  return s.replace(/-/g, '−');
}
function fmtCur(c) {
  if (/e/i.test(c)) return fmt(Number(c));
  const neg = c.startsWith('-'), t = neg ? c.slice(1) : c, dot = t.indexOf('.');
  const i = dot >= 0 ? t.slice(0, dot) : t;
  const g = (i || '0').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + g + (dot >= 0 ? ',' + t.slice(dot + 1) : '');
}
const show = t => typeof t === 'number' ? fmt(t) : t === '-' ? '−' : t === '*' ? '×' : t === '/' ? '÷' : t;
const exprText = () => toks.map(show).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
function evaluate(list) {
  const out = [], ops = [];
  for (const t of list) {
    if (typeof t === 'number') out.push(t);
    else if (t === '(') ops.push(t);
    else if (t === ')') { while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop()); ops.pop(); }
    else { while (ops.length && ops[ops.length - 1] !== '(' && prec(ops[ops.length - 1]) >= prec(t)) out.push(ops.pop()); ops.push(t); }
  }
  while (ops.length) out.push(ops.pop());
  const st = [];
  for (const t of out) {
    if (typeof t === 'number') { st.push(t); continue; }
    if (st.length < 2) throw new Error('syntax');
    const b = st.pop(), a = st.pop();
    if (t === '/' && b === 0) throw new Error('div0');
    st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : a / b);
  }
  if (st.length !== 1 || !isFinite(st[0])) throw new Error('syntax');
  return st[0];
}
const curVal = () => cur !== '' && cur !== '-' ? Number(cur) : done ? result : typeof last() === 'number' ? last() : 0;
function setCur(n) { if (done) { toks = []; done = false; lastExpr = ''; } if (cur === '' && typeof last() === 'number') toks.pop(); cur = String(Number(n.toPrecision(15))); }
function reset() { toks = []; cur = ''; done = false; err = false; lastExpr = ''; }

function press(k) {
  if (err && k !== 'ac') reset();
  if (/^\d$/.test(k)) {
    if (done) reset();
    if (/e/i.test(cur)) cur = '';
    if (cur.replace(/[-.]/g, '').length >= 15) return;
    cur = cur === '0' ? k : cur === '-0' ? '-' + k : cur + k;
  } else if (k === '.') {
    if (done) reset();
    if (/e/i.test(cur)) cur = '';
    if (!cur.includes('.')) cur = (cur === '' || cur === '-' ? cur + '0' : cur) + '.';
  } else if (isOp(k)) {
    if (done) { toks = [result]; done = false; lastExpr = ''; }
    if (cur !== '') { toks.push(Number(cur)); cur = ''; }
    const l = last();
    if (!toks.length) { toks.push(0, k); }
    else if (isOp(l)) toks[toks.length - 1] = k;
    else if (l === '(') return;
    else toks.push(k);
  } else if (k === '(') {
    if (done) reset();
    if (cur !== '') { toks.push(Number(cur), '*'); cur = ''; }
    else if (last() === ')' || typeof last() === 'number') toks.push('*');
    toks.push('(');
  } else if (k === ')') {
    if (openParens() <= 0 || done) return;
    if (cur !== '') { toks.push(Number(cur)); cur = ''; }
    if (isOp(last()) || last() === '(') return;
    toks.push(')');
  } else if (k === '=') {
    if (done) return;
    if (cur !== '') { toks.push(Number(cur)); cur = ''; }
    while (isOp(last()) || last() === '(') toks.pop();
    if (!toks.length) return;
    for (let o = openParens(); o > 0; o--) toks.push(')');
    lastExpr = exprText() + ' =';
    try {
      result = evaluate(toks);
      if (toks.length > 1) { S.hist.unshift([lastExpr, result]); lastWasCalc = true; if (S.hist.length > 100) S.hist.pop(); }
      toks = []; done = true;
    } catch (e) { err = true; toks = []; if (e.message === 'div0') lastDivZero = true; }
  } else if (k === 'ac') { if (cur !== '' && !done) cur = ''; else reset(); }
  else if (k === 'back') {
    if (done) { lastExpr = ''; render(); return; }
    if (cur !== '') { cur = /e/i.test(cur) ? '' : cur.slice(0, -1); if (cur === '-' || cur === '-0') cur = ''; }
    else if (toks.length) toks.pop();
  } else if (k === 'neg') { if (cur !== '' && !done) cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur; else setCur(-curVal()); }
  else if (k === '%') {
    const b = curVal();
    let l = cur !== '' ? last() : (toks.length >= 2 ? toks[toks.length - 2] : null);
    let a = cur !== '' ? (toks.length >= 2 ? toks[toks.length - 2] : null) : (toks.length >= 3 ? toks[toks.length - 3] : null);
    if (done) { l = null; a = null; }
    setCur((l === '+' || l === '-') && typeof a === 'number' ? a * b / 100 : b / 100);
  } else if (k === 'sq') setCur(curVal() * curVal());
  else if (k === 'sqrt') { const v = curVal(); if (v < 0) { err = true; toks = []; cur = ''; lastExpr = '√(' + fmt(v) + ')'; } else setCur(Math.sqrt(v)); }
  else if (k === 'mc') { S.mem = 0; save(); }
  else if (k === 'mr') setCur(S.mem);
  else if (k === 'm+') { S.mem += curVal(); save(); }
  else if (k === 'm-') { S.mem -= curVal(); save(); }
  render();
}

function render() {
  finishSpin();
  const txt = err ? 'Nicht definiert' : cur !== '' ? fmtCur(cur) : done ? fmt(result) : typeof last() === 'number' ? fmt(last()) : '0';
  $('#val').textContent = txt;
  const ex = done || err ? lastExpr : exprText();
  $('#expr').innerHTML = ex ? `<span>${ex}</span>` : '';
  acBtn.textContent = cur !== '' && !done ? 'C' : 'AC';
  const pend = !done && cur === '' && isOp(last()) ? last() : null;
  for (const op of ['+', '-', '*', '/']) btn[op].classList.toggle('sel', op === pend);
  const f = []; if (S.mem !== 0) f.push('M'); const o = openParens(); if (o > 0 && !done) f.push('( ' + o);
  $('#flags').textContent = f.join('    ');
  setGlow(!done && !err && (cur !== '' || toks.length > 0));
  renderSide();
  fitDisplay();
}
function fitDisplay() {
  const fit = $('#fit'), wrap = $('#fitWrap');
  fit.style.transform = '';
  const w = fit.scrollWidth, max = wrap.clientWidth;
  if (w > max && w > 0) fit.style.transform = `scale(${max / w})`;
}

// ---------- Hebel ----------
const lever = $('#lever'), knobHost = $('#knob');
let pull = 0, leverBusy = false, dragging = false, moved = false, triggered = false, dragStartY = 0, dragStartPull = 0, yTop = 30, yBot = 300;
let knobInfo = {}, knobSvgEl = null, iris = null, biteG = null, bites = 0, glowOn = false;
function currentSkin() { return SKINS.find(s => s.id === S.knob) || SKINS[0]; }
const owns = id => id === 'standard' || S.owned.includes(id);
function stdKnobSvg() {
  const k = theme.knob;
  return `<svg viewBox="0 0 100 100"><defs><radialGradient id="kstd" cx=".42" cy=".38" r=".68" fx=".34" fy=".28"><stop offset="0" stop-color="${blend(k, 'w', .8)}"/><stop offset=".35" stop-color="${blend(k, 'w', .2)}"/><stop offset=".72" stop-color="${k}"/><stop offset="1" stop-color="${blend(k, 'b', .45)}"/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#kstd)"/></svg>`;
}
function renderKnob() {
  const sk = currentSkin();
  if (sk.id === 'standard') { knobHost.innerHTML = stdKnobSvg(); knobInfo = {}; }
  else { const r = SkinArt.svg(sk.id); knobHost.innerHTML = r.svg; knobInfo = r.info; }
  knobSvgEl = knobHost.querySelector('svg');
  iris = knobHost.querySelector('.iris'); biteG = knobHost.querySelector('.bite'); bites = -1; setBites(0);
  knobHost.classList.toggle('std', sk.id === 'standard');
  updateLever();
}
function setBites(n) { if (!biteG || n === bites) return; bites = n; if (n) biteG.setAttribute('mask', `url(#${knobInfo.bites[n]})`); else biteG.removeAttribute('mask'); }
function setGlow(on) { if (on === glowOn) return; glowOn = on; knobHost.classList.toggle('glowPulse', on); }
function updateLever() {
  const W = lever.clientWidth, H = lever.clientHeight;
  if (H < 160) return;
  const cx = W / 2; yTop = 30; yBot = H - 58; const hubY = (yTop + yBot) / 2;
  const tr = $('#track'); tr.style.top = yTop + 'px'; tr.style.height = (yBot - yTop) + 'px'; tr.style.left = (cx - 6) + 'px';
  const pl = $('#plate'); pl.style.left = (cx - 18) + 'px'; pl.style.top = (hubY - 48) + 'px';
  const pc = clamp01(pull), sc = 1 + 0.35 * Math.sin(Math.PI * pc), ky = yTop + (yBot - yTop) * pull, rw = 9 * sc;
  const rod = $('#rod'); rod.style.width = rw + 'px'; rod.style.height = Math.max(0.1, Math.abs(ky - hubY)) + 'px'; rod.style.left = (cx - rw / 2) + 'px'; rod.style.top = Math.min(hubY, ky) + 'px';
  const hub = $('#hub'); hub.style.left = (cx - 15) + 'px'; hub.style.top = (hubY - 15) + 'px';
  const r = 19 * sc, ksz = currentSkin().id === 'standard' ? 2 * r : 2 * r * 1.18;
  knobHost.style.width = knobHost.style.height = ksz + 'px'; knobHost.style.left = (cx - ksz / 2) + 'px'; knobHost.style.top = (ky - ksz / 2) + 'px';
  knobHost.style.transform = `rotate(${currentSkin().spin ? pull * 360 : pull * 14}deg)`;
  setBites(pull > 0.85 ? 3 : pull > 0.55 ? 2 : pull > 0.25 ? 1 : 0);
}
new ResizeObserver(() => { updateLever(); fitDisplay(); }).observe(lever);
lever.addEventListener('pointerdown', e => {
  Sfx.unlock();
  if (leverBusy || dragging) return;
  dragging = true; moved = false; triggered = false; dragStartY = e.clientY; dragStartPull = pull;
  lever.setPointerCapture(e.pointerId); e.preventDefault();
});
lever.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dy = e.clientY - dragStartY;
  if (Math.abs(dy) > 4) moved = true;
  if (!moved) return;
  pull = Math.max(0, Math.min(1, dragStartPull + dy / Math.max(40, yBot - yTop)));
  updateLever();
  if (pull >= 0.96 && !triggered) { triggered = true; Sfx.play('ratchet'); doEquals(); }
});
const endDrag = () => { if (!dragging) return; dragging = false; if (!moved) pullLever(); else { leverBusy = true; returnLever(); } };
lever.addEventListener('pointerup', endDrag);
lever.addEventListener('pointercancel', endDrag);
function pullLever() {
  if (leverBusy || dragging) return;
  leverBusy = true; Sfx.play('ratchet');
  const from = pull;
  anim.add(0.22, u => { pull = from + (1 - from) * u * u; updateLever(); }, () => { pull = 1; updateLever(); doEquals(); returnLever(); }, 'lever');
}
function returnLever() {
  const from = pull;
  anim.add(0.75, u => { const p = from * Math.exp(-5 * u) * Math.cos(2.5 * Math.PI * u); pull = p < 0 ? p * 0.25 : p; updateLever(); },
    () => { pull = 0; updateLever(); leverBusy = false; }, 'lever');
}
// Auge folgt dem Finger
document.addEventListener('pointermove', e => {
  if (!iris) return;
  const r = knobHost.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), len = Math.hypot(dx, dy);
  const m = len < 1 ? 0 : Math.min(1, len / 140) * 13;
  iris.setAttribute('transform', len < 1 ? '' : `translate(${(dx / len * m).toFixed(1)},${(dy / len * m).toFixed(1)})`);
}, { passive: true });

// ---------- Ergebnis erdrehen ----------
let spinId = 0, spinKind = 'None', spinFresh = false, spinWatch = 0;
const reelsEl = $('#reels'), valEl = $('#val'), shadeEl = $('#shade'), jackEl = $('#jack');
function countOf(s, part) { return s.split(part).length - 1; }
const opCount = e => countOf(e, ' + ') + countOf(e, ' − ') + countOf(e, ' × ') + countOf(e, ' ÷ ');
function thinkTime(e) {
  if (!e) return 0.2;
  let t = 0.3 * countOf(e, ' + ') + 0.3 * countOf(e, ' − ') + 0.45 * countOf(e, ' × ') + 0.55 * countOf(e, ' ÷ ');
  t += 0.35 * countOf(e, '(') + 0.15 * countOf(e, ',') + 0.03 * Math.max(0, (e.match(/\d/g) || []).length - 6);
  return Math.max(0.2, Math.min(5, t));
}
function doEquals() {
  lastWasCalc = false; lastDivZero = false;
  press('=');
  inc('pulls');
  spinFresh = lastWasCalc;
  if (lastWasCalc) {
    inc('calcs');
    if (Math.abs(result) >= 1e9) setStat('mrd', 1);
    if (countOf(lastExpr, '(') >= 3) setStat('klammer', 1);
    if (opCount(lastExpr) >= 8) setStat('marathon', 1);
    addStat('op_plus', countOf(lastExpr, ' + ')); addStat('op_minus', countOf(lastExpr, ' − ')); addStat('op_mal', countOf(lastExpr, ' × ')); addStat('op_geteilt', countOf(lastExpr, ' ÷ '));
    setStat('maxops', opCount(lastExpr));
    if (S.max == null || result > S.max) S.max = result;
    if (rand() < 0.025) { S.bonus++; inc('bonus_won'); bonusPending = true; }
  }
  if (lastDivZero) inc('divzero');
  save();
  if (err) { errorShake(); checkAchs(0.7); flushBonus(0.7); }
  else spin(valEl.textContent);
}
let digitW = 0, digitH = 62;
function measureDigits() {
  const cs = getComputedStyle(valEl), cv = document.createElement('canvas').getContext('2d');
  cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  digitH = parseFloat(cs.lineHeight) || 62;
  digitW = 0; for (let d = 0; d < 10; d++) digitW = Math.max(digitW, cv.measureText(String(d)).width);
  return cv;
}
function spin(text) {
  const n = (text.match(/\d/g) || []).length;
  if (!n) { errorShake(); return; }
  finishSpin();
  const id = spinId, cv = measureDigits();
  reelsEl.innerHTML = '';
  const think = thinkTime(lastExpr), D = [], END = [];
  spinWatch = performance.now();
  jackEl.textContent = 'rechnet …'; jackEl.style.color = theme.ui; jackEl.style.opacity = 1;
  let di = 0;
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') {
      const box = el('span'); box.style.width = digitW + 'px';
      const A = el('b'), B = el('b'); box.append(A, B); reelsEl.appendChild(box);
      const target = ch.charCodeAt(0) - 48, d = 0.85 + think + di * 0.17, M = Math.floor(d * 22) + 8;
      const r = { box, A, B, start: ((target - M) % 10 + 10) % 10, H: digitH };
      placeReel(r, 0); D.push(d); END.push(M + 0.35);
      startReel(r, d, M, id, di === n - 1, text); di++;
    } else { const s = el('span'); s.textContent = ch; s.style.width = cv.measureText(ch).width + 'px'; s.style.textAlign = 'center'; reelsEl.appendChild(s); }
  }
  valEl.style.display = 'none'; reelsEl.style.display = 'flex'; shadeEl.style.display = 'block'; shadeEl.style.opacity = 1;
  fitDisplay();
  spinKind = classify(text);
  Sfx.spin(D, END, spinKind);
  anim.add(120, u => { const step = Math.floor(u * 120 * 16); setBulbs(i => ((i - step) % 4 + 4) % 4 === 0 ? BULB_ON : BULB_OFF); }, null, 'spin chase');
}
const dig = (r, j) => String(((r.start + j) % 10 + 10) % 10);
function placeReel(r, p) {
  const j = Math.floor(p), f = p - j, a = dig(r, j), b = dig(r, j + 1);
  if (r.A.textContent !== a) r.A.textContent = a;
  if (r.B.textContent !== b) r.B.textContent = b;
  r.A.style.transform = `translateY(${f * r.H}px)`; r.B.style.transform = `translateY(${(f - 1) * r.H}px)`;
}
function startReel(r, D, M, id, isLast, text) {
  const end = M + 0.35;
  anim.add(0.12, u => placeReel(r, -0.3 * Math.sin(Math.PI * u)), () => {
    anim.add(D, u => {
      const k = 1 - u; placeReel(r, end * (1 - k * k * k));
      const v = end * 3 * k * k / D, rad = Math.min(6, v * 0.09);
      r.box.style.filter = rad < 0.4 ? '' : `blur(${(rad * 0.5).toFixed(1)}px)`;
    }, () => {
      r.box.style.filter = '';
      anim.add(0.22, u => placeReel(r, end - 0.35 * easeOutBack(u)), () => { placeReel(r, M); if (isLast) spinDone(id, text); }, 'spin');
    }, 'spin');
  }, 'spin');
}
function spinDone(id, text) {
  if (id !== spinId) return;
  addStat('spint', Math.round((performance.now() - spinWatch) / 100));
  anim.cancel('chase');
  jackEl.style.opacity = 0; jackEl.textContent = 'JACKPOT!'; jackEl.style.color = '';
  anim.add(0.3, u => shadeEl.style.opacity = 1 - u, () => shadeEl.style.display = 'none', 'spin');
  anim.add(0.3, u => reelsEl.style.scale = 1 + 0.07 * Math.sin(Math.PI * u), () => reelsEl.style.scale = '', 'spin');
  const kind = spinKind; let showTime = 0;
  if (WIN_ORDER.indexOf(kind) >= 2) {
    const cfg = cfgFor(kind); partyTheme(cfg); showTime = cfg.dur;
    jackEl.textContent = cfg.title; jackEl.style.color = cfg.glow;
    startParty(valEl.textContent, cfg);
    anim.add(cfg.dur, u => {
      const st = Math.floor(u * cfg.dur * 12);
      if (cfg.rainbow) setBulbs(i => `hsl(${(i * 14 + st * 25) % 360},100%,80%)`);
      else setBulbs(i => { const m = (i + st) % 3; return m === 0 ? BULB_ON : m === 1 ? 'var(--op-bg)' : BULB_WHITE; });
      jackEl.style.opacity = st % 2 === 0 ? 1 : 0.25;
    }, () => { idleBulbs(); jackEl.style.opacity = 0; }, 'spin');
  } else if (kind === 'Knapp') {
    jackEl.textContent = 'KNAPP!'; jackEl.style.color = theme.accent;
    anim.add(1.4, u => { const ph = Math.floor(u * 10); setBulbs(i => (i + ph) % 2 === 0 ? BULB_RED : BULB_OFF); jackEl.style.opacity = ph % 2 === 0 ? 1 : 0.35; }, () => { idleBulbs(); jackEl.style.opacity = 0; }, 'spin');
  } else anim.add(0.9, u => { const ph = Math.floor(u * 6); setBulbs(() => ph % 2 === 0 ? BULB_ON : BULB_OFF); }, idleBulbs, 'spin');
  recordWin(spinFresh ? kind : 'None', showTime);
}
function finishSpin() {
  spinId++;
  anim.cancel('spin'); Sfx.stopTrack();
  $('#marquee').style.translate = ''; reelsEl.style.scale = '';
  idleBulbs(); jackEl.style.opacity = 0; jackEl.textContent = 'JACKPOT!'; jackEl.style.color = '';
  valEl.style.display = ''; reelsEl.style.display = 'none'; shadeEl.style.display = 'none';
  endParty();
}
function errorShake() {
  finishSpin(); Sfx.play('buzz');
  anim.add(0.5, u => { $('#marquee').style.translate = `${12 * Math.sin(u * Math.PI * 8) * (1 - u)}px 0`; const ph = Math.floor(u * 6); setBulbs(() => ph % 2 === 0 ? BULB_RED : BULB_OFF); },
    () => { $('#marquee').style.translate = ''; idleBulbs(); }, 'spin');
}

// ---------- Gewinnarten ----------
const WIN_ORDER = ['None', 'Knapp', 'Antwort', 'Pi', 'Spiegel', 'Strasse', 'Jackpot', 'Mega'];
const WIN_KINDS = WIN_ORDER.slice(1);
const KIND_NAME = { Knapp: 'Fast-Jackpot', Antwort: 'Die Antwort (42)', Pi: 'π-Bonus', Spiegel: 'Spiegelzahl', Strasse: 'Straße', Jackpot: 'Jackpot', Mega: 'Mega-Jackpot' };
function classify(text) {
  if (!text || text.includes('E')) return 'None';
  const d = text.replace(/\D/g, ''), n = d.length;
  if (!n) return 'None';
  const dec = text.includes(',');
  if (!dec) {
    const same = n >= 3 && [...d].every(c => c === d[0]);
    if ((n >= 5 && same) || d.includes('7777')) return 'Mega';
    if (same || d.includes('777')) return 'Jackpot';
    if (n >= 4) { let up = true, dn = true; for (let i = 1; i < n; i++) { if (d.charCodeAt(i) - d.charCodeAt(i - 1) !== 1) up = false; if (d.charCodeAt(i) - d.charCodeAt(i - 1) !== -1) dn = false; } if (up || dn) return 'Strasse'; }
    if (n >= 4 && d === [...d].reverse().join('')) return 'Spiegel';
  }
  if (d.includes('314')) return 'Pi';
  if (!dec) {
    if (text === '42') return 'Antwort';
    if (n >= 3) { const cnt = {}; for (const c of d) cnt[c] = (cnt[c] || 0) + 1; if (Math.max(...Object.values(cnt)) === n - 1) return 'Knapp'; }
  }
  return 'None';
}

// ---------- Gewinn-Show ----------
const CONFETTI = ['#FFD27A', '#FF7A3D', '#FFF6E8', '#FF8FA3', '#6BE3FF', '#B4FF8A'];
function cfgFor(k) {
  switch (k) {
    case 'Mega': return { title: 'MEGA JACKPOT!', dur: 5.6, burst: 150, rain: 110, colors: CONFETTI, rainbow: true, coins: true, shake: 16, ray1: 'rgba(255,210,122,.63)', glow: '#FFC23D', top: '#FFFBE0', mid: '#FFD27A', bottom: '#FF4D8D' };
    case 'Jackpot': return { title: 'JACKPOT!', dur: 4.2, burst: 95, rain: 60, colors: CONFETTI, coins: true, shake: 10, ray1: 'rgba(255,210,122,.63)', glow: '#FFC23D', top: '#FFFBE0', mid: '#FFD27A', bottom: '#FF8A3D' };
    case 'Strasse': return { title: 'STRASSE!', dur: 3.2, burst: 70, rain: 40, colors: ['#6BE3FF', '#3D8BFF', '#E6F7FF', '#B4FF8A'], shake: 6, ray1: 'rgba(107,227,255,.63)', glow: '#6BE3FF', top: '#F2FBFF', mid: '#6BE3FF', bottom: '#3D8BFF' };
    case 'Spiegel': return { title: 'SPIEGELZAHL!', dur: 3.2, burst: 70, rain: 40, colors: ['#F2F4F8', '#B9C2D6', '#D8B4FE', '#FFFFFF'], shake: 6, ray1: 'rgba(230,233,240,.63)', glow: '#D8B4FE', top: '#FFFFFF', mid: '#D8E0F0', bottom: '#B99CF0' };
    case 'Pi': return { title: 'π-BONUS!', dur: 3.2, burst: 60, rain: 40, colors: ['#6BE3FF', '#2EC4B6', '#FFFFFF'], symbol: 'π', shake: 6, ray1: 'rgba(127,255,232,.63)', glow: '#5EEAD4', top: '#E0FFFA', mid: '#7FFFE8', bottom: '#2EC4B6' };
    default: return { title: 'DIE ANTWORT!', dur: 3.2, burst: 60, rain: 40, colors: ['#9AD8FF', '#7C5CFF', '#FFFFFF'], symbol: '✦', shake: 6, ray1: 'rgba(154,216,255,.63)', glow: '#9AD8FF', top: '#FFFFFF', mid: '#9AD8FF', bottom: '#7C5CFF' };
  }
}
function partyTheme(cfg) {
  const kindSym = cfg.symbol != null;
  const look = (r, g, t, m, b) => { cfg.ray1 = r; cfg.glow = g; cfg.top = t; cfg.mid = m; cfg.bottom = b; };
  switch (theme.id) {
    case 'vegas': cfg.colors = ['#FFF6C4', '#FFD36B', '#E9C55B', '#B8861B', '#FFFFFF']; cfg.mix = [0, 1, 1, 2]; if (!kindSym) cfg.symbol = '✦'; look('rgba(255,211,107,.63)', '#FFB627', '#FFFBE0', '#FFD36B', '#B8861B'); break;
    case 'galaxie': cfg.colors = ['#E0313B', '#1A1A1A', '#2F6BFF', '#2EAA5C', '#F3F0E6']; cfg.mix = [3, 4, 3, 4, 0]; look('rgba(243,233,198,.63)', '#E8C25A', '#FFFFFF', '#F3E9C6', '#EE3A44'); break;
    case 'neon': cfg.colors = ['#FF2E97', '#2EF2FF', '#B26BFF', '#FFF36B']; cfg.mix = [5, 5, 5, 2]; if (!kindSym) cfg.symbol = '★'; look('rgba(255,46,151,.63)', '#FF2E97', '#FFFFFF', '#FF7FD0', '#2EF2FF'); break;
    case 'retro': cfg.colors = ['#FFC400', '#E8101E', '#FFF6C8', '#FF8A00']; cfg.mix = [6, 1, 2, 0]; if (!kindSym) cfg.symbol = '7'; look('rgba(255,224,102,.63)', '#FF6A00', '#FFF6A0', '#FFC400', '#FF6A00'); break;
    case 'rubin': cfg.colors = ['#E0234E', '#FF5C7A', '#A3162F', '#FFC2CE']; cfg.mix = [7, 7, 7, 1]; look('rgba(255,210,122,.63)', '#FF3D6A', '#FFF6E0', '#F6DBA4', '#C99A3A'); break;
    case 'diamant': cfg.colors = ['#FFFFFF', '#BFE9FF', '#7FD4FF', '#DCE3EE']; cfg.mix = [2, 2, 4, 0]; if (!kindSym) cfg.symbol = '◆'; look('rgba(255,255,255,.63)', '#7FD4FF', '#FFFFFF', '#DCE8FF', '#7FA8E0'); break;
    default: return;
  }
  if (kindSym && !cfg.mix.includes(2)) cfg.mix.push(2);
}

// Teilchen auf einer Zeichenfläche (Konfetti, Münzen, Karten, Chips, Neonstreifen, Kirschen, Rosenblätter, Symbole)
class Particles {
  constructor(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.bits = []; }
  resize() { const d = window.devicePixelRatio || 1, r = this.cv.getBoundingClientRect(); this.W = r.width; this.H = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.ctx.setTransform(d, 0, 0, d, 0, 0); }
  clear() { this.bits = []; this.ctx.clearRect(0, 0, this.W || 0, this.H || 0); }
  spawn(x, y, vx, vy, g, type, colors, symbol) {
    const b = { x, y, vx, vy, g, type, rot: rand() * 360, flip: rand() * 6.28, color: colors[Math.floor(rand() * colors.length)], alive: true, symbol: symbol || '★' };
    switch (type) {
      case 1: b.d = 18 + rand() * 8; b.vr = 0; b.vf = 6 + rand() * 10; break;
      case 3: b.suit = Math.floor(rand() * 4); b.vr = (rand() * 2 - 1) * 260; b.vf = 5 + rand() * 7; break;
      case 4: b.vr = 0; b.vf = 6 + rand() * 9; break;
      case 5: b.h = 18 + rand() * 10; b.vr = (rand() * 2 - 1) * 480; b.vf = 4 + rand() * 8; break;
      case 6: b.vr = (rand() * 2 - 1) * 300; b.vf = 0; break;
      case 7: b.vr = (rand() * 2 - 1) * 360; b.vf = 3 + rand() * 5; break;
      case 2: b.size = 20 + rand() * 16; b.vr = (rand() * 2 - 1) * 200; b.vf = 0; break;
      default: b.w = 7 + rand() * 5; b.h = 12 + rand() * 8; b.vr = (rand() * 2 - 1) * 540; b.vf = 4 + rand() * 8;
    }
    this.bits.push(b);
  }
  step(dt) {
    const H = this.H, ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, H);
    for (const b of this.bits) {
      if (!b.alive) continue;
      b.vy += b.g * dt; b.vx *= 1 - Math.min(0.9, 1.1 * dt); if (b.vy > 520) b.vy = 520;
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.flip += b.vf * dt;
      if (b.y > H + 60) { b.alive = false; continue; }
      const coinLike = b.type === 1 || b.type === 3 || b.type === 4, flutter = b.type === 0 || b.type === 5 || b.type === 7;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot * Math.PI / 180);
      ctx.scale(coinLike ? Math.cos(b.flip) || 0.01 : 1, flutter ? 0.35 + 0.65 * Math.abs(Math.cos(b.flip)) : 1);
      drawBit(ctx, b);
      ctx.restore();
    }
  }
}
function drawBit(ctx, b) {
  switch (b.type) {
    case 1: { const r = b.d / 2, g = ctx.createRadialGradient(-r * .3, -r * .4, 1, 0, 0, r); g.addColorStop(0, '#FFF6C8'); g.addColorStop(.5, '#FFC93D'); g.addColorStop(1, '#B8741A');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#9A5E12'; ctx.lineWidth = 1.5; ctx.stroke(); break; }
    case 3: { ctx.fillStyle = '#FFFDF5'; roundRect(ctx, -12, -17, 24, 34, 3); ctx.fill(); ctx.strokeStyle = '#9A968C'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = b.suit === 1 || b.suit === 2 ? '#D4202E' : '#151515'; ctx.font = '18px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♠♥♦♣'[b.suit], 0, 1); break; }
    case 4: { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([4.6, 4.6]); ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke(); ctx.setLineDash([]); break; }
    case 5: ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 6; roundRect(ctx, -2, -b.h / 2, 4, b.h, 2); ctx.fill(); break;
    case 6: ctx.strokeStyle = '#3E7D2A'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.quadraticCurveTo(-3, -6, 4, -11); ctx.moveTo(6, 3); ctx.quadraticCurveTo(5, -4, 4, -11); ctx.stroke();
      for (const q of [[-6, 6, 6], [6, 5, 5.5]]) { const g = ctx.createRadialGradient(q[0] - 2, q[1] - 2, 1, q[0], q[1], q[2]); g.addColorStop(0, '#FF9AA2'); g.addColorStop(.55, '#E0102A'); g.addColorStop(1, '#6A0010'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, 7); ctx.fill(); } break;
    case 7: ctx.fillStyle = b.color; ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 10, 0, 0, 7); ctx.fill(); break;
    case 2: ctx.fillStyle = b.color; ctx.font = `700 ${b.size}px -apple-system,Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.symbol, 0, 0); break;
    default: ctx.fillStyle = b.color; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
  }
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

const partyEl = $('#party'), fx = new Particles($('#fx'));
const bitType = (cfg, i) => cfg.mix ? cfg.mix[Math.floor(rand() * cfg.mix.length)] : cfg.coins && i % 3 === 0 ? 1 : cfg.symbol && i % 4 === 0 ? 2 : 0;
partyEl.addEventListener('pointerdown', e => { finishSpin(); e.preventDefault(); });
function startParty(text, cfg) {
  partyEl.style.display = 'block'; updatePause();
  fx.resize(); fx.clear();
  const W = fx.W, H = fx.H, D = cfg.dur, title = $('#ptitle'), num = $('#pnum'), sub = $('#psub'), center = $('#partyCenter');
  title.textContent = cfg.title; num.textContent = text; sub.textContent = lastExpr;
  const r = document.documentElement.style;
  r.setProperty('--title-grad', `linear-gradient(${cfg.top},${cfg.mid} 45%,${cfg.bottom})`); r.setProperty('--pglow', cfg.glow); r.setProperty('--ray1', cfg.ray1);
  title.style.fontSize = Math.min(isDesk() ? 78 : 52, (W - 20) / (cfg.title.length * 0.62)) + 'px';
  num.style.fontSize = Math.min(isDesk() ? 120 : 84, (W - 30) / (text.length * 0.6)) + 'px';
  for (let i = 0; i < cfg.burst; i++) { const a = -Math.PI / 2 + (rand() * 2 - 1) * 1.25, sp = 450 + rand() * 750; fx.spawn(W / 2, H / 2, Math.cos(a) * sp, Math.sin(a) * sp, 1300, bitType(cfg, i), cfg.colors, cfg.symbol); }
  let lastT = 0, wave2 = false, wave3 = false, shrinkReady = false, fromScale = 1, toScale = 0.3, dx = 0, dy = 0, lastHue = -1;
  const shrinkAt = D - 0.9, mega = !!cfg.rainbow, app = $('#app'), rays = $('#rays');
  anim.add(D, u => {
    const t = u * D, dt = Math.max(0, Math.min(0.05, t - lastT)); lastT = t;
    if (!wave2 && t >= 0.7) { wave2 = true; for (let i = 0; i < cfg.rain; i++) fx.spawn(rand() * W, -30 - rand() * 220, (rand() * 2 - 1) * 60, 80 + rand() * 160, 260, bitType(cfg, i + 1), cfg.colors, cfg.symbol); }
    if (mega && !wave3 && t >= 2.6) { wave3 = true; for (let i = 0; i < cfg.burst / 2; i++) { const a = -Math.PI / 2 + (rand() * 2 - 1) * 1.4, sp = 500 + rand() * 800; fx.spawn(W / 2, H / 2, Math.cos(a) * sp, Math.sin(a) * sp, 1300, bitType(cfg, i), cfg.colors, cfg.symbol); } }
    fx.step(dt);
    const show = Math.min(smooth(t / 0.3), 1 - smooth((t - (D - 0.65)) / 0.6));
    $('#backdrop').style.opacity = 0.82 * show;
    let fl = t < 0.28 ? 0.75 * (1 - t / 0.28) : 0; if (mega && t >= 2.6 && t < 2.85) fl = Math.max(fl, 0.6 * (1 - (t - 2.6) / 0.25));
    $('#flash').style.opacity = fl;
    rays.style.opacity = 0.95 * show;
    rays.style.transform = `rotate(${t * (mega ? 45 : 28)}deg) scale(${0.55 + 0.45 * smooth(t / 0.6) + 0.04 * Math.sin(t * 5)})`;
    if (mega) { const h = Math.floor(t * 8); if (h !== lastHue) { lastHue = h; r.setProperty('--ray1', `hsla(${(h / 8 * 110) % 360},100%,75%,.69)`); r.setProperty('--pglow', `hsl(${(h / 8 * 110 + 30) % 360},100%,70%)`); } }
    let sh = clamp01(1 - t / 0.55); if (mega && t >= 2.6) sh = Math.max(sh, clamp01(1 - (t - 2.6) / 0.5));
    app.style.translate = `${cfg.shake * Math.sin(t * 72) * sh}px ${cfg.shake * 0.6 * Math.cos(t * 57) * sh}px`;
    const ts = t < 0.6 ? easeOutBack(clamp01(t / 0.6)) : 1 + 0.035 * Math.sin((t - 0.6) * 9);
    title.style.transform = `scale(${Math.max(0, ts)})`; title.style.opacity = 1 - smooth((t - shrinkAt) / 0.35);
    center.style.opacity = smooth(t / 0.18);
    if (t < shrinkAt) {
      const s = t < 0.55 ? 0.2 + 0.8 * easeOutBack(clamp01(t / 0.55)) : 1 + 0.045 * Math.sin((t - 0.55) * 7);
      num.style.transform = `scale(${s})`; num.style.opacity = 1; fromScale = s;
    } else {
      if (!shrinkReady) {
        shrinkReady = true;
        num.style.transform = 'none';
        const to = $('#fit').getBoundingClientRect(), from = num.getBoundingClientRect();
        toScale = from.height > 0 ? to.height / from.height : 0.3;
        dx = (to.left + to.width / 2) - (from.left + from.width / 2); dy = (to.top + to.height / 2) - (from.top + from.height / 2);
      }
      const e = smooth((t - shrinkAt) / 0.6), sc = fromScale + (toScale - fromScale) * e;
      num.style.transform = `translate(${dx * e}px,${dy * e}px) scale(${sc})`;
      num.style.opacity = 1 - smooth((t - (D - 0.45)) / 0.2); sub.style.opacity = 1 - smooth((t - (D - 1)) / 0.3);
    }
  }, endParty, 'spin party');
}
function endParty() {
  if (partyEl.style.display !== 'block') return;
  partyEl.style.display = 'none'; fx.clear();
  $('#app').style.translate = ''; $('#psub').style.opacity = 1; $('#ptitle').style.opacity = 1; $('#pnum').style.opacity = 1;
  updatePause();
}

// ---------- Erfolge ----------
const ACHS = [
  { id: 'erste', name: 'Erste Runde', desc: 'Den Hebel zum ersten Mal gezogen.', counter: 'pulls', goal: 1 },
  { id: 'knapp', name: 'Knapp daneben', desc: 'Einen Fast-Jackpot erdreht, z. B. 112.', counter: 'k_Knapp', goal: 1 },
  { id: 'glueck', name: 'Glückspilz', desc: 'Den ersten Jackpot geknackt.', counter: 'jackpots', goal: 1, theme: 'vegas' },
  { id: 'antwort', name: 'Die Antwort', desc: '42 als Ergebnis erdreht.', counter: 'k_Antwort', goal: 1, theme: 'galaxie' },
  { id: 'pi', name: 'Kreiszahl', desc: 'Den π-Bonus gefunden (314 im Ergebnis).', counter: 'k_Pi', goal: 1 },
  { id: 'spiegel', name: 'Spiegelbild', desc: 'Eine Spiegelzahl erdreht, z. B. 1221.', counter: 'k_Spiegel', goal: 1 },
  { id: 'strasse', name: 'Straßenkind', desc: 'Eine Straße erdreht, z. B. 1234 oder 4321.', counter: 'k_Strasse', goal: 1 },
  { id: 'mega', name: 'Mega!', desc: 'Einen Mega-Jackpot geknackt, z. B. 7777.', counter: 'k_Mega', goal: 1, theme: 'rubin' },
  { id: 'jaeger', name: 'Jackpot-Jäger', desc: '10 Jackpots geknackt.', counter: 'jackpots', goal: 10 },
  { id: 'sammler', name: 'Sammler', desc: 'Jede der 7 Gewinnarten mindestens einmal erdreht.', counter: 'kinds', goal: 7, theme: 'diamant' },
  { id: 'bandit', name: 'Einarmiger Bandit', desc: 'Den Hebel 50-mal gezogen.', counter: 'pulls', goal: 50, theme: 'neon' },
  { id: 'rechen', name: 'Rechenkünstler', desc: '100 Aufgaben gelöst.', counter: 'calcs', goal: 100 },
  { id: 'marathon', name: 'Marathon', desc: 'Eine Aufgabe mit 8 Rechenzeichen gelöst.', counter: 'marathon', goal: 1, theme: 'retro' },
  { id: 'klammer', name: 'Verschachtelt', desc: 'Eine Aufgabe mit 3 Klammerpaaren gelöst.', counter: 'klammer', goal: 1 },
  { id: 'mrd', name: 'Milliardär', desc: 'Ein Ergebnis über einer Milliarde.', counter: 'mrd', goal: 1 },
  { id: 'null', name: 'Verboten!', desc: 'Durch null geteilt.', counter: 'divzero', goal: 1 },
];
const kindsCount = () => WIN_KINDS.filter(k => stat('k_' + k) > 0).length;
const progress = a => a.counter === 'kinds' ? kindsCount() : stat(a.counter);
function recordWin(kind, showTime) {
  if (kind !== 'None') { inc('k_' + kind); if (kind === 'Jackpot' || kind === 'Mega') inc('jackpots'); }
  const delay = showTime > 0 ? showTime + 0.3 : kind === 'Knapp' ? 1.4 : 1.2;
  checkAchs(delay); flushBonus(delay);
}
function checkAchs(delay) {
  for (const a of ACHS) { if (S.ach.includes(a.id) || progress(a) < a.goal) continue; S.ach.push(a.id); queueToast({ icon: '✓', head: 'Erfolg freigeschaltet', name: a.name, desc: a.desc, theme: a.theme }, delay); }
  save();
}
const toastQ = []; let toastBusy = false;
function queueToast(t, delay) { setTimeout(() => { toastQ.push(t); if (!toastBusy) nextToast(); }, (delay || 0) * 1000); }
function nextToast() {
  const t = toastQ.shift(), box = $('#achToast');
  if (!t) { toastBusy = false; return; }
  toastBusy = true;
  box.querySelector('.ic').textContent = t.icon; box.querySelector('.hd').textContent = t.head; box.querySelector('.tt').textContent = t.name; box.querySelector('.ds').textContent = t.desc;
  const th = t.theme && THEMES.find(x => x.id === t.theme);
  box.querySelector('.th').textContent = th ? 'Neues Theme frei: ' + th.name + ' (im Pokal-Menü)' : '';
  if (t.icon === '✓') Sfx.playIfQuiet('chime');
  box.classList.add('show');
  clearTimeout(box._t); box._t = setTimeout(hideToast, 3600);
}
function hideToast() { const box = $('#achToast'); box.classList.remove('show'); setTimeout(nextToast, 450); }
$('#achToast').addEventListener('click', () => { clearTimeout($('#achToast')._t); hideToast(); });

// ---------- Glücksrad-Bonus ----------
let bonusPending = false;
function flushBonus(delay) {
  if (!bonusPending) return; bonusPending = false;
  updateCoins();
  queueToast({ icon: '★', head: 'Glück gehabt!', name: 'Bonus-Dreh gewonnen!', desc: 'Du darfst das Glücksrad noch einmal drehen. Tipp oben auf das Rad.' }, delay);
}
const dailyFree = () => S.wheelDay !== today();
const spinsAvailable = () => (dailyFree() ? 1 : 0) + S.bonus;
function timeToMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const min = Math.ceil((m - n) / 60000); return Math.floor(min / 60) + ' h ' + (min % 60) + ' min'; }
function updateCoins() {
  $('#coinText').textContent = N(S.coins);
  const n = spinsAvailable(), b = $('#wheelBadge');
  b.textContent = n; b.classList.toggle('show', n > 0); b.classList.toggle('pulse', n > 0);
}

// ---------- Fenster ----------
const sheet = $('#sheet'), sheetBody = sheet.querySelector('.body'), sheetInfo = sheet.querySelector('.info');
let sheetClose = null, sheetName = '';
const sheetFx = new Particles($('#sheetFx'));
function openSheet(name, title, build, onClose) {
  if (sheetClose) { const f = sheetClose; sheetClose = null; f(); }
  sheetName = name; sheet.dataset.name = name; sheet.querySelector('h2').textContent = title; sheetInfo.textContent = ''; sheetBody.innerHTML = ''; sheetBody.scrollTop = 0;
  sheet.classList.add('open'); sheetClose = onClose || null;
  build(sheetBody); updatePause();
}
function closeSheet() {
  if (!sheet.classList.contains('open')) return;
  sheet.classList.remove('open'); sheetBody.innerHTML = ''; sheetName = '';
  anim.cancel('sheet'); sheetFx.clear();
  if (sheetClose) { const f = sheetClose; sheetClose = null; f(); }
  updatePause(); updateCoins();
}
sheet.querySelector('.close').addEventListener('click', closeSheet);
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
function sheetBurst(x, y, n) {
  sheetFx.resize();
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rand() * 2 - 1) * 1.3, sp = 380 + rand() * 620; sheetFx.spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1300, i % 4 === 0 ? 0 : 1, CONFETTI); }
  let lastT = 0;
  anim.cancel('burst');
  anim.add(2.8, u => { const t = u * 2.8, dt = Math.max(0, Math.min(0.05, t - lastT)); lastT = t; sheetFx.step(dt); }, () => sheetFx.clear(), 'sheet burst');
}

// Verlauf
function useHist(v) { if (done || err) reset(); if (cur === '' && typeof last() === 'number') toks.pop(); cur = String(v); render(); }
function openHist() {
  openSheet('hist', 'Verlauf', body => {
    sheetInfo.textContent = S.hist.length ? S.hist.length + ' Einträge' : '';
    const row = el('div', 'btnrow'); row.style.padding = '0 0 10px';
    const clr = el('button', 'btn', 'Verlauf leeren'); clr.disabled = !S.hist.length;
    clr.onclick = () => { if (confirm('Den ganzen Verlauf löschen?')) { S.hist = []; save(); openHist(); } };
    row.appendChild(clr); body.appendChild(row);
    if (!S.hist.length) { body.appendChild(el('p', 'note', 'Noch keine Rechnungen. Tipp auf einen Eintrag, um das Ergebnis weiterzuverwenden.')); return; }
    for (const [ex, v] of S.hist) {
      const b = el('button', 'hist-item', `<small>${ex}</small><span>${fmt(v)}</span>`);
      b.onclick = () => { closeSheet(); useHist(v); };
      body.appendChild(b);
    }
  });
}

// Shop
function openShop() {
  openSheet('shop', 'Kugel-Shop', body => {
    body.appendChild(el('p', 'note', 'Neue Kugeln für deinen Hebel. Münzen gibt es am Glücksrad (1 Gratis-Dreh pro Tag, bei jeder Rechnung 2,5 % Chance auf einen Bonus-Dreh). Im Casino kannst du sie vermehren oder verspielen.'));
    const grid = el('div', 'shop-grid'); body.appendChild(grid);
    refreshShop(grid);
  });
}
function refreshShop(grid) {
  grid = grid || sheetBody.querySelector('.shop-grid'); if (!grid) return;
  sheetInfo.textContent = N(S.coins) + ' Münzen';
  grid.innerHTML = '';
  for (const sk of SKINS) {
    const own = owns(sk.id), eq = sk.id === S.knob, afford = S.coins >= sk.price;
    const card = el('div', 'shop-card' + (eq ? ' eq' : ''));
    const pv = el('div', 'pv'), holder = el('div'); holder.innerHTML = sk.id === 'standard' ? stdKnobSvg() : SkinArt.svg(sk.id).svg; pv.appendChild(holder);
    card.append(pv, el('b', null, sk.name), el('small', null, sk.desc));
    const b = el('button', 'btn' + (eq ? ' eqd' : own ? '' : afford ? ' gold' : ''));
    if (eq) b.textContent = '✓ Ausgerüstet';
    else if (own) b.textContent = 'Ausrüsten';
    else { b.innerHTML = COIN_SVG + ` ${N(sk.price)} kaufen`; if (!afford) b.style.color = '#9A9CA6'; }
    b.onclick = () => buyOrEquip(sk, card);
    card.appendChild(b); grid.appendChild(card);
  }
}
function buyOrEquip(sk, card) {
  if (sk.id === S.knob) return;
  if (!owns(sk.id)) {
    if (S.coins < sk.price) { Sfx.play('buzz'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); return; }
    S.coins -= sk.price; addStat('coins_spent', sk.price); S.owned.push(sk.id); Sfx.play('buy');
  }
  S.knob = sk.id; renderKnob(); save(); updateCoins(); refreshShop();
}

// Erfolge & Themes
function themePreview(th) {
  const sw = el('div', 'sw'); sw.style.background = th.bg;
  const cab = el('i'); Object.assign(cab.style, { left: '14%', top: '12%', width: '72%', height: '76%', background: th.cabBorder ? `${th.cabBg || 'transparent'} padding-box, ${th.cabBorder} border-box` : (th.cabBg || 'rgba(255,255,255,.06)'), border: `${Math.min(3, th.cabW || 0)}px solid transparent`, borderRadius: '10px' });
  sw.appendChild(cab);
  const mk = (x, y, w, h, bg) => { const k = el('i'); Object.assign(k.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%', background: bg }); sw.appendChild(k); };
  mk(22, 20, 56, 18, th.scrBg);
  for (let i = 0; i < 3; i++) mk(22 + i * 15, 46, 12, 15, th.keyBg), mk(22 + i * 15, 66, 12, 15, th.keyBg);
  mk(67, 46, 11, 15, th.opBg); mk(67, 66, 11, 15, th.opBg);
  return sw;
}
function openAch() {
  openSheet('ach', 'Erfolge & Themes', body => {
    sheetInfo.textContent = S.ach.filter(id => ACHS.some(a => a.id === id)).length + ' / ' + ACHS.length + ' freigeschaltet';
    body.appendChild(el('div', 'sec', '<b>Themes</b><span>Schalte mit Erfolgen neue Looks frei. Tipp auf ein freies Theme, um es zu benutzen.</span>'));
    const grid = el('div', 'theme-grid'); body.appendChild(grid);
    for (const th of THEMES) {
      const free = themeFree(th), a = th.unlock && ACHS.find(x => x.id === th.unlock);
      const act = th.id === theme.id;
      const card = isDesk() ? deskThemeCard(th, act, act ? 'Aktiv' : free ? 'Auswählen' : 'Gesperrt: ' + a.name) : el('button', 'theme-card' + (act ? ' cur' : ''));
      if (!free) card.classList.add('locked');
      if (!isDesk()) card.appendChild(themePreview(th));
      if (!isDesk()) card.appendChild(el('div', 'lbl', `${free ? '' : '🔒 '}${th.name}<small>${th.id === theme.id ? 'Aktiv' : free ? 'Freigeschaltet' : 'Erfolg: ' + a.name}</small>`));
      card.onclick = () => { if (!free) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); Sfx.play('buzz'); return; } applyTheme(th); openAch(); };
      grid.appendChild(card);
    }
    body.appendChild(el('div', 'sec', '<b>Erfolge</b><span>Gewinnarten: Fast-Jackpot · 42 · π-Bonus · Spiegelzahl · Straße · Jackpot · Mega-Jackpot</span>'));
    for (const a of ACHS) {
      const d = S.ach.includes(a.id), p = Math.min(a.goal, progress(a)), th = a.theme && THEMES.find(x => x.id === a.theme);
      const row = el('div', 'ach' + (d ? ' done' : ''));
      row.innerHTML = `<div class="ic">${d ? '✓' : '?'}</div><div style="flex:1"><b>${a.name}</b><small>${a.desc}</small>${th ? `<div class="gift">Schaltet frei: ${th.name}</div>` : ''}${a.goal > 1 && !d ? `<div class="bar"><i style="width:${100 * p / a.goal}%"></i></div><small>${p} / ${a.goal}</small>` : ''}</div>`;
      body.appendChild(row);
    }
  });
}

// Statistik
function openStats() {
  openSheet('stats', 'Statistik', body => {
    sheetInfo.textContent = 'seit ' + S.first.split('-').reverse().join('.') + '  ·  Version 10';
    const tiles = el('div', 'tiles'); body.appendChild(tiles);
    const tile = (v, l) => tiles.appendChild(el('div', 'tile', `<b>${v}</b><small>${l}</small>`));
    const calcs = stat('calcs'), wins = WIN_KINDS.reduce((s, k) => s + stat('k_' + k), 0), sp = stat('spint') / 10;
    tile(N(calcs), 'Rechnungen gelöst'); tile(N(stat('pulls')), 'Hebelzüge'); tile(N(wins), 'Gewinne erdreht');
    tile(calcs > 0 ? (100 * wins / calcs).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %' : '–', 'Gewinnquote');
    tile(N(stat('jackpots')), 'Jackpots & Mega-Jackpots'); tile(S.max != null ? fmt(S.max) : '–', 'Größtes Ergebnis');
    tile(N(stat('maxops')), 'Rechenzeichen in der längsten Aufgabe');
    tile(sp < 60 ? sp.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' s' : Math.floor(sp / 60) + ' min ' + Math.floor(sp % 60) + ' s', 'Walzen-Drehzeit gesamt');
    tile(N(stat('wheels')), 'Glücksrad-Drehs'); tile(N(stat('coins_won')), 'Münzen vom Glücksrad'); tile(N(stat('coins_spent')), 'Münzen im Shop ausgegeben');
    tile(N(stat('bonus_won')), 'Bonus-Drehs gewonnen'); tile((S.owned.filter(id => SKINS.some(s => s.id === id)).length + 1) + ' / ' + SKINS.length, 'Hebelkugeln gesammelt');
    tile(S.ach.filter(id => ACHS.some(a => a.id === id)).length + ' / ' + ACHS.length, 'Erfolge'); tile(N(stat('divzero')), 'Mal durch null geteilt');
    tile(N(stat('bj_wins')) + ' / ' + N(stat('bj_hands')), 'Blackjack-Runden gewonnen'); tile(N(stat('ro_wins')) + ' / ' + N(stat('ro_spins')), 'Roulette-Drehs gewonnen');
    const bal = stat('cas_win') - stat('cas_bet'); tile((bal > 0 ? '+' : bal < 0 ? '−' : '') + N(Math.abs(bal)), 'Casino-Bilanz in Münzen');
    const bars = (title, sub, rows) => {
      body.appendChild(el('div', 'sec', `<b>${title}</b><span>${sub}</span>`));
      const max = Math.max(1, ...rows.map(r => r[1]));
      for (const [l, v, fav] of rows) body.appendChild(el('div', 'barrow', `<span>${fav ? '★ ' : ''}${l}</span><div class="b"><i style="width:${100 * v / max}%"></i></div><span>${N(v)}</span>`));
    };
    bars('Gewinne nach Art', 'Wie oft du welche Gewinnart erdreht hast.', WIN_KINDS.map(k => [KIND_NAME[k], stat('k_' + k)]));
    const ops = [['Plus (+)', 'op_plus'], ['Minus (−)', 'op_minus'], ['Mal (×)', 'op_mal'], ['Geteilt (÷)', 'op_geteilt']], maxO = Math.max(...ops.map(o => stat(o[1])));
    bars('Lieblings-Rechenzeichen', 'Welche Rechenarten du am meisten benutzt.', ops.map(o => [o[0], stat(o[1]), maxO > 0 && stat(o[1]) === maxO]));
  });
}

// ---------- Glücksrad ----------
const WHEEL_VAL = [10, 50, 15, 25, 10, 100, 20, 30, 15, 75, 20, 250], WHEEL_W = [14, 6, 12, 10, 14, 3, 12, 8, 12, 4, 12, 1];
let wheelSpinning = false, wheelAngle = 0;
function openWheel() {
  openSheet('wheel', 'Glücksrad', body => {
    const wrap = el('div', 'wheel-wrap'); body.appendChild(wrap);
    const sub = el('p', 'note'); sub.style.textAlign = 'center'; sub.id = 'wheelSub'; wrap.appendChild(sub);
    const R = 150, S2 = 340, cx = 170;
    let segs = '', labs = '';
    for (let i = 0; i < 12; i++) {
      const a0 = (i * 30 - 15) * Math.PI / 180, a1 = (i * 30 + 15) * Math.PI / 180, v = WHEEL_VAL[i];
      const fill = v >= 250 ? 'url(#wgold)' : v >= 100 ? 'url(#wgreen)' : i % 2 === 0 ? 'url(#wred)' : 'url(#wblack)';
      segs += `<path d="M${cx},${cx} L${cx + R * Math.sin(a0)},${cx - R * Math.cos(a0)} A${R},${R} 0 0 1 ${cx + R * Math.sin(a1)},${cx - R * Math.cos(a1)} Z" fill="${fill}" stroke="#E9C55B" stroke-width="1.5"/>`;
      labs += `<g transform="rotate(${i * 30} ${cx} ${cx})"><text x="${cx}" y="${cx - R + 34}" text-anchor="middle" font-size="${v >= 100 ? 25 : 27}" font-weight="900" fill="${v >= 250 ? '#3A2200' : '#fff'}" ${v >= 250 ? '' : 'style="paint-order:stroke" stroke="rgba(0,0,0,.45)" stroke-width="2"'}>${v}</text><circle cx="${cx}" cy="${cx - R + 60}" r="6" fill="url(#wcoin)" stroke="#8C5A10"/></g>`;
    }
    let bl = ''; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, rr = R + 8; bl += `<circle class="wb" cx="${cx + rr * Math.sin(a)}" cy="${cx - rr * Math.cos(a)}" r="4.5" fill="#5A4418"/>`; }
    wrap.insertAdjacentHTML('beforeend', `<svg viewBox="-6 -10 352 356"><defs>
      <linearGradient id="wgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C4"/><stop offset=".25" stop-color="#E9C55B"/><stop offset=".5" stop-color="#B8861B"/><stop offset=".75" stop-color="#F6DC8A"/><stop offset="1" stop-color="#8C6412"/></linearGradient>
      <linearGradient id="wgreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EAA5C"/><stop offset="1" stop-color="#145A2C"/></linearGradient>
      <linearGradient id="wred" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D0202E"/><stop offset="1" stop-color="#7A0B14"/></linearGradient>
      <linearGradient id="wblack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C2C31"/><stop offset="1" stop-color="#0A0A0C"/></linearGradient>
      <radialGradient id="wcoin" cx=".42" cy=".38" r=".68" fx=".35" fy=".3"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".55" stop-color="#FFC93D"/><stop offset="1" stop-color="#9A6412"/></radialGradient>
      <linearGradient id="wptr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF5A66"/><stop offset="1" stop-color="#A3101C"/></linearGradient></defs>
      <circle cx="${cx}" cy="${cx}" r="${S2 / 2}" fill="url(#wgold)" style="filter:drop-shadow(0 4px 12px rgba(0,0,0,.6))"/><circle cx="${cx}" cy="${cx}" r="${S2 / 2 - 7}" fill="#2A0A0E"/>${bl}
      <g id="wheelDisc" transform="rotate(${wheelAngle} ${cx} ${cx})">${segs}${labs}<circle cx="${cx}" cy="${cx}" r="32" fill="url(#wgold)" stroke="#8C6412" stroke-width="2"/><text x="${cx}" y="${cx + 2}" text-anchor="middle" dominant-baseline="central" font-size="30" fill="#9C1420">★</text></g>
      <g id="wheelPtr" transform="rotate(0 ${cx} -6)"><path d="M${cx - 14},-6 L${cx + 14},-6 L${cx},30 Z" fill="url(#wptr)" stroke="#FFE08A" stroke-width="2.5" stroke-linejoin="round" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))"/></g></svg>`);
    const res = el('div'); res.id = 'wheelResult'; wrap.appendChild(res);
    const go = el('button', 'btn gold'); go.id = 'wheelGo'; go.style.width = '250px'; go.style.height = '52px'; go.style.fontSize = '19px'; go.onclick = spinWheel; wrap.appendChild(go);
    const foot = el('p', 'note', 'Jeden Tag gibt es 1 Gratis-Dreh. Jede gelöste Rechnung hat außerdem eine Chance von 2,5 % auf einen Bonus-Dreh.'); foot.style.textAlign = 'center'; wrap.appendChild(foot);
    updateWheelUi(); if (!wheelSpinning) idleWheelLights();
  });
}
function wheelBulbs() { return [...document.querySelectorAll('#sheet .wb')]; }
function idleWheelLights() { const bl = wheelBulbs(); anim.add(100000, u => { const st = Math.floor(u * 100000 * 3); bl.forEach((b, i) => b.setAttribute('fill', (i + st) % 4 === 0 ? '#FFE7A3' : '#5A4418')); }, null, 'sheet wheelidle'); }
function updateWheelUi() {
  const go = $('#wheelGo'); if (!go) return;
  const n = spinsAvailable(); sheetInfo.textContent = N(S.coins) + ' Münzen';
  if (wheelSpinning) { go.textContent = 'Dreht …'; go.disabled = true; }
  else if (n > 0) { go.textContent = dailyFree() ? 'GRATIS DREHEN' : 'BONUS-DREH'; go.disabled = false; }
  else { go.textContent = 'Nächster Dreh in ' + timeToMidnight(); go.disabled = true; }
  go.style.fontSize = n > 0 || wheelSpinning ? '19px' : '15px';
  $('#wheelSub').textContent = (dailyFree() ? 'Dein Gratis-Dreh für heute wartet!' : 'Gratis-Dreh für heute schon benutzt.') + (S.bonus > 0 ? '  Bonus-Drehs: ' + S.bonus : '');
}
const norm360 = a => ((a % 360) + 360) % 360;
function spinWheel() {
  if (wheelSpinning || spinsAvailable() <= 0) return;
  if (dailyFree()) S.wheelDay = today(); else S.bonus--;
  inc('wheels');
  let r = Math.floor(rand() * WHEEL_W.reduce((a, b) => a + b)), seg = 0; for (let i = 0; i < 12; i++) { r -= WHEEL_W[i]; if (r < 0) { seg = i; break; } }
  const amount = WHEEL_VAL[seg], off = (rand() * 2 - 1) * 11, start = wheelAngle;
  let target = start - norm360(start) + 360 * 6 + norm360(-seg * 30 + off); if (target - start < 360 * 5) target += 360;
  const D = 6.2, ease = u => 1 - Math.pow(1 - u, 4), ticks = [];
  let lastCnt = Math.floor((start - 15) / 30);
  for (let k = 1; k <= 6200; k++) { const u = k / 6200, cnt = Math.floor((start + (target - start) * ease(u) - 15) / 30); if (cnt !== lastCnt) { ticks.push(u * D); lastCnt = cnt; } }
  Sfx.wheel(ticks, D, amount);
  wheelSpinning = true; S.pending = { kind: 'wheel', amount }; save(); updateCoins(); updateWheelUi();
  $('#wheelResult').textContent = '';
  anim.cancel('wheelidle');
  let ti = 0, kick = 0, lastT = 0;
  const disc = () => $('#wheelDisc'), ptr = () => $('#wheelPtr');
  anim.add(D, u => {
    const t = u * D; wheelAngle = start + (target - start) * ease(u);
    const d = disc(); if (d) d.setAttribute('transform', `rotate(${wheelAngle} 170 170)`);
    while (ti < ticks.length && ticks[ti] <= t) { ti++; kick = 1; }
    kick = Math.max(0, kick - (t - lastT) * 9); lastT = t;
    const p = ptr(); if (p) p.setAttribute('transform', `rotate(${-18 * kick} 170 -6)`);
    const st = Math.floor(t * 14); wheelBulbs().forEach((b, i) => b.setAttribute('fill', (i + st) % 3 === 0 ? '#FFE7A3' : '#5A4418'));
  }, () => { wheelAngle = norm360(target); wheelSpinning = false; awardCoins(amount); }, 'wheel');
}
function awardCoins(amount) {
  const from = S.coins; S.pending = null; give(amount); addStat('coins_won', amount); save();
  const res = $('#wheelResult');
  if (res) {
    res.textContent = amount >= 250 ? 'JACKPOT!  +' + amount + ' Münzen' : '+' + amount + ' Münzen';
    anim.add(0.5, u => res.style.transform = `scale(${Math.max(0, easeOutBack(u))})`, () => res.style.transform = '', 'wheel');
    const svg = $('#sheet svg'), r = svg.getBoundingClientRect();
    sheetBurst(r.left + r.width / 2, r.top + r.height / 2, Math.min(80, 8 + Math.floor(amount / 3)));
    const bl = wheelBulbs();
    anim.add(2.8, u => { const st = Math.floor(u * 28); bl.forEach(b => b.setAttribute('fill', st % 2 === 0 ? (amount >= 100 ? '#FF6A6A' : '#FFE7A3') : '#5A4418')); }, () => { if (sheetName === 'wheel') idleWheelLights(); }, 'sheet wheel');
    updateWheelUi();
  }
  anim.add(1, u => $('#coinText').textContent = N(from + amount * smooth(u)), updateCoins, 'wheel');
}

// ---------- Animierte Hintergründe ----------
function buildBgFx() {
  const fx2 = $('#bgfx'), decor = $('#decor'); fx2.innerHTML = '';
  decor.className = theme.decor ? (theme.fall ? 'fall' : 'drift') : '';
  const W = Math.max(innerWidth, 400), H = Math.max(innerHeight, 800);
  let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const add = (css, cls) => { const e = el('div', cls); Object.assign(e.style, css); fx2.appendChild(e); return e; };
  const blobs = (col, n, alpha) => { for (let i = 0; i < n; i++) {
    const [rr, gg, bb] = hexRgb(col), e = add({ width: '420px', height: '420px', left: (r() * W - 210) + 'px', top: (r() * H - 210) + 'px', background: `radial-gradient(circle, rgba(${rr},${gg},${bb},${alpha}), rgba(${rr},${gg},${bb},0) 70%)` }, 'blob');
    e.style.setProperty('--dx', ((r() < .5 ? -1 : 1) * (100 + r() * 120)) + 'px'); e.style.setProperty('--dy', ((r() < .5 ? -1 : 1) * (80 + r() * 100)) + 'px');
    e.style.animation = `blobX ${12 + r() * 8}s ease-in-out infinite alternate, pulse ${2.5 + r() * 2}s ease-in-out infinite alternate`; } };
  const rays = (c1, c2, count, sec) => add({ width: '2600px', height: '2600px', left: (W / 2 - 1300) + 'px', top: '-1420px', borderRadius: '50%',
    background: `repeating-conic-gradient(${C(c1)} 0 ${180 / count}deg, transparent 0 ${360 / count}deg)`, WebkitMask: 'radial-gradient(circle, #000 0, rgba(0,0,0,.4) 35%, transparent 70%)', mask: 'radial-gradient(circle, #000 0, rgba(0,0,0,.4) 35%, transparent 70%)',
    animation: `spin ${sec}s linear infinite`, opacity: '.9' });
  const sparkles = (cols, n) => { for (let i = 0; i < n; i++) { const s = 8 + r() * 14; add({ left: r() * W + 'px', top: r() * H + 'px', width: s + 'px', height: s + 'px', opacity: 0,
    background: cols[Math.floor(r() * cols.length)], clipPath: 'polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)',
    animation: `twinkle ${1.4 + r() * 2.6}s ease-in-out ${r() * 3}s infinite` }); } };
  switch (theme.id) {
    case 'klassik': blobs('#FF7A3D', 4, .11); break;
    case 'vegas': rays('#46FFD36B', '#18D4A017', 32, 100); sparkles(['#FFE7A3', '#FFFFFF', '#FFD36B'], 30); break;
    case 'galaxie': for (let i = 0; i < 14; i++) { const k = Math.floor(r() * 4), dur = 16 + r() * 14, e = add({ left: r() * W + 'px', top: 0, fontSize: (28 + r() * 44) + 'px', color: k === 1 || k === 2 ? 'rgba(238,58,68,.25)' : 'rgba(255,255,255,.19)', animation: `riseY ${dur}s linear ${-r() * dur}s infinite, rock ${3 + r() * 3}s ease-in-out infinite alternate` }); e.textContent = '♠♥♦♣'[k]; e.style.setProperty('--from', (H + 60) + 'px'); e.style.setProperty('--to', '-140px'); }
      blobs('#FFFFFF', 2, .06); break;
    case 'neon': blobs('#FF2E97', 2, .19); blobs('#2EF2FF', 2, .15);
      { const e = add({ left: 0, top: 0, width: W + 'px', height: '140px', background: 'linear-gradient(rgba(46,242,255,0),rgba(46,242,255,.15),rgba(46,242,255,0))', animation: 'scan 5.5s linear infinite' }); e.style.setProperty('--h', H + 'px'); } break;
    case 'retro': rays('#40FFB347', '#14FF8A00', 24, 60); sparkles(['#FFE066', '#FFFFFF', '#FFC400'], 24); break;
    case 'rubin': for (let i = 0; i < 3; i++) { const e = add({ left: '-260px', top: '-160px', width: '420px', height: '1000px', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,230,236,.15), rgba(255,230,236,0) 70%)', animation: `spot ${8 + r() * 6}s ease-in-out ${i * 0.8}s infinite alternate` }); e.style.setProperty('--x1', r() * W * 0.3 + 'px'); e.style.setProperty('--x2', W * (0.7 + r() * 0.3) + 'px'); }
      for (let i = 0; i < 24; i++) { const d = 2.5 + r() * 3.5, dur = 12 + r() * 12, e = add({ left: r() * W + 'px', top: 0, width: d + 'px', height: d + 'px', borderRadius: '50%', background: '#FFD27A', opacity: .35 + r() * .5, animation: `riseY ${dur}s linear ${-r() * dur}s infinite, sway ${2.5 + r() * 2}s ease-in-out infinite alternate` }); e.style.setProperty('--from', (H + 20) + 'px'); e.style.setProperty('--to', '-20px'); } break;
    case 'diamant': sparkles(['#FFFFFF', '#BFE9FF', '#7FD4FF'], 40);
      { const e = add({ left: 0, top: (-H * 0.8) + 'px', width: '240px', height: (H * 2.5) + 'px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.12),rgba(255,255,255,0))', animation: 'shimmer 9s linear infinite' }); e.style.setProperty('--w', (W + 900) + 'px'); } break;
  }
  updatePause();
}
// Hintergrund und Kugel-Animationen anhalten, wenn verdeckt (Fenster offen, Show, App im Hintergrund)
function updatePause() {
  const hide = document.hidden || sheet.classList.contains('open') || partyEl.style.display === 'block';
  $('#bg').classList.toggle('paused', hide);
  if (knobSvgEl && knobSvgEl.pauseAnimations) { if (document.hidden || sheet.classList.contains('open')) knobSvgEl.pauseAnimations(); else knobSvgEl.unpauseAnimations(); }
}
document.addEventListener('visibilitychange', () => { updatePause(); if (!document.hidden) { updateCoins(); if (sheetName === 'wheel' && !wheelSpinning) updateWheelUi(); } save(); });

// ---------- Werkzeugleiste ----------
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  Sfx.unlock();
  switch (b.dataset.act) {
    case 'wheel': openWheel(); break;
    case 'casino': Casino.open(); break;
    case 'shop': openShop(); break;
    case 'ach': openAch(); break;
    case 'stats': openStats(); break;
    case 'hist': openHist(); break;
    case 'pin': webkit.messageHandlers.pin.postMessage(''); break;
    case 'sound': S.sound = !S.sound; Sfx.on = S.sound; save(); drawTools(); showHint(S.sound ? 'Ton an' : 'Ton aus'); break;
  }
});
$('#coinPill').addEventListener('click', openShop);
$('#screen').addEventListener('click', () => { const t = valEl.textContent.replace(/−/g, '-'); if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => showHint('Kopiert'), () => { }); });
function showHint(t) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(e._t); e._t = setTimeout(() => e.style.opacity = 0, 1300); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) { if (e.key === 'c' && !String(getSelection())) $('#screen').click(); return; }   // Cmd+C kopiert, andere Kurzbefehle (Zoom, Neu laden) bleiben frei
  if (sheet.classList.contains('open')) { if (e.key === 'Escape') closeSheet(); else if (e.key === 'Enter') { e.preventDefault(); if (sheetName === 'wheel') spinWheel(); else if (sheetName === 'casino') Casino.enter(); else closeSheet(); } return; }
  const m = { Enter: '=', '=': '=', Escape: 'ac', Backspace: 'back', ',': '.', '.': '.', x: '*' }[e.key] || ('0123456789+-*/()%'.includes(e.key) ? e.key : null);
  if (!m) return; e.preventDefault();
  if (m === '=') pullLever(); else press(m);
});
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });   // kein Zoom bei Doppeltipp (touch-action: manipulation erledigt den Rest)

// Gemeinsames für das Casino
const App = { S, save, stat, inc, addStat, give, N, anim, openSheet, closeSheet, sheetInfo: t => sheetInfo.textContent = t, sheetBurst, updateCoins, queueToast,
  stake(n) { S.coins -= n; addStat('cas_bet', n); }, payout(n) { give(n); addStat('cas_win', n); } };

// ---------- Ränder auf dem iPhone ----------
// Die Höhe der App ergibt sich immer von selbst aus der sichtbaren Fläche (nie als feste Zahl, sonst kann unten etwas abgeschnitten werden).
// Hier werden nur die Abstände angepasst:
//  - unten: iOS lässt Web-Apps vom Home-Bildschirm unten einen Streifen nicht bemalen. Endet die sichtbare Fläche schon vor dem
//    Wisch-Strich, reicht ein kleiner Abstand (sonst der übliche Abstand zum Wisch-Strich).
//  - oben: iOS legt unter die Uhrzeit einen Weichzeichner, die Kopfzeile kommt darunter.
function fixHeight() {
  const de = document.documentElement;
  // nur Touch-Geräte: auf dem Mac gibt es weder Weichzeichner noch Streifen
  const standalone = navigator.maxTouchPoints > 0 && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches);
  const h = de.clientHeight, portrait = h >= de.clientWidth;
  const short = standalone && portrait && screen.height - h > 20;
  de.style.removeProperty('--full');
  de.style.setProperty('--padb', short ? '8px' : 'max(env(safe-area-inset-bottom), 10px)');
  de.classList.toggle('short', short);
  if (standalone) de.style.setProperty('--padt', 'calc(env(safe-area-inset-top) + 26px)'); else de.style.removeProperty('--padt');
}
fixHeight();
addEventListener('resize', () => { if (updateDesk()) { closeSheet(); sideShown = null; render(); } fixHeight(); updateLever(); fitDisplay(); });
addEventListener('orientationchange', () => setTimeout(fixHeight, 300));
addEventListener('load', fixHeight);
for (const ms of [300, 1000, 2500]) setTimeout(() => { fixHeight(); updateLever(); fitDisplay(); }, ms);    // iOS meldet die Größe beim Start manchmal erst spät
// ---------- Start ----------
Sfx.on = S.sound;
setupSide();
drawTools();
applyTheme(themeFree(THEMES.find(t => t.id === S.theme) || THEMES[0]) ? (THEMES.find(t => t.id === S.theme) || THEMES[0]) : THEMES[0]);
if (!owns(S.knob) || !SKINS.some(s => s.id === S.knob)) { S.knob = 'standard'; renderKnob(); }
updateCoins();
// offene Glücksrad-Gutschrift (App wurde mitten im Dreh geschlossen)
if (S.pending && S.pending.kind === 'wheel') { const a = S.pending.amount; S.pending = null; give(a); addStat('coins_won', a); save(); updateCoins(); queueToast({ icon: '★', head: 'Gutschrift', name: '+' + a + ' Münzen', desc: 'Vom Glücksrad-Dreh, der noch lief, als die App zu ging.' }, 0.8); }
