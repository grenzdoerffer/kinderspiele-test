// Prüft die Regeln von Tic-Tac-Toe (Node, ohne Browser): alle klassischen Partien vollständig,
// "Nur drei" und "Blitz" mit zufälligen Partien gegen eine unabhängige Rechnung, Zeit.
// Aufruf:  node werkzeuge/dreier-pruefen.js   -> "GESAMT: OK"
'use strict';
const D = require('../spiele/dreier/logik.js');
let fehler = 0;
const sag = (name, ok) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name); };
// Unabhängige Suche: magisches Quadrat, drei Felder derselben Farbe mit Summe 15
const MAGISCH = [2, 7, 6, 9, 5, 1, 4, 3, 8];
function gewinnt(feld, wer) {
  const n = feld.map((f, i) => f === wer ? MAGISCH[i] : 0).filter(Boolean);
  return n.some((a, i) => n.some((b, j) => j > i && n.some((c, k) => k > j && a + b + c === 15)));
}

const zahl = { sonne: 0, mond: 0, keiner: 0 };
let gut = true;
(function alle(zuege) {
  const z = D.neu('leicht', 'sonne');
  zuege.forEach(n => D.setze(z, n));
  if (z.ende !== (gewinnt(z.feld, 'sonne') || gewinnt(z.feld, 'mond') || zuege.length === 9)) gut = false;
  if (z.sieger && !gewinnt(z.feld, z.sieger)) gut = false;
  if (z.ende) { zahl[z.sieger || 'keiner']++; return; }
  for (let n = 0; n < 9; n++) if (z.feld[n] === null) alle(zuege.concat(n));
})([]);
sag('Klassisch: alle Partien durchgespielt ' + JSON.stringify(zahl), gut && zahl.sonne === 131184 && zahl.mond === 77904 && zahl.keiner === 46080);

let drei = true, laengste = 0;
for (const stufe of ['mittel', 'schwer']) for (let p = 0; p < 5000; p++) {
  const z = D.neu(stufe, p % 2 ? 'sonne' : 'mond'), soll = { sonne: [], mond: [] };
  let zuege = 0;
  while (!z.ende) {
    const n = Math.floor(Math.random() * 9), wer = z.dran, belegt = z.feld[n] !== null, blass = D.geht(z, wer), zug = D.setze(z, n);
    if (belegt) { if (zug || z.dran !== wer) drei = false; continue; }
    soll[wer].push(n); zuege++;
    const weg = soll[wer].length > 3 ? soll[wer].shift() : null;
    const feld = Array(9).fill(null); for (const f in soll) soll[f].forEach(i => { feld[i] = f; });
    if (zug.weg !== weg || blass !== weg || feld.join() !== z.feld.join() || (z.sieger === wer) !== gewinnt(feld, wer)) drei = false;
    if (!z.ende && z.dran !== D.andere(wer)) drei = false;
  }
  if (!z.sieger) drei = false;
  laengste = Math.max(laengste, zuege);
}
sag('Nur drei und Blitz: das älteste geht, nie mehr als drei, 10000 Partien, längste ' + laengste + ' Züge', drei);

const z = D.neu('schwer', 'sonne');
sag('Zeit läuft und verfällt', !D.zeit(z, 4.9) && D.zeit(z, 0.2) && z.dran === 'mond' && z.rest === 5 && z.verpasst === 1);
D.zeit(z, 2); D.setze(z, 0);
sag('Ein Zug setzt die Zeit zurück', z.rest === 5 && z.verpasst === 0);
sag('Ohne Zeitvorgabe verfällt nichts', !D.zeit(D.neu('leicht'), 1000) && !D.zeit(D.neu('mittel'), 1000));

console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
