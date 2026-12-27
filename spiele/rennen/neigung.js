// Neigungssteuerung: Geraet drehen lenkt wie ein Lenkrad, Kippen gibt Gas und bremst.
//
// Die Sensorwerte werden nur hier im Spiel gelesen. Nichts wird gespeichert oder gesendet.
// Alle einstellbaren Werte stehen in neigung-werte.js.
//
// So funktioniert es:
//  1. Aus dem Sensor wird die Richtung der Schwerkraft ("oben") im Geraet bestimmt (Einheitsvektor).
//     Bevorzugt aus deviceorientation (beta, gamma); dort stimmen die Vorzeichen auf iOS und Android
//     ueberein. Gibt es das nicht, aus devicemotion (accelerationIncludingGravity); dort ist das
//     Vorzeichen auf iOS umgekehrt und wird ausgeglichen.
//  2. Der Vektor wird in Bildschirmrichtungen umgerechnet (je nach Querlage). Daraus:
//       Drehwinkel  = Drehung um die Achse senkrecht zum Bildschirm (Lenkrad)
//       Kippwinkel  = Neigung der Oberkante weg vom Spieler (positiv) oder heran (negativ)
//     Beides ist ohne Spruenge, auch wenn das Geraet aufrecht gehalten wird.
//  3. Die Winkel werden geglaettet (je schneller die Bewegung, desto weniger) und mit der
//     Nullstellung verglichen (Haltung im Countdown oder nach "Mitte").
//
// Eine falsch erkannte Querlage (um 180 Grad) macht nichts aus, weil immer nur der Unterschied
// zur Nullstellung zaehlt.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Neigung = (function () {

  var RAD = Math.PI / 180;

  var N = {
    aktiv: false,          // Lauscher sind eingehaengt
    hatWerte: false,       // mindestens ein brauchbarer Sensorwert ist angekommen
    quelle: null,          // 'orientierung' oder 'bewegung'
    // Ausgabe fuer das Spiel
    lenk: 0,               // -1 (links) bis 1 (rechts), stufenlos
    gas: false,
    bremse: false,
    // Zum Anzeigen und Pruefen
    drehWinkel: 0,         // Grad gegen die Nullstellung, positiv = rechts herum
    kippWinkel: 0,         // Grad gegen die Nullstellung, positiv = Oberkante weg
    // Nur zum Messen (Anzeige "Sensor"); beeinflusst nichts
    ereignisse: 0,         // Zaehler aller Sensor-Ereignisse seit dem Start
    beta: null, gamma: null,   // letzte Rohwerte aus deviceorientation
    inEbene: null,         // Anteil der Schwerkraft in der Bildschirmebene (0 bis 1)
    grund: '-',            // warum aktualisiere() gerade "neutral" ausgibt: leer, hochformat, halten oder - (nie)
    ios: null,             // null = automatisch erkennen
    zeit: function () { return (window.performance || Date).now(); }
  };

  var roh = null;              // { x, y, z } Richtung "oben" im Geraet
  var orientZeit = -1e9;       // wann zuletzt ein deviceorientation-Wert kam
  var motionVorzeichen = null; // +1 oder -1, falls aus devicemotion gelesen wird
  var letzterOrient = null;    // letzter Vektor aus deviceorientation (zum Vorzeichen-Abgleich)
  var f = null;                // geglaettete Winkel { dreh, kipp, drehRoh, kippRoh }
  var ref = null;              // Nullstellung { dreh, kipp, winkel }
  var halten = 0;              // Sekunden, in denen die Nullstellung der Haltung folgt
  var bildWinkelAlt = null;
  var querWinkel = null;       // 90 oder 270: welche Querlage gilt (aus der Schwerkraft bestimmt und dann festgehalten)
  var querNeu = false;         // nach Hochformat: Querlage beim Zurueckdrehen neu bestimmen
  var verbunden = false;

  function W() { return Rennen.NeigungWerte; }
  function begrenze(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function wickeln(g) {                      // Winkel in den Bereich -180 bis 180
    g = g % 360;
    if (g > 180) g -= 360; else if (g < -180) g += 360;
    return g;
  }

  // --- Geraet erkennen ------------------------------------------------------

  N.istIOS = function () {
    if (N.ios !== null) return N.ios;
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;   // iPad im Computer-Modus
  };

  N.istIPad = function () {
    var ua = navigator.userAgent || '';
    if (/iPad/.test(ua)) return true;
    return !/iPhone|iPod/.test(ua) && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  };

  // Ist das Fenster quer (breiter als hoch)? Dieselbe Regel nutzt das Spiel fuer "Bitte iPad drehen".
  N.istQuer = function () {
    var b = window.innerWidth, h = window.innerHeight;
    if (typeof b !== 'number' || typeof h !== 'number') return true;
    return b >= h;
  };

  // Bildwinkel laut Browser in Grad (0, 90, 180, 270). Nur ein Vorschlag: Auf dem iPad meldet er bei
  // gesperrter Drehung auch im Querformat 0 oder 180. Die Querlage kommt darum aus der Schwerkraft.
  N.bildWinkel = function () {
    var a = 0;
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') a = window.screen.orientation.angle;
    else if (typeof window.orientation === 'number') a = window.orientation;
    a = Math.round(a / 90) * 90;
    return ((a % 360) + 360) % 360;
  };

  // --- Rohwerte -------------------------------------------------------------

  // Aus deviceorientation (Winkel in Grad, wie von der Spezifikation vorgegeben)
  N.rohOrientierung = function (beta, gamma) {
    if (typeof beta !== 'number' || typeof gamma !== 'number' || isNaN(beta) || isNaN(gamma)) return;
    var b = beta * RAD, g = gamma * RAD;
    roh = { x: -Math.cos(b) * Math.sin(g), y: Math.sin(b), z: Math.cos(b) * Math.cos(g) };
    N.beta = beta; N.gamma = gamma; N.ereignisse++;
    letzterOrient = roh;
    orientZeit = N.zeit();
    N.quelle = 'orientierung';
    N.hatWerte = true;
  };

  // Aus devicemotion (accelerationIncludingGravity). Gilt nur, wenn deviceorientation nichts liefert.
  N.rohBewegung = function (ax, ay, az) {
    if (typeof ax !== 'number' || typeof ay !== 'number' || typeof az !== 'number') return;
    var l = Math.sqrt(ax * ax + ay * ay + az * az);
    if (!(l > 3)) return;
    N.ereignisse++;
    var ux = ax / l, uy = ay / l, uz = az / l;
    // Vorzeichen: Spezifikation (Android) = +1, iOS = -1; wenn beides ankommt, wird es abgeglichen
    if (letzterOrient) {
      var d = ux * letzterOrient.x + uy * letzterOrient.y + uz * letzterOrient.z;
      if (Math.abs(d) > 0.5) motionVorzeichen = d > 0 ? 1 : -1;
    }
    if (motionVorzeichen === null) motionVorzeichen = N.istIOS() ? -1 : 1;
    if (N.zeit() - orientZeit < 500) return;       // deviceorientation hat Vorrang
    roh = { x: ux * motionVorzeichen, y: uy * motionVorzeichen, z: uz * motionVorzeichen };
    N.quelle = 'bewegung';
    N.hatWerte = true;
  };

  // Querlage (90 oder 270) aus der Schwerkraft bestimmen. Bei Querlage 90 ist "Bildschirm oben" die
  // Geraete-Richtung +x, bei 270 die Richtung -x (siehe bildschirmAchsen). Haelt man das Geraet
  // aufrecht, zeigt "oben" (roh) also nach +x (90) oder nach -x (270).
  // Fast flach (|x| < 0.3): zuletzt gueltigen Wert behalten; sonst den Bildwinkel, wenn er 90 oder 270
  // ist; sonst 270 (nur ein Notbehelf).
  function bestimmeQuerlage() {
    if (!roh) return;
    if (Math.abs(roh.x) >= 0.3) { querWinkel = roh.x > 0 ? 90 : 270; return; }
    if (querWinkel !== null) return;
    var a = N.bildWinkel();
    querWinkel = (a === 90 || a === 270) ? a : 270;
  }

  // --- Verarbeiten (einmal je Bild) -----------------------------------------

  function bildschirmAchsen(winkel) {
    // Richtung "Bildschirm rechts" und "Bildschirm oben" im Geraet (x, y)
    if (winkel === 90) return { sx: 0, sy: -1, ox: 1, oy: 0 };
    if (winkel === 270) return { sx: 0, sy: 1, ox: -1, oy: 0 };
    if (winkel === 180) return { sx: -1, sy: 0, ox: 0, oy: -1 };
    return { sx: 1, sy: 0, ox: 0, oy: 1 };
  }

  function glaetten(alt, neuRoh, altRoh, dt, istWinkel) {
    var w = W();
    var diff = neuRoh - alt;
    if (istWinkel) diff = wickeln(diff);
    var v = Math.abs((istWinkel ? wickeln(neuRoh - altRoh) : neuRoh - altRoh) / dt);   // Grad pro Sekunde
    var grenze = w.glaettenRuhe + w.glaettenSchnell * v;
    var tau = 1 / (2 * Math.PI * grenze);
    var a = 1 / (1 + tau / dt);
    var ergebnis = alt + a * diff;
    return istWinkel ? wickeln(ergebnis) : ergebnis;
  }

  function neutral() {
    N.lenk = 0; N.gas = false; N.bremse = false;
    N.drehWinkel = 0; N.kippWinkel = 0;
  }

  // dt: Sekunden seit dem letzten Bild
  N.aktualisiere = function (dt) {
    if (!roh) { N.grund = 'leer'; neutral(); return; }
    if (!(dt > 0)) dt = 1 / 60;
    if (dt > 0.1) dt = 0.1;
    var w = W();
    // Hochformat (Fenster nicht quer): Das Spiel pausiert, nichts auswerten, Nullstellung bleibt
    if (!N.istQuer()) { N.grund = 'hochformat'; querNeu = true; f = null; neutral(); return; }
    // Querlage bestimmen und festhalten; nur neu, wenn die Schwerkraft klar die andere Seite zeigt
    if (querWinkel === null || querNeu) { bestimmeQuerlage(); querNeu = false; }
    else if (roh.x * (querWinkel === 90 ? 1 : -1) < -0.5) bestimmeQuerlage();
    var winkel = querWinkel;

    // Querlage hat sich geaendert: Glaettung neu beginnen
    if (winkel !== bildWinkelAlt) { f = null; bildWinkelAlt = winkel; }
    // Andere Querlage als bei der Nullstellung: neu einstellen
    if (ref && ref.winkel !== winkel) halten = Math.max(halten, w.ausrichtenSekunden);

    var a = bildschirmAchsen(winkel);
    var sx = roh.x * a.sx + roh.y * a.sy;       // Anteil der Schwerkraft in Richtung Bildschirm rechts
    var sy = roh.x * a.ox + roh.y * a.oy;       // ... in Richtung Bildschirm oben
    var inEbene = Math.sqrt(sx * sx + sy * sy);
    N.inEbene = inEbene;
    var dreh = Math.atan2(-sx, sy) / RAD;       // positiv = Geraet rechts herum gedreht (linke Seite oben)
    var kipp = Math.asin(begrenze(roh.z, -1, 1)) / RAD;   // positiv = Oberkante weg vom Spieler

    if (!f) f = { dreh: dreh, kipp: kipp, drehRoh: dreh, kippRoh: kipp };
    else {
      // Ist das Geraet fast flach, ist der Drehwinkel unsicher: dann nicht nachfuehren
      if (inEbene >= w.flachBis) {
        f.dreh = glaetten(f.dreh, dreh, f.drehRoh, dt, true);
        f.drehRoh = dreh;
      }
      f.kipp = glaetten(f.kipp, kipp, f.kippRoh, dt, false);
      f.kippRoh = kipp;
    }

    if (!ref) ref = { dreh: f.dreh, kipp: f.kipp, winkel: winkel };

    // Nullstellung folgt der Haltung (Countdown, Knopf "Mitte", nach App-Wechsel)
    if (halten > 0) {
      halten = Math.max(0, halten - dt);
      ref.dreh = f.dreh; ref.kipp = f.kipp; ref.winkel = winkel;
      N.grund = 'halten';
      neutral();
      return;
    }
    N.grund = '-';

    var dd = wickeln(f.dreh - ref.dreh) * w.lenkRichtung;
    var dk = (f.kipp - ref.kipp) * w.kippRichtung;
    N.drehWinkel = dd;
    N.kippWinkel = dk;

    // Lenken: stufenlos, kleiner toter Bereich, bei lenkVollWinkel voll
    var betrag = Math.abs(dd);
    var v = 0;
    if (betrag > w.lenkTotWinkel) v = Math.min(1, (betrag - w.lenkTotWinkel) / (w.lenkVollWinkel - w.lenkTotWinkel));
    if (w.lenkKurve !== 1) v = Math.pow(v, w.lenkKurve);
    var fl = begrenze((inEbene - w.flachBis) / (w.flachAb - w.flachBis), 0, 1);
    fl = fl * fl * (3 - 2 * fl);
    N.lenk = (dd < 0 ? -v : v) * fl;

    // Gas und Bremse mit Haltezone, damit nichts flackert
    if (!N.gas && dk >= w.kippSchwelle) N.gas = true;
    else if (N.gas && dk < w.kippRueckkehr) N.gas = false;
    if (!N.bremse && dk <= -w.kippSchwelle) N.bremse = true;
    else if (N.bremse && dk > -w.kippRueckkehr) N.bremse = false;
    if (N.gas && N.bremse) N.gas = false;
  };

  // Nur zum Messen: Zustand fuer die Anzeige "Sensor" (liest nur, aendert nichts)
  N.messwerte = function () {
    return {
      halten: halten, refGesetzt: !!ref, dreh: f ? f.dreh : null, kipp: f ? f.kipp : null,
      winkel: querWinkel, roh: roh
    };
  };

  // Haltung jetzt als Mitte nehmen (nach kurzer Ruhezeit)
  N.ausrichten = function (sekunden) {
    halten = Math.max(halten, sekunden === undefined ? W().mitteKnopfSekunden : sekunden);
    bestimmeQuerlage();
    neutral();
  };

  // Im Countdown: Die Nullstellung folgt der Haltung bis zum Start
  N.imCountdown = function () {
    halten = 0.05;
    bestimmeQuerlage();
  };

  // --- Anschluss an den Browser ---------------------------------------------

  function beiOrientierung(ev) { N.rohOrientierung(ev.beta, ev.gamma); }
  function beiBewegung(ev) {
    var a = ev.accelerationIncludingGravity;
    if (a) N.rohBewegung(a.x, a.y, a.z);
  }

  N.starten = function () {
    if (!verbunden) {
      window.addEventListener('deviceorientation', beiOrientierung);
      window.addEventListener('devicemotion', beiBewegung);
      verbunden = true;
    }
    N.aktiv = true;
  };

  N.anhalten = function () {
    if (verbunden) {
      window.removeEventListener('deviceorientation', beiOrientierung);
      window.removeEventListener('devicemotion', beiBewegung);
      verbunden = false;
    }
    N.aktiv = false;
    neutral();
  };

  // Nach einem App-Wechsel: Lauscher neu einhaengen, Glaettung neu beginnen, Haltung neu einstellen
  N.neuVerbinden = function () {
    if (!N.aktiv) return;
    N.anhalten();
    N.starten();
    f = null;
    halten = Math.max(halten, W().ausrichtenSekunden);
    bestimmeQuerlage();
  };

  // Zuruecksetzen (zum Pruefen)
  N.leeren = function () {
    roh = null; f = null; ref = null; halten = 0; bildWinkelAlt = null; querWinkel = null; querNeu = false;
    orientZeit = -1e9; motionVorzeichen = null; letzterOrient = null;
    N.hatWerte = false; N.quelle = null;
    neutral();
  };

  // Gibt es am Geraet ueberhaupt Sensoren? Antwort kommt per Rueckruf (true oder false).
  // iPhone und iPad: sofort ja (die Erlaubnis wird erst beim Antippen von "Los" erfragt).
  // Andere Geraete: kurz auf einen echten Sensorwert warten.
  N.pruefen = function (rueckruf) {
    var fertig = false;
    function ende(ja) { if (!fertig) { fertig = true; rueckruf(ja); } }
    if (window.isSecureContext === false) return ende(false);
    var beruehrung = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
    if (!beruehrung) return ende(false);
    if (typeof window.DeviceOrientationEvent === 'undefined' && typeof window.DeviceMotionEvent === 'undefined') return ende(false);
    if ((window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') ||
        (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission === 'function')) return ende(true);
    function pruefOrient(ev) { if (typeof ev.beta === 'number' && typeof ev.gamma === 'number') aufraeumen(true); }
    function pruefBewegung(ev) {
      var a = ev.accelerationIncludingGravity;
      if (a && typeof a.x === 'number' && typeof a.y === 'number' && typeof a.z === 'number') aufraeumen(true);
    }
    function aufraeumen(ja) {
      window.removeEventListener('deviceorientation', pruefOrient);
      window.removeEventListener('devicemotion', pruefBewegung);
      ende(ja);
    }
    window.addEventListener('deviceorientation', pruefOrient);
    window.addEventListener('devicemotion', pruefBewegung);
    setTimeout(function () { aufraeumen(false); }, 1500);
  };

  // Erlaubnis erfragen (MUSS direkt im Antippen von "Los" aufgerufen werden) und auf Sensorwerte warten.
  // Ergebnis (Promise): { ok: true } oder { ok: false, grund: 'unsicher' | 'abgelehnt' | 'keineWerte' }
  N.anfragen = function () {
    if (window.isSecureContext === false) return Promise.resolve({ ok: false, grund: 'unsicher' });
    var frage = null;
    try {
      if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function')
        frage = window.DeviceOrientationEvent.requestPermission();
      else if (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission === 'function')
        frage = window.DeviceMotionEvent.requestPermission();
    } catch (e) {
      return Promise.resolve({ ok: false, grund: 'abgelehnt' });
    }
    var erlaubt = frage ? Promise.resolve(frage).then(function (r) { return r === 'granted'; }, function () { return false; })
                        : Promise.resolve(true);
    return erlaubt.then(function (ja) {
      if (!ja) return { ok: false, grund: 'abgelehnt' };
      N.leeren();
      N.starten();
      return new Promise(function (aufloesen) {
        var start = N.zeit();
        (function warte() {
          if (N.hatWerte) return aufloesen({ ok: true });
          if (N.zeit() - start > W().wartenSekunden * 1000) {
            N.anhalten();
            return aufloesen({ ok: false, grund: 'keineWerte' });
          }
          setTimeout(warte, 50);
        })();
      });
    });
  };

  return N;
})();
