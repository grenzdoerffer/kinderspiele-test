// Baut aus den Streckendaten die Teilstuecke der Strasse (Kurven, Huegel, Randobjekte).
// Das Prinzip (Strasse aus vielen kurzen Teilstuecken mit Kurve und Hoehe) stammt aus
// "javascript-racer" von Jake Gordon (https://github.com/jakesgordon/javascript-racer,
// MIT-Lizenz). Der Code ist neu geschrieben. Lizenztext: siehe LIZENZEN.md im Hauptordner.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Strecke = {

  // daten: z. B. Rennen.Daten.sommer, technik: Rennen.Technik
  bauen: function (daten, technik) {
    var W = Rennen.Werkzeug;
    var laenge = technik.segmentLaenge;
    var teile = [];
    var strecke = { daten: daten, teile: teile, segLaenge: laenge, laenge: 0, ziellinie: 0 };

    function letzteHoehe() {
      return teile.length === 0 ? 0 : teile[teile.length - 1].p2.welt.y;
    }

    function neuesTeil(kurve, hoehe) {
      var n = teile.length;
      var hell = Math.floor(n / technik.streifenLaenge) % 2 === 0;
      teile.push({
        index: n,
        p1: { welt: { y: letzteHoehe(), z: n * laenge }, kamera: {}, schirm: {} },
        p2: { welt: { y: hoehe, z: (n + 1) * laenge }, kamera: {}, schirm: {} },
        kurve: kurve,
        hell: hell,
        ziel: false,
        objekte: [],
        // Werte, die beim Zeichnen je Bild gesetzt werden:
        nebel: 1,
        hinten: 0,
        schleife: false
      });
    }

    function strassenabschnitt(ein, mitte, aus, kurve, hoehe) {
      var start = letzteHoehe();
      var ende = start + hoehe * laenge;
      var gesamt = ein + mitte + aus;
      var n;
      for (n = 0; n < ein; n++)
        neuesTeil(W.weichEin(0, kurve, n / ein), W.weichEinAus(start, ende, n / gesamt));
      for (n = 0; n < mitte; n++)
        neuesTeil(kurve, W.weichEinAus(start, ende, (ein + n) / gesamt));
      for (n = 0; n < aus; n++)
        neuesTeil(W.weichEinAus(kurve, 0, n / aus), W.weichEinAus(start, ende, (ein + mitte + n) / gesamt));
    }

    var i;
    for (i = 0; i < daten.abschnitte.length; i++) {
      var a = daten.abschnitte[i];
      strassenabschnitt(a[0], a[1], a[2], a[3], a[4]);
    }
    // Falls die Hoehen nicht aufgehen: sanft zurueck auf Null, damit es keinen Sprung gibt.
    if (Math.abs(letzteHoehe()) > laenge) {
      var rest = -letzteHoehe() / laenge;
      strassenabschnitt(40, 40, 40, 0, rest);
    }
    // Letztes Teilstueck genau auf Null setzen (keine Rundungsreste).
    teile[teile.length - 1].p2.welt.y = 0;

    strecke.laenge = teile.length * laenge;

    // Ziellinie: zwei Teilstuecke
    strecke.ziellinie = (daten.ziellinie % teile.length);
    teile[strecke.ziellinie].ziel = true;
    teile[(strecke.ziellinie + 1) % teile.length].ziel = true;

    Rennen.Strecke.objekteSetzen(strecke, daten);
    return strecke;
  },

  objekteSetzen: function (strecke, daten) {
    var teile = strecke.teile;
    var zufall = Rennen.Werkzeug.zufallsfolge(12345);
    var r, n, s, regel, typ, abstand, seite, seiten;
    for (r = 0; r < daten.rand.length; r++) {
      regel = daten.rand[r];
      typ = daten.objekte[regel.objekt];
      seiten = regel.seiten === 'links' ? [-1] : regel.seiten === 'rechts' ? [1] : [-1, 1];
      for (n = regel.versatz; n < teile.length; n += regel.schritt) {
        for (s = 0; s < seiten.length; s++) {
          seite = seiten[s];
          abstand = regel.abstand[0] + zufall() * (regel.abstand[1] - regel.abstand[0]);
          // kleine Streuung der Position entlang der Strasse, damit es nicht wie ein Zaun wirkt
          var nummer = (n + Math.floor(zufall() * Math.min(3, regel.schritt))) % teile.length;
          teile[nummer].objekte.push({
            name: regel.objekt,
            versatz: seite * (abstand + typ.breite / 2)
          });
        }
      }
    }
  },

  finde: function (strecke, z) {
    return strecke.teile[Math.floor(z / strecke.segLaenge) % strecke.teile.length];
  }
};
