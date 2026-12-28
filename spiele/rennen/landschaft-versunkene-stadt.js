// Landschaft "Versunkene Stadt": Fahrt durch die Strassen einer Ruinenstadt unter Wasser (Bilder: bilder/versunkene-stadt/, KI-generiert).
// Haeuserzeilen und Tore: Feld "gasse" (strecke.js, gasseSetzen). Pflaster: Feld "platten" (zeichnen.js). Tiere: bewegung.js.
// Hintergrund ist ein umlaufendes Panorama, Sand und Strasse in den daraus gemessenen Farben.
// Neben der Strasse 24 Objekte in zufaelliger Mischung ("vielfalt").
// Fehlt ein Bild, zeichnet das Spiel stattdessen die einfachen Formen der Landschaft "Unterwasser"
// (Strahlen, Horizontlinien, "art" der Objekte). Die Hindernisse haben dieselben Schluessel, Trefferflaechen und Regeln.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.versunkenestadt = {

  name: 'Versunkene Stadt',
  schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
  schild: 'stein',   // Material der Kurvenschilder (schilder.js)

  panorama: 'bilder/versunkene-stadt/panorama-ruinen.webp',
  vorschaubild: 'bilder/versunkene-stadt/vorschau-stadt.webp',
  kachelbild: 'bilder/versunkene-stadt/kachel.webp',       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)

  // Kleines Ersatzbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#0d3a52"/><path d="M10 38V22h5v6h5V16h6v22zM34 38l3-12h4l2 6 6-2 3 8z" fill="#06202f"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#26383f"/>',

  hindernisse: {
    arten: {
      fels:    { art: 'korallenblock', bilder: ['bilder/versunkene-stadt/saeulenrest-a.webp', 'bilder/versunkene-stadt/saeulenrest-b.webp'], breite: 0.34, hoehe: 0.36, hoechstens: 0.42, treffer: 0.14, wirkung: 'hart',
                 farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
      // Balken quer auf der Strasse: eins von sieben Bildern je Stelle, Breite und Trefferflaeche wie der Baumstamm der anderen Welten
      stamm:   { art: 'stamm',   hoechstens: 0.30,
                 bilder: ['bilder/versunkene-stadt/baumstamm-a.webp',
                          'bilder/versunkene-stadt/hauswand-a.webp',
                          'bilder/versunkene-stadt/saeule-liegt-a.webp',
                          'bilder/versunkene-stadt/giebel-quer.webp',
                          'bilder/versunkene-stadt/baumstamm-b.webp',
                          'bilder/versunkene-stadt/hauswand-b.webp',
                          'bilder/versunkene-stadt/saeule-liegt-b.webp'],
                 breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f', schnitt: '#c2b294' },
      pfuetze: { art: 'algen',   breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#2f8f74', hell: '#7fe0c4', rand: '#0e3f36', halm: '#aaf0da' }
    },
    ereignisse: [
      { muster: 'einzeln', objekte: ['fels', 'stamm'], gewicht: 5 },
      { muster: 'einzeln', objekte: ['pfuetze'],        gewicht: 3 },
      { muster: 'doppelt', objekte: ['fels'],           gewicht: 2 },
      { muster: 'slalom',  objekte: ['fels', 'stamm'],  gewicht: 1 }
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

  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)
  // Tauchboote statt Autos (landschaft-tauchboote.js)
  fahrzeuge: Rennen.Tauchboote,

  farben: {
    himmelOben: '#8cdacb', himmelMitte: '#316a6c', himmelUnten: '#316a6c',
    nebel: '#316a6c',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#5b8f86', dunkel: '#568a82' },
    strasse: { hell: '#5d7f80', dunkel: '#597b7d' },
    randstein: { hell: '#cfe0cf', dunkel: '#7fa39b' },
    linie: '#cfe0cf',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

  // Pflaster aus grossen Steinplatten: laenge in Teilstuecken, breite und quer = Fugen
  platten: { anzahl: 5, laenge: 3, breite: 0.007, quer: 0.22, fuge: '#456669', toene: ['#668a88', '#557679', '#6c8f8a', '#5f8382'] },

  // Haeuserzeile links und rechts, freie Plaetze, Tore ueber der Strasse (Abstaende in halben Strassenbreiten, Schritte in Teilstuecken)
  gasse: {
    haeuser: ['hausA', 'hausB', 'hausC', 'palast', 'tempel', 'turm', 'arkade'],
    niedrig: ['arkade', 'gartenmauer', 'tempel'],
    abstand: [1.75, 2.15], groesse: [0.92, 1.15],
    schritt: [7, 11], schrittPlatz: [11, 17],
    dicht: [90, 170], platz: [30, 55],
    tor: { objekt: 'stadttor', schritt: [230, 340] }
  },

  stadtUnten: ['hausA', 'palast', 'hausC', 'turm', 'hausB', 'tempel', 'arkade'],      // Haeuser unterhalb der Terrasse (tempelberg.js)
  // Was unten rund um den Tempelberg auf dem Boden liegt, nach Abstand von der Strasse (tempelberg.js)
  stadtBoden: {
    nah: ['statue', 'saeule', 'anemonen', 'tonkruege', 'faecherkoralle', 'saeule', 'leuchtpflanze', 'roehrenkorallen'],
    mitte: ['saeulentruemmer', 'riesenmuschel', 'torbogen', 'faecherkoralle', 'mauertreppe', 'statue', 'gartenmauer', 'felsen', 'anemonen', 'wrack', 'saeulentruemmer', 'anker'],
    weit: ['arkade', 'hausB', 'torbogen', 'felsnadel', 'turm', 'tempel', 'gartenmauer', 'wrack', 'hausC', 'palast']
  },
  // Treppe hinauf zu einer Terrasse und im Bogen um den Tempel herum (tempelberg.js)
  tempelberg: {
    tempel: 'bilder/versunkene-stadt/tempel-kuppel.webp', breite: 6.8,
    saeule: 'bilder/versunkene-stadt/tempel-saeule.webp', schale: 'bilder/versunkene-stadt/tempel-schale.webp', podest: 'bilder/versunkene-stadt/tempel-podest.webp',
    statue: 'bilder/versunkene-stadt/statue.webp', stirnBild: 'bilder/versunkene-stadt/marmor-stirn.webp',
    // gemalter Boden (belag.js): Fahrbahn mit Wellenmosaik, daneben Schachbrett mit Kraken
    bahn: { bild: 'bilder/versunkene-stadt/marmor-bahn.webp', breit: 1.15, laenge: 48, wisch: 0.35, ab: 1, fein: true },
    platz: { bild: 'bilder/versunkene-stadt/marmor-platz.webp', breit: 1.25, laenge: 50, wisch: 0.35, ab: 1, fein: true },
    farben: { stufe: '#b9d3c6', stufeB: '#aecabd', stirn: '#6f9a92', kante: '#e6f3e4', platte: '#a3c2b4', platteB: '#7da79c', bahn: '#80998f', bahnB: '#7a938a', schatten: '#1f4a4c', fugeHell: '#93b5a9', goldDunkel: '#a88738', wange: '#8fb5aa', wangeB: '#7fa69c',
      fuge: '#58807b', gold: '#d9b45a', balken: '#c4dccf', balkenUnten: '#6d948c' }
  },

  // Rueckfall ohne Panorama: Lichtstrahlen und Riffe wie in "Unterwasser"
  strahlen: [
    { x: 0.12, breite: 0.07, schraeg: 0.10 }, { x: 0.52, breite: 0.09, schraeg: 0.12 }, { x: 0.90, breite: 0.07, schraeg: 0.11 }
  ],
  strahlenFarbe: 'rgba(160,230,255,0.14)',

  blasen: { anzahl: 12, farbe: '#bfeaff', alpha: 0.4, groesse: 0.007, tempo: 0.06, wehen: 0.012 },

  // Das Tempo der ersten Ebene gilt auch fuer das Panorama (Anteil seiner Breite je Kurve): langsamer als der Vordergrund
  horizont: [
    { farbe: '#15506e', hoehe: 0.15, tempo: 0.0004, wellen: [[2, 0.55, 0.10], [3, 0.40, 0.55], [7, 0.20, 0.3]] },
    { farbe: '#14475c', hoehe: 0.09, tempo: 0.0010, wellen: [[3, 0.50, 0.3], [6, 0.30, 0.8], [13, 0.15, 0.1]] },
    { farbe: '#143c4a', hoehe: 0.045, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  // Objekte mit "bild": die Hoehe folgt aus dem Bild (hoehe gilt fuer den Rueckfall). "schweben": Abstand ueber dem Boden.
  // Verwittertes Mosaik mit dem Eibrot-Ei, einmal je Runde (marke.js)
  marke: { objekt: 'eibrotMosaik', seite: 0, abstand: 1.4 },
  objekte: {
    eibrotMosaik: {    art: 'korallenblock', bild: 'bilder/versunkene-stadt/eibrot-mosaik.webp', gross: true, breite: 1.85, hoehe: 1.54, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#263342' },
    // Ruinen der Stadt
    hausA: {           art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-haus-a.webp', gross: true, breite: 3.38, hoehe: 3.64, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    hausB: {           art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-haus-b.webp', gross: true, breite: 3.25, hoehe: 3.65, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    hausC: {           art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-haus-c.webp', gross: true, breite: 3.50, hoehe: 3.69, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    palast: {          art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-palast.webp', gross: true, breite: 5.04, hoehe: 2.82, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    tempel: {          art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-tempel.webp', gross: true, breite: 4.32, hoehe: 2.95, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    turm: {            art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-turm.webp', gross: true, breite: 2.12, hoehe: 4.38, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    arkade: {          art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-arkade.webp', gross: true, breite: 4.37, hoehe: 1.69, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    gartenmauer: {     art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-mauer.webp', gross: true, breite: 3.00, hoehe: 0.83, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    stadttor: {        art: 'korallenblock', bild: 'bilder/versunkene-stadt/ruine-tor.webp', gross: true, breite: 7.40, hoehe: 3.23, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    // Tiere, die schwimmen (bewegung.js)
    fischBlau: {       art: 'muschel', bild: 'bilder/versunkene-stadt/fisch-schwimmt.webp', einzeln: true, breite: 0.36, hoehe: 0.22, blatt: { spalten: 4, bilder: 8, tempo: 7 }, bewegung: { art: 'laufen', von: 1.4, bis: 3.4, schnell: 0.45, hoehe: 0.55 }, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    delfin: {          art: 'muschel', bild: 'bilder/versunkene-stadt/delfin-schwimmt.webp', einzeln: true, breite: 0.95, hoehe: 0.55, blatt: { spalten: 5, bilder: 10, tempo: 5 }, bewegung: { art: 'fliegen', bis: 6, schnell: 1.5, hoehe: 1.5 }, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    rochen: {          art: 'muschel', bild: 'bilder/versunkene-stadt/rochen-schwimmt.webp', einzeln: true, breite: 1.10, hoehe: 0.69, blatt: { spalten: 5, bilder: 10, tempo: 5 }, bewegung: { art: 'fliegen', bis: 6, schnell: 0.9, hoehe: 1.8 }, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    qualle: {          art: 'muschel', bild: 'bilder/versunkene-stadt/qualle-treibt.webp', einzeln: true, breite: 0.42, hoehe: 0.60, blatt: { spalten: 5, bilder: 10, tempo: 5 }, bewegung: { art: 'treiben', hoehe: 0.9, hub: 0.25, tempo: 0.7 }, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    schildkroete: {    art: 'muschel', bild: 'bilder/versunkene-stadt/schildkroete-schwimmt.webp', einzeln: true, breite: 0.70, hoehe: 0.34, blatt: { spalten: 5, bilder: 10, tempo: 5 }, bewegung: { art: 'fliegen', bis: 5, schnell: 0.55, hoehe: 1.2 }, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    faecherkoralle: { art: 'koralle', bild: 'bilder/versunkene-stadt/faecherkoralle.webp', breite: 0.80, hoehe: 0.95, bewegung: { art: 'wiegen', staerke: 0.030, tempo: 0.9 }, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    leuchtpflanze:  { art: 'tang',    bild: 'bilder/versunkene-stadt/leuchtpflanze.webp',  breite: 0.70, hoehe: 0.85, bewegung: { art: 'wiegen', staerke: 0.060, tempo: 1.2 }, farbe: '#2aa0c8', hell: '#8fe6ff', dunkel: '#135878' },
    seeigel:        { art: 'muschel', bild: 'bilder/versunkene-stadt/seeigel.webp',        breite: 0.25, hoehe: 0.20, farbe: '#5d3f7a', hell: '#9d7fc0', dunkel: '#2c1c40' },
    fischschwarm:   { art: 'muschel', bild: 'bilder/versunkene-stadt/schwarm-schwimmt.webp', einzeln: true, blatt: { spalten: 4, bilder: 12, tempo: 9 },   breite: 1.20, hoehe: 0.60, bewegung: { art: 'fliegen', bis: 6, schnell: 0.7, hoehe: 1.0 }, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    wrack:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/wrack.webp', gross: true,    breite: 2.60, hoehe: 1.90, farbe: '#4a4f5c', hell: '#7c8494', dunkel: '#23262f' },
    saeule:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/saeule.webp', breite: 0.75, hoehe: 1.05, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    roehrenkorallen: { art: 'koralle', bild: 'bilder/versunkene-stadt/roehrenkorallen.webp', breite: 0.85, hoehe: 0.93, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    faesser:         { art: 'korallenblock', bild: 'bilder/versunkene-stadt/faesser.webp', breite: 0.95, hoehe: 0.78, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    torbogen:        { art: 'korallenblock', bild: 'bilder/versunkene-stadt/torbogen.webp', breite: 3.00, hoehe: 2.79, gross: true, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    anemonen:        { art: 'koralle', bild: 'bilder/versunkene-stadt/anemonen.webp', breite: 0.85, hoehe: 0.75, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    anker:           { art: 'korallenblock', bild: 'bilder/versunkene-stadt/anker.webp', breite: 1.10, hoehe: 1.14, gross: true, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    statue:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/statue.webp', breite: 0.70, hoehe: 1.23, gross: true, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    schatztruhe:     { art: 'korallenblock', bild: 'bilder/versunkene-stadt/schatztruhe.webp', breite: 0.75, hoehe: 0.62, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    riesenmuschel:   { art: 'muschel', bild: 'bilder/versunkene-stadt/riesenmuschel.webp', breite: 1.20, hoehe: 1.08, gross: true, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    felsnadel:       { art: 'korallenblock', bild: 'bilder/versunkene-stadt/felsnadel.webp', breite: 1.30, hoehe: 1.34, gross: true, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    seesterne:       { art: 'muschel', bild: 'bilder/versunkene-stadt/seesterne.webp', breite: 0.40, hoehe: 0.24, farbe: '#c8603a', hell: '#f0a070', dunkel: '#70301c' },
    steuerrad:       { art: 'korallenblock', bild: 'bilder/versunkene-stadt/steuerrad.webp', breite: 0.85, hoehe: 0.79, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    schiffsmast:     { art: 'korallenblock', bild: 'bilder/versunkene-stadt/schiffsmast.webp', breite: 1.60, hoehe: 1.58, gross: true, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    fischernetz:     { art: 'tang', bild: 'bilder/versunkene-stadt/fischernetz.webp', breite: 1.30, hoehe: 1.12, bewegung: { art: 'wiegen', staerke: 0.025, tempo: 0.8 }, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    mauertreppe:     { art: 'korallenblock', bild: 'bilder/versunkene-stadt/mauertreppe.webp', breite: 1.70, hoehe: 1.40, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    tonkruege:       { art: 'korallenblock', bild: 'bilder/versunkene-stadt/tonkruege.webp', breite: 0.85, hoehe: 0.56, farbe: '#a0603c', hell: '#d09468', dunkel: '#542c1a' },
    saeulentruemmer: { art: 'korallenblock', bild: 'bilder/versunkene-stadt/saeulentruemmer.webp', breite: 1.20, hoehe: 0.90, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    felsen:         { art: 'korallenblock', bild: 'bilder/versunkene-stadt/felsbrocken.webp', breite: 1.30, hoehe: 1.30, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' }
  },

  // Abwechslung am Rand (strecke.js, objekteStreuen): "rand" ist der Vorrat, die Reihenfolge ist egal (die ersten sechs stehen
  // auch auf der Kachel). Abstand in halben Strassenbreiten von der Mitte, immer ausserhalb der Fahrbahn.
  vielfalt: {
    groesse: [0.8, 1.25],
    gruppe: [0.65, 0.22, 0.13],        // Anteil 1, 2 oder 3 Stueck derselben Art
    merke: 6,                          // so viele andere, bevor dieselbe Art auf derselben Seite wiederkommt
    blickfangAbstand: 20,              // Teilstuecke zwischen zwei Blickfaengen
    abschnitt: [30, 70],               // Laenge eines Abschnitts gleicher Dichte
    dichten: [                         // Teilstuecke bis zum naechsten Objekt
      { schritt: [10, 14], gewicht: 1 },
      { schritt: [6, 9],  gewicht: 5 },
      { schritt: [5, 7],  gewicht: 2 }
    ],
    // Warme Dinge haeufiger, graue Ruinen seltener (ohne Angabe 1)
    gewicht: { schatztruhe: 1.6, anemonen: 1.6, roehrenkorallen: 1.4, statue: 1.6, saeule: 1.6, leuchtpflanze: 1.6, delfin: 0.8, rochen: 0.8, qualle: 1.6, fischBlau: 1.8 },
    // Kleine Objekte neben einem groesseren (Blickfaenge und die Arten in "auch"); weit = Zeichenweite in Teilstuecken
    begleiter: { anteil: 0.7, anzahl: [2, 4], groesse: [0.45, 0.75], weit: 110,
                 auch: ['saeule', 'schatztruhe', 'faecherkoralle', 'roehrenkorallen'],
                 arten: ['seesterne', 'anemonen', 'roehrenkorallen', 'faesser', 'tonkruege', 'seeigel', 'leuchtpflanze', 'felsen'] },
    // Kleine Fuellobjekte einzeln dazwischen
    fueller: { schritt: [7, 11], abstand: [1.85, 3], groesse: [0.45, 0.7], weit: 70,
               arten: ['seesterne', 'anemonen', 'seeigel', 'leuchtpflanze', 'roehrenkorallen', 'tonkruege'] },
    deckend: 4,
    einblenden: 0.10,                  // nur ganz am Ende der Sichtweite durchsichtig beginnen
    ausduennen: { anteil: 0.4, ab: 120 },   // so viele der kleinen Objekte erst ab dieser Entfernung (Rechenzeit)
    mindestBreite: 0.006               // kleiner als dieser Anteil der Bildbreite: nicht zeichnen
  },

  rand: [
    { objekt: 'delfin', abstand: [2, 4] },
    { objekt: 'fischBlau', abstand: [1.6, 3] },
    { objekt: 'rochen', abstand: [2, 4] },
    { objekt: 'qualle', abstand: [1.4, 2] },
    { objekt: 'schildkroete', abstand: [2, 4] },
    { objekt: 'saeule', abstand: [1.35, 1.6] },
    { objekt: 'roehrenkorallen', abstand: [1.35, 1.7] },
    { objekt: 'faesser', abstand: [1.4, 1.7] },
    { objekt: 'anemonen', abstand: [1.35, 1.7] },
    { objekt: 'anker', abstand: [1.4, 1.7] },
    { objekt: 'faecherkoralle', abstand: [1.35, 1.7] },
    { objekt: 'statue', abstand: [1.4, 1.6] },
    { objekt: 'schatztruhe', abstand: [1.4, 1.7] },
    { objekt: 'leuchtpflanze', abstand: [1.35, 1.6] },
    { objekt: 'riesenmuschel', abstand: [1.4, 1.7] },
    { objekt: 'seesterne', abstand: [1.35, 1.6] },
    { objekt: 'seeigel', abstand: [1.35, 1.6] },
    { objekt: 'steuerrad', abstand: [1.4, 1.7] },
    { objekt: 'fischernetz', abstand: [1.5, 1.8] },
    { objekt: 'fischschwarm', abstand: [2.4, 6] },
    { objekt: 'tonkruege', abstand: [1.35, 1.7] },
    { objekt: 'saeulentruemmer', abstand: [1.45, 1.8] }
  ]
};
