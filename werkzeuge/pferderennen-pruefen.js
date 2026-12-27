// Prüft die Regeln vom Galopprennen mit vielen gerechneten Rennen.
// Aufruf:  node werkzeuge/pferderennen-pruefen.js        -> muss "GESAMT: OK" melden
'use strict';
const R = require('../spiele/pferdesport/renn-logik.js');
const W = R.WERTE, ANZAHL = 300, BAHN = process.argv[2];     // mit Kennung (z. B. huegel): die vielen Rennen auf dieser echten Bahn
let alles = true;
const sag = (n, ok, mehr) => { alles = alles && ok; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + n + (mehr ? '  (' + mehr + ')' : '')); };

let engste = 99, offen = 0, hindurch = 0, raus = 0, sprung = 0, breiteste = 0, ueberholt = 0, bilder = 0, eng = 0;
// Reitweisen: nie, immer, wild (planlos drücken), einteilen, profi (einteilen und Windschatten suchen)
const { lenker } = require('./pferderennen-reiter.js');
function rennen(art, stufe, saat) {
  const st = R.neu(stufe, saat, 1, 0, false, BAHN), B = st.strecke, r = R.zufall(saat * 7919 + 13), ich = st.pferde[0], lenke = lenker(R, st, ich, art);
  let an = false, wart = 0, windZeit = 0, vorher = null, wechsel = 0;
  while (!st.ende) {
    const rest = B.laenge - ich.x, dt = W.schritt;
    if (art === 'immer') an = true;
    else if (art === 'wild') { wart -= dt; if (wart < 0) { an = !an; wart = 0.5 + r() * 2.5; } }
    else if (art !== 'nie') {
      if (rest < B.spurtAb) an = true;
      else if (an && st.kraft < 0.55) an = false;
      else if (!an && st.kraft > 0.8) an = true;
    }
    R.gas(st, an);
    if (art !== 'nie' && art !== 'immer') lenke(dt);
    R.schritt(st);
    if (st.wind) windZeit += dt;
    // Nie zwei Pferde ineinander, keines durch ein anderes hindurch, keines neben der Bahn, keine Sprünge zur Seite
    const jetzt = st.pferde.map((p) => ({ x: p.x, q: p.q }));
    for (let i = 0; i < 6; i++) {
      const a = jetzt[i];
      if (a.q < W.rand - 1e-9 || a.q > W.breite - W.rand + 1e-9) raus++;
      if (vorher) sprung = Math.max(sprung, Math.abs(a.q - vorher[i].q) / dt);
      for (let j = i + 1; j < 6; j++) {
        const b = jetzt[j], dq = Math.abs(a.q - b.q), dx = Math.abs(a.x - b.x);
        if (dq < W.platz - 1e-6) { engste = Math.min(engste, dx); if (vorher && (vorher[i].x - vorher[j].x) * (a.x - b.x) < 0) hindurch++; }
        if (vorher && i && (vorher[i].x - vorher[j].x) * (a.x - b.x) < 0) wechsel++;
      }
    }
    if (st.pferde[1].x > 60 && st.pferde[1].x < B.laenge) { bilder++; breiteste += Math.max(...jetzt.map((p) => p.q)) - Math.min(...jetzt.map((p) => p.q)); }
    eng += st.ereignisse.filter((e) => e.art === 'eng').length; st.ereignisse.length = 0;
    vorher = jetzt;
  }
  ueberholt += wechsel;
  if (st.pferde.some((p) => p.zeit === null)) offen++;
  return { zeit: ich.zeit === null ? 999 : ich.zeit, platz: R.platz(st), wind: windZeit, verlust: st.pferde.slice(1).reduce((n, p) => n + p.zeit - p.ziel, 0) / 5 };
}

