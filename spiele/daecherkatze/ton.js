// Klänge und Musik der Dächerkatze, alles selbst erzeugt (Web Audio), keine Tondateien.
// Ton beginnt erst nach der ersten Berührung. Geht er nicht, bleibt das Spiel stumm und läuft weiter.
(function (wurzel) {
  'use strict';
  const M = wurzel.KatzeMusik;
  const MUSIK_LAUT = 0.42, MUSIK_LEISE = 0.28;          // im Spiel / Startbild und Karten
  const VORAUS = 1.2;                               // so weit wird die Musik im Voraus geplant (Sekunden)
  // Welcher Klang zu welchem Spielereignis gehört: genau einer je Ereignis
  const EREIGNIS = { sprung: 'sprung', doppel: 'doppel', landung: 'landung', feder: 'boing', licht: 'gluehwurm', laterne: 'laterne',
    wackeln: 'klappern', absturz: 'absturz', ziel: 'tuer', zisch: 'zischen', dampf: 'fffsch', tauben: 'flattern', wind: 'aufwind', falterflug: 'huschen', falter: 'falter', leben: 'verloren',
    // Am Fluss
    platsch: 'platsch', paddeln: 'paddel', strudel: 'strudel', stroemung: 'weggespuelt', schuettel: 'schuetteln', patsch: 'patsch', klatsch: 'klatsch', knarren: 'knarren', sinkt: 'blubb' };
  const LEITER = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];      // Fünftonleiter

  // Ein Tonwerk auf einem Audio-Kontext (auch ein Offline-Kontext für die Prüfung)
  function werk(audio, offline) {
    const summe = audio.createGain();
    const presse = audio.createDynamicsCompressor();
    presse.threshold.value = -14; presse.knee.value = 10; presse.ratio.value = 8; presse.attack.value = 0.004; presse.release.value = 0.2;
    // Sicherung: bis 0,7 unverändert, darüber weich, nie über 0,95
    const sicher = audio.createWaveShaper(), kurve = new Float32Array(2049);
    for (let i = 0; i < kurve.length; i++) {
      const x = i / 1024 - 1, a = Math.abs(x);
      kurve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
    }
    sicher.curve = kurve;
    summe.connect(presse); presse.connect(sicher); sicher.connect(audio.destination);
    const klang = audio.createGain(); klang.gain.value = 0.9; klang.connect(summe);
    const musikBus = audio.createGain(); musikBus.connect(summe);
    const rauschen = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const d = rauschen.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    function huelle(ziel, t, dauer, laut, an) {
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(laut, t + (an || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      g.connect(ziel);
      return g;
    }
    function ton(t, von, bis, dauer, laut, art, an, ziel) {
      const o = audio.createOscillator();
      o.type = art || 'sine';
      o.frequency.setValueAtTime(von, t);
      if (bis !== von) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      o.connect(huelle(ziel || klang, t, dauer, laut, an));
      o.start(t); o.stop(t + dauer + 0.02);
    }
    function zisch(t, typ, von, bis, dauer, laut, an, q) {
      const s = audio.createBufferSource(), f = audio.createBiquadFilter();
      s.buffer = rauschen; f.type = typ; if (q) f.Q.value = q;
      f.frequency.setValueAtTime(von, t);
      if (bis !== von) f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      s.connect(f); f.connect(huelle(klang, t, dauer, laut, an));
      s.start(t, Math.random() * 0.4); s.stop(t + dauer + 0.02);
    }
    // Glockenton: Grundton und zwei leise Obertöne
    function glocke(t, f, dauer, laut, ziel) {
      ton(t, f, f, dauer, laut, 'sine', 0.004, ziel);
      ton(t, f * 2.01, f * 2.01, dauer * 0.55, laut * 0.28, 'sine', 0.004, ziel);
      ton(t, f * 3.02, f * 3.02, dauer * 0.25, laut * 0.1, 'sine', 0.004, ziel);
    }
    const hz = M.frequenz;

    let leiterNr = 0, leiterZeit = -10;
    const klaenge = {
      sprung: t => zisch(t, 'bandpass', 500, 1500, 0.16, 0.32, 0.04, 1.2),
      doppel: t => { zisch(t, 'bandpass', 900, 2600, 0.16, 0.3, 0.04, 1.4); ton(t, 520, 900, 0.12, 0.06, 'sine', 0.02); },
      landung: (t, o) => { const s = 0.35 + 0.65 * (o.staerke || 0); ton(t, 130, 55, 0.11, 0.24 * s, 'sine', 0.008); zisch(t, 'lowpass', 700, 250, 0.09, 0.2 * s, 0.008); },
      pfote: (t, o) => zisch(t, 'lowpass', o.nr % 2 ? 520 : 640, 300, 0.045, 0.07, 0.006),
      boing: t => { ton(t, 190, 430, 0.28, 0.2, 'sine', 0.015); ton(t + 0.02, 380, 700, 0.2, 0.06, 'triangle', 0.02); },
      gluehwurm: t => {
        if (t - leiterZeit > 1.5 || t < leiterZeit) leiterNr = 0;
        glocke(t, hz(LEITER[Math.min(leiterNr, LEITER.length - 1)]), 0.5, 0.15);
        leiterNr++; leiterZeit = t;
      },
      laterne: t => { zisch(t, 'bandpass', 300, 1200, 0.45, 0.14, 0.18, 0.8); [60, 64, 67].forEach((n, i) => ton(t + 0.08 + i * 0.04, hz(n), hz(n), 1.1, 0.07, 'triangle', 0.08)); },
      klappern: t => [0, 0.13, 0.25, 0.4, 0.52].forEach((v, i) => { zisch(t + v, 'bandpass', 1500 - i % 2 * 300, 1200, 0.035, 0.16, 0.003, 3); ton(t + v, 310 + i % 2 * 60, 260, 0.04, 0.07, 'triangle'); }),
      poltern: t => [0, 0.09, 0.2].forEach((v, i) => { ton(t + v, 110 - i * 12, 50, 0.16, 0.2 - i * 0.04); zisch(t + v, 'lowpass', 600, 180, 0.14, 0.18 - i * 0.04, 0.006); }),
      absturz: t => { ton(t, 520, 230, 0.45, 0.13, 'sine', 0.04); ton(t, 392, 174, 0.45, 0.06, 'sine', 0.04); },
      tuer: (t, o) => {
        [48, 55, 60, 64, 67, 72].forEach((n, i) => ton(t + 0.5 + i * 0.12, hz(n), hz(n), 1.6, 0.055, 'triangle', 0.1));
        if (o.glocken) [0.2, 1.3].forEach(v => { glocke(t + v, hz(55), 1.4, 0.13); ton(t + v, hz(55) * 2.4, hz(55) * 2.4, 0.5, 0.03); });
      },
      zischen: t => zisch(t, 'highpass', 3800, 4600, 0.65, 0.07, 0.3),
      fffsch: t => zisch(t, 'bandpass', 1400, 700, 0.7, 0.22, 0.09, 0.7),
      flattern: t => [0, 0.07, 0.15, 0.22, 0.31, 0.4, 0.5].forEach((v, i) => zisch(t + v, 'bandpass', 900 + (i % 3) * 250, 600, 0.05, 0.2 - i * 0.02, 0.012, 1.5)),
      aufwind: t => { zisch(t, 'bandpass', 350, 1300, 0.9, 0.2, 0.25, 0.9); ton(t + 0.05, 330, 560, 0.6, 0.035, 'sine', 0.2); },
      huschen: t => [0, 0.09, 0.18].forEach((v, i) => glocke(t + v, hz(84 + i * 3), 0.28, 0.06)),
      falter: t => [72, 76, 79, 84, 88].forEach((n, i) => glocke(t + i * 0.08, hz(n), 0.7, 0.1)),
      verloren: t => { ton(t + 0.12, 392, 330, 0.22, 0.12, 'triangle', 0.02); ton(t + 0.34, 294, 247, 0.34, 0.12, 'triangle', 0.02); },
      platsch: t => { zisch(t, 'lowpass', 2600, 350, 0.42, 0.34, 0.008); zisch(t + 0.07, 'bandpass', 1800, 900, 0.3, 0.16, 0.02, 0.8); ton(t, 220, 70, 0.18, 0.16, 'sine', 0.008); },
      paddel: t => zisch(t, 'bandpass', 700, 350, 0.11, 0.11, 0.025, 1.4),
      strudel: t => { ton(t, 330, 180, 0.28, 0.13, 'triangle', 0.04); ton(t + 0.28, 330, 180, 0.28, 0.13, 'triangle', 0.04); zisch(t, 'bandpass', 500, 900, 0.55, 0.12, 0.2, 2); },
      weggespuelt: t => { zisch(t, 'lowpass', 1500, 200, 0.6, 0.24, 0.05); ton(t, 440, 190, 0.5, 0.12, 'sine', 0.04); },
      schuetteln: t => [0, 0.07, 0.14, 0.21, 0.28].forEach((v, i) => zisch(t + v, 'highpass', 2200 + i % 2 * 700, 2600, 0.05, 0.14 - i * 0.015, 0.008)),
      patsch: t => { zisch(t, 'lowpass', 1400, 500, 0.08, 0.13, 0.006); ton(t, 900, 500, 0.05, 0.03, 'sine', 0.008); },
      klatsch: t => { zisch(t, 'lowpass', 2200, 400, 0.22, 0.27, 0.006); ton(t, 150, 70, 0.1, 0.1, 'sine', 0.008); },
      knarren: t => { ton(t, 190, 150, 0.14, 0.07, 'sawtooth', 0.04); ton(t + 0.13, 140, 175, 0.16, 0.06, 'sawtooth', 0.05); },
      blubb: t => [0, 0.12, 0.26].forEach((v, i) => ton(t + v, 180 + i * 50, 420 + i * 60, 0.09, 0.1, 'sine', 0.02)),
      vogel: t => { const g = 2400 + Math.random() * 700; [0, 0.11, 0.2].forEach((v, i) => ton(t + v, g - i * 90, g + 500 + i * 120, 0.07, 0.028, 'sine', 0.012)); },
      stern: t => [79, 84, 88].forEach((n, i) => glocke(t + i * 0.09, hz(n), 0.5, 0.08)),
      knopf: t => ton(t, 660, 880, 0.07, 0.09, 'sine', 0.008),
      karte: t => { zisch(t, 'highpass', 2500, 4000, 0.18, 0.05, 0.07); zisch(t + 0.1, 'bandpass', 1800, 900, 0.14, 0.045, 0.05); }
    };

    // ---------- Musik ----------
    const stimmen = {
      melodie: (t, x, z) => { ton(t, hz(x.midi), hz(x.midi), x.dauer, 0.07, 'sine', 0.006, z); ton(t, hz(x.midi) * 3, hz(x.midi) * 3, x.dauer * 0.3, 0.008, 'sine', 0.004, z); },
      bass: (t, x, z) => ton(t, hz(x.midi), hz(x.midi), x.dauer, 0.06, 'sine', 0.03, z),
      akkord: (t, x, z) => ton(t, hz(x.midi), hz(x.midi), x.dauer, 0.024, 'triangle', 0.006, z),
      flaeche: (t, x, z) => ton(t, hz(x.midi), hz(x.midi), x.dauer, 0.008, 'sine', x.dauer * 0.35, z)
    };
    let stueck = null;        // { id, daten, gain, nr, naechster }
    let fuelle = 0, an = true, leise = true;
    const gelesen = {};
    const plan = [];          // nur für die Prüfung: Beginn jedes geplanten Takts
    function rampe(g, ziel, dauer) {
      const t = audio.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(ziel, t + dauer);
    }
    function musik(id, istLeise) {
      leise = !!istLeise;
      if (!stueck || stueck.id !== id) {
        if (stueck) { rampe(stueck.gain.gain, 0, 1.6); const alt = stueck.gain; if (!offline) setTimeout(() => alt.disconnect(), 4000); }
        stueck = null;
        if (M.MUSIK[id]) {
          const gain = audio.createGain();
          gain.gain.value = 0;
          gain.connect(musikBus);
          gelesen[id] = gelesen[id] || M.lesen(M.MUSIK[id]);
          stueck = { id: id, daten: gelesen[id], gain: gain, nr: 0, naechster: audio.currentTime + 0.1 };
          rampe(gain.gain, 1, 1.6);
        }
      }
      rampe(musikBus.gain, an ? (leise ? MUSIK_LEISE : MUSIK_LAUT) : 0, 0.6);
    }
    function musikAn(wert) {
      an = !!wert;
      rampe(musikBus.gain, an ? (leise ? MUSIK_LEISE : MUSIK_LAUT) : 0, 0.3);
    }
    // plant alle Takte, die bis "bis" beginnen; die Zeiten folgen nur der Audio-Uhr
    function planen(bis) {
      if (!stueck || !an) return;
      const s = stueck.daten, jetzt = audio.currentTime;
      // Nach einer Unterbrechung nichts nachholen: beim nächsten Takt weitermachen
      while (stueck.naechster < jetzt - 0.05) { stueck.naechster += s.taktDauer; stueck.nr++; }
      while (stueck.naechster < bis) {
        for (const x of M.taktToene(s, stueck.nr, fuelle)) stimmen[x.art](stueck.naechster + x.t, x, stueck.gain);
        if (offline) plan.push({ id: stueck.id, nr: stueck.nr, t: stueck.naechster });
        stueck.naechster += s.taktDauer; stueck.nr++;
      }
    }

    return {
      spiele: (name, wann, o) => klaenge[name](wann === undefined ? audio.currentTime : wann, o || {}),
      namen: Object.keys(klaenge), musik: musik, musikAn: musikAn, planen: planen, plan: plan,
      fuelle: n => { fuelle = Math.max(0, Math.min(2, n)); }
    };
  }

  // ---------- Das Tonwerk des Spiels ----------
  let audio = null, w = null, geweckt = 0;
  const wunsch = { id: null, leise: true, an: true, fuelle: 0 };
  const protokoll = [];                             // die letzten Klänge (für die Prüfung)
  let pfoteNr = null, gefallen = {};

  function versuche(tun) { try { return tun(); } catch (e) { return undefined; } }

  let angehalten = false;                           // Pause im Spiel: kein Tipp weckt den Ton
  function pause(an) {
    if (an === angehalten) return;
    angehalten = an;
    if (an) versuche(() => { if (audio) { const p = audio.suspend(); if (p && p.catch) p.catch(() => {}); } });
    else if (audio) wecken();
  }
  function wecken() {
    versuche(() => {
      if (document.hidden || angehalten) return;
      if (!audio) {
        const Art = window.AudioContext || window.webkitAudioContext;
        if (!Art) return;
        audio = new Art();
        w = werk(audio);
        w.fuelle(wunsch.fuelle); w.musikAn(wunsch.an); w.musik(wunsch.id, wunsch.leise);
        setInterval(() => versuche(() => { if (audio.state === 'running') w.planen(audio.currentTime + VORAUS); }), 100);
      }
      if (audio.state !== 'running') { geweckt = Date.now(); const p = audio.resume(); if (p && p.catch) p.catch(() => {}); }
    });
  }
  function klang(name, o) {
    protokoll.push(name); if (protokoll.length > 400) protokoll.shift();
    versuche(() => {
      // Solange der Ton steht, nichts aufstauen (außer er wird gerade geweckt)
      if (w && !document.hidden && (audio.state === 'running' || Date.now() - geweckt < 400)) w.spiele(name, undefined, o);
    });
  }

  if (typeof document !== 'undefined') {
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(n => window.addEventListener(n, wecken, true));
    // Im Hintergrund ist es still; beim nächsten Tippen geht es weiter
    const still = () => versuche(() => { if (audio) { const p = audio.suspend(); if (p && p.catch) p.catch(() => {}); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) still(); });
    window.addEventListener('pagehide', still);
  }

  wurzel.KatzeTon = {
    EREIGNIS: EREIGNIS, werk: werk, protokoll: protokoll, wecken: wecken, pause: pause, klang: klang,
    ereignis: (was, o) => { if (EREIGNIS[was]) klang(EREIGNIS[was], o); },
    // Pfoten im Takt der Laufbilder
    pfoten: (lauf, laenge, laeuft) => {
      const nr = Math.floor(lauf / laenge);
      if (laeuft && pfoteNr !== null && nr !== pfoteNr) klang('pfote', { nr: nr });
      pfoteNr = nr;
    },
    // Poltern, sobald ein wackelnder Ziegel fällt
    ziegel: (z, wackelZeit) => {
      for (const i in gefallen) if (z.bruch[i] !== gefallen[i]) delete gefallen[i];
      for (const i in z.bruch) if (gefallen[i] === undefined && z.zeit - z.bruch[i] >= wackelZeit) { gefallen[i] = z.bruch[i]; klang('poltern'); }
    },
    musik: (id, leise) => { wunsch.id = id; wunsch.leise = leise; versuche(() => w && w.musik(id, leise)); },
    musikAn: an => { wunsch.an = an; versuche(() => w && w.musikAn(an)); },
    fuelle: n => { wunsch.fuelle = n; versuche(() => w && w.fuelle(n)); },
    wunsch: wunsch, zustand: () => audio ? audio.state : 'aus'
  };
})(window);
