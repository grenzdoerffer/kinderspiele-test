// Schiebebild, Rechenteil. feld[platz] = Teil, das dort liegt; das letzte Teil fehlt und ist die Lücke. Läuft auch unter Node.
(function (wurzel) {
  'use strict';
  // Kennungen nie ändern (Speicher). zuege: höchstens so viele Züge braucht das erste, zweite, dritte ... Bild, danach der letzte Wert
  var STUFEN = {
    leicht: { name: 'Leicht', n: 3, zuege: [2, 3, 4, 5, 6, 8, 10] },
    mittel: { name: 'Mittel', n: 3, zuege: [10, 12, 14, 16, 18, 22, 26] },
    schwer: { name: 'Schwer', n: 4, zuege: [12, 16, 20, 25, 30, 40, 50] }
  };
  // Tipp auf einen Platz: Alles zwischen Tipp und Lücke rutscht ein Feld weiter. Ergebnis: neues Feld oder null.
  function schieben(feld, n, platz) {
    var leer = feld.indexOf(n * n - 1), d;
    if (platz === leer) return null;
    if (Math.floor(platz / n) === Math.floor(leer / n)) d = platz > leer ? 1 : -1;
    else if (platz % n === leer % n) d = platz > leer ? n : -n;
    else return null;
    var neu = feld.slice();
    for (; leer !== platz; leer += d) neu[leer] = neu[leer + d];
    neu[platz] = n * n - 1;
    return neu;
  }
  function fertig(feld) { return feld.every(function (t, i) { return t === i; }); }
  // Vom fertigen Bild aus rückwärts schieben, deshalb immer lösbar. weg = Plätze zum Antippen bis zur Lösung
  function neu(stufe, bild, zufall) {
    var st = STUFEN[stufe], n = st.n, z = zufall || Math.random, k = st.zuege[Math.min(bild, st.zuege.length - 1)];
    for (;;) {
      var feld = [], weg = [], leer = n * n - 1, vorher = -1, i;
      for (i = 0; i < n * n; i++) feld.push(i);
      for (i = 0; i < k; i++) {
        var frei = [leer - n, leer + n, leer % n ? leer - 1 : -1, leer % n < n - 1 ? leer + 1 : -1].filter(function (p) { return p >= 0 && p < n * n && p !== vorher; });
        var p = frei[Math.floor(z() * frei.length)];
        weg.unshift(leer); vorher = leer; feld = schieben(feld, n, p); leer = p;
      }
      var falsch = feld.filter(function (t, q) { return t !== q; }).length;
      if (falsch >= Math.min(k * 0.6, n * n * 0.7)) return { n: n, feld: feld, weg: weg };
    }
  }
  wurzel.Schiebebild = { STUFEN: STUFEN, schieben: schieben, fertig: fertig, neu: neu };
})(typeof window === 'undefined' ? module.exports : window);
