// Prüft die Regeln vom Springreiten (spiele/pferdesport/logik.js, kurse.js) ohne Anzeige: Ein Prüfreiter folgt nur der
// Wegmarkierung und drückt dieselben Knöpfe wie die Spielerin. Er muss jeden Parcours in jeder Stufe fehlerfrei schaffen.
// Aufruf:  node werkzeuge/pferdesport-pruefen.js     -> muss "GESAMT: OK" melden
'use strict';
const path = require('path'), ordner = path.join(__dirname, '../spiele/pferdesport');
const R = require(path.join(ordner, 'logik.js')), KURSE = require(path.join(ordner, 'kurse.js'));
let fehler = 0, saat = 3;
const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };

// art: v = Tempo, off = Fehler beim Absprung in s, nie = springt nicht
function reiter(st, art) {
  const e = st.ein, P = st.weg.P, v = st.v;
  if (st.aus) { e.li = e.re = e.gas = e.br = 0; return; }
  const p = P[Math.min(P.length - 1, st.wegI + Math.round((2.2 + v * 0.55) * 2))];
  const w = R.kurz(Math.atan2(p[0] - st.x, p[1] - st.y) - st.a), n = R.naechstes(st);
  const soll = Math.abs(w) > 0.9 ? 3.5 : Math.abs(w) > 0.4 ? 5 : (art.v || 5.8);
  e.li = w < -0.05 ? 1 : 0; e.re = w > 0.05 ? 1 : 0; e.gas = v < soll - 0.1 ? 1 : 0; e.br = v > soll + 0.4 ? 1 : 0;
  if (n && n.o === R.zielVon(st) && !st.luft && st.scheu <= 0 && !art.nie) {
    if (st.pruefNr !== st.nr) { st.pruefNr = st.nr; st.pruefOff = art.off ? art.off() : 0; }
    if (n.rest <= 0.03 * v + st.pruefOff * v && v > 3.7) { R.druck(st); st.halt = n.o.hoch && !art.kurz ? 0.4 : 0.05; }
  }
  if (st.luft && st.luft.t > st.halt) R.los(st);
}
function ritt(kurs, stufe, spiegel, art, hoechstens, fps) {
  const st = R.neu(kurs, stufe, spiegel, zufall), arten = {};
  for (let t = 0; !st.aus && t < (hoechstens || 200); t += 1 / (fps || 60)) {
    reiter(st, art || {}); R.weiter(st, 1 / (fps || 60));
    st.ev.splice(0).forEach(e => { arten[e.art] = (arten[e.art] || 0) + 1; });
  }
  return { st, arten };
}

