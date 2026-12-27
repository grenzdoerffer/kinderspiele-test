// Prüft die Regeln von Blechkrawall ohne Browser. Aufruf: node werkzeuge/blechkrawall-pruefen.js
// Muss "GESAMT: OK" melden.
'use strict';
const pfad = require('path'), dir = pfad.join(__dirname, '..', 'spiele', 'blechkrawall');
const BK = require(pfad.join(dir, 'daten.js'));
require(pfad.join(dir, 'teile.js'));
require(pfad.join(dir, 'posen.js'));
require(pfad.join(dir, 'gefahr.js'));
require(pfad.join(dir, 'spezial.js'));
require(pfad.join(dir, 'meta.js'));
require(pfad.join(dir, 'farbe.js'));
require(pfad.join(dir, 'logik.js'));
require(pfad.join(dir, 'ki.js'));
require(pfad.join(dir, 'kamera.js'));
require(pfad.join(dir, 'geschichte.js'));
const K = require('./blechkrawall-kaempfe.js');
const L = BK.Logik, W = BK.WERTE, dt = W.schritt;

let fehler = 0;
function sag(name, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); }

const ARTEN = Object.keys(BK.ROBOTER);
const paare = ARTEN.flatMap(a => ARTEN.map(b => [a, b]));      // auch gleich gegen gleich
const rob = a => BK.ROBOTER[a];

// Spiel mit frei gewählten Robotern und Abstand
function aufbau(a, b, abstand, x) {
  const s = L.neu(a, 'still');
  s.kaempfer[1] = L.neu(b, 'still').kaempfer[0];
  s.kaempfer[1].richtung = -1;
  s.kaempfer[0].x = (x || 0) - abstand / 2; s.kaempfer[1].x = (x || 0) + abstand / 2;
  lauf(s, 0.1);
  return s;
}
function lauf(s, sek, ein) { const n = Math.round(sek / dt); for (let i = 0; i < n; i++) { L.schritt(s, ein ? (typeof ein === 'function' ? ein(i) : ein) : null); if (ein && ein.drueck) ein.drueck.length = 0; } }
const typen = s => s.ereignisse.map(e => e.typ);

// Ein Angriff von Kämpfer i; liefert Ergebnis
function angriff(s, i, art, verteidiger) {
  const v = s.kaempfer[1 - i], akku = v.akku, x = v.x;
  L.starteAngriff(s, i, art, 0);
  let tTreffer = null, t = 0;
  const von = s.ereignisse.length;
  while (t < 1.2) {
    L.schritt(s, i === 1 ? verteidiger : null); t += dt;
    if (tTreffer === null && s.ereignisse.slice(von).some(e => e.typ === 'treffer' || e.typ === 'gedeckt')) tTreffer = s.kaempfer[i].t;
    if (tTreffer !== null) break;
  }
  return { schaden: akku - v.akku, t: tTreffer, weg: Math.abs(v.x - x), ereignisse: s.ereignisse.slice(von).map(e => e.typ) };
}

// ---- 1. Treffer nur in Reichweite ----
for (const [a, b] of paare) {
  const min = rob(a).breite + rob(b).breite, weiten = {};
  for (const art of ['schlag', 'tritt']) {
    let letzter = 0, luecke = false, verfehlt = false;
    for (let d = min; d <= 420; d += 2) {
      const r = angriff(aufbau(a, b, d), 0, art);
      if (r.schaden > 0) { if (verfehlt) luecke = true; letzter = d; } else verfehlt = true;
    }
    weiten[art] = letzter;
    sag(rob(a).name + ' ' + art + ': trifft aus der Nähe, daneben ab Abstand ' + (letzter + 2), letzter > min + 10 && letzter < 260 && !luecke, 'trifft von ' + min + ' bis ' + letzter);
    const fern = aufbau(a, b, letzter + 30);
    const r = angriff(fern, 0, art);
    lauf(fern, 0.5);
    sag(rob(a).name + ' ' + art + ': außer Reichweite kein Schaden, Klang "daneben"', r.schaden === 0 && typen(fern).includes('daneben'));
  }
  if (a + b === 'bokralle' || a + b === 'krallebo' || a === 'lux') sag(rob(a).name + ' gegen ' + rob(b).name + ': Tritt reicht weiter als Schlag', weiten.tritt > weiten.schlag, weiten.schlag + ' / ' + weiten.tritt);
}
sag('Kralle reicht deutlich weiter als Bo', angriff(aufbau('kralle', 'bo', 160), 0, 'schlag').schaden > 0 && angriff(aufbau('bo', 'kralle', 160), 0, 'schlag').schaden === 0);

// ---- 2. Treffermomente ----
for (const [a, b] of paare) for (const art of ['schlag', 'tritt']) {
  const r = angriff(aufbau(a, b, rob(a).breite + rob(b).breite + 20), 0, art);
  const soll = rob(a)[art].tHit, ok = r.t >= soll - 0.01 && r.t <= soll + 0.07;
  sag('Treffermoment ' + rob(a).name + ' ' + art, ok, r.t.toFixed(3) + ' s nach dem Tippen');
}
sag('Tritt dauert länger und ist härter', ARTEN.every(a => rob(a).tritt.tEnde > rob(a).schlag.tEnde && rob(a).tritt.schaden > rob(a).schlag.schaden));
sag('Schaden wie vorgegeben: Bo 6 und 8, Kralle 12 und 15', rob('bo').schlag.schaden === 6 && rob('bo').tritt.schaden === 8 && rob('kralle').schlag.schaden === 12 && rob('kralle').tritt.schaden === 15);

// Reaktion schon im ersten Rechenschritt nach dem Tippen
for (const k of ['schlag', 'tritt', 'sprung']) {
  const s = L.neu('bo', 'still'); lauf(s, 0.2);
  const alt = JSON.stringify([s.kaempfer[0].pose, s.kaempfer[0].y]);
  L.takt(s, 1 / 60, { drueck: [k] });
  sag('Sichtbare Reaktion im nächsten Bild: ' + k, JSON.stringify([s.kaempfer[0].pose, s.kaempfer[0].y]) !== alt);
}

// ---- 3. Decken ----
for (const [a, b] of paare) for (const art of ['schlag', 'tritt']) {
  const d = rob(a).breite + rob(b).breite + 30;
  const offen = angriff(aufbau(a, b, d), 0, art).schaden;
  // Kämpfer 1 steht rechts: "rechts" = weg vom Gegner
  const s = aufbau(b, a, d); const x0 = s.kaempfer[0].x;
  // Spieler (0) deckt mit "links", Gegner (1) greift an
  L.starteAngriff(s, 1, art, 0);
  const akku = s.kaempfer[0].akku; let bewegt = 0, gedeckt = false, t = 0;
  while (t < 0.75) { L.schritt(s, { links: true }); t += dt; if (s.ereignisse.some(e => e.typ === 'gedeckt')) { gedeckt = true; break; } bewegt = Math.max(bewegt, Math.abs(s.kaempfer[0].x - x0)); }
  const schaden = akku - s.kaempfer[0].akku;
  sag(rob(b).name + ' deckt ' + art + ' von ' + rob(a).name + ': höchstens ein Fünftel, bleibt stehen', gedeckt && schaden <= offen / 5 + 1e-9 && schaden >= 0 && bewegt < 0.5 && s.kaempfer[0].aktion === 'deckstarre', schaden.toFixed(2) + ' statt ' + offen + ', bewegt ' + bewegt.toFixed(2));
}
{
  const s = aufbau('bo', 'kralle', 400); const x0 = s.kaempfer[0].x;
  L.starteAngriff(s, 1, 'schlag', 0); lauf(s, 0.2, { links: true });
  sag('Außer Reichweite deckt man nicht, sondern läuft rückwärts', !s.kaempfer[0].decken && s.kaempfer[0].x < x0 - 20);
}
{
  const s = aufbau('bo', 'kralle', 130); const x0 = s.kaempfer[0].x; lauf(s, 0.2, { links: true });
  sag('Ohne Angriff des Gegners: weg laufen ist einfach laufen', !s.kaempfer[0].decken && s.kaempfer[0].x < x0 - 20);
}

// ---- 4. Ducken ----
for (const [a, b] of paare) {
  const min = rob(a).breite + rob(b).breite;
  // Der Verteidiger ist der Spieler (er hält "Ducken"), der Angreifer steht rechts
  let schlagTrifft = 0, trittFehlt = [];
  for (let d = min; d <= min + 170; d += 2) {
    for (const art of ['schlag', 'tritt']) {
      const messen = duck => {
        const s = aufbau(b, a, d); const ein = duck ? { runter: true } : {};
        lauf(s, 0.2, ein); const akku = s.kaempfer[0].akku;
        L.starteAngriff(s, 1, art, 0); lauf(s, 0.6, ein);
        return akku - s.kaempfer[0].akku;
      };
      const stehend = messen(false), geduckt = messen(true);
      if (art === 'schlag' && geduckt > 0) schlagTrifft++;
      if (art === 'tritt' && stehend > 0 && !geduckt) trittFehlt.push(d);
    }
  }
  sag('Ducken (' + rob(a).name + ' gegen ' + rob(b).name + '): Schlag geht vorbei', schlagTrifft === 0, schlagTrifft + ' Treffer');
  sag('Ducken (' + rob(a).name + ' gegen ' + rob(b).name + '): Tritt trifft trotzdem', trittFehlt.length === 0, 'Fehlschläge bei Abstand ' + (trittFehlt.join(' ') || 'keine'));
}
for (const [a, b] of paare) {
  // echtes Ducken mit Knopf, Gegner greift an
  const d = rob(a).breite + rob(b).breite + 30;
  for (const art of ['schlag', 'tritt']) {
    const s = aufbau(b, a, d); lauf(s, 0.2, { runter: true });
    const akku = s.kaempfer[0].akku; L.starteAngriff(s, 1, art, 0); lauf(s, 0.6, { runter: true });
    const weg = akku - s.kaempfer[0].akku;
    sag('Knopf Ducken: ' + rob(b).name + ' gegen ' + art + ' von ' + rob(a).name, art === 'schlag' ? weg === 0 : weg > 0, weg + ' Schaden');
  }
}

// ---- 5. Treffer bis zum leeren Akku ----
for (const [a, b] of paare) for (const folge of [['schlag'], ['tritt'], ['schlag', 'tritt']]) {
  const s = aufbau(a, b, 120);
  let n = 0;
  while (s.kaempfer[1].akku > 0 && n < 30) {
    lauf(s, 0.7);
    const halb = (rob(a).breite + rob(b).breite + 14) / 2;
    s.kaempfer[0].x = -halb; s.kaempfer[1].x = halb;
    for (const f of s.kaempfer) { f.schutz = 0; f.schub = 0; f.folge = 0; }
    if (angriff(s, 0, folge[n % folge.length]).schaden > 0) n++; else break;
  }
  const soll = Math.ceil(100 / (folge.reduce((s, x) => s + rob(a)[x].schaden, 0) / folge.length * (rob(b).panzer || 1)));
  sag(rob(a).name + ' leert Akku von ' + rob(b).name + ' mit ' + folge.join('+'), Math.abs(n - soll) <= 1, n + ' Treffer');
}
{
  const s = aufbau('kralle', 'bo', 130); s.kaempfer[1].akku = 1; angriff(s, 0, 'schlag'); lauf(s, 1);
  sag('Leerer Akku: Verlierer setzt sich hin', s.kaempfer[1].aktion === 'sitzen' && typen(s).includes('leer'));
  lauf(s, W.sitzPause + W.aufstehen + 0.2);
  sag('Nach kurzer Pause volle Akkus und weiter', s.kaempfer[1].aktion === 'frei' && s.kaempfer[1].akku === 100 && s.kaempfer[0].akku === 100);
}

