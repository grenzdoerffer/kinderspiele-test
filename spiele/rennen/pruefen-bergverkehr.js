// Pruefwerkzeug (wird im Spiel NICHT geladen): Verkehr, Hindernisse und Rampen auf dem Bergpass.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-bergverkehr.js [Anzahl Nummern=300]
//   1. Aufstellung: 5 bis 8 Hindernisse und 1 bis 2 Rampen je Runde, gerade, nie in oder kurz vor Kehren.
//   2. Ganze Rennen: ein vorsichtiger Fahrer (bleibt rechts, bremst) stoesst nie zusammen; ein ueberholender ist klar schneller;
//      genug Luecken; kein Fahrzeug im anderen, in der Wand oder im Hindernis; Gegner fahren durch nichts hindurch.
//   3. Spruenge bei jedem Tempo landen auf freier Strasse zwischen den Waenden.
//   4. Gleiches Verhalten bei 30, 60 und 120 Bildern je Sekunde.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall',
 'schilder', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'bergverkehr', 'autos', 'gegner', 'niveau', 'rennlauf']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, WAHL = R.LandschaftWahl, Z = R.Zufallsstrecke, B = R.BergVerkehr, W = R.Werkzeug;
const ANZAHL = parseInt(process.argv[2] || '300', 10);
const [VON, BIS] = WAHL.bereiche.bergpass;
let fehler = 0, meldungen = 0;
function pruefe(ok, text) { if (!ok) { fehler++; if (meldungen++ < 25) console.log('FEHLER: ' + text); } }
const nummern = [];
for (let k = 0; k < ANZAHL; k++) nummern.push(VON + Math.floor(k * (BIS - VON + 1) / ANZAHL));

function bauen(n, niveau) {
  const l = WAHL.fuer(n), daten = R.Strecke.zusammen(Z.erzeuge(n, l, R.Daten.sommer), l);
  const S = R.Strecke.bauen(daten, T);
  const regeln = R.Niveau.vorbereiten(S, daten, niveau);
  return { S, daten, regeln };
}

console.log('== 1. Aufstellung (' + nummern.length + ' Nummern)');
const s1 = { h: [99, 0], r: [99, 0], links: 0, alle: 0, rampen: {} };
nummern.forEach(n => {
  [1, 7].forEach(niveau => {
    const { S } = bauen(n, niveau), N = S.teile.length, t = S.teile;
    const H = S.hindernisse.length, Ra = S.rampen.length;
    s1.h = [Math.min(s1.h[0], H), Math.max(s1.h[1], H)]; s1.r = [Math.min(s1.r[0], Ra), Math.max(s1.r[1], Ra)];
    pruefe(H >= 5 && H <= 8, n + ' Niveau ' + niveau + ': ' + H + ' Hindernisse');
    pruefe(Ra >= 1 && Ra <= 2, n + ': ' + Ra + ' Rampen');
    s1.rampen[Ra] = (s1.rampen[Ra] || 0) + 1;
    S.hindernisse.forEach(o => {
      s1.alle++; if (o.x < 0) s1.links++;
      pruefe(Math.abs(Math.abs(o.x) - 0.5) < 1e-9, n + ': Hindernis nicht auf einer Spur');
      for (let q = -40; q <= 60; q++) pruefe(Math.abs(t[(o.seg + q + N) % N].kurve) < 4, n + ': Hindernis in oder kurz vor Kehre');
    });
    S.rampen.forEach(r => {
      for (let q = -30; q <= 100; q++) pruefe(Math.abs(t[(r.seg + q + N) % N].kurve) <= 0.02, n + ': Rampe nicht gerade');
    });
    S.zonen.forEach((a, i) => S.zonen.forEach((b, j) => {
      if (j <= i) return;
      const d = Math.abs(a.seg - b.seg);
      pruefe(Math.min(d, N - d) >= 110, n + ': Zonen zu dicht (' + Math.min(d, N - d) + ')');
    }));
  });
});
console.log('  Hindernisse je Runde ' + s1.h[0] + ' bis ' + s1.h[1] + ' (' + (100 * s1.links / s1.alle).toFixed(0) + ' % links), Rampen ' + s1.r[0] + ' bis ' + s1.r[1] +
  ' (' + Object.keys(s1.rampen).map(k => k + ' Rampe(n) ' + s1.rampen[k] + 'x').join(', ') + ')');

