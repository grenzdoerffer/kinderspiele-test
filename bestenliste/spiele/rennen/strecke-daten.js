// Daten der festen Sommerstrecke: nur der Streckenverlauf (wo die Strasse langfuehrt).
// Sie dient als Datenbasis fuer Pruefungen und als Vorlage fuer die Laenge der neuen Strecken
// (strecke-zufall.js). Farben, Himmel, Randobjekte und Hindernisse stehen in der Landschaft
// (landschaft-sommerwald.js).
// Hier steht nur, WAS gebaut wird. WIE gebaut, gefahren und gezeichnet wird, steht in
// strecke.js, fahren.js und zeichnen.js.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Daten = Rennen.Daten || {};

Rennen.Daten.sommer = {

  name: 'Sommerstrecke',

  // Abschnitte in der Reihenfolge der Fahrt.
  // Jede Zeile: [Einlauf, Mitte, Auslauf, Kurve, Hoehe, Name]
  //   Einlauf, Mitte, Auslauf: Laenge in Teilstuecken (je 200 Einheiten lang)
  //   Kurve:  0 = gerade, positiv = rechts, negativ = links. Sanft 2, mittel 3, eng 4,5.
  //   Hoehe:  Anstieg (+) oder Gefaelle (-) in Teilstuecken ueber den ganzen Abschnitt.
  // Die Summe aller Hoehen soll 0 sein, damit die Runde nahtlos weitergeht.
  abschnitte: [
    [38, 60, 38, 0, 0, 'Start gerade'],
    [52, 75, 52, 2, 0, 'sanfte Rechtskurve'],
    [45, 45, 45, 0, 34, 'Anstieg zur Kuppe'],
    [45, 45, 45, 0, -34, 'Abfahrt von der Kuppe'],
    [45, 60, 45, -2.5, 0, 'sanfte Linkskurve'],
    [45, 60, 45, 3, 0, 'S-Kurve rechts'],
    [45, 45, 45, 0, 48, 'langer Anstieg'],
    [45, 68, 45, 4.5, 0, 'enge Rechtskurve oben'],
    [52, 60, 52, 0, -48, 'lange Abfahrt'],
    [38, 60, 38, 0, 0, 'Gerade'],
    [27, 27, 27, 0, 14, 'Welle 1'],
    [27, 27, 27, 0, -14, 'Welle 2'],
    [27, 27, 27, 0, 17, 'Welle 3'],
    [27, 27, 27, 0, -17, 'Welle 4'],
    [68, 105, 68, -2, 0, 'weite Linkskurve'],
    [45, 68, 45, -4.5, -18, 'enge Linkskurve bergab'],
    [45, 68, 45, 4.5, 18, 'enge Rechtskurve bergauf'],
    [45, 105, 45, 0, 0, 'lange Gerade'],
    [60, 68, 60, 0, 54, 'grosser Huegel'],
    [60, 68, 60, 2, -54, 'Abfahrt in sanfter Kurve'],
    [38, 52, 38, -3.5, 0, 'Serpentine 1'],
    [38, 52, 38, 3.5, 0, 'Serpentine 2'],
    [38, 52, 38, -3.5, 0, 'Serpentine 3'],
    [38, 52, 38, 3.5, 0, 'Serpentine 4'],
    [45, 60, 45, 0, 0, 'Gerade'],
    [60, 90, 60, 2.5, 0, 'Rechtsbogen'],
    [45, 75, 45, 0, 0, 'Ausrollen zur Zielgeraden']
  ],

  // Wo die Ziellinie liegt (Nummer des Teilstuecks von Streckenbeginn). Dahinter beginnt das Rennen,
  // davor steht die Startaufstellung.
  ziellinie: 60,

  // Feste Zufallsstarts fuer Randobjekte (Baeume) und fuer Hindernisse und Sterne. Bei den neuen Strecken
  // kommen beide aus der Streckennummer (strecke-zufall.js).
  randSamen: 12345,
  inhaltSamen: 4711
};
