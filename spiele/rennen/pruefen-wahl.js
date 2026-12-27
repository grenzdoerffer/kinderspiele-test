// Pruefwerkzeug (wird im Spiel NICHT geladen): prueft die Landschaftswahl auf dem Startbild und die Bildratenunabhaengigkeit.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-wahl.js
//   1. Je Landschaft aus landschaften.js 100 Wuerfe: immer die richtige Landschaft, immer eine andere Nummer als zuvor.
//   2. Zufall: alle Landschaften sind etwa gleich haeufig, und nach Moeglichkeit wechselt sie.
//   3. Dieselbe Nummer ergibt dieselbe Strecke und dieselbe Landschaft (auch ueber eine neu gebaute Strecke).
//   4. Bildratenunabhaengigkeit: dasselbe Rennen mit 1/60 s und mit 1/120 s je Bild (und 1/30 s zum Vergleich) mit festen Eingaben.
//      Ohne Hindernisse (ein Treffer ist ein Einzelereignis, nach dem sich Rennen mit verschiedener Bildrate zwangslaeufig trennen).
// Die Speicherung der Auswahl wird im Browser geprueft (siehe Bericht).
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall',
 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, WAHL = R.LandschaftWahl, Z = R.Zufallsstrecke;
let fehler = 0;
function pruefe(ok, text) { if (!ok) { fehler++; console.log('FEHLER: ' + text); } }

console.log('== 1. Feste Auswahl (100 Wuerfe je Auswahl)');
WAHL.reihenfolge.forEach(w => {
  let nr, falsch = 0, gleich = 0;
  for (let k = 0; k < 100; k++) { const n = WAHL.nummerWuerfeln(nr, w); if (WAHL.schluessel(n) !== w) falsch++; if (n === nr) gleich++; pruefe(Z.nummerGueltig(n), 'Nummer ungueltig ' + n); nr = n; }
  console.log('  ' + w + ': falsche Landschaft ' + falsch + ' von 100, gleiche Nummer wie zuvor ' + gleich);
  pruefe(falsch === 0, w + ': falsche Landschaft'); pruefe(gleich === 0, w + ': Nummer wiederholt');
});
pruefe(WAHL.gueltig('zufall') && WAHL.gueltig('wueste') && !WAHL.gueltig('x') && !WAHL.gueltig(null), 'gueltig() falsch');

console.log('== 2. Zufall');
const zaehl = {}; let nr, wieder = 0; const N = 3000;
for (let k = 0; k < N; k++) { const n = WAHL.nummerWuerfeln(nr, 'zufall'); const s = WAHL.schluessel(n); zaehl[s] = (zaehl[s] || 0) + 1; if (nr !== undefined && s === WAHL.schluessel(nr)) wieder++; nr = n; }
WAHL.reihenfolge.forEach(k => { const a = zaehl[k] / N; console.log('  ' + k + ': ' + (100 * a).toFixed(1) + ' %'); pruefe(Math.abs(a - 1 / WAHL.reihenfolge.length) < 0.035, k + ' nicht gleich haeufig'); });
console.log('  gleiche Landschaft zweimal hintereinander: ' + wieder + ' von ' + N); pruefe(wieder === 0, 'Zufall wiederholt die Landschaft');

console.log('== 3. Dieselbe Nummer, dieselbe Strecke und Landschaft');
function bauen(n) {
  const l = WAHL.fuer(n), d = R.Strecke.zusammen(Z.erzeuge(n, l, R.Daten.sommer), l);
  return { name: d.landschaftName, json: JSON.stringify(d) };
}
let ungleich = 0;
for (let k = 0; k < 60; k++) { const n = WAHL.nummerWuerfeln(undefined, WAHL.reihenfolge.concat('zufall')[k % (WAHL.reihenfolge.length + 1)]); const a = bauen(n), b = bauen(n); if (a.json !== b.json || a.name !== b.name || a.name !== WAHL.fuer(n).name) ungleich++; }
console.log('  60 Nummern zweimal gebaut: ungleich ' + ungleich); pruefe(ungleich === 0, 'Nummer ergibt nicht dieselbe Strecke');
const feste = { 1000: 'sommerwald' }; // Ableitung unveraendert: Stichprobe gegen die Formel
let abw = 0; for (let n = 1000; n < 1100; n++) { const h0 = (function (x) { let h = Math.imul(x | 0, 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return WAHL.basis[h % WAHL.basis.length]; })(n); if (WAHL.schluessel(n) !== h0) abw++; }
console.log('  Ableitung Nummer -> Landschaft gegen die urspruengliche Formel (100 Nummern): Abweichungen ' + abw); pruefe(abw === 0, 'Ableitung geaendert');

let fremd = 0; for (const k in WAHL.bereiche) for (let n = WAHL.bereiche[k][0]; n <= WAHL.bereiche[k][1]; n++) if (WAHL.schluessel(n) !== k || !Z.nummerGueltig(n)) fremd++;
console.log('  eigene Nummernbereiche: falsch ' + fremd); pruefe(fremd === 0, 'Nummernbereich falsch');

console.log('== 4. Bildratenunabhaengigkeit (60 Hz = 1/60 s je Bild, 120 Hz = 1/120 s je Bild)');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'pruefen-simulation.js'), 'utf8'), { filename: 'pruefen-simulation' });
// a) Geradeaus, nur Gas, 3 s auf der Strasse (reine Fahrphysik, ohne Hindernisse und Gegner): beide Bildraten muessen zum selben Wert streben.
function gerade(nummer, bild) {
  const l = WAHL.fuer(nummer), daten = R.Strecke.zusammen(Z.erzeuge(nummer, l, R.Daten.sommer), l), S = R.Strecke.bauen(daten, T);
  R.Inhalte.setzen(S, daten, R.Niveau.regeln(3));
  const regeln = R.Niveau.vorbereiten(S, daten, 3), r = R.Rennlauf.neu(S, regeln, 1017);
  S.teile.forEach(t => { t.hindernisse.length = 0; }); r.gegner = []; r.autos = [r.spieler];
  const e = { links: false, rechts: false, gas: true, bremse: false, lenkAnalog: null };
  R.Rennlauf.starten(r);
  let t = 0;
  while (!(r.phase === 'rennen' && r.zeit >= 3 - 1e-6) && t < 20) { R.Rennlauf.aktualisiere(r, e, bild); t += bild; }
  return { weg: r.spieler.weg + 3700, tempo: r.spieler.tempo };
}
const g60 = gerade(5000, 1 / 60), g120 = gerade(5000, 1 / 120), g240 = gerade(5000, 1 / 240);
const rel = (a, b) => Math.abs(a - b) / b;
console.log('  Geradeaus 3 s: gefahrener Weg 60 Hz ' + g60.weg.toFixed(0) + ', 120 Hz ' + g120.weg.toFixed(0) + ', Vergleich 240 Hz ' + g240.weg.toFixed(0) +
  ' (Abweichung zu 240 Hz: ' + (100 * rel(g60.weg, g240.weg)).toFixed(2) + ' % bzw. ' + (100 * rel(g120.weg, g240.weg)).toFixed(2) + ' %), Tempo gleich: ' + (g60.tempo === g120.tempo));
