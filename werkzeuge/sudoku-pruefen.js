// Pruefprogramm fuer sudoku/logik.js. NICHT AENDERN.
// Aufruf:  node werkzeuge/sudoku-pruefen.js
const path = require('path');
const S = require(path.join(__dirname, '..', 'spiele', 'sudoku', 'logik.js'));
const SOLL = { mittel: [6, 2, 3, 18], schwer: [9, 3, 3, 36], meister: [9, 3, 3, 28] };
let fehler = 0;
function pruefe(ok, text) {
  if (ok) return;
  fehler++;
  if (fehler <= 15) console.log('FEHLER: ' + text);
}
function zufallAus(a) {
  return function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
}
function gruppen(n, h, b) {
  const g = [];
  for (let i = 0; i < n; i++) {
    const zeile = [], spalte = [], kasten = [];
    for (let k = 0; k < n; k++) {
      zeile.push(i * n + k);
      spalte.push(k * n + i);
      const z = Math.floor(i / h) * h + Math.floor(k / b);
      const s = (i % h) * b + (k % b);
      kasten.push(z * n + s);
    }
    g.push(zeile, spalte, kasten);
  }
  return g;
}
function doppelt(f, g) {
  const m = new Set();
  g.forEach(function (gr) {
    gr.forEach(function (x) { gr.forEach(function (y) { if (x !== y && f[x] && f[x] === f[y]) m.add(x); }); });
  });
  return Array.from(m).sort(function (x, y) { return x - y; });
}
function loeseEinfach(raetsel, n, g) {
  const f = raetsel.slice();
  let weiter = true;
  while (weiter) {
    weiter = false;
    const kann = f.map(function (v, i) {
      if (v) return [];
      const l = [];
      for (let z = 1; z <= n; z++) if (!g.some(function (gr) { return gr.includes(i) && gr.some(function (j) { return f[j] === z; }); })) l.push(z);
      return l;
    });
    let i = kann.findIndex(function (l) { return l.length === 1; });
    if (i >= 0) { f[i] = kann[i][0]; weiter = true; continue; }
    for (const gr of g) {
      for (let z = 1; z <= n && !weiter; z++) {
        const orte = gr.filter(function (j) { return kann[j].includes(z); });
        if (orte.length === 1) { f[orte[0]] = z; weiter = true; }
      }
      if (weiter) break;
    }
  }
  return f;
}
Object.keys(SOLL).forEach(function (id) {
  const n = SOLL[id][0], h = SOLL[id][1], b = SOLL[id][2], anzahl = SOLL[id][3];
  const g = gruppen(n, h, b), st = S.STUFEN[id];
  pruefe(st && st.groesse === n && st.kastenHoehe === h && st.kastenBreite === b && st.vorgaben === anzahl, id + ': STUFEN-Werte falsch');
  const verschieden = new Set();
  let langsam = 0;
  for (let k = 0; k < 100; k++) {
    const start = Date.now();
    const r = S.neu(id, zufallAus(100 + 7919 * k));
    langsam = Math.max(langsam, Date.now() - start);
    const t = id + ' Raetsel ' + k + ': ';
    if (!r || !Array.isArray(r.raetsel) || !Array.isArray(r.loesung) || r.raetsel.length !== n * n || r.loesung.length !== n * n) { pruefe(false, t + 'raetsel oder loesung fehlt oder hat falsche Laenge'); continue; }
    pruefe(r.loesung.every(function (v) { return Number.isInteger(v) && v >= 1 && v <= n; }), t + 'loesung hat ungueltige Zahlen');
    pruefe(doppelt(r.loesung, g).length === 0, t + 'loesung hat doppelte Zahlen');
    pruefe(r.raetsel.every(function (v, i) { return v === 0 || v === r.loesung[i]; }), t + 'raetsel passt nicht zur loesung');
    pruefe(r.raetsel.filter(function (v) { return v !== 0; }).length === anzahl, t + 'falsche Anzahl Vorgaben');
    pruefe(loeseEinfach(r.raetsel, n, g).join() === r.loesung.join(), t + 'nicht mit einfachen Schritten loesbar');
    pruefe(S.neu(id, zufallAus(100 + 7919 * k)).raetsel.join() === r.raetsel.join(), t + 'gleicher Zufall ergibt anderes Raetsel (Math.random benutzt?)');
    verschieden.add(r.raetsel.join());
    pruefe(S.fertig(r.loesung.slice(), id) === true, t + 'fertig(loesung) muss true sein');
    pruefe(S.fertig(r.raetsel.slice(), id) === false, t + 'fertig(raetsel) muss false sein');
    pruefe(S.konflikte(r.raetsel.slice(), id).length === 0, t + 'konflikte(raetsel) muss leer sein');
    const z = zufallAus(k + 5), falsch = r.loesung.slice();
    for (let m = 0; m < 3; m++) falsch[Math.floor(z() * n * n)] = 1 + Math.floor(z() * n);
    const soll = doppelt(falsch, g);
    pruefe(S.konflikte(falsch.slice(), id).join() === soll.join(), t + 'konflikte falsch, soll: ' + soll.join());
    pruefe(S.fertig(falsch.slice(), id) === (soll.length === 0), t + 'fertig bei falschem Feld');
  }
  pruefe(verschieden.size >= 90, id + ': zu viele gleiche Raetsel');
  pruefe(langsam <= 1000, id + ': Erzeugen dauert zu lange (' + langsam + ' ms)');
  console.log(id + ': 100 Raetsel geprueft, ' + verschieden.size + ' verschiedene, laengste Erzeugung ' + langsam + ' ms');
});
console.log(fehler ? 'GESAMT: NICHT OK (' + fehler + ' Fehler)' : 'GESAMT: OK');
process.exitCode = fehler ? 1 : 0;
