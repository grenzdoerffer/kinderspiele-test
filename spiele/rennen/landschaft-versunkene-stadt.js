// Landschaft "Versunkene Stadt": dunkle Unterwasserwelt aus Bildern (Ordner bilder/versunkene-stadt/, KI-generiert).
// Hintergrund ist ein umlaufendes Panorama, Sand und Strasse in den daraus gemessenen Farben.
// Neben der Strasse 24 Objekte in zufaelliger Mischung ("vielfalt").
// Fehlt ein Bild, zeichnet das Spiel stattdessen die einfachen Formen der Landschaft "Unterwasser"
// (Strahlen, Horizontlinien, "art" der Objekte). Die Hindernisse haben dieselben Schluessel, Trefferflaechen und Regeln.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.versunkenestadt = {

  name: 'Versunkene Stadt',
  schild: 'stein',   // Material der Kurvenschilder (schilder.js)

  panorama: 'bilder/versunkene-stadt/panorama.webp',
  vorschaubild: 'bilder/versunkene-stadt/vorschau.webp',

  // Kleines Ersatzbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#0d3a52"/><path d="M10 38V22h5v6h5V16h6v22zM34 38l3-12h4l2 6 6-2 3 8z" fill="#06202f"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#26383f"/>',

  hindernisse: {
    arten: {
      fels:    { art: 'korallenblock', bild: 'bilder/versunkene-stadt/felsbrocken.webp', breite: 0.34, hoehe: 0.36, treffer: 0.14, wirkung: 'hart',
                 farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
      // Balken quer auf der Strasse: eins von sechs Bildern je Stelle, Breite und Trefferflaeche wie der Baumstamm der anderen Welten
      stamm:   { art: 'stamm',   hoechstens: 0.30,
                 bilder: ['bilder/versunkene-stadt/saeule-quer.webp',
                          'bilder/versunkene-stadt/marmorbalken.webp',
                          'bilder/versunkene-stadt/mast-quer.webp',
                          'bilder/versunkene-stadt/planken.webp',
                          'bilder/versunkene-stadt/gelaender.webp'],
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
    himmelOben: '#1e7590', himmelMitte: '#14313e', himmelUnten: '#14313e',
    nebel: '#14313e',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#34484b', dunkel: '#2b3d41' },
    strasse: { hell: '#1d282a', dunkel: '#192325' },
    randstein: { hell: '#a9afb1', dunkel: '#606d6f' },
    linie: '#bec2c4',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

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
  objekte: {
    faecherkoralle: { art: 'koralle', bild: 'bilder/versunkene-stadt/faecherkoralle.webp', breite: 0.80, hoehe: 0.95, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    leuchtpflanze:  { art: 'tang',    bild: 'bilder/versunkene-stadt/leuchtpflanze.webp',  breite: 0.70, hoehe: 0.85, farbe: '#2aa0c8', hell: '#8fe6ff', dunkel: '#135878' },
    seeigel:        { art: 'muschel', bild: 'bilder/versunkene-stadt/seeigel.webp',        breite: 0.25, hoehe: 0.20, farbe: '#5d3f7a', hell: '#9d7fc0', dunkel: '#2c1c40' },
    fischschwarm:   { art: 'muschel', bild: 'bilder/versunkene-stadt/fischschwarm.webp',   breite: 1.20, hoehe: 0.60, schweben: 0.55, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    wrack:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/wrack.webp', gross: true,    breite: 2.60, hoehe: 1.90, farbe: '#4a4f5c', hell: '#7c8494', dunkel: '#23262f' },
    saeule:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/saeule.webp', breite: 0.75, hoehe: 1.05, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    roehrenkorallen: { art: 'koralle', bild: 'bilder/versunkene-stadt/roehrenkorallen.webp', breite: 0.85, hoehe: 0.93, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    faesser:         { art: 'korallenblock', bild: 'bilder/versunkene-stadt/faesser.webp', breite: 0.95, hoehe: 0.78, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    torbogen:        { art: 'korallenblock', bild: 'bilder/versunkene-stadt/torbogen.webp', breite: 3.00, hoehe: 2.79, gross: true, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    anemonen:        { art: 'koralle', bild: 'bilder/versunkene-stadt/anemonen.webp', breite: 0.85, hoehe: 0.75, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    anker:           { art: 'korallenblock', bild: 'bilder/versunkene-stadt/anker.webp', breite: 1.10, hoehe: 1.14, gross: true, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    schildkroete:    { art: 'muschel', bild: 'bilder/versunkene-stadt/schildkroete.webp', breite: 0.45, hoehe: 0.28, schweben: 0.55, farbe: '#5a8a5c', hell: '#a6c89a', dunkel: '#2c4a32' },
    statue:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/statue.webp', breite: 0.70, hoehe: 1.23, gross: true, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    schatztruhe:     { art: 'korallenblock', bild: 'bilder/versunkene-stadt/schatztruhe.webp', breite: 0.75, hoehe: 0.62, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    riesenmuschel:   { art: 'muschel', bild: 'bilder/versunkene-stadt/riesenmuschel.webp', breite: 1.20, hoehe: 1.08, gross: true, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    felsnadel:       { art: 'korallenblock', bild: 'bilder/versunkene-stadt/felsnadel.webp', breite: 1.30, hoehe: 1.34, gross: true, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
    seesterne:       { art: 'muschel', bild: 'bilder/versunkene-stadt/seesterne.webp', breite: 0.40, hoehe: 0.24, farbe: '#c8603a', hell: '#f0a070', dunkel: '#70301c' },
    steuerrad:       { art: 'korallenblock', bild: 'bilder/versunkene-stadt/steuerrad.webp', breite: 0.85, hoehe: 0.79, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    schiffsmast:     { art: 'korallenblock', bild: 'bilder/versunkene-stadt/schiffsmast.webp', breite: 1.60, hoehe: 1.58, gross: true, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
    fischernetz:     { art: 'tang', bild: 'bilder/versunkene-stadt/fischernetz.webp', breite: 1.30, hoehe: 1.12, farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f' },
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
      { schritt: [6, 8], gewicht: 1 },
      { schritt: [4, 6],  gewicht: 5 },
      { schritt: [3, 4],  gewicht: 4 }
    ],
    // Warme Dinge haeufiger, graue Ruinen seltener (ohne Angabe 1)
    gewicht: { schatztruhe: 2.2, faesser: 2, anemonen: 2.2, roehrenkorallen: 1.8, seesterne: 1.8, tonkruege: 1.8,
               saeule: 0.7, mauertreppe: 0.5, saeulentruemmer: 0.6, felsen: 0.4, felsnadel: 0.7 },
    // Kleine Objekte neben einem groesseren (Blickfaenge und die Arten in "auch"); weit = Zeichenweite in Teilstuecken
    begleiter: { anteil: 0.7, anzahl: [2, 4], groesse: [0.45, 0.75], weit: 110,
                 auch: ['saeule', 'schatztruhe', 'faecherkoralle', 'roehrenkorallen'],
                 arten: ['seesterne', 'anemonen', 'roehrenkorallen', 'faesser', 'tonkruege', 'seeigel', 'leuchtpflanze', 'felsen'] },
    // Zweite Reihe: weiter aussen, kleiner, hinter der vorderen
    reihe: { schritt: [4, 7], abstand: [3, 6], groesse: [0.5, 0.75], weit: 115,
             arten: ['faecherkoralle', 'roehrenkorallen', 'anemonen', 'leuchtpflanze', 'saeule', 'faesser', 'fischernetz', 'felsen'] },
    // Kleine Fuellobjekte einzeln dazwischen
    fueller: { schritt: [7, 11], abstand: [1.85, 3], groesse: [0.45, 0.7], weit: 70,
               arten: ['seesterne', 'anemonen', 'seeigel', 'leuchtpflanze', 'roehrenkorallen', 'tonkruege'] },
    einblenden: 0.12,                  // nur ganz am Ende der Sichtweite durchsichtig beginnen
    ausduennen: { anteil: 0.4, ab: 120 },   // so viele der kleinen Objekte erst ab dieser Entfernung (Rechenzeit)
    mindestBreite: 0.006               // kleiner als dieser Anteil der Bildbreite: nicht zeichnen
  },

  rand: [
    { objekt: 'saeule', abstand: [1.9, 3.6] },
    { objekt: 'roehrenkorallen', abstand: [1.9, 3.4] },
    { objekt: 'faesser', abstand: [1.9, 4.5] },
    { objekt: 'torbogen', abstand: [2.2, 6] },
    { objekt: 'anemonen', abstand: [1.9, 3.4] },
    { objekt: 'anker', abstand: [2, 5] },
    { objekt: 'faecherkoralle', abstand: [1.9, 4] },
    { objekt: 'schildkroete', abstand: [2, 5] },
    { objekt: 'statue', abstand: [2, 4.5] },
    { objekt: 'schatztruhe', abstand: [1.9, 3.6] },
    { objekt: 'leuchtpflanze', abstand: [1.85, 3.2] },
    { objekt: 'riesenmuschel', abstand: [2, 5] },
    { objekt: 'felsnadel', abstand: [2.4, 8] },
    { objekt: 'seesterne', abstand: [1.85, 3.2] },
    { objekt: 'seeigel', abstand: [1.85, 3] },
    { objekt: 'steuerrad', abstand: [1.9, 4] },
    { objekt: 'schiffsmast', abstand: [2.4, 8] },
    { objekt: 'fischernetz', abstand: [2.2, 6] },
    { objekt: 'fischschwarm', abstand: [2.4, 6] },
    { objekt: 'mauertreppe', abstand: [2.6, 9] },
    { objekt: 'tonkruege', abstand: [1.9, 3.8] },
    { objekt: 'saeulentruemmer', abstand: [2.2, 7] },
    { objekt: 'felsen', abstand: [4, 12] },
    { objekt: 'wrack', abstand: [5, 11] }
  ]
};
