// Ruhige Ansicht: geht weich mit, wenn sich die Roboter entfernen, und hält immer jedes Teil im Bild.
// Reine Rechnung (kein Zeichnen), damit das Prüfprogramm sie mitbenutzen kann.
// mass: breite, hoehe (Bildpunkte), oben (frei für die Leisten), seite (Rand links und rechts).
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const BODEN_RAND = 22, MIN_BREITE = 400, LUFT = 55, HART = 10;

  // Höhe, für die immer Platz ist: stehende Roboter und die Sprünge der leichten. Was darüber hinausgeht
  // (Kralle springt oder jubelt), holt sich den Platz weich beim Geschehen (siehe unten, "o").
  function bauhoehe(arten) {
    let h = 0;
    for (const a of arten) {
      // die großen aus Teilen: nur ein Stück Sprunghöhe freihalten, sonst werden alle klein
      const R = BK.ROBOTER[a], sprung = R.wucht ? 0 : Math.min(R.bild === 'glieder' ? 40 : 999, R.sprung * R.sprung / (2 * BK.WERTE.schwerkraft));
      h = Math.max(h, R.hueft + R.rumpf + R.kopfAbstand + R.kopfR * 2.2 + Math.max(sprung, R.wucht ? 20 : 0));
    }
    return h + 8;
  }

  const neu = () => ({ m: 0, cx: 0, boden: 0 });

  function schritt(k, dt, boxen, mass, hoch) {
    let l = 1e9, r = -1e9, o = 0;
    for (const b of boxen) { l = Math.min(l, b.l); r = Math.max(r, b.r); o = Math.max(o, b.o); }
    const nutz = Math.max(100, mass.breite - 2 * mass.seite), frei = mass.hoehe - mass.oben;
    const mZiel = Math.min(frei / (hoch + BODEN_RAND), nutz / Math.max(MIN_BREITE, r - l + 2 * LUFT));
    const halb = BK.WERTE.arenaBreite / 2 + 60 - nutz / (2 * mZiel);
    const cxZiel = halb > 0 ? Math.max(-halb, Math.min(halb, (l + r) / 2)) : 0;
    if (!k.m) { k.m = mZiel; k.cx = cxZiel; }
    else {
      // weit weg schnell genug, heran nur langsam und erst ab einem spürbaren Unterschied (kein Zittern)
      if (mZiel < k.m) k.m += (mZiel - k.m) * (1 - Math.exp(-5 * dt));
      else if (mZiel > k.m * 1.05) k.m += (mZiel / 1.05 - k.m) * (1 - Math.exp(-1.4 * dt));
      k.cx += (cxZiel - k.cx) * (1 - Math.exp(-4 * dt));
    }
    // Sicherheit: nichts darf aus dem Bild, auch wenn die weiche Bewegung noch hinterherhinkt
    k.m = Math.min(k.m, nutz / (r - l + 2 * HART), frei / (o + BODEN_RAND));
    const w = nutz / (2 * k.m);
    k.cx = Math.max(r + HART - w, Math.min(l - HART + w, k.cx));
    k.boden = mass.hoehe - BODEN_RAND * k.m;
    return k;
  }

  BK.Kamera = { neu: neu, schritt: schritt, bauhoehe: bauhoehe };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
