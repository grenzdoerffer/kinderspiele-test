// Pruefwerkzeug (wird im Spiel NICHT geladen): prueft den Streckengenerator (strecke-zufall.js).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-strecke-zufall.js [Anzahl Nummern] [Anzahl Rennstrecken]
//   1. Regeln: alle Nummern ergeben Strecken, die alle Regeln einhalten (unabhaengig vom Generator nachgerechnet),
//      Hindernisse nur an erlaubten Stellen, Sterne je Runde +-10 Prozent, Erzeugung unter 50 ms.
//   2. Gleiche Nummer = gleiche Daten (Verlauf, Hindernisse, Sterne).
//   3. Fahrer (Anfaenger, mittel, gut, dazu Vollgas fuer die Rundenzeit) fahren je Strecke ein Rennen mit den Gegnern.
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
// Die Dateien laufen im normalen Rahmen (nicht in einer abgeschotteten Huelle), damit die Zeiten dem Browser nahekommen.
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'pruefen-simulation']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, Z = R.Zufallsstrecke, ZA = Z.ZAHLEN, land = R.Landschaften[process.env.LANDSCHAFT || 'sommerwald'];
const nummern = parseInt(process.argv[2] || '200', 10), rennstrecken = parseInt(process.argv[3] || '30', 10);
let fehler = 0;
const fail = t => { fehler++; if (fehler <= 25) console.log('  FEHLER: ' + t); };
const mittel = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);

const sommerDaten = R.Strecke.zusammen(R.Daten.sommer, land);
const sommer = R.Strecke.bauen(sommerDaten, T);
// Zahl der Hindernisse und Sterne wird ohne Sprungrampen geprueft (die raeumen ihren Bereich frei: pruefen-rampen.js)
const regelnMittel = Object.assign({}, R.Schwierigkeit.waehle('mittel'), { ohneRampen: true });
R.Inhalte.setzen(sommer, sommerDaten, regelnMittel);
const sommerLaenge = sommer.teile.length, sommerSterne = sommer.sterne.length;
console.log('Sommerstrecke: ' + sommerLaenge + ' Teilstuecke, ' + sommerSterne + ' Sterne je Runde, ' + sommer.ereignisse.length + ' Hindernisse');

function bauenMit(nummer) {
  const f = Z.erzeuge(nummer, land);
  const d = R.Strecke.zusammen(f, land);
  const s = R.Strecke.bauen(d, T);
  return { f, d, s };
}

