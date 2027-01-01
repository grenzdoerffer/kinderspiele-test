// Einschnitt: Die Strasse senkt sich vor einem Tunnel zwischen Felswaenden in den Boden und kommt dahinter wieder herauf.
// Nur fuer Welten, deren Tunnel das Feld "einschnitt" hat. Reines Aussehen: In diesen Welten haengt das Fahren nicht von der
// Hoehe ab (strecke.steigung fehlt), Streckennummern, Verlauf, Hindernisse und Bestzeiten bleiben also gleich.
// Masse quer und in der Hoehe in halben Strassenbreiten (wie tunnel.js), Laengen in Teilstuecken.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Einschnitt = {
  // tief: so weit sinkt die Strasse; vor: Laenge der Senke; huegel: so hoch waechst der Fels am Eingang ueber den Boden,
  // huegelVor: auf dieser Laenge; fuss: Fuss der Felswand; schraeg: so weit lehnt sie sich je Hoehe zurueck
  ZAHLEN: { tief: 1.5, vor: 140, huegel: 1.35, huegelVor: 60, fuss: 1.75, schraeg: 0.16, auslauf: 6 },

  setzen: function (strecke, daten) {
    var E = Rennen.Einschnitt, T = Rennen.Technik, teile = strecke.teile, N = teile.length, n, i, k, f, stufen = [1, 0.8, 0.6, 0.45, 0.3];
    for (n = 0; n < N; n++) {
      if (teile[n].hoeheVorher) { teile[n].p1.welt.y = teile[n].hoeheVorher[0]; teile[n].p2.welt.y = teile[n].hoeheVorher[1]; }
      teile[n].grab = null;
    }
    var D = daten.tunnel, G = D && D.einschnitt;
    if (!G || strecke.steigung || !strecke.tunnel) return;
    var Z = {}, I = Rennen.Inhalte;
    for (k in E.ZAHLEN) Z[k] = G[k] === undefined ? E.ZAHLEN[k] : G[k];
    strecke.einschnitt = Z;
    function sanft(a) { a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); }
    for (i = 0; i < strecke.tunnel.length; i++) {
      var tu = strecke.tunnel[i], von = tu.von, bis = tu.von + tu.laenge;
      // Tiefe unter dem Boden und Felshoehe darueber an der Grenze q (Anfang von Teilstueck q)
      var tief = function (q) { return q <= von ? sanft((q - von + Z.vor) / (Z.vor - 6)) : q >= bis ? sanft((bis + Z.vor - q) / (Z.vor - 6)) : 1; };
      var huegel = function (q) { return q <= von ? sanft((q - von + Z.huegelVor) / Z.huegelVor) : q >= bis ? sanft((bis + Z.huegelVor - q) / Z.huegelVor) : 1; };
      var orte = [], vorher = I.hoehen(strecke);
      for (n = von - Z.vor; n < bis + Z.vor; n++) if (teile[(n + N) % N].hindernisse.length) orte.push((n + N) % N);
      var alt = orte.map(function (o) { return [25, 35, 45].map(function (w) { return I.sichtbarVon(strecke, o, w, vorher); }); });
      // so tief wie moeglich, aber kein Hindernis darf dadurch spaeter zu sehen sein
      for (k = 0; k < stufen.length; k++) {
        f = Z.tief * stufen[k];
        for (n = von - Z.vor; n < bis + Z.vor; n++) {
          var t = teile[(n + N) % N], w = T.strassenBreite;
          if (!t.hoeheVorher) t.hoeheVorher = [t.p1.welt.y, t.p2.welt.y];
          t.grab = { a: f * tief(n), b: f * tief(n + 1), ha: Z.huegel * huegel(n), hb: Z.huegel * huegel(n + 1) };
          t.p1.welt.y = t.hoeheVorher[0] - t.grab.a * w;
          t.p2.welt.y = t.hoeheVorher[1] - t.grab.b * w;
        }
        var neu = I.hoehen(strecke);
        if (orte.every(function (o, m) { return [25, 35, 45].every(function (w2, j) { return !alt[m][j] || I.sichtbarVon(strecke, o, w2, neu); }); })) break;
      }
      tu.tief = f;
      for (n = von - (D.freiDavor || 0); n < von; n++) teile[(n + N) % N].frei = false;      // oben am Rand duerfen wieder Dinge stehen
    }
  },

  // Wie hoch liegt der Boden neben der Strasse bei "versatz" ueber der Fahrbahn? -1 = dort ist die Felswand oder der Graben
  boden: function (strecke, t, versatz) {
    var g = t.grab, Z = strecke.einschnitt, h = g.a + g.ha, u = Math.abs(versatz), oben = Z.fuss + h * Z.schraeg;
    if (h < 0.02) return 0;
    if (u < oben + 0.15) return -1;
    return g.a + g.ha * Math.max(0, 1 - (u - oben) / Z.auslauf);
  },

  // Waende und Boden daneben fuer Teilstueck t (nach allem, was weiter weg ist)
  zeichne: function (Z, t, n, tiefe) {
    var g = t.grab, S = Z.strecke.einschnitt, T = Rennen.Tunnel, p = t.p1.kamera, q = t.p2.kamera, ctx = Z.ctx, B = Z.breite, H = Z.hoehe;
    var h0 = g.a + g.ha, h1 = g.b + g.hb;
    if ((h0 < 0.01 && h1 < 0.01) || q.z <= T.NAH) return;
    var f = p.z < T.NAH ? (T.NAH - p.z) / (q.z - p.z) : 0, P = T.punkt(Z, p, q, f, tiefe), Q = T.punkt(Z, p, q, 1.02, tiefe);
    h0 += (h1 - h0) * f;
    var a0 = g.a + (g.b - g.a) * f, a1 = g.b, D = Z.daten, F = D.farben, k, c, klemm = t.hinten < H;
    var bild = Rennen.Bilder.holen(D.tunnel.einschnitt.wand), alpha = Math.min(1, t.nebel * 6);
    if (klemm) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, B, t.hinten); ctx.clip(); }
    if (alpha < 1) ctx.globalAlpha = alpha;
    for (k = -1; k <= 1; k += 2) {
      var u0 = S.fuss + h0 * S.schraeg, u1 = S.fuss + h1 * S.schraeg, rand = k < 0 ? 0 : B;
      var ax = P.x + k * u0 * P.w, ay = P.y - h0 * P.w, bx = Q.x + k * u1 * Q.w, by = Q.y - h1 * Q.w;        // Oberkante
      var ex = P.x + k * (u0 + S.auslauf) * P.w, ey = P.y - a0 * P.w, fx = Q.x + k * (u1 + S.auslauf) * Q.w, fy = Q.y - a1 * Q.w;
      // Boden neben dem Graben: vom Felsrand sanft hinunter bis zur normalen Hoehe, dann eben bis zum Bildrand
      ctx.fillStyle = t.hell ? F.gras.hell : F.gras.dunkel;
      if (k * (rand - bx) > 0 || k * (rand - ax) > 0) {
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(fx, fy);
        if (k * (rand - fx) > 0) ctx.lineTo(rand, fy);
        if (k * (rand - ex) > 0) ctx.lineTo(rand, ey);
        ctx.lineTo(ex, ey); ctx.closePath(); ctx.fill();
      }
      // Felswand
      var cx = P.x + k * S.fuss * P.w, dx = Q.x + k * S.fuss * Q.w;
      if (k < 0 ? Math.max(cx, ax, bx, dx) < 0 : Math.min(cx, ax, bx, dx) > B) continue;
      ctx.fillStyle = D.tunnel.einschnitt.farbe;
      ctx.beginPath(); ctx.moveTo(cx, P.y + 1); ctx.lineTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(dx, Q.y + 1); ctx.closePath(); ctx.fill();
      if (!bild || P.w < 14) continue;
      this.baender = P.w > 130 && D.tunnel.einschnitt.baender || 1;          // in der Ferne sieht man die Zacken nicht: ein Band genuegt
      this.wand(ctx, bild, P, Q, k, S, h0, h1, t.index + f, t.index + 1, B);
      if (k > 0) {                                                                                          // Schattenseite
        ctx.fillStyle = D.tunnel.einschnitt.schatten || 'rgba(70,30,20,0.22)';
        ctx.beginPath(); ctx.moveTo(cx, P.y + 1); ctx.lineTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(dx, Q.y + 1); ctx.closePath(); ctx.fill();
      }
    }
    // Graskante oben auf den Waenden (Feld "saum")
    var saum = D.tunnel.einschnitt.saum && P.w >= 14 && Rennen.Bilder.holen(D.tunnel.einschnitt.saum);
    if (saum) for (k = -1; k <= 1; k += 2) this.saum(ctx, saum, P, Q, k, S, h0, h1, t.index + f, t.index + 1, B);
    if (alpha < 1) ctx.globalAlpha = 1;
    if (klemm) ctx.restore();
  },

  SAUM: 0.36,             // Hoehe der Graskante in halben Strassenbreiten; ein Drittel davon haengt ueber die Wand
  saum: function (ctx, bild, P, Q, k, S, h0, h1, s0, s1, B) {
    var BW = bild.naturalWidth || bild.width, BH = bild.naturalHeight || bild.height, hoch = this.SAUM;
    var lang = hoch * BW / BH * Rennen.Technik.strassenBreite / Rennen.Technik.segmentLaenge;
    function an(r) {
      var w = 1 / ((1 - r) / P.w + r / Q.w), f = (w - P.w) / ((Q.w - P.w) || 1), h = h0 + (h1 - h0) * r;
      return { x: P.x + (Q.x - P.x) * f + k * (S.fuss + h * S.schraeg) * w, y: P.y + (Q.y - P.y) * f - h * w, g: hoch * Math.min(1, h * 2.5) * w };
    }
    var weit = Math.abs(an(0).x - an(1).x), m = Math.max(1, Math.min(24, Math.ceil(weit / (B * 0.02)))), i;
    for (i = m - 1; i >= 0; i--) {
      var A = an(i / m), C = an((i + 1) / m), l = k < 0 ? A : C, r = k < 0 ? C : A, g = (l.g + r.g) / 2;
      if (r.x < 0 || l.x > B || g < 2 || r.x - l.x < 0.05) continue;
      var u = (s0 + (s1 - s0) * i / m) / lang, breit = Math.min(BW, (s1 - s0) / m / lang * BW), sx = (u - Math.floor(u)) * BW;
      if (k > 0) sx = BW - sx - breit;
      sx = Math.max(0, Math.min(BW - breit, sx));
      ctx.save();
      ctx.transform(r.x - l.x, r.y - l.y, 0, g, l.x, l.y - g * 0.67);
      ctx.drawImage(bild, sx, 0, Math.max(0.5, breit), BH, 0, 0, 1 + 0.6 / Math.max(1, r.x - l.x), 1);
      ctx.restore();
    }
  },

  HOCH: 3.0,              // so vielen halben Strassenbreiten entspricht die Hoehe des Wandbilds
  wand: function (ctx, bild, P, Q, k, S, h0, h1, s0, s1, B) {
    var BW = bild.naturalWidth || bild.width, BH = bild.naturalHeight || bild.height;
    var lang = this.HOCH * BW / BH * Rennen.Technik.strassenBreite / Rennen.Technik.segmentLaenge;         // Teilstuecke je Wandbild
    var i, m = Math.max(1, Math.min(90, Math.ceil(Math.abs(P.x + k * S.fuss * P.w - Q.x - k * S.fuss * Q.w) / (B * 0.0055))));
    function an(r) {      // perspektivisch richtig: 1/z laeuft linear
      var w = 1 / ((1 - r) / P.w + r / Q.w), f = (w - P.w) / ((Q.w - P.w) || 1), h = h0 + (h1 - h0) * r;
      var x = P.x + (Q.x - P.x) * f, y = P.y + (Q.y - P.y) * f;
      return { x: x + k * S.fuss * w, y: y, ox: x + k * (S.fuss + h * S.schraeg) * w, oy: y - h * w, h: h };
    }
    var chip = !!ctx.gl, muster = chip && ctx.createPattern(bild, 'repeat');     // Grafikchip: jeder Streifen genau in seiner Form, ohne Ausschneiden
    ctx.save();
    if (!chip) { ctx.beginPath(); ctx.moveTo(P.x + k * S.fuss * P.w, P.y + 1); ctx.lineTo(P.x + k * (S.fuss + h0 * S.schraeg) * P.w, P.y - h0 * P.w);
    ctx.lineTo(Q.x + k * (S.fuss + h1 * S.schraeg) * Q.w, Q.y - h1 * Q.w); ctx.lineTo(Q.x + k * S.fuss * Q.w, Q.y + 1); ctx.closePath(); ctx.clip(); }
    var grund = ctx.getTransform ? ctx.getTransform() : null;
    for (i = m - 1; i >= 0; i--) {
      var A = an(i / m), C = an((i + 1) / m), l = k < 0 ? A : C, r = k < 0 ? C : A;
      if (Math.max(l.x, r.x, l.ox, r.ox) < 0 || Math.min(l.x, r.x, l.ox, r.ox) > B) continue;
      var u = (s0 + (s1 - s0) * i / m) / lang, breit = (s1 - s0) / m / lang * BW, sx = (u - Math.floor(u)) * BW;
      if (k > 0) sx = BW - sx - breit;                                                                      // rechts gespiegelt, damit die Bildkante passt
      sx = Math.max(0, Math.min(BW - breit, sx));
      var sh = Math.min(BH, (l.h + r.h) / 2 / this.HOCH * BH);
      if (sh < 2) continue;
      var vx = ((r.x - l.x) + (r.ox - l.ox)) / 2, vy = ((r.y - l.y) + (r.oy - l.oy)) / 2, wx = ((l.x - l.ox) + (r.x - r.ox)) / 2, wy = ((l.y - l.oy) + (r.y - r.oy)) / 2;
      var mx = (l.x + r.x + l.ox + r.ox) / 4, my = (l.y + r.y + l.oy + r.oy) / 4;
      if (chip && this.baender > 1) {                    // in Baender geteilt: jedes hat seine eigene Neigung, Zierlinien laufen dann ohne Zacken durch
        for (var b = 0, nb = this.baender; b < nb; b++) {
          var e = b / nb, g = (b + 1) / nb, ux = l.x + (l.ox - l.x) * e, uy = l.y + (l.oy - l.y) * e, tx = l.x + (l.ox - l.x) * g, ty = l.y + (l.oy - l.y) * g;
          var Ux = r.x + (r.ox - r.x) * e, Uy = r.y + (r.oy - r.y) * e, Tx = r.x + (r.ox - r.x) * g, Ty = r.y + (r.oy - r.y) * g;
          vx = ((Ux - ux) + (Tx - tx)) / 2; vy = ((Uy - uy) + (Ty - ty)) / 2; wx = ((ux - tx) + (Ux - Tx)) / 2; wy = ((uy - ty) + (Uy - Ty)) / 2;
          ctx.setTransform(grund.a, grund.b, grund.c, grund.d, grund.e, grund.f);
          ctx.beginPath(); ctx.moveTo(ux, uy); ctx.lineTo(tx, ty); ctx.lineTo(Tx, Ty); ctx.lineTo(Ux, Uy); ctx.closePath();
          ctx.transform(vx, vy, wx, wy, (ux + Ux + tx + Tx) / 4 - vx / 2 - wx / 2, (uy + Uy + ty + Ty) / 4 - vy / 2 - wy / 2);
          ctx.scale(1 / Math.max(0.5, breit), nb / sh); ctx.translate(-sx, sh * g - BH); ctx.fillStyle = muster; ctx.fill();
        }
        continue;
      }
      if (grund) ctx.setTransform(grund.a, grund.b, grund.c, grund.d, grund.e, grund.f);
      if (chip) { ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.ox, l.oy); ctx.lineTo(r.ox, r.oy); ctx.lineTo(r.x, r.y); ctx.closePath(); }
      ctx.transform(vx, vy, wx, wy, mx - vx / 2 - wx / 2, my - vy / 2 - wy / 2);
      if (chip) { ctx.scale(1 / Math.max(0.5, breit), 1 / sh); ctx.translate(-sx, sh - BH); ctx.fillStyle = muster; ctx.fill(); } else
      ctx.drawImage(bild, sx, BH - sh, Math.max(0.5, breit), sh, 0, -0.01, 1 + 0.8 / Math.max(1, Math.abs(vx)), 1.02);
    }
    ctx.restore();
  }
};