// ---- 5b. "Hoch" halten (Daumen bleibt auf dem Steuerkreuz) und Sprungangriffe ----
for (const a of ARTEN) {
  const zaehl = (s, typ) => s.ereignisse.filter(e => e.typ === typ && e.wer === 0).length;
  const halte = (mehr) => Object.assign({ links: false, rechts: false, hoch: true, runter: false, drueck: [] }, mehr);
  const geh = (s, e) => { L.schritt(s, e); e.drueck.length = 0; };
  let s = aufbau(a, 'bo', 700), e = halte(), boden = 0, laengst = 0;
  for (let i = 0; i < 4 / dt; i++) { geh(s, e); boden = s.kaempfer[0].y <= 0 ? boden + 1 : 0; laengst = Math.max(laengst, boden); }
  sag(rob(a).name + ': gehalten springt er immer wieder, sofort nach der Landung', zaehl(s, 'sprung') >= 5 && laengst <= 2, zaehl(s, 'sprung') + ' Sprünge, höchstens ' + laengst + ' Schritte am Boden');
  e.hoch = false; lauf(s, 1.2); const n = zaehl(s, 'sprung'); for (let i = 0; i < 1 / dt; i++) geh(s, e);
  sag(rob(a).name + ': losgelassen bleibt er stehen', zaehl(s, 'sprung') === n && s.kaempfer[0].y === 0);
  // nach eigenem Schlag am Boden, nach einem Treffer
  s = aufbau(a, 'bo', 700); L.starteAngriff(s, 0, 'schlag', 0); e = halte(); const dauer = s.kaempfer[0].tEnde;
  let t = 0; while (s.kaempfer[0].y <= 0 && t < 3) { geh(s, e); t += dt; }
  s = aufbau(a, 'bo', 700); const f = s.kaempfer[0]; f.aktion = 'getroffen'; f.t = 0; f.benommen = 0.3; let u = 0; while (f.y <= 0 && u < 3) { geh(s, e); u += dt; }
  sag(rob(a).name + ': springt gehalten gleich nach eigenem Schlag und nach einem Treffer', Math.abs(t - dauer) < 4 * dt && Math.abs(u - 0.3) < 4 * dt, t.toFixed(2) + ' s, ' + u.toFixed(2) + ' s');
  // Schlag und Tritt in jedem Augenblick eines Sprungs, dazu gleichzeitig und kurz vor "hoch"
  let fehlt = [];
  const flug = 2 * rob(a).sprung / W.schwerkraft;
  for (const art of ['schlag', 'tritt']) {
    for (let v = 0; v < flug - 0.03; v += 0.02) {
      s = aufbau(a, 'bo', 700); e = halte(); let da = false;
      for (let z = 0; z < flug + 0.05; z += dt) { if (z >= v && !da) { e.drueck.push(art); da = true; } geh(s, e); if (s.kaempfer[0].aktion === art) break; }
      if (s.kaempfer[0].aktion !== art || s.kaempfer[0].y <= 0) fehlt.push(art + ' ' + v.toFixed(2));
    }
    for (const vor of [0, 0.03, 0.06]) {
      s = aufbau(a, 'bo', 700); e = halte({ hoch: false, drueck: [art] });
      for (let z = 0; z < vor; z += dt) geh(s, e);
      e.hoch = true; e.drueck.push('sprung'); geh(s, e); geh(s, e);
      if (s.kaempfer[0].aktion !== art || s.kaempfer[0].y <= 0) fehlt.push(art + ' ' + vor + ' vor dem Sprung');
    }
    // während des kurzen Stillstands nach einem Treffer gedrückt
    s = aufbau(a, 'bo', 700); e = halte(); for (let i = 0; i < 6; i++) geh(s, e);
    s.still = 0.08; e.drueck.push(art); for (let i = 0; i < 0.1 / dt + 3; i++) geh(s, e);
    if (s.kaempfer[0].aktion !== art) fehlt.push(art + ' im Stillstand');
  }
  sag(rob(a).name + ': Schlag und Tritt zählen im ganzen Sprung, beim Absprung und kurz davor', !fehlt.length, fehlt.join(', '));
}

// ---- 5b2. Spezial während eines Angriffs gedrückt, danach schnell weiter getippt: Er kommt trotzdem ----
{
  const schlecht = []; let faelle = 0;
  for (const a of Object.keys(BK.ROBOTER)) for (const w of [0, 1]) for (const art of ['schlag', 'tritt']) for (const pause of [3, 6, 9, 14]) {
    const s = L.neuDuell(a, a, 7, null); s.phase = 'kampf'; s.gefahr = null;
    const f = s.kaempfer[w]; s.kaempfer[0].x = -300; s.kaempfer[1].x = 300; f.funken = W.funkenVoll;
    let kam = false; faelle++;
    for (let n = 0; n < 180; n++) {
      const e = { links: false, rechts: false, hoch: false, runter: false, drueck: [] }, leer = { links: false, rechts: false, hoch: false, runter: false, drueck: [] };
      if (n % pause === 0) e.drueck.push(art);
      if (n === 4) e.drueck.push('spezial');
      L.schritt(s, w ? leer : e, w ? e : leer); s.ereignisse.length = 0;
      if (f.aktion === 'spezial') kam = true;
    }
    if (!kam) schlecht.push([a, w, art, pause].join(' '));
  }
  sag('Spezial geht beim schnellen Weitertippen nicht verloren (' + faelle + ' Fälle)', !schlecht.length, schlecht.slice(0, 5).join(', '));
}

// ---- 5b3. Tritt aus dem Ducken: bleibt unten, trifft Stehende, geht unter Springenden durch ----
{
  const schlecht = []; let faelle = 0;
  for (const a of Object.keys(BK.ROBOTER)) for (const b of Object.keys(BK.ROBOTER)) for (const w of [0, 1]) for (const luft of [false, true]) {
    const s = L.neuDuell(w ? b : a, w ? a : b, 7, null); s.phase = 'kampf'; s.gefahr = null; faelle++;
    const f = s.kaempfer[w], g = s.kaempfer[1 - w], d = (rob(a).breite + rob(b).breite) / 2 + 6; f.x = w ? d : -d; g.x = -f.x;
    let unten = true, getroffen = false;
    for (let n = 0; n < 1.8 / dt; n++) {
      const e = { links: false, rechts: false, hoch: false, runter: true, drueck: n === 5 ? ['tritt'] : [] }, leer = { links: false, rechts: false, hoch: false, runter: false, drueck: [] };
      if (luft) { g.y = 120; g.vy = 0; }
      L.schritt(s, w ? leer : e, w ? e : leer);
      if (f.aktion === 'tritt' && !f.duckt) unten = false;
      if (s.ereignisse.some(q => q.typ === 'treffer' && q.wer === w)) getroffen = true;
      s.ereignisse.length = 0;
    }
    if (!unten || getroffen === luft || !f.duckt || f.aktion !== 'frei') schlecht.push([a, b, w, luft ? 'Luft' : 'Boden', unten, getroffen, f.duckt].join(' '));
  }
  sag('Tritt aus dem Ducken: bleibt unten, trifft Stehende, nicht Springende (' + faelle + ' Fälle)', !schlecht.length, schlecht.slice(0, 5).join(', '));
}

// ---- 5b4. Der Computer wehrt Sprungangriffe ab: auf Leicht nie, auf Mittel manchmal, auf Schwer öfter ----
{
  const quote = {};
  for (const st of ['mittel', 'schwer', 'meister']) {
    let ko = 0, sp = 0;
    for (const a of Object.keys(BK.ROBOTER)) for (const b of Object.keys(BK.ROBOTER)) {
      const s = L.neuKampf(a, st, 77 + a.length * 31 + b.length, null, 'dock', b); s.ki[0] = null; let n = 0;
      for (let i = 0; i < 90 / dt && s.phase !== 'fertig'; i++) {
        const f = s.kaempfer[0], g = s.kaempfer[1], e = { links: g.x < f.x, rechts: g.x >= f.x, hoch: true, runter: false, drueck: n++ % 22 === 0 ? ['tritt'] : [] };
        L.schritt(s, e); for (const q of s.ereignisse) { if (q.typ === 'konter' && q.wer === 1) ko++; if (q.typ === 'sprung' && q.wer === 0) sp++; } s.ereignisse.length = 0;
      }
    }
    quote[st] = ko / sp;
  }
  sag('Computer wehrt Sprungangriffe ab: Leicht nie, Mittel manchmal, Schwer öfter', quote.mittel === 0 && quote.schwer > 0.05 && quote.meister > quote.schwer && quote.meister < 0.6,
    Object.keys(quote).map(k => k + ' ' + Math.round(quote[k] * 100) + ' %').join(', '));
}

