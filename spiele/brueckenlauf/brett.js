// BRÜCKENLAUF, Lage aller Felder auf dem Brett (1752 x 1060). Links und rechts je 820 für ein iPad, dazwischen 112 für die
// beiden Gehäuseränder (rund 21 mm): Dort fließt der Fluss, dort liegt kein Feld. Auch das Malprogramm werkzeuge/brueckenlauf-brett.py liest diese Zahlen.
'use strict';
(function (welt) {
  const B = 1752, H = 1060, HALB = 820, SPALT = 112, RAND = 62, ECKE = 90;
  const felder = {};
  // linke Hälfte: von der Südbrücke im Uhrzeigersinn bis zur Nordbrücke
  const oben = HALB - 50 - RAND - ECKE, seite = H - 2 * RAND - 2 * ECKE, bogen = ECKE * Math.PI / 2, ganz = 2 * oben + 2 * bogen + seite;
  function links(t) {
    if (t < oben) return [HALB - 50 - t, H - RAND];
    t -= oben;
    if (t < bogen) { const a = t / ECKE; return [RAND + ECKE - Math.sin(a) * ECKE, H - RAND - ECKE + Math.cos(a) * ECKE]; }
    t -= bogen;
    if (t < seite) return [RAND, H - RAND - ECKE - t];
    t -= seite;
    if (t < bogen) { const a = t / ECKE; return [RAND + ECKE - Math.cos(a) * ECKE, RAND + ECKE - Math.sin(a) * ECKE]; }
    return [RAND + ECKE + t - bogen, RAND];
  }
  for (let i = 0; i < 27; i++) {
    const p = links(ganz * i / 26);
    felder['r' + i] = p;
    felder['r' + (i + 27)] = [B - p[0], H - p[1]];
  }
  for (let j = 0; j < 7; j++) {
    const x = RAND + (HALB - 50 - RAND) * (j + 1) / 7;
    felder['h' + j] = [x, H / 2]; felder['h' + (13 - j)] = [B - x, H / 2];
  }
  // je Sitz: Lager, Ziel, Würfeltisch, Drehung (oben sitzende Spieler lesen von der anderen Seite)
  const ecke = (l, o) => ({ lager: [l ? 190 : B - 190, o ? 268 : H - 268], ziel: [l ? 336 : B - 336, o ? 176 : H - 176], tisch: [l ? 565 : B - 565, o ? 290 : H - 290], dreh: o ? Math.PI : 0 });
  const plaetze = [ecke(true, false), ecke(true, true), ecke(false, true), ecke(false, false)];
  function platz(mitte, n, k) {               // n Figuren im Kreis
    const a = -Math.PI / 2 + k / n * Math.PI * 2 + (n === 4 ? Math.PI / 4 : 0), r = n === 2 ? 28 : 36;
    return [mitte[0] + Math.cos(a) * r, mitte[1] + Math.sin(a) * r];
  }
  const BL = welt.BL = welt.BL || {};
  BL.Brett = { B, H, HALB, SPALT, felder, plaetze, platz, FARBEN: ['#cf2f2a', '#2468cf', '#ffc21c', '#8a3fb5'], NAMEN: ['Rot', 'Blau', 'Gelb', 'Lila'] };
  if (typeof module !== 'undefined' && typeof require !== 'undefined' && require.main === module) console.log(JSON.stringify(BL.Brett));
})(typeof window !== 'undefined' ? window : globalThis);
