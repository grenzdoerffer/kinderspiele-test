// Prüft Sprungaufgaben und Tiere von "Orca-Sprung": Ist jede Aufgabe mit jedem Tier auf beiden Stufen zu schaffen?
// Aufruf:  node werkzeuge/orca-aufgaben-pruefen.js     -> muss "GESAMT: OK" melden (alle Teile laufen gleichzeitig)
'use strict';
const O = require('../spiele/orca/logik.js'), A = require('../spiele/orca/aufgaben.js');
const TIERE = Object.keys(O.TIERE), STUFEN = ['mittel', 'meister'];
if (!process.argv[2]) {
  const { execFile } = require('child_process'), teile = ['regeln'];
  TIERE.forEach(function (t) { STUFEN.forEach(function (s) { teile.push(t + '-' + s); }); });
  Promise.all(teile.map(function (t) {
    return new Promise(function (ok) { execFile(process.execPath, [__filename, t], { maxBuffer: 1e8 }, function (f, aus, err) { ok({ gut: !f && /TEIL: OK/.test(aus), text: '== ' + t + '\n' + aus + err }); }); });
  })).then(function (e) {
    e.forEach(function (x) { console.log(x.text); });
    const gut = e.every(function (x) { return x.gut; });
    console.log(gut ? 'GESAMT: OK' : 'GESAMT: FEHLER'); process.exitCode = gut ? 0 : 1;
  });
} else {
let fehler = 0, saat = 4711;
const pruefe = function (n, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + n + (mehr ? '  (' + mehr + ')' : '')); };
const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };

