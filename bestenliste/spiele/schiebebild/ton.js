// Kurze, selbst erzeugte Töne. Der Ton startet erst nach der ersten Berührung.
(function (wurzel) {
  'use strict';
  var audio = null;
  function wecken() {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }
  function ton(von, bis, dauer, laut, wann) {
    if (!audio) return;
    var t = audio.currentTime + (wann || 0), o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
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
    schieben: function (richtig) { ton(210, 330, 0.08, 0.13); if (richtig) ton(660, 880, 0.12, 0.09, 0.07); },
    nein: function () { ton(190, 160, 0.12, 0.08); },
    fertig: function () { [523, 587, 659, 784, 880, 1047].forEach(function (f, i) { ton(f, f, 0.32, 0.14, 0.15 + i * 0.12); }); }
  };
})(this);
