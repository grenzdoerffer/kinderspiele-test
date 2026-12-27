// Bilderrätsel, Oberfläche. Ohne Uhr, deshalb ohne Pause; ein angefangenes Rätsel bleibt gespeichert.
(function () {
  'use strict';
  var B = window.Bilderraetsel, BILDER = window.BILDER, Ton = window.Ton;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'kinderspiele.bilderraetsel.';
  function lesen(k) { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } }
  function merken(k, w) { try { if (w === null) localStorage.removeItem(KEY + k); else localStorage.setItem(KEY + k, w); } catch (e) { } }

  var geloest = {};                       // Kennung -> 1 mit Hilfe, 2 ohne Hilfe
  try { geloest = JSON.parse(lesen('geloest')) || {}; } catch (e) { }

  var STERN = '<svg class="stern" viewBox="0 0 24 24"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7 5.7 21.3l1.5-7.1L1.8 9.4 9 8.600z" fill="#ffc61a" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  function bildSvg(b) { return '<svg viewBox="-7 -7 114 114" style="background:' + b.grund + '">' + b.svg + '</svg>'; }
  function vonStufe(s) { return BILDER.filter(function (b) { return b.stufe === s; }); }
  function anzahl(liste) { return liste.filter(function (b) { return geloest[b.id]; }).length; }

  // ---------- Zustand des laufenden Rätsels ----------
  var bild = null, n = 0, loesung = [], zahlen = [], feld = [], hilfeGenutzt = false, zurueckListe = [];
  var laeuft = false, modus = 1, strich = null, ok = [], rot = [], maxZahl = 1;
  var lupe = false, lupeR = 0, lupeC = 0, lupeWahl = lesen('lupe');
  var M = null, puls = {}, betont = null, malt = false, uhren = [];

  // ---------- Bildschirme ----------
  function zeige(id) {
    ['spiel-schirm', 'start-schirm', 'bilder-schirm', 'ergebnis-schirm'].forEach(function (s) { $(s).hidden = s !== id; });
    $(id).scrollTop = 0;
  }
  function stoppen() {
    laeuft = false; strich = null; betont = null;
    uhren.forEach(clearTimeout); uhren = [];
    $('hinweis').className = ''; $('enthuellung').className = ''; $('enthuellung').innerHTML = '';
  }
  function zumStart() {
    stoppen();
    var h = '';
    Object.keys(B.STUFEN).forEach(function (s) {
      var l = vonStufe(s), st = B.STUFEN[s], offen = l.some(function (b) { return lesen('stand.' + b.id); });
      h += '<button type="button" class="stufe-knopf" data-stufe="' + s + '"><b>' + st.name + '</b><small>' + st.n + ' × ' + st.n + ' Felder' +
        '</small><small>' + (offen ? 'angefangen, ' : '') + anzahl(l) + ' von ' + l.length + ' gelöst</small></button>';
    });
    $('stufen').innerHTML = h;
    $('bilder-knopf').textContent = 'Meine Bilder: ' + anzahl(BILDER) + ' von ' + BILDER.length;
    zeige('start-schirm');
  }
  function zurSammlung() {
    var h = '';
    Object.keys(B.STUFEN).forEach(function (s) {
      h += '<h2>' + B.STUFEN[s].name + '</h2><div class="reihe">';
      vonStufe(s).forEach(function (b) {
        var g = geloest[b.id];
        h += '<button type="button" class="bild" data-id="' + b.id + '" aria-label="' + (g ? b.name : 'Noch nicht gelöst') + '">' + (g ? bildSvg(b) + (g === 2 ? STERN : '') : '<span>?</span>') + '</button>';
      });
      h += '</div>';
    });
    $('sammlung').innerHTML = h;
    zeige('bilder-schirm');
  }

  // Angefangenes zuerst, dann das nächste ungelöste, sonst irgendeins der Stufe
  function naechstes(s, nicht) {
    var l = vonStufe(s).filter(function (b) { return b.id !== nicht; });
    return l.filter(function (b) { return lesen('stand.' + b.id); })[0] || l.filter(function (b) { return !geloest[b.id]; })[0] || l[Math.floor(Math.random() * l.length)];
  }

  // ---------- Rätsel beginnen ----------
  function beginnen(b) {
    stoppen();
    bild = b; n = B.STUFEN[b.stufe].n;
    loesung = B.lesen(b.gitter); zahlen = B.zahlen(loesung, n);
    maxZahl = Math.max.apply(null, zahlen.map(function (z) { return z.length; }));
    var alt = (lesen('stand.' + b.id) || '').match(/^([012]+)(h?)$/);
    feld = []; hilfeGenutzt = false;
    for (var i = 0; i < n * n; i++) feld.push(0);
    if (alt && alt[1].length === n * n) { feld = alt[1].split('').map(Number); hilfeGenutzt = !!alt[2]; }
    zurueckListe = []; puls = {}; lupeR = lupeC = 0;
    waehle(1);
    zeige('spiel-schirm');
    laeuft = true;
    pruefeLinien();
    lupe = false; anordnen();
    lupe = M.lupeMoeglich && (lupeWahl ? lupeWahl === 'an' : M.voll < 34);
    anordnen();
    if (B.fertig(feld, loesung)) geschafft();
  }
  function sichern() {
    var leer = feld.every(function (v) { return !v; });
    merken('stand.' + bild.id, leer && !hilfeGenutzt ? null : feld.join('') + (hilfeGenutzt ? 'h' : ''));
  }
  function waehle(m) {
    modus = m;
    $('malen-knopf').classList.toggle('an', m === 1); $('leer-knopf').classList.toggle('an', m === 2);
  }
  function pruefeLinien() {
    var warnen = bild.stufe !== 'schwer';
    ok = zahlen.map(function (z, l) { return B.erfuellt(feld, l, n, z); });
    rot = zahlen.map(function (z, l) { return warnen && !ok[l] && !B.schliessen(B.linie(feld, l, n).map(function (v) { return v === 1 ? 1 : 0; }), z); });
  }

  // ---------- Anordnung ----------
  // Ein kleines Element misst den sicheren Geräterand
  function raender() {
    var m = document.createElement('div');
    m.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(m);
    var s = getComputedStyle(m), r = { o: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, u: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
    m.remove();
    return r;
  }
  function rand0(z) { return z * (maxZahl * 0.56 + 0.3); }   // Breite des Zahlenstreifens
  function anordnen() {
    if ($('spiel-schirm').hidden) return;
    var W = $('spiel-schirm').clientWidth, H = $('spiel-schirm').clientHeight, s = raender(), quer = W > H;
    var klein = Math.min(W, H) < 600, x, y, b, h, wz = $('werkzeug'), k = $('karte'), breite = klein ? 118 : 130;
    if (quer) {
      x = s.l + 132; b = W - s.r - breite - 22 - x; y = s.o + 10; h = H - s.u - 10 - y;
      wz.className = 'hoch' + (klein ? ' eng' : '');
      setze(wz, W - s.r - breite - 10, s.o + 10, breite, H - s.o - s.u - 20);
      setze(k, s.l + 10, s.o + 78, 112, 112);
    } else {
      var wh = klein ? 70 : 84;
      x = s.l + 8; b = W - s.r - 8 - x; y = s.o + (klein ? 130 : 132); h = H - s.u - wh - 26 - y;
      wz.className = klein ? 'eng' : '';
      setze(wz, s.l + 10, H - s.u - wh - 12, W - s.l - s.r - 20, wh);
      setze(k, W - s.r - 122, s.o + 10, 112, 112);
    }
    var platz = Math.min(b, h);
    function zelle(m) { return Math.min(84, Math.floor(platz / (m + maxZahl * 0.56 + 0.3 + 0.12))); }
    var voll = zelle(n), m = lupe ? n / 2 : n, z = zelle(m), streifen = Math.round(rand0(z)), g = streifen + m * z + 6;
    M = { z: z, m: m, st: streifen, g: g, voll: voll, lupeMoeglich: voll < 38, x: Math.round(x + (b - g) / 2), y: Math.round(y + (h - g) / 2), dpr: Math.min(3, window.devicePixelRatio || 1) };
    var c = $('brett');
    setze(c, M.x, M.y, g, g); c.width = c.height = Math.round(g * M.dpr);
    k.width = k.height = Math.round(112 * M.dpr);
    $('lupe-knopf').hidden = !M.lupeMoeglich;
    $('lupe-knopf').classList.toggle('an', lupe);
    if (lupe && !M.lupeMoeglich) { lupe = false; return anordnen(); }
    k.hidden = !lupe;
    malen();
  }
  function setze(e, x, y, b, h) { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = b + 'px'; e.style.height = h + 'px'; }

  // ---------- Zeichnen ----------
  function rund(c, x, y, b, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath();
  }
  function malen() { if (!malt) { malt = true; requestAnimationFrame(zeichne); } }
  function zeichne() {
    malt = false;
    if (!M || !bild) return;
    var c = $('brett').getContext('2d'), z = M.z, st = M.st, m = M.m, r0 = lupe ? lupeR * m : 0, c0 = lupe ? lupeC * m : 0, jetzt = Date.now(), weiter = false, i, j;
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);
    c.clearRect(0, 0, M.g, M.g);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 ' + Math.round(z * 0.52) + 'px ui-rounded, "SF Pro Rounded", -apple-system, system-ui, "Segoe UI", sans-serif';
    // Zahlenstreifen
    for (i = 0; i < m; i++) for (j = 0; j < 2; j++) {
      var l = j ? n + c0 + i : r0 + i, aktiv = betont && betont.linien.indexOf(l) >= 0, zl = zahlen[l];
      c.fillStyle = aktiv ? '#ffd54a' : rot[l] ? '#ffc9c4' : ok[l] ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.8)';
      if (j) rund(c, st + i * z + 1.5, 0, z - 3, st - 3, Math.min(10, z * 0.25)); else rund(c, 0, st + i * z + 1.5, st - 3, z - 3, Math.min(10, z * 0.25));
      c.fill();
      c.fillStyle = rot[l] ? '#b3261e' : ok[l] ? 'rgba(68,48,110,0.38)' : '#44306e';
      for (var k = 0; k < zl.length; k++) {
        var ab = st - 3 - z * 0.38 - (zl.length - 1 - k) * z * 0.56;
        if (j) c.fillText(zl[k], st + i * z + z / 2, ab + z * 0.03); else c.fillText(zl[k], ab, st + i * z + z / 2 + z * 0.03);
      }
    }
    // Papier und Linien
    c.fillStyle = '#fff'; rund(c, st, st, m * z, m * z, Math.min(14, z * 0.3)); c.fill();
    if (betont) {
      c.save(); c.clip(); c.fillStyle = 'rgba(255,213,74,0.28)';
      betont.linien.forEach(function (l) { if (l < n) c.fillRect(st, st + (l - r0) * z, m * z, z); else c.fillRect(st + (l - n - c0) * z, st, z, m * z); });
      c.restore();
    }
    for (i = 1; i < m; i++) {
      var dick = (r0 + i) % (n / 2) === 0;
      c.strokeStyle = dick ? '#a48fd6' : '#e2d9f3'; c.lineWidth = dick ? 3 : 1.5;
      c.beginPath(); c.moveTo(st, st + i * z); c.lineTo(st + m * z, st + i * z); c.moveTo(st + i * z, st); c.lineTo(st + i * z, st + m * z); c.stroke();
    }
    c.strokeStyle = '#a48fd6'; c.lineWidth = 3; rund(c, st, st, m * z, m * z, Math.min(14, z * 0.3)); c.stroke();
    // Felder
    for (i = 0; i < m; i++) for (j = 0; j < m; j++) {
      var o = (r0 + i) * n + c0 + j, v = feld[o], x = st + j * z + z / 2, y = st + i * z + z / 2, f = 1;
      if (puls[o]) { var t = (jetzt - puls[o]) / 160; if (t < 1) { f = 0.5 + 0.5 * t + 0.25 * Math.sin(t * Math.PI); weiter = true; } else delete puls[o]; }
      if (betont && betont.i === o) { c.strokeStyle = '#ff7a3d'; c.lineWidth = 4; rund(c, x - z / 2 + 2, y - z / 2 + 2, z - 4, z - 4, z * 0.24); c.stroke(); }
      if (v === 1) {
        var h = (z / 2 - Math.max(1.5, z * 0.05)) * f;
        c.fillStyle = '#6a4bc4'; rund(c, x - h, y - h, 2 * h, 2 * h, h * 0.45); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.18)'; rund(c, x - h * 0.75, y - h * 0.78, h * 1.5, h * 0.5, h * 0.25); c.fill();
      } else if (v === 2) {
        var q = z * 0.17 * f;
        c.strokeStyle = '#e58d86'; c.lineWidth = Math.max(2, z * 0.07); c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - q, y - q); c.lineTo(x + q, y + q); c.moveTo(x + q, y - q); c.lineTo(x - q, y + q); c.stroke();
      }
    }
    if (lupe) zeichneKarte();
    if (weiter) malen();
  }
  // Kleine Übersicht des ganzen Bilds, solange die Lupe an ist; Tippen wählt den Ausschnitt
  function zeichneKarte() {
    var c = $('karte').getContext('2d'), a = 6, z = (112 - 2 * a) / n;
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0); c.clearRect(0, 0, 112, 112);
    c.fillStyle = '#ffe9a8'; rund(c, a + lupeC * n / 2 * z, a + lupeR * n / 2 * z, n / 2 * z, n / 2 * z, 5); c.fill();
    c.fillStyle = '#6a4bc4';
    for (var i = 0; i < n * n; i++) if (feld[i] === 1) { rund(c, a + i % n * z + 0.4, a + Math.floor(i / n) * z + 0.4, z - 0.8, z - 0.8, z * 0.22); c.fill(); }
    c.strokeStyle = '#cbbdea'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(56, a); c.lineTo(56, 112 - a); c.moveTo(a, 56); c.lineTo(112 - a, 56); c.stroke();
    c.strokeStyle = '#ff9f2e'; c.lineWidth = 3; rund(c, a + lupeC * n / 2 * z, a + lupeR * n / 2 * z, n / 2 * z, n / 2 * z, 5); c.stroke();
  }

  // ---------- Malen mit dem Finger ----------
  function ort(e, klemmen) {
    var q = $('brett').getBoundingClientRect(), s = Math.floor((e.clientX - q.left - M.st) / M.z), r = Math.floor((e.clientY - q.top - M.st) / M.z);
    if (klemmen) { s = Math.max(0, Math.min(M.m - 1, s)); r = Math.max(0, Math.min(M.m - 1, r)); }
    else if (s < 0 || r < 0 || s >= M.m || r >= M.m) return null;
    return { r: r + (lupe ? lupeR * M.m : 0), s: s + (lupe ? lupeC * M.m : 0) };
  }
  function aendern(i, wert) {
    if (feld[i] === wert) return;
    strich.weg.push([i, feld[i]]);
    feld[i] = wert; puls[i] = Date.now();
    if (wert === 1) Ton.malen(strich.weg.length - 1); else if (wert === 2) Ton.leer(); else Ton.weg();
  }
  $('brett').addEventListener('pointerdown', function (e) {
    e.preventDefault(); Ton.wecken();
    if (!laeuft || strich) return;
    var p = ort(e);
    if (!p) return;
    var i = p.r * n + p.s, m = e.button === 2 ? 2 : modus;
    strich = { finger: e.pointerId, p: p, achse: null, alt: feld[i], wert: feld[i] === m ? 0 : m, weg: [] };
    try { $('brett').setPointerCapture(e.pointerId); } catch (x) { }
    aendern(i, strich.wert);
    betont = { linien: [p.r, n + p.s] };
    malen();
  });
  $('brett').addEventListener('pointermove', function (e) {
    if (!strich || e.pointerId !== strich.finger) return;
    var p = ort(e, true), a = strich.p;
    if (!strich.achse) {
      if (p.r === a.r && p.s === a.s) return;
      strich.achse = Math.abs(p.s - a.s) >= Math.abs(p.r - a.r) ? 's' : 'r';     // ein Strich bleibt in seiner Reihe
      strich.bis = a[strich.achse];
    }
    var ziel = p[strich.achse], schritt = ziel > strich.bis ? 1 : -1;
    while (strich.bis !== ziel) {
      strich.bis += schritt;
      var i = strich.achse === 's' ? a.r * n + strich.bis : strich.bis * n + a.s;
      // Nur gleiche Felder wie am Anfang ändern: so wird beim Ziehen nichts anderes überschrieben
      if (feld[i] === strich.alt) aendern(i, strich.wert);
    }
    betont = { linien: strich.achse === 's' ? [a.r, n + strich.bis] : [strich.bis, n + a.s] };
    malen();
  });
  function ende(e) {
    if (!strich || e.pointerId !== strich.finger) return;
    var weg = strich.weg; strich = null; betont = null;
    if (weg.length) { zurueckListe.push(weg); nachZug(true); } else malen();
  }
  $('brett').addEventListener('pointerup', ende);
  $('brett').addEventListener('pointercancel', ende);
  $('brett').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { if (!$('spiel-schirm').hidden) e.preventDefault(); }, { passive: false });

  function nachZug(mitTon) {
    var vorher = ok;
    pruefeLinien(); sichern(); malen();
    if (B.fertig(feld, loesung)) return geschafft();
    if (mitTon && ok.some(function (o, l) { return o && !vorher[l] && zahlen[l][0] > 0; })) Ton.linie();
  }

  // ---------- Knöpfe ----------
  function sage(text, oben) {
    var h = $('hinweis'); h.textContent = text; h.className = oben ? 'da oben' : 'da';
    uhren.push(setTimeout(function () { h.className = ''; betont = null; malen(); }, 2200));
  }
  function rueckgaengig() {
    if (!laeuft || strich) return;
    var z = zurueckListe.pop();
    if (!z) return;
    z.reverse().forEach(function (p) { feld[p[0]] = p[1]; puls[p[0]] = Date.now(); });
    Ton.weg(); nachZug(false);
  }
  function helfen() {
    if (!laeuft || strich) return;
    var h = B.hilfe(feld, loesung, zahlen, n);
    if (!h) return;
    hilfeGenutzt = true;
    uhren.forEach(clearTimeout); uhren = [];
    if (lupe) { lupeR = Math.floor(h.i / n) < n / 2 ? 0 : 1; lupeC = h.i % n < n / 2 ? 0 : 1; }
    zurueckListe.push([[h.i, feld[h.i]]]);
    feld[h.i] = h.wert; puls[h.i] = Date.now();
    betont = { linien: h.linie === undefined ? [] : [h.linie], i: h.i };
    Ton.hilfe();
    sage(h.art === 'falsch' ? 'Das war falsch. Das Feld ist wieder frei.' : h.wert === 1 ? 'Dieses Feld gehört zum Bild.' : 'Dieses Feld bleibt leer.', Math.floor(h.i / n) % M.m >= M.m / 2);
    nachZug(false);
  }
  function geschafft() {
    laeuft = false; strich = null; betont = null;
    uhren.forEach(clearTimeout); uhren = []; $('hinweis').className = '';
    var ohne = !hilfeGenutzt;
    geloest[bild.id] = Math.max(geloest[bild.id] || 0, ohne ? 2 : 1);
    merken('geloest', JSON.stringify(geloest)); merken('stand.' + bild.id, null);
    lupe = false; anordnen();
    Ton.fertig();
    // Das gezeichnete Bild erscheint genau über den gemalten Feldern
    var e = $('enthuellung');
    setze(e, M.x + M.st, M.y + M.st, M.m * M.z, M.m * M.z);
    e.innerHTML = '<svg viewBox="0 0 100 100" style="background:' + bild.grund + '">' + bild.svg + '</svg>';
    void e.offsetWidth;
    e.className = 'da';
    uhren.push(setTimeout(function () {
      var l = vonStufe(bild.stufe), a = anzahl(l);
      $('e-bild').innerHTML = bildSvg(bild);
      $('e-name').textContent = bild.name;
      $('e-satz').innerHTML = ohne ? STERN + 'Ohne Hilfe gelöst!' : 'Geschafft!';
      $('e-zahl').textContent = a === l.length ? 'Alle ' + a + ' Bilder in ' + B.STUFEN[bild.stufe].name + ' gelöst!' : a + ' von ' + l.length + ' Bildern in ' + B.STUFEN[bild.stufe].name;
      zeige('ergebnis-schirm');
    }, 2300));
  }

  $('stufen').addEventListener('click', function (e) { var k = e.target.closest('.stufe-knopf'); if (k) { Ton.wecken(); beginnen(naechstes(k.dataset.stufe)); } });
  $('sammlung').addEventListener('click', function (e) { var k = e.target.closest('.bild'); if (k) { Ton.wecken(); beginnen(BILDER.filter(function (b) { return b.id === k.dataset.id; })[0]); } });
  $('weiter-knopf').addEventListener('click', function () { beginnen(naechstes(bild.stufe, bild.id)); });
  $('bilder-knopf').addEventListener('click', zurSammlung);
  ['ende-knopf', 'bilder-zurueck', 'ergebnis-zurueck'].forEach(function (i) { $(i).addEventListener('click', zumStart); });
  $('malen-knopf').addEventListener('click', function () { waehle(1); });
  $('leer-knopf').addEventListener('click', function () { waehle(2); });
  $('undo-knopf').addEventListener('click', rueckgaengig);
  $('hilfe-knopf').addEventListener('click', helfen);
  $('lupe-knopf').addEventListener('click', function () { if (!laeuft) return; lupe = !lupe; lupeWahl = lupe ? 'an' : 'aus'; merken('lupe', lupeWahl); anordnen(); });
  $('karte').addEventListener('pointerdown', function (e) {
    e.preventDefault();
    var q = this.getBoundingClientRect();
    lupeC = e.clientX - q.left < q.width / 2 ? 0 : 1; lupeR = e.clientY - q.top < q.height / 2 ? 0 : 1;
    malen();
  });
  window.addEventListener('resize', function () { strich = null; anordnen(); if (!laeuft) $('enthuellung').className = ''; });

  // Beispiel auf dem Startbild: "3 1" und die passende Reihe
  (function () {
    var h = '<svg viewBox="0 0 430 64"><rect x="1" y="4" width="92" height="56" rx="14" fill="#fff" opacity=".8"/><text x="47" y="43" text-anchor="middle" font-size="32" font-weight="800" fill="#44306e">3&#160; 1</text>';
    [0, 1, 1, 1, 0, 1].forEach(function (v, i) {
      h += '<rect x="' + (102 + i * 55) + '" y="7" width="50" height="50" rx="12" fill="' + (v ? '#6a4bc4' : '#fff') + '"/>' + (v ? '' : '<path d="M' + (119 + i * 55) + ' 24l16 16m0-16l-16 16" stroke="#e58d86" stroke-width="5" stroke-linecap="round"/>');
    });
    $('beispiel').innerHTML = h + '</svg>';
  })();

  // Nur für die Prüfprogramme
  window.RaetselTest = {
    zustand: function () { return { id: bild && bild.id, n: n, feld: feld.slice(), loesung: loesung.slice(), M: M, lupe: lupe, r: lupeR, c: lupeC, laeuft: laeuft, hilfe: hilfeGenutzt }; },
    beginnen: function (id) { beginnen(BILDER.filter(function (b) { return b.id === id; })[0]); }
  };
  zumStart();
})();
