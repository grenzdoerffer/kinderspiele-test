// Zeichnen: Himmel, Huegelketten, Strasse aus Teilstuecken, Randobjekte und das Auto von hinten.
// Das Zeichenverfahren (Teilstuecke von hinten nach vorne, Huegel verdecken die Strasse
// dahinter) stammt aus "javascript-racer" von Jake Gordon
// (https://github.com/jakesgordon/javascript-racer, MIT-Lizenz). Der Code ist neu
// geschrieben, alle Bilder sind selbst gezeichnet. Lizenztext: siehe LIZENZEN.md im Hauptordner.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Zeichner = function (leinwand, strecke) {
  this.leinwand = leinwand;
  this.ctx = this.ctx2d = Rennen.Zeichner.begrenzt(leinwand.getContext('2d'), leinwand);
  this.leinwand2d = leinwand;
  this.strecke = strecke;
  this.daten = strecke.daten;
  this.artWaehlen();
  this.objekteBauen();
  // Autobilder (Form, Farbe, mit oder ohne Bremslicht): werden erst bei Bedarf gezeichnet und gemerkt
  this.autoBilder = {};
  this.eimer = [];
  for (f = 0; f < Rennen.Technik.sichtweite; f++) this.eimer.push([]);
  this.turboRand = null;
  this.breite = 0;
  this.hoehe = 0;
  this.ebenen = [];
  this.himmelBild = null;
  this.wolkenBild = null;
};

// Was kurz vor der Kamera liegt, waere rechnerisch viele tausend Bildpunkte breit. Der Browser rechnet dann (auf dem iPad)
// das ganze Riesenbild aus, und das Spiel steht. Darum wird von sehr grossen Bildern nur der sichtbare Ausschnitt gezeichnet.
// Gilt fuer alles, was auf die Leinwand kommt. getTransform: Safari ab 11.1.
Rennen.Zeichner.begrenzt = function (ctx, leinwand) {
  var malen = ctx.drawImage;
  // Abschnitt [a, e] einer Achse: Ausschnitt der Quelle und Ziel, je einen Quellpunkt groesser als sichtbar (weicher Rand)
  function achse(q, ql, z, zl, massstab, versatz, ende) {
    var p = -versatz / massstab, r = (ende - versatz) / massstab, je = ql / zl, a, b;
    a = (Math.min(p, r) - z) * je - 1; b = (Math.max(p, r) - z) * je + 1;
    a = Math.max(0, Math.floor(a)); b = Math.min(ql, Math.ceil(b));
    return b <= a ? null : [q + a, b - a, z + a / je, (b - a) / je];
  }
  ctx.drawImage = function (bild, a, b, c, d, e, f, g, h) {
    var n = arguments.length, t, w, k, x, y;
    if (n === 3) { malen.call(ctx, bild, a, b); return; }
    if (n === 5) { e = a; f = b; g = c; h = d; a = b = 0; c = bild.naturalWidth || bild.width; d = bild.naturalHeight || bild.height; }
    if (g > leinwand.width || h > leinwand.height) {
      t = ctx.getTransform();
      if (!t.b && !t.c && t.a && t.d) {
        x = achse(a, c, e, g, t.a, t.e, leinwand.width); y = achse(b, d, f, h, t.d, t.f, leinwand.height);
        if (!x || !y) return;
        a = x[0]; c = x[1]; e = x[2]; g = x[3]; b = y[0]; d = y[1]; f = y[2]; h = y[3];
      }
    }
    malen.call(ctx, bild, a, b, c, d, e, f, g, h);
  };
  return ctx;
};

// Zeichenart waehlen: Welten mit "schnell: true" malt der Grafikchip direkt (gl-leinwand.js), alle anderen
// und alle Geraete ohne WebGL 2 die gewoehnliche 2D-Leinwand. Beide Leinwaende liegen uebereinander, nur eine ist sichtbar.
Rennen.Zeichner.prototype.artWaehlen = function (zurueck) {
  var Z = this, will = !zurueck && !this.glKaputt && !!this.daten.schnell && !!Rennen.GLLeinwand, c;
  if (will && !this.ctxGl) {
    c = document.createElement('canvas');
    c.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:none;pointer-events:none';
    this.ctxGl = Rennen.GLLeinwand.neu(c);
    if (this.ctxGl) {
      if (this.leinwand2d.parentNode) this.leinwand2d.parentNode.insertBefore(c, this.leinwand2d.nextSibling);
      c.addEventListener('webglcontextlost', function () { if (Z.ctxGl && Z.ctxGl.canvas === c) Z.glAus('Grafikspeicher verloren'); });      // nicht fuer eine alte Leinwand
    } else this.glKaputt = true;
  }
  will = will && !!this.ctxGl;
  if (will === (this.ctx !== this.ctx2d)) return;
  this.aufraeumen();
  if (this.ctxGl && this.ctxGl.gl && !this.glKaputt) this.ctxGl.vergessen();
  this.ctx = will ? this.ctxGl : this.ctx2d;
  this.leinwand = will ? this.ctxGl.canvas : this.leinwand2d;
  if (this.ctxGl) this.ctxGl.canvas.style.display = will ? 'block' : 'none';
  if (this.breite) this.groesse(this.breite, this.hoehe);
};

// Hat das Geraet die Grafik waehrend eines Rennens abgeschaltet, bekommt das naechste Rennen eine neue Leinwand (hoechstens dreimal)
Rennen.Zeichner.prototype.glNochmal = function () {
  if (!this.glVerloren || (this.glNeu = (this.glNeu || 0) + 1) > 3) return;
  if (this.ctxGl && this.ctxGl.canvas.parentNode) this.ctxGl.canvas.parentNode.removeChild(this.ctxGl.canvas);
  this.ctxGl = null; this.glKaputt = this.glVerloren = false; Rennen.GLLeinwand.grund = '';
};

// Rueckfall: ab jetzt bis zum naechsten Laden der Seite die gewoehnliche Leinwand. Das Rennen laeuft weiter.
Rennen.Zeichner.prototype.glAus = function (grund) {
  if (this.glKaputt) return;
  this.glKaputt = true; this.glVerloren = /verloren/.test(String(grund)); Rennen.GLLeinwand.grund = String(grund);
  this.artWaehlen(true);
  if (this.glVerloren && this.beiVerlust) this.beiVerlust();
};
// Stuerzt die Grafik ab, sind auch die selbst gemalten Bilder leer
Rennen.Zeichner.prototype.bilderLeer = function () {
  var c = document.createElement('canvas'), x, n = 0, k, b;
  c.width = c.height = 8; x = c.getContext('2d');
  for (k in this.objekte) {
    b = this.objekte[k].bild;
    if (!b || !b.getContext || !b.width) continue;
    x.clearRect(0, 0, 8, 8); x.drawImage(b, 0, 0, 8, 8);
    if (Array.prototype.some.call(x.getImageData(0, 0, 8, 8).data, function (w) { return w > 0; })) return false;
    if (++n > 5) return true;
  }
  return n > 0;
};

// Selbst gezeichnete Bilder, die nicht mehr gebraucht werden, sofort hergeben: im Grafikspeicher und auf der Leinwand
Rennen.Zeichner.prototype.hergeben = function (x) {
  var Z = this;
  if (!x) return;
  if (Array.isArray(x)) { x.forEach(function (y) { Z.hergeben(y); }); return; }
  if (!x.getContext) return;
  if (this.ctxGl && this.ctxGl.vergiss && !this.glKaputt) this.ctxGl.vergiss(x);
  if (x.halb) { this.hergeben(x.halb); x.halb = null; }
  x.width = x.height = 0;
};

// Wandbilder gehoeren zu einer Strecke: vor jedem Rennen die der letzten hergeben
Rennen.Zeichner.prototype.streckenBilderWeg = function () {
  var M = this.wandbilder, k, Z = this;
  for (k in M && M.je || {}) M.je[k].forEach(function (f) { if (f.m) Z.hergeben(f.m.bild); });
  this.wandbilder = null;
};

// Zwischenspeicher der alten Welt freigeben (Safari gibt grosse Zeichenflaechen sonst erst spaet her)
Rennen.Zeichner.prototype.aufraeumen = function () {
  [this.wandMuster, this.belagStufen].forEach(function (merk) {
    for (var k in merk || {}) if (merk[k] && merk[k].bild.getContext) merk[k].bild.width = merk[k].bild.height = 0;
  });
  this.streckenBilderWeg();
  this.wandMuster = this.belagStufen = this.gemaelde = this.hangBilder = this.schildKasten = null;
};

// Andere Welt: alle selbst gezeichneten Bilder der alten sofort hergeben. Sonst liegen beim Wechsel beide Welten im
// Speicher (das iPad raeumt spaet auf). Nur Flaechen, die allein diesem Zeichner gehoeren; Bilddateien bleiben unberuehrt.
Rennen.Zeichner.prototype.bilderFreigeben = function () {
  function weg(x) {
    if (!x) return;
    if (Array.isArray(x)) { x.forEach(weg); return; }
    if (!x.getContext) return;
    if (x.halb) weg(x.halb);
    x.halb = null; x.width = x.height = 0;
  }
  function alle(o) { for (var k in o || {}) weg(o[k]); }
  var k, o = this.objekte, C = this.hangBilder;
  for (k in o) { weg(o[k].bild); (o[k].varianten || []).forEach(function (v) { weg(v.bild); }); }
  alle(this.autoBilder); alle(this.stadtBilder); alle(this.schildBilder); alle(this.gemaelde); alle(this.eisSzenen);
  if (C) { weg(C.pan); weg(C.tal); alle(C.wand); }
  weg([this.panorama, this.tiefenBild, this.himmelBild, this.wolkenBild]);
  this.autoBilder = {}; this.stadtBilder = this.eisSzenen = this.panorama = this.tiefenBild = null;
};

// Vor dem Countdown einmal unsichtbar durch alle Tunnel fahren: So sind Waende, Wandbilder und Belag schon fertig,
// und beim Einfahren ruckelt nichts.
Rennen.Zeichner.prototype.probeStellen = function () {
  var stellen = [], a;
  (this.strecke.tunnel || []).forEach(function (tu) {
    for (var s = -12; s < tu.laenge; s += 24) stellen.push(tu.von + s);
  });
  if (this.ctx !== this.ctx2d) for (a = 0; a < this.strecke.teile.length; a += 20) stellen.push(a);      // Grafikchip: ganze Runde, dann liegt jedes Bild schon im Grafikspeicher
  if (this.ctx !== this.ctx2d) (this.strecke.tunnel || []).forEach(function (tu) { for (var s = -12; s < tu.laenge; s += 6) if ((s + 12) % 24) stellen.push(tu.von + s); });
  return stellen;
};
Rennen.Zeichner.prototype.probeBild = function (lauf, s) {
  var sp = Object.create(lauf.spieler), stift = this.ctx !== this.ctx2d ? this.ctx : null;
  sp.position = Math.max(0, s) * Rennen.Technik.segmentLaenge + 7;
  if (stift) stift.schaerfe = 0.25;                                          // zum Vorladen reicht ein kleines Bild
  this.probe = true;                                                         // Zuege ueberall zeigen, damit ihre Bilder bereitliegen
  try { this.zeichne(sp, lauf); } finally { this.probe = false; if (stift) stift.schaerfe = 1; }
};
Rennen.Zeichner.prototype.probeEnde = function (lauf) {
  var Z = this, stift = this.ctx !== this.ctx2d ? this.ctx : null, sp = Object.create(lauf.spieler), tu = this.daten.tunnel, a, b, m, mehr;
  if (stift && tu && tu.gemalt) for (a = 0; a < 6; a++) for (b = 0; b < 4; b++) {
    m = Rennen.Tunnelwand.muster(this, tu.gemalt.wand, a, b); if (m) stift.textur(m.bild, true);
  }
  if (stift && tu && tu.gemalt && tu.gemalt.mosaik) {          // auch die Halle und den Bogen am Tunnelmund
    mehr = [tu.gemalt.kammer, tu.einfahrt.bogen];
    mehr.forEach(function (pfad) { for (a = 0; a < 6; a++) for (b = 0; b < 4; b++) { m = Rennen.Tunnelwand.muster(Z, pfad, a, b); if (m) stift.textur(m.bild, true); } });
  }
  var wand = stift && this.hangBilder && this.hangBilder.wand;
  if (wand) ['fels', 'mauer', 'stuetze'].forEach(function (n) { (wand[n] || []).forEach(function (bild) { stift.textur(bild, true); }); (wand[n] || []).forEach(function (bild) { stift.textur(bild, false); }); });
  if (stift) {
    sp.position = 7; sp.turboAnteil = 1; Z.zeichne(sp, lauf);                // auch der Turbo-Rand liegt dann bereit: sonst hakt es beim ersten Turbo
    if (this.ctx !== stift) return;
    stift.abwarten(); Z.zeichne(lauf.spieler, lauf);                          // erst weiter, wenn der Grafikchip fertig ist: sonst haengt der Anfang der Fahrt
  }
  // Auf dem Grafikchip hat die Probefahrt die noetigen Fassungen schon gebaut; weitere kosten nur Speicher und Arbeit nach dem Start
  if (!stift) {
    if (this.daten.belag) for (a = 0; a < 7; a++) for (b = 0; b < 2; b++) Rennen.Belag.fassung(this, this.daten.belag.bild, a, b);
    if (this.daten.boden) for (a = 0; a < 7; a++) for (b = 0; b < 2; b++) Rennen.Belag.fassung(this, this.daten.boden.bild, a, b);
  }
  if (this.strecke.tempel) Rennen.Tempelberg.vorbereiten(this);
};
// In einem Rutsch (Rennen zu zweit): alle acht Bilder auf den Grafikchip warten, damit sich dort nichts staut
Rennen.Zeichner.prototype.probefahrt = function (lauf) {
  if (!this.breite) return;
  var Z = this, art = this.ctx;
  this.probeStellen().every(function (s, i) {
    Z.probeBild(lauf, s);
    if (Z.ctx === art && art !== Z.ctx2d && i % 8 === 7) art.abwarten();
    return Z.ctx === art;
  });
  if (this.ctx === art) this.probeEnde(lauf);
};

