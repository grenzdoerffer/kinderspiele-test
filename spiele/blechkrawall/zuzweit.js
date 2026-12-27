// Blechkrawall zu zweit, Oberfläche und Ablauf: Code erstellen oder eingeben, jeder wählt seinen Roboter, Kampf, Ergebnis.
// Die Verbindung selbst macht verbindung.js, den gemeinsamen Kampf rechnet gleichlauf.js, gezeichnet wird in spiel.js.
// Ins Netz geht erst etwas nach einem Tipp auf "Code erstellen" oder "Verbinden".
// Gerät 1 (es hat den Code erstellt) kämpft links, wählt die Arena und gibt den Start. Gerät 2 kämpft rechts.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const GERAETE = 2;
  const SENDEN_MS = 12;          // nicht öfter als etwa 80-mal je Sekunde, auch bei schnellen Bildschirmen
  const VERSION = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([\d.]+)/) || [])[1] || '';
  const TEXTE = {
    vermittlung: 'Das hat nicht geklappt. Ist das Internet an?',
    code: 'Diesen Code gibt es nicht oder er ist abgelaufen.',
    gesperrt: 'Zu viele falsche Codes. Bitte 10 Minuten warten.',
    direkt: 'Die Geräte finden sich nicht. Sind beide im selben WLAN?',
    verloren: 'Die Verbindung ist weg.',
    beendet: 'Das andere Gerät hat die Verbindung beendet.',
    fehlt: 'Das andere Gerät ist kurz weg. Es wird gesucht.',
    version: 'Auf einem Gerät ist noch das alte Spiel. Bitte auf beiden ganz schließen und neu öffnen.',
    bilder: 'Die Bilder laden nicht. Bitte noch einmal versuchen.'
  };
  const hat = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

  // spiel: { zeige(schirm), offen() -> schirm, hole(k), merke(k, v), farbe(art), knoepfe(...), kopf(id), laden(arena, arten),
  //          kampf({ spiel, gl, ich, farben }), schluss() räumt den Kampf ab, ergebnis() füllt das Ergebnis neu, start(),
  //          anhalten() Pause auf beiden Geräten }
  function neu(spiel) {
    const el = id => document.getElementById(id);
    let v = null, verbunden = false, nummer = 0, codeTakt = 0, pingTakt = 0;
    let eingabe = '', suche = false;
    let fehlt = false, uebersicht = false;  // das andere Gerät antwortet gerade nicht; Bild "Ihr seid noch verbunden" ist offen
    let phase = 'aus';                   // aus, wahl (verbunden, kein Kampf), laden, kampf, ziel
    let runde = 0, gl = null, zeiten = [], mehr = 0, gesendet = 0, gefragt = 0;
    let anderer = null;                  // { roboter, farbe, fertig, da }
    let ichFertig = false, hinweis = '';
    const lies = (k, gueltig, sonst) => { const w = spiel.hole(k); return hat(gueltig, w) ? w : sonst; };
    let roboter = lies('duell.roboter', BK.ROBOTER, lies('roboter', BK.ROBOTER, 'bo')), arena = lies('duell.arena', BK.ARENEN, 'dock');

    function melde(text) { for (const m of document.querySelectorAll('.zz .zz-meldung')) m.textContent = text || ''; }
    const sicher = m => { if (v && verbunden) v.sendenSicher(m); };

    // ---------- Verbindung ----------
    function trennen() {
      if (v) { const alt = v; v = null; alt.schliessen(); }
      verbunden = false; suche = false; fehlt = false; uebersicht = false;
      clearInterval(codeTakt); clearInterval(pingTakt);
    }

    function verbindungNeu() {
      trennen(); melde('');
      const meine = Verbindung.neu({
        hoechstens: GERAETE,
        halten: true,
        beiUnterbrochen() { if (v === meine && verbunden) { fehlt = true; stoerung(); } },
        beiWieder() { if (v === meine && verbunden) { fehlt = false; stoerung(); } },
        beiCode(code, sekunden) {
          if (v !== meine) return;
          const bis = Date.now() + sekunden * 1000;
          el('zz-code-zahl').textContent = code;
          const zeit = () => {
            const rest = Math.max(0, Math.ceil((bis - Date.now()) / 1000)), s = rest % 60;
            el('zz-code-text').textContent = 'Gib den Code auf dem anderen Gerät ein. Noch ' + Math.floor(rest / 60) + ':' + (s < 10 ? '0' : '') + s;
          };
          zeit(); codeTakt = setInterval(zeit, 500);
        },
        beiDazu() { if (v === meine && meine.nummer() === 1 && meine.teilnehmer().length === GERAETE) meine.los(); },
        beiLos() { if (v === meine) stehtBereit(meine.nummer()); },
        beiNachricht(m) { if (v === meine && verbunden && m && typeof m === 'object') nachricht(m); },
        beiFehlversuch(art) { if (v === meine) melde(TEXTE[art]); },
        beiWeg(n, grund) { if (v === meine && verbunden) ende(grund || 'verloren'); },
        beiCodeZu(grund) { if (v === meine && grund !== 'voll') ende('code'); },
        beiFehler(art) { if (v === meine) ende(art); }
      });
      v = meine;
      return meine;
    }

    function stehtBereit(n) {
      clearInterval(codeTakt);
      verbunden = true; suche = false; nummer = n; runde = 0; zeiten = []; mehr = 0;
      anderer = { roboter: 'bo', farbe: 'original', fertig: false, da: true };
      // Gerät 1 misst die Laufzeit, solange nicht gekämpft wird
      if (n === 1) pingTakt = setInterval(() => { if (phase !== 'kampf') v.senden({ a: 'ping', s: performance.now() }); }, 200);
      sicher({ a: 'hallo', v: VERSION });
      zurWahl('');
    }

    // Das andere Gerät schweigt oder ist wieder da. Die Verbindung sucht es von selbst (verbindung.js, "halten"). Der Kampf steht
    // ohnehin, weil die Knöpfe des anderen fehlen. Danach geht es nicht plötzlich los, sondern aus der Pause heraus.
    function stoerung() {
      if (phase === 'wahl' || phase === 'laden') fuelle();
      else if (phase === 'kampf') { if (fehlt) spiel.anhalten(); }
      else if (phase === 'ziel') spiel.ergebnis();
    }

    // Die Verbindung ist zu Ende. Das Ergebnis bleibt stehen, ein laufender Kampf ist vorbei.
    function ende(art) {
      const warEingabe = spiel.offen() === 'zz-eingabe';
      trennen();
      if (phase === 'ziel') { if (gl) gl.allein(); spiel.ergebnis(); return; }
      spiel.schluss();
      gl = null; phase = 'aus';
      if (warEingabe) { eingabe = ''; zeigeEingabe(); } else spiel.zeige('zz-start');
      melde(TEXTE[art] || TEXTE.verloren);
    }

    // ---------- Nachrichten ----------
    function nachricht(m) {
      if (m.a === 'e') { if (gl && m.k === runde) { gl.empfange(m); abgleichen(); } return; }
      if (m.a === 'ping') { v.senden({ a: 'pong', s: m.s }); return; }
      if (m.a === 'pong') { const z = performance.now() - m.s; if (z >= 0 && z < 5000) { zeiten.push(z); if (zeiten.length > 25) zeiten.shift(); } return; }
      if (m.a === 'hallo') { if (m.v !== VERSION) ende('version'); return; }
      if (m.a === 'wahl') {
        if (hat(BK.ROBOTER, m.r)) anderer.roboter = m.r;
        anderer.farbe = hat(BK.FARBEN, m.f) ? m.f : 'original';
        anderer.fertig = m.b === true;
        if (nummer === 2 && hat(BK.ARENEN, m.ar)) arena = m.ar;
        if (anderer.fertig) hinweis = '';
        if (phase === 'wahl') fuelle();
        return;
      }
      if (m.a === 'start') {
        if (nummer !== 2 || !Number.isInteger(m.k) || m.k <= runde || !Array.isArray(m.r) || !m.r.every(r => hat(BK.ROBOTER, r)) || !hat(BK.ARENEN, m.ar)) return;
        // inzwischen zurückgegangen und noch nicht wieder bereit
        if (phase === 'wahl' && !ichFertig) { runde = m.k; sicher({ a: 'raus', k: m.k }); return; }
        beginne(m);
        return;
      }
      if (m.k !== runde) return;                           // gehört zu einem früheren Kampf
      if (m.a === 'raus') {
        anderer.da = false;
        if (phase === 'kampf' || phase === 'laden') { spiel.schluss(); zurWahl('Das andere Gerät ist zurückgegangen.'); }
        else if (phase === 'ziel') { if (gl) gl.allein(); spiel.ergebnis(); }
      } else if (m.a === 'wunsch') { if (nummer === 1 && phase === 'ziel') starten(); }
      else if (m.a === 'abgleich') { if (nummer === 1 && gl) sicher(Object.assign({ a: 'stand', k: runde }, gl.stand())); }
      else if (m.a === 'stand') { if (nummer === 2 && gl && typeof m.s === 'string') gl.uebernimm(m.t, m.s); }
    }
    // Gerät 2: Prüfsumme anders? Dann den Stand von Gerät 1 holen (höchstens einmal je Sekunde)
    function abgleichen() {
      if (nummer !== 2 || !gl.abweichung() || performance.now() - gefragt < 1000) return;
      gefragt = performance.now();
      sicher({ a: 'abgleich', k: runde });
    }

    // ---------- Kampf ----------
    // Nur Gerät 1
    function starten() {
      if (nummer !== 1 || !verbunden || fehlt || (phase !== 'wahl' && phase !== 'ziel') || (phase === 'wahl' && !anderer.fertig)) return;
      if (gl && gl.stockungen() > 15) mehr = Math.min(4, mehr + 2);          // hat es oft gehakt, etwas mehr Vorlauf
      const m = { a: 'start', k: runde + 1, saat: (Date.now() % 1000000) + 1, ar: arena, r: [roboter, anderer.roboter],
        f: [spiel.farbe(roboter), anderer.farbe], d: Math.min(16, BK.Gleichlauf.verzugFuer(zeiten) + mehr) };
      sicher(m);
      beginne(m);
    }

    function beginne(m) {
      const war = phase;
      runde = m.k; phase = 'laden'; uebersicht = false; ichFertig = false; gefragt = 0;
      anderer.fertig = false; anderer.da = true;
      const s = BK.Logik.neuDuell(m.r[0], m.r[1], m.saat, m.ar);
      // Ab jetzt kommen schon Knöpfe des anderen Geräts an, auch wenn hier noch Bilder laden
      gl = BK.Gleichlauf.neu(s, nummer - 1, Math.max(4, Math.min(20, m.d | 0)));
      const meins = gl;
      if (war === 'wahl') fuelle();
      spiel.laden(m.ar, m.r).then(() => {
        if (gl !== meins || phase !== 'laden') return;
        phase = 'kampf';
        spiel.kampf({ spiel: s, gl: gl, ich: nummer - 1, farben: m.f });
        if (fehlt) spiel.anhalten();
      }, () => {
        if (gl !== meins || phase !== 'laden') return;
        sicher({ a: 'raus', k: runde });
        spiel.schluss();
        zurWahl(TEXTE.bilder);
      });
    }

    // Einmal je Bild nach dem Rechnen
    function nachBild() {
      const j = performance.now();
      if (!verbunden || !gl || j - gesendet < SENDEN_MS) return;
      gesendet = j;
      v.senden(Object.assign({ a: 'e', k: runde }, gl.paket()));
    }

    function nochmal() {
      if (phase !== 'ziel' || !verbunden || fehlt || !anderer.da) return;
      if (nummer === 1) starten(); else sicher({ a: 'wunsch', k: runde });
    }

    // ---------- Bildschirme ----------
    // Verbunden, kein Kampf: jeder wählt seinen Roboter, Gerät 1 dazu die Arena
    function zurWahl(text) {
      phase = 'wahl'; gl = null; uebersicht = false; ichFertig = false; hinweis = text;
      sagWahl();
      spiel.zeige('zz-wahl');
    }
    function sagWahl() {
      const m = { a: 'wahl', r: roboter, f: spiel.farbe(roboter), b: ichFertig };
      if (nummer === 1) m.ar = arena;
      sicher(m);
    }
    function fuelle() {
      const laedt = phase === 'laden', erstes = nummer === 1;
      spiel.knoepfe(el('zz-roboter'), BK.ROBOTER, roboter, (r, id) => spiel.kopf(id) + '<b>' + r.name + '</b>', id => {
        if (phase !== 'wahl') return;
        roboter = id; spiel.merke('duell.roboter', id); ichFertig = false; hinweis = '';
        sagWahl(); fuelle();
      });
      spiel.knoepfe(el('zz-arena'), BK.ARENEN, arena, a => '<b>' + a.name + '</b><small>' + a.beschreibung + '</small>', id => {
        if (phase !== 'wahl' || !erstes) return;
        arena = id; spiel.merke('duell.arena', id); sagWahl(); fuelle();
      }, id => !erstes && id !== arena);
      el('zz-gegner').textContent = 'Du kämpfst ' + (erstes ? 'links' : 'rechts') + '. Gegenüber: ' + BK.ROBOTER[anderer.roboter].name;
      const b = el('zz-los');
      b.textContent = laedt ? 'Lädt ...' : erstes ? 'Start' : ichFertig ? 'Bereit ✓' : 'Bereit';
      b.disabled = laedt || fehlt || (erstes ? !anderer.fertig : ichFertig);
      if (uebersicht) return melde(fehlt ? TEXTE.fehlt : '');
      melde(fehlt ? TEXTE.fehlt : hinweis || (laedt ? '' : erstes ? (anderer.fertig ? 'Das andere Gerät ist bereit.' : 'Das andere Gerät wählt noch.') : ichFertig ? 'Gleich geht es los. Das andere Gerät startet.' : ''));
      if (phase === 'wahl') spiel.laden(arena, [roboter, anderer.roboter]).catch(() => {});
    }

    function oeffnen() {
      trennen();
      phase = 'aus'; gl = null;
      melde('');
      spiel.zeige('zz-start');
    }

    // "Zurück" aus Kampf oder Ergebnis: eine Stufe, die Verbindung bleibt. Aus der Roboterwahl zum Bild
    // "Ihr seid noch verbunden", erst dessen "Zurück" beendet die Verbindung.
    function zurueck() {
      if (phase === 'wahl') { ichFertig = false; hinweis = ''; uebersicht = true; sagWahl(); fuelle(); spiel.zeige('zz-verbunden'); return; }
      if (phase === 'laden' || phase === 'kampf' || phase === 'ziel') sicher({ a: 'raus', k: runde });
      if (verbunden) return zurWahl('');
      phase = 'aus'; gl = null;
      spiel.zeige('zz-start');
      melde(TEXTE.verloren);
    }

    function zeigeEingabe() {
      el('zz-eingabe-zahl').textContent = (eingabe + '····').slice(0, 4);
      el('zz-verbinden').disabled = eingabe.length !== 4 || suche;
      el('zz-verbinden').textContent = suche ? 'Verbinde ...' : 'Verbinden';
    }
    function taste(t) {
      if (suche) return;
      if (t === 'weg') eingabe = eingabe.slice(0, -1); else if (eingabe.length < 4) eingabe += t;
      melde(''); zeigeEingabe();
    }
    function verbinden() {
      if (eingabe.length !== 4 || suche) return;
      const meine = verbindungNeu();
      suche = true;
      zeigeEingabe();
      meine.beitreten(eingabe);
    }

    const klick = (id, tue) => el(id).addEventListener('click', tue);
    klick('zz-erstellen', () => {
      const meine = verbindungNeu();
      el('zz-code-zahl').textContent = '····';
      el('zz-code-text').textContent = 'Einen Moment ...';
      spiel.zeige('zz-code');
      meine.einladen();
    });
    klick('zz-eingeben', () => { eingabe = ''; melde(''); zeigeEingabe(); spiel.zeige('zz-eingabe'); });
    klick('zz-verbinden', verbinden);
    klick('zz-los', () => {
      if (phase !== 'wahl') return;
      BK.Vollbild.hinein();                 // nur am PC, und nur aus einem Klick heraus möglich
      if (nummer === 1) return starten();
      ichFertig = true; hinweis = ''; sagWahl(); fuelle();
    });
    klick('zz-start-zurueck', spiel.start);
    for (const id of ['zz-code-zurueck', 'zz-eingabe-zurueck', 'zz-verbunden-zurueck']) klick(id, oeffnen);
    klick('zz-wahl-zurueck', zurueck);
    klick('zz-weiter', () => zurWahl(''));
    for (const t of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'weg']) {
      const b = document.createElement(t ? 'button' : 'span');
      if (t) {
        b.type = 'button'; b.dataset.t = t; b.textContent = t === 'weg' ? '⌫' : t;
        if (t === 'weg') b.setAttribute('aria-label', 'Löschen');
        b.addEventListener('click', () => taste(t));
      }
      el('zz-tasten').appendChild(b);
    }
    wurzel.addEventListener('keydown', e => {
      if (spiel.offen() !== 'zz-eingabe' || e.repeat) return;
      if (/^[0-9]$/.test(e.key)) taste(e.key);
      else if (e.key === 'Backspace') taste('weg');
      else if (e.key === 'Enter') { e.preventDefault(); verbinden(); }
    });

    return {
      oeffnen: oeffnen, zurueck: zurueck, nochmal: nochmal, nachBild: nachBild,
      fuelle: () => { if (anderer) fuelle(); },
      zuEnde: () => { phase = 'ziel'; },
      // Für das Ergebnisbild: warum es kein "Nochmal" gibt (leer = es gibt eins)
      grund: () => !verbunden ? 'Die Verbindung ist weg.' : fehlt ? TEXTE.fehlt : !anderer.da ? 'Das andere Gerät ist zurückgegangen.' : '',
      fehlt: () => fehlt,
      zustand: () => ({ phase: phase, nummer: nummer, runde: runde, zeiten: zeiten.slice() })
    };
  }

  BK.ZuZweit = { neu: neu };
})(window);
