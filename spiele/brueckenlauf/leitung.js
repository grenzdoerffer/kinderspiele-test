// BRÜCKENLAUF, Leitung zwischen zwei iPads. Nutzt verbindung.js (unveränderte Kopie aus spiele/rennen/). Gerät 1 liegt links und führt das Spiel.
//   const l = BL.Leitung.neu({ code(c), verbunden(nr), nachricht(m), unterbrochen(), wieder(), ende(art) });
//   l.einladen();  l.beitreten('1234');  l.senden(m);  l.schliessen();
'use strict';
window.BL.Leitung = {
  neu(r) {
    let zu = false;
    const ende = art => { if (!zu) { zu = true; v.schliessen(); r.ende(art); } };
    const v = Verbindung.neu({
      hoechstens: 2, halten: true,
      beiCode: c => r.code(String(c)),
      beiCodeZu: g => { if (g === 'abgelaufen') ende('code'); },
      beiDazu: () => { v.los(); },
      beiLos: () => r.verbunden(v.nummer()),
      beiNachricht: m => r.nachricht(m),
      beiUnterbrochen: () => r.unterbrochen(),
      beiWieder: () => r.wieder(),
      beiWeg: () => ende('beendet'),
      beiFehler: art => ende(art),
    });
    return { einladen: () => v.einladen(), beitreten: c => v.beitreten(c), senden: m => v.sendenSicher(m), schliessen() { if (!zu) { zu = true; v.schliessen(); } } };
  }
};
