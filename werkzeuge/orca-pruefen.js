// Prüft Regeln und Bewegung von "Orca-Sprung" (Steuerung nur mit vier Pfeilen) und lässt Test-Spieler jede Stufe spielen.
// Aufruf:  node werkzeuge/orca-pruefen.js     -> muss "GESAMT: OK" melden
// Ohne Angabe laufen alle Teile gleichzeitig; einzeln: node werkzeuge/orca-pruefen.js regeln | landungen | runde-<stufe>
'use strict';
const TEILE = ['regeln', 'landungen', 'runde-leicht', 'runde-mittel', 'runde-schwer', 'runde-meister'];
const TEIL = process.argv[2];
if (TEIL && TEILE.indexOf(TEIL) < 0) { console.log('Unbekannter Teil. Möglich: ' + TEILE.join(', ')); process.exit(2); }
if (!TEIL) {
  const { execFile } = require('child_process');
  Promise.all(TEILE.map(function (t) {
    return new Promise(function (fertig) {
      execFile(process.execPath, [__filename, t], { maxBuffer: 1e8 }, function (f, aus, err) {
        fertig({ ok: !f && /^TEIL: OK$/m.test(aus), text: '===== ' + t + ' =====\n' + aus + err });
      });
    });
  })).then(function (e) {
    e.forEach(function (x) { console.log(x.text); });
    const gut = e.every(function (x) { return x.ok; });
    console.log(gut ? 'GESAMT: OK' : 'GESAMT: FEHLER');
    process.exitCode = gut ? 0 : 1;
  });
} else {
const O = require('../spiele/orca/logik.js');
const PI = Math.PI, TAU = 2 * PI;
let fehler = 0;
function pruefe(name, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (mehr ? '  (' + mehr + ')' : '')); }

const RUHE = {};
const K = function () { const o = {}; Array.prototype.forEach.call(arguments, function (n) { o[n] = true; }); return o; };
const STUFEN = Object.keys(O.STUFEN).filter(function (id) { return TEIL.indexOf('runde-') || TEIL === 'runde-' + id; });
const LOS = Math.ceil(O.WIEDER / O.DT) + 1;              // so viele Schritte sind beim Absprung gedrückte Pfeile erst los
const RUHIG = Math.ceil(O.ABSPRUNG_RUHE / O.DT) + 1;
const gleich = function (a, b, d) { return Math.abs(a - b) <= (d || 1e-9); };

function laufen(st, sekunden, fn) {
  for (let i = 0; i < Math.round(sekunden / O.DT) && !st.ende; i++) O.schritt(st, fn ? fn(st, i) : RUHE);
}
// Orca steil nach oben aus dem Wasser schicken (ohne Tasten)
function sprung(stufe, tempo, richtung) {
  const st = O.neu(stufe, 1);
  const k = richtung < 0 ? PI - 1.25 : 1.25;
  Object.assign(st, { x: -500, y: -0.3, kurs: k, winkel: k, tempo: tempo || 19 });
  for (let i = 0; i < 60 && st.ort !== 'luft'; i++) O.schritt(st, RUHE);
  for (let i = 0; i < RUHIG; i++) O.schritt(st, RUHE);     // gleich nach dem Absprung zählt noch nichts
  return st;
}
function bisWasser(st, fn) { let i = 0; while (st.ort === 'luft' && i < 3000) { O.schritt(st, fn ? fn(st, i) : RUHE); i++; } return i < 3000; }
const namen = function (st) { return st.ereignisse.filter(function (e) { return e.art === 'punkte'; }).map(function (e) { return e.name; }); };
const punkte = function (st, name) { const p = st.ereignisse.filter(function (x) { return x.name === name; })[0]; return p ? p.punkte : 0; };
const note = function (st) { const e = st.ereignisse.filter(function (x) { return x.art === 'eintauchen'; })[0]; return e ? e.note : null; };
const flugzeit = function (st) { return (st.vy + Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y))) / O.G; };
const vorTaste = function (st) { return st.vx >= 0 ? 'rechts' : 'links'; };       // Rechts = im Uhrzeigersinn = vorwärts, wenn er nach rechts fliegt
const rueckTaste = function (st) { return st.vx >= 0 ? 'links' : 'rechts'; };
const kopie = function (st) { return structuredClone(st); };
// n Schritte lang diese Tasten halten, danach nichts mehr
// (vorher kurz los, damit beim Absprung gedrückte Pfeile freigegeben sind)
const halten = function (n, tasten) { return function (s, i) { return i >= LOS && i < n + LOS ? tasten : RUHE; }; };

// Ein geübter Spieler probiert im Kopf aus, wie lange er halten muss: Vorlauf mit einer Kopie.
function vorlauf(st, fn) { const c = kopie(st); bisWasser(c, fn); return c; }
// Sucht die Haltezeit, die gelingt, und nimmt die Mitte des gelingenden Bereichs (nicht den Rand).
function besterHalt(st, tasten, von, bis, ok) {
  let erste = -1;
  for (let n = von; n <= bis; n++) {
    const gut = ok(vorlauf(st, halten(n, tasten)));
    if (gut && erste < 0) erste = n;
    if (!gut && erste >= 0) return Math.round((erste + n - 1) / 2);
  }
  return erste < 0 ? -1 : Math.round((erste + bis) / 2);
}

