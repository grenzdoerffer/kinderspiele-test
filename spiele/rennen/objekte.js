// Zeichnet die Randobjekte (Baeume, Buesche) einmal in kleine Bilder, aus glatten Formen.
// Welche Objekte es gibt und wie sie aussehen (Farben, Groesse), steht in den Streckendaten.
// Neue Arten (zum Beispiel Eiszapfen oder Palmen fuer andere Strecken) kommen hier hinzu.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Objekte = {

  BILD_BREITE: 256,

  // Aus der Beschreibung (Streckendaten) fertige Bilder machen.
  erzeuge: function (beschreibungen) {
    var ergebnis = {};
    var name, b, bild, ctx, zeichner;
    for (name in beschreibungen) {
      if (!beschreibungen.hasOwnProperty(name)) continue;
      b = beschreibungen[name];
      zeichner = Rennen.Objekte.arten[b.art];
      bild = document.createElement('canvas');
      bild.width = Rennen.Objekte.BILD_BREITE;
      bild.height = Math.round(Rennen.Objekte.BILD_BREITE * b.hoehe / b.breite);
      ctx = bild.getContext('2d');
      zeichner(ctx, bild.width, bild.height, b);
      ergebnis[name] = { bild: bild, breite: b.breite, hoehe: b.hoehe, verhaeltnis: b.hoehe / b.breite };
    }
    return ergebnis;
  },

  schatten: function (ctx, w, h, breite) {
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 7, w * breite, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  kreis: function (ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },

  arten: {

    laubbaum: function (ctx, w, h, b) {
      var K = Rennen.Objekte;
      K.schatten(ctx, w, h, 0.33);
      // Stamm
      ctx.fillStyle = b.stamm;
      ctx.beginPath();
      ctx.moveTo(w * 0.43, h - 8);
      ctx.lineTo(w * 0.46, h * 0.50);
      ctx.lineTo(w * 0.54, h * 0.50);
      ctx.lineTo(w * 0.57, h - 8);
      ctx.closePath();
      ctx.fill();
      // Krone: dunkle Grundform, helle Kuppen oben links
      var kreise = [
        [0.50, 0.33, 0.40], [0.27, 0.43, 0.26], [0.73, 0.43, 0.26],
        [0.50, 0.17, 0.27], [0.35, 0.25, 0.24], [0.65, 0.26, 0.24]
      ];
      var i, k;
      ctx.fillStyle = b.krone;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * k[0], h * k[1] * 1.02, w * k[2]);
      }
      ctx.fillStyle = b.kroneHell;
      ctx.globalAlpha = 0.65;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * (k[0] - 0.05), h * (k[1] - 0.035), w * k[2] * 0.72);
      }
      ctx.globalAlpha = 1;
    },

    tanne: function (ctx, w, h, b) {
      var K = Rennen.Objekte;
      K.schatten(ctx, w, h, 0.30);
      ctx.fillStyle = b.stamm;
      ctx.fillRect(w * 0.45, h * 0.80, w * 0.10, h * 0.20 - 8);
      var stufen = [[0.02, 0.38, 0.30], [0.22, 0.56, 0.40], [0.42, 0.80, 0.50]];
      var i, s, oben, unten, halb;
      ctx.lineJoin = 'round';
      for (i = 0; i < stufen.length; i++) {
        s = stufen[i];
        oben = h * s[0];
        unten = h * s[1];
        halb = w * s[2] * 0.98;
        // dunkle Seite (ganze Form)
        ctx.fillStyle = b.nadeln;
        ctx.strokeStyle = b.nadeln;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(w / 2, oben + 5);
        ctx.lineTo(w / 2 + halb - 5, unten - 5);
        ctx.lineTo(w / 2 - halb + 5, unten - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // helle Seite (linke Haelfte)
        ctx.fillStyle = b.nadelnHell;
        ctx.beginPath();
        ctx.moveTo(w / 2, oben + 5);
        ctx.lineTo(w / 2, unten - 5);
        ctx.lineTo(w / 2 - halb + 5, unten - 5);
        ctx.closePath();
        ctx.fill();
      }
    },

    busch: function (ctx, w, h, b) {
      var K = Rennen.Objekte;
      K.schatten(ctx, w, h, 0.42);
      var kreise = [[0.30, 0.62, 0.30], [0.70, 0.62, 0.30], [0.50, 0.46, 0.36]];
      var i, k;
      ctx.fillStyle = b.farbe;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * k[0], h * k[1], w * k[2] * 0.8);
      }
      ctx.fillStyle = b.hell;
      ctx.globalAlpha = 0.6;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * (k[0] - 0.04), h * (k[1] - 0.06), w * k[2] * 0.5);
      }
      ctx.globalAlpha = 1;
    }
  }
};