// Alles fuer das Rennen in Haeppchen auf den Grafikchip bringen, mit echten Pausen dazwischen. In einem Rutsch waren es ueber 400 MB
// ohne Luft zum Aufraeumen; auf dem iPad stuerzte dabei die Grafik ab und alle gemalten Bilder waren leer (30.12.2026).
// schlange: vorher gesammelte Aufgaben (vorwaermen, saltoVorbereiten). stand(0..1), fertig(); gilt() = false bricht still ab.
Rennen.Zeichner.prototype.HAPPEN = 16e6;       // so viele Bytes je Haeppchen
Rennen.Zeichner.prototype.inHaeppchen = function (lauf, gilt, stand, fertig, fehler) {
  var Z = this, liste = this.schlange || [], art = this.ctx, stift = art !== this.ctx2d ? art : null, n = 0;
  this.schlange = null;
  // Die grossen Bilder des Tunnels und der Strasse einzeln ablegen, sonst kaemen beim ersten Probebild ueber 60 MB auf einmal
  if (stift) {
    var D = this.daten, tu = D.tunnel, G = tu && tu.gemalt, einzeln = function (f) { liste.push(f); };
    if (G) [G.wand, G.kammer, tu.einfahrt.bogen].forEach(function (p) { if (p) einzeln(function () { var m = Rennen.Tunnelwand.muster(Z, p, 0, 0); if (m) stift.textur(m.bild, true); }); });
    if (tu && tu.einschnitt) einzeln(function () { var b = Rennen.Bilder.holen(tu.einschnitt.wand); if (b) stift.textur(b, true); });
    if (tu && !tu.einfahrt.bogen) einzeln(function () { var b = Rennen.Bilder.holen(tu.einfahrt.bild); if (b) stift.textur(b, false); });
  }
  this.probeStellen().forEach(function (s) { liste.push(function () { Z.probeBild(lauf, s); }); });
  function happen() {
    if (!gilt()) return;
    try {
      var seit = performance.now(), voll = stift && stift.speicher;
      while (n < liste.length && performance.now() - seit < 30 && !(stift && stift.speicher - voll > Z.HAPPEN) && Z.ctx === art) liste[n++]();
      if (Z.ctx !== art) return;                             // Grafik verloren: beiVerlust hat uebernommen
      if (n < liste.length) {
        if (stift) { stift.neu(); stift.abwarten(); }
        stand(n / liste.length);
        setTimeout(happen, 12);
        return;
      }
      Z.probeEnde(lauf);
    } catch (e) { fehler(e); return; }
    if (Z.ctx === art) fertig();
  }
  happen();
};

// Bilder der Randobjekte, Hindernisse und Sterne der Landschaft (aus den Daten der Landschaft)
Rennen.Zeichner.prototype.objekteBauen = function () {
  // Im Tunnel gemerkte Bilder und Farben gehoeren zur Welt (die Szenen sind nur nach Nummer gemerkt): neue Welt, neu anfangen
  this.eisSzenen = this.eisSchein = this.eisKlein = this.tunnelFarben = null;
  var alle = {}, name, d = this.daten;
  for (name in d.objekte) alle[name] = d.objekte[name];
  for (name in d.hindernisse.arten) alle[name] = d.hindernisse.arten[name];
  alle.stern = d.sterne.art;
  this.objekte = Rennen.Objekte.erzeuge(alle);
  this.autoBilder = {};   // Fahrzeuge haengen von der Landschaft ab
  this.stadtBauen();
  this.schildBilder = Rennen.Schilder.bilder(d.schild);
};

// Haeuser der Stadt: je Bild drei Stufen Dunst (0 = klar), damit ferne Haeuser verblassen, ohne durchsichtig zu werden
Rennen.Zeichner.prototype.stadtBauen = function () {
  var d = this.daten, name, b, i, c, x;
  this.stadtBilder = null;
  this.lichtFlecke = d.hochstrasse ? Rennen.Hochstrasse.flecke() : null;
  if (!d.stadt) return;
  this.stadtBilder = {};
  var namen = d.stadt.tuerme.concat(d.stadt.dach.arten, d.stadt.luft.arten);
  for (i = 0; i < namen.length; i++) {
    name = namen[i];
    b = this.objekte[name].bild;
    // unter der Hochstrasse laufen die Haeuser weiter nach unten
    if (d.hochstrasse && d.stadt.tuerme.indexOf(name) >= 0) b = Rennen.Hochstrasse.haus(b, d.hochstrasse.dunst);
    this.stadtBilder[name] = [b].concat([0.32, 0.6].map(function (a) {
      c = document.createElement('canvas');
      c.width = b.width; c.height = b.height;
      x = c.getContext('2d');
      x.drawImage(b, 0, 0);
      x.globalCompositeOperation = 'source-atop';
      x.globalAlpha = a;
      x.fillStyle = d.farben.nebel;
      x.fillRect(0, 0, c.width, c.height);
      return c;
    }));
  }
};

// Neue Strecke, eventuell mit anderer Landschaft: Bilder und Hintergrund neu machen (Autos bleiben)
Rennen.Zeichner.prototype.streckeSetzen = function (strecke) {
  var alt = this.daten && this.daten.landschaftName;
  this.strecke = strecke;
  this.daten = strecke.daten;
  var neu = this.daten.landschaftName !== alt || this.bildStand !== this.stand();
  // Vor jedem Rennen beginnt der Grafikspeicher leer. Sonst wuchs er mit jedem Rennen, bis das iPad die Grafik abschaltete
  if (this.ctxGl && !this.glKaputt) this.ctxGl.vergessen();
  this.streckenBilderWeg();
  if (neu) {
    if (alt) this.bilderFreigeben();
    this.aufraeumen();
  }
  this.glNochmal();
  this.artWaehlen();
  if (neu) {
    this.objekteBauen();
    if (this.breite) this.baueHintergrund();
  }
};

// Alle Objektbilder einmal winzig auf die Buehne zeichnen (vor dem Countdown), damit beim ersten Auftauchen
// im Rennen nichts mehr vorbereitet werden muss. Das naechste Bild uebermalt das sofort.
Rennen.Zeichner.prototype.vorwaermen = function () {
  var Z = this, name;
  function tu(f) { if (Z.schlange) Z.schlange.push(f); else f(); }      // gesammelt fuer inHaeppchen oder sofort
  function einmal(b) { if (b) Z.ctx.drawImage(b, 0, 0, 2, 2); }
  function klein(b) {                                    // samt der verkleinerten Fassungen fuer die Ferne (fein)
    if (!b) return;
    Rennen.Zeichner.fein(b, 14);
    for (var n = 0; b && n < 6; n++, b = b.halb) einmal(b);
  }
  Object.keys(this.objekte).forEach(function (n) {
    tu(function () { var o = Z.objekte[n]; klein(o.bild); (o.varianten || []).forEach(function (v) { klein(v.bild); }); });
  });
  tu(function () {
    einmal(Z.panorama);
    einmal(Z.tiefenBild);
    for (var n in Z.schildBilder) einmal(Z.schildBilder[n]);
  });
  for (name in this.stadtBilder) this.stadtBilder[name].forEach(function (b) { tu(function () { einmal(b); }); });
  // eigene Fahrzeuge (mit Einfaerben) jetzt fertig machen, nicht erst im Rennen
  if (this.daten.fahrzeuge) {
    Rennen.Autos.FARBEN.forEach(function (_, f) { tu(function () { for (var b = 0; b < 2; b++) klein(Z.autoBild(0, f, b === 1)); }); });
    Rennen.Verkehr.FARBEN.forEach(function (_, f) { Rennen.Verkehr.FORMEN.forEach(function (form) { tu(function () { for (var b = -1; b <= 1; b++) klein(Z.verkehrBild(form, f, b)); }); }); });
    tu(function () {
      var F = Z.daten.fahrzeuge, f, b;
      if (F.marke) for (b = -1; b <= 1; b++) klein(Z.verkehrBild('lieferwagen', 0, b, true));
      if (Z.spielerAuto) for (b = 0; b < 2; b++) einmal(Z.spielerBild(b === 1));
      if (F.fahrer && Rennen.Fahrer) {                       // Lenkhaltungen des eigenen Fahrers
        for (f = 0; f < Rennen.Autos.FARBEN.length; f++) Rennen.Fahrer.quelle(Z.autoBild(0, f, false), F.fahrer);
        if (Z.spielerAuto) for (f = -Rennen.Fahrer.STUFEN; f <= Rennen.Fahrer.STUFEN; f++) einmal(Rennen.Fahrer.haltung(Z.spielerBild(false), F, f / Rennen.Fahrer.STUFEN));
      }
    });
  }
  if (this.daten.hang && Rennen.BergVerkehr) Object.keys(Rennen.BergVerkehr.ARTEN).forEach(function (n) { tu(function () { einmal(Rennen.Bilder.holen('bilder/bergpass/' + n + '.webp')); }); });
};

// Wie viele Bilder-Ladungen sind fertig (bilder.js)
Rennen.Zeichner.prototype.stand = function () { return Rennen.Bilder ? Rennen.Bilder.stand : 0; };

// Alles neu aufbauen (Bilder sind inzwischen geladen)
Rennen.Zeichner.prototype.neuAufbauen = function () {
  if (this.ctxGl && !this.glKaputt) this.ctxGl.vergessen();
  this.objekteBauen();
  if (this.breite) this.baueHintergrund();
};

Rennen.Zeichner.prototype.groesse = function (breite, hoehe) {
  this.breite = breite;
  this.hoehe = hoehe;
  this.leinwand.width = breite;
  this.leinwand.height = hoehe;
  this.baueHintergrund();
  // Turbo: farbiger Rand
  var g = this.ctx.createRadialGradient(breite / 2, hoehe / 2, hoehe * 0.35, breite / 2, hoehe / 2, breite * 0.62);
  g.addColorStop(0, 'rgba(90,210,255,0)');
  g.addColorStop(1, 'rgba(90,210,255,0.55)');
  this.turboRand = g;
};

// ---------------------------------------------------------------------------
// Hintergrund (einmal vorbereitet, dann nur noch verschoben)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.neueFlaeche = function (b, h) {
  var c = document.createElement('canvas');
  c.width = b;
  c.height = h;
  return c;
};

