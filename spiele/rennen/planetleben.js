// Leben auf dem Roten Planeten (Feld "siedlung"): Wohnkuppeln und Raumschiffe neben der Strasse, eine Magnetschwebebahn auf Stelzen und
// am Horizont Schiffe, die starten und landen. Nur Aussehen: keine Hindernisse, keine Regeln, Streckennummern bleiben gleich.
// Alles folgt aus Rennzeit, Ort und Streckennummer. Masse quer und hoch in halben Strassenbreiten, Laengen in Teilstuecken.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Planetleben = {
  // Schwebebahn: Abstand der Schiene, Breite, Hoehe; Zuege: Laenge, Hoehe, Tempo (Teilstuecke je Sekunde, schneller als jedes Fahrzeug), Abstand
  QUER: 4.2, BREIT: 0.90, SCHIENE: 1.42, DICK: 0.20, STELZE: 16, RAMPE: 60,      // RAMPE: an den Enden taucht die Bahn auf so vielen Teilstuecken in den Boden ab
  ZUG: 106, WAGEN: 40, NASE: 13, ZUG_HOCH: 0.96, TEMPO: 112, FOLGE: 330,

  // Umriss der Zugnase von der Seite, von der Spitze bis zum ersten Wagen: Oberkante und Unterkante (Anteil der Wagenhoehe)
  OBEN: [0.26, 0.372, 0.453, 0.526, 0.595, 0.661, 0.727, 0.786, 0.837, 0.891, 0.93, 0.959, 0.981, 0.996],
  UNTEN: [0.186, 0.116, 0.015, 0.002, 0.0, -0.0, -0.0, 0.0, 0.001, -0.0, -0.0, -0.0, -0.0, -0.0],

  zurueck: function (strecke) {
    strecke.teile.forEach(function (t) {
      if (t.objekteVorher) t.objekte = t.objekteVorher;
      t.objekteVorher = null; t.bahn = 0; t.bahnTief = 0;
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
      if (bis - n > 220) { for (i = n + 4; i < bis - 4; i++) { teile[i].bahn = seite; k = Math.max(0, 1 - Math.min(i - n - 4, bis - 4 - i) / M.RAMPE); teile[i].bahnTief = k * k * (3 - 2 * k) * (M.SCHIENE + M.ZUG_HOCH + 0.2); } seite = -seite; n = bis + Math.round(zwischen([90, 170])); }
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
    // Mittelgrund: weit draussen, hinter allem anderen; am Tunnel bleibt es frei
    (S.mittelgrund || []).forEach(function (E) {
      [-1, 1].forEach(function (s) {
        var q = Math.floor(zufall() * E.schritt[1]), vorher = -1, w, gr, typ, t, x;
        for (; q < N; q += Math.round(zwischen(E.schritt))) {
          do w = Math.floor(zufall() * E.objekte.length); while (w === vorher && E.objekte.length > 1);
          vorher = w; typ = daten.objekte[E.objekte[w]]; gr = zwischen(E.groesse); x = zwischen(E.abstand); t = teile[q];
          if (t.tunnel || t.grab) continue;
          if (!t.objekteVorher) t.objekteVorher = t.objekte;
          t.objekte = [{ name: E.objekte[w], versatz: s * (x + typ.breite * gr / 2), groesse: gr, spiegel: zufall() < 0.5, leben: true }].concat(t.objekte);
        }
      });
    });
    strecke.schiffwahl = zufall() < 0.5 ? 0 : 1;
  },

  // Duesen je Schiff: [quer, halbe Breite, Hoehe ueber dem Fuss] in Schiffsbreiten; lang = Laenge der Flamme; Farben aussen und innen
  DUESEN: {
    rakete:    { ort: [[-0.04, 0.09, 0.15], [0.10, 0.07, 0.15]], lang: 0.95, aussen: 'rgba(255,140,40,0.85)', innen: '#fff3b0' },
    garten:    { ort: [[0, 0.13, 0.24]], lang: 0.50, aussen: 'rgba(70,170,255,0.75)', innen: '#e6fbff' },
    kugel:     { ort: [[0, 0.14, 0.24]], lang: 0.50, aussen: 'rgba(60,220,210,0.75)', innen: '#e2fffb' },
    container: { ort: [[0.21, 0.05, 0.10], [0.38, 0.05, 0.10]], lang: 0.22, aussen: 'rgba(70,170,255,0.75)', innen: '#e6fbff' },
    tor:       { ort: [[-0.26, 0.06, 0.05], [0.26, 0.06, 0.05]], lang: 0.38, aussen: 'rgba(170,90,255,0.75)', innen: '#f2e2ff' }
  },

  // weiche Staub- und Rauchwolke (einmal gemalt)
  wolke: function (ctx, x, y, r, ry, alpha) {
    var c = this.wolkenBild, g, alt = ctx.globalAlpha;
    if (!c) {
      c = this.wolkenBild = document.createElement('canvas'); c.width = c.height = 128;
      var k = c.getContext('2d'); g = k.createRadialGradient(64, 64, 4, 64, 64, 63);
      g.addColorStop(0, 'rgba(238,186,150,1)'); g.addColorStop(0.45, 'rgba(230,170,132,0.55)'); g.addColorStop(1, 'rgba(222,156,118,0)');
      k.fillStyle = g; k.fillRect(0, 0, 128, 128);
    }
    if (alpha < 0.01) return;
    ctx.globalAlpha = alt * Math.min(1, alpha); ctx.drawImage(c, x - r, y - ry, 2 * r, 2 * ry); ctx.globalAlpha = alt;
  },

  // Triebwerksleuchten unter einem Schiff und Staub am Boden (x, y = Fuss des Schiffs, b = Boden, w = Breite, k = -1 gespiegelt)
  schub: function (ctx, art, x, y, b, w, zeit, kraft, k) {
    var D = this.DUESEN[art];
    if (kraft <= 0.02 || !D) return;
    var f = 0.9 + 0.1 * Math.sin(zeit * 47) + 0.08 * Math.sin(zeit * 31), h = w * D.lang * kraft * f, i, r, g;
    var nah = Math.max(0, 1 - (b - y) / (w * 1.6)) * kraft;
    if (nah > 0) {                                              // Staub, der sich am Boden ausbreitet
      for (i = 0; i < 10; i++) {
        r = (zeit * 0.7 + i / 10) % 1;
        g = (i % 2 ? 1 : -1) * w * (0.10 + r * 1.05);
        this.wolke(ctx, x + g, b - w * (0.04 + r * 0.10), w * (0.24 + r * 0.42), w * (0.10 + r * 0.17), 0.75 * nah * (1 - r) * Math.min(1, r * 6));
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

  // Flugplan eines Schiffs neben der Strasse, allein nach der Zeit: herabschweben (5 s), stehen (3 s), abheben (6 s), fort (9 s).
  // Er beginnt, wenn das Schiff in Sicht kommt; "beginn" = Stelle im Plan (8.2 = steht noch kurz und hebt dann ab)
  hoehe: function (o, bew, zeit) {
    var L = Rennen.Bewegung._lage, f, t;
    if (o.zuletzt === undefined || zeit < o.zuletzt || zeit - o.zuletzt > 2) o.seit = zeit - bew.beginn;
    o.zuletzt = zeit; t = (zeit - o.seit) % 23;
    L.fort = false; L.quer = 0;
    if (t < 5) { f = 1 - t / 5; L.hoch = 9 * f * f; L.quer = 5 * f * f; L.kraft = Math.min(1, 0.5 + t / 5); }
    else if (t < 8) { L.hoch = 0; L.kraft = Math.max(0, 1 - (t - 5) / 0.8); }
    else if (t < 14) { f = Math.max(0, (t - 8.8) / 5.2); L.hoch = 13 * f * f; L.quer = 8 * f * f * f; L.kraft = Math.min(1, (t - 8) / 0.8); }
    else { L.fort = true; L.hoch = 99; L.kraft = 0; }
    if (L.hoch > 0.02) L.hoch += 0.02 * Math.sin(zeit * 2.1);
    return L;
  },

  schiff: function (Z, o, typ, bew, d, zeit, sx, sy, dw, dh, einheit, clipH) {
    var L = this.hoehe(o, bew, zeit), ctx = Z.ctx, y = sy - L.hoch * einheit, unten = Math.min(sy, sy - clipH + 1);
    if (L.fort || y - dh > Z.hoehe || y < -dw * 1.5) return;
    sx += (o.versatz < 0 ? -1 : 1) * L.quer * einheit * 0.5;      // schraeg von aussen herein und wieder hinaus
    ctx.save();
    if (clipH > 0) { ctx.beginPath(); ctx.rect(0, 0, Z.breite, unten); ctx.clip(); }
    else { ctx.fillStyle = 'rgba(40,16,14,' + (0.34 / (1 + L.hoch)).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(sx, sy, dw * 0.42 / (1 + L.hoch * 0.3), dw * 0.05 / (1 + L.hoch * 0.3), 0, 0, 6.2832); ctx.fill(); }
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
    var t1 = t.bahnTief, t2 = Z.strecke.teile[(t.index + 1) % Z.strecke.teile.length].bahnTief;
    if (!t2 && t1 > 1) t2 = t1; if (t1 >= o && t2 >= o && t1 > o + M.ZUG_HOCH) return;
    function y1(h) { return Math.min(grund, p.y - Math.max(0, h - t1) * a); }
    function y2(h) { return Math.min(grund, q.y - Math.max(0, h - t2) * b); }
    if (y2(o + M.ZUG_HOCH) >= grund) return;
    ctx.globalAlpha = Math.min(1, t.nebel * 1.9);
    var W = Rennen.Tunnelwand, klein = a < 26, stufe = a > 500 ? 1 : a > 220 ? 2 : a > 90 ? 3 : 4, bild;
    // gemalte Seitenflaeche von Hoehe v0 bis v1, im Bild von u0 bis u1; ganz fern genuegt die Farbe
    function flaeche(pfad, farbe, h0, h1, k0, k1, u0, u1) {
      var m = klein ? null : W.muster(Z, pfad, stufe, Math.max(0, stufe - 1));
      if (!m) { Z.polygon(ax, y1(h0), bx, y2(k0), bx, y2(k1), ax, y1(h1), farbe); return; }
      var tt = (t1 + t2) / 2, vu = Math.max(0, Math.min(0.98, (tt - h0) / (h1 - h0)));      // was im Boden steckt, fehlt unten
      if (y1(h1) >= y1(h0) - 0.3) return;
      W.fein(Z, m, [ax, y1(h0)], [ax, y1(h1)], [bx, y2(k0)], [bx, y2(k1)], u0, u1, vu, 1, a, b, 1);
    }
    if (t.index % M.STELZE === 0 && y1(0) > y1(uS) + 1 && (bild = Rennen.Bilder.holen(F.stelzeBild))) {      // Stelze
      var hs = Math.max(0, uS + 0.03 - t1) * a, ws = (uS + 0.03) * a * 200 / 494, ys = p.y - hs, sicht = Math.min(1, (y1(0) - ys) / hs);
      if (sicht > 0 && hs > 0.15 * a) Z.bildAn(Rennen.Zeichner.fein(bild, ws), false, sicht, p.x + k * (M.QUER + M.BREIT / 2) * a - ws / 2, ys, ws, hs * sicht);
    }
    Z.polygon(ax, y1(uS), bx, y2(uS), qx, y2(uS), ox, y1(uS), F.unten);
    var ut = t.index % 8;
    flaeche(F.traegerBild, F.schiene, uS, o, uS, o, ut / 8, (ut + 1) / 8);
    Z.polygon(ax, y1(o - 0.035), bx, y2(o - 0.035), bx, y2(o - 0.012), ax, y1(o - 0.012), F.licht);
    // Zug: Stelle im Zug 0 (hinteres Ende) bis ZUG (vorderes Ende)
    var ort = ((t.index - zeit * M.TEMPO) % M.FOLGE + M.FOLGE) % M.FOLGE;
    if (ort > M.FOLGE - 1) ort -= M.FOLGE;
    if (ort < M.ZUG) M.zug(Z, t, F, k, ort, Math.max(0, ort), Math.min(M.ZUG, ort + 1), t1, t2, stufe, klein);
    ctx.globalAlpha = 1;
  },

  // Ein Stueck Zug von Stelle a bis b, raeumlich gebaut. Die Wagen sind Waende, die beiden Nasen geschlossene runde Koerper aus Ringen.
  // Gemalt wird nur, was der Strasse zugewandt ist; weil der Koerper rundum gewoelbt ist, verdeckt sich dabei nichts falsch.
  RINGE: [0, 0.04, 0.15, 0.35, 0.65, 1, 1.5, 2.2, 3, 4, 5, 6, 7.2, 8.6, 10, 11.5, 13], RINGE_FERN: [0, 0.3, 1.5, 4, 8, 13],
  zug: function (Z, t, F, k, ort, a, b, t1, t2, stufe, klein) {
    var M = this, W = Rennen.Tunnelwand, p = t.p1.schirm, q = t.p2.schirm, H = M.ZUG_HOCH * 0.95, z0 = M.SCHIENE + 0.02, grund = t.hinten, N = M.NASE;
    var mitte = k * (M.QUER + M.BREIT / 2), halb = M.BREIT / 2, V = M.ZUG;
    function lage(s) {                                       // Ort auf dem Bildschirm (1/z ist linear)
      var f = s - ort, w = 1 / ((1 - f) / p.w + f / q.w), an = p.w === q.w ? f : (p.w - w) / (p.w - q.w);
      return { x: p.x + (q.x - p.x) * an, y: p.y + (q.y - p.y) * an, w: w, tief: t1 + (t2 - t1) * f };
    }
    function punkt(l, quer, hoch) { return [l.x + (mitte + quer) * l.w, Math.min(grund, l.y - Math.max(0, z0 + hoch - l.tief) * l.w)]; }
    function wagen(s0, s1) {
      var l0 = lage(s0), l1 = lage(s1), p1 = punkt(l0, -k * halb, 0), p2 = punkt(l0, -k * halb * 0.9, H), q1 = punkt(l1, -k * halb, 0), q2 = punkt(l1, -k * halb * 0.9, H), m, vu;
      if (p1[1] - p2[1] < 0.3) return;
      m = klein ? null : W.muster(Z, F.wagenBild, stufe, Math.max(0, stufe - 1));
      if (!m) { Z.polygon(p1[0], p1[1], q1[0], q1[1], q2[0], q2[1], p2[0], p2[1], F.wagen); return; }
      vu = Math.max(0, Math.min(0.98, ((l0.tief + l1.tief) / 2 - z0) / H));
      W.fein(Z, m, p1, p2, q1, q2, (s0 - N) / M.WAGEN, (s1 - N) / M.WAGEN, vu, 1, l0.w, l1.w, 1);
    }
    // Querschnitt der Nase, e = Abstand von der Spitze; je Haelfte n + 1 Punkte von unten bis zur Mitte des Dachs
    function ring(e, l, seite, n) {
      var f = e * (M.OBEN.length - 1) / N, g = Math.min(M.OBEN.length - 2, Math.floor(f)), r = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, e / 1.6), 2))), out = [], i, h, c, yr, T = 0.24, x = 2.2 + 10 * e * e / N / N, eck = 0.88 + 0.12 * Math.pow(e / N, 4), voll = Math.pow(e / N, 5);      // am Wagen genau dessen Querschnitt
      f -= g;
      var u = T + (M.UNTEN[g] + (M.UNTEN[g + 1] - M.UNTEN[g]) * f - T) * r, o = T + (M.OBEN[g] + (M.OBEN[g + 1] - M.OBEN[g]) * f - T) * r, breit = halb * Math.sqrt(Math.max(0, 1 - Math.pow(1 - e / N, 2.6)));
      for (i = 0; i <= n; i++) {
        h = i / n;                                           // erst die Seite hoch, dann ueber das Dach zur Mitte
        if (h <= 0.7) { yr = eck * Math.pow(h / 0.7, 1.3); c = Math.pow(1 - Math.pow(Math.abs(2 * yr - 1), x), 1 / x); c += (1 - c) * voll; }
        else { c = Math.pow(1 - Math.pow(2 * eck - 1, x), 1 / x); c = (c + (1 - c) * voll) * (1 - h) / 0.3; yr = Math.max(eck, 0.5 + 0.5 * Math.pow(1 - Math.pow(c, x), 1 / x)); }
        out.push(punkt(l, seite * breit * c * (1 - 0.1 * yr), H * (u + (o - u) * yr)));
      }
      return out;
    }
    function nase(s0, s1, vorn) {
      var n = klein ? 5 : 10, m = W.muster(Z, vorn ? F.bugVorn : F.bugHinten, Math.max(1, stufe), Math.max(0, stufe - 1)), e = [], i, j, seite, g, u;
      function u_(x) { return 0.01 + 0.98 * Math.sqrt(x / N); }
      (klein ? M.RINGE_FERN : M.RINGE).forEach(function (x) { var s = vorn ? V - x : x; if (s > s0 + 1e-3 && s < s1 - 1e-3) e.push(s); });
      e.push(s0, s1); e.sort(function (x, y) { return y - x; });
      for (seite = -1; seite <= 1; seite += 2) {
        var alt = null, ua = 0;
        for (i = 0; i < e.length; i++, alt = g, ua = u) {
          var ab = Math.max(0, Math.min(N, vorn ? V - e[i] : e[i]));
          g = ring(ab, lage(e[i]), seite, n); u = u_(ab);
          if (alt) for (j = 0; j < n; j++) {
            var A = g[j], B = g[j + 1], C = alt[j + 1], D = alt[j];
            var fl = (C[0] - A[0]) * (D[1] - B[1]) - (C[1] - A[1]) * (D[0] - B[0]);
            if (fl * seite <= 0.02) continue;                // abgewandt
            var x = (A[0] + B[0] + C[0] + D[0]) / 4, y = (A[1] + B[1] + C[1] + D[1]) / 4;
            var rand = [A, B, C, D].map(function (c) { var dx = c[0] - x, dy = c[1] - y, d = Math.sqrt(dx * dx + dy * dy) || 1; return [c[0] + dx / d * 0.7, c[1] + dy / d * 0.7]; });      // Naht ueberdecken
            if (m) W.flaeche(Z, m, A, B, D, C, u, ua, j / n, (j + 1) / n, rand);
            else Z.polygon(A[0], A[1], B[0], B[1], C[0], C[1], D[0], D[1], F.wagen);
          }
        }
      }
    }
    // von hinten (fern) nach vorn (nah); nie ueber die Grenze zwischen Nase und Wagen hinweg
    var g = [a, b];
    [N, V - N].forEach(function (x) { if (x > a + 1e-4 && x < b - 1e-4) g.push(x); });
    g.sort(function (x, y) { return y - x; });
    for (var i = 0; i + 1 < g.length; i++) {
      if (g[i] - g[i + 1] < 1e-4) continue;
      if (g[i] <= N + 1e-3) nase(g[i + 1], g[i], false); else if (g[i + 1] >= V - N - 1e-3) nase(g[i + 1], g[i], true); else wagen(g[i + 1], g[i]);
    }
  },

  // Am Horizont, fest am Panorama: eine kleine Kuppelstadt, dahinter steigen Schiffe auf und schweben andere herab
  horizont: function (Z, zeit, off, breite) {
    var D = Z.daten.siedlung.horizont, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, M = this, y0 = H / 2 + 2;
    function stelle(anteil, tun) { for (var x = anteil * breite - off; x < B + H * 0.4; x += breite) if (x > -H * 0.4) tun(x); if (anteil * breite - off + breite < B + H * 0.4 && anteil * breite - off < -H * 0.4) return; }
    D.schiffe.forEach(function (s, i) {
      var typ = Z.objekte[s.objekt], p = ((zeit + s.versatz) % (s.dauer + (s.pause || 0))) / s.dauer, f, h, alpha, kraft;
      if (s.wahl !== undefined && s.wahl !== Z.strecke.schiffwahl) return;
      if (s.art === 'drehen') {                                // Radstation: eine schraeg gesehene Scheibe, die sich langsam dreht
        var rad = Rennen.Bilder.holen(s.bild); if (!rad) return;
        h = s.hoehe * H; p = (s.ort + zeit * s.tempo) % 1;
        stelle(p, function (x) {
          ctx.save(); ctx.globalAlpha = 0.80; ctx.translate(x, y0 - s.flug * H); ctx.rotate(-0.42); ctx.scale(1, 0.46); ctx.rotate(zeit * 0.16);
          ctx.drawImage(Rennen.Zeichner.fein(rad, h), -h / 2, -h / 2, h, h); ctx.restore();
        });
        return;
      }
      if (!typ || p >= 1) return;
      if (s.art === 'ziehen') {                                // fliegt langsam am Himmel vorbei
        h = s.hoehe * H; f = h / typ.verhaeltnis; p = (s.ort + zeit * s.tempo) % 1;
        ctx.globalAlpha = 0.82;
        stelle(p, function (x) { Z.bildAn(typ.bild, false, 1, x - f / 2, y0 - (s.flug + 0.006 * Math.sin(zeit * 0.9 + i)) * H - h, f, h); });
        ctx.globalAlpha = 1;
        return;
      }
      if (s.art === 'starten') { f = Math.max(0, (p - 0.18) / 0.82); h = f * f * 0.62; alpha = 0.85 * Math.max(0, Math.min(1, p / 0.05, (1 - p) / 0.10)); kraft = p > 0.12 ? 1 : 0; }
      else { f = Math.max(0, 1 - p / 0.78); h = f * (0.35 + 0.65 * f) * 0.52; alpha = Math.min(1, p / 0.08, (1 - p) / 0.06); kraft = f > 0 ? 0.8 : 0; }
      var hoch = s.hoehe * H, w = hoch / typ.verhaeltnis;
      stelle(s.ort, function (x) {
        var y = y0 - h * H, n, r;
        if (s.art === 'starten' && f > 0) {                    // Rauchfahne, die unten langsam verweht
          for (n = 0; n < 22; n++) {
            r = n / 22; var ry = y + (y0 - y) * r;
            M.wolke(ctx, x + Math.sin(n * 2.3 + zeit * 0.4) * w * 0.10 * (1 + 3 * r * f), ry, w * (0.30 + 0.8 * r * f), w * (0.30 + 0.8 * r * f) * 1.5, 0.55 * alpha * (1 - r * 0.5) * (1 - f * 0.55));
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