const STUFEN = Object.keys(R.STUFE);
sag('drei Stufen, sieben Parcours mit je zehn Hindernissen', STUFEN.join() === 'leicht,mittel,schwer' && KURSE.length === 7 && KURSE.every(k => k.h.length === 10));
sag('alle Hindernisse stehen im Platz und mindestens 5 m auseinander', KURSE.every(k => k.h.every((p, i) => p[0] > 4 && p[1] > 4 && p[0] < R.PL[0] - 4 && p[1] < R.PL[1] - 4 && k.h.every((q, j) => i === j || Math.hypot(p[0] - q[0], p[1] - q[1]) > 5))));
sag('jeder Parcours hat schräge Wege', KURSE.every(k => k.h.filter(p => Math.abs(Math.sin(2 * p[2])) > 0.5).length >= 2), KURSE.map(k => k.h.filter(p => Math.abs(Math.sin(2 * p[2])) > 0.5).length).join(' '));
for (const stufe of STUFEN) {
  const schlecht = [], zeiten = [];
  KURSE.forEach((k, i) => [false, true].forEach(sp => {
    const { st, arten } = ritt(k, stufe, sp);
    if (!st.aus || R.punkteZahl(st) || arten.falsch) schlecht.push(i + (sp ? 'g' : '') + ':' + (st.aus ? R.punkteZahl(st) + ' Fehler' : 'hängt'));
    else zeiten.push(st.zeit / st.soll);
  }));
  sag(stufe + ': alle Parcours, auch gespiegelt, fehlerfrei in der Zeit', !schlecht.length, schlecht.join(' ') || 'braucht ' + Math.round(Math.min(...zeiten) * 100) + ' bis ' + Math.round(Math.max(...zeiten) * 100) + ' % der Zeit');
}
{
  const { st } = ritt(KURSE[0], 'leicht', false, {}, 200, 30);
  sag('auch bei 30 Bildern je Sekunde schaffbar', st.aus && st.abwurf + st.scheuen === 0);
}
{ // ungenau reiten: Schwer verzeiht weniger als Leicht
  const summe = s => { let f = 0; saat = 77; for (let r = 0; r < 4; r++) KURSE.forEach(k => { const st = ritt(k, s, false, { off: () => (zufall() + zufall() - 1) * 0.3 }).st; f += st.abwurf + st.scheuen; }); return f; };
  const l = summe('leicht'), m = summe('mittel'), s = summe('schwer');
  sag('ungenaue Absprünge: Schwer ist strenger als Mittel, Mittel als Leicht', l <= m && m < s, l + ' / ' + m + ' / ' + s + ' Abwürfe und Verweigerungen in 280 Sprüngen');
}
for (const stufe of STUFEN) {
  const { st, arten } = ritt(KURSE[0], stufe, false, { nie: true }, 40);
  sag(stufe + ': ohne Absprung scheut das Pferd und kommt nicht weiter', st.nr === 0 && arten.scheu >= 1 && st.scheuen >= 1, st.scheuen + ' mal gescheut');
}
{
  const st = ritt(KURSE[0], 'mittel', false, { kurz: true }, 200).st;
  sag('hohe Hindernisse brauchen langes Halten', st.abwurf >= 4, st.abwurf + ' Abwürfe beim Tippen');
}
{ // Lenkhilfe: nur in Leicht, hilft einer langsamen Hand deutlich, reitet aber nicht von selbst
  const spaet = (stufe, ohne) => { let f = 0, fertig = 0; saat = 5; KURSE.forEach(k => { const st = R.neu(k, stufe, false, zufall), e = st.ein, q = []; let bis = 0, ri = 0;
    for (let t = 0; !st.aus && t < 160; t += 1 / 60) { const P = st.weg.P, p = P[Math.min(P.length - 1, st.wegI + Math.round((2.2 + st.v * 0.55) * 2))]; q.push(R.kurz(Math.atan2(p[0] - st.x, p[1] - st.y) - st.a)); const w = q.length > 21 ? q.shift() : 0, r = Math.abs(w) > 0.14 ? Math.sign(w) : 0;
      if (t > bis && r !== ri) { ri = r; bis = t + 0.2; } reiter(st, {}); e.li = !ohne && ri < 0 ? 1 : 0; e.re = !ohne && ri > 0 ? 1 : 0; R.weiter(st, 1 / 60); st.ev.length = 0; }
    f += st.abwurf + st.scheuen; fertig += st.aus ? 1 : 0; }); return { f, fertig }; };
  const l = spaet('leicht'), m = spaet('mittel'), o = spaet('leicht', true), o2 = spaet('mittel', true);
  sag('Leicht verzeiht spätes Lenken (0,35 s), Mittel deutlich weniger', l.fertig >= 6 && l.f < m.f, 'Leicht ' + l.fertig + ' von 7 im Ziel, ' + l.f + ' Fehler; Mittel ' + m.fertig + ' von 7, ' + m.f);
  sag('Leicht und Mittel: ohne selbst zu lenken kommt niemand ins Ziel', o.fertig + o2.fertig === 0, o.fertig + ' und ' + o2.fertig + ' von 7');
}
{ // Tempo und Lenkung
  const st = R.neu(KURSE[0], 'mittel', false, zufall); st.x = 20; st.y = 24; st.a = 0; st.hs.forEach(o => { o.x = -90; });
  R.weiter(st, 1); sag('ohne Knopf bleibt das Pferd stehen', st.v === 0);
  st.x = 10; st.y = 5; st.ein.gas = 1; R.weiter(st, 3.5); const v0 = st.v; st.ein.gas = 0; R.weiter(st, 1.5); const v1 = st.v;
  sag('"Schneller" beschleunigt, nach dem Loslassen lässt das Tempo nach', v0 > 5 && v1 < v0 - 1, v0.toFixed(1) + ' dann ' + v1.toFixed(1) + ' m/s');
  st.v = 6; st.ein.br = 1; R.weiter(st, 0.8); sag('"Langsamer" bremst stärker', st.v < 6 - 3); st.ein.br = 0;
  st.x = 36; st.y = 24; st.a = 0; st.v = 5; st.ein.re = 1; R.weiter(st, 0.8); sag('rechts lenkt nach rechts', st.a > 0.4); st.ein.re = 0;
  st.a = 0; st.om = 0; st.v = 5; st.ein.li = 1; R.weiter(st, 0.8); sag('links lenkt nach links', st.a < -0.4); st.ein.li = 0;
  st.v = 2; st.ev.length = 0; sag('zu langsam: kein Sprung', !R.druck(st) && st.ev[0].art === 'langsam' && !st.luft);
  st.x = 3; st.y = 24; st.a = -1.5; st.v = 8; st.ein.gas = 1; R.weiter(st, 3);
  sag('der Zaun hält das Pferd auf dem Platz', st.x >= 1.5 && [st.x, st.y, st.a, st.v].every(Number.isFinite));
}
{
  const st = { abwurf: 1, scheuen: 1, aus: true, zeit: 70, soll: 60, perfekt: 9 };
  sag('Fehlerpunkte: Abwurf 4, Scheuen 4, Zeit je 4 s einer', R.punkteZahl(st) === 11);
  sag('Sterne, Krone, Rekord', R.sterne(0) === 3 && R.sterne(4) === 2 && R.sterne(12) === 1 && R.sterne(13) === 0 && !R.krone(st) && R.krone({ abwurf: 0, scheuen: 0, aus: true, zeit: 50, soll: 60, perfekt: 8 }) &&
    R.besser({ fehler: 0, perfekt: 1 }, { fehler: 4, perfekt: 9 }) && R.besser({ fehler: 0, perfekt: 3 }, { fehler: 0, perfekt: 2 }) && !R.besser({ fehler: 0, perfekt: 2 }, { fehler: 0, perfekt: 2 }) && R.besser({ fehler: 9, perfekt: 0 }, null));
}
console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
