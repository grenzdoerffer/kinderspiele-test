// Schlagloecher: das Bild (von oben gemalt) liegt flach auf der Strasse und wird Streifen fuer Streifen perspektivisch
// gezeichnet, ueber Kuppen und durch Kurven hinweg. Die Trefferstelle ist die Mitte des Lochs.
window.Rennen = window.Rennen || {};

Rennen.Schlagloch = {
  WEIT: 5,       // hoechstens so viele Teilstuecke reicht ein Loch vor und hinter seine Mitte

  // Fassungen des Bildes, in Breite (b) und Laenge (a) getrennt halbiert, einmal gerechnet und am Bild gemerkt
  fassung: function (bild, b, a) {
    var merk = bild.platt = bild.platt || {}, key = b * 8 + a, q, c;
    if (merk[key]) return merk[key];
    q = a ? Rennen.Schlagloch.fassung(bild, b, a - 1) : b ? Rennen.Schlagloch.fassung(bild, b - 1, 0) : bild;
    c = document.createElement('canvas');
    c.width = (bild.naturalWidth || bild.width) >> b; c.height = (bild.naturalHeight || bild.height) >> a;
    c.getContext('2d').drawImage(q, 0, 0, c.width, c.height);
    return (merk[key] = c);
  },

  // Im Durchgang von hinten nach vorn: jedes Loch, dessen hinteres Ende auf Teilstueck n liegt (alles davor deckt es zu)
  zeichne: function (Z, t, n, basis, tiefe) {
    var teile = Z.strecke.teile, N = teile.length, k, i, m, o, typ, h, bild;
    for (k = 1; k <= Rennen.Schlagloch.WEIT; k++) {
      m = teile[(t.index - k + N) % N];
      for (i = 0; i < m.hindernisse.length; i++) {
        o = m.hindernisse[i]; typ = Z.objekte[o.name];
        if (!typ.varianten || !typ.varianten[0].liegt || Math.ceil(typ.varianten[0].liegt / 2) !== k) continue;
        h = Math.imul(o.seg + 1 + Z.daten.randSamen, -1640531535) >>> 0;       // Bild und Spiegelung fest je Stelle
        bild = typ.varianten[(h >>> 12) % typ.varianten.length];
        Rennen.Schlagloch.eins(Z, o, bild, typ.breite, h >>> 30 & 1, m, tiefe);
        Rennen.Schlagloch.warnung(Z, o, typ.breite, t, n, tiefe);
      }
    }
  },

  eins: function (Z, o, v, breite, spiegel, mitte, tiefe) {
    var teile = Z.strecke.teile, N = teile.length, ctx = Z.ctx, B = Z.breite, halb = v.liegt / 2, bild = v.bild;
    var hoehe = bild.naturalHeight || bild.height, mass = Rennen.Technik.strassenBreite * B / 2, j, t, p, q, u0, u1;
    var erstes = -Math.ceil(halb), letztes = Math.ceil(halb) - 1, alpha = Math.min(1, mitte.nebel * 2.6);
    if (alpha <= 0) return;
    if (alpha < 1) ctx.globalAlpha = alpha;
    for (j = letztes; j >= erstes; j--) {
      t = teile[(mitte.index + j + N) % N]; p = t.p1.schirm; q = t.p2.schirm;
      if (t.p1.kamera.z <= tiefe || p.gy - q.gy < 0.15) continue;             // hinter der Kamera oder von hinten gesehen
      var y1 = p.gy, y2 = q.gy, hoch = y1 - y2, w1 = p.scale * mass, w2 = q.scale * mass, unten = Math.min(y1, t.hinten, Z.hoehe), y = unten, yo, m, u, w, x, a, b, F, sy, sh, schritt;
      while (y > y2) {
        w = w1 + (w2 - w1) * (y1 - y) / hoch;
        schritt = w * breite > 700 ? 2 : 1;                                    // feine Streifen, sonst wird der Leuchtrand gezackt
        yo = Math.max(y2, y - schritt);
        u0 = (y1 - y) / hoch; u0 = j + u0 * w2 / (w1 + (w2 - w1) * u0);       // Bildschirmhoehe -> Lage auf der Strasse (1/z ist linear)
        u1 = (y1 - yo) / hoch; u1 = j + u1 * w2 / (w1 + (w2 - w1) * u1);
        u0 = Math.max(u0, -halb); u1 = Math.min(u1, halb);
        if (u1 > u0) {
          m = (y1 - (y + yo) / 2) / hoch; w = w1 + (w2 - w1) * m; x = p.gx + (q.gx - p.gx) * m + o.x * w;
          u = (u1 - u0) / v.liegt * hoehe / (y - yo);                         // so viele Bildzeilen fallen auf einen Bildpunkt
          a = Math.max(0, Math.min(5, Math.floor(Math.log(u) * 1.4427 + 0.35)));
          b = Math.max(0, Math.min(4, Math.floor(Math.log((bild.naturalWidth || bild.width) / Math.max(1, w * breite)) * 1.4427 + 0.35)));
          F = Rennen.Schlagloch.fassung(bild, b, a);
          sy = (0.5 - u1 / v.liegt) * F.height; sh = Math.max(0.05, (u1 - u0) / v.liegt * F.height);
          Rennen.Schlagloch.streifen(ctx, F, spiegel, sy, Math.min(sh, F.height - sy), x - w * breite / 2, yo, w * breite, y - yo);
        }
        y = yo;
      }
    }
    if (alpha < 1) ctx.globalAlpha = 1;
  },

  // Warnlicht: hinter dem Loch steigt ein Lichtschein auf, darueber schwebt ein Warndreieck. Ein flaches Loch sieht man bei vollem
  // Tempo sonst zu spaet. In der Ferne nie kleiner als ein Mindestmass; ganz nah verblasst beides, damit es nichts verdeckt.
  LICHT: { breite: 0.24, gross: 0.30, mindest: 0.03, schein: 0.26, scheinMindest: 0.03, nah: 8, weg: 4 },

  warnung: function (Z, o, breite, t, n, tiefe) {
    var D = Rennen.Schlagloch.LICHT, p = t.p1, ctx = Z.ctx, w, d, h, b, x, y, unten, alpha = Math.min(1, t.nebel * 3) * Math.max(0, Math.min(1, (n - D.weg) / (D.nah - D.weg)));
    if (p.kamera.z <= tiefe || alpha <= 0) return;
    w = p.schirm.scale * Rennen.Technik.strassenBreite * Z.breite / 2;
    d = Math.max((breite > 0.5 ? D.gross : D.breite) * w, D.mindest * Z.breite);
    h = Math.max(D.schein * w, D.scheinMindest * Z.breite); b = Math.max(breite * 0.86 * w, d);
    x = p.schirm.gx + o.x * w; y = p.schirm.gy + Math.min(0.35 * h, 0.05 * w);          // reicht ein wenig ueber den hinteren Rand
    unten = p.schirm.gy > t.hinten ? t.hinten : y;                              // was hinter einer Kuppe liegt, bleibt verdeckt
    ctx.globalAlpha = alpha;
    if (unten > y - h) ctx.drawImage(Rennen.Schlagloch.lichtschein(), 0, 0, 128, 64 * (unten - y + h) / h, x - b / 2, y - h, b, unten - y + h);
    y -= h * 0.55;
    if (y <= t.hinten) ctx.drawImage(Rennen.Zeichner.fein(Rennen.Schlagloch.dreieck(), d), x - d / 2, y - d, d, d);
    ctx.globalAlpha = 1;
  },

  // Lichtschein: unten hell, nach oben und zu den Seiten hin auslaufend, mit feinen Strahlen
  lichtschein: function () {
    if (Rennen.Schlagloch.bildSchein) return Rennen.Schlagloch.bildSchein;
    var c = document.createElement('canvas'), x = c.getContext('2d'), i, g, h, q;
    c.width = 128; c.height = 64;
    for (i = 0; i < 128; i++) {
      q = Math.sin(Math.PI * (i + 0.5) / 128);
      h = 52 + 12 * q;                                          // unten gerundet wie der Rand des Lochs
      q = Math.min(1, q * 1.25) * (0.8 + 0.2 * Math.sin(i * 0.5) * Math.sin(i * 0.23 + 1));
      g = x.createLinearGradient(0, h - 40, 0, h);
      g.addColorStop(0, 'rgba(255,140,40,0)'); g.addColorStop(0.55, 'rgba(255,140,40,' + (0.28 * q).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,190,100,' + (0.8 * q).toFixed(3) + ')');
      x.fillStyle = g; x.fillRect(i, h - 40, 1, 40);
    }
    return (Rennen.Schlagloch.bildSchein = c);
  },

  dreieck: function () {
    if (Rennen.Schlagloch.bildDreieck) return Rennen.Schlagloch.bildDreieck;
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = 192;
    x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath(); x.moveTo(96, 34); x.lineTo(162, 152); x.lineTo(30, 152); x.closePath();
    x.shadowColor = '#ff9a1f'; x.shadowBlur = 18;
    x.fillStyle = 'rgba(40,22,10,0.88)'; x.fill();
    x.lineWidth = 15; x.strokeStyle = '#ffb52e'; x.stroke();
    x.shadowBlur = 0; x.lineWidth = 4; x.strokeStyle = '#fff0c4'; x.stroke();
    x.lineWidth = 14; x.strokeStyle = '#ffd25e'; x.beginPath(); x.moveTo(96, 78); x.lineTo(96, 112); x.stroke();
    x.beginPath(); x.moveTo(96, 134); x.lineTo(96, 135); x.stroke();
    return (Rennen.Schlagloch.bildDreieck = c);
  },

  streifen: function (ctx, F, spiegel, sy, sh, x, y, w, h) {
    if (!spiegel) { ctx.drawImage(F, 0, sy, F.width, sh, x, y, w, h); return; }
    ctx.save(); ctx.translate(x + w, 0); ctx.scale(-1, 1); ctx.drawImage(F, 0, sy, F.width, sh, 0, y, w, h); ctx.restore();
  }
};
