// Alle Werte der Neigungssteuerung (Lenkrad, Kippen) an EINER Stelle.
// Nach dem Test auf dem iPad und dem Handy hier aendern, sonst nirgends.
// Winkel sind in Grad.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.NeigungWerte = {

  // --- Lenken (Geraet drehen wie ein Lenkrad) ---
  lenkVollWinkel: 25,     // so weit drehen = voller Einschlag
  lenkTotWinkel: 2,       // kleiner toter Bereich in der Mitte (links und rechts davon)
  lenkKurve: 1,           // 1 = gleichmaessig; ueber 1 = in der Mitte feiner, aussen kraeftiger
  lenkRichtung: 1,        // auf -1 stellen, falls die Lenkrichtung auf einem Geraet umgekehrt ist

  // --- Kippen (Gas und Bremse) ---
  kippSchwelle: 12,       // so weit kippen, bis Gas (Oberkante weg) oder Bremse (Oberkante heran) greift
  kippRueckkehr: 8,       // erst unter diesem Winkel geht Gas oder Bremse wieder aus (verhindert Flackern)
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
  wartenSekunden: 1.5     // so lange auf erste Werte warten, sonst weiter mit "Tasten"
};
