// Drei Garagen mit je einer Farbe und einem eigenen Niveau der Gegner.
// Alles bleibt nur lokal auf dem Geraet (localStorage). Jede Garage hat ihren eigenen Schluessel
// (intern weiter "platz1" bis "platz3", damit nichts verloren geht), die Garagen beeinflussen sich nicht. Ist der Speicher gesperrt oder leer, laeuft das Spiel
// trotzdem (dann gilt der Stand nur bis die Seite geschlossen wird).
// Gespeichert werden nur: Farbe, Niveau und Zahl der beendeten Rennen. Keine Namen.
// Eine frueher gespeicherte Autoform wird ignoriert.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Garage = (function () {

  var VORSATZ = 'kinderspiele.rennen.';
  var ANZAHL = 3;
  var STANDARD = [0, 1, 2];             // Farbe ohne Speicherstand: Rot, Blau, Gelb
  var speicher = {};                     // Ersatz, wenn der Browser nichts speichern laesst

  function lesen(schluessel) {
    try {
      var v = window.localStorage.getItem(schluessel);
      if (v !== null && v !== undefined) return v;
    } catch (e) {}
    return speicher.hasOwnProperty(schluessel) ? speicher[schluessel] : null;
  }

  function schreiben(schluessel, wert) {
    speicher[schluessel] = wert;
    try { window.localStorage.setItem(schluessel, wert); } catch (e) {}
  }

  function ganz(x, min, max, vorgabe) {
    return (typeof x === 'number' && x === Math.floor(x) && x >= min && x <= max) ? x : vorgabe;
  }

  var G = {
    ANZAHL: ANZAHL,

    // Eine Garage (0, 1, 2): { farbe, niveau, rennen }. Kaputte oder fehlende Eintraege werden durch Vorgaben ersetzt.
    platz: function (i) {
      var N = Rennen.Schwierigkeit.niveau, v = STANDARD[i], d = null, roh = lesen(VORSATZ + 'platz' + (i + 1));
      if (roh) { try { d = JSON.parse(roh); } catch (e) { d = null; } }
      if (!d || typeof d !== 'object') d = {};
      return {
        farbe: ganz(d.farbe, 0, Rennen.Autos.WAHL_FARBEN - 1, v),
        niveau: (typeof d.niveau === 'number' && !isNaN(d.niveau)) ? Rennen.Niveau.begrenze(d.niveau) : N.start,
        rennen: ganz(d.rennen, 0, 1000000, 0)
      };
    },

    speichern: function (i, p) {
      schreiben(VORSATZ + 'platz' + (i + 1), JSON.stringify({ farbe: p.farbe, niveau: Math.round(p.niveau * 1000) / 1000, rennen: p.rennen }));
    },

    // Welche Garage ist gewaehlt
    gewaehlt: function () {
      return ganz(parseInt(lesen(VORSATZ + 'garage.gewaehlt'), 10), 0, ANZAHL - 1, 0);
    },

    waehle: function (i) {
      schreiben(VORSATZ + 'garage.gewaehlt', String(i));
    },

    // Farbe aendern (das Niveau bleibt)
    farbeAendern: function (i, farbe) {
      var p = G.platz(i);
      p.farbe = farbe;
      G.speichern(i, p);
    },

    // Gegner wieder leichter: nur in dieser Garage
    niveauZuruecksetzen: function (i) {
      var p = G.platz(i);
      p.niveau = Rennen.Schwierigkeit.niveau.start;
      p.rennen = 0;
      G.speichern(i, p);
    },

    // Ein Rennen wurde BEENDET (abgebrochene zaehlen nicht): Niveau fuer das naechste Rennen anpassen
    rennenBeendet: function (i, rho) {
      var p = G.platz(i);
      p.niveau = Rennen.Niveau.nachRennen(p.niveau, rho);
      p.rennen += 1;
      G.speichern(i, p);
      return p;
    }
  };
  return G;
})();
