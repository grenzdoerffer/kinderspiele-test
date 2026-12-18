// Hauptprogramm des Rennspiels: Start, Spielschleife, Anzeigen (Platz, Runde, Tempo, Sterne,
// Countdown, Ziel, Bilder pro Sekunde). Laedt keine Dateien nach und nutzt kein Netzwerk.
// Nichts wird gespeichert.

(function () {
  var T = Rennen.Technik, W = Rennen.Werkzeug;

  var daten = Rennen.Daten.sommer;
  var regeln = Rennen.Schwierigkeit.waehle('mittel');
  var strecke = Rennen.Strecke.bauen(daten, T);
  Rennen.Inhalte.setzen(strecke, daten, regeln);
  var leinwand = document.getElementById('buehne');
  var zeichner = new Rennen.Zeichner(leinwand, strecke);

  var rennNummer = 0;
  var lauf = null;

  var elTempo = document.getElementById('tempo-zahl');
  var elPlatz = document.getElementById('platz');
  var elRunde = document.getElementById('runde');
  var elZeit = document.getElementById('zeit');
  var elMeldung = document.getElementById('meldung');
  var elFps = document.getElementById('fps');
  var elStart = document.getElementById('startschirm');
  var elDrehen = document.getElementById('drehen');
  var elZaehler = document.getElementById('zaehler');
  var elSterne = document.getElementById('sterne');
  var elPunkte = document.getElementById('sterne-punkte');
  var elSterneText = document.getElementById('sterne-text');
  var elZiel = document.getElementById('zielschirm');
  var punkte = [];

  var BILDBREITE = 1024;          // innere Zeichenbreite; die Hoehe folgt dem Bildschirm
  var laeuft = false;             // nach "Los"
  var quer = true;
  var letzteZeit = null;
  var groesseAlt = '';
  var meldungBis = 0;
  var zielGezeigt = false;
  var zaehlerText = '';

  // Bilder pro Sekunde (nur Testanzeige)
  var fps = { anzahl: 0, seit: 0, laengster: 0, rechnen: 0, sichtbar: true };

  var i;
  for (i = 0; i < regeln.turbo.sterne; i++) {
    var p = document.createElement('span');
    p.className = 'punkt';
    elPunkte.appendChild(p);
    punkte.push(p);
  }

  function neuesRennen() {
    rennNummer++;
    lauf = Rennen.Rennlauf.neu(strecke, regeln, 1000 + rennNummer * 17);
    Rennen.Lauf = lauf;
    Rennen.Zustand = lauf.spieler;
    zielGezeigt = false;
    meldungBis = 0;
    elMeldung.className = '';
    elZiel.style.display = 'none';
  }

  function anzeigeAendern() {
    var breite = window.innerWidth, hoehe = window.innerHeight;
    quer = breite >= hoehe;
    elDrehen.style.display = quer ? 'none' : 'flex';
    if (!quer) Rennen.Eingabe.loslassen();
    var h = W.begrenze(Math.round(BILDBREITE * hoehe / breite), 420, 820);
    var schluessel = BILDBREITE + 'x' + h;
    if (schluessel !== groesseAlt) {
      groesseAlt = schluessel;
      zeichner.groesse(BILDBREITE, h);
    }
  }

  function zeigeMeldung(text, sekunden) {
    elMeldung.textContent = text;
    elMeldung.className = 'sichtbar';
    meldungBis = performance.now() + sekunden * 1000;
  }

  function ereignisseVerarbeiten() {
    var e = lauf.ereignisse, k, art;
    for (k = 0; k < e.length; k++) {
      art = e[k];
      if (art === 'turbo') zeigeMeldung('TURBO!', 1.2);
      else if (art === 'hart') zeigeMeldung('Autsch!', 0.9);
      else if (art === 'pfuetze') zeigeMeldung('Rutsch!', 0.8);
      else if (art === 'runde') zeigeMeldung('Letzte Runde!', 1.6);
    }
    e.length = 0;
  }

  function anzeigen(jetzt) {
    var sp = lauf.spieler, k, text, neuText;
    elTempo.textContent = Rennen.Fahren.tempoAnzeige(sp);
    elPlatz.textContent = 'Platz ' + Rennen.Rennlauf.platz(lauf) + ' von ' + (lauf.gegner.length + 1);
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

    // Ziel
    if (lauf.phase === 'ziel' && !zielGezeigt) {
      zielGezeigt = true;
      var erg = lauf.ergebnis;
      document.getElementById('ziel-platz').textContent = 'Platz ' + erg.platz + ' von ' + (lauf.gegner.length + 1);
      document.getElementById('ziel-zeit').textContent = 'Zeit: ' + W.zeitText(erg.zeit);
      document.getElementById('ziel-sterne').textContent = 'Sterne: ' + erg.sterne;
      elZiel.style.display = 'flex';
      Rennen.Eingabe.loslassen();
    }
  }

  function bildratePruefen(jetzt, dt) {
    fps.anzahl++;
    if (dt * 1000 > fps.laengster) fps.laengster = dt * 1000;
    if (jetzt - fps.seit >= 500) {
      if (fps.sichtbar) {
        elFps.textContent = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit)) +
          ' Bilder/s, laengstes ' + Math.round(fps.laengster) + ' ms, Rechenzeit ' + fps.rechnen.toFixed(1) + ' ms';
      }
      fps.anzahl = 0;
      fps.laengster = 0;
      fps.rechnen = 0;
      fps.seit = jetzt;
    }
  }

  function rahmen(jetzt) {
    requestAnimationFrame(rahmen);
    var beginn = performance.now();
    var dt = letzteZeit === null ? 0 : (jetzt - letzteZeit) / 1000;
    letzteZeit = jetzt;
    if (dt < 0) dt = 0;
    var echt = dt;
    if (dt > 0.1) dt = 0.1;   // nach einer Pause nicht aufholen
    if (laeuft && quer) Rennen.Rennlauf.aktualisiere(lauf, Rennen.Eingabe, dt);
    zeichner.zeichne(lauf.spieler, lauf);
    anzeigen(jetzt);
    var rechnen = performance.now() - beginn;
    if (rechnen > fps.rechnen) fps.rechnen = rechnen;
    bildratePruefen(jetzt, echt);
  }

  // Start
  document.getElementById('los').addEventListener('click', function () {
    elStart.style.display = 'none';
    laeuft = true;
    letzteZeit = null;
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  });

  // Nochmal: sauber von vorne
  document.getElementById('nochmal').addEventListener('click', function () {
    neuesRennen();
    letzteZeit = null;
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  });

  elFps.addEventListener('click', function () {
    fps.sichtbar = !fps.sichtbar;
    elFps.className = fps.sichtbar ? '' : 'aus';
    if (!fps.sichtbar) elFps.textContent = 'Bilder/s';
  });

  window.addEventListener('resize', anzeigeAendern);
  window.addEventListener('orientationchange', function () { setTimeout(anzeigeAendern, 150); });
  document.addEventListener('visibilitychange', function () { letzteZeit = null; });

  neuesRennen();
  Rennen.Eingabe.start();
  anzeigeAendern();
  requestAnimationFrame(rahmen);

  // Fuer Pruefungen im Browser (Entwicklerwerkzeuge)
  Rennen.StreckeGebaut = strecke;
  Rennen.ZeichnerObjekt = zeichner;
  Rennen.Regeln = regeln;
})();
