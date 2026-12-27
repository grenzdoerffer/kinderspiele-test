// Pruefwerkzeug (wird im Spiel NICHT geladen): Fahren Gegner oder Verkehrsautos durch harte Hindernisse (Fels, Stamm, Eisblock)?
// In simulierten Rennen (7 Gegner, Verkehr, Fahrer "mittel") wird in jedem Bild geprueft, ob ein Gegner- oder Verkehrsauto die
// Trefferflaeche eines harten Hindernisses beruehrt (gleiche Masse wie beim Spieler). Pfuetzen und Eis zaehlen nicht.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-ueberlappung.js [Rennen, Standard 200]     Umgebung: LANDSCHAFT=Name aus landschaften.js, START=Nummer des ersten Rennens
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'pruefen-simulation']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, W = R.Werkzeug, Z = R.Zufallsstrecke, RL = R.Rennlauf;
const key = process.env.LANDSCHAFT || 'sommerwald', land = R.Landschaften[key];
const anzahl = parseInt(process.argv[2] || '200', 10), start = parseInt(process.env.START || '0', 10);
const WAHL = R.LandschaftWahl;
let nr = 1000, gefunden = 0, nummern = [];
while (nummern.length < start + anzahl) { if (WAHL.fuer(nr) === land) nummern.push(nr); nr++; }
const NUR = process.env.NUR ? parseInt(process.env.NUR, 10) : null, SPUR = process.env.GEGNER !== undefined ? parseInt(process.env.GEGNER, 10) : null;
const stat = { gegnerUebersehen: 0, gegnerSicht: 0, verkehr: 0 }, fehler = [];
let rennenMit = 0, ziele = 0, gegnerGesamt = 0;
for (let k = start; k < start + anzahl; k++) {
  if (NUR !== null && nummern[k] !== NUR) continue;
  const n = nummern[k], daten = R.Strecke.zusammen(Z.erzeuge(n, land, R.Daten.sommer), land);
  const S = R.Strecke.bauen(daten, T);
  R.StreckeGebaut = S;
  const regeln = R.Niveau.vorbereiten(S, daten, 4 + (k % 5) * 1.5);     // Niveau 4 bis 10
  const r = RL.neu(S, regeln, 100 + k), z = r.spieler, f = R.Sim.fahrer.mittel();
  const e = { links: false, rechts: false, gas: false, bremse: false };
  const N = S.teile.length, L = S.segLaenge, dt = 1 / 60, gemeldet = {};
  let t = 0, naechste = 0, nachZiel = 0, zaehl = 0;
  function pruefe(a, quelle, id) {
    const zw = RL.weltZ(r, a), s = Math.floor(zw / L);
    for (let q = -1; q <= 2; q++) {
      const teil = S.teile[((s + q) % N + N) % N];
      for (const o of teil.hindernisse) {
        if (o.wirkung !== 'hart') continue;
        let dz = o.z - zw; if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
        if (Math.abs(dz) >= T.autoLaenge || Math.abs(o.x - a.x) >= o.treffer + T.autoHalb) continue;
        const sch = quelle + id + ':' + o.id;
        if (gemeldet[sch]) continue;
        gemeldet[sch] = 1;
        let art = quelle;
        if (quelle === 'gegner') art = a.ignorieren[o.id] ? 'gegnerUebersehen' : 'gegnerSicht';
        stat[art]++;
        fehler.push('Nummer ' + n + ' (' + key + '): ' + (quelle === 'gegner' ? 'Gegner ' + id : 'Verkehrsauto ' + id) + ' ueberlappt Hindernis bei Teilstueck ' + ((s + q) % N) + ' (' + o.id + ', x ' + o.x.toFixed(2) + ', Auto x ' + a.x.toFixed(2) + ', Tempo ' + Math.round(a.tempo / T.hoechstTempo * 100) + ' %' + (quelle === 'gegner' ? (a.ignorieren[o.id] ? ', uebersehen' : ', gesehen') : '') + ')');
      }
    }
  }
  RL.starten(r);
  while (t < 700) {
    if (r.phase === 'rennen' && r.zeit >= naechste) { f.waehle(r, z, e); naechste = r.zeit + f.takt; }
    if (r.phase === 'ziel') {            // Spieler steht im Ziel: die Gegner fahren weiter, bis alle durch sind
      if (r.gegner.every(g => g.ziel) || nachZiel > 200) break;
      nachZiel += dt; r.phase = 'rennen'; z.weg = r.gesamtWeg - 1e6; z.tempo = 0;
      RL.schritt(r, { links: false, rechts: false, gas: false, bremse: true }, dt);
      if (r.phase !== 'ziel') r.phase = 'rennen';
    } else RL.aktualisiere(r, e, dt);
    t += dt;
    if (r.phase === 'rennen' || nachZiel > 0) {
      for (const g of r.gegner) pruefe(g, 'gegner', g.id);
      for (const c of r.verkehr) if (c.aktiv) pruefe(c, 'verkehr', c.id);
    }
    r.ereignisse.length = 0;
    if (SPUR !== null && NUR === n) { const g = r.gegner[SPUR]; if (Math.floor(t * 60) % 6 === 0) console.log(t.toFixed(1) + ' x ' + g.x.toFixed(2) + ' ziel ' + g.zielX.toFixed(2) + ' v ' + Math.round(g.tempo / T.hoechstTempo * 100) + ' zielv ' + Math.round(g.zielTempo / T.hoechstTempo * 100) + ' seg ' + Math.floor(RL.weltZ(r, g) / L) + ' schl ' + g.schleudern.toFixed(1) + (g.tempo < 300 && t > 5 ? ' HIND ' + JSON.stringify(R.Gegner.hindernisseVoraus(r, g, 8).map(o => [Math.round(o.dz), +o.x.toFixed(2), +o.w.toFixed(2)])) : '')); }
  }
  r.gegner.forEach(g => { if (!g.ziel) console.log('NICHT IM ZIEL: Nummer ' + n + ' Gegner ' + g.id + ' Weg ' + Math.round(g.weg / 200) + ' von ' + Math.round(r.gesamtWeg / 200) + ' Teilstuecken, Tempo ' + Math.round(g.tempo) + ', x ' + g.x.toFixed(2) + ', Teilstueck ' + Math.floor(RL.weltZ(r, g) / L)); });
  gegnerGesamt += r.gegner.length; ziele += r.gegner.filter(g => g.ziel).length;
}
const sum = stat.gegnerUebersehen + stat.gegnerSicht + stat.verkehr;
console.log(key + ': ' + anzahl + ' Rennen, Ueberlappungen mit harten Hindernissen: ' + sum + ' (Gegner, Hindernis uebersehen: ' + stat.gegnerUebersehen + ', Gegner, Hindernis gesehen: ' + stat.gegnerSicht + ', Verkehr: ' + stat.verkehr + '); Gegner im Ziel: ' + ziele + ' von ' + gegnerGesamt);
fehler.slice(0, 12).forEach(m => console.log('FEHLER: ' + m));
if (fehler.length > 12) console.log('... und ' + (fehler.length - 12) + ' weitere');
console.log(sum === 0 ? 'GESAMT: OK' : 'GESAMT: FEHLER (' + sum + ')');
process.exit(sum === 0 ? 0 : 1);
