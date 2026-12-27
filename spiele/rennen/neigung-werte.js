// Alle Werte der Neigungssteuerung (Lenkrad, Kippen) an EINER Stelle.
// Nach dem Test auf dem iPad und dem Handy hier aendern, sonst nirgends.
// Winkel sind in Grad.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.NeigungWerte = {

  // --- Empfindlichkeit: drei Stufen, auf dem Startbild waehlbar ---
  // Die Zahlen der gewaehlten Stufe werden unten in lenkVollWinkel, lenkTotWinkel, kippSchwelle und
  // kippRueckkehr uebernommen (setzeStufe). Die Zahlen der Stufen nur HIER aendern.
  //   voll:      so weit drehen = voller Einschlag (Grad)
  //   tot:       kleiner toter Bereich in der Mitte beim Lenken (Grad)
  //   kipp:      so weit kippen, bis Gas oder Bremse greift (Grad)
  //   rueckkehr: erst darunter geht Gas oder Bremse wieder aus (Grad)
  stufe: 'normal',        // Standard
  stufen: {
    ruhig:  { name: 'ruhig',  voll: 20, tot: 1.5, kipp: 11, rueckkehr: 7 },
    normal: { name: 'normal', voll: 14, tot: 1.5, kipp: 8,  rueckkehr: 5 },
    flott:  { name: 'flott',  voll: 9,  tot: 1,   kipp: 6,  rueckkehr: 3.5 }
  },
  stufenReihenfolge: ['ruhig', 'normal', 'flott'],

  // --- Lenken (Geraet drehen wie ein Lenkrad); Winkel kommen aus der Stufe ---
  lenkVollWinkel: 14,     // so weit drehen = voller Einschlag
  lenkTotWinkel: 1.5,     // kleiner toter Bereich in der Mitte (links und rechts davon)
  lenkKurve: 1,           // 1 = gleichmaessig; ueber 1 = in der Mitte feiner, aussen kraeftiger
  lenkRichtung: 1,        // auf -1 stellen, falls die Lenkrichtung auf einem Geraet umgekehrt ist

  // --- Kippen (Gas und Bremse) ---
  kippSchwelle: 8,        // so weit kippen, bis Gas (Oberkante weg) oder Bremse (Oberkante heran) greift
  kippRueckkehr: 5,       // erst unter diesem Winkel geht Gas oder Bremse wieder aus (verhindert Flackern)
  kippRichtung: 1,        // auf -1 stellen, falls Gas und Bremse vertauscht sind

  // --- Glaetten (Zittern weg, aber ohne spuerbare Verzoegerung) ---
  // Je schneller man dreht, desto weniger wird geglaettet.
  glaettenRuhe: 3,        // Grenzfrequenz in Hz bei ruhiger Hand (kleiner = ruhiger, traeger)
  glaettenSchnell: 0.06,  // zusaetzliche Hz je Grad pro Sekunde Drehgeschwindigkeit (groesser = weniger Verzoegerung)

  // --- Haltung ---
  flachAb: 0.30,          // Anteil der Schwerkraft in der Bildschirmebene, ab dem das Lenken voll wirkt
  flachBis: 0.12,         // darunter (Geraet fast flach) lenkt es nicht mehr
  ausrichtenSekunden: 0.8,   // nach App-Wechsel oder Drehen auf die andere Querlage: so lange neu einstellen
  mitteKnopfSekunden: 0.4,   // Knopf "Mitte": so lange ruhig halten, dann gilt die Haltung als Mitte

  // --- Sensorwerte warten ---
  wartenSekunden: 1.5,    // so lange auf erste Werte warten, sonst weiter mit "Tasten"

  // Stufe waehlen: kopiert die vier Winkel der Stufe in die Felder oben. Gibt den Namen zurueck.
  // Unbekannte Namen werden zu 'normal'.
  setzeStufe: function (name) {
    var s = this.stufen[name];
    if (!s) { name = 'normal'; s = this.stufen.normal; }
    this.stufe = name;
    this.lenkVollWinkel = s.voll;
    this.lenkTotWinkel = s.tot;
    this.kippSchwelle = s.kipp;
    this.kippRueckkehr = s.rueckkehr;
    return name;
  }
};

Rennen.NeigungWerte.setzeStufe(Rennen.NeigungWerte.stufe);