if (TEIL === 'regeln') {
console.log('--- Unter Wasser: Links, Rechts, Hoch, Runter ---');
for (const id of STUFEN) {
  let st = O.neu(id, 1);
  laufen(st, 0.5, function () { return K('links'); });
  pruefe(id + ': Links dreht gegen den Uhrzeigersinn', st.kurs > 0.5, 'Kurs ' + st.kurs.toFixed(2));
  st = O.neu(id, 1);
  laufen(st, 0.5, function () { return K('rechts'); });
  pruefe(id + ': Rechts dreht im Uhrzeigersinn', st.kurs < -0.5, 'Kurs ' + st.kurs.toFixed(2));
  st = O.neu(id, 1);
  let vorher = st.kurs, ruck = 0;
  for (let i = 0; i < 240; i++) { O.schritt(st, K(i < 120 ? 'links' : 'rechts')); ruck = Math.max(ruck, Math.abs(O.wickeln(st.kurs - vorher))); vorher = st.kurs; }
  pruefe(id + ': Drehen setzt weich ein und ohne Ruck um', ruck < 0.04, 'größter Schritt ' + ruck.toFixed(3) + ' rad');
  st = O.neu(id, 1);
  laufen(st, 5, function () { return K('hoch'); });
  pruefe(id + ': Hoch baut Schwung auf (ohne Serie bis ' + O.schwungMax(0) + ' m/s)', gleich(st.tempo, O.schwungMax(0), 0.05), st.tempo.toFixed(1) + ' m/s nach 5 s');
  for (const serie of [0, 3, 6]) {
    const sa = O.neu(id, 1); sa.serie = serie;
    let zeit = null;
    laufen(sa, 6, function (s) { if (zeit === null && s.tempo >= 0.95 * O.schwungMax(serie)) zeit = s.t; return K('hoch'); });
    pruefe(id + ': Anlauf bei Serie ' + serie + ' dauert nicht länger als 4 s (95 % von ' + O.schwungMax(serie).toFixed(1) + ' m/s)', zeit !== null && zeit <= 4, (zeit === null ? '-' : zeit.toFixed(2)) + ' s');
  }
  laufen(st, 2, function () { return K('runter'); });
  pruefe(id + ': Runter bremst', st.tempo < 2, st.tempo.toFixed(1) + ' m/s nach 2 s');
  st = O.neu(id, 1); st.tempo = 20; st.y = -8;
  const k0 = st.kurs;
  laufen(st, 3);
  pruefe(id + ': ohne Taste gleitet er geradeaus und wird langsam langsamer', gleich(st.kurs, k0, 1e-6) && st.tempo < 17.5 && st.tempo > 13, st.tempo.toFixed(1) + ' m/s nach 3 s');
  // Immer Hoch und Rechts: Kreise, aber nie aus der Welt
  st = O.neu(id, 1);
  let minY = 0, maxY = 0;
  laufen(st, 30, function () { minY = Math.min(minY, st.y); maxY = Math.max(maxY, st.y); return K('hoch', 'rechts'); });
  pruefe(id + ': im Kreis schwimmen bleibt in der Welt', minY >= O.GRUND && Number.isFinite(st.x), 'tiefster ' + minY.toFixed(1) + ' m, höchster ' + maxY.toFixed(1) + ' m');
}

// Lenkt schon unter Wasser (Rechts liegt, bevor die Nase herauskommt) und lässt bis ms nach dem Auftauchen los
function auftauchLenkend(id, bis) {
  const s = O.neu(id, 1);
  Object.assign(s, { x: -500, y: -2.4, kurs: 1.3, winkel: 1.3, tempo: 16 });
  let nase = -1, luft = -1, start = null;
  for (let i = 0; i < 600 && luft < 700; i++) {
    if (nase >= 0 || s.y + 1.85 * Math.sin(s.kurs) > 0) nase = nase < 0 ? 0 : nase + O.DT * 1000;
    if (s.ort === 'luft') luft = luft < 0 ? 0 : luft + O.DT * 1000;
    O.schritt(s, nase < bis ? K('hoch', 'rechts') : K('hoch'));
    if (start === null && s.ort === 'luft' && (s.trick || Math.abs(s.omega) > 0.5)) start = luft;
  }
  return { s: s, start: start };
}

console.log('--- Kunststücke ---');
for (const id of STUFEN) {
  let st = sprung(id);
  pruefe(id + ': Absprung', st.ort === 'luft');

  // Flugbahn bleibt, egal was gedrückt wird
  const a = sprung(id), b = sprung(id);
  let bahn = true;
  for (let i = 0; i < 100; i++) { O.schritt(a, RUHE); O.schritt(b, K(i > 20 ? 'rechts' : 'hoch', 'hoch')); if (!gleich(a.x, b.x) || !gleich(a.y, b.y)) bahn = false; }
  pruefe(id + ': Pfeile drehen nur, die Flugbahn bleibt', bahn && Math.abs(O.wickeln(a.winkel - b.winkel)) > 0.5);

  // Perfekt ist erreichbar: ein geübter Spieler probiert die Haltezeit aus
  st = sprung(id);
  let n = besterHalt(st, K(vorTaste(st)), 0, 60, function (c) { return note(c) === 'perfekt'; });
  if (n < 0) n = besterHalt(st, K(rueckTaste(st)), 0, 60, function (c) { return note(c) === 'perfekt'; });
  if (O.STUFEN[id].auto) pruefe(id + ': Leicht: "Perfekt!" ist selten (kein Muss), Sauber ist leicht', true);
  else pruefe(id + ': mit der richtigen Haltezeit "Perfekt!"', n >= 0, 'Haltezeit ' + n + ' Schritte');

  // Salto vorwärts / rückwärts
  for (const [tf, soll] of [[vorTaste, 'Salto vorwärts'], [rueckTaste, 'Salto rückwärts']]) {
    st = sprung(id);
    const taste = tf(st);
    n = besterHalt(st, K(taste), 60, 200, function (c) { return c.saltiGesamt === 1 && c.klatscher === 0; });
    if (n >= 0) bisWasser(st, halten(n, K(taste)));
    pruefe(id + ': ' + taste + ' halten = ' + soll + ', sauber gelandet', n >= 0 && namen(st).includes(soll) && st.klatscher === 0, namen(st).join(', ') + ', Haltezeit ' + n);
  }
  // nach links fliegen: vorwärts bleibt vorwärts
  st = sprung(id, 19, -1);
  n = besterHalt(st, K(vorTaste(st)), 60, 200, function (c) { return c.saltiGesamt === 1 && c.klatscher === 0; });
  if (n >= 0) bisWasser(st, halten(n, K(vorTaste(st))));
  pruefe(id + ': beim Flug nach links ist Links vorwärts', st.vx < 0 && vorTaste(st) === 'links' && namen(st).includes('Salto vorwärts'), namen(st).join(', '));

  // Doppelsalto durch längeres Halten
  st = sprung(id, 22);
  n = besterHalt(st, K(vorTaste(st)), 150, 300, function (c) { return c.saltiGesamt === 2 && c.klatscher === 0; });
  if (n >= 0) bisWasser(st, halten(n, K(vorTaste(st))));
  pruefe(id + ': länger halten = Doppelsalto', n >= 0 && namen(st).includes('Doppelsalto vorwärts'), namen(st).join(', '));

  // Schraube: Tippen = ganze Drehung, Hoch und Runter drehen verschieden herum
  for (const [taste, vz] of [['hoch', 1], ['runter', -1]]) {
    st = sprung(id);
    let lo = 0, hi = 0;
    bisWasser(st, function (s, i) { lo = Math.min(lo, s.schraube); hi = Math.max(hi, s.schraube); return i < 12 ? K(taste) : RUHE; });
    pruefe(id + ': ' + taste + ' tippen = eine ganze Schraube' + (vz > 0 ? '' : ' in die andere Richtung'), st.schraubenGesamt === 1 && namen(st).includes('Schraube') && st.saltiGesamt === 0 && (vz > 0 ? hi > 5 && lo > -0.5 : lo < -5 && hi < 0.5), namen(st).join(', ') + ', Rolle ' + lo.toFixed(1) + ' bis ' + hi.toFixed(1));
  }
  st = sprung(id, 22);
  bisWasser(st, halten(150, K('hoch')));
  pruefe(id + ': Hoch halten = Schrauben gehen weiter', st.schraubenGesamt >= 2 && namen(st).some(function (x) { return /schraube$/.test(x) && x !== 'Schraube'; }), namen(st).join(', '));

  // Schraubensalto
  st = sprung(id);
  n = besterHalt(st, K(vorTaste(st), 'hoch'), 60, 200, function (c) { return c.beidesGesamt === 1 && c.klatscher === 0; });
  if (n >= 0) bisWasser(st, halten(n, K(vorTaste(st), 'hoch')));
  pruefe(id + ': Links/Rechts + Hoch = Schraubensalto, mehr als Salto und Schraube zusammen', n >= 0 && st.beidesGesamt === 1 && st.saltiGesamt === 0 && punkte(st, 'Schraubensalto') > 220, punkte(st, 'Schraubensalto') + ' Punkte');
  st = sprung(id);
  bisWasser(st, function (s, i) { return i < 130 ? K('runter', rueckTaste(s)) : RUHE; });
  pruefe(id + ': Runter + Links/Rechts zählt auch als Schraubensalto', st.beidesGesamt >= 1 && st.schraubenGesamt === 0, namen(st).join(', '));
  // nicht ganz gleichzeitig gedrückt: kein zusätzlicher Salto oder Schraube
  st = sprung(id);
  bisWasser(st, function (s, i) { return i < 2 ? K('hoch') : i < 130 ? K('hoch', vorTaste(s)) : RUHE; });
  pruefe(id + ': Hoch und Rechts um ein Haar versetzt = nur Schraubensalto', st.schraubenGesamt === 0 && st.saltiGesamt === 0 && st.beidesGesamt >= 1, 'Schrauben ' + st.schraubenGesamt + ', Saltos ' + st.saltiGesamt + ', Schraubensaltos ' + st.beidesGesamt);

  // Loslassen stoppt weich nach kurzem Ausschwingen
  st = sprung(id);
  laufen(st, 0.25, function () { return K(vorTaste(st)); });
  const w0 = st.winkel;
  laufen(st, 0.4);
  const aus = Math.abs(O.wickeln(st.winkel - w0));
  if (O.STUFEN[id].auto) {
    laufen(st, 1);
    pruefe(id + ': Leicht: kurzes Drücken dreht trotzdem eine ganze Drehung zu Ende', st.saltiGesamt === 1 && Math.abs(st.omega) < 0.3, 'Salti ' + st.saltiGesamt);
  } else {
    pruefe(id + ': Loslassen stoppt weich mitten im Salto', Math.abs(st.omega) < 0.3 && aus > 0.05 && aus < 1.3 && st.saltiGesamt === 0, 'Ausschwingen ' + (aus * 180 / PI).toFixed(0) + ' Grad');
    // mit Pause dazwischen zählt die volle Drehung trotzdem
    laufen(st, 0.9, function () { return K(vorTaste(st)); });
    laufen(st, 0.3);
    pruefe(id + ': Salto mit Unterbrechung zählt', st.saltiGesamt === 1, 'Salti ' + st.saltiGesamt);
  }

  // Umstellen, sobald die Nase aus dem Wasser kommt. fn(ms seit die Nase draußen ist, ms seit dem Absprung) -> Tasten
  const auftauch = function (fn) {
    const s = O.neu(id, 1);
    Object.assign(s, { x: -500, y: -4, kurs: 1.15, winkel: 1.15, tempo: 16 });
    let nase = -1, luft = -1, start = null, kurs0 = null, kurs1 = null;
    for (let i = 0; i < 600 && luft < 700; i++) {
      if (s.y + 1.85 * Math.sin(s.kurs) > 0 || nase >= 0) { nase = nase < 0 ? 0 : nase + O.DT * 1000; if (kurs0 === null) kurs0 = s.kurs; }
      if (s.ort === 'luft') { luft = luft < 0 ? 0 : luft + O.DT * 1000; if (kurs1 === null) kurs1 = s.kurs; }
      O.schritt(s, fn(nase, luft));
      if (start === null && s.ort === 'luft' && (s.trick || Math.abs(s.omega) > 0.5)) start = luft;
    }
    return { s: s, start: start, gelenkt: Math.abs(O.wickeln(kurs1 - kurs0)) };
  };
  let au = auftauch(function (n) { return n >= 10 ? K('hoch', 'rechts') : K('hoch'); });
  pruefe(id + ': gedrückt, sobald die Nase draußen ist: Salto beginnt gleich mit dem Absprung', au.start !== null && au.start <= 60 && !(au.s.trick && au.s.trick.art !== 'salto') && au.s.beidesGesamt === 0, au.start === null ? 'gar nicht' : au.start.toFixed(0) + ' ms nach dem Absprung');
  pruefe(id + ': dann wird nicht mehr im Wasser gelenkt', au.gelenkt < 0.12, (au.gelenkt * 180 / PI).toFixed(0) + ' Grad');
  au = auftauchLenkend(id, 1e9);
  pruefe(id + ': vom Lenken gehaltene Taste weiter halten = Salto kurz nach dem Absprung', au.start !== null && au.start <= 200, au.start === null ? 'gar nicht' : au.start.toFixed(0) + ' ms nach dem Absprung');
  au = auftauchLenkend(id, 200);
  pruefe(id + ': Lenken bis kurz nach dem Auftauchen (200 ms) löst nichts aus', au.start === null, au.start === null ? 'ruhig' : 'nach ' + au.start.toFixed(0) + ' ms');
  au = auftauch(function () { return K('hoch'); });
  pruefe(id + ': Hoch vom Schwungholen gehalten löst nichts aus', au.start === null && au.s.schraubenGesamt === 0);

  // kleiner Hüpfer schadet nie
  st = O.neu(id, 1);
  Object.assign(st, { ort: 'luft', x: -500, y: 0.01, vx: 3, vy: 4.6, winkel: 2.8 });
  st.serie = 3;
  bisWasser(st, function () { return K('rechts'); });
  pruefe(id + ': kleiner Hüpfer schadet nicht und ändert die Serie nicht', st.klatscher === 0 && st.sprunge === 0 && st.serie === 3);

  // Schwanzlauf: flach und schnell an der Oberfläche, mit Hoch gedrückt
  st = O.neu(id, 1); st.y = -0.6;
  laufen(st, 10, function (s) { return K('hoch', s.y < -0.6 ? 'links' : s.kurs > 0.05 ? 'rechts' : 'x'); });
  pruefe(id + ': Schwanzlauf mit Hoch gedrückt', st.laeufe >= 1 && st.sprunge === 0, st.laeufe + ' mal');
  st = O.neu(id, 1); Object.assign(st, { y: -0.3, tempo: 17 });
  laufen(st, 3, function (s) { return K(s.y < -0.4 ? 'links' : 'rechts'); });
  pruefe(id + ': ohne Hoch kein Schwanzlauf', st.laeufe === 0);

  // Ring
  st = O.neu(id, 1);
  const g = O.ring(st, 2);
  Object.assign(st, { ort: 'luft', x: g.x - 0.5, y: g.y, vx: 8, vy: 0, winkel: 0 });
  laufen(st, 0.2);
  pruefe(id + ': Ring zählt', st.ringe === 1);
  st = O.neu(id, 1);
  Object.assign(st, { ort: 'luft', x: g.x - 0.5, y: g.y + g.r + 0.6, vx: 8, vy: 0, winkel: 0 });
  laufen(st, 0.2);
  pruefe(id + ': knapp vorbei zählt nicht', st.ringe === 0);
}

console.log('--- Perfekt, Sauber oder Platsch ---');
for (const id of STUFEN) {
  const tol = O.STUFEN[id].tol;
  for (const [w, soll] of [[0, 'perfekt'], [O.PERFEKT - 0.05, 'perfekt'], [O.PERFEKT + 0.08, 'sauber'], [-(tol - 0.08), 'sauber'], [tol + 0.08, 'platsch'], [-(tol + 0.08), 'platsch'], [PI, 'platsch']]) {
    const st = sprung(id);
    Object.assign(st, { y: 0.01, vx: 6, vy: -12, winkel: Math.atan2(-12 - O.G * O.DT, 6) + w, gipfel: 6, serie: 2 });
    st.stufe = Object.assign({}, st.stufe, { folge: 0, rett: 0 });
    O.schritt(st, RUHE);
    pruefe(id + ': schief ' + w.toFixed(2) + ' -> ' + soll, note(st) === soll && (soll === 'platsch' ? st.serie === 0 && st.tempo < 8 && st.schuettel > 0 : st.serie === 3), note(st));
  }
}

console.log('--- Zeitende: ruhig zu Ende, egal wo er gerade ist ---');
for (const id of STUFEN) {
  const faelle = {
    'im Sprung': function (s) { Object.assign(s, { ort: 'luft', y: 6, vx: 6, vy: 3, winkel: 0.4, gipfel: 6 }); },
    'im Salto': function (s) { Object.assign(s, { ort: 'luft', y: 6, vx: -6, vy: 3, winkel: 0.4, gipfel: 6, k: { links: true } }); },
    'beim Bauchklatscher': function (s) { Object.assign(s, { ort: 'luft', y: 0.02, vx: 6, vy: -12, winkel: 2, gipfel: 6 }); },
    'beim sauberen Eintauchen': function (s) { Object.assign(s, { ort: 'luft', y: 0.02, vx: 6, vy: -12, winkel: -1.1, gipfel: 6 }); },
    'kurz nach dem Aufprall': function (s) { Object.assign(s, { y: -0.3, kurs: -1.1, tempo: 6, nachdreh: 2, schuettel: 0.8 }); },
    'unter Wasser am Grund': function (s) { Object.assign(s, { y: O.GRUND + 0.5, kurs: -1.4, tempo: 16 }); },
    'beim Auftauchen': function (s) { Object.assign(s, { y: -1, kurs: 1.3, tempo: 16 }); },
    'im Schwanzlauf': function (s) { Object.assign(s, { ort: 'lauf', y: -0.3, kurs: 0, tempo: 16, lauf: 0.2 }); }
  };
  for (const name in faelle) {
    const s = O.neu(id, 1); s.rest = 0.001; faelle[name](s);
    const taste = name === 'im Salto' ? K('links') : K('hoch', 'rechts');
    let i = 0; while (!s.ende && i++ < 1200) O.schritt(s, taste);
    const punkte = s.punkte; s.ereignisse.length = 0;
    let ruck = 0, spaet = 0, w = s.winkel + s.rolle;
    for (let j = 0; j < 720; j++) {
      O.schritt(s, taste);
      const d = Math.abs(O.wickeln(s.winkel + s.rolle - w)); w = s.winkel + s.rolle;
      ruck = Math.max(ruck, d); if (j > 480) spaet = Math.max(spaet, d);
    }
    pruefe(id + ': Zeitende ' + name + ': taucht zu Ende und schwimmt dann ruhig', s.ende && s.ort === 'wasser' && s.schuettel === 0 && Math.abs(s.nachdreh) < 0.01 && ruck < 0.3 && spaet < 0.01 && s.y < -1 && s.y > -10 && Math.abs(Math.sin(s.kurs)) < 0.5 && s.punkte === punkte && s.ereignisse.length === 0,
      'größter Schritt ' + ruck.toFixed(3) + ', am Schluss ' + spaet.toFixed(4) + ', Tiefe ' + s.y.toFixed(1) + ' m');
  }
}

console.log('--- Pfeile: Tasten und Finger (Mehrfach-Berührung) ---');
{
  const t = O.tasten();
  t.druecken('taste-ArrowLeft', 'links'); t.druecken('taste-ArrowUp', 'hoch');
  let k = t.lesen();
  pruefe('zwei Pfeile gleichzeitig', k.links && k.hoch && !k.rechts && !k.runter);
  t.druecken('finger1', 'rechts'); t.druecken('finger2', 'runter');
  k = t.lesen();
  pruefe('Finger und Tasten zugleich, vier Pfeile', k.links && k.hoch && k.rechts && k.runter);
  t.druecken('finger1', 'hoch');                       // Finger rutscht von Rechts auf Hoch
  k = t.lesen();
  pruefe('Wischen auf einen anderen Knopf wechselt die Taste', !k.rechts && k.hoch && k.runter);
  t.loslassen('taste-ArrowUp');
  pruefe('Hoch bleibt, solange ein Finger darauf liegt', t.lesen().hoch);
  t.druecken('finger1', null);                         // Finger rutscht vom Knopf
  k = t.lesen();
  pruefe('vom Knopf gerutscht: Taste los', !k.hoch && !k.rechts && k.links && k.runter);
  t.druecken('finger3', 'quatsch');
  pruefe('unbekannte Taste wird ignoriert', !t.lesen().hoch && t.gedrueckt());
  t.alleLos();
  k = t.lesen();
  pruefe('Fensterwechsel (alles los): nichts hängt', !k.links && !k.rechts && !k.hoch && !k.runter && !t.gedrueckt());
}

console.log('--- Wildes Drücken (nichts bleibt hängen, nie außerhalb der Welt) ---');
{
  let saat = 7;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const N = ['links', 'rechts', 'hoch', 'runter'];
  let ok = true, minY = 0, maxY = 0, haengt = 0, langeLuft = 0, runden = 0;
  for (const id of STUFEN) {
    for (let r = 0; r < 60; r++) {
      const st = O.neu(id, r), t = O.tasten();
      let ax = 0, ay = 0, luft = 0, steht = 0;
      for (let i = 0; i < 130 / O.DT && !st.ende; i++) {
        if (z() < 0.03) { const n = N[Math.floor(z() * 4)]; if (t.lesen()[n]) t.loslassen('q' + n); else t.druecken('q' + n, n); }
        if (z() < 0.002) t.alleLos();
        O.schritt(st, t.lesen());
        st.ereignisse.length = 0;
        minY = Math.min(minY, st.y); maxY = Math.max(maxY, st.y);
        if (![st.x, st.y, st.vx, st.vy, st.winkel, st.rolle, st.biegung, st.tempo].every(Number.isFinite)) ok = false;
        if (st.ort === 'luft') { luft += O.DT; langeLuft = Math.max(langeLuft, luft); } else luft = 0;
        if (i % 480 === 0) {                 // alle 4 s: hat er sich bewegt?
          if (i && Math.hypot(st.x - ax, st.y - ay) < 0.5 && st.tempo > 2) steht++; else steht = 0;   // Tempo, aber kein Weg = hängt (Kreisen auf der Stelle mit Runter zählt nicht)
          haengt = Math.max(haengt, steht); ax = st.x; ay = st.y;
        }
      }
      if (!st.ende) ok = false;
      runden++;
    }
  }
  pruefe(runden + ' wilde Runden: Werte gültig, jede Runde endet', ok);
  pruefe('bleibt in der Welt', minY >= O.GRUND && maxY < 20, 'tiefster ' + minY.toFixed(1) + ' m, höchster ' + maxY.toFixed(1) + ' m');
  pruefe('bleibt nirgends hängen (auch nicht am Boden oder an der Oberfläche)', haengt < 2 && langeLuft < 4, 'längster Flug ' + langeLuft.toFixed(1) + ' s');
}

console.log('--- Sprunghöhe über die Serie ---');
function hoeheBeiSerie(id, serie) {
  const st = O.neu(id, 1);
  st.serie = serie;
  Object.assign(st, { x: -500, y: -0.3, kurs: 1.15, winkel: 1.15, tempo: O.schwungMax(serie) });
  for (let i = 0; i < 60 && st.ort !== 'luft'; i++) O.schritt(st, RUHE);
  let max = 0;
  bisWasser(st, function (s) { max = Math.max(max, s.y); return RUHE; });
  return max;
}
const hoehen = {};
for (const id of STUFEN) {
  const h = [0, 1, 2, 3, 4, 5, 6, 8].map(function (s) { return hoeheBeiSerie(id, s); });
  hoehen[id] = h;
  console.log(id + ': Serie 0..6, 8 -> ' + h.map(function (x) { return x.toFixed(1); }).join(' / ') + ' m');
  pruefe(id + ': ohne Serie etwa 7 bis 8 m', h[0] >= 6.5 && h[0] <= 8.5, h[0].toFixed(1) + ' m');
  pruefe(id + ': nach sechs in Folge etwa 22 bis 24 m', h[6] >= 21.5 && h[6] <= 24.5, h[6].toFixed(1) + ' m');
  pruefe(id + ': jede Landung mehr bringt spürbar mehr Höhe (mindestens 1,5 m)', [1, 2, 3, 4, 5, 6].every(function (s) { return h[s] - h[s - 1] >= 1.5; }));
  pruefe(id + ': mehr als sechs bringt nichts mehr', gleich(h[7], h[6], 0.01));
}
// Serie in einer echten Landung: sauber erhöht, Platsch setzt zurück, kleine Hüpfer ändern nichts
for (const id of STUFEN) {
  const tol = O.STUFEN[id].tol;
  const lande = function (serie, w) {
    const st = sprung(id);
    st.serie = serie;
    Object.assign(st, { y: 0.01, vx: 6, vy: -12, winkel: Math.atan2(-12 - O.G * O.DT, 6) + w, gipfel: 6 });
    st.stufe = Object.assign({}, st.stufe, { folge: 0, rett: 0, genau: 0 });
    O.schritt(st, RUHE);
    return st;
  };
  let st = lande(2, 0.05);
  pruefe(id + ': sauberes Eintauchen erhöht die Serie und behält Schwung', st.serie === 3 && st.tempo > 10, 'Serie ' + st.serie + ', ' + st.tempo.toFixed(1) + ' m/s');
  st = lande(5, tol + 0.15);
  pruefe(id + ': Platsch setzt die Serie auf den Anfang zurück (Schwung wieder ' + O.schwungMax(0) + ')', st.serie === 0 && st.tempo <= O.schwungMax(0) && st.tempo < 8);
  const klein = sprung(id); klein.serie = 4;
  Object.assign(klein, { y: 0.01, vx: 3, vy: -3, winkel: 2.8, gipfel: 0.5 });
  O.schritt(klein, RUHE);
  pruefe(id + ': kleiner Hüpfer ändert die Serie nicht', klein.serie === 4);
}

console.log('--- Abwechslung: Wiederholung bringt weniger, Verschiedenes gibt Bonus ---');
function salto(st, tasten) {                            // ein Salto in einem frischen Sprung, Serie 0, Punkte des Kunststücks
  Object.assign(st, { ort: 'wasser', x: st.x + 40, y: -0.3, kurs: 1.25, winkel: 1.25, tempo: 22, serie: 0, k: {} });
  for (let i = 0; i < 60 && st.ort !== 'luft'; i++) O.schritt(st, RUHE);
  const n = besterHalt(st, tasten(st), 60, 220, function (c) { return c.klatscher === st.klatscher && c.saltiGesamt > st.saltiGesamt; });
  const vor = st.saltiGesamt;
  bisWasser(st, n >= 0 ? halten(n, tasten(st)) : null);
  return st.saltiGesamt > vor ? st.ereignisse.filter(function (e) { return e.art === 'punkte' && /^Salto /.test(e.name); }).map(function (e) { return e.punkte; })[0] : 0;
}
for (const id of STUFEN) {
  const st = O.neu(id, 3);
  const p = [];
  for (let i = 0; i < 4; i++) { st.ereignisse.length = 0; p.push(salto(st, function (s) { return K('rechts'); })); }
  pruefe(id + ': derselbe Salto vier Sprünge hintereinander bringt jedes Mal weniger', p.every(function (x) { return x > 0; }) && p[1] < p[0] && p[2] < p[1] && p[3] < p[2], p.join(' > '));
  st.ereignisse.length = 0;
  const anders = salto(st, function (s) { return K('links'); });         // Salto rückwärts: anderes Kunststück
  pruefe(id + ': ein anderes Kunststück ist wieder frisch (mehr als der Wiederholte)', anders > p[3], anders + ' statt ' + p[3]);
  // Bonus: Salto und Schraube im selben Sprung
  const b = O.neu(id, 4);
  Object.assign(b, { x: -500, y: -0.3, kurs: 1.25, winkel: 1.25, tempo: 22 });
  for (let i = 0; i < 60 && b.ort !== 'luft'; i++) O.schritt(b, RUHE);
  const namenB = [];
  let i2 = 0, phase = 0;
  while (b.ort === 'luft' && i2 < 3000) {
    const hs = phase === 0 ? K('rechts') : phase === 2 ? K('hoch') : RUHE;
    O.schritt(b, i2 < 2 ? RUHE : hs);
    b.ereignisse.forEach(function (e) { if (e.art === 'punkte') namenB.push(e.name + ' ' + e.punkte); });
    b.ereignisse.length = 0;
    if (phase === 0 && b.saltiGesamt >= 1) phase = 1;
    else if (phase === 1 && b.luftZeit > 1.2) phase = 2;
    else if (phase === 2 && b.schraubenGesamt >= 1) phase = 3;
    i2++;
  }
  pruefe(id + ': Salto und Schraube im selben Sprung geben den Bonus "Abwechslung!"', namenB.some(function (x) { return /^Abwechslung! \d+$/.test(x); }), namenB.join(', '));
}

console.log('--- Hohe Ringe und Nordlicht ---');
{
  let hoch = 0, ymin = 99, ymax = 0;
  const st = O.neu('leicht', 5);
  for (let i = 0; i < 300; i++) { const g = O.ring(st, i); if (g.hoch) { hoch++; ymin = Math.min(ymin, g.y); ymax = Math.max(ymax, g.y); } }
  pruefe('etwa jeder dritte Ring hängt hoch (13 bis 22 m)', hoch > 60 && hoch < 150 && ymin >= 13 && ymax <= 22.01, hoch + ' von 300, ' + ymin.toFixed(1) + ' bis ' + ymax.toFixed(1) + ' m');
  for (const id of STUFEN) {
    const s2 = O.neu(id, 5), r = O.STUFEN[id].ring * 1.1;
    pruefe(id + ': hohe Ringe sind ohne Serie nicht erreichbar, mit voller Serie schon', hoehen[id][0] < 13 - r && hoehen[id][6] > 13 + 1, 'ohne ' + hoehen[id][0].toFixed(1) + ' m, mit Serie ' + hoehen[id][6].toFixed(1) + ' m, Ring ab ' + (13 - r).toFixed(1) + ' m');
    const g = O.ring(s2, 0), h = O.ring(s2, 0);
    let j = 0; while (!O.ring(s2, j).hoch || O.ring(s2, j).y >= 19.5) j++;
    const hr = O.ring(s2, j);
    const st3 = O.neu(id, 5);
    Object.assign(st3, { ort: 'luft', x: hr.x - 0.5, y: hr.y, vx: 8, vy: 0, winkel: 0 });
    laufen(st3, 0.2);
    pruefe(id + ': hoher Ring zählt mehr als ein normaler', st3.ringe === 1 && st3.hoheRinge === 1 && st3.punkte === 300, st3.punkte + ' Punkte');
  }
  for (const id of STUFEN) {
    for (const serie of [0, 6]) {
      const st4 = sprung(id, 19); st4.serie = serie;
      Object.assign(st4, { ort: 'wasser', x: -500, y: -0.3, kurs: 1.25, tempo: O.schwungMax(serie) });
      for (let i = 0; i < 60 && st4.ort !== 'luft'; i++) O.schritt(st4, RUHE);
      let nord = 0, pts = 0;
      bisWasser(st4, function (s) { s.ereignisse.forEach(function (e) { if (e.art === 'nordlicht') nord++; if (e.name === 'Nordlicht!') pts = e.punkte; }); s.ereignisse.length = 0; return RUHE; });
      pruefe(id + ': Nordlicht bei Serie ' + serie + (serie ? ' einmal entdeckt (+250 mal Serienfaktor)' : ' nicht'), serie ? nord === 1 && pts > 0 : nord === 0, 'Höhe ' + st4.gipfel.toFixed(1) + ' m');
    }
  }
}

console.log('--- Gleiches Tempo bei 60 und 120 Bildern ---');
for (const id of STUFEN) {
  const lauf = function (fps) {
    const st = O.neu(id, 3);
    let speicher = 0, schritte = 0;
    for (let b = 0; b < 40 * fps; b++) {
      speicher += 1 / fps;
      while (speicher >= O.DT - 1e-9) {
        speicher -= O.DT;
        const t = schritte++ * O.DT;
        const m = Math.floor(t / 0.7);              // wechselnde Tasten, unabhängig von der Bildrate
        O.schritt(st, { hoch: m % 3 !== 1, links: m % 4 === 0 || m % 7 === 3, rechts: m % 5 === 2, runter: m % 9 === 8 });
      }
    }
    return [st.x, st.y, st.punkte, st.sprunge];
  };
  const a = lauf(60), b = lauf(120);
  pruefe(id + ': 40 s bei 60 und 120 Bildern gleich', a.every(function (v, i) { return Math.abs(v - b[i]) < 0.001; }), '60: x ' + a[0].toFixed(2) + ', Punkte ' + a[2] + ' / 120: x ' + b[0].toFixed(2) + ', Punkte ' + b[2]);
}

console.log('--- Nichts löst aus Versehen aus ---');
for (const id of STUFEN) {
  const tricks = function (s) { return s.saltiGesamt + s.schraubenGesamt + s.beidesGesamt; };
  const neigung = function (ms) {                       // so weit neigt ein einzelner Druck den Orca
    const a = sprung(id), b = sprung(id);
    for (let i = 0; i < 100; i++) { O.schritt(a, i * O.DT * 1000 < ms ? K('rechts') : RUHE); O.schritt(b, RUHE); }
    return { grad: Math.abs(O.wickeln(a.winkel - b.winkel)) * 180 / PI, salti: a.saltiGesamt, trick: !!a.trick };
  };
  const kurz = neigung(80), lang = neigung(250);
  pruefe(id + ': kurzer Tipp (80 ms) neigt höchstens 15 Grad und macht keinen Salto', kurz.grad <= 15 && !kurz.salti && !kurz.trick, kurz.grad.toFixed(0) + ' Grad');
  pruefe(id + ': deutlicher Druck (250 ms) dreht', lang.salti > 0 || lang.trick || lang.grad > 30, lang.grad.toFixed(0) + ' Grad');
  const ab = function (taste, fn) {                     // aus dem Wasser springen, fn(ms seit Absprung) sagt, ob die Taste liegt
    const s = O.neu(id, 1);
    Object.assign(s, { x: -500, y: -0.6, kurs: 1.15, winkel: 1.15, tempo: 16 });
    let ms = -1, max = 0;
    for (let i = 0; i < 400 && ms < 900; i++) {
      if (s.ort === 'luft') ms = ms < 0 ? 0 : ms + O.DT * 1000;
      O.schritt(s, fn(ms) ? K(taste) : RUHE);
      max = Math.max(max, Math.abs(s.omega));
    }
    return { ort: s.ort, ruhig: tricks(s) === 0 && !s.trick && max < 0.5 };
  };
  for (const taste of ['links', 'rechts', 'hoch', 'runter']) {
    const tipp = ab(taste, function (ms) { return ms >= 20 && ms < 120; });
    if (taste === 'links' || taste === 'rechts') { pruefe(id + ': ' + taste + ' kurz nach dem Absprung löst nichts aus', tipp.ort === 'luft' && tipp.ruhig); continue; }
    const rutsch = ab(taste, function (ms) { return ms < 200 || (ms >= 240 && ms < 700); });
    pruefe(id + ': ' + taste + ' kurz nach dem Absprung oder kurz weggerutscht löst nichts aus', tipp.ort === 'luft' && tipp.ruhig && rutsch.ruhig);
  }
}
}

