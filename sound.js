// Selbst erzeugte Geräusche (wie in der PC-Version), abgespielt über Web Audio.
// Klangfarbe je Theme (Style): 0 Klassik, 1 Royal Gold, 2 Pokertisch, 3 Neon, 4 Retro, 5 Roter Samt, 6 Monte Carlo
'use strict';
const Sfx = (() => {
  const SR = 44100;
  let ctx = null, on = true, style = 0, track = null, trackEnd = 0;
  const cache = {};          // fertige Puffer je Stil
  let seed = 7;
  const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const Noise = () => R() * 2 - 1;
  const Sin = (f, t) => Math.sin(2 * Math.PI * f * t);
  const Buf = sec => new Float32Array(Math.floor(sec * SR));
  const Pitch = () => style === 5 ? 0.5 : style === 6 ? 1.5 : 1.0;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

  function Voice(f, t) {
    f *= Pitch();
    switch (style) {
      case 1: return Sin(f, t) + 0.45 * Sin(2.756 * f, t) * Math.exp(-4 * t) + 0.25 * Sin(5.404 * f, t) * Math.exp(-7 * t);
      case 2: return Sin(f, t) + 0.5 * Sin(2 * f, t) * Math.exp(-3 * t) + 0.25 * Sin(3 * f, t) * Math.exp(-5 * t);
      case 3: return 0.5 * (Sin(f * 1.003, t) + Sin(f * 0.997, t)) + 0.33 * Sin(3 * f, t) + 0.2 * Sin(5 * f, t);
      case 4: return (Sin(f, t) + 0.35 * Sin(2 * f, t) + 0.2 * Sin(3.01 * f, t)) * (0.75 + 0.25 * Math.sin(2 * Math.PI * 24 * t));
      case 5: return Sin(f, t) + 0.18 * Sin(3 * f, t) + 0.08 * Sin(5 * f, t);
      case 6: return Sin(f, t) + 0.7 * Sin(f * 1.004, t) + 0.25 * Sin(4 * f, t) * Math.exp(-6 * t);
      default: return Sin(f, t);
    }
  }
  function Mix(s, src, t0, g) { const k0 = Math.floor(t0 * SR); for (let m = 0; m < src.length && k0 + m < s.length; m++) if (k0 + m >= 0) s[k0 + m] += src[m] * g; }
  function Normalize(s) {
    let peak = 0; for (let i = 0; i < s.length; i++) peak = Math.max(peak, Math.abs(s[i]));
    const g = peak > 0 ? 0.4 / peak : 0, fade = Math.floor(SR / 500);
    for (let i = 0; i < s.length; i++) {
      let e = 1; if (i < fade) e = i / fade; if (s.length - 1 - i < fade) e = Math.min(e, (s.length - 1 - i) / fade);
      s[i] *= g * e;
    }
    return s;
  }
  function AddTick(s, k, amp) {
    for (let m = 0; m < 240 && k + m < s.length; m++) {
      if (k + m < 0) continue;
      const t = m / SR; let v;
      switch (style) {
        case 1: v = 0.5 * Sin(3400, t) * Math.exp(-m / 41) + 0.15 * Noise() * Math.exp(-m / 11); break;
        case 2: v = 0.5 * Noise() * Math.exp(-m / 17) + 0.3 * Sin(2300, t) * Math.exp(-m / 28) + 0.2 * Sin(3900, t) * Math.exp(-m / 23); break;
        case 3: v = 0.4 * (Sin(1800, t) >= 0 ? 1 : -1) * (m < 156 ? 1 - m / 156 : 0); break;
        case 4: v = 0.55 * Noise() * Math.exp(-m / 37) + 0.45 * Sin(180, t) * Math.exp(-m / 83) + 0.25 * Sin(1500, t) * Math.exp(-m / 55); break;
        case 5: v = 0.35 * Sin(900, t) * Math.exp(-m / 46) + 0.15 * Noise() * Math.exp(-m / 14); break;
        case 6: v = 0.4 * Sin(5200, t) * Math.exp(-m / 64) + 0.2 * Sin(7900, t) * Math.exp(-m / 46); break;
        default: v = 0.45 * Noise() * Math.exp(-m / 32) + 0.3 * Sin(1700, t) * Math.exp(-m / 64);
      }
      s[k + m] += amp * v;
    }
  }
  function AddBlip(s, t0, f, amp) {
    const k0 = Math.floor(t0 * SR), len = Math.floor(0.045 * SR);
    for (let m = 0; m < len && k0 + m < s.length; m++) {
      const t = m / SR; s[k0 + m] += amp * Math.sin(Math.PI * m / len) * (Voice(f, t) + 0.3 * Sin(2 * f * Pitch(), t));
    }
  }
  function AddBall(s, t0, f, amp) {
    const k0 = Math.floor(t0 * SR), len = Math.floor(0.06 * SR);
    for (let m = 0; m < len && k0 + m < s.length; m++) {
      const t = m / SR;
      s[k0 + m] += amp * Math.min(1, t / 0.0008) * (Sin(f, t) * Math.exp(-t * 110) + 0.4 * Sin(f * 2.4, t) * Math.exp(-t * 200) + 0.5 * Sin(f * 0.35, t) * Math.exp(-t * 80));
    }
  }
  function AddCoin(s, t0, amp) {
    const f1 = 2600 + 1600 * R(), k0 = Math.floor(t0 * SR), len = Math.floor(0.14 * SR);
    for (let m = 0; m < len && k0 + m < s.length; m++) {
      const t = m / SR; let v;
      switch (style) {
        case 2: v = 0.6 * Noise() * Math.exp(-t * 400) + 0.5 * Sin(f1 * 0.8, t) * Math.exp(-t * 60); break;
        case 3: v = 0.7 * (t < 0.045 ? Sin(1975.5, t) : Sin(2637, t)) * Math.exp(-t * 18); break;
        case 5: v = (Sin(f1 * 0.7, t) + 0.5 * Sin(f1 * 0.7 * 1.47, t)) * Math.exp(-t * 36); break;
        case 6: v = (Sin(f1 * 1.6, t) + 0.5 * Sin(f1 * 2.4, t)) * Math.exp(-t * 26); break;
        default: v = (Sin(f1, t) + 0.6 * Sin(f1 * 1.47, t) + 0.35 * Sin(f1 * 2.09, t)) * Math.exp(-t * 32) + 0.5 * Noise() * Math.exp(-t * 900);
      }
      s[k0 + m] += amp * v;
    }
  }
  function AddBoom(s, t0, strength) {
    const k0 = Math.floor(t0 * SR), len = Math.floor(0.7 * SR); let ph = 0;
    for (let n = 0; n < len && k0 + n < s.length; n++) {
      const t = n / SR; ph += 2 * Math.PI * (48 + 70 * Math.exp(-t * 18)) / SR;
      s[k0 + n] += strength * (0.9 * Math.sin(ph) * Math.exp(-t * 5.5) + 0.35 * Noise() * Math.exp(-t * 60));
    }
  }
  function AddChord(s, t0, chord, amp) {
    const k0 = Math.floor(t0 * SR);
    for (let n = 0; k0 + n < s.length; n++) {
      const t = n / SR; let v = 0; for (const f of chord) v += amp * Voice(f, t);
      s[k0 + n] += v * Math.min(1, t / 0.01) * Math.exp(-2.2 * t);
    }
  }
  function Fanfare(k) {
    const f = [1046.5 * k, 1318.5 * k, 1568 * k, 2093 * k], s = Buf(1.8);
    for (let n = 0; n < s.length; n++) {
      const t = n / SR; let v = 0;
      for (let i = 0; i < 4; i++) { const t0 = i * 0.1; if (t >= t0) v += 0.26 * Voice(f[i], t - t0) * Math.min(1, (t - t0) / 0.003) * Math.exp(-7 * (t - t0)); }
      if (t >= 0.42) { const e = Math.min(1, (t - 0.42) / 0.004) * Math.exp(-2.4 * (t - 0.42)); for (let i = 0; i < 4; i++) v += 0.14 * Voice(f[i], t - 0.42) * e; }
      s[n] = v;
    }
    return s;
  }
  function Clack() {
    const s = Buf(0.16);
    for (let n = 0; n < s.length; n++) {
      const t = n / SR; let v;
      switch (style) {
        case 1: v = 0.6 * Sin(90, t) * Math.exp(-30 * t) + 0.3 * Noise() * Math.exp(-350 * t) + 0.35 * Sin(1760, t) * Math.exp(-25 * t); break;
        case 2: v = 0.7 * Noise() * Math.exp(-250 * t) + 0.5 * Sin(2100, t) * Math.exp(-80 * t) + 0.3 * Sin(3300, t) * Math.exp(-90 * t); break;
        case 3: v = 0.8 * Sin(110, t) * Math.exp(-25 * t) + 0.4 * (Sin(880, t) >= 0 ? 1 : -1) * Math.exp(-120 * t); break;
        case 4: v = 0.9 * Sin(70, t) * Math.exp(-22 * t) + 0.6 * Noise() * Math.exp(-200 * t) + 0.35 * Sin(410, t) * Math.exp(-40 * t); break;
        case 5: v = 0.8 * Sin(70, t) * Math.exp(-28 * t) + 0.25 * Noise() * Math.exp(-500 * t); break;
        case 6: v = 0.5 * Sin(2600, t) * Math.exp(-35 * t) + 0.3 * Sin(3950, t) * Math.exp(-45 * t) + 0.2 * Noise() * Math.exp(-400 * t); break;
        default: v = 0.8 * Sin(90, t) * Math.exp(-30 * t) + 0.5 * Noise() * Math.exp(-350 * t) + 0.3 * Sin(520, t) * Math.exp(-60 * t);
      }
      s[n] = v;
    }
    return s;
  }
  const make = {
    ding() { const s = Buf(1.3); for (let n = 0; n < s.length; n++) { const t = n / SR, env = Math.min(1, t / 0.003) * Math.exp(-3 * t);
      s[n] = env * (style === 0 ? 0.5 * Sin(1318.5, t) + 0.22 * Sin(2637, t) + 0.15 * Sin(1975.5, t) : 0.5 * Voice(1318.5, t) + 0.2 * Voice(1975.5, t)); } return s; },
    jackpot() { const s = Buf(4.4); AddBoom(s, 0, 1); Mix(s, Fanfare(1), 0.05, 0.9); Mix(s, Fanfare(1.2599), 1.9, 0.7);
      for (let c = 0; c < 75; c++) AddCoin(s, 0.3 + 3 * Math.pow(R(), 1.6), 0.16 + 0.14 * R()); AddChord(s, 3.4, [523.3, 659.3, 784, 1046.5, 1568], 0.15); return s; },
    medium() { const s = Buf(3.4); AddBoom(s, 0, 0.5); Mix(s, Fanfare(1), 0.05, 0.85); for (let c = 0; c < 28; c++) AddCoin(s, 0.3 + 1.8 * R(), 0.12 + 0.1 * R());
      AddChord(s, 2.4, [659.3, 784, 987.8, 1318.5], 0.15); return s; },
    mega() { const s = Buf(5.8); AddBoom(s, 0, 1); Mix(s, Fanfare(1), 0.05, 0.9); Mix(s, Fanfare(1.2599), 1.3, 0.8); Mix(s, Fanfare(1.4983), 2.6, 0.8); AddBoom(s, 2.6, 0.6);
      for (let c = 0; c < 150; c++) AddCoin(s, 0.3 + 4.3 * Math.pow(R(), 1.3), 0.14 + 0.14 * R()); AddChord(s, 4.8, [523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093], 0.12); return s; },
    knapp() { const s = Buf(1.1); let ph = 0; for (let n = 0; n < s.length; n++) { const t = n / SR; let f, a;
      if (t < 0.16) { f = 784; a = Math.min(1, t / 0.005) * (1 - t / 0.2); } else { const u = (t - 0.2) / 0.8; f = 740 - 200 * clamp(u); a = t < 0.2 ? 0 : Math.min(1, (t - 0.2) / 0.01) * Math.exp(-2.5 * (t - 0.2)); }
      ph += 2 * Math.PI * f * Pitch() / SR; const w = style === 3 ? (Math.sin(ph) >= 0 ? 0.6 : -0.6) : Math.sin(ph); s[n] = 0.4 * a * (w + 0.3 * Math.sin(2 * ph)); } return s; },
    small() { const s = Buf(2.0); Mix(s, Fanfare(1), 0, 0.85); for (let c = 0; c < 14; c++) AddCoin(s, 0.15 + 1.2 * R(), 0.12 + 0.1 * R()); return s; },
    buzz() { const s = Buf(0.4); for (let n = 0; n < s.length; n++) { const t = n / SR; s[n] = ((Sin(110, t) >= 0 ? 1 : -1) * 0.25 + (Sin(116.5, t) >= 0 ? 1 : -1) * 0.18) * (1 - t / 0.4) * Math.min(1, t / 0.005); } return s; },
    ratchet() { const s = Buf(0.3); for (const a of [0, 0.05, 0.095, 0.135, 0.17, 0.2, 0.225, 0.245]) { const k = Math.floor(a * SR);
      if (style !== 0) { AddTick(s, k, 1); continue; } for (let n = 0; n < 240 && k + n < s.length; n++) s[k + n] += Noise() * 0.5 * Math.exp(-n / 28) + 0.3 * Math.sin(2 * Math.PI * 3000 * n / SR) * Math.exp(-n / 46); } return s; },
    chime() { const s = Buf(0.9); for (let n = 0; n < s.length; n++) { const t = n / SR; let v = 0.5 * Voice(1318.5, t) * Math.min(1, t / 0.004) * Math.exp(-6 * t);
      if (t >= 0.12) { const u = t - 0.12; v += 0.5 * (Voice(1760, u) + 0.3 * Voice(3520, u)) * Math.min(1, u / 0.004) * Math.exp(-4 * u); } s[n] = v; } return s; },
    buy() { const s = Buf(1.0); for (let c = 0; c < 7; c++) AddCoin(s, 0.02 + 0.25 * R(), 0.18);
      for (let n = Math.floor(0.25 * SR); n < s.length; n++) { const t = n / SR - 0.25; let v = 0.45 * Voice(1568, t) * Math.min(1, t / 0.004) * Math.exp(-7 * t);
        if (t >= 0.1) { const u = t - 0.1; v += 0.45 * Voice(2093, u) * Math.min(1, u / 0.004) * Math.exp(-4.5 * u); } s[n] += v; } return s; },
    card() { const s = Buf(0.16); let low = 0; for (let n = 0; n < s.length; n++) { const t = n / SR; low += 0.35 * (Noise() - low);
      s[n] = low * Math.sin(Math.PI * Math.min(1, t / 0.13)) + 0.5 * Noise() * (t > 0.12 ? Math.exp(-(t - 0.12) * 300) : 0); } return s; },
    chip() { const s = Buf(0.14); for (const a of [0, 0.045]) for (let k = Math.floor(a * SR), n = 0; k + n < s.length; n++) { const t = n / SR;
      s[k + n] += (a > 0 ? 0.6 : 1) * (0.5 * Noise() * Math.exp(-t * 500) + 0.5 * Sin(2400, t) * Math.exp(-t * 90) + 0.3 * Sin(3700, t) * Math.exp(-t * 110)); } return s; },
  };
  const GAIN = { card: 0.5, chip: 0.6 };

  function raw(name) {             // unnormalisiert, für die Tonspuren
    const key = style + ':' + name;
    if (!cache[key]) cache[key] = make[name]();
    return cache[key];
  }
  function ready(name) {           // abspielfertig
    const key = style + ':n:' + name;
    if (!cache[key]) { const s = Float32Array.from(raw(name)); Normalize(s); const g = GAIN[name] || 1; if (g !== 1) for (let i = 0; i < s.length; i++) s[i] *= g; cache[key] = s; }
    return cache[key];
  }

  function ensure() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC({ sampleRate: SR }); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function playData(data, isTrack, skip) {
    if (!on) return;
    const c = ensure(); if (!c) return;
    const b = c.createBuffer(1, data.length, SR); b.copyToChannel(data, 0);
    const src = c.createBufferSource(); src.buffer = b; src.connect(c.destination);
    src.start(0, Math.max(0, skip || 0));
    if (isTrack) { stopTrack(); track = src; trackEnd = c.currentTime + data.length / SR - (skip || 0); }
    return src;
  }
  function stopTrack() { if (track) { try { track.stop(); } catch (e) { } track = null; } }
  function trackFor(make, sync) {
    if (!on) return;
    const t0 = performance.now();
    const s = Normalize(make());
    playData(s, true, sync ? (performance.now() - t0) / 1000 : 0);
  }
  return {
    get on() { return on; }, set on(v) { on = v; if (!v) stopTrack(); },
    unlock() { ensure(); },
    setStyle(st) { style = st; setTimeout(() => { for (const n of ['ratchet', 'chip', 'card', 'buzz', 'ding']) ready(n); }, 30); },
    play(name) { if (on) playData(ready(name), false); },
    playIfQuiet(name) { if (!on) return; if (track && ctx && ctx.currentTime < trackEnd) return; this.play(name); },
    stopTrack,
    tail(name) { if (on) trackFor(() => Float32Array.from(raw(name)), false); },
    spin(D, end, kind) {
      trackFor(() => {
        const tn = kind === 'Mega' ? 'mega' : kind === 'Jackpot' ? 'jackpot' : (kind === 'Strasse' || kind === 'Spiegel' || kind === 'Pi' || kind === 'Antwort') ? 'medium' : kind === 'Knapp' ? 'knapp' : 'ding';
        const tail = raw(tn), n = D.length, tailAt = 0.12 + Math.max(...D) + 0.22, s = Buf(tailAt + tail.length / SR + 0.05);
        let phase = 0;
        for (let k = 0; k < s.length; k++) {
          const t = k / SR; let speed = 0, turning = 0;
          for (let i = 0; i < n; i++) { const u = (t - 0.12) / D[i]; if (u >= 0 && u < 1) { speed += end[i] * 3 * (1 - u) * (1 - u) / D[i]; turning++; } }
          if (!turning) continue;
          phase += Math.min(26, speed * 0.25) / SR;
          if (phase >= 1) { phase -= 1; AddTick(s, k, 0.35 + 0.4 * turning / n); }
        }
        const notes = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5], thinkEnd = 0.12 + D[0];
        for (let tb = 0.12; tb < thinkEnd - 0.06; tb += 0.07 + R() * 0.04) AddBlip(s, tb, notes[Math.floor(R() * notes.length)], 0.22 * Math.min(1, (thinkEnd - tb) / 0.4));
        const c = Clack(); for (let i = 0; i < n; i++) Mix(s, c, 0.12 + D[i], 0.9);
        Mix(s, tail, tailAt, 1);
        return s;
      }, true);
    },
    wheel(ticks, stopAt, amount) {
      trackFor(() => {
        const tail = raw(amount >= 250 ? 'medium' : amount >= 75 ? 'small' : 'ding'), tailAt = stopAt + 0.1, s = Buf(tailAt + tail.length / SR + 0.05);
        for (const t of ticks) AddTick(s, Math.floor(t * SR), 0.8);
        Mix(s, tail, tailAt, 1); return s;
      }, true);
    },
    roulette(ticks, hops, stopAt, tailName) {
      trackFor(() => {
        const tail = raw(tailName), s = Buf(stopAt + tail.length / SR + 0.05);
        for (const t of ticks) AddBall(s, t, 1150, 0.22);
        hops.forEach((h, i) => AddBall(s, h, 1900 - 130 * i, 0.5 - 0.05 * i));
        Mix(s, tail, stopAt, 1); return s;
      }, true);
    },
  };
})();
