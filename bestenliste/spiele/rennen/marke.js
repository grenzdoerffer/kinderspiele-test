// Eibrot Games in den Welten: hoechstens eine Stelle je Runde, fest aus der Lage der Strecke, nur Aussehen.
//   daten.marke = { objekt, seite, abstand, frei }: ein Ding am Strassenrand (seite: -1 links, 1 rechts, 0 beide moeglich)
//   daten.fahrzeuge.marke = Bild: ein einziges Verkehrsauto der Runde faehrt mit Beklebung (verkehr.js, fahrzeuge.js)
window.Rennen = window.Rennen || {};
Rennen.Marke = {
  WEIT: 70,          // so viele Teilstuecke davor soll man freie Sicht haben

  FREI: 110,         // so viele Teilstuecke davor sollen keine Hindernisse stehen (Wunsch vom 30.12.2026)
  GERADE: 200,       // so viele Teilstuecke gerade Strecke davor (gut 3 Sekunden): Dann ist die Kurve vorbei und man hat Zeit zum Hinsehen

  // Laenge der geraden Strecke vor n (hoechstens GERADE)
  geradeVor: function (T, n) {
    var l = 0;
    while (l < this.GERADE && n - l >= 0 && Math.abs(T[n - l].kurve) < 0.15) l++;
    return l;
  },
  // Verdeckt eine Kuppe den Fuss bei n, wenn man d Teilstuecke davor ist?
  verdeckt: function (T, n, d) {
    var von = T[n - d].p1.welt.y + Rennen.Technik.kameraHoehe, bis = T[n].p1.welt.y, q;
    for (q = 1; q < d; q++) if (T[n - d + q].p1.welt.y > von + (bis - von) * q / d + 1) return true;
    return false;
  },

  setzen: function (strecke, daten) {
    var K = daten.marke, T = strecke.teile, N = T.length, n, g, s, q, t, i, typ, wert, best = null;
    if (!K) return;
    for (n = 0; n < N; n++) if (T[n].markeVorher) { T[n].objekte = T[n].markeVorher; T[n].markeVorher = null; }
    typ = daten.objekte[K.objekt];
    function innen(o) { return Math.abs(o.versatz) - daten.objekte[o.name].breite * (o.groesse || 1) / 2; }
    function stoert(o, s) { return !o.tor && o.versatz * s > 0 && innen(o) < K.abstand + typ.breite; }
    for (n = Math.round(N * 0.1); n < N * 0.92; n += 4) {
      wert = 0;
      for (q = -this.WEIT; q <= 40 && wert < 1e6; q++) {
        t = T[n + q];
        if (t.schild && q > -40) wert += 40;                        // Kurvenschilder sollen allein wirken
        if (q > 8) continue;
        if (t.tunnel || t.grab || t.berg || t.bergFrei || t.rampe) wert = 1e6;
        wert += Math.abs(t.kurve) * 3;
        for (i = 0; i < t.objekte.length; i++) if (t.objekte[i].tor && q > -6) wert += 60;
      }
      if (wert >= 1e6) continue;
      g = this.geradeVor(T, n);
      wert += (this.GERADE - g) * 0.5 + (g < 130 ? 80 : 0);
      for (q = -this.FREI; q <= 8; q++) if (T[n + q].hindernisse.length) wert += q > -60 ? 45 : 25;      // wer ausweichen muss, sieht nicht hin
      for (q = 30; q <= 150; q += 30) if (this.verdeckt(T, n, q)) wert += 12;
      for (s = -1; s <= 1; s += 2) {
        if (K.seite && K.seite !== s) continue;
        var w = wert;
        for (q = -14; q <= 3; q++) for (i = 0; i < T[n + q].objekte.length; i++) if (stoert(T[n + q].objekte[i], s)) w += 2;
        if (!best || w < best.w) best = { w: w, n: n, s: s };
      }
    }
    strecke.marke = best;
    if (!best) return;
    // Was davor oder darin steht, weicht
    for (q = -(K.frei || 14); q <= 3; q++) {
      t = T[best.n + q]; t.markeVorher = t.objekte;
      t.objekte = t.objekte.filter(function (o) { return !stoert(o, best.s); });
    }
    T[best.n].objekte = T[best.n].objekte.concat([{ name: K.objekt, versatz: best.s * (K.abstand + typ.breite / 2), groesse: 1, spiegel: false }]);
  }
};
