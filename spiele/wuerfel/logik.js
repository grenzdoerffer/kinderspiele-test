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
  const FARBEN = { rot: ['Rot', '#C4161C'], blau: ['Blau', '#2467D1'], gruen: ['Grün', '#2E9E46'], gelb: ['Gelb', '#FFD21F'], orange: ['Orange', '#F5851F'], lila: ['Lila', '#8440BF'],
    rosa: ['Rosa', '#F58AB8'], tuerkis: ['Türkis', '#22B5B5'], braun: ['Braun', '#855231'], grau: ['Grau', '#8D949B'], schwarz: ['Schwarz', '#1C1C1E'], weiss: ['Weiß', '#FFFFFF'] };
  const inhalt = { farbe: ['rot', 'blau', 'gruen', 'gelb', 'orange', 'lila'], eigen: ['Ja', 'Nein', 'Vielleicht', 'Nochmal', 'Aussetzen', 'Joker'] };
  const nichts = function () { return null; };
  const selbst = function (w) { return w; };
  const ARTEN = {
    w4: { form: 4, seiten: 4, name: '4 Seiten', text: String, zahl: selbst },
    w6: { form: 6, seiten: 6, name: '6 Seiten', text: String, zahl: selbst },
    w8: { form: 8, seiten: 8, name: '8 Seiten', text: String, zahl: selbst },
    w10: { form: 10, seiten: 10, name: '10 Seiten', text: String, zahl: selbst },
    w12: { form: 12, seiten: 12, name: '12 Seiten', text: String, zahl: selbst },
    w20: { form: 20, seiten: 20, name: '20 Seiten', text: String, zahl: selbst },
    zehner: { form: 10, seiten: 10, name: 'Zehner', text: function (w) { return w === 10 ? '00' : w + '0'; }, zahl: function (w) { return w % 10 * 10; } },
    einer: { form: 10, seiten: 10, name: 'Einer', text: function (w) { return String(w % 10); }, zahl: function (w) { return w % 10; } },
    // Ohne Augenzahl: zahl liefert null, das Ergebnis ist ein Wort.
    farbe: { form: 6, seiten: 6, name: 'Farbwürfel', text: function (w) { return FARBEN[inhalt.farbe[w - 1]][0]; }, zahl: nichts },
    muenze: { form: 2, seiten: 2, name: 'Münze', text: function (w) { return w === 1 ? 'Kopf' : 'Zahl'; }, zahl: nichts },
    // Steht auf einer Seite des eigenen Würfels eine Zahl, zählt sie mit.
    eigen: { form: 6, seiten: 6, name: 'Eigener Würfel', text: function (w) { return inhalt.eigen[w - 1] || '–'; }, zahl: function (w) { const t = inhalt.eigen[w - 1]; return /^\d{1,4}$/.test(t) ? Number(t) : null; } },
    // Verdopplungswürfel fürs Backgammon: wird nie geworfen. Werte 1 bis 6 = 2 bis 64, 7 = noch nicht verdoppelt (die 64 liegt oben).
    doppel: { form: 6, seiten: 7, starr: true, name: 'Verdopplungswürfel', text: function (w) { return (w === 7 ? 1 : Math.pow(2, w)) + ' ×'; }, zahl: nichts, seite: function (w) { return w === 7 ? 6 : w; } }
  };
  // Teile der Summe in der Reihenfolge der Würfel; Zehner und Einer stehen immer direkt hintereinander.
  function teile(arten, werte) {
    const aus = [];
    for (let i = 0; i < arten.length; i++) {
      const z = ARTEN[arten[i]].zahl(werte[i]);
      if (arten[i] === 'zehner') { aus.push(z + ARTEN.einer.zahl(werte[++i]) || 100); } else if (z !== null) aus.push(z);
    }
    return aus;
  }
  // Ergebnisse, die keine Zahl sind (ohne Verdopplungswürfel)
  function worte(arten, werte) { return arten.map(function (a, i) { return ARTEN[a].starr || ARTEN[a].zahl(werte[i]) !== null ? '' : ARTEN[a].text(werte[i]); }).filter(Boolean); }
  const seite = function (art, w) { return ARTEN[art].seite ? ARTEN[art].seite(w) : w; };
  welt.Wuerfel = { FARBEN: FARBEN, inhalt: inhalt, worte: worte, seite: seite, wurf: wurf, ARTEN: ARTEN, teile: teile, MAX: 10 };
})(typeof window !== 'undefined' ? window : globalThis);