// ---------------------------------------------------------------------------
// Hindernisse und Sterne (selbst gezeichnete glatte Formen)
// ---------------------------------------------------------------------------

// Glatte, geschlossene Form durch die Punkte (Mittelpunkte der Kanten mit Kurven).
Rennen.Objekte.blob = function (ctx, pts) {
  var n = pts.length, i, a, b, mx, my;
  ctx.beginPath();
  mx = (pts[n - 1][0] + pts[0][0]) / 2;
  my = (pts[n - 1][1] + pts[0][1]) / 2;
  ctx.moveTo(mx, my);
  for (i = 0; i < n; i++) {
    a = pts[i];
    b = pts[(i + 1) % n];
    ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  ctx.closePath();
};

Rennen.Objekte.arten.fels = function (ctx, w, h, b) {
  var K = Rennen.Objekte, p, g;
  K.schatten(ctx, w, h, 0.46);
  p = [[0.06, 0.93], [0.03, 0.62], [0.20, 0.26], [0.46, 0.05], [0.76, 0.14], [0.96, 0.52], [0.95, 0.93]];
  var s = p.map(function (q) { return [q[0] * w, q[1] * (h - 6)]; });
  K.blob(ctx, s);
  g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.45, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = b.dunkel;
  ctx.stroke();
  // Glanz und kleine Kerben
  ctx.save();
  K.blob(ctx, s);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(w * 0.36, h * 0.28, w * 0.20, h * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,60,0.35)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.55, h * 0.45); ctx.lineTo(w * 0.62, h * 0.62); ctx.lineTo(w * 0.57, h * 0.78);
  ctx.moveTo(w * 0.25, h * 0.62); ctx.lineTo(w * 0.33, h * 0.74);
  ctx.stroke();
  ctx.restore();
};

Rennen.Objekte.arten.stamm = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, y0 = h * 0.12, y1 = h * 0.88, i;
  K.schatten(ctx, w, h, 0.46);
  // Rinde
  g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.5, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.07, y0 + 8);
  ctx.quadraticCurveTo(w * 0.07, y0, w * 0.15, y0);
  ctx.lineTo(w * 0.85, y0);
  ctx.quadraticCurveTo(w * 0.93, y0, w * 0.93, y0 + 8);
  ctx.lineTo(w * 0.93, y1 - 8);
  ctx.quadraticCurveTo(w * 0.93, y1, w * 0.85, y1);
  ctx.lineTo(w * 0.15, y1);
  ctx.quadraticCurveTo(w * 0.07, y1, w * 0.07, y1 - 8);
  ctx.closePath();
  ctx.fill();
  // Rindenstriche
  ctx.strokeStyle = b.dunkel;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w * (0.22 + i * 0.14), y0 + (y1 - y0) * 0.25);
    ctx.lineTo(w * (0.27 + i * 0.14), y0 + (y1 - y0) * 0.75);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Schnittflaechen an beiden Enden
  ctx.fillStyle = b.schnitt;
  ctx.strokeStyle = b.dunkel;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(w * 0.075, h * 0.5, w * 0.05, (y1 - y0) / 2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w * 0.925, h * 0.5, w * 0.05, (y1 - y0) / 2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w * 0.075, h * 0.5, w * 0.02, (y1 - y0) * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
};

Rennen.Objekte.arten.pfuetze = function (ctx, w, h, b) {
  var g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(1, b.farbe);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.52, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.52, w * 0.40, h * 0.34, 0, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w * 0.55, h * 0.55, w * 0.22, h * 0.18, 0, Math.PI * 0.1, Math.PI * 0.8);
  ctx.stroke();
};