const erg = {};
for (const s of Object.keys(R.STUFEN)) {
  erg[s] = {};
  for (const a of ['nie', 'immer', 'wild', 'einteilen', 'profi']) {
    const l = [];
    for (let i = 1; i <= ANZAHL; i++) l.push(rennen(a, s, i));
    const m = (f) => l.reduce((n, q) => n + f(q), 0) / l.length;
    erg[s][a] = { zeit: m((q) => q.zeit), platz: m((q) => q.platz), siege: 100 * m((q) => (q.platz === 1 ? 1 : 0)), podest: 100 * m((q) => (q.platz <= 3 ? 1 : 0)), wind: m((q) => q.wind) };
    const e = erg[s][a];
    console.log(`      ${s.padEnd(8)}${a.padEnd(10)} Zeit ${e.zeit.toFixed(2)}  Platz ${e.platz.toFixed(2)}  Siege ${e.siege.toFixed(0)} %  Podest ${e.podest.toFixed(0)} %  Windschatten ${e.wind.toFixed(1)} s  Gegner verlieren ${(l.reduce((n, q) => n + q.verlust, 0) / l.length).toFixed(2)} s`);
  }
}
for (const s of Object.keys(erg)) {
  const e = erg[s];
  sag(s + ': Nichtstun und Dauerdrücken gewinnen nie', e.nie.siege === 0 && e.immer.siege === 0);
  sag(s + ': Einteilen ist schneller als wildes Drücken, Windschatten noch schneller (auf Leicht läuft selten jemand davor)', e.einteilen.zeit < e.wild.zeit && e.profi.zeit < e.einteilen.zeit + (s === 'leicht' ? 0.05 : 0),
    e.wild.zeit.toFixed(2) + ' > ' + e.einteilen.zeit.toFixed(2) + ' > ' + e.profi.zeit.toFixed(2));
}
const quote = (n, w, von, bis) => sag(n + ' ' + von + ' bis ' + bis + ' %', w >= von && w <= bis, w.toFixed(0) + ' %');
quote('Leicht, wildes Drücken: Siege', erg.leicht.wild.siege, 50, 75);
quote('Mittel, Einteilen: Siege', erg.mittel.einteilen.siege, 50, 75);
quote('Schwer, Einteilen und Windschatten: Siege', erg.schwer.profi.siege, 45, 70);
quote('Meister (im Spiel allein "Schwer"), Einteilen und Windschatten: Siege', erg.meister.profi.siege, 20, 40);
sag('nie zwei Pferde ineinander', engste >= W.mindest - 0.001, 'engster Abstand ' + engste.toFixed(3) + ' m');
sag('kein Pferd läuft durch ein anderes hindurch', hindurch === 0, String(hindurch));
sag('alle bleiben auf dem Geläuf und rücken höchstens ' + W.lenken + ' m/s zur Seite', raus === 0 && sprung <= W.lenken + 1e-6, sprung.toFixed(2) + ' m/s');
const laeufe = ANZAHL * 5 * Object.keys(erg).length;
sag('jedes Rennen endet, alle kommen ins Ziel', offen === 0, laeufe + ' Rennen');
sag('die Gegner überholen einander', ueberholt / laeufe > 3, (ueberholt / laeufe).toFixed(1) + ' Mal je Rennen');
sag('das Feld bleibt beisammen, läuft aber nicht in einer Reihe', breiteste / bilder > 3 && breiteste / bilder < 11, 'im Mittel ' + (breiteste / bilder).toFixed(1) + ' m breit');

// Wohin laufen die Gegner? innen in den Bögen, breit gefächert im Ziel
{ const m = (x) => { let n = 0, s = 0, b = 0; for (let i = 1; i <= 60; i++) { const st = R.neu('mittel', i); st.pferde[0].x = -400; const g = st.pferde.slice(1); while (g[0].x < x) R.schritt(st); s += g.reduce((a, p) => a + R.vonInnen(st, p.q), 0) / 5; b += Math.max(...g.map((p) => p.q)) - Math.min(...g.map((p) => p.q)); n++; } return { innen: s / n, breit: b / n }; };
  const a = m(20), k = m(330), z = m(1190);
  sag('nach dem Start zieht das Feld nach innen, im Endspurt fächert es auf', k.innen < a.innen - 3 && k.innen < 6 && z.breit > k.breit + 1.5, `Abstand vom inneren Geländer ${a.innen.toFixed(1)} m, im Bogen ${k.innen.toFixed(1)} m; Breite im Bogen ${k.breit.toFixed(1)} m, im Ziel ${z.breit.toFixed(1)} m`); }

