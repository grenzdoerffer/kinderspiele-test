// Pruefwerkzeug (wird im Spiel NICHT geladen): stellt Sensorwerte nach und prueft die Neigungssteuerung.
// Aufruf (im Ordner des Projekts):   node spiele/rennen/pruefen-neigung.js
// Es wird nur neigung-werte.js und neigung.js geladen, kein Browser und kein Netzwerk noetig.
// Die Pruefungen laufen mit den Werten aus neigung-werte.js. Aendert man dort Werte, koennen
// einzelne Pruefungen anschlagen: dann ist der neue Wert absichtlich oder die Pruefung anzupassen.

require('./pruefen-zeitlimit.js');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const RAD = Math.PI / 180;
let fehler = 0, gesamt = 0;
function pruefe(name, ok, info) {
  gesamt++;
  if (!ok) { fehler++; console.log('FEHLER  ' + name + (info !== undefined ? '  -> ' + info : '')); }
}

// Eine frische Umgebung wie im Browser, mit steuerbarem Geraet.
function umgebung(opt) {
  opt = opt || {};
  const lauscher = {};
  const w = {
    performance: { now: () => w.__zeit },
    __zeit: 0,
    innerWidth: opt.hochformat ? 820 : 1180,
    innerHeight: opt.hochformat ? 1180 : 820,
    isSecureContext: opt.sicher !== false,
    screen: { orientation: { angle: opt.winkel === undefined ? 90 : opt.winkel } },
    navigator: { userAgent: opt.ua || '', platform: opt.plattform || '', maxTouchPoints: opt.beruehrung === undefined ? 5 : opt.beruehrung },
    addEventListener(n, f) { (lauscher[n] = lauscher[n] || []).push(f); },
    removeEventListener(n, f) { lauscher[n] = (lauscher[n] || []).filter(x => x !== f); },
    senden(n, ev) { (lauscher[n] || []).slice().forEach(f => f(ev)); },
    anzahl(n) { return (lauscher[n] || []).length; },
    setTimeout, clearTimeout, Promise, Math, Date
  };
  w.window = w;
  w.navigator = w.navigator;
  if (opt.erlaubnis !== undefined) {   // iPhone / iPad: Erlaubnis noetig
    w.DeviceOrientationEvent = { requestPermission: () => Promise.resolve(opt.erlaubnis) };
    w.DeviceMotionEvent = { requestPermission: () => Promise.resolve(opt.erlaubnis) };
  } else if (opt.sensor !== false) {
    w.DeviceOrientationEvent = function () {};
    w.DeviceMotionEvent = function () {};
  }
  vm.createContext(w);
  const ordner = __dirname;
  ['neigung-werte.js', 'neigung.js'].forEach(d => vm.runInContext(fs.readFileSync(path.join(ordner, d), 'utf8'), w, { filename: d }));
  const N = w.Rennen.Neigung;
  if (opt.stufe) w.Rennen.NeigungWerte.setzeStufe(opt.stufe);
  N.zeit = () => w.__zeit;
  return { w, N, Werte: w.Rennen.NeigungWerte };
}

// Haltung -> Sensorwerte. dreh: Grad rechts herum (linke Seite oben), kipp: Grad, Oberkante weg vom Spieler.
// bildWinkel: 90 oder 270 (Querlage). Rueckgabe: Richtung "oben" im Geraet.
function oben(dreh, kipp, bildWinkel) {
  const t = dreh * RAD, p = kipp * RAD;
  const usx = -Math.cos(p) * Math.sin(t), usy = Math.cos(p) * Math.cos(t), usz = Math.sin(p);
  const ach = bildWinkel === 90 ? { sx: [0, -1], oben: [1, 0] } : { sx: [0, 1], oben: [-1, 0] };
  return { x: usx * ach.sx[0] + usy * ach.oben[0], y: usx * ach.sx[1] + usy * ach.oben[1], z: usz };
}