// ---------------------------------------------------------------------------
// Testfahrer: benutzt nur Gas, Bremse und Lenken. art: 'vorsichtig' (bleibt rechts), 'ueberholt'
// ---------------------------------------------------------------------------
function kurvenTempo(S, z, flieh) {
  const N = S.teile.length, L = S.segLaenge, n0 = Math.floor(W.schleife(S.ziellinie * L, z.weg, S.laenge) / L), h = T.hoechstTempo;
  let best = h * 1.3;
  for (let k = 0; k <= 70; k++) {
    const lim = Math.min(1.3, 1.05 / (Math.abs(S.teile[(n0 + k) % N].kurve) * flieh + 1e-6)) * h;
    best = Math.min(best, Math.sqrt(lim * lim + 2 * h * Math.max(0, k - 9) * L * 0.5));
  }
  return best;
}
function steuern(r, art, m, e) {
  const S = r.strecke, L = S.segLaenge, h = T.hoechstTempo, z = r.spieler;
  let lim = kurvenTempo(S, z, r.regeln.fliehkraft);
  const rel = v => B.rel(S, v.weg, z.weg);
  const autos = r.verkehr.filter(v => v.aktiv);
  const entgegen = zeit => autos.some(v => v.richtung < 0 && rel(v) > -3 * L && rel(v) < (Math.max(z.tempo, 0.6 * h) + v.tempo) * zeit);
  const linksLangsam = weit => autos.some(v => v.richtung > 0 && (v.x < 0.15 || v.xZiel < 0) && rel(v) > -3 * L && rel(v) < weit * L);
  const rechts = v => v.x > -0.15 || v.xZiel > 0;
  const rechtsNeben = autos.some(v => v.richtung > 0 && rechts(v) && rel(v) > -2.5 * L && rel(v) < 3 * L);
  const bremsen = (d, v) => Math.sqrt(v * v + 2 * 0.3 * h * Math.max(0, d - Math.max(0, z.tempo - v) * 0.3));   // die Bremse packt erst allmaehlich zu
  let vorn = null;
  autos.forEach(v => { if (v.richtung > 0 && rechts(v) && rel(v) > 0 && rel(v) < 100 * L && (!vorn || rel(v) < rel(vorn))) vorn = v; });
  let sperre = null, weit = null;
  S.zonen.forEach(o => {
    if (o.art !== 'hindernis' || o.x < 0) return;
    const d = B.rel(S, B.zonenWeg(S, o.seg), z.weg);
    if (d > 0 && d < 170 * L && (weit === null || d < weit)) weit = d;       // aus voller Fahrt (Turbo) frueh genug bremsen
    if (d > -5 * L && d < 80 * L && (sperre === null || d < sperre)) sperre = d;
  });
  if (m.spur > 0) {
    if (sperre !== null) {
      if (!entgegen(art === 'ueberholt' && z.tempo > 0.5 * h ? 2.8 : 4.5) && !linksLangsam(z.tempo > 0.8 * h ? 110 : 40) && !(vorn && rel(vorn) < 6 * L + Math.max(0, z.tempo - vorn.tempo) * 0.9)) m.spur = -0.5;
      else lim = Math.min(lim, bremsen(sperre - (art === 'ueberholt' ? 14 : 22) * L, 0));
    } else if (art === 'ueberholt' && vorn && rel(vorn) < 80 * L && !entgegen(2.8) && !linksLangsam(80) && kurvenTempo(S, z, r.regeln.fliehkraft) > 0.9 * h) {
      m.spur = -0.5;
    }
    if (sperre === null && weit !== null) lim = Math.min(lim, bremsen(weit - 22 * L, 0));
    if (m.spur > 0 && vorn) lim = Math.min(lim, rel(vorn) < 6 * L ? vorn.tempo * 0.85 : bremsen(rel(vorn) - 6 * L, vorn.tempo));
  } else {
    autos.forEach(v => { if (v.richtung > 0 && v.x < 0.15 && rel(v) > 0 && rel(v) < 40 * L) lim = Math.min(lim, bremsen(rel(v) - 7 * L, v.tempo)); });
    // solange der Spurwechsel noch laeuft, weiter Abstand zum Fahrzeug davor halten
    if (z.x > -0.1 && vorn && !(vorn.xZiel < 0 && vorn.x < 0.15)) lim = Math.min(lim, rel(vorn) < 6 * L ? vorn.tempo * 0.85 : bremsen(rel(vorn) - 6 * L, vorn.tempo));
    const vorbei = sperre === null || sperre < -4 * L;
    // zurueck nach rechts nur, wenn man hinter dem Fahrzeug dort noch bremsen kann; sonst erst langsamer werden
    const dv = vorn ? Math.max(0, z.tempo - vorn.tempo) : 0, nah = vorn && rel(vorn) < 8 * L + (art === 'ueberholt' ? 0 : dv * (z.tempo + vorn.tempo) / (1.4 * h));
    if (vorbei && !rechtsNeben && !nah) m.spur = 0.5;
    else {
      if (vorbei && nah && rel(vorn) >= 8 * L) lim = Math.min(lim, vorn.tempo);
      if (vorbei && entgegen(1.4)) {                    // abbrechen: hinter das Fahrzeug zurueck
        if (!rechtsNeben) m.spur = 0.5; else lim = Math.min(lim, 0.2 * h);
      }
    }
  }
  e.lenkAnalog = W.begrenze((m.spur - z.x) * 6 + (m.drift || 0), -1, 1);
  e.gas = z.tempo < lim; e.bremse = z.tempo > lim + 300;
}