pruefe(rel(g60.weg, g120.weg) < 0.01 && rel(g60.tempo, g120.tempo) < 0.01, 'Geradeausfahrt bei 60 und 120 Hz verschieden');
// b) Ganze Rennen mit simulierten Fahrern (sie lenken, bremsen und weichen aus wie ein Mensch, Hindernisse und Gegner wie im Spiel).
//    Einzelne Rennen trennen sich nach jedem Treffer zwangslaeufig (die Fahrer wuerfeln auch), deshalb zaehlt der Mittelwert ueber viele Rennen:
//    in Ordnung bei weniger als 2 % Unterschied oder wenn der Unterschied unter 4 Messfehlern liegt
//    (der Fahrer "mittel" entscheidet alle 0,17 s: bei 60 Hz in 11 Bildern = 0,183 s, bei 120 Hz in 21 Bildern = 0,175 s, das streut mit).
const ANZ = parseInt(process.env.RENNEN || '40', 10);
// Alle Landschaften der Auswahl.
WAHL.reihenfolge.forEach(w => {
  const n = WAHL.nummerWuerfeln(undefined, w), l = WAHL.fuer(n), daten = R.Strecke.zusammen(Z.erzeuge(n, l, R.Daten.sommer), l);
  R.StreckeGebaut = R.Strecke.bauen(daten, T);
  R.Inhalte.setzen(R.StreckeGebaut, daten, R.Niveau.regeln(5));
  ['gut', 'mittel'].forEach(f => {
    const m = { 60: { t: 0, p: 0, h: 0, ziel: 0, l: [] }, 120: { t: 0, p: 0, h: 0, ziel: 0, l: [] } };
    for (let k = 0; k < ANZ; k++) [60, 120].forEach(hz => {
      const x = R.Sim.rennen(f, 100 + k * 13, 1 / hz, 5);
      if (x.zeit !== null) { m[hz].t += x.zeit; m[hz].ziel++; m[hz].l.push(x.zeit); }
      m[hz].p += x.platz; m[hz].h += x.hart;
    });
    const t60 = m[60].t / m[60].ziel, t120 = m[120].t / m[120].ziel, d = Math.abs(t60 - t120) / t60;
    const se = h => { const mw = h.l.reduce((a, b) => a + b, 0) / h.l.length; return Math.sqrt(h.l.reduce((a, b) => a + (b - mw) * (b - mw), 0) / (h.l.length - 1) / h.l.length); };
    const sed = Math.sqrt(se(m[60]) * se(m[60]) + se(m[120]) * se(m[120]));
    console.log('  ' + w + ' (Nr. ' + n + '), Fahrer ' + f + ', ' + ANZ + ' Rennen: Zeit im Mittel 60 Hz ' + t60.toFixed(1) + ' s, 120 Hz ' + t120.toFixed(1) + ' s (Abw. ' + (100 * d).toFixed(2) + ' %, Messfehler der Differenz +-' + sed.toFixed(1) + ' s), Platz ' + (m[60].p / ANZ).toFixed(1) + ' / ' + (m[120].p / ANZ).toFixed(1) + ', harte Treffer ' + m[60].h + ' / ' + m[120].h + ', im Ziel ' + m[60].ziel + ' / ' + m[120].ziel);
    pruefe(m[60].ziel === ANZ && m[120].ziel === ANZ, w + '/' + f + ': nicht alle im Ziel');
    pruefe(d < 0.02 || Math.abs(t60 - t120) < 4 * sed, w + "/" + f + ": Rennzeit bei 60 und 120 Hz verschieden (mehr als 2 % und mehr als 4 Messfehler)");
  });
});
console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