// ---- 5c. Sprungangriffe abwehren ----
// w (0 oder 1) wird von einem Sprung mit Tritt getroffen und drückt "art" so viele Sekunden vor dem Treffer (null: gar nicht)
function ansprung(a, b, w, stufe, vor, art, tTreffer, mehr) {
  const s = L.neuDuell(w ? b : a, w ? a : b, 7, null);
  if (stufe !== 'duell') { s.duell = false; s.stufe = stufe; if (w) throw new Error('nur links'); }
  s.phase = 'kampf'; s.gefahr = null;
  const v = s.kaempfer[w], j = s.kaempfer[1 - w], zu = w ? 'rechts' : 'links';
  const flug = 2 * rob(b).sprung / W.schwerkraft, d = Math.min(rob(b).tritt.reichweite * 0.8, rob(a).breite + rob(b).breite + 40);
  v.x = w ? d / 2 : -d / 2; j.x = -v.x; s.zeit = 5;
  const leer = () => ({ links: false, rechts: false, hoch: false, runter: false, drueck: [] });
  const r = { t: null, konter: 0, akku: 100, zurueck: 0, wehrAb: false };
  for (let t = 0, n = 0; t < 1.6; t += dt, n++) {
    const e = leer(), g = leer();
    if (n === 0) g.drueck.push('sprung');
    if (n === Math.max(1, Math.round((flug - rob(b).tritt.tHit - 0.05) / dt))) g.drueck.push('tritt');
    if (art && n === Math.round((tTreffer - vor) / dt)) e.drueck.push(art);
    if (mehr) mehr(e, t);
    const x = Math.abs(j.x - v.x);
    L.schritt(s, w ? g : e, w ? e : g);
    for (const q of s.ereignisse) { if (q.typ === 'treffer' && q.wer === 1 - w && r.t === null) r.t = t; if (q.typ === 'konter') { r.konter++; r.von = x; } }
    s.ereignisse.length = 0;
    if (r.konter) r.zurueck = Math.max(r.zurueck, Math.abs(j.x - v.x) - r.von);
    r.akku = Math.min(r.akku, v.akku);
  }
  r.er = j.akku;
  return r;
}
{
  const schlecht = [], gleich = [], fest = {}; let faelle = 0;
  for (const [a, b] of paare) {
    const ohne = ansprung(a, b, 0, 'mittel');
    if (ohne.t === null) { schlecht.push(a + ' ' + b + ' Sprung trifft nicht'); continue; }
    for (const stufe of ['mittel', 'schwer', 'meister', 'duell']) for (const art of ['schlag', 'tritt']) {
      const weit = BK.KONTER.fenster[stufe] + rob(a)[art].tHit / 2;
      for (const vor of [0.03, 0.08, 0.14, weit - 0.04]) {
        if (ohne.t - vor < 0.03) continue;
        const r = ansprung(a, b, 0, stufe, vor, art, ohne.t);
        if (r.t !== null && r.t - (ohne.t - vor) > weit) continue;      // das Ausholen lehnt den Körper zurück, der Treffer kam erst nach dem Zeitfenster
        faelle++;
        if (r.akku < 100 || r.er >= 100 || (r.konter ? r.zurueck < 25 : r.t !== null)) /* ohne Konter: getroffen, bevor er angriff */ schlecht.push([a, b, stufe, art, vor.toFixed(2), JSON.stringify(r)].join(' '));
        if (stufe === 'duell') { const q = ansprung(a, b, 1, stufe, vor, art, ohne.t); if (JSON.stringify([q.konter, q.akku, q.er, Math.round(q.zurueck)]) !== JSON.stringify([r.konter, r.akku, r.er, Math.round(r.zurueck)])) gleich.push(a + ' ' + b + ' ' + vor); }
      }
    }
    // blind hämmern: höchstens so gut wie bisher, also kein Freibrief
    for (const stufe of ['mittel', 'meister']) for (let v = 0; v < 6; v++) {
      const r = ansprung(a, b, 0, stufe, 0, null, 0, (e, t) => { if (Math.round((t + v * 0.03) / dt) % Math.round(0.18 / dt) === 0) e.drueck.push('schlag'); });
      fest[stufe] = fest[stufe] || [0, 0]; fest[stufe][0]++; if (r.akku < 100) fest[stufe][1]++;
    }
  }
  sag('Sprungangriff mit schnellem Schlag oder Tritt abgewehrt: kein Schaden, der Springer verliert Akku und fliegt zurück', !schlecht.length, faelle + ' Fälle' + (schlecht.length ? ', ' + schlecht.length + ' falsch: ' + schlecht.slice(0, 5).join(' | ') : ''));
  sag('Abwehren zu zweit: links und rechts genau gleich', !gleich.length, gleich.slice(0, 5).join(' | '));
  console.log('       Blindes Hämmern, trotzdem getroffen: Leicht ' + fest.mittel[1] + ' von ' + fest.mittel[0] + ', Schwer ' + fest.meister[1] + ' von ' + fest.meister[0]);
  const F = BK.KONTER.fenster; sag('Zeitfenster: Leicht am größten, Schwer am kleinsten', F.mittel > F.schwer && F.schwer > F.meister && F.meister > 0.1);
  // Beide springen und greifen zugleich an: beide prallen zurück, ohne Schaden
  const s = L.neuDuell('bo', 'bo', 7, null); s.phase = 'kampf'; s.gefahr = null; s.zeit = 5; s.kaempfer[0].x = -45; s.kaempfer[1].x = 45; let k = 0;
  for (let n = 0; n < 100; n++) { const e = () => ({ drueck: n === 0 ? ['sprung'] : n === 6 ? ['tritt'] : [] }); L.schritt(s, e(), e()); k += s.ereignisse.filter(q => q.typ === 'konter').length; s.ereignisse.length = 0; }
  sag('Beide zugleich: beide fliegen gleich weit zurück, ohne Schaden', k === 2 && s.kaempfer[0].akku === 100 && s.kaempfer[1].akku === 100 && Math.abs(s.kaempfer[0].x + s.kaempfer[1].x) < 1e-9 && s.kaempfer[1].x > 70, k + ' ' + s.kaempfer.map(f => f.akku + ' bei ' + f.x.toFixed(0)).join(', '));
}

// ---- 6. Kein endloses Festhalten ----
for (const [a, b] of paare) for (const art of ['schlag', 'tritt']) for (const ort of [0, 400, -400]) {
  const d = rob(a).breite + rob(b).breite + 10;
  const s = aufbau(a, b, d, ort === 0 ? 0 : ort > 0 ? 450 - rob(b).breite - d / 2 : -450 + rob(a).breite + d / 2);
  let maxFolge = 0, folge = 0, frei = false, treffer = 0;
  for (let i = 0; i < 6 / dt; i++) {
    const f = s.kaempfer[0], v = s.kaempfer[1];
    // Angreifer drückt ununterbrochen und läuft nach
    const nah = v.x - f.x < Math.max(rob(a)[art].reichweite - 14, rob(a).breite + rob(b).breite + 6);
    const ein = { rechts: !nah, drueck: nah && i % 6 === 0 ? [art] : [] };
    const n = s.ereignisse.length;
    L.schritt(s, ein);
    for (const e of s.ereignisse.slice(n)) { if (e.typ === 'treffer') { folge++; treffer++; maxFolge = Math.max(maxFolge, folge); } if (e.typ === 'weg') { folge = 0; frei = true; } }
    if (v.aktion === 'frei' && v.schutz <= 0 && L.restZeit(v) === 0 && f.aktion === 'frei' && folge > 0 && v.folgeAlter > W.folgeZeit) folge = 0;
  }
  sag(rob(a).name + ' ' + art + ' Dauerfeuer ' + (ort === 0 ? 'in der Mitte' : ort > 0 ? 'an der rechten Wand' : 'an der linken Wand') + ': höchstens ' + rob(a).folgeMax + ' in Folge', maxFolge <= rob(a).folgeMax && treffer >= (rob(a)[art].tEnde > 1 ? 3 : 4), 'höchstens ' + maxFolge + ', gesamt ' + treffer);
}
for (const [a, b] of paare) {
  // Nach dem dritten Treffer kann der Getroffene wirklich handeln (decken/ schlagen)
  const s = aufbau(b, a, rob(a).breite + rob(b).breite + 10);
  let handelt = false;
  for (let k = 0; k < rob(a).folgeMax; k++) { s.kaempfer[0].x = -60; s.kaempfer[1].x = 60; s.kaempfer[0].schutz = 0; L.starteAngriff(s, 1, 'schlag', 0); for (let t = 0; t < 0.9; t += dt) { L.schritt(s, null); } }
  lauf(s, 0.2);
  const abstand = s.kaempfer[1].x - s.kaempfer[0].x;
  L.schritt(s, { drueck: ['schlag'] }); handelt = s.kaempfer[0].aktion === 'schlag';
  sag(rob(b).name + ' nach einer vollen Trefferfolge weit weg und handlungsfähig', handelt && abstand > rob(a).tritt.reichweite, 'Abstand ' + abstand.toFixed(0));
}

// ---- 7. Arena und Durchlaufen (wilde Eingaben) ----
for (const art of ARTEN) for (const geg of ['still', 'langsam', 'schnell']) {
  const s = L.neu(art, geg, 7);
  let z = 99, raus = 0, durch = 0, kaputt = 0;
  const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  let ein = {};
  for (let i = 0; i < 120 / dt; i++) {
    if (i % 24 === 0) { ein = { links: r() < 0.3, rechts: r() < 0.45, runter: r() < 0.12, drueck: [] }; const k = r(); if (k < 0.2) ein.drueck.push('schlag'); else if (k < 0.35) ein.drueck.push('tritt'); else if (k < 0.45) ein.drueck.push('sprung'); }
    L.schritt(s, ein); ein.drueck.length = 0; s.ereignisse.length = 0;
    const a = s.kaempfer[0], b = s.kaempfer[1], ra = rob(a.art).breite, rb = rob(b.art).breite;
    if (a.x < -450 + ra - 0.01 || b.x > 450 - rb + 0.01 || a.x > 450 - ra || b.x < -450 + rb) raus++;
    if (b.x - a.x < ra + rb - 0.01) durch++;
    if (![a.x, a.y, b.x, b.y, a.akku, b.akku, a.pose.hy, a.pose.vH.x].every(Number.isFinite)) kaputt++;
  }
  sag(rob(art).name + ' gegen "' + BK.GEGNER[geg].name + '": 2 Minuten wild, niemand raus oder durch den anderen', !raus && !durch && !kaputt, 'raus ' + raus + ', durch ' + durch + ', ungültig ' + kaputt);
}

for (const art of ARTEN) {
  const s = L.neu(art, 'still'); const f = s.kaempfer[0]; s.kaempfer[1].x = 400; lauf(s, 0.3, { rechts: true });
  const x = f.x; L.schritt(s, { rechts: true, drueck: ['schlag'] }); lauf(s, 0.2, { rechts: true });
  sag(rob(art).name + ': Laufen und Schlagen gehen gleichzeitig', f.aktion === 'schlag' && f.x > x + 10, 'weiter um ' + (f.x - x).toFixed(0));
}

// ---- 8. Puffer ----
for (const art of ARTEN) {
  const ende = rob(art).schlag.tEnde;
  const probe = vorEnde => {
    const s = L.neu(art, 'still'); lauf(s, 0.1);
    L.schritt(s, { drueck: ['schlag'] });
    lauf(s, ende - vorEnde - dt);
    L.schritt(s, { drueck: ['tritt'] });
    lauf(s, vorEnde + 0.05);
    return s.kaempfer[0].aktion;
  };
  sag(rob(art).name + ': Knopf 0,12 s vor Ende wird danach ausgeführt', probe(0.12) === 'tritt', probe(0.12));
  sag(rob(art).name + ': Knopf 0,25 s vor Ende verfällt', ende <= 0.3 ? probe(0.25) !== 'tritt' : probe(0.25) === 'frei' || probe(0.25) === 'schlag', probe(0.25));
}

// ---- 9. Gleiches Ergebnis bei 60 und 120 Bildern ----
for (const art of ARTEN) for (const geg of ['langsam', 'schnell']) {
  const lauf60 = hz => {
    const s = L.neu(art, geg, 4242);
    for (let b = 0; b < 60 * hz; b++) {
      const sek = Math.floor(b / hz * 4) / 4, ersteZeit = b % (hz / 4) === 0;
      const k = Math.floor(sek * 4) % 11;
      const ein = { rechts: k < 4, links: k === 7 || k === 8, runter: k === 9, drueck: ersteZeit ? (k === 2 || k === 5 ? ['schlag'] : k === 3 ? ['tritt'] : k === 10 ? ['sprung'] : []) : [] };
      L.takt(s, 1 / hz, ein);
    }
    return JSON.stringify(s.kaempfer.map(f => [f.x, f.y, f.akku, f.aktion, f.t, f.phase])) + s.zeit.toFixed(6) + '#' + s.ereignisse.filter(e => e.typ === 'treffer' || e.typ === 'gedeckt').length;
  };
  const a = lauf60(60), b = lauf60(120);
  sag('60 und 120 Bilder/s gleich: ' + rob(art).name + ', ' + BK.GEGNER[geg].name, a === b, 'Treffer ' + a.split('#')[1] + (a === b ? '' : ' / ' + b.split('#')[1]));
}

// ---- 10. Übungsgegner ----
{
  const zeiten = geg => { const s = L.neu('bo', geg, 5); const t = []; for (let i = 0; i < 60 / dt; i++) { L.schritt(s, null); for (const e of s.ereignisse) if (e.typ === 'schlag' || e.typ === 'tritt') t.push(s.zeit); s.ereignisse.length = 0; } return t; };
  sag('Steht still: greift nie an', zeiten('still').length === 0);
  const l = zeiten('langsam'), abst = l.slice(1).map((t, i) => t - l[i]);
  sag('Schlägt langsam: alle 2 bis 3 Sekunden', abst.length > 10 && Math.min(...abst) >= 2 - dt && Math.max(...abst) <= 3 + 2 * dt, Math.min(...abst).toFixed(1) + ' bis ' + Math.max(...abst).toFixed(1) + ' s');
  const sn = zeiten('schnell');
  sag('Schlägt schnell: öfter als langsam', sn.length > l.length * 1.6, sn.length + ' gegen ' + l.length + ' in 60 s');
  const s = L.neu('bo', 'langsam', 5); while (!s.kaempfer[1].tHit) L.schritt(s, null);
  sag('Langsamer Gegner holt gut sichtbar aus', s.kaempfer[1].tHit >= 0.55, s.kaempfer[1].tHit + ' s');
}

