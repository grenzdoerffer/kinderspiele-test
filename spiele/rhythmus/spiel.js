// Rhythmusspiel. Takt, Melodie und Bewertung hängen alle an der Audio-Uhr
// (audio.currentTime), nicht an Bildschirm-Bildern.
(function () {
  'use strict';

  const MENUE = '../../index.html?v=202612191920';
  const SPURFARBEN = ['#EE6C4D', '#F4B942', '#5BBF8A', '#6CB4EE'];
  const TASTEN_TEXT = ['D', 'F', 'J', 'K']; // nur zum Testen am PC
  const PUNKTE = { super: 100, gut: 60, daneben: 0 };
  const TEXTE = { super: 'Super!', gut: 'Gut', daneben: 'Daneben' };
  // Platz für den späteren Verzögerungsausgleich (Sekunden, positiv = später werten).
  const AUSGLEICH = 0;

  let lied = LIEDER[0];
  const stufe = STUFEN.normal;
  const N = stufe.spuren;
  let sek = 60 / (lied.tempo * stufe.tempoFaktor); // Sekunden pro Schlag
  const F = stufe.fenster;

  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('buehne');
  const g = canvas.getContext('2d');

  const SKRIPT_V = '?v=' + ((document.currentScript && document.currentScript.src.split('?v=')[1]) || '');
  // Klavier-Aufnahmen (Wurzelton als Halbtonzahl, C4 = 60). Zwischentöne per Tonhöhenverschiebung.
  const KLAVIER = { C3: 48, Ds3: 51, Fs3: 54, A3: 57, C4: 60, Ds4: 63, Fs4: 66, A4: 69, C5: 72 };
  let klavier = null;           // { halbton: AudioBuffer } sobald alles geladen ist, sonst null

  let audio = null, master = null;
  let hallEin = null;           // bleibt bestehen: Eingang des Halls
  let melBus = null, begBus = null, hallSendM = null, hallSendB = null; // pro Durchlauf neu
  let planer = null;            // Zeitgeber, der die Begleitung kurz vor Gebrauch einplant
  let begleitPlan = [], planNr = 0;
  let phase = 'start';          // start | spiel | ende
  let pausiert = false;
  let t0 = 0;                   // Audio-Zeit von Schlag 0
  let noten = [];
  let punkte = 0, serie = 0, besteSerie = 0;
  let anzahl = { super: 0, gut: 0, daneben: 0 };
  let feedback = { text: '', farbe: '#fff', zeit: -99 };
  let ringe = [];
  let endeZeit = 0;
  let anzeigePunkte = -1, anzeigeSerie = -1, anzeigeZaehler = '';
  let W = 0, H = 0;

  // ---------- Daten aufbereiten ----------
  const HALBTON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 10 };
  function halbtonNr(name) {
    return 60 + HALBTON[name[0]] + (parseInt(name.slice(1), 10) - 4) * 12;
  }
  function frequenz(name) {
    const halbton = HALBTON[name[0]] + (parseInt(name.slice(1), 10) - 4) * 12;
    return 261.63 * Math.pow(2, halbton / 12);
  }
  function notenBauen() {
    const karte = lied.zuordnung[N];
    let schlag = 0;
    const liste = [];
    lied.melodie.split(/\s+/).forEach(function (teil) {
      const p = teil.split(':');
      const q = p[1].split('@'); // "Länge" oder "Länge@Spur"
      const dauer = parseFloat(q[0]);
      const eigene = q.length > 1 ? parseInt(q[1], 10) : -1;
      const spur = (eigene >= 0 && eigene < N) ? eigene : karte[p[0]];
      liste.push({ ton: p[0], typ: 'tipp', schlag: schlag, dauer: dauer, spur: spur, ergebnis: null });
      schlag += dauer;
    });
    return liste;
  }

  // ---------- Tasten ----------
  const tastenFeld = $('tasten');
  const tasten = [];
  for (let i = 0; i < N; i++) {
    const b = document.createElement('button');
    b.className = 'taste';
    b.style.background = SPURFARBEN[i % SPURFARBEN.length];
    b.textContent = '';
    b.setAttribute('aria-label', 'Spur ' + (i + 1));
    tastenFeld.appendChild(b);
    tasten.push(b);
    (function (spur) {
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        b.classList.add('an');
        tipp(spur, e.timeStamp);
      });
      const aus = function () { b.classList.remove('an'); };
      b.addEventListener('pointerup', aus);
      b.addEventListener('pointercancel', aus);
      b.addEventListener('pointerleave', aus);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    })(i);
  }
  // Tastatur (nur zum Testen am PC)
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    const i = TASTEN_TEXT.indexOf(e.key.toUpperCase());
    if (i >= 0 && i < N) { tasten[i].classList.add('an'); tipp(i, e.timeStamp); }
  });
  window.addEventListener('keyup', function (e) {
    const i = TASTEN_TEXT.indexOf(e.key.toUpperCase());
    if (i >= 0 && i < N) tasten[i].classList.remove('an');
  });

  // ---------- Zeit ----------
  // Spielzeit = Audio-Uhr minus Ausgabeverzögerung, damit Bild und Gehörtes zusammenpassen.
  function spielzeit() {
    const lat = audio.outputLatency || audio.baseLatency || 0;
    return audio.currentTime - lat - AUSGLEICH;
  }

  // ---------- Ton ----------
  // Jeder Melodieton läuft über einen eigenen "Dämpfer": Bei "Daneben" wird nur dieser Ton leiser.
  // Einfacher Ersatzklang, falls die Klavieraufnahmen nicht geladen werden konnten.
  function ton(freq, start, dauer, lautstaerke, ziel) {
    const o = audio.createOscillator();
    const v = audio.createGain();
    const dp = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    v.gain.setValueAtTime(0.0001, start);
    v.gain.exponentialRampToValueAtTime(lautstaerke, start + 0.015);
    v.gain.setValueAtTime(lautstaerke, start + Math.max(dauer * 0.8, 0.02));
    v.gain.setTargetAtTime(0.0001, start + Math.max(dauer * 0.8, 0.02), 0.08);
    o.connect(v); v.connect(dp); dp.connect(ziel);
    o.start(start);
    o.stop(start + dauer + 0.8);
    return dp;
  }
  // Klavierton: nächste Aufnahme, per Wiedergabegeschwindigkeit auf die Tonhöhe gebracht.
  // Der Ton klingt so lange, wie die Note dauert, und klingt danach natürlich aus.
  // Die Aufnahmen beginnen wegen der MP3-Entschlüsselung etwa 10 bis 15 Millisekunden
  // verspätet; diese Stille wird übersprungen, damit der Anschlag genau auf der Zeit liegt.
  const MP3_VORLAUF = 0.010;
  function klavierTon(nr, start, dauer, lautstaerke, ziel) {
    if (!klavier) return ton(261.63 * Math.pow(2, (nr - 60) / 12), start, dauer, lautstaerke * 0.12, ziel);
    let wurzel = null, abstand = 99;
    Object.keys(klavier).forEach(function (k) {
      const a = Math.abs(klavier[k].nr - nr);
      if (a < abstand) { abstand = a; wurzel = klavier[k]; }
    });
    const q = audio.createBufferSource();
    q.buffer = wurzel.puffer;
    q.playbackRate.value = Math.pow(2, (nr - wurzel.nr) / 12);
    const v = audio.createGain();
    const dp = audio.createGain();
    const halten = Math.max(dauer, 0.12);
    v.gain.setValueAtTime(lautstaerke, start);
    v.gain.setValueAtTime(lautstaerke, start + halten);
    v.gain.setTargetAtTime(0, start + halten, 0.13);     // Abklingen wie nach dem Loslassen der Taste
    q.connect(v); v.connect(dp); dp.connect(ziel);
    q.start(start, MP3_VORLAUF * q.playbackRate.value);
    q.stop(start + halten + 1.3);
    return dp;
  }
  function klavierLaden() {
    const knopf = $('start-knopf');
    knopf.disabled = true;
    knopf.textContent = 'Lädt ...';
    const fertig = function () { knopf.disabled = false; knopf.textContent = 'Start'; };
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { fertig(); return; }
    // Hall einmalig bauen (Raumklang), so ist beim Start alles fertig.
    try {
      hallEin = audio.createGain();
      const faltung = audio.createConvolver();
      faltung.buffer = Begleitung.hallImpuls(audio);
      const hallAus = audio.createGain();
      hallAus.gain.value = 0.8;
      hallEin.connect(faltung); faltung.connect(hallAus); hallAus.connect(audio.destination);
    } catch (e) { hallEin = null; }
    const namen = Object.keys(KLAVIER);
    const limit = new Promise(function (_, nein) { setTimeout(function () { nein(new Error('zu langsam')); }, 20000); });
    const laden = Promise.all(namen.map(function (n) {
      return fetch('../../klang/klavier/' + n + '.mp3' + SKRIPT_V)
        .then(function (r) { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
        .then(function (b) {
          return new Promise(function (ja, nein) { audio.decodeAudioData(b, ja, nein); });
        });
    }));
    Promise.race([laden, limit]).then(function (puffer) {
      const k = {};
      namen.forEach(function (n, i) { k[n] = { nr: KLAVIER[n], puffer: puffer[i] }; });
      klavier = k;
      fertig();
    }, function () { klavier = null; fertig(); }); // Laden fehlgeschlagen: bisheriger Klang
  }
  function klick(start) {
    const o = audio.createOscillator();
    const v = audio.createGain();
    o.type = 'sine';
    o.frequency.value = 1000;
    v.gain.setValueAtTime(0.0001, start);
    v.gain.exponentialRampToValueAtTime(0.35, start + 0.005);
    v.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
    o.connect(v); v.connect(master);
    o.start(start); o.stop(start + 0.12);
  }

  // ---------- Ablauf ----------
  function starten() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if ($('start-knopf').disabled) return;
    // Erst nach dem Tipp freischalten (iOS) und warten, bis die Uhr wirklich läuft.
    const weiter = function () { los(); };
    const p = audio.resume();
    if (p && p.then) p.then(weiter, weiter); else weiter();
    $('start-schirm').hidden = true;
    $('ergebnis-schirm').hidden = true;
  }

  // Pro Durchlauf neue Lautstärke-Stufen: Melodie vorn, Begleitung leiser, beide mit etwas Hall.
  function busseBauen() {
    master = audio.createGain();
    master.gain.value = 0.5;
    master.connect(audio.destination);
    melBus = audio.createGain(); melBus.gain.value = 1; melBus.connect(master);
    begBus = audio.createGain(); begBus.gain.value = 0.22; begBus.connect(master);
    hallSendM = hallSendB = null;
    if (hallEin) {
      hallSendM = audio.createGain(); hallSendM.gain.value = 0.28; melBus.connect(hallSendM); hallSendM.connect(hallEin);
      hallSendB = audio.createGain(); hallSendB.gain.value = 0.35; begBus.connect(hallSendB); hallSendB.connect(hallEin);
    }
  }
  function busseAbbauen(ausblenden) {
    const alle = [master, melBus, begBus, hallSendM, hallSendB];
    if (ausblenden && master) {
      try { master.gain.setTargetAtTime(0, audio.currentTime, 0.25); } catch (e) {}
    } else if (master) {
      try { master.gain.setValueAtTime(0, audio.currentTime); } catch (e) {}
    }
    const trennen = function () { alle.forEach(function (n) { try { if (n) n.disconnect(); } catch (e) {} }); };
    if (ausblenden) setTimeout(trennen, 1500); else trennen();
    master = melBus = begBus = hallSendM = hallSendB = null;
  }

  // Begleitung nicht auf einmal, sondern kurz vor Gebrauch einplanen (Last bleibt klein).
  const VORAUS = 1.5;
  function begleitungPlanen() {
    if (!audio || !begBus) return;
    const bis = audio.currentTime + VORAUS;
    while (planNr < begleitPlan.length) {
      const e = begleitPlan[planNr];
      const t = t0 + e.s * sek;
      if (t > bis) break;
      planNr++;
      if (t < audio.currentTime) continue;
      Begleitung.spiele(audio, begBus, e, t, sek, klavierTon);
    }
    if (planNr >= begleitPlan.length) planerStoppen();
  }
  function planerStoppen() { if (planer) { clearInterval(planer); planer = null; } }

  function los() {
    planerStoppen();
    busseBauen();

    noten = notenBauen();
    punkte = 0; serie = 0; besteSerie = 0;
    anzahl = { super: 0, gut: 0, daneben: 0 };
    feedback.zeit = -99; ringe = [];
    Hund.neueRunde();

    t0 = audio.currentTime + 0.4 + lied.einzaehlen * sek;
    for (let k = 1; k <= lied.einzaehlen; k++) klick(t0 - k * sek);
    noten.forEach(function (n) {
      n.zeit = t0 + n.schlag * sek;
      // Der Ton dauert so lange wie die Note (Viertel, Halbe, Ganze) und klingt dann aus.
      n.daempfer = klavierTon(halbtonNr(n.ton), n.zeit, n.dauer * sek, 2.6, melBus);
    });
    begleitPlan = Begleitung.plan(lied);
    planNr = 0;
    if (begleitPlan.length) {
      begleitungPlanen();
      planer = setInterval(begleitungPlanen, 50);
    }
    const letzte = noten[noten.length - 1];
    endeZeit = letzte.zeit + letzte.dauer * sek + 1.6;

    phase = 'spiel';
    dimmen(true);
    pausiert = false;
    anzeigePunkte = anzeigeSerie = -1; anzeigeZaehler = '';
    pauseAktualisieren();
    requestAnimationFrame(zeichnen);
  }

  // Daneben oder verpasst: nur dieser Melodieton wird deutlich leiser, die Begleitung läuft weiter.
  function tonLeiser(n) {
    if (n.leiser || !n.daempfer) return;
    n.leiser = true;
    try { n.daempfer.gain.setTargetAtTime(0.12, audio.currentTime, 0.02); } catch (e) { /* ignorieren */ }
  }

  // Hintergrund nur im Spiel abdunkeln (über die ganze Breite, auch hinter dem Begleiter); Spurenbild löschen.
  function dimmen(an) {
    $('spiel').classList.toggle('laeuft', an);
    if (!an && g) g.clearRect(0, 0, W, H);
  }

  function beenden(zumMenue) {
    phase = 'start';
    dimmen(false);
    planerStoppen();
    busseAbbauen(false);
    if (audio && audio.state === 'suspended') audio.resume();
    pausiert = false;
    if (zumMenue) window.location.href = MENUE;
  }

  function ende() {
    phase = 'ende';
    dimmen(false);
    planerStoppen();
    busseAbbauen(true);
    const gesamt = noten.length;
    $('e-punkte').textContent = punkte;
    $('e-treffer').textContent = (anzahl.super + anzahl.gut) + ' von ' + gesamt;
    $('e-serie').textContent = besteSerie;
    $('ergebnis-schirm').hidden = false;
    Hund.ergebnis((anzahl.super + anzahl.gut) / gesamt);
  }

  // ---------- Treffer ----------
  function tipp(spur, ereigniszeit) {
    if (phase !== 'spiel' || pausiert) return;
    // Zeit zwischen Berührung und jetzt (Touch-Verzögerung) herausrechnen.
    let lag = (performance.now() - ereigniszeit) / 1000;
    if (!(lag >= 0 && lag < 0.15)) lag = 0;
    const t = spielzeit() - lag;

    // Zuerst die früheste noch offene Note, die im "gut"-Fenster liegt (wichtig, wenn zwei Noten
    // auf einer Spur nur 0,3 s auseinander liegen und jemand etwas spät tippt). Sonst die nächste.
    let beste = null, bestAbstand = 1e9, fruehe = null;
    for (let i = 0; i < noten.length; i++) {
      const n = noten[i];
      if (n.ergebnis || n.spur !== spur) continue;
      const a = Math.abs(t - n.zeit);
      if (a <= F.daneben && a < bestAbstand) { beste = n; bestAbstand = a; }
      if (a <= F.gut && (!fruehe || n.zeit < fruehe.zeit)) fruehe = n;
    }
    if (fruehe) { beste = fruehe; bestAbstand = Math.abs(t - fruehe.zeit); }
    if (!beste) return; // Tipp ohne Note in der Nähe zählt nicht
    if (bestAbstand <= F.super) bewerten(beste, 'super');
    else if (bestAbstand <= F.gut) bewerten(beste, 'gut');
    else bewerten(beste, 'daneben');
  }

  function bewerten(n, wert) {
    n.ergebnis = wert;
    anzahl[wert]++;
    Hund.ereignis(wert);
    if (wert === 'daneben') {
      tonLeiser(n);
      serie = 0;
      feedback = { text: TEXTE.daneben, farbe: '#d6dbe3', zeit: spielzeit() };
    } else {
      serie++;
      if (serie > besteSerie) besteSerie = serie;
      punkte += PUNKTE[wert] + Math.min(serie, 10) * 5;
      feedback = { text: TEXTE[wert], farbe: wert === 'super' ? '#FFE066' : '#ffffff', zeit: spielzeit() };
      ringe.push({ spur: n.spur, zeit: spielzeit() });
    }
  }

  // ---------- Pause bei Hochkant oder wenn die App im Hintergrund ist ----------
  function pauseAktualisieren() {
    const hoch = window.innerHeight > window.innerWidth;
    $('quer-hinweis').hidden = !hoch;
    const soll = hoch || document.hidden;
    if (phase === 'spiel' && audio) {
      if (soll && !pausiert) { pausiert = true; audio.suspend(); }
      else if (!soll && pausiert) { pausiert = false; audio.resume(); }
    }
  }
  window.addEventListener('resize', function () { groesse(); pauseAktualisieren(); });
  window.addEventListener('orientationchange', function () { setTimeout(function () { groesse(); pauseAktualisieren(); }, 200); });
  document.addEventListener('visibilitychange', pauseAktualisieren);

  // ---------- Zeichnen ----------
  function groesse() {
    const r = canvas.getBoundingClientRect();
    const d = window.devicePixelRatio || 1;
    W = r.width; H = r.height;
    canvas.width = Math.max(1, Math.round(W * d));
    canvas.height = Math.max(1, Math.round(H * d));
    g.setTransform(d, 0, 0, d, 0, 0);
    if (phase !== 'spiel') hintergrund(-99);
  }

  function rundRechteck(x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
  }

  function hintergrund(sz) {
    g.clearRect(0, 0, W, H);
    // Vor dem Start und im Ergebnis sieht man nur den Hintergrund des Lieds (ohne Spuren).
    if (phase !== 'spiel') return;
    const bahn = W / N;
    const linieY = H * 0.84;
    for (let i = 0; i < N; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)';
      g.fillRect(i * bahn, 0, bahn, H);
    }
    // Trefferlinie und Zielkreise
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(0, linieY - 2, W, 4);
    const h = Math.min(bahn * 0.3, 56);
    for (let i = 0; i < N; i++) {
      g.strokeStyle = SPURFARBEN[i % SPURFARBEN.length];
      g.lineWidth = 4;
      rundRechteck(i * bahn + bahn * 0.15, linieY - h / 2, bahn * 0.7, h, h / 2);
      g.stroke();
    }
  }

  function zeichnen() {
    if (phase !== 'spiel') return;
    requestAnimationFrame(zeichnen);
    if (!W) groesse();
    const sz = spielzeit();
    hintergrund(sz);

    const bahn = W / N;
    const linieY = H * 0.84;
    const h = Math.min(bahn * 0.3, 56);

    for (let i = 0; i < noten.length; i++) {
      const n = noten[i];
      // Verpasste Noten abrechnen
      // Wer bis "gut" nichts getippt hat, kann die Note nicht mehr treffen: Ton leiser (Wertung folgt später).
      if (!n.ergebnis && !n.leiser && sz > n.zeit + F.gut) tonLeiser(n);
      if (!n.ergebnis && sz > n.zeit + F.daneben) bewerten(n, 'daneben');
      if (n.ergebnis === 'super' || n.ergebnis === 'gut') continue;
      const y = linieY * (1 - (n.zeit - sz) / stufe.fallzeit);
      if (y < -h || y > H + h) continue;
      const x = n.spur * bahn + bahn * 0.15;
      rundRechteck(x, y - h / 2, bahn * 0.7, h, h / 2);
      g.fillStyle = n.ergebnis ? 'rgba(200,205,215,0.45)' : SPURFARBEN[n.spur % SPURFARBEN.length];
      g.fill();
      if (!n.ergebnis) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    }

    // Treffer-Ringe
    ringe = ringe.filter(function (r) { return sz - r.zeit < 0.35; });
    ringe.forEach(function (r) {
      const a = (sz - r.zeit) / 0.35;
      g.strokeStyle = 'rgba(255,255,255,' + (1 - a) + ')';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(r.spur * bahn + bahn / 2, linieY, h * (0.6 + a * 1.2), 0, Math.PI * 2);
      g.stroke();
    });

    // Rückmeldung
    const alter = sz - feedback.zeit;
    if (alter >= 0 && alter < 0.7) {
      g.globalAlpha = 1 - alter / 0.7;
      g.fillStyle = feedback.farbe;
      g.font = '800 ' + Math.round(Math.min(H * 0.14, 64)) + 'px -apple-system, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(feedback.text, W / 2, linieY - h * 1.6 - alter * 40);
      g.globalAlpha = 1;
    }

    // Einzählen
    let z = '';
    if (sz < 0) z = String(Math.min(lied.einzaehlen, Math.ceil(-sz / sek)));
    else if (sz < 0.5) z = 'Los!';
    if (z !== anzeigeZaehler) { $('zaehler').textContent = z; anzeigeZaehler = z; }

    if (punkte !== anzeigePunkte) { $('punkte').textContent = punkte; anzeigePunkte = punkte; }
    if (serie !== anzeigeSerie) { $('serie').textContent = serie >= 2 ? 'Serie: ' + serie : ''; anzeigeSerie = serie; }

    if (sz > endeZeit) ende();
  }

  // ---------- Knöpfe ----------
  $('start-knopf').addEventListener('click', starten);
  $('nochmal-knopf').addEventListener('click', starten);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });
  $('zurueck-knopf').addEventListener('click', function () { window.location.href = MENUE; });
  $('ende-knopf').addEventListener('click', function () { beenden(true); });

  // ---------- Lied wählen (Wahl bleibt auf dem Gerät) ----------
  const LIED_KEY = 'kinderspiele.rhythmus.lied';
  function liedWaehlen(id) {
    lied = LIEDER.filter(function (l) { return l.id === id; })[0] || LIEDER[0];
    sek = 60 / (lied.tempo * stufe.tempoFaktor);
    try { localStorage.setItem(LIED_KEY, lied.id); } catch (e) { /* ignorieren */ }
    Hintergruende.waehle(lied.hintergrund);
    Array.prototype.forEach.call($('lied-wahl').children, function (b) {
      b.classList.toggle('gewaehlt', b.dataset.id === lied.id);
    });
  }
  function liedAufbauen() {
    const wahl = $('lied-wahl');
    LIEDER.forEach(function (l) {
      const knopf = document.createElement('button');
      knopf.className = 'lied-knopf';
      knopf.dataset.id = l.id;
      knopf.textContent = l.name;
      knopf.addEventListener('click', function () { liedWaehlen(l.id); });
      wahl.appendChild(knopf);
    });
    let gespeichert = null;
    try { gespeichert = localStorage.getItem(LIED_KEY); } catch (e) { /* ignorieren */ }
    liedWaehlen(gespeichert);
  }

  // ---------- Begleiter wählen (Wahl bleibt auf dem Gerät) ----------
  const BG_KEY = 'kinderspiele.rhythmus.begleiter';
  const BG_V = '?v=' + ((document.currentScript && document.currentScript.src.split('?v=')[1]) || '');
  function begleiterGespeichert() {
    try { return localStorage.getItem(BG_KEY); } catch (e) { return null; }
  }
  function begleiterWaehlen(ordner) {
    Hund.wechseln(ordner);
    try { localStorage.setItem(BG_KEY, ordner); } catch (e) { /* ignorieren */ }
    Array.prototype.forEach.call($('begleiter-wahl').children, function (b) {
      b.classList.toggle('gewaehlt', b.dataset.ordner === ordner);
    });
  }
  function begleiterAufbauen() {
    const wahl = $('begleiter-wahl');
    BEGLEITER.forEach(function (b) {
      const knopf = document.createElement('button');
      knopf.className = 'begleiter-knopf';
      knopf.dataset.ordner = b.ordner;
      const img = document.createElement('img');
      img.alt = ''; img.draggable = false;
      let versuch = 0;
      img.onerror = function () { if (versuch++ === 0) img.src = '../../bilder/begleiter/' + b.ordner + '/normal.svg' + BG_V; };
      img.src = '../../bilder/begleiter/' + b.ordner + '/normal.png' + BG_V;
      const text = document.createElement('span');
      text.textContent = b.name;
      knopf.appendChild(img); knopf.appendChild(text);
      knopf.addEventListener('click', function () { begleiterWaehlen(b.ordner); });
      wahl.appendChild(knopf);
    });
    const g = begleiterGespeichert();
    const ordner = BEGLEITER.some(function (b) { return b.ordner === g; }) ? g : BEGLEITER[0].ordner;
    Hund.init(ordner);
    begleiterWaehlen(ordner);
  }
  Hintergruende.start($('grund'));
  liedAufbauen();
  begleiterAufbauen();
  // Nur für den Testautomaten am PC (Adresse mit ?test=1): liest Zeit und Noten, ändert nichts.
  if (/[?&]test=1/.test(window.location.search)) {
    window.__rhythmusTest = {
      zeit: function () { return spielzeit(); },
      noten: function () { return noten; },
      audio: function () { return audio; },
      melBus: function () { return melBus; },
      begBus: function () { return begBus; },
      master: function () { return master; },
      phase: function () { return phase; },
      lied: function () { return lied; },
      punkte: function () { return anzahl; }
    };
  }
  klavierLaden();
  groesse();
  pauseAktualisieren();
})();
