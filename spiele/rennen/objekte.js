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
