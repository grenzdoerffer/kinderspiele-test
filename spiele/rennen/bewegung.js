// Bewegung am Strassenrand und auf der Strasse (nur Aussehen, nie Regeln oder Trefferflaechen): Pflanzen wiegen sich im Wind,
// Tiere laufen und fliegen (Bildfolgen), Steppenlaeufer rollen, Sand weht, am Horizont ziehen Voegel und eine Karawane.
// Alles folgt nur aus der Rennzeit und der Lage des Objekts: nichts Zufaelliges, nichts wird gespeichert, in der Pause steht es still.
// Je Objekt in der Landschaft:  bewegung: { art: 'wiegen' | 'laufen' | 'fliegen' | 'rollen' | 'treiben' | 'stehen', ... }
//                               blatt: { spalten, bilder, tempo }   Bildfolge in einem Bild (Zeilen ergeben sich), tempo = Bilder je Sekunde

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Bewegung = {

  // Ab dieser Entfernung (Teilstuecke) steht ein Hindernis, das hereinrollt, still auf seinem Platz: bei Hoechsttempo ueber 1,5 Sekunden vorher
  ANGEKOMMEN: 95,
  START: 200,
  WEIT: 1.7,             // so weit neben der Mitte beginnt es (halbe Strassenbreiten), also neben der Fahrbahn

  TIERE_WEIT: 130,       // weiter weg (Teilstuecke) sind Tiere nur noch wenige Bildpunkte gross und werden nicht gezeichnet

  // Laeuft oder rollt auf dem Boden (schwimmt und fliegt nicht)
  amBoden: function (b) { return (b.art === 'laufen' || b.art === 'rollen') && !b.hoehe; },

  _lage: { versatz: 0, hoch: 0, alpha: 1, dreh: 0, scher: 0, spiegel: false, blatt: 0 },

  // Windboen: 0,4 bis 1,6, langsam wechselnd, laufen ueber das Land
  boe: function (zeit, ort) {
    return 1 + 0.4 * Math.sin(zeit * 0.55 - ort * 0.05) + 0.2 * Math.sin(zeit * 1.3 - ort * 0.11);
  },

  // Lage eines Randobjekts zur Zeit "zeit" (immer dasselbe Ergebnisobjekt, damit kein Speicher anfaellt)
  lage: function (o, b, zeit, ort) {
    var L = Rennen.Bewegung._lage, seite = o.versatz < 0 ? -1 : 1;
    var fest = (Math.abs(o.versatz) * 97.13) % 1, p = fest * 6.283, w, weit;
    L.versatz = o.versatz; L.hoch = 0; L.alpha = 1; L.dreh = 0; L.scher = 0; L.spiegel = !!o.spiegel;
    L.blatt = zeit + fest * 5;
    if (b.art === 'wiegen') {
      L.scher = b.staerke * Rennen.Bewegung.boe(zeit, ort) * (0.45 + Math.sin(zeit * b.tempo + p) + 0.35 * Math.sin(zeit * b.tempo * 2.3 + p * 1.7));
    } else if (b.art === 'laufen' || b.art === 'rollen') {
      // hin und her zwischen zwei Abstaenden auf derselben Seite, nie auf die Fahrbahn
      weit = b.bis - b.von;
      w = (zeit * b.schnell + fest * 2 * weit) % (2 * weit);
      var hinaus = w < weit;
      L.versatz = seite * (b.von + (hinaus ? w : 2 * weit - w));
      L.spiegel = (hinaus ? seite : -seite) > 0;          // die Bilder schauen nach links
      if (b.art === 'rollen') {
        L.dreh = L.versatz * b.dreh;
        L.hoch = b.huepfen * Math.abs(Math.sin(zeit * 4.2 + p));
      } else if (b.hoehe) L.hoch = b.hoehe + 0.10 * Math.sin(zeit * 0.8 + p);      // Fische schwimmen ueber dem Boden
    } else if (b.art === 'treiben') {                       // Quallen: auf der Stelle auf und ab
      L.hoch = b.hoehe + b.hub * Math.sin(zeit * b.tempo + p);
      L.versatz += 0.15 * Math.sin(zeit * 0.4 + p);
    } else if (b.art === 'fliegen') {
      // quer ueber die Strasse, hoch oben; an den Enden durchsichtig
      weit = 2 * b.bis;
      w = (zeit * b.schnell + fest * weit) % weit;
      L.versatz = seite * (b.bis - w);
      L.alpha = Math.min(1, w / 1.5, (weit - w) / 1.5);
      L.spiegel = seite < 0;
      L.hoch = b.hoehe + 0.12 * Math.sin(zeit * 0.9 + p);
    }
    return L;
  },

  // Bild zeichnen: x = Mitte, y = Boden, alles in Bildpunkten; einheit = halbe Strassenbreite; anteil = sichtbarer oberer Teil
  bild: function (ctx, typ, L, x, y, w, h, einheit, anteil) {
    var B = typ.blatt, img = Rennen.Zeichner.fein(typ.bild, w * (B ? B.spalten : 1)), bw = img.width, bh = img.height, qx = 0, qy = 0, n;
    if (B) {
      bw = bw / B.spalten; bh = bh / B.zeilen;
      n = Math.floor(L.blatt * B.tempo) % B.bilder;
      qx = (n % B.spalten) * bw; qy = Math.floor(n / B.spalten) * bh;
    }
    ctx.save();
    if (typ.schatten && anteil > 0.98) {          // Schatten am Boden, damit nichts zu schweben scheint
      ctx.fillStyle = typ.schattenFarbe || 'rgba(80,38,14,0.32)';
      ctx.beginPath(); ctx.ellipse(x + (typ.schatten === true ? 0 : typ.schatten * w * (L.spiegel ? -1 : 1)), y - h * 0.01, w * (typ.schatten === true ? 0.42 : 0.33), Math.max(1, w * 0.045), 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.translate(x, y - L.hoch * einheit);
    if (L.dreh) { ctx.translate(0, -h / 2); ctx.rotate(L.dreh); ctx.translate(0, h / 2); }
    if (L.spiegel) ctx.scale(-1, 1);
    if (L.scher) ctx.transform(1, 0, L.spiegel ? L.scher : -L.scher, 1, 0, 0);
    ctx.drawImage(img, qx, qy, bw, bh * anteil, -w / 2, -h, w, h * anteil);
    ctx.restore();
  },

  // Hindernis, das aus der Ferne hereinrollt: Verschiebung zur Seite und Drehung (d = Entfernung in Teilstuecken)
  hereinrollen: function (o, d, zeit) {
    var M = Rennen.Bewegung, L = M._lage, f = Math.max(0, Math.min(1, (d - M.ANGEKOMMEN) / (M.START - M.ANGEKOMMEN)));
    var seite = o.x < 0 || (o.x === 0 && o.seg % 2) ? -1 : 1;
    f = f * f * (3 - 2 * f);
    L.versatz = o.x + (seite * M.WEIT - o.x) * f;
    L.hoch = f > 0 ? 0.10 * Math.abs(Math.sin(f * 14)) : 0;
    L.dreh = f > 0 ? (L.versatz - o.x) * 5 : 0.05 * Math.sin(zeit * 2.2 + o.seg);     // liegt es, zittert es nur noch im Wind
    L.scher = 0; L.spiegel = false; L.alpha = 1; L.blatt = 0;
    return L;
  },

  // Sand, der in flachen Fahnen ueber den Boden weht: ein Zeichenvorgang je Staerke
  sandwind: function (Z, z, menge) {
    var S = Z.daten.sandwind, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, horizont = H / 2, zeit = z.zeitGesamt;
    var i, k, tief, x, y, lang, boe = Rennen.Bewegung.boe(zeit, 0);
    ctx.save();
    ctx.strokeStyle = S.farbe;
    ctx.lineCap = 'round';
    for (k = 0; k < 3; k++) {
      ctx.globalAlpha = S.deckung[k] * menge * Math.min(1.2, boe);
      ctx.lineWidth = Math.max(1, H * [0.003, 0.008, 0.018][k]);
      ctx.beginPath();
      for (i = k; i < S.anzahl; i += 3) {
        tief = (k + (i * 0.6180339) % 1) / 3;                                  // 0 = am Horizont, 1 = ganz vorn
        y = horizont + H * (0.03 + 0.44 * tief * tief);
        lang = B * (0.05 + 0.16 * tief);
        x = ((i * 0.3819 + zeit * S.tempo * (0.25 + tief) * (0.8 + 0.4 * ((i * 0.27) % 1))) % 1.4 - 0.2) * B;
        y += Math.sin(zeit * 1.7 + i) * H * 0.006 * (1 + tief);
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + lang * 0.3, y - H * 0.012 * tief, x + lang * 0.6, y + H * 0.012 * tief, x + lang, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  },

  // Am Horizont: eine Karawane, die langsam ueber die Duenen zieht, und ein Schwarm Voegel. Beide haengen am Panorama.
  horizont: function (Z, z, off, breite) {
    var D = Z.daten.horizontLeben, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, y0 = H / 2, zeit = z.zeitGesamt, i, x, y, r, f;
    function ort(anteil) { var p = (((anteil % 1) + 1) % 1) * breite - off; return p < -B * 0.4 ? p + breite : p; }
    if (D.karawane && Z.panorama) {
      // zieht auf dem Duenenkamm des Panoramas entlang; an den Enden des Kamms weich ein- und ausgeblendet
      var K = D.karawane, kamm = K.kamm, typ = Z.objekte[K.objekt], h = H * K.hoehe, w = h / typ.verhaeltnis, L = Rennen.Bewegung._lage;
      var von = kamm[0][0], lang = kamm[kamm.length - 1][0] - von, s, n, rand;
      if (typ.blatt) for (i = 0; i < K.anzahl; i++) {
        s = (((0.62 - zeit * K.tempo / lang + i * w * 1.35 / breite / lang) % 1) + 1) % 1;
        rand = Math.min(1, s / 0.05, (1 - s) / 0.05);
        s = von + s * lang;
        if (rand <= 0) continue;
        for (n = 1; n < kamm.length - 1 && kamm[n][0] < s; n++);
        f = (s - kamm[n - 1][0]) / (kamm[n][0] - kamm[n - 1][0]);
        y = (kamm[n - 1][1] + (kamm[n][1] - kamm[n - 1][1]) * f) * Z.panorama.height;
        L.hoch = L.dreh = L.scher = 0; L.spiegel = false; L.blatt = zeit * 0.8 + i * 0.37;
        ctx.globalAlpha = rand;
        // auf breiten Bildschirmen ist das Panorama zweimal nebeneinander zu sehen, dann auch die Karawane
        for (x = s * breite - off; x < B + w; x += breite) if (x > -w) Rennen.Bewegung.bild(ctx, typ, L, x, y + h * 0.04, w, h, 1, 1);
        ctx.globalAlpha = 1;
      }
    }
    if (D.voegel) {
      ctx.save();
      ctx.strokeStyle = D.voegel.farbe;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1, H * 0.0028);
      ctx.beginPath();
      for (i = 0; i < D.voegel.anzahl; i++) {
        x = ort(D.voegel.ort + zeit * D.voegel.tempo) + Math.sin(zeit * 0.31 + i * 2.1) * H * 0.07 + i * H * 0.035;
        y = y0 - H * (0.30 + 0.05 * Math.sin(zeit * 0.23 + i * 1.7) + 0.02 * (i % 3));
        r = H * (0.011 + 0.002 * (i % 3));
        f = Math.sin(zeit * (5 + i % 3) + i) * (Math.sin(zeit * 0.7 + i) > -0.2 ? 0.6 : 0.1);      // schlagen, dann gleiten
        ctx.moveTo(x - r, y - r * f); ctx.quadraticCurveTo(x - r * 0.45, y - r * 0.35 - r * f * 0.4, x, y);
        ctx.quadraticCurveTo(x + r * 0.45, y - r * 0.35 - r * f * 0.4, x + r, y - r * f);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
};
