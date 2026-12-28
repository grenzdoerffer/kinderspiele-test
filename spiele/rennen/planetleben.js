// Leben auf dem Roten Planeten (Feld "siedlung"): Wohnkuppeln und Raumschiffe neben der Strasse, eine Magnetschwebebahn auf Stelzen und
// am Horizont Schiffe, die starten und landen. Nur Aussehen: keine Hindernisse, keine Regeln, Streckennummern bleiben gleich.
// Alles folgt aus Rennzeit, Ort und Streckennummer. Masse quer und hoch in halben Strassenbreiten, Laengen in Teilstuecken.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Planetleben = {
  // Schwebebahn: Abstand der Schiene, Breite, Hoehe; Zuege: Laenge, Hoehe, Tempo (Teilstuecke je Sekunde, schneller als jedes Fahrzeug), Abstand
  QUER: 4.2, BREIT: 0.90, SCHIENE: 1.42, DICK: 0.20, STELZE: 16,      // an den Enden faehrt sie durch einen Tafelberg (Portal)
  ZUG: 106, WAGEN: 40, NASE: 13, ZUG_HOCH: 0.96, TEMPO: 112, FOLGE: 330,      // FOLGE: nur beim Vorladen (probefahrt)
  AB: 500, ANTEIL: 0.5, LUECKE: [380, 620], START: 50,      // erste Bahn fruehestens hier; hoechstens so viel der Strecke; Pause dazwischen; der Zug kommt, wenn man so weit neben der Bahn faehrt

  // Umriss der Zugnase von der Seite, von der Spitze bis zum ersten Wagen: Oberkante und Unterkante (Anteil der Wagenhoehe)
  OBEN: [0.26, 0.372, 0.453, 0.526, 0.595, 0.661, 0.727, 0.786, 0.837, 0.891, 0.93, 0.959, 0.981, 0.996],
  UNTEN: [0.186, 0.116, 0.015, 0.002, 0.0, -0.0, -0.0, 0.0, 0.001, -0.0, -0.0, -0.0, -0.0, -0.0],

  zurueck: function (strecke) {
    strecke.teile.forEach(function (t) {
      if (t.objekteVorher) t.objekte = t.objekteVorher;
      t.objekteVorher = null; t.bahn = 0; t.bahnTief = 0; t.ohneStelze = false;
    });
  },

  setzen: function (strecke, daten) {
    var M = this, S = daten.siedlung, teile = strecke.teile, N = teile.length;
    M.zurueck(strecke);
    if (!S) return;
    var zufall = Rennen.Werkzeug.zufallsfolge((daten.randSamen ^ 0x91a7e7) >>> 0), n, i, k, bis, enden = [], seite = zufall() < 0.5 ? -1 : 1, frei;
    function zwischen(b) { return b[0] + zufall() * (b[1] - b[0]); }
    function offen(a, b) { for (var q = a; q < b; q++) { var t = teile[(q + N) % N]; if (q >= N - 30 || q < 30 || t.tunnel || t.grab) return false; } return true; }
    // Bahn: ein paar lange Stuecke, nie gleich am Start, nie am Tunnel und nie ueber der Ziellinie
    var rest = Math.floor(N * M.ANTEIL);
    strecke.bahnen = [];
    for (n = M.AB; n < N - 260 && rest > 300;) {
      bis = n;
      while (bis < N - 40 && !teile[bis].tunnel && !teile[bis].grab && bis - n < Math.min(900, rest)) bis++;
      if (bis - n > 300) { for (i = n + 4; i < bis - 4; i++) { teile[i].bahn = seite; teile[i].ohneStelze = i < n + 44; } enden.push([n + 4, seite, S.bahn.fels], [bis - 5, seite, S.bahn.portal]); strecke.bahnen.push({ von: n + 4, bis: bis - 4 }); rest -= bis - n; seite = -seite; n = bis + Math.round(zwischen(M.LUECKE)); }
      else n = bis + 20;
    }
    function raeumen(q, s, a, b) {          // Platz schaffen: Randobjekte dieser Seite, die in den Bereich a bis b ragen, entfallen
      var t = teile[(q + N) % N];
      var rest = t.objekte.filter(function (o) { var w = daten.objekte[o.name].breite * (o.groesse || 1) / 2, v = o.versatz * s; return o.leben || v + w < a || v - w > b; });
      if (rest.length !== t.objekte.length) { if (!t.objekteVorher) t.objekteVorher = t.objekte; t.objekte = rest; }
    }
    for (n = 0; n < N; n++) if (teile[n].bahn) raeumen(n, teile[n].bahn, M.QUER - 0.25, M.QUER + M.BREIT + 0.25);
    // Tafelberge an den Enden der Bahn: vorn faehrt sie hinter einem Fels hervor, hinten durch ein Portal in den Fels hinein
    enden.forEach(function (e) {
      var typ = daten.objekte[e[2]], w = typ.breite / 2, m = M.QUER + M.BREIT / 2, t = teile[e[0]];
      for (var q = -16; q <= 8; q++) raeumen(e[0] + q, e[1], q < -3 ? m - 1.2 : m - w, m + w);
      if (!t.objekteVorher) t.objekteVorher = t.objekte;
      t.objekte = t.objekte.concat([{ name: e[2], versatz: e[1] * (m + (typ.mitte || 0) * typ.breite), groesse: 1, spiegel: e[1] < 0, leben: true }]);
    });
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
      if (S.faehre && i % 2 === 0) {                              // Landeplatz der Transportfaehre neben den Kuppeln
        var fb = daten.objekte[S.faehre].breite, fx = ab + typ.breite * g + 0.3;
        for (frei = -12; frei <= 3; frei++) raeumen(n + frei, k, fx, fx + fb);
        t.objekte = t.objekte.concat([{ name: S.faehre, versatz: k * (fx + fb / 2), groesse: 1, spiegel: k > 0, leben: true }]);
      }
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
    var weg = L.fort || y < -dw * 1.5; if (weg) L.quer = 0; if (weg && clipH > 0) return;
    sx += (o.versatz < 0 ? -1 : 1) * L.quer * einheit * 0.5;      // schraeg von aussen herein und wieder hinaus
    ctx.save();
    if (clipH > 0) { ctx.beginPath(); ctx.rect(0, 0, Z.breite, unten); ctx.clip(); }
    else { ctx.fillStyle = 'rgba(40,16,14,' + (0.34 / (1 + L.hoch)).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(sx, sy, dw * 0.42 / (1 + L.hoch * 0.3), dw * 0.05 / (1 + L.hoch * 0.3), 0, 0, 6.2832); ctx.fill(); }
    if (clipH <= 0) {                                         // Landeplatz: flache runde Platte mit Lichtrand
      var lx = sx - (o.versatz < 0 ? -1 : 1) * L.quer * einheit * 0.5;
      ctx.fillStyle = '#5b4a4c'; ctx.beginPath(); ctx.ellipse(lx, sy, dw * 0.56, dw * 0.062, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#3b3036'; ctx.beginPath(); ctx.ellipse(lx, sy - dw * 0.006, dw * 0.53, dw * 0.052, 0, 0, 6.2832); ctx.fill();
      for (var li = 0; li < 12; li++) { ctx.fillStyle = (li + Math.floor(zeit * 3)) % 4 ? '#8ff6ff' : '#ffffff'; ctx.beginPath(); ctx.arc(lx + Math.cos(li * 0.5236) * dw * 0.545, sy + Math.sin(li * 0.5236) * dw * 0.057, Math.max(0.6, dw * 0.007), 0, 6.2832); ctx.fill(); }
    }
    if (weg) { ctx.restore(); return; }
    this.schub(ctx, bew.schiff, sx, y - dh * 0.03, sy, dw, zeit, L.kraft, o.spiegel ? -1 : 1);
    Z.bildAn(typ.bild, o.spiegel, 1, sx - dw / 2, y - dh, dw, dh);
    ctx.restore();
  },

  // Je Runde faehrt ein Zug: in der ersten Runde auf dem ersten Stueck Bahn, in der naechsten auf dem zweiten und so weiter.
  // Er kommt am Anfang des Stuecks aus dem Fels, sobald man START Teilstuecke daneben faehrt, und ueberholt.
  takt: function (Z, z, lauf) {
    var M = this, B = Z.strecke.bahnen || [], R = Z.zugFahrt, b, q;
    if (!R || R.lauf !== lauf || z.zeitGesamt < R.seit) R = Z.zugFahrt = { lauf: lauf, runde: -1, seit: 0, von: null };
    if (!B.length || Z.probe) return;
    q = B.filter(function (x) { return x.bis - x.von > 450; });            // auf kurzen Stuecken waere er gleich wieder weg
    if (q.length) B = q;
    b = B[(Math.max(1, z.runde || 1) - 1) % B.length]; q = z.position / Z.strecke.segLaenge;
    if (R.runde !== z.runde && q > b.von + M.START && q < b.bis) { R.runde = z.runde; R.seit = z.zeitGesamt; R.von = b.von; R.bis = b.bis; }
  },
  // Stelle im Zug an diesem Teilstueck (0 = hinteres Ende); ausserhalb des Zugs eine Zahl ab ZUG
  zugOrt: function (Z, index, zeit) {
    var M = this, R = Z.zugFahrt, ort;
    if (Z.probe) { ort = ((index - zeit * M.TEMPO) % M.FOLGE + M.FOLGE) % M.FOLGE; return ort > M.FOLGE - 1 ? ort - M.FOLGE : ort; }
    if (!R || R.von === null || index < R.von || index > R.bis) return M.ZUG;
    ort = index - (R.von - M.ZUG + (zeit - R.seit) * M.TEMPO);
    return ort > -1 ? ort : M.ZUG;
  },

  // ein Stueck Bahn (je Teilstueck, von hinten nach vorn): Stelze, Schiene und, wenn gerade einer da ist, der Zug
  bahn: function (Z, t, tiefe, zeit, fern) {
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
    // Im Dunst bleibt alles deckend: erst der Umriss in Dunstfarbe, darauf blasser das Bild. Nur ganz am Ende der Sicht blendet es ein.
    var ein = Math.max(0, Math.min(1, (1 - fern) / 0.08)), deck = ein * Math.min(1, t.nebel * 1.9), dunst = Z.daten.farben.nebel;
    function vor(a0, a1, b0, b1, c0, c1, d0, d1) { if (deck >= ein) return; ctx.globalAlpha = ein; Z.polygon(a0, a1, b0, b1, c0, c1, d0, d1, dunst); ctx.globalAlpha = deck; }
    ctx.globalAlpha = deck;
    var W = Rennen.Tunnelwand, klein = a < 26, stufe = a > 500 ? 1 : a > 220 ? 2 : a > 90 ? 3 : 4, bild;
    // gemalte Seitenflaeche von Hoehe v0 bis v1, im Bild von u0 bis u1; ganz fern genuegt die Farbe
    function flaeche(pfad, farbe, h0, h1, k0, k1, u0, u1) {
      var m = klein ? null : W.muster(Z, pfad, stufe, Math.max(0, stufe - 1));
      vor(ax, y1(h0), bx, y2(k0), bx, y2(k1), ax, y1(h1));
      if (!m) { Z.polygon(ax, y1(h0), bx, y2(k0), bx, y2(k1), ax, y1(h1), farbe); return; }
      var tt = (t1 + t2) / 2, vu = Math.max(0, Math.min(0.98, (tt - h0) / (h1 - h0)));      // was im Boden steckt, fehlt unten
      if (y1(h1) >= y1(h0) - 0.3) return;
      W.fein(Z, m, [ax, y1(h0)], [ax, y1(h1)], [bx, y2(k0)], [bx, y2(k1)], u0, u1, vu, 1, a, b, 1);
    }
    if (t.index % M.STELZE === 0 && !t.ohneStelze && y1(0) > y1(uS) + 1 && (bild = Rennen.Bilder.holen(F.stelzeBild))) {      // Stelze
      var hs = Math.max(0, uS + 0.03 - t1) * a, ws = (uS + 0.03) * a * 200 / 494, ys = p.y - hs, sicht = Math.min(1, (y1(0) - ys) / hs);
      if (sicht > 0 && hs > 0.15 * a && deck < ein) { ctx.globalAlpha = ein; Z.bildAn(Z.umriss(bild), false, sicht, p.x + k * (M.QUER + M.BREIT / 2) * a - ws / 2, ys, ws, hs * sicht); ctx.globalAlpha = deck; }
      if (sicht > 0 && hs > 0.15 * a) Z.bildAn(Rennen.Zeichner.fein(bild, ws), false, sicht, p.x + k * (M.QUER + M.BREIT / 2) * a - ws / 2, ys, ws, hs * sicht);
    }
    vor(ax, y1(uS), bx, y2(uS), qx, y2(uS), ox, y1(uS));
    Z.polygon(ax, y1(uS), bx, y2(uS), qx, y2(uS), ox, y1(uS), F.unten);
    var ut = t.index % 8;
    flaeche(F.traegerBild, F.schiene, uS, o, uS, o, ut / 8, (ut + 1) / 8);
    Z.polygon(ax, y1(o - 0.035), bx, y2(o - 0.035), bx, y2(o - 0.012), ax, y1(o - 0.012), F.licht);
    // Zug: Stelle im Zug 0 (hinteres Ende) bis ZUG (vorderes Ende)
    var ort = M.zugOrt(Z, t.index, zeit);
    if (ort < M.ZUG) M.zug(Z, t, F, k, ort, Math.max(0, ort), Math.min(M.ZUG, ort + 1), t1, t2, stufe, klein, vor);
    ctx.globalAlpha = 1;
  },

  // Ein Stueck Zug von Stelle a bis b, raeumlich gebaut. Die Wagen sind Waende, die beiden Nasen geschlossene runde Koerper aus Ringen.
  // Gemalt wird nur, was der Strasse zugewandt ist; weil der Koerper rundum gewoelbt ist, verdeckt sich dabei nichts falsch.
  RINGE: [0, 0.04, 0.15, 0.35, 0.65, 1, 1.5, 2.2, 3, 4, 5, 6, 7.2, 8.6, 10, 11.5, 13], RINGE_FERN: [0, 0.3, 1.5, 4, 8, 13],
  zug: function (Z, t, F, k, ort, a, b, t1, t2, stufe, klein, vor) {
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
      vor(p1[0], p1[1], q1[0], q1[1], q2[0], q2[1], p2[0], p2[1]);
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
            vor(A[0], A[1], B[0], B[1], C[0], C[1], D[0], D[1]);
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

  // Am Horizont, fest am Panorama: ein grosser Raumhafen. Dort starten und landen alle Schiffe, auch die, die ueber den Himmel ziehen.
  // art: starten, landen (senkrecht), abflug (hebt ab und fliegt davon), ankunft (kommt von weit her und setzt auf), drehen (Radstation)
  horizont: function (Z, zeit, off, breite) {
    var D = Z.daten.siedlung.horizont, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, M = this, y0 = H / 2 + 2, hafen = Rennen.Bilder.holen(D.hafen.bild);
    function stelle(anteil, tun) { anteil = (anteil % 1 + 1) % 1; for (var x = anteil * breite - off; x < B + H * 0.9; x += breite) if (x > -H * 0.9) tun(x); }
    var hh = D.hafen.hoehe * H, hw = hafen ? hh * hafen.naturalWidth / hafen.naturalHeight : 0, boden = y0 + hh * D.hafen.tief;      // boden: Hoehe der Landeplaetze
    if (hafen) stelle(D.hafen.ort, function (x) { ctx.drawImage(Rennen.Zeichner.fein(hafen, hw), x - hw / 2, boden + hh * D.hafen.unter - hh, hw, hh); });
    D.schiffe.forEach(function (s, i) {
      var typ = Z.objekte[s.objekt], p = ((zeit + s.versatz) % (s.dauer + (s.pause || 0))) / s.dauer, f, h, alpha = 1, kraft, dx = 0, gr = 1, spiegel = false, rauch = 0;
      if (s.art === 'drehen') {                                // Radstation: eine schraeg gesehene Scheibe, die sich langsam dreht
        var rad = Rennen.Bilder.holen(s.bild); if (!rad) return;
        h = s.hoehe * H; p = (s.ort + zeit * s.tempo) % 1;
        stelle(p, function (x) {
          ctx.save(); ctx.globalAlpha = 0.80; ctx.translate(x, y0 - s.flug * H); ctx.rotate(-0.42); ctx.scale(1, 0.46); ctx.rotate(zeit * 0.16);
          ctx.drawImage(Rennen.Zeichner.fein(rad, h), -h / 2, -h / 2, h, h); ctx.restore();
        });
        return;
      }
      if (!typ) return;
      // Ausserhalb der Flugzeit steht das Schiff auf seinem Platz (vor dem Start und nach der Landung) oder ist fort
      var kommt = s.art === 'landen' || s.art === 'ankunft';
      if (p >= 1) { if (!kommt && p < 1 + (s.pause || 0) / s.dauer * 0.45) return; f = 0; alpha = kommt ? Math.min(1, (1 + (s.pause || 0) / s.dauer - p) * 8) : Math.min(1, (p - 1 - (s.pause || 0) / s.dauer * 0.45) * 8); kraft = 0; h = 0; }
      else {
        f = kommt ? 1 - p : p;                                 // 0 = am Boden, 1 = am Ziel
        kraft = f > 0.02 ? 1 : 0;
        if (s.art === 'starten' || s.art === 'landen') { h = f * f * (s.art === 'starten' ? 0.62 : 0.5); alpha = Math.min(1, (1 - f) / 0.10); rauch = s.art === 'starten' && f > 0.02 ? 1 : 0; }
        else {
          var auf = Math.min(1, f / 0.24), c = Math.max(0, (f - 0.16) / 0.84);
          auf = auf * auf * (3 - 2 * auf); h = 0.055 * auf + (s.flug - 0.055) * c * c * (3 - 2 * c); dx = s.weit * Math.pow(c, 1.7);
          gr = 1 - 0.65 * Math.max(0, (c - 0.5) / 0.5); alpha = Math.min(1, (1 - f) / 0.08); kraft = Math.max(0, 1 - c * 5) * (f > 0.02 ? 1 : 0);
          h += 0.004 * Math.sin(zeit * 0.9 + i) * auf;
        }
      }
      if (s.weit) spiegel = (kommt ? -s.weit : s.weit) * (s.blick || 1) < 0;      // blick: -1 = das Bild zeigt nach links, 1 = nach rechts
      var hoch = s.hoehe * H * gr, w = hoch / typ.verhaeltnis;
      stelle(D.hafen.ort + dx, function (x) {
        x += s.platz * hw;
        var y = boden - h * H, n, r;
        if (rauch) for (n = 0; n < 22; n++) {                  // Rauchfahne, die unten langsam verweht
          r = n / 22; var ry = y + (boden - y) * r;
          M.wolke(ctx, x + Math.sin(n * 2.3 + zeit * 0.4) * w * 0.10 * (1 + 3 * r * f), ry, w * (0.30 + 0.8 * r * f), w * (0.30 + 0.8 * r * f) * 1.5, 0.55 * alpha * (1 - r * 0.5) * (1 - f * 0.55));
        }
        ctx.globalAlpha = alpha;
        if (kraft && s.schiff) M.schub(ctx, s.schiff, x, y - hoch * 0.03, boden, w, zeit + i, kraft, spiegel ? -1 : 1);
        Z.bildAn(typ.bild, spiegel, 1, x - w / 2, y - hoch, w, hoch);
        ctx.globalAlpha = 1;
      });
    });
  }
};
