// Der Ablauf eines Rennens: Aufstellung, Countdown, Fahren, Zusammenstoesse, Sterne, Ziel.
// Spieler und Gegner stehen in r.autos (der Spieler zuletzt). Alle Wege (weg) zaehlen ab der Ziellinie,
// vor dem Start sind sie negativ.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Rennlauf = {

  GEGNER_ZAHL: 7,
  ZAEHLEN: 3,          // Sekunden Countdown

  // auto: { form, farbe } des Spielers (Standard: roter Flitzer)
  neu: function (strecke, regeln, samen, auto) {
    var W = Rennen.Werkzeug, G = Rennen.Gegner;
    var r = {
      strecke: strecke, regeln: regeln,
      auto: auto || { form: 'flitzer', farbe: 0 },
      zufall: W.zufallsfolge(samen || 20260101),
      phase: 'warten',          // warten, zaehlen, rennen, ziel
      zaehler: 0, zeit: 0, losZeigen: 0,
      gesamtWeg: regeln.runden * strecke.laenge,
      zielReihenfolge: [],
      ereignisse: [],           // z. B. 'hart', 'pfuetze', 'stern', 'turbo', 'runde' (die Anzeige leert die Liste)
      ergebnis: null,
      letzteRunde: 1
    };
    var platz = G.startplatz(regeln.gegnerTempo.length);
    r.spieler = Rennen.Fahren.neu(strecke, regeln, platz.weg, platz.x);
    r.spieler.id = regeln.gegnerTempo.length;
    r.gegner = G.neu(r);
    r.autos = r.gegner.concat([r.spieler]);
    return r;
  },

  starten: function (r) {
    r.phase = 'zaehlen';
    r.zaehler = 0;
  },

  // Platz des Spielers (1 bis 8)
  platz: function (r) {
    if (r.ergebnis) return r.ergebnis.platz;
    var n = 1, i;
    for (i = 0; i < r.gegner.length; i++) if (r.gegner[i].weg > r.spieler.weg) n++;
    return n;
  },

  // Die Zahl des Countdowns (3, 2, 1) oder 0
  zahl: function (r) {
    if (r.phase !== 'zaehlen') return 0;
    return Math.max(1, Rennen.Rennlauf.ZAEHLEN - Math.floor(r.zaehler));
  },

  aktualisiere: function (r, eingabe, dt) {
    var RL = Rennen.Rennlauf;
    if (r.losZeigen > 0) r.losZeigen = Math.max(0, r.losZeigen - dt);
    if (r.phase === 'zaehlen') {
      r.zaehler += dt;
      if (r.zaehler >= RL.ZAEHLEN) { r.phase = 'rennen'; r.zeit = 0; r.losZeigen = 0.9; }
      return;
    }
    if (r.phase !== 'rennen') return;
    var anzahl = Math.max(1, Math.ceil(dt * 60 - 0.001)), teil = dt / anzahl, i;
    for (i = 0; i < anzahl && r.phase === 'rennen'; i++) RL.schritt(r, eingabe, teil);
  },

  schritt: function (r, eingabe, dt) {
    var RL = Rennen.Rennlauf, sp = r.spieler, i, j;
    r.zeit += dt;
    Rennen.Fahren.schritt(sp, eingabe, dt);
    for (i = 0; i < r.gegner.length; i++) Rennen.Gegner.schritt(r.gegner[i], r, dt);
    for (i = 0; i < r.autos.length; i++) RL.hindernisse(r, r.autos[i]);
    RL.sterne(r, sp);
    for (i = 0; i < r.autos.length; i++)
      for (j = i + 1; j < r.autos.length; j++) RL.autoKontakt(r, r.autos[i], r.autos[j]);
    sp.position = Rennen.Werkzeug.schleife(sp.zielZ - Rennen.Technik.autoZ, sp.weg, r.strecke.laenge);

    // Runde des Spielers
    var runde = Math.min(r.regeln.runden, Math.floor(Math.max(0, sp.weg) / r.strecke.laenge) + 1);
    if (runde !== sp.runde) {
      sp.runde = runde;
      sp.sterneGeholt.fill(0);       // in der naechsten Runde sind die Sterne wieder da
      r.ereignisse.push('runde');
    }
    if (sp.weg >= r.gesamtWeg) RL.imZiel(r);
  },

  imZiel: function (r) {
    var sp = r.spieler;
    r.ergebnis = {
      platz: r.zielReihenfolge.length + 1,
      zeit: r.zeit - (sp.weg - r.gesamtWeg) / Math.max(sp.tempo, 1),
      sterne: sp.sterneGesamt
    };
    r.phase = 'ziel';
    r.ereignisse.push('ziel');
  },

  weltZ: function (r, auto) {
    return Rennen.Werkzeug.schleife(r.strecke.ziellinie * r.strecke.segLaenge, auto.weg, r.strecke.laenge);
  },

  // Hindernisse an der Stelle des Autos
  hindernisse: function (r, auto) {
    var S = r.strecke, N = S.teile.length, L = S.segLaenge, T = Rennen.Technik, R = r.regeln;
    var z = Rennen.Rennlauf.weltZ(r, auto), s = Math.floor(z / L), k, i, t, o, dz, vor;
    if (auto.unverwundbar > 0) return;
    for (k = -1; k <= 2; k++) {
      t = S.teile[((s + k) % N + N) % N];
      for (i = 0; i < t.hindernisse.length; i++) {
        o = t.hindernisse[i];
        dz = o.z - z;
        if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
        if (Math.abs(dz) >= T.autoLaenge) continue;
        if (Math.abs(o.x - auto.x) >= o.treffer + T.autoHalb) continue;
        if (o.wirkung === 'hart') {
          auto.tempo *= R.hartTempoRest;
          auto.schleudern = auto.schleudernDauer = R.schleuderZeit;
          auto.unverwundbar = R.schleuderZeit + R.unverwundbarDanach;
          auto.drehRichtung = o.x > auto.x ? -1 : 1;
          auto.stoss = (o.x > auto.x ? -1 : 1) * 0.9;
          auto.lenkung = 0;
          auto.turbo = 0;          // ein harter Treffer beendet den Turbo
          if (auto.istSpieler) r.ereignisse.push('hart');
          return;
        } else if (auto.rutschen <= 0 && auto.schleudern <= 0) {
          auto.rutschen = R.rutschZeit;
          auto.rutschRichtung = auto.x >= o.x ? 1 : -1;
          auto.tempo *= R.rutschTempoRest;
          if (auto.istSpieler) r.ereignisse.push('pfuetze');
        }
      }
    }
  },

  // Sterne einsammeln (nur der Spieler)
  sterne: function (r, sp) {
    var S = r.strecke, N = S.teile.length, L = S.segLaenge, T = r.regeln.turbo;
    var z = Rennen.Rennlauf.weltZ(r, sp), s = Math.floor(z / L), k, i, t, st, dz;
    for (k = -1; k <= 2; k++) {
      t = S.teile[((s + k) % N + N) % N];
      for (i = 0; i < t.sterne.length; i++) {
        st = t.sterne[i];
        if (sp.sterneGeholt[st.id]) continue;
        dz = st.z - z;
        if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
        if (Math.abs(dz) >= 300 || Math.abs(st.x - sp.x) >= st.treffer) continue;
        sp.sterneGeholt[st.id] = 1;
        sp.sterne++;
        sp.sterneGesamt++;
        r.ereignisse.push('stern');
        if (sp.sterne >= T.sterne) {
          sp.sterne = 0;
          sp.turbo = T.zeit;
          r.ereignisse.push('turbo');
        }
      }
    }
  },

  // Zwei Autos beruehren sich: Auffahren bremst das hintere, seitlich werden beide weggeschoben.
  autoKontakt: function (r, a, b) {
    var T = Rennen.Technik, R = r.regeln;
    var dz = a.weg - b.weg, adz = Math.abs(dz);
    if (adz >= T.autoLaenge) return;
    var dxw = (a.x - b.x) * T.strassenBreite, adx = Math.abs(dxw);
    var breite = T.autoBreite * T.strassenBreite;
    if (adx >= breite) return;
    var penZ = T.autoLaenge - adz, penX = breite - adx;
    var vorn, hinten;
    if (penZ <= penX) {
      vorn = dz >= 0 ? a : b;
      hinten = dz >= 0 ? b : a;
      hinten.tempo = Math.min(hinten.tempo, vorn.tempo * R.autoBremsen);
      hinten.weg -= Math.min(penZ, 60);
    } else {
      var sgn = dxw > 0 ? 1 : (dxw < 0 ? -1 : (a.id < b.id ? -1 : 1));
      var schub = Math.min(penX / T.strassenBreite / 2 + 0.004, 0.06);
      a.x += sgn * schub; b.x -= sgn * schub;
      a.stoss += sgn * 0.5; b.stoss -= sgn * 0.5;
      a.tempo *= 0.99; b.tempo *= 0.99;
    }
  }
};
