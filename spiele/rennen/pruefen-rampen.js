// Pruefwerkzeug (wird im Spiel NICHT geladen): prueft die Sprungrampen (rampen.js).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-rampen.js [Schritt=1: jede Nummer] [Rennen=60]
//   1. Je Streckennummer: 2 oder 3 Rampen, auf Geraden, nicht hinter dem Start, keine scharfe Kurve nach der Landung, freie Sicht,
//      Lage unabhaengig vom Niveau, Verlauf wie ohne Rampen, Landebereich frei (langsam, voll, Turbo), Weg daneben frei.
//   2. Sprung: bei 30, 60 und 120 Bildern je Sekunde gleich weit; langsam kuerzer und flacher, Turbo weiter; ganz langsam kein Sprung.
//   3. Testrennen: kein Gegner und kein Verkehrsauto beruehrt eine Rampe oder haengt dort fest.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
const seite = fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8');
['werkzeug', 'schwierigkeit', 'strecke-daten', ...seite.match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'pruefen-simulation']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, Z = R.Zufallsstrecke, WAHL = R.LandschaftWahl, P = R.Rampen;
const schritt = parseInt(process.argv[2] || '1', 10), rennen = parseInt(process.argv[3] || '60', 10);
let fehler = 0;
const fail = t => { fehler++; if (fehler <= 30) console.log('  FEHLER: ' + t); };
if (!/src="rampen\.js/.test(seite)) fail('rampen.js ist nicht in der Spielseite eingebunden');
if (P.SCHARF !== Z.ZAHLEN.engAb) fail('Grenze fuer scharfe Kurven weicht ab');

const VOLL = P.weite(T.hoechstTempo), TURBO = P.weite(T.hoechstTempo * 1.28), LANGSAM = P.weite(T.hoechstTempo * P.FLUG_TEMPO_MIN);
function streckeFuer(nr, niveau) {
  const land = WAHL.fuer(nr), daten = R.Strecke.zusammen(Z.erzeuge(nr, land, R.Daten.sommer), land);
  const s = R.Strecke.bauen(daten, T), regeln = R.Niveau.regeln(niveau);
  R.Inhalte.setzen(s, daten, regeln);
  return { s, daten, regeln, land };
}
const lage = s => s.rampen.map(r => r.seg + ':' + r.spur).join(' ');

// --- 1. Aufstellung ---
const nummern = [];
for (let n = 1000; n <= 9999; n += schritt) nummern.push(n);
for (let n = 10000; n <= Z.ZAHLEN.zusatzBis; n += schritt) nummern.push(n);
const zahl = {}, spuren = [0, 0, 0];
let luftSterne = 0;
const weg = { hindernisse: 0, sterne: 0 }, ganz = { hindernisse: 0, sterne: 0 };
nummern.forEach(nr => {
  const tag = 'Nr. ' + nr + ': ';
  const a = streckeFuer(nr, 10), s = a.s, N = s.teile.length, L = s.segLaenge;
  zahl[s.rampen.length] = (zahl[s.rampen.length] || 0) + 1;
  if (s.rampen.length < 2 || s.rampen.length > 3) fail(tag + s.rampen.length + ' Rampen');
  const hoehen = R.Inhalte.hoehen(s);
  s.rampen.forEach(r => {
    spuren[r.spur]++;
    const d = (r.seg - s.ziellinie + N) % N;
    if (d < P.NACH_START || d * L + P.LAENGE * L + TURBO > (N - 40) * L) fail(tag + 'Rampe zu nah am Start (' + d + ')');
    for (let q = -20; q * L <= P.LAENGE * L + TURBO; q++)
      if (Math.abs(s.teile[(r.seg + q + N) % N].kurve) > 0.02) { fail(tag + 'Kurve an Anfahrt oder Flug bei ' + r.seg); break; }
    const ende = P.LAENGE + Math.ceil(TURBO / L);
    for (let q = ende; q < ende + 60; q++)
      if (Math.abs(s.teile[(r.seg + q) % N].kurve) >= 4) { fail(tag + 'scharfe Kurve nach der Landung bei ' + r.seg); break; }
    if (!R.Inhalte.sichtbarVon(s, r.seg, 60, hoehen)) fail(tag + 'Rampe nicht zu sehen bei ' + r.seg);
    // Landebereich (langsam, voll, Turbo) und Umgebung: keine Hindernisse in irgendeiner Spur
    // Absprung hoechstens HALB+0,03 neben der Mitte, dazu hoechstens 0,45 Lenken in der Luft
    for (let q = -20; q <= ende + 12; q++)
      if (s.teile[(r.seg + q + N) % N].hindernisse.some(o => (q >= -12 && q <= 20) || Math.abs(o.x - r.x) < o.treffer + T.autoHalb + P.HALB + 0.03 + 0.4)) { fail(tag + 'Hindernis im Bereich der Rampe ' + r.seg + ' (+' + q + ')'); break; }
  });
  for (let i = 0; i < s.rampen.length; i++) for (let j = i + 1; j < s.rampen.length; j++) {
    const d = Math.abs(s.rampen[i].seg - s.rampen[j].seg);
    if (Math.min(d, N - d) < 250) fail(tag + 'Rampen zu dicht beieinander');
  }
  const luft = s.sterne.filter(st => st.h);
  luftSterne += luft.length;
  if (luft.length !== s.rampen.length * P.STERNE_BEI.length) fail(tag + 'Sterne in der Luft fehlen');
  s.sterne.forEach((st, i) => { if (st.id !== i) fail(tag + 'Sternnummern falsch'); });
  // Gegenueber der Strecke ohne Rampen: gleicher Verlauf; Hindernisse und Sterne fehlen nur im Bereich der Rampen, sonst alles gleich
  if (nr % 3 === 0) {
    const regeln = Object.assign({}, a.regeln, { ohneRampen: true });
    const o = R.Strecke.bauen(a.daten, T);
    R.Inhalte.setzen(o, a.daten, regeln);
    if (o.teile.length !== N || o.teile.some((t, i) => t.kurve !== s.teile[i].kurve || t.p2.welt.y !== s.teile[i].p2.welt.y)) fail(tag + 'Verlauf veraendert');
    const nah = seg => s.rampen.some(r => { const q = (seg - r.seg + N + Math.floor(N / 2)) % N - Math.floor(N / 2); return q >= -25 && q <= 115; });
    const key = x => x.seg + ',' + x.x.toFixed(4) + ',' + (x.name || '');
    [['hindernisse', o.hindernisse, s.hindernisse], ['sterne', o.sterne, s.sterne.filter(x => !x.h)]].forEach(([art, ohne, mit]) => {
      const da = new Set(mit.map(key)), alt = new Set(ohne.map(key));
      if (ohne.some(x => !da.has(key(x)) && !nah(x.seg))) fail(tag + art + ' ausserhalb der Rampen entfernt');
      if (mit.some(x => !alt.has(key(x)))) fail(tag + art + ' neu dazugekommen');
      weg[art] += ohne.length - mit.length; ganz[art] += ohne.length;
    });
  }
  // Niveau aendert die Rampen nicht
  if (nr % 5 === 0) {
    const b = streckeFuer(nr, 0);
    if (lage(b.s) !== lage(s)) fail(tag + 'Rampen haengen vom Niveau ab');
  }
});
console.log(nummern.length + ' Streckennummern: Rampen je Runde ' + JSON.stringify(zahl) + ', je Spur ' + spuren.join('/') + ', Luftsterne ' + luftSterne);
console.log('Fuer die Rampen entfernt: ' + (100 * weg.hindernisse / ganz.hindernisse).toFixed(1) + ' % der Hindernisse, ' + (100 * weg.sterne / ganz.sterne).toFixed(1) + ' % der Bodensterne');
console.log('Flugweite in Teilstuecken: langsamster Sprung ' + Math.round(LANGSAM / 200) + ', Hoechsttempo ' + Math.round(VOLL / 200) + ', Turbo ' + Math.round(TURBO / 200));

// --- 2. Sprung ---
function sprung(nr, bild, tempoAnteil, lenken) {
  const a = streckeFuer(nr, 5), s = a.s, r = s.rampen[0], L = s.segLaenge;
  const z = R.Fahren.neu(s, a.regeln, r.seg * L - s.ziellinie * L - 1500, r.x);
  z.tempo = T.hoechstTempo * tempoAnteil; if (tempoAnteil > 1) z.turbo = 30;
  const e = { gas: true, bremse: false, links: false, rechts: false };
  let start = null, ende = null, hoch = 0, x0 = 0, i;
  for (i = 0; i < 8 / bild; i++) {
    if (tempoAnteil <= 1) z.tempo = T.hoechstTempo * tempoAnteil;
    if (z.flug) { e.rechts = !!lenken; }
    R.Fahren.aktualisiere(z, e, bild);
    if (z.flug && !start) { start = z.flug.start; x0 = z.x; }
    hoch = Math.max(hoch, z.flug ? z.hoehe : 0);
    if (start !== null && !z.flug) { ende = start + z.spruengeWeite; break; }
    if (z.flug) z.spruengeWeite = z.flug.weite;
  }
  return { start, weite: start === null ? 0 : z.spruengeWeite, hoch, landete: ende !== null, weg: z.weg, x: Math.abs(z.x - x0) };
}
const nr0 = nummern[0];
const v = [1 / 30, 1 / 60, 1 / 120].map(b => sprung(nr0, b, 1));
if (!v.every(x => x.landete)) fail('Sprung landet nicht');
if (Math.max(...v.map(x => x.weite)) - Math.min(...v.map(x => x.weite)) > 1 || Math.max(...v.map(x => x.start)) - Math.min(...v.map(x => x.start)) > 1) fail('Sprungweite haengt von der Bildrate ab: ' + v.map(x => Math.round(x.weite)));
console.log('Sprung bei 30/60/120 Bildern: ' + v.map(x => Math.round(x.weite) + ' weit, ' + Math.round(x.hoch) + ' hoch').join(' | '));
const lang = sprung(nr0, 1 / 60, 0.45), turbo = sprung(nr0, 1 / 60, 1.28), kriech = sprung(nr0, 1 / 60, 0.2), lenk = sprung(nr0, 1 / 60, 1, true);
if (!(lang.weite < v[1].weite && lang.hoch < v[1].hoch)) fail('langsamer Sprung nicht kuerzer und flacher');
if (!(turbo.weite > v[1].weite)) fail('Turbo springt nicht weiter');
if (kriech.start !== null) fail('ganz langsam wird trotzdem gesprungen');
if (lenk.x > 0.45) fail('in der Luft zu viel Lenkwirkung: ' + lenk.x);
console.log('Langsam ' + Math.round(lang.weite) + ', Turbo ' + Math.round(turbo.weite) + ', Lenken im Flug hoechstens ' + lenk.x.toFixed(2));

// --- 3. Testrennen ---
let spruenge = 0, sterne = 0, ueberRampe = 0, haengt = 0, laengste = 0, hartNachLandung = 0, proben = 0;
for (let i = 0; i < rennen; i++) {
  const nr = nummern[(i * 131) % nummern.length], a = streckeFuer(nr, i % 11), s = a.s, N = s.teile.length, L = s.segLaenge;
  const r = R.Rennlauf.neu(s, a.regeln, 500 + i), z = r.spieler, f = R.Sim.fahrer.mittel();
  const e = { gas: false, bremse: false, links: false, rechts: false };
  let naechste = 0, t = 0, luft = false, seitLandung = 9;
  R.Rennlauf.starten(r);
  while (r.phase !== 'ziel' && t < 500) {
    if (r.phase === 'rennen' && r.zeit >= naechste) {
      f.waehle(r, z, e); naechste = r.zeit + f.takt;
      // Testfahrer steuert jede zweite Rampe absichtlich an
      s.rampen.forEach(p => {
        let d = p.z - R.Rennlauf.weltZ(r, z); d -= s.laenge * Math.round(d / s.laenge);
        if (i % 2 === 0 && d > -1200 && d < 14000) { e.gas = true; e.bremse = false; e.links = p.x - z.x < -0.05; e.rechts = p.x - z.x > 0.05; }
      });
    }
    R.Rennlauf.aktualisiere(r, e, 1 / 60); t += 1 / 60;
    if (r.phase !== 'rennen') continue;
    seitLandung += 1 / 60;
    for (const ev of r.ereignisse) { if (ev === 'landung') seitLandung = 0; if (ev === 'hart' && seitLandung < 0.3) hartNachLandung++; }
    r.ereignisse.length = 0;
    for (const c of r.gegner.concat(r.verkehr)) {
      if (c.art === 'verkehr' && (!c.aktiv || c.deck < 1)) continue;
      for (const p of s.rampen) {
        let d = R.Rennlauf.weltZ(r, c) - p.z; d -= s.laenge * Math.round(d / s.laenge);
        if (d < -100 || d > P.LAENGE * L) continue;
        proben++;
        if (Math.abs(c.x - p.x) < P.HALB + T.autoHalb - 0.01) ueberRampe++;
        if (c.art !== 'verkehr' && c.tempo < 0.25 * T.hoechstTempo && r.zeit > 8) { c.steht = (c.steht || 0) + 1; laengste = Math.max(laengste, c.steht); if (c.steht > 150) haengt++; } else c.steht = 0;      // kurz langsam nach einem Auffahrunfall ist kein Haengen
      }
    }
  }
  if (r.phase !== 'ziel') fail('Rennen ' + i + ' (Nr. ' + nr + ') kommt nicht ins Ziel');
  spruenge += z.spruenge;
}
if (ueberRampe) fail('Gegner oder Verkehr ueber einer Rampe: ' + ueberRampe + ' Bilder');
console.log('Laengste langsame Vorbeifahrt an einer Rampe: ' + (laengste / 60).toFixed(1) + ' s');
if (haengt) fail('Gegner haengt an einer Rampe: ' + haengt + ' Bilder');
if (hartNachLandung) fail('harter Treffer direkt nach der Landung: ' + hartNachLandung);
console.log(rennen + ' Testrennen: ' + spruenge + ' Spruenge, Autos an den Rampen vorbei (Messpunkte) ' + proben);
console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
