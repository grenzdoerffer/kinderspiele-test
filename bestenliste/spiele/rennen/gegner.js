// Die sieben Gegner: wie sie fahren, Spur wechseln, Hindernissen und einander ausweichen.
// Alle Gegner folgen den gleichen Regeln wie der Spieler (Beschleunigung, Bremsen, Lenkgeschwindigkeit,
// Zusammenstoesse). Nur ausserhalb der Sichtweite wird ihr Tempo leicht angepasst, damit das Feld
// zusammenbleibt (Gummiband, Werte in schwierigkeit.js).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Gegner = {

  // Farben und Formen der Autos: siehe autos.js. Jeder Gegner bekommt eine eigene Farbe (nie die des Spielers).
  SPURWAHL: [-0.8, -0.4, 0, 0.4, 0.8],
  ENTSCHEIDEN: 0.12,       // Sekunden zwischen zwei Entscheidungen

  // Startplatz i (0 = vorne): zwei Spalten, versetzt. Der Spieler hat Platz 7 (hinten).
  // Welten mit zwei Spuren (daten.spurMitten) stellen jede Spalte in eine Spur.
  startplatz: function (i, daten) {
    var reihe = Math.floor(i / 2), spalte = i % 2, spuren = daten && daten.spurMitten;
    return { weg: -(300 + reihe * 1000 + spalte * 400), x: spuren ? spuren[spalte] : (spalte === 0 ? -0.45 : 0.45) };
  },

  // Farben der Gegner in der Reihenfolge der Startplaetze, ohne die eigene (auch fuer das Ladebild)
  farben: function (zufall, eigene) {
    var farben = [], i, j, tmp;
    for (i = 0; i < Rennen.Autos.FARBEN.length; i++) if (i !== eigene) farben.push(i);
    for (i = farben.length - 1; i > 0; i--) { j = Math.floor(zufall() * (i + 1)); tmp = farben[i]; farben[i] = farben[j]; farben[j] = tmp; }
    return farben;
  },

  neu: function (r) {
    var G = Rennen.Gegner, R = r.regeln, liste = [], i, p, g;
    var A = Rennen.Autos, farben = G.farben(r.zufall, r.fern ? -1 : r.auto.farbe);     // zu zweit: siehe faerben() in fernautos.js
    r.farbFolge = farben;
    for (i = R.gegnerTempo.length - 1; i > 0; i--) r.zufall();   // frueher Formenwahl; weiter gezogen, damit die Gegner gleich fahren
    for (i = 0; i < R.gegnerTempo.length; i++) {
      p = G.startplatz(i, r.strecke.daten);
      g = {
        id: i, istSpieler: false, farbe: farben[i], form: A.ERSATZ_FORM,
        weg: p.weg, x: p.x, tempo: 0, lenkung: 0, stoss: 0, bremst: false,
        vf: R.gegnerTempo[i],
        periode: 16 + r.zufall() * 22,
        phase: r.zufall() * 6.28,
        uebersehen: R.gegnerUebersehen[i],
        ignorieren: {},
        vorliebe: (r.zufall() - 0.5) * 1.0,
        entscheideIn: r.zufall() * G.ENTSCHEIDEN,
        warte: 0.1 + r.zufall() * 0.35,     // Reaktionszeit beim Start
        zielX: p.x, zielTempo: 0,
        schleudern: 0, schleudernDauer: 1, drehung: 0, drehRichtung: 1,
        unverwundbar: 0, rutschen: 0, rutschRichtung: 1,
        ziel: false, zielZeit: 0
      };
      liste.push(g);
    }
    return liste;
  },

  // Beste Spur fuer das Auto g. opt: { sicht, uebersehen (Wahrscheinlichkeit oder undefined), sterne (true/false) }
  waehleSpur: function (r, g, opt) {
    var T = Rennen.Technik, W = Rennen.Werkzeug, S = r.strecke, teile = S.teile, N = teile.length, L = S.segLaenge;
    var kand = S.daten.spurMitten || Rennen.Gegner.SPURWAHL, kosten = [], c, k, i, t, o, w, d, a, s;
    var breit = T.breitenFaktor;      // schmale Strasse: Abstaende zwischen Autos in x groesser
    var n0 = Math.floor(W.schleife(S.ziellinie * L, g.weg, S.laenge) / L);
    for (c = 0; c < kand.length; c++)
      kosten.push(Math.abs(kand[c] - g.vorliebe) * 0.5 + Math.abs(kand[c] - g.x) * 0.9 + (Math.abs(kand[c]) > 0.7 ? 0.4 : 0));
    for (k = 1; k <= opt.sicht; k++) {
      t = teile[(n0 + k) % N];
      for (i = 0; i < t.hindernisse.length; i++) {
        o = t.hindernisse[i];
        if (opt.uebersehen !== undefined) {
          if (g.ignorieren[o.id] === undefined) g.ignorieren[o.id] = r.zufall() < opt.uebersehen;
          if (g.ignorieren[o.id]) continue;
        }
        w = (o.wirkung === 'hart' ? 100 : 12) * (1 + (opt.sicht - k) / opt.sicht);
        for (c = 0; c < kand.length; c++)
          if (Math.abs(o.x - kand[c]) < o.treffer + T.autoHalb + 0.09) kosten[c] += w;
      }
    }
    // Sprungrampen: Gegner springen nicht, sie fahren vorbei
    var rampen = S.rampen || [];
    for (i = 0; i < rampen.length; i++) {
      d = rampen[i].z - n0 * L;
      d -= S.laenge * Math.round(d / S.laenge);
      if (d < -6 * L || d > opt.sicht * L) continue;
      for (c = 0; c < kand.length; c++)
        if (Math.abs(rampen[i].x - kand[c]) < Rennen.Rampen.HALB + T.autoHalb + 0.05) kosten[c] += 100;
    }
    for (i = 0; i < r.autos.length; i++) {
      a = r.autos[i];
      if (a === g) continue;
      d = a.weg - g.weg;
      if (d > 0 && d < 3200) {
        for (c = 0; c < kand.length; c++)
          if (Math.abs(a.x - kand[c]) < 0.30 * breit) kosten[c] += 40 * (1 - d / 3200) + (a.tempo < g.tempo ? 15 : 0);
      } else if (Math.abs(d) <= 300) {
        for (c = 0; c < kand.length; c++)
          if (Math.abs(a.x - kand[c]) < 0.26 * breit) kosten[c] += 30;
      }
    }
    // Verkehr (langsamere Autos in Fahrtrichtung): wie ein hartes Hindernis, auch die Spur, in die ein blinkendes Auto wechselt
    var V = r.verkehr, laenge = S.laenge;
    if (V) for (i = 0; i < V.length; i++) {
      a = V[i];
      if (!a.aktiv || a.deck < 1) continue;
      d = a.weg - g.weg;
      d -= laenge * Math.round(d / laenge);
      if (d < -300 || d > 5200) continue;
      w = d < 0 ? 60 : 70 * (1 + (5200 - d) / 5200);
      for (c = 0; c < kand.length; c++)
        if (kand[c] > Math.min(a.x, a.xZiel) - 0.31 && kand[c] < Math.max(a.x, a.xZiel) + 0.31) kosten[c] += w;      // auch alles zwischen alter und neuer Spur
    }
    if (opt.sterne && g.sterneGeholt) {
      for (k = 2; k <= 30; k++) {
        t = teile[(n0 + k) % N];
        for (i = 0; i < t.sterne.length; i++) {
          s = t.sterne[i];
          if (g.sterneGeholt[s.id]) continue;
          for (c = 0; c < kand.length; c++)
            if (Math.abs(s.x - kand[c]) < 0.2) kosten[c] -= 6 * (1 - k / 30);
        }
      }
    }
    var best = 0;
    for (c = 1; c < kand.length; c++) if (kosten[c] < kosten[best]) best = c;
    return kand[best];
  },

  // Tempo, das in den naechsten Teilstuecken wegen der Kurven erlaubt ist (Anteil am Hoechsttempo gerechnet in Einheiten).
  kurvenTempo: function (r, g, voraus, sicherheit) {
    var T = Rennen.Technik, S = r.strecke, teile = S.teile, N = teile.length, L = S.segLaenge;
    var n0 = Math.floor(Rennen.Werkzeug.schleife(S.ziellinie * L, g.weg, S.laenge) / L);
    var k, lim, v, best = Infinity, hoechst = T.hoechstTempo;
    for (k = 0; k <= voraus; k++) {
      lim = Math.min(1, sicherheit / (Math.abs(teile[(n0 + k) % N].kurve) * r.regeln.fliehkraft + 1e-6)) * hoechst;
      v = Math.sqrt(lim * lim + 2 * hoechst * k * L * 0.55);
      if (v < best) best = v;
    }
    return best;
  },

  entscheide: function (g, r) {
    var T = Rennen.Technik, R = r.regeln, hoechst = T.hoechstTempo, i, a, d, gap, f;
    var cruise = hoechst * g.vf * (1 + R.gegnerSchwankung * Math.sin(2 * Math.PI * r.zeit / g.periode + g.phase));
    // Feld zusammenhalten, nur ausserhalb der Sichtweite
    var B = R.gummiband;
    gap = g.weg - r.spieler.weg;
    if (r.fern) Rennen.Rennlauf.menschen(r).forEach(function (m) { if (Math.abs(g.weg - m.weg) < Math.abs(gap)) gap = g.weg - m.weg; });     // der naechste Mensch zaehlt
    gap /= r.strecke.segLaenge;
    if (gap > B.innen) { f = Math.min(1, (gap - B.innen) / (B.aussen - B.innen)); cruise *= 1 - B.bremsen * f; }
    else if (gap < -B.innen) { f = Math.min(1, (-gap - B.innen) / (B.aussen - B.innen)); cruise *= 1 + B.aufholen * f; }
    // Kehren: weit genug vorausschauen, um rechtzeitig zu bremsen
    cruise *= Rennen.Fahren.hangFaktor(r.strecke, r.strecke.ziellinie * r.strecke.segLaenge + g.weg);     // Steigung wie beim Spieler
    var ziel = Math.min(cruise, Rennen.Gegner.kurvenTempo(r, g, r.strecke.daten.wand ? 70 : 22, R.gegnerKurve));
    // Auto direkt davor: nicht auffahren
    for (i = 0; i < r.autos.length; i++) {
      a = r.autos[i];
      if (a === g) continue;
      d = a.weg - g.weg;
      if (d > 0 && d < 900 && Math.abs(a.x - g.x) < 0.28 * T.breitenFaktor) ziel = Math.min(ziel, a.tempo * 0.92);
    }
    // Bergpass: ueberholen nur in Luecken (bergverkehr.js)
    if (r.bergVerkehr) {
      g.zielX = g.zielX === undefined ? g.x : g.zielX;
      g.zielTempo = Rennen.BergVerkehr.gegner(g, r, ziel);
      return;
    }
    // Verkehrsauto direkt davor (oder in der Spur, in die es wechselt): nicht auffahren
    var V = r.verkehr, laenge = r.strecke.laenge;
    if (V) for (i = 0; i < V.length; i++) {
      a = V[i];
      if (!a.aktiv || a.deck < 1) continue;
      d = a.weg - g.weg;
      d -= laenge * Math.round(d / laenge);
      if (d > 0 && d < 2600 && (g.x > Math.min(a.x, a.xZiel) - 0.30 && g.x < Math.max(a.x, a.xZiel) + 0.30)) ziel = Math.min(ziel, a.tempo * 0.92);
    }
    g.zielTempo = ziel;
    g.zielX = Rennen.Gegner.waehleSpur(r, g, { sicht: R.gegnerSicht, uebersehen: g.uebersehen });
  },

  // Harte Hindernisse (Fels, Stamm, Eisblock) in der Naehe des Autos g: { x, dz (Abstand nach vorn, mit Vorzeichen), w (halbe Sperrbreite) }
  hindernisseVoraus: function (r, g, weit) {
    var T = Rennen.Technik, S = r.strecke, teile = S.teile, N = teile.length, L = S.segLaenge, liste = [], k, i, t, o, dz;
    var zg = Rennen.Werkzeug.schleife(S.ziellinie * L, g.weg, S.laenge), n0 = Math.floor(zg / L);
    for (k = -2; k <= weit; k++) {
      t = teile[((n0 + k) % N + N) % N];
      for (i = 0; i < t.hindernisse.length; i++) {
        o = t.hindernisse[i];
        if (o.wirkung !== 'hart') continue;
        dz = o.z - zg;
        if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
        if (dz < -T.autoLaenge || dz > weit * L) continue;
        liste.push({ x: o.x, dz: dz, w: o.treffer + T.autoHalb });
      }
    }
    var rampen = S.rampen || [], q;
    for (i = 0; i < rampen.length; i++) {
      for (q = 0; q <= Rennen.Rampen.LAENGE; q++) {
        dz = rampen[i].z + q * L - zg;
        dz -= S.laenge * Math.round(dz / S.laenge);
        if (dz < -T.autoLaenge || dz > weit * L) continue;
        liste.push({ x: rampen[i].x, dz: dz, w: Rennen.Rampen.HALB + T.autoHalb + 0.02 });
      }
    }
    liste.sort(function (a, b) { return a.dz - b.dz; });
    return liste;
  },

  // Regel: Ein Gegner beruehrt nie die Trefferflaeche eines harten Hindernisses. Drei Stufen:
  //  1. Das Spurziel wird an jedem Hindernis vorbeigeschoben (auch wenn der Gegner es "uebersehen" hat: dann merkt er es erst jetzt, spaet).
  //  2. Reicht die Zeit zum Ausweichen nicht (Lenktempo!), bremst er genau so viel, dass es reicht (das kostet Zeit, wie frueher der Treffer).
  //  3. Ganz zuletzt (z. B. nach einem Stoss durch ein anderes Auto) wird er an den Rand der Trefferflaeche geschoben.
  sichern: function (g, r, rate) {
    var T = Rennen.Technik, G = Rennen.Gegner, rand = 0.012, strasse = 1.12, hoechst = T.hoechstTempo;
    var liste = G.hindernisseVoraus(r, g, 60), i, c, o, gruppen = [], gr, best, bestD, d, wunsch, rest, zeit, vref, dist, delta, erlaubt, nach;
    if (!liste.length) return;
    // Hindernisse zu Gruppen zusammenfassen (Abstand hoechstens 3 Autolaengen); je Gruppe die freien Streifen der Strasse
    for (i = 0; i < liste.length; i++) {
      o = liste[i];
      if (gr && o.dz - gr.ende <= 3 * T.autoLaenge) { gr.ende = o.dz; gr.baender.push([o.x - o.w - rand, o.x + o.w + rand]); }
      else { if (gruppen.length >= 5) break; gr = { anfang: o.dz, ende: o.dz, baender: [[o.x - o.w - rand, o.x + o.w + rand]] }; gruppen.push(gr); }
    }
    function freie(baender) {
      var b = baender.slice().sort(function (p, q) { return p[0] - q[0]; }), cur = -strasse, f = [], k;
      for (k = 0; k < b.length; k++) {
        if (b[k][0] > cur) f.push([cur, Math.min(b[k][0], strasse)]);
        cur = Math.max(cur, b[k][1]);
        if (cur >= strasse) break;
      }
      if (cur < strasse) f.push([cur, strasse]);
      return f.filter(function (x) { return x[1] - x[0] >= 0.004; });
    }
    function weiten(f, dl) { return f.map(function (x) { return [x[0] - dl, x[1] + dl]; }); }
    function schnitt(A, B) {
      var out = [], p, q, lo, hi;
      for (p = 0; p < A.length; p++) for (q = 0; q < B.length; q++) {
        lo = Math.max(A[p][0], B[q][0]); hi = Math.min(A[p][1], B[q][1]);
        if (hi - lo >= 0.004) out.push([lo, hi]);
      }
      return out;
    }
    // Rueckwaerts: erlaubt ist nur ein Streifen, von dem aus ein erlaubter Streifen der naechsten Gruppe noch rechtzeitig erreichbar ist
    vref = Math.max(g.tempo, 0.4 * hoechst);
    erlaubt = null;
    for (c = gruppen.length - 1; c >= 0; c--) {
      gr = gruppen[c];
      gr.frei = freie(gr.baender);
      if (erlaubt) {
        dist = Math.max(0, gruppen[c + 1].anfang - gr.ende - 2 * T.autoLaenge);
        delta = rate * (dist / vref) * 0.75;
        d = schnitt(gr.frei, weiten(erlaubt, delta));
        gr.erl = d.length ? d : gr.frei;
      } else gr.erl = gr.frei;
      erlaubt = gr.erl;
    }
    gr = gruppen[0];
    if (!gr.erl.length) return;
    rest = gr.anfang - T.autoLaenge * 1.05;                      // Weg bis zur ersten Beruehrung
    wunsch = g.zielX;
    function abstand(f, x) { return x < f[0] ? f[0] - x : (x > f[1] ? x - f[1] : 0); }
    best = null; bestD = Infinity;
    for (i = 0; i < gr.erl.length; i++) {
      d = abstand(gr.erl[i], g.x);
      zeit = d / Math.max(rate, 1e-6) * 1.25;
      nach = rest <= 0 ? d : abstand(gr.erl[i], wunsch) + d * 0.3 + (d > 0 && g.tempo * zeit > rest ? 10 : 0);       // schon zu nah: der naechste Streifen. Sonst: Wunsch nah, Weg kurz, rechtzeitig erreichbar
      if (nach < bestD) { bestD = nach; best = gr.erl[i]; }
    }
    g.zielX = Math.min(Math.max(wunsch, best[0]), best[1]);
    // Zu spaet? Dann bremsen, damit er den Streifen noch erreicht, bevor er das Hindernis beruehrt
    d = abstand(best, g.x);
    if (d > 0) {
      if (rest <= 0) return;                                   // schon an der Trefferflaeche: weiterfahren und seitlich heraus (herausschieben() ist die letzte Sicherung)
      zeit = d / Math.max(rate, 1e-6) * 1.25;
      if (g.tempo * zeit > rest) g.tempo = rest / zeit;
    }
  },

  // Letzte Stufe: liegt das Auto doch in einer Trefferflaeche, wird es an deren Rand geschoben.
  herausschieben: function (g, r) {
    var T = Rennen.Technik, liste = Rennen.Gegner.hindernisseVoraus(r, g, 2), i, o, a, b, kl = 0.002;
    for (i = 0; i < liste.length; i++) {
      o = liste[i];
      if (Math.abs(o.dz) >= T.autoLaenge || Math.abs(g.x - o.x) >= o.w) continue;
      a = o.x - o.w - kl; b = o.x + o.w + kl;
      if (a < -1.2) g.x = b; else if (b > 1.2) g.x = a; else g.x = Math.abs(a - g.x) <= Math.abs(b - g.x) ? a : b;
    }
  },

  schritt: function (g, r, dt) {
    var T = Rennen.Technik, W = Rennen.Werkzeug, hoechst = T.hoechstTempo;
    if (g.schleudern > 0) g.schleudern = Math.max(0, g.schleudern - dt);
    if (g.unverwundbar > 0) g.unverwundbar = Math.max(0, g.unverwundbar - dt);
    if (g.rutschen > 0) g.rutschen = Math.max(0, g.rutschen - dt);
    g.entscheideIn -= dt;
    if (g.entscheideIn <= 0) { Rennen.Gegner.entscheide(g, r); g.entscheideIn += Rennen.Gegner.ENTSCHEIDEN; }

    if (g.warte > 0) { g.warte -= dt; }
    else if (g.schleudern > 0) g.tempo -= T.beschleunigung * 0.4 * dt;
    else if (g.tempo < g.zielTempo) g.tempo = Math.min(g.zielTempo, g.tempo + T.beschleunigung * (r.strecke.daten.fahren || T.fahrenNormal).beschleunigung * dt);
    else g.tempo = Math.max(g.zielTempo, g.tempo - hoechst * dt);
    if (g.tempo < 0) g.tempo = 0;

    var a = g.tempo / hoechst;
    var rate = T.lenkTempo * W.begrenze(a, T.lenkMindest, 1.1) * 0.85;
    if (g.schleudern <= 0 && g.warte <= 0 && !g.halt) {
      Rennen.Gegner.sichern(g, r, rate);
      a = g.tempo / hoechst;
      rate = T.lenkTempo * W.begrenze(a, T.lenkMindest, 1.1) * 0.85;
    }
    var d = 0;
    if (g.schleudern <= 0) {
      if (g.rutschen > 0) rate *= 0.4;
      d = W.begrenze(g.zielX - g.x, -rate * dt, rate * dt);
      g.x += d;
      g.lenkung += (d / (rate * dt + 1e-9) - g.lenkung) * Math.min(1, 8 * dt);
    } else g.lenkung *= Math.max(0, 1 - 4 * dt);
    g.x += g.stoss * dt;
    g.stoss *= Math.exp(-5 * dt);
    var rand = r.strecke.daten.wand ? r.strecke.daten.wand.abstand - T.autoHalb : 1.3;
    g.x = W.begrenze(g.x, -rand, rand);
    Rennen.Gegner.herausschieben(g, r);

    if (g.schleudern > 0) {
      var p = 1 - g.schleudern / g.schleudernDauer;
      g.drehung = g.drehRichtung * 2 * Math.PI * (1 - (1 - p) * (1 - p));
    } else g.drehung = 0;

    g.bremst = g.tempo > g.zielTempo + 300;
    g.weg += g.tempo * dt;
    Rennen.Gegner.herausschieben(g, r);
    if (!g.ziel && g.weg >= r.gesamtWeg) {
      g.ziel = true;
      g.zielZeit = r.zeit - (g.weg - r.gesamtWeg) / Math.max(g.tempo, 1);
      if (r.nichtVor) g.zielZeit = Math.max(g.zielZeit, r.nichtVor + 0.001);      // zu zweit: wer schon im Ziel war, bleibt davor
      r.zielReihenfolge.push(g.id);
    }
  }
};
