// Streckengenerator: setzt aus einem Baukasten bei jeder Nummer eine neue Strecke zusammen.
// Dieselbe Nummer ergibt immer dieselbe Strecke (Verlauf, Hindernisse und Sterne). Ausser der Nummer
// gibt es nichts Zufaelliges. Die Nummer selbst wuerfelt nummerWuerfeln() (nur beim Start eines Rennens).
// Landschaft und Streckenfuehrung sind getrennt: der Generator macht nur die Fuehrung (wo die Strasse langfuehrt)
// und liest die Hindernisregeln aus der gewaehlten Landschaft.
// ALLE Zahlen stehen oben in ZAHLEN und BAUKASTEN. Die Wertebereiche stammen aus der festen Sommerstrecke.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Zufallsstrecke = {

  // ---------------------------------------------------------------------------------------------
  // Zahlen und Regeln
  // ---------------------------------------------------------------------------------------------
  ZAHLEN: {
    nummerVon: 1000,             // Streckennummern: vierstellig
    nummerBis: 9999,
    zusatzBis: 12999,            // 10000 bis hier: Nummern neuer Landschaften (landschaften.js, "bereiche")
    versucheMax: 80,             // so oft wird je Nummer neu gewuerfelt, bis alle Regeln stimmen

    // Laenge: Gesamtzahl der Teilstuecke gegenueber der festen Sommerstrecke
    laengeToleranz: 0.08,        // hoechstens +-8 Prozent
    laengeZielSpanne: 0.05,      // angestrebt wird eine Laenge innerhalb von +-5 Prozent (Puffer zur Toleranz)

    // Reihenfolge und Mischung
    minGeraden: 3,               // mindestens so viele reine Geraden (ohne Start und Ausrollen)
    engAb: 4,                    // ab dieser Kurvenstaerke gilt eine Kurve als eng (Serpentinen liegen darunter)
    maxEngeFolge: 2,             // nicht mehr als so viele enge Kurven hintereinander
    minEngeKurven: 1,            // mindestens so viele enge Kurven (sonst wird die Runde viel schneller als die Sommerstrecke)
    geradeNach: 0.45,            // Wahrscheinlichkeit fuer eine Gerade nach einem Streckenstueck mit Kurve oder Huegel
    maxHoehe: 54,                // kein Anstieg oder Gefaelle (und keine Hoehe ueber oder unter Null) ueber diesem Wert

    // Ausgleichsabschnitt am Ende, falls die Hoehen nicht genau aufgehen: [Einlauf, Mitte, Auslauf]
    ausgleich: [45, 45, 45],
    ausgleichName: { plus: 'Ausgleich: Anstieg', minus: 'Ausgleich: Abfahrt' },

    // Pruefung gegen die Hindernisregeln der Landschaft
    minErlaubtAnteil: 0.50,      // so viel Anteil der Strecke muss Hindernisse erlauben (Sommerstrecke: 0,58)
    sterneToleranz: 0.10         // Sterne je Runde hoechstens +-10 Prozent vom Wert der Sommerstrecke
  },

  // Festes Streckenstueck am Anfang und am Ende (wie in der Sommerstrecke)
  ANFANG: [38, 60, 38, 0, 0, 'Start gerade'],
  ENDE:   [45, 75, 45, 0, 0, 'Ausrollen zur Zielgeraden'],

  // Baukasten. Jeder Eintrag ist ein Streckenstueck aus einem oder mehreren Abschnitten.
  //   gewicht: wie oft im Verhaeltnis zu den anderen; max: so oft hoechstens je Strecke (0 = unbegrenzt)
  //   Je Abschnitt (teile):
  //     ein, mitte: Bereich [von, bis] der Laenge in Teilstuecken (der Auslauf ist so lang wie der Einlauf)
  //     kurve: Bereich der Staerke (ohne Vorzeichen) oder 0;  seite: 'frei' (links oder rechts gewuerfelt),
  //            'gegen' (andere Seite als der Abschnitt davor), 'wie' (gleiche Seite wie davor)
  //     kurveWahrscheinlichkeit: nur dieser Anteil der Abschnitte bekommt die Kurve (sonst gerade)
  //     hoehe: Bereich der Hoehe (ohne Vorzeichen) oder 0; hoeheZeichen: '+', '-', 'bilanz' (so, dass die Summe nahe 0 bleibt)
  //            oder 'gegen' (Gegenstueck zum Abschnitt davor; gleiche Hoehe)
  //     betragWie: Nummer eines frueheren Abschnitts, dessen Kurvenstaerke uebernommen wird
  //     text: Name im Abschnitt; {seite} wird zu "rechts" oder "links"
  BAUKASTEN: [
    { name: 'gerade', gewicht: 4, max: 0, teile: [
      { ein: [38, 45], mitte: [45, 105], kurve: 0, hoehe: 0, text: 'Gerade' } ] },
    { name: 'sanfte Kurve', gewicht: 4, max: 0, teile: [
      { ein: [45, 60], mitte: [60, 90], kurve: [2, 2.5], seite: 'frei', hoehe: 0, text: 'sanfte Kurve {seite}' } ] },
    { name: 'mittlere Kurve', gewicht: 3, max: 0, teile: [
      { ein: [45, 52], mitte: [60, 68], kurve: [3, 3.5], seite: 'frei', hoehe: 0, text: 'mittlere Kurve {seite}' } ] },
    { name: 'enge Kurve', gewicht: 3, max: 0, teile: [
      { ein: [45, 45], mitte: [60, 68], kurve: [4, 4.5], seite: 'frei', hoehe: 0, text: 'enge Kurve {seite}' } ] },
    { name: 'weite Kurve', gewicht: 2, max: 0, teile: [
      { ein: [60, 68], mitte: [90, 105], kurve: [2, 2.5], seite: 'frei', hoehe: 0, text: 'weite Kurve {seite}' } ] },
    { name: 'S-Kurve', gewicht: 2, max: 2, teile: [
      { ein: [45, 45], mitte: [60, 60], kurve: [3, 3.5], seite: 'frei', hoehe: 0, text: 'S-Kurve {seite}' },
      { ein: [45, 45], mitte: [60, 60], kurve: [3, 3.5], seite: 'gegen', betragWie: 0, hoehe: 0, text: 'S-Kurve {seite}' } ] },
    { name: 'Anstieg oder Abfahrt', gewicht: 4, max: 0, teile: [
      { ein: [45, 52], mitte: [45, 60], kurve: 0, hoehe: [34, 48], hoeheZeichen: 'bilanz', text: 'Steigung' } ] },
    { name: 'Huegel', gewicht: 2, max: 2, teile: [
      { ein: [45, 60], mitte: [45, 68], kurve: 0, hoehe: [34, 54], hoeheZeichen: '+', text: 'Huegel' },
      { ein: [45, 60], mitte: [45, 68], kurve: [2, 2.5], kurveWahrscheinlichkeit: 0.5, seite: 'frei',
        hoehe: [34, 54], hoeheZeichen: 'gegen', text: 'Abfahrt vom Huegel' } ] },
    { name: 'Wellen', gewicht: 2, max: 1, teile: [
      { ein: [27, 27], mitte: [27, 27], kurve: 0, hoehe: [14, 17], hoeheZeichen: '+', text: 'Welle 1' },
      { ein: [27, 27], mitte: [27, 27], kurve: 0, hoehe: [14, 17], hoeheZeichen: 'gegen', text: 'Welle 2' },
      { ein: [27, 27], mitte: [27, 27], kurve: 0, hoehe: [14, 17], hoeheZeichen: '+', text: 'Welle 3' },
      { ein: [27, 27], mitte: [27, 27], kurve: 0, hoehe: [14, 17], hoeheZeichen: 'gegen', text: 'Welle 4' } ] },
    { name: 'Serpentinen', gewicht: 2, max: 1, teile: [
      { ein: [38, 38], mitte: [52, 52], kurve: [3, 3.5], seite: 'frei', hoehe: 0, text: 'Serpentine 1' },
      { ein: [38, 38], mitte: [52, 52], kurve: [3, 3.5], seite: 'gegen', hoehe: 0, text: 'Serpentine 2' },
      { ein: [38, 38], mitte: [52, 52], kurve: [3, 3.5], seite: 'gegen', hoehe: 0, text: 'Serpentine 3' },
      { ein: [38, 38], mitte: [52, 52], kurve: [3, 3.5], seite: 'gegen', hoehe: 0, text: 'Serpentine 4' } ] },
    { name: 'Kurve mit Gefaelle', gewicht: 2, max: 2, teile: [
      { ein: [45, 45], mitte: [60, 68], kurve: [4, 4.5], seite: 'frei', hoehe: [14, 18], hoeheZeichen: 'bilanz',
        text: 'enge Kurve {seite} mit Gefaelle' } ] }
  ],

  // ---------------------------------------------------------------------------------------------
  // Nummern und Zufall
  // ---------------------------------------------------------------------------------------------

  // Neue Nummer wuerfeln (nur das Wuerfeln ist zufaellig). "nicht" ist die bisherige Nummer: sie kommt nicht noch einmal.
  nummerWuerfeln: function (nicht) {
    var Z = Rennen.Zufallsstrecke.ZAHLEN, n, k;
    for (k = 0; k < 20; k++) {
      n = Z.nummerVon + Math.floor(Math.random() * (Z.nummerBis - Z.nummerVon + 1));
      if (n !== nicht) return n;
    }
    return n;
  },

  nummerGueltig: function (n) {
    var Z = Rennen.Zufallsstrecke.ZAHLEN, B = Rennen.LandschaftWahl && Rennen.LandschaftWahl.bereiche.bergpass;
    return typeof n === 'number' && n === Math.floor(n) && n >= Z.nummerVon &&
      (n <= Z.nummerBis || (n >= 10000 && n <= Z.zusatzBis) || (!!B && n >= B[0] && n <= B[1]));
  },

  // Aus der Nummer (und einem Zusatz) eine Zahl fuer eine Zufallsfolge machen.
  samen: function (nummer, zusatz) {
    var s = Math.imul(nummer | 0, 2654435761) ^ Math.imul((zusatz | 0) + 0x9E3779B9, 40503);
    s = Math.imul(s ^ (s >>> 15), 2246822519);
    s = Math.imul(s ^ (s >>> 13), 3266489917);
    return (s ^ (s >>> 16)) >>> 0;
  },

  // ---------------------------------------------------------------------------------------------
  // Erzeugen
  // ---------------------------------------------------------------------------------------------

  // Fuehrung (wie Rennen.Daten.sommer) fuer die Nummer. landschaft: z. B. Rennen.Landschaften.sommerwald
  // (liefert die Hindernisregeln fuer die Pruefung). basis: die feste Strecke (Rennen.Daten.sommer).
  erzeuge: function (nummer, landschaft, basis) {
    var Z0 = Rennen.Zufallsstrecke, Z = Z0.ZAHLEN;
    basis = basis || Rennen.Daten.sommer;
    if (landschaft && landschaft.fuehrungFuer) return landschaft.fuehrungFuer(nummer, basis);   // eigene Streckenfuehrung (Bergpass)
    var b = Z0.basisWerte(basis, landschaft);
    var versuch, abschnitte, ergebnis = null, grund = '';
    for (versuch = 0; versuch < Z.versucheMax; versuch++) {
      abschnitte = Z0.entwurf(Z0.samen(nummer, 100 + versuch), b);
      if (!abschnitte) continue;
      ergebnis = Z0.fuehrung(nummer, abschnitte, basis, versuch);
      grund = Z0.passt(ergebnis, landschaft, b);
      if (!grund) return ergebnis;
    }
    // Notfall (kommt bei den Pruefungen nie vor): die feste Strecke, mit den Samen dieser Nummer
    var fest = Z0.fuehrung(nummer, basis.abschnitte.map(function (a) { return a.slice(); }), basis, -1);
    fest.name = 'Notfallstrecke';
    fest.hinweis = grund;
    return fest;
  },

  fuehrung: function (nummer, abschnitte, basis, versuch) {
    var Z0 = Rennen.Zufallsstrecke;
    return {
      name: 'Zufallsstrecke',
      nummer: nummer,
      abschnitte: abschnitte,
      ziellinie: basis.ziellinie,
      randSamen: Z0.samen(nummer, 1),
      inhaltSamen: Z0.samen(nummer, 2),
      versuche: versuch + 1
    };
  },

  // Laenge der Sommerstrecke und Sterne je Runde der Sommerstrecke (einmal gemessen und gemerkt)
  ohneVerkehr: function (regeln) {
    var v = {}, k;
    for (k in regeln.verkehr) v[k] = regeln.verkehr[k];
    v.proRunde = 0;
    var r = {};
    for (k in regeln) r[k] = regeln[k];
    r.verkehr = v;
    r.durchfahrtBequem = null; // nimmt spaeter nur Hindernisse weg; der Verlauf je Nummer bleibt
    r.ohneRampen = true;      // Rampen kommen erst danach und aendern den Verlauf nicht
    return r;
  },

  _basis: null,
  basisWerte: function (basis, landschaft) {
    var Z0 = Rennen.Zufallsstrecke;
    if (Z0._basis && Z0._basis.von === basis && Z0._basis.landschaft === landschaft) return Z0._basis;
    var laenge = Z0.laenge(basis.abschnitte), werte = { von: basis, landschaft: landschaft, laenge: laenge, sterne: 0 };
    if (landschaft && Rennen.Inhalte && Rennen.Strecke) {
      var daten = Rennen.Strecke.zusammen(basis, landschaft);
      var s = Rennen.Strecke.bauen(daten, Rennen.Technik);
      Rennen.Inhalte.setzen(s, daten, Rennen.Zufallsstrecke.ohneVerkehr(Rennen.Schwierigkeit.waehle('mittel')));
      werte.sterne = s.sterne.length;
    }
    Z0._basis = werte;
    return werte;
  },

  laenge: function (abschnitte) {
    var n = 0, i;
    for (i = 0; i < abschnitte.length; i++) n += abschnitte[i][0] + abschnitte[i][1] + abschnitte[i][2];
    return n;
  },

  // Eine Strecke aus dem Baukasten zusammensetzen. Gibt null zurueck, wenn die Regeln nicht aufgehen.
  entwurf: function (samen, b) {
    var Z0 = Rennen.Zufallsstrecke, Z = Z0.ZAHLEN, W = Rennen.Werkzeug;
    var zufall = W.zufallsfolge(samen);
    var BK = Z0.BAUKASTEN;
    var minL = Math.ceil(b.laenge * (1 - Z.laengeToleranz)), maxL = Math.floor(b.laenge * (1 + Z.laengeToleranz));
    var ziel = b.laenge * (1 + (zufall() * 2 - 1) * Z.laengeZielSpanne);
    var res = [Z0.ANFANG.slice()];
    var len = Z0.laenge(res) + Z0.laenge([Z0.ENDE]) + Z.ausgleich[0] + Z.ausgleich[1] + Z.ausgleich[2];   // Platz fuer Ende und Ausgleich
    var hoehe = 0, engFolge = 0, benutzt = {}, letzter = null, versuche = 0;
    var i, e, wahl, teilstuecke;

    function zahl(bereich) {
      if (typeof bereich === 'number') return bereich;
      var v = bereich[0] + zufall() * (bereich[1] - bereich[0]);
      return Math.round(v * 10) / 10;
    }
    function ganz(bereich) { return Math.round(zahl(bereich)); }

    // Baut die Abschnitte eines Eintrags. Gibt null zurueck, wenn eine Regel verletzt wuerde.
    function baue(eintrag) {
      var out = [], h = hoehe, seiteVor = 0, hoeheVor = 0, vorlauf = [], k, t, ein, mitte, kv, ho, seite, z, text, fol = engFolge;
      for (k = 0; k < eintrag.teile.length; k++) {
        t = eintrag.teile[k];
        ein = ganz(t.ein); mitte = ganz(t.mitte);
        kv = 0; seite = 0;
        if (t.kurve && (t.kurveWahrscheinlichkeit === undefined || zufall() < t.kurveWahrscheinlichkeit)) {
          kv = (t.betragWie !== undefined) ? vorlauf[t.betragWie].betrag : zahl(t.kurve);
          if (t.seite === 'gegen') seite = -seiteVor;
          else if (t.seite === 'wie') seite = seiteVor;
          else seite = zufall() < 0.5 ? -1 : 1;
          if (seite === 0) seite = zufall() < 0.5 ? -1 : 1;
        }
        ho = 0;
        if (t.hoehe) {
          if (t.hoeheZeichen === 'gegen') ho = -hoeheVor;
          else {
            var betrag = ganz(t.hoehe), zeichen;
            if (t.hoeheZeichen === '+') zeichen = 1;
            else if (t.hoeheZeichen === '-') zeichen = -1;
            else {                               // 'bilanz': eher dorthin, wo die Summe naeher an 0 kommt
              var pHoch = W.begrenze(0.5 - 0.5 * h / Z.maxHoehe, 0.1, 0.9);
              zeichen = zufall() < pHoch ? 1 : -1;
            }
            // Passt die Hoehe nicht in die Grenzen, geht es in die andere Richtung oder der Eintrag entfaellt
            if (Math.abs(h + zeichen * betrag) > Z.maxHoehe) {
              if (t.hoeheZeichen === 'bilanz' && Math.abs(h - zeichen * betrag) <= Z.maxHoehe) zeichen = -zeichen;
              else return null;
            }
            ho = zeichen * betrag;
          }
          if (Math.abs(ho) > Z.maxHoehe || Math.abs(h + ho) > Z.maxHoehe) return null;
        }
        h += ho;
        text = t.text.replace('{seite}', seite > 0 ? 'rechts' : 'links');
        // Hoehen und Kurve nur mit Vorzeichen ablegen
        out.push([ein, mitte, ein, seite * kv, ho, text]);
        vorlauf.push({ betrag: kv });
        seiteVor = seite || seiteVor; hoeheVor = ho;
        if (kv >= Z.engAb) { fol++; if (fol > Z.maxEngeFolge) return null; } else fol = 0;
      }
      return { abschnitte: out, hoehe: h, engFolge: fol };
    }

    while (len < ziel && versuche < 400) {
      versuche++;
      // Gerade zur Erholung nach Kurven oder Huegeln
      if (letzter && letzter !== 'gerade' && zufall() < Z.geradeNach) wahl = BK[0];
      else {
        // gewichtete Wahl (ohne den gleichen Eintrag zweimal hintereinander, ohne Eintraege ueber ihrem Hoechstwert)
        var summe = 0, kand = [];
        for (i = 0; i < BK.length; i++) {
          e = BK[i];
          if (e.name === letzter && e.name !== 'gerade') continue;
          if (e.max && (benutzt[e.name] || 0) >= e.max) continue;
          if (e.name === 'gerade' && letzter === 'gerade') continue;
          kand.push(e); summe += e.gewicht;
        }
        var r = zufall() * summe;
        wahl = kand[kand.length - 1];
        for (i = 0; i < kand.length; i++) { r -= kand[i].gewicht; if (r <= 0) { wahl = kand[i]; break; } }
      }
      teilstuecke = baue(wahl);
      if (!teilstuecke) continue;
      var zusatz = Z0.laenge(teilstuecke.abschnitte);
      if (len + zusatz > maxL) continue;            // passt nicht mehr hinein
      res = res.concat(teilstuecke.abschnitte);
      len += zusatz;
      hoehe = teilstuecke.hoehe;
      engFolge = teilstuecke.engFolge;
      benutzt[wahl.name] = (benutzt[wahl.name] || 0) + 1;
      letzter = wahl.name;
    }

    // Ausgleich der Hoehen, dann das Ende
    if (hoehe !== 0) {
      res.push([Z.ausgleich[0], Z.ausgleich[1], Z.ausgleich[2], 0, -hoehe, hoehe > 0 ? Z.ausgleichName.minus : Z.ausgleichName.plus]);
    } else len -= Z.ausgleich[0] + Z.ausgleich[1] + Z.ausgleich[2];
    res.push(Z0.ENDE.slice());
    return Z0.regelFehler(res, b) ? null : res;
  },

  // Regeln, die nur vom Verlauf abhaengen. Gibt einen Text mit dem Fehler zurueck oder '' wenn alles stimmt.
  regelFehler: function (abschnitte, b) {
    var Z0 = Rennen.Zufallsstrecke, Z = Z0.ZAHLEN, i, a, summe = 0, hoehe = 0, geraden = 0, fol = 0, enge = 0, n = abschnitte.length;
    var L = Z0.laenge(abschnitte);
    if (L < b.laenge * (1 - Z.laengeToleranz) - 1e-9 || L > b.laenge * (1 + Z.laengeToleranz) + 1e-9)
      return 'Laenge ' + L + ' ausserhalb von +-' + Math.round(Z.laengeToleranz * 100) + ' Prozent von ' + b.laenge;
    if (abschnitte[0][5] !== Z0.ANFANG[5]) return 'erster Abschnitt ist nicht "' + Z0.ANFANG[5] + '"';
    if (abschnitte[n - 1][5] !== Z0.ENDE[5]) return 'letzter Abschnitt ist nicht "' + Z0.ENDE[5] + '"';
    for (i = 0; i < n; i++) {
      a = abschnitte[i];
      summe += a[4];
      hoehe += a[4];
      if (Math.abs(a[4]) > Z.maxHoehe) return 'Hoehe ' + a[4] + ' zu gross in "' + a[5] + '"';
      if (Math.abs(hoehe) > Z.maxHoehe + 1e-9) return 'Gesamthoehe ' + hoehe + ' ueber ' + Z.maxHoehe;
      if (i > 0 && i < n - 1 && a[3] === 0 && a[4] === 0) geraden++;
      if (Math.abs(a[3]) >= Z.engAb) { enge++; fol++; if (fol > Z.maxEngeFolge) return 'mehr als ' + Z.maxEngeFolge + ' enge Kurven hintereinander bei Abschnitt ' + (i + 1); }
      else fol = 0;
    }
    if (summe !== 0) return 'Summe der Hoehen ist ' + summe;
    if (geraden < Z.minGeraden) return 'nur ' + geraden + ' Geraden';
    if (enge < Z.minEngeKurven) return 'nur ' + enge + ' enge Kurven';
    return '';
  },

  // Pruefung mit gebauter Strecke: passen Kurven und Hoehen zu den Hindernisregeln der Landschaft?
  // Gibt '' zurueck, wenn alles stimmt, sonst den Grund.
  passt: function (fuehrung, landschaft, b) {
    var Z0 = Rennen.Zufallsstrecke, Z = Z0.ZAHLEN;
    var f = Z0.regelFehler(fuehrung.abschnitte, b);
    if (f) return f;
    if (!landschaft || !Rennen.Strecke || !Rennen.Inhalte) return '';
    var daten = Rennen.Strecke.zusammen(fuehrung, landschaft);
    var s = Rennen.Strecke.bauen(daten, Rennen.Technik);
    var regeln = Z0.ohneVerkehr(Rennen.Schwierigkeit.waehle('mittel'));       // Verkehr spielt fuer die Pruefung der Strecke keine Rolle (spart Rechenzeit)
    Rennen.Inhalte.setzen(s, daten, regeln);                 // setzt auch s.erlaubt (wo Hindernisse stehen duerfen)
    var k, ja = 0;
    for (k = 0; k < s.erlaubt.length; k++) if (s.erlaubt[k]) ja++;
    if (ja < Z.minErlaubtAnteil * s.erlaubt.length) return 'zu wenig Platz fuer Hindernisse (' + Math.round(100 * ja / s.erlaubt.length) + ' Prozent)';
    if (s.ereignisse.length < regeln.hindernisseProRunde) return 'nur ' + s.ereignisse.length + ' Hindernisse untergebracht';
    if (!Rennen.Inhalte.pruefen(s).ok) return 'Hindernisse nicht befahrbar';
    var vonS = b.sterne * (1 - Z.sterneToleranz), bisS = b.sterne * (1 + Z.sterneToleranz);
    if (b.sterne && (s.sterne.length < vonS || s.sterne.length > bisS)) return s.sterne.length + ' Sterne (erlaubt ' + vonS.toFixed(1) + ' bis ' + bisS.toFixed(1) + ')';
    return '';
  }
};
