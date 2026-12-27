// Zufall für den Würfel. Ohne Oberfläche, damit das Prüfwerkzeug genau diesen Code testet.
(function (welt) {
  'use strict';
  // Kryptografischer Zufall des Browsers. Werte ab 252 (= 6 * 42) werden verworfen,
  // damit jede Augenzahl exakt gleich wahrscheinlich ist.
  function wurf() {
    const c = welt.crypto;
    if (!(c && c.getRandomValues)) return Math.floor(Math.random() * 6) + 1;
    const puffer = new Uint8Array(1);
    do { c.getRandomValues(puffer); } while (puffer[0] >= 252);
    return (puffer[0] % 6) + 1;
  }
  welt.Wuerfel = { wurf: wurf };
})(typeof window !== 'undefined' ? window : globalThis);