// ---- 11. Laufen: Füße rutschen nicht ----
for (const art of ARTEN) for (const richtung of ['rechts', 'links']) {
  const s = L.neu(art, 'still'); const f = s.kaempfer[0]; lauf(s, 0.3); if (richtung === 'links') f.x = 0;
  s.kaempfer[1].x = 400; lauf(s, 0.25, { [richtung]: true });
  let max = 0, alt = null, n = 0;
  for (let i = 0; i < 0.9 / dt; i++) {
    L.schritt(s, { [richtung]: true });
    const p = [f.pose.vF, f.pose.hF].map(q => ({ x: f.x + q.x, boden: q.y <= rob(art).fuss * 0.5 + 0.01 }));
    if (alt) p.forEach((q, k) => { if (q.boden && alt[k].boden) { max = Math.max(max, Math.abs(q.x - alt[k].x)); n++; } });
    alt = p;
  }
  sag(rob(art).name + ' läuft ' + richtung + ': Fuß am Boden rutscht nicht', max < 0.3 && n > 40, 'größte Bewegung ' + max.toFixed(3));
}

// ---- 12. Runden ----
const kampf = (art, stufe, saat) => L.neuKampf(art || 'bo', stufe || 'mittel', saat || 3);
const ohneGegner = s => { s.ki = [null, null]; return s; };
const zuKampf = s => { lauf(s, W.zaehlen + 0.05); return s; };
// Runde über die Zeit beenden, mit vorgegebenen Akkus und Treffern
function zeitAus(s, akku0, akku1, t0, t1) {
  if (s.phase === 'bereit') zuKampf(s);
  s.kaempfer[0].akku = akku0; s.kaempfer[1].akku = akku1; s.treffer = [t0 || 0, t1 || 0]; s.zeitRest = dt;
  L.schritt(s, null);
}
{
  const s = ohneGegner(kampf());
  const x = s.kaempfer[0].x; lauf(s, 0.5, { rechts: true, drueck: ['schlag'] });
  sag('Vor der Runde wird gezählt, Eingaben wirken noch nicht', s.phase === 'bereit' && s.kaempfer[0].x === x && s.kaempfer[0].aktion === 'frei');
  lauf(s, W.zaehlen);
  sag('Gezählt wird 3, 2, 1, Los', s.ereignisse.filter(e => e.typ === 'zaehl').map(e => e.zahl).join() === '3,2,1' && typen(s).includes('los') && s.phase === 'kampf');
  const z = s.zeitRest; lauf(s, 2);
  sag('Die Runde dauert 60 Sekunden', W.rundenZeit === 60 && Math.abs(z - s.zeitRest - 2) < 0.02);
}
{
  const s = ohneGegner(kampf()); zuKampf(s); lauf(s, 60.1);
  sag('Ohne Treffer läuft die Zeit ab und die Runde endet', s.phase !== 'kampf' && s.zeitRest < 1e-6);
}
for (const [a0, a1, w] of [[80, 40, 0], [30, 70, 1]]) {
  const s = ohneGegner(kampf()); zeitAus(s, a0, a1);
  sag('Zeit um: der vollere Akku gewinnt (' + a0 + ' gegen ' + a1 + ')', s.rundenSieger === w && s.punkte[w] === 1);
}
for (const [t0, t1, w] of [[3, 5, 1], [5, 3, 0], [4, 4, 0]]) {
  const s = ohneGegner(kampf()); zeitAus(s, 50, 50);
  const erst = s.rundenSieger === -1 && s.punkte.join() === '0,0';
  lauf(s, W.rundenPause + 0.05);
  const wieder = s.phase === 'bereit' && s.runde === 1 && s.kaempfer[0].akku === 100 && s.kaempfer[0].x === -W.startAbstand / 2 && s.kaempfer[1].x === W.startAbstand / 2;
  zeitAus(s, 50, 50, t0, t1);
  sag('Gleichstand: einmal wiederholt, dann ' + t0 + ':' + t1 + ' Treffer → ' + (w ? 'Gegner' : 'Spielerin'), erst && wieder && s.rundenSieger === w);
}
for (const w of [0, 1]) {
  const s = ohneGegner(kampf());
  for (let r = 0; r < 2; r++) {
    zuKampf(s); s.kaempfer[1 - w].akku = 1; L.starteAngriff(s, w, 'schlag'); s.kaempfer[0].x = -55; s.kaempfer[1].x = 55; s.kaempfer[w].aktion = 'schlag';
    lauf(s, 0.6);
    sag('Leerer Akku beendet Runde ' + (r + 1) + ' für ' + (w ? 'den Gegner' : 'die Spielerin'), s.phase === 'rundenende' && s.punkte[w] === r + 1);
    lauf(s, 1);
    if (r === 0) sag('Sieger jubelt, Verlierer setzt sich', s.kaempfer[w].aktion === 'jubel' && s.kaempfer[1 - w].aktion === 'sitzen');
    lauf(s, W.rundenPause);
  }
  sag('Wer zwei Runden hat, gewinnt den Kampf (' + (w ? 'Gegner' : 'Spielerin') + ')', s.phase === 'fertig' && s.sieger === w && typen(s).includes('ende') && s.kaempfer[w].aktion === 'jubel');
}

// ---- 13. Stufen und Decken von selbst ----
// Kennungen: leicht = frühere erste Stufe (nicht mehr wählbar), mittel/schwer/meister = im Spiel Leicht/Mittel/Schwer
sag('Wählbar sind drei Stufen: Leicht, Mittel, Schwer', Object.keys(BK.WAHLSTUFEN).join() === 'mittel,schwer,meister' && Object.values(BK.WAHLSTUFEN).map(s => s.name).join() === 'Leicht,Mittel,Schwer');
sag('Reaktionszeiten 0,45 / 0,28 / 0,23 s', BK.STUFEN.leicht.reaktion === 0.7 && BK.STUFEN.mittel.reaktion === 0.45 && BK.STUFEN.schwer.reaktion === 0.28 && BK.STUFEN.meister.reaktion === 0.23);
sag('Die frühere erste Stufe greift einzeln an, Leicht 2 bis 3 nacheinander', BK.STUFEN.leicht.folge.join() === '1,1' && BK.STUFEN.mittel.folge.join() === '2,3');
for (const stufe of ['leicht', 'mittel', 'schwer', 'meister']) for (const art of ARTEN) {
  const s = ohneGegner(kampf(art, stufe)); zuKampf(s); s.kaempfer[0].x = -50; s.kaempfer[1].x = 50; s.ereignisse.length = 0;
  L.starteAngriff(s, 1, 'schlag'); lauf(s, 0.7, {});
  const gedeckt = typen(s).includes('gedeckt');
  sag(BK.STUFEN[stufe].name + ', ' + rob(art).name + ' bleibt stehen: ' + (stufe === 'leicht' ? 'deckt von selbst' : 'deckt nicht von selbst'), gedeckt === (stufe === 'leicht') && typen(s).includes('treffer') !== gedeckt);
}

// ---- 14. Gegner: Reaktionszeit, keine Knopfdrücke ----
function mitschrift(s, sek, ein) {
  const echt = BK.KI.eingabe, liste = [];
  BK.KI.eingabe = (sp, i, d) => { const e = echt(sp, i, d); if (i === 1) liste.push([e.links, e.rechts, e.hoch, e.runter, e.drueck.join()].join()); return e; };
  for (let n = 0; n < Math.round(sek / dt); n++) L.schritt(s, ein(n));
  BK.KI.eingabe = echt;
  return liste;
}
for (const stufe of ['leicht', 'mittel', 'schwer', 'meister']) for (const art of ARTEN) {
  const P = BK.STUFEN[stufe], T = Math.round(0.05 / dt), verz = Math.round(P.reaktion / dt);
  let frueh = 0, spaeter = 0;
  for (let saat = 1; saat <= 20; saat++) {
    const lief = mit => { const s = zuKampf(kampf(art, stufe, saat)); s.kaempfer[0].x = -360; s.kaempfer[1].x = 360;      // noch außer Reichweite
      return mitschrift(s, 2.5, n => ({ drueck: mit && n === T ? ['schlag'] : [] })); };
    const a = lief(false), b = lief(true);
    const erst = a.findIndex((x, k) => x !== b[k]);
    if (erst >= 0 && erst < T + verz) frueh++; if (erst >= T + verz) spaeter++;
  }
  sag('Gegner ' + P.name + ' (' + rob(art).name + ' gegenüber): merkt einen Angriff frühestens nach ' + P.reaktion + ' s', frueh === 0, 'danach anders in ' + spaeter + ' von 20');
}
{
  // Ein Knopf, der nichts Sichtbares auslöst (mitten im Schlag zu früh gedrückt), ändert beim Gegner nichts
  let gleich = true;
  for (let saat = 1; saat <= 20; saat++) {
    const lief = mit => { const s = zuKampf(kampf('kralle', 'schwer', saat)); return mitschrift(s, 3, n => ({ drueck: n === 10 ? ['tritt'] : mit && n === 20 ? ['schlag'] : [] })); };
    gleich = gleich && lief(false).join(';') === lief(true).join(';');
  }
  sag('Gegner liest keine Knopfdrücke', gleich);
  // Verteidigen erst nach der Reaktionszeit: Kralle holt aus, der Gegner deckt immer
  for (const stufe of ['mittel', 'schwer', 'meister']) {
    const s = zuKampf(kampf('kralle', stufe, 9)); s.ki[1].p.deck = 1; s.ki[1].p.weich = 0; s.kaempfer[0].x = -70; s.kaempfer[1].x = 70;
    s.ki[1].ruhe = 9; s.ki[1].gehen = 0; s.ki[1].denk = 9; lauf(s, 0.6);
    let n = 0;
    const l = mitschrift(s, 0.6, k => ({ drueck: k === 0 ? ['tritt'] : [] }));
    n = l.findIndex(x => x.split(',')[1] === 'true');
    sag('Gegner ' + BK.STUFEN[stufe].name + ' geht erst nach ' + BK.STUFEN[stufe].reaktion + ' s in Deckung', n < 0 ? BK.STUFEN[stufe].reaktion >= 0.43 : n * dt >= BK.STUFEN[stufe].reaktion - 2 * dt, n < 0 ? 'zu spät für diesen Tritt' : (n * dt).toFixed(3) + ' s');
  }
}

