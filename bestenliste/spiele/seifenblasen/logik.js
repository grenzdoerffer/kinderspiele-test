// Spielregeln von "Seifenblasen", ohne Bildschirm und Ton. Läuft im Spiel und im Prüfwerkzeug
// (werkzeuge/seifenblasen-pruefen.js). Maße in "Einheiten": eine Blase hat den Radius 1.
(function (wurzel) {
  'use strict';

  const SPALTEN = 10;                       // ungerade (eingerückte) Reihen haben eine weniger
  const BREITE = 2 * SPALTEN;
  const REIHE = Math.sqrt(3);
  const MAXREIHEN = 11;                     // eine Blase in Reihe 11 hat die Linie erreicht
  const LINIE = 1 + (MAXREIHEN - 1) * REIHE + 1.15;
  const START = { x: BREITE / 2, y: LINIE + 1.9 };   // hier sitzt die Blase vor dem Schuss
  const HOEHE = START.y + 1.4;
  const MINWINKEL = 8 * Math.PI / 180;      // flacher geht es nicht
  const SCHRITT = 0.12;                     // Weg je Rechenschritt
  const TREFFER = 1.72;                     // Abstand der Mitten, ab dem die Blase anstößt

  // Die Kennungen hängen an den Rekorden und bleiben. Nur die Namen sind aufgerückt, als das alte Leicht
  // ("leicht", 4 Farben) wegfiel und ein schwereres Schwer ("meister") dazukam.
  const STUFEN = {
    mittel: { name: 'Leicht', farben: 5, reihen: 7, fehler: 4, gleich: 0.25 },
    schwer: { name: 'Mittel', farben: 6, reihen: 7, fehler: 3, gleich: 0.35 },
    meister: { name: 'Schwer', farben: 6, reihen: 9, fehler: 3, gleich: 0.35 }
  };

  const eingerueckt = (st, z) => (z + st.versatz) % 2 === 1;
  const laenge = (st, z) => eingerueckt(st, z) ? SPALTEN - 1 : SPALTEN;
  const mitte = (st, z, s) => ({ x: (eingerueckt(st, z) ? 2 : 1) + 2 * s, y: 1 + z * REIHE });
  const farbeBei = (st, z, s) => (st.zeilen[z] && st.zeilen[z][s] != null) ? st.zeilen[z][s] : null;

  function nachbarn(st, z, s) {
    const d = eingerueckt(st, z) ? 1 : 0;
    const liste = [[z, s - 1], [z, s + 1], [z - 1, s + d - 1], [z - 1, s + d], [z + 1, s + d - 1], [z + 1, s + d]];
    return liste.filter(function (n) { return n[0] >= 0 && n[1] >= 0 && n[1] < laenge(st, n[0]); });
  }

  function blasen(st) {
    const liste = [];
    st.zeilen.forEach(function (zeile, z) {
      zeile.forEach(function (f, s) { if (f != null) liste.push({ z: z, s: s, f: f }); });
    });
    return liste;
  }

  function farbenImFeld(st) {
    const da = [];
    blasen(st).forEach(function (b) { if (da.indexOf(b.f) < 0) da.push(b.f); });
    return da.sort();
  }

  const ziehen = (st, liste) => liste[Math.floor(st.zufall() * liste.length)];

  function neueZeile(st, z, farben) {
    const zeile = [];
    for (let s = 0; s < laenge(st, z); s++) {
      // Öfter dieselbe Farbe wie links oder darunter: so entstehen kleine Nester.
      const nah = [];
      if (s > 0) nah.push(zeile[s - 1]);
      const d = eingerueckt(st, z) ? 1 : 0;
      [s + d - 1, s + d].forEach(function (t) { const f = farbeBei(st, z + 1, t); if (f != null) nah.push(f); });
      zeile.push(nah.length && st.zufall() < st.stufe.gleich ? ziehen(st, nah) : ziehen(st, farben));
    }
    return zeile;
  }

  function neu(stufeId, zufall) {
    const st = { id: stufeId, stufe: STUFEN[stufeId], zufall: zufall || Math.random, zeilen: [], versatz: 0, fehl: 0, punkte: 0, ende: null };
    const farben = [];
    for (let i = 0; i < st.stufe.farben; i++) farben.push(i);
    for (let z = st.stufe.reihen - 1; z >= 0; z--) st.zeilen[z] = neueZeile(st, z, farben);
    st.aktuell = ziehen(st, farbenImFeld(st));
    st.naechste = ziehen(st, farbenImFeld(st));
    return st;
  }

  function kopie(st) {
    return Object.assign({}, st, { zeilen: st.zeilen.map(function (z) { return z.slice(); }) });
  }

  // Zielrichtung: Winkel von der Waagerechten, 90° ist gerade nach oben.
  function begrenzen(winkel) { return Math.max(MINWINKEL, Math.min(Math.PI - MINWINKEL, winkel)); }

  // Freie Zelle, die der Stelle am nächsten liegt und an der die Blase Halt hat (oben oder neben einer Blase).
  function zelleBei(st, x, y) {
    let beste = null, weit = Infinity;
    for (let z = 0; z <= st.zeilen.length; z++) {
      for (let s = 0; s < laenge(st, z); s++) {
        if (farbeBei(st, z, s) != null) continue;
        if (z > 0 && !nachbarn(st, z, s).some(function (n) { return farbeBei(st, n[0], n[1]) != null; })) continue;
        const m = mitte(st, z, s);
        const a = (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y);
        if (a < weit) { weit = a; beste = { z: z, s: s }; }
      }
    }
    return beste;
  }

  // Flugbahn bis zum Anstoßen. pfad: Start, jeder Abprall, Ende.
  function flug(st, winkel) {
    const w = begrenzen(winkel);
    let x = START.x, y = START.y, dx = Math.cos(w) * SCHRITT;
    const dy = -Math.sin(w) * SCHRITT;
    const pfad = [{ x: x, y: y }];
    const orte = blasen(st).map(function (b) { return mitte(st, b.z, b.s); });
    for (let i = 0; i < 20000; i++) {
      x += dx; y += dy;
      if (x < 1) { x = 2 - x; dx = -dx; pfad.push({ x: 1, y: y, prall: true }); }
      else if (x > BREITE - 1) { x = 2 * (BREITE - 1) - x; dx = -dx; pfad.push({ x: BREITE - 1, y: y, prall: true }); }
      if (y <= 1) { y = 1; break; }
      let an = false;
      for (let k = 0; k < orte.length; k++) {
        const a = orte[k].x - x, b = orte[k].y - y;
        if (a * a + b * b < TREFFER * TREFFER) { an = true; break; }
      }
      if (an) break;
    }
    pfad.push({ x: x, y: y });
    return { pfad: pfad, zelle: zelleBei(st, x, y) };
  }

  function gruppe(st, z, s) {
    const f = farbeBei(st, z, s), offen = [[z, s]], gesehen = {};
    gesehen[z + ',' + s] = true;
    for (let i = 0; i < offen.length; i++) {
      nachbarn(st, offen[i][0], offen[i][1]).forEach(function (n) {
        const k = n[0] + ',' + n[1];
        if (!gesehen[k] && farbeBei(st, n[0], n[1]) === f) { gesehen[k] = true; offen.push(n); }
      });
    }
    return offen;
  }

  // Alle Blasen, die nicht (auch nicht über andere) an der obersten Reihe hängen.
  function lose(st) {
    const fest = {}, offen = [];
    (st.zeilen[0] || []).forEach(function (f, s) { if (f != null) { fest['0,' + s] = true; offen.push([0, s]); } });
    for (let i = 0; i < offen.length; i++) {
      nachbarn(st, offen[i][0], offen[i][1]).forEach(function (n) {
        const k = n[0] + ',' + n[1];
        if (!fest[k] && farbeBei(st, n[0], n[1]) != null) { fest[k] = true; offen.push(n); }
      });
    }
    return blasen(st).filter(function (b) { return !fest[b.z + ',' + b.s]; });
  }

  function kuerzen(st) {
    while (st.zeilen.length && st.zeilen[st.zeilen.length - 1].every(function (f) { return f == null; })) st.zeilen.pop();
  }

  function entfernen(st, z, s) {
    const m = mitte(st, z, s), f = st.zeilen[z][s];
    st.zeilen[z][s] = null;
    return { x: m.x, y: m.y, f: f };
  }

  // Die geschossene Blase in die Zelle setzen und alles auswerten.
  function setzen(st, zelle) {
    const erg = { zelle: zelle, geplatzt: [], gefallen: [], neueReihe: false };
    if (st.ende) return erg;
    const z = zelle.z, s = zelle.s;
    while (st.zeilen.length <= z) st.zeilen.push(new Array(laenge(st, st.zeilen.length)).fill(null));
    st.zeilen[z][s] = st.aktuell;

    const g = gruppe(st, z, s);
    if (g.length >= 3) {
      g.forEach(function (n) { erg.geplatzt.push(entfernen(st, n[0], n[1])); });
      lose(st).forEach(function (b) { erg.gefallen.push(entfernen(st, b.z, b.s)); });
      st.punkte += 10 * erg.geplatzt.length + 20 * erg.gefallen.length;
    } else {
      st.fehl++;
    }
    kuerzen(st);

    if (!st.zeilen.length) {
      st.ende = 'gewonnen';
      st.punkte += 500;
      return erg;
    }
    if (st.zeilen.length > MAXREIHEN) { st.ende = 'verloren'; return erg; }
    if (st.fehl >= st.stufe.fehler) {
      st.fehl = 0;
      st.versatz ^= 1;                       // die alten Reihen behalten so ihre Einrückung
      st.zeilen.unshift([]);
      st.zeilen[0] = neueZeile(st, 0, farbenImFeld(st));
      erg.neueReihe = true;
    }
    if (st.zeilen.length > MAXREIHEN) { st.ende = 'verloren'; return erg; }

    // Nächste Blasen: nur Farben, die noch im Feld sind.
    const da = farbenImFeld(st);
    st.aktuell = da.indexOf(st.naechste) >= 0 ? st.naechste : ziehen(st, da);
    st.naechste = ziehen(st, da);
    return erg;
  }

  function tauschen(st) {
    const a = st.aktuell;
    st.aktuell = st.naechste;
    st.naechste = a;
  }

  const Blasen = {
    SPALTEN: SPALTEN, BREITE: BREITE, HOEHE: HOEHE, LINIE: LINIE, START: START, MAXREIHEN: MAXREIHEN,
    MINWINKEL: MINWINKEL, STUFEN: STUFEN,
    neu: neu, kopie: kopie, begrenzen: begrenzen, flug: flug, setzen: setzen, tauschen: tauschen,
    blasen: blasen, mitte: mitte, laenge: laenge, nachbarn: nachbarn, farbenImFeld: farbenImFeld, lose: lose
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Blasen;
  else wurzel.Blasen = Blasen;
})(this);
