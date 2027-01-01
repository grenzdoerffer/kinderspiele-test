// Serie: alle Welten der Auswahl nacheinander, mit Punkten und Gesamtwertung. Die Gegner sind in jedem Rennen staerker als im
// Rennen davor. Wie viel staerker, richtet sich nach der eigenen Fahrt: Aus dem Zeitabstand folgt das "Koennen" (das Niveau, bei
// dem man Dritter wuerde). Am Anfang liegen die Gegner deutlich darunter, im letzten Rennen etwa gleichauf.
// Die Datei baut ihre Bildschirme selbst und nimmt Welten, Farben und Bilder aus den vorhandenen Listen: Ein anderes Spiel mit
// demselben Aufbau (Motorradrennen) braucht nur diese Datei vor spiel.js und die Stile "Serie" aus rennen.css.
// Speicher: kinderspiele.rennen.serie.platz1 bis platz3 (je Garage eine Serie). Einzelrennen und Bestenliste bleiben unberuehrt.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Serie = {

  FASSUNG: 1,
  PUNKTE: [10, 8, 6, 5, 4, 3, 2, 1],
  // Die sieben Gegner, vom schnellsten zum langsamsten (Tagesform mischt etwas). Der Name bleibt die ganze Serie, auch wenn die Farbe wechselt.
  NAMEN: ['Rocket', 'Tiger', 'Storm', 'Lucky', 'Magic', 'Thunder', 'Panda'],
  // Alle Angaben in Niveau-Stufen (0 bis 10, siehe schwierigkeit.js). Eine Stufe sind rund 6 Prozent Tempo.
  WERTE: {
    neuling: 5.5,            // angenommenes Koennen, solange in dieser Garage noch kein Rennen beendet wurde
    anfang: -1.5,            // Gegner im ersten Rennen gegenueber dem Koennen
    ende: 0.1,               // Gegner im letzten Rennen gegenueber dem Koennen
    mindestens: 0.15,        // so viel staerker werden sie immer
    hoechstens: 2.2,         // groesster Schritt zwischen zwei Rennen
    gewicht: 0.5,            // so stark zaehlt das neueste Rennen beim Koennen (das erste eines Neulings zaehlt ganz)
    mischen: 2.2             // so viele Plaetze kann ein Gegner von Rennen zu Rennen besser oder schlechter aufgelegt sein
  },

  // --- Rechnen (ohne Bild, auch fuer pruefen-serie.js) ---------------------------------------------

  // garage: { niveau, rennen, farbe }, koennen: aus der vorigen Serie oder null
  beginnen: function (welten, garage, koennen) {
    var S = Rennen.Serie, bekannt = koennen !== null || garage.rennen > 0, farben = [], i;
    var k = koennen !== null ? koennen : garage.rennen > 0 ? garage.niveau : S.WERTE.neuling;
    for (i = 0; i < Rennen.Autos.FARBEN.length; i++) if (i !== garage.farbe) farben.push(i);
    for (i = farben.length - 1; i > 0; i--) farben.splice(i, 0, farben.splice(Math.floor(Math.random() * (i + 1)), 1)[0]);
    return {
      fassung: S.FASSUNG, welten: welten.slice(), nummer: 0, samen: 1 + Math.floor(Math.random() * 1e6),
      niveau: S.begrenzen(k + S.WERTE.anfang, 0, welten.length), koennen: k, bekannt: bekannt, schritt: 0,
      verlauf: [],                                   // Niveau der gefahrenen Rennen (fuer die Tempo-Treppe)
      plaetze: [],                                   // eigene Plaetze der gefahrenen Rennen
      ich: { punkte: 0, siege: 0, zuletzt: 0 },
      gegner: farben.map(function (f) { return { farbe: f, punkte: 0, siege: 0, zuletzt: 0 }; })
    };
  },

  // Niveau so begrenzen, dass es in jedem noch folgenden Rennen steigen kann
  begrenzen: function (n, nr, anzahl) {
    var N = Rennen.Schwierigkeit.niveau;
    return Math.max(N.min, Math.min(N.max - Rennen.Serie.WERTE.mindestens * (anzahl - 1 - nr), n));
  },

  // Koennen aus einem beendeten Rennen: Bei welchem Niveau waere man zwischen dem zweiten und dem dritten Gegner angekommen?
  messen: function (lauf, niveau) {
    var N = Rennen.Schwierigkeit.niveau, z = Rennen.Niveau.gegnerZeiten(lauf), ziel = (z[1].zeit + z[2].zeit) / 2;
    var tempo = Rennen.Niveau.zwischen(N.tempo, niveau) * ziel / lauf.ergebnis.zeit;
    return Math.max(N.min, Math.min(N.max + 2, N.min + (tempo - N.tempo[0]) / (N.tempo[1] - N.tempo[0]) * (N.max - N.min)));
  },

  // Die Gegner der Serie im Rennen: Wer heute wie schnell ist, wechselt etwas. lauf.gegner[0] ist immer der schnellste.
  aufstellen: function (s, lauf) {
    var zufall = Rennen.Werkzeug.zufallsfolge(s.samen + 97 * (s.plaetze.length + 1)), M = Rennen.Serie.WERTE.mischen;
    var form = s.gegner.map(function (g, i) { return { i: i, wert: i + (zufall() * 2 - 1) * M }; });
    form.sort(function (a, b) { return a.wert - b.wert; });
    lauf.gegner.forEach(function (g, k) { g.serie = form[k].i; g.farbe = s.gegner[g.serie].farbe; g.name = Rennen.Serie.NAMEN[g.serie]; });
  },

  // Die eigene Farbe darf kein Gegner haben (die Farbe laesst sich mitten in der Serie wechseln)
  farbenPruefen: function (s, eigene) {
    var da = s.gegner.map(function (g) { return g.farbe; }), k;
    s.gegner.forEach(function (g) {
      if (g.farbe !== eigene) return;
      for (k = 0; k < Rennen.Autos.FARBEN.length; k++) if (k !== eigene && da.indexOf(k) < 0) { g.farbe = k; return; }
    });
  },

  // Rennen beendet: Punkte verteilen und die Gegner fuer das naechste Rennen staerker machen
  werten: function (s, lauf) {
    var S = Rennen.Serie, W = S.WERTE, ziel = Rennen.Niveau.gegnerZeiten(lauf).map(function (z) { return s.gegner[z.gegner.serie]; });
    ziel.splice(lauf.ergebnis.platz - 1, 0, s.ich);
    ziel.forEach(function (wer, k) {
      wer.zuletzt = S.PUNKTE[k] || 0;
      wer.punkte += wer.zuletzt;
      if (k === 0) wer.siege++;
    });
    var neu = S.messen(lauf, s.niveau), anzahl = s.welten.length, nr, soll, vorher = s.niveau;
    s.koennen = s.bekannt ? s.koennen + (neu - s.koennen) * W.gewicht : neu;
    s.bekannt = true;
    s.plaetze.push(lauf.ergebnis.platz);
    if (Array.isArray(s.verlauf)) s.verlauf.push(vorher);
    s.nummer = 0;
    nr = s.plaetze.length;
    if (nr < anzahl) {
      soll = s.koennen + W.anfang + (W.ende - W.anfang) * nr / (anzahl - 1);
      soll = Math.max(vorher + W.mindestens, Math.min(vorher + W.hoechstens, soll));
      s.niveau = S.begrenzen(soll, nr, anzahl);
      s.schritt = s.niveau - vorher;
    }
  },

  // Tempo-Text: gegenueber dem ersten Rennen (dort sieht man die Steigerung am besten), sonst gegenueber dem letzten
  tempoText: function (s) {
    var N = Rennen.Schwierigkeit.niveau, t = Rennen.Niveau.zwischen, nr = s.plaetze.length;
    var alt = nr > 1 && Array.isArray(s.verlauf) && s.verlauf.length === nr ? s.verlauf[0] : nr === 1 ? s.niveau - s.schritt : null;
    if (alt === null) return '';                         // Serie aus einer aelteren Fassung
    return Math.max(1, Math.round((t(N.tempo, s.niveau) / t(N.tempo, alt) - 1) * 100)) + ' % schneller als im ersten Rennen';
  },

  // Hoehe der Stufen in Prozent, eine je Rennen bis zum naechsten: oben die neue, dazwischen im richtigen Verhaeltnis
  treppe: function (s) {
    var nr = s.plaetze.length, v = Array.isArray(s.verlauf) && s.verlauf.length === nr ? s.verlauf.concat(s.niveau) : null;
    var oben = 40 + 60 * nr / Math.max(1, s.welten.length - 1), h = [], i;
    for (i = 0; i <= nr; i++) h.push(20 + (oben - 20) * (v ? (v[i] - v[0]) / Math.max(0.01, v[nr] - v[0]) : i / Math.max(1, nr)));
    return h;
  },

  // Gesamtwertung: [{ ich, farbe, punkte, siege, zuletzt }], bei gleichen Punkten zaehlen die Siege, dann steht man selbst vorn
  tabelle: function (s, eigeneFarbe) {
    var alle = [{ ich: true, farbe: eigeneFarbe, wer: s.ich, i: -1 }].concat(s.gegner.map(function (g, i) { return { ich: false, farbe: g.farbe, wer: g, i: i }; }));
    alle.sort(function (a, b) { return b.wer.punkte - a.wer.punkte || b.wer.siege - a.wer.siege || a.i - b.i; });
    return alle;
  },

  gueltig: function (s) {
    var L = Rennen.LandschaftWahl.reihenfolge, F = Rennen.Autos.FARBEN;
    function zahlen(w) { return w && w.punkte >= 0 && w.siege >= 0 && w.zuletzt >= 0; }
    return !!(s && s.fassung === Rennen.Serie.FASSUNG && Array.isArray(s.welten) && s.welten.length && s.welten.every(function (w) { return L.indexOf(w) >= 0; }) &&
      Array.isArray(s.plaetze) && s.plaetze.length <= s.welten.length && typeof s.niveau === 'number' && typeof s.koennen === 'number' && s.samen > 0 &&
      zahlen(s.ich) && Array.isArray(s.gegner) && s.gegner.length === Rennen.Rennlauf.GEGNER_ZAHL && s.gegner.every(function (g) { return zahlen(g) && F[g.farbe]; }));
  },

  // --- Bildschirm und Speicher ---------------------------------------------------------------------

  // h: { garage() -> Nummer, starten(welt, nummer), startbild() }
  neu: function (h) {
    var S = Rennen.Serie, L = Rennen.LandschaftWahl, SCHLUESSEL = 'kinderspiele.rennen.serie.platz';
    var voraus = null, stand = null, akte = null, garage = -1, frage = false, offenSeit = -1e4;
    function el(id) { return document.getElementById(id); }
    function mach(art, klasse, text) { var e = document.createElement(art); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; }

    // Kachel auf dem Startbild
    var kachel = mach('button', 'serie-kachel');
    kachel.id = 'serie-auf'; kachel.type = 'button';
    kachel.innerHTML = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M17 8h26v17a13 13 0 0 1-26 0z" fill="#ffd84d"/><path d="M17 13H8c0 11 4 16 11 16M43 13h9c0 11-4 16-11 16" fill="none" stroke="#ffd84d" stroke-width="4"/><path d="M27 36h6v9h9v7H18v-7h9z" fill="#ffd84d"/></svg><span><b>Serie</b><i id="serie-stand"></i></span>';
    el('welten').appendChild(kachel);

    var schirm = mach('div', 'schirm zz bl');
    schirm.id = 'serie';
    schirm.innerHTML = '<button type="button" id="serie-zurueck" class="zurueck-knopf">Zurück</button><h1 id="serie-titel"></h1><div id="serie-welten"></div>' +
      '<div id="serie-spalten"><ol id="serie-tabelle" aria-label="Gesamtwertung"></ol><div id="serie-seite"><div id="serie-tempo" role="status"><b id="serie-tempo-titel"></b><div id="serie-treppe" aria-hidden="true"></div><span id="serie-tempo-text"></span></div><p id="serie-text" role="status"></p>' +
      '<button type="button" id="serie-start" class="zz-gross"></button><button type="button" id="serie-neu" class="pille">Neu beginnen</button>' +
      '<div id="serie-frage"><p>Wirklich von vorn? Deine Punkte sind dann weg.</p><div class="zz-knoepfe"><button type="button" id="serie-ja" class="pille">Ja, von vorn</button><button type="button" id="serie-nein" class="pille">Nein</button></div></div>' +
      '<p id="serie-best"></p></div></div>';
    el('startschirm').parentNode.insertBefore(schirm, el('startschirm').nextSibling);

    // akte: { fassung, stand (laufende oder fertige Serie), koennen (fuer die naechste Serie), best: { platz, punkte } }
    function laden() {
      if (garage === h.garage()) return;
      garage = h.garage(); frage = false; voraus = null;
      try { akte = JSON.parse(localStorage.getItem(SCHLUESSEL + (garage + 1))); } catch (e) { akte = null; }
      if (!akte || akte.fassung !== S.FASSUNG) akte = { fassung: S.FASSUNG };
      stand = S.gueltig(akte.stand) ? akte.stand : null;
      if (typeof akte.koennen !== 'number') akte.koennen = null;
      if (!akte.best || !(akte.best.platz > 0)) akte.best = null;
    }
    function sichern() {
      akte.stand = stand;
      try { localStorage.setItem(SCHLUESSEL + (garage + 1), JSON.stringify(akte)); } catch (e) { /* gilt dann bis die Seite geschlossen wird */ }
    }
    function fertig() { return !!stand && stand.plaetze.length >= stand.welten.length; }
    function platz() { return S.tabelle(stand, 0).findIndex(function (z) { return z.ich; }) + 1; }

    function auto(farbe) {
      var c = mach('canvas'), b = Rennen.Fahrzeuge.mobil(Rennen.Landschaften.sommerwald, farbe, false, true), k;
      c.width = 96; c.height = 72;
      if (b) { k = Math.min(96 / b.width, 72 / b.height); c.getContext('2d').drawImage(b, (96 - b.width * k) / 2, (72 - b.height * k) / 2, b.width * k, b.height * k); }
      return c;
    }

    function kachelText() {
      laden();
      el('serie-stand').textContent = !stand || fertig() ? 'Alle ' + L.reihenfolge.length + ' Welten nacheinander' : stand.plaetze.length ? 'Weiter mit Rennen ' + (stand.plaetze.length + 1) + ' von ' + stand.welten.length : 'Rennen 1 wartet';
    }

    function stufe() { return stand.schritt < 0.4 ? 'etwas schneller' : stand.schritt < 1.2 ? 'schneller' : 'viel schneller'; }

    // Treppe: je Rennen eine Stufe, die neue waechst orange hoch
    function tempoZeigen(nr, anzahl) {
      el('serie-tempo-titel').textContent = 'Die Gegner werden ' + stufe() + '!';
      el('serie-tempo-text').textContent = (stand.schritt < 1.2 ? '' : 'Weil du so stark warst: ') + S.tempoText(stand);
      var h = S.treppe(stand), i, d;
      el('serie-treppe').innerHTML = '';
      for (i = 0; i < anzahl; i++) {
        d = mach('i', i === nr ? 'neu' : i > nr ? 'offen' : '');
        d.style.height = (i > nr ? 14 : h[i]).toFixed(1) + '%';
        el('serie-treppe').appendChild(d);
      }
    }

    function endeText(p) {
      var erster = S.tabelle(stand, 0)[0];
      return 'Du hast ' + stand.ich.punkte + ' Punkte geholt.' + (p > 1 ? ' Gewonnen hat ' + S.NAMEN[erster.i] + ' mit ' + erster.wer.punkte + ' Punkten.' : '');
    }

    function zeigen() {
      laden();
      var nr = stand ? stand.plaetze.length : 0, welten = stand ? stand.welten : L.reihenfolge, aus = fertig(), farbe = Rennen.Garage.platz(garage).farbe, p;
      if (stand) S.farbenPruefen(stand, farbe);
      p = aus ? platz() : 0;
      el('serie-titel').textContent = aus ? (p === 1 ? 'Serie gewonnen!' : 'Serie geschafft: Platz ' + p + ' von 8') : nr ? 'Rennen ' + (nr + 1) + ' von ' + welten.length : 'Serie';
      el('serie-welten').innerHTML = '';
      welten.forEach(function (w, i) {
        var d = mach('div', 'serie-welt' + (i < nr ? ' da' : i === nr ? ' dran' : '')), c = mach('canvas');
        c.width = Rennen.Vorschau.BREITE; c.height = Rennen.Vorschau.HOEHE;
        Rennen.Vorschau.welt(c, Rennen.Landschaften[w], farbe);
        d.appendChild(c);
        d.appendChild(mach('span', '', Rennen.Landschaften[w].name));
        if (i < nr) d.appendChild(mach('b', stand.plaetze[i] < 4 ? 'p' + stand.plaetze[i] : '', stand.plaetze[i] + '.'));
        el('serie-welten').appendChild(d);
      });
      el('serie-tabelle').innerHTML = '';
      if (!stand && !voraus) voraus = S.beginnen(L.reihenfolge, Rennen.Garage.platz(garage), akte.koennen);
      if (voraus) S.farbenPruefen(voraus, farbe);
      el('serie-tabelle').className = nr ? '' : 'vorstellen';
      el('serie-tabelle').setAttribute('aria-label', nr ? 'Gesamtwertung' : 'Deine Gegner');
      if (!nr) el('serie-tabelle').appendChild(mach('li', 'kopf', 'Deine Gegner'));
      S.tabelle(stand || voraus, farbe).filter(function (z) { return nr || !z.ich; }).forEach(function (z, i) {
        var li = mach('li', z.ich ? 'ich' : '');
        if (nr) li.appendChild(mach('span', '', (i + 1) + '.'));
        li.appendChild(auto(z.farbe));
        li.appendChild(mach('span', '', z.ich ? 'Du' : S.NAMEN[z.i]));
        if (!nr) { el('serie-tabelle').appendChild(li); return; }
        li.appendChild(mach('i', '', '+' + z.wer.zuletzt));
        li.appendChild(mach('span', '', String(z.wer.punkte)));
        el('serie-tabelle').appendChild(li);
      });
      el('serie-text').textContent = aus ? endeText(p) : nr ? '' :
        'Fahr alle ' + welten.length + ' Welten nacheinander und sammle Punkte. Von Rennen zu Rennen werden die Gegner schneller. Du kannst jederzeit aufhören und später weiterfahren.';
      el('serie-tempo').style.display = nr && !aus ? '' : 'none';
      if (nr && !aus) tempoZeigen(nr, welten.length);
      el('serie-start').textContent = aus ? 'Neue Serie' : nr ? 'Weiter: ' + Rennen.Landschaften[welten[nr]].name : 'Start';
      el('serie-neu').style.display = nr && !aus && !frage ? '' : 'none';
      el('serie-frage').style.display = frage ? 'block' : 'none';
      el('serie-best').textContent = akte.best ? 'Deine beste Serie: Platz ' + akte.best.platz + ' mit ' + akte.best.punkte + ' Punkten' : '';
      schirm.style.display = 'flex';
      schirm.scrollTop = 0;
    }
    function zu() { schirm.style.display = 'none'; }

    kachel.addEventListener('click', function () { el('startschirm').style.display = 'none'; zeigen(); });
    el('serie-zurueck').addEventListener('click', function () { frage = false; zu(); kachelText(); h.startbild(); });
    el('serie-neu').addEventListener('click', function () { if (performance.now() - offenSeit < 700) return; frage = true; zeigen(); });
    el('serie-nein').addEventListener('click', function () { frage = false; zeigen(); });
    el('serie-ja').addEventListener('click', function () { frage = false; akte.koennen = stand.koennen; stand = null; sichern(); zeigen(); });
    el('serie-start').addEventListener('click', function () {
      if (!stand || fertig()) stand = S.beginnen(L.reihenfolge, Rennen.Garage.platz(garage), akte.koennen);
      if (voraus) { stand.gegner = voraus.gegner; voraus = null; }                  // die Farben, die eben zu sehen waren
      var welt = stand.welten[stand.plaetze.length];
      // Die Strecke steht fest, bis das Rennen beendet ist: Nach einem Abbruch faehrt man dieselbe noch einmal
      if (!stand.nummer || L.schluessel(stand.nummer) !== welt) stand.nummer = L.nummerWuerfeln(undefined, welt);
      sichern();
      frage = false;
      h.starten(welt, stand.nummer);
    });

    return {
      // aus dem Rennen: ohne offene Frage, und ein doppelter Tipp auf "Weiter" darf nicht auf "Neu beginnen" landen
      zeigen: function () { frage = false; offenSeit = performance.now(); zeigen(); }, zu: zu, kachelText: kachelText,
      niveau: function () { return stand.niveau; },
      samen: function () { return stand.samen + 31 * stand.plaetze.length; },
      aufstellen: function (lauf) { S.farbenPruefen(stand, lauf.auto.farbe); S.aufstellen(stand, lauf); },
      // Im Ziel: Punkte eintragen, sofort speichern, Text fuer das Ergebnisbild
      fertig: function (lauf) {
        S.werten(stand, lauf);
        var punkte = stand.ich.zuletzt, p;
        akte.koennen = stand.koennen;
        if (fertig()) {
          p = platz();
          if (!akte.best || p < akte.best.platz || p === akte.best.platz && stand.ich.punkte > akte.best.punkte) akte.best = { platz: p, punkte: stand.ich.punkte };
        }
        sichern();
        var sieger = stand.gegner.findIndex(function (g) { return g.zuletzt === S.PUNKTE[0]; });
        return (punkte === 1 ? '1 Punkt für die Serie' : punkte + ' Punkte für die Serie') + (sieger < 0 ? '' : '. Gewonnen hat ' + S.NAMEN[sieger] + '.');
      }
    };
  }
};
