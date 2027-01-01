// Alle Geräusche der Himmelsbahn, im Gerät selbst erzeugt. Beginnt erst nach der ersten Berührung (iOS).
(function (w) {
  'use strict';
  let k = null, aus = null, motor = null, wind = null, rauschen = null;
  function wecken() {
    if (!k) {
      const AC = w.AudioContext || w.webkitAudioContext;
      if (!AC) return;
      try { k = new AC(); } catch (e) { return; }
      const d = k.createDynamicsCompressor(); d.connect(k.destination);
      aus = k.createGain(); aus.gain.value = 0.7; aus.connect(d);
      rauschen = k.createBuffer(1, k.sampleRate, k.sampleRate);
      const f = rauschen.getChannelData(0); for (let i = 0; i < f.length; i++) f[i] = Math.random() * 2 - 1;
    }
    if (k.state !== 'running') { const p = k.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  function ton(hz, bis, dauer, laut, form, start) {
    if (!k) return;
    const t = k.currentTime + (start || 0), o = k.createOscillator(), g = k.createGain();
    o.type = form || 'sine'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(aus); o.start(t); o.stop(t + dauer + 0.02);
  }
  function hauch(von, bis, dauer, laut) {
    if (!k) return;
    const t = k.currentTime, q = k.createBufferSource(), b = k.createBiquadFilter(), g = k.createGain();
    q.buffer = rauschen; q.loop = true; b.type = 'bandpass'; b.Q.value = 1.2;
    b.frequency.setValueAtTime(von, t); b.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q.connect(b); b.connect(g); g.connect(aus); q.start(t); q.stop(t + dauer + 0.02);
  }
  const MOTOR = { phantom: { form: 'triangle', tief: 70, steigt: 4.5 }, brecher: { form: 'sawtooth', tief: 48, steigt: 3.2 }, hornisse: { form: 'sawtooth', tief: 66, steigt: 6 }, nachtfalke: { form: 'triangle', tief: 92, steigt: 6.2 }, koloss: { form: 'sawtooth', tief: 38, steigt: 2.6 }, dreizack: { form: 'sawtooth', tief: 58, steigt: 4.6 }, blitz: { form: 'sawtooth', tief: 84, steigt: 7 }, skarabaeus: { form: 'triangle', tief: 110, steigt: 5.2 } };
  function fahrtBeginnt(art) {
    fahrtEndet();
    if (!k) return;
    const o = k.createOscillator(), o2 = k.createOscillator(), b = k.createBiquadFilter(), g = k.createGain();
    const m = MOTOR[art] || MOTOR.phantom; o.type = m.form; o2.type = 'sine'; b.type = 'lowpass'; b.frequency.value = 300; g.gain.value = 0;
    o.connect(b); o2.connect(b); b.connect(g); g.connect(aus); o.start(); o2.start();
    motor = { o: o, o2: o2, b: b, g: g, m: m };
    const q = k.createBufferSource(), wb = k.createBiquadFilter(), wg = k.createGain();
    q.buffer = rauschen; q.loop = true; wb.type = 'bandpass'; wb.Q.value = 0.7; wg.gain.value = 0;
    q.connect(wb); wb.connect(wg); wg.connect(aus); q.start(); wind = { q: q, b: wb, g: wg };
  }
  function fahrtEndet() {
    [motor && motor.o, motor && motor.o2, wind && wind.q].forEach(q => { if (q) try { q.stop(); } catch (e) { /* schon still */ } });
    motor = wind = null;
  }
  function fahrt(tempo, luft, rutscht, gas) {
    if (!motor) return;
    const t = k.currentTime, v = Math.abs(tempo), m = motor.m;
    motor.o.frequency.setTargetAtTime(m.tief + v * m.steigt, t, 0.06);
    motor.o2.frequency.setTargetAtTime(m.tief / 2 + v * 1.7, t, 0.06);
    motor.b.frequency.setTargetAtTime(220 + v * 16, t, 0.08);
    motor.g.gain.setTargetAtTime((luft ? 0.05 : 0.09) + (gas ? 0.05 : 0), t, 0.08);
    wind.b.frequency.setTargetAtTime(rutscht > 3 ? 1500 : 350 + v * 24, t, 0.08);
    wind.g.gain.setTargetAtTime(Math.min(0.2, v * v / 9000 + (luft ? 0.05 : 0) + (rutscht > 3 ? 0.06 : 0)), t, 0.08);
  }
  const TOENE = {
    turbo: () => { hauch(400, 3200, 0.7, 0.35); ton(220, 880, 0.5, 0.12, 'triangle'); },
    stern: n => { const h = [784, 880, 988, 1175][(n || 0) % 4]; ton(h, h, 0.16, 0.16, 'triangle'); ton(h * 1.5, h * 1.5, 0.28, 0.13, 'triangle', 0.07); },
    punkt: () => [523, 659, 784].forEach((h, i) => ton(h, h, 0.3, 0.15, 'triangle', i * 0.08)),
    hammer: () => { ton(180, 50, 0.35, 0.5); ton(520, 140, 0.4, 0.18, 'triangle', 0.02); },
    landung: v => { ton(120, 45, 0.18, Math.min(0.4, 0.08 + v * 0.02)); },
    wippe: v => { ton(170, 60, 0.2, Math.min(0.45, 0.2 + v * 0.08)); ton(95, 50, 0.3, 0.3, 'triangle', 0.02); },
    schuss: () => { hauch(200, 4200, 0.9, 0.45); ton(90, 420, 0.45, 0.35); ton(300, 1200, 0.5, 0.12, 'triangle', 0.05); },
    treffer: () => { hauch(500, 3400, 0.6, 0.3); [659, 988, 1319].forEach((h, i) => ton(h, h, 0.26, 0.15, 'triangle', i * 0.06)); },
    schubs: wucht => { const l = Math.min(0.5, 0.16 + (wucht || 0) * 0.03); ton(150, 55, 0.18, l); ton(420, 190, 0.12, l * 0.45, 'triangle'); },
    planke: () => { ton(240, 90, 0.3, 0.3); ton(760, 380, 0.22, 0.12, 'triangle', 0.03); },
    rand: () => { ton(300, 160, 0.09, 0.12, 'triangle'); },
    sturz: () => { ton(900, 160, 0.8, 0.16); },
    weiter: () => { ton(330, 660, 0.18, 0.14, 'triangle'); },
    ziel: () => [523, 659, 784, 1047, 784, 1047].forEach((h, i) => ton(h, h, i === 5 ? 0.8 : 0.2, 0.18, 'triangle', i * 0.13)),
    absprung: () => { hauch(300, 2600, 0.9, 0.3); ton(260, 780, 0.6, 0.12, 'triangle'); },
    abkuerzung: () => [659, 880, 1175].forEach((h, i) => ton(h, h, 0.3, 0.16, 'triangle', 0.05 + i * 0.09)),
    zapp: () => { ton(1400, 90, 0.3, 0.2, 'sawtooth'); hauch(5000, 700, 0.3, 0.3); },
    platz: () => { hauch(900, 200, 0.22, 0.5); ton(150, 60, 0.15, 0.3); },
    geist: () => { ton(420, 170, 0.9, 0.16); ton(433, 180, 0.9, 0.16); hauch(300, 900, 0.8, 0.25); },
    schlag: () => { hauch(180, 1800, 0.5, 0.55); ton(110, 42, 0.45, 0.4); },
    prall: () => { ton(660, 990, 0.12, 0.22, 'square'); ton(990, 1320, 0.2, 0.12, 'triangle', 0.06); ton(140, 60, 0.12, 0.3); },
    tipp: () => ton(600, 760, 0.08, 0.12, 'triangle')
  };
  w.Klang = {
    wecken: wecken, fahrtBeginnt: fahrtBeginnt, fahrtEndet: fahrtEndet, fahrt: fahrt,
    spiel: (n, v) => { if (k && TOENE[n]) TOENE[n](v); },
    halt: () => { if (k && k.state === 'running') k.suspend(); }
  };
})(window);
