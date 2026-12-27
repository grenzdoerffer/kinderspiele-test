// Pruefwerkzeug (wird im Spiel NICHT geladen): die Welt "Bergpass".
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-bergpass.js [Anzahl Nummern=320] [Rennen mit Gegnern=60]
//   1. Strecken: je 3 bis 4 Kehren hinauf und hinunter, jede dreht 170 bis 190 Grad, Richtung wechselt; Start, Passhoehe
//      und Ziel flach, rund 20 Prozent, Hoehen geschlossen; Strassenstuecke schneiden sich nicht; Sterne erreichbar.
//   2. Wand: flach wenig Verlust, steil viel; nie hindurch, auch bei wilden Eingaben; gleiches Verhalten bei 30, 60 und 120 Bildern je Sekunde.
//   3. Rechtzeitig bremsen gegen Vollgas an der Wand (mindestens 4 Prozent schneller).
//   4. Rennen mit Gegnern: keine Gegner in der Wand, alle kommen an, kein Dauerstau.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall',
 'schilder', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'bergverkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'pruefen-simulation']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, WAHL = R.LandschaftWahl, Z = R.Zufallsstrecke, L = R.Landschaften.bergpass;
const ANZAHL = parseInt(process.argv[2] || '320', 10), RENNEN = parseInt(process.argv[3] || '60', 10);
const [VON, BIS] = WAHL.bereiche.bergpass;
let fehler = 0, meldungen = 0;
function pruefe(ok, text) { if (!ok) { fehler++; if (meldungen++ < 25) console.log('FEHLER: ' + text); } }
const nummern = [];
for (let k = 0; k < ANZAHL; k++) nummern.push(VON + Math.floor(k * (BIS - VON + 1) / ANZAHL));

// ohne = ohne Verkehr, Hindernisse und Rampen (die prueft pruefen-bergverkehr.js), damit nur Strasse und Wand zaehlen
function bauen(n, niveau, ohne) {
  const l = WAHL.fuer(n), daten = R.Strecke.zusammen(Z.erzeuge(n, l, R.Daten.sommer), l);
  const S = R.Strecke.bauen(daten, T);
  const regeln = R.Niveau.vorbereiten(S, daten, niveau);
  if (ohne) { regeln.ohneVerkehr = true; R.Inhalte.setzen(S, daten, regeln); }
  return { S, daten, regeln };
}

