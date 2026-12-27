// Pruefwerkzeug (wird im Spiel NICHT geladen): prueft die Kurvenschilder (schilder.js).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-schilder.js [Schritt=1: jede Nummer]
// Je Streckennummer (mit ihrer Welt) wird nachgerechnet, unabhaengig von schilder.js:
//   1. jede Kurve hat genau ein Schild, Geraden keines, 60 Teilstuecke vor Kurvenbeginn (scharfe Kurven 90),
//      mit richtiger Richtung, richtiger Pfeilzahl (ab Staerke 4 zwei) und auf der kurvenaeusseren Seite;
//   2. Verlauf, Hindernisse und Sterne sind dieselben wie ohne Schilder;
//   3. bei den Randobjekten fehlen hoechstens welche dicht vor einem Schild auf dessen Seite, sonst ist alles gleich,
//      und dort steht keines mehr, das das Schild verdecken wuerde.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
const seite = fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8');
['werkzeug', 'schwierigkeit', 'strecke-daten', ...seite.match(/landschaft-[\w-]+(?=\.js)/g), 'schilder', 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'niveau']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, Z = R.Zufallsstrecke, WAHL = R.LandschaftWahl, S = R.Schilder;
const schritt = parseInt(process.argv[2] || '1', 10);
let fehler = 0;
const fail = t => { fehler++; if (fehler <= 25) console.log('  FEHLER: ' + t); };

if (!/src="schilder\.js/.test(seite)) fail('schilder.js ist nicht in der Spielseite eingebunden');
if (Z.ZAHLEN.engAb !== 4) fail('Grenze fuer scharfe Kurven ist ' + Z.ZAHLEN.engAb + ' statt 4');
WAHL.reihenfolge.forEach(k => { if (!R.Landschaften[k].schild) fail(k + ': kein Material fuer die Schilder'); });

function bauen(daten, mitSchildern, regeln) {
  R.Schilder = mitSchildern ? S : null;
  const s = R.Strecke.bauen(daten, T);
  R.Inhalte.setzen(s, daten, regeln);
  R.Schilder = S;
  return s;
}
const regeln = R.Schwierigkeit.waehle('mittel');
const nummern = [];
for (let n = 1000; n <= 9999; n += schritt) nummern.push(n);
for (let n = 10000; n <= Z.ZAHLEN.zusatzBis; n += schritt) nummern.push(n);
let schilder = 0, scharfe = 0, weg = 0, objekte = 0;
const welten = {}, staerken = new Set();

nummern.forEach(nr => {
  const land = WAHL.fuer(nr), tag = 'Nr. ' + nr + ': ';
  welten[land.name] = (welten[land.name] || 0) + 1;
  const daten = R.Strecke.zusammen(Z.erzeuge(nr, land, R.Daten.sommer), land);
  const mit = bauen(daten, true, regeln), ohne = bauen(daten, false, regeln);
  const N = mit.teile.length;

  // 1. Schilder
  const soll = new Map();
  let start = 0;
  daten.abschnitte.forEach(a => {
    if (a[3] !== 0) {
      staerken.add(Math.abs(a[3]));
      soll.set((start - (!daten.wand && Math.abs(a[3]) >= 4 ? 90 : 60) + N) % N, { richtung: a[3] > 0 ? 1 : -1, seite: a[3] > 0 ? -1 : 1, scharf: Math.abs(a[3]) >= 4, start: start });
      // am angekuendigten Kurvenbeginn faengt die Kurve wirklich an
      const k = mit.teile[(start + Math.floor(a[0] / 2)) % N].kurve;
      if (k * a[3] <= 0) fail(tag + 'Kurve bei ' + start + ' passt nicht zum Abschnitt');
    }
    start += a[0] + a[1] + a[2];
  });
  let ist = 0;
  mit.teile.forEach((t, i) => {
    if (!t.schild) return;
    ist++;
    const w = soll.get(i), g = t.schild;
    if (!w) return fail(tag + 'Schild ohne Kurve bei ' + i);
    if (g.richtung !== w.richtung) fail(tag + 'falsche Richtung bei ' + i);
    if (g.seite !== w.seite) fail(tag + 'falsche Seite bei ' + i);
    if (g.scharf !== w.scharf) fail(tag + 'falsche Pfeilzahl bei ' + i);
    if (S.schluessel(g) !== (w.richtung > 0 ? 'r' : 'l') + (w.scharf ? 2 : 1)) fail(tag + 'falsches Schildbild bei ' + i);
    if (g.scharf) scharfe++;
  });
  if (ist !== soll.size || mit.schilder.length !== soll.size) fail(tag + ist + ' Schilder bei ' + soll.size + ' Kurven');
  schilder += ist;

  // 2. Verlauf, Hindernisse, Sterne unveraendert
  const inhalt = s => JSON.stringify([s.teile.map(t => [t.kurve, t.p2.welt.y, t.ziel]), s.hindernisse, s.sterne, s.ereignisse.map(e => [e.von, e.bis, e.muster])]);
  if (inhalt(mit) !== inhalt(ohne)) fail(tag + 'Verlauf, Hindernisse oder Sterne veraendert');

  // 3. Randobjekte
  for (let i = 0; i < N; i++) {
    const vorher = ohne.teile[i].objekte.map(o => JSON.stringify(o)), nachher = mit.teile[i].objekte.map(o => JSON.stringify(o));
    objekte += vorher.length;
    let j = 0;
    vorher.forEach(txt => {
      if (nachher[j] === txt) { j++; return; }
      weg++;
      const o = JSON.parse(txt);
      const nah = mit.schilder.some(g => { const q = (i - g.seg + N + N / 2) % N - N / 2; return q >= -40 && q <= 3 && o.versatz * g.seite > 0; });
      if (!nah) fail(tag + 'Randobjekt ohne Grund entfernt bei ' + i);
    });
    if (j !== nachher.length) fail(tag + 'Randobjekte geaendert bei ' + i);
  }
  mit.schilder.forEach(g => {
    for (let q = -40; q <= 3; q++) mit.teile[(g.seg + q + N) % N].objekte.forEach(o => {
      if (o.versatz * g.seite > 0 && Math.abs(o.versatz) - daten.objekte[o.name].breite * (o.groesse || 1) / 2 < S.VERSATZ + S.BREITE / 2)
        fail(tag + o.name + ' steht vor dem Schild bei ' + g.seg);
    });
  });
});

console.log(nummern.length + ' Streckennummern geprueft (' + Object.keys(welten).map(k => k + ' ' + welten[k]).join(', ') + ')');
console.log('Schilder: ' + schilder + ' (davon doppelt ' + scharfe + '), im Mittel ' + (schilder / nummern.length).toFixed(1) + ' je Strecke; Kurvenstaerken ' + [...staerken].sort().join(', '));
console.log('Randobjekte gewichen: ' + weg + ' von ' + objekte + ' (' + (100 * weg / objekte).toFixed(1) + ' %)');
console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
