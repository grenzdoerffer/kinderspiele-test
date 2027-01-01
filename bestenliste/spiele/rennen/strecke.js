// Baut aus den Streckendaten die Teilstuecke der Strasse (Kurven, Huegel, Randobjekte).
// Das Prinzip (Strasse aus vielen kurzen Teilstuecken mit Kurve und Hoehe) stammt aus
// "javascript-racer" von Jake Gordon (https://github.com/jakesgordon/javascript-racer,
// MIT-Lizenz). Der Code ist neu geschrieben. Lizenztext: siehe LIZENZEN.md im Hauptordner.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Strecke = {

  // Streckenfuehrung (wo die Strasse langfuehrt) und Landschaft (wie die Welt aussieht) zu einem
  // Daten-Objekt zusammenfuegen. Die Landschaft ist von der Fuehrung getrennt: jede Fuehrung passt zu jeder Landschaft.
  zusammen: function (fuehrung, landschaft) {
    var daten = {}, k;
    for (k in landschaft) if (landschaft.hasOwnProperty(k)) daten[k] = landschaft[k];
    for (k in fuehrung) if (fuehrung.hasOwnProperty(k)) daten[k] = fuehrung[k];
    daten.landschaftName = landschaft.name;
    return daten;
  },

  // daten: z. B. Rennen.Daten.sommer, technik: Rennen.Technik
  bauen: function (daten, technik) {
    var W = Rennen.Werkzeug;
    if (technik.weltSetzen) technik.weltSetzen(daten);     // Breite und Spuren dieser Welt
    var laenge = technik.segmentLaenge;
    var teile = [];
    var strecke = { daten: daten, teile: teile, segLaenge: laenge, laenge: 0, ziellinie: 0 };

    function letzteHoehe() {
      return teile.length === 0 ? 0 : teile[teile.length - 1].p2.welt.y;
    }

    function neuesTeil(kurve, hoehe) {
      var n = teile.length;
      var hell = Math.floor(n / technik.streifenLaenge) % 2 === 0;
      teile.push({
        index: n,
        p1: { welt: { y: letzteHoehe(), z: n * laenge }, kamera: {}, schirm: {} },
        p2: { welt: { y: hoehe, z: (n + 1) * laenge }, kamera: {}, schirm: {} },
        kurve: kurve,
        hell: hell,
        ziel: false,
        objekte: [],
        // Werte, die beim Zeichnen je Bild gesetzt werden:
        nebel: 1,
        hinten: 0,
        schleife: false
      });
    }

    function strassenabschnitt(ein, mitte, aus, kurve, hoehe) {
      var start = letzteHoehe();
      var ende = start + hoehe * laenge;
      var gesamt = ein + mitte + aus;
      var n;
      for (n = 0; n < ein; n++)
        neuesTeil(W.weichEin(0, kurve, n / ein), W.weichEinAus(start, ende, n / gesamt));
      for (n = 0; n < mitte; n++)
        neuesTeil(kurve, W.weichEinAus(start, ende, (ein + n) / gesamt));
      for (n = 0; n < aus; n++)
        neuesTeil(W.weichEinAus(kurve, 0, n / aus), W.weichEinAus(start, ende, (ein + mitte + n) / gesamt));
    }

    var i;
    for (i = 0; i < daten.abschnitte.length; i++) {
      var a = daten.abschnitte[i];
      strassenabschnitt(a[0], a[1], a[2], a[3], a[4]);
    }
    // Falls die Hoehen nicht aufgehen: sanft zurueck auf Null, damit es keinen Sprung gibt.
    if (Math.abs(letzteHoehe()) > laenge) {
      var rest = -letzteHoehe() / laenge;
      strassenabschnitt(40, 40, 40, 0, rest);
    }
    // Letztes Teilstueck genau auf Null setzen (keine Rundungsreste).
    teile[teile.length - 1].p2.welt.y = 0;

    strecke.laenge = teile.length * laenge;
    if (daten.hoehenSetzen) daten.hoehenSetzen(strecke, daten);   // eigenes Hoehenprofil (Bergpass)

    // Ziellinie: zwei Teilstuecke
    strecke.ziellinie = (daten.ziellinie % teile.length);
    teile[strecke.ziellinie].ziel = true;
    teile[(strecke.ziellinie + 1) % teile.length].ziel = true;

    Rennen.Strecke.objekteSetzen(strecke, daten);
    if (daten.gasse) Rennen.Strecke.gasseSetzen(strecke, daten);
    if (daten.stadt) Rennen.Strecke.stadtSetzen(strecke, daten);
    if (daten.wandHoehen) daten.wandHoehen(strecke, daten);
    if (Rennen.Schilder) Rennen.Schilder.setzen(strecke, daten);   // Kurvenschilder (schilder.js)
    return strecke;
  },

  objekteSetzen: function (strecke, daten) {
    if (daten.vielfalt) { Rennen.Strecke.objekteStreuen(strecke, daten); return; }
    var teile = strecke.teile;
    var zufall = Rennen.Werkzeug.zufallsfolge(daten.randSamen);
    var r, n, s, regel, typ, abstand, seite, seiten;
    for (r = 0; r < daten.rand.length; r++) {
      regel = daten.rand[r];
      typ = daten.objekte[regel.objekt];
      seiten = regel.seiten === 'links' ? [-1] : regel.seiten === 'rechts' ? [1] : [-1, 1];
      for (n = regel.versatz; n < teile.length; n += regel.schritt) {
        for (s = 0; s < seiten.length; s++) {
          seite = seiten[s];
          abstand = regel.abstand[0] + zufall() * (regel.abstand[1] - regel.abstand[0]);
          // kleine Streuung der Position entlang der Strasse, damit es nicht wie ein Zaun wirkt
          var nummer = (n + Math.floor(zufall() * Math.min(3, regel.schritt))) % teile.length;
          teile[nummer].objekte.push({
            name: regel.objekt,
            versatz: seite * (abstand + typ.breite / 2)
          });
        }
      }
    }
  },

  // Abwechslungsreicher Rand (Landschaft mit "vielfalt"): "rand" ist dann ein Vorrat an Objekten (mit "abstand"), je Seite
  // der Reihe nach gestreut: Abschnitte mit verschiedener Dichte, kleine Gruppen, Groesse und Spiegelung zufaellig, dieselbe Art
  // erst nach "merke" anderen wieder, Blickfaenge (Objekt mit "gross") mit Abstand. Gleiche Streckennummer = gleicher Rand.
  // Wahlweise je Welt (ohne Angabe aus): "gewicht" (Haeufigkeit je Art), "begleiter" (kleine Objekte neben einem groesseren),
  // "reihe" (zweite Reihe weiter aussen und kleiner), "fueller" (kleine einzelne dazwischen). Leere Angabe {} = Standardwerte.
  objekteStreuen: function (strecke, daten) {
    var teile = strecke.teile, N = teile.length, V = daten.vielfalt;
    var zufall = Rennen.Werkzeug.zufallsfolge((daten.randSamen ^ 0x5eed) >>> 0);
    var blickfaenge = [];   // Teilstuecke mit Blickfang, beide Seiten zusammen
    function zwischen(b) { return b[0] + zufall() * (b[1] - b[0]); }
    function frei(n) {
      for (var i = 0; i < blickfaenge.length; i++) {
        var d = Math.abs(blickfaenge[i] - n);
        if (Math.min(d, N - d) < V.blickfangAbstand) return false;
      }
      return true;
    }
    function dichteWaehlen() {
      var summe = 0, i, r;
      for (i = 0; i < V.dichten.length; i++) summe += V.dichten[i].gewicht;
      r = zufall() * summe;
      for (i = 0; i < V.dichten.length - 1; i++) { r -= V.dichten[i].gewicht; if (r <= 0) break; }
      return V.dichten[i];
    }
    function gewichtet(liste) {
      var g = V.gewicht || {}, summe = 0, i, r;
      for (i = 0; i < liste.length; i++) summe += g[liste[i].objekt] || 1;
      r = zufall() * summe;
      for (i = 0; i < liste.length - 1; i++) { r -= g[liste[i].objekt] || 1; if (r < 0) break; }
      return liste[i];
    }
    [-1, 1].forEach(function (seite) {
      var n = Math.floor(zufall() * 8), bis = 0, dichte, zuletzt = [], anfang = [];
      var i, k, wahl, regel, typ, anzahl, r, groesse, basis, abstand;
      while (n < N) {
        if (n >= bis) { dichte = dichteWaehlen(); bis = n + Math.round(zwischen(V.abschnitt)); }
        wahl = [];
        for (i = 0; i < daten.rand.length; i++) {
          regel = daten.rand[i];
          if (zuletzt.indexOf(regel.objekt) >= 0) continue;
          if (N - n < 200 && anfang.indexOf(regel.objekt) >= 0) continue;   // auch ueber die Ziellinie hinweg
          if (daten.objekte[regel.objekt].gross && !frei(n)) continue;
          wahl.push(regel);
        }
        if (!wahl.length) { n++; continue; }
        regel = gewichtet(wahl);
        typ = daten.objekte[regel.objekt];
        r = zufall();
        anzahl = typ.gross || typ.einzeln || typ.breite > 1.4 ? 1 : r < V.gruppe[0] ? 1 : r < V.gruppe[0] + V.gruppe[1] ? 2 : 3;
        basis = zwischen(V.groesse);
        abstand = zwischen(regel.abstand);
        for (k = 0; k < anzahl; k++) {
          groesse = Rennen.Werkzeug.begrenze(basis * (0.88 + 0.24 * zufall()), V.groesse[0], V.groesse[1]);
          if (n + k * 2 >= N) break;   // Gruppen nicht ueber die Ziellinie legen
          teile[n + k * 2].objekte.push({
            name: regel.objekt,
            versatz: seite * (abstand + k * typ.breite * 0.55 + typ.breite * groesse / 2),
            groesse: groesse,
            spiegel: zufall() < 0.5
          });
        }
        if (V.begleiter && (typ.gross || V.begleiter.auch.indexOf(regel.objekt) >= 0)) begleiten(n, seite, regel.objekt, abstand, typ.breite * basis);
        zuletzt.push(regel.objekt);
        if (zuletzt.length > V.merke) zuletzt.shift();
        if (anfang.length < V.merke) anfang.push(regel.objekt);
        if (typ.gross) blickfaenge.push(n);
        n += (anzahl - 1) * 2 + Math.max(1, Math.round(zwischen(dichte.schritt)));
      }
    });
    if (V.begleiter === undefined && V.reihe === undefined && V.fueller === undefined) return;
    if (V.reihe) streifen(V.reihe, { schritt: [4, 7], abstand: [3.4, 6.5], groesse: [0.5, 0.75], weit: 90 }, true);
    if (V.fueller) streifen(V.fueller, { schritt: [6, 10], abstand: [1.85, 3], groesse: [0.45, 0.7], weit: 70 }, false);

    // Kleine Objekte neben einem groesseren: leicht nach vorn oder hinten versetzt, innen oder aussen, nie in die Fahrbahn
    function begleiten(n, seite, haupt, abstand, breite) {
      var B = V.begleiter, anteil = B.anteil || 0.6, anzahl = B.anzahl || [2, 4], gr = B.groesse || [0.45, 0.75];
      var i, m, name, typ, g, innen, ab, vorher = haupt;
      if (zufall() >= anteil) return;
      m = anzahl[0] + Math.floor(zufall() * (anzahl[1] - anzahl[0] + 1));
      for (i = 0; i < m; i++) {
        do name = B.arten[Math.floor(zufall() * B.arten.length)]; while (name === vorher || name === haupt);
        vorher = name;
        typ = daten.objekte[name];
        g = zwischen(gr);
        innen = abstand + zufall() * 0.3 - typ.breite * g * 0.6;            // Innenkante links neben dem grossen ...
        ab = i % 2 === 0 ? abstand + breite * (0.7 + 0.3 * zufall()) : innen;  // ... oder rechts daneben (abwechselnd)
        dazu(n + [-1, -2, 1, 0][i % 4], seite, name, Math.max(1.85, ab), g, B.weit || 110, false);
      }
    }
    function streifen(E, standard, hinten) {
      var k, def = {};
      for (k in standard) def[k] = E[k] === undefined ? standard[k] : E[k];
      [-1, 1].forEach(function (seite) {
        var n = Math.floor(zufall() * 6), zuletzt = [], name;
        while (n < N) {
          do name = E.arten[Math.floor(zufall() * E.arten.length)]; while (zuletzt.indexOf(name) >= 0);
          zuletzt.push(name);
          if (zuletzt.length > Math.min(3, E.arten.length - 1)) zuletzt.shift();
          dazu(n, seite, name, zwischen(def.abstand), zwischen(def.groesse), def.weit, hinten);
          n += Math.max(1, Math.round(zwischen(def.schritt)));
        }
      });
    }
    // abstand = Innenkante; weit = nur bis zu so vielen Teilstuecken Entfernung zeichnen; hinten = von anderen verdeckt
    function dazu(n, seite, name, abstand, groesse, weit, hinten) {
      var o = { name: name, versatz: seite * (abstand + daten.objekte[name].breite * groesse / 2), groesse: groesse, spiegel: zufall() < 0.5, weit: weit };
      var liste = teile[(n + N) % N].objekte;
      if (hinten) liste.unshift(o); else liste.push(o);
    }
  },

  // Haeuserzeile auf beiden Seiten und Tore ueber der Strasse (Landschaft mit "gasse"). Nur Aussehen, eigene Zufallsfolge:
  // Hindernisse, Sterne und die uebrigen Randobjekte aendern sich dadurch nicht. Ab und zu ein freier Platz mit Fernblick.
  gasseSetzen: function (strecke, daten) {
    var teile = strecke.teile, N = teile.length, G = daten.gasse, n, k, name, g;
    var zufall = Rennen.Werkzeug.zufallsfolge((daten.randSamen ^ 0x6a55e) >>> 0);
    function zwischen(b) { return b[0] + zufall() * (b[1] - b[0]); }
    [-1, 1].forEach(function (seite) {
      var n = Math.floor(zufall() * 5), zuletzt = [], name, typ, g, wechsel = Math.round(zwischen(G.dicht)), platz = false, vorrat;
      while (n < N) {
        if (n >= wechsel) { platz = !platz; wechsel = n + Math.round(zwischen(platz ? G.platz : G.dicht)); }
        vorrat = platz ? G.niedrig : G.haeuser;
        do name = vorrat[Math.floor(zufall() * vorrat.length)]; while (vorrat.length > 2 && zuletzt.indexOf(name) >= 0);
        zuletzt.push(name);
        if (zuletzt.length > Math.min(2, vorrat.length - 1)) zuletzt.shift();
        typ = daten.objekte[name];
        g = zwischen(G.groesse);
        // hinter den uebrigen Objekten desselben Teilstuecks
        teile[n].objekte.unshift({ name: name, versatz: seite * (zwischen(G.abstand) + typ.breite * g / 2), groesse: g, spiegel: zufall() < 0.5 });
        n += Math.max(2, Math.round(zwischen(platz ? G.schrittPlatz : G.schritt)));
      }
    });
    var tore = [].concat(G.tor.objekt);
    for (n = Math.round(zwischen(G.tor.schritt)) >> 1; n < N - 40; n += Math.round(zwischen(G.tor.schritt)))
      teile[n].objekte.push({ name: tore[n % tore.length], versatz: 0, groesse: 1, spiegel: zufall() < 0.5, tor: true });
    // Wahlweise "kurve": grosse Objekte dicht an der Innenseite der Kurven, die Strasse biegt sichtbar um sie herum
    if (G.kurve) for (n = 0; n < N; n++) {
      k = teile[n].kurve;
      if (Math.abs(k) < G.kurve.ab) continue;
      name = G.kurve.objekte[Math.floor(zufall() * G.kurve.objekte.length)];
      g = zwischen(G.kurve.groesse);
      teile[n].objekte.push({ name: name, versatz: (k < 0 ? -1 : 1) * (zwischen(G.kurve.abstand) + daten.objekte[name].breite * g / 2), groesse: g, spiegel: zufall() < 0.5 });
      n += Math.round(zwischen(G.kurve.schritt));
    }
  },

  // Stadt neben der Hochstrasse (Landschaft mit "stadt"): nahe und ferne Haeuserreihe, Dinge auf Daechern, Flugobjekte.
  // Eigenes Feld teil.stadt (nur Aussehen, eigene Zufallsfolge): Hindernisse, Sterne und das Fahren kennen es nicht.
  // Haeuserschluchten und freie Stellen wechseln sich ab; nie zweimal hintereinander dasselbe Modell in einer Reihe.
  stadtSetzen: function (strecke, daten) {
    var teile = strecke.teile, N = teile.length, S = daten.stadt, i, n;
    var zufall = Rennen.Werkzeug.zufallsfolge((daten.randSamen ^ 0xc17) >>> 0);
    function zwischen(b) { return b[0] + zufall() * (b[1] - b[0]); }
    var offen = [], istOffen = false, bis = 0;
    for (n = 0; n < N; n++) {
      if (n >= bis) { if (n > 0) istOffen = !istOffen; bis = n + Math.round(zwischen(istOffen ? S.offen : S.dicht)); }
      offen.push(istOffen);
    }
    for (i = 0; i < N; i++) teile[i].stadt = [];
    function reihe(E, arten, seite, wahl) {
      var n = Math.floor(zufall() * E.schritt[0]), zuletzt = [], name, o;
      while (n < N) {
        do name = arten[Math.floor(zufall() * arten.length)]; while (zuletzt.indexOf(name) >= 0);
        zuletzt.push(name);
        if (zuletzt.length > Math.min(3, arten.length - 1)) zuletzt.shift();
        o = wahl(name, n);
        if (o) {
          o.name = name;
          o.versatz = seite * (o.abstand + daten.objekte[name].breite * o.groesse / 2);
          o.spiegel = zufall() < 0.5;
          teile[n].stadt.push(o);
        }
        n += Math.max(1, Math.round(zwischen(E.schritt)));
      }
    }
    [-1, 1].forEach(function (seite) {
      // zuerst die ferne Reihe, damit sie je Teilstueck hinter der nahen liegt
      reihe(S.fern, S.tuerme, seite, function (name, n) {
        if (offen[n] && zufall() < 0.6) return null;
        return { abstand: zwischen(S.fern.abstand), groesse: zwischen(S.fern.groesse), tiefe: S.tiefe, dunst: 1 };
      });
      reihe(S.nah, S.tuerme, seite, function (name, n) {
        if (offen[n]) return null;
        return { abstand: zwischen(S.nah.abstand), groesse: zwischen(S.nah.groesse), tiefe: S.tiefe, dunst: 0 };
      });
      reihe(S.dach, S.dach.arten, seite, function () {
        return { abstand: zwischen(S.dach.abstand), groesse: 0.8 + 0.4 * zufall(), tiefe: S.dach.tiefe, dunst: 0 };
      });
      reihe(S.luft, S.luft.arten, seite, function (name) {
        return { abstand: zwischen(S.luft.abstand), groesse: 0.8 + 0.4 * zufall(), tiefe: -zwischen(S.luft.hoehe[name]), dunst: 0 };
      });
    });
  },

  finde: function (strecke, z) {
    return strecke.teile[Math.floor(z / strecke.segLaenge) % strecke.teile.length];
  }
};