Rennen.Objekte.arten.stern = function (ctx, w, h, b) {
  var cx = w / 2, cy = h * 0.52, ra = w * 0.44, ri = w * 0.2, i, a, r, g;
  ctx.beginPath();
  for (i = 0; i < 10; i++) {
    a = -Math.PI / 2 + i * Math.PI / 5;
    r = (i % 2 === 0) ? ra : ri;
    if (i === 0) ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    else ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath();
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.5, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = w * 0.09;
  ctx.strokeStyle = b.dunkel;
  ctx.stroke();
  ctx.lineWidth = w * 0.05;
  ctx.strokeStyle = b.farbe;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(cx - w * 0.08, cy - h * 0.12, w * 0.05, 0, Math.PI * 2);
  ctx.fill();
};

// ---------------------------------------------------------------------------
// Das Auto von hinten, in Farben. Zeichenflaeche: Mitte unten bei (0, 0), Karosserie 100 Einheiten breit.
// pal: { oben, unten, dach }. vs: Verschiebung des Fahrerhauses beim Lenken (-4 bis 4).
// ---------------------------------------------------------------------------
Rennen.Objekte.rundRechteck = function (ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

Rennen.Objekte.auto = function (ctx, pal, bremst, vs) {
  var rr = Rennen.Objekte.rundRechteck, g, gs;
  // Raeder
  ctx.fillStyle = '#1f1f24';
  rr(ctx, -57, -32, 15, 32, 6); ctx.fill();
  rr(ctx, 42, -32, 15, 32, 6); ctx.fill();

  // Karosserie unten
  g = ctx.createLinearGradient(0, -48, 0, -8);
  g.addColorStop(0, pal.oben);
  g.addColorStop(1, pal.unten);
  ctx.fillStyle = g;
  rr(ctx, -50, -48, 100, 40, 11); ctx.fill();

  // Fahrerhaus
  ctx.fillStyle = pal.dach;
  ctx.beginPath();
  ctx.moveTo(-38 + vs * 0.4, -44);
  ctx.lineTo(38 + vs * 0.4, -44);
  ctx.lineTo(27 + vs, -74);
  ctx.lineTo(-27 + vs, -74);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = pal.dach;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fill();
  // Heckscheibe
  gs = ctx.createLinearGradient(0, -70, 0, -48);
  gs.addColorStop(0, '#b9dcef');
  gs.addColorStop(1, '#6fa6c9');
  ctx.fillStyle = gs;
  ctx.beginPath();
  ctx.moveTo(-31 + vs * 0.4, -47);
  ctx.lineTo(31 + vs * 0.4, -47);
  ctx.lineTo(22 + vs, -69);
  ctx.lineTo(-22 + vs, -69);
  ctx.closePath();
  ctx.fill();

  // Heckfluegel
  ctx.fillStyle = '#2a2a31';
  rr(ctx, -46 + vs, -84, 92, 7, 3.5); ctx.fill();
  ctx.fillRect(-30 + vs * 0.8, -78, 5, 9);
  ctx.fillRect(25 + vs * 0.8, -78, 5, 9);

  // Ruecklichter (heller beim Bremsen)
  if (bremst) {
    ctx.fillStyle = 'rgba(255,70,60,0.35)';
    rr(ctx, -54, -46, 32, 18, 8); ctx.fill();
    rr(ctx, 22, -46, 32, 18, 8); ctx.fill();
    ctx.fillStyle = '#ff6a5e';
  } else {
    ctx.fillStyle = '#a3131b';
  }
  rr(ctx, -46, -42, 24, 11, 4); ctx.fill();
  rr(ctx, 22, -42, 24, 11, 4); ctx.fill();

  // Nummernschild und Stossfaenger
  ctx.fillStyle = '#f6f6f6';
  rr(ctx, -13, -34, 26, 11, 3); ctx.fill();
  ctx.fillStyle = '#2a2a31';
  rr(ctx, -52, -17, 104, 11, 5); ctx.fill();
};

// Fertiges Bild eines Gegnerautos (einmal gezeichnet, dann nur noch skaliert). 2 Pixel je Einheit.
// Das Bild ist 128 Einheiten breit und 105 hoch, der Fuss des Autos liegt 5 Einheiten ueber dem unteren Rand.
Rennen.Objekte.autoBild = function (pal, bremst) {
  var c = document.createElement('canvas');
  c.width = 256; c.height = 210;
  var ctx = c.getContext('2d');
  ctx.translate(128, 200);
  ctx.scale(2, 2);
  Rennen.Objekte.auto(ctx, pal, bremst, 0);
  return c;
};
