// Vier Ballons: Regeln, ohne Oberfläche (läuft auch in Node zum Prüfen).
// Die Ballons steigen in ihrer Röhre nach oben. Reihe 0 ist ganz oben, dort hält der erste Ballon an.
(function (wurzel) {
  'use strict';
  // Kennungen nie ändern. warnen: Felder zeigen, mit denen jemand sofort gewinnt; zeit: Sekunden je Zug (0 = ohne)
  const STUFEN = {
    leicht: { name: 'Leicht', text: 'Gefährliche Felder leuchten', spalten: 7, reihen: 6, warnen: true, zeit: 0 },
    mittel: { name: 'Mittel', text: 'Ohne Hilfe', spalten: 7, reihen: 6, warnen: false, zeit: 0 },
    schwer: { name: 'Schwer', text: 'Mehr Röhren, 10 Sekunden je Zug', spalten: 8, reihen: 7, warnen: false, zeit: 10 }
  };
  const RICHTUNGEN = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const andere = s => s === 'rot' ? 'blau' : 'rot';

  function neu(stufe, beginnt) {
    const st = STUFEN[stufe];
    return {
      stufe: stufe, spalten: st.spalten, reihen: st.reihen,
      feld: Array.from({ length: st.spalten }, () => []),   // je Röhre die Ballons von oben nach unten
      dran: beginnt || 'rot', sieger: null, ende: false, linie: [], letzter: null,
      rest: st.zeit, verpasst: 0                            // verpasst: abgelaufene Züge hintereinander
    };
  }
  const an = (z, s, r) => s >= 0 && s < z.spalten && r >= 0 ? z.feld[s][r] : undefined;
  const frei = (z, s) => !z.ende && s >= 0 && s < z.spalten && z.feld[s].length < z.reihen;

  // Alle Felder der Reihen ab vier, zu denen (s, r) für diese Farbe gehört
  function reihen(z, s, r, farbe) {
    const aus = [];
    RICHTUNGEN.forEach(([ds, dr]) => {
      const kette = [[s, r]];
      for (let i = 1; an(z, s + ds * i, r + dr * i) === farbe; i++) kette.push([s + ds * i, r + dr * i]);
      for (let i = 1; an(z, s - ds * i, r - dr * i) === farbe; i++) kette.unshift([s - ds * i, r - dr * i]);
      if (kette.length >= 4) kette.forEach(f => { if (!aus.some(a => a[0] === f[0] && a[1] === f[1])) aus.push(f); });
    });
    return aus;
  }

  function weiterreichen(z) { z.dran = andere(z.dran); z.rest = STUFEN[z.stufe].zeit; }

  // Setzt einen Ballon. Gibt { spalte, reihe, farbe } zurück oder null, wenn die Röhre voll oder das Spiel aus ist.
  function setze(z, s) {
    if (!frei(z, s)) return null;
    const zug = { spalte: s, reihe: z.feld[s].length, farbe: z.dran };
    z.feld[s].push(z.dran);
    z.letzter = zug; z.verpasst = 0;
    z.linie = reihen(z, s, zug.reihe, z.dran);
    if (z.linie.length) { z.sieger = z.dran; z.ende = true; }
    else if (z.feld.every(f => f.length === z.reihen)) z.ende = true;
    else weiterreichen(z);
    return zug;
  }

  // Zeit läuft (nur mit Zeitvorgabe). Gibt true zurück, wenn der Zug verfallen ist.
  function zeit(z, dt) {
    if (z.ende || !STUFEN[z.stufe].zeit) return false;
    z.rest -= dt;
    if (z.rest > 0) return false;
    z.verpasst++; weiterreichen(z);
    return true;
  }

  // Felder, mit denen eine Farbe sofort gewinnen würde: [{ spalte, reihe, farbe }]
  function gefahr(z) {
    const aus = [];
    for (let s = 0; s < z.spalten; s++) if (frei(z, s)) ['rot', 'blau'].forEach(f => {
      if (reihen(z, s, z.feld[s].length, f).length) aus.push({ spalte: s, reihe: z.feld[s].length, farbe: f });
    });
    return aus;
  }

  const alles = { STUFEN: STUFEN, neu: neu, setze: setze, frei: frei, zeit: zeit, gefahr: gefahr, andere: andere };
  if (typeof module !== 'undefined' && module.exports) module.exports = alles;
  else wurzel.Vier = alles;
})(this);
