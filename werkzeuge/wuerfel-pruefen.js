// Prüft den Würfel mit genau dem Code des Spiels. Aufruf:  node werkzeuge/wuerfel-pruefen.js
// 1. Zufall: je Art 600.000 Würfe, jede Seite gleich oft (Chi-Quadrat).  2. Prozentwurf 1 bis 100 ebenso.
// 3. Körper: Gegenseiten, und nach echten Wurfbahnen liegt immer genau die gezogene Zahl flach oben.
require('../spiele/wuerfel/logik.js');
require('../spiele/wuerfel/koerper.js');
const W = globalThis.Wuerfel, K = globalThis.Koerper;
let ok = true;
const melde = (gut, t) => { ok = ok && gut; console.log((gut ? 'OK     ' : 'FEHLER ') + t); };
// Grenze: Wahrscheinlichkeit für falschen Alarm etwa 1 zu 100.000 je Prüfung (Wilson-Hilferty, z = 4,26)
function gleich(zaehler, name) {
  const n = zaehler.reduce((a, b) => a + b, 0), k = zaehler.length, soll = n / k, chi = zaehler.reduce((s, x) => s + (x - soll) * (x - soll) / soll, 0), f = k - 1;
  const grenze = f * Math.pow(1 - 2 / (9 * f) + 4.26 * Math.sqrt(2 / (9 * f)), 3);
  melde(chi < grenze, name + ': ' + n + ' Würfe, seltenste Seite ' + (Math.min(...zaehler) / soll * 100).toFixed(1) + ' %, häufigste ' + (Math.max(...zaehler) / soll * 100).toFixed(1) + ' % vom Soll, Chi² ' + chi.toFixed(1) + ' (Grenze ' + grenze.toFixed(1) + ')');
}
for (const art of Object.keys(W.ARTEN)) {
  if (W.ARTEN[art].starr) continue;   // wird nie geworfen
  const s = W.ARTEN[art].seiten, z = Array(s).fill(0); let fremd = 0;
  for (let i = 0; i < 600000; i++) { const w = W.wurf(s); if (Number.isInteger(w) && w >= 1 && w <= s) z[w - 1]++; else fremd++; }
  if (fremd) melde(false, art + ': ' + fremd + ' ungültige Werte'); gleich(z, W.ARTEN[art].name);
}
const h = Array(100).fill(0); let falsch = 0;
for (let i = 0; i < 1000000; i++) { const t = W.teile(['zehner', 'einer'], [W.wurf(10), W.wurf(10)]); if (t.length === 1 && t[0] >= 1 && t[0] <= 100) h[t[0] - 1]++; else falsch++; }
melde(!falsch, '1 bis 100: nur gültige Werte'); gleich(h, '1 bis 100');
melde(W.teile(['w12', 'zehner', 'einer', 'w4'], [7, 10, 10, 3]).join() === '7,100,3' && W.teile(['zehner', 'einer'], [10, 4])[0] === 4 && W.teile(['zehner', 'einer'], [7, 10])[0] === 70, 'Summe mit Zehner und Einer');
melde(W.teile(['farbe', 'w6', 'muenze', 'doppel'], [1, 5, 2, 3]).join() === '5' && W.worte(['farbe', 'w6', 'muenze', 'doppel'], [1, 5, 2, 3]).join() === 'Rot,Zahl', 'Farbe, Münze und Verdopplungswürfel zählen nicht zur Summe');
for (const n of [2, 4, 6, 8, 10, 12, 20]) {
  const k = K.koerper(n); let gut = k.seiten.length === n;
  if (n > 4) { gut = gut && [...k.wert].sort((a, b) => a - b).every((w, i) => w === i + 1); k.seiten.forEach((s, i) => { const g = k.seiten.findIndex(o => K.punkt(o.n, s.n) < -0.999); if (k.wert[i] + k.wert[g] !== n + 1) gut = false; }); }
  let wuerfe = 0;
  for (const r of [-1, 1]) for (let i = 0; i < 20; i++) {
    const b = K.wurfbahn(n, r); if (!b) { gut = false; continue; }
    const e = b[b.length - 1].q;
    for (let w = 1; w <= n; w++) { const a = K.ablesen(n, K.qmal(e, K.drehung(n, e, w))), c = K.ablesen(n, K.ruhe(n, w, 0.1)); wuerfe++; if (a.wert !== w || a.gerade < 0.9999 || c.wert !== w) gut = false; }
  }
  melde(gut, n + ' Seiten: Körper stimmt, bei ' + wuerfe + ' gerollten Lagen liegt die gezogene Zahl oben');
}
console.log('GESAMT: ' + (ok ? 'OK' : 'FEHLER'));
process.exit(ok ? 0 : 1);