if (process.argv[2] === 'regeln') {
  const ids = A.LISTE.map(function (a) { return a.id; });
  pruefe('30 Aufgaben mit eigenen Kennungen', new Set(ids).size === 30);
  const s = A.stand(null), folge = [];
  for (let i = 0; i < 30; i++) { const a = A.naechste(s); folge.push(a.id); A.abhaken(s, a); }
  pruefe('Reihenfolge wie in der Liste, alle dabei', folge.join() === ids.join() && A.anzahl(s) === 30);
  const m = []; for (let i = 0; i < 38; i++) { const a = A.naechste(s); m.push(a.text); A.abhaken(s, a); }
  pruefe('danach Meisteraufgaben ohne Ende und ohne direkte Wiederholung', s.meister === 38 && m.every(function (x, i) { return !i || x !== m[i - 1]; }) && new Set(m.slice(0, 19)).size === 19);
  const w = A.stand(null), a0 = A.naechste(w);
  A.nichtGeschafft(w, a0); pruefe('nach einer erfolglosen Runde bleibt die Aufgabe', A.naechste(w) === a0);
  A.nichtGeschafft(w, a0); pruefe('nach zweien kommt erst eine andere', A.naechste(w) !== a0);
  const danach = []; for (let i = 0; i < 5; i++) { const n = A.naechste(w); danach.push(n.id); A.abhaken(w, n); }
  pruefe('und die übersprungene kommt bald wieder', danach.indexOf(a0.id) >= 2, danach.join(', '));
  pruefe('kaputter Speicher wird ertragen', [undefined, 5, 'x', [], { fertig: 3, meister: 'x' }].every(function (r) { return A.naechste(A.stand(r)) === A.LISTE[0]; }));
  const st = O.neu('mittel', 1, { aufgaben: A.stand(null) });
  Object.assign(st, { ort: 'luft', y: 5, vx: 5, vy: 0, winkel: 2.5, gipfel: 5 });
  while (st.ort === 'luft') O.schritt(st, {});
  pruefe('Bauchklatscher zählt nie', st.klatscher === 1 && st.aufgabenZahl === 0);
  pruefe('ohne Angabe Orca ohne Aufgaben', O.neu('mittel', 1).tierId === 'orca' && O.neu('mittel', 1).aufgabe === null);
} else {
  const tier = process.argv[2].split('-')[0], stufe = process.argv[2].split('-')[1], dreh = O.TIERE[tier].dreh;
  const start = function (serie, winkel, x, a) {
    const st = O.neu(stufe, 1, { tier: tier });
    Object.assign(st, { serie: serie, x: x, y: -0.05, kurs: winkel, winkel: winkel, tempo: O.schwungMax(serie) * st.tier.schwung });
    st.aufgabe = a; st.stand = A.stand(null);
    return st;
  };
  // Ein Testspieler: macht die verlangten Kunststücke in zufälliger Reihenfolge, lässt etwas zu spät los und
  // richtet dann die Nase aus, mit ungenauem Augenmaß und Pausen zwischen den Griffen.
  const springen = function (st, g) {
    while (st.ort === 'wasser' && st.t < 0.2) O.schritt(st, {});
    const folge = [];
    if (g) {
      if (g.vor || (g.salto && z() < 0.5)) folge.push(['vor', g.vor || g.salto, { rechts: true }]);
      else if (g.salto) folge.push(['rueck', g.salto, { links: true }]);
      if (g.rueck) folge.push(['rueck', g.rueck, { links: true }]);
      if (g.schraube) folge.push(['schraube', g.schraube, { hoch: true }]);
      if (g.beides) folge.push(['beides', g.beides, { rechts: true, hoch: true }]);
      folge.sort(function () { return z() - 0.5; });
    }
    const folgt = st.stufe.folge, blick = (z() + z() - 1) * 0.3, W = O.wickeln;
    let i = 0, warte = 0.17 + z() * 0.15, rest = null, taste = null, spaet = 0;
    while (st.ort === 'luft') {
      let k = {};
      if (warte > 0) warte -= O.DT;
      else if (i < folge.length) {
        const f = folge[i];
        k = f[2];
        // Eine Schraube läuft von selbst zu Ende: vor der letzten loslassen
        const fertig = f[0] === 'schraube' ? st.jetzt.schraube + (st.trick ? 1 : 0) >= f[1] : st.jetzt[f[0]] >= f[1];
        if (fertig && rest === null) rest = z() * 0.08;
        if (rest !== null && (rest -= O.DT) <= 0) { i++; rest = null; warte = 0.06 + z() * 0.1; }
      } else if (g) {
        const ein = Math.atan2(-Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y)), st.vx), bahn = Math.atan2(st.vy, st.vx);
        const ab = W(ein + blick - st.winkel - folgt * W(ein - bahn));
        const will = Math.abs(ab) < (taste ? 0.3 : 0.2) ? null : ab > 0 ? 'links' : 'rechts';
        if (will !== taste && (spaet += O.DT) > 0.05) { taste = will; spaet = 0; }
        if (taste) k[taste] = true;
      }
      O.schritt(st, k);
    }
    return st;
  };
  const hoehen = [0, 6].map(function (s) { return springen(start(s, 1.3, 0, null), null).hoechster; });
  console.log('Sprunghöhe ohne Serie ' + hoehen[0].toFixed(1) + ' m, mit voller Serie ' + hoehen[1].toFixed(1) + ' m');
  A.LISTE.forEach(function (a) {
    const g = a.ziel, mind = stufe === 'mittel' ? 0.1 : 0.05; let best = null, ab = null;
    for (const serie of [0, 2, 4, 6]) {
      let gut = 0, n = 0;
      const orte = [];                                   // Absprungstellen, von denen die Bahn durch den verlangten Ring führt
      for (let v = 0; v < 4000 && orte.length < 12; v++) {
        const w = 1.0 + z() * 0.4, x = z() * 1100;
        if (!g.ring && !g.hoherRing) { orte.push([w, x]); continue; }
        const s = springen(start(serie, w, x, null), null);
        if (g.hoherRing ? s.hoheRinge : s.ringe) orte.push([w, x]);
      }
      if (orte.length < 3) continue;
      for (let v = 0; v < 400; v++) { const o = orte[v % orte.length]; n++; if (springen(start(serie, o[0], o[1], a), g).aufgabenZahl) gut++; }
      if (!best || gut / n > best.q) best = { q: gut / n, serie: serie };
      if (gut / n >= mind && ab === null) ab = serie;
    }
    pruefe(a.nr + '. ' + a.text, ab !== null, best ? 'Testspieler schafft ' + Math.round(best.q * 100) + ' % der Sprünge, möglich ab Serie ' + ab : 'nie');
  });
}
console.log(fehler ? 'TEIL: FEHLER (' + fehler + ')' : 'TEIL: OK'); process.exitCode = fehler ? 1 : 0;
}
