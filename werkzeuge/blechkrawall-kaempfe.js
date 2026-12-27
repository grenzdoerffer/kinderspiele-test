// Lässt Automaten gegeneinander kämpfen (für die Siegquoten im Prüfprogramm), auf alle Rechenkerne verteilt.
// Einzeln aufgerufen zeigt es die Tabelle:  node werkzeuge/blechkrawall-kaempfe.js [Kämpfe je Fall]
'use strict';
const pfad = require('path'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const dir = pfad.join(__dirname, '..', 'spiele', 'blechkrawall');

function lade() {
  const BK = require(pfad.join(dir, 'daten.js'));
  for (const d of ['teile.js', 'posen.js', 'gefahr.js', 'spezial.js', 'meta.js', 'logik.js', 'ki.js']) require(pfad.join(dir, d));
  return BK;
}

// Die nachgestellten Spielerinnen
const SPIELERINNEN = {
  // reagiert in 0,5 s, deckt selten, verschätzt sich beim Abstand, bleibt in Pausen stehen
  ungenau: { reaktion: 0.50, deck: 0.12, weich: 0.04, folge: [1, 2], pause: [0.4, 1.2], rueckzug: 0.2, strafe: 0.1, ungenau: 0.05, spezial: { warte: [1, 4], abwehr: 0.15 } },
  // reagiert in 0,3 s, deckt meist, nutzt Fehlschläge
  geuebt: { reaktion: 0.30, deck: 0.75, weich: 0.08, folge: [2, 3], pause: [1.0, 2.6], rueckzug: 0.4, strafe: 0.6, spezial: { warte: [0.5, 2], abwehr: 0.7, klug: true } },
  // für die Kampfdauer: zwei bedachte, gleich gute Automaten
  ausgeglichen: { reaktion: 0.30, deck: 0.75, weich: 0.08, folge: [2, 3], pause: [2.4, 4.4], rueckzug: 0.6, strafe: 0.6, spezial: { warte: [0.5, 2], abwehr: 0.7, klug: true } }
};

// "gleich": Gegner genauso gut wie die geübte Spielerin (für die Kampfdauer)
function gleichGut(BK) { BK.STUFEN.gleich = Object.assign({ name: 'Gleich gut', autoDeckung: false }, SPIELERINNEN.ausgeglichen); }

// Ein Kampf. Spielerin "profil" (Name oder Werte) mit Roboter "art" gegen die Stufe.
// ohne "gegner" wie früher Bo gegen Kralle
// plus: Ausbau aus der Werkstatt je Kämpfer (meta.js)
function kampf(BK, art, stufe, profil, saat, arena, gegner, plus) {
  const P = typeof profil === 'string' ? SPIELERINNEN[profil] || BK.STUFEN[profil] : profil;
  const s = BK.Logik.neuKampf(art, stufe, saat, P, arena, gegner);
  (plus || []).forEach((p, i) => { if (p) BK.Logik.ausbau(s, i, p); });
  const zahl = { gefahren: 0, nass: [0, 0], spezial: [0, 0], getroffen: [0, 0] };
  const n = 900 / BK.WERTE.schritt;
  for (let i = 0; i < n && s.phase !== 'fertig'; i++) { BK.Logik.schritt(s, null);
    for (const e of s.ereignisse) { if (e.typ === 'spezial') zahl.spezial[e.wer]++; if (e.typ === 'spezialTreffer') zahl.getroffen[e.wer]++; if (e.typ === 'gefahr') zahl.gefahren++; else if (e.typ === 'nass' || e.typ === 'gepackt') zahl.nass[e.wer]++; }
    s.ereignisse.length = 0; }
  return { sieg: s.sieger === 0, fertig: s.phase === 'fertig', dauer: s.zeit, runden: s.runde, zahl: zahl };
}

function reihe(BK, f) {
  gleichGut(BK);
  let siege = 0, dauer = 0, offen = 0, gefahren = 0, nass = [0, 0], spezial = [0, 0], getroffen = [0, 0];
  for (let k = 0; k < f.n; k++) {
    const r = kampf(BK, f.art, f.stufe, f.profil, ((k + 1) * 2654435761 + (f.versatz || 0)) >>> 0, f.arena, f.gegner, f.plus);
    for (const i of [0, 1]) { spezial[i] += r.zahl.spezial[i]; getroffen[i] += r.zahl.getroffen[i]; }
    gefahren += r.zahl.gefahren; nass[0] += r.zahl.nass[0]; nass[1] += r.zahl.nass[1];
    if (r.sieg) siege++; if (!r.fertig) offen++; dauer += r.dauer;
  }
  return Object.assign({ siege: siege, quote: siege / f.n * 100, dauer: dauer / f.n, offen: offen, gefahren: gefahren, nass: nass, spezial: spezial, getroffen: getroffen }, f);
}

// Viele Fälle gleichzeitig. "stell" überschreibt Werte aus daten.js (nur zum Abstimmen).
function viele(faelle, stell) {
  const kerne = Math.max(1, Math.min(faelle.length, os.cpus().length - 2));
  const ergebnis = new Array(faelle.length);
  let naechster = 0;
  return Promise.all(Array.from({ length: kerne }, () => new Promise((gut, schlecht) => {
    const w = new Worker(__filename, { workerData: { stell: stell || null } });
    const gib = () => { if (naechster >= faelle.length) { w.terminate(); gut(); return; } const i = naechster++; w.postMessage({ i: i, f: faelle[i] }); };
    w.on('message', m => { ergebnis[m.i] = m.r; gib(); });
    w.on('error', schlecht);
    gib();
  }))).then(() => ergebnis);
}

function misch(ziel, quelle) {
  for (const k in quelle) {
    if (quelle[k] && typeof quelle[k] === 'object' && !Array.isArray(quelle[k])) misch(ziel[k] = ziel[k] || {}, quelle[k]);
    else ziel[k] = quelle[k];
  }
}

if (!isMainThread) {
  const BK = lade();
  if (workerData.stell) { misch(BK, workerData.stell); if (workerData.stell.SPIELERINNEN) misch(SPIELERINNEN, workerData.stell.SPIELERINNEN); }
  parentPort.on('message', m => parentPort.postMessage({ i: m.i, r: reihe(BK, m.f) }));
} else {
  module.exports = { kampf: kampf, viele: viele, SPIELERINNEN: SPIELERINNEN };
  if (require.main === module) {
    const n = +process.argv[2] || 100, stell = process.argv[3] ? JSON.parse(require('fs').readFileSync(process.argv[3], 'utf8')) : null;
    const faelle = [];
    for (const profil of ['ungenau', 'geuebt']) for (const stufe of ['leicht', 'mittel', 'schwer']) for (const art of ['bo', 'kralle']) faelle.push({ art: art, stufe: stufe, profil: profil, n: n });
    for (const art of ['bo', 'kralle']) faelle.push({ art: art, stufe: 'gleich', profil: 'ausgeglichen', n: n });
    const t = Date.now();
    viele(faelle, stell).then(e => {
      for (let i = 0; i < e.length; i += 2) console.log((e[i].profil + ' ' + e[i].stufe).padEnd(18), 'Bo', e[i].quote.toFixed(0).padStart(3), '%  Kralle', e[i + 1].quote.toFixed(0).padStart(3), '%   Dauer', e[i].dauer.toFixed(0), '/', e[i + 1].dauer.toFixed(0), 's  offen', e[i].offen + e[i + 1].offen);
      console.log('(' + ((Date.now() - t) / 1000).toFixed(0) + ' s Rechenzeit)');
    });
  }
}
