// Zeichnen: Himmel, Huegelketten, Strasse aus Teilstuecken, Randobjekte und das Auto von hinten.
// Das Zeichenverfahren (Teilstuecke von hinten nach vorne, Huegel verdecken die Strasse
// dahinter) stammt aus "javascript-racer" von Jake Gordon
// (https://github.com/jakesgordon/javascript-racer, MIT-Lizenz). Der Code ist neu
// geschrieben, alle Bilder sind selbst gezeichnet. Lizenztext: siehe LIZENZEN.md im Hauptordner.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Zeichner = function (leinwand, strecke) {
  this.leinwand = leinwand;
  this.ctx = leinwand.getContext('2d');
  this.strecke = strecke;
  this.daten = strecke.daten;
  this.objekte = Rennen.Objekte.erzeuge(strecke.daten.objekte);
  this.breite = 0;
  this.hoehe = 0;
  this.ebenen = [];
  this.himmelBild = null;
  this.wolkenBild = null;
};

Rennen.Zeichner.prototype.groesse = function (breite, hoehe) {
  this.breite = breite;
  this.hoehe = hoehe;
  this.leinwand.width = breite;
  this.leinwand.height = hoehe;
  this.baueHintergrund();
};

// ---------------------------------------------------------------------------
// Hintergrund (einmal vorbereitet, dann nur noch verschoben)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.neueFlaeche = function (b, h) {
  var c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  return c;
};

Rennen.Zeichner.prototype.baueHintergrund = function () {
  var B = this.breite, H = this.hoehe, f = this.daten.farben;
  var horizont = Math.round(H / 2);

  // Himmel: Verlauf bis zum Horizont, darunter Dunst
  this.himmelBild = this.neueFlaeche(B, H);
  var c = this.himmelBild.getContext('2d');
  var v = c.createLinearGradient(0, 0, 0, horizont);
  v.addColorStop(0, f.himmelOben);
  v.addColorStop(1, f.himmelUnten);
  c.fillStyle = v;
  c.fillRect(0, 0, B, horizont + 1);
  c.fillStyle = f.nebel;
  c.fillRect(0, horizont, B, H - horizont);

  // Wolken (ein Streifen, der sich nahtlos wiederholt)
  var wh = Math.round(H * 0.30);
  this.wolkenBild = this.neueFlaeche(B, wh);
  c = this.wolkenBild.getContext('2d');
  var wolken = [[0.10, 0.45, 0.9], [0.32, 0.22, 0.7], [0.55, 0.55, 1.0], [0.78, 0.30, 0.8], [0.93, 0.62, 0.6]];
  var n, k, dx;
  c.fillStyle = f.wolke;
  c.globalAlpha = 0.85;
  for (n = 0; n < wolken.length; n++) {
    k = wolken[n];
    for (dx = -B; dx <= B; dx += B) this.wolke(c, k[0] * B + dx, k[1] * wh, B * 0.075 * k[2]);
  }
  c.globalAlpha = 1;

  // Huegelketten
  this.ebenen = [];
  var e, hp, cx, x, s, t, i, w, summe, profil, ey, g;
  for (e = 0; e < this.daten.horizont.length; e++) {
    hp = Math.round(this.daten.horizont[e].hoehe * H);
    cx = this.neueFlaeche(B, hp + 6);
    c = cx.getContext('2d');
    w = this.daten.horizont[e].wellen;
    summe = 0;
    for (i = 0; i < w.length; i++) summe += w[i][1];
    c.fillStyle = this.daten.horizont[e].farbe;
    c.beginPath();
    c.moveTo(0, hp + 6);
    for (x = 0; x <= B; x += 2) {
      s = 0;
      for (i = 0; i < w.length; i++)
        s += w[i][1] * Math.sin(2 * Math.PI * (w[i][0] * x / B + w[i][2]));
      profil = 0.5 + 0.5 * s / summe;         // 0 bis 1
      ey = hp - hp * (0.30 + 0.70 * profil);  // Oberkante
      c.lineTo(x, ey);
    }
    c.lineTo(B, hp + 6);
    c.closePath();
    c.fill();
    // zum Fuss hin im Dunst verschwinden
    c.globalCompositeOperation = 'source-atop';
    g = c.createLinearGradient(0, 0, 0, hp + 6);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, f.nebel);
    c.fillStyle = g;
    c.fillRect(0, 0, B, hp + 6);
    c.globalCompositeOperation = 'source-over';
    this.ebenen.push({ bild: cx, hoehe: hp + 6 });
  }
};

