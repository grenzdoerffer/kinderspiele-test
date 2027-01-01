// Setzt Hindernisse und Sterne auf die Strecke und prueft das Ergebnis.
// Was es gibt und wie es aussieht, steht in der Landschaft (landschaft-sommerwald.js);
// wie viele es sind, steht in schwierigkeit.js. Alles kommt aus der Streckennummer (daten.inhaltSamen):
// dieselbe Nummer ergibt dieselben Hindernisse und Sterne. Sterne kommen in jeder Runde wieder.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Inhalte = {

  SPUREN: [-0.667, 0, 0.667],
  AUTO_HALB: 0.105,        // halbe Breite des Autos (Auto = 0,21 Strassenhaelften breit)

  setzen: function (strecke, daten, regeln) {
    var I = Rennen.Inhalte, W = Rennen.Werkzeug;
    var teile = strecke.teile, N = teile.length;
    var zufall = W.zufallsfolge(daten.inhaltSamen);
    var n, i;
    for (n = 0; n < N; n++) if (teile[n].hoeheVorher) { teile[n].p1.welt.y = teile[n].hoeheVorher[0]; teile[n].p2.welt.y = teile[n].hoeheVorher[1]; teile[n].hoeheVorher = null; }
    if (Rennen.Tempelberg) Rennen.Tempelberg.zurueck(strecke);      // Hindernisse richten sich nach dem urspruenglichen Verlauf
    for (n = 0; n < N; n++) { teile[n].hindernisse = []; teile[n].sterne = []; }
    strecke.hindernisse = [];
    strecke.sterne = [];
    strecke.ereignisse = [];

    // Schub nach aussen in Kurven: Eigenschaft der Welt, gilt fuer Spieler, Gegner und Kurvenangaben
    regeln.fliehkraft = daten.fahren ? daten.fahren.fliehkraft : Rennen.Schwierigkeit.stufen.mittel.fliehkraft;

    // Enge Welt (Bergpass): keine Hindernisse, Rampen oder Verkehr, nur eigene Sterne
    if (daten.eng) {
      daten.sterneSetzen(strecke, daten, regeln);
      strecke.sterneProRunde = strecke.sterne.length;
      strecke.erlaubt = [];
      strecke.rampen = [];
      for (n = 0; n < N; n++) teile[n].rampe = null;
      strecke.verkehr = [];
      strecke.verkehrPlan = null;
      strecke.zonen = [];
      strecke.bergPlan = [];
      // Verkehr, Hindernisse und Rampen (bergverkehr.js)
      if (Rennen.BergVerkehr && !regeln.ohneRampen && !regeln.ohneVerkehr) Rennen.BergVerkehr.setzen(strecke, daten, regeln);
      strecke.tunnel = [];
      if (Rennen.Tunnel && !regeln.ohneRampen) Rennen.Tunnel.setzen(strecke, daten);
      return strecke;
    }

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
      // Durchfahrt: sperrt das Ereignis zusammen mit den anderen die Strasse, wird es wieder weggenommen (die Strecke bleibt
      // sonst, wie sie war: die Zufallszahlen sind schon verbraucht)
      if (regeln.durchfahrt && !I.durchfahrbar(strecke, regeln, a, (a + spanne - 1) % N)) {
        for (k = ereignis.objekte.length - 1; k >= 0; k--) {
          var weg = ereignis.objekte[k], liste = teile[weg.seg].hindernisse;
          liste.splice(liste.indexOf(weg), 1);
          strecke.hindernisse.pop();
        }
        continue;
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
    if (regeln.durchfahrtBequem) I.entzerren(strecke, regeln);
    // --- Sprungrampen (rampen.js): raeumen Landebereiche frei; der Streckengenerator prueft ohne sie, damit der Verlauf je Nummer bleibt ---
    strecke.rampen = [];
    for (n = 0; n < N; n++) teile[n].rampe = null;
    if (Rennen.Rampen && !regeln.ohneRampen) Rennen.Rampen.setzen(strecke, daten);
    // --- Tunnel (nur Aussehen; nach den Rampen, weil kein Sprung hineinreichen darf) ---
    if (Rennen.Tunnel && !regeln.ohneRampen) { Rennen.Tunnel.setzen(strecke, daten); Rennen.Einschnitt.setzen(strecke, daten); if (Rennen.Tempelberg) Rennen.Tempelberg.setzen(strecke, daten); if (Rennen.Planetleben) Rennen.Planetleben.setzen(strecke, daten); }
    if (Rennen.Marke) Rennen.Marke.setzen(strecke, daten);
    // --- Pfeilwinkel auf der Hochstrasse (nur Aussehen; nach Hindernissen, Rampen und Tunneln) ---
    if (Rennen.Hochstrasse) Rennen.Hochstrasse.pfeileSetzen(strecke, daten);
    // --- Verkehr (nach den Hindernissen: es richtet sich nach ihnen, die Hindernisse bleiben dadurch unveraendert) ---
    strecke.verkehr = [];
    if (Rennen.Verkehr) Rennen.Verkehr.erzeuge(strecke, daten, regeln);
    return strecke;
  },

  // Wo Hindernisse stehen duerfen (Kurven, Kuppen und Startaufstellung ausgenommen).
  erlaubteStellen: function (strecke, R) {
    var I = Rennen.Inhalte;
    var teile = strecke.teile, N = teile.length;
    var erlaubt = [], n, k, ok, d;
    var hoehen = I.hoehen(strecke), kurven = new Float64Array(N);
    for (n = 0; n < N; n++) kurven[n] = Math.abs(teile[n].kurve);
    var tiefen = [25, 35, 45, R.sichtVorher];
    for (n = 0; n < N; n++) {
      ok = true;
      d = (n - strecke.ziellinie + N) % N;
      if (d < R.freiNachStart || d > N - R.freiVorStart) ok = false;
      for (k = -R.kurveUmkreis; ok && k <= R.kurveUmkreis; k++)
        if (kurven[(n + k + N) % N] > R.maxKurve) ok = false;
      for (k = 0; ok && k < tiefen.length; k++)
        if (!I.sichtbarVon(strecke, n, tiefen[k], hoehen)) ok = false;
      erlaubt.push(ok);
    }
    return erlaubt;
  },

  // Bleibt zwischen den harten Hindernissen immer ein Weg? Geprueft wird von "umblick" Teilstuecken vor dem Ereignis (von bis bis)
  // bis "umblick" danach. Ein Auto, das bei Vollgas lenkt, muss immer in einer freien Luecke (mindestens "luecke" Autobreiten
  // zwischen den Hindernissen) bleiben koennen, und jede Luecke muss von einer Luecke davor aus erreichbar sein.
  // Die Stellen, an denen man sein kann, sind Streifen [links, rechts] (Mitte des Autos, Strasse = -1 bis 1).
  durchfahrbar: function (strecke, regeln, von, bis, streng) {
    var I = Rennen.Inhalte, T = Rennen.Technik, D = streng || regeln.durchfahrt;
    var teile = strecke.teile, N = teile.length;
    var lenk = T.lenkTempo * D.lenkZuschlag * T.segmentLaenge / T.hoechstTempo;                 // seitlich je Teilstueck
    var breit = (D.luecke - 1) * T.autoBreiteBasis;              // so breit muss der freie Streifen fuer die Mitte des Autos sein
    var anfang = von - D.umblick, ende = (bis < von ? bis + N : bis) + D.umblick;
    var cur = [[-1, 1]], s, n, k, i, j, o, sperr, frei, neu, drift, a, b, lo, hi, q, w;
    var laenge = ende - anfang + 1, weit = D.reaktion + 2, sperrAn = new Array(laenge);
    // Zuerst jedes harte Hindernis einmal in die Teilstuecke eintragen, in denen es das Auto beruehren kann
    // (eines davor bis zwei dahinter, dazu der Sicherheitsabstand "reaktion")
    for (q = anfang - weit; q <= ende + weit; q++) {
      sperr = teile[((q % N) + N) % N].hindernisse;
      for (i = 0; i < sperr.length; i++) {
        o = sperr[i];
        if (o.wirkung !== 'hart' && !D.pfuetzen) continue;
        lo = o.x - o.treffer - I.AUTO_HALB; hi = o.x + o.treffer + I.AUTO_HALB;
        for (w = Math.max(anfang, q - 2 - D.reaktion); w <= Math.min(ende, q + 1 + D.reaktion); w++) {
          if (!sperrAn[w - anfang]) sperrAn[w - anfang] = [];
          sperrAn[w - anfang].push(lo, hi);
        }
      }
    }
    for (s = anfang; s <= ende; s++) {
      n = ((s % N) + N) % N;
      frei = [[-1, 1]];
      sperr = sperrAn[s - anfang];
      if (sperr) {
        for (q = 0; q < sperr.length; q += 2) {
          lo = sperr[q]; hi = sperr[q + 1];
          neu = [];
          for (j = 0; j < frei.length; j++) {
            if (hi <= frei[j][0] || lo >= frei[j][1]) { neu.push(frei[j]); continue; }
            if (lo > frei[j][0]) neu.push([frei[j][0], lo]);
            if (hi < frei[j][1]) neu.push([hi, frei[j][1]]);
          }
          frei = neu;
        }
      }
      drift = T.lenkTempo * D.kurveTempo * teile[n].kurve * regeln.fliehkraft * T.segmentLaenge / T.hoechstTempo;   // die Fliehkraft schiebt nach aussen
      neu = [];
      for (i = 0; i < frei.length; i++) {
        if (frei[i][1] - frei[i][0] < breit) continue;            // zu schmal
        for (j = 0; j < cur.length; j++) {
          a = Math.max(frei[i][0], cur[j][0] - lenk - drift);
          b = Math.min(frei[i][1], cur[j][1] + lenk - drift);
          if (b - a >= 0) neu.push([a, b]);
        }
      }
      if (neu.length === 0) return false;
      cur = neu;
      if (cur.length > 8) cur = I.verschmelze(cur);
    }
    return true;
  },

  // Zu enge Stellen oeffnen (regeln.durchfahrtBequem): erst Pfuetzen in der Naehe wegnehmen, reicht das nicht, das Ereignis selbst.
  // Nach allem Zufall, damit die uebrige Strecke je Nummer gleich bleibt.
  entzerren: function (strecke, regeln) {
    var I = Rennen.Inhalte, D = regeln.durchfahrtBequem, N = strecke.teile.length;
    function raus(o) {
      var l = strecke.teile[o.seg].hindernisse;
      l.splice(l.indexOf(o), 1);
      strecke.hindernisse.splice(strecke.hindernisse.indexOf(o), 1);
    }
    function einzeln(o) {
      raus(o);
      strecke.ereignisse = strecke.ereignisse.filter(function (e) {
        e.objekte = e.objekte.filter(function (p) { return p !== o; });
        return e.objekte.length > 0;
      });
    }
    function weg(e) {
      e.objekte.forEach(raus);
      strecke.ereignisse.splice(strecke.ereignisse.indexOf(e), 1);
    }
    function eng(e) { return !I.durchfahrbar(strecke, regeln, e.von, e.bis, D); }
    function hart(e) { return e.objekte.some(function (o) { return o.wirkung === 'hart'; }); }
    strecke.ereignisse.slice().forEach(function (e) {
      if (!hart(e) || !eng(e)) return;
      strecke.ereignisse.filter(function (p) {
        var d = Math.abs(p.von - e.von);
        return !hart(p) && Math.min(d, N - d) <= D.umblick + 15;
      }).forEach(function (p) { if (eng(e)) weg(p); });
      if (eng(e)) weg(e);
    });
    // Harte Hindernisse dicht hintereinander: von vorn gesehen darf nicht fast die ganze Strasse versperrt sein, sonst faellt das hintere weg
    var alle = strecke.hindernisse.filter(function (o) { return o.wirkung === 'hart'; }).sort(function (a, b) { return a.seg - b.seg; }), bleibt = [];
    alle.forEach(function (o) {
      var nah = bleibt.filter(function (p) { var d = Math.abs(p.seg - o.seg); return Math.min(d, N - d) <= D.dicht; });
      var ende = -1, frei = 0;
      if (nah.length) {
        nah.concat(o).sort(function (a, b) { return a.x - a.treffer - b.x + b.treffer; }).forEach(function (p) {
          frei = Math.max(frei, p.x - p.treffer - ende);
          ende = Math.max(ende, p.x + p.treffer);
        });
        if (Math.max(frei, 1 - ende) < D.freiMindestens * Rennen.Technik.autoBreiteBasis) { einzeln(o); return; }
      }
      bleibt.push(o);
    });
  },

  verschmelze: function (liste) {
    liste.sort(function (p, q) { return p[0] - q[0]; });
    var m = [], i, t;
    for (i = 0; i < liste.length; i++) {
      t = liste[i];
      if (m.length && t[0] <= m[m.length - 1][1] + 1e-9) m[m.length - 1][1] = Math.max(m[m.length - 1][1], t[1]);
      else m.push([t[0], t[1]]);
    }
    return m;
  },

  // Hoehe des Fusses jedes Teilstuecks (schneller als jedes Mal durch die Teilstuecke zu greifen)
  hoehen: function (strecke) {
    var teile = strecke.teile, N = teile.length, h = new Float64Array(N), n;
    for (n = 0; n < N; n++) h[n] = teile[n].p1.welt.y;
    return h;
  },

  // Sieht man den Fuss von Teilstueck n aus der Kamera, die D Teilstuecke davor steht?
  // hoehen: fertige Liste aus hoehen() (wenn man viele Stellen prueft), sonst wird sie gebaut.
  sichtbarVon: function (strecke, n, D, hoehen) {
    var N = strecke.teile.length, L = strecke.segLaenge;
    var h = hoehen || Rennen.Inhalte.hoehen(strecke);
    var c = (n - D + N) % N;
    var yKamera = h[c] + Rennen.Technik.kameraHoehe;
    var hoechste = -Infinity, k, s;
    for (k = 1; k < D; k++) {
      s = (h[(c + k) % N] - yKamera) / (k * L);
      if (s > hoechste) hoechste = s;
    }
    s = (h[n] - yKamera) / (D * L);
    return s >= hoechste - 1e-9;
  },

  // Prueft: An jeder Stelle bleibt eine Luecke, und man kommt mit der Lenkgeschwindigkeit
  // von jeder freien Stelle zur naechsten Luecke (hoechstes Tempo, ohne Bremsen).
  pruefen: function (strecke) {
    var I = Rennen.Inhalte, T = Rennen.Technik;
    var teile = strecke.teile, N = teile.length;
    var SCHRITT = 0.0185, ZELLEN = Math.round(2 / SCHRITT) + 1;
    var reichweite = 2;      // Zellen je Teilstueck = 0,037 = Lenktempo / 60
    var frei = [], hartAn = [], n, i, k, o, hart, zaehler, besteBreite, lauf, minBreite = 9, minSpuren = 9, leer = 0;
    var spurenFrei, lanes, alleFrei = new Uint8Array(ZELLEN).fill(1);

    for (n = 0; n < N; n++) {
      hart = [];
      for (k = -1; k <= 1; k++) {
        zaehler = teile[(n + k + N) % N].hindernisse;
        for (i = 0; i < zaehler.length; i++) if (zaehler[i].wirkung === 'hart') hart.push(zaehler[i]);
      }
      if (hart.length === 0) { frei.push(alleFrei); hartAn.push(false); continue; }   // nichts im Weg: alles frei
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
      hartAn.push(hart.length > 0);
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
    var stellen = 0, schlecht = -1, voll = false;
    for (i = 0; i < ZELLEN; i++) if (!erreicht[i]) break;
    voll = (i === ZELLEN);
    for (n = 1; n < 2 * N; n++) {
      var f2 = frei[n % N];
      // Abkuerzung: Ist alles erreichbar und die Stelle ganz frei, aendert sich nichts
      if (voll && !hartAn[n % N]) continue;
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
      voll = (alle === ZELLEN);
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