// ---- 15. Ganze Kämpfe: niemand wird festgehalten, nichts ragt aus dem Bild ----
const ANSICHTEN = { '1180x820': { breite: 1180, hoehe: 587, oben: 70, seite: 8 }, '844x390': { breite: 844, hoehe: 252, oben: 32, seite: 124 }, '667x331': { breite: 667, hoehe: 198, oben: 32, seite: 124 }, '1366x768': { breite: 1366, hoehe: 535, oben: 70, seite: 8 } };
for (const name in ANSICHTEN) {
  const mass = ANSICHTEN[name];
  let raus = 0, maxFolge = Object.fromEntries(ARTEN.map(a => [a, 0])), sprung = 0, bilder = 0, haengt = 0, mMin = 99, mSteh = 0;
  for (let saat = 1; saat <= 6; saat++) for (const art of ARTEN) {
    // jede Paarung einmal
    const s = L.neuKampf(art, ['leicht', 'mittel', 'schwer'][saat % 3], saat * 977, K.SPIELERINNEN.geuebt, null, ARTEN[saat - 1]);
    const hoch = BK.Kamera.bauhoehe(s.kaempfer.map(f => f.art)), kam = BK.Kamera.neu();
    const folge = [0, 0]; let alt = 0;
    for (let n = 0; n < 400 / dt && s.phase !== 'fertig'; n++) {
      L.schritt(s, null);
      for (const e of s.ereignisse) {
        if (e.typ === 'treffer') { folge[e.wer]++; folge[1 - e.wer] = 0; maxFolge[e.art] = Math.max(maxFolge[e.art], folge[e.wer]); }
        if (e.typ === 'weg' || e.typ === 'runde' || e.typ === 'spezial' || e.typ === 'spezialTreffer') folge[0] = folge[1] = 0;
      }
      s.ereignisse.length = 0;
      // Eine Folge endet auch, wenn zu lange nichts kommt
      for (let i = 0; i < 2; i++) if (s.kaempfer[1 - i].folgeAlter > rob(s.kaempfer[i].art).folgeZeit - 1.01 * dt) folge[i] = 0;    // die Regeln zählen erst den nächsten Schritt dazu
      if (n % 2) continue;
      const boxen = s.kaempfer.map(f => BK.Posen.umriss(rob(f.art), f));
      BK.Kamera.schritt(kam, 2 * dt, boxen, mass, hoch);
      const X = x => mass.breite / 2 + (x - kam.cx) * kam.m, Y = y => kam.boden - y * kam.m;
      for (const b of boxen) if (X(b.l) < -0.5 || X(b.r) > mass.breite + 0.5 || Y(b.o) < mass.oben - 0.5 || Y(b.u) > mass.hoehe + 0.5) raus++;
      if (alt && Math.abs(kam.m / alt - 1) > 0.05) sprung++;
      alt = kam.m; bilder++; mMin = Math.min(mMin, kam.m);
    }
    if (s.phase !== 'fertig') haengt++;
  }
  sag(name + ': kein Teil verlässt das Bild oder ragt in die Leisten (36 ganze Kämpfe)', raus === 0 && haengt === 0, raus + ' Verstöße, ' + bilder + ' Bilder, kleinster Maßstab ' + mMin.toFixed(2));
  sag(name + ': Ansicht zoomt ohne Sprünge', sprung / bilder < 0.002, sprung + ' von ' + bilder + ' Bildern mit mehr als 5 % Änderung');
  sag(name + ': in ganzen Kämpfen nie mehr Treffer in Folge als erlaubt', ARTEN.every(a => maxFolge[a] <= rob(a).folgeMax), ARTEN.map(a => rob(a).name + ' ' + maxFolge[a]).join(', '));
}

// ---- 16. Kampf bei 60 und 120 Bildern gleich ----
for (const stufe of ['leicht', 'mittel', 'schwer', 'meister']) for (const art of ARTEN) {
  const lauf2 = hz => {
    const s = L.neuKampf(art, stufe, 4711);
    for (let b = 0; b < 90 * hz; b++) {
      const sek = Math.floor(b / hz * 4), k = sek % 11, erst = b % (hz / 4) === 0;
      L.takt(s, 1 / hz, { rechts: k < 4, links: k === 7 || k === 8, runter: k === 9, drueck: erst ? (k === 2 || k === 5 ? ['schlag'] : k === 3 ? ['tritt'] : k === 10 ? ['sprung'] : []) : [] });
    }
    return JSON.stringify([s.kaempfer.map(f => [f.x, f.y, f.akku, f.aktion, f.t]), s.punkte, s.phase, s.runde]);
  };
  const a = lauf2(60), b = lauf2(120);
  sag('60 und 120 Bilder/s gleich: Kampf ' + BK.STUFEN[stufe].name + ' mit ' + rob(art).name, a === b, a === b ? '' : a + ' / ' + b);
}

// ---- 17. Übung ----
for (const art of ARTEN) {
  const s = L.neuUebung(art); const gesehen = [];
  let ausholen = 0;
  for (let n = 0; n < 60 / dt && !s.uebung.fertig; n++) {
    const a = s.kaempfer[0], b = s.kaempfer[1], u = s.uebung, ein = { drueck: [] };
    if (u.schritt === 3) { if (a.funken >= W.funkenVoll && a.aktion === 'frei' && n % 60 === 0) ein.drueck.push('spezial'); }
    else if (u.schritt < 2) { if (b.x - a.x > Math.max(100, rob(art).breite + rob(b.art).breite + 14)) ein.rechts = true; else if (n % 120 === 0) ein.drueck.push(u.schritt ? 'tritt' : 'schlag'); }
    else if (b.aktion === 'schlag') { ein.links = true; ausholen = Math.max(ausholen, b.tHit); }
    L.schritt(s, ein);
    if (gesehen[gesehen.length - 1] !== u.schritt) gesehen.push(u.schritt);
  }
  sag(rob(art).name + ': Übung in vier Schritten (schlagen, treten, decken, Spezial), Gegner holt langsam aus', s.uebung.fertig && gesehen.join() === '0,1,2,3' && ausholen >= 1.5 && s.kaempfer[1].akku === 100, gesehen.join() + ', Ausholen ' + ausholen + ' s');
}
{
  const s = L.neuUebung('bo'); s.uebung.schritt = 2; let nochmal = 0;
  for (let n = 0; n < 12 / dt; n++) { L.schritt(s, {}); for (const e of s.ereignisse.splice(0)) if (e.typ === 'nochmal') nochmal++; }
  sag('Übung: wer beim Decken stehen bleibt, bekommt einen neuen Versuch', !s.uebung.fertig && s.uebung.erledigt < 0 && nochmal >= 2, nochmal + ' Versuche');
}

// ---- 17b. Gefahren der Arenen ----
const ARENEN = Object.keys(BK.ARENEN);
// Kampf in einer Arena, in dem niemand etwas tut und die Gefahr sofort beginnt
function gefahrSpiel(arena, art, x0, x1, saat) {
  const s = L.neuKampf(art, 'mittel', saat || 5, null, arena);
  s.phase = 'kampf'; s.ki = [null, null]; s.gefahr.warte = 0; s.kaempfer[0].x = x0; s.kaempfer[1].x = x1;
  return s;
}
for (const arena of ARENEN) {
  const N = BK.ARENEN[arena], G = BK.GEFAHREN[N.gefahr];
  // Vorwarnung und Pausen in ganzen Kämpfen
  let kurz = 9, frueh = 9, n = 0, zuSpaet = 0;
  for (let saat = 1; saat <= 20; saat++) {
    const s = L.neuKampf(ARTEN[saat % 6], ['leicht', 'mittel', 'schwer'][saat % 3], saat * 311, K.SPIELERINNEN.geuebt, arena, ARTEN[(saat + 3) % 6]);
    let warn = -1, los = 0;
    for (let i = 0; i < 400 / dt && s.phase !== 'fertig'; i++) {
      L.schritt(s, null);
      for (const e of s.ereignisse.splice(0)) {
        if (e.typ === 'los') los = s.zeit;
        if (e.typ === 'warnung') { warn = s.zeit; frueh = Math.min(frueh, s.zeit - los); }
        if (e.typ === 'gefahr') { n++; kurz = Math.min(kurz, s.zeit - warn); if (s.phase !== 'kampf') zuSpaet++; }
      }
    }
  }
  sag(N.name + ': jede Gefahr mindestens 1,4 s vorher angekündigt, nie in den ersten 7 s einer Runde', n > 20 && kurz >= 1.4 && frueh >= 7 && zuSpaet === 0, n + ' Gefahren, kürzeste Vorwarnung ' + kurz.toFixed(2) + ' s, früheste nach ' + frueh.toFixed(1) + ' s');
  // Schaden, nie der letzte Rest
  for (const art of ARTEN) {
    const s = gefahrSpiel(arena, art, arena === 'mole' ? -400 : -60, arena === 'mole' ? -290 : 60);
    if (N.gefahr === 'magnet') { lauf(s, 0.05); s.gefahr.x = s.kaempfer[0].x; }
    s.kaempfer[0].akku = 3;
    lauf(s, G.warnung + G.dauer + 0.8);
    const f = s.kaempfer[0], g = s.kaempfer[1];
    sag(N.name + ': wer stehen bleibt, wird erwischt (' + rob(art).name + '), der letzte Rest Akku bleibt', f.akku === 1 && (arena !== 'dock' || g.akku === 100 - G.schaden) && s.phase === 'kampf', 'Akku ' + f.akku + ' / ' + g.akku);
    sag(N.name + ': danach stehen beide wieder am Boden und sind frei (' + rob(art).name + ')', s.kaempfer.every(k => k.y === 0 && k.aktion === 'frei'), s.kaempfer.map(k => k.aktion + ' ' + k.y.toFixed(1)).join());
  }
}
// Ausweichen muss jeder Roboter schaffen, auch mit 0,6 s Bedenkzeit
for (const art of ARTEN) {
  const R = rob(art), W2 = BK.GEFAHREN;
  let gut = 0, alle = 0;
  for (const dir of [1, -1]) for (const x of [-250, 0, 250]) {
    const s = gefahrSpiel('dock', art, x, 430); lauf(s, 0.05); s.gefahr.dir = dir;
    for (let i = 0; i < 4.2 / dt; i++) {
      const an = s.gefahr.phase === 'aktiv' ? (s.kaempfer[0].x - s.gefahr.x) * dir / W2.welle.tempo : 9;
      L.schritt(s, { drueck: an > 0 && an < R.sprung / W.schwerkraft * 0.95 ? ['sprung'] : [] });
    }
    alle++; if (s.kaempfer[0].akku === 100) gut++;
  }
  sag('Welle: ' + R.name + ' kann von jeder Stelle darüberspringen', gut === alle, gut + ' von ' + alle);
  // Spielraum beim Absprung: so viele Sekunden lang führt ein Tipp zum Ziel
  let fenster = 0;
  for (let v = 0; v < 0.9; v += 0.02) {
    const s = gefahrSpiel('dock', art, 0, 430); lauf(s, 0.05); s.gefahr.dir = 1; let ab = false;
    for (let i = 0; i < 4.2 / dt; i++) {
      const an = s.gefahr.phase === 'aktiv' ? -s.gefahr.x / W2.welle.tempo : 9;
      const jetzt = !ab && an <= v; if (jetzt) ab = true;
      L.schritt(s, { drueck: jetzt ? ['sprung'] : [] });
    }
    if (s.kaempfer[0].akku === 100) fenster += 0.02;
  }
  sag('Welle: ' + R.name + ' hat beim Absprung mindestens 0,25 s Spielraum', fenster >= 0.25, fenster.toFixed(2) + ' s');
  const m = gefahrSpiel('schrott', art, 0, 430); lauf(m, 0.05); m.gefahr.x = 0;
  lauf(m, 0.6); lauf(m, 4, { links: true });
  sag('Magnet: ' + R.name + ' kommt aus der Mitte des Kreises rechtzeitig weg', m.kaempfer[0].akku === 100);
  const t = gefahrSpiel('mole', art, -450 + R.breite, 430); lauf(t, 0.05); t.gefahr.dir = 1;
  lauf(t, 0.6); lauf(t, 4, { rechts: true });
  sag('Sturmwelle: ' + R.name + ' kommt ganz vom Rand rechtzeitig weg', t.kaempfer[0].akku === 100);
}
for (const arena of ARENEN) for (const art of ARTEN) {
  const eins = hz => {
    const s = L.neuKampf(art, 'schwer', 991, null, arena);
    for (let b = 0; b < 60 * hz; b++) { const k = Math.floor(b / hz * 4) % 9; L.takt(s, 1 / hz, { rechts: k < 4, links: k === 7, drueck: b % (hz / 4) === 0 ? (k === 2 ? ['schlag'] : k === 5 ? ['sprung'] : []) : [] }); }
    return JSON.stringify([s.kaempfer.map(f => [f.x, f.y, f.akku, f.aktion]), s.gefahr, s.punkte]);
  };
  sag('60 und 120 Bilder/s gleich: ' + BK.ARENEN[arena].name + ' mit ' + rob(art).name, eins(60) === eins(120));
}
{
  // Runde endet, während jemand am Magneten hängt
  const s = gefahrSpiel('schrott', 'bo', -30, 60); lauf(s, BK.GEFAHREN.magnet.warnung + 0.8);
  const hing = s.kaempfer.some(f => f.aktion === 'haengt'); s.zeitRest = 0.01; s.kaempfer[1].akku = 50; lauf(s, 1.5);
  sag('Rundenende am Magneten: alle kommen herunter', hing && s.kaempfer.every(f => f.y === 0 && f.aktion !== 'haengt'), s.kaempfer.map(f => f.aktion).join());
}

