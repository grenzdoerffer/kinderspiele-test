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
  var LEITER = [392, 440, 494, 587, 659, 784];
  wurzel.Ton = {
    wecken: wecken,
    drehen: function (nass) { ton(260, 340, 0.07, 0.1); if (nass) ton(500 + 40 * Math.min(nass, 12), 900 + 40 * Math.min(nass, 12), 0.16, 0.1, 0.06); },
    hilfe: function () { ton(523, 784, 0.25, 0.12); },
    fertig: function () { [523, 587, 659, 784, 880, 1047].forEach(function (f, i) { ton(f, f, 0.32, 0.14, 0.15 + i * 0.12); }); }
  };
})(this);
