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
  var alle = {}, name, d = strecke.daten;
  for (name in d.objekte) alle[name] = d.objekte[name];
  for (name in d.hindernisse.arten) alle[name] = d.hindernisse.arten[name];
  alle.stern = d.sterne.art;
  this.objekte = Rennen.Objekte.erzeuge(alle);
  // Autobilder (Form, Farbe, mit oder ohne Bremslicht): werden erst bei Bedarf gezeichnet und gemerkt
  this.autoBilder = {};
  this.eimer = [];
  for (f = 0; f < Rennen.Technik.sichtweite; f++) this.eimer.push([]);
  this.turboRand = null;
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
  // Turbo: farbiger Rand
  var g = this.ctx.createRadialGradient(breite / 2, hoehe / 2, hoehe * 0.35, breite / 2, hoehe / 2, breite * 0.62);
  g.addColorStop(0, 'rgba(90,210,255,0)');
  g.addColorStop(1, 'rgba(90,210,255,0.55)');
  this.turboRand = g;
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

Rennen.Zeichner.prototype.autoBild = function (form, farbe, bremst) {
  var schluessel = form + farbe + (bremst ? 'b' : 'n');
  var b = this.autoBilder[schluessel];
  if (!b) b = this.autoBilder[schluessel] = Rennen.Objekte.autoBild(Rennen.Autos.FARBEN[farbe], bremst, form);
  return b;
};

Rennen.Zeichner.prototype.zeichne = function (z, r) {
  this.spielerAuto = r.auto;
  var ctx = this.ctx, B = this.breite, H = this.hoehe;
  var T = Rennen.Technik, W = Rennen.Werkzeug, S = this.strecke, teile = S.teile;
  var tiefe = T.kameraTiefe * (1 - 0.14 * z.turboAnteil);     // Turbo: weiterer Blickwinkel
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
    W.projiziere(t.p1, (z.x * T.strassenBreite) - x, autoY + T.kameraHoehe, kz, tiefe, B, H, T.strassenBreite);
    W.projiziere(t.p2, (z.x * T.strassenBreite) - x - dx, autoY + T.kameraHoehe, kz, tiefe, B, H, T.strassenBreite);

    x += dx;
    dx += t.kurve;

    if (t.p1.kamera.z <= tiefe ||               // hinter uns
        t.p2.schirm.y >= t.p1.schirm.y ||       // von hinten gesehen
        t.p2.schirm.y >= maxY)                  // hinter einer Kuppe
      continue;

    this.teilstueck(t.p1.schirm.x, t.p1.schirm.y, t.p1.schirm.w,
                    t.p2.schirm.x, t.p2.schirm.y, t.p2.schirm.w, t);
    maxY = t.p1.schirm.y;
  }

  // Gegner nach Teilstueck sortieren
  var eimer = this.eimer, g, relZ, rel, pos;
  for (n = 0; n < eimer.length; n++) eimer[n].length = 0;
  if (r) {
    for (i = 0; i < r.gegner.length; i++) {
      g = r.gegner[i];
      pos = W.schleife(r.strecke.ziellinie * S.segLaenge, g.weg, S.laenge);
      relZ = W.schleife(pos, -z.position, S.laenge);
      rel = (z.position % T.segmentLaenge) + relZ;
      n = Math.floor(rel / T.segmentLaenge);
      if (n >= 1 && n < T.sichtweite) {
        g.zeichenAnteil = (rel % T.segmentLaenge) / T.segmentLaenge;
        eimer[n].push(g);
      }
    }
  }

  var zeit = z.zeitGesamt, lift, wippen;
  // Randobjekte, Hindernisse, Sterne, Autos, von hinten nach vorne
  for (n = T.sichtweite - 1; n > 0; n--) {
    t = teile[(basis.index + n) % teile.length];
    if (t.p1.kamera.z > tiefe) {
      s = t.p1.schirm.scale;
      for (i = 0; i < t.objekte.length; i++) {
        o = t.objekte[i];
        typ = this.objekte[o.name];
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
      // Hindernisse
      for (i = 0; i < t.hindernisse.length; i++) {
        o = t.hindernisse[i];
        typ = this.objekte[o.name];
        dw = typ.breite * s * T.strassenBreite * B / 2;
        if (dw < 2) continue;
        dh = dw * typ.verhaeltnis;
        sx = t.p1.schirm.x + (s * o.x * T.strassenBreite * B / 2);
        sy = t.p1.schirm.y;
        bx = sx - dw / 2;
        if (bx > B || bx + dw < 0) continue;
        clipH = Math.max(0, sy - t.hinten);
        if (clipH >= dh) continue;
        alpha = Math.min(1, t.nebel * 2.2);
        if (alpha < 1) ctx.globalAlpha = alpha;
        ctx.drawImage(typ.bild, 0, 0, typ.bild.width, typ.bild.height * (1 - clipH / dh),
                      bx, sy - dh, dw, dh - clipH);
        if (alpha < 1) ctx.globalAlpha = 1;
      }
      // Sterne (schweben, wippen und glaenzen leicht)
      for (i = 0; i < t.sterne.length; i++) {
        o = t.sterne[i];
        if (z.sterneGeholt[o.id]) continue;
        typ = this.objekte.stern;
        wippen = Math.sin(zeit * 4 + o.id * 0.9);
        dw = typ.breite * s * T.strassenBreite * B / 2 * (1 + 0.08 * wippen);
        if (dw < 2) continue;
        dh = dw;
        lift = (0.10 + 0.025 * wippen) * s * T.strassenBreite * B / 2;
        sx = t.p1.schirm.x + (s * o.x * T.strassenBreite * B / 2);
        sy = t.p1.schirm.y - lift;
        bx = sx - dw / 2;
        if (bx > B || bx + dw < 0) continue;
        clipH = Math.max(0, t.p1.schirm.y - t.hinten);
        if (clipH >= dh + lift) continue;
        alpha = Math.min(1, t.nebel * 2.2);
        if (alpha < 1) ctx.globalAlpha = alpha;
        ctx.drawImage(typ.bild, bx, sy - dh, dw, dh);
        if (alpha < 1) ctx.globalAlpha = 1;
      }
      // Gegnerautos
      for (i = 0; i < eimer[n].length; i++) this.zeichneGegner(eimer[n][i], t, tiefe);
    }
    if (t === autoTeil) this.zeichneAuto(z, autoTeil, autoAnteil, tiefe);
  }

  if (z.turboAnteil > 0.03) this.zeichneTurboRand(z);
};