Rennen.Zeichner.prototype.baueHintergrund = function () {
  var B = this.breite, H = this.hoehe, f = this.daten.farben;
  var horizont = Math.round(H / 2);

  // Panorama aus einer Bilddatei: einmal auf die Bildschirmgroesse bringen, spaeter nur noch verschieben
  this.bildStand = this.stand();
  this.hergeben([this.panorama, this.tiefenBild, this.himmelBild, this.wolkenBild, this.turboRand && this.turboRand.bild].concat((this.ebenen || []).map(function (e) { return e.bild; })));
  if (this.turboRand && this.turboRand.bild) this.turboRand.bild = null;
  this.panorama = this.himmelBild = this.wolkenBild = null;
  var foto = Rennen.Bilder && Rennen.Bilder.holen(this.daten.panorama);
  if (foto) {
    var ph = horizont + 3, pb = Math.max(B, Math.round(foto.naturalWidth * ph / foto.naturalHeight));
    this.panorama = this.neueFlaeche(pb, ph);
    this.panorama.getContext('2d').drawImage(foto, 0, 0, pb, ph);
  }

  // Hochstrasse: Blick in die Tiefe unter dem Horizont (statt Boden), oben weich aus dem Dunst
  this.tiefenBild = null;
  var tief = this.daten.tiefe && Rennen.Bilder && Rennen.Bilder.holen(this.daten.tiefe);
  if (this.daten.hochstrasse) {
    var tb = this.panorama ? this.panorama.width : B, th = H - horizont, t2, g2;
    this.tiefenBild = this.neueFlaeche(tb, th);
    t2 = this.tiefenBild.getContext('2d');
    t2.fillStyle = '#111732';
    t2.fillRect(0, 0, tb, th);
    if (tief) t2.drawImage(tief, 0, 0, tb, th);
    g2 = t2.createLinearGradient(0, 0, 0, th * 0.3);
    g2.addColorStop(0, f.nebel);
    g2.addColorStop(1, 'rgba(60,65,91,0)');
    t2.fillStyle = g2;
    t2.fillRect(0, 0, tb, th * 0.3);
    Rennen.Hochstrasse.tiefeLichter(t2, tb, th, this.lichtFlecke || Rennen.Hochstrasse.flecke());
  }

  // Himmel: Verlauf bis zum Horizont, darunter Dunst
  this.himmelBild = this.neueFlaeche(B, H);
  var c = this.himmelBild.getContext('2d');
  var v = c.createLinearGradient(0, 0, 0, horizont);
  v.addColorStop(0, f.himmelOben);
  if (f.himmelMitte) v.addColorStop(0.55, f.himmelMitte);
  v.addColorStop(1, f.himmelUnten);
  c.fillStyle = v;
  c.fillRect(0, 0, B, horizont + 1);
  // Sonne (nur wenn die Landschaft eine hat): Schein und Scheibe, unten vom Horizont angeschnitten
  var so = this.daten.sonne;
  if (so) {
    var sx = so.x * B, sy = horizont - so.hoehe * H, sr = so.radius * H, sg;
    sg = c.createRadialGradient(sx, sy, sr * 0.8, sx, sy, sr * 4.2);
    sg.addColorStop(0, so.glut);
    sg.addColorStop(1, 'rgba(255,170,90,0)');
    c.fillStyle = sg;
    c.fillRect(0, 0, B, horizont + 1);
    c.fillStyle = so.rand;
    c.beginPath(); c.arc(sx, sy, sr * 1.12, 0, Math.PI * 2); c.fill();
    c.fillStyle = so.farbe;
    c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
  }
  // Sternenhimmel, Planet und Monde (nur Landschaften mit diesen Feldern)
  var dd = this.daten, q, st;
  if (dd.sternenhimmel) {
    st = dd.sternenhimmel;
    c.fillStyle = st.farbe;
    c.beginPath();
    for (q = 0; q < st.anzahl; q++) {
      var sx2 = ((q * 0.6180339 + 0.13) % 1) * B, sy2 = Math.pow((q * 0.7548776 + 0.31) % 1, 1.25) * horizont * 0.96, sr2 = Math.min(B, H) * st.groesse * (0.5 + ((q * 0.3819) % 1) * 1.1);
      c.moveTo(sx2 + sr2, sy2); c.arc(sx2, sy2, sr2, 0, 6.2832);
    }
    c.fill();
  }
  if (dd.himmelskoerper) for (q = 0; q < dd.himmelskoerper.length; q++) this.himmelskoerper(c, dd.himmelskoerper[q], B, horizont);
  // Lichtstrahlen von oben (Unterwasser)
  if (dd.strahlen) {
    var sg2 = c.createLinearGradient(0, 0, 0, horizont), sk;
    sg2.addColorStop(0, dd.strahlenFarbe);
    sg2.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sg2;
    for (q = 0; q < dd.strahlen.length; q++) {
      sk = dd.strahlen[q];
      c.beginPath();
      c.moveTo((sk.x - sk.breite / 2) * B, 0); c.lineTo((sk.x + sk.breite / 2) * B, 0);
      c.lineTo((sk.x + sk.breite * 1.4 + sk.schraeg) * B, horizont); c.lineTo((sk.x - sk.breite * 1.4 + sk.schraeg) * B, horizont);
      c.closePath(); c.fill();
    }
  }
  c.fillStyle = f.nebel;
  c.fillRect(0, horizont, B, H - horizont);

  // Wolken (ein Streifen, der sich nahtlos wiederholt)
  var wh = Math.round(H * 0.30);
  this.wolkenBild = this.neueFlaeche(B, wh);
  c = this.wolkenBild.getContext('2d');
  var wolken = [[0.10, 0.45, 0.9], [0.32, 0.22, 0.7], [0.55, 0.55, 1.0], [0.78, 0.30, 0.8], [0.93, 0.62, 0.6]];
  var n, k, dx;
  c.fillStyle = f.wolke;
  c.globalAlpha = f.wolkenAlpha || 0.85;
  for (n = 0; n < wolken.length; n++) {
    k = wolken[n];
    for (dx = -B; dx <= B; dx += B) this.wolke(c, k[0] * B + dx, k[1] * wh, B * 0.075 * k[2]);
  }
  c.globalAlpha = 1;

  // Huegelketten (form 'berge': spitze Gipfel mit Schneekappe, 'tafel': Tafelberge, sonst weiche Huegel oder Duenen)
  this.ebenen = [];
  var e, hp, cx, x, s, t, i, w, summe, profil, ey, g, ebene, ys, kappe, tafel;
  for (e = 0; e < this.daten.horizont.length; e++) {
    ebene = this.daten.horizont[e];
    hp = Math.round(ebene.hoehe * H);
    cx = this.neueFlaeche(B, hp + 6);
    c = cx.getContext('2d');
    w = ebene.wellen;
    summe = 0;
    for (i = 0; i < w.length; i++) summe += w[i][1];
    ys = [];
    for (x = 0; x <= B; x += 2) {
      s = 0;
      for (i = 0; i < w.length; i++) {
        if (ebene.form === 'berge') s += w[i][1] * (1 - 2 * Math.abs(Math.sin(Math.PI * (w[i][0] * x / B + w[i][2]))));
        else s += w[i][1] * Math.sin(2 * Math.PI * (w[i][0] * x / B + w[i][2]));
      }
      profil = 0.5 + 0.5 * s / summe;         // 0 bis 1
      if (ebene.form === 'tafel') profil = Math.round(profil * ebene.stufen) / ebene.stufen;
      ys.push([x, profil, hp - hp * (0.30 + 0.70 * profil)]);   // Oberkante
    }
    c.fillStyle = ebene.farbe;
    c.beginPath();
    c.moveTo(0, hp + 6);
    for (i = 0; i < ys.length; i++) c.lineTo(ys[i][0], ys[i][2]);
    c.lineTo(B, hp + 6);
    c.closePath();
    c.fill();
    kappe = ebene.kappe;
    if (kappe) {
      // Schnee auf den Gipfeln: alles ueber einer gezackten Linie
      c.save();
      c.clip();
      c.fillStyle = kappe.farbe;
      c.beginPath();
      c.moveTo(0, 0);
      for (i = 0; i < ys.length; i++)
        c.lineTo(ys[i][0], hp - hp * (0.30 + 0.70 * (kappe.ab + 0.05 * Math.sin(ys[i][0] * 0.21) + 0.03 * Math.sin(ys[i][0] * 0.57))));
      c.lineTo(B, 0);
      c.closePath();
      c.fill();
      c.restore();
    }
    // zum Fuss hin im Dunst verschwinden
    c.globalCompositeOperation = 'source-atop';
    g = c.createLinearGradient(0, 0, 0, hp + 6);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, f.nebel);
    c.fillStyle = g;
    c.fillRect(0, 0, B, hp + 6);
    c.globalCompositeOperation = 'source-over';
    this.ebenen.push({ bild: cx, hoehe: hp + 6 });
  }
};

// Planet (mit Ring) oder Mond im Himmelsbild. x, y: Mitte in Bildbreite / Himmelshoehe, radius in Himmelshoehe.
Rennen.Zeichner.prototype.himmelskoerper = function (c, k, B, horizont) {
  var x = k.x * B, y = k.y * horizont, r = k.radius * horizont, g, ring = k.art === 'planet' && k.ring;
  function ringZeichnen(hinten) {
    c.save();
    c.translate(x, y); c.rotate(k.neigung || 0);
    c.lineWidth = r * 0.20;
    c.strokeStyle = hinten ? k.ringDunkel : k.ring;
    c.beginPath();
    if (hinten) c.ellipse(0, 0, r * 1.75, r * 0.42, 0, Math.PI, Math.PI * 2);
    else c.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI);
    c.stroke();
    c.lineWidth = r * 0.07;
    c.beginPath();
    if (hinten) c.ellipse(0, 0, r * 1.42, r * 0.34, 0, Math.PI, Math.PI * 2);
    else c.ellipse(0, 0, r * 1.42, r * 0.34, 0, 0, Math.PI);
    c.stroke();
    c.restore();
  }
  if (ring) ringZeichnen(true);
  g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, k.hell); g.addColorStop(0.55, k.farbe); g.addColorStop(1, k.dunkel);
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  if (k.art === 'planet') {
    // weiche Baender
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = 'rgba(90,30,20,0.22)';
    c.fillRect(x - r, y - r * 0.35, r * 2, r * 0.16);
    c.fillRect(x - r, y + r * 0.15, r * 2, r * 0.22);
    c.fillStyle = 'rgba(255,230,200,0.16)';
    c.fillRect(x - r, y - r * 0.05, r * 2, r * 0.10);
    c.restore();
  } else {
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.beginPath(); c.arc(x + r * 0.3, y + r * 0.2, r * 0.22, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x - r * 0.35, y + r * 0.35, r * 0.14, 0, Math.PI * 2); c.fill();
  }
  if (ring) ringZeichnen(false);
};

Rennen.Zeichner.prototype.wolke = function (c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.arc(x + r * 1.1, y + r * 0.15, r * 0.85, 0, Math.PI * 2);
  c.arc(x - r * 1.1, y + r * 0.2, r * 0.75, 0, Math.PI * 2);
  c.arc(x + r * 0.4, y - r * 0.45, r * 0.7, 0, Math.PI * 2);
  c.fill();
};

Rennen.Zeichner.prototype.zeichneHintergrund = function (z) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe;
  var horizont = Math.round(H / 2);
  var n, e, off;
  ctx.drawImage(this.himmelBild, 0, 0);
  if (this.panorama) {
    // ersetzt Wolken und Huegel; Start in der Mitte des Bildes, Verschiebung wie bei der ersten Huegelkette
    var P = this.panorama.width;
    off = Math.floor((z.huegel[0] * P + (P / 2 - B) / 2) % P);
    if (off < 0) off += P;
    var tief = this.panoramaTief || 0, ph = this.panorama.height, wo = Math.round(ph * 0.4), k;
    if (tief) for (k = -off; k < B; k += P) {                 // von oben gesehen: Wasser oben gestreckt, die Stadt rutscht nach unten
      ctx.drawImage(this.panorama, 0, 0, P, wo, k, 0, P, wo + tief);
      ctx.drawImage(this.panorama, 0, wo, P, ph - wo, k, wo + tief, P, ph - wo);
    } else {
      ctx.drawImage(this.panorama, -off, 0);
      if (P - off < B) ctx.drawImage(this.panorama, P - off, 0);
    }
    if (this.tiefenBild) {
      ctx.drawImage(this.tiefenBild, -off, horizont + 2);
      if (P - off < B) ctx.drawImage(this.tiefenBild, P - off, horizont + 2);
    }
    if (this.daten.polarlicht) Rennen.Winterleben.polarlicht(this, z.zeitGesamt, off, P);
    if (this.daten.horizontLeben) Rennen.Bewegung.horizont(this, z, off, P);
    if (this.daten.himmel) Rennen.Himmelsleben.horizont(this, z.zeitGesamt, off, P);
    if (this.daten.siedlung) Rennen.Planetleben.horizont(this, z.zeitGesamt, off, P);
    return;
  }
  if (this.tiefenBild) ctx.drawImage(this.tiefenBild, 0, horizont + 2);
  // Wolken
  off = Math.floor(z.himmel * B);
  ctx.drawImage(this.wolkenBild, -off, Math.round(H * 0.04));
  ctx.drawImage(this.wolkenBild, B - off, Math.round(H * 0.04));
  // Huegel
  for (n = 0; n < this.ebenen.length; n++) {
    e = this.ebenen[n];
    off = Math.floor(z.huegel[n] * B);
    ctx.drawImage(e.bild, -off, horizont + 3 - e.hoehe);
    ctx.drawImage(e.bild, B - off, horizont + 3 - e.hoehe);
  }
};

// ---------------------------------------------------------------------------
// Strasse
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.polygon = function (x1, y1, x2, y2, x3, y3, x4, y4, farbe) {
  var ctx = this.ctx;
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
};

// Alte Pflasterstrasse: Steinplatten in leicht verschiedenen Toenen, versetzt, mit Fugen (Landschaft mit "platten")
Rennen.Zeichner.prototype.platten = function (x1, y1, w1, x2, y2, w2, index, P) {
  var reihe = Math.floor(index / P.laenge), n = P.anzahl, versatz = reihe % 2 ? 0.5 : 0, k, a, b, h, fuge = P.breite;
  for (k = 0; k <= n; k++) {
    a = Math.max(-1, -1 + 2 * (k - versatz) / n); b = Math.min(1, -1 + 2 * (k + 1 - versatz) / n);
    if (b <= a) continue;
    h = Math.imul(reihe * 31 + k + 7, -1640531535) >>> 0;
    if ((h >>> 28) < 11) this.polygon(x1 + w1 * a, y1, x1 + w1 * b, y1, x2 + w2 * b, y2, x2 + w2 * a, y2, P.toene[(h >>> 12) % P.toene.length]);
    if (a > -1 && w1 > 40) this.polygon(x1 + w1 * (a - fuge), y1, x1 + w1 * (a + fuge), y1, x2 + w2 * (a + fuge), y2, x2 + w2 * (a - fuge), y2, P.fuge);
  }
  if (index % P.laenge === 0 && y1 - y2 > 1.5) {
    var t = Math.min(0.3, P.quer), xm = x1 + (x2 - x1) * t, wm = w1 + (w2 - w1) * t, ym = y1 + (y2 - y1) * t;
    this.polygon(x1 - w1, y1, x1 + w1, y1, xm + wm, ym, xm - wm, ym, P.fuge);
  }
};

// Lichtnetz unter Wasser: helle, geschwungene Lichtbaender, die langsam ueber Boden und Strasse wandern ("lichtnetz").
// Jedes Band laeuft ueber L.laenge Teilstuecke, wird erst breiter und dann wieder schmal. Nur aus Rennzeit und Ort.
Rennen.Zeichner.prototype.lichtFlecken = function (x1, y1, w1, x2, y2, w2, index, L) {
  var i, h, n, v, u, a, g1, g2, zeit = this.zeitBild || 0, gruppe;
  for (i = 0; i < L.anzahl; i++) {
    n = index + i * 3;                                   // die Baender beginnen versetzt
    gruppe = Math.floor(n / L.laenge); v = n - gruppe * L.laenge;
    h = Math.imul(gruppe * L.anzahl + i + 3, -1640531535) >>> 0;
    a = L.breite * (0.6 + (h >>> 24) / 320) * (0.75 + 0.35 * Math.sin(zeit * (0.8 + (h & 7) * 0.1) + (h >>> 5 & 63) * 0.1));
    g1 = a * Math.sin(Math.PI * v / L.laenge); g2 = a * Math.sin(Math.PI * (v + 1) / L.laenge);
    u = ((h >>> 12 & 1023) / 1023 * 2 - 1) * L.weit;
    var m1 = u + 0.13 * Math.sin(index * 0.55 + zeit * 0.9 + i), m2 = u + 0.13 * Math.sin((index + 1) * 0.55 + zeit * 0.9 + i);
    this.polygon(x1 + w1 * (m1 - g1), y1, x1 + w1 * (m1 + g1), y1, x2 + w2 * (m2 + g2), y2, x2 + w2 * (m2 - g2), y2, L.farbe);
  }
};