if (TEIL === 'landungen') {
console.log('--- Landungen: viele verschiedene Sprünge ---');
// Absprung mit zufälligem Tempo (12 bis 22) und Winkel (35 bis 80 Grad), nach links und rechts.
function viele(id, art, anzahl) {
  let saat = 4711;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const w = { n: 0, platsch: 0, perfekt: 0, hoch: 0, hochPlatsch: 0, salti: 0, kunst: 0 };
  while (w.n < anzahl) {
    const tempo = 12 + z() * 10, winkel = 0.6 + z() * 0.8, rechts = z() < 0.5;
    const st = O.neu(id, w.n);
    st.genommen = {};
    const k = rechts ? winkel : PI - winkel;
    Object.assign(st, { x: -500, y: -0.001, kurs: k, winkel: k, tempo: tempo });
    O.schritt(st, art === 'hoch' ? K('hoch') : RUHE);              // so liegen die Tasten beim Absprung
    if (st.ort !== 'luft') continue;
    const flug = flugzeit(st), gipfel = st.vy * st.vy / (2 * O.G);
    if (gipfel < 1.3) continue;
    const vor = vorTaste(st);
    let fn = null;
    if (art === 'nichts') fn = null;
    else if (art === 'hoch') fn = function () { return K('hoch'); };                          // Hoch bleibt gedrückt
    else if (art === 'zulang') {                                                              // Drehen und zu spät loslassen
      const bis = Math.floor((0.35 + z() * 0.65) * flug / O.DT);
      fn = function (s, i) { return i < 10 ? RUHE : i < bis ? K(vor) : RUHE; };
    } else if (art === 'gut') {
      // übt vorher im Kopf; die Hand ist auf etwa 30 Millisekunden genau
      const wunsch = gipfel > 4 && flug > 1.7 ? (z() < 0.5 ? 'salto' : 'beides') : null;
      const jitter = Math.round((z() - 0.5) * 8);
      if (wunsch) {
        const tt = wunsch === 'salto' ? K(vor) : K(vor, 'hoch');
        const ziel = function (c) { return c.klatscher === 0 && c.saltiGesamt + c.beidesGesamt >= 1; };
        const n = besterHalt(st, tt, 60, Math.min(260, Math.floor(flug / O.DT)), ziel);
        fn = n >= 0 ? halten(Math.max(1, n + jitter), tt) : null;
      }
      if (!fn) {
        const bis = Math.min(110, Math.floor(flug / O.DT) - 30);
        let taste = vor, m = besterHalt(st, K(vor), 0, bis, function (c) { return note(c) === 'perfekt'; });
        if (m < 0) { taste = rueckTaste(st); m = besterHalt(st, K(taste), 0, bis, function (c) { return note(c) === 'perfekt'; }); }
        if (m < 0) { taste = vor; m = besterHalt(st, K(vor), 0, bis, function (c) { return c.klatscher === 0; }); }
        fn = m > 0 ? halten(Math.max(1, m + jitter), K(taste)) : null;
      }
    }
    bisWasser(st, fn);
    w.n++;
    if (st.klatscher) w.platsch++;
    if (st.perfekt) w.perfekt++;
    if (st.saltiGesamt || st.beidesGesamt) w.salti++;
    if (st.saltiGesamt + st.beidesGesamt + st.schraubenGesamt) w.kunst++;
    if (gipfel >= 5) { w.hoch++; if (st.klatscher) w.hochPlatsch++; }
  }
  return w;
}
const pz = function (a, b) { return Math.round(100 * a / b) + ' %'; };
const anteile = {};
console.log('Bauchklatscher je 500 Sprünge          leicht   mittel   schwer   meister');
for (const [art, titel] of [['nichts', 'nichts drücken'], ['hoch', 'Hoch bleibt dauernd gedrückt'], ['zulang', 'Drehen und zu lange halten'], ['gut', 'guter Testspieler']]) {
  const r = STUFEN.map(function (id) { return anteile[art + ' ' + id] = viele(id, art, 500); });
  const zeile = function (t, fn) { console.log((t + '                                        ').slice(0, 39) + r.map(function (x) { return (fn(x) + '         ').slice(0, 9); }).join('')); };
  zeile(titel, function (x) { return pz(x.platsch, x.n); });
  if (art === 'nichts') { zeile('  davon nur hohe Sprünge (ab 5 m)', function (x) { return pz(x.hochPlatsch, x.hoch); }); zeile('  "Perfekt!" ohne eigenes Zutun', function (x) { return pz(x.perfekt, x.n); }); }
  if (art === 'hoch') zeile('  Sprünge mit Kunststück ohne Zutun', function (x) { return pz(x.kunst, x.n); });
  if (art === 'gut') { zeile('  davon "Perfekt!"', function (x) { return pz(x.perfekt, x.n); }); zeile('  Sprünge mit Salto', function (x) { return pz(x.salti, x.n); }); }
}
console.log('Landungen je Stufe (jeweils ' + anteile['gut leicht'].n + ' Sprünge)       Perfekt   Sauber   Platsch');
for (const [art, titel] of [['gut', 'guter Testspieler'], ['zulang', 'Drehen und zu lange halten'], ['nichts', 'nichts drücken']]) {
  for (const id of STUFEN) { const w = anteile[art + ' ' + id]; console.log(('  ' + titel + ', ' + O.STUFEN[id].name + '                                        ').slice(0, 52) + [w.perfekt, w.n - w.perfekt - w.platsch, w.platsch].map(function (x) { return (pz(x, w.n) + '        ').slice(0, 9); }).join('')); }
}
const q = function (k) { return anteile[k].platsch / anteile[k].n; };
pruefe('nichts drücken: Leicht unter 10 %', q('nichts leicht') < 0.1);
pruefe('nichts drücken gibt auf Mittel und Schwer kein "Perfekt!" geschenkt', ['mittel', 'schwer'].every(function (id) { return anteile['nichts ' + id].perfekt < 50; }));
pruefe('Perfekt auf Leicht mindestens so oft wie auf Mittel (guter Testspieler)', anteile['gut leicht'].perfekt >= anteile['gut mittel'].perfekt, 'Leicht ' + pz(anteile['gut leicht'].perfekt, 500) + ', Mittel ' + pz(anteile['gut mittel'].perfekt, 500) + ', Schwer ' + pz(anteile['gut schwer'].perfekt, 500));
pruefe('Hoch dauernd gedrückt löst keine Kunststücke aus und ändert nichts', STUFEN.every(function (id) { return anteile['hoch ' + id].kunst === 0 && Math.abs(anteile['hoch ' + id].platsch - anteile['nichts ' + id].platsch) <= 25; }));
pruefe('nichts drücken: Mittel etwa die Hälfte', q('nichts mittel') > 0.38 && q('nichts mittel') < 0.62);
pruefe('nichts drücken: Schwer die meisten hohen Sprünge', anteile['nichts schwer'].hochPlatsch / anteile['nichts schwer'].hoch > 0.7);
for (const id of STUFEN) {
  pruefe(id + ': zu langes Drehen kann platschen', q('zulang ' + id) > 0, Math.round(100 * q('zulang ' + id)) + ' %');
  pruefe(id + ': guter Spieler höchstens 10 %', q('gut ' + id) <= 0.1, Math.round(100 * q('gut ' + id)) + ' %');
}
// Kennungen, im Spiel heißen sie: leicht = Sehr leicht, mittel = Leicht, schwer = Mittel, meister = Schwer.
pruefe('meister ist mindestens so streng wie schwer', q('zulang meister') >= q('zulang schwer') && O.STUFEN.meister.ring < O.STUFEN.schwer.ring);
pruefe('zu langes Drehen: auf Leicht selten, auf Mittel und Schwer häufiger', q('zulang leicht') < 0.25 && q('zulang leicht') < q('zulang mittel') && q('zulang mittel') <= q('zulang schwer') + 0.02, 'Leicht ' + Math.round(100 * q('zulang leicht')) + ' %, Mittel ' + Math.round(100 * q('zulang mittel')) + ' %, Schwer ' + Math.round(100 * q('zulang schwer')) + ' %');

}

