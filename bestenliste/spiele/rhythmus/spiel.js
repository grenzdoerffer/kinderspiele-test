// Rhythmusspiel. Takt, Melodie und Bewertung hängen alle an der Audio-Uhr
// (audio.currentTime), nicht an Bildschirm-Bildern.
(function () {
  'use strict';

  const MENUE = '../../index.html?v=202701011427';
  const SPURFARBEN = ['#EE6C4D', '#F4B942', '#5BBF8A', '#6CB4EE', '#9B5DE5']; // orange, gelb, grün, blau, violett
  // Tasten am PC (nur zum Testen) stehen je Stufe in lieder.js (stufe.tasten).
  const PUNKTE = { super: 2, gut: 1, daneben: 0 };   // je Note, kein Serienbonus
  const TEXTE = { super: 'Super!', gut: 'Gut', daneben: 'Daneben' };
  // Platz für den späteren Verzögerungsausgleich (Sekunden, positiv = später werten).
  const AUSGLEICH = 0;

  let lied = LIEDER[0];
  // Die Stufe wählt Spurenzahl, Tempo und Trefferfenster. Ihr interner Name (z. B. 'leicht')
  // hängt an den Rekorden und darf sich nicht mehr ändern.
  const STUFE_KEY = 'kinderspiele.rhythmus.stufe';
  let STUFE_ID = 'leicht';
  let stufe = STUFEN[STUFE_ID];
  // Strophen: Melodie und Begleitung laufen so oft hintereinander (1 bis 4). Im Spiel immer eine;
  // mehr stellt nur der Testautomat ein (Adresse mit ?test=1).
  const STROPHEN_KEY = 'kinderspiele.rhythmus.strophen';
  let strophen = 1;
  if (/[?&]test=1/.test(window.location.search)) strophen = Math.min(4, Math.max(1, +localStorage.getItem(STROPHEN_KEY) || 1));
  let strophenSchlaege = 0; // Länge einer Strophe in Schlägen
  // Tempo: Nur im Klaviertraining wählbar (TEMPI in lieder.js), die Wahl bleibt auf dem Gerät.
  // Alle anderen Lieder laufen immer 'normal'.
  const TEMPO_KEY = 'kinderspiele.rhythmus.tempo', UEBEN = 'klavier', TEMPO_WAHL = ['langsam', 'mittel', 'normal'];
  let tempoWunsch = 'normal', tempoId = 'normal';
  try { if (TEMPO_WAHL.indexOf(localStorage.getItem(TEMPO_KEY)) >= 0) tempoWunsch = localStorage.getItem(TEMPO_KEY); } catch (e) { /* ignorieren */ }
  // Andere Tempi haben eigene Rekorde; "Normal" behält die bisherigen.
  function rekordStufe(id, tempo) { return (tempo || tempoId) === 'normal' ? id : id + '.' + (tempo || tempoId); }
  // Anhören: das Spiel trägt das Lied vor, Noten laufen mit, Tasten leuchten. Keine Wertung.
  let hoeren = false;
  // Karaoke: Das Spiel spielt alle Strophen, statt der Noten läuft der Text mit. Gilt auch als Anhören (keine Wertung).
  let karaoke = false;
  const GRUNDSTROPHEN = strophen;
  const MELODIE_KEY = 'kinderspiele.rhythmus.karaokemelodie';
  let mitMelodie = true;
  try { mitMelodie = localStorage.getItem(MELODIE_KEY) !== 'aus'; } catch (e) { /* ignorieren */ }
  function karaokeAus() { karaoke = false; strophen = GRUNDSTROPHEN; }
  let N = stufe.spuren;
  let sek = sekunden(); // Sekunden pro Schlag
  function sekunden() { return 60 / (lied.tempo * stufe.tempoFaktor * TEMPI[tempoId].faktor); }
  let F = stufe.fenster;

  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('buehne');
  const g = canvas.getContext('2d');

  const SKRIPT_V = '?v=' + ((document.currentScript && document.currentScript.src.split('?v=')[1]) || '');
  // Klavier-Aufnahmen (Wurzelton als Halbtonzahl, C4 = 60). Zwischentöne per Tonhöhenverschiebung.
  const KLAVIER = { C3: 48, Ds3: 51, Fs3: 54, A3: 57, C4: 60, Ds4: 63, Fs4: 66, A4: 69, C5: 72 };
  let klavier = null;           // { halbton: AudioBuffer } sobald alles geladen ist, sonst null

  let audio = null, master = null;
  let hallEin = null;           // bleibt bestehen: Eingang des Halls
  let melBus = null, begBus = null, bandBus = null, hallSendM = null, hallSendB = null; // pro Durchlauf neu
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
  let durchlauf = 0;            // zählt jeden Start und Abbruch: ein verspäteter Start gilt dann nicht mehr
  let bild = 0;                 // nächstes angefordertes Bild der Spielschleife
  let ausklang = null;          // blendet nach dem Liedende noch aus: { uhr, trennen }
  let hallAus = null;
  let W = 0, H = 0;

  // ---------- Daten aufbereiten ----------
  const HALBTON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 10 };
  function halbtonNr(name) { // "C4", "D#5" (# = ein Halbton höher)
    const kreuz = name[1] === '#' ? 1 : 0;
    return 60 + HALBTON[name[0]] + kreuz + (parseInt(name.slice(1 + kreuz), 10) - 4) * 12;
  }
  // Liedtext: Strophe k zeigt Text k (bei mehr Strophen als Texten wieder von vorn).
  // "_" = nichts anzeigen, "~" = Leerzeichen, "|" = Zeilenwechsel (zählt nicht als Note).
  function silbenSetzen(strophenNoten, k) {
    if (!lied.text || !lied.text.length) return;
    const bloecke = lied.text[k % lied.text.length].split(/\s+/).filter(function (b) { return b && b !== '|'; });
    strophenNoten.forEach(function (n, i) {
      const b = bloecke[i] || '';
      n.silbe = b === '_' ? '' : b.replace(/~/g, ' ');
    });
  }
  function notenBauen() {
    const karte = stufe.klaviatur ? null : lied.zuordnung[N];
    let schlag = 0;
    const liste = [];
    lied.melodie.split(/\s+/).forEach(function (teil) {
      const p = teil.split(':');
      const q = p[1].split('@'); // "Länge" oder "Länge@4=1,5=2" (eigene Spur je Tastenzahl)
      const dauer = parseFloat(q[0]);
      let eigene = -1;
      if (q.length > 1) {
        q[1].split(',').forEach(function (e) {
          const kv = e.split('=');
          if (parseInt(kv[0], 10) === N) eigene = parseInt(kv[1], 10);
        });
      }
      // Klavier: die "Spur" ist die Taste selbst (Halbtonnummer).
      const spur = stufe.klaviatur ? halbtonNr(p[0]) : (eigene >= 0 && eigene < N) ? eigene : karte[p[0]];
      liste.push({ ton: p[0], typ: 'tipp', schlag: schlag, dauer: dauer, spur: spur, ergebnis: null, silbe: '' });
      schlag += dauer;
    });
    silbenSetzen(liste, 0);
    strophenSchlaege = schlag;
    const eine = liste.slice();
    for (let k = 1; k < strophen; k++) {
      eine.forEach(function (n) {
        liste.push({ ton: n.ton, typ: n.typ, schlag: n.schlag + k * schlag, dauer: n.dauer, spur: n.spur, ergebnis: null, silbe: '' });
      });
      silbenSetzen(liste.slice(k * eine.length), k);
    }
    mitspiel = [];
    if (stufe.klaviatur) liste.forEach(function (n) { n.hand = 'R'; });
    if (stufe.beideHaende) linkeDazu(liste);
    // Nur die linke Hand: die Melodie ist nicht zu sehen, sie spielt von allein mit.
    if (stufe.nurLinke) { mitspiel = liste.splice(0); linkeDazu(liste); }
    if (hoeren) liste.forEach(function (n) { n.nurZeigen = true; });
    return liste;
  }
  let mitspiel = [];            // Melodie, die das Spiel übernimmt (nur bei der linken Hand)
  // Noten der linken Hand (Feld "linke") dazu, alles nach Zeit sortiert.
  // Treffen sich beide Hände gleichzeitig auf einer Taste, bleibt nur die Note der rechten Hand.
  function linkeDazu(liste) {
    const rechts = {};
    liste.forEach(function (n) { rechts[n.schlag.toFixed(3) + '/' + n.spur] = true; });
    for (let k = 0; k < strophen; k++) {
      let schlag = k * strophenSchlaege;
      lied.linke.trim().split(/\s+/).forEach(function (teil) {
        const p = teil.split(':'), dauer = parseFloat(p[1]);
        if (p[0] !== 'P') p[0].split('+').forEach(function (ton) {
          const nr = halbtonNr(ton);
          if (rechts[schlag.toFixed(3) + '/' + nr]) return;
          liste.push({ ton: ton, typ: 'tipp', schlag: schlag, dauer: dauer, spur: nr, ergebnis: null, silbe: '', hand: 'L', nurZeigen: !!stufe.beideHaende && !stufe.linkeSpielen });
        });
        schlag += dauer;
      });
    }
    // Auf Tausendstel gerundet, sonst trennen Rundungsreste bei Triolen gleichzeitige Noten.
    liste.sort(function (a, b) { return Math.round(a.schlag * 1000) - Math.round(b.schlag * 1000) || a.spur - b.spur; });
  }

  // ---------- Tasten ----------
  const tastenFeld = $('tasten');
  let tasten = [];
  function tastenAufbauen() {
    tastenFeld.innerHTML = '';
    tasten = [];
    for (let i = 0; i < N; i++) tasteBauen(i);
  }
  function tasteBauen(i) {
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
        if (e.pointerType === 'mouse' && e.button !== 0) return; // nur die linke Maustaste spielt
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
  // ---------- Klaviertastatur (Stufe Klavier) ----------
  const WEISS = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'H' };
  const MIN_WEISS_PX = 44;
  const SCHWARZ_BREITE = 0.6;   // Anteil an der weißen Taste
  let klaviatur = null;         // { tasten: [{ nr, schwarz, x, b }], weiss: Anzahl }; x und b in weißen Tasten
  function istWeiss(nr) { return WEISS[nr % 12] !== undefined; }
  // Vom tiefsten bis zum höchsten Ton des Lieds, je eine weiße Taste Rand, mindestens 8 weiße Tasten.
  // Bei beiden Händen zählt die linke mit; der Rand entfällt, damit die Tasten breit bleiben.
  function klaviaturFuer(l, st) {
    const beide = !!st.beideHaende;
    const nrs = [];
    (st.nurLinke ? l.linke : l.melodie + (beide ? ' ' + l.linke : '')).split(/\s+/).filter(Boolean).forEach(function (t) {
      const name = t.split(':')[0];
      if (name !== 'P') name.split('+').forEach(function (x) { nrs.push(halbtonNr(x)); });
    });
    let a = Math.min.apply(null, nrs), b = Math.max.apply(null, nrs);
    const tiefer = function () { do { a--; } while (!istWeiss(a)); };
    const hoeher = function () { do { b++; } while (!istWeiss(b)); };
    const zahl = function () { let z = 0; for (let n = a; n <= b; n++) if (istWeiss(n)) z++; return z; };
    if (!beide || !istWeiss(a)) tiefer();
    if (!beide || !istWeiss(b)) hoeher();
    for (let oben = true; zahl() < 8; oben = !oben) { if (oben) hoeher(); else tiefer(); }
    const liste = [];
    let w = 0;
    for (let n = a; n <= b; n++) {
      if (istWeiss(n)) { liste.push({ nr: n, schwarz: false, x: w, b: 1 }); w++; }
      else liste.push({ nr: n, schwarz: true, x: w - SCHWARZ_BREITE / 2, b: SCHWARZ_BREITE });
    }
    return { tasten: liste, weiss: w };
  }
  // Passen die weißen Tasten dieses Lieds mit mindestens 44 px nebeneinander?
  function klavierPasst(l, st) {
    const m = $('mitte'), stil = getComputedStyle(m);
    const breit = m.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight);
    return breit / klaviaturFuer(l, st).weiss >= MIN_WEISS_PX;
  }
  function klaviaturAufbauen() {
    klaviatur = klaviaturFuer(lied, stufe);
    tastenFeld.innerHTML = '';
    tasten = klaviatur.tasten.map(function (t) {
      const b = document.createElement('button');
      const name = t.schwarz ? '' : WEISS[t.nr % 12];
      b.className = 'ktaste ' + (t.schwarz ? 'schwarz' : 'weiss');
      b.dataset.nr = t.nr;
      b.textContent = name;
      b.setAttribute('aria-label', name ? 'Taste ' + name : 'Schwarze Taste');
      b.style.left = (t.x / klaviatur.weiss * 100) + '%';
      b.style.width = (t.b / klaviatur.weiss * 100) + '%';
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        b.classList.add('an');
        anschlagen(e.pointerId, t.nr, handFuer(t.nr));
        tipp(t.nr, e.timeStamp);
      });
      const aus = function (e) { b.classList.remove('an'); loslassen(e.pointerId); };
      b.addEventListener('pointerup', aus);
      b.addEventListener('pointercancel', aus);
      b.addEventListener('pointerleave', aus);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      tastenFeld.appendChild(b);
      return b;
    });
  }
  // Klingende Töne je Finger (oder Maus): mehrere Berührungen sind unabhängig voneinander.
  const stimmen = new Map();   // Taste wird gehalten
  let nachklang = [];          // losgelassen, klingt noch
  // ----- Klang der Stufe Klavier: nach dem Hören hier ändern (Sekunden) -----
  // Zeitkonstante = Zeit, in der der Ton auf gut ein Drittel leiser wird.
  const AUSKLANG_TAU = 0.9;    // losgelassen, noch keine neue Taste: langsames Ausklingen
  const UEBERLAPP = 0.15;      // nach der neuen Taste klingt der alte Ton noch so lange mit ...
  const BLENDE_TAU = 0.15;     // ... und blendet dann mit dieser Zeitkonstante weich aus
  // Fest: dieselbe Taste noch einmal, damit der neue Anschlag klar bleibt.
  const GLEICHE_TAU = 0.03;
  // Fest: Pause, Fensterwechsel, "Zurück", Liedende (wie bisher).
  const SCHLUSS_TAU = 0.13;
  // Ab dem Zeitpunkt "ab" weich ausblenden. Der Verlauf davor bleibt, deshalb springt nichts.
  function ausblenden(s, ab, tau) {
    try {
      s.v.gain.cancelScheduledValues(ab);
      s.v.gain.setTargetAtTime(0, ab, tau);
    } catch (e) { /* ignorieren */ }
    s.ende = ab + tau * 8;
    try { s.q.stop(s.ende); } catch (e) { /* ältere Safari-Versionen: der erste Stopp gilt */ }
  }
  // Welche Hand spielt diese Taste? Die der nächsten offenen Note darauf. Nur bei beiden Händen wichtig.
  function handFuer(nr) {
    if (!stufe.beideHaende) return stufe.nurLinke ? 'L' : 'R';
    const t = spielzeit();
    let hand = nr < 60 ? 'L' : 'R', nah = 1;
    noten.forEach(function (n) {
      const a = Math.abs(n.zeit - t);
      if (n.spur === nr && !n.ergebnis && a < nah) { nah = a; hand = n.hand; }
    });
    return hand;
  }
  function anschlagen(finger, nr, hand) {
    if (phase !== 'spiel' || pausiert || hoeren || !melBus) return;
    loslassen(finger);
    const jetzt = audio.currentTime;
    // Platz für den neuen Ton: dieselbe Taste schnell weg, andere losgelassene kurz mitklingen lassen.
    nachklang = nachklang.filter(function (s) { return s.ende > jetzt; });
    nachklang.forEach(function (s) {
      if (s.nr === nr) { ausblenden(s, jetzt, GLEICHE_TAU); s.blendet = true; }
      else if (!s.blendet && s.hand === hand) {   // die andere Hand klingt ungestört weiter
        ausblenden(s, Math.max(jetzt + UEBERLAPP, s.ab), BLENDE_TAU); s.blendet = true; }
    });
    stimmen.forEach(function (s, f) {
      if (s.nr !== nr) { if (s.hand === hand) s.ueberholt = true; return; }
      ausblenden(s, jetzt, GLEICHE_TAU);
      stimmen.delete(f);
      nachklang.push(s);
      s.blendet = true;
    });
    const v = audio.createGain();
    let q, laut = hand === 'L' ? 1.9 : 2.6;   // die linke Hand begleitet und ist etwas leiser
    if (klavier) {
      let wurzel = null;
      Object.keys(klavier).forEach(function (k) {
        if (!wurzel || Math.abs(klavier[k].nr - nr) < Math.abs(wurzel.nr - nr)) wurzel = klavier[k];
      });
      q = audio.createBufferSource();
      q.buffer = wurzel.puffer;
      q.playbackRate.value = Math.pow(2, (nr - wurzel.nr) / 12);
      v.gain.setValueAtTime(laut, jetzt);
      q.connect(v); v.connect(melBus);
      q.start(jetzt, MP3_VORLAUF * q.playbackRate.value);
    } else { // Ersatzklang ohne Aufnahmen
      laut *= 0.12;
      q = audio.createOscillator();
      q.type = 'triangle';
      q.frequency.value = 261.63 * Math.pow(2, (nr - 60) / 12);
      v.gain.setValueAtTime(0.0001, jetzt);
      v.gain.exponentialRampToValueAtTime(laut, jetzt + 0.015);
      v.gain.setTargetAtTime(0.0001, jetzt + 0.05, 1.2);
      q.connect(v); v.connect(melBus);
      q.start(jetzt);
      q.stop(jetzt + 6);
    }
    stimmen.set(finger, { q: q, v: v, nr: nr, hand: hand, start: jetzt, laut: laut });
  }
  // Taste losgelassen: der Ton klingt langsam weiter aus (auch ein ganz kurzer Tipp trägt).
  // Kam inzwischen schon eine neue Taste, blendet er wie die anderen alten Töne aus.
  function loslassen(finger) {
    const s = stimmen.get(finger);
    if (!s) return;
    stimmen.delete(finger);
    nachklang.push(s);
    const ab = Math.max(audio.currentTime, s.start + 0.2);
    s.ab = ab;
    try { if (klavier) s.v.gain.setValueAtTime(s.laut, ab); } catch (e) { /* ignorieren */ }
    if (s.ueberholt) {
      ausblenden(s, Math.max(audio.currentTime + UEBERLAPP, ab), BLENDE_TAU);
      s.blendet = true;
    } else {
      ausblenden(s, ab, AUSKLANG_TAU);
      s.ende = ab + AUSKLANG_TAU * 6;
    }
  }
  // Pause, Fensterwechsel, "Zurück", Liedende: alles rasch beenden.
  function allesLoslassen() {
    Array.from(stimmen.keys()).forEach(loslassen);
    nachklang.forEach(function (s) { ausblenden(s, audio.currentTime, SCHLUSS_TAU); });
    nachklang = [];
    tasten.forEach(function (t) { t.classList.remove('an'); });
  }

  // Fenster verliert den Fokus, während eine Taste gehalten wird: loslassen.
  window.addEventListener('blur', allesLoslassen);
  // Kein Menü beim langen Drücken (oder Rechtsklick), nichts zum Wegziehen.
  $('spiel').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('spiel').addEventListener('dragstart', function (e) { e.preventDefault(); });
  // Tastatur (nur zum Testen am PC)
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    const i = stufe.tasten.indexOf(e.key.toUpperCase());
    if (i >= 0 && i < N) { tasten[i].classList.add('an'); tipp(i, e.timeStamp); }
  });
  window.addEventListener('keyup', function (e) {
    const i = stufe.tasten.indexOf(e.key.toUpperCase());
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
  // Die Lieder sind sofort antippbar. Wer tippt, bevor die Töne da sind, bekommt das Lied gemerkt.
  let klavierFertig = false;
  let toene = 0;                // so viele Töne sind schon da (fürs Ladebild)
  let ladebild = null;
  let wartet = false;           // ein Lied ist angetippt und startet, sobald alles geladen ist
  // Lieder mit Kapelle brauchen zusätzlich deren Klänge. Sie werden erst dann geholt.
  let mitBand = false;          // dieser Durchlauf wird von der Kapelle begleitet
  function allesDa() { return klavierFertig && (!lied.band || Kapelle.bereit(lied) || bandFehlt); }
  let bandFehlt = false;        // Laden fehlgeschlagen: einfache Begleitung
  function bandHolen() {
    if (!lied || !lied.band || !audio || Kapelle.bereit(lied)) return;
    bandFehlt = false;
    const fuer = lied;
    Kapelle.laden(audio, '../../klang/kapelle/', SKRIPT_V, fuer).then(function () { if (fuer !== lied) return; bandFehlt = !Kapelle.bereit(lied); geladen(); });
  }
  function geladen() {
    if (wartet && allesDa()) { wartet = false; ladebild.fertig(); abspielen(durchlauf); }
  }
  function klavierLaden() {
    const fertig = function () {
      klavierFertig = true;
      geladen();
    };
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { fertig(); return; }
    // Hall gleich bauen (Raumklang), so ist beim Start alles fertig.
    hallBauen();
    const namen = Object.keys(KLAVIER);
    const limit = new Promise(function (_, nein) { setTimeout(function () { nein(new Error('zu langsam')); }, 20000); });
    const laden = Promise.all(namen.map(function (n) {
      return fetch('../../klang/klavier/' + n + '.mp3' + SKRIPT_V)
        .then(function (r) { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
        .then(function (b) {
          return new Promise(function (ja, nein) { audio.decodeAudioData(b, ja, nein); });
        }).then(function (p) { toene++; return p; });
    }));
    Promise.race([laden, limit]).then(function (puffer) {
      const k = {};
      namen.forEach(function (n, i) { k[n] = { nr: KLAVIER[n], puffer: puffer[i] }; });
      klavier = k;
      fertig();
    }, function () { klavier = null; fertig(); }); // Laden fehlgeschlagen: bisheriger Klang
  }
  function hallBauen() {
    try {
      hallEin = audio.createGain();
      const faltung = audio.createConvolver();
      faltung.buffer = Begleitung.hallImpuls(audio);
      hallAus = audio.createGain();
      hallAus.gain.value = 0.8;
      hallEin.connect(faltung); faltung.connect(hallAus); hallAus.connect(audio.destination);
    } catch (e) { hallEin = hallAus = null; }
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
  let tonBereit = null;      // Zusage von audio.resume() aus dem letzten Tipp
  let startTipp = -1e9;      // wann zuletzt gestartet wurde (gegen Doppeltipps)

  // Ein Tipp auf ein Lied oder auf "Nochmal". Es läuft immer nur ein Start.
  function starten(nurHoeren, singen) {
    if (wartet) return;
    hoeren = nurHoeren === true;
    karaokeAus();
    if (singen === true && lied.text) { karaoke = hoeren = true; strophen = Math.max(1, lied.text.length); }
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    const nr = ++durchlauf;
    startTipp = performance.now();
    tonBereit = audio.resume();   // Erst nach dem Tipp freischalten (iOS), auch wenn noch geladen wird
    stufeAnwenden();
    bandHolen();
    if (!allesDa()) {
      wartet = true;
      ladebild = window.Ladebild.eibrot({ saetze: ['Das Klavier wird aus dem Bett geholt.', 'Die Noten suchen ihre Linien.', 'Finger lockern, Schultern auch.', 'Ein falscher Ton hat sich versteckt.', 'Die schwarzen Tasten werden nachgedunkelt.', 'Eins, zwei … wie ging das weiter?'],
        ort: $('spiel'), ebene: 7, anteil: function () { const k = toene / Object.keys(KLAVIER).length; return lied.band ? (k + Kapelle.anteil(lied)) / 2 : k; }, zurueck: wartenBeenden });
      return;
    }
    abspielen(nr);
  }
  // Warten, bis die Uhr wirklich läuft und der Hintergrund da ist.
  function abspielen(nr) {
    if (nr !== durchlauf) return;
    stufeAnwenden();
    $('start-schirm').hidden = $('wahl-schirm').hidden = $('ergebnis-schirm').hidden = true;
    const weiter = function () { Hintergruende.bereit(function () { if (nr === durchlauf) los(); }); };
    if (tonBereit && tonBereit.then) tonBereit.then(weiter, weiter); else weiter();
  }
  // Ein gemerktes Lied wieder vergessen (z. B. wenn man inzwischen die Tasten wechselt).
  function wartenBeenden() {
    if (!wartet) return;
    wartet = false; durchlauf++;
    karaokeAus();
    ladebild.weg();
  }

  // Pro Durchlauf neue Lautstärke-Stufen: Melodie vorn, Begleitung leiser, beide mit etwas Hall.
  function busseBauen() {
    master = audio.createGain();
    master.gain.value = 0.5;
    master.connect(audio.destination);
    melBus = audio.createGain(); melBus.gain.value = 1; melBus.connect(master);
    begBus = audio.createGain(); begBus.gain.value = 0.22; begBus.connect(master);
    // Kapelle: eigener Regler mit Begrenzer, damit es kräftig klingt und nie verzerrt.
    // Spielt das Kind Klavier, tritt sie zurück.
    if (mitBand) {
      bandBus = audio.createGain(); bandBus.gain.value = stufe.klaviatur && !hoeren ? 0.8 : 1.15;
      const grenze = audio.createDynamicsCompressor();
      grenze.threshold.value = -14; grenze.ratio.value = 4; grenze.attack.value = 0.004; grenze.release.value = 0.12;
      bandBus.connect(grenze); grenze.connect(master);
    }
    hallSendM = hallSendB = null;
    if (hallEin) {
      hallSendM = audio.createGain(); hallSendM.gain.value = 0.28; melBus.connect(hallSendM); hallSendM.connect(hallEin);
      hallSendB = audio.createGain(); hallSendB.gain.value = 0.35; begBus.connect(hallSendB); hallSendB.connect(hallEin);
      // Volle irische Besetzung: etwas Raum, damit die Instrumente zusammenwachsen
      if (mitBand && /^(pub|fein)$/.test(lied.band.stil)) bandBus.connect(hallSendB);
    }
  }
  function busseAbbauen(ausblenden) {
    const alle = [master, melBus, begBus, bandBus, hallSendM, hallSendB];
    if (ausblenden && master) {
      try { master.gain.setTargetAtTime(0, audio.currentTime, 0.25); } catch (e) {}
    } else if (master) {
      try { master.gain.setValueAtTime(0, audio.currentTime); } catch (e) {}
    }
    const trennen = function () { alle.forEach(function (n) { try { if (n) n.disconnect(); } catch (e) {} }); };
    if (ausblenden) ausklang = { uhr: setTimeout(trennen, 1500), trennen: trennen }; else trennen();
    master = melBus = begBus = bandBus = hallSendM = hallSendB = null;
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
      if (mitBand) Kapelle.spiele(audio, bandBus, e, t, sek);
      else Begleitung.spiele(audio, begBus, e, t, sek, klavierTon);
    }
    if (planNr >= begleitPlan.length) planerStoppen();
  }
  function planerStoppen() { if (planer) { clearInterval(planer); planer = null; } }

  function los() {
    planerStoppen();
    mitBand = !!lied.band && Kapelle.bereit(lied);
    busseBauen();

    noten = notenBauen();
    punkte = 0; serie = 0; besteSerie = 0;
    anzahl = { super: 0, gut: 0, daneben: 0 };
    feedback.zeit = -99; ringe = []; funken = [];

    // Beim Anhören kein Vorzählen, nur so viel Zeit, dass die erste Note von oben kommt.
    // Karaoke zählt vor und lässt davor noch Zeit, die erste Zeile zu lesen.
    t0 = audio.currentTime + 0.4 + (karaoke ? 1.6 + lied.einzaehlen * sek : hoeren ? fallzeit() : lied.einzaehlen * sek);
    if ((!hoeren || karaoke) && !mitBand) for (let k = 1; k <= lied.einzaehlen; k++) klick(t0 - k * sek);
    // Beim Anhören und Mitsingen spielt die Trompete die Melodie mit Verzierungen.
    const fuehrer = [];
    if (mitBand) for (let k = 0; k < strophen; k++) fuehrer.push(Kapelle.fuehrung(lied, k, strophen, halbtonNr));
    const verziert = hoeren && mitBand && Kapelle.melodie(lied, strophen, strophenSchlaege);
    noten.forEach(function (n) {
      n.zeit = t0 + n.schlag * sek;
      if (stufe.klaviatur && !hoeren) return; // Klavier: die Melodie spielt nicht von allein
      // Der Ton dauert so lange wie die Note (Viertel, Halbe, Ganze) und klingt dann aus.
      if (n.hand === 'L') return;  // kommt aus der Begleitung
      if (karaoke && !mitMelodie || verziert) return;
      if (mitBand) {
        const f = fuehrer[Math.min(strophen - 1, Math.floor(n.schlag / strophenSchlaege + 1e-6))];
        n.daempfer = Kapelle.ton(audio, f.art, halbtonNr(n.ton) + f.plus, n.zeit, n.dauer * sek * 0.93, f.l * (karaoke ? 1 : 1.18), melBus);
      }
      else n.daempfer = klavierTon(halbtonNr(n.ton), n.zeit, n.dauer * sek, karaoke ? 1.5 : 2.6, melBus);
    });
    if (verziert && !(karaoke && !mitMelodie)) verziert.forEach(function (x) {
      Kapelle.ton(audio, 'tr', halbtonNr(x.ton) + 12, t0 + x.s * sek, x.d * sek * 0.93, 2.2, melBus, x.zier);
    });
    // Übt das Kind die linke Hand, spielt das Spiel die Melodie, etwas leiser als sonst.
    mitspiel.forEach(function (n) { klavierTon(halbtonNr(n.ton), t0 + n.schlag * sek, n.dauer * sek, hoeren ? 2.6 : 1.7, melBus); });
    // Spielt das Kind die linke Hand selbst, läuft sie nicht noch einmal mit.
    begleitPlan = (stufe.nurLinke || stufe.beideHaende && stufe.linkeSpielen) && !hoeren ? []
      : mitBand ? Kapelle.plan(lied, strophen, halbtonNr, !hoeren || karaoke ? lied.einzaehlen : 0)
      : Begleitung.plan(lied, strophen, halbtonNr);
    planNr = 0;
    if (begleitPlan.length) {
      begleitungPlanen();
      planer = setInterval(begleitungPlanen, 50);
    }
    endeZeit = noten.concat(mitspiel).reduce(function (z, n) { return Math.max(z, t0 + (n.schlag + n.dauer) * sek); }, 0) + 1.6;

    phase = 'spiel';
    if (karaoke) karaokeBauen();
    dimmen(true);
    if (stufe.klaviatur) klaviaturAufbauen();
    groesse(); // Klavier nutzt die ganze Breite: Zeichenfläche neu ausmessen
    pausiert = false;
    pause.spielt(true);
    anzeigePunkte = anzeigeSerie = -1; anzeigeZaehler = '';
    pauseAktualisieren();
    bild = requestAnimationFrame(zeichnen);
  }

  // Daneben oder verpasst: nur dieser Melodieton wird deutlich leiser, die Begleitung läuft weiter.
  function tonLeiser(n) {
    if (n.leiser || !n.daempfer) return;
    n.leiser = true;
    try { n.daempfer.gain.setTargetAtTime(0.12, audio.currentTime, 0.02); } catch (e) { /* ignorieren */ }
  }

  // Hintergrund nur im Spiel abdunkeln (über die ganze Breite); Spurenbild löschen.
  function dimmen(an) {
    $('spiel').classList.toggle('laeuft', an);
    $('spiel').classList.toggle('klavier', an && !!stufe.klaviatur);
    $('spiel').classList.toggle('hoeren', an && hoeren);
    $('spiel').classList.toggle('singen', an && karaoke);
    // Oben steht, welche Farbe und welcher Buchstabe zu welcher Hand gehört (nur die Hände, die dran sind).
    $('haende').hidden = !(an && stufe.klaviatur);
    $('haende').className = stufe.beideHaende ? '' : stufe.nurLinke ? 'nur-l' : 'nur-r';
    if (!an && g) g.clearRect(0, 0, W, H);
  }

  // "Zurück" aus dem laufenden Lied oder aus dem Ergebnis: zur Auswahl des Lieds, ohne Neuladen.
  // Ein abgebrochenes Lied wird nicht gewertet.
  function zurAuswahl() {
    durchlauf++;
    wartenBeenden();
    karaokeAus();
    pause.spielt(false);
    $('klavier-hinweis').hidden = true;
    phase = 'start';
    cancelAnimationFrame(bild);
    dimmen(false);
    planerStoppen();
    busseAbbauen(false);
    if (ausklang) { clearTimeout(ausklang.uhr); ausklang.trennen(); ausklang = null; }
    if (hallAus) { hallAus.disconnect(); hallBauen(); }   // auch den Nachhall abschneiden
    if (audio && audio.state === 'suspended') audio.resume();
    pausiert = false;
    noten = []; ringe = []; funken = []; feedback.zeit = -99;
    $('zaehler').textContent = ''; anzeigeZaehler = '';
    $('strophe').textContent = '';
    $('punkte').textContent = '0'; $('serie').textContent = '';
    allesLoslassen();
    stufeAnwenden();
    $('ergebnis-schirm').hidden = true;
    wahlZeigen();
  }

  function ende() {
    if (hoeren) { zurAuswahl(); return; }
    phase = 'ende';
    pause.spielt(false);
    $('klavier-hinweis').hidden = true;
    allesLoslassen();
    dimmen(false);
    planerStoppen();
    busseAbbauen(true);
    const gesamt = noten.filter(function (n) { return !n.nurZeigen; }).length;
    const max = 2 * gesamt;
    $('e-punkte').textContent = punkte;
    $('e-max').textContent = max;
    $('e-super').textContent = anzahl.super;
    $('e-gut').textContent = anzahl.gut;
    $('e-daneben').textContent = anzahl.daneben;
    $('e-serie').textContent = besteSerie;
    Wertung.ergebnisZeigen($('e-sterne'), $('e-krone'), punkte, max);
    $('e-ziel').textContent = Wertung.ziel(punkte, max);
    $('e-nett').hidden = Wertung.sterne(punkte, max) > 0;
    // Rekord je Lied und Stufe: nur zu Ende gespielte Lieder zählen (Abbruch mit "Zurück" kommt nie hierher).
    const rek = Wertung.rekordSpeichern(lied.id, rekordStufe(STUFE_ID), punkte, strophen);
    $('e-rekord').textContent = rek.neu ? 'Neuer Rekord!' : (rek.alt !== null ? 'Dein Rekord: ' + rek.alt + ' Punkte' : '');
    $('e-rekord').classList.toggle('neu', rek.neu);
    sterneAktualisieren();
    $('ergebnis-schirm').hidden = false;
    if (strophen === 1) rekorde.fertig(listenName(lied.id, STUFE_ID, tempoId), punkte, '', 2600);
  }

  // ---------- Treffer ----------
  function tipp(spur, ereigniszeit) {
    if (phase !== 'spiel' || pausiert || hoeren) return;
    // Zeit zwischen Berührung und jetzt (Touch-Verzögerung) herausrechnen.
    let lag = (performance.now() - ereigniszeit) / 1000;
    if (!(lag >= 0 && lag < 0.15)) lag = 0;
    const t = spielzeit() - lag;

    // Zuerst die früheste noch offene Note, die im "gut"-Fenster liegt (wichtig, wenn zwei Noten
    // auf einer Spur nur 0,3 s auseinander liegen und jemand etwas spät tippt). Sonst die nächste.
    let beste = null, bestAbstand = 1e9, fruehe = null;
    for (let i = 0; i < noten.length; i++) {
      const n = noten[i];
      if (n.ergebnis || n.nurZeigen || n.spur !== spur) continue;
      const a = Math.abs(t - n.zeit);
      if (a <= F.daneben && a < bestAbstand) { beste = n; bestAbstand = a; }
      if (a <= F.gut && (!fruehe || n.zeit < fruehe.zeit)) fruehe = n;
    }
    if (fruehe) { beste = fruehe; bestAbstand = Math.abs(t - fruehe.zeit); }
    if (!beste) {
      // Klavier: falsche Taste, während eine andere Note dran ist, zählt als "Daneben".
      if (stufe.klaviatur && noten.some(function (n) { return !n.ergebnis && !n.nurZeigen && Math.abs(t - n.zeit) <= F.daneben; })) falscheTaste();
      return; // sonst: Tipp ohne Note in der Nähe zählt nicht
    }
    if (bestAbstand <= F.super) bewerten(beste, 'super');
    else if (bestAbstand <= F.gut) bewerten(beste, 'gut');
    else bewerten(beste, 'daneben');
  }

  // Zählt als "Daneben"; die fällige Note bleibt offen und kann noch getroffen werden.
  function falscheTaste() {
    anzahl.daneben++;
    serie = 0;
    feedback = { text: TEXTE.daneben, farbe: '#d6dbe3', zeit: spielzeit() };
  }

  function bewerten(n, wert) {
    n.ergebnis = wert;
    anzahl[wert]++;
    if (wert === 'daneben') {
      tonLeiser(n);
      serie = 0;
      feedback = { text: TEXTE.daneben, farbe: '#d6dbe3', zeit: spielzeit() };
    } else {
      serie++;
      if (serie > besteSerie) besteSerie = serie;
      punkte += PUNKTE[wert];
      feedback = { text: TEXTE[wert], farbe: wert === 'super' ? '#FFE066' : '#ffffff', zeit: spielzeit() };
      ringe.push({ spur: n.spur, zeit: spielzeit() });
      funkenLos(n.spur, wert, spielzeit());
    }
  }

  // ---------- Start- und Ergebnisbild ins Fenster einpassen ----------
  // Die üblichen Größen regelt das Stylesheet. Nur wenn ein Fenster noch kleiner ist, wird verkleinert.
  function einpassen() {
    Array.prototype.forEach.call(document.querySelectorAll('.schirm'), function (s) {
      if (s.hidden) return;
      const inhalt = s.querySelector('.inhalt');
      const stil = getComputedStyle(s);
      const breit = s.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight);
      const hoch = s.clientHeight - parseFloat(stil.paddingTop) - parseFloat(stil.paddingBottom);
      const f = Math.min(1, hoch / inhalt.offsetHeight, breit / inhalt.scrollWidth);
      inhalt.style.transform = f < 0.995 ? 'scale(' + f + ')' : '';
    });
  }
  if (window.ResizeObserver) {
    const waechter = new ResizeObserver(einpassen);
    Array.prototype.forEach.call(document.querySelectorAll('.schirm, .inhalt'), function (el) { waechter.observe(el); });
  }

  // ---------- Pause bei Hochkant oder wenn die App im Hintergrund ist ----------
  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: function () { pauseAktualisieren(); },
    weiter: function () { pauseAktualisieren(); },
    zurueck: function () { zurAuswahl(); },
    vorzaehlen: 3                 // Zeit, die Finger wieder auf die Tasten zu legen
  });
  function pauseAktualisieren() {
    // Die Fensterform entscheidet, nicht das Gerät: nur hochkant UND schmal (Handy) kommt der Hinweis.
    const hoch = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    $('quer-hinweis').hidden = !hoch;
    const soll = hoch || document.hidden || pause.steht();
    if (phase === 'spiel' && audio) {
      if (soll && !pausiert) { allesLoslassen(); pausiert = true; audio.suspend(); }
      else if (!soll && pausiert) { pausiert = false; audio.resume(); }
    }
  }
  window.addEventListener('resize', function () { if (phase !== 'spiel') stufeAnwenden(); groesse(); einpassen(); pauseAktualisieren(); });
  window.addEventListener('orientationchange', function () { setTimeout(function () { if (phase !== 'spiel') stufeAnwenden(); groesse(); pauseAktualisieren(); }, 200); });
  document.addEventListener('visibilitychange', pauseAktualisieren);

  // ---------- Auswahl vor dem Lied: Tasten und Hand ----------
  let wahlTipp = -1e9;          // wann zuletzt geöffnet (gegen Doppeltipps)
  function wahlZeigen() {
    wahlTipp = performance.now();
    bandHolen();
    $('wahl-titel').textContent = lied.name;
    // Aus der Gruppe Karaoke: dazu die Wahl der Melodie; Spielen mit Tasten geht dort genauso.
    $('wahl-schirm').classList.toggle('singt', !!GRUPPEN[gruppe].karaoke);
    $('wahl-schirm').classList.remove('einst');
    $('wahl-singen').hidden = !lied.text;
    $('start-schirm').hidden = true;
    $('wahl-schirm').hidden = false;
    wahlAktualisieren();
  }
  // Einstellungen: dieselbe Auswahl ohne Lied. Was hier gewählt ist, gilt für alle Lieder.
  let einstellen = false;
  $('einst-knopf').addEventListener('click', function () {
    if (wartet || performance.now() - gruppenTipp < 400) return;
    wahlTipp = performance.now();
    einstellen = true;
    $('wahl-titel').textContent = 'Einstellungen';
    $('wahl-schirm').classList.add('einst');
    $('start-schirm').hidden = true;
    $('wahl-schirm').hidden = false;
    wahlAktualisieren();
  });
  $('wahl-zurueck').addEventListener('click', function () {
    if (performance.now() - wahlTipp < 400) return;
    wartenBeenden();
    einstellen = false;
    $('wahl-schirm').hidden = true;
    $('start-schirm').hidden = false;
    gruppenTipp = performance.now();
    sterneAktualisieren();
    einpassen();
  });
  $('wahl-los').addEventListener('click', function () { if (performance.now() - wahlTipp > 400) starten(false); });
  $('wahl-singen').addEventListener('click', function () { if (performance.now() - wahlTipp > 400) starten(true, true); });
  $('wahl-hoeren').addEventListener('click', function () { if (performance.now() - wahlTipp > 400) starten(true); });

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
    if (stufe.klaviatur) { klavierHintergrund(); return; }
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

  // Maße für Noten, Linie und Ringe: je Stufe Spuren oder Klaviertasten.
  function masse() {
    if (stufe.klaviatur) {
      const weiss = W / klaviatur.weiss;
      const h = Math.max(26, Math.min(weiss * 0.55, H * 0.1, 40));
      const orte = {};
      klaviatur.tasten.forEach(function (t, i) {
        const rand = t.schwarz ? weiss * 0.03 : weiss * 0.1;
        orte[t.nr] = { x: t.x * weiss + rand, b: t.b * weiss - 2 * rand, farbe: t.schwarz ? '#9B5DE5' : SPURFARBEN[Math.round(t.x) % SPURFARBEN.length] };
      });
      return { h: h, linieY: H - h / 2 - 6, ort: function (spur) { return orte[spur]; } };
    }
    const bahn = W / N;
    return {
      h: Math.min(bahn * 0.3, 56), linieY: H * 0.84,
      ort: function (spur) { return { x: spur * bahn + bahn * 0.15, b: bahn * 0.7, farbe: SPURFARBEN[spur % SPURFARBEN.length] }; }
    };
  }
  // Über jeder Taste eine blasse Bahn, unten die Trefferlinie.
  function klavierHintergrund() {
    const weiss = W / klaviatur.weiss;
    const linieY = masse().linieY;
    klaviatur.tasten.forEach(function (t) {
      if (!t.schwarz) {
        g.fillStyle = t.x % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.11)';
        g.fillRect(t.x * weiss, 0, weiss, H);
      }
    });
    g.fillStyle = 'rgba(10,20,55,0.3)';
    klaviatur.tasten.forEach(function (t) { if (t.schwarz) g.fillRect(t.x * weiss, 0, t.b * weiss, H); });
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(0, linieY - 2, W, 4);
  }

  // Silbe auf der Note: mittig, mit dunklem Rand gut lesbar; darf überstehen, bleibt aber im Bild.
  function silbeZeichnen(n, o, y, h) {
    const px = Math.max(15, Math.min(22, h * 0.7 + 6));
    g.font = '700 ' + px + 'px system-ui, -apple-system, sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    const tb = g.measureText(n.silbe).width;
    const x = Math.max(3, Math.min(W - tb - 3, o.x + o.b / 2 - tb / 2));
    g.lineJoin = 'round';
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(10,20,55,0.9)';
    g.strokeText(n.silbe, x, y + 1);
    g.fillStyle = n.ergebnis ? 'rgba(235,238,245,0.6)' : '#fff';
    g.fillText(n.silbe, x, y + 1);
  }

  // Klavier: jede Hand hat ihre Farbe und zusätzlich einen Buchstaben, damit es nicht nur an der Farbe hängt.
  // Steht auf der Note eine Silbe, sitzt der Buchstabe in einem Kreis darüber.
  const HANDFARBEN = { L: '#6CB4EE', R: '#F4B942' };
  function handZeichnen(n, o, y, h) {
    const x = o.x + o.b / 2;
    let px = Math.min(h * 0.86, o.b * 0.95);
    if (n.silbe) {
      px = 19; y -= h / 2 + 11;
      g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
      g.fillStyle = HANDFARBEN[n.hand]; g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    }
    g.font = '900 ' + Math.round(px) + 'px system-ui, -apple-system, sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = '#10204a';
    g.fillText(n.hand, x, y + 1);
  }

  // Anderes Tempo: Noten fallen im gleichen Maß langsamer oder schneller, die Abstände auf dem Bild bleiben gleich.
  function fallzeit() { return stufe.fallzeit / TEMPI[tempoId].faktor; }
  // Taste leuchtet, solange eine von allein gespielte Note klingt.
  function leuchten(n, sz) {
    const t = tasten[stufe.klaviatur ? n.spur - klaviatur.tasten[0].nr : n.spur];
    const bis = n.zeit + Math.max(0.12, n.dauer * sek * 0.85);
    if (!n.an && sz < bis) { n.an = true; t.classList.add('an'); ringe.push({ spur: n.spur, zeit: sz }); if (hoeren) funkenLos(n.spur, 'gut', sz); }
    else if (n.an && !n.aus && sz >= bis) { n.aus = true; t.classList.remove('an'); }
  }

  // ---------- Noten und Sterne, die bei einem Treffer aus der Taste aufsteigen ----------
  // "Gut": kleine Noten. "Super": dazu Sterne. Jede zehnte Note einer Serie: ein Schwarm Sterne.
  // Sie liegen hinter den fallenden Noten. Die Bilder sind einmal vorgezeichnet, das spart Rechenzeit.
  const FUNKEN_MAX = 48, FUNKEN_ZEIT = 1.1, FUNKEN_GROSS = 96;
  let funken = [], funkenBilder = null;
  function funkenMalen(malen) {
    const c = document.createElement('canvas');
    c.width = c.height = FUNKEN_GROSS;
    const p = c.getContext('2d');
    p.scale(FUNKEN_GROSS / 48, FUNKEN_GROSS / 48);
    p.lineJoin = p.lineCap = 'round';
    malen(p);
    return c;
  }
  function funkenVorbereiten() {
    function note(p, doppelt) {
      function pfad() {
        p.beginPath();
        if (doppelt) {
          p.moveTo(17, 35); p.lineTo(17, 12); p.lineTo(37, 8); p.lineTo(37, 31);
        } else { p.moveTo(27, 36); p.lineTo(27, 9); p.quadraticCurveTo(29, 16, 36, 20); }
        p.stroke();
        (doppelt ? [[12, 36], [32, 32]] : [[21, 37]]).forEach(function (k) {
          p.beginPath(); p.ellipse(k[0], k[1], 6.2, 4.6, -0.35, 0, Math.PI * 2); p.fill(); p.stroke();
        });
      }
      p.strokeStyle = p.fillStyle = 'rgba(10,20,55,0.75)'; p.lineWidth = 7; pfad();
      p.strokeStyle = p.fillStyle = '#ffffff'; p.lineWidth = 3; pfad();
    }
    funkenBilder = {
      note: [funkenMalen(function (p) { note(p, false); }), funkenMalen(function (p) { note(p, true); })],
      stern: [funkenMalen(function (p) {
        p.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 8.5 : 19, w = -Math.PI / 2 + i * Math.PI / 5;
          p.lineTo(24 + r * Math.cos(w), 24 + r * Math.sin(w));
        }
        p.closePath();
        p.fillStyle = '#FFD84A'; p.strokeStyle = '#ffffff'; p.lineWidth = 3;
        p.fill(); p.stroke();
      })]
    };
  }
  function funkenLos(spur, wert, sz) {
    if (!funkenBilder) funkenVorbereiten();
    const schwarm = wert === 'super' && serie > 0 && serie % 10 === 0;
    const arten = schwarm ? 'nsssssssss' : wert === 'super' ? 'nss' : 'nn';
    for (let i = 0; i < arten.length; i++) {
      const bilder = funkenBilder[arten[i] === 'n' ? 'note' : 'stern'];
      funken.push({
        spur: spur, zeit: sz + (schwarm ? Math.random() * 0.12 : i * 0.05), bild: bilder[Math.floor(Math.random() * bilder.length)],
        seite: (arten.length > 1 ? i / (arten.length - 1) - 0.5 : 0) * (schwarm ? 4.4 : 1.5) + (Math.random() - 0.5) * 0.5,
        hoch: 0.75 + Math.random() * 0.45, gross: 0.85 + Math.random() * 0.35, dreh: (Math.random() - 0.5) * 1.1
      });
    }
    if (funken.length > FUNKEN_MAX) funken.splice(0, funken.length - FUNKEN_MAX);
  }
  function funkenZeichnen(sz, m) {
    if (!funken.length) return;
    funken = funken.filter(function (f) { return sz - f.zeit < FUNKEN_ZEIT; });
    const px = Math.max(26, Math.min(44, H * 0.075));
    funken.forEach(function (f) {
      const a = (sz - f.zeit) / FUNKEN_ZEIT;
      if (a < 0) return;
      const o = m.ort(f.spur), weg = 1 - (1 - a) * (1 - a), s = px * f.gross * Math.min(1, 0.5 + a * 4);
      const x = Math.max(s / 2, Math.min(W - s / 2, o.x + o.b / 2 + f.seite * px * (0.4 + weg)));
      g.save();
      g.globalAlpha = a < 0.55 ? 0.95 : 0.95 * (1 - a) / 0.45;
      g.translate(x, H + s * 0.3 - weg * f.hoch * Math.min(H * 0.42, 230));
      g.rotate(f.dreh * weg);
      g.drawImage(f.bild, -s / 2, -s / 2, s, s);
      g.restore();
    });
  }

  // ---------- Karaoke: Textzeilen aus lied.text, jede Silbe färbt sich, solange ihre Note klingt ----------
  let zeilen = [], zeileNr = -1;
  function karaokeBauen() {
    zeilen = []; zeileNr = -1;
    const jeStrophe = noten.length / strophen;
    for (let k = 0; k < strophen; k++) {
      let zeile = null, i = k * jeStrophe;
      lied.text[k % lied.text.length].split(/\s+/).filter(Boolean).forEach(function (b) {
        if (b === '|') { zeile = null; return; }
        const n = noten[i++];
        if (!zeile) zeilen.push(zeile = { von: n.zeit, silben: [] });
        const bis = n.zeit + n.dauer * sek, letzte = zeile.silben[zeile.silben.length - 1];
        if (b === '_') { if (letzte) letzte.bis = bis; return; }
        const weiter = /[^-]-$/.test(b);
        zeile.silben.push({ text: (weiter ? b.slice(0, -1) : b).replace(/~/g, ' ') + (weiter ? '' : ' '), von: n.zeit, bis: bis });
      });
    }
    zeilen = zeilen.filter(function (z) { return z.silben.length; });
    $('k-jetzt').textContent = $('k-gleich').textContent = '';
  }
  function karaokeZeigen(sz) {
    // Die nächste Zeile rückt kurz vor ihrem ersten Ton nach oben.
    let nr = 0;
    while (nr + 1 < zeilen.length && sz >= zeilen[nr + 1].von - 0.25) nr++;
    if (nr !== zeileNr) {
      zeileNr = nr;
      const jetzt = $('k-jetzt');
      jetzt.textContent = '';
      zeilen[nr].silben.forEach(function (s) {
        s.feld = document.createElement('span');
        s.feld.textContent = s.text;
        s.stand = -1;
        jetzt.appendChild(s.feld);
      });
      $('k-gleich').textContent = zeilen[nr + 1] ? zeilen[nr + 1].silben.map(function (s) { return s.text; }).join('') : '';
    }
    zeilen[nr].silben.forEach(function (s) {
      // Lange Töne: Die Silbe ist nach höchstens einer Sekunde ganz gefärbt.
      const stand = Math.max(0, Math.min(100, Math.round(100 * (sz - s.von) / Math.min(1, s.bis - s.von))));
      if (stand === s.stand) return;
      s.stand = stand;
      s.feld.style.backgroundSize = stand + '% 100%, 100% 100%';
    });
  }

  function zeichnen() {
    if (phase !== 'spiel') return;
    bild = requestAnimationFrame(zeichnen);
    if (!W) groesse();
    const sz = spielzeit();
    hintergrund(sz);
    if (karaoke) karaokeZeigen(sz);

    const m = masse();
    const linieY = m.linieY;
    const h = m.h;

    funkenZeichnen(sz, m);   // hinter den Noten

    for (let i = 0; !karaoke && i < noten.length; i++) {
      const n = noten[i];
      // Verpasste Noten abrechnen
      // Wer bis "gut" nichts getippt hat, kann die Note nicht mehr treffen: Ton leiser (Wertung folgt später).
      if (n.nurZeigen) { if (sz >= n.zeit) { leuchten(n, sz); continue; } }   // spielt von allein, zählt nicht
      else if (!n.ergebnis && !n.leiser && sz > n.zeit + F.gut) tonLeiser(n);
      if (!n.ergebnis && !n.nurZeigen && sz > n.zeit + F.daneben) bewerten(n, 'daneben');
      if (n.ergebnis === 'super' || n.ergebnis === 'gut') continue;
      const y = linieY * (1 - (n.zeit - sz) / fallzeit());
      if (y < -h || y > H + h) continue;
      const o = m.ort(n.spur);
      rundRechteck(o.x, y - h / 2, o.b, h, h / 2);
      g.fillStyle = n.ergebnis ? 'rgba(200,205,215,0.45)' : n.hand ? HANDFARBEN[n.hand] : o.farbe;
      if (n.nurZeigen && !hoeren) g.globalAlpha = 0.55;
      g.fill();
      if (!n.ergebnis) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
      if (n.hand && !n.ergebnis) handZeichnen(n, o, y, h);
      g.globalAlpha = 1;
      if (n.silbe) silbeZeichnen(n, o, y, h);
    }

    // Treffer-Ringe
    ringe = ringe.filter(function (r) { return sz - r.zeit < 0.35; });
    ringe.forEach(function (r) {
      const a = (sz - r.zeit) / 0.35;
      g.strokeStyle = 'rgba(255,255,255,' + (1 - a) + ')';
      g.lineWidth = 6;
      g.beginPath();
      const o = m.ort(r.spur);
      g.arc(o.x + o.b / 2, linieY, h * (0.6 + a * 1.2), 0, Math.PI * 2);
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
    // Anzeige rechnet ab Liedbeginn (t0 = erste Note), nicht ab dem Öffnen des Tons.
    // Die Zahl erscheint mit ihrem Klick; davor bleibt es leer.
    const seit = sz - t0;
    let z = '';
    if (hoeren && !karaoke) z = '';
    else if (seit >= -lied.einzaehlen * sek && seit < 0) z = String(Math.ceil(-seit / sek));
    else if (seit >= 0 && seit < 0.5) z = 'Los!';
    if (z !== anzeigeZaehler) { $('zaehler').textContent = z; anzeigeZaehler = z; }
    // Die Wahl war Klavier, es passt hier aber nicht: beim Einzählen kurz sagen.
    const hinweis = klavierErsetzt && !hoeren && seit < 0;
    if (hinweis) $('klavier-hinweis').textContent = !stufe.klaviatur ? 'Klavier passt hier nicht. Du spielst mit 5 Tasten.'
      : lied.linke ? 'Das passt hier nicht auf den Bildschirm. Du spielst die rechte Hand.' : 'Dieses Lied gibt es nur für die rechte Hand.';
    if ($('klavier-hinweis').hidden === hinweis) $('klavier-hinweis').hidden = !hinweis;

    let s = '';
    if (strophen > 1) {
      const nr = Math.floor(seit / (strophenSchlaege * sek));
      s = 'Strophe ' + (Math.max(0, Math.min(strophen - 1, nr)) + 1) + ' von ' + strophen;
    }
    if (hoeren && !karaoke) s = 'Zuhören';
    if (s !== $('strophe').textContent) $('strophe').textContent = s;

    if (punkte !== anzeigePunkte) { $('punkte').textContent = punkte; anzeigePunkte = punkte; }
    if (serie !== anzeigeSerie) { $('serie').textContent = serie >= 2 ? 'Serie: ' + serie : ''; anzeigeSerie = serie; }

    if (sz > endeZeit) ende();
  }

  // ---------- Knöpfe ----------
  $('nochmal-knopf').addEventListener('click', function () { starten(false); });
  // "Zurück" auf dem Startbild: aus einer Gruppe zum Startbild, von dort zur Startseite.
  $('menue-knopf').addEventListener('click', function () {
    if (performance.now() - gruppenTipp < 400) return;   // Doppeltipp: nicht gleich zwei Stufen zurück
    wartenBeenden();
    if (gruppe !== START_GRUPPE) gruppeZeigen(START_GRUPPE); else window.location.href = MENUE;
  });
  $('zurueck-knopf').addEventListener('click', zurAuswahl);
  // Liegt "Zurück" unter der angetippten Kachel, darf ein Doppeltipp das Lied nicht gleich abbrechen.
  $('ende-knopf').addEventListener('click', function () { if (performance.now() - startTipp > 600) zurAuswahl(); });

  // ---------- Lied wählen (Wahl bleibt auf dem Gerät) ----------
  const LIED_KEY = 'kinderspiele.rhythmus.lied';
  function liedWaehlen(id) {
    lied = LIEDER.filter(function (l) { return l.id === id; })[0] || LIEDER[0];
    sek = sekunden();
    try { localStorage.setItem(LIED_KEY, lied.id); } catch (e) { /* ignorieren */ }
    Hintergruende.waehle(lied.hintergrund, lied.id);
    stufeAnwenden();
  }
  // Gruppen: Das Startbild zeigt die Lieder der Startgruppe und je einen Knopf für die anderen Gruppen.
  // Nach einem Lied führt "Zurück" wieder in die Gruppe, aus der es gestartet wurde.
  const START_GRUPPE = Object.keys(GRUPPEN).filter(function (k) { return GRUPPEN[k].start; })[0];
  let gruppe = START_GRUPPE;
  let gruppenTipp = -1e9;       // wann zuletzt gewechselt wurde (gegen Doppeltipps)
  function gruppeZeigen(id) {
    const sucht = !!GRUPPEN[id].suche;
    gruppe = id;
    gruppenTipp = performance.now();
    let zahl = 0;
    Array.prototype.forEach.call($('lied-wahl').children, function (b) {
      b.style.order = sucht && b.dataset.id ? Suche.platz[b.dataset.id] : '';
      b.hidden = sucht ? true : b.dataset.ziel ? id !== START_GRUPPE : GRUPPEN[id].karaoke ? !b.dataset.text : b.dataset.gruppe !== id;
      if (!b.hidden) zahl++;
    });
    $('lied-wahl').style.setProperty('--spalten', zahl <= 5 ? zahl : Math.ceil(zahl / 2));
    $('lied-wahl').classList.toggle('eine-reihe', zahl <= 5);
    // Mehr als zehn Lieder: kleinere Kacheln, die man nach oben und unten wischen kann.
    $('lied-wahl').classList.toggle('viele', zahl > 10);
    $('lied-wahl').scrollTop = 0;
    $('start-titel').textContent = id === START_GRUPPE ? 'Rhythmus' : GRUPPEN[id].name;
    $('start-schirm').classList.toggle('sucht', sucht);
    $('suche-knopf').hidden = sucht;
    ['suche-feld', 'genre-wahl', 'suche-zahl'].forEach(function (n) { $(n).hidden = !sucht; });
    if (sucht) suchen();
    einpassen();
  }
  // ---------- Suche nach Name oder Genre (Lieder und Genres: suche.js) ----------
  let genre = '';
  function suchen() {
    let zahl = 0;
    Array.prototype.forEach.call($('lied-wahl').querySelectorAll('.lied-knopf'), function (b) {
      b.hidden = !Suche.passt(LIEDER.filter(function (l) { return l.id === b.dataset.id; })[0], $('suche-text').value, genre);
      if (!b.hidden) zahl++;
    });
    Array.prototype.forEach.call($('genre-wahl').children, function (b) {
      b.classList.toggle('gewaehlt', b.dataset.id === genre);
      b.setAttribute('aria-pressed', b.dataset.id === genre);
    });
    $('suche-zahl').textContent = zahl === 0 ? 'Nichts gefunden' : zahl === 1 ? '1 Lied' : zahl + ' Lieder';
    $('lied-wahl').classList.remove('eine-reihe');
    $('lied-wahl').classList.add('viele');
    $('lied-wahl').scrollTop = 0;
  }
  [{ id: '', name: 'Alle' }].concat(GENRES).forEach(function (g) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = g.id;
    b.textContent = g.name;
    b.addEventListener('click', function () { $('suche-text').blur(); genre = g.id; suchen(); });
    $('genre-wahl').appendChild(b);
  });
  $('suche-knopf').addEventListener('click', function () {
    if (wartet || performance.now() - gruppenTipp < 400) return;
    $('suche-text').value = '';
    genre = '';
    gruppeZeigen('suche');
  });
  $('suche-text').addEventListener('input', suchen);
  $('suche-text').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') this.blur(); });
  // Beim Wischen durch die Treffer die Bildschirmtastatur schließen, sie verdeckt sonst die unteren Lieder.
  $('lied-wahl').addEventListener('touchmove', function () { if (document.activeElement === $('suche-text')) $('suche-text').blur(); }, { passive: true });
  function gruppenKnopf(id) {
    const lieder = LIEDER.filter(function (l) { return GRUPPEN[id].karaoke ? l.text : l.gruppe === id; });
    const knopf = document.createElement('button');
    knopf.className = 'gruppen-knopf';
    knopf.dataset.ziel = id;
    const bild = document.createElement('img');
    bild.className = 'lied-bild';
    bild.alt = '';
    bild.src = 'bilder/lieder/' + GRUPPEN[id].bild + '-kachel.jpeg' + SKRIPT_V;
    const text = document.createElement('span');
    text.className = 'lied-text';
    const name = document.createElement('span');
    name.textContent = GRUPPEN[id].name.replace('Weihnachtslieder', 'Weihnachts\u00ADlieder');
    const klein = document.createElement('span');
    klein.className = 'gruppen-zahl';
    klein.textContent = lieder.length + ' Lieder';
    text.appendChild(name); text.appendChild(klein);
    knopf.appendChild(bild); knopf.appendChild(text);
    knopf.addEventListener('click', function () { wartenBeenden(); gruppeZeigen(id); });
    return knopf;
  }
  // So viele Noten hat das Kind in dieser Stufe zu spielen (eine Strophe).
  function notenZahl(l, id) {
    const rechts = {};
    let zahl = 0, schlag = 0;
    if (!STUFEN[id].nurLinke) l.melodie.trim().split(/\s+/).forEach(function (teil) {
      const p = teil.split(':');
      zahl++;
      rechts[schlag.toFixed(3) + '/' + halbtonNr(p[0])] = true;
      schlag += parseFloat(p[1]);
    });
    if (!STUFEN[id].nurLinke && !STUFEN[id].beideHaende) return zahl;
    schlag = 0;
    l.linke.trim().split(/\s+/).forEach(function (teil) {
      const p = teil.split(':');
      if (p[0] !== 'P') p[0].split('+').forEach(function (ton) { if (!rechts[schlag.toFixed(3) + '/' + halbtonNr(ton)]) zahl++; });
      schlag += parseFloat(p[1]);
    });
    return zahl;
  }
  function rekordWert(l, id, tempo) {
    return { r: Wertung.rekordLesen(l.id, rekordStufe(id, tempo), strophen), max: 2 * strophen * notenZahl(l, id) };
  }
  function braucht(id) { return !!(STUFEN[id].nurLinke || STUFEN[id].beideHaende); }   // braucht das Feld "linke"
  // Auf den Lied-Knöpfen: das Beste aus allen Händen und Tempi.
  function sterneAktualisieren() {
    Array.prototype.forEach.call($('lied-wahl').querySelectorAll('.lied-knopf'), function (b) {
      const l = LIEDER.filter(function (x) { return x.id === b.dataset.id; })[0];
      const werte = [];
      Object.keys(STUFEN).forEach(function (id) {
        if (!braucht(id) || l.linke) Object.keys(TEMPI).forEach(function (tempo) { werte.push(rekordWert(l, id, tempo)); });
      });
      Wertung.kleinZeigen(b.querySelector('.lied-sterne'), werte);
    });
  }
  function liedAufbauen() {
    const wahl = $('lied-wahl');
    // Klavierstücke nach Schwierigkeit, alle anderen Lieder in der Reihenfolge von lieder.js
    const grad = {}, platz = {};
    let nr = 0;
    KLAVIER_GRAD.forEach(function (g) { g.lieder.split(' ').forEach(function (id) { grad[id] = g.name; platz[id] = nr++; }); });
    const rang = function (l) { return platz.hasOwnProperty(l.id) ? platz[l.id] : nr; };
    const klavier = LIEDER.filter(function (l) { return l.gruppe === UEBEN; }).sort(function (a, b) { return rang(a) - rang(b); });
    klavier.concat(LIEDER.filter(function (l) { return l.gruppe !== UEBEN; })).forEach(function (l) {
      const knopf = document.createElement('button');
      knopf.className = 'lied-knopf';
      knopf.dataset.id = l.id;
      knopf.dataset.gruppe = l.gruppe;
      if (l.text) knopf.dataset.text = '1';
      const kachel = document.createElement('img');
      kachel.className = 'lied-bild';
      kachel.alt = '';
      kachel.onerror = function () { kachel.remove(); };
      kachel.src = 'bilder/lieder/' + l.id + '-kachel.jpeg' + SKRIPT_V;
      const text = document.createElement('span');
      text.className = 'lied-text';
      const name = document.createElement('span');
      // Weiche Trennstellen: lange Wörter passen so auch in schmale Kacheln.
      name.textContent = l.name.replace('Weihnachtsmann', 'Weihnachts\u00ADmann').replace('klingelingeling', 'klingelin\u00ADgeling');
      const klein = document.createElement('span');
      klein.className = 'lied-sterne';
      text.appendChild(name); text.appendChild(klein);
      knopf.appendChild(kachel); knopf.appendChild(text);
      // Lautsprecher auf der Kachel: Lied erst einmal anhören.
      const ohr = document.createElement('span');
      ohr.className = 'hoer-knopf';
      ohr.setAttribute('role', 'button');
      ohr.setAttribute('aria-label', l.name + ' anhören');
      ohr.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Anhören</span>';
      knopf.appendChild(ohr);
      // Zeichen auf der Karte: Dieses Lied gibt es auch zum Mitsingen.
      if (l.text) {
        const singt = document.createElement('span');
        singt.className = 'karaoke-zeichen';
        singt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2" width="7" height="12.5" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8.5 22h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Karaoke</span>';
        knopf.insertBefore(singt, text);
      }
      if (l.gruppe === UEBEN && grad[l.id]) {
        const stufig = document.createElement('span');
        stufig.className = 'karaoke-zeichen grad-' + grad[l.id].toLowerCase();
        stufig.textContent = grad[l.id];
        knopf.insertBefore(stufig, text);
      }
      knopf.addEventListener('click', function (e) {
        if (wartet || $('start-schirm').hidden) return; // nur ein Start, auch bei schnellem Tippen
        if (performance.now() - gruppenTipp < 400) return; // Doppeltipp auf den Gruppen-Knopf startet kein Lied
        // Auch für das Prüfwerkzeug, das ein Lied direkt antippt: Es gehört die Gruppe des Lieds dazu.
        $('suche-text').blur();
        if (l.gruppe !== gruppe && !GRUPPEN[gruppe].suche && !(GRUPPEN[gruppe].karaoke && l.text)) gruppeZeigen(l.gruppe);
        liedWaehlen(l.id);
        if (ohr.contains(e.target)) starten(true); else wahlZeigen();
      });
      wahl.appendChild(knopf);
    });
    Object.keys(GRUPPEN).forEach(function (id) { if (id !== START_GRUPPE && !GRUPPEN[id].suche) wahl.appendChild(gruppenKnopf(id)); });
    gruppeZeigen(START_GRUPPE);
    gruppenTipp = -1e9;
    Hintergruende.vorladen(LIEDER.map(function (l) { return l.id; }));
    let gespeichert = null;
    try { gespeichert = localStorage.getItem(LIED_KEY); } catch (e) { /* ignorieren */ }
    liedWaehlen(gespeichert);
    sterneAktualisieren();
  }

  // ---------- Tasten und Hand wählen (Wahl bleibt auf dem Gerät) ----------
  let wunschStufe = null; // vom Kind gewählt und gespeichert
  function stufeWaehlen(id) {
    wunschStufe = STUFEN.hasOwnProperty(id) ? id : 'leicht';
    try { localStorage.setItem(STUFE_KEY, wunschStufe); } catch (e) { /* ignorieren */ }
    stufeAnwenden();
  }
  // Passt das Klavier bei einem Lied nicht auf den Bildschirm, gelten für dieses Lied die 5 Tasten.
  // Die gespeicherte Wahl bleibt, beim nächsten passenden Lied ist wieder Klavier dran.
  let klavierErsetzt = false;
  function stufeFuer(l) {
    if (wunschStufe === null) return STUFE_ID; // beim Aufbau: die Wahl ist noch nicht gelesen
    if (karaoke) return 'leicht';
    let id = wunschStufe;
    if (braucht(id) && !(l.linke && klavierPasst(l, STUFEN[id]))) id = 'klavier';
    return STUFEN[id].klaviatur && !klavierPasst(l, STUFEN[id]) ? 'leicht' : id;
  }
  function stufeAnwenden() {
    if (wunschStufe === null) return;
    const id = stufeFuer(lied);
    klavierErsetzt = id !== wunschStufe;
    STUFE_ID = id; stufe = STUFEN[id]; N = stufe.spuren; F = stufe.fenster;
    tempoId = lied.gruppe === UEBEN ? tempoWunsch : 'normal';
    sek = sekunden();
    if (!stufe.klaviatur) tastenAufbauen();
    tastenFeld.classList.toggle('klaviatur', !!stufe.klaviatur);
    if (!$('wahl-schirm').hidden) wahlAktualisieren();
  }
  // Zeigt, was bei diesem Lied wirklich gespielt wird, und lässt nur antippen, was geht.
  function wahlAktualisieren() {
    const markieren = function (box, gewaehlt) {
      Array.prototype.forEach.call(box.children, function (b) {
        b.classList.toggle('gewaehlt', b.dataset.id === gewaehlt);
        b.setAttribute('aria-pressed', b.dataset.id === gewaehlt ? 'true' : 'false');
      });
    };
    const zeigt = einstellen ? wunschStufe : STUFE_ID;   // Einstellungen: die Wahl selbst, nicht was beim letzten Lied ging
    markieren($('stufe-wahl'), STUFEN[zeigt].klaviatur ? 'klavier' : 'leicht');
    markieren($('hand-wahl'), STUFEN[zeigt].klaviatur ? zeigt : '');
    markieren($('tempo-wahl'), tempoWunsch);
    $('wahl-schirm').classList.toggle('uebt', (einstellen ? gruppe : lied.gruppe) === UEBEN);
    let eng = false;
    const geht = function (id) {
      if (einstellen) {
        if (LIEDER.some(function (l) { return (!braucht(id) || l.linke) && klavierPasst(l, STUFEN[id]); })) return true;
        eng = true; return false;
      }
      if (braucht(id) && !lied.linke) return false;
      if (klavierPasst(lied, STUFEN[id])) return true;
      eng = true; return false;
    };
    Array.prototype.forEach.call($('hand-wahl').children, function (b) {
      b.hidden = !einstellen && braucht(b.dataset.id) && !lied.linke;
      b.disabled = !geht(b.dataset.id);
    });
    $('stufe-wahl').querySelector('[data-id=klavier]').disabled = !geht('klavier');
    $('hand-hinweis').textContent = eng ? 'Grau: Dafür ist der Bildschirm zu schmal.'
      : einstellen ? 'Das gilt für alle Lieder. Du kannst es bei jedem Lied ändern.'
      : !lied.linke ? 'Dieses Lied gibt es nur für die rechte Hand.'
      : STUFE_ID === 'links' ? 'Du spielst links. Rechts spielt das Spiel mit.'
      : STUFE_ID === 'klavier' ? 'Du spielst rechts. Links spielt das Spiel mit.' : '';
    Wertung.kleinZeigen($('wahl-sterne'), [rekordWert(lied, STUFE_ID)]);
    einpassen();
  }
  function wahlKnopf(box, id, html, tun) {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'stufe-knopf';
    knopf.dataset.id = id;
    knopf.innerHTML = html;
    knopf.addEventListener('click', function () { wartenBeenden(); tun(id); });
    box.appendChild(knopf);
  }
  function stufeAufbauen() {
    // "Klavier" behält eine schon gewählte Hand; ein Tipp auf eine Hand schaltet gleich auf Klavier um.
    wahlKnopf($('stufe-wahl'), 'leicht', '5 Tasten', stufeWaehlen);
    wahlKnopf($('stufe-wahl'), 'klavier', 'Klavier', function () { if (!(einstellen ? STUFEN[wunschStufe] : stufe).klaviatur) stufeWaehlen('klavier'); });
    const L = '<i class="zeichen-l">L</i>', R = '<i class="zeichen-r">R</i>';
    wahlKnopf($('hand-wahl'), 'links', L + '<span>Linke Hand</span>', stufeWaehlen);
    wahlKnopf($('hand-wahl'), 'beide', L + '<span>Beide Hände</span>' + R, stufeWaehlen);
    wahlKnopf($('hand-wahl'), 'klavier', '<span>Rechte Hand</span>' + R, stufeWaehlen);
    let gespeichert = null;
    try { gespeichert = localStorage.getItem(STUFE_KEY); } catch (e) { /* ignorieren */ }
    stufeWaehlen(gespeichert);
  }

  // ---------- Melodie wählen ----------
  function melodieAufbauen() {
    const zeigen = function () {
      Array.prototype.forEach.call($('melodie-wahl').children, function (b) {
        b.classList.toggle('gewaehlt', (b.dataset.id === 'an') === mitMelodie);
        b.setAttribute('aria-pressed', (b.dataset.id === 'an') === mitMelodie ? 'true' : 'false');
      });
    };
    const waehlen = function (id) {
      mitMelodie = id === 'an';
      try { localStorage.setItem(MELODIE_KEY, id); } catch (e) { /* ignorieren */ }
      zeigen();
    };
    wahlKnopf($('melodie-wahl'), 'an', 'Mit Melodie', waehlen);
    wahlKnopf($('melodie-wahl'), 'aus', 'Nur Begleitung', waehlen);
    zeigen();
  }
  function tempoAufbauen() {
    TEMPO_WAHL.forEach(function (id) {
      wahlKnopf($('tempo-wahl'), id, TEMPI[id].name, function () {
        tempoWunsch = id;
        try { localStorage.setItem(TEMPO_KEY, id); } catch (e) { /* ignorieren */ }
        stufeAnwenden();
      });
    });
  }

  Hintergruende.start($('grund'));
  liedAufbauen();
  stufeAufbauen();
  tempoAufbauen();
  melodieAufbauen();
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
      stufe: function () { return STUFE_ID; },
      hoeren: function () { return hoeren; },
      karaoke: function () { return karaoke ? { zeilen: zeilen, nr: zeileNr, strophen: strophen } : null; },
      punkte: function () { return anzahl; }
    };
  }
  // ---------- Bestenliste mit Namen (js/rekorde.js) ----------
  // Je Lied und Einstellung eine Liste, erreichbar nur vom Lied aus. Beim Klaviertraining zählt auch das Tempo.
  function listenName(id, st, tempo) { return id + '-' + st + (tempo === 'normal' ? '' : '-' + tempo); }
  const listen = {}, gruppen = [];
  LIEDER.forEach(function (l) {
    (l.gruppe === UEBEN ? TEMPO_WAHL : ['normal']).forEach(function (tempo) {
      const b = {};
      ['leicht', 'klavier', 'links', 'beide'].forEach(function (st) {
        if (braucht(st) && !l.linke) return;
        const k = listenName(l.id, st, tempo);
        b[k] = st === 'klavier' ? 'Rechte Hand' : STUFEN[st].name; listen[k] = { lied: l, stufe: st, tempo: tempo };
      });
      gruppen.push({ titel: tempo === 'normal' ? l.name : [l.name, TEMPI[tempo].name], bereiche: b });
    });
  });
  const rekorde = window.Rekorde.neu({
    spiel: 'rhythmus', titel: 'Rhythmus', gruppen: gruppen, min: 1, max: 99999,
    gueltig: function (b, w) { const x = listen[b]; if (!x.max) x.max = 2 * notenZahl(x.lied, x.stufe); return w <= x.max; },
    text: function (w) { return w === 1 ? '1 Punkt' : w + ' Punkte'; },
    alt: function (b) { const x = listen[b], r = Wertung.rekordLesen(x.lied.id, rekordStufe(x.stufe, x.tempo), 1); return r ? [[r, '']] : []; },
    starten: function (b) {
      const x = listen[b];
      if (x.lied.gruppe !== gruppe) gruppeZeigen(x.lied.gruppe);
      if (x.lied.gruppe === UEBEN) { tempoWunsch = x.tempo; try { localStorage.setItem(TEMPO_KEY, x.tempo); } catch (e) { /* ignorieren */ } }
      liedWaehlen(x.lied.id); stufeWaehlen(x.stufe); starten(false);
    },
    da: function () { return !$('ergebnis-schirm').hidden; }
  });
  ['liste-knopf', 'e-liste-knopf'].forEach(function (k) {
    $(k).addEventListener('click', function () { if (performance.now() - wahlTipp > 400) { wartenBeenden(); rekorde.zeigen(listenName(lied.id, STUFE_ID, tempoId)); } });
  });
  window.RhythmusTest = { phase: function () { return phase; }, beenden: function (p) { punkte = p; ende(); } };   // nur für das Prüfwerkzeug
  klavierLaden();
  groesse();
  pauseAktualisieren();
  rekorde.bereit();
})();
