// Selbst erzeugte Geräusche; im Springreiten dazu eine leise Melodie im Takt des Galopps. Der Ton startet erst nach der ersten Berührung.
(function (wurzel) {
  'use strict';
  let audio = null, rauschen = null;

  function wecken() {
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        rauschen = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const d = rauschen.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }
  function huelle(t, dauer, laut) {
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    g.connect(audio.destination);
    return g;
  }
  function ton(von, bis, dauer, laut, wann, art) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator();
    o.type = art || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    o.connect(huelle(t, dauer, laut));
    o.start(t); o.stop(t + dauer + 0.02);
  }
  function zisch(typ, frequenz, dauer, laut, wann) {
    if (!audio) return;
    const t = audio.currentTime + (wann || 0), q = audio.createBufferSource(), f = audio.createBiquadFilter();
    q.buffer = rauschen; f.type = typ; f.frequency.value = frequenz;
    q.connect(f); f.connect(huelle(t, dauer, laut));
    q.start(t, Math.random() * 0.5); q.stop(t + dauer + 0.02);
  }
  // Ein Hufschlag im Sand: dumpfer Schlag und kurzes Knirschen
  function huf(nr, leise) {
    const l = leise ? 0.5 : 1;
    ton([120, 135, 105, 95][nr % 4], 50, 0.09, 0.28 * l);
    zisch('bandpass', [750, 900, 680, 620][nr % 4], 0.07, 0.22 * l);
  }

  // Galopprennen: das Feld (leise, dumpf) und der Jubel ab dem Endspurt
  function feld(laut) {
    ton(85, 45, 0.07, 0.09 * laut);
    zisch('lowpass', 420, 0.06, 0.07 * laut);
  }
  // Zuschauer: zwei Klänge aus werkzeuge/pferdesport-jubel.py (12 s, ohne Naht wiederholbar). Erst Stimmengewirr mit gemeinsamem
  // Klatschen, zum Ziel hin kommt der laute Jubel dazu. Geladen wird vor dem Rennen; fehlt eine Datei, bleibt es still.
  // Der dritte Klang läuft einmal, wenn der Sieger im Ziel ist: Das Publikum bricht in Jubel aus.
  const DATEIEN = ['klang/publikum.mp3?v=202612281341', 'klang/jubel.mp3?v=202612281341', 'klang/zieljubel.mp3?v=202612281341'];
  let klang = [], jubel = null, sieg = null;
  function publikumLaden() {
    if (!audio) return;
    DATEIEN.forEach(function (datei, i) {
      if (klang[i]) return;
      klang[i] = 'lädt';
      const leer = function () { klang[i] = null; }, x = new XMLHttpRequest();
      x.open('GET', datei); x.responseType = 'arraybuffer'; x.onerror = leer;
      x.onload = function () { if (x.status >= 400 || !x.response) leer(); else audio.decodeAudioData(x.response, function (b) { klang[i] = b; }, leer); };
      x.send();
    });
  }
  function jubelAn(laut) {
    if (!audio || !klang[0] || !klang[0].duration || !klang[1] || !klang[1].duration) return;
    const t = audio.currentTime;
    if (!jubel) {
      const stelle = Math.random() * 11;
      jubel = klang.slice(0, 2).map(function (b) {
        const q = audio.createBufferSource(), g = audio.createGain();
        q.buffer = b; q.loop = true; q.loopStart = 1; q.loopEnd = 13;
        g.gain.value = 0;
        q.connect(g); g.connect(audio.destination); q.start(t, 1 + stelle);
        return { q: q, g: g };
      });
    }
    const viel = Math.min(1, Math.max(0, (laut - 0.05) / 0.09));
    [laut * 3 * (1 - 0.4 * viel), laut * 3.4 * viel].forEach(function (w, i) {
      jubel[i].g.gain.cancelScheduledValues(t);
      jubel[i].g.gain.setTargetAtTime(w, t, 0.4);
    });
  }
  function siegerjubel() {
    if (!audio || !klang[2] || !klang[2].duration || sieg) return;
    const q = audio.createBufferSource(), g = audio.createGain();
    q.buffer = klang[2]; g.gain.value = 0.9; q.connect(g); g.connect(audio.destination);
    sieg = { q: q, g: g }; q.onended = function () { if (sieg && sieg.q === q) sieg = null; };
    q.start();
  }
  // langsam: Das Rennen ist aus, der Jubel für den Sieger klingt von selbst aus. Sonst (Pause, Zurück, neues Rennen) hört alles sofort auf.
  function jubelAus(langsam) {
    if (sieg && !langsam) { try { sieg.g.gain.setTargetAtTime(0, audio.currentTime, 0.06); sieg.q.stop(audio.currentTime + 0.4); } catch (e) { /* schon aus */ } sieg = null; }
    if (!jubel) return;
    const t = audio.currentTime;
    jubel.forEach(function (j) { try { j.g.gain.cancelScheduledValues(t); j.g.gain.setTargetAtTime(0, t, langsam ? 0.9 : 0.06); j.q.stop(t + (langsam ? 5 : 0.4)); } catch (e) { /* schon aus */ } });
    jubel = null;
  }

  wurzel.Ton = {
    wecken: wecken,
    feld: feld, publikumLaden: publikumLaden, jubelAn: jubelAn, jubelAus: jubelAus, siegerjubel: siegerjubel,
    publikum: function () { return { geladen: klang.map(function (b) { return b && b.duration || 0; }), sieger: !!sieg, laut: jubel ? jubel.map(function (j) { return j.g.gain.value; }) : [] }; },
    zaehl: function (los) { ton(los ? 880 : 440, los ? 880 : 440, los ? 0.5 : 0.18, 0.18, 0, 'triangle'); },
    belegt: function () { ton(180, 140, 0.12, 0.15, 0, 'square'); },
    huf: huf,
    // Springreiten: Hufschlag und Melodieton zu einem genauen Zeitpunkt (Sekunden ab jetzt)
    schlag: function (wann, hoehe, laut) { ton(hoehe, 38, 0.12, laut, wann); },
    note: function (wann, hoehe, dauer, laut, art) { ton(hoehe, hoehe, dauer, laut, wann, art || 'triangle'); },
    gut: function () { [659, 784].forEach(function (f, i) { ton(f, f, 0.25, 0.1, i * 0.08, 'triangle'); }); },
    absprung: function () { zisch('highpass', 1500, 0.25, 0.06); },
    landung: function () { ton(100, 40, 0.18, 0.4); zisch('lowpass', 900, 0.2, 0.3); ton(90, 40, 0.14, 0.3, 0.09); },
    perfekt: function () { [1047, 1319, 1568].forEach(function (f, i) { ton(f, f, 0.45, 0.14, i * 0.06); }); },
    // Fallende Stange: Holz klackt an die Stütze und zweimal auf den Boden
    stange: function () { [[0, 420, 0.32], [0.22, 300, 0.26], [0.34, 250, 0.14]].forEach(function (p) { ton(p[1], p[1] * 0.8, 0.13, p[2], p[0], 'triangle'); ton(p[1] * 2.7, p[1] * 2.4, 0.05, p[2] * 0.5, p[0], 'triangle'); zisch('bandpass', 1800, 0.04, p[2] * 0.5, p[0]); }); },
    // Verweigern: Schnauben
    verweigert: function () { for (let i = 0; i < 6; i++) zisch('bandpass', 420 - i * 25, 0.07, 0.3 - i * 0.03, i * 0.065); },
    ziel: function () { [784, 988, 1175].forEach(function (f, i) { ton(f, f, 0.35, 0.12, i * 0.1); }); }
  };
})(this);
