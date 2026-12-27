// Leben in den Winterbergen: Schneefall mit Tiefe (Feld "schnee" mit tiefe), wanderndes Polarlicht am Himmel (Feld "polarlicht")
// und Rauch aus Schornsteinen mit warmem Lichtschein (Feld "rauch" an einem Randobjekt). Nur Aussehen.
// Alles folgt nur aus Rennzeit und Ort: nichts wird gespeichert, in der Pause steht es still.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Winterleben = {

  // Weicher runder Fleck, einmal gezeichnet (Farbe r,g,b)
  fleck: function (farbe, kern) {
    var M = Rennen.Winterleben, merk = M._fleck || (M._fleck = {}), c, x, g;
    if (merk[farbe]) return merk[farbe];
    c = document.createElement('canvas'); c.width = c.height = 64;
    x = c.getContext('2d'); g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + farbe + ',1)'); g.addColorStop(kern, 'rgba(' + farbe + ',' + (kern > 0.4 ? 0.85 : 0.5) + ')'); g.addColorStop(1, 'rgba(' + farbe + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (merk[farbe] = c);
  },

  // Kleine Flockenbilder: unregelmaessige Bueschel statt runder Punkte
  flocken: function () {
    var M = Rennen.Winterleben, k, n, c, x, f = M.fleck('255,255,255', 0.45), a, r, w;
    if (M._flocken) return M._flocken;
    M._flocken = [];
    for (k = 0; k < 4; k++) {
      c = document.createElement('canvas'); c.width = c.height = 48; x = c.getContext('2d');
      for (n = 0; n < 5; n++) {
        a = n * 2.4 + k * 1.3; r = 5 + ((n * 7 + k * 5) % 6); w = 16 + ((n * 5 + k * 3) % 11);
        x.globalAlpha = 0.75; x.drawImage(f, 24 + Math.cos(a) * r - w / 2, 24 + Math.sin(a) * r - w / 2, w, w);
      }
      M._flocken.push(c);
    }
    return M._flocken;
  },

  // Die Flocken schweben in einem Raum vor der Kamera und kommen beim Fahren entgegen. Ferne sind klein, nahe groesser und weicher.
  schnee: function (Z, z, menge) {
    var M = Rennen.Winterleben, c = Z.daten.schnee, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, bilder = c.staub ? [M.fleck(c.staub, 0.3)] : M.flocken();
    var zeit = z.zeitGesamt || 0, weg = z.position / Rennen.Technik.segmentLaenge * c.fahrt, i, f1, f2, f3, tief, x, y, r, a, nah = c.nah, weit = c.weit, raum = weit - nah;
    var boe = Math.sin(zeit * 0.35) + 0.5 * Math.sin(zeit * 0.83 + 1.7), mitte = H * 0.5, dreh = (z.huegel ? z.huegel[0] : 0) * 14;
    for (i = 0; i < c.tiefe; i++) {
      f1 = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1; f2 = Math.abs(Math.sin(i * 78.233 + 1.7) * 12543.853) % 1; f3 = Math.abs(Math.sin(i * 39.425 + 2.9) * 27183.129) % 1;      // unregelmaessig verteilt, sonst fliegen sie in Reihen
      tief = nah + raum * ((((f1 - (weg + zeit * 0.12) / raum) % 1) + 1) % 1);
      // quer: verteilt ueber die Breite in dieser Tiefe; Wind schiebt alle, jede Flocke taumelt etwas anders
      x = (f2 + dreh + zeit * 0.018 * (1 + f3) + boe * 0.02 + 0.012 * Math.sin(zeit * (0.9 + f3) + i)) % 1; if (x < 0) x += 1;
      y = (f3 + zeit * c.fall * (0.7 + 0.6 * f2) + 0.006 * Math.sin(zeit * 1.7 + i * 2)) % 1;
      x = (x - 0.5) * c.breit / tief; y = (y - 0.56) * c.hoch / tief;
      if (x < -0.55 || x > 0.55) continue;
      y = mitte + y * H;
      if (y < -10 || y > H * 0.9) continue;
      r = Math.min(B, H) * c.groesse * (0.6 + 0.8 * f2) / tief;
      a = Math.min(1, (weit - tief) / (raum * 0.25)) * Math.min(1, (tief - nah) / 0.25) * c.alpha * menge * (tief < 1.1 ? 0.6 : 1);
      if (r < 0.8) { a *= r / 0.8; r = 0.8; }
      if (a < 0.03) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(bilder[i % bilder.length], B / 2 + x * B - r, y - r, 2 * r, 2 * r);
    }
    ctx.globalAlpha = 1;
  },

  // Zwei Vorhaenge aus Licht wandern langsam gegeneinander und werden heller und dunkler
  polarlicht: function (Z, zeit, off, P) {
    var D = Z.daten.polarlicht, bild = Rennen.Bilder.holen(D.bild), ctx = Z.ctx, k, w, h, x, a;
    if (!bild) return;
    ctx.globalCompositeOperation = 'lighter';
    for (k = 0; k < 2; k++) {
      w = P * (k ? 0.5 : 1 / 3) * (1 + 0.02 * Math.sin(zeit * 0.21 + k)); h = Z.hoehe * D.hoch * (k ? 0.85 : 1);
      a = D.alpha * (0.62 + 0.38 * Math.sin(zeit * (k ? 0.31 : 0.23) + k * 2.1));
      x = -((off * 0.6 + zeit * Z.breite * (k ? -0.006 : 0.009)) % w); if (x > 0) x -= w;
      ctx.globalAlpha = Math.max(0, a);
      for (; x < Z.breite; x += w) ctx.drawImage(bild, x, Z.hoehe * D.oben, w + 1, h);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  },

  // Schornstein: Rauchwolken steigen auf, werden groesser und blasser und ziehen mit dem Wind. x, y: Mitte und Boden des Hauses
  // Windmuehlenfluegel (Feld "fluegel"): drehen sich um die Nabe, bei Wind etwas schneller. oben = sichtbarer Teil des Hauses
  fluegel: function (Z, o, F, alpha, x, y, dw, dh, clipH) {
    var bild = Rennen.Bilder.holen(F.bild), ctx = Z.ctx, w = dw * F.weit, s = o.spiegel ? -1 : 1, zeit = Z.zeitBild || 0;
    if (!bild || w < 4) return;
    ctx.save();
    if (clipH > 0) { ctx.beginPath(); ctx.rect(x - w, y - dh - w, 2 * w, dh + w - clipH); ctx.clip(); }      // hinter einer Kuppe
    ctx.globalAlpha = alpha;
    ctx.translate(x + s * dw * (F.x - 0.5), y - dh * (1 - F.y)); ctx.scale(s, 1);
    ctx.rotate(zeit * F.tempo + 0.25 * Math.sin(zeit * 0.5) + Math.abs(o.versatz) * 7);
    bild = Rennen.Zeichner.fein(bild, w);
    ctx.drawImage(bild, -w / 2, -w / 2, w, w);
    ctx.restore();
  },

  rauch: function (Z, o, R, alpha, x, y, dw, dh) {
    if (dw < 26) return;
    var M = Rennen.Winterleben, ctx = Z.ctx, bild = M.fleck('226,232,244', 0.3), schein = M.fleck('255,190,90', 0.3), zeit = Z.zeitBild || 0, n = R.wolken, i, p, r, sx, wind, s = o.spiegel ? -1 : 1;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * (0.20 + 0.03 * Math.sin(zeit * 5 + o.versatz * 9));
    for (i = 0; i < R.fenster.length; i++) { r = dw * R.fenster[i][2]; ctx.drawImage(schein, x + s * dw * (R.fenster[i][0] - 0.5) - r, y - dh * (1 - R.fenster[i][1]) - r, 2 * r, 2 * r); }
    ctx.globalCompositeOperation = 'source-over';
    sx = x + s * dw * (R.x - 0.5); wind = 0.75 + 0.35 * Math.sin(zeit * 0.4);
    for (i = 0; i < n; i++) {
      p = (zeit * 0.16 + i / n + Math.abs(o.versatz)) % 1;
      r = dw * (0.035 + 0.14 * p);
      ctx.globalAlpha = alpha * 0.85 * Math.min(1, p * 9) * (1 - p) * (1 - p * 0.4);
      ctx.drawImage(bild, sx + dw * (0.34 * wind * p * p + 0.02 * Math.sin(p * 11 + i)) - r, y - dh * (1 - R.y) - dw * 0.62 * p - r, 2 * r, 2 * r);
    }
    ctx.globalAlpha = 1;
  }
};
