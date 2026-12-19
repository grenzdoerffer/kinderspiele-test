// Hauptprogramm des Rennspiels: Start, Spielschleife, Anzeigen (Platz, Runde, Tempo, Sterne,
// Countdown, Ziel, Bilder pro Sekunde). Laedt keine Dateien nach und nutzt kein Netzwerk.
// Nichts wird gespeichert.

(function () {
  var T = Rennen.Technik, W = Rennen.Werkzeug;

  var daten = Rennen.Daten.sommer;
  var platzNr = Rennen.Garage.gewaehlt();                 // gewaehlter Stellplatz der Garage
  var regeln = Rennen.Niveau.regeln(Rennen.Garage.platz(platzNr).niveau);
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
  var elLos = document.getElementById('los');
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

  function wahlZeigen() {
    var k;
    for (k = 0; k < raeder.length; k++) {
      var m = raeder[k].getAttribute('data-modus');
      raeder[k].className = 'wahl' + (m === gewaehlt ? ' gewaehlt' : '');
      raeder[k].style.display = (m === 'tasten' || neigungMoeglich) ? '' : 'none';
    }
    document.getElementById('steuerhinweis').textContent = HINWEISE[gewaehlt];
    document.getElementById('steuerwahl').style.display = neigungMoeglich ? 'flex' : 'none';
    document.getElementById('drehsperre').style.display =
      (neigungMoeglich && gewaehlt !== 'tasten' && Rennen.Neigung.istIPad()) ? 'block' : 'none';
  }

  // Bilder pro Sekunde (nur Testanzeige)
  var fps = { anzahl: 0, seit: 0, laengster: 0, rechnen: 0, sichtbar: true };

  var i;
  for (i = 0; i < regeln.turbo.sterne; i++) {
    var p = document.createElement('span');
    p.className = 'punkt';
    elPunkte.appendChild(p);
    punkte.push(p);
  }

  // Neues Rennen mit dem Auto und dem Niveau des gewaehlten Stellplatzes. Das Niveau aendert sich nur
  // zwischen den Rennen (nach dem Ziel), nie waehrend der Fahrt.
  function neuesRennen() {
    rennNummer++;
    var platz = Rennen.Garage.platz(platzNr);
    regeln = Rennen.Niveau.vorbereiten(strecke, daten, platz.niveau);
    Rennen.Regeln = regeln;
    lauf = Rennen.Rennlauf.neu(strecke, regeln, 1000 + rennNummer * 17, { form: platz.form, farbe: platz.farbe });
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

  function zeigeMeldung(text, sekunden, lang) {
    elMeldung.textContent = text;
    elMeldung.className = 'sichtbar' + (lang ? ' lang' : '');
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

    neigungAnzeigen(jetzt);

    // Ziel
    if (lauf.phase === 'ziel' && !zielGezeigt) {
      zielGezeigt = true;
      var erg = lauf.ergebnis;
      document.getElementById('ziel-platz').textContent = 'Platz ' + erg.platz + ' von ' + (lauf.gegner.length + 1);
      document.getElementById('ziel-zeit').textContent = 'Zeit: ' + W.zeitText(erg.zeit);
      document.getElementById('ziel-sterne').textContent = 'Sterne: ' + erg.sterne;
      elZiel.style.display = 'flex';
      Rennen.Eingabe.loslassen();
      // Das Rennen ist beendet: das Niveau fuer das naechste Rennen anpassen (abgebrochene Rennen kommen nie hierher)
      Rennen.Garage.rennenBeendet(platzNr, Rennen.Niveau.bewerten(lauf));
    }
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

  function bildratePruefen(jetzt, dt) {
    fps.anzahl++;
    if (dt * 1000 > fps.laengster) fps.laengster = dt * 1000;
    if (jetzt - fps.seit >= 500) {
      if (fps.sichtbar) {
        elFps.textContent = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit)) +
          ' Bilder/s, laengstes ' + Math.round(fps.laengster) + ' ms, Rechenzeit ' + fps.rechnen.toFixed(1) + ' ms' +
          (modus !== 'tasten' ? ', Drehen ' + Math.round(Rennen.Neigung.drehWinkel) + ' Grad, Kippen ' + Math.round(Rennen.Neigung.kippWinkel) + ' Grad' : '');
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
    // Neigung auslesen (im Countdown gilt die Haltung als Mitte), dann fahren. Im Hochformat pausiert alles.
    if (laeuft) Rennen.Eingabe.bild(dt, lauf.phase === 'zaehlen');
    if (laeuft && quer) Rennen.Rennlauf.aktualisiere(lauf, Rennen.Eingabe, dt);
    zeichner.zeichne(lauf.spieler, lauf);
    anzeigen(jetzt);
    var rechnen = performance.now() - beginn;
    if (rechnen > fps.rechnen) fps.rechnen = rechnen;
    bildratePruefen(jetzt, echt);
  }

  // --- Garage und "Auto ändern" -----------------------------------------------------------
  var elGarage = document.getElementById('garage');
  var elAutoSchirm = document.getElementById('autoschirm');
  var elVorschau = document.getElementById('auto-vorschau');
  var elFormen = document.getElementById('formen');
  var elFarben = document.getElementById('farben');
  var elRueckfrage = document.getElementById('rueckfrage');
  var elRueckOk = document.getElementById('rueck-ok');
  var elRueckKnopf = document.getElementById('gegner-zurueck');
  var A = Rennen.Autos;

  function autoMalen(leinwand, form, farbe) {
    var c = leinwand.getContext('2d');
    c.clearRect(0, 0, leinwand.width, leinwand.height);
    c.drawImage(Rennen.Objekte.autoBild(A.FARBEN[farbe], false, form), 0, 0);
  }
  function kleineLeinwand() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 210;
    return c;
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
      c = kleineLeinwand();
      autoMalen(c, p.form, p.farbe);
      t = document.createElement('span');
      t.textContent = 'Platz ' + (k + 1);
      knopf.appendChild(c);
      knopf.appendChild(t);
      knopf.addEventListener('click', function () {
        platzNr = parseInt(this.getAttribute('data-platz'), 10);
        Rennen.Garage.waehle(platzNr);
        garageZeigen();
        neuesRennen();
      });
      elGarage.appendChild(knopf);
    }
  }

  function aendernZeigen() {
    var p = Rennen.Garage.platz(platzNr), k, knopf, c, t;
    autoMalen(elVorschau, p.form, p.farbe);
    elFormen.innerHTML = '';
    for (k = 0; k < A.FORMEN.length; k++) {
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'form-knopf' + (A.FORMEN[k].id === p.form ? ' gewaehlt' : '');
      knopf.setAttribute('data-form', A.FORMEN[k].id);
      c = kleineLeinwand();
      autoMalen(c, A.FORMEN[k].id, p.farbe);
      t = document.createElement('span');
      t.textContent = A.FORMEN[k].name;
      knopf.appendChild(c);
      knopf.appendChild(t);
      knopf.addEventListener('click', function () {
        var q = Rennen.Garage.platz(platzNr);
        Rennen.Garage.aussehenAendern(platzNr, this.getAttribute('data-form'), q.farbe);
        aendernZeigen();
      });
      elFormen.appendChild(knopf);
    }
    elFarben.innerHTML = '';
    for (k = 0; k < A.WAHL_FARBEN; k++) {
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'farb-knopf' + (k === p.farbe ? ' gewaehlt' : '');
      knopf.setAttribute('data-farbe', String(k));
      knopf.setAttribute('aria-label', A.FARBEN[k].name);
      knopf.style.background = 'linear-gradient(' + A.FARBEN[k].oben + ',' + A.FARBEN[k].unten + ')';
      knopf.addEventListener('click', function () {
        var q = Rennen.Garage.platz(platzNr);
        Rennen.Garage.aussehenAendern(platzNr, q.form, parseInt(this.getAttribute('data-farbe'), 10));
        aendernZeigen();
      });
      elFarben.appendChild(knopf);
    }
  }

  function rueckfrageZu() {
    elRueckfrage.className = '';
    elRueckKnopf.style.display = '';
  }

  document.getElementById('auto-aendern').addEventListener('click', function () {
    rueckfrageZu();
    elRueckOk.className = '';
    aendernZeigen();
    elAutoSchirm.style.display = 'flex';
  });
  document.getElementById('auto-fertig').addEventListener('click', function () {
    elAutoSchirm.style.display = 'none';
    garageZeigen();
    neuesRennen();
  });
  elRueckKnopf.addEventListener('click', function () {
    elRueckKnopf.style.display = 'none';
    elRueckfrage.className = 'sichtbar';
  });
  document.getElementById('rueck-nein').addEventListener('click', rueckfrageZu);
  document.getElementById('rueck-ja').addEventListener('click', function () {
    Rennen.Garage.niveauZuruecksetzen(platzNr);
    rueckfrageZu();
    elRueckOk.className = 'sichtbar';
  });

  // Start: Bei Lenkrad und Kippen wird hier (direkt nach der Beruehrung) die Erlaubnis erfragt.
  function losgehen(wirklich, hinweis) {
    modus = wirklich;
    Rennen.Eingabe.setzeModus(modus);
    elStart.style.display = 'none';
    elLos.disabled = false;
    elStatus.textContent = '';
    laeuft = true;
    letzteZeit = null;
    if (hinweis) zeigeMeldung(hinweis, 5, true);
    if (modus !== 'tasten') querlageHalten();
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  }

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

  elLos.addEventListener('click', function () {
    var wunsch = gewaehlt;
    if (wunsch === 'tasten' || !neigungMoeglich) { losgehen('tasten'); return; }
    elLos.disabled = true;
    elStatus.textContent = 'Einen Moment ...';
    // Wichtig: anfragen() wird sofort im Antippen aufgerufen (iPhone und iPad verlangen das)
    Rennen.Neigung.anfragen().then(function (erg) {
      if (erg.ok) { losgehen(wunsch); return; }
      wahlSpeichern('tasten'); gewaehlt = 'tasten'; wahlZeigen();
      var text = erg.grund === 'abgelehnt'
        ? 'Das Gerät darf nicht neigen. Du fährst mit den Tasten.'
        : 'Das Gerät meldet keine Neigung. Du fährst mit den Tasten.';
      losgehen('tasten', text);
    });
  });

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
  document.addEventListener('visibilitychange', function () {
    letzteZeit = null;
    // Nach einem App-Wechsel: Sensor neu anschliessen, Haltung neu als Mitte nehmen
    if (!document.hidden && laeuft && modus !== 'tasten') {
      Rennen.Neigung.neuVerbinden();
      haltenBis = performance.now() + Rennen.NeigungWerte.ausrichtenSekunden * 1000 + 300;
    }
  });

  gewaehlt = wahlLesen();
  Rennen.Neigung.pruefen(function (ja) {
    neigungMoeglich = ja;
    if (!ja) gewaehlt = 'tasten';     // gespeicherte Wahl bleibt erhalten
    wahlZeigen();
  });
  wahlZeigen();

  garageZeigen();
  neuesRennen();
  Rennen.Eingabe.start();
  anzeigeAendern();
  requestAnimationFrame(rahmen);

  // Fuer Pruefungen im Browser (Entwicklerwerkzeuge)
  Rennen.StreckeGebaut = strecke;
  Rennen.ZeichnerObjekt = zeichner;
  Rennen.Regeln = regeln;
})();