console.log('== 1. Strecken (' + nummern.length + ' Nummern von ' + VON + ' bis ' + BIS + ')');
const anzahlKehren = {}, s1 = { min: 999, max: 0, steilRauf: [9, 0], steilRunter: [9, 0], laengeMin: 1e9, laengeMax: 0, sterne: 1e9, wechsel: 0, paare: 0, nah: 1e9, nahH: 1e9 };
nummern.forEach(n => {
  pruefe(Z.nummerGueltig(n) && WAHL.schluessel(n) === 'bergpass', n + ': Nummer gehoert nicht zum Bergpass');
  const { S, daten } = bauen(n, 5), teile = S.teile, N = teile.length, st = S.steigung;
  pruefe(T.strassenBreite === 1250 && T.spuren === 2, n + ': Breite oder Spuren falsch');
  // Kehren: zusammenhaengende Stuecke mit Kurve ab 4.5; Drehung = Summe aller Kurven desselben Vorzeichens ringsum
  const kehren = [];
  for (let i = 0; i < N; i++) {
    if (Math.abs(teile[i].kurve) < 4.5) continue;
    let a = i, b = i; const v = Math.sign(teile[i].kurve);
    while (a > 0 && Math.sign(teile[a - 1].kurve) === v) a--;
    while (b < N - 1 && Math.sign(teile[b + 1].kurve) === v) b++;
    let grad = 0; for (let q = a; q <= b; q++) grad += Math.abs(teile[q].kurve) / daten.hang.dreh * 180 / Math.PI;
    kehren.push({ s: v, grad, mitte: (a + b) >> 1 });
    i = b;
  }
  const rauf = kehren.filter(k => st[k.mitte] > 0).length, runter = kehren.filter(k => st[k.mitte] < 0).length;
  anzahlKehren[rauf + ' + ' + runter] = (anzahlKehren[rauf + ' + ' + runter] || 0) + 1;
  pruefe(rauf >= 3 && rauf <= 4 && runter >= 3 && runter <= 4 && rauf + runter === kehren.length, n + ': ' + rauf + ' Kehren hinauf, ' + runter + ' hinunter');
  kehren.forEach((k, i) => {
    s1.min = Math.min(s1.min, k.grad); s1.max = Math.max(s1.max, k.grad);
    pruefe(k.grad >= 170 && k.grad <= 190, n + ': Kehre dreht ' + k.grad.toFixed(0) + ' Grad');
    if (i) { s1.paare++; if (k.s !== kehren[i - 1].s) s1.wechsel++; pruefe(k.s !== kehren[i - 1].s, n + ': zwei Kehren in dieselbe Richtung'); }
  });
  // Hoehen
  const y = teile.map(t => t.p1.welt.y);
  pruefe(Math.abs(teile[N - 1].p2.welt.y - y[0]) < 1, n + ': Hoehe nicht geschlossen');
  pruefe(teile.every((t, i) => Math.abs(t.p2.welt.y - teile[(i + 1) % N].p1.welt.y) < 1), n + ': Sprung in der Hoehe');
  const hi = Math.max(...st), lo = -Math.min(...st);
  s1.steilRauf = [Math.min(s1.steilRauf[0], hi), Math.max(s1.steilRauf[1], hi)];
  s1.steilRunter = [Math.min(s1.steilRunter[0], lo), Math.max(s1.steilRunter[1], lo)];
  pruefe(hi > 0.18 && hi < 0.22 && lo > 0.18 && lo < 0.22, n + ': Steigung ' + hi.toFixed(2) + ' / Gefaelle ' + lo.toFixed(2));
  let top = 0; for (let i = 1; i < N; i++) if (y[i] > y[top]) top = i;
  const flach = (von, bis) => { for (let i = von; i < bis; i++) if (Math.abs(st[(i + N) % N]) > 1e-9) return false; return true; };
  pruefe(flach(S.ziellinie - 20, S.ziellinie + 40), n + ': Start oder Ziel nicht flach');
  pruefe(flach(top + 2, top + 40), n + ': Passhoehe nicht flach');
  s1.laengeMin = Math.min(s1.laengeMin, N); s1.laengeMax = Math.max(s1.laengeMax, N);
  // Grundriss: Strassenstuecke, die weit auseinander in der Runde liegen, duerfen sich nicht schneiden
  let px = 0, pz = 0, ri = 0; const X = [], Zz = [];
  for (let i = 0; i < N; i++) { const d = teile[i].kurve / daten.hang.dreh; X.push(px); Zz.push(pz); px += Math.sin(ri + d / 2) * S.segLaenge; pz += Math.cos(ri + d / 2) * S.segLaenge; ri += d; }
  let schnitt = false;
  for (let i = 0; i < N && !schnitt; i += 3) for (let j = i + 90; j < N; j += 3) {
    if (N - (j - i) < 90) continue;
    const dist = Math.hypot(X[i] - X[j], Zz[i] - Zz[j]);
    s1.nah = Math.min(s1.nah, dist);
    if (dist < 2 * T.strassenBreite * daten.wand.abstand + 400 && Math.abs(y[i] - y[j]) < 3000) { schnitt = true; break; }
  }
  pruefe(!schnitt, n + ': zwei Strassenstuecke schneiden sich');
  // Inhalte
  s1.sterne = Math.min(s1.sterne, S.sterne.length);
  pruefe(S.sterne.length >= 30, n + ': nur ' + S.sterne.length + ' Sterne');
  const grenze = daten.wand.abstand - T.autoHalb;
  pruefe(S.sterne.every(s => Math.abs(s.x) <= grenze), n + ': Stern ausser Reichweite');
  pruefe(S.sterne.some(s => s.x === -0.5) && S.sterne.some(s => s.x === 0.5), n + ': Sterne nicht auf beiden Spuren');
  pruefe(S.wandH.hoch.every(a => a.every(v => v >= 0 && isFinite(v))), n + ': Wandhoehe kaputt');
});
console.log('  Kehren (hinauf + hinunter): ' + Object.keys(anzahlKehren).map(k => k + ' ' + anzahlKehren[k] + 'x').join(', ') +
  ' | Drehung ' + s1.min.toFixed(0) + ' bis ' + s1.max.toFixed(0) + ' Grad, Richtungswechsel ' + (100 * s1.wechsel / s1.paare).toFixed(0) + ' %');