// ---------------------------------------------------------------- 1. Regeln
console.log('\n== 1. Regeln (' + nummern + ' Nummern)');
const zeiten = [], laengen = [], versuche = [], sterne = [], erlaubtAnteil = [];
const arten = {};
let notfall = 0, ersterAufruf = 0;
const R0 = R.Inhalte.erlaubteStellen;
for (let k = 0; k < nummern; k++) {
  const nr = 1000 + Math.floor(k * 9000 / nummern) + (k % 7);       // verteilt ueber alle vierstelligen Nummern
  let t0 = performance.now();
  const f = Z.erzeuge(nr, land);
  let dt = performance.now() - t0;
  // Ueber der Grenze: zweimal nachmessen und den besten Wert nehmen. Eine wirklich langsame Strecke bleibt langsam,
  // eine einzelne Stoerung durch den PC faellt heraus.
  if (dt >= 50 && k > 0) console.log('  HINWEIS: Nr. ' + nr + ' brauchte beim ersten Messen ' + dt.toFixed(1) + ' ms (ueber 50 ms), wird nachgemessen');
  for (let w = 0; w < 2 && dt >= 50 && k > 0; w++) { t0 = performance.now(); Z.erzeuge(nr, land); dt = Math.min(dt, performance.now() - t0); }
  if (k === 0) ersterAufruf = dt; else zeiten.push(dt);
  const A = f.abschnitte, n = A.length, tag = 'Nr. ' + nr + ': ';
  if (f.name !== 'Zufallsstrecke') { notfall++; fail(tag + 'Notfallstrecke (' + f.hinweis + ')'); }
  versuche.push(f.versuche);
  // Regeln unabhaengig nachrechnen
  let L = 0, summe = 0, hoehe = 0, folge = 0, geraden = 0, hMax = 0;
  A.forEach((a, i) => {
    L += a[0] + a[1] + a[2]; summe += a[4]; hoehe += a[4]; hMax = Math.max(hMax, Math.abs(a[4]), Math.abs(hoehe));
    if (i > 0 && i < n - 1 && a[3] === 0 && a[4] === 0) geraden++;
    if (Math.abs(a[3]) >= 4) { folge++; if (folge > 2) fail(tag + 'mehr als zwei enge Kurven in Folge'); } else folge = 0;
    if (a[0] !== a[2]) fail(tag + 'Einlauf und Auslauf verschieden');
  });
  laengen.push(L / sommerLaenge);
  if (Math.abs(L / sommerLaenge - 1) > 0.08) fail(tag + 'Laenge ' + L + ' (Sommer ' + sommerLaenge + ')');
  if (summe !== 0) fail(tag + 'Summe der Hoehen ' + summe);
  if (hMax > 54) fail(tag + 'Hoehe ' + hMax + ' ueber 54');
  if (geraden < 3) fail(tag + 'nur ' + geraden + ' Geraden');
  if (A.filter(a => Math.abs(a[3]) >= 4).length < 1) fail(tag + 'keine enge Kurve');
  if (A[0][5] !== 'Start gerade' || A[n - 1][5] !== 'Ausrollen zur Zielgeraden') fail(tag + 'Anfang oder Ende falsch');
  if (!Z.nummerGueltig(f.nummer) || f.nummer !== nr) fail(tag + 'Nummer');
  A.forEach(a => { const nm = a[5].replace(/ (rechts|links)/, '').replace(/ \d$/, ''); arten[nm] = (arten[nm] || 0) + 1; });
  // Bauen, Hindernisse und Sterne
  const d = R.Strecke.zusammen(f, land);
  const s = R.Strecke.bauen(d, T);
  const regeln = R.Niveau.regeln(R.Schwierigkeit.niveau.start + (k % 4) * 0.9);     // verschiedene Niveaus wie im Spiel
  regeln.ohneRampen = true;
  R.Inhalte.setzen(s, d, regeln);
  const N = s.teile.length;
  if (N !== L) fail(tag + 'gebaute Teilstuecke ' + N + ' != ' + L);
  // verbotene Bereiche, unabhaengig berechnet
  const Rg = land.hindernisse.regeln;
  s.hindernisse.forEach(o => {
    const dz = (o.seg - s.ziellinie + N) % N;
    if (dz < Rg.freiNachStart || dz > N - Rg.freiVorStart) fail(tag + 'Hindernis im Startbereich bei ' + o.seg);
    for (let q = -Rg.kurveUmkreis; q <= Rg.kurveUmkreis; q++)
      if (Math.abs(s.teile[(o.seg + q + N) % N].kurve) > Rg.maxKurve) { fail(tag + 'Hindernis in/vor enger Kurve bei ' + o.seg); break; }
    if (!R.Inhalte.sichtbarVon(s, o.seg, Rg.sichtVorher)) fail(tag + 'Hindernis hinter Kuppe bei ' + o.seg);
  });
  const e = s.erlaubt.filter(x => x).length; erlaubtAnteil.push(e / N);
  const reg2 = R.Niveau.regeln(R.Schwierigkeit.niveau.start);
  // Die bequeme Durchfahrt (durchfahrtBequem) nimmt an engen Stellen Hindernisse heraus: hoechstens 4 je Runde
  if (s.ereignisse.length < regeln.hindernisseProRunde - (regeln.durchfahrtBequem ? 5 : 0)) fail(tag + 'nur ' + s.ereignisse.length + ' von ' + regeln.hindernisseProRunde + ' Hindernissen');
  sterne.push(s.sterne.length);
  if (s.sterne.length < sommerSterne * 0.9 || s.sterne.length > sommerSterne * 1.1) fail(tag + s.sterne.length + ' Sterne (Sommer ' + sommerSterne + ')');
  const pr = R.Inhalte.pruefen(s);
  if (!pr.ok) fail(tag + 'Hindernisse nicht befahrbar: ' + JSON.stringify(pr));
}
const sortiert = zeiten.slice().sort((a, b) => a - b);
console.log('  Erzeugung je Strecke: Mittel ' + mittel(zeiten).toFixed(1) + ' ms, groesster Wert ' + sortiert[sortiert.length - 1].toFixed(1) + ' ms, 99% ' + sortiert[Math.floor(sortiert.length * 0.99)].toFixed(1) + ' ms (allererster Aufruf ' + ersterAufruf.toFixed(1) + ' ms, inkl. Messung der Sommerstrecke)');
if (sortiert[sortiert.length - 1] >= 50) fail('Erzeugung ueber 50 ms: ' + sortiert[sortiert.length - 1].toFixed(1));
console.log('  Laenge gegenueber Sommer: ' + (100 * (Math.min(...laengen) - 1)).toFixed(1) + ' % bis +' + (100 * (Math.max(...laengen) - 1)).toFixed(1) + ' %');
console.log('  Versuche je Nummer: Mittel ' + mittel(versuche).toFixed(2) + ', hoechstens ' + Math.max(...versuche) + ' | Notfallstrecken: ' + notfall);
console.log('  Sterne je Runde: ' + Math.min(...sterne) + ' bis ' + Math.max(...sterne) + ' (Sommer ' + sommerSterne + ', erlaubt ' + (sommerSterne * 0.9).toFixed(1) + ' bis ' + (sommerSterne * 1.1).toFixed(1) + ')');
console.log('  Stellen mit erlaubten Hindernissen: ' + (100 * Math.min(...erlaubtAnteil)).toFixed(0) + ' bis ' + (100 * Math.max(...erlaubtAnteil)).toFixed(0) + ' % (Sommer ' + (100 * sommer.erlaubt.filter(x => x).length / sommerLaenge).toFixed(0) + ' %)');
console.log('  Abschnittsarten: ' + Object.keys(arten).sort().map(k => k + ' ' + arten[k]).join(', '));
const kurzNr = {}; for (let k = 0; k < nummern; k++) kurzNr[Z.erzeuge(1000 + k * 37, land).abschnitte.map(a => a[5]).join('|')] = 1;
console.log('  Verschiedene Verlaeufe bei ' + nummern + ' Nummern: ' + Object.keys(kurzNr).length);

