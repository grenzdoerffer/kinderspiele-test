// Das Spiel "Modenschau": Motto → Gestalten (in spiel.js) → Laufsteg → Jury. Die Stufe steht auf dem Startbild.
(function () {
  'use strict';
  var A = window.ATELIER, L = A.L, $ = A.$, neu = A.neu;
  var REKORD = 'kinderspiele.modenschau.rekord.', STUFE = 'kinderspiele.modenschau.stufe', ZULETZT = 'kinderspiele.modenschau.mottos';
  var runde = null;   // { stufe, motto, wuensche, gezogen, look, ergebnis }
  var lauf = null;    // der laufende Lauf

  // ---------- Stufe und Motto ----------
  var stufe = 'mittel';
  try { if (L.STUFEN[localStorage.getItem(STUFE)]) stufe = localStorage.getItem(STUFE); } catch (e) { /* dann Leicht */ }
  function stufeZeigen() {
    var best = rekordLesen(stufe);
    Array.prototype.forEach.call($('stufen').children, function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-stufe') === stufe); });
    $('bestwert').textContent = best ? 'Bestwert ' + best + ' von 30' : 'noch kein Rekord';
  }
  function stufeWaehlen(neueStufe) {
    stufe = neueStufe;
    try { localStorage.setItem(STUFE, stufe); } catch (e) { /* gilt dann nur bis zum Neuladen */ }
    stufeZeigen();
  }

  function hintergrundVon(id) { return 'bilder/laufsteg/' + id + '.jpg' + A.ANHANG; }
  function hintergrundSetzen(id) { Array.prototype.forEach.call(document.querySelectorAll('.hintergrund'), function (i) { i.src = hintergrundVon(id); }); }

  // Die beiden zuletzt gezeigten Mottos kommen nicht gleich wieder, auch nicht nach "Zurück" oder neuem Öffnen.
  var zuletzt = [];
  try { zuletzt = String(localStorage.getItem(ZULETZT) || '').split(' ').slice(0, 2); } catch (e) { /* gilt dann nur bis zum Neuladen */ }
  function zufallsMotto() {
    var l = L.MOTTOS.filter(function (m) { return zuletzt.indexOf(m.id) < 0; });
    return l[Math.floor(Math.random() * l.length)].id;
  }
  function stellen(id) {
    var a = L.aufgabe(id, runde.stufe);
    runde.motto = id;
    zuletzt = [id, zuletzt[0] || ''];
    try { localStorage.setItem(ZULETZT, zuletzt.join(' ').trim()); } catch (e) { /* siehe oben */ }
    runde.wuensche = a.wuensche;
    hintergrundSetzen(id);
  }
  function schauBeginnen() {
    runde = { stufe: stufe, gezogen: false };
    neuesMotto();
  }
  function neuesMotto(motto) {
    stopp();
    runde.motto = null;
    runde.gezogen = false;
    A.neueRunde();
    stellen(motto || zufallsMotto());
    mottoZeigen();
  }
  function mottoZeigen() {
    var m = L.motto(runde.motto), ul = $('motto-wuensche');
    A.bild('motto');
    $('motto-name').textContent = m.name;
    ul.textContent = '';
    runde.wuensche.forEach(function (w) { ul.appendChild(neu('li', '', L.wunschText(w))); });
    $('motto-ziehen').hidden = runde.gezogen;      // einmal je Motto
  }
  function gestalten() {
    A.gestaltenSpiel({ motto: runde.motto, name: L.motto(runde.motto).name, wuensche: runde.wuensche });
  }

  // ---------- Laufsteg ----------
  var figur = $('lauf-figur'), huelle = $('lauf-huelle'), schatten = huelle.querySelector('.schatten');
  var gangBild = $('lauf-gang'), gang;   // gang: null, wenn WebGL nicht geht (dann der Lauf wie in 1.7)

  // Vor dem Lauf alles vorbereiten. Geht etwas schief, läuft die Figur wie in 1.7.
  function gangBereit() {
    try {
      if (gang === undefined) gang = window.GANG ? window.GANG.start(gangBild) : null;
      if (!gang || gang.verloren()) return null;
      gang.ebenen(A.lagen(runde.look));
      return gang;
    } catch (e) {
      if (window.console) console.warn('Gang:', e.message);
      return null;
    }
  }
  function gangZeigen(an) {
    gangBild.hidden = !an;
    figur.style.display = an ? 'none' : '';
    huelle.classList.toggle('geht', an);
    schatten.style.transform = schatten.style.opacity = '';
  }

  var ladebild = null;
  function stopp() {
    if (ladebild) { ladebild.weg(); ladebild = null; }
    if (lauf) { cancelAnimationFrame(lauf.bild); lauf.weg = true; lauf = null; }
    if (runde && runde.uhren) runde.uhren.forEach(clearTimeout);
    if (runde) runde.uhren = [];
    lichtAus();
    MUSIK.stoppen();
    if (gang) gang.frei();
    PAUSE.spielt(false);
  }

  // Aus einer Berührung heraus: Ton wecken, Figur zeichnen, dann läuft die Schau.
  function laufen() {
    stopp();
    var ctx = MUSIK.wecken();
    runde.look = A.look();
    A.bild('lauf');
    huelle.style.visibility = 'hidden';
    $('knoepfe').textContent = '';
    $('lauf-wort').textContent = '';
    ladebild = window.Ladebild.eibrot({ saetze: ['Der Vorhang klemmt ein bisschen.', 'Noch einmal tief durchatmen.', 'Die Scheinwerfer blinzeln schon.', 'Kopf hoch, Schultern zurück!'],
      ort: $('lauf'), ebene: 3, anteil: function () { return A.anteil(runde.look); } });
    var jetzt = lauf = { weg: false };
    A.figurMalen(figur, runde.look, function () {
      if (jetzt.weg) return;
      ladebild.fertig();
      jetzt.gang = gangBereit();
      if (!jetzt.gang) lichtschein(figur);
      gangZeigen(!!jetzt.gang);
      loslegen(jetzt, ctx);
    });
  }

  function loslegen(l, ctx) {
    var stufe = runde.stufe, S = L.STUFEN[stufe], m = L.motto(runde.motto);
    l.plan = L.ablauf(stufe, m.musik);
    l.wertung = L.Laufsteg(l.plan, stufe);
    l.ctx = ctx;
    l.ersatz = performance.now(); // ohne Web Audio zählt die normale Uhr
    l.t0 = ctx ? ctx.currentTime + 0.5 : 0.5;
    l.blick = { kipp: 0, x: 0, nah: 0 };   // x: Schritt zur Seite (-1 links, 1 rechts), nah: etwas näher
    l.ziel = { kipp: 0, x: 0, nah: 0 };
    // Posen der gehenden Figur: Hüfte, Schritt zur Seite, Hand nach außen, Bein vor (Vorzeichen = Seite)
    l.pose = { h: 0, s: 0, a: 0, v: 0 }; l.poseZiel = { h: 0, s: 0, a: 0, v: 0 }; l.tempo = { h: 0, s: 0, a: 0, v: 0 };
    l.wechsel = { h: -1, s: -1, a: -1, v: -1 };
    l.seite = -1; l.posen = 0; l.huepf = -9; l.letzte = null; l.glitzer = 0; l.blitzNr = 0;
    if (ctx) MUSIK.spielen(m.musik, l.plan.bpm, l.plan.schlaege, l.t0);
    l.knoepfe = knoepfeBauen(S.knoepfe);
    l.ringe = l.plan.posen.map(function (p) {
      var r = neu('i', p.halten ? 'ring halten' : 'ring');
      r.hidden = true;
      l.knoepfe[p.spur].appendChild(r);
      return r;
    });
    huelle.style.visibility = '';
    $('lauf-wort').textContent = '';
    messen(l);
    PAUSE.spielt(true);
    pauseAktualisieren();
    zeichnen();
  }

  // Zeit im Lauf wie im Rhythmusspiel: Audio-Uhr minus Ausgabeverzögerung. ereignis: Zeitpunkt der Berührung.
  function zeit(l, ereignis) {
    var t = l.ctx ? l.ctx.currentTime - (l.ctx.outputLatency || l.ctx.baseLatency || 0) - l.t0 : (performance.now() - l.ersatz) / 1000 - l.t0;
    if (ereignis && ereignis.timeStamp) t -= Math.max(0, Math.min(0.2, (performance.now() - ereignis.timeStamp) / 1000));
    return t;
  }

  function knoepfeBauen(n) {
    var box = $('knoepfe'), l = [];
    box.textContent = '';
    box.className = 'n' + n;
    for (var i = 0; i < n; i++) (function (spur) {
      var k = neu('button', 'takt takt' + spur);
      k.setAttribute('aria-label', 'Pose ' + (spur + 1));
      k.appendChild(neu('span', '', ['★', '♥', '◆'][spur]));
      k.appendChild(neu('em'));
      var druecken = function (e) {
        e.preventDefault();
        if (!lauf || !lauf.wertung || !$('pause').hidden) return;
        try { k.setPointerCapture(e.pointerId); } catch (x) { /* ohne Zeiger */ }
        k.classList.add('gedrueckt');
        var r = lauf.wertung.tippen(spur, zeit(lauf, e));
        if (r) getroffen(lauf, r.pose, r.wert);
      };
      var lassen = function (e) {
        k.classList.remove('gedrueckt');
        if (!lauf || !lauf.wertung) return;
        melden(lauf, lauf.wertung.loslassen(spur, zeit(lauf, e)));
      };
      k.addEventListener('pointerdown', druecken);
      k.addEventListener('pointerup', lassen);
      k.addEventListener('pointercancel', lassen);
      k.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      box.appendChild(k);
      l.push(k);
    })(i);
    return l;
  }

  // Maße: Die Figur ist vorn so groß, dass neben ihr Platz für die Knöpfe bleibt.
  function messen(l) {
    var r = $('lauf').getBoundingClientRect(), W = r.width, H = r.height;
    var knopf = Math.round(Math.max(72, Math.min(132, H * 0.17, W * 0.11)));
    var links = L.STUFEN[runde.stufe].knoepfe === 3 ? 2 : 1;
    var platz = links * knopf + (links - 1) * 14 + 24;
    var breite = Math.min(H * 0.92 * 1116 / 1650, W - 2 * platz);
    l.H = H; l.W = W;
    l.hoehe = breite * 1650 / 1116;
    huelle.style.width = breite + 'px';
    huelle.style.height = l.hoehe + 'px';
    // Die gehende Figur hat rechts und links etwas Platz für die Hände
    var ganz = breite * 1296 / 1116, px = Math.round(Math.min(1650, l.hoehe * Math.min(2, window.devicePixelRatio || 1)));
    gangBild.style.width = ganz + 'px';
    gangBild.style.left = (breite - ganz) / 2 + 'px';
    if (l.gang && gangBild.height !== px) { gangBild.height = px; gangBild.width = Math.round(px * 1296 / 1650); }
    $('knoepfe').style.setProperty('--knopf', knopf + 'px');
    // Wie viel Luft neben der Figur bis zu den Knöpfen bleibt: so weit darf sie zur Seite und näher kommen.
    var kante = (W - breite) / 2, frei = [kante, kante];
    l.knoepfe.forEach(function (k) {
      var b = k.getBoundingClientRect(), links = b.left + b.width / 2 < r.left + W / 2;
      var luft = links ? r.left + kante - b.right : b.left - (r.left + W - kante);
      frei[links ? 0 : 1] = Math.min(frei[links ? 0 : 1], luft);
    });
    l.schritt = frei.map(function (f) { return Math.max(0, Math.min(l.hoehe * 0.06, f - 6)); });
    l.naeher = Math.max(0.025, Math.min(0.05, 2 * Math.min(frei[0], frei[1]) / breite));
  }

  var WORTE = { perfekt: 'Perfekt!', gut: 'Schön!' };
  function wort(text, art) {
    var w = $('lauf-wort');
    w.textContent = text;
    w.className = art || '';
    void w.offsetWidth; // Einblendung neu starten
    w.classList.add('neu');
  }
  function getroffen(l, p, wert) {
    var t = zeit(l);
    MUSIK.glanz(wert === 'perfekt');
    wort(p.halten ? 'Halten …' : WORTE[wert], wert);
    l.knoepfe[p.spur].classList.remove('blitz'); void l.knoepfe[p.spur].offsetWidth; l.knoepfe[p.spur].classList.add('blitz');
    if (p.halten) {
      // Halte-Pose: in die Mitte, langsam näher, Scheinwerfer und Glitzer (siehe figurStellen)
      l.halte = p;
      l.ziel.kipp = 0; l.ziel.x = 0;
      // Hüfte zur Seite, das freie Bein vor
      var seite = l.wechsel.h = -l.wechsel.h;
      posieren(l, { h: seite * 0.8, v: -seite });
    } else {
      // Vier ruhige Posen im Wechsel: neigen, Schritt zur Seite (abwechselnd), andersherum neigen, kleiner Hüpfer
      var art = l.posen++ % 4, w = l.wechsel;
      l.ziel.x = 0;
      if (art === 0) posieren(l, { h: w.h = -w.h });
      else if (art === 1) posieren(l, { s: w.s = -w.s });
      else if (art === 2) posieren(l, { a: runde.look.tasche ? 1 : (w.a = -w.a) }); // mit Tasche die freie Hand
      else posieren(l, { v: w.v = -w.v });
      if (art === 0) l.ziel.kipp = 4;
      else if (art === 1) { l.seite = -l.seite; l.ziel.x = l.seite; l.ziel.kipp = 3 * l.seite; }
      else if (art === 2) l.ziel.kipp = -4;
      else { l.ziel.kipp = 0; l.huepf = t; }
    }
    blitze(wert === 'perfekt' ? 4 : 2);
  }
  function posieren(l, p) { ['h', 's', 'a', 'v'].forEach(function (n) { l.poseZiel[n] = p[n] || 0; }); }
  // Weiche Übergänge wie eine Feder; die Hand darf leicht überschwingen
  function federn(l, dt) {
    for (var i = 0; i < 4; i++) ['h', 's', 'a', 'v'].forEach(function (n) {
      var zeit = dt / 4, w = 11, z = n === 'a' ? 0.68 : 0.95;
      l.tempo[n] += (w * w * (l.poseZiel[n] - l.pose[n]) - 2 * z * w * l.tempo[n]) * zeit;
      l.pose[n] += l.tempo[n] * zeit;
    });
  }
  function melden(l, liste) {
    liste.forEach(function (e) {
      if (e.pose.halten) { if (l.halte === e.pose) l.halte = null; if (e.wert) { wort(WORTE[e.wert], e.wert); blitze(4); } else wort('Länger halten!'); }
    });
  }
  function blitze(n) {
    var box = $('blitze');
    for (var i = 0; i < n; i++) {
      var b = neu('i');
      b.style.left = (Math.random() < 0.5 ? 4 + Math.random() * 26 : 70 + Math.random() * 26) + '%';
      b.style.top = 20 + Math.random() * 45 + '%';
      b.style.animationDelay = (i * 0.08) + 's';
      b.addEventListener('animationend', function (e) { e.target.remove(); });
      box.appendChild(b);
    }
  }

  function glatt(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  // Sanftes Licht und weiche Schattenkanten, nur auf der Figur ("source-atop"). Einmal gemalt, kostet im Lauf nichts.
  function lichtschein(c) {
    var g = c.getContext('2d'), w = c.width, h = c.height;
    g.save();
    g.globalCompositeOperation = 'source-atop';
    var seiten = g.createLinearGradient(w * 0.12, 0, w * 0.88, 0);
    seiten.addColorStop(0, 'rgba(45,18,58,.26)'); seiten.addColorStop(0.36, 'rgba(45,18,58,0)');
    seiten.addColorStop(0.68, 'rgba(45,18,58,0)'); seiten.addColorStop(1, 'rgba(45,18,58,.22)');
    g.fillStyle = seiten; g.fillRect(0, 0, w, h);
    var schein = g.createRadialGradient(w * 0.45, h * 0.24, 0, w * 0.45, h * 0.24, h * 0.55);
    schein.addColorStop(0, 'rgba(255,238,205,.22)'); schein.addColorStop(1, 'rgba(255,238,205,0)');
    g.fillStyle = schein; g.fillRect(0, 0, w, h);
    g.restore();
  }
  function lichtAus() { // alles auf Anfang: Scheinwerfer, Glitzer und Abdunkeln weg
    $('scheinwerfer').classList.remove('an');
    $('glitzer').textContent = '';
    $('dunkel').style.opacity = 0;
  }
  function glitzern(l) {
    var i = neu('i'), breit = parseFloat(huelle.style.width);
    i.style.left = (l.W / 2 + (Math.random() - 0.5) * breit).toFixed(0) + 'px';
    i.style.top = (Math.random() * 30).toFixed(0) + '%';
    i.style.animationDuration = (1.1 + Math.random() * 0.8).toFixed(2) + 's';
    if (Math.random() < 0.4) i.className = 'weiss';
    i.addEventListener('animationend', function () { i.remove(); });
    $('glitzer').appendChild(i);
  }

  // Schluss: die Figur bleibt vorn, Schluss-Pose, Blitzlichter (in Schlägen nach Beginn des Schlusses).
  var SCHLUSSBLITZE = [0.3, 1.5, 2.5, 4, 5, 7];
  function schluss(l, t) {
    var P = l.plan;
    if (!l.schluss) {
      l.schluss = true;
      l.halte = null; l.huepf = t;
      l.ziel.x = 0; l.ziel.kipp = -3; l.ziel.nah = 1;
      // Schluss-Pose: Hand an die Hüfte, die andere nach außen (mit Tasche: die freie Hand)
      var seite = runde.look.tasche ? -1 : 1;
      posieren(l, { h: seite, a: -seite });
      wort('Bravo!', 'perfekt');
    }
    if (l.blitzNr < SCHLUSSBLITZE.length && t >= P.zurueck + SCHLUSSBLITZE[l.blitzNr] * P.sek) { l.blitzNr++; blitze(4); }
  }

  function licht(l, t) {
    var haelt = !!(l.halte && l.halte.zustand === 'haelt'), P = l.plan;
    $('scheinwerfer').classList.toggle('an', haelt || !!l.schluss);
    if (haelt && t >= l.glitzer) { l.glitzer = t + 0.07; glitzern(l); }
    // Das Licht geht mit dem Schlussakkord der Musik aus.
    $('dunkel').style.opacity = (0.94 * glatt((t - (P.dauer - P.sek)) / (P.sek + 0.75))).toFixed(3);
  }

  // Die gehende Figur: drei Schläge hinten stehen, sieben Schritte nach vorn (einer je Schlag), dann bleiben.
  // Die Größe wächst je Schlag im selben Verhältnis, passend zur Schrittweite: der aufgesetzte Fuß steht.
  var GEH_AB = 3, SCHRITTE = 7, SOHLE_VORN = 0.962, HORIZONT = 0.53;
  function gangStellen(l, t, dt) {
    var G = window.GANG, b = t / l.plan.sek;
    var haelt = !!(l.halte && l.halte.zustand === 'haelt');
    var k = l.hoehe / G.HOCH, horizont = l.H * HORIZONT, weg = l.H * (SOHLE_VORN - HORIZONT);
    var rand = (G.OBEN + G.HOCH - G.SOHLE) * k; // Abstand der Sohlen vom unteren Rand der Figur
    var lam = G.lambda(k, weg), anteil = Math.max(0, Math.min(1, (b - GEH_AB) / SCHRITTE));
    var s = Math.exp(-lam * SCHRITTE * (1 - anteil));
    var ab = GEH_AB + SCHRITTE, halt = glatt((b - ab) / 0.7);
    var st = glatt((b - GEH_AB + 0.5) / 0.8) * (1 - halt);
    if (!l.schluss) l.ziel.nah = haelt ? 1 : 0;
    l.blick.nah += (l.ziel.nah - l.blick.nah) * Math.min(1, dt * (haelt || l.schluss ? 2.2 : 3.5));
    var nah = l.blick.nah;
    federn(l, dt);
    var sohle = horizont + s * weg; // näher kommen: um die Füße wachsen
    var mass = s * (1 + l.naeher * nah);
    huelle.style.transform = 'translate(-50%,0) translate(0px,' + (sohle + rand * mass - l.H).toFixed(2) + 'px) scale(' + mass.toFixed(5) + ')';
    l.stellung = { ph: b - GEH_AB, phBein: SCHRITTE, st: st, setzen: 4 * halt * (1 - halt), ruhe: l.schluss ? 0.4 : 0.55, lam: lam,
      pose: l.pose, schwung: Math.max(-1, Math.min(1, (l.tempo.h + l.tempo.s) * 0.18)) };
    l.knochen = l.gang.zeichne(l.stellung);
    if (!l.knochen) { // WebGL verloren: weiter wie in 1.7
      l.gang = null; lichtschein(figur); gangZeigen(false);
      return;
    }
    // Der Schatten folgt dem Gewicht und wird beim Schritt zur Seite breiter
    var p = l.pose, breiter = 1 + 0.45 * Math.min(1, Math.abs(p.s)) + 0.1 * Math.min(1, Math.abs(p.h));
    schatten.style.transform = 'translateX(' + ((42 * p.h + 90 * p.s - 22 * p.v) * k).toFixed(1) + 'px) scaleX(' + breiter.toFixed(3) + ')';
    licht(l, t);
  }

  // Ohne WebGL, wie in 1.7: Stellung der Figur zur Zeit t. Sie kommt von hinten nach vorn und bleibt dort;
  // nie gedreht oder gestaucht.
  function figurStellen(l, t, dt) {
    var P = l.plan, b = t / P.sek;
    var haelt = !!(l.halte && l.halte.zustand === 'haelt');
    var weg = glatt(t / P.vorn);
    var horizont = l.H * 0.53, unten = l.H * 0.975, fuss = l.H * 0.70 + (unten - l.H * 0.70) * weg;
    var s = (fuss - horizont) / (unten - horizont);
    var gehen = t < P.vorn;
    var wippe = Math.abs(Math.sin(Math.PI * b)) * l.hoehe * (gehen ? 0.012 : l.schluss ? 0 : 0.004);
    var schwung = Math.sin(Math.PI * b) * (gehen ? 1.4 : l.schluss ? 0 : 0.5);
    if (!l.schluss) l.ziel.nah = haelt ? 1 : 0;
    l.blick.kipp += (l.ziel.kipp - l.blick.kipp) * Math.min(1, dt * 9);
    l.blick.x += (l.ziel.x - l.blick.x) * Math.min(1, dt * 6);
    l.blick.nah += (l.ziel.nah - l.blick.nah) * Math.min(1, dt * (haelt || l.schluss ? 2.2 : 3.5));
    var nah = l.blick.nah, x = l.blick.x * l.schritt[l.blick.x < 0 ? 0 : 1];
    s *= 1 + l.naeher * nah;
    fuss += l.H * 0.012 * nah;
    var h = (t - l.huepf) / 0.4, hupf = h > 0 && h < 1 ? Math.sin(Math.PI * h) * l.hoehe * 0.025 : 0;
    var hoch = wippe + hupf;
    huelle.style.transform = 'translate(-50%,0) translate(' + x.toFixed(1) + 'px,' + (fuss - l.H - hoch * s).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    figur.style.transform = 'rotate(' + (schwung + l.blick.kipp).toFixed(2) + 'deg)'; // nur die leichte Neigung
    // Der Schatten bleibt am Boden und wird beim Hüpfen kleiner und blasser.
    var fern = Math.min(1, hoch / (l.hoehe * 0.025));
    schatten.style.transform = 'translateY(' + hoch.toFixed(1) + 'px) scale(' + (1 - 0.2 * fern).toFixed(3) + ')';
    schatten.style.opacity = (1 - 0.35 * fern).toFixed(2);

    licht(l, t);
  }

  function zeichnen() {
    var l = lauf;
    if (!l || l.weg) return;
    var t = zeit(l), dt = l.letzte === null ? 0.016 : Math.max(0, Math.min(0.05, t - l.letzte));
    l.letzte = t;
    var S = L.STUFEN[runde.stufe];
    melden(l, l.wertung.ticken(t));
    if (t >= l.plan.zurueck) schluss(l, t);
    (l.gang ? gangStellen : figurStellen)(l, Math.max(0, t), dt);
    l.plan.posen.forEach(function (p, i) {
      var r = l.ringe[i], bis = p.zeit - t;
      var zu = p.zustand === 'haelt' || (p.zustand === 'offen' && bis <= L.VORLAUF && bis >= -S.fenster);
      r.hidden = !zu;
      if (zu) {
        var g = 1 + 1.5 * Math.max(0, bis) / L.VORLAUF;
        r.style.transform = 'scale(' + g.toFixed(3) + ')';
        r.style.opacity = Math.min(1, 1.2 - bis / L.VORLAUF).toFixed(2);
        if (p.zustand === 'haelt') r.style.setProperty('--anteil', Math.max(0, Math.min(1, (t - p.zeit) / p.halten)) * 100 + '%');
        r.classList.toggle('laeuft', p.zustand === 'haelt');
      }
    });
    // "Halten" unter dem Knopf, solange eine Halte-Pose kommt oder läuft
    l.knoepfe.forEach(function (k, spur) {
      var halten = l.plan.posen.some(function (p) { return p.spur === spur && p.halten && p.zustand !== 'fertig' && p.zeit - t <= L.VORLAUF; });
      k.querySelector('em').textContent = halten ? 'halten' : '';
    });
    if (t > 0 && t < l.plan.sek * 4 && !l.angesagt) { l.angesagt = true; wort(S.knoepfe === 1 ? 'Tippe, wenn der Ring ankommt!' : 'Tippe im Takt!'); }
    if (t >= l.plan.dauer + 0.8) return ende(l);
    l.bild = requestAnimationFrame(zeichnen);
  }

  // ---------- Pause: App im Hintergrund, Gerät gesperrt oder Handy hochkant ----------
  function hochkant() { return window.innerHeight > window.innerWidth && window.innerWidth < 600; }
  var PAUSE = window.Pause.neu({
    nach: document.querySelector('#lauf .zum-start'),
    anhalten: function () {
      lauf.halt = performance.now();
      cancelAnimationFrame(lauf.bild);
      if (lauf.ctx) lauf.ctx.suspend();
    },
    weiter: function () {
      if (lauf.ctx) lauf.ctx.resume(); else lauf.ersatz += performance.now() - lauf.halt;
      lauf.letzte = null;
      zeichnen();
    },
    zurueck: function () { stopp(); A.zumStart(); },
    darfWeiter: function () { return !hochkant(); },
    vorzaehlen: 3
  });
  var anhalten = PAUSE.anhalten;
  function pauseAktualisieren() {
    if (document.hidden || hochkant()) anhalten();
    if (!$('pause-weiter').hidden) $('pause-text').textContent = hochkant() ? 'Bitte quer halten' : 'Pause';
    if (lauf && lauf.plan) {
      messen(lauf);
      if (lauf.gang && lauf.stellung) lauf.gang.zeichne(lauf.stellung); // neue Größe leert die Zeichenfläche
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { anhalten(); if (!lauf) MUSIK.stoppen(); }
  });
  window.addEventListener('pagehide', anhalten);
  window.addEventListener('resize', pauseAktualisieren);

  // ---------- Jury und Applaus ----------
  function ende(l) {
    var stand = l.wertung.stand;
    cancelAnimationFrame(l.bild);
    lauf = null;
    PAUSE.spielt(false);
    runde.stand = stand;
    ergebnis(stand);
  }

  // Drei erfundene Jurymitglieder, gezeichnet als einfache Büsten.
  function buste(haar, haut, kleid, extra) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="#f6ece0" stroke="#d8b878" stroke-width="2"/>' +
      '<path d="M22 112c3-24 19-34 38-34s35 10 38 34a58 58 0 0 1-76 0z" fill="' + kleid + '"/>' +
      '<path d="M52 66h16v14q-8 8-16 0z" fill="' + haut + '"/>' + haar[0] +
      '<ellipse cx="60" cy="52" rx="21" ry="24" fill="' + haut + '"/>' + haar[1] +
      '<g fill="#3a2630"><circle cx="52" cy="53" r="2.4"/><circle cx="68" cy="53" r="2.4"/></g>' +
      '<path d="M46 47q6-4 11 0M63 47q5-4 11 0" fill="none" stroke="#3a2630" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M52 64q8 7 16 0" fill="none" stroke="#a3384c" stroke-width="2.4" stroke-linecap="round"/>' + extra + '</svg>';
  }
  var JURY = [
    { name: 'Madame Colette', fach: 'Motto', bild: buste(['<circle cx="60" cy="20" r="13" fill="#b9b3bd"/>', '<path d="M38 52q-3-28 22-29 25 1 22 29-6-18-22-18t-22 18z" fill="#b9b3bd"/>'], '#f1c9a8', '#5c2a45',
      '<g fill="none" stroke="#8a6a2c" stroke-width="1.8"><circle cx="52" cy="53" r="7.5"/><circle cx="68" cy="53" r="7.5"/><path d="M59.5 53h1"/></g><circle cx="60" cy="88" r="4" fill="#d8b878"/>') },
    { name: 'Monsieur Basile', fach: 'Farben', bild: buste(['', '<path d="M38 48q-4-26 24-26 14 0 19 9 4 7 1 17-5-13-14-15-16 8-30 15z" fill="#3b2a22"/>'], '#c8916b', '#23445c',
      '<path d="M50 61q5-4 10 0 5-4 10 0-5 3-10 1-5 2-10-1z" fill="#3b2a22"/><path d="M48 84l12 6 12-6v12l-12-6-12 6z" fill="#c2453f"/>') },
    { name: 'Signora Ines', fach: 'Laufsteg', bild: buste(['<path d="M34 80q-10-56 26-58 36 2 26 58-8 6-14 0l-24 0q-6 6-14 0z" fill="#8c3b1c"/>', '<path d="M39 50q0-26 21-26t21 26q-12-4-18-17-8 14-24 17z" fill="#8c3b1c"/>'], '#e8b48c', '#1f6b60',
      '<g fill="#d8b878"><circle cx="38" cy="64" r="3.2"/><circle cx="82" cy="64" r="3.2"/></g>') }
  ];

  function saetze(z, p) {
    var m = L.motto(runde.motto), teile = L.getragen(z);
    var passend = teile.filter(function (e) { return e.teil.merkmale.some(function (x) { return m.merkmale.indexOf(x) >= 0; }); });
    var offen = runde.wuensche.filter(function (w) { return !L.erfuellt(w, z); });
    // Am liebsten ein Kleidungsstück nennen
    var RANG = ['kleid', 'oberteil', 'unterteil', 'schuhe', 'kopfschmuck', 'frisur', 'ruecken', 'kette', 'brille', 'ohrringe', 'tasche'];
    passend.sort(function (a, b) { return RANG.indexOf(a.gruppe) - RANG.indexOf(b.gruppe); });
    var bestes = passend.length ? passend[0].teil.name : '';
    var mottoSatz = p[0] >= 9 ? bestes + ': wie gemacht für „' + m.name + '“!'
      : offen.length ? (p[0] >= 6 ? 'Schon schön! ' : '') + 'Tipp: Mir fehlt noch „' + L.wunschText(offen[0]) + '“.'
      : p[0] >= 6 ? bestes + ' passt wunderbar zum Motto.' : 'Tipp: Such mehr Teile aus, die nach „' + m.name + '“ aussehen.';
    var fehlt = L.fehlt(z), WAS = { kleidung: 'ein ganzes Outfit', schuhe: 'Schuhe', frisur: 'eine Frisur', schminke: 'etwas Schminke' };
    var farben = L.familienIm(z).length;
    var farbSatz = fehlt.length ? (p[1] >= 6 && teile.length >= 3 ? 'Schöne Farben! ' : '') + 'Tipp: Noch ' + WAS[fehlt[0]] + ', dann ist der Look fertig.'
      : farben > 3 ? 'Mutig und bunt! Tipp: Mit drei Farben wirkt es noch edler.'
      : farben ? 'Diese Farben passen traumhaft zusammen!' : 'Ganz edel, sehr stilvoll!';
    var laufSatz = p[2] >= 9 ? 'Jede Pose genau im Takt. Ein Star!' : p[2] >= 7 ? 'Toller Gang, du spürst die Musik!'
      : p[2] >= 4 ? 'Schöne Posen! Tipp: Tippe, wenn der Ring den Knopf berührt.' : 'Du hast Stil! Tipp: Zähl leise mit der Musik mit.';
    return [mottoSatz, farbSatz, laufSatz];
  }

  function rekordLesen(stufe) { try { return +localStorage.getItem(REKORD + stufe) || 0; } catch (e) { return 0; } }

  function ergebnis(stand) {
    var z = runde.look;
    A.bild('jury');
    A.figurMalen($('jury-figur'), z, null);
    A.speicherKnopf($('speichern-spiel'), z);
    $('spiel-meldung').textContent = '';
    var box = $('jury-reihe'), fazit = $('jury-fazit');
    box.textContent = ''; fazit.textContent = '';
    $('konfetti').textContent = '';
    $('jury-titel').textContent = 'Die Jury';
    var p = [L.mottopunkte(z, runde.motto, runde.wuensche), L.farbpunkte(z), L.laufpunkte(stand)], s = saetze(z, p);
    var summe = p[0] + p[1] + p[2], alt = rekordLesen(runde.stufe);
    if (summe > alt) try { localStorage.setItem(REKORD + runde.stufe, summe); } catch (e) { /* dann ohne Bestwert */ }
    runde.ergebnis = { punkte: p, summe: summe };
    rekorde.fertig(runde.stufe, summe, runde.motto, 5600);      // erst Jury und Sterne, dann das Fenster
    var karten = JURY.map(function (j, i) {
      var k = neu('div', 'juror');
      k.innerHTML = '<div class="tafelchen"><b>' + p[i] + '</b></div>' + j.bild;
      k.appendChild(neu('strong', '', j.name));
      k.appendChild(neu('small', '', j.fach));
      k.appendChild(neu('p', '', s[i]));
      box.appendChild(k);
      return k;
    });
    karten.forEach(function (k, i) {
      runde.uhren.push(setTimeout(function () { k.classList.add('da'); MUSIK.glocke(p[i]); }, 600 + i * 1100));
    });
    runde.uhren.push(setTimeout(function () {
      var n = L.sterne(summe);
      var sterne = neu('span', 'sterne', '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n));
      fazit.appendChild(neu('span', 'krone', summe === 30 ? '♛' : ''));
      fazit.appendChild(sterne);
      fazit.appendChild(neu('span', '', summe + ' von 30 Punkten' + (summe > alt && alt ? ' – neuer Bestwert!' : ' · Bestwert ' + Math.max(alt, summe))));
      if (n === 3) konfetti();
      MUSIK.klatschen(n ? 1 + n * 0.6 : 1);
    }, 600 + 3 * 1100));
  }
  function konfetti() {
    var box = $('konfetti'), farben = ['#d8b878', '#e8718d', '#8fb8e8', '#f6e7c8', '#b07cc6'];
    for (var i = 0; i < 70; i++) {
      var k = neu('i');
      k.style.left = Math.random() * 100 + '%';
      k.style.background = farben[i % farben.length];
      k.style.animationDelay = Math.random() * 1.8 + 's';
      k.style.animationDuration = 2.6 + Math.random() * 1.8 + 's';
      box.appendChild(k);
    }
  }

  // ---------- Knöpfe ----------
  Object.keys(L.STUFEN).forEach(function (id) {
    var k = neu('button', '', L.STUFEN[id].name);
    k.type = 'button'; k.setAttribute('data-stufe', id);
    k.onclick = function () { stufeWaehlen(id); };
    $('stufen').appendChild(k);
  });
  stufeZeigen();
  // Bestenliste mit Namen (js/rekorde.js). Das Motto steht dabei, eine Herausforderung beginnt mit demselben.
  var rekorde = window.Rekorde.neu({
    spiel: 'modenschau', titel: 'Modenschau', bereiche: Object.keys(L.STUFEN).reduce(function (b, id) { b[id] = L.STUFEN[id].name; return b; }, {}),
    zusatz: L.MOTTOS.reduce(function (b, m) { b[m.id] = m.name; return b; }, {}),
    text: function (w) { return w === 1 ? '1 Punkt' : w + ' Punkte'; }, min: 1, max: 30,
    alt: function (id) { var r = rekordLesen(id); return r ? [[r, '']] : []; },
    starten: function (id, motto) { stufeWaehlen(id); runde = { stufe: stufe, gezogen: false }; neuesMotto(motto); },
    da: function () { return !$('jury').hidden; }
  });
  ['liste-knopf', 'e-liste-knopf'].forEach(function (k) { $(k).onclick = function () { rekorde.zeigen(runde && k !== 'liste-knopf' ? runde.stufe : stufe); }; });
  rekorde.bereit();
  $('zu-schau').onclick = schauBeginnen;
  $('motto-los').onclick = gestalten;
  $('motto-ziehen').onclick = function () { runde.gezogen = true; stellen(zufallsMotto()); mottoZeigen(); };
  $('speichern-spiel').onclick = function () {
    // Aus dem Lookbook führt "Zurück" wieder zum Ergebnis dieser Runde.
    A.speicherTipp($('speichern-spiel'), $('spiel-meldung'), runde.look, function () {
      A.bild('jury');
      $('spiel-meldung').textContent = '';
      A.speicherKnopf($('speichern-spiel'), runde.look);
    });
  };
  $('nochmal').onclick = laufen;
  $('neues-motto').onclick = function () { neuesMotto(); };
  // "Zurück" geht eine Stufe: aus Runde und Ergebnis zum Startbild des Spiels.
  Array.prototype.forEach.call(document.querySelectorAll('.zum-start'), function (k) { k.onclick = function () { stopp(); stufeZeigen(); A.zumStart(); }; });

  // motto(), fertig() und test() sind nur für werkzeuge/modenschau-oberflaeche-pruefen.js
  window.SCHAU = { laufen: laufen, motto: function (id) { stellen(id); mottoZeigen(); }, fertig: function (n) { A.bild('jury'); rekorde.fertig(runde.stufe, n, runde.motto); }, test: function () { return { runde: runde, lauf: lauf, zeit: lauf && lauf.plan ? zeit(lauf) : null }; } };
})();
