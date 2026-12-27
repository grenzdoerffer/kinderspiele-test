// Regeln in festen Rechenschritten (BK.WERTE.schritt), unabhängig von der Zeichnung und der Bildrate.
// spiel.kaempfer[0] ist die Spielerin (steht links), [1] der Gegner. Weil beide nicht durcheinander
// hindurch können, bleibt [0] immer links und beide schauen sich immer an.
// Drei Arten (spiel.modus): 'kampf' (Runden, Gegner aus ki.js), 'uebung' (drei Schritte) und
// 'pruefstand' (ohne Runden, nur für die Prüfprogramme). Alle drei benutzen dieselben Regeln.
// Zu zweit (neuDuell) ist auch [1] ein Mensch: schritt(s, eingabe0, eingabe1), siehe gleichlauf.js.
// eingabe: { links, rechts, hoch, runter } gehalten; { drueck: ['schlag'|'tritt'|'sprung', ...] } neu gedrückt.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const Po = () => BK.Posen;

  function neuerKaempfer(art, x, richtung) {
    const R = BK.ROBOTER[art];
    const f = {
      art: art, x: x, y: 0, vx: 0, vy: 0, richtung: richtung, akku: BK.WERTE.akku,
      anlauf: 0, schwung: false,
      aktion: 'frei', t: 0, tHit: 0, tEnde: 0, getroffen: false, verfehltGemeldet: false,
      duckt: false, decken: false, lauf: 0, phase: 0, uhr: x > 0 ? 1.3 : 0, landT: 0,
      puffer: null, folge: 0, folgeAlter: 99, schutz: 0, schub: 0, nr: 0, benommen: 0, klemme: 0,
      ausSprung: false, tief: false, wehrt: false, antwortBis: -9, angriffZu: -9, letzte: 'schlag',     // Sprungangriff; so lange wehrt die Antwort ab; Ende und Art des letzten Angriffs
      ueber: 0, vonPose: null, pose: null, zustandsName: 'frei', funken: 0, blind: 0, los: false, weit: 0,
      plus: { kraft: 1, tempo: 1, panzer: 1, akku: BK.WERTE.akku }     // Ausbau aus der Werkstatt
    };
    f.pose = Po().grundPose(R, 0);
    return f;
  }

  const andere = art => art === 'bo' ? 'kralle' : 'bo';

  function neu(spielerArt, gegnerArt, saat) {
    const W = BK.WERTE;
    return {
      kaempfer: [neuerKaempfer(spielerArt, -W.startAbstand / 2, 1), neuerKaempfer(andere(spielerArt), W.startAbstand / 2, -1)],
      modus: 'pruefstand', phase: 'kampf', phaseUhr: 0, ki: [null, null], verlauf: [[], []], autoDeckung: false,
      gegner: gegnerArt || 'still', zufall: (saat || 12345) >>> 0, wartet: 2, rest: 0, still: 0,
      zeit: 0, koEr: -1, koUhr: 0, ereignisse: []
    };
  }

  // Ganzer Kampf gegen den selbst spielenden Gegner. "spielerProfil" nur für die Prüfungen: dann spielt
  // auch die linke Seite selbst.
  function neuKampf(spielerArt, stufe, saat, spielerProfil, arena, gegnerArt) {
    const s = neu(spielerArt, 'still', saat), P = BK.STUFEN[stufe] || BK.STUFEN.leicht;
    if (gegnerArt && BK.ROBOTER[gegnerArt]) s.kaempfer[1] = neuerKaempfer(gegnerArt, BK.WERTE.startAbstand / 2, -1);
    s.modus = 'kampf'; s.stufe = BK.STUFEN[stufe] ? stufe : 'leicht';
    s.ki = [spielerProfil ? BK.KI.neu(spielerProfil, s.kaempfer[0].art) : null, BK.KI.neu(P, s.kaempfer[1].art)];
    s.autoDeckung = P.autoDeckung;
    s.spezialPlus = P.spezialPlus || 0;
    s.runde = 1; s.punkte = [0, 0]; s.wdh = 0; s.treffer = [0, 0]; s.zeitRest = BK.WERTE.rundenZeit;
    s.sieger = -1; s.rundenSieger = -1;
    s.gefahr = BK.Gefahr ? BK.Gefahr.neu(arena) : null;       // ohne Arena keine Gefahr
    bereit(s);
    return s;
  }

  // Zwei Menschen: kein selbst spielender Gegner, keine Stufe, keine Hilfe beim Decken, für beide dasselbe
  function neuDuell(links, rechts, saat, arena) {
    const s = neuKampf(links, 'leicht', saat, null, arena, rechts);
    s.duell = true; s.pause = false; s.stufe = null; s.ki = [null, null]; s.autoDeckung = false; s.spezialPlus = 0;
    return s;
  }

  function neuUebung(spielerArt, saat) {
    const s = neu(spielerArt, 'still', saat);
    s.modus = 'uebung';
    s.uebung = { schritt: 0, warte: 0.6, erledigt: -1, fertig: false };
    s.kaempfer[0].x = -100; s.kaempfer[1].x = 100;
    return s;
  }

  // Ausbau aus der Werkstatt für Kämpfer i (siehe meta.js "plus")
  function ausbau(s, i, plus) {
    const f = s.kaempfer[i];
    f.plus = plus; f.akku = plus.akku;
  }

  function bereit(s) {
    s.phase = 'bereit'; s.phaseUhr = 0; s.zahl = 0;
    s.zeitRest = BK.WERTE.rundenZeit; s.treffer = [0, 0];
    s.verlauf = [[], []];
    if (s.gefahr) BK.Gefahr.ruhe(s.gefahr);
  }

  function zufall(s) {
    s.zufall = (Math.imul(s.zufall, 1664525) + 1013904223) >>> 0;
    return s.zufall / 4294967296;
  }

  const rob = f => BK.ROBOTER[f.art];
  const frei = f => f.aktion === 'frei';
  const angriff = f => f.aktion === 'schlag' || f.aktion === 'tritt';
  const melde = (s, typ, wer, extra) => s.ereignisse.push(Object.assign({ typ: typ, wer: wer, art: s.kaempfer[wer].art }, extra || {}));

  // Wie lange dauert es noch, bis f wieder handeln kann?
  function restZeit(f) {
    const W = BK.WERTE;
    if (angriff(f)) return f.tEnde - f.t;
    if (f.aktion === 'getroffen') return f.benommen - f.t;
    if (f.aktion === 'deckstarre') return W.deckStarre - f.t;
    if (f.aktion === 'aufstehen') return W.aufstehen - f.t;
    if (f.aktion === 'haengt' || f.aktion === 'umgeworfen') return 9;
    if (f.aktion === 'spezial') return f.tEnde - f.t;
    if (f.y > 0) return (f.vy + Math.sqrt(f.vy * f.vy + 2 * W.schwerkraft * f.y)) / W.schwerkraft;
    return 0;
  }

  function wechsel(f, aktion) {
    f.aktion = aktion; f.t = 0;
  }

  function starteAngriff(s, i, art, ausholen) {
    const f = s.kaempfer[i], d = rob(f)[art];
    wechsel(f, art);
    f.tHit = Math.max(d.tHit, ausholen || 0);
    f.tEnde = d.tEnde + (f.tHit - d.tHit);
    f.schwung = !!(rob(f).anlauf && f.anlauf >= rob(f).anlauf.zeit);
    f.ausSprung = f.y > 0; f.letzte = art; f.tief = false;
    if (s.kaempfer[1 - i].y > 0 && s.zeit - f.angriffZu >= BK.KONTER.ruhe) f.antwortBis = s.zeit + BK.KONTER.fenster[s.duell ? 'duell' : s.stufe || 'leicht'] + d.tHit / 2 + 1e-9;
    f.nr++; f.getroffen = false; f.verfehltGemeldet = false; f.decken = false; f.duckt = false;
    melde(s, art, i);
  }

  function springe(s, i) {
    const f = s.kaempfer[i], R = rob(f);
    f.vy = R.sprung * (1 + (f.plus.tempo - 1) * 0.4); f.y = 0.01; f.duckt = false; f.lauf = 0;
    melde(s, 'sprung', i);
  }

  // Ziel von Faust oder Fuß in lokalen Koordinaten des Angreifers.
  function zielPunkt(f, g, art) {
    const R = rob(f), Q = rob(g), d = R[art], K = Po().klemm;
    const abstand = Math.abs(g.x - f.x);
    // nicht durch den Gegner hindurch: kurz vor seiner Mitte ist Schluss
    const x = K(abstand - Q.breite * 0.55, R.breite + 10, d.reichweite);
    let y;
    if (art === 'schlag') {
      const schulter = R.hueft + R.rumpf;
      y = Math.max(K(Q.brust, schulter - 90, schulter + 42), R.zielMin || 0);
    } else if (f.tief) {
      y = R.fuss * 0.7;                                   // knapp über dem Boden
    } else if (f.y > 0) {
      y = K(Q.brust * 0.8 + g.y - f.y, R.hueft * 0.2, Math.max(d.hoehe, R.hueft));      // Sprungtritt: schräg nach unten auf den Körper
    } else {
      y = d.hoehe;
    }
    return { x: x, y: y };
  }

  // Berührt die Faust oder der Fuß eine Trefferfläche des Gegners? (Weltkoordinaten) Geprüft wird auch der
  // vordere Teil von Unterarm und Unterschenkel, damit aus der Nähe nichts durch dünne Beine hindurchgeht.
  function beruehrt(f, g) {
    const R = rob(f), Q = rob(g), P = Po();
    const sk = P.skelett(R, f.pose), sp = P.schlagPunkt(R, sk, f.aktion);
    const knick = (f.aktion === 'schlag' ? sk.vArm : sk.vBein).knick;
    const flaechen = P.koerper(Q, P.skelett(Q, g.pose));
    for (const teil of [1, 0.75, 0.5]) {
      const px = f.x + (knick.x + (sp.p.x - knick.x) * teil) * f.richtung, py = f.y + knick.y + (sp.p.y - knick.y) * teil;
      for (const c of flaechen) {
        const ax = g.x + c.a.x * g.richtung, ay = g.y + c.a.y, bx = g.x + c.b.x * g.richtung, by = g.y + c.b.y;
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        const k = l2 > 0 ? P.klemm(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
        const ex = px - (ax + dx * k), ey = py - (ay + dy * k);
        const r = sp.r + c.r;
        if (ex * ex + ey * ey <= r * r) {
          const n = P.laenge(ex, ey) || 1;
          return { x: px - ex / n * sp.r * 0.7, y: py - ey / n * sp.r * 0.7 };
        }
      }
    }
    return null;
  }

  // Reicht der Angriff von f bis (fast) an g heran? Dann kann g decken.
  function bedroht(f, g) {
    if (BK.Spezial.laeuft(f)) return Math.abs(g.x - f.x) <= rob(f).spezial.weite + rob(g).breite + BK.WERTE.deckWeite;
    if (!angriff(f) || f.getroffen || f.t > f.tHit + BK.WERTE.aktiv) return false;
    return Math.abs(g.x - f.x) <= rob(f)[f.aktion].reichweite + rob(g).breite + BK.WERTE.deckWeite;
  }

  function treffe(s, i, wo) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], R = rob(f), d = R[f.aktion];
    const weg = g.x >= f.x ? 1 : -1;
    f.getroffen = true;
    const Q = rob(g), an = f.schwung ? R.anlauf : null;
    const schaden = d.schaden * (f.tief && f.aktion === 'tritt' ? BK.TIEF.schaden : 1) * (an ? an.schaden : 1) * (Q.panzer || 1) * f.plus.kraft * g.plus.panzer, stoss = R.rueckstoss * (an ? an.rueckstoss : 1);
    if (BK.Spezial.laeuft(g)) {
      // wer einen Spezialangriff ankündigt, lässt sich nicht unterbrechen
      g.akku = Math.max(0, g.akku - schaden);
      if (s.treffer) s.treffer[i]++;
      BK.Spezial.funke(s, i, melde);
      melde(s, 'treffer', i, { x: wo.x, y: wo.y, stark: false, anlauf: false });
    } else if (g.decken || g.aktion === 'deckstarre') {
      BK.Spezial.funke(s, 1 - i, melde);
      g.akku = Math.max(0, g.akku - schaden * (Q.deck || W.deckAnteil));
      wechsel(g, 'deckstarre');
      g.schub = stoss * W.rueckstossAnteil * weg;
      s.still = R.still * W.stillAnteil;
      melde(s, 'gedeckt', i, { x: wo.x, y: wo.y });
    } else {
      g.akku = Math.max(0, g.akku - schaden);
      g.folge = g.folgeAlter <= R.folgeZeit ? g.folge + 1 : 1;
      g.folgeAlter = 0;
      f.folge = 0; g.blind = 0;
      BK.Spezial.funke(s, i, melde);
      wechsel(g, 'getroffen');
      g.benommen = R.benommen;
      if (s.treffer) s.treffer[i]++;
      g.decken = false; g.duckt = false; g.puffer = null; g.lauf = 0;
      g.schub = stoss * weg;
      if (g.vy > 0) g.vy = 0;
      // Ruck sofort sichtbar, noch bevor alles kurz stillsteht
      g.zustandsName = 'getroffen' + (g.y > 0 ? 'L' : ''); g.vonPose = g.pose = Po().mischPose(g.pose, Po().zielPose(rob(g), g, null), 0.6); g.ueber = 0;
      s.still = R.still;
      melde(s, 'treffer', i, { x: wo.x, y: wo.y, stark: !!R.wucht || !!an || f.aktion === 'tritt', anlauf: !!an });
      if (g.folge >= R.folgeMax) {
        // Nach zu vielen Treffern in Folge: weit wegschieben und kurz unverwundbar.
        g.folge = 0; g.folgeAlter = 99; g.schutz = W.folgeSchutz;
        const ziel = Math.max(rob(f).schlag.reichweite, rob(f).tritt.reichweite) + rob(g).breite + W.folgeAbstand;
        const weit = Math.max(0, ziel - Math.abs(g.x - f.x));
        const rand = W.arenaBreite / 2 - rob(g).breite;
        const platz = Math.max(0, weg > 0 ? rand - g.x : g.x + rand);
        const gWeg = Math.min(weit, platz);
        g.schub = (gWeg * W.reibung + 20) * weg;
        // Steht er an der Wand, weicht der Angreifer zurück.
        if (weit - gWeg > 1) f.schub = -(weit - gWeg) * W.reibung * weg - 20 * weg;
        melde(s, 'weg', i, { x: wo.x, y: wo.y });
      }
    }
    if (s.modus === 'uebung') g.akku = g.plus.akku;     // in der Übung wird kein Akku leer
    if (g.akku <= 0) leer(s, 1 - i);
  }

  // ---- Sprungangriffe abwehren (Werte: BK.KONTER) ----
  const mensch = (s, i) => s.duell || (i === 0 && !s.ki[0]);
  const darfAbwehren = (s, i) => mensch(s, i) || s.kaempfer[i].wehrt;      // wehrt: der Computer hat sich dafür entschieden (ki.js)
  const springtAn = g => angriff(g) && g.ausSprung && !g.getroffen;
  function fliegtAn(s, j) {
    const g = s.kaempfer[j], f = s.kaempfer[1 - j];
    return (springtAn(g) && g.t < g.tHit + BK.WERTE.aktiv) || (frei(g) && g.y > 0 && g.vx * (f.x - g.x) > 0);
  }
  // Der Sprungangriff von 1 - i kommt gerade an: Hat i schnell genug geantwortet?
  function wehrtAb(s, i) {
    const f = s.kaempfer[i];
    return darfAbwehren(s, i) && (angriff(f) || frei(f)) && s.zeit <= f.antwortBis && springtAn(s.kaempfer[1 - i]);
  }
  function fliegZurueck(s, i) {
    const K = BK.KONTER, f = s.kaempfer[i], g = s.kaempfer[1 - i], weg = g.x >= f.x ? 1 : -1;
    if (g.aktion !== 'getroffen') return;                // Akku leer: Er sitzt schon
    g.schub = weg * Math.max(Math.abs(g.schub), K.weg * BK.WERTE.reibung);
    g.y = Math.max(g.y, 0.01); g.vy = K.hoch; g.vx = 0; g.benommen = Math.max(g.benommen, K.benommen);
  }
  function wehreAb(s, i, wo) {
    const f = s.kaempfer[i];
    f.antwortBis = -9;
    if (frei(f)) { wechsel(f, f.letzte); f.decken = f.duckt = false; }     // ein kurzer Schlag war schon vorbei: Er kommt noch einmal
    f.t = Math.max(f.t, f.tHit);                         // der Arm oder das Bein ist im Bild jetzt ausgestreckt
    treffe(s, i, wo); fliegZurueck(s, i);
    melde(s, 'konter', i, { x: wo.x, y: wo.y });
  }
  // Beide wehren im selben Augenblick ab: Beide fliegen zurück, keiner verliert Akku
  function prallen(s, wo) {
    for (const f of s.kaempfer) { wechsel(f, 'getroffen'); f.benommen = 0; f.puffer = null; f.decken = f.duckt = false; f.lauf = 0; f.schub = 0; f.antwortBis = -9; }
    for (const i of [0, 1]) { fliegZurueck(s, i); melde(s, 'konter', i, { x: wo.x, y: wo.y }); }
    s.still = 0.08;
  }

  function leer(s, j) {
    const g = s.kaempfer[j];
    g.akku = 0; setzeHin(g);
    s.koEr = j; s.koUhr = 0;
    melde(s, 'leer', j);
  }
  const HILFE = { melde: melde, leer: leer, funke: (s, i) => BK.Spezial.funke(s, i, melde) };

  function setzeHin(f) {
    wechsel(f, 'sitzen'); f.decken = false; f.duckt = false; f.puffer = null; f.lauf = 0; f.schutz = 0; f.folge = 0; f.vx = 0; f.blind = 0;
  }

  // Prüfstand-Gegner: wartet und schlägt dann (ohne zu laufen).
  function gegnerEingabe(s, dt) {
    const art = BK.GEGNER[s.gegner], f = s.kaempfer[1];
    if (s.modus !== 'pruefstand' || !art.wartet || s.koEr >= 0) return;
    s.wartet -= dt;   // zählt auch während des Angriffs: die Pause ist der Abstand von Angriff zu Angriff
    if (s.wartet > 0 || !frei(f) || f.y > 0) return;
    s.wartet = art.wartet[0] + zufall(s) * (art.wartet[1] - art.wartet[0]);
    starteAngriff(s, 1, zufall(s) < 0.6 ? 'schlag' : 'tritt', art.ausholen);
  }

  // hoch: Ein Mensch hält "hoch". Schlag und Tritt vom Boden aus werden dann zum Sprungangriff.
  // runter: Ein Tritt aus dem Ducken bleibt unten.
  function tue(s, i, k, h) {
    if (h.hoch && s.kaempfer[i].y <= 0 && (k === 'schlag' || k === 'tritt')) springe(s, i);
    if (k === 'sprung') springe(s, i); else if (k === 'spezial') BK.Spezial.starte(s, i, melde); else starteAngriff(s, i, k);
    const f = s.kaempfer[i];
    if (k === 'tritt' && h.runter && f.y <= 0) f.tief = f.duckt = true;
  }

  // Knopf vormerken. Beim Menschen bleibt ein vorgemerkter Spezialangriff stehen, auch wenn er schnell weiter Schlag oder Tritt tippt.
  const wartetSpezial = (s, i) => s.kaempfer[i].puffer === 'spezial' && mensch(s, i) && BK.Spezial.bereit(s.kaempfer[i]);
  function merkeKnopf(s, i, k) { if (!wartetSpezial(s, i)) s.kaempfer[i].puffer = k; }

  function steuere(s, i, ein, dt) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], R = rob(f);
    const h = ein || {};
    let dir = (h.rechts ? 1 : 0) - (h.links ? 1 : 0);
    const zurueck = dir !== 0 && dir === -f.richtung;

    // neu gedrückte Knöpfe
    for (const k of h.drueck || []) {
      if (f.aktion === 'sitzen' || (k === 'spezial' && !BK.Spezial.bereit(f))) continue;
      if (frei(f) && f.y <= 0 && wartetSpezial(s, i)) break;      // der vorgemerkte Spezialangriff ist jetzt dran
      if (frei(f) && (f.y <= 0 || k === 'schlag' || k === 'tritt')) {
        tue(s, i, k, h);
      } else if (k === 'sprung' && h.hoch && angriff(f) && f.y <= 0 && f.t <= W.absprung && f.t < f.tHit) {
        springe(s, i); f.ausSprung = true; f.tief = false;      // Knopf und "hoch" fast gleichzeitig: der eben begonnene Angriff geht mit in die Luft
      } else if (restZeit(f) <= W.puffer + 1e-9 || (k === 'spezial' && (frei(f) || angriff(f)))) {
        merkeKnopf(s, i, k);  // Spezial wird auch während eines Schlags gemerkt, damit der Tipp nicht verloren geht
      }
    }
    // gepufferten Knopf ausführen
    if (f.puffer && frei(f) && (f.y <= 0 || f.puffer === 'schlag' || f.puffer === 'tritt')) {
      const k = f.puffer; f.puffer = null;
      if (k !== 'spezial' || BK.Spezial.bereit(f)) tue(s, i, k, h);
    }
    // Gehalten: springt, sobald es wieder geht. Der Computer-Gegner hält "hoch" nie, für ihn ändert sich nichts.
    if (h.hoch && frei(f) && f.y <= 0) springe(s, i);

    const amBoden = f.y <= 0;
    f.decken = false;
    let gehen = 0;
    f.wehrt = !!h.wehrt;
    if (amBoden) {
      f.duckt = f.tief && f.aktion === 'tritt';
      const darfDecken = (frei(f) || f.aktion === 'deckstarre');
      // Leicht: wer einfach stehen bleibt, deckt sich von selbst
      const vonSelbst = i === 0 && s.autoDeckung && dir === 0 && !h.runter;
      if (darfDecken && (zurueck || vonSelbst) && (bedroht(g, f) || f.aktion === 'deckstarre')) {
        f.decken = true;
        if (h.runter) f.duckt = true;
      } else if (frei(f)) {
        if (h.runter) f.duckt = true; else gehen = dir;
      } else if (f.aktion === 'schlag') {
        gehen = dir * W.schlagGehen;   // Laufen und Schlagen geht gleichzeitig (ein Tritt braucht einen festen Stand)
      }
      f.vx = gehen * R.tempo * f.plus.tempo;
    } else {
      f.duckt = false;
      if (frei(f) || angriff(f)) {
        if (dir !== 0) f.vx = dir * R.tempo * f.plus.tempo * W.luftLenkung;
      }
    }
  }

  function bewege(s, i, dt) {
    const W = BK.WERTE, f = s.kaempfer[i], R = rob(f);
    f.uhr += dt; f.t += dt; f.folgeAlter += dt;
    if (f.schutz > 0) f.schutz = Math.max(0, f.schutz - dt);
    if (f.landT > 0) f.landT = Math.max(0, f.landT - dt);
    f.x += f.vx * dt + f.schub * dt;
    if (f.blind > 0) f.blind = Math.max(0, f.blind - dt);
    f.schub *= Po().hoch(-W.reibung * dt);
    if (Math.abs(f.schub) < 2) f.schub = 0;
    if (f.y > 0 && f.aktion !== 'haengt') {
      f.vy -= W.schwerkraft * dt;
      f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0; f.vy = 0; f.vx = 0; f.landT = 0.14;
        melde(s, 'landung', i);
      }
    }
    if (angriff(f) && f.t >= f.tEnde - 1e-9) { wechsel(f, 'frei'); f.angriffZu = s.zeit; }
    else if (f.aktion === 'getroffen' && f.t >= f.benommen - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'deckstarre' && f.t >= W.deckStarre - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'aufstehen' && f.t >= W.aufstehen - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'spezial' && f.getroffen && f.t >= f.tEnde - 1e-9) wechsel(f, 'frei');
    else if (f.aktion === 'umgeworfen' && f.t >= f.benommen - 1e-9) wechsel(f, 'aufstehen');
  }

  // niemand verlässt die Arena oder läuft durch den anderen
  function abstand(s) {
    const W = BK.WERTE, a = s.kaempfer[0], b = s.kaempfer[1];
    const ra = rob(a).breite, rb = rob(b).breite;
    const la = -W.arenaBreite / 2 + ra, lb = W.arenaBreite / 2 - rb, min = ra + rb;
    a.x = Math.max(a.x, la); b.x = Math.min(b.x, lb);
    let fehlt = min - (b.x - a.x);
    if (fehlt > 0) {
      a.x -= fehlt / 2; b.x += fehlt / 2;
      if (a.x < la) { b.x += la - a.x; a.x = la; }
      if (b.x > lb) { a.x -= b.x - lb; b.x = lb; }
    }
  }

  function laufen(s, i, dx, dt) {
    const f = s.kaempfer[i], R = rob(f);
    // Anlauf: wer eine Weile wirklich vorwärts kommt, hat Schwung (nur Roboter mit "anlauf")
    if (R.anlauf) f.anlauf = f.vx * f.richtung > 0 && dx * f.richtung > R.tempo * dt * 0.4 ? Math.min(0.5, f.anlauf + dt) : Math.max(0, f.anlauf - dt);
    const geht = f.y <= 0 && (frei(f) || f.aktion === 'schlag') && !f.duckt && !f.decken && f.vx !== 0 && Math.abs(dx) > 0.05;
    if (geht) {
      const alt = f.phase;
      f.phase += dx * f.richtung / (2 * R.schrittweite);
      if (f.lauf === 0) { f.phase = 0; f.lauf = 0.01; }
      else if (Math.floor(alt * 2) !== Math.floor(f.phase * 2)) melde(s, 'schritt', i);
      f.lauf = Math.min(1, f.lauf + dt / 0.07);
    } else {
      f.lauf = (frei(f) || f.aktion === 'schlag') && f.y <= 0 && !f.duckt ? Math.max(0, f.lauf - dt / 0.09) : 0;
    }
  }

  // Pose nachführen, mit weichem Übergang beim Wechsel der Bewegung
  function pose(s, i, dt) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], P = Po();
    const name = f.aktion + (f.aktion === 'spezial' && f.los ? 'X' : '') + (f.y > 0 ? 'L' : '') + (f.duckt ? 'D' : '') + (f.decken ? 'K' : '') + (f.aktion === 'frei' && f.lauf > 0 ? 'G' : '');
    if (name !== f.zustandsName) { f.zustandsName = name; f.vonPose = f.pose; f.ueber = 0; }
    const ziel = P.zielPose(rob(f), f, angriff(f) ? zielPunkt(f, g, f.aktion) : null);
    const dauer = f.aktion === 'sitzen' ? 0.45 : f.aktion === 'umgeworfen' ? 0.2 : f.aktion === 'spezial' ? 0.12 : f.aktion === 'jubel' ? 0.3 : f.aktion === 'aufstehen' ? W.aufstehen : W.ueberblenden;
    if (f.vonPose) {
      f.ueber += dt;
      const k = Math.min(1, f.ueber / dauer);
      f.pose = P.mischPose(f.vonPose, ziel, k);
      if (k >= 1) f.vonPose = null;
    } else {
      f.pose = ziel;
    }
  }

  function schritt(s, ein, ein2) {
    const W = BK.WERTE, dt = W.schritt;
    s.zeit += dt;
    if (s.phase !== 'kampf') { ohneKampf(s, dt); return; }
    // Stillstand nach einem Treffer: nichts bewegt sich, gedrückte Knöpfe werden gemerkt
    if (s.still > 0) {
      s.still -= dt;
      [ein, ein2].forEach((e, i) => {
        const f = s.kaempfer[i];
        for (const k of (e && e.drueck) || []) if (f.aktion !== 'sitzen' && (restZeit(f) <= W.puffer + 1e-9 || (frei(f) && k !== 'sprung'))) merkeKnopf(s, i, k);
      });
      return;
    }
    const vorher = [s.kaempfer[0].x, s.kaempfer[1].x];
    // Beide Eingaben stehen fest, bevor sich etwas bewegt: der Gegner sieht nur, was schon zu sehen war
    const e0 = s.ki[0] ? BK.KI.eingabe(s, 0, dt) : ein;
    const e1 = s.ki[1] ? BK.KI.eingabe(s, 1, dt) : s.modus === 'uebung' ? uebungsGegner(s, dt) : ein2 || null;
    steuere(s, 0, e0, dt);
    gegnerEingabe(s, dt);
    steuere(s, 1, e1, dt);
    bewege(s, 0, dt); bewege(s, 1, dt);
    if (s.gefahr) BK.Gefahr.schritt(s, dt, zufall, melde);
    BK.Spezial.schritt(s, dt, HILFE);
    abstand(s);
    for (let i = 0; i < 2; i++) laufen(s, i, s.kaempfer[i].x - vorher[i], dt);
    pose(s, 0, dt); pose(s, 1, dt);

    // Treffer prüfen (beide, damit gleichzeitige Treffer gleich behandelt werden)
    const funde = [];
    for (let i = 0; i < 2; i++) {
      const f = s.kaempfer[i], g = s.kaempfer[1 - i];
      if (!angriff(f) || f.getroffen || f.t < f.tHit - 1e-9) continue;
      if (f.t > f.tHit + W.aktiv) {
        if (!f.verfehltGemeldet) { f.verfehltGemeldet = true; melde(s, 'daneben', i); }
        continue;
      }
      if (BK.Spezial.unberuehrbar(g)) continue;
      const wo = beruehrt(f, g);
      if (wo) funde.push([i, wo, f.aktion]);
    }
    // Sprungangriff rechtzeitig beantwortet? Dann zählt nur die Antwort.
    const ab = [0, 1].map(i => funde.some(d => d[0] === 1 - i) && wehrtAb(s, i));
    // auch ein eigener Treffer in den Sprungangriff oder den Anflug hinein wirft zurück
    const hinein = [0, 1].map(i => darfAbwehren(s, i) && funde.length === 1 && funde[0][0] === i && fliegtAn(s, 1 - i));
    if (funde.length && wehrtAb(s, 0) && wehrtAb(s, 1)) { prallen(s, funde[0][1]); funde.length = 0; }
    else for (const i of [0, 1]) if (ab[i] || hinein[i]) { wehreAb(s, i, funde.find(d => ab[i] ? d[0] === 1 - i : d[0] === i)[1]); funde.length = 0; break; }
    for (const [i, wo, art] of funde) {
      // wer im selben Schritt selbst getroffen wurde, trifft trotzdem noch (beide)
      const f = s.kaempfer[i], alt = f.aktion, tAlt = f.t;
      if (alt !== art) { f.aktion = art; treffe(s, i, wo); f.aktion = alt; f.t = tAlt; }
      else treffe(s, i, wo);
    }

    if (s.modus === 'kampf') {
      merke(s);
      s.zeitRest = Math.max(0, s.zeitRest - dt);
      if (s.kaempfer[0].akku <= 0 || s.kaempfer[1].akku <= 0 || s.zeitRest <= 1e-9) rundeEnde(s);
      return;
    }
    if (s.modus === 'uebung') { uebungAblauf(s, dt); return; }

    // Akku leer: Pause, dann geht es mit vollen Akkus weiter
    if (s.koEr >= 0) {
      s.koUhr += dt;
      if (s.koUhr >= W.sitzPause) {
        for (const f of s.kaempfer) {
          f.akku = f.plus.akku; f.folge = 0; f.schutz = 0; f.puffer = null;
          if (f.aktion === 'sitzen') { wechsel(f, 'aufstehen'); }
        }
        s.koEr = -1; s.koUhr = 0; s.wartet = 2;
        melde(s, 'weiter', 0);
      }
    }
  }

  // Was man von den Kämpfern sehen kann, Schritt für Schritt aufgeschrieben. Nur daraus liest ki.js.
  function merke(s) {
    if (!s.ki[0] && !s.ki[1]) return;
    for (let i = 0; i < 2; i++) {
      const f = s.kaempfer[i], v = s.verlauf[i];
      v.push({ x: f.x, y: f.y, aktion: f.aktion, t: f.t, tHit: f.tHit, getroffen: f.getroffen, nr: f.nr, schutz: f.schutz > 0 || f.aktion === 'haengt' || f.aktion === 'umgeworfen' });
      if (v.length > 130) v.shift();
    }
  }

  // Runde ist aus (Akku leer oder Zeit um): wer hat gewonnen?
  function rundeEnde(s) {
    const a = s.kaempfer[0], b = s.kaempfer[1];
    const va = a.akku / a.plus.akku, vb = b.akku / b.plus.akku;      // wie die Leisten es zeigen
    let w = va > vb + 1e-9 ? 0 : vb > va + 1e-9 ? 1 : -1;
    s.zeitAbgelaufen = a.akku > 0 && b.akku > 0;
    if (w < 0) {
      if (s.wdh === 0) s.wdh = 1;                                   // einmal wird wiederholt
      else if (!s.duell || s.treffer[0] !== s.treffer[1]) w = s.treffer[1] > s.treffer[0] ? 1 : 0;   // dann Treffer, sonst die Spielerin (zu zweit: nochmal)
    }
    if (w >= 0) { s.punkte[w]++; s.wdh = 0; }
    s.rundenSieger = w; s.phase = 'rundenende'; s.phaseUhr = 0; s.still = 0;
    for (const f of s.kaempfer) {
      f.puffer = null; f.decken = false; f.duckt = false; f.vx = 0; f.schutz = 0; f.blind = 0;
      if (f.aktion === 'spezial') { BK.Spezial.unterbrochen(f); wechsel(f, 'frei'); }
    }
    if (s.gefahr) BK.Gefahr.ende(s);
    melde(s, 'rundenende', w < 0 ? 0 : w, { sieger: w });
  }

  // Zählen vor der Runde, Jubeln und Sitzen danach: keine Eingaben, nur Bewegungen zu Ende führen
  function ohneKampf(s, dt) {
    const W = BK.WERTE, vorher = [s.kaempfer[0].x, s.kaempfer[1].x];
    s.phaseUhr += dt;
    for (let i = 0; i < 2; i++) {
      const f = s.kaempfer[i];
      if (s.phase !== 'bereit' && s.rundenSieger >= 0 && f.y <= 0 && f.aktion === 'frei') {
        if (i === s.rundenSieger) wechsel(f, 'jubel'); else setzeHin(f);
        f.lauf = 0;
        melde(s, i === s.rundenSieger ? 'jubel' : 'hinsetzen', i);
      }
      bewege(s, i, dt);
    }
    abstand(s);
    for (let i = 0; i < 2; i++) laufen(s, i, s.kaempfer[i].x - vorher[i], dt);
    pose(s, 0, dt); pose(s, 1, dt);

    if (s.phase === 'bereit') {
      const zahl = 3 - Math.floor(s.phaseUhr / (W.zaehlen / 3) + 1e-9);
      if (zahl > 0 && zahl !== s.zahl) { s.zahl = zahl; melde(s, 'zaehl', 0, { zahl: zahl }); }
      if (s.phaseUhr >= W.zaehlen - 1e-9) { s.phase = 'kampf'; s.phaseUhr = 0; s.zahl = 0; melde(s, 'los', 0); }
    } else if (s.phase === 'rundenende' && s.phaseUhr >= W.rundenPause) {
      const w = s.rundenSieger;
      if (w >= 0 && s.punkte[w] >= W.siegRunden) {
        s.phase = 'fertig'; s.sieger = w;
        melde(s, 'ende', w);
      } else {
        if (w >= 0) s.runde++;
        for (let i = 0; i < 2; i++) {
          const funken = s.kaempfer[i].funken, plus = s.kaempfer[i].plus;      // Funkenleiste und Ausbau bleiben
          s.kaempfer[i] = neuerKaempfer(s.kaempfer[i].art, (i ? 1 : -1) * W.startAbstand / 2, i ? -1 : 1);
          s.kaempfer[i].funken = funken;
          ausbau(s, i, plus);
        }
        for (const k of s.ki) if (k) BK.KI.zurueck(k);
        s.rundenSieger = -1; s.koEr = -1;
        bereit(s);
        melde(s, 'runde', 0);
      }
    }
  }

  // ---- Übung: schlagen, treten, decken, Spezial ----
  function uebungsGegner(s, dt) {
    const u = s.uebung, f = s.kaempfer[1], g = s.kaempfer[0], R = rob(f);
    if (u.fertig || u.schritt !== 2 || u.erledigt >= 0 || !frei(f) || f.y > 0) return null;
    const weit = Math.abs(g.x - f.x);
    if (weit > R.schlag.reichweite) return { links: true };
    if (u.warte <= 0 && (frei(g) || g.aktion === 'deckstarre') && g.y <= 0) {
      u.warte = 1.2;
      starteAngriff(s, 1, 'schlag', BK.WERTE.uebungAusholen);
    }
    return null;
  }

  function uebungAblauf(s, dt) {
    const u = s.uebung, f = s.kaempfer[1];
    if (u.fertig) return;
    if (!angriff(f)) u.warte -= dt;
    if (u.erledigt >= 0) {
      u.erledigt += dt;
      if (u.erledigt >= 1.3) {
        u.erledigt = -1; u.warte = 1.0;
        if (u.schritt >= 3) { u.fertig = true; melde(s, 'uebungFertig', 0); } else { u.schritt++; melde(s, 'uebungSchritt', 0); }
        if (u.schritt === 3) s.kaempfer[0].funken = BK.WERTE.funkenVoll;
      }
      return;
    }
    for (const e of s.ereignisse) {
      if (e.neu === false) continue;
      e.neu = false;
      const richtig = u.schritt === 0 ? e.typ === 'treffer' && e.wer === 0 && s.kaempfer[0].aktion === 'schlag'
        : u.schritt === 1 ? e.typ === 'treffer' && e.wer === 0 && s.kaempfer[0].aktion === 'tritt'
        : u.schritt === 2 ? e.typ === 'gedeckt' && e.wer === 1
        : e.typ === 'spezialTreffer' && e.wer === 0;
      if (richtig) { u.erledigt = 0; melde(s, 'richtig', 0); break; }
      if (u.schritt === 2 && e.wer === 1 && (e.typ === 'treffer' || e.typ === 'daneben')) melde(s, 'nochmal', 0);
      // daneben gegangen: die Leiste ist gleich wieder voll
      if (u.schritt === 3 && e.wer === 0 && e.typ === 'spezialDaneben') s.kaempfer[0].funken = BK.WERTE.funkenVoll;
    }
  }

  // Rechnet so viele feste Schritte, wie in "sekunden" passen. Neu gedrückte Knöpfe gehen an den ersten Schritt.
  function takt(s, sekunden, ein) {
    const dt = BK.WERTE.schritt;
    s.rest += Math.min(sekunden, 0.1);
    let n = 0;
    while (s.rest >= dt - 1e-9) {
      s.rest -= dt;
      schritt(s, ein);
      if (ein && ein.drueck) ein.drueck.length = 0;
      n++;
    }
    return n;
  }

  BK.Logik = { ausbau: ausbau, neu: neu, neuKampf: neuKampf, neuDuell: neuDuell, neuUebung: neuUebung, rundeEnde: rundeEnde, schritt: schritt, takt: takt, zielPunkt: zielPunkt, beruehrt: beruehrt, bedroht: bedroht, restZeit: restZeit, starteAngriff: starteAngriff };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
