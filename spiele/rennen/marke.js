// Eibrot Games in den Welten: hoechstens eine Stelle je Runde, fest aus der Lage der Strecke, nur Aussehen.
//   daten.marke = { objekt, seite, abstand, frei }: ein Ding am Strassenrand (seite: -1 links, 1 rechts, 0 beide moeglich)
//   daten.fahrzeuge.marke = Bild: ein einziges Verkehrsauto der Runde faehrt mit Beklebung (verkehr.js, fahrzeuge.js)
window.Rennen = window.Rennen || {};
Rennen.Marke = {
  WEIT: 70,          // so viele Teilstuecke davor soll man freie Sicht haben

  setzen: function (strecke, daten) {
    var K = daten.marke, T = strecke.teile, N = T.length, n, s, q, t, i, o, typ, wert, best = null;
    if (!K) return;
    for (n = 0; n < N; n++) if (T[n].markeVorher) { T[n].objekte = T[n].markeVorher; T[n].markeVorher = null; }
    typ = daten.objekte[K.objekt];
    function innen(o) { return Math.abs(o.versatz) - daten.objekte[o.name].breite * (o.groesse || 1) / 2; }
    function stoert(o, s) { return !o.tor && o.versatz * s > 0 && innen(o) < K.abstand + typ.breite; }
    for (n = Math.round(N * 0.2); n < N * 0.8; n += 4) {
      wert = 0;
      for (q = -this.WEIT; q <= 40 && wert < 1e6; q++) {
        t = T[n + q];
        if (t.schild && q > -40) wert += 40;                        // Kurvenschilder sollen allein wirken
        if (q > 8) continue;
        if (t.tunnel || t.grab || t.berg || t.bergFrei || t.rampe) wert = 1e6;
        if (q > -14 && t.hindernisse.length) wert += 40;
        wert += Math.abs(t.kurve) * 3;
        for (i = 0; i < t.objekte.length; i++) if (t.objekte[i].tor && q > -6) wert += 60;
      }
      if (wert >= 1e6) continue;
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
