// Landschaft "Unterwasser": Meeresboden aus zwei Sandtoenen, Strasse aus dunklem Pflaster, Wasser statt Himmel (mit Lichtstrahlen
// und aufsteigenden Blasen), Korallen, Tang und Muscheln am Rand, Riffe im Dunst am Horizont.
// Gleiche Form wie landschaft-sommerwald.js. Die Schluessel der Hindernisse (fels, stamm, pfuetze) bleiben gleich, damit
// Streckenerzeugung und Regeln unveraendert gelten; "art" bestimmt das Bild:
// Korallenblock statt Fels, Treibholz statt Baumstamm, Algenfleck statt Pfuetze (rutschen).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.unterwasser = {

  name: 'Unterwasser',
  schild: 'tafel',   // Material der Kurvenschilder (schilder.js)

  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#1f86c4"/><path d="M8 1h8l-6 30H1zM28 1h7l-9 34h-5zM46 1h6l-10 28h-5z" fill="#9be8f0" opacity="0.35"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#e6d3a0"/><path d="M14 40c-3-8 0-12-3-18m3 18c1-6 5-8 5-14m-5 14c3-4 8-5 10-9" stroke="#ff7a8a" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M40 42c-2-9 3-14 0-22m0 22c4-5 4-9 9-12" stroke="#3fae6a" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="29" cy="20" r="3" fill="none" stroke="#e8fbff" stroke-width="1.6"/><circle cx="33" cy="10" r="2" fill="none" stroke="#e8fbff" stroke-width="1.4"/>',

  hindernisse: {
    arten: {
      fels:    { art: 'korallenblock', breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart',
                 farbe: '#ff7f8e', hell: '#ffc0c8', dunkel: '#b83a62' },
      stamm:   { art: 'stamm',   breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#8f7658', hell: '#c4ac8c', dunkel: '#4f3d2b', schnitt: '#ecdcba' },
      pfuetze: { art: 'algen',   breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#3aa468', hell: '#98e6a8', rand: '#175c3c', halm: '#c4f5c8' }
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

  // Tauchboote statt Autos (landschaft-tauchboote.js)
  fahrzeuge: Rennen.Tauchboote,

  farben: {
    himmelOben: '#5fe0e0',           // helles Tuerkis oben, nach unten tiefes Blau
    himmelMitte: '#2b9ccf',
    himmelUnten: '#0c4a96',
    nebel: '#1d6eb0',
    wolke: '#d6fbff',
    wolkenAlpha: 0.09,
    gras: { hell: '#e8d9a6', dunkel: '#d8c68e' },          // Sand: zwei Toene
    strasse: { hell: '#4a5a70', dunkel: '#425266' },
    randstein: { hell: '#f2f8f4', dunkel: '#bfe3e0' },
    linie: '#eaf8f5',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  // Helle Lichtstrahlen von oben (Himmelsbild): x = Lage oben, breite = Breite oben, schraeg = seitlicher Versatz unten
  strahlen: [
    { x: 0.12, breite: 0.07, schraeg: 0.10 }, { x: 0.32, breite: 0.05, schraeg: 0.08 }, { x: 0.52, breite: 0.09, schraeg: 0.12 },
    { x: 0.74, breite: 0.05, schraeg: 0.09 }, { x: 0.90, breite: 0.07, schraeg: 0.11 }
  ],
  strahlenFarbe: 'rgba(235,255,255,0.20)',

  // Wenige aufsteigende Blasen, nur links und rechts neben der Strasse
  blasen: { anzahl: 14, farbe: '#eafcff', alpha: 0.6, groesse: 0.008, tempo: 0.07, wehen: 0.012 },

  horizont: [
    { farbe: '#2f7fb8', hoehe: 0.15, tempo: 0.0005, wellen: [[2, 0.55, 0.10], [3, 0.40, 0.55], [7, 0.20, 0.3]] },
    { farbe: '#3b8fa8', hoehe: 0.09, tempo: 0.0010, wellen: [[3, 0.50, 0.3], [6, 0.30, 0.8], [13, 0.15, 0.1]] },
    { farbe: '#4aa3a0', hoehe: 0.045, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  objekte: {
    korallePink:  { art: 'koralle',  breite: 0.80, hoehe: 0.95, farbe: '#ff6f91', hell: '#ffc2d0', dunkel: '#a8335f' },
    koralleOrange:{ art: 'koralle',  breite: 0.65, hoehe: 0.70, farbe: '#ff9d4d', hell: '#ffd9a8', dunkel: '#b25a1f' },
    korallelila:  { art: 'koralle',  breite: 0.90, hoehe: 1.10, farbe: '#a678e0', hell: '#dcc6f7', dunkel: '#5d3a96' },
    tangGross:    { art: 'tang',     breite: 0.70, hoehe: 1.90, farbe: '#38b26a', hell: '#9be8a8', dunkel: '#1c7243' },
    tangKlein:    { art: 'tang',     breite: 0.50, hoehe: 1.00, farbe: '#4cc27e', hell: '#b5f0bb', dunkel: '#23834f' },
    muschel:      { art: 'muschel',  breite: 0.55, hoehe: 0.34, farbe: '#f6c9b8', hell: '#fff0e6', dunkel: '#b9776a' },
    riffblock:    { art: 'korallenblock', breite: 1.50, hoehe: 1.10, farbe: '#7a8fe0', hell: '#c3cdf7', dunkel: '#3d4a96' }
  },

  rand: [
    { objekt: 'korallePink',   schritt: 7,  versatz: 0, abstand: [1.9, 3.4], seiten: 'beide' },
    { objekt: 'tangKlein',     schritt: 5,  versatz: 2, abstand: [1.8, 3.0], seiten: 'beide' },
    { objekt: 'muschel',       schritt: 6,  versatz: 3, abstand: [1.8, 2.8], seiten: 'beide' },
    { objekt: 'koralleOrange', schritt: 9,  versatz: 5, abstand: [2.0, 3.6], seiten: 'beide' },
    { objekt: 'tangGross',     schritt: 8,  versatz: 1, abstand: [3.5, 9],   seiten: 'beide' },
    { objekt: 'korallelila',   schritt: 11, versatz: 4, abstand: [4.5, 11],  seiten: 'beide' },
    { objekt: 'riffblock',     schritt: 29, versatz: 7, abstand: [9, 18],    seiten: 'beide' }
  ]
};
