// Pruefwerkzeug (wird im Spiel NICHT geladen): Kunststuecke im Sprung (kunststuecke.js, steuerung.js, rampen.js).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-kunststuecke.js   -> muss "GESAMT: OK" melden
//   1. Rechenteil (Ablauf, Vormerken, Sterne, Landung)
//   2. Eingabe: Sprung-Knoepfe auf der Rampe und in der Luft; Gehaltenes loest nichts aus, neues Druecken schon;
//      zu langsam und seitlich herunter; nach der Landung Gas rechts, Lenken links erst neu
//   3. Im Spiel: Sterne und Turbo, Wackler mit genau einmal minus 20 Prozent, gleich bei 30, 60 und 120 Bildern,
//      ohne Druecken derselbe Sprung wie vor den Kunststuecken (Vergleich mit dem Stand in git)
// Echte Touch-Ereignisse im Browser prueft pruefen-kunststuecke-touch.js.
const vm = require('vm'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const VORHER = 'f37ed4d';      // Rennen 6.7, ohne Kunststuecke
let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };

// --- eine Spielwelt mit nachgebautem Bildschirm ----------------------------------------------------
function welt(alt) {
  const horcher = {}, klassen = new Set();
  const merken = ziel => (art, f) => (horcher[ziel + art] = horcher[ziel + art] || []).push(f);
  // iPad quer 1180 x 820: links die Lenkfelder, rechts Bremse und Gas
  const kasten = (l, o, r, u) => ({ left: l, top: o, right: r, bottom: u });
  const RECHTECKE = { lenkpad: kasten(18, 620, 376, 798), pedalpad: kasten(834, 590, 1162, 798), 'knopf-links': kasten(18, 620, 190, 798),
    'knopf-rechts': kasten(204, 620, 376, 798), 'knopf-bremse': kasten(834, 683, 927, 798), 'knopf-gas': kasten(941, 590, 1162, 798),
    'sprung-schraube': kasten(18, 593, 376, 798), 'sprung-salto': kasten(822, 593, 1162, 798) };
  const elemente = {};
  const element = id => elemente[id] = elemente[id] || { id, nodeType: 1, hasAttribute: () => false, className: '', getBoundingClientRect: () => RECHTECKE[id] || kasten(0, 0, 0, 0),
    classList: { toggle: (k, an) => an ? klassen.add(k) : klassen.delete(k), remove: k => klassen.delete(k), contains: k => klassen.has(k) } };
  const umfeld = { console, Math, innerWidth: 1180, innerHeight: 820, getComputedStyle: () => ({}),
    addEventListener: merken('w:'), document: { getElementById: element, addEventListener: merken('d:') } };
  umfeld.window = umfeld;
  vm.createContext(umfeld);
  const lies = d => alt ? execFileSync('git', ['show', VORHER + ':spiele/rennen/' + d], { encoding: 'utf8', maxBuffer: 1e7, cwd: __dirname })
    : fs.readFileSync(path.join(__dirname, d), 'utf8');
  const seite = lies(['index', 'html'].join('.'));
  ['werkzeug', 'schwierigkeit', 'strecke-daten', ...seite.match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte',
    ...(alt ? [] : ['kunststuecke']), 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'steuerung']
    .forEach(d => vm.runInContext(lies(d + '.js'), umfeld, { filename: d }));
  const R = umfeld.Rennen;
  R.Eingabe.start();
  R.Eingabe.setzeModus('tasten');

  const ereignis = (ziel, art, daten) => (horcher[ziel + art] || []).forEach(f => f(Object.assign({ type: art, preventDefault() {}, target: element('buehne') }, daten)));
  const finger = new Map();
  const touch = (art, id, x, y) => {
    const t = { identifier: id, clientX: x, clientY: y, target: element('buehne') };
    if (art === 'touchend') finger.delete(id); else finger.set(id, t);
    ereignis('d:', art, { touches: [...finger.values()], changedTouches: [t] });
  };
  const mitte = id => { const r = RECHTECKE[id]; return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; };
  return { R, klassen, E: R.Eingabe,
    ab: (id, feld) => touch('touchstart', id, ...(Array.isArray(feld) ? feld : mitte('knopf-' + feld))),
    los: id => touch('touchend', id, 0, 0),
    zieh: (id, feld) => touch('touchmove', id, ...mitte('knopf-' + feld)),
    taste: (art, code, repeat) => ereignis('w:', art, { keyCode: code, repeat: !!repeat }) };
}

