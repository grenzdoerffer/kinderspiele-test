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
  function streckeBauen(nummer) {
    streckenNummer = nummer;
    landschaft = Rennen.LandschaftWahl.fuer(nummer);
    daten = Rennen.Strecke.zusammen(Z.erzeuge(nummer, landschaft, Rennen.Daten.sommer), landschaft);
    strecke = Rennen.Strecke.bauen(daten, T);
    Rennen.Inhalte.setzen(strecke, daten, regeln);
    Rennen.StreckeGebaut = strecke;
  }
  streckeBauen(streckenNummer);
  var leinwand = document.getElementById('buehne');
  var zeichner = new Rennen.Zeichner(leinwand, strecke);

  var rennNummer = 0;
  var lauf = null;
  var zz = null;                  // Rennen zu zweit (zuzweit.js), weiter unten angelegt
  var bl = null, rekordWelt = null;     // Bestenliste (bestenliste.js); rekordWelt: gerade wird deren feste Strecke gefahren

  var elTempo = document.getElementById('tempo-zahl'), tempoWarnt = false;
  var elPlatz = document.getElementById('platz');
  var elRunde = document.getElementById('runde');
  var elZeit = document.getElementById('zeit');
  var elAbstand = document.getElementById('abstand');
  var elMeldung = document.getElementById('meldung');
  var elLand = document.getElementById('landschaft-name');
  var elFps = document.getElementById('fps');
  var elSensor = document.getElementById('sensor');
  var elKontroll = document.getElementById('kontrollhinweis');
  var kontrollGezeigt = false;
  var elStart = document.getElementById('startschirm');
  var elDrehen = document.getElementById('drehen');
  var elZaehler = document.getElementById('zaehler');
  var elSterne = document.getElementById('sterne');
  var elPunkte = document.getElementById('sterne-punkte');
  var elSterneText = document.getElementById('sterne-text');
  var elZiel = document.getElementById('zielschirm');
  var punkte = [];

  // Innere Zeichenbreite (die Hoehe folgt dem Bildschirm): so fein wie der Bildschirm, hoechstens 2048. Wird das Bild im
  // Rennen zu langsam, geht es von selbst eine Stufe herunter und bleibt dort (auch beim naechsten Mal, nur auf diesem Geraet).
  // Zwei Saetze: "normal" und "scharf" (Welten mit "scharf: true", die der Grafikchip malt; iPad 11 gemessen: 2048 braucht im Tunnel 10,6 ms, draussen 7,1 ms).
  var BREITEN = [2048, 1600, 1280, 1024];
  function breitenSatz(schluessel, hoechstens) {
    var w = Math.max(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1), i = 0, merk = 0;
    try { merk = parseInt(localStorage.getItem(schluessel), 10) || 0; } catch (e) {}
    while (i < BREITEN.length - 1 && (BREITEN[i] > hoechstens || BREITEN[i] > w * 1.12 || merk && BREITEN[i] > merk)) i++;
    return { breite: BREITEN[i], schluessel: schluessel, n: 0, summe: 0, vorher: 0, langsam: 0, fest: false };
  }
  var NORMAL = breitenSatz('kinderspiele.rennen.bildbreite.2', 2048), SCHARF = breitenSatz('kinderspiele.rennen.bildbreite.scharf.2', 2048);
  function satz() { return zeichner.ctx !== zeichner.ctx2d && zeichner.daten.scharf ? SCHARF : NORMAL; }
  function bildBreite() { return satz().breite; }

  // Alle 90 Bilder: mittlerer Abstand zwischen zwei Bildern. Zweimal nacheinander unter etwa 50 Bildern je Sekunde: eine Stufe
  // groeber. Hilft das nicht (Stromsparmodus mit 30 Bildern), zurueck zur feineren Stufe und dabei bleiben.
  function breiteAnpassen(dt) {
    var M = satz(), mittel, i = BREITEN.indexOf(M.breite);
    if (M.fest || dt <= 0 || dt > 0.1) return;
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
  var haltenBis = 0;           // bis dahin steht "Halte das Gerät bequem" im Bild
  var haltenText = false;
  var radWinkel = null, gasAn = null, bremseAn = null;

  // Steuerung: 'tasten', 'lenkrad' oder 'kippen'. Die Wahl wird nur lokal auf dem Geraet gespeichert.
  var SCHLUESSEL = 'kinderspiele.rennen.steuerung';
  var NAMEN = { tasten: true, lenkrad: true, kippen: true };
  var HINWEISE = {
    tasten: 'Links unten lenken, rechts unten Gas und Bremse. Du kannst alles gleichzeitig drücken.',
    lenkrad: 'Dreh das Gerät wie ein Lenkrad. Gas und Bremse tippst du unten an: links Bremse, rechts Gas.',
    kippen: 'Dreh das Gerät wie ein Lenkrad. Oberkante vom Körper weg kippen gibt Gas, zu dir heran bremst.'
  };
  var gewaehlt = 'tasten';     // Wahl auf dem Startbild
  var modus = 'tasten';        // Steuerung im laufenden Rennen (kann auf Tasten zurueckfallen)
  var neigungMoeglich = false;
  var elStatus = document.getElementById('startstatus');
  var startet = false;         // zwischen Tipp auf eine Welt und Rennstart (Neigungs-Erlaubnis wird noch erfragt)
  var elHalte = document.getElementById('haltetext');
  var elRad = document.getElementById('lenkrad-bild');
  var elKippGas = document.getElementById('kipp-gas');
  var elKippBremse = document.getElementById('kipp-bremse');
  var raeder = document.querySelectorAll('.wahl');

  function wahlLesen() {
    try { var w = localStorage.getItem(SCHLUESSEL); if (NAMEN[w]) return w; } catch (e) {}
    return 'tasten';
  }
  function wahlSpeichern(w) { try { localStorage.setItem(SCHLUESSEL, w); } catch (e) {} }

  // Lenkung (Empfindlichkeit): ruhig, normal oder flott. Nur lokal gespeichert. Die Zahlen stehen in neigung-werte.js.
  var STUFEN_SCHLUESSEL = 'kinderspiele.rennen.lenkung';
  var stufenKnoepfe = document.querySelectorAll('.stufe');
  function stufeLesen() {
    try { var s = localStorage.getItem(STUFEN_SCHLUESSEL); if (Rennen.NeigungWerte.stufen[s]) return s; } catch (e) {}
    return 'normal';
  }
  function stufeWaehlen(name, speichern) {
    name = Rennen.NeigungWerte.setzeStufe(name);
    if (speichern) { try { localStorage.setItem(STUFEN_SCHLUESSEL, name); } catch (e) {} }
    for (var k = 0; k < stufenKnoepfe.length; k++)
      stufenKnoepfe[k].className = 'stufe' + (stufenKnoepfe[k].getAttribute('data-stufe') === name ? ' gewaehlt' : '');
  }
  stufeWaehlen(stufeLesen(), false);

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
  var STEUER_NAMEN = { tasten: 'Tasten', lenkrad: 'Lenkrad', kippen: 'Lenkrad + Kippen' };

  function wahlZeigen() {
    var k;
    for (k = 0; k < raeder.length; k++) {
      var m = raeder[k].getAttribute('data-modus');
      raeder[k].className = 'wahl' + (m === gewaehlt ? ' gewaehlt' : '');
      raeder[k].style.display = (m === 'tasten' || neigungMoeglich) ? '' : 'none';
    }
    document.getElementById('steuerhinweis').textContent = '';
    document.getElementById('pille-steuer-text').textContent = STEUER_NAMEN[gewaehlt];
    document.getElementById('steuerwahl').style.display = neigungMoeglich ? 'flex' : 'none';
    document.getElementById('lenkstufe').style.display = (neigungMoeglich && gewaehlt !== 'tasten') ? 'flex' : 'none';
    document.getElementById('drehsperre').style.display =
      (neigungMoeglich && gewaehlt !== 'tasten' && Rennen.Neigung.istIPad()) ? 'block' : 'none';
  }

  // Bilder pro Sekunde (nur Testanzeige)
  var fps = { anzahl: 0, seit: 0, laengster: 0, rechnen: 0, sichtbar: /[?&]messen\b/.test(location.search) || /kinderspiele-test/.test(location.pathname), fehler: '', hilfe: null };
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
  function neuesRennen(gemeinsam) {
    rennNummer++;
    var platz = Rennen.Garage.platz(platzNr);
    if (gemeinsam) { regeln = Rennen.Fern.regeln(gemeinsam.nummern.length); Rennen.Inhalte.setzen(strecke, daten, regeln); }
    else regeln = Rennen.Niveau.vorbereiten(strecke, daten, rekordWelt ? Rennen.Bestenliste.NIVEAU : platz.niveau);
    Rennen.Regeln = regeln;
    lauf = Rennen.Rennlauf.neu(strecke, regeln, gemeinsam ? gemeinsam.samen : rekordWelt ? Rennen.Bestenliste.SAMEN : 1000 + rennNummer * 17, { form: Rennen.Autos.ERSATZ_FORM, farbe: platz.farbe }, gemeinsam);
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
    quer = Rennen.Neigung.istQuer();   // dieselbe Regel wie in der Neigungssteuerung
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
    text = fremd.length === 1 ? Rennen.Fern.abstandText(fremd[0], sp) : '';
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

    neigungAnzeigen(jetzt);

    // Ziel
    if (lauf.phase === 'ziel' && !zielGezeigt) {
      zielGezeigt = true;
      Rennen.Eingabe.loslassen();
      zielKnoepfe(true);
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
        document.getElementById('ziel-warten').textContent = bl.fertig(erg.zeit);
        return;
      }
      // Das Rennen ist beendet: das Niveau fuer das naechste Rennen anpassen (abgebrochene Rennen kommen nie hierher)
      Rennen.Garage.rennenBeendet(platzNr, Rennen.Niveau.bewerten(lauf));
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

  // Haltetext, kleines Lenkrad und Gas/Bremse-Anzeige (nur bei Lenkrad und Kippen)
  function neigungAnzeigen(jetzt) {
    var E = Rennen.Eingabe;
    var sichtbar = modus !== 'tasten' && laeuft && (lauf.phase === 'zaehlen' || jetzt < haltenBis);
    if (sichtbar !== haltenText) {
      haltenText = sichtbar;
      elHalte.className = sichtbar ? 'sichtbar' : '';
    }
    if (modus === 'tasten') return;
    var wert = E.lenkAnalog !== null ? E.lenkAnalog : (E.rechts ? 1 : 0) - (E.links ? 1 : 0);
    var w = Math.round(wert * 80);
    if (w !== radWinkel) { radWinkel = w; elRad.setAttribute('transform', 'rotate(' + w + ')'); }
    if (E.gas !== gasAn) { gasAn = E.gas; elKippGas.className = E.gas ? 'an' : ''; }
    if (E.bremse !== bremseAn) { bremseAn = E.bremse; elKippBremse.className = E.bremse ? 'an' : ''; }
  }

  // Messzeile "Sensor" (nur Neigungs-Steuerungen, alle 250 ms). Antippen der Bilder/s-Zeile blendet beide aus.
  var sensorAlt = { zeit: 0, ereignisse: 0 };
  function z1(x) { return (typeof x === 'number' && isFinite(x)) ? x.toFixed(1) : '-'; }
  function sensorPruefen(jetzt) {
    if (modus === 'tasten' || !fps.sichtbar) { elSensor.style.display = 'none'; return; }
    if (jetzt - sensorAlt.zeit < 250) return;
    var N = Rennen.Neigung, m = N.messwerte();
    var pro = sensorAlt.zeit ? Math.round((N.ereignisse - sensorAlt.ereignisse) * 1000 / (jetzt - sensorAlt.zeit)) : 0;
    sensorAlt.zeit = jetzt; sensorAlt.ereignisse = N.ereignisse;
    elSensor.style.display = 'block';
    elSensor.textContent = 'Sensor: ' + (N.quelle === 'orientierung' ? 'orientierung' : (N.quelle === 'bewegung' ? 'bewegung' : 'keine')) +
      ' ' + pro + '/s, beta ' + z1(N.beta) + ', gamma ' + z1(N.gamma) +
      ', Bildwinkel ' + ((window.screen && window.screen.orientation) ? window.screen.orientation.angle : 'fehlt') +
      ', type ' + ((window.screen && window.screen.orientation) ? window.screen.orientation.type : 'fehlt') +
      ', window.orientation ' + (typeof window.orientation === 'number' ? window.orientation : 'fehlt') +
      ', quer ' + (N.istQuer() ? 'ja' : 'nein') + ', Querlage ' + (m.winkel === null ? '-' : m.winkel) +
      ', roh ' + (m.roh ? 'x ' + m.roh.x.toFixed(2) + ' y ' + m.roh.y.toFixed(2) + ' z ' + m.roh.z.toFixed(2) : '-') +
      ', inEbene ' + (N.inEbene === null ? '-' : N.inEbene.toFixed(2)) + ', halten ' + m.halten.toFixed(2) + ' s' +
      ', ref ' + (m.refGesetzt ? 'ja' : 'nein') + ', f.dreh ' + z1(m.dreh) + ', f.kipp ' + z1(m.kipp) +
      ', lenk ' + N.lenk.toFixed(2) + ', gas ' + (N.gas ? 'ja' : 'nein') + ', bremse ' + (N.bremse ? 'ja' : 'nein') +
      ', neutral: ' + N.grund;
  }

  function bildratePruefen(jetzt, dt) {
    fps.anzahl++;
    if (dt * 1000 > fps.laengster) fps.laengster = dt * 1000;
    if (fps.sichtbar && laeuft && lauf.zeit > 2 && !document.hidden && dt * 1000 > (fps.hilfe ? fps.hilfe.ms : 60)) fps.hilfe = { ms: Math.round(dt * 1000), ort: messOrt() };
    if (jetzt - fps.seit >= 500) {
      var schnitt = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit));                 // langsamste Stelle dieses Rennens
      if (fps.sichtbar && laeuft && lauf.zeit > 2 && !document.hidden && fps.laengster < 400 && (!fps.lahm || schnitt < fps.lahm.wert)) fps.lahm = { wert: schnitt, ort: messOrt() };
      if (fps.sichtbar) {
        elFps.textContent = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit)) +
          ' Bilder/s, laengstes ' + Math.round(fps.laengster) + ' ms, Rechenzeit ' + fps.rechnen.toFixed(1) + ' ms' +
          (modus !== 'tasten' ? ', Drehen ' + Math.round(Rennen.Neigung.drehWinkel) + ' Grad, Kippen ' + Math.round(Rennen.Neigung.kippWinkel) + ' Grad' : '') +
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
      haltungNeu();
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
    var sp = lauf.spieler, da = laeuft && lauf.phase === 'rennen' && !sp.flug && !!tunnelHier() && Rennen.Umschau.moeglich();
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
    // Neigung auslesen (im Countdown gilt die Haltung als Mitte), dann fahren. Im Hochformat pausiert alles.
    if (laeuft) Rennen.Eingabe.bild(dt, lauf.phase === 'zaehlen');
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
    sensorPruefen(jetzt);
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

  // --- Ladebalken: alle Bilder der Welt fertig haben, bevor Countdown und Rennen beginnen ----------
  var elLade = document.getElementById('ladeschirm');
  var elLadeZahl = document.getElementById('lade-zahl');
  var elLadeBalken = document.getElementById('lade-balken');
  var ladeNummer = 0;   // wird beim Abbrechen weitergezaehlt, damit ein alter Ladevorgang nichts mehr startet
  function weltLaden(nummer, weiter) {
    var meine = ++ladeNummer, da = false;
    ladeText('Welt wird geladen');
    var pfade = Rennen.Bilder.pfade(Rennen.LandschaftWahl.fuer(nummer));
    Rennen.Bilder.nurBehalten(pfade.concat(Rennen.Bilder.vorschauPfade(Rennen.Landschaften)));
    Rennen.Bilder.laden(pfade, function (n, gesamt) {
      if (meine !== ladeNummer) return;
      elLadeZahl.textContent = 'Bild ' + n + ' von ' + gesamt;
      elLadeBalken.style.width = Math.round(100 * n / gesamt) + '%';
    }, function () {
      da = true;
      if (meine !== ladeNummer) return;
      elLade.style.display = 'none';
      weiter();
    });
    if (!da) elLade.style.display = 'flex';
  }
  function ladeText(text) {
    document.getElementById('lade-text').textContent = text;
    document.getElementById('lade-leiste').style.visibility = elLadeZahl.style.visibility = text === 'Welt wird geladen' ? '' : 'hidden';
  }
  document.getElementById('lade-zurueck').addEventListener('click', function (ev) {
    ladeNummer++;
    startet = false;
    elLade.style.display = 'none';
    zumStartbild(ev);
  });
  // Nach dem Bauen der Strecke: Bilder der Objekte bereitlegen (vor dem Countdown)
  function streckeZeigen(nummer) {
    streckeBauen(nummer);
    zeichner.streckeSetzen(strecke);
    anzeigeAendern();
    zeichner.vorwaermen();
  }

  // Start: Bei Lenkrad und Kippen wird hier (direkt nach der Beruehrung) die Erlaubnis erfragt.
  function losgehen(wirklich, hinweis, nummer) {
    modus = wirklich;
    Rennen.Eingabe.setzeModus(modus);
    // Neue Strecke bei jedem "Los". Die Landschaft folgt aus der Nummer: bei fester Wahl passt sie immer, bei Zufall nach Moeglichkeit eine andere als zuvor.
    streckeZeigen(nummer);
    neuesRennen();
    if (rekordWelt) bl.zu();
    elStart.style.display = 'none';
    startet = false;
    elStatus.textContent = '';
    laeuft = true;
    anzeigeAendern();
    zeichner.probefahrt(lauf);
    letzteZeit = null;
    if (hinweis) zeigeMeldung(hinweis, 5, true);
    if (modus !== 'tasten') {
      querlageHalten();
      if (!kontrollGezeigt) { kontrollGezeigt = true; elKontroll.style.display = 'flex'; }   // Hinweis nur einmal
    }
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  }

  // "Zurück" aus dem laufenden Rennen oder aus dem Ergebnis: zum Startbild, ohne Neuladen.
  // Ein abgebrochenes Rennen wird nicht gewertet (rennenBeendet wird nur im Ziel aufgerufen).
  function zumStartbild(ev) {
    ev.preventDefault();          // nicht dem Link zur Startseite folgen
    var rekord = rekordWelt;
    rekordWelt = null;
    laeuft = false;
    Rennen.Umschau.schliessen();
    pauseTaste(false);
    modus = 'tasten';
    Rennen.Eingabe.setzeModus(modus);
    Rennen.Eingabe.bild(0, false);   // Werte der Neigungssteuerung leeren
    if (!zz.an()) neigungAus();      // zu zweit bleibt der Sensor an: das naechste Rennen beginnt ohne eigenen Tipp
    neuesRennen();
    letzteZeit = null;
    haltenBis = 0;
    elKontroll.style.display = 'none';
    elStatus.textContent = '';
    elStart.style.display = '';
    garageZeigen();
    wahlZeigen();
    weltenMalen();
    anzeigeAendern();
    if (zz.an()) zz.zurueck();     // zu zweit: Geraet 1 waehlt die naechste Welt, das andere wartet
    else if (rekord) { elStart.style.display = 'none'; bl.zeigen(rekord); }      // eine Stufe zurueck: von dort kam die Fahrt
  }
  document.getElementById('zurueck').addEventListener('click', zumStartbild);
  document.getElementById('ziel-zurueck').addEventListener('click', zumStartbild);

  // Wo der Browser es erlaubt (Android), Querformat festhalten. Auf dem iPad geht das nicht.
  function querlageHalten() {
    try {
      if (Rennen.Neigung.istIOS()) return;
      var o = screen.orientation;
      if (!o || !o.lock) return;
      var de = document.documentElement;
      var vollbild = de.requestFullscreen ? de.requestFullscreen() : null;
      Promise.resolve(vollbild).then(function () { return o.lock('landscape'); }).catch(function () {});
    } catch (e) {}
  }

  // Tipp auf eine Welt: Das ist die Beruehrung, die iOS fuer Ton und Neigungssensor verlangt. Bei Kippen wird die Erlaubnis
  // deshalb sofort im Tipp erfragt (anfragen() unten), danach startet das Rennen.
  // rekordNummer: feste Strecke der Bestenliste
  function weltTippen(land, rekordNummer) {
    var wunsch = gewaehlt;
    if (startet) return;
    if (zz.an()) {
      landWahl = land;
      neigungHolen();
      zz.starten(wuerfeln());
      return;
    }
    rekordWelt = rekordNummer ? land : null;
    if (!rekordWelt) landWahl = land;
    try { localStorage.setItem(LAND_SCHLUESSEL, landWahl); } catch (e) {}
    startet = true;
    var nummer = rekordNummer || Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl);
    // Die Erlaubnis muss direkt im Tipp erfragt werden, deshalb vor dem Laden
    var erlaubnis = (wunsch === 'tasten' || !neigungMoeglich) ? null : Rennen.Neigung.anfragen();
    if (erlaubnis) elStatus.textContent = 'Einen Moment ...';
    var meine = ladeNummer + 1;
    weltLaden(nummer, function () {
      if (!erlaubnis) { losgehen('tasten', undefined, nummer); return; }
      erlaubnis.then(function (erg) {
        if (meine !== ladeNummer) return;   // inzwischen abgebrochen
        if (erg.ok) { losgehen(wunsch, undefined, nummer); return; }
        wahlSpeichern('tasten'); gewaehlt = 'tasten'; wahlZeigen();
        var text = erg.grund === 'abgelehnt'
          ? 'Das Gerät darf nicht neigen. Du fährst mit den Tasten.'
          : 'Das Gerät meldet keine Neigung. Du fährst mit den Tasten.';
        losgehen('tasten', text, nummer);
      });
    });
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

  // Fenster "Farbe und Steuerung"
  var elEin = document.getElementById('einstellfenster');
  function einZeigen(an) {
    elEin.style.display = an ? 'flex' : 'none';
    if (an) { rueckfrageAus(); garageZeigen(); wahlZeigen(); }
    else { weltenMalen(); neuesRennen(); if (zz.an()) neigungHolen(); }
  }
  document.getElementById('pille-auto').addEventListener('click', function () { einZeigen(true); });
  document.getElementById('pille-steuer').addEventListener('click', function () { einZeigen(true); });
  document.getElementById('ein-fertig').addEventListener('click', function () { einZeigen(false); });

  for (i = 0; i < stufenKnoepfe.length; i++) {
    stufenKnoepfe[i].addEventListener('click', function () {
      stufeWaehlen(this.getAttribute('data-stufe'), true);
    });
  }

  for (i = 0; i < raeder.length; i++) {
    raeder[i].addEventListener('click', function () {
      gewaehlt = this.getAttribute('data-modus');
      wahlSpeichern(gewaehlt);
      elStatus.textContent = '';
      wahlZeigen();
    });
  }

  document.getElementById('mitte').addEventListener('click', function () {
    Rennen.Neigung.ausrichten();
    elHalte.className = 'sichtbar';
    haltenBis = performance.now() + Rennen.NeigungWerte.mitteKnopfSekunden * 1000 + 300;
  });

  // Nochmal: sauber von vorne
  document.getElementById('nochmal').addEventListener('click', function () {
    if (lauf.fern) { zz.wunsch('nochmal'); return; }
    neuesRennen();
    letzteZeit = null;
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  });

  // Neue Strecke: würfelt eine neue Nummer und startet sofort das Rennen (gleiche Garage, gleiche Farbe, gleiches Niveau, kein Startbild)
  document.getElementById('neue-strecke').addEventListener('click', function () {
    if (startet) return;
    if (lauf.fern) { zz.wunsch('neu'); return; }
    startet = true;
    var nummer = Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl);
    weltLaden(nummer, function () {
      startet = false;
      streckeZeigen(nummer);
      neuesRennen();
      zeichner.probefahrt(lauf);
      letzteZeit = null;
      Rennen.Eingabe.loslassen();
      Rennen.Rennlauf.starten(lauf);
    });
  });

  // --- Rennen zu zweit (zuzweit.js) -------------------------------------------------------------
  function wuerfeln() { return Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl); }
  // Lenkrad und Kippen: Die Erlaubnis gibt es nur direkt nach einem Tipp, das Rennen startet hier aber ueber die Verbindung.
  // Deshalb wird sie beim Verbinden geholt, und der Sensor bleibt bis zum Trennen an.
  var neigungDa = '';            // '' = nicht gefragt, 'fragt', 'ja', 'nein'
  function neigungHolen() {
    if (gewaehlt === 'tasten' || !neigungMoeglich || neigungDa === 'ja' || neigungDa === 'fragt') return;
    neigungDa = 'fragt';
    Rennen.Neigung.anfragen().then(function (erg) {
      if (neigungDa !== 'fragt') { Rennen.Neigung.anhalten(); return; }      // inzwischen beendet
      neigungDa = erg.ok ? 'ja' : 'nein';
    });
  }
  function neigungAus() { neigungDa = ''; Rennen.Neigung.anhalten(); }

  var elUntertitel = document.querySelector('#start-titel p'), untertitel = elUntertitel.textContent;
  function weltwahl(an, text) {
    elStart.style.display = an ? '' : 'none';
    document.getElementById('pille-liste').style.display = an ? 'none' : '';      // zu zweit gibt es keine Rekordfahrt
    elUntertitel.textContent = an ? 'Ihr seid verbunden. Tippe auf eine Welt, dann geht es für beide los.' : untertitel;
    elStatus.textContent = an ? text || '' : '';
    mehrSpaeter();
  }
  zz = Rennen.ZuZweit.neu({
    farbe: function () { return Rennen.Garage.platz(platzNr).farbe; },
    lauf: function () { return lauf; },
    wuerfeln: wuerfeln,
    neigung: neigungHolen,
    weltwahl: weltwahl,
    startbild: function () { weltwahl(false); elStart.style.display = ''; neigungAus(); },
    laden: weltLaden,
    ladeText: function (text) { ladeText(text); elLade.style.display = 'flex'; },
    ladenAus: function () { ladeNummer++; elLade.style.display = 'none'; },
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
      elLade.style.display = 'none';
      modus = gewaehlt !== 'tasten' && neigungDa === 'ja' ? gewaehlt : 'tasten';
      Rennen.Eingabe.setzeModus(modus);
      if (modus !== 'tasten') Rennen.Neigung.neuVerbinden();
      laeuft = true;
      letzteZeit = null;
      anzeigeAendern();
      if (gewaehlt !== 'tasten' && modus === 'tasten') zeigeMeldung('Das Gerät meldet keine Neigung. Du fährst mit den Tasten.', 5, true);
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
    startbild: function () { elStart.style.display = ''; mehrSpaeter(); }
  });
  document.getElementById('pille-liste').addEventListener('click', function () { elStart.style.display = 'none'; bl.zeigen(landWahl === 'zufall' ? undefined : landWahl); });
  document.getElementById('start-zurueck').addEventListener('click', function (ev) {
    if (zz.an()) { ev.preventDefault(); zz.zurueck(); }
  });
  document.getElementById('zz-farbe').addEventListener('click', function () { einZeigen(true); });
  if (zz.vonAuswahl) { elStart.style.display = 'none'; zz.oeffnen(); }

  document.getElementById('kontroll-ok').addEventListener('click', function () { elKontroll.style.display = 'none'; });

  elFps.addEventListener('click', function () {
    fps.sichtbar = !fps.sichtbar;
    elFps.className = fps.sichtbar ? 'messen' : 'messen aus';
    if (!fps.sichtbar) elSensor.style.display = 'none';
    if (!fps.sichtbar) elFps.textContent = 'Bilder/s';
  });

  window.addEventListener('resize', anzeigeAendern);
  window.addEventListener('orientationchange', function () { setTimeout(anzeigeAendern, 150); });
  document.addEventListener('visibilitychange', function () {
    letzteZeit = null;
    fps.anzahl = fps.laengster = fps.rechnen = 0; fps.seit = performance.now();      // Zeit im Hintergrund zaehlt nicht als Ruckler
    // App-Wechsel: allein anhalten. Zu zweit faehrt das andere Geraet weiter
    if (document.hidden) { if (!lauf.fern) pause.anhalten(); }
    else haltungNeu();
  });
  // Nach App-Wechsel oder Pause: Sensor neu anschliessen, Haltung neu als Mitte nehmen
  function haltungNeu() {
    if (!laeuft || modus === 'tasten') return;
    Rennen.Neigung.neuVerbinden();
    haltenBis = performance.now() + Rennen.NeigungWerte.ausrichtenSekunden * 1000 + 300;
  }

  gewaehlt = wahlLesen();
  Rennen.Neigung.pruefen(function (ja) {
    neigungMoeglich = ja;
    if (!ja) gewaehlt = 'tasten';     // gespeicherte Wahl bleibt erhalten
    wahlZeigen();
  });
  wahlZeigen();

  garageZeigen();
  weltenMalen();
  neuesRennen();
  // Jede Kachel zeigt ihr Bild, sobald es da ist
  weltListe.forEach(function (w) {
    var L = Rennen.Landschaften[w];
    if (L && L.kachelbild) Rennen.Bilder.laden(Rennen.Bilder.kachelPfade(L), null, function () { Rennen.Vorschau.welt(weltBilder[w], L, Rennen.Garage.platz(platzNr).farbe); if (w === 'sommerwald') garageZeigen(); });
  });
  // Nur die Bilder fuer die Kacheln vorladen; danach neu malen. Die Welten laden ihre Bilder erst beim Start (weltLaden).
  Rennen.Bilder.laden(Rennen.Bilder.vorschauPfade(Rennen.Landschaften), null, function () {
    weltenMalen();
    garageZeigen();
    if (!laeuft) zeichner.neuAufbauen();
  });
  Rennen.Eingabe.start();
  anzeigeAendern();
  requestAnimationFrame(rahmen);

  // Fuer Pruefungen im Browser (Entwicklerwerkzeuge)
  Rennen.ZeichnerObjekt = zeichner;
  Rennen.Regeln = regeln;
})();
