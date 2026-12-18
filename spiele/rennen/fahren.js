// Fahrtechnik: Werte der Strassentechnik und das Fahrverhalten (Gas, Bremse, Lenken,
// Fliehkraft in Kurven, Verlangsamung neben der Strasse, Rundenzaehlung).
// Das Fahrverhalten folgt dem Verfahren aus "javascript-racer" von Jake Gordon
// (https://github.com/jakesgordon/javascript-racer, MIT-Lizenz). Der Code ist neu
// geschrieben. Lizenztext: siehe LIZENZEN.md im Hauptordner.
//
// Alle Aenderungen laufen ueber die echte Zeit (Sekunden). Tempo und Fahrverhalten
// haengen deshalb nicht von der Bildrate ab.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

// Feste Werte der Technik. Sie gelten fuer jede Strecke.
Rennen.Technik = (function () {
  var t = {
    segmentLaenge: 200,      // Laenge eines Teilstuecks
    streifenLaenge: 3,       // Teilstuecke je hellem oder dunklem Streifen
    strassenBreite: 2000,    // halbe Strassenbreite
    spuren: 3,
    kameraHoehe: 1000,
    sichtwinkel: 100,        // Grad
    sichtweite: 220,         // Teilstuecke, die gezeichnet werden
    nebelDichte: 3
  };
  t.kameraTiefe = 1 / Math.tan((t.sichtwinkel / 2) * Math.PI / 180);
  t.autoZ = t.kameraHoehe * t.kameraTiefe;    // Abstand des Autos vor der Kamera
  t.hoechstTempo = t.segmentLaenge * 60;      // Einheiten pro Sekunde (60 Teilstuecke je Sekunde)
  t.beschleunigung = t.hoechstTempo / 5;      // in 5 Sekunden auf Hoechsttempo
  t.bremsen = -t.hoechstTempo;                // Bremse: in 1 Sekunde von 100 auf 0
  t.ausrollen = -t.hoechstTempo / 5;          // ohne Gas und Bremse
  t.nebenStrasse = -t.hoechstTempo * 0.6;     // zusaetzliche Bremswirkung neben der Strasse
  t.nebenStrasseMindest = t.hoechstTempo * 0.2; // darunter wird nicht weiter gebremst
  t.lenkTempo = 2.2;       // Seitwaerts pro Sekunde bei Hoechsttempo (1 = halbe Strassenbreite)
  t.lenkWeich = 9;         // wie schnell die Lenkung dem Daumen folgt (je Sekunde)
  t.fliehkraft = 0.3;
  t.strassenRand = 1.05;   // ab hier zaehlt das Auto als neben der Strasse
  t.seitenGrenze = 1.45;   // weiter hinaus kommt das Auto nicht
  return t;
})();

Rennen.Fahren = {

  neu: function (strecke) {
    var T = Rennen.Technik;
    var z = {
      strecke: strecke,
      position: 0,       // Kamera entlang der Strecke
      tempo: 0,
      x: 0,              // -1 bis 1 ist die Strasse
      lenkung: 0,        // geglaettete Lenkung, -1 bis 1
      bremst: false,
      nebenStrasse: false,
      gefahren: 0,       // Weg in Teilstuecken seit Start (fuer Hintergrund und Test)
      himmel: 0, huegel: [], // Verschiebungen der Hintergrundebenen, 0 bis 1
      zeitGesamt: 0,
      runde: 0,          // 0 = noch vor der ersten Ziellinie
      rundenZeit: 0,
      letzteRunde: 0,
      rundeFertig: 0,    // zaehlt hoch, wenn eine Runde beendet wurde (fuer die Anzeige)
      lastRel: null
    };
    var n;
    for (n = 0; n < strecke.daten.horizont.length; n++) z.huegel.push(0);
    return z;
  },

  // dt = echte Zeit seit dem letzten Bild (Sekunden). Wird in kleine Schritte geteilt,
  // damit es bei jeder Bildrate gleich ablaeuft und nie mehr als ein Teilstueck pro Schritt gefahren wird.
  aktualisiere: function (z, eingabe, dt) {
    var anzahl = Math.max(1, Math.ceil(dt * 60 - 0.001));
    var teil = dt / anzahl;
    for (var i = 0; i < anzahl; i++) Rennen.Fahren.schritt(z, eingabe, teil);
  },

  schritt: function (z, eingabe, dt) {
    var T = Rennen.Technik, W = Rennen.Werkzeug;
    var strecke = z.strecke;
    var teil = Rennen.Strecke.finde(strecke, z.position + T.autoZ);
    var tempoAnteil = z.tempo / T.hoechstTempo;
    var dx = dt * T.lenkTempo * tempoAnteil;
    var n;

    // Lenkung: sanft dem Wunsch folgen
    var wunsch = (eingabe.links ? -1 : 0) + (eingabe.rechts ? 1 : 0);
    var weg = wunsch - z.lenkung;
    var maxAenderung = T.lenkWeich * dt;
    z.lenkung += W.begrenze(weg, -maxAenderung, maxAenderung);

    z.x += z.lenkung * dx;
    // Fliehkraft: schiebt in Kurven nach aussen, staerker bei hohem Tempo
    z.x -= dx * tempoAnteil * teil.kurve * T.fliehkraft;

    // Gas und Bremse (Bremse gewinnt)
    z.bremst = !!eingabe.bremse;
    if (eingabe.bremse)
      z.tempo += T.bremsen * dt;
    else if (eingabe.gas)
      z.tempo += T.beschleunigung * dt;
    else
      z.tempo += T.ausrollen * dt;

    // Neben der Strasse: deutlich langsamer
    z.nebenStrasse = (z.x < -T.strassenRand || z.x > T.strassenRand);
    if (z.nebenStrasse && z.tempo > T.nebenStrasseMindest)
      z.tempo += T.nebenStrasse * dt;

    z.x = W.begrenze(z.x, -T.seitenGrenze, T.seitenGrenze);
    z.tempo = W.begrenze(z.tempo, 0, T.hoechstTempo);

    // Vorwaerts fahren
    var weite = z.tempo * dt;
    z.position = W.schleife(z.position, weite, strecke.laenge);
    var teile = weite / T.segmentLaenge;
    z.gefahren += teile;

    // Hintergrund zieht in Kurven mit (nach der Kurve unter dem Auto)
    var h = strecke.daten.horizont;
    z.himmel = W.schleife(z.himmel, strecke.daten.wolkenTempo * teil.kurve * teile, 1);
    for (n = 0; n < h.length; n++)
      z.huegel[n] = W.schleife(z.huegel[n], h[n].tempo * teil.kurve * teile, 1);

    // Zeit und Runden
    z.zeitGesamt += dt;
    var rel = W.schleife(z.position + T.autoZ, -strecke.ziellinie * T.segmentLaenge, strecke.laenge);
    if (z.lastRel !== null && rel < z.lastRel) {
      // Ziellinie ueberfahren
      if (z.runde > 0) {
        z.letzteRunde = z.rundenZeit;
        z.rundeFertig++;
      }
      z.runde++;
      z.rundenZeit = 0;
    } else if (z.runde > 0) {
      z.rundenZeit += dt;
    }
    z.lastRel = rel;
  },

  // Tempoanzeige (wie bei einem Auto, Hoechsttempo = 120)
  tempoAnzeige: function (z) {
    return Math.round(z.tempo / Rennen.Technik.hoechstTempo * 120);
  }
};