Rennen.Zeichner.prototype.teilstueck = function (x1, y1, w1, x2, y2, w2, teil) {
  var ctx = this.ctx, f = this.daten.farben, B = this.breite;
  var spuren = Rennen.Technik.spuren;
  var hell = teil.hell;
  var r1 = w1 / Math.max(6, 2 * spuren), r2 = w2 / Math.max(6, 2 * spuren);

  var HS = this.daten.hochstrasse;
  if (HS) {
    // kein Boden: neben dem Asphalt Glas bis zur Leitplanke, darunter bleibt der Blick in die Tiefe (hochstrasse.js)
    Rennen.Hochstrasse.glas(ctx, x1, y1, w1, x2, y2, w2, teil, HS);
  } else {
    ctx.fillStyle = hell ? f.gras.hell : f.gras.dunkel;
    ctx.fillRect(0, y2, B, y1 - y2);
    // im Tunnel verdecken Waende und Tunnelboden den Sand daneben vollstaendig: nicht erst malen (Feld "ohneTunnel")
    if (this.daten.boden && !(this.daten.boden.ohneTunnel && teil.tunnel)) Rennen.Belag.daneben(this, x1, y1, w1, x2, y2, w2, teil.index, this.daten.boden, this.daten.boden.ohneTunnel && teil.grab && Math.min(teil.grab.a + teil.grab.ha, teil.grab.b + teil.grab.hb) > 0.6);
  }
  if (HS) r1 *= 0.45, r2 *= 0.45;

  var P = this.daten.piste;
  // Randstein (breiter, die Strasse wird darueber gelegt); auf der Schneepiste eine durchgehende dunkle Kante,
  // auf der Sandpiste (piste.steine) wechselnde Randsteine mit dunkler Linie zur Fahrbahn
  this.polygon(x1 - w1 - r1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 - w2 - r2, y2,
    P && !P.steine ? P.kante : hell ? f.randstein.hell : f.randstein.dunkel);
  this.polygon(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2,
    hell ? f.strasse.hell : f.strasse.dunkel);

  if (P && P.linie) {
    this.polygon(x1 - w1 * 1.04, y1, x1 - w1 * 0.98, y1, x2 - w2 * 0.98, y2, x2 - w2 * 1.04, y2, P.linie);
    this.polygon(x1 + w1 * 0.98, y1, x1 + w1 * 1.04, y1, x2 + w2 * 1.04, y2, x2 + w2 * 0.98, y2, P.linie);
  }
  if (this.daten.wiese && w1 > 8) this.wiesenFlecken(x1, y1, w1, x2, y2, w2, teil.index, this.daten.wiese.farben);

  var belag = this.daten.belag ? Rennen.Belag.zeichne(this, x1, y1, w1, x2, y2, w2, teil.index, 1) : 0;      // gemalte Fahrbahn (belag.js)

  if (P && P.neon) this.neonLinien(x1, y1, w1, x2, y2, w2, teil, P.neon);
  if (HS) {
    this.nassSpiegel(x1, y1, w1, x2, y2, w2, teil.index, HS);
    if (teil.pfeil >= 0) Rennen.Hochstrasse.pfeil(ctx, x1, y1, w1, x2, y2, w2, teil, HS.neon);
    Rennen.Hochstrasse.rand(ctx, x1, y1, w1, x2, y2, w2, HS.neon);
  }

  // gestrichelte Spurlinien
  var l1, l2, lx1, lx2, sp, sb1, sb2;
  if (P && w1 > 6 && belag < 1) {   // Pistenspuren statt Spurlinien
    var u, pb = P.rillenBreite;
    for (sp = 0; sp < P.rillen.length; sp++) {
      u = P.rillen[sp];
      if (belag) ctx.globalAlpha = 1 - belag;
      this.polygon(x1 + w1 * (u - pb), y1, x1 + w1 * (u + pb), y1, x2 + w2 * (u + pb), y2, x2 + w2 * (u - pb), y2, P.rille);
      ctx.globalAlpha = 1;
    }
  }
  if (P && P.kies && w1 > 24 && !belag) this.kiesFlecken(x1, y1, w1, x2, y2, w2, teil.index, P.kies);
  if (P && P.bueschel && w1 > 12) this.grasBueschel(x1, y1, w1, x2, y2, w2, teil.index, P.bueschel);
  if (hell && !P && HS) Rennen.Hochstrasse.spuren(ctx, x1, y1, w1, x2, y2, w2, HS.neon);
  if (this.daten.platten && w1 > 9) this.platten(x1, y1, w1, x2, y2, w2, teil.index, this.daten.platten);
  if (this.daten.lichtnetz && w1 > 14) this.lichtFlecken(x1, y1, w1, x2, y2, w2, teil.index, this.daten.lichtnetz);
  if (hell && !P && !HS && !this.daten.platten) {
    sb1 = w1 * 2 / spuren;
    sb2 = w2 * 2 / spuren;
    l1 = w1 / Math.max(32, 8 * spuren);
    l2 = w2 / Math.max(32, 8 * spuren);
    lx1 = x1 - w1 + sb1;
    lx2 = x2 - w2 + sb2;
    for (sp = 1; sp < spuren; sp++, lx1 += sb1, lx2 += sb2)
      this.polygon(lx1 - l1 / 2, y1, lx1 + l1 / 2, y1, lx2 + l2 / 2, y2, lx2 - l2 / 2, y2, f.linie);
  }

  // Ziellinie: Schachbrett
  if (teil.ziel) {
    var zellen = 12, q, a1, a2, b1, b2;
    for (q = 0; q < zellen; q++) {
      if (((q + teil.index) & 1) === 0) continue;
      a1 = x1 - w1 + (2 * w1) * q / zellen;
      b1 = x1 - w1 + (2 * w1) * (q + 1) / zellen;
      a2 = x2 - w2 + (2 * w2) * q / zellen;
      b2 = x2 - w2 + (2 * w2) * (q + 1) / zellen;
      this.polygon(a1, y1, b1, y1, b2, y2, a2, y2, f.ziel.dunkel);
    }
    for (q = 0; q < zellen; q++) {
      if (((q + teil.index) & 1) !== 0) continue;
      a1 = x1 - w1 + (2 * w1) * q / zellen;
      b1 = x1 - w1 + (2 * w1) * (q + 1) / zellen;
      a2 = x2 - w2 + (2 * w2) * q / zellen;
      b2 = x2 - w2 + (2 * w2) * (q + 1) / zellen;
      this.polygon(a1, y1, b1, y1, b2, y2, a2, y2, f.ziel.hell);
    }
  }

  // Dunst in der Ferne
  if (teil.nebel < 0.995) {
    ctx.globalAlpha = P && P.klar ? Math.pow(1 - teil.nebel, P.klar) : 1 - teil.nebel;      // klar: die mittlere Entfernung bleibt deutlicher
    ctx.fillStyle = f.nebel;
    if (HS) this.polygon(x1 - w1 - r1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 - w2 - r2, y2, f.nebel);   // nur der Asphalt, das Glas bleibt klar
    else ctx.fillRect(0, y2, B, y1 - y2);
    ctx.globalAlpha = 1;
  }
};

// Hochstrasse: nasser Asphalt mit dezenten Neonspiegelungen (in Stuecken unterschiedlich stark)
Rennen.Zeichner.prototype.nassSpiegel = function (x1, y1, w1, x2, y2, w2, index, HS) {
  var i, s, u, b;
  if (w1 > 10) for (i = 0; i < HS.spiegel.length; i++) {
    s = HS.spiegel[i];
    if (((index >> 2) + i * 3) % 5 === 0) continue;
    u = s[0]; b = s[1] * (0.7 + 0.3 * (((index >> 1) + i) % 3) / 2);
    this.polygon(x1 + w1 * (u - b), y1, x1 + w1 * (u + b), y1, x2 + w2 * (u + b), y2, x2 + w2 * (u - b), y2, s[2]);
  }
};

// Leitplanke aus Glas mit hellem Handlauf, Pfosten und Lichtpunkten auf beiden Seiten eines Teilstuecks;
// was unter der Kuppe liegt (t.hinten), wird abgeschnitten
Rennen.Zeichner.prototype.leitplanke = function (t) {
  var HS = this.daten.hochstrasse, G = HS.glas, ctx = this.ctx, p = t.p1.schirm, q = t.p2.schirm, H = t.hinten, B = this.breite;
  var R = Rennen.Hochstrasse;
  if (p.w < 3 || q.y >= H) return;
  var k, x1, x2, h1 = p.w * 0.15, h2 = q.w * 0.15;
  var y1 = Math.min(p.y, H), y2 = Math.min(q.y, H), o1 = Math.min(p.y - h1, H), o2 = Math.min(q.y - h2, H);
  var alpha = Math.min(1, t.nebel * 2.2);
  var spiegelt = t.index % R.SPIEGELUNG, seite = Math.floor(t.index / R.SPIEGELUNG) % 2 ? 1 : -1;
  if (alpha < 1) ctx.globalAlpha = alpha;
  for (k = -1; k <= 1; k += 2) {
    // ganze Bildpunkte: sonst entstehen zwischen den durchsichtigen Scheiben feine Fugen
    x1 = Math.round(p.x + k * p.w * HS.planke); x2 = Math.round(q.x + k * q.w * HS.planke);
    if ((x1 < 0 && x2 < 0) || (x1 > B && x2 > B)) continue;
    this.polygon(x1, y1, x1, o1, x2, o2, x2, y2, G.wand);
    if (k === seite && spiegelt < 6 && h1 > 4) {      // schraege Spiegelung an derselben Stelle wie im Boden
      var a = spiegelt / 6, b = (spiegelt + 1) / 6;
      this.polygon(x1, Math.min(p.y - h1 * a, H), x1, Math.min(p.y - h1 * (a + 0.3), H),
        x2, Math.min(q.y - h2 * Math.min(1, b + 0.3), H), x2, Math.min(q.y - h2 * b, H), G.spiegelung);
    }
    this.polygon(x1, o1, x1, Math.min(o1 + h1 * 0.14, H), x2, Math.min(o2 + h2 * 0.14, H), x2, o2, HS.holm);      // Handlauf
    if (t.index % R.ABSTAND === 0 && h1 > 4 && o1 < y1) {
      ctx.fillStyle = G.traeger;
      ctx.fillRect(x1 - Math.max(1, p.w * 0.014), o1, Math.max(2, p.w * 0.028), y1 - o1);
    }
    if (t.index % 4 === 0 && p.y - h1 * 0.55 < H && h1 > 1.5) {
      var r = Math.max(1, Math.min(h1 * 0.17, B * 0.0045)), ly = p.y - h1 * 0.45;
      ctx.fillStyle = HS.lichter[k < 0 ? 0 : 1];
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillRect(x1 - r * 2.2, ly - r * 2.2, r * 4.4, r * 4.4);
      ctx.globalAlpha = alpha;
      ctx.fillRect(x1 - r, ly - r, r * 2, r * 2);
    }
  }
  if (alpha < 1) ctx.globalAlpha = 1;
};

// Stadt neben der Hochstrasse, von hinten nach vorn, VOR der Strasse gezeichnet. Die Haeuser beginnen tief unter der Fahrbahn
// (Bild dort ausgeblendet), sie brauchen deshalb keinen Schnitt an Kuppen. Spaeter: in einem Tunnel Teilstuecke hier auslassen.
Rennen.Zeichner.prototype.zeichneStadt = function (basis, tiefe) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, teile = this.strecke.teile;
  var n, i, t, o, typ, s, halb, dw, dh, bx, unten, alpha, bilder, bild, stufe;
  var sicht = T.sichtweite, weich = sicht * 0.14, mindest = B * 0.006;
  for (n = sicht - 1; n > 0; n--) {
    t = teile[(basis.index + n) % teile.length];
    if (t.ohneStadt || t.p1.kamera.z <= tiefe) continue;
    s = t.p1.schirm.scale;
    halb = s * T.strassenBreite * B / 2;
    if (this.lichtFlecke) {   // Hochstrasse: Haeuser und Lichter unter der Fahrbahn
      alpha = n > sicht - weich ? (sicht - n) / weich : 1;
      if (n < 110) Rennen.Hochstrasse.keller(this, t, halb, alpha);
      Rennen.Hochstrasse.licht(this, t, halb, alpha);
    }
    for (i = 0; i < t.stadt.length; i++) {
      o = t.stadt[i];
      typ = this.objekte[o.name];
      dw = typ.breite * o.groesse * halb;
      if (dw < mindest) continue;
      bx = t.p1.schirm.gx + o.versatz * halb - dw / 2;
      if (bx > B || bx + dw < 0) continue;
      dh = dw * typ.verhaeltnis;
      unten = t.p1.schirm.gy + o.tiefe * halb;
      var weiter = this.daten.hochstrasse && this.daten.stadt.tuerme.indexOf(o.name) >= 0 ? Rennen.Hochstrasse.VERLAENGERN : 1;
      if (unten + (weiter - 1) * dh < 0 || unten - dh > H) continue;
      stufe = Math.min(2, o.dunst + (n > sicht * 0.55 ? 1 : 0));
      bilder = this.stadtBilder[o.name];
      bild = bilder[stufe];
      alpha = n > sicht - weich ? (sicht - n) / weich : 1;
      if (alpha < 1) ctx.globalAlpha = alpha;
      if (this.beobachter) this.beobachter(o, alpha, n);
      this.bildAn(bild, o.spiegel, 1, bx, unten - dh, dw, dh * weiter);
      if (alpha < 1) ctx.globalAlpha = 1;
    }
  }
};

