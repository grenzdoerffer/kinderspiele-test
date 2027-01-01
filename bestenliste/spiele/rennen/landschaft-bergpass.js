// Landschaft "Bergpass": schmale Bergstrasse mit zwei Spuren, Waenden direkt am Fahrbahnrand und Kehren.
// Bilder: bilder/bergpass/ (mit der lokalen KI erzeugt, siehe LIZENZEN.md).
// Die Welt ist "eng": eigene Breite und Spurenzahl (fahren.js, Technik.weltSetzen), eigene Streckenfuehrung und
// eigene Sterne (unten); Verkehr in beide Richtungen, Hindernisse und Rampen (bergverkehr.js). Waende: Zeichnen in
// hang.js, Beruehrung in fahren.js.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.bergpass = {

  name: 'Bergpass',
  schild: 'warnung',
  rampenMaterial: 'holz',

  // --- Eigenschaften der Welt (andere Welten haben diese Felder nicht: 2000 breit, 3 Spuren) ---
  schnell: true,                 // malt der Grafikchip direkt (gl-leinwand.js)
  scharf: true,                  // in hoher Schaerfe (spiel.js, bildBreite)
  voll: true,                    // bis zu jedem Bildpunkt des iPad 11 (Breite 2360)
  eng: true,
  strassenBreite: 1250,             // halbe Fahrbahnbreite
  spuren: 2,
  startblick: { mitte: 0.383, breit: 0.62 },   // Ladebild (ladewelt.js): Die Kamera steht nicht genau hinter dem eigenen Fahrzeug, die Fahrbahn ist schmaler
  spurMitten: [-0.5, 0.5],          // Mitte jeder Spur (1 = Fahrbahnrand)
  wiese: { farben: ['#5c8540', '#7ca653', '#4e7438', '#8d8a5c'] },

  // Eigene Fahrwerte (fahren.js): In den Kehren (Staerke um 7,5) haelt die Lenkung das Auto bis rund 84 km/h in der Spur,
  // darueber traegt es allmaehlich nach aussen. Sanfteres Gas, die Bremse packt nach und nach zu (in knapp 2 Sekunden zum
  // Stand). warn...: ab wann die Tempoanzeige orange wird (Grenztempo mal warnAb, Bremskraft, Vorausschau in Teilstuecken).
  fahren: { kmh: 120, rollen: 1, fliehkraft: 0.19, beschleunigung: 0.7, lenkWeich: 6.5, lenkFeder: 11, bremseStart: 0.35, bremseVoll: 0.7, bremseAnlauf: 0.6,
            warnAb: 0.95, warnBremse: 0.38, warnWeit: 100 },

  wand: {
    abstand: 1.07,                  // Lage der Wandflaeche (1 = Fahrbahnrand)
    fels: 2500,                     // Hoehe der Felswand auf der Bergseite (Welteinheiten)
    niedrig: 430,                   // niedrige Mauer am Fahrbahnrand (beide Seiten)
    stuetze: 7000,                  // Stuetzmauer unter der Strasse auf der Talseite
    bilder: { fels: 'bilder/bergpass/felswand-fein.webp', mauer: 'bilder/bergpass/steinmauer-fein.webp' },
    // Beruehrung (fahren.js): Stoss beim Aufprall (Tempoverlust je Querfahrt), Schleifen (Verlust je Sekunde,
    // auch in kurzen Luecken beim Abprallen), danach kurz schwaecheres Beschleunigen (nachZeit, nachFaktor)
    stossGrund: 0.015, stossJe: 0.16, stossAb: 0.3, stossMax: 0.45,
    schleifen: 0.9, schleifenDruck: 0.22, schleifenAnlauf: 0.4, schleifenLuecke: 0.25, nachZeit: 1.5, nachFaktor: 0.3, nachAb: 0.35, mindestTempo: 0.3,
    abprall: 0.3, abprallJe: 0.25, abprallMax: 0.9
  },

  panorama: 'bilder/bergpass/panorama-weit.webp',
  tal: 'bilder/bergpass/tal.webp',

  // echte Richtungen (hang.js): dreh = Teilstuecke je Bogenmass bei Staerke 1; Steigung 20 Prozent; Uebergaenge in
  // "weich" Teilstuecken; der Blick folgt der Steigung zur Haelfte; bergauf etwas langsamer, bergab schneller
  hang: { dreh: 200, steigung: 0.2, weich: 40, blick: 0.5, blickWeit: 40, hoehenZug: 1.6, etage: 4200, tempo: 0.06 },
  vorschaubild: 'bilder/bergpass/vorschau.webp',
  kachelbild: 'bilder/bergpass/kachel.webp',       // echtes Spielbild ohne Fahrzeug (pruefen-kacheln-bauen.js)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#a9c4de"/><path d="M2 36L20 12l9 12 8-10 21 22z" fill="#6c7f95"/><path d="M20 12l-6 8 5-2 3 4 4-2z" fill="#fff"/><path d="M1 49V20l18 29zM59 49V20L41 49z" fill="#8a7a60"/><path d="M22 49l6-18h4l6 18z" fill="#56555a"/>',

  hindernisse: { arten: {}, ereignisse: [], regeln: { maxKurve: 2.2, kurveUmkreis: 10, sichtVorher: 60, freiNachStart: 40, freiVorStart: 24 } },

  sterne: {
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#d97a10' },
    muster: []
  },

  farben: {
    himmelOben: '#6f9fce', himmelUnten: '#c3d6e6',
    nebel: '#b4c6d6',
    wolke: '#ffffff', wolkenAlpha: 0.5,
    gras: { hell: '#6f9a4a', dunkel: '#679244' },
    strasse: { hell: '#5b5a5e', dunkel: '#565559' },
    randstein: { hell: '#e8e4da', dunkel: '#dcd8ce' },
    linie: '#f6f4ee',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  horizont: [{ farbe: '#8da3bc', hoehe: 0.12, tempo: 0.0006, form: 'berge', wellen: [[2, 0.55, 0.15], [5, 0.35, 0.6]] }],
  wolkenTempo: 0.0003,

  // Leben am Himmel (himmelsleben.js)
  himmel: [
    { bild: 'bilder/bergpass/gondel.webp', art: 'seilbahn', von: [0.385, 0.078], bis: [0.545, 0.380], gross: 0.058, anzahl: 4, tempo: 0.022 },
    { bild: 'bilder/bergpass/gondel.webp', art: 'seilbahn', von: [0.930, 0.060], bis: [0.835, 0.350], gross: 0.050, anzahl: 4, tempo: 0.026 },
    { bild: 'bilder/bergpass/ballon-blau.webp', art: 'ballon', ort: 0.44, hoch: 0.30, gross: 0.100, tempo: 0.0006, hub: 0.030 },
    { bild: 'bilder/bergpass/ballon-rot.webp', art: 'ballon', ort: 0.62, hoch: 0.20, gross: 0.165, tempo: 0.0009, hub: 0.035 },
    { bild: 'bilder/bergpass/ballon-eibrot.webp', art: 'ballon', ort: 0.12, hoch: 0.31, gross: 0.24, tempo: 0.0006, hub: 0.020, links: true },
    { bild: 'bilder/bergpass/ballon-blau.webp', art: 'ballon', ort: 0.90, hoch: 0.23, gross: 0.150, tempo: 0.0008, hub: 0.030 },
    { bild: 'bilder/bergpass/gleitschirm.webp', art: 'gleiter', ort: 0.30, hoch: 0.24, gross: 0.105, tempo: 0.0005, hub: 0.05 },
    { bild: 'bilder/bergpass/gleitschirm.webp', art: 'gleiter', ort: 0.74, hoch: 0.31, gross: 0.080, tempo: -0.0004, hub: 0.04 },
    { bild: 'bilder/winterberge/adler-bewegt.webp', art: 'kreisen', ort: 0.52, hoch: 0.40, gross: 0.045, weit: 0.045, links: true, blatt: { spalten: 4, bilder: 16, tempo: 11 } },
    { bild: 'bilder/winterberge/adler-bewegt.webp', art: 'kreisen', ort: 0.20, hoch: 0.39, gross: 0.038, weit: 0.035, links: true, blatt: { spalten: 4, bilder: 16, tempo: 11 } },
    { bild: 'bilder/winterberge/adler-bewegt.webp', art: 'kreisen', ort: 0.80, hoch: 0.38, gross: 0.042, weit: 0.040, links: true, blatt: { spalten: 4, bilder: 16, tempo: 11 } }
  ],

  objekte: {},
  rand: [],

  // Rallyewagen mit weissen Streifen; die Maske faerbt den Lack in der Garagenfarbe
  fahrzeuge: {
    namen: { y: 0.80, b: 46 },     // Kennzeichen (zeichnen.js)
    kachel: true,
    breite: 100,
    fahrer: { feld: [113, 58, 407, 142],      // Heckscheibe: Fahrer und Beifahrer
      helme: [{ x: 167, y: 106, rx: 42, ry: 42, rand: 26, hals: 146, kipp: 0.2, schub: 4 }, { x: 343, y: 102, rx: 42, ry: 44, rand: 26, hals: 146, kipp: 0.2, schub: 4 }] },
    bremse: [[-0.35, 0.6, 7], [0.35, 0.6, 7]],
    flammen: { x: 26, y: -14 },
    rot: '#dc1c24',                 // kraeftiges Rallye-Rot (sonst gilt die Farbe aus autos.js)
    grau: 'bilder/bergpass/rallye-grau.webp',
    maske: 'bilder/bergpass/rallye-maske.webp',
    farbig: ['bilder/bergpass/rallye-rot.webp', 'bilder/bergpass/rallye-blau.webp', 'bilder/bergpass/rallye-gelb.webp'],
    verkehr: [],
    salto: { grau: 'bilder/bergpass/salto-rallye-grau.webp', maske: 'bilder/bergpass/salto-rallye-maske.webp', zelle: [430, 698], breiteRuhe: 400, spalten: 6, bilder: 12 }
  },

  // Fahrzeuge und Hindernisse (bergverkehr.js), Namen = Dateinamen
  bergBilder: ['heuwagen', 'bergbus', 'lkw-vorn', 'gelb-vorn', 'camper-vorn', 'steinschlag', 'felsbrocken', 'absperrung']
    .map(function (n) { return 'bilder/bergpass/' + n + '.webp'; })
};

