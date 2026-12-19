// Daten für das Rhythmusspiel: Stufen und Lieder. Neue Stufen oder Lieder
// werden hier ergänzt, ohne dass das Spiel (spiel.js) umgebaut werden muss.

// Eine Stufe legt fest, wie viele Spuren es gibt, wie schnell gespielt wird
// und wie großzügig die Trefferfenster (in Sekunden) sind.
const STUFEN = {
  normal: {
    name: 'Normal',
    spuren: 4,
    tempoFaktor: 1,   // 1 = Tempo des Lieds, kleiner = langsamer
    fallzeit: 2.0,    // so lange fällt eine Note von oben bis zur Linie
    fenster: { super: 0.10, gut: 0.20, daneben: 0.30 }
  }
};

// Ein Lied: Tempo in Schlägen pro Minute, Einzählen in Schlägen, dazu die Melodie.
// Melodie = "Ton:Länge" in Schlägen, getrennt durch Leerzeichen.
// Zuordnung = welche Tonhöhe auf welche Spur fällt, getrennt nach Spurenzahl.
// Optional: "Ton:Länge@Spur" legt für eine einzelne Note die Spur fest (0 = ganz links),
// unabhängig von der Tonhöhe. Praktisch, damit schnelle Wiederholungen nicht alle
// auf derselben Taste landen. Ohne "@" gilt die Zuordnung nach Tonhöhe.
// Jede Note ist hier eine Tipp-Note (Typ "tipp"); Halte-Noten kommen später dazu.
//
// Begleitung (Klavier links, Bass, Schlagzeug) entsteht aus dem Feld "begleitung":
//   stil    = 'feierlich' (ruhig, Besen und Bassdrum), 'flott' (Bass 1/3, Akkord 2/4,
//             Snare, Schellenkranz) oder 'wiegend' (Wiegenlied im 3/4-Takt: weicher Bass auf 1,
//             leiser Akkord auf 2 und 3, kein Schlagzeug; verlangt takt: 3). Weitere Stile
//             stehen in begleitung.js
//   akkorde = "Name:Schläge", getrennt durch Leerzeichen, wie bei der Melodie. Namen:
//             C D E F G A H B (B = B-Dur wie im Deutschen), dazu # oder b, m für Moll, 7.
//             Beispiel: "C:4 Am:2 G7:2". Die Summe der Schläge sollte zur Melodie passen.
//   takt    = Schläge pro Takt (Standard 4)
//
// Notennamen in Melodie und Zuordnung sind deutsch: C D E F G A H, dazu die Oktave (C4 = mittleres C).
// H ist das Dur-H (der Ton unter dem C). B ist ein Halbton tiefer als H, also meist ein Fehler:
// wer H meint, schreibt H (nicht B). B steht nur dort, wo wirklich das tiefere B gemeint ist.
//
// Hintergrund (optional): hintergrund = 'sterne' (Kreis aus zwölf goldenen Sternen auf Blau)
// oder 'winter' (verschneite Landschaft in der Dämmerung). Gezeichnet wird er in
// hintergruende.js; neue Hintergründe werden dort ergänzt. Ohne Angabe gilt 'sterne'.
const LIEDER = [
  {
    id: 'ode',
    name: 'Ode an die Freude',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      4: { G3: 0, C4: 0, D4: 1, E4: 2, F4: 3, G4: 3 }
    },
    begleitung: {
      stil: 'feierlich',
      akkorde: [
        'C:4 C:3 G:1 C:4 C:2 G:2',
        'C:4 C:3 G:1 C:4 G:2 C:2',
        'G:2 C:2 G7:2 C:2 G7:4 C:1 G:3',
        'C:4 C:3 G:1 C:4 G:2 C:2'
      ].join(' ')
    },
    melodie: [
      // Teil 1
      'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:0.5 D4:2',
      // Teil 2
      'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2',
      // Teil 3
      'D4:1 D4:1 E4:1 C4:1 D4:1 E4:0.5 F4:0.5 E4:1 C4:1 D4:1 E4:0.5 F4:0.5 E4:1 D4:1 C4:1 D4:1 G3:2',
      // Teil 4 (wie Teil 2)
      'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2'
    ].join(' ')
  },
  {
    id: 'jingle-bells',
    name: 'Jingle Bells',
    hintergrund: 'winter',
    tempo: 120,
    einzaehlen: 4,
    // C und D teilen sich eine Spur, damit E, F und G je eine eigene haben.
    zuordnung: {
      4: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3 }
    },
    begleitung: {
      stil: 'flott',
      akkorde: [
        'C:4 C:4 C:3 G7:1 C:4',
        'F:4 C:4 C:1 G7:3 G7:4',
        'C:4 C:4 C:3 G7:1 C:4',
        'F:4 C:4 G7:4 C:4'
      ].join(' ')
    },
    // Schnelle Wiederholungen (Achtel direkt hintereinander) wechseln die Spur per "@",
    // sonst müsste ein Finger 4-mal pro Sekunde dieselbe Taste tippen.
    melodie: [
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4',
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1@1 E4:1 E4:1 E4:0.5 E4:0.5@2 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2',
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4',
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1@1 E4:1 E4:1 E4:0.5 E4:0.5@2 G4:1 G4:1 F4:1 D4:1 C4:4'
    ].join(' ')
  },
  {
    id: 'weihnachtsmann',
    name: 'Morgen kommt der Weihnachtsmann',
    hintergrund: 'winter',
    tempo: 110,
    einzaehlen: 4,
    zuordnung: {
      4: { C4: 0, D4: 1, E4: 1, F4: 2, G4: 3, A4: 3 }
    },
    begleitung: {
      stil: 'flott',
      akkorde: 'C:4 F:2 C:2 F:2 C:2 G:2 C:2 C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2 C:4 F:2 C:2 F:2 C:2 G:2 C:2'
    },
    melodie: 'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:2 C4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:2 C4:2'
  },
  {
    id: 'stille-nacht',
    name: 'Stille Nacht',
    hintergrund: 'winter',
    tempo: 90,
    einzaehlen: 3,
    zuordnung: {
      4: { C4: 0, D4: 0, E4: 0, F4: 1, G4: 1, A4: 2, H4: 2, C5: 3, D5: 3, E5: 3, F5: 3 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      akkorde: 'C:12 G:6 C:6 F:6 C:6 F:6 C:6 G:6 C:6 C:3 G:3 C:6'
    },
    // H4 ist hier Absicht (deutsche Notennamen): B4 wäre ein Halbton tiefer und klänge falsch.
    melodie: 'G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 H4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 H4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 H4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:0.5 H4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:0.5 D4:1 C4:6'
  }
];