// Ein ganzes Rennen mit Gegnern. pruefen = alle Ueberschneidungen in jedem Schritt zaehlen.
function rennen(n, niveau, art, bild, pruefen) {
  const { S, regeln } = bauen(n, niveau), r = R.Rennlauf.neu(S, regeln, 100 + n % 97), z = r.spieler, L = S.segLaenge;
  const e = { links: false, rechts: false, gas: false, bremse: false, lenkAnalog: 0 }, m = { spur: 0.5 };
  const erg = { hart: 0, stern: 0, inein: 0, wand: 0, hindernis: 0, gegnerDurch: 0, rampe: 0, rampeAusweich: 0, gegen: 0, langsam: 0, ueberholt: 0, luecken: 0, stau: 0, plopp: 0, frueh: 0 };
  const war = r.verkehr.map(() => ({ aktiv: false, nr: 0, rel: 0, vor: false })), stau = r.gegner.map(() => 0);
  let naechste = 0, t = 0, luecke = 0;
  R.Rennlauf.starten(r);
  while (r.phase !== 'ziel' && t < 900) {
    if (r.phase === 'rennen' && r.zeit >= naechste - 1e-6) { steuern(r, art, m, e); r.testSpur = m.spur; naechste = r.zeit + 0.1; }
    R.Rennlauf.aktualisiere(r, e, bild);
    t += bild;
    for (const x of r.ereignisse) if (x === 'hart') erg.hart++;
    r.ereignisse.length = 0;
    if (r.phase !== 'rennen') continue;
    const V = r.verkehr;
    let entgegen = false;
    V.forEach((v, i) => {
      const w = war[i], rel = B.rel(S, v.weg, z.weg);
      if (v.aktiv && v.nr !== w.nr) {
        w.nr = v.nr; w.vor = rel > 0;
        if (v.richtung < 0) { erg.gegen++; if (r.zeit < 8) erg.frueh++; } else erg.langsam++;
        if (rel < 218 * L) erg.plopp++;
      }
      if (!v.aktiv && w.aktiv && w.rel > -6 * L && w.rel < 218 * L) erg.plopp++;
      if (v.aktiv && v.richtung > 0 && w.vor && rel < -2 * L) { w.vor = false; erg.ueberholt++; }
      if (v.aktiv && v.richtung < 0 && rel > -3 * L && rel < (Math.max(z.tempo, 0.6 * T.hoechstTempo) + v.tempo) * 2.8) entgegen = true;
      w.aktiv = v.aktiv; w.rel = rel;
    });
    // nutzbare Luecken: Zeit ohne Gegenverkehr in den naechsten 2,8 Sekunden, je volle 3 Sekunden eine
    if (entgegen) luecke = 0; else { luecke += bild; if (luecke >= 3) { luecke = 0; erg.luecken++; } }
    if (!pruefen) continue;
    const grenze = S.daten.wand.abstand;
    for (let i = 0; i < V.length; i++) {
      const v = V[i];
      if (!v.aktiv) continue;
      if (Math.abs(v.x) + v.halb > grenze) erg.wand++;
      for (let j = i + 1; j < V.length; j++) {
        const o = V[j];
        if (o.aktiv && Math.abs(B.rel(S, o.weg, v.weg)) < T.autoLaenge && Math.abs(o.x - v.x) < o.halb + v.halb) erg.inein++;
      }
      for (const o of S.zonen) {
        if (o.art === 'hindernis') {
          if (Math.abs(B.rel(S, v.weg, B.zonenWeg(S, o.seg))) < T.autoLaenge && Math.abs(v.x - o.x) < v.halb + 0.18) erg.hindernis++;
        } else {
          const dv = B.rel(S, v.weg, B.zonenWeg(S, o.seg)) / L, dp = B.rel(S, z.weg, B.zonenWeg(S, o.seg)) / L;
          if (dp > -60 && dp < 100 && dv > -20 && dv < 100) {
            if (v.richtung > 0 && v.x < 0) erg.rampeAusweich += bild; else erg.rampe += bild;
          }
        }
      }
      for (const g of r.gegner)
        if (Math.abs(B.rel(S, g.weg, v.weg)) < T.autoLaenge * 0.7 && Math.abs(g.x - v.x) < (v.halb + T.autoHalb) * 0.85) erg.gegnerDurch++;
    }
    for (const g of r.gegner) if (Math.abs(g.x) > grenze - T.autoHalb + 1e-6) erg.wand++;
    r.gegner.forEach((g, i) => {
      const frei = Math.min(g.vf * T.hoechstTempo * 0.9, R.Gegner.kurvenTempo(r, g, 70, regeln.gegnerKurve));
      stau[i] = r.zeit > 8 && g.tempo < 0.6 * frei ? stau[i] + bild : 0;
      erg.stau = Math.max(erg.stau, stau[i]);
    });
  }
  erg.zeit = r.ergebnis ? r.ergebnis.zeit : null; erg.platz = r.ergebnis ? r.ergebnis.platz : 8;
  erg.bergTreffer = r.bergTreffer || 0;
  return erg;
}

