(function () {
  'use strict';

  var S = window.Sudoku;
  var $ = function (id) { return document.getElementById(id); };

  // --- Speicher ---
  function lesen(k)   { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k,w){ try { localStorage.setItem(k,w); } catch (e) {} }

  // --- Zustand ---
  var stufeId       = lesen('kinderspiele.sudoku.stufe') || 'mittel';
  if (!S.STUFEN[stufeId]) stufeId = 'mittel';

  var feld         = [];
  var vorlage      = [];
  var loesung      = [];
  var ausgewaehlt  = -1;
  var spielLaufend = false;
  var zeitSekunden = 0;
  var zeitTimer    = null;
  var endeTimer    = null;   // Ergebnisbild erscheint kurz nach der letzten Zahl
  var hilfeGenutzt = false;
  var audioCtx     = null;
  var n            = 0;

  // --- Ton ---
  function wecken() {
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { return; }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function tonEintragen()  { _ton(523, 0.08); }
  function tonKonflikt()   { _ton(200, 0.15, 'sawtooth', 0.06); }
  function tonGeschafft() {
    if (!audioCtx) return;
    [523, 659, 784].forEach(function (f, i) {
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      o.frequency.value = f;
      var t = audioCtx.currentTime + i * 0.12;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.start(t); o.stop(t + 0.22);
    });
  }

  function _ton(freq, dur, art, vol) {
    if (!audioCtx) return;
    var o = audioCtx.createOscillator();
    var g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    if (art) o.type = art;
    o.frequency.value = freq;
    var t = audioCtx.currentTime;
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur);
  }

  document.addEventListener('touchstart', wecken, { once: true });
  document.addEventListener('mousedown',  wecken, { once: true });

  // --- Zeit ---
  function zeitText(sek) {
    var m = Math.floor(sek / 60);
    var s = sek % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // --- Bestzeiten ---
  function besteZeit(id) {
    var v = lesen('kinderspiele.sudoku.bestzeit.' + id);
    return v ? parseInt(v, 10) : null;
  }

  function besteZeitSpeichern(id, sek) {
    var alt = besteZeit(id);
    if (alt === null || sek < alt) {
      merken('kinderspiele.sudoku.bestzeit.' + id, sek);
      return true;
    }
    return false;
  }

  // --- Startbild ---
  // Ein Tipp auf eine Stufe startet sofort. Die zuletzt gespielte ist umrandet.
  function stufenZeigen() {
    var wahl = $('stufe-wahl');
    wahl.innerHTML = '';
    Object.keys(S.STUFEN).forEach(function (id) {
      var st = S.STUFEN[id];
      var knopf = document.createElement('button');
      knopf.className = 'stufe-knopf' + (id === stufeId ? ' gewaehlt' : '');
      knopf.dataset.id = id;
      knopf.textContent = st.name;
      var klein = document.createElement('small');
      var bt = besteZeit(id);
      klein.textContent = st.groesse + ' \u00d7 ' + st.groesse + (st.vorgaben < 30 && st.groesse === 9 ? ', weniger Zahlen' : '');
      var best = document.createElement('small');
      best.textContent = bt !== null ? 'Bestzeit ' + zeitText(bt) : 'noch keine Bestzeit';
      knopf.appendChild(klein);
      knopf.appendChild(best);
      knopf.addEventListener('click', function () {
        stufeId = id;
        merken('kinderspiele.sudoku.stufe', id);
        los();
      });
      wahl.appendChild(knopf);
    });
  }

  // --- Uhr und Pause ---
  function uhrStarten() {
    uhrStoppen();
    zeitTimer = setInterval(function () {
      zeitSekunden++;
      $('zeit').textContent = zeitText(zeitSekunden);
    }, 1000);
  }
  function uhrStoppen() {
    if (zeitTimer) { clearInterval(zeitTimer); zeitTimer = null; }
  }
  var pause = window.Pause.neu({
    nach: $('ende-knopf'), anhalten: uhrStoppen, weiter: uhrStarten, zurueck: zumStart
  });

  // --- Spiel starten ---
  function los() {
    wecken();
    var stufe = S.STUFEN[stufeId];
    n = stufe.groesse;
    var result = S.neu(stufeId);
    feld    = result.raetsel.slice();
    loesung = result.loesung.slice();
    vorlage = result.raetsel.map(function (v) { return v !== 0; });
    ausgewaehlt  = -1;
    hilfeGenutzt = false;
    zeitSekunden = 0;

    $('zeit').textContent = '0:00';
    $('start-schirm').hidden   = true;
    $('ergebnis-schirm').hidden = true;

    aufbauen();
    groesseAnpassen();
    anzeigen();
    spielLaufend = true;

    uhrStarten();
    pause.spielt(true);
  }

  // --- Spiel beenden ---
  function beenden() {
    spielLaufend = false;
    pause.spielt(false);
    uhrStoppen();
    if (endeTimer) { clearTimeout(endeTimer); endeTimer = null; }
  }

  // --- Zum Startbild ---
  function zumStart() {
    beenden();
    $('ergebnis-schirm').hidden = true;
    $('start-schirm').hidden    = false;
    stufenZeigen();
  }

  // --- Spielfeld aufbauen ---
  function aufbauen() {
    var stufe = S.STUFEN[stufeId];
    var feldEl = $('feld');
    feldEl.innerHTML = '';
    feldEl.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, 1fr))';
    feldEl.style.gridTemplateRows    = 'repeat(' + n + ', minmax(0, 1fr))';

    for (var i = 0; i < n * n; i++) {
      var btn = document.createElement('button');
      btn.className = 'cell';
      btn.dataset.i = i;

      var row = Math.floor(i / n);
      var col = i % n;
      var inBoxRow = row % stufe.kastenHoehe;
      var inBoxCol = col % stufe.kastenBreite;

      if (inBoxRow === stufe.kastenHoehe - 1 && row < n - 1) btn.classList.add('border-bottom');
      if (inBoxCol === stufe.kastenBreite - 1 && col < n - 1) btn.classList.add('border-right');

      if (vorlage[i]) btn.classList.add('vorgegeben');

      (function (index) {
        btn.addEventListener('click', function () { auswahlen(index); });
      })(i);

      feldEl.appendChild(btn);
    }

    // Zahlenknopf
    var zahlen = $('zahlen');
    zahlen.innerHTML = '';
    var spalten = n <= 4 ? 2 : 3;
    zahlen.style.gridTemplateColumns = 'repeat(' + spalten + ', 1fr)';

    for (var z = 1; z <= n; z++) {
      (function (val) {
        var zk = document.createElement('button');
        zk.className = 'zahl-knopf';
        zk.textContent = val;
        zk.addEventListener('click', function () { eintragen(val); });
        zahlen.appendChild(zk);
      })(z);
    }
  }

  // --- Anzeigen ---
  function anzeigen() {
    var stufe = S.STUFEN[stufeId];
    var konfliktListe = S.konflikte(feld, stufeId);
    var konfliktSet = {};
    konfliktListe.forEach(function (i) { konfliktSet[i] = true; });

    // Zahlen zaehlen
    var zaehler = {};
    for (var z = 1; z <= n; z++) zaehler[z] = 0;
    for (var i = 0; i < n * n; i++) { if (feld[i]) zaehler[feld[i]]++; }

    // Zugehoerige Felder berechnen
    var bezogen = {};
    if (ausgewaehlt >= 0) {
      var selRow = Math.floor(ausgewaehlt / n);
      var selCol = ausgewaehlt % n;
      var selBoxRow = Math.floor(selRow / stufe.kastenHoehe);
      var selBoxCol = Math.floor(selCol / stufe.kastenBreite);

      for (var i = 0; i < n * n; i++) {
        var r = Math.floor(i / n);
        var c = i % n;
        var br = Math.floor(r / stufe.kastenHoehe);
        var bc = Math.floor(c / stufe.kastenBreite);
        if (r === selRow || c === selCol || (br === selBoxRow && bc === selBoxCol)) {
          bezogen[i] = true;
        }
      }
    }

    // Zellen aktualisieren
    var zellen = $('feld').children;
    for (var i = 0; i < n * n; i++) {
      var cell = zellen[i];
      cell.classList.remove('bezogen', 'gleiche-zahl', 'konflikt', 'ausgewaehlt', 'vorgegeben', 'eigen');
      cell.textContent = '';

      if (vorlage[i]) {
        cell.classList.add('vorgegeben');
        cell.textContent = feld[i];
      } else if (feld[i]) {
        cell.classList.add('eigen');
        cell.textContent = feld[i];
      }

      if (bezogen[i]) cell.classList.add('bezogen');
      if (ausgewaehlt >= 0 && feld[ausgewaehlt] && feld[i] && feld[i] === feld[ausgewaehlt]) {
        cell.classList.add('gleiche-zahl');
      }
      if (konfliktSet[i]) cell.classList.add('konflikt');
      if (i === ausgewaehlt) cell.classList.add('ausgewaehlt');
    }

    // Zahlenknopf blassen
    var zahlKnopf = $('zahlen').children;
    for (var z = 0; z < zahlKnopf.length; z++) {
      zahlKnopf[z].classList.toggle('blass', zaehler[z + 1] >= n);
    }
  }

  // --- Auswahlen ---
  function auswahlen(idx) {
    if (!spielLaufend) return;
    ausgewaehlt = idx;
    anzeigen();
  }

  // --- Zahl eintragen ---
  function eintragen(zahl) {
    if (!spielLaufend || ausgewaehlt < 0 || vorlage[ausgewaehlt]) return;
    feld[ausgewaehlt] = zahl;
    anzeigen();

    if (S.fertig(feld, stufeId)) {
      gewannen();
    } else {
      var k = S.konflikte(feld, stufeId);
      if (k.length > 0) tonKonflikt();
      else tonEintragen();
    }
  }

  // --- Loeschen ---
  function loeschen() {
    if (!spielLaufend || ausgewaehlt < 0 || vorlage[ausgewaehlt]) return;
    feld[ausgewaehlt] = 0;
    anzeigen();
  }

  // --- Hilfe ---
  function hilfe() {
    if (!spielLaufend) return;
    hilfeGenutzt = true;

    var ziel = -1;

    if (ausgewaehlt >= 0) {
      if (!feld[ausgewaehlt] || feld[ausgewaehlt] !== loesung[ausgewaehlt]) {
        ziel = ausgewaehlt;
      }
    }

    if (ziel < 0) {
      for (var i = 0; i < n * n; i++) {
        if (!feld[i] || feld[i] !== loesung[i]) {
          ziel = i; break;
        }
      }
    }

    if (ziel >= 0) {
      feld[ziel] = loesung[ziel];
      vorlage[ziel] = true;
      ausgewaehlt = ziel;
      tonEintragen();
      anzeigen();

      if (S.fertig(feld, stufeId)) gewannen();
    }
  }

  // --- Gewonnen ---
  function gewannen() {
    beenden();

    var istNeueBestzeit = false;
    if (!hilfeGenutzt) {
      istNeueBestzeit = besteZeitSpeichern(stufeId, zeitSekunden);
      rekorde.fertig(stufeId, zeitSekunden, '', 1400);
    }

    $('e-zeit').textContent = zeitText(zeitSekunden);

    if (hilfeGenutzt) {
      $('e-bestzeit').textContent = 'Mit Hilfe gelöst, zählt nicht als Bestzeit.';
    } else if (istNeueBestzeit) {
      $('e-bestzeit').textContent = 'Neue Bestzeit!';
    } else {
      $('e-bestzeit').textContent = 'Bestzeit ' + zeitText(besteZeit(stufeId));
    }

    endeTimer = setTimeout(function () {
      endeTimer = null;
      $('ergebnis-schirm').hidden = false;
      tonGeschafft();
    }, 300);
  }

  // --- Groesse anpassen ---
  // Das Feld nutzt den Platz innerhalb der sicheren Raender; alle Zellen sind gleich gross.
  function groesseAnpassen() {
    var feldEl = $('feld');
    if (!feldEl.children.length) return;

    var schirm = $('spiel-schirm');
    var stil   = getComputedStyle(schirm);
    var panel  = document.querySelector('.rechte-spalte');

    var availW = schirm.clientWidth - panel.offsetWidth - parseFloat(stil.columnGap) -
                 parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight);
    var availH = schirm.clientHeight - parseFloat(stil.paddingTop) - parseFloat(stil.paddingBottom);

    var rahmen = feldEl.offsetWidth - feldEl.clientWidth;   // Rahmen links + rechts
    var zelle  = Math.max(20, Math.floor((Math.min(availW, availH) - rahmen) / n));

    feldEl.style.width    = (zelle * n + rahmen) + 'px';
    feldEl.style.height   = (zelle * n + rahmen) + 'px';
    feldEl.style.fontSize = Math.max(12, Math.min(zelle * 0.58, 56)) + 'px';
  }

  // --- Hochkant-Prüfung ---
  function formPruefen() {
    var hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    $('quer-hinweis').hidden = !hochkant;
    if (!hochkant) groesseAnpassen();
  }

  window.addEventListener('resize', formPruefen);
  window.addEventListener('orientationchange', function () {
    setTimeout(formPruefen, 200);
  });

  // --- Tastatur (PC) ---
  document.addEventListener('keydown', function (e) {
    if (!spielLaufend) return;

    if (e.key >= '1' && e.key <= '9') {
      var z = parseInt(e.key, 10);
      if (z <= n) { eintragen(z); e.preventDefault(); }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      loeschen(); e.preventDefault();
    } else if (e.key === 'ArrowUp'    && ausgewaehlt >= n)     { auswahlen(ausgewaehlt - n); e.preventDefault(); }
    else if (e.key === 'ArrowDown'   && ausgewaehlt < n * n - n){ auswahlen(ausgewaehlt + n); e.preventDefault(); }
    else if (e.key === 'ArrowLeft'   && ausgewaehlt % n > 0)   { auswahlen(ausgewaehlt - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight'  && ausgewaehlt % n < n - 1){ auswahlen(ausgewaehlt + 1); e.preventDefault(); }
  });

  // --- Bestenliste mit Namen (js/rekorde.js), nur ohne Hilfe gelöst ---
  var rekorde = window.Rekorde.neu({
    spiel: 'sudoku', titel: 'Sudoku', bereiche: Object.keys(S.STUFEN).reduce(function (b, id) { b[id] = S.STUFEN[id].name; return b; }, {}),
    wenigerIstBesser: true, text: zeitText, min: 1, max: 359999,
    alt: function (id) { return besteZeit(id) ? [[besteZeit(id), '']] : []; },
    starten: function (id) { stufeId = id; los(); },
    da: function () { return !$('ergebnis-schirm').hidden; }
  });
  ['liste-knopf', 'e-liste-knopf'].forEach(function (k) { $(k).addEventListener('click', function () { rekorde.zeigen(stufeId); }); });
  // Nur zum Prüfen am Rechner.
  window.SudokuTest = { laeuft: function () { return spielLaufend; }, fertig: function (sek) { zeitSekunden = sek; gewannen(); } };

  // --- Knopf ---
  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('loeschen-knopf').addEventListener('click', loeschen);
  $('hilfe-knopf').addEventListener('click', hilfe);
  $('menue-knopf').addEventListener('click', function () {
    window.location.href = '../../index.html?v=202701011427';
  });

  // --- Initialisierung ---
  stufenZeigen();
  formPruefen();
  rekorde.bereit();
})();