// Richtung "oben" im Geraet -> beta und gamma (Grad), wie sie der Browser liefert
function zuBetaGamma(u) {
  const c = u.z >= 0 ? 1 : -1;
  const cb = c * Math.sqrt(u.x * u.x + u.z * u.z);
  const beta = Math.atan2(u.y, cb) / RAD;
  const gamma = Math.atan2(-u.x / (cb || 1e-9), u.z / (cb || 1e-9)) / RAD;
  return { beta, gamma };
}

// Eine Haltung an die Umgebung senden. quelle: 'orient', 'android' (Bewegung, Vorzeichen wie Spezifikation), 'ios' (Bewegung, umgekehrt)
function sende(u, quelle, rauschen) {
  const n = () => (rauschen ? (Math.random() * 2 - 1) * rauschen * RAD : 0);
  const v = { x: u.x + n(), y: u.y + n(), z: u.z + n() };
  const l = Math.hypot(v.x, v.y, v.z);
  v.x /= l; v.y /= l; v.z /= l;
  if (quelle === 'orient') {
    const bg = zuBetaGamma(v);
    return { typ: 'deviceorientation', ev: { beta: bg.beta, gamma: bg.gamma, alpha: 0 } };
  }
  const f = quelle === 'ios' ? -9.81 : 9.81;
  return { typ: 'devicemotion', ev: { accelerationIncludingGravity: { x: v.x * f, y: v.y * f, z: v.z * f } } };
}

// Haltung fuer eine Dauer halten, Bilder mit 60 Hz. Gibt den letzten Zustand zurueck.
function halte(u, e, quelle, sekunden, imCountdown, rauschen) {
  const N = e.N;
  if (!N.aktiv) N.starten();
  let aus = null;
  const bilder = Math.round(sekunden * 60);
  for (let i = 0; i < bilder; i++) {
    e.w.__zeit += 1000 / 60;
    const s = sende(u, quelle, rauschen);
    e.w.senden(s.typ, s.ev);
    if (imCountdown) N.imCountdown();
    N.aktualisiere(1 / 60);
    aus = { lenk: N.lenk, gas: N.gas, bremse: N.bremse };
  }
  // Nach dem Countdown kurz ruhig weiterhalten (die Nullstellung braucht einen Augenblick, um sich zu setzen)
  if (imCountdown) halte(u, e, quelle, 0.2, false, rauschen);
  return aus;
}

function naeher(a, b, tol) { return Math.abs(a - b) <= tol; }

// --- 1. Alle Haltungen, beide Querlagen, drei Sensorarten ------------------------------------
const quellen = ['orient', 'android', 'ios'];
const querlagen = [90, 270];
const grundhaltungen = [
  { name: 'aufrecht (Bild senkrecht)', kipp: 0 },
  { name: 'leicht zurueckgelehnt (20 Grad)', kipp: 20 },
  { name: 'halb liegend (45 Grad)', kipp: 45 },
  { name: 'flach liegend (60 Grad)', kipp: 60 },
  { name: 'sehr flach (70 Grad)', kipp: 70 },
  { name: 'Oberkante zum Spieler geneigt (-10 Grad)', kipp: -10 }
];
const STUFEN = ['ruhig', 'normal', 'flott'];

// --- 0. Die Stufen: genau die vorgegebenen Zahlen, Standard "normal" -------------------------
{
  const soll = { ruhig: [20, 1.5, 11, 7], normal: [14, 1.5, 8, 5], flott: [9, 1, 6, 3.5] };
  const e = umgebung({});
  pruefe('Standardstufe ist normal', e.Werte.stufe === 'normal' && e.Werte.lenkVollWinkel === 14 && e.Werte.kippSchwelle === 8);
  STUFEN.forEach(n => {
    const x = umgebung({ stufe: n }).Werte;
    const ist = [x.lenkVollWinkel, x.lenkTotWinkel, x.kippSchwelle, x.kippRueckkehr];
    pruefe('Stufe ' + n + ': Winkel stimmen', JSON.stringify(ist) === JSON.stringify(soll[n]), JSON.stringify(ist));
    pruefe('Stufe ' + n + ': Rueckkehr unter Schwelle', x.kippRueckkehr < x.kippSchwelle);
  });
  pruefe('Unbekannte Stufe wird normal', umgebung({ stufe: 'xyz' }).Werte.stufe === 'normal');
  const reihenfolge = e.Werte.stufenReihenfolge.join(',');
  pruefe('Reihenfolge ruhig, normal, flott', reihenfolge === 'ruhig,normal,flott', reihenfolge);
}

