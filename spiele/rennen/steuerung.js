// Eingabe: Pfeiltasten am PC, Beruehrung am iPad (Lenken, Gas und Bremse gleichzeitig).
//
// Beruehrung: Bei jedem Ereignis wird neu aus allen Fingern, die gerade auf dem Bildschirm
// liegen, berechnet, welche Flaechen gedrueckt sind. Dadurch
//  - wechselt die Lenkrichtung, wenn der Daumen ueber die Mitte der beiden Lenkflaechen gleitet,
//  - wird nichts gedrueckt, wenn der Finger die Flaeche verlaesst,
//  - bleibt keine Taste haengen, wenn ein Finger weg ist (auch bei Abbruch, App-Wechsel
//    oder Drehen des iPads: dann wird alles zurueckgesetzt).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Eingabe = (function () {

  var taste = { links: false, rechts: false, gas: false, bremse: false };
  var beruehrung = { links: false, rechts: false, gas: false, bremse: false };
  var maus = null;   // { x, y } solange die Maustaste gedrueckt ist
  var knoepfe = {};
  var felder = null;
  var neigung = { lenk: null, gas: false, bremse: false };   // Werte der Neigungssteuerung (null = nicht benutzt)

  // Sprung: Auf der Rampe und in der Luft liegen statt der vier Felder die Knoepfe "Schraube" und "Salto" da.
  // Was beim Auffahren schon gehalten wird, wirkt weiter wie bisher. Ein neuer Druck auf einen Knopf lenkt, bremst und
  // beschleunigt nicht; danach gibt ein Finger rechts Gas, links muss man neu druecken.
  var finger = [];                  // [{ id, name }] liegende Finger auf Flaechen
  var knopfFinger = {};             // Finger, die neu auf "schraube" oder "salto" gedrueckt haben
  var gasFinger = {};               // nach dem Sprung: Finger vom Salto-Knopf, auch ueber der (unsichtbaren) Bremse Gas
  var totFinger = {}, trickTaste = {}, totTaste = {};
  var tastenDruck = {};             // gedrueckte Tasten: keyCode -> Name
  var PFEILE = { links: 'schraube-links', rechts: 'schraube-rechts', gas: 'salto-vor', bremse: 'salto-rueck' };
  var sprungKnoepfe = {};
  var LENK_AB = 0.15;               // Neigung ab hier gilt als Lenkung (fuer die Richtung der Schraube)

  var E = {
    sprung: false,           // Auto auf der Rampe (Sprung moeglich) oder in der Luft: die zwei Sprung-Knoepfe sind da
    luft: false,             // das Auto fliegt: die Pfeiltasten loesen Kunststuecke aus
    kunst: [],               // frische Druecke, die das Fahren noch abholen muss (auf der Rampe: bis zum Absprung)
    richtung: 1,             // zuletzt gelenkt: -1 links, 1 rechts (Drehrichtung der Schraube)
    links: false, rechts: false, gas: false, bremse: false,
    lenkAnalog: null,        // Zahl von -1 bis 1 bei Lenkrad-Steuerung, sonst null (dann zaehlen links und rechts)
    modus: 'tasten',         // 'tasten', 'lenkrad' oder 'kippen'

    // Wird nach jeder Aenderung neu zusammengesetzt.
    zusammensetzen: function () {
      var i, f, kc;
      taste.links = taste.rechts = taste.gas = taste.bremse = false;
      for (kc in tastenDruck) if (!totTaste[kc] || tastenDruck[kc] === 'gas') taste[tastenDruck[kc]] = true;
      beruehrung.links = beruehrung.rechts = beruehrung.gas = beruehrung.bremse = false;
      for (i = 0; i < finger.length; i++) {
        f = finger[i];
        if (knopfFinger[f.id]) continue;                  // liegt auf Schraube oder Salto
        var n = f.name;
        if (gasFinger[f.id]) {
          if (n === 'gas') delete gasFinger[f.id];         // einmal auf Gas gewesen: danach wieder wie jeder Finger
          else if (n === 'bremse') n = 'gas';
        }
        if (!totFinger[f.id] || n === 'gas') beruehrung[n] = true;
      }
      E.links = taste.links || beruehrung.links;
      E.rechts = taste.rechts || beruehrung.rechts;
      E.gas = taste.gas || beruehrung.gas || neigung.gas;
      E.bremse = taste.bremse || beruehrung.bremse || neigung.bremse;
      // Pfeiltasten gehen immer; sonst lenkt die Neigung stufenlos
      E.lenkAnalog = (neigung.lenk !== null && !taste.links && !taste.rechts) ? neigung.lenk : null;
      if (E.lenkAnalog !== null) { if (Math.abs(E.lenkAnalog) > LENK_AB) E.richtung = E.lenkAnalog < 0 ? -1 : 1; }
      else if (E.links !== E.rechts) E.richtung = E.links ? -1 : 1;
      var name;
      for (name in knoepfe) {
        if (knoepfe.hasOwnProperty(name)) {
          var an = beruehrung[name] || taste[name];
          if (knoepfe[name]._an !== an) {
            knoepfe[name]._an = an;
            knoepfe[name].className = an ? 'knopf an' : 'knopf';
          }
        }
      }
    },

    // Steuerung waehlen: 'tasten', 'lenkrad' (Drehen lenkt, Gas und Bremse als Flaechen)
    // oder 'kippen' (Drehen lenkt, Kippen gibt Gas und bremst, keine Knoepfe).
    setzeModus: function (modus) {
      E.modus = modus;
      document.getElementById('spiel').className = 'modus-' + modus;
      E.loslassen();
    },

    // Einmal je Bild: Neigungswerte holen. imCountdown: Die Haltung gilt als Mitte.
    bild: function (dt, imCountdown) {
      var N = Rennen.Neigung;
      if (E.modus === 'tasten' || !N.aktiv) {
        if (neigung.lenk !== null || neigung.gas || neigung.bremse) {
          neigung.lenk = null; neigung.gas = neigung.bremse = false;
          E.zusammensetzen();
        }
        return;
      }
      if (imCountdown) N.imCountdown();
      N.aktualisiere(dt);
      neigung.lenk = N.lenk;
      neigung.gas = E.modus === 'kippen' && N.gas;
      neigung.bremse = E.modus === 'kippen' && N.bremse;
      E.zusammensetzen();
    },

    // Vom Rennablauf nach jedem Schritt: sprung = Rampe (Sprung moeglich) oder Flug, luft = Flug.
    setzeSprung: function (sprung, luft) {
      luft = !!luft; sprung = !!sprung || luft;
      if (sprung === E.sprung && luft === E.luft) return;
      var k, i;
      if (E.luft && !luft) {            // gelandet
        for (k in trickTaste) totTaste[k] = true;
        trickTaste = {};
        // links liegende Finger lenken erst nach neuem Druecken wieder
        for (i = 0; i < finger.length; i++)
          if (finger[i].name === 'links' || finger[i].name === 'rechts') totFinger[finger[i].id] = true;
      }
      E.luft = luft;
      if (!sprung) {
        for (k in knopfFinger) (knopfFinger[k] === 'salto' ? gasFinger : totFinger)[k] = true;
        knopfFinger = {};
        E.kunst.length = 0;             // kein Sprung: der Druck verfaellt
      }
      if (sprung !== E.sprung) {
        E.sprung = sprung;
        var spiel = document.getElementById('spiel');
        if (spiel) spiel.classList.toggle('sprung', sprung);
      }
      E.zusammensetzen();
      knoepfeZeigen();
    },

    // Alles loslassen (App verlassen, Drehen, Pause, Abbruch).
    loslassen: function () {
      finger = []; tastenDruck = {};
      knopfFinger = {}; gasFinger = {}; totFinger = {}; trickTaste = {}; totTaste = {};
      E.kunst.length = 0;
      E.sprung = E.luft = false;
      E.richtung = 1;
      var spiel = document.getElementById('spiel');
      if (spiel) spiel.classList.remove('sprung');
      maus = null;
      E.zusammensetzen();
      knoepfeZeigen();
    }
  };

  // Gedrueckte Sprung-Knoepfe hervorheben
  function knoepfeZeigen() {
    var an = {}, k, name;
    for (k in knopfFinger) an[knopfFinger[k]] = true;
    for (name in sprungKnoepfe) {
      var klasse = an[name] ? 'sprungknopf an' : 'sprungknopf';
      if (sprungKnoepfe[name]._klasse !== klasse) sprungKnoepfe[name].className = sprungKnoepfe[name]._klasse = klasse;
    }
  }

  // --- Flaechen am Bildschirm --------------------------------------------

  function rand(el, aussen) {
    var r = el.getBoundingClientRect();
    return { l: r.left - aussen, r: r.right + aussen, o: r.top - aussen * 2, u: r.bottom + aussen, links: r.left, rechts: r.right };
  }

  function felderLesen() {
    felder = {
      lenk: rand(document.getElementById('lenkpad'), 28),
      pedal: rand(document.getElementById('pedalpad'), 28),
      schraube: rand(document.getElementById('sprung-schraube'), 28),
      salto: rand(document.getElementById('sprung-salto'), 28),
      gasLinks: document.getElementById('knopf-gas').getBoundingClientRect().left,
      bremseRechts: document.getElementById('knopf-bremse').getBoundingClientRect().right
    };
  }

  function drin(f, x, y) {
    return x >= f.l && x <= f.r && y >= f.o && y <= f.u;
  }

  // Welche Flaeche liegt unter dem Punkt? ('links', 'rechts', 'gas', 'bremse' oder null)
  function flaeche(p) {
    if (E.modus === 'kippen') return null;             // keine Flaechen
    if (E.modus === 'lenkrad') {
      // Untere Haelfte des Bildes: links Bremse, rechts Gas (grosse Flaechen fuer die Daumen)
      if (p.y < window.innerHeight * 0.4) return null;
      return p.x < window.innerWidth / 2 ? 'bremse' : 'gas';
    }
    if (drin(felder.lenk, p.x, p.y)) {
      var mitte = (document.getElementById('knopf-links').getBoundingClientRect().right +
                   document.getElementById('knopf-rechts').getBoundingClientRect().left) / 2;
      return p.x < mitte ? 'links' : 'rechts';
    }
    if (drin(felder.pedal, p.x, p.y)) return p.x < (felder.bremseRechts + felder.gasLinks) / 2 ? 'bremse' : 'gas';
    return null;
  }

  function ausPunkten(punkte) {
    var i, name, liste = [], unten = {}, k;
    felderLesen();
    for (i = 0; i < punkte.length; i++) {
      unten[punkte[i].id] = true;
      name = flaeche(punkte[i]);
      if (name) liste.push({ id: punkte[i].id, name: name });
    }
    // abgehobene Finger vergessen (auch ihre Sperre)
    for (k in knopfFinger) if (!unten[k]) delete knopfFinger[k];
    for (k in gasFinger) if (!unten[k]) delete gasFinger[k];
    for (k in totFinger) if (!unten[k]) delete totFinger[k];
    return liste;
  }

  // Ein neuer Druck waehrend des Sprungs. Tasten: auf einem der zwei Knoepfe. Neigung: irgendwo in der linken
  // (Schraube) oder rechten Bildhaelfte (Salto). Loest das Kunststueck aus; gibt 'schraube', 'salto' oder null zurueck.
  function frischerFinger(p) {
    var knopf = null, richtung = E.richtung;
    if (!E.sprung) return null;
    if (E.modus === 'tasten') {
      felderLesen();
      if (drin(felder.schraube, p.x, p.y)) knopf = 'schraube';
      else if (drin(felder.salto, p.x, p.y)) knopf = 'salto';
    } else {
      knopf = p.x < window.innerWidth / 2 ? 'schraube' : 'salto';
      if (E.lenkAnalog !== null && Math.abs(E.lenkAnalog) > LENK_AB) richtung = E.lenkAnalog < 0 ? -1 : 1;
    }
    if (knopf) E.kunst.push(knopf === 'salto' ? 'salto-vor' : richtung < 0 ? 'schraube-links' : 'schraube-rechts');
    return knopf;
  }

  function uebernehmen(neu) {
    finger = neu;
    E.zusammensetzen();
    knoepfeZeigen();
  }

  function alleFinger(ev) {
    var punkte = [], i;
    for (i = 0; i < ev.touches.length; i++)
      punkte.push({ id: ev.touches[i].identifier, x: ev.touches[i].clientX, y: ev.touches[i].clientY });
    return punkte;
  }

  // Bedienelemente (Zurueck, Mitte, Messzeile) sind nie ein Kunststueck
  function aufKnopf(el) {
    for (; el && el.nodeType === 1; el = el.parentNode)
      if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.hasAttribute('data-klick')) return true;
    return false;
  }

  // --- Anschluss ----------------------------------------------------------

  E.start = function () {
    knoepfe = {
      links: document.getElementById('knopf-links'),
      rechts: document.getElementById('knopf-rechts'),
      gas: document.getElementById('knopf-gas'),
      bremse: document.getElementById('knopf-bremse')
    };

    sprungKnoepfe = { schraube: document.getElementById('sprung-schraube'), salto: document.getElementById('sprung-salto') };

    // Tastatur
    var belegung = {
      37: 'links', 65: 'links',
      39: 'rechts', 68: 'rechts',
      38: 'gas', 87: 'gas',
      40: 'bremse', 83: 'bremse'
    };
    window.addEventListener('keydown', function (ev) {
      var n = belegung[ev.keyCode];
      if (!n) return;
      if (!ev.repeat && !tastenDruck[ev.keyCode] && E.luft) { E.kunst.push(PFEILE[n]); trickTaste[ev.keyCode] = true; }
      tastenDruck[ev.keyCode] = n; E.zusammensetzen(); ev.preventDefault();
    });
    window.addEventListener('keyup', function (ev) {
      var n = belegung[ev.keyCode];
      if (n) {
        delete tastenDruck[ev.keyCode]; delete trickTaste[ev.keyCode]; delete totTaste[ev.keyCode];
        E.zusammensetzen(); ev.preventDefault();
      }
    });

    // Liegt der Finger in einem Menue, das nicht ganz auf den Bildschirm passt? Nur dort darf gewischt werden.
    // Im Rennen (auch Laden, Countdown, Zielbild) gibt es kein solches Element, die Seite bleibt fest.
    function wischbar(el) {
      for (; el && el.nodeType === 1 && el.id !== 'spiel'; el = el.parentNode) {
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
      }
      return false;
    }

    // Finger. Bedienelemente (Links, Knoepfe) duerfen weiter normal antippbar bleiben.
    function beruehrt(ev) {
      // Ein Finger auf einem wischbaren Menue: der Browser wischt selbst. Zwei Finger (Vergroessern) bleiben gesperrt.
      if (ev.touches.length <= 1 && wischbar(ev.target)) return;
      if (!aufKnopf(ev.target) || ev.type === 'touchmove') ev.preventDefault();
      // Kunststuecke: nur neu aufgesetzte Finger zaehlen (was beim Auffahren schon liegt, nicht)
      if (ev.type === 'touchstart') {
        for (var k = 0, t; k < ev.changedTouches.length; k++) {
          t = ev.changedTouches[k];
          var knopf = !aufKnopf(t.target) && frischerFinger({ x: t.clientX, y: t.clientY });
          if (knopf) knopfFinger[t.identifier] = knopf;
        }
      }
      uebernehmen(ausPunkten(alleFinger(ev)));
    }
    var arten = ['touchstart', 'touchmove', 'touchend', 'touchcancel'];
    for (var i = 0; i < arten.length; i++)
      document.addEventListener(arten[i], beruehrt, { passive: false });

    // Maus (zum Ausprobieren am PC): gedrueckt halten und ueber die Flaechen gleiten
    document.addEventListener('mousedown', function (ev) {
      maus = { id: 'maus', x: ev.clientX, y: ev.clientY };
      var knopf = !aufKnopf(ev.target) && frischerFinger(maus);
      if (knopf) knopfFinger.maus = knopf;
      uebernehmen(ausPunkten([maus]));
    });
    document.addEventListener('mousemove', function (ev) {
      if (!maus) return;
      maus = { id: 'maus', x: ev.clientX, y: ev.clientY };
      uebernehmen(ausPunkten([maus]));
    });
    window.addEventListener('mouseup', function () {
      if (!maus) return;
      maus = null;
      uebernehmen(ausPunkten([]));
    });

    // Nichts darf haengen bleiben
    window.addEventListener('blur', E.loslassen);
    window.addEventListener('pagehide', E.loslassen);
    document.addEventListener('visibilitychange', function () { if (document.hidden) E.loslassen(); });
    window.addEventListener('orientationchange', E.loslassen);
    window.addEventListener('resize', E.loslassen);

    // Kein Zoomen, Markieren oder Kontextmenue
    document.addEventListener('gesturestart', function (ev) { ev.preventDefault(); });
    document.addEventListener('gesturechange', function (ev) { ev.preventDefault(); });
    document.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    document.addEventListener('selectstart', function (ev) { ev.preventDefault(); });
    document.addEventListener('dblclick', function (ev) { ev.preventDefault(); });
  };

  return E;
})();