// Ein Rennen ohne Gegner und Verkehr, der Spieler kurz vor der ersten Rampe
function rennen(w, tempoAnteil, neben) {
  const R = w.R, T = R.Technik, nr = 1234, land = R.LandschaftWahl.fuer(nr);
  const daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nr, land, R.Daten.sommer), land);
  const s = R.Strecke.bauen(daten, T), regeln = R.Niveau.regeln(5);
  R.Inhalte.setzen(s, daten, regeln);
  const lauf = R.Rennlauf.neu(s, regeln, 7), z = lauf.spieler, r = s.rampen[0];
  lauf.gegner.length = 0; lauf.verkehr.length = 0; lauf.autos = [z];
  lauf.phase = 'rennen'; lauf.letzteRunde = 1;
  z.weg = r.seg * s.segLaenge - s.ziellinie * s.segLaenge - 1500; z.x = r.x + (neben || 0); z.tempo = T.hoechstTempo * (tempoAnteil || 1);
  z.runde = 1;
  return { lauf, z };
}

// Bis zum Absprung (mit dem, was gerade gedrueckt ist), dann der Flug: plan(t, z) wird vor jedem Bild aufgerufen
function fliege(w, p, bild, plan) {
  const E = w.E, meldungen = [];
  let t = 0, i;
  for (i = 0; i < 600 && !p.z.flug; i++) w.R.Rennlauf.aktualisiere(p.lauf, E, bild);
  if (!p.z.flug) throw new Error('kein Absprung');
  const vor = { tempo: p.z.tempo, sterne: p.z.sterneGesamt };
  for (i = 0; i < 600 && p.z.flug; i++, t += bild) {
    if (plan) plan(Math.round(t * 1000) / 1000, p.z);
    w.R.Rennlauf.aktualisiere(p.lauf, E, bild);
  }
  for (const e of p.lauf.ereignisse) meldungen.push(e);
  return { vor, meldungen, dauer: t };
}
const zeitpunkt = (t, soll, bild) => t >= soll - bild / 2 && t < soll + bild / 2;

// Bis die Sprung-Knoepfe erscheinen (das Auto ist auf der Rampe, noch nicht in der Luft)
function bisRampe(w, p) {
  for (let i = 0; i < 600 && !w.E.sprung; i++) w.R.Rennlauf.aktualisiere(p.lauf, w.E, 1 / 60);
  return w.E.sprung && !p.z.flug && !!p.z.aufRampe;
}
const weiter = (w, p, n) => { for (let i = 0; i < n; i++) w.R.Rennlauf.aktualisiere(p.lauf, w.E, 1 / 60); };
const art = p => p.z.kunst.laeuft && p.z.kunst.laeuft.art;
const still = E => !E.links && !E.rechts && !E.gas && !E.bremse && !E.sprung && !E.kunst.length;

// --- 1. Rechenteil ------------------------------------------------------------------------------
{
  const K = welt().R.Kunststuecke;
  let k = K.neu();
  K.druck(k, 'salto-vor'); K.druck(k, 'schraube-links'); K.druck(k, 'schraube-rechts');
  K.schritt(k, K.DAUER * 2);
  sag('genau eines wird vorgemerkt, der letzte Druck gilt', k.fertig.join() === 'salto-vor,schraube-rechts', k.fertig.join());
  sag('Sterne: 1, neues 2, gleiches 1', K.sterne(['salto-vor', 'schraube-links', 'salto-vor']) === 4);
  k = K.neu(); K.druck(k, 'salto-vor'); K.schritt(k, K.DAUER * 0.9);
  let e = K.landen(k);
  sag('ab 85 Prozent zaehlt die Drehung noch', !e.wackelig && e.sterne === 1);
  k = K.neu(); K.druck(k, 'salto-vor'); K.schritt(k, K.DAUER); K.druck(k, 'schraube-links'); K.schritt(k, K.DAUER * 0.5);
  e = K.landen(k);
  sag('Wackler: Fertiges zaehlt trotzdem', e.wackelig && e.sterne === 1 && e.fertig.length === 1);
}

