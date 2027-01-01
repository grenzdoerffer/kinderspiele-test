// Kurze, selbst erzeugte Töne. Der Ton startet erst nach der ersten Berührung.
(function (wurzel) {
  'use strict';
  let audio = null;

  function wecken() {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }

  // Ein Ton, der von einer Frequenz zur anderen gleitet und weich verklingt.
  function gleiten(von, bis, dauer, laut, wann, form) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0);
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = form || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + dauer + 0.02);
  }

  wurzel.Ton = {
    wecken: wecken,
    schuss: function () { gleiten(260, 620, 0.14, 0.16); },
    abprall: function () { gleiten(900, 620, 0.06, 0.09, 0, 'triangle'); },
    landen: function () { gleiten(240, 160, 0.09, 0.14); },
    platzen: function (anzahl) {
      for (let i = 0; i < Math.min(anzahl, 10); i++) gleiten(420 + i * 65, 900 + i * 110, 0.08, 0.18, i * 0.055);
    },
    fallen: function () { gleiten(700, 220, 0.45, 0.1, 0.15); },
    gewonnen: function () { [523, 659, 784, 1047].forEach(function (f, i) { gleiten(f, f, 0.35, 0.15, i * 0.13); }); },
    verloren: function () { [440, 370].forEach(function (f, i) { gleiten(f, f * 0.96, 0.35, 0.12, i * 0.22); }); }
  };
})(this);