if (TEIL.indexOf('runde-') === 0) {
console.log('--- Ganze Runde ---');
// Steuert mit Links/Rechts auf einen Kurswinkel zu, Hoch bleibt gedrückt.
const lenke = function (st, ziel, mehr) { const ab = O.wickeln(ziel - st.kurs); return Object.assign({}, ab > 0.12 ? { links: true } : ab < -0.12 ? { rechts: true } : {}, mehr); };
const summen = {};
for (const art of ['einfach', 'gut', 'gleich', 'abwechselnd']) {
  for (const id of STUFEN) {
    const ergebnisse = [];
    for (let runde = 0; runde < 5; runde++) {
      const st = O.neu(id, runde * 17);
      let phase = 'ab', seit = 0, vorher = 'wasser', erster = null, ersterSalto = null, plan = null, zaehler = 0, richtung = 1;
      while (!st.ende) {
        seit += O.DT;
        let e = RUHE;
        if (st.ort === 'wasser') {
          if (vorher !== 'wasser') { phase = 'ab'; seit = 0; plan = null; }
          if (phase === 'ab' && (seit > 1.4 || st.y < -11)) { phase = 'auf'; seit = 0; }
          else if (phase === 'auf' && seit > 5) { phase = 'ab'; seit = 0; }
          richtung = Math.cos(st.kurs) >= 0 ? 1 : -1;
          const ziel = phase === 'ab' ? (richtung > 0 ? -0.9 : -PI + 0.9) : (richtung > 0 ? 1.15 : PI - 1.15);
          e = lenke(st, ziel, { hoch: true });
        } else if (st.ort === 'luft') {
          if (vorher !== 'luft') {
            zaehler++;
            const basis = { k: st.klatscher, t: st.saltiGesamt + st.beidesGesamt + st.schraubenGesamt };
            const fl = flugzeit(st);
            const tasten = art === 'einfach' || art === 'gleich' ? K(vorTaste(st)) : art === 'abwechselnd' ? K.apply(null, [[vorTaste(st)], [rueckTaste(st)], [vorTaste(st), 'hoch']][zaehler % 3]) : K.apply(null, zaehler % 3 === 0 ? [vorTaste(st), 'hoch'] : zaehler % 3 === 1 ? [vorTaste(st)] : ['hoch']);
            const bis = Math.min(Math.floor(fl / O.DT) - 12, 320);
            const n = art === 'einfach' ? Math.round((O.ABSPRUNG_RUHE + 0.95) / O.DT) : besterHalt(st, tasten, 20, Math.max(20, bis), function (c) { return c.klatscher === basis.k && c.saltiGesamt + c.beidesGesamt + c.schraubenGesamt > basis.t; });
            plan = { n: n, tasten: tasten, i: 0 };
          }
          if (plan && plan.n > 0 && plan.i++ < plan.n + LOS && plan.i > LOS) e = plan.tasten;
        }
        vorher = st.ort;
        O.schritt(st, e);
        if (erster === null && st.sprunge > 0) erster = st.t;
        if (ersterSalto === null && st.saltiGesamt > 0) ersterSalto = st.t;
        st.ereignisse.length = 0;
      }
      (summen[art + ' ' + id] = summen[art + ' ' + id] || []).push(st.punkte);
      ergebnisse.push({ p: st.punkte, h: st.hoechster, s: st.sprunge, k: st.klatscher, salti: st.saltiGesamt, schr: st.schraubenGesamt, b: st.beidesGesamt, r: st.ringe, l: st.laeufe, erster: erster, ersterSalto: ersterSalto });
    }
    const f = function (fn) { return ergebnisse.map(fn).join(' / '); };
    console.log(art + ' · ' + id + ': Punkte ' + f(function (x) { return x.p; }) + ' | höchster Sprung ' + f(function (x) { return x.h.toFixed(1); }) + ' m');
    console.log('      Sprünge ' + f(function (x) { return x.s; }) + ', davon Bauchklatscher ' + f(function (x) { return x.k; }) + ' | Saltos ' + f(function (x) { return x.salti; }) + ' | Schrauben ' + f(function (x) { return x.schr; }) + ' | Schraubensaltos ' + f(function (x) { return x.b; }) + ' | Ringe ' + f(function (x) { return x.r; }) + ' | Läufe ' + f(function (x) { return x.l; }));
    console.log('      erster Sprung nach ' + (ergebnisse[0].erster === null ? '-' : ergebnisse[0].erster.toFixed(1)) + ' s, erster Salto nach ' + (ergebnisse[0].ersterSalto === null ? '-' : ergebnisse[0].ersterSalto.toFixed(1)) + ' s');
    if (art === 'einfach') {
      pruefe(id + ': einfacher Spieler: in den ersten 15 s aus dem Wasser und ein Salto', ergebnisse.every(function (x) { return x.erster !== null && x.erster < 15 && x.ersterSalto !== null && x.ersterSalto < 15; }));
    }
    pruefe(art + ' ' + id + ': Runde endet, es gibt Punkte und Sprünge', ergebnisse.every(function (x) { return x.p > 0 && x.s >= 3; }));
  }
}
console.log('--- Abwechslung lohnt sich (gleiche Fertigkeit, nur andere Auswahl) ---');
for (const id of STUFEN) {
  const mittel = function (a) { const v = summen[a + ' ' + id]; return v.reduce(function (x, y) { return x + y; }, 0) / v.length; };
  const g = mittel('gleich'), a = mittel('abwechselnd');
  pruefe(id + ': wer abwechselt, holt deutlich mehr Punkte als wer immer dasselbe macht', a > g * 1.25, 'immer Salto vorwärts ' + Math.round(g) + ' Punkte, abwechselnd ' + Math.round(a) + ' Punkte (+' + Math.round(100 * (a / g - 1)) + ' %)');
}

}

console.log(fehler ? 'TEIL: FEHLER (' + fehler + ')' : 'TEIL: OK');
process.exitCode = fehler ? 1 : 0;
}
