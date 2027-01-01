// Landschaft "Winterberge": verschneite Bergwelt aus Bildern (Ordner bilder/winterberge/, KI-generiert).
// Aufbau wie "Korallenriff": umlaufendes Panorama, Schneeboden, Rand mit Streuung ("vielfalt", strecke.js).
// Dazu eigene Fahrzeuge (fahrzeuge.js) und eine Schneepiste ("piste", zeichnen.js). Fehlt ein Bild,
// zeichnet das Spiel die einfache Form "art" beziehungsweise das Auto.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.winterberge = {

  name: 'Winterberge',
  schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
  schild: 'winterholz',   // Material der Kurvenschilder (schilder.js)

  panorama: 'bilder/winterberge/panorama.webp',
  vorschaubild: 'bilder/winterberge/vorschau.webp',
  kachelbild: 'bilder/winterberge/kachel.webp',       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#cfe6f7"/><path d="M3 44L22 12l11 16 8-9 16 25z" fill="#6f87a3"/><path d="M22 12l-7 11 5-3 4 4 4-3z" fill="#fff"/><path d="M41 19l-5 9 4-2 3 3 3-3z" fill="#fff"/><rect x="1" y="42" width="58" height="7" rx="4" fill="#fff"/>',


  hindernisse: {
    arten: {
      fels:    { art: 'eisblock', breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart',
                 bilder: ['bilder/winterberge/eiskristalle.webp'], hoechstens: 0.38,
                 farbe: '#8ccdee', hell: '#e6f8ff', dunkel: '#3f93cb', rand: '#2d74ad' },
      stamm:   { art: 'stamm',
                 // eins von sechs Bildern je Stelle; Breite und Trefferflaeche wie bisher (der Bogen zaehlt ganz)
                 hoechstens: 0.34,
                 bilder: ['bilder/winterberge/schneefelsen.webp',
                          'bilder/winterberge/eisbloecke.webp',
                          'bilder/winterberge/baumstamm.webp',
                          'bilder/winterberge/schneewehe.webp',
                          'bilder/winterberge/eisplatte.webp'],
                 breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#9a6236', hell: '#c08650', dunkel: '#6b4122', schnitt: '#e6c48f' },
      pfuetze: { art: 'eis',      breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#8fd0f2', hell: '#e4f6ff', rand: '#4c98cc' }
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
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#d97a10' },
    muster: [
      { name: 'reihe',    anzahl: 7, abstand: 3, gewicht: 3 },
      { name: 'bogen',    anzahl: 9, abstand: 3, gewicht: 3 },
      { name: 'zickzack', anzahl: 8, abstand: 3, gewicht: 2 }
    ],
    musterAbstand: 28,
    beiHindernis: 0.2
  },

  // Leichter Schneefall (alle Zahlen hier): anzahl Flocken, groesse und wehen als Anteil der Bildhoehe/-breite,
  // tempo = Bildhoehen pro Sekunde, hoehe = bis wohin sie fallen (Anteil der Bildhoehe).
  schnee: { anzahl: 40, farbe: '#ffffff', alpha: 0.8, groesse: 0.026, tempo: 0.16, wehen: 0.02, hoehe: 0.62,
    // Schneefall mit Tiefe (winterleben.js): so viele Flocken in einem Raum vor der Kamera, von nah bis weit; fahrt = wie schnell sie beim Fahren entgegenkommen
    tiefe: 240, nah: 0.7, weit: 7, breit: 5.5, hoch: 5, fall: 0.05, fahrt: 0.045 },
  polarlicht: { bild: 'bilder/winterberge/polarlicht.webp', oben: -0.04, hoch: 0.36, alpha: 0.34 },
  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)
  farben: {
    himmelOben: '#46638f', himmelMitte: '#c2cfe8', himmelUnten: '#c2cfe8',
    nebel: '#c2cfe8',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#dbe6f8', dunkel: '#d0ddf3' },
    strasse: { hell: '#b3c5e4', dunkel: '#acbfe0' },
    randstein: { hell: '#e9f1fd', dunkel: '#dfe9fa' },
    linie: '#8ea4cc',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

  // form 'berge': spitze Gipfel; kappe: Schnee oben (ab = ab welcher Hoehe von 0 bis 1)
  horizont: [
    { farbe: '#a4b9d3', hoehe: 0.26, tempo: 0.0005, form: 'berge', kappe: { farbe: '#ffffff', ab: 0.55 }, wellen: [[2, 0.55, 0.15], [4, 0.35, 0.6], [9, 0.16, 0.2]] },
    { farbe: '#8aa3c4', hoehe: 0.15, tempo: 0.0010, form: 'berge', kappe: { farbe: '#f4f8fd', ab: 0.60 }, wellen: [[3, 0.50, 0.4], [6, 0.34, 0.1], [11, 0.14, 0.7]] },
    { farbe: '#c4d4e6', hoehe: 0.06, tempo: 0.0018, wellen: [[5, 0.45, 0.0], [9, 0.30, 0.6], [17, 0.15, 0.3]] }
  ],
  wolkenTempo: 0.0003,

  // Eisskulptur mit dem Eibrot-Ei, einmal je Runde (marke.js)
  marke: { objekt: 'eibrotEis', seite: 0, abstand: 1.35 },
  objekte: {
    eibrotEis: { art: 'fels', bild: 'bilder/winterberge/eibrot-eis.webp', gross: true, breite: 1.25, hoehe: 1.57, farbe: '#7fb4d8', hell: '#e8f6ff', dunkel: '#3f7fae' },
    fichte:        { art: 'schneetanne', bild: 'bilder/winterberge/fichte.webp', breite: 1.05, hoehe: 1.70, stamm: '#5d4a3c', nadeln: '#2a6a58', nadelnHell: '#3f8f78', schnee: '#f7fbff' },
    fichtengruppe: { art: 'schneetanne', bild: 'bilder/winterberge/fichtengruppe.webp', breite: 1.50, hoehe: 1.50, stamm: '#5d4a3c', nadeln: '#2a6a58', nadelnHell: '#3f8f78', schnee: '#f7fbff' },
    grossefichte:  { art: 'schneetanne', bild: 'bilder/winterberge/grossefichte.webp', gross: true, breite: 1.80, hoehe: 2.15, stamm: '#5d4a3c', nadeln: '#2a6a58', nadelnHell: '#3f8f78', schnee: '#f7fbff' },
    kahlerbaum:    { art: 'schneetanne', bild: 'bilder/winterberge/kahlerbaum.webp', breite: 1.10, hoehe: 1.23, stamm: '#5d4a3c', nadeln: '#2a6a58', nadelnHell: '#3f8f78', schnee: '#f7fbff' },
    eiskristalle:  { art: 'fels', bild: 'bilder/winterberge/eiskristalle.webp', breite: 0.65, hoehe: 0.88, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' },
    schneebusch:   { art: 'busch', bild: 'bilder/winterberge/schneebusch.webp', breite: 0.75, hoehe: 0.55, farbe: '#b3c8de', hell: '#ffffff' },
    schilf:        { art: 'busch', bild: 'bilder/winterberge/schilf.webp', breite: 0.60, hoehe: 0.74, farbe: '#b3c8de', hell: '#ffffff' },
    huette:        { art: 'fels', bild: 'bilder/winterberge/huette.webp', gross: true, breite: 1.45, hoehe: 1.27, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' },
    brennholz:     { art: 'fels', bild: 'bilder/winterberge/brennholz.webp', einzeln: true, breite: 0.85, hoehe: 0.68, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' },
    rentier:       { art: 'busch', bild: 'bilder/winterberge/rentier-bewegt.webp', einzeln: true, breite: 0.24, hoehe: 0.27, schatten: true, schattenFarbe: 'rgba(52,72,120,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 8 }, bewegung: { art: 'laufen', von: 1.6, bis: 4.2, schnell: 0.10 }, farbe: '#b3c8de', hell: '#ffffff' },
    polarfuchs:    { art: 'busch', bild: 'bilder/winterberge/fuchs-bewegt.webp', einzeln: true, breite: 0.20, hoehe: 0.10, schatten: true, schattenFarbe: 'rgba(52,72,120,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 13 }, bewegung: { art: 'laufen', von: 1.4, bis: 3.4, schnell: 0.20 }, farbe: '#b3c8de', hell: '#ffffff' },
    schneehase:    { art: 'busch', bild: 'bilder/winterberge/hase-bewegt.webp', einzeln: true, breite: 0.13, hoehe: 0.09, schatten: true, schattenFarbe: 'rgba(52,72,120,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 14 }, bewegung: { art: 'laufen', von: 1.35, bis: 3.0, schnell: 0.30 }, farbe: '#b3c8de', hell: '#ffffff' },
    adler:         { art: 'busch', bild: 'bilder/winterberge/adler-bewegt.webp', einzeln: true, breite: 0.40, hoehe: 0.28, blatt: { spalten: 4, bilder: 16, tempo: 13 }, bewegung: { art: 'fliegen', bis: 6.5, schnell: 1.0, hoehe: 1.8 }, farbe: '#b3c8de', hell: '#ffffff' },
    schlitten:     { art: 'busch', bild: 'bilder/winterberge/schlitten-bewegt.webp', einzeln: true, breite: 0.95, hoehe: 0.40, schatten: true, schattenFarbe: 'rgba(52,72,120,0.34)', blatt: { spalten: 5, bilder: 10, tempo: 13 }, bewegung: { art: 'laufen', von: 1.9, bis: 4.6, schnell: 0.38 }, farbe: '#b3c8de', hell: '#ffffff' },
    blockhaus:     { art: 'fels', bild: 'bilder/winterberge/blockhaus.webp', gross: true, breite: 1.60, hoehe: 1.04, rauch: { x: 0.405, y: 0.01, wolken: 9, fenster: [[0.275, 0.68, 0.10], [0.68, 0.39, 0.09], [0.735, 0.69, 0.10]] }, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' },
    steinbock:     { art: 'fels', bild: 'bilder/winterberge/steinbock.webp', einzeln: true, breite: 0.18, hoehe: 0.20, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' },
    eisbogen:      { art: 'fels', bild: 'bilder/winterberge/eisbogen.webp', gross: true, breite: 3.00, hoehe: 2.93, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' },
    eishoehle:     { art: 'fels', bild: 'bilder/winterberge/eishoehle.webp', gross: true, breite: 1.90, hoehe: 1.91, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' }
  },

  // Eistunnel (tunnel.js, eistunnel.js). Masse der Einfahrt aus LIESMICH.txt der Bilder; die Oeffnung ist halb so breit
  // wie hoch mal 1,6 (halb 1,75, hoch 2,18), senkrecht bis kaempfer * hoch, darueber eine halbe Ellipse.
  tunnel: {
    form: 'bogen', halb: 1.75, hoch: 2.18, kaempfer: 0.464, klar: 0.45,
    freiDavor: 90,          // so weit vor der Einfahrt keine Randobjekte (sonst staenden Baeume in der Oeffnung)
    sternePruefen: true,
    einfahrt: { bild: 'bilder/winterberge/eisberg-einfahrt.webp', links: 0.3527, rechts: 0.6664, oben: 0.7333 },
    // Waende aus Gletschereis, in der Mitte eine Eishalle (tunnelwand.js)
    gemalt: { aufWand: true, eingelassen: true, imEis: true, wand: 'bilder/winterberge/tunnel-eiswand.webp', kammer: 'bilder/winterberge/tunnel-eishalle.webp', saeule: 'bilder/winterberge/tunnel-eissaeule.webp', laenge: 90, kammerLaenge: 118, versatz: 0.37, saeuleQuer: 2.5, grund: ['#4f9cc4', '#2f6f9c'], licht: 0.62 },
    zapfen: [1, 2, 3, 4, 5].map(function (n) { return 'bilder/winterberge/eiszapfen-' + n + '.webp'; }),
    kristalle: ['bilder/winterberge/eiskristall-lampe.webp'],
    // Urzeittiere im Eis: unbewegte Szenen und Funde (eistunnel.js, umschau.js)
    ordner: 'winterberge', szeneErste: 30, szeneAlle: 45,
    motive: [
      { bild: 'trex', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Raubsaurier', text: 'Der Tyrannosaurus hatte Zähne so lang wie Bananen.' },
      { bild: 'dreihorn', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Dreihorn', text: 'Mit seinen Hörnern konnte sich das Dreihorn gut wehren.' },
      { bild: 'langhals', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Langhals', text: 'Mit dem langen Hals kam er an Blätter hoch oben.' },
      { bild: 'flugsaurier', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Flugsaurier', text: 'Flugsaurier waren keine Vögel. Ihre Flügel waren aus Haut.' },
      { bild: 'raptoren', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Kleine Raubsaurier', text: 'Sie liefen schnell auf zwei Beinen.' },
      { bild: 'mammut', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Mammut', text: 'Das dicke Fell hielt die Mammuts in der Eiszeit warm.' },
      { bild: 'flugzeug', h: 1.85, fuss: 0.12, wandHoch: 1.5, wandUnten: 0.02, streckung: 1.6, name: 'Flugzeug im Eis', text: '1946 musste ein Flugzeug auf einem Gletscher in der Schweiz notlanden. Alle wurden gerettet.' },
      { bild: 'schiff', h: 1.85, fuss: 0.12, wandHoch: 1.4, wandUnten: 0.1, streckung: 1.6, tief: true, name: 'Drachenschiff', text: 'Das ist erfunden. Aber wer weiß, was noch alles im Eis steckt?' },
      { bild: 'kristalle', h: 1.85, fuss: 0.12, wandHoch: 1.35, wandUnten: 0.02, streckung: 1.6, name: 'Kristalle', text: 'Manche Kristalle wachsen viele Tausend Jahre lang.' }
    ],
    szenen: ['trex', 'dreihorn', 'langhals', 'flugsaurier', 'raptoren', 'mammut', 'flugzeug', 'schiff', 'kristalle'].map(function (n) { return 'bilder/winterberge/wand-' + n + '.webp'; }),
    bilder: null,
    farben: {
      dunkel: '#2a2270', fassade: '#8fd4ea', ausfahrt: '#eefaff',
      wand: ['#2b8db8', '#37a3c6', '#2f7fb6', '#4bb6cf', '#2a9cae', '#4597d0'],
      decke: ['#2c6aa8', '#3b78bb', '#3a5ea8', '#4d70bd', '#2d84ab', '#5563b0'],
      kante: '#c9f4ff', boden: '#c3d4f0', fahrbahn: { hell: '#b3c5e4', dunkel: '#acbfe0' }, bogen: ['#7fe6ff', '#e2fbff']
    }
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
    gewicht: { fichte: 3, fichtengruppe: 2, blockhaus: 2, rentier: 2 },
    begleiter: { anteil: 0.6, anzahl: [2, 3], groesse: [0.4, 0.7],
                 auch: ['fichte', 'eiskristalle', 'brennholz'],
                 arten: ['schneebusch', 'fichte', 'eiskristalle', 'schilf'] },
    reihe: { schritt: [4, 6], abstand: [3.2, 6], groesse: [0.55, 0.85],
             arten: ['fichte', 'fichtengruppe', 'kahlerbaum', 'eiskristalle', 'schneebusch'] },
    fueller: { schritt: [4, 6], abstand: [1.3, 2.2], groesse: [0.35, 0.6],
               arten: ['schneebusch', 'eiskristalle', 'schilf', 'fichte'] },
    einblenden: 0.12,
    ausduennen: { anteil: 0.5, ab: 90 },
    mindestBreite: 0.007
  },

  // Die ersten sechs stehen auch auf der Kachel
  rand: [
    { objekt: 'fichte', abstand: [1.35, 3] },
    { objekt: 'eiskristalle', abstand: [1.35, 3] },
    { objekt: 'huette', abstand: [1.8, 5] },
    { objekt: 'brennholz', abstand: [1.4, 3] },
    { objekt: 'rentier', abstand: [1.45, 3.5] },
    { objekt: 'fichtengruppe', abstand: [1.5, 4] },
    { objekt: 'schneebusch', abstand: [1.3, 2.6] },
    { objekt: 'polarfuchs', abstand: [1.35, 2.8] },
    { objekt: 'kahlerbaum', abstand: [1.5, 4] },
    { objekt: 'schilf', abstand: [1.3, 2.6] },
    { objekt: 'schneehase', abstand: [1.3, 2.4] },
    { objekt: 'adler', abstand: [1.8, 6] },
    { objekt: 'schlitten', abstand: [2.2, 5] },
    { objekt: 'blockhaus', abstand: [2.1, 4.5] },
    { objekt: 'steinbock', abstand: [1.6, 4] },
    { objekt: 'eisbogen', abstand: [2.0, 6] },
    { objekt: 'eishoehle', abstand: [2.2, 7] },
    { objekt: 'grossefichte', abstand: [1.8, 6] }
  ],

  // Eigene Fahrzeuge dieser Welt. Das graue Schneemobil bekommt die gewaehlte Farbe (Maske = lackierte Stellen).
  fahrzeuge: {
    namen: { y: 0.85, b: 44 },     // Kennzeichen (zeichnen.js)
    // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
    salto: { grau: 'bilder/winterberge/salto-mobil-grau.webp', maske: 'bilder/winterberge/salto-mobil-maske.webp', zelle: [574, 772], breiteRuhe: 400, spalten: 6, bilder: 12 },
    kachel: true,     // auch auf der Kachel steht das Schneemobil
    fahrer: { feld: [60, 0, 460, 330],
      helme: [{ x: 251, y: 50, rx: 62, ry: 58, rand: 34, hals: 108, kipp: 0.26, schub: 13 }],
      arme: { x: 254, y: 178, rx: 180, ry: 62, rand: 60, hoch: 20, schub: 11 } },
    breite: 83,       // das Bild mit Fahrer ist hoeher: etwas schmaler gezeichnet, damit es nicht hoeher wird als frueher
    bremse: [[0, 0.80, 11]],
    flammen: { x: 22, y: -36 },
    grau: 'bilder/winterberge/mobil-grau.webp',
    maske: 'bilder/winterberge/mobil-maske.webp',
    farbig: ['bilder/winterberge/mobil-rot.webp', 'bilder/winterberge/mobil-blau.webp', 'bilder/winterberge/mobil-gelb.webp'],     // Rot, Blau, Gelb (Gegner)
    verkehr: ['bilder/winterberge/raupe-orange.webp', 'bilder/winterberge/raupe-rot.webp']
  },

  // Schneepiste statt Asphalt: Spurrillen, dunkle Randlinie, orange Stangen
  piste: {
    rille: '#94aad2',
    rillen: [-0.74, -0.56, -0.09, 0.09, 0.56, 0.74],
    rillenBreite: 0.022,
    kante: '#43587f',
    stange: '#ff7a1a', stangenKopf: '#3a2a20', stangenAbstand: 6
  }
};
