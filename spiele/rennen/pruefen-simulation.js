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

  // Ein ganzes Rennen. bild: Zeit je simuliertem Bild (Standard 1/60).
  rennen: function (name, samen, bild) {
    var S = Rennen.StreckeGebaut, R = Rennen.Regeln, RL = Rennen.Rennlauf;
    var r = RL.neu(S, R, samen), z = r.spieler, f = Rennen.Sim.fahrer[name]();
    var e = { links: false, rechts: false, gas: false, bremse: false };
    var dt = bild || 1 / 60, t = 0, naechste = 0, zaehl = { hart: 0, pfuetze: 0, stern: 0, turbo: 0 };
    var neben = 0, gesamtZeit = 0, rang = [], k, ueberholt = 0, zuletzt = 8, platz;
    RL.starten(r);
    while (r.phase !== 'ziel' && t < 600) {
      if (r.phase === 'rennen' && r.zeit >= naechste) { f.waehle(r, z, e); naechste = r.zeit + f.takt; }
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
    // Gegner zu Ende fahren lassen (Spieler steht), um ihre Zeiten zu sehen
    var rest = 0;
    while (rest < 120 && r.gegner.some(function (g) { return !g.ziel; })) {
      r.zeit += dt; rest += dt;
      for (k = 0; k < r.gegner.length; k++) Rennen.Gegner.schritt(r.gegner[k], r, dt);
    }
    var ziele = r.gegner.map(function (g) { return g.ziel ? g.zielZeit : null; });
    return {
      fahrer: name, samen: samen,
      platz: r.ergebnis ? r.ergebnis.platz : 0,
      zeit: r.ergebnis ? Math.round(r.ergebnis.zeit * 10) / 10 : null,
      sterne: z.sterneGesamt, turbos: zaehl.turbo, hart: zaehl.hart, pfuetzen: zaehl.pfuetze,
      nebenStrasse: Math.round(neben * 10) / 10,
      ueberholt: ueberholt,
      gegnerZeiten: ziele.map(function (v) { return v === null ? null : Math.round(v * 10) / 10; }),
      gegnerZeitMittel: Math.round(ziele.reduce(function (a, b) { return a + (b || 0); }, 0) / ziele.length * 10) / 10
    };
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
