// Pruefwerkzeug (wird im Spiel NICHT geladen): prueft die Landschaften.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-landschaften.js [Anzahl Nummern=200]
//   Mit der Umgebungsvariable NUR=winterberge (jeder Name aus landschaften.js) laeuft nur eine Landschaft (Teil 3).
//   1. Aufbau: jede Landschaft hat alle Teile, und die Hindernisse haben dieselben Trefferflaechen und Wirkungen wie im Sommerwald.
//   2. Auswahl: dieselbe Nummer gibt immer dieselbe Landschaft, alle sind etwa gleich haeufig,
//      und "neue Strecke" waehlt eine andere Landschaft als die vorherige.
//   3. Fuer jede Landschaft laufen die Streckenpruefung, die Durchfahrtspruefung, die Niveau- und die Gras-Pruefung
//      (jeweils als eigener Lauf mit Zeitlimit 600 Sekunden; die Grenze soll nur ein Haengen abfangen, nicht langsame PCs).
const vm = require('vm'), fs = require('fs'), path = require('path'), cp = require('child_process');
globalThis.window = globalThis;
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke-zufall', 'landschaften']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
// Welche Landschaftsdateien es gibt, steht in der Spielseite (Name zusammengesetzt, damit version-setzen.py ihn nicht fuer einen Link haelt)
const R = globalThis.Rennen, WAHL = R.LandschaftWahl, anzahl = parseInt(process.argv[2] || '200', 10);
let fehler = 0;
function pruefe(ok, text) { if (!ok) { fehler++; console.log('FEHLER: ' + text); } }

console.log('== 1. Aufbau');
const teile = ['name', 'hindernisse', 'sterne', 'farben', 'horizont', 'objekte', 'rand'];
const hart = { fels: 0.14, stamm: 0.40, kaktus: 0.14 };
// Jede geladene Landschaft muss in der Auswahl stehen, sonst wird sie weder gespielt noch geprueft
Object.keys(R.Landschaften).forEach(k => pruefe(WAHL.reihenfolge.concat(WAHL.ruhend).indexOf(k) >= 0, k + ' fehlt in der Auswahl (landschaften.js)'));
WAHL.reihenfolge.forEach(k => {
  const L = R.Landschaften[k];
  pruefe(!!L, k + ' fehlt');
  teile.forEach(t => pruefe(L && L[t] !== undefined, k + ': ' + t + ' fehlt'));
  const a = L.hindernisse.arten;
  if (L.eng) return;      // Bergpass: nichts auf der Strasse, eigene Pruefung in pruefen-bergpass.js
  pruefe(a.pfuetze && a.pfuetze.treffer === 0.28 && a.pfuetze.wirkung === 'rutschen', k + ': Rutschflaeche (pfuetze) falsch');
  Object.keys(a).forEach(n => {
    if (n === 'pfuetze') return;
    pruefe(a[n].wirkung === 'hart' && a[n].treffer === hart[n], k + ': Hindernis ' + n + ' hat andere Trefferflaeche (' + a[n].treffer + ')');
  });
  L.hindernisse.ereignisse.forEach(e => e.objekte.forEach(o => pruefe(!!a[o], k + ': Ereignis nennt unbekanntes Hindernis ' + o)));
  L.rand.forEach(r => { pruefe(!!L.objekte[r.objekt], k + ': Rand nennt unbekanntes Objekt ' + r.objekt); pruefe(r.abstand[0] > (k === 'sommerwald' || k === 'versunkenestadt' || k === 'korallenriff' || k === 'winterberge' || k === 'wueste' || k === 'planet' || k === 'hochstadt' ? 1.25 : 1.75), k + ': Randobjekt zu nah an der Strasse'); });
  console.log('  ' + L.name + ': ' + Object.keys(a).join(', ') + ' | Randobjekte ' + Object.keys(L.objekte).join(', '));
});

console.log('== 2. Auswahl');
const zaehl = {};
for (let n = 1000; n <= 9999; n++) { const k = WAHL.schluessel(n); zaehl[k] = (zaehl[k] || 0) + 1; pruefe(WAHL.schluessel(n) === k, 'Auswahl nicht gleichbleibend'); }
WAHL.basis.forEach(k => { const anteil = (zaehl[k] || 0) / 9000; console.log('  ' + k + ': ' + (100 * anteil).toFixed(1) + ' %'); pruefe(Math.abs(anteil * WAHL.basis.length - 1) < 0.1, k + ' nicht gleich haeufig'); });
Object.keys(WAHL.bereiche).forEach(k => { const b = WAHL.bereiche[k]; let ok = true; for (let n = b[0]; n <= b[1]; n++) ok = ok && WAHL.schluessel(n) === k; console.log('  ' + k + ': eigene Nummern ' + b[0] + ' bis ' + b[1]); pruefe(ok, k + ' Nummernbereich falsch'); });
let gleich = 0, nr = 4711;
for (let k = 0; k < 500; k++) { const n2 = WAHL.nummerWuerfeln(nr); if (WAHL.schluessel(n2) === WAHL.schluessel(nr)) gleich++; nr = n2; }
console.log('  "Neue Strecke": gleiche Landschaft wie vorher in ' + gleich + ' von 500');
pruefe(gleich === 0, 'Neue Strecke wiederholt die Landschaft');

console.log('== 3. Pruefungen je Landschaft');
const lauf = [
  ['pruefen-strecke-zufall.js', [String(anzahl), '30']],
  ['pruefen-durchfahrt.js', [String(anzahl), '10']],
  ['pruefen-niveau.js', []],
  ['pruefen-gras.js', []]
];
WAHL.reihenfolge.filter(k => !R.Landschaften[k].eng && (!process.env.NUR || process.env.NUR === k)).forEach(k => {
  lauf.forEach(l => {
    const t0 = Date.now();
    const r = cp.spawnSync(process.execPath, [path.join(__dirname, l[0])].concat(l[1]), { env: Object.assign({}, process.env, { LANDSCHAFT: k, ZEITLIMIT: '570' }), timeout: 600000, encoding: 'utf8' });
    const ok = r.status === 0;
    const zeilen = ((r.stdout || '') + (r.stderr || '')).split('\n').filter(z => /GESAMT|geprueft|FEHLER|HINWEIS|Error|error/.test(z)).slice(-3).join(' | ') + ' (Status ' + r.status + ', Signal ' + r.signal + ')';
    console.log('  ' + k + ' / ' + l[0] + ': ' + (ok ? 'OK' : (r.error ? 'ABBRUCH (Zeitlimit?)' : 'FEHLER')) + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s) ' + (ok ? '' : zeilen));
    pruefe(ok, k + ' / ' + l[0]);
  });
});
console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
