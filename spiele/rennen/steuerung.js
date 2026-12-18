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

  var E = {
    links: false, rechts: false, gas: false, bremse: false,

    // Wird nach jeder Aenderung neu zusammengesetzt.
    zusammensetzen: function () {
      E.links = taste.links || beruehrung.links;
      E.rechts = taste.rechts || beruehrung.rechts;
      E.gas = taste.gas || beruehrung.gas;
      E.bremse = taste.bremse || beruehrung.bremse;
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

    // Alles loslassen (App verlassen, Drehen, Pause, Abbruch).
    loslassen: function () {
      taste.links = taste.rechts = taste.gas = taste.bremse = false;
      beruehrung.links = beruehrung.rechts = beruehrung.gas = beruehrung.bremse = false;
      maus = null;
      E.zusammensetzen();
    }
  };

  // --- Flaechen am Bildschirm --------------------------------------------

  function rand(el, aussen) {
    var r = el.getBoundingClientRect();
    return { l: r.left - aussen, r: r.right + aussen, o: r.top - aussen * 2, u: r.bottom + aussen, links: r.left, rechts: r.right };
  }

  function felderLesen() {
    felder = {
      lenk: rand(document.getElementById('lenkpad'), 28),
      pedal: rand(document.getElementById('pedalpad'), 28),
      gasLinks: document.getElementById('knopf-gas').getBoundingClientRect().left,
      bremseRechts: document.getElementById('knopf-bremse').getBoundingClientRect().right
    };
  }

  function drin(f, x, y) {
    return x >= f.l && x <= f.r && y >= f.o && y <= f.u;
  }

  function ausPunkten(punkte) {
    var neu = { links: false, rechts: false, gas: false, bremse: false };
    var i, p, mitte;
    felderLesen();
    mitte = (document.getElementById('knopf-links').getBoundingClientRect().right +
             document.getElementById('knopf-rechts').getBoundingClientRect().left) / 2;
    var gasGrenze = (felder.bremseRechts + felder.gasLinks) / 2;
    for (i = 0; i < punkte.length; i++) {
      p = punkte[i];
      if (drin(felder.lenk, p.x, p.y)) {
        if (p.x < mitte) neu.links = true; else neu.rechts = true;
      } else if (drin(felder.pedal, p.x, p.y)) {
        if (p.x < gasGrenze) neu.bremse = true; else neu.gas = true;
      }
    }
    return neu;
  }

  function uebernehmen(neu) {
    beruehrung.links = neu.links;
    beruehrung.rechts = neu.rechts;
    beruehrung.gas = neu.gas;
    beruehrung.bremse = neu.bremse;
    E.zusammensetzen();
  }

  function alleFinger(ev) {
    var punkte = [], i;
    for (i = 0; i < ev.touches.length; i++)
      punkte.push({ x: ev.touches[i].clientX, y: ev.touches[i].clientY });
    return punkte;
  }

  // --- Anschluss ----------------------------------------------------------

  E.start = function () {
    knoepfe = {
      links: document.getElementById('knopf-links'),
      rechts: document.getElementById('knopf-rechts'),
      gas: document.getElementById('knopf-gas'),
      bremse: document.getElementById('knopf-bremse')
    };

    // Tastatur
    var belegung = {
      37: 'links', 65: 'links',
      39: 'rechts', 68: 'rechts',
      38: 'gas', 87: 'gas',
      40: 'bremse', 83: 'bremse'
    };
    window.addEventListener('keydown', function (ev) {
      var n = belegung[ev.keyCode];
      if (n) { taste[n] = true; E.zusammensetzen(); ev.preventDefault(); }
    });
    window.addEventListener('keyup', function (ev) {
      var n = belegung[ev.keyCode];
      if (n) { taste[n] = false; E.zusammensetzen(); ev.preventDefault(); }
    });

    // Finger. Bedienelemente (Links, Knoepfe) duerfen weiter normal antippbar bleiben.
    function beruehrt(ev) {
      var ziel = ev.target, normal = false;
      while (ziel && ziel.nodeType === 1) {
        if (ziel.tagName === 'A' || ziel.tagName === 'BUTTON' || ziel.hasAttribute('data-klick')) { normal = true; break; }
        ziel = ziel.parentNode;
      }
      if (!normal || ev.type === 'touchmove') ev.preventDefault();
      uebernehmen(ausPunkten(alleFinger(ev)));
    }
    var arten = ['touchstart', 'touchmove', 'touchend', 'touchcancel'];
    for (var i = 0; i < arten.length; i++)
      document.addEventListener(arten[i], beruehrt, { passive: false });

    // Maus (zum Ausprobieren am PC): gedrueckt halten und ueber die Flaechen gleiten
    document.addEventListener('mousedown', function (ev) {
      maus = { x: ev.clientX, y: ev.clientY };
      uebernehmen(ausPunkten([maus]));
    });
    document.addEventListener('mousemove', function (ev) {
      if (!maus) return;
      maus = { x: ev.clientX, y: ev.clientY };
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
