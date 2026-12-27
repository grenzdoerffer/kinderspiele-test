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
    malen: function (k) { var f = LEITER[Math.min(k, LEITER.length - 1)]; ton(f, f, 0.16, 0.13); },
    leer: function () { ton(300, 260, 0.08, 0.09); },
    weg: function () { ton(420, 260, 0.12, 0.09); },
    linie: function () { ton(659, 659, 0.14, 0.1, 0.06); ton(988, 988, 0.22, 0.1, 0.15); },
    hilfe: function () { ton(523, 784, 0.25, 0.12); },
    fertig: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { ton(f, f, 0.36, 0.15, 0.2 + i * 0.13); }); }
  };
})(this);
