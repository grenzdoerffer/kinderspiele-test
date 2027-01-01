// Funktion zum Lesen eines Bestwerts
function bestwertLesen(spielName, stufe) {
  try {
    const schlüssel = "kinderspiele." + spielName + "." + stufe;
    const wert = localStorage.getItem(schlüssel);
    return wert ? parseInt(wert) : 0;
  } catch (e) {
    // Bei Fehlern einfach 0 zurückgeben
    return 0;
  }
}

// Funktion zum Speichern eines Bestwerts
function bestwertSpeichern(spielName, stufe, punkte) {
  try {
    const schlüssel = "kinderspiele." + spielName + "." + stufe;
    const alterWert = bestwertLesen(spielName, stufe);
    if (punkte > alterWert) {
      localStorage.setItem(schlüssel, punkte.toString());
    }
  } catch (e) {
    // Bei Fehlern nichts tun
  }
}