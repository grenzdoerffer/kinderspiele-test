// Prüft das Bilderrätsel rechnerisch: Jedes Rätsel ist ohne Raten lösbar (Linienlöser) und hat genau eine Lösung
// (zweites, unabhängiges Verfahren: alle Zeilenmöglichkeiten durchprobieren). Aufruf: node werkzeuge/bilderraetsel-pruefen.js
'use strict';
const B = require('../spiele/bilderraetsel/logik.js').Bilderraetsel, { BILDER } = require('../spiele/bilderraetsel/bilder.js');
let fehler = 0;
const soll = (ok, text) => { if (!ok) { fehler++; console.log('FEHLER ' + text); } };

// Zählt Lösungen: Zeile für Zeile jede Möglichkeit, Spalten werden als Anfangsstück verglichen. Höchstens 2.
function zaehle(zahl, n) {
  const zeilen = [];
  for (let r = 0; r < n; r++) {
    zeilen.push([]);
    for (let w = 0; w < 1 << n; w++) if (B.bloecke([...Array(n)].map((_, i) => w >> i & 1)).join() === zahl[r].join()) zeilen[r].push(w);
  }
  const passt = (sp, bis, s) => {               // Spalte s bis Zeile "bis": Blöcke sind Anfang der verlangten
    const z = zahl[n + s][0] ? zahl[n + s] : []; let k = 0, lauf = 0;
    for (let r = 0; r <= bis; r++) { if (sp[r] >> s & 1) { if (++lauf > (z[k] || 0)) return false; } else if (lauf) { if (lauf !== z[k]) return false; k++; lauf = 0; } }
    const rest = z.slice(k).reduce((a, b) => a + b + 1, -1) - lauf;
    if (bis === n - 1) return lauf ? k === z.length - 1 && lauf === z[k] : k === z.length;
    return rest <= n - 1 - bis;
  };
  let gefunden = 0; const sp = [];
  (function weiter(r) {
    if (gefunden > 1) return;
    if (r === n) { gefunden++; return; }
    for (const w of zeilen[r]) { sp[r] = w; let gut = true; for (let s = 0; s < n && gut; s++) gut = passt(sp, r, s); if (gut) weiter(r + 1); }
  })(0);
  return gefunden;
}

const ids = new Set(), muster = new Set();
for (const b of BILDER) {
  const n = B.STUFEN[b.stufe].n, l = B.lesen(b.gitter), z = B.zahlen(l, n), r = B.loesen(z, n);
  soll(l.length === n * n, b.id + ': Größe'); soll(!ids.has(b.id), b.id + ' doppelt'); soll(!muster.has(b.gitter.join()), b.id + ': Muster doppelt');
  ids.add(b.id); muster.add(b.gitter.join());
  soll(r.fertig && B.fertig(r.feld, l), b.id + ': nicht ohne Raten lösbar');
  const a = zaehle(z, n); soll(a === 1, b.id + ': ' + (a ? 'mehrere Lösungen' : 'keine Lösung'));
  // Die Hilfe allein führt zum Ziel und nennt nie etwas Falsches, auch aus einem fehlerhaften Stand
  const f = l.map((v, i) => i % 7 === 3 ? 2 - v + (v ? 1 : -1) : 0); let zuege = 0, h;
  while (!B.fertig(f, l) && zuege++ < 400 && (h = B.hilfe(f, l, z, n))) { if (h.wert) soll((h.wert === 1) === (l[h.i] === 1), b.id + ': falsche Hilfe'); f[h.i] = h.wert; }
  soll(B.fertig(f, l), b.id + ': Hilfe führt nicht zum Ziel');
}
for (const s in B.STUFEN) { const a = BILDER.filter(b => b.stufe === s).length; soll(a >= 8, s + ': nur ' + a); console.log(B.STUFEN[s].name + ': ' + a + ' Rätsel, ' + B.STUFEN[s].n + ' x ' + B.STUFEN[s].n); }
console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
