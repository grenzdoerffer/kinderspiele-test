// Prüft Trollsalto ohne Browser: Häufigkeit der Lagen aus echten Würfen, eindeutige Erkennung, Regeln, Computerstufen.
// Aufruf: node werkzeuge/trollsalto-pruefen.js [Würfe je Rechenkern]   -> "GESAMT: OK"
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), W = require('../spiele/trollsalto/wurf.js'), L = require('../spiele/trollsalto/logik.js');
if (!isMainThread) {
  const e = []; let ms = 0, max = 0, dauer = 0, versuche = 0;
  for (let i = 0; i < workerData; i++) { const kr = Math.random(), dr = Math.random() * 2 - 1, t = performance.now(), w = W.wurf(kr, dr, Math.random), d = performance.now() - t; ms += d; max = Math.max(max, d); dauer += w.dauer; versuche += w.versuche; e.push([w.lagen[0], w.lagen[1], w.kuscheln ? 1 : 0, w.unklar ? 1 : 0, kr, dr]); }
  parentPort.postMessage({ e, ms, max, dauer, versuche });
} else (async () => {
  let fehler = 0; const sag = (n, ok) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + n); };
  const n = +process.argv[2] || 900, teile = await Promise.all([1, 2, 3, 4, 5, 6].map(() => new Promise((ja, nein) => { const w = new Worker(__filename, { workerData: n }); w.on('message', ja); w.on('error', nein); })));
  const alle = teile.flatMap(t => t.e), z = {}, summe = f => teile.reduce((a, t) => a + t[f], 0);
  alle.forEach(e => { z[e[0]] = (z[e[0]] || 0) + 1; z[e[1]] = (z[e[1]] || 0) + 1; });
  console.log(alle.length + ' Würfe, Rechenzeit ' + (summe('ms') / alle.length).toFixed(0) + ' ms, längste ' + Math.max(...teile.map(t => t.max)).toFixed(0) + ' ms, Flug ' + (summe('dauer') / alle.length).toFixed(1) + ' s, Versuche ' + (summe('versuche') / alle.length).toFixed(1));
  const p = k => (z[k] || 0) / alle.length / 2, reihe = Object.keys(L.LAGEN); reihe.forEach(k => console.log('  ' + L.LAGEN[k].name.padEnd(16) + (p(k) * 100).toFixed(1).padStart(5) + ' %  ' + L.LAGEN[k].punkte + ' Punkte'));
  sag('jeder Wurf eindeutig erkannt', alle.every(e => !e[3])); sag('seltenere Lage bringt mehr', reihe.every((k, i) => !i || p(k) < p(reihe[i - 1])));
  const weg = alle.filter(e => L.werten(...e).weg).length / alle.length, ku = alle.filter(e => e[2]).length / alle.length, gut = alle.filter(e => !L.werten(...e).weg);
  console.log('  Zug weg ' + (weg * 100).toFixed(1) + ' %, Kuscheln ' + (ku * 100).toFixed(1) + ' %, im Schnitt ' + (gut.reduce((a, e) => a + L.werten(...e).punkte, 0) / gut.length).toFixed(1) + ' Punkte'); sag('Zug weg zwischen 15 und 30 Prozent', weg > 0.15 && weg < 0.3);
  sag('Wertung', L.werten('seite', 'seite', true).weg && L.werten('seite', 'kopf').punkte === 51 && L.werten('bauch', 'ruecken', true).punkte === 14);
  // Fairness: Kraft und Drall in 3 x 3 Bereiche teilen, keiner darf die seltenen Lagen sicher machen
  let fair = true, hoch = 0, tief = 1; console.log('  Kraft/Drall      Zug weg  Trollsalto  Kopfstand  Schnitt je Wurf');
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
    const f = alle.filter(e => Math.min(2, e[4] * 3 | 0) === a && Math.min(2, (e[5] + 1) * 1.5 | 0) === b), q = k => f.reduce((s, e) => s + (e[0] === k) + (e[1] === k), 0) / f.length / 2, v = f.filter(e => L.werten(...e).weg).length / f.length, m = f.reduce((s, e) => s + L.werten(...e).punkte, 0) / f.length;
    hoch = Math.max(hoch, m); tief = Math.min(tief === 1 ? 99 : tief, m); if (q('stand') > 0.08 || q('kopf') > 0.02 || v < 0.12 || v > 0.42) fair = false;
    console.log('  ' + ['schwach', 'mittel ', 'stark  '][a] + ' ' + ['links ', 'gerade', 'rechts'][b] + '  ' + [v, q('stand'), q('kopf')].map(x => (x * 100).toFixed(1).padStart(8) + ' %').join('') + m.toFixed(1).padStart(8) + '   (' + f.length + ')');
  }
  sag('keine Einstellung macht seltene Lagen sicher', fair); sag('beste Einstellung höchstens 1,8-mal so gut wie die schlechteste (' + (hoch / tief).toFixed(2) + ')', hoch / tief < 1.8);
  const zieh = () => alle[Math.random() * alle.length | 0];
  function partie(arten, ziel) { const s = L.neu(arten.map((a, i) => ({ name: 'S' + i, art: a })), ziel); let k = 0; while (s.sieger < 0 && k++ < 20000) { const vor = s.spieler.map(x => x.punkte), wer = s.dran; if (L.nochmal(s, Math.random)) { const w = L.wurf(s, ...zieh()); if (w.weg) { L.weiter(s); if (s.spieler.some((x, i) => x.punkte !== vor[i])) return null; } } else { L.sichern(s); if (s.sieger < 0 && s.dran !== (wer + 1) % arten.length) return null; } } return s; }
  const duell = (a, b) => { let g = 0; for (let i = 0; i < 4000; i++) { const s = partie(i % 2 ? [a, b] : [b, a], 100); if (s.spieler[s.sieger].art === a) g++; } return g / 4000; };
  const ml = duell('mittel', 'leicht'), sm = duell('schwer', 'mittel'), sl = duell('schwer', 'leicht'); console.log('  Mittel gegen Leicht ' + (ml * 100).toFixed(0) + ' %, Schwer gegen Mittel ' + (sm * 100).toFixed(0) + ' %, Schwer gegen Leicht ' + (sl * 100).toFixed(0) + ' %');
  sag('Stufen steigen an', ml > 0.54 && sm > 0.52 && sl > ml);
  for (const k of [2, 7, 40]) { const s = partie(Array.from({ length: k }, () => 'schwer'), 100); sag(k + ' Spieler: Partie endet mit Sieger', s && s.sieger >= 0 && s.spieler[s.sieger].punkte >= 100); }
  console.log('GESAMT: ' + (fehler ? fehler + ' FEHLER' : 'OK'));
})();
