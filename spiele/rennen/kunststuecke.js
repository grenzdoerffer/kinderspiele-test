// Kunststuecke im Sprung: Rechenteil (Ablauf, Sterne, Landung). Zeichnen und Eingabe liegen woanders.
var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Kunststuecke = {
  DAUER: 0.42,          // Sekunden fuer eine Umdrehung
  FERTIG_AB: 0.85,      // ab diesem Anteil zaehlt eine Umdrehung bei der Landung noch
  STERNE_ERSTES: 1,
  STERNE_NEUES: 2,      // weiteres Kunststueck, das in diesem Sprung noch nicht vorkam
  STERNE_GLEICHES: 1,

  neu: function () {
    return { laeuft: null, vorgemerkt: null, fertig: [] };
  },

  // Frischer Druck in der Luft. Laeuft schon etwas, wird genau eines vorgemerkt (der letzte Druck gilt).
  druck: function (k, art) {
    if (!k.laeuft) k.laeuft = { art: art, p: 0 };
    else k.vorgemerkt = art;
  },

  schritt: function (k, dt) {
    if (!k.laeuft) return;
    k.laeuft.p += dt / Rennen.Kunststuecke.DAUER;
    while (k.laeuft && k.laeuft.p >= 1) {
      var rest = k.laeuft.p - 1;
      k.fertig.push(k.laeuft.art);
      k.laeuft = k.vorgemerkt ? { art: k.vorgemerkt, p: rest } : null;
      k.vorgemerkt = null;
    }
  },

  sterne: function (liste) {
    var K = Rennen.Kunststuecke, summe = 0, i;
    for (i = 0; i < liste.length; i++)
      summe += i === 0 ? K.STERNE_ERSTES : liste.indexOf(liste[i]) === i ? K.STERNE_NEUES : K.STERNE_GLEICHES;
    return summe;
  },

  // Landung: Ergebnis melden und zuruecksetzen. Fertige Kunststuecke zaehlen auch bei wackeliger Landung.
  landen: function (k) {
    var K = Rennen.Kunststuecke, wackelig = false, ergebnis;
    if (k.laeuft) {
      if (k.laeuft.p >= K.FERTIG_AB) k.fertig.push(k.laeuft.art);
      else wackelig = true;
    }
    ergebnis = { fertig: k.fertig, sterne: K.sterne(k.fertig), wackelig: wackelig };
    k.laeuft = null; k.vorgemerkt = null; k.fertig = [];
    return ergebnis;
  }
};
