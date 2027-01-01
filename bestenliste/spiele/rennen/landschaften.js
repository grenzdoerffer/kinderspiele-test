// Welche Landschaft zu welcher Streckennummer gehoert. Aus der Nummer folgt immer dieselbe Landschaft
// (die vierstelligen Nummern verteilen sich gleichmaessig auf die ersten sechs Landschaften, "basis").
// Eine weitere Landschaft bekommt einen eigenen Nummernbereich ("bereiche"), damit keine alte Nummer ihre Landschaft wechselt:
// Datei laden, in "reihenfolge" und "bereiche" eintragen.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.LandschaftWahl = {

  reihenfolge: ['sommerwald', 'winterberge', 'wueste', 'planet', 'versunkenestadt', 'korallenriff', 'hochstadt', 'bergpass'],
  // Nicht mehr in der Auswahl; ihre alten Streckennummern funktionieren weiter
  ruhend: ['unterwasser'],

  // Diese Liste und ihre Reihenfolge nie aendern: aus ihr folgt die Landschaft der Nummern 1000 bis 9999
  basis: ['sommerwald', 'winterberge', 'wueste', 'unterwasser', 'planet', 'versunkenestadt'],
  bereiche: { korallenriff: [10000, 11499], hochstadt: [11500, 12999], bergpass: [13000, 14499] },

  // Bild fuer den Knopf "Zufall" (Innenteil einer SVG, Flaeche 60 x 50); die anderen Bilder stehen in den Landschaften (symbol)
  zufallSymbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#2b3f5c"/><rect x="14" y="7" width="32" height="32" rx="7" fill="#fff" transform="rotate(-8 30 23)"/><g fill="#3D5A80" transform="rotate(-8 30 23)"><circle cx="22" cy="15" r="3.2"/><circle cx="38" cy="15" r="3.2"/><circle cx="30" cy="23" r="3.2"/><circle cx="22" cy="31" r="3.2"/><circle cx="38" cy="31" r="3.2"/></g>',

  // Name (Schluessel in Rennen.Landschaften) zur Nummer
  schluessel: function (nummer) {
    var L = Rennen.LandschaftWahl, k;
    for (k in L.bereiche) if (nummer >= L.bereiche[k][0] && nummer <= L.bereiche[k][1]) return k;
    var h = Math.imul(nummer | 0, 2654435761) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    h = Math.imul(h, 2246822519) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    return L.basis[h % L.basis.length];
  },

  fuer: function (nummer) {
    return Rennen.Landschaften[Rennen.LandschaftWahl.schluessel(nummer)];
  },

  // Auswahl auf dem Startbild: eine der Landschaften oder 'zufall'
  gueltig: function (wahl) {
    return wahl === 'zufall' || Rennen.LandschaftWahl.reihenfolge.indexOf(wahl) >= 0;
  },

  // Neue Nummer wuerfeln. Die Ableitung Nummer -> Landschaft bleibt unveraendert, die Wahl ist nur ein Filter:
  //  - Landschaft mit eigenem Bereich: eine Nummer aus dem Bereich
  //  - feste Landschaft sonst: so lange wuerfeln, bis die abgeleitete Landschaft passt
  //  - 'zufall' (oder keine Angabe): erst eine Landschaft (alle gleich wahrscheinlich, nicht die der Nummer "nicht"), dann die Nummer
  nummerWuerfeln: function (nicht, wahl) {
    var L = Rennen.LandschaftWahl, Z = Rennen.Zufallsstrecke, n, k, alt = nicht === undefined ? null : L.schluessel(nicht);
    if (wahl === undefined || L.reihenfolge.indexOf(wahl) < 0) {
      var andere = L.reihenfolge.filter(function (w) { return w !== alt; });
      wahl = andere[Math.floor(Math.random() * andere.length)];
    }
    if (L.bereiche[wahl]) {
      var von = L.bereiche[wahl][0], breite = L.bereiche[wahl][1] - von + 1;
      n = von + Math.floor(Math.random() * breite);
      return n === nicht ? von + (n - von + 1) % breite : n;
    }
    for (k = 0; k < 300; k++) {
      n = Z.nummerWuerfeln(nicht);
      if (L.schluessel(n) === wahl) return n;
    }
    // Sicherheitsnetz (praktisch nie noetig): der Reihe nach suchen
    for (n = Z.ZAHLEN.nummerVon; n <= Z.ZAHLEN.nummerBis; n++) if (n !== nicht && L.schluessel(n) === wahl) return n;
    return n;
  }
};