// --- 2. Eingabe ---------------------------------------------------------------------------------
{
  let w = welt(), p = rennen(w, 1, 0.15), e;      // etwas rechts, denn das gehaltene linke Feld lenkt
  w.ab(1, 'gas'); w.ab(2, 'links');
  sag('vor der Rampe normale Felder', !w.E.sprung && !w.klassen.has('sprung'));
  sag('auf der Rampe erscheinen die Sprung-Knoepfe', bisRampe(w, p) && w.klassen.has('sprung'));
  sag('... gehaltenes Gas und Lenken wirken dort weiter', w.E.gas && w.E.links);
  let inLuft = null;
  e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.3, 1 / 60)) inLuft = w.E.gas && w.E.links; });
  sag('beim Auffahren Gehaltenes loest nichts aus und wirkt in der Luft weiter', !e.meldungen.includes('kunst') && inLuft && !p.z.wackler);
  sag('Landung: normale Felder, Gas rechts bleibt, links erst nach neuem Druecken', !w.klassen.has('sprung') && w.E.gas && !w.E.links);
  w.los(2); w.ab(3, 'links');
  sag('... neu gedrueckt lenkt es wieder', w.E.links);
  w.los(3); w.los(1);
  sag('nach dem Loslassen haengt nichts', still(w.E));

  // Druck auf der Rampe: beginnt beim Absprung
  for (const [feld, soll] of [['rechts', 'schraube-rechts'], ['gas', 'salto-vor'], ['bremse', 'salto-vor']]) {
    w = welt(); p = rennen(w); bisRampe(w, p);
    const tempo = p.z.tempo;
    w.ab(5, feld);
    const wirkt = w.E.links || w.E.rechts || w.E.gas || w.E.bremse;
    weiter(w, p, 1);
    const vorher = p.z.flug ? null : art(p);
    for (let i = 0; i < 100 && !p.z.flug; i++) weiter(w, p, 1);
    sag('Druck auf der Rampe (' + feld + '): lenkt/bremst/beschleunigt nicht, ' + soll + ' beginnt beim Absprung',
      !wirkt && !vorher && art(p) === soll && p.z.kunst.laeuft.p < 0.05 && p.z.tempo <= tempo, art(p));
    fliege(w, p, 1 / 60);
    sag('... bei der Landung noch gehalten (' + feld + '): ' + (soll === 'salto-vor' ? 'gibt Gas' : 'wirkt nicht'),
      !w.E.links && !w.E.rechts && !w.E.bremse && w.E.gas === (soll === 'salto-vor'));
    w.los(5);
    sag('... danach haengt nichts', still(w.E));
  }

  // Richtung der Schraube nach der letzten Lenkung
  w = welt(); p = rennen(w);
  w.ab(2, 'links'); w.los(2); bisRampe(w, p); w.ab(5, 'rechts');
  for (let i = 0; i < 100 && !p.z.flug; i++) weiter(w, p, 1);
  sag('zuletzt links gelenkt: Schraube links herum', art(p) === 'schraube-links', art(p));

  // beide nacheinander, Druck in der Luft
  w = welt(); p = rennen(w); bisRampe(w, p); w.ab(1, 'links'); w.los(1);
  e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.15, 1 / 60)) { w.ab(2, 'bremse'); } });
  sag('erst Schraube auf der Rampe, dann Salto in der Luft', p.lauf.kunstMeldung.fertig.join() === 'schraube-rechts,salto-vor', p.lauf.kunstMeldung.fertig.join());
  weiter(w, p, 1);
  sag('nach dem Sprung: Finger vom Salto-Knopf gibt Gas', w.E.gas && !w.E.bremse);
  w.zieh(2, 'gas'); w.zieh(2, 'bremse');
  sag('... war er einmal auf Gas, bremst er auf der Bremse wieder', w.E.bremse && !w.E.gas);
  w.los(2);
  sag('... danach haengt nichts', still(w.E));

  // zu langsam ueber die Rampe
  w = welt(); p = rennen(w, 0.27);
  let gezeigt = false;
  for (let i = 0; i < 900; i++) { weiter(w, p, 1); gezeigt = gezeigt || w.E.sprung; }
  sag('zu langsam: kein Umschalten, kein Sprung', !gezeigt && !p.z.spruenge);
  w = welt(); p = rennen(w); w.ab(1, 'gas'); bisRampe(w, p); w.ab(5, 'rechts');
  p.z.tempo = w.R.Technik.hoechstTempo * 0.2; w.los(1); weiter(w, p, 1);
  sag('auf der Rampe zu langsam geworden: sofort normale Felder, Druck verfaellt', !w.E.sprung && !w.klassen.has('sprung') && !w.E.kunst.length && !w.E.rechts);
  w.los(5);
  sag('... danach haengt nichts', still(w.E));

  // seitlich herunter
  for (const feld of ['rechts', 'bremse']) {
    w = welt(); p = rennen(w); bisRampe(w, p); w.ab(5, feld);
    p.z.x += 0.8; weiter(w, p, 1);
    sag('seitlich herunter (' + feld + '): normale Felder, Druck verfaellt, ' + (feld === 'bremse' ? 'Finger rechts gibt Gas' : 'Finger links wirkt nicht'),
      !w.E.sprung && !p.z.flug && !w.E.kunst.length && w.E.gas === (feld === 'bremse') && !w.E.rechts && !w.E.bremse);
    w.los(5);
    sag('... danach haengt nichts', still(w.E));
  }
  w = welt(); p = rennen(w); w.ab(2, 'rechts'); p.z.x -= 0.1; bisRampe(w, p); p.z.x += 0.8; weiter(w, p, 1);
  sag('seitlich herunter mit gehaltener Lenkung: sie lenkt weiter', !w.E.sprung && w.E.rechts);

  // Abbruch mitten im Sprung
  w = welt(); p = rennen(w); bisRampe(w, p); w.ab(5, 'gas'); w.E.loslassen();
  sag('Abbruch (Zurueck, Drehen, App weg): normale Felder, nichts gedrueckt', !w.klassen.has('sprung') && still(w.E));
  p = rennen(w);
  sag('... naechstes Rennen beginnt mit normalen Feldern', (weiter(w, p, 2), !w.E.sprung && !w.klassen.has('sprung')));

  // Pfeiltasten: wie in 6.8 nur in der Luft
  for (const [code, soll] of [[37, 'schraube-links'], [39, 'schraube-rechts'], [38, 'salto-vor'], [40, 'salto-rueck']]) {
    w = welt(); p = rennen(w);
    let ist = null;
    fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.2, 1 / 60)) w.taste('keydown', code); if (zeitpunkt(t, 0.3, 1 / 60)) ist = art(p); });
    const nach = w.E.links || w.E.rechts || w.E.bremse;
    w.taste('keyup', code);
    sag('Pfeiltaste ' + code + ' = ' + soll, ist === soll && !nach, ist);
  }

  // Neigung: links tippen = Schraube (Richtung nach der Lenkung), rechts tippen = Salto vorwaerts; auch auf der Rampe
  for (const modus of ['lenkrad', 'kippen']) {
    for (const [lenk, punkt, soll] of [[0, [200, 300], 'schraube-rechts'], [-0.5, [200, 700], 'schraube-links'], [0.5, [200, 700], 'schraube-rechts'], [0, [900, 300], 'salto-vor'], [-1, [900, 700], 'salto-vor']]) {
      for (const wo of ['Rampe', 'Luft']) {
        w = welt(); p = rennen(w); w.E.setzeModus(modus);
        let ist = null;
        if (wo === 'Rampe') { bisRampe(w, p); w.E.lenkAnalog = lenk; w.ab(8, punkt); }
        const bremst = w.E.bremse;
        fliege(w, p, 1 / 60, t => {
          if (wo === 'Luft' && zeitpunkt(t, 0.2, 1 / 60)) { w.E.lenkAnalog = lenk; w.ab(8, punkt); }
          if (zeitpunkt(t, 0.3, 1 / 60)) ist = art(p);
        });
        sag(modus + ', ' + wo + ': Tippen x=' + punkt[0] + ', Lenkung ' + lenk + ' = ' + soll, ist === soll && !bremst && !w.E.bremse, ist);
        w.los(8);
        if (!still(w.E)) sag(modus + ': haengt', false);
      }
    }
    w = welt(); p = rennen(w); w.E.setzeModus(modus);
    const e2 = fliege(w, p, 1 / 60, () => { w.E.lenkAnalog = 1; });
    sag(modus + ': Neigen allein loest nichts aus', !e2.meldungen.includes('kunst'));
  }
}

