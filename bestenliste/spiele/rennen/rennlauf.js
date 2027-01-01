// Der Ablauf eines Rennens: Aufstellung, Countdown, Fahren, Zusammenstoesse, Sterne, Ziel.
// Spieler und Gegner stehen in r.autos (der Spieler zuletzt). Alle Wege (weg) zaehlen ab der Ziellinie,
// vor dem Start sind sie negativ.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

// In der Luft oder gerade gelandet: keine Zusammenstoesse
function RL0(auto) { return !!auto.flug || auto.schutz > 0; }

Rennen.Rennlauf = {

  GEGNER_ZAHL: 7,
  ZAEHLEN: 3,          // Sekunden Countdown

  // auto: { form, farbe } des Spielers (Standard: roter Flitzer)
  // gemeinsam (nur zu zweit, zuzweit.js): { ich, nummern, samen, fuehrt } - die Autos der anderen Geraete nehmen die Plaetze von Gegnern ein.
  // Gegner und Verkehr rechnet genau ein Geraet (r.fuehrt), die anderen zeigen sie nach dessen Nachrichten (fernautos.js).
  neu: function (strecke, regeln, samen, auto, gemeinsam) {
    var W = Rennen.Werkzeug, G = Rennen.Gegner;
    var r = {
      strecke: strecke, regeln: regeln,
      auto: auto || { form: Rennen.Autos.ERSATZ_FORM, farbe: 0 },
      zufall: W.zufallsfolge(samen || 20260101),
      fern: !!gemeinsam, fuehrt: true,
      phase: 'warten',          // warten, zaehlen, rennen, ziel
      zaehler: 0, zeit: 0, losZeigen: 0,
      gesamtWeg: regeln.runden * strecke.laenge,
      zielReihenfolge: [],
      ereignisse: [],           // z. B. 'hart', 'pfuetze', 'stern', 'turbo', 'runde' (die Anzeige leert die Liste)
      ergebnis: null,
      letzteRunde: 1
    };
    var platz = G.startplatz(regeln.gegnerTempo.length, strecke.daten);
    if (gemeinsam) platz = Rennen.Fern.startplatz(gemeinsam.nummern.indexOf(gemeinsam.ich), strecke.daten, regeln.gegnerTempo.length);
    r.spieler = Rennen.Fahren.neu(strecke, regeln, platz.weg, platz.x);
    r.spieler.id = regeln.gegnerTempo.length;
    r.gegner = G.neu(r);
    if (gemeinsam) {
      r.ki = r.gegner;
      r.gegner = r.ki.concat(gemeinsam.nummern.map(function (nr, i) {
        return Rennen.Fern.neu(nr, 0, Rennen.Fern.startplatz(i, strecke.daten, r.ki.length));
      }).filter(function (g) { return g.nr !== gemeinsam.ich; }));
    }
    r.autos = r.gegner.concat([r.spieler]);
    r.zufallsSamen = samen || 20260101;
    // Bergpass: Verkehr in beide Richtungen (bergverkehr.js); sonst langsamere Autos in Fahrtrichtung (verkehr.js). Nicht in r.autos.
    r.bergVerkehr = !!(strecke.daten.eng && strecke.zonen && strecke.zonen.length);
    r.verkehr = r.bergVerkehr ? Rennen.BergVerkehr.neu(r) : Rennen.Verkehr ? Rennen.Verkehr.neu(strecke) : [];
    if (r.verkehr.length && !r.bergVerkehr) Rennen.Verkehr.setze(r, 0);
    if (gemeinsam) { r.fuehrt = !!gemeinsam.fuehrt; r.verkehrPost = []; }
    return r;
  },

  // Die Menschen im Rennen, die noch fahren (allein: nur der Spieler)
  menschen: function (r) {
    return r.fern ? r.gegner.filter(function (g) { return g.fern && !g.ziel; }).concat([r.spieler]) : [r.spieler];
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

  // Abstand als Text: zum naechsten Auto vor mir, als Erster der Vorsprung auf das naechste dahinter
  abstandText: function (r) {
    var ich = r.spieler.weg, vorn = null, hinten = null, erster = true, m;
    if (r.phase !== 'rennen' || r.losZeigen > 0) return '';      // nicht hinter dem grossen "Los!"
    r.gegner.forEach(function (g) {
      if (g.weg > ich) { erster = false; if (!g.ziel && (!vorn || g.weg < vorn.weg)) vorn = g; }
      else if (!hinten || g.weg > hinten.weg) hinten = g;
    });
    if (erster ? !hinten : !vorn) return '';             // alle vor mir sind schon im Ziel
    m = Math.max(1, Math.round(Math.abs((erster ? hinten : vorn).weg - ich) / Rennen.Fern.JE_METER));
    return erster ? 'Vorsprung: ' + m + ' m' : (vorn.name || 'Nächstes Auto') + ': ' + m + ' m vor dir';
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
    // an Waenden in festen 1/120-Schritten: so ist das Verhalten bei 30, 60 und 120 Bildern je Sekunde gleich
    var takt = r.strecke.daten.wand ? 120 : 60;
    var anzahl = Math.max(1, Math.ceil(dt * takt - 0.001)), teil = dt / anzahl, i;
    for (i = 0; i < anzahl && r.phase === 'rennen'; i++) RL.schritt(r, eingabe, teil);
  },

  schritt: function (r, eingabe, dt) {
    var RL = Rennen.Rennlauf, sp = r.spieler, i, j;
    // Zu zweit: Das Auto des anderen Geraets rechnet nur dieses selbst; die Gegner rechnet nur, wer fuehrt
    var gegner = !r.fern ? r.gegner : r.fuehrt ? r.ki : [], autos = r.fern ? gegner.concat([sp]) : r.autos;
    r.zeit += dt;
    if (r.bergVerkehr) { if (r.fuehrt) Rennen.BergVerkehr.schritt(r, dt); }
    else if (r.verkehr.length) Rennen.Verkehr.setze(r, r.zeit);
    Rennen.Fahren.schritt(sp, eingabe, dt);
    if (sp.gelandet) { sp.gelandet = false; r.ereignisse.push('landung'); }
    if (eingabe.setzeSprung) eingabe.setzeSprung(Rennen.Rampen.bereit(sp), !!sp.flug);      // Felder umschalten (steuerung.js)
    if (sp.kunstErgebnis) RL.kunstLandung(r, sp);
    for (i = 0; i < gegner.length; i++) Rennen.Gegner.schritt(gegner[i], r, dt);
    // Nach einer Landung auf oder dicht an einem Auto bleibt der Schutz, bis man wieder frei ist
    if (sp.schutz > 0 && RL.beruehrtEines(r, sp)) sp.schutz = Math.max(sp.schutz, 0.15);
    for (i = 0; i < autos.length; i++) RL.hindernisse(r, autos[i]);
    if (r.bergVerkehr) Rennen.BergVerkehr.spieler(r, dt);
    else if (r.verkehr.length) for (i = 0; i < autos.length; i++) RL.verkehrTreffer(r, autos[i]);
    RL.sterne(r, sp);
    for (i = 0; i < autos.length; i++)
      for (j = i + 1; j < autos.length; j++) RL.autoKontakt(r, autos[i], autos[j]);
    if (r.fern) Rennen.Fern.kontakte(r);
    if (r.strecke.daten.wand) {       // auch ein Stoss schiebt niemanden durch die Wand
      var wandMax = r.strecke.daten.wand.abstand - Rennen.Technik.autoHalb;
      for (i = 0; i < autos.length; i++) autos[i].x = Rennen.Werkzeug.begrenze(autos[i].x, -wandMax, wandMax);
    }
    for (i = 0; i < gegner.length; i++) Rennen.Gegner.herausschieben(gegner[i], r);     // letzte Sicherung: nie in einem harten Hindernis (auch nicht nach einem Stoss)
    if (r.bergVerkehr) for (i = 0; i < gegner.length; i++) Rennen.BergVerkehr.trennen(gegner[i], r);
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

  // Beruehrt das Auto gerade ein anderes Auto oder ein Verkehrsauto?
  beruehrtEines: function (r, auto) {
    var T = Rennen.Technik, laenge = r.strecke.laenge, i, c, dz;
    var liste = r.gegner.concat(r.verkehr);
    for (i = 0; i < liste.length; i++) {
      c = liste[i];
      if (c.fern || (c.art === 'verkehr' && !c.aktiv)) continue;
      dz = c.weg - auto.weg;
      dz -= laenge * Math.round(dz / laenge);
      if (Math.abs(dz) < T.autoLaenge * 1.1 && Math.abs(c.x - auto.x) < T.autoBreite * 1.15) return true;
    }
    return false;
  },

  // Hindernisse an der Stelle des Autos
  hindernisse: function (r, auto) {
    var S = r.strecke, N = S.teile.length, L = S.segLaenge, T = Rennen.Technik, R = r.regeln;
    var z = Rennen.Rennlauf.weltZ(r, auto), s = Math.floor(z / L), k, i, t, o, dz, vor;
    if (auto.unverwundbar > 0 || RL0(auto)) return;
    for (k = -1; k <= 2; k++) {
      t = S.teile[((s + k) % N + N) % N];
      for (i = 0; i < t.hindernisse.length; i++) {
        o = t.hindernisse[i];
        dz = o.z - z;
        if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
        if (Math.abs(dz) >= T.autoLaenge) continue;
        if (Math.abs(o.x - auto.x) >= o.treffer + T.autoHalb) continue;
        if (o.wirkung === 'hart') {
          Rennen.Rennlauf.hartTreffer(r, auto, o.x);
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

  // Harter Treffer (Fels, Baumstamm, Verkehrsauto): Tempoverlust, Schleudern, danach kurz unverwundbar. ox = Stelle des Hindernisses (Spur).
  hartTreffer: function (r, auto, ox) {
    var R = r.regeln;
    auto.tempo *= R.hartTempoRest;
    auto.schleudern = auto.schleudernDauer = R.schleuderZeit;
    auto.unverwundbar = R.schleuderZeit + R.unverwundbarDanach;
    auto.drehRichtung = ox > auto.x ? -1 : 1;
    auto.stoss = (ox > auto.x ? -1 : 1) * 0.9;
    auto.lenkung = auto.lenkFahrt = 0;
    auto.turbo = 0;          // ein harter Treffer beendet den Turbo
    if (auto.istSpieler) r.ereignisse.push('hart');
  },

  // Verkehrsauto beruehrt? Nur wer schneller ist als das Verkehrsauto und es von hinten oder der Seite erreicht, wird getroffen wie von einem Fels.
  // Ein langsameres Auto, und eines, das von hinten an uns vorbeizieht, wird nie getroffen (sonst koennte ein bremsendes Auto "gerammt" werden).
  verkehrTreffer: function (r, auto) {
    var T = Rennen.Technik, laenge = r.strecke.laenge, V = r.verkehr, k, c, dz;
    if (auto.unverwundbar > 0 || RL0(auto)) return;
    for (k = 0; k < V.length; k++) {
      c = V[k];
      if (!c.aktiv || c.deck < 1) continue;
      dz = c.weg - auto.weg;
      dz -= laenge * Math.round(dz / laenge);
      if (dz >= T.autoLaenge || dz <= -T.autoLaenge * 0.25) continue;     // das Verkehrsauto muss vor der Mitte unseres Autos sein (ein Auto, das uns von hinten einholt, trifft nicht)
      if (Math.abs(c.x - auto.x) >= c.treffer * T.autoMass + T.autoHalb) continue;
      if (auto.tempo <= c.tempo) continue;
      Rennen.Rennlauf.hartTreffer(r, auto, c.x);
      return;
    }
  },

  // Sterne einsammeln (nur der Spieler)
  sterne: function (r, sp) {
    var S = r.strecke, N = S.teile.length, L = S.segLaenge;
    var z = Rennen.Rennlauf.weltZ(r, sp), s = Math.floor(z / L), k, i, t, st, dz;
    for (k = -1; k <= 2; k++) {
      t = S.teile[((s + k) % N + N) % N];
      for (i = 0; i < t.sterne.length; i++) {
        st = t.sterne[i];
        if (sp.sterneGeholt[st.id]) continue;
        // Sterne ueber der Rampe: im Sprung oben, sonst sinken sie auf die Strasse (rampen.js). Am Boden nicht im hohen Flug.
        if (st.h && sp.flug ? sp.hoehe <= st.h * 0.35 : sp.hoehe > 140) continue;
        dz = st.z - z;
        if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
        if (Math.abs(dz) >= 300 || Math.abs(st.x - sp.x) >= st.treffer) continue;
        sp.sterneGeholt[st.id] = 1;
        Rennen.Rennlauf.sternZaehlen(r, sp);
      }
    }
  },

  // Ein Stern mehr (eingesammelt oder fuer ein Kunststueck); genug Sterne geben Turbo.
  sternZaehlen: function (r, sp) {
    var T = r.regeln.turbo;
    sp.sterne++;
    sp.sterneGesamt++;
    r.ereignisse.push('stern');
    if (sp.sterne >= T.sterne) {
      sp.sterne = 0;
      sp.turbo = T.zeit;
      r.ereignisse.push('turbo');
    }
  },

  // Nach der Landung mit Kunststuecken: Sterne gutschreiben und melden
  kunstLandung: function (r, sp) {
    var e = sp.kunstErgebnis, i;
    sp.kunstErgebnis = null;
    r.kunstMeldung = e;
    r.ereignisse.push('kunst');
    for (i = 0; i < e.sterne; i++) Rennen.Rennlauf.sternZaehlen(r, sp);
  },

  // Zwei Autos beruehren sich: Auffahren bremst das hintere, seitlich werden beide weggeschoben.
  autoKontakt: function (r, a, b) {
    if (RL0(a) || RL0(b)) return;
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