// ---------------------------------------------------------------------------
// Gegnerauto (fertiges Bild, skaliert)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.zeichneGegner = function (g, t, tiefe) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, W = Rennen.Werkzeug;
  var f = g.zeichenAnteil;
  var s = W.mische(t.p1.schirm.scale, t.p2.schirm.scale, f);
  var sx = W.mische(t.p1.schirm.x, t.p2.schirm.x, f) + s * g.x * T.strassenBreite * B / 2;
  var sy = W.mische(t.p1.schirm.y, t.p2.schirm.y, f);
  var einheit = T.autoBreite * s * T.strassenBreite * B / 2 / 100;     // Pixel je Zeicheneinheit
  if (einheit * 100 < 3) return;
  var angehoben = H * 0.03 * (s / (tiefe / T.autoZ));
  var fuss = sy - angehoben;
  var bild = this.autoBild(g.form, g.farbe, g.bremst);
  var bw = 128 * einheit, bh = 105 * einheit;
  var alpha = Math.min(1, t.nebel * 2.2);
  if (g.unverwundbar > 0 && g.schleudern <= 0 && Math.floor(g.unverwundbar * 10) % 2 === 0) alpha *= 0.55;
  if (alpha < 1) ctx.globalAlpha = alpha;
  var wink = g.drehung;
  var unten = fuss + 5 * einheit;
  var clipH = Math.max(0, unten - t.hinten);
  if (g.rutschen > 0) wink += Math.sin(g.rutschen * 28) * 0.07;
  // Schatten
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(sx, fuss - 2 * einheit, 62 * einheit, 9 * einheit, 0, 0, Math.PI * 2);
  ctx.fill();
  if (wink !== 0) {
    ctx.save();
    ctx.translate(sx, fuss - 35 * einheit);
    ctx.rotate(wink);
    ctx.drawImage(bild, -bw / 2, -(bh - 5 * einheit - 35 * einheit), bw, bh);
    ctx.restore();
  } else if (clipH < bh) {
    ctx.drawImage(bild, 0, 0, bild.width, bild.height * (1 - clipH / bh), sx - bw / 2, unten - bh, bw, bh - clipH);
  }
  if (alpha < 1) ctx.globalAlpha = 1;
};

