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

  function ton(von, bis, dauer, laut, wann, form) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator(), g = audio.createGain();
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
    setzen: function (wer) { const f = wer === 'sonne' ? 587 : 392; ton(f, f * 1.02, 0.28, 0.2, 0, 'triangle'); ton(f * 2, f * 2, 0.16, 0.06, 0.03); },
    weg: function () { ton(620, 240, 0.22, 0.07); },
    voll: function () { ton(200, 150, 0.14, 0.16, 0, 'triangle'); },
    tick: function () { ton(880, 860, 0.05, 0.1); },
    vorbei: function () { ton(330, 220, 0.3, 0.16, 0, 'triangle'); },
    sieg: function () { [523, 659, 784, 1047].forEach(function (f, i) { ton(f, f, 0.35, 0.16, i * 0.13, 'triangle'); }); },
    gleich: function () { [523, 440, 523].forEach(function (f, i) { ton(f, f, 0.25, 0.14, i * 0.16, 'triangle'); }); }
  };
})(this);