Rennen.Zeichner.prototype.wolke = function (c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.arc(x + r * 1.1, y + r * 0.15, r * 0.85, 0, Math.PI * 2);
  c.arc(x - r * 1.1, y + r * 0.2, r * 0.75, 0, Math.PI * 2);
  c.arc(x + r * 0.4, y - r * 0.45, r * 0.7, 0, Math.PI * 2);
  c.fill();
};

Rennen.Zeichner.prototype.zeichneHintergrund = function (z) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe;
  var horizont = Math.round(H / 2);
  var n, e, off;
  ctx.drawImage(this.himmelBild, 0, 0);
  // Wolken
  off = Math.floor(z.himmel * B);
  ctx.drawImage(this.wolkenBild, -off, Math.round(H * 0.04));
  ctx.drawImage(this.wolkenBild, B - off, Math.round(H * 0.04));
  // Huegel
  for (n = 0; n < this.ebenen.length; n++) {
    e = this.ebenen[n];
    off = Math.floor(z.huegel[n] * B);
    ctx.drawImage(e.bild, -off, horizont + 3 - e.hoehe);
    ctx.drawImage(e.bild, B - off, horizont + 3 - e.hoehe);
  }
};

// ---------------------------------------------------------------------------
// Strasse
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.polygon = function (x1, y1, x2, y2, x3, y3, x4, y4, farbe) {
  var ctx = this.ctx;
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
};

Rennen.Zeichner.prototype.teilstueck = function (x1, y1, w1, x2, y2, w2, teil) {
  var ctx = this.ctx, f = this.daten.farben, B = this.breite;
  var spuren = Rennen.Technik.spuren;
  var hell = teil.hell;
  var r1 = w1 / Math.max(6, 2 * spuren), r2 = w2 / Math.max(6, 2 * spuren);

  ctx.fillStyle = hell ? f.gras.hell : f.gras.dunkel;
  ctx.fillRect(0, y2, B, y1 - y2);

  // Randstein (breiter, die Strasse wird darueber gelegt)
  this.polygon(x1 - w1 - r1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 - w2 - r2, y2,
    hell ? f.randstein.hell : f.randstein.dunkel);
  this.polygon(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2,
    hell ? f.strasse.hell : f.strasse.dunkel);

  // gestrichelte Spurlinien
  var l1, l2, lx1, lx2, sp, sb1, sb2;
  if (hell) {
    sb1 = w1 * 2 / spuren;
    sb2 = w2 * 2 / spuren;
    l1 = w1 / Math.max(32, 8 * spuren);
    l2 = w2 / Math.max(32, 8 * spuren);
    lx1 = x1 - w1 + sb1;
    lx2 = x2 - w2 + sb2;
    for (sp = 1; sp < spuren; sp++, lx1 += sb1, lx2 += sb2)
      this.polygon(lx1 - l1 / 2, y1, lx1 + l1 / 2, y1, lx2 + l2 / 2, y2, lx2 - l2 / 2, y2, f.linie);
  }

  // Ziellinie: Schachbrett
  if (teil.ziel) {
    var zellen = 12, q, a1, a2, b1, b2;
    for (q = 0; q < zellen; q++) {
      if (((q + teil.index) & 1) === 0) continue;
      a1 = x1 - w1 + (2 * w1) * q / zellen;
      b1 = x1 - w1 + (2 * w1) * (q + 1) / zellen;
      a2 = x2 - w2 + (2 * w2) * q / zellen;
      b2 = x2 - w2 + (2 * w2) * (q + 1) / zellen;
      this.polygon(a1, y1, b1, y1, b2, y2, a2, y2, f.ziel.dunkel);
    }
    for (q = 0; q < zellen; q++) {
      if (((q + teil.index) & 1) !== 0) continue;
      a1 = x1 - w1 + (2 * w1) * q / zellen;
      b1 = x1 - w1 + (2 * w1) * (q + 1) / zellen;
      a2 = x2 - w2 + (2 * w2) * q / zellen;
      b2 = x2 - w2 + (2 * w2) * (q + 1) / zellen;
      this.polygon(a1, y1, b1, y1, b2, y2, a2, y2, f.ziel.hell);
    }
  }

  // Dunst in der Ferne
  if (teil.nebel < 0.995) {
    ctx.globalAlpha = 1 - teil.nebel;
    ctx.fillStyle = f.nebel;
    ctx.fillRect(0, y2, B, y1 - y2);
    ctx.globalAlpha = 1;
  }
};

