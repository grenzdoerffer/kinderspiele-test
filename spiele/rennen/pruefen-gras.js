// Pruefwerkzeug (wird im Spiel NICHT geladen): Lohnt es sich, vor engen Kurven vom Gas zu gehen oder zu bremsen,
// statt mit Vollgas ueber das Gras zu fahren? Zwei Fahrer fahren je 4 ganze Rennen allein (ohne Gegner, fast ohne Hindernisse):
//   vollgas: immer Gas, lenkt nur zur Mitte
//   bremser: nimmt das Gas weg und bremst so, dass die Kurven (fast) ohne Gras gehen (Sicherheit 0,97 und 1,02)
// Verglichen werden die bisherige Grasregel (sofort volle Bremswirkung) und die neue (waechst mit der Zeit).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-gras.js
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
const w = { console, Math, Date, performance, Uint8Array, Array, Object, JSON, Number, String, isNaN, Promise, setTimeout };
w.window = w;
w.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
vm.createContext(w);
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf']
  .forEach(d => vm.runInContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), w, { filename: d }));
const R = w.Rennen, T = R.Technik, daten = R.Strecke.zusammen(R.Daten.sommer, R.Landschaften[process.env.LANDSCHAFT || 'sommerwald']), strecke = R.Strecke.bauen(daten, T);

function solo(art, samen, sicherheit) {
  const regeln = Object.assign({}, R.Schwierigkeit.waehle('mittel'), { hindernisseProRunde: 1, sterneProRunde: 0, verkehr: Object.assign({}, R.Schwierigkeit.waehle('mittel').verkehr, { proRunde: 0 }) });
  R.Inhalte.setzen(strecke, daten, regeln);
  const r = R.Rennlauf.neu(strecke, regeln, samen), z = r.spieler;
  r.gegner = []; r.autos = [z];
  const e = { links: false, rechts: false, gas: false, bremse: false };
  R.Rennlauf.starten(r);
  let t = 0, gras = 0, naechste = 0;
  while (r.phase !== 'ziel' && t < 600) {
    if (r.phase === 'rennen' && r.zeit >= naechste) {
      naechste = r.zeit + 0.1;
      e.gas = true; e.bremse = false;
      if (art === 'bremser') { const g = R.Gegner.kurvenTempo(r, z, 22, sicherheit); e.gas = z.tempo < g; e.bremse = z.tempo > g + 600; }
      const d = 0 - z.x; e.links = d < -0.05; e.rechts = d > 0.05;
    }
    R.Rennlauf.aktualisiere(r, e, 1 / 60); t += 1 / 60;
    if (r.phase === 'rennen' && z.nebenStrasse) gras += 1 / 60;
  }
  return { zeit: r.ergebnis.zeit, gras: gras };
}
function mittel(art, sicherheit) {
  const a = []; for (let s = 0; s < 4; s++) a.push(solo(art, 100 + s, sicherheit));
  return { zeit: a.reduce((x, y) => x + y.zeit, 0) / a.length, gras: a.reduce((x, y) => x + y.gras, 0) / a.length };
}
const felder = ['grasBremseStart', 'grasBremseZuwachs', 'grasBremseHoechst', 'grasNachJeSekunde'];
const neu = {}; felder.forEach(f => neu[f] = T[f]);
// bisher (alte Regel vor der Zeitmessung): sofort volle Bremswirkung 4,0 und immer 2,5 Sekunden schwache Beschleunigung danach
const bisher = { grasBremseStart: 4, grasBremseZuwachs: 0, grasBremseHoechst: 4, grasNachJeSekunde: 1e9 };
let vorsprung = 0;
[['bisherige Grasregel', bisher], ['neue Grasregel', neu]].forEach(p => {
  Object.assign(T, p[1]);
  const v = mittel('vollgas'), b1 = mittel('bremser', 0.97), b2 = mittel('bremser', 1.02);
  const best = b1.zeit < b2.zeit ? b1 : b2;
  console.log(p[0] + ':');
  console.log('  Vollgas (ueber das Gras):  ' + v.zeit.toFixed(1) + ' s, davon ' + v.gras.toFixed(1) + ' s auf dem Gras');
  console.log('  Bremser, Sicherheit 0,97:  ' + b1.zeit.toFixed(1) + ' s, ' + b1.gras.toFixed(1) + ' s auf dem Gras');
  console.log('  Bremser, Sicherheit 1,02:  ' + b2.zeit.toFixed(1) + ' s, ' + b2.gras.toFixed(1) + ' s auf dem Gras');
  vorsprung = 100 * (v.zeit - best.zeit) / v.zeit;
  console.log('  Vorsprung des besten Bremsers vor Vollgas: ' + (v.zeit - best.zeit).toFixed(1) + ' s (' + vorsprung.toFixed(1) + ' Prozent)');
});
const ok = vorsprung >= 3;
console.log('Ziel: Bremsen mindestens 3 Prozent schneller als Vollgas (neue Regel): ' + (ok ? 'OK' : 'NICHT ERREICHT'));
process.exitCode = ok ? 0 : 1;
