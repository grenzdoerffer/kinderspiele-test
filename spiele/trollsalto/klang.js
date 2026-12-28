// TROLLSALTO, Geräusche: alle im Gerät berechnet, keine Dateien. Ton erst nach der ersten Berührung (iOS).
'use strict';
(function () {
  let a = null, rausch = null, aus = null, an = true;
  function wecken() {
    try {
      if (!a) {
        a = new (window.AudioContext || window.webkitAudioContext)(); aus = a.createGain(); aus.gain.value = an ? 0.7 : 0; aus.connect(a.destination);
        rausch = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (a.state !== 'running') a.resume();
    } catch (e) { a = null; }
  }
  function plumps(t, laut, tief) {
    const o = a.createOscillator(), g = a.createGain(), n = a.createBufferSource(), f = a.createBiquadFilter(), h = a.createGain(), hz = tief + Math.random() * 25;
    o.frequency.setValueAtTime(hz * 2, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.04); g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    n.buffer = rausch; f.type = 'lowpass'; f.frequency.value = 700 + laut * 1100; h.gain.setValueAtTime(laut * 0.5, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g); g.connect(aus); n.connect(f); f.connect(h); h.connect(aus); o.start(t); o.stop(t + 0.22); n.start(t, Math.random() * 0.8, 0.1);
  }
  function grunz(t, hz, ziel, lang, laut, vokal) {     // Trollstimme: rauer Ton durch zwei Mundfilter
    const o = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(ziel, t + lang);
    m.frequency.value = 27; mg.gain.value = hz * 0.12; m.connect(mg); mg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.03); g.gain.setValueAtTime(laut, t + lang * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + lang);
    vokal.forEach((v, i) => { const f = a.createBiquadFilter(), k = a.createGain(); f.type = 'bandpass'; f.frequency.value = v; f.Q.value = 5; k.gain.value = i ? 1 : 2; o.connect(f); f.connect(k); k.connect(g); }); g.connect(aus);
    o.start(t); m.start(t); o.stop(t + lang + 0.02); m.stop(t + lang + 0.02);
  }
  function ton(t, hz, laut, lang) { [1, 2, 3.01].forEach((m, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = hz * m; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut / (1 + i * 2), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + lang); o.connect(g); g.connect(aus); o.start(t); o.stop(t + lang); }); }
  const O = [480, 850], A = [720, 1150], U = [320, 760];
  const spiele = {
    plumps(t, s) { plumps(t, 0.25 + s * 0.6, 70); }, klack(t, s) { plumps(t, 0.2 + s * 0.4, 190); },
    huii(t) { grunz(t, 170, 330, 0.5, 0.2, A); grunz(t + 0.07, 120, 250, 0.55, 0.2, O); }, uff(t) { grunz(t, 130, 75, 0.28, 0.24, U); },
    punkte(t) { [392, 523].forEach((h, i) => ton(t + i * 0.09, h, 0.17, 0.5)); },
    gross(t) { [392, 523, 659, 784].forEach((h, i) => ton(t + i * 0.09, h, 0.2, 0.7)); grunz(t + 0.2, 150, 260, 0.4, 0.2, A); },
    weg(t) { [330, 294, 247, 196].forEach((h, i) => ton(t + i * 0.16, h, 0.16, 0.45)); grunz(t + 0.75, 85, 55, 0.7, 0.16, U); grunz(t + 1.6, 95, 60, 0.7, 0.12, U); },
    sichern(t) { [523, 659, 784].forEach((h, i) => ton(t + i * 0.07, h, 0.16, 0.5)); }, tipp(t) { ton(t, 440, 0.08, 0.12); },
    sieg(t) { [392, 523, 659, 784, 659, 784, 1047].forEach((h, i) => ton(t + i * 0.15, h, 0.24, 1.1)); [262, 330, 392].forEach(h => ton(t + 0.9, h, 0.12, 2)); grunz(t + 1, 150, 300, 0.6, 0.2, A); }
  };
  (window.TS = window.TS || {}).Klang = { wecken, schalten(w) { an = w; if (aus) aus.gain.value = w ? 0.7 : 0; }, spiele(name, s) { if (a && a.state === 'running') spiele[name](a.currentTime + 0.005, s); } };
})();
