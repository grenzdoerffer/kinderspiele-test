// Die sieben Gegner: wie sie fahren, Spur wechseln, Hindernissen und einander ausweichen.
// Alle Gegner folgen den gleichen Regeln wie der Spieler (Beschleunigung, Bremsen, Lenkgeschwindigkeit,
// Zusammenstoesse). Nur ausserhalb der Sichtweite wird ihr Tempo leicht angepasst, damit das Feld
// zusammenbleibt (Gummiband, Werte in schwierigkeit.js).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Gegner = {

  // Farben und Formen der Autos: siehe autos.js. Jeder Gegner bekommt eine eigene Farbe (nie die des Spielers)
  // und eine der drei Formen.
  SPURWAHL: [-0.8, -0.4, 0, 0.4, 0.8],
  ENTSCHEIDEN: 0.12,       // Sekunden zwischen zwei Entscheidungen

  // Startplatz i (0 = vorne): zwei Spalten, versetzt. Der Spieler hat Platz 7 (hinten).
  startplatz: function (i) {
    var reihe = Math.floor(i / 2), spalte = i % 2;
    return { weg: -(300 + reihe * 1000 + spalte * 400), x: spalte === 0 ? -0.45 : 0.45 };
  },

  neu: function (r) {
    var G = Rennen.Gegner, R = r.regeln, liste = [], i, p, g, j, tmp;
    var A = Rennen.Autos, farben = [], formen = [];
    for (i = 0; i < A.FARBEN.length; i++) if (i !== r.auto.farbe) farben.push(i);
    for (i = farben.length - 1; i > 0; i--) { j = Math.floor(r.zufall() * (i + 1)); tmp = farben[i]; farben[i] = farben[j]; farben[j] = tmp; }
    for (i = 0; i < R.gegnerTempo.length; i++) formen.push(i % A.FORMEN.length);
    for (i = formen.length - 1; i > 0; i--) { j = Math.floor(r.zufall() * (i + 1)); tmp = formen[i]; formen[i] = formen[j]; formen[j] = tmp; }
    for (i = 0; i < R.gegnerTempo.length; i++) {
      p = G.startplatz(i);
      g = {
        id: i, istSpieler: false, farbe: farben[i], form: A.FORMEN[formen[i]].id,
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
    var kand = Rennen.Gegner.SPURWAHL, kosten = [], c, k, i, t, o, w, d, a, s;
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
    for (i = 0; i < r.autos.length; i++) {
      a = r.autos[i];
      if (a === g) continue;
      d = a.weg - g.weg;
      if (d > 0 && d < 3200) {
        for (c = 0; c < kand.length; c++)
          if (Math.abs(a.x - kand[c]) < 0.30) kosten[c] += 40 * (1 - d / 3200) + (a.tempo < g.tempo ? 15 : 0);
      } else if (Math.abs(d) <= 300) {
        for (c = 0; c < kand.length; c++)
          if (Math.abs(a.x - kand[c]) < 0.26) kosten[c] += 30;
      }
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
    gap = (g.weg - r.spieler.weg) / r.strecke.segLaenge;
    if (gap > B.innen) { f = Math.min(1, (gap - B.innen) / (B.aussen - B.innen)); cruise *= 1 - B.bremsen * f; }
    else if (gap < -B.innen) { f = Math.min(1, (-gap - B.innen) / (B.aussen - B.innen)); cruise *= 1 + B.aufholen * f; }
    var ziel = Math.min(cruise, Rennen.Gegner.kurvenTempo(r, g, 22, R.gegnerKurve));
    // Auto direkt davor: nicht auffahren
    for (i = 0; i < r.autos.length; i++) {
      a = r.autos[i];
      if (a === g) continue;
      d = a.weg - g.weg;
      if (d > 0 && d < 900 && Math.abs(a.x - g.x) < 0.28) ziel = Math.min(ziel, a.tempo * 0.92);
    }
    g.zielTempo = ziel;
    g.zielX = Rennen.Gegner.waehleSpur(r, g, { sicht: R.gegnerSicht, uebersehen: g.uebersehen });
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
    else if (g.tempo < g.zielTempo) g.tempo = Math.min(g.zielTempo, g.tempo + T.beschleunigung * dt);
    else g.tempo = Math.max(g.zielTempo, g.tempo - hoechst * dt);
    if (g.tempo < 0) g.tempo = 0;

    var a = g.tempo / hoechst;
    var rate = T.lenkTempo * W.begrenze(a, T.lenkMindest, 1.1) * 0.85;
    var d = 0;
    if (g.schleudern <= 0) {
      if (g.rutschen > 0) rate *= 0.4;
      d = W.begrenze(g.zielX - g.x, -rate * dt, rate * dt);
      g.x += d;
      g.lenkung += (d / (rate * dt + 1e-9) - g.lenkung) * Math.min(1, 8 * dt);
    } else g.lenkung *= Math.max(0, 1 - 4 * dt);
    g.x += g.stoss * dt;
    g.stoss *= Math.exp(-5 * dt);
    g.x = W.begrenze(g.x, -1.3, 1.3);

    if (g.schleudern > 0) {
      var p = 1 - g.schleudern / g.schleudernDauer;
      g.drehung = g.drehRichtung * 2 * Math.PI * (1 - (1 - p) * (1 - p));
    } else g.drehung = 0;

    g.bremst = g.tempo > g.zielTempo + 300;
    g.weg += g.tempo * dt;
    if (!g.ziel && g.weg >= r.gesamtWeg) {
      g.ziel = true;
      g.zielZeit = r.zeit - (g.weg - r.gesamtWeg) / Math.max(g.tempo, 1);
      r.zielReihenfolge.push(g.id);
    }
  }
};
