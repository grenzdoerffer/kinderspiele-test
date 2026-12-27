// Pruefwerkzeug (wird im Spiel NICHT geladen): simulierte Fahrer fahren viele Rennen hintereinander,
// das Niveau der Gegner wird wie im Spiel nach jedem Rennen angepasst.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-niveau.js [Rennen je Fahrer] [Fahrer ...]
// Beispiel:                     node spiele/rennen/pruefen-niveau.js 15 anfaenger mittel gut schwach
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
const w = { console, Math, Date, performance, Uint8Array, Array, Object, JSON, Number, String, isNaN, Promise, setTimeout };
w.window = w;
w.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
vm.createContext(w);
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'pruefen-simulation']
  .forEach(d => vm.runInContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), w, { filename: d }));
const R = w.Rennen;
const daten = R.Strecke.zusammen(R.Daten.sommer, R.Landschaften[process.env.LANDSCHAFT || 'sommerwald']);
R.StreckeGebaut = R.Strecke.bauen(daten, R.Technik);
R.Regeln = R.Schwierigkeit.waehle('mittel');
R.Inhalte.setzen(R.StreckeGebaut, daten, R.Regeln);

const anzahl = parseInt(process.argv[2] || '15', 10);
const serien = parseInt(process.argv[3] || '1', 10);          // so viele unabhaengige Serien je Fahrer
const namen = process.argv.length > 4 ? process.argv.slice(4) : ['anfaenger', 'mittel', 'gut', 'schwach'];
const mittel = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
namen.forEach(name => {
  const alle = [];
  for (let v = 0; v < serien; v++) {
    const s = R.Sim.serie(name, anzahl, undefined, v);
    alle.push(s);
    const plaetze = s.map(x => x.platz);
    console.log(name + ' Serie ' + (v + 1) + ': Plaetze ' + plaetze.join(' ') + ' | Niveau ' + s.map(x => x.niveau.toFixed(1)).join(' '));
  }
  // Auswertung ab dem 5. Rennen ("nach wenigen Rennen")
  const ab5 = [].concat(...alle.map(s => s.slice(4).map(x => x.platz)));
  const rennen5 = alle.map(s => mittel(s.slice(4).map(x => x.platz)));
  const ersteVier = [].concat(...alle.map(s => s.slice(0, 4).map(x => x.platz)));
  let spruenge = 0, paare = 0;
  alle.forEach(s => { for (let i = 1; i < s.length; i++) { paare++; if (Math.abs(s[i].platz - s[i - 1].platz) >= 5) spruenge++; } });
  const anteil = f => (100 * ab5.filter(f).length / ab5.length).toFixed(0) + ' %';
  console.log('== ' + name + ': ' + serien + ' Serien x ' + anzahl + ' Rennen');
  console.log('   Mittel Platz erste 4 Rennen: ' + mittel(ersteVier).toFixed(2) + ' | ab Rennen 5: ' + mittel(ab5).toFixed(2) +
    ' (je Serie ' + rennen5.map(x => x.toFixed(1)).join(', ') + ')');
  console.log('   ab Rennen 5: Platz 1: ' + anteil(p => p === 1) + ', Platz 2-4: ' + anteil(p => p >= 2 && p <= 4) +
    ', Platz 5-6: ' + anteil(p => p === 5 || p === 6) + ', Platz 7-8: ' + anteil(p => p >= 7) +
    ' | Spruenge um 5+ Plaetze zwischen zwei Rennen: ' + spruenge + ' von ' + paare);
  console.log('   Niveau ab Rennen 5: Mittel ' + mittel([].concat(...alle.map(s => s.slice(4).map(x => x.niveau)))).toFixed(2));
});
