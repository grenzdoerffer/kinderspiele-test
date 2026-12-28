// Leben auf dem Roten Planeten (Feld "siedlung"): Wohnkuppeln und Raumschiffe neben der Strasse, eine Magnetschwebebahn auf Stelzen und
// am Horizont Schiffe, die starten und landen. Nur Aussehen: keine Hindernisse, keine Regeln, Streckennummern bleiben gleich.
// Alles folgt aus Rennzeit, Ort und Streckennummer. Masse quer und hoch in halben Strassenbreiten, Laengen in Teilstuecken.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Planetleben = {
  // Schwebebahn: Abstand der Schiene, Breite, Hoehe; Zuege: Laenge, Hoehe, Tempo (Teilstuecke je Sekunde, schneller als jedes Fahrzeug), Abstand
  QUER: 3.0, BREIT: 0.62, SCHIENE: 1.05, DICK: 0.13, STELZE: 12,
  ZUG: 64, ZUG_HOCH: 0.66, TEMPO: 112, FOLGE: 330,

  zurueck: function (strecke) {
    strecke.teile.forEach(function (t) {
      if (t.objekteVorher) t.objekte = t.objekteVorher;
      t.objekteVorher = null; t.bahn = 0;
    });
  },

  setzen: function (strecke, daten) {
    var M = this, S = daten.siedlung, teile = strecke.teile, N = teile.length;
    M.zurueck(strecke);
    if (!S) return;
    var zufall = Rennen.Werkzeug.zufallsfolge((daten.randSamen ^ 0x91a7e7) >>> 0), n, i, k, bis, seite = zufall() < 0.5 ? -1 : 1, frei;
    function zwischen(b) { return b[0] + zufall() * (b[1] - b[0]); }
    function offen(a, b) { for (var q = a; q < b; q++) { var t = teile[(q + N) % N]; if (q >= N - 30 || q < 30 || t.tunnel || t.grab) return false; } return true; }
    // Bahn: lange Stuecke, nie am Tunnel und nie ueber der Ziellinie
    for (n = 40; n < N - 260;) {
      bis = n;
      while (bis < N - 40 && !teile[bis].tunnel && !teile[bis].grab && bis - n < 900) bis++;
      if (bis - n > 220) { for (i = n + 4; i < bis - 4; i++) teile[i].bahn = seite; seite = -seite; n = bis + Math.round(zwischen([90, 170])); }
      else n = bis + 20;
    }
    function raeumen(q, s, a, b) {          // Platz schaffen: Randobjekte dieser Seite, die in den Bereich a bis b ragen, entfallen
      var t = teile[(q + N) % N];
      var rest = t.objekte.filter(function (o) { var w = daten.objekte[o.name].breite * (o.groesse || 1) / 2, v = o.versatz * s; return o.leben || v + w < a || v - w > b; });
      if (rest.length !== t.objekte.length) { if (!t.objekteVorher) t.objekteVorher = t.objekte; t.objekte = rest; }
    }
    for (n = 0; n < N; n++) if (teile[n].bahn) raeumen(n, teile[n].bahn, M.QUER - 0.25, M.QUER + M.BREIT + 0.25);
    // Siedlungen: abwechselnd links und rechts Kuppeln und Schiffe
    var start = Math.floor(zufall() * S.folge.length);          // jede Strecke beginnt mit einem anderen Schiff
    for (n = 70, i = 0; n < N - 60; n += Math.round(zwischen(S.schritt)), i++) {
      var name = S.folge[(i + start) % S.folge.length], typ = daten.objekte[name];
      k = teile[n].bahn ? -teile[n].bahn : (i % 2 ? 1 : -1);
      if (!offen(n - 14, n + 6)) continue;
      var ab = zwischen(S.abstand[name] || S.abstand.sonst), g = zwischen([0.92, 1.1]), mitte = ab + typ.breite * g / 2;
      for (frei = -12; frei <= 3; frei++) raeumen(n + frei, k, 1.25, ab + typ.breite * g);
      var t = teile[n];
      if (!t.objekteVorher) t.objekteVorher = t.objekte;
      t.objekte = t.objekte.concat([{ name: name, versatz: k * mitte, groesse: g, spiegel: k > 0, leben: true }]);
    }
  },

  // Duesen je Schiff: [quer, halbe Breite, Hoehe ueber dem Fuss] in Schiffsbreiten; lang = Laenge der Flamme; Farben aussen und innen
  DUESEN: {
    rakete:    { ort: [[-0.04, 0.09, 0.15], [0.10, 0.07, 0.15]], lang: 0.95, aussen: 'rgba(255,140,40,0.85)', innen: '#fff3b0' },
    garten:    { ort: [[0, 0.13, 0.24]], lang: 0.50, aussen: 'rgba(70,170,255,0.75)', innen: '#e6fbff' },
    kugel:     { ort: [[0, 0.14, 0.24]], lang: 0.50, aussen: 'rgba(60,220,210,0.75)', innen: '#e2fffb' },
    container: { ort: [[0.21, 0.05, 0.10], [0.38, 0.05, 0.10]], lang: 0.22, aussen: 'rgba(70,170,255,0.75)', innen: '#e6fbff' },
    tor:       { ort: [[-0.26, 0.06, 0.05], [0.26, 0.06, 0.05]], lang: 0.38, aussen: 'rgba(170,90,255,0.75)', innen: '#f2e2ff' }
  },

  // Triebwerksleuchten unter einem Schiff und Staub am Boden (x, y = Fuss des Schiffs, b = Boden, w = Breite, k = -1 gespiegelt)
  schub: function (ctx, art, x, y, b, w, zeit, kraft, k) {
    var D = this.DUESEN[art];
    if (kraft <= 0.02 || !D) return;
    var f = 0.9 + 0.1 * Math.sin(zeit * 47) + 0.08 * Math.sin(zeit * 31), h = w * D.lang * kraft * f, i, r, g;
    var nah = Math.max(0, 1 - (b - y) / (w * 1.6)) * kraft;
    if (nah > 0) {                                              // Staub, der sich am Boden ausbreitet
      for (i = 0; i < 6; i++) {
        r = (zeit * 0.9 + i / 6) % 1;
        ctx.fillStyle = 'rgba(226,160,120,' + (0.42 * nah * (1 - r)).toFixed(3) + ')';
        g = (i % 2 ? 1 : -1) * w * (0.15 + r * 0.85);
        ctx.beginPath(); ctx.ellipse(x + g, b - w * 0.05 - r * w * 0.06, w * (0.12 + r * 0.24), w * (0.06 + r * 0.09), 0, 0, 6.2832); ctx.fill();
      }
    }
    for (i = 0; i < D.ort.length; i++) {
      var fx = x + (k || 1) * D.ort[i][0] * w, fw = D.ort[i][1] * w, fy = y - D.ort[i][2] * w;
      var hoch = Math.min(h, b - fy + w * 0.04);              // am Boden wird die Flamme kurz
      for (r = 0; r < 2; r++) {
        ctx.fillStyle = r ? D.innen : D.aussen;
        g = r ? 0.5 : 1;
        ctx.beginPath(); ctx.moveTo(fx - fw * g, fy); ctx.quadraticCurveTo(fx - fw * g * 0.9, fy + hoch * g * 0.5, fx, fy + hoch * g);
        ctx.quadraticCurveTo(fx + fw * g * 0.9, fy + hoch * g * 0.5, fx + fw * g, fy); ctx.fill();
      }
    }
  },

  // Hoehe eines Schiffs neben der Strasse: es startet oder landet, waehrend man naeher kommt (d = Entfernung in Teilstuecken)
  hoehe: function (b, d, zeit) {
    var f, L = Rennen.Bewegung._lage;
    if (b.art === 'schweben') { L.hoch = b.hub + 0.07 * Math.sin(zeit * 1.3); L.kraft = 0; return L; }
    if (b.art === 'starten') { f = Math.max(0, Math.min(1, (150 - d) / 150)); L.hoch = b.hub * f * f; L.kraft = d < 175 ? Math.min(1, (175 - d) / 20) : 0; }
    else { f = Math.max(0, Math.min(1, (d - 45) / 150)); L.hoch = b.hub * f * (0.4 + 0.6 * f); L.kraft = f > 0 ? Math.min(1, 0.35 + f * 3) : 0; }
    if (L.hoch > 0.02) L.hoch += 0.02 * Math.sin(zeit * 2.1);
    return L;
  },

  schiff: function (Z, o, typ, bew, d, zeit, sx, sy, dw, dh, einheit, clipH) {
    var L = this.hoehe(bew, d, zeit), ctx = Z.ctx, y = sy - L.hoch * einheit, unten = Math.min(sy, sy - clipH + 1);
    if (y - dh > Z.hoehe || y < -dw * 1.5) return;
    ctx.save();
    if (clipH > 0) { ctx.beginPath(); ctx.rect(0, 0, Z.breite, unten); ctx.clip(); }
    else { ctx.fillStyle = 'rgba(40,16,14,' + (0.34 / (1 + L.hoch)).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(sx, sy, dw * 0.42, dw * 0.05, 0, 0, 6.2832); ctx.fill(); }
    this.schub(ctx, bew.schiff, sx, y - dh * 0.03, sy, dw, zeit, L.kraft, o.spiegel ? -1 : 1);
    Z.bildAn(typ.bild, o.spiegel, 1, sx - dw / 2, y - dh, dw, dh);
    ctx.restore();
  },

  // ein Stueck Bahn (je Teilstueck, von hinten nach vorn): Stelze, Schiene und, wenn gerade einer da ist, der Zug
  bahn: function (Z, t, tiefe, zeit) {
    var p = t.p1.schirm, q = t.p2.schirm, k = t.bahn, M = this, B = Z.breite, ctx = Z.ctx;
    if (t.p1.kamera.z <= tiefe || q.w < 5) return;
    var u = k * M.QUER, v = k * (M.QUER + M.BREIT), a = p.w, b = q.w, ax = p.x + u * a, bx = q.x + u * b, ox = p.x + v * a, qx = q.x + v * b, F = Z.daten.siedlung.bahn;
    if (k > 0 ? Math.min(ax, bx) > B : Math.max(ax, bx) < 0) return;
    var grund = t.hinten, o = M.SCHIENE, uS = o - M.DICK;
    function y1(h) { return Math.min(grund, p.y - h * a); }
    function y2(h) { return Math.min(grund, q.y - h * b); }
    if (y2(o + M.ZUG_HOCH) >= grund) return;
    ctx.globalAlpha = Math.min(1, t.nebel * 1.9);
    if (t.index % M.STELZE === 0 && y1(0) > y1(uS) + 1) {                                   // Stelze mit Fuss
      var m = p.x + k * (M.QUER + M.BREIT / 2) * a, w = 0.075 * a;
      ctx.fillStyle = F.stelze; ctx.fillRect(m - w, y1(uS), 2 * w, y1(0) - y1(uS));
      ctx.fillStyle = F.stelzeHell; ctx.fillRect(k > 0 ? m - w : m + w * 0.4, y1(uS), w * 0.6, y1(0) - y1(uS));
      ctx.fillStyle = F.stelze; ctx.fillRect(m - 2.2 * w, y1(0.07), 4.4 * w, y1(0) - y1(0.07));
    }
    Z.polygon(ax, y1(uS), bx, y2(uS), qx, y2(uS), ox, y1(uS), F.unten);
    Z.polygon(ax, y1(uS), bx, y2(uS), bx, y2(o), ax, y1(o), F.schiene);
    Z.polygon(ax, y1(uS + 0.035), bx, y2(uS + 0.035), bx, y2(uS + 0.065), ax, y1(uS + 0.065), F.licht);
    // Zug: Stelle im Zug 0 (hinten) bis 1 (Spitze); an beiden Enden laeuft er rund zu
    var ort = ((t.index - zeit * M.TEMPO) % M.FOLGE + M.FOLGE) % M.FOLGE;
    if (ort < M.ZUG) {
      var rund = function (s) { var e = Math.min(s, M.ZUG - s) / 9; return e >= 1 ? 1 : e <= 0 ? 0.25 : 0.25 + 0.75 * Math.sqrt(1 - (1 - e) * (1 - e)); };
      var h1 = M.ZUG_HOCH * rund(ort), h2 = M.ZUG_HOCH * rund(Math.min(M.ZUG, ort + 1)), z0 = o + 0.03;
      var streif = function (e, f, farbe) { Z.polygon(ax, y1(z0 + h1 * e), bx, y2(z0 + h2 * e), bx, y2(z0 + h2 * f), ax, y1(z0 + h1 * f), farbe); };
      if (ort < 1.001) Z.polygon(ax, y1(z0), ox, y1(z0), ox, y1(z0 + h1), ax, y1(z0 + h1), F.heck);
      streif(0, 1, F.wagen); streif(0, 0.20, F.schuerze); streif(0.20, 0.28, F.streifen);
      if (ort > 5 && ort < M.ZUG - 4) streif(0.46, 0.76, ort % 16 < 1.2 ? F.wagen : Math.floor(ort) % 4 === 3 ? F.rahmen : F.fenster);
      else if (ort >= M.ZUG - 4) streif(0.40, 0.80, F.scheibe);
      streif(0.90, 1, F.dach);
      if (ort % 16 < 1) streif(0, 1, F.rahmen);
    }
    ctx.globalAlpha = 1;
  },

  // Am Horizont, fest am Panorama: eine kleine Kuppelstadt, dahinter steigen Schiffe auf und schweben andere herab
  horizont: function (Z, zeit, off, breite) {
    var D = Z.daten.siedlung.horizont, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, M = this, y0 = H / 2 + 2;
    function stelle(anteil, tun) { for (var x = anteil * breite - off; x < B + H * 0.4; x += breite) if (x > -H * 0.4) tun(x); if (anteil * breite - off + breite < B + H * 0.4 && anteil * breite - off < -H * 0.4) return; }
    D.schiffe.forEach(function (s, i) {
      var typ = Z.objekte[s.objekt], p = ((zeit + s.versatz) / s.dauer) % 1, f, h, alpha, kraft;
      if (!typ) return;
      if (s.art === 'ziehen') {                                // fliegt langsam am Himmel vorbei
        h = s.hoehe * H; f = h / typ.verhaeltnis; p = (s.ort + zeit * s.tempo) % 1;
        stelle(p, function (x) { Z.bildAn(typ.bild, false, 1, x - f / 2, y0 - (s.flug + 0.006 * Math.sin(zeit * 0.9 + i)) * H - h, f, h); });
        return;
      }
      if (s.art === 'starten') { f = Math.max(0, (p - 0.18) / 0.82); h = f * f * 0.62; alpha = Math.min(1, p / 0.05, (1 - p) / 0.10); kraft = p > 0.12 ? 1 : 0; }
      else { f = Math.max(0, 1 - p / 0.78); h = f * (0.35 + 0.65 * f) * 0.52; alpha = Math.min(1, p / 0.08, (1 - p) / 0.06); kraft = f > 0 ? 0.8 : 0; }
      var hoch = s.hoehe * H, w = hoch / typ.verhaeltnis;
      stelle(s.ort, function (x) {
        var y = y0 - h * H, n, r;
        if (s.art === 'starten' && f > 0) {                    // Rauchfahne, die unten langsam verweht
          for (n = 0; n < 12; n++) {
            r = n / 12; var ry = y + (y0 - y) * r;
            ctx.fillStyle = 'rgba(240,206,184,' + (0.34 * alpha * (1 - r * 0.6) * (1 - f * 0.55)).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(x + Math.sin(n * 2.3 + zeit * 0.4) * w * 0.14 * (1 + 3 * r * f), ry, w * (0.16 + 0.5 * r * f + 0.02 * n), 0, 6.2832); ctx.fill();
          }
        }
        ctx.globalAlpha = alpha;
        M.schub(ctx, s.schiff, x, y - hoch * 0.03, y0, w, zeit + i, kraft, i % 2 === 1 ? -1 : 1);
        Z.bildAn(typ.bild, i % 2 === 1, 1, x - w / 2, y - hoch, w, hoch);
        ctx.globalAlpha = 1;
      });
    });
    D.kuppeln.forEach(function (s, i) {
      var typ = Z.objekte[s.objekt]; if (!typ) return;
      var hoch = s.hoehe * H, w = hoch / typ.verhaeltnis;
      stelle(s.ort, function (x) { ctx.globalAlpha = 0.86; Z.bildAn(typ.bild, i % 2 === 1, 1, x - w / 2, y0 + hoch * 0.12 - hoch, w, hoch); ctx.globalAlpha = 1; });
    });
  }
};
