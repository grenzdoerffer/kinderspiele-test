// Landschaft "Roter Planet": Wuestenplanet im Abendlicht aus Bildern (Ordner bilder/planet/, KI-generiert).
// Aufbau wie "Wueste am Abend": umlaufendes Panorama, roter Boden, Rand mit Streuung ("vielfalt", strecke.js),
// eigene Fahrzeuge (Raumschiffe, fahrzeuge.js) und eine leuchtende Metall-Fahrbahn ("piste.neon", zeichnen.js).
// Die harten Hindernisse (fels, stamm) behalten Lage, Breite und Trefferflaeche; sie zeigen je Stelle eines von
// sechs Bildern, mit hohen Stuecken darauf ("aufbau") und gelbem Leuchtrand ("schein"), damit man sie
// auf der dunklen Fahrbahn gut sieht. Die "pfuetze" bleibt das gezeichnete Staubfeld.
// Fehlt ein Bild, zeichnet das Spiel die einfache Form "art" beziehungsweise das Auto.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.planet = {

  name: 'Roter Planet',
  schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
  schild: 'neon',   // Material der Kurvenschilder (schilder.js)

  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#14101f"/><circle cx="10" cy="9" r="1" fill="#fff"/><circle cx="50" cy="8" r="1.2" fill="#fff"/><circle cx="44" cy="20" r="0.9" fill="#fff"/><circle cx="20" cy="22" r="0.9" fill="#fff"/><circle cx="23" cy="17" r="9" fill="#c4682f"/><ellipse cx="23" cy="17" rx="15" ry="3.6" fill="none" stroke="#f1c995" stroke-width="2" transform="rotate(-18 23 17)"/><circle cx="48" cy="12" r="3" fill="#cfc6d8"/><rect x="1" y="36" width="58" height="13" rx="6" fill="#a8442f"/><path d="M34 44l3-13 3 13zM42 44l2-8 3 8z" fill="#ff9ec7" stroke="#7a2b57" stroke-width="1"/>',

  panorama: 'bilder/planet/panorama.webp',
  belag: { bild: 'bilder/planet/piste.webp', breit: 1.15, laenge: 32, von: 6, voll: 18, wisch: 0.45, klar: 1.6 },      // gemalte Metallfahrbahn (belag.js)
  boden: { bild: 'bilder/planet/boden.webp', breit: 1.5, laenge: 60, ohneTunnel: true },        // gemalter Sand links und rechts
  vorschaubild: 'bilder/planet/vorschau.webp',
  kachelbild: 'bilder/planet/kachel.webp',       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)

  hindernisse: {
    arten: {
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart', hoechstens: 0.30,
                 aufbruch: [['bilder/planet/aufbruch-a.webp', 1.35], ['bilder/planet/aufbruch-b.webp', 1.25], ['bilder/planet/aufbruch-c.webp', 1.45]],
                 aufbau: [[['bilder/planet/aderfels.webp', 0.5, 1]],
                          [['bilder/planet/kristallgruppe.webp', 0.5, 0.95]],
                          [['bilder/planet/steinstapel.webp', 0.5, 0.92]],
                          [['bilder/planet/landekapsel.webp', 0.5, 1]]],
                 schein: '#ffe14a', bilder: ['bilder/planet/felsbrocken.webp',
                          'bilder/planet/felsplatten.webp',
                          'bilder/planet/kristallhaufen.webp',
                          'bilder/planet/rumpfteil.webp',
                          'bilder/planet/adergestein.webp',
                          'bilder/planet/truemmerbogen.webp'],
                 farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
      stamm:   { art: 'kristall', breite: 0.85, hoehe: 0.50, treffer: 0.40, wirkung: 'hart', hoechstens: 0.45,
                 aufbruch: [['bilder/planet/aufbruch-breit-a.webp', 1.2], ['bilder/planet/aufbruch-breit-b.webp', 1.2], ['bilder/planet/aufbruch-breit-c.webp', 1.12], ['bilder/planet/aufbruch-breit-d.webp', 1.08]],
                 aufbau: [[['bilder/planet/felsplatten.webp', 0.5, 1], ['bilder/planet/steinstapel.webp', 0.27, 0.3], ['bilder/planet/aderfels.webp', 0.7, 0.36]],
                          [['bilder/planet/kristallhaufen.webp', 0.5, 1], ['bilder/planet/kristallgruppe.webp', 0.28, 0.34], ['bilder/planet/kristallgruppe.webp', 0.72, 0.38]],
                          [['bilder/planet/rumpfteil.webp', 0.5, 1], ['bilder/planet/landekapsel.webp', 0.66, 0.48]],
                          [['bilder/planet/adergestein.webp', 0.5, 1], ['bilder/planet/aderfels.webp', 0.25, 0.34], ['bilder/planet/aderfels.webp', 0.55, 0.28], ['bilder/planet/aderfels.webp', 0.8, 0.32]],
                          [['bilder/planet/truemmerbogen.webp', 0.5, 1], ['bilder/planet/steinstapel.webp', 0.18, 0.28], ['bilder/planet/steinstapel.webp', 0.82, 0.28]],
                          [['bilder/planet/felsbrocken.webp', 0.5, 1], ['bilder/planet/aderfels.webp', 0.5, 0.42], ['bilder/planet/kristallgruppe.webp', 0.17, 0.28], ['bilder/planet/kristallgruppe.webp', 0.83, 0.28]]],
                 schein: '#ffe14a', bilder: ['bilder/planet/felsbrocken.webp',
                          'bilder/planet/felsplatten.webp',
                          'bilder/planet/kristallhaufen.webp',
                          'bilder/planet/rumpfteil.webp',
                          'bilder/planet/adergestein.webp',
                          'bilder/planet/truemmerbogen.webp'],
                 farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
      pfuetze: { art: 'staub',   breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#c9805f', hell: '#f0c4a4', rand: '#7e4733' }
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
  farben: {
    himmelOben: '#363147', himmelMitte: '#985742', himmelUnten: '#985742',
    nebel: '#985742',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#8f4a33', dunkel: '#8d4932' },
    strasse: { hell: '#29303a', dunkel: '#282e39' },
    randstein: { hell: '#151922', dunkel: '#151922' },
    linie: '#7ff4ff',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

  // Sterne im Himmelsbild (feste Verteilung, kein Zufall), Planet mit Ring und Monde
  sternenhimmel: { anzahl: 150, farbe: '#ffffff', groesse: 0.0028 },
  himmelskoerper: [
    { art: 'planet', x: 0.28, y: 0.40, radius: 0.30, farbe: '#d2703a', hell: '#f6b27a', dunkel: '#7a2e1a', ring: '#f2d3a0', ringDunkel: '#b68a5a', neigung: -0.32 },
    { art: 'mond', x: 0.74, y: 0.22, radius: 0.045, farbe: '#d8d0e0', hell: '#ffffff', dunkel: '#8b82a0' },
    { art: 'mond', x: 0.88, y: 0.52, radius: 0.026, farbe: '#9fd0d8', hell: '#e8fdff', dunkel: '#4f8590' }
  ],

  horizont: [
    { farbe: '#6a2a44', hoehe: 0.16, tempo: 0.0005, form: 'berge', wellen: [[2, 0.60, 0.10], [4, 0.40, 0.55], [9, 0.20, 0.3]] },
    { farbe: '#8c3b3c', hoehe: 0.10, tempo: 0.0010, wellen: [[2, 0.50, 0.3], [5, 0.30, 0.8], [11, 0.12, 0.1]] },
    { farbe: '#a0482f', hoehe: 0.05, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  // Leben neben der Strasse und am Horizont (planetleben.js)
  siedlung: {
    folge: ['siedlungA', 'gewaechshausA', 'siedlungB', 'gewaechshausB'],
    faehre: 'containerStart',      // Transportfaehre: landet neben jeder zweiten Siedlung, alle anderen Schiffe nur am Raumhafen
    schritt: [150, 230],
    abstand: { sonst: [2.6, 5.0] },
    // Mittelgrund: grosse Berge und Huegel weit neben der Strasse (strecke 1 = halbe Strassenbreite), sie ziehen langsamer vorbei
    mittelgrund: [
      { objekte: ['mitteHuegel', 'mitteHuegelB'], schritt: [26, 48], abstand: [3.6, 9], groesse: [0.7, 1.25] },
      { objekte: ['mitteTafelberg', 'mitteFelstuerme', 'mitteFelstuermeB'], schritt: [38, 70], abstand: [3.5, 13], groesse: [0.8, 1.3] }
    ],
    bahn: { fels: 'tafelbergBahn', portal: 'tafelbergPortal', wagenBild: 'bilder/planet/zug-wagen.webp', bugHinten: 'bilder/planet/zug-bug-hinten.webp', bugVorn: 'bilder/planet/zug-bug-vorn.webp', traegerBild: 'bilder/planet/bahn-traeger.webp', stelzeBild: 'bilder/planet/bahn-stelze.webp',
      schiene: '#7d7078', unten: '#3a2d38', licht: '#7ff4ff', wagen: '#cdbd9c', dach: '#d9ceb2', scheibe: '#27303f' },
    horizont: {
      // Raumhafen: ort = Stelle im Panorama, tief = so weit liegen die Landeplaetze unter der Horizontlinie, unter = Anteil des Bildes davor
      hafen: { bild: 'bilder/planet/raumhafen.webp', ort: 0.30, hoehe: 0.115, tief: 0.10, unter: 0.10 },
      // platz: Landeplatz im Hafen (Anteil der Hafenbreite), weit: so weit fliegt es davon (Anteil des Panoramas), blick: wohin das Bild zeigt
      schiffe: [{ bild: 'bilder/planet/radstation.webp', art: 'drehen', ort: 0.66, hoehe: 0.105, flug: 0.375, tempo: 0.0012 },
                { objekt: 'raketeStart', schiff: 'rakete', art: 'starten', platz: -0.215, hoehe: 0.050, dauer: 14, pause: 16, versatz: 6 },
                { objekt: 'gartenLandet', schiff: 'garten', art: 'landen', platz: 0.085, hoehe: 0.028, dauer: 16, pause: 18, versatz: 3 },
                { objekt: 'kugelStart', schiff: 'kugel', art: 'abflug', platz: 0.225, weit: 0.36, flug: 0.20, blick: -1, hoehe: 0.028, dauer: 30, pause: 14, versatz: 34 },
                { objekt: 'rochenFliegt', art: 'ankunft', platz: -0.085, weit: -0.44, flug: 0.26, blick: 1, hoehe: 0.018, dauer: 34, pause: 12, versatz: 12 },
                { objekt: 'perlenFliegt', art: 'abflug', platz: 0.30, weit: 0.46, flug: 0.30, blick: 1, hoehe: 0.030, dauer: 44, pause: 16, versatz: 20 }]
    }
  },

  // Lieferfahrzeug von Eibrot Games, einmal je Runde (marke.js)
  marke: { objekt: 'eibrotRover', seite: 0, abstand: 1.35 },
  objekte: {
    eibrotRover: { art: 'fels', bild: 'bilder/planet/eibrot-rover.webp', gross: true, breite: 1.70, hoehe: 1.33, farbe: '#c8b89a', hell: '#e8dcc0', dunkel: '#6a4a3a' },
    raketeStart:    { bild: 'bilder/planet/kupferrakete.webp', gross: true, breite: 1.75, hoehe: 3.28, bewegung: { art: 'starten', schiff: 'rakete', hub: 7 }, art: 'felsnadel', farbe: '#6a5a58', hell: '#c8b0a0', dunkel: '#3a2c30' },
    gartenLandet:   { bild: 'bilder/planet/kugel-garten.webp', gross: true, breite: 2.15, hoehe: 2.43, bewegung: { schiff: 'garten', beginn: 0 }, art: 'fels', farbe: '#6a5a58', hell: '#c8b0a0', dunkel: '#3a2c30' },
    kugelStart:     { bild: 'bilder/planet/kugel-kupfer.webp', gross: true, breite: 2.45, hoehe: 2.54, bewegung: { schiff: 'kugel', beginn: 8.2 }, art: 'fels', farbe: '#6a5a58', hell: '#c8b0a0', dunkel: '#3a2c30' },
    containerStart: { bild: 'bilder/planet/containerfrachter.webp', gross: true, breite: 2.00, hoehe: 0.82, bewegung: { schiff: 'container', beginn: 8.2 }, art: 'fels', farbe: '#6a5a58', hell: '#c8b0a0', dunkel: '#3a2c30' },
    rochenFliegt:   { bild: 'bilder/planet/rochengleiter.webp', gross: true, breite: 3.00, hoehe: 1.50, art: 'fels', farbe: '#6a5a58', hell: '#c8b0a0', dunkel: '#3a2c30' },
    perlenFliegt:   { bild: 'bilder/planet/perlenschiff.webp', gross: true, breite: 3.40, hoehe: 1.55, art: 'fels', farbe: '#6a5a58', hell: '#c8b0a0', dunkel: '#3a2c30' },
    mitteTafelberg: { bild: 'bilder/planet/mitte-tafelberg.webp', gross: true, breite: 16, hoehe: 4.37, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    mitteFelstuerme: { bild: 'bilder/planet/mitte-felstuerme.webp', gross: true, breite: 15, hoehe: 3.70, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    mitteFelstuermeB: { bild: 'bilder/planet/mitte-felstuerme-b.webp', gross: true, breite: 15, hoehe: 2.62, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    mitteHuegel:    { bild: 'bilder/planet/mitte-huegel.webp', gross: true, breite: 8, hoehe: 1.77, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    mitteHuegelB:   { bild: 'bilder/planet/mitte-huegel.webp', gross: true, breite: 10, hoehe: 1.70, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    siedlungA:      { bild: 'bilder/planet/siedlung-a.webp', gross: true, breite: 6.40, hoehe: 1.32, art: 'fels', farbe: '#c8b89a', hell: '#e8dcc0', dunkel: '#6a4a3a' },
    siedlungB:      { bild: 'bilder/planet/siedlung-b.webp', gross: true, breite: 6.40, hoehe: 1.30, art: 'fels', farbe: '#c8b89a', hell: '#e8dcc0', dunkel: '#6a4a3a' },
    gewaechshausA:  { bild: 'bilder/planet/gewaechshaus-a.webp', gross: true, breite: 5.00, hoehe: 1.96, art: 'fels', farbe: '#c8b89a', hell: '#e8dcc0', dunkel: '#6a4a3a' },
    gewaechshausB:  { bild: 'bilder/planet/gewaechshaus-b.webp', gross: true, breite: 5.40, hoehe: 1.66, art: 'fels', farbe: '#c8b89a', hell: '#e8dcc0', dunkel: '#6a4a3a' },
    // Tafelberge an den Enden der Schwebebahn; mitte: Lage des Portals neben der Bildmitte (Anteil der Breite)
    tafelbergPortal: { bild: 'bilder/planet/tafelberg-portal.webp', gross: true, breite: 8.10, hoehe: 3.59, mitte: 0.141, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    tafelbergBahn:  { bild: 'bilder/planet/tafelberg-bahn.webp', gross: true, breite: 8.10, hoehe: 3.59, mitte: 0.141, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    felsnadel:      { bild: 'bilder/planet/felsnadel.webp', breite: 1.10, hoehe: 1.56, art: 'felsnadel', farbe: '#8a4a3a', hell: '#c98a72', dunkel: '#4e2620' },
    kristallgruppe: { bild: 'bilder/planet/kristallgruppe.webp', breite: 0.75, hoehe: 1.10, art: 'kristall', farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
    pilzfels:       { bild: 'bilder/planet/pilzfels.webp', breite: 1.00, hoehe: 1.33, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    dornpflanze:    { bild: 'bilder/planet/dornpflanze.webp', breite: 0.75, hoehe: 0.93, art: 'kristall', farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
    steinstapel:    { bild: 'bilder/planet/steinstapel.webp', breite: 0.60, hoehe: 0.85, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    aderfels:       { bild: 'bilder/planet/aderfels.webp', breite: 0.65, hoehe: 0.87, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    duerrfels:      { bild: 'bilder/planet/windfels.webp', breite: 0.80, hoehe: 1.20, art: 'felsnadel', farbe: '#8a4a3a', hell: '#c98a72', dunkel: '#4e2620' },
    sonde:          { bild: 'bilder/planet/sonde.webp', einzeln: true, breite: 0.65, hoehe: 0.81, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    felsbogen:      { bild: 'bilder/planet/felsbogen.webp', gross: true, breite: 3.20, hoehe: 2.60, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    kristallturm:   { bild: 'bilder/planet/kristallturm.webp', gross: true, breite: 1.15, hoehe: 1.94, art: 'kristall', farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
    landekapsel:    { bild: 'bilder/planet/landekapsel.webp', einzeln: true, breite: 1.20, hoehe: 1.17, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    felsinsel:      { bild: 'bilder/planet/felsinsel.webp', einzeln: true, schweben: 1.40, breite: 1.30, hoehe: 1.17, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    qualle:         { bild: 'bilder/planet/qualle.webp', einzeln: true, schweben: 1.10, breite: 0.65, hoehe: 1.01, art: 'kristall', farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
    schwarm:        { bild: 'bilder/planet/schwarm.webp', einzeln: true, schweben: 2.00, breite: 1.20, hoehe: 1.03, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
    funkturm:       { bild: 'bilder/planet/funkturm.webp', gross: true, breite: 1.30, hoehe: 2.19, art: 'felsnadel', farbe: '#8a4a3a', hell: '#c98a72', dunkel: '#4e2620' },
    rippenbogen:    { bild: 'bilder/planet/rippenbogen.webp', gross: true, breite: 3.00, hoehe: 2.76, art: 'fels', farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' }
  },

  // Werte wie in Korallenriff und Wueste
  vielfalt: {
    groesse: [0.8, 1.25],
    gruppe: [0.45, 0.33, 0.22],
    merke: 6,
    blickfangAbstand: 20,
    abschnitt: [40, 90],
    dichten: [                                  // kleine Gruppen, dazwischen viel freie Flaeche
      { schritt: [40, 60], gewicht: 5 },
      { schritt: [12, 20], gewicht: 4 }
    ],
    gewicht: { felsnadel: 3, pilzfels: 2.5, steinstapel: 2, kristallgruppe: 1.2, duerrfels: 0.7, sonde: 0.4, landekapsel: 0.5, qualle: 0.4, felsinsel: 0.5, schwarm: 0.6, rippenbogen: 0.5, funkturm: 0.6 },
    begleiter: { anteil: 0.6, anzahl: [2, 3], groesse: [0.4, 0.7],
                 auch: ['felsnadel', 'pilzfels', 'kristallgruppe'],
                 arten: ['dornpflanze', 'aderfels', 'kristallgruppe', 'steinstapel'] },
    reihe: { schritt: [16, 30], abstand: [4.5, 11], groesse: [0.8, 1.5], weit: 200,
             arten: ['felsnadel', 'pilzfels', 'steinstapel'] },
    fueller: { schritt: [22, 44], abstand: [1.6, 5], groesse: [0.35, 0.7],
               arten: ['aderfels', 'dornpflanze', 'steinstapel'] },
    einblenden: 0.12, dunst: true,
    ausduennen: { anteil: 0.5, ab: 90 },
    mindestBreite: 0.007
  },

  // Die ersten sechs stehen auch auf der Kachel
  rand: [
    { objekt: 'felsnadel', abstand: [1.8, 6] },
    { objekt: 'kristallgruppe', abstand: [1.6, 5] },
    { objekt: 'pilzfels', abstand: [1.9, 6] },
    { objekt: 'dornpflanze', abstand: [1.5, 4] },
    { objekt: 'steinstapel', abstand: [1.6, 5] },
    { objekt: 'aderfels', abstand: [1.6, 5] },
    { objekt: 'duerrfels', abstand: [1.6, 5] },
    { objekt: 'sonde', abstand: [1.35, 2.8] },
    { objekt: 'felsbogen', abstand: [2.6, 8] },
    { objekt: 'kristallturm', abstand: [1.8, 6] },
    { objekt: 'landekapsel', abstand: [1.7, 4.5] },
    { objekt: 'felsinsel', abstand: [4, 9] },
    { objekt: 'qualle', abstand: [1.6, 4] },
    { objekt: 'schwarm', abstand: [1.8, 7] },
    { objekt: 'funkturm', abstand: [3, 9] },
    { objekt: 'rippenbogen', abstand: [3, 9] }
  ],

  // Raumschiffe statt Autos. Das graue Schiff bekommt die gewaehlte Farbe (Maske = lackierte Stellen).
  // "mischen": Gegner und Verkehr nehmen reihum die fuenf farbigen Schiffe.
  fahrzeuge: {
    namen: { y: 0.64, b: 50 },     // Kennzeichen (zeichnen.js)
    // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
    salto: { grau: 'bilder/planet/salto-schiff-grau.webp', maske: 'bilder/planet/salto-schiff-maske.webp', zelle: [440, 536], breiteRuhe: 400, spalten: 6, bilder: 12 },
    grau: 'bilder/planet/schiff-grau.webp',
    maske: 'bilder/planet/schiff-maske.webp',
    farbig: ['bilder/planet/schiff-rot.webp', 'bilder/planet/schiff-blau.webp', 'bilder/planet/schiff-gelb.webp', 'bilder/planet/schiff-orange.webp', 'bilder/planet/schiff-weiss.webp'],
    verkehr: ['bilder/planet/schiff-rot.webp', 'bilder/planet/schiff-blau.webp', 'bilder/planet/schiff-gelb.webp', 'bilder/planet/schiff-orange.webp', 'bilder/planet/schiff-weiss.webp'],
    mischen: true,
    // Lage der Lampen als Anteil von Fahrzeugbreite (von der Mitte) und -hoehe (von oben)
    bremse: [[-0.178, 0.885, 9], [0.178, 0.885, 9]],
    blinker: { x: 0.40, y: 0.70 },
    stauchen: 0.9,
    schweben: 9,                              // Hoehe ueber der Fahrbahn (Zeicheneinheiten)
    leuchtfleck: 'rgba(90,230,255,0.60)',
    fahrer: { feld: [219, 90, 291, 150],
      helme: [{ x: 255, y: 113, rx: 25, ry: 24, rand: 11, hals: 138, kipp: 0.24, schub: 2 }],
      arme: { x: 255, y: 145, rx: 34, ry: 8, rand: 10, hoch: 4, schub: 0 } },
    neigen: 0.11,                             // Schraeglage beim Lenken (Bogenmass)
    flammen: { x: 18, y: -19 },
    kachel: true                              // Schiff auch auf der Welten-Kachel
  },

  // Leuchtende Metall-Fahrbahn
  piste: {
    neon: {
      links: ['rgba(40,230,255,0.28)', '#8ff6ff'],
      rechts: ['rgba(70,160,255,0.30)', '#a9d4ff'],
      streifen: ['rgba(190,110,255,0.30)', '#e3bcff'],
      marke: ['#38e0ff', '#6fb4ff']
    },
    klar: 1.7,                    // Dunst ueber dem Boden setzt spaeter ein (zeichnen.js)
    kante: '#151922',
    rillen: [],
    rillenBreite: 0
  }
};