// ---- 17c. Spezialangriffe ----
const V = W.funkenVoll, SP = BK.Spezial;
// Spiel, in dem Kämpfer i die volle Leiste hat
function spezialSpiel(a, b, abstand, x, i) { const s = aufbau(a, b, abstand, x); s.kaempfer[i || 0].funken = V; return s; }
// Löst den Spezialangriff von Kämpfer 0 aus und lässt "wie" den Gegner reagieren. wie(s, restZeitBisDa)
function spezial(a, b, abstand, wie, x) {
  const s = spezialSpiel(a, b, abstand, x), v = s.kaempfer[1], akku = v.akku;
  L.schritt(s, { drueck: ['spezial'] });
  let tMax = v.x, t = 0, da = null;
  while (t < 4) {
    if (wie) wie(s, t);
    L.schritt(s, null); t += dt;
    const e = s.ereignisse.find(q => /spezialTreffer|spezialDaneben|gedeckt/.test(q.typ));
    if (e && !da) da = { typ: e.typ, t: t };
    if (da && s.kaempfer[0].aktion === 'frei' && v.aktion === 'frei') break;
  }
  lauf(s, 0.4);
  return { s: s, schaden: akku - v.akku, da: da, v: v, f: s.kaempfer[0], dauer: t };
}
const drin = s => s.kaempfer.every(f => f.x >= -450 + rob(f.art).breite - 0.01 && f.x <= 450 - rob(f.art).breite + 0.01) && s.kaempfer[1].x - s.kaempfer[0].x >= rob(s.kaempfer[0].art).breite + rob(s.kaempfer[1].art).breite - 0.01;
sag('Jeder Roboter hat seinen eigenen Spezialangriff', ARTEN.map(a => rob(a).spezial.name).join() === 'Wasserwirbel,Greifer,Sturmfahrt,Druckwelle,Blendlicht,Hornstoß');
sag('Jeder kündigt sich mindestens 0,5 s an', ARTEN.every(a => rob(a).spezial.tHit >= 0.5));
for (const a of ARTEN) {
  const R = rob(a), D = R.spezial, N = R.name + ' (' + D.name + ')';
  const nah = Math.min(200, D.weite - 40);
  {
    let ok = true, mehr = [];
    for (const b of ARTEN) {
      const r = spezial(a, b, nah);
      const soll = D.schaden * (rob(b).panzer || 1);
      ok = ok && r.da && r.da.typ === 'spezialTreffer' && Math.abs(r.schaden - soll) < 1e-6 && r.da.t >= 0.5 && r.schaden < 50 && r.f.funken === 0 && drin(r.s) && r.v.aktion === 'frei' && r.f.aktion === 'frei' && r.v.y === 0;
      mehr.push((r.da ? r.da.typ : 'nichts') + ' ' + r.schaden.toFixed(1) + ' ' + r.v.aktion);
    }
    sag(N + ': trifft jeden der sechs, unter halbem Akku, Leiste danach leer, beide wieder frei', ok, mehr.join(', '));
  }
  {
    let ok = true, mehr = [];
    for (const b of ARTEN) {
      // Gegner (rechts) deckt: seine Eingabe ist "weg vom Angreifer"
      const s = spezialSpiel(b, a, nah, 0, 1); const akku = s.kaempfer[0].akku;
      L.starteAngriff; SP.starte(s, 1, () => {});
      for (let t = 0; t < 2.6; t += dt) L.schritt(s, { links: s.kaempfer[1].aktion === 'spezial' && !s.kaempfer[1].getroffen });
      const weg = akku - s.kaempfer[0].akku, gut = s.ereignisse.some(e => e.typ === 'gedeckt') && weg > 0 && weg <= D.schaden * (rob(b).panzer || 1) * 0.2 && s.kaempfer[0].blind === 0 && drin(s);
      ok = ok && gut; mehr.push(weg.toFixed(1));
    }
    sag(N + ': wer deckt, verliert höchstens ein Fünftel', ok, mehr.join(', '));
  }
  // Ausweichen: so lange im Voraus darf man tippen (oder ducken)
  for (const b of ARTEN) {
    if (D.duckbar) {
      const s = spezialSpiel(b, a, nah, 0, 1); SP.starte(s, 1, () => {});
      for (let t = 0; t < 2.6; t += dt) L.schritt(s, { runter: true });
      sag(N + ': ' + rob(b).name + ' duckt sich darunter weg', s.kaempfer[0].akku === 100 && s.ereignisse.some(e => e.typ === 'spezialDaneben'));
    }
    if (D.hoehe) {
      // Treffzeitpunkt ohne Ausweichen messen, dann Absprünge davor probieren
      const lauf3 = vorher => {
        const s = spezialSpiel(b, a, nah, 0, 1); SP.starte(s, 1, () => {});
        let t = 0, da = null;
        for (let n = 0; n < 2.6 / dt; n++) {
          const ein = { drueck: vorher !== null && Math.abs(t - vorher) < dt / 2 ? ['sprung'] : [] };
          L.schritt(s, ein); t = (n + 1) * dt;
          if (da === null && s.ereignisse.some(e => /spezialTreffer|spezialDaneben/.test(e.typ))) da = t;
        }
        return { akku: s.kaempfer[0].akku, da: da, drin: drin(s) };
      };
      const da = lauf3(null).da;
      let fenster = 0, ok = true;
      for (let v = 0.02; v < 0.7 && da - v > 0; v += 0.02) { const r = lauf3(Math.round((da - v) / dt) * dt); if (r.akku === 100) fenster += 0.02; ok = ok && r.drin; }
      sag(N + ': ' + rob(b).name + ' kann drüberspringen (mindestens 0,2 s Spielraum)', fenster >= 0.2 && ok, fenster.toFixed(2) + ' s');
    }
  }
  if (D.weite < 500) {
    const r = spezial(a, 'bo', D.weite + 90);
    sag(N + ': außer Reichweite verpufft er', r.schaden === 0 && r.da && r.da.typ === 'spezialDaneben');
  }
  // Arenarand: beide Seiten, niemand landet draußen
  {
    let ok = true;
    for (const b of ARTEN) for (const seite of [1, -1]) {
      const d = rob(a).breite + rob(b).breite + 20, x = seite > 0 ? 450 - rob(b).breite - d / 2 : -450 + rob(a).breite + d / 2;
      const s = spezialSpiel(a, b, d, x); L.schritt(s, { drueck: ['spezial'] });
      for (let t = 0; t < 4; t += dt) { L.schritt(s, null); ok = ok && drin(s); }
      ok = ok && s.kaempfer.every(f => f.aktion === 'frei' && f.y === 0);
    }
    sag(N + ': am Rand bleibt alles in der Arena, niemand bleibt festgehalten', ok);
  }
  // Treffer während der Ankündigung unterbrechen nicht
  {
    const s = spezialSpiel(a, 'bo', rob(a).breite + rob('bo').breite + 20); L.schritt(s, { drueck: ['spezial'] }); L.starteAngriff(s, 1, 'schlag', 0); lauf(s, 0.3);
    sag(N + ': ein Schlag dazwischen kostet Akku, unterbricht aber nicht', s.kaempfer[0].akku < 100 && s.kaempfer[0].aktion === 'spezial');
  }
  // Rundenende mitten im Angriff
  for (const wann of [0.2, D.tHit + 0.03]) {
    const s = L.neuKampf(a, 'mittel', 3, null, null, 'kralle'); s.ki = [null, null]; lauf(s, W.zaehlen + 0.05);
    s.kaempfer[0].x = -150; s.kaempfer[1].x = 150; s.kaempfer[0].funken = V;
    L.schritt(s, { drueck: ['spezial'] }); lauf(s, wann); s.zeitRest = dt; s.kaempfer[1].akku = 60; L.schritt(s, null);
    const akku = s.kaempfer[1].akku; lauf(s, W.rundenPause - 0.1);
    const nichtsMehr = s.kaempfer[1].akku === akku && s.kaempfer[0].aktion === 'jubel' && s.kaempfer[1].aktion === 'sitzen';
    lauf(s, 0.3);
    sag(N + ': Rundenende ' + (wann < D.tHit ? 'beim Ankündigen (Leiste bleibt voll)' : 'im Angriff') + ' geht sauber weiter', nichtsMehr && s.phase === 'bereit' && s.kaempfer[0].funken === (wann < D.tHit ? V : 0), 'Funken ' + s.kaempfer[0].funken + ', ' + s.phase);
  }
  // gleichzeitig mit jeder Arena-Gefahr
  for (const arena of Object.keys(BK.ARENEN)) {
    let ok = true, mehr = '';
    for (let v = -0.4; v <= 1.2; v += 0.2) for (const wer of [0, 1]) {
      const s = L.neuKampf(wer ? 'bo' : a, 'mittel', 5, null, arena, wer ? a : 'bo'); s.ki = [null, null]; s.phase = 'kampf'; s.gefahr.warte = 0;
      s.kaempfer[0].x = -360; s.kaempfer[1].x = -180; lauf(s, 0.05); if (arena === 'schrott') s.gefahr.x = s.kaempfer[wer].x;
      lauf(s, Math.max(0, BK.GEFAHREN[BK.ARENEN[arena].gefahr].warnung + v - 0.05));
      for (const f of s.kaempfer) if (f.aktion !== 'frei') f.aktion = 'frei';
      s.kaempfer[wer].funken = V; SP.starte(s, wer, () => {});
      for (let t = 0; t < 6; t += dt) { L.schritt(s, null); ok = ok && s.kaempfer.every(f => Number.isFinite(f.x) && f.x >= -450 && f.x <= 450); }
      const haengt = s.kaempfer.filter(f => f.aktion !== 'frei' || f.y !== 0);
      if (haengt.length) { ok = false; mehr = v.toFixed(1) + ' ' + haengt.map(f => f.aktion).join(); }
    }
    sag(N + ' zugleich mit ' + BK.ARENEN[arena].name + ': niemand bleibt hängen oder draußen', ok, mehr);
  }
  sag(N + ': Funkenleiste nach einer Arena-Gefahr in der Ankündigung', (() => {
    const s = L.neuKampf(a, 'mittel', 5, null, 'dock', 'bo'); s.ki = [null, null]; s.phase = 'kampf'; s.gefahr.warte = 0;
    s.kaempfer[0].x = 0; s.kaempfer[1].x = 400; lauf(s, 0.05); s.gefahr.dir = 1; lauf(s, BK.GEFAHREN.welle.warnung + 450 / BK.GEFAHREN.welle.tempo);
    s.kaempfer[0].funken = V; SP.starte(s, 0, () => {}); lauf(s, 1.5);
    return s.kaempfer[0].funken === V;
  })(), 'bleibt voll');
  // Aufrufen geht nur mit voller Leiste, und nur am Boden (in der Luft wird gemerkt)
  {
    const s = aufbau(a, 'bo', 200); s.kaempfer[0].funken = V - 1; L.schritt(s, { drueck: ['spezial'] });
    const nicht = s.kaempfer[0].aktion === 'frei';
    s.kaempfer[0].funken = V; L.schritt(s, { drueck: ['sprung'] }); lauf(s, 0.1); L.schritt(s, { drueck: ['spezial'] });
    const luft = s.kaempfer[0].aktion === 'frei'; lauf(s, 1.2);
    sag(N + ': nur mit voller Leiste, aus der Luft erst nach der Landung', nicht && luft && s.kaempfer[0].funken === 0);
  }
}
// Die Funkenleiste
{
  const s = aufbau('bo', 'kralle', 110); let n = 0;
  while (s.kaempfer[0].funken < V && n < 30) { s.kaempfer[0].x = -55; s.kaempfer[1].x = 55; for (const f of s.kaempfer) { f.schutz = 0; f.folge = 0; } if (angriff(s, 0, 'schlag').schaden > 0) n++; lauf(s, 0.7); }
  sag('Leiste ist nach ' + V + ' eigenen Treffern voll (6 bis 8)', V >= 6 && V <= 8 && n === V && s.ereignisse.filter(e => e.typ === 'spezialBereit').length === 1);
  const d = aufbau('bo', 'kralle', 110); L.starteAngriff(d, 1, 'schlag', 0); for (let t = 0; t < 0.8; t += dt) L.schritt(d, { links: true });
  sag('Gutes Decken füllt die Leiste des Deckenden', d.kaempfer[0].funken === 1 && d.kaempfer[1].funken === 0);
}
// Der Gegner nutzt ihn: auf Leicht selten, auf Mittel und Schwer öfter
(() => {
  const n = {};
  for (const stufe of ['leicht', 'mittel', 'schwer', 'meister']) {
    let nutzt = 0, minuten = 0, frueh = 0;
    for (const art of ARTEN) {
      const s = L.neuKampf('bo', stufe, 17, null, null, art); s.ki = [null, s.ki[1]]; lauf(s, W.zaehlen + 0.05);
      let voll = 0;
      for (let i = 0; i < 60 / dt; i++) {
        const f = s.kaempfer[1];
        if (s.phase !== 'kampf') break;
        if (f.aktion !== 'spezial' && f.funken < V) { f.funken = V; voll = s.zeit; }
        s.kaempfer[0].akku = 100; L.schritt(s, null); minuten += dt / 60;
        for (const e of s.ereignisse.splice(0)) if (e.typ === 'spezial' && e.wer === 1) { nutzt++; if (stufe === 'leicht' && s.zeit - voll < 4.9) frueh++; }
      }
    }
    n[stufe] = nutzt / minuten;
    if (stufe === 'leicht') sag('Leicht: Gegner wartet mindestens 5 s und kündigt länger an', frueh === 0 && s0Plus() >= 0.3);
  }
  function s0Plus() { return BK.STUFEN.leicht.spezialPlus || 0; }
  sag('Gegner nutzt den Spezialangriff: Leicht selten, Mittel und Schwer öfter', n.leicht > 0 && n.mittel > n.leicht * 1.4 && n.schwer > n.leicht * 1.4 && n.meister > n.leicht * 1.4, Object.entries(n).map(([k, v]) => k + ' ' + v.toFixed(1) + '/min').join(', '));
})();

