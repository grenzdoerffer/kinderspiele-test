// Vorschaubilder fuer die Welten-Kacheln auf dem Startbild. Alles wird aus den Daten der Landschaft (landschaft-*.js) gezeichnet:
// Himmel, Sterne, Planet, Sonne, Horizont, Boden, Strasse mit Rand, ein paar Randobjekte und das Auto des Spielers.
// Eine neue Landschaftsdatei bekommt so automatisch eine Kachel, ohne eigene Bilddatei. Nur weiche, flache Formen.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Vorschau = {

  BREITE: 640,
  HOEHE: 400,

  // Himmel (Verlauf), Sterne, Himmelskoerper, Sonne, Lichtstrahlen
  himmel: function (c, L, B, hz) {
    var f = L.farben, g = c.createLinearGradient(0, 0, 0, hz), i, k, x, y, r;
    g.addColorStop(0, f.himmelOben);
    if (f.himmelMitte) g.addColorStop(0.55, f.himmelMitte);
    g.addColorStop(1, f.himmelUnten);
    c.fillStyle = g;
    c.fillRect(0, 0, B, hz + 1);
    if (L.sternenhimmel) {
      c.fillStyle = L.sternenhimmel.farbe;
      c.beginPath();
      for (i = 0; i < 60; i++) {
        x = ((i * 0.6180339 + 0.13) % 1) * B; y = Math.pow((i * 0.7548776 + 0.31) % 1, 1.25) * hz * 0.95; r = 0.8 + ((i * 0.3819) % 1) * 1.6;
        c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832);
      }
      c.fill();
    }
    if (L.strahlen) {
      c.fillStyle = L.strahlenFarbe;
      for (i = 0; i < L.strahlen.length; i++) {
        k = L.strahlen[i];
        c.beginPath();
        c.moveTo((k.x - k.breite / 2) * B, 0); c.lineTo((k.x + k.breite / 2) * B, 0);
        c.lineTo((k.x + k.breite * 1.4 + k.schraeg) * B, hz); c.lineTo((k.x - k.breite * 1.4 + k.schraeg) * B, hz);
        c.closePath(); c.fill();
      }
    }
    if (L.himmelskoerper) for (i = 0; i < L.himmelskoerper.length; i++) Rennen.Zeichner.prototype.himmelskoerper.call(null, c, L.himmelskoerper[i], B, hz);
    if (L.sonne) {
      var so = L.sonne, sx = so.x * B, sy = hz - so.hoehe * this.HOEHE * 1.2, sr = so.radius * this.HOEHE * 0.9;
      c.fillStyle = so.glut; c.beginPath(); c.arc(sx, sy, sr * 2.2, 0, 6.2832); c.fill();
      c.fillStyle = so.rand; c.beginPath(); c.arc(sx, sy, sr * 1.12, 0, 6.2832); c.fill();
      c.fillStyle = so.farbe; c.beginPath(); c.arc(sx, sy, sr, 0, 6.2832); c.fill();
    }
  },

  // Horizontlinien: weiche Huegel oder spitze Berge aus den Wellen der Landschaft
  horizont: function (c, L, B, hz) {
    var e, w, i, x, s, summe, p, h, ebene;
    for (e = 0; e < L.horizont.length; e++) {
      ebene = L.horizont[e];
      h = ebene.hoehe * this.HOEHE * 1.7;
      w = ebene.wellen; summe = 0;
      for (i = 0; i < w.length; i++) summe += w[i][1];
      c.fillStyle = ebene.farbe;
      c.beginPath(); c.moveTo(0, hz + 4);
      for (x = 0; x <= B; x += 3) {
        s = 0;
        for (i = 0; i < w.length; i++) {
          if (ebene.form === 'berge') s += w[i][1] * (1 - 2 * Math.abs(Math.sin(Math.PI * (w[i][0] * x / B + w[i][2]))));
          else s += w[i][1] * Math.sin(2 * Math.PI * (w[i][0] * x / B + w[i][2]));
        }
        p = 0.5 + 0.5 * s / summe;
        if (ebene.form === 'tafel') p = Math.round(p * ebene.stufen) / ebene.stufen;
        c.lineTo(x, hz - h * (0.30 + 0.70 * p));
      }
      c.lineTo(B, hz + 4); c.closePath(); c.fill();
    }
  },

  // Boden in Streifen, Strasse als Trapez zur Mitte hin, Randstreifen und Mittellinie
  boden: function (c, L, B, H, hz) {
    var f = L.farben, i, n = 8, y0, y1, br0 = B * 0.02, br1 = B * 0.40, mitte = B / 2, t0, t1, xa, xb;
    c.fillStyle = f.nebel; c.fillRect(0, hz, B, H - hz);
    for (i = 0; i < n; i++) {                          // Streifen, nach unten breiter
      y0 = hz + (H - hz) * Math.pow(i / n, 1.8); y1 = hz + (H - hz) * Math.pow((i + 1) / n, 1.8);
      c.fillStyle = i % 2 ? f.gras.dunkel : f.gras.hell;
      c.fillRect(0, y0, B, y1 - y0 + 1);
    }
    function halb(t) { return br0 + (br1 - br0) * t; }
    function strasse(farbe, extra) {
      c.fillStyle = farbe;
      c.beginPath();
      c.moveTo(mitte - halb(0) - extra * 0.4, hz); c.lineTo(mitte + halb(0) + extra * 0.4, hz);
      c.lineTo(mitte + halb(1) + extra, H); c.lineTo(mitte - halb(1) - extra, H);
      c.closePath(); c.fill();
    }
    strasse(f.randstein.hell, B * 0.045);
    strasse(f.strasse.hell, 0);
    for (i = 0; i < n; i++) {                          // dunklere Streifen auf der Strasse
      if (i % 2 === 0) continue;
      t0 = Math.pow(i / n, 1.8); t1 = Math.pow((i + 1) / n, 1.8);
      y0 = hz + (H - hz) * t0; y1 = hz + (H - hz) * t1;
      xa = halb(t0); xb = halb(t1);
      c.fillStyle = f.strasse.dunkel;
      c.beginPath(); c.moveTo(mitte - xa, y0); c.lineTo(mitte + xa, y0); c.lineTo(mitte + xb, y1); c.lineTo(mitte - xb, y1); c.closePath(); c.fill();
    }
    c.fillStyle = f.linie;                             // gestrichelte Mittellinie
    for (i = 0; i < n; i += 2) {
      t0 = Math.pow((i + 0.1) / n, 1.8); t1 = Math.pow((i + 0.75) / n, 1.8);
      y0 = hz + (H - hz) * t0; y1 = hz + (H - hz) * t1;
      c.beginPath(); c.moveTo(mitte - 1 - 5 * t0, y0); c.lineTo(mitte + 1 + 5 * t0, y0); c.lineTo(mitte + 1 + 5 * t1, y1); c.lineTo(mitte - 1 - 5 * t1, y1); c.closePath(); c.fill();
    }
  },

  // Zwei bis drei Randobjekte je Seite (aus der Liste "rand" der Landschaft), nach hinten kleiner
  rand: function (c, L, B, H, hz) {
    var bilder = Rennen.Objekte.erzeuge(L.objekte), r = L.rand, i, o, s, x, y, w, h, seite, k, t;
    if (!r.length) return;
    var platz = [[0.10, 1.00], [0.24, 0.62], [0.35, 0.42]];       // [Abstand vom Rand in Bildbreite, Groesse]
    for (k = 0; k < 3; k++) {
      for (seite = -1; seite <= 1; seite += 2) {
        o = r[(k * 2 + (seite < 0 ? 0 : 1)) % r.length];
        s = bilder[o.objekt]; if (!s) continue;
        t = platz[k][1];
        w = B * 0.17 * t * Math.min(1.4, Math.max(0.55, s.breite)); h = w * s.verhaeltnis;
        if (h > H * 0.5 * t + 20) { h = H * 0.5 * t + 20; w = h / s.verhaeltnis; }
        x = seite < 0 ? B * platz[k][0] : B * (1 - platz[k][0]) - w;
        y = hz + (H - hz) * (0.12 + 0.62 * Math.pow(t, 0.6) * (k === 0 ? 1 : 0.9)) - h * 0.1;
        c.drawImage(s.bild, x, y - h, w, h);
      }
    }
  },

  // Auto des Spielers in der Mitte
  auto: function (c, B, H, farbe, L) {
    var F = L && L.fahrzeuge;
    var bild = F && F.kachel && Rennen.Fahrzeuge.mobil(L, farbe, false, true) ||
      Rennen.Objekte.autoBild(Rennen.Autos.FARBEN[farbe], false, Rennen.Autos.ERSATZ_FORM), w = B * (L && L.kachelbild ? 0.25 : 0.30), h = w * bild.height / bild.width;
    if (F && F.kachel && F.weicherSchatten) Rennen.Fahrzeuge.schatten(c, B / 2, H - H * 0.02 - w * 0.04, w * 0.44, w * 0.07);
    c.drawImage(bild, (B - w) / 2, H - h - H * 0.02, w, h);
  },

  // Eine Welt auf die Leinwand zeichnen. farbe: die gewaehlte Farbe.
  welt: function (leinwand, L, farbe) {
    var B = leinwand.width, H = leinwand.height, c = leinwand.getContext('2d'), hz = Math.round(H * 0.48);
    c.clearRect(0, 0, B, H);
    if (L.kachelbild) { this.spielbild(c, L, B, H, farbe); return; }
    var foto = Rennen.Bilder && Rennen.Bilder.holen(L.vorschaubild);
    if (foto) {   // verkleinertes Panorama, unten buendig am Horizont
      var bh = Math.max(hz + 4, B * foto.naturalHeight / foto.naturalWidth), bb = bh * foto.naturalWidth / foto.naturalHeight;
      c.drawImage(foto, (B - bb) / 2, hz + 4 - bh, bb, bh);
    } else {
      this.himmel(c, L, B, hz);
      this.horizont(c, L, B, hz);
    }
    if (L.hochstrasse) this.hochstrasse(c, L, B, H, hz);
    else { this.boden(c, L, B, H, hz); this.rand(c, L, B, H, hz); if (L.wand) this.waende(c, B, H, hz); }
    this.auto(c, B, H, farbe, L);
  },

  // Echtes Spielbild mit dem Fahrzeug in der gewaehlten Farbe. Bis es geladen ist: nur eine ruhige Flaeche in den Farben der Welt.
  spielbild: function (c, L, B, H, farbe) {
    var foto = Rennen.Bilder.holen(L.kachelbild), f = L.farben, g;
    if (foto) {
      c.drawImage(foto, 0, 0, B, H);
      if (Rennen.Fahrzeuge.mobil(L, farbe, false, true)) this.auto(c, B, H, farbe, L);
      return;
    }
    g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, f.himmelOben); g.addColorStop(0.5, f.himmelUnten); g.addColorStop(0.62, f.gras.hell); g.addColorStop(1, f.gras.dunkel);
    c.fillStyle = g; c.fillRect(0, 0, B, H);
  },

  // Waende zu beiden Seiten der Strasse (Bergpass): links Fels, rechts Mauer
  waende: function (c, B, H, hz) {
    function flaeche(farbe, punkte) {
      var i;
      c.fillStyle = farbe; c.beginPath();
      for (i = 0; i < punkte.length; i++) c.lineTo(punkte[i][0] * B, punkte[i][1] * H);
      c.closePath(); c.fill();
    }
    var h = hz / H;
    flaeche('#77736e', [[0, 0.06], [0.14, 0.14], [0.27, 0.30], [0.47, h - 0.05], [0.47, h], [0.07, 1], [0, 1]]);
    flaeche('#c07f45', [[0.04, 0.2], [0.09, 0.16], [0.16, 0.62], [0.10, 0.75]]);
    flaeche('#5b5855', [[0.17, 0.3], [0.22, 0.25], [0.27, 0.55], [0.22, 0.62]]);
    flaeche('#9d8a6a', [[1, 0.22], [0.75, 0.33], [0.53, h - 0.04], [0.53, h], [0.93, 1], [1, 1]]);
    c.strokeStyle = '#6f604a'; c.lineWidth = 3;
    var i, t;
    for (i = 1; i < 5; i++) {
      t = i / 5;
      c.beginPath(); c.moveTo(B, H * (0.22 + 0.78 * t)); c.lineTo(B * 0.53, H * (h - 0.04 + 0.04 * t)); c.stroke();
    }
  },

  // Hochstrasse: Blick in die Tiefe, Tuerme an beiden Seiten, Fahrbahn mit Leitplanken
  hochstrasse: function (c, L, B, H, hz) {
    var f = L.farben, mitte = B / 2, i, o, b, w, h, foto = Rennen.Bilder && Rennen.Bilder.holen(L.tiefe);
    c.fillStyle = '#111732'; c.fillRect(0, hz + 4, B, H - hz);
    if (foto) c.drawImage(foto, 0, hz + 4, B, H - hz - 4);
    var tuerme = [['turmGlas', 0.20, 0.13, 0.80], ['turmRing', 0.74, 0.14, 0.82], ['turmDreh', 0.02, 0.19, 0.98], ['turmStufen', 0.80, 0.22, 0.96]];
    for (i = 0; i < tuerme.length; i++) {
      o = tuerme[i]; b = Rennen.Bilder && Rennen.Bilder.holen(L.objekte[o[0]].bild);
      if (!b) continue;
      w = B * o[2]; h = w * b.naturalHeight / b.naturalWidth;
      c.drawImage(b, B * o[1], H * o[3] - h, w, h);
    }
    function halb(t, k) { return (B * 0.02 + B * 0.34 * t) * k; }
    function flaeche(k, farbe) {
      c.fillStyle = farbe; c.beginPath();
      c.moveTo(mitte - halb(0, k), hz + 2); c.lineTo(mitte + halb(0, k), hz + 2); c.lineTo(mitte + halb(1, k), H); c.lineTo(mitte - halb(1, k), H);
      c.closePath(); c.fill();
    }
    flaeche(L.hochstrasse.planke, L.hochstrasse.streifen.hell);
    flaeche(1.04, f.randstein.hell);
    flaeche(1, f.strasse.hell);
    for (i = -1; i <= 1; i += 2) {
      c.strokeStyle = L.hochstrasse.lichter[i < 0 ? 0 : 1]; c.lineWidth = 4; c.beginPath();
      c.moveTo(mitte + i * halb(0, L.hochstrasse.planke), hz); c.lineTo(mitte + i * halb(1, L.hochstrasse.planke), H - 22); c.stroke();
    }
    c.strokeStyle = f.linie; c.lineWidth = 3; c.setLineDash([14, 14]); c.beginPath(); c.moveTo(mitte, hz + 8); c.lineTo(mitte, H); c.stroke(); c.setLineDash([]);
  },

  // Die Kachel "Zufall": weicher Verlauf mit einem Wuerfel
  zufall: function (leinwand) {
    var B = leinwand.width, H = leinwand.height, c = leinwand.getContext('2d'), g, s = H * 0.46, x = B / 2 - s / 2, y = H / 2 - s / 2 - 6, i, p;
    g = c.createLinearGradient(0, 0, B, H);
    g.addColorStop(0, '#3d4fa0'); g.addColorStop(1, '#6a3d8f');
    c.fillStyle = g; c.fillRect(0, 0, B, H);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.beginPath(); c.arc(B * 0.2, H * 0.25, H * 0.22, 0, 6.2832); c.arc(B * 0.82, H * 0.78, H * 0.28, 0, 6.2832); c.fill();
    c.save();
    c.translate(B / 2, H / 2 - 6); c.rotate(-0.14); c.translate(-B / 2, -(H / 2 - 6));
    c.fillStyle = 'rgba(0,0,0,0.25)'; Rennen.Objekte.rundRechteck(c, x + 6, y + 12, s, s, s * 0.22); c.fill();
    c.fillStyle = '#ffffff'; Rennen.Objekte.rundRechteck(c, x, y, s, s, s * 0.22); c.fill();
    c.fillStyle = '#3d4fa0';
    p = [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]];
    for (i = 0; i < p.length; i++) { c.beginPath(); c.arc(x + s * p[i][0], y + s * p[i][1], s * 0.085, 0, 6.2832); c.fill(); }
    c.restore();
  }
};
