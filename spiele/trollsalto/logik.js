// TROLLSALTO, Regeln: Punkte je Lage, Reihenfolge, Computerspieler. Ohne Bildschirm prüfbar (werkzeuge/trollsalto-pruefen.js).
'use strict';
(function () {
  // Punkte nach gemessener Häufigkeit (seltener = mehr); anteil in Prozent aus der Zählung im Prüfprogramm
  const LAGEN = {
    seite: { name: 'Faulpelz', satz: 'liegt auf der Seite', punkte: 1 },
    bauch: { name: 'Bauchklatscher', satz: 'liegt auf dem Bauch', punkte: 2 },
    ruecken: { name: 'Käfer', satz: 'liegt auf dem Rücken', punkte: 5 },
    lehnt: { name: 'Päuschen', satz: 'lehnt am Rucksack', punkte: 8 },
    stand: { name: 'Trollsalto', satz: 'steht auf den Füßen', punkte: 20 },
    kopf: { name: 'Kopfstand', satz: 'steht auf dem Kopf', punkte: 50 }
  };
  const STUFEN = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }, ZIELE = [50, 100, 200];
  function werten(a, b, kuscheln) {
    if (a === 'seite' && b === 'seite') return { punkte: 0, weg: true, doppelt: false };
    return { punkte: (LAGEN[a].punkte + LAGEN[b].punkte) * (kuscheln ? 2 : 1), weg: false, doppelt: !!kuscheln };
  }
  const neu = (spieler, ziel) => ({ spieler: spieler.map(s => ({ name: s.name, art: s.art, punkte: 0 })), ziel, dran: 0, zug: 0, wuerfe: 0, sieger: -1 });
  const weiter = z => { z.dran = (z.dran + 1) % z.spieler.length; z.zug = 0; z.wuerfe = 0; };
  function wurf(z, a, b, kuscheln) { const w = werten(a, b, kuscheln); z.wuerfe++; if (w.weg) { w.verloren = z.zug; z.zug = 0; } else z.zug += w.punkte; return w; }
  function sichern(z) { if (!z.zug || z.sieger >= 0) return false; const s = z.spieler[z.dran]; s.punkte += z.zug; z.zug = 0; if (s.punkte >= z.ziel) z.sieger = z.dran; else weiter(z); return true; }
  // Computer: true = noch einmal werfen. Er kennt nur, was alle sehen, nie den nächsten Wurf.
  function nochmal(z, zufall) {
    const s = z.spieler[z.dran]; if (!z.zug) return true;
    if (s.punkte + z.zug >= z.ziel) return false;
    if (s.art === 'leicht') return zufall() < (z.zug < 5 ? 0.6 : z.zug < 12 ? 0.35 : 0.2);     // vorsichtig und sprunghaft
    if (s.art === 'mittel') return z.zug < 13;
    const rest = z.ziel - s.punkte, bester = Math.max(...z.spieler.filter(p => p !== s).map(p => p.punkte)), gefahr = z.ziel - bester;
    if (gefahr <= 12) return true;                                                          // der andere gewinnt sonst gleich
    let halt = 24; if (rest - halt < 8) halt = rest; if (gefahr <= 28) halt = Math.max(halt, Math.min(rest, 32));
    return z.zug < halt;
  }
  const L = { LAGEN, STUFEN, ZIELE, werten, neu, wurf, sichern, weiter, nochmal };
  if (typeof module !== 'undefined') module.exports = L; else (window.TS = window.TS || {}).Logik = L;
})();
