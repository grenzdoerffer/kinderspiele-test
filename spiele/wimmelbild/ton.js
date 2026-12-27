// Kleine selbst erzeugte Klänge. Der Ton startet erst mit der ersten Berührung (iOS).
(function () {
  'use strict';
  let k = null;
  const an = () => { try { k = k || new (window.AudioContext || window.webkitAudioContext)(); if (k.state !== 'running') k.resume(); } catch (e) { k = null; } };
  ['pointerdown', 'touchend', 'keydown'].forEach(e => document.addEventListener(e, an, { passive: true }));
  function ton(f, ab, dauer, laut, art) {
    if (!k) return; const t = k.currentTime + ab, o = k.createOscillator(), g = k.createGain();
    o.type = art || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dauer);
    o.connect(g); g.connect(k.destination); o.start(t); o.stop(t + dauer + 0.05);
  }
  window.WimmelTon = {
    fund() { ton(784, 0, 0.35, 0.16); ton(1175, 0.09, 0.5, 0.16); ton(2350, 0.09, 0.3, 0.03); },
    daneben() { ton(190, 0, 0.16, 0.12, 'triangle'); },
    tipp() { ton(523, 0, 0.3, 0.09); ton(659, 0.12, 0.35, 0.09); },
    fertig() { [523, 659, 784, 1047, 1319].forEach((f, i) => { ton(f, i * 0.12, 0.8, 0.14); ton(f * 2, i * 0.12, 0.4, 0.025); }); }
  };
})();
