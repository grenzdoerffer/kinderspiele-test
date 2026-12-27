// Bergpass: Verkehr in beide Richtungen, Hindernisse und Sprungrampen (nur Welten mit daten.eng).
// Zwei Spuren: rechts (+0.5) unsere Richtung, links (-0.5) der Gegenverkehr.
//
// Zonen (setzen): Stellen mit Hindernis oder Rampe. Alles folgt aus der Streckennummer.
// Verkehr (schritt): Die Fahrzeuge werden ausser Sichtweite vor dem Spieler eingesetzt und fahren mit festem Tempo.
//   - Gegenverkehr wird nur eingesetzt, wenn er an jeder Zone vorbei ist, bevor der Spieler dort sein kann.
//   - Langsame Fahrzeuge weichen Hindernis oder Rampe auf die linke Spur aus, aber erst, wenn dort frei ist
//     (sonst warten sie davor). Kein Fahrzeug faehrt in ein anderes.
// Gegner (gegner, trennen): ueberholen nur in Luecken und koennen durch kein Fahrzeug hindurch.
// Alle Laengen in Teilstuecken (L), Wege in Welteinheiten ab der Ziellinie, Tempo als Anteil des Hoechsttempos.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.BergVerkehr = {

  RECHTS: 0.5,
  LINKS: -0.5,
  VORAUS: 235,             // hier wird eingesetzt (ausser Sicht: gezeichnet wird bis 218)
  SICHER: 210,             // naeher vor einer Rampe wird kein Gegenverkehr mehr eingesetzt (er koennte sonst beim Sprung dort sein)
  TREFFZEIT: 3.0,          // Hindernis rechts: so viele Sekunden muessen Spieler und Gegenverkehr dort mindestens auseinander sein
  ERSTER_GEGEN: 8,         // Sekunden nach dem Start ohne Gegenverkehr

  // Fahrzeuge: Bild (bilder/bergpass/), gezeichnete Breite (halbe Fahrbahn = 1), halbe Breite der Trefferflaeche
  ARTEN: {
    heuwagen:     { richtung: 1, breite: 0.50, halb: 0.21 },
    bergbus:      { richtung: 1, breite: 0.50, halb: 0.21 },
    'lkw-vorn':   { richtung: -1, breite: 0.50, halb: 0.21 },
    'gelb-vorn':  { richtung: -1, breite: 0.44, halb: 0.18 },
    'camper-vorn': { richtung: -1, breite: 0.46, halb: 0.19 }
  },
  NAMEN: ['heuwagen', 'bergbus', 'lkw-vorn', 'gelb-vorn', 'camper-vorn'],      // Reihenfolge fuer die Nachrichten zu zweit
  LANGSAM: ['heuwagen', 'bergbus'],
  ENTGEGEN: ['lkw-vorn', 'gelb-vorn', 'camper-vorn'],
  BREMSEN: 0.3,                     // so sanft halten Fahrzeuge vor einem Hindernis (Anteil je Sekunde): der Spieler dahinter bremst auch sanft
  TEMPO_LANGSAM: [0.35, 0.45],
  TEMPO_GEGEN: [0.2, 0.4],
  // Sekunden zwischen zwei Fahrzeugen des Gegenverkehrs: dicht oder mit Luecke (nie mehr als zweimal dicht)
  DICHT: [1.4, 2.2],
  LUECKE: [3.4, 4.8],
  SPURZEIT: 1.0,           // Sekunden fuer einen Spurwechsel eines Fahrzeugs
  ANZAHL: 14,              // so viele Fahrzeuge gibt es hoechstens zugleich

  // ---------------------------------------------------------------------------------------------
  // Aufstellen: Rampen und Hindernisse (beim Bauen der Strecke)
  // ---------------------------------------------------------------------------------------------
  HINDERNIS: {
    steinschlag: { breite: 0.62, treffer: 0.2 },
    felsbrocken: { breite: 0.48, treffer: 0.18 },
    absperrung:  { breite: 0.58, treffer: 0.2 }
  },

  setzen: function (strecke, daten, regeln) {
    var B = Rennen.BergVerkehr, W = Rennen.Werkzeug, I = Rennen.Inhalte, R = Rennen.Rampen;
    var teile = strecke.teile, N = teile.length, L = strecke.segLaenge, z = strecke.ziellinie;
    var zufall = W.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 2246822519) + 977) >>> 0);
    var hoehen = I.hoehen(strecke), n, k, q;
    strecke.zonen = [];
    strecke.hindernisse = [];
    strecke.rampen = [];
    strecke.ereignisse = [];
    function ab(seg) { return (seg - z + N) % N; }
    function kurveMax(von, bis) {
      var m = 0, i;
      for (i = von; i <= bis; i++) m = Math.max(m, Math.abs(teile[(i + N) % N].kurve));
      return m;
    }
    function abstandOk(seg, min) {
      return strecke.zonen.every(function (o) { var d = Math.abs(o.seg - seg); return Math.min(d, N - d) >= min; });
    }
    function mischen(a) {
      var i, j, t;
      for (i = a.length - 1; i > 0; i--) { j = Math.floor(zufall() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }

    // Rampen: auf geraden Stuecken, rechte Spur. Anfahrt, Flug und Landung gerade, danach keine Kehre.
    var moeglich = [], stufe, STUFEN = [[40, 110], [30, 100]];
    for (stufe = 0; stufe < STUFEN.length && !moeglich.length; stufe++) {
      for (n = 0; n < N; n++) {
        var d = ab(n);
        if (d < 260 || d > N - 220) continue;
        if (kurveMax(n - STUFEN[stufe][0], n + STUFEN[stufe][1]) > 0.02) continue;
        if (kurveMax(n + STUFEN[stufe][1], n + 150) >= 3) continue;
        if (!I.sichtbarVon(strecke, n, 40, hoehen) || !I.sichtbarVon(strecke, n, 20, hoehen)) continue;
        moeglich.push(n);
      }
    }
    var rampenZahl = zufall() < 0.6 ? 2 : 1;
    mischen(moeglich);
    for (k = 0; k < moeglich.length && strecke.rampen.length < rampenZahl; k++) {
      n = moeglich[k];
      if (!abstandOk(n, 600)) continue;
      var r = { id: strecke.rampen.length, seg: n, z: n * L, lippe: (n + R.LAENGE) * L, spur: 1, x: B.RECHTS };
      strecke.rampen.push(r);
      strecke.zonen.push({ art: 'rampe', seg: n, von: n - 40, bis: n + 130, x: B.RECHTS });
    }

    // Hindernisse: 5 bis 8 (bei niedrigem Niveau weniger), meist rechts, frueh sichtbar, nie in oder kurz vor Kehren
    var niveau = regeln.niveau === undefined ? 8 : regeln.niveau;
    var soll = 5 + Math.round(3 * Math.min(1, niveau / 6));
    var stellen = [];
    for (n = 0; n < N; n++) {
      var a = ab(n);
      if (a < 260 || a > N - 90) continue;
      if (kurveMax(n - 60, n + 35) > 1 || kurveMax(n + 35, n + 70) >= 4) continue;
      if (!I.sichtbarVon(strecke, n, 30, hoehen) || !I.sichtbarVon(strecke, n, 55, hoehen)) continue;
      stellen.push(n);
    }
    mischen(stellen);
    var namen = Object.keys(B.HINDERNIS), versatz = Math.floor(zufall() * 3), abstaende = [300, 230, 170, 130], s;
    var linksZahl = 0, hind = [];
    for (s = 0; s < abstaende.length && hind.length < soll; s++) {
      for (k = 0; k < stellen.length && hind.length < soll; k++) {
        n = stellen[k];
        var frei = strecke.zonen.every(function (o) {
          var q = (n - o.seg + N + Math.floor(N / 2)) % N - Math.floor(N / 2);
          if (o.art === 'rampe') return q < -110 || q > 200;
          return Math.abs(q) >= abstaende[s];
        });
        if (!frei) continue;
        var links = linksZahl < 1 && zufall() < 0.2;
        var name = namen[(hind.length + versatz) % namen.length], H = B.HINDERNIS[name];
        var o = { id: hind.length, name: name, x: links ? B.LINKS : B.RECHTS, seg: n, z: n * L, treffer: H.treffer, wirkung: 'hart' };
        if (links) linksZahl++;
        hind.push(o);
        strecke.zonen.push({ art: 'hindernis', seg: n, von: n - 40, bis: n + 14, x: o.x });
      }
    }
    for (k = 0; k < hind.length; k++) {
      teile[hind[k].seg].hindernisse.push(hind[k]);
      strecke.hindernisse.push(hind[k]);
      strecke.ereignisse.push({ von: hind[k].seg, bis: hind[k].seg, muster: 'einzeln', objekte: [hind[k]] });
    }

    // Sterne: nicht in und vor Hindernissen, nicht in der Rampenspur; dafuer Sterne im Bogen ueber jeder Rampe
    strecke.sterne = strecke.sterne.filter(function (st) {
      var weg = strecke.zonen.some(function (o) {
        var q = (st.seg - o.seg + N + Math.floor(N / 2)) % N - Math.floor(N / 2);
        if (Math.abs(st.x - o.x) >= 0.45) return false;
        return o.art === 'rampe' ? q >= -12 && q <= 100 : q >= -12 && q <= 8;
      });
      if (weg) { var l = teile[st.seg].sterne; l.splice(l.indexOf(st), 1); }
      return !weg;
    });
    var voll = R.weite(Rennen.Technik.hoechstTempo), treffer = daten.sterne.art.treffer * Rennen.Technik.breitenFaktor;
    strecke.rampen.forEach(function (ra) {
      teile[ra.seg].rampe = ra;
      R.STERNE_BEI.forEach(function (p) {
        var zz = ra.lippe + p * voll, seg = Math.floor(zz / L) % N;
        var st = { id: 0, x: ra.x, seg: seg, z: seg * L, treffer: Math.max(treffer, 0.3), h: Math.round(R.hoeheBei(p, 1)), rampe: ra.id };
        teile[seg].sterne.push(st);
        strecke.sterne.push(st);
      });
    });
    for (q = 0; q < strecke.sterne.length; q++) strecke.sterne[q].id = q;
    strecke.sterneProRunde = strecke.sterne.length;

    // Langsame Fahrzeuge: an diesen Wegen (je Runde) wird eines eingesetzt
    var plan = [], p = 330 + Math.floor(zufall() * 120);
    while (p < N - 60) {
      plan.push({ seg: p, name: B.LANGSAM[Math.floor(zufall() * 2)], tempo: B.TEMPO_LANGSAM[0] + zufall() * (B.TEMPO_LANGSAM[1] - B.TEMPO_LANGSAM[0]) });
      p += 220 + Math.floor(zufall() * 140);
    }
    strecke.bergPlan = plan;
    strecke.verkehr = [];
    strecke.verkehrPlan = null;
  },

  // ---------------------------------------------------------------------------------------------
  // Im Rennen
  // ---------------------------------------------------------------------------------------------

  neu: function (r) {
    var B = Rennen.BergVerkehr, S = r.strecke, liste = [], i;
    var n = B.ANZAHL + (r.fern ? 8 : 0);        // zu zweit braucht jeder vor sich Verkehr
    for (i = 0; i < n; i++)
      liste.push({ art: 'verkehr', id: i, typ: 'heuwagen', richtung: 1, x: B.RECHTS, xZiel: B.RECHTS, blinker: 0, weg: 0,
                   tempo: 0, wunsch: 0, halb: 0.2, treffer: 0.2, deck: 1, aktiv: false, nr: 0 });
    r.berg = B.zustand(r, 0);
    r.bergFern = {};
    return liste;
  },

  // Was als Naechstes vor einem Menschen eingesetzt wird (allein gibt es nur einen)
  zustand: function (r, nr) {
    return {
      zufall: Rennen.Werkzeug.zufallsfolge((Math.imul((r.strecke.daten.inhaltSamen | 0) + 31, 2654435761) + (r.zufallsSamen | 0) + nr * 7919) >>> 0),
      naechsteZeit: Rennen.BergVerkehr.ERSTER_GEGEN, tempoGegen: null, dichtFolge: 0, runde: 0, k: 0, nr: 0
    };
  },

  // Abstand des Weges von "bezug" aus, ueber die Runde hinweg (-halbe Runde bis +halbe Runde)
  rel: function (S, weg, bezug) {
    var d = weg - bezug;
    return d - S.laenge * Math.round(d / S.laenge);
  },

  zonenWeg: function (S, seg) {
    var N = S.teile.length;
    return (((seg - S.ziellinie) % N + N) % N) * S.segLaenge;
  },

  // Fahrzeug auf einer Spur (linke true/false) zwischen den Wegen a und b (absolut)?
  belegt: function (r, links, a, b, ohne) {
    var V = r.verkehr, i, v, d, S = r.strecke, m = (a + b) / 2, h = (b - a) / 2;
    for (i = 0; i < V.length; i++) {
      v = V[i];
      if (!v.aktiv || v === ohne || (links ? v.x > 0.15 : v.x < -0.15)) continue;
      d = Rennen.BergVerkehr.rel(S, v.weg, m);
      if (Math.abs(d) <= h) return v;
    }
    return null;
  },

  frei: function (r) {
    var V = r.verkehr, i;
    for (i = 0; i < V.length; i++) if (!V[i].aktiv) return V[i];
    return null;
  },

  einsetzen: function (r, name, weg, tempo) {
    var B = Rennen.BergVerkehr, v = B.frei(r), A = B.ARTEN[name];
    if (!v) return null;
    v.aktiv = true; v.typ = name; v.richtung = A.richtung; v.weg = weg; v.halb = A.halb; v.treffer = A.halb;
    v.x = v.xZiel = A.richtung > 0 ? B.RECHTS : B.LINKS;
    v.blinker = 0; v.wunsch = v.tempo = tempo * Rennen.Technik.hoechstTempo; v.nr = ++r.berg.nr;
    return v;
  },

  // Gegner auf der linken Spur zwischen den Wegen a und b?
  gegnerLinks: function (r, a, b) {
    var i, g, S = r.strecke, m = (a + b) / 2, h = (b - a) / 2;
    for (i = 0; i < r.gegner.length; i++) {
      g = r.gegner[i];
      if ((g.x < 0.1 || (g.zielX < 0 && g.tempo > 0.15 * Rennen.Technik.hoechstTempo)) && Math.abs(Rennen.BergVerkehr.rel(S, g.weg, m)) <= h) return true;
    }
    return false;
  },

  // Darf jetzt Gegenverkehr mit dem Tempo "tempo" (Anteil) eingesetzt werden? Er faehrt nie durch ein Hindernis auf der linken Spur,
  // ist nie an einer Rampe, waehrend dort gesprungen wird, und trifft bei einem Hindernis rechts nicht gerade dann ein, wenn man ausweicht.
  // vorn = der Mensch, vor dem eingesetzt wird; trupp = alle, die denselben Verkehr sehen (vorn und dicht dahinter)
  gegenErlaubt: function (r, tempo, vorn, trupp) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, p = vorn.weg, i, o, k;
    for (k = 0; k < trupp.length; k++) if (!B.wegFrei(r, tempo, trupp[k], p - trupp[k].weg)) return false;
    for (i = 0; i < r.gegner.length; i++)
      if (r.gegner[i].halt && Math.abs(B.rel(S, r.gegner[i].weg, p)) < 120 * L) return false;
    // weicht gerade ein langsames Fahrzeug aus (oder will es), kommt kein neuer Gegenverkehr
    for (i = 0; i < r.verkehr.length; i++) {
      o = r.verkehr[i];
      if (o.aktiv && o.richtung > 0 && (o.xZiel < 0 || o.blinker !== 0)) return false;
    }
    var s = p + B.VORAUS * L;
    return !B.belegt(r, true, s - 50 * L, s + 50 * L) && !B.gegnerLinks(r, s - 90 * L, s + 15 * L);
  },

  // Der Teil davon, der fuer jeden Menschen einzeln gilt. mehr = so weit faehrt sp hinter dem vordersten
  wegFrei: function (r, tempo, sp, mehr) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, p = sp.weg, i, o, von, bis;
    for (i = 0; i < S.zonen.length; i++) {
      o = S.zonen[i];
      von = B.rel(S, B.zonenWeg(S, o.von), p);
      bis = von + (o.bis - o.von) * L;
      if (bis < 0) continue;
      if (o.x < 0) { if (von <= (B.VORAUS + 20) * L + mehr) return false; }
      else if (o.art === 'rampe') { if (von < B.SICHER * L + mehr) return false; }
      else if (von < (B.VORAUS + 20) * L + mehr) {
        // Ankunft am Hindernis: wir (mit dem jetzigen Tempo, mindestens 40 Prozent) und der Gegenverkehr
        var h = Rennen.Technik.hoechstTempo, stelle = von + 40 * L;
        var wir = Math.max(0, stelle) / Math.max(sp.tempo, 0.4 * h), er = (B.VORAUS * L + mehr - stelle) / (tempo * h);
        if (Math.abs(wir - er) < B.TREFFZEIT) return false;
      }
    }
    // wartet jemand (wir fahren sehr langsam, ein Gegner steht vor einem Hindernis), kommt nichts Neues: die Gegenspur wird frei
    return !(sp.tempo < 0.25 * Rennen.Technik.hoechstTempo && r.zeit > B.ERSTER_GEGEN);
  },

  // Ein Rechenschritt, vor den Autos
  schritt: function (r, dt) {
    var B = Rennen.BergVerkehr, L = r.strecke.segLaenge, h = Rennen.Technik.hoechstTempo, V = r.verkehr, i, k, v, da;
    // Wer den Vordermann nicht sehen kann, bekommt eigenen Verkehr
    var leute = Rennen.Rennlauf.menschen(r).sort(function (a, b) { return b.weg - a.weg; }), weit = (B.VORAUS + 60) * L;
    for (i = 0; i < leute.length; i = k) {
      for (k = i + 1; k < leute.length && leute[k - 1].weg - leute[k].weg <= weit;) k++;
      B.fuellen(r, leute[i], leute.slice(i, k));
    }

    for (i = 0; i < V.length; i++) {
      v = V[i];
      if (!v.aktiv) continue;
      da = false;
      for (k = 0; k < leute.length && !da; k++) {
        var rel = v.weg - leute[k].weg;
        da = !(rel < -(v.richtung > 0 ? 30 : 14) * L || rel > weit);
      }
      if (!da) { v.aktiv = false; continue; }
      var ziel = v.wunsch;
      if (v.richtung > 0) ziel = B.ausweichen(r, v, ziel, dt);
      ziel = Math.min(ziel, B.tempoHinter(r, v));
      v.tempo += Rennen.Werkzeug.begrenze(ziel - v.tempo, -2 * h * dt, 0.3 * h * dt);
      if (v.tempo < 0) v.tempo = 0;
      v.weg += v.richtung * v.tempo * dt;
    }
  },

  // Neue Fahrzeuge ausser Sichtweite vor dem Menschen sp
  fuellen: function (r, sp, trupp) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge;
    var z = !sp.fern ? r.berg : r.bergFern[sp.nr] || (r.bergFern[sp.nr] = B.zustand(r, sp.nr));

    // langsame Fahrzeuge nach Plan
    var plan = S.bergPlan;
    while (plan.length && z.runde < r.regeln.runden) {
      var e = plan[z.k], s = z.runde * S.laenge + e.seg * L;
      if (s > sp.weg + B.VORAUS * L) break;
      if (++z.k >= plan.length) { z.k = 0; z.runde++; }
      if (s < sp.weg + (B.VORAUS - 3) * L) continue;            // zu spaet (nie ins Bild springen)
      if (!B.langsamErlaubt(r, s)) continue;
      B.einsetzen(r, e.name, s, e.tempo);
    }

    // Gegenverkehr nach Zeit
    if (r.zeit >= z.naechsteZeit) {
      var zf = z.zufall;
      if (z.tempoGegen === null) z.tempoGegen = B.TEMPO_GEGEN[0] + zf() * (B.TEMPO_GEGEN[1] - B.TEMPO_GEGEN[0]);
      if (!B.gegenErlaubt(r, z.tempoGegen, sp, trupp)) z.naechsteZeit = r.zeit + 0.25;
      else {
        B.einsetzen(r, B.ENTGEGEN[Math.floor(zf() * 3)], sp.weg + B.VORAUS * L, z.tempoGegen);
        z.tempoGegen = null;
        var dicht = z.dichtFolge < 2 && zf() < 0.5, bereich = dicht ? B.DICHT : B.LUECKE;
        z.dichtFolge = dicht ? z.dichtFolge + 1 : 0;
        var niveau = r.regeln.niveau === undefined ? 8 : r.regeln.niveau;
        var mal = 1 + 0.7 * Math.max(0, 6 - niveau) / 6;            // niedriges Niveau: weniger Gegenverkehr
        z.naechsteZeit = r.zeit + (bereich[0] + zf() * (bereich[1] - bereich[0])) * mal;
      }
    }
  },

  langsamErlaubt: function (r, s) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, i, o, von, bis;
    for (i = 0; i < S.zonen.length; i++) {
      o = S.zonen[i];
      von = B.rel(S, B.zonenWeg(S, o.von), s);
      bis = von + (o.bis - o.von) * L;
      if (von < 60 * L && bis > -10 * L) return false;
    }
    if (B.belegt(r, false, s - 60 * L, s + 60 * L)) return false;
    for (i = 0; i < r.gegner.length; i++)
      if (Math.abs(B.rel(S, r.gegner[i].weg, s)) < 15 * L) return false;
    return true;
  },

  // Langsames Fahrzeug: an Hindernis oder Rampe links vorbei. Gibt das Wunschtempo zurueck.
  ausweichen: function (r, v, ziel, dt) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, h = Rennen.Technik.hoechstTempo, leute = Rennen.Rennlauf.menschen(r);
    var i, o, von, bis, zone = null, zVon = 0;
    for (i = 0; i < S.zonen.length; i++) {
      o = S.zonen[i];
      if (o.x < 0) continue;
      von = B.rel(S, B.zonenWeg(S, o.von), v.weg);
      bis = von + (o.bis - o.von) * L;
      if (bis > 0 && von < 60 * L) { zone = o; zVon = von; break; }
    }
    var wunsch = v.x;
    if (zone) {
      if (v.xZiel > 0) {
        v.blinker = -1;
        var platz = !B.belegt(r, true, v.weg - 40 * L, v.weg + 320 * L, v) && !leute.some(function (sp) {
          var dSp = B.rel(S, sp.weg, v.weg);
          return sp.x < 0.15 && dSp > -60 * L && dSp < 15 * L;
        }) && !B.gegnerLinks(r, v.weg - 20 * L, v.weg + 20 * L);
        if (platz) v.xZiel = B.LINKS;
        else {                                                    // davor warten
          var weg = Math.max(0, zVon - 4 * L);
          ziel = Math.min(ziel, Math.sqrt(2 * B.BREMSEN * h * weg));
        }
      }
    } else if (v.xZiel < 0) {
      // liegt links voraus ein Hindernis, wird davor gewartet, bis rechts Platz ist
      for (i = 0; i < S.zonen.length; i++) {
        o = S.zonen[i];
        if (o.x > 0) continue;
        von = B.rel(S, B.zonenWeg(S, o.von), v.weg);
        if (von + (o.bis - o.von) * L > 0 && von < 60 * L) ziel = Math.min(ziel, Math.sqrt(2 * B.BREMSEN * h * Math.max(0, von - 4 * L)));
      }
      // nie knapp vor ein schnelleres Auto von hinten einscheren (Bremsweg, auch mit Turbo)
      var neben = leute.some(function (sp) {
        var d = B.rel(S, sp.weg, v.weg), dv = Math.max(0, (sp.turbo > 0 ? Math.max(sp.tempo, 1.35 * h) : sp.tempo) - v.tempo);
        return Math.abs(d) < 4 * L || (d < (sp.x > -0.15 ? 8 * L : 0) && d > -(dv * dv / (0.6 * h) + 0.4 * dv + 5 * L));
      });
      for (i = 0; i < r.gegner.length && !neben; i++)
        if (r.gegner[i].x > -0.15 && Math.abs(B.rel(S, r.gegner[i].weg, v.weg)) < 5 * L) neben = true;
      v.blinker = 1;
      if (!neben && !B.belegt(r, false, v.weg - 10 * L, v.weg + 10 * L, v)) v.xZiel = B.RECHTS;
    }
    v.x += Rennen.Werkzeug.begrenze(v.xZiel - v.x, -dt / B.SPURZEIT, dt / B.SPURZEIT);
    if (v.x === v.xZiel && !(zone && v.xZiel > 0)) v.blinker = 0;
    return ziel;
  },

  // Hoechsttempo, um nicht auf ein Fahrzeug oder Auto davor aufzufahren
  tempoHinter: function (r, v) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, h = Rennen.Technik.hoechstTempo, best = Infinity;
    function pruefe(x, weg, tempo, gegen) {
      if (Math.abs(x - v.x) > 0.55) return;
      var d = B.rel(S, weg, v.weg) * v.richtung;
      if (d <= 0 || d > 40 * L) return;
      var frei = Math.max(0, d - 5 * L), t = gegen ? 0 : tempo;
      best = Math.min(best, Math.sqrt(t * t + 2 * 0.45 * h * frei) + (frei > 0 ? 0 : 0));
    }
    var i, o;
    for (i = 0; i < r.verkehr.length; i++) {
      o = r.verkehr[i];
      if (o.aktiv && o !== v) pruefe(o.x, o.weg, o.tempo, o.richtung !== v.richtung);
    }
    // ein langsames Fahrzeug schiebt auch niemanden vor sich her (Spieler und Gegner)
    if (v.richtung > 0) {
      pruefe(r.spieler.x, r.spieler.weg, r.spieler.tempo);
      for (i = 0; i < r.gegner.length; i++) pruefe(r.gegner[i].x, r.gegner[i].weg, r.gegner[i].tempo);
    }
    return best;
  },

  // Der Spieler trifft ein Fahrzeug (nach der Bewegung). Ein harter Treffer wie in den anderen Welten; danach faehrt man
  // nie durch das Fahrzeug: vom Gegenverkehr wird man nach rechts geschoben, hinter einem langsamen bleibt man.
  spieler: function (r, dt) {
    var B = Rennen.BergVerkehr, T = Rennen.Technik, S = r.strecke, sp = r.spieler, V = r.verkehr, i, v, dz, breit;
    if (sp.ausweich !== undefined && sp.ausweich !== null) {
      if (sp.schleudern > 0) sp.x += Rennen.Werkzeug.begrenze(sp.ausweich - sp.x, -3 * dt, 3 * dt);
      else sp.ausweich = null;
    }
    if (sp.flug || sp.schutz > 0) return;
    for (i = 0; i < V.length; i++) {
      v = V[i];
      if (!v.aktiv) continue;
      dz = B.rel(S, v.weg, sp.weg);
      breit = v.halb * T.autoMass + T.autoHalb;
      if (Math.abs(v.x - sp.x) >= breit) continue;
      if (v.richtung < 0) {
        if (dz >= T.autoLaenge * 1.2 || dz <= -T.autoLaenge) continue;
        if (sp.unverwundbar > 0) continue;
        B.treffer(r, v);
        sp.ausweich = B.RECHTS;
      } else {
        if (dz >= T.autoLaenge || dz <= -T.autoLaenge * 0.25) continue;
        if (sp.unverwundbar <= 0 && sp.tempo > v.tempo) B.treffer(r, v);
        if (dz > 0) {
          sp.tempo = Math.min(sp.tempo, v.tempo * 0.9);
          sp.weg -= T.autoLaenge - dz;
        }
      }
    }
  },

  treffer: function (r, v) {
    var sp = r.spieler;
    r.bergTreffer = (r.bergTreffer || 0) + 1;
    Rennen.Rennlauf.hartTreffer(r, sp, v.richtung < 0 ? sp.x - 0.1 : v.x);
  },

  // ---------------------------------------------------------------------------------------------
  // Gegner
  // ---------------------------------------------------------------------------------------------

  // Ist die linke Spur fuer das Auto g frei (in den naechsten "zeit" Sekunden)?
  linksFrei: function (r, g, zeit, mindest) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, h = Rennen.Technik.hoechstTempo, i, v, d;
    var tempo = Math.max(g.tempo, (mindest === undefined ? 0.6 : mindest) * h);
    for (i = 0; i < r.verkehr.length; i++) {
      v = r.verkehr[i];
      if (!v.aktiv) continue;
      d = B.rel(S, v.weg, g.weg);
      if (v.richtung < 0) { if (d > -6 * L && d < (tempo + v.tempo) * zeit) return false; }
      else if (v.x < 0.15 && d > -4 * L && d < 25 * L) return false;
    }
    return true;
  },

  // Spur und Tempo eines Gegners (ersetzt die Spurwahl, solange Fahrzeuge oder Hindernisse in der Naehe sind).
  // ziel = Tempo nach Kurven und Koennen. Gibt das neue Zieltempo zurueck und setzt g.zielX und g.halt.
  gegner: function (g, r, ziel) {
    var B = Rennen.BergVerkehr, S = r.strecke, L = S.segLaenge, h = Rennen.Technik.hoechstTempo;
    var i, v, d, vorn = null, vornD = Infinity, rechtsNeben = false, o, sperre = null;
    g.halt = false;
    for (i = 0; i < r.verkehr.length; i++) {
      v = r.verkehr[i];
      if (!v.aktiv || v.richtung < 0 || v.x < -0.15) continue;
      d = B.rel(S, v.weg, g.weg);
      if (d > -3 * L && d < 6 * L) rechtsNeben = true;
      if (d > 0 && d < 45 * L && d < vornD) { vorn = v; vornD = d; }
    }
    // Hindernis auf der rechten Spur voraus
    for (i = 0; i < S.zonen.length; i++) {
      o = S.zonen[i];
      if (o.art !== 'hindernis' || o.x < 0) continue;
      d = B.rel(S, B.zonenWeg(S, o.seg), g.weg);
      if (d > -4 * L && d < 50 * L) { sperre = d; break; }
    }
    function bremsen(abstand, endTempo) { return Math.sqrt(endTempo * endTempo + 2 * 0.6 * h * Math.max(0, abstand)); }
    var waehle = Rennen.Gegner.waehleSpur(r, g, { sicht: r.regeln.gegnerSicht, uebersehen: g.uebersehen });
    var links = g.zielX < 0;
    if (links && !B.linksFrei(r, g, 1.6)) {
      if (!rechtsNeben && sperre === null) g.zielX = B.RECHTS;
      else if (rechtsNeben) { ziel = Math.min(ziel, 0.25 * h); g.zielX = g.x > 0 ? B.RECHTS : B.LINKS; if (g.x < 0) g.zielX = B.RECHTS; }
      else g.zielX = B.RECHTS;
    } else if (vorn) {
      if (B.linksFrei(r, g, 2.1)) g.zielX = B.LINKS;
      else {
        g.zielX = B.RECHTS;
        if (g.x > -0.15) ziel = Math.min(ziel, bremsen(vornD - 5 * L, vorn.tempo * 0.97));
      }
    } else if (sperre !== null) {
      if (B.linksFrei(r, g, 1.8, 0.3)) g.zielX = B.LINKS;
      else if (g.x > -0.15) g.zielX = B.RECHTS;
    } else {
      g.zielX = waehle < 0 && !B.linksFrei(r, g, 2.6) ? B.RECHTS : waehle;
      if (links && rechtsNeben) g.zielX = B.LINKS;
    }
    // bleibt er vor einem Hindernis rechts, bremst er davor und wartet (ohne sich halb in die Gegenspur zu draengen)
    if (sperre !== null && sperre > 4 * L && g.zielX > 0 && g.x > -0.15) { g.halt = true; ziel = Math.min(ziel, bremsen(sperre - 6 * L, 0)); }
    // Auto direkt davor in der gewaehlten Spur
    for (i = 0; i < r.verkehr.length; i++) {
      v = r.verkehr[i];
      if (!v.aktiv || v.richtung < 0 || Math.abs(v.x - g.x) > 0.45) continue;
      d = B.rel(S, v.weg, g.weg);
      if (d > 0 && d < 20 * L) ziel = Math.min(ziel, bremsen(d - 4 * L, v.tempo * 0.95));
    }
    return ziel;
  },

  // Sicherung nach der Bewegung: kein Gegner steckt in einem Fahrzeug.
  trennen: function (g, r) {
    var B = Rennen.BergVerkehr, T = Rennen.Technik, S = r.strecke, i, v, dz, breit, runde;
    for (runde = 0; runde < 2; runde++) {
      for (i = 0; i < r.verkehr.length; i++) {
        v = r.verkehr[i];
        if (!v.aktiv) continue;
        dz = B.rel(S, v.weg, g.weg);
        breit = v.halb * T.autoMass + T.autoHalb;
        if (Math.abs(dz) >= T.autoLaenge || Math.abs(v.x - g.x) >= breit) continue;
        if (v.richtung > 0 && Math.abs(dz) > T.autoLaenge * 0.5) {
          if (dz > 0) { g.weg -= T.autoLaenge - dz; g.tempo = Math.min(g.tempo, v.tempo); }
          else { g.weg += T.autoLaenge + dz; }
        } else g.x = v.x + (g.x >= v.x ? 1 : -1) * breit;
      }
    }
    var rand = S.daten.wand.abstand - T.autoHalb;
    g.x = Rennen.Werkzeug.begrenze(g.x, -rand, rand);
  }
};
