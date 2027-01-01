// Regeln für das Galopprennen, ohne Zeichnung und ohne Oberfläche. Gerechnet wird in festen kleinen
// Zeitschritten, deshalb ist das Ergebnis bei 30, 60 oder 120 Bildern pro Sekunde gleich.
// Längen in Metern, Zeiten in Sekunden. x = Stelle der Nase, q = Abstand der Pferdemitte vom linken Rand des Geläufs.
// Es gibt keine Spuren: Jedes Pferd läuft frei über die Breite, es braucht nur Platz (WERTE.mindest lang, WERTE.platz breit).
// Hindernisrennen: dieselben Regeln, dazu Hürden (st.huerden, Stufen in HUERDEN) mit Absprungpunkt; ohne Hürden ändert sich nichts.
// Bögen: Die Bahn ist gerade gerechnet (x), kruemmung() sagt, wo sie sich biegt; dort kommt man innen etwas schneller voran als außen.
// Die Zeichnung liest nur den Zustand.
(function (wurzel) {
  'use strict';
  const BAHNEN = typeof module !== 'undefined' && module.exports ? require('./renn-bahnen.js') : wurzel.RennBahnen || {};

  // ---------- Alle Stellschrauben an einer Stelle ----------
  const WERTE = {
    breite: 20, rand: 0.9,            // Geläuf, so nah kommt eine Pferdemitte an den Rand
    ruhig: 14.0, schnell: 16.4, spurt: 17.6, leer: 12.6, auslauf: 11.0,
    anziehen: 5, bremsen: 3,          // m/s je Sekunde
    verbrauchSpurt: 1.25,             // im Endspurt so viel mal mehr
    windVerbrauch: 0.55, windErholung: 2,
    windWeit: 9, windBreit: 1.0,      // Windschatten: höchstens so weit hinter und neben einem anderen Pferd
    mindest: 3.2, platz: 1.15,        // so viel Platz braucht ein Pferd: nach vorn und zur Seite
    lenken: 2.3, lenkZug: 7,          // eigenes Pferd: höchstens so schnell zur Seite (m/s), so rasch baut sich das auf
    lenkenGegner: 1.7, zugGegner: 3,
    wachAb: 0.25,                     // müde, bis wieder so viel Kraft da ist
    schritt: 1 / 60,
    foto: 0.10                        // Fotofinish: so knapp (Sekunden)
  };

  // Strecken. stellen: Anfang und Ende der Bögen (m), weich: Übergang, radius: Halbmesser. Beide Bögen gehen in dieselbe Richtung
  // (st.richtung: -1 links, 1 rechts, je Rennen ausgelost). vorteil: Anteil des wirklichen Wegunterschieds, der zählt.
  // verbrauch und erholung: Kraft je Sekunde, passend zur Länge.
  const FLACH = { laenge: 1200, spurtAb: 300, verbrauch: 1 / 29, erholung: 1 / 49, stellen: [[240, 430], [590, 770]], weich: 40, radius: 90, vorteil: 0.6 };
  const HINDERNIS = { laenge: 800, spurtAb: 200, verbrauch: 1 / 20, erholung: 1 / 34, stellen: [[160, 265], [385, 490]], weich: 20, radius: 50, vorteil: 0.3 };

  // Echte Rennbahnen (renn-bahnen.js): alles wie FLACH, nur der Verlauf kommt aus einer Tabelle und die Richtung steht fest.
  Object.keys(BAHNEN).forEach(function (id) { BAHNEN[id] = Object.assign({}, FLACH, BAHNEN[id]); });

  // Zielzeiten der fünf Gegner je Stufe (Sekunden, ohne Behinderung). Mit dem Prüfprogramm abgestimmt.
  const STUFEN = {
    leicht: { name: 'Leicht', zeiten: [81.25, 82.2, 83.2, 84.3, 85.7] },
    mittel: { name: 'Mittel', zeiten: [78.15, 79.0, 80.0, 81.0, 82.3] },
    schwer: { name: 'Schwer', zeiten: [78.0, 78.6, 79.2, 80.0, 81.1] },
    meister: { name: 'Meister', zeiten: [77.65, 78.25, 78.85, 79.5, 80.6] }
  };
  // Hindernisrennen. VOR: bester Absprung so weit vor der Hürde (Nase), LANG: ganzer Sprung, HOCH: Scheitel, FINGER: Ausgleich für
  // die Verzögerung beim Tippen (Sekunden). Neben dem besten Punkt: bis "perfekt" bzw. "gut" Meter, bis WEIT gestreift, sonst kein Sprung.
  const SPRUNG = { VOR: 6.3, LANG: 14, HOCH: 1.25, WEIT: 6.4, FINGER: 0.04, ZITTER: 3, KRAFT: 0.05,
    gestreift: { v: 12, kraft: 0.05 },
    // Nicht gesprungen: Das Pferd bleibt stehen. Auf "Leicht" darf man je Rennen so oft neu anlaufen (stehen, dann zurück), sonst scheidet man aus.
    NEU: { leicht: 1 }, STOPP: 1.2, STEHEN: 0.6, ZURUECK: 1.6, METER: 14 };
  const HUERDEN = {
    leicht: { name: 'Leicht', stellen: [115, 290, 362, 525, 620, 720], perfekt: 1.6, gut: 3.6, zeiten: [52.7, 53.5, 54.5, 55.4, 56.4] },
    mittel: { name: 'Mittel', stellen: [90, 137, 295, 358, 515, 580, 645, 718], perfekt: 1.3, gut: 2.8, zeiten: [52.3, 52.8, 53.4, 54.2, 55.2] },
    schwer: { name: 'Schwer', stellen: [75, 130, 283, 326, 369, 510, 560, 612, 665, 718], perfekt: 1.0, gut: 2.2, zeiten: [51.7, 52.1, 52.7, 53.4, 54.4] }
  };
  // Angezeigte Stufen: allein ohne die leichteste, dafür mit "meister" als Schwer; zu zweit mit den alten Namen.
  // An den Kennungen hängen die Rekorde, nie ändern.
  const ALLEIN = [['mittel', 'Leicht'], ['schwer', 'Mittel'], ['meister', 'Schwer']];
  const ZU_ZWEIT = [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['schwer', 'Schwer']];
  // Einteilung der Gegner: positiv = vorn schneller, negativ = hinten schneller
  const EINTEILUNG = [-0.035, -0.02, 0, 0.02, 0.035];

  function zufall(saat) {             // kleiner Zufallsgenerator (mulberry32), damit Prüfläufe wiederholbar sind
    let a = saat >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mischen(liste, r) {
    for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = liste[i]; liste[i] = liste[j]; liste[j] = t; }
    return liste;
  }

  // Zustand eines Rennens. Kraft, Müdigkeit, Windschatten und Endspurt gehören zum Pferd; st.kraft usw. sind die Werte
  // des eigenen Pferds (st.ich).
  function Zustand() {}
  ['kraft', 'leer', 'gas', 'wind', 'spurt'].forEach(function (name) {
    Object.defineProperty(Zustand.prototype, name, {
      get: function () { return this.pferde[this.ich][name]; },
      set: function (w) { this.pferde[this.ich][name] = w; }
    });
  });
  function kopie(st) {
    const k = Object.assign(new Zustand(), st);
    k.pferde = st.pferde.map(function (p) {
      const q = Object.assign({}, p);
      if (p.sprung) q.sprung = Object.assign({}, p.sprung);
      if (p.zahl) q.zahl = Object.assign({}, p.zahl);
      return q;
    });
    k.ereignisse = [];
    return k;
  }

  // pferde[0] reitet ein Mensch, bei menschen = 2 auch pferde[1] (es ersetzt einen Computergegner). ich: das eigene Pferd.
  // Gleiche Stufe, Saat und Eingaben ergeben auf jedem Gerät genau dasselbe Rennen: hier nur + - * / und Vergleiche
  // benutzen, nie Math.sin, Math.pow oder Ähnliches (das rechnen Browser verschieden).
  // Aussehen (Pferd, Trikot) vergibt die Oberfläche.
  function neu(stufe, saat, menschen, ich, mitHuerden, bahn) {
    const L = mitHuerden ? HUERDEN : STUFEN, S = L[stufe] || L.leicht, r = zufall(saat === undefined ? 1 : saat);
    const zeiten = mischen(S.zeiten.map(function (z) { return z + (r() * 0.7 - 0.35); }), r);
    const teil = mischen(EINTEILUNG.slice(), r);
    const mittel = zeiten.reduce(function (n, z) { return n + z; }, 0) / 5;
    const zwei = menschen === 2, B = mitHuerden ? HINDERNIS : BAHNEN[bahn] || FLACH;
    // Startplätze nebeneinander in der Mitte des Geläufs, die Gegner zufällig verteilt
    const plaetze = mischen(zwei ? [0, 1, 4, 5] : [0, 1, 3, 4, 5], r);
    const reiten = function (p) { return Object.assign(p, { mensch: true, kraft: 1, leer: false, gas: false, wind: false, spurt: false, lenk: 0, eng: false }); };
    const pferd = function (nr, platz) { const q = WERTE.breite / 2 + (platz - 2.5) * 1.9; return { nr: nr, q: q, vq: 0, x: 0, v: 0, zeit: null }; };
    // Echte Bahnen drehen immer gleich herum, innen ist kürzer: Zu zweit entscheidet das Los, wer innen startet
    const tausch = zwei && B.drehung && zufall((saat === undefined ? 1 : saat) + 555)() < 0.5 ? 1 : 0;
    const liste = [reiten(pferd(0, 2 + tausch))];
    if (zwei) liste.push(reiten(pferd(1, 3 - tausch)));
    for (let i = liste.length - 1; i < 5; i++) {
      const g = pferd(i + 1, plaetze[zwei ? i - 1 : i]);
      // Das Feld bleibt lange beisammen: Die langsameren gehen verhältnismäßig schnell an, die besten drehen erst spät auf.
      g.a = teil[i] * 0.6 + (zeiten[i] - mittel) / mittel * 0.9; g.ziel = zeiten[i];
      g.zq = g.q; g.denkt = 0.5 + r() * 0.4;
      g.innen = 0.6 + r() * 0.8;                                    // wie sehr es an die Innenseite will
      g.fach = 1.5 + r() * (WERTE.breite - 3);                      // wohin es auf der Zielgeraden auffächert
      g.wiegt = 3 + r() * 3; g.phase = r();                         // läuft nie schnurgerade
      let sum = 0; for (let j = 0; j < 60; j++) sum += 1 / profil(B, g, (j + 0.5) / 60);
      g.vm = B.laenge * sum / 60 / (g.ziel - 1.6);
      liste.push(g);
    }
    const huerden = mitHuerden ? S.stellen.map(function (x) { return x + (r() * 2 - 1) * SPRUNG.ZITTER; }) : [];
    if (mitHuerden) liste.forEach(function (p) { if (p.mensch) p.zahl = { perfekt: 0, gut: 0, gestreift: 0, verpasst: 0 }; });
    return Object.assign(new Zustand(), { stufe: L[stufe] ? stufe : 'leicht', strecke: B, huerden: huerden, richtung: B.drehung || (zufall((saat === undefined ? 1 : saat) + 777)() < 0.5 ? -1 : 1), t: 0, pferde: liste, ich: ich || 0, ende: false, ereignisse: [] });
  }

  // Gemeldet wird nur, was das eigene Pferd betrifft.
  function melden(st, p, art, mehr) { if (p.nr === st.ich) st.ereignisse.push(Object.assign({ art: art }, mehr || {})); }
  // Zählt ein Pferd als Hindernis? Vor einer Hürde stehende Pferde nicht, die anderen reiten vorbei.
  function da(p, o) { return o !== p && !o.raus && !(o.halt > 0); }
  // Ist auf der Stelle q neben, knapp hinter und bis vorn Meter vor p Platz?
  function frei(st, p, q, vorn) {
    if (q < WERTE.rand || q > WERTE.breite - WERTE.rand) return false;
    return !st.pferde.some(function (o) {
      const d = o.x - p.x;
      return da(p, o) && Math.abs(o.q - q) < WERTE.platz && d > -WERTE.mindest && d < (vorn || WERTE.mindest);
    });
  }
  // Lenken, solange der Knopf gehalten wird: -1 nach links (im Bild von oben: nach hinten), 1 nach rechts, 0 geradeaus
  function lenken(st, richtung, nr) { st.pferde[nr === undefined ? st.ich : nr].lenk = richtung < 0 ? -1 : richtung > 0 ? 1 : 0; }
  function gas(st, an, nr) { st.pferde[nr === undefined ? st.ich : nr].gas = !!an; }

  // ---------- Bögen ----------
  // Krümmung an der Stelle x in 1/m: negativ = links, positiv = rechts, 0 = gerade
  function kruemmung(st, x) {
    const B = st.strecke;
    if (B.k) {
      const s = (x - B.von) / B.abstand, i = Math.floor(s);
      return i < 0 || i >= B.k.length - 1 ? 0 : (B.k[i] + (B.k[i + 1] - B.k[i]) * (s - i)) / 100000;
    }
    for (let i = 0; i < B.stellen.length; i++) {
      const a = x - B.stellen[i][0], e = B.stellen[i][1] - x;
      if (a > 0 && e > 0) return st.richtung * Math.min(1, a / B.weich, e / B.weich) / B.radius;
    }
    return 0;
  }
  // Abstand vom Geländer auf der Innenseite der Bögen
  function vonInnen(st, q) { return st.richtung < 0 ? q : WERTE.breite - q; }
  // So viel schneller (innen) oder langsamer (außen) kommt ein Pferd im Bogen voran; gemessen ab 3 m vom inneren Geländer
  function bogenFaktor(st, p) {
    const k = kruemmung(st, p.x) * st.richtung;                      // negativ: ein Gegenbogen, dort ist die andere Seite kürzer
    return k === 0 ? 1 : 1 / (1 + st.strecke.vorteil * k * (vonInnen(st, p.q) - 3));
  }

  // ---------- Hürden ----------
  // Nächste Hürde und wie weit es bis zum besten Absprung ist (negativ: schon vorbei)
  function naechste(st, p) {
    const nr = p.huerde || 0;
    return nr < st.huerden.length ? { nr: nr, x: st.huerden[nr], rest: st.huerden[nr] - SPRUNG.VOR - p.x } : null;
  }
  // Der Knopf "Sprung". Viel zu früh gedrückt springt das Pferd nicht.
  function springen(st, nr) {
    const p = st.pferde[nr === undefined ? st.ich : nr], h = naechste(st, p);
    if (!h || p.sprung || p.raus || p.halt > 0 || p.zeit !== null || st.ende) return false;
    const d = h.rest + p.v * SPRUNG.FINGER, a = Math.abs(d), S = HUERDEN[st.stufe];
    if (d > SPRUNG.WEIT) { if (d < 16) melden(st, p, 'zufrueh'); return false; }
    abheben(st, p, h.nr, a <= S.perfekt ? 'perfekt' : a <= S.gut ? 'gut' : 'gestreift', SPRUNG.LANG, SPRUNG.HOCH, d);
    return true;
  }
  function abheben(st, p, nr, wie, lang, hoch, d) {
    p.sprung = { nr: nr, von: p.x, lang: lang, hoch: hoch, wie: wie, drueber: false };
    p.huerde = nr + 1; p.zahl[wie]++;
    if (wie === 'perfekt') p.kraft = Math.min(1, p.kraft + SPRUNG.KRAFT);
    melden(st, p, 'ab', { wie: wie, d: d });
  }
  function huerdenSchritt(st, p) {
    const s = p.sprung;
    if (s) {
      if (!s.drueber && p.x >= st.huerden[s.nr]) {
        s.drueber = true;
        const f = SPRUNG[s.wie];
        if (f) { p.v = Math.min(p.v, f.v); p.kraft = Math.max(0, p.kraft - f.kraft); }
        melden(st, p, 'drueber', { wie: s.wie });
      }
      if (p.x >= s.von + s.lang) { p.sprung = null; melden(st, p, 'land', { wie: s.wie }); }
      return;
    }
    const h = naechste(st, p);                       // nicht gesprungen: Das Pferd bleibt vor der Hürde stehen
    if (!h || p.x < h.x - SPRUNG.STOPP) return;
    p.x = h.x - SPRUNG.STOPP; p.v = 0; p.zahl.verpasst++;
    if (p.zahl.verpasst <= (SPRUNG.NEU[st.stufe] || 0)) { p.halt = SPRUNG.STEHEN + SPRUNG.ZURUECK; melden(st, p, 'weigert'); }
    else { p.raus = true; melden(st, p, 'raus'); }
  }
  // Höhe über dem Boden an der Stelle x (für das Bild). Gegner springen immer am besten Punkt.
  function hoehe(st, p, x) {
    let von = 0, lang = SPRUNG.LANG, hoch = SPRUNG.HOCH;
    if (p.mensch) { if (!p.sprung) return 0; von = p.sprung.von; lang = p.sprung.lang; hoch = p.sprung.hoch; }
    else {
      const h = st.huerden.filter(function (q) { return x > q - SPRUNG.VOR && x < q - SPRUNG.VOR + SPRUNG.LANG; })[0];
      if (h === undefined) return 0;
      von = h - SPRUNG.VOR;
    }
    const t = ((x - von) / lang - 0.08) / 0.84;
    return t > 0 && t < 1 ? hoch * 4 * t * (1 - t) : 0;
  }

  // Nächstes Pferd vor p, das im Weg ist. breit: so weit darf es daneben liegen
  function vordermann(st, p, breit) {
    let v = null;
    st.pferde.forEach(function (o) {
      if (da(p, o) && o.x > p.x && Math.abs(o.q - p.q) < breit && (!v || o.x < v.x)) v = o;
    });
    return v;
  }

  // Tempo eines Gegners über das Rennen (u = 0 bis 1): erst verhalten, am Ende zieht er an
  function profil(B, p, u) { return 1 + p.a * (1 - 2 * u) + (u > 0.72 ? 0.03 : -0.012); }
  function wunschTempo(st, p, dt) {
    const B = st.strecke;
    if (p.zeit !== null) return WERTE.auslauf;
    if (p.mensch) return p.leer ? WERTE.leer : p.gas ? (B.laenge - p.x <= B.spurtAb ? WERTE.spurt : WERTE.schnell) : WERTE.ruhig;
    // Gegner: festes Tempoprofil, unabhängig davon, was die Spielerin tut
    return p.vm * profil(B, p, p.x / B.laenge) * Math.min(1, (st.t + dt) / 3.2);
  }

  // Wohin will ein Gegner? Er vergleicht einige Stellen neben sich: Platz, freie Fahrt nach vorn, kurzer Weg.
  const STELLEN = [0, -1.3, 1.3, -2.6, 2.6, -4, 4, -6, 6];
  function denken(st, p) {
    const B = st.strecke, wunsch = wunschTempo(st, p, 0), imBogen = B.stellen.some(function (b) { return p.x > b[0] - 170 && p.x < b[1] - 15; });
    const gerade = B.laenge - p.x < B.laenge - B.stellen[B.stellen.length - 1][1] + 10;
    let beste = 1e9, ziel = p.q;
    STELLEN.forEach(function (d) {
      const q = p.q + d;
      if (q < WERTE.rand || q > WERTE.breite - WERTE.rand) return;
      let k = Math.abs(d) * 0.05 + (Math.abs(q - p.zq) > 1 ? 0.2 : 0);
      if (p.x > 45) k += gerade ? Math.abs(q - p.fach) * 0.16 : vonInnen(st, q) * (imBogen ? 0.34 : 0.16) * p.innen;
      else k += Math.abs(d) * 2;
      st.pferde.forEach(function (o) {
        if (!da(p, o)) return;
        const dx = o.x - p.x, dq = Math.abs(o.q - q);
        if (Math.abs(dx) < WERTE.mindest + 0.8) {                   // daneben: nicht hinein und nicht hindurch
          if (dq < 1.5) k += 9 * (1.5 - dq) + 2;
          if (d && (o.q - p.q) * d > 0 && Math.abs(o.q - p.q) < Math.abs(d)) k += 12;
        } else if (dx > 0 && dx < 16 && dq < 1.35) {                // davor: langsamere stören, gleich schnelle kaum
          const langsamer = wunsch - o.v;
          k += langsamer > 0.05 ? (16 - dx) * 0.16 + Math.min(3, langsamer * 2.5) : 0.15;
        } else if (dx < 0 && dx > -6 && dq < 1.2 && d) k += 1.2;    // niemandem vor die Nase laufen
      });
      if (k < beste) { beste = k; ziel = q; }
    });
    p.zq = ziel;
  }

  // Zur Seite: Jedes Pferd nur so weit, wie neben ihm Platz ist
  function seitwaerts(st, p, dt) {
    if (p.raus || p.halt > 0) { p.vq = 0; return; }
    const luft = p.sprung || (!p.mensch && st.huerden.length && hoehe(st, p, p.x) > 0);
    let soll = 0, zug = WERTE.lenkZug;
    if (p.mensch) { if (!luft && p.zeit === null) soll = p.lenk * WERTE.lenken; }
    else {
      zug = WERTE.zugGegner;
      if (!luft) {
        const t = st.t / p.wiegt + p.phase, u = t - Math.floor(t);
        soll = (p.zq + (u < 0.5 ? 4 * u - 1 : 3 - 4 * u) * 0.35 - p.q) * 1.1;
        // Wird es eng, macht es Platz: So kann man sich hineindrängen
        st.pferde.forEach(function (o) {
          const dq = p.q - o.q;
          if (da(p, o) && Math.abs(o.x - p.x) < WERTE.mindest && Math.abs(dq) < 1.4) soll += (dq > 0 ? 1 : -1) * (o.mensch && o.lenk * dq > 0 ? 0.9 : 0.45);
        });
        soll = Math.max(-WERTE.lenkenGegner, Math.min(WERTE.lenkenGegner, soll));
      }
    }
    soll *= Math.min(1, p.v / 12);
    p.vq += Math.max(-zug * dt, Math.min(zug * dt, soll - p.vq));
    let q = p.q + p.vq * dt, eng = false;
    st.pferde.forEach(function (o) {
      if (!da(p, o) || Math.abs(o.x - p.x) >= WERTE.mindest || Math.abs(o.q - p.q) < WERTE.platz - 1e-9) return;
      if (o.q > p.q ? q > o.q - WERTE.platz : q < o.q + WERTE.platz) { q = o.q > p.q ? Math.max(p.q, o.q - WERTE.platz) : Math.min(p.q, o.q + WERTE.platz); eng = true; }
    });
    q = Math.max(WERTE.rand, Math.min(WERTE.breite - WERTE.rand, q));
    if (Math.abs(q - p.q) < Math.abs(p.vq) * dt * 0.5) p.vq = 0;
    p.q = q;
    if (p.mensch) {                                                  // einmal melden, bis der Knopf losgelassen wird
      if (eng && p.lenk && !p.eng) { p.eng = true; melden(st, p, 'eng'); }
      if (!p.lenk) p.eng = false;
    }
  }

  function schritt(st) {
    if (st.ende) return;
    const dt = WERTE.schritt, B = st.strecke, menschen = st.pferde.filter(function (p) { return p.mensch; });
    st.pferde.forEach(function (p) {
      if (!p.mensch) { p.denkt -= dt; if (p.denkt <= 0) { p.denkt = 0.25; if (p.zeit === null) denken(st, p); else p.zq = p.q; } }
      seitwaerts(st, p, dt);
    });

    menschen.forEach(function (p) {
      // Windschatten: dicht hinter einem anderen Pferd
      const v = vordermann(st, p, WERTE.windBreit);
      const wind = !!v && p.zeit === null && !p.raus && v.x - p.x <= WERTE.windWeit;
      if (wind !== p.wind) { p.wind = wind; if (wind) melden(st, p, 'wind'); }

      // Kraft
      if (p.zeit === null && !p.raus) {
        if (p.kraft <= 0 && !p.leer) { p.leer = true; melden(st, p, 'muede'); }
        if (p.leer && p.kraft > WERTE.wachAb) p.leer = false;
        if (p.gas && !p.leer) p.kraft -= B.verbrauch * (B.laenge - p.x <= B.spurtAb ? WERTE.verbrauchSpurt : 1) * (wind ? WERTE.windVerbrauch : 1) * dt;
        else p.kraft += B.erholung * (wind ? WERTE.windErholung : 1) * dt;
        p.kraft = Math.max(0, Math.min(1, p.kraft));
      }
    });

    // Laufen: von vorn nach hinten, damit niemand durch ein anderes Pferd hindurchläuft
    st.pferde.slice().sort(function (a, b) { return b.x - a.x; }).forEach(function (p) {
      if (p.raus) return;
      if (p.halt > 0) {
        p.halt -= dt;
        if (p.halt < SPRUNG.ZURUECK) p.x -= SPRUNG.METER / SPRUNG.ZURUECK * dt;
        return;
      }
      let z = wunschTempo(st, p, dt);
      const vor = vordermann(st, p, WERTE.platz - 1e-9);
      if (vor) z = Math.min(z, Math.max(0, vor.v + (vor.x - p.x - WERTE.mindest - 0.3) * 1.5));
      // Gegner laufen exakt ihr Profil; das eigene Pferd zieht an und wird weich langsamer
      if (p.mensch || p.zeit !== null || z < p.v) p.v += Math.max(-WERTE.bremsen * 3 * dt, Math.min(WERTE.anziehen * dt, z - p.v));
      else p.v = Math.min(z, p.v + WERTE.anziehen * dt);
      let x = p.x + p.v * (p.zeit === null ? bogenFaktor(st, p) : 1) * dt;
      if (vor && x > vor.x - WERTE.mindest) { x = Math.max(p.x, vor.x - WERTE.mindest); p.v = Math.min(p.v, vor.v); }
      if (p.zeit === null && x >= B.laenge) {
        p.zeit = st.t + dt * (B.laenge - p.x) / Math.max(1e-9, x - p.x);
        if (p.nr === st.ich) melden(st, p, 'ziel', { platz: platz(st, p.zeit), foto: knapp(st) });
      }
      p.x = x;
    });
    st.t += dt;

    menschen.forEach(function (p) {
      if (p.zahl && p.zeit === null && !p.raus && !(p.halt > 0)) huerdenSchritt(st, p);
      if (!p.spurt && p.x >= B.laenge - B.spurtAb) { p.spurt = true; melden(st, p, 'spurt'); }
    });
    if (st.pferde.every(function (p) { return p.zeit !== null || p.raus; }) || st.t > 150) st.ende = true;
  }

  function weiter(st, rest, dt) {
    rest += dt;
    while (rest >= WERTE.schritt - 1e-9 && !st.ende) { schritt(st); rest -= WERTE.schritt; }
    return Math.max(0, rest);
  }

  // Stelle quer zur Bahn in Metern, 0 = linker Rand (im Bild von oben hinten)
  function lage(p) { return p.q; }

  // Platz des eigenen Pferds: nach Zielzeit, sonst nach der Stelle auf der Bahn
  function platz(st, meine) {
    const ich = st.pferde[st.ich];
    if (meine === undefined) meine = ich.zeit;
    return 1 + st.pferde.filter(function (p) {
      if (p === ich) return false;
      if (p.zeit !== null) return meine === null || p.zeit < meine;
      return meine === null && p.x > ich.x;
    }).length;
  }
  // Ist der Zieleinlauf um das eigene Pferd sehr knapp? (auch mit Pferden, die gleich danach ankommen)
  function knapp(st) {
    const ich = st.pferde[st.ich];
    return st.pferde.some(function (p) {
      if (p === ich) return false;
      if (p.zeit !== null) return Math.abs(p.zeit - ich.zeit) < WERTE.foto;
      return (st.strecke.laenge - p.x) / Math.max(1, p.v) < WERTE.foto;
    });
  }
  // Alle, in der Reihenfolge des Einlaufs
  function rangliste(st) {
    return st.pferde.slice().sort(function (a, b) {
      return (a.zeit === null ? 1e9 - a.x : a.zeit) - (b.zeit === null ? 1e9 - b.x : b.zeit);
    });
  }
  function sterne(p) { return p <= 3 ? 4 - p : 0; }
  function krone(st) { return st.huerden.length ? st.stufe === 'schwer' && platz(st) === 1 : st.stufe === (st.pferde[1].mensch ? 'schwer' : 'meister') && platz(st) === 1; }
  function besser(neuE, alt) { return !alt || neuE.platz < alt.platz || (neuE.platz === alt.platz && neuE.zeit < alt.zeit); }

  const Renn = { WERTE: WERTE, STUFEN: STUFEN, HUERDEN: HUERDEN, SPRUNG: SPRUNG, FLACH: FLACH, BAHNEN: BAHNEN, HINDERNIS: HINDERNIS, vonInnen: vonInnen, kruemmung: kruemmung, bogenFaktor: bogenFaktor, springen: springen, naechste: naechste, hoehe: hoehe, ALLEIN: ALLEIN, ZU_ZWEIT: ZU_ZWEIT, neu: neu, schritt: schritt, weiter: weiter, gas: gas, lenken: lenken,
    platz: platz, rangliste: rangliste, sterne: sterne, krone: krone, besser: besser, frei: frei, zufall: zufall, kopie: kopie, lage: lage };
  if (typeof module !== 'undefined' && module.exports) module.exports = Renn;
  else wurzel.Renn = Renn;
})(this);
