// Casino: Blackjack und Roulette (europäisch, alle Wetten wie am echten Tisch) – fürs Hochformat
'use strict';
const Casino = (() => {
  const TABLE_MAX = 5000, CHIPS = [1, 5, 10, 25, 100, 500];
  const chipColor = v => v >= 500 ? '#7A35C8' : v >= 100 ? '#232328' : v >= 25 ? '#1E8A4A' : v >= 10 ? '#2456C8' : v >= 5 ? '#C8202E' : '#7C828E';
  const chipText = v => v >= 1000 ? (v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + 'k' : String(v);
  let gid = 0;
  function chipSvg(v, size) {
    const c = chipColor(v), st = size * 0.14, r = (size - st) / 2, dash = Math.PI * (size - st) / 16, t = chipText(v), id = 'cg' + (++gid);
    return `<svg class="chipsvg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${blend(c, 'w', .18)}"/><stop offset="1" stop-color="${blend(c, 'b', .3)}"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="url(#${id})"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#fff" stroke-width="${st}" stroke-dasharray="${dash} ${dash}" opacity=".92"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.31}" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/>
      <text x="${size / 2}" y="${size / 2}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-weight="800" font-family="-apple-system,Helvetica,Arial" font-size="${size * (t.length >= 4 ? .24 : t.length === 3 ? .29 : .34)}">${t}</text></svg>`;
  }
  function chipRow(sel, click, size) {
    const row = el('div', 'chiprow');
    for (const v of CHIPS) { const b = el('button', v === sel ? 'on' : '', chipSvg(v, size)); b.onclick = () => { Sfx.unlock(); click(v, b, row); }; row.appendChild(b); }
    return row;
  }
  let onRo = false, root = null;

  function open() {
    App.openSheet('casino', 'Casino', body => {
      root = body;
      const tabs = el('div', 'tabs'), tb = el('button', 'btn', '♠ Blackjack'), tr = el('button', 'btn', '● Roulette');
      tabs.append(tb, tr); body.appendChild(tabs);
      const page = el('div'); body.appendChild(page);
      const note = Object.assign(el('p', 'note', 'Nur Spielmünzen, kein echtes Geld.'), { style: 'text-align:center' }); body.appendChild(note);
      const show = ro => { onRo = ro; note.style.display = ro && !isDesk() ? 'none' : ''; tb.classList.toggle('on', !ro); tr.classList.toggle('on', ro); page.innerHTML = ''; (ro ? (isDesk() ? buildRouletteDesk : buildRoulette) : buildBlackjack)(page); ui(); };
      tb.onclick = () => { if (!busy()) show(false); };
      tr.onclick = () => { if (!busy()) show(true); };
      if (isDesk()) tabs.appendChild(note);
      show(onRo);
    }, () => {
      App.anim.cancel('casino');
      if (bjPhase !== 0) { bj.dealerPlay(); settle(); }
      if (roSpinning && roCur) roDone(roCur.n, roCur.sum);
      root = null; bjVis = []; E = {}; App.updateCoins();
    });
  }
  const busy = () => bjPhase !== 0 || roSpinning;
  function ui() { App.sheetInfo(App.N(App.S.coins) + ' Münzen'); App.updateCoins(); if (onRo) roUi(); else bjUi(); }

  // =====================================================================
  // BLACKJACK
  // =====================================================================
  class Round {
    constructor() { this.shoe = []; this.dealer = []; this.hands = []; this.bets = []; this.active = 0; }
    shuffle() { this.shoe = []; for (let d = 0; d < 6; d++) for (let c = 0; c < 52; c++) this.shoe.push(c); for (let i = this.shoe.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.shoe[i], this.shoe[j]] = [this.shoe[j], this.shoe[i]]; } }
    draw() { if (!this.shoe.length) this.shuffle(); return this.shoe.pop(); }
    static points(c) { const k = c % 13; return k === 0 ? 11 : k >= 9 ? 10 : k + 1; }
    static value(cards) { let s = 0, a = 0; for (const c of cards) { s += Round.points(c); if (c % 13 === 0) a++; } while (s > 21 && a > 0) { s -= 10; a--; } return s; }
    static natural(h) { return h.length === 2 && Round.value(h) === 21; }
    get playerNatural() { return this.hands.length === 1 && Round.natural(this.hands[0]); }
    start(bet) { if (this.shoe.length < 78) this.shuffle(); this.dealer = []; this.hands = [[]]; this.bets = [bet]; this.active = 0; for (let i = 0; i < 2; i++) { this.hands[0].push(this.draw()); this.dealer.push(this.draw()); } }
    get splitOk() { return this.hands.length === 1 && this.hands[0].length === 2 && Round.points(this.hands[0][0]) === Round.points(this.hands[0][1]); }
    split() { const c = this.hands[0].pop(); this.hands.push([c]); this.bets.push(this.bets[0]); this.hands[0].push(this.draw()); this.hands[1].push(this.draw()); }
    dealerPlay() { if (this.playerNatural || this.hands.every(h => Round.value(h) > 21)) return; while (Round.value(this.dealer) < 17) this.dealer.push(this.draw()); }
    payout(i) {
      const v = Round.value(this.hands[i]), d = Round.value(this.dealer), b = this.bets[i];
      if (v > 21) return 0;
      if (Round.natural(this.dealer)) return this.playerNatural ? b : 0;
      if (this.playerNatural) return b + Math.floor((b * 3 + 1) / 2);
      if (d > 21 || v > d) return 2 * b;
      return v === d ? b : 0;
    }
    total() { let s = 0; for (let i = 0; i < this.hands.length; i++) s += this.payout(i); return s; }
  }
  const bj = new Round();
  let bjBet = 0, bjPhase = 0, bjVis = [], tbl = null, W = 340;
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'], SUITS = ['♠', '♥', '♦', '♣'];
  const RULES = 'Blackjack zahlt 3 zu 2  ·  Dealer steht bei 17';
  // Maße: Handy (hochkant) und Computer (wie das Windows-Programm, Tisch 716 × 536)
  const PHONE = { CW: 62, DY: 16, PY: 196, shoeX: () => W - 72, shoeY: 8, cx: [.42, .5, .27, .73], step: 30, step2: 22, span: 190, span2: 100, labX: 40, labY: 31, msg: '112px', msgH: '70px', bet: '300px', chips: '334px', chip: 46, btns: '406px', small: '15px', big: '27px' };
  const DESK = { CW: 78, DY: 18, PY: 222, shoeX: () => 622, shoeY: 14, cx: [.5, .5, .28, .74], step: 38, step2: 30, span: 260, span2: 150, labX: 48, labY: 40, msg: '140px', msgH: '70px', bet: '352px', chips: '390px', chip: 52, btns: '466px', small: '17px', big: '32px' };
  let M = PHONE;
  let E = {};

  // Tisch in fester Größe, der als Ganzes in das Fenster eingepasst wird
  function deskTable(page, h) {
    const body = root.getBoundingClientRect(), k = Math.min(1, (body.width - 10) / 730, (body.bottom - page.getBoundingClientRect().top) / (h + 14));
    const wrap = el('div', 'dtable-wrap'), felt = el('div', 'felt dtable');
    wrap.style.width = 730 * k + 'px'; wrap.style.height = (h + 14) * k + 'px'; felt.style.transform = `scale(${k})`;
    wrap.appendChild(felt); page.appendChild(wrap);
    return felt;
  }

  function buildBlackjack(page) {
    const desk = isDesk(); M = desk ? DESK : PHONE;
    const felt = desk ? deskTable(page, 536) : el('div', 'felt'); if (!desk) page.appendChild(felt);
    tbl = el('div'); tbl.id = 'bjTable'; felt.appendChild(tbl);
    W = desk ? 716 : felt.clientWidth - 12 || 340;
    for (let i = 4; i >= 0; i--) { const b = cardEl(-1, false); b.style.left = (M.shoeX() + i * 2) + 'px'; b.style.top = (M.shoeY + i * 2) + 'px'; tbl.appendChild(b); }
    E.msg = el('div', 'cas-msg'); Object.assign(E.msg.style, { position: 'absolute', left: 0, right: 0, top: M.msg, height: M.msgH }); tbl.appendChild(E.msg);
    E.labs = [0, 1, 2].map(() => { const l = el('div', 'bj-lab'); tbl.appendChild(l); return l; });
    E.bet = el('div'); Object.assign(E.bet.style, { position: 'absolute', left: 0, right: 0, top: M.bet, textAlign: 'center', fontSize: '18px', fontWeight: 800, color: '#FFE7A3' }); tbl.appendChild(E.bet);
    E.chips = chipRow(-1, v => addBet(v), M.chip); Object.assign(E.chips.style, { position: 'absolute', left: 0, right: 0, top: M.chips }); tbl.appendChild(E.chips);
    const btn = (t, gold, f) => { const b = el('button', 'btn ' + (gold ? 'gold' : 'felt-btn'), t); b.onclick = f; return b; };
    E.betBtns = el('div', 'btnrow'); E.playBtns = el('div', 'btnrow');
    for (const r of [E.betBtns, E.playBtns]) { Object.assign(r.style, { position: 'absolute', left: 0, right: 0, top: M.btns }); tbl.appendChild(r); }
    E.clear = btn('Löschen', false, () => { if (bjPhase === 0) { bjBet = 0; ui(); } });
    E.all = btn('Alles', false, () => { if (bjPhase === 0) { bjBet = Math.min(App.S.coins, TABLE_MAX); ui(); } });
    E.deal = btn('GEBEN', true, deal); E.deal.style.flex = '1.5';
    E.betBtns.append(E.clear, E.all, E.deal);
    E.hit = btn('Karte', true, hit); E.stand = btn('Halten', false, stand); E.dbl = btn('Verdoppeln', false, dbl); E.spl = btn('Teilen', false, splitHand);
    for (const b of [E.hit, E.stand, E.dbl, E.spl]) { b.style.fontSize = '14px'; E.playBtns.appendChild(b); }
    if (desk) for (const [b, w] of [[E.clear, 120], [E.all, 120], [E.deal, 190], [E.hit, 140], [E.stand, 140], [E.dbl, 140], [E.spl, 140]]) { b.style.width = w + 'px'; b.style.flex = 'none'; b.style.fontSize = ''; }
    say(RULES, 0);
    // laufende Runde nach Fensterwechsel wieder zeigen
    if (bjVis.length) { const old = bjVis; bjVis = []; old.forEach((l, slot) => l.forEach(c => { const cv = addCard(slot, c.card, c.up); cv.landed = true; })); for (let s = 0; s < bjVis.length; s++) layout(s, 0.01, null); }
  }
  function say(text, style) {
    E.msg.textContent = text;
    Object.assign(E.msg.style, { fontSize: style === 0 ? M.small : M.big, fontWeight: style === 0 ? 600 : 900,
      color: style === 1 ? '#FFE08A' : style === 2 ? '#FF9C9C' : style === 3 ? '#fff' : 'rgba(243,233,198,.56)' });
  }
  function cardEl(card, up) {
    const c = el('div', 'card-el');
    if (card >= 0) {
      const s = Math.floor(card / 13), col = s === 1 || s === 2 ? '#C8102E' : '#16161A', r = RANKS[card % 13];
      const f = el('div', 'face', `<div class="c1" style="color:${col}">${r}<i>${SUITS[s]}</i></div><div class="mid" style="color:${col}">${SUITS[s]}</div><div class="c2" style="color:${col}">${r}<i>${SUITS[s]}</i></div>`);
      c.appendChild(f);
    }
    const b = el('div', 'back'); if (card >= 0 && up) b.style.display = 'none'; c.appendChild(b);
    return c;
  }
  function addCard(slot, card, up) {
    while (bjVis.length <= slot) bjVis.push([]);
    const cv = { card, up, x: M.shoeX(), y: M.shoeY, landed: false, el: cardEl(card, up) };
    cv.el.style.left = cv.x + 'px'; cv.el.style.top = cv.y + 'px';
    tbl.appendChild(cv.el); bjVis[slot].push(cv);
    return cv;
  }
  function targetX(slot, k) {
    const n = bjVis[slot].length, two = bj.hands.length > 1;
    const cx = W * (slot === 0 ? M.cx[0] : !two ? M.cx[1] : M.cx[slot + 1]);
    const step = n <= 1 ? 0 : Math.min(slot > 0 && two ? M.step2 : M.step, (slot > 0 && two ? M.span2 : M.span) / (n - 1));
    return cx - (M.CW + step * (n - 1)) / 2 + k * step;
  }
  function layout(slot, dur, then) {
    const list = bjVis[slot].slice(), from = list.map(c => [c.x, c.y]), to = list.map((c, k) => [targetX(slot, k), slot === 0 ? M.DY : M.PY]);
    list.forEach((c, k) => c.el.style.zIndex = 10 + k);
    App.anim.add(dur, u => {
      const e = 1 - (1 - u) ** 3;
      list.forEach((c, k) => { c.x = from[k][0] + (to[k][0] - from[k][0]) * e; c.y = from[k][1] + (to[k][1] - from[k][1]) * e; c.el.style.left = c.x + 'px'; c.el.style.top = c.y + 'px'; });
      labels();
    }, then, 'casino');
  }
  function fly(slot, idx, up, then) {
    const card = slot === 0 ? bj.dealer[idx] : bj.hands[slot - 1][idx];
    const cv = addCard(slot, card, up);
    Sfx.play('card');
    layout(slot, 0.32, () => { cv.landed = true; labels(); then && then(); });
  }
  function labels() {
    if (!E.labs) return;
    for (let i = 0; i < 3; i++) {
      const lab = E.labs[i], cards = i < bjVis.length ? bjVis[i].filter(c => c.landed && c.up) : [];
      lab.style.display = cards.length ? 'flex' : 'none';
      if (!cards.length) continue;
      const v = Round.value(cards.map(c => c.card)), act = bjPhase === 2 && i === bj.active + 1;
      lab.textContent = v;
      lab.style.borderColor = act ? '#FFD36B' : 'rgba(255,255,255,.25)';
      lab.style.background = v > 21 ? 'rgba(163,16,28,.88)' : act ? 'rgba(128,90,16,.88)' : 'rgba(0,0,0,.75)';
      lab.style.left = Math.max(2, Math.min(...bjVis[i].map(c => c.x)) - M.labX) + 'px'; lab.style.top = ((i === 0 ? M.DY : M.PY) + M.labY) + 'px';
    }
  }
  function enable(b, on) { b.disabled = !on; }
  function bjUi() {
    if (!E.bet || !document.body.contains(E.bet)) return;
    if (bjPhase === 0) bjBet = Math.min(bjBet, Math.min(App.S.coins, TABLE_MAX));
    E.bet.textContent = bjPhase === 0 ? 'Dein Einsatz: ' + App.N(bjBet) : bj.bets.length > 1 ? 'Einsatz: ' + App.N(bj.bets[0]) + '  |  ' + App.N(bj.bets[1]) : 'Einsatz: ' + App.N(bj.bets[0]);
    E.betBtns.style.display = bjPhase === 0 ? 'flex' : 'none'; E.playBtns.style.display = bjPhase === 0 ? 'none' : 'flex';
    E.chips.style.opacity = bjPhase === 0 ? 1 : 0.25; E.chips.style.pointerEvents = bjPhase === 0 ? '' : 'none';
    enable(E.deal, bjBet > 0); enable(E.clear, bjBet > 0); enable(E.all, App.S.coins > 0);
    const my = bjPhase === 2;
    enable(E.hit, my); enable(E.stand, my);
    enable(E.dbl, my && bj.hands[bj.active].length === 2 && App.S.coins >= bj.bets[bj.active]);
    enable(E.spl, my && bj.splitOk && App.S.coins >= bj.bets[0]);
    labels();
  }
  function addBet(v) {
    if (bjPhase !== 0) return;
    const max = Math.min(App.S.coins, TABLE_MAX);
    if (bjBet + v > max) { Sfx.play('buzz'); say(App.S.coins === 0 ? 'Keine Münzen mehr. Ab ans Glücksrad!' : bjBet + v > TABLE_MAX ? 'Höchsteinsatz: ' + App.N(TABLE_MAX) : 'So viele Münzen hast du nicht', 0); return; }
    bjBet += v; Sfx.play('chip'); ui();
  }
  function keep() { App.S.pending = { kind: 'bj', dealer: bj.dealer.slice(), hands: bj.hands.map(h => h.slice()), bets: bj.bets.slice() }; App.save(); }
  function deal() {
    if (bjPhase !== 0) return;
    const bet = Math.min(bjBet, Math.min(App.S.coins, TABLE_MAX));
    if (bet <= 0) { say(App.S.coins === 0 ? 'Keine Münzen mehr. Ab ans Glücksrad!' : 'Setz zuerst ein paar Chips', 0); return; }
    for (const l of bjVis) for (const c of l) c.el.remove();
    bjVis = [];
    App.stake(bet); App.inc('bj_hands'); bj.start(bet); bjPhase = 1; say(RULES, 0); keep(); ui();
    fly(1, 0, true, () => fly(0, 0, true, () => fly(1, 1, true, () => fly(0, 1, false, () => {
      if (Round.natural(bj.dealer) || Round.natural(bj.hands[0])) reveal(); else { bjPhase = 2; ui(); }
    }))));
  }
  function hit() {
    if (bjPhase !== 2) return;
    bjPhase = 1; const h = bj.hands[bj.active]; h.push(bj.draw()); keep(); ui();
    fly(bj.active + 1, h.length - 1, true, () => { if (Round.value(h) >= 21) next(); else { bjPhase = 2; ui(); } });
  }
  function stand() { if (bjPhase !== 2) return; bjPhase = 1; next(); }
  function dbl() {
    const h = bjPhase === 2 ? bj.hands[bj.active] : null;
    if (!h || h.length !== 2 || App.S.coins < bj.bets[bj.active]) return;
    bjPhase = 1; App.stake(bj.bets[bj.active]); bj.bets[bj.active] *= 2; h.push(bj.draw()); keep(); ui();
    fly(bj.active + 1, 2, true, next);
  }
  function splitHand() {
    if (bjPhase !== 2 || !bj.splitOk || App.S.coins < bj.bets[0]) return;
    bjPhase = 1; App.stake(bj.bets[0]); bj.split(); keep();
    const moved = bjVis[1].pop(); bjVis.push([moved]); ui();
    layout(1, 0.25, null);
    layout(2, 0.25, () => fly(1, 1, true, () => fly(2, 1, true, () => { bj.active = -1; next(); })));
  }
  function next() {
    bj.active++;
    while (bj.active < bj.hands.length && Round.value(bj.hands[bj.active]) >= 21) bj.active++;
    if (bj.active < bj.hands.length) { bjPhase = 2; ui(); return; }
    bj.active = bj.hands.length - 1; reveal();
  }
  function reveal() {
    bjPhase = 1; ui();
    const hole = bjVis[0][1]; let flipped = false;
    Sfx.play('card');
    App.anim.add(0.36, u => { hole.el.style.transform = `scaleX(${Math.abs(1 - 2 * u)})`; if (!flipped && u >= 0.5) { flipped = true; hole.el.querySelector('.back').style.display = 'none'; } },
      () => { hole.el.style.transform = ''; hole.el.querySelector('.back').style.display = 'none'; hole.up = true; labels(); bj.dealerPlay(); dealerCard(2); }, 'casino');
  }
  function dealerCard(i) {
    if (i < bj.dealer.length) App.anim.add(0.3, null, () => fly(0, i, true, () => dealerCard(i + 1)), 'casino');
    else App.anim.add(0.25, null, settle, 'casino');
  }
  function settle() {
    const pay = bj.total(), net = pay - bj.bets.reduce((a, b) => a + b, 0);
    App.payout(pay); App.S.pending = null;
    const natural = bj.hands.length === 1 && Round.natural(bj.hands[0]);
    if (net > 0) {
      App.inc('bj_wins'); say((natural ? 'BLACKJACK!  +' : 'Gewonnen!  +') + App.N(net), 1); Sfx.tail(natural ? 'medium' : 'small');
      const r = tbl.getBoundingClientRect(); App.sheetBurst(r.left + r.width / 2, r.top + 230, Math.min(70, 14 + Math.floor(net / 4)) + (natural ? 20 : 0));
    } else if (net === 0) { say('Unentschieden, Einsatz zurück', 3); Sfx.tail('ding'); }
    else { const bust = bj.hands.every(h => Round.value(h) > 21); say((bust ? 'Überkauft!  −' : Round.natural(bj.dealer) ? 'Dealer hat Blackjack  −' : 'Dealer gewinnt  −') + App.N(-net), 2); Sfx.tail('knapp'); }
    bjPhase = 0; App.save(); ui();
  }

  // =====================================================================
  // ROULETTE
  // =====================================================================
  const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const roBrush = n => n === 0 ? '#158A48' : RED.has(n) ? '#B81424' : '#17171B';
  const nums = k => k.slice(1).split('-').map(Number);
  function hit_(k, n) {
    if (k[0] === 'n') return Number(k.slice(1)) === n;
    if (k[0] === 'g') return nums(k).includes(n);
    if (n === 0) return false;
    switch (k) { case 'red': return RED.has(n); case 'black': return !RED.has(n); case 'even': return n % 2 === 0; case 'odd': return n % 2 === 1; case 'low': return n <= 18; case 'high': return n >= 19; }
    const i = Number(k[1]);
    return k[0] === 'd' ? Math.floor((n - 1) / 12) === i - 1 : (n - 1) % 3 === i - 1;
  }
  const pays = k => k[0] === 'n' ? 35 : k[0] === 'g' ? 36 / nums(k).length - 1 : k.length === 2 ? 2 : 1;
  const payout = (bets, n) => { let s = 0; for (const k in bets) if (hit_(k, n)) s += bets[k] * (pays(k) + 1); return s; };
  let roCur = null, roBets = {}, roLast = {}, roChip = 5, roSpinning = false, roPending = 0, roWheelA = 0, roBallRel = 0, roHist = [], roLit = null, removeMode = false;
  const R = {};
  const cells = {}, spots = {};

  // Roulette fürs Hochformat: oben Ansage, in der Mitte das ganze Setzfeld (ohne Scrollen), unten Chips und Knöpfe.
  // Der Kessel erscheint groß über dem Feld, sobald gedreht wird.
  function buildRoulette(page) {
    const body = page.parentElement, br = body.getBoundingClientRect();
    const avail = br.bottom - page.getBoundingClientRect().top - parseFloat(getComputedStyle(body).paddingBottom) - 4;
    const felt = el('div', 'felt ro-felt'); felt.style.height = Math.max(520, avail) + 'px'; page.appendChild(felt);
    // Ansage
    const info = el('div', 'ro-bar'); felt.appendChild(info);
    R.num = el('div', 'ro-num', roHist.length ? roHist[0] : '?'); if (roHist.length) R.num.style.background = roBrush(roHist[0]);
    const txt = el('div', 'ro-txt'); R.msg = el('div', 'ro-msg', 'Platziere deine Chips!'); R.sub = el('div', 'ro-sub', 'Tipp auf Felder, Linien oder Kreuzungen'); txt.append(R.msg, R.sub);
    R.hist = el('div', 'ro-hist');
    const help = el('button', 'ro-help-btn', '?');
    info.append(R.num, txt, R.hist, help);
    // Setzfeld
    const wrap = el('div', 'ro-wrap'); felt.appendChild(wrap);
    // Chips und Knöpfe
    R.chips = chipRow(roChip, (v, b, row) => { roChip = v; Sfx.play('chip'); for (const x of row.children) x.classList.toggle('on', x === b); }, 40);
    R.chips.classList.add('ro-chips'); felt.appendChild(R.chips);
    const row = el('div', 'btnrow ro-btns'); felt.appendChild(row);
    const btn = (t, gold, f) => { const b = el('button', 'btn ' + (gold ? 'gold' : 'felt-btn'), t); b.onclick = f; row.appendChild(b); return b; };
    R.mode = btn('✕', false, () => { removeMode = !removeMode; R.mode.classList.toggle('on', removeMode); rsay(removeMode ? 'Entfernen an' : 'Platziere deine Chips!', removeMode ? 'Tipp auf einen Chip, um ihn wegzunehmen.' : '', removeMode ? '#FF9C9C' : '#F3E9C6'); });
    R.mode.classList.add('ro-mode'); R.mode.classList.toggle('on', removeMode); R.mode.setAttribute('aria-label', 'Chips entfernen');
    R.clear = btn('Löschen', false, () => { if (!roSpinning) { roBets = {}; ui(); } });
    R.again = btn('Nochmal', false, again);
    R.spin = btn('DREHEN', true, () => spinTo(Math.floor(Math.random() * 37))); R.spin.style.flex = '1.6';
    // Hilfe
    const helpBox = el('div', 'ro-ov ro-helpbox', `<div><b>So setzt du</b><p>Tipp auf ein Feld für einen Chip. Die kleinen Punkte auf Linien und Kreuzungen sind Wetten auf mehrere Zahlen:</p>
      <p>Linie zwischen 2 Zahlen: 17:1<br>Kreuzung von 4 Zahlen (Ecke): 8:1<br>Linker Rand neben einer Reihe: 3 Zahlen 11:1<br>Linker Rand zwischen zwei Reihen: 6 Zahlen 5:1<br>Punkte an der 0: 0 mit 1, 2 oder 3 (17:1), Trio (11:1), die ersten Vier (8:1)</p>
      <p>Zahl 35:1 · Dutzend und Kolonne 2:1 · Rot/Schwarz, Gerade/Ungerade, 1–18/19–36: 1:1. Die 0 schlägt alle Außenfelder.</p>
      <p>✕ unten links: Chips antippen, um sie wegzunehmen.</p><span>Tippen zum Schließen</span></div>`);
    helpBox.onclick = () => helpBox.style.display = 'none'; help.onclick = () => helpBox.style.display = 'flex';
    felt.appendChild(helpBox);
    // Kessel (Großansicht beim Drehen)
    R.ov = el('div', 'ro-ov ro-wheelov'); felt.appendChild(R.ov);
    Object.assign(R.ov.style, { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 20, display: 'none', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' });
    const RR = 112;
    R.ov.innerHTML = '<div class="ro-wheel">' + wheelSvg() + '</div><div class="ro-ovmsg"></div><div class="ro-ovsub"></div>';
    R.disc = R.ov.querySelector('#roDisc'); R.ball = R.ov.querySelector('#roBall'); R.ovMsg = R.ov.querySelector('.ro-ovmsg'); R.ovSub = R.ov.querySelector('.ro-ovsub');
    R.disc.setAttribute('transform', `rotate(${roWheelA} ${RR} ${RR})`); placeBall(88);
    R.ov.onclick = () => { if (!roSpinning) hideWheel(); };
    if (roSpinning) R.ov.style.display = 'flex';
    // Setzfeld an den freien Platz anpassen
    const board = el('div'); board.id = 'roBoard'; wrap.appendChild(board);
    const BW = Math.min(380, wrap.clientWidth - 12), BH = wrap.clientHeight - 6;
    const OC = 30, GX = 2 * OC + 4, CW = (BW - GX) / 3, ZH = 34, CBH = 30;
    const RH = Math.max(26, Math.min(40, (BH - ZH - CBH - 4) / 12)), GY = ZH;
    const SP = Math.round(Math.max(16, Math.min(22, RH * 0.58)));
    board.style.width = BW + 'px'; board.style.height = (GY + 12 * RH + CBH + 4) + 'px';
    board.style.setProperty('--sp', SP + 'px'); board.style.fontSize = (RH >= 31 ? 15 : 13) + 'px';
    R.chipCell = Math.round(Math.min(28, RH * 0.8)); R.chipSpot = Math.round(Math.min(22, RH * 0.64));
    for (const k in cells) delete cells[k]; for (const k in spots) delete spots[k];
    const cell = (key, text, x, y, w, h, bg, vert) => {
      const c = el('div', 'ro-cell' + (vert ? ' v' : ''), text);
      Object.assign(c.style, { left: x + 1 + 'px', top: y + 1 + 'px', width: w - 2 + 'px', height: h - 2 + 'px', background: bg });
      if (vert) c.style.fontSize = Math.min(12.5, (h - 8) / (String(text).length * 0.62)).toFixed(1) + 'px';   // hochkant: Schrift passt immer ins Feld
      tap(c, () => put(key, c)); board.appendChild(c); cells[key] = { el: c, x: x + w / 2, y: y + h / 2, w };
    };
    cell('n0', '0', GX, 0, 3 * CW, GY - 2, roBrush(0));
    for (let n = 1; n <= 36; n++) cell('n' + n, n, GX + (n - 1) % 3 * CW, GY + Math.floor((n - 1) / 3) * RH, CW, RH, roBrush(n));
    const dark = 'rgba(0,0,0,.22)';
    for (let c = 1; c <= 3; c++) cell('c' + c, '2:1', GX + (c - 1) * CW, GY + 12 * RH + 4, CW, CBH, dark);
    for (let d = 1; d <= 3; d++) cell('d' + d, d + '. Dutzend', OC + 2, GY + (d - 1) * 4 * RH, OC, 4 * RH, dark, true);
    [['low', '1–18', dark], ['even', 'Gerade', dark], ['red', 'Rot', roBrush(1)], ['black', 'Schwarz', roBrush(2)], ['odd', 'Ungerade', dark], ['high', '19–36', dark]]
      .forEach((o, i) => cell(o[0], o[1], 0, GY + i * 2 * RH, OC, 2 * RH, o[2], true));
    // Wetten auf Linien und Kreuzungen
    const spot = (ns, name, x, y) => {
      const key = 'g' + ns.join('-'), s = el('div', 'ro-spot', '<i></i>');
      s.style.left = x + 'px'; s.style.top = y + 'px';
      tap(s, () => { flash(ns, s); put(key, s); });
      board.appendChild(s); spots[key] = { el: s, x, y, name, ns };
    };
    for (let n = 1; n <= 36; n++) {
      const col = (n - 1) % 3, row = Math.floor((n - 1) / 3);
      if (n % 3 !== 0) spot([n, n + 1], 'Cheval', GX + (col + 1) * CW, GY + row * RH + RH / 2);
      if (n <= 33) spot([n, n + 3], 'Cheval', GX + col * CW + CW / 2, GY + (row + 1) * RH);
      if (n % 3 !== 0 && n <= 32) spot([n, n + 1, n + 3, n + 4], 'Carré', GX + (col + 1) * CW, GY + (row + 1) * RH);
    }
    for (let s = 1; s <= 34; s += 3) {
      const row = Math.floor((s - 1) / 3);
      spot([s, s + 1, s + 2], 'Transversale', GX, GY + row * RH + RH / 2);
      if (s <= 31) spot([s, s + 1, s + 2, s + 3, s + 4, s + 5], 'Sixain', GX, GY + (row + 1) * RH);
    }
    for (let n = 1; n <= 3; n++) spot([0, n], 'Cheval', GX + (n - 1) * CW + CW / 2, GY);
    spot([0, 1, 2], 'Trio', GX + CW, GY); spot([0, 2, 3], 'Trio', GX + 2 * CW, GY); spot([0, 1, 2, 3], 'Die ersten Vier', GX, GY);
    R.chipLayer = el('div'); board.appendChild(R.chipLayer);
    if (roLit) light(roLit);
  }
  function wheelSvg() {
    const RR = 112, half = Math.PI / 37; let segs = '';
    for (let i = 0; i < 37; i++) {
      const a = i * 2 * Math.PI / 37;
      segs += `<path d="M${RR},${RR} L${RR + RR * Math.sin(a - half)},${RR - RR * Math.cos(a - half)} A${RR},${RR} 0 0 1 ${RR + RR * Math.sin(a + half)},${RR - RR * Math.cos(a + half)} Z" fill="${roBrush(ORDER[i])}" stroke="#C8A04A" stroke-width=".8"/>`
        + `<text transform="rotate(${i * 360 / 37} ${RR} ${RR})" x="${RR}" y="10" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="-apple-system,Arial">${ORDER[i]}</text>`;
    }
    return `<svg viewBox="-14 -14 252 252"><defs>
      <linearGradient id="rwood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A5428"/><stop offset=".25" stop-color="#B97A3E"/><stop offset=".5" stop-color="#6A3A17"/><stop offset=".75" stop-color="#A86B35"/><stop offset="1" stop-color="#4E2A10"/></linearGradient>
      <linearGradient id="rgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C4"/><stop offset=".25" stop-color="#E9C55B"/><stop offset=".5" stop-color="#B8861B"/><stop offset=".75" stop-color="#F6DC8A"/><stop offset="1" stop-color="#8C6412"/></linearGradient>
      <radialGradient id="rcone" cx=".42" cy=".38" r=".68" fx=".35" fy=".3"><stop offset="0" stop-color="#A8713C"/><stop offset=".55" stop-color="#6A3A17"/><stop offset="1" stop-color="#2E1808"/></radialGradient>
      <radialGradient id="rball" cx=".42" cy=".38" r=".68" fx=".35" fy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#F0F0F4"/><stop offset="1" stop-color="#8A8C96"/></radialGradient></defs>
      <circle cx="${RR}" cy="${RR}" r="126" fill="url(#rwood)" stroke="#2E1808" stroke-width="2"/><circle cx="${RR}" cy="${RR}" r="${RR + 3}" fill="url(#rgold)"/>
      <g id="roDisc">${segs}<circle cx="${RR}" cy="${RR}" r="66" fill="url(#rcone)" stroke="#E9C55B" stroke-width="2"/><path d="M112,66 L112,158 M66,112 L158,112" stroke="url(#rgold)" stroke-width="5" stroke-linecap="round"/><circle cx="${RR}" cy="${RR}" r="17" fill="url(#rgold)" stroke="#8C6412" stroke-width="1.5"/></g>
      <circle id="roBall" r="6" fill="url(#rball)" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.8))"/></svg>`;
  }
  // Roulette am Computer: Aufbau wie im Windows-Programm (Kessel links, Setzfeld quer darunter, alles gleichzeitig sichtbar)
  function buildRouletteDesk(page) {
    const t = el('div', 'dro'); deskTable(page, 546).appendChild(t);
    R.ov = R.ovMsg = R.ovSub = null; removeMode = false;
    const wheel = el('div', 'ro-wheel', wheelSvg()); t.appendChild(wheel);
    R.disc = wheel.querySelector('#roDisc'); R.ball = wheel.querySelector('#roBall');
    R.disc.setAttribute('transform', `rotate(${roWheelA} 112 112)`); placeBall(88);
    R.num = el('div', 'ro-num', roHist.length ? roHist[0] : '?'); if (roHist.length) R.num.style.background = roBrush(roHist[0]);
    R.msg = el('div', 'ro-msg', 'Platziere deine Chips!'); R.sub = el('div', 'ro-sub'); R.hist = el('div', 'ro-hist');
    R.chips = chipRow(roChip, (v, b, row) => { roChip = v; Sfx.play('chip'); for (const x of row.children) x.classList.toggle('on', x === b); }, 52);
    const row = el('div', 'btnrow'); t.append(R.num, R.msg, R.sub, R.hist, R.chips, row);
    const btn = (x, w, gold, f) => { const b = el('button', 'btn ' + (gold ? 'gold' : 'felt-btn'), x); b.style.width = w + 'px'; b.onclick = f; row.appendChild(b); return b; };
    R.clear = btn('Löschen', 108, false, () => { if (!roSpinning) { roBets = {}; ui(); } });
    R.again = btn('Wiederholen', 130, false, again); R.again.style.padding = 0; R.again.title = 'Die Einsätze vom letzten Dreh noch einmal setzen';
    R.spin = btn('DREHEN', 166, true, () => spinTo(Math.floor(Math.random() * 37)));
    const board = el('div'); board.id = 'roBoard'; t.appendChild(board);
    for (const k in cells) delete cells[k]; for (const k in spots) delete spots[k];
    R.chipCell = 34; R.chipSpot = 24;
    const clear = key => e => { e.preventDefault(); if (!roSpinning && roBets[key]) { delete roBets[key]; ui(); } };
    const cell = (key, text, x, y, w, h, bg, out) => {
      const c = el('div', 'ro-cell' + (out ? ' out' : ''), text);
      Object.assign(c.style, { left: x + 'px', top: y + 'px', width: w - 2 + 'px', height: h - 2 + 'px', background: bg });
      tap(c, () => put(key, c)); c.oncontextmenu = clear(key); board.appendChild(c);
      cells[key] = { el: c, x: x + w / 2 - 1, y: y + h / 2 - 1, w, chipX: w > 60 ? x + w - 2 - (w > 150 ? 27 : 17) : x + w / 2 - 1 };      // Chip neben die Schrift
    };
    const GX = 46, CW = 50, CH = 44, dark = 'rgba(0,0,0,.22)', bottom = 3 * CH;
    cell('n0', '0', 0, 0, 44, 3 * CH, roBrush(0));
    for (let n = 1; n <= 36; n++) cell('n' + n, n, GX + Math.floor((n - 1) / 3) * CW, (2 - (n - 1) % 3) * CH, CW, CH, roBrush(n));
    for (let c = 1; c <= 3; c++) cell('c' + c, '2:1', GX + 12 * CW, (3 - c) * CH, 48, CH, dark, true);
    for (let d = 1; d <= 3; d++) cell('d' + d, d + '. Dutzend', GX + (d - 1) * 4 * CW, bottom + 4, 4 * CW, 42, dark, true);
    [['low', '1–18', dark], ['even', 'Gerade', dark], ['red', 'Rot', roBrush(1)], ['black', 'Schwarz', roBrush(2)], ['odd', 'Ungerade', dark], ['high', '19–36', dark]]
      .forEach((o, i) => cell(o[0], o[1], GX + i * 2 * CW, bottom + 48, 2 * CW, 42, o[2], true));
    const spot = (ns, name, x, y) => {
      const key = 'g' + ns.join('-'), s = el('div', 'ro-spot', '<i></i>');
      s.style.left = x + 'px'; s.style.top = y + 'px'; s.title = name + ': ' + ns.join(' · ') + '  (zahlt ' + pays(key) + ':1)';
      tap(s, () => put(key, s)); s.oncontextmenu = clear(key);
      const hl = on => { if (on && roSpinning) return; for (const n of ns) cells['n' + n].el.classList.toggle('hl', on); };
      s.onpointerenter = () => hl(true); s.onpointerleave = () => hl(false);
      board.appendChild(s); spots[key] = { el: s, x, y, name, ns };
    };
    const colX = n => GX + Math.floor((n - 1) / 3) * CW, rowY = n => (2 - (n - 1) % 3) * CH;
    for (let n = 1; n <= 36; n++) {
      if (n % 3 !== 0) spot([n, n + 1], 'Cheval', colX(n) + CW / 2, rowY(n));
      if (n <= 33) spot([n, n + 3], 'Cheval', colX(n) + CW, rowY(n) + CH / 2);
      if (n % 3 !== 0 && n <= 32) spot([n, n + 1, n + 3, n + 4], 'Carré', colX(n) + CW, rowY(n));
    }
    for (let s = 1; s <= 34; s += 3) {
      spot([s, s + 1, s + 2], 'Transversale', colX(s) + CW / 2, bottom);
      if (s <= 31) spot([s, s + 1, s + 2, s + 3, s + 4, s + 5], 'Sixain', colX(s) + CW, bottom);
    }
    for (let n = 1; n <= 3; n++) spot([0, n], 'Cheval', GX, rowY(n) + CH / 2);
    spot([0, 1, 2], 'Trio', GX, 2 * CH); spot([0, 2, 3], 'Trio', GX, CH); spot([0, 1, 2, 3], 'Die ersten Vier', GX, bottom);
    R.chipLayer = el('div'); board.appendChild(R.chipLayer);
    t.appendChild(el('div', 'rules', 'Linksklick: setzen  ·  Rechtsklick: leeren  ·  Zahl 35:1  ·  Dutzend/Kolonne 2:1  ·  Rest 1:1\nAuf Linien und Kreuzungen: 2 Zahlen 17:1  ·  Ecke (4) 8:1  ·  unterer Rand: 3 Zahlen 11:1, zwischen zwei Reihen 6 Zahlen 5:1'));
    if (roLit) light(roLit);
  }  // sofort beim Berühren auslösen; jede Berührung zählt genau einmal
  function tap(elm, f) { elm.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); Sfx.unlock(); f(); }); }
  let wheelHideT = 0;
  function showWheel() { if (!R.ov) return; clearTimeout(wheelHideT); R.ov.style.display = 'flex'; R.ov.style.opacity = 1; R.ovMsg.textContent = 'Nichts geht mehr!'; R.ovMsg.style.color = '#F3E9C6'; R.ovSub.textContent = ''; }
  function hideWheel() { clearTimeout(wheelHideT); if (!R.ov) return; R.ov.style.opacity = 0; wheelHideT = setTimeout(() => { if (R.ov) R.ov.style.display = 'none'; }, 250); }  function flash(ns, s) {
    const hl = ns.map(n => cells['n' + n].el);
    s.classList.add('hl'); hl.forEach(e => e.classList.add('hl'));
    setTimeout(() => { s.classList.remove('hl'); hl.forEach(e => e.classList.remove('hl')); }, 450);
  }
  function rsay(t, sub, col) { R.msg.textContent = t; R.msg.style.color = col; R.sub.textContent = sub; }
  function put(key, target) {
    if (roSpinning) return;
    if (removeMode) { if (roBets[key]) { delete roBets[key]; Sfx.play('chip'); ui(); } return; }
    const old = roBets[key] || 0, sum = Object.values(roBets).reduce((a, b) => a + b, 0);
    if (sum + roChip > App.S.coins) { Sfx.play('buzz'); rsay(App.S.coins === 0 ? 'Keine Münzen mehr!' : 'Nicht genug Münzen!', App.S.coins === 0 ? 'Am Glücksrad gibt es neue.' : 'Nimm einen kleineren Chip.', '#FF9C9C'); return; }
    if (old + roChip > TABLE_MAX) { Sfx.play('buzz'); rsay('Tischlimit!', 'Höchstens ' + App.N(TABLE_MAX) + ' pro Feld.', '#FF9C9C'); return; }
    roBets[key] = old + roChip; light(null); Sfx.play('chip');
    const sp = spots[key]; rsay('Platziere deine Chips!', sp ? sp.name + ' ' + sp.ns.join(' · ') + ' zahlt ' + pays(key) + ':1' : '', '#F3E9C6');
    ui();
  }
  function again() {
    if (roSpinning || !Object.keys(roLast).length) return;
    const s = Object.values(roLast).reduce((a, b) => a + b, 0);
    if (s > App.S.coins) { Sfx.play('buzz'); rsay('Nicht genug Münzen!', 'Der letzte Einsatz war ' + App.N(s) + '.', '#FF9C9C'); return; }
    roBets = Object.assign({}, roLast); light(null); Sfx.play('chip'); rsay('Platziere deine Chips!', '', '#F3E9C6'); ui();
  }
  function light(key) {
    if (roLit && cells[roLit]) cells[roLit].el.classList.remove('lit');
    roLit = key;
    if (key && cells[key]) cells[key].el.classList.add('lit');
  }
  function roUi() {
    if (!R.spin || !document.body.contains(R.spin)) return;
    let sum = Object.values(roBets).reduce((a, b) => a + b, 0);
    if (!roSpinning && sum > App.S.coins) { roBets = {}; sum = 0; }
    R.chipLayer.innerHTML = '';
    for (const k in roBets) {
      const p = cells[k] || spots[k]; if (!p) continue;
      const c = el('div', 'ro-chip', chipSvg(roBets[k], spots[k] ? R.chipSpot : R.chipCell));
      c.style.left = (p.chipX || (cells[k] && cells[k].w > 90 ? p.x + 30 : p.x)) + 'px'; c.style.top = p.y + 'px';
      R.chipLayer.appendChild(c);
    }
    R.spin.disabled = roSpinning || sum <= 0; R.clear.disabled = roSpinning || sum <= 0; R.again.disabled = roSpinning || !Object.keys(roLast).length;
    R.spin.textContent = roSpinning ? 'Rollt …' : sum > 0 ? 'DREHEN (' + App.N(sum) + ')' : 'DREHEN';
    R.hist.innerHTML = roHist.slice(0, isDesk() ? 13 : 6).map(n => `<span style="background:${roBrush(n)}">${n}</span>`).join('');
  }
  const norm = a => ((a % 360) + 360) % 360;
  function placeBall(radius) { const a = (roWheelA + roBallRel) * Math.PI / 180; R.ball.setAttribute('cx', 112 + radius * Math.sin(a)); R.ball.setAttribute('cy', 112 - radius * Math.cos(a)); }
  function spinTo(n) {
    const sum = Object.values(roBets).reduce((a, b) => a + b, 0);
    if (roSpinning || sum <= 0 || sum > App.S.coins) return;
    App.stake(sum); App.inc('ro_spins');
    roPending = payout(roBets, n); roLast = Object.assign({}, roBets); roSpinning = true;
    App.S.pending = { kind: 'ro', pay: roPending, sum }; App.save(); roCur = { n, sum };
    light(null); R.num.textContent = '?'; R.num.style.background = 'rgba(0,0,0,.5)';
    rsay('Nichts geht mehr!', 'Einsatz: ' + App.N(sum), '#F3E9C6'); ui(); showWheel();
    const D = 6.4, FALL = 5.0, w0 = roWheelA, dw = 330;
    const relEnd = ORDER.indexOf(n) * 360 / 37, A = norm(roBallRel - relEnd) + 360 * 8;
    const rel = t => { const q = 1 - Math.min(1, t / FALL); return relEnd + A * q * q; };
    const ticks = []; let cnt = Math.floor(rel(0) / 90);
    for (let t = 0; t < 3.9; t += 0.002) { const c = Math.floor(rel(t) / 90); if (c !== cnt) { ticks.push(t); cnt = c; } }
    const pay = roPending;
    Sfx.roulette(ticks, [4.0, 4.35, 4.6, 4.8, 4.93, FALL], D, pay > sum ? (pay >= sum * 10 ? 'medium' : 'small') : pay === sum ? 'ding' : 'knapp');
    App.anim.add(D, u => {
      const t = u * D;
      roWheelA = w0 + dw * (1 - (1 - u) * (1 - u)); roBallRel = rel(t);
      if (R.disc && document.body.contains(R.disc)) {
        R.disc.setAttribute('transform', `rotate(${roWheelA} 112 112)`);
        let radius = 118;
        if (t > 3.2) { const q = Math.min(1, (t - 3.2) / (FALL - 3.2)); radius = 118 - 30 * q + (1 - q) * 12 * Math.abs(Math.sin(q * Math.PI * 4)) * (q > 0.25 ? 1 : 0); }
        placeBall(Math.min(120, radius));
      }
    }, () => { roWheelA = norm(w0 + dw); roBallRel = relEnd; roDone(n, sum); }, 'casino');
  }
  function roDone(n, sum) {
    if (!roSpinning) return;
    roSpinning = false;
    const pay = roPending, net = pay - sum; roPending = 0;
    App.payout(pay); App.S.pending = null;
    if (net > 0) App.inc('ro_wins');
    roHist.unshift(n); if (roHist.length > 13) roHist.pop();
    roBets = {}; App.save();
    if (R.num && document.body.contains(R.num)) {
      R.disc.setAttribute('transform', `rotate(${roWheelA} 112 112)`); placeBall(88);
      R.num.textContent = n; R.num.style.background = roBrush(n);
      const what = n + (n === 0 ? ' (Null)' : RED.has(n) ? ' Rot' : ' Schwarz');
      if (net > 0) { rsay('Gewonnen!  +' + App.N(net), what + ', ausgezahlt: ' + App.N(pay), '#FFE08A'); const r = R.disc.getBoundingClientRect(); App.sheetBurst(r.left + r.width / 2, r.top + r.height / 2, Math.min(80, 14 + Math.floor(net / 4))); }
      else if (net === 0) rsay('Einsatz zurück', what, '#FFFFFF');
      else rsay('Verloren  −' + App.N(-net), what + (pay > 0 ? ', ausgezahlt: ' + App.N(pay) : ''), '#FF9C9C');
      if (R.ov) { R.ovMsg.textContent = R.msg.textContent; R.ovMsg.style.color = R.msg.style.color; R.ovSub.textContent = R.sub.textContent + '  ·  Tippen zum Schließen';
      wheelHideT = setTimeout(hideWheel, net > 0 ? 3200 : 2200); }
      light('n' + n);
    }
    ui();
  }

  // offene Runden abrechnen, falls die App mitten im Spiel geschlossen wurde
  function settlePending() {
    const p = App.S.pending; if (!p || p.kind === 'wheel') return;
    let pay = 0;
    if (p.kind === 'ro') { pay = p.pay; if (pay > p.sum) App.inc('ro_wins'); }
    if (p.kind === 'bj') { const r = new Round(); r.shuffle(); r.dealer = p.dealer; r.hands = p.hands; r.bets = p.bets; r.dealerPlay(); pay = r.total(); if (pay > r.bets.reduce((a, b) => a + b, 0)) App.inc('bj_wins'); }
    App.S.pending = null; App.payout(pay); App.save(); App.updateCoins();
    App.queueToast({ icon: '★', head: 'Casino', name: 'Offene Runde abgerechnet', desc: pay > 0 ? 'Ausgezahlt: ' + App.N(pay) + ' Münzen' : 'Diesmal leider nichts gewonnen.' }, 1);
  }
  settlePending();

  // Enter: geben bzw. drehen, wie im Windows-Programm
  function enter() { if (onRo) spinTo(Math.floor(Math.random() * 37)); else deal(); }
  return { open, enter, payoutOf: payout, hit: hit_, pays, Round };
})();
