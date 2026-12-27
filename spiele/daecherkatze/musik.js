// Musik der Dächerkatze als Daten. Neue Welt = neuer Eintrag mit dem Namen ihrer Strecke (siehe strecke.js).
// Schreibweise: Ton:Länge, H ist der Ton unter C, B ein Halbton tiefer. Ein Strich trennt die Takte.
// proTakt: Länge eines Takts in Längen-Einheiten; einheit: Dauer einer Einheit in Sekunden.
// akkorde: ein Akkord je Takt (B = B-Dur). Ein Durchgang mit Melodie, dann einer nur mit Begleitung.
(function (ziel) {
  'use strict';
  const MUSIK = {
    // 4/4, 84 Viertel je Minute, Länge in Vierteln
    strecke1: {
      proTakt: 4, einheit: 60 / 84,
      akkorde: 'Am F C G Am F Dm E',
      melodie: 'A4:1.5 C5:0.5 E5:2 | F5:1 E5:1 C5:2 | G4:1.5 C5:0.5 E5:1 D5:1 | D5:4 |' +
        'A4:1.5 C5:0.5 E5:1 G5:1 | F5:1.5 E5:0.5 C5:2 | D5:1 F5:1 E5:1 D5:1 | H4:1 G#4:1 E4:2'
    },
    // 6/8, 66 punktierte Viertel je Minute, Länge in Achteln
    strecke2: {
      proTakt: 6, einheit: 60 / 66 / 3,
      akkorde: 'Dm C Dm Am B F C Dm',
      melodie: 'D5:2 F5:1 A5:3 | G5:2 E5:1 C5:3 | D5:2 F5:1 A5:2 G5:1 | E5:6 |' +
        'F5:2 D5:1 B4:3 | A4:2 C5:1 F5:3 | E5:2 G5:1 E5:2 C5:1 | D5:6'
    },
    // 3/4, 132 Viertel je Minute, wie eine alte Spieluhr, Länge in Vierteln (H als Akkord = H-Dur)
    strecke3: {
      proTakt: 3, einheit: 60 / 132,
      akkorde: 'Em Am D G C Am H Em G D Em H C G H Em',
      melodie: 'E5:2 H4:1 | C5:2 E5:1 | D5:1.5 C5:0.5 A4:1 | H4:3 | C5:1 E5:1 G5:1 |' +
        'A5:2 E5:1 | F#5:1.5 E5:0.5 D#5:1 | E5:3 | G5:2 D5:1 | F#5:2 A5:1 |' +
        'G5:1 F#5:1 E5:1 | D#5:3 | E5:2 G5:1 | D5:1 H4:1 D5:1 | H4:1 D#5:1 F#5:1 |' +
        'E5:3'
    },
    // Am Fluss: 4/4, 96 Viertel je Minute, hell und ruhig, Länge in Vierteln (H als Akkord = H-Dur)
    strecke4: {
      proTakt: 4, einheit: 60 / 96,
      akkorde: 'G D Em C G D C G Em H C G Am D C G',
      melodie: 'D5:1 H4:1 G4:1 H4:1 | A4:2 D5:2 | E5:1.5 D5:0.5 H4:2 | C5:1 E5:1 G5:2 |' +
        'G5:1 F#5:1 D5:2 | A4:1 D5:1 F#5:2 | E5:1.5 D5:0.5 C5:1 E5:1 | D5:4 |' +
        'G5:1.5 F#5:0.5 E5:2 | D#5:1 F#5:1 H4:2 | E5:1 G5:1 E5:1 C5:1 | D5:2 H4:2 |' +
        'C5:1 E5:1 A5:2 | F#5:1.5 E5:0.5 D5:2 | E5:1 D5:1 C5:1 E5:1 | G5:4'
    }
  };
  // Halbtöne über C; H = 11, B = 10
  const STUFE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, B: 10, H: 11 };
  const midi = name => {
    const m = /^([A-H]#?)(\d)$/.exec(name);
    if (!m || STUFE[m[1]] === undefined) throw new Error('unbekannter Ton ' + name);
    return 12 * (+m[2] + 1) + STUFE[m[1]];
  };
  const frequenz = nr => 440 * Math.pow(2, (nr - 69) / 12);

  function lesen(d) {
    const takte = d.melodie.split('|').map(t => t.trim().split(/\s+/).map(n => {
      const teil = n.split(':');
      return { midi: midi(teil[0]), laenge: +teil[1] };
    }));
    const akkorde = d.akkorde.split(/\s+/).map(a => {
      const moll = a.length > 1 && a.slice(-1) === 'm';
      const grund = STUFE[moll ? a.slice(0, -1) : a];
      if (grund === undefined) throw new Error('unbekannter Akkord ' + a);
      return { grund: grund, toene: [0, moll ? 3 : 4, 7] };
    });
    return { takte: takte, akkorde: akkorde, proTakt: d.proTakt, einheit: d.einheit, taktDauer: d.proTakt * d.einheit };
  }

  // Alle Töne eines Takts. nr zählt fortlaufend; jeder zweite Durchgang ist ohne Melodie.
  // fuelle 0..2: je mehr Laternen brennen, desto voller die Begleitung.
  function taktToene(s, nr, fuelle) {
    const n = s.akkorde.length, i = nr % n, mitMelodie = nr % (2 * n) < n, a = s.akkorde[i], toene = [];
    if (mitMelodie) {
      let t = 0;
      for (const x of s.takte[i]) {
        toene.push({ art: 'melodie', t: t * s.einheit, midi: x.midi, dauer: Math.max(0.5, x.laenge * s.einheit * 1.5) });
        t += x.laenge;
      }
    }
    const bass = 36 + a.grund + (a.grund < 4 ? 12 : 0), mitte = 48 + a.grund;
    const dreier = s.proTakt === 6, walzer = s.proTakt === 3;
    toene.push({ art: 'bass', t: 0, midi: bass, dauer: s.taktDauer * 0.8 });
    if (!walzer) toene.push({ art: 'bass', t: s.taktDauer / 2, midi: bass + 7, dauer: s.taktDauer * 0.7 });
    // gebrochener Akkord: 4/4 in Achteln (8 je Takt), 6/8 in Achteln (6 je Takt)
    const muster = dreier || walzer ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 3, 2, 1, 2, 1];
    const hoehen = [a.toene[0], a.toene[1], a.toene[2], 12];
    muster.forEach((p, k) => {
      if (fuelle < 1 && k % 2) return;
      toene.push({ art: 'akkord', t: k * s.taktDauer / muster.length, midi: mitte + hoehen[p], dauer: 0.9 });
    });
    if (fuelle >= 2) for (const h of a.toene) toene.push({ art: 'flaeche', t: 0, midi: mitte + 12 + h, dauer: s.taktDauer });
    return toene;
  }

  const api = { MUSIK: MUSIK, midi: midi, frequenz: frequenz, lesen: lesen, taktToene: taktToene };
  if (typeof module !== 'undefined') module.exports = api; else ziel.KatzeMusik = api;
})(typeof window !== 'undefined' ? window : globalThis);
