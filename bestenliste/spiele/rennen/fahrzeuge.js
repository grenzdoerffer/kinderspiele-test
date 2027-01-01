// Eigene Fahrzeuge einer Landschaft (Feld "fahrzeuge"): Schneemobile oder Buggys fuer Spieler und Gegner,
// Pistenraupen oder Laster als Verkehr. Unter Wasser: Tauchboote (landschaft-tauchboote.js).
// Die Bilder werden einmal fertig gemacht (auch das Einfaerben) und dann nur noch skaliert.
// Jede Flaeche ist 128 Einheiten breit, der Fuss liegt 5 Einheiten ueber dem unteren Rand (wie bei den Autos).
// Fehlt ein Bild, kommt null zurueck und das Spiel nimmt das Auto.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Fahrzeuge = (function () {
  var PX = 4;             // Bildpunkte je Einheit (das eigene Fahrzeug ist auf dem iPad gut 400 Bildpunkte breit)
  var BREITE = 100;       // Fahrzeugbreite in Einheiten (Trefferflaeche bleibt die des Autos)
  var STAUCHEN = 0.86;    // Pistenraupe etwas flacher, damit sie nicht zu viel verdeckt

  function holen(p) { return Rennen.Bilder && Rennen.Bilder.holen(p); }

  function flaeche(b, h) {
    var c = document.createElement('canvas');
    c.width = b;
    c.height = h;
    return c;
  }

  // graues Schneemobil: nur die lackierten Stellen (Maske) in der Farbe, Helligkeit bleibt
  function faerben(grau, maske, farbe) {
    var w = grau.naturalWidth, h = grau.naturalHeight;
    var c = flaeche(w, h), x = c.getContext('2d'), m = flaeche(w, h).getContext('2d');
    x.drawImage(grau, 0, 0);
    m.drawImage(maske, 0, 0, w, h);
    try {
      var bild = x.getImageData(0, 0, w, h), d = bild.data, md = m.getImageData(0, 0, w, h).data;
      var n = parseInt(farbe.slice(1), 16), f = [n >> 16, n >> 8 & 255, n & 255], i, k, a, hell, v;
      for (i = 0; i < d.length; i += 4) {
        a = md[i + 3] / 255;
        if (!a) continue;
        hell = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 175;
        for (k = 0; k < 3; k++) {
          v = hell <= 1 ? f[k] * hell : f[k] + (255 - f[k]) * Math.min(1, (hell - 1) * 1.6);
          d[i + k] += (v - d[i + k]) * a;
        }
      }
      x.putImageData(bild, 0, 0);
      m.canvas.width = m.canvas.height = 0;                // Maske gleich hergeben
    } catch (e) { return null; }
    return c;
  }

  // Licht unter einem schwebenden Fahrzeug. (mx, my) = Mitte, px = Bildpunkte je Einheit
  function licht(x, farbe, mx, my, px) {
    x.save();
    x.translate(mx, my);
    x.scale(1, 0.14);
    var g = x.createRadialGradient(0, 0, 0, 0, 0, 56 * px);
    g.addColorStop(0, farbe);
    g.addColorStop(1, 'rgba(90,230,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 56 * px, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  // weicher Schatten und eine Luftblase: einmal zeichnen, danach nur noch skalieren
  var schattenBild = null, blaseBild = null;
  function schatten(x, mx, my, rx, ry) {
    if (!schattenBild) {
      schattenBild = flaeche(128, 128);
      var c = schattenBild.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(0,10,30,0.50)');
      g.addColorStop(0.55, 'rgba(0,10,30,0.34)');
      g.addColorStop(1, 'rgba(0,10,30,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }
    x.drawImage(schattenBild, mx - rx * 1.15, my - ry * 1.5, rx * 2.3, ry * 3);
  }

  function blase() {
    if (blaseBild) return blaseBild;
    blaseBild = flaeche(48, 48);
    var c = blaseBild.getContext('2d');
    c.fillStyle = 'rgba(200,245,255,0.30)';
    c.strokeStyle = 'rgba(240,253,255,0.95)';
    c.lineWidth = 4;
    c.beginPath(); c.arc(24, 24, 21, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(17, 16, 6, 0, Math.PI * 2); c.fill();
    return blaseBild;
  }

  // Luftblasen der zwei Propeller. ort(seite, x, y) liefert die Stelle (x nach aussen, y nach unten, von der Propellermitte)
  // oder null. tempo 0..1: ohne Fahrt keine Blasen. Lage nur aus Nummer und Zeit, nichts wird gespeichert.
  function blasen(x, ort, zeit, tempo) {
    if (tempo <= 0.02) return;
    var b = blase(), vorher = x.globalAlpha, s, i, t, p, r;
    for (s = -1; s <= 1; s += 2) {
      for (i = 0; i < 4; i++) {
        t = (zeit * 1.1 + i / 4 + (s > 0 ? 0.13 : 0)) % 1;
        p = ort(s, 9 + 9 * t + 3 * Math.sin(zeit * 5 + i * 2 + s), 4 - 34 * t);
        if (!p) continue;
        r = 1.6 + 2.2 * t + (i % 2);
        x.globalAlpha = vorher * Math.min(1, tempo * 3) * (1 - t) * 0.95;
        x.drawImage(b, p[0] - r, p[1] - r, r * 2, r * 2);
      }
    }
    x.globalAlpha = vorher;
  }

  // Turbo: kraeftiger Blasenstrahl nach hinten (statt Flammen), staerke 0..1
  function strahl(x, ort, zeit, staerke) {
    var b = blase(), vorher = x.globalAlpha, s, i, t, p, r, h;
    for (s = -1; s <= 1; s += 2) {
      // heller Kern, damit der Strahl auch klein gut zu sehen ist
      var m = ort(s, 0, 2), l = ort(s, -9, 46), c = ort(s, 0, 58), q = ort(s, 9, 46);
      if (m && l && c && q) {
        x.globalAlpha = vorher * staerke * 0.40;
        x.fillStyle = '#c8f4ff';
        x.beginPath();
        x.moveTo(m[0], m[1]);
        x.quadraticCurveTo(l[0], l[1], c[0], c[1]);
        x.quadraticCurveTo(q[0], q[1], m[0], m[1]);
        x.fill();
      }
      for (i = 0; i < 22; i++) {
        t = (zeit * 2.3 + i * 0.6180339) % 1;
        h = (i * 0.7548776 + (s > 0 ? 0.4 : 0)) % 1 - 0.5;
        p = ort(s, h * (7 + 24 * t), 3 + 56 * t);
        if (!p) continue;
        r = 2.6 + 6 * t * (0.6 + (i % 3) * 0.3);
        x.globalAlpha = vorher * staerke * (1 - t * t);
        x.drawImage(b, p[0] - r, p[1] - r, r * 2, r * 2);
      }
    }
    x.globalAlpha = vorher;
  }

  // F (wahlweise): schweben = Abstand zum Boden, leuchtfleck = Farbe des Lichts darunter (Raumschiffe)
  function setzen(quelle, stauchen, F, breite) {
    var B = breite || BREITE;           // gezeichnete Breite in Einheiten
    var w = quelle.naturalWidth || quelle.width, h = quelle.naturalHeight || quelle.height;
    var hoch = B * h / w * stauchen;
    var frei = F && F.schweben || 0;
    var c = flaeche(128 * PX, Math.round((hoch + 6 + frei) * PX));
    var x = c.getContext('2d');
    if (F && F.leuchtfleck) licht(x, F.leuchtfleck, c.width / 2, c.height - 8 * PX, PX);
    c.oben = c.height - (5 + frei) * PX - hoch * PX;     // wo im Bild das Fahrzeug beginnt
    x.drawImage(quelle, (128 - B) / 2 * PX, c.oben, B * PX, hoch * PX);
    c.hoch = hoch * PX;
    c.breit = B * PX;
    c.lage = { x: (128 - B) / 2 * PX, y: c.oben, sx: B * PX / w, sy: hoch * PX / h };      // Bildpunkt im Ausgangsbild -> hier (fahrer.js)
    return c;
  }

  function leuchte(x, px, py, r, farbe) {
    var g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, farbe);
    g.addColorStop(0.45, farbe);
    g.addColorStop(1, 'rgba(255,60,0,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fill();
  }

  return {
    faerben: faerben,
    licht: licht,
    schatten: schatten,
    blasen: blasen,
    strahl: strahl,
    // farbe: Nummer in Rennen.Autos.FARBEN; spieler: immer das eingefaerbte graue Schneemobil
    mobil: function (daten, farbe, bremst, spieler) {
      var F = daten.fahrzeuge;
      if (!F) return null;
      var quelle = !spieler && holen(F.farbig[F.mischen ? farbe % F.farbig.length : farbe]);
      if (!quelle) {
        var grau = holen(F.grau), maske = holen(F.maske);
        quelle = grau && maske && faerben(grau, maske, farbe === 0 && F.rot || Rennen.Autos.FARBEN[farbe].oben);
      }
      if (!quelle) return null;
      var c = setzen(quelle, F.mischen ? F.stauchen : 1, F, F.breite);
      if (quelle.getContext) quelle.width = quelle.height = 0;      // eingefaerbte Zwischenfassung
      // Bremslicht: [Anteil der Breite von der Mitte, Anteil der Hoehe, Radius]; ohne Angabe wie beim Schneemobil
      if (bremst) (F.bremse || [[0, 0.615, 13]]).forEach(function (l) {
        leuchte(c.getContext('2d'), c.width / 2 + l[0] * c.breit, c.oben + c.hoch * l[1], l[2] * PX, 'rgba(255,40,30,0.95)');
      });
      return c;
    },

    // Pistenraupe von hinten; blink: -1 links, 1 rechts, 0 aus
    verkehr: function (daten, farbe, blink, form, marke) {
      var F = daten.fahrzeuge;
      var nr = F && F.mischen ? farbe * 3 + Rennen.Verkehr.FORMEN.indexOf(form) : farbe;
      if (marke && F && F.marke) nr = F.marke.wie;                // Lampen und Breite wie dieses Verkehrsbild
      var foto = F && holen(marke && F.marke ? F.marke.bild : F.verkehr[nr % F.verkehr.length]);
      if (!foto) return null;
      var i = nr % F.verkehr.length, B = F.verkehrBreite ? F.verkehrBreite[i] : BREITE;
      var c = setzen(foto, F.stauchen || STAUCHEN, F, B), l = F.blinker || { x: 0.27, y: 0.15 };
      if (l.length) l = l[i];     // je Verkehrsbild eigene Lampen
      if (blink) leuchte(c.getContext('2d'), c.width / 2 + blink * B * l.x * PX, c.oben + c.hoch * l.y, 10 * PX, 'rgba(255,190,0,1)');
      return c;
    }
  };
})();
