// Landschaft "Hochstadt": Nachtfahrt auf einer Hochstrasse durch eine erfundene Zukunftsstadt (Bilder in bilder/hochstadt/, KI-generiert).
// Es gibt keinen Boden ("hochstrasse"): neben der Fahrbahn liegt Glas bis zur glaesernen Leitplanke, darunter geht es in die Tiefe (hochstrasse.js).
// Die Hochhaeuser ("stadt", strecke.js) werden VOR der Strasse gezeichnet, also nie ueber Fahrbahn, Leitplanke oder Kurvenschildern.
// Feld "tunnel": Tunnel mit Einfahrtsbild, Waenden und Decke (tunnel.js).
// Hindernisse haben dieselben Lagen, Breiten und Trefferflaechen wie in "Roter Planet". Fehlt ein Bild, zeichnet das Spiel die Form "art".

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.hochstadt = (function () {
  var O = 'bilder/hochstadt/';
  function bild(n) { return O + n + '.webp'; }
  function hindernis(namen) { return namen.map(function (n) { return [[bild(n), 0.5, 1]]; }); }
  function turm(n, breite, verhaeltnis) { return { bild: bild(n), breite: breite, hoehe: breite * verhaeltnis, art: 'felsnadel', farbe: '#3a4470', hell: '#8a9ad0', dunkel: '#1d2240' }; }
  function ding(n, breite, hoehe, art) { return { bild: bild(n), breite: breite, hoehe: hoehe, art: art || 'fels', farbe: '#3a4470', hell: '#8a9ad0', dunkel: '#1d2240' }; }

  return {

    name: 'Hochstadt',
    schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
    schild: 'neon',   // Material der Kurvenschilder und Rampen

    // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
    symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#1d2547"/><circle cx="42" cy="12" r="6" fill="#e9eefc"/><g fill="#2f3a6a" stroke="#8ff6ff" stroke-width="1"><rect x="6" y="14" width="9" height="32"/><rect x="17" y="6" width="8" height="40"/><rect x="46" y="20" width="9" height="26"/></g><path d="M22 49l7-20h4l9 20z" fill="#10142a"/><path d="M22 49l7-20M42 49l-9-20" stroke="#ff4fd8" stroke-width="2" fill="none"/>',

    panorama: bild('panorama'),
    vorschaubild: bild('vorschau'),
    kachelbild: bild('kachel'),       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)
    tiefe: bild('tiefe'),

    hochstrasse: {
      planke: 1.62,       // Leitplanke (halbe Strassenbreiten von der Mitte); das Auto kommt hoechstens bis 1,56
      streifen: { hell: '#1a2035', dunkel: '#171c30' },      // Standstreifen (nur noch im Tunnel)
      // Glasrand und Glasleitplanke (hochstrasse.js)
      glas: {
        scheibe: 'rgba(150,205,255,0.11)', wand: 'rgba(165,215,255,0.14)', kante: 'rgba(200,232,255,0.45)',
        spiegelung: 'rgba(230,245,255,0.24)', rahmen: '#323d68', traeger: 'rgba(128,146,205,0.95)', glanz: 'rgba(175,196,255,0.75)'
      },
      holm: '#dce8ff',                                       // Handlauf der Leitplanke
      lichter: ['#5ff0ff', '#ff6ad5'],                       // links, rechts
      dunst: 'rgba(36,44,80,0.9)',                           // darin verschwinden die Haeuser nach unten
      // Neonstreifen: [weicher Schein, heller Kern]
      neon: {
        links: ['rgba(60,225,255,0.17)', '#62ecff'], rechts: ['rgba(255,70,200,0.17)', '#ff5ccc'],
        spur: ['rgba(120,180,255,0.16)', '#cfe4ff'], pfeil: 'rgba(130,225,255,0.5)'
      },
      // nasser Asphalt: schmale, sehr durchsichtige Spiegelungen [Lage quer (-1 bis 1), halbe Breite, Farbe]
      spiegel: [[-0.84, 0.07, 'rgba(80,230,255,0.14)'], [-0.45, 0.028, 'rgba(255,110,215,0.11)'],
                [0.18, 0.045, 'rgba(150,180,255,0.09)'], [0.54, 0.022, 'rgba(255,170,90,0.11)'], [0.85, 0.07, 'rgba(255,90,210,0.13)']]
    },

    // Tunnel (tunnel.js). Die Werte links, rechts, oben der Einfahrt nennt tools/bilder-verarbeiten.py tunnel.
    tunnel: {
      form: 'eckig', halb: 1.75, hoch: 1.47, ecke: 0.2,   // Leitplanke liegt bei 1,62, das Auto kommt bis 1,45
      einfahrt: { bild: bild('tunnel-einfahrt'), links: 0.2369, rechts: 0.7471, oben: 0.7105 },
      farben: {
        dunkel: '#0b0d18', fassade: '#1d223a', fuge: '#0e1122', ausfahrt: '#8ff6ff',
        decke: ['#1b2034', '#1e2339'], schraege: ['#242a43', '#272e49'], wand: ['#2c3350', '#303857'], sockel: ['#22263a', '#252a40'],
        cyan: ['#8ff6ff', '#1f7f99'], magenta: ['#ff9be4', '#8a2f78'], orange: ['#ffb45a', '#7a4a2a']
      }
    },

    schlagloch: true,        // Hindernisse liegen flach auf der Strasse (schlagloch.js)
    hindernisse: {
      arten: {
        fels:    { art: 'fels', breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart', hoechstens: 0.30,
                   liegt: 6, bilder: ['schlagloch-a', 'schlagloch-b', 'schlagloch-c', 'schlagloch-d'].map(bild),       // Schlagloecher, flach auf der Strasse (schlagloch.js). liegt: so viele Teilstuecke lang
                   farbe: '#5a6088', hell: '#a8b0dc', dunkel: '#2c3050' },
        stamm:   { art: 'fels', breite: 0.85, hoehe: 0.50, treffer: 0.40, wirkung: 'hart', hoechstens: 0.45,
                   liegt: 9.4, bilder: ['schlagloch-c', 'schlagloch-a', 'schlagloch-d', 'schlagloch-b'].map(bild),
                   farbe: '#c9772f', hell: '#ffd08a', dunkel: '#6a3a14' },
        pfuetze: { art: 'regen', breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen', farbe: '#2a4a86', hell: '#7fb4ff', rand: '#cfe6ff' }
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

    farben: {
      himmelOben: '#1d2b47', himmelMitte: '#3c415b', himmelUnten: '#3c415b',
      nebel: '#3c415b',
      wolke: '#d6fbff', wolkenAlpha: 0.04,
      gras: { hell: '#1a2035', dunkel: '#171c30' },
      strasse: { hell: '#1d2031', dunkel: '#1a1d2c' },
      randstein: { hell: '#2b3254', dunkel: '#202640' },   // dunkle Asphaltkante unter dem Neon
      linie: '#eef2ff',
      ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
    },

    horizont: [{ farbe: '#2a3054', hoehe: 0.02, tempo: 0.0006, wellen: [[2, 0.5, 0.1]] }],
    wolkenTempo: 0.0003,

    // Leben am Himmel (himmelsleben.js): Luftschiffe am Horizont, Gleiter ueber der Strasse, Taxis kreuzen
    himmel: [
      { bild: 'bilder/hochstadt/zeppelin.webp', ort: 0.18, hoch: 0.36, gross: 0.050, tempo: -0.0040, hub: 0.008, links: true },
      { bild: 'bilder/hochstadt/zeppelin.webp', ort: 0.70, hoch: 0.27, gross: 0.026, tempo: 0.0028, hub: 0.005, links: true }
    ],
    luftverkehr: {
      querAlle: 150,
      spuren: [
        { bild: 'bilder/hochstadt/gleiter-heck.webp', versatz: 1.25, hoch: 1.75, breite: 0.46, tempo: 104, folge: 71 },
        { bild: 'bilder/hochstadt/gleiter-front.webp', versatz: -1.25, hoch: 1.95, breite: 0.44, tempo: -46, folge: 83 }
      ],
      quer: [{ bild: 'bilder/hochstadt/flugtaxi.webp', breite: 0.62, hoch: 2.5, schnell: 2.6 }, { bild: 'bilder/hochstadt/flugtaxi.webp', breite: 0.62, hoch: 1.7, schnell: 1.9 }]
    },

    // Die Stadt neben der Hochstrasse (strecke.js, stadtSetzen). Abstaende in halben Strassenbreiten ab der Mitte (Innenkante).
    stadt: {
      tiefe: 1.8,      // so weit unter der Fahrbahn beginnen die Haeuser (die Eingaenge sind abgeschnitten)
      tuerme: ['turmGlas', 'turmStufen', 'turmDreh', 'turmRund', 'turmNeon', 'turmSpitze', 'turmBalkon', 'turmRing', 'turmWuerfel', 'turmSegel'],
      nah:  { abstand: [2.0, 3.4], groesse: [1.25, 1.75], schritt: [9, 14] },
      fern: { abstand: [5.5, 11], groesse: [0.9, 1.5], schritt: [11, 18] },
      dach: { arten: ['wassertank', 'mast'], abstand: [1.9, 3.2], tiefe: 0.5, schritt: [30, 60] },
      luft: { arten: ['drohne', 'luftschiff'], abstand: [2.2, 6], hoehe: { drohne: [0.6, 1.5], luftschiff: [2.0, 3.6] }, schritt: [110, 220] },
      dicht: [90, 170], offen: [60, 110]       // Laenge der Haeuserschluchten und der freien Stellen (Teilstuecke)
    },

    objekte: {
      turmGlas:    turm('turm-glas', 1.15, 3.37),
      turmStufen:  turm('turm-stufen', 1.7, 1.87),
      turmDreh:    turm('turm-dreh', 1.3, 2.96),
      turmRund:    turm('turm-rund', 1.3, 2.74),
      turmNeon:    turm('turm-neon', 1.35, 2.36),
      turmSpitze:  turm('turm-spitze', 0.9, 4.44),
      turmBalkon:  turm('turm-balkon', 1.7, 2.15),
      turmRing:    turm('turm-ring', 1.5, 2.43),
      turmWuerfel: turm('turm-wuerfel', 1.3, 2.76),
      turmSegel:   turm('turm-segel', 1.35, 2.44),
      wassertank:  ding('wassertank', 0.55, 0.98),
      mast:        ding('mast', 0.42, 1.83, 'felsnadel'),
      drohne:      ding('drohne', 0.45, 0.33),
      luftschiff:  ding('luftschiff', 1.6, 0.91),
      lichtsaeule:   ding('lichtsaeule', 0.15, 0.59),
      neontafel:     ding('neontafel', 0.22, 0.73),
      technikkasten: ding('technikkasten', 0.24, 0.37)
    },

    // Klein direkt an der Leitplanke (Innenkante knapp dahinter)
    vielfalt: {
      groesse: [0.9, 1.1], gruppe: [1, 0, 0], merke: 2, blickfangAbstand: 20, abschnitt: [40, 80],
      dichten: [{ schritt: [10, 14], gewicht: 1 }, { schritt: [16, 24], gewicht: 2 }],
      einblenden: 0.15, mindestBreite: 0.004
    },
    rand: [
      { objekt: 'lichtsaeule', abstand: [1.65, 1.7] },
      { objekt: 'neontafel', abstand: [1.65, 1.7] },
      { objekt: 'technikkasten', abstand: [1.65, 1.7] }
    ],

    // Sportwagen: der graue bekommt die gewaehlte Farbe (Maske = lackierte Stellen). Gegner rot, blau, gelb; Verkehr Bus und Lieferwagen.
    fahrzeuge: {
      namen: { y: 0.66, b: 50 },     // Kennzeichen (zeichnen.js)
      // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
      salto: { grau: bild('salto-auto-grau'), maske: bild('salto-auto-maske'), zelle: [418, 650], breiteRuhe: 400, spalten: 6, bilder: 12 },
      grau: bild('auto-grau'),
      maske: bild('auto-maske'),
      farbig: [bild('auto-rot'), bild('auto-blau'), bild('auto-gelb')],
      verkehr: [bild('bus'), bild('lieferwagen')],
      marke: { bild: bild('lieferwagen-eibrot'), wie: 1 },      // ein Wagen je Runde (marke.js)
      mischen: true,
      stauchen: 0.9,
      leuchtfleck: 'rgba(90,220,255,0.45)',      // Schein der Elektropads auf der Strasse
      // Lage der Lampen als Anteil von Fahrzeugbreite (von der Mitte) und -hoehe (von oben)
      bremse: [[-0.30, 0.45, 7], [0.30, 0.45, 7]],
      blinker: [{ x: 0.38, y: 0.60 }, { x: 0.38, y: 0.53 }],
      neigen: 0.045,
      fahrer: { feld: [201, 33, 312, 81], helme: [{ x: 231, y: 63, rx: 24, ry: 24, rand: 10, hals: 86, kipp: 0.2, schub: 3 }] },
      flammen: { x: 9, y: -10 },
      kachel: true
    }
  };
})();
