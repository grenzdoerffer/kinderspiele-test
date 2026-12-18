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
const LIEDER = [
  {
    id: 'ode',
    name: 'Ode an die Freude',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      4: { G3: 0, C4: 0, D4: 1, E4: 2, F4: 3, G4: 3 }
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
    tempo: 120,
    einzaehlen: 4,
    // C und D teilen sich eine Spur, damit E, F und G je eine eigene haben.
    zuordnung: {
      4: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3 }
    },
    // Schnelle Wiederholungen (Achtel direkt hintereinander) wechseln die Spur per "@",
    // sonst müsste ein Finger 4-mal pro Sekunde dieselbe Taste tippen.
    melodie: [
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4',
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1@1 E4:1 E4:1 E4:0.5 E4:0.5@2 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2',
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4',
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1@1 E4:1 E4:1 E4:0.5 E4:0.5@2 G4:1 G4:1 F4:1 D4:1 C4:4'
    ].join(' ')
  }
];
