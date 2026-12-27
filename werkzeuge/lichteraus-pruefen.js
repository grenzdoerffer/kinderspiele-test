// Prüft "Lichter aus" rechnerisch: Jedes Haus ist lösbar und der angegebene kürzeste Weg stimmt. Gegenprobe mit einem
// zweiten Verfahren: von "alles dunkel" aus Schritt für Schritt alle Stände erreichen. Aufruf: node werkzeuge/lichteraus-pruefen.js
'use strict';
const L = require('../spiele/lichteraus/logik.js').LichterAus;
let fehler = 0;
const soll = (ok, t) => { if (!ok) { fehler++; if (fehler < 9) console.log('FEHLER ' + t); } };
for (const s in L.STUFEN) {
  const { n, name, zuege } = L.STUFEN[s], weite = new Int8Array(2 ** (n * n)).fill(-1), m = [...Array(n * n)].map((_, i) => L.maske(i, n));
  weite[0] = 0;
  for (let rand = [0], w = 1; rand.length; w++) { const neu = []; for (const a of rand) for (const x of m) if (weite[a ^ x] < 0) { weite[a ^ x] = w; neu.push(a ^ x); } rand = neu; }
  const arten = new Set();
  for (let i = 0; i < 3000; i++) {
    const haus = i % 12, r = L.neu(s, haus); arten.add(r.stand);
    soll(weite[r.stand] === r.zuege, `${s}: kürzester Weg ${r.zuege} statt ${weite[r.stand]}`);
    soll(r.zuege === zuege[Math.min(haus, zuege.length - 1)], s + ': Anzahl ' + r.zuege);
    let t = L.loesen(r.stand, n), a = r.stand; for (let k = 0; k < n * n; k++) if (t >> k & 1) a ^= m[k];
    soll(a === 0, s + ': Weg führt nicht zum Ziel');
  }
  console.log(`${name}: ${n} x ${n}, ${arten.size} verschiedene Häuser in 3000 Versuchen`);
}
console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
