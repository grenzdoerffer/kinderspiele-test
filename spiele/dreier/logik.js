// Tic-Tac-Toe: Regeln, ohne Oberfläche (läuft auch in Node zum Prüfen).
// Felder 0 bis 8, zeilenweise von links oben. Sonne und Mond setzen abwechselnd.
(function (wurzel) {
  'use strict';
  // Kennungen nie ändern. hoechstens: so viele Zeichen darf jeder haben, dann verschwindet das älteste (0 = beliebig viele);
  // zeigen: das Zeichen, das als nächstes verschwindet, ist blass; zeit: Sekunden je Zug (0 = ohne)
  const STUFEN = {
    leicht: { name: 'Klassisch', text: 'Leicht. Alle Zeichen bleiben liegen.', hoechstens: 0, zeigen: false, zeit: 0 },
    mittel: { name: 'Nur drei', text: 'Mittel. Beim vierten Zeichen verschwindet dein ältestes.', hoechstens: 3, zeigen: true, zeit: 0 },
    schwer: { name: 'Blitz', text: 'Schwer. Wie „Nur drei“, ohne Hinweis und mit 5 Sekunden je Zug.', hoechstens: 3, zeigen: false, zeit: 5 }
  };
  const LINIEN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const andere = s => s === 'sonne' ? 'mond' : 'sonne';

  function neu(stufe, beginnt) {
    return {
      stufe: stufe, feld: Array(9).fill(null),
      liegt: { sonne: [], mond: [] },                       // Felder je Spieler, das älteste zuerst
      dran: beginnt || 'sonne', sieger: null, ende: false, linie: [],
      rest: STUFEN[stufe].zeit, verpasst: 0                 // verpasst: abgelaufene Züge hintereinander
    };
  }
  const frei = (z, n) => !z.ende && z.feld[n] === null;

  // Das Feld, das beim nächsten Zug dieses Spielers leer wird, oder null
  function geht(z, wer) {
    const m = STUFEN[z.stufe].hoechstens;
    return m && z.liegt[wer].length >= m ? z.liegt[wer][0] : null;
  }
  function weiterreichen(z) { z.dran = andere(z.dran); z.rest = STUFEN[z.stufe].zeit; }

  // Setzt ein Zeichen. Gibt { feld, wer, weg } zurück (weg: geleertes Feld oder null) oder null, wenn es nicht geht.
  function setze(z, n) {
    if (!frei(z, n)) return null;
    const wer = z.dran, weg = geht(z, wer);
    if (weg !== null) { z.liegt[wer].shift(); z.feld[weg] = null; }
    z.feld[n] = wer; z.liegt[wer].push(n); z.verpasst = 0;
    LINIEN.forEach(l => { if (l.every(f => z.feld[f] === wer)) l.forEach(f => { if (!z.linie.includes(f)) z.linie.push(f); }); });
    if (z.linie.length) { z.sieger = wer; z.ende = true; }
    else if (z.feld.every(f => f)) z.ende = true;
    else weiterreichen(z);
    return { feld: n, wer: wer, weg: weg };
  }

  // Zeit läuft (nur mit Zeitvorgabe). Gibt true zurück, wenn der Zug verfallen ist.
  function zeit(z, dt) {
    if (z.ende || !STUFEN[z.stufe].zeit) return false;
    z.rest -= dt;
    if (z.rest > 0) return false;
    z.verpasst++; weiterreichen(z);
    return true;
  }

  const alles = { STUFEN: STUFEN, neu: neu, setze: setze, frei: frei, geht: geht, zeit: zeit, andere: andere };
  if (typeof module !== 'undefined' && module.exports) module.exports = alles;
  else wurzel.Dreier = alles;
})(this);
