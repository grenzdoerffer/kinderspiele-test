// BRÜCKENLAUF, Geräusche: alle im Gerät berechnet, keine Dateien. Ton erst nach der ersten Berührung (iOS).
'use strict';
(function () {
  let a = null, rausch = null, aus = null;
  function wecken() {
    try {
      if (!a) {
        a = new (window.AudioContext || window.webkitAudioContext)();
        aus = a.createGain(); aus.gain.value = 0.7; aus.connect(a.destination);
        rausch = a.createBuffer(1, a.sampleRate, a.sampleRate);
        const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (a.state !== 'running') a.resume();
    } catch (e) { a = null; }
  }
  function klopf(t, hz, laut, lang) {        // Holz auf Holz
    const o = a.createOscillator(), g = a.createGain(), n = a.createBufferSource(), f = a.createBiquadFilter(), h = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hz * 1.5, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.02);
    g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.001, t + lang);
    n.buffer = rausch; f.type = 'bandpass'; f.frequency.value = hz * 4; f.Q.value = 1.2;
    h.gain.setValueAtTime(laut * 0.7, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    o.connect(g); g.connect(aus); n.connect(f); f.connect(h); h.connect(aus);
    o.start(t); o.stop(t + lang); n.start(t, Math.random() * 0.8, 0.05);
  }
  function ton(t, hz, laut, lang) {          // gezupfte Saite
    [1, 2, 3.01].forEach((m, i) => {
      const o = a.createOscillator(), g = a.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = hz * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut / (1 + i * 2), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + lang / (1 + i * 0.6));
      o.connect(g); g.connect(aus); o.start(t); o.stop(t + lang);
    });
  }
  const spiele = {
    wurf(t) { [0, 0.09, 0.2, 0.27, 0.41, 0.5, 0.63, 0.7].forEach((v, i) => klopf(t + v, 420 + Math.random() * 260, 0.4 - i * 0.035, 0.06)); },
    schritt(t) { klopf(t, 300 + Math.random() * 40, 0.3, 0.09); },
    planke(t) { klopf(t, 170 + Math.random() * 30, 0.4, 0.14); },
    schlag(t) { klopf(t, 95, 0.8, 0.3); klopf(t + 0.09, 210, 0.35, 0.12); [440, 349, 262].forEach((h, i) => ton(t + 0.16 + i * 0.12, h, 0.12, 0.35)); },
    ziel(t) { [523, 659, 784].forEach((h, i) => ton(t + i * 0.09, h, 0.2, 0.7)); },
    pasch(t) { [659, 880].forEach((h, i) => ton(t + i * 0.1, h, 0.16, 0.5)); },
    sieg(t) { [392, 523, 659, 784, 659, 784, 1047].forEach((h, i) => ton(t + i * 0.15, h, 0.24, 1.1)); [262, 330, 392].forEach(h => ton(t + 0.9, h, 0.12, 2)); }
  };
  window.BL.Klang = { wecken, spiele(name) { if (a && a.state === 'running') spiele[name](a.currentTime + 0.005); } };
})();