console.log('  Steigung ' + (100 * s1.steilRauf[0]).toFixed(1) + ' bis ' + (100 * s1.steilRauf[1]).toFixed(1) + ' %, Gefaelle ' + (100 * s1.steilRunter[0]).toFixed(1) + ' bis ' + (100 * s1.steilRunter[1]).toFixed(1) +
  ' % | Rundenlaenge ' + s1.laengeMin + ' bis ' + s1.laengeMax + ' Teilstuecke, mindestens ' + s1.sterne + ' Sterne, naechste Strassenstuecke ' + s1.nah.toFixed(0) + ' auseinander');

console.log('== 2. Wand');
// a) ein einzelner Aufprall mit fester Querfahrt
function aufprall(quer) {
  const { S, regeln } = bauen(VON, 5, true), r = R.Rennlauf.neu(S, regeln, 1), z = r.spieler;
  const grenze = S.daten.wand.abstand - T.autoHalb, dt = 1 / 120;
  z.tempo = T.hoechstTempo; z.wandFrei = 9; z.x = grenze + quer * dt;
  R.Fahren.wand(z, S.daten.wand, grenze, dt);
  return { verlust: 1 - z.tempo / T.hoechstTempo, stoss: -z.stoss, x: z.x, grenze };
}
const flach = aufprall(0.2), mittelQ = aufprall(1), steil = aufprall(2.2);
console.log('  Aufprall bei Hoechsttempo: flach ' + (100 * flach.verlust).toFixed(1) + ' %, schraeg ' + (100 * mittelQ.verlust).toFixed(1) + ' %, steil ' + (100 * steil.verlust).toFixed(1) + ' % Tempoverlust');
pruefe(flach.verlust < 0.05 && steil.verlust > 4 * flach.verlust && steil.verlust <= 0.4, 'Verlust beim Aufprall passt nicht');
pruefe(flach.stoss > 0 && flach.x === flach.grenze, 'kein Abprallen zur Strasse');

// Rechtzeitig bremsen: so schnell, dass man jede Kurve voraus ohne Wandberuehrung schafft, wenn man innen anfaehrt
// (das geht 28 Prozent ueber dem Tempo, das man in der Spur halten koennte; Bremsweg mit 90 Prozent der Bremskraft)
function bremsTempo(S, z, flieh) {
  const N = S.teile.length, seg = S.segLaenge, n0 = Math.floor(R.Werkzeug.schleife(S.ziellinie * seg, z.weg, S.laenge) / seg);
  let best = Infinity;
  for (let k = 0; k <= 70; k++) {
    const lim = Math.min(1, +1.28 / (Math.abs(S.teile[(n0 + k) % N].kurve) * flieh + 1e-6)) * T.hoechstTempo;
    best = Math.min(best, Math.sqrt(lim * lim + 2 * T.hoechstTempo * Math.max(0, k - 2) * seg * 0.9));
  }
  return best;
}
// Ein Fahrer allein (ohne Gegner). art: 'bremst' (rechtzeitig), 'vollgas' (lenkt, bremst nie), 'wild' (zufaellige Eingaben)
function allein(n, art, bild, niveau) {
  const { S, regeln } = bauen(n, niveau, true), r = R.Rennlauf.neu(S, regeln, 1017), z = r.spieler;
  r.gegner = []; r.autos = [z];
  const e = { links: false, rechts: false, gas: true, bremse: false, lenkAnalog: 0 };
  const grenze = S.daten.wand.abstand - T.autoHalb, zufall = R.Werkzeug.zufallsfolge(n + 5);
  let naechste = 0, t = 0, aus = 0, kontakt = 0, tief = 1, sterne = 0, haengt = 0, haengtMax = 0;
  R.Rennlauf.starten(r);
  while (r.phase !== 'ziel' && t < 600) {
    if (r.phase === 'rennen' && r.zeit >= naechste - 1e-6) {
      naechste += 0.1;
      if (art === 'wild') { e.lenkAnalog = zufall() < 0.33 ? -1 : zufall() < 0.5 ? 1 : 0; e.gas = zufall() < 0.85; e.bremse = zufall() < 0.05; }
      else {
        // der rechtzeitig Bremsende nutzt die Breite: vor und in der Kurve innen, die Fliehkraft traegt ihn nach aussen
        let ziel = 0;
        if (art === 'bremst') {
          const nk = S.teile.length, n0 = Math.floor(R.Werkzeug.schleife(S.ziellinie * S.segLaenge, z.weg, S.laenge) / S.segLaenge);
          for (let k = 0; k <= 45; k++) { const c = S.teile[(n0 + k) % nk].kurve; if (Math.abs(c) > 3) { ziel = Math.sign(c) * 0.8; break; } }
        }
        e.lenkAnalog = R.Werkzeug.begrenze((ziel - z.x) * 5, -1, 1);
        if (art === 'bremst') { const g = bremsTempo(S, z, regeln.fliehkraft); e.gas = z.tempo < g; e.bremse = z.tempo > g + 300; }
      }
    }
    R.Rennlauf.aktualisiere(r, e, bild);
    t += bild;
    if (Math.abs(z.x) > grenze + 1e-9) aus++;
    if (r.phase === 'rennen') {
      if (z.wandFrei === 0) kontakt += bild;
      if (r.zeit > 8) tief = Math.min(tief, z.tempo / T.hoechstTempo);
      if (z.tempo < 0.1 * T.hoechstTempo && e.gas && !e.bremse && r.zeit > 3) { haengt += bild; haengtMax = Math.max(haengtMax, haengt); } else haengt = 0;
    }
    r.ereignisse.length = 0;
  }
  return { zeit: r.ergebnis ? r.ergebnis.zeit : null, aus, kontakt, tief, stoesse: z.wandStoesse || 0, haengtMax };
}

