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
  t.nebenStrasse = -t.hoechstTempo * 4;       // zusaetzliche Bremswirkung neben der Strasse (Gras bremst hart)
  t.nebenStrasseMindest = t.hoechstTempo * 0.1; // darunter wird nicht weiter gebremst
  t.grasBeschleunigung = 0.2; // Anteil der Beschleunigung auf dem Gras
  t.grasNachZeit = 2.5;       // Sekunden nach dem Gras mit schwacher Beschleunigung
  t.grasNachFaktor = 0.35;     // Anteil der Beschleunigung in dieser Zeit
  t.lenkTempo = 2.2;       // Seitwaerts pro Sekunde bei Hoechsttempo (1 = halbe Strassenbreite)
  t.lenkWeich = 9;         // wie schnell die Lenkung dem Daumen folgt (je Sekunde)
  t.fliehkraft = 0.3;      // Vorgabe; im Rennen gilt der Wert aus schwierigkeit.js
  t.lenkMindest = 0.3;     // so viel Lenkwirkung bleibt auch bei kleinem Tempo
  t.autoBreite = 0.21;     // Auto = 21 Prozent der Bildbreite (in halben Strassenbreiten)
  t.autoHalb = 0.105;
  t.autoLaenge = 260;      // Laenge des Autos in Welteinheiten (fuer Zusammenstoesse)
  t.strassenRand = 1.05;   // ab hier zaehlt das Auto als neben der Strasse
  t.seitenGrenze = 1.45;   // weiter hinaus kommt das Auto nicht
  return t;
})();

