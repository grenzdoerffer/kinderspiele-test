// Gemalter Fahrbahnbelag: ein von oben gemaltes Bild der Strasse (Koernung, Spuren, weiche Raender) liegt perspektivisch auf
// der Fahrbahn. Welche Welt eines hat, steht in ihrer Landschaft: belag: { bild, breit, laenge }
//   breit: so weit reicht das Bild nach links und rechts (halbe Strassenbreiten), laenge: so viele Teilstuecke ist es lang.
// Das Bild muss 1024 x 2048 gross sein und unten an oben anschliessen. Nur Aussehen.
//
// Jede Bildschirmzeile der Strasse ist eine gleichmaessig gestreckte Zeile des Bildes. Darum wird es in schmalen Streifen
// gezeichnet, ohne Verzerrung und ohne WebGL. Fuer die Ferne und fuer hohes Tempo gibt es Fassungen, die der Laenge nach
// kleiner gerechnet sind: so flimmert nichts, und bei schneller Fahrt verwischt der Boden nach hinten.
var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Belag = {
  AB: 20, VOLL: 52,      // Strassenbreite in Bildpunkten: ab hier zu sehen, ab hier ganz deckend
  STREIFEN: 3,           // Hoehe eines Streifens in Bildpunkten (nah), in der Ferne 1 bis 2
  RAND: 8,               // oben ist ein Achtel des Bildes noch einmal angehaengt, damit ein Streifen nie zerteilt wird

  // Fassung: a = Stufe der Laenge, b = Stufe der Breite (jeweils halbiert)
  fassung: function (Z, pfad, a, b) {
    var merk = Z.belagStufen || (Z.belagStufen = {}), key = pfad + a + '/' + b, G = Rennen.Belag;
    if (merk[key]) return merk[key];
    var bild = Rennen.Bilder.holen(pfad), quelle, qh, c, x, W, H, P;
    if (!bild) return null;
    if (a) quelle = G.fassung(Z, pfad, a - 1, b); else if (b) quelle = G.fassung(Z, pfad, a, b - 1);
    W = 1024 >> b; H = 2048 >> a; P = H / G.RAND;
    c = document.createElement('canvas'); c.width = W; c.height = H + P;
    x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (quelle) x.drawImage(quelle.bild, 0, quelle.p, quelle.w, quelle.h, 0, P, W, H);
    else x.drawImage(bild, 0, P, W, H);
    x.drawImage(c, 0, H, W, P, 0, 0, W, P);
    return (merk[key] = { bild: c, w: W, h: H, p: P });
  },

  // Fahrbahn von (x1, y1, w1) vorn bis (x2, y2, w2) hinten, "anzahl" Teilstuecke ab index. Gibt die Deckung zurueck (0 = nichts gezeichnet)
  zeichne: function (Z, x1, y1, w1, x2, y2, w2, index, anzahl) {
    var G = Rennen.Belag, D = Z.daten.belag, ctx = Z.ctx, deckung = Math.min(1, (w1 - G.AB) / (G.VOLL - G.AB));
    if (deckung <= 0 || y1 - y2 < 0.2) return 0;
    var b = w1 * 2 * D.breit < 420 ? 1 : 0, unten = Math.min(y1, Z.hoehe), oben = Math.max(0, y2), y = unten, hoch = y1 - y2;
    var tempo = Z.belagTempo || 0, schritt, yo, t0, t1, w, xm, f0, f1, a, F, zeilen, m;
    function anteil(yy) {                                 // Bildschirmhoehe -> Lage im Teilstueck: 1/z ist auf dem Bildschirm linear
      var s = (y1 - yy) / hoch, wy = w1 + (w2 - w1) * s;
      return wy > 0 ? Math.max(0, Math.min(1, s * w2 === 0 ? 0 : s * w2 / wy)) : 1;
    }
    if (deckung < 1) ctx.globalAlpha = deckung;
    t0 = anteil(y);
    while (y > oben) {
      m = (y1 - y) / hoch; w = w1 + (w2 - w1) * m;
      schritt = w > 260 ? G.STREIFEN : w > 120 ? 2 : 1;
      yo = Math.max(oben, Math.floor(y - schritt + 0.001));
      t1 = anteil(yo);
      m = (y1 - (y + yo) / 2) / hoch; w = w1 + (w2 - w1) * m; xm = x1 + (x2 - x1) * m;
      f0 = (index + t0 * anzahl) / D.laenge; f1 = (index + t1 * anzahl) / D.laenge; m = Math.floor(f0); f0 -= m; f1 -= m;
      zeilen = Math.max((f1 - f0) * 2048 / Math.max(0.5, y - yo), tempo * 2048 / D.laenge);        // so viele Bildzeilen fallen auf einen Bildpunkt
      a = zeilen < 1.5 ? 0 : zeilen < 3 ? 1 : zeilen < 6 ? 2 : zeilen < 12 ? 3 : zeilen < 24 ? 4 : zeilen < 48 ? 5 : 6;
      F = G.fassung(Z, D.bild, a, b);
      if (!F) { ctx.globalAlpha = 1; return 0; }
      var sy = F.p + (1 - f1) * F.h, sh = Math.max(0.05, (f1 - f0) * F.h);
      if (sy < 0) { sh += sy; sy = 0; }
      ctx.drawImage(F.bild, 0, sy, F.w, Math.min(sh, F.h + F.p - sy), xm - w * D.breit, yo, 2 * w * D.breit, y - yo);
      y = yo; t0 = t1;
    }
    ctx.globalAlpha = 1;
    return deckung;
  }
};
