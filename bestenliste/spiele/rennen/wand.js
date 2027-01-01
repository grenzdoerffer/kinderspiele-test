// Waende direkt am Fahrbahnrand (Landschaft mit "wand", z. B. Bergpass). Gezeichnet werden sie in hang.js,
// die Beruehrung rechnet fahren.js. Hier bleiben nur die Funken am Auto.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Wand = {

  // Funken an der Seite, die die Wand beruehrt (in Zeicheneinheiten des Autos: Breite 100, Fuss bei 0)
  funken: function (ctx, z) {
    var seite = z.funkSeite, staerke = Math.min(1, z.funken * 5), i, f, w, x, y, dx, dy, mx = seite * 50, my = -22;
    ctx.save();
    ctx.lineCap = 'round';
    // gluehende Stelle, wo das Auto die Wand beruehrt
    ctx.globalAlpha = staerke * (0.7 + 0.3 * Math.sin(z.zeitGesamt * 40));
    var g = ctx.createRadialGradient(mx, my, 0, mx, my, 22);
    g.addColorStop(0, 'rgba(255,246,200,0.95)');
    g.addColorStop(0.45, 'rgba(255,170,40,0.6)');
    g.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
    // Funken spruehen nach hinten, oben und unten weg
    for (i = 0; i < 26; i++) {
      f = (z.zeitGesamt * 3.7 + i * 0.6180339) % 1;
      w = (i * 0.7548776) % 1;
      dx = -seite * (w - 0.35) * 52;
      dy = ((i * 0.3819) % 1 - 0.65) * 66;
      x = mx + dx * f;
      y = my + dy * f + 34 * f * f;
      ctx.globalAlpha = staerke * (1 - f * f);
      ctx.strokeStyle = i % 3 ? '#ffd23c' : '#fff8d8';
      ctx.lineWidth = i % 3 ? 2.6 : 3.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dx * 0.22, y - (dy + 68 * f) * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }
};
