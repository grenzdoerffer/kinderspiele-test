// Kleine Hilfsfunktionen fuer das Rennspiel (Mathematik und Projektion).
// Die Projektion der Strasse folgt dem Verfahren aus "javascript-racer" von Jake Gordon
// (https://github.com/jakesgordon/javascript-racer, MIT-Lizenz). Der Code ist hier neu
// geschrieben. Lizenztext: siehe LIZENZEN.md im Hauptordner. Bilder, Musik und
// Hilfsdateien der Vorlage wurden nicht uebernommen.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Werkzeug = {

  begrenze: function (wert, min, max) {
    return Math.max(min, Math.min(wert, max));
  },

  mische: function (a, b, anteil) {
    return a + (b - a) * anteil;
  },

  weichEin: function (a, b, anteil) {
    return a + (b - a) * anteil * anteil;
  },

  weichEinAus: function (a, b, anteil) {
    return a + (b - a) * ((-Math.cos(anteil * Math.PI) / 2) + 0.5);
  },

  // Nebelstaerke: 1 = klar, 0 = ganz im Nebel. abstand von 0 (nah) bis 1 (Sichtgrenze).
  nebel: function (abstand, dichte) {
    return 1 / Math.exp(abstand * abstand * dichte);
  },

  // Wert um zuwachs verschieben und im Bereich 0 bis max herumlaufen lassen.
  schleife: function (start, zuwachs, max) {
    var r = (start + zuwachs) % max;
    return r < 0 ? r + max : r;
  },

  restAnteil: function (n, gesamt) {
    return (n % gesamt) / gesamt;
  },

  // Immer gleiche Zufallsfolge (damit die Landschaft bei jedem Start gleich aussieht).
  zufallsfolge: function (samen) {
    var s = samen >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  // Weltpunkt p auf den Bildschirm projizieren (Kamera bei kamX/kamY/kamZ).
  projiziere: function (p, kamX, kamY, kamZ, kameraTiefe, breite, hoehe, strassenBreite) {
    p.kamera.x = (p.welt.x || 0) - kamX;
    p.kamera.y = (p.welt.y || 0) - kamY;
    p.kamera.z = (p.welt.z || 0) - kamZ;
    p.schirm.scale = kameraTiefe / p.kamera.z;
    p.schirm.x = Math.round((breite / 2) + (p.schirm.scale * p.kamera.x * breite / 2));
    p.schirm.y = Math.round((hoehe / 2) - (p.schirm.scale * p.kamera.y * hoehe / 2));
    p.schirm.w = Math.round(p.schirm.scale * strassenBreite * breite / 2);
    // ungerundet, fuer alles, was am Strassenrand oder auf der Strasse steht: gerundet spraenge es beim langsamen
    // Fahren um ganze Bildpunkte, waehrend seine Groesse gleichmaessig waechst (Haeuser wackelten)
    p.schirm.gx = (breite / 2) + (p.schirm.scale * p.kamera.x * breite / 2);
    p.schirm.gy = (hoehe / 2) - (p.schirm.scale * p.kamera.y * hoehe / 2);
  },

  zeitText: function (sekunden) {
    var zehntel = Math.floor(sekunden * 10);
    var m = Math.floor(zehntel / 600);
    var rest = zehntel - m * 600;
    var s = Math.floor(rest / 10);
    return m + ':' + (s < 10 ? '0' : '') + s + '.' + (rest % 10);
  }
};
