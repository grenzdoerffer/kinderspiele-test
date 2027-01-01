// Auswahl fürs Springreiten: Pferde, Reiterinnen, Orte, Stufen. bild = Name in den Dateien unter bilder/. Die Kennung (id) wird gespeichert und
// nie geändert ('fuchs' heißt im Spiel "Brauner"). Die Wahl ändert nur das Bild, nicht das Springen (Farben aus der Reitersicht: FELL und JACKE in bild.js).
(function (wurzel) {
  'use strict';
  const PFERDE = [
    { id: 'fuchs', name: 'Brauner', bild: 'brauner' },
    { id: 'rappe', name: 'Rappe', bild: 'rappe' },
    { id: 'schimmel', name: 'Schimmel', bild: 'schimmel' }
  ];
  const REITERINNEN = [
    { id: 'rot', name: 'Rote Jacke', bild: 'rot' },
    { id: 'blau', name: 'Blaue Jacke', bild: 'blau' },
    { id: 'gruen', name: 'Grüne Jacke', bild: 'gruen' }
  ];
  const ORTE = [
    { id: 'turnier', name: 'Turnierplatz' },
    { id: 'strand', name: 'Strand' },
    { id: 'winter', name: 'Winterwald' },
    { id: 'rom', name: 'Pinienpark', vorbild: 'Rom' },
    { id: 'palmen', name: 'Palmenstrand', vorbild: 'Miami Beach' },
    { id: 'berg', name: 'Bergwiese', vorbild: 'Calgary' },
    { id: 'halle', name: 'Abendhalle', vorbild: 'Stuttgart', karte: 'karte_halle' }
  ];
  const STUFEN = [
    { id: 'leicht', name: 'Leicht' },
    { id: 'mittel', name: 'Mittel' },
    { id: 'schwer', name: 'Schwer' }
  ];
  const Daten = { PFERDE: PFERDE, REITERINNEN: REITERINNEN, ORTE: ORTE, STUFEN: STUFEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = Daten;
  else wurzel.Daten = Daten;
})(this);
