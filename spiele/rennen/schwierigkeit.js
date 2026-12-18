// Alle Werte, die das Rennen leichter oder schwerer machen, an EINER Stelle.
// Jetzt gibt es nur "mittel". Fuer "leicht" und "schwer" kommt spaeter je ein Block
// mit denselben Namen hinzu (Gegner langsamer oder schneller, weniger oder mehr Hindernisse ...).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Schwierigkeit = {

  stufen: {
    mittel: {
      name: 'mittel',

      runden: 2,

      // --- Gegner (7 Stueck) ---
      // Reisetempo als Anteil des Hoechsttempos des Spielers (ohne Turbo), schnellster zuerst.
      gegnerTempo: [0.93, 0.91, 0.895, 0.88, 0.865, 0.85, 0.835],
      gegnerSchwankung: 0.035,       // Tempo schwankt langsam um diesen Anteil auf und ab
      gegnerUebersehen: [0.03, 0.05, 0.07, 0.08, 0.09, 0.10, 0.12],  // Wahrscheinlichkeit, ein Hindernis zu uebersehen
      gegnerSicht: 26,               // so viele Teilstuecke schauen die Gegner voraus
      gegnerKurve: 0.93,             // wie dicht am Grenztempo sie durch Kurven fahren
      // Das Feld zusammenhalten: nur ausserhalb der Sichtweite (220 Teilstuecke) wird das Tempo
      // der Gegner leicht angepasst. Was man sieht, faehrt rein nach den eigenen Werten.
      gummiband: { innen: 230, aussen: 600, bremsen: 0.06, aufholen: 0.05 },

      // --- Strecke ---
      fliehkraft: 0.33,              // Schub nach aussen in Kurven (Grenztempo = 1 / (Kurve * Fliehkraft))
      hindernisseProRunde: 30,       // Ereignisse (einzeln, doppelt, Slalom, Pfuetze) je Runde
      hindernisAbstand: 30,          // mindestens so viele Teilstuecke zwischen zwei Ereignissen
      sterneProRunde: 50,            // etwa so viele Sterne je Runde

      // --- Zusammenstoss ---
      schleuderZeit: 1.0,            // Sekunden Schleudern nach hartem Treffer (Fels, Baumstamm)
      unverwundbarDanach: 1.5,       // Sekunden unverwundbar nach dem Schleudern
      hartTempoRest: 0.35,           // Tempo nach hartem Treffer (Anteil)
      rutschZeit: 0.8,               // Sekunden Rutschen in der Pfuetze
      rutschTempoRest: 0.88,
      autoBremsen: 0.97,             // Auffahren: hinteres Auto faehrt hoechstens so schnell wie das vordere

      // --- Sterne und Turbo ---
      turbo: { sterne: 10, zeit: 3, faktor: 1.28 }
    }
  },

  waehle: function (name) {
    return Rennen.Schwierigkeit.stufen[name || 'mittel'];
  }
};
