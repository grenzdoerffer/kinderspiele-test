// Lichter aus, Rechenteil: ein Tipp schaltet das Fenster und seine Nachbarn (links, rechts, oben, unten) um.
// Ein Stand ist eine Bitzahl, Bit i = Fenster i leuchtet (n × n, zeilenweise). Läuft auch unter Node.
(function (wurzel) {
  'use strict';
  // Kennungen nie ändern (Speicher). zuege: so viele Tipps braucht der kürzeste Weg im ersten, zweiten, dritten ... Haus, danach bleibt es beim letzten Wert
  var STUFEN = {
    leicht: { name: 'Leicht', n: 3, zuege: [1, 1, 2, 2, 2, 3] },
    mittel: { name: 'Mittel', n: 4, zuege: [2, 2, 3, 3, 3, 4] },
    schwer: { name: 'Schwer', n: 5, zuege: [3, 3, 4, 4, 4, 5, 5, 5, 6] }
  };
  function maske(i, n) {
    var r = Math.floor(i / n), s = i % n, m = 1 << i;
    if (r) m |= 1 << i - n;
    if (r < n - 1) m |= 1 << i + n;
    if (s) m |= 1 << i - 1;
    if (s < n - 1) m |= 1 << i + 1;
    return m;
  }
  function anzahl(b) { for (var a = 0; b; b &= b - 1) a++; return a; }

  // Kürzester Weg: Die Tipps der ersten Reihe legen alle weiteren fest, denn nur die nächste Reihe kann eine Reihe noch löschen.
  // Ergebnis: Bitzahl der nötigen Tipps oder -1.
  function loesen(stand, n) {
    var beste = -1, wenig = 99;
    for (var oben = 0; oben < 1 << n; oben++) {
      var s = stand, t = 0;
      for (var i = 0; i < n * n; i++) if (i < n ? oben >> i & 1 : s >> i - n & 1) { s ^= maske(i, n); t |= 1 << i; }
      if (!s && anzahl(t) < wenig) { wenig = anzahl(t); beste = t; }
    }
    return beste;
  }
  // Neues Rätsel: so viele zufällige Tipps von "alles dunkel" aus, wie für dieses Haus vorgesehen, deshalb immer lösbar.
  // haus = wie viele Häuser dieser Stufe schon geschafft sind
  function neu(stufe, haus, zufall) {
    var st = STUFEN[stufe], n = st.n, z = zufall || Math.random, k = st.zuege[Math.min(haus, st.zuege.length - 1)];
    for (;;) {
      var s = 0, t = 0;
      while (anzahl(t) < k) t |= 1 << Math.floor(z() * n * n);
      for (var i = 0; i < n * n; i++) if (t >> i & 1) s ^= maske(i, n);
      if (s && anzahl(loesen(s, n)) === k) return { stand: s, zuege: k };
    }
  }
  wurzel.LichterAus = { STUFEN: STUFEN, maske: maske, anzahl: anzahl, loesen: loesen, neu: neu };
})(typeof window === 'undefined' ? module.exports : window);
