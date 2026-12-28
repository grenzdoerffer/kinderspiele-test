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
  // Neben der Strasse bremst es umso staerker, je laenger man dort faehrt: je Sekunde (Start + Zuwachs * Sekunden neben
  // der Strasse) vom Hoechsttempo, hoechstens Hoechstwert. Zurueck auf der Strasse laeuft die gezaehlte Zeit genauso
  // schnell wieder zurueck (sonst koennte man die Bremse durch Hin und Her umgehen).
  t.grasBremseStart = 0.2;
  t.grasBremseZuwachs = 1.0;
  t.grasBremseHoechst = 4.0;
  t.grasZeitHoechst = 1.5;     // mehr Sekunden neben der Strasse werden nicht gezaehlt (sonst braeme nach langem Abstecher jeder Ausrutscher voll)
  t.nebenStrasseMindest = t.hoechstTempo * 0.1; // darunter wird nicht weiter gebremst
  t.grasBeschleunigung = 0.2; // Anteil der Beschleunigung auf dem Gras
  t.grasNachZeit = 2.5;       // hoechstens so viele Sekunden schwache Beschleunigung nach dem Gras
  t.grasNachJeSekunde = 2;    // so viele Sekunden davon je gezaehlter Sekunde neben der Strasse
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
  // Breite und Spurenzahl sind Eigenschaften der Welt (Landschaft mit "strassenBreite" und "spuren"). Alle Fahrzeuge
  // bleiben dabei gleich gross: x zaehlt in halben Strassenbreiten, deshalb wachsen ihre x-Masse auf schmalen Strassen.
  // Eigene Fahrwerte einer Welt (Landschaft mit "fahren", bisher nur der Bergpass): Anteil der Beschleunigung, weiche
  // Lenkung, Bremse (je Sekunde vom Hoechsttempo: von "bremseStart" in "bremseAnlauf" Sekunden auf "bremseVoll").
  // Ohne Angabe gilt das hier. Die Fliehkraft einer Welt setzt inhalte.js in die Regeln (so rechnen auch die Gegner damit).
  // rollen: wie stark das Auto ohne Gas langsamer wird (Anteil von "ausrollen"). Wenig, damit vor scharfen Kurven (>>) nur
  // die Bremse hilft. Mit Tempo und Fliehkraft (schwierigkeit.js) zusammen berechnet: Gas wegnehmen reicht fuer ">", nicht fuer ">>".
  // Die Bremse packt nach und nach zu (wie am Bergpass). warn...: ab wann die Tempoanzeige orange wird (siehe zuSchnell).
  t.fahrenNormal = { beschleunigung: 1, rollen: 0.4, lenkWeich: t.lenkWeich, bremseStart: 0.35, bremseVoll: 0.7, bremseAnlauf: 0.6,
                     warnAb: 1, warnBremse: 0.38, warnWeit: 100 };
  // Hoechsttempo einer Welt in km/h (Landschaft mit "fahren.kmh", sonst 140). 120 km/h sind 60 Teilstuecke je Sekunde.
  // Gas, Bremse und Ausrollen sind Anteile davon, wachsen also mit.
  t.kmh = 140;
  t.tempoSetzen = function (kmh) {
    t.hoechstKmh = kmh;
    t.hoechstTempo = t.segmentLaenge * kmh / 2;
    t.beschleunigung = t.hoechstTempo / 5;
    t.bremsen = -t.hoechstTempo;
    t.ausrollen = -t.hoechstTempo / 5;
    t.nebenStrasseMindest = t.hoechstTempo * 0.1;
  };
  t.tempoSetzen(t.kmh);
  t.normalBreite = t.strassenBreite;
  t.normalSpuren = t.spuren;
  t.breitenFaktor = 1;
  t.weltSetzen = function (daten) {
    t.strassenBreite = daten && daten.strassenBreite || t.normalBreite;
    t.spuren = daten && daten.spuren || t.normalSpuren;
    t.breitenFaktor = t.normalBreite / t.strassenBreite;
    t.tempoSetzen(daten && daten.fahren && daten.fahren.kmh || t.kmh);
    t.autoMassSetzen(t.autoMass);
  };
  // Flache Bildschirme (Handy quer): Autos kleiner zeichnen und die Trefferflaeche gleich mitnehmen. Der Zeichner setzt den
  // Faktor (1 = Normalfall: iPad, PC, alle Pruefprogramme). Fuer das Bauen der Strecken gelten immer die Grundwerte.
  t.autoBreiteBasis = 0.21;
  t.autoHalbBasis = 0.105;
  t.autoLaengeBasis = 260;
  t.autoMass = 1;
  t.autoMassSetzen = function (k) {
    t.autoMass = k;
    t.autoBreite = t.autoBreiteBasis * k * t.breitenFaktor;
    t.autoHalb = t.autoHalbBasis * k * t.breitenFaktor;
    t.autoLaenge = t.autoLaengeBasis * k;
  };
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
      lenkFahrt: 0,      // wie schnell sie sich gerade aendert (nur Welten mit "lenkFeder")
      stoss: 0,          // seitlicher Schub durch Beruehrung
      // Waende (Landschaft mit "wand"): so lange schleift das Auto schon, so lange ist es frei, Funken (Sekunden und Seite)
      wandKontakt: 0, wandFrei: 9, wandNach: 0, funken: 0, funkSeite: 0,
      bremst: false,
      bremsZeit: 0,      // so lange wird schon gebremst (die Bremse packt allmaehlich fester zu)
      nebenStrasse: false,
      grasZeit: 0,       // gezaehlte Sekunden neben der Strasse (bestimmt die Bremswirkung)
      grasNach: 0,       // Restzeit der schwachen Beschleunigung nach dem Gras
      gefahren: 0,       // Weg in Teilstuecken seit Start (fuer Hintergrund)
      richtung: 0,       // gefahrene Drehung im Bogenmass (Welten mit echten Richtungen)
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
    if (Rennen.Rampen) Rennen.Rampen.zustandNeu(z);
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
    var strecke = z.strecke, D = strecke.daten.fahren || T.fahrenNormal;
    var teil = Rennen.Strecke.finde(strecke, z.position + T.autoZ);
    var hoechst = T.hoechstTempo;
    var grenze = hoechst * (z.turbo > 0 ? R.turbo.faktor : 1);
    var tempoAnteil = z.tempo / hoechst;
    var n;
    var hang = Rennen.Fahren.hangFaktor(strecke, z.position + T.autoZ);     // Bergpass: bergauf langsamer
    grenze *= hang;
    var xVorher = z.x;
    var inLuft = !!z.flug, wegVorher = z.weg;     // Sprung (rampen.js): in der Luft wenig lenken, Tempo bleibt
    if (Rennen.Rampen) Rennen.Rampen.zeit(z, dt);
    // Frische Druecke fuer Kunststuecke (steuerung.js) wirken in der Luft; auf der Rampe warten sie (unten)
    var kunstDruecken = function () {
      if (z.kunst) for (n = 0; n < eingabe.kunst.length; n++) Rennen.Kunststuecke.druck(z.kunst, eingabe.kunst[n]);
      eingabe.kunst.length = 0;
    };
    if (inLuft && eingabe.kunst && eingabe.kunst.length) kunstDruecken();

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
    var weich = D.lenkWeich;
    if (z.schleudern > 0) { wunsch = 0; weich = 3; }
    else if (z.rutschen > 0) wunsch = wunsch * 0.35 + z.rutschRichtung * 0.8 * (z.rutschen / R.rutschZeit);
    var weg = wunsch - z.lenkung;
    var maxAenderung = weich * dt;
    if (D.lenkFeder && z.schleudern <= 0 && z.rutschen <= 0) {
      // Weich einlenken und weich zurueck (kein Ruck am Anfang und am Ende), bei jeder Bildrate gleich; Gegenlenken greift schneller
      var fe = D.lenkFeder * (typeof eingabe.lenkAnalog === 'number' || wunsch * z.lenkung < 0 ? 1.35 : 1), sch = (z.lenkFahrt - fe * weg) * dt, ab = Math.exp(-fe * dt);
      z.lenkFahrt = (z.lenkFahrt - fe * sch) * ab;
      z.lenkung = W.begrenze(wunsch + (sch - weg) * ab, -1, 1);
    } else { z.lenkFahrt = 0; z.lenkung += W.begrenze(weg, -maxAenderung, maxAenderung); }

    var lenkFaktor = Math.max(Math.min(tempoAnteil, 1.1), T.lenkMindest);
    z.x += z.lenkung * dt * T.lenkTempo * lenkFaktor * (inLuft ? Rennen.Rampen.LUFT_LENKEN : 1);
    // Fliehkraft: schiebt in Kurven nach aussen, staerker bei hohem Tempo
    var fl = Math.min(tempoAnteil, 1.1);
    if (!inLuft) z.x -= dt * T.lenkTempo * fl * fl * teil.kurve * R.fliehkraft;
    // Schub durch Beruehrung
    z.x += z.stoss * dt;
    z.stoss *= Math.exp(-5 * dt);

    // Gas und Bremse (Bremse gewinnt). Beim Schleudern rollt das Auto aus.
    z.bremst = !!eingabe.bremse && z.schleudern <= 0 && !inLuft;
    var tempoVorher = z.tempo;
    z.bremsZeit = z.bremst ? Math.min(D.bremseAnlauf, z.bremsZeit + dt) : 0;
    if (z.schleudern > 0)
      z.tempo += T.ausrollen * 0.4 * dt;
    else if (eingabe.bremse)
      z.tempo += T.bremsen * (D.bremseStart + (D.bremseVoll - D.bremseStart) * Math.max(0, z.bremsZeit - dt / 2) / D.bremseAnlauf) * dt;
    else if (eingabe.gas)
      z.tempo += T.beschleunigung * D.beschleunigung * (z.turbo > 0 ? 2.4 : 1) * (z.nebenStrasse ? T.grasBeschleunigung : (z.grasNach > 0 ? T.grasNachFaktor : 1)) * (z.wandNach > 0 && z.tempo > hoechst * strecke.daten.wand.nachAb ? strecke.daten.wand.nachFaktor : 1) * dt;
    else
      z.tempo += T.ausrollen * D.rollen * dt;

    // Neben der Strasse: je laenger, desto staerker gebremst. In der Luft zaehlt keine Zeit.
    z.nebenStrasse = !inLuft && (z.x < -T.strassenRand || z.x > T.strassenRand);
    if (z.nebenStrasse) {
      z.grasZeit = Math.min(T.grasZeitHoechst, z.grasZeit + dt);
      z.grasNach = Math.max(z.grasNach, Math.min(T.grasNachZeit, T.grasNachJeSekunde * z.grasZeit));
      // Mitte des Rechenschritts: so kommt bei jeder Schrittlaenge dasselbe heraus
      var bremse = Math.min(T.grasBremseHoechst, T.grasBremseStart + T.grasBremseZuwachs * (z.grasZeit - dt / 2));
      if (z.tempo > T.nebenStrasseMindest)
        z.tempo = Math.max(T.nebenStrasseMindest, z.tempo - hoechst * bremse * dt);
    } else {
      z.grasZeit = Math.max(0, z.grasZeit - dt);
      if (z.grasNach > 0) z.grasNach = Math.max(0, z.grasNach - dt);
    }

    z.x = W.begrenze(z.x, -T.seitenGrenze, T.seitenGrenze);
    if (strecke.daten.wand) Rennen.Fahren.wand(z, strecke.daten.wand, xVorher, dt);
    if (z.tempo > grenze) z.tempo = Math.max(grenze, z.tempo - hoechst * 0.5 * dt);
    z.tempo = W.begrenze(z.tempo, 0, Math.max(grenze, z.tempo));
    if (z.tempo < 0) z.tempo = 0;

    // In der Luft wirken weder Gas noch Bremse noch Gras
    if (inLuft) { z.tempo = tempoVorher; z.grasNach = 0; }

    // Drehung beim Schleudern (fuer das Bild)
    if (z.schleudern > 0) {
      var p = 1 - z.schleudern / z.schleudernDauer;
      z.drehung = z.drehRichtung * 2 * Math.PI * (1 - (1 - p) * (1 - p));
    } else z.drehung = 0;

    // Vorwaerts fahren
    var wegschritt = z.tempo * dt;
    z.weg += wegschritt;
    if (Rennen.Rampen) { Rennen.Rampen.nachFahrt(z, wegVorher, dt); Rennen.Rampen.sterneSenken(z, dt); }
    if (!inLuft && eingabe.kunst && eingabe.kunst.length) {
      if (z.flug) kunstDruecken();                                        // Absprung: das Kunststueck beginnt jetzt
      else if (!(Rennen.Rampen && Rennen.Rampen.bereit(z))) eingabe.kunst.length = 0;    // kein Sprung: verfaellt
    }
    z.position = W.schleife(z.zielZ - T.autoZ, z.weg, strecke.laenge);
    var teile = wegschritt / T.segmentLaenge;
    z.gefahren += teile;

    // Hintergrund zieht in Kurven mit (nach der Kurve unter dem Auto)
    if (strecke.daten.hang) z.richtung += teil.kurve / strecke.daten.hang.dreh * teile;     // fuer Panorama und Tal
    var h = strecke.daten.horizont;
    z.himmel = W.schleife(z.himmel, strecke.daten.wolkenTempo * teil.kurve * teile, 1);
    for (n = 0; n < h.length; n++)
      z.huegel[n] = W.schleife(z.huegel[n], h[n].tempo * teil.kurve * teile * (teil.berg ? Rennen.Tempelberg.DREHUNG : 1), 1);

    z.zeitGesamt += dt;
  },

  // Hoechsttempo-Faktor durch die Steigung (Landschaft mit "hang"), sonst 1
  hangFaktor: function (strecke, z) {
    var st = strecke.steigung;
    if (!st) return 1;
    var H = strecke.daten.hang, i = Math.floor(z / strecke.segLaenge) % st.length;
    return 1 - H.tempo * st[i < 0 ? i + st.length : i] / H.steigung;
  },

  // Wand direkt neben der Fahrbahn: das Auto kommt nie hindurch. Beim Aufprall ein Tempoverlust, der mit der Querfahrt
  // waechst (flach wenig, steil viel), und ein leichtes Abprallen zur Strasse. Wer weiter anliegt, wird laufend gebremst,
  // aber nie unter das Mindesttempo (kein Haengenbleiben).
  wand: function (z, D, xVorher, dt) {
    var T = Rennen.Technik, hoechst = T.hoechstTempo;
    var grenze = D.abstand - T.autoHalb;
    if (z.funken > 0) z.funken = Math.max(0, z.funken - dt);
    if (z.wandNach > 0) z.wandNach = Math.max(0, z.wandNach - dt);      // nach der Beruehrung zieht der Wagen kurz schwaecher
    var mindest = hoechst * D.mindestTempo;
    function schleift(bremse) { if (z.tempo > mindest) z.tempo = Math.max(mindest, z.tempo - hoechst * bremse * dt); }
    if (Math.abs(z.x) < grenze) {
      // kurze Luecken beim Abprallen zaehlen noch als Schleifen, sonst bremste eine Wand in der Kehre kaum
      z.wandFrei += dt;
      if (z.wandFrei < D.schleifenLuecke) schleift(D.schleifen * (z.wandKontakt / D.schleifenAnlauf));
      else z.wandKontakt = Math.max(0, z.wandKontakt - 2 * dt);
      return;
    }
    var seite = z.x > 0 ? 1 : -1;
    var quer = Math.max(0, (z.x - xVorher) * seite / dt);   // so schnell geht es in die Wand hinein
    z.x = seite * grenze;
    if (z.tempo > 0) { z.funken = 0.25; z.funkSeite = seite; }
    if (z.wandKontakt === 0 && z.wandFrei > 0.2) {
      var verlust = Math.min(D.stossMax, D.stossGrund + D.stossJe * Math.max(0, quer - D.stossAb));
      z.tempo *= 1 - verlust;
      z.stoss = -seite * Math.min(D.abprallMax, D.abprall + D.abprallJe * quer);
      z.wandStoesse = (z.wandStoesse || 0) + 1;
    } else if (z.stoss * seite > 0) z.stoss = 0;
    z.wandFrei = 0;
    z.wandNach = D.nachZeit;
    z.wandKontakt = Math.min(D.schleifenAnlauf, z.wandKontakt + dt);
    var bremse = D.schleifen * (z.wandKontakt / D.schleifenAnlauf) + D.schleifenDruck * Math.min(3, quer);
    schleift(bremse);
  },

  // Zu schnell fuer die naechste scharfe Kurve? (Die Tempoanzeige wird dann orange.)
  // Wahr, sobald es Zeit zum Bremsen ist, und solange man in der Kurve schneller ist, als die Lenkung halten kann.
  zuSchnell: function (z) {
    var S = z.strecke, D = S.daten.fahren || Rennen.Technik.fahrenNormal, h = Rennen.Technik.hoechstTempo, N = S.teile.length, L = S.segLaenge, n0, k, g;
    if (z.flug) return false;
    n0 = Math.floor(z.position / L + Rennen.Technik.autoZ / L);
    for (k = 0; k <= D.warnWeit; k++) {
      g = D.warnAb / (Math.abs(S.teile[(n0 + k) % N].kurve) * z.regeln.fliehkraft + 1e-6) * h;
      if (g < h && z.tempo * z.tempo > g * g + 2 * D.warnBremse * h * k * L) return true;
    }
    return false;
  },

  // Tempoanzeige in km/h (120 sind 60 Teilstuecke je Sekunde)
  tempoAnzeige: function (z) {
    return Math.round(z.tempo / Rennen.Technik.segmentLaenge * 2);
  }
};