// ---- 18. Unterschied der Roboter in Zahlen ----
console.log('\n' + 'Unterschied der Roboter'.padEnd(32) + ARTEN.map(a => rob(a).name.padEnd(11)).join(''));
const zeile = (n, f) => console.log(n.padEnd(32) + ARTEN.map(a => String(f(rob(a))).padEnd(11)).join(''));
zeile('Lauftempo', R => R.tempo);
zeile('Zeit bis Treffer Schlag/Tritt', R => R.schlag.tHit + '/' + R.tritt.tHit);
zeile('Schaden Schlag/Tritt', R => R.schlag.schaden + '/' + R.tritt.schaden);
zeile('davon kommt an (Panzer)', R => R.panzer || 1);
zeile('beim Decken kommt durch', R => R.deck || W.deckAnteil);

{
  const r = a => BK.ROBOTER[a];
  sag('Charakter: Bimmel mittelschnell, Kuppel langsam, Lux schnell, Nebelhorn sehr langsam', r('nebelhorn').tempo < r('kralle').tempo && r('kuppel').tempo < r('bimmel').tempo && r('bimmel').tempo < r('lux').tempo);
  sag('Charakter: Kuppel deckt am besten, Kuppel und Nebelhorn halten viel aus, Lux wenig', ARTEN.every(a => a === 'kuppel' || (r(a).deck || W.deckAnteil) > r('kuppel').deck) && r('kuppel').panzer < 1 && r('nebelhorn').panzer < 1 && r('lux').panzer > 1);
  sag('Charakter: Lux hat die längsten Tritte unter den neuen, Nebelhorn trifft am härtesten', ['bimmel', 'kuppel', 'nebelhorn'].every(a => r(a).tritt.reichweite < r('lux').tritt.reichweite) && ARTEN.every(a => a === 'nebelhorn' || r(a).tritt.schaden < r('nebelhorn').tritt.schaden));
  // Bimmel: aus dem Anlauf deutlich stärker
  const probe = lange => {
    const s = aufbau('bimmel', 'bo', 300); lauf(s, lange, { rechts: true });
    s.kaempfer[1].x = s.kaempfer[0].x + 100;
    const akku = s.kaempfer[1].akku, x = s.kaempfer[1].x;
    L.schritt(s, { drueck: ['schlag'] }); lauf(s, 0.8);
    return { schaden: akku - s.kaempfer[1].akku, weg: s.kaempfer[1].x - x };
  };
  const stand = probe(0), anlauf = probe(0.6);
  sag('Bimmel: aus dem Anlauf deutlich stärker als im Stand', anlauf.schaden >= stand.schaden * 1.6 && anlauf.weg > stand.weg * 1.3, stand.schaden.toFixed(1) + ' im Stand, ' + anlauf.schaden.toFixed(1) + ' mit Anlauf');
  sag('Bo und Kralle: Werte unverändert', JSON.stringify(['bo', 'kralle'].map(a => [r(a).tempo, r(a).sprung, r(a).schlag, r(a).tritt, r(a).panzer, r(a).deck])) === '[[237,680,{"tHit":0.09,"tEnde":0.24,"schaden":6,"reichweite":100},{"tHit":0.115,"tEnde":0.29,"schaden":8,"reichweite":108,"hoehe":36},null,null],[82,470,{"tHit":0.35,"tEnde":0.87,"schaden":12,"reichweite":143},{"tHit":0.43,"tEnde":0.95,"schaden":15,"reichweite":196,"hoehe":40},null,null]]');
}

