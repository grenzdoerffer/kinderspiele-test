// BRÜCKENLAUF, Zeichnen: Figuren, Würfel und Würfeltische auf einer durchsichtigen Fläche über dem gemalten Brett.
'use strict';
(function () {
  const BL = window.BL, R = BL.Brett, FARBEN = R.FARBEN, TAU = Math.PI * 2, SCHRIFT = '"Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif';
  const mix = (h, t) => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); return 'rgb(' + c.map(v => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t)).join() + ')'; };
  const kreis = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  function eckig(c, x, y, b, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath(); }

  // Gedrechselte Figur von oben, dazu je Farbe ein eigenes Zeichen. hoch: 0 steht, 1 ganz oben im Sprung
  function figur(c, x, y, sitz, hoch, dreh) {
    const f = FARBEN[sitz], g = 1 + hoch * 0.28;
    c.save(); c.globalAlpha = 0.42 - hoch * 0.16; c.fillStyle = '#0c1406'; kreis(c, x + 5 + hoch * 16, y + 8 + hoch * 22, 28 + hoch * 5); c.fill(); c.restore();
    c.save(); c.translate(x, y); c.scale(g, g);
    let v = c.createRadialGradient(-9, -10, 3, 0, 0, 28); v.addColorStop(0, mix(f, 0.35)); v.addColorStop(0.6, f); v.addColorStop(1, mix(f, -0.5)); c.fillStyle = v; kreis(c, 0, 0, 27); c.fill();
    c.strokeStyle = mix(f, -0.45); c.lineWidth = 2.5; kreis(c, 0, 0, 19.5); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 24, 3.3, 4.9); c.stroke();
    v = c.createRadialGradient(-6, -7, 1, 0, 0, 18); v.addColorStop(0, mix(f, 0.75)); v.addColorStop(0.35, mix(f, 0.18)); v.addColorStop(1, mix(f, -0.38)); c.fillStyle = v; kreis(c, 0, 0, 17); c.fill();
    c.rotate(dreh || 0); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath();
    if (sitz === 0) c.arc(0, 0, 6.5, 0, TAU); else if (sitz === 1) c.rect(-6, -6, 12, 12); else if (sitz === 2) { c.moveTo(0, -8.5); c.lineTo(8, 6); c.lineTo(-8, 6); } else { c.moveTo(0, -9.5); c.lineTo(9.5, 0); c.lineTo(0, 9.5); c.lineTo(-9.5, 0); }
    if (sitz === 2) c.fillStyle = '#5a3a00';
    c.fill(); c.restore();
  }

  // ---------- Würfel als echter Körper: sechs Flächen, gedreht mit einer 3x3-Matrix ----------
  const mal = (A, B) => A.map(z => [0, 1, 2].map(j => z[0] * B[0][j] + z[1] * B[1][j] + z[2] * B[2][j]));
  function um(a, w) { const l = Math.hypot(a[0], a[1], a[2]), x = a[0] / l, y = a[1] / l, z = a[2] / l, c = Math.cos(w), s = Math.sin(w), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; }
  const FL = { 1: [[1, 0, 0], [0, 1, 0]], 6: [[-1, 0, 0], [0, 1, 0]], 2: [[0, 1, 0], [0, 0, 1]], 5: [[0, 0, 1], [0, 1, 0]], 3: [[0, 0, 1], [1, 0, 0]], 4: [[1, 0, 0], [0, 0, 1]] };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const HER = {}; for (const v in FL) { const [a, b] = FL[v]; HER[v] = [a, b, kreuz(a, b)]; }           // dreht die Fläche v nach oben
  const AUGEN = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
  function wuerfel(c, x, y, a, wert, o) {
    const roll = o.roll || 0, hoch = o.hoch || 0;
    let M = mal(um([0, 0, 1], o.gier || 0), HER[wert]);
    if (roll) M = mal(um([Math.cos(o.achse), Math.sin(o.achse), 0.25], roll), M);
    c.save(); c.globalAlpha = o.matt ? 0.4 : 1;
    c.fillStyle = 'rgba(8,14,6,.42)'; c.save(); c.translate(x + 5 + hoch * 26, y + 8 + hoch * 34); c.rotate(o.gier || 0); eckig(c, -a, -a, 2 * a, 2 * a, a * 0.3); c.fill(); c.restore();
    c.translate(x, y); const g = 1 + hoch * 0.3; c.scale(g, g);
    const flaechen = [];
    for (const v in FL) { const d = [FL[v][0], FL[v][1], kreuz(FL[v][0], FL[v][1])].map(q => M.map(z => z[0] * q[0] + z[1] * q[1] + z[2] * q[2])); if (d[2][2] > 0.02) flaechen.push([d, v]); }
    flaechen.sort((p, q) => p[0][2][2] - q[0][2][2]);
    for (const [d, v] of flaechen) {
      const h = Math.min(1, 0.62 + 0.38 * d[2][2] - (d[2][0] + d[2][1]) * 0.12);
      c.save(); c.transform(d[0][0], d[0][1], d[1][0], d[1][1], d[2][0] * a, d[2][1] * a);
      c.fillStyle = 'rgb(' + [250, 243, 226].map(q => Math.round(q * h)).join() + ')'; c.strokeStyle = 'rgba(120,98,60,.45)'; c.lineWidth = 1.5;
      eckig(c, -a, -a, 2 * a, 2 * a, a * (flaechen.length > 1 ? 0.12 : 0.3)); c.fill(); c.stroke();
      c.fillStyle = '#26211b'; for (const p of AUGEN[v]) { kreis(c, p[0] * a * 0.52, p[1] * a * 0.52, a * 0.17); c.fill(); }
      c.restore();
    }
    c.restore();
  }

  function schrift(c, t, x, y, g, farbe, dick) { c.font = (dick || 700) + ' ' + g + 'px ' + SCHRIFT; c.fillStyle = farbe; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); }
  function tisch(c, sitz, an, name, zeile, puls) {
    const p = R.plaetze[sitz], f = FARBEN[sitz];
    c.save(); c.translate(p.tisch[0], p.tisch[1]); c.rotate(p.dreh);
    if (an) {
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fillStyle = 'rgba(32,52,38,.93)'; eckig(c, -142, -152, 284, 304, 26); c.fill(); c.shadowColor = 'transparent';
      c.strokeStyle = f; c.lineWidth = 9 + puls * 5; eckig(c, -138, -148, 276, 296, 23); c.stroke();
      schrift(c, name, 0, -112, 34, '#fff6e2', 800); schrift(c, zeile, 0, 112, 27, '#fff6e2', 600);
    } else {
      c.fillStyle = 'rgba(32,52,38,.66)'; eckig(c, -112, 100, 224, 48, 16); c.fill(); c.fillStyle = f; kreis(c, -88, 124, 11); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); schrift(c, name, 10, 125, 24, '#fff6e2', 600);
    }
    c.restore();
  }
  function ring(c, x, y, r, farbe, dick) { c.strokeStyle = 'rgba(20,28,16,.55)'; c.lineWidth = dick + 4; kreis(c, x, y, r); c.stroke(); c.strokeStyle = farbe; c.lineWidth = dick; kreis(c, x, y, r); c.stroke(); }
  BL.Malen = { figur, wuerfel, tisch, ring, kreis, schrift, eckig, TAU };
})();
