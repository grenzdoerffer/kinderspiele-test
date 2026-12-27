// Leitungen, Rechenteil: Rohrstücke drehen, bis das Wasser vom Brunnen überall ankommt. Läuft auch unter Node.
// Ein Rohrstück ist eine Bitzahl seiner offenen Seiten: 1 oben, 2 rechts, 4 unten, 8 links.
(function (wurzel) {
  'use strict';
  // Kennungen nie ändern (Speicher)
  var STUFEN = { leicht: { name: 'Leicht', n: 5 }, mittel: { name: 'Mittel', n: 6 }, schwer: { name: 'Schwer', n: 7 } };

  function drehen(s) { return (s << 1 & 15) | s >> 3; }                 // eine Vierteldrehung im Uhrzeigersinn
  function enden(s) { return (s & 1) + (s >> 1 & 1) + (s >> 2 & 1) + (s >> 3); }
  function nachbar(i, seite, n) {                                        // seite 0 bis 3, -1 = Rand
    var r = Math.floor(i / n), c = i % n;
    if (seite === 0) return r ? i - n : -1;
    if (seite === 1) return c < n - 1 ? i + 1 : -1;
    if (seite === 2) return r < n - 1 ? i + n : -1;
    return c ? i - 1 : -1;
  }
  // Wohin kommt das Wasser? Liste mit true je Feld
  function nass(feld, n, quelle) {
    var aus = feld.map(function () { return false; }), offen = [quelle];
    aus[quelle] = true;
    while (offen.length) {
      var i = offen.pop();
      for (var s = 0; s < 4; s++) {
        var j = feld[i] >> s & 1 ? nachbar(i, s, n) : -1;
        if (j >= 0 && !aus[j] && feld[j] >> (s + 2) % 4 & 1) { aus[j] = true; offen.push(j); }
      }
    }
    return aus;
  }
  // Fertig, wenn alle Felder Wasser haben. Das Netz ist ein Baum, dann tropft auch nirgends etwas heraus.
  function fertig(feld, n, quelle) { return nass(feld, n, quelle).indexOf(false) < 0; }

  // Neuer Garten: Das Netz wächst vom Brunnen aus über alle Felder (höchstens drei Enden je Feld), dann wird verdreht
  function neu(stufe, zufall) {
    var n = STUFEN[stufe].n, z = zufall || Math.random, quelle = Math.floor(n / 2) * n + Math.floor(n / 2);
    function wahl(l) { return l[Math.floor(z() * l.length)]; }
    for (;;) {
      var ziel = [], i, drin = [quelle], zahl = 1;
      for (i = 0; i < n * n; i++) ziel.push(0);
      while (drin.length) {
        i = z() < 0.6 ? drin[drin.length - 1] : wahl(drin);
        var frei = [];
        if (enden(ziel[i]) < 3) for (var s = 0; s < 4; s++) { var j = nachbar(i, s, n); if (j >= 0 && !ziel[j] && j !== quelle) frei.push(s); }
        if (!frei.length) { drin.splice(drin.indexOf(i), 1); continue; }
        var w = wahl(frei), k = nachbar(i, w, n);
        ziel[i] |= 1 << w; ziel[k] |= 1 << (w + 2) % 4; drin.push(k); zahl++;
      }
      if (zahl < n * n) continue;
      var feld = ziel.map(function (v) { for (var d = Math.floor(z() * 4); d > 0; d--) v = drehen(v); return v; });
      var falsch = feld.filter(function (v, q) { return v !== ziel[q]; }).length, schon = nass(feld, n, quelle).filter(Boolean).length;
      if (falsch >= n * n * 0.6 && schon <= n) return { n: n, quelle: quelle, ziel: ziel, feld: feld };
    }
  }
  wurzel.Leitungen = { STUFEN: STUFEN, drehen: drehen, enden: enden, nachbar: nachbar, nass: nass, fertig: fertig, neu: neu };
})(typeof window === 'undefined' ? module.exports : window);
