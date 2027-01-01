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
  langsam: { name: 'Ganz langsam', faktor: 0.5 },
  mittel: { name: 'Langsam', faktor: 0.75 },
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
  start: { name: 'Rhythmus', start: true },   // Startbild: zeigt nur die Knöpfe der anderen Gruppen
  klavier: { name: 'Klaviertraining', bild: 'traeumerei' },
  rhythmus: { name: 'Rhythmustraining', bild: 'entertainer' },
  volkslieder: { name: 'Volkslieder', bild: 'alle-voegel' },
  irish: { name: 'Irish Folk', bild: 'sibheag' },
  karaoke: { name: 'Karaoke', bild: 'my-bonnie', karaoke: true },
  weihnachten: { name: 'Weihnachtslieder', bild: 'kling-gloeckchen' },
  suche: { name: 'Suche', suche: true }   // Trefferliste der Suche (suche.js), ohne eigenen Knopf im Raster
};
// Klaviertraining vom leichtesten zum schwersten Stück. Grundlage: Töne pro Sekunde, schnellste Stellen,
// Tonumfang, Sprünge, schwarze Tasten und linke Hand. Stücke, die hier fehlen, stehen am Ende.
const KLAVIER_GRAD = [
  { name: 'Leicht', lieder: 'ode sarabande neuewelt schwanensee gnossienne gymno melodie altfranz menuett reiter traeumerei praeludium' },
  { name: 'Mittel', lieder: 'fuer-elise epistel-72 froehlicher-landmann nocturne chopin4 menuettg kanon clair regentropfen liebestraum staendchen air morgen avemaria jesus' },
  { name: 'Schwer', lieder: 'arabesque walzer15 laendern humoreske schwan turca mondschein invention musette ahvous pathetique clementi moment facile' }
];
const LIEDER = [
  {
    id: 'ode',
    name: 'Ode an die Freude',
    gruppe: 'klavier',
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
    band: { stil: 'fein' },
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
    gruppe: 'klavier',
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
    band: { stil: 'blas' },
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
    band: { stil: 'bunt', zeilen: [0, 8, 16, 24, 32] },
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
    band: { stil: 'blas' },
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
    band: { stil: 'fein' },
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
    band: { stil: 'blas' },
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
    band: { stil: 'blas' },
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
    gruppe: 'klavier',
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
    gruppe: 'klavier',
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
    gruppe: 'klavier',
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
    gruppe: 'klavier',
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
    gruppe: 'klavier',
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
  },
  {
    id: 'bruder-jakob',
    name: 'Bruder Jakob',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, F4: 0, G4: 1, A4: 1, B4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'F:4 F:4 F:4 F:4 F:4 F:4 F:1 C7:1 F:2 F:1 C7:1 F:2'
    },
    text: [
      'Bru- der Ja- kob, | Bru- der Ja- kob, | schläfst du noch? | Schläfst du noch? | Hörst du nicht die Glo- cken? | Hörst du nicht die Glo- cken? | Ding, dang, dong, | ding, dang, dong.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'F4:1 G4:1 A4:1 F4:1 F4:1 G4:1 A4:1 F4:1 A4:1 B4:1 C5:2 A4:1 B4:1 C5:2',
      'C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:1 F4:1 C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:1 F4:1 F4:1 C4:1',
      'F4:2 F4:1 C4:1 F4:2'
    ].join(' ')
  },
  {
    id: 'kuckuck',
    name: 'Kuckuck, Kuckuck, ruft’s aus dem Wald',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { G4: 0, A4: 1, H4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:3 G:3 D7:3 G:3 D7:3 D7:3 G:3 G:3 G:3 G:3 D7:3 G:3'
    },
    text: [
      'Ku- ckuck, | Ku- ckuck, | ruft’s aus dem Wald. | Las- set uns sin- gen, | tan- zen und sprin- gen! | Früh- ling, Früh- ling | wird es nun bald.',
      'Ku- ckuck, | Ku- ckuck, | lässt nicht sein Schrei’n: | Komm in die Fel- der, | Wie- sen und Wäl- der! | Früh- ling, Früh- ling, | stel- le dich ein!',
      'Ku- ckuck, | Ku- ckuck, | treff- li- cher Held! | Was du ge- sun- gen, | ist dir ge- lun- gen: | Win- ter, Win- ter | räu- met das Feld.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D5:1 H4:2 D5:1 H4:2 A4:1 G4:1 A4:1 G4:3 A4:1 A4:1 H4:1 C5:2 A4:1 H4:1',
      'H4:1 C5:1 D5:2 H4:1 D5:2 H4:1 D5:2 H4:1 C5:1 H4:1 A4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'summ',
    name: 'Summ, summ, summ',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 96,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, A4: 1, H4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'G:1 D7:1 G:2 D7:2 G:2 G:2 D7:2 G:2 D7:2 G:1 D7:1 G:2 D7:2 G:2'
    },
    text: [
      'Summ, summ, summ! | Bien- chen, summ he- rum! | Ei, wir tun dir nichts zu- lei- de, | flieg nun aus in Wald und Hei- de! | Summ, summ, summ! | Bien- chen, summ he- rum!',
      'Summ, summ, summ! | Bien- chen, summ he- rum! | Such in Blu- men, such in Blüm- chen | dir ein Tröpf- chen, dir ein Krüm- chen! | Summ, summ, summ! | Bien- chen, summ he- rum!',
      'Summ, summ, summ! | Bien- chen, summ he- rum! | Keh- re heim mit rei- cher Ha- be, | bau uns man- che vol- le Wa- be! | Summ, summ, summ! | Bien- chen, summ he- rum!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D5:1 C5:1 H4:2 A4:0.5 H4:0.5 C5:0.5 A4:0.5 G4:2 H4:0.5 C5:0.5 D5:0.5 H4:0.5 A4:0.5 H4:0.5',
      'C5:0.5 A4:0.5 H4:0.5 C5:0.5 D5:0.5 H4:0.5 A4:0.5 H4:0.5 C5:0.5 A4:0.5 D5:1 C5:1 H4:2 A4:0.5',
      'H4:0.5 C5:0.5 A4:0.5 G4:2'
    ].join(' ')
  },
  {
    id: 'maennlein',
    name: 'Ein Männlein steht im Walde',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 112,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, F4: 0, G4: 1, A4: 2, B4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'F:1 F:4 F:2 B:2 F:2 C7:2 F:4 F:4 F:2 B:2 F:2 C7:2 F:4 F:4 C7:4 F:4 C7:4 F:4 F:2 B:2 F:2 C7:2 F:3'
    },
    text: [
      'Ein Männ- lein steht im Wal- de | ganz still und stumm, | es hat von lau- ter Pur- pur | ein Mänt- lein um. | Sagt, wer mag das Männ- lein sein, | das da steht im Wald al- lein | mit dem pur- pur- ro- ten _ Män- te- lein?',
      'Das Männ- lein steht im Wal- de | auf ei- nem Bein | und hat auf sei- nem Haup- te | schwarz Käpp- lein klein. | Sagt, wer mag das Männ- lein sein, | das da steht im Wald al- lein | mit dem klei- nen schwar- zen _ Käp- pe- lein?'
    ],
    band: { stil: 'blas' },
    melodie: [
      'C4:1 F4:1 G4:1 A4:1 B4:1 C5:2 D5:1 B4:1 A4:2 G4:2 F4:3 C4:1 F4:1 G4:1',
      'A4:1 B4:1 C5:2 D5:1 B4:1 A4:2 G4:2 F4:4 C5:1.5 B4:0.5 A4:1 C5:1 B4:1 A4:1',
      'G4:2 C5:1.5 B4:0.5 A4:1 C5:1 B4:1 A4:1 G4:2 F4:1 G4:1 A4:1 B4:1 C5:2 D5:1',
      'B4:1 A4:2 G4:2 F4:3'
    ].join(' ')
  },
  {
    id: 'fuchs',
    name: 'Fuchs, du hast die Gans gestohlen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:4 C:4 F:4 C:4 F:4 C:4 G7:4 C:4 G7:4 C:4 G7:4 C:4 G7:4 C:4'
    },
    text: [
      'Fuchs, du hast die Gans ge- stoh- len, | gib sie wie- der her, | gib sie wie- der her, | sonst wird dich der Jä- ger ho- len | mit dem Schieß- ge- wehr, _ _ | sonst wird dich der Jä- ger ho- len | mit dem Schieß- ge- wehr.',
      'Lie- bes Füchs- lein, lass dir ra- ten, | sei doch nur kein Dieb, | sei doch nur kein Dieb. | Nimm, du brauchst nicht Gän- se- bra- ten, | mit der Maus vor- lieb, _ _ | nimm, du brauchst nicht Gän- se- bra- ten, | mit der Maus vor- lieb.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'C4:1 D4:1 E4:1 F4:1 G4:1 G4:1 G4:1 G4:1 A4:1 F4:1 C5:1 A4:1 G4:4 A4:1',
      'F4:1 C5:1 A4:1 G4:4 G4:1 F4:1 F4:1 F4:1 F4:1 E4:1 E4:1 E4:1 E4:1 D4:1',
      'E4:1 D4:1 C4:1 E4:1 G4:2 G4:1 F4:1 F4:1 F4:1 F4:1 E4:1 E4:1 E4:1 E4:1',
      'D4:1 E4:1 D4:1 C4:4'
    ].join(' ')
  },
  {
    id: 'hopp',
    name: 'Hopp, hopp, hopp, Pferdchen, lauf Galopp',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 92,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, E4: 0, F4: 0, G4: 1, A4: 2, B4: 3, C5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 2,
      auftakt: 0,
      akkorde: 'F:2 F:2 C7:2 F:2 C7:2 F:2 C7:2 F:2 F:2 F:2 C7:2 F:2'
    },
    text: [
      'Hopp, hopp, hopp, | Pferd- chen, lauf Ga- lopp! | Ü- ber Stock und ü- ber Stei- ne, | a- ber brich dir nicht die Bei- ne! | Hopp, hopp, hopp, hopp, hopp, | Pferd- chen, lauf Ga- lopp!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'F4:1 A4:1 C5:2 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:2 G4:0.5 G4:0.5 E4:0.5 C4:0.5 C5:0.5 C5:0.5',
      'A4:0.5 F4:0.5 G4:0.5 G4:0.5 E4:0.5 C4:0.5 C5:0.5 C5:0.5 A4:0.5 F4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5',
      'C5:2 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:2'
    ].join(' ')
  },
  {
    id: 'sternlein',
    name: 'Weißt du, wie viel Sternlein stehen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 80,
    einzaehlen: 2,
    zuordnung: {
      5: { F4: 0, G4: 0, A4: 1, B4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:2 C7:1 F:3 C7:3 F:3 F:2 C7:1 F:3 C7:3 F:3 C7:3 F:3 C7:3 F:3 F:2 C7:1 F:3 C7:3 F:2'
    },
    text: [
      'Weißt du, wie viel Stern- lein ste- _ hen | an dem blau- _ en Him- mels- zelt? | Weißt du, wie viel Wol- ken ge- _ hen | weit- hin ü- _ ber al- le Welt? | Gott der Herr _ hat sie ge- zäh- _ let, | dass ihm auch _ nicht ei- nes feh- _ let | an der gan- zen gro- ßen Zahl, _ | an der gan- _ zen gro- ßen Zahl.',
      'Weißt du, wie viel Mück- lein spie- _ len | in der hei- _ ßen Son- nen- glut, | wie viel Fisch- lein auch sich küh- _ len | in der hel- _ len Was- ser- flut? | Gott der Herr _ rief sie mit Na- _ men, | dass sie all _ ins Le- ben ka- _ men, | dass sie nun so fröh- lich sind, _ | dass sie nun _ so fröh- lich sind.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'F4:0.5 G4:0.5 A4:1 A4:1 B4:0.5 G4:0.5 D5:0.5 C5:0.5 C5:1 A4:0.5 C5:0.5 C5:0.5 B4:0.5 B4:1',
      'C5:0.5 B4:0.5 A4:2 F4:0.5 G4:0.5 A4:1 A4:1 B4:0.5 G4:0.5 D5:0.5 C5:0.5 C5:1 A4:0.5 C5:0.5',
      'C5:0.5 B4:0.5 B4:1 C5:0.5 B4:0.5 A4:2 C5:0.5 A4:0.5 A4:0.5 G4:0.5 G4:1 D5:0.5 B4:0.5 B4:0.5',
      'A4:0.5 A4:1 C5:0.5 A4:0.5 A4:0.5 G4:0.5 G4:1 D5:0.5 B4:0.5 B4:0.5 A4:0.5 A4:1 F4:0.5 G4:0.5',
      'A4:1 A4:1 B4:0.5 G4:0.5 D5:1 C5:1 A4:0.5 C5:0.5 C5:0.5 B4:0.5 B4:1 C5:0.5 B4:0.5 A4:2'
    ].join(' ')
  },
  {
    id: 'klappert',
    name: 'Es klappert die Mühle',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 168,
    einzaehlen: 2,
    zuordnung: {
      5: { C4: 0, F4: 0, G4: 1, A4: 2, B4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:3 F:3 C7:3 C7:3 F:3 F:3 F:3 F:3 C7:3 C7:3 F:3 F:3 F:3 F:3 C7:3 C7:3 F:3 F:3 C7:3 C7:3 F:3 C7:3 F:2'
    },
    text: [
      'Es klap- pert die Müh- le am rau- schen- den Bach, | klipp, klapp! | Bei Tag und bei Nacht ist der Mül- ler stets wach, | klipp, klapp! | Er _ mah- let uns Korn zu dem kräf- ti- gen Brot, | und ha- ben wir sol- ches, so hat’s kei- ne Not. | Klipp, klapp, klipp, klapp, klipp, klapp!',
      'Flink lau- fen die Rä- der und dre- hen den Stein, | klipp, klapp! | Und mah- len den Wei- zen zu Mehl uns so fein, | klipp, klapp! | Der _ Bä- cker dann Zwie- back und Ku- chen draus bäckt, | der im- mer den Kin- dern be- son- ders gut schmeckt. | Klipp, klapp, klipp, klapp, klipp, klapp!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'C4:1 C4:1 F4:1 F4:1 F4:1 G4:1 A4:1 A4:1 G4:1 G4:1 G4:2 C5:1 A4:5 C4:1',
      'C4:1 F4:1 F4:1 F4:1 G4:1 A4:1 A4:1 G4:1 G4:1 G4:2 C5:1 A4:5 F4:0.5 A4:0.5',
      'C5:1 C5:1 C5:1 C5:1 D5:1 C5:1 C5:1 B4:1 B4:1 B4:2 B4:1 A4:1 A4:1 A4:1',
      'C5:1 B4:1 A4:1 A4:1 G4:1 G4:1 G4:2 C5:1 A4:2 A4:1 G4:2 G4:1 F4:2'
    ].join(' ')
  },
  {
    id: 'kuckuck-esel',
    name: 'Der Kuckuck und der Esel',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 3,
    zuordnung: {
      5: { F4: 0, G4: 0, A4: 1, B4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'F:1 F:4 B:4 C7:4 F:4 F:4 B:4 C7:4 F:4 F:4 C7:4 F:2 C7:2 F:3'
    },
    text: [
      'Der Ku- ckuck und der E- sel, | die hat- ten gro- ßen Streit, | wer _ wohl am bes- ten sän- ge, | wer _ wohl am bes- ten sän- ge | zur schö- nen Mai- en- zeit, _ _ | zur schö- nen Mai- en- zeit.',
      'Der Ku- ckuck sprach: „Das kann ich!“ | und hub gleich an zu schrei’n. | „Ich _ a- ber kann es bes- ser, | ich _ a- ber kann es bes- ser!“ | fiel gleich der E- sel ein, _ _ | fiel gleich der E- sel ein.',
      'Das klang so schön und lieb- lich, | so schön von fern und nah. | Sie _ san- gen al- le bei- de, | sie _ san- gen al- le bei- de: | Ku- ku- ku- ku- i- a, _ _ | ku- ku- ku- ku- i- a!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'C5:1 A4:1 C5:1 A4:1 C5:1 B4:1 B4:2 B4:1 G4:1 B4:1 G4:1 B4:1 A4:3 C5:0.5',
      'B4:0.5 A4:1 A4:1 A4:1 A4:1 B4:1 B4:2 B4:0.5 A4:0.5 G4:1 G4:1 G4:1 G4:1 A4:1',
      'A4:2 F4:1 F4:1 G4:1 A4:1 B4:1 C5:1.5 D5:0.5 C5:1 B4:1 A4:1 A4:1 G4:1 G4:1',
      'F4:3'
    ].join(' ')
  },
  {
    id: 'vogelhochzeit',
    name: 'Die Vogelhochzeit',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 152,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, F4: 0, G4: 1, A4: 2, B4: 3, C5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'F:1 F:4 C7:4 F:4 C7:4 F:4 C7:4 F:2 C7:2 F:3'
    },
    text: [
      'Ein Vo- gel woll- te Hoch- zeit ma- chen | in dem grü- nen Wal- _ de. | Fi- di- ral- la- la, | fi- di- ral- la- la, | fi- di- ral- la- la- la- la!',
      'Die Dros- sel war der Bräu- ti- gam, | die Am- sel war die Brau- _ te. | Fi- di- ral- la- la, | fi- di- ral- la- la, | fi- di- ral- la- la- la- la!',
      'Der Sei- den- schwanz, der Sei- den- schwanz, | der bracht der Braut den Hoch- zeits- kranz. | Fi- di- ral- la- la, | fi- di- ral- la- la, | fi- di- ral- la- la- la- la!',
      'Der Pfau mit sei- nem bun- ten Schwanz | macht mit der Braut den ers- ten Tanz. | Fi- di- ral- la- la, | fi- di- ral- la- la, | fi- di- ral- la- la- la- la!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'A4:1 C5:1 A4:1 C5:1 A4:1 B4:1 G4:1 B4:1 G4:1 A4:1 F4:1 C5:1 A4:1 G4:1',
      'C5:1 C5:1 C5:0.5 A4:0.5 F4:1 F4:1 F4:1 C5:0.5 A4:0.5 G4:1 G4:1 G4:1 C5:0.5 B4:0.5',
      'A4:1 F4:1 G4:1 E4:1 F4:3'
    ].join(' ')
  },
  {
    id: 'winter-ade',
    name: 'Winter ade',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 108,
    einzaehlen: 3,
    zuordnung: {
      5: { G4: 0, A4: 1, H4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:2 D7:1 G:3 G:2 D7:1 G:3 G:3 D7:3 D7:3 G:3 G:3 G:3 G:2 D7:1 G:3'
    },
    text: [
      'Win- ter, a- de! | Schei- den tut weh. | A- ber dein Schei- den _ macht, | dass jetzt mein Her- ze _ lacht. | Win- ter, a- de! | Schei- den tut weh.',
      'Win- ter, a- de! | Schei- den tut weh. | Ger- ne ver- gess ich _ dein, | kannst im- mer fer- ne _ sein. | Win- ter, a- de! | Schei- den tut weh.',
      'Win- ter, a- de! | Schei- den tut weh. | Gehst du nicht bald nach _ Haus, | lacht dich der Ku- ckuck _ aus. | Win- ter, a- de! | Schei- den tut weh.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'H4:1 H4:1 A4:1 G4:3 H4:1 H4:1 A4:1 G4:3 H4:1 C5:1 D5:1 D5:1 C5:0.5 H4:0.5',
      'C5:1 A4:1 H4:1 C5:1 C5:1 H4:0.5 A4:0.5 H4:1 H4:1 H4:1 C5:1 D5:3 H4:1 H4:1',
      'A4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'schoener-land',
    name: 'Kein schöner Land',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 152,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, 'F#4': 0, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 6,
      auftakt: 3,
      akkorde: 'G:3 G:6 D7:3 G:3 G:6 D7:3 G:3 G:6 D7:6 G:6 G:6 D7:6 G:3'
    },
    text: [
      'Kein schö- ner Land in die- ser Zeit | als hier das uns- re weit und breit, | wo wir uns fin- _ den wohl un- ter Lin- _ den | zur A- bend- zeit, | wo wir uns fin- _ den wohl un- ter Lin- _ den | zur A- bend- zeit.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'D4:1 D4:1 D4:1 G4:2 H4:2 A4:1 G4:1 A4:3 D4:1 D4:1 D4:1 G4:2 H4:2 A4:1',
      'G4:1 A4:3 H4:1 G4:1 A4:1 H4:1 D5:1 C5:1 H4:1 A4:1 G4:1 A4:1 C5:1 H4:1',
      'A4:1 G4:1 A4:1 H4:3 H4:1 G4:1 A4:1 H4:1 D5:1 C5:1 H4:1 A4:1 G4:1 A4:1',
      'C5:1 H4:1 A4:1 G4:1 F#4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'guten-abend',
    name: 'Guten Abend, gut’ Nacht',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 80,
    einzaehlen: 2,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 2, A4: 3, H4: 3, C5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'C:1 C:3 C:3 C:3 C:2 G7:1 G7:3 G7:3 G7:3 C:3 F:3 C:3 G7:3 C:3 F:3 C:3 G7:3 C:2'
    },
    text: [
      'Gu- ten A- bend, gut’ Nacht, | mit _ Ro- sen be- dacht, _ | mit _ Näg- lein be- _ steckt, | schlupf _ un- _ ter die Deck. | Mor- gen früh, wenn Gott will, | wirst du wie- der ge- weckt, | mor- gen früh, wenn Gott will, | wirst du wie- der ge- weckt.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'E4:0.5 E4:0.5 G4:1.5 E4:0.5 E4:1 G4:2 E4:0.5 G4:0.5 C5:1 H4:1.5 A4:0.5 A4:1 G4:1 D4:0.5',
      'E4:0.5 F4:1 D4:1 D4:0.5 E4:0.5 F4:2 D4:0.5 F4:0.5 H4:0.5 A4:0.5 G4:1 H4:1 C5:2 C4:0.5',
      'C4:0.5 C5:2 A4:0.5 F4:0.5 G4:2 E4:0.5 C4:0.5 F4:1 G4:1 A4:1 G4:2 C4:0.5 C4:0.5 C5:2',
      'A4:0.5 F4:0.5 G4:2 E4:0.5 C4:0.5 F4:1 E4:1 D4:1 C4:2'
    ].join(' ')
  },
  {
    id: 'birthday',
    name: 'Happy Birthday to You',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 96,
    einzaehlen: 2,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 1, F4: 2, G4: 3, A4: 3, B4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:3 C7:3 C7:3 F:3 F:3 B:3 F:2 C7:1 F:2'
    },
    text: [
      'Hap- py birth- day to you, | hap- py birth- day to you, | hap- py birth- day, dear fel- low, | hap- py birth- day to you!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'C4:0.75 C4:0.25 D4:1 C4:1 F4:1 E4:2 C4:0.75 C4:0.25 D4:1 C4:1 G4:1 F4:2 C4:0.75 C4:0.25',
      'C5:1 A4:1 F4:1 E4:1 D4:1 B4:0.75 B4:0.25 A4:1 F4:1 G4:1 F4:2'
    ].join(' ')
  },
  {
    id: 'jolly-good-fellow',
    name: 'For He’s a Jolly Good Fellow',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 184,
    einzaehlen: 3,
    zuordnung: {
      5: { F4: 0, G4: 1, A4: 2, B4: 3, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:6 B:3 F:3 C7:6 F:6 F:6 B:6 C7:6 F:5'
    },
    text: [
      'For he’s a jol- ly good fel- low, | for he’s a jol- ly good fel- low, | for he’s a jol- ly good fel- low, | and so say all of us! _'
    ],
    band: { stil: 'blas' },
    melodie: [
      'F4:1 A4:2 A4:1 A4:1 G4:1 A4:1 B4:3 A4:2 A4:1 G4:2 G4:1 G4:1 F4:1 G4:1',
      'A4:3 F4:2 F4:1 A4:2 A4:1 A4:1 G4:1 A4:1 B4:3 D5:2 D5:1 C5:2 C5:1 B4:2',
      'G4:1 F4:3 F4:2'
    ].join(' ')
  },
  {
    id: 'row-your-boat',
    name: 'Row, Row, Row Your Boat',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 152,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 3, C5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'C:6 C:6 C:6 C:6 C:6 C:6 G7:6 C:6'
    },
    text: [
      'Row, row, row your boat | gent- ly down the stream. | Mer- ri- ly, mer- ri- ly, | mer- ri- ly, mer- ri- ly, | life is but a dream.'
    ],
    band: { stil: 'pub' },
    melodie: [
      'C4:3 C4:3 C4:2 D4:1 E4:3 E4:2 D4:1 E4:2 F4:1 G4:6 C5:1 C5:1 C5:1 G4:1',
      'G4:1 G4:1 E4:1 E4:1 E4:1 C4:1 C4:1 C4:1 G4:2 F4:1 E4:2 D4:1 C4:6'
    ].join(' ')
  },
  {
    id: 'old-macdonald',
    name: 'Old MacDonald Had a Farm',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, F4: 2, G4: 3, A4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'F:4 B:2 F:2 F:2 C7:2 F:4 F:4 B:2 F:2 F:2 C7:2 F:4 F:4 F:4 F:4 F:4 F:4 B:2 F:2 F:2 C7:2 F:4'
    },
    text: [
      'Old Mac- Do- nald had a farm, | E- I- E- I- O! | And on that farm he had a cow, | E- I- E- I- O! | With a moo moo here | and a moo moo there, | here a moo, there a moo, | ev- ’ry- where a moo moo, | old Mac- Do- nald had a farm, | E- I- E- I- O!'
    ],
    band: { stil: 'pub' },
    melodie: [
      'F4:1 F4:1 F4:1 C4:1 D4:1 D4:1 C4:2 A4:1 A4:1 G4:1 G4:1 F4:3 C4:1 F4:1',
      'F4:1 F4:1 C4:1 D4:1 D4:1 C4:2 A4:1 A4:1 G4:1 G4:1 F4:3 C4:0.5 C4:0.5 F4:1',
      'F4:1 F4:1 C4:0.5 C4:0.5 F4:1 F4:1 F4:2 F4:0.5 F4:0.5 F4:1 F4:0.5 F4:0.5 F4:1 F4:0.5',
      'F4:0.5 F4:0.5 F4:0.5 F4:1 F4:1 F4:1 F4:1 F4:1 C4:1 D4:1 D4:1 C4:2 A4:1 A4:1',
      'G4:1 G4:1 F4:4'
    ].join(' ')
  },
  {
    id: 'my-bonnie',
    name: 'My Bonnie',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 138,
    einzaehlen: 2,
    zuordnung: {
      5: { A3: 0, C4: 1, D4: 1, E4: 2, F4: 3, G4: 4, A4: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:3 B:3 F:3 F:3 F:3 G7:3 C7:3 C7:3 F:3 B:3 F:3 F:3 B:3 C7:3 F:3 F:3 F:3 F7:3 B:3 G7:3 C7:3 C7:3 F:3 F:3 F:3 F7:3 B:3 G7:3 C7:3 C7:3 F:3 F:2'
    },
    text: [
      'My Bon- nie lies o- ver the o- cean, | my Bon- nie lies o- ver the sea, | my Bon- nie lies o- ver the o- cean, | oh, bring back my Bon- nie to me. | Bring back, bring back, | bring back my Bon- nie to me, to me. | Bring back, bring back, | bring back my Bon- nie to me.'
    ],
    band: { stil: 'see' },
    melodie: [
      'C4:1 A4:1 G4:1 F4:1 G4:1 F4:1 D4:1 C4:1 A3:4 C4:1 A4:1 G4:1 F4:1 F4:1',
      'E4:1 F4:1 G4:5 C4:1 A4:1 G4:1 F4:1 G4:1 F4:1 D4:1 C4:1 A3:4 C4:1 D4:1',
      'G4:1 F4:1 E4:1 D4:1 E4:1 F4:6 C4:3 F4:3 D4:3 G4:3 E4:1 E4:1 E4:1 E4:1',
      'D4:1 E4:1 F4:2 G4:1 A4:3 C4:3 F4:3 D4:3 G4:3 E4:1 E4:1 E4:1 E4:1 D4:1',
      'E4:1 F4:5'
    ].join(' ')
  },
  {
    id: 'mountain',
    name: 'She’ll Be Coming ’Round the Mountain',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, G4: 0, A4: 1, H4: 1, C5: 2, D5: 3, E5: 4, F5: 4, G5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 2,
      auftakt: 1,
      akkorde: 'C:1 C:2 C:2 C:2 C:2 C:2 C:2 G7:2 G7:2 C:2 C7:2 F:2 F:2 C:2 G7:2 C:2 C:1'
    },
    text: [
      'She’ll be com- ing round the moun- tain when she comes, | she’ll be com- ing round the moun- tain when she comes, | she’ll be com- ing round the moun- tain, | she’ll be com- ing round the moun- tain, | she’ll be com- ing round the moun- tain when she comes.',
      'She’ll be driv- ing six white hors- es when she comes, | she’ll be driv- ing six white hors- es when she comes, | she’ll be driv- ing six white hors- es, | she’ll be driv- ing six white hors- es, | she’ll be driv- ing six white hors- es when she comes.'
    ],
    band: { stil: 'pub' },
    melodie: [
      'G4:0.5 A4:0.5 C5:0.5 C5:0.5 C5:0.5 C5:0.5 A4:0.5 G4:0.5 E4:0.5 G4:0.5 C5:3 C5:0.5 D5:0.5 E5:0.5',
      'E5:0.5 E5:0.5 E5:0.5 G5:0.5 E5:0.5 D5:0.5 C5:0.5 D5:3 G5:0.5 F5:0.5 E5:0.5 E5:0.5 E5:0.5 E5:0.5',
      'D5:0.5 C5:0.5 C5:0.5 C5:0.5 A4:0.5 A4:0.5 A4:0.5 A4:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 G4:0.5',
      'G4:0.5 G4:0.5 E5:0.5 D5:0.5 H4:0.5 G4:0.5 C5:3'
    ].join(' ')
  },
  {
    id: 'saints',
    name: 'When the Saints Go Marching In',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 144,
    einzaehlen: 5,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 3,
      akkorde: 'C:3 C:4 C:4 C:4 C:4 C:4 C:4 G7:4 G7:4 C:4 C7:4 F:4 F:4 C:4 G7:4 C:4 C:1'
    },
    text: [
      'Oh, when the saints go march- ing in, | oh, when the saints go march- ing in, | I want to be in that num- ber | when the saints go march- ing in.',
      'Oh, when the stars fall from the sky, | oh, when the stars fall from the sky, | I want to be in that num- ber | when the saints go march- ing in.'
    ],
    band: {
      posaune: [
        'P:3 P:1 C3:1 E3:1 F3:1 G3:4 P:1 C3:1 E3:1 F3:1 G3:4 E3:2 G3:2 A3:2 G3:2 F3:3 D3:1 G3:2 F3:2',
        'E3:2 C3:2 B3:3 G3:1 A3:4 A3:2 G#3:2 G3:2 E3:2 F3:2 F3:1 D3:1 E3:1 G3:1 C4:1 G3:1 C3:1'
      ].join(' '),
      klarinette: [
        'P:3 P:0.5 G4:0.5 A4:0.5 C5:0.5 A4:0.5 G4:0.5 E4:0.5 G4:0.5 C5:1.5 A4:0.5 G4:1 P:1',
        'P:0.5 E4:0.5 G4:0.5 A4:0.5 C5:0.5 A4:0.5 G4:0.5 E4:0.5 G4:3 P:1',
        'C5:0.5 A4:0.5 G4:0.5 E4:0.5 G4:1 C5:1 C5:1.5 A4:0.5 G4:2',
        'H4:0.5 G4:0.5 F4:0.5 D4:0.5 F4:0.5 G4:0.5 H4:0.5 D5:0.5 D5:2 H4:1 G4:1',
        'E4:0.5 G4:0.5 C5:0.5 G4:0.5 A4:0.5 G4:0.5 E4:0.5 C4:0.5 E4:0.5 G4:0.5 B4:0.5 C5:0.5 B4:2',
        'A4:0.5 C5:0.5 A4:0.5 F4:0.5 A4:1 C5:1 D5:1 C5:1 G#4:2',
        'G4:0.5 C5:0.5 G4:0.5 E4:0.5 G4:1 C5:1 H4:0.5 A4:0.5 G4:0.5 F4:0.5 D4:1 F4:1',
        'E4:0.5 G4:0.5 A4:0.5 C5:0.5 D5:0.5 C5:0.5 A4:0.5 G4:0.5 C5:1'
      ].join(' ')
    },
    melodie: [
      'C4:1 E4:1 F4:1 G4:5 C4:1 E4:1 F4:1 G4:5 C4:1 E4:1 F4:1 G4:2 E4:2 C4:2',
      'E4:2 D4:5 E4:1 E4:1 D4:1 C4:4 E4:2 G4:2 G4:1 F4:5 E4:1 F4:1 G4:2 E4:2',
      'C4:2 D4:2 C4:5'
    ].join(' ')
  },
  {
    id: 'auld-lang-syne',
    name: 'Auld Lang Syne',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 0, F4: 1, G4: 2, A4: 2, C5: 3, D5: 4, F5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'F:1 F:4 C7:4 F:4 B:4 F:4 C7:4 B:2 C7:2 F:4 F:4 C7:4 F:4 B:4 F:4 C7:4 B:2 C7:2 F:3'
    },
    text: [
      'Should auld ac- quain- tance be for- got | and nev- er brought to mind? | Should auld ac- quain- tance be for- got | and days of auld lang syne? | For auld _ lang _ syne, my dear, | for auld _ lang _ syne, | we’ll take a cup of kind- ness yet | for auld _ lang _ syne.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'C4:1 F4:1.5 F4:0.5 F4:1 A4:1 G4:1.5 F4:0.5 G4:1.5 A4:0.5 F4:0.5 F4:1.5 A4:1 C5:1 D5:3',
      'F5:1 C5:1.5 A4:0.5 A4:1 F4:1 G4:1.5 F4:0.5 G4:1.5 A4:0.5 F4:1.5 D4:0.5 D4:1 C4:1 F4:3',
      'D5:1 C5:0.5 A4:1.5 A4:1.5 F4:0.5 G4:1.5 F4:0.5 G4:1.5 A4:0.5 C5:0.5 A4:1.5 A4:1.5 C5:0.5 D5:3.5',
      'F5:0.5 C5:1 A4:1 A4:1 F4:1 G4:1.5 F4:0.5 G4:1.5 A4:0.5 F4:0.5 D4:1.5 D4:1.5 C4:0.5 F4:3'
    ].join(' ')
  },
  {
    id: 'loreley',
    name: 'Die Loreley',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 2,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 1, 'F#4': 1, G4: 2, A4: 3, H4: 4, C5: 4, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'C:1 C:6 G7:6 C:3 G7:3 C:6 C:6 G7:6 C:3 G7:3 C:6 G:6 G:3 D7:3 G:3 D7:3 G7:6 C:6 C:3 G7:3 C:3 G7:3 C:5'
    },
    text: [
      'Ich weiß nicht, was soll es be- deu- ten, | dass ich so trau- _ rig bin; | ein Mär- _ chen aus al- ten Zei- ten, | das kommt mir nicht aus dem Sinn. | Die Luft _ ist kühl und es dun- kelt, | und ru- hig fließt _ der Rhein; | der Gip- _ fel des Ber- ges fun- _ kelt | im A- bend- son- _ nen- schein.',
      'Die schöns- _ te Jung- _ frau sit- zet | dort o- ben wun- _ der- bar; | ihr gold- _ nes Ge- schmei- de blit- zet, | sie kämmt ihr gol- de- nes Haar. | Sie kämmt es mit gol- de- nem Kam- me | und singt ein Lied _ da- bei; | das hat _ ei- ne wun- der- sa- _ me, | ge- wal- ti- ge Me- lo- dei.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'G4:1 G4:1.5 A4:0.5 G4:1 C5:1 H4:1 A4:1 G4:3 F4:2 F4:1 E4:2 E4:1 D4:1 C4:1',
      'D4:1 E4:5 G4:1 G4:1.5 A4:0.5 G4:1 C5:1 H4:1 A4:1 G4:3 F4:2 F4:1 E4:2 E4:1',
      'G4:1 F4:1 D4:1 C4:5 E4:1 D4:1.5 E4:0.5 D4:1 G4:1 D4:1 G4:1 H4:3 A4:2 A4:1',
      'G4:2 G4:1 F#4:1 G4:1 A4:1 G4:5 G4:1 G4:1.5 A4:0.5 G4:1 C5:1 H4:1 A4:1 G4:2',
      'E5:1 D5:2 D5:1 C5:2 C5:1 H4:1 A4:1 H4:1 C5:5'
    ].join(' ')
  },
  {
    id: 'laendern',
    name: 'Von fremden Ländern',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 96,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, 'F#4': 0, G4: 0, A4: 0, H4: 1, C5: 1, D5: 2, E5: 3, 'F#5': 4, G5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 0 },
    linke: [
      'G3+H3:0.5 D4:0.5 G4:0.5 C#3+B3:0.5 E4:0.5 G4:0.5 D3+A3:0.5 D4:0.5 F#4:0.5 F#3+C4:0.5 D4:0.5 A4:0.5',
      'G3+H3:0.5 D4:0.5 G4:0.5 C#3+B3:0.5 E4:0.5 G4:0.5 D3+A3:0.5 D4:0.5 F#4:0.5 F#3+C4:0.5 D4:0.5 A4:0.5',
      'G3+H3:0.5 D4:0.5 G4:0.5 H2+G3:0.5 D4:0.5 G4:0.5 C3:0.5 E4:0.5 G4:0.5 E3+G3:0.5 C4:0.5 G4:0.5',
      'D3+G3:0.5 C4:0.5 G4:0.5 D3+F#3:0.5 C4:0.5 F#4:0.5 G2+D3:0.5 H3:0.5 G4:0.5 G3:0.5 H3:0.5 G4:0.5',
      'E3+G4:0.5 H3:0.5 E4:0.5 A2+A4:0.5 A3:0.5 E4:0.5 D3+F#4:0.5 A3:0.5 C3+D4:0.5 H2+G4:0.5 G3:0.5 D4:0.5',
      'C3+E4:0.5 G3:0.5 C4:0.5 F#2+E4:0.5 F#3:0.5 C4:0.5 H2+D#4:0.5 F#3:0.5 A2+H3:0.5 G2+D4:0.5 G3:0.5 H3:0.5',
      'C3:0.5 G3:0.5 C4:0.5 C3+D3:0.5 A3:0.5 D4:0.5 H2+D3:0.5 G3:0.5 A2+D4:0.5 G2:0.5 A3:0.5 D4:0.5',
      'G3+H3:0.5 D4:0.5 G4:0.5 C#3+B3:0.5 E4:0.5 G4:0.5 D3+A3:0.5 D4:0.5 F#4:0.5 F#3+C4:0.5 D4:0.5 A4:0.5',
      'G3+H3:0.5 D4:0.5 G4:0.5 C#3+B3:0.5 E4:0.5 G4:0.5 D3+A3:0.5 D4:0.5 F#4:0.5 F#3+C4:0.5 D4:0.5 A4:0.5',
      'G3+H3:0.5 D4:0.5 G4:0.5 H2+G3:0.5 D4:0.5 G4:0.5 C3:0.5 E4:0.5 G4:0.5 E3+G3:0.5 C4:0.5 G4:0.5',
      'D3+G3:0.5 C4:0.5 G4:0.5 D3+F#3:0.5 C4:0.5 F#4:0.5 G2+D3:0.5 H3:0.5 G4:0.5 P:0.5 H3:0.5 G4:0.5'
    ].join(' '),
    melodie: [
      'H4:1.5 G5:1.5@5=3 F#5:1.125 E5:0.375 D5:1.5 H4:1.5 G5:1.5@5=3 F#5:1.125 E5:0.375 D5:1.5 H4:1.5 G5:1.5',
      'E5:1.125 D5:0.375 C5:1.5 A4:1.5 D5:1.5 H4:3 H4:1.5 C5:1.5@5=2 A4:1.5 H4:1.5 G4:1.5 A4:1.5@5=1',
      'F#4:1.5 G4:1.5@5=1 E4:1.5 F#4:1.5@5=1 G4:1.125 A4:0.375@5=1 H4:1.125@5=0 C5:0.375 D5:1.5 G5:1.5@5=3 F#5:1.125 E5:0.375',
      'D5:1.5 H4:1.5 G5:1.5@5=3 F#5:1.125 E5:0.375 D5:1.5 H4:1.5 G5:1.5 E5:1.125 D5:0.375 C5:1.5 A4:1.5',
      'D5:1.5 H4:3'
    ].join(' ')
  },
  {
    id: 'musette',
    name: 'Musette D-Dur',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 66,
    einzaehlen: 4,
    zuordnung: {
      5: { A3: 0, 'C#4': 0, D4: 0, E4: 0, 'F#4': 0, G4: 0, 'G#4': 0, A4: 1, H4: 1, 'C#5': 1, D5: 2, 'D#5': 2, E5: 3, 'F#5': 4, G5: 4, 'G#5': 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 F#3:0.25 G3:0.25 A3:0.5 G3:0.5',
      'F#3:0.5 E3:0.5 A3:0.5 F#3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5 D3:0.5',
      'D3:0.5 F#3:0.25 G3:0.25 A3:0.5 G3:0.5 F#3:0.5 E3:0.5 A3:0.5 D3:1 A2:0.5 A3:0.5 A2:0.5',
      'A3:0.5 A2:0.5 A3:0.5 A2:0.5 A3:0.5 A2:0.5 A3:0.5 A2:0.5 A3:0.5 A2:0.5 A3:0.5 E3:0.5',
      'E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5',
      'E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 E3:0.5 D3:0.5 C#3:0.5',
      'D3:0.5 E3:1 A2:0.5 D3:0.5 C#3:0.25 D3:0.25 E3:0.5 A2:1'
    ].join(' '),
    melodie: [
      'A5:1 G5:0.25@5=3 F#5:0.25 E5:0.25 D5:0.25 A5:1 G5:0.25@5=3 F#5:0.25 E5:0.25 D5:0.25 F#4:0.25 G4:0.25@5=1',
      'A4:0.5@5=2 G4:0.5 F#4:0.5@5=1 E4:0.5 A4:0.5@5=2 F#4:0.5@5=1 D4:0.5 A5:1 G5:0.25@5=3 F#5:0.25 E5:0.25 D5:0.25',
      'A5:1 G5:0.25@5=3 F#5:0.25 E5:0.25 D5:0.25 F#4:0.25 G4:0.25@5=1 A4:0.5@5=2 G4:0.5 F#4:0.5@5=1 E4:0.5 A4:0.5',
      'D4:1 C#5:0.25 D5:0.25 E5:0.5 C#5:0.25 D5:0.25 E5:0.5 A5:0.5 E5:0.5 E5:1 A5:0.5 E5:0.5',
      'A5:0.5 E5:0.5 D5:0.25 C#5:0.25@5=0 H4:0.25 A4:0.25@5=0 H4:0.5 E4:0.5 E5:0.5 D#5:0.5 E4:0.5 D5:1',
      'C#5:0.5 A5:0.5 G#5:0.5@5=3 E5:0.5@5=2 D#5:0.5@5=1 E4:0.5 D5:1 C#5:0.5 A5:0.5@5=3 G#5:0.5 E5:0.25 D#5:0.25',
      'C#5:0.25 D#5:0.25 E5:0.25 D#5:0.25 C#5:0.25 D#5:0.25 E5:0.5 G#4:0.5 A4:0.5 D5:0.5 C#5:0.25 D5:0.25',
      'E5:0.5 A4:0.5@5=2 D4:0.5@5=1 C#4:0.25 D4:0.25@5=1 E4:0.5@5=2 A3:1'
    ].join(' ')
  },
  {
    id: 'altfranz',
    name: 'Altfranzösisches Lied',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 60,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, G4: 0, A4: 1, B4: 1, C5: 2, D5: 3, 'D#5': 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'P:0.5 G3+B3:0.5 C4:0.5 D4:0.5 C4:0.5 B3:1 G3:1 D#4:1 C4:1 B3:1 G3:1 D#4:1',
      'C4:1 B3:1 G3:1 F#3+C4:1 D3:1 G3+B3:1 G2:1 G3+B3:0.5 C4:0.5 D4:0.5 C4:0.5 B3:1',
      'G3:1 D#4:1 C4:1 B3:1 G3:1 D#4:1 C4:1 B3:1 G3:1 F#3+C4:1 D3:1 G3+B3:2',
      'C3:0.5 G3:0.5 C4:0.5 D#4:0.5 G2:0.5 G3:0.5 C4:0.5 D#4:0.5 C3:0.5 G3:0.5 C4:0.5 D#4:0.5',
      'D3:0.5 A3:0.5 C4:0.5 F#4:0.5 G3+B3:0.5 D4:0.5 G4:0.5 P:0.5 C4+D#4+G4:2 D4+G4:1 P:1 D4:1',
      'D3:1 G3+B3:0.5 C4:0.5 D4:0.5 C4:0.5 B3:1 G3:1 D#4:1 C4:1 B3:1 G3:1 D#4:1',
      'C4:1 B3:1 G3:1 C3+G3:1 D3+F#3:1 G2+D3:1.5'
    ].join(' '),
    melodie: [
      'D4:0.5 G4:0.5@5=1 A4:0.5@5=0 B4:0.5 C5:0.5 D5:1.5 D5:0.5 C5:0.5 D5:0.5 D#5:0.5 C5:0.5 D5:1.5',
      'D5:0.5 C5:0.5 D5:0.5 D#5:0.5 C5:0.5 D5:0.5 D#5:0.25 D5:0.25 C5:0.5 B4:0.5 A4:1.75@5=0 G4:0.25@5=1',
      'G4:1.5@5=1 D4:0.5 G4:0.5@5=1 A4:0.5@5=0 B4:0.5 C5:0.5 D5:1.5 D5:0.5 C5:0.5 D5:0.5 D#5:0.5 C5:0.5',
      'D5:1.5 D5:0.5 C5:0.5 D5:0.5 D#5:0.5 C5:0.5 D5:0.5 D#5:0.25 D5:0.25 C5:0.5 B4:0.5@5=0 A4:1.75',
      'G4:0.25 G4:2 G4:1 G4:0.5 A4:0.5@5=2 B4:1.5 B4:0.5 C5:1 C5:1 A4:1.5 A4:0.5 D5:1.5',
      'D5:0.5 D#5:0.5 F5:0.25@5=3 D#5:0.25 D5:0.5 C5:0.5 B4:1@5=0 A4:0.5 G4:0.5 A4:1.5 D4:0.5 G4:0.5@5=1',
      'A4:0.5@5=0 B4:0.5 C5:0.5 D5:1.5 D5:0.5 C5:0.5 D5:0.5 D#5:0.5 C5:0.5 D5:1.5 D5:0.5 C5:0.5',
      'D5:0.5 D#5:0.5 C5:0.5 D5:0.5 D#5:0.25 D5:0.25 C5:0.5 B4:0.5 A4:1.75@5=2 G4:0.25 G4:1.5'
    ].join(' ')
  },
  {
    id: 'chopin4',
    name: 'Prélude Nr. 4 von Chopin',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 56,
    einzaehlen: 3,
    zuordnung: {
      5: { A3: 0, B3: 0, 'C#4': 0, D4: 0, E4: 1, F4: 1, 'F#4': 1, G4: 2, 'G#4': 2, A4: 3, B4: 4, C5: 4, 'C#5': 4, D5: 4, E5: 4, F5: 4, B5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 1 },
    linke: [
      'P:1 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 E3+G3+D4:0.5 E3+G3+D4:0.5 E3+G3+D4:0.5',
      'E3+G3+D4:0.5 E3+G3+C#4:0.5 E3+G3+C#4:0.5 E3+G3+C#4:0.5 E3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+G3+C4:0.5 D#3+G3+C4:0.5 D#3+F#3+C4:0.5',
      'D#3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F3+C4:0.5 D3+F3+C4:0.5 D3+F3+H3:0.5 D3+F3+H3:0.5 D3+F3+B3:0.5 D3+F3+B3:0.5 D3+F3+B3:0.5',
      'D3+F3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 D3+E3+B3:0.5 C#3+E3+B3:0.5 C#3+E3+B3:0.5 C#3+E3+B3:0.5',
      'C#3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+E3+B3:0.5 C3+D#3+B3:0.5 C3+D#3+B3:0.5 C3+D#3+B3:0.5',
      'C3+D#3+B3:0.5 C3+D#3+A3:0.5 C3+D#3+A3:0.5 C3+D#3+A3:0.5 C3+D#3+A3:0.5 B2+D3+A3:0.5 B2+D3+A3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5',
      'B2+D3+G3:0.5 A2+D3+G3:0.5 A2+D3+G3:0.5 A2+C#3+G3:0.5 A2+C#3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 A2+C#3+G3:0.5 A2+C#3+G3:0.5 A2+C#3+G3:0.5',
      'A2+C#3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 A2+C#3+G3:1 P:3 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5',
      'F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 E3+G3+D4:0.5 E3+G3+D4:0.5 E3+G3+D4:0.5 E3+G3+D4:0.5 D#3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+G3+C#4:0.5 D#3+F#3+C#4:0.5',
      'D#3+F#3+C#4:0.5 D#3+F#3+C4:0.5 D#3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F#3+C4:0.5 D3+F3+C4:0.5 D3+F3+C4:0.5 D3+F3+H3:0.5 D3+F3+H3:0.5 H2+D3+G#3:0.5',
      'H2+D3+G#3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 A2:0.5 G3+B3+E4:0.5 G3+B3+E4:0.5 G3+B3+E4:0.5 F3+C#4+E4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 F3+A3+D4:0.5 G3+B3+D4:0.5',
      'G3+B3+D4:0.5 G2:0.5 D3+E3+B3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 B2+D3+G3:0.5',
      'B2+D3+G3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 A2+D3+A3:0.5 A2+C#3+A3:0.5 A2+C#3+A3:0.5 A2+C#3+G3:0.5 A2+C#3+G3:0.5 B2+F3:0.5',
      'B2+F3:0.5 B2+F3:0.5 B2+F3:0.5 B2+G#3:0.5 B2+G#3:0.5 B2+D3+G3:0.5 B2+D3+G3:0.5 A2+D3+G3:0.5 A2+D3+G3:0.5 A2+D3+F#3:0.5 A2+D3+F#3:0.5 A2+D3+F3:0.5',
      'A2+D3+F3:0.5 A2+D3+F3:0.5 A2+D3+F3:0.5 G#2+B2+F3:2 P:2 A2+D3+E3:2 A2+C#3+E3:2 D3+F3+A3:3'
    ].join(' '),
    melodie: [
      'A3:0.75 A4:0.25 A4:3 B4:1 A4:3 B4:1 A4:3 B4:1 A4:3 G#4:1 G4:3@5=1 A4:1',
      'G4:3 A4:1 G4:3 A4:0.75 G4:0.25 G4:3 F#4:2 G4:0.5 A4:0.5 C5:0.5 B4:0.5@5=3 D4:0.5',
      'G4:0.5 E4:3 G4:1 E4:3 G4:1 F4:0.5 E4:0.5@5=0 B3:0.5@5=1 A3:0.5 C#4:0.5@5=1 E4:0.5@5=2 C5:0.333',
      'B4:0.334@5=3 A4:0.333@5=2 A4:3@5=2 B4:1 A4:3 B4:1 A4:3 B4:1 A4:0.75 G#4:0.25 G#4:1 F5:1',
      'E5:0.75@5=3 D5:0.25 D5:0.5 C#5:0.5@5=3 B5:0.5 C#5:0.5@5=2 C#5:0.5@5=2 D5:0.5@5=3 F5:0.5 A4:0.5 C5:0.5 B4:0.5@5=3',
      'D5:0.333 D4:0.334 G4:0.333 E4:1.5 G4:0.5 E4:3 G4:1 E4:3.75 D4:0.25 D4:3 E4:1 D4:3',
      'E4:1@5=2 D4:4@5=1 D4:2@5=1 C#4:2 D4:3@5=1'
    ].join(' ')
  },
  {
    id: 'traeumerei',
    name: 'Träumerei',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 56,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 0, F4: 1, G4: 1, A4: 2, B4: 2, C5: 3, D5: 3, 'D#5': 3, E5: 3, F5: 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 1 },
    linke: [
      'P:1 F2:1 C3+A3:4 B2+F3+D4:2 C4:0.5 B3:0.5 C3+A3:1 C3+B3:0.5 A3:0.5 G3:1 A2+F3:0.5 C3+G3:0.5',
      'F3+A3:1 C3+G3:0.5 D3:0.5 C3:0.5 B2:0.5 G2:0.5 A2:0.5 F2:1 C3+A3:4 C#3+E4:3 D3+D4:1.5 F3+C4:0.5',
      'G3:1.5 A3+C4:0.5 G3+H3:0.5 G4:0.5 A3:0.5 H3:0.5 C3+C4:0.5 D3:0.5 P:1 F2:1 C3+A3:4 B2+F3+D4:2',
      'C4:0.5 B3:0.5 C3+A3:1 C3+B3:0.5 A3:0.5 G3:1 A2+F3:0.5 C3+G3:0.5 F3+A3:1 C3+G3:0.5 D3:0.5 C3:0.5',
      'B2:0.5 G2:0.5 A2:0.5 F2:1 C3+A3:4 G2+H2+H3:3 C3+A3+C4:1 C3+B3:0.5 A3:0.5 G3:1 B2+G3:0.5 D3+A3:0.5',
      'G3+B3:1 C3+G3:0.5 C3:0.5 F2:1'
    ].join(' '),
    melodie: [
      'C4:1 F4:2.5 E4:0.5 F4:0.5 A4:0.5 C5:0.5 F5:0.5 F5:2 E5:0.5 D5:0.5@5=2 C5:0.5@5=1 F5:0.5',
      'G4:0.5@5=0 A4:0.5@5=1 B4:0.5 D5:0.5 F4:0.5@5=0 G4:0.5 A4:0.5 C5:0.5 G4:2 C4:1 F4:2.5 E4:0.5',
      'F4:0.5 A4:0.5 C5:0.5 A5:0.5 A5:1.5 G5:0.5@5=3 F5:0.5 E5:0.5@5=2 F5:0.5@5=3 A5:0.5 D5:0.5 F5:0.5',
      'E5:1.5 D#5:0.5@5=2 D5:1@5=1 E5:1 E4:1@5=1 C4:1 F4:2.5 E4:0.5 F4:0.5 A4:0.5 C5:0.5 F5:0.5',
      'F5:2 E5:0.5 D5:0.5@5=2 C5:0.5@5=1 F5:0.5 G4:0.5@5=0 A4:0.5@5=1 B4:0.5 D5:0.5 F4:0.5@5=0 G4:0.5 A4:0.5',
      'C5:0.5 G4:2 C4:1 F4:2.5 E4:0.5 F4:0.5 A4:0.5 C5:0.5 A5:0.5 A5:1.5 G5:0.5@5=3 F5:1',
      'C5:0.5 F5:0.5 G4:0.5@5=0 A4:0.5@5=1 B4:0.5 D5:0.5 G4:0.5@5=0 A4:0.5@5=1 B4:0.5 D5:0.5 D4:0.5 E4:0.5@5=1',
      'F4:1@5=2'
    ].join(' ')
  },
  {
    id: 'turca',
    name: 'Türkischer Marsch',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 4,
    zuordnung: {
      5: { 'G#3': 0, A3: 0, H3: 0, C4: 1, D4: 1, 'D#4': 1, E4: 2, F4: 2, 'F#4': 2, G4: 2, 'G#4': 2, A4: 3, H4: 4, C5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'P:1 A2:0.5 C3+E3:0.5 C3+E3:0.5 C3+E3:0.5 A2:0.5 C3+E3:0.5 C3+E3:0.5 C3+E3:0.5 A2:0.5 C3+E3:0.5 A2:0.5',
      'C3+E3:0.5 A2:0.5 C3+E3:0.5 C3+E3:0.5 C3+E3:0.5 E2:0.5 H2+E3:0.5 H2+E3:0.5 H2+E3:0.5 E2:0.5 H2+E3:0.5 H2+E3:0.5',
      'H2+E3:0.5 E2:0.5 H2+E3:0.5 H2:0.5 H2:0.5 E2:1 P:1 C2:0.5 C3:0.5 E2:0.5 E3:0.5 G2:1',
      'P:1 C2:0.5 C3:0.5 E2:0.5 E3:0.5 G2:1 P:1 A2:0.5 A2:0.5 C2:0.5 C3:0.5 E2:1',
      'P:1 A2:0.5 A2:0.5 C2:0.5 C3:0.5 E2:1 P:1 A2:0.5 C3+E3:0.5 C3+E3:0.5 C3+E3:0.5 A2:0.5',
      'C3+E3:0.5 C3+E3:0.5 C3+E3:0.5 A2:0.5 C3+E3:0.5 A2:0.5 C3+E3:0.5 F2:0.5 A2+D#3:0.5 A2+D#3:0.5 A2+D#3:0.5 E2:0.5',
      'A2+E3:0.5 D2:0.5 F2+H2:0.5 C2:0.5 E2+A2:0.5 D2:0.5 F2+H2:0.5 E2+A2:0.5 E2+A2:0.5 E2+G#2:0.5 E2+G#2:0.5 A2:0.917',
      'P:0.083'
    ].join(' '),
    melodie: [
      'H3:0.25@5=2 A3:0.25@5=1 G#3:0.25 A3:0.25@5=1 C4:1@5=2 D4:0.25@5=3 C4:0.25 H3:0.25 C4:0.25 E4:1 F4:0.25@5=3 E4:0.25',
      'D#4:0.25 E4:0.25 H4:0.25 A4:0.25 G#4:0.25 A4:0.25 H4:0.25 A4:0.25 G#4:0.25 A4:0.25 C5:1 A4:0.5',
      'C5:0.5 H4:0.5@5=3 A4:0.5@5=2 G4:0.5@5=1 A4:0.5 H4:0.5 A4:0.5 G4:0.5 A4:0.5 H4:0.5 A4:0.5 G4:0.5',
      'F#4:0.5@5=1 E4:1@5=0 E4:0.5@5=0 F4:0.5@5=1 G4:0.5 G4:0.5 A4:0.25 G4:0.25 F4:0.25@5=1 E4:0.25 D4:1 E4:0.5',
      'F4:0.5@5=1 G4:0.5 G4:0.5 A4:0.25 G4:0.25 F4:0.25@5=1 E4:0.25 D4:1 C4:0.5@5=0 D4:0.5 E4:0.5 E4:0.5',
      'F4:0.25@5=4 E4:0.25@5=3 D4:0.25@5=2 C4:0.25 H3:1 C4:0.5 D4:0.5@5=2 E4:0.5@5=3 E4:0.5@5=3 F4:0.25@5=4 E4:0.25@5=3 D4:0.25@5=2',
      'C4:0.25 H3:1 H3:0.25 A3:0.25@5=1 G#3:0.25 A3:0.25@5=1 C4:1@5=2 D4:0.25@5=3 C4:0.25 H3:0.25 C4:0.25 E4:1',
      'F4:0.25@5=3 E4:0.25 D#4:0.25 E4:0.25 H4:0.25 A4:0.25 G#4:0.25 A4:0.25 H4:0.25 A4:0.25 G#4:0.25 A4:0.25',
      'C5:1 A4:0.5@5=2 H4:0.5@5=3 C5:0.5 H4:0.5@5=3 A4:0.5@5=2 G#4:0.5@5=1 A4:0.5 E4:0.5@5=1 F4:0.5 D4:0.5 C4:1@5=0',
      'H3:1@5=1 A3:1'
    ].join(' ')
  },
  {
    id: 'walzer15',
    name: 'Walzer von Brahms',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 3,
    zuordnung: {
      5: { 'G#4': 0, B4: 0, C5: 1, 'C#5': 1, D5: 1, 'D#5': 2, F5: 3, G5: 4, 'G#5': 4, B5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 0 },
    linke: [
      'G#2:1 D#3+G#3+C4:1 C3+D#3+G#3:1 G#2:1 D#3+G#3+C4:1 C3+D#3+G#3:1 G#2:1 C#3+F3+C#4:1 F3+G#3:1 G#2:1 D#3+G#3+C4:1 C3+D#3+G#3:1',
      'F2:1 F3+G#3+C4:1 G#2+D#3+C4:1 F2:1 F3+G#3+C4:1 G#2+D#3+C4:1 D#3:1 D#3+G3+C4:1 G2+F3+H3:1 C3:1 D#3+G3+C4:1 C3+D#3+G3:1',
      'D#3:1 D#3+G3+C#4:1 D#3+G3:1 G#2:1 D#3+G#3+C4:1 D#3+G#3:1 G#2:1 G#3+C4+F#4:1 G#3+C4:1 C#3:1 G#3+C#4+F4:1 G#3+C#4:1',
      'B2:1 G#3+D4+F4:1 F3+B3+D4:1 D#3:1 D#3+B3+C#4:1 D#3+B3+D#4:1 G#2:1 D#3+G#3+C4:1 C3+D#3+G#3:1 G#2:1 D#3+G#3+C4:1 C3+D#3+G#3:1',
      'G#2:1 C#3+F3+C#4:1 F3+G#3:1 G#2:1 D#3+G#3+C4:1 C3+D#3+G#3:1 F2:1 F3+G#3+C4:1 G#2+D#3+C4:1 F2:1 F3+G#3+C4:1 G#2+D#3+C4:1'
    ].join(' '),
    melodie: [
      'C5:1.5 G#4:0.5 G#4:0.5 C5:0.5 C5:1.5 G#4:0.5 G#4:0.5 C5:0.5 C#5:0.5@5=2 D#5:0.25@5=3 C#5:0.25@5=2 C5:1',
      'B4:1 C5:1.5 G#4:0.5 G#4:0.5 D#5:0.5 F5:1.5 C5:0.5 C5:0.5 D#5:0.5 F5:1.5 C5:0.5 C5:0.5',
      'D#5:0.5 G5:0.5 F5:0.5 D#5:1 D5:1 D#5:1.5 C5:0.5 C5:0.5 D#5:0.5 D#5:1.5 B4:0.5 B4:0.5',
      'D#5:0.5 D#5:1.5 C5:0.5 C5:0.5 D#5:0.5 G#5:1.5 D#5:0.5 D#5:0.5 G#5:0.5 G#5:1.5 F5:0.5@5=2 F5:0.5@5=2',
      'G#5:0.5@5=3 B5:1.5 F5:0.5 F5:0.5 G#5:0.5 G#5:0.5 G5:0.5@5=2 F5:1 D#5:1 C5:1.5 G#4:0.5 G#4:0.5',
      'C5:0.5 C5:1.5 G#4:0.5 G#4:0.5 C5:0.5 C#5:0.5@5=2 D#5:0.25@5=3 C#5:0.25@5=2 C5:1 B4:1 C5:1.5 G#4:0.5',
      'G#4:0.5 D#5:0.5 F5:1.5 C5:0.5 C5:0.5 D#5:0.5 F5:1.5 C5:0.5 C5:0.5 D#5:0.5'
    ].join(' ')
  },
  {
    id: 'nachtmusik',
    name: 'Eine kleine Nachtmusik',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 112,
    einzaehlen: 4,
    zuordnung: {
      5: { A3: 0, H3: 0, C4: 1, D4: 1, E4: 1, F4: 1, G4: 1, A4: 1, H4: 1, C5: 2, D5: 3, E5: 3, F5: 4, G5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0, pedal: false },
    linke: [
      'C3:1 P:0.5 G2:0.5 C3:1 P:0.5 G2:0.5 C3:0.5 G2:0.5 C3:0.5 E3:0.5 G3:1 P:1',
      'F3:1 P:0.5 D3:0.5 F3:1 P:0.5 D3:0.5 F3:0.5 D3:0.5 H2:0.5 D3:0.5 G2:1 P:1',
      'C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5',
      'C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5',
      'C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 C3:0.5 D3:0.5 D3:0.5',
      'E3:0.5 E3:0.5 H2:0.5 H2:0.5 C3:0.5 C3:0.5 D3:0.5 D3:0.5 E3:1 P:5 G2:2 A2:2',
      'F2:1 F2:1 G2:1 G2:1 E2:0.5 P:0.5 G2:0.5 P:0.5 C3:1 P:5 G2:2 A2:2',
      'F2:1 F2:1 G2:1 G2:1 C3:0.5 C3:0.5 C3:0.5 C3:0.5 P:2'
    ].join(' '),
    melodie: [
      'C5:1.5 G4:0.5 C5:1.5 G4:0.5 C5:0.5 G4:0.5 C5:0.5 E5:0.5 G5:2 F5:1.5@5=3 D5:0.5@5=2 F5:1.5',
      'D5:0.5 F5:0.5 D5:0.5 H4:0.5 D5:0.5 G4:2 C5:1 C5:1.5 E5:0.5@5=4 D5:0.5 C5:0.5 C5:0.5',
      'H4:0.5 H4:1.5 D5:0.5 F5:0.5 H4:0.5 D5:0.5 C5:0.5 C5:1.5 E5:0.5@5=4 D5:0.5 C5:0.5 C5:0.5',
      'H4:0.5 H4:1.5 D5:0.5 F5:0.5 H4:0.5 C5:0.5 C5:0.5 H4:0.5 A4:0.25@5=0 H4:0.25 C5:0.5 C5:0.5',
      'D5:0.5 C5:0.25@5=1 D5:0.25@5=2 E5:0.5 E5:0.5 F5:0.5 E5:0.25@5=2 F5:0.25@5=3 G5:2 G4:2 A4:2@5=2 F4:1',
      'F4:1 E4:1@5=0 E4:1@5=0 D4:1 D4:1 C4:0.5@5=2 H3:0.5@5=1 A3:0.5 H3:0.5@5=1 C4:1@5=2 D4:1@5=0 E4:2',
      'G4:2@5=2 A4:2@5=3 G4:0.5@5=2 F4:0.5 F4:0.5 F4:0.5 F4:0.5 E4:0.5@5=0 E4:0.5@5=0 E4:0.5@5=0 E4:0.5@5=0 D4:0.5',
      'D4:0.5 D4:0.5 C4:0.5@5=2 H3:0.5@5=1 A3:0.5 H3:0.5@5=1 C4:4@5=2'
    ].join(' ')
  },
  {
    id: 'entertainer',
    name: 'The Entertainer',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, 'D#4': 1, E4: 1, 'F#4': 1, G4: 1, A4: 1, H4: 1, C5: 2, D5: 3, 'D#5': 4, E5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 1, pedal: false },
    linke: [
      'G3+H3:1 C3:1 E3+G3+C4:1 G2+G3:1 G3+B3+C4:1 F2+F3:1 A3+C4:1 E2+E3:1 G3+C4:1 G2:1 E3+G3+C4:1 G2:1',
      'F3+G3+H3:1 C3:1 E3+G3+C4:1 E3+G3+C4:1 G3+H3:1 C3:1 E3+G3+C4:1 G2+G3:1 G3+B3+C4:1 F2+F3:1 A3+C4:1 E2+E3:1',
      'D#2+D#3:1 D2+D3:1 D3+A3+C4:1 D3:1 F#3+A3+C4:1 G3+H3:1 G2+G3:1 A2+A3:1 H2+H3:1 C3:1 E3+G3+C4:1 G2+G3:1',
      'G3+B3+C4:1 F2+F3:1 A3+C4:1 E2+E3:1 G3+C4:1 G2:1 E3+G3+C4:1 G2:1 F3+G3+H3:1 C3:1 E3+G3+C4:1 G3+C4+E4:1',
      'P:1 C3+C4:1 G3+C4+E4:1 B2+B3:1 G3+C4+E4:1 A2+A3:1 A3+C4+F4:1 G#2+G#3:1 G#3+C4+F4:1 G2+G3:1 G3+C4+E4:1 G2:1',
      'G3+H3:1 C3+G3+C4:1 G2+G3:1 A2+A3:1'
    ].join(' '),
    melodie: [
      'D4:0.5 D#4:0.5 E4:0.5@5=2 C5:1@5=3 E4:0.5 C5:1 E4:0.5 C5:3 C5:0.5 D5:0.5 D#5:0.5 E5:0.5@5=3',
      'C5:0.5 D5:0.5 E5:1 H4:0.5 D5:1 C5:3 D4:0.5 D#4:0.5 E4:0.5@5=2 C5:1@5=3 E4:0.5 C5:1',
      'E4:0.5 C5:3.5@5=3 A4:0.5@5=2 G4:0.5 F#4:0.5@5=0 A4:0.5 C5:0.5 E5:1 D5:0.5 C5:0.5 A4:0.5 D5:3',
      'D4:0.5 D#4:0.5 E4:0.5@5=2 C5:1@5=3 E4:0.5 C5:1 E4:0.5 C5:3 C5:0.5 D5:0.5 D#5:0.5 E5:0.5@5=3',
      'C5:0.5 D5:0.5 E5:1 H4:0.5 D5:1 C5:3 C5:0.5 D5:0.5 E5:0.5 C5:0.5 D5:0.5 E5:1',
      'C5:0.5 D5:0.5 C5:0.5 E5:0.5 C5:0.5 D5:0.5 E5:1 C5:0.5 D5:0.5 C5:0.5 E5:0.5 C5:0.5',
      'D5:0.5 E5:1 H4:0.5 D5:1 C5:3'
    ].join(' ')
  },
  {
    id: 'maple',
    name: 'Maple Leaf Rag',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { 'D#3': 0, 'G#3': 0, G4: 0, 'G#4': 0, B4: 1, H4: 2, C5: 2, 'D#5': 3, E5: 4, F5: 4, 'G#5': 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 1, pedal: false },
    linke: [
      'P:2 D#3+G#3+C4:1 D#3+G#3+C4:1 A2+A3:1 B2+B3:1 D#3+G3+C#4:1 D#3+G3+C#4:1 D#2+D#3:1 G#2+G#3:1 D#3+G#3+C4:1 D#3+G#3+C4:1 A2+A3:1',
      'B2+B3:1 D#3+G3+C#4:1 D#3+G3+C#4:1 D#2+D#3:1 E2+E3:2 D#2+D#3:1 D#2+D#3:1 E2+E3:2 D#2+D#3:1 P:1 G#2:0.5 G#2:0.5',
      'H2:0.5 G#3:0.5 G#2:0.5 G#3:0.5 H3:0.5 G#4:0.5 G#3:1 P:1 G#4:1 P:1 D4+G#4+H4:1 D4+G#4+H4:1',
      'D4+G#4+H4:1 D4+G#4+H4:1 D#4+G#4+C5:1 D#4+G#4:1 D#4+G#4+C5:1 D#4+C5:1 E4:1 E4:1 D#4+G#4:1 D#4:1 D#4:1 D#4+G4:1',
      'P:2 D3+G#3+H3:1 D3+G#3+H3:1 D3+G#3+H3:1 D3+G#3+H3:1 D#3+G#3+C4:1 D#3+G#3+C4:1 D#3+G#3+C4:1 D#3+G#3+C4:1 E3+G#3+H3:1 E3+G#3+H3:1 D#3+G#3+C4:1',
      'D#3+G#3+C4:1 D#3+G#3+C4:1 D#3+G3+C#4:1 G#3+C4:1 D#2+D#3:1'
    ].join(' '),
    melodie: [
      'D#3:1 G#3:0.5@5=1 G#4:0.5@5=2 D#5:0.5 G#4:0.5 C5:0.5 D#5:1 G4:0.5 D#5:0.5 G4:0.5 B4:0.5 D#5:3',
      'G#4:0.5 D#5:0.5 G#4:0.5 C5:0.5 D#5:1 G4:0.5 D#5:0.5 G4:0.5 B4:0.5 D#5:2 D#5:1 G#4:0.5',
      'H4:0.5 E5:1 D#5:1 D#5:1 G#4:0.5 H4:0.5 E5:1 D#5:6 G#4:0.5 H4:0.5 G#5:1 G#5:0.5',
      'H4:0.5 G#5:0.5 G#5:1 G#5:1 G#5:1 G#5:0.5 G#5:1 D#5:0.5 F5:0.5 C5:0.5 D#5:0.5 F5:1',
      'G#4:1 B4:0.5 H4:0.5 G#4:0.5 B4:0.5 C5:1 G#4:0.5 C5:0.5 G#4:0.5 B4:1 G#4:1.5 G#5:1.5',
      'G#5:1 G#5:1 G#5:0.5 G#5:1 D#5:0.5 F5:0.5 C5:0.5 D#5:0.5 F5:1 G#4:1 B4:0.5 H4:0.5',
      'G#4:0.5 B4:0.5 C5:1 G#4:0.5 C5:0.5 G#4:0.5 B4:1 G#4:2'
    ].join(' ')
  },
  {
    id: 'arabesque',
    name: 'Arabesque',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 4,
    zuordnung: {
      5: { 'G#3': 0, A3: 0, H3: 1, C4: 2, D4: 2, E4: 3, F4: 3, G4: 3, A4: 3, H4: 4, C5: 4, D5: 4, E5: 4, F5: 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 2, auftakt: 0 },
    linke: [
      'A2+C3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+D3+F3:1 A2+D3+F3:1 A2+C3+E3:1 A2+C3+E3:1 G2+C3+E3:1 G2+C3+E3:1 G2+H2+F3:1 G2+H2+F3:1',
      'G2+H2+F3:1 G2+H2+F3:1 C3+E3:0.5 P:0.5 E3:1 C3+E3:1.5 P:0.5 G#2:0.25 A2:0.25 H2:0.25 A2:0.25 G#2:0.5',
      'P:0.5 A2:0.25 H2:0.25 C3:0.25 D3:0.25 E3:0.5 P:0.5 G#2:0.25 A2:0.25 H2:0.25 A2:0.25 G#2:0.5',
      'P:0.5 A2:0.25 H2:0.25 C3:0.25 D3:0.25 E3:0.5 P:0.5 C#3:0.25 D3:0.25 E3:0.25 D3:0.25 C#3:0.5',
      'P:0.5 D3:0.25 E3:0.25 F3:0.25 G3:0.25 A3:0.5 G3:0.5 F3:0.5 E3:0.5 D3:0.5 D#3:0.5 E3:0.5',
      'D3:0.5 C3:0.5 H2:0.5 A2+C3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+D3+F3:1 A2+D3+F3:1 A2+C3+E3:1 A2+C3+E3:1 A2+D3+E3:1',
      'A2+D3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+D3+E3:1 A2+D3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+C3+E3:1 A2+D3+F3:1 A2+D3+F3:1 A2+C3+E3:1',
      'A2+C3+E3:1 A2+D3+F3:1 A2+D3+F3:1 E3:0.25 D3:0.25 C3:0.25 H2:0.25 A2:0.5 P:0.5 A2+E3:2'
    ].join(' '),
    melodie: [
      'A3:0.25 H3:0.25 C4:0.25 H3:0.25 A3:1 A3:0.25 H3:0.25 C4:0.25 D4:0.25@5=3 E4:1@5=4 D4:0.25 E4:0.25',
      'F4:0.25@5=4 G4:0.25@5=2 A4:1 A4:0.25 H4:0.25 C5:0.25@5=2 D5:0.25@5=3 E5:1.5 E4:0.5 E4:0.5 F4:0.5@5=4 D4:1',
      'D4:1.5 G4:0.5 D4:0.5 E4:0.5 C4:1 E4:1 C4:1 C5:1 E4:1.5 H3:0.5 C4:1.5 A3:0.5',
      'E4:1.5 H3:0.5 C4:1.5 A3:0.5 A4:1.5 E4:0.5@5=2 F4:1.5@5=4 E4:0.5 D4:0.5 C4:0.5@5=3 H3:0.5@5=2 A3:0.5@5=1',
      'G#3:1 E4:1 A3:0.25 H3:0.25 C4:0.25 H3:0.25 A3:1 A3:0.25 H3:0.25 C4:0.25 D4:0.25@5=3 E4:1@5=4',
      'D4:0.25 E4:0.25 F4:0.25@5=4 G4:0.25@5=2 A4:1 A4:0.25 H4:0.25 C5:0.25@5=2 D5:0.25@5=3 E5:1.5 H3:0.5 H3:0.5',
      'C4:0.5 A3:1 E4:1.5 H3:0.5 H3:0.5 C4:0.5 A3:2 A3:0.25 H3:0.25 C4:0.25 H3:0.25 A3:1',
      'D4:0.25 E4:0.25 F4:0.25@5=4 G4:0.25@5=1 A4:1@5=2 A4:0.25@5=2 H4:0.25@5=3 C5:0.25 H4:0.25@5=3 A4:1@5=2 D5:0.25@5=3 E5:0.25',
      'F5:0.25@5=2 G5:0.25@5=3 A5:1 E4:0.25 D4:0.25@5=1 C4:0.25 H3:0.25 A3:1 A4:2'
    ].join(' ')
  },
  {
    id: 'gymno',
    name: 'Gymnopédie Nr. 1',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 72,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, F4: 0, 'F#4': 0, A4: 0, H4: 0, C5: 1, 'C#5': 1, D5: 2, E5: 3, F5: 3, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 2 },
    linke: [
      'H3+D4+F#4:2 D3:1 A3+C#4+F#4:2 G2:1 H3+D4+F#4:2 D3:1 A3+C#4+F#4:2 G2:1 H3+D4:2 D3:1 A3+C#4:2 G2:1',
      'H3+D4:2 D3:1 A3+C#4:2 G2:1 H3+D4+F#4:2 D3:1 A3+C#4+F#4:2 G2:1 H3+D4+F#4:2 D3:1 A3+C#4+F#4:2 F#2:1',
      'A3+C#4+F#4:2 H2:1 H3+D4+F#4:2 E3:1 G3+H3:2 E3:1 G3+H3+D4:2 D3:1 F3+A3+D4:2 A2:1 A3+C4+E4:2 D3:1',
      'G3+H3+E4:2 D3:1 D3+H3+E4:2 D3:1 C3+A3+D4:2 D3:1 C3+A3+D4:2 D3:1 A3+C4+F4:2 D3:1 A3+C4+E4:2 D3:1',
      'D3+H3+E4:2 D3:1 C3+A3+D4:2 D3:1 C3+A3+D4:2 E3:1 H3+E4+G4:2 F#2:1 A3+C#4+F#4:2 H2:1 H3+D4+F#4:2 E3:1',
      'C#4+E4+A4:2 E3:1 A3+C#4+F#4:2 E3:1 H2+A3+D4:1 E3+H3+D4:1 A2+E4+A4:3 A2+F#4+A4:3 E3:1 H3+E4+G4:2 E3:1 A3+D4+F4:2',
      'E3:1 A3+C4+F4:2 E3:1 C4+E4+A4:2 E3:1 A3+C4+F4:2 E3:1 H2+A3+D4:1 E3+H3+D4:1 A2+E4+A4:3 A2+F4+A4:3'
    ].join(' '),
    melodie: [
      'F#5:1 A5:1 G5:1@5=3 F#5:1@5=2 C#5:1 H4:1 C#5:1 D5:1 A4:3@5=1 F#4:13 F#5:1 A5:1',
      'G5:1@5=3 F#5:1@5=2 C#5:1 H4:1 C#5:1 D5:1 A4:3 C#5:3 F#5:3 E4:9 A4:1@5=1 H4:1',
      'C5:1 E5:1 D5:1 H4:1 D5:1 C5:1 H4:1 D5:5 D5:1 E5:1 F5:1@5=4 G5:1@5=3',
      'A5:1 C5:1 D5:1 E5:1 D5:1 H4:1 D5:5 D5:1 G5:3 F#5:3 H4:1@5=1 A4:1',
      'H4:1@5=1 C#5:1@5=2 D5:1@5=3 E5:1@5=4 C#5:1 D5:1 E5:1 F#4:3 C5:3 D5:3 G5:3 F5:3',
      'H4:1 C5:1 F5:1@5=4 E5:1 D5:1 C5:1 E5:1 D5:1 C5:1 F4:3 C5:3 D5:3'
    ].join(' ')
  },
  {
    id: 'menuettg',
    name: 'Menuett g-Moll',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 104,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, F4: 0, 'F#4': 0, G4: 0, A4: 0, B4: 1, C5: 2, D5: 3, 'D#5': 4, E5: 4, F5: 4, G5: 4, A5: 4, B5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 0, pedal: false },
    linke: [
      'G3:3 F3:3 D#3:3 D3:1 D4:0.5 C4:0.5 B3:0.5 A3:0.5 G3+B3:2 A3:1 B3:2 G3:1',
      'A3:1 F#3:1 G3:1 D3:1 D4:0.5 C4:0.5 B3:0.5 A3:0.5 G3:3 F3:3 D#3:3 D3:1',
      'D4:0.5 C4:0.5 H3:0.5 A3:0.5 H3+D4:2 G3:1 C4:1 A3:1 F3:1 B3:1 D#3:1 F3+A3:1',
      'B3:1 B2:2 B3:3 A3:1 G3:1 F3:1 G3:1 E3:1 C3:1 F3:2 P:1 A3:1',
      'G3:1 F3:1 G3:1 F3:1 D#3:1 D3:1 D#3:1 F3:1 B2:1 D4:1 C4:1 H3+D4:3',
      'C4:3 B3:1 A3:1 G3:1 D4:1 A3:0.5 G3:0.5 F#3:0.5 E3:0.5 D3:2 P:1 D#3:1',
      'D3:1 C3:1 B2:1 C3:1 D3:1 G3:1 G2:2'
    ].join(' '),
    melodie: [
      'B5:1 A5:1@5=3 G5:1@5=2 A5:1 D5:1 D5:1 G5:1 G4:0.5@5=1 A4:0.5 B4:0.5 C5:0.5 D5:3',
      'D#5:1 F5:0.5@5=3 D#5:0.5 D5:0.5 C5:0.5 D5:1 D#5:0.5 D5:0.5 C5:0.5 B4:0.5 C5:1 D5:0.5',
      'C5:0.5 B4:0.5 C5:0.5 A4:3 B5:1 A5:1@5=3 G5:1@5=2 A5:1 D5:1 D5:1 G5:1 G4:0.5@5=1',
      'A4:0.5 B4:0.5 C5:0.5 D5:3 F5:1 G5:0.5@5=3 F5:0.5 D#5:0.5@5=3 D5:0.5@5=2 D#5:1@5=3 F5:0.5 D#5:0.5@5=3',
      'D5:0.5@5=2 C5:0.5@5=1 D5:1 G5:1 C5:1 B4:3 D5:1 B4:0.5 C5:0.5 D5:0.5 E5:0.5 F5:1@5=3',
      'G5:1 A5:1@5=3 B5:1 G5:0.5@5=2 A5:0.5@5=3 B5:0.5 G5:0.5@5=3 A5:1 G5:0.5@5=3 A5:0.5 F5:1@5=3 F4:0.5',
      'G4:0.5@5=1 A4:0.5 B4:0.5 C5:0.5 D5:0.5 D#5:1 D5:1 C5:1 F5:1 B4:1 A4:1 B4:3',
      'G4:1 D5:0.5 C5:0.5 D5:1 G4:1 D#5:0.5 D5:0.5 D#5:1 G4:0.5 D5:0.5 F#4:0.5 C5:0.5',
      'G4:0.5 B4:0.5@5=2 A4:3@5=1 D4:0.5 E4:0.5@5=1 F#4:0.5 G4:0.5@5=1 A4:0.5 B4:0.5 C5:1 B4:1 A4:1',
      'B4:0.5 C5:0.25 D5:0.25 G4:1@5=1 F#4:1 G4:3@5=1'
    ].join(' ')
  },
  {
    id: 'air',
    name: 'Air von Bach',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 50,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, 'G#4': 0, A4: 0, B4: 1, H4: 1, C5: 2, 'C#5': 2, D5: 3, E5: 3, F5: 4, 'F#5': 4, G5: 4, A5: 4, B5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'C4+G4+C5:0.5 C4:0.5 H3:0.5 H3:0.5 A3+A4:0.5 A3:0.5 G3:0.5 G3:0.5 F3+C4+A4:0.5 F3:0.5 F#3+D4+A4:0.5 F#3:0.5',
      'G3+D4:0.5 G3:0.5 F3:0.5 F3:0.5 E3:0.5 E3+B4:0.25 A4:0.25 D3+B4:0.5 D4:0.25 B4:0.25 C#4+A4:0.5 C#4:0.5',
      'A3:0.5 A3:0.5 D4+A4:0.5 D4+D5:0.25 C5:0.25 C4+D5:0.25 E5:0.25 C4:0.25 D5:0.25 H3+D4+G4:0.5 H3:0.5 G3:0.5',
      'G3:0.5 C4+G4:0.5 C4:0.5 H3:0.5 H3:0.5 A3:0.5 A3+F#4:0.25 G4:0.25 F#3+A4:0.5 D3+F#4:0.5 G3+D4+G4:0.5 C4+E4+G4:0.5',
      'D4:0.5 D3+D4+F#4:0.5 G3+H3+D4:0.25 A3:0.25 H3:0.25 C4:0.25 P:0.25 F4:0.25 E4:0.25 P:0.25 G3+D4+G4:0.5 C4+E4+G4:0.5',
      'D4:0.5 D3+D4+F#4:0.5 G3+D4:2 G3+D4+G4:0.5 G3:0.5 F3:0.5 F3:0.5 E3:0.25 A4:0.25 E3+C#4+B4:0.25 D4:0.25 D3+E4:0.25',
      'A4:0.25 D3+G4:0.25 F4:0.25 C#4+E4:0.25 F4:0.25 C#4+G4:0.25 E4:0.25 E3+C#4:0.5 A3+A4+C#5:0.5 D4+D5:0.5 D4:0.5 C4:0.5',
      'C4:0.5 H3:0.5 H3:0.5 A3:0.5 A3:0.5 G#3:0.25 C5:0.25 A3+H4:0.25 A4:0.25 H3+G#4:0.25 A4:0.25 G#3+H4:0.5',
      'A3+E4+A4:0.5 F3+D4+A4:0.25 C4:0.25 D3+F4+A4:0.5 E3+E4+G#4:0.25 D4:0.25 A3+E4:0.5 A3:0.5 G3:0.5 G3:0.5 F#3+D4:0.5 F#3+A4:0.5',
      'E3+G4:0.25 F#4:0.25 E3+G4:0.5 D3+A3:0.5 D3+D4:0.25 E4:0.25 C4+F#4:0.25 G4:0.25 C4+A4:0.5 H3:0.5 H3:0.5 C4:0.5',
      'D4+F#4:0.5 G3+D4+G4:0.5 G3:0.25 C4:0.25 F3+H3:0.25 C4:0.25 F3+D4:0.25 H3:0.25 E3+G4:0.5 E3+A4:0.25 B4:0.25 F3+A4:0.25',
      'H4:0.25 F3+C5:0.5 F#3:0.5 F#3+H4:0.25 A4:0.25 G3+H4:0.25 C#5:0.25 G3+D5:0.5 G#3:0.5 G#3+C#5:0.25 H4:0.25 A3+C#5:0.25',
      'D5:0.25 A3+E5:0.5 D3:0.25 C#5:0.25 D4+D5:0.25 A4:0.25 C4+D4:0.25 A4:0.25 C4+F4:0.25 D4:0.25 H3:0.5 H3+D4:0.5',
      'G3:0.5 H3+G4:0.5 C4:0.5 C4+H4:0.25 C5:0.25 B3+C4:0.5 B3:0.5 A3:0.5 A3+D4:0.5 G3+E4:0.5 G3:0.5 F3+C4+F4:0.5',
      'F3:0.5 E3:0.5 E3:0.5 D3+D4:0.25 A3:0.25 D3+D4:0.25 F4:0.25 C4+A4:0.25 G4:0.25 C4+F4:0.25 E4:0.25 H3+D4:0.5',
      'G3+H4:0.25 A4:0.25 C4+G4:0.5 F3+A4:0.5 G3+G4:0.5 F3:0.5 G3+F4:0.25 E4:0.25 G3+F4:0.5 C4+E4:2'
    ].join(' '),
    melodie: [
      'E5:4.5 A5:0.25 F5:0.25@5=3 D5:0.25@5=2 C5:0.25@5=1 H4:0.25@5=0 C5:0.25 H4:1 G4:1 G5:2.25 E5:0.25 B4:0.25',
      'A4:0.25 D5:0.25 C#5:0.25 G5:0.25 F5:0.25@5=3 F5:2.25@5=3 D5:0.25@5=2 A4:0.25@5=1 G4:0.25 C5:0.25 H4:0.25 F5:0.25',
      'E5:0.25@5=2 E5:1.5@5=2 F#5:0.25@5=3 G5:0.25 C5:0.75 E5:0.5@5=4 D5:0.25 D5:0.25 C5:0.25 H4:0.25 A4:0.5 C5:0.75@5=3',
      'H4:0.25@5=2 A4:0.25@5=1 G4:2 H4:0.25 A4:0.5 C5:0.75@5=3 H4:0.25@5=2 A4:0.25@5=1 G4:2 H4:1.5 A4:0.167 H4:0.333',
      'G5:1.5 B4:0.5 A4:0.5 A5:0.75 G5:0.25@5=3 F5:0.25 E5:0.25 F5:1.167 E5:0.166 C5:0.167 H4:0.25 A4:0.25',
      'G#4:0.25@5=1 A4:0.25 H4:0.75 C5:0.25 D5:0.75 E5:0.25@5=2 F5:1 E5:0.5@5=2 D5:0.25 C5:0.25 H4:0.25 A4:0.25',
      'H4:0.333 D5:0.167 C5:0.5 A4:2 C5:1.25 E5:0.25@5=4 D5:0.25 C5:0.25 A5:1.5 G5:0.25@5=3 F#5:0.25 E5:0.25',
      'G5:0.25 G4:0.5 A4:0.833@5=1 C5:0.167@5=3 H4:0.75@5=2 A4:0.25@5=1 G4:1 C5:1.5 E5:0.25@5=4 D5:0.25 D5:1.5 F5:0.25',
      'E5:0.25 E5:1.5 G5:0.25 F5:0.25@5=3 F5:2@5=3 G4:1.25 H4:0.25 D5:0.25 F5:0.25 F5:0.25 D5:0.25@5=2 E5:1.333',
      'G5:0.167 C5:1.25@5=1 E5:0.25@5=2 G5:0.25@5=3 B5:0.25 A5:1.5@5=3 C5:0.5 H4:0.25 D5:0.25 F5:1 A4:0.5@5=1 G4:0.5',
      'D5:0.333 F5:0.417 E5:0.5@5=2 D5:0.25 C5:0.167 H4:0.583 H4:0.25 C5:0.5 H4:0.25 C5:0.25 C5:2'
    ].join(' ')
  },
  {
    id: 'pathetique',
    name: 'Pathétique',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 40,
    einzaehlen: 2,
    zuordnung: {
      5: { G3: 0, 'G#3': 0, A3: 0, B3: 0, C4: 0, 'C#4': 0, 'D#4': 1, E4: 2, F4: 2, G4: 2, 'G#4': 2, A4: 2, B4: 3, C5: 3, 'C#5': 3, 'D#5': 4, E5: 4, F5: 4, 'G#5': 4, B5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 2, auftakt: 0 },
    linke: [
      'G#2+G#3:0.25 D#3:0.25 G#3:0.25 D#3:0.25 C#3+G3:0.25 D#3:0.25 G3:0.25 D#3:0.25 C3+G#3:0.25 D#3:0.25 G#3:0.25 D#3:0.25',
      'G2+B3:0.25 D#3:0.25 B3:0.25 D#3:0.25 G#2+G#3:0.25 D#3:0.25 G2+B3:0.25 D#3:0.25 F2+C4:0.25 G#3:0.25 F3+D4:0.25 G#3:0.25',
      'D#3+G3:0.25 B3:0.25 G3:0.25 B3:0.25 D#3+G3:0.25 B3:0.25 G3:0.25 B3:0.25 C#3+G3:0.25 B3:0.25 G3:0.25 B3:0.25',
      'C#3+G3:0.25 D#3:0.25 G3:0.25 P:0.25 C3+G#3:0.25 D#3:0.25 G#3:0.25 D#3:0.25 F2+D#3:0.25 C3:0.25 D#3:0.25 C3:0.25',
      'B2+F3:0.25 C#3:0.25 F3:0.25 C#3:0.25 C#3+D#3:0.25 C#3:0.25 C#3:0.25 C#3:0.25 G#2+C#3+G3:0.25 D#3:0.25 G#2+C#3:0.25 D#3:0.25',
      'G#2+C3:0.167 D#3:0.166 P:0.667 G#2+G#3+C4:0.25 D#3+D#4:0.25 G#3+C4:0.25 D#3+D#4:0.25 C#3+G3+B3:0.25 D#3+D#4:0.25 G3+B3:0.25 D#3+D#4:0.25 C3+G#3+D#4:0.25',
      'D#3+G#4:0.25 G#3+D#4:0.25 D#3+G#4:0.25 G2+G3+D#4:0.25 D#3+B4:0.25 G3+D#4:0.25 D#3+B4:0.25 G#2+G#3+D#4:0.25 D#3+G#4:0.25 G2+G3+D#4:0.25 D#3+B4:0.25 F2+F3+G#4:0.25',
      'G#2+C5:0.25 F2+F3+G#4:0.25 G#2+D5:0.25 D#3+G4:0.25 G2+B4:0.25 B2+G4:0.25 D#3+B4:0.25 G3+G4:0.25 B3+B4:0.25 G3+G4:0.25 B3+B4:0.25 C#3+G4:0.25',
      'G2+B4:0.25 B2+G4:0.25 C#3+B4:0.25 G3+G4:0.25 B3+D#4:0.25 G3+G4:0.25 C#3:0.25 C3+G#4:0.25 D#3+D#4:0.25 C3+G#4:0.25 D#3+D#4:0.25 F2+C3+D#4:0.25',
      'F3+C4:0.25 C3+D#4:0.25 F3+C4:0.25 B2+C#3+F4:0.25 F3+C#4:0.25 C#3+F4:0.25 F3+C#4:0.25 B2+D#3+C#4:0.25 D#3+C#4:0.25 B2+C#4:0.25 D#3+C#4:0.25 G#2+C#4:0.25',
      'D#3+D#4:0.25 G3+C#4:0.25 D#3+D#4:0.25 G#3+C4:0.5 P:0.5'
    ].join(' '),
    melodie: [
      'C4:1@5=1 B3:1 D#4:1.5@5=2 C#4:0.5@5=1 C4:0.5 D#4:0.5 G#4:0.5 B4:0.5 D#4:1.5 E4:0.5 F4:1@5=3 B3:0.833',
      'C#4:0.167@5=1 D#4:1@5=2 A3:1 C#4:1@5=2 C4:0.25@5=1 B3:0.25 G#3:0.25@5=1 G3:0.25 B3:1@5=1 G#3:0.5 C4:0.167@5=1 D#4:0.166@5=2',
      'G#4:0.167@5=3 C5:1@5=4 B4:1 D#5:1.5 C#5:0.5 C5:0.5@5=2 D#5:0.5 G#5:0.5@5=3 B5:0.5 D#5:1.5@5=2 E5:0.5@5=3 F5:1',
      'B4:0.833@5=2 C#5:0.167 D#5:1 A4:1 C#5:1 C5:0.25@5=2 B4:0.25 G#4:0.25 G4:0.25@5=1 B4:1 G#4:1'
    ].join(' ')
  },
  {
    id: 'regentropfen',
    name: 'Regentropfen-Prélude',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 66,
    einzaehlen: 4,
    zuordnung: {
      5: { 'G#4': 0, B4: 0, H4: 1, C5: 1, 'C#5': 1, 'D#5': 2, E5: 3, F5: 3, 'F#5': 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'C#3:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 D#4+F#4:0.5 G#3:0.5 G#3:0.5 G#3:0.5',
      'B3:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 C4+F#4:0.5 G#3:0.25 G#4:0.25 B4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 C#4+G#4:0.5',
      'G#3:0.5 C4+G#4:0.5 G#3:0.5 F#4:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 C4+F#4:0.5 G#3:0.5 C#3:0.5 G#3:0.5 C#4+F4:0.5',
      'G#3:0.5 G#3:0.5 G#3:0.5 G#3:0.5 G#3:0.5 D#4+F#4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 B3:0.5 G#3:0.5 C#4+F4:0.5',
      'G#3:0.5 C4+F#4:0.5 G#3:0.25 G#4:0.25 B4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 C#4+G#4:0.5 G#3:0.5 C4+G#4:0.5 G#3:0.5',
      'F#4:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 G#2:0.5 G#3:0.5 D#4:0.5 G#3:0.5 H3+D#4:0.5 G#3:0.5',
      'C#3+H3+F4:0.5 C#4:0.5 F#3+B3:0.5 C#4:0.5 B3+F#4:0.5 C#4:0.5 C#3:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 D#3:0.5 G#3:0.5',
      'H3+D#4:0.5 G#3:0.5 D#3:0.5 G3:0.5 C#4+D#4:0.5 G3:0.5 G#2:0.5 G#3:0.5 H3+D#4:0.5 G#3:0.5 B3+C#4:0.5 G#3:0.5',
      'C#4+E4:0.5 G#3:0.5 G#2:0.5 G#3:0.5 H3+D#4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 H3+F4:0.5 G#3:0.5 D#3:0.5 F#3:0.5',
      'B3+F#4:0.5 F#3:0.5 B2:0.5 F3:0.5 B3+C#4+F4:0.5 F3:0.5 F2:0.5 F3:0.5 B3+C#4+F4:0.5 F3:0.5 F2:0.5 F3:0.5',
      'A3+D#4+F4:0.5 F3:0.5 B2:0.5 F3:0.5 C#4+F4:0.5 F3:0.5 C4+D#4:0.5 F3:0.5 D#4+F#4:0.5 F3:0.5 C#4+F4:0.5 F3:0.5',
      'B3+C#4+F4:0.5 F3:0.5 A3+D#4:0.5 F3:0.5 D#4+F4:0.5 F3:0.5 B2:0.5 F3:0.5 C4+D#4:0.5 F3:0.5 C#4+F4:0.5 F3:0.5',
      'C4+D#4:0.5 F3:0.5 C#4+F4:0.5 F3:0.5 F3:0.5 F3:0.5 C#4+F4:0.5 F#3:0.5 C4+D#4:0.5 G#3:0.5 C#3:0.5 G#3:0.5',
      'C#4+F4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 C#4+F4:0.5 G#3:0.5 D#4+F#4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 B3:0.5 G#3:0.5',
      'C#4+F4:0.5 G#3:0.5 C4+F#4:0.5 G#3:0.25 G#4:0.25 B4:0.5 G#3:0.5 G#3:0.5 G#3:0.5 C#4+G#4:0.5 G#3:0.5 C4+G#4:0.5',
      'G#3:0.5 P:3'
    ].join(' '),
    melodie: [
      'F5:0.75 C#5:0.25 G#4:2 B4:1@5=1 C5:3@5=0 C#5:1 D#5:0.75 F5:0.25 F#5:2 F5:1 F5:1.5 D#5:0.5',
      'C#5:1 D#5:1 F5:0.75 C#5:0.25 G#4:2 B4:1@5=1 C5:3@5=0 C#5:1 D#5:0.75 F5:0.25 F#5:2 F5:1',
      'F5:1.5 D#5:0.5 C#5:1 C5:0.5@5=0 C#5:0.5 D#5:1 D#5:2 F5:1 F#5:0.5 F5:0.5 D#5:0.5 C#5:0.5',
      'F5:2 D#5:0.5 H4:0.5 B4:0.5 G#4:0.5@5=1 B4:1 B4:0.75 H4:0.25 G#4:1 D#5:1 C#5:1 E5:1',
      'D#5:1 D#5:2 F5:1 F#5:0.5 F5:0.5 D#5:0.5 C#5:0.5 F5:2.5 C#5:0.5@5=2 C5:0.5 B4:0.5 C5:1',
      'C5:0.5 C#5:0.5@5=2 B4:1 F5:1 D#5:1 F#5:1 F5:0.5 C#5:0.5@5=2 C5:0.5 B4:0.5 C5:1 C5:0.75',
      'C#5:0.25@5=2 B4:1 D#5:1 F5:1 D#5:1 F5:3 D#5:1 F5:0.75 C#5:0.25 G#4:2 B4:1@5=1 C5:3@5=0',
      'C#5:1 D#5:0.75 F5:0.25 F#5:2 F5:1 F5:4'
    ].join(' ')
  },
  {
    id: 'moment',
    name: 'Moment musical',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 72,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, 'G#4': 0, B4: 1, C5: 2, 'C#5': 3, 'D#5': 3, E5: 3, F5: 3, 'F#5': 4, G5: 4, 'G#5': 4, B5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 2, auftakt: 0 },
    linke: [
      'F3:0.5 C4+F4:0.5 F3:0.5 C4+E4:0.5 F3+G#4:0.5 C4+F4:0.5 F3+G#4:0.5 C4+F4:0.5 F3:0.5 C4+F4:0.5 F3:0.5 C4+E4+G4:0.5',
      'F3+G#4:0.5 C4+F4:0.5 F3+G#4:0.5 C4+F4:0.5 C#3+G#4:0.5 C#4+F4+G#4:0.5 C3+A4:0.5 C4+F4+A4:0.5 B2+B4:0.5 B3+C#4+F4:0.5 F2+G#4:0.5 C3+F3:0.5',
      'C3+G#4:0.25 G4:0.25 C3+F3+F4:0.25 G4:0.25 C3+G#4:0.5 C3+G4+B4:0.5 F2+G#4+C5:0.5 C3+F3:0.5 F2+G#4+C5:0.5 C3+F3:0.5 F3:0.5 C4+F4:0.5',
      'F3:0.5 C4+E4:0.5 F3+G#4:0.5 C4+F4:0.5 F3+G#4:0.5 C4+F4:0.5 F3:0.5 C4+F4:0.5 F3:0.5 C4+E4+G4:0.5 F3+G#4:0.5 C4+F4:0.5',
      'F3+G#4:0.5 C4+F4:0.5 C#3+G#4:0.5 C#4+F4+G#4:0.5 C3+A4:0.5 C4+F4+A4:0.5 B2+B4:0.5 B3+C#4+F4:0.5 F2+G#4:0.5 C3+F3:0.5 C3+G#4:0.25 G4:0.25',
      'C3+F3+F4:0.25 G4:0.25 C3+G#4:0.5 C3+G4+B4:0.5 F2+G#4+C5:0.5 C3+F3:0.5 F2+G#4+C5:0.5 C3+F3:0.5 G#3:0.5 C4+D#4+G#4:0.5 G#3:0.5 C4+D#4+G#4:0.5',
      'G#3:0.5 B3+D#4+G4:0.5 G#3:0.5 B3+D#4+G4:0.5 G#3:0.5 C#4+D#4+G4:0.5 G#3:0.5 C#4+D#4+G4:0.5 G#3:0.5 C4+D#4+G#4:0.5 G#3:0.5 C4+D#4+G#4:0.5',
      'G#3+C5:0.5 C4+D#4+G#4:0.5 G#3+C5:0.5 C4+D#4+G#4:0.5 C#3+D#5:0.25 C#5:0.25 C#4+F4+C5:0.25 C#5:0.25 C#3+C#5:0.5 C#4+F4:0.5 D#3+G4+C#5:0.5 B3+D#4+G4:0.25',
      'G#4:0.25 D#3+B4:0.5 B3+D#4+G#4:0.25 G4:0.25 G#3+G#4+C5:0.5 C4+D#4:0.5 G#3+G#4+C5:0.5 C4+D#4:0.5 G#3:0.5 C4+D#4+G#4:0.5 G#3:0.5 C4+D#4+G#4:0.5',
      'G#3:0.5 B3+D#4+G4:0.5 G#3:0.5 B3+D#4+G4:0.5 G#3:0.5 C#4+D#4+G4:0.5 G#3:0.5 C#4+D#4+G4:0.5 G#3:0.5 C4+D#4+G#4:0.5 G#3:0.5 C4+D#4+G#4:0.5',
      'G#3+C5:0.5 C4+D#4+G#4:0.5 G#3+C5:0.5 C4+D#4+G#4:0.5 C#3+D#5:0.25 C#5:0.25 C#4+F4+C5:0.25 C#5:0.25 C#3+C#5:0.5 C#4+F4:0.5 D#3+G4+C#5:0.5 B3+D#4+G4:0.25',
      'G#4:0.25 D#3+B4:0.5 B3+D#4+G#4:0.25 G4:0.25 G#3+G#4+C5:0.5 C4+D#4:0.5 G#3+G#4+C5:0.5 C4+D#4:0.5 F3:0.5 C4+F4:0.5 F3:0.5 C4+E4:0.5',
      'F3+G#4:0.5 C4+F4:0.5 F3+G#4:0.5 C4+F4:0.5 F3:0.5 C4+F4:0.5 F3:0.5 C4+E4+G4:0.5 F3+G#4:0.5 C4+F4:0.5 F3+G#4:0.5 C4+F4:0.5',
      'C#3+G#4:0.5 C#4+F4+G#4:0.5 C3+A4:0.5 C4+F4+A4:0.5 B2+B4:0.5 B3+C#4+F4:0.5 F3+G#4:0.5 G#3+C4+F4:0.5 C3+G#4:0.25 G4:0.25 C4+F4:0.25 G4:0.25',
      'C3+G#4:0.5 C4+G4+B4:0.5 F3+G#4+C5:0.5 C4+F4:0.5 F3+G#4+C5:0.5 C4+F4:0.5'
    ].join(' '),
    melodie: [
      'G#4:0.5 G#4:0.25 B4:0.25@5=2 G#4:0.5@5=1 G4:0.5 C5:1 C5:1 G#4:0.5 G#4:0.25 B4:0.25 G#4:0.5 C5:0.5',
      'F5:1 F5:1 F5:0.5 F5:0.25 F#5:0.25 F5:0.5 F5:0.5 F5:0.5 B5:0.5 F5:1 C5:0.25 B4:0.25',
      'G#4:0.25 B4:0.25 C5:0.25 C#5:0.25 C5:0.25@5=1 E5:0.25@5=2 F5:1 F5:1 G#4:0.5 G#4:0.25 B4:0.25@5=2 G#4:0.5@5=1',
      'G4:0.5 C5:1 C5:1 G#4:0.5 G#4:0.25 B4:0.25 G#4:0.5 C5:0.5 F5:1 F5:1 F5:0.5 F5:0.25',
      'F#5:0.25 F5:0.5 F5:0.5 F5:0.5 B5:0.5 F5:1 C5:0.25 B4:0.25 G#4:0.25 B4:0.25 C5:0.25 C#5:0.25',
      'C5:0.25@5=1 E5:0.25@5=2 F5:1 F5:1 C5:1 C5:1 C5:0.25 C#5:0.25 D#5:0.25@5=4 C#5:0.25 C#5:0.75 C5:0.25',
      'B4:0.5 B4:0.5 C5:0.25 B4:0.25 G#4:0.25 B4:0.25 B4:1 C5:1 G#5:1 G#5:1 G5:0.25@5=3 F5:0.25@5=2',
      'E5:0.25@5=1 F5:0.25@5=4 F5:1@5=4 F5:0.25@5=4 D#5:0.25 D#5:1 D#5:0.5 D#5:1 D#5:1 C5:1 C5:1 C5:0.25',
      'C#5:0.25 D#5:0.25@5=4 C#5:0.25 C#5:0.75 C5:0.25 B4:0.5 B4:0.5 C5:0.25 B4:0.25 G#4:0.25 B4:0.25 B4:1',
      'C5:1 G#5:1 G#5:1 G5:0.25@5=3 F5:0.25@5=2 E5:0.25@5=1 F5:0.25@5=4 F5:1@5=4 F5:0.25@5=4 D#5:0.25 D#5:1 D#5:0.5',
      'D#5:1 D#5:1 G#4:0.5 G#4:0.25 B4:0.25@5=2 G#4:0.5@5=1 G4:0.5 C5:1 C5:1 G#4:0.5 G#4:0.25 B4:0.25',
      'G#4:0.5 C5:0.5 F5:1 F5:1 F5:0.5 F5:0.25 F#5:0.25 F5:0.5 F5:0.5 F5:0.5 B5:0.5 F5:1',
      'C5:0.25 B4:0.25 G#4:0.25 B4:0.25 C5:0.25 C#5:0.25 C5:0.25@5=1 E5:0.25@5=2 F5:1 F5:1'
    ].join(' ')
  },
  {
    id: 'clementi',
    name: 'Sonatine von Clementi',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 4,
    zuordnung: {
      5: { G3: 0, A3: 0, H3: 0, C4: 0, D4: 1, E4: 1, F4: 1, 'F#4': 1, G4: 1, A4: 2, H4: 2, C5: 3, D5: 4, 'D#5': 4, E5: 4, F5: 4, 'F#5': 4, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0, pedal: false },
    linke: [
      'C3:1 P:3 C3:1 P:3 C3:1 P:1 C3:1 P:1 G2:1 P:1 G3:0.5 F3:0.5',
      'E3:0.5 D3:0.5 C3:1 P:3 C4:1 P:2 F#3:1 G3:1 C3:1 D3:1 D3:1 G2:1',
      'P:3 F#3:0.5 D4:0.5 A3:0.5 D4:0.5 F#3:0.5 D4:0.5 A3:0.5 D4:0.5 G3:1 P:3 A3:0.5',
      'D4:0.5 C4:0.5 D4:0.5 A3:0.5 D4:0.5 C4:0.5 D4:0.5 H3:1 P:3 C4:1 P:1 C3:1',
      'P:1 D3:1 P:1 D3:1 P:1 G2:0.5 H2:0.5 D3:0.5 G3:0.5 G2:1 P:1 F4:4',
      'D#4:4 H3:2 C4:2 G3:2 P:2 F4:1 G3:1 D4:1 G3:1 D#4:1 G3:1 C4:1',
      'G3:1 H3:1 P:1 C4:1 P:1 G3:1 G2:1 G3:0.5 F3:0.5 E3:0.5 D3:0.5 C3:1',
      'P:3 C3:1 P:3 C3:1 P:1 C3:1 P:1 G2:1 P:1 G2:0.5 F3:0.5 E3:0.5',
      'D3:0.5 C3:1 P:3 C3:1 P:3 G3:1 P:1 G2:1 P:1 C3:1 P:3 H2:0.5',
      'G3:0.5 D3:0.5 G3:0.5 H2:0.5 G3:0.5 D3:0.5 G3:0.5 C3:1 P:3 D3:0.5 G3:0.5 F3:0.5',
      'G3:0.5 D3:0.5 G3:0.5 F3:0.5 G3:0.5 E3:1 P:3 F3:1 P:1 F3:1 P:1 G3:1',
      'P:1 G2:1 P:1 C3:0.5 E3:0.5 G2:0.5 C3:0.5 C3:1 P:1'
    ].join(' '),
    melodie: [
      'C5:1 E5:0.5 C5:0.5 G4:1 G4:1 C5:1 E5:0.5 C5:0.5 G4:1 G5:1 F5:0.5@5=3 E5:0.5@5=2',
      'D5:0.5 C5:0.5 H4:0.5 C5:0.5 H4:0.5 C5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5@5=1 G4:2@5=0 C5:1',
      'E5:0.5 C5:0.5 G4:1 G4:1 E5:1@5=3 G5:0.5 E5:0.5@5=3 C5:1@5=2 E5:0.5 C5:0.5 D5:0.5 H4:0.5',
      'C5:0.5 A4:0.5@5=1 H4:0.5 G4:0.5 A4:0.5 F#4:0.5@5=0 G4:0.5 A4:0.5 H4:0.5@5=1 C5:0.5@5=2 D5:0.5@5=3 E5:0.5',
      'F#5:0.5@5=3 G5:0.5 A4:1 A5:1 A5:1 A5:1 H4:0.5 C5:0.5 D5:0.5 E5:0.5@5=3 F#5:0.5 G5:0.5@5=2',
      'A5:0.5@5=3 H5:0.5 C5:1 C5:1 C5:1 C5:1 D4:0.5@5=0 G4:0.5 H4:0.5 D5:0.5 C5:0.5 H4:0.5',
      'A4:0.5@5=1 G4:0.5@5=0 F#4:0.5 E4:0.5@5=0 G4:0.5 F#4:0.5@5=0 A4:0.5 G4:0.5 F#4:0.5@5=0 E4:0.5 E4:0.5 D4:0.5@5=0',
      'C4:0.5@5=1 H3:0.5 D4:0.5 C4:0.5 H3:0.5@5=1 A3:0.5 G4:4 H4:1 D5:0.5 H4:0.5 G4:1 G4:1',
      'C5:1 D#5:0.5 C5:0.5 G4:1 G5:1 F5:1@5=3 D5:1@5=2 D#5:1 C5:1 H4:0.5 C5:0.5 D5:0.5',
      'H4:0.5 G4:1 G4:1 G5:0.5 G4:0.5 G5:0.5 G4:0.5 G5:0.5 G4:0.5 G5:0.5 G4:0.5 G5:0.5',
      'G4:0.5 G5:0.5 G4:0.5 G5:0.5 G4:0.5 G5:0.5 G4:0.5 D5:0.5@5=2 D#5:0.5@5=3 F5:0.5 D5:0.5@5=3 F5:0.5',
      'D#5:0.5@5=3 D5:0.5 C5:0.5 G5:4 C4:1 E4:0.5@5=2 C4:0.5@5=1 G3:1 G3:1 C4:1@5=1 E4:0.5@5=2 C4:0.5@5=1',
      'G3:1 G4:1@5=2 F4:0.5 E4:0.5@5=0 D4:0.5@5=2 C4:0.5@5=1 H3:0.5 C4:0.5@5=1 H3:0.5 C4:0.5@5=1 D4:0.5@5=2 C4:0.5@5=1',
      'H3:0.5 A3:0.5@5=1 G3:2 C4:1@5=1 G3:0.5 C4:0.5@5=1 E4:1@5=2 E4:1@5=2 E4:1@5=2 C4:0.5 E4:0.5 G4:1@5=2',
      'C5:1 G4:1@5=2 F4:1 E4:1@5=0 D4:1 C4:0.5 D4:0.5 E4:0.5@5=2 F4:0.5@5=0 G4:0.5 A4:0.5 H4:0.5@5=3',
      'C5:0.5@5=4 D4:1 D5:1 D5:1 D5:1 E4:0.5@5=0 F4:0.5 G4:0.5@5=2 A4:0.5@5=3 H4:0.5@5=1 C5:0.5@5=2 D5:0.5@5=3',
      'E5:0.5 F4:1 F5:1 F5:1 F5:1 G4:0.5 C5:0.5@5=2 E5:0.5@5=3 G5:0.5 F5:0.5@5=3 E5:0.5@5=2 D5:0.5',
      'C5:0.5 A5:0.5 G5:0.5@5=3 F5:0.5 E5:0.5@5=3 D5:0.5 C5:0.5 H4:0.5 A4:0.5@5=1 G4:0.5@5=0 A4:0.5 F4:0.5@5=0',
      'G4:0.5 E4:0.5@5=0 F4:0.5 D4:0.5@5=0 E4:0.5 C4:4'
    ].join(' ')
  },
  {
    id: 'vogel',
    name: 'Kommt ein Vogel geflogen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 104,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, F4: 0, G4: 0, A4: 1, B4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:3 C7:3 C7:3 F:3 F:3 C7:3 C7:3 F:2'
    },
    text: [
      'Kommt ein Vo- gel ge- flo- gen, | setzt sich nie- der auf mein’ Fuß, | hat ein’ Zet- tel im Schna- bel, | von der Mut- ter ein’ Gruß.',
      'Lie- ber Vo- gel, flieg wei- ter, | nimm ein’ Gruß mit und ein’ Kuss, | denn ich kann dich nicht b’glei- ten, | weil ich hier blei- ben muss.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'A4:0.5 B4:0.5 C5:1 A4:1 A4:1 A4:1 G4:1 G4:0.5 A4:0.5 B4:1 G4:1 G4:0.5 D5:0.5 C5:2',
      'A4:0.5 B4:0.5 C5:1 A4:1 A4:1 A4:1 G4:1 G4:0.5 A4:0.5 B4:1 E4:1 E4:1 F4:2'
    ].join(' ')
  },
  {
    id: 'kuchen',
    name: 'Backe, backe Kuchen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, G4: 2, A4: 3, H4: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'D:2 G:2 D:4 D:2 G:2 D:4 D:2 G:2 D:4 D:2 G:2 D:4 A7:2 D:2 A7:2 D:2 A7:2 D:2 D:2 G:2 D:4 D:2 G:2 D:1 A7:1 D:2'
    },
    text: [
      'Ba- cke, ba- cke Ku- chen, | der Bä- cker hat ge- ru- fen. | Wer will gu- ten Ku- chen ba- cken, | der muss ha- ben sie- ben Sa- chen: | Ei- er und Schmalz, | Zu- cker und Salz, | Milch und Mehl, | Sa- fran macht den Ku- chen gehl. | Schieb, schieb in’n O- fen ’nein.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'A4:1 A4:1 H4:1 H4:1 A4:2 F#4:1 D4:1 A4:1 A4:1 H4:1 H4:1 A4:2 F#4:2 A4:1',
      'A4:1 H4:1 H4:1 A4:1 A4:1 F#4:1 D4:1 A4:1 A4:1 H4:1 H4:1 A4:1 A4:1 F#4:1',
      'F#4:1 A4:0.5 A4:0.5 A4:1 F#4:2 A4:0.5 A4:0.5 A4:1 F#4:2 A4:1 A4:1 F#4:2 A4:1 A4:1',
      'H4:1 H4:1 A4:1 A4:1 F#4:2 D5:2 A4:1 G4:1 F#4:1 E4:1 D4:2'
    ].join(' ')
  },
  {
    id: 'haeschen',
    name: 'Häschen in der Grube',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, G4: 2, A4: 3, H4: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'D:4 G:2 D:2 G:2 D:2 A7:2 D:2 A7:2 D:2 D:2 D:2 A7:2 D:2'
    },
    text: [
      'Häs- chen in der Gru- be | saß _ und _ schlief, | saß _ und _ schlief. | Ar- mes Häs- chen, bist du krank, | dass du nicht mehr hüp- fen kannst? | Häs- chen, hüpf! | Häs- chen, hüpf! | Häs- chen, hüpf!',
      'Häs- chen, vor dem Hun- de | hü- _ te _ dich, | hü- _ te _ dich. | Hat gar ei- nen schar- fen Zahn, | packt da- mit mein Häs- chen an. | Häs- chen, lauf! | Häs- chen, lauf! | Häs- chen, lauf!'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D4:0.5 E4:0.5 F#4:0.5 G4:0.5 A4:1 A4:1 H4:0.5 G4:0.5 D5:0.5 H4:0.5 A4:2 H4:0.5 G4:0.5 D5:0.5',
      'H4:0.5 A4:2 A4:0.5 G4:0.5 G4:0.5 G4:0.5 G4:0.5 F#4:0.5 F#4:1 F#4:0.5 E4:0.5 F#4:0.5 E4:0.5 D4:0.5',
      'F#4:0.5 A4:1 A4:0.5 A4:0.5 D5:1 A4:0.5 A4:0.5 D5:1 A4:1 A4:1 D4:2'
    ].join(' ')
  },
  {
    id: 'kindlein',
    name: 'Schlaf, Kindlein, schlaf',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 66,
    einzaehlen: 2,
    zuordnung: {
      5: { F4: 0, G4: 1, A4: 2, B4: 3, C5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'F:1 C7:1 F:2 F:1 C7:1 F:2 C7:2 F:2 C7:2 F:2 C7:2 F:2'
    },
    text: [
      'Schlaf, Kind- lein, schlaf! | Der _ Va- ter hüt’ die Schaf, | die Mut- ter schüt- telt’s Bäu- me- lein, | da fällt her- ab ein Träu- me- lein. | Schlaf, Kind- lein, schlaf!',
      'Schlaf, Kind- lein, schlaf! | Am _ Him- mel ziehn die Schaf, | die Stern- lein sind die Läm- mer- lein, | der Mond, der ist das Schä- fer- lein. | Schlaf, Kind- lein, schlaf!',
      'Schlaf, Kind- lein, schlaf! | So _ schenk ich dir ein Schaf | mit ei- ner gold- nen Schel- le fein, | das soll dein Spiel- ge- sel- le sein. | Schlaf, Kind- lein, schlaf!'
    ],
    band: { stil: 'fein' },
    melodie: [
      'A4:1 G4:0.5 G4:0.5 F4:1.5 F4:0.25 A4:0.25 C5:0.5 C5:0.5 B4:0.5 B4:0.5 A4:1.5 A4:0.5 B4:0.5 B4:0.5',
      'G4:0.5 G4:0.5 C5:0.5 C5:0.5 A4:0.5 A4:0.5 B4:0.5 B4:0.5 G4:0.5 G4:0.5 C5:0.5 C5:0.5 A4:1 B4:1',
      'G4:0.5 G4:0.5 F4:2'
    ].join(' ')
  },
  {
    id: 'winter-vergangen',
    name: 'Der Winter ist vergangen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 116,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, 'F#4': 0, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'G:1 G:2 D:2 G:4 D7:4 G:3 G:1 G:2 D:2 G:4 D7:4 G:3 G:1 G:4 C:4 G:2 D7:2 D:3 G:1 G:2 D:2 G:4 D7:4 G:3'
    },
    text: [
      'Der Win- ter ist ver- gan- gen, | ich seh des Mai- en Schein, | ich seh die Blüm- lein pran- gen, | des ist mein Herz er- freut. | So _ fern in je- nem _ Ta- le, | da ist gar lus- tig _ sein, | da singt die Nach- ti- ga- le | und manch Wald- vö- ge- lein.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D4:1 G4:1 G4:1 A4:1 D5:1 H4:2 H4:1 C5:1 A4:1 G4:1 A4:1 F#4:1 G4:3 D4:1',
      'G4:1 G4:1 A4:1 D5:1 H4:2 H4:1 C5:1 A4:1 G4:1 A4:1 F#4:1 G4:3 G4:0.5 A4:0.5',
      'H4:1 H4:1 H4:1 A4:0.5 H4:0.5 C5:2 C5:1 C5:1 H4:1 G4:1 A4:1 C5:0.5 H4:0.5 A4:3',
      'D4:1 G4:1 G4:1 A4:1 D5:1 H4:2 H4:1 C5:1 A4:1 G4:1 A4:1 F#4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'ade',
    name: 'Ade zur guten Nacht',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 108,
    einzaehlen: 3,
    zuordnung: {
      5: { A3: 0, D4: 0, E4: 1, 'F#4': 1, G4: 2, A4: 3, H4: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'D:1 D:2 A7:2 D:4 D:2 G:2 D:4 A7:4 D:3 D:1 D:4 G:4 A7:4 D:4 A7:4 D:3'
    },
    text: [
      'A- de zur _ gu- ten _ Nacht! | Jetzt wird der _ Schluss ge- _ macht, | dass ich muss _ schei- _ den. | Im Som- mer da wächst der _ Klee, | im Win- ter da schneit’s den _ Schnee, | da komm ich _ wie- _ der.',
      'Das Brünn- lein _ rinnt und _ rauscht | wohl dort am _ Hol- der- _ strauch, | wo wir ge- _ ses- _ sen. | Wie man- chen _ Glo- cken- _ schlag, | da Herz bei _ Her- zen _ lag, | das hast du _ ver- ges- sen.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'A3:1 D4:2 E4:1 G4:1 F#4:1 F#4:0.5 E4:0.5 D4:1 E4:1 F#4:2 G4:1 H4:1 A4:1 A4:0.5',
      'G4:0.5 F#4:1 A4:1 A4:1 G4:0.5 F#4:0.5 G4:1 A4:1 F#4:3 A4:1 F#4:2 A4:1 D5:1 H4:1',
      'H4:0.5 A4:0.5 G4:1 G4:1 E4:2 G4:1 H4:1 A4:1 A4:0.5 G4:0.5 F#4:1 A4:1 A4:1 G4:0.5',
      'F#4:0.5 G4:1 A4:1 F#4:3'
    ].join(' ')
  },
  {
    id: 'abend',
    name: 'Abend wird es wieder',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 72,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, F4: 1, G4: 2, A4: 3, B4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'F:2 C7:2 F:2 C7:2 Gm:2 C7:2 F:1 C7:1 F:1 B:1 F:1 C7:1 F:2'
    },
    text: [
      'A- bend wird es wie- der: | ü- ber Wald und Feld | säu- selt Frie- den nie- der, | und es ruht die Welt, | und es ruht die Welt.',
      'Nur der Bach er- gie- ßet | sich am Fel- sen dort, | und er braust und flie- ßet | im- mer, im- mer fort, | im- mer, im- mer fort.',
      'Und kein A- bend brin- get | Frie- den ihm und Ruh, | kei- ne Glo- cke klin- get | ihm ein Rast- lied zu, | ihm ein Rast- lied zu.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'C4:0.5 C4:0.5 F4:0.5 F4:0.5 G4:1 G4:1 A4:0.5 A4:0.5 A4:0.5 G4:0.5 G4:2 D4:0.5 D4:0.5 G4:0.5',
      'G4:0.5 G4:1 B4:1 A4:0.5 A4:0.5 G4:0.5 G4:0.5 C5:1 F4:0.5 B4:0.5 A4:1 G4:1 F4:2'
    ].join(' ')
  },
  {
    id: 'bunt',
    name: 'Bunt sind schon die Wälder',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 76,
    einzaehlen: 3,
    zuordnung: {
      5: { 'C#4': 0, D4: 0, E4: 0, 'F#4': 0, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:3 D7:1.5 G:1.5 G:3 D7:1.5 G:1.5 C:1.5 A7:1.5 D:3 G:1.5 Em:1.5 C:3 Am:3 D7:3 G:1.5 D7:1.5 G:3'
    },
    text: [
      'Bunt sind schon _ die Wäl- der, | gelb die Stop- _ pel- fel- der, | und der Herbst _ be- ginnt. | Ro- te Blät- ter fal- len, | grau- e Ne- _ bel wal- len, | küh- _ ler weht _ der Wind.',
      'Wie die vol- _ le Trau- be | aus dem Re- _ ben- lau- be | pur- pur- far- _ big strahlt! | Am Ge- län- der rei- fen | Pfir- si- che _ mit Strei- fen | rot _ und weiß _ be- malt.',
      'Flin- ke Trä- _ ger sprin- gen, | und die Mäd- _ chen sin- gen, | al- les ju- _ belt froh! | Bun- te Bän- der schwe- ben | zwi- schen ho- _ hen Re- ben | auf _ dem Hut _ von Stroh.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'G4:1 G4:0.5 G4:0.5 F#4:0.5 G4:0.5 A4:1.5 G4:1.5 H4:1 H4:0.5 H4:0.5 A4:0.5 H4:0.5 C5:1.5 H4:1.5',
      'A4:1 A4:0.5 G4:0.5 H4:0.5 C#4:0.5 D4:3 H4:1 A4:0.5 G4:1 F#4:0.5 E4:1.5 E4:1.5 C5:1 H4:0.5',
      'A4:0.5 H4:0.5 G4:0.5 F#4:1.5 F#4:1.5 G4:0.5 H4:0.5 D5:0.5 D4:0.5 E4:0.5 F#4:0.5 G4:3'
    ].join(' ')
  },
  {
    id: 'mai',
    name: 'Der Mai ist gekommen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 1, 'F#4': 2, G4: 2, 'G#4': 2, A4: 3, H4: 3, 'C#5': 3, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'D:1 D:3 G:1 D:2 A7:3 D:2 D:1 D:3 G:1 D:2 A7:3 D:2 D:1 A:3 E7:3 A:3 A:2 A7:1 D:3 G:1 D:2 A7:3 D:2'
    },
    text: [
      'Der _ Mai ist ge- kom- men, | die Bäu- me schla- gen aus, | da _ blei- be, wer Lust hat, | mit Sor- _ gen zu Haus; | wie die Wol- ken dort wan- dern | am himm- _ li- _ schen _ Zelt, | so _ steht auch mir der Sinn in | die wei- te, wei- te Welt.',
      'Herr _ Va- ter, Frau Mut- ter, | dass Gott _ euch be- hüt’! | Wer weiß, wo in der Fer- ne | mein Glück _ mir noch blüht? | Es gibt so man- che Stra- ße, | da nim- mer ich _ mar- _ schiert, | es _ gibt so man- chen Wein, den | ich nim- mer noch pro- biert.',
      'Frisch _ auf drum, frisch auf drum | im hel- len Son- nen- strahl, | wohl _ ü- ber die Ber- ge, | wohl durch das tie- fe Tal. | Die _ Quel- len er- klin- gen, | die Bäu- me rau- _ schen _ all; | mein _ Herz ist wie ’ne Ler- che | und stim- met ein mit Schall.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D4:0.5 E4:0.5 F#4:1 F#4:1.5 G4:0.5 H4:1 A4:1.5 F#4:0.5 A4:0.75 G4:0.25 G4:1 A4:1 F#4:2 D4:0.5',
      'E4:0.5 F#4:1 F#4:1.5 G4:0.5 H4:1 A4:1.5 F#4:0.5 A4:0.75 G4:0.25 G4:1 A4:1 F#4:2 F#4:0.75 F#4:0.25',
      'E4:1 A4:1.5 A4:0.5 G#4:1 H4:1.5 H4:0.5 E5:0.75 D5:0.25 C#5:0.75 H4:0.25 A4:0.75 G#4:0.25 A4:2 A4:0.5',
      'G4:0.5 F#4:0.75 F#4:0.25 F#4:1.5 G4:0.5 H4:1 A4:1.5 F#4:0.5 A4:0.75 G4:0.25 G4:1 A4:1 F#4:2'
    ].join(' ')
  },
  {
    id: 'voeglein',
    name: 'Wenn ich ein Vöglein wär',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 3,
    zuordnung: {
      5: { 'F#4': 0, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:12 G:3 D:3 D7:3 G:3 C:3 G:3 G:2 D7:1 G:3'
    },
    text: [
      'Wenn ich ein Vög- lein wär | und auch zwei Flü- gel hätt’, | flög ich zu dir. | Weil’s a- ber nicht kann sein, | weil’s a- ber nicht kann sein, | bleib _ ich all- hier.',
      'Bin ich gleich weit von dir, | bin doch im Schlaf bei dir | und red mit dir. | Wenn ich er- wa- chen tu, | wenn ich er- wa- chen tu, | bin _ ich al- lein.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'G4:1 G4:1 G4:1 H4:1.5 A4:0.5 G4:1 H4:1 H4:1 H4:1 D5:1.5 C5:0.5 H4:1 D5:1 C5:1',
      'H4:1 A4:3 A4:2 G4:0.5 F#4:0.5 G4:1 A4:1 H4:1 C5:2 H4:0.5 A4:0.5 H4:1 C5:1 D5:1',
      'D5:0.5 C5:0.5 H4:1 A4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'bruennlein',
    name: 'Wenn alle Brünnlein fließen',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 116,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 1, 'F#4': 1, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'D7:1 G:2 D:2 G:4 C:1 G:1 D:1 Em:1 D:3 D7:1 G:2 D:2 G:4 C:1 G:1 D:1 Em:1 D:3 D7:1 D7:4 G:4 D7:4 G:4 G:2 D7:2 G:3'
    },
    text: [
      'Wenn al- le Brünn- lein flie- _ ßen, | so muss man trin- _ ken; | wenn ich mein’ Schatz nicht ru- fen darf, | tu ich ihm win- _ ken. | Wenn ich mein’ Schatz nicht ru- fen darf, | ju, ja, ru- fen darf, | tu ich ihm win- _ ken.',
      'Ja, win- ken mit den Äu- ge- lein | und tre- ten auf den Fuß; | ist ei- ne in der Stu- be drin, | die mei- ne wer- den muss. | ist ei- ne in der Stu- be drin, | ju, ja, Stu- be drin, | die mei- ne wer- den muss.',
      'Wa- rum sollt’ sie’s nicht wer- _ den, | ich hab’ sie ja so gern. | Sie hat zwei blau- e Äu- ge- lein, | die leuch- ten wie zwei Stern’. | Sie hat zwei blau- e Äu- ge- lein, | ju, ja, Äu- ge- lein, | die leuch- ten wie zwei Stern’.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'D4:1 G4:1 G4:1 A4:1 A4:1 H4:1.5 A4:0.5 G4:1 H4:1 C5:1 H4:1 A4:1 G4:1 A4:3',
      'D4:1 G4:1 G4:1 A4:1 A4:1 H4:1.5 A4:0.5 G4:1 H4:1 C5:1 H4:1 A4:1 G4:1 A4:3',
      'D5:1 D4:1.5 E4:0.5 D4:1 F#4:1 G4:1.5 A4:0.5 G4:2 A4:2 D5:2 D5:1.5 E5:0.5 D5:1 C5:1',
      'H4:1 G4:1 H4:1 A4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'tharau',
    name: 'Ännchen von Tharau',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 92,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 3, A4: 4, B4: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'F:6 C:3 F:3 C:6 G7:3 C:3 F:6 C:3 F:3 C:6 G7:3 C:3 C:9 C7:3 F:3 B:3 F:1 C7:2 F:3'
    },
    text: [
      'Änn- chen von Tha- rau ist’s, die mir ge- fällt, | sie ist mein Le- ben, mein Gut und mein Geld. | Änn- chen von Tha- rau hat wie- der ihr Herz | auf mich ge- rich- tet in Lieb und in Schmerz. | Änn- chen von Tha- rau, mein Reich- tum, mein Gut, | du mei- ne See- le, mein Fleisch und mein Blut!'
    ],
    band: { stil: 'fein' },
    melodie: [
      'C4:1.5 D4:0.5 C4:1 C4:1 F4:1 F4:1 G4:1.5 A4:0.5 G4:1 F4:3 E4:1 E4:1 E4:1 G4:1.5',
      'F4:0.5 E4:1 D4:1.5 E4:0.5 D4:1 C4:3 C4:1.5 D4:0.5 C4:1 C4:1 F4:1 F4:1 G4:1.5 A4:0.5',
      'G4:1 F4:3 E4:1 E4:1 E4:1 G4:1.5 F4:0.5 E4:1 D4:1.5 E4:0.5 D4:1 C4:3 C4:1.5 C4:0.5',
      'D4:1 E4:1 C4:1 D4:1 E4:1 E4:1 F4:1 G4:3 F4:1 G4:1 A4:1 B4:1.5 A4:0.5 G4:1',
      'F4:1 G4:1 E4:1 F4:3'
    ].join(' ')
  },
  {
    id: 'roeslein',
    name: 'Sah ein Knab ein Röslein stehn',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, G4: 2, A4: 3, H4: 4, 'C#5': 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'D:3 A7:3 D:1.5 G:1.5 G:1.5 D:1.5 D:3 A7:1.5 D:1.5 D:3 A7:3 D:3 D:1.5 A7:1.5 D:1.5 G:1.5 A7:1.5 D:1.5 G:1.5 D:1.5 A7:1.5 D:1.5'
    },
    text: [
      'Sah ein Knab _ ein Rös- lein stehn, | Rös- lein auf _ der Hei- den, | war so jung und mor- gen- schön, | lief er schnell, _ es nah zu sehn, | sah’s mit vie- _ len Freu- den. | Rös- lein, Rös- lein, Rös- _ lein rot, | Rös- lein auf der Hei- _ _ den.',
      'Kna- be sprach: _ Ich bre- che dich, | Rös- lein auf _ der Hei- den! | Rös- lein sprach: Ich ste- che dich, | dass du e- _ wig denkst an mich, | und ich will’s _ nicht lei- den. | Rös- lein, Rös- lein, Rös- _ lein rot, | Rös- lein auf der Hei- _ _ den.',
      'Und der wil- _ de Kna- be brach | Rös- lein auf _ der Hei- den; | Rös- lein wehr- te sich und stach, | half ihm doch _ kein Weh und Ach, | musst’ es e- _ ben lei- den. | Rös- lein, Rös- lein, Rös- _ lein rot, | Rös- lein auf der Hei- _ _ den.'
    ],
    band: { stil: 'fein' },
    melodie: [
      'F#4:1 F#4:0.5 A4:0.75 G4:0.25 F#4:0.5 E4:1 E4:0.5 E4:1.5 F#4:1 F#4:0.5 G4:0.5 A4:0.5 H4:0.5 H4:1.5',
      'A4:1.5 A4:1 G4:0.5 F#4:1 F#4:0.5 F#4:1 E4:0.5 D4:1.5 D4:1 D4:0.5 D4:0.5 E4:0.5 F#4:0.5 G4:1',
      'F#4:0.5 E4:1.5 F#4:1 F#4:0.5 A4:0.75 G4:0.25 F#4:0.5 F#4:1.5 E4:1.5 F#4:1 A4:0.5 H4:1 H4:0.5 A4:0.5',
      'H4:0.5 C#5:0.5 D5:1.5 D5:1 H4:0.5 A4:1 F#4:0.5 E4:0.75 F#4:0.25 E4:0.5 D4:1.5'
    ].join(' ')
  },
  {
    id: 'gruen',
    name: 'Grün, grün, grün sind alle meine Kleider',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 104,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, G4: 2, A4: 3, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'G:2 D7:4 G:2 G:2 D7:4 G:2 G:2 C:2 D7:2 G:2 G:2 D7:4 G:2'
    },
    text: [
      'Grün, grün, grün sind al- le mei- ne Klei- der, | grün, grün, grün ist al- les, was ich hab. | Da- rum _ lieb ich al- les, was so grün ist, | weil mein Schatz ein Jä- ger _ ist.',
      'Rot, rot, rot sind al- le mei- ne Klei- der, | rot, rot, rot ist al- les, was ich hab. | Da- rum _ lieb ich al- les, was so rot ist, | weil mein Schatz ein Rei- ter _ ist.',
      'Blau, blau, blau sind al- le mei- ne Klei- der, | blau, blau, blau ist al- les, was ich hab. | Da- rum _ lieb ich al- les, was so blau ist, | weil mein Schatz Ma- tro- se _ ist.',
      'Weiß, weiß, weiß sind al- le mei- ne Klei- der, | weiß, weiß, weiß ist al- les, was ich hab. | Da- rum _ lieb ich al- les, was so weiß ist, | weil mein Schatz ein Mül- ler _ ist.',
      'Bunt, bunt, bunt sind al- le mei- ne Klei- der, | bunt, bunt, bunt ist al- les, was ich hab. | Da- rum _ lieb ich al- les, was so bunt ist, | weil mein Schatz ein Ma- ler _ ist.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'G4:1 G4:1 A4:1 A4:1 F#4:0.5 F#4:0.5 E4:0.5 F#4:0.5 G4:1 D4:1 G4:1 G4:1 A4:1 A4:1',
      'F#4:0.5 F#4:0.5 E4:0.5 F#4:0.5 G4:2 H4:1 H4:0.5 D5:0.5 C5:1 C5:1 A4:0.5 A4:0.5 A4:0.5 C5:0.5',
      'H4:1 H4:1 G4:1 G4:1 A4:1 A4:1 F#4:1 E4:0.5 F#4:0.5 G4:2'
    ].join(' ')
  },
  {
    id: 'fuesse',
    name: 'Zeigt her eure Füße',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 144,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 1, A4: 2, H4: 3, 'C#5': 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'G:1 G:12 D:4 A7:4 D:4 A7:4 D:3 G:1 G:12 D:4 A7:4 D:4 A7:4 D:3'
    },
    text: [
      'Zeigt her eu- re Fü- ße, zeigt her eu- re Schuh | und se- het den flei- ßi- gen Wasch- _ frau- en zu! | Sie wa- schen, sie wa- schen, | sie wasch’n den gan- zen Tag, | sie wa- schen, sie wa- schen, | sie wasch’n den gan- zen Tag.',
      'Zeigt her eu- re Fü- ße, zeigt her eu- re Schuh | und se- het den flei- ßi- gen Wasch- _ frau- en zu! | Sie wrin- gen, sie wrin- gen, | sie wring’n den gan- zen Tag, | sie wrin- gen, sie wrin- gen, | sie wring’n den gan- zen Tag.',
      'Zeigt her eu- re Fü- ße, zeigt her eu- re Schuh | und se- het den flei- ßi- gen Wasch- _ frau- en zu! | Sie hän- gen, sie hän- gen, | sie häng’n den gan- zen Tag, | sie hän- gen, sie hän- gen, | sie häng’n den gan- zen Tag.',
      'Zeigt her eu- re Fü- ße, zeigt her eu- re Schuh | und se- het den flei- ßi- gen Wasch- _ frau- en zu! | Sie bü- geln, sie bü- geln, | sie büg’ln den gan- zen Tag, | sie bü- geln, sie bü- geln, | sie büg’ln den gan- zen Tag.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D4:1 G4:2 G4:1 H4:1 G4:2 G4:1 D4:1 G4:2 G4:1 H4:1 A4:3 H4:1 A4:2 H4:1',
      'C#5:1 D5:2 A4:1 H4:1 A4:1 G4:1 F#4:1 E4:1 D4:3 D4:1 G4:2 G4:1 H4:1 G4:2',
      'G4:1 D4:1 G4:1 G4:1 G4:1 H4:1 A4:3 H4:1 A4:2 H4:1 C#5:1 D5:2 A4:1 H4:1',
      'A4:1 G4:1 F#4:1 E4:1 D4:3'
    ].join(' ')
  },
  {
    id: 'laterne',
    name: 'Ich geh mit meiner Laterne',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 180,
    einzaehlen: 5,
    zuordnung: {
      5: { D4: 0, G4: 1, A4: 2, H4: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'G:1 G:12 D7:6 G:6 G:12 D7:6 G:6 G:12 D7:6 G:6 G:12 D7:6 G:5'
    },
    text: [
      'Ich geh’ mit mei- ner La- ter- ne | und mei- ne La- ter- ne mit mir. | Da o- ben leuch- ten die Ster- ne | und un- ten, da leuch- ten wir. | Mein Licht ist aus, | ich geh’ nach Haus, | ra- bim- mel, ra- bam- mel, ra- bum. | Mein Licht ist aus, | ich geh’ nach Haus, | ra- bim- mel, ra- bam- mel, ra- bum.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D4:1 G4:2 G4:1 H4:1 G4:1 H4:1 D5:3 H4:2 G4:1 A4:1 A4:1 A4:1 A4:1 H4:1',
      'A4:1 G4:5 D4:1 G4:2 G4:1 H4:1 G4:1 H4:1 D5:3 H4:2 G4:1 A4:2 A4:1 A4:1',
      'H4:1 A4:1 G4:5 H4:1 D5:2 H4:1 G4:2 H4:1 D5:2 H4:1 G4:2 G4:1 A4:1 A4:1',
      'A4:1 A4:1 H4:1 A4:1 G4:5 H4:1 D5:2 H4:1 G4:2 H4:1 D5:2 H4:1 G4:2 G4:1',
      'A4:1 A4:1 A4:1 A4:1 H4:1 A4:1 G4:5'
    ].join(' ')
  },
  {
    id: 'hansel',
    name: 'Spannenlanger Hansel',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      5: { F4: 0, G4: 1, A4: 2, B4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'F:4 C7:2 F:2 F:4 C7:2 F:2 F:2 B:2 C7:2 F:2 F:4 C7:2 F:2'
    },
    text: [
      'Span- nen- lan- ger Han- sel, | nu- del- di- cke Dirn’, | gehn wir in den Gar- ten, | schüt- teln wir die Birn’n. | Schüt- tel ich die gro- ßen, | schüt- telst du die klein’n, | wenn das Säck- lein voll ist, | gehn wir wie- der heim.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'F4:0.5 F4:0.5 F4:0.5 G4:0.5 A4:1 A4:1 G4:0.5 G4:0.5 G4:0.5 A4:0.5 F4:2 A4:0.5 A4:0.5 A4:0.5',
      'B4:0.5 C5:1 C5:1 B4:0.5 B4:0.5 B4:0.5 C5:0.5 A4:2 C5:0.5 C5:0.5 C5:0.5 C5:0.5 D5:1 D5:1',
      'B4:0.5 B4:0.5 B4:0.5 D5:0.5 C5:2 F4:0.5 F4:0.5 F4:0.5 G4:0.5 A4:1 A4:1 G4:0.5 G4:0.5 G4:0.5',
      'A4:0.5 F4:2'
    ].join(' ')
  },
  {
    id: 'brunnen',
    name: 'Am Brunnen vor dem Tore',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 5,
    zuordnung: {
      5: { F4: 0, G4: 1, A4: 2, B4: 2, C5: 3, D5: 4, F5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'F:1 F:12 C7:6 F:6 F:12 C7:6 F:6 C7:6 F:6 B:3 F:3 C7:6 C7:6 F:6 F:4 C7:2 F:6 F:4 C7:2 F:5'
    },
    text: [
      'Am Brun- nen vor dem To- re, | da steht ein Lin- den- baum; | ich träumt’ in sei- nem Schat- ten | so man- chen sü- _ ßen Traum. | Ich schnitt in sei- ne Rin- _ de | so man- ches lie- be Wort; | es zog in Freud und Lei- _ de | zu ihm mich im- mer _ fort, | zu ihm mich im- mer _ fort.',
      'Ich musst’ auch heu- te wan- dern | vor- bei in tie- fer Nacht, | da hab’ ich noch im Dun- kel | die Au- gen zu- _ ge- macht. | Und sei- ne Zwei- ge rausch- _ ten, | als rie- fen sie mir zu: | Komm her zu mir, Ge- sel- _ le, | hier findst du dei- ne _ Ruh’, | hier findst du dei- ne _ Ruh’!',
      'Die kal- ten Win- de blie- sen | mir grad ins An- ge- sicht; | der Hut flog mir vom Kop- fe, | ich wen- de- te _ mich nicht. | Nun bin ich man- che Stun- _ de | ent- fernt von je- nem Ort, | und im- mer hör’ ich’s rau- _ schen: | Du fän- dest Ru- he _ dort, | Du fän- dest Ru- he _ dort!'
    ],
    band: { stil: 'fein' },
    melodie: [
      'C5:1 C5:3 A4:1 A4:1 A4:1 A4:2 F4:3 F4:1 G4:3 A4:1 B4:1 G4:1 A4:5 C5:1',
      'C5:3 A4:1 A4:1 A4:1 A4:2 F4:3 F4:1 G4:3 A4:1 C5:0.667 B4:0.667 G4:0.666 F4:5 F4:1',
      'G4:3 G4:1 G4:1 G4:1 A4:1.5 B4:0.5 C5:3 C5:1 D5:3 C5:1 A4:1 F4:1 G4:5 G4:1',
      'G4:3 G4:1 G4:1 G4:1 A4:1.5 B4:0.5 C5:3 C5:1 F5:2 C5:1 A4:1 B4:1 G4:1 C5:5',
      'C5:1 F5:2 C5:1 A4:1 B4:1 G4:1 F4:5'
    ].join(' ')
  },
  {
    id: 'augustin',
    name: 'O du lieber Augustin',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, G4: 0, A4: 1, H4: 1, C5: 2, D5: 3, E5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:6 D7:3 G:3 G:6 D7:3 G:3 D7:3 G:3 D7:3 G:3 G:6 D7:3 G:3'
    },
    text: [
      'O du lie- ber Au- gus- tin, | Au- gus- tin, Au- gus- tin, | O du lie- ber Au- gus- tin, | al- les ist hin. | Geld ist weg, Mäd’l ist weg, | al- les hin, Au- gus- tin. | O du lie- ber Au- gus- tin, | al- les ist hin.',
      'O du lie- ber Au- gus- tin, | Au- gus- tin, Au- gus- tin, | O du lie- ber Au- gus- tin, | al- les ist hin. | Rock ist weg, Stock ist weg, | Au- gus- tin liegt im Dreck. | O du lie- ber Au- gus- tin, | al- les ist hin.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'D5:1.5 E5:0.5 D5:0.5 C5:0.5 H4:1 G4:1 G4:1 A4:1 D4:1 D4:1 H4:1 G4:1 G4:1 D5:1.5',
      'E5:0.5 D5:0.5 C5:0.5 H4:1 G4:1 G4:1 A4:1 D4:1 D4:1 G4:3 A4:1 D4:1 D4:1 H4:1',
      'G4:1 G4:1 A4:1 D4:1 D4:1 H4:1 G4:1 G4:1 D5:1.5 E5:0.5 D5:0.5 C5:0.5 H4:1 G4:1',
      'G4:1 A4:1 D4:1 D4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'london',
    name: 'London Bridge Is Falling Down',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 92,
    einzaehlen: 4,
    zuordnung: {
      5: { F4: 0, G4: 0, A4: 1, B4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'F:4 C7:2 F:2 F:4 C7:2 F:2'
    },
    text: [
      'Lon- don Bridge is fall- ing down, | fall- ing down, | fall- ing down, | Lon- don Bridge is fall- ing down, | my fair la- dy.',
      'Build it up with wood and clay, | wood and clay, | wood and clay, | Build it up with wood and clay, | my fair la- dy.'
    ],
    band: { stil: 'pub' },
    melodie: [
      'C5:0.75 D5:0.25 C5:0.5 B4:0.5 A4:0.5 B4:0.5 C5:1 G4:0.5 A4:0.5 B4:1 A4:0.5 B4:0.5 C5:1 C5:0.75',
      'D5:0.25 C5:0.5 B4:0.5 A4:0.5 B4:0.5 C5:1 G4:1 C5:1 A4:0.5 F4:1.5'
    ].join(' ')
  },
  {
    id: 'twinkle',
    name: 'Twinkle, Twinkle, Little Star',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:4 F:2 C:2 F:2 C:2 G7:2 C:2 C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2 C:4 F:2 C:2 F:2 C:2 G7:2 C:2'
    },
    text: [
      'Twin- kle, twin- kle, lit- tle star, | how I won- der what you are! | Up a- bove the world so high, | like a dia- mond in the sky. | Twin- kle, twin- kle, lit- tle star, | how I won- der what you are!',
      'When the bla- zing sun is gone, | when he noth- ing shines u- pon, | then you show your lit- tle light, | twin- kle, twin- kle, all the night. | Twin- kle, twin- kle, lit- tle star, | how I won- der what you are!'
    ],
    band: { stil: 'fein' },
    melodie: [
      'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2',
      'G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2',
      'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2'
    ].join(' ')
  },
  {
    id: 'amazing',
    name: 'Amazing Grace',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 2,
    zuordnung: {
      5: { D4: 0, E4: 1, G4: 2, A4: 2, H4: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'G:1 G:3 G:3 C:3 G:3 G:3 G:3 D7:2 G:1 G:3 G:3 C:3 G:3 G:3 G:2 D7:1 G:2'
    },
    text: [
      'A- maz- ing _ grace, how sweet the sound, | that saved a _ wretch like me! | I once _ was _ lost, but now _ am _ found, | was blind, but _ now I see.',
      '’Twas grace that _ taught my heart to fear, | and grace my _ fears re- lieved; | how pre- _ cious _ did that grace _ ap- _ pear | the hour I _ first be- lieved!'
    ],
    band: { stil: 'fein' },
    melodie: [
      'D4:1 G4:2 H4:0.5 G4:0.5 H4:2 A4:1 G4:2 E4:1 D4:2 D4:1 G4:2 H4:0.5 G4:0.5 H4:2',
      'A4:1 D5:2 H4:1 D5:1.5 H4:0.5 D5:0.5 H4:0.5 G4:2 D4:1 E4:1.5 G4:0.5 G4:0.5 E4:0.5 D4:2',
      'D4:1 G4:2 H4:0.5 G4:0.5 H4:2 A4:1 G4:2'
    ].join(' ')
  },
  {
    id: 'susanna',
    name: 'Oh! Susanna',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { G4: 0, A4: 1, H4: 2, C5: 3, D5: 3, E5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'G:1 G:12 D7:4 G:8 G:2 D7:2 G:4 C:8 G:4 D7:4 G:8 G:2 D7:2 G:3'
    },
    text: [
      'I _ come from A- la- ba- ma with my ban- jo on my knee, | I’m _ going to Loui- si- a- na, my _ true love for to see. | Oh! Su- san- na, oh, don’t you cry for me, | I’ve _ come from A- la- ba- ma with my ban- jo on my knee.'
    ],
    band: { stil: 'pub' },
    melodie: [
      'G4:0.5 A4:0.5 H4:1 D5:1 D5:1.5 E5:0.5 D5:1 H4:1 G4:1.5 A4:0.5 H4:1 H4:1 A4:1 G4:1',
      'A4:3 G4:0.5 A4:0.5 H4:1 D5:1 D5:1.5 E5:0.5 D5:1 H4:1 G4:1.5 A4:0.5 H4:1 H4:1 A4:1',
      'A4:1 G4:4 C5:2 C5:2 E5:1 E5:2 E5:1 D5:1 D5:1 H4:1 G4:1 A4:3 G4:0.5 A4:0.5',
      'H4:1 D5:1 D5:1.5 E5:0.5 D5:1 H4:1 G4:1.5 A4:0.5 H4:1 H4:1 A4:1 A4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'avignon',
    name: 'Sur le pont d’Avignon',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 92,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, 'F#4': 0, G4: 1, A4: 2, H4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'G:2 D7:2 G:2 D7:2 G:2 D7:2 G:2 D7:1 G:1 G:2 D7:1 G:1 G:2 D7:1 G:1 G:2 D7:2 G:2 D7:2 G:2 D7:2 G:2 D7:1 G:1'
    },
    text: [
      'Sur le pont d’A- vi- gnon, | l’on y dan- se, l’on y dan- se, | sur le pont d’A- vi- gnon, | l’on y dan- se tous en rond. | Les mes- sieurs font comme ça, | les da- mes font comme ça. | Sur le pont d’A- vi- gnon, | l’on y dan- se, l’on y dan- se, | sur le pont d’A- vi- gnon, | l’on y dan- se tous en rond.'
    ],
    band: { stil: 'blas' },
    melodie: [
      'G4:0.5 G4:0.5 G4:1 A4:0.5 A4:0.5 A4:1 H4:0.75 C5:0.25 D5:0.5 G4:0.5 F#4:0.75 G4:0.25 A4:0.5 D4:0.5',
      'G4:0.5 G4:0.5 G4:1 A4:0.5 A4:0.5 A4:1 H4:0.75 C5:0.25 D5:0.5 G4:0.5 A4:0.5 F#4:0.5 G4:1 G4:0.75',
      'G4:0.25 G4:0.5 G4:0.5 A4:1 G4:1 G4:0.75 G4:0.25 G4:0.5 G4:0.5 A4:1 G4:1 G4:0.5 G4:0.5 G4:1',
      'A4:0.5 A4:0.5 A4:1 H4:0.75 C5:0.25 D5:0.5 G4:0.5 F#4:0.75 G4:0.25 A4:0.5 D4:0.5 G4:0.5 G4:0.5 G4:1',
      'A4:0.5 A4:0.5 A4:1 H4:0.75 C5:0.25 D5:0.5 G4:0.5 A4:0.5 F#4:0.5 G4:1'
    ].join(' ')
  },
  {
    id: 'washerwoman',
    name: 'The Irish Washerwoman',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 190,
    einzaehlen: 6,
    zuordnung: {
      5: { D4: 0, E4: 0, G4: 0, A4: 1, H4: 1, C5: 2, D5: 3, E5: 3, 'F#5': 4, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:6 G:6 Am:6 D7:6 G:6 G:6 C:3 D7:3 G:6 G:6 G:6 D7:6 D7:6 C:3 G:3 D7:3 G:3 C:3 D7:3 G:6'
    },
    band: { stil: 'pub' },
    melodie: [
      'H4:1 G4:1 G4:1 D4:1 G4:1 G4:1 H4:1 G4:1 H4:1 D5:1 C5:1 H4:1 C5:1 A4:1',
      'A4:1 E4:1 A4:1 A4:1 C5:1 A4:1 C5:1 E5:1 D5:1 C5:1 H4:1 G4:1 G4:1 D4:1',
      'G4:1 G4:1 H4:1 G4:1 H4:1 D5:1 C5:1 H4:1 C5:1 H4:1 C5:1 A4:1 D5:1 C5:1',
      'H4:1 G4:1 G4:1 G4:3 G5:1 D5:1 G5:1 G5:1 D5:1 G5:1 G5:1 D5:1 G5:1 H5:1',
      'A5:1 G5:1 F#5:1 D5:1 F#5:1 F#5:1 D5:1 F#5:1 F#5:1 D5:1 F#5:1 A5:1 G5:1 F#5:1',
      'E5:1 G5:1 G5:1 D5:1 G5:1 G5:1 C5:1 G5:1 G5:1 H4:1 G5:1 G5:1 C5:1 H4:1',
      'C5:1 A4:1 D5:1 C5:1 H4:1 G4:1 G4:1 G4:3'
    ].join(' ')
  },
  {
    id: 'garryowen',
    name: 'Garryowen',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 192,
    einzaehlen: 5,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 1, C5: 2, D5: 2, E5: 3, 'F#5': 3, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 2,
      akkorde: 'G:2 G:6 G:6 G:6 D7:6 G:6 G:6 G:6 D7:6 G:6 G:6 C:6 C:6 G:6 G:6 G:6 D:4'
    },
    band: { stil: 'pub' },
    melodie: [
      'G5:1 F#5:1 E5:1 D5:1 C5:1 H4:1 A4:1 G4:1 H4:1 C5:1 H4:1 H4:1 G5:1 F#5:1',
      'E5:1 D5:1 C5:1 H4:1 A4:1 G4:1 A4:1 H4:1 A4:1 A4:1 G5:1 F#5:1 E5:1 D5:1',
      'C5:1 H4:1 A4:1 G4:1 H4:1 C5:1 H4:1 H4:2 C5:1 D5:1 E5:1 F#5:1 G5:1 D5:1',
      'H4:1 A4:1 H4:1 A4:1 A4:1 H4:1 C5:1 D5:2 H4:1 D5:2 H4:1 D5:2 H4:1 D5:1',
      'G5:1 F#5:1 E5:2 C5:1 E5:2 C5:1 E5:2 C5:1 E5:2 F#5:1 G5:2 A5:1 H5:2 A5:1',
      'G5:1 F#5:1 E5:1 D5:1 H4:1 C5:1 D5:1 E5:1 F#5:1 G5:1 D5:1 H4:1 A4:1 H4:1',
      'A4:1 A4:1'
    ].join(' ')
  },
  {
    id: 'brianboru',
    name: 'Brian Boru’s March',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 176,
    einzaehlen: 5,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 1, C5: 2, D5: 3, E5: 4, G5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 2,
      akkorde: 'Am:2 Am:6 Am:6 G:6 G:6 Am:6 Am:6 Am:3 Em:3 Am:6 Am:6 Am:6 G:6 G:6 Am:6 Am:6 Am:3 Em:3 Am:4'
    },
    band: { stil: 'pub' },
    melodie: [
      'E5:1 D5:1 C5:1 H4:1 A4:1 A4:1 E5:1 D5:1 C5:1 H4:1 A4:1 A4:1 D5:1 C5:1',
      'H4:1 A4:1 G4:1 G4:1 D5:1 C5:1 H4:1 A4:1 G4:1 G4:1 E5:1 D5:1 C5:1 H4:1',
      'A4:1 A4:1 E5:1 D5:1 C5:1 H4:1 A4:1 A4:2 G4:1 A4:1 C5:1 D5:1 E5:2 D5:1',
      'C5:1 A4:1 A4:1 A4:2 G4:1 A4:1 C5:1 D5:1 E5:2 D5:1 E5:2 D5:1 E5:1 D5:1',
      'C5:1 G4:1 H4:1 C5:1 D5:2 G5:1 D5:2 G5:1 D5:1 H4:1 G4:1 A4:1 C5:1 D5:1',
      'E5:2 D5:1 E5:2 D5:1 E5:1 D5:1 C5:1 A4:1 C5:1 D5:1 E5:2 D5:1 C5:1 A4:1',
      'A4:1 A4:1'
    ].join(' ')
  },
  {
    id: 'sibheag',
    name: 'Sí Bheag, Sí Mhór',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 108,
    einzaehlen: 5,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, A4: 0, H4: 1, 'C#5': 1, D5: 2, E5: 3, 'F#5': 4, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'D:1 D:3 D:3 G:3 D:3 G:3 A7:3 D:3 Hm:3 G:3 D:3 D:3 Hm:3 Em:3 A7:3 D:3 D:3 D:3 A:3 G:3 D:3 A:3 D:3 G:3 D:3 D:3 Hm:3 Em:3 A:3 G:3 A7:3 D:3 D:2'
    },
    band: { stil: 'fein' },
    melodie: [
      'D5:0.5 E5:0.5 F#5:1.5 E5:0.5 D5:1 D5:1 D5:0.5 E5:0.5 D5:1 H4:2 A4:1 F#4:2 A4:1 H4:0.5',
      'A4:0.5 H4:0.5 C#5:0.5 D5:1 E5:2 D5:0.5 E5:0.5 F#5:1 F#5:1 E5:1 D5:2 F#5:1 H4:2 E5:1',
      'A4:2 D5:1 F#4:2 E4:1 D4:2 E5:1 H4:2 E5:1 A4:2 D5:0.5 C#5:0.5 D5:3 D5:2 D5:0.5',
      'E5:0.5 F#5:1 F#5:0.5 E5:0.5 D5:1 E5:0.5 D5:0.5 E5:0.5 F#5:0.5 A5:1 H5:2 A5:1 F#5:2 E5:0.5',
      'D5:0.5 E5:2 A5:1 F#5:2 E5:1 D5:2 H4:1 A4:2 H4:0.5 A4:0.5 F#4:2 E4:1 D4:2 F#5:1',
      'H4:2 E5:1 A4:2 A5:1 H5:0.5 A5:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5 E5:2 D5:0.5 C#5:0.5 D5:3',
      'D5:2'
    ].join(' ')
  },
  {
    id: 'swallowtail',
    name: 'The Swallowtail Jig',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 190,
    einzaehlen: 6,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 1, C5: 2, D5: 2, E5: 2, 'F#5': 3, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'Am:6 Am:6 G:6 G:6 Am:6 Am:6 G:6 Am:6 Am:6 Am:6 Am:6 G:6 Am:6 Am:6 G:6 Am:6'
    },
    band: { stil: 'pub' },
    melodie: [
      'C5:1 H4:1 A4:1 E5:1 A4:1 A4:1 C5:1 H4:1 A4:1 E5:1 D5:1 C5:1 H4:1 G4:1',
      'G4:1 D5:1 G4:1 G4:1 G5:1 F#5:1 E5:1 D5:1 C5:1 H4:1 C5:1 H4:1 A4:1 E5:1',
      'A4:1 A4:1 C5:1 H4:1 A4:1 E5:2 F#5:1 G5:1 F#5:1 E5:1 D5:1 C5:1 H4:1 C5:1',
      'H4:1 A4:1 A4:2 D5:1 E5:1 F#5:1 G5:1 A5:2 H5:1 A5:2 H5:1 A5:1 G5:1 E5:1',
      'E5:1 F#5:1 G5:1 A5:2 H5:1 A5:1 G5:1 E5:1 G5:2 D5:1 E5:1 F#5:1 G5:1 A5:2',
      'H5:1 A5:2 H5:1 A5:1 G5:1 E5:1 G5:1 F#5:1 E5:1 D5:1 C5:1 H4:1 C5:1 H4:1',
      'A4:1 A4:3'
    ].join(' ')
  },
  {
    id: 'maggie',
    name: 'Drowsy Maggie',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, A4: 1, H4: 1, 'C#5': 1, D5: 2, E5: 3, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'Em:4 Em:2 D:2 Em:4 G:2 D:2 Em:4 Em:2 D:2 Em:4 G:2 D:2 D:2 A7:2 D:2 A7:2 D:2 A7:2 G:2 D:2 D:2 A7:2 D:2 A7:2 D:4 G:2 D:2'
    },
    band: { stil: 'pub' },
    melodie: [
      'E4:1 H4:0.5 E4:0.5 D5:0.5 E4:0.5 H4:0.5 E4:0.5 E4:1 H4:0.5 E4:0.5 A4:0.5 F#4:0.5 D4:0.5 F#4:0.5',
      'E4:1 H4:0.5 E4:0.5 D5:0.5 E4:0.5 H4:0.5 E4:0.5 H4:0.5 A4:0.5 H4:0.5 C#5:0.5 D5:0.5 A4:0.5 F#4:0.5',
      'D4:0.5 E4:1 H4:0.5 E4:0.5 D5:0.5 E4:0.5 H4:0.5 E4:0.5 E4:1 H4:0.5 E4:0.5 A4:0.5 F#4:0.5 D4:0.5',
      'F#4:0.5 E4:1 H4:0.5 E4:0.5 D5:0.5 E4:0.5 H4:0.5 E4:0.5 H4:0.5 A4:0.5 H4:0.5 C#5:0.5 D5:0.5 A4:0.5',
      'F#4:0.5 D4:0.5 D5:1 F#5:0.5 D5:0.5 C#5:1 E5:0.5 C#5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5:0.5 A5:0.5 F#5:0.5',
      'G5:0.5 E5:0.5 D5:1 F#5:0.5 D5:0.5 C#5:1 E5:0.5 C#5:0.5 H4:0.5 A4:0.5 H4:0.5 C#5:0.5 D5:0.5 A4:0.5',
      'F#4:0.5 A4:0.5 D5:1 F#5:0.5 D5:0.5 C#5:1 E5:0.5 C#5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5:0.5 A5:0.5 F#5:0.5',
      'G5:0.5 E5:0.5 A5:0.5 F#5:0.5 G5:0.5 E5:0.5 F#5:0.5 D5:0.5 E5:0.5 D5:0.5 H4:0.5 A4:0.5 H4:0.5 C#5:0.5',
      'D5:0.5 A4:0.5 F#4:0.5 D4:0.5'
    ].join(' ')
  },
  {
    id: 'rockyroad',
    name: 'The Rocky Road to Dublin',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 196,
    einzaehlen: 6,
    zuordnung: {
      5: { E4: 0, G4: 0, A4: 0, H4: 1, C5: 2, D5: 2, E5: 3, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'Am:3 G:3 Am:3 Am:6 G:3 Am:3 G:3 Am:3 G:9 Am:3 D:3 G:3 Am:3 D:3 G:3 Am:3 D:3 G:3 G:9 Am:3 D:3 G:3 Am:6 G:3 Em:3 D:3 Em:3 G:9'
    },
    band: { stil: 'pub' },
    melodie: [
      'E5:1 F#5:1 E5:1 D5:2 H4:1 A4:3 E4:2 A4:1 A4:2 A4:1 H4:1 C5:1 D5:1 E5:1',
      'F#5:1 E5:1 D5:2 H4:1 A4:2 C5:1 H4:2 G4:1 G4:2 A4:1 H4:1 C5:1 D5:1 E5:2',
      'A5:1 A5:2 F#5:1 G5:3 E5:2 A5:1 A5:2 F#5:1 G5:2 D5:1 E5:2 A5:1 A5:2 F#5:1',
      'G5:2 E5:1 D5:2 H4:1 G4:2 A4:1 H4:1 C5:1 D5:1 E5:2 A5:1 A5:2 F#5:1 G5:3',
      'E5:2 A5:1 A5:2 A4:1 H4:1 C5:1 D5:1 E5:1 F#5:1 G5:1 F#5:1 G5:1 A5:1 G5:2',
      'E5:1 D5:2 H4:1 G4:2 A4:1 H4:3'
    ].join(' ')
  },
  {
    id: 'countydown',
    name: 'The Star of the County Down',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { H3: 0, D4: 1, E4: 2, G4: 3, A4: 4, H4: 4, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'Em:1 Em:4 G:2 D:2 Em:4 D:4 Em:4 G:2 D:2 Em:4 Em:4 G:4 D:4 Em:4 D:4 Em:4 G:2 D:2 Em:4 Em:3'
    },
    band: { stil: 'pub' },
    melodie: [
      'H3:0.5 D4:0.5 E4:1 E4:1 E4:1 D4:0.5 E4:0.5 G4:1 G4:1 A4:1 G4:0.5 A4:0.5 H4:1 A4:0.5',
      'G4:0.5 E4:1 D4:0.5 H3:0.5 D4:3 H3:0.5 D4:0.5 E4:1 E4:1 E4:1 D4:0.5 E4:0.5 G4:1 G4:1',
      'A4:1 G4:0.5 A4:0.5 H4:1 A4:0.5 G4:0.5 E4:1 E4:1 E4:3 H4:0.5 C5:0.5 D5:1 H4:1 H4:1',
      'A4:0.5 G4:0.5 A4:1 A4:1 A4:1 G4:0.5 A4:0.5 H4:1 A4:0.5 G4:0.5 E4:1 D4:0.5 H3:0.5 D4:3',
      'H3:0.5 D4:0.5 E4:1 E4:1 E4:1 D4:0.5 E4:0.5 G4:1 G4:1 A4:1 G4:0.5 A4:0.5 H4:1 A4:0.5',
      'G4:0.5 E4:1 E4:1 E4:3'
    ].join(' ')
  },
  {
    id: 'molly',
    name: 'Molly Malone',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 116,
    einzaehlen: 5,
    zuordnung: {
      5: { D4: 0, G4: 1, A4: 2, H4: 3, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'G:1 G:3 G:3 Am:3 D7:3 G:3 G:3 A7:3 D7:3 G:3 G:3 Am:3 D7:3 G:3 G:3 G:2 D7:1 G:3 G:3 Em:3 Am:3 D7:3 G:3 G:3 G:2 D7:1 G:2'
    },
    band: {
      stil: 'pub', refrain: 45,
      gegen: 'P:1 H3:3 D4:2 H3:1 C4:3 A3:2 F#3:1 G3:3 H3:2 D4:1 C#4:3 D4:2 C4:1 H3:3 D4:2 H3:1 C4:2 E4:1 F#4:2 D4:1 D4:3 H3:2 D4:1 H3:1 D4:1 C4:1 H3:1 D4:1 G4:1 D4:3 E4:2 H3:1 C4:3 F#4:2 D4:1 G4:3 D4:2 H3:1 D4:2 C4:1 H3:2'
    },
    text: [
      'In Dub- lin’s fair ci- ty, where girls are so pret- ty, | I first set my eyes on sweet Mol- ly Ma- lone, | as she wheeled her wheel- bar- row through streets broad and nar- row, | Cry- ing “Cock- les and mus- sels, a- live, a- live, oh!” | A- live, a- live, oh! _ A- live, a- live, oh! _ | Cry- ing “Cock- les and mus- sels, a- live, a- live, oh!”',
      'She was a fish- mon- ger, but sure ’twas no won- der, | for so were her fa- ther and mo- ther be- fore, | and they each wheeled their bar- row through streets broad and nar- row, | Cry- ing “Cock- les and mus- sels, a- live, a- live, oh!” | A- live, a- live, oh! _ A- live, a- live, oh! _ | Cry- ing “Cock- les and mus- sels, a- live, a- live, oh!”',
      'She died of a fe- ver, and no one could save her, | and that was the end of sweet Mol- ly Ma- lone, | but her ghost wheels her bar- row through streets broad and nar- row, | Cry- ing “Cock- les and mus- sels, a- live, a- live, oh!” | A- live, a- live, oh! _ A- live, a- live, oh! _ | Cry- ing “Cock- les and mus- sels, a- live, a- live, oh!”'
    ],
    melodie: [
      'D4:1 G4:1 G4:1.5 G4:0.5 G4:0.5 H4:1.5 G4:1 A4:1 A4:1.5 A4:0.5 A4:0.5 C5:1.5 A4:1 H4:1',
      'A4:1 G4:1 D5:1 C5:1 H4:1 H4:0.5 A4:1.5 A4:1 A4:2 D4:0.5 D4:0.5 G4:1 G4:1.5 G4:0.5',
      'G4:0.5 H4:1.5 G4:1 A4:1 A4:1.5 A4:0.5 A4:0.5 C5:1.5 A4:0.5 A4:0.5 H4:0.5 D5:1.5 C5:1 H4:0.5',
      'D5:1.5 C5:1 H4:1.5 G4:0.5 A4:1 G4:2 D4:1 G4:1.5 G4:0.5 G4:1 G4:0.5 H4:1.5 G4:1 A4:1.5',
      'A4:0.5 A4:1 A4:0.5 C5:1.5 A4:0.5 A4:0.5 H4:0.5 D5:1.5 C5:1 H4:0.5 D5:1.5 C5:1 H4:1.5 G4:0.5',
      'A4:1 G4:2'
    ].join(' ')
  },
  {
    id: 'dannyboy',
    name: 'Danny Boy',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 144,
    einzaehlen: 5,
    zuordnung: {
      5: { E4: 0, 'F#4': 0, G4: 0, A4: 1, H4: 2, C5: 3, D5: 3, E5: 4, 'F#5': 4, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 3,
      akkorde: 'G:3 G:8 C:8 G:8 D7:8 G:8 C:8 G:4 D7:4 G:8 G:4 C:4 G:8 Em:4 G:4 D7:8 G:4 C:4 G:8 G:4 C:2 D7:2 G:4'
    },
    band: {
      stil: 'fein', refrain: 64,
      akkorde: 'G:3 G:4 G7:4 C:4 Am:4 G:4 Em:4 A7:4 D7:4 G:4 G7:4 C:5 D7:3 G:4 D7:4 G:5 D7:3 G:4 C:4 G:5 D7:3 Em:4 G:4 A7:4 D7:4 G:4 C:4 G:4 Em:4 G:4 Am:2 D7:2 G:4',
      gegen: 'P:3 G3:2 D3:2 F3:3 D3:1 E3:4 C3:2 E3:2 G3:2 H3:2 G3:2 E3:2 E3:2 C#3:2 D3:2 F#3:2 H3:2 G3:2 F3:2 H3:2 C4:3 G3:2 F#3:1 A3:2 D4:2 H3:2 C4:2 F#3:2 G3:1 H3:1 C4:1 D4:1 D4:1 C4:3 H3:4 C4:2 E4:2 D4:3 H3:2 A3:1 C4:2 H3:4 D4:2 G3:2 C#4:2 E4:2 F#4:1 E4:1 D4:1 C4:1 D4:4 E4:2 C4:2 H3:2 D4:2 E4:2 H3:2 D4:2 H3:2 C4:2 C4:1 A3:1 H3:4'
    },
    text: [
      'Oh, Dan- ny boy, the pipes, the pipes are call- _ ing, | from glen to glen, and down the moun- tain side. | The sum- mer’s gone, and all the ro- ses fall- _ ing, | it’s you, it’s you must go and I must bide. | But come ye back when sum- mer’s in the mea- _ dow, | or when the val- ley’s hushed and white with snow. | It’s I’ll be here in sun- shine or in sha- _ dow, | oh, Dan- ny Boy, oh, Dan- ny Boy, I love you so!',
      'But when ye come, and all the flowers are dy- _ ing, | if I am dead, as dead I well may be, | ye’ll come and find the place where I am ly- _ ing, | and kneel and say an A- vé there for me. | And I shall hear, though soft you tread a- bove _ me, | and all my grave will warm- er, sweet- er be, | for you will bend and tell me that you love _ me, | and I shall sleep in peace un- til you come to me!'
    ],
    melodie: [
      'F#4:1 G4:1 A4:1 H4:3 A4:1 H4:1 E5:1 D5:1 H4:1 A4:1 G4:1 E4:3 G4:1 H4:1',
      'C5:1 D5:3 E5:1 D5:1 H4:1 G4:1 H4:1 A4:5 F#4:1 G4:1 A4:1 H4:3 A4:1 H4:1',
      'E5:1 D5:1 H4:1 A4:1 G4:1 E4:3 F#4:1 G4:1 A4:1 H4:3 C5:1 H4:1 A4:1 G4:1',
      'A4:1 G4:5 D5:1 E5:1 F#5:1 G5:3 F#5:1 F#5:1 E5:1 D5:1 E5:1 D5:1 H4:1 G4:3',
      'D5:1 E5:1 F#5:1 G5:3 F#5:1 F#5:1 E5:1 D5:1 H4:1 A4:5 D5:1 D5:1 D5:1 H5:3',
      'A5:1 A5:1 G5:1 E5:1 G5:1 D5:1 H4:1 G4:3 F#4:1 G4:1 A4:1 H4:1 E5:1 D5:1',
      'H4:1 A4:1 G4:1 E4:1 F#4:1 G4:4'
    ].join(' ')
  },
  {
    id: 'tellma',
    name: 'I’ll Tell Me Ma',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 184,
    einzaehlen: 7,
    zuordnung: {
      5: { A4: 0, H4: 0, 'C#5': 1, D5: 1, E5: 2, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'D:1 D:4 D:4 A7:4 D:4 D:4 D:4 A7:4 D:4 D:4 G:4 D:4 A7:4 D:4 G:4 D:2 A7:2 D:4'
    },
    band: { stil: 'pub' },
    text: [
      'I’ll tell me ma, when I get home, | the boys won’t leave the girls a- lone. _ | Pulled me hair, and stole my comb, | but that’s all right, till I go home. | She is hand- some, she is pret- ty, | she’s the belle of Bel- fast ci- ty. | She is court- ing one, two, three. | Pray, can you tell me who~is she?',
      'The wind, the wind, the wind blows high, | the rain comes fall- ing from the sky. _ | Let the boys say what they will, | for all the boys are fight- ing~for her. | She is hand- some, she is pret- ty, | she’s the belle of Bel- fast ci- ty. | She is court- ing one, two, three. | Pray, can you tell me who~is she?'
    ],
    melodie: [
      'A4:1 A4:1 D5:1 F#5:1 F#5:1 G5:1 F#5:1 F#5:1 G5:1 F#5:1 E5:1 E5:1 F#5:1 E5:1',
      'D5:1 D5:1 D5:1 A4:1 D5:1 F#5:1 F#5:1 G5:1 F#5:1 F#5:1 G5:1 F#5:1 E5:1 E5:1',
      'F#5:1 E5:1 D5:1 D5:2 A5:1 A5:1 A5:1 F#5:1 G5:1 G5:1 G5:1 E5:1 F#5:1 F#5:1',
      'F#5:1 D5:1 E5:1 C#5:1 H4:1 A4:1 A5:1 A5:1 A5:1 F#5:1 G5:1 G5:1 G5:2 F#5:1',
      'F#5:1 E5:1 F#5:1 E5:1 D5:1 D5:2'
    ].join(' ')
  },
  {
    id: 'minstrel',
    name: 'The Minstrel Boy',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 96,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, G4: 0, A4: 1, H4: 2, C5: 3, D5: 3, 'D#5': 3, E5: 3, 'F#5': 3, G5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'G:1 G:4 G:4 C:2 G:2 D7:2 G:2 G:4 G:4 C:2 G:2 D7:2 G:2 G:2 Em:2 D:4 Em:2 H7:2 Em:2 G:2 G:4 G:4 C:2 G:2 D7:2 G:1'
    },
    band: { stil: 'pub' },
    text: [
      'The Min- strel Boy _ to the war is gone, | in the ranks of death _ you’ll _ find him; | his fa- ther’s sword _ he has gird- ed on, | and his wild harp slung _ be- _ hind him. | “Land of Song!” said the war- rior bard, | “though all the world be- trays _ _ thee, | one sword, at least, _ thy _ rights shall guard, | one _ faith- ful harp _ shall _ praise thee!”',
      'The Min- strel fell! _ But the foe- man’s chain | could not bring that proud _ soul _ un- der; | the harp he loved _ ne’er _ spoke a- gain, | for he tore its chords _ a- _ sun- der, | and said, “No chains shall sul- ly thee, | thou soul of love and brav- _ _ ery! | Thy songs were made _ for the pure and free, | they shall nev- er sound _ in _ slav- ery!”'
    ],
    melodie: [
      'D4:1 G4:1.5 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 H4:1 D5:1 G5:1 F#5:0.5 G5:0.5 E5:1 D5:1',
      'H4:0.5 C5:0.5 D5:0.5 H4:0.5 A4:2 G4:1 D4:1 G4:1.5 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 H4:1',
      'D5:1 G5:1 F#5:0.5 G5:0.5 E5:1 D5:1 H4:0.5 C5:0.5 D5:0.5 H4:0.5 A4:2 G4:2 G5:1 F#5:1',
      'E5:1 F#5:0.5 G5:0.5 F#5:1 E5:1 D5:1.5 D#5:0.5 E5:1.5 H4:0.5 H4:1 D#5:1 E5:1 F#5:0.5 G5:0.5',
      'G5:1.5 D4:0.5 G4:1.5 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 H4:1 D5:1 G5:1 F#5:0.5 G5:0.5 E5:1',
      'D5:1 H4:0.5 C5:0.5 D5:0.5 H4:0.5 A4:2 G4:1'
    ].join(' ')
  },
  {
    id: 'lastrose',
    name: 'The Last Rose of Summer',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 80,
    einzaehlen: 2,
    zuordnung: {
      5: { D4: 0, E4: 1, 'F#4': 2, A4: 3, B4: 3, H4: 4, 'C#5': 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'D:1 D:2 G:1 D:3 D:2 A7:1 D:3 D:2 G:1 D:3 D:2 A7:1 D:3 G:2 A7:1 D:3 G:2 F#7:1 Hm:2 D:1 D:2 G:1 D:3 D:2 A7:1 D:2'
    },
    band: { stil: 'fein' },
    text: [
      '’Tis the last rose _ of _ sum- mer, left _ bloom- _ ing a- _ lone; | all her love- ly _ com- _ pan- ions are _ fad- _ ed and _ gone; | no _ flow- er of her kin- dred, no _ rose- _ bud is nigh _ _ | to re- flect back _ her _ blush- es, or _ give _ _ sigh for sigh.',
      'I’ll not leave thee, _ thou _ lone one, to _ pine _ on the _ stem; | since the love- ly _ are _ sleep- ing, go, _ sleep _ thou with _ them. | Thus _ kind- ly I _ scat- ter thy _ leaves _ o’er the bed, _ _ | where thy mates of _ the _ gar- den lie _ scent- _ _ less and dead.',
      'So soon may _ I _ _ fol- low, when _ friend- _ ships de- _ cay, | and from love’s shin- _ ing _ cir- cle the _ gems _ drop a- _ way. | When _ true _ hearts lie with- ered, and _ fond _ ones are flown, _ _ | oh! who would _ _ in- _ hab- it this _ bleak _ _ world a- lone?'
    ],
    melodie: [
      'D4:0.5 E4:0.5 F#4:1 D5:0.5 C#5:0.5 H4:0.5 A4:0.5 A4:1 F#4:1 D4:0.5 E4:0.5 F#4:0.5 A4:1 F#4:0.5',
      'E4:0.5 D4:0.5 D4:2 D4:0.5 E4:0.5 F#4:1 D5:0.5 C#5:0.5 H4:0.5 A4:0.5 A4:1 F#4:1 D4:0.5 E4:0.5',
      'F#4:0.5 A4:1 F#4:0.5 E4:0.5 D4:0.5 D4:2 A4:0.5 F#4:0.5 D5:1.5 C#5:0.5 H4:0.5 A4:0.5 A4:1 F#4:1',
      'A4:0.5 F#4:0.5 D5:1.5 C#5:0.5 H4:0.5 B4:0.5 H4:0.5 C#5:0.5 D5:1 D4:0.5 E4:0.5 F#4:1 D5:0.5 C#5:0.5',
      'H4:0.5 A4:0.5 A4:1 F#4:1 D4:0.5 E4:0.5 F#4:0.5 A4:1 F#4:0.5 E4:0.5 D4:0.5 D4:2'
    ].join(' ')
  },
  {
    id: 'endearing',
    name: 'Believe Me, If All Those Endearing Young Charms',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 5,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 2, G4: 2, A4: 3, H4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'C:1 C:6 F:6 C:3 G7:3 C:6 C:6 F:6 C:3 G7:3 C:6 C:6 F:6 C:3 G7:3 C:6 C:6 F:6 C:3 G7:3 C:5'
    },
    band: { stil: 'fein' },
    text: [
      'Be- _ lieve me, if all those en- dear- ing young charms, | which I gaze on so fond- ly to- day, | were to change by to- mor- row, and fleet in my arms, | like _ fair- y gifts, fad- ing a- way, | thou wouldst still be a- dored _ as this mo- ment thou art, | let thy love- li- ness fade as it will; | and a- round the dear ru- in, each wish of my heart | would en- twine it- self ver- dant- ly still.',
      'It _ is not while beau- ty and youth are thine own, | and thy cheeks un- pro- faned by a tear, | that the fer- vour and faith of a soul can be known, | to which time will but make thee more dear! | No, the heart that has tru- ly loved _ nev- er for- gets, | but as tru- ly loves on to the close; | as the sun- flow- er turns on her god, when he sets, | the same look which she turned when he rose.'
    ],
    melodie: [
      'E4:0.5 D4:0.5 C4:1 D4:1 C4:1 C4:1 E4:1 G4:1 F4:1 A4:1 C5:1 C5:2 H4:0.5 A4:0.5',
      'G4:1 F4:1 E4:1 D4:1 C4:1 D4:1 E4:5 E4:0.5 D4:0.5 C4:1 D4:1 C4:1 C4:1 E4:1',
      'G4:1 F4:1 A4:1 C5:1 C5:2 H4:0.5 A4:0.5 G4:1 C5:1 E4:1 D4:1 C4:1 D4:1 C4:5',
      'G4:0.5 F4:0.5 E4:1 G4:1 C5:1 C5:1 C5:1 G4:0.5 G4:0.5 A4:1 F4:1 C5:1 C5:2 H4:0.5',
      'A4:0.5 G4:1 F4:1 E4:1 D4:1 C4:1 D4:1 E4:5 E4:0.5 D4:0.5 C4:1 D4:1 C4:1 C4:1',
      'E4:1 G4:1 F4:1 A4:1 C5:1 C5:2 H4:0.5 A4:0.5 G4:1 C5:1 E4:1 D4:1 C4:1 D4:1',
      'C4:5'
    ].join(' ')
  },
  {
    id: 'salley',
    name: 'Down by the Salley Gardens',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 1, 'F#4': 2, A4: 3, H4: 4, 'C#5': 4, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'D:1 D:4 G:2 D:2 G:2 A7:2 D:4 D:4 G:2 D:2 G:2 A7:2 D:4 D:2 G:2 A7:4 G:2 A7:2 D:4 D:4 G:2 D:2 G:2 A7:2 D:3'
    },
    band: { stil: 'fein' },
    text: [
      'Down _ by the _ sal- ley _ gar- dens my _ love and _ I did meet; | she _ passed the _ sal- ley _ gar- dens with _ lit- tle _ snow- white feet. | She bid me _ take love ea- sy, as the leaves grow _ on _ the _ tree; | but _ I, being _ young and _ fool- ish, with _ her would _ not a- gree.',
      'In _ a field _ by the _ riv- er my _ love and _ I did stand, | and _ on my _ lean- ing _ shoul- der she _ laid her _ snow- white hand. | She bid me _ take life ea- sy, as the grass grows _ on _ the _ weirs; | but _ I was _ young and _ fool- ish, and _ now am _ full of tears.'
    ],
    melodie: [
      'D4:0.5 E4:0.5 F#4:1 E4:0.5 D4:0.5 E4:1 F#4:0.5 A4:0.5 H4:2 A4:1 D5:0.5 A4:0.5 H4:1 A4:0.5',
      'F#4:0.5 E4:1.5 D4:0.5 D4:3 D4:0.5 E4:0.5 F#4:1 E4:0.5 D4:0.5 E4:1 F#4:0.5 A4:0.5 H4:2 A4:1',
      'D5:0.5 A4:0.5 H4:1 A4:0.5 F#4:0.5 E4:1.5 D4:0.5 D4:3 A4:1 D5:1 C#5:0.5 A4:0.5 H4:1 D5:1',
      'C#5:2 A4:1 F#4:0.5 A4:0.5 H4:1 A4:0.5 F#4:0.5 A4:0.5 H4:0.5 D5:0.5 E5:0.5 D5:3 D4:0.5 E4:0.5',
      'F#4:1 E4:0.5 D4:0.5 E4:1 F#4:0.5 A4:0.5 H4:2 A4:1 D5:0.5 A4:0.5 H4:1 A4:0.5 F#4:0.5 E4:1.5',
      'D4:0.5 D4:3'
    ].join(' ')
  },
  {
    id: 'bergkoenig',
    name: 'In der Halle des Bergkönigs',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 4,
    zuordnung: {
      5: { H3: 0, C4: 0, 'C#4': 0, D4: 0, E4: 1, F4: 1, 'F#4': 1, 'G#4': 2, A4: 2, B4: 2, H4: 2, C5: 2, 'C#5': 3, D5: 3, E5: 3, F5: 4, 'F#5': 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'Hm:4 C#:2 C:2 Hm:4 D:4 Hm:4 C#:2 C:2 Hm:4 D:4 F#:16 Hm:4 C#:2 C:2 Hm:4 D:4'
    },
    band: { stil: 'blas' },
    melodie: [
      'H3:0.5 C#4:0.5 D4:0.5 E4:0.5 F#4:0.5 D4:0.5 F#4:1 F4:0.5 C#4:0.5 F4:1 E4:0.5 C4:0.5 E4:1 H3:0.5',
      'C#4:0.5 D4:0.5 E4:0.5 F#4:0.5 D4:0.5 F#4:0.5 H4:0.5 A4:0.5 F#4:0.5 D4:0.5 F#4:0.5 A4:2 H3:0.5 C#4:0.5',
      'D4:0.5 E4:0.5 F#4:0.5 D4:0.5 F#4:1 F4:0.5 C#4:0.5 F4:1 E4:0.5 C4:0.5 E4:1 H3:0.5 C#4:0.5 D4:0.5',
      'E4:0.5 F#4:0.5 D4:0.5 F#4:0.5 H4:0.5 A4:0.5 F#4:0.5 D4:0.5 F#4:0.5 A4:2 F#4:0.5 G#4:0.5 B4:0.5 H4:0.5',
      'C#5:0.5 B4:0.5 C#5:1 D5:0.5 B4:0.5 D5:1 C#5:0.5 B4:0.5 C#5:1 F#4:0.5 G#4:0.5 B4:0.5 H4:0.5 C#5:0.5',
      'B4:0.5 C#5:1 D5:0.5 B4:0.5 D5:1 C#5:0.5 B4:0.5 C#5:1 H4:0.5 C#5:0.5 D5:0.5 E5:0.5 F#5:0.5 D5:0.5',
      'F#5:1 F5:0.5 C#5:0.5 F5:1 E5:0.5 C5:0.5 E5:1 H4:0.5 C#5:0.5 D5:0.5 E5:0.5 F#5:0.5 D5:0.5 F#5:0.5',
      'H5:0.5 A5:0.5 F#5:0.5 D5:0.5 F#5:0.5 A5:2'
    ].join(' ')
  },
  {
    id: 'tell',
    name: 'Wilhelm Tell, Galopp',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 138,
    einzaehlen: 3,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 1, C5: 1, D5: 2, E5: 3, F5: 4, 'F#5': 4, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'C:1 C:12 G7:4 C:8 G7:4 C:3 Am:1 Am:24 Am:2 D7:2 G:4 G7:8 C:4 G7:12 C:4 G:4 C:12 G7:4 C:8 G7:4 C:4'
    },
    band: { stil: 'blas' },
    melodie: [
      'G4:0.5 G4:0.5 G4:1 G4:0.5 G4:0.5 G4:1 G4:1 C5:1 D5:1 E5:1 G4:0.5 G4:0.5 G4:1 G4:0.5',
      'G4:0.5 C5:1 E5:1 D5:1 H4:1 G4:1 G4:0.5 G4:0.5 G4:1 G4:0.5 G4:0.5 G4:1 G4:1 C5:1',
      'D5:1 E5:1 C5:0.5 E5:0.5 G5:2.5 F5:0.5 E5:0.5 D5:0.5 C5:1 E5:1 C5:1 E5:0.5 E5:0.5 E5:1',
      'E5:0.5 E5:0.5 E5:1 E5:1 E5:1 A5:1 E5:1 A5:1 E5:1 A5:1 E5:1 D5:1 C5:1 H4:1',
      'A4:1 E5:0.5 E5:0.5 E5:1 E5:0.5 E5:0.5 E5:1 E5:1 E5:1 A5:1 E5:1 A5:1 E5:1 A5:1',
      'G5:1 F#5:1 G5:3 D5:1 D5:1 D5:0.5 D5:0.5 D5:1 E5:1 F5:1 D5:2 F5:1 E5:1 C5:2',
      'E5:1 D5:1 G4:2 D5:1 D5:1 D5:0.5 D5:0.5 D5:1 E5:1 F5:1 D5:2 F5:1 E5:1 C5:2',
      'E5:1 D5:1 G4:1 G4:1 G4:1 G4:1 G4:0.5 G4:0.5 G4:1 G4:1 C5:1 D5:1 E5:1 G4:0.5',
      'G4:0.5 G4:1 G4:0.5 G4:0.5 C5:1 E5:1 D5:1 H4:1 G4:1 G4:0.5 G4:0.5 G4:1 G4:0.5 G4:0.5',
      'G4:1 G4:1 C5:1 D5:1 E5:1 C5:0.5 E5:0.5 G5:2.5 F5:0.5 E5:0.5 D5:0.5 C5:1 E5:1 C5:2'
    ].join(' ')
  },
  {
    id: 'donau',
    name: 'An der schönen blauen Donau',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 168,
    einzaehlen: 5,
    zuordnung: {
      5: { 'F#4': 0, G4: 0, A4: 1, H4: 2, C5: 2, 'C#5': 2, D5: 3, E5: 4, G5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'G:1 G:18 D7:24 G:24 G:3 Am:9 D7:3 G:6 D7:6 G:2'
    },
    band: { stil: 'fein' },
    melodie: [
      'G4:1 G4:1 H4:1 D5:1 D5:2 D5:1 D5:2 H4:1 H4:2 G4:1 G4:1 H4:1 D5:1 D5:2',
      'D5:1 D5:2 C5:1 C5:2 F#4:1 F#4:1 A4:1 C5:1 E5:2 E5:1 E5:2 C5:1 C5:2 F#4:1',
      'F#4:1 A4:1 C5:1 E5:2 E5:1 E5:2 H4:1 H4:2 G4:1 G4:1 H4:1 D5:1 G5:2 G5:1',
      'G5:2 D5:1 D5:2 G4:1 G4:1 H4:1 D5:1 G5:2 G5:1 G5:2 E5:1 E5:2 A4:1 A4:1',
      'C5:1 E5:1 E5:4 C#5:1 D5:1 H5:4 G5:1 H4:1 H4:2 A4:1 E5:2 D5:1 G4:2'
    ].join(' ')
  },
  {
    id: 'greensleeves',
    name: 'Greensleeves',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 144,
    einzaehlen: 5,
    zuordnung: {
      5: { E4: 0, 'F#4': 0, G4: 0, 'G#4': 1, A4: 2, H4: 3, C5: 3, D5: 3, E5: 3, 'F#5': 4, G5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'Am:1 Am:6 G:6 Am:6 E:6 Am:6 G:6 Am:3 E:3 Am:6 C:6 G:6 Am:6 E:6 C:6 G:6 Am:3 E:3 Am:5'
    },
    band: { stil: 'fein' },
    text: [
      'A- las, my love, _ you do me wrong, _ to cast me off _ dis- cour- teous- ly. | For I have loved _ you well and long, _ de- light- _ ing in _ your com- pa- ny. | Green- sleeves _ was all my joy, _ _ | Green- _ sleeves _ was my de- light, | Green- sleeves _ was my heart of _ gold, | and _ who but _ my La- dy?'
    ],
    melodie: [
      'A4:1 C5:2 D5:1 E5:1.5 F#5:0.5 E5:1 D5:2 H4:1 G4:1.5 A4:0.5 H4:1 C5:2 A4:1 A4:1.5',
      'G#4:0.5 A4:1 H4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F#5:0.5 E5:1 D5:2 H4:1 G4:1.5',
      'A4:0.5 H4:1 C5:1.5 H4:0.5 A4:1 G#4:1.5 F#4:0.5 G#4:1 A4:2 A4:1 A4:3 G5:3 G5:1.5 F#5:0.5',
      'E5:1 D5:2 H4:1 G4:1.5 A4:0.5 H4:1 C5:2 A4:1 A4:1.5 G#4:0.5 A4:1 H4:2 G#4:1 E4:3',
      'G5:3 G5:1.5 F#5:0.5 E5:1 D5:2 H4:1 G4:1.5 A4:0.5 H4:1 C5:1.5 H4:0.5 A4:1 G#4:1.5 F#4:0.5',
      'G#4:1 A4:3 A4:2'
    ].join(' ')
  },
  {
    id: 'sailor',
    name: 'Drunken Sailor',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 138,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 1, A4: 1, H4: 2, 'C#5': 3, D5: 3, E5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'Em:8 D:8 Em:8 D:4 Em:4 Em:8 D:8 Em:8 D:4 Em:4'
    },
    band: { stil: 'pub' },
    text: [
      'What shall we do with the drun- ken sai- lor | What shall we do with the drun- ken sai- lor | What shall we do with the drun- ken sai- lor, | ear- ly in the mor- ning? | Hoo- ray, and up she ri- ses, | hoo- ray, and up she ri- ses, | hoo- ray, and up she ri- ses, | ear- ly in the mor- ning!',
      'Put him in the long- boat till he’s so- ber | Put him in the long- boat till he’s so- ber | Put him in the long- boat till he’s so- ber, | ear- ly in the mor- ning. | Hoo- ray, and up she ri- ses, | hoo- ray, and up she ri- ses, | hoo- ray, and up she ri- ses, | ear- ly in the mor- ning!'
    ],
    melodie: [
      'H4:1 H4:0.5 H4:0.5 H4:1 H4:0.5 H4:0.5 H4:1 E4:1 G4:1 H4:1 A4:1 A4:0.5 A4:0.5 A4:1',
      'A4:0.5 A4:0.5 A4:1 D4:1 F#4:1 A4:1 H4:1 H4:0.5 H4:0.5 H4:1 H4:0.5 H4:0.5 H4:1 C#5:1',
      'D5:1 E5:1 D5:1 H4:1 A4:1 F#4:1 E4:2 E4:2 H4:2 H4:1.5 H4:0.5 H4:1 E4:1 G4:1',
      'H4:1 A4:2 A4:1.5 A4:0.5 A4:1 D4:1 F#4:1 A4:1 H4:2 H4:1.5 H4:0.5 H4:1 C#5:1 D5:1',
      'E5:1 D5:1 H4:1 A4:1 F#4:1 E4:2 E4:2'
    ].join(' ')
  },
  {
    id: 'lomond',
    name: 'Loch Lomond',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 92,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 0, F4: 1, G4: 2, A4: 3, B4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'C7:1 F:2 Dm:2 Gm:2 C:2 F:2 Dm:2 B:2 C:2 B:2 F:2 Gm:2 B:2 F:2 B:2 C7:2 F:1 C7:1 F:2 Dm:2 Gm:2 C:2 F:2 Dm:2 B:2 C:2 B:2 F:2 Gm:2 B:2 F:2 B:2 C7:2 F:1'
    },
    band: { stil: 'fein' },
    text: [
      'By yon bon- nie banks and by yon bon- nie braes, | where the sun shines bright on Loch Lo- mond, | where me and my true love were ev- er wont to gae, | on the bon- nie, bon- nie banks of Loch Lo- mond. | Oh, ye’ll take the high road and I’ll take the low road, | and _ I’ll be in Scot- land a- fore ye, | but me and my true love will nev- er meet a- gain | on the bon- nie, bon- nie banks of Loch Lo- mond.'
    ],
    melodie: [
      'C4:1 F4:1 F4:0.5 G4:0.5 A4:1 G4:0.5 F4:0.5 G4:1 G4:0.5 F4:0.5 D4:1 C4:0.5 D4:0.5 F4:1',
      'F4:1 F4:1 A4:0.5 C5:0.5 D5:2 C5:1 C5:1 D5:1 D5:0.5 C5:0.5 A4:1 A4:0.5 C5:0.5 B4:0.5',
      'A4:0.5 G4:0.5 F4:0.5 D4:1 C4:0.5 D4:0.5 F4:0.5 F4:0.5 A4:0.5 C5:0.5 D5:1 C5:0.5 A4:0.5 G4:2',
      'F4:1 C4:1 F4:1 F4:0.5 G4:0.5 A4:1 G4:0.5 F4:0.5 G4:0.5 A4:0.5 G4:0.5 F4:0.5 D4:1 C4:0.5',
      'D4:0.5 F4:1 F4:0.5 F4:0.5 F4:1 A4:0.5 C5:0.5 D5:2 C5:1 C5:1 D5:1 F4:0.5 D5:0.5 C5:1',
      'A4:0.5 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:0.5 D4:1 C4:0.5 D4:0.5 F4:0.5 F4:0.5 A4:0.5 C5:0.5 D5:1',
      'C5:0.5 A4:0.5 G4:2 F4:1'
    ].join(' ')
  },
  {
    id: 'range',
    name: 'Home on the Range',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 5,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, G4: 2, A4: 3, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'G:1 G:6 C:6 G:6 D7:6 G:6 C:6 G:3 D7:3 G:6 G:3 D7:3 G:12 D7:6 G:6 C:6 G:3 D7:3 G:5'
    },
    band: { stil: 'pub' },
    text: [
      'Oh, give me a home where the buf- fa- lo roam, | where the deer and the an- te- lope play, | where _ sel- dom is heard a dis- cour- ag- ing word, | and the skies are not cloud- y all day. | Home, home on the range, | where the deer and the an- te- lope play, | where _ sel- dom is heard a dis- cour- ag- ing word, | and the skies are not cloud- y all day.'
    ],
    melodie: [
      'D4:1 D4:1 G4:1 A4:1 H4:2 G4:0.5 F#4:0.5 E4:1 C5:1 C5:1 C5:2 H4:0.5 C5:0.5 D5:1',
      'G4:1 G4:1 G4:1 F#4:1 G4:1 A4:5 D4:0.5 D4:0.5 D4:1 G4:1 A4:1 H4:2 G4:0.5 F#4:0.5',
      'E4:1 C5:1 C5:1 C5:2 C5:0.5 C5:0.5 H4:1 A4:1 G4:1 F#4:1 G4:1 A4:1 G4:6 D5:3',
      'C5:1 H4:1 A4:1 H4:5 D4:0.5 D4:0.5 G4:1 G4:1 G4:1 G4:1 F#4:1 G4:1 A4:5 D4:0.5',
      'D4:0.5 D4:1 G4:1 A4:1 H4:2 G4:0.5 F#4:0.5 E4:1 C5:1 C5:1 C5:2 C5:0.5 C5:0.5 H4:1',
      'A4:1 G4:1 F#4:1 G4:1 A4:1 G4:5'
    ].join(' ')
  },
  {
    id: 'ahvous',
    name: 'Ah, vous dirai-je, Maman',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 4,
    zuordnung: {
      5: { C3: 0, E3: 0, G3: 0, H3: 0, C4: 0, 'C#4': 0, D4: 0, 'D#4': 0, E4: 0, F4: 1, 'F#4': 1, G4: 2, 'G#4': 3, A4: 3, H4: 3, C5: 4, D5: 4, E5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'E3:1 C3:1 E3:1 C3:1 F3:1 C3:1 E3:1 C3:1 D3:1 H2:1 C3:1 A2:1',
      'F2:1 G2:1 C3:2 E3:1 G2:1 D3:1 G2:1 C3:1 G2:1 H2:1 G2:1 E3:1',
      'G2:1 D3:1 G2:1 C3:1 C3:0.75 D3:0.25 C3:1 H2:1 E3:1 C3:1 E3:1 C3:1',
      'F3:1 C3:1 E3:1 C3:1 D3:1 H2:1 C3:1 A2:1 F2:1 G2:1 C3:2 E3:1',
      'C3:1 E3:1 C3:1 F3:1 C3:1 C3+E3:1 P:0.75 C#3:0.25 D3:1 P:0.75 H2:0.25 C3:1',
      'P:0.75 A2:0.25 F2:1 G2:1 P:2 E3:1 G2:1 D3:1 G2:1 C3:1 G2:1 F3:1',
      'G2:1 G2+E3:2 G2+D3:2 G2+C3:1 P:0.75 C3:0.25 E3:0.75 C3:0.25 H2:1 E3:1 C3:1 E3:1',
      'C3:1 F3:1 C3:1 C3+E3:1 P:0.75 C#3:0.25 D3:1 P:0.75 H2:0.25 C3:1 P:0.75 A2:0.25',
      'F2:1 G2:1 P:2'
    ].join(' '),
    melodie: [
      'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1@5=1',
      'D4:1 D4:0.75 E4:0.25@5=1 C4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1@5=1 D4:1 D4:1',
      'G4:1 G4:1 F4:1 F4:1 E4:1 E4:0.75 F4:0.25 E4:1 D4:1@5=1 C4:1 C4:1 G4:1',
      'G4:1 A4:1 A4:1 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1@5=1 D4:1 D4:0.75 E4:0.25@5=1',
      'C4:2 D4:0.25@5=2 C4:0.25@5=1 H3:0.25 C4:0.25@5=1 H3:0.25 C4:0.25@5=1 H3:0.25 C4:0.25@5=1 A4:0.25 G4:0.25 F#4:0.25',
      'G4:0.25 F#4:0.25 G4:0.25 F#4:0.25@5=0 G4:0.25@5=1 G#4:0.25@5=2 A4:0.25 C5:0.25 H4:0.25 D5:0.25 C5:0.25@5=3 H4:0.25@5=2',
      'A4:0.25 A4:0.25 G4:0.25 E5:0.25 D5:0.25@5=3 C5:0.25@5=2 H4:0.25@5=4 A4:0.25 G4:0.25 G4:0.25 F4:0.25 D5:0.25',
      'C5:0.25@5=3 H4:0.25@5=2 A4:0.25 G4:0.25 F4:0.25 F4:0.25 E4:0.25 C5:0.25 H4:0.25 A4:0.25@5=2 G4:0.25@5=1 F4:0.25@5=0',
      'E4:0.25@5=1 D4:0.5 A4:0.5 G4:0.5 H3:0.5 C4:0.25@5=2 G3:0.25@5=1 E3:0.25 G3:0.25@5=1 C3:1 A4:0.25 G4:0.25',
      'F#4:0.25 G4:0.25 F#4:0.25 G4:0.25 A4:0.25 G4:0.25 G4:0.25 F4:0.25 E4:0.25 F4:0.25 E4:0.25 F4:0.25',
      'G4:0.25@5=3 F4:0.25@5=2 F4:0.25@5=2 E4:0.25@5=1 D#4:0.25 E4:0.25@5=1 D#4:0.25 E4:0.25@5=1 F4:0.25@5=2 E4:0.25 E4:0.25 D4:0.25@5=1',
      'C#4:0.25 D4:0.25@5=1 C#4:0.25 D4:0.25@5=1 E4:0.25@5=2 D4:0.25 A4:0.25 G4:0.25 F#4:0.25 G4:0.25 E5:0.25@5=3 C5:0.25',
      'A4:0.25 G4:0.25 G4:0.25 F4:0.25 E4:0.25 F4:0.25 D5:0.25 H4:0.25 G4:0.25 F4:0.25 F4:0.25 E4:0.25@5=2',
      'D#4:0.25 E4:0.25@5=1 C5:0.25 G4:0.25 F4:0.25 E4:0.25 G4:0.75 E4:0.25@5=1 D4:1 D4:0.25 C4:0.25@5=1 H3:0.25',
      'C4:0.25@5=1 H3:0.25 C4:0.25@5=1 H3:0.25 C4:0.25@5=1 A4:0.25 G4:0.25 F#4:0.25 G4:0.25 F#4:0.25 G4:0.25 F#4:0.25@5=0',
      'G4:0.25@5=1 G#4:0.25@5=2 A4:0.25 C5:0.25 H4:0.25 D5:0.25 C5:0.25@5=3 H4:0.25@5=2 A4:0.25 A4:0.25 G4:0.25 E5:0.25',
      'D5:0.25@5=3 C5:0.25@5=2 H4:0.25@5=4 A4:0.25 G4:0.25 G4:0.25 F4:0.25 D5:0.25 C5:0.25@5=3 H4:0.25@5=2 A4:0.25 G4:0.25',
      'F4:0.25 F4:0.25 E4:0.25 C5:0.25 H4:0.25 A4:0.25@5=2 G4:0.25@5=1 F4:0.25@5=0 E4:0.25@5=1 D4:0.5 A4:0.5 G4:0.5',
      'H3:0.5 C4:0.25@5=2 G3:0.25@5=1 E3:0.25 G3:0.25@5=1 C3:1'
    ].join(' ')
  },
  {
    id: 'mondschein',
    name: 'Mondscheinsonate',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 56,
    einzaehlen: 4,
    zuordnung: {
      5: { F3: 0, G3: 0, A3: 0, B3: 0, 'C#4': 1, D4: 1, 'D#4': 1, E4: 2, F4: 2, G4: 2, A4: 2, B4: 3, C5: 3, 'C#5': 3, D5: 4, 'D#5': 4, E5: 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'D3:4 C3:4 B2:2 G2:2 A2:2 A2:2 D2:3 D3+A3:0.333 D4:0.334 F4:0.333 C#3+A3:0.333 E4:0.334',
      'G4:0.333 A3:0.333 E4:0.334 G4:0.333 A3:0.333 E4:0.334 G4:0.333 C#3+A3:0.333 E4:0.334 G4:0.333 D2+A3:0.333 D4:0.334',
      'F4:0.333 A3:0.333 D4:0.334 F4:0.333 G2+B3:0.333 D4:0.334 G4:0.333 B3:0.333 D4:0.334 G4:0.333 C3+A3:0.333 C4:0.334',
      'F4:0.333 A3:0.333 C4:0.334 F4:0.333 C3+G3:0.333 B3:0.334 E4:0.333 E3+C4:0.333 E4:0.334 B4:0.333 F2+C4:0.667 A3:0.333',
      'C4:0.333 P:0.334 A3:0.333 C4:0.333 P:0.334 A3:0.333 F3+C4:0.333 F4:0.334 A4:0.333 E3+C4:0.333 G4:0.334 B4:0.333',
      'C4:0.333 G4:0.334 B4:0.333 C4:0.333 G4:0.334 B4:0.333 E3+C4:0.333 G4:0.334 B4:0.333 F3+C4:0.333 F4:0.334 A4:0.333',
      'C4:0.333 F4:0.334 A4:0.333 E3+C#4:0.333 G4:0.334 A4:0.333 D3+D4:0.333 F4:0.334 A4:0.333 C#3+E4:0.333 G4:0.334 A4:0.333',
      'E4:0.333 G4:0.334 A4:0.333 D3+F4:0.333 A4:0.334 D5:0.333 F4:0.333 A4:0.334 D5:0.333 G2+D#4:0.333 G4:0.334 B4:0.333',
      'D#4:0.333 G4:0.334 B4:0.333 A2+C#4:0.333 G4:0.334 A4:0.333 C#4:0.333 G4:0.334 A4:0.333 D2+D4:0.333 F4:0.334 A4:0.333',
      'D4:0.333 F4:0.334 A4:0.333 D4:0.333 F#4:0.334 A4:0.333 D3+D4:0.333 F#4:0.334 A4:0.333 D3+D#4:0.333 G4:0.334 B4:0.333',
      'G3+D#4:0.333 G4:0.334 B4:0.333 B3+D#4:0.333 G4:0.334 B4:0.333 G3+C#4:0.333 G4:0.334 B4:0.333 D2+D4:0.333 F#4:0.334 A4:0.333',
      'D4:0.333 F#4:0.334 A4:0.333 D4:0.333 F#4:0.334 A4:0.333 D3+D4:0.333 F#4:0.334 A4:0.333 D3+D#4:0.333 G4:0.334 B4:0.333',
      'G3+D#4:0.333 G4:0.334 B4:0.333 B3+D#4:0.333 G4:0.334 B4:0.333 G3+C#4:0.333 G4:0.334 B4:0.333 D3+D4:0.333 F#4:0.334 A4:0.333',
      'D4:0.333 F#4:0.334 A4:0.333 G2+D4:0.333 G4:0.334 B4:0.333 D4:0.333 G4:0.334 B4:0.333 E3+C4:0.333 G4:0.334 B4:0.333',
      'C4:0.333 G4:0.334 B4:0.333 C4:0.333 G4:0.334 B4:0.333 F3+C4:0.333 F4:0.334 A4:0.333 D3+B3:0.333 F4:0.334 A4:0.333',
      'E3+B3:0.333 E4:0.334 G4:0.333 C#3+A3:0.333 E4:0.334 G4:0.333 D3+A3:0.333 D4:0.334 F4:0.333 B2+G3:0.333 D4:0.334 E4:0.333',
      'G3:0.333 D4:0.334 E4:0.333 A2+A3:0.333 D4:0.334 E4:0.333 G2+B3:0.333 D4:0.334 E4:0.333 A2+A3:0.333 D4:0.334 F4:0.333',
      'A3:0.333 D4:0.334 F4:0.333 A2+G3:0.333 C#4:0.334 E4:0.333 G3:0.333 C#4:0.334 E4:0.333 D2+F3:0.333 A3:0.334 P:0.333',
      'A3:0.333 P:0.334 F3:0.333 A3:0.333 P:0.334 F3:0.333 A2+A3:0.667 F3:0.333'
    ].join(' '),
    melodie: [
      'A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333',
      'A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333',
      'B3:0.333 D4:0.334 F4:0.333 B3:0.333 D4:0.334 F4:0.333 B3:0.333 D#4:0.334 G4:0.333 B3:0.333 D#4:0.334 G4:0.333',
      'A3:0.333 C#4:0.334 G4:0.333 A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 E4:0.333 G3:0.333 C#4:0.334 E4:0.333',
      'F3:0.333 A3:0.334@5=1 D4:0.333@5=2 A3:0.333 D4:0.334 F4:0.333 A3:0.333 D4:0.334 F4:0.333@5=3 A4:0.75 A4:0.25 A4:3',
      'A4:0.75 A4:0.25 A4:2 B4:2 A4:2 G4:1@5=1 C5:1 F4:3 C5:0.75 C5:0.25 C5:3 C5:0.75',
      'C5:0.25 C5:2 C#5:1@5=4 D5:1@5=2 E5:2@5=3 F5:2 D#5:2@5=3 C#5:2@5=2 D5:3@5=3 D5:1@5=3 D#5:3 C#5:1@5=2',
      'D5:3@5=3 D5:1@5=3 D#5:3 C#5:1 D5:2 D5:2 C5:3 C5:1 B4:1@5=2 B4:1 A4:1 A4:1',
      'G4:2@5=1 A4:1 B4:1 A4:2 A4:2 D4:3.75 A3:0.25'
    ].join(' ')
  },
  {
    id: 'clair',
    name: 'Clair de lune',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 108,
    einzaehlen: 3,
    zuordnung: {
      5: { 'G#3': 0, C4: 0, 'C#4': 0, 'D#4': 0, F4: 1, 'F#4': 1, 'G#4': 2, B4: 2, C5: 3, 'C#5': 3, 'D#5': 4, F5: 4, 'G#5': 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 2 },
    linke: [
      'F4:1 F5:4 C#5:3 F#4+A4:1 C5:1 C#5:1 C5:6 F4+G#4:1 B4:1 C5:1 B4:6 D#4+F#4:1',
      'G#4:1 B4:1 G#4:6 C#4+D#4+F#4:6 C4+D#4+F#4:3 B3+C#4+D#4:6 A3+C4+D#4:3 G#3+B3+C#4:6 F#3:3 F3+G#3+B3:6 D#3+F#3+G#3:1.5 G#2:1.5',
      'C#3:1 F3:1 F3:1 F5:3 C#5:3'
    ].join(' '),
    melodie: [
      'G#4:1 G#5:4 F5:4@5=3 D#5:1@5=2 F5:1 D#5:7@5=3 C#5:1@5=2 D#5:1 C#5:1.5 F5:3 C#5:2.5 C5:1@5=2',
      'C#5:1@5=4 C5:7 B4:1 C5:1 B4:1 D#5:1 B4:1 G#4:1@5=1 B4:1@5=3 G#4:2 F#4:1 G#4:1',
      'F#4:3 F4:4@5=0 F4:1@5=0 F#4:1 F4:1@5=0 B4:1 F4:1 D#4:1 F4:1@5=2 D#4:2@5=1 C#4:1 D#4:1@5=1',
      'C#4:3 C4:4@5=1 G#3:2 G#5:3 F5:3@5=3'
    ].join(' ')
  },
  {
    id: 'staendchen',
    name: 'Ständchen von Schubert',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 63,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, F4: 0, 'F#4': 0, G4: 0, A4: 1, B4: 2, H4: 3, C5: 3, 'C#5': 3, D5: 3, 'D#5': 3, E5: 3, F5: 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 0 },
    linke: [
      'D3:0.5 A3+D4:0.5 D4+F4:0.5 A3+D4:0.5 D4+F4:0.5 A3+D4:0.5 B2:0.5 G3+D4:0.5 D4+E4:0.5 G3+D4:0.5 D4+E4:0.5 G3+D4:0.5',
      'A2:0.5 G3+A3+C#4:0.5 A3+C#4+E4:0.5 G3+A3+C#4:0.5 A3+C#4+E4:0.5 G3+A3+C#4:0.5 D3:0.5 F3+A3+D4:0.5 A3+D4:0.5 F3+A3+D4:0.5 A3+D4:0.5 F3+A3+D4:0.5',
      'A2:0.5 A3+E4:0.5 E4+G4:0.5 A3+E4:0.5 E4+G4:0.5 A3+E4:0.5 D3:0.5 A3+D4:0.5 D4+F4:0.5 A3+D4:0.5 D4+F4:0.5 A3+D4:0.5',
      'D3:0.5 A3+D4:0.5 D4+F4:0.5 A3+D4:0.5 D4+F4:0.5 A3+D4:0.5 B2:0.5 G3+D4:0.5 D4+E4:0.5 G3+D4:0.5 D4+E4:0.5 G3+D4:0.5',
      'C3:0.5 G3+B3+C4:0.5 B3+C4+E4:0.5 G3+B3+C4:0.5 B3+C4+E4:0.5 G3+B3+C4:0.5 F2:0.5 F3+A3+C4:0.5 A3+C4+F4:0.5 F3+A3+C4:0.5 A3+C4+F4:0.5 D4+F4:0.5',
      'C3:0.5 C3+G3:0.5 G3+B3:0.5 C3+G3:0.5 G3+B3:0.5 C3+G3:0.5 F2:0.5 C3+F3:0.5 F3+A3:0.5 C3+F3:0.5 F3+A3:0.5 C3+F3:0.5',
      'A2:0.5 G3+A3:0.5 A3+C#4:0.5 G3+A3:0.5 A3+C#4:0.5 G3+A3:0.5 D3:0.5 F3+A3:0.5 A3+D4:0.5 F3+A3:0.5 A3+D4:0.5 F3+A3:0.5',
      'B2:0.5 F3+B3+D4:0.5 B3+D4+F4:0.5 F3+B3+D4:0.5 B3+D4+F4:0.5 F3+B3+D4:0.5 F2:0.5 F3+A3+C4:0.5 A3+C4+F4:0.5 F3+A3+C4:0.5 A3+C4+F4:0.5 F3+A3+C4:0.5',
      'C3+B3:0.333 A3:0.167 G3+C4:0.167 B3:0.333 C4+D4+E4:0.5 G3+C4:0.5 C4+E4:0.5 G3+B3+C4:0.5 F2+A3:0.5 F3+A3+C4:0.5 A3+C4:0.5 F3+A3+C4:0.5',
      'A3+C4:0.5 F3+A3+C4:0.5 A2:0.5 G3+A3:0.5 A3+C#4:0.5 G3+A3:0.5 A3+C#4:0.5 G3+A3:0.5 D3:0.5 F#3+A3:0.5 A3+D4:0.5 F#3+A3:0.5',
      'A3+D4:0.5 F#3+A3:0.5 G2:0.5 G3+H3+D4:0.5 H3+D4+G4:0.5 G3+H3+D4:0.5 H3+D4+G4:0.5 G3+H3+D4:0.5 D3:0.5 F#3+A3+D4:0.5 A3+D4+F#4:0.5 F#3+A3+D4:0.5',
      'A3+D4+F#4:0.5 F#3+A3+D4:0.5 A2+G4:0.333 F#4:0.167 E3+A3:0.167 G4:0.333 A3+C#4+H4:0.5 E3+A3:0.5 A3+C#4:0.5 E3+A3+G4:0.5 D3+F#4:0.5 D3+F#3+A3:0.5',
      'F#3+A3+D4:0.5 D3+F#3+A3:0.5 F#3+A3+D4:0.5 D3+F#3+A3:0.5'
    ].join(' '),
    melodie: [
      'A4:0.333 B4:0.334 A4:0.333 D5:1.5 A4:0.5 G4:0.333 A4:0.334 G4:0.333 D5:1 G4:1 A4:1.5 G4:0.5',
      'G4:0.333 F4:0.334@5=1 E4:0.333 F4:3@5=1 A5:1.5 G5:0.5@5=3 G5:0.333@5=3 F5:0.334 E5:0.333 F5:3 A4:0.333 B4:0.334',
      'A4:0.333 F5:1.5 A4:0.5 G4:0.333 A4:0.334 G4:0.333 E5:1.5 D5:0.5@5=4 C5:1.5 B4:0.5 B4:0.333 A4:0.334',
      'G4:0.333 A4:3 C5:1.5 B4:0.5 B4:0.333 A4:0.334 G4:0.333 A4:3 A4:0.75 C#5:0.25 F5:1.5 E5:0.5',
      'D5:0.75@5=2 A4:0.25 F4:1.5 D4:0.5@5=1 B4:0.333 A4:0.334 B4:0.333 D5:1.5@5=4 B4:0.5@5=3 A4:3@5=2 G4:0.333@5=1 F#4:0.334',
      'G4:0.333@5=1 B4:1.5 G4:0.5@5=1 F4:3 A4:0.75 C#5:0.25 F5:1.5 E5:0.5 D5:0.75@5=2 A4:0.25 F#4:1.5 D4:0.5@5=1',
      'H4:0.333 B4:0.334 H4:0.333 D5:1.5@5=4 H4:0.5 A4:3 E5:0.333 D#5:0.334@5=2 E5:0.333 G5:1.5 C#5:0.5@5=2 D5:3'
    ].join(' ')
  },
  {
    id: 'avemaria',
    name: 'Ave Maria von Schubert',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 72,
    einzaehlen: 4,
    zuordnung: {
      5: { F4: 0, G4: 0, A4: 0, B4: 1, H4: 1, C5: 2, 'C#5': 3, D5: 3, 'D#5': 4, E5: 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'B2:1 B3+D4+F4:1 G2:1 B3+D4+E4:1 F2:1 B3+D4+F4:1 F2:1 C4+D#4+A4:1 G2:1 B3+D4+G4:1 G2:1 B3+D4+G4:1',
      'D#2:1 C4+D#4+G4:1 F2:1 A3+D#4+F4:1 B2:1 B3+D4+F4:1 B2:1 B3+D4+F4:1 B2:1 B3+D4+F#4:1 B2:1 B3+D4+G4:1',
      'A2:1 B3+E4+G4:1 A2:1 A3+E4+G4:1 F#2:1 C4+D#4+A4:1 F#2:1 C4+D#4:1 G2:1 B3+D4+G4:1 G2:1 B3+D4+E4:1',
      'A2:1 A3+C4+F4:1 D3:1 H3+F4+G4:1 C3:1 C4+F4+A4:1 C3:1 B3+C4+E4:1 F3:1 A3+C4:1 F3:1 A3+C4:1',
      'F3:1 C4+D#4+A4:1 F3:1 C4+D#4+A4:1 F3:1 D4:1 F3:1 D4:1 F3:1 C4+D#4+A4:1 F3:1 C4+D#4+A4:1',
      'G3:1 B3+D4+G4:1 G3:1 G3+B3+D4:1 F3:1 A3+C4+F4:1 D3:1 A3+D4+F#4:1 C3:1 C4+D#4+G4:1 C3:1 C4+D#4:1',
      'D#3:1 G3+C4+D#4:1 G3:1 B3+C#4+E4:1 F3:1 A3+C4+F4:1 F3:1 A3+D#4+F4:1 B2:1 B3+D4+F4:1 G2:1 B3+D4+E4:1',
      'F2:1 B3+D4+F4:1 F2:1 A3+D#4+F4:1 B2:1 B3+D4+F4:1 B2:1 B3+D4+F4:1 B2:1 D4+F4:1 B2:1 D4+F4+G#4:1'
    ].join(' '),
    melodie: [
      'B4:3 A4:0.5 B4:0.5 D5:3.5 C5:0.5 B4:4 C5:2@5=3 B4:0.5@5=2 A4:0.5@5=1 G4:0.5 A4:0.5@5=1 B4:3@5=2',
      'D5:1 D5:1.667 B4:0.333@5=2 A4:0.5@5=1 G4:0.5 D5:0.5 E5:0.5 D5:2 C#5:1.5@5=2 A4:0.5 C5:1.5 B4:0.5',
      'A4:0.333 C5:0.334 D5:0.333 D#5:0.333 C5:0.334 A4:0.333 B4:3 D5:0.5 C5:0.5 C5:1.5 A4:0.5@5=1 G4:0.333',
      'H4:0.334 D5:0.333 F5:0.333 D5:0.334 H4:0.333 C5:2.333 G4:0.334 A4:1@5=2 G4:0.333@5=1 F4:3 F4:1 C5:1.5',
      'C5:0.5 C5:0.667 H4:0.333 C5:0.667 D5:0.333 C5:0.667 D5:0.333 B4:2 B4:1 C5:1.5 C5:0.833 H4:0.334',
      'C5:0.333 D#5:0.333 D5:0.334 C5:0.333 B4:3 B4:1 C5:1.5 C5:0.5 D5:1.333 C5:0.667 D#5:1 D#5:2.5',
      'G4:0.5 C5:1.5 C5:0.5 B4:0.333 A4:0.334 B4:0.333 C#5:0.333 C5:0.334 B4:0.333 C5:4 B4:3 A4:0.5',
      'B4:0.5 D5:3.5 C5:0.5 B4:8'
    ].join(' ')
  },
  {
    id: 'mussi',
    name: 'Muss i denn',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 116,
    einzaehlen: 3,
    zuordnung: {
      5: { F4: 0, G4: 0, A4: 1, B4: 2, C5: 3, D5: 4, E5: 4, F5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 1,
      akkorde: 'F:1 F:2 B:2 F:4 F:4 C7:4 F:3 F:1 F:2 B:2 F:4 F:4 C7:4 F:3 F:1 C7:4 F:4 B:4 F:3 F:1 F:4 F:4 F:4 C7:4 F:3'
    },
    band: { stil: 'blas' },
    text: [
      'Muss i denn, muss i denn zum Städ- te- le hin- aus, | Städ- te- le hin- aus, und du, mein Schatz, bleibst hier? | Wenn i komm, wenn i komm, wenn i wie- der- um komm, | wie- der- um komm, kehr i ein, mein Schatz, bei dir. | Kann i gleich net all- weil bei dir sein, | han i doch mein Freud an _ dir. | Wenn i komm, wenn i komm, wenn i wie- der- um komm, | wie- der- um komm, kehr i ein, mein Schatz, bei dir.',
      'Wie du weinst, wie du weinst, dass i wan- de- re muss, | wan- de- re muss, wie wenn d’Lieb jetzt wär vor- bei! | Sind au drauß, sind au drauß der Mä- de- le _ viel, | Mä- de- le viel, lie- ber Schatz, i bleib dir treu. | Denk du net, wenn i ’ne and- re seh, | no _ sei mein Lieb vor- _ bei. | Sind au drauß, sind au drauß der Mä- de- le _ viel, | Mä- de- le viel, lie- ber Schatz, i bleib dir treu.',
      'Ü- bers Jahr, ü- bers Jahr, wenn me Träu- be- le schneid’t, | Träu- be- le schneid’t, stell i hier mi wied- rum ein. | Bin i dann, bin i dann dein Schät- ze- le _ noch, | Schät- ze- le noch, so _ soll die Hoch- zeit sein. | Ü- bers Jahr, do ist mein Zeit vor- bei, | da _ g’hör i mein und _ dein. | Bin i dann, bin i dann dein Schät- ze- le _ noch, | Schät- ze- le noch, so _ soll die Hoch- zeit sein.'
    ],
    melodie: [
      'F4:0.5 G4:0.5 A4:1 A4:0.5 C5:0.5 B4:1 B4:0.5 D5:0.5 C5:1 C5:0.5 B4:0.5 A4:2 C5:1 C5:0.5',
      'B4:0.5 A4:1 A4:0.5 C5:0.5 B4:1 B4:1 G4:1 C5:1 A4:3 F4:0.5 G4:0.5 A4:1 A4:0.5 C5:0.5',
      'B4:1 B4:0.5 D5:0.5 C5:1 C5:0.5 B4:0.5 A4:2 C5:1 C5:0.5 B4:0.5 A4:1 A4:0.5 C5:0.5 B4:1',
      'B4:1 G4:1 C5:1 A4:3 F4:0.5 A4:0.5 G4:1.5 A4:0.5 B4:1 G4:1 A4:1.5 B4:0.5 C5:1 C5:0.5',
      'C5:0.5 D5:1 D5:1 F5:1 E5:0.5 D5:0.5 C5:3 F4:0.5 A4:0.5 C5:1 C5:0.5 D5:0.5 C5:1 C5:0.5',
      'F5:0.5 C5:1 C5:0.5 B4:0.5 A4:2 C5:1 C5:0.5 B4:0.5 A4:1 A4:0.5 C5:0.5 B4:1 B4:1 G4:1',
      'C5:1 A4:3'
    ].join(' ')
  },
  {
    id: 'kuckuckbaum',
    name: 'Auf einem Baum ein Kuckuck',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 5,
    zuordnung: {
      5: { D4: 0, 'F#4': 1, G4: 1, A4: 2, H4: 2, C5: 3, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 5,
      auftakt: 0,
      akkorde: 'G:3 D7:2 G:3 D7:2 G:3 D7:2 G:5'
    },
    band: { stil: 'blas' },
    text: [
      'Auf ei- nem Baum ein Ku- _ ckuck, | sim sa la dim bam ba sa la du sa la dim, | auf ei- nem Baum ein Ku- _ ckuck | saß.',
      'Da kam ein jun- ger Jä- _ ger, | sim sa la dim bam ba sa la du sa la dim, | da kam ein jun- ger Jä- _ gers- | mann.',
      'Der schoss den ar- men Ku- _ ckuck, | sim sa la dim bam ba sa la du sa la dim, | der schoss den ar- men Ku- _ ckuck | tot.'
    ],
    melodie: [
      'D5:1 H4:0.5 G4:0.5 A4:0.5 D5:0.5 D5:0.5 C5:0.5 A4:1 G4:0.5 G4:0.25 G4:0.25 G4:0.5 G4:0.5 G4:0.5',
      'G4:0.25 G4:0.25 A4:0.5 F#4:0.25 F#4:0.25 D4:1 D5:1 H4:0.5 G4:0.5 A4:0.5 D5:0.5 D5:0.5 C5:0.5 A4:1',
      'G4:5'
    ].join(' ')
  },
  {
    id: 'clairlune',
    name: 'Au clair de la lune',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 116,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 1, G4: 2, A4: 3, H4: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'G:4 G:2 D7:2 G:2 D7:2 G:4 G:4 G:2 D7:2 G:2 D7:2 G:4 D:4 Am:4 D:2 A7:2 D:2 D7:2 G:4 G:2 D7:2 G:2 D7:2 G:4'
    },
    band: { stil: 'fein' },
    text: [
      'Au clair de la lu- ne, | mon a- mi Pier- rot, | prê- te- moi ta plu- me | pour é- crire un mot. | Ma chan- delle est mor- te, | je n’ai plus de feu; | ou- vre- moi ta por- te, | pour l’a- mour de Dieu.',
      'Au clair de la lu- ne, | Pier- rot ré- pon- dit: | Je n’ai pas de plu- me, | je suis dans mon lit. | Va chez la voi- si- ne, | je crois qu’elle y est, | car dans sa cui- si- ne | on bat le bri- quet.'
    ],
    melodie: [
      'G4:1 G4:1 G4:1 A4:1 H4:2 A4:2 G4:1 H4:1 A4:1 A4:1 G4:4 G4:1 G4:1 G4:1',
      'A4:1 H4:2 A4:2 G4:1 H4:1 A4:1 A4:1 G4:4 A4:1 A4:1 A4:1 A4:1 E4:2 E4:2',
      'A4:1 G4:1 F#4:1 E4:1 D4:4 G4:1 G4:1 G4:1 A4:1 H4:2 A4:2 G4:1 H4:1 A4:1',
      'A4:1 G4:4'
    ].join(' ')
  },
  {
    id: 'facile',
    name: 'Sonata facile von Mozart',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 4,
    zuordnung: {
      5: { A3: 0, H3: 0, C4: 0, 'C#4': 0, D4: 0, E4: 0, 'F#4': 0, G4: 0, 'G#4': 1, A4: 1, B4: 1, H4: 1, C5: 2, 'C#5': 2, D5: 2, 'D#5': 2, E5: 3, 'F#5': 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0, pedal: false },
    linke: [
      'G3:0.5 D4:0.5 H3:0.5 D4:0.5 G3:0.5 D4:0.5 H3:0.5 D4:0.5 A3:0.5 D4:0.5 C4:0.5 D4:0.5',
      'G3:0.5 D4:0.5 H3:0.5 D4:0.5 G3:0.5 E4:0.5 C4:0.5 E4:0.5 G3:0.5 D4:0.5 H3:0.5 D4:0.5',
      'F#3:0.5 D4:0.5 A3:0.5 D4:0.5 G3:0.5 D4:0.5 H3:0.5 D4:0.5 C4:1 P:2 C3+G3:1 H2+G3:1',
      'P:2 H2+G3:1 A2+F#3:1 P:2 A2+F#3:1 G2+G3:1 P:2 G2+H2:1 C3+E3:4 C3:1.5 D3:0.5 E3:1.5',
      'C#3:0.5 D3:0.25 F#2:0.25 A2:0.25 D3:0.25 D3:0.25 G2:0.25 H2:0.25 D3:0.25 D3:0.25 F#2:0.25 A2:0.25',
      'D3:0.25 D3:0.25 G2:0.25 H2:0.25 D3:0.25 D3:1 D3:1 D3:1 P:1 G#3:0.25 A3:0.25 G#3:0.25',
      'A3:0.25 G#3:0.25 A3:0.25 G#3:0.25 A3:0.25 G3:0.25 A3:0.25 G3:0.25 A3:0.25 G3:0.25 A3:0.25 G3:0.25',
      'A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25',
      'A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 G3:0.25 A3:0.25 F#3:0.25 A3:0.25 E3:0.25 A3:0.25 F#3:0.25',
      'A3:0.25 G3:0.25 A3:0.25 F#3:0.25 A3:0.25 G3:0.25 A3:0.25 E3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25',
      'A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25 A3:0.25 F#3:0.25',
      'A3:0.25 G3:0.25 A3:0.25 F#3:0.25 A3:0.25 E3:0.25 A3:0.25 F#3:0.25 A3:0.25 G3:0.25 A3:0.25 F#3:0.25',
      'A3:0.25 G3:0.25 A3:0.25 E3:0.25 A3:0.25 P:0.25 F#3:0.25 A3:0.25 D4:0.25 F#4:1 P:0.25 G3:0.25',
      'H3:0.25 D4:0.25 G4:1 P:0.25 E3:0.25 G3:0.25 C#4:0.25 E4:1 P:0.25 F#3:0.25 A3:0.25 C#4:0.25',
      'F#4:1 P:0.25 D3:0.25 F#3:0.25 H3:0.25 D4:1 P:0.25 E3:0.25 G3:0.25 H3:0.25 E4:1 P:0.25',
      'C#3:0.25 E3:0.25 A3:0.25 C#4:1 P:0.25 D3:0.25 F#3:0.25 A3:0.25 D4:1 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5',
      'G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5 G3+H3:0.5',
      'G3+H3:0.5 A3:0.25 F#4:0.25 D4:0.25 F#4:0.25 A3:0.25 F#4:0.25 D4:0.25 F#4:0.25 A3:0.25 F#4:0.25 D4:0.25',
      'F#4:0.25 A3:0.25 F#4:0.25 D4:0.25 F#4:0.25 A3:0.25 G4:0.25 C#4:0.25 G4:0.25 A3:0.25 G4:0.25 C#4:0.25',
      'G4:0.25 A3:0.25 G4:0.25 C#4:0.25 G4:0.25 A3:0.25 G4:0.25 C#4:0.25 G4:0.25 D4+F#4:1 P:2 A3+E4+G4:1',
      'D4+F#4:1 P:2 A2+E3+G3:1 D3+F#3:1 D3:1 D3:1 P:1'
    ].join(' '),
    melodie: [
      'G4:2 H4:1 D5:1 F#4:1.5 G4:0.25@5=1 A4:0.25@5=2 G4:2 E5:2 D5:1 G5:1 D5:1@5=3 C5:0.5',
      'H4:0.25 C5:0.25 H4:2 E4:0.5 F#4:0.25@5=1 G4:0.25@5=2 A4:0.25@5=0 H4:0.25 C5:0.25 D5:0.25@5=3 E5:0.25@5=4 D5:0.25@5=3',
      'C5:0.25 H4:0.25 A4:0.25@5=0 G4:0.25@5=1 F#4:0.25 E4:0.25@5=1 D4:0.5 E4:0.25@5=1 F#4:0.25@5=2 G4:0.25 A4:0.25 H4:0.25@5=2',
      'C5:0.25@5=3 D5:0.25@5=4 C5:0.25@5=3 H4:0.25@5=2 A4:0.25 G4:0.25 F#4:0.25@5=1 E4:0.25 D4:0.25@5=1 C4:0.5 D4:0.25@5=1 E4:0.25',
      'F#4:0.25@5=1 G4:0.25 A4:0.25 H4:0.25@5=2 C5:0.25@5=3 H4:0.25@5=2 A4:0.25 G4:0.25 F#4:0.25@5=2 E4:0.25@5=1 D4:0.25 C4:0.25@5=1',
      'H3:0.5 C4:0.25@5=1 D4:0.25@5=2 E4:0.25 F#4:0.25@5=1 G4:0.25 A4:0.25 H4:0.25@5=2 A4:0.25 G4:0.25 F#4:0.25@5=1 E4:0.25',
      'D4:0.25@5=1 C4:0.25 H3:0.25@5=1 A3:0.5 H3:0.25@5=1 C4:0.25@5=2 D4:0.25 E4:0.25@5=1 F#4:0.25 G#4:0.25 A4:0.25@5=2 E4:0.25',
      'F#4:0.25@5=1 G#4:0.25@5=2 A4:0.25@5=3 H4:0.25@5=0 C5:0.25@5=1 D5:0.25 E5:0.25 F#5:0.25 G5:0.25@5=3 F#5:0.25 E5:0.25 D5:0.25',
      'C5:0.25@5=1 H4:0.25@5=0 C5:0.25@5=1 D5:0.25 E5:0.25@5=4 D5:0.25@5=3 C5:0.25 H4:0.25 A4:0.25@5=0 G4:0.25@5=1 F#4:0.5 D5:0.5',
      'H4:0.5 G4:0.5 A4:0.5 D5:0.5 H4:0.5 G4:0.5 A4:1 D5:1 D4:6 A5:0.5 F#5:0.5@5=3 D5:1.5',
      'E5:0.25 F#5:0.25 E5:0.5 D5:0.5 E5:0.75 C#5:0.25 C#5:3 A5:0.5 F#5:0.5@5=3 D5:1.5 E5:0.25 F#5:0.25',
      'E5:0.5 D5:0.5 E5:0.75 C#5:0.25 C#5:3 A5:1.25 A5:0.25 F#5:0.25@5=3 D5:0.25 H4:1.25 H4:0.25 D5:0.25',
      'H4:0.25 G5:1.25 G5:0.25 E5:0.25 C#5:0.25 A4:1.25 A4:0.25 C#5:0.25 A4:0.25 F#5:1.25 F#5:0.25 D5:0.25',
      'H4:0.25 G4:1.25 G4:0.25 H4:0.25 G4:0.25 E5:1.25 E5:0.25 C#5:0.25 A4:0.25 F#4:1.25 D5:0.25@5=3 A4:0.25@5=2',
      'F#4:0.25@5=1 E4:2 F#4:0.5@5=1 G4:0.5@5=2 B4:0.5@5=0 H4:0.5 D#5:1 E5:0.5 F#5:0.25 E5:0.25 G5:0.5 E5:0.5',
      'G5:0.5 E5:0.5 F#5:0.5 D5:0.5 A5:2 G5:0.25@5=3 F#5:0.25 E5:0.25 D5:0.25 E5:4 D5:1 D5:0.25',
      'A4:0.25 D5:0.25 F#5:0.25@5=3 A5:0.25 F#5:0.25@5=3 D5:0.25 F#5:0.25@5=3 G5:0.25 E5:0.25 C#5:0.25 E5:0.25 D5:1',
      'D4:0.25@5=1 A3:0.25 D4:0.25@5=1 F#4:0.25 A4:0.25@5=2 F#4:0.25@5=1 D4:0.25 F#4:0.25@5=1 G4:0.25@5=2 E4:0.25@5=1 C#4:0.25 E4:0.25@5=1',
      'D4:1 F#5:1 D5:2'
    ].join(' ')
  },
  {
    id: 'invention',
    name: 'Invention Nr. 1 von Bach',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 60,
    einzaehlen: 4,
    zuordnung: {
      5: { G3: 0, A3: 0, H3: 0, C4: 0, 'C#4': 0, D4: 0, 'D#4': 0, E4: 0, F4: 1, 'F#4': 1, G4: 1, 'G#4': 1, A4: 2, H4: 3, C5: 3, D5: 4, 'D#5': 4, E5: 4, 'F#5': 4, G5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0, pedal: false },
    linke: [
      'P:2.25 G2:0.25 A2:0.25 H2:0.25 C3:0.25 A2:0.25 H2:0.25 G2:0.25 D3:0.5 D3:0.5 P:1.25 D3:0.25',
      'E3:0.25 F#3:0.25 G3:0.25 E3:0.25 F#3:0.25 D3:0.25 G3:0.5 F#3:0.5 G3:0.5 A3:0.5 H3:0.5 D3:0.5',
      'E3:0.5 F#3:0.5 G3:0.5 H2:0.5 C#3:0.5 D3:0.5 E3:0.5 F#3:0.5 G3:1.25 A2:0.25 H2:0.25 C#3:0.25',
      'D3:0.25 H2:0.25 C#3:0.25 A2:0.25 D3:0.5 F#2:0.5 G2:0.5 A2:0.5 H2:0.5 C#3:0.5 D3:0.5 H2:0.5',
      'F#2:0.75 G2:0.25 A2:0.5 A2:0.5 P:0.25 D3:0.25 E2:0.25 F#2:0.25 G2:0.25 E2:0.25 F#2:0.25 D3:0.25',
      'A2:0.5 D3:0.5 C#3:0.5 D3:0.5 E3:0.25 A2:0.25 H2:0.25 C#3:0.25 D3:0.25 H2:0.25 C#3:0.25 A2:0.25',
      'E3:0.5 A3:0.5 G3:0.5 A3:0.5 D3:0.25 D4:0.25 C4:0.25 H3:0.25 A3:0.25 C4:0.25 H3:0.25 D4:0.25',
      'C4:0.5 H3:0.5 C4:0.5 A3:0.5 H3:0.25 E4:0.25 D4:0.25 C4:0.25 H3:0.25 D4:0.25 C4:0.25 E4:0.25',
      'D4:0.5 C4:0.5 D4:0.5 H3:0.5 C4:0.25 F4:0.25 E4:0.25 D4:0.25 C4:0.25 E4:0.25 D4:0.25 F4:0.25',
      'E4:0.25 D4:0.25 C4:0.25 H3:0.25 A3:0.25 C4:0.25 H3:0.25 D4:0.25 C4:0.25 H3:0.25 A3:0.25 G3:0.25',
      'F#3:0.25 A3:0.25 G3:0.25 H3:0.25 A3:0.25 G3:0.25 F#3:0.25 E3:0.25 D#3:0.25 F#3:0.25 E3:0.25 G3:0.25',
      'F#3:0.5 H2:0.5 A3:0.125 G3:0.125 A3:0.5 P:0.25 G3:0.25 F#3:0.25 E3:0.25 D3:0.25 C#3:0.25 E3:0.25',
      'D#3:0.25 F#3:0.25 E3:0.25 G3:0.25 F#3:0.25 A3:0.25 G3:0.25 H3:0.25 A3:0.25 C4:0.25 H3:0.5 E3:0.5',
      'H3:0.5 H2:0.5 E3:0.5 E2:0.5 P:1.25 H3:0.25 A3:0.25 G3:0.25 F#3:0.25 A3:0.25 G#3:0.25 H3:0.25',
      'A3:2.25 E3:0.25 F#3:0.25 G3:0.25 A3:0.25 F#3:0.25 G3:0.25 E3:0.25 F#3:2.25 A3:0.25 G3:0.25 F#3:0.25',
      'E3:0.25 G3:0.25 F#3:0.25 A3:0.25 G3:2.25 D3:0.25 E3:0.25 F3:0.25 G3:0.25 E3:0.25 F3:0.25 D3:0.25',
      'E3:0.5 F3:0.5 E3:0.5 D3:0.5 C3:0.5 A3:0.5 G3:0.5 F3:0.5 E3:0.5 C4:0.5 H3:0.5 A3:0.5',
      'H3:0.25 A2:0.25 H2:0.25 C3:0.25 D3:0.25 H2:0.25 C3:0.25 A2:0.25 H2:0.5 G2:0.5 A2:0.5 H2:0.5',
      'C3:0.25 A2:0.25 H2:0.25 C3:0.25 D3:0.5 D3:0.5 G2:4'
    ].join(' '),
    melodie: [
      'G3:0.5 A3:0.25@5=1 H3:0.25 C4:0.25@5=1 A3:0.25 H3:0.25@5=1 G3:0.25 D4:0.5@5=1 G4:0.5@5=2 F#4:0.5@5=0 G4:0.5 A4:0.25',
      'D4:0.25 E4:0.25@5=1 F#4:0.25@5=2 G4:0.25@5=3 E4:0.25 F#4:0.25 D4:0.25 A4:0.5 D5:0.5 C5:0.5 D5:0.5 H4:0.25',
      'E5:0.25 D5:0.25@5=3 C5:0.25@5=2 H4:0.25@5=1 D5:0.25 C5:0.25 E5:0.25 D5:0.25@5=3 C5:0.25@5=2 H4:0.25 A4:0.25 G4:0.25',
      'H4:0.25 A4:0.25 C5:0.25@5=4 H4:0.25 A4:0.25 G4:0.25@5=0 F#4:0.25 E4:0.25 G4:0.25 F#4:0.25@5=0 A4:0.25@5=3 G4:0.25@5=2',
      'F#4:0.25 E4:0.25 D4:0.25@5=1 C#4:0.25 E4:0.25@5=1 D4:0.25 F#4:0.25@5=2 E4:0.5@5=1 A3:0.5 G4:0.75 A4:0.25 F#4:0.25',
      'E4:0.25 D4:0.25@5=2 C#4:0.25@5=1 H3:0.25 D4:0.25@5=1 C#4:0.25 E4:0.25@5=1 D4:0.25 F#4:0.25 E4:0.25 G4:0.25 F#4:0.25@5=0',
      'A4:0.25 G4:0.25 H4:0.25 A4:0.5 A4:0.25 D5:0.25 F#4:0.5@5=2 E4:0.25@5=1 D4:0.25 D4:2.25 D4:0.25 E4:0.25@5=1',
      'F#4:0.25@5=2 G4:0.25@5=3 E4:0.25 F#4:0.25@5=2 D4:0.25@5=1 C#4:2.25 E4:0.25@5=1 F#4:0.25@5=0 G4:0.25 A4:0.25 F#4:0.25@5=0 G4:0.25',
      'E4:0.25 F#4:2.25 A4:0.25@5=3 G4:0.25@5=2 F#4:0.25 E4:0.25 G4:0.25 F#4:0.25@5=0 A4:0.25 G4:2.25 H4:0.25 A4:0.25',
      'G4:0.25 F#4:0.25@5=0 A4:0.25 G#4:0.25 H4:0.25 A4:0.5 G#4:0.5 A4:0.5 H4:0.5 C5:0.5@5=4 E4:0.5 F#4:0.5',
      'G#4:0.5@5=2 A4:0.5@5=3 C#4:0.5 D#4:0.5@5=1 E4:0.5 F#4:0.5 G4:0.5@5=2 A4:1.25@5=3 H3:0.25 C#4:0.25@5=1 D#4:0.25 E4:0.25@5=1',
      'C#4:0.25 D#4:0.25@5=1 H3:0.25 H4:0.25 A4:0.25 G4:0.25 H4:0.25 A4:0.25 G4:0.25 F#4:0.25@5=0 A4:0.25 G4:0.25',
      'E5:0.25 D#5:0.25@5=3 F#5:0.25 E5:0.25@5=3 H4:0.25@5=2 C5:0.25 A4:0.25 D#4:0.25 C5:0.25@5=4 H4:0.25 A4:0.25 G4:0.5@5=0',
      'F#4:0.25 E4:0.25 E4:0.25 E5:0.25 D5:0.25@5=3 C5:0.25@5=2 H4:0.25@5=1 D5:0.25 C5:0.25 E5:0.25 D5:2.25@5=3 H4:0.25@5=1',
      'C5:0.25@5=2 D5:0.25@5=3 E5:0.25 C5:0.25 D5:0.25 H4:0.25@5=2 C5:2.25 D5:0.25 C5:0.25 H4:0.25@5=2 A4:0.25@5=1 C5:0.25',
      'H4:0.25@5=2 D5:0.25 C5:2.25 A4:0.25@5=1 H4:0.25@5=2 C5:0.25 D5:0.25 H4:0.25@5=2 C5:0.25 A4:0.25 H4:2.25 G4:0.25',
      'A4:0.25 H4:0.25 C5:0.25@5=4 A4:0.25 H4:0.25 G4:0.25 A4:0.25 H4:0.25 C5:0.25@5=2 D5:0.25@5=3 E5:0.25 C5:0.25',
      'D5:0.25 H4:0.25@5=2 C5:0.25 D5:0.25 E5:0.25@5=2 F#5:0.25@5=3 G5:0.25 E5:0.25@5=3 F#5:0.25 D5:0.25@5=3 G5:0.5 D5:0.5@5=2',
      'H4:0.5 A4:0.25 G4:0.25 G4:0.25 F4:0.25@5=0 E4:0.25@5=2 D4:0.25@5=1 C4:0.25 E4:0.25@5=1 D4:0.25 F4:0.25 E4:0.25',
      'F#4:0.25 G4:0.25@5=2 H3:0.25@5=1 A3:0.25 G4:0.25 C4:0.25 F#4:0.25 G4:4@5=2'
    ].join(' ')
  },
  {
    id: 'reiter',
    name: 'Wilder Reiter',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 160,
    einzaehlen: 6,
    zuordnung: {
      5: { E4: 0, F4: 0, G4: 1, 'G#4': 1, A4: 2, H4: 2, C5: 3, E5: 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 6, auftakt: 1, pedal: false },
    linke: [
      'P:1 A3+C4:1.5 P:1.5 A3+C4+E4:1.5 P:1.5 A3+C4+E4:2 A3+D4+F4:1 A3+C4+E4:1.5 P:1.5 E3+G#3+H3:2 E3+A3+C4:1 E3+G#3+H3:1.5',
      'P:1.5 A3+C4:1 P:1 A3+C4:1 E3+G#3+H3:1.5 P:1.5 A3+C4:1.5 P:1.5 A3+C4+E4:1.5 P:1.5 A3+C4+E4:2 A3+D4+F4:1',
      'A3+C4+E4:1.5 P:1.5 E3+G#3+H3:2 E3+A3+C4:1 E3+G#3+H3:1.5 P:1.5 A3+C4:1 P:1 E3+H3:1 A3+C4:1.5 P:0.5 C3:0.917',
      'P:0.083 F3+C4+F4:1 C3:0.917 P:0.083 F3:0.917 P:0.083 A3+C4+F4:1 F3:0.917 P:0.083 A3:0.917 P:0.083 C4:1',
      'A3:1 D4:1 C4:1 A3:1 F3:1 G3:1 E3:1 A3:1 G3:1 E3:1 C3:1 F3:1',
      'C3:1 A3:1 C3+G3:1.5 P:0.5 C3:1 F3:1 C3:1 F3:1 A3:1 F3:1 A3:1 C4:1',
      'A3:1 D4:1 C4:1 A3:1 F3:1 G3:1 E3:1 A3+E4+G4:1 G3+E4+G4:1 E3:0.917 P:0.083 C3:0.917',
      'P:0.083 F3+C4+F4:1 C3:0.917 P:0.083 E3+C4:1 F3:1.5 P:1.5 A3+C4:1.5 P:1.5 A3+C4+E4:1.5 P:1.5 A3+C4+E4:2',
      'A3+D4+F4:1 A3+C4+E4:1.5 P:1.5 E3+G#3+H3:2 E3+A3+C4:1 E3+G#3+H3:1.5 P:1.5 A3+C4:1 P:1 A3+C4:1 E3+G#3+H3:1.5 P:1.5',
      'A3+C4:1.5 P:1.5 A3+C4+E4:1.5 P:1.5 A3+C4+E4:2 A3+D4+F4:1 A3+C4+E4:1.5 P:1.5 E3+G#3+H3:2 E3+A3+C4:1 E3+G#3+H3:1.5 P:1.5',
      'A3+C4:1 P:1 E3+H3:1 A3+C4:1.5 P:1.5'
    ].join(' '),
    melodie: [
      'E4:1 A4:1 E4:1 A4:1 C5:1 A4:1 C5:1 E5:1 C5:1 F5:1 E5:1@5=3 C5:1@5=2',
      'A4:1@5=1 H4:1 G#4:1 C5:1 H4:1 G#4:1 E4:1 A4:1 E4:1 C5:1 H4:2 E4:1',
      'A4:1 E4:1 A4:1 C5:1 A4:1 C5:1 E5:1 C5:1 F5:1 E5:1@5=3 C5:1@5=2 A4:1@5=1',
      'H4:1 G#4:1 C5:1 H4:1 G#4:1 E4:1 A4:1 E4:1 G#4:1 A4:3 A4:3 A4:3',
      'A4:2 A4:1 A4:3 C5:2 C5:1 C5:3 C5:1 A4:1 F4:1 G4:3 A4:3 A4:3',
      'A4:2 A4:1 A4:3 C5:2 C5:1 C5:3 A4:2 G4:1 F4:2 E4:1@5=1 A4:1 E4:1',
      'A4:1 C5:1 A4:1 C5:1 E5:1 C5:1 F5:1 E5:1@5=3 C5:1@5=2 A4:1@5=1 H4:1 G#4:1',
      'C5:1 H4:1 G#4:1 E4:1 A4:1 E4:1 C5:1 H4:2 E4:1 A4:1 E4:1 A4:1',
      'C5:1 A4:1 C5:1 E5:1 C5:1 F5:1 E5:1@5=3 C5:1@5=2 A4:1@5=1 H4:1 G#4:1 C5:1',
      'H4:1 G#4:1 E4:1 A4:1 E4:1 G#4:1 A4:3'
    ].join(' ')
  },
  {
    id: 'kanon',
    name: 'Kanon von Pachelbel',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 66,
    einzaehlen: 4,
    zuordnung: {
      5: { A3: 0, H3: 0, C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 3, H4: 3, C5: 4, D5: 4, E5: 4, F5: 4, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'C3:1 G2:1 A2:1 E3:1 F3:1 C3:1 F3:1 G2:1 C3:1 G2:1 A2:1 E3:1',
      'F3:1 C3:1 F3:1 G2:1 C3:1 G2:1 A2:1 E3:1 F3:1 C3:1 F3:1 G2:1',
      'C3:1 G2:1 A2:1 E3:1 F3:1 C3:1 F3:1 G2:1 C3:1 G2:1 A2:1 E3:1',
      'F3:1 C3:1 F3:1 G2:1 C3:1 G2:1 A2:1 E3:1 F3:1 C3:1 F3:1 G2:1',
      'C3:1 G2:1 A2:1 E3:1 F3:1 C3:1 F3:1 G2:1 C3:4'
    ].join(' '),
    melodie: [
      'E5:1 D5:1@5=3 C5:1 H4:1 A4:1@5=2 G4:1@5=1 A4:1@5=2 H4:1 C5:1 H4:1 A4:1@5=2 G4:1',
      'F4:1 E4:1 F4:1 D4:1@5=1 C4:0.5 E4:0.5 G4:0.5 F4:0.5 E4:0.5 C4:0.5 E4:0.5 D4:0.5',
      'C4:0.5@5=1 A3:0.5 C4:0.5@5=1 G4:0.5 F4:0.5 A4:0.5@5=4 G4:0.5 F4:0.5 E4:0.5 C4:0.5 D4:0.5@5=1 H4:0.5',
      'C5:0.5 E5:0.5@5=3 G5:0.5 G4:0.5@5=2 A4:0.5 F4:0.5 G4:0.5 E4:0.5 C4:0.5 C5:0.5 C5:0.75 H4:0.25',
      'C5:0.25 H4:0.25 C5:0.25 C4:0.25@5=1 H3:0.25 G4:0.25 D4:0.25 E4:0.25 C4:0.25 C5:0.25 H4:0.25 A4:0.25@5=2',
      'H4:0.25 E5:0.25 G5:0.25@5=3 A5:0.25 F5:0.25@5=3 E5:0.25 D5:0.25@5=3 F5:0.25 E5:0.25@5=3 D5:0.25@5=2 C5:0.25 H4:0.25',
      'A4:0.25@5=2 G4:0.25 F4:0.25 E4:0.25 D4:0.25 F4:0.25 E4:0.25 D4:0.25 C4:0.25@5=1 D4:0.25 E4:0.25 F4:0.25',
      'G4:0.25 D4:0.25 G4:0.25 F4:0.25 E4:0.25 A4:0.25@5=4 G4:0.25 F4:0.25 G4:0.25 F4:0.25 E4:0.25 D4:0.25',
      'C4:0.25@5=1 A3:0.25 A4:0.25@5=2 H4:0.25 C5:0.25 H4:0.25 A4:0.25@5=2 G4:0.25 F4:0.25 E4:0.25 D4:0.25 A4:0.25',
      'G4:0.25@5=2 A4:0.25@5=4 G4:0.25 F4:0.25 E4:0.5 E5:0.5 D5:1.5@5=3 C5:0.5@5=2 E5:1@5=3 A5:1 G5:1@5=2 A5:1@5=3',
      'H5:1 E5:4@5=3'
    ].join(' ')
  },
  {
    id: 'morgen',
    name: 'Morgenstimmung',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 138,
    einzaehlen: 6,
    zuordnung: {
      5: { G3: 0, H3: 0, C4: 0, D4: 0, E4: 1, 'F#4': 2, G4: 2, 'G#4': 3, A4: 3, H4: 4, C5: 4, D5: 4, E5: 4, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 6, auftakt: 0 },
    linke: [
      'C3+E3+G3:6 C3+E3+G3:6 C3+E3+G3:3 A2+C3+E3:3 C3+E3+G3:3 G3:1 E3:1 D3:1 C3+E3+G3:6 C3+E3+G3:6 C3+E3+G3:3 C3+E3+A3:3',
      'E3+G#3+H3:3 H3:1 G#3:1 F#3:1 E3+G#3+H3:6 E3+G#3+H3:6 E3+G#3+H3:3 E3+G#3+C4:3 E3+G#3+H3:3 H3:1 G#3:1 F#3:1',
      'E3+G#3+H3:6 E3+G#3+H3:6 E3+G#3+H3:3 A3+C4+E4:3 G3+H3+D4:3 D4:1 H3:1 A3:1 G3+H3+D4:6 G2+H2+D3:6 G3+H3+D4:3 G2+H2+D3:3',
      'G3+H3+F4:3 G2+H2+F3:3 C3+E3+G3:6 C3+E3+G3:6 C3+E3+G3:3 C3+E3+A3:3 C3+E3+G3:3 A3:3 C3+E3+G3:3 A3:3 G3:1 E3:1',
      'D3:1 C3:1 D3:1 E3:1 G3:1 E3:1 D3:1 C3:1 D3:0.5 E3:0.5 D3:0.5 E3:0.5',
      'C3+G3:6 A2+E3:6 G2+C3:6'
    ].join(' '),
    melodie: [
      'G4:1@5=3 E4:1@5=2 D4:1@5=1 C4:1 D4:1@5=1 E4:1@5=2 G4:1@5=3 E4:1@5=2 D4:1@5=1 C4:1 D4:0.5@5=1 E4:0.5@5=2',
      'D4:0.5 E4:0.5 G4:1 E4:1 G4:1 A4:1 E4:1 A4:1 G4:1 E4:1 D4:1 C4:3@5=1',
      'G4:1@5=3 E4:1@5=2 D4:1@5=1 C4:1 D4:1@5=1 E4:1@5=2 G4:1@5=3 E4:1@5=2 D4:1@5=1 C4:1 D4:0.5@5=1 E4:0.5@5=2',
      'D4:0.5 E4:0.5 G4:1 E4:1 G4:1 A4:1 E4:1 A4:1 H4:1 G#4:1 F#4:1 E4:3',
      'H4:1 G#4:1 F#4:1 E4:1 F#4:1 G#4:1 H4:1 G#4:1 F#4:1 E4:1 F#4:0.5 G#4:0.5',
      'F#4:0.5 G#4:0.5 H4:1 G#4:1@5=2 H4:1@5=3 C5:1 G#4:1 C5:1 H4:1@5=3 G#4:1@5=2 F#4:1@5=1 E4:3@5=0',
      'H4:1 G#4:1 F#4:1 E4:1 F#4:1 G#4:1 H4:1 G#4:1 F#4:1 E4:1 F#4:0.5 G#4:0.5',
      'F#4:0.5 G#4:0.5 H4:1 G#4:1@5=2 H4:1@5=3 C5:1 A4:1@5=2 C5:1@5=3 D5:1 H4:1@5=3 A4:1@5=2 G4:3@5=1',
      'D5:1 H4:1@5=3 A4:1@5=2 G4:1@5=1 A4:0.5 H4:0.5 A4:0.5@5=2 H4:0.5@5=3 D5:1 H4:1@5=3 A4:1@5=2 G4:1@5=1',
      'A4:0.5 H4:0.5 A4:0.5@5=2 H4:0.5@5=3 D5:1 H4:1@5=3 G4:1 D4:1 H3:1@5=1 G3:1 D5:1 H4:1@5=3',
      'G4:1 D4:1 H3:1@5=1 G3:1 G5:1 E5:1@5=3 D5:1 C5:1@5=3 D5:1 E5:1@5=3 G5:1 E5:1@5=3',
      'D5:1 C5:1@5=2 D5:0.5@5=3 E5:0.5 D5:0.5@5=2 E5:0.5@5=3 G5:1 E5:1@5=2 G5:1@5=3 A5:1 E5:1@5=3 A5:1',
      'G4:1@5=3 E4:1@5=2 D4:1@5=1 C4:1 D4:1@5=1 E4:1@5=2 G4:1@5=3 E4:1@5=2 D4:1@5=1 C4:1 D4:0.5@5=1 E4:0.5@5=2',
      'D4:0.5 E4:0.5 G4:6 A4:6 G4:6 A4:6 E5:6'
    ].join(' ')
  },
  {
    id: 'nocturne',
    name: 'Nocturne von Chopin',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 112,
    einzaehlen: 6,
    zuordnung: {
      5: { G4: 0, 'G#4': 0, A4: 0, H4: 1, C5: 2, D5: 2, E5: 3, F5: 4, 'F#5': 4, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 6, auftakt: 1 },
    linke: [
      'P:1 C3:0.5 P:0.5 E3+C4:1 G3+C4+E4:1 C3:0.5 P:0.5 F3+H3:1 G#3+H3+F4:1 C3:0.5 P:0.5 E3+C4:1',
      'G3+C4+E4:1 H2:0.5 P:0.5 E3+C4:1 G3+C4+E4:1 A2:0.5 P:0.5 E3+C#4:1 G3+C#4+E4:1 A2:0.5 P:0.5 E3+C#4:1',
      'A3+C#4+G4:1 D3:0.5 P:0.5 D3+B3:1 G3+B3+C#4:1 D3:0.5 P:0.5 D3+A3:1 F3+A3+D4:1 G2:0.5 P:0.5 D3+H3:1',
      'G3+H3+F4:1 G#2:0.5 P:0.5 E3+D4:1 H3+D4+E4:1 A2:0.5 P:0.5 E3+C4:1 A3+C4+G4:1 F#2:0.5 P:0.5 D#3+C4:1',
      'A3+C4+D#4:1 G2:0.5 P:0.5 D3+C4:1 G3+C4+F4:1 G2:0.5 P:0.5 D3+H3:1 G3+F4:1 C3:0.5 P:0.5 E3+C4:1',
      'G3+C4+E4:1 C3:0.5 P:0.5 E3+C4:1 G3+C4+E4:1 G2:0.5 P:0.5 D3+H3:1 G3+H3+F4:1 G2:0.5 P:0.5 D3+H3:1',
      'G3+H3+F4:1 F#2:0.5 P:0.5 D3+A3:1 A3+D4:1 F#2:0.5 P:0.5 D3+A3:1 A3+D4:1 F3:0.5 P:0.5 C3+A3:1',
      'F3+A3+C4:1 F3:1 C3+G#3:1 F3+G#3+C4:1 C3:0.5 P:0.5 E3+C4:1 G3+C4+E4:1 C3:0.5 P:0.5 E3+C4:1 G3+C4+E4:1',
      'C#3:0.5 P:0.5 C#3+B3:1 G3+B3+E4:1 C#3:1 C#3+A3:1 G3+A3+E4:1 D3:0.5 P:0.5 D3+C4:1 A3+C4+F#4:1 E3:0.5',
      'P:0.5 E3+H3:1 G3+H3+G4:1 A2:0.5 P:0.5 E3+C4:1 A3+C4+E4:1 D3:0.5 P:0.5 D3+C4:1 A3+C4+D4:1 G3+H3:0.5',
      'P:0.5 F#3+C4:0.5 P:0.5 F3:0.5 P:0.5 E3:0.5 P:0.5 D3+A3+C4:0.5 P:1.5 C3:0.5 P:0.5 E3+C4:1',
      'G3+C4+E4:1 C3:0.5 P:0.5 F3+H3:1 G#3+H3+F4:1 C3:0.5 P:0.5 E3+C4:1 G3+C4+E4:1 H2:0.5 P:0.5 E3+C4:1',
      'G3+C4+E4:1 A2:0.5 P:0.5 E3+C#4:1 G3+C#4+E4:1 A2:0.5 P:0.5 E3+C#4:1 A3+C#4+G4:1 D3:0.5 P:0.5 D3+B3:1',
      'G3+B3+C#4:1 D3:0.5 P:0.5 D3+A3:1 F3+A3+D4:1 G2:0.5 P:0.5 D3+H3:1 G3+H3+F4:1 G#2:0.5 P:0.5 E3+D4:1',
      'H3+D4+E4:1 A2:0.5 P:0.5 E3+C4:1 A3+C4+G4:1 F#2:0.5 P:0.5 D#3+C4:1 A3+C4+D#4:1 G2:0.5 P:0.5 D3+C4:1',
      'G3+C4+F4:1 G2:0.5 P:0.5 D3+H3:1 G3+F4:1 C3:0.5 P:0.5 E3+C4:1 G3+C4+E4:1 C3:0.5 P:0.5 E3+C4:1'
    ].join(' '),
    melodie: [
      'G4:1 E5:4 D5:1 E5:1 D5:3 C5:2@5=1 G4:1 E5:2 A4:1 A5:2 E5:1 G5:3',
      'F5:2@5=3 E5:1@5=2 D5:3@5=1 E5:2 H4:1 C5:3 A4:3@5=1 G4:1 H5:1 A5:1@5=3 G5:0.5 F5:0.5@5=3',
      'E5:0.5@5=2 F5:0.5 A4:0.5 H4:0.5 C5:5 C5:1 D5:3@5=3 E5:2@5=4 D5:1 D5:3 A4:3 C5:1',
      'C5:1 C5:1 C5:1 H4:0.5 C5:0.5 D5:0.667@5=3 C5:0.333 C5:3 G4:3 G5:3@5=3 F#5:2 E5:1',
      'D5:3 H4:3 C5:3 H4:1 A4:1 H4:1 G4:1 G#4:1@5=1 G#4:1 A4:1@5=1 A4:1@5=1 G4:1',
      'E5:4 D5:1 E5:1 D5:3 C5:2@5=1 G4:1 E5:2 A4:1 A5:2 E5:1 G5:3 F5:2@5=3',
      'E5:1@5=2 D5:3@5=1 E5:2 H4:1 C5:3 A4:3@5=1 G4:1 H5:1 A5:1@5=3 G5:0.5 F5:0.5@5=3 E5:0.5@5=2',
      'F5:0.5 A4:0.5 H4:0.5 C5:5'
    ].join(' ')
  },
  {
    id: 'gnossienne',
    name: 'Gnossienne Nr. 1',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 72,
    einzaehlen: 4,
    zuordnung: {
      5: { A4: 0, H4: 0, D5: 1, 'D#5': 1, E5: 2, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 3 },
    linke: [
      'C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 A3:1',
      'C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 E3:1 G3+H3:2 G3+H3:1 A3:1 C4+E4:2 C4+E4:1 A3:1',
      'C4+E4:2 C4+E4:1 D3:1 F3+A3:2 F3+A3:1 D3:1 F3+A3:2 F3+A3:1 A2:1 E3+A3:2 E3+A3:1 A2:1',
      'E3+A3:2 E3+A3:1 D3:1 F3+A3:2 F3+A3:1 D3:1 F3+A3:2 F3+A3:1 A2:1 E3+A3:2 E3+A3:1 A2:1',
      'E3+A3:2 E3+A3:1 A3:1 C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 A3:1',
      'C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1 E3:1 G3+H3:2 G3+H3:1 A3:1',
      'C4+E4:2 C4+E4:1 A3:1 C4+E4:2 C4+E4:1'
    ].join(' '),
    melodie: [
      'E5:0.5 G5:0.5 F#5:1 E5:1 D#5:2 D#5:3 E5:0.5 G5:0.5 F#5:1 E5:1 A5:2 A5:3',
      'E5:0.5 G5:0.5 F#5:1 E5:1 D#5:2 H4:2 H4:1 H4:3 H4:1@5=1 A4:7 D5:2 H4:2',
      'D5:2@5=2 H4:2@5=1 H4:1@5=1 A4:7 D5:2 H4:2 D5:2@5=2 H4:2@5=1 H4:1@5=1 A4:8 E5:0.5 G5:0.5',
      'F#5:1 E5:1 D#5:2 D#5:3 E5:0.5 G5:0.5 F#5:1 E5:1 A5:2 A5:3 E5:0.5 G5:0.5',
      'F#5:1 E5:1 D#5:2 H4:2 H4:1 H4:3 H4:1 A4:7@5=1'
    ].join(' ')
  },
  {
    id: 'humoreske',
    name: 'Humoreske von Dvořák',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 4,
    zuordnung: {
      5: { E4: 0, G4: 0, A4: 1, B4: 1, H4: 2, C5: 2, 'C#5': 2, D5: 2, E5: 3, 'F#5': 3, G5: 4, A5: 4, B5: 4, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'G2:0.5 P:0.5 D3+H3:0.5 P:0.5 G3+D4:0.5 P:0.5 H3+G4:0.5 P:0.5 C3:0.5 P:0.5 E3+C4:0.5 P:0.5',
      'E3+C4:0.5 P:0.5 C4+G4:0.5 P:0.5 G2:0.5 P:0.5 D3+H3:0.5 P:0.5 G3+D4:0.5 P:0.5 H3+G4:0.5 P:0.5',
      'D3:1 G3:1 F#3:2 G2:0.5 P:0.5 D3+H3:0.5 P:0.5 G3+D4:0.5 P:0.5 H3+G4:0.5 P:0.5 C3:0.5',
      'P:0.5 E3+C4:0.5 P:0.5 G3+E4:0.5 P:0.5 C4+G4:0.5 P:0.5 H2+H3:1 E3:0.5 D#3:0.5 D3+C4:2 G2:0.5',
      'P:0.25 D3:0.25 D4:0.5 P:0.25 D3:0.25 G3:1 P:1 G2:0.5 D3+H3:0.5 G3+D4:0.5 P:0.5 H2:0.5',
      'G3+D4:0.5 H3+G4:0.5 P:0.5 C3+G3:0.5 E4:0.5 C4:0.5 G3:0.5 E3:0.25 G#3:1.75 A2:0.5 E3:0.5 A3:1',
      'D3:1 E3:0.5 F#3:0.5 G2:1 D3:0.5 G3:0.5 D3:1 P:1 G2:0.5 D3+H3:0.5 G3+D4:0.5 P:0.5',
      'H2:0.5 G3+D4:0.5 H3+G4:0.5 P:0.5 C3+G3:0.5 E4:0.5 C4:0.5 G3:0.5 E3:0.25 G#3:1.75 A2:0.5 E3:0.5',
      'C4:1 D3+C4:2 D#3+A3:1 E3+G3:1 A2:1 D3+E3:0.5 F#3:0.5 G2:0.5 P:0.5 D3+H3:0.5 P:0.5 G3+D4:0.5',
      'P:0.5 H3+G4:0.5 P:0.5 C3:0.5 P:0.5 E3+C4:0.5 P:0.5 G3+E4:0.5 P:0.5 C4+G4:0.5 P:0.5 G2:0.5',
      'P:0.5 D3+H3:0.5 P:0.5 G3+D4:0.5 P:0.5 H3+G4:0.5 P:0.5 D3:1 G3:1 F#3:2 G2:0.5 P:0.5',
      'D3+H3:0.5 P:0.5 G3+D4:0.5 P:0.5 H3+G4:0.5 P:0.5 C3:0.5 P:0.5 E3+C4:0.5 P:0.5 G3+E4:0.5 P:0.5',
      'C4+G4:0.5 P:0.5 H2+H3:1 E3+D4:1 A2+C#4:1 D3+C4:1 G2+H3:1 D3:1 G3:1 P:1'
    ].join(' '),
    melodie: [
      'G4:0.75 A4:0.25 G4:0.75 A4:0.25 H4:0.75 D5:0.25@5=3 E5:0.75@5=4 D5:0.25 G5:0.75 F#5:0.25 A5:0.75 G5:0.25@5=3',
      'F#5:0.75@5=2 A5:0.25 G5:0.75@5=3 E5:0.25@5=2 D5:1@5=1 E5:0.75 D5:0.25 G5:0.75 E5:0.25 D5:0.75 H4:0.25@5=3 A4:4',
      'G4:0.75 A4:0.25 G4:0.75 A4:0.25 H4:0.75 D5:0.25@5=3 E5:0.75@5=4 D5:0.25@5=1 E5:0.75@5=2 F#5:0.25 A5:0.75 G5:0.25@5=3',
      'F#5:0.75@5=2 A5:0.25 G5:0.75@5=3 E5:0.25@5=2 D5:1@5=1 G5:0.75 G4:0.25 A4:1 D5:1 G4:4 H4:1 H5:1',
      'A5:1@5=3 G5:1 G5:1 F#5:1@5=2 E5:1 D5:1 D5:1 C5:0.5@5=1 E5:0.5 D5:1 C5:1@5=1 H4:0.5',
      'A4:0.5 G4:2 G4:0.5 A4:0.5 H4:1 H5:1 A5:0.25@5=3 H5:0.25 A5:0.5@5=3 G5:1 G5:1 F#5:1',
      'E5:0.25@5=2 F#5:0.25@5=4 E5:0.5 D5:1 D5:0.5 C5:0.5@5=1 D5:0.5 E5:0.5 H4:0.5 A4:0.5 H4:0.5 E4:0.25',
      'C5:0.25@5=4 H4:1@5=3 B4:2@5=2 A4:1 G4:0.75 A4:0.25 G4:0.75 A4:0.25 H4:0.75 D5:0.25@5=3 E5:0.75@5=4 D5:0.25',
      'G5:0.75 F#5:0.25 A5:0.75 G5:0.25@5=3 F#5:0.75@5=2 A5:0.25 G5:0.75@5=3 E5:0.25@5=2 D5:1@5=1 E5:0.75 D5:0.25 G5:0.75',
      'E5:0.25 D5:0.75@5=1 H4:0.25 A4:4 G4:0.75 A4:0.25 G4:0.75 A4:0.25 H4:0.75 D5:0.25@5=3 E5:0.75@5=4 D5:0.25',
      'G5:0.75 F#5:0.25 A5:0.75 G5:0.25@5=3 F#5:0.75@5=2 A5:0.25 G5:0.75@5=3 E5:0.25@5=2 D5:1@5=1 B5:0.75 D5:0.25 C#5:0.75@5=1',
      'B5:0.25 A5:0.75@5=3 E5:0.25@5=2 G5:4'
    ].join(' ')
  },
  {
    id: 'schwan',
    name: 'Der Schwan',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 6,
    zuordnung: {
      5: { E3: 0, 'F#3': 0, G3: 0, 'G#3': 0, A3: 0, B3: 0, H3: 1, C4: 1, 'C#4': 1, D4: 1, E4: 2, 'F#4': 2, G4: 3, 'G#4': 3, A4: 3, B4: 3, H4: 3, C5: 3, D5: 3, E5: 4, 'F#5': 4, G5: 4, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 6, auftakt: 0 },
    linke: [
      'G2:0.5 H2:0.5 G3:0.5 H2:0.5 G2:0.5 H2:0.5 G2:0.5 H2:0.5 G3:0.5 H2:0.5 G2:0.5 H2:0.5',
      'G2:0.5 E3:0.5 P:0.5 E3:0.5 G2:0.5 E3:0.5 G2:0.5 E3:0.5 A3:0.5 E3:0.5 G2:0.5 C3:0.5',
      'G2:0.5 P:1.5 G2:0.5 E3:0.5 G2:0.5 D3:0.5 H3:0.5 D3:0.5 G2:0.5 D3:0.5 G2:0.5 D3:0.5',
      'G3:0.5 D3:0.5 G2:0.5 H2:0.5 G2:0.5 D3:0.5 G3:0.5 D3:0.5 G2:0.5 H2:0.5 G2:0.5 H2:0.5',
      'G3:0.5 H2:0.5 G2:0.5 H2:0.5 G2:0.5 H2:0.5 G3:0.5 H2:0.5 G2:0.5 H2:0.5 F#2:0.5 E3:0.5',
      'P:0.5 E3:0.5 F#2:0.5 E3:0.5 F#2:0.5 E3:0.5 G3:0.5 E3:0.5 F#2:0.5 E3:0.5 F#2:0.5 D3:0.5',
      'P:0.5 D3:0.5 F#2:0.5 D3:0.5 F#2:0.5 C#3:0.5 F#3:0.5 C#3:0.5 F#2:0.5 C#3:0.5 H2:0.5 F#3:0.5',
      'H3:0.5 F#3:0.5 H2:0.5 F#3:0.5 H2:0.5 F#3:0.5 H3:0.5 F#3:0.5 H2:0.5 F#3:0.5 G2:0.5 D3:0.5',
      'G3:0.5 D3:0.5 G2:0.5 H2:0.5 G2:0.5 D3:0.5 G3:0.5 D3:0.5 G2:0.5 H2:0.5 F#2:0.5 E3:0.5',
      'A3:0.5 E3:0.5 F#2:0.5 E3:0.5 F#2:0.5 E3:0.5 A3:0.5 E3:0.5 F#2:0.5 E3:0.5 F#2:0.5 E3:0.5',
      'A3:0.5 E3:0.5 F#2:0.5 E3:0.5 F#2:0.5 D3:0.5 A3:0.5 D3:0.5 F#2:0.5 D3:0.5 G2:0.5 H2:0.5',
      'G3:0.5 H2:0.5 F3:0.5 H2:0.5 E3:0.5 H2:0.5 G#3:0.5 H2:0.5 E3:0.5 H2:0.5 A2:0.5 E3:0.5',
      'A3:0.5 E3:0.5 A2:0.5 E3:0.5 A2:0.5 F#3:0.5 A3:0.5 F#3:0.5 A2:0.5 F#3:0.5 G2:0.5 H2:0.5',
      'G3:0.5 H2:0.5 G2:0.5 H2:0.5 E3:3 D3:0.25 D3:0.25 G3:0.5 P:0.5 G3:0.5 P:4 D3:1',
      'P:2 D4:0.5 P:4 E5:0.5 P:0.5 D5:0.5 E5:0.25 P:0.25 H4:0.5 D5:0.5 H4:0.5 H4:0.5',
      'E4:0.5 D5:0.5 D4:0.5 E4:0.5 H3:0.5 D4:0.5 H3:0.5 H3:0.5 E3:0.5 H3:0.5 D3:0.5 G3:0.5',
      'D3:0.5'
    ].join(' '),
    melodie: [
      'G4:1 F#4:1 H3:1 E4:1 D4:1 G3:1 A3:2.5@5=1 H3:0.5@5=2 C4:3@5=3 E3:2 F#3:0.5@5=1 G3:0.5@5=2',
      'A3:0.5 H3:0.5 C4:0.5@5=0 D4:0.5 E4:0.5 F#4:0.5@5=3 H4:6@5=4 G4:1 F#4:1 H3:1 E4:1 D4:1',
      'G3:1 B3:2.5@5=1 H3:0.5@5=2 C#4:3@5=3 F#3:1.5 G#3:0.5@5=1 B3:0.5 H3:0.5 C#4:0.5@5=2 D4:0.5@5=0 E4:0.5@5=1 F#4:0.5',
      'G#4:0.5 B4:0.5@5=2 D5:6 G5:1 F#5:1@5=3 H4:1@5=2 E5:1 D5:1 G4:1@5=1 A4:2.5@5=2 H4:0.5 C5:3@5=4',
      'E4:2@5=1 F#4:0.5 G4:0.5 A4:0.5@5=4 H4:0.5@5=1 C5:0.5@5=2 D5:0.5 E5:0.5 F#5:0.5@5=3 H5:6 H4:1 A4:1@5=2',
      'E4:1@5=1 G4:1 F#4:1 C4:1 E4:1 D4:1 G3:1 A3:1@5=1 H3:1@5=2 G3:1 H3:3 C4:1@5=2',
      'D4:1@5=3 H3:1 E4:3 E5:1@5=3 F#5:1 D5:1 G5:12'
    ].join(' ')
  },
  {
    id: 'schwanensee',
    name: 'Schwanensee',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 4,
    zuordnung: {
      5: { F4: 0, A4: 0, H4: 0, C5: 1, D5: 2, E5: 2, F5: 3, 'F#5': 3, G5: 4, A5: 4, B5: 4, H5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'A2:1 C3+E3:1 D3:1 F3+A3:1 A2:1 C3+E3:1 E3:1 A3+C4:1 A2:1 C3+E3:1 F#3+A3:1 F3+G#3+D4:1',
      'A2:1 C3+E3:1 D3:1 F3+A3:1 A2:1 C3+E3:1 G3:1 F#3+D#4:0.5 F3+D4:0.5 E3+C4:1 F#3:1 D3+G#3+H3:1',
      'C3+A3:1 H2+D3+G#3:1 A2+C3:1 F#3+A3:1 F3+G#3+D4:1 A2:1 C3+E3:1 A2:1 C3+E3:1 G3:1 H3+D4:1 F3:1',
      'H3+D4:1 E3:1 G3+H3:1 E3:1 G3+H3:1 D3:1 F3+A3:1 C3:1 F3+A3:1 H2:1 F#3+H3:1 E3+H3:1',
      'A3+C4:1 G3:1 H3+D4:1 F3:1 H3+D4:1 E3:1 G3+H3:1 E3:1 G3+H3:1 D3:1 F3+A3:1 C3:1',
      'F3+A3:1 B2:1 D3+F3:1 G#2:1 D3+F3:1 H2:1 D#3+F#3:1 E3:1 G#3+H3:1 A2:1 C3+E3:1 D3:1',
      'F3+A3:1 A2:1 C3+E3:1 E3:1 A3+C4:1 A2:1 C3+E3:1 F#3+A3:1 F3+G#3+D4:1 A2:1 C3+E3:1 D3:1',
      'F3+A3:1 A2:1 C3+E3:1 G3:1 F#3+D#4:0.5 F3+D4:0.5 E3+C4:1 F#3:1 D3+G#3+H3:1 C3+A3:1 H2+D3+G#3:1 A2+C3:1',
      'F#3+A3:1 F3+G#3+D4:1 A2:1 C3+E3:1 A2+E3:2'
    ].join(' '),
    melodie: [
      'E5:2 A4:0.5@5=1 H4:0.5 C5:0.5 D5:0.5 E5:1.5@5=3 C5:0.5 E5:1.5 C5:0.5 E5:1.5 A4:0.5 C5:0.5@5=2',
      'A4:0.5@5=1 F4:0.5 C5:0.5 A4:2.5 D5:0.5 C5:0.5 H4:0.5 E5:2 A4:0.5@5=1 H4:0.5 C5:0.5 D5:0.5',
      'E5:1.5@5=3 C5:0.5 E5:1.5 C5:0.5 E5:1.5 A4:0.5 C5:0.5@5=2 A4:0.5@5=1 F4:0.5 C5:0.5 A4:3 A4:1',
      'H4:1@5=1 C5:1@5=0 D5:1@5=1 E5:0.5 F5:0.5 G5:1.5 F5:0.5 E5:1@5=1 F5:0.5@5=2 G5:0.5@5=3 A5:1.5 G5:0.5@5=3',
      'F5:1@5=2 G5:0.5 A5:0.5@5=3 H5:1.5 A5:0.5@5=3 E5:0.5 C5:0.5 H4:0.5 A4:0.5@5=1 H4:1 C5:1 D5:1',
      'E5:0.5@5=1 F5:0.5 G5:1.5 F5:0.5 E5:1@5=1 F5:0.5@5=2 G5:0.5@5=3 A5:1.5 G5:0.5@5=3 F5:1@5=2 G5:0.5 A5:0.5@5=3',
      'B5:1.5 F5:0.5 D5:1@5=1 F5:0.5@5=2 B5:0.5@5=3 H5:1.5 F#5:0.5 H5:1.5 E5:0.5 E5:2 A4:0.5@5=1 H4:0.5',
      'C5:0.5 D5:0.5 E5:1.5@5=3 C5:0.5 E5:1.5 C5:0.5 E5:1.5 A4:0.5 C5:0.5@5=2 A4:0.5@5=1 F4:0.5 C5:0.5',
      'A4:2.5 D5:0.5 C5:0.5 H4:0.5 E5:2 A4:0.5@5=1 H4:0.5 C5:0.5 D5:0.5 E5:1.5@5=3 C5:0.5 E5:1.5',
      'C5:0.5 E5:1.5 A4:0.5 C5:0.5@5=2 A4:0.5@5=1 F4:0.5 C5:0.5 A4:4'
    ].join(' ')
  },
  {
    id: 'sarabande',
    name: 'Sarabande von Händel',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 58,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, F4: 0, G4: 1, A4: 1, B4: 2, C5: 3, 'C#5': 3, D5: 3, E5: 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 0 },
    linke: [
      'D3:1 D2:1 P:1 A2:1.5 B2:0.5 A2:0.5 G2:0.5 F2:1 F3:1 P:1 C3:1.5 C3:0.5',
      'B2:0.5 A2:0.5 G2:1 G3:1 G2:1 D3:1 D3:1 P:0.5 C3:0.5 B2:1 B3:1 P:1',
      'A3:1 A2:0.5 G3:0.5 F3:0.5 E3:0.5 D3:1 D2:1 P:1 A2:1.5 B2:0.5 A2:0.5 G2:0.5',
      'F2:1 F3:1 P:1 C3:1.5 C3:0.5 B2:0.5 A2:0.5 G2:0.5 G3:0.5 E3:0.5 G3:0.5 C3:0.5',
      'E3:0.5 F3:1.5 D3:0.5 B3:1 G3:1 A3:1 A2:1 D3:1 D2:1 P:1'
    ].join(' '),
    melodie: [
      'F4:1 F4:1.5 G4:0.5 E4:1 E4:2 A4:1 A4:1.5 B4:0.5 G4:1@5=0 G4:1.5@5=0 A4:0.5 B4:1',
      'B4:1.5 C5:0.5 A4:1 A4:1.5 A4:0.5 D5:1 D5:1.5 E5:0.5 C#5:1 C#5:2 F4:1 F4:1.5',
      'G4:0.5 E4:1 E4:2 A4:1 A4:1.5 B4:0.5 G4:1@5=0 G4:1.5@5=0 A4:0.5 B4:1 B4:1.5 C5:0.5',
      'A4:1.5 A4:0.5 D5:0.5 C#5:0.5@5=2 D5:0.5 E5:0.5 F5:1@5=3 E5:0.5 D5:0.5 D5:1 D5:2'
    ].join(' ')
  },
  {
    id: 'jesus',
    name: 'Jesus bleibet meine Freude',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 63,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 0, A4: 1, H4: 2, C5: 2, D5: 3, E5: 4, 'F#5': 4, G5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 3, auftakt: 0 },
    linke: [
      'P:1 D4+G4:0.75 F#4:0.25 E4+G4:0.75 A4:0.25 G4+H4:0.75 A4:0.25 E4:0.75 G4:0.25 H3+E4:0.75 D4:0.25 A3+E4:0.75',
      'F#4:0.25 D4+G4:0.75 D4:0.25 C4+E4:0.75 H3:0.25 A3:0.75 D4:0.25 A3:0.75 G4:0.25 F#4:0.75 F#4:0.25 D4:0.75',
      'F#4:0.25 G3+G4:0.75 F#4:0.25 E4+G4:0.75 A4:0.25 G4+H4:0.75 A4:0.25 E4:0.75 G4:0.25 H3+E4:0.75 G4:0.25 C4:0.75',
      'F#4:0.25 E4:0.75 E4:0.25 A3+D4:0.75 C4:0.25 H3+D4:0.75 G4:0.25 P:1.75 G4:0.25 D4:0.75 D4:0.25 D4+G4:0.75',
      'F#4:0.25 E4+G4:0.75 A4:0.25 G4+H4:0.75 A4:0.25 E4:0.75 G4:0.25 H3+E4:0.75 D4:0.25 A3+E4:0.75 F#4:0.25 D4+G4:0.75',
      'D4:0.25 C4+E4:0.75 H3:0.25 A3:0.75 D4:0.25 A3:0.75 G4:0.25 F#4:0.75 F#4:0.25 D4:0.75 F#4:0.25 G3+G4:0.75',
      'F#4:0.25 E4+G4:0.75 A4:0.25 G4+H4:0.75 A4:0.25 E4:0.75 G4:0.25 H3+E4:0.75 G4:0.25 C4:0.75 F#4:0.25 E4:0.75',
      'E4:0.25 A3+D4:0.75 C4:0.25 H3+D4:3'
    ].join(' '),
    melodie: [
      'G4:0.667 A4:0.333 H4:0.333 D5:0.334 C5:0.333 C5:0.333 E5:0.334 D5:0.333 D5:0.333 G5:0.334 F#5:0.333@5=3 G5:0.333',
      'D5:0.334 H4:0.333 G4:0.333 A4:0.334 H4:0.333 C5:0.333@5=1 D5:0.334 E5:0.333 D5:0.333 C5:0.334 H4:0.333@5=1 A4:0.333@5=0',
      'H4:0.334 G4:0.333@5=1 F#4:0.333 G4:0.334@5=1 A4:0.333@5=2 D4:0.333 F#4:0.334@5=1 A4:0.333@5=2 C5:0.333@5=3 H4:0.334 A4:0.333 H4:0.333',
      'G4:0.334 A4:0.333 H4:0.333 D5:0.334 C5:0.333 C5:0.333 E5:0.334 D5:0.333 D5:0.333 G5:0.334 F#5:0.333@5=3 G5:0.333',
      'D5:0.334 H4:0.333 G4:0.333 A4:0.334 H4:0.333 E4:0.333 D5:0.334@5=4 C5:0.333@5=3 H4:0.333 A4:0.334 G4:0.666 G4:0.334@5=1',
      'F#4:0.333 G4:0.333@5=1 H4:0.334 D5:0.333 G5:0.333 D5:0.334 H4:0.333 G4:0.333 H4:0.667 H4:0.333 G4:0.334 A4:0.333',
      'H4:0.333 D5:0.334 C5:0.333 C5:0.333 E5:0.334 D5:0.333 D5:0.333 G5:0.334 F#5:0.333@5=3 G5:0.333 D5:0.334 H4:0.333',
      'G4:0.333 A4:0.334 H4:0.333 C5:0.333@5=1 D5:0.334 E5:0.333 D5:0.333 C5:0.334 H4:0.333@5=1 A4:0.333@5=0 H4:0.334 G4:0.333@5=1',
      'F#4:0.333 G4:0.334@5=1 A4:0.333@5=2 D4:0.333 F#4:0.334@5=1 A4:0.333@5=2 C5:0.333@5=3 H4:0.334 A4:0.333 H4:0.333 G4:0.334 A4:0.333',
      'H4:0.333 D5:0.334 C5:0.333 C5:0.333 E5:0.334 D5:0.333 D5:0.333 G5:0.334 F#5:0.333@5=3 G5:0.333 D5:0.334 H4:0.333',
      'G4:0.333 A4:0.334 H4:0.333 E4:0.333 D5:0.334@5=4 C5:0.333@5=3 H4:0.333 A4:0.334 G4:0.666 G4:0.334@5=1 F#4:0.333 G4:3@5=1'
    ].join(' ')
  },
  {
    id: 'neuewelt',
    name: 'Largo aus der Neuen Welt',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 52,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, G4: 3, A4: 3, H4: 4, C5: 4, D5: 4, E5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 4, auftakt: 0 },
    linke: [
      'C2+G2:2 C3+E3+G3:2 C2+F3+H3:4 C2+G2+E3:2 E2+C3+G#3:2 F2+C3+A3:1 G3+H3:1 C2+G2+E3:2 D2+C3+A3:2 G3:1 A3:1 F2+A3:1',
      'G3:1 A3:2 F2+C3+A3:2 G3:1 A3:1 A3:1 G3:1 A3:2 C2+E3+G3:2.5 G3:0.5 P:1 F3+G3+H3:1',
      'D3:0.75 E3:0.25 F3:2 C3+E3+G3:1 H2+D3+D4:1 A2+E3+C4:1 G2+G4:1 C3+F3+A4:1.5 A3+F4:0.5 C3+E3+G3:2'
    ].join(' '),
    melodie: [
      'E4:0.75 G4:0.25 G4:1 E4:0.75 D4:0.25 C4:1 D4:0.75 E4:0.25 G4:0.75 E4:0.25 D4:2 E4:0.75',
      'G4:0.25 G4:1 E4:0.75 D4:0.25 C4:1 D4:0.5 E4:0.5 D4:0.75 C4:0.25 C4:2 A4:0.75 C5:0.25',
      'C5:1 H4:0.5@5=3 G4:0.5@5=2 A4:1 A4:0.5 C5:0.5 H4:0.5@5=3 G4:0.5@5=2 A4:2 A4:0.75 C5:0.25 C5:1',
      'H4:0.5@5=3 G4:0.5@5=2 A4:1 A4:0.5 C5:0.5 H4:0.5@5=3 G4:0.5@5=2 A4:2 E4:0.75 G4:0.25 G4:1 E4:0.5',
      'D4:0.5 C4:1 D4:0.75 E4:0.25 G4:0.75 E4:0.25 D4:2 E4:0.75 G4:0.25 G4:1 C5:0.75 D5:0.25@5=3',
      'E5:1 D5:0.75@5=3 C5:0.25@5=2 D5:0.5 A4:0.5 C5:2'
    ].join(' ')
  },
  {
    id: 'liebestraum',
    name: 'Liebestraum Nr. 3',
    gruppe: 'klavier',
    hintergrund: 'sterne',
    tempo: 96,
    einzaehlen: 6,
    zuordnung: {
      5: { 'D#4': 0, F4: 0, G4: 1, 'G#4': 2, B4: 2, C5: 3, 'C#5': 4, F5: 4 }
    },
    begleitung: { stil: 'linke-hand', takt: 6, auftakt: 1 },
    linke: [
      'P:1 G#2:0.5 D#4:0.5 G#4:0.5 P:0.5 G#4:0.5 D#4:0.5 P:0.5 D#4:0.5 G#4:0.5 P:0.5 G#4:0.5',
      'D#4:0.5 G2:0.5 E4:0.5 B4:0.5 P:0.5 B4:0.5 E4:0.5 P:0.5 E4:0.5 B4:0.5 P:0.5 B4:0.5',
      'E4:0.5 F2:0.5 D#4:0.5 A4:0.5 P:0.5 A4:0.5 D#4:0.5 P:0.5 D#4:0.5 A4:0.5 C5:0.5 A4:0.5',
      'D#4:0.5 B2:0.5 D4:0.5 G#4:0.5 P:0.5 G#4:0.5 D4:0.5 P:0.5 D4:0.5 P:1.5 D4:0.5 D#2:0.5',
      'C#4:0.5 D#4:0.5 P:0.5 D#4:0.5 C#4:0.5 D#3:0.5 C#4:0.5 D#4:0.5 G4:0.5 D#4:0.5 C#4:0.5 G#2:0.5',
      'C4:0.5 D#4:0.5 P:0.5 D#4:0.5 C4:0.5 G#2:0.5 G#3:0.5 C4:0.5 P:1 G#3:0.5 G#2:0.5 D#4:0.5',
      'G#4:0.5 P:0.5 G#4:0.5 D#4:0.5 P:0.5 D#4:0.5 G#4:0.5 P:0.5 G#4:0.5 D#4:0.5 G2:0.5 E4:0.5',
      'B4:0.5 P:0.5 B4:0.5 E4:0.5 F#2:0.5 E4:0.5 B4:0.5 P:0.5 B4:0.5 E4:0.5 F2:0.5 D#4:0.5',
      'A4:0.5 P:0.5 A4:0.5 D#4:0.5 F3:0.5 D#4:0.5 F4:0.5 C5:0.5 A4:0.5 D#4:0.5 B2:0.5 D4:0.5',
      'G#4:0.5 P:0.5 C5:0.5 G#4:0.5 B2:0.5 G#3:0.5 B3:0.5 F4:0.5 D4:0.5 B3:0.5 D#2:0.5 B3:0.5',
      'C#4:0.5 P:0.5 D#4:0.5 C#4:0.5 D#3:0.5 C#4:0.5 D#4:0.5 G4:0.5 D#4:0.5 C#4:0.5 G#2:0.5 C4:0.5',
      'D#4:0.5 P:0.5 D#4:0.5 C4:0.5 G#2:0.5 C4:0.5 P:0.5 D#4:0.5'
    ].join(' '),
    melodie: [
      'D#4:1 C5:3 C5:3 C5:5 C5:1 C5:2 C5:1 C#5:2 C5:1 C5:3 F4:2 F4:1',
      'F4:1 G4:1 G#4:1 C5:2 B4:1 G#4:5@5=1 D#4:1 C5:3 C5:3 C5:5 C5:1 C5:2',
      'C5:1 C#5:2 C5:1 F5:5 F4:1 F4:1 G4:1 G#4:1 C5:2 B4:1 G#4:5@5=1'
    ].join(' ')
  },
  {
    id: 'cancan',
    name: 'Cancan',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 138,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, 'F#4': 0, G4: 0, A4: 1, H4: 2, C5: 3, D5: 3, E5: 4, 'F#5': 4, G5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'G:2 D7:2 G:4 D7:4 G:2 D7:2 G:2 D7:2 G:4 D7:4 G:2 G:4 D7:2 G:4 D7:4 G:2 D7:2 G:2 D7:2 G:4 D7:4 G:2 G:2 D7:2 G:2 C:2 G:2 D7:2 G:2 A7:2 D7:4 G:2 C:2 G:2 D7:2 G:2 D7:2 G:2 G:2 D7:2 G:4 D7:4 G:2 D7:2 G:2 D7:2 G:4 D7:4 G:2 G:4 D7:2 G:4 D7:4 G:2 D7:2 G:2 D7:2 G:4 D7:4 G:2 G:2 '
    },
    band: { stil: 'blas' },
    melodie: [
      'G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5 E5:0.5 H4:0.5 C5:0.5 A4:1 A4:1 A4:0.5',
      'C5:0.5 H4:0.5 A4:0.5 G4:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G4:2 A4:0.5 C5:0.5',
      'H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5 E5:0.5 H4:0.5 C5:0.5 A4:1 A4:1 A4:0.5 C5:0.5 H4:0.5 A4:0.5',
      'G4:0.5 D5:0.5 A4:0.5 H4:0.5 G4:1 D4:1 G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5',
      'E5:0.5 H4:0.5 C5:0.5 A4:1 A4:1 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5',
      'C5:0.5 H4:0.5 A4:0.5 G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5 E5:0.5 H4:0.5 C5:0.5',
      'A4:1 A4:1 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 D5:0.5 A4:0.5 H4:0.5 G4:1 G5:1 D4:0.5 A4:0.5',
      'A4:0.5 H4:0.5 A4:0.5 G4:0.5 G4:0.5 H4:0.5 C5:0.5 E5:0.5 G5:0.5 E5:0.5 E5:0.5 D5:0.5 D5:1 E5:0.5',
      'F#4:0.5 F#4:0.5 E5:0.5 D5:0.5 G4:0.5 G4:0.5 H4:0.5 H4:0.5 A4:0.5 H4:0.5 A4:0.5 H4:0.5 A4:0.5 H4:0.5',
      'A4:0.5 D4:0.5 A4:0.5 A4:0.5 H4:0.5 A4:0.5 G4:0.5 G4:0.5 H4:0.5 C5:0.5 E5:0.5 G5:0.5 E5:0.5 E5:0.5',
      'D5:0.5 D5:1 E5:0.5 F#4:0.5 F#4:0.5 E5:0.5 D5:0.5 G4:0.5 G4:0.5 H4:0.5 H4:0.5 A4:0.5 H4:0.5 A4:0.5',
      'A4:0.5 G4:0.5 G4:1 G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5 E5:0.5 H4:0.5 C5:0.5',
      'A4:1 A4:1 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 G5:0.5 F#5:0.5 E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5',
      'G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5 E5:0.5 H4:0.5 C5:0.5 A4:1 A4:1 A4:0.5',
      'C5:0.5 H4:0.5 A4:0.5 G4:0.5 D5:0.5 A4:0.5 H4:0.5 G4:1 D4:1 G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5',
      'D5:1 D5:1 D5:0.5 E5:0.5 H4:0.5 C5:0.5 A4:1 A4:1 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 G5:0.5',
      'F#5:0.5 E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G4:2 A4:0.5 C5:0.5 H4:0.5 A4:0.5 D5:1 D5:1 D5:0.5',
      'E5:0.5 H4:0.5 C5:0.5 A4:1 A4:1 A4:0.5 C5:0.5 H4:0.5 A4:0.5 G4:0.5 D5:0.5 A4:0.5 H4:0.5 G4:1',
      'G5:1'
    ].join(' ')
  },
  {
    id: 'radetzky',
    name: 'Radetzky-Marsch',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 160,
    einzaehlen: 3,
    zuordnung: {
      5: { 'F#4': 0, G4: 0, A4: 0, B4: 0, H4: 1, C5: 1, 'C#5': 1, D5: 2, E5: 3, 'F#5': 3, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'G:1 G:16 D7:4 G:4 A7:4 D7:4 G:16 A7:4 G:4 D7:4 G:3 G:1 C:8 G:8 D7:4 G:4 D7:4 G:3 G:1 G:16 D7:4 G:4 A7:4 D7:4 G:16 A7:4 G:4 D7:4 G:3 '
    },
    band: { stil: 'blas' },
    melodie: [
      'H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 A4:1 G4:1 H4:0.5 B4:0.5 H4:1',
      'H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 E5:1 D5:1 D5:0.5 H4:0.5 C5:1 E5:1 D5:1 D5:0.5',
      'A4:0.5 H4:1 E5:1 D5:1 D5:0.5 H4:0.5 A4:1 F#5:1 G4:1 E5:1 F#4:1 D5:0.5 C#5:0.5 D5:0.5',
      'E5:0.5 D5:0.5 C5:0.5 H4:1 H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 A4:1 G4:1 H4:0.5 B4:0.5',
      'H4:1 H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 E5:1 D5:1 D5:0.5 H4:0.5 C#5:1 H5:1 A5:3',
      'A5:1 G5:2 F#5:1.5 E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G4:1 G4:0.5 G4:0.5 G4:1 G5:0.5 F#5:0.5',
      'G5:1 G5:0.5 F#5:0.5 G5:1 G5:0.5 F#5:0.5 G5:1 C5:1 E5:1 G5:0.5 F#5:0.5 G5:1 G5:0.5 F#5:0.5',
      'G5:1 G5:0.5 F#5:0.5 G5:1 H5:1 D5:1 D5:0.5 D5:0.5 D5:2 C5:1 E5:0.5 E5:0.5 E5:2 D5:1',
      'G5:0.5 G5:0.5 F#5:1 F#5:0.5 E5:0.5 D5:1 C5:1 E5:1 E5:0.5 D5:0.5 C5:1 H4:0.5 B4:0.5 H4:1',
      'H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 A4:1 G4:1 H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1',
      'H4:0.5 B4:0.5 H4:1 E5:1 D5:1 D5:0.5 H4:0.5 C5:1 E5:1 D5:1 D5:0.5 A4:0.5 H4:1 E5:1',
      'D5:1 D5:0.5 H4:0.5 A4:1 F#5:1 G4:1 E5:1 F#4:1 D5:0.5 C#5:0.5 D5:0.5 E5:0.5 D5:0.5 C5:0.5',
      'H4:1 H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5 H4:1 A4:1 G4:1 H4:0.5 B4:0.5 H4:1 H4:0.5 B4:0.5',
      'H4:1 H4:0.5 B4:0.5 H4:1 E5:1 D5:1 D5:0.5 H4:0.5 C#5:1 H5:1 A5:3 A5:1 G5:2 F#5:1.5',
      'E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G4:1 G4:0.5 G4:0.5 G4:1'
    ].join(' ')
  },
  {
    id: 'habanera',
    name: 'Habanera aus Carmen',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 66,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, F4: 1, 'F#4': 1, G4: 2, 'G#4': 2, A4: 3, B4: 3, H4: 3, C5: 4, 'C#5': 4, D5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 2,
      auftakt: 0,
      akkorde: 'Dm:6 A7:2 B:4 Gm:2 Dm:2 Dm:6 A7:2 B:4 Gm:2 D:1.75 D:6.25 A7:2 Em:4 G:2 A7:2 D:6 G:2 Em:4 A7:2 D:2 Dm:6 A7:2 B:4 Gm:2 Dm:2 Dm:6 A7:2 B:4 Gm:2 D:2'
    },
    band: { stil: 'pub' },
    melodie: [
      'D5:0.5 C#5:0.5 C5:0.333 C5:0.333 C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25 A4:0.25 G#4:0.5 G4:0.5 F4:0.5 E4:0.25',
      'F4:0.25 G4:0.5 F4:0.5 E4:1 D5:0.5 C#5:0.5 C5:0.333 C5:0.333 C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25 A4:0.25',
      'G4:0.5 F4:0.5 E4:0.5 D4:0.25 E4:0.25 F4:0.5 E4:0.5 D4:0.75 D5:0.75 C#5:0.5 C5:0.333 C5:0.333 C5:0.334 H4:0.5',
      'B4:0.5 A4:0.5 A4:0.25 A4:0.25 G#4:0.5 G4:0.5 F4:0.5 E4:0.25 F4:0.25 G4:0.5 F4:0.5 E4:0.75 F4:0.25 D5:0.5',
      'C#5:0.5 C5:0.333 C5:0.333 C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25 A4:0.25 G4:0.5 F4:0.5 E4:0.5 D4:0.25 E4:0.25',
      'F4:0.5 E4:0.5 D4:0.75 A4:0.25 D4:0.5 E4:0.5 F#4:0.75 A4:0.25 F#4:0.5 E4:0.5 D4:0.75 E4:0.25 F#4:0.5 G4:0.5',
      'A4:0.25 A4:0.25 A4:0.25 A4:0.25 H4:0.5 A4:0.5 G4:0.75 H4:0.25 E4:0.5 F#4:0.5 G4:0.75 H4:0.25 G4:0.5 F#4:0.5',
      'E4:0.75 F#4:0.25 G4:0.5 A4:0.5 H4:0.25 H4:0.25 H4:0.25 H4:0.25 C#5:0.5 H4:0.5 A4:2.75 A4:0.25 F#4:0.5 E4:0.5',
      'D4:0.75 E4:0.25 F#4:0.5 G4:0.5 A4:0.25 A4:0.25 A4:0.25 A4:0.25 D5:0.5 C#5:0.5 G4:2.75 H4:0.25 G4:0.5 F#4:0.5',
      'E4:0.5 F#4:0.5 G4:0.5 A4:0.5 C#5:0.333 H4:0.333 A4:0.334 G4:0.333 F#4:0.333 E4:0.334 D4:1 D5:0.5 C#5:0.5 C5:0.333',
      'C5:0.333 C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25 A4:0.25 G#4:0.5 G4:0.5 F4:0.5 E4:0.25 F4:0.25 G4:0.5 F4:0.5',
      'E4:1 D5:0.5 C#5:0.5 C5:0.333 C5:0.333 C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25 A4:0.25 G4:0.5 F4:0.5 E4:0.5',
      'D4:0.25 E4:0.25 F4:0.5 E4:0.5 D4:0.75 D5:0.75 C#5:0.5 C5:0.333 C5:0.333 C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25',
      'A4:0.25 G#4:0.5 G4:0.5 F4:0.5 E4:0.25 F4:0.25 G4:0.5 F4:0.5 E4:0.75 F4:0.25 D5:0.5 C#5:0.5 C5:0.333 C5:0.333',
      'C5:0.334 H4:0.5 B4:0.5 A4:0.5 A4:0.25 A4:0.25 G4:0.5 F4:0.5 E4:0.5 D4:0.25 E4:0.25 F4:0.5 E4:0.5 D4:1'
    ].join(' ')
  },
  {
    id: 'ungarisch5',
    name: 'Ungarischer Tanz Nr. 5',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 160,
    einzaehlen: 4,
    zuordnung: {
      5: { A3: 0, H3: 0, C4: 0, D4: 0, E4: 0, F4: 0, G4: 0, 'G#4': 0, A4: 0, H4: 1, C5: 1, 'C#5': 1, D5: 2, E5: 3, F5: 4, 'F#5': 4, G5: 4, 'G#5': 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'Am:8 E7:4 Am:4 Dm:4 Am:4 E7:4 Am:12 G7:4 C:4 Dm:4 Am:4 E7:4 Am:4 A7:8 Dm:8 G7:8 C:8 E7:8 Am:8 E7:8 Am:8 Am:8 E7:4 Am:4 Dm:4 Am:4 E7:4 Am:12 G7:4 C:4 Dm:4 Am:4 E7:4 Am:4 '
    },
    band: { stil: 'pub' },
    melodie: [
      'E4:3 A4:1 C5:3 A4:1 G#4:3 A4:0.5 H4:0.5 A4:4 F4:3 G4:0.5 A4:0.5 E4:4 D4:0.5 C4:0.5',
      'C4:0.5 H3:0.5 H3:1.5 E4:0.5 A3:4 E4:3 A4:0.5 C5:0.5 E5:3 C5:1 H4:3 C5:0.5 D5:0.5 C5:4',
      'F5:0.5 G5:0.5 A5:0.5 F5:0.5 E5:0.5 F5:0.5 G5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 D5:0.5 C5:0.5 D5:0.5',
      'E5:0.5 C5:0.5 D5:0.5 C5:0.5 C5:0.5 H4:0.5 H4:1.5 E5:0.5 A4:4 E5:2 E5:2 F5:3 E5:2 D5:2',
      'C#5:0.5 D5:0.5 E5:0.5 D5:0.5 C#5:0.5 E5:0.5 D5:2 D5:2 D5:2 E5:3 D5:2 C5:2 H4:0.5 C5:0.5',
      'D5:0.5 C5:0.5 H4:0.5 D5:0.5 C5:2 H4:2 H4:2 D5:1 C5:2 H4:2 A4:2 G#4:0.5 A4:0.5 H4:0.5',
      'A4:0.5 G#4:0.5 H4:0.5 A4:2 E5:3.5 E5:0.5 F#5:2 G#5:2 A5:3 G#5:0.5 A5:0.5 H5:0.5 A5:0.5 G#5:0.5',
      'H5:0.5 A5:2 E4:3 A4:1 C5:3 A4:1 G#4:3 A4:0.5 H4:0.5 A4:4 F4:3 G4:0.5 A4:0.5 E4:4',
      'D4:0.5 C4:0.5 C4:0.5 H3:0.5 H3:1.5 E4:0.5 A3:4 E4:3 A4:0.5 C5:0.5 E5:3 C5:1 H4:3 C5:0.5',
      'D5:0.5 C5:4 F5:0.5 G5:0.5 A5:0.5 F5:0.5 E5:0.5 F5:0.5 G5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 D5:0.5',
      'C5:0.5 D5:0.5 E5:0.5 C5:0.5 D5:0.5 C5:0.5 C5:0.5 H4:0.5 H4:1.5 E5:0.5 A4:4'
    ].join(' ')
  },
  {
    id: 'trepak',
    name: 'Trepak, russischer Tanz',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 160,
    einzaehlen: 4,
    zuordnung: {
      5: { E4: 0, 'F#4': 0, G4: 1, A4: 1, H4: 2, C5: 2, 'C#5': 2, D5: 3, E5: 3, 'F#5': 3, G5: 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'G:4 Am:2 C:2 G:4 D7:2 G:2 D7:2 G:2 D7:4 G:4 D7:4 G:4 Am:2 C:2 G:4 D7:2 G:2 D7:2 G:2 D7:4 G:2 D7:2 G:4 D:2 D7:2 Em:4 A7:4 F#m:2 Hm:2 Em:2 F#m:2 Em:2 Hm:2 A7:4 D:2 A7:2 D:2 D7:2 Em:4 A7:4 F#m:2 Hm:2 Em:2 F#m:2 Em:2 Hm:2 A7:4 D:4 Cm:2 D#7:2 Gm:2 D7:2 Cm:2 D#7:2 Gm:2 D7:2 Cm:2 D7:2 Cm:2 D7:2 D7:8 G:4 Am:2 C:2 G:4 D7:2 G:2 D7:2 G:2 D7:4 G:4 D7:4 G:4 Am:2 C:2 G:4 D7:2 G:2 D7:2 G:2 D7:4 G:2 D7:2 G:4 '
    },
    band: { stil: 'pub' },
    melodie: [
      'G5:1 G5:0.5 F#5:0.5 G5:1 G5:1 E5:1 D5:1 C5:2 D5:1 D5:0.5 C#5:0.5 D5:1 D5:1 H4:1',
      'A4:1 G4:1 H4:0.5 D5:0.5 A4:1 A4:0.5 D5:0.5 G4:1 G4:0.5 D5:0.5 F#4:1 F#4:0.5 D5:0.5 A4:1',
      'A4:0.5 D5:0.5 H4:1 H4:0.5 D5:0.5 G4:1 G4:0.5 D5:0.5 A4:1 G4:1 A4:0.5 D5:0.5 E5:0.5 F#5:0.5',
      'G5:1 G5:0.5 F#5:0.5 G5:1 G5:1 E5:1 D5:1 C5:2 D5:1 D5:0.5 C#5:0.5 D5:1 D5:1 H4:1',
      'A4:1 G4:1 H4:0.5 D5:0.5 A4:1 A4:0.5 D5:0.5 G4:1 G4:0.5 D5:0.5 F#4:1 F#4:0.5 D5:0.5 A4:1',
      'A4:0.5 D5:0.5 H4:1 H4:0.5 D5:0.5 A4:1 A4:0.5 D5:0.5 G4:1 E4:1 G4:0.5 D5:0.5 E5:0.5 F#5:0.5',
      'A4:1 A5:1 A4:1 A5:1 H4:1 H5:1 H4:1 H5:1 C#5:1 C#5:1 C#5:1 C#5:1 C#5:1 C#5:1',
      'D5:1 D5:1 D5:1 D5:1 C#5:1 C#5:1 H4:1 H5:1 H4:1 H5:1 G4:1 G5:1 G4:1 G5:1',
      'A4:1 A5:1 G4:1 G5:1 A4:1 A5:1 A4:1 A5:1 H4:1 H5:1 H4:1 H5:1 C#5:1 C#5:1',
      'C#5:1 C#5:1 C#5:1 C#5:1 D5:1 D5:1 D5:1 D5:1 C#5:1 C#5:1 H4:1 H5:1 H4:1 H5:1',
      'C#5:1 G5:1 H4:1 G5:1 A4:1 G5:1 F#4:1 A5:1 C5:1 G4:1 G4:1 C#5:1 C#5:1 D5:1',
      'D5:1 A5:1 C5:1 G4:1 G4:1 C#5:1 C#5:1 D5:1 D5:1 A5:1 C5:1 G4:0.5 F#4:0.5 G4:1',
      'A5:1 C5:1 G4:0.5 F#4:0.5 G4:1 A4:1 C5:1 A4:1 C5:1 A5:1 C5:1 A4:1 D5:1 D5:1',
      'G5:1 G5:0.5 F#5:0.5 G5:1 G5:1 E5:1 D5:1 C5:1 E5:1 D5:1 D5:0.5 C#5:0.5 D5:1 D5:1',
      'H4:1 A4:1 G4:1 H4:0.5 D5:0.5 C5:1 A4:0.5 D5:0.5 H4:1 G4:0.5 D5:0.5 A4:1 F#4:0.5 D5:0.5',
      'C5:1 A4:0.5 D5:0.5 D5:1 H4:0.5 D5:0.5 H4:1 G4:0.5 D5:0.5 A4:1 G4:1 A4:0.5 D5:0.5 E5:0.5',
      'F#5:0.5 G5:1 G5:0.5 F#5:0.5 G5:1 G5:1 E5:1 D5:1 C5:1 E5:1 D5:1 D5:0.5 C#5:0.5 D5:1',
      'D5:1 H4:1 A4:1 G4:1 H4:0.5 D5:0.5 C5:1 A4:0.5 D5:0.5 H4:1 G4:0.5 D5:0.5 A4:1 F#4:0.5',
      'D5:0.5 C5:1 A4:0.5 D5:0.5 D5:1 H4:0.5 D5:0.5 C5:1 A4:0.5 D5:0.5 H4:1 A4:1 G4:2'
    ].join(' ')
  },
  {
    id: 'gladiatoren',
    name: 'Einzug der Gladiatoren',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 4,
    zuordnung: {
      5: { H3: 0, C4: 0, 'C#4': 0, D4: 0, 'D#4': 0, E4: 1, F4: 1, 'F#4': 1, G4: 2, 'G#4': 3, A4: 3, B4: 3, H4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'G7:4 C:16 G7:12 G:4 C:16 G7:12 G:4 C:16 C:4'
    },
    band: { stil: 'blas' },
    melodie: [
      'D#4:0.5 E4:0.5 F4:0.5 F#4:0.5 G4:0.5 G#4:0.5 A4:0.5 B4:0.5 C5:1 H4:1 B4:0.5 H4:0.5 B4:0.5 A4:0.5',
      'G#4:1 G4:1 F#4:1 G4:1 A4:1 G#4:1 G4:0.5 G#4:0.5 G4:0.5 F#4:0.5 F4:1 E4:1 D#4:1 E4:1',
      'G4:1 F4:0.5 F4:0.5 C#4:1 D4:1 G4:1 F4:0.5 F4:0.5 C#4:1 D4:1 H3:0.5 C4:0.5 C#4:0.5 D4:0.5',
      'D#4:0.5 E4:0.5 F4:0.5 F#4:0.5 G4:0.5 G#4:0.5 A4:0.5 H4:0.5 A4:1 G4:1 C5:1 H4:1 B4:0.5 H4:0.5',
      'B4:0.5 A4:0.5 G#4:1 G4:1 F#4:1 G4:1 A4:1 G#4:1 G4:0.5 G#4:0.5 G4:0.5 F#4:0.5 F4:1 E4:1',
      'D#4:1 E4:1 G4:1 F4:0.5 F4:0.5 C#4:1 D4:1 G4:1 F4:0.5 F4:0.5 C#4:1 D4:1 H3:0.5 C4:0.5',
      'C#4:0.5 D4:0.5 D#4:0.5 E4:0.5 F4:0.5 F#4:0.5 G4:0.5 G#4:0.5 A4:0.5 H4:0.5 A4:1 G4:1 C5:1 H4:1',
      'B4:0.5 H4:0.5 B4:0.5 A4:0.5 G#4:1 G4:1 F#4:1 G4:1 A4:1 G#4:1 G4:0.5 G#4:0.5 G4:0.5 F#4:0.5',
      'F4:1 E4:1 D#4:1 E4:1 C4:4'
    ].join(' ')
  },
  {
    id: 'blumen',
    name: 'Blumenwalzer',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 168,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 0, 'F#4': 0, G4: 1, 'G#4': 1, A4: 1, H4: 2, C5: 3, 'C#5': 3, D5: 3, E5: 3, F5: 3, 'F#5': 4, G5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:3 D7:3 G:6 G:3 D7:3 G:6 G:3 Cm:3 G:6 G:3 D7:3 Am:3 D7:3 C:3 Hm:3 D7:3 G:3 G:3 D7:3 Am:3 D7:3 Cm:3 G#:3 F:3 D7:3 G:3 D7:3 Am:3 D7:3 C:3 Hm:3 D7:3 G:3 G:3 D7:3 Am:3 D7:3 E7:3 A7:3 D7:6 G:3 '
    },
    band: { stil: 'fein' },
    melodie: [
      'D4:1 G4:1 H4:1 C5:2.75 H4:0.25 H4:6 D4:1 G4:1 H4:1 C5:2.75 H4:0.25 H4:6 D4:1 G4:1',
      'H4:1 C5:1 H4:1.75 A4:0.25 D5:2 G4:2 D4:0.5 E4:0.5 F#4:0.5 G4:0.5 H4:2 F#4:1 A4:2 E4:1',
      'G4:2 C4:1 F#5:1 F5:1 F#5:1 C5:2 G4:1 H4:2 F#4:1 A4:2 D4:1 G5:1 F#5:1 G5:1',
      'H4:2 F#4:1 A4:2 E4:1 G4:2 C4:1 F#5:1 F5:1 F#5:1 C5:2 G4:1 C5:2 G#4:1 C5:2',
      'A4:1 D5:1 E4:0.5 F#4:0.5 G4:0.5 A4:0.5 H4:2 F#4:1 A4:2 E4:1 G4:2 C4:1 F#5:1 F5:1',
      'F#5:1 C5:2 G4:1 H4:2 F#4:1 A4:2 D4:1 G5:1 F#5:1 G5:1 H4:2 F#4:1 A4:2 E4:1',
      'G4:2 C4:1 F#5:1 F5:1 F#5:1 E5:2 D5:1 E5:2 D5:1 F#5:1 A4:0.5 H4:0.5 C5:0.5 C#5:0.5',
      'D5:3 G5:3'
    ].join(' ')
  },
  {
    id: 'torero',
    name: 'Auf in den Kampf, Torero',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 100,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 0, C5: 1, D5: 1, 'D#5': 1, E5: 2, F5: 3, 'F#5': 3, G5: 3, 'G#5': 3, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:8 G7:2 C:2 D7:2 G:2 G7:4 C:4 Em:2 H7:2 Em:4 F:2 Dm:2 C:4 C:2 G7:2 C:4 C:8 G7:2 C:2 D7:2 G:2 G7:4 C:4 Em:2 H7:2 Em:4 F:2 Dm:2 C:4 C:2 G7:2 C:4 '
    },
    band: { stil: 'blas' },
    melodie: [
      'G5:1 A5:0.75 G5:0.25 E5:1 E5:1 E5:0.75 D5:0.25 E5:0.75 F5:0.25 E5:2 F5:1 D5:0.75 G5:0.25 E5:2',
      'C5:1 A4:0.75 D5:0.25 G4:2 D5:2.5 A5:0.5 G5:0.5 F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 E5:2 H4:1',
      'E5:1 E5:1 D#5:0.75 F#5:0.25 H5:4.5 A5:0.5 G#5:0.5 A5:0.5 D5:0.5 E5:0.5 F5:1.5 E5:0.5 C5:0.5 A5:0.5',
      'G5:2.5 C5:0.5 G4:0.5 F5:0.5 E5:1 D5:1 C5:4 G5:1 A5:0.75 G5:0.25 E5:1 E5:1 E5:0.75 D5:0.25',
      'E5:0.75 F5:0.25 E5:2 F5:1 D5:0.75 G5:0.25 E5:2 C5:1 A4:0.75 D5:0.25 G4:2 D5:2.5 A5:0.5 G5:0.5',
      'F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 E5:2 H4:1 E5:1 E5:1 D#5:0.75 F#5:0.25 H5:4.5 A5:0.5 G#5:0.5',
      'A5:0.5 D5:0.5 E5:0.5 F5:1.5 E5:0.5 C5:0.5 A5:0.5 G5:2.5 C5:0.5 G4:0.5 F5:0.5 E5:1 D5:1 C5:4'
    ].join(' ')
  },
  {
    id: 'pizzicato',
    name: 'Pizzicato-Polka',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 0, A4: 0, B4: 1, H4: 1, C5: 2, 'C#5': 2, D5: 3, E5: 3, 'F#5': 3, G5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 2,
      auftakt: 0,
      akkorde: 'D:2 A7:2 D:2 D7:2 D7:2 G:2 D7:2 G:2 D7:2 G:2 D7:2 G:2 A7:2 D:2 A7:2 D:2 A7:2 D:2 A7:2 D:8 D7:2 D7:2 G:2 D7:2 G:2 D7:2 G:2 D7:2 G:2'
    },
    band: { stil: 'fein' },
    melodie: [
      'D5:1.5 D4:0.5 E4:0.5 E4:1.5 D5:1.5 E4:0.5 F#4:0.5 F#4:1 G5:0.5 F#5:0.5 C5:0.5 F#5:0.25 C5:0.25 F#5:0.25',
      'C5:0.25 H4:0.5 G4:0.5 H4:0.25 G4:0.25 H4:0.25 G4:0.25 C5:0.5 F#4:0.5 C5:0.5 F#4:0.5 H4:0.5 D5:0.5 D5:0.5',
      'G5:0.5 F#5:0.5 C5:0.5 F#5:0.25 C5:0.25 F#5:0.25 C5:0.25 H4:0.5 G4:0.5 H4:0.25 G4:0.25 H4:0.25 G4:0.25 E5:0.5',
      'F#4:0.5 E5:0.5 F#4:0.5 G4:0.5 H4:0.5 G4:0.5 A4:0.5 F#5:0.5 E5:0.5 D5:0.5 C#5:0.5 H4:0.5 A4:0.5 A4:0.5',
      'A4:0.5 B4:0.5 H4:0.5 C#5:1 H4:0.5 B4:0.5 A4:1 F#5:0.5 E5:0.5 D5:0.5 C#5:0.5 H4:0.5 A4:0.5 A4:0.5',
      'A4:0.5 B4:0.5 H4:0.5 C5:0.5 C#5:0.5 D5:1.5 D5:0.5 D4:1.5 D5:0.5 D4:1.5 D5:0.5 D4:1 E4:1 F#4:1.5',
      'G5:0.5 F#5:0.5 C5:0.5 F#5:0.25 C5:0.25 F#5:0.25 C5:0.25 H4:0.5 G4:0.5 H4:0.25 G4:0.25 H4:0.25 G4:0.25 C5:0.5',
      'F#4:0.5 C5:0.5 F#4:0.5 H4:0.5 D5:0.5 D5:0.5 G5:0.5 F#5:0.5 C5:0.5 F#5:0.25 C5:0.25 F#5:0.25 C5:0.25 H4:0.5',
      'G4:0.5 H4:0.25 G4:0.25 H4:0.25 G4:0.25 E5:0.5 F#4:0.5 E5:0.5 F#4:0.5 G4:2'
    ].join(' ')
  },
  {
    id: 'fruehling',
    name: 'Der Frühling von Vivaldi',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, H4: 0, C5: 0, D5: 1, E5: 1, F5: 2, G5: 3, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:8 C:2 G:2 C:8 C:2 G:2 C:2 F:1 C:3 F:1 C:1 F:1 C:2 G:1 C:2 F:1 C:3 F:1 C:3 F:1 C:1 C:1 G:1 C:2 C:8 C:2 G:2 C:8 C:2 G:2 C:2 F:1 C:3 F:1 C:1 F:1 C:2 G:1 C:2 F:1 C:3 F:1 C:3 F:1 C:1 C:1 G:1 C:2 '
    },
    band: { stil: 'fein' },
    melodie: [
      'E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25 E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5',
      'G5:0.25 F5:0.25 E5:0.5 F5:0.25 G5:0.25 F5:0.5 E5:0.5 D5:0.5 H4:0.5 G4:0.5 C5:0.5 E5:0.5 E5:0.5 E5:0.5',
      'D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25 E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25 E5:0.5',
      'F5:0.25 G5:0.25 F5:0.5 E5:0.5 D5:0.5 H4:0.5 G4:0.5 C5:0.5 G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5',
      'G5:1 C5:0.5 G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5 G5:1 C5:0.5 A5:0.5 G5:1 F5:0.5 E5:0.5',
      'D5:0.25 C5:0.25 D5:1 C5:1.5 C5:0.5 G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5 G5:1 C5:0.5 G5:0.5',
      'F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5 G5:1 C5:0.5 A5:0.5 G5:1 F5:0.5 E5:0.5 D5:0.25 C5:0.25 D5:1',
      'C5:2 E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25 E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25',
      'G5:1.5 G5:0.25 F5:0.25 E5:0.5 F5:0.25 G5:0.25 F5:0.5 E5:0.5 D5:0.5 H4:0.5 G4:0.5 C5:0.5 E5:0.5 E5:0.5',
      'E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25 E5:0.5 E5:0.5 E5:0.5 D5:0.25 C5:0.25 G5:1.5 G5:0.25 F5:0.25',
      'E5:0.5 F5:0.25 G5:0.25 F5:0.5 E5:0.5 D5:0.5 H4:0.5 G4:0.5 C5:0.5 G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5',
      'A5:0.5 G5:1 C5:0.5 G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5 G5:1 C5:0.5 A5:0.5 G5:1 F5:0.5',
      'E5:0.5 D5:0.25 C5:0.25 D5:1 C5:1.5 C5:0.5 G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5 G5:1 C5:0.5',
      'G5:0.5 F5:0.25 E5:0.25 F5:0.5 G5:0.5 A5:0.5 G5:1 C5:0.5 A5:0.5 G5:1 F5:0.5 E5:0.5 D5:0.25 C5:0.25',
      'D5:1 C5:2'
    ].join(' ')
  },
  {
    id: 'badinerie',
    name: 'Badinerie',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 104,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, 'D#4': 0, F4: 0, 'F#4': 0, G4: 0, 'G#4': 1, A4: 1, B4: 2, H4: 2, C5: 2, 'C#5': 2, D5: 3, 'D#5': 3, E5: 3, F5: 4, G5: 4, A5: 4, B5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'Gm:5 Cm:1 D7:1 Gm:1 Gm:5 C7:2 F:1 B:1 Gm:2 A:1 Dm:1 Gm:1 A7:1 Dm:1 Dm:1 Gm:1 Dm:1 Gm:1 Gm:1 Dm:1 A7:1 Dm:1 Gm:5 Cm:1 D7:1 Gm:1 Gm:5 C7:2 F:1 B:1 Gm:2 A:1 Dm:1 Gm:1 A7:1 Dm:1 Dm:1 Gm:1 Dm:1 Gm:1 Gm:1 Dm:1 A7:1 Dm:1 Dm:4 G7:1 Cm:1 G7:1 Cm:2 F7:3 B:1 C7:1 F7:1 B:1 B7:1 D#:1 B:1 Cm:3 Dm:1 B:4 F:1 D7:3 Gm:2 Cm:4 G#:2 D7:2 Gm:1 D7:1 Gm:3 D7:1 Gm:1 Dm:4 G7:1 Cm:1 G7:1 Cm:2 F7:3 B:1 C7:1 F7:1 B:1 B7:1 D#:1 B:1 Cm:3 Dm:1 B:4 F:1 D7:3 Gm:2 Cm:4 G#:2 D7:2 Gm:1 D7:1 Gm:3 D7:1 Gm:1 '
    },
    band: { stil: 'fein' },
    melodie: [
      'G5:0.5 B5:0.25 G5:0.25 D5:0.5 G5:0.25 D5:0.25 B4:0.5 D5:0.25 B4:0.25 G4:1 D4:0.25 G4:0.25 B4:0.25 G4:0.25',
      'A4:0.25 G4:0.25 A4:0.25 G4:0.25 F#4:0.25 A4:0.25 C5:0.25 A4:0.25 B4:0.5 G4:0.5 G5:0.5 B5:0.25 G5:0.25 D5:0.5',
      'G5:0.25 D5:0.25 B4:0.5 D5:0.25 B4:0.25 G4:1 B4:0.5 B4:0.5 B4:0.5 B4:0.5 G5:0.5 B4:0.5 C5:0.5 A4:0.5',
      'D5:0.5 D5:0.5 D5:0.5 D5:0.5 B5:0.5 D5:0.5 D#5:0.5 C#5:0.5 A4:0.25 D5:0.25 F5:0.25 D5:0.25 E5:0.25 D5:0.25',
      'E5:0.25 D5:0.25 C#5:0.25 E5:0.25 G5:0.25 E5:0.25 F5:0.25 E5:0.25 F5:0.25 E5:0.25 D5:0.25 F5:0.25 D5:0.25 C#5:0.25',
      'D5:0.25 G5:0.25 D5:0.25 C#5:0.25 D5:0.25 A5:0.25 D5:0.25 C#5:0.25 D5:0.25 B5:0.25 D5:0.25 C#5:0.25 D5:0.25 B5:0.25',
      'A5:0.25 G5:0.25 A5:0.25 F5:0.25 E5:0.25 D5:0.25 F5:0.5 F5:0.5 D5:1 G5:0.5 B5:0.25 G5:0.25 D5:0.5 G5:0.25',
      'D5:0.25 B4:0.5 D5:0.25 B4:0.25 G4:1 D4:0.25 G4:0.25 B4:0.25 G4:0.25 A4:0.25 G4:0.25 A4:0.25 G4:0.25 F#4:0.25',
      'A4:0.25 C5:0.25 A4:0.25 B4:0.5 G4:0.5 G5:0.5 B5:0.25 G5:0.25 D5:0.5 G5:0.25 D5:0.25 B4:0.5 D5:0.25 B4:0.25',
      'G4:1 B4:0.5 B4:0.5 B4:0.5 B4:0.5 G5:0.5 B4:0.5 C5:0.5 A4:0.5 D5:0.5 D5:0.5 D5:0.5 D5:0.5 B5:0.5',
      'D5:0.5 D#5:0.5 C#5:0.5 A4:0.25 D5:0.25 F5:0.25 D5:0.25 E5:0.25 D5:0.25 E5:0.25 D5:0.25 C#5:0.25 E5:0.25 G5:0.25',
      'E5:0.25 F5:0.25 E5:0.25 F5:0.25 E5:0.25 D5:0.25 F5:0.25 D5:0.25 C#5:0.25 D5:0.25 G5:0.25 D5:0.25 C#5:0.25 D5:0.25',
      'A5:0.25 D5:0.25 C#5:0.25 D5:0.25 B5:0.25 D5:0.25 C#5:0.25 D5:0.25 B5:0.25 A5:0.25 G5:0.25 A5:0.25 F5:0.25 E5:0.25',
      'D5:0.25 F5:0.5 F5:0.5 D5:1 D5:0.5 F5:0.25 D5:0.25 A4:0.5 D5:0.25 A4:0.25 F4:0.5 A4:0.25 F4:0.25 D4:1',
      'G#4:0.5 G4:0.5 C5:0.5 H4:0.25 D5:0.25 F5:0.5 D#5:0.25 D5:0.25 D#5:0.5 C5:0.5 D#5:0.5 G5:0.25 D#5:0.25 C5:0.5',
      'D#5:0.25 C5:0.25 A4:0.5 C5:0.25 A4:0.25 F4:1.25 B4:0.25 D5:0.25 B4:0.25 C5:0.25 B4:0.25 C5:0.25 B4:0.25 A4:0.25',
      'C5:0.25 D#5:0.25 C5:0.25 D5:0.25 C5:0.25 D5:0.25 C5:0.25 B4:0.25 D5:0.25 B4:0.25 A4:0.25 B4:0.25 D#5:0.25 B4:0.25',
      'A4:0.25 B4:0.25 F5:0.25 B4:0.25 A4:0.25 B4:0.25 G5:0.25 B4:0.25 A4:0.25 B4:0.25 G5:0.25 F5:0.25 D#5:0.25 F5:0.25',
      'D5:0.25 C5:0.25 B4:0.25 D5:0.5 D5:0.5 B4:1 D5:0.5 D5:0.5 D5:0.5 D5:0.5 B5:0.5 D5:0.5 D#5:0.5 C5:0.5',
      'C5:0.5 C5:0.5 C5:0.5 C5:0.5 A5:0.5 C5:0.5 D5:0.5 B4:0.5 G5:0.5 B5:0.25 G5:0.25 D#5:1.5 F5:0.25 D5:0.25',
      'C5:1.5 D5:0.25 B4:0.25 G#4:0.25 C5:0.25 D#5:0.25 C5:0.25 G#4:0.25 G4:0.25 G#4:0.25 G4:0.25 F#4:0.5 D4:0.5 D#4:0.5',
      'D4:0.5 G4:0.5 F#4:0.25 A4:0.25 C5:0.5 B4:0.25 A4:0.25 B4:0.5 A4:0.25 C5:0.25 D5:0.5 B4:0.25 D5:0.25 G5:0.5',
      'D5:0.5 C5:0.25 B4:0.25 A4:0.25 B4:0.25 G4:1 D5:0.5 F5:0.25 D5:0.25 A4:0.5 D5:0.25 A4:0.25 F4:0.5 A4:0.25',
      'F4:0.25 D4:1 G#4:0.5 G4:0.5 C5:0.5 H4:0.25 D5:0.25 F5:0.5 D#5:0.25 D5:0.25 D#5:0.5 C5:0.5 D#5:0.5 G5:0.25',
      'D#5:0.25 C5:0.5 D#5:0.25 C5:0.25 A4:0.5 C5:0.25 A4:0.25 F4:1.25 B4:0.25 D5:0.25 B4:0.25 C5:0.25 B4:0.25 C5:0.25',
      'B4:0.25 A4:0.25 C5:0.25 D#5:0.25 C5:0.25 D5:0.25 C5:0.25 D5:0.25 C5:0.25 B4:0.25 D5:0.25 B4:0.25 A4:0.25 B4:0.25',
      'D#5:0.25 B4:0.25 A4:0.25 B4:0.25 F5:0.25 B4:0.25 A4:0.25 B4:0.25 G5:0.25 B4:0.25 A4:0.25 B4:0.25 G5:0.25 F5:0.25',
      'D#5:0.25 F5:0.25 D5:0.25 C5:0.25 B4:0.25 D5:0.5 D5:0.5 B4:1 D5:0.5 D5:0.5 D5:0.5 D5:0.5 B5:0.5 D5:0.5',
      'D#5:0.5 C5:0.5 C5:0.5 C5:0.5 C5:0.5 C5:0.5 A5:0.5 C5:0.5 D5:0.5 B4:0.5 G5:0.5 B5:0.25 G5:0.25 D#5:1.5',
      'F5:0.25 D5:0.25 C5:1.5 D5:0.25 B4:0.25 G#4:0.25 C5:0.25 D#5:0.25 C5:0.25 G#4:0.25 G4:0.25 G#4:0.25 G4:0.25 F#4:0.5',
      'D4:0.5 D#4:0.5 D4:0.5 G4:0.5 F#4:0.25 A4:0.25 C5:0.5 B4:0.25 A4:0.25 B4:0.5 A4:0.25 C5:0.25 D5:0.5 B4:0.25',
      'D5:0.25 G5:0.5 D5:0.5 C5:0.25 B4:0.25 A4:0.25 B4:0.25 G4:1'
    ].join(' ')
  },
  {
    id: 'csardas',
    name: 'Csárdás von Monti',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 160,
    einzaehlen: 5,
    zuordnung: {
      5: { E3: 0, F3: 0, 'G#3': 0, A3: 0, H3: 0, C4: 0, D4: 0, E4: 0, F4: 0, 'G#4': 0, A4: 0, B4: 0, H4: 1, C5: 1, D5: 2, E5: 3, F5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 3,
      akkorde: 'Am:3 Am:8 Dm:8 E7:8 Am:16 Dm:8 E7:8 Am:8 Am:24 Dm:8 G7:8 Am:8 E7:12 Am:4 Am:24 Dm:8 G7:8 Am:8 E7:12 Am:4 '
    },
    band: { stil: 'pub' },
    melodie: [
      'E3:1 F3:1 E3:1 E4:5 C4:1 C4:1 D4:1 D4:1 H3:1 F4:5 F3:1 F3:1 E3:1 G#3:1',
      'H3:1 D4:1 D4:1 C4:1 G#3:1 H3:1 A3:1 H3:0.5 G#3:0.5 A3:0.5 H3:0.5 C4:1 E3:1 F3:1',
      'E3:1 E4:5 C4:1 C4:1 D4:1 D4:1 H3:1 F4:5 F3:1 F3:1 E3:1 A3:1 G#3:1 D4:3',
      'H3:1 H3:1 A3:1 H3:1.5 G#3:0.5 A3:4 A4:1 A5:2 F5:2 E5:2 C5:1 H4:1 A4:2 G#4:1',
      'A4:4 A4:0.5 H4:0.5 C5:0.5 H4:0.5 A4:0.5 H4:0.5 C5:0.5 A4:0.5 A4:0.5 H4:0.5 C5:0.5 H4:0.5 A4:0.5',
      'H4:0.5 C5:0.5 A4:0.5 C5:1 H4:2 B4:1 H4:4 D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5',
      'E5:0.5 D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 D5:0.5 C5:0.5 D5:0.5 E5:0.5 D5:0.5 C5:0.5',
      'D5:0.5 E5:0.5 D5:0.5 C5:0.5 D5:0.5 E5:0.5 D5:0.5 C5:0.5 E5:0.5 D5:0.5 C5:0.5 E4:0.5 F4:0.5 G#4:0.5',
      'A4:0.5 H4:0.5 C5:0.5 D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G#4:0.5 H4:0.5 H4:1',
      'A4:2 G#4:1 A4:4 A4:1 A5:2 F5:2 E5:2 C5:1 H4:1 A4:2 G#4:1 A4:4 A4:0.5 H4:0.5',
      'C5:0.5 H4:0.5 A4:0.5 H4:0.5 C5:0.5 A4:0.5 A4:0.5 H4:0.5 C5:0.5 H4:0.5 A4:0.5 H4:0.5 C5:0.5 A4:0.5',
      'C5:1 H4:2 B4:1 H4:4 D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 E5:0.5',
      'F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 D5:0.5 C5:0.5 D5:0.5 E5:0.5 D5:0.5 C5:0.5 D5:0.5 E5:0.5 D5:0.5',
      'C5:0.5 D5:0.5 E5:0.5 D5:0.5 C5:0.5 E5:0.5 D5:0.5 C5:0.5 E4:0.5 F4:0.5 G#4:0.5 A4:0.5 H4:0.5 C5:0.5',
      'D5:0.5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G#4:0.5 H4:0.5 H4:1 A4:2 G#4:1 A4:4'
    ].join(' ')
  },
  {
    id: 'choclo',
    name: 'El Choclo, Tango',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 112,
    einzaehlen: 6,
    zuordnung: {
      5: { 'C#4': 0, D4: 0, 'D#4': 1, E4: 1, F4: 1, 'F#4': 1, G4: 1, A4: 1, B4: 2, H4: 2, C5: 2, 'C#5': 2, D5: 3, 'D#5': 4, F5: 4, 'F#5': 4, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 2,
      akkorde: 'Gm:2 Gm:12 D7:16 Gm:8 G7:8 Cm:8 Gm:4 D7:4 Gm:2 F7:2 F7:4 B:4 F7:4 B:4 D7:4 Gm:4 Gm:2 D#7:2 D7:4 Gm:12 D7:16 Gm:8 G7:8 Cm:8 Gm:4 D7:4 Gm:4'
    },
    band: { stil: 'pub' },
    melodie: [
      'D4:1 D4:0.5 D#4:0.5 D#4:0.5 D4:0.5 D4:0.5 G4:0.5 G4:0.5 B4:0.5 B4:0.5 D#5:0.5 D#5:1 D5:1.5 D5:0.5',
      'D5:0.5 G5:0.5 G5:0.5 D5:0.5 D5:0.5 B4:0.5 B4:0.5 C5:0.5 C5:0.5 B4:0.5 B4:1 A4:1.5 D4:0.5 D4:0.5',
      'D#4:0.5 D#4:0.5 D4:0.5 D4:0.5 F#4:0.5 F#4:0.5 A4:0.5 A4:0.5 D#5:0.5 D#5:1 D5:1.5 D5:0.5 C#5:0.5 D5:0.5',
      'A5:0.5 F#5:0.5 F#5:0.5 D5:0.5 D5:0.5 C5:0.5 C5:0.5 B4:0.5 A4:1 G4:1.5 D4:0.5 D4:0.5 D#4:0.5 D#4:0.5',
      'D4:0.5 D4:0.5 G4:0.5 G4:0.5 B4:0.5 B4:0.5 D#5:0.5 D#5:1 D5:1.5 D5:0.5 C#5:0.5 D5:0.5 G5:0.5 D5:0.5',
      'D5:0.5 H4:0.5 H4:0.5 D5:0.5 D5:0.5 F5:0.5 F5:1 D#5:1.5 D#5:0.5 D#5:0.5 D5:0.5 D5:0.5 C5:0.5 C5:0.5',
      'B4:0.5 B4:0.5 A4:0.5 A4:0.5 B4:0.5 A4:1 G4:1.5 B4:0.5 A4:0.5 G4:0.5 G4:0.5 F#4:1 A4:0.5 C5:0.5',
      'C5:0.5 B4:0.5 A4:0.5 G4:2.5 F4:0.5 E4:0.5 F4:0.5 D#5:0.5 D#5:1 D#5:0.5 F5:0.5 D#5:0.5 D5:0.5 C#5:0.5',
      'D#5:0.5 D5:1 A4:0.5 C5:0.5 B4:0.5 A4:0.5 G4:0.5 B4:0.5 A4:1 D#4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5',
      'G4:0.5 F4:2 D4:0.5 C#4:0.5 D4:0.5 C5:0.5 C5:1 C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 C5:0.5 B4:1',
      'B4:0.5 C5:1 B4:1 A4:0.5 G4:0.5 F#4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 C#5:0.5 D5:2 D4:1 D4:0.5',
      'D#4:0.5 D#4:0.5 D4:0.5 D4:0.5 G4:0.5 G4:0.5 B4:0.5 B4:0.5 D#5:0.5 D#5:1 D5:1.5 D5:0.5 D5:0.5 G5:0.5',
      'G5:0.5 D5:0.5 D5:0.5 B4:0.5 B4:0.5 C5:0.5 C5:0.5 B4:0.5 B4:1 A4:1.5 D4:0.5 D4:0.5 D#4:0.5 D#4:0.5',
      'D4:0.5 D4:0.5 F#4:0.5 F#4:0.5 A4:0.5 A4:0.5 D#5:0.5 D#5:1 D5:1.5 D5:0.5 C#5:0.5 D5:0.5 A5:0.5 F#5:0.5',
      'F#5:0.5 D5:0.5 D5:0.5 C5:0.5 C5:0.5 B4:0.5 A4:1 G4:1.5 D4:0.5 D4:0.5 D#4:0.5 D#4:0.5 D4:0.5 D4:0.5',
      'G4:0.5 G4:0.5 B4:0.5 B4:0.5 D#5:0.5 D#5:1 D5:1.5 D5:0.5 C#5:0.5 D5:0.5 G5:0.5 D5:0.5 D5:0.5 H4:0.5',
      'H4:0.5 D5:0.5 D5:0.5 F5:0.5 F5:1 D#5:1.5 D#5:0.5 D#5:0.5 D5:0.5 D5:0.5 C5:0.5 C5:0.5 B4:0.5 B4:0.5',
      'A4:0.5 A4:0.5 B4:0.5 A4:1 G4:1.5 B4:0.5 A4:0.5 G4:0.5 G4:0.5 F#4:1 A4:0.5 C5:0.5 C5:0.5 B4:0.5',
      'A4:0.5 G4:4'
    ].join(' ')
  },
  {
    id: 'stars',
    name: 'Stars and Stripes Forever',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 200,
    einzaehlen: 4,
    zuordnung: {
      5: { B3: 0, C4: 0, D4: 0, 'D#4': 0, E4: 0, F4: 1, 'F#4': 1, G4: 2, 'G#4': 3, A4: 3, B4: 3, H4: 3, C5: 3, 'C#5': 3, D5: 3, 'D#5': 3, E5: 3, F5: 3, 'F#5': 3, G5: 4, A5: 4, B5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'B:2 D7:2 Gm:2 Cm:2 F:2 C7:2 F:2 F7:2 B:2 F7:2 B:2 D:2 Gm:4 D:4 B:6 Dm:2 F7:8 B:8 C7:4 F:4 D#:24 B7:24 D#:4 G#:4 B7:8 D#:16 G7:8 Cm:8 G#m:4 H:4 D#:8 D#:4 D#:2 F7:2 B7:4 D#:4'
    },
    band: { stil: 'blas' },
    melodie: [
      'D5:1.5 D5:0.5 D5:1 D5:1 D5:1.5 D5:0.5 D#5:1 D#5:1 C5:0.5 H4:0.5 C5:0.5 D5:0.5 C5:1 B4:1',
      'A4:1 G4:1 A4:1 F4:1 F5:1.5 F5:0.5 F5:1 F5:1 F5:1.5 F5:0.5 F#5:1 F#5:1 G5:0.5 F#5:0.5',
      'G5:0.5 B5:0.5 A5:1 G5:1 F#5:3 F#5:1 F5:1.5 F5:0.5 B5:1.5 G5:0.5 F5:1 E5:1 F5:1 D5:1',
      'C5:1 F4:0.5 E4:0.5 F4:0.5 E4:0.5 F4:1 C5:1 F4:0.5 E4:0.5 F4:0.5 E4:0.5 F4:1 F5:1.5 F5:0.5',
      'B5:1.5 G5:0.5 F5:1 E5:1 F5:1 C#5:1 C5:1 E4:0.5 D4:0.5 E4:0.5 D4:0.5 E4:1 F4:2 F4:2',
      'B4:2 B4:2 G#4:1 G4:1 G4:2 F#4:1 G4:1 G4:6 F#4:1 G4:1 G4:2 F#4:1 G4:1 B4:2',
      'G4:1 B4:1 G#4:4 F4:2 F4:2 F4:2 E4:1 F4:1 F4:2 E4:1 F4:1 G#4:6 G4:1 F4:1',
      'G4:1 B4:3 C5:2 C5:2 F4:6 B4:2 B4:2 G#4:1 G4:1 G4:2 F#4:1 G4:1 G4:6 F#4:1',
      'G4:1 G4:2 F#4:1 G4:1 G#4:1.5 G4:0.5 F4:1 D4:1 F4:4 D#4:3 D#4:1 D#4:2 D4:1 D#4:1',
      'F#4:2 F4:1 D#4:1 D#5:5 D#4:1 F4:1 G4:1 B4:1.5 D#4:0.5 F4:1 G4:1 B4:1.5 B3:0.5 C4:1',
      'G4:1 F4:4 D#4:2'
    ].join(' ')
  },
  {
    id: 'kalinka',
    name: 'Kalinka',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 4,
    zuordnung: {
      5: { G4: 0, A4: 0, H4: 1, C5: 2, D5: 3, E5: 4, F5: 4, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'E7:6 Am:2 E7:6 Am:2 E7:6 Am:2 E7:6 Am:2 Am:2 G7:2 C:8 Dm:4 G7:4 C:8 Dm:4 E7:4 E7:6 Am:2 E7:6 Am:2 E7:6 Am:2 E7:6 Am:2 Am:4'
    },
    band: { stil: 'pub' },
    melodie: [
      'E5:1 D5:1 H4:0.5 C5:0.5 D5:1 H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 E5:0.5 E5:0.5 D5:0.75',
      'C5:0.25 H4:0.5 C5:0.5 D5:1 H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 E5:1 D5:1 H4:0.5 C5:0.5',
      'D5:1 H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 E5:0.5 E5:0.5 D5:0.75 C5:0.25 H4:0.5 C5:0.5 D5:1',
      'H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 A5:2 G5:2 E5:0.5 G5:0.5 F5:0.5 E5:0.25 D5:0.25 C5:1',
      'G4:1 E5:0.5 G5:0.5 F5:0.5 E5:0.25 D5:0.25 C5:1 G4:1 A4:1 A4:0.5 H4:0.5 D5:0.5 C5:0.5 H4:0.5',
      'A4:0.5 G4:1 G4:1 G4:1 G5:1 E5:0.5 G5:0.5 D5:0.5 E5:0.5 C5:1 G4:1 E5:0.5 G5:0.5 D5:0.5',
      'E5:0.5 C5:1 G4:1 A4:1 A4:0.5 H4:0.5 D5:0.5 C5:0.5 H4:0.5 A4:0.5 G5:1 F5:1 E5:2 E5:1',
      'D5:1 H4:0.5 C5:0.5 D5:1 H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 E5:0.5 E5:0.5 D5:0.75 C5:0.25',
      'H4:0.5 C5:0.5 D5:1 H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 E5:1 D5:1 H4:0.5 C5:0.5 D5:1',
      'H4:0.5 C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 E5:0.5 E5:0.5 D5:0.75 C5:0.25 H4:0.5 C5:0.5 D5:1 H4:0.5',
      'C5:0.5 D5:1 C5:0.5 H4:0.5 A4:1 A5:4'
    ].join(' ')
  },
  {
    id: 'pomp',
    name: 'Pomp and Circumstance',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 84,
    einzaehlen: 4,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 0, A4: 0, H4: 1, C5: 2, 'C#5': 2, D5: 3, E5: 3, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'G:2 D7:2 Em:2 G:2 C:2 G:2 A7:2 D:2 G:2 A7:2 D:2 Hm:2 Em:2 A7:2 D7:4 G:2 D7:2 Em:2 G:2 C:2 G:2 A7:2 D:2 G:2 A7:2 D:4 C:2 D7:2 G:4 C:2 D7:2 G:2 Em:2 C:2 D7:2 G:4 '
    },
    band: { stil: 'blas' },
    melodie: [
      'G5:2 F#5:0.5 G5:0.5 A5:1 E5:2 D5:2 C5:2 H4:0.5 C5:0.5 D5:1 A4:4 H4:2 C#5:0.5 D5:1',
      'E5:0.5 A5:2 D5:2 G5:2 G5:0.5 F#5:1 E5:0.5 D5:4 G5:2 F#5:0.5 G5:0.5 A5:1 E5:2 D5:2',
      'C5:2 H4:0.5 C5:0.5 D5:1 A4:4 H4:2 C#5:0.5 D5:1 E5:0.5 A5:2 D5:2 C5:2 C5:0.5 H4:1',
      'A4:0.5 H4:4 E4:2 F#4:0.5 G4:1 A4:0.5 D4:2 G4:2 E4:2 C5:0.5 H4:1 A4:0.5 G4:4'
    ].join(' ')
  },
  {
    id: 'hummelflug',
    name: 'Hummelflug',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 72,
    einzaehlen: 4,
    zuordnung: {
      5: { H3: 0, C4: 0, 'C#4': 0, D4: 0, 'D#4': 0, E4: 0, F4: 0, 'F#4': 0, G4: 0, 'G#4': 0, A4: 1, B4: 1, H4: 1, C5: 1, 'C#5': 1, D5: 2, 'D#5': 3, E5: 4, F5: 4, 'F#5': 4, G5: 4, 'G#5': 4, A5: 4, B5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 2,
      auftakt: 0,
      akkorde: 'E7:2 E7:2 E7:4 Am:8 Am:2 E7:2 Am:2 E7:2 Dm:8 Dm:2 A7:2 Dm:2 A7:2 Dm:2 B7:2 Dm:2 B7:2 Dm:8 Gm:2 D#7:2 Gm:2 D#7:2 Gm:8 Gm:4 D7:2 Gm:2 E7:4 Am:2 Am:8 Am:2 E7:2 Am:2 E7:2 Dm:8 Dm:2 A7:2 Dm:2 Dm:2'
    },
    band: { stil: 'pub' },
    melodie: [
      'E5:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 C#5:0.25 C5:0.25 H4:0.25 C5:0.25 H4:0.25 B4:0.25 A4:0.25 G#4:0.25 G4:0.25',
      'F#4:0.25 F4:0.25 E4:0.25 D#4:0.25 D4:0.25 C#4:0.25 D4:0.25 C#4:0.25 C4:0.25 H3:0.25 E4:0.25 D#4:0.25 D4:0.25 C#4:0.25',
      'D4:0.25 C#4:0.25 C4:0.25 H3:0.25 E4:0.25 D#4:0.25 D4:0.25 C#4:0.25 C4:0.25 F4:0.25 E4:0.25 D#4:0.25 E4:0.25 D#4:0.25',
      'D4:0.25 C#4:0.25 C4:0.25 C#4:0.25 D4:0.25 D#4:0.25 E4:0.25 D#4:0.25 D4:0.25 C#4:0.25 C4:0.25 F4:0.25 E4:0.25 D#4:0.25',
      'E4:0.25 D#4:0.25 D4:0.25 C#4:0.25 C4:0.25 C#4:0.25 D4:0.25 D#4:0.25 E4:0.25 D#4:0.25 D4:0.25 C#4:0.25 D4:0.25 C#4:0.25',
      'C4:0.25 H3:0.25 C4:0.25 C#4:0.25 D4:0.25 D#4:0.25 E4:0.25 F4:0.25 E4:0.25 D#4:0.25 E4:0.25 D#4:0.25 D4:0.25 C#4:0.25',
      'D4:0.25 C#4:0.25 C4:0.25 H3:0.25 C4:0.25 C#4:0.25 D4:0.25 D#4:0.25 E4:0.25 F#4:0.25 G4:0.25 G#4:0.25 A4:0.25 G#4:0.25',
      'G4:0.25 F#4:0.25 F4:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:0.25 G#4:0.25 G4:0.25 F#4:0.25 F4:0.25 F#4:0.25 G4:0.25 G#4:0.25',
      'A4:0.25 G#4:0.25 G4:0.25 F#4:0.25 F4:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:0.25 G#4:0.25 G4:0.25 F#4:0.25 F4:0.25 F#4:0.25',
      'G4:0.25 G#4:0.25 A4:0.25 G#4:0.25 G4:0.25 F#4:0.25 G4:0.25 F#4:0.25 F4:0.25 E4:0.25 F4:0.25 F#4:0.25 G4:0.25 G#4:0.25',
      'A4:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:0.25 G#4:0.25 G4:0.25 F#4:0.25 G4:0.25 F#4:0.25 F4:0.25 E4:0.25 F4:0.25 F#4:0.25',
      'G4:0.25 G#4:0.25 A4:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:1 A4:1 B4:2 A4:1 A4:1 B4:2 A4:0.25 B4:0.25',
      'A4:0.25 G#4:0.25 A4:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:0.25 B4:0.25 A4:0.25 G#4:0.25 A4:0.25 B4:0.25 A4:0.25 G#4:0.25',
      'A4:0.25 B4:0.25 H4:0.25 C5:0.25 C#5:0.25 C5:0.25 H4:0.25 B4:0.25 A4:0.25 B4:0.25 H4:0.25 C5:0.25 C#5:0.25 C5:0.25',
      'H4:0.25 B4:0.25 A4:1 D5:1 D#5:2 D5:1 D5:1 D#5:2 D5:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 D#5:0.25',
      'D5:0.25 C#5:0.25 D5:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 D#5:0.25 E5:0.25 F5:0.25',
      'F#5:0.25 F5:0.25 E5:0.25 D#5:0.25 D5:0.25 D#5:0.25 E5:0.25 F5:0.25 F#5:0.25 F5:0.25 E5:0.25 D#5:0.25 D5:0.25 C#5:0.25',
      'C5:0.25 H4:0.25 B4:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 C#5:0.25 C5:0.25 H4:0.25 B4:0.25 H4:0.25 C5:0.25 C#5:0.25',
      'D5:0.25 C#5:0.25 C5:0.25 H4:0.25 C5:0.25 H4:0.25 B4:0.25 A4:0.25 B4:0.25 H4:0.25 C5:0.25 C#5:0.25 C5:0.25 C#5:0.25',
      'D5:0.25 D#5:0.25 C4:0.25 C#4:0.25 D4:0.25 D#4:0.25 E4:0.25 F4:0.25 F#4:0.25 G4:0.25 G#4:0.25 A4:0.25 B4:0.25 H4:0.25',
      'C5:0.25 C#5:0.25 D5:0.25 D#5:0.25 E5:0.25 F5:0.25 E5:0.25 D#5:0.25 E5:0.25 F5:0.25 E5:0.25 D#5:0.25 E5:0.25 D#5:0.25',
      'D5:0.25 C#5:0.25 C5:0.25 F5:0.25 E5:0.25 D#5:0.25 E5:0.25 D#5:0.25 D5:0.25 C#5:0.25 C5:0.25 C#5:0.25 D5:0.25 D#5:0.25',
      'E5:0.25 D#5:0.25 D5:0.25 C#5:0.25 C5:0.25 F5:0.25 E5:0.25 D#5:0.25 E5:0.25 D#5:0.25 D5:0.25 C#5:0.25 C5:0.25 C#5:0.25',
      'D5:0.25 D#5:0.25 E5:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 C#5:0.25 C5:0.25 H4:0.25 C5:0.25 C#5:0.25 D5:0.25 D#5:0.25',
      'E5:0.25 F5:0.25 E5:0.25 D#5:0.25 E5:0.25 D#5:0.25 D5:0.25 C#5:0.25 D5:0.25 C#5:0.25 C5:0.25 H4:0.25 C5:0.25 C#5:0.25',
      'D5:0.25 D#5:0.25 E5:0.25 F#5:0.25 G5:0.25 G#5:0.25 A5:0.25 G#5:0.25 G5:0.25 F#5:0.25 F5:0.25 B5:0.25 A5:0.25 G#5:0.25',
      'A5:0.25 G#5:0.25 G5:0.25 F#5:0.25 F5:0.25 F#5:0.25 G5:0.25 G#5:0.25 A5:0.25 G#5:0.25 G5:0.25 F#5:0.25 F5:0.25 B5:0.25',
      'A5:0.25 G#5:0.25 A5:0.25 G#5:0.25 G5:0.25 F#5:0.25 F5:0.25 F#5:0.25 G5:0.25 G#5:0.25 A5:0.25 G#5:0.25 G5:0.25 F#5:0.25',
      'G5:0.25 F#5:0.25 F5:0.25 E5:0.25 F5:0.25 F#5:0.25 G5:0.25 G#5:0.25 A5:0.25 B5:0.25 A5:0.25 G#5:0.25 A5:0.25 G#5:0.25',
      'G5:0.25 F#5:0.25 F5:0.25 F#5:0.25 G5:0.25 G#5:0.25 A5:2'
    ].join(' ')
  },
  {
    id: 'hochzeit',
    name: 'Hochzeitsmarsch',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 4,
    zuordnung: {
      5: { G3: 0, H3: 0, D4: 1, 'F#4': 1, G4: 2, A4: 2, H4: 3, C5: 3, 'C#5': 3, D5: 4, E5: 4, 'F#5': 4, G5: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'G:17 Em:2 F#7:3 Hm:1 C:1 D7:4 G:5 Em:2 F#7:3 Hm:1 C:1 D7:7 G:1 G:17 Em:2 F#7:3 Hm:1 C:1 D7:4 G:5 Em:2 F#7:3 Hm:1 C:1 D7:7 G:1 '
    },
    band: { stil: 'blas' },
    melodie: [
      'G3:0.333 G3:0.333 G3:0.334 G3:3 G3:0.333 G3:0.333 G3:0.334 G3:3 G3:0.333 G3:0.333 G3:0.334 H3:1 H3:0.333 H3:0.333',
      'H3:0.334 H3:1 H3:0.333 H3:0.333 H3:0.334 D4:1 D4:0.333 D4:0.333 D4:0.334 D4:1 D4:0.333 D4:0.333 D4:0.334 G5:2',
      'F#5:1.5 C#5:0.5 E5:1 D5:1 C5:1 A4:1 G4:2 F#4:0.25 G4:0.25 A4:0.5 D4:0.75 A4:0.25 H4:1 G3:0.5',
      'H3:0.5 D4:0.5 G4:0.5 H4:0.5 D5:0.5 G5:2 F#5:1.5 C#5:0.5 E5:1 D5:1 C5:1 A4:1 G4:2 F#4:0.25',
      'G4:0.25 H4:0.5 A4:0.75 H4:0.25 A4:2 G4:3 G3:0.333 H3:0.333 D4:0.334 G4:3 H3:0.333 D4:0.333 G4:0.334 H4:3',
      'H3:0.333 D4:0.333 G4:0.334 H4:1 D4:0.333 G4:0.333 H4:0.334 D5:1 D4:0.333 G4:0.333 H4:0.334 D5:1 G4:0.333 H4:0.333',
      'D5:0.334 G5:2 F#5:1.5 C#5:0.5 E5:1 D5:1 C5:1 A4:1 G4:2 F#4:0.25 G4:0.25 A4:0.5 D4:0.75 A4:0.25',
      'H4:1 G3:0.5 H3:0.5 D4:0.5 G4:0.5 H4:0.5 D5:0.5 G5:2 F#5:1.5 C#5:0.5 E5:1 D5:1 C5:1 A4:1',
      'G4:2 F#4:0.25 G4:0.25 H4:0.5 A4:0.75 H4:0.25 A4:2 G4:1'
    ].join(' ')
  },
  {
    id: 'beethoven5',
    name: 'Beethovens Fünfte',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 200,
    einzaehlen: 5,
    zuordnung: {
      5: { 'G#3': 0, A3: 0, H3: 0, 'C#4': 1, D4: 1, F4: 1, 'F#4': 2, 'G#4': 2, A4: 3, B4: 3, H4: 3, 'C#5': 4, D5: 4, E5: 4, F5: 4, 'F#5': 4, 'G#5': 4, A5: 4, H5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 3,
      akkorde: 'F#m:7 C#7:12 F#m:16 C#7:16 F#m:4 C#7:4 F#m:4 C#7:4 F#m:4 Hm:4 C#7:4 Hm:12 C#7:36 F#m:8 C#7:8 F#m:8 F#7:4 Hm:4 F#7:4 Hm:4 F#m:20 C#7:16 F#m:4 C#7:4 F#m:4 C#7:4 F#m:4 '
    },
    band: { stil: 'blas' },
    melodie: [
      'C#4:1 C#4:1 C#4:1 A3:5 H3:1 H3:1 H3:1 G#3:9 C#4:1 C#4:1 C#4:1 A3:1 D4:1 D4:1',
      'D4:1 C#4:1 A4:1 A4:1 A4:1 F#4:5 C#4:1 C#4:1 C#4:1 G#3:1 D4:1 D4:1 D4:1 C#4:1',
      'H4:1 H4:1 H4:1 G#4:5 C#5:1 C#5:1 H4:1 A4:5 C#5:1 C#5:1 H4:1 A4:5 C#5:1 C#5:1',
      'H4:1 A4:4 F#4:4 C#5:5 D4:1 D4:1 D4:1 H3:9 D4:1 D4:1 D4:1 H3:5 D4:1 D4:1',
      'D4:1 H3:5 D4:1 D4:1 D4:1 H3:5 D4:1 D4:1 D4:1 H3:5 C#4:1 F#4:1 F#4:1 F#4:4',
      'F4:1 F4:1 G#4:1 G#4:1 G#4:4 F#4:1 F#4:1 F#4:1 A4:1 A4:1 G#4:1 G#4:1 H4:1 H4:1',
      'B4:1 B4:1 C#5:1 C#5:1 H4:1 H4:1 D5:1 D5:1 C#5:1 C#5:1 E5:1 E5:1 D5:1 D5:1',
      'F#5:1 F#5:1 F5:1 F5:1 G#5:1 F#5:1 A5:1 A5:1 A5:1 F#5:1 C#5:1 C#5:1 C#5:1 A4:1',
      'F#4:1 F#4:1 F#4:1 C#4:1 A3:1 A3:1 A3:2 H5:1 H5:1 H5:1 G#5:1 F5:1 F5:1 F5:1',
      'C#5:1 H4:1 H4:1 H4:1 G#4:1 F4:1 F4:1 F4:1 F#4:5 F4:1 F4:1 F4:1 F#4:5 F5:1',
      'F5:1 F5:1 F#5:4'
    ].join(' ')
  },
  {
    id: 'danse',
    name: 'Danse macabre',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 176,
    einzaehlen: 3,
    zuordnung: {
      5: { H3: 0, C4: 0, 'C#4': 0, D4: 0, 'D#4': 1, E4: 1, F4: 1, 'F#4': 1, G4: 2, A4: 3, C5: 3, E5: 3, F5: 3, 'F#5': 3, G5: 4, A5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'H7:24 Em:12 Am:12 Em:12 Am:12 Em:18 F#7:6 H7:3 Em:15 H7:6 Em:12 Am:12 Em:3 '
    },
    band: { stil: 'pub' },
    melodie: [
      'C5:3 F#4:3 C5:2 C5:1 F#4:2 F#4:1 C5:0.5 C5:0.5 C5:1 F#4:1 C5:0.5 C5:0.5 C5:1 F#4:1',
      'C5:1 F#4:1 C5:1 F#4:1 C5:1 F#4:1 E5:1 E4:0.5 G4:0.5 E4:0.5 F#4:0.5 G4:1 E4:0.5 G4:0.5',
      'E4:0.5 G4:0.5 F#4:0.5 E4:0.5 E4:0.5 G4:0.5 E4:0.5 F#4:0.5 G4:1 F#4:0.5 G4:0.5 E4:0.5 G4:0.5 F4:1',
      'F4:0.5 A4:0.5 F4:0.5 A4:0.5 A4:1 G4:0.5 A4:0.5 F4:0.5 A4:0.5 G4:0.5 F4:0.5 F4:0.5 A4:0.5 F4:0.5',
      'G4:0.5 A4:1 F4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 E5:0.5 G5:0.5 E5:0.5 F#5:0.5 G5:1 F#5:0.5 G5:0.5',
      'E5:0.5 G5:0.5 F#5:0.5 E5:0.5 E5:0.5 G5:0.5 E5:0.5 F#5:0.5 G5:1 F#5:0.5 G5:0.5 E5:0.5 G5:0.5 F5:1',
      'F5:0.5 A5:0.5 F5:0.5 G5:0.5 A5:1 G5:0.5 A5:0.5 F5:0.5 A5:0.5 G5:0.5 F5:0.5 F5:0.5 A5:0.5 F5:0.5',
      'G5:0.5 A5:1 F5:0.5 A5:0.5 G5:0.5 F5:0.5 E5:2 H3:1 E4:2 E4:1 D4:2 D4:1 C#4:2 C#4:1',
      'C4:2 C4:1 H3:1 C#4:1 E4:1 D#4:1 C#4:1 H3:1 C#4:2 C#4:1 D#4:2 H3:1 E4:2 E4:1',
      'D4:2 D4:1 C#4:2 C#4:1 C4:2 C4:1 H3:1 E4:1 G4:1 F#4:1 D#4:1 H3:1 D#4:2 C#4:1',
      'E5:1 E4:0.5 G4:0.5 E4:0.5 F#4:0.5 G4:1 E4:0.5 G4:0.5 E4:0.5 G4:0.5 F#4:0.5 E4:0.5 E4:0.5 G4:0.5',
      'E4:0.5 F#4:0.5 G4:1 F#4:0.5 G4:0.5 E4:0.5 G4:0.5 F4:1 F4:0.5 A4:0.5 F4:0.5 A4:0.5 A4:1 G4:0.5',
      'A4:0.5 F4:0.5 A4:0.5 G4:0.5 F4:0.5 F4:0.5 A4:0.5 F4:0.5 G4:0.5 A4:1 F4:0.5 A4:0.5 G4:0.5 F4:0.5',
      'E4:3'
    ].join(' ')
  },
  {
    id: 'mary',
    name: 'Mary Had a Little Lamb',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 126,
    einzaehlen: 4,
    zuordnung: {
      5: { F4: 0, G4: 1, A4: 2, C5: 3 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'F:8 C7:4 F:12 C7:4 F:4'
    },
    band: { stil: 'fein' },
    text: [
      'Ma- ry had a lit- tle lamb, | lit- tle lamb, lit- tle lamb, | Ma- ry had a lit- tle lamb, its | fleece was white as snow.',
      'Eve- ry- where that Ma- ry went, | Ma- ry went, Ma- ry went, | eve- ry- where that Ma- ry went, the | lamb was sure to go.',
      'Fol- lowed her to school one day, | school one day, school one day, | fol- lowed her to school one day, which | was a- gainst the rules.',
      'Made the chil- dren laugh and play, | laugh and play, laugh and play, | made the chil- dren laugh and play to | see a lamb at school.'
    ],
    melodie: [
      'A4:1 G4:1 F4:1 G4:1 A4:1 A4:1 A4:2 G4:1 G4:1 G4:2 A4:1 C5:1 C5:2 A4:1',
      'G4:1 F4:1 G4:1 A4:1 A4:1 A4:1 A4:1 G4:1 G4:1 A4:1 G4:1 F4:4'
    ].join(' ')
  },
  {
    id: 'clementine',
    name: 'Oh My Darling, Clementine',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 104,
    einzaehlen: 2,
    zuordnung: {
      5: { D4: 0, 'F#4': 1, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'G:10 D7:6 G:3 D7:3 G:2 G:10 D7:6 G:3 D7:3 G:2 '
    },
    band: { stil: 'pub' },
    text: [
      'In a cav- ern, in a can- yon, | ex- ca- vat- ing for a mine, | dwelt a min- er, for- ty- nin- er, | and his daugh- ter Clem- en- tine. | Oh my dar- ling, oh my dar- ling, | oh my dar- ling Clem- en- tine, | you are lost and gone for- ev- er, | dread- ful sor- ry, Clem- en- tine.',
      'Light she was and like a fai- ry, | and her shoes were num- ber nine, | her- ring box- es with- out top- ses, | san- dals were for Clem- en- tine. | Oh my dar- ling, oh my dar- ling, | oh my dar- ling Clem- en- tine, | you are lost and gone for- ev- er, | dread- ful sor- ry, Clem- en- tine.'
    ],
    melodie: [
      'G4:0.75 G4:0.25 G4:1 D4:1 H4:0.75 H4:0.25 H4:1 G4:1 G4:0.5 H4:0.5 D5:1 D5:1 C5:0.5 H4:0.5',
      'A4:2 A4:0.75 H4:0.25 C5:1 C5:1 H4:0.75 A4:0.25 H4:1 G4:1 G4:0.75 H4:0.25 A4:1 D4:1 F#4:0.75',
      'A4:0.25 G4:2 G4:0.75 G4:0.25 G4:1 D4:1 H4:0.75 H4:0.25 H4:1 G4:1 G4:0.5 H4:0.5 D5:1 D5:1',
      'C5:0.5 H4:0.5 A4:2 A4:0.75 H4:0.25 C5:1 C5:1 H4:0.75 A4:0.25 H4:1 G4:1 G4:0.75 H4:0.25 A4:1',
      'D4:1 F#4:0.75 A4:0.25 G4:2'
    ].join(' ')
  },
  {
    id: 'santalucia',
    name: 'Santa Lucia',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { A3: 0, H3: 0, C4: 0, 'C#4': 0, D4: 1, E4: 2, 'F#4': 2, G4: 3, A4: 4, H4: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:3 D7:6 G:6 D7:6 G:3 G:3 D7:6 G:6 D7:6 G:3 G:3 Am:3 D7:3 G:6 Am:3 D7:3 G:3 G:3 Am:3 D7:3 G:6 Am:3 D7:3 G:3 '
    },
    band: { stil: 'fein' },
    text: [
      'Sul ma- re luc- ci- ca | l’a- stro d’ar- gen- _ to, | pla- ci- da~è l’on- _ da, | pro- spe- ro~è~il ven- to. | Sul ma- re luc- ci- ca | l’a- stro d’ar- gen- _ to, | pla- ci- da~è l’on- _ da, | pro- spe- ro~è~il ven- to. | Ve- ni- te~al- l’a- gi- le | bar- chet- ta mi- _ a, | San- _ ta _ Lu- _ ci- _ a, | San- ta Lu- ci- a! | Ve- ni- te~al- l’a- gi- le | bar- chet- ta mi- _ a, | San- _ ta _ Lu- _ ci- _ a, | San- ta Lu- ci- a!'
    ],
    melodie: [
      'D4:1 D4:1.5 G4:0.5 G4:0.5 F#4:0.5 F#4:2 C4:1 C4:1.5 E4:0.5 E4:0.5 D4:0.5 D4:2 H3:1 E4:1',
      'D4:1 D4:0.5 C#4:0.5 C4:2 C4:1 H3:1 A3:1 E4:1 D4:2 D4:1 D4:1.5 G4:0.5 G4:0.5 F#4:0.5',
      'F#4:2 C4:1 C4:1.5 E4:0.5 E4:0.5 D4:0.5 D4:2 H3:1 E4:1 D4:1 D4:0.5 C#4:0.5 C4:2 C4:1',
      'H3:1 A3:1 E4:1 D4:2 H4:1 A4:1 G4:1 F#4:0.5 E4:0.5 A4:2 A4:1 G4:1 E4:1 C#4:0.5',
      'D4:0.5 G4:2 H4:0.5 G4:0.5 G4:0.5 D4:0.5 D4:0.5 H3:0.5 C4:0.5 A4:0.5 A4:2 A4:1 E4:1.5 F#4:0.5',
      'A4:1 G4:2 H4:1 A4:1 G4:1 F#4:0.5 E4:0.5 A4:2 A4:1 G4:1 E4:1 C#4:0.5 D4:0.5 G4:2',
      'H4:0.5 G4:0.5 G4:0.5 D4:0.5 D4:0.5 H3:0.5 C4:0.5 A4:0.5 A4:2 A4:1 H4:1.5 A4:0.5 A4:1 G4:2'
    ].join(' ')
  },
  {
    id: 'oldman',
    name: 'This Old Man',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 138,
    einzaehlen: 4,
    zuordnung: {
      5: { C4: 0, D4: 1, E4: 2, F4: 3, G4: 4, A4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'C:8 F:4 G7:4 C:8 G7:4 C:4'
    },
    band: { stil: 'blas' },
    text: [
      'This old man, he played one, | he played knick- knack on my drum, with a | knick- knack, pad- dy whack, give a dog a bone, | this old man came roll- ing home.',
      'This old man, he played two, | he played knick- knack on my shoe, with a | knick- knack, pad- dy whack, give a dog a bone, | this old man came roll- ing home.',
      'This old man, he played three, | he played knick- knack on my tree, with a | knick- knack, pad- dy whack, give a dog a bone, | this old man came roll- ing home.',
      'This old man, he played four, | he played knick- knack on my door, with a | knick- knack, pad- dy whack, give a dog a bone, | this old man came roll- ing home.',
      'This old man, he played five, | he played knick- knack on my hive, with a | knick- knack, pad- dy whack, give a dog a bone, | this old man came roll- ing home.',
      'This old man, he played six, | he played knick- knack on my sticks, with a | knick- knack, pad- dy whack, give a dog a bone, | this old man came roll- ing home.'
    ],
    melodie: [
      'G4:1 E4:1 G4:2 G4:1 E4:1 G4:2 A4:1 G4:1 F4:1 E4:1 D4:1 E4:1 F4:1 E4:0.5',
      'F4:0.5 G4:1 C4:1 C4:0.5 C4:0.5 C4:1 C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:2 G4:1 D4:1 D4:1',
      'F4:1 E4:1 D4:1 C4:2'
    ].join(' ')
  },
  {
    id: 'swing',
    name: 'Swing Low, Sweet Chariot',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 88,
    einzaehlen: 4,
    zuordnung: {
      5: { A3: 0, H3: 1, D4: 2, E4: 2, 'F#4': 3, A4: 4, H4: 4 }
    },
    begleitung: {
      stil: 'feierlich',
      takt: 4,
      auftakt: 0,
      akkorde: 'D:12 A7:4 D:11 A7:1 D:4 D:12 A7:4 D:11 A7:1 D:4 '
    },
    band: { stil: 'fein' },
    text: [
      'Swing low, sweet char- i- ot, _ | com- ing for to car- ry me home. | Swing _ low, sweet char- i- ot, _ | com- ing for to car- ry me home. | I looked o- ver Jor- dan, and what did I see, _ | com- ing for to car- ry me home, | a band _ of an- gels com- ing af- ter me, _ | com- ing for to car- ry me home.',
      'Swing low, sweet char- i- ot, _ | com- ing for to car- ry me home. | Swing _ low, sweet char- i- ot, _ | com- ing for to car- ry me home. | If you get _ there _ be- fore I _ do, _ | com- ing for to car- ry me home, | tell all _ my friends I’m com- _ ing _ too, _ | com- ing for to car- ry me home.',
      'Swing low, sweet char- i- ot, _ | com- ing for to car- ry me home. | Swing _ low, sweet char- i- ot, _ | com- ing for to car- ry me home. | I’m some- times _ up _ and some- times _ down, _ | com- ing for to car- ry me home, | but still _ my soul feels heav’n- _ ly _ bound, _ | com- ing for to car- ry me home.'
    ],
    melodie: [
      'F#4:1 D4:2 F#4:1 D4:1.5 D4:0.5 H3:0.5 A3:1.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 F#4:0.5 F#4:0.5 A4:1',
      'A4:4 H4:0.5 A4:0.5 F#4:2 A4:1 D4:1.5 D4:0.5 H3:0.5 A3:1.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 F#4:0.5',
      'F#4:0.5 E4:1 D4:3 F#4:1 A4:1 D4:0.5 A3:0.5 D4:1 D4:0.5 D4:0.5 D4:0.5 D4:0.5 D4:1 H3:0.5',
      'A3:1.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 F#4:0.5 F#4:0.5 A4:1 A4:3 A4:1 H4:0.5 A4:0.5 F#4:1 F#4:1',
      'D4:1 D4:0.5 D4:0.5 D4:0.5 D4:0.5 H3:0.5 A3:1.5 D4:0.5 D4:0.5 D4:0.5 D4:0.5 F#4:0.5 F#4:0.5 E4:1',
      'D4:4'
    ].join(' ')
  },
  {
    id: 'daisy',
    name: 'Daisy Bell',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 168,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 1, A4: 2, B4: 2, H4: 3, C5: 4, 'C#5': 4, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'G:3 G:3 D7:3 D7:3 D7:3 D7:3 G:3 G:3 G:3 G:3 D7:3 D7:3 G:3 D7:3 G:3 G:3 G:3 D7:3 G:3 C:3 G:3 D7:3 G:3 G:3 G:3 D7:3 G:3 Em:3 A7:3 D7:3 D7:3 D7:3 G:3 G:3 G:3 G:3 C:3 C:3 G:3 G:3 D7:3 D7:3 G:3 G:3 Em:3 D7:3 D7:3 D7:3 D7:3 G:3 G:3 G:3 G:3 C:3 D7:3 D7:3 G:3 D7:3 G:3 D7:3 G:3 D7:3 G:3 G:3'
    },
    band: { stil: 'blas' },
    text: [
      'There is a flow- er with- in my heart, | Dai- sy, Dai- sy! | Plant- ed one day by a glanc- ing dart, | plant- ed by Dai- _ sy Bell. | Wheth- er she loves me or loves me not, | some- times it’s hard to tell, | yet I am long- ing to share the lot | of beau- ti- ful Dai- sy Bell. | Dai- sy, Dai- sy, | give me your an- swer, do! | I’m half cra- zy, | all for the love of you! | It won’t be a styl- ish mar- riage, | I can’t af- ford a car- riage, | but you’ll look sweet up- on the seat | of a bi- cy- cle built for two!',
      'We will go tan- dem as man and wife, | Dai- sy, Dai- sy! | Ped- ’ling a- way down the road of life, | I and my Dai- _ sy Bell. | When the road’s dark we can both de- spise | p’lice- men and lamps as well. | There are bright lights in the daz- zling eyes | of beau- ti- ful Dai- sy Bell. | Dai- sy, Dai- sy, | give me your an- swer, do! | I’m half cra- zy, | all for the love of you! | It won’t be a styl- ish mar- riage, | I can’t af- ford a car- riage, | but you’ll look sweet up- on the seat | of a bi- cy- cle built for two!'
    ],
    melodie: [
      'D5:1 C#5:1 D5:1 H4:1 A4:1 G4:1 A4:2 F#4:1 D4:3 A4:3 D4:3 D5:3 H4:3 D5:1',
      'C#5:1 D5:1 H4:1 A4:1 G4:1 A4:2 F#4:1 D4:3 G4:1 D5:1 G4:1 F#4:1 D4:1 A4:1',
      'G4:6 H4:1 C5:1 H4:1 A4:1 G4:1 F#4:1 H4:2 G4:1 E4:3 D5:1 C5:1 H4:1 A4:2',
      'B4:1 H4:6 H4:1 C5:1 H4:1 A4:1 G4:1 F#4:1 H4:2 G4:1 E4:2 H4:1 A4:1 E5:1',
      'C#5:1 H4:2 A4:1 D5:6 D5:3 H4:3 G4:3 D4:3 E4:1 F#4:1 G4:1 E4:2 G4:1 D4:6',
      'A4:3 D5:3 H4:3 G4:3 E4:1 F#4:1 G4:1 A4:2 H4:1 A4:5 H4:1 C5:1 H4:1 A4:1',
      'D5:2 H4:1 A4:1 G4:4 A4:1 H4:2 G4:1 E4:2 G4:1 E4:1 D4:4 D4:1 G4:2 H4:1',
      'A4:2 D4:1 G4:2 H4:1 A4:2 H4:0.5 C5:0.5 D5:1 H4:1 G4:1 A4:2 D4:1 G4:6'
    ].join(' ')
  },
  {
    id: 'hut',
    name: 'Mein Hut, der hat drei Ecken',
    gruppe: 'volkslieder',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 2,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, F4: 2, G4: 3, A4: 4, C5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 1,
      akkorde: 'C:4 G7:15 C:5 C:4 G7:15 C:5'
    },
    band: { stil: 'blas' },
    text: [
      'Mein Hut, der hat drei E- cken, | drei E- cken hat mein Hut. | Und hätt er nicht drei E- cken, | so wär’s auch nicht mein Hut.',
      'Mein hm, der hat drei E- cken, | drei E- cken hat mein hm. | Und hätt er nicht drei E- cken, | so wär’s auch nicht mein hm.',
      'Mein hm, der hat hm E- cken, | hm E- cken hat mein hm. | Und hätt er nicht hm E- cken, | so wär’s auch nicht mein hm.'
    ],
    melodie: [
      'G4:1 C5:2 G4:1 F4:2 E4:1 F4:1 D4:4 E4:1 F4:2 G4:1 A4:2 G4:1 E4:5 G4:1',
      'C5:2 G4:1 F4:2 E4:1 F4:1 D4:4 E4:1 F4:2 G4:1 A4:2 G4:1 C4:5'
    ].join(' ')
  },
  {
    id: 'vogelfaenger',
    name: 'Der Vogelfänger bin ich ja',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 112,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, E4: 0, 'F#4': 0, G4: 1, A4: 2, H4: 3, C5: 4, D5: 4, E5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 1,
      akkorde: 'G:1 G:4 D:4 D7:4 G:4 D:16 D:2 G:2 G:4 D:8 G:3 D:1 G:8 C:3 D7:1 D7:4 G:1 D7:1 G:1 '
    },
    band: { stil: 'fein' },
    text: [
      'Der _ Vo- gel- fän- _ ger _ bin ich ja, | stets _ lus- tig, hei- sa, hop- sa- sa! | Der _ Vo- _ gel- _ fän- _ ger _ ist be- kannt | bei Alt und Jung im gan- zen Land. | Weiß _ mit dem Lo- _ cken _ um- zu- gehn | und _ mich aufs Pfei- _ fen _ zu ver- stehn. | Drum kann ich _ _ _ froh und lus- tig _ _ _ sein, | denn _ al- le Vö- _ gel _ sind ja mein, | denn _ al- le Vö- _ gel _ sind _ ja _ mein.',
      'Der _ Vo- gel- fän- _ ger _ bin ich ja, | stets _ lus- tig, hei- sa, hop- sa- sa! | Der _ Vo- _ gel- _ fän- _ ger _ ist be- kannt | bei Alt und Jung im gan- zen Land. | Weiß _ mit dem Lo- _ cken _ um- zu- gehn | und _ mich aufs Pfei- _ fen _ zu ver- stehn. | Drum kann ich _ _ _ froh und lus- tig _ _ _ sein, | denn _ al- le Vö- _ gel _ sind ja mein, | denn _ al- le Vö- _ gel _ sind _ ja _ mein.'
    ],
    melodie: [
      'H4:0.5 A4:0.5 G4:1 G4:1 A4:0.5 G4:0.5 F#4:0.5 G4:0.5 A4:1 H4:1 A4:1 A4:0.5 F#4:0.5 D4:1.5',
      'D4:0.5 D5:1.5 D5:0.5 H4:1 A4:1 G4:1 G4:0.5 H4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:0.5 A4:0.5 G4:0.5',
      'F#4:0.5 G4:0.5 A4:1 H4:1 A4:1.5 A4:0.5 D5:1.5 D5:0.5 A4:1.5 A4:0.5 F#4:1 E4:1 D4:1 D4:0.5',
      'F#4:0.5 A4:1 A4:1 H4:0.5 A4:0.5 G4:0.5 A4:0.5 H4:1 A4:1 G4:1 D5:1 D5:0.5 F#4:1 F#4:0.5',
      'A4:0.5 G4:0.5 F#4:0.5 G4:0.5 A4:1 H4:1 A4:1 F#4:1 G4:1 G4:0.25 A4:0.25 H4:0.25 C5:0.25 D5:1',
      'F#4:1 G4:1 G4:0.25 A4:0.25 H4:0.25 C5:0.25 D5:1 G4:0.5 A4:0.5 H4:1.5 H4:0.5 C5:0.5 H4:0.5 A4:0.5',
      'H4:0.5 C5:1 D5:1 E5:1 C5:0.5 A4:0.5 F#4:1.5 F#4:0.5 G4:0.5 F#4:0.5 E4:0.5 F#4:0.5 G4:0.5 H4:0.5',
      'A4:0.5 F#4:0.5 G4:1'
    ].join(' ')
  },
  {
    id: 'tooraloo',
    name: 'Too-Ra-Loo-Ra-Loo-Ral',
    gruppe: 'irish',
    hintergrund: 'sterne',
    tempo: 108,
    einzaehlen: 3,
    zuordnung: {
      5: { C4: 0, D4: 0, E4: 1, G4: 2, 'G#4': 2, A4: 3, H4: 3, C5: 4, D5: 4 }
    },
    begleitung: {
      stil: 'wiegend',
      takt: 3,
      auftakt: 0,
      akkorde: 'C:12 F:6 C:9 F:3 C:6 D7:6 G7:6 C:12 F:6 C:9 F:3 C:6 F:3 G7:3 C:6'
    },
    band: { stil: 'pub' },
    text: [
      'Too- ra- loo- ra- loo- ral, | too- ra- loo- ra- li, | too- ra- loo- ra- loo- ral, | hush now, don’t you cry! | Too- ra- loo- ra- loo- ral, | too- ra- loo- ra- li, | too- ra- loo- ra- loo- ral, | that’s an I- rish lul- la- by.',
      'Too- ra- loo- ra- loo- ral, | too- ra- loo- ra- li, | too- ra- loo- ra- loo- ral, | hush now, don’t you cry! | Too- ra- loo- ra- loo- ral, | too- ra- loo- ra- li, | too- ra- loo- ra- loo- ral, | that’s an I- rish lul- la- by.'
    ],
    melodie: [
      'E4:2 D4:1 C4:2 D4:1 E4:1 G4:5 A4:2 G#4:1 A4:2 H4:1 C5:6 C5:2 H4:1 C5:2',
      'A4:1 G4:1 E4:5 A4:2 D4:1 D4:2 E4:1 D4:6 E4:2 D4:1 C4:2 D4:1 E4:1 G4:5',
      'A4:2 G#4:1 A4:2 H4:1 C5:6 C5:2 H4:1 C5:2 A4:1 G4:1 E4:3 E4:1 G4:1 A4:2',
      'C5:1 D5:2 H4:1 C5:6'
    ].join(' ')
  },
  {
    id: 'funiculi',
    name: 'Funiculì, Funiculà',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 120,
    einzaehlen: 3,
    zuordnung: {
      5: { D4: 0, 'D#4': 0, F4: 0, G4: 1, 'G#4': 2, A4: 2, B4: 2, C5: 3, D5: 3, 'D#5': 4, F5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 2,
      auftakt: 1,
      akkorde: 'D#:1 D#:4 G#:2 D#:2 B7:2 D#:2 B7:2 D#:4 D#:4 G#:2 D#:2 B7:2 D#:2 B7:2 D#:4 Gm:2 D7:4 Gm:2 D7:2 Gm:2 D7:2 Gm:2 B7:2 B:2 F7:4 B:2 F7:2 B:2 F7:2 B7:4 B7:4 G#:2 B7:6 G#:2 D#:4 Cm:2 G:2 Cm:2 G#:2 D#:2 B7:2 D#:2'
    },
    band: { stil: 'blas' },
    text: [
      'Ais- se- ra, Nan- ni- né, me ne sa- gliet- te, | tu sa- je~ad- dò? Tu sa- je~ad- dò? | Ad- dò ’sto co- re ’ngra- to cchiù di- spiet- to | far- me nun pò! Far- me nun pò! | Ad- dó lo fuo- co co- ce, ma se fu- je, | te las- sa sta! Te las- sa sta! | E nun te cor- re~ap- pries- so, nun te stru- je, | su- lo~a guar- dà! Su- lo~a guar- dà! | Jam- me, jam- me ’ncop- pa, jam- me jà, | jam- me, jam- me ’ncop- pa, jam- me jà, | fu- ni- cu- lì, fu- ni- cu- là, | fu- ni- cu- lì, fu- ni- cu- là, | ’ncop- pa, jam- me jà, | fu- ni- cu- lì, fu- ni- cu- là!',
      'Né, jam- me da la ter- ra~a la mon- ta- gna, | nu pas- so nc’è! Nu pas- so nc’è! | Se vè- de Fran- cia, Pro- ce- ta~e la Spa- gna, | io ve- co~a tte! Io ve- co~a tte! | Ti- ra- to co la fu- ne, dit- to ’nfat- to, | ’ncie- lo se va! ’Ncie- lo se va! | Se va comm’ a lo vien- to~a l’in- tra- sat- to, | guè, sa- glie, sà! Guè, sa- glie, sà! | Jam- me, jam- me ’ncop- pa, jam- me jà, | jam- me, jam- me ’ncop- pa, jam- me jà, | fu- ni- cu- lì, fu- ni- cu- là, | fu- ni- cu- lì, fu- ni- cu- là, | ’ncop- pa, jam- me jà, | fu- ni- cu- lì, fu- ni- cu- là!'
    ],
    melodie: [
      'B4:1 D#5:2.667 D#5:0.333 D5:0.667 D5:0.333 B4:0.667 B4:0.333 C5:0.667 C5:0.333 G4:1 G4:1.667 G4:0.333 F4:0.667 D#4:0.333',
      'D#4:2.667 G4:0.333 F4:0.667 D#4:0.333 D#4:3.667 B4:0.333 D#5:2.667 D#5:0.333 D5:0.667 D5:0.333 B4:0.667 B4:0.333 C5:0.667 C5:0.333',
      'G4:1 G4:1.667 G4:0.333 F4:0.667 D#4:0.333 D#4:2.667 G4:0.333 F4:0.667 D#4:0.333 D#4:3.667 G4:0.333 G4:2.667 G4:0.333 A4:0.667',
      'A4:0.333 G4:0.667 G4:0.333 A4:0.667 A4:0.333 G4:1 G4:1.667 D4:0.333 D4:0.667 D4:0.333 D4:2.667 D4:0.333 D4:0.667 D4:0.333',
      'D4:3.667 B4:0.333 B4:2.667 B4:0.333 C5:0.667 C5:0.333 B4:0.667 B4:0.333 C5:0.667 C5:0.333 B4:1 B4:1.667 F4:0.333 F4:0.667',
      'F4:0.333 F4:2.667 F4:0.333 F4:0.667 F4:0.333 F4:4 D5:1 C5:1 D5:1 C5:1 D#5:0.667 D5:0.333 C5:0.667 D#5:0.333',
      'D5:2 D5:1 C5:1 D5:1 C5:1 D#5:0.667 D5:0.333 C5:0.667 D#5:0.333 B4:0.667 G4:0.333 G4:0.667 G4:0.333 G4:0.667',
      'G4:0.333 G4:0.667 G4:0.333 G4:0.667 G4:0.333 G4:0.667 G4:0.333 G4:0.667 G4:0.333 G4:0.667 G4:0.333 D#5:2 F5:0.667 D#5:0.333',
      'C5:0.667 D#5:0.333 B4:0.667 G4:0.333 G4:0.667 G#4:0.333 B4:0.667 G#4:0.333 G4:0.667 F4:0.333 D#4:2'
    ].join(' ')
  },
  {
    id: 'lou',
    name: 'Skip to My Lou',
    gruppe: 'karaoke',
    hintergrund: 'sterne',
    tempo: 132,
    einzaehlen: 4,
    zuordnung: {
      5: { 'C#4': 0, D4: 0, E4: 1, 'F#4': 2, G4: 3, A4: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'D:8 A7:8 D:8 A7:4 D:4 D:8 A7:8 D:8 A7:4 D:4 '
    },
    band: { stil: 'pub' },
    text: [
      'Cat’s in the but- ter- milk, skip to my Lou, | Cat’s in the but- ter- milk, skip to my Lou, | Cat’s in the but- ter- milk, skip to my Lou, | skip to my Lou, my dar- ling. | Skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip to my Lou, my dar- ling.',
      'I’ll get an- oth- er one, skip to my Lou, | I’ll get an- oth- er one, skip to my Lou, | I’ll get an- oth- er one, skip to my Lou, | skip to my Lou, my dar- ling. | Skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip to my Lou, my dar- ling.',
      'Lit- tle red wag- on _, paint- ed _ blue, | Lit- tle red wag- on _, paint- ed _ blue, | Lit- tle red wag- on _, paint- ed _ blue, | skip to my Lou, my dar- ling. | Skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip to my Lou, my dar- ling.',
      'Flies in the cream _ jar, shoo, shoo, _ shoo, | Flies in the cream _ jar, shoo, shoo, _ shoo, | Flies in the cream _ jar, shoo, shoo, _ shoo, | skip to my Lou, my dar- ling. | Skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip, skip, skip to my Lou, | skip to my Lou, my dar- ling.'
    ],
    melodie: [
      'F#4:1 F#4:0.5 F#4:0.5 D4:1 D4:0.5 D4:0.5 F#4:1 F#4:0.5 F#4:0.5 A4:2 E4:1 E4:0.5 E4:0.5 C#4:1',
      'C#4:0.5 C#4:0.5 E4:1 E4:0.5 E4:0.5 G4:2 F#4:1 F#4:0.5 F#4:0.5 D4:1 D4:0.5 D4:0.5 F#4:1 F#4:0.5',
      'F#4:0.5 A4:2 E4:1 F#4:0.5 G4:0.5 F#4:1 E4:1 D4:2 D4:2 F#4:2 D4:2 F#4:1 F#4:0.5 F#4:0.5',
      'A4:2 E4:2 C#4:2 E4:1 E4:0.5 E4:0.5 G4:2 F#4:2 D4:2 F#4:1 F#4:0.5 F#4:0.5 A4:2 E4:1',
      'F#4:0.5 G4:0.5 F#4:1 E4:1 D4:2 D4:2'
    ].join(' ')
  },
  {
    id: 'tritsch',
    name: 'Tritsch-Tratsch-Polka',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 108,
    einzaehlen: 4,
    zuordnung: {
      5: { H3: 0, 'C#4': 0, D4: 1, 'D#4': 1, E4: 1, 'F#4': 1, G4: 1, 'G#4': 1, A4: 2, H4: 2, 'C#5': 3, D5: 3, 'D#5': 3, E5: 3, 'F#5': 4, G5: 4, 'G#5': 4, A5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 4,
      auftakt: 0,
      akkorde: 'D:8 A7:8 D:8 F#m:4 H7:3 E7:1 E7:4 A:4 E7:4 A:4 E7:4 A:4 D:8 A7:8 D:4 Em:4 A7:7 D:1 '
    },
    band: { stil: 'pub' },
    melodie: [
      'D5:0.5 A4:0.5 A5:1.5 A4:0.5 A5:1.5 A5:0.5 A5:0.5 A5:0.5 A5:0.5 A5:0.5 A5:1.5 H4:0.5 E5:1.5 H4:0.5',
      'E5:1.5 C#4:0.25 D4:0.25 E4:0.25 F#4:0.25 G4:0.25 A4:0.25 H4:0.25 C#5:0.25 D5:0.25 E5:0.25 F#5:1.5 A4:0.5 A5:1.5',
      'A4:0.5 A5:1.5 A5:0.5 A5:0.5 A5:0.5 A5:0.5 A5:0.5 A5:1.5 C#5:0.5 F#5:1.5 C#5:0.5 F#5:1.5 H3:0.25 C#4:0.25',
      'D#4:0.5 F#4:0.5 A4:0.5 D#5:0.5 E5:0.5 H4:0.5 H4:0.5 E5:0.5 G#5:1 G#5:1 G#5:1 F#5:0.5 E5:0.5 A5:1',
      'A5:1 A4:2 G#5:1 G#5:1 G#4:2 F#5:1 F#5:1 E5:1.5 E5:0.5 G#5:1 G#5:1 G#5:1 F#5:0.5 E5:0.5',
      'A5:1 A5:1 A4:1 D5:0.5 A4:0.5 A5:1.5 A4:0.5 A5:1.5 A5:0.5 A5:0.5 A5:0.5 A5:0.5 A5:0.5 A5:1.5',
      'H4:0.5 E5:1.5 H4:0.5 E5:1.5 C#4:0.25 D4:0.25 E4:0.25 F#4:0.25 G4:0.25 A4:0.25 H4:0.25 C#5:0.25 D5:0.25 E5:0.25',
      'F#5:1.5 A4:0.5 A5:1.5 A4:0.5 A5:1.5 A5:0.5 A5:0.5 G#5:0.5 G5:0.5 F#5:0.5 E5:1.5 H4:0.5 E5:1.5 H4:0.5',
      'E5:1.5 G#4:0.25 A4:0.25 C#5:0.5 H4:0.5 G4:0.5 C#4:0.5 D4:1'
    ].join(' ')
  },
  {
    id: 'washington',
    name: 'The Washington Post',
    gruppe: 'rhythmus',
    hintergrund: 'sterne',
    tempo: 112,
    einzaehlen: 3,
    zuordnung: {
      5: { E4: 0, F4: 0, 'F#4': 0, G4: 1, A4: 1, B4: 2, H4: 2, C5: 2, D5: 3, 'D#5': 3, E5: 3, F5: 4, G5: 4, B5: 4 }
    },
    begleitung: {
      stil: 'flott',
      takt: 2,
      auftakt: 1,
      akkorde: 'F7:1 Cm:2 F7:2 B:4 F7:4 B:4 C7:2 F7:2 B:2 Bm:2 F:2 C7:2 F:3 F7:1 F7:4 B:4 F7:4 B:4 F7:4 B:4 F#:2 B:2 F7:2 B:2 F7:4 B:4 F7:4 B:4 F7:4 B:4 F#:2 B:2 F7:2 B:2 '
    },
    band: { stil: 'blas' },
    melodie: [
      'F4:0.333 E4:0.334 F4:0.333 G4:1 G4:1 A4:1 A4:1 C5:1 B4:1.667 B4:0.333 B4:0.333 A4:0.334 G4:0.333 F4:0.667',
      'F#4:0.333 G4:0.667 F#4:0.333 F4:0.667 F4:0.333 F4:0.333 F4:0.334 F4:0.333 F4:0.667 F#4:0.333 G4:0.667 F#4:0.333 F4:0.667 F4:0.333',
      'F4:0.333 E4:0.334 F4:0.333 G4:1 G4:1 A4:1 A4:1 C5:1 B4:1.667 B4:0.333 B4:0.333 A4:0.334 B4:0.333 A4:0.667',
      'A4:0.333 A4:0.333 B4:0.334 H4:0.333 C5:0.667 C5:0.333 C5:0.333 D5:0.334 E5:0.333 F5:0.667 E5:0.333 F5:0.667 E5:0.333 F5:0.667',
      'F4:0.333 F4:0.667 F4:0.333 F4:1 A4:0.667 C5:0.333 G5:1 G5:1 G5:2.667 F5:0.333 F5:0.333 D5:0.334 F5:0.333 G5:2.667',
      'D#5:0.333 D#5:0.333 C5:0.334 D#5:0.333 G5:2.667 F5:0.333 D5:0.667 B4:0.333 F4:1 A4:0.667 C5:0.333 G5:1 G5:1 G5:2.667',
      'F5:0.333 F5:0.333 D5:0.334 F5:0.333 B5:1 B4:0.667 C5:0.333 D5:1 B4:1 C5:2 B4:0.667 B4:0.333 B4:0.333 A4:0.334',
      'G4:0.333 F4:1 A4:0.667 C5:0.333 G5:1 G5:1 G5:2.667 F5:0.333 F5:0.333 D5:0.334 F5:0.333 G5:2.667 D#5:0.333 D#5:0.333',
      'C5:0.334 D#5:0.333 G5:2.667 F5:0.333 D5:0.667 B4:0.333 F4:1 A4:0.667 C5:0.333 G5:1 G5:1 G5:2.667 F5:0.333 F5:0.333',
      'D5:0.334 F5:0.333 B5:1 B4:0.667 C5:0.333 D5:1 B4:1 C5:2 B4:2'
    ].join(' ')
  }
];
