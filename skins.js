// Hebelkugeln als SVG (100 × 100), nachgebaut aus der PC-Version
'use strict';
const SKINS = [
  { id: 'standard', name: 'Klassik-Kugel', price: 0, desc: 'Passt sich jedem Theme an.' },
  { id: 'wuerfel', name: 'Würfel', price: 40, spin: true, desc: 'Rollt beim Ziehen.' },
  { id: 'zitrone', name: 'Zitrone', price: 50, desc: 'Sauer macht lustig.' },
  { id: 'kirsche', name: 'Kirschen', price: 60, desc: 'Der Automaten-Klassiker.' },
  { id: 'smiley', name: 'Smiley', price: 70, desc: 'Zwinkert dir zu.' },
  { id: 'chip', name: 'Pokerchip', price: 80, spin: true, desc: 'All in!' },
  { id: 'fussball', name: 'Fußball', price: 90, spin: true, desc: 'Rollt ins Tor.' },
  { id: 'achtball', name: '8-Ball', price: 100, desc: 'Frag die Kugel.' },
  { id: 'melone', name: 'Melone', price: 115, spin: true, desc: 'Frisch aufgeschnitten.' },
  { id: 'muenze', name: 'Goldmünze', price: 130, spin: true, desc: 'Dreht sich beim Ziehen.' },
  { id: 'donut', name: 'Donut', price: 145, spin: true, desc: 'Mit bunten Streuseln.' },
  { id: 'auge', name: 'Auge', price: 160, desc: 'Folgt deinem Finger.' },
  { id: 'sieben', name: 'Glückssieben', price: 177, desc: 'Fehlen nur noch zwei.' },
  { id: 'planet', name: 'Planet', price: 200, desc: 'Mit goldenem Ring.' },
  { id: 'kleeblatt', name: 'Kleeblatt', price: 222, desc: 'Vier Blätter, viel Glück.' },
  { id: 'totenkopf', name: 'Totenkopf', price: 250, desc: 'Die Augen glühen.' },
  { id: 'bombe', name: 'Bombe', price: 275, desc: 'Die Lunte brennt schon.' },
  { id: 'feuerball', name: 'Feuerball', price: 300, desc: 'Flackert heiß.' },
  { id: 'ente', name: 'Quietscheente', price: 350, desc: 'Schaukelt gemütlich.' },
  { id: 'diamant', name: 'Diamant', price: 400, desc: 'Funkelt edel.' },
  { id: 'katze', name: 'Katze', price: 450, desc: 'Blinzelt dich an.' },
  { id: 'disco', name: 'Discokugel', price: 500, spin: true, desc: 'Glitzert und dreht sich.' },
  { id: 'geist', name: 'Geist', price: 575, desc: 'Schwebt. Buh!' },
  { id: 'regenbogen', name: 'Regenbogen', price: 650, desc: 'Wechselt ständig die Farbe.' },
  { id: 'kristall', name: 'Kristallkugel', price: 777, desc: 'Kennt dein Ergebnis schon.' },
  { id: 'krone', name: 'Krone', price: 900, desc: 'Nur für Könige.' },
  { id: 'drachenei', name: 'Drachenei', price: 1200, desc: 'Da glüht was drin.' },
  { id: 'loch', name: 'Schwarzes Loch', price: 1600, desc: 'Verschluckt alles.' },
  { id: 'cookie', name: 'Cookie', price: 2500, desc: 'Beim Ziehen wird abgebissen!' },
];

