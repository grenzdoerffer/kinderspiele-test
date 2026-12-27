// Leben am Himmel: Ballons, Gleitschirme, Voegel, Luftschiffe und eine Seilbahn am Horizont (Feld "himmel") und in der Hochstadt
// Fluggleiter, die ueber der Strasse mit- und entgegenfliegen, und Taxis, die sie hoch oben kreuzen (Feld "luftverkehr").
// Nur Aussehen: keine Hindernisse, keine Regeln. Alles folgt nur aus Rennzeit und Ort, in der Pause steht es still.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Himmelsleben = {

  pfade: function (L) {
    var liste = [];
    (L.himmel || []).forEach(function (h) { liste.push(h.bild); });
    if (L.luftverkehr) L.luftverkehr.spuren.concat(L.luftverkehr.quer).forEach(function (s) { liste.push(s.bild); });
    return liste;
  },

  // Bild oder Einzelbild eines Blatts; x = Mitte, y = Mitte, h = Hoehe
  zeige: function (ctx, bild, D, x, y, h, spiegel, dreh, zeit) {
    var S = D.blatt, bw = bild.width, bh = bild.height, qx = 0, qy = 0, w, n;
    if (S) {
      bw /= S.spalten; bh /= Math.ceil(S.bilder / S.spalten);
      n = Math.floor(zeit * S.tempo) % S.bilder; qx = n % S.spalten * bw; qy = Math.floor(n / S.spalten) * bh;
    } else { bild = Rennen.Zeichner.fein(bild, h * bw / bh); }
    w = h * bw / bh;
    if (!S) { bw = bild.width; bh = bild.height; }
    ctx.save(); ctx.translate(x, y);
    if (spiegel) ctx.scale(-1, 1);
    if (dreh) ctx.rotate(dreh);
    ctx.drawImage(bild, qx, qy, bw, bh, -w / 2, -h / 2, w, h);
    ctx.restore();
  },

  // Fest am Panorama: ort = Anteil seiner Breite, hoch und gross = Anteile der Bildhoehe, tempo = Panoramabreiten je Sekunde (minus = nach links)
  horizont: function (Z, zeit, off, breite, horizont) {
    var M = this, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, y0 = horizont || H / 2;
    function ueberall(ort, rand, tun) { for (var x = ((ort % 1) + 1) % 1 * breite - off - breite; x < B + rand; x += breite) if (x > -rand) tun(x); }
    Z.daten.himmel.forEach(function (D, i) {
      var bild = Rennen.Bilder.holen(D.bild), h = D.gross * H, k, r, p;
      if (!bild) return;
      if (D.art === 'seilbahn') {
        var lang = (D.bis[0] - D.von[0]) * breite, hub = (D.bis[1] - D.von[1]) * H;
        ueberall(D.von[0], Math.abs(lang) + h, function (x) {
          var y = y0 - D.von[1] * H, durch = H * 0.02;
          function seil(p) { return y - hub * p + durch * 4 * p * (1 - p); }
          ctx.strokeStyle = 'rgba(40,44,54,0.75)'; ctx.lineWidth = Math.max(1, H * 0.0016);
          for (r = 0; r < 2; r++) { ctx.beginPath(); ctx.moveTo(x, y + r * H * 0.012); ctx.quadraticCurveTo(x + lang / 2, y - hub / 2 + 2 * durch + r * H * 0.012, x + lang, y - hub + r * H * 0.012); ctx.stroke(); }
          for (k = 0; k < D.anzahl; k++) {
            p = (zeit * D.tempo + k / D.anzahl) % 1; r = k % 2; if (r) p = 1 - p;
            ctx.globalAlpha = Math.min(1, p / 0.05, (1 - p) / 0.05);
            M.zeige(ctx, bild, D, x + lang * p, seil(p) + r * H * 0.012 + h * 0.46, h, lang * (r ? -1 : 1) < 0, 0, zeit);
          }
          ctx.globalAlpha = 1;
        });
        return;
      }
      var ort = D.ort + zeit * (D.tempo || 0), hoch = D.hoch + (D.hub || 0) * Math.sin(zeit * 0.21 + i * 1.9), dreh = 0, links = (D.tempo || 0) < 0;
      if (D.art === 'kreisen') {                       // zieht weite Kreise: hin gross, zurueck kleiner
        r = zeit * 0.28 + i * 2.2; ort = D.ort + Math.cos(r) * D.weit; hoch += Math.sin(r) * 0.03; links = Math.sin(r) > 0; h *= 0.85 - 0.15 * Math.sin(r);
      } else if (D.art === 'gleiter') {
        r = zeit * 0.17 + i * 2.7; ort += Math.sin(r) * 0.03; links = Math.cos(r) * 0.0051 + (D.tempo || 0) < 0; dreh = 0.10 * Math.sin(zeit * 0.5 + i);
      } else if (D.art === 'ballon') dreh = 0.02 * Math.sin(zeit * 0.4 + i);
      if (!D.links) links = !links;
      ueberall(ort, h * 3, function (x) { M.zeige(ctx, bild, D, x, y0 - hoch * H, h, links, dreh, zeit + i * 1.3); });
    });
  },

  // je Teilstueck, von hinten nach vorn: Gleiter ueber der Strasse. tempo in Teilstuecken je Sekunde (plus = in Fahrtrichtung), folge = Abstand
  spur: function (Z, t, tiefe, zeit) {
    var V = Z.daten.luftverkehr, M = this, i, S, r, bild, ctx = Z.ctx, p = t.p1.schirm, q = t.p2.schirm, w, x, y, v, a, n, weit;
    if (t.p1.kamera.z <= tiefe || t.tunnel || q.w < 5) return;
    for (i = 0; i < V.spuren.length; i++) {
      S = V.spuren[i];
      r = ((zeit * S.tempo + i * 23 - t.index) % S.folge + S.folge) % S.folge;
      if (r >= 1) continue;
      n = Math.floor((zeit * S.tempo + i * 23 - t.index) / S.folge) & 3;                      // nicht alle gleich hoch
      bild = Rennen.Bilder.holen(S.bild); if (!bild) continue;
      w = p.w + (q.w - p.w) * r;
      x = p.x + (q.x - p.x) * r + S.versatz * w; y = p.y + (q.y - p.y) * r - (S.hoch + 0.22 * n + 0.04 * Math.sin(zeit * 1.3 + i + n)) * w;
      a = w * S.breite * bild.height / bild.width;
      if (y > t.hinten || y + a < 0 || x + w < 0 || x - w > Z.breite) continue;
      ctx.globalAlpha = Math.min(1, t.nebel * 2);
      M.zeige(ctx, bild, S, x, y, a, false, 0, zeit);
      ctx.globalAlpha = 1;
    }
    if (t.index % V.querAlle === 60) {
      S = V.quer[Math.floor(t.index / V.querAlle) % V.quer.length]; bild = Rennen.Bilder.holen(S.bild);
      if (!bild) return;
      n = t.index / V.querAlle % 2 < 1 ? 1 : -1; weit = 9;
      v = ((zeit * S.schnell + t.index * 0.37) % (2 * weit)) - weit;                          // von -9 bis 9 halbe Strassenbreiten
      w = p.w; x = p.x - n * v * w; y = p.y - (S.hoch + 0.08 * Math.sin(zeit * 0.9 + t.index)) * w; a = w * S.breite * bild.height / bild.width;
      if (y > t.hinten || y + a < 0 || x + w * S.breite < 0 || x - w * S.breite > Z.breite) return;
      ctx.globalAlpha = Math.min(1, t.nebel * 2, (weit - Math.abs(v)) / 1.5);
      M.zeige(ctx, bild, S, x, y, a, n < 0, 0, zeit);
      ctx.globalAlpha = 1;
    }
  }
};
