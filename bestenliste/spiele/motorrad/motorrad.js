// Motorradrennen: baut auf den Programmen des Autorennens auf (../rennen) und aendert dort keine Datei.
// Diese Datei laedt nach allen Rennprogrammen und vor spiel.js. Sie setzt Fahrer, Bilder, Fahrwerte und Schraeglage.
// Die Fahrer haben feste Farben. "Farbe" heisst in den Rennprogrammen hier: Nummer des Fahrers.

(function () {
  var R = window.Rennen, T = R.Technik, Z = R.Zeichner.prototype;
  var ORT = '../motorrad/bilder/', PX = 4, RAEDER = ORT + 'raeder.webp', FEUER = ORT + 'feuer.webp', STUFEN = 8;

  // hoch = Hoehe in Zeicheneinheiten (Auto = 100 breit), licht = Bremslicht [quer, Hoehe, Radius] in Anteilen des Bildes,
  // rad = Reifen im Bild [links von der Mitte, oben, breit, hoch], rohre = Auspuffenden [quer, Hoehe, Radius, Richtung der Flamme];
  // alles in Anteilen der Bildhoehe
  var FAHRER = [
    { id: 'schlange', ruf: 'Snake', sitz: [0.175, 0.52, 0.16, 0.71], weht: true, name: 'Schlange', farbe: '#2fae5a', hoch: 100, licht: [[0, 0.527, 9]],
      rad: [-0.072, 0.61, 0.16, 0.388], rohre: [[0.155, 0.72, 0.028, 0.25, 1]] },
    { id: 'astro', ruf: 'Astro', sitz: [0.15, 0.53, 0.18, 0.70], gelenke: [0.10, 0.448, 0.265, 0.50, 0.185, 0.70], name: 'Astronaut', farbe: '#ff8a3c', hoch: 98, licht: [[0, 0.55, 8]],
      rad: [-0.088, 0.57, 0.18, 0.428], rohre: [[-0.222, 0.772, 0.042, -0.18, 1], [0.222, 0.772, 0.042, 0.18, 1]] },
    { id: 'ritter', ruf: 'Knight', weht: true, name: 'Ritter', farbe: '#3f74d6', hoch: 106, licht: [[-0.27, 0.62, 6], [0.27, 0.62, 6]],
      rad: [-0.07, 0.75, 0.142, 0.248], rohre: [[-0.123, 0.687, 0.026, -0.3, 1], [-0.12, 0.765, 0.026, -0.2, 1], [0.123, 0.687, 0.026, 0.3, 1], [0.12, 0.765, 0.026, 0.2, 1]] },
    { id: 'katze', ruf: 'Kitty', name: 'Rennkatze', farbe: '#ff6fb0', hoch: 99, licht: [[0, 0.50, 9]],
      rad: [-0.075, 0.615, 0.158, 0.383], rohre: [[0.13, 0.712, 0.026, 0.25, 1]] },
    { id: 'blitz', ruf: 'Volt', name: 'Blitz', farbe: '#ffe03c', hoch: 101, licht: [[0, 0.51, 9]],
      rad: [-0.076, 0.605, 0.154, 0.393], rohre: [[0.128, 0.672, 0.023, 0.3, 1]] },
    { id: 'flamme', ruf: 'Fire', name: 'Flamme', farbe: '#ff9a3d', hoch: 99, licht: [[0, 0.56, 8]],
      rad: [-0.078, 0.61, 0.173, 0.388], rohre: [[-0.163, 0.707, 0.026, -0.3, 1], [0.157, 0.707, 0.026, 0.3, 1], [0.145, 0.777, 0.026, 0.2, 1]] },
    { id: 'hai', ruf: 'Shark', sitz: [0.135, 0.50, 0.135, 0.685], name: 'Hai', farbe: '#3fc3d6', hoch: 98, licht: [[0, 0.55, 8]],
      rad: [-0.077, 0.66, 0.159, 0.338], rohre: [[0.127, 0.728, 0.023, 0.25, 1]] },
    { id: 'wikinger', ruf: 'Viking', weht: true, name: 'Wikinger', farbe: '#c98a4b', hoch: 106, licht: [[-0.16, 0.60, 6], [0.16, 0.60, 6]],
      rad: [-0.07, 0.67, 0.136, 0.328], rohre: [[-0.128, 0.807, 0.028, -0.2, 1], [-0.104, 0.637, 0.022, -0.45, 1], [0.128, 0.807, 0.028, 0.2, 1], [0.107, 0.637, 0.022, 0.45, 1]] }
  ];
  function bild(i) { return ORT + FAHRER[i].id + '.webp'; }

  R.Autos.FARBEN = FAHRER.map(function (f) { return { name: f.name, oben: f.farbe, unten: f.farbe, dach: f.farbe }; });
  R.Autos.WAHL_FARBEN = FAHRER.length;         // acht Fahrer, die sieben anderen sind die Gegner

  // --- Welten: alle Welten des Autorennens. Spieler und Gegner fahren Motorrad, der Verkehr bleibt wie dort. ---
  var W = R.LandschaftWahl;
  W.reihenfolge.forEach(function (name) {
    var L = R.Landschaften[name], alt = L.fahrzeuge || {}, F = {}, n;
    for (n in alt) F[n] = alt[n];                          // eine Kopie: die beiden Wasserwelten teilen sich ein Feld
    F.kachel = F.motorrad = true; F.breite = 100; F.neigen = 0.5; F.flammen = { x: 0, y: 0 };
    F.grau = bild(0); F.maske = bild(1); F.farbig = FAHRER.map(function (f, i) { return bild(i); });
    F.verkehr = alt.verkehr || [];
    delete F.salto; delete F.blasen; delete F.massHoehe;
    L.fahrzeuge = F;
  });

  // Kennzeichen (Serie): hinten am Schutzblech, gleich ueber dem Reifen
  R.Zeichner.kennzeichenLage = function (welt, nr) { var f = FAHRER[nr]; return { y: (1 + f.hoch * (f.rad[1] + 0.02)) / (f.hoch + 6), b: 42 }; };

  // --- Fahrwerte: schmaler und wendiger als das Auto ---
  var WAND_HALB = 0.09, KONTAKT = 0.6;
  T.autoHalbBasis = 0.065;
  T.lenkTempo = 2.5;                                       // Auto 2,2
  R.Landschaften.bergpass.fahren.lenkFeder = 15;           // Auto 11: legt sich schneller in die Kurve
  R.Landschaften.bergpass.fahren.fliehkraft = 0.167;       // gleich starker Zug nach aussen wie beim Auto (0,19 x 2,2 / 2,5)
  R.Schwierigkeit.stufen.mittel.fliehkraft *= 2.2 / 2.5;   // dasselbe fuer die anderen Welten
  T.autoMassSetzen(1);
  // An der Wand bleibt Platz fuer die Schraeglage
  var wand = R.Fahren.wand;
  R.Fahren.wand = function () {
    var alt = T.autoHalb;
    T.autoHalb = WAND_HALB * T.autoMass * T.breitenFaktor;
    try { return wand.apply(this, arguments); } finally { T.autoHalb = alt; }
  };
  // Zwei Motorraeder kommen enger aneinander vorbei
  var kontakt = R.Rennlauf.autoKontakt;
  R.Rennlauf.autoKontakt = function () {
    var alt = T.autoBreite;
    T.autoBreite = alt * KONTAKT;
    try { return kontakt.apply(this, arguments); } finally { T.autoBreite = alt; }
  };

  // --- Bilder ---
  var mobil = R.Fahrzeuge.mobil;
  R.Fahrzeuge.mobil = function (daten, nr, bremst, spieler) {
    var F = daten.fahrzeuge;
    if (!F || !F.motorrad) return mobil(daten, nr, bremst, spieler);
    var f = FAHRER[nr] || FAHRER[0], q = R.Bilder.holen(bild(FAHRER.indexOf(f)));
    if (!q) return null;
    var c = document.createElement('canvas'), x = c.getContext('2d'), h = f.hoch * PX, b = h * q.naturalWidth / q.naturalHeight;
    c.width = 128 * PX; c.height = h + 6 * PX;
    c.oben = c.height - 5 * PX - h; c.hoch = h; c.breit = b;
    x.drawImage(q, (c.width - b) / 2, c.oben, b, h);
    if (bremst) f.licht.forEach(function (l) {
      var px = c.width / 2 + l[0] * b, py = c.oben + l[1] * h, r = l[2] * PX, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,60,40,0.95)'); g.addColorStop(0.4, 'rgba(255,40,30,0.8)'); g.addColorStop(1, 'rgba(255,40,30,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    });
    return c;
  };
  var pfade = R.Bilder.kachelPfade;
  R.Bilder.kachelPfade = function (welt) { return welt.fahrzeuge && welt.fahrzeuge.motorrad ? [welt.kachelbild].concat(welt.fahrzeuge.farbig) : pfade.call(R.Bilder, welt); };

  // Vorschau nur fuer die Welten, die es hier gibt (sonst wuerden die Bilder aller Autowelten mitgeladen)
  var vorschau = R.Bilder.vorschauPfade;
  R.Bilder.vorschauPfade = function (alle) {
    var nur = {};
    W.reihenfolge.forEach(function (n) { if (alle[n]) nur[n] = alle[n]; });
    return vorschau.call(R.Bilder, nur);
  };

  // Kunststuecke: Bildfolgen aus 3D-Modellen (flug.js: Lage der Auspuffe je Bild), nur fuer den eigenen Fahrer laden
  function flugBild(i, art) { return ORT + 'flug/' + FAHRER[i].id + '-' + art + '.webp'; }
  var rennPfade = R.Bilder.pfade;
  R.Bilder.pfade = function (welt) {
    var l = rennPfade.apply(R.Bilder, arguments), i = R.Garage.platz(0).farbe;
    return welt.fahrzeuge && welt.fahrzeuge.motorrad ? l.concat(FAHRER.map(function (f, n) { return beinBild(n); }), FAHRER.map(function (f, n) { return schenkelBild(n); }), FAHRER.map(function (f, n) { return rumpfBild(n); }), WEHT_ALLE, [RAEDER, FEUER, flugBild(i, 'salto'), flugBild(i, 'schraube'), flugBild(i, 'heben')]) : l;
  };
  var vorher = Z.saltoVorbereiten;
  Z.saltoVorbereiten = function (farbe) {
    var Z = this;
    if (!this.schlange) vorher.apply(this, arguments);
    else this.schlange.push(function () { vorher.call(Z, farbe); });
    FAHRER.map(function (f, n) { return beinBild(n); }).concat(FAHRER.map(function (f, n) { return schenkelBild(n); }), FAHRER.map(function (f, n) { return rumpfBild(n); }), WEHT_ALLE, [RAEDER, FEUER, flugBild(farbe, 'salto'), flugBild(farbe, 'schraube'), flugBild(farbe, 'heben')]).forEach(function (p) {
      function male() { var q = R.Bilder.holen(p); if (q) Z.ctx.drawImage(q, 0, 0, 2, 2); }
      if (Z.schlange) Z.schlange.push(male); else male();      // beim Laden in Haeppchen (zeichnen.js)
    });
  };
  R.Kunststuecke.DAUER = 0.5;                                // etwas ruhiger als beim Auto; zwei passen bei vollem Tempo weiter in einen Sprung

  // Unter Wasser kommen Luftblasen statt Flammen aus den Auspuffen. Lage nur aus Nummer und Zeit
  var nass = false, perle = null;
  function perlenBild() {
    if (perle) return perle;
    perle = document.createElement('canvas'); perle.width = perle.height = 48;
    var x = perle.getContext('2d'), g = x.createRadialGradient(24, 24, 6, 24, 24, 23);
    g.addColorStop(0, 'rgba(215,246,255,0.45)'); g.addColorStop(0.72, 'rgba(205,243,255,0.62)'); g.addColorStop(0.9, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(24, 24, 23, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(17, 16, 4.5, 0, Math.PI * 2); x.fill();
    return perle;
  }
  function blasen(ctx, x, y, r, dx, dy, lang, zeit, nr, n) {
    var b = perlenBild(), vorher = ctx.globalAlpha, l = Math.sqrt(dx * dx + dy * dy) || 1, i, t, q, g, w;
    dx /= l; dy /= l;
    for (i = 0; i < n; i++) {
      t = (zeit * 2.1 + i * 0.6180339 + nr * 0.37) % 1;
      q = ((i * 0.7548776 + nr * 0.4) % 1 - 0.5) * (r * 1.4 + lang * 0.55 * t);
      w = lang * 1.15 * t; g = r * (0.55 + 1.0 * t) * (0.7 + (i % 3) * 0.3);
      ctx.globalAlpha = vorher * (1 - t * t);
      ctx.drawImage(b, x + dx * w - dy * q - g, y + dy * w + dx * q - lang * 0.3 * t * t - g, g * 2, g * 2);
    }
    ctx.globalAlpha = vorher;
  }

  // Eine Flamme: Ansatz im Rohr bei (x, y), r = Radius des Rohrs, zeigt in Richtung (dx, dy), lang in Zeicheneinheiten
  function flamme(ctx, x, y, r, dx, dy, lang, zeit, nr) {
    if (nass) { blasen(ctx, x, y, r, dx, dy, lang, zeit, nr, 14); return; }
    var q = R.Bilder.holen(FEUER);
    if (!q) return;
    var w = q.naturalWidth / 8, h = q.naturalHeight, b = r * 4.6, l = lang / 0.88, k = Math.floor(zeit * 22 + nr * 3) % 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(-dx, dy));
    ctx.drawImage(q, k * w, 0, w, h, -b / 2, -l * 0.09, b, l);
    ctx.restore();
  }
  function flackern(zeit, i) { return 1 + 0.14 * Math.sin(zeit * 47 + i * 2.1) + 0.08 * Math.sin(zeit * 83 + i); }

  // Salto oder Schraube. Rueckwaerts und rechts stehen auf dem Blatt; vorwaerts laeuft rueckwaerts, links ist gespiegelt.
  function kunststueck(ctx, k, f, nr, trick, z) {
    var salto = trick.art.indexOf('salto') === 0, art = salto ? 'salto' : 'schraube', D = (R.MotorradFlug[f.id] || {})[art];
    if (!D) return false;
    var q = R.Bilder.holen(flugBild(nr, art)), n = D.bilder, p = trick.p;
    if (!q) return false;
    p -= Math.sin(2 * Math.PI * p) / (2 * Math.PI) * 0.35;    // sanft beginnen und enden
    var i = Math.round(p * n) % n;
    if (trick.art === 'salto-vor') i = (n - i) % n;
    folgenBild(ctx, D, q, i, D.zelle * f.hoch, k.mitte + D.y * D.zelle * f.hoch, trick.art === 'schraube-links', z);
    return true;
  }
  // Ein Bild einer Bildfolge mit den Turboflammen an den Auspuffen; u = Groesse der Zelle, y = Mitte der Zelle
  function folgenBild(ctx, D, q, i, u, y, gespiegelt, z) {
    var zw = q.naturalWidth / D.spalten, zh = q.naturalHeight / Math.ceil(D.bilder / D.spalten);
    var turbo = Math.min(1, z.turboAnteil * 1.2), alpha = ctx.globalAlpha;
    ctx.save();
    ctx.translate(0, y);
    if (gespiegelt) ctx.scale(-1, 1);
    function feuer(vorne) {
      if (turbo < 0.06) return;
      ctx.globalAlpha = alpha * turbo;
      D.rohre[i].forEach(function (t, j) { if (!!t[5] === vorne) flamme(ctx, t[0] * u, t[1] * u, t[2] * u, t[3], t[4], Math.max(t[2] * 5, Math.sqrt(t[3] * t[3] + t[4] * t[4])) * u * flackern(z.zeitGesamt, j), z.zeitGesamt, j); });
      ctx.globalAlpha = alpha;
    }
    feuer(false);
    ctx.drawImage(q, (i % D.spalten) * zw, Math.floor(i / D.spalten) * zh, zw, zh, -u / 2, -u / 2, u, u);
    feuer(true);
    ctx.restore();
  }

  // Zieleinlauf: die letzten Sekunden vor dem Ziel faehrt man nur auf dem Hinterrad. Nur das Bild aendert sich, nicht das Fahren.
  var ZIEL_ZEIT = 2, HOCH_ZEIT = 0.4, heben = { lauf: null, an: false, wert: 0, zeit: 0 };
  function hebenWert(z, zeit) {
    var l = R.Lauf, h = heben;
    if (h.lauf !== l) { h.lauf = l; h.an = false; h.wert = 0; h.zeit = zeit; }
    var dt = Math.max(0, Math.min(0.1, zeit - h.zeit)); h.zeit = zeit;
    if (!l || l.spieler !== z || (l.phase !== 'rennen' && l.phase !== 'ziel')) { h.an = false; h.wert = 0; return 0; }
    var stoert = z.flug || z.schleudern > 0 || z.tempo < T.hoechstTempo * 0.2;
    if (l.phase === 'rennen') h.an = !stoert && (l.gesamtWeg - z.weg) / Math.max(1, z.tempo) <= ZIEL_ZEIT;
    if (z.flug || z.schleudern > 0) h.wert = 0;
    else h.wert = Math.max(0, Math.min(1, h.wert + (h.an ? dt : -dt) / HOCH_ZEIT));
    return h.wert;
  }
  function hinterrad(ctx, f, nr, wert, z) {
    var D = (R.MotorradFlug[f.id] || {}).heben, q = D && R.Bilder.holen(flugBild(nr, 'heben'));
    if (!q) return false;
    var i = wert < 1 ? Math.round(wert * 11) : 12 + Math.floor(z.zeitGesamt * 18) % 12, u = D.zelle * f.hoch;
    folgenBild(ctx, D, q, i, u, 2 - (D.fuss[i] - 0.5) * u, false, z);
    return true;
  }

  // Knie raus: Das Bein auf der Kurveninnenseite kommt heraus, der Oberkoerper rueckt nach innen. k = -1 (links) bis 1 (rechts).
  // Kleine Ausschlaege: Das Bild wird in Abschnitten geschert gezeichnet: Huefte, Knie, Knoechel (Anteile der Bildhoehe).
  // Ab dann loest das gemalte Bein ab (<id>-schenkel.webp): Ober- und Unterschenkel drehen sich um Huefte, Knie und Fuss.
  var HUEFTE = 0.425, KNIE = 0.522, KNIE_BIS = 0.552, KNOECHEL = 0.69, RUMPF_AB = 0.47;
  function beinBild(i) { return ORT + FAHRER[i].id + '-bein.webp'; }
  var SITZ = [0.16, 0.522, 0.155, 0.70];                         // Knie und Fuss im Sitzen
  function schenkelBild(i) { return ORT + FAHRER[i].id + '-schenkel.webp'; }
  var GELENKE = [0.055, 0.452, 0.225, 0.498, 0.165, 0.70];      // Huefte, Knie, Fuss wie gemalt (x von der Mitte, y von oben)
  function knochen(ctx, q, n, H, a, b, c, d) {                   // Bild n, gemalt von a nach b, zeigt jetzt von c nach d
    var w0 = Math.atan2(b[1] - a[1], b[0] - a[0]), w1 = Math.atan2(d[1] - c[1], d[0] - c[0]);
    ctx.save();
    ctx.translate(c[0] * H, (c[1] - 1) * H); ctx.rotate(w1);
    ctx.scale(Math.hypot(d[0] - c[0], d[1] - c[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]), 1);
    ctx.rotate(-w0); ctx.translate(-a[0] * H, -a[1] * H);
    ctx.drawImage(q, n * 230, 0, 230, 256, -0.02 * H, 0.36 * H, 230 / 640 * H, 0.4 * H);
    ctx.restore();
  }
  function knieOrt(f, s) {                                       // Knie wandert von der Sitzhaltung nach aussen, der Fuss bleibt stehen
    var g = f.gelenke || GELENKE;
    var n = f.sitz || SITZ;
    return [n[0] + (g[2] - n[0]) * s, n[1] + (g[3] - n[1]) * s];
  }
  function beinHeraus(ctx, q, f, s, innen, H, v) {
    var g = f.gelenke || GELENKE, h = [g[0], g[1]], k = [g[2], g[3]], u = [g[4], g[5]], j = knieOrt(f, s), n = f.sitz || SITZ;
    ctx.save(); ctx.scale(innen, 1);
    knochen(ctx, q, 0, H, h, k, [h[0] + v, h[1]], j);
    knochen(ctx, q, 1, H, k, u, j, [n[2], n[3]]);
    ctx.restore();
  }
  function rumpfBild(i) { return ORT + FAHRER[i].id + '-rumpf.webp'; }
  // Umhang, Fell und Schlangenschwanz wehen: 12 Bilder (4 x 3) fuer das obere Stueck des Fahrers (Anteil OBEN der Hoehe)
  var OBEN = 0.62, WEHT = FAHRER.map(function (f, n) { return f.weht ? ORT + f.id + '-weht.webp' : null; });
  var WEHT_ALLE = WEHT.filter(Boolean);
  function wehend(ctx, q, n, von, bis, a, b, H, br) {
    var cb = q.width / 4, ch = q.height / 3, h;
    if (!von) von = 1.5 / ch * OBEN;                       // sonst scheint die Unterkante des Bildes darueber durch
    h = (bis - von) * H;
    ctx.save();
    ctx.transform(1, 0, (b - a) / h, 1, a, (von - 1) * H);
    ctx.drawImage(q, (n % 4) * cb, Math.floor(n / 4) * ch + von / OBEN * ch, cb, (bis - von) / OBEN * ch, -br * H / 2, 0, br * H, h + 0.15);
    ctx.restore();
  }
  function abschnitt(ctx, q, von, bis, a, b, H, sx, sw, dick, um) {      // Streifen von..bis, oben um a, unten um b nach rechts versetzt, um "um" herum breiter
    var h = (bis - von) * H, qh = q.naturalHeight || q.height, B = sw * H;
    ctx.save();
    ctx.transform(dick || 1, 0, (b - a) / h, 1, a + (dick ? um * (1 - dick) : 0), (von - 1) * H);
    ctx.drawImage(q, sx * q.width, von * qh, sw * qh, (bis - von) * qh, (sx - 0.5) * q.width / qh * H, 0, B, h + 0.15);
    ctx.restore();
  }
  function mitKnie(ctx, nr, k, e, bremst) {
    var f = FAHRER[nr], bein = R.Bilder.holen(beinBild(nr)), rumpf = R.Bilder.holen(rumpfBild(nr));
    if (!bein || !rumpf) return false;
    var H = f.hoch * e, br = bein.width / bein.height, innen = k > 0 ? 1 : -1, s = Math.abs(k);
    var schenkel = R.Bilder.holen(schenkelBild(nr)), neu = schenkel ? Math.max(0, Math.min(1, (s - 0.03) / 0.12)) : 0;
    var d = innen * (knieOrt(f, s)[0] - (f.sitz || SITZ)[0]) * H, v = innen * s * 0.035 * H, halb = 0.5, seite;
    for (seite = -1; seite <= 1; seite += 2) {
      var x = seite < 0 ? 0 : halb, w = halb * br, r = seite === innen ? d : 0;
      var dick = seite === innen ? 1 + 0.34 * s : 1, um = seite * 0.15 * H;      // schraeg gezeichnet wuerde das Bein duenner
      if (seite === innen && neu >= 1) continue;
      [[0.36, HUEFTE, 0, 0], [HUEFTE, KNIE, 0, r], [KNIE, KNIE_BIS, r, r], [KNIE_BIS, KNOECHEL, r, 0], [KNOECHEL, 0.8, 0, 0]].forEach(function (t) {
        abschnitt(ctx, bein, t[0], t[1], t[2], t[3], H, x, w, dick, um);
      });
    }
    if (neu > 0) {
      ctx.save(); ctx.globalAlpha *= neu;
      beinHeraus(ctx, schenkel, f, s, innen, H, s * 0.012);
      ctx.restore();
    }
    var weht = WEHT[nr] && R.Bilder.holen(WEHT[nr]), n = Math.floor(performance.now() / 1000 * 15 + nr * 5) % 12;
    if (weht) {
      abschnitt(ctx, rumpf, OBEN, 1, 0, 0, H, 0, br);
      wehend(ctx, weht, n, RUMPF_AB, OBEN, 0, 0, H, br);
      wehend(ctx, weht, n, 0, RUMPF_AB, v, 0, H, br);
    } else {
      abschnitt(ctx, rumpf, RUMPF_AB, 1, 0, 0, H, 0, br);
      abschnitt(ctx, rumpf, 0, RUMPF_AB, v, 0, H, 0, br);
    }
    var ganz = R.Bilder.holen(bild(nr)), quer = ganz ? ganz.width / ganz.height : 0.5;
    if (bremst) f.licht.forEach(function (l) { ctx.drawImage(lichtBild(), l[0] * H * quer - l[2] * e, (l[1] - 1) * H - l[2] * e, l[2] * 2 * e, l[2] * 2 * e); });
    return true;
  }
  var leuchte = null;
  function lichtBild() {
    if (leuchte) return leuchte;
    leuchte = document.createElement('canvas'); leuchte.width = leuchte.height = 64;
    var x = leuchte.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,60,40,0.95)'); g.addColorStop(0.4, 'rgba(255,40,30,0.8)'); g.addColorStop(1, 'rgba(255,40,30,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return leuchte;
  }
  // Knie folgt der Schraeglage etwas verzoegert, damit es nicht zappelt. neigung im Bogenmass
  var knie = new WeakMap();
  function knieWert(wer, neigung, zeit) {
    var m = knie.get(wer), a = Math.abs(neigung), ziel = a < 0.09 ? 0 : (neigung > 0 ? 1 : -1) * Math.min(1, (a - 0.09) / 0.26);
    if (!m) knie.set(wer, m = { wert: 0, zeit: zeit });
    var dt = Math.max(0, Math.min(0.1, zeit - m.zeit)); m.zeit = zeit;
    m.wert += (ziel - m.wert) * (1 - Math.exp(-9 * dt));
    return Math.abs(m.wert) < 0.03 ? 0 : m.wert;
  }

  // Drehender Hinterreifen ueber dem Fahrerbild (Fuss bei y = 0, wie autoBild). phase in Rillen
  function reifen(ctx, nr, phase, e) {
    var q = R.Bilder.holen(RAEDER), f = FAHRER[nr];
    if (!q) return;
    var w = q.naturalWidth / STUFEN, h = q.naturalHeight / FAHRER.length, r = f.rad, H = f.hoch * e;
    ctx.drawImage(q, Math.floor((phase % 1 + 1) % 1 * STUFEN) * w, nr * h, w, h, r[0] * H, (r[1] - 1) * H, r[2] * H, r[3] * H);
  }
  // Wie weit hat sich das Rad gedreht? Hoechstens ein Drittel Rille je Bild, sonst scheint es stillzustehen oder rueckwaerts zu laufen.
  var drehung = new WeakMap();
  function rollen(wer, tempo, zeit) {
    var m = drehung.get(wer), dt;
    if (!m) drehung.set(wer, m = { p: 0, zeit: zeit });
    dt = Math.max(0, Math.min(0.1, zeit - m.zeit)); m.zeit = zeit;
    m.p = (m.p + Math.min(0.34, dt * 17 * tempo / T.hoechstTempo)) % 1;
    return m.p;
  }

  // --- Schraeglage ---
  // Rempler: schlingern statt im Kreis drehen
  function schlingern(a) {
    if (!(a.schleudern > 0)) return 0;
    var p = 1 - a.schleudern / a.schleudernDauer;
    return a.drehRichtung * 0.6 * Math.sin(p * Math.PI * 5) * (1 - p);
  }

  // Die Raeder stehen in jeder Welt auf der Strasse: immer ein klarer Schatten (Boote und Raumschiffe haben einen weichen)
  function schatten(ctx, x, y, rx, ry) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Das eigene Motorrad. Wie Zeichner.zeichneAuto im Autorennen, aber mit drehendem Rad, Flammen aus den Rohren und 3D-Kunststuecken.
  Z.zeichneAuto = function (z, teil, anteil, tiefe) {
    var ctx = this.ctx, B = this.breite, H = this.hoehe, M = R.Werkzeug, F = this.daten.fahrzeuge;
    var nr = this.spielerAuto.farbe, f = FAHRER[nr], zeit = z.zeitGesamt;
    var s = tiefe / T.autoZ, u = T.autoBreite * s * T.strassenBreite * B / 2 / 100;
    var fuss = H / 2 - s * M.mische(teil.p1.kamera.y, teil.p2.kamera.y, anteil) * H / 2 - H * 0.03;
    var lehnen = z.lenkung * Math.min(1, z.tempo / (T.hoechstTempo * 0.5));
    var wackeln = z.nebenStrasse ? Math.sin(zeit * 45) * 0.03 * Math.min(1, z.tempo / (T.hoechstTempo * 0.3)) : 0;
    if (z.rutschen > 0) wackeln += Math.sin(z.rutschen * 28) * 0.07;
    if (z.wackler > 0) wackeln += Math.sin(z.wackler * 30) * 0.14 * z.wackler / R.Rampen.WACKLER_ZEIT;
    nass = !!this.daten.blasen;
    var phase = rollen(this.spielerAuto, z.tempo, zeit), k = knieWert(this.spielerAuto, z.schleudern > 0 || z.flug ? 0 : lehnen * F.neigen, zeit);
    ctx.save();
    ctx.translate(B / 2, fuss);
    ctx.scale(u, u);
    var sprung = z.hoehe > 0 ? s * z.hoehe * H / 2 / u : 0;
    if (z.flug) {                                              // Schatten zeigt, wo man landet
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath(); ctx.ellipse(0, -2, 36, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, -2, 44, 11, 0, 0, Math.PI * 2); ctx.stroke();
    } else schatten(ctx, 0, -2, 31, 9);
    if (z.landung > 0) R.Rampen.staub(ctx, z, this.daten);
    ctx.translate(0, -sprung);
    if (z.landung > 0) {                                       // kurzes Einfedern
      var E = R.Rampen.EINFEDERN, feder = Math.sin(Math.PI * Math.min(1, (1 - z.landung / E) * 1.6)) * (z.landung > E * 0.4 ? 1 : 0.4);
      ctx.scale(1 + 0.06 * feder, 1 - 0.10 * feder);
    }
    var dreh = schlingern(z);
    if (dreh) { ctx.translate(0, -35); ctx.rotate(dreh); ctx.translate(0, 35); }
    ctx.rotate(lehnen * F.neigen + wackeln);
    if (z.unverwundbar > 0 && z.schleudern <= 0 && Math.floor(z.unverwundbar * 10) % 2 === 0) ctx.globalAlpha = 0.5;
    if (z.funken > 0 && this.daten.wand) this.funkenSpaeter = true;

    var trick = z.flug && z.kunst && z.kunst.laeuft, deck = ctx.globalAlpha;
    var hoch = hebenWert(z, zeit);
    if (!(trick && kunststueck(ctx, R.KunstBild.koerper(this), f, nr, trick, z)) && !(hoch > 0 && hinterrad(ctx, f, nr, hoch, z))) {
      var bild = this.spielerBild(z.bremst), h = bild && 128 * bild.height / bild.width;
      if (bild) {
        if (!(k || FAHRER[nr].weht) || !mitKnie(ctx, nr, k, 1, z.bremst)) ctx.drawImage(bild, -64, 5 - h, 128, h);
        reifen(ctx, nr, phase, 1);
      }
      var turbo = Math.min(1, z.turboAnteil * 1.2);
      if (turbo > 0.06) {
        ctx.globalAlpha = deck * turbo;
        f.rohre.forEach(function (t, i) {
          flamme(ctx, t[0] * f.hoch, (t[1] - 1) * f.hoch, t[2] * f.hoch, t[3], t[4], (0.10 + t[2] * 5.2) * f.hoch * (0.5 + 0.5 * turbo) * flackern(zeit, i), zeit, i);
        });
        ctx.globalAlpha = deck;
      } else if (nass && z.tempo > T.hoechstTempo * 0.03) f.rohre.forEach(function (t, i) { blasen(ctx, t[0] * f.hoch, (t[1] - 1) * f.hoch, t[2] * f.hoch * 0.7, t[3], t[4], 0.14 * f.hoch, zeit * 0.5, i, 4); });
    }
    if (this.funkenSpaeter) { this.funkenLage = ctx.getTransform(); this.funkenSpaeter = false; }
    ctx.restore();
  };

  // Gegner legen sich nach der Kurve und ihrer Querfahrt; der Reifen bleibt dabei auf der Strasse
  var lage = new WeakMap();
  function wer(g) { return Object.getPrototypeOf(g) === Object.prototype ? g : Object.getPrototypeOf(g); }
  function gegnerLage(g, strecke) {
    var echt = wer(g);
    var m = lage.get(echt), jetzt = performance.now();
    if (!m) lage.set(echt, m = { wert: 0, x: echt.x, seit: jetzt });
    var dt = Math.min(0.1, (jetzt - m.seit) / 1000);
    if (dt > 0.004) {
      var teil = strecke.teile[Math.floor(((strecke.ziellinie * strecke.segLaenge + echt.weg) % strecke.laenge + strecke.laenge) % strecke.laenge / strecke.segLaenge)];
      var ziel = (teil ? teil.kurve * 0.055 : 0) + (echt.x - m.x) / dt * 0.35;
      ziel = Math.max(-0.45, Math.min(0.45, ziel)) * Math.min(1, echt.tempo / (T.hoechstTempo * 0.4));
      m.wert += (ziel - m.wert) * (1 - Math.exp(-6 * dt));
      m.x = echt.x; m.seit = jetzt;
    }
    return m.wert;
  }
  Z.zeichneGegner = function (g, t, tiefe) {
    var ctx = this.ctx, B = this.breite, H = this.hoehe, M = R.Werkzeug, a = g.zeichenAnteil;
    var s = M.mische(t.p1.schirm.scale, t.p2.schirm.scale, a);
    var sx = M.mische(t.p1.schirm.gx, t.p2.schirm.gx, a) + s * g.x * T.strassenBreite * B / 2;
    var sy = M.mische(t.p1.schirm.gy, t.p2.schirm.gy, a);
    var e = T.autoBreite * s * T.strassenBreite * B / 2 / 100;
    if (e * 100 < 3) return;
    var fuss = sy - H * 0.03 * (s / (tiefe / T.autoZ));
    var b = this.autoBild(g.form, g.farbe, g.bremst), bw = 128 * e, bh = bw * b.height / b.width;
    b = R.Zeichner.fein(b, bw);
    var alpha = Math.min(1, t.nebel * 2.2);
    if (g.unverwundbar > 0 && g.schleudern <= 0 && Math.floor(g.unverwundbar * 10) % 2 === 0) alpha *= 0.55;
    if (alpha < 1) ctx.globalAlpha = alpha;
    schatten(ctx, sx, fuss - 2 * e, 31 * e, 8 * e);
    ctx.save();
    ctx.translate(sx, fuss);
    var schraeg = gegnerLage(g, this.strecke), k = knieWert(wer(g), g.schleudern > 0 ? 0 : schraeg, performance.now() / 1000);
    ctx.rotate(schraeg + schlingern(g) + (g.rutschen > 0 ? Math.sin(g.rutschen * 28) * 0.07 : 0));
    if (!(k || FAHRER[g.farbe].weht) || e * 100 < 24 || !mitKnie(ctx, g.farbe, k, e, g.bremst)) ctx.drawImage(b, -bw / 2, 5 * e - bh, bw, bh);
    if (e * 100 > 24) reifen(ctx, g.farbe, rollen(wer(g), g.tempo, performance.now() / 1000), e);
    if (g.name && fuss - bh * 0.3 < t.hinten) this.namenszug(g.name, g.farbe, 0, 5 * e - bh, e, bh);      // Kennzeichen, neigt sich mit
    ctx.restore();
    if (alpha < 1) ctx.globalAlpha = 1;
  };

  // --- Ladebild: Saetze, die nur zu Auto, Boot oder Raumschiff passen, und Raeder, die rattern statt schweben ---
  var ANDERS = {
    'Der Beifahrer packt noch Eibrote ein.': 'Die Eibrote kommen unter den Sitz.', 'Die Scheibe wird freigekratzt.': 'Das Visier wird freigekratzt.',
    'Die Propeller werden entknotet.': 'Die Reifen bekommen Schwimmflügel.', 'Die Triebwerke räuspern sich.': 'Die Auspuffe räuspern sich.'
  };
  if (window.Ladebild) {
    var ladebild = window.Ladebild.neu;
    window.Ladebild.neu = function (o) {
      if (o && o.zeichen === 'ampel') {
        o.saetze = o.saetze.map(function (t) { return ANDERS[t] || t; });
        o.bewegung = 'rattern'; o.schluss = 'Danke fürs Warten! Bitte Helm auf.';
      }
      return ladebild.apply(this, arguments);
    };
  }

  // --- Serie (../rennen/serie.js): Jeder Fahrer hat einen festen Namen. Wechselt man den eigenen Fahrer, wechselt der Name mit ---
  if (R.Serie) {
    var farbenPruefen = R.Serie.farbenPruefen;
    R.Serie.farbenPruefen = function (s) {
      farbenPruefen.apply(this, arguments);
      R.Serie.NAMEN = s.gegner.map(function (g) { return FAHRER[g.farbe].ruf; });
    };
  }
  var abstandText = R.Rennlauf.abstandText;
  R.Rennlauf.abstandText = function () { return abstandText.apply(this, arguments).replace('Nächstes Auto', 'Nächster Fahrer'); };

  // --- Am PC: Escape ist auf jedem Bildschirm der sichtbare "Zurueck"-Knopf (auch in der Pause) ---
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var knopf = Array.prototype.filter.call(document.querySelectorAll('.zurueck-knopf'), function (k) {
      var r = k.getBoundingClientRect(), o = r.width && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return o && k.contains(o);                             // nur der Knopf, der wirklich obenauf liegt
    })[0];
    if (!knopf) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) knopf.click();
  }, true);

  // --- Fahrer waehlen (Startbild) ---
  // Die Wahl laeuft ueber die Farbknoepfe des Rennspiels, damit dort alles wie gewohnt mitzieht.
  function auswahlBauen() {
    var ort = document.getElementById('fahrer');
    FAHRER.forEach(function (f, i) {
      var k = document.createElement('button'), n = document.createElement('span'), p = document.createElement('img');
      k.type = 'button'; k.className = 'fahrer'; k.setAttribute('data-fahrer', i);
      k.style.setProperty('--farbe', f.farbe);
      p.src = ORT + f.id + '-seite.webp' + (document.documentElement.getAttribute('data-v') || ''); p.alt = ''; p.draggable = false;
      n.textContent = f.name;
      k.appendChild(p); k.appendChild(n);
      k.addEventListener('click', function () {
        var knopf = document.querySelector('#farben [data-farbe="' + i + '"]');
        if (knopf) { knopf.click(); document.getElementById('ein-fertig').click(); }
        zeigen();
      });
      ort.appendChild(k);
    });
    zeigen();
  }
  function zeigen() {
    var nr = R.Garage.platz(0).farbe, k = document.querySelectorAll('.fahrer'), i;
    for (i = 0; i < k.length; i++) { k[i].classList.toggle('gewaehlt', i === nr); k[i].setAttribute('aria-pressed', String(i === nr)); }
  }
  R.Motorrad = { heben: heben, mitKnie: mitKnie, FAHRER: FAHRER, auswahlBauen: auswahlBauen };
})();