// Einzelne Regeln
{ const weg = (innen, saat) => { const s = R.neu('leicht', saat); s.pferde.forEach((p, i) => { p.x = i ? -300 - 9 * i : 100; }); const p = s.pferde[0]; p.q = s.richtung < 0 ? innen : W.breite - innen; p.v = W.ruhig; while (p.x < 820) R.schritt(s); return { t: s.t, r: s.richtung }; };
  const l = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => weg(7, n).t - weg(1.5, n).t), beide = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((n) => weg(2, n).r));
  sag('im Bogen ist innen der kürzere Weg, links und rechts gleich viel', beide.size === 2 && l.every((d) => d > 0.5 && d < 1.1 && Math.abs(d - l[0]) < 1e-6), 'ganz innen ' + l[0].toFixed(2) + ' s früher als 5,5 m weiter außen'); }
{ const s = R.neu('leicht', 1); sag('Start, Mitte und die letzten 400 m sind gerade', [0, 100, 240, 500, 590, 800, 900, 1199].every((x) => R.kruemmung(s, x) === 0) && Math.abs(R.kruemmung(s, 330)) > 0.011); }
let st = R.neu('leicht', 5); st.pferde.slice(2).forEach((p) => { p.x = 200; }); { const a = st.pferde[0], b = st.pferde[1]; a.q = 1 + W.rand + W.platz; b.q = b.zq = W.rand; a.x = b.x = 100; a.v = b.v = 14; R.lenken(st, -1); for (let i = 0; i < 90; i++) { b.x = a.x; b.v = a.v; R.schritt(st); }
  sag('kein Platz: das Pferd bleibt daneben, ein Hinweis kommt genau einmal', Math.abs(a.q - b.q) >= W.platz - 1e-6 && st.ereignisse.filter((e) => e.art === 'eng').length === 1); }
st = R.neu('leicht', 5); st.pferde.slice(1).forEach((p) => { p.x = 300; }); { const p = st.pferde[0]; p.v = 14; const q = p.q; R.lenken(st, -1); for (let i = 0; i < 60; i++) R.schritt(st); const nach = q - p.q; R.lenken(st, 0); for (let i = 0; i < 40; i++) R.schritt(st); const aus = q - p.q; for (let i = 0; i < 60; i++) R.schritt(st);
  sag('gehalten lenkt stufenlos, losgelassen läuft es wieder geradeaus', nach > 1.5 && nach < 2.3 && aus - nach < 0.5 && Math.abs(q - p.q - aus) < 1e-6, nach.toFixed(2) + ' m in 1 s, danach noch ' + (aus - nach).toFixed(2) + ' m'); }
const ein = (bilder) => { const s = R.neu('schwer', 9); let rest = 0; R.gas(s, true); R.lenken(s, -1); for (let i = 0; i < 120 * bilder && !s.ende; i++) rest = R.weiter(s, rest, 1 / bilder); return s.pferde.map((p) => p.zeit).join(); };
sag('gleiches Ergebnis bei 30, 60 und 120 Bildern', ein(30) === ein(60) && ein(120) === ein(60));
st = R.neu('leicht', 3); R.gas(st, true); let leerBei = 0; while (!st.leer && st.t < 60) R.schritt(st); leerBei = st.t; while (st.pferde[0].v > W.leer + 0.01 && st.leer) R.schritt(st);
sag('Dauerdrücken macht müde und langsam', leerBei > 24 && leerBei < 40 && st.pferde[0].v <= W.leer + 0.05, 'müde nach ' + leerBei.toFixed(1) + ' s');
while (st.leer && !st.ende) R.schritt(st);
sag('müde bis wieder ein Viertel Kraft da ist', st.kraft > 0.248 && st.kraft < 0.26, st.kraft.toFixed(3));
sag('Rekord: erst Platz, dann Zeit', R.besser({ platz: 1, zeit: 60 }, { platz: 2, zeit: 50 }) && R.besser({ platz: 2, zeit: 50 }, { platz: 2, zeit: 51 }) && !R.besser({ platz: 3, zeit: 1 }, { platz: 2, zeit: 90 }));
sag('Sterne 3, 2, 1 für Platz 1, 2, 3', [1, 2, 3, 4].map(R.sterne).join() === '3,2,1,0');

console.log(alles ? 'GESAMT: OK' : 'GESAMT: FEHLER');
process.exit(alles ? 0 : 1);
