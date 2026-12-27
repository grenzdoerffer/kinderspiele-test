// Würfelt 60.000-mal je Würfel mit genau dem Code des Spiels. Aufruf:  node werkzeuge/wuerfel-pruefen.js
require('../spiele/wuerfel/logik.js');
let ok = true;
// 60.000 Würfe mit sechs Würfeln zugleich, gezählt je Platz.
const z = [0, 1, 2, 3, 4, 5].map(function () { return [0, 0, 0, 0, 0, 0]; });
let fremd = 0;
for (let n = 0; n < 60000; n++) {
  z.forEach(function (platz) { const w = globalThis.Wuerfel.wurf(); if (w >= 1 && w <= 6 && Number.isInteger(w)) platz[w - 1]++; else fremd++; });
}
z.forEach(function (platz, i) {
  const gut = !fremd && platz.every(function (x) { return x >= 9600 && x <= 10400; });
  ok = ok && gut;
  console.log((gut ? 'OK     ' : 'FEHLER ') + 'Würfel ' + (i + 1) + ': ' + platz.map(function (x, k) { return (k + 1) + '=' + x; }).join(' '));
});
console.log('GESAMT: ' + (ok ? 'OK' : 'FEHLER'));
process.exit(ok ? 0 : 1);