// ---------------------------------------------------------------------------
// Streckenfuehrung (Serpentinen). Die Strasse hat echte Richtungen: je Teilstueck dreht sie um kurve/200 (Bogenmass).
// Hinauf 3 bis 4 Kehren, oben eine kurze flache Passhoehe, hinunter 3 bis 4 Kehren. Die Kehren wechseln die Richtung,
// die Beine dazwischen sind gerade oder nur leicht geschwungen (immer als Paar, die Richtung bleibt erhalten).
// Die Hoehen setzt hoehenSetzen: Start und Ziel flach, sonst 20 Prozent Steigung bzw. Gefaelle.
// ---------------------------------------------------------------------------
Rennen.Landschaften.bergpass.fuehrungFuer = function (nummer, basis) {
  var Z = Rennen.Zufallsstrecke, W = Rennen.Werkzeug, H = Rennen.Landschaften.bergpass.hang;
  var zufall = W.zufallsfolge(Z.samen(nummer, 300));
  function ganz(a, b) { return a + Math.floor(zufall() * (b - a + 1)); }
  var rauf = ganz(3, 4), runter = ganz(3, 4), seite = zufall() < 0.5 ? -1 : 1, k;
  var abschnitte = [[38, 60, 38, 0, 0, 'Start gerade']];
  var langR = ganz(1, rauf - 1), langT = ganz(1, runter - 1);       // je Richtung ein langes Bein zum Ueberholen

  function gerade(l, name) { abschnitte.push([20, Math.max(10, l - 40), 20, 0, 0, name || 'Gerade']); }
  // Bein zwischen zwei Kehren: gerade oder leicht geschwungen
  function bein(lang) {
    var l = lang ? ganz(300, 350) : ganz(130, 200), s, st;
    if (lang) { gerade(l, 'lange Gerade'); return; }
    if (zufall() < 0.5) { gerade(l); return; }
    s = zufall() < 0.5 ? -1 : 1; st = ganz(6, 9) / 10;
    var m = Math.max(12, Math.round(l / 2) - 50);
    abschnitte.push([25, m, 25, s * st, 0, 'Bogen'], [25, m, 25, -s * st, 0, 'Bogen']);
  }
  // Kehre: Staerke um 7,5; die Mitte so lang, dass die Drehung 176 bis 184 Grad betraegt
  function kehre() {
    var st = ganz(72, 78) / 10, grad = ganz(176, 184);
    var mitte = Math.round(grad * Math.PI / 180 * H.dreh / st - 34 / 3 - 34 / 2);
    abschnitte.push([34, mitte, 34, seite * st, 0, 'Kehre ' + (seite > 0 ? 'rechts' : 'links')]);
    seite = -seite;
  }
  gerade(ganz(110, 150));                                             // Anfahrt
  var anfang = abschnitte.length - 1;
  for (k = 0; k < rauf; k++) { kehre(); if (k < rauf - 1) bein(k + 1 === langR); }
  gerade(ganz(130, 170), 'Anstieg zum Pass');
  var passAnfang = abschnitte.length;
  gerade(ganz(110, 140), 'Passhoehe');
  var passEnde = abschnitte.length;
  gerade(ganz(130, 170), 'Abfahrt vom Pass');
  for (k = 0; k < runter; k++) { kehre(); if (k < runter - 1) bein(k + 1 === langT); }
  gerade(ganz(150, 190), 'Talfahrt');
  var talEnde = abschnitte.length;
  abschnitte.push([45, 75, 45, 0, 0, 'Ausrollen zur Zielgeraden']);

  // Anstieg und Abfahrt gleich lang machen (beide dann rund 20 Prozent)
  function laengeVon(von, bis) { var n = 0, i; for (i = von; i < bis; i++) n += abschnitte[i][0] + abschnitte[i][1] + abschnitte[i][2]; return n; }
  var diff = laengeVon(anfang + 1, passAnfang) - laengeVon(passEnde, talEnde);
  if (diff > 0) abschnitte[talEnde - 1][1] += diff; else abschnitte[passAnfang - 1][1] -= diff;

  var f = Z.fuehrung(nummer, abschnitte, basis, 0);
  f.name = 'Bergpass';
  f.kehrenRauf = rauf; f.kehrenRunter = runter; f.kehren = rauf + runter;
  function laenge(bis) { var n = 0, i; for (i = 0; i < bis; i++) n += abschnitte[i][0] + abschnitte[i][1] + abschnitte[i][2]; return n; }
  f.hoehenMarken = { anfang: laenge(anfang + 1), passAnfang: laenge(passAnfang), passEnde: laenge(passEnde), ende: laenge(talEnde) };
  return f;
};