STUFEN.forEach(stufe => {
quellen.forEach(quelle => {
  querlagen.forEach(lage => {
    grundhaltungen.forEach(g => {
      const e = umgebung({ winkel: lage, ua: quelle === 'ios' ? 'iPad' : 'Android', stufe });
      const N = e.N, W = e.Werte;
      const was = stufe + ', ' + quelle + ', Querlage ' + lage + ', ' + g.name;
      // Countdown: die Haltung (mit einer kleinen Schraeglage) ist die Mitte
      const dreh0 = 7;
      halte(oben(dreh0, g.kipp, lage), e, quelle, 1.2, true);
      let a = halte(oben(dreh0, g.kipp, lage), e, quelle, 0.3);
      pruefe(was + ': Mitte ist neutral', a.lenk === 0 && !a.gas && !a.bremse, JSON.stringify(a));
      // Rechts: linke Seite hoch
      a = halte(oben(dreh0 + W.lenkVollWinkel, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': voll rechts', naeher(a.lenk, 1, 0.02), a.lenk);
      a = halte(oben(dreh0 + W.lenkVollWinkel * 2, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': mehr als voll bleibt 1', naeher(a.lenk, 1, 0.001), a.lenk);
      a = halte(oben(dreh0 - W.lenkVollWinkel, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': voll links', naeher(a.lenk, -1, 0.02), a.lenk);
      // stufenlos: Mitte zwischen totem Bereich und Vollausschlag
      const halb = W.lenkTotWinkel + (W.lenkVollWinkel - W.lenkTotWinkel) / 2;
      a = halte(oben(dreh0 + halb, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': halber Einschlag rechts etwa 0,5', naeher(a.lenk, 0.5, 0.03), a.lenk);
      a = halte(oben(dreh0 - halb, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': halber Einschlag links etwa -0,5', naeher(a.lenk, -0.5, 0.03), a.lenk);
      a = halte(oben(dreh0 + W.lenkTotWinkel * 0.8, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': toter Bereich', a.lenk === 0, a.lenk);
      // Gas und Bremse nur beim Kippen
      a = halte(oben(dreh0, g.kipp + W.kippSchwelle + 3, lage), e, quelle, 0.6);
      pruefe(was + ': Oberkante weg = Gas', a.gas && !a.bremse, JSON.stringify(a));
      a = halte(oben(dreh0, g.kipp + (W.kippSchwelle + W.kippRueckkehr) / 2, lage), e, quelle, 0.6);
      pruefe(was + ': haelt Gas in der Haltezone', a.gas, JSON.stringify(a));
      a = halte(oben(dreh0, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': dazwischen rollt aus', !a.gas && !a.bremse, JSON.stringify(a));
      a = halte(oben(dreh0, g.kipp - W.kippSchwelle - 3, lage), e, quelle, 0.6);
      pruefe(was + ': Oberkante heran = Bremse', a.bremse && !a.gas, JSON.stringify(a));
      a = halte(oben(dreh0, g.kipp - (W.kippSchwelle + W.kippRueckkehr) / 2, lage), e, quelle, 0.6);
      pruefe(was + ': haelt Bremse in der Haltezone', a.bremse, JSON.stringify(a));
      a = halte(oben(dreh0, g.kipp, lage), e, quelle, 0.6);
      pruefe(was + ': wieder neutral', !a.gas && !a.bremse, JSON.stringify(a));
    });
  });
});
});

// --- 2. Lenkrichtung ausdruecklich: linke Seite hoch = rechts ---------------------------------
{
  // Querlage 90 (Oberkante links): "oben" im Geraet ist +x; linke Seite des Bildes = Geraet +y.
  // Linke Bildseite hoch heisst: die Schwerkraft zeigt mehr in Richtung Geraet +y.
  const e = umgebung({ winkel: 90 });
  halte({ x: 1, y: 0, z: 0.3 }, e, 'orient', 1.2, true);
  const a = halte({ x: Math.cos(20 * RAD), y: Math.sin(20 * RAD), z: 0.3 }, e, 'orient', 0.6);
  pruefe('Querlage 90: linke Seite hoch = rechts', a.lenk > 0.5, a.lenk);
  const e2 = umgebung({ winkel: 270 });
  halte({ x: -1, y: 0, z: 0.3 }, e2, 'orient', 1.2, true);
  const b = halte({ x: -Math.cos(20 * RAD), y: -Math.sin(20 * RAD), z: 0.3 }, e2, 'orient', 0.6);
  pruefe('Querlage 270: linke Seite hoch = rechts', b.lenk > 0.5, b.lenk);
}

// --- 3. Zittern und Verzoegerung --------------------------------------------------------------
STUFEN.forEach(stufe => {
  const e = umgebung({ winkel: 90, stufe });
  const W = e.Werte;
  halte(oben(0, 45, 90), e, 'orient', 1.2, true);
  // ruhige Hand mit Sensorrauschen von 0,5 Grad: das Lenken soll fast ruhig bleiben
  let max = 0, schritte = 0, vorzeichen = 0;
  for (let i = 0; i < 300; i++) {
    const a = halte(oben(0, 45, 90), e, 'orient', 1 / 60, false, 0.5);
    max = Math.max(max, Math.abs(a.lenk));
    if (a.gas || a.bremse) schritte++;
  }
  pruefe(stufe + ' Zittern: Lenkung bleibt unter 0,12 bei 0,5 Grad Rauschen', max < 0.12, max);
  pruefe(stufe + ' Zittern: kein Gas oder Bremse', schritte === 0, schritte);
  // Verzoegerung: Sprung um 10 Grad, in wie vielen Sekunden sind 80 Prozent des Endwerts erreicht?
  const ziel = Math.min(1, (10 - W.lenkTotWinkel) / (W.lenkVollWinkel - W.lenkTotWinkel));
  let t = null;
  for (let i = 0; i < 90; i++) {
    const a = halte(oben(10, 45, 90), e, 'orient', 1 / 60, false);
    if (t === null && a.lenk >= 0.8 * ziel) t = (i + 1) / 60;
  }
  pruefe(stufe + ' Verzoegerung: 80 Prozent nach hoechstens 0,2 s', t !== null && t <= 0.2, t);
  console.log('  Messwert ' + stufe + ': Sprung um 10 Grad, Ausschlag ' + ziel.toFixed(2) + ', 80 Prozent davon nach ' + (t === null ? '-' : (t * 1000).toFixed(0) + ' ms'));
  // langsames Drehen: folgt ohne Treppen
  const e2 = umgebung({ winkel: 90 });
  halte(oben(0, 45, 90), e2, 'orient', 1.2, true);
  let letzter = 0, rueck = 0;
  for (let g = 0; g <= 30; g += 0.25) {
    const a = halte(oben(g, 45, 90), e2, 'orient', 1 / 30);
    if (a.lenk < letzter - 1e-9) rueck++;
    letzter = a.lenk;
  }
  pruefe(stufe + ' Langsames Drehen: Lenkwert steigt gleichmaessig', rueck === 0, rueck);
  // Empfindlichkeit: 10 Grad Drehung lenken je Stufe mindestens so stark wie vorgegeben
  const mind = { ruhig: 0.4, normal: 0.65, flott: 0.95 }[stufe];
  const b = halte(oben(10, 45, 90), e, 'orient', 0.6);
  pruefe(stufe + ': 10 Grad lenken mindestens ' + mind, b.lenk >= mind, b.lenk);
});

// --- 4. Mitte-Knopf, Querlage wechseln, Hochformat, flach ----------------------------------------
{
  const e = umgebung({ winkel: 90 });
  const N = e.N, W = e.Werte;
  halte(oben(0, 45, 90), e, 'orient', 1.2, true);
  let a = halte(oben(15, 45, 90), e, 'orient', 0.6);
  pruefe('Mitte: vor dem Knopf lenkt es', a.lenk > 0.3, a.lenk);
  N.ausrichten();
  a = halte(oben(15, 45, 90), e, 'orient', 0.2);
  pruefe('Mitte: waehrend der Ruhezeit neutral', a.lenk === 0 && !a.gas, JSON.stringify(a));
  a = halte(oben(15, 45, 90), e, 'orient', 0.6);
  pruefe('Mitte: danach ist die Haltung die Mitte', a.lenk === 0, a.lenk);
  a = halte(oben(15 + 25, 45, 90), e, 'orient', 0.6);
  pruefe('Mitte: von dort wieder voll rechts', naeher(a.lenk, 1, 0.02), a.lenk);

  // Hochformat: pausiert, Nullstellung bleibt
  e.w.innerWidth = 820; e.w.innerHeight = 1180;
  a = halte(oben(0, 45, 90), e, 'orient', 0.4);
  pruefe('Hochformat: nichts wird ausgewertet', a.lenk === 0 && !a.gas && !a.bremse, JSON.stringify(a));
  e.w.innerWidth = 1180; e.w.innerHeight = 820;
  halte(oben(15, 45, 90), e, 'orient', 0.3);
  a = halte(oben(15 + 25, 45, 90), e, 'orient', 0.6);
  pruefe('Zurueck im gleichen Querformat: Mitte unveraendert', naeher(a.lenk, 1, 0.03), a.lenk);

  // andere Querlage: neu einstellen, dann geht es weiter
  a = halte(oben(5, 45, 270), e, 'orient', 0.3);
  pruefe('Andere Querlage: erst neutral (neu einstellen)', a.lenk === 0 && !a.gas, JSON.stringify(a));
  halte(oben(5, 45, 270), e, 'orient', W.ausrichtenSekunden + 0.2);
  a = halte(oben(5 + 25, 45, 270), e, 'orient', 0.6);
  pruefe('Andere Querlage: danach lenkt es richtig', naeher(a.lenk, 1, 0.03), a.lenk);
  a = halte(oben(5 - 25, 45, 270), e, 'orient', 0.6);
  pruefe('Andere Querlage: links', naeher(a.lenk, -1, 0.03), a.lenk);

  // fast flach: Lenken wird ausgeblendet, kein Springen
  const f = umgebung({ winkel: 90 });
  halte(oben(0, 80, 90), f, 'orient', 1.2, true);
  let maxFlach = 0;
  for (let i = 0; i < 120; i++) {
    const r = halte(oben(Math.random() * 360 - 180, 88.5, 90), f, 'orient', 1 / 60);
    maxFlach = Math.max(maxFlach, Math.abs(r.lenk));
  }
  pruefe('Fast flach: Lenken springt nicht', maxFlach < 0.05, maxFlach);

  // App-Wechsel: nach neuVerbinden wird die Haltung neu eingestellt
  const g = umgebung({ winkel: 90 });
  halte(oben(0, 45, 90), g, 'orient', 1.2, true);
  g.N.starten();
  pruefe('Lauscher sind eingehaengt', g.w.anzahl('deviceorientation') === 1 && g.w.anzahl('devicemotion') === 1);
  g.N.neuVerbinden();
  pruefe('Nach App-Wechsel nur je ein Lauscher', g.w.anzahl('deviceorientation') === 1 && g.w.anzahl('devicemotion') === 1);
  a = halte(oben(30, 10, 90), g, 'orient', 0.3);
  pruefe('Nach App-Wechsel: neutral beim Neueinstellen', a.lenk === 0 && !a.gas && !a.bremse, JSON.stringify(a));
  halte(oben(30, 10, 90), g, 'orient', 1);
  a = halte(oben(30 + 25, 10, 90), g, 'orient', 0.6);
  pruefe('Nach App-Wechsel: neue Mitte gilt', naeher(a.lenk, 1, 0.03), a.lenk);
}

// --- 4b. Querlage aus Fenstergroesse und Schwerkraft, nicht aus screen.orientation.angle ---------
{
  // Bildwinkel 0, 90, 180, 270 (iPad bei gesperrter Drehung meldet im Querformat 180), Fenster quer
  [0, 90, 180, 270].forEach(angle => {
    [90, 270].forEach(lage => {
      ['orient', 'ios'].forEach(quelle => {
        const e = umgebung({ winkel: angle, ua: quelle === 'ios' ? 'iPad' : 'Android' });
        const W = e.Werte;
        const was = 'Bildwinkel ' + angle + ', Querlage ' + lage + ', ' + quelle;
        halte(oben(0, 30, lage), e, quelle, 1.2, true);
        pruefe(was + ': Querlage aus Schwerkraft', e.N.messwerte().winkel === lage, e.N.messwerte().winkel);
        let a = halte(oben(0, 30, lage), e, quelle, 0.3);
        pruefe(was + ': Mitte neutral, nicht Hochformat', a.lenk === 0 && !a.gas && e.N.grund === '-', e.N.grund);
        a = halte(oben(W.lenkVollWinkel, 30, lage), e, quelle, 0.6);
        pruefe(was + ': rechts herum drehen lenkt rechts', naeher(a.lenk, 1, 0.02), a.lenk);
        a = halte(oben(-W.lenkVollWinkel, 30, lage), e, quelle, 0.6);
        pruefe(was + ': links herum drehen lenkt links', naeher(a.lenk, -1, 0.02), a.lenk);
        a = halte(oben(0, 30 + W.kippSchwelle + 3, lage), e, quelle, 0.6);
        pruefe(was + ': Oberkante weg gibt Gas', a.gas && !a.bremse, JSON.stringify(a));
        a = halte(oben(0, 30, lage), e, quelle, 0.6);
        a = halte(oben(0, 30 - W.kippSchwelle - 3, lage), e, quelle, 0.6);
        pruefe(was + ': Oberkante heran bremst', a.bremse && !a.gas, JSON.stringify(a));
      });
    });
    // Hochformat (Fenster hoch): nichts wird ausgewertet, egal was der Bildwinkel sagt
    const h = umgebung({ winkel: angle, hochformat: true });
    halte(oben(0, 30, 90), h, 'orient', 1.2, true);
    const r = halte(oben(20, 45, 90), h, 'orient', 0.5);
    pruefe('Bildwinkel ' + angle + ', Fenster hoch: Hochformat, neutral', r.lenk === 0 && !r.gas && h.N.grund === 'hochformat', h.N.grund);
  });
  // Querlage bleibt beim Lenken festgehalten (auch bei kraeftigem Drehen und Kippen)
  const e = umgebung({ winkel: 180 });
  halte(oben(0, 30, 270), e, 'orient', 1.2, true);
  let umgesprungen = false;
  for (let g = -40; g <= 40; g += 2) { halte(oben(g, 30 + g / 2, 270), e, 'orient', 1 / 30); if (e.N.messwerte().winkel !== 270) umgesprungen = true; }
  pruefe('Querlage springt beim Lenken nicht um', !umgesprungen);
  // Fast flach beim Start: Bildwinkel 90 oder 270 ist der Vorschlag, sonst Notbehelf 270; spaeter gilt die Schwerkraft
  const fl = umgebung({ winkel: 90 });
  halte(oben(0, 85, 90), fl, 'orient', 1.2, true);
  pruefe('Fast flach, Bildwinkel 90: Vorschlag 90', fl.N.messwerte().winkel === 90, fl.N.messwerte().winkel);
  const fn = umgebung({ winkel: 180 });
  halte(oben(0, 85, 90), fn, 'orient', 1.2, true);
  pruefe('Fast flach, Bildwinkel 180: Notbehelf 270', fn.N.messwerte().winkel === 270, fn.N.messwerte().winkel);
  fn.N.ausrichten();
  halte(oben(0, 30, 90), fn, 'orient', 1.2);
  pruefe('Danach (Mitte): Schwerkraft gewinnt', fn.N.messwerte().winkel === 90, fn.N.messwerte().winkel);
  // Gleiche Regel fuer "quer" wie im Spiel
  const q = umgebung({ winkel: 0 });
  pruefe('istQuer: Breite > Hoehe = quer', q.N.istQuer() === true);
  q.w.innerWidth = 800; q.w.innerHeight = 800;
  pruefe('istQuer: gleich = quer (wie spiel.js)', q.N.istQuer() === true);
  q.w.innerWidth = 700;
  pruefe('istQuer: Breite < Hoehe = nicht quer', q.N.istQuer() === false);
}

// --- 5. Vorzeichen der Bewegungssensoren (kein deviceorientation) ----------------------------------
{
  ['android', 'ios'].forEach(art => {
    const e = umgebung({ winkel: 90, ua: art === 'ios' ? 'iPhone' : 'Android' });
    halte(oben(0, 40, 90), e, art, 1.2, true);
    const a = halte(oben(20, 40 + 15, 90), e, art, 0.6);
    pruefe(art + ' (nur Bewegung): rechts und Gas erkannt', a.lenk > 0.5 && a.gas, JSON.stringify(a));
    pruefe(art + ' (nur Bewegung): Quelle ist "bewegung"', e.N.quelle === 'bewegung', e.N.quelle);
  });
  // iPad im Computer-Modus meldet sich als Mac, hat aber Beruehrung
  const e = umgebung({ plattform: 'MacIntel', beruehrung: 5, ua: 'Macintosh' });
  pruefe('iPad im Computer-Modus wird als iOS erkannt', e.N.istIOS() === true && e.N.istIPad() === true);
  const e2 = umgebung({ ua: 'iPhone' });
  pruefe('iPhone: kein iPad', e2.N.istIOS() === true && e2.N.istIPad() === false);
  const e3 = umgebung({ ua: 'Android' });
  pruefe('Android: kein iOS', e3.N.istIOS() === false && e3.N.istIPad() === false);
  // beide Quellen gleichzeitig: deviceorientation hat Vorrang, Vorzeichen wird abgeglichen
  const g = umgebung({ winkel: 90, ua: 'iPad' });
  g.N.starten();
  const u = oben(0, 40, 90);
  for (let i = 0; i < 10; i++) {
    g.w.__zeit += 16;
    const o = sende(u, 'orient'), m = sende(u, 'ios');
    g.w.senden(o.typ, o.ev); g.w.senden(m.typ, m.ev);
    g.N.aktualisiere(1 / 60);
  }
  pruefe('Beide Quellen: Quelle ist "orientierung"', g.N.quelle === 'orientierung', g.N.quelle);
}

// --- 6. Erlaubnis und fehlende Werte (mit echter Zeit) -----------------------------------------------
async function erlaubnisPruefungen() {
  const echt = () => Date.now();
  // iPad, abgelehnt
  let e = umgebung({ erlaubnis: 'denied' }); e.N.zeit = echt;
  let r = await e.N.anfragen();
  pruefe('Abgelehnt: ok ist false, Grund "abgelehnt"', r.ok === false && r.grund === 'abgelehnt', JSON.stringify(r));
  pruefe('Abgelehnt: keine Lauscher eingehaengt', e.w.anzahl('deviceorientation') === 0);
  // iPad, erlaubt, aber keine Werte
  e = umgebung({ erlaubnis: 'granted' }); e.N.zeit = echt;
  e.Werte.wartenSekunden = 0.4;
  const t0 = Date.now();
  r = await e.N.anfragen();
  pruefe('Erlaubt, aber keine Werte: Grund "keineWerte"', r.ok === false && r.grund === 'keineWerte', JSON.stringify(r));
  pruefe('Keine Werte: wartet etwa die eingestellte Zeit', Date.now() - t0 >= 380 && Date.now() - t0 < 900, Date.now() - t0);
  pruefe('Keine Werte: Lauscher wieder entfernt', e.w.anzahl('deviceorientation') === 0);
  // iPad, erlaubt, Werte kommen
  e = umgebung({ erlaubnis: 'granted' }); e.N.zeit = echt;
  const p = e.N.anfragen();
  setTimeout(() => e.w.senden('deviceorientation', { beta: 45, gamma: 3 }), 120);
  r = await p;
  pruefe('Erlaubt mit Werten: ok', r.ok === true, JSON.stringify(r));
  // iPad, Abfrage wirft Fehler (z. B. nicht direkt nach Beruehrung)
  e = umgebung({ erlaubnis: 'granted' }); e.N.zeit = echt;
  e.w.DeviceOrientationEvent.requestPermission = () => Promise.reject(new Error('NotAllowedError'));
  r = await e.N.anfragen();
  pruefe('Abfrage scheitert: Grund "abgelehnt"', r.ok === false && r.grund === 'abgelehnt', JSON.stringify(r));
  // Abfrage wirft sofort
  e = umgebung({ erlaubnis: 'granted' }); e.N.zeit = echt;
  e.w.DeviceOrientationEvent.requestPermission = () => { throw new Error('x'); };
  r = await e.N.anfragen();
  pruefe('Abfrage wirft: Grund "abgelehnt"', r.ok === false && r.grund === 'abgelehnt', JSON.stringify(r));
  // nur HTTP
  e = umgebung({ erlaubnis: 'granted', sicher: false }); e.N.zeit = echt;
  r = await e.N.anfragen();
  pruefe('Ohne HTTPS: Grund "unsicher"', r.ok === false && r.grund === 'unsicher', JSON.stringify(r));
  // Android ohne Erlaubnisabfrage, Werte kommen
  e = umgebung({}); e.N.zeit = echt;
  const q = e.N.anfragen();
  setTimeout(() => e.w.senden('deviceorientation', { beta: 40, gamma: 0 }), 80);
  r = await q;
  pruefe('Android: Werte kommen, ok', r.ok === true, JSON.stringify(r));
  // Sensorwert mit null (Geraet hat keinen Sensor)
  e = umgebung({}); e.N.zeit = echt; e.Werte.wartenSekunden = 0.3;
  const q2 = e.N.anfragen();
  e.w.senden('deviceorientation', { beta: null, gamma: null });
  e.w.senden('devicemotion', { accelerationIncludingGravity: { x: null, y: null, z: null } });
  r = await q2;
  pruefe('Nur leere Werte: "keineWerte"', r.ok === false && r.grund === 'keineWerte', JSON.stringify(r));

  // Ist die Neigung ueberhaupt moeglich?
  const antwort = (opt, vorher) => new Promise(res => {
    const x = umgebung(opt);
    x.w.setTimeout = setTimeout;
    x.N.pruefen(res);
    if (vorher) vorher(x);
  });
  pruefe('Pruefen: iPad ja', await antwort({ erlaubnis: 'prompt', ua: 'iPad' }) === true);
  pruefe('Pruefen: Computer ohne Beruehrung nein', await antwort({ beruehrung: 0 }) === false);
  pruefe('Pruefen: ohne Sensor-Schnittstelle nein', await antwort({ sensor: false }) === false);
  pruefe('Pruefen: ohne HTTPS nein', await antwort({ erlaubnis: 'prompt', sicher: false }) === false);
  pruefe('Pruefen: Android mit Werten ja', await antwort({}, x => setTimeout(() => x.w.senden('deviceorientation', { beta: 10, gamma: 2 }), 50)) === true);
  const t1 = Date.now();
  pruefe('Pruefen: Touch-Computer ohne Werte nein', await antwort({}) === false);
  pruefe('Pruefen: wartet hoechstens etwa 1,5 s', Date.now() - t1 < 2200, Date.now() - t1);
}

erlaubnisPruefungen().then(() => {
  console.log(fehler === 0 ? 'GESAMT: OK (' + gesamt + ' Pruefungen)' : 'GESAMT: ' + fehler + ' von ' + gesamt + ' Pruefungen FEHLGESCHLAGEN');
  process.exit(fehler === 0 ? 0 : 1);
});
