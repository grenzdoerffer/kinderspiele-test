// Regeln und Bewegung von "Orca-Sprung". Ohne Oberfläche, damit sich alles prüfen lässt.
// Welt in Metern: x beliebig weit (kein Rand), y = Höhe (Wasserfläche 0, nach oben positiv).
(function (wurzel) {
  'use strict';
  const Aufgaben = typeof module !== 'undefined' && module.exports ? require('./aufgaben.js') : wurzel.Aufgaben;

  const PI = Math.PI, TAU = 2 * PI;
  const DT = 1 / 120;                 // feste Rechenschritte: gleiches Tempo bei 60 und 120 Bildern
  const DAUER = 120;                  // Sekunden je Runde
  const G = 15;                       // Schwerkraft
  const GRUND = -16;                  // tiefer geht es nicht
  const VRUHE = 3;
  // Schwung wächst mit der Serie (saubere oder perfekte Landungen in Folge): ohne Serie reicht er für etwa 7 bis 8 m,
  // nach sechs in Folge für etwa 22 bis 24 m. Der Anlauf dauert dabei immer gleich lang.
  const V_START = 16, V_VOLL = 28.5, SERIE_VOLL = 6;
  const schwungMax = function (serie) { return V_START + (V_VOLL - V_START) * Math.min(serie, SERIE_VOLL) / SERIE_VOLL; };
  // Sekunden für eine ganze Drehung je Kunststück
  const DREHZEIT = { salto: 0.8, schraube: 0.55, beides: 0.95 };
  const ARTEN = ['salto', 'schraube', 'beides'];
  const ENTPRELL = 0.025;              // so lange müssen Pfeile gleich liegen, bevor ein Kunststück beginnt (Links+Hoch nie ganz gleichzeitig)
  // Gegen versehentliche Kunststücke:
  const NASE = 1.85;                  // Nasenspitze vor der Körpermitte (Meter)
  // Sobald die Nase aus dem Wasser kommt, gelten die Pfeile den Kunststücken: Was jetzt gedrückt wird, beginnt
  // gleich mit dem Absprung. Links/Rechts, die da schon vom Lenken liegen, zählen, wenn sie so lange weiter gehalten werden.
  const UEBERNAHME = 0.13;
  const ABSPRUNG_RUHE = 0.15;         // bis so lange nach dem Absprung braucht jedes Kunststück einen deutlichen Druck (letzte Lenktipps)
  const WIEDER = 0.045;               // beim Absprung gedrückte Pfeile müssen so lange los sein (Finger kurz weggerutscht)
  // So lange muss gedrückt werden. Dreht ein Tipp gleich eine ganze Runde, braucht es einen deutlichen Druck;
  // beim freien Salto reicht ein kurzer, weil er sanft anfängt (Tippen = wenig neigen, Halten = Salto).
  const DRUCK = { salto: 0.12, beides: 0.1, schraube: 0.06, frei: 0.03 };
  const SANFT = { tempo: 0.3, bis: 0.09, voll: 0.2 };   // freier Salto: Anteil am vollen Tempo, Sekunden
  const DREHEN_WASSER = 3.5;          // Wasser: Drehtempo (rad/s) bei langsamer Fahrt
  const LAUF_DAUER = 1.7;

  // folge: wie sehr der Körper der Flugbahn folgt. tol/rolle: so schief darf er eintauchen.
  // auto: ein Tipp ist immer eine ganze Drehung (sonst dreht Salto nur, solange gehalten wird).
  // eile: höchstens so viel schneller dreht er, damit er noch fertig wird. rett: so wenig darf fehlen, dass er hilft;
  // genau: fehlt noch weniger, richtet er den Orca ganz genau aus ("Perfekt!").
  // Die Kennungen hängen an den Rekorden und bleiben, nur die Namen sind aufgerückt.
  // "leicht" heißt deshalb im Spiel "Sehr leicht": Dort taucht der Orca mit Hilfe ein.
  const STUFEN = {
    leicht: { name: 'Sehr leicht', folge: 0.8, tol: 1.0, rolle: 1.4, auto: true, eile: 1.25, rett: 1.5, genau: 0.6, ring: 2.3 },
    mittel: { name: 'Leicht', folge: 0.35, tol: 1.25, rolle: 1.1, auto: false, eile: 1.1, rett: 0, genau: 0, ring: 1.8 },
    schwer: { name: 'Mittel', folge: 0, tol: 0.7, rolle: 0.8, auto: false, eile: 1, rett: 0, genau: 0, ring: 1.35 },
    meister: { name: 'Schwer', folge: 0, tol: 0.61, rolle: 0.68, auto: false, eile: 1, rett: 0, genau: 0, ring: 1.1 }
  };
  // Die Tiere. schwung: Anteil am Höchsttempo, dreh: so viel schneller in der Luft, lenken: im Wasser,
  // segeln: um diesen Anteil ist die Schwerkraft ganz oben kleiner, nase: Nasenspitze vor der Körpermitte.
  const TIERE = {
    orca: { name: 'Orca', kann: 'springt kräftig', schwung: 1, dreh: 1, lenken: 1, segeln: 0, nase: NASE },
    delfin: { name: 'Delfin', kann: 'dreht schnell', schwung: 0.96, dreh: 1.25, lenken: 1.2, segeln: 0, nase: 1.6 },
    rochen: { name: 'Leuchtrochen', kann: 'segelt oben', schwung: 0.93, dreh: 0.92, lenken: 1, segeln: 0.6, nase: 1.2 }
  };
  const SEGEL_V = 4.5;                // segeln: nur solange er so langsam steigt oder fällt
  const PERFEKT = 0.2;                // Nase so genau voran (Bogenmaß)
  const DREHEN = TAU / 0.8;           // gehaltener Salto

  const wickeln = function (a) { return a - TAU * Math.round(a / TAU); };
  const klemmen = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const nah = function (ist, soll, rate, dt) { return ist + (soll - ist) * (1 - Math.exp(-rate * dt)); };

  function zufall(saat) {             // fester Zufall je Zahl: Ringe stehen immer am selben Platz
    const s = Math.sin(saat * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // Alle 28 Meter ein Ring in der Luft.
  // Etwa jeder dritte hängt so hoch (13 bis 22 m), dass man ihn nur mit Serie erreicht.
  function ring(st, i) {
    const hoch = zufall(i * 5 + 2 + st.saat) < 0.35;
    return {
      i: i, hoch: hoch,
      x: i * 28 + 14 + (zufall(i + st.saat) - 0.5) * 12,
      y: hoch ? 13 + zufall(i * 3 + 1 + st.saat) * 9 : 3.2 + zufall(i * 3 + 1 + st.saat) * 5.8,
      r: st.stufe.ring * (hoch ? 1.1 : 1)
    };
  }

  // wahl = { tier: Kennung, aufgaben: Stand aus Aufgaben.stand() }; ohne Angabe Orca und keine Aufgaben
  function neu(stufeId, saat, wahl) {
    const id = STUFEN[stufeId] ? stufeId : 'leicht', w = wahl || {}, tierId = TIERE[w.tier] ? w.tier : 'orca';
    return {
      tierId: tierId, tier: TIERE[tierId],
      stand: w.aufgaben || null, aufgabe: w.aufgaben ? Aufgaben.naechste(w.aufgaben) : null, aufgabenZahl: 0,
      jetzt: leererSprung(),
      id: id, stufe: STUFEN[id], saat: saat || 0,
      t: 0, rest: DAUER, ende: false,
      ort: 'wasser',                  // wasser | luft | lauf
      x: 0, y: -4, vx: VRUHE, vy: 0,
      kurs: 0, dreh: 0,               // Schwimmrichtung und Drehtempo im Wasser
      tempo: VRUHE,
      winkel: 0,                      // sichtbare Körperrichtung
      schwanz: 0,                     // Phase des Flossenschlags
      seite: 0, seiteZiel: 0,         // 0 = Blick nach rechts, PI = nach links (als Rolle um die Längsachse)
      rolle: 0, biegung: 0,
      nachdreh: 0,                    // Rest einer schiefen Landung, klingt weich aus
      weich: 0,                       // nach dem Eintauchen lenkt der Orca erst langsam wieder
      versatz: 0, versatzTempo: 0, salti: 0, saltoRichtung: 0,
      schraube: 0, schrauben: 0, beides: 0,
      trick: null, naechste: null,
      mued: {}, arten: {}, nordlicht: false,
      sperre: {}, los: {}, halt: {}, auf: 0, frueh: false, art: null, kand: null, kandZeit: 0, k: {}, rollSinn: 1,
      omega: 0, dreht: null, summe: {}, rollRest: 0, schuettel: 0, perfekt: 0,
      luftZeit: 0, gipfel: 0,
      lauf: 0, laufBereit: 0, flach: 0,
      punkte: 0, serie: 0, hoechster: 0, bestes: null,
      sprunge: 0, sauber: 0, klatscher: 0, ringe: 0, hoheRinge: 0, saltiGesamt: 0, schraubenGesamt: 0, beidesGesamt: 0, laeufe: 0,
      genommen: {}, ereignisse: []
    };
  }

  // Was im laufenden Sprung schon gelungen ist (für die Aufgaben)
  function leererSprung() { return { vor: 0, rueck: 0, schraube: 0, beides: 0, ring: 0, hoherRing: 0, hoehe: 0, perfekt: false }; }

  // Ein Sprung ist sauber zu Ende: Ist die Aufgabe geschafft, kommt gleich die nächste.
  function aufgabePruefen(st) {
    const a = st.aufgabe;
    if (!a || !Aufgaben.erfuellt(a, st.jetzt)) return;
    Aufgaben.abhaken(st.stand, a);
    st.punkte += a.punkte;
    st.aufgabenZahl++;
    st.aufgabe = Aufgaben.naechste(st.stand);
    st.ereignisse.push({ art: 'aufgabe', punkte: a.punkte, alle: !a.meister && Aufgaben.anzahl(st.stand) === Aufgaben.LISTE.length });
  }

  const faktor = function (st) { return 1 + Math.min(st.serie, 4) * 0.5; };

  function werten(st, name, grund) {
    const p = Math.round(grund * faktor(st));
    st.punkte += p;
    if (name !== 'Sauber!' && name !== 'Perfekt!' && (!st.bestes || p > st.bestes.punkte)) st.bestes = { name: name, punkte: p };
    st.ereignisse.push({ art: 'punkte', name: name, punkte: p });
  }

  const SALTO_NAMEN = ['', '', 'Doppel', 'Dreifach', 'Vierfach', 'Fünffach'];
  function saltoName(n, richtung) {
    const art = richtung > 0 ? 'Salto vorwärts' : 'Salto rückwärts';
    if (n < 2) return art;
    return (SALTO_NAMEN[n] || n + 'fach') + art.replace('Salto', 'salto');
  }

  // ---------- Wasser ----------
  // Links/Rechts drehen den Orca, Hoch gibt Schwung, Runter bremst. Er schwimmt immer in Blickrichtung.
  function imWasser(st, e, dt) {
    st.weich = Math.max(0, st.weich - dt);
    const lenken = 1 - klemmen(st.weich / 0.35, 0, 1) * 0.85;
    const dir = (e.links ? 1 : 0) - (e.rechts ? 1 : 0);          // Links dreht gegen den Uhrzeigersinn
    const gas = (e.hoch ? 1 : 0) - (e.runter ? 1 : 0);
    const tief = klemmen((GRUND + 4 - st.y) / 4, 0, 1);
    const nachRechts = Math.cos(st.kurs) >= 0;
    let drehSoll = dir * Math.max(1.8, DREHEN_WASSER - st.tempo * 0.05) * lenken * st.tier.lenken;
    // Nahe am Grund biegt er von selbst nach oben, an der Oberfläche (zu langsam zum Springen) flach.
    if (tief > 0 && Math.sin(st.kurs) < 0) drehSoll += (nachRechts ? 1 : -1) * 4.5 * tief;
    if (st.y >= -0.02 && Math.sin(st.kurs) > 0) drehSoll += (nachRechts ? -1 : 1) * 3;
    drehSoll *= klemmen(1 - st.auf / 0.08, 0, 1);     // die Nase ist draußen: das Lenken klingt weich aus
    st.dreh = nah(st.dreh, drehSoll, 10, dt);
    st.kurs = wickeln(st.kurs + st.dreh * dt);

    // Schwung baut sich nach und nach auf; ohne Taste gleitet er und wird langsam langsamer.
    const vm = schwungMax(st.serie) * st.tier.schwung;
    const soll = gas > 0 ? vm : gas < 0 ? 0.8 : VRUHE;
    const rate = gas > 0 ? 5.5 * vm / 22 : gas < 0 ? 12 : 1.6;
    st.tempo += klemmen(soll - st.tempo, -rate * dt, rate * dt);
    st.vx = Math.cos(st.kurs) * st.tempo;
    st.vy = Math.sin(st.kurs) * st.tempo;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    if (st.y < GRUND) st.y = GRUND;

    st.laufBereit = Math.max(0, st.laufBereit - dt);
    if (st.y > 0) {
      if (st.vy > 4.5) return abheben(st);
      st.y = 0;                                       // zu schwach zum Springen: er bleibt an der Oberfläche
    }
    // Schwanzlauf: flach und schnell dicht unter der Oberfläche, mit Hoch gedrückt
    const flach = st.y > -1.5 && st.tempo > 13 && Math.abs(Math.sin(st.kurs)) < 0.22 && st.laufBereit <= 0 && gas > 0;
    st.flach = flach ? st.flach + dt : 0;
    if (st.flach > 0.55) {
      st.ort = 'lauf'; st.lauf = 0; st.flach = 0; st.dreh = 0;
      st.kurs = Math.cos(st.kurs) >= 0 ? 0 : PI;
      st.laeufe++;
      werten(st, 'Schwanzlauf', 150);
      st.ereignisse.push({ art: 'lauf' });
    }
    st.winkel = st.kurs;
    // Bauch zeigt nach unten: beim Wenden dreht er sich weich um die eigene Achse.
    const c = Math.cos(st.kurs);
    if (c > 0.3) st.seiteZiel = 0; else if (c < -0.3) st.seiteZiel = PI;
  }

  // Hoch und Runter, die jetzt schon gedrückt sind (Schwung holen, bremsen), zählen erst nach neuem Drücken,
  // Links und Rechts auch, wenn sie weiter gehalten werden.
  function tastenMerken(st) {
    st.sperre = { links: !!st.k.links, rechts: !!st.k.rechts, hoch: !!st.k.hoch, runter: !!st.k.runter };
    st.los = {}; st.halt = {};
    st.art = null; st.kand = null; st.kandZeit = 0;
  }

  // Kommt die Nase für einen Sprung aus dem Wasser?
  function auftauchen(st, k, dt) {
    const s = Math.sin(st.kurs);
    if (!(s > 0.3 && st.tempo * s > 4.5 && st.y + st.tier.nase * s > 0)) { st.auf = 0; return; }
    if (!st.auf) tastenMerken(st);
    st.auf += dt;
    wandeln(st, k, dt);
  }

  function abheben(st) {
    st.ort = 'luft';
    const r = st.vx >= 0 ? 1 : -1;
    st.vx = r * Math.max(Math.abs(st.vx), 2.6);       // nie ganz senkrecht, sonst kippt die Richtung ruckartig
    st.versatz = wickeln(st.winkel - Math.atan2(st.vy, st.vx));
    st.omega = 0; st.dreht = null; st.summe = {}; st.rollRest = 0; st.schuettel = 0;
    st.versatzTempo = 0; st.salti = 0; st.saltoRichtung = 0;
    st.schraube = 0; st.schrauben = 0; st.beides = 0;
    st.trick = null;
    st.naechste = null;
    if (!st.auf) tastenMerken(st);                    // sonst schon geschehen, als die Nase herauskam
    st.auf = 0;
    st.arten = {}; st.nordlicht = false; st.jetzt = leererSprung();
    st.luftZeit = 0; st.gipfel = 0;
    st.seite = st.seiteZiel = Math.cos(st.winkel) >= 0 ? 0 : PI;
    st.ereignisse.push({ art: 'absprung', tempo: st.tempo });
  }

  // ---------- Luft ----------
  // Leuchtrochen: ganz oben trägt ihn die Luft, weich ein- und ausgeblendet.
  function schwere(st, vy) {
    if (!st.tier.segeln) return G;
    const q = vy / SEGEL_V;
    return G * (1 - st.tier.segeln * Math.max(0, 1 - q * q));
  }

  function zeitBisWasser(st) {
    if (st.tier.segeln && st.vy > -SEGEL_V) {
      let y = Math.max(0, st.y), v = st.vy, t = 0;
      while (t < 8 && (y > 0 || v > 0)) { v -= schwere(st, v) / 60; y += v / 60; t += 1 / 60; }
      return t;
    }
    const w = st.vy * st.vy + 2 * G * Math.max(0, st.y);
    return (st.vy + Math.sqrt(w)) / G;
  }

  const VIELFACH = function (n) { return n < 2 ? '' : SALTO_NAMEN[n] || n + 'fach'; };
  const mitVor = function (vorn, wort) { return vorn ? vorn + wort.toLowerCase() : wort; };

  // Eine ganze Drehung ist geschafft: Punkte geben.
  // Dasselbe Kunststück bringt bei jeder Wiederholung weniger; andere Kunststücke erholen es wieder.
  // Verschiedene Kunststücke im selben Sprung geben einen Bonus.
  const WERT = { salto: 100, schraube: 120, beides: 320 };
  function zaehlen(st, t) {
    let n, name;
    if (t.art === 'salto') {
      st.salti = t.vor === st.saltoRichtung ? st.salti + 1 : 1;
      st.saltoRichtung = t.vor;
      st.saltiGesamt++;
      n = st.salti; name = saltoName(n, t.vor);
      st.jetzt[t.vor > 0 ? 'vor' : 'rueck']++;
    } else if (t.art === 'schraube') {
      st.schrauben++; st.schraubenGesamt++; st.jetzt.schraube++;
      n = st.schrauben; name = mitVor(VIELFACH(n), 'Schraube');
    } else {
      st.beides++; st.beidesGesamt++; st.jetzt.beides++;
      n = st.beides; name = mitVor(VIELFACH(n), 'Schraubensalto');
    }
    const art = t.art + (t.art === 'schraube' ? (t.roll || 1) : t.vor);
    const muede = st.mued[art] || 0;
    werten(st, name, Math.round(WERT[t.art] * (1 + 0.4 * (Math.min(n, 4) - 1)) / (1 + 0.5 * muede)));
    for (const k in st.mued) if (k !== art) st.mued[k] = Math.max(0, st.mued[k] - 0.5);
    st.mued[art] = muede + 1;
    if (!st.arten[art]) {
      st.arten[art] = true;
      const z = Object.keys(st.arten).length;
      if (z >= 2) werten(st, z >= 3 ? 'Große Show!' : 'Abwechslung!', 150 * (z - 1));
    }
  }

  // Ganze Drehungen vormerken: Schraube und alles auf Sehr leicht. Der freie Salto dreht nur, solange gehalten wird.
  function vormerken(st, art) {
    if (st.stufe.auto || art === 'schraube') st.naechste = art;
  }

  const richtungVon = function (st, e) {             // Pfeil gegen die Flugrichtung: rückwärts
    const r = st.vx >= 0 ? 1 : -1;
    const vor = (e.lx || 0) * r < -0.35 ? -1 : 1;
    return { vor: vor, sinn: -vor * r };
  };

  // Eine ganze Drehung beginnt und endet weich, in der Mitte ist sie am schnellsten.
  const weichDrehen = function (p) { return p - 0.4 * Math.sin(TAU * p) / TAU; };

  // Ganze Drehungen: Schraube immer, auf Leicht auch Salto und Beides.
  function ganzeDrehung(st, e, dt, halten) {
    const ganz = function (a) { return st.stufe.auto || a === 'schraube'; };
    if (!st.trick && st.y > 0) {
      const art = st.naechste || ARTEN.filter(function (a) { return halten[a] && ganz(a); })[0];
      st.naechste = null;
      if (art) {
        const r = richtungVon(st, e);
        st.trick = { art: art, p: 0, vor: r.vor, sinn: r.sinn, roll: e.hr || 1 };
      }
    }
    const t = st.trick;
    if (!t) return;
    const dauer = DREHZEIT[t.art] / st.tier.dreh, fehlt = (1 - t.p) * dauer;
    const eile = klemmen(fehlt / Math.max(0.05, zeitBisWasser(st) - 0.1), 1, st.stufe.eile);
    const d = Math.min(1 - t.p, dt * eile / dauer);
    const w = weichDrehen(t.p + d) - weichDrehen(t.p);
    t.p += d;
    if (t.art !== 'schraube') { st.winkel += t.sinn * TAU * w; st.versatzTempo = t.sinn * TAU * w / dt; }
    if (t.art !== 'salto') st.schraube += (t.roll || 1) * TAU * w;
    if (t.p >= 1 - 1e-9) {
      st.trick = null;
      zaehlen(st, t);
      // gehalten oder noch einmal getippt: gleich weiter
      if (!st.naechste && halten[t.art]) st.naechste = t.art;
    }
  }

  // Mittel und Schwer: dreht, solange gehalten wird, und schwingt nach dem Loslassen kurz aus.
  function freiesDrehen(st, e, dt, halten) {
    if (st.stufe.auto) return;
    const an = ['beides', 'salto'].filter(function (a) { return halten[a]; })[0];
    if (an && st.y > 0) {
      const r = richtungVon(st, e);
      if (!st.dreht || st.dreht.art !== an || st.dreht.vor !== r.vor) {     // auch der Gegenpfeil im selben Sprung
        st.dreht = { art: an, vor: r.vor, sinn: r.sinn, zeit: st.dreht ? st.dreht.zeit : 0 };
      }
      st.dreht.zeit += dt;
      const an01 = klemmen((st.dreht.zeit - SANFT.bis) / (SANFT.voll - SANFT.bis), 0, 1);
      st.omega = nah(st.omega, st.dreht.sinn * DREHEN * st.tier.dreh * (SANFT.tempo + (1 - SANFT.tempo) * an01), 14, dt);
      // Eine weitere Schraube beginnt nur, wenn sie vor dem Wasser noch fertig wird.
      if (an === 'beides' && st.rollRest <= 0 && (!st.dreht.rollen || zeitBisWasser(st) > DREHZEIT.beides / st.tier.dreh)) {
        st.dreht.rollen = (st.dreht.rollen || 0) + 1;
        st.rollRest = TAU; st.rollSinn = e.hr || 1;
      }
    } else {
      if (st.dreht) st.dreht.zeit = 0;
      st.omega = nah(st.omega, 0, 16, dt);
    }

    if (st.rollRest > 0) {                            // die Schraube in "Beides" dreht ihre Runde fertig
      const d = Math.min(st.rollRest, TAU / DREHZEIT.beides * st.tier.dreh * dt);
      st.schraube += st.rollSinn * d; st.rollRest -= d;
    }
    const t = st.dreht;
    if (!t) return;
    st.winkel += st.omega * dt;
    st.versatzTempo = st.omega;
    // Volle Drehungen zählen, auch mit Pause dazwischen.
    const k = t.art + t.vor, s = st.summe[k] || (st.summe[k] = { weg: 0, n: 0 });
    s.weg += Math.max(0, st.omega * t.sinn) * dt;
    if (s.weg >= (s.n + 1) * TAU - 0.35) { s.n++; zaehlen(st, t); }
  }

  function kunststuecke(st, e, dt) {
    const tipp = e.tipp || [], halten = e.halten || {};
    for (let i = 0; i < tipp.length; i++) vormerken(st, tipp[i]);
    st.versatzTempo = 0;
    ganzeDrehung(st, e, dt, halten);
    freiesDrehen(st, e, dt, halten);
  }

  const dreht = function (st) { return (st.trick && st.trick.art !== 'schraube') || Math.abs(st.omega) > 1; };

  // Leicht: fehlt kurz vor dem Wasser nur wenig, hilft das Spiel.
  function helfen(st, bahn, dt) {
    if (!st.stufe.rett || st.vy >= 0 || zeitBisWasser(st) > 0.35) return;
    const ab = wickeln(bahn - st.winkel);
    // Fehlt nur wenig, richtet er ganz genau aus (Perfekt); fehlt mehr, hilft er nur bis "sauber".
    const zuViel = ab - klemmen(ab, -PERFEKT - 0.15, PERFEKT + 0.15);
    if (!dreht(st)) {
      if (Math.abs(ab) <= st.stufe.genau) st.winkel += klemmen(ab, -7 * dt, 7 * dt);
      else if (Math.abs(ab) <= st.stufe.rett) st.winkel += klemmen(zuViel, -3.5 * dt, 3.5 * dt);
    }
    const rolle = wickeln(st.schraube);
    if (!st.trick && st.rollRest <= 0 && Math.abs(rolle) <= 1.8) st.schraube -= klemmen(rolle, -4 * dt, 4 * dt);
  }

  function inDerLuft(st, e, dt) {
    st.luftZeit += dt;
    const bahnVorher = Math.atan2(st.vy, st.vx);
    st.vy -= schwere(st, st.vy) * dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.gipfel = st.jetzt.hoehe = Math.max(st.gipfel, st.y);
    const bahn = Math.atan2(st.vy, st.vx);
    st.winkel += st.stufe.folge * wickeln(bahn - bahnVorher);

    kunststuecke(st, e, dt);
    helfen(st, bahn, dt);
    st.winkel = wickeln(st.winkel);
    st.versatz = wickeln(st.winkel - bahn);

    // Ringe
    const i = Math.floor(st.x / 28);
    for (let k = i - 1; k <= i + 1; k++) {
      const g = ring(st, k), vorher = st.x - st.vx * dt;
      if (!st.genommen[k] && (vorher - g.x) * (st.x - g.x) <= 0 && Math.abs(st.y - g.y) < g.r) {
        st.genommen[k] = st.t;
        st.ringe++;
        st.jetzt.ring++;
        if (g.hoch) { st.hoheRinge++; st.jetzt.hoherRing++; }
        werten(st, g.hoch ? 'Hoher Ring' : 'Ring', g.hoch ? 300 : 120);
        st.ereignisse.push({ art: 'ring', x: g.x, y: g.y, hoch: g.hoch });
      }
    }

    // Ganz oben gibt es etwas zu entdecken: das Nordlicht
    if (!st.nordlicht && st.y >= 20) {
      st.nordlicht = true;
      werten(st, 'Nordlicht!', 250);
      st.ereignisse.push({ art: 'nordlicht', x: st.x, y: st.y });
    }

    if (st.y <= 0 && st.vy < 0) eintauchen(st);
  }

  function eintauchen(st) {
    const schief = wickeln(st.versatz);
    const rolle = wickeln(st.schraube);
    // Kleine Hüpfer zählen nicht und schaden nicht.
    const sprung = st.gipfel >= 1.2;
    const perfekt = sprung && Math.abs(schief) <= PERFEKT && Math.abs(rolle) <= 0.5;
    const sauber = !sprung || perfekt || (Math.abs(schief) <= st.stufe.tol && Math.abs(rolle) <= st.stufe.rolle);
    // Eine fast fertige Drehung zählt bei sauberem Eintauchen mit.
    if (sprung && sauber && st.trick && st.trick.p > 0.85) zaehlen(st, st.trick);
    st.trick = null; st.naechste = null; st.versatzTempo = 0;
    st.dreht = null; st.omega = 0; st.rollRest = 0;
    const wucht = Math.hypot(st.vx, st.vy);
    st.ort = 'wasser';
    st.y = -0.01;
    st.kurs = Math.atan2(Math.min(st.vy, -2), st.vx);
    st.dreh = 0;
    st.nachdreh = schief;
    st.winkel = st.kurs + schief;
    st.weich = 0.35;
    st.laufBereit = 1.0;
    st.schraube = rolle;                              // der Rest dreht unter Wasser weich aus
    if (sprung) {
      st.sprunge++;
      st.hoechster = Math.max(st.hoechster, st.gipfel);
      if (sauber) {
        st.sauber++;
        if (perfekt) st.perfekt++;
        werten(st, perfekt ? 'Perfekt!' : 'Sauber!', 10 + Math.round(st.gipfel) * 5 + (perfekt ? 100 : 0));
        st.serie++;
        st.jetzt.perfekt = perfekt;
        aufgabePruefen(st);
      } else {
        st.klatscher++;
        st.serie = 0;
        st.schuettel = 0.9;                           // er schüttelt sich kurz, passiert ist nichts
        st.ereignisse.push({ art: 'klatscher' });
      }
    }
    st.tempo = klemmen(wucht * (sauber ? 0.95 : 0.35), VRUHE, schwungMax(st.serie) * st.tier.schwung);
    st.ereignisse.push({ art: 'eintauchen', note: !sprung ? 'klein' : perfekt ? 'perfekt' : sauber ? 'sauber' : 'platsch', sauber: sauber, sprung: sprung, wucht: wucht });
  }

  // ---------- Schwanzlauf ----------
  function aufDemSchwanz(st, e, dt) {
    st.lauf += dt;
    const r = Math.cos(st.kurs) >= 0 ? 1 : -1;
    const a = klemmen(st.lauf / 0.35, 0, 1) * klemmen((LAUF_DAUER - st.lauf) / 0.45, 0, 1);
    const weich = a * a * (3 - 2 * a);
    st.tempo = Math.max(9, st.tempo - 3.5 * dt);
    st.vx = r * st.tempo * 0.75;
    st.x += st.vx * dt;
    const yVorher = st.y;
    st.y = nah(st.y, 2.0 * weich - 0.5, 10, dt);
    st.vy = (st.y - yVorher) / dt;
    const hoch = weich * 1.32 + Math.sin(st.lauf * 15) * 0.06 * weich;
    st.winkel = r > 0 ? hoch : PI - hoch;
    st.kurs = r > 0 ? 0 : PI;
    if (st.lauf >= LAUF_DAUER) {
      st.ort = 'wasser';
      st.y = Math.min(st.y, -0.3);
      st.winkel = st.kurs;
      st.laufBereit = 3.5;
      st.weich = 0.2;
    }
  }

  // Pfeile in der Luft: Links/Rechts = Salto, Hoch/Runter = Schraube, beides zusammen = Schraubensalto.
  // Läuft schon, wenn die Nase herauskommt; ausgelöst wird erst in der Luft. Kurz entprellt,
  // damit Links+Hoch, nicht ganz gleichzeitig gedrückt, nicht erst als Salto oder Schraube zählt.
  function wandeln(st, k, dt) {
    const t = { links: !!k.links, rechts: !!k.rechts, hoch: !!k.hoch, runter: !!k.runter };
    for (const n in t) {
      if (!st.sperre[n]) continue;
      st.los[n] = t[n] ? 0 : (st.los[n] || 0) + dt;
      if (t[n] && (n === 'links' || n === 'rechts')) st.halt[n] = (st.halt[n] || 0) + dt;
      if (st.los[n] >= WIEDER || st.halt[n] >= UEBERNAHME) st.sperre[n] = false;
      t[n] = false;
    }
    const lr = (t.rechts ? 1 : 0) - (t.links ? 1 : 0), hr = (t.hoch ? 1 : 0) - (t.runter ? 1 : 0);
    const art = lr && hr ? 'beides' : lr ? 'salto' : hr ? 'schraube' : null;
    if (art !== st.kand) { st.kand = art; st.kandZeit = 0; st.frueh = st.ort !== 'luft' || st.luftZeit < ABSPRUNG_RUHE; } else st.kandZeit += dt;
    const noetig = !st.kand ? ENTPRELL : st.frueh ? DRUCK.salto : st.kand === 'salto' && !st.stufe.auto ? DRUCK.frei : DRUCK[st.kand];
    const tipp = [];
    if (st.ort === 'luft' && st.kandZeit >= noetig && st.kand !== st.art) { st.art = st.kand; if (st.art) tipp.push(st.art); }
    const halten = {};
    if (st.art) halten[st.art] = true;
    return { lx: lr, hr: hr, tipp: tipp, halten: halten };
  }

  // Nach dem Ende der Runde: Er taucht ruhig zu Ende ein, pendelt sich ein und schwimmt gemächlich weiter.
  // Keine Tasten, keine Punkte, keine Ereignisse.
  function ausklingen(st, dt) {
    const rechts = Math.cos(st.kurs) >= 0, neigung = klemmen((-4 - st.y) * 0.25, -0.5, 0.5);
    const ab = wickeln((rechts ? neigung : PI - neigung) - st.kurs);
    st.dreh = nah(st.dreh, klemmen(ab * 2, -1.5, 1.5), 5, dt);
    st.kurs = wickeln(st.kurs + st.dreh * dt);
    st.tempo = nah(st.tempo, VRUHE, 1.2, dt);
    st.vx = Math.cos(st.kurs) * st.tempo; st.vy = Math.sin(st.kurs) * st.tempo;
    st.x += st.vx * dt;
    st.y = klemmen(st.y + st.vy * dt, GRUND, 0);
    st.seiteZiel = rechts ? 0 : PI;
  }

  // Ein Rechenschritt. k = { links, rechts, hoch, runter }: welche Pfeile gerade gedrückt sind.
  function schritt(st, k) {
    const dt = DT;
    if (!st.ende) {
      st.t += dt;
      st.rest = Math.max(0, st.rest - dt);
      if (st.ort === 'wasser' && st.rest <= 0) st.ende = true;
    }

    k = st.ende ? {} : k || {};
    st.k = k;
    if (st.ende) ausklingen(st, dt);
    else if (st.ort === 'wasser') { auftauchen(st, k, dt); imWasser(st, k, dt); }
    else if (st.ort === 'luft') inDerLuft(st, wandeln(st, k, dt), dt);
    else aufDemSchwanz(st, k, dt);

    // Darstellung: Flossenschlag, Körperbiegung, Rolle
    st.schuettel = Math.max(0, st.schuettel - dt);
    st.schwanz += dt * (st.ort === 'luft' ? 4 : 3.5 + st.tempo * 0.55);
    const dreht = st.ort === 'wasser' ? st.dreh * 0.17 : st.ort === 'luft' ? st.versatzTempo * 0.085 - 0.15 * Math.sign(st.vx) * Math.cos(st.seite) : 0;
    st.biegung = nah(st.biegung, klemmen(dreht, -0.75, 0.75), 8, dt);
    st.seite = nah(st.seite, st.seiteZiel, 7, dt);
    if (st.ort !== 'luft') {
      st.schraube = nah(st.schraube, 0, 7, dt);
      st.nachdreh = nah(st.nachdreh, 0, Math.abs(st.nachdreh) > 1.3 ? 3.5 : 7, dt);
      if (st.ort === 'wasser') st.winkel = st.kurs + st.nachdreh;
    }
    st.rolle = st.seite + st.schraube;
  }

  // ---------- Pfeile ----------
  // Pfeiltasten und Touch-Knöpfe: jede Quelle (Taste oder Finger) hält höchstens einen Pfeil.
  // Mehrere Pfeile zugleich sind möglich; wechselt ein Finger auf einen anderen Knopf, wechselt die Taste.
  const PFEILE = ['links', 'rechts', 'hoch', 'runter'];
  function tasten() {
    const quelle = new Map();
    const haelt = function (n) { let ja = false; quelle.forEach(function (p) { if (p === n) ja = true; }); return ja; };
    return {
      druecken: function (q, n) { if (PFEILE.indexOf(n) >= 0) quelle.set(q, n); else quelle.delete(q); },
      loslassen: function (q) { quelle.delete(q); },
      alleLos: function () { quelle.clear(); },
      haelt: haelt,
      gedrueckt: function () { return quelle.size > 0; },
      lesen: function () { return { links: haelt('links'), rechts: haelt('rechts'), hoch: haelt('hoch'), runter: haelt('runter') }; }
    };
  }

  const Orca = {
    DT: DT, DAUER: DAUER, GRUND: GRUND, VMAX: V_VOLL, schwungMax: schwungMax, G: G, DREHZEIT: DREHZEIT, ABSPRUNG_RUHE: ABSPRUNG_RUHE, WIEDER: WIEDER, PERFEKT: PERFEKT, STUFEN: STUFEN, TIERE: TIERE,
    neu: neu, schritt: schritt, ring: ring, tasten: tasten, faktor: faktor, wickeln: wickeln
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Orca;
  else wurzel.Orca = Orca;
})(this);
