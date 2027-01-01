// Frechdachse - Rechenteil
// Rechenteil ohne externe Abhaengigkeiten. Zufall kommt aus zufall().

(function (root) {

  var STUFEN = {
    leicht: { pauseVon: 900, pauseBis: 1300, maxFiguren: 2, obenMs: 1600, baelle: 8,
              nachladeMs: 1000, autoNachladen: true,  freundAnteil: 0,    toleranz: 1.4 },
    mittel: { pauseVon: 550, pauseBis: 900,  maxFiguren: 3, obenMs: 800,  baelle: 6,
              nachladeMs: 1200, autoNachladen: false, freundAnteil: 0.15, toleranz: 1.2 },
    schwer: { pauseVon: 400, pauseBis: 700,  maxFiguren: 4, obenMs: 500,  baelle: 6,
              nachladeMs: 1200, autoNachladen: false, freundAnteil: 0.25, toleranz: 1.1 },
    meister: { pauseVon: 300, pauseBis: 550,  maxFiguren: 5, obenMs: 380,  baelle: 6,
              nachladeMs: 1200, autoNachladen: false, freundAnteil: 0.32, toleranz: 1.1 }
  };

  var VERSTECKE = [
    { x: 300,  y: 330, r: 45, punkte: 30 },
    { x: 800,  y: 330, r: 45, punkte: 30 },
    { x: 1300, y: 330, r: 45, punkte: 30 },
    { x: 180,  y: 520, r: 60, punkte: 20 },
    { x: 620,  y: 520, r: 60, punkte: 20 },
    { x: 1060, y: 520, r: 60, punkte: 20 },
    { x: 380,  y: 700, r: 80, punkte: 10 },
    { x: 850,  y: 700, r: 80, punkte: 10 },
    { x: 1300, y: 700, r: 80, punkte: 10 }
  ];

  var DAUER_MS = 90000;

  // Hamster drehen im Hamsterrad Schneebaelle: jeder alle drehMs einen. Preise in Lebkuchen, der Reihe nach.
  var HAMSTER = { drehMs: 2000, preise: [60, 150, 300] };
  var LEBKUCHEN_GOLD = 5;   // ein goldener Dachs, jeder andere bringt 1

  // Interner Rest pro Spiel fur schritt()
  var restMap = {};
  var restKeyCounter = 0;

  function lebensdauer(stufe, typ) {
    var t = STUFEN[stufe];
    if (typ === 'gold') {
      return 500 + Math.round(t.obenMs * 0.7);
    }
    return 500 + t.obenMs;
  }

  function zustandBerechnen(alter, leben) {
    if (alter < 250) return 'auf';
    if (alter >= leben - 250) return 'ab';
    return 'oben';
  }

  // hamster: wie viele Hamster mitdrehen (0 bis 3)
  function neu(stufe, zufall, hamster) {
    var t = STUFEN[stufe];
    var key = restKeyCounter++;
    var s = {
      zeit: 0,
      punkte: 0,
      serie: 0,
      baelle: t.baelle,
      laedt: 0,
      ende: false,
      figuren: [],
      erschienen: 0,
      getroffen: 0,
      freunde: 0,
      goldene: 0,
      raeder: [],         // je Hamster: wie weit sein Schneeball ist (ms, bis drehMs)
      _naechsteZeit: 1000,
      _zufall: zufall,
      _letztesVersteck: -1,
      _endeGemeldet: false,
      _idZaehler: 0,
      _stufe: stufe,
      _restKey: key
    };
    // versetzt anfangen, damit die Baelle nicht alle zugleich fertig sind
    for (var i = 0; i < Math.min(hamster || 0, HAMSTER.preise.length); i++) s.raeder.push(Math.round(HAMSTER.drehMs * i / hamster / 10) * 10);
    restMap[key] = 0;
    return s;
  }

  function freieVerstecke(s) {
    var besetzt = {};
    s.figuren.forEach(function (f) { besetzt[f.versteck] = true; });
    var freie = [];
    for (var i = 0; i < VERSTECKE.length; i++) {
      if (!besetzt[i]) freie.push(i);
    }
    // Letztes Versteck aussortieren
    var idx = freie.indexOf(s._letztesVersteck);
    if (idx >= 0) freie.splice(idx, 1);
    return freie;
  }

  function schritt(s, ms) {
    if (ms === undefined || ms === null) ms = 10;
    var key = s._restKey;
    restMap[key] = restMap[key] + ms;
    // ms auf 0-100 begrenzen, Rest sammelt
    if (restMap[key] > 100) restMap[key] = 100;
    var events = [];
    while (restMap[key] >= 10 - 0.000001) {
      if (s.ende) {
        events = [];
        break;
      }
      restMap[key] = restMap[key] - 10;
      var t = STUFEN[s._stufe];
      var tickEvents = tick10(s, t);
      for (var i = 0; i < tickEvents.length; i++) {
        events.push(tickEvents[i]);
      }
    }
    return events;
  }

  function tick10(s, t) {
    var events = [];

    // 1. Zeit erhoehen
    s.zeit = s.zeit + 10;

    // 2. Nachladen
    if (s.laedt > 0) {
      s.laedt = s.laedt - 10;
      if (s.laedt <= 0) {
        s.laedt = 0;
        s.baelle = t.baelle;
        events.push({ art: 'geladen' });
      }
    }

    // 2b. Hamster: ein fertiger Ball wartet im Rad, bis Platz ist
    for (var h = 0; h < s.raeder.length; h++) {
      s.raeder[h] = Math.min(HAMSTER.drehMs, s.raeder[h] + 10);
      if (s.raeder[h] >= HAMSTER.drehMs && s.laedt === 0 && s.baelle < t.baelle) {
        s.raeder[h] = 0;
        s.baelle++;
        events.push({ art: 'gedreht', hamster: h });
      }
    }

    // 3. Figuren altern
    var neuFiguren = [];
    for (var i = 0; i < s.figuren.length; i++) {
      var f = s.figuren[i];
      f.alter = f.alter + 10;
      if (f.zustand === 'getroffen') {
        if (f.alter >= 600) continue; // Entfernen, kein Ereignis
        neuFiguren.push(f);
      } else {
        if (f.alter >= f.lebenMs) {
          events.push({ art: 'weg', id: f.id, typ: f.typ });
        } else {
          f.zustand = zustandBerechnen(f.alter, f.lebenMs);
          neuFiguren.push(f);
        }
      }
    }
    s.figuren = neuFiguren;

    // 4. Neue Figur, wenn Zeitpunkt erreicht UND Platz
    if (s.zeit >= s._naechsteZeit && s.figuren.length < t.maxFiguren) {
      var z = s._zufall();
      var typ;
      if (z < t.freundAnteil) {
        typ = 'freund';
      } else {
        // Unter den Nicht-Freunden: 6% gold, sonst dachs
        if (s._zufall() < 0.06) {
          typ = 'gold';
        } else {
          typ = 'dachs';
        }
      }
      // Nur wenn sie vor Spielende verschwindet
      if (s.zeit + lebensdauer(s._stufe, typ) <= DAUER_MS) {
        var freie = freieVerstecke(s);
        if (freie.length > 0) {
          var vIdx = Math.floor(s._zufall() * freie.length);
          var v = freie[vIdx];
          s._letztesVersteck = v;
          s._idZaehler = s._idZaehler + 1;
          if (typ !== 'freund') {
            s.erschienen++;
          }
          var neueFigur = {
            id: s._idZaehler,
            typ: typ,
            versteck: v,
            zustand: 'auf',
            alter: 0,
            lebenMs: lebensdauer(s._stufe, typ)
          };
          s.figuren.push(neueFigur);
          events.push({ art: 'da', id: neueFigur.id, typ: typ, versteck: v });
        }
      }
      // Naechster Zeitpunkt
      s._naechsteZeit = s.zeit + t.pauseVon + s._zufall() * (t.pauseBis - t.pauseVon);
    }

    // 5. Spielende
    if (s.zeit >= DAUER_MS && !s._endeGemeldet) {
      s.ende = true;
      s.figuren = [];
      events.push({ art: 'ende' });
      s._endeGemeldet = true;
    }

    return events;
  }

  function wurf(s, x, y) {
    // 1. Spiel zu Ende / nachladen / leer
    if (s.ende) return { art: 'ende', punkte: 0, id: 0 };
    if (s.laedt > 0) return { art: 'laedt', punkte: 0, id: 0 };
    if (s.baelle <= 0) return { art: 'leer', punkte: 0, id: 0 };

    var t = STUFEN[s._stufe];

    // 2. Ball abziehen
    s.baelle--;
    if (s.baelle === 0 && t.autoNachladen && s.laedt === 0) {
      s.laedt = t.nachladeMs;
    }

    // 3. Nächstgelegene treffbare Figur finden
    var getroffene = null;
    var minDistanzQuadrat = Infinity;
    for (var i = 0; i < s.figuren.length; i++) {
      var f = s.figuren[i];
      if (f.zustand === 'getroffen') continue;
      var v = VERSTECKE[f.versteck];
      var dx = x - v.x;
      var dy = y - v.y;
      var distQuadrat = dx * dx + dy * dy;
      var grenze = v.r * t.toleranz;
      if (distQuadrat <= grenze * grenze && distQuadrat < minDistanzQuadrat) {
        minDistanzQuadrat = distQuadrat;
        getroffene = f;
      }
    }

    // 4. Keine Figur
    if (!getroffene) {
      s.serie = 0;
      return { art: 'daneben', punkte: 0, id: 0 };
    }

    // 5. Freund
    if (getroffene.typ === 'freund') {
      s.serie = 0;
      s.freunde++;
      var abzug = Math.min(20, s.punkte);
      s.punkte = s.punkte - abzug;
      getroffene.zustand = 'getroffen';
      getroffene.alter = 0;
      return { art: 'freund', punkte: -abzug, id: getroffene.id };
    }

    // 6. Dachs oder Gold
    s.serie++;
    s.getroffen++;
    if (getroffene.typ === 'gold') s.goldene++;
    var punkte = getroffene.typ === 'gold' ? 50 : VERSTECKE[getroffene.versteck].punkte;
    var faktor = s.serie > 10 ? 3 : s.serie > 5 ? 2 : 1;
    punkte = punkte * faktor;
    s.punkte = s.punkte + punkte;
    getroffene.zustand = 'getroffen';
    getroffene.alter = 0;
    return { art: getroffene.typ, punkte: punkte, id: getroffene.id };
  }

  function nachladen(s) {
    if (s.ende) return false;
    if (s.laedt > 0) return false;
    var t = STUFEN[s._stufe];
    if (s.baelle >= t.baelle) return false;
    s.laedt = t.nachladeMs;
    return true;
  }

  function ergebnis(s) {
    var quote = s.erschienen > 0 ? s.getroffen / s.erschienen : 0;
    var sterne;
    if (quote >= 0.85) sterne = 3;
    else if (quote >= 0.7) sterne = 2;
    else if (quote >= 0.5) sterne = 1;
    else sterne = 0;
    var krone = quote >= 0.92 && s.freunde === 0;
    return {
      punkte: s.punkte,
      erschienen: s.erschienen,
      getroffen: s.getroffen,
      freunde: s.freunde,
      lebkuchen: s.getroffen + s.goldene * (LEBKUCHEN_GOLD - 1),
      quote: quote,
      sterne: sterne,
      krone: krone
    };
  }

  var obj = {
    STUFEN: STUFEN,
    VERSTECKE: VERSTECKE,
    DAUER_MS: DAUER_MS,
    HAMSTER: HAMSTER,
    neu: neu,
    schritt: schritt,
    wurf: wurf,
    nachladen: nachladen,
    ergebnis: ergebnis
  };

  // Browser: window.FrechdachseLogik
  if (typeof window !== 'undefined') {
    window.FrechdachseLogik = obj;
  }

  // Node: module.exports
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = obj;
  }

})(this);
