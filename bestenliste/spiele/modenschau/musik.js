// Musik und Geräusche der Modenschau, alles selbst erzeugt (Web Audio). Drei Stimmungen; der Takt hängt an
// der Audio-Uhr. Anhalten = Uhr anhalten (suspend), dadurch bleiben Musik und Takt zusammen stehen.
var MUSIK = (function () {
  'use strict';
  var ctx = null, bus = null, rauschen = null, planer = null, noten = [], naechste = 0;

  // Nur aus einer Berührung heraus aufrufen (iOS).
  function wecken() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    if (!ctx) {
      ctx = new A();
      var b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      rauschen = b;
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }

  function huelle(t, an, laut, aus) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + an);
    g.gain.exponentialRampToValueAtTime(0.0001, t + an + aus);
    g.connect(bus);
    return g;
  }
  function ton(t, halbton, dauer, laut, form, filter, an) {
    var o = ctx.createOscillator(), g = huelle(t, an || 0.01, laut, dauer);
    o.type = form;
    o.frequency.value = 440 * Math.pow(2, halbton / 12); // Halbton 0 = a1
    if (filter) {
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = filter;
      o.connect(f); f.connect(g);
    } else o.connect(g);
    o.start(t);
    o.stop(t + dauer + (an || 0.01) + 0.05);
  }
  function geraeusch(t, dauer, laut, art, hz, an) {
    var q = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = huelle(t, an || 0.002, laut, dauer);
    q.buffer = rauschen;
    f.type = art; f.frequency.value = hz;
    q.connect(f); f.connect(g);
    q.start(t, Math.random() * 0.5);
    q.stop(t + dauer + 0.1);
  }
  function trommel(t, laut) {
    var o = ctx.createOscillator(), g = huelle(t, 0.004, laut, 0.22);
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
    o.connect(g);
    o.start(t); o.stop(t + 0.3);
  }

  // Akkorde als Halbtöne zum a1. Ein Takt = 4 Schläge.
  var STUECKE = {
    elegant: { akkorde: [[3, 7, 10], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], melodie: [15, 19, 22, 19, 17, 15, 12, 15, 19, 20, 19, 15, 17, 14, 10, 14] },
    froehlich: { akkorde: [[3, 7, 10], [8, 12, 15], [10, 14, 17], [3, 7, 10]], melodie: [15, 19, 22, 19, 20, 24, 20, 17, 17, 22, 26, 22, 19, 22, 27, 22] },
    rockig: { akkorde: [[-5, 2, 7], [-9, -2, 3], [-7, 0, 5], [-5, 2, 7]], melodie: [7, 7, 10, 12, 3, 7, 10, 7, 5, 5, 8, 12, 7, 10, 14, 10] }
  };
  function schlag(stil, b, t, s) {
    var S = STUECKE[stil], takt = Math.floor(b / 4) % 4, i = b % 4, a = S.akkorde[takt], m = S.melodie[(takt * 4 + i)];
    if (stil === 'elegant') {
      if (i === 0) { ton(t, a[0] - 24, s * 3.5, 0.2, 'sine'); a.forEach(function (n) { ton(t, n - 12, s * 3.8, 0.045, 'triangle', 1400, 0.25); }); trommel(t, 0.22); }
      if (i === 2) trommel(t, 0.14);
      geraeusch(t + s / 2, 0.05, 0.035, 'highpass', 7000);
      ton(t, m, s * 1.6, 0.07, 'sine');
      ton(t, m + 12, s * 0.8, 0.018, 'sine');
      ton(t + s / 2, a[i % 3], s * 0.9, 0.035, 'sine');
    } else if (stil === 'froehlich') {
      trommel(t, i % 2 ? 0.16 : 0.3);
      if (i % 2) geraeusch(t, 0.09, 0.14, 'bandpass', 1500);
      geraeusch(t + s / 2, 0.04, 0.05, 'highpass', 8000);
      ton(t, a[0] - 24, s * 0.4, 0.17, 'triangle');
      ton(t + s / 2, a[2] - 24, s * 0.4, 0.13, 'triangle');
      a.forEach(function (n) { ton(t + s / 2, n - 12, s * 0.3, 0.035, 'square', 1800); });
      ton(t, m, s * 0.45, 0.1, 'triangle'); ton(t, m + 12, s * 0.2, 0.03, 'sine');
    } else {
      if (i % 2 === 0) trommel(t, 0.42);
      else geraeusch(t, 0.16, 0.22, 'bandpass', 1800);
      if (i === 2) trommel(t + s / 2, 0.3);
      geraeusch(t, 0.04, 0.07, 'highpass', 7500); geraeusch(t + s / 2, 0.04, 0.045, 'highpass', 7500);
      ton(t, a[0] - 24, s * 0.45, 0.11, 'sawtooth', 500); ton(t + s / 2, a[0] - 24, s * 0.45, 0.09, 'sawtooth', 500);
      if (i === 0 || i === 2) a.forEach(function (n) { ton(t, n - 12, s * 1.5, 0.035, 'sawtooth', 1600); });
      if (takt % 2 === 1) ton(t, m + 12, s * 0.7, 0.045, 'square', 2400);
    }
  }

  function stoppen() {
    if (planer) { clearInterval(planer); planer = null; }
    if (bus) { bus.disconnect(); bus = null; }
    noten = []; naechste = 0;
  }
  function neuerBus() {
    stoppen();
    bus = ctx.createGain();
    bus.gain.value = 0.7;
    var k = ctx.createDynamicsCompressor();
    bus.connect(k); k.connect(ctx.destination);
  }

  // Stimmung ab der Audio-Zeit t0 über "schlaege" Schläge spielen, mit Schlussakkord.
  function spielen(stil, bpm, schlaege, t0) {
    neuerBus();
    var s = 60 / bpm;
    for (var b = 0; b < schlaege; b++) noten.push({ b: b, t: t0 + b * s });
    function planen() {
      while (naechste < noten.length && noten[naechste].t < ctx.currentTime + 0.3) {
        var n = noten[naechste++];
        schlag(stil, n.b, n.t, s);
        if (n.b === schlaege - 1) STUECKE[stil].akkorde[0].forEach(function (h) { ton(n.t + s, h - 12, s * 3, 0.08, 'triangle', 2000); ton(n.t + s, h, s * 3, 0.04, 'sine'); });
      }
    }
    planen();
    planer = setInterval(planen, 60);
  }

  function glanz(perfekt) {
    if (!ctx || !bus) return;
    var t = ctx.currentTime;
    ton(t, perfekt ? 27 : 24, 0.25, 0.09, 'sine');
    if (perfekt) ton(t + 0.06, 34, 0.3, 0.07, 'sine');
    geraeusch(t, 0.04, 0.05, 'highpass', 5000); // Kameraklick
  }
  function klatschen(sekunden) {
    if (!ctx) return;
    neuerBus();
    var t = ctx.currentTime + 0.05;
    for (var i = 0; i < sekunden * 45; i++) {
      var x = Math.random() * sekunden;
      geraeusch(t + x, 0.04, 0.12 * (1 - x / sekunden) + 0.02, 'bandpass', 900 + Math.random() * 1400);
    }
    [3, 7, 10, 15].forEach(function (h, i) { ton(t + i * 0.14, h, 0.8, 0.08, 'triangle'); });
  }
  function glocke(punkte) { // Jury hebt die Tafel
    if (!ctx) return;
    if (!bus) neuerBus();
    var t = ctx.currentTime;
    ton(t, 8 + punkte, 0.5, 0.11, 'sine'); ton(t, 20 + punkte, 0.3, 0.03, 'sine');
  }

  function kamera() { // Auslöser: zwei kurze Klicks
    if (!ctx) return;
    if (!bus) neuerBus();
    var t = ctx.currentTime + 0.02;
    geraeusch(t, 0.03, 0.22, 'highpass', 2500);
    geraeusch(t + 0.09, 0.05, 0.16, 'bandpass', 1800);
  }

  return { wecken: wecken, kamera: kamera, spielen: spielen, stoppen: stoppen, glanz: glanz, klatschen: klatschen, glocke: glocke,
    ctx: function () { return ctx; } };
})();