// b) nie durch die Wand, nie haengen bleiben
let wildStoesse = 0;
nummern.filter((n, i) => i % 8 === 0).forEach(n => {
  const a = allein(n, 'wild', 1 / 60, 5);
  wildStoesse += a.stoesse;
  pruefe(a.aus === 0, n + ': Auto in der Wand');
  pruefe(a.zeit !== null, n + ': mit wilden Eingaben nicht im Ziel');
  pruefe(a.haengtMax < 1, n + ': bleibt haengen');
});
console.log('  Wilde Eingaben auf ' + Math.ceil(nummern.length / 8) + ' Strecken: ' + wildStoesse + ' Wandstoesse, nie hindurch, nie haengengeblieben');

// c) gleiches Verhalten bei 30, 60 und 120 Bildern je Sekunde
let ab = 0, abZeit = 0, abStoss = 0;
nummern.filter((n, i) => i % 20 === 0).forEach(n => {
  const a = [30, 60, 120].map(hz => allein(n, 'vollgas', 1 / hz, 5));
  const bb = [30, 60, 120].map(hz => allein(n, 'bremst', 1 / hz, 5).zeit);
  abZeit = Math.max(abZeit, (Math.max(...bb) - Math.min(...bb)) / bb[2]);
  const z = a.map(v => v.zeit), st = a.map(v => v.stoesse);
  abZeit = Math.max(abZeit, (Math.max(...z) - Math.min(...z)) / z[2]);
  abStoss = Math.max(abStoss, Math.max(...st) - Math.min(...st));
  ab++;
});
console.log('  30 / 60 / 120 Bilder je Sekunde auf ' + ab + ' Strecken (Vollgas an der Wand): groesster Zeitunterschied ' + (100 * abZeit).toFixed(3) + ' %, Unterschied Wandstoesse hoechstens ' + abStoss);
pruefe(abZeit < 0.002 && abStoss <= 1, 'Wandverhalten haengt von der Bildrate ab');

