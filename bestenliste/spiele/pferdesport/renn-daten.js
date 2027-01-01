// Auswahl und Bildmaße fürs Galopprennen. Die Werte stammen aus dem Bilderpaket (renn-pferde.json).
// Die Kennungen werden gespeichert und nie geändert; die Wahl ändert nur das Aussehen, nicht das Tempo.
(function (wurzel) {
  'use strict';
  wurzel.RennDaten = {
    zelle: [516, 326], bilder: 16, spalten: 4, pixelJeMeter: 126.1,
    PFERDE: [
      { id: 'brauner', name: 'Brauner', boden: 312, nase: 497 },
      { id: 'rappe', name: 'Rappe', boden: 312, nase: 497 },
      { id: 'schimmel', name: 'Schimmel', boden: 325, nase: 502 },
      { id: 'fuchs', name: 'Fuchs', boden: 322, nase: 501 },
      { id: 'palomino', name: 'Palomino', boden: 313, nase: 501 },
      { id: 'dunkelbrauner', name: 'Dunkelbrauner', boden: 312, nase: 497 }
    ],
    TRIKOTS: [
      { id: 'rot', name: 'Rot', farbe: [123, 18, 24] },
      { id: 'blau', name: 'Blau', farbe: [34, 93, 196] },
      { id: 'gruen', name: 'Grün', farbe: [34, 147, 74] },
      { id: 'gelb', name: 'Gelb', farbe: [250, 211, 34] },
      { id: 'violett', name: 'Violett', farbe: [132, 54, 172] },
      { id: 'orange', name: 'Orange', farbe: [255, 123, 18] }
    ],
    // Sicht aus dem Sattel an einem dieser Orte (renn-sattel.js); "seite" = schräg von oben auf der Rennbahn (renn-bild.js), Kennung nie ändern
    ORTE: [
      { id: 'park', name: 'Rennbahn', bild: 'renn-sattel-fern_park' },
      { id: 'turnier', name: 'Turnier', bild: 'renn-sattel-fern_turnier' },
      { id: 'strand', name: 'Strand', bild: 'renn-sattel-fern_strand' },
      { id: 'winter', name: 'Winter', bild: 'renn-sattel-fern_winter' },
      { id: 'seite', name: 'Von oben', bild: 'renn-oben' },
      { id: 'huegel', name: 'Hügelbahn', bild: 'renn-bahn-huegel', bahn: 'huegel', vorbild: 'Epsom, England' },    // ab hier echter Verlauf aus renn-bahnen.js, auch von schräg oben
      { id: 'dreieck', name: 'Dreiecksbahn', bild: 'renn-bahn-dreieck', bahn: 'dreieck', vorbild: 'Ascot, England' },
      { id: 'parkbahn', name: 'Parkbahn', bild: 'renn-bahn-park', bahn: 'park', vorbild: 'Köln, Deutschland' },
      { id: 'kirsche', name: 'Kirschblütenbahn', bild: 'renn-bahn-kirsche', bahn: 'kirsche', vorbild: 'Tokio, Japan' },
      { id: 'sand', name: 'Sandbahn', bild: 'renn-bahn-sand', bahn: 'sand', vorbild: 'Louisville, USA' }
    ]
  };
})(this);