console.log('== 2. Ganze Rennen (' + nummern.length + ' Nummern, je vorsichtig und ueberholend, mit 7 Gegnern)');
const summe = {};
let vSum = 0, uSum = 0, schneller = 0, minLuecken = 1e9, minGegen = 1e9, stauMax = 0, rampeMax = 0, ausweichRennen = 0;
const minZeit = [];
nummern.forEach((n, k) => {
  const niveau = [2, 5, 7, 9][k % 4];
  const v = rennen(n, niveau, 'vorsichtig', 1 / 60, true), u = rennen(n, niveau, 'ueberholt', 1 / 60, true);
  pruefe(v.zeit !== null && u.zeit !== null, n + ': nicht im Ziel');
  pruefe(v.hart === 0, n + ' Niveau ' + niveau + ': vorsichtiger Fahrer ' + v.hart + 'x zusammengestossen (Fahrzeuge ' + v.bergTreffer + ')');
  [v, u].forEach(x => {
    for (const s of ['inein', 'wand', 'hindernis', 'gegnerDurch', 'plopp', 'frueh']) summe[s] = (summe[s] || 0) + x[s];
    stauMax = Math.max(stauMax, x.stau); rampeMax = Math.max(rampeMax, x.rampe); if (x.rampeAusweich > 0) ausweichRennen++;
  });
  for (const s of ['gegen', 'langsam', 'luecken', 'ueberholt', 'hart', 'platz']) {
    summe['v_' + s] = (summe['v_' + s] || 0) + v[s]; summe['u_' + s] = (summe['u_' + s] || 0) + u[s];
  }
  minLuecken = Math.min(minLuecken, v.luecken / 2); minGegen = Math.min(minGegen, v.gegen / 2);
  vSum += v.zeit; uSum += u.zeit; schneller += u.zeit < v.zeit ? 1 : 0;
});
const M = s => (summe[s] / nummern.length).toFixed(1);
console.log('  vorsichtig: ' + (vSum / nummern.length).toFixed(1) + ' s, Platz ' + M('v_platz') + ', Zusammenstoesse ' + summe.v_hart +
  ' | ueberholend: ' + (uSum / nummern.length).toFixed(1) + ' s, Platz ' + M('u_platz') + ', Zusammenstoesse je Rennen ' + M('u_hart'));
console.log('  ueberholend ist im Mittel ' + (100 * (vSum - uSum) / vSum).toFixed(1) + ' % schneller, auf ' + (100 * schneller / nummern.length).toFixed(0) + ' % der Strecken');
console.log('  je Rennen (2 Runden, vorsichtig): ' + M('v_gegen') + ' Gegenverkehr, ' + M('v_langsam') + ' langsame, ' + M('v_luecken') + ' Luecken; je Runde mindestens ' + minLuecken + ' Luecken, ' + minGegen + ' Gegenverkehr');
console.log('  ueberholte Fahrzeuge je Rennen: ' + M('u_ueberholt'));
console.log('  Ueberschneidungen: Fahrzeug/Fahrzeug ' + summe.inein + ', Wand ' + summe.wand + ', Hindernis ' + summe.hindernis + ', Gegner in Fahrzeug ' + summe.gegnerDurch +
  ' | sichtbar aufgetaucht/verschwunden ' + summe.plopp + ', Gegenverkehr in den ersten 8 s ' + summe.frueh);