// Steigungen je Teilstueck (Anteil) und daraus die Hoehen. Uebergaenge ueber "weich" Teilstuecke, ohne Knick.
Rennen.Landschaften.bergpass.hoehenSetzen = function (strecke, daten) {
  var teile = strecke.teile, N = teile.length, L = strecke.segLaenge, M = daten.hoehenMarken, H = daten.hang;
  var st = new Float64Array(N), i, rampe = H.weich;
  function stueck(von, bis, wert) {
    for (var n = von; n < bis; n++) {
      var a = Math.min(1, (n - von) / rampe), b = Math.min(1, (bis - 1 - n) / rampe), w = Math.min(a, b);
      st[n] = wert * (w * w * (3 - 2 * w));
    }
  }
  var rauf = 0, runter = 0;
  stueck(M.anfang, M.passAnfang, 1);
  stueck(M.passEnde, M.ende, -1);
  for (i = 0; i < N; i++) if (st[i] > 0) rauf += st[i]; else runter -= st[i];
  var y = 0;
  for (i = 0; i < N; i++) {
    st[i] *= H.steigung * (st[i] < 0 ? rauf / runter : 1);
    teile[i].p1.welt.y = y;
    y += st[i] * L;
    teile[i].p2.welt.y = y;
  }
  teile[N - 1].p2.welt.y = 0;
  strecke.steigung = st;
};