// Bergwiese hinter den Mauern: Buesche und Steine als flache Flecken, Lage fest je Teilstueck
Rennen.Zeichner.prototype.wiesenFlecken = function (x1, y1, w1, x2, y2, w2, index, farben) {
  var k, h, u, g, x;
  for (var i = 0; i < 4; i++) {
    k = i % 2 ? 1 : -1;
    h = Math.imul(index * 4 + i + 11, -1640531535) >>> 0;
    if ((h >>> 28) < 4) continue;
    u = k * (1.6 + (h >>> 8 & 255) / 255 * (i < 2 ? 1.4 : 5));   // nie bis auf die Fahrbahn oder an den Wandfuss
    g = 0.1 + (h >>> 16 & 15) / 60;
    x = x1 + w1 * u;
    if (x + w1 * g < 0 || x - w1 * g > this.breite) continue;
    this.polygon(x - w1 * g, y1, x - w1 * g * 0.3, y1 - w1 * g * 0.5, x + w1 * g * 0.5, y1 - w1 * g * 0.35, x + w1 * g, y1,
      farben[h % farben.length]);
  }
};

// Feldweg: helle und dunklere Kiesflecken. Lage fest je Teilstueck (ohne die Zufallsfolge der Strecke zu benutzen).
Rennen.Zeichner.prototype.kiesFlecken = function (x1, y1, w1, x2, y2, w2, index, farben) {
  var i, h, u, v, g, x, y, w;
  for (i = 0; i < 4; i++) {
    h = Math.imul(index * 4 + i + 1, -1640531535) >>> 0;
    u = (h >>> 8 & 255) / 255 * 1.8 - 0.9;      // quer
    v = (h >>> 16 & 255) / 255;                 // laengs im Teilstueck
    g = 0.012 + (h >>> 24 & 15) / 900;
    x = x1 + (x2 - x1) * v; y = y1 + (y2 - y1) * v; w = w1 + (w2 - w1) * v;
    this.polygon(x + w * (u - g), y, x + w * u, y + w * g * 0.35, x + w * (u + g), y, x + w * u, y - w * g * 0.35,
      farben[h % farben.length]);
  }
};

// Feldweg: Grasbueschel, die von beiden Seiten etwas ueber den Wegrand stehen
Rennen.Zeichner.prototype.grasBueschel = function (x1, y1, w1, x2, y2, w2, index, farben) {
  var ctx = this.ctx, k, i, h, x, r, hoch;
  for (k = -1; k <= 1; k += 2) {
    h = Math.imul(index * 2 + k + 7, -1640531535) >>> 0;
    // Fuss am nahen Ende, Spitzen bleiben im Teilstueck (das naechste wuerde sie sonst uebermalen)
    x = x1 + k * w1 * (1.03 + (h >>> 16 & 15) / 300);
    r = w1 * (0.035 + (h >>> 20 & 15) / 700);
    hoch = Math.min(r * 1.7, (y1 - y2) * 0.95);
    r = Math.min(r, hoch * 0.8);
    ctx.fillStyle = farben[h % farben.length];
    ctx.beginPath();
    ctx.moveTo(x - r, y1);
    for (i = 0; i < 3; i++) {
      ctx.lineTo(x - r + r * (0.66 * i + 0.25), y1 - hoch * (i === 1 ? 1 : 0.7));
      ctx.lineTo(x - r + r * 0.66 * (i + 1), y1 - hoch * 0.2);
    }
    ctx.lineTo(x + r, y1);
    ctx.closePath();
    ctx.fill();
  }
};

// Leuchtende Fahrbahn: je Rand ein weicher Schein mit hellem Kern, Energiestreifen auf den Spurgrenzen,
// leuchtende Randmarken. Alles schmale Vierecke, kein "shadowBlur" (zu langsam auf dem iPad).
Rennen.Zeichner.prototype.neonLinien = function (x1, y1, w1, x2, y2, w2, teil, N) {
  var ich = this;
  function band(u, v, farbe) { ich.polygon(x1 + w1 * u, y1, x1 + w1 * v, y1, x2 + w2 * v, y2, x2 + w2 * u, y2, farbe); }
  var nah = w1 > 14;                       // in der Ferne nur der helle Kern
  if (nah) { band(-1.09, -0.91, N.links[0]); band(0.91, 1.09, N.rechts[0]); }
  band(-1.02, -0.97, N.links[1]);
  band(0.97, 1.02, N.rechts[1]);
  if (!teil.hell || w1 <= 6) return;
  band(-1.155, -1.085, N.marke[0]);
  band(1.085, 1.155, N.marke[1]);
  var spuren = Rennen.Technik.spuren, sp, u;
  for (sp = 1; sp < spuren; sp++) {
    u = -1 + 2 * sp / spuren;
    if (nah) band(u - 0.05, u + 0.05, N.streifen[0]);
    var h1 = Math.max(0.014, 0.7 / w1);      // auch weit vorn mindestens gut einen Bildpunkt breit
    band(u - h1, u + h1, N.streifen[1]);
  }
};

// ---------------------------------------------------------------------------
// Ein ganzes Bild
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.autoBild = function (form, farbe, bremst) {
  var schluessel = (this.daten.fahrzeuge ? 'w' : form) + farbe + (bremst ? 'b' : 'n');      // Welten mit eigenen Fahrzeugen: die Form spielt keine Rolle
  var b = this.autoBilder[schluessel];
  if (!b) b = this.autoBilder[schluessel] = Rennen.Fahrzeuge.mobil(this.daten, farbe, bremst, false) ||
    Rennen.Objekte.autoBild(Rennen.Autos.FARBEN[farbe], bremst, form);
  return b;
};

// eigenes Fahrzeug der Landschaft fuer den Spieler (mit der gewaehlten Farbe); null = Auto zeichnen
Rennen.Zeichner.prototype.spielerBild = function (bremst) {
  if (!this.daten.fahrzeuge) return null;
  var mk = 'ich' + this.spielerAuto.farbe + (bremst ? 'b' : 'n');
  var b = this.autoBilder[mk];
  if (b === undefined) b = this.autoBilder[mk] = Rennen.Fahrzeuge.mobil(this.daten, this.spielerAuto.farbe, bremst, true);
  return b;
};

// Auto eines anderen Geraets: wie das eigene genau in der dort gewaehlten Farbe
Rennen.Zeichner.prototype.fernBild = function (farbe, bremst) {
  var k = 'fern' + farbe + (bremst ? 'b' : 'n');
  if (this.autoBilder[k] === undefined) this.autoBilder[k] = Rennen.Fahrzeuge.mobil(this.daten, farbe, bremst, true);
  return this.autoBilder[k] || this.autoBild(Rennen.Autos.ERSATZ_FORM, farbe, bremst);
};

Rennen.Zeichner.prototype.verkehrBild = function (form, farbe, blink, marke) {
  marke = !!(marke && this.daten.fahrzeuge && this.daten.fahrzeuge.marke);
  var schluessel = marke ? 'vmarke' + blink : 'v' + form + farbe + blink;
  var b = this.autoBilder[schluessel];
  if (!b) b = this.autoBilder[schluessel] = Rennen.Fahrzeuge.verkehr(this.daten, farbe, blink, form, marke) ||
    Rennen.Objekte.verkehrBild(form, Rennen.Verkehr.FARBEN[farbe], blink);
  return b;
};

// Salto-Bilder der Welt einfaerben und einmal zeichnen, damit sie beim ersten Sprung schon im Grafikspeicher liegen
Rennen.Zeichner.prototype.saltoVorbereiten = function (farbe) {
  if (this.schlange) { var Z = this; this.schlange.push(function () { Z.saltoVorbereiten(farbe); }); return; }
  var blatt = Rennen.KunstBild && Rennen.KunstBild.vorbereiten(this.daten, farbe);
  if (blatt) this.ctx.drawImage(blatt, 0, 0, 2, 2);
  if (Rennen.KunstBild && this.spielerAuto) { var k = Rennen.KunstBild.koerper(this); if (k && k.bild) this.ctx.drawImage(k.bild, 0, 0, 2, 2); }
};

// Flacher Bildschirm (Handy quer): Das eigene Fahrzeug darf hoechstens die Haelfte der Hoehe zwischen Fahrbahn unten und
// Horizont verdecken, sonst sieht man die Hindernisse zu spaet. Der Faktor gilt fuer alle Fahrzeuge und die Trefferflaeche
// (Rennen.Technik.autoMassSetzen). Auf iPad und PC bleibt er 1. Die Rechnung folgt aus dem Bild des eigenen Fahrzeugs.
Rennen.Zeichner.prototype.fahrzeugMassPruefen = function () {
  var T = Rennen.Technik, B = this.breite, H = this.hoehe, mobil = this.spielerBild(false);
  var schluessel = [this.flach ? 1 : 0, B, H, mobil ? mobil.width + 'x' + mobil.height : 'v'].join();
  if (schluessel === this.massSchluessel) return;
  this.massSchluessel = schluessel;
  var k = 1;
  if (this.flach) {
    var F = this.daten.fahrzeuge;
    var hoch = F && F.massHoehe || (mobil ? 128 * mobil.height / mobil.width : 105) - 5;        // Fahrzeughoehe in Zeicheneinheiten ueber dem Fuss
    var einheit = (0.5 * 0.5 * 0.96 - 0.03) * H / hoch;                       // Ziel: 48 Prozent der halben Bildhoehe, Fuss liegt 3 Prozent ueber dem Rand
    k = Math.max(0.3, Math.min(1, einheit * 100 / (T.autoBreiteBasis * B)));
  }
  T.autoMassSetzen(k);
};

Rennen.Zeichner.prototype.zeichne = function (z, r) {
  this.spielerAuto = r.auto;
  this.fahrzeugMassPruefen();
  if (this.ctx === this.ctx2d) { this.male(z, r); return; }
  try { this.male(z, r); this.ctx.fertig(); } catch (e) {
    this.glAus(e && e.message || e);                                      // Fehler: sofort dasselbe Bild auf die alte Art
    this.male(z, r);
  }
};

