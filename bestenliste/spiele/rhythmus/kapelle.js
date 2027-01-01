// Kapelle: Begleitung mit mehreren Instrumenten für Lieder mit dem Feld "band" (lieder.js).
// Klänge: klang/kapelle (Trompete, Klarinette, Posaune, Tuba, Trommeln, Becken: freie Aufnahmen,
// Banjo: selbst berechnet; Nachweise in LIZENZEN.md). Die Zeiten laufen über die Audio-Uhr.
const Kapelle = (function () {
  'use strict';

  // Aufnahme -> gemessene Tonhöhe (Halbtonnummer, C4 = 60)
  const TOENE = {
    tr: { A2: 57.02, C3: 59.96, Ds3: 63.04, G3: 66.99, As3: 69.98, D4: 73.95, F4: 76.98 },
    kl: { D3: 62.04, F3: 65.01, As3: 70.02, D4: 74.03, F4: 77.02, As4: 82.04 },
    po: { As1: 46, D2: 50, F2: 53, C3: 60, Ds3: 63.01 },
    tu: { F0: 28.76, As0: 34.01, Ds1: 39.06, F1: 41.04, As1: 46.04 },
    ba: { 48: 48, 53: 53, 58: 58, 63: 63, 68: 68, 73: 73 },
    vi: { G3: 54.98, C4: 59.85, E4: 63.99, A4: 69.08, C5: 71.95, E5: 76.26, A5: 80.92 },
    fl: { C3: 59.97, E3: 63.98, A3: 69.03, C4: 72.02, E4: 76.05, A4: 81.08, C5: 84.03 },
    ha: { D2: 37.93, A2: 44.97, E3: 51.97, B3: 58.92, F4: 64.99, C5: 71.93, G5: 78.94 },
    vc: { C1: 35.95, G1: 42.94, D2: 50.07, A2: 57.02, E3: 64.02, B3: 71.07 },   // Celli
    st: { G2: 54.96, D3: 61.96, A3: 68.93, E4: 76.05, B4: 83.01 },              // Geigengruppe
    ho: { G1: 43.08, D2: 49.92, A2: 57, C3: 59.99 },                            // Horn
    kb: { E0: 28.07, As0: 34.02, E1: 39.91, A1: 45.16, Cs2: 49.05 },            // Kontrabass, gezupft
    gi: { 40: 40, 45: 45, 50: 50, 55: 55, 60: 60, 65: 65 },                     // Gitarre
    ak: { 43: 43, 48: 48, 53: 53, 58: 58, 63: 63, 68: 68, 73: 73, 78: 78, 83: 83 },   // Akkordeon
    gl: { G4: 79.08, C5: 84.12, G5: 91.12, C6: 96.15 },                         // Glockenspiel
    pi: { G4: 79.02, C5: 83.94, G5: 91.05, C6: 96.07 }                          // Piccoloflöte
  };
  // Besetzungen (Feld band.stil). Fehlt die Angabe, spielt die Jazz-Kapelle.
  const BESETZUNG = {
    jazz:  { arten: ['tr', 'kl', 'po', 'tu', 'ba'], schlagzeug: true },
    blas:  { arten: ['tr', 'kl', 'po', 'tu', 'ho'], schlagzeug: true },   // Blaskapelle für Volkslieder
    geige: { arten: ['vi', 'fl', 'ba', 'tu'], schlagzeug: true },   // Geige und Banjo
    sanft: { arten: ['fl', 'vi', 'kl', 'ha'], schlagzeug: false },  // Flöte, Geige, Harfe für ruhige Lieder
    pub:   { arten: ['vi', 'fl', 'ba', 'gi', 'kb', 'vc', 'st'], trommeln: ['bo-1', 'bo-2'] },   // irische Runde, voll
    see:   { arten: ['ak', 'vi', 'fl', 'gi', 'kb', 'vc', 'st'], trommeln: ['bo-1', 'bo-2'] },   // Seemannslied mit Akkordeon
    bunt:  { arten: ['kl', 'gl', 'pi', 'ak', 'tr', 'po', 'tu', 'kb', 'ho'], schlagzeug: true }, // Kinderlied, jede Zeile anders
    fein:  { arten: ['vi', 'fl', 'ha', 'gi', 'kb', 'vc', 'st', 'ho'] }                          // Streicher, Harfe, Horn
  };
  const stilVon = function (lied) { return lied.band && lied.band.stil || 'jazz'; };
  const SCHLAG = ['sn-1', 'sn-2', 'sn-3', 'bd-1', 'be-1', 'cr-1'];
  const VORLAUF = 0.010;      // Stille am Anfang der MP3-Aufnahmen
  const SWING = 0.64;         // so weit rutscht die zweite Achtel im Schlag nach hinten

  const puffer = {}, zusage = {};
  function namen(lied) {
    const b = BESETZUNG[stilVon(lied)], l = b.schlagzeug ? SCHLAG.slice() : (b.trommeln || []).slice();
    b.arten.forEach(function (i) { Object.keys(TOENE[i]).forEach(function (n) { l.push(i + '-' + n); }); });
    return l;
  }
  function anteil(lied) {
    const l = namen(lied);
    return l.filter(function (n) { return puffer[n]; }).length / l.length;
  }

  // Lädt die Klänge, die dieses Lied braucht, jeden nur einmal. Klappt es nicht, spielt das
  // Lied mit der einfachen Begleitung, und beim nächsten Lied wird es noch einmal versucht.
  function laden(ctx, ort, version, lied) {
    const limit = new Promise(function (_, nein) { setTimeout(function () { nein(new Error('zu langsam')); }, 20000); });
    const alle = Promise.all(namen(lied).map(function (n) {
      if (!zusage[n]) zusage[n] = fetch(ort + n + '.mp3' + version)
        .then(function (r) { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (ja, nein) { ctx.decodeAudioData(b, ja, nein); }); })
        .then(function (p) { puffer[n] = p; })
        .catch(function (e) { delete zusage[n]; throw e; });
      return zusage[n];
    }));
    return Promise.race([alle, limit]).catch(function () { /* bereit() bleibt falsch */ });
  }

  // Ein Ton eines Instruments. Zurück kommt der Regler, mit dem das Spiel ihn leiser macht.
  // Verzierungen (zier): g = Rutscher, zwei Halbtöne von unten; s = kurz von unten anschleifen;
  // v = langer Ton bebt zum Ende hin; f = am Ende abfallen lassen.
  function ton(ctx, art, nr, start, dauer, laut, ziel, zier) {
    zier = zier || '';
    let name = null, ab = 99;
    Object.keys(TOENE[art]).forEach(function (n) {
      const a = Math.abs(TOENE[art][n] - nr);
      if (a < ab) { ab = a; name = n; }
    });
    const q = ctx.createBufferSource(), v = ctx.createGain(), dp = ctx.createGain();
    q.buffer = puffer[art + '-' + name];
    const tempo = Math.pow(2, (nr - TOENE[art][name]) / 12);
    const r = q.playbackRate, hoehe = function (h) { return tempo * Math.pow(2, h / 12); };
    if (zier.indexOf('g') >= 0) { r.setValueAtTime(hoehe(-2), start); r.exponentialRampToValueAtTime(tempo, start + 0.13); }
    else if (zier.indexOf('s') >= 0) { r.setValueAtTime(hoehe(-1), start); r.exponentialRampToValueAtTime(tempo, start + 0.07); }
    else r.setValueAtTime(tempo, start);
    if (zier.indexOf('v') >= 0 && dauer > 0.45) {   // Beben: erst gerade, dann immer stärker
      const an = start + Math.min(0.35, dauer * 0.4), halb = 0.088;
      r.setValueAtTime(tempo, an);
      for (let z = an + halb, i = 0; z < start + dauer; z += halb, i++) {
        r.linearRampToValueAtTime(hoehe((i % 2 ? -1 : 1) * Math.min(0.38, 0.12 + i * 0.05)), z);
      }
    }
    if (zier.indexOf('f') >= 0) {
      const ab2 = start + Math.max(dauer - 0.05, 0.1);
      r.setValueAtTime(tempo, ab2);
      r.exponentialRampToValueAtTime(hoehe(-5), ab2 + 0.24);
    }
    v.gain.setValueAtTime(laut, start);
    const zupf = art === 'ba' || art === 'ha' || art === 'gi' || art === 'kb' || art === 'gl';
    const weich = art === 'st' || art === 'vc' || art === 'ho';   // Gruppen: weich an- und ausklingen
    if (weich) {
      v.gain.setValueAtTime(laut * 0.25, start);
      v.gain.linearRampToValueAtTime(laut, start + Math.min(0.12, dauer * 0.4));
    } else if (!zupf) {   // Bläser und Geige: kräftig ansetzen, dann etwas zurück, damit andere Platz haben
      v.gain.setValueAtTime(laut * 1.2, start);
      v.gain.setTargetAtTime(laut * 0.85, start + 0.06, 0.12);
    }
    const ende = start + Math.max(dauer, 0.08);
    v.gain.setTargetAtTime(0, ende, art === 'ha' || art === 'gi' || art === 'gl' ? 0.18 : weich ? 0.11 : art === 'kb' ? 0.08 : art === 'ba' ? 0.05 : zier.indexOf('f') >= 0 ? 0.07 : 0.035);
    q.connect(v); v.connect(dp); dp.connect(ziel);
    q.start(start, VORLAUF * tempo);
    q.stop(ende + (art === 'ha' || art === 'gi' || art === 'gl' || weich ? 1 : 0.4));
    return dp;
  }
  function schlag(ctx, name, start, laut, ziel, tempo) {
    const q = ctx.createBufferSource(), v = ctx.createGain();
    q.buffer = puffer[name];
    q.playbackRate.value = tempo || 1;
    v.gain.value = laut;
    q.connect(v); v.connect(ziel);
    q.start(start, VORLAUF);
  }

  function swing(s) {
    const g = Math.floor(s + 1e-6), r = s - g;
    return Math.abs(r - 0.5) < 0.01 ? g + SWING : s;
  }
  const inLage = function (pc, unten) { return unten + ((pc - unten) % 12 + 12) % 12; };

  // "G4:1.5:sv" -> Ton, Beginn und Länge in Schlägen, Verzierungen. P ist eine Pause.
  function stimme(text) {
    let s = 0;
    const l = [];
    text.trim().split(/\s+/).forEach(function (teil) {
      const x = teil.split(':'), d = parseFloat(x[1]);
      if (x[0] !== 'P') l.push({ ton: x[0], s: s, d: d, zier: x[2] || '' });
      s += d;
    });
    return l;
  }

  // Verzierte Melodie der Trompete (Feld band.trompete), nur zum Anhören und Mitsingen.
  // Beim Mitspielen erklingt die einfache Melodie, damit jeder Ton zur Taste passt.
  function melodie(lied, strophen, laenge) {
    const feld = lied.band && lied.band.trompete, l = [];
    if (!feld) return null;
    for (let n = 0; n < strophen; n++) {
      stimme(feld[n % feld.length]).forEach(function (x) {
        l.push({ ton: x.ton, s: n * laenge + swing(x.s), d: swing(x.s + x.d) - swing(x.s), zier: x.zier });
      });
    }
    return l;
  }

  // Alle Ereignisse der Kapelle, nach Zeit sortiert: { s: Schlag, art, nr, d: Schläge, l: Lautstärke }.
  // Erste Strophe kleine Besetzung, danach alle zusammen. Bei nur einer Strophe steigert sich
  // die zweite Hälfte. Vor dem Lied trommelt das Schlagzeug ein (statt der Klicks).
  function plan(lied, strophen, halbtonNr, einzaehlen) {
    const stil = stilVon(lied);
    if (stil === 'bunt') return planBunt(lied, strophen, halbtonNr, einzaehlen);
    if (stil === 'pub' || stil === 'fein' || stil === 'see') return planReich(lied, strophen, halbtonNr, einzaehlen);
    return stil === 'jazz' ? planJazz(lied, strophen, halbtonNr, einzaehlen) : planVolk(lied, strophen, halbtonNr, einzaehlen);
  }
  function planJazz(lied, strophen, halbtonNr, einzaehlen) {
    const b = lied.begleitung, takt = b.takt || 4, auftakt = b.auftakt || 0;
    const akkorde = Begleitung.akkordeLesen(b.akkorde);
    const letzter = akkorde[akkorde.length - 1], laenge = letzter.schlag + letzter.dauer;
    const anzahl = strophen || 1, ev = [];
    const dazu = function (s, art, l, nr, d, zier) { ev.push({ s: s, art: art, l: l, nr: nr, d: d, zier: zier }); };
    const akkordBei = function (s) {
      let a = akkorde[0];
      akkorde.forEach(function (x) { if (x.schlag <= s + 1e-6) a = x; });
      return a;
    };

    for (let k = -einzaehlen; k < 0; k++) {
      dazu(k, 'bd-1', 0.7);
      dazu(k, 'sn-1', k % 2 ? 0.55 : 0.35);
      if (k > -3) dazu(k + SWING, 'sn-3', 0.45);
    }
    if (einzaehlen) dazu(-1 + SWING, 'sn-2', 0.6);

    for (let n = 0; n < anzahl; n++) {
      const ab = n * laenge, schluss = n === anzahl - 1;
      const halb = Math.floor((laenge / 2 + auftakt) / takt) * takt + auftakt;
      for (let s = 0; s < laenge; s++) {
        const a = akkordBei(s), p = (s - auftakt + takt * 4) % takt;
        const voll = n > 0 || anzahl === 1 && s >= halb;
        const ausruf = schluss && s === laenge - 1;       // letzter Schlag: alle zusammen
        if (ausruf) {
          a.intervalle.forEach(function (i, x) { dazu(ab + s, 'ba', 0.5, inLage(a.wurzel + i, 55), 2); if (x < 3) dazu(ab + s, 'po', 0.42, inLage(a.wurzel + i, 48), 2); });
          dazu(ab + s, 'tu', 1, inLage(a.wurzel, 34), 2);
          dazu(ab + s, 'kl', 0.6, inLage(a.wurzel, 78), 2);
          dazu(ab + s, 'cr-1', 0.75); dazu(ab + s, 'bd-1', 1); dazu(ab + s, 'sn-2', 0.8);
          continue;
        }
        // Tuba: Grundton und Quinte, zum Akkordwechsel ein Schritt hinauf oder hinunter
        const grund = inLage(a.wurzel, 34), quinte = inLage(a.wurzel + 7, 31);
        if (p === 0 || a.schlag === s) dazu(ab + s, 'tu', 1, grund, 0.85);
        else if (p === 2) dazu(ab + s, 'tu', 0.85, quinte, 0.85);
        else if (voll && p === 3) {
          const z = akkordBei(s + 1), ziel = inLage(z.wurzel, 34);
          if (z !== a && s + 1 < laenge) dazu(ab + s, 'tu', 0.8, ziel > quinte ? ziel - 2 : ziel + 2, 0.8);
        }
        // Banjo: jeder Schlag, 2 und 4 betont
        const zwei = p % 2 === 1;
        a.intervalle.forEach(function (i, x) {
          dazu(ab + s + x * 0.018, 'ba', zwei ? 0.42 : 0.26, inLage(a.wurzel + i, 57), zwei ? 0.5 : 0.7);
          if (voll && zwei) dazu(ab + s + SWING + (3 - x) * 0.014, 'ba', 0.2, inLage(a.wurzel + i, 57), 0.3);
        });
        // Schlagzeug: Marsch mit Swing
        if (!zwei) dazu(ab + s, 'bd-1', p === 0 ? 0.8 : 0.65);
        if (zwei) dazu(ab + s, 'sn-1', voll ? 0.62 : 0.36);
        dazu(ab + s, 'be-1', (voll ? 0.34 : 0.2) * (zwei ? 1.15 : 0.9));
        if (zwei) dazu(ab + s + SWING, 'be-1', voll ? 0.26 : 0.14);
        if (voll && zwei) dazu(ab + s + SWING, 'sn-3', 0.3);
        if (voll && p === 0 && (s === auftakt || s === halb)) dazu(ab + s, 'cr-1', 0.6);
        // Wirbel in die zweite Hälfte, in die nächste Strophe und in den Schluss
        if (s === halb - 1 || s === laenge - 2 || s === laenge - 3) [0, 1 / 3, 2 / 3].forEach(function (x) { dazu(ab + s + x, 'sn-3', 0.45 + x * 0.35); });
      }
      // Ausgeschriebene Stimmen (Posaune antwortet, Klarinette umspielt). Eine Liste enthält
      // je Strophe eine eigene Stimme; ein einzelner Text gilt für alle Strophen.
      [['posaune', 'po'], ['klarinette', 'kl']].forEach(function (st) {
        const feld = lied.band[st[0]], jeStrophe = Array.isArray(feld);
        if (!feld) return;
        stimme(jeStrophe ? feld[n % feld.length] : feld).forEach(function (x) {
          const voll = n > 0 || anzahl === 1 && x.s >= halb;
          if (schluss && x.s >= laenge - 1 || !(voll || jeStrophe || st[1] === 'po')) return;
          const laut = st[1] === 'po' ? (voll ? 0.8 : 0.5) : 0.5;
          const zier = x.zier || (st[1] === 'po' && x.d >= 2 && voll ? 'g' : '');
          dazu(ab + swing(x.s), st[1], laut, halbtonNr(x.ton) + (st[1] === 'kl' ? 12 : 0), (swing(x.s + x.d) - swing(x.s)) * 0.94, zier);
        });
      });
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    return ev;
  }

  function liedNoten(lied, halbtonNr) {
    let s = 0;
    return lied.melodie.trim().split(/\s+/).map(function (x) {
      const p = x.split(':'), d = parseFloat(p[1]), n = { s: s, d: d, nr: halbtonNr(p[0]) };
      s += d;
      return n;
    });
  }

  // Wer spielt in dieser Strophe die Melodie? { art, plus: Halbtöne höher, l: Lautstärke }
  // Die letzte Strophe gehört dem kräftigsten Instrument, davor wechseln sie sich ab.
  const FUEHRUNG = {
    jazz:  [['tr', 69, 2.2]],
    blas:  [['tr', 69, 2.2], ['kl', 69, 2.3]],
    geige: [['vi', 72, 2.1], ['fl', 76, 2.3]],
    sanft: [['vi', 64, 1.9], ['fl', 76, 1.75]],
    pub:   [['vi', 69, 2.1], ['fl', 76, 2.1], ['vi', 69, 2.1]],
    see:   [['ak', 69, 2.1], ['vi', 69, 2.1], ['ak', 69, 2.1]],
    bunt:  [['kl', 69, 2.3]],
    fein:  [['vi', 69, 1.8], ['fl', 76, 1.8]]
  };
  function fuehrung(lied, strophe, anzahl, halbtonNr) {
    const l = FUEHRUNG[stilVon(lied)], f = l[(anzahl - 1 - strophe) % l.length];
    const hoch = Math.max.apply(null, liedNoten(lied, halbtonNr).map(function (n) { return n.nr; }));
    const plus = hoch <= f[1] ? 12 : 0;
    // Die Geige klingt eine Oktave höher dünner, darum etwas kräftiger
    return { art: f[0], plus: plus, l: f[2] * (plus && f[0] === 'vi' && f[1] === 69 ? 1.2 : 1) };
  }

  // Gegenstimme in tiefer Lage, wenn im Lied keine ausgeschrieben ist (band.gegen): Akkordtöne im
  // halben Takt, möglichst kleine Schritte, bevorzugt andere Töne als die Melodie. Hält die Melodie
  // einen langen Ton, läuft die Gegenstimme in ganzen Schlägen weiter.
  function gegenstimme(noten, akkordBei, laenge, zaehl, auftakt, unten, oben) {
    const lauf = [], schritt = zaehl === 4 ? 2 : zaehl;
    const liegt = function (s) { return noten.filter(function (n) { return n.s <= s + 1e-6 && n.s + n.d > s + 1e-6; })[0]; };
    let letzte = (unten + oben) / 2 + 1, richtung = 1;
    for (let s = auftakt; s < laenge - 1e-6;) {
      const m = liegt(s), a = akkordBei(s), p = ((s - auftakt) % schritt + schritt) % schritt;
      let d = m && m.d >= 2 ? 1 : schritt - p;
      for (let k = 1; k < d; k++) if (akkordBei(s + k).schlag > s + 1e-6) { d = k; break; }
      d = Math.min(d, laenge - s);
      let wahl = null, best = 99;
      a.intervalle.forEach(function (i) {
        for (let nr = inLage(a.wurzel + i, unten); nr <= oben; nr += 12) {
          const weg = nr - letzte;
          const w = Math.abs(weg) + (weg === 0 ? 3.5 : 0) + (weg * richtung < 0 ? 1 : 0) + (m && (m.nr - nr) % 12 === 0 ? 2.5 : 0);
          if (w < best) { best = w; wahl = nr; }
        }
      });
      if (wahl === null) wahl = inLage(a.wurzel, unten);
      if (wahl >= oben - 2) richtung = -1; else if (wahl <= unten + 2) richtung = 1;
      const vor = lauf[lauf.length - 1];
      if (vor && vor.nr === wahl && vor.s + vor.d === s && vor.d < schritt) vor.d += d;
      else lauf.push({ s: s, d: d, nr: wahl });
      letzte = wahl; s += d;
    }
    return lauf;
  }

  // Blaskapelle, Geige mit Banjo und die sanfte Besetzung: alles entsteht aus Akkorden und
  // Melodie. Kleine Besetzung am Anfang, in der letzten Strophe (oder zweiten Hälfte) alle.
  function planVolk(lied, strophen, halbtonNr, einzaehlen) {
    const stil = stilVon(lied), sanft = stil === 'sanft', blas = stil === 'blas';
    const b = lied.begleitung, takt = b.takt || 4, auftakt = b.auftakt || 0, anzahl = strophen || 1;
    const akkorde = Begleitung.akkordeLesen(b.akkorde), noten = liedNoten(lied, halbtonNr);
    const letzter = akkorde[akkorde.length - 1], laenge = letzter.schlag + letzter.dauer;
    const drei = takt % 3 === 0, zaehl = drei ? 3 : takt;
    const halbe = !drei && lied.tempo <= 112;          // langsame Lieder: Nachschlag auf der halben Zählzeit
    const ev = [];
    // Kleine und volle Besetzung sind gemessen so eingestellt, dass die Melodie klar vorn bleibt.
    const KRAFT = { blas: [1.8, 1.05], geige: [1.5, 1.1], sanft: [0.78, 0.74] }[stil];
    let staerke = KRAFT[0];
    const dazu = function (s, art, l, nr, d, zier) {
      if (art === 'fl' && nr < 60) nr += 12;             // tiefer kann keine Flöte
      ev.push({ s: s, art: art, l: l * staerke, nr: nr, d: d, zier: zier });
    };
    const akkordBei = function (s) {
      let a = akkorde[0];
      akkorde.forEach(function (x) { if (x.schlag <= s + 1e-6) a = x; });
      return a;
    };
    // Tonleiter des Lieds: alle Töne, die in Melodie und Akkorden vorkommen
    const leiter = {};
    noten.forEach(function (n) { leiter[n.nr % 12] = true; });
    akkorde.forEach(function (a) { a.intervalle.forEach(function (i) { leiter[(a.wurzel + i) % 12] = true; }); });
    // Zweite Stimme: Akkordton unter der Melodie, sonst eine Terz tiefer
    const zweite = function (n) {
      const a = akkordBei(n.s), im = a.intervalle.map(function (i) { return (a.wurzel + i) % 12; });
      const drin = im.indexOf(n.nr % 12) >= 0;
      for (let k = 3; k < 10; k++) {
        const pc = (n.nr - k + 120) % 12;
        if (drin ? im.indexOf(pc) >= 0 : leiter[pc]) return n.nr - k;
      }
      return n.nr - 12;
    };
    const erster = akkorde[0], gegen = blas ? gegenstimme(noten, akkordBei, laenge, zaehl, auftakt, 48, 62) : null;

    for (let k = -einzaehlen; k < 0; k++) {   // vorzählen
      const eins = ((k - auftakt) % zaehl + zaehl) % zaehl === 0;
      if (sanft) {
        dazu(k, 'ha', eins ? 0.75 : 0.5, inLage(erster.wurzel + (eins ? 0 : 7), 55), 0.9);
        if (eins) dazu(k, 'ha', 0.6, inLage(erster.wurzel, 43), 1.5);
      } else { dazu(k, 'bd-1', eins ? 0.75 : 0.45); dazu(k, 'sn-1', eins ? 0.5 : 0.35); }
    }

    for (let n = 0; n < anzahl; n++) {
      const ab = n * laenge, schluss = n === anzahl - 1;
      const halb = Math.floor((laenge / 2 + auftakt) / zaehl) * zaehl + auftakt;
      const fuehrt = fuehrung(lied, n, anzahl, halbtonNr);
      const istVoll = function (s) { return anzahl === 1 ? s >= halb : schluss; };
      const mehr = n > 0;                                // ab Strophe 2 kommt etwas dazu
      const schlussAb = schluss ? laenge - Math.min(letzter.dauer, 1) : laenge;
      for (let s = 0; s < schlussAb; s++) {
        const a = akkordBei(s), p = ((s - auftakt) % zaehl + zaehl) % zaehl, voll = istVoll(s);
        staerke = KRAFT[voll ? 1 : 0];
        const takte = Math.floor((s - auftakt + zaehl * 8) / zaehl);
        const neu = a.schlag === s;
        if (sanft) {
          // Harfe: gebrochene Akkorde, bei schnellen Zählzeiten nur ein Ton je Schlag
          const t = [0, 1, 2].map(function (i) { return a.intervalle[i]; });
          const unten = inLage(a.wurzel, 43), reihe = drei
            ? [0, t[2], 12, 12 + t[1], 12, t[2]] : [0, t[2], 12, 12 + t[1], 12 + t[2], 12 + t[1], 12, t[2]];
          if (lied.tempo > 110) dazu(ab + s, 'ha', p === 0 ? 0.75 : 0.5, unten + reihe[neu && p ? 0 : (p * 2) % reihe.length], 1.6);
          else [0, 1].forEach(function (h) {
            const i = neu && p && !h ? 0 : (p * 2 + h) % reihe.length;
            dazu(ab + s + h / 2, 'ha', i === 0 ? 0.75 : 0.45, unten + reihe[i], 1.4);
          });
          if (p === 0 && voll) dazu(ab + s, 'ha', 0.55, inLage(a.wurzel, 36), 2);
          // Klarinette hält leise einen Ton des Akkords
          if ((neu || p === 0) && (mehr || voll)) {
            const lang = Math.min(zaehl - p, a.schlag + a.dauer - s);
            dazu(ab + s, 'kl', 0.3, inLage(a.wurzel + a.intervalle[1], 57), lang * 0.97);
            if (voll) dazu(ab + s, 'kl', 0.22, inLage(a.wurzel + a.intervalle[2], 60), lang * 0.97);
          }
          continue;
        }
        const grund = inLage(a.wurzel, 34), quinte = inLage(a.wurzel + 7, 31), kraft = voll ? 1 : 0.8;
        // Tuba und große Trommel auf den schweren Zeiten
        const schwer = drei ? p === 0 : halbe || p % 2 === 0;
        if (schwer || neu) {
          const wechsel = !neu && (drei ? takte % 2 === 1 : (halbe ? p % 2 === 1 : p === 2));
          dazu(ab + s, 'tu', (blas ? 1 : 0.8) * kraft, wechsel ? quinte : grund, halbe ? 0.55 : 0.85);
        }
        if (schwer) dazu(ab + s, 'bd-1', (p === 0 ? 0.6 : 0.42) * kraft);
        // Nachschlag: Posaunen oder Banjo
        const nach = halbe ? [s + 0.5] : schwer ? [] : [s];
        nach.forEach(function (z) {
          if (blas) [1, 2].forEach(function (i) { dazu(ab + z, 'po', voll ? 0.42 : 0.3, inLage(a.wurzel + a.intervalle[i], 52), halbe ? 0.3 : 0.45); });
          else a.intervalle.forEach(function (i, x) { dazu(ab + z + x * 0.014, 'ba', voll ? 0.46 : 0.36, inLage(a.wurzel + i, 57), 0.4); });
          dazu(ab + z, voll ? 'sn-1' : 'sn-3', voll ? 0.34 : 0.22);
        });
        if (!blas) {   // Banjo zupft auch die schweren Zeiten, voll besetzt auch dazwischen
          if (schwer) dazu(ab + s, 'ba', 0.42, inLage(a.wurzel, 50), 0.6);
          if (voll && !halbe) dazu(ab + s + 0.5, 'ba', 0.28, inLage(a.wurzel + a.intervalle[(s + 1) % 3], 62), 0.4);
        }
        if (voll && (s === auftakt || s === halb && anzahl === 1)) dazu(ab + s, 'cr-1', 0.4);
        // Kleiner Wirbel in die volle Besetzung und in den Schluss
        if (anzahl === 1 && s === halb - 1 || s === laenge - 1 && n === anzahl - 2 || schluss && s === laenge - letzter.dauer - 1) {
          [0, 0.25, 0.5, 0.75].forEach(function (x) { dazu(ab + s + x, 'sn-3', 0.3 + x * 0.3); });
        }
      }
      // Volle Blaskapelle: Hörner halten den Akkord, eine Posaune spielt die Gegenstimme
      if (blas) {
        akkorde.forEach(function (a) {
          for (let s = a.schlag; s < Math.min(a.schlag + a.dauer, schlussAb);) {
            const p = ((s - auftakt) % zaehl + zaehl) % zaehl, d = Math.min(zaehl - p, a.schlag + a.dauer - s), voll = istVoll(s);
            staerke = KRAFT[voll ? 1 : 0];
            if (voll || mehr) [0, 1, 2].forEach(function (i) { dazu(ab + s, 'ho', voll ? 0.28 : 0.13, inLage(a.wurzel + a.intervalle[i], 48), d * 0.96); });
            if (voll) dazu(ab + s, 'tu', 0.4, inLage(a.wurzel, 34), d * 0.9);
            s += d;
          }
        });
        gegen.forEach(function (x) {
          const voll = istVoll(x.s);
          staerke = KRAFT[voll ? 1 : 0];
          if (voll && x.s < schlussAb) dazu(ab + x.s, 'po', 0.5, x.nr, x.d * 0.94);
        });
      }
      // Zweite Stimme unter der Melodie, in langen Tönen eine kleine Antwort
      const partner = blas ? 'kl' : fuehrt.art === 'vi' ? 'fl' : 'vi';
      noten.forEach(function (x, i) {
        const voll = istVoll(x.s);
        staerke = KRAFT[voll ? 1 : 0];
        if (x.s >= schlussAb) return;
        if ((voll || mehr && sanft) && partner !== fuehrt.art) dazu(ab + x.s, partner, sanft ? 0.6 : 0.75, zweite(x) + fuehrt.plus, x.d * 0.93);
        if (!sanft && x.d >= 3 && (voll || mehr) && i < noten.length - 1) {
          const a = akkordBei(x.s + x.d - 1), auf = [0, 1, 2, 3].map(function (k) { return inLage(a.wurzel, 72) + (k === 3 ? 12 : a.intervalle[k]); });
          [auf[0], auf[1], auf[2], auf[3]].forEach(function (nr, k) { dazu(ab + x.s + x.d - 2 + k / 2, blas ? 'kl' : 'fl', 0.6, nr > 84 ? nr - 12 : nr, 0.42); });
        }
      });
      staerke = KRAFT[1];
      if (schluss) {   // letzter Akkord, alle zusammen
        const s = ab + schlussAb, a = letzter, d = Math.max(1.6, letzter.dauer);
        if (sanft) {
          [0, a.intervalle[2], 12, 12 + a.intervalle[1], 12 + a.intervalle[2], 24].forEach(function (i, x) { dazu(s + x * 0.12, 'ha', 0.6, inLage(a.wurzel, 43) + i, 3); });
          dazu(s, 'kl', 0.3, inLage(a.wurzel + a.intervalle[1], 57), d);
        } else {
          a.intervalle.slice(0, 3).forEach(function (i) { dazu(s, blas ? 'po' : 'ba', blas ? 0.42 : 0.5, inLage(a.wurzel + i, 52), 1.4); });
          dazu(s, partner, 0.6, inLage(a.wurzel + a.intervalle[1], 69), 1.4);
          dazu(s, 'tu', 1, inLage(a.wurzel, 34), 1.4);
          dazu(s, 'bd-1', 0.8); dazu(s, 'sn-2', 0.4); dazu(s, 'cr-1', 0.45);
        }
      }
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    return ev;
  }

  // Volle Besetzung ("pub": Gitarre, Bass, Banjo, Rahmentrommel, Celli, Geigen;
  // "see": dasselbe mit Akkordeon statt Banjo; "fein": Harfe, Gitarre, Streicher, Horn). Drei Stufen: 0 erste Strophe, 1 weitere Strophen,
  // 2 Refrain (ab Schlag band.refrain, sonst ab der Hälfte). band.gegen ist die ausgeschriebene
  // Gegenstimme der Celli, band.akkorde (falls vorhanden) sind reichere Akkorde für die Band.
  function planReich(lied, strophen, halbtonNr, einzaehlen) {
    const see = stilVon(lied) === 'see', pub = see || stilVon(lied) === 'pub', b = lied.begleitung, band = lied.band;
    const takt = b.takt || 4, auftakt = b.auftakt || 0, anzahl = strophen || 1;
    const akkorde = Begleitung.akkordeLesen(band.akkorde || b.akkorde), noten = liedNoten(lied, halbtonNr);
    const letzter = akkorde[akkorde.length - 1], laenge = letzter.schlag + letzter.dauer;
    const drei = takt % 3 === 0, zaehl = drei ? 3 : takt;
    const refrain = band.refrain || Math.floor((laenge / 2 + auftakt) / zaehl) * zaehl + auftakt;
    const ev = [], KRAFT = pub ? 0.72 : 0.64;
    const dazu = function (s, art, l, nr, d) {
      if (art === 'fl' && nr < 60) nr += 12;
      // Ohne ausgeschriebene Gegenstimme bleibt der Refrain etwas leiser, damit die Melodie vorn ist
      const leiser = !band.gegen && ((s % laenge) + laenge) % laenge >= refrain ? (see ? 0.68 : 0.86) : 1;
      ev.push({ s: s, art: art, l: l * KRAFT * leiser, nr: nr, d: d });
    };
    const akkordBei = function (s) {
      let a = akkorde[0];
      akkorde.forEach(function (x) { if (x.schlag <= s + 1e-6) a = x; });
      return a;
    };
    const platz = function (s) { return ((s - auftakt) % zaehl + zaehl) % zaehl; };
    const zweite = function (n) {   // Akkordton mindestens eine Terz unter der Melodie
      const a = akkordBei(n.s), im = a.intervalle.map(function (i) { return (a.wurzel + i) % 12; });
      for (let k = 3; k < 10; k++) if (im.indexOf((n.nr - k + 120) % 12) >= 0) return n.nr - k;
      return n.nr - 12;
    };
    // Gitarre: Anschlag über mehrere Saiten, abwärts von tief nach hoch
    const anschlag = function (s, a, l, d, hinauf) {
      const t = [0, 1, 2, 3].map(function (i) { return i < 3 ? inLage(a.wurzel + a.intervalle[i], 50) : inLage(a.wurzel, 50) + 12; }).sort(function (x, y) { return x - y; });
      (hinauf ? t.slice(1).reverse() : t).forEach(function (nr, x) { dazu(s + x * 0.025, 'gi', l * (hinauf ? 0.8 : 1), nr, d); });
    };

    const gegen = band.gegen ? stimme(band.gegen).map(function (x) { return { s: x.s, d: x.d, nr: halbtonNr(x.ton) }; })
      : gegenstimme(noten, akkordBei, laenge, zaehl, auftakt, 50, 65);

    for (let k = -einzaehlen; k < 0; k++) {   // vorzählen
      const eins = platz(k) === 0;
      if (pub) {
        dazu(k, eins ? 'bo-2' : 'bo-1', eins ? 0.6 : 0.4);
        if (eins) dazu(k, 'gi', 0.7, inLage(akkorde[0].wurzel, 43), 1); else anschlag(k, akkorde[0], 0.4, 0.8);
      } else {
        dazu(k, 'ha', eins ? 0.75 : 0.5, inLage(akkorde[0].wurzel + (eins ? 0 : 7), 55), 0.9);
        if (eins) dazu(k, 'ha', 0.6, inLage(akkorde[0].wurzel, 43), 1.5);
      }
    }

    for (let n = 0; n < anzahl; n++) {
      const ab = n * laenge, schluss = n === anzahl - 1, ende = schluss ? letzter.schlag : laenge;
      const fuehrt = fuehrung(lied, n, anzahl, halbtonNr);
      const stufe = function (s) { return s >= refrain ? 2 : n > 0 ? 1 : 0; };

      // Liegende Klänge: tiefer Grundton und Akkord, an jedem Taktstrich neu angesetzt
      akkorde.forEach(function (a) {
        for (let s = a.schlag; s < Math.min(a.schlag + a.dauer, ende);) {
          const d = Math.min(zaehl - platz(s), a.schlag + a.dauer - s), v = stufe(s);
          const oben = a.intervalle.length > 3 ? [1, 2, 3] : [0, 1, 2];
          dazu(ab + s, 'vc', pub ? [0.36, 0.46, 0.64][v] : [0.6, 0.68, 0.8][v], inLage(a.wurzel, 38), d);
          oben.forEach(function (i, x) {
            if (v === 0 && x === 0) return;
            dazu(ab + s, 'st', pub ? [0.16, 0.22, 0.3][v] : [0.28, 0.31, 0.34][v], inLage(a.wurzel + a.intervalle[i], 55), d);
          });
          if (!pub && v === 2) dazu(ab + s, 'ho', 0.42, inLage(a.wurzel + a.intervalle[2], 48), d);
          s += d;
        }
      });

      for (let s = 0; s < ende; s++) {
        const a = akkordBei(s), p = platz(s), v = stufe(s), neu = a.schlag === s;
        const takte = Math.floor((s - auftakt + zaehl * 8) / zaehl);
        const grund = inLage(a.wurzel, 31), quinte = inLage(a.wurzel + 7, 31);
        const schwer = p === 0 || !drei && zaehl === 4 && p === 2;
        if (schwer || neu) {
          const wechsel = !neu && (drei ? takte % 2 === 1 : p === 2);
          dazu(ab + s, 'kb', [0.75, 0.85, 1.05][v], wechsel ? quinte : grund, drei ? 1.6 : 1.4);
        }
        if (pub) {
          if (schwer || neu) dazu(ab + s, 'gi', 0.7, inLage(a.wurzel, 43), 1.4);
          else anschlag(ab + s, a, [0.36, 0.42, 0.52][v], 0.9);
          if (v > 0 && !schwer) anschlag(ab + s + 0.5, a, 0.24 + v * 0.05, 0.4, true);
          if (schwer) dazu(ab + s, 'bo-2', [0.4, 0.55, 0.85][v]);
          else dazu(ab + s, 'bo-1', [0.18, 0.3, 0.45][v]);
          if (v === 2 && !schwer) dazu(ab + s + 0.5, 'bo-1', 0.28);
          if (see) {   // Akkordeon: auf die leichten Zeiten den Akkord
            if (!schwer) [0, 1, 2].forEach(function (i) { dazu(ab + s, 'ak', [0.36, 0.4, 0.44][v], inLage(a.wurzel + a.intervalle[i], 55), 0.5); });
          } else if (v === 2) [0, 0.5].forEach(function (h) {   // Banjo zupft durchgehend
            dazu(ab + s + h, 'ba', 0.3, inLage(a.wurzel + a.intervalle[(p * 2 + h * 2) % 3], 62), 0.4);
          });
        } else {
          const t = a.intervalle, reihe = drei ? [0, t[2], 12, 12 + t[1], 12, t[2]] : [0, t[2], 12, 12 + t[1], 12 + t[2], 12 + t[1], 12, t[2]];
          const unten = inLage(a.wurzel, 43), schnell = lied.tempo > 110;
          (schnell && v < 2 ? [0] : [0, 1]).forEach(function (h) {
            const i = neu && p && !h ? 0 : (schnell && zaehl === 4 ? p * 2 + h : p * 2 + h) % reihe.length;
            dazu(ab + s + h / 2, 'ha', (i === 0 ? 0.7 : 0.45) * (h && schnell ? 0.8 : 1), unten + reihe[i], 1.6);
          });
          if (v > 0 && p === 0) anschlag(ab + s, a, 0.3 + v * 0.05, 2.4);
        }
      }

      // Gegenstimme der Celli, ausgeschrieben oder aus den Akkorden
      gegen.forEach(function (x) {
        if (x.s < ende) dazu(ab + x.s, 'vc', (pub ? [0.62, 0.8, 0.95] : [0.8, 0.88, 0.95])[stufe(x.s)], x.nr, x.d * 0.98);
      });
      // Melodie: im Refrain spielt die Geigengruppe mit, dazu eine zweite Stimme und eine Oktave darüber
      const partner = fuehrt.art === 'vi' ? 'fl' : 'vi';
      noten.forEach(function (x) {
        if (x.s >= ende) return;
        const v = stufe(x.s);
        if (see) {
          if (v === 2) dazu(ab + x.s, 'ak', 0.6, zweite(x) + fuehrt.plus, x.d * 0.93);
          if (x.d >= 4 && x.s + x.d < ende) {   // Geige antwortet in den langen Tönen
            const a = akkordBei(x.s + x.d - 1), auf = inLage(a.wurzel, 67);
            [a.intervalle[1], a.intervalle[2], 12, a.intervalle[2]].forEach(function (i, k) { dazu(ab + x.s + x.d - 2 + k / 2, 'vi', 0.75, auf + i, 0.45); });
          }
        }
        if (v === 2) {
          dazu(ab + x.s, 'st', 0.85, x.nr, x.d * 0.96);
          dazu(ab + x.s, 'st', 0.5, zweite(x), x.d * 0.96);
          if (x.nr <= 76) dazu(ab + x.s, 'fl', pub ? 0.6 : 0.42, x.nr + 12, x.d * 0.93);
        } else if (v === 1) dazu(ab + x.s, partner, 0.55, zweite(x), x.d * 0.93);
      });

      if (schluss) {   // letzter Akkord, alle zusammen
        const s = ab + ende, a = letzter, d = Math.max(zaehl, letzter.dauer);
        a.intervalle.slice(0, 3).forEach(function (i) { dazu(s, 'st', 0.4, inLage(a.wurzel + i, 57), d); });
        dazu(s, 'vc', 0.9, inLage(a.wurzel, 38), d); dazu(s, 'vc', 0.6, inLage(a.wurzel + 7, 45), d);
        dazu(s, 'kb', 1.05, inLage(a.wurzel, 31), 2);
        anschlag(s, a, 0.55, 3);
        if (see) a.intervalle.slice(0, 3).forEach(function (i) { dazu(s, 'ak', 0.5, inLage(a.wurzel + i, 60), d); });
        if (pub) dazu(s, 'bo-2', 0.9);
        else [0, a.intervalle[2], 12, 12 + a.intervalle[1], 12 + a.intervalle[2], 24].forEach(function (i, x) { dazu(s + x * 0.12, 'ha', 0.6, inLage(a.wurzel, 43) + i, 3); });
      }
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    return ev;
  }

  // Kinderlied ("bunt"): jede Zeile (band.zeilen: Schläge, an denen eine neue beginnt) klingt anders.
  // 0 Klarinette mit Bass und Akkordeon, 1 dazu Glockenspiel, 2 dazu Trompete als zweite Stimme,
  // 3 dazu Piccolo und Hörner, 4 alle zusammen. In langen Tönen antwortet immer jemand anderes.
  function planBunt(lied, strophen, halbtonNr, einzaehlen) {
    const b = lied.begleitung, takt = b.takt || 4, auftakt = b.auftakt || 0, anzahl = strophen || 1;
    const akkorde = Begleitung.akkordeLesen(b.akkorde), noten = liedNoten(lied, halbtonNr);
    const letzter = akkorde[akkorde.length - 1], laenge = letzter.schlag + letzter.dauer, zeilen = lied.band.zeilen;
    const ev = [], KRAFT = 1.25;
    const dazu = function (s, art, l, nr, d, zier) { ev.push({ s: s, art: art, l: l * KRAFT, nr: nr, d: d, zier: zier }); };
    const akkordBei = function (s) {
      let a = akkorde[0];
      akkorde.forEach(function (x) { if (x.schlag <= s + 1e-6) a = x; });
      return a;
    };
    const zeile = function (s) { let z = 0; zeilen.forEach(function (x, i) { if (x <= s + 1e-6) z = i; }); return Math.min(z, 4); };
    const platz = function (s) { return ((s - auftakt) % takt + takt) % takt; };
    const zweite = function (n) {   // Akkordton mindestens eine Terz unter der Melodie
      const a = akkordBei(n.s), im = a.intervalle.map(function (i) { return (a.wurzel + i) % 12; });
      for (let k = 3; k < 10; k++) if (im.indexOf((n.nr - k + 120) % 12) >= 0) return n.nr - k;
      return n.nr - 12;
    };
    for (let k = -einzaehlen; k < 0; k++) {   // vorzählen
      dazu(k, 'bd-1', platz(k) ? 0.4 : 0.65); dazu(k, 'gl', 0.6, inLage(akkorde[0].wurzel + (platz(k) ? 7 : 0), 84), 0.8);
    }
    for (let n = 0; n < anzahl; n++) {
      const ab = n * laenge, schluss = n === anzahl - 1, ende = schluss ? laenge - Math.min(letzter.dauer, takt / 2) : laenge;
      const plus = fuehrung(lied, n, anzahl, halbtonNr).plus;
      for (let s = 0; s < ende; s++) {
        const a = akkordBei(s), p = platz(s), z = zeile(s), schwer = p % 2 === 0, neu = a.schlag === s;
        if (schwer) {   // Kontrabass gezupft, ab der dritten Zeile die Tuba dazu
          const nr = p === 0 || neu ? inLage(a.wurzel, 34) : inLage(a.wurzel + 7, 31);
          dazu(ab + s, 'kb', 1, nr, 0.9);
          if (z >= 2) dazu(ab + s, 'tu', z === 4 ? 0.85 : 0.6, nr, 0.7);
          dazu(ab + s, 'bd-1', p === 0 ? 0.5 : 0.36);
        }
        [0.5].concat(z >= 2 && !schwer ? [0] : []).forEach(function (h) {   // Akkordeon hüpft dazwischen
          a.intervalle.slice(0, 3).forEach(function (i) { dazu(ab + s + h, 'ak', z >= 3 ? 0.4 : 0.34, inLage(a.wurzel + i, 55), 0.28); });
        });
        dazu(ab + s + 0.5, z >= 2 ? 'sn-1' : 'sn-3', z >= 2 ? 0.26 : 0.2);
        if (z >= 1 && !schwer) dazu(ab + s, 'sn-1', 0.24);
        if (z === 4) dazu(ab + s, 'be-1', 0.2);
        if (zeilen.indexOf(s) >= 3) dazu(ab + s, 'cr-1', 0.34);
        if (zeilen.indexOf(s + 1) > 0) [0, 0.25, 0.5, 0.75].forEach(function (x) { dazu(ab + s + x, 'sn-3', 0.25 + x * 0.3); });
      }
      akkorde.forEach(function (a) {   // Hörner halten den Akkord
        if (zeile(a.schlag) < 3 || a.schlag >= ende) return;
        a.intervalle.slice(0, 3).forEach(function (i) { dazu(ab + a.schlag, 'ho', 0.26, inLage(a.wurzel + i, 48), Math.min(a.dauer, ende - a.schlag) * 0.96); });
      });
      noten.forEach(function (x) {
        if (x.s >= ende) return;
        const z = zeile(x.s), a = akkordBei(x.s + x.d - 1), oben = inLage(a.wurzel, 84);
        if (z === 1 || z === 4) dazu(ab + x.s, 'gl', 0.62, x.nr + plus + 12, x.d);
        if (z === 2 || z === 4) dazu(ab + x.s, 'tr', 0.62, zweite(x) + plus, x.d * 0.85);
        if (z >= 3) dazu(ab + x.s, 'pi', 0.5, x.nr + plus + 12, x.d * 0.9);
        if (x.d < 3 || x.s + x.d >= laenge) return;
        const s = ab + x.s + x.d - 3;   // Antwort: die Ente (tiefe Trompete), dann das Glockenspiel
        if (z === 1) [0.5, 1, 2].forEach(function (k) { dazu(s + k + 0.5, 'tr', 0.95, inLage(a.wurzel + 7, 57), 0.3, 's'); });
        else [0, a.intervalle[1], a.intervalle[2], 12].forEach(function (i, k) { dazu(s + 1 + k / 2, 'gl', 0.6, oben + i, 0.8); });
      });
      // In die letzte Zeile rutscht die Posaune hinunter ins Wasser, das Glockenspiel klettert hinauf
      const l = zeilen[4], a = akkordBei(l - 1);
      if (l) {
        dazu(ab + l - 2, 'po', 0.8, inLage(a.wurzel, 52), 1.2, 'f');
        [0, a.intervalle[1], a.intervalle[2], 12].forEach(function (i, k) { dazu(ab + l - 1 + k / 4, 'gl', 0.5, inLage(a.wurzel, 84) + i, 0.6); });
      }
      if (schluss) {   // letzter Akkord: alle zusammen, zuletzt noch ein heller Tupfer
        const s = ab + ende, d = 1.5, c = letzter;
        c.intervalle.slice(0, 3).forEach(function (i) {
          dazu(s, 'ak', 0.45, inLage(c.wurzel + i, 60), d); dazu(s, 'po', 0.35, inLage(c.wurzel + i, 50), d); dazu(s, 'tr', 0.4, inLage(c.wurzel + i, 64), d);
        });
        dazu(s, 'tu', 0.9, inLage(c.wurzel, 34), d); dazu(s, 'bd-1', 0.7); dazu(s, 'cr-1', 0.45);
        dazu(s + 1, 'gl', 0.7, inLage(c.wurzel, 84) + 12, 1);
      }
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    return ev;
  }

  function spiele(ctx, ziel, e, t, sek) {
    if (e.nr === undefined) schlag(ctx, e.art, t, e.l, ziel, e.art === 'be-1' ? 1 + (Math.random() - 0.5) * 0.03 : 1);
    else ton(ctx, e.art, e.nr, t, e.d * sek, e.l, ziel, e.zier);
  }

  return {
    laden: laden, plan: plan, melodie: melodie, fuehrung: fuehrung, spiele: spiele, ton: ton,
    bereit: function (lied) { return anteil(lied) === 1; },
    anteil: anteil
  };
})();
