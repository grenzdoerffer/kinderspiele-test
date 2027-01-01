// Die Tauchboote der drei Unterwasserwelten (Unterwasser, Versunkene Stadt, Korallenriff): keine eigene Landschaft,
// sondern deren gemeinsames Feld "fahrzeuge" (fahrzeuge.js). Muss vor den drei Welten geladen werden.
// Spieler: graues Boot in der gewaehlten Farbe (Maske = lackierte Stellen). Gegner: rot, blau, gelb als fertige Bilder,
// die anderen Farben ebenfalls aus Grau und Maske. Verkehr: Frachter und Forschungsboot.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Tauchboote = {
  // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
  salto: { grau: 'bilder/tauchboote/salto-tauchboot-grau.webp', maske: 'bilder/tauchboote/salto-tauchboot-maske.webp', zelle: [418, 554], breiteRuhe: 400, spalten: 6, bilder: 12 },
  grau: 'bilder/tauchboote/tauchboot-grau.webp',
  maske: 'bilder/tauchboote/tauchboot-maske.webp',
  namen: { y: 0.71, b: 46 },     // Kennzeichen (zeichnen.js)
  farbig: ['bilder/tauchboote/tauchboot-rot.webp', 'bilder/tauchboote/tauchboot-blau.webp', 'bilder/tauchboote/tauchboot-gelb.webp'],
  verkehr: ['bilder/tauchboote/frachter.webp', 'bilder/tauchboote/forschungsboot.webp'],
  mischen: false,
  fahrer: { feld: [175, 40, 345, 190],
    helme: [{ x: 257, y: 80, rx: 38, ry: 32, rand: 20, hals: 112, kipp: 0.24, schub: 3 }],
    arme: { x: 257, y: 140, rx: 52, ry: 24, rand: 24, hoch: 7, schub: 2 } },
  stauchen: 1,
  // Frachter und Forschungsboot sind hoeher als breit: schmaler zeichnen, damit sie nicht mehr verdecken als die Autos
  verkehrBreite: [82, 72],
  // Lage der Lampen als Anteil von Fahrzeugbreite (von der Mitte) und -hoehe (von oben); Blinker je Verkehrsboot
  bremse: [[0, 0.96, 9]],
  blinker: [{ x: 0.48, y: 0.63 }, { x: 0.41, y: 0.54 }],
  schweben: 9,                              // Hoehe ueber der Fahrbahn (Zeicheneinheiten)
  weicherSchatten: true,
  neigen: 0.11,                             // Schraeglage beim Lenken (Bogenmass), wie die Raumschiffe
  massHoehe: 100,                           // Handy quer: Groesse und Trefferflaeche wie bisher bei den Autos
  flammen: { x: 35, y: -34 },               // Mitte der zwei Propeller
  blasen: true,                             // Blasen statt Flammen
  kachel: true                              // Boot auch auf der Welten-Kachel
};
