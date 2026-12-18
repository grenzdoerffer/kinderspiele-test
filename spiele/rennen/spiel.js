// Hauptprogramm des Rennspiels: Start, Spielschleife, Anzeigen (Tempo, Runde, Bilder pro Sekunde).
// Laedt keine Dateien nach und nutzt kein Netzwerk. Nichts wird gespeichert.

(function () {
  var T = Rennen.Technik, W = Rennen.Werkzeug;

  var daten = Rennen.Daten.sommer;
  var strecke = Rennen.Strecke.bauen(daten, T);
  var leinwand = document.getElementById('buehne');
  var zeichner = new Rennen.Zeichner(leinwand, strecke);
  var zustand = Rennen.Fahren.neu(strecke);

  var elTempo = document.getElementById('tempo-zahl');
  var elRunde = document.getElementById('runde');
  var elZeit = document.getElementById('zeit');
  var elMeldung = document.getElementById('meldung');
  var elFps = document.getElementById('fps');
  var elStart = document.getElementById('startschirm');
  var elDrehen = document.getElementById('drehen');

  var BILDBREITE = 1024;          // innere Zeichenbreite; die Hoehe folgt dem Bildschirm
  var laeuft = false;             // nach "Los"
  var quer = true;
  var letzteZeit = null;
  var groesseAlt = '';
  var meldungBis = 0;
  var fertigGezeigt = 0;

  // Bilder pro Sekunde (nur Testanzeige)
  var fps = { anzahl: 0, seit: 0, laengster: 0, rechnen: 0, sichtbar: true };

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

  function anzeigen(jetzt) {
    elTempo.textContent = Rennen.Fahren.tempoAnzeige(zustand);
    if (zustand.runde > 0) {
      elRunde.textContent = 'Runde ' + zustand.runde;
      elZeit.textContent = W.zeitText(zustand.rundenZeit);
    } else {
      elRunde.textContent = laeuft ? 'Auf zur Ziellinie' : '';
      elZeit.textContent = '';
    }
    if (zustand.rundeFertig !== fertigGezeigt) {
      fertigGezeigt = zustand.rundeFertig;
      zeigeMeldung('Runde geschafft: ' + W.zeitText(zustand.letzteRunde), 3);
    }
    if (meldungBis && jetzt > meldungBis) {
      meldungBis = 0;
      elMeldung.className = '';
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
    if (laeuft && quer) Rennen.Fahren.aktualisiere(zustand, Rennen.Eingabe, dt);
    zeichner.zeichne(zustand);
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
  });

  elFps.addEventListener('click', function () {
    fps.sichtbar = !fps.sichtbar;
    elFps.className = fps.sichtbar ? '' : 'aus';
    if (!fps.sichtbar) elFps.textContent = 'Bilder/s';
  });

  window.addEventListener('resize', anzeigeAendern);
  window.addEventListener('orientationchange', function () { setTimeout(anzeigeAendern, 150); });
  document.addEventListener('visibilitychange', function () { letzteZeit = null; });

  Rennen.Eingabe.start();
  anzeigeAendern();
  requestAnimationFrame(rahmen);

  // Fuer Pruefungen im Browser (Entwicklerwerkzeuge)
  Rennen.Zustand = zustand;
  Rennen.StreckeGebaut = strecke;
})();
