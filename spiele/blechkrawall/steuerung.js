// Eingabe. Bei jedem Berührungs-Ereignis wird neu aus ALLEN Fingern auf dem Glas berechnet, was gedrückt
// ist. So bleibt nichts hängen (Loslassen außerhalb, Abbruch, App-Wechsel).
// Links liegt ein Steuerkreuz: Der Daumen bleibt liegen, es zählt nur die Richtung von der Mitte zum Finger. Wer das Kreuz
// einmal berührt hat, steuert weiter, auch wenn er darüber hinausrutscht. Schräg nach oben ist Springen und Laufen zugleich.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const NAMEN = ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt', 'spezial'];
  const TASTEN = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'hoch', ArrowDown: 'runter',
    ControlLeft: 'schlag', ControlRight: 'schlag', AltLeft: 'tritt', AltRight: 'tritt', Space: 'spezial', KeyA: 'schlag', KeyS: 'tritt', KeyD: 'spezial', KeyF: 'schlag', KeyG: 'tritt' };

  const gehalten = { links: false, rechts: false, hoch: false, runter: false };
  const taste = {}, verbraucht = {}, finger = {}, knoepfe = {};
  let strgSeit = -1, drueck = [], aktivSeit = {}, maus = null, feld = null, kreuz = null, daumen = null, an = false;

  const eingabe = { links: false, rechts: false, hoch: false, runter: false, drueck: drueck };

  // ---------- Steuerkreuz ----------
  const RAND = 26;                          // so weit neben dem Kreuz greift der Daumen noch
  let kreuzFinger = null, richtung = [];    // welcher Finger steuert, und wohin gerade
  function aufKreuz(x, y) {
    const r = kreuz.getBoundingClientRect();
    return x >= r.left - RAND && x <= r.right + RAND && y >= r.top - RAND && y <= r.bottom + RAND;
  }
  // Wohin zeigt der Daumen? In der Mitte: nirgends. Die Grenzen geben etwas nach, damit an ihnen nichts flackert.
  function wohin(x, y) {
    const r = kreuz.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), war = n => richtung.includes(n);
    const seite = dx < 0 ? 'links' : 'rechts';
    if (Math.hypot(dx, dy) < r.width * 0.12) return [];
    const grad = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;     // 0 = waagerecht, 90 = senkrecht
    if (dy > 0) return grad > (war('runter') ? 39 : 51) ? ['runter'] : [seite];
    if (grad < (war('hoch') ? 26 : 34)) return [seite];
    return grad > (war(seite) ? 68 : 62) ? ['hoch'] : ['hoch', seite];
  }
  function zeigeDaumen(p) {
    const r = kreuz.getBoundingClientRect();
    daumen.hidden = !p;
    if (!p) return;
    const dx = p.x - (r.left + r.width / 2), dy = p.y - (r.top + r.height / 2), weit = Math.hypot(dx, dy), k = Math.min(1, r.width * 0.36 / (weit || 1));
    daumen.style.transform = 'translate(' + (dx * k).toFixed(1) + 'px,' + (dy * k).toFixed(1) + 'px)';
  }

  // Welcher Knopf rechts liegt unter diesem Punkt? (mit etwas Rand, damit nichts in Lücken fällt)
  function unter(x, y) {
    let best = null, bd = 1e9;
    for (const n of ['schlag', 'tritt', 'spezial']) {
      const r = knoepfe[n].getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d <= 14 && d < bd) { best = n; bd = d; }
    }
    return best ? [best] : [];
  }

  function neu() {
    const jetzt = {};
    const punkte = Object.assign({}, finger, maus ? { maus: maus } : null);
    if (!(kreuzFinger in punkte)) { kreuzFinger = null; richtung = []; }
    for (const id in punkte) {
      const p = punkte[id];
      if (kreuzFinger === null && aufKreuz(p.x, p.y)) kreuzFinger = id;
      if (id === kreuzFinger) richtung = wohin(p.x, p.y);
      for (const n of id === kreuzFinger ? richtung : unter(p.x, p.y)) jetzt[n] = true;
    }
    zeigeDaumen(punkte[kreuzFinger]);
    for (const k in taste) if (taste[k]) jetzt[TASTEN[k]] = true;
    for (const n of NAMEN) {
      if (jetzt[n] && !aktivSeit[n]) {
        if (n === 'schlag' || n === 'tritt' || n === 'spezial') drueck.push(n);
        if (n === 'hoch') drueck.push('sprung');
      }
      aktivSeit[n] = !!jetzt[n];
      if (n in gehalten) eingabe[n] = gehalten[n] = !!jetzt[n];
      knoepfe[n].classList.toggle('an', !!jetzt[n]);
    }
  }

  function loslassen() {
    for (const k in finger) delete finger[k];
    for (const k in taste) delete taste[k];
    maus = null; kreuzFinger = null; richtung = []; drueck.length = 0;
    if (daumen) daumen.hidden = true;
    for (const n of NAMEN) { aktivSeit[n] = false; if (n in gehalten) eingabe[n] = gehalten[n] = false; if (knoepfe[n]) knoepfe[n].classList.remove('an'); }
  }

  function beruehrung(ev) {
    if (!an) return;
    for (const k in finger) delete finger[k];
    for (let i = 0; i < ev.touches.length; i++) {
      const t = ev.touches[i];
      finger[t.identifier] = { x: t.clientX, y: t.clientY };
    }
    // Zurück und Überspringen behalten ihr normales Antippen
    if (ev.cancelable && !(ev.target.closest && ev.target.closest('.tipp'))) ev.preventDefault();
    neu();
  }

  function init(wurzelElement) {
    feld = wurzelElement;
    kreuz = feld.querySelector('#pfeile'); daumen = feld.querySelector('#daumen');
    for (const n of NAMEN) knoepfe[n] = feld.querySelector('[data-knopf="' + n + '"]');
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) feld.addEventListener(t, beruehrung, { passive: false });
    feld.addEventListener('mousedown', e => { if (an && !e.target.closest('.tipp') && e.button === 0) { maus = { x: e.clientX, y: e.clientY }; neu(); } });
    wurzel.addEventListener('mousemove', e => { if (an && maus) { maus = { x: e.clientX, y: e.clientY }; neu(); } });
    wurzel.addEventListener('mouseup', () => { if (an && maus) { maus = null; neu(); } });
    wurzel.addEventListener('keydown', e => {
      // Im Vollbild gehört auch die Windows-Taste dem Spiel: Sie tut nichts und stört die anderen Tasten nicht
      const gesperrt = !!BK.Vollbild && BK.Vollbild.gesperrt();
      if (an && gesperrt && (e.key === 'Meta' || e.key === 'ContextMenu')) { e.preventDefault(); return; }
      if (!an || !(e.code in TASTEN) || (e.metaKey && !gesperrt)) return;
      e.preventDefault();                   // auch mit Strg oder Alt: sonst blättert Alt+Pfeil die Seite, Strg+S speichert sie
      if (e.repeat) return;
      // AltGr meldet Windows als Strg und Alt im selben Augenblick: Das ist nur ein Tritt.
      if (e.code === 'AltRight' && taste.ControlLeft && e.timeStamp - strgSeit < 5) {
        delete taste.ControlLeft; aktivSeit.schlag = false;
        const i = drueck.lastIndexOf('schlag');
        if (i >= 0) drueck.splice(i, 1);
      }
      if (e.code === 'ControlLeft') strgSeit = e.timeStamp;
      taste[e.code] = verbraucht[e.code] = true; neu();
    });
    wurzel.addEventListener('keyup', e => {
      // Alt allein öffnet beim Loslassen das Menü des Browsers, die Leertaste drückt einen angewählten Knopf
      if (verbraucht[e.code] || e.key === 'Alt') e.preventDefault();
      delete verbraucht[e.code];
      if (an && taste[e.code]) { delete taste[e.code]; neu(); }
    });
    for (const t of ['blur', 'pagehide', 'orientationchange', 'resize']) wurzel.addEventListener(t, loslassen);
    document.addEventListener('visibilitychange', loslassen);
    for (const t of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick', 'selectstart']) feld.addEventListener(t, e => e.preventDefault());
  }

  BK.Steuerung = {
    init: init, eingabe: eingabe, loslassen: loslassen,
    start: () => { loslassen(); an = true; }, stopp: () => { loslassen(); an = false; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
