// Oberfläche vom Springreiten (Reitersicht): Auswahl, Knöpfe und Tasten, Bildschleife, Töne zum Galopp, Ergebnis.
// Regeln: logik.js, Parcours: kurse.js, Zeichnung: bild.js. Menüs und Pause für beide Sportarten: sport.js.
(function () {
  'use strict';
  const R = window.Ritt, D = window.Daten, Bild = window.RittBild, Ton = window.Ton, Sport = window.Sport;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=202701011427';
  const VOR = 'kinderspiele.pferdesport.';
  const MESSEN = /[?&]messen\b/.test(location.search);

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(k, w); } catch (e) { /* ignorieren */ } }
  const finde = function (liste, id) { return liste.filter(function (e) { return e.id === id; })[0] || liste[0]; };
  const wahl = {
    pferd: finde(D.PFERDE, lesen(VOR + 'pferd')), reiterin: finde(D.REITERINNEN, lesen(VOR + 'reiterin')),
    ort: finde(D.ORTE, lesen(VOR + 'ort')), stufe: finde(D.STUFEN, lesen(VOR + 'springen.stufe'))
  };
  // rekord4: ab 7.0 (Reitersicht); ältere Rekorde stammen von anderen Regeln und zählen nicht mehr
  const rekordKey = function () { return VOR + 'rekord4.springen.' + wahl.stufe.id; };
  function rekord() {
    try { const r = JSON.parse(lesen(rekordKey())); return r && typeof r.fehler === 'number' && typeof r.perfekt === 'number' ? r : null; } catch (e) { return null; }
  }
  const rekordText = function (r) { return 'Rekord: ' + r.fehler + ' Fehler, ' + r.perfekt + ' perfekt'; };

  let st = null, phase = 'start';                    // start | laden | spiel | aus | ende
  let angehalten = false, hochkant = false, letzte = 0, endeIn = 0, ladeNr = 0, bildNr = 0, letzterKurs = -1, geplant = -99;
  let spiegel = false;
  let messN = 0, messS = 0, messRuck = 0;

  function setze(id, text) { const e = $(id); if (e.textContent !== String(text)) e.textContent = text; }
  function meldung(text, art) {
    const m = $('meldung');
    m.className = ''; m.textContent = text;
    void m.offsetWidth;                              // Animation neu starten
    m.className = 'an ' + (art || '') + (text.length > 14 ? ' lang' : '');
  }
  function meldungWeg() { $('meldung').className = ''; $('meldung').textContent = ''; }

  // ---------- Ablauf ----------
  let ladebild = null;
  function los() {
    if (phase === 'laden') return;
    Ton.wecken();
    phase = 'laden'; st = null;
    const nr = ++ladeNr;
    $('lade-schirm').hidden = false; $('lade-schirm').classList.add('still');
    if (ladebild) ladebild.weg();
    const lb = ladebild = window.Ladebild.eibrot({ saetze: ['Die Hindernisse werden abgestaubt.', 'Das Pferd kaut noch zu Ende.', 'Hufe putzen, alle vier.', 'Die Stangen werden gerade gelegt.', 'Noch schnell eine Möhre.', 'Der Helm sitzt? Gut.'],
      ort: $('lade-schirm'), vor: $('lade-schirm').firstChild, anteil: Bild.anteil });
    Bild.laden(wahl.ort.id, { pferd: wahl.pferd.id, reiterin: wahl.reiterin.id }).then(function () {
      if (nr !== ladeNr) return;
      lb.weg(); $('lade-schirm').hidden = true;
      starten();
    }, function (e) {
      if (nr !== ladeNr) return;
      lb.weg(); $('lade-schirm').classList.remove('still');
      $('lade-text').textContent = e.message === 'kein WebGL' ? 'Das Springreiten läuft auf diesem Gerät leider nicht. Tippe auf „Zurück“.' : 'Die Bilder konnten nicht geladen werden. Tippe auf „Zurück“.';
    });
  }
  function starten() {
    const soll = window.PferdeListe.kurs(wahl.stufe.id);          // Herausforderung: genau derselbe Parcours
    let i;
    if (soll && window.Kurse[soll[0]]) i = soll[0]; else do { i = Math.floor(Math.random() * window.Kurse.length); } while (i === letzterKurs);
    letzterKurs = i;
    spiegel = soll ? soll[1] : Math.random() < 0.5;
    st = R.neu(window.Kurse[i], wahl.stufe.id, spiegel, Math.random);
    endeIn = 0; geplant = -99; bildNr = 0; messN = messS = messRuck = 0; angehalten = false;
    phase = 'spiel'; Sport.pause.spielt(true);
    Sport.zeigen(''); $('ergebnis-schirm').hidden = true;
    zuegelZeigen(true);
    Bild.groesse(); Bild.neu(st, { pferd: wahl.pferd.id, reiterin: wahl.reiterin.id });
    anzeigen(); plan();
    meldung('„Schneller“ halten zum Losreiten');
  }
  function zumStart() {
    st = null; phase = 'start'; ladeNr++; if (ladebild) ladebild.weg(); angehalten = false; Sport.pause.spielt(false);
    $('lade-schirm').hidden = true; $('ergebnis-schirm').hidden = true;
    zuegelZeigen(false); meldungWeg();
    Sport.zeigen('ort'); auswahlZeichnen();
  }
  function fertig() {
    phase = 'ende'; Sport.pause.spielt(false);
    const f = R.punkteZahl(st), erg = { fehler: f, perfekt: st.perfekt, zeit: Math.round(st.zeit * 10) / 10 }, alt = rekord(), neuer = R.besser(erg, alt);
    if (neuer) merken(rekordKey(), JSON.stringify(erg));
    const sterne = R.sterne(f), zeitfehler = f - 4 * st.abwurf - 4 * st.scheuen;
    $('e-sterne').innerHTML = [0, 1, 2].map(function (i) { return i < sterne ? '<span>★</span>' : '<span class="leer">★</span>'; }).join('');
    $('e-sterne').setAttribute('aria-label', sterne + ' von 3 Sternen');
    $('e-krone').hidden = !R.krone(st);
    $('e-titel').textContent = R.krone(st) ? 'Traumritt!' : sterne === 3 ? 'Fehlerfrei!' : sterne ? 'Gut geritten!' : 'Im Ziel!';
    $('e-fehler').textContent = f;
    $('e-zeit').textContent = Math.round(st.zeit) + ' s';
    $('e-perfekt').textContent = st.perfekt;
    const woher = [];
    if (st.abwurf) woher.push('Abwürfe: ' + st.abwurf);
    if (st.scheuen) woher.push('gescheut oder vorbei: ' + st.scheuen);
    if (zeitfehler) woher.push('zu langsam: ' + zeitfehler + (zeitfehler === 1 ? ' Punkt' : ' Punkte'));
    if (MESSEN) woher.push(Math.round(messN / messS) + ' Bilder pro Sekunde, ' + messRuck + ' Ruckler');
    $('e-woher').textContent = woher.join(', ');
    $('e-rekord').textContent = neuer ? 'Neuer Rekord!' : rekordText(alt);
    zuegelZeigen(false); meldungWeg();
    $('ergebnis-schirm').hidden = false;
    window.PferdeListe.springen(wahl.stufe.id, erg, 'k' + letzterKurs + (spiegel ? 's' : ''));
  }

  const FEHLT = { nochmal: 'Erst wegreiten, dann neu anreiten', 'zu langsam': 'Zu langsam! Neu anreiten' };
  function ereignisse() {
    st.ev.splice(0).forEach(function (e) {
      if (e.art === 'ab') Ton.absprung();
      else if (e.art === 'land') Ton.landung();
      else if (e.art === 'perfekt') { Ton.perfekt(); meldung('Perfekt!', 'perfekt'); }
      else if (e.art === 'gut') { Ton.gut(); meldung('Geschafft!'); }
      else if (e.art === 'abwurf') { Bild.ruettle(1); Ton.stange(); meldung(e.text, 'schlecht'); }
      else if (e.art === 'scheu') { Bild.ruettle(1); Ton.verweigert(); meldung(FEHLT[e.text] || 'Das Pferd scheut! Neu anreiten', 'schlecht'); }
      else if (e.art === 'falsch') { Bild.ruettle(0.6); Ton.verweigert(); meldung(st.nr < st.hs.length ? 'Jetzt kommt Sprung ' + (st.nr + 1) : 'Jetzt ins Ziel'); }
      else if (e.art === 'vorbei') { Ton.stange(); meldung('Vorbeigeritten! Neu anreiten', 'schlecht'); }
      else if (e.art === 'langsam') meldung('Zu langsam zum Springen');
      else if (e.art === 'richtung') meldung('Falsche Richtung');
      else if (e.art === 'ziel') { Ton.ziel(); meldung('Ziel!'); phase = 'aus'; endeIn = 1.5; loslassen(); }
    });
  }

  // Hufschläge und eine leise Melodie laufen genau im Galopp mit; auf "Leicht" zählen Töne die letzten Sprünge vor dem Hindernis.
  const AKKORDE = [[196, 247, 294], [165, 196, 247], [131, 165, 196], [147, 185, 220]];
  const MELODIE = [587, 494, 440, 494, 0, 587, 659, 587, 494, 392, 440, 0, 392, 440, 494, 440];
  function galoppTon() {
    if (st.luft || st.v < 0.6 || !st.rate) return;
    const b = Math.floor(st.phase + 0.02) + 1, wann = (b - st.phase) / st.rate, s = 1 / st.rate;
    if (wann > 0.07 || b === geplant) return;
    geplant = b;
    const t = Math.max(0, wann);
    if (st.v < 4) { Ton.schlag(t, 95, 0.21); Ton.schlag(t + s * 0.5, 88, 0.18); return; }
    Ton.schlag(t, 105, 0.35); Ton.schlag(t + s * 0.24, 92, 0.25); Ton.schlag(t + s * 0.44, 84, 0.3);
    const k = ((b % 16) + 16) % 16, ak = AKKORDE[Math.floor(k / 4)];
    Ton.note(t, ak[0] / 2, s * 1.4, 0.13);
    ak.forEach(function (f) { Ton.note(t + s / 2, f, s * 0.5, 0.02); });
    if (MELODIE[k]) Ton.note(t, MELODIE[k], s * 1.2, 0.035);
    const n = R.naechstes(st);
    if (st.stufe === 'leicht' && n && n.o === R.zielVon(st)) {
      const q = Math.round(n.rest / R.schritt(st.v) - (b - st.phase));
      if (q >= 1 && q <= 3) Ton.note(t, 880, 0.09, 0.14, 'square');
      if (q === 0) Ton.note(t, 1320, 0.16, 0.14, 'square');
    }
  }

  // ---------- Anzeige ----------
  function anzeigen() {
    const o = R.zielVon(st), q = R.naechstes(st), m = q && q.o === o && !st.luft && st.scheu <= 0 ? q : null;
    setze('nr', Math.min(st.nr + 1, st.hs.length)); setze('anzahl', st.hs.length);
    setze('fehler', R.punkteZahl(st));
    setze('zeit', Math.floor(st.los ? (st.aus ? st.zeit : st.t - st.t0) : 0)); setze('soll', st.soll);
    $('tempo-zeiger').style.left = (st.v / R.W.vmax * 100) + '%';
    setze('tempo-name', st.v < 0.3 ? 'steht' : st.v < 2.2 ? 'Schritt' : st.v < 4 ? 'Trab' : st.v < 7 ? 'Galopp' : 'schnell');
    const nah = !o.ziel && Math.hypot(o.x - st.x, o.y - st.y) < 17 && (m || st.luft);
    setze('sprung-knopf', nah ? (o.hoch ? 'Halten' : 'Tippen') : 'Sprung');
    $('sprung-knopf').classList.toggle('hoch', !!(nah && o.hoch));
    // Leicht: Galoppsprünge bis zum Absprung
    const z = m ? m.rest / R.schritt(st.v) : 99, an = st.stufe === 'leicht' && m && st.v > 4 && z <= 3.02 && z > -0.3 && !st.aus;
    $('zaehler').style.opacity = an ? 1 : 0;
    if (an) {
      const k = Math.ceil(z - 0.02);
      setze('zaehler-zahl', k > 0 ? k : 'Hopp');
      $('zaehler-zahl').classList.toggle('hopp', k <= 0);
      $('zaehler-ring').style.transform = 'scale(' + (1 + Math.max(0, z) * 0.4).toFixed(3) + ')';
    }
    // Pfeil am Rand, wenn der Weg außerhalb des Blicks liegt
    const P = st.weg.P, p = P[Math.min(P.length - 1, st.wegI + 12)], w = R.kurz(Math.atan2(p[0] - st.x, p[1] - st.y) - st.a);
    const zeig = !st.aus && !st.luft && st.scheu <= 0 && Math.abs(w) > 0.62;
    $('wohin').hidden = !zeig;
    if (zeig) { setze('wohin', w < 0 ? '◀' : '▶'); $('wohin').className = w < 0 ? 'links' : 'rechts'; }
  }
  const planBild = $('plan'), pc = planBild.getContext('2d');
  function plan() {                                  // kleiner Plan des Platzes
    const k = 300 / (R.PL[0] + 4), X = function (x) { return (x + 2) * k; }, Y = function (y) { return 200 - (y + 1) * k * 0.98; };
    pc.clearRect(0, 0, 300, 200); pc.fillStyle = 'rgba(20,36,58,.82)'; pc.fillRect(0, 0, 300, 200);
    pc.strokeStyle = '#6fb0ff'; pc.lineWidth = 4; pc.beginPath();
    st.weg.P.forEach(function (p, i) { if (i) pc.lineTo(X(p[0]), Y(p[1])); else pc.moveTo(X(p[0]), Y(p[1])); });
    pc.stroke();
    pc.font = '700 26px system-ui, sans-serif'; pc.textAlign = 'center'; pc.textBaseline = 'middle';
    st.hs.forEach(function (o) {
      const c = Math.cos(o.a) * 2.4, s = Math.sin(o.a) * 2.4, z = o === R.zielVon(st);
      pc.strokeStyle = pc.fillStyle = z ? '#ffd65a' : o.nr <= st.nr ? '#7d8b9a' : '#fff';
      pc.lineWidth = z ? 8 : 5; pc.beginPath(); pc.moveTo(X(o.x - c), Y(o.y + s)); pc.lineTo(X(o.x + c), Y(o.y - s)); pc.stroke();
      if (z) pc.fillText(o.nr, X(o.x + Math.sin(o.a) * 4), Y(o.y + Math.cos(o.a) * 4));
    });
    pc.save(); pc.translate(X(st.x), Y(st.y)); pc.rotate(st.a);
    pc.fillStyle = '#ff5a4a'; pc.strokeStyle = '#fff'; pc.lineWidth = 3;
    pc.beginPath(); pc.moveTo(0, -15); pc.lineTo(10, 11); pc.lineTo(-10, 11); pc.closePath(); pc.fill(); pc.stroke(); pc.restore();
  }

  function takt(jetzt) {
    const roh = Math.max(0, (jetzt - letzte) / 1000 || 0), dt = Math.min(0.1, roh);
    letzte = jetzt;
    if (st && !hochkant && !document.hidden && !angehalten && (phase === 'spiel' || phase === 'aus')) {
      if (MESSEN && roh < 1) { messN++; messS += roh; if (roh > 0.03) messRuck++; }
      R.weiter(st, dt);
      ereignisse(); galoppTon(); anzeigen();
      if (++bildNr % 3 === 0) plan();
      Bild.zeichne(jetzt / 1000, Math.min(0.05, dt));
      if (phase === 'aus') { endeIn -= dt; if (endeIn <= 0) fertig(); }
    }
    requestAnimationFrame(takt);
  }

  // ---------- Zügel: fünf Knöpfe, am PC Pfeiltasten und Eingabe ----------
  const KNOEPFE = { 'links-knopf': 'li', 'rechts-knopf': 're', 'gas-knopf': 'gas', 'brems-knopf': 'br', 'sprung-knopf': 'sp' };
  const TASTEN = { ArrowLeft: 'links-knopf', ArrowRight: 'rechts-knopf', ArrowUp: 'gas-knopf', ArrowDown: 'brems-knopf', Enter: 'sprung-knopf', NumpadEnter: 'sprung-knopf' };
  const halter = {};                                 // je Knopf alles, was ihn gerade hält (Finger, Taste)
  Object.keys(KNOEPFE).forEach(function (id) { halter[id] = new Set(); });
  function druecken(id, wer) {
    if (phase !== 'spiel' || hochkant || angehalten) return;
    const neu = !halter[id].size;
    halter[id].add(wer); $(id).classList.add('gedrueckt');
    if (!neu) return;
    if (id === 'sprung-knopf') { R.druck(st); ereignisse(); } else st.ein[KNOEPFE[id]] = 1;
  }
  function lassen(id, wer) {
    if (!halter[id].delete(wer) || halter[id].size) return;
    $(id).classList.remove('gedrueckt');
    if (!st) return;
    if (id === 'sprung-knopf') R.los(st); else st.ein[KNOEPFE[id]] = 0;
  }
  function loslassen() { Object.keys(halter).forEach(function (id) { Array.from(halter[id]).forEach(function (w) { lassen(id, w); }); }); }
  function zuegelZeigen(an) {
    if (!an) loslassen();
    $('leiste').hidden = $('zuegel').hidden = !an;
    if (!an) { $('wohin').hidden = true; $('zaehler').style.opacity = 0; }
  }
  Object.keys(KNOEPFE).forEach(function (id) {
    const knopf = $(id);
    knopf.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType !== 'mouse') document.body.classList.add('touch');
      Ton.wecken();
      try { knopf.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
      druecken(id, 'p' + e.pointerId);
    });
  });
  // Ansicht: aus dem Sattel oder schräg von hinten oben; bleibt gemerkt
  const A_KEY = VOR + 'springen.ansicht';
  function ansicht(a) { Bild.ansicht(a); merken(A_KEY, a); $('ansicht-knopf').textContent = a === 'hinten' ? 'Reitersicht' : 'Von hinten'; }
  ansicht(lesen(A_KEY) === 'sattel' ? 'sattel' : 'hinten');
  function ansichtWechseln() { if (phase === 'spiel' && !angehalten) ansicht(Bild.ansicht() === 'hinten' ? 'sattel' : 'hinten'); }
  $('ansicht-knopf').addEventListener('pointerdown', function (e) { e.preventDefault(); if (e.pointerType === 'mouse' && e.button !== 0) return; Ton.wecken(); ansichtWechseln(); });
  const zeigerAus = function (e) { Object.keys(halter).forEach(function (id) { lassen(id, 'p' + e.pointerId); }); };
  window.addEventListener('pointerup', zeigerAus, true);
  window.addEventListener('pointercancel', zeigerAus, true);
  // Sicherheitsnetz: liegt kein Finger mehr auf dem Glas, ist nichts gedrückt.
  function keinFinger(e) { if (!e.touches || e.touches.length === 0) loslassen(); }
  document.addEventListener('touchend', keinFinger);
  document.addEventListener('touchcancel', keinFinger);
  $('buehne').addEventListener('pointerdown', function (e) { e.preventDefault(); Ton.wecken(); });

  window.addEventListener('keydown', function (e) {
    if (Sport.rennen() || e.ctrlKey || e.metaKey || e.altKey) return;
    const taste = e.code || e.key;
    if (TASTEN[taste] || taste === 'Space') {        // im Ritt gehört die Leertaste der Pause
      if (phase === 'spiel') {
        e.preventDefault();
        if (!e.repeat && TASTEN[taste]) { Ton.wecken(); druecken(TASTEN[taste], 'k' + taste); }
      } else if ((taste === 'Space' || taste === 'Enter') && (phase === 'ende' || (phase === 'start' && (Sport.seite() === 'haupt' || Sport.seite() === 'ort')))) {
        e.preventDefault();
        if (e.repeat) return;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        if (phase === 'start' && Sport.seite() === 'haupt') Sport.zeigen('ort'); else los();
      }
    } else if (taste === 'KeyA' && phase === 'spiel') {
      e.preventDefault(); if (!e.repeat) ansichtWechseln();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase !== 'start') zumStart(); else if (Sport.seite() === 'wahl') Sport.zeigen('ort'); else if (Sport.seite() === 'ort') Sport.zeigen('haupt'); else window.location.href = MENUE;
    }
  });
  window.addEventListener('keyup', function (e) { const t = e.code || e.key; if (TASTEN[t]) lassen(TASTEN[t], 'k' + t); });
  Sport.pauseFuer('springen', {
    anhalten: function () { loslassen(); angehalten = true; },
    weiter: function () { angehalten = false; letzte = performance.now(); },
    zurueck: zumStart,
    darfWeiter: function () { return !hochkant; }
  });
  window.addEventListener('blur', loslassen);
  window.addEventListener('pagehide', loslassen);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // Wischen nur in einem Menü, das nicht ganz auf den Bildschirm passt; im Ritt bleibt die Seite fest.
  function wischbar(el) {
    for (; el && el.nodeType === 1; el = el.parentNode) {
      if (el.classList.contains('schirm')) return el.scrollHeight > el.clientHeight + 1;
    }
    return false;
  }
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 || !wischbar(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });

  // ---------- Startbild und Auswahl ----------
  const vorschauUrl = function (pferd, reiterin) { return 'bilder/vorschau-' + pferd.bild + '-' + reiterin.bild + '.webp?v=202701011427'; };
  const ortUrl = function (ort) { return 'bilder/ritt-' + (ort.karte || 'fern_' + ort.id) + '.webp?v=202701011427'; };
  function auswahlBauen(feld, liste, art) {
    liste.forEach(function (eintrag) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'figur ' + art; b.dataset.id = eintrag.id; b.dataset.art = art;
      const r = document.createElement('div'); r.className = 'rahmen';
      const bild = document.createElement('img'); bild.alt = ''; bild.draggable = false;
      r.appendChild(bild); b.appendChild(r);
      const s = document.createElement('span'); s.textContent = eintrag.name; b.appendChild(s);
      b.addEventListener('click', function () { Ton.wecken(); wahl[art] = eintrag; merken(VOR + art, eintrag.id); auswahlZeichnen(); });
      feld.appendChild(b);
    });
  }
  function setzen(bild, url) { if (bild.getAttribute('src') !== url) bild.setAttribute('src', url); }
  function markieren(b, an) { b.classList.toggle('gewaehlt', an); b.setAttribute('aria-pressed', an ? 'true' : 'false'); }
  // Jedes Pferd mit der gewählten Reiterin, jede Reiterin als Brustbild auf dem gewählten Pferd.
  function auswahlZeichnen() {
    setzen($('haupt-springen'), vorschauUrl(wahl.pferd, wahl.reiterin));
    $('sport-springen').style.backgroundImage = 'url(' + ortUrl(wahl.ort) + ')';
    if (Sport.art() !== 'springen' || Sport.seite() !== 'wahl') return;       // Auswahlbilder erst laden, wenn sie zu sehen sind
    Array.prototype.forEach.call(document.querySelectorAll('.figur'), function (b) {
      const art = b.dataset.art, id = b.dataset.id;
      markieren(b, wahl[art].id === id);
      setzen(b.querySelector('img'), art === 'pferd' ? vorschauUrl(finde(D.PFERDE, id), wahl.reiterin) : vorschauUrl(wahl.pferd, finde(D.REITERINNEN, id)));
    });
    setzen($('vorschau'), vorschauUrl(wahl.pferd, wahl.reiterin));
  }
  if ((window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) || navigator.maxTouchPoints > 0) document.body.classList.add('touch');

  Sport.menue('springen', {
    titel: 'Springreiten', stufen: D.STUFEN,
    orte: D.ORTE.map(function (o) { return { id: o.id, name: o.name, zusatz: o.vorbild, url: ortUrl(o) }; }),
    ort: function () { return wahl.ort.id; }, stufe: function () { return wahl.stufe.id; },
    waehleOrt: function (id) { wahl.ort = finde(D.ORTE, id); merken(VOR + 'ort', id); auswahlZeichnen(); },
    waehleStufe: function (id) { wahl.stufe = finde(D.STUFEN, id); merken(VOR + 'springen.stufe', id); },
    rekord: function () { const r = rekord(); return r ? rekordText(r) : 'noch kein Rekord'; },
    tipp: function () {
      return D.STUFEN.some(function (s) { return !!lesen(VOR + 'rekord4.springen.' + s.id); }) ? '' : 'Folge den blauen Pfeilen am Boden. Reite im Galopp gerade an und drücke am goldenen Strich „Sprung“, sonst scheut das Pferd. ';
    },
    tasten: 'Pfeiltasten lenken und ändern das Tempo, Enter springt, Leertaste macht Pause.',
    los: los
  });
  $('wahl-zurueck').addEventListener('click', function () { Sport.zeigen('ort'); });
  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('lade-knopf').addEventListener('click', zumStart);
  $('aussehen-knopf').addEventListener('click', auswahlZeichnen);           // nach sport.js, die Seite ist dann schon offen
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    loslassen();
    $('quer-hinweis').hidden = !hochkant;
    if (phase === 'start') auswahlZeichnen();
    else if (st && !hochkant) { Bild.groesse(); Bild.zeichne(letzte / 1000, 0); }
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { loslassen(); letzte = 0; if (document.hidden) Sport.pause.anhalten(); });

  Sport.beiWechsel(function (art) { if (art === 'springen') auswahlZeichnen(); else Bild.freigeben(); });
  auswahlBauen($('wahl-pferd'), D.PFERDE, 'pferd');
  auswahlBauen($('wahl-reiterin'), D.REITERINNEN, 'reiterin');
  formPruefen();
  requestAnimationFrame(takt);
  // Nur für das Prüfwerkzeug: Zustand ansehen.
  window.PferdTest = { fertig: fertig, zustand: function () { return st; }, phase: function () { return phase; }, wahl: function () { return { pferd: wahl.pferd.id, reiterin: wahl.reiterin.id, ort: wahl.ort.id, stufe: wahl.stufe.id }; } };
})();
