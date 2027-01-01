// Himmelsbahn zu zweit, Ablauf: Code erstellen oder eingeben, Strecke wählen, gemeinsamer Start, Pause für beide, Ergebnis.
// Die Verbindung macht verbindung.js (unveränderte Kopie aus dem Autorennen), das andere Fahrzeug rechnet gegner.js, gefahren wird in spiel.js.
// Ins Netz geht erst etwas nach einem Tipp auf "Code erstellen" oder "Verbinden".
// Gerät 1 (es hat den Code erstellt) wählt Strecke und Stufe und gibt den Start. Die Fahrzeuge schubsen sich (Regeln in fahrt.js).
(function (w) {
  'use strict';
  const ZAEHLEN = 2.4, VORLAUF = 700, SENDEN_MS = 45;          // Sekunden 3, 2, 1; Millisekunden bis zum Zählen; Abstand der Meldungen
  const STOSS_MS = 450, STOSS_ALT = 350;                        // ein Stoß zählt einmal; mit einer so alten Lage des anderen wird nicht mehr gestoßen
  const NACH_PAUSE = 2100;                                      // so lange zählt pause.js vor dem Weiterfahren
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
  const SCHIRME = ['zz-start', 'zz-verbunden', 'zz-code', 'zz-eingabe', 'zz-warten', 'zz-gleich'];
  const vonAuswahl = /[?&]zuzweit\b/.test(location.search);

  // spiel: { wagen(), gueltig(strecke, stufe), weg(), startbild(), wahlbild(), status(text), laden(strecke, stufe, fertig), losfahren(ich, wagenDesAnderen),
  //          meldung(text), ergebnis(), pauseAn(), pauseWeiter(), pauseText(text), einzeln() }
  function neu(spiel) {
    const el = id => document.getElementById(id);
    let v = null, verbunden = false, ich = 0, uhr = null, versatz = 0, uhrTakt = 0, codeTakt = 0;
    let eingabe = '', suche = false, schirm = '', fehlt = false;
    let phase = 'aus';                       // aus, wahl (verbunden, keine Fahrt), laden, rennen, ziel
    let runde = 0, letzte = null, startUm = 0, gesendet = 0, bereit = 0, gerechnet = 0;
    let er = null;                           // das andere Gerät: { faehrt, bereit, wagen, zeit, dabei }
    let fern = null, meineZeit = null;
    let stossUm = 0, stossPost = null, geworfen = 0, warModus = '';      // Schubsen
    // Pause hält beide an: pause = { seit }; pausen zählt sie, damit verspätete Nachrichten nichts anrichten
    let pause = null, pausen = 0, weiterUm = 0;

    // Die Uhr des Geräts, nicht performance.now(): Die bliebe stehen, solange das Gerät schläft
    const jetzt = () => Date.now() + versatz;
    const sicher = m => { if (v && verbunden) v.sendenSicher(m); };
    const zahl = (n, bis) => typeof n === 'number' && Math.floor(n) === n && n >= 0 && n < bis;
    const zuZweit = () => verbunden && !!er && er.faehrt;
    function zeige(id) { schirm = id; if (id) spiel.weg(); SCHIRME.forEach(s => { el(s).hidden = s !== id; }); }
    function melde(text) { SCHIRME.forEach(s => { el(s).querySelector('.zz-meldung').textContent = text || ''; }); }

    // ---------- Verbindung ----------
    function trennen() {
      if (v) { const alt = v; v = null; alt.schliessen(); }
      verbunden = false; suche = false; fehlt = false;
      clearInterval(uhrTakt); clearInterval(codeTakt);
    }
    function verbindungNeu() {
      trennen(); melde('');
      const meine = Verbindung.neu({
        hoechstens: 2, halten: true,
        beiUnterbrochen: () => { if (v === meine && verbunden) { fehlt = true; stoerung(); } },
        beiWieder: () => { if (v === meine && verbunden) { fehlt = false; stoerung(); } },
        beiCode: (code, sekunden) => {
          if (v !== meine) return;
          const ende = Date.now() + sekunden * 1000;
          el('zz-code-zahl').textContent = code;
          const zeit = () => {
            const rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000)), s = rest % 60;
            el('zz-code-text').textContent = 'Gib den Code auf dem anderen Gerät ein. Noch ' + Math.floor(rest / 60) + ':' + (s < 10 ? '0' : '') + s;
          };
          zeit(); clearInterval(codeTakt); codeTakt = setInterval(zeit, 500);
        },
        beiDazu: () => { if (v === meine && meine.nummer() === 1) meine.los(); },
        beiLos: () => { if (v === meine) steht(meine.nummer()); },
        beiNachricht: m => { if (v === meine && verbunden && m && typeof m === 'object') nachricht(m); },
        beiFehlversuch: art => { if (v === meine) melde(TEXTE[art]); },
        beiWeg: (n, grund) => { if (v === meine && verbunden) ende(grund || 'verloren'); },
        beiCodeZu: grund => { if (v === meine && grund !== 'voll') ende('code'); },
        beiFehler: art => { if (v === meine) ende(art); }
      });
      v = meine;
      return meine;
    }
    function steht(nummer) {
      clearInterval(codeTakt);
      verbunden = true; suche = false; ich = nummer; runde = 0; letzte = null;
      er = { faehrt: false, bereit: 0, wagen: 'phantom', zeit: null, dabei: false };
      uhr = w.Gegner.uhr(); versatz = 0;
      if (ich !== 1) {
        const fragen = () => { if (v && phase !== 'rennen') v.senden({ a: 'uhr', s: Date.now() }); };
        fragen();
        uhrTakt = setInterval(() => { if (uhr.proben < 12 || Math.random() < 0.2) fragen(); }, 200);
      }
      sicher({ a: 'hallo', v: VERSION });
      zurWahl('', true);
    }
    // Das andere Gerät schweigt oder ist wieder da. Die Verbindung sucht es von selbst.
    function stoerung() {
      if (phase === 'wahl') wahlText('');
      else if (phase === 'laden') melde(fehlt ? WEG : '');
      else if (phase === 'ziel') spiel.ergebnis();
      else if (phase === 'rennen' && zuZweit()) {
        if (pause) spiel.pauseText(pauseText()); else spiel.meldung(fehlt ? WEG : 'Das andere Gerät ist wieder da.');
      }
    }
    // Die Verbindung ist zu Ende. Eine laufende Fahrt geht allein weiter.
    function ende(art) {
      const war = phase, warEingabe = schirm === 'zz-eingabe', fuhr = er && er.faehrt;
      trennen();
      if (er) { er.faehrt = false; if (er.zeit === null) er.dabei = false; }
      if (war === 'rennen') { fern = null; if (fuhr) spiel.meldung((TEXTE[art] || TEXTE.verloren) + ' Du fährst allein weiter.'); if (pause) spiel.pauseText(TEXTE[art] || TEXTE.verloren); return; }
      if (war === 'ziel') { spiel.ergebnis(); return; }
      phase = 'aus'; spiel.einzeln();
      if (warEingabe) { eingabe = ''; zeigeEingabe(); zeige('zz-eingabe'); } else zeige('zz-start');
      melde(TEXTE[art] || TEXTE.verloren);
    }

    // ---------- Nachrichten ----------
    function nachricht(m) {
      if (m.a === 'uhr') { v.senden({ a: 'uhrzeit', s: m.s, h: Date.now() }); return; }
      if (m.a === 'uhrzeit') { if (ich !== 1 && phase !== 'rennen') { uhr.probe(m.s, m.h, Date.now()); versatz = uhr.versatz; } return; }
      if (m.a === 'hallo') { if (m.v !== VERSION) ende('version'); return; }
      if (m.a === 'start') { if (ich !== 1 && (phase === 'wahl' || phase === 'ziel') && zahl(m.id, 1e6) && spiel.gueltig(m.strecke, m.stufe)) beginne(m); return; }
      if (m.id !== runde) return;                          // gehört zu einer früheren Fahrt
      if (m.a === 'p') { if (fern && phase === 'rennen') fern.empfangen(m.d, jetzt()); }
      else if (m.a === 'schubs') {
        if (fern && phase === 'rennen' && !pause && Array.isArray(m.d) && m.d.length === 4 && m.d.every(n => typeof n === 'number' && isFinite(n) && Math.abs(n) <= 60)) stossPost = m.d;
      } else if (m.a === 'bereit') { er.bereit = runde; er.wagen = Object.prototype.hasOwnProperty.call(w.Fahrt.WAGEN, m.w) ? m.w : 'phantom'; pruefeBereit(); }
      else if (m.a === 'los') { if (ich !== 1 && phase === 'laden') losgeht(m.um); }
      else if (m.a === 'ziel') {
        er.faehrt = false; er.zeit = typeof m.zeit === 'number' && isFinite(m.zeit) ? m.zeit : null;
        if (phase === 'rennen') spiel.meldung('Das andere Fahrzeug ist im Ziel.');
        auffrischen();
      } else if (m.a === 'raus') {
        const fuhr = er.faehrt; er.faehrt = false;
        if (phase === 'laden') { sicher({ a: 'raus', id: runde }); zurWahl('Das andere Gerät ist zurückgegangen.'); return; }
        fern = null;
        if (fuhr && er.zeit === null) er.dabei = false;
        if (fuhr && phase === 'rennen') { spiel.meldung('Das andere Fahrzeug hat aufgehört.'); if (pause) spiel.pauseText(''); }
        auffrischen();
      } else if (m.a === 'pause') {
        if (phase !== 'rennen' || m.k !== pausen || typeof m.um !== 'number' || !isFinite(m.um)) return;
        if (pause) pause.seit = Math.min(pause.seit, m.um);          // beide haben gleichzeitig gedrückt
        else { pause = { seit: m.um }; spiel.pauseAn(); }
        spiel.pauseText(pauseText());
      } else if (m.a === 'weiterbitte') {
        if (ich === 1 && phase === 'rennen' && pause && m.k === pausen) { gemeinsamWeiter(); spiel.pauseWeiter(); }
      } else if (m.a === 'weiter') {
        if (ich === 1 || phase !== 'rennen' || !pause || m.k !== pausen || !isFinite(m.um) || !isFinite(m.seit)) return;
        weiterAb(m.seit, m.um); spiel.pauseWeiter();
      } else if (m.a === 'wunsch') { if (ich === 1) starten(); }
    }
    function auffrischen() { if (phase === 'ziel') spiel.ergebnis(); if (phase === 'wahl') wahlText(''); }

    // ---------- Pause ----------
    function anhalten() {
      if (phase !== 'rennen' || pause) return;
      pause = { seit: Math.max(jetzt(), weiterUm) };
      if (zuZweit()) sicher({ a: 'pause', id: runde, k: pausen, um: pause.seit });
      spiel.pauseText(pauseText());
    }
    function weiterAb(seit, um) {
      startUm += um - seit; weiterUm = um;
      if (fern) fern.verschieben(um - seit);
      pause = null; pausen++;
    }
    function gemeinsamWeiter() {
      const um = jetzt() + NACH_PAUSE;
      sicher({ a: 'weiter', id: runde, k: pausen, seit: pause.seit, um: um });
      weiterAb(pause.seit, um);
    }
    // "Weiter" gedrückt: Darf hier gleich vorgezählt werden?
    function darfWeiter() {
      if (phase !== 'rennen' || !pause) return true;
      if (!zuZweit()) { weiterAb(pause.seit, jetzt() + NACH_PAUSE); return true; }
      if (fehlt) return false;
      if (ich === 1) { gemeinsamWeiter(); return true; }
      sicher({ a: 'weiterbitte', id: runde, k: pausen });
      return false;
    }
    const pauseText = () => !zuZweit() ? '' : fehlt ? WEG : 'Beide Fahrzeuge stehen.';

    // ---------- Fahrt ----------
    // Nur Gerät 1. Ohne Angabe dieselbe Strecke noch einmal.
    function starten(strecke, stufe) {
      if (ich !== 1 || !verbunden || (phase !== 'wahl' && phase !== 'ziel') || er.faehrt || fehlt) return false;
      const m = strecke ? { strecke: strecke, stufe: stufe } : letzte;
      if (!m) return false;
      const s = { a: 'start', id: runde + 1, strecke: m.strecke, stufe: m.stufe };
      sicher(s); beginne(s);
      return true;
    }
    function beginne(m) {
      runde = m.id; letzte = m; phase = 'laden'; bereit = 0; meineZeit = null; fern = null;
      pause = null; pausen = 0; weiterUm = 0; stossUm = 0; stossPost = null; geworfen = 0; warModus = '';
      Object.assign(er, { faehrt: true, bereit: 0, zeit: null, dabei: true });
      melde(''); zeige('zz-gleich');
      spiel.laden(m.strecke, m.stufe, () => {
        if (runde !== m.id || phase !== 'laden') return;
        bereit = m.id;
        sicher({ a: 'bereit', id: m.id, w: spiel.wagen() });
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
      startUm = typeof um === 'number' && um - jetzt() < 5000 && jetzt() - um < 180000 ? um : jetzt() + VORLAUF;
      phase = 'rennen'; gesendet = 0; gerechnet = 0;
      zeige('');
      fern = w.Gegner.neu(spiel.losfahren(platz(ich)), er.wagen, platz(3 - ich));
      if (!er.faehrt) fern = null;
      if (fehlt) stoerung();
    }
    const platz = n => n === 1 ? -1.7 : 1.7;
    // Sekunden seit dem Startschuss, davor negativ. In der Pause bleibt die Zeit stehen.
    const zeit = () => ((pause ? pause.seit : jetzt()) - startUm) / 1000 - ZAEHLEN;
    // So viele Sekunden muss das eigene Fahrzeug jetzt weiterrechnen, damit beide Geräte dieselbe Fahrzeit haben
    function schritt() {
      const dt = Math.max(0, Math.min(0.25, zeit() - gerechnet));
      gerechnet += dt;
      return dt;
    }
    function nachher(z, dt) {
      const j = jetzt();
      if (phase === 'rennen' && zuZweit() && Date.now() - gesendet >= SENDEN_MS) { gesendet = Date.now(); v.senden({ a: 'p', id: runde, d: w.Gegner.paket(z, j) }); }
      const q = fern && (phase === 'rennen' || phase === 'ziel') ? fern.schritt(j, dt) : null;
      z.fremd = q; if (q) w.Fahrt.aufWippe(z, q);
      if (q && phase === 'rennen' && zuZweit() && !pause && gerechnet > 0) schubsen(z, q, j, dt);
      return q;
    }
    // Wer den Zusammenstoß zuerst bemerkt, stößt sich selbst ab und sagt dem anderen, was er abbekommt. Bemerken ihn beide zugleich, zählt je der eigene.
    function schubsen(z, q, j, dt) {
      const t = Date.now(), post = stossPost; stossPost = null;
      const neu = t - stossUm > STOSS_MS;
      if (post && neu) { if (z.schubs(grenze(post[0], 14), grenze(post[1], 14), post[2], !!post[3])) { stossUm = t; geworfen = t; gesendet = 0; } }
      else if (!fehlt && fern.alter(j) < STOSS_ALT) {
        const b = w.Fahrt.beruehrung(z, q);
        if (b) {
          const a = neu ? w.Fahrt.aufprall(z, q, b) : null;
          if (a && z.schubs(a.ich[0], a.ich[1], a.wucht, a.opfer[0])) { stossUm = t; geworfen = t; gesendet = 0; sicher({ a: 'schubs', id: runde, d: [a.er[0], a.er[1], Math.min(60, a.wucht), a.opfer[1] ? 1 : 0] }); }
          w.Fahrt.trennen(z, b, dt);
        }
      }
      if (q.modus === 'fall' && warModus !== 'fall' && z.modus !== 'fall' && t - geworfen < 2600) spiel.meldung('Runtergeschubst!');
      warModus = q.modus;
    }
    const grenze = (v, g) => Math.max(-g, Math.min(g, v));
    function imZiel(t) { phase = 'ziel'; meineZeit = t; sicher({ a: 'ziel', id: runde, zeit: t }); }
    function ergebnis() {
      const t = er.zeit, frei = verbunden && !er.faehrt && !fehlt;
      return {
        titel: t === null ? (er.dabei ? 'Gewonnen!' : 'Im Ziel') : meineZeit < t ? 'Gewonnen!' : meineZeit > t ? 'Zweiter Platz' : 'Gleichstand!',
        zeit: t,
        text: !verbunden ? TEXTE.verloren : fehlt ? WEG : er.faehrt ? 'Das andere Fahrzeug fährt noch.' : t === null ? 'Das andere Fahrzeug hat aufgehört.' : '',
        knopf: frei
      };
    }

    // ---------- Bildschirme ----------
    function wahlText(text) {
      text = text || (fehlt ? WEG : er.faehrt ? 'Das andere Fahrzeug fährt noch.' : '');
      ['zz-verbunden', 'zz-warten'].forEach(s => { el(s).querySelector('.zz-meldung').textContent = text; });
      spiel.status(text || 'Verbunden! Du suchst die Strecke aus.');
    }
    // Verbunden, keine Fahrt: Gerät 1 wählt die Strecke, das andere wartet
    function zurWahl(text, anfang) {
      phase = 'wahl'; pause = null; fern = null;
      if (ich !== 1) zeige('zz-warten');
      else { zeige(''); if (anfang) spiel.startbild(); else spiel.wahlbild(); }
      wahlText(text);
    }
    function oeffnen() { trennen(); phase = 'aus'; er = null; fern = null; spiel.einzeln(); melde(''); zeige('zz-start'); }
    // "Zurück" aus Fahrt, Laden und Ergebnis: eine Stufe, die Verbindung bleibt. Erst "Zurück" bei "Ihr seid noch verbunden" beendet sie.
    function zurueck() {
      if (phase === 'wahl') { zeige('zz-verbunden'); wahlText(''); return; }
      if (phase === 'laden' || phase === 'rennen') sicher({ a: 'raus', id: runde });
      if (verbunden) zurWahl('');
      else { oeffnen(); melde(TEXTE.verloren); }
    }
    function zurueckSchirm() {
      if (schirm === 'zz-warten' || schirm === 'zz-gleich') zurueck();
      else if (schirm !== 'zz-start') oeffnen();
      else if (vonAuswahl) location.href = '../../index.html?v=202701011427';
      else { zeige(''); spiel.startbild(); }
    }
    function zeigeEingabe() {
      el('zz-eingabe-zahl').textContent = (eingabe + '····').slice(0, 4);
      el('zz-verbinden').disabled = eingabe.length !== 4 || suche;
      el('zz-verbinden').textContent = suche ? 'Verbinde …' : 'Verbinden';
    }
    function taste(t) {
      if (suche) return;
      if (t === 'weg') eingabe = eingabe.slice(0, -1); else if (eingabe.length < 4) eingabe += t;
      melde(''); zeigeEingabe();
    }
    function verbinden() {
      if (eingabe.length !== 4 || suche) return;
      const meine = verbindungNeu();
      suche = true; zeigeEingabe();
      meine.beitreten(eingabe);
    }
    el('zz-erstellen').addEventListener('click', () => {
      const meine = verbindungNeu();
      el('zz-code-zahl').textContent = '····'; el('zz-code-text').textContent = 'Einen Moment …';
      zeige('zz-code'); meine.einladen();
    });
    el('zz-eingeben').addEventListener('click', () => { eingabe = ''; melde(''); zeigeEingabe(); zeige('zz-eingabe'); });
    el('zz-verbinden').addEventListener('click', verbinden);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'weg'].forEach(t => {
      const b = document.createElement(t ? 'button' : 'span');
      if (t) {
        b.type = 'button'; b.dataset.taste = t; b.textContent = t === 'weg' ? '⌫' : t;
        if (t === 'weg') b.setAttribute('aria-label', 'Löschen');
        b.addEventListener('click', () => taste(t));
      }
      el('zz-tasten').appendChild(b);
    });
    el('zz-weiter').addEventListener('click', () => zurWahl('', true));
    SCHIRME.forEach(s => el(s + '-zurueck').addEventListener('click', zurueckSchirm));

    return {
      an: () => phase !== 'aus', verbunden: () => verbunden, erster: () => ich === 1, phase: () => phase, schirm: () => schirm,
      zeit: zeit, schritt: schritt, nachher: nachher, imZiel: imZiel, ergebnis: ergebnis,
      anhalten: anhalten, darfWeiter: darfWeiter, oeffnen: oeffnen, zurueck: zurueck, starten: starten,
      nochmal: () => { if (ich === 1) starten(); else if (verbunden && !er.faehrt) sicher({ a: 'wunsch', id: runde }); },
      // Tasten auf diesen Bildschirmen (PC)
      tasteAn: e => {
        if (e.key === 'Escape') { e.preventDefault(); zurueckSchirm(); }
        else if (schirm !== 'zz-eingabe') return;
        else if (/^[0-9]$/.test(e.key)) taste(e.key);
        else if (e.key === 'Backspace') taste('weg');
        else if (e.key === 'Enter') { e.preventDefault(); verbinden(); }
      },
      vonAuswahl: vonAuswahl, ZAEHLEN: ZAEHLEN, WEG: WEG
    };
  }
  w.ZuZweit = { neu: neu };
})(window);
