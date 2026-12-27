// Tempelberg (Versunkene Stadt, Feld "tempelberg"): Vor einer langen Kurve fuehrt die Strasse eine breite Treppe hinauf, oben geht es
// auf einer Marmorterrasse im Bogen um einen Kuppeltempel herum und dahinter wieder hinunter. Reines Aussehen: In dieser Welt haengt das
// Fahren nicht von der Hoehe ab, Streckennummern, Verlauf, Hindernisse und Zeiten bleiben gleich.
// Masse quer und in der Hoehe in halben Strassenbreiten, Laengen in Teilstuecken.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Tempelberg = {
  HOCH: [2.6, 2.2, 1.8, 1.4, 1.0],   // Hoehe der Terrasse: die groesste, bei der kein Hindernis spaeter zu sehen ist
  TREPPE: 85, OBEN: 25,              // Laenge der Treppe; so viel ebene Terrasse vor und nach der Kurve
  STUFEN_BREIT: 3.6,                 // die Treppe reicht so weit nach beiden Seiten
  SAEULE_ALLE: 8, SAEULE_QUER: 2.05, SAEULE_HOCH: 2.5, BALKEN: 0.34,
  AUSSEN_ALLE: 22, AUSSEN_QUER: 2.75, AUSSEN_HOCH: 1.0,

  zurueck: function (strecke) {
    strecke.teile.forEach(function (t) {
      if (t.bergVorher) { t.p1.welt.y = t.bergVorher[0]; t.p2.welt.y = t.bergVorher[1]; }
      t.bergVorher = t.berg = null;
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
    function sanft(p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }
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
    for (n = a; n < d; n++) teile[n].berg = { treppe: n < b || n >= c, auf: n < b, nr: n - a };
    // Grundriss: Lage und Richtung jedes Teilstuecks (die Kurvenstaerke entspricht einem Bogen mit Radius 40000 / Kurve)
    var ort = [], x = 0, z = 0, r = 0, von = Math.max(0, a - 230), L = T.segmentLaenge;
    for (n = von; n <= Math.min(N - 1, d + 60); n++) { ort.push([x, z, r]); x += Math.sin(r) * L; z += Math.cos(r) * L; r += teile[n].kurve * L / 40000; }
    var m = Math.round((best.von + best.bis) / 2), o = ort[m - von];
    var radius = Math.max(4.6, Math.min(7, 40000 / (best.summe / (best.bis - best.von)) / w)) * w;
    strecke.tempel = { a: a, b: b, c: c, d: d, seite: best.seite, y: f, ort: ort, von: von, hoch: M.HOCH[Math.min(k, M.HOCH.length - 1)],
      x: o[0] + Math.cos(o[2]) * radius * best.seite, z: o[1] - Math.sin(o[2]) * radius * best.seite };
  },

  // Der Tempel selbst: vor der Strasse gezeichnet (sie verdeckt ihn, nie umgekehrt). Seine Lage folgt aus dem Grundriss; in der Runde bleibt
  // er am inneren Bildrand stehen, sonst laege er genau neben uns und waere nicht zu sehen.
  tempel: function (Z, basis, anteil, autoY, tiefe) {
    var S = Z.strecke, P = S.tempel, T = Rennen.Technik, K = Z.daten.tempelberg, bild = Rennen.Bilder.holen(K.tempel);
    var i = basis.index - P.von;
    if (!bild || i < 0 || i >= P.ort.length - 1) return;
    var o = P.ort[i], q = P.ort[i + 1], x = o[0] + (q[0] - o[0]) * anteil, z = o[1] + (q[1] - o[1]) * anteil, r = o[2] + (q[2] - o[2]) * anteil;
    var ex = P.x - x, ez = P.z - z, quer = ex * Math.cos(r) - ez * Math.sin(r), vor = ex * Math.sin(r) + ez * Math.cos(r);
    // beim Anfahren steht der Tempel fast genau ueber der Treppe, oben rueckt er an seinen Platz neben der Strasse
    var p = Math.max(0, Math.min(1, (basis.index - P.a + 10) / (P.b + 20 - P.a)));
    quer *= 0.22 + 0.78 * p * p * (3 - 2 * p);
    var weit = Math.sqrt(quer * quer + vor * vor), w = Math.abs(Math.atan2(quer, vor)), k = quer < 0 ? -1 : 1, G = 0.50, E = 1.9;
    if (w > G) w = w < E ? G + 0.10 * (w - G) / (E - G) : G + 0.10 + (w - E) * 1.4;
    if (w > 1.15) return;
    weit = Math.max(weit, 4.4 * T.strassenBreite);
    var s = tiefe / (weit * Math.cos(w)), B = Z.breite, H = Z.hoehe, ctx = Z.ctx;
    var sx = B / 2 + k * Math.tan(w) * tiefe * B / 2, sy = H / 2 - s * (P.y - autoY - T.kameraHoehe) * H / 2, dw = K.breite * s * T.strassenBreite * B / 2;
    var dh = dw * (bild.naturalHeight || bild.height) / (bild.naturalWidth || bild.width);
    var alpha = Math.max(0, Math.min(1, (P.ort.length ? (230 * T.segmentLaenge - weit) / 9000 : 1)));
    if (alpha <= 0 || dw < 4 || sx + dw / 2 < 0 || sx - dw / 2 > B) return;
    ctx.globalAlpha = alpha;
    // Sockelmauer der Terrasse unter dem Tempel: ohne sie schwebte er, sobald die Strasse wieder hinunterfuehrt
    var F = K.farben, tief = P.hoch * s * T.strassenBreite * B / 2, sw = dw * 0.62;
    ctx.fillStyle = F.stirn; ctx.fillRect(sx - sw, sy - 1, 2 * sw, tief);
    ctx.fillStyle = F.stufeB; ctx.fillRect(sx - sw, sy - 1, 2 * sw, tief * 0.10);
    ctx.fillStyle = F.gold; ctx.fillRect(sx - sw, sy - 1 + tief * 0.10, 2 * sw, Math.max(1, tief * 0.025));
    ctx.drawImage(Rennen.Zeichner.fein(bild, dw), sx - dw / 2, sy - dh, dw, dh);
    ctx.globalAlpha = 1;
  },

  // Boden eines Teilstuecks: Marmorplatten, auf der Treppe je Teilstueck eine Stufe
  boden: function (Z, t) {
    var K = Z.daten.tempelberg.farben, p = t.p1.schirm, q = t.p2.schirm, ctx = Z.ctx, B = Z.breite, g = t.berg, h = p.y - q.y, k;
    var dunst = Math.min(1, t.nebel * 1.6);
    ctx.globalAlpha = dunst;
    if (g.treppe) {
      // eine Stufe ist drei Teilstuecke tief (schmalere flimmerten bei vollem Tempo)
      var u = this.STUFEN_BREIT, i = g.nr % 3, e = Math.max(0.8, h * 0.22);
      Z.polygon(p.x - p.w * u, p.y, p.x + p.w * u, p.y, q.x + q.w * u, q.y, q.x - q.w * u, q.y, i === 0 ? (g.auf ? K.stirn : K.stufeB) : i === 1 ? K.stufe : K.stufeB);
      if (i === 0 && h > 0.6) { ctx.fillStyle = K.kante; ctx.fillRect(q.x - q.w * u, q.y, 2 * q.w * u, e); }
      for (k = -1; k <= 1; k += 2)                              // goldene Linie am Fahrbahnrand
        Z.polygon(p.x + k * p.w * 1.0, p.y, p.x + k * p.w * 1.07, p.y, q.x + k * q.w * 1.07, q.y, q.x + k * q.w * 1.0, q.y, K.gold);
    } else {
      var reihe = Math.floor(g.nr / 4) % 2, v, f = 0.007;
      ctx.fillStyle = K.platte; ctx.fillRect(0, q.y, B, h);
      if (p.w > 5) for (k = -7; k <= 7; k++) {                  // Schachbrett aus grossen Platten neben der Fahrbahn
        if ((k + 8 + reihe) % 2) continue;
        if (!k) continue;
        v = k > 0 ? 1.07 + (k - 1) * 0.9 : -1.07 - (-k) * 0.9;
        Z.polygon(p.x + p.w * v, p.y, p.x + p.w * (v + 0.9), p.y, q.x + q.w * (v + 0.9), q.y, q.x + q.w * v, q.y, K.platteB);
      }
      Z.polygon(p.x - p.w, p.y, p.x + p.w, p.y, q.x + q.w, q.y, q.x - q.w, q.y, reihe ? K.bahn : K.bahnB);
      if (g.nr % 4 === 0 && h > 1) { ctx.fillStyle = K.fuge; ctx.fillRect(0, p.y - Math.max(0.7, h * 0.10), B, Math.max(0.7, h * 0.10)); }
      if (p.w > 9) for (v = -0.5; v <= 0.5; v += 0.5) Z.polygon(p.x + p.w * (v - f), p.y, p.x + p.w * (v + f), p.y, q.x + q.w * (v + f), q.y, q.x + q.w * (v - f), q.y, K.fuge);
      for (k = -1; k <= 1; k += 2)
        Z.polygon(p.x + k * p.w * 1.0, p.y, p.x + k * p.w * 1.07, p.y, q.x + k * q.w * 1.07, q.y, q.x + k * q.w * 1.0, q.y, K.gold);
    }
    ctx.globalAlpha = 1;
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
    if (!g.treppe) {
      var u = k * M.SAEULE_QUER, o = M.SAEULE_HOCH, h = M.BALKEN;
      if (q.w > 0 && t.p2.kamera.z > tiefe) {                  // Balken ueber den Saeulen: Unterseite, Stirn, Goldband
        var ax = p.x + u * p.w, ay = p.y - o * p.w, bx = q.x + u * q.w, by = q.y - o * q.w, i = k * 0.3;
        if (Math.min(ay, by) < Z.hoehe && Math.max(ax, bx) > -B && Math.min(ax, bx) < 2 * B) {
          Z.polygon(ax, ay, bx, by, bx + i * q.w, by, ax + i * p.w, ay, K.farben.balkenUnten);
          Z.polygon(ax, ay + 0.5, bx, by + 0.5, bx, by - h * q.w, ax, ay - h * p.w, K.farben.balken);
          Z.polygon(ax, ay - h * 0.40 * p.w, bx, by - h * 0.40 * q.w, bx, by - h * 0.62 * q.w, ax, ay - h * 0.62 * p.w, K.farben.gold);
          Z.polygon(ax, ay - h * p.w, bx, by - h * q.w, bx, by - h * 1.14 * q.w, ax, ay - h * 1.14 * p.w, K.farben.kante);
        }
      }
      if (g.nr % M.SAEULE_ALLE === 0) stelle(Rennen.Bilder.holen(K.saeule), u + k * 0.12, o * 1.01);
      if (g.nr % M.AUSSEN_ALLE === 0) stelle(Rennen.Bilder.holen(K.schale), -k * M.AUSSEN_QUER, M.AUSSEN_HOCH);
    } else if (g.nr % 21 === 7) {
      stelle(Rennen.Bilder.holen(K.schale), -2.1, M.AUSSEN_HOCH); stelle(Rennen.Bilder.holen(K.schale), 2.1, M.AUSSEN_HOCH);
    }
    ctx.globalAlpha = 1;
  }
};
