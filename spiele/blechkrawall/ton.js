// Alle Töne werden hier erzeugt. Start erst nach der ersten Berührung. "h" ist die Tonlage des Roboters
// (Bo hell, Kralle tief).
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  let audio = null, rauschen = null;

  function wecken() {
    try {
      if (!audio) {
        audio = new (wurzel.AudioContext || wurzel.webkitAudioContext)();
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

  function ton(von, bis, dauer, laut, form, wann) {
    const t = audio.currentTime + (wann || 0), o = audio.createOscillator();
    o.type = form || 'sine';
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    o.connect(huelle(t, dauer, laut));
    o.start(t); o.stop(t + dauer + 0.02);
  }

  function zisch(von, bis, dauer, laut, art) {
    const t = audio.currentTime, q = audio.createBufferSource(), f = audio.createBiquadFilter();
    q.buffer = rauschen; f.type = art || 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(von, t);
    f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    q.connect(f); f.connect(huelle(t, dauer, laut));
    q.start(t, Math.random() * 0.5); q.stop(t + dauer + 0.02);
  }

  function spiele(typ, h) {
    if (!audio || audio.state !== 'running') return;
    switch (typ) {
      case 'schlag': zisch(500 * h, 1500 * h, 0.1, 0.16); break;
      case 'tritt': zisch(350 * h, 900 * h, 0.16, 0.2); break;
      case 'treffer':                       // blechernes Krachen
        zisch(2400 * h, 500 * h, 0.13, 0.5);
        ton(190 * h, 70 * h, 0.16, 0.5, 'triangle');
        ton(760 * h, 700 * h, 0.2, 0.14, 'square');
        break;
      case 'anlauf':                        // Straßenbahnklingel
        [0, 0.13].forEach(w => { ton(1568, 1500, 0.22, 0.2, 'triangle', w); ton(2350, 2300, 0.16, 0.08, 'sine', w); });
        break;
      case 'konter':                        // abgewehrt: heller Metallklang und Schwung nach oben
        ton(1319, 1290, 0.4, 0.22, 'triangle'); ton(1976, 1940, 0.3, 0.12, 'sine', 0.03); zisch(500, 2600, 0.28, 0.28);
        break;
      case 'gedeckt':                       // dumpf
        ton(110 * h, 60 * h, 0.14, 0.45);
        zisch(300 * h, 150 * h, 0.08, 0.3, 'lowpass');
        break;
      // Spezialangriffe: jeder kündigt sich mit seinem eigenen, ansteigenden Klang an
      case 'spezial-bo': [392, 494, 587, 784].forEach((f, i) => ton(f, f * 1.06, 0.16, 0.14, 'sine', i * 0.13)); zisch(300, 1400, 0.55, 0.12); break;
      case 'spezial-kralle': [0, 0.2, 0.4].forEach((w, i) => ton(150 + i * 55, 170 + i * 55, 0.14, 0.2, 'square', w)); ton(70, 160, 0.6, 0.16, 'sawtooth'); break;
      case 'spezial-bimmel': [0, 0.2, 0.4].forEach(w => { ton(1175, 1150, 0.18, 0.16, 'triangle', w); ton(1760, 1730, 0.14, 0.07, 'sine', w); }); break;
      case 'spezial-kuppel': ton(90, 260, 0.7, 0.3, 'sine'); [0.1, 0.3, 0.5].forEach((w, i) => ton(300 + i * 90, 620 + i * 90, 0.1, 0.1, 'sine', w)); break;
      case 'spezial-lux': ton(523, 1047, 0.7, 0.14, 'sine'); ton(659, 1319, 0.7, 0.09, 'sine'); break;
      case 'spezial-nebelhorn': ton(98, 101, 0.95, 0.3, 'sawtooth'); ton(147, 150, 0.95, 0.14, 'sawtooth'); break;
      case 'spezialLos-bo': zisch(600, 1900, 0.5, 0.35); break;
      case 'spezialLos-kralle': zisch(400, 1800, 0.25, 0.25); ton(220, 180, 0.25, 0.18, 'square'); break;
      case 'spezialLos-bimmel': zisch(250, 900, 0.7, 0.35, 'lowpass'); ton(1568, 1500, 0.2, 0.14, 'triangle'); break;
      case 'spezialLos-kuppel': ton(140, 38, 0.6, 0.55); zisch(900, 120, 0.45, 0.35, 'lowpass'); break;
      case 'spezialLos-lux': ton(1319, 1568, 0.5, 0.12, 'sine'); ton(1976, 2093, 0.5, 0.06, 'sine', 0.05); break;
      case 'spezialLos-nebelhorn': ton(73, 70, 1.1, 0.5, 'sawtooth'); ton(110, 107, 1.1, 0.22, 'sawtooth'); zisch(700, 200, 0.8, 0.2, 'lowpass'); break;
      case 'spezialBereit': [659, 880, 1319].forEach((f, i) => ton(f, f, 0.18, 0.14, 'triangle', i * 0.09)); break;
      case 'spezialDaneben': zisch(900, 250, 0.2, 0.1); break;
      // Gefahren: jede hat ihre eigene Vorwarnung
      case 'warnung-welle': [0, 0.45, 0.9].forEach(w => ton(440, 415, 0.3, 0.2, 'square', w)); break;             // Schleusenhupe
      case 'warnung-magnet': ton(55, 130, 1.8, 0.34, 'sawtooth'); ton(110, 262, 1.8, 0.12, 'square'); break;       // Brummen, das steigt
      case 'warnung-sturm': zisch(180, 900, 2.3, 0.5, 'lowpass'); ton(98, 92, 1.1, 0.26, 'sawtooth'); break;       // Tosen und Nebelhorn
      case 'gefahr-welle': zisch(500, 1100, 1.6, 0.4); zisch(200, 400, 2, 0.4, 'lowpass'); break;
      case 'gefahr-magnet': ton(1200, 300, 0.12, 0.2, 'square'); ton(120, 116, 1.7, 0.3, 'sawtooth'); break;
      case 'gefahr-sturm': ton(80, 34, 0.5, 0.6); zisch(1400, 250, 1.1, 0.6); break;
      case 'nass': zisch(2200, 400, 0.4, 0.4); break;
      case 'gepackt': ton(900 * h, 1500 * h, 0.08, 0.25, 'square'); ton(210 * h, 190 * h, 0.35, 0.35, 'triangle'); break;
      case 'faellt': ton(500 * h, 140 * h, 0.3, 0.16, 'triangle'); break;
      case 'daneben': zisch(900 * h, 250 * h, 0.14, 0.09); break;
      case 'schritt':
        if (h < 1) { ton(90, 40, 0.14, 0.42); zisch(380, 120, 0.09, 0.22, 'lowpass'); }   // Stampfen
        else { ton(130 * h, 80 * h, 0.05, 0.08, 'triangle'); zisch(900 * h, 400 * h, 0.03, 0.05); }
        break;
      case 'sprung': ton(180 * h, 420 * h, 0.14, 0.1, 'triangle'); break;
      case 'landung': ton(120 * h, 50 * h, 0.14, 0.3); zisch(500 * h, 150 * h, 0.1, 0.18, 'lowpass'); break;
      case 'leer':                          // Hinsetzen: absinkender Ton und Plumps
        ton(520 * h, 90 * h, 0.8, 0.18, 'sawtooth');
        ton(100 * h, 45 * h, 0.25, 0.4, 'sine', 0.45);
        break;
      case 'weiter': ton(300 * h, 600 * h, 0.2, 0.14, 'triangle'); ton(600 * h, 900 * h, 0.2, 0.14, 'triangle', 0.16); break;
      case 'zaehl': ton(520, 520, 0.14, 0.18, 'triangle'); break;
      case 'los': ton(780, 780, 0.3, 0.22, 'triangle'); ton(1040, 1040, 0.3, 0.12, 'triangle'); break;
      case 'richtig': ton(660, 660, 0.12, 0.18, 'triangle'); ton(990, 990, 0.2, 0.18, 'triangle', 0.1); break;
      case 'jubel': [523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.22, 0.16, 'triangle', i * 0.12)); break;
    }
  }

  // ---- Geräusche zu den Bildern der Geschichte: leise, und beim Weiterblättern weich ausgeblendet ----
  let szeneAus = null, szeneName = '';
  function szene(name) {
    szeneName = name || '';
    if (!audio) return;
    const jetzt = audio.currentTime;
    if (szeneAus) {
      const alt = szeneAus;
      alt.gain.setTargetAtTime(0.0001, jetzt, 0.12);
      setTimeout(() => alt.disconnect(), 900);
      szeneAus = null;
    }
    if (!name) return;
    const aus = szeneAus = audio.createGain();
    aus.connect(audio.destination);
    // weich an- und abschwellen
    const huell = (t, dauer, laut, an) => {
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(laut, t + an);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      g.connect(aus);
      return g;
    };
    const klang = (wann, von, bis, dauer, laut, form, an) => {
      const t = jetzt + wann, o = audio.createOscillator();
      o.type = form || 'sine';
      o.frequency.setValueAtTime(von, t);
      o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      o.connect(huell(t, dauer, laut, an || 0.02));
      o.start(t); o.stop(t + dauer + 0.05);
    };
    const luft = (wann, dauer, von, bis, laut, art, an) => {
      const t = jetzt + wann, q = audio.createBufferSource(), f = audio.createBiquadFilter();
      q.buffer = rauschen; q.loop = true; f.type = art; f.Q.value = 0.7;
      f.frequency.setValueAtTime(von, t);
      f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      q.connect(f); f.connect(huell(t, dauer, laut, an));
      q.start(t, Math.random() * 0.5); q.stop(t + dauer + 0.05);
    };
    const regen = () => {
      luft(0, 5, 3200, 2600, 0.05, 'highpass', 1);
      for (let i = 0; i < 14; i++) klang(0.3 + i * 0.3 + (i * 0.37 % 0.2), 1400 + i * 211 % 900, 700, 0.06, 0.03);
    };
    const wellen = laut => [0, 2.1, 4.2].forEach(w => luft(w, 2.4, 260, 900, laut, 'lowpass', 1.1));
    const ratsche = wann => { for (let i = 0; i < 7; i++) { klang(wann + i * 0.09, 1900, 900, 0.035, 0.05, 'square', 0.004); luft(wann + i * 0.09, 0.04, 2600, 2600, 0.08, 'bandpass', 0.004); } };
    switch (name) {
      case 'fund': regen(); klang(1.2, 1319, 1319, 0.9, 0.05); klang(2.6, 1319, 1319, 0.9, 0.04); break;
      case 'werkstatt': ratsche(0.2); ratsche(1.4); ratsche(2.9); klang(4, 880, 1320, 0.5, 0.05); break;
      case 'bimmel': regen(); [0.3, 0.55, 2.4, 2.65].forEach(w => { klang(w, 1568, 1500, 0.4, 0.07, 'triangle'); klang(w, 2350, 2300, 0.3, 0.025); }); break;
      case 'kuppel': [0.3, 1.5, 2.9].forEach((w, i) => { klang(w, 190 - i * 25, 150 - i * 20, 0.7, 0.12, 'triangle', 0.008); klang(w, 523 - i * 60, 510 - i * 60, 0.5, 0.035, 'sine', 0.008); }); break;
      case 'lux': wellen(0.17); luft(0, 6, 500, 800, 0.05, 'bandpass', 2); break;
      case 'kralle': regen(); ratsche(1.5); break;
      case 'nebelhorn': [0.3, 2.9].forEach(w => { klang(w, 98, 100, 2, 0.11, 'sawtooth', 0.5); klang(w, 147, 149, 2, 0.05, 'sawtooth', 0.5); }); break;
      case 'bo': regen(); [0.5, 0.95, 1.4].forEach(w => klang(w, 260, 620, 0.22, 0.08, 'triangle')); break;
      case 'morgen': wellen(0.08); [0.5, 0.85, 2.6, 4.1, 4.45].forEach((w, i) => { klang(w, 1150 + i % 2 * 160, 1750, 0.12, 0.045, 'triangle'); klang(w + 0.12, 1750, 950, 0.25, 0.045, 'triangle'); }); break;
    }
  }

  BK.Ton = { szene: szene, szeneName: () => szeneName, wecken: wecken, spiele: spiele, zustand: () => audio ? audio.state : 'aus' };
})(typeof window !== 'undefined' ? window : globalThis);
