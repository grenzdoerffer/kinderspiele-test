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
    tipp: function (an) { var f = LEITER[Math.min(an, LEITER.length - 1)] * 0.75; ton(f * 1.3, f, 0.14, 0.13); },
    hilfe: function () { ton(523, 784, 0.25, 0.12); },
    fertig: function () { [784, 659, 523, 587, 494, 392].forEach(function (f, i) { ton(f, f, 0.5, 0.13, 0.15 + i * 0.22); }); }
  };
})(this);
