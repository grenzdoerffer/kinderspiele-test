// Blechkrawall: alle Stellwerte und die Roboter. Ein weiterer Roboter ist ein weiterer Eintrag in ROBOTER
// (und eine Zeichnung in bild.js unter demselben "bild"-Namen, später Bilder). Längen in Welteinheiten,
// die Arena ist WERTE.arenaBreite breit, y zeigt nach oben, Zeiten in Sekunden.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  BK.WERTE = {
    schritt: 1 / 120,          // fester Rechenschritt
    arenaBreite: 900,
    schwerkraft: 1800,
    akku: 100,
    absprung: 0.12,            // so kurz nach Schlag oder Tritt wird "hoch" noch zum Sprungangriff (nur Menschen)
    puffer: 0.15,              // so kurz vor dem Ende einer Bewegung gedrückte Knöpfe werden danach ausgeführt
    ueberblenden: 0.06,        // weicher Übergang zwischen zwei Bewegungen
    strecken: 0.06,            // so lang dauert das Ausfahren von Arm oder Bein vor dem Treffer
    aktiv: 0.06,               // so lang kann nach dem Treffermoment noch getroffen werden
    halten: 0.08,              // Arm/Bein bleibt nach dem Treffermoment ausgestreckt
    deckStarre: 0.14,          // gedeckt: kurze Starre
    deckAnteil: 0.18,          // gedeckt verliert man höchstens ein Fünftel
    deckWeite: 40,             // decken geht nur, wenn der Angriff bis auf so viel heranreicht
    reibung: 9,                // wie schnell der Rückstoß ausläuft (je Sekunde)
    folgeAbstand: 55,          // Lücke jenseits der Reichweite des Angreifers
    folgeSchutz: 0.9,          // so lange danach nicht treffbar
    sitzPause: 2.8,            // Verlierer sitzt, dann volle Akkus
    aufstehen: 0.7,
    schlagGehen: 0.7,          // Lauftempo während eines Schlags
    luftLenkung: 1.0,          // Anteil der Lauf-Geschwindigkeit in der Luft
    startAbstand: 300,
    rundenZeit: 60,            // Sekunden je Runde
    siegRunden: 2,             // so viele Runden gewinnen den Kampf
    zaehlen: 1.8,              // "3, 2, 1" vor jeder Runde
    rundenPause: 2.8,          // Jubeln und Sitzen nach einer Runde
    rueckstossAnteil: 0.6,     // gedeckt: so viel vom Rückstoß
    stillAnteil: 0.5,          // gedeckt: so viel vom Stillstand
    uebungAusholen: 1.6,       // Übung: so langsam holt der Gegner beim Decken aus
    funkenVoll: 7              // so viele Treffer oder Deckungen füllen die Funkenleiste (Spezialangriff)
  };

  // Abwehren: Wer auf einen Sprungangriff schnell mit Schlag oder Tritt antwortet, bricht ihn ab, und der Springer
  // fliegt zurück. fenster: so lange nach dem Drücken wirkt es (dazu die halbe Ausholzeit des Roboters, langsame
  // brauchen mehr). ruhe: so lange vorher kein Angriff, sonst würde blindes Hämmern reichen. Nur Menschen wehren so ab.
  BK.KONTER = { fenster: { leicht: 0.36, mittel: 0.32, schwer: 0.23, meister: 0.16, duell: 0.23 }, ruhe: 0.25, weg: 110, hoch: 300, benommen: 0.42 };

  // Der Computer wehrt Sprungangriffe eines Menschen ab: so oft (Anteil je Sprung, einmal entschieden). Auf Leicht nie.
  BK.STUFEN_KONTER = { schwer: 0.45, meister: 0.75 };
  // Tritt aus dem Ducken: bleibt unten, trifft die Beine, wer springt, wird nicht getroffen
  BK.TIEF = { schaden: 0.85 };

  // Arenen: Hintergrundbild (bilder/<bild>.webp) und Gefahr. Reihenfolge = Reihenfolge auf dem Startbild.
  BK.ARENEN = {
    dock:    { name: 'Trockendock', beschreibung: 'Spring über die Welle', bild: 'dock', gefahr: 'welle' },
    schrott: { name: 'Schrottplatz', beschreibung: 'Weg vom Magneten', bild: 'schrott', gefahr: 'magnet' },
    mole:    { name: 'Leuchtturm', beschreibung: 'Bleib weg vom Rand', bild: 'mole', gefahr: 'sturm' }
  };
  // pause: Ruhe bis zur nächsten Warnung (von, bis). warnung: so lange vorher zu sehen. dauer: danach vorbei.
  // schaden: Akku. weg: so weit wird man geschoben. Alles gilt für beide Roboter gleich.
  BK.GEFAHREN = {
    welle:  { pause: [8, 12], warnung: 1.5, dauer: 2.5, tempo: 420, breite: 20, hoehe: 24, schaden: 6, weg: 120, benommen: 0.5, ruf: 'Spring!' },
    magnet: { pause: [8, 12], warnung: 1.9, dauer: 2.6, greifen: 0.3, halten: 1.8, breite: 58, unten: 250, schaden: 6, benommen: 0.45, ruf: 'Weg vom Magneten!' },
    sturm:  { pause: [8, 12], warnung: 2.5, dauer: 1.2, schlag: 0.25, zone: 150, schaden: 6, weg: 170, benommen: 0.5, ruf: 'Weg vom Rand!' }
  };

  // An den Kennungen hängen Siege und Pokale, sie bleiben: mittel, schwer und meister heißen im Spiel Leicht, Mittel und Schwer
  // (BK.WAHLSTUFEN); leicht ist die frühere erste Stufe, nur noch für alte Spielstände und die Prüfprogramme.
  // Stufen des selbst spielenden Gegners (ki.js). reaktion: so alt ist, was er vom Gegenüber sieht (s).
  // gefahr: Anteil der Arena-Gefahren, denen er ausweicht. folge: Schläge nacheinander. autoDeckung: wer stehen bleibt, deckt sich von selbst.
  // Je Roboter, den der Gegner spielt (bo/kralle): deck/weich: Anteil der gesehenen Angriffe, die er deckt /
  // denen er ausweicht. pause: Ruhe nach dem Angriff (s). rueckzug: Anteil, nach dem er zurückweicht.
  // strafe: nutzt Fehlschläge aus. naehe: bevorzugter Abstand als Anteil der eigenen Reichweite.
  // lust: Sprünge. Abgestimmt mit werkzeuge/blechkrawall-kaempfe.js; nach Änderungen Prüfprogramm laufen lassen.
  BK.STUFEN = {
    leicht: {
      name: 'Übungsstufe', spezial: { warte: [5, 10], abwehr: 0.1 }, spezialPlus: 0.35, gefahr: 0.35, reaktion: 0.70, folge: [1, 1], autoDeckung: true,
      bo: { pause: [2.3, 2.5], deck: 0.03, weich: 0.04, rueckzug: 0.6, strafe: 0.07, naehe: 0.75, lust: 0.33 },
      kralle: { pause: [1.9, 2.26], deck: 0, weich: 0, rueckzug: 0.14, strafe: 0.61, naehe: 0.89, lust: 0.07 },
      bimmel: { pause: [2.1, 2.5], deck: 0.02, weich: 0.02, rueckzug: 0.35, strafe: 0.2 },
      kuppel: { pause: [2.1, 2.5], deck: 0.02, weich: 0.02, rueckzug: 0.35, strafe: 0.2 },
      lux: { pause: [2.1, 2.5], deck: 0.02, weich: 0.02, rueckzug: 0.35, strafe: 0.2 },
      nebelhorn: { pause: [2.1, 2.5], deck: 0.02, weich: 0.02, rueckzug: 0.35, strafe: 0.2 }
    },
    mittel: {
      name: 'Leicht', spezial: { warte: [1, 3.5], abwehr: 0.4 }, gefahr: 0.6, reaktion: 0.45, folge: [2, 3], autoDeckung: false,
      bo: { pause: [0.59, 0.79], deck: 0.17, weich: 0.16, rueckzug: 0.46, strafe: 0, naehe: 0.64, lust: 0.76 },
      kralle: { pause: [1.65, 4.3], deck: 0.44, weich: 0, rueckzug: 1, strafe: 0.35, naehe: 0.79, lust: 0.51 },
      bimmel: { pause: [2.3, 4.2], deck: 0.16, weich: 0.08, rueckzug: 0.5, strafe: 0.13 },
      kuppel: { pause: [2.8, 5.0], deck: 0.17, weich: 0.08, rueckzug: 0.5, strafe: 0.14 },
      lux: { pause: [0.9, 1.6], deck: 0.29, weich: 0.08, rueckzug: 0.5, strafe: 0.24 },
      nebelhorn: { pause: [2.4, 4.2], deck: 0.2, weich: 0.08, rueckzug: 0.5, strafe: 0.2 }
    },
    schwer: {
      name: 'Mittel', spezial: { warte: [0.3, 1.5], abwehr: 0.75, klug: true }, gefahr: 0.9, reaktion: 0.28, folge: [2, 3], autoDeckung: false,
      bo: { pause: [0.83, 2.53], deck: 0.6, weich: 0.23, rueckzug: 0.2, strafe: 0.45, naehe: 0.81, lust: 0.06 },
      kralle: { pause: [3.2, 4.6], deck: 0.3, weich: 0.29, rueckzug: 0.22, strafe: 0.3, naehe: 1.09, lust: 0.3 },
      bimmel: { pause: [2.8, 5.3], deck: 0.34, weich: 0.25, rueckzug: 0.25, strafe: 0.34 },
      kuppel: { pause: [2.4, 4.2], deck: 0.3, weich: 0.25, rueckzug: 0.25, strafe: 0.25 },
      lux: { pause: [1.8, 3.4], deck: 0.46, weich: 0.25, rueckzug: 0.25, strafe: 0.46 },
      nebelhorn: { pause: [0.5, 0.9], deck: 0.68, weich: 0.25, rueckzug: 0.25, strafe: 0.75 }
    },
    meister: {
      name: 'Schwer', spezial: { warte: [0.2, 1], abwehr: 0.9, klug: true }, gefahr: 0.95, reaktion: 0.23, folge: [2, 3], autoDeckung: false,
      bo: { pause: [0.8, 2.0], deck: 0.64, weich: 0.2, rueckzug: 0.2, strafe: 0.65, naehe: 0.81, lust: 0.06 },
      kralle: { pause: [1.9, 2.8], deck: 0.48, weich: 0.29, rueckzug: 0.22, strafe: 0.5, naehe: 1.09, lust: 0.3 },
      bimmel: { pause: [1.9, 3.5], deck: 0.45, weich: 0.25, rueckzug: 0.25, strafe: 0.55 },
      kuppel: { pause: [1.7, 3.0], deck: 0.4, weich: 0.25, rueckzug: 0.25, strafe: 0.45 },
      lux: { pause: [1.2, 2.3], deck: 0.55, weich: 0.25, rueckzug: 0.25, strafe: 0.65 },
      nebelhorn: { pause: [0.5, 0.9], deck: 0.7, weich: 0.2, rueckzug: 0.25, strafe: 0.85 }
    }
  };
  BK.WAHLSTUFEN = { mittel: BK.STUFEN.mittel, schwer: BK.STUFEN.schwer, meister: BK.STUFEN.meister };

  // Art zu kämpfen je Roboter, soweit die Stufe nichts anderes sagt (auch für die Prüf-Automaten).
  BK.STIL = {
    bo:     { naehe: 0.84, lust: 0.7, tritt: 0.35 },
    kralle: { naehe: 0.91, lust: 0.05, tritt: 0.45 },
    bimmel: { naehe: 0.85, lust: 0.2, tritt: 0.5 },
    kuppel: { naehe: 0.82, lust: 0.3, tritt: 0.55 },
    lux:    { naehe: 0.95, lust: 0.25, tritt: 0.65 },
    nebelhorn: { naehe: 0.85, lust: 0.02, tritt: 0.4 }
  };

  // Gegner-Arten des früheren Prüfstands (nur noch für die Prüfprogramme). "wartet": Pause zwischen zwei Angriffen (von, bis); "ausholen": Treffermoment
  // mindestens so lang (gut zu sehen).
  BK.GEGNER = {
    still:   { name: 'Steht still' },
    langsam: { name: 'Schlägt langsam', wartet: [2.0, 3.0], ausholen: 0.6 },
    schnell: { name: 'Schlägt schnell', wartet: [1.0, 1.5], ausholen: 0 }
  };

  BK.ROBOTER = {
    bo: {
      name: 'Bo', beschreibung: 'Klein und blitzschnell', bild: 'boje', ton: 1.6,
      hueft: 42, rumpf: 44, kopfAbstand: 26, kopfR: 17, brust: 75, breite: 36,
      oberschenkel: 22, unterschenkel: 22, fuss: 12, beinAbstand: 14, beinDehnung: 1.35,
      oberarm: 22, unterarm: 22, hand: 14, armDehnung: 1.35, hinterArm: 1, schulterX: 8,
      tempo: 237, sprung: 680, schrittweite: 34,
      ducken: { hueft: 14, neigung: 0.15, stauchen: 0.72, kopfAbstand: 14 },
      rumpfR: 33, beinR: 8,
      schlag: { tHit: 0.09, tEnde: 0.24, schaden: 6, reichweite: 100 },
      tritt:  { tHit: 0.115, tEnde: 0.29, schaden: 8, reichweite: 108, hoehe: 36 },
      // Wirkung eines Treffers, den dieser Roboter landet
      spezial: { name: 'Wasserwirbel', art: 'front', tHit: 0.55, tempo: 430, weite: 300, hoehe: 24, nach: 0.25, schaden: 16, wirkung: 'schieben', weg: 150, benommen: 0.5 },
      folgeMax: 3, folgeZeit: 0.9, rueckstoss: 128, still: 0.05, benommen: 0.31,
      wucht: 0, funken: 8, funkenTempo: 190, schrauben: 2, wackeln: 2
    },
    kralle: {
      name: 'Kralle', beschreibung: 'Groß, schwer und stark', bild: 'kran', ton: 0.62,
      hueft: 104, rumpf: 76, kopfAbstand: 24, kopfR: 18, brust: 118, breite: 34,
      oberschenkel: 55, unterschenkel: 55, fuss: 19, beinAbstand: 18, beinDehnung: 1.2,
      oberarm: 60, unterarm: 62, hand: 17, armDehnung: 1.08, hinterArm: 0.62, schulterX: 4,
      tempo: 82, sprung: 470, schrittweite: 62,
      ducken: { hueft: 32, neigung: -0.22, stauchen: 0.46, kopfAbstand: 14 },
      rumpfR: 24, beinR: 9,
      schlag: { tHit: 0.35, tEnde: 0.87, schaden: 12, reichweite: 143 },
      tritt:  { tHit: 0.43, tEnde: 0.95, schaden: 15, reichweite: 196, hoehe: 40 },
      spezial: { name: 'Greifer', art: 'front', tHit: 0.6, tempo: 800, weite: 420, hoehe: 30, duckbar: true, nach: 0.35, schaden: 14, wirkung: 'ziehen', benommen: 0.5 },
      folgeMax: 2, folgeZeit: 1.7, rueckstoss: 380, still: 0.13, benommen: 0.37,
      wucht: 1, funken: 22, funkenTempo: 340, schrauben: 8, wackeln: 9
    },
    // Die vier aus gemalten Teilen (bild 'glieder', Zeichnung in posen.js "glieder"). "mass" = gezeichnete Breiten.
    // panzer: so viel vom Schaden kommt an (unter 1 hält viel aus). deck: Anteil beim Decken (sonst WERTE.deckAnteil).
    // anlauf: aus dem Lauf heraus stärker (zeit = so lange vorher vorwärts gelaufen).
    bimmel: {
      name: 'Bimmel', beschreibung: 'Stark aus dem Anlauf', bild: 'glieder', ton: 1.15,
      hueft: 66, rumpf: 62, kopfAbstand: 32, kopfR: 21, brust: 134, breite: 38,
      oberschenkel: 34, unterschenkel: 34, fuss: 15, beinAbstand: 17, beinDehnung: 1.1,
      oberarm: 35, unterarm: 35, hand: 16, armDehnung: 1.12, hinterArm: 0.92, schulterX: 4,
      tempo: 150, sprung: 560, schrittweite: 46,
      ducken: { hueft: 21, neigung: 0.1, stauchen: 0.62, kopfAbstand: 15 },
      rumpfR: 29, beinR: 9,
      schlag: { tHit: 0.2, tEnde: 0.5, schaden: 7, reichweite: 116 },
      tritt:  { tHit: 0.24, tEnde: 0.58, schaden: 9, reichweite: 128, hoehe: 38 },
      anlauf: { zeit: 0.3, schaden: 1.8, rueckstoss: 1.6 },
      spezial: { name: 'Sturmfahrt', art: 'ramme', tHit: 0.65, tempo: 620, weite: 900, hoehe: 24, nach: 0.35, schaden: 20, wirkung: 'schieben', weg: 200, benommen: 0.55 },
      folgeMax: 2, folgeZeit: 1.2, rueckstoss: 190, still: 0.07, benommen: 0.33,
      wucht: 0, funken: 12, funkenTempo: 250, schrauben: 4, wackeln: 4,
      mass: { rumpfB: 66, rumpfU: 8, kopfB: 50, arm: 17, bein: 20, hand: 42, fuss: 46 },
      auge: { farbe: '#f4e37c', r: 40 }
    },
    kuppel: {
      name: 'Kuppel', beschreibung: 'Deckt am besten', bild: 'glieder', ton: 0.8,
      hueft: 52, rumpf: 60, kopfAbstand: 28, kopfR: 20, brust: 124, breite: 46,
      oberschenkel: 27, unterschenkel: 27, fuss: 17, beinAbstand: 21, beinDehnung: 1.45,
      oberarm: 34, unterarm: 32, hand: 18, armDehnung: 1.3, hinterArm: 0.92, schulterX: 2,
      tempo: 140, sprung: 470, schrittweite: 36,
      ducken: { hueft: 19, neigung: 0.05, stauchen: 0.56, kopfAbstand: 11 },
      rumpfR: 38, beinR: 11,
      schlag: { tHit: 0.2, tEnde: 0.52, schaden: 9, reichweite: 128 },
      tritt:  { tHit: 0.26, tEnde: 0.62, schaden: 12, reichweite: 150, hoehe: 32 },
      zielMin: 100,
      panzer: 0.94, deck: 0.07,
      spezial: { name: 'Druckwelle', art: 'front', tHit: 0.7, tempo: 620, weite: 230, hoehe: 24, nach: 0.3, schaden: 16, wirkung: 'umwerfen', weg: 60, benommen: 0.7 },
      folgeMax: 3, folgeZeit: 1.5, rueckstoss: 240, still: 0.1, benommen: 0.34,
      wucht: 1, funken: 16, funkenTempo: 280, schrauben: 5, wackeln: 6,
      mass: { rumpfB: 98, rumpfU: 10, kopfB: 46, arm: 21, bein: 25, hand: 46, fuss: 52 },
      auge: { farbe: '#5fe0d2', r: 56 }
    },
    lux: {
      name: 'Lux', beschreibung: 'Lange Beine, starke Tritte', bild: 'glieder', ton: 1.35,
      hueft: 112, rumpf: 70, kopfAbstand: 24, kopfR: 19, brust: 130, breite: 26,
      oberschenkel: 58, unterschenkel: 58, fuss: 15, beinAbstand: 15, beinDehnung: 1.1,
      oberarm: 42, unterarm: 42, hand: 13, armDehnung: 1.12, hinterArm: 0.92, schulterX: 5,
      tempo: 200, sprung: 640, schrittweite: 66,
      ducken: { hueft: 36, neigung: -0.12, stauchen: 0.55, kopfAbstand: 16 },
      rumpfR: 18, beinR: 8,
      schlag: { tHit: 0.16, tEnde: 0.44, schaden: 5, reichweite: 118 },
      tritt:  { tHit: 0.22, tEnde: 0.58, schaden: 10, reichweite: 166, hoehe: 46 },
      panzer: 1.25,
      spezial: { name: 'Blendlicht', art: 'blitz', tHit: 0.7, weite: 340, duckbar: true, nach: 0.25, schaden: 8, wirkung: 'blenden', benommen: 1.3 },
      folgeMax: 2, folgeZeit: 1.1, rueckstoss: 190, still: 0.06, benommen: 0.31,
      wucht: 0, funken: 10, funkenTempo: 240, schrauben: 3, wackeln: 3,
      mass: { rumpfB: 38, rumpfU: 8, kopfB: 46, arm: 13, bein: 19, hand: 34, fuss: 40 },
      auge: { farbe: '#ffe6b0', r: 46 }
    },
    nebelhorn: {
      name: 'Nebelhorn', beschreibung: 'Riesig, langsam, bärenstark', bild: 'glieder', ton: 0.5,
      hueft: 84, rumpf: 94, kopfAbstand: 34, kopfR: 25, brust: 172, breite: 52,
      oberschenkel: 44, unterschenkel: 44, fuss: 21, beinAbstand: 24, beinDehnung: 1.1,
      oberarm: 52, unterarm: 50, hand: 22, armDehnung: 1.12, hinterArm: 0.92, schulterX: 0,
      tempo: 78, sprung: 460, schrittweite: 48,
      ducken: { hueft: 27, neigung: 0.14, stauchen: 0.46, kopfAbstand: 8 },
      rumpfR: 42, beinR: 13,
      schlag: { tHit: 0.37, tEnde: 0.86, schaden: 15, reichweite: 150 },
      tritt:  { tHit: 0.45, tEnde: 1.01, schaden: 17, reichweite: 160, hoehe: 42 },
      panzer: 0.75,
      spezial: { name: 'Hornstoß', art: 'front', tHit: 0.9, tempo: 520, weite: 900, hoehe: 24, nach: 0.4, schaden: 16, wirkung: 'rand', benommen: 0.5 },
      folgeMax: 2, folgeZeit: 2.0, rueckstoss: 420, still: 0.15, benommen: 0.4,
      wucht: 1, funken: 26, funkenTempo: 360, schrauben: 9, wackeln: 11,
      mass: { rumpfB: 112, rumpfU: 8, kopfB: 56, arm: 27, bein: 31, hand: 58, fuss: 62 },
      auge: { farbe: '#ffbe45', r: 52 }
    }
  };

  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
