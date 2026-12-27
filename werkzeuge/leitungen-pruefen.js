// Prüft "Leitungen verbinden" rechnerisch: jeder Garten ist lösbar, nirgends fertig zu Beginn, im gelösten Netz tropft nichts,
// und die Rohre im Spiel sind nur gedrehte Rohre der Lösung. Aufruf: node werkzeuge/leitungen-pruefen.js
'use strict';
const L = require('../spiele/leitungen/logik.js').Leitungen;
let fehler = 0;
const soll = (ok, t) => { if (!ok) { fehler++; if (fehler < 9) console.log('FEHLER ' + t); } };
for (const s in L.STUFEN) {
  const arten = new Set(); let blumen = 0;
  for (let k = 0; k < 1500; k++) {
    const { n, quelle, ziel, feld } = L.neu(s); arten.add(ziel.join());
    soll(L.fertig(ziel, n, quelle), s + ': Lösung bewässert nicht alles'); soll(!L.fertig(feld, n, quelle), s + ': schon fertig');
    soll(ziel.reduce((a, v) => a + L.enden(v), 0) === 2 * (n * n - 1), s + ': kein Baum');
    ziel.forEach((v, i) => {
      soll(L.enden(v) >= 1 && L.enden(v) <= 3, s + ': Enden');
      for (let q = 0; q < 4; q++) if (v >> q & 1) { const j = L.nachbar(i, q, n); soll(j >= 0 && ziel[j] >> (q + 2) % 4 & 1, s + ': offenes Ende'); }
      let d = feld[i], gleich = false; for (let q = 0; q < 4; q++) { gleich = gleich || d === v; d = L.drehen(d); } soll(gleich && d === feld[i], s + ': falsches Rohr');
      if (i !== quelle && L.enden(v) === 1) blumen++;
    });
  }
  console.log(`${L.STUFEN[s].name}: ${L.STUFEN[s].n} x ${L.STUFEN[s].n}, ${arten.size} verschiedene Gärten in 1500 Versuchen, im Schnitt ${(blumen / 1500).toFixed(1)} Blumen`);
}
console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
