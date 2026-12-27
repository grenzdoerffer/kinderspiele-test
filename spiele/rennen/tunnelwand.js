// Gemalte Hoehle: runder Querschnitt, Waende aus einem Bild (Felder "gemalt" in hoehlen.js), Licht und Schatten, ein grosser
// Raum in der Mitte. Nur Aussehen: Fahren, Hindernisse und Streckennummern bleiben gleich. Der Raum wird nur NACH AUSSEN
// weiter, darum verdeckt er nie mehr als der schmale Tunnel.
//
// gemalt: { wand, kammer, saeule: Bilder; laenge, kammerLaenge: so viele Teilstuecke ist ein Wandbild lang }
var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Tunnelwand = {
  GRAD: [180, 165, 150, 135, 120, 105, 90, 75, 60, 45, 30, 15, 0],
  WAND: [0, 0.33, 0.66],   // zusaetzliche Ecken in der senkrechten Wand (Anteil bis zum Beginn der Rundung)
  RAUH: 0.12,
  STELLE: 9,             // Abstand der Stuetzstellen fuer die Unebenheit (Teilstuecke)
  LAMPE: 33,             // Lampen alle so viele Teilstuecke: bei Turbo hoechstens 2,4 Lichtwechsel je Sekunde (kein Flackern)
  GRUND: 0.33,           // Helligkeit zwischen den Lampen
  RAUM: 34,              // halbe Laenge des grossen Raums
  WEITER: 1.5, HOEHER: 1.0,
  SAEULE_ALLE: 11, SAEULE_QUER: 2.35, SAEULE_HOCH: 2.78,

  // Anteil des grossen Raums an der Stelle s (ab Einfahrt): 0 = Gang, 1 = Raum
  raum: function (tu, s) {
    var W = Rennen.Tunnelwand, m = Math.floor(tu.laenge / 2), d = W.RAUM + 1 - Math.abs(s - m);
    return tu.laenge < 220 ? 0 : Math.max(0, Math.min(1, d));
  },

  // Querschnitt [quer, hoch] von links unten bis rechts unten
  ring: function (D, tu, s) {
    var W = Rennen.Tunnelwand, E = Rennen.Eistunnel, w = W.raum(tu, s), H = D.halb + W.WEITER * w, K = D.kaempfer * D.hoch + 0.9 * w;
    var oben = D.hoch + W.HOEHER * w - K, k = Math.floor(s / W.STELLE), f = s / W.STELLE - k, out = [], g = W.WAND.length, n = W.GRAD.length, i, j, a, r;
    f = f * f * (3 - 2 * f);
    for (i = 0; i < n + 2 * g; i++) {
      j = i < g ? i : i >= g + n ? n + 2 * g - 1 - i : -1;
      r = tu.glatt || D.gemalt.glatt ? 0 : (1 - w) * W.RAUH * (E.zahl(tu.von + k, i + 700) * (1 - f) + E.zahl(tu.von + k + 1, i + 700) * f);
      if (j >= 0) { out.push([(i < g ? -1 : 1) * (H + r), W.WAND[j] * K]); continue; }
      a = W.GRAD[i - g] * Math.PI / 180;
      out.push([(H + r) * Math.cos(a), K + (oben + r) * Math.sin(a)]);
    }
    return out;
  },

  // Hoehe im Wandbild (0 = Boden, 1 = Scheitel) zu jeder Ecke, aus der Laenge des Umrisses
  hoehen: function (D, gross) {
    var W = Rennen.Tunnelwand, key = gross ? '_vRaum' : '_vGang';
    if (D[key]) return D[key];
    var r = W.ring(D, { laenge: gross ? 1000 : 0, von: 0, glatt: true }, gross ? 500 : 0), v = [0], i, l;
    for (i = 1; i < r.length; i++) v.push(v[i - 1] + Math.sqrt(Math.pow(r[i][0] - r[i - 1][0], 2) + Math.pow(r[i][1] - r[i - 1][1], 2)));
    l = v[v.length - 1] / 2;
    return (D[key] = v.map(function (x) { return x / l; }));
  },

  // Wandbild in passender Verkleinerung (laengs und hoch getrennt), damit in der Ferne nichts flimmert
  muster: function (Z, pfad, a, b) {
    var merk = Z.wandMuster || (Z.wandMuster = {}), key = pfad + a + b, m = merk[key];
    if (m) return m;
    var bild = Rennen.Bilder.holen(pfad);
    if (!bild) return null;
    if (!a && !b && bild.naturalWidth === 2048 && bild.naturalHeight === 768)            // das Bild selbst, ohne zweite Fassung im Speicher
      return (merk[key] = { bild: bild, w: 2048, h: 768, fuellung: Z.ctx.createPattern(bild, 'repeat') });
    var c = document.createElement('canvas'), x, quelle = bild, o;
    if (a > 0) { o = Rennen.Tunnelwand.muster(Z, pfad, a - 1, b); quelle = o.bild; }
    else if (b > 0) { o = Rennen.Tunnelwand.muster(Z, pfad, a, b - 1); quelle = o.bild; }
    c.width = 2048 >> a; c.height = 768 >> b;
    x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(quelle, 0, 0, c.width, c.height);
    return (merk[key] = { bild: c, w: c.width, h: c.height, fuellung: Z.ctx.createPattern(c, 'repeat') });
  },

  // Lampen dieses Tunnels, abwechselnd links und rechts; nie dort, wo sie die Sicht auf ein Hindernis verdecken
  lampen: function (Z, tu) {
    if (tu.lampen) return tu.lampen;
    var W = Rennen.Tunnelwand, out = tu.lampen = {}, teile = Z.strecke.teile, i, t, s, seite = 1;
    for (i = 0; i < tu.laenge; i++) {
      t = teile[tu.von + i];
      if (t.index % W.LAMPE) continue;
      seite = -seite; s = seite;
      if (t.kristallZu & (s < 0 ? 1 : 2)) s = -s;
      out[i] = t.kristallZu & (s < 0 ? 1 : 2) ? 2 * seite : s;            // 2: nur der Lichtschein, die Lampe steht hinter einem Vorsprung
    }
    return out;
  },

  licht: function (tu, s, D) {
    var W = Rennen.Tunnelwand, n = tu.von + s, d = ((n % W.LAMPE) + W.LAMPE) % W.LAMPE;
    if (d > W.LAMPE / 2) d -= W.LAMPE;
    var l = (D && D.gemalt.licht || W.GRUND) + 0.55 * Math.exp(-d * d / 50) + 0.35 * W.raum(tu, s);
    return Math.min(1, l + 0.6 * Math.max(0, 1 - s / 14) + 0.7 * Math.max(0, 1 - (tu.laenge - s) / 22));
  },

  mitte: function (a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; },

  flaeche: function (Z, m, p1, p2, q1, q2, u0, u1, v0, v1) {      // Viereck p1 p2 (vorn), q1 q2 (hinten) mit dem Muster fuellen
    var ctx = Z.ctx, B = Z.breite, H = Z.hoehe;
    if (Math.max(p1[0], p2[0], q1[0], q2[0]) < 0 || Math.min(p1[0], p2[0], q1[0], q2[0]) > B ||
        Math.max(p1[1], p2[1], q1[1], q2[1]) < 0 || Math.min(p1[1], p2[1], q1[1], q2[1]) > H) return;
    v0 = 0.004 + 0.992 * v0; v1 = 0.004 + 0.992 * v1;            // nie ueber den Bildrand hinaus (dort beginnt das Muster von vorn)
    var du = (u1 - u0) * m.w, dv = (v0 - v1) * m.h;               // im Bild steht der Boden unten
    var ax = (q1[0] - p1[0] + q2[0] - p2[0]) / 2 / du, ay = (q1[1] - p1[1] + q2[1] - p2[1]) / 2 / du;
    var bx = (p2[0] - p1[0] + q2[0] - q1[0]) / 2 / dv, by = (p2[1] - p1[1] + q2[1] - q1[1]) / 2 / dv;
    if (Math.abs(ax * by - ay * bx) < 1e-7) return;
    var mx = (p1[0] + p2[0] + q1[0] + q2[0]) / 4, my = (p1[1] + p2[1] + q1[1] + q2[1]) / 4;
    var U = ((u0 + u1) / 2 % 1) * m.w, V = (1 - (v0 + v1) / 2) * m.h;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q1[0], q1[1]); ctx.closePath();
    ctx.save();
    ctx.transform(ax, ay, bx, by, mx - ax * U - bx * V, my - ay * U - by * V);
    ctx.fillStyle = m.fuellung; ctx.fill();
    ctx.restore();
  },

  // Waende einer Scheibe. Gibt die beiden Querschnitte zurueck (fuer die Wandbilder)
  zeichne: function (Z, v, a, b, P, Q, nebel) {
    var W = Rennen.Tunnelwand, D = Z.daten.tunnel, G = D.gemalt, ctx = Z.ctx, t = v.teil(a), tu = t.tunnel, s0 = t.index - tu.von, s1 = s0 + b - a;
    var p = W.ring(D, tu, s0), q = W.ring(D, tu, s1), n = p.length, i, w0 = W.raum(tu, s0), w1 = W.raum(tu, s1), gross = w0 === 1 && w1 === 1;
    function X(R, c) { return [R.x + c[0] * R.w, R.y - c[1] * R.w]; }
    var pp = p.map(function (c) { return X(P, c); }), qq = q.map(function (c) { return X(Q, c); });
    var hoehen = W.hoehen(D, gross), laenge = gross ? G.kammerLaenge : G.laenge;
    var u0 = s0 / laenge, u1 = (s1 + 14 * Math.abs(w1 - w0)) / laenge;       // Stirnwand am Raum: Bild nicht verzerren
    var hochPx = (P.w + Q.w) / 2 * (gross ? 4.6 : 3.5), langPx = Math.max(Math.abs(pp[1][0] - qq[1][0]), Math.abs(pp[1][1] - qq[1][1]), 1) / (u1 - u0);
    var stufeH = hochPx > 500 ? 0 : hochPx > 250 ? 1 : hochPx > 120 ? 2 : 3, stufeL = 0;
    while (stufeL < 5 && (2048 >> stufeL) > langPx * 1.6) stufeL++;
    var m = W.muster(Z, gross ? G.kammer : G.wand, stufeL, stufeH), boden = W.muster(Z, G.wand, stufeL, stufeH);
    ctx.beginPath();
    pp.forEach(function (c, j) { if (j) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]); });
    for (i = n - 1; i >= 0; i--) ctx.lineTo(qq[i][0], qq[i][1]);
    ctx.closePath(); ctx.fillStyle = (G.grund || ['#8a6038', '#6b4a2e'])[gross ? 1 : 0]; ctx.fill();       // Untergrund: keine feinen Fugen
    if (m) for (i = 0; i < n - 1; i++) {
      var va = hoehen[i], vb = hoehen[i + 1];
      if (va >= 0.999) { va = 2 - va; vb = 2 - vb; }
      var ver = i >= (n - 1) / 2 && !gross ? G.versatz || 0 : 0;               // rechts versetzt, damit die Haelften nicht gespiegelt wirken
      va = Math.min(va, 1); vb = Math.min(vb, 1);
      if (gross && P.w > 90) {                                   // gerade Baender im Raum: feiner geteilt, sonst entstehen Stufen
        for (var h = 0; h < 3; h++)
          W.flaeche(Z, m, W.mitte(pp[i], pp[i + 1], h / 3), W.mitte(pp[i], pp[i + 1], (h + 1) / 3), W.mitte(qq[i], qq[i + 1], h / 3), W.mitte(qq[i], qq[i + 1], (h + 1) / 3),
            u0, u1, va + (vb - va) * h / 3, va + (vb - va) * (h + 1) / 3);
      } else W.flaeche(Z, m, pp[i], pp[i + 1], qq[i], qq[i + 1], u0 + ver, u1 + ver, va, vb);
    }
    if (boden) for (i = -1; i <= 1; i += 2) {                                         // Felsboden neben der Fahrbahn
      var rand = i < 0 ? 0 : n - 1;
      W.flaeche(Z, boden, [P.x + i * 1.06 * P.w, P.y], pp[rand], [Q.x + i * 1.06 * Q.w, Q.y], qq[rand], u0 + 0.3, u0 + 0.3 + (s1 - s0) / G.laenge, 0.62, 0.38);
    }
    W.schatten(Z, tu, s0, s1, P, Q, pp, qq, Math.min(1, nebel * 1.25), D.farben.dunkel);
    ctx.globalAlpha = 0.28; ctx.fillStyle = D.farben.dunkel; ctx.beginPath();
    for (i = -1; i <= 1; i += 2) {
      var e = i < 0 ? 0 : n - 1, pf = p[e][0], qf = q[e][0];
      ctx.moveTo(P.x + (pf - i * 0.28) * P.w, P.y); ctx.lineTo(P.x + pf * P.w, P.y - 0.14 * P.w);
      ctx.lineTo(Q.x + qf * Q.w, Q.y - 0.14 * Q.w); ctx.lineTo(Q.x + (qf - i * 0.28) * Q.w, Q.y); ctx.closePath();
    }
    ctx.fill(); ctx.globalAlpha = 1;
    return [p, q];
  },

  // Schatten und Lichtkreise einer Scheibe. Wo sich die Helligkeit aendert, wird sie in feine Streifen geteilt (weicher Verlauf).
  // Zwischenstellen: auf dem Bildschirm ist alles linear in 1/z, also in der Breite w.
  schatten: function (Z, tu, s0, s1, P, Q, pp, qq, klar, dunkel) {
    var W = Rennen.Tunnelwand, n = pp.length, D = Z.daten.tunnel, h0 = W.licht(tu, s0, D), h1 = W.licht(tu, s1, D), hm = W.licht(tu, (s0 + s1) / 2, D);
    var teile = Math.max(1, Math.min(5, Math.ceil((Math.abs(h0 - hm) + Math.abs(h1 - hm)) / 0.04))), k, i, t, f, vorn, hinten, l;
    if (P.w < 40) teile = Math.min(teile, 2);
    function schnitt(t) {
      var w = 1 / ((1 - t) / P.w + t / Q.w), f = P.w === Q.w ? 0 : (P.w - w) / (P.w - Q.w), out = [];
      for (i = 0; i < n; i++) out.push([pp[i][0] + (qq[i][0] - pp[i][0]) * f, pp[i][1] + (qq[i][1] - pp[i][1]) * f]);
      return { w: w, x: P.x + (Q.x - P.x) * f, y: P.y + (Q.y - P.y) * f, r: out };
    }
    vorn = schnitt(0);
    for (k = 0; k < teile; k++) {
      hinten = schnitt((k + 1) / teile);
      t = s0 + (s1 - s0) * (k + 0.5) / teile; l = W.licht(tu, t, D);
      W.streifen(Z, vorn, hinten, l, klar, dunkel);
      W.lichtkreis(Z, tu, t, vorn, hinten, Math.min(1, klar * 1.3));
      vorn = hinten;
    }
  },

  streifen: function (Z, A, B, l, klar, dunkel) {
    var ctx = Z.ctx, n = A.r.length, i, d = 1 - l * klar;
    ctx.fillStyle = dunkel;
    if (d > 0.01) {                                              // Waende, Decke und Boden neben der Fahrbahn
      ctx.globalAlpha = Math.min(0.94, d);
      ctx.beginPath(); ctx.moveTo(A.x - 1.06 * A.w, A.y);
      for (i = 0; i < n; i++) ctx.lineTo(A.r[i][0], A.r[i][1]);
      ctx.lineTo(A.x + 1.06 * A.w, A.y); ctx.lineTo(B.x + 1.06 * B.w, B.y);
      for (i = n - 1; i >= 0; i--) ctx.lineTo(B.r[i][0], B.r[i][1]);
      ctx.lineTo(B.x - 1.06 * B.w, B.y); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 0.36 * (1 - l);                            // Fahrbahn: nur wenig dunkler, Hindernisse bleiben klar
    if (ctx.globalAlpha > 0.01) {
      ctx.beginPath(); ctx.moveTo(A.x - 1.06 * A.w, A.y); ctx.lineTo(A.x + 1.06 * A.w, A.y); ctx.lineTo(B.x + 1.06 * B.w, B.y); ctx.lineTo(B.x - 1.06 * B.w, B.y); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  // Lichtkreis der naechsten Lampe auf Wand und Strasse, Streifen fuer Streifen (so gibt es keine Schnittkanten)
  KREIS: [0.55, 0.9, 1, 0.85, 0.65, 0.45, 0.28, 0.14, 0.05],
  lichtkreis: function (Z, tu, s, A, B, hell) {
    var W = Rennen.Tunnelwand, lampen = W.lampen(Z, tu), n = tu.von + s, d = ((n % W.LAMPE) + W.LAMPE) % W.LAMPE, ctx = Z.ctx, i, j, k, staerke, m = A.r.length;
    if (d > W.LAMPE / 2) d -= W.LAMPE;
    var lampe = lampen[Math.round(s - d)];
    staerke = Math.exp(-d * d / 26) * hell;
    if (!lampe || staerke < 0.06) return;
    var seite = lampe > 0 ? 1 : -1, h = A.y - B.y;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgb(' + Z.daten.tunnel.farben.schein + ')';
    for (k = 0; k < W.KREIS.length; k++) {
      i = seite < 0 ? k : m - 1 - k; j = seite < 0 ? k + 1 : i - 1;
      ctx.globalAlpha = 0.30 * staerke * W.KREIS[k];
      ctx.beginPath(); ctx.moveTo(A.r[i][0], A.r[i][1]); ctx.lineTo(A.r[j][0], A.r[j][1]); ctx.lineTo(B.r[j][0], B.r[j][1]); ctx.lineTo(B.r[i][0], B.r[i][1]); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 0.55 * staerke;
    if (h > 0) ctx.drawImage(Rennen.Eistunnel.schein(Z), 0, 30, 64, 4, A.x + (seite * 1.1 - 1.7) * A.w, B.y, 3.4 * A.w, h);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  },

  // Lampen und die Saeulen im grossen Raum
  schmuck: function (Z, v, k) {
    var W = Rennen.Tunnelwand, E = Rennen.Eistunnel, T = Rennen.Tunnel, D = Z.daten.tunnel, G = D.gemalt, t = v.teil(k), tu = t.tunnel, s = t.index - tu.von;
    var lampe = W.lampen(Z, tu)[s], w = W.raum(tu, s), m = Math.floor(tu.laenge / 2), saeule = w === 1 && Math.abs(s - m) % (G.saeuleAlle || W.SAEULE_ALLE) === 0;
    if (!lampe && !saeule) return;
    var kam = t.p1.kamera;
    if (kam.z <= T.NAH) return;
    var R = T.punkt(Z, kam, kam, 0, v.tiefe), ctx = Z.ctx, i, x, hell = Math.min(1, t.nebel * 1.6);
    if (R.w > Z.breite * 3) return;
    if (saeule) for (i = -1; i <= 1; i += 2) {
      x = R.x + i * (G.saeuleQuer || W.SAEULE_QUER) * R.w;
      E.stueck(Z, Rennen.Bilder.holen(G.saeule), x, R.y, W.SAEULE_HOCH * R.w, true, i > 0, hell);
    }
    if (!lampe) return;
    var seite = lampe > 0 ? 1 : -1, wand = D.halb + W.WEITER * w, schein = E.schein(Z);
    if (Math.abs(lampe) === 1) {                                                      // kleiner Schein um die Flamme
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * hell;
      ctx.drawImage(schein, R.x + (seite * (wand - 0.32) - 0.4) * R.w, R.y - 0.78 * R.w, 0.8 * R.w, 0.8 * R.w);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (Math.abs(lampe) === 1) E.stueck(Z, Rennen.Bilder.holen(D.kristalle[0]), R.x + seite * (wand - 0.22) * R.w, R.y, 0.46 * R.w, true, seite > 0, 1);
  },

  // Augen gewoehnen sich: hinter der Einfahrt kurz dunkler, nach der Ausfahrt blendet einmal weich das Tageslicht
  blende: function (Z, index) {
    var S = Z.strecke, D = Z.daten.tunnel, i, s, a = 0, farbe;
    if (!D || !D.gemalt || !S.tunnel) return;
    for (i = 0; i < S.tunnel.length; i++) {
      s = index - S.tunnel[i].von;
      if (s >= -6 && s < 50) { a = 0.32 * Math.min(1, (s + 6) / 14) * Math.min(1, (50 - s) / 36); farbe = D.farben.dunkel; }
      s -= S.tunnel[i].laenge;
      if (s >= -12 && s < 34) { a = 0.42 * Math.min(1, (s + 12) / 12) * Math.min(1, (34 - s) / 34); farbe = D.farben.ausfahrt; }
    }
    if (a <= 0.01) return;
    Z.ctx.globalAlpha = a; Z.ctx.fillStyle = farbe; Z.ctx.fillRect(0, 0, Z.breite, Z.hoehe); Z.ctx.globalAlpha = 1;
  }
};