// --- 3. Im Spiel --------------------------------------------------------------------------------
{
  // Sterne und Turbo: zwei Kunststuecke geben 3 Sterne, bei 8 gesammelten also Turbo
  let w = welt(), p = rennen(w);
  p.z.sterne = p.lauf.regeln.turbo.sterne - 2;
  p.z.sterneGeholt.fill(1);                                  // keine Luftsterne, nur die Kunststuecke zaehlen
  let e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.05, 1 / 60)) w.ab(1, 'gas'); if (zeitpunkt(t, 0.15, 1 / 60)) w.ab(2, 'links'); });
  sag('Salto + Schraube = 3 Sterne und Turbo', p.z.sterneGesamt - e.vor.sterne === 3 && p.z.turbo > 0 && p.z.sterne === 1 && e.meldungen.includes('turbo'),
    (p.z.sterneGesamt - e.vor.sterne) + ' Sterne, Zaehler ' + p.z.sterne);
  sag('Meldung', p.lauf.kunstMeldung.fertig.join() === 'salto-vor,schraube-rechts' && !p.lauf.kunstMeldung.wackelig);

  // Wackler: kurz vor der Landung gedrueckt
  w = welt(); p = rennen(w);
  e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.8, 1 / 60)) w.ab(1, 'gas'); });
  const direkt = p.z.tempo;
  sag('Wackler: Tempo genau einmal minus 20 Prozent', Math.abs(direkt - e.vor.tempo * 0.8) < 1e-6 && p.z.wackler > 0.5 && p.lauf.kunstMeldung.wackelig,
    Math.round(e.vor.tempo) + ' -> ' + Math.round(direkt));
  sag('Wackler: kein Schleudern, kein Unfall', p.z.schleudern === 0 && p.z.rutschen === 0);
  w.los(1);                                                  // ohne Gas rollt das Auto nur aus
  const ausrollen = w.R.Technik.ausrollen * w.R.Technik.fahrenNormal.rollen;
  for (let i = 0; i < 42; i++) w.R.Rennlauf.aktualisiere(p.lauf, w.E, 1 / 60);
  sag('Wackler: danach kein weiterer Abzug, nach 0,6 s vorbei', Math.abs(p.z.tempo - (direkt + ausrollen * 0.7)) < Math.abs(ausrollen) * 0.05 && p.z.wackler === 0);
  w.ab(2, 'links'); const x0 = p.z.x; for (let i = 0; i < 20; i++) w.R.Rennlauf.aktualisiere(p.lauf, w.E, 1 / 60);
  sag('Lenken geht nach dem Wackler', p.z.x < x0 - 0.02);

  // gleich bei 30, 60 und 120 Bildern
  const ergebnisse = [1 / 30, 1 / 60, 1 / 120].map(b => {
    const liste = [];
    for (const zeiten of [[0.1, 0.2], [0.1, 0.6], [0.5, null], [0.7, null]]) {
      const v = welt(), q = rennen(v);
      const r = fliege(v, q, b, t => {
        if (zeitpunkt(t, zeiten[0], b)) v.ab(1, 'gas');
        if (zeiten[1] && zeitpunkt(t, zeiten[1], b)) v.ab(2, 'links');
      });
      liste.push({ s: q.z.sterneGesamt - r.vor.sterne, w: !!q.lauf.kunstMeldung.wackelig, f: q.lauf.kunstMeldung.fertig.join(), t: Math.round(q.z.tempo) });
    }
    return liste;
  });
  // Tempo auf 1 Prozent genau: der Absprung selbst faellt je nach Bildrate um ein Bild frueher oder spaeter (war schon so)
  const gleichWie = (a, b) => a.every((x, i) => x.s === b[i].s && x.w === b[i].w && x.f === b[i].f && Math.abs(x.t - b[i].t) <= x.t * 0.01);
  sag('gleiches Ergebnis bei 30, 60 und 120 Bildern', gleichWie(ergebnisse[0], ergebnisse[1]) && gleichWie(ergebnisse[1], ergebnisse[2]),
    ergebnisse[1].map(x => (x.f || '-') + (x.w ? ' Wackler' : '') + ' ' + x.s + ' Sterne').join('; '));

  // ohne Druecken derselbe Sprung wie vorher
  function bahn(alt, bild, tempo) {
    const v = welt(alt), spur = [];
    if (!alt) {          // Fahrwerte von damals (120 km/h, seit 11.8 sind es 140), damit nur der Sprung verglichen wird
      const T = v.R.Technik; T.kmh = 120; T.tempoSetzen(120); v.R.Schwierigkeit.stufen.mittel.fliehkraft = 0.33;
      Object.assign(T.fahrenNormal, { rollen: 1, bremseStart: 1, bremseVoll: 1, bremseAnlauf: 1 });
    }
    const q = rennen(v, tempo);
    v.ab(1, 'gas'); v.ab(2, 'rechts');   // bis einschliesslich Landung
    for (let i = 0, war = false; i < 4 / bild && !(war && !q.z.flug); i++) {
      war = !!q.z.flug;
      v.R.Rennlauf.aktualisiere(q.lauf, v.E, bild);
      spur.push([q.z.weg, q.z.x, q.z.hoehe, q.z.tempo, q.z.sterneGesamt, q.z.flug ? 1 : 0]);
    }
    return JSON.stringify(spur);
  }
  let gleich = true;
  for (const b of [1 / 30, 1 / 60, 1 / 120]) for (const t of [0.45, 1, 1.28]) if (bahn(true, b, t) !== bahn(false, b, t)) gleich = false;
  sag('ohne neues Druecken derselbe Sprung wie vorher (3 Tempi, 30/60/120 Bilder, Gas und Lenken gehalten)', gleich);
}

console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