// Sterne: nur auf den beiden Spurmitten, nie in Kehren (dort hat man genug zu tun)
Rennen.Landschaften.bergpass.sterneSetzen = function (strecke, daten, regeln) {
  var W = Rennen.Werkzeug, T = Rennen.Technik;
  var teile = strecke.teile, N = teile.length, R = daten.hindernisse.regeln;
  var zufall = W.zufallsfolge(daten.inhaltSamen);
  var spuren = daten.spurMitten, ziel = regeln.sterneProRunde, belegt = [], versuche = 0, spur = 0, an, anzahl, abstand, wechsel, ende, q, j, t, d, frei;
  while (strecke.sterne.length < ziel && versuche++ < 4000) {
    wechsel = zufall() < 0.35;
    anzahl = wechsel ? 9 : 6; abstand = wechsel ? 5 : 4;
    an = Math.floor(zufall() * N);
    ende = (anzahl - 1) * abstand;
    d = (an - strecke.ziellinie + N) % N;
    if (d < R.freiNachStart || d + ende > N - R.freiVorStart) continue;
    frei = true;
    for (q = -20; frei && q <= ende + 10; q++) if (Math.abs(teile[(an + q + N) % N].kurve) > 3.6) frei = false;
    for (q = 0; frei && q < belegt.length; q++) if (an < belegt[q][1] + 45 && an + ende > belegt[q][0] - 45) frei = false;
    if (!frei) continue;
    belegt.push([an, an + ende]);
    spur = 1 - spur;                                   // beide Spuren abwechselnd
    for (j = 0; j < anzahl; j++) {
      t = j / (anzahl - 1);
      var x = spuren[spur];
      if (wechsel) x += (spuren[1 - spur] - x) * t * t * (3 - 2 * t);
      var s = { id: strecke.sterne.length, x: x, seg: (an + j * abstand) % N, z: ((an + j * abstand) % N) * strecke.segLaenge,
                treffer: daten.sterne.art.treffer * T.breitenFaktor };
      teile[s.seg].sterne.push(s);
      strecke.sterne.push(s);
    }
  }
};

