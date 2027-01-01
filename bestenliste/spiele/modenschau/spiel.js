(function () {
  'use strict';
  var ANHANG = '?v=202701011427';
  var SPEICHER = 'kinderspiele.modenschau.looks';
  var HOECHSTENS = 60;
  var REITER = [['frisur', 'Frisur'], ['kopfschmuck', 'Kopf'], ['oberteil', 'Oberteil'], ['unterteil', 'Unterteil'], ['kleid', 'Kleid'],
    ['schuhe', 'Schuhe'], ['extras', 'Extras']];
  // Unterkategorien je Reiter: [Kennung (Feld "sorte" in teile.js), Name]
  var SORTEN = {
    frisur: [['offen', 'Offen'], ['gebunden', 'Gebunden']],
    kopfschmuck: [['schmuck', 'Haarschmuck'], ['hut', 'Hüte'], ['muetze', 'Mützen']],
    oberteil: [['shirt', 'Blusen und Shirts'], ['pulli', 'Pullis'], ['jacke', 'Jacken']],
    unterteil: [['hose', 'Hosen'], ['rock', 'Röcke']],
    kleid: [['kurz', 'Kurz'], ['lang', 'Lang'], ['anzug', 'Einteiler']],
    schuhe: [['flach', 'Flach'], ['fein', 'Elegant'], ['stiefel', 'Stiefel']]
  };
  // Ausklappmenü bei den Extras: [Kennung, Name, Gruppe, Sorten]; eine Klappe ist offen.
  // Aus jeder Gruppe darf ein Teil gleichzeitig getragen werden.
  var KLAPPEN = [['brille', 'Brillen', 'brille', 'brille'], ['maske', 'Masken', 'brille', 'maske'], ['kette', 'Ketten', 'kette', 'kette'], ['schal', 'Schals und Tücher', 'kette', 'schal'],
    ['ohrringe', 'Ohrringe', 'ohrringe', ''], ['ruecken', 'Flügel und Umhänge', 'ruecken', ''], ['tasche', 'Taschen und mehr', 'tasche', '']];
  var sorte = {}, klappe = 'brille'; // sorte: Reiter → gewählte Unterkategorie (fehlt: alle)
  var GRUPPEN = ['frisur', 'kopfschmuck', 'oberteil', 'unterteil', 'kleid', 'schuhe', 'brille', 'kette', 'ohrringe', 'ruecken', 'tasche'];
  // Alle Maße in Bildpunkten der großen Bilder (1296 x 1728). Die Bilder in klein/ sind genau ein Drittel
  // davon, deshalb müssen alle Zahlen hier durch 3 teilbar bleiben.
  var BREITE = 1296, HOEHE = 1728, KLEIN_TEILER = 3;
  // Ausschnitt der ganzen Figur (oben mit Platz für hohe Hüte und den Sternenreif) und des Gesichts
  var FIGUR = [90, 42, 1116, 1650];
  var GESICHT = [228, 120];
  // Ausschnitt der Vorschaubilder je Gruppe: x, y, Breite, Höhe
  var AUSSCHNITT = {
    frisur: [444, 84, 408, 555], oberteil: [255, 309, 786, 639], unterteil: [312, 690, 672, 855],
    kleid: [105, 354, 1086, 1284], schuhe: [501, 1392, 294, 279], kopfschmuck: [468, 51, 360, 360],
    brille: [540, 171, 216, 165], kette: [540, 318, 216, 222], tasche: [150, 882, 240, 462],
    ohrringe: [558, 180, 180, 210], ruecken: [105, 105, 1086, 1530]
  };
  // Bei diesen Gruppen liegt in der Vorschau der Körper darunter (bis zu dieser Höhe).
  var UNTERLAGE = { frisur: 540, kopfschmuck: 411, brille: 336, kette: 540, ohrringe: 540, ruecken: 1728 };
  // So viele große Bilder bleiben höchstens im Speicher (ein Bild belegt etwa 9 MB).
  var HOECHSTENS_GROSS = 14;
  var FEST = ['koerper.webp', 'gesicht.webp', 'hand-links.webp'];
  var STAERKEN = ['zart', 'mittel', 'kräftig'];
  var ARTEN = ['lippen', 'lid', 'rouge'];

  function $(id) { return document.getElementById(id); }
  function alle(q) { return Array.prototype.slice.call(document.querySelectorAll(q)); }
  function neu(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  }

  // ---------- Zustand ----------
  function leer() {
    return { frisur: null, oberteil: null, unterteil: null, kleid: null, schuhe: null,
      kopfschmuck: null, brille: null, kette: null, ohrringe: null, ruecken: null, tasche: null,
      lippen: { farbe: null, staerke: 1 }, lid: { farbe: null, staerke: 1 }, rouge: { farbe: null, staerke: 1 } };
  }
  function kopie(z) { return JSON.parse(JSON.stringify(z)); }

  // ---------- Farben ----------
  // Ein Look speichert je Gruppe die Datei der Ausführung. basis: Datei → Datei des Teils in teile.js.
  var basis = {}, farbName = {}, wahl = {}; // wahl: Teil → zuletzt gewählte Ausführung
  var besonders = {}; // Datei des Teils → Besonderheiten aus teile.js
  TEILE.forEach(function (t) {
    besonders[t[2]] = t[3] || {};
    basis[t[2]] = t[2];
    (FARBEN[t[2]] || []).forEach(function (f) { basis[f[2]] = t[2]; farbName[f[2]] = f[0]; });
  });
  function inFarbe(teil, name) {
    var f = (FARBEN[teil] || []).filter(function (x) { return x[0] === name; })[0];
    return f ? f[2] : null;
  }
  function gibtTeil(gruppe, datei) { return TEILE.some(function (t) { return t[0] === gruppe && t[2] === basis[datei]; }); }
  // Gespeichertes prüfen: Unbekanntes wird zu "ohne".
  function pruefen(roh) {
    var z = leer();
    if (!roh) return z;
    GRUPPEN.forEach(function (g) { if (gibtTeil(g, roh[g])) z[g] = roh[g]; });
    if (z.kleid) z.oberteil = z.unterteil = null;
    ARTEN.forEach(function (a) {
      var w = roh[a];
      if (!w) return;
      if (SCHMINKE.farbe(a, w.farbe)) z[a].farbe = w.farbe;
      if (w.staerke === 0 || w.staerke === 1 || w.staerke === 2) z[a].staerke = w.staerke;
    });
    return z;
  }

  var look = leer(), verlauf = [];
  var bereich = 'schminken', gruppe = 'frisur', art = 'lippen';

  function aendern(tun) {
    var vorher = JSON.stringify(look);
    tun(look);
    if (JSON.stringify(look) === vorher) return;
    verlauf.push(vorher);
    if (verlauf.length > 200) verlauf.shift();
    zeigen();
  }

  var L = MODE(TEILE, FARBEN, SCHMINKE.ARTEN);
  // Läuft eine Runde der Modenschau, ist das freie Gestalten hier geparkt und bleibt unverändert.
  var runde = null, frei = null;

  // ---------- Bilder ----------
  // Kleine Bilder (klein/, für Vorschau und Lookbook): beim Start nur die Grundfarben, Farbvarianten erst
  // bei Bedarf. Große Bilder kommen erst, wenn ein Teil getragen wird; nur die zuletzt benutzten bleiben.
  var klein = {}, gross = {}, uhr = 0;

  function kleinDa(n) { return !!klein[n] && klein[n].da; }
  function kleinHolen(namen, fertig, fehler) {
    var offen = namen.length + 1, kaputt = false;
    function einsDa(ok) {
      if (kaputt) return;
      if (!ok) { kaputt = true; if (fehler) fehler(); return; }
      if (--offen === 0 && fertig) fertig();
    }
    namen.forEach(function (n) {
      var e = klein[n];
      if (!e) {
        var b = new Image();
        e = klein[n] = { bild: b, da: false, warten: [] };
        var melden = function (ok) {
          var w = e.warten;
          e.warten = [];
          e.da = ok;
          if (!ok) delete klein[n];
          w.forEach(function (f) { f(ok); });
        };
        b.onload = function () { melden(true); };
        b.onerror = function () { melden(false); };
        b.src = 'bilder/klein/' + n + ANHANG;
      }
      if (e.da) einsDa(true);
      else e.warten.push(einsDa);
    });
    einsDa(true);
  }
  function ladefehler() {
    ladebild.weg();
    $('zu-schau').textContent = 'Bitte neu laden'; }

  function holen(n, fertig) {
    var e = gross[n];
    if (!e) {
      var b = new Image();
      e = gross[n] = { bild: b, da: false, warten: [] };
      var melden = function (ok) {
        var w = e.warten;
        e.warten = [];
        e.da = ok;
        if (!ok) delete gross[n];
        w.forEach(function (f) { f(ok); });
        aufraeumen();
      };
      b.onload = function () { melden(true); };
      b.onerror = function () { melden(false); };
      b.src = 'bilder/' + n + ANHANG;
    }
    e.zuletzt = ++uhr;
    if (e.da) fertig(true);
    else e.warten.push(fertig);
  }

  // Die am längsten nicht benutzten großen Bilder freigeben. Was gerade gebraucht wird, bleibt.
  var zeichenflaechen = [];
  function aufraeumen() {
    var fest = FEST.slice();
    zeichenflaechen.forEach(function (c) { fest = fest.concat(c.braucht || []); });
    var namen = Object.keys(gross);
    var frei = namen.filter(function (n) { return gross[n].da && fest.indexOf(n) < 0; })
      .sort(function (a, b) { return gross[a].zuletzt - gross[b].zuletzt; });
    for (var zuviel = namen.length - HOECHSTENS_GROSS; zuviel > 0 && frei.length; zuviel--) {
      var n = frei.shift(), b = gross[n].bild;
      b.onload = b.onerror = null;
      b.src = '';
      delete gross[n];
    }
  }

  // Zeichnet erst, wenn alle nötigen Bilder da sind (kein Flackern). Kommt vorher ein neuer
  // Auftrag für dieselbe Zeichenfläche, gilt nur der neue.
  function wennDa(c, namen, malen, zweiterVersuch) {
    if (zeichenflaechen.indexOf(c) < 0) zeichenflaechen.push(c);
    var nr = c.auftrag = (c.auftrag || 0) + 1, offen = namen.length, kaputt = false;
    c.braucht = namen;
    namen.forEach(function (n) {
      holen(n, function (ok) {
        if (c.auftrag !== nr || kaputt) return;
        if (!ok) {
          kaputt = true;
          if (!zweiterVersuch) setTimeout(function () { if (c.auftrag === nr) wennDa(c, namen, malen, true); }, 1500);
          return;
        }
        if (--offen) return;
        malen();
        c.braucht = null;
      });
    });
  }
  function leeren(c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); }

  function hintenName(datei) { return datei.replace(/(--[^.]*)?\.webp$/, '-hinten$&'); }
  function eigen(datei) { return (datei && besonders[basis[datei]]) || {}; }

  // Die Ebenen eines Looks von unten nach oben (ohne Schminke). ab: erst ab dieser Bildzeile zeichnen.
  function ebenen(z) {
    var l = [];
    function dazu(n, ab, g, muetze) { if (n) l.push({ n: n, ab: ab || 0, g: g, muetze: muetze }); }
    var schuhe = z.schuhe || (z.kleid ? GRUND.schuheZumKleid : GRUND.schuhe);
    var eng = z.kleid ? eigen(z.kleid).eng : (!z.unterteil || eigen(z.unterteil).eng);
    var stiefelDrueber = eng && eigen(z.schuhe).hoherSchaft;
    dazu(z.ruecken, 0, 'ruecken'); // Flügel und Umhänge liegen hinter allem
    if (eigen(z.kopfschmuck).hinten) dazu(hintenName(z.kopfschmuck), 0, 'hinten');
    dazu('koerper.webp', 0, 'koerper');
    if (!z.tasche) dazu('hand-links.webp', 0, 'hand'); // das Taschenbild bringt seine eigene Hand mit
    if (!stiefelDrueber) dazu(schuhe, 0, 'schuhe');
    dazu(z.kleid || z.unterteil || GRUND.unterteil, 0, z.kleid ? 'kleid' : 'unterteil');
    if (stiefelDrueber) dazu(schuhe, 0, 'schuhe');
    if (!z.kleid) dazu(z.oberteil || GRUND.oberteil, 0, 'oberteil');
    dazu(z.kette, 0, 'kette');
    dazu(z.frisur, eigen(z.kopfschmuck).haareAbY, 'frisur', eigen(z.kopfschmuck).art === 'muetze' ? basis[z.kopfschmuck] : null);
    dazu(z.ohrringe, 0, 'ohrringe');
    dazu(z.brille, 0, 'brille');
    dazu(z.kopfschmuck, 0, 'kopfschmuck');
    dazu(z.tasche, 0, 'tasche');
    return l;
  }
  function namenVon(z) { return ebenen(z).map(function (e) { return e.n; }); }

  // Mützen sitzen über den Haaren: Neben der Mütze werden breite Haare unter ihren Rand gedrückt, darunter
  // fallen sie wieder locker auseinander. Gemessen wird an den kleinen Bildern der Grundfarben (immer geladen).
  var MITTE = 216, MESSHOCH = 190, LOCKER = 34, umrisse = {}, druecke = {};
  // Äußerster sichtbarer Bildpunkt je Zeile, links und rechts der Mitte (0: nichts da)
  function umriss(n) {
    if (umrisse[n]) return umrisse[n];
    var c = document.createElement('canvas');
    c.width = 2 * MITTE; c.height = MESSHOCH;
    var g = c.getContext('2d');
    g.drawImage(klein[n].bild, 0, 0);
    var d = g.getImageData(0, 0, c.width, MESSHOCH).data;
    umrisse[n] = [-1, 1].map(function (s) {
      var l = [];
      for (var y = 0; y < MESSHOCH; y++) {
        var w = MITTE - 1;
        while (w > 0 && d[(y * c.width + (s < 0 ? MITTE - 1 - w : MITTE + w)) * 4 + 3] < 90) w--;
        l.push(w);
      }
      return l;
    });
    return umrisse[n];
  }
  // Je Seite und Zeile: [ab hier drücken, Breite der Haare, neue Breite] oder null
  function druckVon(frisur, muetze) {
    var k = frisur + muetze;
    if (druecke[k]) return druecke[k];
    var H = umriss(frisur), M = umriss(muetze);
    druecke[k] = [0, 1].map(function (i) {
      var rand = 0, ende = 0, l = [], breit = [];
      M[i].forEach(function (w, y) { if (w > 20) ende = y; }); // hier hört die Mütze an der Seite auf
      for (var y = 0; y < MESSHOCH; y++) {
        for (var m = 0, j = Math.max(0, y - 5); j <= Math.min(MESSHOCH - 1, y + 5); j++) m = Math.max(m, H[i][j]);
        breit.push(m);
      }
      for (y = 0; y < MESSHOCH; y++) {
        for (var sum = 0, zahl = 0, q = Math.max(0, y - 4); q <= Math.min(MESSHOCH - 1, y + 4); q++) { sum += breit[q]; zahl++; }
        var haar = sum / zahl + 1;
        if (y <= ende) rand = Math.max(rand, M[i][y]);
        var u = Math.max(0, Math.min(1, (y - ende + 3) / LOCKER)), frei = u * u * (3 - 2 * u);
        var neu = rand - 1.5 + (haar - rand + 1.5) * frei;
        l.push(rand && haar > neu + 0.3 && frei < 1 ? [Math.round(rand * 0.7), haar, neu] : null);
      }
      return l;
    });
    return druecke[k];
  }
  // Haare (Bild in Größe 1/q) ab Zeile ab, unter die Mütze gedrückt
  function haareUnterMuetze(bild, e, ab, q) {
    var c = hilfsblatt(q), g = c.getContext('2d'), B = c.width, H = c.height, f = KLEIN_TEILER / q, m = MITTE * f, ende = MESSHOCH * f;
    var D = druckVon(basis[e.n], e.muetze);
    g.drawImage(bild, 0, ende, B, H - ende, 0, ende, B, H - ende);
    for (var y = ab; y < ende; y++) {
      [-1, 1].forEach(function (s, i) {
        var a = Math.min(MESSHOCH - 1, Math.floor(y / f)), b = Math.min(MESSHOCH - 1, a + 1), t = y / f - a, p = D[i][a], n = D[i][b];
        if (!p) { g.drawImage(bild, s < 0 ? 0 : m, y, m, 1, s < 0 ? 0 : m, y, m, 1); return; }
        if (!n) n = [p[0], p[1], p[1]];
        var innen = p[0] * f, haar = (p[1] + (n[1] - p[1]) * t) * f, neu = Math.max(innen + 1, (p[2] + (n[2] - p[2]) * t) * f);
        g.drawImage(bild, s < 0 ? m - innen : m, y, innen, 1, s < 0 ? m - innen : m, y, innen, 1);
        g.drawImage(bild, s < 0 ? m - haar : m + innen, y, haar - innen, 1, s < 0 ? m - neu : m + innen, y, neu - innen, 1);
      });
    }
    return c;
  }

  // Die Ebenen für die gehende Figur auf dem Laufsteg (gang.js). Nur aufrufen, wenn die Bilder geladen
  // sind (in "fertig" von figurMalen). Körper, Schminke und linke Hand sind ein Bild: keine Naht am Handgelenk.
  // teiler 3: dasselbe aus den kleinen Bildern (Lookbook).
  function lagen(z, teiler) {
    var l = ebenen(z), aus = [], q = teiler || 1, vorrat = q > 1 ? klein : gross, B = BREITE / q, H = HOEHE / q;
    function blatt() { return hilfsblatt(q); }
    if (!teiler && steht) steht.gang.frei(); // für den Laufsteg: Speicher des Standbilds freigeben
    l.forEach(function (e) {
      var bild = vorrat[e.n].bild, ab = Math.round(e.ab / q), key = q + e.n + e.ab + (e.muetze || ''), art = e.g, teil = L.teilVon[e.n];
      if (e.g === 'hand') return;
      if (e.g === 'koerper') {
        var k = blatt(), g = k.getContext('2d');
        g.drawImage(bild, 0, 0);
        // Enge lange Kleider: das Standbein schaut sonst seitlich heraus. Unter dem Kleid wird es nicht gebraucht.
        if (eigen(z.kleid).schmal) g.clearRect(430 / q, 1000 / q, 436 / q, 540 / q);
        SCHMINKE.malen(g, z, q > 1 ? SCHMINKE.KACHEL : SCHMINKE.KLEIN);
        g.globalCompositeOperation = 'lighter'; // die Zeile am Handgelenk ist auf beide Bilder verteilt
        if (!z.tasche) g.drawImage(vorrat['hand-links.webp'].bild, 0, 0);
        else if (q > 1) g.drawImage(vorrat[z.tasche].bild, 0, 300, B, 1, 0, 300, B, 1);
        else g.drawImage(vorrat[z.tasche].bild, 0, 899, BREITE, 4, 0, 899, BREITE, 4);
        aus.push({ bild: k, art: 'koerper', key: key + JSON.stringify([z.lippen, z.lid, z.rouge, z.tasche, !!eigen(z.kleid).schmal]) });
        return;
      }
      if (e.muetze) bild = haareUnterMuetze(bild, e, ab, q);
      else if (e.ab) {
        var h = blatt();
        h.getContext('2d').drawImage(bild, 0, ab, B, H - ab, 0, ab, B, H - ab);
        bild = h;
      }
      if (e.g === 'unterteil') art = teil && teil.art === 'rock' ? 'rock' : 'hose';
      else if (e.g === 'kleid') art = eigen(e.n).eng || eigen(e.n).hosen ? 'anzug' : 'kleid';
      else if (e.g === 'oberteil') art = 'oben';
      else if (e.g === 'frisur') art = 'haar';
      else if (e.g === 'brille' || e.g === 'kopfschmuck' || e.g === 'ohrringe' || e.g === 'hinten') art = 'kopf';
      aus.push({ bild: bild, art: art, key: key, hinten: e.g === 'hinten' || e.g === 'ruecken' });
    });
    return aus;
  }

  // Das Standbild: dieselben Bilder, über die Gelenke in eine natürliche Haltung gebracht (gang.js).
  // Ergebnis: Zeichenfläche oder null (kein WebGL), dann bleibt die gemalte Haltung mit abgespreizten Armen.
  var steht; // { bild, gang } oder null
  function stehend(z, teiler) {
    try {
      if (steht === undefined) {
        var c = document.createElement('canvas'), g = window.GANG ? GANG.start(c) : null;
        steht = g ? { bild: c, gang: g } : null;
      }
      if (!steht || steht.gang.verloren()) return null;
      if (steht.bild.width !== BREITE / teiler) { steht.bild.width = BREITE / teiler; steht.bild.height = GANG.HOCH / teiler; }
      steht.gang.ebenen(lagen(z, teiler));
      return steht.gang.zeichne({ stand: 1 }) ? steht.bild : null;
    } catch (e) {
      if (window.console) console.warn('Standbild:', e.message);
      return null;
    }
  }
  function figurZeichnen(c, z, teiler) {
    var b = stehend(z, teiler);
    if (!b) return false;
    var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(b, FIGUR[0] / teiler, (FIGUR[1] - GANG.OBEN) / teiler, FIGUR[2] / teiler, FIGUR[3] / teiler, 0, 0, c.width, c.height);
    return true;
  }

  function hilfsblatt(teiler) {
    var c = document.createElement('canvas');
    c.width = BREITE / teiler; c.height = HOEHE / teiler;
    return c;
  }
  var blattGross = hilfsblatt(1), blattKlein = hilfsblatt(KLEIN_TEILER);

  // Ganze Figur in Originalgröße auf das Hilfsblatt, Schminke direkt auf den Körper
  function zusammensetzen(blatt, z, bild, lage) {
    var g = blatt.getContext('2d');
    g.clearRect(0, 0, blatt.width, blatt.height);
    ebenen(z).forEach(function (e) {
      var b = bild(e.n), ab = Math.round(e.ab / (BREITE / blatt.width));
      if (e.muetze) g.drawImage(haareUnterMuetze(b, e, ab, BREITE / blatt.width), 0, 0);
      else if (ab) g.drawImage(b, 0, ab, blatt.width, blatt.height - ab, 0, ab, blatt.width, blatt.height - ab);
      else g.drawImage(b, 0, 0);
      if (e.n === 'koerper.webp') SCHMINKE.malen(g, z, lage);
    });
    return blatt;
  }
  function ausschneiden(c, blatt, teiler) {
    var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(blatt, FIGUR[0] / teiler, FIGUR[1] / teiler, FIGUR[2] / teiler, FIGUR[3] / teiler, 0, 0, c.width, c.height);
  }
  function figurMalen(c, z, fertig) {
    z = kopie(z); // der Look darf sich während des Ladens weiter ändern
    wennDa(c, namenVon(z), function () {
      if (!figurZeichnen(c, z, 1)) ausschneiden(c, zusammensetzen(blattGross, z, function (n) { return gross[n].bild; }, SCHMINKE.KLEIN), 1);
      if (fertig) fertig();
    });
  }
  // Lookbook-Kachel: nur aus den kleinen Bildern
  function kachelMalen(c, z, fertig) {
    kleinHolen(namenVon(z), function () {
      if (!figurZeichnen(c, z, KLEIN_TEILER)) ausschneiden(c, zusammensetzen(blattKlein, z, function (n) { return klein[n].bild; }, SCHMINKE.KACHEL), KLEIN_TEILER);
      if (fertig) fertig();
    });
  }
  function gesichtMalen(c, z) {
    z = kopie(z);
    wennDa(c, ['gesicht.webp'], function () {
      var g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      g.save();
      g.translate(-GESICHT[0], -GESICHT[1]);
      g.drawImage(gross['gesicht.webp'].bild, 0, 0);
      SCHMINKE.malen(g, z, SCHMINKE.GROSS);
      g.restore();
    });
  }

  // ---------- Gestalten ----------
  function vorschau(g, datei) {
    var a = (eigen(datei).ausschnitt || AUSSCHNITT[g]).map(function (v) { return v / KLEIN_TEILER; }), c = neu('canvas');
    c.width = a[2]; c.height = a[3];
    var x = c.getContext('2d');
    function teileFuer(d) { return eigen(d).hinten ? [hintenName(d), d] : [d]; }
    function malen(d) {
      x.clearRect(0, 0, c.width, c.height);
      var l = teileFuer(d);
      if (l.length > 1) x.drawImage(klein[l[0]].bild, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]);
      // Vom Körper nur so viel wie nötig, sonst ragen unten die Arme ins Bild.
      function koerper() {
        var bis = eigen(d).ausschnitt || g === 'kette' ? HOEHE : UNTERLAGE[g];
        if (!bis || g === 'tasche') return;
        var h = Math.min(a[3], bis / KLEIN_TEILER - a[1]);
        x.drawImage(klein['koerper.webp'].bild, a[0], a[1], a[2], h, 0, 0, a[2], h);
        // Bei Ketten, Schals, Flügeln und Umhängen mit den grauen Grundsachen, sonst fehlt der Oberkörper.
        if (g === 'kette' || g === 'ruecken') [GRUND.unterteil, GRUND.oberteil].forEach(function (n) {
          x.drawImage(klein[n].bild, a[0], a[1], a[2], h, 0, 0, a[2], h);
        });
      }
      if (g !== 'ruecken') koerper();
      x.drawImage(klein[d].bild, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]);
      if (g === 'ruecken') koerper(); // Flügel und Umhänge liegen hinter der Figur
    }
    // Ist die Farbe noch nicht geladen, steht so lange die Grundfarbe da.
    if (teileFuer(datei).every(kleinDa)) malen(datei);
    else { malen(basis[datei]); kleinHolen(teileFuer(datei), function () { malen(datei); }); }
    return c;
  }

  function reiterBauen(liste, aktiv, waehlen) {
    var r = $('reiter');
    r.textContent = '';
    liste.forEach(function (e) {
      var k = neu('button', '', e[1]);
      k.setAttribute('aria-pressed', e[0] === aktiv);
      k.onclick = function () { waehlen(e[0]); tafelBauen(); };
      r.appendChild(k);
    });
  }

  var tafelStand = '';
  function tafelBauen() {
    var box = $('auswahl'), st = $('staerken'), reihe = $('farbreihe');
    var stand = bereich + (bereich === 'anziehen' ? gruppe + (gruppe === 'extras' ? klappe : sorte[gruppe] || '') : art);
    var rollen = stand === tafelStand ? box.scrollTop : 0;
    tafelStand = stand;
    box.textContent = ''; st.textContent = ''; reihe.textContent = ''; reihe.hidden = true;
    $('sorten').textContent = ''; $('sorten').hidden = true;
    if (bereich === 'anziehen') {
      if (gruppe === 'looks' && runde) gruppe = 'frisur';
      reiterBauen(!runde ? REITER.concat([['looks', 'Looks']]) : REITER, gruppe, function (g) { gruppe = g; });
      box.className = 'auswahl teile g-' + gruppe;
      if (gruppe === 'looks') looksBauen(box);
      else if (gruppe === 'extras') klappenBauen(box);
      else {
        sortenBauen();
        kachelnBauen(box, gruppe, sorte[gruppe]);
      }
      farbreiheBauen(reihe);
    } else {
      reiterBauen(ARTEN.map(function (a) { return [a, SCHMINKE.ARTEN[a].name]; }), art, function (a) { art = a; });
      box.className = 'auswahl farben';
      var ohne = neu('button', 'farbe ohne');
      ohne.setAttribute('aria-pressed', !look[art].farbe);
      ohne.appendChild(neu('i'));
      ohne.appendChild(neu('span', '', 'Ohne'));
      ohne.onclick = function () { aendern(function (z) { z[art].farbe = null; }); };
      box.appendChild(ohne);
      SCHMINKE.ARTEN[art].farben.forEach(function (f) {
        var k = neu('button', 'farbe'), punkt = neu('i');
        punkt.style.backgroundColor = f[2];
        k.setAttribute('aria-pressed', look[art].farbe === f[0]);
        k.appendChild(punkt);
        k.appendChild(neu('span', '', f[1]));
        k.onclick = function () { aendern(function (z) { z[art].farbe = f[0]; }); };
        box.appendChild(k);
      });
      STAERKEN.forEach(function (name, i) {
        var k = neu('button', '', name);
        k.setAttribute('aria-pressed', look[art].staerke === i);
        k.onclick = function () { aendern(function (z) { z[art].staerke = i; }); };
        st.appendChild(k);
      });
    }
    box.scrollTop = rollen;
  }

  function kachelnBauen(box, g, nur) {
    TEILE.forEach(function (t) {
      if (t[0] !== g || (nur && eigen(t[2]).sorte !== nur)) return;
      var k = neu('button', 'teil');
      k.setAttribute('data-gruppe', g);
      k.setAttribute('aria-pressed', basis[look[g]] === t[2]);
      k.appendChild(vorschau(g, wahl[t[2]] || t[2]));
      k.appendChild(neu('span', '', t[1]));
      k.onclick = function () {
        aendern(function (z) {
          var vorher = z[g];
          if (basis[vorher] === t[2]) { z[g] = null; return; }
          // Beim Frisurwechsel bleibt die Haarfarbe, wenn es sie dort gibt.
          z[g] = (g === 'frisur' && vorher && inFarbe(t[2], farbName[vorher])) || wahl[t[2]] || t[2];
          if (g === 'kleid') z.oberteil = z.unterteil = null;
          if (g === 'oberteil' || g === 'unterteil') z.kleid = null;
        });
        kachelZeigen(g);
      };
      box.appendChild(k);
    });
  }

  // Unterkategorien: eine Reihe Knöpfe unter den Reitern
  function sortenBauen() {
    var box = $('sorten');
    [['', 'Alle']].concat(SORTEN[gruppe]).forEach(function (s) {
      var k = neu('button', '', s[1]);
      k.setAttribute('aria-pressed', (sorte[gruppe] || '') === s[0]);
      k.onclick = function () { sorte[gruppe] = s[0]; tafelBauen(); };
      box.appendChild(k);
    });
    box.hidden = false;
  }
  function klappenBauen(box) {
    KLAPPEN.forEach(function (e) {
      function drin(d) { return !!d && (!e[3] || eigen(d).sorte === e[3]); }
      var teile = TEILE.filter(function (t) { return t[0] === e[2] && drin(t[2]); });
      var auf = klappe === e[0], an = drin(look[e[2]]) ? look[e[2]] : null;
      var k = neu('button', 'klappe');
      k.setAttribute('aria-expanded', auf);
      k.setAttribute('data-klappe', e[0]);
      k.appendChild(neu('b', '', e[1]));
      k.appendChild(neu('span', an ? 'an' : '', an ? L.teilVon[an].name : String(teile.length)));
      k.onclick = function () {
        klappe = auf ? '' : e[0];
        tafelBauen();
        var neuer = box.querySelector('[data-klappe="' + e[0] + '"]');
        if (!auf) box.scrollTop += neuer.getBoundingClientRect().top - box.getBoundingClientRect().top - 2;
      };
      box.appendChild(k);
      if (auf) kachelnBauen(box, e[2], e[3]);
    });
  }
  // Fertige Looks aus teile.js: ein Tipp zieht alles an, danach lässt sich jedes Teil ändern.
  function looksBauen(box) {
    LOOKS.forEach(function (l) {
      var z = pruefen(l[1]), k = neu('button', 'teil look'), c = neu('canvas');
      c.width = FIGUR[2] / KLEIN_TEILER; c.height = FIGUR[3] / KLEIN_TEILER;
      kachelMalen(c, z);
      k.setAttribute('aria-pressed', GRUPPEN.every(function (g) { return look[g] === z[g]; }));
      k.appendChild(c);
      k.appendChild(neu('span', '', l[0]));
      k.onclick = function () { aendern(function (x) { GRUPPEN.concat(ARTEN).forEach(function (g) { x[g] = kopie(z[g]); }); }); };
      box.appendChild(k);
    });
  }

  function farbenVon(g) {
    var liste = (FARBEN[basis[look[g]]] || []).filter(function (f) { return !f[3] || f[2] === look[g]; });
    return liste.length > 1 ? liste : null;
  }
  // Farbpunkte des angezogenen Teils, aber nur, wenn seine Kachel gerade in der Auswahl steht und es
  // mehrere Farben hat. Sonst würden die Punkte ein anderes Teil umfärben als das, das man ansieht.
  function farbreiheBauen(reihe) {
    var kachel = $('auswahl').querySelector('.teil[data-gruppe][aria-pressed="true"]');
    var g = kachel && kachel.getAttribute('data-gruppe'), liste = g && farbenVon(g);
    if (!liste) return;
    liste.forEach(function (f) {
      var k = neu('button', 'farbe'), punkt = neu('i');
      punkt.style.backgroundColor = f[1];
      k.setAttribute('aria-pressed', look[g] === f[2]);
      k.appendChild(punkt);
      k.appendChild(neu('span', '', f[0]));
      k.onclick = function () { aendern(function (z) { z[g] = f[2]; }); };
      reihe.appendChild(k);
    });
    reihe.hidden = false;
  }

  // Verdeckt die Farbreihe die gerade gewählte Kachel, wird sie ins Bild gerollt.
  function kachelZeigen(g) {
    var box = $('auswahl'), k = box.querySelector('[data-gruppe="' + g + '"][aria-pressed="true"]');
    if (!k) return;
    var b = box.getBoundingClientRect(), r = k.getBoundingClientRect();
    if (r.bottom > b.bottom) box.scrollTop += Math.min(r.bottom - b.bottom + 2, r.top - b.top);
  }

  function zeigen() {
    // Die Kacheln zeigen jedes Teil in der zuletzt getragenen Farbe.
    GRUPPEN.forEach(function (g) { var d = look[g]; if (d) wahl[basis[d]] = d; });
    alle('[data-bereich]').forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-bereich') === bereich); });
    $('spiegel').hidden = bereich !== 'schminken';
    $('figur').style.display = bereich === 'anziehen' ? '' : 'none';
    if (bereich === 'schminken') gesichtMalen($('gesicht'), look);
    else figurMalen($('figur'), look);
    $('rueckgaengig').disabled = !verlauf.length;
    kleinHolen(namenVon(look));
    tafelBauen();
    wuenscheZeigen();
  }

  function wuenscheZeigen() {
    var box = $('aufgabe');
    box.hidden = !runde;
    if (!runde) return;
    box.textContent = '';
    box.appendChild(neu('strong', '', runde.name));
    runde.wuensche.forEach(function (w) {
      var ok = L.erfuellt(w, look);
      box.appendChild(neu('span', ok ? 'ok' : '', (ok ? '✓ ' : '○ ') + L.wunschText(w)));
    });
  }

  function zufallsWahl(liste) { return liste[Math.floor(Math.random() * liste.length)]; }

  // Farbregeln für den Zufall stehen in logik.js (auch die Jury benutzt sie).
  var passt = L.passt, merken = L.merken, NATUR_HAAR = L.NATUR_HAAR, BUNT_ANTEIL = 0.2;

  function teileVon(g) { return TEILE.filter(function (t) { return t[0] === g; }); }
  function ausfuehrungen(t) { return FARBEN[t[2]] || [['', '', t[2]]]; }
  // Erst ein Teil, das in einer passenden Farbe zu haben ist, dann eine dieser Farben.
  function zufallsTeil(g, ohneAnteil, benutzt) {
    var l = teileVon(g).filter(function (t) { return ausfuehrungen(t).some(function (f) { return passt(f[0], benutzt); }); });
    if (!l.length || Math.random() < ohneAnteil) return null;
    var f = zufallsWahl(ausfuehrungen(zufallsWahl(l)).filter(function (f) { return passt(f[0], benutzt); }));
    merken(f[0], benutzt);
    return f[2];
  }
  function zufallsFrisur(benutzt) {
    var l = teileVon('frisur');
    if (!l.length || Math.random() < 0.1) return null;
    var alleFarben = ausfuehrungen(zufallsWahl(l));
    var natur = alleFarben.filter(function (f) { return NATUR_HAAR.indexOf(f[0]) >= 0; });
    var bunt = alleFarben.filter(function (f) { return NATUR_HAAR.indexOf(f[0]) < 0 && passt(f[0], benutzt); });
    if (bunt.length && (!natur.length || Math.random() < BUNT_ANTEIL)) {
      var b = zufallsWahl(bunt);
      merken(b[0], benutzt);
      return b[2];
    }
    return zufallsWahl(natur.length ? natur : alleFarben)[2];
  }
  function zufall() {
    var vorher = JSON.stringify(look);
    aendern(function (z) {
      var versuche = 0;
      do {
        var benutzt = [];
        z.kleid = zufallsTeil('kleid', 0.75, benutzt);
        z.oberteil = z.kleid ? null : zufallsTeil('oberteil', 0, benutzt);
        z.unterteil = z.kleid ? null : zufallsTeil('unterteil', 0, benutzt);
        z.schuhe = zufallsTeil('schuhe', 0.1, benutzt);
        // Ohne gewählte Schuhe zum Kleid trägt die Figur die goldenen Sandalen: passt immer.
        z.frisur = zufallsFrisur(benutzt);
        // Nicht jedes Mal: Kopfschmuck in 40 %, Brille 20 %, Kette 35 %, Ohrringe 35 %, Flügel 12 %, Tasche 35 %.
        z.kopfschmuck = zufallsTeil('kopfschmuck', 0.6, benutzt);
        z.brille = zufallsTeil('brille', 0.8, benutzt);
        z.kette = zufallsTeil('kette', 0.65, benutzt);
        z.ohrringe = zufallsTeil('ohrringe', 0.65, benutzt);
        z.ruecken = zufallsTeil('ruecken', 0.88, benutzt);
        z.tasche = zufallsTeil('tasche', 0.65, benutzt);
        ARTEN.forEach(function (a) {
          var l = SCHMINKE.ARTEN[a].farben.filter(function (f) { return passt(f[0], benutzt); });
          z[a].farbe = !l.length || Math.random() < (a === 'lippen' ? 0.05 : 0.2) ? null : zufallsWahl(l)[0];
          if (z[a].farbe) merken(z[a].farbe, benutzt);
          z[a].staerke = Math.floor(Math.random() * 3);
        });
      } while (JSON.stringify(z) === vorher && ++versuche < 20);
    });
  }

  // ---------- Speichern ----------
  function lesen() {
    try {
      var l = JSON.parse(localStorage.getItem(SPEICHER) || '[]');
      return Array.isArray(l) ? l : [];
    } catch (e) { return []; }
  }
  function schreiben(l) {
    try { localStorage.setItem(SPEICHER, JSON.stringify(l)); return true; }
    catch (e) { return false; }
  }

  // ---------- Bildschirme ----------
  var woher = null; // führt aus dem Lookbook zurück zum Ergebnis, aus dem es geöffnet wurde (sonst zum Startbild)
  var offen = null; // Nummer des Looks, der gerade aus dem Lookbook gezeigt wird
  function bild(name) {
    alle('.bild').forEach(function (s) { s.hidden = s.id !== name; });
    $('frage').hidden = true;
    $('meldung').textContent = '';
  }
  function freiesGestalten() {
    if (!frei) return;
    look = frei.look; verlauf = frei.verlauf;
    bereich = frei.bereich;
    frei = runde = null;
  }
  function zumStart() { freiesGestalten(); bild('start'); leeren($('start-figur')); figurMalen($('start-figur'), look); }
  function zumGestalten() {
    bild('gestalten');
    $('fertig').textContent = runde ? 'Zum Laufsteg' : 'Fertig';
    // Mit Wertung wählt man selbst: kein "Zufall".
    $('zufall').hidden = !!runde;
    $('zum-foto').hidden = !!runde;
    leeren($('figur'));
    zeigen();
  }
  // Neue Runde: mit leerer Figur anfangen, das freie Gestalten merken.
  function neueRunde() {
    if (!frei) frei = { look: look, verlauf: verlauf, bereich: bereich };
    look = leer(); verlauf = []; bereich = 'anziehen'; gruppe = 'frisur'; art = 'lippen';
    runde = null;
  }
  function zurSchau(z, nummer) {
    offen = nummer;
    bild('schau');
    leeren($('schau-figur'));
    leeren($('schau-gesicht'));
    figurMalen($('schau-figur'), z);
    gesichtMalen($('schau-gesicht'), z);
    $('speichern').hidden = nummer !== null;
    if (nummer === null) speicherKnopf($('speichern'), z);
    $('loeschen').hidden = nummer === null;
    $('schau-foto').onclick = function () { zumFoto(z, function () { zurSchau(z, nummer); }); };
  }

  // ---------- Foto in einer Szene ----------
  // Ein Foto ist ein Lookbook-Eintrag wie jeder andere, nur mit "ort" (Kennung aus MOTTOS): { nr, look, ort }.
  // Gespeichert wird kein Bild; es entsteht beim Ansehen immer neu.
  var foto = null; // { look, ort, nr (null: noch nicht aufgenommen), figur, szene, zurueck }
  var fotoFigur = neu('canvas');
  function szenenBild(ort, kleines, fertig) {
    var b = new Image();
    b.onload = function () { fertig(b); };
    b.onerror = function () { fertig(null); };
    b.src = 'bilder/laufsteg/' + (kleines ? 'klein/' : '') + ort + '.jpg' + ANHANG;
  }
  // Szene formatfüllend, davor die Figur mit Schatten auf dem Steg
  function fotoSetzen(c, szene, figur) {
    var g = c.getContext('2d'), w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    if (szene) {
      var f = Math.max(w / szene.width, h / szene.height), b = szene.width * f, t = szene.height * f;
      g.drawImage(szene, (w - b) / 2, (h - t) / 2, b, t);
    }
    if (!figur) return;
    var fh = h * 0.93, fw = fh * FIGUR[2] / FIGUR[3], y = h * 0.045;
    g.save();
    g.translate(w / 2, y + fh * 0.975);
    g.scale(1, 0.16);
    var s = g.createRadialGradient(0, 0, 0, 0, 0, fw * 0.32);
    s.addColorStop(0, 'rgba(10,4,12,.62)'); s.addColorStop(0.55, 'rgba(10,4,12,.32)'); s.addColorStop(1, 'rgba(10,4,12,0)');
    g.fillStyle = s; g.fillRect(-fw / 2, -fw / 2, fw, fw);
    g.restore();
    g.drawImage(figur, (w - fw) / 2, y, fw, fh);
  }
  function fotoZeigen() {
    var f = foto;
    fotoSetzen($('foto-bild'), f.szene, f.figur && fotoFigur);
    $('ausloesen').disabled = !(f.szene && f.figur);
  }
  function szeneWaehlen(ort) {
    var f = foto;
    f.ort = ort;
    alle('.szene').forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-ort') === ort); });
    $('foto-name').textContent = L.motto(ort).name;
    $('foto-meldung').textContent = '';
    $('ausloesen').textContent = imLookbook(f.look, ort) ? ZEIGEN : AUSLOESEN;
    $('ausloesen').disabled = true;
    szenenBild(ort, false, function (b) {
      if (foto !== f || f.ort !== ort) return; // inzwischen eine andere Szene
      f.szene = b;
      fotoZeigen();
      if (!b) $('foto-meldung').textContent = 'Die Szene lädt gerade nicht.';
    });
  }
  var AUSLOESEN = 'Foto machen', letzterOrt = null;
  function zumFoto(z, zurueck, ort, nummer) {
    foto = { look: kopie(z), ort: null, nr: nummer === undefined ? null : nummer, figur: false, szene: null, zurueck: zurueck };
    var f = foto, fertig = f.nr !== null;
    bild('foto');
    offen = f.nr;
    $('szenen').hidden = $('ausloesen').hidden = fertig;
    $('foto-weiter').hidden = $('foto-loeschen').hidden = !fertig;
    if (!$('szenen').firstChild) L.MOTTOS.forEach(function (m) {
      var k = neu('button', 'szene'), i = neu('img');
      k.type = 'button';
      i.alt = ''; i.src = 'bilder/laufsteg/klein/' + m.id + '.jpg' + ANHANG;
      k.setAttribute('data-ort', m.id);
      k.appendChild(i);
      k.appendChild(neu('span', '', m.name));
      k.onclick = function () { if (foto.ort !== m.id) { letzterOrt = m.id; szeneWaehlen(m.id); } };
      $('szenen').appendChild(k);
    });
    leeren($('foto-bild'));
    szeneWaehlen(ort || letzterOrt || L.MOTTOS[0].id);
    fotoFigur.width = FIGUR[2]; fotoFigur.height = FIGUR[3];
    figurMalen(fotoFigur, f.look, function () { if (foto === f) { f.figur = true; fotoZeigen(); } });
  }
  function ausloesen() {
    var f = foto;
    if ($('ausloesen').textContent === ZEIGEN) { woher = function () { zumFoto(f.look, f.zurueck, f.ort); }; zumLookbook(); return; }
    var r = lookSpeichern(f.look, f.ort);
    $('foto-meldung').textContent = r.text;
    if (r.zeigen) $('ausloesen').textContent = ZEIGEN;
    if (!r.neu) return;
    MUSIK.wecken();
    MUSIK.kamera();
    var b = $('foto-blitz');
    b.classList.remove('an');
    void b.offsetWidth; // Blitz auch beim nächsten Foto wieder von vorn
    b.classList.add('an');
  }
  function ortVon(e) { return e.ort && L.motto(e.ort) ? e.ort : ''; } // '' = Look ohne Szene
  function imLookbook(z, ort) {
    var jetzt = JSON.stringify(pruefen(z));
    return lesen().some(function (e) { return ortVon(e) === (ort || '') && JSON.stringify(pruefen(e.look)) === jetzt; });
  }
  // "Ins Lookbook" speichert; danach (oder wenn es voll ist) öffnet derselbe Knopf das Lookbook.
  var ZEIGEN = 'Lookbook anzeigen';
  function speicherKnopf(k, z) { k.textContent = imLookbook(z) ? ZEIGEN : 'Ins Lookbook'; }
  function speicherTipp(k, meldung, z, zurueck) {
    if (k.textContent === ZEIGEN) { woher = zurueck; zumLookbook(); return; }
    var r = lookSpeichern(z);
    meldung.textContent = r.text;
    if (r.zeigen) k.textContent = ZEIGEN;
  }
  function ausLookbook() {
    var w = woher;
    woher = null;
    if (w) w(); else zumStart();
  }
  function zumLookbook() {
    var l = lesen(), box = $('kacheln');
    bild('lookbook');
    box.textContent = '';
    $('anzahl').textContent = l.length + ' von ' + HOECHSTENS;
    if (!l.length) box.appendChild(neu('p', 'leer', 'Noch keine Looks. Gestalte deinen ersten!'));
    // Neueste zuerst
    l.slice().reverse().forEach(function (e, i) {
      var ort = ortVon(e), k = neu('button', ort ? 'kachel foto' : 'kachel'), c = neu('canvas');
      c.width = FIGUR[2] / KLEIN_TEILER; c.height = FIGUR[3] / KLEIN_TEILER;
      if (ort) {
        var ganz = neu('canvas');
        ganz.width = 640; ganz.height = 480;
        kachelMalen(c, pruefen(e.look), function () {
          szenenBild(ort, true, function (b) { fotoSetzen(ganz, b, c); c.width = c.height = 0; });
        });
        k.appendChild(ganz);
        k.appendChild(neu('span', '', L.motto(ort).name));
      } else {
        kachelMalen(c, pruefen(e.look));
        k.appendChild(c);
      }
      k.setAttribute('aria-label', (ort ? 'Foto ' : 'Look ') + (l.length - i));
      k.onclick = function () { if (ort) zumFoto(pruefen(e.look), zumLookbook, ort, e.nr); else zurSchau(pruefen(e.look), e.nr); };
      box.appendChild(k);
    });
    box.scrollTop = 0;
  }

  function lookSpeichern(z, ort) {
    var l = lesen();
    if (imLookbook(z, ort)) return { zeigen: true, text: (ort ? 'Dieses Foto' : 'Dieser Look') + ' ist schon im Lookbook.' };
    if (l.length >= HOECHSTENS) return { zeigen: true, text: 'Dein Lookbook ist voll. Lösche einen alten Look, dann passt der neue hinein.' };
    var nr = l.reduce(function (m, e) { return Math.max(m, e.nr); }, 0) + 1;
    var eintrag = { nr: nr, look: kopie(z) };
    if (ort) eintrag.ort = ort;
    l.push(eintrag);
    return schreiben(l) ? { zeigen: true, neu: true, text: ort ? 'Klick! Das Foto ist im Lookbook.' : 'Gespeichert!' } : { zeigen: false, text: 'Speichern geht gerade nicht.' };
  }

  function start() {
    ladebild.fertig();
    $('zu-schau').textContent = 'Modenschau';
    $('zu-gestalten').disabled = $('zu-lookbook').disabled = $('zu-schau').disabled = false;
    $('zu-gestalten').onclick = zumGestalten;
    $('zu-lookbook').onclick = zumLookbook;
    alle('#gestalten .zurueck').forEach(function (k) { k.onclick = zumStart; });
    alle('#lookbook .zurueck').forEach(function (k) { k.onclick = ausLookbook; });
    // Aus dem Ergebnis zum Startbild; ein Look aus dem Lookbook führt zurück ins Lookbook.
    alle('#schau .zurueck').forEach(function (k) { k.onclick = function () { if (offen === null) zumStart(); else zumLookbook(); }; });
    alle('[data-bereich]').forEach(function (k) {
      k.onclick = function () {
        var neuerBereich = k.getAttribute('data-bereich');
        if (neuerBereich !== bereich) leeren($('figur'));
        bereich = neuerBereich;
        zeigen();
      };
    });
    $('rueckgaengig').onclick = function () {
      if (!verlauf.length) return;
      look = JSON.parse(verlauf.pop());
      zeigen();
    };
    $('zufall').onclick = zufall;
    $('fertig').onclick = function () { if (runde) SCHAU.laufen(); else zurSchau(look, null); };
    $('speichern').onclick = function () { speicherTipp($('speichern'), $('meldung'), look, function () { zurSchau(look, null); }); };
    $('weiter').onclick = $('foto-weiter').onclick = function () {
      if (offen !== null) {
        if (woher) { woher = null; freiesGestalten(); } // aus einer Runde heraus: weiter im freien Gestalten
        var e = lesen().filter(function (x) { return x.nr === offen; })[0];
        if (e) {
          var geladen = pruefen(e.look);
          if (JSON.stringify(geladen) !== JSON.stringify(look)) { verlauf.push(JSON.stringify(look)); look = geladen; }
        }
      }
      zumGestalten();
    };
    $('loeschen').onclick = $('foto-loeschen').onclick = function () {
      $('frage-text').textContent = this.id === 'loeschen' ? 'Diesen Look wirklich löschen?' : 'Dieses Foto wirklich löschen?';
      $('frage').hidden = false;
    };
    $('zum-foto').onclick = function () { zumFoto(look, zumGestalten); };
    $('ausloesen').onclick = ausloesen;
    alle('#foto .zurueck').forEach(function (k) { k.onclick = function () { foto.zurueck(); }; });
    $('nein').onclick = function () { $('frage').hidden = true; };
    $('ja').onclick = function () {
      schreiben(lesen().filter(function (e) { return e.nr !== offen; }));
      zumLookbook();
    };
    window.ATELIER = {
      L: L, $: $, neu: neu, ANHANG: ANHANG, bild: bild, figurMalen: figurMalen, lagen: lagen, zumStart: zumStart, speicherKnopf: speicherKnopf, speicherTipp: speicherTipp,
      neueRunde: neueRunde,
      anteil: function (z) { var n = namenVon(z); return n.filter(function (x) { return gross[x] && gross[x].da; }).length / n.length; }, look: function () { return kopie(look); },
      gestaltenSpiel: function (r) { runde = r; zumGestalten(); }
    };
    var s = document.createElement('script');
    s.src = 'schau.js' + ANHANG;
    s.onerror = ladefehler;
    document.body.appendChild(s);
    figurMalen($('start-figur'), pruefen({ kleid: 'kleid-winterball.webp', frisur: 'frisur-wellen-braun.webp', schuhe: 'schuhe-sandalen-gold.webp',
      lippen: { farbe: 'klassikrot', staerke: 1 }, rouge: { farbe: 'rose', staerke: 0 } }));
  }

  var amStart = ['koerper.webp', 'hand-links.webp', GRUND.oberteil, GRUND.unterteil, GRUND.schuhe];
  TEILE.forEach(function (t) {
    amStart.push(t[2]);
    if (eigen(t[2]).hinten) amStart.push(hintenName(t[2]));
  });
  var ladebild = window.Ladebild.eibrot({ saetze: ['Der rote Teppich wird ausgerollt.', 'Ein Schuh fehlt noch. Der linke.', 'Die Kleider werden gebügelt.', 'Die Haare sitzen gleich.', 'Die Jury poliert ihre Brillen.', 'Irgendwo klemmt ein Reißverschluss.'],
    ort: $('start'), vor: $('start').firstChild, verzug: 0, anteil: function () {
    return (amStart.filter(kleinDa).length + FEST.filter(function (n) { return gross[n] && gross[n].da; }).length) / (amStart.length + FEST.length);
  } });
  kleinHolen(amStart, function () {
    // Körper, Hand und Gesicht gleich groß laden, damit das Gestalten sofort da ist
    var offen = FEST.length;
    FEST.forEach(function (n) { holen(n, function (ok) { if (!ok) ladefehler(); else if (--offen === 0) start(); }); });
  }, ladefehler);
})();