Rennen.Fahren = {

  // regeln: Werte aus schwierigkeit.js, startWeg: Weg ab Ziellinie (vor dem Start negativ)
  neu: function (strecke, regeln, startWeg, startX) {
    var z = {
      strecke: strecke,
      regeln: regeln,
      zielZ: strecke.ziellinie * strecke.segLaenge,
      weg: startWeg,     // Weg des Autos ab der Ziellinie (ueber alle Runden, nicht zurueckgesetzt)
      position: 0,       // Kamera entlang der Strecke
      tempo: 0,
      x: startX,         // -1 bis 1 ist die Strasse
      lenkung: 0,        // geglaettete Lenkung, -1 bis 1
      stoss: 0,          // seitlicher Schub durch Beruehrung
      bremst: false,
      nebenStrasse: false,
      grasNach: 0,       // Restzeit der schwachen Beschleunigung nach dem Gras
      gefahren: 0,       // Weg in Teilstuecken seit Start (fuer Hintergrund)
      himmel: 0, huegel: [], // Verschiebungen der Hintergrundebenen, 0 bis 1
      zeitGesamt: 0,
      istSpieler: true,
      // Zusammenstoesse
      schleudern: 0, schleudernDauer: 1, drehung: 0, drehRichtung: 1,
      unverwundbar: 0, rutschen: 0, rutschRichtung: 1,
      // Sterne und Turbo
      sterne: 0, sterneGesamt: 0, sterneGeholt: new Uint8Array(strecke.sterne ? strecke.sterne.length : 0),
      turbo: 0, turboAnteil: 0,
      runde: 1
    };
    var n;
    for (n = 0; n < strecke.daten.horizont.length; n++) z.huegel.push(0);
    z.position = Rennen.Werkzeug.schleife(z.zielZ - Rennen.Technik.autoZ, z.weg, strecke.laenge);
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
    var T = Rennen.Technik, W = Rennen.Werkzeug, R = z.regeln;
    var strecke = z.strecke;
    var teil = Rennen.Strecke.finde(strecke, z.position + T.autoZ);
    var hoechst = T.hoechstTempo;
    var grenze = hoechst * (z.turbo > 0 ? R.turbo.faktor : 1);
    var tempoAnteil = z.tempo / hoechst;
    var n;

    // Zeitgeber
    if (z.turbo > 0) z.turbo = Math.max(0, z.turbo - dt);
    z.turboAnteil += ((z.turbo > 0 ? 1 : 0) - z.turboAnteil) * (1 - Math.exp(-7 * dt));
    if (z.schleudern > 0) z.schleudern = Math.max(0, z.schleudern - dt);
    if (z.unverwundbar > 0) z.unverwundbar = Math.max(0, z.unverwundbar - dt);
    if (z.rutschen > 0) z.rutschen = Math.max(0, z.rutschen - dt);

    // Lenkung: sanft dem Wunsch folgen. Beim Schleudern lenkt das Auto nicht, es faehrt von allein geradeaus.
    // Stufenlos (Neigungssteuerung): eingabe.lenkAnalog von -1 bis 1. Sonst Tasten: links, rechts.
    var wunsch = (typeof eingabe.lenkAnalog === 'number') ? W.begrenze(eingabe.lenkAnalog, -1, 1)
                                                         : (eingabe.links ? -1 : 0) + (eingabe.rechts ? 1 : 0);
    var weich = T.lenkWeich;
    if (z.schleudern > 0) { wunsch = 0; weich = 3; }
    else if (z.rutschen > 0) wunsch = wunsch * 0.35 + z.rutschRichtung * 0.8 * (z.rutschen / R.rutschZeit);
    var weg = wunsch - z.lenkung;
    var maxAenderung = weich * dt;
    z.lenkung += W.begrenze(weg, -maxAenderung, maxAenderung);

    var lenkFaktor = Math.max(Math.min(tempoAnteil, 1.1), T.lenkMindest);
    z.x += z.lenkung * dt * T.lenkTempo * lenkFaktor;
    // Fliehkraft: schiebt in Kurven nach aussen, staerker bei hohem Tempo
    var fl = Math.min(tempoAnteil, 1.1);
    z.x -= dt * T.lenkTempo * fl * fl * teil.kurve * R.fliehkraft;
    // Schub durch Beruehrung
    z.x += z.stoss * dt;
    z.stoss *= Math.exp(-5 * dt);

    // Gas und Bremse (Bremse gewinnt). Beim Schleudern rollt das Auto aus.
    z.bremst = !!eingabe.bremse && z.schleudern <= 0;
    if (z.schleudern > 0)
      z.tempo += T.ausrollen * 0.4 * dt;
    else if (eingabe.bremse)
      z.tempo += T.bremsen * dt;
    else if (eingabe.gas)
      z.tempo += T.beschleunigung * (z.turbo > 0 ? 2.4 : 1) * (z.nebenStrasse ? T.grasBeschleunigung : (z.grasNach > 0 ? T.grasNachFaktor : 1)) * dt;
    else
      z.tempo += T.ausrollen * dt;

    // Neben der Strasse: deutlich langsamer
    z.nebenStrasse = (z.x < -T.strassenRand || z.x > T.strassenRand);
    if (z.nebenStrasse) z.grasNach = T.grasNachZeit; else if (z.grasNach > 0) z.grasNach = Math.max(0, z.grasNach - dt);
    if (z.nebenStrasse && z.tempo > T.nebenStrasseMindest)
      z.tempo += T.nebenStrasse * dt;

    z.x = W.begrenze(z.x, -T.seitenGrenze, T.seitenGrenze);
    if (z.tempo > grenze) z.tempo = Math.max(grenze, z.tempo - hoechst * 0.5 * dt);
    z.tempo = W.begrenze(z.tempo, 0, Math.max(grenze, z.tempo));
    if (z.tempo < 0) z.tempo = 0;

    // Drehung beim Schleudern (fuer das Bild)
    if (z.schleudern > 0) {
      var p = 1 - z.schleudern / z.schleudernDauer;
      z.drehung = z.drehRichtung * 2 * Math.PI * (1 - (1 - p) * (1 - p));
    } else z.drehung = 0;

    // Vorwaerts fahren
    var wegschritt = z.tempo * dt;
    z.weg += wegschritt;
    z.position = W.schleife(z.zielZ - T.autoZ, z.weg, strecke.laenge);
    var teile = wegschritt / T.segmentLaenge;
    z.gefahren += teile;

    // Hintergrund zieht in Kurven mit (nach der Kurve unter dem Auto)
    var h = strecke.daten.horizont;
    z.himmel = W.schleife(z.himmel, strecke.daten.wolkenTempo * teil.kurve * teile, 1);
    for (n = 0; n < h.length; n++)
      z.huegel[n] = W.schleife(z.huegel[n], h[n].tempo * teil.kurve * teile, 1);

    z.zeitGesamt += dt;
  },

  // Tempoanzeige (wie bei einem Auto, Hoechsttempo ohne Turbo = 120)
  tempoAnzeige: function (z) {
    return Math.round(z.tempo / Rennen.Technik.hoechstTempo * 120);
  }
};
