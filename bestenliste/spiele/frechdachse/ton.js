// Kurze, selbst erzeugte Toene. Der Ton startet erst nach der ersten Beruehrung.
(function (wurzel) {
  'use strict';
  let audio = null, rauschen = null;

  function wecken() {
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        rauschen = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
        const d = rauschen.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }

  function huelle(laut, t, dauer) {
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    g.connect(audio.destination);
    return g;
  }
  function gleiten(von, bis, dauer, laut, wann, form) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator();
    o.type = form || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    o.connect(huelle(laut, t, dauer));
    o.start(t); o.stop(t + dauer + 0.02);
  }
  function zischen(von, bis, dauer, laut, wann) {   // gefiltertes Rauschen = Schnee
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), q = audio.createBufferSource(), f = audio.createBiquadFilter();
    q.buffer = rauschen;
    f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(von, t);
    f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    q.connect(f); f.connect(huelle(laut, t, dauer));
    q.start(t); q.stop(t + dauer + 0.02);
  }

  wurzel.Ton = {
    wecken: wecken,
    wurf: function () { zischen(500, 2600, 0.13, 0.22); },
    treffer: function () { zischen(1400, 300, 0.16, 0.5, 0.1); gleiten(520, 190, 0.22, 0.2, 0.11, 'triangle'); },
    gold: function () { zischen(1400, 300, 0.14, 0.4, 0.1); [784, 988, 1175, 1568, 2093].forEach(function (f, i) { gleiten(f, f, 0.22, 0.13, 0.1 + i * 0.065); }); },
    freund: function () { zischen(1200, 300, 0.14, 0.35, 0.1); gleiten(1500, 900, 0.16, 0.14, 0.12, 'triangle'); gleiten(420, 250, 0.45, 0.16, 0.28, 'sine'); },
    daneben: function () { zischen(700, 250, 0.12, 0.2, 0.11); },
    laden: function () { [0, 0.11, 0.22].forEach(function (w, i) { zischen(900 + i * 300, 1600 + i * 300, 0.07, 0.3, w); }); },
    geladen: function () { gleiten(660, 990, 0.1, 0.13); },
    gedreht: function () { gleiten(880, 1180, 0.06, 0.035); },
    hamster: function () { [1250, 1500, 1900].forEach(function (f, i) { gleiten(f, f * 1.25, 0.09, 0.1, i * 0.1); }); gleiten(523, 1047, 0.3, 0.12, 0.32, 'triangle'); },
    leer: function () { gleiten(150, 90, 0.11, 0.25, 0, 'square'); },
    ende: function () { [523, 659, 784, 1047].forEach(function (f, i) { gleiten(f, f, 0.4, 0.15, i * 0.14); }); }
  };
})(window);