// ---------------------------------------------------------------------------
// Das Auto des Spielers von hinten (selbst gezeichnet, glatte Formen)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.rundRechteck = function (x, y, w, h, r) {
  Rennen.Objekte.rundRechteck(this.ctx, x, y, w, h, r);
};

Rennen.Zeichner.prototype.zeichneAuto = function (z, teil, anteil, tiefe) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, W = Rennen.Werkzeug;
  var s = tiefe / T.autoZ;
  var breitePx = T.autoBreite * s * T.strassenBreite * B / 2;     // Auto: 21 Prozent der Bildbreite
  var u = breitePx / 100;
  var kamY = W.mische(teil.p1.kamera.y, teil.p2.kamera.y, anteil);
  var fuss = (H / 2) - (s * kamY * H / 2) - H * 0.03;   // etwas angehoben, damit die Raeder nicht abgeschnitten sind
  var lehnen = z.lenkung * Math.min(1, z.tempo / (T.hoechstTempo * 0.5));
  var wackeln = z.nebenStrasse ? Math.sin(z.zeitGesamt * 45) * 0.03 * Math.min(1, z.tempo / (T.hoechstTempo * 0.3)) : 0;
  if (z.rutschen > 0) wackeln += Math.sin(z.rutschen * 28) * 0.07;
  var blinkt = z.unverwundbar > 0 && z.schleudern <= 0 && Math.floor(z.unverwundbar * 10) % 2 === 0;
  var vs = -lehnen * 4;

  ctx.save();
  ctx.translate(B / 2, fuss);
  ctx.scale(u, u);

  // Schatten auf der Strasse
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -2, 62, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (z.drehung !== 0) { ctx.translate(0, -35); ctx.rotate(z.drehung); ctx.translate(0, 35); }
  ctx.rotate(lehnen * 0.045 + wackeln);
  if (blinkt) ctx.globalAlpha = 0.5;

  Rennen.Objekte.auto(ctx, Rennen.Autos.FARBEN[this.spielerAuto.farbe], z.bremst, vs, this.spielerAuto.form);

  // Turbo: Flammen am Heck
  if (z.turboAnteil > 0.05) {
    var k, fx, len, flackern = z.zeitGesamt * 50;
    ctx.globalAlpha = Math.min(1, z.turboAnteil * 1.2);
    for (k = -1; k <= 1; k += 2) {
      fx = k * 30;
      len = 34 + 10 * Math.sin(flackern + k) + 6 * Math.sin(flackern * 1.7);
      ctx.fillStyle = '#ff8a1c';
      ctx.beginPath();
      ctx.moveTo(fx - 10, -14);
      ctx.quadraticCurveTo(fx - 8, -14 + len * 0.6, fx, -14 + len);
      ctx.quadraticCurveTo(fx + 8, -14 + len * 0.6, fx + 10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(fx - 5, -14);
      ctx.quadraticCurveTo(fx - 4, -14 + len * 0.35, fx, -14 + len * 0.6);
      ctx.quadraticCurveTo(fx + 4, -14 + len * 0.35, fx + 5, -14);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
};

// Turbo: leuchtender Rand und Streifen, die von der Mitte nach aussen laufen
Rennen.Zeichner.prototype.zeichneTurboRand = function (z) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, a = z.turboAnteil, i, w, ph, ang, r1, r2, R = Math.sqrt(B * B + H * H) / 2;
  ctx.globalAlpha = a;
  ctx.fillStyle = this.turboRand;
  ctx.fillRect(0, 0, B, H);
  ctx.lineCap = 'round';
  for (i = 0; i < 24; i++) {
    ph = (z.zeitGesamt * 2.2 + i * 0.381) % 1;
    ang = i * 2.399963;               // verteilt die Streifen gleichmaessig rundherum
    r1 = R * (0.42 + 0.58 * ph);
    r2 = R * (0.50 + 0.80 * ph);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - ph * 0.5)).toFixed(2) + ')';
    ctx.lineWidth = 2 + 6 * ph;
    ctx.beginPath();
    ctx.moveTo(B / 2 + Math.cos(ang) * r1 * 1.25, H * 0.5 + Math.sin(ang) * r1 * 0.9);
    ctx.lineTo(B / 2 + Math.cos(ang) * r2 * 1.25, H * 0.5 + Math.sin(ang) * r2 * 0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};
