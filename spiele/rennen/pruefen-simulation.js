// Pruefwerkzeug (wird im Spiel NICHT geladen): simulierte Fahrer fahren ganze Rennen ohne Bild.
// Benutzung im Browser (Entwicklerwerkzeuge, auf der Seite des Spiels):
//   fetch('pruefen-simulation.js').then(r => r.text()).then(t => (0, eval)(t));
//   Rennen.Sim.tabelle(['vollgas', 'mittel', 'gut'], 6)
// Die Fahrer benutzen nur die Eingabe (links, rechts, gas, bremse) wie ein Mensch am iPad.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Sim = {

  // Ein Fahrer: Funktion, die je Entscheidung die Eingabe fuer die naechsten Sekundenbruchteile setzt.
  fahrer: {
    // Vollgas, nur in der Mitte halten. Kein Ausweichen, kein Bremsen.
    vollgas: function () {
      return {
        takt: 0.1,
        waehle: function (r, z, e) {
          e.gas = true; e.bremse = false;
          var d = 0 - z.x;
          e.links = d < -0.05; e.rechts = d > 0.05;
        }
      };
    },
    // Mittlerer Fahrer: weicht meistens aus (uebersieht 10 Prozent der Hindernisse, reagiert alle 0,17 s), nimmt in Kurven nur das Gas weg.
    mittel: function () {
      return {
        takt: 0.17,
        waehle: function (r, z, e) {
          z.vorliebe = 0; z.ignorieren = z.ignorieren || {};
          var x = Rennen.Gegner.waehleSpur(r, z, { sicht: 24, uebersehen: 0.1 });
          var grenze = Rennen.Gegner.kurvenTempo(r, z, 18, 0.92);
          e.gas = z.tempo < grenze; e.bremse = z.tempo > grenze + 2500;
          var d = x - z.x;
          e.links = d < -0.06; e.rechts = d > 0.06;
        }
      };
    },
    // Anfaenger (Kind): reagiert langsam (0,3 s), sieht nur 12 Teilstuecke weit, uebersieht 30 Prozent,
    // nimmt Kurven meist zu schnell (bremst nur halb), lenkt ungenau.
    anfaenger: function () { return Rennen.Sim.bauen({ takt: 0.3, sicht: 12, uebersehen: 0.3, kurve: 1.15, kurveSicht: 10, tot: 0.08, bremsAb: 3000 }); },
    // Sehr schwacher Fahrer: reagiert alle 0,55 s, sieht 7 Teilstuecke weit, uebersieht die Haelfte, bremst nie, lenkt grob.
    schwach: function () { return Rennen.Sim.bauen({ takt: 0.55, sicht: 7, uebersehen: 0.5, kurve: null, tot: 0.15 }); },
    // Guter Fahrer: sieht alles, bremst vor Kurven genau, sammelt Sterne.
    gut: function () {
      return {
        takt: 0.1,
        waehle: function (r, z, e) {
          z.vorliebe = 0; z.ignorieren = z.ignorieren || {};
          var x = Rennen.Gegner.waehleSpur(r, z, { sicht: 26, sterne: true });
          var grenze = Rennen.Gegner.kurvenTempo(r, z, 22, 0.97) * (z.turbo > 0 ? 1.28 : 1);
          e.gas = z.tempo < grenze; e.bremse = z.tempo > grenze + 600;
          var d = x - z.x;
          e.links = d < -0.04; e.rechts = d > 0.04;
        }
      };
    }
  },

  // Ein Fahrer nach Zahlen (takt, sicht, uebersehen, kurve (Sicherheit oder null), kurveSicht, tot, bremsAb)
  bauen: function (o) {
    return {
      takt: o.takt,
      waehle: function (r, z, e) {
        z.vorliebe = 0; z.ignorieren = z.ignorieren || {};
        var x = Rennen.Gegner.waehleSpur(r, z, { sicht: o.sicht, uebersehen: o.uebersehen });
        if (o.kurve) {
          var grenze = Rennen.Gegner.kurvenTempo(r, z, o.kurveSicht, o.kurve);
          e.gas = z.tempo < grenze; e.bremse = z.tempo > grenze + o.bremsAb;
        } else { e.gas = true; e.bremse = false; }
        var d = x - z.x;
        e.links = d < -o.tot; e.rechts = d > o.tot;
      }
    };
  },

  // Ein ganzes Rennen. bild: Zeit je simuliertem Bild (Standard 1/60).
  // niveau (Zahl): Rennen mit dem Niveau der Garage (Gegner und Hindernisse wie im Spiel), sonst feste Werte "mittel".
  rennen: function (name, samen, bild, niveau) {
    var S = Rennen.StreckeGebaut, R = Rennen.Regeln, RL = Rennen.Rennlauf;
    if (typeof niveau === 'number') R = Rennen.Niveau.vorbereiten(S, S.daten, niveau);
    var r = RL.neu(S, R, samen), z = r.spieler, f = Rennen.Sim.fahrer[name]();
    var e = { links: false, rechts: false, gas: false, bremse: false };
    var dt = bild || 1 / 60, t = 0, naechste = 0, zaehl = { hart: 0, pfuetze: 0, stern: 0, turbo: 0 };
    var neben = 0, gesamtZeit = 0, rang = [], k, ueberholt = 0, zuletzt = 8, platz;
    RL.starten(r);
    while (r.phase !== 'ziel' && t < 600) {
      // Kleine Toleranz gegen Rundungsfehler: sonst entscheidet derselbe Fahrer je nach Bildrate ein Bild spaeter (pruefen-wahl.js)
      if (r.phase === 'rennen' && r.zeit >= naechste - 1e-6) { f.waehle(r, z, e); naechste = r.zeit + f.takt; }
      RL.aktualisiere(r, e, dt);
      t += dt;
      if (r.phase === 'rennen') {
        gesamtZeit += dt;
        if (z.nebenStrasse) neben += dt;
        platz = RL.platz(r);
        if (platz < zuletzt) ueberholt += zuletzt - platz;
        zuletzt = platz;
      }
      for (k = 0; k < r.ereignisse.length; k++) if (zaehl[r.ereignisse[k]] !== undefined) zaehl[r.ereignisse[k]]++;
      r.ereignisse.length = 0;
    }
    var rho = (r.ergebnis && Rennen.Niveau) ? Rennen.Niveau.bewerten(r) : null;
    // Gegner zu Ende fahren lassen (Spieler steht), um ihre Zeiten zu sehen
    var rest = 0;
    while (rest < 120 && r.gegner.some(function (g) { return !g.ziel; })) {
      r.zeit += dt; rest += dt;
      for (k = 0; k < r.gegner.length; k++) Rennen.Gegner.schritt(r.gegner[k], r, dt);
    }
    var ziele = r.gegner.map(function (g) { return g.ziel ? g.zielZeit : null; });
    return {
      fahrer: name, samen: samen, rho: rho,
      platz: r.ergebnis ? r.ergebnis.platz : 0,
      zeit: r.ergebnis ? Math.round(r.ergebnis.zeit * 10) / 10 : null,
      sterne: z.sterneGesamt, turbos: zaehl.turbo, hart: zaehl.hart, pfuetzen: zaehl.pfuetze,
      nebenStrasse: Math.round(neben * 10) / 10,
      ueberholt: ueberholt,
      gegnerZeiten: ziele.map(function (v) { return v === null ? null : Math.round(v * 10) / 10; }),
      gegnerZeitMittel: Math.round(ziele.reduce(function (a, b) { return a + (b || 0); }, 0) / ziele.length * 10) / 10
    };
  },

  // Viele Rennen hintereinander, das Niveau wird nach jedem Rennen angepasst (wie im Spiel).
  // versatz: andere Zufallsfolge (fuer mehrere unabhaengige Serien). Rueckgabe: Liste { platz, niveau (vor dem Rennen), rho, zeit }
  serie: function (name, anzahl, start, versatz) {
    var N = Rennen.Niveau, n = (typeof start === 'number') ? start : Rennen.Schwierigkeit.niveau.start, aus = [], k, x;
    for (k = 0; k < anzahl; k++) {
      x = Rennen.Sim.rennen(name, 1000 + (k + 1) * 17 + (versatz || 0) * 7919, undefined, n);
      aus.push({ platz: x.platz, niveau: Math.round(n * 100) / 100, rho: Math.round(x.rho * 100) / 100, zeit: x.zeit, hart: x.hart });
      n = N.nachRennen(n, x.rho);
    }
    return aus;
  },

  tabelle: function (namen, anzahl, bild) {
    var aus = {}, i, j, ergebnis, plaetze, zeiten;
    for (i = 0; i < namen.length; i++) {
      plaetze = []; zeiten = []; ergebnis = [];
      for (j = 0; j < anzahl; j++) {
        var x = Rennen.Sim.rennen(namen[i], 100 + j * 13, bild);
        ergebnis.push(x);
        plaetze.push(x.platz);
        zeiten.push(x.zeit);
      }
      aus[namen[i]] = { plaetze: plaetze, zeiten: zeiten, ergebnis: ergebnis };
    }
    return aus;
  }
};
