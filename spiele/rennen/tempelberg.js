// Tempelberg (Versunkene Stadt, Feld "tempelberg"): Vor einer langen Kurve fuehrt die Strasse eine breite Treppe hinauf, oben geht es
// auf einer Marmorterrasse im Bogen um einen Kuppeltempel herum und dahinter wieder hinunter. Reines Aussehen: In dieser Welt haengt das
// Fahren nicht von der Hoehe ab, Streckennummern, Verlauf, Hindernisse und Zeiten bleiben gleich.
// Masse quer und in der Hoehe in halben Strassenbreiten, Laengen in Teilstuecken.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Tempelberg = {
  HOCH: [3.6, 3.2, 2.8, 2.4, 2.0, 1.6, 1.2],   // Hoehe der Terrasse: die groesste, bei der kein Hindernis spaeter zu sehen ist
  TREPPE: 84, OBEN: 25,              // Laenge der Treppe; so viel ebene Terrasse vor und nach der Kurve
  STUFE_TIEF: 6,                     // so viele Teilstuecke tief ist eine Stufe (3 flimmerte bei voller Fahrt; bei 30 Bildern je Sekunde liefen sie scheinbar rueckwaerts)
  STUFEN_BREIT: 3.6,                 // die Treppe reicht so weit nach beiden Seiten
  PLATZ: 9, PLATZ_TIEF: 14, PODEST_BREIT: 14,   // Vorplatz der Terrasse: so breit und so tief; so breit ist die Mauer darunter
  WANGE_HOCH: 0.62, GELAENDER: 0.52,  // Seitenmauer der Treppe und Gelaender
  STADT_NAH: 0.6,                    // so stark rutscht die gemalte Stadt von oben gesehen nach unten
  DREHUNG: 4.65,                     // in der Runde dreht sich die gemalte Stadt so schnell, wie wir wirklich abbiegen (sonst viel zu langsam)
  TEMPEL_AB: 45, TEMPEL_QUER: 6.3,   // so weit hinter dem Anfang der Kurve steht der Tempel, so weit neben der Fahrbahn
  VORPLATZ: 42,                      // am Fuss der Treppe hinunter bleibt so viel Platz frei: man sieht von oben weit in die Stadt
  SAEULE_ALLE: 14, SAEULE_QUER: 2.05, SAEULE_HOCH: 2.5, BALKEN: 0.34,
  AUSSEN_ALLE: 26, AUSSEN_QUER: 2.75, AUSSEN_HOCH: 1.0,

  zurueck: function (strecke) {
    strecke.teile.forEach(function (t) {
      if (t.bergVorher) { t.p1.welt.y = t.bergVorher[0]; t.p2.welt.y = t.bergVorher[1]; }
      t.bergVorher = t.berg = t.bergDinge = t.bergAlle = null; t.bergFrei = false;
    });
    strecke.tempel = null;
  },

  setzen: function (strecke, daten) {
    var M = this, T = Rennen.Technik, I = Rennen.Inhalte, teile = strecke.teile, N = teile.length;
    if (!daten.tempelberg || strecke.steigung) return;
    var rand = M.TREPPE + M.OBEN, best = null, i = 0, j, k, v, summe, ok, y0;
    while (i < N) {                                            // die laengste Kurve in eine Richtung, weit weg von Tunnel, Rampe und Ziel
      v = Math.sign(teile[i].kurve);
      if (!v) { i++; continue; }
      for (j = i, summe = 0; j < N && Math.sign(teile[j].kurve) === v; j++) summe += Math.abs(teile[j].kurve);
      ok = i > rand + 20 && j < N - rand - 20;
      for (k = i - rand - 10; ok && k < j + rand + 10; k++) { var t0 = teile[(k + N) % N]; if (t0.tunnel || t0.grab || t0.ziel) ok = false; }
      (strecke.rampen || []).forEach(function (r) { if (r.seg > i - rand - 130 && r.seg < j + rand + 40) ok = false; });
      if (ok && (!best || summe > best.summe)) best = { von: i, bis: j, seite: v, summe: summe };
      i = j;
    }
    if (!best || best.summe < 200) return;
    var a = best.von - rand, b = best.von - M.OBEN, c = best.bis + M.OBEN, d = best.bis + rand, w = T.strassenBreite;
    for (n = a, y0 = -Infinity; n <= d; n++) y0 = Math.max(y0, teile[n % N].p1.welt.y);
    y0 = Math.min(y0, Math.min(teile[a].p1.welt.y, teile[d].p1.welt.y) + 1.5 * w);
    function sanft(p) { return Math.max(0, Math.min(1, p)); }          // gleich hohe Stufen
    var ya = teile[a].p1.welt.y, yd = teile[d].p1.welt.y, n, f;
    var orte = [], vorher = I.hoehen(strecke);
    for (n = a; n < d + 40; n++) if (teile[n % N].hindernisse.length) orte.push(n % N);
    var alt = orte.map(function (o) { return [25, 35, 45].map(function (q) { return I.sichtbarVon(strecke, o, q, vorher); }); });
    for (n = a; n < d; n++) teile[n].bergVorher = [teile[n].p1.welt.y, teile[n].p2.welt.y];
    for (k = 0; k < M.HOCH.length; k++) {
      f = y0 + M.HOCH[k] * w;
      var hoehe = function (q) { return q < b ? ya + (f - ya) * sanft((q - a) / (b - a)) : q > c ? yd + (f - yd) * sanft((d - q) / (d - c)) : f; };
      for (n = a; n < d; n++) { teile[n].p1.welt.y = hoehe(n); teile[n].p2.welt.y = hoehe(n + 1); }
      var neu = I.hoehen(strecke), schlecht = 0;
      orte.forEach(function (o, m) { [25, 35].forEach(function (q, z) { if (alt[m][z] && !I.sichtbarVon(strecke, o, q, neu)) schlecht++; }); });
      if (!schlecht) break;
    }
    function stufe(j, von, y1, y2) {                           // Hoehe der Trittflaeche: Mitte zwischen Anfang und Ende der Stufe
      var m = M.TREPPE / M.STUFE_TIEF;
      return j < 0 ? y1 : j >= m ? y2 : y1 + (y2 - y1) * (j + 0.5) / m;
    }
    for (n = a; n < d; n++) {
      var auf = n < b, tr = auf || n >= c, z0 = auf ? a : c, sj = Math.floor((n - z0) / M.STUFE_TIEF), g = teile[n].berg = { treppe: tr, auf: auf, nr: n - a };
      if (tr) {
        g.stufe = (n - z0) % M.STUFE_TIEF; g.reihe = sj;
        g.hoehe = stufe(sj, z0, auf ? ya : f, auf ? f : yd); g.davor = stufe(sj - 1, z0, auf ? ya : f, auf ? f : yd);
        g.ende = n === a || n === b - 1 || n === c || n === d - 1;
      } else { g.weit = n < b + M.PLATZ_TIEF || n >= c - M.PLATZ_TIEF; g.podest = n === b; g.davor = f - (f - ya) * M.STUFE_TIEF / 2 / M.TREPPE; g.platzEnde = n === b + M.PLATZ_TIEF; }
    }
    for (n = d; n < d + M.VORPLATZ; n++) teile[n % N].bergFrei = true;
    if (daten.stadtBoden) M.bodenFuellen(teile, daten, a, d);
    strecke.tempel = { ya: ya, yd: yd, a: a, b: b, c: c, d: d, seite: best.seite, y: f, hoch: M.HOCH[Math.min(k, M.HOCH.length - 1)],
      ort: Math.min(best.von + M.TEMPEL_AB, best.bis - 20) - a };
  },

  // Unten rund um den Berg: Ruinen, Saeulen und Korallen in drei Entfernungen von der Strasse. Fest aus der Lage, keine Zufallszahl.
  BODEN_BIS: 170,
  bodenFuellen: function (teile, daten, a, d) {
    var M = this, N = teile.length, E = Rennen.Eistunnel, K = daten.stadtBoden, n, s, t, i, zuletzt = {};
    function lege(n, s, liste, quer, gr) {
      var t = teile[n % N], nr = Math.floor(E.zahl(n, s + 41) * liste.length), name;
      for (i = 0; i < liste.length; i++) {                      // dieselbe Art nicht kurz hintereinander
        name = liste[(nr + i) % liste.length];
        if (zuletzt[name] === undefined || n - zuletzt[name] > 26) break;
      }
      zuletzt[name] = n;
      (t.bergDinge = t.bergDinge || []).push({ name: name, versatz: s * quer, groesse: gr, spiegel: E.zahl(n, s + 47) < 0.5 });
    }
    for (n = a + 3; n < d + M.BODEN_BIS; n++) {
      t = teile[n % N];
      if (t.tunnel || t.grab) break;
      for (s = -1; s <= 1; s += 2) {
        var z = E.zahl(n, s + 60), k = n + (s > 0 ? 3 : 0);
        if (t.bergFrei && k % 7 === 0) lege(n, s, K.nah, 1.55 + 0.7 * z, 0.85 + 0.3 * z);
        if (k % 9 === 4) lege(n, s, K.mitte, (t.berg ? 6 : t.bergFrei ? 3 : 5.2) + 3.4 * z, 0.9 + 0.4 * z);
        if (k % 8 === 2) lege(n, s, K.mitte, 10.5 + 5 * z, 1 + 0.5 * z);
        if (k % 17 === 9) lege(n, s, K.weit, 15 + 9 * z, 1 + 0.3 * z);
      }
    }
  },
  // Dinge am Rand dieses Teilstuecks samt denen rund um den Berg (null: keine)
  dinge: function (t) {
    if (!t.bergDinge || t.berg) return t.berg || t.bergFrei ? [] : t.objekte;
    return t.bergAlle || (t.bergAlle = t.bergFrei ? t.bergDinge : t.bergDinge.concat(t.objekte));
  },

  // Der Tempel steht wie jedes Ding neben der Strasse fest auf der Terrasse: Wir fahren auf ihn zu und an ihm vorbei
  tempel: function (Z, t) {
    var K = Z.daten.tempelberg, bild = Rennen.Bilder.holen(K.tempel), p = t.p1.schirm, k = Z.strecke.tempel.seite, ctx = Z.ctx;
    if (!bild) return;
    var dw = K.breite * p.w, dh = dw * (bild.naturalHeight || bild.height) / (bild.naturalWidth || bild.width), x = p.x + k * this.TEMPEL_QUER * p.w;
    if (x + dw / 2 < 0 || x - dw / 2 > Z.breite) return;
    var clip = Math.max(0, p.y - t.hinten);                     // was hinter der Treppe verschwindet
    if (clip < dh) Z.bildAn(bild, false, 1 - clip / dh, x - dw / 2, p.y - dh, dw, dh - clip);
  },
  // gemalten Boden vor dem Rennen bereitlegen
  vorbereiten: function (Z) {
    var K = Z.daten.tempelberg, a, b;
    for (a = 1; a < 7; a++) for (b = 0; b < 2; b++) { Rennen.Belag.fassung(Z, K.bahn.bild, a, b, K.bahn.ab); Rennen.Belag.fassung(Z, K.platz.bild, a, b, K.platz.ab); }
  },
  // Boden malen: Fahrbahn in der Mitte, links und rechts Felder mit Schachbrett bis zu den Kanten l und r
  boden: function (Z, X, y1, W, X2, y2, W2, index, l, r) {
    var K = Z.daten.tempelberg, P = K.platz, i;
    if (W < Rennen.Belag.AB) return;
    for (i = 0; 1.15 + i * 2.5 < r - 0.5; i++) { P.mitte = 2.4 + i * 2.5; Rennen.Belag.zeichne(Z, X, y1, W, X2, y2, W2, index, 1, P); }
    for (i = 0; 1.15 + i * 2.5 < l - 0.5; i++) { P.mitte = -2.4 - i * 2.5; Rennen.Belag.zeichne(Z, X, y1, W, X2, y2, W2, index, 1, P); }
    Rennen.Belag.zeichne(Z, X, y1, W, X2, y2, W2, index, 1, K.bahn);
  },
  // Wie viele Teilstuecke voraus der Berg beginnt (negativ: wir sind schon darauf), oder null, wenn er nicht zu sehen ist
  voraus: function (S, index) {
    var P = S.tempel, N = S.teile.length, n;
    if (!P) return null;
    if (index >= P.a && index < P.d) return P.a - index;
    n = ((P.a - index) % N + N) % N;
    return n < Rennen.Technik.sichtweite ? n : null;
  },

  // Um so viele Bildpunkte rutscht das gemalte Panorama nach unten, je hoeher wir stehen (die Stadt liegt dann unter uns)
  senkung: function (Z, stelle, autoY, tiefe) {              // stelle: Teilstueck des Fahrzeugs mit Bruchteil, sonst ruckt es
    var P = Z.strecke.tempel;
    if (!P || stelle < P.a || stelle >= P.d) return 0;
    var unten = P.ya + (P.yd - P.ya) * (stelle - P.a) / (P.d - P.a);
    return Math.max(0, (autoY - unten) * tiefe / (Rennen.Technik.sichtweite * Rennen.Technik.segmentLaenge) * Z.hoehe / 2 * this.STADT_NAH);
  },

  mischen: function (a, b, f) {                               // zwei Farben #rrggbb mischen
    var key = a + b + Math.round(f * 20), m = this.farbMerk || (this.farbMerk = {}), i, out = 'rgb(';
    if (m[key]) return m[key];
    f = Math.round(f * 20) / 20;
    for (i = 1; i < 7; i += 2) out += Math.round(parseInt(a.substr(i, 2), 16) * (1 - f) + parseInt(b.substr(i, 2), 16) * f) + (i < 5 ? ',' : ')');
    return (m[key] = out);
  },

  // Berg und alles dahinter von hinten nach vorn: Boden der Stadt, Haeuser unten, Podest, Terrasse mit Gelaender, Stufen mit Wangen.
  // So verdeckt immer das Naehere das Fernere, von unten wie von oben gesehen.
  malen: function (Z, basis, tiefe) {
    var M = this, S = Z.strecke, P = S.tempel, T = Rennen.Technik, teile = S.teile, N = teile.length, n0 = M.voraus(S, basis.index), nd = n0 + P.d - P.a;
    var H = Z.hoehe, B = Z.breite, ctx = Z.ctx, n, t, p, q, g, dunst, yG, g1, g2, f = Z.daten.farben, idx;
    function hoch(pt, y) { return H / 2 - pt.schirm.scale * (y - (pt.welt.y - pt.kamera.y)) * H / 2; }
    M.scharf = 1 - 0.55 * Math.min(1, (Z.belagTempo || 0) / 0.4);        // in voller Fahrt verwischen die Stufen, sonst flimmern sie
    for (n = Math.max(0, n0); n < Math.min(T.sichtweite, nd); n++) {       // ohne Rundung: gerundet zittern Haeuser, Saeulen und Stufen
      t = teile[(basis.index + n) % N]; M.genau(t.p1.schirm, B); M.genau(t.p2.schirm, B);
    }
    for (n = T.sichtweite - 1; n >= Math.max(0, n0); n--) {
      idx = (basis.index + n) % N; t = teile[idx]; p = t.p1; q = t.p2;
      if (p.kamera.z <= tiefe) continue;
      if (n >= nd) {
        if (q.schirm.y < p.schirm.y) Z.teilstueck(p.schirm.x, p.schirm.y, p.schirm.w, q.schirm.x, q.schirm.y, q.schirm.w, t);
        continue;
      }
      g = t.berg; dunst = Math.min(1, t.nebel * 1.6);
      yG = P.ya + (P.yd - P.ya) * g.nr / (P.d - P.a);
      g1 = hoch(p, yG); g2 = hoch(q, yG);
      ctx.globalAlpha = dunst;
      if (g2 < g1) { ctx.fillStyle = t.hell ? f.gras.hell : f.gras.dunkel; ctx.fillRect(0, g2 - 0.5, B, g1 - g2 + 1); }
      M.haus(Z, t, g1, dunst);
      if (t.bergDinge) M.amFuss(Z, t, g1, dunst);
      if (g.treppe) M.stufe(Z, t, hoch); else M.terrasse(Z, t, hoch, yG);
    }
    ctx.globalAlpha = 1;
  },

  genau: function (s, B) { s.x = s.gx; s.y = s.gy; s.w = s.scale * Rennen.Technik.strassenBreite * B / 2; },

  // Kleinere Dinge unten neben Treppe und Terrasse
  amFuss: function (Z, t, unten, dunst) {
    var i, o, typ, dw, dh, x, w = t.p1.schirm.w, k = Z.strecke.tempel.seite, g = t.berg;
    for (i = 0; i < t.bergDinge.length; i++) {
      o = t.bergDinge[i]; typ = Z.objekte[o.name];
      if (!typ || !typ.bild || (!g.treppe && (o.versatz > 0 ? 1 : -1) === k) || (g.weit && Math.abs(o.versatz) < 10)) continue;
      dw = typ.breite * o.groesse * w; dh = dw * typ.verhaeltnis; x = t.p1.schirm.gx + o.versatz * w;
      if (dw < 5 || x + dw / 2 < 0 || x - dw / 2 > Z.breite) continue;
      Z.ctx.globalAlpha = dunst;
      Z.bildAn(typ.bild, o.spiegel, 1, x - dw / 2, unten - dh, dw, dh);
    }
    Z.ctx.globalAlpha = dunst;
  },

  // Haeuser unten in der Stadt, neben Treppe und Terrasse: von oben schaut man auf ihre Daecher
  haus: function (Z, t, unten, dunst) {
    var g = t.berg, K = Z.daten.stadtUnten, k = Z.strecke.tempel.seite, r = Math.floor(g.nr / 13), s, z, name, o, w = t.p1.schirm.w, dw, dh, x;
    if (!K || g.nr % 13 !== 6) return;
    for (s = -1; s <= 1; s += 2) {
      if (!g.treppe && s === k) continue;                       // auf der Seite des Tempels liegt die Terrasse
      z = Math.imul((g.nr + 7) * 73856093 ^ (s + 2) * 19349663, 2654435761) >>> 0;
      name = K[(r * 3 + s + 1 + (z >>> 28)) % K.length]; o = Z.objekte[name];
      if (!o || !o.bild) continue;
      dw = o.breite * w * (g.auf || !g.treppe ? 1.05 : 0.8); dh = dw * o.verhaeltnis;
      x = t.p1.schirm.gx + s * ((!g.treppe ? g.weit ? 11.6 : 6.6 : g.auf ? 8 : 6) + (z % 100) / 32) * w;
      if (dw < 8 || x + dw / 2 < 0 || x - dw / 2 > Z.breite) continue;
      Z.ctx.globalAlpha = dunst;
      Z.bildAn(o.bild, z & 1024, 1, x - dw / 2, unten - dh, dw, dh);
      Z.ctx.globalAlpha = dunst;
    }
  },

  // Eine Stufe ist STUFE_TIEF Teilstuecke tief: Vorderseite (nur bergauf zu sehen), Trittflaeche, Schattenkante, dazu die Wangen an beiden Seiten
  stufe: function (Z, t, hoch) {
    var M = this, K = Z.daten.tempelberg.farben, g = t.berg, p = t.p1.schirm, q = t.p2.schirm, ctx = Z.ctx, u = M.STUFEN_BREIT, i = g.stufe, k, v;
    var y1 = hoch(t.p1, g.hoehe), y2 = hoch(t.p2, g.hoehe), yv = hoch(t.p1, g.davor), fern = Math.max(0, Math.min(1, (p.w - 26) / 60)) * M.scharf, letzte = i === M.STUFE_TIEF - 1;
    var X = p.x, W = p.w, X2 = q.x, W2 = q.w, ton = M.mischen;
    if (y2 < y1) {                                             // Trittflaeche: vorn hell, hinten im Schatten der naechsten Stufe
      var farbe = (g.auf ? letzte : i === 0) ? K.stufeB : K.stufe;
      Z.polygon(X - W * u, y1 + 0.5, X + W * u, y1 + 0.5, X2 + W2 * u, y2, X2 - W2 * u, y2, ton.call(M, K.stufe, farbe, fern));
      M.boden(Z, X, y1 + 0.5, W, X2, y2, W2, t.index, u, u);
      if (W > 30 && W < 45) for (v = -3; v <= 3; v++) {                   // Fugen der Platten, von Stufe zu Stufe versetzt
        k = v + (g.reihe % 2 ? 0.5 : 0);
        if (Math.abs(k) < u) Z.polygon(X + W * (k - 0.006), y1, X + W * (k + 0.006), y1, X2 + W2 * (k + 0.006), y2, X2 + W2 * (k - 0.006), y2, K.fugeHell);
      }
      if (W < 45) for (k = -1; k <= 1; k += 2) Z.polygon(X + k * W, y1, X + k * W * 1.07, y1, X2 + k * W2 * 1.07, y2, X2 + k * W2, y2, K.gold);
      if (g.auf ? letzte : i === 0) M.streifen(Z, X, y1, W, X2, y2, W2, u, g.auf ? 0.45 : 0, g.auf ? 1 : 0.4, K.schatten, (g.auf ? 0.30 : 0.42) * fern);
      if (!g.auf && letzte) M.streifen(Z, X, y1, W, X2, y2, W2, u, 0.93, 1, K.kante, 0.25 + 0.35 * fern);       // helle Vorderkante, dahinter geht es hinunter
    }
    if (i === 0 && g.auf) M.vorderseite(Z, t, y1, yv, g.reihe);
    M.wange(Z, t, hoch);
  },

  // Vorderseite einer Stufe von y1 (oben) bis y2 (unten): vorstehende helle Kante, Schatten darunter, Fugen, Goldband am Fahrbahnrand
  vorderseite: function (Z, t, y1, y2, reihe) {
    var M = this, K = Z.daten.tempelberg.farben, p = t.p1.schirm, X = p.x, W = p.w, ctx = Z.ctx, u = M.STUFEN_BREIT, h = y2 - y1, x = X - W * u, b = 2 * W * u, v, k, a = ctx.globalAlpha;
    var fern = Math.max(0, Math.min(1, (W - 26) / 60)) * M.scharf;
    if (h <= 0) return;
    var relief = h > 3 && Rennen.Bilder.holen(Z.daten.tempelberg.stirnBild);
    if (relief) { ctx.drawImage(Rennen.Zeichner.fein(relief, b), x, y1 - 0.5, b, h + 1); return; }
    ctx.fillStyle = M.mischen(K.stufeB, K.stirn, 0.45 + 0.55 * fern); ctx.fillRect(x, y1, b, h + 0.5);
    if (h > 5) {
      ctx.fillStyle = K.schatten; ctx.globalAlpha = a * 0.30 * M.scharf; ctx.fillRect(x, y1 + h * 0.20, b, h * 0.14);
      ctx.globalAlpha = a * 0.22 * M.scharf; ctx.fillRect(x, y1 + h * 0.80, b, h * 0.20 + 0.5);
      ctx.globalAlpha = a;
      for (v = -3; v <= 3; v++) { k = v + (reihe % 2 ? 0 : 0.5); if (Math.abs(k) < u) { ctx.fillStyle = K.fuge; ctx.fillRect(X + W * k, y1 + h * 0.2, Math.max(0.8, W * 0.01), h * 0.8); } }
    }
    ctx.fillStyle = K.goldDunkel;
    for (k = -1; k <= 1; k += 2) ctx.fillRect(X + (k < 0 ? -1.07 : 1) * W, y1, 0.07 * W, h + 0.5);
    ctx.fillStyle = M.mischen(K.stufe, K.kante, 0.3 + 0.7 * fern); ctx.fillRect(x, y1 - 0.5, b, Math.max(1, h * 0.20));
  },

  // Querstreifen auf einer Flaeche, von Anteil a bis b (0 = vorn, 1 = hinten)
  streifen: function (Z, X, y1, W, X2, y2, W2, u, a, b, farbe, deckung) {
    var alt = Z.ctx.globalAlpha;
    function m(p, q, f) { return p + (q - p) * f; }
    Z.ctx.globalAlpha = alt * deckung;
    var xa = m(X, X2, a), xb = m(X, X2, b), wa = m(W, W2, a) * u, wb = m(W, W2, b) * u, ya = m(y1, y2, a), yb = m(y1, y2, b);
    Z.polygon(xa - wa, ya, xa + wa, ya, xb + wb, yb, xb - wb, yb, farbe);
    Z.ctx.globalAlpha = alt;
  },

  // Seitenmauern der Treppe (Wangen): Innenseite, Abdeckung, unten und oben ein Pfosten
  wange: function (Z, t, hoch) {
    var M = this, K = Z.daten.tempelberg.farben, g = t.berg, L = Rennen.Technik.strassenBreite, p = t.p1.schirm, q = t.p2.schirm, k, u = M.STUFEN_BREIT, o = M.WANGE_HOCH * L, d = 0.42;
    var a0 = hoch(t.p1, t.p1.welt.y - 0.12 * L), a1 = hoch(t.p1, t.p1.welt.y + o), b0 = hoch(t.p2, t.p2.welt.y - 0.12 * L), b1 = hoch(t.p2, t.p2.welt.y + o);
    var c0 = a1 + (a0 - a1) * 0.22, c1 = b1 + (b0 - b1) * 0.22;
    for (k = -1; k <= 1; k += 2) {
      var x1 = p.x + k * u * p.w, x2 = q.x + k * u * q.w, z1 = x1 + k * d * p.w, z2 = x2 + k * d * q.w;
      if (Math.max(x1, x2, z1, z2) < 0 || Math.min(x1, x2, z1, z2) > Z.breite) continue;
      Z.polygon(x1, a0, x1, a1, x2, b1, x2, b0, k > 0 ? K.wange : K.wangeB);
      if (g.nr % 6 === 0 && p.w > 30) Z.polygon(x1, a0, x1, c0, x1 + (x2 - x1) * 0.12, c0 + (c1 - c0) * 0.12, x1 + (x2 - x1) * 0.12, a0 + (b0 - a0) * 0.12, K.fuge);
      Z.polygon(x1, c0, x1, a1, x2, b1, x2, c1, K.stufe);
      Z.polygon(x1, a1, z1, a1, z2, b1, x2, b1, K.kante);      // Abdeckung von oben
      if (g.ende) {                                             // Pfosten: Stirnseite und Kappe
        var pb = 0.62 * p.w, px = x1 + k * d * p.w / 2 - pb / 2, py = hoch(t.p1, t.p1.welt.y + o * 1.5), pu = hoch(t.p1, t.p1.welt.y - 0.02 * L), kp = (pu - py) * 0.14, ctx = Z.ctx;
        ctx.fillStyle = K.wange; ctx.fillRect(px, py, pb, pu - py);
        ctx.fillStyle = K.stufe; ctx.fillRect(px + pb * 0.14, py + kp * 1.8, pb * 0.72, (pu - py) * 0.62);
        ctx.fillStyle = K.kante; ctx.fillRect(px - pb * 0.08, py - kp * 0.4, pb * 1.16, kp);
        ctx.fillStyle = K.gold; ctx.fillRect(px, py + kp * 0.7, pb, kp * 0.4);
      }
    }
  },

  // Terrasse: Marmorplatten bis zum Gelaender, vorn und hinten ein breiter Vorplatz; an der Vorderseite das Podest
  terrasse: function (Z, t, hoch, yG) {
    var M = this, K = Z.daten.tempelberg.farben, p = t.p1.schirm, q = t.p2.schirm, ctx = Z.ctx, g = t.berg, P = Z.strecke.tempel, k, v, s = P.seite, f = 0.007;
    var innen = 14, aussen = g.weit ? M.PLATZ : M.STUFEN_BREIT, l = s > 0 ? aussen : innen, r = s > 0 ? innen : aussen, reihe = Math.floor(g.nr / 4) % 2;
    if (g.platzEnde) M.gelaenderQuer(Z, t.p1, hoch, -s * M.STUFEN_BREIT, -s * M.PLATZ);
    if (q.y < p.y) {
      function platte(a, b, farbe) {
        a = Math.max(-l, a); b = Math.min(r, b);
        if (a < b && (p.x + p.w * b > 0 || q.x + q.w * b > 0) && (p.x + p.w * a < Z.breite || q.x + q.w * a < Z.breite)) Z.polygon(p.x + p.w * a, p.y + 0.5, p.x + p.w * b, p.y + 0.5, q.x + q.w * b, q.y, q.x + q.w * a, q.y, farbe);
      }
      platte(-l, r, K.platte);
      if (p.w > 14 && p.w < Rennen.Belag.VOLL) for (k = -15; k <= 15; k++) {                // Schachbrett aus grossen Platten neben der Fahrbahn
        if ((k + 16 + reihe) % 2 || !k) continue;
        v = k > 0 ? 1.07 + (k - 1) * 0.9 : -1.07 + k * 0.9;
        platte(v, v + 0.9, K.platteB);
      }
      platte(-1, 1, reihe ? K.bahn : K.bahnB);
      if (p.w < 45 && g.nr % 4 === 0 && p.y - q.y > 1) M.streifen(Z, p.x + p.w * (r - l) / 2, p.y, p.w, q.x + q.w * (r - l) / 2, q.y, q.w, (l + r) / 2, 0, 0.1, K.fuge, 1);
      if (p.w > 9 && p.w < 45) for (v = -0.5; v <= 0.5; v += 0.5) platte(v - f, v + f, K.fuge);
      platte(-1.07, -1, K.gold); platte(1, 1.07, K.gold);
      M.boden(Z, p.x, p.y + 0.5, p.w, q.x, q.y, q.w, t.index, l, r);
    }
    M.gelaender(Z, t, hoch, -s * aussen);
    if (g.podest) {
      M.podest(Z, t.p1, hoch, yG);
      M.vorderseite(Z, t, p.y, hoch(t.p1, g.davor), 0);          // letzte Stufe hinauf zur Terrasse
    }
  },

  // Gelaender entlang der Kante x (halbe Strassenbreiten): Sockel, Baluster, Handlauf
  gelaender: function (Z, t, hoch, x) {
    var M = this, K = Z.daten.tempelberg.farben, L = Rennen.Technik.strassenBreite, p = t.p1, q = t.p2, y = p.welt.y, o = M.GELAENDER * L;
    var x1 = p.schirm.x + x * p.schirm.w, x2 = q.schirm.x + x * q.schirm.w;
    if (Math.max(x1, x2) < 0 || Math.min(x1, x2) > Z.breite) return;
    function band(a, b, farbe, von, bis) {
      var s1 = hoch(p, y + a * o), s2 = hoch(p, y + b * o), r1 = hoch(q, y + a * o), r2 = hoch(q, y + b * o);
      Z.polygon(x1 + (x2 - x1) * von, s1 + (r1 - s1) * von, x1 + (x2 - x1) * von, s2 + (r2 - s2) * von,
        x1 + (x2 - x1) * bis, s2 + (r2 - s2) * bis, x1 + (x2 - x1) * bis, s1 + (r1 - s1) * bis, farbe);
    }
    if (p.schirm.w < 24) { band(0, 0.78, K.wange, 0, 1); band(0.7, 1, K.kante, 0, 1); return; }      // in der Ferne ohne einzelne Stuetzen
    band(0, 0.16, K.wange, 0, 1);
    if (t.berg.nr % 8 === 0) band(0, 1.1, K.stufe, 0, 0.75); else { band(0.16, 0.8, K.wange, 0.12, 0.42); band(0.16, 0.8, K.wange, 0.62, 0.92); }
    band(0.78, 1, K.kante, 0, 1);
    var i = (x > 0 ? 1 : -1) * 0.12;
    Z.polygon(x1, hoch(p, y + o), x1 + i * p.schirm.w, hoch(p, y + o), x2 + i * q.schirm.w, hoch(q, y + o), x2, hoch(q, y + o), K.stufe);
  },

  gelaenderQuer: function (Z, pt, hoch, a, b) {                 // dasselbe quer zur Fahrt
    var M = this, K = Z.daten.tempelberg.farben, w = pt.schirm.w, y = hoch(pt, pt.welt.y), h = y - hoch(pt, pt.welt.y + M.GELAENDER * Rennen.Technik.strassenBreite), x = pt.schirm.x + Math.min(a, b) * w, br = Math.abs(a - b) * w, i, n = Math.round(Math.abs(a - b) * 5), ctx = Z.ctx;
    if (x > Z.breite || x + br < 0 || h < 1) return;
    ctx.fillStyle = K.wange; ctx.fillRect(x, y - h * 0.16, br, h * 0.16 + 0.5);
    for (i = 0; i < n; i++) ctx.fillRect(x + (i + 0.3) * br / n, y - h * 0.8, br / n * 0.42, h * 0.66);
    ctx.fillStyle = K.kante; ctx.fillRect(x, y - h, br, h * 0.22);
  },

  // Podest: die hohe Mauer unter der Terrasse, links und rechts der Treppe
  podest: function (Z, pt, hoch, yG) {
    var M = this, K = Z.daten.tempelberg, F = K.farben, oben = hoch(pt, pt.welt.y), unten = hoch(pt, yG), h = unten - oben, w = pt.schirm.w, bild = Rennen.Bilder.holen(K.podest), ctx = Z.ctx, s, i, b = h * 3, a, x;
    if (h < 2) return;
    for (s = -1; s <= 1; s += 2) {
      a = pt.schirm.x + (s < 0 ? -M.PODEST_BREIT : M.STUFEN_BREIT) * w;
      ctx.fillStyle = F.stirn; ctx.fillRect(a, oben, (M.PODEST_BREIT - M.STUFEN_BREIT) * w, h);
      if (bild) {
        ctx.save(); ctx.beginPath(); ctx.rect(a, oben, (M.PODEST_BREIT - M.STUFEN_BREIT) * w, h); ctx.clip();
        for (i = 0; i * b < (M.PODEST_BREIT - M.STUFEN_BREIT) * w; i++) {
          x = s > 0 ? a + i * b : a + (M.PODEST_BREIT - M.STUFEN_BREIT) * w - (i + 1) * b;
          if (x < Z.breite && x + b > 0) Z.bildAn(bild, (i % 2 === 1) !== (s < 0), 1, x, oben, b, h);
        }
        ctx.restore();
      }
      M.gelaenderQuer(Z, pt, hoch, s * M.STUFEN_BREIT, s * M.PLATZ);
    }
  },

  // Saeulen, Balken und Lichtschalen (in der Schleife von hinten nach vorn)
  schmuck: function (Z, t, tiefe) {
    var M = this, K = Z.daten.tempelberg, P = Z.strecke.tempel, g = t.berg, p = t.p1.schirm, q = t.p2.schirm, ctx = Z.ctx, B = Z.breite, k = P.seite, alpha;
    if (t.p1.kamera.z <= tiefe) return;
    alpha = Math.min(1, t.nebel * 1.8);
    ctx.globalAlpha = alpha;
    function stelle(bild, versatz, hoch) {
      if (!bild) return;
      var dh = hoch * p.w, dw = dh * (bild.naturalWidth || bild.width) / (bild.naturalHeight || bild.height), x = p.x + versatz * p.w - dw / 2, clip = Math.max(0, p.y - t.hinten);
      if (dw < 1.5 || x > B || x + dw < 0 || clip >= dh) return;
      Z.bildAn(bild, versatz > 0, 1 - clip / dh, x, p.y - dh, dw, dh - clip);
    }
    if (g.nr === P.ort) M.tempel(Z, t);
    if (!g.treppe) {
      var gang = g.nr > P.ort + 34 && g.nr < P.c - P.a - 4, statue = g.nr % (2 * M.AUSSEN_ALLE) === M.AUSSEN_ALLE;
      var u = k * M.SAEULE_QUER, o = M.SAEULE_HOCH, h = M.BALKEN;
      if (gang && q.w > 0 && t.p2.kamera.z > tiefe) {                  // Balken ueber den Saeulen: Unterseite, Stirn, Goldband
        var ax = p.x + u * p.w, ay = p.y - o * p.w, bx = q.x + u * q.w, by = q.y - o * q.w, i = k * 0.3;
        if (Math.min(ay, by) < Z.hoehe && Math.max(ax, bx) > -B && Math.min(ax, bx) < 2 * B) {
          Z.polygon(ax, ay, bx, by, bx + i * q.w, by, ax + i * p.w, ay, K.farben.balkenUnten);
          Z.polygon(ax, ay + 0.5, bx, by + 0.5, bx, by - h * q.w, ax, ay - h * p.w, K.farben.balken);
          Z.polygon(ax, ay - h * 0.40 * p.w, bx, by - h * 0.40 * q.w, bx, by - h * 0.62 * q.w, ax, ay - h * 0.62 * p.w, K.farben.gold);
          Z.polygon(ax, ay - h * p.w, bx, by - h * q.w, bx, by - h * 1.14 * q.w, ax, ay - h * 1.14 * p.w, K.farben.kante);
        }
      }
      if (gang && g.nr % M.SAEULE_ALLE === 0) stelle(Rennen.Bilder.holen(K.saeule), u + k * 0.12, o * 1.01);
      if (g.nr % M.AUSSEN_ALLE === 0) stelle(Rennen.Bilder.holen(statue ? K.statue : K.schale), -k * M.AUSSEN_QUER, statue ? 1.7 : M.AUSSEN_HOCH);
    } else if (g.nr % 21 === 7) {
      stelle(Rennen.Bilder.holen(K.schale), -3.0, M.AUSSEN_HOCH); stelle(Rennen.Bilder.holen(K.schale), 3.0, M.AUSSEN_HOCH);
    }
    ctx.globalAlpha = 1;
  }
};
