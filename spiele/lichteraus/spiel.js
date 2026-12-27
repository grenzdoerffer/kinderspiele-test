// Lichter aus, Oberfläche. Ohne Uhr, deshalb ohne Pause.
(function () {
  'use strict';
  var L = window.LichterAus, Ton = window.Ton;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'kinderspiele.lichteraus.';
  function zahl(k) { try { return parseInt(localStorage.getItem(KEY + k), 10) || 0; } catch (e) { return 0; } }
  function plus(k) { try { localStorage.setItem(KEY + k, zahl(k) + 1); } catch (e) { } }

  // Schattenbilder hinter den hellen Fenstern (100 x 100)
  var BILDER = [
    '<path d="M0 0H30Q26 50 6 100H0ZM100 0H70Q74 50 94 100H100Z" fill="#ff9f5a"/>',
    '<path d="M28 100V66L26 44L38 54Q50 49 62 54L74 44L72 66V100ZM72 92Q92 90 86 66" fill="#7a4a2b" stroke="#7a4a2b" stroke-width="5" stroke-linejoin="round" fill-rule="nonzero"/>',
    '<path d="M36 72H64L60 100H40Z" fill="#c8553d"/><path d="M50 74C50 50 30 52 24 34C44 34 50 46 50 60C50 40 58 28 78 26C76 46 62 52 50 74Z" fill="#3d8b4f"/>',
    '<circle cx="35" cy="46" r="10" fill="#8a5a3c"/><circle cx="65" cy="46" r="10" fill="#8a5a3c"/><circle cx="50" cy="60" r="22" fill="#8a5a3c"/><path d="M22 100Q24 78 50 78T78 100Z" fill="#8a5a3c"/><ellipse cx="50" cy="67" rx="9" ry="7" fill="#e6c39c"/>',
    '<path d="M50 0V22" stroke="#7a4a2b" stroke-width="4"/><path d="M50 18L76 44H24Z" fill="#e2574c"/><path d="M34 46H66L78 100H22Z" fill="#fff1b0" opacity=".7"/>'
  ];
  var STERN = '<svg viewBox="0 0 24 24" width="30" height="30" style="vertical-align:-7px"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7 5.7 21.3l1.5-7.1L1.8 9.4 9 8.6z" fill="#ffc61a"/></svg> ';

  var stufe = 'leicht', n = 3, stand = 0, anfang = 0, bestens = 0, zuege = 0, hilfe = false, laeuft = false, uhren = [], lehre = 0, finger = -1;

  function spaeter(f, ms) { uhren.push(setTimeout(f, ms)); }
  function aufraeumen() { laeuft = false; uhren.forEach(clearTimeout); uhren = []; document.querySelectorAll('.zzz').forEach(function (e) { e.remove(); }); }

  function zumStart() {
    aufraeumen();
    $('stufen').innerHTML = Object.keys(L.STUFEN).map(function (s) {
      var st = L.STUFEN[s], z = st.zuege, g = zahl('geloest.' + s), k = zahl('sterne.' + s);
      return '<button type="button" class="stufe-knopf" data-stufe="' + s + '"><b>' + st.name + '</b><small>' + st.n + ' × ' + st.n + ' Fenster, ' + z[0] + ' bis ' + z[z.length - 1] + ' Tipps</small><small>' +
        (g ? g + (g === 1 ? ' Haus, ' : ' Häuser, ') + k + (k === 1 ? ' Stern' : ' Sterne') : 'noch kein Haus') + '</small></button>';
    }).join('');
    $('spiel-schirm').hidden = $('ergebnis-schirm').hidden = true; $('start-schirm').hidden = false; $('start-schirm').scrollTop = 0;
  }
  // Vor dem allerersten Haus kommt das Beispielhaus
  function starten(s) { stufe = s; if (zahl('gelernt')) beginnen(s); else ueben(1); }
  function beginnen(s) {
    stufe = s; lehre = 0;
    var r = L.neu(s, zahl('haus.' + s));
    aufbauen(L.STUFEN[s].n, r.stand, r.zuege);
  }
  // Beispielhaus in zwei Schritten: Nur das richtige Fenster schaltet, die anderen zeigen ihre Rahmen
  function ueben(schritt) {
    lehre = schritt;
    aufbauen(3, L.maske(schritt === 1 ? 4 : 2, 3), 1);
    $('lehrer').textContent = schritt === 1 ? 'Tippe auf das Fenster in der Mitte. Die Nachbarn gehen mit aus.' : 'Und jetzt? Ein Tipp reicht. Suche das richtige Fenster!';
    if (schritt === 1) $('fenster').children[4].className += ' hilfe';
  }
  function aufbauen(groesse, licht, tipps) {
    n = groesse; anfang = licht; bestens = tipps;
    var h = '';
    for (var i = 0; i < n * n; i++) h += '<button type="button" class="f" data-i="' + i + '"><svg viewBox="0 0 100 100">' + BILDER[Math.floor(Math.random() * BILDER.length)] + '</svg></button>';
    $('fenster').innerHTML = h;
    $('fenster').style.gridTemplate = 'repeat(' + n + ', minmax(0, 1fr)) / repeat(' + n + ', minmax(0, 1fr))';
    vonVorn();
    $('lehrer').hidden = !lehre; $('werkzeug').hidden = !!lehre;
    $('start-schirm').hidden = $('ergebnis-schirm').hidden = true; $('spiel-schirm').hidden = false;
    anordnen();
  }
  function vonVorn() { aufraeumen(); stand = anfang; zuege = 0; hilfe = false; finger = -1; laeuft = true; zeigen(); }
  function zeigen() {
    var f = $('fenster').children;
    for (var i = 0; i < f.length; i++) {
      var an = !!(stand >> i & 1);
      f[i].className = an ? 'f an' : 'f';
      f[i].setAttribute('aria-label', 'Fenster ' + (i + 1) + (an ? ', hell' : ', dunkel'));
    }
    $('zuege').textContent = zuege;
    $('ziel').innerHTML = (zuege === 1 ? 'Tipp' : 'Tipps') + '<br>Es geht mit ' + bestens;
  }
  function tippen(i) {
    if (!laeuft) return;
    if (lehre && L.maske(i, n) !== stand) { $('lehrer').textContent = 'Noch nicht. Die blauen Rahmen müssen genau auf den hellen Fenstern liegen.'; Ton.hilfe(); return; }
    stand ^= L.maske(i, n); zuege++;
    Ton.tipp(L.anzahl(stand)); zeigen();
    if (!stand) geschafft();
  }
  function helfen() {
    if (!laeuft) return;
    var t = L.loesen(stand, n), i = 0;
    while (!(t >> i & 1)) i++;
    hilfe = true; zeigen();
    $('fenster').children[i].className += ' hilfe';
    Ton.hilfe();
  }
  function geschafft() {
    laeuft = false;
    if (lehre) {
      Ton.fertig(); $('lehrer').textContent = lehre === 1 ? 'Genau so!' : 'Super! Jetzt geht es los.';
      if (lehre === 2) plus('gelernt');
      spaeter(function () { if (lehre === 1) ueben(2); else beginnen(stufe); }, 1500);
      return;
    }
    var stern = !hilfe;
    plus('geloest.' + stufe); plus('haus.' + stufe); if (stern) plus('sterne.' + stufe);
    Ton.fertig();
    for (var k = 0; k < 3; k++) {
      var z = document.createElement('span');
      z.className = 'zzz'; z.textContent = 'Z'; z.style.cssText = 'right:' + (8 + k * 7) + '%;top:-' + (12 + k * 4) + '%;font-size:' + (26 + k * 8) + 'px;animation-delay:' + k * 0.7 + 's';
      $('haus').appendChild(z);
    }
    $('e-satz').textContent = 'Alle schlafen. Du hast ' + zuege + (zuege === 1 ? ' Tipp' : ' Tipps') + ' gebraucht.';
    $('e-stern').innerHTML = stern ? STERN + (zuege <= bestens ? 'Kürzer geht es nicht!' : 'Ohne Hilfe geschafft!') : 'Mit Hilfe geschafft';
    spaeter(function () { $('ergebnis-schirm').hidden = false; }, 1900);
  }

  // ---------- Anordnung ----------
  function setze(e, x, y, b, h) { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = b + 'px'; e.style.height = h + 'px'; }
  function raender() {
    var m = document.createElement('div');
    m.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(m);
    var s = getComputedStyle(m), r = { o: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, u: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
    m.remove();
    return r;
  }
  function anordnen() {
    if ($('spiel-schirm').hidden) return;
    var W = $('spiel-schirm').clientWidth, H = $('spiel-schirm').clientHeight, s = raender(), quer = W > H, dach = quer && H < 420 ? 0.1 : 0.17, x, b, y, h, w = $('werkzeug');
    if (quer) {
      x = s.l + 146; b = W - s.r - 146 - x; y = s.o + 8; h = H - s.u - 16 - y;
      setze($('zaehler'), s.l + 10, s.o + 78, 112, 100);
      w.className = 'hoch'; setze(w, W - s.r - 126, s.o + 10, 116, H - s.o - s.u - 20);
      setze($('lehrer'), W - s.r - 130, s.o + (H - s.o - s.u) / 2 - 105, 124, 210);
    } else {
      x = s.l + 22; b = W - s.r - 22 - x; y = s.o + 100; h = H - s.u - 104 - y;
      setze($('zaehler'), W - s.r - 162, s.o + 10, 152, 80);
      w.className = ''; setze(w, s.l + 14, H - s.u - 80, W - s.l - s.r - 28, 66);
      setze($('lehrer'), s.l + 14, H - s.u - 84, W - s.l - s.r - 28, 74);
    }
    var g = Math.floor(Math.min(b / 1.1, h / (1.01 + dach), 700)), d = g * dach;
    setze($('haus'), Math.round(x + (b - g) / 2), Math.round(y + (h - g - d) / 2 + d), g, g);
    $('dach').style.height = d + 'px';
  }

  // ---------- Himmel und Beispiel ----------
  (function () {
    var h = '<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice"><g fill="#fff">', z = 7;
    function zuf() { z = z * 16807 % 2147483647; return z / 2147483647; }
    for (var i = 0; i < 70; i++) h += '<circle cx="' + Math.round(zuf() * 1000) + '" cy="' + Math.round(zuf() * 640) + '" r="' + (0.8 + zuf() * 1.8).toFixed(1) + '" opacity="' + (0.4 + zuf() * 0.6).toFixed(2) + '"/>';
    $('himmel').innerHTML = h + '</g><path d="M905 60a62 62 0 1 0 40 108A72 72 0 0 1 905 60Z" fill="#ffe9a8"/></svg>';
    // Vorher und nachher: Tipp in die Mitte schaltet fünf Fenster um
    function brett(x, an) {
      var a = '<g transform="translate(' + x + ' 0)"><rect width="150" height="150" rx="14" fill="#e8a87c"/>';
      for (var i = 0; i < 9; i++) a += '<rect x="' + (9 + i % 3 * 46) + '" y="' + (9 + Math.floor(i / 3) * 46) + '" width="40" height="40" rx="8" stroke="#fff4e2" stroke-width="3" fill="' + (an >> i & 1 ? '#ffd34d' : '#27305f') + '"/>';
      return a + '</g>';
    }
    $('beispiel').innerHTML = '<svg viewBox="0 0 400 150">' + brett(0, L.maske(4, 3)) + '<circle cx="75" cy="75" r="26" fill="none" stroke="#7fe3ff" stroke-width="7"/><path d="M172 75H222M204 55L226 75L204 95" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' + brett(250, 0) + '</svg>';
  })();

  $('stufen').addEventListener('click', function (e) { var k = e.target.closest('.stufe-knopf'); if (k) { Ton.wecken(); starten(k.dataset.stufe); } });
  $('ueben-knopf').addEventListener('click', function () { Ton.wecken(); ueben(1); });
  // Finger drauf: Rahmen um alle Fenster, die umschalten. Schieben sucht ein anderes, Loslassen schaltet, neben dem Haus loslassen bricht ab.
  function blick(i) {
    finger = i;
    var f = $('fenster').children;
    for (var k = 0; k < f.length; k++) f[k].classList.toggle('blick', i >= 0 && !!(L.maske(i, n) >> k & 1));
  }
  function unter(e) { var a = document.elementFromPoint(e.clientX, e.clientY), k = a && a.closest('.f'); return k ? +k.dataset.i : -1; }
  var hand = null;
  $('fenster').addEventListener('pointerdown', function (e) {
    if (!laeuft || hand !== null) return;
    hand = e.pointerId; blick(unter(e));
  });
  window.addEventListener('pointermove', function (e) { if (e.pointerId === hand) { var i = unter(e); if (i !== finger) blick(laeuft ? i : -1); } });
  window.addEventListener('pointerup', function (e) { if (e.pointerId === hand) { var i = laeuft ? unter(e) : -1; hand = null; blick(-1); if (i >= 0) tippen(i); } });
  window.addEventListener('pointercancel', function (e) { if (e.pointerId === hand) { hand = null; blick(-1); } });
  // Tastatur und Vorlesehilfe lösen nur "click" aus
  $('fenster').addEventListener('click', function (e) { Ton.wecken(); var k = e.target.closest('.f'); if (k && e.detail === 0) tippen(+k.dataset.i); });
  $('hilfe-knopf').addEventListener('click', helfen);
  $('vorn-knopf').addEventListener('click', function () { if (laeuft) vonVorn(); });
  $('weiter-knopf').addEventListener('click', function () { beginnen(stufe); });
  $('ende-knopf').addEventListener('click', zumStart);
  document.addEventListener('touchmove', function (e) { if ($('start-schirm').hidden) e.preventDefault(); }, { passive: false });
  window.addEventListener('resize', anordnen);

  // Nur für die Prüfprogramme
  window.LichterTest = { zustand: function () { return { lehre: lehre, stufe: stufe, n: n, stand: stand, anfang: anfang, bestens: bestens, zuege: zuege, laeuft: laeuft, weg: L.loesen(stand, n) }; } };
  zumStart();
})();
