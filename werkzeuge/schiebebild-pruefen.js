// Prüft "Schiebebild" rechnerisch: Der mitgelieferte Weg löst jedes Bild, keines ist schon fertig, und bei 3 x 3 stimmt die
// Lösbarkeit auch nach einem zweiten Verfahren (Zahl der Vertauschungen). Aufruf: node werkzeuge/schiebebild-pruefen.js
'use strict';
const L = require('../spiele/schiebebild/logik.js').Schiebebild;
let fehler = 0;
const soll = (ok, t) => { if (!ok) { fehler++; if (fehler < 9) console.log('FEHLER ' + t); } };
for (const s in L.STUFEN) {
  const arten = new Set(), z = L.STUFEN[s].zuege;
  for (let i = 0; i < 6000; i++) {
    const { n, feld, weg } = L.neu(s, i % 10); arten.add(feld.join());
    soll(!L.fertig(feld), s + ': schon fertig'); soll([...feld].sort((a, b) => a - b).every((t, q) => t === q), s + ': Teile fehlen');
    soll(weg.length === z[Math.min(i % 10, z.length - 1)], s + ': Länge');
    // Vertauschungen und Abstand der Lücke müssen zusammen gerade sein
    let v = 0; for (let a = 0; a < n * n; a++) for (let b = a + 1; b < n * n; b++) if (feld[a] > feld[b]) v++;
    const q = feld.indexOf(n * n - 1); soll((v + (n - 1 - q % n) + (n - 1 - Math.floor(q / n))) % 2 === 0, s + ': unlösbar');
    let f = feld; for (const p of weg) { f = L.schieben(f, n, p); if (!f) break; } soll(f && L.fertig(f), s + ': Weg führt nicht zum Ziel');
  }
  console.log(`${L.STUFEN[s].name}: ${arten.size} verschiedene Anfänge in 6000 Versuchen`);
}
{ const f = [0, 1, 2, 3, 4, 5, 6, 7, 8]; soll(L.schieben(f, 3, 4) === null, 'schräg'); soll(L.schieben(f, 3, 6).join() === '0,1,2,3,4,5,8,6,7', 'Reihe schieben'); soll(L.schieben(f, 3, 2).join() === '0,1,8,3,4,2,6,7,5', 'Spalte schieben'); }
console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