// ---------------------------------------------------------------------------
// Ein ganzes Bild
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.zeichne = function (z) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe;
  var T = Rennen.Technik, W = Rennen.Werkzeug, S = this.strecke, teile = S.teile;
  var basis = Rennen.Strecke.finde(S, z.position);
  var basisAnteil = W.restAnteil(z.position, T.segmentLaenge);
  var autoTeil = Rennen.Strecke.finde(S, z.position + T.autoZ);
  var autoAnteil = W.restAnteil(z.position + T.autoZ, T.segmentLaenge);
  var autoY = W.mische(autoTeil.p1.welt.y, autoTeil.p2.welt.y, autoAnteil);
  var maxY = H;
  var x = 0;
  var dx = -(basis.kurve * basisAnteil);
  var n, i, t, o, s, sx, sy, dw, dh, bx, by, clipH, typ, alpha;

  this.zeichneHintergrund(z);

  for (n = 0; n < T.sichtweite; n++) {
    t = teile[(basis.index + n) % teile.length];
    t.schleife = t.index < basis.index;
    t.nebel = W.nebel(n / T.sichtweite, T.nebelDichte);
    t.hinten = maxY;   // alles unterhalb dieser Linie ist schon von naeheren Teilstuecken verdeckt

    var kz = z.position - (t.schleife ? S.laenge : 0);
    W.projiziere(t.p1, (z.x * T.strassenBreite) - x, autoY + T.kameraHoehe, kz, T.kameraTiefe, B, H, T.strassenBreite);
    W.projiziere(t.p2, (z.x * T.strassenBreite) - x - dx, autoY + T.kameraHoehe, kz, T.kameraTiefe, B, H, T.strassenBreite);

    x += dx;
    dx += t.kurve;

    if (t.p1.kamera.z <= T.kameraTiefe ||       // hinter uns
        t.p2.schirm.y >= t.p1.schirm.y ||       // von hinten gesehen
        t.p2.schirm.y >= maxY)                  // hinter einer Kuppe
      continue;

    this.teilstueck(t.p1.schirm.x, t.p1.schirm.y, t.p1.schirm.w,
                    t.p2.schirm.x, t.p2.schirm.y, t.p2.schirm.w, t);
    maxY = t.p1.schirm.y;
  }

  // Randobjekte und Auto, von hinten nach vorne
  for (n = T.sichtweite - 1; n > 0; n--) {
    t = teile[(basis.index + n) % teile.length];
    if (t.p1.kamera.z > T.kameraTiefe) {
      for (i = 0; i < t.objekte.length; i++) {
        o = t.objekte[i];
        typ = this.objekte[o.name];
        s = t.p1.schirm.scale;
        dw = typ.breite * s * T.strassenBreite * B / 2;
        if (dw < 2) continue;
        dh = dw * typ.verhaeltnis;
        sx = t.p1.schirm.x + (s * o.versatz * T.strassenBreite * B / 2);
        sy = t.p1.schirm.y;
        bx = sx - dw / 2;
        if (bx > B || bx + dw < 0) continue;
        by = sy - dh;
        clipH = Math.max(0, sy - t.hinten);   // Teil, der hinter der Kuppe liegt
        if (clipH >= dh) continue;
        alpha = Math.min(1, t.nebel * 1.8);
        if (alpha < 1) ctx.globalAlpha = alpha;
        ctx.drawImage(typ.bild, 0, 0, typ.bild.width, typ.bild.height * (1 - clipH / dh),
                      bx, by, dw, dh - clipH);
        if (alpha < 1) ctx.globalAlpha = 1;
      }
    }
    if (t === autoTeil) this.zeichneAuto(z, autoTeil, autoAnteil);
  }
};

