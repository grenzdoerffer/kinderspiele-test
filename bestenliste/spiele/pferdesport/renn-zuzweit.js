// Galopprennen und Hindernisrennen zu zweit, Ablauf: Code erstellen oder eingeben, Pferd und Trikot wählen, gemeinsamer Start, Ergebnis.
// Die Verbindung macht verbindung.js (unveränderte Kopie aus der Verbindungsprobe), gerechnet wird in renn-duell.js,
// Rennen und Startbild bleiben in renn-spiel.js. Ins Netz geht erst etwas nach einem Tipp auf "Code erstellen" oder "Verbinden".
// Gerät 1 (es hat den Code erstellt) wählt Rennen und Stufe und gibt den Start.
// Die Verbindung hält über viele Rennen und kurze Unterbrechungen ("halten" in verbindung.js). Antwortet ein Gerät nicht oder
// liegt es im Hintergrund, macht ein laufendes Rennen von selbst Pause.
(function (wurzel) {
  'use strict';
  const D = wurzel.RennDaten, R = wurzel.Renn, Duell = wurzel.RennDuell;
  const ZAEHLEN = 2.4;           // Sekunden, wie allein: 3, 2, 1, Los
  const VORLAUF = 800;           // Millisekunden zwischen Startsignal und Zählen
  const NACH_PAUSE = 2300;       // Millisekunden: 3, 2, 1 nach einer Pause, samt Weg der Nachricht
  const SENDEN_MS = 45;
  const VERSION = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([\d.]+)/) || [])[1] || '';
  const TEXTE = {
    vermittlung: 'Das hat nicht geklappt. Ist das Internet an?',
    code: 'Diesen Code gibt es nicht oder er ist abgelaufen.',
    gesperrt: 'Zu viele falsche Codes. Bitte 10 Minuten warten.',
    direkt: 'Die Geräte finden sich nicht. Sind beide im selben WLAN? Android-Gerät dabei? Dort in den Einstellungen unter Apps, Chrome, Berechtigungen „Geräte in der Nähe“ zulassen.',
    verloren: 'Die Verbindung ist weg.',
    beendet: 'Das andere Gerät hat die Verbindung beendet.',
    version: 'Auf einem Gerät ist noch das alte Spiel. Bitte auf beiden ganz schließen und neu öffnen.'
  };
  const WEG = 'Das andere Gerät ist kurz weg. Es wird gesucht.';
  const SCHIRME = ['zz-spiel', 'zz-start', 'zz-verbunden', 'zz-code', 'zz-eingabe'];
  const stufen = function (hindernis) { return hindernis === true ? R.HUERDEN : R.STUFEN; };
  const echt = function (id) { return D.ORTE.filter(function (o) { return o.bahn && o.id === id; })[0]; };      // echte Rennbahn mit eigenem Verlauf
  const zahl = function (n, bis) { return typeof n === 'number' && Math.floor(n) === n && n >= 0 && n < bis; };

  // spiel: { wahl() -> {p, t, s, h}, setzen(p, t), startbild(text), einzeln(), laden(paare, fertig), losreiten(duell),
  //          hinweis(text), ergebnis(), anhalten(an), pauseText(text), ladeText(text) }
  function neu(spiel) {
    const el = function (id) { return document.getElementById(id); };
    let v = null, verbunden = false, ich = 0, uhr = null, versatz = 0, uhrTakt = 0, codeTakt = 0;
    let eingabe = '', suche = false, schirm = '';
    let phase = 'aus';                       // aus, wahl (verbunden, kein Rennen), laden, rennen, ergebnis
    let runde = 0, duell = null, start = null, startUm = 0, gesendet = 0, bereit = 0;
    let er = null;                           // das andere Gerät: { p, t, s, reitet, bereit }
    let pause = null;                        // { t: eigener Schritt, er: Schritt des anderen Geräts, will: "Weiter" ist schon getippt }
    let weiterBei = 0;                       // nach einer Pause: bei diesem Schritt geht es weiter
    let fehlt = false;                       // das andere Gerät antwortet gerade nicht
    const vonAuswahl = /[?&]zuzweit\b/.test(location.search);

    // Die Uhr des Geräts, nicht performance.now(): Die bliebe stehen, solange das Gerät schläft
    const jetzt = function () { return Date.now() + versatz; };
    const sicher = function (m) { if (v && verbunden) v.sendenSicher(m); };
    function zeige(id) { schirm = id; SCHIRME.forEach(function (s) { el(s).hidden = s !== id; }); }
    function melde(text) { SCHIRME.forEach(function (s) { el(s).querySelector('.zz-meldung').textContent = text || ''; }); }

    // ---------- Verbindung ----------
    function trennen() {
      if (v) { const alt = v; v = null; alt.schliessen(); }
      verbunden = false; suche = false; fehlt = false;
      clearInterval(uhrTakt); clearInterval(codeTakt);
    }

    function verbindungNeu() {
      trennen();
      melde('');
      const meine = Verbindung.neu({
        hoechstens: 2,
        halten: true,
        beiUnterbrochen: function () { if (v === meine && verbunden) { fehlt = true; stoerung(); } },
        beiWieder: function () { if (v === meine && verbunden) { fehlt = false; stoerung(); } },
        beiCode: function (code, sekunden) {
          if (v !== meine) return;
          const ende = Date.now() + sekunden * 1000;
          el('zz-code-zahl').textContent = code;
          const zeit = function () {
            const rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000)), s = rest % 60;
            el('zz-code-text').textContent = 'Gib den Code auf dem anderen Gerät ein. Noch ' + Math.floor(rest / 60) + ':' + (s < 10 ? '0' : '') + s;
          };
          zeit();
          codeTakt = setInterval(zeit, 500);
        },
        beiDazu: function () { if (v === meine && meine.nummer() === 1) meine.los(); },
        beiLos: function () { if (v === meine) stehtBereit(meine.nummer()); },
        beiNachricht: function (m) { if (v === meine && verbunden && m && typeof m === 'object') nachricht(m); },
        beiFehlversuch: function (art) { if (v === meine) melde(TEXTE[art]); },
        beiWeg: function (n, grund) { if (v === meine && verbunden) ende(grund || 'verloren'); },
        beiCodeZu: function (grund) { if (v === meine && grund !== 'voll') ende('code'); },
        beiFehler: function (art) { if (v === meine) ende(art); }
      });
      v = meine;
      return meine;
    }

    function stehtBereit(nummer) {
      clearInterval(codeTakt);
      verbunden = true; suche = false;
      ich = nummer; runde = 0;
      er = { p: -1, t: -1, s: '', h: false, o: '', reitet: false, bereit: 0 };
      uhr = Duell.uhr(); versatz = 0;
      if (ich !== 1) {
        const fragen = function () { if (v && phase !== 'rennen') v.senden({ a: 'uhr', s: Date.now() }); };
        fragen();
        uhrTakt = setInterval(function () { if (uhr.proben < 12 || Math.random() < 0.2) fragen(); }, 200);
      }
      sicher({ a: 'hallo', v: VERSION });
      zurWahl('');
      wahlSenden();
    }

    // Das andere Gerät schweigt oder ist wieder da. Die Verbindung sucht es von selbst; ein Rennen wartet so lange.
    function stoerung() {
      if (phase === 'wahl') wahlZeigen('');
      else if (phase === 'laden') spiel.ladeText(fehlt ? WEG : 'Gleich geht es los ...');
      else if (phase === 'ergebnis') spiel.ergebnis();
      else if (phase === 'rennen') {
        if (fehlt) anhalten();
        if (pause) spiel.pauseText(fehlt ? WEG : 'Das andere Gerät ist wieder da.');
      }
    }

    // Die Verbindung ist zu Ende. Ein laufendes Rennen geht allein weiter.
    function ende(art) {
      const war = phase, warEingabe = schirm === 'zz-eingabe';
      trennen();
      if (war === 'rennen') { alleinWeiter((TEXTE[art] || TEXTE.verloren) + ' Du reitest allein zu Ende.'); return; }
      if (war === 'ergebnis') { spiel.ergebnis(); return; }
      phase = 'aus';
      spiel.einzeln();
      if (warEingabe) { eingabe = ''; zeigeEingabe(); } else zeige('zz-start');
      melde(TEXTE[art] || TEXTE.verloren);
    }
    function alleinWeiter(text) {
      er.reitet = false;
      duell.allein();
      if (pause) spiel.pauseText(text); else spiel.hinweis(text);      // aus der Pause geht es erst mit "Weiter"
    }

    // ---------- Nachrichten ----------
    function nachricht(m) {
      if (m.a === 'uhr') { v.senden({ a: 'uhrzeit', s: m.s, h: Date.now() }); return; }
      if (m.a === 'uhrzeit') { if (ich !== 1 && phase !== 'rennen') { uhr.probe(m.s, m.h, Date.now()); versatz = uhr.versatz; } return; }
      if (m.a === 'hallo') { if (m.v !== VERSION) ende('version'); return; }
      if (m.a === 'wahl') {
        if (!zahl(m.p, D.PFERDE.length) || !zahl(m.t, D.TRIKOTS.length) || !stufen(m.h)[m.s]) return;
        er.p = m.p; er.t = m.t; er.s = m.s; er.h = m.h === true; er.o = !er.h && echt(m.o) ? m.o : '';
        if (ich !== 1) ausweichen();
        if (phase === 'wahl') wahlZeigen('');
        return;
      }
      if (m.a === 'start') { if (ich !== 1 && (phase === 'wahl' || phase === 'ergebnis') && startGueltig(m)) beginne(m); return; }
      if (m.a === 'wunsch') { if (ich === 1) starten(); return; }
      if (m.id !== runde) return;                          // gehört zu einem früheren Rennen
      if (m.a === 'e') { if (duell) duell.empfangen(m.d); }
      else if (m.a === 'bereit') { er.bereit = runde; pruefeBereit(); }
      else if (m.a === 'los') { if (ich !== 1 && phase === 'laden') losgeht(m.um); }
      else if (m.a === 'fertig') { if (duell) duell.empfangen(m.d); er.reitet = false; auffrischen(); }
      else if (m.a === 'raus') {
        if (duell && m.d) duell.empfangen(m.d);
        if (phase === 'laden') { sicher({ a: 'raus', id: runde }); er.reitet = false; zurWahl('Das andere Gerät ist zurückgegangen.'); }
        else if (phase === 'rennen') alleinWeiter('Das andere Gerät hat aufgehört.' + (duell.schau().pferde[2 - ich].raus ? '' : ' Sein Pferd läuft weiter.'));
        else { er.reitet = false; auffrischen(); }
      }
      else if (m.a === 'pause') {
        if (phase !== 'rennen' || !zahl(m.t, 1e6)) return;
        if (!pause) { anhalten(); spiel.pauseText('Das andere Gerät hat angehalten.'); }
        pause.er = m.t;
        if (pause.will) weitermachen();
      }
      else if (m.a === 'weiterwunsch') { if (ich === 1) weitermachen(); }
      else if (m.a === 'weiter') { if (ich !== 1 && pause && typeof m.st === 'number' && isFinite(m.st) && zahl(m.t, 1e6)) { startUm = m.st; weiterBei = m.t; weiter(); } }
    }
    function auffrischen() {
      if (phase === 'ergebnis') spiel.ergebnis();
      if (phase === 'wahl') wahlZeigen('');
    }

    // ---------- Wahl ----------
    function wahlSenden() { const w = spiel.wahl(); sicher({ a: 'wahl', p: w.p, t: w.t, s: w.s, h: w.h, o: w.o }); }
    // Beide dasselbe gewählt: Gerät 1 behält es, Gerät 2 bekommt das nächste freie.
    function ausweichen() {
      const w = spiel.wahl(), p = w.p === er.p ? (w.p + 1) % D.PFERDE.length : w.p, t = w.t === er.t ? (w.t + 1) % D.TRIKOTS.length : w.t;
      if (p !== w.p || t !== w.t) { spiel.setzen(p, t); wahlSenden(); }
    }
    function zurWahl(text) {
      phase = 'wahl'; duell = null; pause = null;
      zeige('');
      wahlZeigen(text);
    }
    // Nur die Texte auffrischen, "Ihr seid noch verbunden" bleibt dabei offen
    function wahlZeigen(text) {
      el('zz-verbunden').querySelector('.zz-meldung').textContent = fehlt ? WEG : er.reitet ? 'Das andere Gerät reitet noch.' : '';
      spiel.startbild(text || (fehlt ? WEG : er.reitet ? 'Das andere Gerät reitet noch.' : ich === 1 ? 'Verbunden! Wählt aus, dann tippe auf Start.' : 'Verbunden! Das andere Gerät wählt das Rennen und startet.'));
    }

    // ---------- Rennen ----------
    function startGueltig(m) {
      const einmalig = function (i, bis) {
        const l = m.paare.map(function (p) { return p[i]; });
        return l.every(function (n, k) { return zahl(n, bis) && l.indexOf(n) === k; });
      };
      return zahl(m.id, 1e6) && zahl(m.saat, 1e9) && !!stufen(m.h)[m.stufe] && (m.o === '' || (m.h !== true && !!echt(m.o))) && Array.isArray(m.paare) && m.paare.length === 6 &&
        m.paare.every(Array.isArray) && einmalig(0, D.PFERDE.length) && einmalig(1, D.TRIKOTS.length);
    }
    // Nur Gerät 1. Es würfelt auch das Aussehen der Computerpferde, damit beide dasselbe sehen.
    function starten() {
      if (ich !== 1 || !verbunden || (phase !== 'wahl' && phase !== 'ergebnis') || er.reitet || er.p < 0 || fehlt) return false;
      const w = spiel.wahl(), misch = function (l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
      const ordnen = function (n, meins, seins) {
        const rest = misch(Array.from({ length: n }, function (x, i) { return i; }).filter(function (i) { return i !== meins && i !== seins; }));
        return [meins, seins === meins ? rest.pop() : seins].concat(rest);
      };
      const p = ordnen(D.PFERDE.length, w.p, er.p), t = ordnen(D.TRIKOTS.length, w.t, er.t);
      const m = { a: 'start', id: runde + 1, saat: Math.floor(Math.random() * 1e9), stufe: w.s, h: w.h, o: w.o, paare: p.map(function (n, i) { return [n, t[i]]; }) };
      sicher(m);
      beginne(m);
      return true;
    }
    function beginne(m) {
      runde = m.id; start = m; phase = 'laden'; duell = null; pause = null; bereit = 0;
      er.reitet = true; er.bereit = 0;
      zeige('');
      spiel.laden(m.paare.map(function (p) { return { pferd: D.PFERDE[p[0]], trikot: D.TRIKOTS[p[1]] }; }), function () {
        if (runde !== m.id || phase !== 'laden') return;
        bereit = m.id;
        sicher({ a: 'bereit', id: m.id });
        pruefeBereit();
      });
    }
    function pruefeBereit() {
      if (phase !== 'laden' || ich !== 1 || bereit !== runde || er.bereit !== runde) return;
      const um = jetzt() + VORLAUF;
      sicher({ a: 'los', id: runde, um: um });
      losgeht(um);
    }
    function losgeht(um) {
      // Sicherheitsnetz, falls die Uhren nicht abgeglichen werden konnten
      startUm = typeof um === 'number' && um - jetzt() < 5000 && jetzt() - um < 180000 ? um : jetzt() + VORLAUF;     // auch nachgeliefert nach einer Unterbrechung
      phase = 'rennen'; gesendet = 0; weiterBei = 0;
      duell = Duell.neu(start.stufe, start.saat, ich - 1, start.h, start.o ? echt(start.o).bahn : undefined);
      spiel.losreiten(duell);
      if (fehlt) stoerung();
    }
    // Sekunden seit Beginn des Zählens (in der Pause bleibt sie stehen)
    function zeit() { return ((pause ? pause.seit : jetzt()) - startUm) / 1000; }
    function schicken(sofort) {
      const j = performance.now();
      if (!verbunden || !duell || phase !== 'rennen' || (!sofort && j - gesendet < SENDEN_MS)) return;
      gesendet = j;
      v.senden({ a: 'e', id: runde, d: duell.paket() });
    }
    // Das Rennen ist entschieden. Das letzte Paket kommt sicher an, damit auch das andere Gerät abschließen kann.
    function fertig() {
      phase = 'ergebnis';
      sicher({ a: 'fertig', id: runde, d: duell.paket() });
    }

    // ---------- Pause für beide ----------
    // Beide halten an und nennen ihren Rechenschritt. Weiter geht es gemeinsam beim späteren der beiden.
    function anhalten() {
      if (phase !== 'rennen' || pause) return false;
      pause = { t: duell.tick(), er: null, seit: jetzt(), will: false };
      sicher({ a: 'pause', id: runde, t: pause.t });
      spiel.anhalten(true);
      spiel.pauseText(verbunden && !duell.weg() ? 'Beide Geräte machen Pause.' : '');
      return true;
    }
    function weitermachen() {
      if (!pause) return;
      const zuZweit = verbunden && !duell.weg() && er.reitet;
      if (zuZweit && fehlt) return;                        // erst muss das andere Gerät wieder da sein
      if (zuZweit && ich !== 1) { sicher({ a: 'weiterwunsch', id: runde }); return; }
      if (zuZweit && pause.er === null) { pause.will = true; return; }        // das andere Gerät steht noch nicht
      weiterBei = Math.max(pause.t, zuZweit ? pause.er : 0);
      // vor dem Startschuss: noch einmal von vorn zählen
      startUm = jetzt() + (weiterBei ? NACH_PAUSE - (ZAEHLEN + weiterBei * R.WERTE.schritt) * 1000 : VORLAUF);
      if (zuZweit) sicher({ a: 'weiter', id: runde, st: startUm, t: weiterBei });
      weiter();
    }
    function weiter() { pause = null; spiel.anhalten(false); }
    // Sekunden, bis es nach einer Pause weitergeht (0 = es läuft)
    function nochWarten() { return weiterBei ? Math.max(0, ZAEHLEN + weiterBei * R.WERTE.schritt - zeit()) : 0; }

    // ---------- Bildschirme ----------
    function oeffnen() {
      trennen();
      phase = 'aus'; duell = null; pause = null;
      spiel.einzeln();
      melde('');
      zeige('zz-start');
    }
    // "Zurück": aus Rennen, Laden und Ergebnis zur Wahl (die Verbindung bleibt), aus der Wahl zu
    // "Ihr seid noch verbunden" (auch von dort reitet man mit, wenn Gerät 1 startet). Erst dessen "Zurück" beendet die Verbindung.
    function zurueck() {
      if (phase === 'wahl') { zeige('zz-verbunden'); wahlZeigen(''); return; }
      if (phase === 'laden' || phase === 'rennen') sicher({ a: 'raus', id: runde, d: duell ? duell.paket() : null });
      if (verbunden) zurWahl('');
      else { oeffnen(); melde(TEXTE.verloren); }
    }
    function zurueckSchirm() {
      if (schirm !== 'zz-start' && schirm !== 'zz-spiel') { oeffnen(); return; }
      if (vonAuswahl && schirm === 'zz-start') { spielWaehlen(); return; }
      if (vonAuswahl) { location.href = '../../index.html?v=202701011427'; return; }
      zeige('');
    }
    // Von der Startseite über "Zu zweit": erst wählen, Pferderennen oder Fantasiepferde
    function spielWaehlen() { zeige('zz-spiel'); }
    function zeigeEingabe() {
      el('zz-eingabe-zahl').textContent = (eingabe + '····').slice(0, 4);
      el('zz-verbinden').disabled = eingabe.length !== 4 || suche;
      el('zz-verbinden').textContent = suche ? 'Verbinde …' : 'Verbinden';
    }
    function taste(t) {
      if (suche) return;
      if (t === 'weg') eingabe = eingabe.slice(0, -1);
      else if (eingabe.length < 4) eingabe += t;
      melde('');
      zeigeEingabe();
    }
    function verbinden() {
      if (eingabe.length !== 4 || suche) return;
      const meine = verbindungNeu();
      suche = true;
      zeigeEingabe();
      meine.beitreten(eingabe);
    }

    el('zz-rennen').addEventListener('click', function () { zeige('zz-start'); });
    el('zz-erstellen').addEventListener('click', function () {
      const meine = verbindungNeu();
      el('zz-code-zahl').textContent = '····';
      el('zz-code-text').textContent = 'Einen Moment …';
      zeige('zz-code');
      meine.einladen();
    });
    el('zz-eingeben').addEventListener('click', function () { eingabe = ''; melde(''); zeigeEingabe(); zeige('zz-eingabe'); });
    el('zz-verbinden').addEventListener('click', verbinden);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'weg'].forEach(function (t) {
      const b = document.createElement(t ? 'button' : 'span');
      if (t) {
        b.type = 'button';
        b.dataset.t = t;
        b.textContent = t === 'weg' ? '⌫' : t;
        if (t === 'weg') b.setAttribute('aria-label', 'Löschen');
        b.addEventListener('click', function () { taste(t); });
      }
      el('zz-tasten').appendChild(b);
    });
    el('zz-weiter').addEventListener('click', function () { zurWahl(''); });
    SCHIRME.forEach(function (s) { el(s + '-zurueck').addEventListener('click', zurueckSchirm); });

    return {
      an: function () { return phase !== 'aus'; },         // verbunden oder in einem gemeinsamen Rennen
      verbunden: function () { return verbunden; },
      erster: function () { return ich === 1; },
      reitetNoch: function () { return !!er && er.reitet; },
      belegt: function (art, nr) { return phase !== 'aus' && !!er && nr === (art === 'pferd' ? er.p : er.t); },
      // Hindernisrennen? Im Rennen gilt, was Gerät 1 beim Start geschickt hat, davor seine Wahl.
      hindernis: function () { return phase !== 'wahl' && start ? start.h === true : ich === 1 ? !!spiel.wahl().h : !!er && er.h; },
      // Echte Rennbahn: Der Verlauf gilt für beide, also wählt sie Gerät 1. '' = jedes Gerät nimmt seinen eigenen Ort.
      ort: function () { return phase !== 'wahl' && start ? start.o : ich === 1 ? spiel.wahl().o : er ? er.o : ''; },
      stufe: function () { return ich === 1 ? spiel.wahl().s : er.s; },
      phase: function () { return phase; },
      schirm: function () { return schirm; },
      // Tasten auf den Code-Bildschirmen (PC)
      tasteAn: function (e) {
        if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) zurueckSchirm(); }
        else if (schirm === 'zz-verbunden' && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) zurWahl(''); }
        else if (schirm !== 'zz-eingabe' || e.repeat) return;
        else if (/^[0-9]$/.test(e.key)) taste(e.key);
        else if (e.key === 'Backspace') taste('weg');
        else if (e.key === 'Enter') { e.preventDefault(); verbinden(); }
      },
      oeffnen: oeffnen, spielWaehlen: spielWaehlen, zurueck: zurueck, starten: starten, wahlSenden: wahlSenden, zeit: zeit, schicken: schicken, fertig: fertig,
      nochmal: function () { if (ich === 1) starten(); else if (verbunden && !er.reitet) sicher({ a: 'wunsch' }); },
      anhalten: anhalten, weitermachen: weitermachen, pausiert: function () { return !!pause; }, nochWarten: nochWarten,
      fehlt: function () { return fehlt; }, WEG: WEG,
      ZAEHLEN: ZAEHLEN, vonAuswahl: vonAuswahl
    };
  }
  wurzel.RennZuZweit = { neu: neu };
})(this);
