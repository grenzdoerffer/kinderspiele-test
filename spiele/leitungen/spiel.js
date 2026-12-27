// Leitungen verbinden, Oberfläche. Ohne Uhr, deshalb ohne Pause.
(function () {
  'use strict';
  var L = window.Leitungen, Ton = window.Ton;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'kinderspiele.leitungen.';
  function zahl(k) { try { return parseInt(localStorage.getItem(KEY + k), 10) || 0; } catch (e) { return 0; } }
  function plus(k) { try { localStorage.setItem(KEY + k, zahl(k) + 1); } catch (e) { } }

  var FARBEN = ['#ff6fa3', '#ffb52e', '#a774ea', '#ff7a55', '#f2559b'];
  var STERN = '<svg viewBox="0 0 24 24" width="30" height="30" style="vertical-align:-7px"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7 5.7 21.3l1.5-7.1L1.8 9.4 9 8.6z" fill="#ffc61a"/></svg> ';
  var stufe = 'leicht', n = 5, quelle = 0, feld = [], ziel = [], anfang = [], winkel = [], fest = [], nassVorher = 0, hilfe = false, laeuft = false, uhr = 0;

  // ---------- Zeichnung eines Felds (100 x 100) ----------
  function rohr(s) {
    var p = '';
    if (s & 1) p += 'M50 50V-4'; if (s & 2) p += 'M50 50H104'; if (s & 4) p += 'M50 50V104'; if (s & 8) p += 'M50 50H-4';
    return '<path class="rand" stroke-linejoin="round" stroke-linecap="round" d="' + p + '"/><path class="innen" stroke-linejoin="round" stroke-linecap="round" d="' + p + '"/>';
  }
  function blume(farbe) {
    var b = '';
    for (var i = 0; i < 6; i++) b += '<ellipse cx="50" cy="29" rx="12" ry="16" fill="' + farbe + '" transform="rotate(' + i * 60 + ' 50 50)"/>';
    return '<circle cx="50" cy="50" r="25" fill="#5fae4a"/><g class="knospe"><circle cx="50" cy="50" r="13" fill="#3d8b3f"/><path d="M50 36Q60 50 50 62Q40 50 50 36Z" fill="' + farbe + '"/></g><g class="bluete">' + b + '<circle cx="50" cy="50" r="12" fill="#ffe27a"/></g>';
  }
  var BRUNNEN = '<circle cx="50" cy="50" r="35" fill="#8b93a8"/><circle cx="50" cy="50" r="27" fill="#45b6f5"/><path d="M50 30Q66 52 50 66Q34 52 50 30Z" fill="#fff"/>';
  function inhalt(s, istQuelle, farbe) {
    return '<svg class="rohr" viewBox="0 0 100 100">' + rohr(s) + '</svg><svg viewBox="0 0 100 100">' + (istQuelle ? BRUNNEN : L.enden(s) === 1 ? blume(farbe) : '') + '</svg>';
  }

  // ---------- Ablauf ----------
  function zumStart() {
    laeuft = false; clearTimeout(uhr);
    $('stufen').innerHTML = Object.keys(L.STUFEN).map(function (s) {
      var st = L.STUFEN[s], g = zahl('geloest.' + s), k = zahl('sterne.' + s);
      return '<button type="button" class="stufe-knopf" data-stufe="' + s + '"><b>' + st.name + '</b><small>' + st.n + ' × ' + st.n + ' Rohre</small><small>' +
        (g ? g + (g === 1 ? ' Garten, ' : ' Gärten, ') + k + (k === 1 ? ' Stern' : ' Sterne') : 'noch kein Garten') + '</small></button>';
    }).join('');
    $('spiel-schirm').hidden = $('ergebnis-schirm').hidden = true; $('start-schirm').hidden = false; $('start-schirm').scrollTop = 0;
  }
  function beginnen(s) {
    var r = L.neu(s);
    stufe = s; n = r.n; quelle = r.quelle; ziel = r.ziel; anfang = r.feld;
    $('garten').style.gridTemplate = 'repeat(' + n + ', minmax(0, 1fr)) / repeat(' + n + ', minmax(0, 1fr))';
    vonVorn();
    $('start-schirm').hidden = $('ergebnis-schirm').hidden = true; $('spiel-schirm').hidden = false;
    anordnen();
  }
  function vonVorn() {
    clearTimeout(uhr);
    feld = anfang.slice(); winkel = feld.map(function () { return 0; }); fest = feld.map(function () { return false; }); hilfe = false; laeuft = true;
    $('garten').innerHTML = feld.map(function (v, i) { return '<button type="button" class="t" data-i="' + i + '" aria-label="Rohr ' + (i + 1) + '">' + inhalt(v, i === quelle, FARBEN[i * 7 % 5]) + '</button>'; }).join('');
    nassVorher = 0; zeigen();
  }
  function istBlume(i) { return i !== quelle && L.enden(feld[i]) === 1; }
  function zeigen(markiert) {
    var w = L.nass(feld, n, quelle), t = $('garten').children, alle = 0, da = 0;
    for (var i = 0; i < t.length; i++) {
      t[i].className = 't' + (w[i] ? ' nass' : '') + (fest[i] ? ' fest' : '') + (i === markiert ? ' hilfe' : '');
      t[i].firstChild.style.transform = 'rotate(' + winkel[i] * 90 + 'deg)';
      if (istBlume(i)) { alle++; if (w[i]) da++; }
    }
    $('zuege').textContent = da + ' / ' + alle;
    $('ziel').textContent = 'Blumen';
    var z = w.filter(Boolean).length, mehr = z > nassVorher ? z : 0;
    nassVorher = z;
    return mehr;
  }
  function tippen(i) {
    if (!laeuft || fest[i]) return;
    feld[i] = L.drehen(feld[i]); winkel[i]++;
    Ton.drehen(zeigen()); pruefen();
  }
  // Hilfe dreht ein Rohr richtig und hält es fest (violett). Zuerst dort, wo das Wasser schon ist.
  function helfen() {
    if (!laeuft) return;
    var w = L.nass(feld, n, quelle), wahl = -1;
    for (var i = 0; i < feld.length; i++) if (feld[i] !== ziel[i]) {
      var nah = w[i] || [0, 1, 2, 3].some(function (s) { var j = L.nachbar(i, s, n); return j >= 0 && w[j]; });
      if (nah) { wahl = i; break; }
      if (wahl < 0) wahl = i;
    }
    if (wahl < 0) return;
    while (feld[wahl] !== ziel[wahl]) { feld[wahl] = L.drehen(feld[wahl]); winkel[wahl]++; }
    fest[wahl] = true; hilfe = true;
    zeigen(wahl); Ton.hilfe(); pruefen();
  }
  function pruefen() {
    if (!L.fertig(feld, n, quelle)) return;
    laeuft = false;
    plus('geloest.' + stufe); if (!hilfe) plus('sterne.' + stufe);
    Ton.fertig();
    $('e-satz').textContent = 'Überall ist Wasser!';
    $('e-stern').innerHTML = hilfe ? 'Mit Hilfe geschafft' : STERN + 'Ohne Hilfe geschafft!';
    uhr = setTimeout(function () { $('ergebnis-schirm').hidden = false; }, 1700);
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
    var W = $('spiel-schirm').clientWidth, H = $('spiel-schirm').clientHeight, s = raender(), x, b, y, h, w = $('werkzeug');
    if (W > H) {
      x = s.l + 134; b = W - s.r - 134 - x; y = s.o + (H < 480 ? 2 : 5); h = H - s.u - (H < 480 ? 6 : 14) - y;
      setze($('zaehler'), s.l + 10, s.o + 78, 112, 92);
      w.className = 'hoch'; setze(w, W - s.r - 122, s.o + 10, 112, H - s.o - s.u - 20);
    } else {
      x = s.l + 6; b = W - s.r - 6 - x; y = s.o + 96; h = H - s.u - 100 - y;
      setze($('zaehler'), W - s.r - 162, s.o + 10, 152, 76);
      w.className = ''; setze(w, s.l + 14, H - s.u - 80, W - s.l - s.r - 28, 66);
    }
    var g = Math.floor(Math.min(b, h, 800));
    setze($('garten'), Math.round(x + (b - g) / 2), Math.round(y + (h - g) / 2), g, g);
  }

  // ---------- Himmel und Beispiel ----------
  function wolke(x, y, g) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + g + ')" d="M20 60a24 24 0 0 1 4-48 34 34 0 0 1 62-4 28 28 0 0 1 44 20 17 17 0 0 1-2 32Z" fill="#fff" opacity=".85"/>'; }
  $('himmel').innerHTML = '<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice"><circle cx="880" cy="80" r="48" fill="#ffd84d"/>' + wolke(130, 110, 1) + wolke(640, 60, 0.8) + wolke(420, 210, 0.7) + '</svg>';
  $('beispiel').innerHTML = (function () {
    function reihe(x, s, gut) {
      return [[2, 1], [s, 0], [8, 0]].map(function (v, i) {
        return '<svg x="' + (x + i * 62) + '" y="4" width="60" height="60" viewBox="0 0 100 100"><g class="t' + (gut || !i ? ' nass' : '') + '"><rect width="100" height="100" rx="16" fill="' + (gut || !i ? '#d9f3c4' : '#f6e7c8') + '"/>' + rohr(v[0]) + (v[1] ? BRUNNEN : i === 2 ? blume(FARBEN[0]) : '') + '</g></svg>';
      }).join('');
    }
    return '<svg viewBox="0 0 450 68">' + reihe(0, 5, false) + '<path d="M204 34H240M226 18L242 34L226 50" fill="none" stroke="#1f4a2c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' + reihe(262, 10, true) + '</svg>';
  })();

  $('stufen').addEventListener('click', function (e) { var k = e.target.closest('.stufe-knopf'); if (k) { Ton.wecken(); beginnen(k.dataset.stufe); } });
  $('garten').addEventListener('click', function (e) { var k = e.target.closest('.t'); if (k) { Ton.wecken(); tippen(+k.dataset.i); } });
  $('hilfe-knopf').addEventListener('click', helfen);
  $('vorn-knopf').addEventListener('click', function () { if (laeuft) vonVorn(); });
  $('weiter-knopf').addEventListener('click', function () { beginnen(stufe); });
  $('ende-knopf').addEventListener('click', zumStart);
  document.addEventListener('touchmove', function (e) { if ($('start-schirm').hidden) e.preventDefault(); }, { passive: false });
  window.addEventListener('resize', anordnen);

  // Nur für die Prüfprogramme
  window.LeitungTest = { zustand: function () { return { n: n, quelle: quelle, feld: feld.slice(), ziel: ziel.slice(), anfang: anfang.slice(), fest: fest.slice(), laeuft: laeuft }; } };
  zumStart();
})();