const SkinArt = (() => {
  let uid = 0;
  // #AARRGGBB (WPF) oder #RRGGBB → CSS-Farbe
  function col(h) {
    if (!h || h === 'none') return 'none';
    if (h.length === 9) { const a = parseInt(h.slice(1, 3), 16) / 255; return `rgba(${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${parseInt(h.slice(7, 9), 16)},${a.toFixed(3)})`; }
    return h;
  }
  const SPL = 'calcMode="spline" keyTimes="0;0.5;1" keySplines=".37 0 .63 1;.37 0 .63 1"';
  // hin und her (wie Osc in der PC-Version): sec = eine Richtung
  const osc = (attr, a, b, sec, delay) => `<animate attributeName="${attr}" values="${a};${b};${a}" dur="${2 * sec}s" begin="${delay || 0}s" repeatCount="indefinite" ${SPL}/>`;
  const oscT = (type, a, b, sec, delay) => `<animateTransform attributeName="transform" type="${type}" values="${a};${b};${a}" dur="${2 * sec}s" begin="${delay || 0}s" repeatCount="indefinite" ${SPL}/>`;

  function builder() {
    const defs = [];
    const id = p => p + (++uid);
    return {
      defs,
      ball(l, m, d) { const i = id('b'); defs.push(`<radialGradient id="${i}" cx=".42" cy=".38" r=".68" fx=".35" fy=".3"><stop offset="0" stop-color="${col(l)}"/><stop offset=".55" stop-color="${col(m)}"/><stop offset="1" stop-color="${col(d)}"/></radialGradient>`); return `url(#${i})`; },
      shade() { const i = id('s'); defs.push(`<radialGradient id="${i}" cx=".42" cy=".38" r=".68" fx=".35" fy=".3"><stop offset="0" stop-color="rgba(255,255,255,.31)"/><stop offset=".45" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(0,0,0,.66)"/></radialGradient>`); return `url(#${i})`; },
      lin(dir, cols) { const i = id('l'); const xy = dir === 'v' ? 'x1="0" y1="0" x2="0" y2="1"' : dir === 'h' ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="1" y2="1"';
        defs.push(`<linearGradient id="${i}" ${xy}>${cols.map((c, k) => `<stop offset="${cols.length === 1 ? 0 : k / (cols.length - 1)}" stop-color="${col(c)}"/>`).join('')}</linearGradient>`); return `url(#${i})`; },
      rad(cols) { const i = id('r'); defs.push(`<radialGradient id="${i}">${cols.map((c, k) => `<stop offset="${k / (cols.length - 1)}" stop-color="${col(c)}"/>`).join('')}</radialGradient>`); return `url(#${i})`; },
      raw(s) { defs.push(s); },
      id,
    };
  }
  const GOLDc = ['#FFF6C4', '#E9C55B', '#B8861B', '#F6DC8A', '#8C6412'];
  const GOLDH = ['#7A5A10', '#E9C55B', '#FFF6C4', '#C8961E', '#6E500E'];
  const CHROMEH = ['#5E6169', '#F2F2F4', '#A3A6AE', '#484B52'];
  const c = (cx, cy, r, fill, stroke, sw, extra) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${extra || ''}/>`;
  const p = (d, fill, stroke, sw, extra) => `<path d="${d}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : ''}${extra || ''}/>`;
  const el = (x, y, w, h, fill, stroke, sw, extra) => `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${extra || ''}/>`;
  const rect = (x, y, w, h, r, fill, stroke, sw, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${extra || ''}/>`;
  const txt = (s, x, y, size, fill, extra) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${fill}" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif"${extra || ''}>${s}</text>`;
  const STAR = 'M0,-7 L1.6,-1.6 L7,0 L1.6,1.6 L0,7 L-1.6,1.6 L-7,0 L-1.6,-1.6 Z';
  const sparkle = (x, y, s, d) => `<g transform="translate(${x},${y}) scale(${s})"><path d="${STAR}" fill="#fff" opacity="0">${osc('opacity', 0, 1, 0.6, d)}</path></g>`;
  const pt = (r, deg) => { const a = deg * Math.PI / 180; return (50 + r * Math.sin(a)).toFixed(2) + ',' + (50 - r * Math.cos(a)).toFixed(2); };
  const wavy = (r, amp, waves, ph) => { let s = 'M'; for (let i = 0; i < 120; i++) s += (i ? ' L' : '') + pt(r + amp * Math.sin(waves * i * Math.PI / 60 + ph), i * 3); return s + ' Z'; };
  const blink = (every, at) => `<animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 0.08;1 0.08;1 1;1 1" keyTimes="0;${(at / every).toFixed(3)};${((at + 0.09) / every).toFixed(3)};${((at + 0.17) / every).toFixed(3)};${((at + 0.27) / every).toFixed(3)};1" dur="${every}s" repeatCount="indefinite"/>`;
  // Element um einen Punkt skalieren/drehen: g translate(cx,cy) > g (animiert) > g translate(-cx,-cy)
  const around = (cx, cy, anim, inner) => `<g transform="translate(${cx},${cy})"><g>${anim}<g transform="translate(${-cx},${-cy})">${inner}</g></g></g>`;

  function cookieMasks(b) {
    const holes = [[88, 20, 16, 1], [73, 7, 12, 1], [98, 37, 12, 1], [97, 58, 13, 2], [77, 31, 13, 2], [56, 3, 11, 2], [91, 77, 14, 3], [80, 52, 13, 3], [60, 20, 13, 3], [103, 52, 12, 3], [87, 41, 7, 3]];
    const ids = [null];
    for (let n = 1; n <= 3; n++) {
      const i = b.id('m'); ids.push(i);
      b.raw(`<mask id="${i}" maskUnits="userSpaceOnUse" x="-5" y="-5" width="110" height="110"><rect x="-5" y="-5" width="110" height="110" fill="#fff"/>${holes.filter(h => h[3] <= n).map(h => `<circle cx="${h[0]}" cy="${h[1]}" r="${h[2]}" fill="#000"/>`).join('')}</mask>`);
    }
    return ids;
  }

  // liefert SVG-Text; info.bites = Masken-IDs (Cookie), info.eye = true (Auge)
  function svg(id, knobFill) {
    const b = builder(), info = {};
    let s = '';
    switch (id) {
      case 'standard':
        s = c(50, 50, 46, knobFill || b.ball('#FFE6D6', '#FF8A4D', '#97300B'));
        break;
      case 'wuerfel': {
        s = rect(8, 8, 84, 84, 18, b.lin('d', ['#FFFFFF', '#F1F1F5', '#C4C5CF']), '#8E909C', 2);
        const pip = b.ball('#5A5A66', '#1A1A22', '#000000');
        for (const q of [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70]]) s += c(q[0], q[1], 8, pip);
        break;
      }
      case 'kirsche':
        s = p('M30,62 C34,42 46,24 62,10', null, '#3E7D2A', 4) + p('M70,58 C70,40 66,24 62,10', null, '#3E7D2A', 4)
          + p('M62,10 C72,2 88,4 94,14 C82,20 70,18 62,10 Z', b.lin('v', ['#7BD65A', '#2E7D32']), '#1F5E22', 1.5)
          + c(31, 70, 22, b.ball('#FF9AA2', '#E0102A', '#6A0010')) + c(70, 66, 21, b.ball('#FF9AA2', '#E0102A', '#6A0010'))
          + c(24, 62, 5, col('#B0FFFFFF')) + c(63, 58, 4.5, col('#B0FFFFFF'));
        break;
      case 'chip':
        s = c(50, 50, 46, b.lin('v', ['#F2404C', '#A3101C']), '#6A0A12', 1.5)
          + c(50, 50, 40, null, '#fff', 10, ' stroke-dasharray="13.74 13.74"')
          + c(50, 50, 27, b.lin('v', ['#E0313B', '#8A0B16']), '#fff', 2) + txt('★', 50, 51, 30, '#fff');
        break;
      case 'achtball':
        s = c(50, 50, 47, b.ball('#6A6A72', '#141418', '#000000')) + c(45, 42, 20, b.ball('#FFFFFF', '#F2F2F2', '#C8C8CC')) + txt('8', 45, 43, 28, '#000');
        break;
      case 'muenze':
        s = c(50, 50, 47, b.ball('#FFF6C8', '#FFC93D', '#9A6412'), '#8C5A10', 3) + c(50, 50, 36, null, '#C8961E', 2.5) + txt('★', 50, 51, 40, b.lin('v', ['#FFF1B0', '#B8861B']));
        break;
      case 'auge': {
        const vein = col('#90D04A4A');
        s = c(50, 50, 47, b.ball('#FFFFFF', '#F6EEEE', '#D8B0B0'), '#B88A8A', 1)
          + p('M5,48 C15,44 20,52 28,47', null, vein, 1.2) + p('M95,42 C85,45 82,38 74,43', null, vein, 1.2) + p('M48,96 C46,86 53,83 49,75', null, vein, 1.2)
          + `<g class="iris">${c(50, 50, 21, b.ball('#9FE0FF', '#1F6FD1', '#0B2F66'), '#0B2F66', 1.5)}${c(50, 50, 9, '#000')}${c(44, 43, 4, '#fff')}</g>`;
        info.eye = true;
        break;
      }
      case 'planet': {
        const ring = b.lin('h', ['#8C6412', '#FFE7A3', '#C8961E', '#8C6412']);
        const cl = b.id('c'); b.raw(`<clipPath id="${cl}"><rect x="0" y="50" width="100" height="40"/></clipPath>`);
        s = `<g transform="rotate(-18 50 50)">${el(2, 36, 96, 28, null, ring, 5)}${c(50, 50, 30, b.lin('d', ['#FFD9A0', '#E89A4A', '#FFE3B8', '#C8642A', '#F2B470', '#8A3E1A']))}${c(50, 50, 30, b.shade())}${el(2, 36, 96, 28, null, ring, 5, ` clip-path="url(#${cl})"`)}</g>`;
        break;
      }
      case 'totenkopf': {
        const bone = b.lin('v', ['#FFFDF5', '#EDE5CF', '#BFB396']), line = '#8A7F66', dark = '#1A1410', eye = b.ball('#FFD0D0', '#FF2A2A', '#8A0000');
        s = rect(30, 60, 40, 30, 9, bone, line, 1.5) + el(14, 6, 72, 66, bone, line, 1.5) + el(26, 31, 20, 22, dark) + el(54, 31, 20, 22, dark)
          + `<circle cx="36" cy="43" r="4" fill="${eye}">${osc('opacity', 0.3, 1, 0.9)}</circle><circle cx="64" cy="43" r="4" fill="${eye}">${osc('opacity', 0.3, 1, 0.9)}</circle>`
          + p('M50,55 L45,64 L55,64 Z', dark) + p('M34,75 L66,75 M41,75 L41,86 M47,75 L47,88 M53,75 L53,88 M59,75 L59,86', null, line, 1.5);
        break;
      }
      case 'feuerball': {
        const fl = p('M50,2 C56,16 66,14 70,26 C78,18 84,30 86,46 L14,46 C16,30 22,20 30,26 C32,12 44,16 50,2 Z', b.lin('v', ['#FFF3A0', '#FFB12E', '#FF4A1A']));
        s = `<g transform="translate(50,46)"><g><animateTransform attributeName="transform" type="scale" values="1 0.82;1 1.12;1 0.82" dur="0.32s" repeatCount="indefinite"/><g transform="translate(-50,-46)">${fl}</g></g></g>`
          + c(50, 60, 36, b.ball('#FFFBE0', '#FFA42E', '#B3200A'));
        info.glow = '#FF6A00';
        break;
      }
      case 'diamant':
        s = p('M28,16 L72,16 L95,40 L50,95 L5,40 Z', b.lin('d', ['#F2FFFF', '#8FE3FF', '#2EA8D8', '#BFF2FF']), '#E8FDFF', 1.5)
          + p('M5,40 L95,40 M28,16 L38,40 L50,95 M72,16 L62,40 L50,95 M38,40 L50,16 L62,40', null, col('#A0FFFFFF'), 1.2)
          + p('M38,40 L50,16 L62,40 Z', col('#50FFFFFF')) + sparkle(72, 26, 1.4, 0) + sparkle(30, 58, 1, 0.7);
        break;
      case 'disco': {
        const cl = b.id('c'); b.raw(`<clipPath id="${cl}"><circle cx="50" cy="50" r="47"/></clipPath>`);
        let grid = ''; for (let k = 5; k <= 95; k += 9) grid += `M0,${k} L100,${k} M${k},0 L${k},100 `;
        let tiles = ''; const cols = ['#FFFFFF', '#FFE0F0', '#D0F0FF', '#FFF6C0']; let rs = 5;
        const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
        for (let i = 0; i < 14; i++) tiles += `<rect x="${5.5 + 9 * Math.floor(rnd() * 10)}" y="${5.5 + 9 * Math.floor(rnd() * 10)}" width="8" height="8" fill="${cols[i % 4]}" opacity="0">${osc('opacity', 0, 1, 0.35 + rnd() * 0.5, rnd() * 1.2)}</rect>`;
        s = `<g clip-path="url(#${cl})">${c(50, 50, 47, b.ball('#FFFFFF', '#AEB4C0', '#3E4452'))}${p(grid, null, col('#66303540'), 1.2)}${tiles}</g>` + c(50, 50, 47, b.shade(), col('#80FFFFFF'), 1);
        break;
      }
      case 'regenbogen': {
        const i = b.id('g'), hues = [0, 60, 120, 180, 240, 300, 360];
        const hc = (h0, sat, val) => hues.map(h => hsv(h0 + h, sat, val)).join(';');
        b.raw(`<radialGradient id="${i}" cx=".42" cy=".38" r=".68" fx=".35" fy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="${hsv(0, .65, 1)}"><animate attributeName="stop-color" values="${hc(0, .65, 1)}" dur="3s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="${hsv(70, .9, .8)}"><animate attributeName="stop-color" values="${hc(70, .9, .8)}" dur="3s" repeatCount="indefinite"/></stop></radialGradient>`);
        s = c(50, 50, 47, `url(#${i})`) + c(36, 32, 9, col('#70FFFFFF'));
        break;
      }
      case 'krone':
        s = p('M14,74 L8,28 L31,50 L50,14 L69,50 L92,28 L86,74 Z', b.lin('v', GOLDc), '#8C6412', 2) + rect(12, 72, 76, 16, 3, b.lin('h', GOLDH), '#8C6412', 1.5)
          + c(8, 28, 5, b.ball('#FFF6C8', '#FFC93D', '#9A6412')) + c(50, 14, 5, b.ball('#FFF6C8', '#FFC93D', '#9A6412')) + c(92, 28, 5, b.ball('#FFF6C8', '#FFC93D', '#9A6412'))
          + c(50, 80, 5.5, b.ball('#FF9AA2', '#E0102A', '#6A0010')) + c(30, 80, 4.5, b.ball('#A8D8FF', '#1F6FD1', '#0B2F66')) + c(70, 80, 4.5, b.ball('#B4FFB0', '#1FA34A', '#0A4A1E'))
          + c(50, 50, 7, b.ball('#FF9AA2', '#E0102A', '#6A0010'), '#FFE7A3', 1.5) + sparkle(66, 30, 1.1, 0.3);
        break;
      case 'zitrone': {
        let dots = ''; for (const q of [[40, 66], [58, 72], [70, 58], [54, 56], [30, 54], [74, 42]]) dots += c(q[0], q[1], 1.6, col('#70A87400'));
        s = `<g transform="rotate(-28 50 50)">${p('M2,52 C8,48 11,42 16,35 C32,12 68,12 84,35 C89,42 92,46 98,50 C92,56 89,62 84,68 C68,90 32,90 16,68 C11,61 8,56 2,52 Z', b.ball('#FFFDC8', '#FFE02E', '#C98A00'), '#B88400', 1.2)}${dots}${el(28, 31, 22, 11, col('#A0FFFFFF'), null, 0, ' transform="rotate(-20 28 31)"')}</g>`
          + p('M84,24 C80,8 66,2 54,6 C58,18 70,26 84,24 Z', b.lin('v', ['#8BE05E', '#2E7D32']), '#1F5E22', 1.2);
        break;
      }
      case 'smiley': {
        const ink = '#3A2200';
        s = c(50, 50, 47, b.ball('#FFF9C0', '#FFD21F', '#D08A00'), '#B87A00', 1.2) + el(28, 28, 12, 18, ink)
          + around(66, 37, blink(2.8, 1.2), el(60, 28, 12, 18, ink))
          + p('M22,56 C28,86 72,86 78,56 C62,62 38,62 22,56 Z', '#6A1A10', ink, 2) + p('M36,75 C42,68 58,68 64,75 C56,79 44,79 36,75 Z', '#FF6A6A');
        break;
      }
      case 'fussball': {
        const cl = b.id('c'); b.raw(`<clipPath id="${cl}"><circle cx="50" cy="50" r="47"/></clipPath>`);
        let inner = c(50, 50, 47, '#F8F8FA'), seam = '', mid = 'M';
        for (let i = 0; i < 5; i++) {
          const a = i * 72; mid += (i ? ' L' : '') + pt(16, a);
          seam += `M${pt(16, a)} L${pt(32, a)} M${pt(40, a + 20)} L${pt(40, a + 52)} `;
          inner += p(`M${pt(31, a)} L${pt(40, a + 20)} L${pt(54, a + 15)} L${pt(54, a - 15)} L${pt(40, a - 20)} Z`, '#1A1A20');
        }
        inner += p(mid + ' Z', '#1A1A20') + p(seam, null, '#1A1A20', 2);
        s = `<g clip-path="url(#${cl})">${inner}</g>` + c(50, 50, 47, b.shade(), '#8A8A94', 1);
        break;
      }
      case 'melone': {
        s = c(50, 50, 47, b.lin('v', ['#3FA34A', '#14602A']), '#0E4A1E', 1.5) + c(50, 50, 41, '#E6F7C8') + c(50, 50, 37, b.ball('#FF8A8A', '#F23A4A', '#C01A2E'));
        for (let i = 0; i < 12; i++) { const rr = i % 2 === 0 ? 27 : 16, a = i * Math.PI / 6, x = 50 + rr * Math.sin(a), y = 50 - rr * Math.cos(a); s += `<ellipse cx="${x}" cy="${y}" rx="2.25" ry="4" fill="#2A1010" transform="rotate(${i * 30} ${x} ${y})"/>`; }
        break;
      }
      case 'donut': {
        const hole = ' M50,35 A15,15 0 1 1 49.9,35 Z';
        s = p('M50,3 A47,47 0 1 1 49.9,3 Z' + hole, b.ball('#FFE2B0', '#D9964A', '#8A4E1A'), '#7A4416', 1.2, ' fill-rule="evenodd"')
          + p(wavy(39.5, 2.2, 9, 0.4) + ' M50,31 A19,19 0 1 1 49.9,31 Z', b.ball('#FFD6EC', '#FF78B8', '#D63A88'), '#C83A80', 1, ' fill-rule="evenodd"');
        const sc = ['#FFFFFF', '#FFE14A', '#5AD8FF', '#8CF07A', '#B07AFF']; let rs = 4; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
        for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, rr = i % 2 === 0 ? 33 : 25, x = 50 + rr * Math.sin(a), y = 50 - rr * Math.cos(a); s += rect(x - 3.5, y - 1.4, 7, 2.8, 1.4, sc[i % 5], null, 0, ` transform="rotate(${Math.floor(rnd() * 180)} ${x} ${y})"`); }
        break;
      }
      case 'sieben':
        s = c(50, 50, 45, b.ball('#4A4A9A', '#1A1A4E', '#07071E'), b.lin('v', GOLDc), 4)
          + p('M25,20 L77,20 L77,34 C62,48 55,64 54,84 L34,84 C35,66 43,50 56,37 L38,37 L38,45 L25,45 Z', b.lin('v', ['#FF7A7A', '#E8102A', '#9A0016']), '#FFE7A3', 3)
          + sparkle(74, 22, 1.5, 0.2) + sparkle(36, 80, 1.1, 0.9);
        break;
      case 'kleeblatt': {
        s = p('M50,50 C52,68 50,82 42,97', null, '#2E8B3A', 5);
        const leaf = b.lin('v', ['#8CF07A', '#2EAA4A', '#14662A']);
        for (let i = 0; i < 4; i++) s += `<g transform="rotate(${45 + i * 90} 50 50)">${p('M50,50 C30,38 22,14 38,7 C45,4 50,10 50,16 C50,10 55,4 62,7 C78,14 70,38 50,50 Z', leaf, '#0E5422', 1.5)}${p('M50,46 L50,22', null, col('#90D8FFC8'), 1.8)}</g>`;
        s += sparkle(30, 28, 1.2, 0.4);
        break;
      }
      case 'bombe':
        s = p('M66,24 C72,10 84,10 88,20', null, '#D8B47A', 4) + c(45, 58, 39, b.ball('#8A8A98', '#2A2A34', '#050508'), col('#60FFFFFF'), 1)
          + rect(56, 19, 22, 13, 3, b.lin('h', CHROMEH), null, 0, ' transform="rotate(35 67 25.5)"') + c(31, 43, 7, col('#70FFFFFF'))
          + around(88, 20, `<animateTransform attributeName="transform" type="scale" values="0.7;1.25;0.7" dur="0.3s" repeatCount="indefinite"/>`, c(88, 20, 10, b.rad(['#FFFFFFFF', '#FFFFC23A', '#00FF5A00'])))
          + sparkle(88, 20, 1.6, 0);
        break;
      case 'ente': {
        const yel = b.ball('#FFFBC0', '#FFD21F', '#D88E00'), edge = '#B87A00';
        const g = p('M5,50 C12,54 20,54 28,54 C42,56 50,54 60,52 C80,54 92,62 88,76 C84,92 66,95 46,95 C22,95 6,80 5,50 Z', yel, edge, 1.2)
          + p('M80,31 C88,27 96,28 99,33 C97,41 88,44 79,42 Z', b.lin('v', ['#FFB05A', '#F2701A']), '#A8480A', 1.2)
          + c(62, 32, 25, yel, edge, 1.2) + rect(47, 50, 28, 12, 6, '#FFD21F')
          + p('M26,66 C36,62 50,62 58,68 C54,82 34,84 26,66 Z', b.lin('v', ['#FFE45A', '#EBA800']), edge, 1.2) + c(70, 27, 5, '#000') + c(71.5, 25, 1.8, '#fff');
        s = around(50, 90, oscT('rotate', -5, 5, 0.9), g);
        break;
      }
      case 'katze': {
        const fur = b.ball('#FFD9A8', '#F2953A', '#B05A10'), edge = '#8A4408', eyeF = b.ball('#F0FFC0', '#8CE03A', '#3A8A10');
        s = p('M10,46 L12,5 L42,20 Z', fur, edge, 1.5) + p('M90,46 L88,5 L58,20 Z', fur, edge, 1.5) + p('M17,30 L18,14 L32,22 Z M83,30 L82,14 L68,22 Z', '#FFB0B8')
          + el(5, 17, 90, 80, fur, edge, 1.5) + p('M50,19 L50,34 M39,21 L41,32 M61,21 L59,32 M7,56 L19,57 M93,56 L81,57', null, '#A04E0C', 3.5) + el(30, 64, 40, 26, '#FFF3E0');
        for (const x of [20, 58]) s += around(x + 11, 51, blink(3.4, 1.5), el(x, 39, 22, 24, eyeF, '#3A2200', 1.5) + el(x + 7.5, 42, 7, 18, '#000') + el(x + 11, 44, 5, 5, '#fff'));
        s += p('M45,67 L55,67 L50,73 Z', '#FF7A8A', '#A83A4A', 1) + p('M50,73 C50,81 41,82 38,78 M50,73 C50,81 59,82 62,78', null, '#5A2A08', 2)
          + p('M28,72 L6,68 M28,78 L8,82 M72,72 L94,68 M72,78 L92,82', null, col('#D0FFFFFF'), 1.4);
        break;
      }
      case 'geist': {
        const dark = '#1E2040';
        const g = p('M14,92 L14,46 C14,-8 86,-8 86,46 L86,92 C80,96 76,82 68,82 C60,82 58,94 50,94 C42,94 40,82 32,82 C24,82 20,96 14,92 Z', b.lin('v', ['#FFFFFF', '#E8ECFF', '#A8B4E8']), '#7A86C0', 1.5)
          + el(29, 30, 13, 19, dark) + el(58, 30, 13, 19, dark) + c(37.5, 35.5, 2.6, '#fff') + c(66.5, 35.5, 2.6, '#fff') + el(43, 53, 14, 17, dark)
          + el(20, 52, 12, 7, col('#90FF8AB0')) + el(68, 52, 12, 7, col('#90FF8AB0'));
        s = `<g>${oscT('translate', '0 -3', '0 4', 1.1)}${g}</g>`;
        break;
      }
      case 'kristall': {
        const cl = b.id('c'); b.raw(`<clipPath id="${cl}"><circle cx="50" cy="44" r="41"/></clipPath>`);
        const mist = el(12, 16, 54, 26, b.rad(['#C0FF9AF2', '#00FF9AF2'])) + el(42, 44, 50, 30, b.rad(['#B07AE8FF', '#007AE8FF'])) + el(20, 46, 34, 34, b.rad(['#A0FFFFFF', '#00FFFFFF']));
        s = p('M24,80 L76,80 L86,97 L14,97 Z', b.lin('h', GOLDH), '#6E500E', 1.5)
          + `<g clip-path="url(#${cl})">${c(50, 44, 41, b.ball('#F0D8FF', '#8A3AE8', '#22064E'))}<g>${`<animateTransform attributeName="transform" type="rotate" from="0 50 44" to="360 50 44" dur="6s" repeatCount="indefinite"/>`}${mist}</g></g>`
          + c(50, 44, 41, null, col('#90F0D8FF'), 1.5) + el(22, 27, 20, 11, col('#A0FFFFFF'), null, 0, ' transform="rotate(-35 22 27)"')
          + sparkle(64, 34, 1.4, 0) + sparkle(42, 58, 1.1, 0.5) + sparkle(58, 64, 0.9, 1);
        break;
      }
      case 'drachenei': {
        const egg = 'M50,2 C72,2 88,38 88,62 C88,84 72,98 50,98 C28,98 12,84 12,62 C12,38 28,2 50,2 Z';
        const cl = b.id('c'); b.raw(`<clipPath id="${cl}"><path d="${egg}"/></clipPath>`);
        let sc = ''; for (let row = 0; row < 9; row++) for (let k = -1; k < 8; k++) { const x = k * 16 + (row % 2) * 8, y = 6 + row * 11; sc += `M${x},${y} C${x},${y + 10} ${x + 5},${y + 13} ${x + 8},${y + 15} C${x + 11},${y + 13} ${x + 16},${y + 10} ${x + 16},${y} `; }
        const crack = 'M30,30 L42,42 L36,54 L52,62 L46,76 L58,88 M42,42 L58,36 L68,46 M52,62 L70,64';
        s = `<g clip-path="url(#${cl})">${p(egg, b.ball('#7AF0D0', '#12806E', '#04302E'))}${p(sc, null, col('#A0032A28'), 1.6)}<path d="${crack}" fill="none" stroke="#FF6A00" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${osc('opacity', 0.25, 0.85, 1)}</path><path d="${crack}" fill="none" stroke="#FFE27A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${osc('opacity', 0.65, 1, 1)}</path></g>` + p(egg, null, '#4AC8A8', 1.5);
        break;
      }
      case 'loch': {
        const disc = b.lin('h', ['#FF5A1A', '#FFE08A', '#FFFFFF', '#FFC04A', '#E83A8A']);
        const back = b.id('c'), front = b.id('c');
        b.raw(`<clipPath id="${back}"><rect x="0" y="0" width="100" height="50"/></clipPath><clipPath id="${front}"><rect x="0" y="50" width="100" height="50"/></clipPath>`);
        const flow = cl => `<ellipse cx="50" cy="50" rx="46" ry="13" fill="none" stroke="${col('#C0FFFFFF')}" stroke-width="2" stroke-dasharray="5 9 2 8" clip-path="url(#${cl})"><animate attributeName="stroke-dashoffset" from="0" to="-24" dur="1.1s" repeatCount="indefinite"/></ellipse>`;
        s = c(50, 50, 49, b.rad(['#FFB04AFF', '#A05A1AE8', '#00200060']))
          + `<g transform="rotate(-20 50 50)">${el(1, 34, 98, 32, null, disc, 8)}${flow(back)}${c(50, 50, 27, '#000', b.lin('v', ['#FFF3C0', '#FF9A2E', '#FFF3C0']), 3)}${el(1, 34, 98, 32, null, disc, 8, ` clip-path="url(#${front})"`)}${flow(front)}</g>`
          + sparkle(16, 20, 0.9, 0.1) + sparkle(84, 80, 1, 0.8);
        break;
      }
      case 'cookie': {
        const masks = cookieMasks(b); info.bites = masks;
        let k = p(wavy(46, 0.9, 11, 0), b.ball('#FFE3AE', '#DDA255', '#9A5E22'), '#7E4A18', 1.8) + p(wavy(39, 0.8, 9, 1), null, col('#309A5E22'), 2)
          + p('M20,44 L27,48 L25,54 M60,84 L64,78 L71,79 M48,40 L54,44 L53,49 M76,66 L81,62', null, col('#A0905A22'), 1.6);
        const chipF = b.lin('d', ['#8A5230', '#4A2410', '#241006']);
        for (const h of [[34, 26, 7.5, 20], [60, 22, 6.5, 70], [78, 42, 7.5, 10], [52, 54, 8.5, 40], [24, 62, 7.5, 80], [42, 80, 7, 15], [70, 70, 7.5, 55], [17, 38, 5, 0], [38, 43, 4.5, 30], [59, 88, 4.5, 0]]) {
          k += rect(h[0] - 1.05 * h[2], h[1] - 0.9 * h[2], 2.1 * h[2], 1.8 * h[2], h[2] * 0.75, chipF, col('#A06A3A1A'), 1, ` transform="rotate(${h[3]} ${h[0]} ${h[1]})"`)
            + c(h[0] - h[2] * 0.35, h[1] - h[2] * 0.35, h[2] * 0.22, col('#B0FFE8D0'));
        }
        for (const q of [[46, 14], [86, 56], [14, 52], [62, 62], [30, 76], [66, 36], [50, 70]]) k += c(q[0], q[1], 1.3, col('#90FFF3D0'));
        s = `<g class="bite">${k}</g>` + sparkle(28, 16, 1.4, 0) + sparkle(66, 52, 1.1, 0.6) + sparkle(30, 88, 1, 1.1);
        break;
      }
      default:
        s = c(50, 50, 42, b.ball('#FFE6D6', '#FF8A4D', '#97300B'));
    }
    return { svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" overflow="visible"><defs>${b.defs.join('')}</defs>${s}</svg>`, info };
  }

  function hsv(h, s, v) {
    h = ((h % 360) + 360) % 360;
    const cc = v * s, x = cc * (1 - Math.abs((h / 60) % 2 - 1)), m = v - cc;
    const [r, g, bb] = h < 60 ? [cc, x, 0] : h < 120 ? [x, cc, 0] : h < 180 ? [0, cc, x] : h < 240 ? [0, x, cc] : h < 300 ? [x, 0, cc] : [cc, 0, x];
    return `rgb(${Math.round((r + m) * 255)},${Math.round((g + m) * 255)},${Math.round((bb + m) * 255)})`;
  }
  return { svg, col, hsv };
})();
