// Gemeinsame Pause für alle Spiele: Taste neben "Zurück", Pausenbild, Leertaste am PC. Aussehen: css/pause.css.
//
//   const pause = window.Pause.neu({
//     nach: $('ende-knopf'),       // "Zurück" des laufenden Spiels; die Taste kommt direkt dahinter und erbt die Farben
//     anhalten: () => {...},       // Spiel, Zeit und Musik anhalten, alle Finger und Tasten loslassen
//     weiter: () => {...},         // alles weiterlaufen lassen (Zeit der Pause nicht nachholen)
//     zurueck: () => {...},        // dasselbe wie "Zurück" im laufenden Spiel
//     darfWeiter: () => true,      // wahlweise: false hält das Pausenbild fest (z. B. Handy hochkant)
//     vorzaehlen: 3,               // wahlweise: vor dem Weiterspielen 3, 2, 1 (für Spiele im Takt)
//     taste: { code: 'KeyP', text: 'oder Taste P' }   // wahlweise: andere Taste statt der Leertaste; sie gilt dann auch,
//                                  // während Strg oder Alt gehalten wird (für Spiele, die diese Tasten selbst benutzen)
//   });
//   pause.spielt(true)    beim Spielbeginn: Taste zeigen, Leertaste gilt
//   pause.spielt(false)   bei Ergebnis, "Zurück", Startbild: Taste und Pausenbild weg (ruft weder weiter noch zurueck)
//   pause.anhalten()      von selbst anhalten, z. B. wenn die App in den Hintergrund geht
//   pause.steht()         true, solange angehalten ist (auch beim Vorzählen)
//
// Die Leertaste gehört nur im laufenden Spiel der Pause; auf Start- und Ergebnisbildern bekommt sie das Spiel.
// Während der Pause kommen keine Tasten im Spiel an; Esc ist dort "Zurück". Loslassen (keyup) kommt immer an.
// Feste Kennungen: pause-knopf, pause, pause-text, pause-weiter, pause-zurueck.
(function () {
  'use strict';
  const ZAHL_MS = 700;

  function neu(o) {
    let lage = 'aus';                 // aus | spielt | steht | zaehlt
    let uhr = null, leer = false;
    const mach = (art, id, klasse, text) => {
      const e = document.createElement(art);
      e.id = id; e.className = klasse;
      if (art === 'button') e.type = 'button';
      if (text) e.textContent = text;
      return e;
    };
    const knopf = mach('button', 'pause-knopf', 'pause-knopf');
    knopf.setAttribute('aria-label', 'Pause');
    const schirm = mach('div', 'pause', 'pause-schirm');
    const zurueck = mach('button', 'pause-zurueck', 'zurueck-knopf', 'Zurück');
    const text = mach('p', 'pause-text', 'pause-text', 'Pause');
    const weiterKnopf = mach('button', 'pause-weiter', 'pause-weiter', 'Weiter');
    const taste = mach('p', 'pause-taste', 'pause-taste', o.taste ? o.taste.text : 'oder Leertaste');
    [zurueck, text, weiterKnopf, taste].forEach(e => schirm.appendChild(e));
    knopf.hidden = schirm.hidden = true;
    o.nach.parentNode.insertBefore(knopf, o.nach.nextSibling);
    document.body.appendChild(schirm);
    const stil = getComputedStyle(o.nach);
    ['--zk-grund', '--zk-farbe', '--zk-rand', '--zk-schatten'].forEach(n => {
      const w = stil.getPropertyValue(n);
      if (w) { knopf.style.setProperty(n, w); zurueck.style.setProperty(n, w); }
    });

    function setze(neueLage) {
      clearInterval(uhr); uhr = null;
      lage = neueLage;
      knopf.hidden = lage === 'aus';
      schirm.hidden = lage !== 'steht' && lage !== 'zaehlt';
      weiterKnopf.hidden = taste.hidden = lage === 'zaehlt';
      text.classList.toggle('zahl', lage === 'zaehlt');
      if (lage !== 'zaehlt') text.textContent = 'Pause';
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    function anhalten() {
      if (lage === 'zaehlt') return setze('steht');      // das Spiel steht noch
      if (lage !== 'spielt') return;
      setze('steht');
      o.anhalten();
    }
    function weiter() {
      if (lage !== 'steht' || (o.darfWeiter && !o.darfWeiter())) return;
      if (!o.vorzaehlen) { setze('spielt'); return o.weiter(); }
      let n = o.vorzaehlen;
      setze('zaehlt');
      text.textContent = n;
      uhr = setInterval(() => {
        if (--n > 0) { text.textContent = n; return; }
        if (o.darfWeiter && !o.darfWeiter()) return setze('steht');
        setze('spielt');
        o.weiter();
      }, ZAHL_MS);
    }

    // Schon beim Berühren: So klappt es auch, wenn ein anderer Finger noch eine Spieltaste hält.
    knopf.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      anhalten();
    });
    knopf.addEventListener('click', anhalten);            // Tastatur und Bedienhilfen
    weiterKnopf.addEventListener('click', weiter);
    zurueck.addEventListener('click', () => { if (lage === 'steht' || lage === 'zaehlt') { setze('aus'); o.zurueck(); } });

    const istLeer = e => o.taste ? e.code === o.taste.code : e.code === 'Space' || e.key === ' ';
    const weg = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    window.addEventListener('keydown', e => {
      if (e.defaultPrevented) return;                     // hat das Spiel schon verbraucht (z. B. zum Starten)
      if (lage === 'aus' || e.metaKey || (!o.taste && (e.ctrlKey || e.altKey))) return;
      if (istLeer(e)) {
        weg(e); leer = true;
        if (e.repeat) return;
        if (lage === 'steht') weiter(); else anhalten();
      } else if (lage !== 'spielt') {
        if (e.key === 'Escape') { weg(e); if (!e.repeat) zurueck.click(); }
        else if (e.key !== 'Tab' && e.key !== 'Enter') {
          if (o.taste && e.key === 'Alt') e.preventDefault();     // sonst springt die Tastatur ins Menü des Browsers
          e.stopImmediatePropagation();
        }
      }
    }, true);
    // Auch das Loslassen abfangen, sonst drückt die Leertaste einen angewählten Knopf
    window.addEventListener('keyup', e => { if (leer && istLeer(e)) { leer = false; weg(e); } }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden && lage === 'zaehlt') setze('steht'); });

    return {
      spielt: an => setze(an ? 'spielt' : 'aus'),
      anhalten: anhalten, weiter: weiter,
      steht: () => lage === 'steht' || lage === 'zaehlt'
    };
  }

  window.Pause = { neu: neu };
})();
