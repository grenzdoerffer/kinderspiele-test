// Landschaft "Wueste am Abend": Sandwueste mit grossen Duenen, Oasen, Zelten und Kamelen (Bilder in bilder/wueste/, KI-generiert).
// Umlaufendes Panorama, Sandboden, Rand mit Streuung ("vielfalt", strecke.js), eigene Fahrzeuge (fahrzeuge.js), Sandpiste
// ("piste", zeichnen.js), Bewegung (bewegung.js: Wind, laufende Kamele, Falken, Steppenlaeufer, wehender Sand) und eine alte
// unterirdische Wasserleitung als Tunnel (hoehlen.js). Die harten Hindernisse (fels, kaktus) behalten Lage und Trefferflaeche
// und zeigen je Stelle eines ihrer Bilder; der Name "kaktus" ist nur noch der Name der Art.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.wueste = {

  name: 'Wüste am Abend',
  schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
  schild: 'blech',   // Material der Kurvenschilder (schilder.js)

  fein: true,       // feinere Zeichenbreite (spiel.js, BREITEN)
  panorama: 'bilder/wueste/panorama-duenen.webp',
  vorschaubild: 'bilder/wueste/vorschau-duenen.webp',
  kachelbild: 'bilder/wueste/kachel.webp',       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#f4a261"/><circle cx="46" cy="30" r="9" fill="#ffd166"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#d98c4a"/><rect x="26" y="12" width="9" height="30" rx="4.5" fill="#2e7d4f"/><path d="M26 28h-6a3 3 0 0 1-3-3v-7" stroke="#2e7d4f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M35 24h6a3 3 0 0 0 3-3v-5" stroke="#2e7d4f" stroke-width="5" fill="none" stroke-linecap="round"/>',


  hindernisse: {
    arten: {
      // beide harten Hindernisse zeigen eins von sechs Bildern je Stelle (nicht hoeher als "hoechstens")
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart', hoechstens: 0.34,
                 bilder: ['bilder/wueste/sandfels-a.webp',
                          'bilder/wueste/sandwehe-a.webp',
                          'bilder/wueste/sandfels-b.webp',
                          'bilder/wueste/sandwehe-b.webp'],
                 farbe: '#c79a5e', hell: '#ecc98f', dunkel: '#8a5f33' },
      kaktus:  { art: 'kaktus',  breite: 0.30, hoehe: 0.30, treffer: 0.14, wirkung: 'hart', hoechstens: 0.34,
                 bilder: ['bilder/wueste/steppenlaeufer.webp',
                          'bilder/wueste/kruege.webp',
                          'bilder/wueste/steppenlaeufer.webp',
                          'bilder/wueste/sandwehe-b.webp'],
                 rollt: { 'bilder/wueste/steppenlaeufer.webp': 0.9 },     // rollt aus der Ferne herein und liegt dann still
                 farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
      pfuetze: { art: 'oelfleck', breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#241d2c', hell: '#4d4060', rand: '#120e18' }
    },
    ereignisse: [
      { muster: 'einzeln', objekte: ['fels', 'kaktus'], gewicht: 5 },
      { muster: 'einzeln', objekte: ['pfuetze'],         gewicht: 3 },
      { muster: 'doppelt', objekte: ['fels'],            gewicht: 2 },
      { muster: 'slalom',  objekte: ['fels', 'kaktus'],  gewicht: 1 }
    ],
    regeln: {
      maxKurve: 2.2, kurveUmkreis: 10, sichtVorher: 60, freiNachStart: 40, freiVorStart: 24
    }
  },

  sterne: {
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#c4600a' },
    muster: [
      { name: 'reihe',    anzahl: 7, abstand: 3, gewicht: 3 },
      { name: 'bogen',    anzahl: 9, abstand: 3, gewicht: 3 },
      { name: 'zickzack', anzahl: 8, abstand: 3, gewicht: 2 }
    ],
    musterAbstand: 28,
    beiHindernis: 0.2
  },

  // GEMESSEN (aus panorama-duenen.webp)
  farben: {
    himmelOben: '#c2ccbf', himmelMitte: '#e5cbad', himmelUnten: '#e5cbad',
    nebel: '#d9965a',
    wolke: '#fff2dc', wolkenAlpha: 0.04,
    gras: { hell: '#e0a263', dunkel: '#da9a5a' },
    strasse: { hell: '#a97450', dunkel: '#a16d4a' },
    randstein: { hell: '#fff0cc', dunkel: '#6e3f30' },
    linie: '#d4a67c',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN
  // Tiefstehende Sonne am Horizont (x: Lage in der Bildbreite, hoehe/radius in Bildhoehe)
  sonne: { x: 0.64, hoehe: 0.05, radius: 0.10, farbe: '#fff4c8', rand: '#ffc070', glut: 'rgba(255,170,90,0.55)' },

  // form 'tafel': Tafelberge mit steilen Kanten (stufen); ohne form: weiche Duenen
  horizont: [
    { farbe: '#a0608c', hoehe: 0.17, tempo: 0.0005, form: 'tafel', stufen: 4, wellen: [[2, 0.60, 0.10], [3, 0.40, 0.55], [7, 0.15, 0.3]] },
    { farbe: '#d68a5c', hoehe: 0.10, tempo: 0.0010, wellen: [[2, 0.50, 0.3], [5, 0.30, 0.8], [11, 0.12, 0.1]] },
    { farbe: '#d9a05f', hoehe: 0.05, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  // Sand, der in Fahnen ueber den Boden weht (bewegung.js)
  sandwind: { farbe: '#ffe6bd', anzahl: 30, tempo: 0.42, deckung: [0.16, 0.12, 0.08] },
  // Karawane und Voegel am Horizont; ort und tempo als Anteil der Panoramabreite, hoehe und tief als Anteil der Bildhoehe
  horizontLeben: {
    // "kamm": Linie des grossen Duenenkamms im Panorama [Stelle, Hoehe] (Anteile des Bildes); die Fuesse stehen genau darauf
    karawane: { objekt: 'kamel', anzahl: 6, tempo: 0.003, hoehe: 0.0095,
      kamm: [[0.22, 0.668], [0.24, 0.662], [0.27, 0.666], [0.30, 0.676], [0.33, 0.672], [0.36, 0.705], [0.40, 0.719], [0.44, 0.746], [0.49, 0.770], [0.54, 0.789], [0.60, 0.811], [0.66, 0.826], [0.72, 0.836], [0.78, 0.840], [0.85, 0.832], [0.92, 0.814], [0.97, 0.793]] },
    voegel: { anzahl: 6, ort: 0.45, tempo: 0.004, farbe: 'rgba(70,45,40,0.75)' }
  },

  // bewegung und blatt: siehe bewegung.js. Entfernungen und Hoehen in halben Strassenbreiten, schnell = je Sekunde
  // Alter Gedenkstein mit dem Eibrot-Ei, einmal je Runde (marke.js)
  marke: { objekt: 'eibrotStein', seite: 0, abstand: 1.35 },
  objekte: {
    eibrotStein: { art: 'fels', bild: 'bilder/wueste/eibrot-stein.webp', gross: true, breite: 0.80, hoehe: 1.81, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    dattelpalme:    { art: 'kaktus', bild: 'bilder/wueste/dattelpalme.webp', gross: true, breite: 1.15, hoehe: 1.90, bewegung: { art: 'wiegen', staerke: 0.030, tempo: 1.3 }, farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
    dattelpalme2:   { art: 'kaktus', bild: 'bilder/wueste/dattelpalme-b.webp', breite: 0.94, hoehe: 1.50, bewegung: { art: 'wiegen', staerke: 0.035, tempo: 1.5 }, farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
    akazie:         { art: 'busch', bild: 'bilder/wueste/akazie.webp', breite: 1.19, hoehe: 0.91, bewegung: { art: 'wiegen', staerke: 0.022, tempo: 1.1 }, farbe: '#5c8a3c', hell: '#8fd36f' },
    duene:          { art: 'fels', bild: 'bilder/wueste/duene-a.webp', gross: true, breite: 5.60, hoehe: 2.05, farbe: '#e0a263', hell: '#f3c98c', dunkel: '#b96f3c' },
    duene2:         { art: 'fels', bild: 'bilder/wueste/duene-b.webp', gross: true, breite: 4.60, hoehe: 1.75, farbe: '#e0a263', hell: '#f3c98c', dunkel: '#b96f3c' },
    sandfels:       { art: 'fels', bild: 'bilder/wueste/sandfels-b.webp', breite: 0.95, hoehe: 0.45, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    felsnase:       { art: 'fels', bild: 'bilder/wueste/felsnase.webp', gross: true, breite: 1.45, hoehe: 2.04, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    felsnase2:      { art: 'fels', bild: 'bilder/wueste/felsnase-b.webp', gross: true, breite: 1.10, hoehe: 1.53, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    zelt:           { art: 'fels', bild: 'bilder/wueste/zelt.webp', gross: true, breite: 1.20, hoehe: 0.49, farbe: '#6b4a34', hell: '#ecd9b8', dunkel: '#3f2a1e' },
    lehmturm:       { art: 'fels', bild: 'bilder/wueste/lehmturm.webp', gross: true, breite: 1.90, hoehe: 1.73, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    brunnen:        { art: 'fels', bild: 'bilder/wueste/brunnen.webp', gross: true, breite: 0.45, hoehe: 0.42, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    saeulen:        { art: 'fels', bild: 'bilder/wueste/saeulen.webp', gross: true, breite: 1.75, hoehe: 2.26, farbe: '#d8b888', hell: '#f3dcb4', dunkel: '#8f6a42' },
    kruege:         { art: 'fels', bild: 'bilder/wueste/kruege.webp', breite: 0.34, hoehe: 0.24, farbe: '#b5603c', hell: '#d98a62', dunkel: '#7a3a22' },
    agave:          { art: 'busch', bild: 'bilder/wueste/agave.webp', breite: 0.55, hoehe: 0.43, farbe: '#a3935a', hell: '#cdbf80' },
    dornbusch:      { art: 'busch', bild: 'bilder/wueste/dornbusch.webp', breite: 0.65, hoehe: 0.48, bewegung: { art: 'wiegen', staerke: 0.05, tempo: 2.1 }, farbe: '#a3935a', hell: '#cdbf80' },
    trockengras:    { art: 'busch', bild: 'bilder/wueste/trockengras.webp', breite: 0.50, hoehe: 0.46, bewegung: { art: 'wiegen', staerke: 0.09, tempo: 2.6 }, farbe: '#a3935a', hell: '#cdbf80' },
    lehmmauer:      { art: 'fels', bild: 'bilder/wueste/lehmmauer.webp', gross: true, breite: 1.30, hoehe: 1.17, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    kamel:          { art: 'busch', bild: 'bilder/wueste/kamel-laeuft.webp', breite: 0.37, hoehe: 0.28, schatten: 0.18, blatt: { spalten: 4, bilder: 12, tempo: 9 }, bewegung: { art: 'laufen', von: 1.9, bis: 5.0, schnell: 0.20 }, farbe: '#a3935a', hell: '#cdbf80' },
    falke:          { art: 'busch', bild: 'bilder/wueste/falke-fliegt.webp', einzeln: true, breite: 0.28, hoehe: 0.30, blatt: { spalten: 5, bilder: 10, tempo: 11 }, bewegung: { art: 'fliegen', bis: 6.5, schnell: 1.5, hoehe: 1.9 }, farbe: '#a3935a', hell: '#cdbf80' },
    steppenlaeufer: { art: 'busch', bild: 'bilder/wueste/steppenlaeufer.webp', einzeln: true, breite: 0.20, hoehe: 0.20, schatten: true, bewegung: { art: 'rollen', von: 1.6, bis: 5.5, schnell: 0.9, dreh: 6.5, huepfen: 0.10 }, farbe: '#a3935a', hell: '#cdbf80' },
    fennek:         { art: 'busch', bild: 'bilder/wueste/fennek.webp', einzeln: true, breite: 0.10, hoehe: 0.11, farbe: '#a3935a', hell: '#cdbf80' },
    eidechse:       { art: 'fels', bild: 'bilder/wueste/eidechse.webp', einzeln: true, breite: 0.11, hoehe: 0.09, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    erdmaennchen:   { art: 'busch', bild: 'bilder/wueste/erdmaennchen.webp', einzeln: true, breite: 0.09, hoehe: 0.10, farbe: '#a3935a', hell: '#cdbf80' }
  },

  vielfalt: {
    groesse: [0.8, 1.25],
    gruppe: [0.45, 0.33, 0.22],
    merke: 6,
    blickfangAbstand: 12,
    abschnitt: [30, 70],
    dichten: [
      { schritt: [7, 10], gewicht: 2 },
      { schritt: [5, 7], gewicht: 5 },
      { schritt: [3, 5], gewicht: 3 }
    ],
    gewicht: { duene: 7, duene2: 7, dattelpalme2: 2, kamel: 6, steppenlaeufer: 3, falke: 1, sandfels: 2 },
    begleiter: { anteil: 0.6, anzahl: [2, 3], groesse: [0.5, 0.8],
                 auch: ['dattelpalme2', 'akazie', 'sandfels'],
                 arten: ['trockengras', 'agave', 'dornbusch', 'kruege'] },
    reihe: { schritt: [9, 15], abstand: [3.6, 7], groesse: [0.7, 1.1],
             arten: ['duene', 'duene2', 'dattelpalme2', 'duene', 'akazie'] },
    fueller: { schritt: [5, 8], abstand: [1.3, 2.2], groesse: [0.4, 0.7],
               arten: ['trockengras', 'dornbusch', 'sandfels', 'agave'] },
    einblenden: 0.08,
    deckend: 6,
    ausduennen: { anteil: 0.5, ab: 90 },
    mindestBreite: 0.007
  },

  // Die ersten sechs stehen auch auf der Kachel
  rand: [
    { objekt: 'dattelpalme', abstand: [1.5, 3.5] },
    { objekt: 'zelt', abstand: [1.6, 3.5] },
    { objekt: 'sandfels', abstand: [1.4, 3] },
    { objekt: 'dattelpalme2', abstand: [1.5, 3.5] },
    { objekt: 'brunnen', abstand: [1.5, 2.6] },
    { objekt: 'akazie', abstand: [1.5, 4] },
    { objekt: 'duene', abstand: [1.7, 4] },
    { objekt: 'duene2', abstand: [1.6, 3.5] },
    { objekt: 'kamel', abstand: [1.9, 3.5] },
    { objekt: 'falke', abstand: [1.8, 5] },
    { objekt: 'steppenlaeufer', abstand: [1.6, 3.5] },
    { objekt: 'trockengras', abstand: [1.3, 2.6] },
    { objekt: 'dornbusch', abstand: [1.4, 3.5] },
    { objekt: 'felsnase', abstand: [1.8, 6] },
    { objekt: 'felsnase2', abstand: [1.6, 5] },
    { objekt: 'saeulen', abstand: [1.6, 4] },
    { objekt: 'lehmturm', abstand: [2.0, 6] },
    { objekt: 'lehmmauer', abstand: [1.8, 5] },
    { objekt: 'kruege', abstand: [1.3, 2.4] },
    { objekt: 'fennek', abstand: [1.3, 2.4] },
    { objekt: 'erdmaennchen', abstand: [1.35, 2.6] },
    { objekt: 'eidechse', abstand: [1.4, 2.6] }
  ],

  // Eigene Fahrzeuge dieser Welt. Der graue Buggy bekommt die gewaehlte Farbe (Maske = lackierte Stellen).
  fahrzeuge: {
    namen: { y: 0.49, b: 58 },     // Kennzeichen (zeichnen.js)
    // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
    salto: { grau: 'bilder/wueste/salto-buggy-grau.webp', maske: 'bilder/wueste/salto-buggy-maske.webp', zelle: [414, 530], breiteRuhe: 400, spalten: 6, bilder: 12 },
    kachel: true,     // auch auf der Kachel steht der Buggy
    fahrer: { feld: [225, 28, 375, 166],
      helme: [{ x: 335, y: 69, rx: 32, ry: 33, rand: 8, hals: 102, kipp: 0.2, schub: 2 }],
      arme: { x: 335, y: 126, rx: 40, ry: 14, rand: 20, hoch: 6, schub: 2 } },
    grau: 'bilder/wueste/buggy-grau.webp',
    maske: 'bilder/wueste/buggy-maske.webp',
    farbig: ['bilder/wueste/buggy-rot.webp', 'bilder/wueste/buggy-blau.webp', 'bilder/wueste/buggy-gelb.webp'],     // Rot, Blau, Gelb (Gegner)
    verkehr: ['bilder/wueste/laster-sand.webp', 'bilder/wueste/laster-rost.webp'],
    // Lage der Lampen als Anteil von Fahrzeugbreite (von der Mitte) und -hoehe (von oben)
    bremse: [[-0.31, 0.43, 7], [0.31, 0.43, 7]],
    flammen: { x: 14, y: -28 },
    blinker: { x: 0.41, y: 0.43 },
    stauchen: 0.9
  },

  // Sandpiste: festgefahrener Sand mit hellen Reifenspuren, dunkle Randlinie, helle und dunkle Randsteine
  piste: {
    rille: '#bd8b63',
    rillen: [-0.70, -0.52, -0.09, 0.09, 0.52, 0.70],
    rillenBreite: 0.035,
    steine: true,
    linie: '#4a281c'
  }
};
