// Computer-Ansicht (Mac, breites Fenster): gleicher Aufbau wie das Windows-Programm.
// Aktiv, sobald das Fenster breit genug ist und es kein Touch-Gerät ist; das Handy bleibt davon unberührt.
'use strict';
const isDesk = () => document.documentElement.classList.contains('desk');
const SIDE_BG = { klassik: '#26272D', vegas: 'rgba(10,8,6,.78)', galaxie: 'rgba(6,26,14,.72)', neon: 'rgba(10,5,20,.78)', retro: 'rgba(36,10,4,.78)', rubin: 'rgba(20,2,10,.75)', diamant: 'rgba(6,14,34,.75)' };

// true, wenn sich die Ansicht geändert hat
function updateDesk() {
  const on = innerWidth >= 720 && !(navigator.maxTouchPoints > 0);
  if (on === isDesk()) return false;
  document.documentElement.classList.toggle('desk', on);
  return true;
}
updateDesk();

// ---------- Verlauf an der Seite ----------
let sideShown = null;                       // zuletzt gezeichneter Stand
function renderSide() {
  if (!isDesk()) return;
  document.documentElement.style.setProperty('--side-bg', SIDE_BG[theme.id] || SIDE_BG.klassik);
  document.documentElement.classList.toggle('side-closed', !!S.histClosed);
  const n = S.hist.length, list = $('#histList');
  $('#histCount').textContent = n || ''; $('#stripCount').textContent = n > 99 ? '99+' : n; $('#stripCount').style.display = n ? '' : 'none';
  if (sideShown && sideShown.length === n && sideShown.every((h, i) => h === S.hist[i])) return;      // nur neu zeichnen, wenn sich etwas geändert hat
  sideShown = S.hist.slice();
  list.innerHTML = '';
  if (!n) { list.appendChild(el('p', 'empty', 'Noch keine Rechnungen.')); return; }
  for (const [ex, v] of S.hist) {
    const b = el('button', 'side-item', `<div><small>${ex}</small><span>${fmt(v)}</span></div>`);
    b.onclick = () => useHist(v);
    list.appendChild(b);
  }
}
function setupSide() {
  $('#histClr').onclick = () => { S.hist = []; save(); renderSide(); };
  const fold = c => { S.histClosed = c; save(); renderSide(); };
  $('#histClose').onclick = () => fold(true);
  $('#histStrip').onclick = () => fold(false);
  if (/Mac/.test(navigator.platform)) $('#helpText').textContent = $('#helpText').textContent.replace('Strg+C', 'Cmd+C');
  // Anheften gibt es nur im eigenständigen Programm
  if (window.webkit && webkit.messageHandlers && webkit.messageHandlers.pin) document.documentElement.classList.add('native');
}
function setPinned(on) { const b = $('#tools [data-act=pin]'); b.classList.toggle('on', on); b.title = on ? 'Immer im Vordergrund: AN (klicken zum Ausschalten)' : 'Immer im Vordergrund'; }

// ---------- Theme-Karte wie im Windows-Programm ----------
function deskThemeCard(th, active, status) {
  const L = v => !v ? 'transparent' : v.includes('gradient') ? v : `linear-gradient(${v},${v})`;
  const key = (bg, border, glow) => `<i style="background:${border ? L(bg) + ' padding-box,' + L(border) + ' border-box' : bg};${border ? 'border:1px solid transparent;' : ''}${glow ? 'box-shadow:0 0 8px ' + glow : ''}"></i>`;
  const card = el('button', 'dtheme' + (active ? ' cur' : ''));
  card.innerHTML = `<div class="ks">${key(th.keyBg, th.keyBorder)}${key(th.fnBg, th.fnBorder)}${key(th.opBg, null, th.opGlow)}<u style="background:${bulbFill(th.bulbOn)}"></u></div><b></b><small></small>`;
  card.style.background = active ? `${L(th.bg)} padding-box` : `${L(th.bg)} padding-box,${L(th.cabBorder || 'rgba(255,255,255,.2)')} border-box`;
  if (th.bg.includes('conic')) card.style.background = th.bg;
  if (active) card.style.borderColor = th.accent;
  const b = card.querySelector('b'), s = card.querySelector('small');
  b.textContent = th.name; if (th.signFont) b.style.fontFamily = th.signFont;
  if (th.signGlow) b.style.filter = `drop-shadow(0 0 4px ${th.signGlow})`;
  if (th.signBrush) { b.style.background = th.signBrush; b.style.webkitBackgroundClip = 'text'; b.style.backgroundClip = 'text'; b.style.color = 'transparent'; } else b.style.color = th.disp;
  s.textContent = status; if (active) s.style.color = th.accent;
  return card;
}
