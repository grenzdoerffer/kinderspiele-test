// Galopprennen aus der Jockeyperspektive: zweite Zeichnung neben renn-bild.js (schräg von oben), gleiche Aufrufe, dieselben Regeln.
// Lädt seine Bilder selbst: Landschaft und Boden des gewählten Orts, die fünf anderen Pferde von hinten, den eigenen Pferdekopf.
// Neuer Ort: Eintrag in ORT und in ORTE (renn-daten.js), Bilder renn-sattel-fern_<ort>, -<boden>1 (nah) und -<boden>4 (fern).
(function (wurzel) {
  'use strict';
  const D = wurzel.RennDaten, R = wurzel.Renn, V = '?v=202701011427';
  const SPRUNGWEITE = 6.6, HOCH = 2.35;                    // Meter je Galoppsprung, Augenhöhe
  const LINKS = 0, RECHTS = R.WERTE.breite;                // Geländer, Meter quer zur Bahn
  const WEISS = ['#fbfcfa', '#b9c2bd', '#e9eeea', '#f4f6f4'];
  // band = gemähte Streifen im Gras (hell, dunkel), spur = Hufspuren und weiche Mulden in Sand und Schnee (Schatten, Licht)
  // cut = Anteil der Landschaft über dem Horizont, boden = Bildname, farbe = Boden in der Ferne, zaun = Holm oben, Unterkante, zweiter Holm, Pfosten
  const ORT = {
    park: { band: ['rgba(205,235,130,0.13)', 'rgba(8,46,8,0.15)'], cut: 655 / 832, boden: 'gras', farbe: '#5a8a3a', baum: ['renn-sattel-baum0', 'renn-sattel-baum1'], hecke: 'renn-sattel-busch', huerde: 'renn-huerde-reisig', zaun: WEISS },
    turnier: { band: ['rgba(205,235,130,0.13)', 'rgba(8,46,8,0.15)'], cut: 1, boden: 'gras', farbe: '#5a8a3a', baum: ['renn-sattel-baum1', 'renn-sattel-baum0'], hecke: 'renn-sattel-busch', huerde: 'renn-huerde-hecke', zaun: WEISS },
    strand: { spur: ['92,58,24', '255,240,205'], cut: 1, boden: 'strand', farbe: '#d9ba8c', baum: ['ritt-gras', 'ritt-gras'], hecke: 'ritt-gras', huerde: 'renn-huerde-reisig', zaun: ['#a97a4e', '#7d5735', '#97693f', '#8d623c'] },
    winter: { spur: ['84,112,168', '255,255,255'], cut: 1, boden: 'winter', farbe: '#e2e9f3', baum: ['ritt-tanne', 'ritt-tanne'], hecke: '', huerde: 'renn-huerde-winter', zaun: ['#8a6040', '#5f402a', '#7a5437', '#6d4a30'] }
  };
  // Eigener Pferdekopf: dunkler und heller Ton des Fells (der Bildbogen zeigt einen Braunen)
  const FELL = {
    dunkelbrauner: [[5, 3, 2], [0.66, 0.42, 0.31]], rappe: [[5, 5, 6], [0.36, 0.36, 0.38]], schimmel: [[105, 105, 106], [1.25, 1.24, 1.21]],
    fuchs: [[12, 4, 2], [2.0, 0.95, 0.45]], palomino: [[40, 26, 12], [2.1, 1.5, 0.8]]
  };
  // Hindernisrennen: Hürde so hoch und so dick (m). ZEIG: Der goldene Streifen liegt so weit hinter dem besten Absprung, dass er
  // genau dann unter dem eigenen Pferd verschwindet, wenn man drücken soll.
  const HUERDE = { hoch: 1.2, tief: 0.6 }, ZEIG = 2.6;
  let nick = 0, nickUhr = 0, stehtSeit = 0;

  // ---------- Bögen ----------
  // Die Regeln rechnen die Bahn gerade. Hier wird sie gebogen: weg enthält alle 2 m, wo das linke Geländer vor der Kamera liegt
  // (x nach rechts, z in die Tiefe) und wohin sie dort zeigt. punkt(quer, s) legt eine Stelle s m vor der Kamera in PX und PZ ab.
  const TEIL = 2, TEILE = 100, weg = { x: [], z: [], a: [] };
  let PX = 0, PZ = 0; const drehungen = {};
  function wegRechnen(st, kam, seite, blick) {
    let a = -blick, x = -seite * Math.cos(a), z = seite * Math.sin(a);
    for (let i = 0; i <= TEILE; i++) {
      weg.x[i] = x; weg.z[i] = z; weg.a[i] = a;
      const k = R.kruemmung(st, kam + (i + 0.5) * TEIL) * TEIL, m = a + k / 2;
      x += Math.sin(m) * TEIL; z += Math.cos(m) * TEIL; a += k;
    }
  }
  function punkt(quer, s) {
    const i = Math.max(0, Math.min(TEILE - 1, Math.floor(s / TEIL))), t = s / TEIL - i, u = Math.max(0, Math.min(1, t));
    const a = weg.a[i] + (weg.a[i + 1] - weg.a[i]) * u;
    PX = weg.x[i] + (weg.x[i + 1] - weg.x[i]) * t + quer * Math.cos(a);
    PZ = weg.z[i] + (weg.z[i + 1] - weg.z[i]) * t - quer * Math.sin(a);
  }
  // Wie weit sich die Bahn bis zur Stelle x gedreht hat, vom Zieleinlauf aus gesehen (für die Landschaft)
  function gedreht(st, x) {
    const B = st.strecke, lang = B.laenge;
    let drehung = drehungen[lang];
    if (!drehung) { drehung = drehungen[lang] = [0]; for (let i = 0; i < lang; i++) drehung.push(drehung[i] + R.kruemmung({ richtung: 1, strecke: B }, i + 0.5)); }
    const q = Math.max(0, Math.min(lang - 0.001, x)), i = Math.floor(q);
    return st.richtung * (drehung[i] + (drehung[i + 1] - drehung[i]) * (q - i) - drehung[lang]);
  }
  let bild = {}, boegen = null, kopf = null, ort = 'park', nummer = 0, geholt = 0, noetig = 1;   // die letzten beiden fürs Ladebild

  const rund = function (a, n) { return ((a % n) + n) % n; };
  const rgb = function (f) { return 'rgb(' + f.join(',') + ')'; };
  function laden(name) {
    return new Promise(function (gut, schlecht) {
      const b = new Image();
      b.onload = function () { gut(b); };
      b.onerror = function () { schlecht(new Error(name)); };
      b.src = 'bilder/' + name + '.webp' + V;
    });
  }
  function flaeche(b, h) { const cv = document.createElement('canvas'); cv.width = b; cv.height = h; return cv; }
  function kopie(b) { const cv = flaeche(b.naturalWidth, b.naturalHeight); cv.getContext('2d').drawImage(b, 0, 0); return cv; }

  // Pferd von hinten, darüber das Trikot (Graustufen mal Farbe)
  function gegner(pferd, trikot, farbe) {
    const cv = kopie(pferd), t = kopie(trikot), g = t.getContext('2d');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = rgb(farbe); g.fillRect(0, 0, t.width, t.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(trikot, 0, 0);
    cv.getContext('2d').drawImage(t, 0, 0); t.width = 0;
    return cv;
  }
  // Fell (Mitte) und Ärmel (außen) des eigenen Bildbogens umfärben, in Streifen, damit wenig Speicher gebraucht wird
  function kopfFaerben(b, pferd, farbe) {
    const cv = kopie(b), c = cv.getContext('2d'), fell = FELL[pferd], zb = cv.width / 3, STREIFEN = 160;
    const stufe = function (a, e, x) { const t = Math.max(0, Math.min(1, (x - a) / (e - a))); return t * t * (3 - 2 * t); };
    for (let y = 0; y < cv.height; y += STREIFEN) {
      const d = c.getImageData(0, y, cv.width, Math.min(STREIFEN, cv.height - y)), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        const r = p[i], g = p[i + 1], bl = p[i + 2], m = Math.max(r, 3), x = Math.abs(((i / 4) % cv.width % zb) / zb - 0.5);
        if (x < 0.21) {
          if (!fell || r <= bl) continue;
          const l = 0.35 * r + 0.45 * g + 0.2 * bl, s = stufe(0.10, 0.38, (r - bl) / m) * stufe(10, 33, l);
          for (let k = 0; k < 3; k++) p[i + k] += (fell[0][k] + fell[1][k] * l - p[i + k]) * s;
        } else {
          const s = stufe(0.3, 0.55, (r - g) / m), h = Math.min(1.25, 0.2 + 1.05 * r / 230);
          if (s) for (let k = 0; k < 3; k++) p[i + k] += (farbe[k] * h - p[i + k]) * s;
        }
      }
      c.putImageData(d, 0, y);
    }
    return cv;
  }

  function freigeben() {
    nummer++;
    if (boegen) boegen.forEach(function (b) { if (b) b.cv.width = 0; });
    Object.keys(bild).forEach(function (n) { bild[n].width = 0; });
    if (kopf) kopf.cv.width = 0;
    boegen = null; kopf = null; bild = {};
  }
  // paare wie in renn-bilder.js, ich = Platz des eigenen Pferds darin
  function bereit(paare, neuerOrt, ich, mitHuerden) {
    const nr = ++nummer, O = ORT[neuerOrt] || ORT.park, F = 'renn-sattel-fern_' + (ORT[neuerOrt] ? neuerOrt : 'park');
    const brauche = [F, 'renn-sattel-' + O.boden + '1', 'renn-sattel-' + O.boden + '4'].concat(O.baum, O.hecke || [], mitHuerden ? O.huerde : []);
    Object.keys(bild).forEach(function (n) { if (brauche.indexOf(n) < 0) { bild[n].width = 0; delete bild[n]; } });
    if (boegen) boegen.forEach(function (b) { if (b) b.cv.width = 0; });
    boegen = null;
    const pruefe = function () { if (nr !== nummer) throw new Error('überholt'); };
    let trikot = null;
    const fehlt = brauche.filter(function (n, i) { return !bild[n] && brauche.indexOf(n) === i; });
    geholt = 0; noetig = fehlt.length + paare.length + 1;
    let kette = Promise.all(fehlt.map(function (n) {
      return laden(n).then(function (b) { if (nr === nummer) { bild[n] = kopie(b); geholt++; } });
    })).then(function () { return laden('renn-hinten-trikot'); }).then(function (b) { pruefe(); trikot = b; geholt++; });
    const neu = [];
    paare.forEach(function (paar, i) {
      kette = kette.then(function () {
        if (i === ich) { neu[i] = null; return; }
        return laden('renn-hinten-' + paar.pferd.id).then(function (b) { pruefe(); neu[i] = { cv: gegner(b, trikot, paar.trikot.farbe), paar: paar }; geholt++; });
      });
    });
    const eigen = paare[ich], marke = eigen.pferd.id + '/' + eigen.trikot.id;
    return kette.then(function () {
      if (kopf && kopf.marke === marke) return;
      return laden('ritt-sicht').then(function (b) { pruefe(); if (kopf) kopf.cv.width = 0; kopf = { cv: kopfFaerben(b, eigen.pferd.id, eigen.trikot.farbe), marke: marke }; });
    }).then(function () { pruefe(); boegen = neu; ort = ORT[neuerOrt] ? neuerOrt : 'park'; }, function (e) {
      neu.forEach(function (b) { if (b) b.cv.width = 0; });
      throw e;
    });
  }

  function masse(W, H) { return { W: W, H: H, s: W / 20 }; }

  let seite = 0;                                             // eigene Stelle quer zur Bahn in m
  // Sand und Schnee: weiche helle und dunkle Mulden, darin Hufspuren. Jede Stelle der Bahn sieht immer gleich aus.
  const streu = function (n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const flecken = {};
  function fleck(farbe) {
    if (flecken[farbe]) return flecken[farbe];
    const cv = flaeche(64, 64), g = cv.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(' + farbe + ',1)'); v.addColorStop(0.45, 'rgba(' + farbe + ',.55)'); v.addColorStop(1, 'rgba(' + farbe + ',0)');
    g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    return flecken[farbe] = cv;
  }
  function spuren(c, farben, kam, sx, sy) {
    const breit = RECHTS - LINKS, W = c.canvas.width;
    const legen = function (cv, quer, s, b, l, stark) {            // b breit, l lang (m), flach auf dem Boden
      punkt(quer, s + l / 2); if (PZ < 0.8) return;
      const oben = sy(0); punkt(quer, s - l / 2); if (PZ < 0.8) return;
      const unten = sy(0); punkt(quer, s);
      const w = b * Math.abs(sy(0) - sy(1)), x = sx();
      if (x + w < 0 || x - w > W) return;
      c.globalAlpha = stark; c.drawImage(cv, x - w / 2, oben, w, Math.max(1, unten - oben));
    };
    const dunkel = fleck(farben[0]), hell = fleck(farben[1]);
    for (let i = Math.floor((kam + 70) / 2.5); i * 2.5 > kam + 2; i--) {      // Mulden
      const s = i * 2.5 - kam;
      legen(i & 1 ? dunkel : hell, LINKS + streu(i) * breit, s, 4 + streu(i + 0.3) * 6, 2 + streu(i + 0.6) * 3, (i & 1 ? 0.2 : 0.42) * Math.min(1, (70 - s) / 25));
    }
    const reihen = Math.max(5, Math.round(breit / 1.5));
    for (let n = 0; n < reihen; n++) {                                        // Hufspuren: je Reihe ein Galoppsprung alle paar Meter
      const bahn = LINKS + (n + 0.5) / reihen * breit, takt = 3.2 + streu(n + 90) * 1.6;
      for (let i = Math.floor((kam + 24) / takt); i * takt > kam; i--) {
        if (streu(i * 7.7 + n) < 0.25) continue;
        for (let k = 0; k < 4; k++) {
          const s = i * takt + k * 0.62 + streu(i + k + n * 3) * 0.2 - kam, q = bahn + (k & 1 ? 0.16 : -0.16) + Math.sin(i * 0.35 + n) * 0.35;
          if (s < 1.6 || s > 24) continue;
          const a = Math.min(1, (24 - s) / 12);
          if (s < 13) legen(hell, q, s + 0.13, 0.34, 0.3, 0.75 * a); legen(dunkel, q, s, 0.27, 0.34, 0.8 * a);
        }
      }
    }
    c.globalAlpha = 1;
  }

  // zuschau: Nummer eines anderen Pferds, dem man von hinten zusieht (ausgeschieden, zu zweit), sonst weglassen
  function zeichnen(c, M, L, st, rest, uhr, versatz, zuschau) {
    const O = ORT[ort], W = M.W, H = M.H, laenge = st.strecke.laenge, fern = zuschau >= 0, me = st.pferde[fern ? zuschau : st.ich];
    if (!boegen || !kopf) return { ich: null };
    const quer = function (p) { return R.lage(p) + (versatz ? versatz[p.nr].l : 0); };
    const vorn = function (p) { return p.x + p.v * (p.zeit === null && !p.raus && !(p.halt > 0) ? R.bogenFaktor(st, p) : 1) * rest + (versatz ? versatz[p.nr].x : 0); };
    seite = quer(me);
    const mx = vorn(me), ph = rund(mx / SPRUNGWEITE, 1), gang = Math.min(1, me.v / 8);
    const zurueck = me.raus && stehtSeit ? 2.2 * Math.min(1, (uhr - stehtSeit) / 0.6) : 0;       // ausgeschieden: einen Schritt zurück vor die Hürde
    const kam = mx - 1.2 - zurueck - (fern ? 6 : 0), F = W * 0.62, flug = fern ? 0 : R.hoehe(st, me, mx), wipp = flug || fern ? 0 : Math.sin(ph * 6.283) * gang;
    // Im Sprung steigt das Auge mit, der Blick geht erst hoch, dann hinunter; ein gestreiftes Hindernis rüttelt.
    const steil = fern ? 0 : R.hoehe(st, me, mx + 0.5) - R.hoehe(st, me, mx - 0.5), dt = Math.max(0, Math.min(0.05, uhr - nickUhr));
    nickUhr = uhr;
    if (fern || (!(me.halt > 0) && !me.raus)) stehtSeit = 0; else if (!stehtSeit) stehtSeit = uhr;
    const scheu = stehtSeit && uhr - stehtSeit < 0.5 ? 0.45 : 0;               // verweigert: Der Kopf geht hoch
    nick += (steil + scheu - nick) * Math.min(1, dt * 11);
    const sp = me.sprung, hinter = sp && sp.drueber && sp.wie === 'gestreift' ? mx - st.huerden[sp.nr] : -1;
    const wack = hinter >= 0 ? Math.sin(hinter * 5) * Math.exp(-hinter / 2.2) : 0;
    const hoch = HOCH + (fern ? 0.8 : 0) + wipp * 0.07 + flug * 0.95, hz = H * 0.36 + wipp * H * 0.008 + nick * H * 0.2 + wack * H * 0.025;
    // Bogen: Der Blick geht etwas nach innen voraus, das Pferd legt sich hinein. Der Horizont bleibt waagerecht: Eine gedrehte
    // Zeichenfläche macht jede Bildzeile viel teurer (ohne Grafikkarte 50 statt 9 ms je Bild) und die Landschaft unruhig.
    const biegung = R.kruemmung(st, mx) * st.strecke.radius;                    // -1 bis 1
    const neig = me.vq / R.WERTE.lenken * 0.028 + biegung * 0.06 * gang;
    const blick = (gedreht(st, mx + 18) - gedreht(st, mx)) * 0.55, drehe = gedreht(st, mx) + blick;
    wegRechnen(st, kam, seite, blick);
    c.imageSmoothingQuality = 'low';
    c.save(); c.translate(W / 2, hz); c.scale(1.05, 1.05); c.translate(-W / 2, -hz);
    // Landschaft: rundherum abwechselnd richtig und gespiegelt, im Zieleinlauf steht das Bild in der Mitte
    // Die Breite hängt nur vom Bildschirm ab, nie vom wippenden Horizont, sonst wandert die Landschaft bei jedem Galoppsprung
    const f = bild['renn-sattel-fern_' + ort], hc = f.height * O.cut, fb = Math.max(W * 1.25, (H * 0.37 + W * 0.06) * f.width / hc);
    const fo = Math.min(hz - fb * hc / f.width, -W * 0.03), fh = (hz - fo) / O.cut;
    const fx = (W - fb) / 2 - (seite - RECHTS / 2) * 4 - drehe * F;
    for (let i = Math.floor((-W * 0.08 - fx) / fb); fx + i * fb < W * 1.08; i++) {
      if (i & 1) { c.save(); c.translate(fx + i * fb + fb, 0); c.scale(-1, 1); c.drawImage(f, -0.5, fo, fb + 1, fh); c.restore(); }
      else c.drawImage(f, fx + i * fb - 0.5, fo, fb + 1, fh);
    }
    // Boden: Zeile für Zeile in die Tiefe, die Zeichnung folgt der Bahn
    c.fillStyle = O.farbe; c.fillRect(-W * 0.1, hz - 1, W * 1.2, H - hz + 90);
    let ti = TEILE; while (ti > 1 && Math.abs(weg.a[ti]) > 0.9) ti--;
    const mitte = function (i) { return weg.x[i] + seite * Math.cos(weg.a[i]); }, tiefe = function (i) { return weg.z[i] - seite * Math.sin(weg.a[i]); };
    for (let y = hz + 2; y < H + 70;) {
      const s = y - hz < 90 ? 1.5 : 3, z = F * hoch / (y - hz), b = W * 1.1 * z / F, nah = b < 23, m = nah ? 24 : 96;
      if (z < 70 && b < m) {
        while (ti > 0 && tiefe(ti) > z) ti--;
        const dz = z - tiefe(ti), aus = mitte(ti) + dz * Math.tan(weg.a[ti]), vor = ti * TEIL + dz / Math.cos(weg.a[ti]);
        const g = bild['renn-sattel-' + O.boden + (nah ? '1' : '4')], px = 1536 / m, v = Math.min(1023, rund(kam + vor, 16) * 64), s0 = rund(seite - aus - b / 2 + 500 * m, m) * px, sb = b * px;
        if (s0 + sb <= 1536) c.drawImage(g, s0, v, sb, 1, -W * 0.05, y, W * 1.1, s + 0.6);
        else {
          const t = (1536 - s0) / sb;
          c.drawImage(g, s0, v, 1536 - s0, 1, -W * 0.05, y, W * 1.1 * t + 1, s + 0.6);
          c.drawImage(g, 0, v, sb * (1 - t), 1, -W * 0.05 + W * 1.1 * t, y, W * 1.1 * (1 - t), s + 0.6);
        }
      }
      y += s;
    }
    const sx = function () { return W / 2 + PX * F / PZ; }, sy = function (h) { return hz + (hoch - h) * F / PZ; };
    // Viereck auf dem Boden: quer von l bis r, längs von a bis b (m vor der Kamera), in den Bögen in Stücken
    const matte = function (l, r, a, b, farbe) {
      const n = Math.max(1, Math.ceil((b - a) / 4)), rand = [];
      for (let i = 0; i <= 2 * n + 1; i++) {
        const links = i <= n;
        punkt(links ? l : r, a + (b - a) * (links ? i : 2 * n + 1 - i) / n);
        if (PZ < 0.7) return;
        rand.push(sx(), sy(0));
      }
      c.fillStyle = farbe; c.beginPath(); c.moveTo(rand[0], rand[1]);
      for (let i = 2; i < rand.length; i += 2) c.lineTo(rand[i], rand[i + 1]);
      c.fill();
    };
    if (O.band) for (let i = Math.floor(kam / 8); i * 8 - kam < 130; i++) {
      const a = i * 8 - kam, b = a + 8, von = Math.max(2, a), farbe = O.band[i & 1];
      if (b <= von) continue;
      // nah am Pferd läuft der Übergang in drei Stufen aus, weiter weg sieht man ihn nicht
      if (a > 45) { matte(LINKS, RECHTS, von, b, farbe); continue; }
      c.globalAlpha = 0.34; for (const e of [0.7, 0.35, 0]) if (b + e - Math.max(2, a - e) > 0) matte(LINKS, RECHTS, Math.max(2, a - e), b + e, farbe); c.globalAlpha = 1;
    } else spuren(c, O.spur, kam, sx, sy);
    const naechste = R.naechste(st, me);
    if (naechste && !fern && !me.sprung && !me.raus && st.stufe !== 'schwer') streifen(matte, naechste.x - R.SPRUNG.VOR + ZEIG - kam, R.HUERDEN[st.stufe], seite, st.stufe === 'leicht');

    // Alles, was steht oder läuft: nach der Tiefe geordnet, von hinten nach vorn
    const dinge = [], neben = [null, null];
    const ding = function (quer, s, mehr, malen) { punkt(quer, s); if (PZ > 0.7 && Math.abs(PX) < PZ * (W / 2 / F * 1.15) + 9) dinge.push([PZ + mehr, malen, quer, s]); };
    for (let i = Math.floor(kam / 22); i < (kam + 170) / 22; i++) {
      const z = i * 22 - kam, q = rund(i * 7, 5);
      if (z > 0) { ding(LINKS - 9 - q * 2.4, z, 0, baum(i & 1, 7.5 + q * 0.6)); ding(RECHTS + 10 + rund(i * 11, 6) * 2, z + 9, 0, baum((i >> 1) & 1, 8 + rund(i, 3))); }
    }
    function baum(art, hoehe) {
      return function (x, z, e) {
        const im = bild[O.baum[art]], q = im.width / im.height, h = hoehe * F / z * (q > 1.5 ? 0.24 : q < 0.8 ? 1.15 : 1);
        c.globalAlpha = Math.max(0, Math.min(1, (175 - e[3]) / 40));
        c.drawImage(im, x - h * q / 2, sy(0) - h * 0.96, h * q, h);
        c.globalAlpha = 1;
      };
    }
    if (O.hecke) {
      const busch = function (x, z) { const b = 4.4 * F / z; c.drawImage(bild[O.hecke], x - b / 2, sy(0) - b * 0.42, b, b * 0.43); };
      for (let i = Math.floor(kam / 9); i < (kam + 95) / 9; i++) { const z = i * 9 - kam; if (z > 0) { ding(LINKS - 3.1, z, 0, busch); ding(RECHTS + 3.1, z, 0, busch); } }
    }
    // Geländer in Stücken von 4 m, jedes mit einem Pfosten
    [LINKS, RECHTS].forEach(function (quer) {
      let anfang = 0.6; while (anfang < 6) { punkt(quer, anfang); if (PZ > 0.95) break; anfang += 0.2; }
      for (let i = Math.floor((kam + anfang) / 4); i * 4 - kam < 168; i++) {
        const a = Math.max(anfang, i * 4 - kam), b = i * 4 + 4 - kam;
        if (b - a > 0.05) ding(quer, (a + b) / 2, 0, function () {
          punkt(quer, a); if (PZ < 0.7) return;
          const x0 = sx(), z0 = PZ, y0 = [1.18, 1.05, 1.0, 0.62, 0.56].map(sy), pf = a === i * 4 - kam && a < 110, y1 = sy(1.1), y2 = sy(0);
          punkt(quer, b); if (PZ < 0.7) return;
          const x1 = sx(), v = [1.18, 1.05, 1.0, 0.62, 0.56].map(sy);
          [[0, 1, 0], [1, 2, 1], [3, 4, 2]].forEach(function (g) {
            c.fillStyle = O.zaun[g[2]]; c.beginPath(); c.moveTo(x0, y0[g[0]]); c.lineTo(x1, v[g[0]]); c.lineTo(x1, v[g[1]]); c.lineTo(x0, y0[g[1]]); c.fill();
          });
          if (pf) { const w = Math.max(0.8, 0.07 * F / z0); c.fillStyle = O.zaun[3]; c.fillRect(x0 - w / 2, y1, w, y2 - y1); }
        });
      }
    });
    st.huerden.forEach(function (h) { const z = h - kam; if (z > 0.55 && z < 150) ding(me.x < h ? seite : (LINKS + RECHTS) / 2, z, 0, function () { huerde(c, bild[O.huerde], z, sx, sy, W); }); });
    const ziel = laenge - kam;
    if (ziel > 0.8 && ziel < 260) ding(seite, ziel, 0, function () {
      punkt(LINKS, ziel); const l = sx(), o = sy(5.2), u = sy(4), b = sy(0), z = PZ; punkt(RECHTS, ziel); const r = sx();
      punkt(seite, Math.max(0.8, ziel - 0.9)); zielbogen(c, l, r, o, u, b, Math.max(2, sy(0) - b), Math.max(2, 0.22 * F / z));
    });
    let vor = 0;
    st.pferde.forEach(function (p) {
      if (p.nr === st.ich || p.raus) return;
      const x = vorn(p), l = quer(p);
      punkt(l, x - 2.3 - kam);
      if (PZ > 0.7) { vor++; ding(l, x - 2.3 - kam, 0, pferd(p, x)); }
      else if (!fern && x > mx - 6 && Math.abs(l - seite) < 4.5) neben[l < seite ? 0 : 1] = p;                      // läuft neben oder knapp hinter mir
    });
    function pferd(p, stelle) {
      return function (x, z) {
        const k = F / z, im = boegen[p.nr].cv, zb = im.width / 6, zh = im.height / 2, sprung = R.hoehe(st, p, stelle), i = sprung ? 2 : p.x <= 0 ? 0 : Math.floor(rund(stelle / SPRUNGWEITE + p.nr * 0.37, 1) * 12);
        const h = 2.62 * k, b = h * zb / zh, unten = sy(0), y = sy(sprung) - (sprung ? 0 : 1) * Math.abs(Math.sin(stelle / SPRUNGWEITE * 6.283 + p.nr)) * 0.05 * k * Math.min(1, p.v / 8);
        c.globalAlpha = Math.min(1, (z - 0.7) / 1.1);
        c.fillStyle = 'rgba(16,36,18,0.38)'; c.beginPath(); c.ellipse(x, unten, 0.62 * k, 0.13 * k, 0, 0, 7); c.fill();
        c.save(); c.translate(x, y); c.rotate(R.kruemmung(st, stelle) * st.strecke.radius * 0.09 + p.vq * 0.03);
        c.drawImage(im, (i % 6) * zb, Math.floor(i / 6) * zh, zb, zh, -b / 2, -h, b, h);
        c.restore();
        if (p.mensch) pfeil(c, x, y - h - 0.1 * k, Math.max(9, 0.2 * k), uhr);
        c.globalAlpha = 1;
      };
    }
    dinge.sort(function (a, b) { return b[0] - a[0]; });
    dinge.forEach(function (e) { punkt(e[2], e[3]); e[1](sx(), PZ, e); });
    if (st.wind && !fern) {                                           // Windschatten: Luftstreifen ziehen vorbei
      c.lineCap = 'round'; c.lineWidth = 2.5;
      for (let i = 0; i < 14; i++) {
        const q = rund(uhr * 1.7 + i * 0.618, 1), a = i * 2.4, r0 = W * (0.1 + 0.45 * q), r1 = r0 + 50 * q + 10;
        c.strokeStyle = 'rgba(255,255,255,' + (q * (1 - q)).toFixed(2) + ')';
        c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, hz + Math.sin(a) * r0 * 0.6); c.lineTo(W / 2 + Math.cos(a) * r1, hz + Math.sin(a) * r1 * 0.6); c.stroke();
      }
      c.lineCap = 'butt';
    }
    c.restore();
    // Eigener Pferdekopf
    const s = kopf.cv, zb = s.width / 3, zh = s.height / 4, i = flug ? (steil > 0.12 ? 1 : steil > -0.12 ? 3 : 2) : me.v > 0.2 ? Math.floor(ph * 12) : 1, sh = Math.min(W * 0.47, H * 0.72) * (1 + nick * 0.22);
    const an = Math.abs(neig);
    c.save(); c.translate(W / 2, H); c.rotate(neig); c.translate(-W / 2, -H + an * W * 0.52);
    if (!fern) c.drawImage(s, (i % 3) * zb, Math.floor(i / 3) * zh + 1, zb, zh - 1, -W * (0.01 + an * 0.2) + neig * W * 0.2, H - sh + 4 + Math.max(0, -nick) * H * 0.1, W * (1.02 + an * 0.4), sh * (1 + an * 0.4));
    c.restore();
    // Wer neben mir läuft, ist nicht zu sehen: Punkt in der Trikotfarbe am Rand
    neben.forEach(function (p, j) {
      if (!p) return;
      const x = j ? W - 34 : 34, y = H * 0.5;
      c.fillStyle = rgb(boegen[p.nr].paar.trikot.farbe); c.strokeStyle = p.mensch ? '#4fb4ff' : '#fff'; c.lineWidth = p.mensch ? 5 : 3;
      c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 2; const r = j ? 1 : -1;
      c.beginPath(); c.moveTo(x + 11 * r, y); c.lineTo(x - 7 * r, y - 10); c.lineTo(x - 7 * r, y + 10); c.closePath(); c.stroke(); c.fill();
    });
    return { kam: kam, ich: { quer: seite }, biegung: biegung, dreht: drehe, vor: vor, neben: neben, flug: flug, zuschau: fern, landschaft: { x: fx, breite: fb } };
  }
  // Hürde quer über die ganze Bahn, das Bild zweimal nebeneinander. Aus dem Bogen sieht man sie schräg, dann wird sie in Streifen gezeichnet.
  function huerde(c, im, z, sx, sy, W) {
    [z + HUERDE.tief, z].forEach(function (q, vorne) {
      punkt(LINKS, q); const z0 = PZ; punkt(RECHTS, q);
      const n = Math.abs(PZ - z0) < 0.05 * Math.min(z0, PZ) ? 2 : 24;
      for (let i = 0; i < n; i++) {
        punkt(LINKS + (RECHTS - LINKS) * i / n, q); if (PZ < 0.5) continue; const l = sx();
        punkt(LINKS + (RECHTS - LINKS) * (i + 1) / n, q); if (PZ < 0.5) continue; const r = sx();
        if (r <= l || r < -W * 0.1 || l > W * 1.1) continue;
        punkt(LINKS + (RECHTS - LINKS) * (i + 0.5) / n, q); const o = sy(HUERDE.hoch), u = sy(0), mehr = 0.6;
        c.drawImage(im, im.width * (i * 2 % n) / n, 0, im.width * 2 / n, im.height, l, o, r - l + mehr, u - o);
        if (!vorne) { c.fillStyle = 'rgba(10,14,8,0.35)'; c.fillRect(l, o + (u - o) * 0.12, r - l, (u - o) * 0.88); }
      }
    });
  }
  // Goldener Streifen auf der eigenen Bahn: hell = perfekt, blass (nur Leicht) = gut
  function streifen(matte, z, S, quer, breit) {
    const feld = function (weit, farbe) { const a = Math.max(1, z - weit), b = z + weit; if (b > 1.2 && a < 90) matte(quer - 1.5, quer + 1.5, a, b, farbe); };
    if (breit) feld(S.gut, 'rgba(255,214,90,0.38)');
    feld(S.perfekt, 'rgba(255,196,20,0.9)');
  }
  function zielbogen(c, l, r, o, u, boden, tief, w) {
    for (let i = 0; i < 20; i++) { c.fillStyle = i & 1 ? '#222' : '#f8f8f2'; c.fillRect(l + (r - l) * i / 20, boden, (r - l) / 20 + 0.5, tief); }
    c.fillStyle = '#f8f8f2'; c.fillRect(l - w, o, w, boden - o); c.fillRect(r, o, w, boden - o);
    c.fillStyle = '#8b1f38'; c.fillRect(l - w, o, r - l + 2 * w, u - o);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.max(4, (u - o) * 0.78) + 'px system-ui, sans-serif';
    c.fillText('ZIEL', (l + r) / 2, (o + u) / 2);
  }
  function pfeil(c, x, y, g, uhr) {                          // blau = das andere Gerät
    y += Math.sin(uhr * 5) * g * 0.2;
    c.beginPath(); c.moveTo(x - g, y - 1.3 * g); c.lineTo(x + g, y - 1.3 * g); c.lineTo(x, y); c.closePath();
    c.fillStyle = '#4fb4ff'; c.fill(); c.strokeStyle = '#123a5c'; c.lineWidth = Math.max(2, g * 0.2); c.stroke();
  }

  wurzel.RennSattel = { masse: masse, landschaft: function () { return null; }, zeichnen: zeichnen, bereit: bereit, anteil: function () { return geholt / noetig; }, freigeben: freigeben, SPRUNGWEITE: SPRUNGWEITE,
    geladen: function () { return Object.keys(bild).concat(kopf ? ['kopf'] : [], boegen ? ['pferde'] : []); } };
})(this);
