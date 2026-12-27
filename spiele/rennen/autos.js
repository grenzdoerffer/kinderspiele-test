// Die Autos: acht Farben. Alle fahren gleich und haben dieselbe Trefferflaeche. Zu sehen sind die Fahrzeuge
// der jeweiligen Welt; das gezeichnete Auto (objekte.js) ist nur der Ersatz, falls ein Bild nicht laedt.
// Der Spieler waehlt aus den ersten sechs Farben, die letzten zwei (Tuerkis, Rosa) gibt es nur bei den Gegnern.
// So gibt es genau sieben Farben fuer die sieben Gegner, und keiner faehrt in der Farbe des Spielers.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Autos = {

  ERSATZ_FORM: 'flitzer',     // das gezeichnete Auto hat immer diese Form

  // [oben, unten, Dach]
  FARBEN: [
    { name: 'Rot',     oben: '#f0494f', unten: '#c42a31', dach: '#d3323a' },
    { name: 'Blau',    oben: '#4a9bf0', unten: '#2563b8', dach: '#2f78d3' },
    { name: 'Gelb',    oben: '#ffd23c', unten: '#e0a60f', dach: '#f0bb1c' },
    { name: 'Grün',    oben: '#4fcf6d', unten: '#2a9645', dach: '#37b556' },
    { name: 'Lila',    oben: '#a672e6', unten: '#7240b8', dach: '#8955d0' },
    { name: 'Orange',  oben: '#ff9a3d', unten: '#d9680f', dach: '#ee8222' },
    { name: 'Türkis',  oben: '#3fd3c6', unten: '#1c9a94', dach: '#2bb8ae' },
    { name: 'Rosa',    oben: '#ff8cc0', unten: '#d9559a', dach: '#f06eaa' }
  ],
  WAHL_FARBEN: 6           // so viele Farben darf der Spieler waehlen
};
