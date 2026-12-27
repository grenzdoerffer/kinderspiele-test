// Bilderrätsel, Rechenteil: Zahlen am Rand, Linienlöser (ohne Raten), Hilfe. Läuft auch unter Node für die Prüfung.
// Ein Rätsel ist ein Quadrat aus n × n Feldern, gelesen Zeile für Zeile. Werte: 0 offen, 1 gemalt, 2 leer angekreuzt.
(function (wurzel) {
  'use strict';

  // Kennungen nie ändern (Speicher): Stufe -> Name und Größe
  var STUFEN = {
    leicht: { name: 'Leicht', n: 8 },
    mittel: { name: 'Mittel', n: 10 },
    schwer: { name: 'Schwer', n: 12 }
  };

  // Längen der gemalten Blöcke einer Linie, leere Linie: [0]
  function bloecke(linie) {
    var aus = [], lauf = 0;
    for (var i = 0; i <= linie.length; i++) {
      if (linie[i] === 1) lauf++;
      else if (lauf) { aus.push(lauf); lauf = 0; }
    }
    return aus.length ? aus : [0];
  }

  // Felder der Linie l: 0 bis n-1 Zeilen, n bis 2n-1 Spalten
  function felder(l, n) {
    var aus = [];
    for (var i = 0; i < n; i++) aus.push(l < n ? l * n + i : i * n + l - n);
    return aus;
  }
  function linie(feld, l, n) { return felder(l, n).map(function (i) { return feld[i]; }); }

  function zahlen(loesung, n) {
    var aus = [];
    for (var l = 0; l < 2 * n; l++) aus.push(bloecke(linie(loesung, l, n)));
    return aus;
  }

  // Alles, was in einer Linie sicher ist: probiert jede erlaubte Lage der Blöcke.
  // Ergebnis: neue Linie (0 = weiter offen) oder null, wenn die Zahlen nicht mehr passen.
  function schliessen(jetzt, zahl) {
    var n = jetzt.length, z = zahl[0] === 0 ? [] : zahl;
    var kannVoll = [], kannLeer = [], merk = {};
    function setze(k, ab) {                       // passen die Blöcke ab k auf die Felder ab "ab"?
      var s = k + ',' + ab;
      if (s in merk) return merk[s];
      var geht = false, i, p;
      if (k === z.length) {
        geht = true;
        for (i = ab; i < n; i++) if (jetzt[i] === 1) geht = false;
        if (geht) for (i = ab; i < n; i++) kannLeer[i] = true;
        return merk[s] = geht;
      }
      for (p = ab; p + z[k] <= n; p++) {
        var frei = true;
        for (i = p; i < p + z[k]; i++) if (jetzt[i] === 2) { frei = false; break; }
        var ende = p + z[k];
        if (frei && ende < n && jetzt[ende] === 1) frei = false;
        if (frei && setze(k + 1, Math.min(n, ende + 1))) {
          geht = true;
          for (i = ab; i < p; i++) kannLeer[i] = true;
          for (i = p; i < ende; i++) kannVoll[i] = true;
          if (ende < n) kannLeer[ende] = true;
        }
        if (jetzt[p] === 1) break;                // ein gemaltes Feld darf nicht übersprungen werden
      }
      return merk[s] = geht;
    }
    if (!setze(0, 0)) return null;
    return jetzt.map(function (v, i) { return v || (kannVoll[i] && !kannLeer[i] ? 1 : !kannVoll[i] && kannLeer[i] ? 2 : 0); });
  }

  // Löst nur mit sicheren Schlüssen. Bleibt nichts offen, gibt es genau eine Lösung und man muss nie raten.
  function loesen(zahl, n) {
    var feld = [], runden = 0, neu = true, i;
    for (i = 0; i < n * n; i++) feld.push(0);
    while (neu) {
      neu = false; runden++;
      for (var l = 0; l < 2 * n; l++) {
        var ort = felder(l, n), r = schliessen(linie(feld, l, n), zahl[l]);
        if (!r) return { fertig: false, feld: feld, runden: runden, widerspruch: true };
        for (i = 0; i < n; i++) if (r[i] !== feld[ort[i]]) { feld[ort[i]] = r[i]; neu = true; }
      }
    }
    return { fertig: feld.indexOf(0) < 0, feld: feld, runden: runden };
  }

  // Hilfe: zuerst ein falsches Feld, sonst das nächste Feld, das sich aus einer Linie sicher ergibt.
  function hilfe(feld, loesung, zahl, n) {
    var i, l, beste = null;
    for (i = 0; i < n * n; i++) if (feld[i] && (feld[i] === 1) !== (loesung[i] === 1)) return { art: 'falsch', i: i, wert: 0 };
    for (var nurVoll = 1; nurVoll >= 0 && !beste; nurVoll--) {
      for (l = 0; l < 2 * n; l++) {
        var ort = felder(l, n), r = schliessen(linie(feld, l, n), zahl[l]);
        for (i = 0; i < n; i++) if (!feld[ort[i]] && r[i] && (!nurVoll || r[i] === 1)) return { art: 'neu', i: ort[i], wert: r[i], linie: l };
      }
    }
    return null;
  }

  function fertig(feld, loesung) {
    for (var i = 0; i < loesung.length; i++) if ((feld[i] === 1) !== (loesung[i] === 1)) return false;
    return true;
  }

  // Linie trägt genau die verlangten Blöcke
  function erfuellt(feld, l, n, zahl) { return bloecke(linie(feld, l, n)).join() === zahl.join(); }

  function lesen(gitter) { return gitter.join('').split('').map(function (c) { return c === '#' ? 1 : 0; }); }

  wurzel.Bilderraetsel = { STUFEN: STUFEN, bloecke: bloecke, felder: felder, linie: linie, zahlen: zahlen, schliessen: schliessen,
    loesen: loesen, hilfe: hilfe, fertig: fertig, erfuellt: erfuellt, lesen: lesen };
})(typeof window === 'undefined' ? module.exports : window);