Rennen.Zeichner.prototype.male = function (z, r) {
  if (this.daten.hang) { Rennen.Hang.zeichne(this, z, r); return; }        // Bergpass: echte Serpentinen (hang.js)
  var ctx = this.ctx, B = this.breite, H = this.hoehe;
  var T = Rennen.Technik, W = Rennen.Werkzeug, S = this.strecke, teile = S.teile;
  var tiefe = T.kameraTiefe * (1 - 0.14 * z.turboAnteil);     // Turbo: weiterer Blickwinkel
  var basis = Rennen.Strecke.finde(S, z.position);
  var basisAnteil = W.restAnteil(z.position, T.segmentLaenge);
  var autoTeil = Rennen.Strecke.finde(S, z.position + T.autoZ);
  var autoAnteil = W.restAnteil(z.position + T.autoZ, T.segmentLaenge);
  var autoY = W.mische(autoTeil.p1.welt.y, autoTeil.p2.welt.y, autoAnteil);
  var maxY = H;
  var x = 0;
  var dx = -(basis.kurve * basisAnteil);
  var n, i, t, o, s, sx, sy, dw, dh, bx, by, clipH, typ, alpha, bild, spiegel, h;

  var spaeter = [];

  for (n = 0; n < T.sichtweite; n++) {
    t = teile[(basis.index + n) % teile.length];
    t.schleife = t.index < basis.index;
    t.nebel = W.nebel(n / T.sichtweite, T.nebelDichte);
    t.hinten = maxY;   // alles unterhalb dieser Linie ist schon von naeheren Teilstuecken verdeckt

    var kz = z.position - (t.schleife ? S.laenge : 0);
    W.projiziere(t.p1, (z.x * T.strassenBreite) - x, autoY + T.kameraHoehe, kz, tiefe, B, H, T.strassenBreite);
    W.projiziere(t.p2, (z.x * T.strassenBreite) - x - dx, autoY + T.kameraHoehe, kz, tiefe, B, H, T.strassenBreite);

    x += dx;
    dx += t.kurve;

    if (t.p1.kamera.z <= tiefe ||               // hinter uns
        t.p2.schirm.y >= t.p1.schirm.y ||       // von hinten gesehen
        t.p2.schirm.y >= maxY)                  // hinter einer Kuppe
      continue;

    spaeter.push(t);
    maxY = t.p1.schirm.y;
  }
  // Tunnel (tunnel.js): innen wird nichts von draussen gezeichnet, solange die Ausfahrt nicht zu sehen ist
  var TN = Rennen.Tunnel, tv = TN && this.daten.tunnel ? TN.blick(this, basis, tiefe) : null;
  // Kurz vor der Einfahrt fuellt die Oeffnung fast den ganzen Schirm: Die Landschaft dahinter wird ausgespart oder ganz weggelassen
  var loch = tv ? TN.oeffnung(this, tv) : null, lochGanz = loch && loch[0] <= 0 && loch[1] <= 0 && loch[2] >= B && loch[3] >= H;
  this.zeitBild = z.zeitGesamt;
  if ((!tv || tv.aussenSichtbar) && !lochGanz) {
    var sparAb = loch ? ctx.sparAnfang() : 0;
    var rahmen = tv && tv.innen ? TN.ausfahrtRahmen(this, tv) : null;
    if (rahmen) { ctx.save(); ctx.beginPath(); ctx.rect(rahmen[0], rahmen[1], rahmen[2], rahmen[3]); ctx.clip(); }
    var frei = this.daten.hochstrasse && Rennen.Hochstrasse.ohneFahrbahn(ctx, spaeter, B, H);
    this.belagTempo = 0.4 * z.tempo / 60 / S.segLaenge;      // so viele Teilstuecke verwischt der Boden
    this.panoramaTief = S.tempel ? Rennen.Tempelberg.senkung(this, autoTeil.index + autoAnteil, autoY, tiefe) : 0;
    this.zeichneHintergrund(z);
    if (this.daten.stadt) this.zeichneStadt(basis, tiefe);
    if (frei) ctx.restore();
    if (tv) TN.sockel(this, tv);
    if (rahmen) ctx.restore();
    var bergVor = S.tempel ? Rennen.Tempelberg.voraus(S, basis.index) : null;
    if (bergVor !== null) Rennen.Tempelberg.malen(this, basis, tiefe);
    for (i = 0; i < spaeter.length; i++) {
      t = spaeter[i];
      if (bergVor !== null && (t.index - basis.index + teile.length) % teile.length >= bergVor) continue;      // schon von tempelberg.js gemalt
      // beim Gletscher laeuft der Schnee von draussen gesehen hinter und neben der Einfahrt weiter (kein Loch)
      if (!t.tunnel || (tv && !tv.innen && this.daten.tunnel.form === 'bogen')) this.teilstueck(t.p1.schirm.x, t.p1.schirm.y, t.p1.schirm.w, t.p2.schirm.x, t.p2.schirm.y, t.p2.schirm.w, t);
    }
    if (loch) ctx.sparen(sparAb, loch);
  }

  // Gegner nach Teilstueck sortieren
  var eimer = this.eimer, g, relZ, rel, pos;
  for (n = 0; n < eimer.length; n++) eimer[n].length = 0;
  if (r) {
    for (i = 0; i < r.gegner.length; i++) {
      g = r.gegner[i];
      pos = W.schleife(r.strecke.ziellinie * S.segLaenge, g.weg, S.laenge);
      relZ = W.schleife(pos, -z.position, S.laenge);
      rel = (z.position % T.segmentLaenge) + relZ;
      n = Math.floor(rel / T.segmentLaenge);
      if (n >= 1 && n < T.sichtweite) {
        g.zeichenAnteil = (rel % T.segmentLaenge) / T.segmentLaenge;
        eimer[n].push(g);
      }
    }
  }

  // Verkehrsautos (langsamere Autos in Fahrtrichtung) kommen in dieselben Eimer
  if (r && r.verkehr) {
    for (i = 0; i < r.verkehr.length; i++) {
      g = r.verkehr[i];
      if (!g.aktiv) continue;
      pos = W.schleife(r.strecke.ziellinie * S.segLaenge, g.weg, S.laenge);
      relZ = W.schleife(pos, -z.position, S.laenge);
      rel = (z.position % T.segmentLaenge) + relZ;
      n = Math.floor(rel / T.segmentLaenge);
      if (n >= 1 && n < T.sichtweite) {
        g.zeichenAnteil = (rel % T.segmentLaenge) / T.segmentLaenge;
        eimer[n].push(g);
      }
    }
  }
  var blinkAn = Math.floor(r.zeit * 3.2) % 2 === 0;       // Blinker: etwa dreimal je Sekunde

  var zeit = z.zeitGesamt, lift, wippen, bew, lage;
  if (this.daten.siedlung) Rennen.Planetleben.takt(this, z, r);          // wann faehrt der Zug?
  // Randobjekte werden bis zur Sichtweite gezeichnet. "vielfalt.einblenden": Anteil vor der Grenze, in dem ein Objekt
  // durchsichtig beginnt. "vielfalt.ausduennen": ein fester Anteil der kleinen Objekte (ohne "gross") endet schon bei "ab".
  var V = this.daten.vielfalt || {}, mindest = V.mindestBreite ? V.mindestBreite * B : 2;
  var ein = V.einblenden || 0, duenn = V.ausduennen, sicht = T.sichtweite, grenze, d;
  // Rampen: an welcher Stelle im Bild gezeichnet wird (ihr Anfang, aber nie nach dem eigenen Auto, damit sie nie darueber liegt)
  var rampeBei = {}, autoN = (autoTeil.index - basis.index + teile.length) % teile.length, q;
  for (i = 0; S.rampen && i < S.rampen.length; i++) {
    q = (S.rampen[i].seg - basis.index + teile.length) % teile.length;
    if (q > teile.length - Rennen.Rampen.LAENGE) q -= teile.length;      // Anfang schon hinter der Kamera
    // erst wenn die ganze Rampe in Sichtweite ist: Teilstuecke dahinter haben noch Bildschirmorte aus der vorigen Runde
    if (q + Rennen.Rampen.LAENGE > T.sichtweite || q + Rennen.Rampen.LAENGE <= 0) continue;
    q = Math.max(q, autoN, 1);
    (rampeBei[q] = rampeBei[q] || []).push(S.rampen[i]);
  }
  // Randobjekte, Hindernisse, Sterne, Autos, von hinten nach vorne
  for (n = T.sichtweite - 1; n >= 0; n--) {
    t = teile[(basis.index + n) % teile.length];
    if (tv) {
      if (n === tv.bis - 1) TN.anfang(this, tv);
      if (tv.stuecke[n] !== undefined) TN.scheibe(this, tv, tv.stuecke[n], n + 1);
      if (n === tv.von && !tv.innen) TN.einfahrt(this, tv);
    }
    if (t.grab && !t.tunnel && t.p2.kamera.z > tiefe) Rennen.Einschnitt.zeichne(this, t, n, tiefe);      // Felswaende am Tunnel
    if (tv && !tv.innen && n < tv.von && this.daten.tunnel.einfahrt && this.daten.tunnel.einfahrt.vorbau) TN.vorbau(this, tv, n);
    if (t.berg) Rennen.Tempelberg.schmuck(this, t, tiefe);
    if (t.bahn) Rennen.Planetleben.bahn(this, t, tiefe, zeit, (n - basisAnteil) / sicht);
    if (this.daten.luftverkehr) Rennen.Himmelsleben.spur(this, t, tiefe, zeit);
    if (n > 0 && t.p1.kamera.z > tiefe) {
      s = t.p1.schirm.scale;
      var dinge = S.tempel ? Rennen.Tempelberg.dinge(t) : t.objekte;
      for (i = 0; !t.tunnel && !t.frei && i < dinge.length; i++) {
        o = dinge[i];
        // welche Objekte ausgeduennt werden, folgt fest aus ihrer Lage (keine Zufallszahl, kein Flackern)
        grenze = duenn && !this.daten.objekte[o.name].gross && (Math.abs(o.versatz) * 97.13) % 1 < duenn.anteil ? duenn.ab : sicht;
        d = n - basisAnteil;                 // stufenlose Entfernung
        if (d >= grenze) continue;
        typ = this.objekte[o.name];
        if (typ.blatt && grenze > Rennen.Bewegung.TIERE_WEIT) {      // Tiere nur, solange man sie auch als Tiere erkennt
          grenze = Rennen.Bewegung.TIERE_WEIT;
          if (d >= grenze) continue;
        }
        dw = typ.breite * (o.groesse || 1) * s * T.strassenBreite * B / 2;
        if (dw < mindest) continue;
        dh = dw * typ.verhaeltnis;
        bew = this.daten.objekte[o.name].bewegung;            // im Wind, laufend, fliegend (bewegung.js)
        lage = bew && !bew.schiff ? Rennen.Bewegung.lage(o, bew, zeit, t.index) : null;
        sx = t.p1.schirm.gx + (s * (lage ? lage.versatz : o.versatz) * T.strassenBreite * B / 2);
        sy = t.p1.schirm.gy;
        if (t.grab) {                          // neben dem Einschnitt stehen die Dinge oben auf dem Boden
          h = Rennen.Einschnitt.boden(S, t, lage ? lage.versatz : o.versatz);
          if (h < 0 || (h > 0.05 && Math.abs(lage ? lage.versatz : o.versatz) - typ.breite * (o.groesse || 1) / 2 < 1.9)) continue;
          sy -= h * s * T.strassenBreite * B / 2;
        }
        bx = sx - dw / 2;
        if (bx > B || bx + dw < 0) continue;
        by = sy - dh;
        clipH = Math.max(0, sy - t.hinten);   // Teil, der hinter der Kuppe liegt
        if (clipH >= dh && !(bew && bew.schiff)) continue;
        alpha = Math.min(1, t.nebel * (V.deckend || 1.8));      // "deckend": je groesser, desto spaeter wird in der Ferne etwas durchscheinend
        if (ein && d > grenze * (1 - ein)) alpha *= (grenze - d) / (grenze * ein);
        // Laufende Tiere nur mit sichtbarem Boden unter den Fuessen: hinter einer Kuppe ganz weg statt unten abgeschnitten
        if (lage && clipH > 0 && Rennen.Bewegung.amBoden(bew)) { alpha *= 1 - clipH / (dh * 0.15); if (alpha <= 0) continue; }
        if (this.beobachter) this.beobachter(o, alpha, n);   // nur fuer Pruefungen
        if (V.dunst && alpha < 1 && !lage && !(bew && bew.schiff)) {      // deckend im Dunst: erst der Umriss in Dunstfarbe, darauf blasser das Bild
          h = ein && d > grenze * (1 - ein) ? (grenze - d) / (grenze * ein) : 1;
          ctx.globalAlpha = h;
          this.bildAn(this.umriss(typ.bild), o.spiegel, 1 - clipH / dh, bx, by, dw, dh - clipH);
        }
        if (alpha < 1) ctx.globalAlpha = alpha;
        if (bew && bew.schiff) Rennen.Planetleben.schiff(this, o, typ, bew, d, zeit, sx, sy, dw, dh, s * T.strassenBreite * B / 2, clipH); else
        if (lage) {
          if (lage.alpha < 1) ctx.globalAlpha = alpha * lage.alpha;
          Rennen.Bewegung.bild(ctx, typ, lage, sx, sy, dw, dh, s * T.strassenBreite * B / 2, lage.hoch > 0.5 ? 1 : 1 - clipH / dh);
          if (lage.alpha < 1) ctx.globalAlpha = 1;
        } else
        this.bildAn(typ.bild, o.spiegel, 1 - clipH / dh, bx, by, dw, dh - clipH);
        if (alpha < 1) ctx.globalAlpha = 1;
        if (typ.fluegel) Rennen.Winterleben.fluegel(this, o, typ.fluegel, alpha, sx, sy, dw, dh, clipH);
        if (typ.rauch && clipH < dh * 0.4) Rennen.Winterleben.rauch(this, o, typ.rauch, alpha, sx, sy, dw, dh);
      }
      if (this.daten.hochstrasse && !t.tunnel) this.leitplanke(t);
      // Kurvenschild (nach den Randobjekten dieses Teilstuecks, damit keines davor liegt)
      if (t.schild) this.zeichneSchild(t);
      // Markierungsstangen am Pistenrand
      var P = this.daten.piste;
      if (P && P.stange && !t.tunnel && t.index % P.stangenAbstand === 0) {
        var hw = t.p1.schirm.w, hh = hw * 0.20, hb = Math.max(1.5, hw * 0.022), k;
        sy = t.p1.schirm.y;
        clipH = Math.max(0, sy - t.hinten);
        if (hh > 3 && clipH < hh) {
          alpha = Math.min(1, t.nebel * 2.2);
          if (alpha < 1) ctx.globalAlpha = alpha;
          for (k = -1; k <= 1; k += 2) {
            sx = t.p1.schirm.x + k * hw * 1.09 - hb / 2;
            if (sx > B || sx + hb < 0) continue;
            ctx.fillStyle = P.stange;
            ctx.fillRect(sx, sy - hh, hb, hh - clipH);
            ctx.fillStyle = P.stangenKopf;
            ctx.fillRect(sx, sy - hh, hb, Math.min(hh - clipH, hh * 0.18));
          }
          if (alpha < 1) ctx.globalAlpha = 1;
        }
      }
      // Sprungrampe
      if (rampeBei[n]) for (i = 0; i < rampeBei[n].length; i++) Rennen.Rampen.zeichne(this, rampeBei[n][i], basis.index, tiefe);
      if (this.daten.schlagloch) Rennen.Schlagloch.zeichne(this, t, n, basis.index, tiefe);
      // Hindernisse
      for (i = 0; i < t.hindernisse.length; i++) {
        o = t.hindernisse[i];
        typ = this.objekte[o.name];
        spiegel = false;
        if (typ.varianten) {   // Bild und Spiegelung fest je Stelle (ohne die Zufallsfolge der Strecke zu benutzen)
          h = Math.imul(o.seg + 1 + this.daten.randSamen, -1640531535) >>> 0;
          spiegel = (h >>> 30 & 1) === 1;
          bild = typ.varianten[(h >>> 12) % typ.varianten.length];
        } else bild = typ;
        if (bild.liegt) continue;                             // liegt flach auf der Strasse (schlagloch.js)
        dw = typ.breite * (bild.mal || 1) * s * T.strassenBreite * B / 2;
        if (dw < 2) continue;
        dh = dw * bild.verhaeltnis;
        lage = bild.rollt ? Rennen.Bewegung.hereinrollen(o, n - basisAnteil, zeit) : null;
        sx = t.p1.schirm.gx + (s * (lage ? lage.versatz : o.x) * T.strassenBreite * B / 2);
        sy = t.p1.schirm.gy;
        bx = sx - dw / 2;
        if (bx > B || bx + dw < 0) continue;
        clipH = Math.max(0, sy - t.hinten);
        if (clipH >= dh) continue;
        alpha = Math.min(1, t.nebel * 2.2);
        if (alpha < 1) ctx.globalAlpha = alpha;
        if (lage) Rennen.Bewegung.bild(ctx, bild, lage, sx, sy, dw * bild.rollt, dh * bild.rollt, s * T.strassenBreite * B / 2, 1 - clipH / dh);
        else
        this.bildAn(bild.bild, spiegel, 1 - clipH / dh, bx, sy - dh, dw, dh - clipH);
        if (alpha < 1) ctx.globalAlpha = 1;
      }
      // Sterne (schweben, wippen und glaenzen leicht)
      for (i = 0; i < t.sterne.length; i++) {
        o = t.sterne[i];
        if (z.sterneGeholt[o.id]) continue;
        typ = this.objekte.stern;
        wippen = Math.sin(zeit * 4 + o.id * 0.9);
        dw = typ.breite * T.breitenFaktor * s * T.strassenBreite * B / 2 * (1 + 0.08 * wippen) * (o.h ? 1.5 * Math.max(0.6, T.autoMass) : 1);
        if (dw < 2) continue;
        dh = dw;
        // Sterne in der Luft haengen auf der Hoehe des Autos im Sprung
        lift = (0.10 + 0.025 * wippen) * s * T.strassenBreite * B / 2;
        if (o.h) lift += (s * (o.h + 190 + 20 * wippen) * H / 2 - dw / 2 - lift) * (1 - Rennen.Rampen.gesunken(z, o));
        sx = t.p1.schirm.gx + (s * o.x * T.strassenBreite * B / 2);
        sy = t.p1.schirm.gy - lift;
        bx = sx - dw / 2;
        if (bx > B || bx + dw < 0) continue;
        clipH = Math.max(0, t.p1.schirm.y - t.hinten);
        if (clipH >= dh + lift) continue;
        alpha = Math.min(1, t.nebel * 2.2);
        if (alpha < 1) ctx.globalAlpha = alpha;
        ctx.drawImage(typ.bild, bx, sy - dh, dw, dh);
        if (alpha < 1) ctx.globalAlpha = 1;
      }
      // Gegnerautos
      for (i = 0; i < eimer[n].length; i++) {
        if (eimer[n][i].art === 'verkehr') this.zeichneVerkehr(eimer[n][i], t, tiefe, blinkAn);
        else this.zeichneGegner(eimer[n][i], t, tiefe);
      }
    }
    if (t === autoTeil) this.zeichneAuto(z, autoTeil, autoAnteil, tiefe);
  }

  // Funken erst ganz am Schluss: die nahe Wand wird nach dem Auto gezeichnet und wuerde sie verdecken
  if (this.funkenLage) {
    ctx.save(); ctx.setTransform(this.funkenLage); Rennen.Wand.funken(ctx, z); ctx.restore();
    this.funkenLage = null;
  }
  if (this.daten.tunnel && this.daten.tunnel.gemalt) Rennen.Tunnelwand.blende(this, autoTeil.index + autoAnteil);
  if (z.turboAnteil > 0.03) this.zeichneTurboRand(z);
  if (this.daten.schnee) {
    // im Tunnel schneit es nicht; nach der Ausfahrt setzt der Schnee weich wieder ein
    // (auch schon nicht mehr, wenn das eigene Fahrzeug in der Einfahrt ist)
    this.schneeMenge = tv && tv.innen || autoTeil.tunnel ? 0 : Math.min(1, (this.schneeMenge === undefined ? 1 : this.schneeMenge) + 0.02);
    if (this.schneeMenge > 0) { if (this.daten.schnee.tiefe) Rennen.Winterleben.schnee(this, z, this.schneeMenge); else this.zeichneSchnee(z, this.schneeMenge); }
  }
  if (this.daten.sandwind) {      // im Tunnel weht nichts; danach setzt der Wind weich wieder ein
    this.windMenge = tv && tv.innen || autoTeil.tunnel ? 0 : Math.min(1, (this.windMenge === undefined ? 1 : this.windMenge) + 0.02);
    if (this.windMenge > 0) Rennen.Bewegung.sandwind(this, z, this.windMenge);
  }
  if (this.daten.blasen) this.zeichneBlasen(z);
};

