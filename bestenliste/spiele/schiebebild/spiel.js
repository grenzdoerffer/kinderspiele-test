// Schiebebild, Oberfläche. Ohne Uhr, deshalb ohne Pause.
(function () {
  'use strict';
  var L = window.Schiebebild, Ton = window.Ton, BILDER = window.Bilder;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'kinderspiele.schiebebild.';
  function zahl(k) { try { return parseInt(localStorage.getItem(KEY + k), 10) || 0; } catch (e) { return 0; } }
  function plus(k) { try { localStorage.setItem(KEY + k, zahl(k) + 1); } catch (e) { } }
  var STERN = '<svg viewBox="0 0 24 24" width="30" height="30" style="vertical-align:-7px"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7 5.7 21.3l1.5-7.1L1.8 9.4 9 8.6z" fill="#ffc61a"/></svg> ';

  var stufe = 'leicht', n = 3, feld = [], anfang = [], weg = [], bild = Math.floor(Math.random() * BILDER.length), zuege = 0, zahlen = false, mitZahlen = false, laeuft = false, uhr = 0;
  // Für die Bestenliste je Stufe eine feste Mischung und ein festes Bild: Die zufälligen brauchen ganz verschieden viele Züge
  // (Mittel zwischen 4 und 20, werkzeuge/schiebebild-vergleichbar-pruefen.js). Nie ändern, sonst in Rekorde.neu "fassung" erhöhen.
  var FEST = { leicht: [7, 0, 2, 1, 8, 4, 3, 6, 5], mittel: [4, 0, 7, 2, 1, 5, 8, 6, 3], schwer: [5, 4, 11, 10, 12, 8, 6, 0, 13, 14, 15, 2, 9, 7, 3, 1] }, fest = false;

  // Ausschnitt eines Bilds: Teil t von n x n, bei n = 1 das ganze Bild
  function stueck(motiv, t, n) { var g = 300 / n; return '<svg viewBox="' + t % n * g + ' ' + Math.floor(t / n) * g + ' ' + g + ' ' + g + '"><use href="#' + motiv + '"/></svg>'; }

  function zumStart() {
    laeuft = false; clearTimeout(uhr);
    $('stufen').innerHTML = Object.keys(L.STUFEN).map(function (s) {
      var st = L.STUFEN[s], g = zahl('geloest.' + s), k = zahl('sterne.' + s);
      return '<button type="button" class="stufe-knopf" data-stufe="' + s + '"><b>' + st.name + '</b><small>' + st.n + ' × ' + st.n + (s === 'leicht' ? ', wenig gemischt' : s === 'mittel' ? ', gut gemischt' : ' Teile') + '</small><small>' +
        (g ? g + (g === 1 ? ' Bild, ' : ' Bilder, ') + k + (k === 1 ? ' Stern' : ' Sterne') : 'noch kein Bild') + '</small></button>';
    }).join('');
    $('spiel-schirm').hidden = $('ergebnis-schirm').hidden = true; $('start-schirm').hidden = false; $('start-schirm').scrollTop = 0;
  }
  function beginnen(s, rekord) {
    var r = L.neu(s, zahl('geloest.' + s));
    fest = !!rekord; stufe = s; n = r.n; anfang = fest ? FEST[s].slice() : r.feld; weg = fest ? [] : r.weg;
    bild = fest ? Object.keys(FEST).indexOf(s) : (bild + 1) % BILDER.length;
    zahlen = false;
    $('motiv-platz').innerHTML = '<g id="motiv">' + BILDER[bild]('m') + '</g>';
    $('vorschau').innerHTML = stueck('motiv', 0, 1);
    var h = '';
    for (var t = 0; t < n * n; t++) h += '<button type="button" class="k' + (t === n * n - 1 ? ' luecke' : '') + '" data-t="' + t + '" aria-label="Teil ' + (t + 1) + '" style="width:' + 100 / n + '%;height:' + 100 / n + '%">' + stueck('motiv', t, n) + '<b>' + (t + 1) + '</b></button>';
    $('brett').innerHTML = h;
    vonVorn();
    $('start-schirm').hidden = $('ergebnis-schirm').hidden = true; $('spiel-schirm').hidden = false;
    anordnen();
  }
  function vonVorn() { clearTimeout(uhr); feld = anfang.slice(); zuege = 0; mitZahlen = zahlen; laeuft = true; zeigen(); }
  function zeigen() {
    $('brett').className = (zahlen ? 'zahlen' : '') + (laeuft ? '' : ' fertig');
    feld.forEach(function (t, platz) { $('brett').children[t].style.transform = 'translate(' + platz % n * 100 + '%, ' + Math.floor(platz / n) * 100 + '%)'; });
    $('zahlen-knopf').setAttribute('aria-pressed', zahlen);
    $('zuege').textContent = zuege; $('ziel').textContent = zuege === 1 ? 'Zug' : 'Züge';
  }
  function tippen(t) {
    if (!laeuft) return;
    var platz = feld.indexOf(t), neu = L.schieben(feld, n, platz), k = $('brett').children[t];
    if (!neu) { k.classList.remove('nein'); void k.offsetWidth; k.classList.add('nein'); Ton.nein(); return; }
    feld = neu; zuege++;
    Ton.schieben(feld[t] === t);
    if (L.fertig(feld)) geschafft(); else zeigen();
  }
  function geschafft() {
    laeuft = false; zeigen();
    if (!fest) { plus('geloest.' + stufe); if (!mitZahlen) plus('sterne.' + stufe); }
    Ton.fertig(); $('e-hinweis').hidden = fest;
    $('e-satz').textContent = 'Du hast ' + zuege + (zuege === 1 ? ' Zug' : ' Züge') + ' gebraucht.';
    $('e-stern').innerHTML = mitZahlen ? 'Mit Zahlen geschafft' : STERN + 'Ohne Zahlen geschafft!';
    uhr = setTimeout(function () { $('ergebnis-schirm').hidden = false; if (fest) rekorde.fertig(stufe, zuege); }, 2200);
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
    var W = $('spiel-schirm').clientWidth, H = $('spiel-schirm').clientHeight, s = raender(), x, b, y, h, v, w = $('werkzeug');
    if (W > H) {
      v = Math.round(Math.max(112, Math.min(210, (W - s.l - s.r - (H - s.o - s.u)) / 2 - 40)));
      x = s.l + v + 24; b = W - s.r - 134 - x; y = s.o + (H < 480 ? 4 : 10); h = H - s.u - (H < 480 ? 10 : 20) - y;
      setze($('zaehler'), s.l + 10, s.o + 74, 112, 74);
      setze($('vorschau'), s.l + 14, s.o + 164, v - 8, v - 8);
      w.className = 'hoch'; setze(w, W - s.r - 122, s.o + 10, 112, H - s.o - s.u - 20);
    } else {
      v = H > 900 ? 150 : 100;
      x = s.l + 8; b = W - s.r - 8 - x; y = s.o + v + 26; h = H - s.u - 102 - y;
      setze($('zaehler'), W - s.r - 102, s.o + 10, 92, 76);
      setze($('vorschau'), Math.round(s.l + 122 + (W - s.l - s.r - 224 - v) / 2), s.o + 12, v, v);
      w.className = ''; setze(w, s.l + 14, H - s.u - 80, W - s.l - s.r - 28, 66);
    }
    var g = Math.floor(Math.min(b, h, 800));
    setze($('brett'), Math.round(x + (b - g) / 2), Math.round(y + (h - g) / 2), g, g);
  }

  // ---------- Hintergrund und Beispiel ----------
  $('himmel').innerHTML = '<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" fill="#fff" opacity=".35"><circle cx="80" cy="600" r="150"/><circle cx="930" cy="90" r="120"/><circle cx="860" cy="640" r="70"/><circle cx="190" cy="180" r="50"/></svg>';
  $('beispiel').innerHTML = (function () {
    function brett(x, f) { return f.map(function (t, i) { return t === 8 && x < 100 ? '' : stueck('probe', t, 3).replace('<svg ', '<svg x="' + (x + i % 3 * 50) + '" y="' + Math.floor(i / 3) * 50 + '" width="' + (x < 100 ? 47 : 50) + '" height="' + (x < 100 ? 47 : 50) + '" '); }).join(''); }
    return '<svg viewBox="0 0 400 150"><defs><g id="probe">' + BILDER[0]('p') + '</g></defs><rect width="148" height="148" rx="8" fill="#cbb9f2"/>' + brett(0, [0, 1, 2, 3, 8, 4, 6, 7, 5]) + '<path d="M172 75H222M204 55L226 75L204 95" fill="none" stroke="#6a45c4" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' + brett(250, [0, 1, 2, 3, 4, 5, 6, 7, 8]) + '</svg>';
  })();

  $('stufen').addEventListener('click', function (e) { var k = e.target.closest('.stufe-knopf'); if (k) { Ton.wecken(); beginnen(k.dataset.stufe); } });
  // Schon das Aufsetzen des Fingers schiebt: So klappt Tippen genauso wie Wischen
  $('brett').addEventListener('pointerdown', function (e) { var k = e.target.closest('.k'); if (k && e.isPrimary) tippen(+k.dataset.t); });
  // Tastatur und Vorlesehilfe lösen nur "click" aus
  $('brett').addEventListener('click', function (e) { Ton.wecken(); var k = e.target.closest('.k'); if (k && e.detail === 0) tippen(+k.dataset.t); });
  $('zahlen-knopf').addEventListener('click', function () { if (!laeuft) return; zahlen = !zahlen; if (zahlen) mitZahlen = true; zeigen(); });
  $('vorn-knopf').addEventListener('click', function () { if (laeuft) vonVorn(); });
  $('weiter-knopf').addEventListener('click', function () { beginnen(stufe); });
  $('ende-knopf').addEventListener('click', zumStart);
  document.addEventListener('touchmove', function (e) { if ($('start-schirm').hidden) e.preventDefault(); }, { passive: false });
  window.addEventListener('resize', anordnen);

  // Bestenliste mit Namen (js/rekorde.js): wenigste Züge auf der festen Mischung, mit oder ohne Zahlen
  var rekorde = window.Rekorde.neu({
    spiel: 'schiebebild', titel: 'Schiebebild', bereiche: { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }, wenigerIstBesser: true, min: 10, max: 9999,
    text: function (w) { return w + ' Züge'; }, starten: function (s) { Ton.wecken(); beginnen(s, true); }, da: function () { return !$('ergebnis-schirm').hidden; },
    startText: 'Start', hinweis: 'Hier ist das Bild immer gleich gemischt. Schaffst du es mit weniger Zügen?', frage: 'Kannst du das besser?'
  });
  $('liste-knopf').addEventListener('click', function () { rekorde.zeigen(stufe); });
  $('rekord-knopf').addEventListener('click', function () { beginnen(stufe, true); });

  // Nur für die Prüfprogramme
  window.SchiebeTest = { zustand: function () { return { stufe: stufe, n: n, feld: feld.slice(), anfang: anfang.slice(), weg: weg.slice(), bild: bild, zuege: zuege, laeuft: laeuft, fest: fest }; }, loese: function (w) { zuege = w; feld.sort(function (a, b) { return a - b; }); geschafft(); } };
  zumStart();
  rekorde.bereit();
})();
