// Hauptprogramm des Rennspiels: Start, Spielschleife, Anzeigen (Platz, Runde, Tempo, Sterne,
// Countdown, Ziel, Bilder pro Sekunde). Laedt ausser den eigenen Bildern (bilder.js, vor dem Start) nichts nach.
// Gespeichert (nur lokal) werden Steuerung, Lenkung, Landschaft und die Garage.

(function () {
  var T = Rennen.Technik, W = Rennen.Werkzeug;

  // Landschaft (wie die Welt aussieht) und Streckennummer (wo die Strasse langfuehrt). Mit "Los" gibt es eine neue
  // Nummer, "Nochmal" faehrt dieselbe Strecke. Aus der Nummer entsteht die ganze Strecke (strecke-zufall.js).
  var landschaft = null;                                  // folgt aus der Nummer (landschaften.js)
  var Z = Rennen.Zufallsstrecke;
  var platzNr = Rennen.Garage.gewaehlt();                 // gewaehlter Stellplatz der Garage
  var regeln = Rennen.Niveau.regeln(Rennen.Garage.platz(platzNr).niveau);
  // Landschaft waehlen (Startbild): Sommerwald, Winterberge, Wueste oder Zufall. Nur lokal gespeichert.
  var LAND_SCHLUESSEL = 'kinderspiele.rennen.landschaft';
  function landWahlLesen() {
    try { var w = localStorage.getItem(LAND_SCHLUESSEL); if (Rennen.LandschaftWahl.gueltig(w)) return w; } catch (e) {}
    return 'zufall';
  }
  var landWahl = landWahlLesen();
  var streckenNummer = Rennen.LandschaftWahl.nummerWuerfeln(undefined, landWahl);
  var daten = null, strecke = null;
  // Tablets und Handys nehmen von Anfang an die sparsamen Bilder: Auf dem iPad stuerzte die Grafik beim ersten Laden des Sommerwalds ab,
  // mit den sparsamen Bildern nicht mehr (Test vom 30.12.2026). Ausnahme ist der Bergpass ("voll"), er bleibt scharf.
  // Nach einem Absturz (neuLaden) gilt es ueberall, auch am PC
  var TOUCH = navigator.maxTouchPoints > 1, ABSTURZ = false;
  try { ABSTURZ = localStorage.getItem('kinderspiele.rennen.sparsam.2') === '1'; } catch (e) {}
  function streckeBauen(nummer) {
    streckenNummer = nummer;
    landschaft = Rennen.LandschaftWahl.fuer(nummer);
    daten = Rennen.Strecke.zusammen(Z.erzeuge(nummer, landschaft, Rennen.Daten.sommer), landschaft);
    strecke = Rennen.Strecke.bauen(daten, T);
    Rennen.Inhalte.setzen(strecke, daten, regeln);
    Rennen.StreckeGebaut = strecke;
    if (Rennen.GLLeinwand) Rennen.GLLeinwand.sparsam = ABSTURZ || TOUCH && !daten.voll;
  }
  streckeBauen(streckenNummer);
  var leinwand = document.getElementById('buehne');
  var zeichner = new Rennen.Zeichner(leinwand, strecke);

  var rennNummer = 0;
  var lauf = null;
  var zz = null;                  // Rennen zu zweit (zuzweit.js), weiter unten angelegt
  var elBestzeit = document.getElementById('bestzeit');      // im Ziel: gleich die feste Strecke derselben Welt fahren
  var bl = null, rekordWelt = null;     // Bestenliste (bestenliste.js); rekordWelt: gerade wird deren feste Strecke gefahren

  var serie = null, serienFahrt = false;      // Serie durch alle Welten (serie.js); serienFahrt: gerade laeuft ein Rennen daraus

  var elTempo = document.getElementById('tempo-zahl'), tempoWarnt = false;
  var elPlatz = document.getElementById('platz');
  var elRunde = document.getElementById('runde');
  var elZeit = document.getElementById('zeit');
  var elAbstand = document.getElementById('abstand'), abstandSeit = 0;
  var elMeldung = document.getElementById('meldung');
  var elLand = document.getElementById('landschaft-name');
  var elFps = document.getElementById('fps');
  var elStart = document.getElementById('startschirm');
  var elDrehen = document.getElementById('drehen');
  var elZaehler = document.getElementById('zaehler');
  var elSterne = document.getElementById('sterne');
  var elPunkte = document.getElementById('sterne-punkte');
  var elSterneText = document.getElementById('sterne-text');
  var elZiel = document.getElementById('zielschirm');
  var punkte = [];

  // Innere Zeichenbreite (die Hoehe folgt dem Bildschirm): so fein wie der Bildschirm, hoechstens 2048 ("voll": 2360). Wird das Bild im
  // Rennen zu langsam, geht es von selbst eine Stufe herunter und bleibt dort (auch beim naechsten Mal, nur auf diesem Geraet).
  // Zwei Saetze: "normal" und "scharf" (Welten mit "scharf: true", die der Grafikchip malt; iPad 11 gemessen: 2048 braucht im Tunnel 10,6 ms, draussen 7,1 ms).
  // Dritter Satz "voll" (Welten mit "voll: true"): bis 2360, das ist jeder Bildpunkt des iPad 11.
  var BREITEN = [2360, 2048, 1600, 1280, 1024];
  function breitenSatz(schluessel, hoechstens) {
    var w = Math.max(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1), i = 0, merk = 0;
    try { merk = parseInt(localStorage.getItem(schluessel), 10) || 0; } catch (e) {}
    if (ABSTURZ || TOUCH && hoechstens < 2360) hoechstens = Math.min(hoechstens, 1600);
    while (i < BREITEN.length - 1 && (BREITEN[i] > hoechstens || BREITEN[i] > w * 1.12 || merk && BREITEN[i] > merk)) i++;
    return { breite: BREITEN[i], schluessel: schluessel, n: 0, summe: 0, vorher: 0, langsam: 0, fest: false };
  }
  // Neue Schluessel (14.29): Der volle Grafikspeicher hatte die Stufen auf dem iPad zu Unrecht gesenkt, darum einmal neu anfangen
  var NORMAL = breitenSatz('kinderspiele.rennen.bildbreite.3', 2048), SCHARF = breitenSatz('kinderspiele.rennen.bildbreite.scharf.3', 2048), VOLL = breitenSatz('kinderspiele.rennen.bildbreite.voll.2', 2360);
  function satz() { return zeichner.ctx !== zeichner.ctx2d && (zeichner.daten.voll || zeichner.daten.scharf) ? (zeichner.daten.voll ? VOLL : SCHARF) : NORMAL; }
  function bildBreite() { return zeichner.ctx === zeichner.ctx2d && !zeichner.daten.fein ? 1024 : satz().breite; }      // ohne Grafikchip klein, sonst ruckelt es

  // Alle 90 Bilder: mittlerer Abstand zwischen zwei Bildern. Zweimal nacheinander unter etwa 50 Bildern je Sekunde: eine Stufe
  // groeber. Hilft das nicht (Stromsparmodus mit 30 Bildern), zurueck zur feineren Stufe und dabei bleiben.
  function breiteAnpassen(dt) {
    var M = satz(), mittel, i = BREITEN.indexOf(M.breite);
    if (zeichner.ctx === zeichner.ctx2d && !zeichner.daten.fein || M.fest || dt <= 0 || dt > 0.1) return;
    M.n++; M.summe += dt;
    if (M.n < 90) return;
    mittel = M.summe / M.n; M.n = 0; M.summe = 0;
    if (M.vorher) {
      if (mittel > M.vorher * 0.92) { M.breite = BREITEN[i - 1]; M.fest = true; anzeigeAendern(); return; }
      M.vorher = 0;
      try { localStorage.setItem(M.schluessel, String(M.breite)); } catch (e) {}
    }
    M.langsam = mittel > 0.0205 ? M.langsam + 1 : 0;
    if (M.langsam < 2 || i >= BREITEN.length - 1) return;
    M.langsam = 0; M.vorher = mittel;
    M.breite = BREITEN[i + 1];
    anzeigeAendern();
  }
  var laeuft = false;             // nach "Los"
  var quer = true;
  var letzteZeit = null;
  var groesseAlt = '';
  var meldungBis = 0;
  var elKunst = document.getElementById('kunst-meldung'), kunstBis = 0;
  var zielGezeigt = false;
  var zaehlerText = '';
  var elStatus = document.getElementById('startstatus');
  var startet = false;         // zwischen Tipp auf eine Welt und Rennstart (die Bilder werden noch geladen)
  // Welten-Kacheln aus der Liste der Landschaften bauen (Reihenfolge wie in landschaften.js) plus "Zufall" als letzte Kachel.
  // Die Vorschau wird aus den Daten der Landschaft gezeichnet (vorschau.js). Ein Tipp auf eine Kachel startet das Rennen.
  var elWelten = document.getElementById('welten');
  var weltListe = Rennen.LandschaftWahl.reihenfolge.concat(['zufall']);
  var weltBilder = {};
  (function () {
    var k, b, c, n, pl;
    for (k = 0; k < weltListe.length; k++) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'welt';
      b.setAttribute('data-land', weltListe[k]);
      c = document.createElement('canvas');
      c.width = Rennen.Vorschau.BREITE; c.height = Rennen.Vorschau.HOEHE;
      n = document.createElement('span');
      n.className = 'welt-name';
      n.textContent = weltListe[k] === 'zufall' ? 'Zufall' : Rennen.Landschaften[weltListe[k]].name;
      pl = document.createElement('i');
      pl.className = 'welt-play';
      b.appendChild(c); b.appendChild(n); b.appendChild(pl);
      elWelten.appendChild(b);
      weltBilder[weltListe[k]] = c;
    }
  })();
  // Vorschauen mit der gewaehlten Farbe neu zeichnen
  function weltenMalen() {
    var p = Rennen.Garage.platz(platzNr), k;
    for (k = 0; k < weltListe.length; k++) {
      if (weltListe[k] === 'zufall') Rennen.Vorschau.zufall(weltBilder.zufall);
      else Rennen.Vorschau.welt(weltBilder[weltListe[k]], Rennen.Landschaften[weltListe[k]], p.farbe);
    }
    kartMalen(document.getElementById('pille-auto-bild'), p.farbe);
  }
  // Bilder pro Sekunde (nur Testanzeige)
  var fps = { anzahl: 0, seit: 0, laengster: 0, rechnen: 0, sichtbar: /[?&]messen\b/.test(location.search), fehler: '', hilfe: null };
  // Messzeile auf der Testseite: Ort und Dauer des laengsten Haengers und die letzte Fehlermeldung. Bleibt nur auf dem Geraet;
  // sie wird laufend gemerkt, damit sie nach einem Einfrieren und Neuladen noch dasteht.
  var MESS_SCHLUESSEL = 'kinderspiele.rennen.messung', messAlt = '';
  if (fps.sichtbar) {
    try { messAlt = localStorage.getItem(MESS_SCHLUESSEL) || ''; } catch (e) {}
    window.addEventListener('error', function (ev) { fps.fehler = String(ev.message).slice(0, 90) + ' (' + String(ev.filename).split('/').pop().split('?')[0] + ':' + ev.lineno + ')'; });
  }
  function messOrt() {
    var S = lauf && lauf.strecke, sp = lauf && lauf.spieler;
    return S && sp ? Math.floor(sp.position / S.segLaenge) + (S.teile[Math.floor(sp.position / S.segLaenge) % S.teile.length].tunnel ? ' im Tunnel' : '') : '';
  }
  if (fps.sichtbar) elFps.classList.add('messen');   // Messzeile nur zum Prüfen: …/rennen/?messen

  var i;
  for (i = 0; i < regeln.turbo.sterne; i++) {
    var p = document.createElement('span');
    p.className = 'punkt';
    elPunkte.appendChild(p);
    punkte.push(p);
  }

  // Neues Rennen mit dem Auto und dem Niveau der gewaehlten Garage. Das Niveau aendert sich nur
  // zwischen den Rennen (nach dem Ziel), nie waehrend der Fahrt.
  // gemeinsam: Rennen zu zweit (zuzweit.js), mit festen Werten statt des Niveaus der Garage
  function rennSamen(nr) { return rekordWelt ? Rennen.Bestenliste.SAMEN : serienFahrt ? serie.samen() : 1000 + nr * 17; }
  // Wer gleich am Start steht, fuer das Ladebild (dieselbe Rechnung wie in neuesRennen). Zu zweit nur das eigene Fahrzeug
  function mitfahrer() {
    if (zz.an()) return [];
    var farbe = Rennen.Garage.platz(platzNr).farbe, l = { auto: { farbe: farbe } };
    l.gegner = Rennen.Gegner.farben(W.zufallsfolge(rennSamen(rennNummer + 1)), farbe).slice(0, Rennen.Regeln.gegnerTempo.length).map(function (f) { return { farbe: f }; });
    if (serienFahrt) serie.aufstellen(l);
    return l.gegner;
  }
  function neuesRennen(gemeinsam) {
    rennNummer++;
    var platz = Rennen.Garage.platz(platzNr);
    if (gemeinsam) { regeln = Rennen.Fern.regeln(gemeinsam.nummern.length); Rennen.Inhalte.setzen(strecke, daten, regeln); }
    else regeln = Rennen.Niveau.vorbereiten(strecke, daten, rekordWelt ? Rennen.Bestenliste.NIVEAU : serienFahrt ? serie.niveau() : platz.niveau);
    Rennen.Regeln = regeln;
    lauf = Rennen.Rennlauf.neu(strecke, regeln, gemeinsam ? gemeinsam.samen : rennSamen(rennNummer), { form: Rennen.Autos.ERSATZ_FORM, farbe: platz.farbe }, gemeinsam);
    if (serienFahrt) serie.aufstellen(lauf);
    zeichner.spielerAuto = lauf.auto;
    zeichner.saltoVorbereiten(platz.farbe);     // Salto-Bilder in der Wagenfarbe, vor dem Countdown
    // Rundumblick einrichten (dauert beim ersten Mal eine Viertelsekunde): jetzt, nicht erst an der Tunneleinfahrt
    if (strecke.tunnel && strecke.tunnel.length && daten.tunnel && daten.tunnel.form === 'bogen') Rennen.Umschau.moeglich();
    Rennen.Lauf = lauf;
    Rennen.Zustand = lauf.spieler;
    zielGezeigt = false;
    meldungBis = 0;
    elMeldung.className = '';
    kunstBis = 0;
    elKunst.className = '';
    Rennen.Eingabe.setzeSprung(false, false);
    elZiel.style.display = 'none';
  }

  function anzeigeAendern() {
    var breite = window.innerWidth, hoehe = window.innerHeight;
    quer = breite >= hoehe;
    elDrehen.style.display = (quer || !laeuft) ? 'none' : 'flex';      // Auf dem Startbild darf das iPad auch hochkant stehen, das Rennen braucht Querformat
    if (!quer) Rennen.Eingabe.loslassen();
    var bb = bildBreite(), f = bb / 1024, h = W.begrenze(Math.round(bb * hoehe / breite), Math.round(420 * f), Math.round(820 * f));
    var schluessel = bb + 'x' + h;
    if (schluessel !== groesseAlt) {
      groesseAlt = schluessel;
      zeichner.groesse(bb, h);
      neuMalen = true;
    }
    zeichner.flach = hoehe < 500;     // Handy quer: Fahrzeuge kleiner (siehe fahrzeugMassPruefen)
  }

  function zeigeMeldung(text, sekunden, lang) {
    elMeldung.textContent = text;
    elMeldung.className = 'sichtbar' + (lang ? ' lang' : '');
    meldungBis = (pauseSeit || performance.now()) + sekunden * 1000;
  }

  function ereignisseVerarbeiten() {
    var e = lauf.ereignisse, k, art;
    for (k = 0; k < e.length; k++) {
      art = e[k];
      if (art === 'turbo') zeigeMeldung('TURBO!', 1.2);
      else if (art === 'hart') zeigeMeldung('Autsch!', 0.9);
      else if (art === 'pfuetze') zeigeMeldung('Rutsch!', 0.8);
      else if (art === 'runde') zeigeMeldung('Letzte Runde!', 1.6);
      else if (art === 'kunst') {
        elKunst.textContent = Rennen.KunstBild.meldung(lauf.kunstMeldung);
        elKunst.className = 'sichtbar';
        kunstBis = performance.now() + 1400;
      }
    }
    e.length = 0;
  }

  function anzeigen(jetzt) {
    var sp = lauf.spieler, k, text, neuText;
    elTempo.textContent = Rennen.Fahren.tempoAnzeige(sp);
    var warnt = Rennen.Fahren.zuSchnell(sp);
    if (warnt !== tempoWarnt) { tempoWarnt = warnt; elTempo.parentNode.classList.toggle('zu-schnell', warnt); }
    elPlatz.textContent = lauf.gegner.length ? 'Platz ' + Rennen.Rennlauf.platz(lauf) + ' von ' + (lauf.gegner.length + 1) : '';
    var fremd = lauf.fern && lauf.phase === 'rennen' ? lauf.gegner.filter(function (g) { return g.fern; }) : [];
    if (fremd.length === 1) text = Rennen.Fern.abstandText(fremd[0], sp);
    else if (!serie || lauf.fern || lauf.phase !== 'rennen') text = '';
    else if (jetzt - abstandSeit > 250 || jetzt < abstandSeit) { abstandSeit = jetzt; text = Rennen.Rennlauf.abstandText(lauf); }      // viermal je Sekunde, sonst flackern die Zahlen
    else text = elAbstand.textContent;
    if (elAbstand.textContent !== text) elAbstand.textContent = text;
    elRunde.textContent = 'Runde ' + Math.max(1, sp.runde) + ' von ' + regeln.runden;
    elZeit.textContent = (lauf.phase === 'rennen' || lauf.phase === 'ziel') ? W.zeitText(lauf.zeit) : '';

    // Sterne bis zum Turbo
    var imTurbo = sp.turbo > 0;
    elSterne.className = imTurbo ? 'turbo' : '';
    for (k = 0; k < punkte.length; k++) punkte[k].className = (imTurbo || k < sp.sterne) ? 'punkt voll' : 'punkt';
    if (imTurbo) text = 'TURBO!';
    else {
      k = regeln.turbo.sterne - sp.sterne;
      text = k === 1 ? 'Noch 1 Stern bis Turbo' : 'Noch ' + k + ' Sterne bis Turbo';
    }
    if (elSterneText.textContent !== text) elSterneText.textContent = text;

    // Name der Landschaft waehrend des Countdowns
    var landName = lauf.phase === 'zaehlen' ? daten.landschaftName : '';
    if (elLand.textContent !== landName) elLand.textContent = landName;

    // Countdown und "Los!"
    var zahl = Rennen.Rennlauf.zahl(lauf);
    neuText = zahl > 0 ? String(zahl) : (lauf.losZeigen > 0 ? 'Los!' : '');
    if (neuText !== zaehlerText) {
      zaehlerText = neuText;
      elZaehler.textContent = neuText;
      elZaehler.className = neuText ? ('sichtbar' + (neuText === 'Los!' ? ' los' : '')) : '';
    }

    ereignisseVerarbeiten();
    if (meldungBis && jetzt > meldungBis) {
      meldungBis = 0;
      elMeldung.className = '';
    }

    if (kunstBis && jetzt > kunstBis) { kunstBis = 0; elKunst.className = ''; }


    // Ziel
    if (lauf.phase === 'ziel' && !zielGezeigt) {
      zielGezeigt = true;
      Rennen.Eingabe.loslassen();
      zielKnoepfe(!serienFahrt);
      if (elBestzeit) elBestzeit.style.display = 'none';
      if (serie) document.getElementById('serie-weiter').style.display = serienFahrt ? '' : 'none';
      if (lauf.fern) { gemeinsamesErgebnis(); return; }      // zaehlt nicht fuer das Niveau der Garage
      var erg = lauf.ergebnis;
      document.getElementById('ziel-platz').textContent = 'Platz ' + erg.platz + ' von ' + (lauf.gegner.length + 1);
      document.getElementById('ziel-zeit').textContent = 'Zeit: ' + W.zeitText(erg.zeit);
      document.getElementById('ziel-sterne').textContent = 'Sterne: ' + erg.sterne;
      document.getElementById('ziel-strecke').textContent = 'Strecke ' + streckenNummer + ' \u00b7 ' + daten.landschaftName;
      document.getElementById('ziel-warten').textContent = '';
      elZiel.style.display = 'flex';
      if (rekordWelt) {       // zaehlt fuer die Bestenliste, nicht fuer das Niveau der Garage
        document.getElementById('neue-strecke').style.display = 'none';
        document.getElementById('ziel-warten').textContent = bl.fertig(erg.zeit, rekordWelt);
        return;
      }
      if (serienFahrt) { document.getElementById('ziel-warten').textContent = serie.fertig(lauf); return; }      // hat eigene Gegner, die Garage bleibt, wie sie ist
      // Das Rennen ist beendet: das Niveau fuer das naechste Rennen anpassen (abgebrochene Rennen kommen nie hierher)
      Rennen.Garage.rennenBeendet(platzNr, Rennen.Niveau.bewerten(lauf));
      // Die Strecken wechseln und sind verschieden schnell (pruefen-vergleichbar.js): Fuer die Bestenliste zaehlt nur die feste Strecke der Welt
      if (elBestzeit) {
        elBestzeit.style.display = '';
        document.getElementById('ziel-warten').textContent = 'Jede Strecke ist anders. Darum zählt diese Zeit nicht für die Bestenliste.';
      }
    }
  }

  function zielKnoepfe(an) {
    document.getElementById('nochmal').style.display = document.getElementById('neue-strecke').style.display = an ? '' : 'none';
  }
  // Zielbild zu zweit: aendert sich noch, solange das andere Auto faehrt
  function gemeinsamesErgebnis() {
    if (!lauf.fern || lauf.phase !== 'ziel') return;
    var e = zz.ergebnis();
    document.getElementById('ziel-platz').textContent = e.titel;
    document.getElementById('ziel-zeit').textContent = 'Deine Zeit: ' + W.zeitText(e.zeit);
    document.getElementById('ziel-sterne').textContent = e.anderes;
    document.getElementById('ziel-strecke').textContent = 'Strecke ' + streckenNummer + ' \u00b7 ' + daten.landschaftName;
    document.getElementById('ziel-warten').textContent = e.text;
    zielKnoepfe(e.knoepfe);
    elZiel.style.display = 'flex';
  }

  function bildratePruefen(jetzt, dt) {
    fps.anzahl++;
    if (dt * 1000 > fps.laengster) fps.laengster = dt * 1000;
    if (fps.sichtbar && laeuft && lauf.zeit > 0 && !document.hidden && dt * 1000 > (fps.hilfe ? fps.hilfe.ms : 60)) fps.hilfe = { ms: Math.round(dt * 1000), ort: messOrt() };
    if (jetzt - fps.seit >= 500) {
      var schnitt = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit));                 // langsamste Stelle dieses Rennens
      if (fps.sichtbar && laeuft && lauf.zeit > 0 && !document.hidden && fps.laengster < 400 && (!fps.lahm || schnitt < fps.lahm.wert)) fps.lahm = { wert: schnitt, ort: messOrt() };
      if (fps.sichtbar) {
        elFps.textContent = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit)) +
          ' Bilder/s, laengstes ' + Math.round(fps.laengster) + ' ms, Rechenzeit ' + fps.rechnen.toFixed(1) + ' ms' +
          (zeichner.ctx === zeichner.ctx2d ? ', alte Art' + (Rennen.GLLeinwand.grund ? ' (' + Rennen.GLLeinwand.grund + ')' : '') : ', neue Art') + ', Breite ' + bildBreite() + ', Stelle ' + messOrt() + (fps.hilfe ? ', groesster Haenger ' + fps.hilfe.ms + ' ms bei ' + fps.hilfe.ort : '') + (fps.lahm ? ', langsamste Stelle ' + fps.lahm.wert + ' Bilder/s bei ' + fps.lahm.ort : '') +
          (fps.fehler ? ', FEHLER ' + fps.fehler : '') + (messAlt ? ' | davor: ' + messAlt : '');
        if (laeuft) try { localStorage.setItem(MESS_SCHLUESSEL, elFps.textContent.split(' | davor')[0]); } catch (e) {}
      }
      fps.anzahl = 0;
      fps.laengster = 0;
      fps.rechnen = 0;
      fps.seit = jetzt;
    }
  }

  // --- Pause (js/pause.js): Rennen, Uhr und Meldungen bleiben stehen. Zu zweit stehen beide Geraete (zuzweit.js) ---------
  var pauseSeit = 0, pauseDa = false, neuMalen = false;
  var pause = window.Pause.neu({
    nach: document.getElementById('zurueck'),
    vorzaehlen: 3,
    anhalten: function () {
      pauseSeit = performance.now();
      Rennen.Eingabe.loslassen();
      if (lauf.fern) zz.anhalten(Rennen.Umschau.an());
    },
    weiter: function () {
      var dauer = performance.now() - pauseSeit;
      if (meldungBis) meldungBis += dauer;
      if (kunstBis) kunstBis += dauer;
      pauseSeit = 0;
      letzteZeit = null;
      Rennen.Eingabe.loslassen();
    },
    zurueck: function () { zumStartbild({ preventDefault: function () {} }); },
    darfWeiter: function () {
      if (lauf.fern && !zz.pausiert()) return true;      // laengst fuer beide entschieden
      return quer && (!lauf.fern || zz.darfWeiter());
    }
  });
  var elPauseHinweis = document.createElement('p');
  elPauseHinweis.id = 'pause-hinweis';
  document.getElementById('pause-text').insertAdjacentElement('afterend', elPauseHinweis);
  var elPauseWeiter = document.getElementById('pause-weiter');

  // Die Taste gibt es vom Countdown bis zum Ziel
  function pauseTaste(an) {
    if (an === pauseDa) return;
    pauseDa = an;
    if (!an) pauseSeit = 0;
    pause.spielt(an);
  }
  // Einmal je Bild. true = alles steht
  function pausePruefen() {
    pauseTaste(laeuft && (lauf.phase === 'zaehlen' || lauf.phase === 'rennen' || pause.steht()));
    if (!pause.steht()) return false;
    if (lauf.fern && !zz.pausiert() && !elPauseWeiter.hidden) zz.anhalten();      // waehrend 3, 2, 1 wieder angehalten
    var text = !quer ? 'Bitte das Gerät quer drehen.' : lauf.fern ? zz.pauseText() : '';
    if (elPauseHinweis.textContent !== text) elPauseHinweis.textContent = text;
    return true;
  }

  // --- Umschauen im Eistunnel (umschau.js): Das Rennen steht wie in der Pause, auch zu zweit. Geoeffnet mit dem Knopf oder
  // durch Bremsen bis zum Stand. Danach zaehlt die Pause 3, 2, 1, und das Auto hat wieder sein Tempo von vorher.
  var elUmschau = document.getElementById('umschau-knopf'), umschauTempo = 0;
  function tunnelHier() {
    if (!daten.tunnel || daten.tunnel.form !== 'bogen' || !strecke.tunnel) return null;
    var t = strecke.teile[Math.floor(Rennen.Rennlauf.weltZ(lauf, lauf.spieler) / strecke.segLaenge) % strecke.teile.length];
    return t && t.tunnel;
  }
  function umschauAuf() {
    var tu = laeuft && quer && lauf.phase === 'rennen' && !pause.steht() && tunnelHier(), sp = lauf.spieler;
    if (!tu || !Rennen.Umschau.oeffnen(strecke, tu, Rennen.Rennlauf.weltZ(lauf, sp) / strecke.segLaenge, sp.x, sp.tempo / strecke.segLaenge, umschauZu)) return;
    pause.anhalten();
    elUmschau.hidden = true;
    sp.tempo = Math.max(sp.tempo, umschauTempo);
  }
  function umschauZu() {
    Rennen.Umschau.schliessen();
    pause.weiter();
  }
  // Einmal je Bild im Rennen: Knopf zeigen, Stand erkennen
  function umschauPruefen() {
    var sp = lauf.spieler, da = laeuft && lauf.phase === 'rennen' && !sp.flug && !!tunnelHier() && !(daten.tunnel.gemalt && daten.tunnel.gemalt.halle) && Rennen.Umschau.moeglich();
    if (elUmschau.hidden === da) elUmschau.hidden = !da;
    if (!Rennen.Eingabe.bremse) umschauTempo = sp.tempo;
    else if (da && sp.tempo < 0.03 * T.hoechstTempo) umschauAuf();
  }
  elUmschau.addEventListener('pointerdown', function (ev) { if (ev.button > 0) return; ev.preventDefault(); ev.stopPropagation(); umschauAuf(); });
  elUmschau.addEventListener('click', umschauAuf);

  function rahmen(jetzt) {
    requestAnimationFrame(rahmen);
    var beginn = performance.now();
    var dt = letzteZeit === null ? 0 : (jetzt - letzteZeit) / 1000;
    letzteZeit = jetzt;
    if (dt < 0) dt = 0;
    var echt = dt;
    if (pausePruefen()) {
      if (Rennen.Umschau.an()) {
        if (elPauseWeiter.hidden) Rennen.Umschau.schliessen();      // auf dem anderen Geraet geht es weiter
        else if (quer) Rennen.Umschau.bild(jetzt);
      }
      if (neuMalen) zeichner.zeichne(lauf.spieler, lauf);
      neuMalen = false;
      return;
    }
    if (dt > 0.1) dt = 0.1;   // nach einer Pause nicht aufholen
    if (bereitet) return;                                    // die Haeppchen malen selbst
    if (rollt) { einrollenBild(dt, echt); return; }
    // Fahren. Im Hochformat pausiert alles.
    if (laeuft && lauf.fern) {
      zz.vorher(lauf, dt);
      if (quer) Rennen.Rennlauf.aktualisiere(lauf, Rennen.Eingabe, dt);
      zz.nachher(lauf, dt, quer);
      for (var f = 0; f < lauf.gegner.length; f++) if (lauf.gegner[f].fern) lauf.gegner[f].deckung = Rennen.Fern.deckung(lauf.gegner[f], lauf.spieler);
    } else if (laeuft && quer) Rennen.Rennlauf.aktualisiere(lauf, Rennen.Eingabe, dt);
    umschauPruefen();
    if (zeichner.breite !== bildBreite()) anzeigeAendern();      // andere Zeichenart (neue Welt oder Rueckfall)
    zeichner.zeichne(lauf.spieler, lauf);
    anzeigen(jetzt);
    if (laeuft && quer && !document.hidden) breiteAnpassen(echt);
    var rechnen = performance.now() - beginn;
    if (rechnen > fps.rechnen) fps.rechnen = rechnen;
    bildratePruefen(jetzt, echt);
  }

  // --- Garagen und Farben ----------------------------------------------------------------
  var elGarage = document.getElementById('garage');
  var elFarben = document.getElementById('farben');
  var elRueckfrage = document.getElementById('rueckfrage');
  var elRueckOk = document.getElementById('rueck-ok');
  var elRueckKnopf = document.getElementById('gegner-zurueck');
  var A = Rennen.Autos;

  // Das Kart aus dem Sommerwald in der Farbe. Fehlt sein Bild, das gezeichnete Auto (immer dieselbe Form).
  function kartMalen(leinwand, farbe) {
    var c = leinwand.getContext('2d'), B = leinwand.width, H = leinwand.height;
    var bild = Rennen.Fahrzeuge.mobil(Rennen.Landschaften.sommerwald, farbe, false, true);
    c.clearRect(0, 0, B, H);
    if (!bild) return;                 // noch nicht geladen: leer statt einer einfachen Ersatzzeichnung
    var k = Math.min(B / bild.width, H / bild.height), w = bild.width * k, h = bild.height * k;
    c.drawImage(bild, (B - w) / 2, (H - h) / 2, w, h);
  }

  function garageZeigen() {
    var k, knopf, c, p, t;
    elGarage.innerHTML = '';
    for (k = 0; k < Rennen.Garage.ANZAHL; k++) {
      p = Rennen.Garage.platz(k);
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'platz' + (k === platzNr ? ' gewaehlt' : '');
      knopf.setAttribute('data-platz', String(k));
      knopf.setAttribute('aria-pressed', String(k === platzNr));
      c = document.createElement('canvas');
      c.width = 256; c.height = 180;
      kartMalen(c, p.farbe);
      t = document.createElement('span');
      t.textContent = 'Garage ' + (k + 1);
      knopf.appendChild(c);
      knopf.appendChild(t);
      knopf.addEventListener('click', function () {
        if (!garageTipp()) return;
        platzNr = parseInt(this.getAttribute('data-platz'), 10);
        Rennen.Garage.waehle(platzNr);
        rueckfrageAus();
        garageZeigen();
        neuesRennen();
      });
      elGarage.appendChild(knopf);
    }
    farbenZeigen();
  }

  // Ein Tipp auf eine Farbe gilt sofort fuer die gewaehlte Garage
  function farbenZeigen() {
    var p = Rennen.Garage.platz(platzNr), k, knopf;
    elFarben.innerHTML = '';
    for (k = 0; k < A.WAHL_FARBEN; k++) {
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'farb-knopf' + (k === p.farbe ? ' gewaehlt' : '');
      knopf.setAttribute('data-farbe', String(k));
      knopf.setAttribute('aria-label', A.FARBEN[k].name);
      knopf.setAttribute('aria-pressed', String(k === p.farbe));
      knopf.style.background = 'linear-gradient(' + A.FARBEN[k].oben + ',' + A.FARBEN[k].unten + ')';
      knopf.addEventListener('click', function () {
        if (!farbenTipp()) return;
        Rennen.Garage.farbeAendern(platzNr, parseInt(this.getAttribute('data-farbe'), 10));
        garageZeigen();
        neuesRennen();
      });
      elFarben.appendChild(knopf);
    }
  }

  // Nur ein kurzes Antippen zaehlt: Wer den Finger bewegt (Wischen) oder lange liegen laesst, loest nichts aus.
  // Liefert eine Funktion, die beim Klick sagt, ob es ein Antippen war.
  function tippSchutz(element) {
    var finger = null, gewischt = false;
    element.addEventListener('touchstart', function (ev) {
      var t = ev.touches[0];
      finger = { x: t.clientX, y: t.clientY, seit: performance.now() };
      gewischt = ev.touches.length > 1;
    }, { passive: true });
    element.addEventListener('touchend', function (ev) {
      var t = ev.changedTouches[0];
      if (finger && (Math.abs(t.clientX - finger.x) > 12 || Math.abs(t.clientY - finger.y) > 12 || performance.now() - finger.seit > 800)) gewischt = true;
    }, { passive: true });
    return function () {
      var nein = gewischt;
      gewischt = false;
      return !nein;
    };
  }
  var garageTipp = tippSchutz(elGarage), farbenTipp = tippSchutz(elFarben);

  function rueckfrageZu() {
    elRueckfrage.className = '';
    elRueckKnopf.style.display = '';
  }
  function rueckfrageAus() {
    rueckfrageZu();
    elRueckOk.className = '';
  }
  elRueckKnopf.addEventListener('click', function () {
    elRueckOk.className = '';
    elRueckKnopf.style.display = 'none';
    elRueckfrage.className = 'sichtbar';
  });
  document.getElementById('rueck-nein').addEventListener('click', rueckfrageZu);
  document.getElementById('rueck-ja').addEventListener('click', function () {
    Rennen.Garage.niveauZuruecksetzen(platzNr);
    rueckfrageZu();
    elRueckOk.className = 'sichtbar';
  });

  // --- Ladebild (ladewelt.js): alle Bilder der Welt fertig haben, bevor Countdown und Rennen beginnen ----------
  // Farbe im Bild: Bilder laden bis 35 %, Strecke bauen bis 45 %, Einrollen bis 100 %
  var ladeNummer = 0;   // wird beim Abbrechen weitergezaehlt, damit ein alter Ladevorgang nichts mehr startet
  function weltLaden(nummer, weiter) {
    var meine = ++ladeNummer, Lade = Rennen.Ladewelt;
    Lade.zeigen(nummer, Rennen.Garage.platz(platzNr).farbe, ladeVorher, mitfahrer());
    ladeVorher = 0;
    var pfade = Rennen.Bilder.pfade(Rennen.LandschaftWahl.fuer(nummer));
    Rennen.Bilder.nurBehalten(pfade.concat(Rennen.Bilder.vorschauPfade(Rennen.Landschaften)));
    var versuch = 0;
    function holen() {
      Rennen.Bilder.laden(pfade, function (n, gesamt) {
        if (meine === ladeNummer) Lade.stand(0.35 * n / gesamt);
      }, function () {
        if (meine !== ladeNummer) return;
        // Fehlen Dateien, zweimal kurz warten und neu holen. Fehlen dann noch viele, lieber zurueck als ein Rennen ohne Bilder
        var fehlt = pfade.filter(function (p) { return !Rennen.Bilder.holen(p); }).length;
        if (fehlt && versuch < 2) { versuch++; setTimeout(function () { if (meine === ladeNummer) holen(); }, 500); return; }
        if (fehlt > pfade.length / 10) { aufbauFehler('Es fehlen ' + fehlt + ' Bilder'); return; }
        Lade.stand(0.45);
        Lade.gemalt(function () { if (meine === ladeNummer) aufbauen(weiter); });
      });
    }
    holen();
  }
  // Bricht der Aufbau ab oder stuerzt die Grafik ab, sind gemalte Bilder verloren und das Ladebild bliebe stehen. Dann die Seite
  // neu laden und dieselbe Welt von selbst noch einmal starten, mit sparsamen Bildern. Zu zweit geht das nicht (Verbindung).
  var NEUSTART = 'kinderspiele.rennen.neustart', SPARSAM = 'kinderspiele.rennen.sparsam.2', grafikWeg = false, letzterStart = null;
  var ladeVorher = 0;                                        // Stand des Ladebilds vor dem Neuladen
  var neustarts = 0;                                         // wie oft hintereinander schon neu geladen (steht nur ueber das Neuladen hinweg im Speicher)
  function neuLaden() {
    var n = neustarts + 1;
    if (n > 2 || !letzterStart) return false;
    ladeNummer++;                                            // laufende Haeppchen anhalten, das Ladebild bleibt
    if (!Rennen.Ladewelt.an()) Rennen.Ladewelt.zeigen(streckenNummer, Rennen.Garage.platz(platzNr).farbe, 0, lauf && !lauf.fern ? lauf.gegner : []);
    try {
      localStorage.setItem(SPARSAM, '1');
      sessionStorage.setItem(NEUSTART, JSON.stringify({ n: n, start: letzterStart, lade: Rennen.Ladewelt.sichern() }));
    } catch (e) { return false; }
    location.reload();
    return true;
  }
  function zurStartseite() {
    document.getElementById('lade-zurueck').click();
    if (grafikWeg) location.reload();                        // sonst waeren die gemalten Bilder auch beim naechsten Start leer
  }
  function aufbauFehler(e) {
    if (window.console) console.error('Aufbau der Welt: ' + (e && e.stack || e));
    rollt = null; laeuft = bereitet = false; zeichner.probe = false; zeichner.schlange = null;
    if (zz.an() || !neuLaden()) zurStartseite();
  }
  function aufbauen(weiter) { try { weiter(); } catch (e) { aufbauFehler(e); } }
  zeichner.beiVerlust = function () {
    grafikWeg = true;
    var laedt = Rennen.Ladewelt.an();
    if (laedt) { ladeNummer++; Rennen.Ladewelt.einfrieren(); }
    else if (laeuft && !zz.an() && zeichner.bilderLeer() && neuLaden()) return;      // sofort das Ladebild, nie ein Rennen mit leeren Bildern
    setTimeout(function () {                                 // der Grafikteil braucht kurz, bis er wieder da ist
      if (laedt) { if (Rennen.Ladewelt.an() && (zz.an() || !neuLaden())) zurStartseite(); }
      else if (laeuft && !zz.an() && zeichner.bilderLeer()) neuLaden();
    }, 500);
  };
  function ladeText(text) { Rennen.Ladewelt.text(text === 'Gleich geht es los' ? '' : text); }
  document.getElementById('lade-zurueck').addEventListener('click', function (ev) {
    ladeNummer++;
    startet = bereitet = false;
    zeichner.schlange = null;
    Rennen.Ladewelt.weg();
    zumStartbild(ev);
  });
  // Nach dem Bauen der Strecke: Bilder der Objekte bereitlegen (vor dem Countdown)
  function streckeZeigen(nummer) {
    streckeBauen(nummer);
    zeichner.streckeSetzen(strecke);
    anzeigeAendern();
    zeichner.vorwaermen();
  }

  // Bilder in Haeppchen auf den Grafikchip bringen (zeichnen.js), dann weiter. Vorher streckeSammeln()
  var bereitet = false;
  function streckeSammeln(nummer) {
    bereitet = true;
    zeichner.schlange = [];
    streckeZeigen(nummer);
    neuesRennen();
  }
  function bereiten(weiter) {
    var meine = ladeNummer;
    zeichner.inHaeppchen(lauf, function () { return meine === ladeNummer; }, function (a) { Rennen.Ladewelt.stand(0.45 + 0.2 * a); },
      function () { bereitet = false; weiter(); },
      function (e) { bereitet = false; aufbauFehler(e); });
  }

  // Einrollen: Hinter dem Ladebild werden die ersten Sekunden der Strecke in voller Groesse gezeichnet, bis die Bilder gleichmaessig kommen.
  // Das iPad raeumt nach dem Laden noch auf; ohne das Einrollen stockte das Bild kurz nach dem Start (0,4 Sekunden). Hoechstens 6 Sekunden.
  var rollt = null;
  function einrollen(weiter) {
    if (zeichner.ctx === zeichner.ctx2d) { Rennen.Ladewelt.fertig(); weiter(); return; }
    rollt = { nummer: ladeNummer, seit: performance.now(), zeit: 0, gut: 0, weiter: weiter };
  }
  function einrollenBild(dt, echt) {
    var E = rollt, sp;
    if (E.nummer !== ladeNummer || !laeuft) { rollt = null; return; }
    E.zeit += dt;
    E.gut = echt < 0.025 ? E.gut + 1 : 0;
    Rennen.Ladewelt.stand(0.45 + 0.55 * E.zeit / 2.2);
    if (E.zeit > 2.5 && E.gut >= 40 || E.zeit > 6 || performance.now() - E.seit > 9000 || zeichner.ctx === zeichner.ctx2d) {      // nach echter Uhr, falls jedes Bild lange dauert
      rollt = null;
      Rennen.Ladewelt.fertig();
      E.weiter();
      return;
    }
    sp = Object.create(lauf.spieler);
    sp.position = (lauf.spieler.position + Math.min(E.zeit, 3) * 100 * T.segmentLaenge) % (strecke.teile.length * T.segmentLaenge);
    sp.zeitGesamt = E.zeit;
    zeichner.zeichne(sp, lauf);
  }

  function losgehen(nummer) {
    // Neue Strecke bei jedem "Los". Die Landschaft folgt aus der Nummer: bei fester Wahl passt sie immer, bei Zufall nach Moeglichkeit eine andere als zuvor.
    streckeSammeln(nummer);
    if (rekordWelt) bl.zu();
    if (serienFahrt) serie.zu();
    elStart.style.display = 'none';
    bereiten(function () {
      startet = false;
      elStatus.textContent = '';
      laeuft = true;
      anzeigeAendern();
      einrollen(rennenLos);
    });
  }
  function rennenLos() {
    neustarts = 0;
    letzteZeit = null;
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  }

  // "Zurück" aus dem laufenden Rennen oder aus dem Ergebnis: zum Startbild, ohne Neuladen.
  // Ein abgebrochenes Rennen wird nicht gewertet (rennenBeendet wird nur im Ziel aufgerufen).
  function zumStartbild(ev) {
    ev.preventDefault();          // nicht dem Link zur Startseite folgen
    var rekord = rekordWelt, ausSerie = serienFahrt;
    rekordWelt = null;
    serienFahrt = false;
    laeuft = false;
    Rennen.Umschau.schliessen();
    pauseTaste(false);
    Rennen.Eingabe.loslassen();
    neuesRennen();
    letzteZeit = null;
    elStatus.textContent = '';
    elStart.style.display = '';
    garageZeigen();
    
    weltenMalen();
    anzeigeAendern();
    if (zz.an()) zz.zurueck();     // zu zweit: Geraet 1 waehlt die naechste Welt, das andere wartet
    else if (rekord) { elStart.style.display = 'none'; bl.zeigen(rekord); }      // eine Stufe zurueck: von dort kam die Fahrt
    else if (ausSerie) { elStart.style.display = 'none'; serie.zeigen(); }
  }
  document.getElementById('zurueck').addEventListener('click', zumStartbild);
  document.getElementById('ziel-zurueck').addEventListener('click', zumStartbild);
  if (Rennen.Serie) document.getElementById('serie-weiter').addEventListener('click', zumStartbild);      // zur Gesamtwertung, dort geht es weiter

  // Tipp auf eine Welt: Das ist auch die Beruehrung, die iOS fuer den Ton verlangt. Danach startet das Rennen.
  // rekordNummer: feste Strecke der Bestenliste oder (ausSerie) der Serie
  function weltTippen(land, rekordNummer, ausSerie) {
    if (startet) return;
    if (zz.an()) {
      landWahl = land;
      zz.starten(wuerfeln());
      return;
    }
    serienFahrt = !!ausSerie;
    rekordWelt = rekordNummer && !serienFahrt ? land : null;
    if (!rekordNummer) landWahl = land;
    try { localStorage.setItem(LAND_SCHLUESSEL, landWahl); } catch (e) {}
    startet = true;
    letzterStart = { land: land, nummer: rekordNummer, serie: !!ausSerie };
    if (grafikWeg && neuLaden()) return;                     // die gemalten Bilder sind seit dem Absturz leer
    var nummer = rekordNummer || Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl);
    weltLaden(nummer, function () { losgehen(nummer); });
  }
  (function () {
    var knoepfe = elWelten.querySelectorAll('.welt'), k;
    var weltTipp = tippSchutz(elWelten);
    for (k = 0; k < knoepfe.length; k++) knoepfe[k].addEventListener('click', function () {
      if (weltTipp()) weltTippen(this.getAttribute('data-land'));
    });
  })();

  // Weicher Verlauf am unteren Rand, solange in einem Menue unten noch etwas kommt (sichtbar nur auf dem Handy, siehe rennen.css)
  var wischMenues = [elStart, elWelten, document.getElementById('einstellfenster')];
  function mehrZeigen() {
    var k, m;
    for (k = 0; k < wischMenues.length; k++) {
      m = wischMenues[k];
      m.classList.toggle('mehr', m.scrollHeight - m.clientHeight - m.scrollTop > 6);
    }
  }
  function mehrSpaeter() { requestAnimationFrame(mehrZeigen); }
  document.addEventListener('scroll', mehrZeigen, true);
  document.addEventListener('click', mehrSpaeter);
  window.addEventListener('resize', mehrSpaeter);
  mehrSpaeter();

  // Fenster "Meine Farbe"
  var elEin = document.getElementById('einstellfenster');
  function einZeigen(an) {
    elEin.style.display = an ? 'flex' : 'none';
    if (an) { rueckfrageAus(); garageZeigen(); }
    else { weltenMalen(); neuesRennen(); if (serie) serie.kachelText(); }
  }
  document.getElementById('pille-auto').addEventListener('click', function () { einZeigen(true); });
  document.getElementById('ein-fertig').addEventListener('click', function () { einZeigen(false); });

  // Nochmal: sauber von vorne
  document.getElementById('nochmal').addEventListener('click', function () {
    if (lauf.fern) { zz.wunsch('nochmal'); return; }
    neuesRennen();
    letzteZeit = null;
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  });

  if (elBestzeit) elBestzeit.addEventListener('click', function (ev) {
    if (startet) return;
    var welt = Rennen.LandschaftWahl.schluessel(streckenNummer);
    zumStartbild(ev);           // wie beim Start aus der Bestenliste: Wird das Laden abgebrochen, steht das Startbild da
    weltTippen(welt, Rennen.Bestenliste.STRECKEN[welt]);
  });

  // Neue Strecke: würfelt eine neue Nummer und startet sofort das Rennen (gleiche Garage, gleiche Farbe, gleiches Niveau, kein Startbild)
  document.getElementById('neue-strecke').addEventListener('click', function () {
    if (startet) return;
    if (lauf.fern) { zz.wunsch('neu'); return; }
    startet = true;
    var nummer = Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl);
    letzterStart = { land: landWahl };
    weltLaden(nummer, function () {
      streckeSammeln(nummer);
      bereiten(function () { startet = false; einrollen(rennenLos); });
    });
  });

  // --- Rennen zu zweit (zuzweit.js) -------------------------------------------------------------
  function wuerfeln() { return Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl); }
  var elUntertitel = document.querySelector('#start-titel p'), untertitel = elUntertitel.textContent;
  function weltwahl(an, text) {
    elStart.style.display = an ? '' : 'none';
    document.getElementById('pille-liste').style.display = an ? 'none' : '';
    if (serie) document.getElementById('serie-auf').style.display = an ? 'none' : '';      // zu zweit gibt es keine Rekordfahrt und keine Serie
    elUntertitel.textContent = an ? 'Ihr seid verbunden. Tippe auf eine Welt, dann geht es für beide los.' : untertitel;
    elStatus.textContent = an ? text || '' : '';
    mehrSpaeter();
  }
  zz = Rennen.ZuZweit.neu({
    farbe: function () { return Rennen.Garage.platz(platzNr).farbe; },
    lauf: function () { return lauf; },
    wuerfeln: wuerfeln,
    weltwahl: weltwahl,
    startbild: function () { weltwahl(false); elStart.style.display = ''; },
    laden: weltLaden,
    ladeText: ladeText,
    ladenAus: function () { ladeNummer++; Rennen.Ladewelt.weg(); },
    menueZu: function () {
      elEin.style.display = elStart.style.display = elZiel.style.display = 'none';
    },
    aufstellen: function (nummer, nummern, ich, id) {
      laeuft = false;
      streckeZeigen(nummer);
      neuesRennen({ nummern: nummern, ich: ich, samen: nummer + id * 17, fuehrt: ich === 1 });
      zeichner.probefahrt(lauf);
      for (var k = 0; k < Rennen.Autos.WAHL_FARBEN; k++) zeichner.fernBild(k, false);      // jetzt faerben, nicht im Rennen
      return Rennen.Fern.abdruck(strecke);
    },
    pauseAn: function () { pauseTaste(true); pause.anhalten(); },
    pauseWeiter: function () { pause.weiter(); },
    losfahren: function () {
      Rennen.Ladewelt.stand(1);
      Rennen.Ladewelt.fertig();
      Rennen.Eingabe.loslassen();
      laeuft = true;
      letzteZeit = null;
      anzeigeAendern();
    },
    fernWeg: function (nr) {
      function andere(a) { return a.nr !== nr; }
      lauf.gegner = lauf.gegner.filter(andere);
      lauf.autos = lauf.autos.filter(andere);
    },
    meldung: function (text) { zeigeMeldung(text, 4, true); },
    ergebnis: gemeinsamesErgebnis
  });
  bl = Rennen.Bestenliste.neu({
    starten: weltTippen,
    startbild: function () { elStart.style.display = ''; mehrSpaeter(); },
    da: function () { return !!rekordWelt && lauf.phase === 'ziel'; }
  });
  if (Rennen.Serie) serie = Rennen.Serie.neu({
    garage: function () { return platzNr; },
    starten: function (welt, nummer) { weltTippen(welt, nummer, true); },
    startbild: function () { elStart.style.display = ''; mehrSpaeter(); }
  });
  document.getElementById('pille-liste').addEventListener('click', function () { elStart.style.display = 'none'; bl.zeigen(landWahl === 'zufall' ? undefined : landWahl); });
  document.getElementById('start-zurueck').addEventListener('click', function (ev) {
    if (zz.an()) { ev.preventDefault(); zz.zurueck(); }
  });
  document.getElementById('zz-farbe').addEventListener('click', function () { einZeigen(true); });
  if (zz.vonAuswahl) { elStart.style.display = 'none'; zz.oeffnen(); }

  elFps.addEventListener('click', function () {
    fps.sichtbar = !fps.sichtbar;
    elFps.className = fps.sichtbar ? 'messen' : 'messen aus';
    if (!fps.sichtbar) elFps.textContent = 'Bilder/s';
  });

  window.addEventListener('resize', anzeigeAendern);
  window.addEventListener('orientationchange', function () { setTimeout(anzeigeAendern, 150); });
  document.addEventListener('visibilitychange', function () {
    letzteZeit = null;
    fps.anzahl = fps.laengster = fps.rechnen = 0; fps.seit = performance.now();      // Zeit im Hintergrund zaehlt nicht als Ruckler
    // App-Wechsel: allein anhalten. Zu zweit faehrt das andere Geraet weiter
    if (document.hidden && !lauf.fern) pause.anhalten();
  });
  garageZeigen();
  weltenMalen();
  neuesRennen();
  if (serie) serie.kachelText();
  // Jede Kachel zeigt ihr Bild, sobald es da ist
  weltListe.forEach(function (w) {
    var L = Rennen.Landschaften[w];
    if (L && L.kachelbild) Rennen.Bilder.laden(Rennen.Bilder.kachelPfade(L), null, function () { Rennen.Vorschau.welt(weltBilder[w], L, Rennen.Garage.platz(platzNr).farbe); if (w === 'sommerwald') garageZeigen(); });
  });
  // Nur die Bilder fuer die Kacheln vorladen; danach neu malen. Die Welten laden ihre Bilder erst beim Start (weltLaden).
  Rennen.Bilder.laden(Rennen.Bilder.vorschauPfade(Rennen.Landschaften), null, function () {
    Rennen.Ladewelt.vorholen(weltListe);
    weltenMalen();
    garageZeigen();
    if (!laeuft && !startet) zeichner.neuAufbauen();          // nicht mitten in das Laden einer Welt hinein
  });
  Rennen.Eingabe.start();
  anzeigeAendern();
  (function () {                                             // nach einem Absturz der Grafik dieselbe Welt von selbst wieder starten
    var m = null;
    try { m = JSON.parse(sessionStorage.getItem(NEUSTART)); sessionStorage.removeItem(NEUSTART); } catch (e) {}
    if (m) { neustarts = m.n; ladeVorher = m.lade ? Math.max(0.01, m.lade.stand) : 0; }
    if (m && m.start) weltTippen(m.start.land, m.start.nummer, m.start.serie);
    document.documentElement.classList.remove('neustart');
    if (!m && !zz.vonAuswahl && bl.bereit) bl.bereit();         // Herausforderung aus einem Link (js/rekorde.js)
  })();
  requestAnimationFrame(rahmen);

  // Fuer Pruefungen im Browser (Entwicklerwerkzeuge)
  Rennen.ZeichnerObjekt = zeichner;
  Rennen.Regeln = regeln;
})();