// Kurvenschild aussen neben der Fahrbahn (schilder.js). Nie gespiegelt und nie ausgeduennt; im Dunst etwas klarer als der Rest.
Rennen.Zeichner.prototype.zeichneSchild = function (t) {
  var ctx = this.ctx, B = this.breite, S = Rennen.Schilder, T = Rennen.Technik;
  var s = t.p1.schirm.scale, halb = s * T.strassenBreite * B / 2;
  // im Tunnel etwas kleiner und weiter innen, damit das Schild vor der Wand steht
  var TN = t.tunnel ? Rennen.Tunnel : null;
  var dw = (TN ? TN.SCHILD_BREIT : S.BREITE) * halb;
  if (dw < 4) return;
  var bx = t.p1.schirm.gx + t.schild.seite * (TN ? TN.SCHILD_QUER : S.VERSATZ) * halb - dw / 2, sy = t.p1.schirm.gy;
  var clipH = Math.max(0, sy - t.hinten);   // Teil, der hinter der Kuppe liegt
  if (bx > B || bx + dw < 0 || clipH >= dw) return;
  var alpha = Math.min(1, t.nebel * 2.6);
  if (alpha < 1) ctx.globalAlpha = alpha;
  this.bildAn(this.schildBilder[S.schluessel(t.schild)], false, 1 - clipH / dw, bx, sy - dw, dw, dw - clipH);
  if (alpha < 1) ctx.globalAlpha = 1;
};

// Leichter Schneefall (nur Landschaften mit Feld "schnee"): wenige Flocken, ein einziger Zeichenvorgang je Bild.
// Die Lage der Flocken folgt nur aus ihrer Nummer und der Zeit; es wird nichts gespeichert und nichts Zufaelliges benutzt.
// Ein Objektbild zeichnen (nur den oberen Anteil, der Rest liegt hinter einer Kuppe), wahlweise seitenverkehrt
// Kleine Fassungen eines Bildes, jeweils halb so gross, einmal gezeichnet und am Bild gemerkt. In einem Schritt stark
// verkleinert saehe ein Bild pixelig aus und flimmerte beim Naeherkommen. w: gewuenschte Breite auf dem Bildschirm.
Rennen.Zeichner.fein = function (bild, w) {
  var b = bild, n = 0, c;
  while (n < 4 && b.width >= 2 * w && b.width > 48) {
    if (!b.halb) {
      c = document.createElement('canvas');
      c.width = Math.ceil(b.width / 2); c.height = Math.max(1, Math.ceil(b.height / 2));
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      b.halb = c;
    }
    b = b.halb; n++;
  }
  return b;
};

// Umriss eines Bildes in der Dunstfarbe der Welt (einmal gerechnet)
Rennen.Zeichner.prototype.umriss = function (bild) {
  if (bild.umriss) return bild.umriss;
  var c = document.createElement('canvas'), w = bild.naturalWidth || bild.width, h = bild.naturalHeight || bild.height, m = Math.min(1, 256 / w), x;
  c.width = Math.max(1, Math.round(w * m)); c.height = Math.max(1, Math.round(h * m)); x = c.getContext('2d');
  x.drawImage(bild, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = this.daten.farben.nebel; x.fillRect(0, 0, c.width, c.height);
  return (bild.umriss = c);
};

Rennen.Zeichner.prototype.bildAn = function (bild, spiegel, anteil, x, y, w, h) {
  var ctx = this.ctx;
  bild = Rennen.Zeichner.fein(bild, w);
  if (!spiegel) { ctx.drawImage(bild, 0, 0, bild.width, bild.height * anteil, x, y, w, h); return; }
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(bild, 0, 0, bild.width, bild.height * anteil, 0, 0, w, h);
  ctx.restore();
};

Rennen.Zeichner.prototype.zeichneSchnee = function (z, menge) {
  var c = this.daten.schnee, ctx = this.ctx, B = this.breite, H = this.hoehe;
  var zeit = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  var u = Math.min(B, H), i, f, x, y, r;
  ctx.save();
  ctx.fillStyle = c.farbe;
  ctx.globalAlpha = c.alpha * (menge === undefined ? 1 : menge);
  ctx.beginPath();
  for (i = 0; i < c.anzahl; i++) {
    f = (i * 0.6180339) % 1;                       // feste Verteilung 0..1
    r = u * c.groesse * (0.5 + ((i * 0.3819) % 1));
    y = (((i * 0.7548) % 1) + zeit * c.tempo * (0.6 + f * 0.8)) % 1;
    x = ((f + Math.sin(zeit * 0.7 + i) * c.wehen) % 1 + 1) % 1;
    ctx.moveTo(x * B + r, y * H * c.hoehe);
    ctx.arc(x * B, y * H * c.hoehe, r, 0, 6.2832);
  }
  ctx.fill();
  ctx.restore();
};

// Aufsteigende Blasen (nur Landschaften mit Feld "blasen"): wenige Ringe, nur am linken und rechten Rand, nie ueber der Strasse.
// Lage nur aus Nummer und Zeit, ein einziger Zeichenvorgang je Bild.
Rennen.Zeichner.prototype.zeichneBlasen = function (z) {
  var c = this.daten.blasen, ctx = this.ctx, B = this.breite, H = this.hoehe;
  var zeit = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  var u = Math.min(B, H), i, f, x, y, r, seite;
  ctx.save();
  ctx.strokeStyle = c.farbe;
  ctx.lineWidth = Math.max(1.2, u * 0.003);
  ctx.globalAlpha = c.alpha;
  ctx.beginPath();
  for (i = 0; i < c.anzahl; i++) {
    f = (i * 0.6180339) % 1;
    r = u * c.groesse * (0.6 + ((i * 0.3819) % 1) * 1.4);
    y = 1 - (((i * 0.7548) % 1) + zeit * c.tempo * (0.6 + f * 0.8)) % 1;          // steigt von unten nach oben
    seite = i % 2 === 0 ? 0 : 0.78;
    x = (seite + 0.01 + f * 0.19 + Math.sin(zeit * 0.9 + i) * c.wehen);
    ctx.moveTo(x * B + r, (0.22 + y * 0.40) * H);
    ctx.arc(x * B, (0.22 + y * 0.40) * H, r, 0, 6.2832);
  }
  ctx.stroke();
  ctx.restore();
};

// Schatten eines Fahrzeugs: schwebende Boote (Feld "weicherSchatten") werfen einen weichen, alle anderen eine klare Ellipse
Rennen.Zeichner.prototype.schatten = function (x, y, rx, ry) {
  var ctx = this.ctx, F = this.daten.fahrzeuge;
  if (F && F.weicherSchatten) { Rennen.Fahrzeuge.schatten(ctx, x, y, rx, ry); return; }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
};

// ---------------------------------------------------------------------------
// Gegnerauto (fertiges Bild, skaliert)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.zeichneGegner = function (g, t, tiefe) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, W = Rennen.Werkzeug;
  var f = g.zeichenAnteil;
  var s = W.mische(t.p1.schirm.scale, t.p2.schirm.scale, f);
  var sx = W.mische(t.p1.schirm.gx, t.p2.schirm.gx, f) + s * g.x * T.strassenBreite * B / 2;
  var sy = W.mische(t.p1.schirm.gy, t.p2.schirm.gy, f);
  var einheit = T.autoBreite * s * T.strassenBreite * B / 2 / 100;     // Pixel je Zeicheneinheit
  if (einheit * 100 < 3) return;
  var angehoben = H * 0.03 * (s / (tiefe / T.autoZ));
  var fuss = sy - angehoben, boden = fuss;
  var bild = g.fern ? this.fernBild(g.farbe, g.bremst) : this.autoBild(g.form, g.farbe, g.bremst);
  var bw = 128 * einheit, bh = bw * bild.height / bild.width;
  if (einheit * 100 > 40 && this.daten.fahrzeuge) {                    // der Fahrer lenkt mit (fahrer.js); weiter weg sieht man es nicht
    bild = Rennen.Fahrer.haltung(bild, this.daten.fahrzeuge, g.schleudern > 0 ? 0 : Rennen.Fahrer.lenkung(g, this.strecke), 3);
  }
  bild = Rennen.Zeichner.fein(bild, bw);
  var alpha = Math.min(1, t.nebel * 2.2);
  if (g.fern) { fuss -= g.hoehe * s * H / 2; alpha *= g.deckung === undefined ? 1 : g.deckung; }      // Sprung: der Schatten bleibt unten
  if (g.unverwundbar > 0 && g.schleudern <= 0 && Math.floor(g.unverwundbar * 10) % 2 === 0) alpha *= 0.55;
  if (alpha < 1) ctx.globalAlpha = alpha;
  var wink = g.drehung;
  var unten = fuss + 5 * einheit;
  var clipH = Math.max(0, unten - t.hinten);
  if (g.rutschen > 0) wink += Math.sin(g.rutschen * 28) * 0.07;
  // Schatten
  this.schatten(sx, boden - 2 * einheit, 62 * einheit, 9 * einheit);
  if (wink !== 0) {
    ctx.save();
    ctx.translate(sx, fuss - 35 * einheit);
    ctx.rotate(wink);
    ctx.drawImage(bild, -bw / 2, -(bh - 5 * einheit - 35 * einheit), bw, bh);
    ctx.restore();
  } else if (clipH < bh) {
    ctx.drawImage(bild, 0, 0, bild.width, bild.height * (1 - clipH / bh), sx - bw / 2, unten - bh, bw, bh - clipH);
  }
  if (alpha < 1) ctx.globalAlpha = 1;
  if (g.name && clipH < bh * 0.12 && wink === 0 && !(g.schleudern > 0)) this.namenszug(g.name, g.farbe, sx, unten - bh, einheit, bh);
  if (g.fern && clipH < bh) this.fernPfeil(sx, unten - bh, Math.max(H * 0.022, 16 * einheit), Rennen.Autos.FARBEN[g.farbe].oben);
};