console.log('== 3. Rechtzeitig bremsen gegen Vollgas an der Wand (allein, 2 Runden)');
[1, 5, 10].forEach(niveau => {
  let b = 0, v = 0, schlecht = 99, kb = 0, kv = 0, cnt = 0, tief = 1;
  nummern.filter((n, i) => i % 6 === 0).forEach(n => {
    const x = allein(n, 'bremst', 1 / 60, niveau), y = allein(n, 'vollgas', 1 / 60, niveau);
    b += x.zeit; v += y.zeit; kb += x.kontakt; kv += y.kontakt; cnt++; tief = Math.min(tief, y.tief);
    schlecht = Math.min(schlecht, (y.zeit - x.zeit) / x.zeit);
  });
  console.log('  Niveau ' + niveau + ', ' + cnt + ' Strecken: bremsen ' + (b / cnt).toFixed(1) + ' s (Wandkontakt ' + (kb / cnt).toFixed(1) + ' s), Vollgas ' + (v / cnt).toFixed(1) +
    ' s (Wandkontakt ' + (kv / cnt).toFixed(1) + ' s): bremsen ist ' + (100 * (v - b) / b).toFixed(1) + ' % schneller, knappste Strecke ' + (100 * schlecht).toFixed(1) + ' %, langsamstes Tempo ' + (100 * tief).toFixed(0) + ' %');
  pruefe((v - b) / b >= 0.04, 'Niveau ' + niveau + ': Bremsen nur ' + (100 * (v - b) / b).toFixed(1) + ' % schneller');
});

console.log('== 4. Rennen mit Gegnern (' + RENNEN + ' Rennen)');
let stauMax = 0, anWand = 0, proben = 0, fertig = 0, gesamt = 0, plaetze = 0;
for (let k = 0; k < RENNEN; k++) {
  const n = nummern[(k * 17) % nummern.length], niveau = [2, 5, 8][k % 3];
  const { S, regeln } = bauen(n, niveau), r = R.Rennlauf.neu(S, regeln, 100 + k), z = r.spieler;
  const f = R.Sim.fahrer[['gut', 'mittel', 'anfaenger'][k % 3]](), e = { links: false, rechts: false, gas: false, bremse: false };
  const grenze = S.daten.wand.abstand - T.autoHalb, dt = 1 / 60, stau = r.gegner.map(() => 0);
  let naechste = 0, t = 0;
  const schauen = () => {
    r.gegner.forEach((g, i) => {
      proben++;
      pruefe(Math.abs(g.x) <= grenze + 1e-9, n + ': Gegner in der Wand');
      if (Math.abs(g.x) > grenze - 0.002) anWand++;
      // Stau: deutlich langsamer, als Kurven und eigenes Koennen erlauben
      const frei = Math.min(g.vf * T.hoechstTempo * 0.9, R.Gegner.kurvenTempo(r, g, 70, regeln.gegnerKurve));
      stau[i] = r.zeit > 8 && g.tempo < 0.75 * frei ? stau[i] + dt : 0;
      stauMax = Math.max(stauMax, stau[i]);
    });
  };
  R.Rennlauf.starten(r);
  while (r.phase !== 'ziel' && t < 600) {
    if (r.phase === 'rennen' && r.zeit >= naechste - 1e-6) { f.waehle(r, z, e); naechste = r.zeit + f.takt; }
    R.Rennlauf.aktualisiere(r, e, dt);
    t += dt;
    if (r.phase === 'rennen') schauen();
    r.ereignisse.length = 0;
  }
  plaetze += r.ergebnis ? r.ergebnis.platz : 8;
  let rest = 0;
  while (rest < 150 && r.gegner.some(g => !g.ziel)) { r.zeit += dt; rest += dt; r.gegner.forEach(g => R.Gegner.schritt(g, r, dt)); schauen(); }
  gesamt += r.gegner.length; fertig += r.gegner.filter(g => g.ziel).length;
  pruefe(r.phase === 'ziel', n + ': Spieler nicht im Ziel');
}
console.log('  Gegner im Ziel ' + fertig + ' von ' + gesamt + ', an der Wand ' + (100 * anWand / proben).toFixed(3) + ' % der Zeit, laengster Stau ' + stauMax.toFixed(1) + ' s, mittlerer Platz des Testfahrers ' + (plaetze / RENNEN).toFixed(1));
pruefe(fertig === gesamt, 'nicht alle Gegner im Ziel');
pruefe(anWand / proben < 0.001, 'Gegner beruehren die Wand');
pruefe(stauMax < 20, 'Dauerstau: ein Gegner haengt ' + stauMax.toFixed(1) + ' s fest');

console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
