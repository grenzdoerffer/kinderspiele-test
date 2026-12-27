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
    schlag: function (seite) { const f = seite === 'links' ? 420 : 560; ton(f, f * 1.5, 0.11, 0.22, 0, 'triangle'); },
    bande: function () { ton(300, 240, 0.06, 0.08); },
    punkt: function () { ton(660, 660, 0.12, 0.16); ton(880, 880, 0.22, 0.16, 0.1); },
    sieg: function () { [523, 659, 784, 1047].forEach(function (f, i) { ton(f, f, 0.35, 0.16, i * 0.13, 'triangle'); }); }
  };
})(this);
