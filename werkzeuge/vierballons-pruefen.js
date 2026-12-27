// Prüft die Regeln von Vier Ballons (Node, ohne Browser): Reihen in allen Richtungen und an allen Plätzen,
// volle Röhren, Unentschieden, Zeit, Warnfelder, zufällige Partien gegen eine unabhängige Suche.
// Aufruf:  node werkzeuge/vierballons-pruefen.js   -> "GESAMT: OK"
'use strict';
const V = require('../spiele/vierballons/logik.js');
let fehler = 0;
const sag = (name, ok) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name); };
const bei = (z, s, r) => (z.feld[s] || [])[r];

// Unabhängige Suche: jedes Fenster aus vier Feldern
function suche(z) {
  const treffer = new Set();
  for (let s = 0; s < z.spalten; s++) for (let r = 0; r < z.reihen; r++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const f = [0, 1, 2, 3].map(i => [s + a * i, r + b * i]), farben = f.map(p => bei(z, p[0], p[1]));
    if (farben[0] && farben.every(x => x === farben[0])) f.forEach(p => treffer.add(p.join()));
  }
  return [...treffer].sort().join(' ');
}

let gleich = true, warnung = true, wechsel = true, siege = { rot: 0, blau: 0, keiner: 0 };
for (const stufe of Object.keys(V.STUFEN)) for (let n = 0; n < 3000; n++) {
  const z = V.neu(stufe, n % 2 ? 'rot' : 'blau');
  while (!z.ende) {
    const s = Math.floor(Math.random() * z.spalten), wer = z.dran, soll = V.gefahr(z).some(g => g.spalte === s && g.farbe === wer);
    if (!V.setze(z, s)) continue;
    if (suche(z) !== z.linie.map(f => f.join()).sort().join(' ')) gleich = false;
    if (soll !== (z.sieger === wer)) warnung = false;
    if (!z.ende && z.dran !== V.andere(wer)) wechsel = false;
  }
  siege[z.sieger || 'keiner']++;
}
sag('Sieg wird genau dann erkannt, wenn vier in einer Reihe stehen (9000 Partien)', gleich);
sag('Warnfelder stimmen mit dem Ausgang überein', warnung);
sag('Die Farben wechseln sich ab', wechsel);
sag('Beide Farben gewinnen, auch Unentschieden kommt vor ' + JSON.stringify(siege), siege.rot > 0 && siege.blau > 0 && siege.keiner > 0);

let z = V.neu('mittel', 'rot');
for (let i = 0; i < 6; i++) V.setze(z, 0);
sag('Volle Röhre nimmt nichts an, der Zug bleibt', V.setze(z, 0) === null && z.dran === 'rot' && z.feld[0].length === 6);
sag('Röhren außerhalb nehmen nichts an', V.setze(z, -1) === null && V.setze(z, 7) === null);

z = V.neu('schwer', 'rot');
sag('Zeit läuft und verfällt', !V.zeit(z, 9.9) && V.zeit(z, 0.2) && z.dran === 'blau' && z.rest === 10 && z.verpasst === 1);
V.setze(z, 0);
sag('Ein Zug setzt die Zeit zurück', z.rest === 10 && z.verpasst === 0);
sag('Ohne Zeitvorgabe verfällt nichts', !V.zeit(V.neu('leicht'), 1000));

console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
