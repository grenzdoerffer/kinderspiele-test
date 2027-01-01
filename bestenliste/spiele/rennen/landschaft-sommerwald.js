// Landschaft "Sommerwald": Farben, Himmel, Horizont, Randobjekte, Hindernisarten und Sterne.
// Hier steht nur, WIE die Welt aussieht und WAS darin steht. Wo die Strasse langfuehrt, steht in
// strecke-daten.js (feste Strecke) und strecke-zufall.js (neue Strecke je Nummer).
// Eine weitere Landschaft (zum Beispiel Winter oder Strand) ist eine weitere Datei mit derselben Form wie diese.
// Sie traegt sich in Rennen.Landschaften ein; strecke.js, zeichnen.js und der Streckengenerator bleiben unveraendert.
// Neue Arten von Randobjekten zeichnet objekte.js.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.sommerwald = {

  name: 'Sommerwald',
  schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
  schild: 'holz',   // Material der Kurvenschilder (schilder.js)

  // Bilder: KI-generiert, verarbeitet mit tools/bilder-verarbeiten.py ("wald"). Fehlt eines, zeichnet das Spiel
  // die einfache Form "art" beziehungsweise das Auto.
  panorama: 'bilder/sommerwald/panorama.webp',
  vorschaubild: 'bilder/sommerwald/vorschau.webp',
  kachelbild: 'bilder/sommerwald/kachel.webp',       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#9fd6ff"/><rect x="1" y="36" width="58" height="13" rx="6" fill="#4caf50"/><rect x="27" y="28" width="6" height="14" fill="#7a4a21"/><path d="M30 6L15 26h30z" fill="#2e8b3a"/><path d="M30 14L12 36h36z" fill="#37a047"/>',


  // Hindernisse. Die Zahl je Runde steht in schwierigkeit.js.
  //   treffer: halbe Breite der Trefferflaeche (in halben Strassenbreiten, die Strasse ist -1 bis 1)
  //   wirkung: 'hart' (Tempoverlust und Schleudern) oder 'rutschen' (Pfuetze)
  hindernisse: {
    arten: {
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart', hoechstens: 0.38,
                 bilder: ['bilder/sommerwald/felsblock.webp', 'bilder/sommerwald/strohballen.webp', 'bilder/sommerwald/baumstuempfe.webp'],
                 farbe: '#8d8f99', hell: '#b9bcc7', dunkel: '#62646f' },
      stamm:   { art: 'stamm',   breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart', hoechstens: 0.32,
                 bilder: ['bilder/sommerwald/baumstamm.webp', 'bilder/sommerwald/holzstapel.webp', 'bilder/sommerwald/steinmauer.webp'],
                 farbe: '#9a6236', hell: '#c08650', dunkel: '#6b4122', schnitt: '#e6c48f' },
      pfuetze: { art: 'pfuetze', breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#5aa8d6', hell: '#bfe5f7' }
    },
    // Ereignisse. gewicht: wie oft im Verhaeltnis zu den anderen.
    //   einzeln: ein Hindernis in einer Spur; doppelt: zwei Felsen nebeneinander, eine Spur bleibt frei;
    //   slalom: zwei Felsen kurz hintereinander in verschiedenen Spuren.
    ereignisse: [
      { muster: 'einzeln', objekte: ['fels', 'stamm'], gewicht: 5 },
      { muster: 'einzeln', objekte: ['pfuetze'],        gewicht: 3 },
      { muster: 'doppelt', objekte: ['fels'],           gewicht: 2 },
      { muster: 'slalom',  objekte: ['fels', 'stamm'],  gewicht: 1 }
    ],
    // Wo nichts stehen darf
    regeln: {
      maxKurve: 2.2,        // keine Hindernisse in oder kurz vor engen Kurven
      kurveUmkreis: 10,     // so viele Teilstuecke davor und danach zaehlen mit
      sichtVorher: 60,      // so viele Teilstuecke vorher muss man das Hindernis schon sehen koennen (Kuppen)
      freiNachStart: 40,    // Teilstuecke nach der Ziellinie ohne Hindernisse
      freiVorStart: 24      // Teilstuecke vor der Ziellinie ohne Hindernisse (Startaufstellung)
    }
  },

  // Sterne. Muster werden auf die Strecke verteilt, dazu Reihen neben einem Teil der Hindernisse.
  sterne: {
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#e8961a' },
    muster: [
      { name: 'reihe',    anzahl: 7, abstand: 3, gewicht: 3 },
      { name: 'bogen',    anzahl: 9, abstand: 3, gewicht: 3 },
      { name: 'zickzack', anzahl: 8, abstand: 3, gewicht: 2 }
    ],
    musterAbstand: 28,          // Teilstuecke zwischen zwei Mustern
    beiHindernis: 0.2           // Anteil der Hindernisse mit einer Sternreihe in der freien Nachbarspur
  },

  // Bluetenstaub im Sonnenlicht: schwebt im Raum vor der Kamera (winterleben.js)
  schnee: { staub: '255,236,170', alpha: 0.75, groesse: 0.014, tiefe: 90, nah: 0.7, weit: 6, breit: 5, hoch: 4, fall: 0.008, fahrt: 0.045 },

  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)
  farben: {
    himmelOben: '#3d8fc9', himmelMitte: '#8cc4ea', himmelUnten: '#d9eefb',
    nebel: '#69823d',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#66913c', dunkel: '#5e8837' },
    strasse: { hell: '#a8774a', dunkel: '#a17146' },
    randstein: { hell: '#6b4a28', dunkel: '#6b4a28' },
    linie: '#c9a06c',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

  // Landschaft am Horizont, von hinten (fern) nach vorne (nah).
  // wellen: [Zacken pro Bildbreite (ganze Zahl), Staerke 0 bis 1, Verschiebung]
  // tempo: wie schnell die Ebene in Kurven mitzieht.
  horizont: [
    { farbe: '#a7bfda', hoehe: 0.20, tempo: 0.0005, wellen: [[2, 0.50, 0.3], [5, 0.28, 1.2], [11, 0.14, 2.5]] },
    { farbe: '#86b98f', hoehe: 0.11, tempo: 0.0010, wellen: [[3, 0.50, 0.0], [7, 0.30, 1.7], [13, 0.12, 0.4]] },
    { farbe: '#4f9d5b', hoehe: 0.05, tempo: 0.0018, wellen: [[17, 0.45, 0.0], [29, 0.30, 2.1], [41, 0.15, 0.9]] }
  ],
  wolkenTempo: 0.0003,

  // Aussehen der Randobjekte. breite und hoehe in halben Strassenbreiten.
  // Eibrot-Imbisswagen, einmal je Runde (marke.js)
  marke: { objekt: 'eibrotWagen', seite: 0, abstand: 1.3 },
  objekte: {
    eibrotWagen:   { art: 'fels', bild: 'bilder/sommerwald/eibrot-wagen.webp', gross: true, breite: 1.17, hoehe: 1.02, farbe: '#2c6a72', hell: '#f3e6cf', dunkel: '#173f46' },
    eiche:         { art: 'laubbaum', bild: 'bilder/sommerwald/eiche.webp', breite: 1.70, hoehe: 1.75, stamm: '#7b4d2c', krone: '#2f9b47', kroneHell: '#52c065' },
    fichte:        { art: 'tanne', bild: 'bilder/sommerwald/fichte.webp', breite: 1.10, hoehe: 1.80, stamm: '#6d4529', nadeln: '#1e7c55', nadelnHell: '#34a36d' },
    birken:        { art: 'laubbaum', bild: 'bilder/sommerwald/birken.webp', breite: 1.20, hoehe: 1.55, stamm: '#7b4d2c', krone: '#2f9b47', kroneHell: '#52c065' },
    beerenbusch:   { art: 'busch', bild: 'bilder/sommerwald/beerenbusch.webp', breite: 0.80, hoehe: 0.70, farbe: '#3f9d4b', hell: '#5fc06a' },
    farn:          { art: 'busch', bild: 'bilder/sommerwald/farn.webp', breite: 0.70, hoehe: 0.55, farbe: '#3f9d4b', hell: '#5fc06a' },
    sonnenblumen:  { art: 'busch', bild: 'bilder/sommerwald/sonnenblumen.webp', breite: 0.45, hoehe: 0.54, farbe: '#3f9d4b', hell: '#5fc06a' },
    zaun:          { art: 'fels', bild: 'bilder/sommerwald/zaun.webp', einzeln: true, breite: 0.95, hoehe: 0.62, farbe: '#8d8f99', hell: '#b9bcc7', dunkel: '#62646f' },
    pilze:         { art: 'busch', bild: 'bilder/sommerwald/pilze.webp', breite: 0.16, hoehe: 0.17, farbe: '#3f9d4b', hell: '#5fc06a' },
    hirsch:        { art: 'busch', bild: 'bilder/sommerwald/hirsch-bewegt.webp', einzeln: true, breite: 0.24, hoehe: 0.30, schatten: true, schattenFarbe: 'rgba(28,48,16,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 6.5 }, bewegung: { art: 'laufen', von: 1.6, bis: 4.2, schnell: 0.10 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    reh:           { art: 'busch', bild: 'bilder/sommerwald/reh-bewegt.webp', einzeln: true, breite: 0.15, hoehe: 0.17, schatten: true, schattenFarbe: 'rgba(28,48,16,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 7.5 }, bewegung: { art: 'laufen', von: 1.5, bis: 4.0, schnell: 0.09 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    fuchs:         { art: 'busch', bild: 'bilder/sommerwald/fuchs-bewegt.webp', einzeln: true, breite: 0.15, hoehe: 0.076, schatten: true, schattenFarbe: 'rgba(28,48,16,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 13 }, bewegung: { art: 'laufen', von: 1.4, bis: 3.4, schnell: 0.17 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    eichhoernchen: { art: 'busch', bild: 'bilder/sommerwald/eichhoernchen.webp', einzeln: true, breite: 0.08, hoehe: 0.09, farbe: '#3f9d4b', hell: '#5fc06a' },
    hase:          { art: 'busch', bild: 'bilder/sommerwald/hase.webp', einzeln: true, breite: 0.07, hoehe: 0.10, farbe: '#3f9d4b', hell: '#5fc06a' },
    bussard:       { art: 'busch', bild: 'bilder/sommerwald/bussard-bewegt.webp', einzeln: true, breite: 0.30, hoehe: 0.18, blatt: { spalten: 4, bilder: 16, tempo: 14 }, bewegung: { art: 'fliegen', bis: 6.5, schnell: 0.8, hoehe: 1.8 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    hasenlauf:     { art: 'busch', bild: 'bilder/sommerwald/hase-bewegt.webp', einzeln: true, breite: 0.10, hoehe: 0.07, schatten: true, schattenFarbe: 'rgba(28,48,16,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 15 }, bewegung: { art: 'laufen', von: 1.35, bis: 3.0, schnell: 0.32 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    hoernchenlauf: { art: 'busch', bild: 'bilder/sommerwald/eichhorn-bewegt.webp', einzeln: true, breite: 0.08, hoehe: 0.035, schatten: true, schattenFarbe: 'rgba(28,48,16,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 14 }, bewegung: { art: 'laufen', von: 1.35, bis: 2.6, schnell: 0.18 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    heuwagen:      { art: 'busch', bild: 'bilder/sommerwald/wagen-bewegt.webp', einzeln: true, breite: 0.82, hoehe: 0.38, schatten: true, schattenFarbe: 'rgba(28,48,16,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 7 }, bewegung: { art: 'laufen', von: 1.95, bis: 5.0, schnell: 0.13 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    falter:        { art: 'busch', bild: 'bilder/sommerwald/falter-bewegt.webp', einzeln: true, breite: 0.055, hoehe: 0.045, blatt: { spalten: 4, bilder: 8, tempo: 13 }, bewegung: { art: 'laufen', von: 1.3, bis: 2.5, schnell: 0.12, hoehe: 0.34 }, farbe: '#3f9d4b', hell: '#5fc06a' },
    windmuehle:    { art: 'fels', bild: 'bilder/sommerwald/windmuehle.webp', gross: true, breite: 0.74, hoehe: 1.75, fluegel: { bild: 'bilder/sommerwald/windfluegel.webp', x: 0.5, y: 0.16, weit: 1.9, tempo: 0.7 }, farbe: '#8d8f99', hell: '#b9bcc7', dunkel: '#62646f' },
    hochsitz:      { art: 'fels', bild: 'bilder/sommerwald/hochsitz.webp', gross: true, breite: 0.95, hoehe: 1.85, farbe: '#8d8f99', hell: '#b9bcc7', dunkel: '#62646f' },
    baumhaus:      { art: 'laubbaum', bild: 'bilder/sommerwald/baumhaus.webp', gross: true, breite: 2.20, hoehe: 2.20, stamm: '#7b4d2c', krone: '#2f9b47', kroneHell: '#52c065' }
  },

  // Werte wie im Korallenriff
  vielfalt: {
    groesse: [0.8, 1.25],
    gruppe: [0.45, 0.33, 0.22],
    merke: 6,
    blickfangAbstand: 20,
    abschnitt: [30, 70],
    dichten: [
      { schritt: [6, 8], gewicht: 1 },
      { schritt: [4, 6], gewicht: 5 },
      { schritt: [3, 4], gewicht: 4 }
    ],
    gewicht: { eiche: 2, fichte: 2, birken: 2, sonnenblumen: 2, hirsch: 2, reh: 2, heuwagen: 2, hasenlauf: 2 },
    begleiter: { anteil: 0.6, anzahl: [2, 3], groesse: [0.4, 0.7],
                 auch: ['fichte', 'birken', 'zaun'],
                 arten: ['beerenbusch', 'farn', 'pilze', 'sonnenblumen'] },
    reihe: { schritt: [4, 6], abstand: [3.2, 6], groesse: [0.55, 0.85],
             arten: ['eiche', 'fichte', 'birken', 'beerenbusch'] },
    fueller: { schritt: [4, 6], abstand: [1.3, 2.2], groesse: [0.35, 0.6],
               arten: ['farn', 'beerenbusch', 'pilze', 'sonnenblumen'] },
    einblenden: 0.12,
    ausduennen: { anteil: 0.5, ab: 90 },
    mindestBreite: 0.007
  },

  // Die ersten sechs stehen auch auf der Kachel
  rand: [
    { objekt: 'eiche', abstand: [1.5, 4] },
    { objekt: 'fichte', abstand: [1.4, 3.5] },
    { objekt: 'sonnenblumen', abstand: [1.3, 2.8] },
    { objekt: 'birken', abstand: [1.4, 3.5] },
    { objekt: 'hirsch', abstand: [1.6, 4] },
    { objekt: 'beerenbusch', abstand: [1.3, 2.6] },
    { objekt: 'farn', abstand: [1.3, 2.4] },
    { objekt: 'zaun', abstand: [1.35, 2.2] },
    { objekt: 'pilze', abstand: [1.3, 2.3] },
    { objekt: 'reh', abstand: [1.5, 3.5] },
    { objekt: 'fuchs', abstand: [1.4, 3] },
    { objekt: 'eichhoernchen', abstand: [1.35, 2.8] },
    { objekt: 'hase', abstand: [1.3, 2.4] },
    { objekt: 'bussard', abstand: [1.8, 6] },
    { objekt: 'hochsitz', abstand: [1.8, 6] },
    { objekt: 'baumhaus', abstand: [2.2, 7] },
    { objekt: 'heuwagen', abstand: [2.2, 5] },
    { objekt: 'windmuehle', abstand: [2.3, 6] },
    { objekt: 'hasenlauf', abstand: [1.4, 2.6] },
    { objekt: 'hoernchenlauf', abstand: [1.4, 2.4] },
    { objekt: 'falter', abstand: [1.4, 2.4] }
  ],

  // Eigene Fahrzeuge dieser Welt: Gokarts fuer Spieler und Gegner (das graue bekommt die gewaehlte Farbe,
  // Maske = lackierte Stellen), Traktoren als Verkehr. bremse/blinker: Lage als Anteil von Breite und Hoehe.
  fahrzeuge: {
    // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
    salto: { grau: 'bilder/sommerwald/salto-kart-grau.webp', maske: 'bilder/sommerwald/salto-kart-maske.webp', zelle: [428, 554], breiteRuhe: 400, spalten: 6, bilder: 12 },
    kachel: true,     // auch auf der Kachel steht das Gokart
    namen: { y: 0.80, b: 56 },
    fahrer: { offen: true, feld: [125, 17, 385, 232],
      helme: [{ x: 251, y: 63, rx: 54, ry: 48, rand: 26, hals: 112, kipp: 0.28, schub: 5, tief: 6 }],
      arme: { x: 256, y: 152, rx: 88, ry: 34, rand: 42, hoch: 15, schub: 5 } },
    grau: 'bilder/sommerwald/kart-grau.webp',
    maske: 'bilder/sommerwald/kart-maske.webp',
    farbig: ['bilder/sommerwald/kart-rot.webp', 'bilder/sommerwald/kart-blau.webp', 'bilder/sommerwald/kart-gelb.webp'],     // Rot, Blau, Gelb (Gegner)
    bremse: [[-0.40, 0.55, 8], [0.40, 0.55, 8]],
    flammen: { x: 20, y: -16 },
    verkehr: ['bilder/sommerwald/traktor-orange.webp', 'bilder/sommerwald/traktor-gruen.webp'],
    stauchen: 0.86,
    blinker: { x: 0.35, y: 0.45 }
  },

  // Gemalter Feldweg (belag.js); die Farben in "piste" gelten weiter in der Ferne
  belag: { bild: 'bilder/sommerwald/feldweg.webp', breit: 1.3, laenge: 52 },

  // Feldweg statt Asphalt: Spurrillen, Kiesflecken, Grasbueschel am Rand, weisse Leitpfosten
  piste: {
    rille: '#80552f',
    rillen: [-0.42, 0.42],
    rillenBreite: 0.085,
    kante: '#5f4022',
    kies: ['#c59a68', '#b88a58', '#8c623a'],
    bueschel: ['#4f7f2a', '#74a83a'],
    stange: '#f4f4ee', stangenKopf: '#2a2a2a', stangenAbstand: 6
  }
};
