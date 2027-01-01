// Oberfläche von "Orca-Sprung": Pfeiltasten oder vier Pfeilknöpfe (Touch), Bildschleife, Start- und Ergebnisbild.
(function () {
  'use strict';
  const O = window.Orca, Bild = window.Bild, Ton = window.Ton;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=202701011427';
  const STUFE_KEY = 'kinderspiele.orca.stufe';
  const REKORD_KEY = 'kinderspiele.orca.rekord5.';   // neue Schlüssel, seit Schwung, Abwechslung und Punkte neu abgestimmt sind

  const TIER_KEY = 'kinderspiele.orca.tier';
  const AUFGABEN_KEY = 'kinderspiele.orca.aufgaben.';  // je Stufe: geschaffte Aufgaben

  const canvas = $('buehne'), c = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let st = null, bild = null, phase = 'start';         // start | spiel | ende
  let stufeId = lesen(STUFE_KEY);
  // Zwei Stufen, im Spiel Leicht und Schwer. Die früheren (leicht = Sehr leicht, schwer = Mittel) sind nur nicht mehr wählbar;
  // ihre Rekorde bleiben gespeichert, und wer eine davon gemerkt hat, landet auf Leicht.
  const WAHL = ['mittel', 'meister'];
  if (WAHL.indexOf(stufeId) < 0) stufeId = 'mittel';
  let tierId = lesen(TIER_KEY);
  if (!O.TIERE[tierId]) tierId = 'orca';
  const tasten = O.tasten();
  let letzte = 0, speicher = 0, endeIn = 0, hochkant = false;
  let schau = O.neu('leicht', 0, { tier: tierId });
  const schauBild = Bild.neu(schau);   // Meer hinter dem Startbild

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(k, w); } catch (e) { /* ignorieren */ } }
  const rekord = function (id) { return parseInt(lesen(REKORD_KEY + id), 10) || 0; };

  const A = window.Aufgaben;
  function aufgabenStand(id) { let s = null; try { s = JSON.parse(lesen(AUFGABEN_KEY + id)); } catch (e) { /* unlesbar: von vorn */ } return A.stand(s); }
  const aufgabenText = function (s) { return A.anzahl(s) + ' von ' + A.LISTE.length + ' Aufgaben' + (s.meister ? ' + ' + s.meister : ''); };

  function groesse() {
    const k = canvas.getBoundingClientRect();
    W = k.width; H = k.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }

  function anzeigen() {
    $('punkte').textContent = st.punkte;
    const s = Math.ceil(st.rest);
    $('zeit').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('serie').textContent = st.serie ? 'Serie ' + st.serie + ' · ×' + String(O.faktor(st)).replace('.', ',') : '';
  }

  // Die Aufgabe steht unter der Zeit. Grün: alles gelungen, jetzt nur noch richtig eintauchen.
  let gezeigt = null;
  function aufgabeZeigen() {
    const a = st.aufgabe, tafel = $('aufgabe');
    if (gezeigt !== a) {
      gezeigt = a;
      tafel.firstChild.textContent = a.nr + '. ' + a.text;
      tafel.lastChild.textContent = a.tipp;
    }
    tafel.classList.toggle('bereit', st.ort === 'luft' && st.luftZeit > 0.1 && A.erfuellt(a, st.jetzt, true));
    bild.oben = $('serie').getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
  }

  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: function () { allesLos(); },
    weiter: function () { allesLos(); letzte = 0; },
    zurueck: zumStart
  });

  function los() {
    Ton.wecken();
    st = O.neu(stufeId, Math.floor(Math.random() * 1000), { tier: tierId, aufgaben: aufgabenStand(stufeId) });
    gezeigt = null;
    bild = Bild.neu(st);
    allesLos(); speicher = 0; endeIn = 0;
    phase = 'spiel';
    $('start-schirm').hidden = true;
    $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = false;
    $('steuer').hidden = false;
    groesse();
    anzeigen(); aufgabeZeigen();
    pause.spielt(true);
  }

  function zumStart() {
    st = null; allesLos(); phase = 'start';
    pause.spielt(false);
    $('steuer').hidden = true;
    $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = true;
    $('start-schirm').hidden = false;
    stufenZeigen();
  }

  function fertig() {
    phase = 'ende';
    pause.spielt(false);
    if (!st.aufgabenZahl) A.nichtGeschafft(st.stand, st.aufgabe);
    merken(AUFGABEN_KEY + st.id, JSON.stringify(st.stand));
    $('e-aufgaben').textContent = (st.aufgabenZahl ? st.aufgabenZahl + (st.aufgabenZahl > 1 ? ' neue Aufgaben' : ' neue Aufgabe') + ' geschafft · ' : '') + aufgabenText(st.stand);
    const neuerRekord = st.punkte > rekord(st.id);
    if (neuerRekord) merken(REKORD_KEY + st.id, st.punkte);
    $('e-punkte').textContent = st.punkte;
    $('e-hoehe').textContent = st.hoechster.toFixed(1).replace('.', ',') + ' m';
    $('e-bestes').textContent = st.bestes ? st.bestes.name + ' +' + st.bestes.punkte : '–';
    $('e-rekord').textContent = neuerRekord ? 'Neuer Rekord!' : rekord(st.id) ? 'Rekord (' + st.stufe.name + '): ' + rekord(st.id) : 'noch kein Rekord';
    $('ergebnis-schirm').hidden = false;
    rekorde.fertig(st.id, st.punkte, tierId);
    $('leiste').hidden = true;
    allesLos(); $('steuer').hidden = true;
    Ton.ende();
  }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      Bild.ereignis(bild, st, e);
      if (e.art === 'absprung') Ton.absprung();
      else if (e.art === 'eintauchen') { if (e.note === 'perfekt') Ton.perfekt(); else if (e.sauber) Ton.eintauchen(); }
      else if (e.art === 'klatscher') Ton.klatscher();
      else if (e.art === 'ring' || e.art === 'nordlicht') Ton.ring();
      else if (e.art === 'lauf') Ton.lauf();
      else if (e.art === 'aufgabe') { Ton.aufgabe(); merken(AUFGABEN_KEY + st.id, JSON.stringify(st.stand)); }
      else if (e.art === 'punkte' && e.name !== 'Sauber!' && e.name !== 'Perfekt!' && e.name !== 'Ring' && e.name !== 'Hoher Ring' && e.name !== 'Nordlicht!' && e.name !== 'Schwanzlauf') Ton.kunststueck();
    }
  }

  // Pfeilknöpfe zeigen, was gerade gedrückt ist.
  function steuerZeigen() {
    pfeile.forEach(function (b) { b.classList.toggle('gedrueckt', tasten.haelt(b.dataset.pfeil)); });
  }

  function takt(jetzt) {
    const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000 || 0));
    letzte = jetzt;
    if (!hochkant && !document.hidden && !pause.steht()) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st) {
        speicher += dt;
        while (speicher >= O.DT) {
          speicher -= O.DT;
          Bild.merken(bild, st);
          O.schritt(st, tasten.lesen());               // nach dem Ende schwimmt er von selbst ruhig weiter
          ereignisse();
          if (st.ende && phase === 'spiel') { endeIn = 1.0; phase = 'aus'; }
          Bild.weiter(bild, st, O.DT);
        }
        Bild.zeichnen(c, W, H, st, bild, speicher / O.DT);
        steuerZeigen();
        if (phase === 'spiel') { anzeigen(); aufgabeZeigen(); }
        if (phase === 'aus') { endeIn -= dt; if (endeIn <= 0) fertig(); }
      } else {
        speicher = 0;
        schau.schwanz += dt * 6; schau.x += dt * 3; schau.y = -4 + Math.sin(jetzt / 900) * 0.6;
        Bild.merken(schauBild, schau);
        Bild.weiter(schauBild, schau, dt);
        Bild.zeichnen(c, W, H, schau, schauBild, 1);
      }
    }
    requestAnimationFrame(takt);
  }

  // ---------- Pfeilknöpfe (Touch) und Tasten (PC) ----------
  const pfeile = Array.prototype.slice.call(document.querySelectorAll('.pfeil'));
  const finger = new Map();                            // Berührungen, die gerade einen Pfeilknopf führen
  function allesLos() { tasten.alleLos(); finger.clear(); }
  function touchZeigen() { document.body.classList.add('touch'); }
  if ((window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) || navigator.maxTouchPoints > 0) touchZeigen();

  // Welcher Pfeilknopf liegt unter dem Finger? (auch beim Wischen von einem Knopf zum anderen)
  // bisher: der Knopf, den dieser Finger schon hält. Er bleibt es, bis der Finger deutlich weiter weg ist,
  // sonst löst ein leicht verrutschter Finger in der Luft ein Kunststück aus.
  function treffer(x, y, bisher) {
    let best = null, abstand = 1e9;
    pfeile.forEach(function (b) {
      const k = b.getBoundingClientRect(), dieser = b.dataset.pfeil === bisher, m = dieser ? 26 : 6;
      if (x < k.left - m || x > k.right + m || y < k.top - m || y > k.bottom + m) return;
      const d = Math.hypot(x - (k.left + k.right) / 2, y - (k.top + k.bottom) / 2) - (dieser ? 14 : 0);
      if (d < abstand) { abstand = d; best = b.dataset.pfeil; }
    });
    return best;
  }
  function loslassen(id) { finger.delete(id); tasten.loslassen('p' + id); }

  pfeile.forEach(function (b) {
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      Ton.wecken();
      if (e.pointerType !== 'mouse') touchZeigen();
      if (phase !== 'spiel' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const n = treffer(e.clientX, e.clientY) || b.dataset.pfeil;
      finger.set(e.pointerId, n);
      tasten.druecken('p' + e.pointerId, n);
      try { b.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
    });
    b.addEventListener('lostpointercapture', function (e) { loslassen(e.pointerId); });
  });
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); Ton.wecken(); });
  window.addEventListener('pointermove', function (e) {
    if (!finger.has(e.pointerId)) return;
    const n = treffer(e.clientX, e.clientY, finger.get(e.pointerId));
    finger.set(e.pointerId, n);
    tasten.druecken('p' + e.pointerId, n);
  }, true);
  // Loslassen zählt überall, egal wo der Finger gerade ist.
  window.addEventListener('pointerup', function (e) { loslassen(e.pointerId); }, true);
  window.addEventListener('pointercancel', function (e) { loslassen(e.pointerId); }, true);
  // Sicherheitsnetz: liegt kein Finger mehr auf dem Glas, ist nichts gedrückt.
  function keinFinger(e) { if (!e.touches || e.touches.length === 0) allesLos(); }
  document.addEventListener('touchend', keinFinger);
  document.addEventListener('touchcancel', keinFinger);

  // PC: Pfeiltasten steuern, Leertaste oder Eingabe startet, im Spiel ist die Leertaste Pause (js/pause.js), Esc geht eine Stufe zurück.
  const TASTEN = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'hoch', ArrowDown: 'runter', Left: 'links', Right: 'rechts', Up: 'hoch', Down: 'runter' };
  function aufgeben() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const pfeil = TASTEN[e.code] || TASTEN[e.key];
    if (pfeil) {                                        // nie die Seite scrollen
      e.preventDefault();
      if (phase === 'spiel') tasten.druecken('k:' + (e.code || e.key), pfeil);
      return;
    }
    if (e.code === 'Space' || e.key === ' ' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      aufgeben();
      if (phase === 'start' || phase === 'ende') los();
    } else if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'start') window.location.href = MENUE; else zumStart();
    }
  });
  window.addEventListener('keyup', function (e) {
    const pfeil = TASTEN[e.code] || TASTEN[e.key];
    if (pfeil) { e.preventDefault(); tasten.loslassen('k:' + (e.code || e.key)); }
    else if (e.code === 'Space' || e.key === ' ') e.preventDefault();
  });
  window.addEventListener('blur', allesLos);
  window.addEventListener('pagehide', allesLos);
  window.addEventListener('orientationchange', allesLos);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

  // ---------- Startbild ----------
  // Ein Tipp auf eine Stufe startet sofort. Die zuletzt gespielte ist umrandet.
  function stufenZeigen() {
    const wahl = $('stufe-wahl');
    wahl.textContent = '';
    WAHL.forEach(function (id) {
      const k = document.createElement('button');
      k.className = 'stufe-knopf' + (id === stufeId ? ' gewaehlt' : '');
      k.dataset.id = id;
      k.textContent = O.STUFEN[id].name;
      const klein = document.createElement('small');
      klein.textContent = rekord(id) ? 'Rekord ' + rekord(id) : 'noch kein Rekord';
      k.appendChild(klein);
      const auf = document.createElement('small');
      auf.textContent = aufgabenText(aufgabenStand(id));
      k.appendChild(auf);
      k.addEventListener('click', function () { stufeId = id; merken(STUFE_KEY, id); los(); });
      wahl.appendChild(k);
    });
  }

  // Tier wählen: nur merken und im Meer dahinter zeigen, gestartet wird mit der Stufe.
  function tiereZeigen() {
    const wahl = $('tier-wahl');
    wahl.textContent = '';
    Object.keys(O.TIERE).forEach(function (id) {
      const t = O.TIERE[id], k = document.createElement('button'), b = document.createElement('canvas'), n = document.createElement('span'), s = document.createElement('small');
      k.className = 'tier-knopf' + (id === tierId ? ' gewaehlt' : '');
      k.dataset.tier = id;
      k.setAttribute('aria-pressed', id === tierId);
      b.width = 320; b.height = 170;
      window.Figur.zeichnen(b.getContext('2d'), { figur: id, x: 155, y: 88, mass: 62, winkel: 0.1, rolle: 0, biegung: -0.15, phase: 1, schlag: 0.25, brust: 0 });
      n.textContent = t.name; s.textContent = t.kann;
      k.appendChild(b); k.appendChild(n); k.appendChild(s);
      k.addEventListener('click', function () {
        tierId = id; merken(TIER_KEY, id);
        const x = schau.x; schau = O.neu('leicht', 0, { tier: id }); schau.x = x;
        tiereZeigen();
      });
      wahl.appendChild(k);
    });
  }

  // Bestenliste mit Namen (js/rekorde.js). Das Tier steht dabei: Jedes springt anders, eine Herausforderung startet mit demselben.
  const rekorde = window.Rekorde.neu({
    spiel: 'orca', titel: 'Orca-Sprung', bereiche: WAHL.reduce(function (b, id) { b[id] = O.STUFEN[id].name; return b; }, {}),
    zusatz: Object.keys(O.TIERE).reduce(function (b, id) { b[id] = O.TIERE[id].name; return b; }, {}),
    text: function (w) { return w === 1 ? '1 Punkt' : w + ' Punkte'; }, min: 1, max: 999999,
    alt: function (id) { return rekord(id) ? [[rekord(id), '']] : []; },
    starten: function (id, tier) { stufeId = id; if (tier) { tierId = tier; tiereZeigen(); } los(); },
    da: function () { return phase === 'ende'; }
  });
  ['liste-knopf', 'e-liste-knopf'].forEach(function (k) { $(k).addEventListener('click', function () { rekorde.zeigen(stufeId); }); });

  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    $('quer-hinweis').hidden = !hochkant;
    allesLos();
    groesse();
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { allesLos(); letzte = 0; });

  stufenZeigen();
  tiereZeigen();
  formPruefen();
  requestAnimationFrame(takt);
  rekorde.bereit();
  // Nur für das Prüfwerkzeug: Zustand ansehen, nichts ändern.
  window.OrcaTest = { zustand: function () { return st; }, phase: function () { return phase; }, tasten: function () { return tasten.lesen(); }, sicht: function () { return Bild.sicht(bild, W, H); } };
})();
