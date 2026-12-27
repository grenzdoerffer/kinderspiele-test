// Umlackieren. Je Roboter ist festgelegt, welche Bildpunkte "Lack" sind (Farbton, Sättigung, Helligkeit).
// Nur die werden neu gefärbt, und zwar entlang ihrer eigenen Helligkeit, damit Schatten, Kratzer und
// Glanz erhalten bleiben. Gesichter, Fenster und Lichter fallen aus den Bereichen heraus.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  BK.FARBEN = {
    original: { name: 'Original', rgb: null },
    rot:      { name: 'Rot',      rgb: [208, 48, 46] },
    gelb:     { name: 'Gelb',     rgb: [240, 188, 32] },
    blau:     { name: 'Blau',     rgb: [46, 108, 216] },
    gruen:    { name: 'Grün',     rgb: [56, 158, 74] },
    violett:  { name: 'Violett',  rgb: [140, 78, 202] },
    weiss:    { name: 'Weiß',     rgb: [214, 221, 228] }
  };

  const stufe = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  // Farbton im Bereich (Grad, darf über 0 laufen), mit weichem Rand
  const ton = (h, von, bis) => {
    const breit = (bis - von + 360) % 360, d = (h - von + 360) % 360;
    if (d <= breit) return 1;
    return Math.max(0, 1 - Math.min(d - breit, 360 - d) / 8);
  };

  // h in Grad, s und l 0..1 -> Anteil Lack (0..1). "mitte": Helligkeit, die genau die neue Farbe bekommt.
  const LACK = {
    bo:     { mitte: 0.32, wie: (h, s, l) => ton(h, 340, 18) * stufe(0.38, 0.52, s) * stufe(0.05, 0.1, l) },
    kralle: { mitte: 0.52, wie: (h, s, l) => ton(h, 36, 62) * stufe(0.42, 0.56, s) * stufe(0.14, 0.22, l) },
    bimmel: { mitte: 0.24, wie: (h, s, l) => ton(h, 75, 182) * stufe(0.1, 0.18, s) * stufe(0.04, 0.09, l) },
    kuppel: { mitte: 0.3, wie: (h, s, l) => ton(h, 350, 33) * stufe(0.28, 0.4, s) * stufe(0.07, 0.13, l) },
    // beim Leuchtturm die blauen Streifen, das Dach und die Kappen; das Weiß und das Licht bleiben
    lux:    { mitte: 0.24, wie: (h, s, l) => ton(h, 195, 255) * stufe(0.16, 0.26, s) * stufe(0.04, 0.09, l) * (1 - stufe(0.5, 0.62, l)) },
    // dunkles Eisen und Rost; die glühenden Bullaugen, das Messing und der Schnee bleiben
    nebelhorn: { mitte: 0.2, wie: (h, s, l) => stufe(0.04, 0.09, l) * (1 - stufe(0.48, 0.6, l))
      * (1 - stufe(0.55, 0.7, s) * stufe(0.34, 0.44, l)) * (1 - ton(h, 34, 62) * stufe(0.3, 0.4, s) * stufe(0.2, 0.3, l)) * 0.92 }
  };

  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, Math.min(1, s), l];
  }

  // Färbt RGBA-Bildpunkte an Ort und Stelle um; liefert, wie viele sich geändert haben
  function umfaerben(daten, art, name) {
    const ziel = BK.FARBEN[name] && BK.FARBEN[name].rgb, L = LACK[art];
    if (!ziel || !L) return 0;
    let n = 0;
    for (let i = 0; i < daten.length; i += 4) {
      if (!daten[i + 3]) continue;
      const r = daten[i], g = daten[i + 1], b = daten[i + 2], f = hsl(r, g, b);
      const w = L.wie(f[0], f[1], f[2]);
      if (w <= 0.01) continue;
      const t = f[2] / L.mitte, hell = t > 1 ? Math.min(0.75, (t - 1) * 0.42) : 0, k = t > 1 ? 1 : 0.18 + 0.82 * t;
      for (let c = 0; c < 3; c++) {
        const neu = ziel[c] * k + (255 - ziel[c]) * hell;
        daten[i + c] = daten[i + c] + (neu - daten[i + c]) * w;
      }
      n++;
    }
    return n;
  }

  BK.Farbe = { umfaerben: umfaerben, hsl: hsl };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