// ---------------------------------------------------------------- 2. Gleiche Nummer = gleiche Daten
console.log('\n== 2. Gleiche Nummer, gleiche Daten');
let gleich = 0;
[1000, 1234, 4711, 5555, 9999, 7321].forEach(nr => {
  const a = bauenMit(nr), b = bauenMit(nr);
  R.Inhalte.setzen(a.s, a.d, regelnMittel); R.Inhalte.setzen(b.s, b.d, regelnMittel);
  const dump = x => JSON.stringify([x.f, x.s.teile.map(t => [t.kurve, t.p2.welt.y, t.objekte]), x.s.hindernisse, x.s.sterne, x.s.ereignisse.map(e => [e.von, e.bis, e.muster])]);
  if (dump(a) !== dump(b)) fail('Nummer ' + nr + ' ergibt zwei verschiedene Strecken'); else gleich++;
});
const anders = bauenMit(1001), anders2 = bauenMit(1002);
if (JSON.stringify(anders.f.abschnitte) === JSON.stringify(anders2.f.abschnitte)) fail('Nummern 1001 und 1002 ergeben dieselbe Strecke');
console.log('  ' + gleich + ' von 6 Nummern zweimal identisch (Verlauf, Randobjekte, Hindernisse, Sterne)');

// ---------------------------------------------------------------- 3. Fahrer
console.log('\n== 3. Simulierte Fahrer (' + rennstrecken + ' Strecken)');
const niveau = R.Schwierigkeit.niveau.start;
function fahre(fahrer, S, samen) {
  R.StreckeGebaut = S;
  return R.Sim.rennen(fahrer, samen, undefined, niveau);
}
R.StreckeGebaut = sommer;
const basis = [0, 1, 2].map(i => fahre('vollgas', sommer, 100 + i * 13).zeit);
const basisZeit = mittel(basis);
console.log('  Sommerstrecke, Vollgas: Rennzeit ' + basisZeit.toFixed(1) + ' s (' + basis.join(', ') + ')');
// Rundenzeit des Vollgasfahrers allein auf der Strecke (ohne Gegner, fast ohne Hindernisse), wie in pruefen-gras.js.
// So zaehlt nur der Streckenverlauf; Treffer an Hindernissen sind Glueck (siehe unten) und wuerden das Bild verfaelschen.
function solo(S, d) {
  const regeln = Object.assign({}, R.Schwierigkeit.waehle('mittel'), { hindernisseProRunde: 1, sterneProRunde: 0, verkehr: Object.assign({}, R.Schwierigkeit.waehle('mittel').verkehr, { proRunde: 0 }) });
  R.Inhalte.setzen(S, d, regeln);
  const r = R.Rennlauf.neu(S, regeln, 100), z = r.spieler;
  r.gegner = []; r.autos = [z];
  const e = { links: false, rechts: false, gas: true, bremse: false };
  R.Rennlauf.starten(r);
  let t = 0;
  while (r.phase !== 'ziel' && t < 600) {
    const g = R.Gegner.kurvenTempo(r, z, 70, 0.93); e.gas = z.tempo < g; e.bremse = z.tempo > g + 300;      // vor scharfen Kurven bremsen
    const dx = 0 - z.x; e.links = dx < -0.05; e.rechts = dx > 0.05;
    R.Rennlauf.aktualisiere(r, e, 1 / 60); t += 1 / 60;
  }
  return r.ergebnis ? r.ergebnis.zeit : null;
}
const soloBasis = solo(sommer, sommerDaten);
console.log('  Sommerstrecke, Vollgas allein (ohne Gegner und Hindernisse): ' + soloBasis.toFixed(1) + ' s');
const soloQuote = [];
const ergebnis = { vollgas: [], anfaenger: [], mittel: [], gut: [] };
const t0 = Date.now();
for (let k = 0; k < rennstrecken; k++) {
  const nr = 1000 + Math.floor(k * 9000 / rennstrecken) + 13;
  const d = R.Strecke.zusammen(Z.erzeuge(nr, land), land);
  const S = R.Strecke.bauen(d, T);
  const sz = solo(S, d);
  if (!sz) fail('Strecke ' + nr + ': Vollgas allein kam nicht ins Ziel'); else soloQuote.push(sz / soloBasis);
  R.Inhalte.setzen(S, d, regelnMittel);
  Object.keys(ergebnis).forEach(name => {
    let x;
    try { x = fahre(name, S, 100 + k * 13); } catch (err) { fail('Strecke ' + nr + ', ' + name + ': Ausnahme ' + err.message); return; }
    ergebnis[name].push(x);
    if (!x.zeit || x.platz < 1) fail('Strecke ' + nr + ', ' + name + ': nicht im Ziel');
    if (x.gegnerZeiten.some(v => v === null || !isFinite(v))) fail('Strecke ' + nr + ', ' + name + ': ein Gegner kam nicht ins Ziel');
    if (!isFinite(x.gegnerZeitMittel) || isNaN(x.rho)) fail('Strecke ' + nr + ', ' + name + ': ungueltiger Wert bei Gegnern oder Bewertung');
  });
}
Object.keys(ergebnis).forEach(name => {
  const e = ergebnis[name];
  console.log('  ' + name.padEnd(9) + ': im Ziel ' + e.filter(x => x.zeit).length + '/' + e.length + ', Rennzeit ' + Math.min(...e.map(x => x.zeit)) + ' bis ' + Math.max(...e.map(x => x.zeit)) + ' s (Mittel ' + mittel(e.map(x => x.zeit)).toFixed(1) + '), Plaetze ' + mittel(e.map(x => x.platz)).toFixed(1) + ' im Mittel, Gegner Mittel ' + mittel(e.map(x => x.gegnerZeitMittel)).toFixed(1) + ' s');
});
console.log('  Vollgas allein gegenueber Sommer: ' + (100 * (Math.min(...soloQuote) - 1)).toFixed(1) + ' % bis +' + (100 * (Math.max(...soloQuote) - 1)).toFixed(1) + ' % (Mittel ' + (100 * (mittel(soloQuote) - 1)).toFixed(1) + ' %)');
soloQuote.forEach((q, k) => { if (Math.abs(q - 1) > 0.15) fail('Strecke ' + k + ': Rundenzeit Vollgas allein ' + (100 * (q - 1)).toFixed(1) + ' % von der Sommerstrecke'); });
const v = ergebnis.vollgas.map(x => x.zeit / basisZeit);
console.log('  Zur Info, Vollgas im ganzen Rennen (mit Hindernissen, ohne Ausweichen): ' + (100 * (Math.min(...v) - 1)).toFixed(1) + ' % bis +' + (100 * (Math.max(...v) - 1)).toFixed(1) + ' % (Mittel ' + (100 * (mittel(v) - 1)).toFixed(1) + ' %): schwankt, weil dieser Fahrer jedes Hindernis in der Mitte trifft und die Zahl der Treffer je Strecke Glueck ist');
console.log('  (Dauer der Rennen: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');

console.log('\nGESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