// ---- 20. Liga, Freischalten, Schrauben, Werkstatt, Farben ----
{
  const M = BK.Meta;
  const speicher = (anfang) => { const d = Object.assign({}, anfang); return { d: d, hole: k => k in d ? d[k] : null, setze: (k, v) => { d[k] = v; } }; };
  for (const art of ARTEN) {
    const g = M.gegner(art).map(k => k.art);
    const soll = ['bimmel', 'kuppel', 'lux', 'kralle', 'nebelhorn'].map(x => x === art ? 'bo' : x);
    sag('Liga ' + art + ': Reihenfolge, niemand doppelt, nie gegen sich selbst', g.join() === soll.join() && new Set(g).size === 5 && g.indexOf(art) < 0, g.join());
  }
  sag('Liga: die Arenen wechseln', M.gegner('bo').every((k, i, a) => !i || k.arena !== a[i - 1].arena) && new Set(M.gegner('bo').map(k => k.arena)).size === 3);

  const leer = speicher(), m = M.neu(leer);
  sag('Neu: nur Bo und Kralle, 0 Schrauben, Original, keine Liga', ARTEN.filter(a => m.frei(a)).join() === 'bo,kralle' && m.schrauben() === 0 && m.farbe('bo') === 'original' && m.liga('bo') === null);
  sag('Alter Spielstand: wer schon gesiegt hat, bleibt', M.neu(speicher({ 'siege.lux.schwer': '1', 'siege.nebelhorn.leicht': '4' })).frei('lux') && M.neu(speicher({ 'siege.nebelhorn.leicht': '4' })).frei('nebelhorn') && !M.neu(speicher({ 'siege.lux.leicht': '0' })).frei('lux'));
  for (const muell of ['', 'x', '-5', 'NaN', '1e99', 'leicht', 'leicht:9', 'quatsch:1', ',,,', '{}']) {
    const d = {};
    for (const k of ['schrauben', 'freigeschaltet', 'ausbau.bo', 'farbe.bo', 'liga.bo', 'siege.lux.leicht', 'ligasieg.bo.leicht']) d[k] = muell;
    const x = M.neu(speicher(d)), a = x.ausbau('bo'), st = x.liga('bo');
    const gut = x.schrauben() >= 0 && x.schrauben() < 1e6 && Object.values(a).every(n => n >= 0 && n <= 3) && x.farbe('bo') === 'original' && (st === null || (BK.STUFEN[st.stufe] && st.kampf < 5)) && x.frei('bo') && !x.frei('kuppel');
    x.lohn(true); x.beginne('bo', 'mittel');
    if (!gut || x.schrauben() < 5 || x.liga('bo').kampf !== 0) sag('Kaputter Speicherwert "' + muell + '" blockiert nichts', false);
  }
  sag('Kaputte Speicherwerte blockieren nie', true);

  const w = speicher(), x = M.neu(w);
  sag('Lohn: 5 für einen Sieg, 2 für eine Niederlage', x.lohn(true) === 5 && x.lohn(false) === 2 && x.schrauben() === 7);
  w.d.schrauben = '16';
  sag('Ausbau kostet 3, 5, 8 und endet nach drei Schritten', x.preis('bo', 'kraft') === 3 && x.kaufe('bo', 'kraft') && x.preis('bo', 'kraft') === 5 && x.kaufe('bo', 'kraft') && x.preis('bo', 'kraft') === 8 && x.kaufe('bo', 'kraft') && x.schrauben() === 0 && x.preis('bo', 'kraft') === null && !x.kaufe('bo', 'kraft'));
  w.d.schrauben = '2';
  sag('Ohne genug Schrauben und für gesperrte Roboter kein Kauf', !x.kaufe('bo', 'akku') && (w.d.schrauben = '50', !x.kaufe('lux', 'akku')) && x.schrauben() === 50);
  sag('Ausbau gilt je Roboter', x.ausbau('bo').kraft === 3 && x.ausbau('kralle').kraft === 0);

  // Niederlage wiederholt, Sieg geht weiter, nach dem Neuladen an derselben Stelle
  x.beginne('bo', 'mittel');
  let r = x.ergebnis('bo', false);
  sag('Niederlage: derselbe Kampf bleibt', x.liga('bo').kampf === 0 && !r.neuFrei && !r.geschafft);
  r = x.ergebnis('bo', true);
  sag('Sieg: nächster Kampf, Gegner freigeschaltet', x.liga('bo').kampf === 1 && r.neuFrei === 'bimmel' && x.frei('bimmel'));
  const nachher = M.neu(w);
  sag('Nach dem Neuladen geht es dort weiter', nachher.liga('bo').kampf === 1 && nachher.liga('bo').stufe === 'mittel' && nachher.frei('bimmel'));
  for (let i = 1; i < 5; i++) r = nachher.ergebnis('bo', true);
  sag('Nach dem fünften Sieg: geschafft, Pokal, alle frei, Liga wieder leer', r.geschafft && nachher.ligaSiege('bo', 'mittel') === 1 && nachher.liga('bo') === null && ARTEN.every(a => nachher.frei(a)));
  { const alt = M.neu(speicher({ 'liga.bo': 'leicht:3' })).liga('bo'); sag('Eine früher auf der alten ersten Stufe begonnene Liga geht auf Leicht weiter', alt.stufe === 'mittel' && alt.kampf === 3); }
  sag('Liga mit einem anderen Roboter läuft getrennt', (nachher.beginne('kralle', 'schwer'), nachher.beginne('bo', 'leicht'), nachher.ergebnis('bo', true), nachher.liga('kralle').kampf === 0 && nachher.liga('bo').kampf === 1));

  // Ausbau: spürbar, aber nicht unbesiegbar
  const voll = M.plus({ kraft: 3, tempo: 3, panzer: 3, akku: 3 }), null_ = M.plus({});
  sag('Ohne Ausbau ändert sich nichts', null_.kraft === 1 && null_.tempo === 1 && null_.panzer === 1 && null_.akku === W.akku);
  for (const [was, pruefe] of [['kraft', (a, b) => b < a], ['panzer', (a, b) => b > a]]) {
    const treffer = stufen => { const s = aufbau('bo', 'kralle', rob('bo').schlag.reichweite); L.ausbau(s, was === 'kraft' ? 0 : 1, M.plus(stufen)); const v = s.kaempfer[1].akku; angriff(s, 0, 'schlag'); return v - s.kaempfer[1].akku; };
    const ohne = treffer({}), mit = treffer({ [was]: 3 });
    sag('Ausbau ' + was + ' wirkt', was === 'kraft' ? mit > ohne * 1.1 : mit < ohne * 0.9, ohne.toFixed(2) + ' -> ' + mit.toFixed(2));
  }
  {
    const weg = stufen => { const s = aufbau('bo', 'kralle', 500); L.ausbau(s, 0, M.plus(stufen)); const a = s.kaempfer[0].x; lauf(s, 0.5, { rechts: true, drueck: [] }); return s.kaempfer[0].x - a; };
    sag('Ausbau tempo wirkt', weg({ tempo: 3 }) > weg({}) * 1.1, weg({}).toFixed(0) + ' -> ' + weg({ tempo: 3 }).toFixed(0));
    const s = L.neuKampf('bo', 'leicht', 3); L.ausbau(s, 0, M.plus({ akku: 3 }));
    for (let i = 0; i < 90 / dt && s.punkte.join() === '0,0'; i++) L.schritt(s, null);
    for (let i = 0; i < 12 / dt && s.phase !== 'kampf' && s.phase !== 'fertig'; i++) L.schritt(s, null);
    sag('Ausbau akku wirkt und bleibt in der nächsten Runde', s.kaempfer[0].plus.akku === W.akku + 24 && (s.phase === 'fertig' || s.kaempfer[0].akku === W.akku + 24), s.phase + ' ' + s.kaempfer[0].akku);
  }

  // Farben: Lack ändert sich, Gesicht, Fenster und Lichter nicht
  const F = BK.Farbe;
  const proben = {
    bo: { lack: [190, 40, 40], bleibt: [[222, 200, 176], [120, 230, 140], [180, 184, 188], [30, 30, 34]] },
    kralle: { lack: [214, 160, 30], bleibt: [[140, 226, 232], [24, 50, 60], [150, 110, 90]] },
    bimmel: { lack: [44, 100, 60], bleibt: [[255, 236, 140], [255, 214, 70], [200, 160, 100]] },
    kuppel: { lack: [160, 80, 45], bleibt: [[90, 230, 215], [200, 250, 245], [30, 60, 60]] },
    lux: { lack: [40, 60, 110], bleibt: [[240, 236, 228], [255, 214, 150], [255, 245, 215]] },
    nebelhorn: { lack: [60, 56, 56], bleibt: [[255, 190, 60], [255, 236, 150], [214, 170, 80], [240, 244, 250]] }
  };
  for (const art of ARTEN) {
    const P = proben[art];
    let gut = true, wo = [];
    for (const f of Object.keys(BK.FARBEN)) {
      const d = new Uint8ClampedArray([].concat(...[P.lack].concat(P.bleibt).map(c => c.concat(255))).concat([200, 30, 30, 0]));
      const vor = Array.from(d);
      F.umfaerben(d, art, f);
      const diff = i => Math.abs(d[i * 4] - vor[i * 4]) + Math.abs(d[i * 4 + 1] - vor[i * 4 + 1]) + Math.abs(d[i * 4 + 2] - vor[i * 4 + 2]);
      if (f === 'original' ? diff(0) !== 0 : diff(0) < 15 && !(art === 'bo' && f === 'rot') && !(art === 'kralle' && f === 'gelb')) { gut = false; wo.push(f + ' Lack ' + diff(0)); }
      P.bleibt.forEach((c, i) => { if (diff(i + 1) > 12) { gut = false; wo.push(f + ' ' + c.join('/') + ' ' + diff(i + 1)); } });
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] !== vor[i + 3]) gut = false;
    }
    sag('Farben ' + art + ': alle sieben, Gesicht, Fenster und Lichter bleiben', gut, wo.slice(0, 4).join('; '));
  }
}

// Ganze Liga mit jedem Roboter: nachgestellte Spielerinnen, Niederlagen werden wiederholt
for (const [profil, stufe, grenze] of [['ungenau', 'mittel', 60], ['geuebt', 'mittel', 25], ['geuebt', 'schwer', 60], ['geuebt', 'meister', 400]]) {
  for (const art of ARTEN) {
    const d = {}, m = BK.Meta.neu({ hole: k => k in d ? d[k] : null, setze: (k, v) => { d[k] = v; } });
    m.beginne(art, stufe);
    let kaempfe = 0, r = { geschafft: false };
    while (!r.geschafft && kaempfe < grenze) {
      const k = BK.Meta.gegner(art)[m.liga(art).kampf];
      const e = K.kampf(BK, art, stufe, profil, ((++kaempfe) * 2654435761 + art.length) >>> 0, k.arena, k.art);
      m.lohn(e.sieg); r = m.ergebnis(art, e.sieg);
    }
    sag('Liga ' + stufe + ' mit ' + art + ' (' + profil + ') schaffbar', r.geschafft, kaempfe + ' Kämpfe, ' + m.schrauben() + ' Schrauben');
  }
}

// ---- Geschichte der Liga: Texte, Bilder, was gemerkt wird ----
{
  const fs = require('fs'), ids = Object.keys(BK.GESCHICHTE);
  sag('Geschichte: neun Bilder, jedes als Datei da', ids.length === 9 && ids.every(id => fs.existsSync(pfad.join(dir, 'bilder', 'story-' + id + '.webp'))), ids.join());
  sag('Geschichte: Schlusssatz mit Namen, als Nebelhorn anders', BK.Geschichte.zeilen('morgen', 'lux')[1] === 'Lux holt den Pokal, und alle sind Freunde.' && BK.Geschichte.zeilen('morgen', 'nebelhorn')[0] === 'Der Rost ist ab, der Pokal ist da.');
  const m = {}, g = BK.Geschichte.neu({ hole: k => k in m ? m[k] : null, setze: (k, v) => { m[k] = String(v); } });
  m['geschichte.bilder'] = 'quatsch,,morgen'; m['geschichte.sieger'] = 'niemand';
  g.merke('bo'); g.merke('fund'); g.merke('bo');
  sag('Geschichte: Gesehenes in fester Reihenfolge, kaputter Speicher stört nicht', g.gesehen().join() === 'fund,bo,morgen' && g.sieger() === 'bo' && g.vorgeschichteFehlt());
  g.vorgeschichteFertig();
  sag('Geschichte: Vorgeschichte nur einmal', !g.vorgeschichteFehlt());
}

// ---- 19. Siegquoten: jeder Roboter gegen jeden der sechs ----
(async () => {
  const faelle = [], N = 100;
  for (const profil of ['ungenau', 'geuebt']) for (const stufe of ['leicht', 'mittel', 'schwer', 'meister']) for (const art of ARTEN) for (const gegner of ARTEN) faelle.push({ art, gegner, stufe, profil, n: N });
  for (const art of ARTEN) faelle.push({ art, gegner: art, stufe: 'gleich', profil: 'ausgeglichen', n: N });
  const e = await K.viele(faelle);
  const eA = await K.viele(ARENEN.flatMap(arena => [['ungenau', 'leicht'], ['geuebt', 'mittel']].flatMap(([profil, stufe]) => ARTEN.flatMap(art => ARTEN.map(gegner => ({ art, gegner, stufe, profil, arena, n: 30 }))))));
  const mittel = l => l.reduce((s, r) => s + r.quote, 0) / l.length;
  const text = l => ARTEN.map(a => rob(a).name + ' ' + mittel(l.filter(r => r.art === a)).toFixed(0)).join(', ');
  // Richtwerte (im Schnitt über alle Gegner), kein Roboter und keine Paarung chancenlos
  console.log('\nSiegquoten der Spielerin in %, im Schnitt über alle sechs Gegner (' + N + ' Kämpfe je Paarung)');
  const ZIEL = { 'ungenau leicht': [80, 100], 'ungenau mittel': [25, 95], 'ungenau schwer': [5, 80], 'geuebt leicht': [85, 100], 'geuebt mittel': [60, 100], 'geuebt schwer': [10, 90], 'geuebt meister': [3, 65] };
  for (const name in ZIEL) {
    const z = ZIEL[name], l = e.filter(r => r.profil + ' ' + r.stufe === name);
    sag(name + ': jeder Roboter ' + z[0] + ' bis ' + z[1] + ' %', ARTEN.every(a => { const q = mittel(l.filter(r => r.art === a)); return q >= z[0] && q <= z[1]; }) && l.every(r => r.offen === 0), text(l));
    if (name === 'ungenau leicht' || name === 'geuebt mittel') {
      const min = l.reduce((m, r) => r.quote < m.quote ? r : m);
      sag(name + ': keine Paarung chancenlos', min.quote >= (name === 'geuebt mittel' ? 15 : 40), 'schwächste: ' + rob(min.art).name + ' gegen ' + rob(min.gegner).name + ' ' + min.quote.toFixed(0) + ' %');
    }
  }
  for (const r of e.filter(r => r.stufe === 'gleich')) sag('Zwei gleich gute Automaten (' + rob(r.art).name + ' gegen ' + rob(r.art).name + '): im Schnitt 1 bis 3,5 Minuten', r.dauer >= 60 && r.dauer <= 210 && r.offen === 0, (r.dauer / 60).toFixed(2) + ' min');
  console.log('\nMit den Gefahren der Arenen (30 Kämpfe je Paarung)');
  for (const arena of ARENEN) for (const [profil, stufe, z] of [['ungenau', 'leicht', 75], ['geuebt', 'mittel', 55]]) {
    const l = eA.filter(r => r.arena === arena && r.stufe === stufe);
    sag(BK.ARENEN[arena].name + ', ' + profil + ' ' + stufe + ': jeder Roboter mindestens ' + z + ' %', ARTEN.every(a => mittel(l.filter(r => r.art === a)) >= z) && l.every(r => r.offen === 0),
      text(l) + '; ' + (l.reduce((s, r) => s + r.gefahren, 0) / l.length / 30).toFixed(1) + ' Gefahren je Kampf');
  }
  console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
