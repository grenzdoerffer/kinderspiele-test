// Rennen zu zweit, Oberflaeche und Ablauf: Code erstellen oder eingeben, Welt waehlen, gemeinsamer Start, Ergebnis.
// Die Verbindung selbst macht verbindung.js, die anderen Autos rechnet fernautos.js, das Fahren bleibt in spiel.js.
// Ins Netz geht erst etwas nach einem Tipp auf "Code erstellen" oder "Verbinden".
// Geraet 1 (es hat den Code erstellt) waehlt die Welt und gibt den Start.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

// spiel: { farbe(), laden(nummer, fertig), ladeText(text), ladenAus(), aufstellen(nummer, plaetze, ich) -> Abdruck, losfahren(),
//          weltwahl(an, text), menueZu(), pauseAn(), pauseWeiter(), fernWeg(nr), meldung(text), ergebnis(), neigung(), startbild(), wuerfeln(), lauf() }
Rennen.ZuZweit = (function () {
  var GERAETE = 2;               // die Verbindung kann bis zu vier
  var VORLAUF = 800;             // Millisekunden zwischen Startsignal und Countdown
  var SENDEN_MS = 45;
  var ZAEHLEN_MS = 2100;         // so lange zaehlt js/pause.js vor dem Weiterfahren
  var STILLE_MAX = 1.5;          // Sekunden
  var VERSION = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([\d.]+)/) || [])[1] || '';
  var TEXTE = {
    vermittlung: 'Das hat nicht geklappt. Ist das Internet an?',
    code: 'Diesen Code gibt es nicht oder er ist abgelaufen.',
    gesperrt: 'Zu viele falsche Codes. Bitte 10 Minuten warten.',
    direkt: 'Die Geräte finden sich nicht. Sind beide im selben WLAN?',
    verloren: 'Die Verbindung ist weg.',
    beendet: 'Das andere Gerät hat die Verbindung beendet.',
    version: 'Auf einem Gerät ist noch das alte Spiel. Bitte auf beiden ganz schließen und neu öffnen.'
  };
  var SCHIRME = ['zz-start', 'zz-verbunden', 'zz-code', 'zz-eingabe', 'zz-warten'];

  return { neu: function (spiel) {
    function el(id) { return document.getElementById(id); }
    var v = null, verbunden = false, ich = 0, liste = [], uhr = null, versatz = 0, uhrTakt = 0, codeTakt = 0;
    var eingabe = '', suche = false;
    var fehlt = false, uebersicht = false; // das andere Geraet antwortet gerade nicht; Bild "Ihr seid noch verbunden" ist offen
    var runde = 0, phase = 'aus';          // aus, wahl (verbunden, kein Rennen), laden, rennen, ziel
    var andere = {};                       // Nummer -> { farbe, faehrt, bereit, abdruck, zeit }
    var fuehrer = 1, amt = 0, stille = 0;  // wer die Computergegner rechnet (fernautos.js), der wievielte Wechsel das ist, Sekunden ohne Nachricht davon
    var meinAbdruck = 0, startUm = 0, zuletztGesendet = 0, meineZeit = null, zielSeit = 0;
    // Pause haelt beide an. pause = { seit: gemeinsame Uhrzeit }; pausen zaehlt sie, damit verspaetete Nachrichten nichts anrichten;
    // weiterUm = dann laeuft die Rennzeit wieder. Wann es weitergeht, legt Geraet 1 fest.
    var pause = null, pausen = 0, weiterUm = 0;
    var vonAuswahl = /[?&]zuzweit\b/.test(location.search);    // ueber die Seite "Zu zweit" gekommen

    // Die Uhr des Geraets, nicht performance.now(): Die bliebe stehen, solange das Geraet schlaeft
    function jetzt() { return Date.now() + versatz; }
    function zeige(id) { SCHIRME.forEach(function (s) { el(s).style.display = s === id ? 'flex' : 'none'; }); }
    function melde(text) {
      SCHIRME.forEach(function (s) { el(s).querySelector('.zz-meldung').textContent = text || ''; });
    }
    function sicher(m) { if (v && verbunden) v.sendenSicher(m); }
    function jeder(f) { liste.forEach(function (n) { if (n !== ich && andere[n]) f(andere[n], n); }); }
    function einerFaehrt() { var ja = false; jeder(function (a) { if (a.faehrt) ja = true; }); return ja; }

    // ---------- Verbindung ----------
    // behalten: das Rennen geht allein weiter, Uhr und Zeiten der anderen gelten noch
    function trennen(behalten) {
      if (v) { var alt = v; v = null; alt.schliessen(); }
      verbunden = false; suche = false; fehlt = false; uebersicht = false;
      clearInterval(uhrTakt); clearInterval(codeTakt);
      if (!behalten) { ich = 0; liste = []; andere = {}; }
    }

    function verbindungNeu() {
      trennen();
      melde('');
      var meine = Verbindung.neu({
        hoechstens: GERAETE,
        halten: true,
        beiUnterbrochen: function () { if (v === meine && verbunden) { fehlt = true; stoerung(); } },
        beiWieder: function () { if (v === meine && verbunden) { fehlt = false; stoerung(); } },
        beiCode: function (code, sekunden) {
          if (v !== meine) return;
          var ende = Date.now() + sekunden * 1000;
          el('zz-code-zahl').textContent = code;
          function zeit() {
            var rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000)), s = rest % 60;
            el('zz-code-text').textContent = 'Gib den Code auf dem anderen Gerät ein. Noch ' + Math.floor(rest / 60) + ':' + (s < 10 ? '0' : '') + s;
          }
          zeit();
          codeTakt = setInterval(zeit, 500);
        },
        beiDazu: function () { if (v === meine && meine.nummer() === 1 && meine.teilnehmer().length === GERAETE) meine.los(); },
        beiLos: function (nummern) { if (v === meine) gruppeSteht(meine.nummer(), nummern); },
        beiNachricht: function (m, von) { if (v === meine && verbunden && m && typeof m === 'object') nachricht(m, von); },
        beiFehlversuch: function (art) { if (v === meine) melde(TEXTE[art]); },
        beiWeg: function (n, grund) { if (v === meine && verbunden) geraetWeg(n, grund); },
        beiCodeZu: function (grund) { if (v === meine && grund !== 'voll') ende('code'); },
        beiFehler: function (art) { if (v === meine) ende(art); }
      });
      v = meine;
      return meine;
    }

    function gruppeSteht(nummer, nummern) {
      clearInterval(codeTakt);
      verbunden = true; suche = false;
      ich = nummer; liste = nummern.slice(); andere = {}; runde = 0;
      liste.forEach(function (n) { if (n !== ich) andere[n] = { farbe: 0, faehrt: false, bereit: false, abdruck: 0, zeit: null }; });
      uhr = Rennen.Fern.uhr(); versatz = 0;
      if (ich !== 1) {
        var fragen = function () { if (v && phase !== 'rennen') v.senden({ a: 'uhr', s: Date.now() }, 1); };
        fragen();
        uhrTakt = setInterval(function () { if (uhr.proben < 12 || Math.random() < 0.2) fragen(); }, 200);
      }
      sicher({ a: 'hallo', v: VERSION });
      melde('');
      zurWahl('');
    }

    function geraetWeg(n, grund) {
      if (liste.length <= 2) return ende(grund || 'verloren');
      liste = liste.filter(function (k) { return k !== n; });
      delete andere[n];
      spiel.fernWeg(n);
      if (n === fuehrer) uebernehmen();
      if (phase === 'laden') pruefeBereit();
      if (phase === 'ziel') spiel.ergebnis();
    }

    // Das andere Geraet schweigt oder ist wieder da: nur sagen, was los ist. Die Verbindung sucht es von selbst (verbindung.js, "halten").
    function stoerung() {
      var weg = 'Das andere Gerät ist kurz weg. Es wird gesucht.', da = 'Das andere Gerät ist wieder da.';
      if (phase === 'wahl') wahlText('');
      else if (phase === 'laden') spiel.ladeText(fehlt ? weg : 'Gleich geht es los');
      else if (phase === 'rennen') spiel.meldung(fehlt ? weg : da);
      else if (phase === 'ziel') spiel.ergebnis();
    }

    // Die Verbindung ist zu Ende. Ein laufendes Rennen geht allein weiter.
    function ende(art) {
      var war = phase, warCode = el('zz-eingabe').style.display === 'flex', allein = war === 'rennen' || war === 'ziel';
      trennen(allein);
      if (allein) {
        jeder(function (a, n) { a.faehrt = false; if (a.zeit === null) spiel.fernWeg(n); });
        if (war === 'rennen') { uebernehmen(); spiel.meldung((TEXTE[art] || TEXTE.verloren) + ' Du fährst ohne das andere Auto weiter.'); }
        else spiel.ergebnis();
        return;
      }
      phase = 'aus';
      spiel.ladenAus();
      spiel.weltwahl(false);
      if (warCode && war === 'aus') { eingabe = ''; zeigeEingabe(); }
      else zeige('zz-start');
      melde(TEXTE[art] || TEXTE.verloren);
    }

    // ---------- Nachrichten ----------
    function nachricht(m, von) {
      var a = andere[von];
      if (!a) return;
      if (m.a === 'uhr') { v.senden({ a: 'uhrzeit', s: m.s, h: Date.now() }, von); return; }
      if (m.a === 'uhrzeit') { if (von === 1 && phase !== 'rennen') { uhr.probe(m.s, m.h, Date.now()); versatz = uhr.versatz; } return; }
      if (m.a === 'hallo') { if (m.v !== VERSION) ende('version'); return; }
      if (m.a === 'start') {
        if (von === 1 && typeof m.id === 'number' && Rennen.Zufallsstrecke.nummerGueltig(m.nr)) beginne(m.id, m.nr);
        return;
      }
      if (m.id !== runde) return;                        // gehoert zu einem frueheren Rennen
      if (m.a === 'p') {
        var auto = fernAuto(von);
        if (auto && phase === 'rennen') Rennen.Fern.empfangen(auto, m);
      } else if (m.a === 'ki') {
        if (von !== fuehrer) return;
        if (phase === 'rennen') { if (Rennen.Fern.empfangenKi(spiel.lauf(), m)) stille = 0; }
        else if (phase === 'ziel') zeitenKi(m.k.map(function (g) { return g[9]; }));       // knapp vor mir im Ziel?
      } else if (m.a === 'verkehr') {
        if (von === fuehrer && phase === 'rennen' && Array.isArray(m.e)) m.e.forEach(function (e) { if (e) Rennen.Verkehr.melden(spiel.lauf(), e); });
      } else if (m.a === 'fuehrt') {
        if (!(m.n > amt || (m.n === amt && von < ich)) || (phase !== 'rennen' && phase !== 'ziel')) return;
        amt = m.n; fuehrer = von; stille = 0;
        if (phase === 'rennen') Rennen.Fern.abgeben(spiel.lauf());
      } else if (m.a === 'pause') {
        if (phase !== 'rennen' || m.k !== pausen || typeof m.um !== 'number' || !isFinite(m.um)) return;
        if (pause) pause.seit = Math.min(pause.seit, m.um);        // beide haben gleichzeitig gedrueckt
        else { pause = { seit: m.um, schaut: m.schaut === 1 }; spiel.pauseAn(); }
      } else if (m.a === 'weiterbitte') {
        if (ich === 1 && phase === 'rennen' && pause && m.k === pausen) { gemeinsamWeiter(); spiel.pauseWeiter(); }
      } else if (m.a === 'weiter') {
        if (von !== 1 || phase !== 'rennen' || !pause || m.k !== pausen || !isFinite(m.um) || !isFinite(m.seit)) return;
        weiterAb(m.seit, m.um);
        spiel.pauseWeiter();
      } else if (m.a === 'bereit') {
        a.bereit = true;
        a.abdruck = m.ab;
        a.farbe = m.f >= 0 && m.f < Rennen.Autos.WAHL_FARBEN ? Math.floor(m.f) : 0;
        faerben();
        pruefeBereit();
      } else if (m.a === 'los') {
        if (von === 1 && phase === 'laden') losgeht(m.um);
      } else if (m.a === 'ziel') {
        a.faehrt = false;
        a.zeit = typeof m.zeit === 'number' && isFinite(m.zeit) ? m.zeit : null;
        if (fernAuto(von)) fernAuto(von).ziel = true;
        if (phase === 'rennen' || phase === 'ziel') zeitenKi(m.k);
        if (von === fuehrer) { spiel.lauf().nichtVor = a.zeit; uebernehmen(); }
        faehrtNicht();
      } else if (m.a === 'raus') {
        var fuhr = a.faehrt;
        a.faehrt = false;
        if (phase === 'laden') { sicher({ a: 'raus', id: runde }); spiel.ladenAus(); zurWahl('Das andere Gerät ist zurückgegangen.'); return; }
        if (fuhr) spiel.fernWeg(von);
        if (von === fuehrer) uebernehmen();
        if (fuhr && phase === 'rennen') spiel.meldung('Das andere Auto hat aufgehört.');
        faehrtNicht();
      } else if (m.a === 'wunsch') {
        if (ich === 1) starten(m.art === 'neu' ? spiel.wuerfeln() : 0);
      }
    }
    function fernAuto(nr) {
      var g = spiel.lauf().gegner, i;
      if (phase !== 'laden' && phase !== 'rennen') return null;
      for (i = 0; i < g.length; i++) if (g[i].fern && g[i].nr === nr) return g[i];
      return null;
    }
    function faerben() {
      if (phase !== 'laden' || !spiel.lauf().fern) return;
      jeder(function (a, n) { var g = fernAuto(n); if (g) g.farbe = a.farbe; });
      Rennen.Fern.faerben(spiel.lauf());
    }
    // Zielzeiten der Computergegner merken; im Ziel kann sich dadurch der Platz noch aendern
    function zeitenKi(zeiten) {
      var l = spiel.lauf(), vorher = l.zielReihenfolge.length;
      Rennen.Fern.zeitenKi(l, zeiten);
      if (phase === 'ziel' && l.zielReihenfolge.length !== vorher) spiel.ergebnis();
    }
    function uebernehmen() {
      if (phase !== 'rennen' || fuehrer === ich) return;
      fuehrer = ich; amt++;
      Rennen.Fern.uebernehmen(spiel.lauf());
      sicher({ a: 'fuehrt', id: runde, n: amt });
    }
    function faehrtNicht() {
      if (phase === 'ziel') spiel.ergebnis();
      if (phase === 'wahl') wahlText('');
    }

    // ---------- Pause ----------
    // Hier wurde angehalten (auch waehrend 3, 2, 1)
    // schaut: Hier werden die Bilder im Eistunnel angeschaut (umschau.js), das andere Geraet sagt es an
    function anhalten(schaut) {
      if (phase !== 'rennen' || pause) return;
      pause = { seit: Math.max(jetzt(), weiterUm) };
      if (einerFaehrt()) sicher({ a: 'pause', id: runde, k: pausen, um: pause.seit, schaut: schaut ? 1 : 0 });
    }
    function weiterAb(seit, um) {
      startUm += um - seit;
      Rennen.Fern.verschieben(spiel.lauf(), um - seit);
      weiterUm = um;
      pause = null;
      pausen++;
      stille = 0;
    }
    function gemeinsamWeiter() {
      var um = jetzt() + ZAEHLEN_MS;
      sicher({ a: 'weiter', id: runde, k: pausen, seit: pause.seit, um: um });
      weiterAb(pause.seit, um);
    }
    // "Weiter" gedrueckt: darf hier gleich vorgezaehlt werden?
    function darfWeiter() {
      if (phase !== 'rennen' || !pause) return true;
      if (!verbunden || !einerFaehrt()) { weiterAb(pause.seit, jetzt() + ZAEHLEN_MS); return true; }     // faehrt allein
      if (fehlt) return false;
      if (ich === 1) { gemeinsamWeiter(); return true; }
      sicher({ a: 'weiterbitte', id: runde, k: pausen });
      return false;
    }
    function pauseText() {
      if (!verbunden || !einerFaehrt()) return '';
      return fehlt ? 'Das andere Gerät ist kurz weg. Es wird gesucht.' : pause && pause.schaut ? 'Auf dem anderen Gerät werden gerade Bilder angeschaut.' : 'Beide Autos stehen.';
    }

    // ---------- Rennen ----------
    var letzteNummer = 0;
    // Nur Geraet 1. nummer 0 = dieselbe Strecke noch einmal
    function starten(nummer) {
      if (ich !== 1 || !verbunden || (phase !== 'wahl' && phase !== 'ziel') || einerFaehrt() || fehlt) return false;
      nummer = nummer || letzteNummer;
      if (!nummer) return false;
      sicher({ a: 'start', id: runde + 1, nr: nummer });
      beginne(runde + 1, nummer);
      return true;
    }

    function beginne(id, nummer) {
      runde = id;
      letzteNummer = nummer;
      phase = 'laden';
      uebersicht = false;
      meineZeit = null;
      fuehrer = 1; amt = 0; stille = 0;
      pause = null; pausen = 0; weiterUm = 0;
      jeder(function (a) { a.faehrt = true; a.bereit = false; a.zeit = null; });
      zeige('');
      spiel.menueZu();
      spiel.laden(nummer, function () {
        if (runde !== id || phase !== 'laden') return;
        meinAbdruck = spiel.aufstellen(nummer, liste, ich, id);
        faerben();
        spiel.ladeText('Gleich geht es los');
        sicher({ a: 'bereit', id: id, f: spiel.farbe(), ab: meinAbdruck });
        jeder(function (a) { a.ichBereit = id; });
        pruefeBereit();
      });
    }

    function pruefeBereit() {
      var alle = true, gleich = true;
      if (phase !== 'laden') return;
      jeder(function (a) {
        if (!a.bereit || a.ichBereit !== runde) alle = false;
        else if (a.abdruck !== meinAbdruck) gleich = false;
      });
      if (!alle) return;
      if (!gleich) return ende('version');
      if (ich !== 1) return;
      var um = jetzt() + VORLAUF;
      sicher({ a: 'los', id: runde, um: um });
      losgeht(um);
    }

    function losgeht(um) {
      // Sicherheitsnetz, falls die Uhren nicht abgeglichen werden konnten
      startUm = typeof um === 'number' && um - jetzt() < 5000 && jetzt() - um < 180000 ? um : jetzt() + VORLAUF;     // auch nachgeliefert nach einer Unterbrechung
      phase = 'rennen';
      zuletztGesendet = 0;
      spiel.losfahren();
    }

    // Einmal je Bild vor dem Rechnen: Countdown und Rennzeit folgen der gemeinsamen Uhr
    function vorher(lauf, dt) {
      if (phase !== 'rennen') return;
      var t = (jetzt() - startUm) / 1000;
      if (lauf.phase === 'warten' && t >= 0) Rennen.Rennlauf.starten(lauf);
      if (lauf.phase === 'zaehlen') lauf.zaehler = Math.max(0, t - dt);
      if (lauf.phase === 'rennen') lauf.zeit = Math.max(0, t - Rennen.Rennlauf.ZAEHLEN - dt);
    }

    // Einmal je Bild nach dem Rechnen. faehrt = false: Geraet hochkant, hier steht alles
    function nachher(lauf, dt, faehrt) {
      if (phase !== 'rennen') return;
      var j = jetzt(), k;
      for (k = 0; k < lauf.gegner.length; k++) if (lauf.gegner[k].fern) Rennen.Fern.schritt(lauf.gegner[k], j, dt);
      if (!lauf.fuehrt) Rennen.Fern.schrittKi(lauf, j, dt);
      // Das fuehrende Geraet schweigt (andere App, hochkant): hier weiterrechnen
      stille = lauf.phase === 'rennen' && fuehrer !== ich && faehrt ? stille + dt : 0;
      if (stille > STILLE_MAX) uebernehmen();
      if (lauf.phase === 'ziel') {
        phase = 'ziel';
        meineZeit = Math.round(lauf.ergebnis.zeit * 1000) / 1000;
        zielSeit = performance.now();
        sicher({ a: 'ziel', id: runde, zeit: meineZeit, k: lauf.fuehrt ? Rennen.Fern.zeitenPaket(lauf) : [] });
        setTimeout(function () { if (phase === 'ziel') spiel.ergebnis(); }, 650);
        return;
      }
      if (lauf.fuehrt && lauf.verkehrPost.length) { sicher({ a: 'verkehr', id: runde, e: lauf.verkehrPost }); lauf.verkehrPost = []; }
      if (verbunden && lauf.phase === 'rennen' && j - zuletztGesendet >= SENDEN_MS) {
        zuletztGesendet = j;
        var p = Rennen.Fern.paket(lauf.spieler, j);
        p.a = 'p'; p.id = runde;
        v.senden(p);
        if (lauf.fuehrt && faehrt) {
          p = Rennen.Fern.paketKi(lauf, j);
          p.a = 'ki'; p.id = runde;
          v.senden(p);
        }
      }
    }

    // Fuer das Zielbild
    function ergebnis() {
      var zeiten = [], faehrt = einerFaehrt(), text = '', platz, ki = Rennen.Fern.zeiten(spiel.lauf()), alle;
      jeder(function (a) { if (a.faehrt || a.zeit !== null) zeiten.push(a.zeit); });
      alle = ki.concat(zeiten);
      platz = Rennen.Fern.platz(meineZeit, alle);
      spiel.lauf().ergebnis.platz = platz;
      var fertig = zeiten.filter(function (z) { return z !== null; });
      if (!verbunden) text = 'Die Verbindung ist weg.';
      else if (fehlt) text = 'Das andere Gerät ist kurz weg. Es wird gesucht.';
      else if (faehrt) text = 'Das andere Auto fährt noch.';
      else if (!zeiten.length) text = 'Das andere Auto hat aufgehört.';
      return {
        // gerade erst angekommen: kurz warten, ob ein anderes Auto schon frueher im Ziel war
        titel: verbunden && performance.now() - zielSeit < 600 ? 'Im Ziel!'
          : (platz === 1 ? 'Gewonnen! ' : '') + 'Platz ' + platz + ' von ' + (alle.length + 1),
        zeit: meineZeit,
        anderes: fertig.length ? 'Das andere Auto: Platz ' + Rennen.Fern.platz(fertig[0], ki.concat([meineZeit])) + ', ' + Rennen.Werkzeug.zeitText(fertig[0]) : '',
        text: text,
        knoepfe: verbunden && !faehrt && !fehlt
      };
    }

    // ---------- Bildschirme ----------
    function wahlText(text) {
      var warten = fehlt ? 'Das andere Gerät ist kurz weg. Es wird gesucht.' : einerFaehrt() ? 'Das andere Auto fährt noch.' : '';
      text = text || warten;
      el('zz-verbunden').querySelector('.zz-meldung').textContent = text;
      if (uebersicht) return;
      if (ich === 1) spiel.weltwahl(true, text);
      else el('zz-warten').querySelector('.zz-meldung').textContent = text;
    }
    // Verbunden, kein Rennen: Geraet 1 waehlt die Welt, das andere wartet
    function zurWahl(text) {
      phase = 'wahl';
      uebersicht = false;
      zeige(ich === 1 ? '' : 'zz-warten');
      if (ich !== 1) spiel.weltwahl(false);
      wahlText(text);
    }

    function oeffnen() {
      trennen();
      phase = 'aus';
      melde('');
      zeige('zz-start');
    }

    // "Zurück" aus Rennen, Laden oder Ergebnis: eine Stufe, die Verbindung bleibt. Aus der Weltwahl oder dem Warten zum
    // Bild "Ihr seid noch verbunden" (auch von dort kann das andere Geraet den Start geben). Erst dessen "Zurück" beendet die Verbindung.
    function zurueck() {
      if (phase === 'wahl') { spiel.weltwahl(false); uebersicht = true; zeige('zz-verbunden'); wahlText(''); return; }
      if (phase === 'laden' || phase === 'rennen') sicher({ a: 'raus', id: runde });
      if (verbunden) zurWahl('');
      else { phase = 'aus'; zeige('zz-start'); melde(TEXTE.verloren); }
    }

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
      spiel.neigung();                    // Erlaubnis fuer Lenkrad und Kippen: nur direkt nach einem Tipp moeglich
      var meine = verbindungNeu();
      suche = true;
      zeigeEingabe();
      meine.beitreten(eingabe);
    }

    el('zz-erstellen').addEventListener('click', function () {
      spiel.neigung();
      var meine = verbindungNeu();
      el('zz-code-zahl').textContent = '····';
      el('zz-code-text').textContent = 'Einen Moment …';
      zeige('zz-code');
      meine.einladen();
    });
    el('zz-eingeben').addEventListener('click', function () {
      eingabe = '';
      melde('');
      zeigeEingabe();
      zeige('zz-eingabe');
    });
    el('zz-verbinden').addEventListener('click', verbinden);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'weg'].forEach(function (t) {
      var b = document.createElement(t ? 'button' : 'span');
      if (t) {
        b.type = 'button';
        b.setAttribute('data-t', t);
        b.textContent = t === 'weg' ? '⌫' : t;
        if (t === 'weg') b.setAttribute('aria-label', 'Löschen');
        b.addEventListener('click', function () { taste(t); });
      }
      el('zz-tasten').appendChild(b);
    });
    window.addEventListener('keydown', function (ev) {
      if (el('zz-eingabe').style.display !== 'flex' || ev.repeat) return;
      if (/^[0-9]$/.test(ev.key)) taste(ev.key);
      else if (ev.key === 'Backspace') taste('weg');
      else if (ev.key === 'Enter') { ev.preventDefault(); verbinden(); }
    });
    el('zz-start-zurueck').addEventListener('click', function () {
      if (vonAuswahl) { location.href = '../../zuzweit/index.html?v=202612271552'; return; }
      zeige('');
      spiel.startbild();
    });
    ['zz-code-zurueck', 'zz-eingabe-zurueck', 'zz-verbunden-zurueck'].forEach(function (id) { el(id).addEventListener('click', oeffnen); });
    el('zz-warten-zurueck').addEventListener('click', zurueck);
    el('zz-weiter').addEventListener('click', function () { zurWahl(''); });

    return {
      an: function () { return phase !== 'aus'; },        // verbunden oder in einem gemeinsamen Rennen
      verbunden: function () { return verbunden; },
      ich: function () { return ich; },
      phase: function () { return phase; },
      anhalten: anhalten, darfWeiter: darfWeiter, pauseText: pauseText,
      pausiert: function () { return phase === 'rennen' && !!pause; },
      oeffnen: oeffnen, zurueck: zurueck, starten: starten, vorher: vorher, nachher: nachher, ergebnis: ergebnis,
      wunsch: function (art) {
        if (ich === 1) starten(art === 'neu' ? spiel.wuerfeln() : 0);
        else sicher({ a: 'wunsch', id: runde, art: art });
      },
      vonAuswahl: vonAuswahl
    };
  } };
})();
