// Zufall und Würfelarten. Ohne Oberfläche, damit das Prüfwerkzeug genau diesen Code testet.
(function (welt) {
  'use strict';
  // Kryptografischer Zufall des Browsers. Werte oberhalb des größten Vielfachen von "seiten"
  // werden verworfen, damit jede Seite exakt gleich wahrscheinlich ist.
  function wurf(seiten) {
    seiten = seiten || 6;
    const c = welt.crypto;
    if (!(c && c.getRandomValues)) return Math.floor(Math.random() * seiten) + 1;
    const grenze = 256 - 256 % seiten, puffer = new Uint8Array(1);
    do { c.getRandomValues(puffer); } while (puffer[0] >= grenze);
    return puffer[0] % seiten + 1;
  }
  // form = Körper in koerper.js, text = Aufschrift der Seite, zahl = was sie zählt.
  // Zehner und Einer gehören zusammen und ergeben 1 bis 100 (00 und 0 = 100, siehe summe).
  const selbst = function (w) { return w; };
  const ARTEN = {
    w4: { form: 4, seiten: 4, name: '4 Seiten', text: String, zahl: selbst },
    w6: { form: 6, seiten: 6, name: '6 Seiten', text: String, zahl: selbst },
    w8: { form: 8, seiten: 8, name: '8 Seiten', text: String, zahl: selbst },
    w10: { form: 10, seiten: 10, name: '10 Seiten', text: String, zahl: selbst },
    w12: { form: 12, seiten: 12, name: '12 Seiten', text: String, zahl: selbst },
    w20: { form: 20, seiten: 20, name: '20 Seiten', text: String, zahl: selbst },
    zehner: { form: 10, seiten: 10, name: 'Zehner', text: function (w) { return w === 10 ? '00' : w + '0'; }, zahl: function (w) { return w % 10 * 10; } },
    einer: { form: 10, seiten: 10, name: 'Einer', text: function (w) { return String(w % 10); }, zahl: function (w) { return w % 10; } }
  };
  // Teile der Summe in der Reihenfolge der Würfel; Zehner und Einer stehen immer direkt hintereinander.
  function teile(arten, werte) {
    const aus = [];
    for (let i = 0; i < arten.length; i++) {
      const z = ARTEN[arten[i]].zahl(werte[i]);
      if (arten[i] === 'zehner') { aus.push(z + ARTEN.einer.zahl(werte[++i]) || 100); } else aus.push(z);
    }
    return aus;
  }
  welt.Wuerfel = { wurf: wurf, ARTEN: ARTEN, teile: teile, MAX: 10 };
})(typeof window !== 'undefined' ? window : globalThis);
