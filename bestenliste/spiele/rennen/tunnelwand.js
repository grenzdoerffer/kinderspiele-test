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
  // Mit "halle" ist fast der ganze Tunnel Raum, nur an beiden Enden bleiben so viele Teilstuecke Gang.
  raum: function (tu, s, D) {
    var W = Rennen.Tunnelwand, m = Math.floor(tu.laenge / 2), d = W.RAUM + 1 - Math.abs(s - m), H = D && D.gemalt.halle;
    if (H && !tu.ohneRaum) return tu.laenge < 4 * H ? 0 : Math.max(0, Math.min(1, s - H + 1, tu.laenge - H + 1 - s));
    return tu.laenge < 220 || tu.ohneRaum ? 0 : Math.max(0, Math.min(1, d));
  },

  // Querschnitt [quer, hoch] von links unten bis rechts unten
  ring: function (D, tu, s) {
    var W = Rennen.Tunnelwand, E = Rennen.Eistunnel, w = W.raum(tu, s, D), H = D.halb + W.WEITER * w, K = D.kaempfer * D.hoch + 0.9 * w;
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
    l = D[key + 'L'] = v[v.length - 1] / 2;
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
    var l = (D && D.gemalt.licht || W.GRUND) + 0.55 * Math.exp(-d * d / 50) + 0.35 * W.raum(tu, s, D);
    return Math.min(1, l + 0.6 * Math.max(0, 1 - s / 14) + 0.7 * Math.max(0, 1 - (tu.laenge - s) / 22));
  },

  mitte: function (a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; },

  flaeche: function (Z, m, p1, p2, q1, q2, u0, u1, v0, v1, rand) {      // rand: genauer Umriss, wenn mehrere Felder zusammengefasst sind. Viereck p1 p2 (vorn), q1 q2 (hinten) mit dem Muster fuellen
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
    ctx.beginPath();
    if (rand) rand.forEach(function (c, i) { if (i) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]); });
    else { ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q1[0], q1[1]); }
    ctx.closePath();
    ctx.save();
    ctx.transform(ax, ay, bx, by, mx - ax * U - bx * V, my - ay * U - by * V);
    ctx.fillStyle = m.fuellung; ctx.fill();
    ctx.restore();
  },

  // Dieselbe Flaeche in kleinen Stuecken (laengs und hoch geteilt): nah am Auto entstehen sonst Stufen in den Linien des Bildes
  fein: function (Z, m, p1, p2, q1, q2, u0, u1, v0, v1, w0, w1, quer) {
    var W = Rennen.Tunnelwand, n = Math.max(1, Math.min(8, Math.ceil(Math.log(w0 / w1) / 0.05))), l, h, a = 0, b;
    for (l = 1; l <= n; l++, a = b) {
      b = l === n ? 1 : (w0 - 1 / ((1 - l / n) / w0 + l / n / w1)) / (w0 - w1);
      var a1 = W.mitte(p1, q1, a), a2 = W.mitte(p2, q2, a), b1 = W.mitte(p1, q1, b), b2 = W.mitte(p2, q2, b), ua = u0 + (u1 - u0) * (l - 1) / n, ub = u0 + (u1 - u0) * l / n;
      for (h = 0; h < quer; h++) W.flaeche(Z, m, W.mitte(a1, a2, h / quer), W.mitte(a1, a2, (h + 1) / quer), W.mitte(b1, b2, h / quer), W.mitte(b1, b2, (h + 1) / quer), ua, ub, v0 + (v1 - v0) * h / quer, v0 + (v1 - v0) * (h + 1) / quer);
    }
  },

  // Waende einer Scheibe. Gibt die beiden Querschnitte zurueck (fuer die Wandbilder)
  zeichne: function (Z, v, a, b, P, Q, nebel) {
    var W = Rennen.Tunnelwand, D = Z.daten.tunnel, G = D.gemalt, ctx = Z.ctx, t = v.teil(a), tu = t.tunnel, s0 = t.index - tu.von, s1 = s0 + b - a;
    var p = W.ring(D, tu, s0), q = W.ring(D, tu, s1), n = p.length, i, w0 = W.raum(tu, s0, D), w1 = W.raum(tu, s1, D), gross = w0 === 1 && w1 === 1;
    function X(R, c) { return [R.x + c[0] * R.w, R.y - c[1] * R.w]; }
    var pp = p.map(function (c) { return X(P, c); }), qq = q.map(function (c) { return X(Q, c); });
    var hoehen = W.hoehen(D, gross), laenge = gross ? G.kammerLaenge : G.laenge;
    var u0 = s0 / laenge, u1 = (s1 + 14 * Math.abs(w1 - w0)) / laenge;       // Stirnwand am Raum: Bild nicht verzerren
    var hochPx = (P.w + Q.w) / 2 * (gross ? 4.6 : 3.5), langPx = Math.max(Math.abs(pp[1][0] - qq[1][0]), Math.abs(pp[1][1] - qq[1][1]), 1) / (u1 - u0);
    var stufeH = hochPx > 500 ? 0 : hochPx > 250 ? 1 : hochPx > 120 ? 2 : 3, stufeL = 0;
    // in Kurven zaehlt die Wand, die man laenger sieht, sonst verschwimmt die Aussenseite
    if (G.kurveScharf) langPx = Math.max(langPx, Math.max(Math.abs(pp[n - 2][0] - qq[n - 2][0]), Math.abs(pp[n - 2][1] - qq[n - 2][1])) / (u1 - u0));
    while (stufeL < 5 && (2048 >> stufeL) > langPx * 1.6) stufeL++;
    var stirn = G.mosaik && w0 !== w1;                       // Stirnwand am grossen Raum: auch gefliest, in voller Schaerfe
    if (stirn) { u1 = u0 + W.WEITER / (laenge * Z.strecke.segLaenge / Rennen.Technik.strassenBreite); stufeL = P.w > 300 ? 0 : P.w > 120 ? 1 : 2; }
    var m = W.muster(Z, gross ? G.kammer : G.wand, stufeL, stufeH), boden = W.muster(Z, G.wand, stufeL, stufeH);
    ctx.beginPath();
    pp.forEach(function (c, j) { if (j) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]); });
    for (i = n - 1; i >= 0; i--) ctx.lineTo(qq[i][0], qq[i][1]);
    ctx.closePath(); ctx.fillStyle = (G.grund || ['#8a6038', '#6b4a2e'])[gross ? 1 : 0]; ctx.fill();       // Untergrund: keine feinen Fugen
    var nah = G.aufWand && P.w > (G.feinAb || 260) && P.w > Q.w;
    var je = !nah && P.w < 200 && !(gross && P.w > 90) && (n - 1) % 6 === 0 ? 3 : 1;                  // in der Ferne drei Felder in einem Zug: ein Drittel der Arbeit
    if (m) for (i = 0; i < n - 1; i += je) {
      var va = hoehen[i], vb = hoehen[i + je];
      if (va >= 0.999) { va = 2 - va; vb = 2 - vb; }
      var ver = i >= (n - 1) / 2 && !gross ? G.versatz || 0 : 0;               // rechts versetzt, damit die Haelften nicht gespiegelt wirken
      va = Math.min(va, 1); vb = Math.min(vb, 1);
      if (stirn) {                                               // schraege Felder: fein geteilt, sonst laeuft das Muster ueber den Bildrand
        for (var st = 0; st < 10; st++)
          W.flaeche(Z, m, W.mitte(pp[i], qq[i], st / 10), W.mitte(pp[i + je], qq[i + je], st / 10), W.mitte(pp[i], qq[i], (st + 1) / 10), W.mitte(pp[i + je], qq[i + je], (st + 1) / 10),
            u0 + (u1 - u0) * st / 10, u0 + (u1 - u0) * (st + 1) / 10, 0.02 + 0.96 * va, 0.02 + 0.96 * vb);
      } else if (gross && P.w > 90) {                                   // gerade Baender im Raum: feiner geteilt, sonst entstehen Stufen
        for (var h = 0; h < 3; h++)
          W.flaeche(Z, m, W.mitte(pp[i], pp[i + 1], h / 3), W.mitte(pp[i], pp[i + 1], (h + 1) / 3), W.mitte(qq[i], qq[i + 1], h / 3), W.mitte(qq[i], qq[i + 1], (h + 1) / 3),
            u0, u1, va + (vb - va) * h / 3, va + (vb - va) * (h + 1) / 3);
      } else if (nah) W.fein(Z, m, pp[i], pp[i + 1], qq[i], qq[i + 1], u0 + ver, u1 + ver, va, vb, P.w, Q.w, P.w > 700 ? 2 : 1);
      else W.flaeche(Z, m, pp[i], pp[i + je], qq[i], qq[i + je], u0 + ver, u1 + ver, va, vb, je > 1 ? pp.slice(i, i + je + 1).concat(qq.slice(i, i + je + 1).reverse()) : null);
    }
    if (boden) for (i = -1; i <= 1; i += 2) {                                         // Felsboden neben der Fahrbahn
      var rand = i < 0 ? 0 : n - 1;
      if (nah) W.fein(Z, boden, [P.x + i * 1.06 * P.w, P.y], pp[rand], [Q.x + i * 1.06 * Q.w, Q.y], qq[rand], u0 + 0.3, u0 + 0.3 + (s1 - s0) / G.laenge, 0.62, 0.38, P.w, Q.w, 1);
      else W.flaeche(Z, boden, [P.x + i * 1.06 * P.w, P.y], pp[rand], [Q.x + i * 1.06 * Q.w, Q.y], qq[rand], u0 + 0.3, u0 + 0.3 + (s1 - s0) / G.laenge, 0.62, 0.38);
    }
    if (G.aufWand && !w0 && !w1) W.aufWand(Z, tu, s0, s1, P, Q, pp, qq, hoehen);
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

  // Bilder auf der Wand (Feld "aufWand"): Sie liegen in den Wandflaechen selbst, folgen also der Woelbung und laufen mit dem Fels nach hinten.
  // In der Laenge sind sie gestreckt, weil man sie beim Fahren schraeg von der Seite sieht. Schatten und Lampenlicht kommen danach darueber.
  STRECKUNG: 2.6, BILD_LANG: 74, BILD_HOCH: 1.85, BILD_UNTEN: 0.12,
  wandbilder: function (Z, tu) {
    var M = Z.wandbilder;
    if (!M || M.strecke !== Z.strecke || M.ctx !== Z.ctx) M = Z.wandbilder = { strecke: Z.strecke, ctx: Z.ctx, je: {} };
    if (M.je[tu.von]) return M.je[tu.von];
    var W = Rennen.Tunnelwand, E = Rennen.Eistunnel, D = Z.daten.tunnel, F = Z.strecke.segLaenge / Rennen.Technik.strassenBreite, fehlt = false;
    var out = E.szenenVon(Z.strecke, tu).map(function (sz) {
      var o = E.motive(D)[sz.art], bild = Rennen.Bilder.holen(E.pfad(D, sz.art));
      if (!bild) { fehlt = true; return null; }
      var MO = D.gemalt.mosaik, hochB = MO ? MO.hoch : o.wandHoch || W.BILD_HOCH;
      var lang = Math.min(W.BILD_LANG, Math.max(MO || o.wandHoch ? 0 : 46, hochB * bild.naturalWidth / bild.naturalHeight * (o.streckung || W.STRECKUNG) / F));
      var mitte = Math.max(lang / 2 + 4, Math.min(tu.laenge - lang / 2 - 4, sz.seg - tu.von));
      var f = { von: mitte - lang / 2, bis: mitte + lang / 2, seite: sz.seite, unten: MO ? MO.unten : o.wandHoch ? o.wandUnten || 0 : W.BILD_UNTEN, hoch: hochB, dreh: (sz.seite > 0) !== !!sz.spiegel, tief: o.tief };
      f.m = W.malen(Z, bild, f);
      return f;
    }).filter(Boolean);
    if (!fehlt) M.je[tu.von] = out;
    return out;
  },

  // Ein Motiv mit genau dem Fels, auf dem es liegt: Risse und Koernung gehen durch die Farbe hindurch. Einmal gezeichnet und gemerkt
  malen: function (Z, bild, f) {
    var W = Rennen.Tunnelwand, D = Z.daten.tunnel, G = D.gemalt, fels = Rennen.Bilder.holen(G.wand), B = 1024, H = 512, L = (W.hoehen(D, false), D._vGangL);
    function neu() { var c = document.createElement('canvas'); c.width = B; c.height = H; return c; }
    var c = neu(), x = c.getContext('2d'), s = neu(), y = s.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.save(); if (f.dreh) { x.translate(B, 0); x.scale(-1, 1); }
    if (G.mosaik) { x.drawImage(bild, 0, 0, B, H); x.restore(); return { bild: c, w: B, h: H, fuellung: Z.ctx.createPattern(c, 'repeat') }; }      // Mosaik: ist schon Teil der Wand
    if (G.eingelassen) {                                           // Erdloecher: Raender laufen im Bild selbst weich in die Wand aus
      x.drawImage(bild, 0, 0, B, H); x.restore();
      if (f.tief && fels) {                                        // im Eis eingefroren: die Eisadern der Wand laufen vor dem Tier weiter
        W.felsHinter(y, fels, f, G, L, B, H);
        x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.1; x.drawImage(s, 0, 0); x.globalAlpha = 1;
        y.globalCompositeOperation = 'multiply'; y.drawImage(s, 0, 0); y.drawImage(s, 0, 0);
        y.globalCompositeOperation = 'destination-in'; y.drawImage(c, 0, 0);
        x.globalCompositeOperation = 'screen'; x.globalAlpha = 0.5; x.drawImage(s, 0, 0); x.globalAlpha = 1;
      }
      return { bild: c, w: B, h: H, fuellung: Z.ctx.createPattern(c, 'repeat') };
    }
    x.drawImage(bild, B * 0.02, H * 0.02, B * 0.96, H * 0.96); x.restore();
    if (fels) {
      W.felsHinter(y, fels, f, G, L, B, H);
      y.globalCompositeOperation = 'color-dodge'; y.fillStyle = 'rgb(158,158,158)'; y.fillRect(0, 0, B, H);        // heller: nur Risse und Koernung sollen die Farbe abdunkeln
      y.globalCompositeOperation = 'destination-in'; y.drawImage(c, 0, 0);
      x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.1; x.fillStyle = D.farben.wand[3]; x.fillRect(0, 0, B, H); x.globalAlpha = 1;      // Farbe etwas matter
      x.globalCompositeOperation = 'multiply'; x.drawImage(s, 0, 0);
    }
    return { bild: c, w: B, h: H, fuellung: Z.ctx.createPattern(c, 'repeat') };
  },

  // Der Ausschnitt der Wand, auf dem ein Bild liegt
  felsHinter: function (y, fels, f, G, L, B, H) {
    var jeSeg = B / (f.bis - f.von), breit = G.laenge * jeSeg, hoch = L / f.hoch * H, oben = H - hoch + f.unten / f.hoch * H, i;
    var ab = -(((f.von / G.laenge + (f.seite > 0 ? G.versatz || 0 : 0)) % 1) * breit);
    for (i = ab; i < B; i += breit) y.drawImage(fels, i, oben, breit + 1, hoch);
  },

  aufWand: function (Z, tu, s0, s1, P, Q, pp, qq, hoehen) {
    var W = Rennen.Tunnelwand, ctx = Z.ctx, L = Z.daten.tunnel._vGangL, n = pp.length;
    W.wandbilder(Z, tu).forEach(function (o) {
      var a = Math.max(s0, o.von), b = Math.min(s1, o.bis), i, k;
      if (b - a < 0.01) return;
      function anteil(s) { var t = (s - s0) / (s1 - s0), w; if (P.w === Q.w) return t; w = 1 / ((1 - t) / P.w + t / Q.w); return (P.w - w) / (P.w - Q.w); }
      // nah am Auto feiner geteilt (laengs und hoch), sonst entstehen Stufen in den Linien
      var wa = 1 / ((1 - (a - s0) / (s1 - s0)) / P.w + (a - s0) / (s1 - s0) / Q.w), wb = 1 / ((1 - (b - s0) / (s1 - s0)) / P.w + (b - s0) / (s1 - s0) / Q.w);
      var laengs = Math.max(1, Math.min(10, Math.ceil(Math.log(wa / wb) / 0.035 * Math.min(1, wa / 500)))), quer = wa > 700 ? 3 : wa > 300 ? 2 : 1, l, h;
      ctx.globalAlpha = Z.daten.tunnel.gemalt.mosaik || Z.daten.tunnel.gemalt.eingelassen ? 1 : 0.95;
      for (k = 0; k < (n - 1) / 2; k++) {
        i = o.seite < 0 ? k : n - 1 - k;
        var j = o.seite < 0 ? k + 1 : i - 1, va = (hoehen[k] * L - o.unten) / o.hoch, vb = (hoehen[k + 1] * L - o.unten) / o.hoch;
        if (vb <= 0 || va >= 1) continue;
        var c = Math.max(0, -va / (vb - va)), d = Math.min(1, (1 - va) / (vb - va));
        var p1 = W.mitte(pp[i], pp[j], c), p2 = W.mitte(pp[i], pp[j], d), q1 = W.mitte(qq[i], qq[j], c), q2 = W.mitte(qq[i], qq[j], d);
        var v0 = Math.max(0, va), v1 = Math.min(1, vb);
        for (l = 0; l < laengs; l++) {
          var sa = a + (b - a) * l / laengs, sb = a + (b - a) * (l + 1) / laengs, fa = anteil(sa), fb = anteil(sb);
          var a1 = W.mitte(p1, q1, fa), a2 = W.mitte(p2, q2, fa), b1 = W.mitte(p1, q1, fb), b2 = W.mitte(p2, q2, fb);
          for (h = 0; h < quer; h++) W.flaeche(Z, o.m, W.mitte(a1, a2, h / quer), W.mitte(a1, a2, (h + 1) / quer), W.mitte(b1, b2, h / quer), W.mitte(b1, b2, (h + 1) / quer),
            (sa - o.von) / (o.bis - o.von), (sb - o.von) / (o.bis - o.von), v0 + (v1 - v0) * h / quer, v0 + (v1 - v0) * (h + 1) / quer);
        }
      }
      ctx.globalAlpha = 1;
    });
  },

  // Schatten und Lichtkreise einer Scheibe. Wo sich die Helligkeit aendert, wird sie in feine Streifen geteilt (weicher Verlauf).
  // Zwischenstellen: auf dem Bildschirm ist alles linear in 1/z, also in der Breite w.
  schatten: function (Z, tu, s0, s1, P, Q, pp, qq, klar, dunkel) {
    var W = Rennen.Tunnelwand, n = pp.length, D = Z.daten.tunnel, h0 = W.licht(tu, s0, D), h1 = W.licht(tu, s1, D), hm = W.licht(tu, (s0 + s1) / 2, D);
    var teile = Math.max(1, Math.min(5, Math.ceil((Math.abs(h0 - hm) + Math.abs(h1 - hm)) / 0.04))), k, i, t, f, vorn, hinten, l;
    if (P.w < 200 && !D.gemalt.malerei) teile = Math.min(teile, P.w < 60 ? 1 : 2);             // in der Ferne reicht ein grober Verlauf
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
    if (!lampe || staerke < (A.w < 100 ? 0.25 : 0.06)) return;
    var seite = lampe > 0 ? 1 : -1, h = A.y - B.y;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgb(' + Z.daten.tunnel.farben.schein + ')';
    for (k = 0; k < W.KREIS.length; k++) {
      i = seite < 0 ? k : m - 1 - k; j = seite < 0 ? k + 1 : i - 1;
      ctx.globalAlpha = 0.30 * staerke * W.KREIS[k];
      ctx.beginPath(); ctx.moveTo(A.r[i][0], A.r[i][1]); ctx.lineTo(A.r[j][0], A.r[j][1]); ctx.lineTo(B.r[j][0], B.r[j][1]); ctx.lineTo(B.r[i][0], B.r[i][1]); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 0.55 * staerke;
    if (h > 0 && Z.daten.tunnel.gemalt.aufWand) {                 // nur auf dem Boden: sonst liefe der Schein in Stufen ueber den Wandfuss
      var sch = Rennen.Eistunnel.schein(Z), l = Z.wandbilder || (Z.wandbilder = {}), x0 = A.x + (seite * 1.1 - 1.7) * A.w;
      if (l.scheinCtx !== ctx || l.scheinBild !== sch) { l.schein = ctx.createPattern(sch, 'repeat'); l.scheinCtx = ctx; l.scheinBild = sch; }
      ctx.beginPath(); ctx.moveTo(A.r[0][0], A.y); ctx.lineTo(A.r[m - 1][0], A.y); ctx.lineTo(B.r[m - 1][0], B.y); ctx.lineTo(B.r[0][0], B.y); ctx.closePath();
      ctx.save(); ctx.transform(3.4 * A.w / 64, 0, 0, h / 4, x0, B.y - 30 * h / 4); ctx.fillStyle = l.schein; ctx.fill(); ctx.restore();
    } else if (h > 0) ctx.drawImage(Rennen.Eistunnel.schein(Z), 0, 30, 64, 4, A.x + (seite * 1.1 - 1.7) * A.w, B.y, 3.4 * A.w, h);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  },

  // Leuchtschilder als Ausleger (Feld "ausleger" im Tunnel): haengen an einem Arm quer zur Fahrt, ueber der Augenhoehe, also nie vor
  // Hindernissen. aussen: Aussenkante (halbe Strassenbreiten), unten, hoch: Lage und Hoehe des Schilds
  schildBei: function (Z, tu) {
    if (tu.schilder) return tu.schilder;
    var out = tu.schilder = {};
    Rennen.Eistunnel.szenenVon(Z.strecke, tu).forEach(function (o) { out[o.seg - tu.von] = o; });
    return out;
  },
  kasten: function (Z, art) {                                  // das Motiv auf einem dunklen Kasten mit Metallrahmen, einmal gezeichnet
    var E = Rennen.Eistunnel, merk = Z.schildKasten || (Z.schildKasten = {}), bild, c, x, w, h = 400, r = 14;
    if (merk[art]) return merk[art];
    bild = Rennen.Bilder.holen(E.pfad(Z.daten.tunnel, art));
    if (!bild) return null;
    c = document.createElement('canvas'); c.height = h; w = c.width = Math.round((h - 2 * r) * bild.naturalWidth / bild.naturalHeight) + 2 * r;
    x = c.getContext('2d');
    x.fillStyle = '#5d6b86'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a3247'; x.fillRect(4, 4, w - 4, h - 4);
    x.fillStyle = '#0c1020'; x.fillRect(r - 4, r - 4, w - 2 * r + 8, h - 2 * r + 8);
    x.drawImage(bild, r, r, w - 2 * r, h - 2 * r);
    return (merk[art] = c);
  },
  ausleger: function (Z, t, o, R, tiefe, hell) {
    var W = Rennen.Tunnelwand, T = Rennen.Tunnel, D = Z.daten.tunnel, A = D.ausleger, ctx = Z.ctx, k = o.seite, bild = W.kasten(Z, o.art), dick = 0.35;
    if (!bild) return;
    var H = T.punkt(Z, t.p1.kamera, t.p2.kamera, dick, tiefe), h = A.hoch * R.w, w = h * bild.width / bild.height, wq = A.hoch * bild.width / bild.height;
    var xa = R.x + k * A.aussen * R.w, x = k > 0 ? xa - w : xa, y = R.y - (A.unten + A.hoch) * R.w;
    if (w < 3 || x > Z.breite || x + w < 0) return;
    ctx.globalAlpha = hell;
    [0.16, 0.80].forEach(function (f) {                         // zwei Arme zur Wand
      var hy = A.unten + A.hoch * (1 - f), an = R.x + k * (T.breiteBei(D, hy) + 0.02) * R.w, d = Math.max(1, 0.03 * R.w);
      ctx.fillStyle = '#7d8aa3'; ctx.fillRect(Math.min(xa, an), R.y - hy * R.w - d / 2, Math.abs(an - xa), d);
      ctx.fillStyle = '#39435a'; ctx.fillRect(an - (k > 0 ? 1.6 * d : 0), R.y - hy * R.w - 2 * d, 1.6 * d, 4 * d);
    });
    function seitenteil(q, farbe) {                             // Dicke des Kastens: die Seite, die zur Bildmitte zeigt, und die Unterseite
      var a = R.x + k * q * R.w, b = H.x + k * q * H.w;
      Z.polygon(a, R.y - A.unten * R.w, a, y, b, H.y - (A.unten + A.hoch) * H.w, b, H.y - A.unten * H.w, farbe);
    }
    seitenteil(A.aussen - wq, '#1a2136');
    Z.polygon(x, R.y - A.unten * R.w, x + w, R.y - A.unten * R.w, H.x + (x + w - R.x) / R.w * H.w, H.y - A.unten * H.w, H.x + (x - R.x) / R.w * H.w, H.y - A.unten * H.w, '#10152a');
    ctx.drawImage(Rennen.Zeichner.fein(bild, w), x, y, w, h);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * hell;
    ctx.drawImage(Rennen.Eistunnel.schein(Z), x - w * 0.35, y - h * 0.35, w * 1.7, h * 1.7);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  },

  // Kleine Dinge am Fuss der Wand (Feld "amBoden"): nie an einer Lampe, vor einem Wandbild oder wo sie die Sicht stoeren
  amBoden: function (Z, tu, A) {
    if (tu.amBoden) return tu.amBoden;
    var W = Rennen.Tunnelwand, E = Rennen.Eistunnel, out = tu.amBoden = {}, lampen = W.lampen(Z, tu), szenen = E.szenenVon(Z.strecke, tu), s, k, seite, nr = 0, frei;
    for (s = 22; s < tu.laenge - 15; s++) {
      seite = nr % 2 ? 1 : -1; frei = true;
      for (k = -7; k <= 7; k++) if (lampen[s + k]) frei = false;
      if (Z.strecke.teile[tu.von + s].kristallZu & (seite < 0 ? 1 : 2)) frei = false;
      szenen.forEach(function (o) { if (o.seite === seite && Math.abs(o.seg - tu.von - s) < 24) frei = false; });
      if (!frei) continue;
      out[s] = { bild: A.bilder[nr % A.bilder.length], seite: seite, spiegel: E.zahl(tu.von, s) < 0.5 };
      nr++; s += A.alle;
    }
    return out;
  },

  // Lampen und die Saeulen im grossen Raum
  schmuck: function (Z, v, k) {
    var W = Rennen.Tunnelwand, E = Rennen.Eistunnel, T = Rennen.Tunnel, D = Z.daten.tunnel, G = D.gemalt, t = v.teil(k), tu = t.tunnel, s = t.index - tu.von;
    var lampe = W.lampen(Z, tu)[s], w = W.raum(tu, s, D), m = Math.floor(tu.laenge / 2), saeule = w === 1 && Math.abs(s - m) % (G.saeuleAlle || W.SAEULE_ALLE) === 0;
    var schild = D.ausleger && W.schildBei(Z, tu)[s], tier = G.amBoden && !w && !lampe && W.amBoden(Z, tu, G.amBoden)[s];
    if (!lampe && !saeule && !schild && !tier) return;
    var kam = t.p1.kamera;
    if (kam.z <= T.NAH) return;
    var R = T.punkt(Z, kam, kam, 0, v.tiefe), ctx = Z.ctx, i, x, hell = Math.min(1, t.nebel * 1.6);
    if (R.w > Z.breite * 3) return;
    if (saeule) for (i = -1; i <= 1; i += 2) {
      x = R.x + i * (G.saeuleQuer || W.SAEULE_QUER) * R.w;
      E.stueck(Z, Rennen.Bilder.holen(G.saeule), x, R.y, W.SAEULE_HOCH * R.w, true, i > 0, hell);
    }
    if (tier) E.stueck(Z, Rennen.Bilder.holen(tier.bild), R.x + tier.seite * (D.halb - 0.16) * R.w, R.y, G.amBoden.hoch * R.w, true, tier.spiegel, hell);
    if (schild) W.ausleger(Z, t, schild, R, v.tiefe, hell);
    if (!lampe) return;
    var seite = lampe > 0 ? 1 : -1, wand = D.halb + W.WEITER * w, schein = E.schein(Z);
    if (Math.abs(lampe) === 1) {                                                      // kleiner Schein um die Flamme
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * hell;
      ctx.drawImage(schein, R.x + (seite * (wand - 0.32) - 0.4) * R.w, R.y - 0.78 * R.w, 0.8 * R.w, 0.8 * R.w);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (Math.abs(lampe) === 1) E.stueck(Z, Rennen.Bilder.holen(D.kristalle[0]), R.x + seite * (wand - 0.22) * R.w, R.y, 0.46 * R.w, true, seite > 0, 1);
  },

  // Augen gewoehnen sich: hinter der Einfahrt kurz dunkler. Zur Ausfahrt hin wird es ueber HELLER Teilstuecke langsam heller
  // (bei vollem Tempo gut eine Sekunde), am Ausgang am hellsten, danach klingt es ebenso weich ab. index darf Bruchteile haben.
  HELLER: 80, ABKLINGEN: 60,
  blende: function (Z, index) {
    var S = Z.strecke, D = Z.daten.tunnel, i, s, q, a = 0, farbe, W = Rennen.Tunnelwand;
    if (!D || !D.gemalt || !S.tunnel) return;
    for (i = 0; i < S.tunnel.length; i++) {
      s = index - S.tunnel[i].von;
      if (s >= -6 && s < 50) { a = 0.32 * Math.min(1, (s + 6) / 14) * Math.min(1, (50 - s) / 36); farbe = D.farben.dunkel; }
      s -= S.tunnel[i].laenge;
      if (s < -W.HELLER || s >= W.ABKLINGEN) continue;
      q = s < 0 ? 1 + s / W.HELLER : 1 - s / W.ABKLINGEN;
      a = 0.42 * q * q * (3 - 2 * q); farbe = D.farben.ausfahrt;
    }
    if (a <= 0.01) return;
    if (Z.ctx.toenen && Z.ctx.toenen(farbe, a)) return;
    Z.ctx.globalAlpha = a; Z.ctx.fillStyle = farbe; Z.ctx.fillRect(0, 0, Z.breite, Z.hoehe); Z.ctx.globalAlpha = 1;
  }
};
