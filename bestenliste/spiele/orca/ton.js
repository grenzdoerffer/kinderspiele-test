// Selbst erzeugte Töne. Der Ton startet erst nach der ersten Berührung.
(function (wurzel) {
  'use strict';
  let audio = null, rauschen = null;

  function wecken() {
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        rauschen = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const d = rauschen.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }

  function huelle(t, dauer, laut, an) {
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + (an || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    g.connect(audio.destination);
    return g;
  }

  function ton(von, bis, dauer, laut, wann, form) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator();
    o.type = form || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    o.connect(huelle(t, dauer, laut));
    o.start(t); o.stop(t + dauer + 0.02);
  }

  // Wasser: gefiltertes Rauschen
  function wasser(von, bis, dauer, laut, an) {
    if (!audio) return;
    const t = audio.currentTime, q = audio.createBufferSource(), f = audio.createBiquadFilter();
    q.buffer = rauschen;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(von, t);
    f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    q.connect(f); f.connect(huelle(t, dauer, laut, an));
    q.start(t); q.stop(t + dauer + 0.02);
  }

  wurzel.Ton = {
    wecken: wecken,
    absprung: function () { wasser(500, 4000, 0.45, 0.22, 0.05); ton(180, 520, 0.3, 0.07); },
    eintauchen: function () { wasser(3200, 300, 0.55, 0.28); ton(520, 150, 0.22, 0.1); },
    perfekt: function () { wasser(2500, 700, 0.25, 0.16); ton(900, 300, 0.12, 0.12); [1047, 1319, 1568, 2093].forEach(function (f, i) { ton(f, f, 0.5, 0.13, 0.08 + i * 0.07); }); },
    // Platsch: dumpfer Schlag, große Fontäne, dann schüttelt er sich
    klatscher: function () { wasser(6000, 200, 1.3, 0.7); ton(140, 40, 0.45, 0.45, 0, 'triangle'); for (let i = 0; i < 6; i++) ton(i % 2 ? 260 : 330, i % 2 ? 230 : 300, 0.08, 0.1, 0.45 + i * 0.09, 'triangle'); },
    kunststueck: function () { [660, 880, 1175].forEach(function (f, i) { ton(f, f, 0.28, 0.12, i * 0.07); }); },
    ring: function () { ton(1320, 1320, 0.5, 0.15); ton(1760, 1760, 0.6, 0.1, 0.08); },
    aufgabe: function () { [784, 988, 1175, 1568, 1976].forEach(function (f, i) { ton(f, f, 0.55, 0.13, 0.25 + i * 0.09, 'triangle'); }); },
    lauf: function () { for (let i = 0; i < 9; i++) ton(300 + i * 40, 480 + i * 40, 0.1, 0.08, i * 0.15, 'triangle'); },
    ende: function () { [523, 659, 784, 1047].forEach(function (f, i) { ton(f, f, 0.4, 0.14, i * 0.14); }); }
  };
})(this);