// ---------------------------------------------------------------------------
// Das Auto von hinten (selbst gezeichnet, glatte Formen)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.rundRechteck = function (x, y, w, h, r) {
  var ctx = this.ctx;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

Rennen.Zeichner.prototype.zeichneAuto = function (z, teil, anteil) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, W = Rennen.Werkzeug;
  var s = T.kameraTiefe / T.autoZ;
  var breitePx = 0.30 * s * T.strassenBreite * B / 2;     // Auto ist 0,3 halbe Strassen breit
  var u = breitePx / 100;
  var kamY = W.mische(teil.p1.kamera.y, teil.p2.kamera.y, anteil);
  var fuss = (H / 2) - (s * kamY * H / 2) - H * 0.03;   // etwas angehoben, damit die Raeder nicht abgeschnitten sind
  var lehnen = z.lenkung * Math.min(1, z.tempo / (T.hoechstTempo * 0.5));
  var wackeln = z.nebenStrasse ? Math.sin(z.zeitGesamt * 45) * 0.03 * Math.min(1, z.tempo / (T.hoechstTempo * 0.3)) : 0;

  ctx.save();
  ctx.translate(B / 2, fuss);
  ctx.scale(u, u);

  // Schatten auf der Strasse
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -2, 62, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(lehnen * 0.045 + wackeln);

  // Raeder
  ctx.fillStyle = '#1f1f24';
  this.rundRechteck(-57, -32, 15, 32, 6); ctx.fill();
  this.rundRechteck(42, -32, 15, 32, 6); ctx.fill();

  // Karosserie unten
  var g = ctx.createLinearGradient(0, -48, 0, -8);
  g.addColorStop(0, '#f0494f');
  g.addColorStop(1, '#c42a31');
  ctx.fillStyle = g;
  this.rundRechteck(-50, -48, 100, 40, 11); ctx.fill();

  // Fahrerhaus (verschiebt sich beim Lenken etwas gegen die Karosserie)
  var vs = -lehnen * 4;
  ctx.fillStyle = '#d3323a';
  ctx.beginPath();
  ctx.moveTo(-38 + vs * 0.4, -44);
  ctx.lineTo(38 + vs * 0.4, -44);
  ctx.lineTo(27 + vs, -74);
  ctx.lineTo(-27 + vs, -74);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#d3323a';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fill();
  // Heckscheibe
  var gs = ctx.createLinearGradient(0, -70, 0, -48);
  gs.addColorStop(0, '#b9dcef');
  gs.addColorStop(1, '#6fa6c9');
  ctx.fillStyle = gs;
  ctx.beginPath();
  ctx.moveTo(-31 + vs * 0.4, -47);
  ctx.lineTo(31 + vs * 0.4, -47);
  ctx.lineTo(22 + vs, -69);
  ctx.lineTo(-22 + vs, -69);
  ctx.closePath();
  ctx.fill();

  // Heckfluegel
  ctx.fillStyle = '#2a2a31';
  this.rundRechteck(-46 + vs, -84, 92, 7, 3.5); ctx.fill();
  ctx.fillRect(-30 + vs * 0.8, -78, 5, 9);
  ctx.fillRect(25 + vs * 0.8, -78, 5, 9);

  // Ruecklichter (heller beim Bremsen)
  if (z.bremst) {
    ctx.fillStyle = 'rgba(255,70,60,0.35)';
    this.rundRechteck(-54, -46, 32, 18, 8); ctx.fill();
    this.rundRechteck(22, -46, 32, 18, 8); ctx.fill();
    ctx.fillStyle = '#ff6a5e';
  } else {
    ctx.fillStyle = '#a3131b';
  }
  this.rundRechteck(-46, -42, 24, 11, 4); ctx.fill();
  this.rundRechteck(22, -42, 24, 11, 4); ctx.fill();

  // Nummernschild und Stossfaenger
  ctx.fillStyle = '#f6f6f6';
  this.rundRechteck(-13, -34, 26, 11, 3); ctx.fill();
  ctx.fillStyle = '#2a2a31';
  this.rundRechteck(-52, -17, 104, 11, 5); ctx.fill();

  ctx.restore();
};
