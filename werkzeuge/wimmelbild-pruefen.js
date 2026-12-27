// Baut viele Suchbilder und prüft jedes gesuchte Ding: da, einmalig, weit genug sichtbar, mit dem Finger treffbar, kein anderes gesuchtes Ding am selben Fleck.
// Die Sichtbarkeit wird unabhängig von logik.js noch einmal gerechnet (Teile von hinten nach vorn gestapelt).
// Aufruf: node werkzeuge/wimmelbild-pruefen.js [Runden je Stufe und Szene, sonst 60]   -> "GESAMT: OK"
'use strict';
const path = require('path'), fs = require('fs'), w = path.join(__dirname, '../spiele/wimmelbild');
require(path.join(w, 'logik.js')); require(path.join(w, 'szenen.js'));
for (const s of fs.readdirSync(path.join(w, 'szenen'))) require(path.join(w, 'szenen', s, 'daten.js'));
const L = WimmelLogik, n = +process.argv[2] || 60, Z = 3, SB = Math.ceil(L.B / Z), SH = Math.ceil(L.H / Z); let fehler = 0;
const soll = (ok, t) => { if (!ok && ++fehler < 25) console.log('FEHLER ' + t); };
for (const sz of Object.keys(WimmelDaten)) for (const st of Object.keys(L.STUFEN)) {
  const S = L.STUFEN[st], soRund = {}; let teile = 0, zeit = 0, laengste = 0, kleinste = 1, zellenMin = 1e9, alt = [], doppelt = 0, wenig = 0;
  for (let i = 1; i <= n; i++) {
    const t0 = performance.now(), b = L.bauen(WimmelSzenen[sz], WimmelDaten[sz], st, i * 7919, alt), dt = performance.now() - t0; zeit += dt; laengste = Math.max(laengste, dt); teile += b.liste.length;
    const ids = b.ziele.map(o => o.t.id), wo = sz + '/' + st + '/' + i; doppelt += ids.filter(x => alt.includes(x)).length; alt = ids.concat(alt).slice(0, 24);
    if (ids.length < S.zahl) wenig++; soll(ids.length >= S.zahl, wo + ': nur ' + ids.length + ' Dinge'); soll(new Set(ids).size === ids.length, wo + ': doppelt gesucht');
    const vorn = new Int16Array(SB * SH).fill(-1), alle = {};
    for (const o of b.reihenfolge) { const t = o.t, x0 = Math.round(o.x / Z), y0 = Math.round(o.y / Z), bb = Math.max(1, Math.round(o.b / Z)), h = Math.max(1, Math.round(o.h / Z)); let a = 0;
      for (let j = 0; j < h; j++) for (let k = 0; k < bb; k++) { let mi = Math.min(t.mb - 1, Math.floor((k + 0.5) * t.mb / bb)); if (o.sp) mi = t.mb - 1 - mi; if (!t.bits[Math.min(t.mh - 1, Math.floor((j + 0.5) * t.mh / h)) * t.mb + mi]) continue; a++; const x = x0 + k, y = y0 + j; if (x >= 0 && y >= 0 && x < SB && y < SH) vorn[y * SB + x] = o.nr; }
      alle[o.nr] = a; }
    for (const o of b.ziele) {
      soRund[o.t.id] = 1; let sicht = 0, sx = 0, sy = 0; const l = []; for (let k = 0; k < vorn.length; k++) if (vorn[k] === o.nr) { sicht++; l.push(k); }
      const q = sicht / alle[o.nr]; kleinste = Math.min(kleinste, q); zellenMin = Math.min(zellenMin, sicht);
      soll(q >= (o.t.art === 'z' ? S.von : 0.74) - 0.02, wo + ': ' + o.t.id + ' nur ' + Math.round(q * 100) + ' % sichtbar'); soll(sicht >= 22, wo + ': ' + o.t.id + ' zu klein');
      soll(b.liste.filter(a => a.t.id === o.t.id).length === 1, wo + ': ' + o.t.id + ' kommt mehrfach vor');
      soll(o.x >= 0 && o.y >= 0 && o.x + o.b <= L.B && o.tief <= L.H, wo + ': ' + o.t.id + ' ragt aus dem Bild');
      const k = l[l.length >> 1], x = (k % SB + 0.5) * Z, y = (Math.floor(k / SB) + 0.5) * Z; let best = null, bd = 1e9; for (const a of b.ziele) { const d = L.abstand(b, a, x, y, 40); if (d < bd) { bd = d; best = a; } }
      soll(best === o, wo + ': Tipp auf ' + o.t.id + ' trifft ' + (best && best.t.id));
    }
  }
  console.log(`${sz} ${st}: ${n} Bilder, ${Math.round(teile / n)} Teile, sichtbar ab ${Math.round(kleinste * 100)} %, kleinstes Ziel ${zellenMin} Zellen, ${Object.keys(soRund).length} verschiedene Ziele, zu wenig ${wenig}, je Bild ${Math.round(zeit / n)} ms (längstens ${Math.round(laengste)})`);
}
console.log(fehler ? 'GESAMT: ' + fehler + ' FEHLER' : 'GESAMT: OK'); process.exit(fehler ? 1 : 0);