// Serie: Der Name des Gegners steht auf seinem Kennzeichen (Wunsch vom 30.12.2026). Es gehoert zum Fahrzeug: Was naeher ist, liegt davor.
// Jedes Schild wird einmal gemalt und danach nur noch als Bild gesetzt. "namen" in fahrzeuge: Lage der Mitte als Anteil der Hoehe,
// b = Breite in Zeicheneinheiten (Auto = 100).
Rennen.Zeichner.KENNZEICHEN = {};
Rennen.Zeichner.kennzeichen = function (name) {
  var c = Rennen.Zeichner.KENNZEICHEN[name], k, i;
  if (c) return c;
  c = Rennen.Zeichner.KENNZEICHEN[name] = document.createElement('canvas'); c.width = 512; c.height = 152;
  k = c.getContext('2d');
  function flaeche(x, y, w, h, r, f) { Rennen.Objekte.rundRechteck(k, x, y, w, h, r); k.fillStyle = f; k.fill(); }
  var g = k.createLinearGradient(0, 0, 0, 152); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dfe4ea');
  flaeche(0, 0, 512, 152, 26, '#10141c'); flaeche(9, 9, 494, 134, 18, g);
  Rennen.Objekte.rundRechteck(k, 9, 9, 494, 134, 18); k.save(); k.clip(); k.fillStyle = '#1d4fb8'; k.fillRect(9, 9, 56, 134); k.restore();
  k.fillStyle = '#ffd23c'; k.beginPath();                    // ein Stern im blauen Feld
  for (i = 0; i < 10; i++) k.lineTo(37 + Math.sin(i * Math.PI / 5) * (i % 2 ? 8 : 19), 76 - Math.cos(i * Math.PI / 5) * (i % 2 ? 8 : 19));
  k.fill();
  k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#10141c';
  k.font = '900 112px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  k.fillText(name.toUpperCase(), 284, 82, 412);
  return c;
};
// Wo das Kennzeichen sitzt: { y: Mitte als Anteil der Bildhoehe, b: Breite in Zeicheneinheiten }
Rennen.Zeichner.kennzeichenLage = function (welt) {
  var L = welt.fahrzeuge && welt.fahrzeuge.namen || {};
  return { y: L.y || 0.62, b: L.b || 56 };
};
Rennen.Zeichner.prototype.namenszug = function (name, farbe, x, oben, einheit, bh) {
  if (einheit * 100 < 40) return;                          // weiter weg waere er nicht lesbar
  var L = Rennen.Zeichner.kennzeichenLage(this.daten, farbe), w = einheit * L.b, h = w * 152 / 512, B = Rennen.Zeichner.fein(Rennen.Zeichner.kennzeichen(name), w);
  this.ctx.drawImage(B, x - w / 2, oben + bh * L.y - h / 2, w, h);
};

// Pfeil ueber dem Auto des anderen Geraets, damit man es auch weit vorn findet
Rennen.Zeichner.prototype.fernPfeil = function (x, y, gross, farbe) {
  var ctx = this.ctx;
  y -= gross * 0.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - gross * 0.75, y - gross);
  ctx.lineTo(x + gross * 0.75, y - gross);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, gross * 0.28);
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.fillStyle = farbe;
  ctx.fill();
};


// Ein Verkehrsauto (wie ein Gegner gezeichnet; der Blinker blinkt nur in der "an"-Haelfte)
Rennen.Zeichner.prototype.zeichneVerkehr = function (c, t, tiefe, blinkAn) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, W = Rennen.Werkzeug;
  var f = c.zeichenAnteil;
  var s = W.mische(t.p1.schirm.scale, t.p2.schirm.scale, f);
  var sx = W.mische(t.p1.schirm.gx, t.p2.schirm.gx, f) + s * c.x * T.strassenBreite * B / 2;
  var sy = W.mische(t.p1.schirm.gy, t.p2.schirm.gy, f);
  var einheit = T.autoBreite * s * T.strassenBreite * B / 2 / 100;
  if (einheit * 100 < 3) return;
  var angehoben = H * 0.03 * (s / (tiefe / T.autoZ));
  var fuss = sy - angehoben;
  var bild = this.verkehrBild(c.form, c.farbe, blinkAn ? c.blinker : 0, c.marke);
  var bw = 128 * einheit, bh = bw * bild.height / bild.width;
  var alpha = Math.min(1, t.nebel * 2.2) * Math.max(0, c.deck);
  if (alpha < 1) ctx.globalAlpha = alpha;
  var unten = fuss + 5 * einheit;
  var clipH = Math.max(0, unten - t.hinten);
  var breit = this.daten.fahrzeuge && this.daten.fahrzeuge.verkehrBreite ? 50 : 62;      // Arbeitsboote sind schmaler
  this.schatten(sx, fuss - 2 * einheit, breit * einheit, 9 * einheit);
  if (clipH < bh) ctx.drawImage(bild, 0, 0, bild.width, bild.height * (1 - clipH / bh), sx - bw / 2, unten - bh, bw, bh - clipH);
  if (alpha < 1) ctx.globalAlpha = 1;
};

// ---------------------------------------------------------------------------
// Das Auto des Spielers von hinten (selbst gezeichnet, glatte Formen)
// ---------------------------------------------------------------------------

Rennen.Zeichner.prototype.rundRechteck = function (x, y, w, h, r) {
  Rennen.Objekte.rundRechteck(this.ctx, x, y, w, h, r);
};

Rennen.Zeichner.prototype.zeichneAuto = function (z, teil, anteil, tiefe) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, T = Rennen.Technik, W = Rennen.Werkzeug;
  var s = tiefe / T.autoZ;
  var breitePx = T.autoBreite * s * T.strassenBreite * B / 2;     // Auto: 21 Prozent der Bildbreite
  var u = breitePx / 100;
  var kamY = W.mische(teil.p1.kamera.y, teil.p2.kamera.y, anteil);
  var fuss = (H / 2) - (s * kamY * H / 2) - H * 0.03;   // etwas angehoben, damit die Raeder nicht abgeschnitten sind
  var lehnen = z.lenkung * Math.min(1, z.tempo / (T.hoechstTempo * 0.5));
  var wackeln = z.nebenStrasse ? Math.sin(z.zeitGesamt * 45) * 0.03 * Math.min(1, z.tempo / (T.hoechstTempo * 0.3)) : 0;
  if (z.rutschen > 0) wackeln += Math.sin(z.rutschen * 28) * 0.07;
  if (z.wackler > 0) wackeln += Math.sin(z.wackler * 30) * 0.14 * z.wackler / Rennen.Rampen.WACKLER_ZEIT;     // Landung mitten in der Drehung
  var blinkt = z.unverwundbar > 0 && z.schleudern <= 0 && Math.floor(z.unverwundbar * 10) % 2 === 0;
  var vs = -lehnen * 4;

  ctx.save();
  ctx.translate(B / 2, fuss);
  ctx.scale(u, u);

  // Schatten auf der Strasse. Im Sprung bleibt er unten und zeigt, wo man landet; das Auto wird angehoben.
  var sprung = z.hoehe > 0 ? s * z.hoehe * H / 2 / u : 0;      // Anheben in Zeicheneinheiten
  if (z.flug) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, -2, 58, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -2, 66, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else this.schatten(0, -2, 62, 9);
  if (z.landung > 0) Rennen.Rampen.staub(ctx, z, this.daten);
  ctx.translate(0, -sprung);
  if (z.landung > 0) {      // kurzes Einfedern
    var feder = Math.sin(Math.PI * Math.min(1, (1 - z.landung / Rennen.Rampen.EINFEDERN) * 1.6)) * (z.landung > Rennen.Rampen.EINFEDERN * 0.4 ? 1 : 0.4);
    ctx.scale(1 + 0.08 * feder, 1 - 0.13 * feder);
  }

  if (z.drehung !== 0) { ctx.translate(0, -35); ctx.rotate(z.drehung); ctx.translate(0, 35); }
  var F = this.daten.fahrzeuge;
  ctx.rotate(lehnen * (F && F.neigen || 0.045) + wackeln);
  if (blinkt) ctx.globalAlpha = 0.5;
  if (z.funken > 0 && this.daten.wand) this.funkenSpaeter = true;

  // Kunststueck im Sprung (kunstbild.js): Schraube dreht alles samt Flammen, Salto zeichnet das Fahrzeug als Kasten
  var trick = z.flug && z.kunst && z.kunst.laeuft, koerper = null, salto = false;
  if (trick) {
    koerper = Rennen.KunstBild.koerper(this);
    if (F && F.leuchtfleck) Rennen.Fahrzeuge.licht(ctx, F.leuchtfleck, 0, -3, 1);     // das Licht am Boden dreht sich nicht mit
    salto = trick.art.indexOf('salto') === 0;
    if (!salto) Rennen.KunstBild.schraubeDrehen(ctx, koerper, trick.art, trick.p);
  }

  var mobil = this.spielerBild(z.bremst);
  if (trick && mobil && F.leuchtfleck) mobil = koerper.bild;    // das Licht am Boden dreht sich nicht mit
  if (mobil && !trick && !(z.schleudern > 0)) mobil = Rennen.Fahrer.haltung(mobil, F, lehnen * 1.15);
  var turbo = z.turboAnteil > 0.05, flackern = z.zeitGesamt * 50;
  var fl = mobil && F.flammen || { x: 30, y: -14 };      // Lage der Duesen
  var laengen = [-1, 1].map(function (k) { return 34 + 10 * Math.sin(flackern + k) + 6 * Math.sin(flackern * 1.7); });
  if (mobil && F.blasen) {
    this.tauchblasen(z, koerper, trick, salto, fl, mobil);
  } else if (salto) {
    var deckung = ctx.globalAlpha, flammenDeckung = Math.min(1, z.turboAnteil * 1.2);
    if (turbo) { ctx.globalAlpha = flammenDeckung; Rennen.KunstBild.flammen(ctx, koerper, trick.art, trick.p, fl, laengen, false); ctx.globalAlpha = deckung; }
    Rennen.KunstBild.salto(ctx, koerper, trick.art, trick.p, this.daten, this.spielerAuto.farbe);
    if (turbo) { ctx.globalAlpha = flammenDeckung; Rennen.KunstBild.flammen(ctx, koerper, trick.art, trick.p, fl, laengen, true); }
  }
  else if (mobil) ctx.drawImage(mobil, -64, 5 - 128 * mobil.height / mobil.width, 128, 128 * mobil.height / mobil.width);
  else Rennen.Objekte.auto(ctx, Rennen.Autos.FARBEN[this.spielerAuto.farbe], z.bremst, vs, this.spielerAuto.form);

  // Turbo: Flammen am Heck
  if (turbo && !salto && !(mobil && F.blasen)) {
    var k, fx, len;
    ctx.translate(0, fl.y + 14);
    ctx.globalAlpha = Math.min(1, z.turboAnteil * 1.2);
    for (k = -1; k <= 1; k += 2) {
      fx = k * fl.x;
      len = laengen[k < 0 ? 0 : 1];
      ctx.fillStyle = '#ff8a1c';
      ctx.beginPath();
      ctx.moveTo(fx - 10, -14);
      ctx.quadraticCurveTo(fx - 8, -14 + len * 0.6, fx, -14 + len);
      ctx.quadraticCurveTo(fx + 8, -14 + len * 0.6, fx + 10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(fx - 5, -14);
      ctx.quadraticCurveTo(fx - 4, -14 + len * 0.35, fx, -14 + len * 0.6);
      ctx.quadraticCurveTo(fx + 4, -14 + len * 0.35, fx + 5, -14);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (this.funkenSpaeter) { this.funkenLage = ctx.getTransform(); this.funkenSpaeter = false; }
  ctx.restore();
};

// Tauchboot: Fahrzeug samt Luftblasen und (im Turbo) Blasenstrahl. Beim Salto drehen sich die Duesen mit.
Rennen.Zeichner.prototype.tauchblasen = function (z, koerper, trick, salto, fl, mobil) {
  var ctx = this.ctx, T = Rennen.Technik, K = Rennen.KunstBild, V = Rennen.Fahrzeuge;
  var zeit = z.zeitGesamt, tempo = Math.min(1, z.tempo / (T.hoechstTempo * 0.5));
  var staerke = z.turboAnteil > 0.05 ? Math.min(1, z.turboAnteil * 1.2) : 0;
  function stand(s, x, y) { return [s * (fl.x + x), fl.y + y]; }
  if (salto) {
    if (staerke) V.strahl(ctx, K.duesenOrt(koerper, trick.art, trick.p, fl, false), zeit, staerke);
    K.salto(ctx, koerper, trick.art, trick.p, this.daten, this.spielerAuto.farbe);
    if (staerke) V.strahl(ctx, K.duesenOrt(koerper, trick.art, trick.p, fl, true), zeit, staerke);
    return;
  }
  ctx.drawImage(mobil, -64, 5 - 128 * mobil.height / mobil.width, 128, 128 * mobil.height / mobil.width);
  if (staerke) V.strahl(ctx, stand, zeit, staerke);
  V.blasen(ctx, stand, zeit, tempo);
};

// Turbo: leuchtender Rand und Streifen, die von der Mitte nach aussen laufen
Rennen.Zeichner.prototype.zeichneTurboRand = function (z) {
  var ctx = this.ctx, B = this.breite, H = this.hoehe, a = z.turboAnteil, i, w, ph, ang, r1, r2, R = Math.sqrt(B * B + H * H) / 2;
  ctx.globalAlpha = a;
  ctx.fillStyle = this.turboRand;
  ctx.fillRect(0, 0, B, H);
  ctx.lineCap = 'round';
  for (i = 0; i < 24; i++) {
    ph = (z.zeitGesamt * 2.2 + i * 0.381) % 1;
    ang = i * 2.399963;               // verteilt die Streifen gleichmaessig rundherum
    r1 = R * (0.42 + 0.58 * ph);
    r2 = R * (0.50 + 0.80 * ph);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - ph * 0.5)).toFixed(2) + ')';
    ctx.lineWidth = 2 + 6 * ph;
    ctx.beginPath();
    ctx.moveTo(B / 2 + Math.cos(ang) * r1 * 1.25, H * 0.5 + Math.sin(ang) * r1 * 0.9);
    ctx.lineTo(B / 2 + Math.cos(ang) * r2 * 1.25, H * 0.5 + Math.sin(ang) * r2 * 0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};
