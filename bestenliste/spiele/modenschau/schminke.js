// Schminke: weiche Flächen, die mit "multiplizieren" auf das Gesicht gelegt werden.
// Umrisse in Bildpunkten von gesicht.webp. Die kleine Figur benutzt dieselben Umrisse, verkleinert.
var SCHMINKE = (function () {
  var ARTEN = {
    lid: {
      name: 'Lidschatten', weich: 7.5, staerken: [0.38, 0.6, 0.85],
      farben: [['champagner', 'Champagner', '#d9b07a'], ['rose', 'Rosé', '#cf7f8d'], ['kupfer', 'Kupfer', '#b45c35'],
        ['bronze', 'Bronze', '#8b6736'], ['taupe', 'Taupe', '#8b716c'], ['pflaume', 'Pflaume', '#7a4672'],
        ['nachtblau', 'Nachtblau', '#47528c'], ['smaragd', 'Smaragd', '#2f7a68'], ['rauch', 'Rauchgrau', '#666573']],
      formen: [
        [[438,667.5],[450,637.5],[487.5,615],[532.5,615],[577.5,648],[576,675],[540,654],[502.5,645],[468,654]],
        [[720,675],[723,645],[762,615],[810,615],[843,637.5],[861,666],[828,654],[792,645],[753,654]]]
    },
    rouge: {
      name: 'Rouge', weich: 30, staerken: [0.3, 0.5, 0.72],
      farben: [['pfirsich', 'Pfirsich', '#ff9e78'], ['apricot', 'Apricot', '#f5ad6c'], ['rose', 'Rosé', '#fb8398'],
        ['pink', 'Pink', '#f75c91'], ['koralle', 'Koralle', '#fa6a58'], ['himbeere', 'Himbeere', '#dc446c'],
        ['terrakotta', 'Terrakotta', '#c96646'], ['beere', 'Beere', '#b14b78']],
      ellipsen: [[450,817.5,72,39,25], [843,817.5,72,39,-25]]
    },
    lippen: {
      name: 'Lippenstift', weich: 3.75, staerken: [0.4, 0.65, 0.92],
      farben: [['nude', 'Nude', '#cd8272'], ['rose', 'Rosé', '#d9627c'], ['pink', 'Pink', '#da3575'],
        ['koralle', 'Koralle', '#ea5844'], ['kirschrot', 'Kirschrot', '#d0141f'], ['klassikrot', 'Klassikrot', '#aa0d28'],
        ['beere', 'Beere', '#94205a'], ['pflaume', 'Pflaume', '#6d1b48'], ['zimt', 'Zimt', '#9a4128']],
      formen: [[[537,930],[592.5,916.5],[630,912],[648,918],[667.5,912],[705,916.5],[762,928.5],[727.5,966],[690,990],[645,996],[600,988.5],[567,963]]]
    }
  };
  // Lage des kleinen Gesichts auf der Figur: Punkt_klein = Punkt_groß * s + (dx, dy)
  var KLEIN = { s: 0.23, dx: 499.35, dy: 92.85 };
  // Dasselbe auf den Bildern in klein/ (ein Drittel) für die Lookbook-Kacheln
  var KACHEL = { s: KLEIN.s / 3, dx: KLEIN.dx / 3, dy: KLEIN.dy / 3 };
  var GROSS = { s: 1, dx: 0, dy: 0 };

  function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // Eigener Weichzeichner (dreimal Mittelwert), weil Safari ctx.filter nicht kennt.
  function weichzeichnen(a, w, h, r) {
    if (r < 1) return;
    var b = new Float32Array(a.length);
    function lauf(von, nach, n, zeilen, schritt, sprung) {
      for (var z = 0; z < zeilen; z++) {
        var s = 0, o = z * sprung, i;
        for (i = 0; i <= r && i < n; i++) s += von[o + i * schritt];
        for (i = 0; i < n; i++) {
          nach[o + i * schritt] = s / (2 * r + 1);
          if (i + r + 1 < n) s += von[o + (i + r + 1) * schritt];
          if (i - r >= 0) s -= von[o + (i - r) * schritt];
        }
      }
    }
    for (var k = 0; k < 3; k++) { lauf(a, b, w, h, 1, w); lauf(b, a, h, w, w, 1); }
  }

  var masken = {};
  // Eine Maske je Art und Größe, nur einmal berechnet.
  function maske(art, lage) {
    var key = art + lage.s;
    if (masken[key]) return masken[key];
    var A = ARTEN[art], s = lage.s, punkte = [];
    (A.formen || []).forEach(function (f) { punkte = punkte.concat(f); });
    (A.ellipsen || []).forEach(function (e) { punkte.push([e[0] - e[2], e[1] - e[2]], [e[0] + e[2], e[1] + e[2]]); });
    var xs = punkte.map(function (p) { return p[0] * s + lage.dx; }), ys = punkte.map(function (p) { return p[1] * s + lage.dy; });
    var sigma = A.weich * s, r = Math.max(0, Math.round(sigma - 0.5)), rand = 3 * r + 3;
    var x = Math.floor(Math.min.apply(null, xs)) - rand, y = Math.floor(Math.min.apply(null, ys)) - rand;
    var w = Math.ceil(Math.max.apply(null, xs)) + rand - x, h = Math.ceil(Math.max.apply(null, ys)) + rand - y;
    var c = leinwand(w, h), g = c.getContext('2d');
    g.setTransform(s, 0, 0, s, lage.dx - x, lage.dy - y);
    g.fillStyle = '#fff';
    (A.formen || []).forEach(function (f) {
      g.beginPath();
      f.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.closePath(); g.fill();
    });
    (A.ellipsen || []).forEach(function (e) {
      g.beginPath(); g.ellipse(e[0], e[1], e[2], e[3], e[4] * Math.PI / 180, 0, 2 * Math.PI); g.fill();
    });
    var d = g.getImageData(0, 0, w, h), a = new Float32Array(w * h), i;
    for (i = 0; i < w * h; i++) a[i] = d.data[i * 4 + 3];
    weichzeichnen(a, w, h, r);
    for (i = 0; i < w * h; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = a[i]; }
    g.putImageData(d, 0, 0);
    return (masken[key] = { bild: c, x: x, y: y });
  }

  function farbe(art, id) {
    var f = ARTEN[art].farben;
    for (var i = 0; i < f.length; i++) if (f[i][0] === id) return f[i];
    return null;
  }

  // Legt die gewählte Schminke auf g. wahl = { lippen: {farbe, staerke}, lid: ..., rouge: ... }
  function malen(g, wahl, lage) {
    ['rouge', 'lid', 'lippen'].forEach(function (art) {
      var w = wahl[art], f = w && farbe(art, w.farbe);
      if (!f) return;
      var m = maske(art, lage), c = leinwand(m.bild.width, m.bild.height), t = c.getContext('2d');
      t.drawImage(m.bild, 0, 0);
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = f[2];
      t.fillRect(0, 0, c.width, c.height);
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = ARTEN[art].staerken[w.staerke];
      g.drawImage(c, m.x, m.y);
      g.restore();
    });
  }

  return { ARTEN: ARTEN, KLEIN: KLEIN, KACHEL: KACHEL, GROSS: GROSS, malen: malen, farbe: farbe };
})();