console.log('  Gegner: laengster Stau ' + stauMax.toFixed(1) + ' s | Verkehr an der Rampe: laengstens ' + rampeMax.toFixed(1) + ' s; ausweichende Fahrzeuge dort in ' + ausweichRennen + ' von ' + (2 * nummern.length) + ' Rennen');
pruefe(summe.inein === 0 && summe.wand === 0 && summe.hindernis === 0 && summe.gegnerDurch === 0, 'Ueberschneidungen');
pruefe(summe.plopp === 0 && summe.frueh === 0, 'Fahrzeug sichtbar aufgetaucht oder verschwunden, oder zu frueh Gegenverkehr');
pruefe((vSum - uSum) / vSum > 0.08, 'Ueberholen lohnt nicht');
pruefe(minLuecken >= 4, 'zu wenig Luecken');
pruefe(stauMax < 20, 'Dauerstau');
pruefe(rampeMax === 0, 'Verkehr an der Rampe');

console.log('== 3. Spruenge');
let spruenge = 0, weit = 0, maxX = 0;
nummern.filter((n, i) => i % 3 === 0).forEach(n => {
  const { S, regeln } = bauen(n, 7), L = S.segLaenge;
  S.rampen.forEach(ra => {
    for (let k = 0.3; k <= 1.301; k += 0.1) for (const lenk of [-1, 0, 1]) {
      const r = R.Rennlauf.neu(S, regeln, 3), z = r.spieler;
      r.gegner = []; r.autos = [z]; r.bergVerkehr = false; r.verkehr = []; r.phase = 'rennen';
      z.weg = B.zonenWeg(S, ra.seg) - 2 * L; z.x = ra.x; z.tempo = k * T.hoechstTempo; z.turbo = k > 1 ? 99 : 0;
      let flog = false, t = 0;
      const e = { links: false, rechts: false, gas: true, bremse: false, lenkAnalog: 0 };
      while (t < 6) {
        e.lenkAnalog = z.flug ? lenk : 0; e.gas = z.tempo < 1.01 * k * T.hoechstTempo;
        R.Rennlauf.aktualisiere(r, e, 1 / 60); t += 1 / 60;
        maxX = Math.max(maxX, Math.abs(z.x));
        if (z.flug) flog = true; else if (flog) break;
      }
      const d = B.rel(S, z.weg, B.zonenWeg(S, ra.seg)) / L;
      spruenge++; weit = Math.max(weit, d);
      pruefe(flog && !z.flug, n + ': kein vollstaendiger Sprung bei Tempo ' + k.toFixed(1));
      pruefe(Math.abs(z.x) <= S.daten.wand.abstand - T.autoHalb + 1e-9, n + ': Landung in der Wand');
      pruefe(d < 130, n + ': Landung hinter dem freien Bereich (' + d.toFixed(0) + ')');
      pruefe(!S.hindernisse.some(o => { const q = B.rel(S, B.zonenWeg(S, o.seg), B.zonenWeg(S, ra.seg)) / L; return q > -30 && q < d + 10; }), n + ': Hindernis im Sprungbereich');
    }
  });
});
console.log('  ' + spruenge + ' Spruenge mit Tempo 30 bis 130 %, mit und ohne Lenken: weiteste Landung ' + weit.toFixed(0) + ' Teilstuecke nach Rampenbeginn (frei bis 130), groesster Abstand von der Mitte ' + maxX.toFixed(2) + ' (Wand bei 1.07)');

console.log('== 4. 30 / 60 / 120 Bilder je Sekunde');
let abZeit = 0, abZahl = 0, proben = 0;
nummern.filter((n, i) => i % 15 === 0).forEach(n => {
  for (const art of ['vorsichtig', 'ueberholt']) {
    const a = [30, 60, 120].map(hz => rennen(n, 7, art, 1 / hz, false));
    const z = a.map(x => x.zeit);
    abZeit = Math.max(abZeit, (Math.max(...z) - Math.min(...z)) / z[2]);
    abZahl = Math.max(abZahl, Math.max(...a.map(x => x.gegen + x.langsam)) - Math.min(...a.map(x => x.gegen + x.langsam)), Math.max(...a.map(x => x.hart)) - Math.min(...a.map(x => x.hart)));
    proben++;
  }
});
console.log('  ' + proben + ' Rennen: groesster Zeitunterschied ' + (100 * abZeit).toFixed(2) + ' %, Unterschied bei Fahrzeugen und Treffern hoechstens ' + abZahl);
pruefe(abZeit < 0.02 && abZahl <= 2, 'Verhalten haengt von der Bildrate ab');

console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
