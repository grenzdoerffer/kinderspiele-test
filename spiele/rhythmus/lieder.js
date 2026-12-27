// Daten für das Rhythmusspiel: Stufen und Lieder. Neue Stufen oder Lieder
// werden hier ergänzt, ohne dass das Spiel (spiel.js) umgebaut werden muss.

// Eine Stufe legt fest, wie viele Spuren es gibt, wie schnell gespielt wird
// und wie großzügig die Trefferfenster (in Sekunden) sind.
// Der Schlüssel (z. B. 'leicht') ist der interne Name: Rekorde hängen daran, er bleibt für immer.
// tasten = Testtasten am PC (nur zum Testen), von links nach rechts. Die Leertaste ist Pause (js/pause.js).
// Eine neue Stufe = neuer Eintrag hier + je Lied eine Zuordnung
// für diese Spurenzahl; das Spiel baut Tasten und Spuren aus der Stufe.
const STUFEN = {
  leicht: {
    name: '5 Tasten',
    spuren: 5,
    tasten: ['D', 'F', 'G', 'J', 'K'],
    tempoFaktor: 1,
    fallzeit: 2.0,
    fenster: { super: 0.10, gut: 0.20, daneben: 0.30 }
  },
  // Klavier: echte Tastatur statt Spuren. Der Tastenbereich kommt aus der Melodie des Lieds,
  // eine "zuordnung" braucht es nicht. Die Melodie spielt hier nicht von allein.
  klavier: {
    name: 'Klavier',
    klaviatur: true,
    spuren: 0,
    tasten: [],
    tempoFaktor: 1,
    fallzeit: 2.0,
    fenster: { super: 0.10, gut: 0.20, daneben: 0.30 }
  },
  // Nur die linke Hand (Feld "linke"); die Melodie spielt das Spiel dazu.
  links: {
    name: 'Linke Hand',
    klaviatur: true,
    nurLinke: true,
    spuren: 0,
    tasten: [],
    tempoFaktor: 1,
    fallzeit: 2.0,
    fenster: { super: 0.10, gut: 0.20, daneben: 0.30 }
  },
  // Beide Hände auf einer Tastatur: melodie = rechte Hand (R), linke = linke Hand (L). Gibt es nur bei
  // Liedern mit dem Feld "linke", sonst gilt "Klavier".
  // linkeSpielen = true: das Kind spielt auch die linke Hand. false: sie ist nur zu sehen und spielt von allein.
  beide: {
    name: 'Beide Hände',
    klaviatur: true,
    beideHaende: true,
    linkeSpielen: true,
    spuren: 0,
    tasten: [],
    tempoFaktor: 1,
    fallzeit: 2.0,
    fenster: { super: 0.10, gut: 0.20, daneben: 0.30 }
  }
};

// Tempowahl vor dem Lied, gilt für alle Lieder und auch beim Anhören; die Tonhöhe bleibt gleich.
// Der Schlüssel hängt an den Rekorden und bleibt für immer ('normal' nutzt den Schlüssel ohne Zusatz).
const TEMPI = {
  langsam: { name: 'Langsam', faktor: 0.6 },
  mittel: { name: 'Mittel', faktor: 0.8 },
  normal: { name: 'Normal', faktor: 1 },
  schnell: { name: 'Schnell', faktor: 1.25 }
};

