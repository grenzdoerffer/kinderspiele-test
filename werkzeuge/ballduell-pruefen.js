// Prüft die Regeln von Ballduell (spiele/ballduell/logik.js) ohne Bildschirm: ganze Spiele in allen neun
// Stufen-Kombinationen, gleicher Verlauf bei 60 und 120 Bildern, Fairness, nie durch den Schläger, nie fast senkrecht.
// Aufruf:  node werkzeuge/ballduell-pruefen.js      -> muss "GESAMT: OK" melden
'use strict';
const D = require('../spiele/ballduell/logik.js');
let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
function saat(n) { return () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const STUFEN = Object.keys(D.STUFEN);
const FORMATE = { 'iPad': [143.9, 21.6], 'Handy': [216.4, 40] };   // Feldbreite, Randabstand

// Testspieler: schätzt bei jedem Schlag des Gegners, wo der Ball ankommt (mit Fehler), und zieht den Schläger
// mit begrenztem Tempo dorthin. Entschieden wird 60-mal je Sekunde, unabhängig von der Bildrate.
function spieler(seite, zufall, koennen) {
  let ziel = 50, sicht = '';
  return function (z) {
    const kommt = z.phase === 'flug' && (z.ball.vx < 0) === (seite === 'links');
    if (kommt) {
      const neu = z.punkte.links + ':' + z.punkte.rechts + ':' + z.schlaege;
      if (neu !== sicht) {
        sicht = neu;
        const x = D.kante(z, seite), t = (x - z.ball.x) / z.ball.vx;
        let y = z.ball.y + z.ball.vy * t; const r = D.WERTE.radius, l = 100 - 2 * r;
        y = (((y - r) % (2 * l)) + 2 * l) % (2 * l); y = r + (y > l ? 2 * l - y : y);
        // Fehler: Glockenkurve, für beide Seiten gleich
        const g = Math.sqrt(-2 * Math.log(1 - zufall())) * Math.cos(2 * Math.PI * zufall());
        ziel = y + g * koennen.fehler;
      }
    } else ziel = 50;
    const d = ziel - z.y[seite], max = koennen.tempo / 60;
    D.setze(z, seite, z.y[seite] + Math.max(-max, Math.min(max, d)));
  };
}

// Ein Spiel mit gegebener Bildrate. Die Spieler handeln alle 1/60 s Spielzeit.
function spiel(o, pruefe) {
  const z = D.neu({ breite: o.format[0], rand: o.format[1], links: o.links, rechts: o.rechts, zufall: saat(o.saat) });
  const k = o.koennen || { fehler: 9, tempo: 90 };
  const a = spieler('links', saat(o.saat * 7 + 1), k), b = spieler('rechts', saat(o.saat * 13 + 5), k);
  const spur = [], je = o.hz / 60;
  for (let n = 0; z.phase !== 'ende' && n < o.hz * 900; n++) {
    if (n % je === 0) { a(z); b(z); spur.push([z.ball.x, z.ball.y, z.y.links, z.y.rechts, z.punkte.links, z.punkte.rechts].map(v => v.toFixed(6)).join()); }
    D.weiter(z, 1 / o.hz);
    if (pruefe) pruefe(z);
    z.ereignisse.length = 0;
  }
  return { z, spur };
}

// 1. Alle neun Kombinationen auf beiden Formaten bis zum Ende
let steil = 0, schnell = 0, durch = 0, ausserhalb = 0;
for (const [name, format] of Object.entries(FORMATE)) for (const links of STUFEN) for (const rechts of STUFEN) {
  let vorher = null;
  const e = spiel({ format, links, rechts, saat: 11 + STUFEN.indexOf(links) * 3 + STUFEN.indexOf(rechts), hz: 60 }, z => {
    const b = z.ball;
    if (z.phase === 'flug') {
      if (Math.abs(b.vy / b.vx) > Math.tan(D.WERTE.winkel * Math.PI / 180) + 1e-9) steil++;
      const ziel = b.vx < 0 ? 'links' : 'rechts';
      if (Math.abs(b.vx) > D.tempo(z, ziel, D.WERTE.hoechstTempo) + 1e-9) schnell++;
      if (b.y < 0 || b.y > 100) ausserhalb++;
      // Der Ball darf nach einem Bild nicht im Schläger stecken
      for (const s of ['links', 'rechts'])
        if (Math.abs(b.x - D.mitteX(z, s)) < D.WERTE.breit / 2 && Math.abs(b.y - z.y[s]) < D.halb(z, s) && vorher === 'flug') durch++;
    }
    vorher = z.phase;
  });
  const z = e.z;
  sag(name + ' ' + links + ' gegen ' + rechts + ': Spiel bis 7 beendet', z.phase === 'ende' && z.punkte[z.sieger] === 7 && z.punkte[D.andere(z.sieger)] < 7,
    z.punkte.links + ':' + z.punkte.rechts + ', längster Ballwechsel ' + z.laengster + ', ' + z.zeit.toFixed(0) + ' s');
}
sag('nie fast senkrecht (höchstens ' + D.WERTE.winkel + ' Grad)', !steil, steil + ' Verstöße');
sag('Tempo nie über der Obergrenze', !schnell, schnell + ' Verstöße');
sag('Ball bleibt zwischen oben und unten', !ausserhalb);
sag('Ball nie im Schläger', !durch, durch + ' Bilder');

// 2. Nie durch einen Schläger: schnellster Ball, Schläger genau im Weg und Schläger, der spät herangezogen wird
for (const [name, format] of Object.entries(FORMATE)) for (const stufe of STUFEN) {
  let treffer = 0;
  for (let i = 0; i < 200; i++) {
    const z = D.neu({ breite: format[0], rand: format[1], links: stufe, rechts: stufe, zufall: saat(i) });
    z.phase = 'flug'; z.schlaege = 50;
    const v = D.tempo(z, 'links', D.WERTE.hoechstTempo);
    z.ball.x = format[0] / 2 + (i % 17) * 0.3; z.ball.y = 20 + i % 60; z.ball.vx = -v; z.ball.vy = 0;
    D.setze(z, 'links', z.ball.y);
    for (let n = 0; n < 600 && z.ball.vx < 0 && z.punkte.rechts === 0; n++) D.weiter(z, 0.05);
    if (z.ball.vx > 0) treffer++;
  }
  sag(name + ' ' + stufe + ': Ball auf den Schläger wird immer zurückgeschlagen, auch bei langen Bildern', treffer === 200, treffer + ' von 200');
}

// 3. Treffpunkt bestimmt den Winkel
{
  const winkel = [-1, -0.5, 0, 0.5, 1].map(a => {
    const z = D.neu({ breite: 144, rand: 22, links: 'mittel', rechts: 'mittel', zufall: saat(1) });
    z.phase = 'flug'; z.ball = { x: 40, y: 50, vx: -50, vy: 0 };
    D.setze(z, 'links', 50 - a * (D.halb(z, 'links') + D.WERTE.radius) * 0.999);
    for (let n = 0; n < 400 && z.ball.vx < 0; n++) D.weiter(z, D.WERTE.schritt);
    return Math.round(Math.atan2(z.ball.vy, z.ball.vx) * 180 / Math.PI);
  });
  sag('Treffpunkt am Schläger bestimmt den Abflugwinkel', winkel.join() === '-50,-25,0,25,50', winkel.join(', ') + ' Grad');
}

// 4. 60 und 120 Bilder: gleicher Verlauf
for (const links of STUFEN) {
  const o = { format: FORMATE.iPad, links, rechts: 'mittel', saat: 42 };
  const a = spiel(Object.assign({ hz: 60 }, o)), b = spiel(Object.assign({ hz: 120 }, o));
  const gleich = a.spur.length === b.spur.length && a.spur.every((s, i) => s === b.spur[i]);
  sag('60 und 120 Bilder gleich (' + links + ' gegen mittel)', gleich && a.z.zeit.toFixed(3) === b.z.zeit.toFixed(3), a.spur.length + ' Vergleichspunkte, ' + a.z.punkte.links + ':' + a.z.punkte.rechts);
}
// Ball allein: gleiche Strecke in gleicher Zeit
{
  const lage = hz => { const z = D.neu({ breite: 144, rand: 22, links: 'leicht', rechts: 'leicht', zufall: saat(3) }); for (let i = 0; i < hz * 3; i++) D.weiter(z, 1 / hz); return [z.ball.x, z.ball.y]; };
  const a = lage(60), b = lage(120);
  sag('Ball nach 3 s an derselben Stelle', Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9);
}

// 5. Zwei gleich starke Spieler auf gleicher Stufe
for (const stufe of STUFEN) {
  const N = 1000; let links = 0, ende = 0;
  for (let i = 0; i < N; i++) {
    // Auf großen Schlägern zielen die Testspieler ungenauer, sonst fällt kaum je ein Punkt
    const z = spiel({ format: FORMATE.iPad, links: stufe, rechts: stufe, saat: 1000 + i, hz: 60, koennen: { fehler: D.STUFEN[stufe].halb * 0.8, tempo: 90 } }).z;
    if (z.phase === 'ende') ende++;
    if (z.sieger === 'links') links++;
  }
  sag('gleich stark, ' + stufe + ': beide gewinnen etwa gleich oft', ende === N && Math.abs(links / N - 0.5) < 0.05, 'links ' + (100 * links / N).toFixed(1) + ' %, ' + ende + ' von ' + N + ' beendet');
}

// 6. Lange Ballwechsel: Die Schläger schrumpfen ab dem 14. Schlag
for (const stufe of STUFEN) {
  const z = D.neu({ breite: 143.9, rand: 21.6, links: stufe, rechts: stufe, zufall: saat(5) });
  const voll = D.STUFEN[stufe].halb, vor = [];
  let letzte = 0, sprung = 0, alt = 1;
  // Beide Schläger stehen immer genau am Ball: ein Ballwechsel ohne Ende
  for (let i = 0; i < 60 * 600 && z.schlaege <= 40; i++) {
    D.setze(z, 'links', z.ball.y); D.setze(z, 'rechts', z.ball.y);
    D.weiter(z, 1 / 60);
    sprung = Math.max(sprung, Math.abs(z.groesse - alt)); alt = z.groesse;
    if (z.schlaege !== letzte) letzte = z.schlaege;
    else vor[z.schlaege] = [D.halb(z, 'links') / voll, D.halb(z, 'rechts') / voll];
  }
  const soll = n => n < 14 ? 1 : Math.max(0.5, 1 - 0.04 * (n - 13));
  const passt = (von, bis) => { for (let n = von; n <= bis; n++) if (!vor[n] || vor[n].some(g => Math.abs(g - soll(n)) > 1e-9)) return false; return true; };
  sag(stufe + ': volle Größe bis Schlag 13', passt(1, 13));
  sag(stufe + ': ab Schlag 14 je Schlag 4 % kleiner, beide gleich', passt(14, 25), 'Schlag 14: ' + (100 * vor[14][0]).toFixed(0) + ' %, Schlag 20: ' + (100 * vor[20][0]).toFixed(0) + ' %');
  sag(stufe + ': nie kleiner als die Hälfte', passt(26, 40), 'Schlag 40: ' + (100 * vor[40][0]).toFixed(0) + ' %');
  sag(stufe + ': weich, kein Sprung in der Größe', sprung < 0.01, 'höchstens ' + (100 * sprung).toFixed(2) + ' % je Bild');

  // Trefferfläche = gezeigte Größe (spiel.js zeichnet mit D.halb)
  const treffer = abstand => {
    const k = D.neu({ breite: 143.9, rand: 21.6, links: stufe, rechts: stufe, zufall: saat(1) });
    k.phase = 'flug'; k.schlaege = 30; k.groesse = 0.5; k.ball = { x: 40, y: 50, vx: -50, vy: 0 };
    D.setze(k, 'links', 50 - abstand);
    for (let n = 0; n < 400 && k.ball.vx < 0; n++) D.weiter(k, D.WERTE.schritt);
    return k.ball.vx > 0;
  };
  const rand = voll * 0.5 + D.WERTE.radius;
  sag(stufe + ': kleiner Schläger trifft genau so weit, wie er reicht', treffer(rand - 0.1) && !treffer(rand + 0.1));

  // Finger am Rand: Der Schläger bleibt beim Schrumpfen und Wachsen am Finger
  const f = D.neu({ breite: 143.9, rand: 21.6, links: stufe, rechts: stufe, zufall: saat(2) });
  D.setze(f, 'links', 0); D.setze(f, 'rechts', 40);
  f.phase = 'pause'; f.uhr = 99; f.schlaege = 30; D.weiter(f, 2);
  const klein = f.y.links === voll * 0.5 && f.y.rechts === 40 && f.groesse === 0.5;
  f.schlaege = 0; D.weiter(f, 2);
  sag(stufe + ': Finger behält den Schläger (auch am Rand)', klein && f.y.links === voll && f.y.rechts === 40);

  // Nach einem Punkt wieder volle Größe
  const q = D.neu({ breite: 143.9, rand: 21.6, links: stufe, rechts: stufe, zufall: saat(3) });
  q.phase = 'flug'; q.schlaege = 30; q.groesse = 0.5; q.ball = { x: 1, y: 90, vx: -80, vy: 0 };
  D.setze(q, 'links', 10);
  for (let n = 0; n < 2000 && !(q.phase === 'flug' && q.punkte.rechts === 1); n++) D.weiter(q, 1 / 240);
  sag(stufe + ': nach einem Punkt beim Anspiel wieder volle Größe', q.punkte.rechts === 1 && q.groesse === 1 && D.halb(q, 'links') === voll && D.halb(q, 'rechts') === voll);
}

console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
