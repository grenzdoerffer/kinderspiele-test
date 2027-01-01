// Darstellung der Kunststuecke (nur das Bild; Regeln in kunststuecke.js).
// Es gibt nur Fahrzeugbilder von hinten.
//   Schraube: Drehung um die Laengsachse. Von hinten gesehen ist das eine Drehung in der Bildebene.
//   Salto:    Ueberschlag nach vorn oder hinten aus 12 Bildern (landschaft.fahrzeuge.salto), eingefaerbt wie das Standbild.
//             Welten ohne solche Bilder (gezeichnete Autos) drehen das Auto als Kasten: hinten das Auto selbst,
//             dazu eine schlichte Oberseite, Unterseite und Front.
// Alles in den Zeicheneinheiten des Spielerautos (Fuss bei y = 0, 100 Einheiten breit), y nach unten.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.KunstBild = (function () {

  var speicher = null, speicherKey = '';
  var blatt = null, blattKey = '';       // die eingefaerbten Salto-Bilder der laufenden Welt (nur eines im Speicher)

  function meldung(e) {
    var namen = e.fertig.map(function (a) { return a.indexOf('salto') === 0 ? 'Salto' : 'Schraube'; });
    if (e.wackelig) return 'Wackler!' + (e.sterne ? ' +' + e.sterne : '');
    return namen.join(' + ') + '! +' + e.sterne;
  }

  // Ausschnitt des Fahrzeugs im Bild (ohne Rand), in Bildpunkten
  function rahmenSuchen(c) {
    var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    var x0 = c.width, x1 = 0, y0 = c.height, y1 = 0, x, y;
    for (y = 0; y < c.height; y++)
      for (x = 0; x < c.width; x++)
        if (d[(y * c.width + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    return { x: x0, y: y0, b: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // Das Fahrzeug des Spielers: Bild, Ausschnitt, Masse und Art. Wird je Welt, Form und Farbe einmal gemacht.
  function koerper(zeichner) {
    var F = zeichner.daten.fahrzeuge, auto = zeichner.spielerAuto;
    var key = [zeichner.daten.landschaftName, auto.form, auto.farbe].join();
    if (key === speicherKey && speicher) return speicher;
    var k = { farbe: Rennen.Autos.FARBEN[auto.farbe] };
    var bild = F && Rennen.Fahrzeuge.mobil(F.leuchtfleck ? { fahrzeuge: ohneLicht(F) } : zeichner.daten, auto.farbe, false, true);
    if (bild) {
      var px = bild.width / 128;
      k.bild = bild;
      k.q = { x: (bild.width - bild.breit) / 2, y: bild.oben, b: bild.breit, h: bild.hoch };
      k.breit = bild.breit / px;
      k.stauch = F.mischen ? F.stauchen : 1;
      k.hoch = bild.hoch / px;
      k.unten = 5 - (bild.height - bild.oben - bild.hoch) / px;       // Unterkante unter dem Fuss
    } else {
      k.bild = Rennen.Objekte.autoBild(k.farbe, false, auto.form);     // 2 Bildpunkte je Einheit, Fuss 5 ueber dem Rand
      k.q = rahmenSuchen(k.bild);
      k.breit = k.q.b / 2;
      k.stauch = 1;
      k.hoch = k.q.h / 2;
      k.unten = 5 - (k.bild.height - k.q.y - k.q.h) / 2;
    }
    k.mitte = k.unten - k.hoch / 2;                                     // Drehpunkt
    k.lang = 108;                                                       // Laenge des Kastens (und Lage der Duesen)
    if (F && !bild) return k;                                           // Bilder noch nicht geladen (Seitenstart): nicht merken, sonst fehlt spaeter das Auto im Salto
    speicher = k;
    speicherKey = key;
    return k;
  }
  function ohneLicht(F) {
    var o = {}, n;
    for (n in F) o[n] = F[n];
    o.leuchtfleck = null;
    return o;
  }

  // Salto-Bilder einfaerben, vor dem Countdown (neuesRennen), damit beim ersten Sprung nichts ruckelt.
  // null = diese Welt hat keine (oder sie fehlen): dann der gezeichnete Kasten.
  function vorbereiten(daten, farbe) {
    var F = daten.fahrzeuge, S = F && F.salto;
    var grau = S && Rennen.Bilder.holen(S.grau), maske = S && Rennen.Bilder.holen(S.maske);
    if (!grau || !maske) return null;
    var key = S.grau + farbe;
    if (key !== blattKey) {
      if (blatt) blatt.width = blatt.height = 0;                        // alten Bildspeicher gleich freigeben
      blatt = Rennen.Fahrzeuge.faerben(grau, maske, farbe === 0 && F.rot || Rennen.Autos.FARBEN[farbe].oben);
      blattKey = blatt ? key : '';
    }
    return blatt;
  }

  // Welches der Bilder beim Anteil p der Umdrehung? Sie stehen in der Reihenfolge "Salto rueckwaerts".
  function bildNummer(art, p, n) {
    var i = Math.round(p * n) % n;
    return art === 'salto-vor' ? (n - i) % n : i;
  }

  // Salto aus den Bildern: in Bild 0 genau so breit wie das Standbild, Drehpunkt = Mitte der Zelle = Mitte des Standbilds
  function saltoBilder(ctx, k, S, sheet, art, p) {
    var i = bildNummer(art, p, S.bilder), zw = S.zelle[0], zh = S.zelle[1], m = k.breit / S.breiteRuhe;
    ctx.drawImage(sheet, (i % S.spalten) * zw, Math.floor(i / S.spalten) * zh, zw, zh,
      -zw * m / 2, k.mitte - zh * m * k.stauch / 2, zw * m, zh * m * k.stauch);
  }

  // --- Schraube ---
  function schraubeDrehen(ctx, k, art, p) {
    ctx.translate(0, k.mitte);
    ctx.rotate((art === 'schraube-links' ? -1 : 1) * 2 * Math.PI * p);
    ctx.translate(0, -k.mitte);
  }

  // --- Salto ---
  var ABSTAND = 420;       // Blickabstand (schwache Fluchtpunkt-Wirkung)

  // Punkt des Kastens (x rechts, y hoch, z nach vorn; Mitte = 0) nach der Drehung t aufs Bild
  function projektion(k, t) {
    var co = Math.cos(t), si = Math.sin(t);
    return function (x, y, z) {
      var yy = y * co - z * si, zz = y * si + z * co;
      var s = (ABSTAND - k.lang / 2) / (ABSTAND + zz);
      return [x * s, k.mitte - yy * s, zz];
    };
  }

  function vieleck(ctx, punkte, farbe) {
    ctx.fillStyle = farbe;
    ctx.beginPath();
    ctx.moveTo(punkte[0][0], punkte[0][1]);
    for (var i = 1; i < punkte.length; i++) ctx.lineTo(punkte[i][0], punkte[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  // Eine Seite des Kastens: ecken = oben links, oben rechts, unten rechts, unten links (von aussen gesehen)
  function seite(P, ecken) {
    var p = ecken.map(function (e) { return P(e[0], e[1], e[2]); }), i, a = 0;
    for (i = 0; i < 4; i++) a += p[i][0] * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * p[i][1];
    function ort(u, v) {       // u nach rechts, v nach unten (0 bis 1)
      var ox = p[0][0] + (p[1][0] - p[0][0]) * u, oy = p[0][1] + (p[1][1] - p[0][1]) * u;
      var ux = p[3][0] + (p[2][0] - p[3][0]) * u, uy = p[3][1] + (p[2][1] - p[3][1]) * u;
      return [ox + (ux - ox) * v, oy + (uy - oy) * v];
    }
    return { sichtbar: a > 1, ort: ort };
  }

  function form(ctx, S, farbe, uv) {
    vieleck(ctx, uv.map(function (q) { return S.ort(q[0], q[1]); }), farbe);
  }
  function kasten(ctx, S, farbe, u0, v0, u1, v1, ecke) {      // abgerundetes Rechteck
    var e = ecke === undefined ? 0.05 : ecke;
    form(ctx, S, farbe, [[u0 + e, v0], [u1 - e, v0], [u1, v0 + e], [u1, v1 - e], [u1 - e, v1], [u0 + e, v1], [u0, v1 - e], [u0, v0 + e]]);
  }
  function kreis(ctx, S, farbe, u, v, ru, rv) {
    var l = [], i;
    for (i = 0; i < 14; i++) l.push([u + ru * Math.cos(i / 14 * 6.2832), v + rv * Math.sin(i / 14 * 6.2832)]);
    form(ctx, S, farbe, l);
  }

  function oberseite(ctx, S, k) {
    var f = k.farbe, glas = '#8fd3ff';
    form(ctx, S, f.unten, [[0.24, 0], [0.76, 0], [0.9, 0.12], [0.9, 0.95], [0.82, 1], [0.18, 1], [0.1, 0.95], [0.1, 0.12]]);
    kasten(ctx, S, f.oben, 0.16, 0.04, 0.84, 0.96, 0.08);
    form(ctx, S, glas, [[0.26, 0.3], [0.74, 0.3], [0.79, 0.46], [0.21, 0.46]]);
    kasten(ctx, S, f.dach, 0.21, 0.46, 0.79, 0.72, 0.04);
    form(ctx, S, glas, [[0.22, 0.73], [0.78, 0.73], [0.73, 0.84], [0.27, 0.84]]);
    kasten(ctx, S, 'rgba(255,255,255,0.75)', 0.46, 0.05, 0.54, 0.28, 0.02);
  }

  function unterseite(ctx, S, k) {
    kasten(ctx, S, '#161a21', -0.04, 0.08, 0.17, 0.33, 0.05); kasten(ctx, S, '#161a21', 0.83, 0.08, 1.04, 0.33, 0.05);
    kasten(ctx, S, '#161a21', -0.04, 0.66, 0.2, 0.95, 0.05); kasten(ctx, S, '#161a21', 0.8, 0.66, 1.04, 0.95, 0.05);
    kasten(ctx, S, k.farbe.unten, 0.15, 0.02, 0.85, 0.98, 0.1);
    kasten(ctx, S, '#3a404c', 0.22, 0.08, 0.78, 0.92, 0.06);
    kasten(ctx, S, '#aab3c0', 0.14, 0.19, 0.86, 0.23, 0.01);              // Achsen
    kasten(ctx, S, '#aab3c0', 0.14, 0.79, 0.86, 0.83, 0.01);
    kasten(ctx, S, '#6d7685', 0.4, 0.3, 0.6, 0.55, 0.04);                 // Motor und Auspuff
    kasten(ctx, S, '#c7ced8', 0.6, 0.45, 0.66, 1, 0.02);
  }

  function front(ctx, S, k) {
    var f = k.farbe;
    kasten(ctx, S, '#161a21', 0.05, 0.7, 0.22, 1, 0.04); kasten(ctx, S, '#161a21', 0.78, 0.7, 0.95, 1, 0.04);
    kasten(ctx, S, f.dach, 0.2, 0.04, 0.8, 0.5, 0.1);
    kasten(ctx, S, '#8fd3ff', 0.26, 0.12, 0.74, 0.42, 0.06);
    kasten(ctx, S, f.oben, 0.08, 0.42, 0.92, 0.82, 0.1);
    kreis(ctx, S, '#fff6b0', 0.22, 0.57, 0.08, 0.09); kreis(ctx, S, '#fff6b0', 0.78, 0.57, 0.08, 0.09);
    kasten(ctx, S, '#232a35', 0.34, 0.6, 0.66, 0.74, 0.03);
  }

  // Heck: das echte Bild, in Streifen, damit es sich nach hinten verjuengt
  function heck(ctx, S, k) {
    var n = 10, i, l, r, u;
    for (i = 0; i < n; i++) {
      l = S.ort(0, (i + 0.5) / n); r = S.ort(1, (i + 0.5) / n);
      u = S.ort(0, i / n)[1];
      var h = S.ort(0, (i + 1) / n)[1] - u;
      if (h <= 0) continue;
      ctx.drawImage(k.bild, k.q.x, k.q.y + k.q.h * i / n, k.q.b, k.q.h / n, l[0], u, r[0] - l[0], h + 0.4);
    }
  }

  function salto(ctx, k, art, p, daten, farbe) {
    var sheet = vorbereiten(daten, farbe);
    if (sheet) { saltoBilder(ctx, k, daten.fahrzeuge.salto, sheet, art, p); return; }
    var t = (art === 'salto-vor' ? 1 : -1) * 2 * Math.PI * p, P = projektion(k, t);
    var b = k.breit / 2, h = k.hoch / 2, l = k.lang / 2;
    var seiten = [
      [seite(P, [[-b, h, l], [b, h, l], [b, h, -l], [-b, h, -l]]), oberseite],
      [seite(P, [[b, -h, l], [-b, -h, l], [-b, -h, -l], [b, -h, -l]]), unterseite],
      [seite(P, [[b, h, l], [-b, h, l], [-b, -h, l], [b, -h, l]]), front],
      [seite(P, [[-b, h, -l], [b, h, -l], [b, -h, -l], [-b, -h, -l]]), heck]
    ];
    for (var i = 0; i < seiten.length; i++) if (seiten[i][0].sichtbar) seiten[i][1](ctx, seiten[i][0], k);
  }

  // Turboflammen waehrend eines Saltos: die Duesen sitzen am Heck und drehen sich mit.
  // fl = Lage der Duesen wie im Stand, len(k) = Flammenlaenge links und rechts. vorne: nur zeichnen, wenn die Duesen uns zugewandt sind
  function flammen(ctx, k, art, p, fl, laengen, vorne) {
    var t = (art === 'salto-vor' ? 1 : -1) * 2 * Math.PI * p, P = projektion(k, t);
    var l = k.lang / 2, y = k.mitte - fl.y;
    if ((P(0, y, -l)[2] <= 0) !== vorne) return;
    [-1, 1].forEach(function (s, i) {
      var x = s * fl.x, len = laengen[i];
      function zunge(breit, lang, farbe) {
        var a = P(x - breit, y, -l), b = P(x - breit * 0.8, y - lang * 0.6, -l - lang * 0.6), c = P(x, y - lang, -l - lang);
        var d = P(x + breit * 0.8, y - lang * 0.6, -l - lang * 0.6), e = P(x + breit, y, -l);
        ctx.fillStyle = farbe;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]);
        ctx.quadraticCurveTo(d[0], d[1], e[0], e[1]);
        ctx.closePath();
        ctx.fill();
      }
      zunge(10, len, '#ff8a1c');
      zunge(5, len * 0.6, '#ffe27a');
    });
  }

  // Ort einer Blase hinter den Duesen waehrend eines Saltos (fahrzeuge.js, strahl). vorne wie bei flammen.
  function duesenOrt(k, art, p, fl, vorne) {
    var t = (art === 'salto-vor' ? 1 : -1) * 2 * Math.PI * p, P = projektion(k, t);
    var l = k.lang / 2, y = k.mitte - fl.y;
    if ((P(0, y, -l)[2] <= 0) !== vorne) return function () { return null; };
    return function (s, x, weg) { return P(s * (fl.x + x), y - weg * 0.6, -l - weg * 0.6); };
  }

  return { duesenOrt: duesenOrt, meldung: meldung, koerper: koerper, vorbereiten: vorbereiten, bildNummer: bildNummer, schraubeDrehen: schraubeDrehen, salto: salto, flammen: flammen };
})();