// Hang je Teilstueck: auf welcher Seite der Berg liegt (berg[0] links, berg[1] rechts, 0 = Talseite, 1 = Bergseite),
// wie hoch dort der Fels ist und wie tief die Stuetzmauer auf der Talseite reicht. Hinauf liegt der Berg innen an der
// naechsten Kehre, hinunter aussen; der Wechsel geschieht weich in der Kehre, auf der Passhoehe und am Anfang/Ende.
Rennen.Landschaften.bergpass.wandHoehen = function (strecke, daten) {
  var teile = strecke.teile, N = teile.length, D = daten.wand, M = daten.hoehenMarken;
  var p = Rennen.Zufallsstrecke.samen(daten.nummer || 0, 7) / 4294967296 * 6.28;
  var links = new Float64Array(N), kehrNah = new Float64Array(N), n, q, k, lauf = [], i, s;
  // Kehren: zusammenhaengende Stuecke mit scharfer Kurve
  for (n = 0; n < N; n++) {
    if (Math.abs(teile[n].kurve) < 4.5) continue;
    var w = lauf[lauf.length - 1];
    if (w && n - w[1] <= 2 && Math.sign(teile[n].kurve) === w[2]) w[1] = n; else lauf.push([n, n, Math.sign(teile[n].kurve)]);
  }
  // Berg auf der linken Seite? (1 ja, 0 nein). Vor der ersten Kehre: innen an ihr (hinauf).
  var oben = M.passAnfang, unten = M.passEnde, erste = lauf.length ? lauf[0][2] : 1;
  var rauf = lauf.filter(function (l) { return l[0] < oben; }).length;
  var seite = erste < 0 ? 1 : 0, kante = 0, wechsel = [];
  for (i = 0; i < rauf; i++) wechsel.push([(lauf[i][0] + lauf[i][1]) / 2, 1]);       // in jeder Kehre tauschen
  wechsel.push([(oben + unten) / 2, 1]);                                            // auf der Passhoehe tauschen
  for (i = rauf; i < lauf.length; i++) wechsel.push([(lauf[i][0] + lauf[i][1]) / 2, 1]);
  var aktuell = seite, wi = 0;
  for (n = 0; n < N; n++) {
    var v = aktuell;
    if (wi < wechsel.length) {
      var t = (n - (wechsel[wi][0] - 45)) / 90;
      if (t >= 0) { t = Math.min(1, t); t = t * t * (3 - 2 * t); v = aktuell + (1 - 2 * aktuell) * t; if (t >= 1) { aktuell = 1 - aktuell; wi++; v = aktuell; } }
    }
    links[n] = v;
  }
  // Am Ende und Anfang der Runde auf denselben Wert blenden (nahtlos)
  var anfangsWert = links[0], endWert = links[N - 1];
  for (n = N - 120; n < N; n++) { var u = (n - (N - 120)) / 119; links[n] = links[n] + (anfangsWert - endWert) * u * u * (3 - 2 * u); }
  // Naehe zur Kehre: 1 in der Kehre, davor ueber 80 Teilstuecke weich, danach ueber 40
  lauf.forEach(function (l) {
    for (var m = l[0] - 80; m <= l[1] + 40; m++) {
      var x = m < l[0] ? (m - (l[0] - 80)) / 70 : m > l[1] ? 1 - (m - l[1]) / 40 : 1;
      x = Math.max(0, Math.min(1, x));
      var j = (m + N) % N;
      kehrNah[j] = Math.max(kehrNah[j], x * x * (3 - 2 * x));
    }
  });
  function welle(n) {   // nahtlos ueber die Runde
    var u = n / N * 6.28318;
    return 0.16 * Math.sin(u * 31 + p) + 0.09 * Math.sin(u * 83 + p * 2.7) + 0.05 * Math.sin(u * 191 + p);
  }
  var wand = { hoch: [new Float32Array(N), new Float32Array(N)], sockel: null, berg: [new Float32Array(N), new Float32Array(N)],
               tief: [new Float32Array(N), new Float32Array(N)] };
  for (n = 0; n < N; n++) {
    // Passhoehe und Start: Fels niedrig
    var pass = Math.max(0, 1 - Math.max(0, Math.abs(n - (oben + unten) / 2) - (unten - oben) / 2) / 70);
    var start = Math.max(0, 1 - Math.min(n, N - n) / 170);
    var offen = Math.max(pass, start * 0.75);
    for (s = 0; s < 2; s++) {
      var berg = s === 0 ? links[n] : 1 - links[n];
      // innen an der Kehre sehr niedrig, aussen etwas hoeher
      var innen = 0, m2;
      for (m2 = -20; m2 <= 20; m2 += 10) { var kk = teile[(n + m2 + N) % N].kurve * (s === 0 ? -1 : 1); if (kk > 4) innen = 1; }
      var hoch = (D.fels * (1 + welle(n + s * 53))) * berg * (1 - kehrNah[n] * (innen ? 0.92 : 0.62)) * (1 - offen * 0.75);
      wand.hoch[s][n] = hoch;
      wand.berg[s][n] = berg;
      wand.tief[s][n] = D.stuetze * (1 - berg);
    }
  }
  strecke.wandH = wand;
};