// Ein Lied: Tempo in Schlägen pro Minute, Einzählen in Schlägen, dazu die Melodie.
// Melodie = "Ton:Länge" in Schlägen, getrennt durch Leerzeichen.
// Zuordnung = welche Tonhöhe auf welche Spur fällt, getrennt nach Spurenzahl (derzeit 5).
// Optional: "Ton:Länge@5=2" legt für eine einzelne Note die Spur fest (0 = ganz links),
// je Tastenzahl: hier Spur 2 bei 5 Tasten. Praktisch, damit
// schnelle Wiederholungen nicht alle auf derselben Taste landen. Für eine Tastenzahl ohne
// Angabe (oder ohne "@") gilt die Zuordnung nach Tonhöhe. Ein einfaches "@1" ohne Tastenzahl
// ist nicht erlaubt (es würde für alle Tastenzahlen gelten).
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
//   auftakt = Schläge vor dem ersten vollen Takt, 0 bis takt - 1 (Standard 0). Die Akkorde
//             zählen den Auftakt mit, der Taktanfang der Begleitung rückt entsprechend.
//
// Linke Hand (optional): linke = "Ton:Länge" wie die Melodie, dazu "P:Länge" für Pausen, zusammen genau
// so lang wie die Melodie. Dann spielt statt der Akkorde genau diese Stimme (stil 'linke-hand', ohne
// akkorde, ohne Schlagzeug); jeder Ton klingt wie mit Pedal bis zum Ende des Takts. Mehrere Töne
// zugleich: "G3+H3+D4:2". begleitung.pedal = false: Töne klingen nur so lang wie notiert.
//
// gruppe = Schlüssel aus GRUPPEN: auf welcher Seite die Kachel steht.
//
// Notennamen in Melodie und Zuordnung sind deutsch: C D E F G A H, dazu die Oktave (C4 = mittleres C).
// H ist das Dur-H (der Ton unter dem C). B ist ein Halbton tiefer als H, also meist ein Fehler:
// Ein # erhöht um einen Halbton (D#5 = Dis, G#4 = Gis).
// wer H meint, schreibt H (nicht B). B steht nur dort, wo wirklich das tiefere B gemeint ist.
//
// Hintergrund (optional): hintergrund = 'sterne' (Kreis aus zwölf goldenen Sternen auf Blau)
// oder 'winter' (verschneite Landschaft in der Dämmerung). Gezeichnet wird er in
// hintergruende.js; neue Hintergründe werden dort ergänzt. Ohne Angabe gilt 'sterne'.
// Liedtext (optional): text = Liste, ein Eintrag je Strophe. Ein Block je Note, getrennt durch
// Leerzeichen; die Silbe steht im Spiel auf der fallenden Note. Strophe 1 zeigt Text 1, Strophe 2
// Text 2 usw.; gibt es mehr Strophen als Texte, beginnt es wieder bei Text 1.
//   "Sil-"  Bindestrich am Ende: das Wort geht weiter
//   "_"     die vorige Silbe wird gehalten, auf dieser Note steht nichts
//   "a~b"   zwei Silben auf einer Note, angezeigt mit Leerzeichen ("a b")
//   "|"     neue Zeile; zählt nicht als Note
// Je Strophe müssen genau so viele Blöcke da sein wie Noten (prüft werkzeuge/lied-pruefen.py).
// Gruppen der Liedauswahl. Die mit start: true steht auf dem Startbild, jede andere hinter einem
// eigenen Knopf (bild = Lied, dessen Kachelbild der Knopf zeigt).
const GRUPPEN = {
  klassik: { name: 'Klassiker', start: true },
  volkslieder: { name: 'Volkslieder', bild: 'alle-voegel' },
  weihnachten: { name: 'Weihnachtslieder', bild: 'kling-gloeckchen' }
};
const LIEDER = [
  {
    id: 'ode',
    name: 'Ode an die Freude',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      5: { G3: 0, C4: 0, D4: 1, E4: 2, F4: 3, G4: 4 }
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
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 120,
    einzaehlen: 4,
    // Strophe erweitert den Tonumfang um G3, A3, H3 (tiefer) und A4 (höher).
    zuordnung: {
      5: { G3: 0, A3: 0, H3: 0, C4: 0, D4: 1, E4: 2, F4: 3, G4: 4, A4: 4 }
    },
    begleitung: {
      stil: 'flott',
      akkorde: [
        // Strophe (64 Schläge)
        'C:12 F:8 G:4 G7:4 C:4',
        'C:12 F:8 G:4 G7:4 C:4',
        // Refrain (64 Schläge, wie bisher)
        'C:4 C:4 C:3 G7:1 C:4',
        'F:4 C:4 C:1 G7:3 G7:4',
        'C:4 C:4 C:3 G7:1 C:4',
        'F:4 C:4 G7:4 C:4'
      ].join(' ')
    },
    // Strophe (64 Schläge) + Refrain (64 Schläge) = 128 Schläge
    // Schnelle Wiederholungen derselben Taste bekommen "@5=..." Angaben.
    melodie: [
      // Strophe
      'G3:1 E4:1 D4:1 C4:1 G3:3 G3:0.5 G3:0.5',
      'G3:1 E4:1 D4:1 C4:1 A3:4',
      'A3:1 F4:1 E4:1 D4:1 H3:4',
      'G4:1 G4:1 F4:1 D4:1 E4:4',
      'G3:1 E4:1 D4:1 C4:1 G3:4',
      'G3:1 E4:1 D4:1 C4:1 A3:3.5 A3:0.5',
      'A3:1 F4:1 E4:1 D4:1 G4:1 G4:1 G4:1.5 G4:0.5',
      'A4:1 G4:1 F4:1 D4:1 C4:2 G4:2',
      // Refrain (mit "@"-Angaben wie im bestehenden Eintrag)
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4',
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1@5=4 E4:1 E4:1 E4:0.5 E4:0.5@5=1 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2',
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4',
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1@5=4 E4:1 E4:1 E4:0.5 E4:0.5@5=1 G4:1 G4:1 F4:1 D4:1 C4:4'
    ].join(' ')
  },
  {
    id: 'weihnachtsmann',
    name: 'Morgen kommt der Weihnachtsmann',
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 110,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 4, A4: 4 }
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
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 90,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 0, F4: 1, G4: 1, A4: 2, H4: 3, C5: 3, D5: 4, E5: 4, F5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      akkorde: 'C:12 G:6 C:6 F:6 C:6 F:6 C:6 G:6 C:6 C:3 G:3 C:6'
    },
    text: [
      'Stil- _ le Nacht, | hei- li- ge Nacht! | Al- les schläft, | ein- sam wacht | nur das trau- te, hoch- hei- li- ge Paar. | Hol- der Kna- be im lo- cki- gen Haar, | schlaf in himm- li- scher Ruh, _ | schlaf _ in himm- li- scher Ruh!',
      'Stil- _ le Nacht, | hei- li- ge Nacht! | Hir- ten erst | kund- ge- macht, | durch der En- gel Hal- le- _ lu- ja | tönt es laut _ von fern _ und nah: | Christ, der Ret- ter, ist da, _ | Christ, _ der Ret- ter, ist da!',
      'Stil- _ le Nacht, | hei- li- ge Nacht! | Got- tes Sohn, | o wie lacht | Lieb aus dei- nem gött- li- _ chen Mund, | da uns schlägt _ die ret- ten- de Stund, | Christ, in dei- ner Ge- burt, _ | Christ, _ in dei- ner Ge- burt!'
    ],
    // H4 ist hier Absicht (deutsche Notennamen): B4 wäre ein Halbton tiefer und klänge falsch.
    melodie: 'G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 H4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 H4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 H4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:0.5 H4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:0.5 D4:1 C4:6'
  },
  {
    id: 'alle-jahre-wieder',
    name: 'Alle Jahre wieder',
    gruppe: 'weihnachten',
    hintergrund: 'sterne',
    tempo: 90,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 4, H4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      akkorde: 'C:4 C:2 G:2 C:2 F:2 G:4 C:4 F:2 G:2 C:2 G:2 C:4'
    },
    melodie: 'G4:1.5 A4:0.5 G4:1 F4:1 E4:2 D4:2 C4:1 D4:0.5 E4:0.5 F4:1 E4:1 D4:4 E4:1 G4:1 A4:1 G4:1 C5:2 H4:1 A4:1 G4:1 F4:0.5 E4:0.5 F4:1 G4:1 E4:4'
  },
  {
    id: 'lasst-uns-froh',
    name: 'Lasst uns froh und munter sein',
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 110,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      akkorde: 'C:8 Dm:4 G:4 C:4 C:4 C:4 G:2 C:2 C:4 G:2 C:2'
    },
    melodie: 'G4:1 G4:1 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 E4:1 E4:2 F4:1 F4:1 F4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:1 D4:1 D4:2 C4:1 D4:1 E4:1 F4:1 G4:0.5 A4:0.5 G4:0.5 A4:0.5 G4:2 C5:1 G4:1 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 D4:1 G4:2 C5:1 G4:1 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 D4:1 C4:2'
  },
  {
    id: 'kling-gloeckchen',
    name: 'Kling, Glöckchen, klingelingeling',
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 80,
    einzaehlen: 4,
    zuordnung: {
      5: { F4: 0, G4: 0, A4: 1, B4: 2, H4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      akkorde: 'F:2 F:2 C7:2 F:2 C:1 F:1 F:1 C:1 C7:2 C7:1 F:1 C:1 G:1 C:2 Dm:1 G:1 G:1 C:1 F:2 F:2 C7:2 F:2'
    },
    melodie: 'C5:1 A4:0.5 B4:0.5 C5:0.25 D5:0.25 C5:0.25 D5:0.25 C5:1 B4:1 G4:0.5 C5:0.5 A4:2 G4:0.5 G4:0.5 A4:0.5 F4:0.5 A4:1 G4:1 B4:0.5 B4:0.5 C5:0.5 G4:0.5 B4:1 A4:1 G4:0.5 G4:0.5 A4:0.5 H4:0.5 C5:1 G4:1 A4:0.5 D5:0.5 C5:0.5 H4:0.5 D5:1 C5:1 C5:1 A4:0.5 B4:0.5 C5:0.25 D5:0.25 C5:0.25 D5:0.25 C5:1 B4:1 G4:0.5 C5:0.5 F4:2'
  },
  {
    id: 'morgen-kinder',
    name: "Morgen, Kinder, wird's was geben",
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 110,
    einzaehlen: 4,
    zuordnung: {
      5: { G3: 0, A3: 1, H3: 1, C4: 2, D4: 3, E4: 3, F4: 4, G4: 4, A4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      akkorde: 'C:2 F:1 G7:1 Dm:1 G7:1 C:6 Dm:2 G7:2 C:2 F:1 G7:1 Dm:1 G7:1 C:6 Dm:2 G7:2 F:2 Dm:2 G7:2 C:2 Am:2 Dm:2 G7:2 C:2'
    },
    melodie: 'C4:1 G3:1 A3:1 G3:1 A3:0.5 C4:0.5 H3:0.5 D4:0.5 C4:1 G3:1 E4:1 E4:0.5 F4:0.5 G4:1 E4:1 F4:1 E4:1 D4:2 C4:1 G3:1 A3:1 G3:1 A3:0.5 C4:0.5 H3:0.5 D4:0.5 C4:1 G3:1 E4:1 E4:0.5 F4:0.5 G4:1 E4:1 F4:1 E4:1 D4:2 F4:1 F4:1 A4:1 A4:1 D4:1 D4:1 G4:2 C4:1 C4:1 F4:1 F4:1 E4:0.5 D4:0.5 C4:0.5 H3:0.5 C4:2'
  },
  {
    id: 'o-du-froehliche',
    name: 'O du fröhliche',
    gruppe: 'weihnachten',
    hintergrund: 'sterne',
    tempo: 90,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 0, F4: 1, G4: 2, A4: 3, H4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      akkorde: 'C:2 F:2 C:4 C:2 F:2 C:4 C:2 G:2 D:4 G:2 D:2 G:4 G:4 G7:4 C:4 C:4 C:2 F:2 C:3 G:1 C:8'
    },
    melodie: 'G4:2 A4:2 G4:1.5 F4:0.5 E4:1 F4:1 G4:2 A4:2 G4:1.5 F4:0.5 E4:1 F4:1 G4:2 G4:2 A4:2 H4:1 C5:1 H4:2 A4:2 G4:4 D4:1.5 E4:0.5 D4:1 E4:1 F4:1.5 G4:0.5 F4:2 E4:1.5 F4:0.5 E4:1 F4:1 G4:1.5 A4:0.5 G4:2 C5:1 H4:1 A4:1 G4:1 C5:1 A4:1 G4:1 F4:1 E4:2 D4:2 C4:4'
  },
  {
    id: 'maria-dornwald',
    name: 'Maria durch ein Dornwald ging',
    gruppe: 'weihnachten',
    hintergrund: 'winter',
    tempo: 90,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, A4: 0, H4: 1, C5: 2, D5: 3, E5: 4, F5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'Am:1 Am:4 Am:2 E:2 Am:2 G:2 C:4 C:4 G:4 Am:4 E:4 Am:2 F:1 C:1 E:1 Am:2'
    },
    melodie: 'E4:1 A4:1.5 H4:0.5 C5:1 E5:1 C5:1 H4:0.5 A4:0.5 H4:2 C5:1 C5:0.5 C5:0.5 D5:2 E5:3 C5:0.5 D5:0.5 E5:1.5 D5:0.5 E5:1 F5:0.5 E5:0.5 D5:1.5 C5:0.5 D5:1 E5:0.5 D5:0.5 C5:1.5 H4:0.5 C5:0.5 C5:0.5 D5:0.5 C5:0.5 H4:1.5 A4:0.5 H4:1 H4:1 A4:1.5 H4:0.5 C5:1 E5:1 C5:0.5 H4:0.5 A4:2'
  },
  {
    // Rechte Hand (melodie) und linke Hand (linke) getrennt, ein Eintrag je Takt.
    // Takte 1 bis 22 ohne Wiederholungen, nach der gemeinfreien Ausgabe des Mutopia-Projekts (Nr. 931).
    // Einzige Änderung an den Tönen: das hohe E in Takt 13 klingt eine Oktave tiefer, damit
    // die Klaviertasten breit bleiben. Pausen der rechten Hand stecken in der Länge der Note davor.
    id: 'fuer-elise',
    name: 'Für Elise',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 66,
    einzaehlen: 5,
    zuordnung: {
      5: { C4: 0, E4: 0, F4: 0, G4: 0, 'G#4': 1, A4: 1, H4: 2, C5: 2, D5: 3, 'D#5': 3, E5: 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 1 },
    linke: [
      'P:1',
      'P:3',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'E2:0.5 E3:0.5 G#3:0.5 P:1.5',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'P:3',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'E2:0.5 E3:0.5 G#3:0.5 P:1.5',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'C3:0.5 G3:0.5 C4:0.5 P:1.5',
      'G2:0.5 G3:0.5 H3:0.5 P:1.5',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'E2:0.5 E3:0.5 E4:0.5 P:1 E4:0.5',
      'E5:0.5 P:1 D#5:0.5 E5:0.5 P:0.5',
      'P:0.5 D#5:0.5 E5:0.5 P:1.5',
      'P:3',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'E2:0.5 E3:0.5 G#3:0.5 P:1.5',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'P:3',
      'A2:0.5 E3:0.5 A3:0.5 P:1.5',
      'E2:0.5 E3:0.5 G#3:0.5 P:1.5',
      'A2:0.5 E3:0.5 A3:0.5 P:0.5'
    ].join(' '),
    melodie: [
      'E5:0.5 D#5:0.5',
      'E5:0.5 D#5:0.5 E5:0.5 H4:0.5 D5:0.5 C5:0.5',
      'A4:1.5 C4:0.5 E4:0.5 A4:0.5',
      'H4:1.5 E4:0.5 G#4:0.5 H4:0.5',
      'C5:1.5 E4:0.5 E5:0.5 D#5:0.5',
      'E5:0.5 D#5:0.5 E5:0.5 H4:0.5 D5:0.5 C5:0.5',
      'A4:1.5 C4:0.5 E4:0.5 A4:0.5',
      'H4:1.5 E4:0.5 C5:0.5 H4:0.5',
      'A4:1.5 H4:0.5 C5:0.5 D5:0.5',
      'E5:1.5 G4:0.5 F5:0.5 E5:0.5',
      'D5:1.5 F4:0.5 E5:0.5 D5:0.5',
      'C5:1.5 E4:0.5 D5:0.5 C5:0.5',
      'H4:1.5 E4:0.5 E5:1.5 E5:0.5 E5:1.5 D#5:0.5',
      'E5:1.5 D#5:0.5 E5:0.5 D#5:0.5',
      'E5:0.5 D#5:0.5 E5:0.5 H4:0.5 D5:0.5 C5:0.5',
      'A4:1.5 C4:0.5 E4:0.5 A4:0.5',
      'H4:1.5 E4:0.5 G#4:0.5 H4:0.5',
      'C5:1.5 E4:0.5 E5:0.5 D#5:0.5',
      'E5:0.5 D#5:0.5 E5:0.5 H4:0.5 D5:0.5 C5:0.5',
      'A4:1.5 C4:0.5 E4:0.5 A4:0.5',
      'H4:1.5 E4:0.5 C5:0.5 H4:0.5',
      'A4:2'
    ].join(' ')
  },
  {
    id: 'haenschen-klein',
    name: 'Hänschen klein',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 96,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:4 G7:4 C:4 C:4 C:4 G7:4 C:4 C:4 G7:4 G7:4 C:4 C:4 C:4 G7:4 C:4 C:4'
    },
    text: [
      'Häns- chen klein | ging al- lein | in die wei- te Welt hin- ein. | Stock und Hut | steht ihm gut, | ist gar wohl- ge- mut. | A- ber Mut- ter wei- net sehr, | hat ja nun kein Häns- chen mehr. | Da be- sinnt | sich das Kind, | läuft nach Haus ge- schwind.'
    ],
    melodie: [
      'G4:1 E4:1 E4:2 F4:1 D4:1 D4:2 C4:1 D4:1 E4:1 F4:1 G4:1 G4:1 G4:2',
      'G4:1 E4:1 E4:2 F4:1 D4:1 D4:2 C4:1 E4:1 G4:1 G4:1 C4:4',
      'D4:1 D4:1 D4:1 D4:1 D4:1 E4:1 F4:2 E4:1 E4:1 E4:1 E4:1 E4:1 F4:1 G4:2',
      'G4:1 E4:1 E4:2 F4:1 D4:1 D4:2 C4:1 E4:1 G4:1 G4:1 C4:4'
    ].join(' ')
  },
  {
    id: 'alle-meine-entchen',
    name: 'Alle meine Entchen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 92,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:4 C:4 F:4 C:4 F:4 C:4 G7:4 C:4 G7:4 C:4'
    },
    text: [
      'Al- le mei- ne Ent- chen | schwim- men auf dem See, | schwim- men auf dem See, | Köpf- chen in das Was- ser, | Schwänz- chen in die Höh.'
    ],
    melodie: [
      'C4:1 D4:1 E4:1 F4:1 G4:2 G4:2',
      'A4:1 A4:1 A4:1 A4:1 G4:4',
      'A4:1 A4:1 A4:1 A4:1 G4:4',
      'F4:1 F4:1 F4:1 F4:1 E4:2 E4:2',
      'G4:1 G4:1 G4:1 G4:1 C4:4'
    ].join(' ')
  },
  {
    id: 'alle-voegel',
    name: 'Alle Vögel sind schon da',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 1, F4: 2, G4: 3, A4: 3, C5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:4 F:2 C:2 G7:2 C:2 G7:2 C:2 C:2 G7:2 C:2 G7:2 C:2 G7:2 C:2 G7:2 C:4 F:2 C:2 G7:2 C:2 G7:2 C:2'
    },
    text: [
      'Al- le Vö- gel sind schon _ da, | al- le Vö- gel, al- le! | Welch ein Sin- gen, Mu- si- _ ziern, | Pfei- fen, Zwit- schern, Ti- ri- _ liern! | Früh- ling will nun ein- mar- _ schiern, | kommt mit Sang und Schal- le.'
    ],
    melodie: [
      'C4:1.5 E4:0.5 G4:1 C5:1 A4:1 C5:0.5 A4:0.5 G4:2 F4:1.5 G4:0.5 E4:1 C4:1 D4:2 C4:2',
      'G4:1 G4:1 F4:1 F4:1 E4:1 G4:0.5 E4:0.5 D4:2',
      'G4:1 G4:1 F4:1 F4:1 E4:1 G4:0.5 E4:0.5 D4:2',
      'C4:1.5 E4:0.5 G4:1 C5:1 A4:1 C5:0.5 A4:0.5 G4:2 F4:1.5 G4:0.5 E4:1 C4:1 D4:2 C4:2'
    ].join(' ')
  },
  {
    id: 'der-mond',
    name: 'Der Mond ist aufgegangen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 3, A4: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'C:1 G:1 C:1 F:1 C:1 G7:2 C:2 C:2 F:1 C:1 G7:2 C:2 C:2 F:1 C:1 G:3 C:1 G:1 C:1 F:1 C:1 G7:2 C:2 C:2 F:1 C:1 G7:2 C:2 C:2 F:1 C:1 G7:2 C:3'
    },
    text: [
      'Der Mond ist auf- ge- gan- gen, | die gold- nen Stern- lein pran- gen | am Him- mel hell und klar. | Der Wald steht schwarz und schwei- get, | und aus den Wie- sen stei- get | der wei- ße Ne- bel wun- der- bar.'
    ],
    melodie: [
      'C4:1',
      'D4:1 C4:1 F4:1 E4:1 D4:2 C4:1',
      'E4:1 E4:1 E4:1 A4:1 G4:1 F4:2 E4:1',
      'E4:1 E4:1 E4:1 F4:1 E4:1 D4:3',
      'C4:1 D4:1 C4:1 F4:1 E4:1 D4:2 C4:1',
      'E4:1 E4:1 E4:1 A4:1 G4:1 F4:2 E4:1',
      'E4:1 E4:1 E4:1 F4:1 E4:1 D4:1 D4:1 C4:3'
    ].join(' ')
  },
  {
    id: 'das-wandern',
    name: 'Das Wandern ist des Müllers Lust',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, F4: 0, G4: 0, A4: 1, H4: 1, C5: 1, 'C#5': 1, D5: 2, E5: 3, F5: 4, G5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'C:1 C:4 C:4 C:4 C:4 C:2 G7:2 C:4 G7:4 G7:4 G7:4 G7:4 F:4 C:2 Am:2 G7:4 C:3'
    },
    text: [
      'Das Wan- dern ist des Mül- lers Lust, | das Wan- dern ist des Mül- lers Lust, | das Wan- _ dern! | Das muss ein schlech- _ ter _ Mül- ler sein, | dem nie- mals fiel _ das _ Wan- dern ein, | dem nie- mals fiel das Wan- dern ein, | das Wan- _ dern!'
    ],
    melodie: [
      'G4:1 C5:1.5 G4:0.5 E4:1 F4:1 G4:1.5 A4:0.5 G4:1 C5:1',
      'E5:1.5 D5:0.5 C5:1 D5:1 E5:1.5 F5:0.5 E5:1 C5:1 E5:2 D5:2 C5:3 G4:1',
      'D5:1 D5:1 E5:0.5 D5:0.5 C#5:0.5 D5:0.5 H4:1 D5:1 G4:1 G4:1',
      'D5:1 D5:1 E5:0.5 D5:0.5 C#5:0.5 D5:0.5 H4:1 D5:1 G4:1 G4:1',
      'A4:1 H4:1 C5:1 D5:1 E5:1.5 D5:0.5 C5:1 E5:1 G5:2 H4:2 C5:3'
    ].join(' ')
  },
  {
    id: 'die-gedanken',
    name: 'Die Gedanken sind frei',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 2,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 1, G4: 2, A4: 2, H4: 2, C5: 3, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'C:1 C:3 C:3 G7:3 C:3 C:3 C:3 G7:3 C:3 G7:3 C:3 G7:3 C:3 F:3 C:3 C:2 G7:1 C:2'
    },
    text: [
      'Die Ge- dan- ken sind _ frei, | wer kann sie er- ra- ten? | Sie flie- hen vor- _ bei | wie nächt- li- che Schat- ten. | Kein Mensch kann sie wis- sen, | kein Jä- ger er- schie- ßen. | Es blei- bet da- _ bei: | Die Ge- dan- _ ken sind frei.'
    ],
    melodie: [
      'G4:0.5 G4:0.5 C5:1 C5:1 E5:0.5 C5:0.5 G4:2 G4:1 F4:1 D4:1 G4:1 E4:1 C4:1',
      'G4:1 C5:1 C5:1 E5:0.5 C5:0.5 G4:2 G4:1 F4:1 D4:1 G4:1 E4:1 C4:1',
      'C5:1 H4:1 D5:1 H4:1 C5:1 E5:1 C5:1 H4:1 D5:1 H4:1 C5:1 E5:1 C5:1',
      'A4:1 A4:1 C5:0.5 A4:0.5 G4:2 G4:0.5 E5:0.5 E5:0.5 D5:0.5 C5:1 H4:1 C5:2'
    ].join(' ')
  },
  {
    // Christian Petzold, früher Bach zugeschrieben (BWV Anh. 114). Ohne Wiederholungen und Verzierungen.
    id: 'menuett',
    name: 'Menuett G-Dur',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 1, 'F#4': 0, G4: 1, A4: 1, H4: 2, C5: 3, 'C#5': 2, D5: 3, E5: 2, 'F#5': 3, G5: 4, A5: 3, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, pedal: false },
    linke: [
      'G3+H3+D4:2 A3:1',
      'H3:3',
      'C4:3',
      'H3:3',
      'A3:3',
      'G3:3',
      'D4:1 H3:1 G3:1',
      'D4:1 D3:0.5 C4:0.5 H3:0.5 A3:0.5',
      'H3:2 A3:1',
      'G3:1 H3:1 G3:1',
      'C4:3',
      'H3:1 C4:0.5 H3:0.5 A3:0.5 G3:0.5',
      'A3:2 F#3:1',
      'G3:2 H3:1',
      'C4:1 D4:1 D3:1',
      'G3:2 G2:1',
      'G3:3',
      'F#3:3',
      'E3:1 G3:1 E3:1',
      'A3:2 A2:1',
      'A3:3',
      'H3:1 D4:1 C#4:1',
      'D4:1 F#3:1 A3:1',
      'D4:1 D3:1 C4:1',
      'H3:1 D4:1 H3:1',
      'C4:1 E4:1 C4:1',
      'H3:1 A3:1 G3:1',
      'D4:2 P:1',
      'D3:2 F#3:1',
      'E3:1 G3:1 F#3:1',
      'G3:1 H2:1 D3:1',
      'G3:1 D3:1 G2:1'
    ].join(' '),
    melodie: [
      'D5:1 G4:0.5@5=0 A4:0.5 H4:0.5 C5:0.5',
      'D5:1@5=4 G4:1 G4:1',
      'E5:1@5=3 C5:0.5@5=0 D5:0.5@5=1 E5:0.5 F#5:0.5',
      'G5:1 G4:1 G4:1',
      'C5:1@5=2 D5:0.5@5=4 C5:0.5 H4:0.5 A4:0.5',
      'H4:1 C5:0.5@5=4 H4:0.5@5=3 A4:0.5@5=2 G4:0.5',
      'F#4:1 G4:0.5 A4:0.5@5=2 H4:0.5@5=3 G4:0.5',
      'A4:3@5=2',
      'D5:1 G4:0.5@5=0 A4:0.5 H4:0.5 C5:0.5',
      'D5:1@5=4 G4:1 G4:1',
      'E5:1@5=3 C5:0.5@5=0 D5:0.5@5=1 E5:0.5 F#5:0.5',
      'G5:1 G4:1 G4:1',
      'C5:1@5=2 D5:0.5@5=4 C5:0.5 H4:0.5 A4:0.5',
      'H4:1 C5:0.5 H4:0.5 A4:0.5 G4:0.5@5=0',
      'A4:1@5=2 H4:0.5@5=3 A4:0.5@5=2 G4:0.5 F#4:0.5',
      'G4:3',
      'H5:1 G5:0.5@5=2 A5:0.5 H5:0.5 G5:0.5@5=3',
      'A5:1@5=4 D5:0.5@5=2 E5:0.5@5=3 F#5:0.5@5=4 D5:0.5',
      'G5:1 E5:0.5 F#5:0.5 G5:0.5 D5:0.5',
      'C#5:1 H4:0.5@5=1 C#5:0.5@5=3 A4:1',
      'A4:0.5 H4:0.5 C#5:0.5@5=3 D5:0.5@5=4 E5:0.5 F#5:0.5',
      'G5:1 F#5:1 E5:1',
      'F#5:1@5=4 A4:1 C#5:1',
      'D5:3',
      'D5:1 G4:0.5 F#4:0.5 G4:1',
      'E5:1@5=3 G4:0.5 F#4:0.5 G4:1',
      'D5:1 C5:1@5=2 H4:1@5=3',
      'A4:0.5@5=2 G4:0.5 F#4:0.5 G4:0.5 A4:1@5=2',
      'D4:0.5 E4:0.5 F#4:0.5 G4:0.5 A4:0.5@5=2 H4:0.5@5=3',
      'C5:1@5=4 H4:1 A4:1',
      'H4:0.5 D5:0.5 G4:1 F#4:1',
      'G4:3'
    ].join(' ')
  },
  {
    // Robert Schumann, Album für die Jugend op. 68 Nr. 1. Ohne Wiederholung der ersten vier Takte.
    id: 'melodie',
    name: 'Melodie von Schumann',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 0, C5: 1, D5: 2, E5: 1, F5: 3, G5: 3, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, pedal: false },
    linke: [
      'C4:0.5 G4:0.5 F4:0.5 G4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5',
      'F4:0.5 D4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 E4:0.5 D4:0.5',
      'E4:0.5 G4:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5 E4:0.5 G4:0.5',
      'D4:0.5 G4:0.5 C4+F#4:0.5 D4:0.5 H3:0.5 D4:0.5 G3:1',
      'F4:0.5 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 F#4:0.5 G4:0.5',
      'D4:0.5 G4:0.5 C4:0.5 G4:0.5 H3:0.5 G4:0.5 F#4:0.5 G4:0.5',
      'F4:0.5 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5',
      'H3:0.5 G4:0.5 C4:0.5 C#4:0.5 D4+A4:0.5 C5:0.5 G4+H4:0.5 D5:0.5',
      'C4+C5:0.5 G4:0.5 F4:0.5 G4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5',
      'F4:0.5 D4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 E4:0.5 C4:0.5',
      'F4:0.5 C5:0.5 E4:0.5 C5:0.5 D4+H4:0.5 G4:0.5 C4+C5:0.5 G4:0.5',
      'F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5',
      'F4:0.5 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 F#4:0.5 G4:0.5',
      'D4:0.5 G4:0.5 C4:0.5 G4:0.5 H3:0.5 G4:0.5 F#4:0.5 G4:0.5',
      'F4:0.5 G4:0.5 E4:0.5 G4:0.5 D4:0.5 G4:0.5 C4:0.5 G4:0.5',
      'H3:0.5 G4:0.5 C4:0.5 C#4:0.5 D4+A4:0.5 C5:0.5 G4+H4:0.5 D5:0.5',
      'C4+C5:0.5 G4:0.5 F4:0.5 G4:0.5 E4:0.5 G4:0.5 C4:0.5 E4:0.5',
      'F4:0.5 D4:0.5 G4:0.5 F4:0.5 E4:0.5 F4:0.5 E4:0.5 C4:0.5',
      'F4:0.5 C5:0.5 E4:0.5 C5:0.5 D4+H4:0.5 G4:0.5 C4+C5:0.5 G4:0.5',
      'F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 G4:0.5 C4:1'
    ].join(' '),
    melodie: [
      'E5:1@5=4 D5:1@5=3 C5:1@5=2 H4:1@5=1',
      'A4:0.5 C5:0.5 H4:0.5 D5:0.5 C5:1 G4:1',
      'G5:1@5=4 F5:1 E5:1@5=2 C5:1',
      'H4:1 A4:1@5=1 G4:2',
      'D5:1 C5:1 H4:2',
      'F5:1@5=4 E5:1@5=3 D5:2',
      'A5:1 G5:1 F5:1@5=2 E5:1',
      'D5:0.5@5=0 F5:0.5@5=4 E5:0.5@5=3 G5:0.5@5=4 F5:1.5 D5:0.5',
      'E5:1@5=4 D5:1@5=3 C5:1@5=2 H4:1@5=1',
      'A4:0.5 C5:0.5 H4:0.5 D5:0.5 C5:1 G4:1',
      'A5:1 G5:1 F5:1@5=2 E5:1',
      'D5:0.5@5=0 F5:0.5 H4:0.5 D5:0.5 C5:2',
      'D5:1 C5:1 H4:2',
      'F5:1@5=4 E5:1@5=3 D5:2',
      'A5:1 G5:1 F5:1@5=2 E5:1',
      'D5:0.5@5=0 F5:0.5@5=4 E5:0.5@5=3 G5:0.5@5=4 F5:1.5 D5:0.5',
      'E5:1@5=4 D5:1@5=3 C5:1@5=2 H4:1@5=1',
      'A4:0.5 C5:0.5 H4:0.5 D5:0.5 C5:1 G4:1',
      'A5:1 G5:1 F5:1@5=2 E5:1',
      'D5:0.5@5=0 F5:0.5 H4:0.5 D5:0.5 C5:2'
    ].join(' ')
  },
  {
    // Robert Schumann, Album für die Jugend op. 68 Nr. 10. Die Melodie liegt im Original in der linken Hand; hier
    // eine Oktave höher zum Mitspielen, die Akkorde der rechten Hand tiefer im Feld linke.
    id: 'froehlicher-landmann',
    name: 'Fröhlicher Landmann',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 0, F4: 1, G4: 1, A4: 2, B4: 3, C5: 2, D5: 3, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, pedal: false },
    linke: [
      'P:1 C3+F3+A3:0.5 C3+F3+A3:0.5 P:1 F3+A3+C4:0.5 F3+A3+C4:0.5',
      'P:1 F3+B3+D4:0.5 B3+D4:0.5 P:1 F3+A3+C4:0.5 F3+A3+C4:0.5',
      'P:1 E3+B3+C4:0.5 E3+B3+C4:1 P:0.5 C3+F3+A3:0.5 C3+F3+A3:1',
      'P:0.5 C3+G3:0.5 P:0.5 F3+G3+H3:0.5 P:0.5 E3+G3+C4:0.5 E3+G3+C4:1',
      'P:0.5 C3+F3+A3:0.5 C3+F3+A3:0.5 P:1 F3+A3+C4:0.5 F3+A3+C4:0.5',
      'P:1 F3+B3+D4:0.5 B3+D4:0.5 P:1 F3+A3+C4:0.5 F3+A3+C4:0.5',
      'P:1 E3+B3+C4:0.5 E3+B3+C4:1 P:0.5 C3+F3+A3:0.5 C3+F3+A3:1',
      'P:0.5 C3+G3:0.5 P:0.5 F3+G3+H3:0.5 P:0.5 E3+G3+C4:0.5 E3+G3+C4:1',
      'G3:0.5 C4+E4:0.5 C4+E4:0.5 F3:0.5 E3:0.5 B3+C4:0.5 B3+C4:0.5',
      'C3:0.5 G3:0.5 F3+C4:0.5 E3+C4:0.5 D3+H3:0.5 E3:0.5 C4:0.5 C4:0.5',
      'P:1 A3+C4:0.5 A3+C4:0.5 P:1 F4+A4:0.5 F4+A4:0.5',
      'P:1 F4+B4:0.5 P:0.5 F4+B4:0.5 P:0.5 F4+A4:0.5 F4+A4:0.5',
      'P:1 E3+B3+C4:0.5 E3+B3+C4:0.5 P:1 C3+F3+A3:0.5 C3+F3+A3:0.5',
      'C3+F3+A3:0.5 B2:0.5 D4+G4:0.5 C3:0.5 B3+C4:0.5 F3:0.5 A3+C4+F4:0.5 A3+C4+F4:0.5',
      'P:0.5 G3:0.5 C4+E4:0.5 C4+E4:0.5 F3:0.5 E3:0.5 B3+C4:0.5 B3+C4:0.5',
      'C3:0.5 G3:0.5 F3+C4:0.5 E3+C4:0.5 D3+H3:0.5 E3:0.5 C4:0.5 C4:0.5',
      'P:1 A3+C4:0.5 A3+C4:0.5 P:1 F4+A4:0.5 F4+A4:0.5',
      'P:1 F4+B4:0.5 P:0.5 F4+B4:0.5 P:0.5 F4+A4:0.5 F4+A4:0.5',
      'P:1 E3+B3+C4:0.5 E3+B3+C4:0.5 P:1 C3+F3+A3:0.5 C3+F3+A3:0.5',
      'C3+F3+A3:0.5 B2:0.5 D4+G4:0.5 C3:0.5 B3+C4:0.5 F3:0.5 A3+C4+F4:0.5 A3+C4+F4:0.5'
    ].join(' '),
    melodie: [
      'C4:0.5 F4:1.5 A4:0.5 C5:1.5@5=3',
      'F4:0.5 B4:0.5@5=2 D5:0.5 F5:0.5 D5:0.5 C5:1.5',
      'A4:0.5@5=1 B4:0.5 G4:0.5 C4:0.5 B4:0.5 A4:0.5 F4:0.5 C4:0.5',
      'A4:0.5@5=3 E4:1@5=2 D4:1 C4:1.5',
      'C4:0.5 F4:1.5 A4:0.5 C5:1.5@5=3',
      'F4:0.5 B4:0.5@5=2 D5:0.5 F5:0.5 D5:0.5 C5:1.5',
      'A4:0.5@5=1 B4:0.5 G4:0.5 C4:0.5 B4:0.5 A4:0.5 F4:0.5 C4:0.5',
      'A4:0.5@5=3 E4:1@5=2 D4:1 C4:1.5',
      'C4:0.5 B4:1.5 A4:0.5 G4:1.5',
      'C4:0.5 B4:0.5 A4:0.5 G4:0.5 F4:0.5@5=0 G4:1.5',
      'C4:0.5 F4:1.5 A4:0.5 C5:1.5@5=3',
      'F4:0.5 B4:0.5@5=2 D5:0.5 F5:0.5 D5:0.5 C5:1.5',
      'A4:0.5@5=1 B4:0.5 G4:0.5 C4:0.5 B4:0.5 A4:0.5 F4:0.5 C4:0.5',
      'A4:0.5 G4:1 E4:1 F4:1.5',
      'C4:0.5 B4:1.5 A4:0.5 G4:1.5',
      'C4:0.5 B4:0.5 A4:0.5 G4:0.5 F4:0.5@5=0 G4:1.5',
      'C4:0.5 F4:1.5 A4:0.5 C5:1.5@5=3',
      'F4:0.5 B4:0.5@5=2 D5:0.5 F5:0.5 D5:0.5 C5:1.5',
      'A4:0.5@5=1 B4:0.5 G4:0.5 C4:0.5 B4:0.5 A4:0.5 F4:0.5 C4:0.5',
      'A4:0.5 G4:1 E4:1 F4:1.5'
    ].join(' ')
  },
  {
    // Johann Sebastian Bach, BWV 846. Takte 1 bis 11, zum Schluss noch einmal Takt 1. Der erste Basston
    // gehört hier zur Melodie, damit das Lied mit einer Taste beginnt.
    id: 'praeludium',
    name: 'Präludium C-Dur',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 42,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 0, 'F#4': 1, G4: 1, A4: 2, H4: 2, C5: 2, D5: 3, E5: 3, F5: 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4 },
    linke: [
      'P:0.25 E4:1.75 C4:0.25 E4:1.75',
      'C4:0.25 D4:1.75 C4:0.25 D4:1.75',
      'H3:0.25 D4:1.75 H3:0.25 D4:1.75',
      'C4:0.25 E4:1.75 C4:0.25 E4:1.75',
      'C4:0.25 E4:1.75 C4:0.25 E4:1.75',
      'C4:0.25 D4:1.75 C4:0.25 D4:1.75',
      'H3:0.25 D4:1.75 H3:0.25 D4:1.75',
      'H3:0.25 C4:1.75 H3:0.25 C4:1.75',
      'A3:0.25 C4:1.75 A3:0.25 C4:1.75',
      'D3:0.25 A3:1.75 D3:0.25 A3:1.75',
      'G3:0.25 H3:1.75 G3:0.25 H3:1.75',
      'C4:0.25 E4:3.75'
    ].join(' '),
    melodie: [
      'C4:0.5 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.75 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.75',
      'A4:0.25 D5:0.25 F5:0.25 A4:0.25 D5:0.25 F5:0.75 A4:0.25 D5:0.25 F5:0.25 A4:0.25 D5:0.25 F5:0.75',
      'G4:0.25 D5:0.25 F5:0.25 G4:0.25 D5:0.25 F5:0.75 G4:0.25 D5:0.25 F5:0.25 G4:0.25 D5:0.25 F5:0.75',
      'G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.75 G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:0.75',
      'A4:0.25 E5:0.25 A5:0.25 A4:0.25 E5:0.25 A5:0.75 A4:0.25 E5:0.25 A5:0.25 A4:0.25 E5:0.25 A5:0.75',
      'F#4:0.25 A4:0.25 D5:0.25 F#4:0.25 A4:0.25 D5:0.75 F#4:0.25 A4:0.25 D5:0.25 F#4:0.25 A4:0.25 D5:0.75',
      'G4:0.25 D5:0.25 G5:0.25 G4:0.25 D5:0.25 G5:0.75 G4:0.25 D5:0.25 G5:0.25 G4:0.25 D5:0.25 G5:0.75',
      'E4:0.25 G4:0.25 C5:0.25 E4:0.25 G4:0.25 C5:0.75 E4:0.25 G4:0.25 C5:0.25 E4:0.25 G4:0.25 C5:0.75',
      'E4:0.25 G4:0.25 C5:0.25 E4:0.25 G4:0.25 C5:0.75 E4:0.25 G4:0.25 C5:0.25 E4:0.25 G4:0.25 C5:0.75',
      'D4:0.25 F#4:0.25 C5:0.25 D4:0.25 F#4:0.25 C5:0.75 D4:0.25 F#4:0.25 C5:0.25 D4:0.25 F#4:0.25 C5:0.75',
      'D4:0.25 G4:0.25 H4:0.25 D4:0.25 G4:0.25 H4:0.75 D4:0.25 G4:0.25 H4:0.25 D4:0.25 G4:0.25 H4:0.75',
      'G4:0.25 C5:0.25 E5:0.25 G4:0.25 C5:0.25 E5:2.25'
    ].join(' ')
  },
  {
    // Melodie von Egidio Duni (1757), von Bellman für seine Epistel Nr. 72 übernommen; hier ohne Text. Linke Hand selbst gesetzt.
    id: 'epistel-72',
    name: 'Epistel 72 von Bellman',
    gruppe: 'klassik',
    hintergrund: 'sterne',
    tempo: 63,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, E4: 0, F4: 0, G4: 0, A4: 1, H4: 1, C5: 1, D5: 2, E5: 3, F5: 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 2, pedal: false },
    linke: [
      'C3:0.5 G3:0.5 E3:0.5 G3:0.5 G3:0.5 D3:0.5 H3:0.5 D3:0.5 A3:0.5 E3:0.5 F3:0.5 A3:0.5 G3:0.5 D3:0.5 H3:0.5 D3:0.5',
      'C3:0.5 G3:0.5 E3:0.5 G3:0.5 F3:0.5 A3:0.5 C3:0.5 E3:0.5 G3:0.5 H3:0.5 C3:0.5 E3:0.5 C3:0.5 E3:0.5 G3:0.5 H3:0.5',
      'G3:0.5 D3:0.5 H3:0.5 D3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5 G3:0.5 D3:0.5 H3:0.5 D3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5',
      'C3:0.5 E3:0.5 F3:0.5 A3:0.5 C3:0.5 E3:0.5 F3:0.5 A3:0.5 G3:0.5 H3:0.5 G3:0.5 H3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5',
      'C3:0.5 E3:0.5 F3:0.5 A3:0.5 C3:0.5 E3:0.5 A3:0.5 E3:0.5 F3:0.5 A3:0.5 G3:0.5 H3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5',
      'A3:0.5 E3:0.5 C3:0.5 E3:0.5 E3:0.5 H3:0.5 G#3:0.5 H3:0.5 E3:0.5 H3:0.5 G#3:0.5 H3:0.5 A3:0.5 E3:0.5 C3:0.5 E3:0.5',
      'C3:0.5 G3:0.5 E3:0.5 G3:0.5 F3:0.5 A3:0.5 C3:0.5 E3:0.5 G3:0.5 H3:0.5 C3:0.5 E3:0.5 C3:0.5 E3:0.5 G3:0.5 H3:0.5',
      'G3:0.5 D3:0.5 H3:0.5 D3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5 G3:0.5 D3:0.5 H3:0.5 D3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5',
      'C3:0.5 E3:0.5 F3:0.5 A3:0.5 C3:0.5 E3:0.5 F3:0.5 A3:0.5 G3:0.5 H3:0.5 G3:0.5 H3:0.5 C3:0.5 G3:0.5 E3:0.5 G3:0.5',
      'C3:0.5 E3:0.5 F3:0.5 A3:0.5 C3:0.5 E3:0.5 A3:0.5 E3:0.5 F3:0.5 A3:0.5 G3:0.5 H3:0.5 C3+E3+G3:2'
    ].join(' '),
    melodie: [
      'C5:1 F5:0.25 E5:0.25 D5:0.25 C5:0.25 G5:2 C5:1 A4:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5',
      'C5:1 F5:0.25 E5:0.25 D5:0.25 C5:0.25 A5:1.5 G5:0.5 G5:0.5 F5:0.5 F5:0.5 E5:0.5 E5:1 D5:1',
      'D5:1 E5:0.5 F5:0.5 F5:0.5 E5:0.5 D5:0.5 C5:0.5 D5:1 E5:0.5 F5:0.5 F5:0.5 E5:0.5 D5:0.5 C5:0.5',
      'E4:1 F4:1 G4:1 A4:1 G4:1 H4:1 C5:2',
      'E4:1 F4:1 G4:1 A4:1 F4:1 G4:1 C4:2',
      'A4:1 D5:0.25 C5:0.25 H4:0.25 A4:0.25 E5:2 E5:1 E5:0.5 D5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5',
      'C5:1 F5:0.25 E5:0.25 D5:0.25 C5:0.25 A5:1.5 G5:0.5 G5:0.5 F5:0.5 F5:0.5 E5:0.5 E5:1 D5:0.5 D5:0.5',
      'D5:0.5 D5:0.5 E5:0.5 F5:0.5 F5:0.5 E5:1 D5:0.5 D5:0.5 D5:0.5 E5:0.5 F5:0.5 F5:1 E5:1',
      'E4:1 F4:0.5 F4:0.5 G4:1 A4:1 G4:1 H4:1 C5:2',
      'E4:1 F4:0.5 F4:0.5 G4:1 A4:1 F4:1 G4:1 C4:2'
    ].join(' ')
  }
];
