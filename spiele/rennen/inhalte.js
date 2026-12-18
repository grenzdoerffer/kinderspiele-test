// Setzt Hindernisse und Sterne auf die Strecke und prueft das Ergebnis.
// Was es gibt und wie es aussieht, steht in den Streckendaten (strecke-daten.js);
// wie viele es sind, steht in schwierigkeit.js. Alles ist fest (gleicher Zufallsstart),
// die Strecke sieht also bei jedem Rennen gleich aus. Sterne kommen in jeder Runde wieder.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Inhalte = {

  SPUREN: [-0.667, 0, 0.667],
  AUTO_HALB: 0.105,        // halbe Breite des Autos (Auto = 0,21 Strassenhaelften breit)

  setzen: function (strecke, daten, regeln) {
    var I = Rennen.Inhalte, W = Rennen.Werkzeug;
    var teile = strecke.teile, N = teile.length;
    var zufall = W.zufallsfolge(4711);
    var n, i;
    for (n = 0; n < N; n++) { teile[n].hindernisse = []; teile[n].sterne = []; }
    strecke.hindernisse = [];
    strecke.sterne = [];
    strecke.ereignisse = [];

    var H = daten.hindernisse, R = H.regeln;
    var erlaubt = I.erlaubteStellen(strecke, R);
    strecke.erlaubt = erlaubt;

    function gewichtet(liste) {
      var summe = 0, k, r;
      for (k = 0; k < liste.length; k++) summe += liste[k].gewicht;
      r = zufall() * summe;
      for (k = 0; k < liste.length; k++) {
        r -= liste[k].gewicht;
        if (r <= 0) return liste[k];
      }
      return liste[liste.length - 1];
    }
    function lueckeZu(liste, a, b, abstand) {
      var k, v, d1, d2;
      for (k = 0; k < liste.length; k++) {
        v = liste[k];
        d1 = (v.von - b + N) % N;      // von meinem Ende bis zu seinem Anfang
        d2 = (a - v.bis + N) % N;      // von seinem Ende bis zu meinem Anfang
        if (Math.min(d1, d2) < abstand) return false;
      }
      return true;
    }
    function neuesHindernis(name, x, seg) {
      var typ = H.arten[name];
      var o = { id: strecke.hindernisse.length, name: name, x: x, seg: seg % N, z: (seg % N) * strecke.segLaenge,
                treffer: typ.treffer, wirkung: typ.wirkung };
      teile[o.seg].hindernisse.push(o);
      strecke.hindernisse.push(o);
      return o;
    }
    function spur() { return I.SPUREN[Math.floor(zufall() * 3)]; }
    function wackel(x, w) { return x + (zufall() - 0.5) * w; }
    function wahl(liste) { return liste[Math.floor(zufall() * liste.length)]; }

    // --- Hindernisse ---
    var ziel = Math.max(1, regeln.hindernisseProRunde);
    var versuche = 0, art, a, spanne, ereignis, lane, b, k, frei;
    while (strecke.ereignisse.length < ziel && versuche < 6000) {
      versuche++;
      art = gewichtet(H.ereignisse);
      spanne = art.muster === 'slalom' ? 15 : 1;
      a = Math.floor(zufall() * N);
      if (!erlaubt[a] || !erlaubt[(a + spanne - 1) % N]) continue;
      if (!lueckeZu(strecke.ereignisse, a, a + spanne - 1, regeln.hindernisAbstand)) continue;
      ereignis = { von: a, bis: (a + spanne - 1) % N, muster: art.muster, objekte: [] };
      if (art.muster === 'einzeln') {
        b = wahl(art.objekte);
        lane = spur();
        ereignis.objekte.push(neuesHindernis(b, wackel(lane, b === 'pfuetze' ? 0.16 : 0.12), a));
      } else if (art.muster === 'doppelt') {
        frei = Math.floor(zufall() * 3);
        for (k = 0; k < 3; k++) {
          if (k === frei) continue;
          ereignis.objekte.push(neuesHindernis(wahl(art.objekte), wackel(I.SPUREN[k], 0.1), a));
        }
      } else {   // slalom
        k = Math.floor(zufall() * 3);
        b = (k + 1 + Math.floor(zufall() * 2)) % 3;
        ereignis.objekte.push(neuesHindernis(wahl(art.objekte), wackel(I.SPUREN[k], 0.1), a));
        ereignis.objekte.push(neuesHindernis(wahl(art.objekte), wackel(I.SPUREN[b], 0.1), a + 14));
      }
      strecke.ereignisse.push(ereignis);
    }

    // --- Sterne ---
    var S = daten.sterne;
    function neuerStern(x, seg) {
      var s, o, m;
      seg = seg % N;
      x = W.begrenze(x, -0.88, 0.88);
      // nicht in die Trefferflaeche eines harten Hindernisses setzen
      for (m = -2; m <= 2; m++) {
        for (i = 0; i < teile[(seg + m + N) % N].hindernisse.length; i++) {
          o = teile[(seg + m + N) % N].hindernisse[i];
          if (o.wirkung === 'hart' && Math.abs(o.x - x) < o.treffer + I.AUTO_HALB + 0.05) return null;
        }
      }
      s = { id: strecke.sterne.length, x: x, seg: seg, z: seg * strecke.segLaenge, treffer: S.art.treffer };
      teile[seg].sterne.push(s);
      strecke.sterne.push(s);
      return s;
    }
    // Sternreihen in der freien Nachbarspur neben einem Teil der Hindernisse
    var e, j, bestes, bestAbst, ab, x, ok;
    for (e = 0; e < strecke.ereignisse.length; e++) {
      if (zufall() >= S.beiHindernis) continue;
      ereignis = strecke.ereignisse[e];
      if (ereignis.muster === 'slalom') continue;
      bestes = 0; bestAbst = -1;
      for (k = 0; k < 3; k++) {
        ab = 9;
        for (j = 0; j < ereignis.objekte.length; j++)
          ab = Math.min(ab, Math.abs(ereignis.objekte[j].x - I.SPUREN[k]) - ereignis.objekte[j].treffer);
        if (ab > bestAbst) { bestAbst = ab; bestes = k; }
      }
      if (bestAbst < I.AUTO_HALB + 0.12) continue;
      for (j = -2; j <= 2; j++) neuerStern(I.SPUREN[bestes], ereignis.von + j * 3 + N);
      ereignis.sternreihe = true;
    }
    // Muster: Reihe, Bogen, Zickzack (S-Kurve)
    var muster = [], zielSterne = regeln.sterneProRunde;
    var m, an, abst, ende, t, ersterIndex;
    versuche = 0;
    while (strecke.sterne.length < zielSterne && versuche < 4000) {
      versuche++;
      m = gewichtet(S.muster);
      abst = m.abstand;
      an = Math.floor(zufall() * N);
      ende = an + (m.anzahl - 1) * abst;
      ok = (an - strecke.ziellinie + N) % N >= R.freiNachStart &&
           (an - strecke.ziellinie + N) % N + (m.anzahl - 1) * abst <= N - R.freiVorStart;
      if (!ok || !lueckeZu(muster, an, ende % N, S.musterAbstand)) continue;
      muster.push({ von: an, bis: ende % N });
      k = Math.floor(zufall() * 3);
      lane = I.SPUREN[k];
      b = I.SPUREN[(k + 1 + Math.floor(zufall() * 2)) % 3];
      for (j = 0; j < m.anzahl; j++) {
        t = j / (m.anzahl - 1);
        if (m.name === 'reihe') x = lane;
        else if (m.name === 'bogen') x = lane + (b - lane) * (t * t * (3 - 2 * t));
        else x = 0.35 * Math.sin(2 * Math.PI * (j * abst) / 56) * (lane >= 0 ? 1 : -1);
        neuerStern(x, an + j * abst);
      }
    }
    strecke.sterneProRunde = strecke.sterne.length;
    return strecke;
  },

  // Wo Hindernisse stehen duerfen (Kurven, Kuppen und Startaufstellung ausgenommen).
  erlaubteStellen: function (strecke, R) {
    var I = Rennen.Inhalte;
    var teile = strecke.teile, N = teile.length;
    var erlaubt = [], n, k, ok, d;
    for (n = 0; n < N; n++) {
      ok = true;
      d = (n - strecke.ziellinie + N) % N;
      if (d < R.freiNachStart || d > N - R.freiVorStart) ok = false;
      for (k = -R.kurveUmkreis; ok && k <= R.kurveUmkreis; k++)
        if (Math.abs(teile[(n + k + N) % N].kurve) > R.maxKurve) ok = false;
      var tiefen = [25, 35, 45, R.sichtVorher];
      for (k = 0; ok && k < tiefen.length; k++)
        if (!I.sichtbarVon(strecke, n, tiefen[k])) ok = false;
      erlaubt.push(ok);
    }
    return erlaubt;
  },

  // Sieht man den Fuss von Teilstueck n aus der Kamera, die D Teilstuecke davor steht?
  sichtbarVon: function (strecke, n, D) {
    var teile = strecke.teile, N = teile.length, L = strecke.segLaenge;
    var c = (n - D + N) % N;
    var yKamera = teile[c].p1.welt.y + Rennen.Technik.kameraHoehe;
    var hoechste = -Infinity, k, s;
    for (k = 1; k < D; k++) {
      s = (teile[(c + k) % N].p1.welt.y - yKamera) / (k * L);
      if (s > hoechste) hoechste = s;
    }
    s = (teile[n].p1.welt.y - yKamera) / (D * L);
    return s >= hoechste - 1e-9;
  },

  // Prueft: An jeder Stelle bleibt eine Luecke, und man kommt mit der Lenkgeschwindigkeit
  // von jeder freien Stelle zur naechsten Luecke (hoechstes Tempo, ohne Bremsen).
  pruefen: function (strecke) {
    var I = Rennen.Inhalte, T = Rennen.Technik;
    var teile = strecke.teile, N = teile.length;
    var SCHRITT = 0.0185, ZELLEN = Math.round(2 / SCHRITT) + 1;
    var reichweite = 2;      // Zellen je Teilstueck = 0,037 = Lenktempo / 60
    var frei = [], n, i, k, o, hart, zaehler, besteBreite, lauf, minBreite = 9, minSpuren = 9, leer = 0;
    var spurenFrei, lanes;

    for (n = 0; n < N; n++) {
      hart = [];
      for (k = -1; k <= 1; k++) {
        zaehler = teile[(n + k + N) % N].hindernisse;
        for (i = 0; i < zaehler.length; i++) if (zaehler[i].wirkung === 'hart') hart.push(zaehler[i]);
      }
      var f = new Uint8Array(ZELLEN);
      lauf = 0; besteBreite = 0;
      for (i = 0; i < ZELLEN; i++) {
        var x = -1 + i * SCHRITT;
        f[i] = 1;
        for (k = 0; k < hart.length; k++)
          if (Math.abs(x - hart[k].x) < hart[k].treffer + I.AUTO_HALB) { f[i] = 0; break; }
        if (f[i]) { lauf++; if (lauf > besteBreite) besteBreite = lauf; } else lauf = 0;
      }
      frei.push(f);
      if (besteBreite === 0) leer++;
      if (hart.length) {
        minBreite = Math.min(minBreite, besteBreite * SCHRITT);
        spurenFrei = 0;
        for (lanes = 0; lanes < 3; lanes++) {
          var lx = I.SPUREN[lanes], offen = true;
          for (k = 0; k < hart.length; k++)
            if (Math.abs(lx - hart[k].x) < hart[k].treffer + I.AUTO_HALB) offen = false;
          if (offen) spurenFrei++;
        }
        minSpuren = Math.min(minSpuren, spurenFrei);
      }
    }

    // Erreichbarkeit: zwei Runden, Anfang = alles Freie
    var erreicht = new Uint8Array(ZELLEN), neu = new Uint8Array(ZELLEN), alle = 0, dran, erste = -1;
    for (i = 0; i < ZELLEN; i++) erreicht[i] = frei[0][i];
    var stellen = 0, schlecht = -1;
    for (n = 1; n < 2 * N; n++) {
      var f2 = frei[n % N];
      alle = 0;
      for (i = 0; i < ZELLEN; i++) {
        dran = 0;
        for (k = -reichweite; k <= reichweite; k++)
          if (i + k >= 0 && i + k < ZELLEN && erreicht[i + k]) { dran = 1; break; }
        neu[i] = dran && f2[i] ? 1 : 0;
        alle += neu[i];
      }
      if (alle === 0) { stellen++; if (schlecht < 0) schlecht = n % N; for (i = 0; i < ZELLEN; i++) neu[i] = f2[i]; }
      var tmp = erreicht; erreicht = neu; neu = tmp;
    }
    return {
      ok: leer === 0 && stellen === 0 && minSpuren >= 1,
      teilstuecke: N,
      hindernisse: strecke.hindernisse.length,
      ereignisse: strecke.ereignisse.length,
      sterne: strecke.sterne.length,
      stellenOhneLuecke: leer,
      kleinsteLueckeBreite: Math.round(minBreite * 1000) / 1000,
      wenigsteFreieSpuren: minSpuren,
      unerreichbareStellen: stellen,
      ersteSchlechteStelle: schlecht
    };
  },

  // Kurven, in denen man bei Hoechsttempo vom Gas muss (Grenztempo unter 85 Prozent).
  kurven: function (strecke, fliehkraft) {
    var teile = strecke.teile, N = teile.length, liste = [], n, grenz, lauf = null, luecke = 0;
    for (n = 0; n < N; n++) {
      grenz = 1 / (Math.abs(teile[n].kurve) * fliehkraft + 1e-9);
      if (grenz < 0.85) {
        if (!lauf) { lauf = { von: n, bis: n, grenze: grenz }; liste.push(lauf); }
        lauf.bis = n; lauf.grenze = Math.min(lauf.grenze, grenz); luecke = 0;
      } else if (lauf) {
        luecke++;
        if (luecke > 8) lauf = null;
      }
    }
    return liste;
  }
};
