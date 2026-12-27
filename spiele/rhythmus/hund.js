// Der Hund neben den Spuren. Er reagiert auf Treffer und Fehler.
// Alles hier läuft nur über CSS und Web Animations (kein Zeichnen pro Bild),
// damit Audio-Uhr und Trefferwertung nicht gestört werden.
//
// Der Begleiter (Hund, Einhorn, ...) wird über seinen Ordner gewählt:
// ../../bilder/begleiter/<ordner>/<name>.png, ersatzweise .svg (gleiche Namen für alle).
const Hund = (function () {
  'use strict';

  const BASIS = '../../bilder/begleiter/';
  let ORDNER = BASIS + 'hund/';
  // Version aus der Adresse dieser Datei (…/hund.js?v=X), damit auch die Bilder neu geladen werden.
  const V = '?v=' + ((document.currentScript && document.currentScript.src.split('?v=')[1]) || '');
  const NAMEN = ['normal', 'froh', 'sehr-gluecklich', 'traurig', 'sehr-traurig'];
  const LAUNE_MIN = -1.8, LAUNE_MAX = 2.2;
  const HERZ = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 21C5 15 2 11 2 7.5A5 5 0 0 1 12 6A5 5 0 0 1 22 7.5C22 11 19 15 12 21Z" fill="#FF7A93" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  let box, hand, bilder = {}, aktuell = null, timer = null;
  let laune = 0;

  // Bild laden: erst PNG (selbst gemalt), sonst SVG (Platzhalter).
  function bildErzeugen(name, klasse) {
    const img = document.createElement('img');
    img.className = klasse;
    img.alt = '';
    img.draggable = false;
    let versuch = 0;
    img.onerror = function () {
      if (versuch++ === 0) img.src = ORDNER + name + '.svg' + V;
    };
    img.src = ORDNER + name + '.png' + V;
    return img;
  }

  function init(ordner) {
    box = document.getElementById('hund-box');
    wechseln(ordner);
  }

  // Begleiter wechseln: Bilder neu aufbauen (Herzen bleiben unberührt, sie sind kurzlebig).
  function wechseln(ordner) {
    box.innerHTML = '';
    bilder = {}; hand = null; aktuell = null; clearTimeout(timer);
    if (!ordner) return; // "Keiner": keine Bilder, keine Herzen, keine Hand
    ORDNER = BASIS + ordner + '/';
    NAMEN.forEach(function (n) {
      const img = bildErzeugen(n, 'hund-bild');
      box.appendChild(img);
      bilder[n] = img;
    });
    hand = bildErzeugen('streicheln', 'hund-hand');
    box.appendChild(hand);
    zeige('normal', true);
  }

  // Weich überblenden: das neue Bild blendet über dem alten auf.
  function zeige(name, sofort) {
    if (!hand || name === aktuell) return;
    const neu = bilder[name], alt = aktuell ? bilder[aktuell] : null;
    Object.keys(bilder).forEach(function (k) {
      const b = bilder[k];
      if (k !== name && k !== aktuell) { b.style.transition = 'none'; b.style.opacity = 0; b.style.zIndex = 0; }
    });
    if (alt) alt.style.zIndex = 1;
    neu.style.transition = 'none'; neu.style.opacity = 0; neu.style.zIndex = 2;
    void neu.offsetWidth;
    neu.style.transition = sofort ? 'none' : 'opacity 0.4s ease';
    neu.style.opacity = 1;
    clearTimeout(timer);
    if (alt) timer = setTimeout(function () { alt.style.transition = 'none'; alt.style.opacity = 0; alt.style.zIndex = 0; }, sofort ? 0 : 450);
    aktuell = name;
  }

  function nameZuLaune(l) {
    if (l >= 1.6) return 'sehr-gluecklich';
    if (l >= 0.6) return 'froh';
    if (l > -0.6) return 'normal';
    if (l > -1.5) return 'traurig';
    return 'sehr-traurig';
  }

  function aktualisieren() { zeige(nameZuLaune(laune)); }

  // Die Hand streicht einmal über den Kopf.
  function streicheln() {
    if (!hand || !hand.animate) return;
    hand.animate([
      { opacity: 0, transform: 'translateX(-35%) rotate(-14deg)' },
      { opacity: 1, offset: 0.2 },
      { opacity: 1, offset: 0.8 },
      { opacity: 0, transform: 'translateX(35%) rotate(14deg)' }
    ], { duration: 380, easing: 'ease-in-out' });
    box.animate([
      { transform: 'scale(1)' }, { transform: 'scale(1.03, 0.97)', offset: 0.4 }, { transform: 'scale(1)' }
    ], { duration: 380, easing: 'ease-out' });
  }

  // Ein kleines Herz steigt vom Kopf auf.
  function herz() {
    if (!hand || !box.animate) return;
    const h = document.createElement('div');
    h.className = 'hund-herz';
    h.innerHTML = HERZ;
    const x = 32 + Math.random() * 36;
    h.style.left = x + '%';
    box.appendChild(h);
    const drift = (Math.random() - 0.5) * 60;
    const a = h.animate([
      { transform: 'translate(0, 0) scale(0.5)', opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: 'translate(' + drift + 'px, -170px) scale(1.1)', opacity: 0 }
    ], { duration: 1300, easing: 'ease-out' });
    a.onfinish = function () { h.remove(); };
  }

  // Ereignis aus dem Spiel: 'super', 'gut' oder 'daneben'.
  function ereignis(wert) {
    if (wert === 'daneben') {
      laune = Math.max(LAUNE_MIN, laune - 0.45);
    } else {
      streicheln();
      laune = Math.min(LAUNE_MAX, laune + (laune < 0 ? 0.8 : (wert === 'super' ? 0.55 : 0.5)));
      if (laune >= 1.0) herz();
      if (laune >= 1.6) setTimeout(herz, 120);
    }
    aktualisieren();
  }

  // Start einer Runde: erwartungsvoll, leicht froh.
  function neueRunde() { laune = 0.6; aktualisieren(); }
  function ruhe() { laune = 0; aktualisieren(); }

  // Ergebnis: Stimmung nach Trefferanteil (nie "sehr traurig").
  function ergebnis(anteil) {
    if (anteil >= 0.85) laune = 2;
    else if (anteil >= 0.65) laune = 1;
    else if (anteil >= 0.4) laune = 0;
    else laune = -1;
    aktualisieren();
    if (laune >= 1) { herz(); setTimeout(herz, 200); if (laune >= 1.6) setTimeout(herz, 400); }
  }

  return { init: init, wechseln: wechseln, ereignis: ereignis, neueRunde: neueRunde, ruhe: ruhe, ergebnis: ergebnis };
})();
