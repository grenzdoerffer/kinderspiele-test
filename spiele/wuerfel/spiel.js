// Oberfläche: 1 bis 6 Würfel, einzelne lassen sich durch Antippen festhalten.
(function () {
  'use strict';
  const W = window.Wuerfel;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=202612281124';
  const KEY = 'kinderspiele.wuerfel.anzahl';
  // Augen im 3x3-Raster:  0 1 2 / 3 4 5 / 6 7 8
  const AUGEN = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  let n = 5, werte = [], fest = [], gewuerfelt = false;
  let lauf = null;        // Zeitgeber, solange die Würfel rollen

  try { const s = parseInt(localStorage.getItem(KEY), 10); if (s >= 1 && s <= 6) n = s; } catch (e) { /* ignorieren */ }

  function zeigen(i, wert) {
    const el = $('tisch').children[i];
    el.dataset.wert = wert;
    Array.prototype.forEach.call(el.children, function (auge, k) { auge.classList.toggle('an', AUGEN[wert].indexOf(k) >= 0); });
    el.setAttribute('aria-label', 'Würfel mit ' + wert + (fest[i] ? ', festgehalten' : ''));
  }

  function texte() {
    const summe = werte.reduce(function (a, b) { return a + b; }, 0);
    const h = fest.filter(Boolean).length;
    $('summe').textContent = gewuerfelt ? summe : '';
    $('zeile').textContent = gewuerfelt ? (n > 1 ? werte.join(' + ') : '')
      : (n > 1 ? 'Würfel antippen, um ihn festzuhalten' : 'Tippen zum Würfeln');
    $('frei').hidden = h === 0;
    $('wuerfeln').disabled = h === n;
    $('wuerfeln').textContent = h === n ? 'Alle festgehalten' : 'Würfeln';
  }

  function anzahlSetzen(k) {
    if (lauf !== null) return;
    n = k;
    try { localStorage.setItem(KEY, String(n)); } catch (e) { /* ignorieren */ }
    Array.prototype.forEach.call($('anzahl').children, function (b, i) { b.setAttribute('aria-pressed', String(i + 1 === n)); });
    werte = []; fest = []; gewuerfelt = false;
    const tisch = $('tisch');
    tisch.textContent = '';
    tisch.dataset.n = n;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'wuerfel';
      for (let p = 0; p < 9; p++) el.appendChild(document.createElement('i'));
      el.addEventListener('click', function () { antippen(i); });
      tisch.appendChild(el);
      werte.push(W.wurf()); fest.push(false);
      zeigen(i, werte[i]);
    }
    $('ansage').textContent = '';
    texte();
  }

  // Bei einem einzigen Würfel gibt es nichts festzuhalten: Antippen würfelt.
  function antippen(i) {
    if (n === 1) { wuerfeln(); return; }
    if (lauf !== null) return;
    fest[i] = !fest[i];
    $('tisch').children[i].classList.toggle('fest', fest[i]);
    zeigen(i, werte[i]);
    texte();
  }

  function freigeben() {
    if (lauf !== null) return;
    fest = fest.map(function () { return false; });
    werte.forEach(function (w, i) { $('tisch').children[i].classList.remove('fest'); zeigen(i, w); });
    texte();
  }

  function fertig() {
    werte.forEach(function (w, i) { $('tisch').children[i].classList.remove('rollt'); zeigen(i, w); });
    gewuerfelt = true;
    texte();
    $('ansage').textContent = 'Gewürfelt: ' + werte.join(', ') + '. Summe ' + $('summe').textContent;
  }

  function wuerfeln() {
    if (lauf !== null) return;           // noch am Rollen: weiteres Tippen zählt nicht
    const lose = fest.map(function (f, i) { return f ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (!lose.length) return;
    lose.forEach(function (i) { werte[i] = W.wurf(); });   // Ergebnis steht sofort fest, die Bewegung ist nur Schau
    if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* ignorieren */ } }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { fertig(); return; }
    $('summe').textContent = '';
    lose.forEach(function (i) { const el = $('tisch').children[i]; el.classList.remove('rollt'); void el.offsetWidth; el.classList.add('rollt'); });
    let schritt = 0;
    lauf = setInterval(function () {
      schritt++;
      if (schritt <= 6) {
        lose.forEach(function (i, k) { zeigen(i, ((schritt + 2 * k) % 6) + 1); });
      } else {
        clearInterval(lauf); lauf = null;
        fertig();
      }
    }, 70);
  }

  for (let i = 1; i <= 6; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = i;
    b.setAttribute('aria-label', i + ' Würfel');
    b.addEventListener('click', function () { anzahlSetzen(i); });
    $('anzahl').appendChild(b);
  }
  $('wuerfeln').addEventListener('click', wuerfeln);
  $('frei').addEventListener('click', freigeben);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  anzahlSetzen(n);
})();
