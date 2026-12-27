// Alle Töne im Gerät selbst erzeugt: Hufe, Flügel, Wind, ruhige Harfenmusik. Beginnt erst nach der ersten Berührung (iOS).
(function (w) {
  'use strict';
  let k = null, aus = null, hall = null, rausch = null, wind = null, uhr = null, takt = 0, naechster = 0, altPh = 0;
  function wecken() {
    if (!k) {
      const AC = w.AudioContext || w.webkitAudioContext; if (!AC) return; try { k = new AC(); } catch (e) { return; }
      const d = k.createDynamicsCompressor(); d.connect(k.destination); aus = k.createGain(); aus.gain.value = .75; aus.connect(d);
      rausch = k.createBuffer(1, k.sampleRate, k.sampleRate); const f = rausch.getChannelData(0); for (let i = 0; i < f.length; i++) f[i] = Math.random() * 2 - 1;
      const n = Math.floor(k.sampleRate * 2.4), b = k.createBuffer(2, n, k.sampleRate); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * .5; }
      const h = k.createConvolver(); h.buffer = b; hall = k.createGain(); hall.gain.value = .55; hall.connect(h); h.connect(aus);
      const q = k.createBufferSource(), wb = k.createBiquadFilter(), wg = k.createGain(); q.buffer = rausch; q.loop = true; wb.type = 'bandpass'; wb.Q.value = .8; wb.frequency.value = 300; wg.gain.value = .012; q.connect(wb); wb.connect(wg); wg.connect(aus); q.start(); wind = { b: wb, g: wg };
      naechster = k.currentTime + .4; uhr = setInterval(musik, 180);
    }
    if (k.state !== 'running') { const p = k.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  function ton(hz, bis, dauer, laut, form, start, mitHall) {
    if (!k) return; const t = Math.max(k.currentTime, start || 0), o = k.createOscillator(), g = k.createGain(); o.type = form || 'sine'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); o.connect(g); g.connect(aus); if (mitHall) g.connect(hall); o.start(t); o.stop(t + dauer + .02);
  }
  function hauch(von, bis, dauer, laut, spitz) {
    if (!k) return; const t = k.currentTime, q = k.createBufferSource(), b = k.createBiquadFilter(), g = k.createGain(); q.buffer = rausch; q.loop = true; b.type = 'bandpass'; b.Q.value = spitz || 1; b.frequency.setValueAtTime(von, t); b.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + Math.min(.05, dauer * .3)); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); q.connect(b); b.connect(g); g.connect(aus); q.start(t, Math.random() * .7); q.stop(t + dauer + .02);
  }
  // Eigene ruhige Folge in d-Dorisch: Fläche und gezupfte Töne
  const N = m => 440 * Math.pow(2, (m - 69) / 12), AKK = [[50, 57, 62, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69], [45, 57, 60, 64, 71], [50, 57, 62, 67, 69], [53, 57, 60, 65, 72], [48, 55, 60, 62, 67], [45, 52, 57, 60, 64]], LAUF = [1, 2, 3, 4, 3, 2, 4, 1];
  function musik() {
    if (!k || k.state !== 'running') return; if (naechster < k.currentTime - 1) naechster = k.currentTime + .1;
    while (naechster < k.currentTime + .5) {
      const a = AKK[Math.floor(takt / 8) % 8], i = takt % 8;
      if (i === 0) for (const m of [a[0], a[1], a[2]]) { const o = k.createOscillator(), g = k.createGain(), f = k.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = N(m); o.detune.value = Math.random() * 8 - 4; f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(.0001, naechster); g.gain.linearRampToValueAtTime(.028, naechster + 1.4); g.gain.linearRampToValueAtTime(.0001, naechster + 5.2); o.connect(f); f.connect(g); g.connect(aus); g.connect(hall); o.start(naechster); o.stop(naechster + 5.3); }
      if (Math.floor(takt / 32) % 2 === 0 ? i % 2 === 0 : i !== 5) { const m = a[LAUF[(i + Math.floor(takt / 16)) % 8]] + (i === 3 || i === 6 ? 12 : 0); ton(N(m), N(m), 1.5, .034, 'triangle', naechster, true); ton(N(m + 12), N(m + 12), .6, .010, 'sine', naechster, true); }
      naechster += .47; takt++;
    }
  }
  const huf = (laut, weich) => { ton(115 + Math.random() * 25, 48, .10, laut, 'sine'); hauch(weich ? 420 : 900, 260, .06, laut * .5, .8); };
  let schlagUhr = 0;
  function ritt(ph, tempo, luft, schlaegt, nass, dt, stein) {
    if (!k) return; const t = k.currentTime; wind.g.gain.setTargetAtTime(.010 + Math.min(.09, tempo * tempo / 2600) + (luft ? .03 : 0), t, .2); wind.b.frequency.setTargetAtTime(260 + tempo * 34, t, .2);
    if (!luft && tempo > .4) { const l = tempo < 2.6 ? [0, .25, .5, .75] : tempo < 6.4 ? [0, .5] : [0, .12, .42, .56]; for (const p of l) if ((altPh <= p && ph > p) || (ph < altPh && (p > altPh || p < ph))) { if (nass) hauch(1400, 500, .16, .07); else huf(.10 + Math.min(.16, tempo * .012), !stein); } } altPh = ph;
    if (schlaegt) { schlagUhr -= dt; if (schlagUhr <= 0) { schlagUhr = .66; hauch(180, 620, .34, .26, .7); } } else schlagUhr = 0;
  }
  const folge = (l, ab, d, laut) => l.forEach((m, i) => ton(N(m), N(m), d, laut, 'triangle', k.currentTime + i * ab, true));
  const TOENE = {
    tipp: () => ton(520, 560, .07, .06, 'triangle'), wahl: () => folge([74, 81], .06, .5, .06), absprung: () => hauch(300, 900, .22, .12), landung: v => { huf(Math.min(.4, .12 + v * .03)); }, platsch: () => { hauch(2200, 350, .5, .3, .6); },
    kristall: () => folge([81, 86, 88, 93], .07, .9, .075), sauber: () => folge([74, 81], .08, .6, .08), gerissen: () => { ton(170, 60, .22, .3, 'triangle'); hauch(700, 200, .3, .22); }, ring: n => folge([69 + n, 76 + n, 81 + n], .06, .9, .08), rune: n => { const m = [62, 65, 69, 72, 74, 77][(n - 1) % 6]; ton(N(m), N(m), 2.2, .12, 'sine', 0, true); ton(N(m + 12), N(m + 12), 1.6, .06, 'triangle', 0, true); },
    beginn: () => folge([62, 69, 74], .13, 1, .1), geschafft: () => folge([62, 69, 74, 77, 81, 86], .12, 1.8, .11), verloren: () => folge([65, 62, 57], .2, 1, .08), stoss: () => ton(120, 50, .16, .25), frei: () => folge([86, 90, 93, 98], .08, 1.4, .06)
  };
  w.Klang = { wecken, ritt, still: () => { if (wind) wind.g.gain.setTargetAtTime(.010, k.currentTime, .3); }, spiel: (n, v) => { if (k && TOENE[n]) TOENE[n](v); }, halt: () => { if (k && k.state === 'running') k.suspend(); } };
})(window);
