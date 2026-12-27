// Weitere Strecken der Himmelsbahn. Jede besteht aus Abschnitten (Hindernisfeld, Sprung, Looping, Schraube ...), verbunden durch Bögen.
// In welche Richtung die Bögen gehen, steht in "weg" (gesucht mit pruefung/wege.js, damit sich die Bahn nirgends zu nahe kommt).
(function (w) {
  'use strict';
  // schwere: Anziehung (1 wie sonst), haft: Grip der Fahrbahn, absprung: Rampen für Abkürzungen (gesucht mit pruefung/wege.js)
  const WERTE = {
    wueste: { weg: '++l-r-l+--+-', absprung: [[1814, -1, 0.3]] }, dschungel: { weg: '+r++llll++r-++' }, eis: { weg: '++--rr+-----+', absprung: [[1631, -1, 0.45]], haft: 0.62 }, tiefsee: { weg: '+-+-r+---+--+r+++-', absprung: [[1590, -1, 0.3]], schwere: 0.8 }, vulkan: { weg: '++l-r-l+--+-++l+', absprung: [[1976, 1, 0.15]] },
    stahlwerk: { weg: '+r++llll++r-+', absprung: [[1587, -1, 0.3]] }, kristall: { weg: '+r-rll--l++-++-lrr+-', absprung: [[1130, 1, 0.15], [2937, 1, 0.3]] }, gewitter: { weg: '+r-rll--l++-++-lrr', absprung: [[2144, 1, 0.3]] }, flipper: { weg: '+-+-r+---+--+r', absprung: [[2219, -1, 0.45]] }, weltraum: { weg: '+r-rll--l++-++-lrr+-', absprung: [[2247, 1, 0.15]], schwere: 0.6 }
  };

  function bauen(name, k) {
    const { B, stueck, kurve, gerade, punkt, turbo, stern, reihe, sprung, bruecke, schleife, schraube, looping, dazu, zonen, schnecken, wippe, zielsprung, hier } = k;
    const weg = WERTE[name].weg; let nr = 0;
    // + rechts, - links; r und l ebenso, nur steiler hinab
    let steil = false;
    const seite = () => { const c = weg[nr++ % weg.length]; steil = c === 'r' || c === 'l'; return c === '-' || c === 'l' ? -1 : 1; };
    const bogen = (l, grad, steig) => { const s = seite(); if (k.punkte.length && hier() - k.punkte[k.punkte.length - 1].s > 105) punkt(); reihe(3, l / 5, -0.2, 0.2); kurve(l, grad * s, steig === undefined ? (steil ? -10 : -4) : steig); };
    // ---------- Hindernisfelder: h ist die halbe Bahnbreite ----------
    const weiter = k.stufe === 'schwer' ? 1.22 : k.stufe === 'mittel' ? 1.08 : 1;     // schmale Stufen bekommen im Hindernisfeld mehr Platz
    const feld = (l, breit, tu) => { breit *= weiter; punkt(); gerade(12, breit); tu(breit * B / 2); gerade(l, breit); };
    const pendel = (n, ab, d) => { for (let i = 0; i < n; i++) dazu('pendel', (d || 14) + i * ab, { tempo: 1.55, phase: i * 1.2, weite: 1 }); reihe(n, ab, 0, 0); };
    const quer = (n, ab, r, d) => { for (let i = 0; i < n; i++) dazu('taxi', (d || 14) + i * ab, { tempo: 0.95 + 0.1 * (i % 3), weite: B * 1.5, r: r || 1.5 }); reihe(n, ab, 0.2, -0.2); };
    const geister = (n, ab, d) => { for (let i = 0; i < n; i++) dazu('geist', (d || 14) + i * ab, { tempo: 1.1 + 0.1 * i, weite: B * 0.5, r: 1.2 }); reihe(n, ab, -0.25, 0.25); };
    const pressen = (h, liste) => { liste.forEach((q, i) => dazu('stampf', q[0], { x: q[1] * h, tempo: 1.35, phase: i * 0.7 + (q[1] > 0 ? Math.PI : 0), r: 1.7 })); reihe(5, 16, 0, 0); };
    const dreher = (d, n, t, x) => dazu('dreh', d, { x: x || 0, r: B * 0.42, n: n, tempo: t });
    const rollen = (h, n, ab, d) => { ab *= 1.15; for (let i = 0; i < n; i++) dazu('rolle', (d || 45) + i * ab, { x: [-0.55, 0.5, 0, 0.6, -0.4][i % 5] * h, r: 1.5, l: 90, v: 10, phase: i * 3.7 }); reihe(6, 14, 0.25, -0.25); };
    const schlaege = (h, n, ab, d) => { for (let i = 0; i < n; i++) { dazu('schlag', (d || 14) + i * ab, { x: -0.5 * h, r: 0.4 * h, tempo: 1.35, phase: i * 1.3 }); dazu('schlag', (d || 14) + i * ab, { x: 0.5 * h, r: 0.4 * h, tempo: 1.35, phase: i * 1.3 + Math.PI }); } reihe(n, ab, -0.2, 0.2); };
    const klappen = (h, n, ab, d) => { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; dazu('klappe', (d || 16) + i * ab, { x: s * h, seite: s, lang: h * 0.9, tempo: 1.4, phase: i * 1.4, r: 1 }); } reihe(n, ab, 0.2, -0.2); };
    const bumper = (h, liste) => { liste.forEach(q => dazu('bumper', q[0], { x: q[1] * h, r: 1.25 })); reihe(6, 14, 0.3, -0.3); };
    const steine = (h, n, ab, d) => { for (let i = 0; i < n; i++) dazu('stein', (d || 14) + i * ab, { x: [-0.5, 0.5, -0.05, 0.55, -0.55][i % 5] * h, r: 1.15 }); reihe(n, ab, 0.25, -0.25); };
    const kisten = (n, d) => { for (let i = 0; i < n; i++) dazu('kiste', (d || 8) + i * 6, { x: Math.sin(i * 2.3) * B * 0.55, r: 1 }); };
    const laser = (n, ab) => { for (let i = 0; i < n; i++) { dazu('laser', 16 + i * ab, { von: -1, bis: 0, tempo: 1.5, phase: i * 1.1 }); dazu('laser', 16 + i * ab, { von: 0, bis: 1, tempo: 1.5, phase: i * 1.1 + Math.PI }); } reihe(n, ab, -0.2, 0.2); };
    // ---------- Besondere Bahnstücke ----------
    const wind = (l, kraft, n) => { punkt(); gerade(10, 1.3); for (let i = 0; i < (n || 2); i++) zonen.push({ art: 'wind', s: hier() + i * (l + 12), l: l, kraft: kraft * (i % 2 ? -1 : 1) }); reihe(Math.floor(n * l / 16) || 4, 15, 0.2, -0.2); gerade((n || 2) * (l + 12), 1.3); };
    const baender = (l, n) => { punkt(); gerade(10, 1.4); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, a = hier() + i * (l + 8); zonen.push({ art: 'band', s: a, l: l, von: -1, bis: 0, kraft: s }, { art: 'band', s: a, l: l, von: 0, bis: 1, kraft: -s }); reiheAuf(i * (l + 8), l, s); } gerade(n * (l + 8), 1.4); };
    const reiheAuf = (d, l, s) => { for (let q = 6; q < l; q += 12) stern(d + q, s < 0 ? 0.33 : -0.33); };
    const wellen = n => { punkt(); gerade(16, 1.15); reihe(n * 3, 15, 0, 0); for (let i = 0; i < n; i++) { stueck(23, { steig: 13, breite: 1.15 }); stueck(23, { steig: -13, breite: 1.15 }); } gerade(24, 1.15); };
    const steilkurve = (l, grad) => { const s = seite(); punkt(); gerade(16, 1.25); turbo(0, 0); gerade(12, 1.25); reihe(6, l / 7, -0.25 * s, 0.25 * s); stueck(l, { kurve: grad * s, quer: 40 * s, steig: -5, breite: 1.25 }); gerade(18); };
    const treppe = n => { punkt(); gerade(24); reihe(n * 2, 22, 0, 0); for (let i = 0; i < n; i++) { stueck(15, { steig: 5, breite: 1.2 }); stueck(13, { steig: -20, luecke: 1, breite: 1.2 }); stueck(26, { steig: 0, breite: 1.3 }); } gerade(14); };
    const schnecke = grad => { const s = seite(); punkt(); stueck(18, { steig: -7 }); reihe(8, 24, 0.2 * s, -0.2 * s); schnecken.push({ von: hier(), bis: hier() + 215 }); stueck(215, { kurve: grad * s, quer: 20, steig: -7, breite: 1.25 }); gerade(22); };
    const kringel = n => { punkt(); gerade(14); turbo(0, 0); gerade(16); reihe(4, 15, 0, 0); for (let i = 0; i < n; i++) { if (i) { gerade(16); turbo(0, 0); gerade(14); } schraube(72, 5.5, i % 2 ? -1 : 1); } gerade(32); };
    const riese = rad => { punkt(); gerade(10); turbo(0, 0); gerade(20); turbo(4, 0); gerade(18); looping(rad, seite() * (B + 7)); gerade(36); };
    const wendel = (grade, breit) => { punkt(); grade.forEach(g => { const s = seite(); reihe(3, 18, 0.2 * s, -0.2 * s); stueck(70, { kurve: g * s, quer: 17 * s, steig: -3, breite: breit || 0.85 }); }); gerade(18); };
    const roehre = (l, tu) => { punkt(); const a = hier(); (tu || (() => { turbo(6, 0); reihe(Math.floor(l / 16), 14, 0.2, -0.2); gerade(l / 2, 1.1); bogen(l / 2, 40, 0); }))(); k.tunnels.push({ von: a, bis: hier() }); };
    const start = grad => { gerade(45); reihe(4, 9, 0, 0.2); bogen(85, grad); };

    const PLAN = {
      // Canyon: Seitenwind, Steppenroller, Felsbögen, lange Wellen
      wueste() {
        start(70); wind(42, 7, 2); bogen(85, 80); punkt(); sprung(25);
        feld(100, 1.45, h => rollen(h, 4, 14)); bogen(90, -95); wellen(4); bogen(80, 85);
        feld(92, 1.4, h => steine(h, 6, 14)); steilkurve(170, 190); punkt(); sprung(27); bogen(75, 60); sprung(24);
        feld(80, 1.4, () => quer(4, 17, 1.4)); bogen(90, 90); schnecke(350); wind(40, -8, 3); bogen(80, 75);
        punkt(); schleife(9.5, 1); bogen(90, 100); feld(104, 1.5, h => { rollen(h, 3, 16); quer(2, 20, 1.4, 60); }); treppe(3); bogen(95, 100);
        punkt(); gerade(20); turbo(0, 0); gerade(16); reihe(6, 14, 0, 0); bruecke(8, 9, 5); bogen(85, 80); wellen(3); punkt(); sprung(28, 20); return 60;
      },
      // Tempel im Dschungel: Wippen und Sprünge durch steinerne Mäuler, dazu Steinkugeln, schwingende Stämme, Klapptore
      dschungel() {
        start(65); feld(84, 1.35, () => pendel(4, 16)); bogen(85, 85); punkt(); wippe(28); bogen(85, 80); punkt(); zielsprung(0.2, 0.65, 0.75);
        feld(104, 1.45, h => rollen(h, 5, 12)); bogen(90, 90); feld(92, 1.4, h => klappen(h, 5, 15)); bogen(80, 75);
        punkt(); wippe(26); wippe(30); bogen(85, 85); punkt(); zielsprung(-0.2, 0.7, 1); punkt(); gerade(18); turbo(0, 0); gerade(16); reihe(5, 14, 0, 0); bruecke(6, 9, 5); bogen(85, 80);
        feld(96, 1.4, h => pressen(h, [[16, -0.5], [30, 0.5], [46, 0], [62, -0.5], [62, 0.5], [78, 0]])); bogen(85, 80); punkt(); zielsprung(0.22, 0.7, 1.1); bogen(80, 75);
        roehre(130); punkt(); gerade(14); turbo(0, 0); wippe(30); bogen(90, 95); feld(96, 1.5, h => { rollen(h, 3, 14, 40); steine(h, 3, 24, 20); }); bogen(85, 85);
        punkt(); zielsprung(-0.25, 0.7, 1); zielsprung(0.25, 0.7, 1.1); bogen(90, 90); feld(100, 1.4, h => { pendel(3, 18); klappen(h, 3, 14, 62); }); bogen(80, 75);
        punkt(); wippe(28); punkt(); zielsprung(0, 0.75, 1.15); return 60;
      },
      // Eisbahn: rutschig, Eiszapfen von oben, Eisblöcke, Schraube durchs Nordlicht
      eis() {
        start(55); feld(96, 1.5, h => steine(h, 6, 15)); bogen(100, 75); feld(94, 1.45, h => pressen(h, [[16, 0], [32, -0.5], [32, 0.5], [50, 0], [66, -0.5], [66, 0.5], [80, 0]])); bogen(95, 80);
        punkt(); sprung(25); kisten(16); gerade(108, 1.5); steilkurve(170, 155); kringel(1); bogen(95, 80);
        feld(90, 1.5, () => { dreher(20, 2, 1.1); dreher(52, 3, -1); reihe(5, 14, 0.4, -0.4); }); wellen(3); bogen(100, 85); schnecke(345); punkt(); schleife(9.5, -1); bogen(95, 85);
        roehre(160); feld(84, 1.45, () => pendel(4, 16)); bogen(95, 90); punkt(); sprung(26); bogen(80, 50); sprung(24);
        feld(104, 1.5, h => { steine(h, 3, 14); pressen(h, [[60, -0.5], [60, 0.5], [78, 0], [92, -0.5], [92, 0.5]]); }); bogen(100, 90); treppe(3); bogen(90, 70); kisten(10); gerade(76, 1.5); punkt(); sprung(27, 20); return 60;
      },
      // Tiefsee: weite, langsame Sprünge, Strömung, Quallen, Haie, Glasröhren
      tiefsee() {
        start(70); roehre(140); feld(88, 1.4, () => geister(5, 15)); bogen(85, 85); punkt(); sprung(32, 18); bogen(80, 70); wind(40, 7, 2); bogen(90, 90);
        feld(96, 1.45, () => quer(5, 16, 1.7)); kringel(1); bogen(90, 80); feld(94, 1.4, h => klappen(h, 5, 15)); punkt(); schleife(10, 1); bogen(85, 85);
        schnecke(-350); feld(92, 1.45, h => schlaege(h, 5, 16)); bogen(90, 90); wellen(4); roehre(170, () => { geister(4, 24, 20); gerade(100, 1.3); bogen(70, 50, 0); }); bogen(85, 80);
        feld(100, 1.45, () => { quer(3, 17, 1.7); geister(3, 14, 62); }); bogen(90, 95); punkt(); sprung(33, 18); bogen(70, 50); sprung(32, 18); wendel([70, 85, 75, 80]);
        feld(90, 1.4, () => pendel(4, 17)); bogen(85, 75); wind(36, -8, 3); punkt(); sprung(34, 18); return 60;
      },
      // Vulkan: Lavafontänen mit Vorwarnung, Felsbrocken, Riesenlooping über dem Krater
      vulkan() {
        start(75); feld(90, 1.45, h => schlaege(h, 5, 16)); bogen(85, 90); punkt(); sprung(26); feld(92, 1.45, h => pressen(h, [[16, -0.5], [30, 0.5], [46, 0], [62, -0.5], [62, 0.5], [78, 0]])); bogen(90, 85);
        treppe(4); bogen(85, 80); feld(104, 1.5, h => rollen(h, 5, 12)); steilkurve(170, 200); riese(12); bogen(90, 90);
        punkt(); gerade(20); turbo(0, 0); gerade(16); reihe(7, 14, 0, 0); bruecke(8, 8, 5.5); bogen(85, 85); feld(84, 1.4, () => pendel(4, 16)); schnecke(350);
        feld(96, 1.5, h => { schlaege(h, 3, 16); rollen(h, 2, 14, 62); }); bogen(90, 95); punkt(); sprung(28, 20); bogen(75, 60); sprung(26); wendel([75, 85, 80]);
        feld(96, 1.45, h => { pressen(h, [[16, 0], [32, -0.5], [32, 0.5]]); schlaege(h, 3, 15, 52); }); bogen(90, 90); punkt(); schleife(9.5, 1); treppe(3); bogen(85, 80); feld(80, 1.45, h => schlaege(h, 4, 17)); punkt(); sprung(29, 21); return 60;
      },
      // Stahlwerk: Förderbänder, Sägen, Pressen, Dampf
      stahlwerk() {
        start(80); baender(34, 3); bogen(85, 85); feld(94, 1.5, h => pressen(h, [[16, -0.5], [28, 0.5], [44, 0], [58, -0.5], [58, 0.5], [74, 0]])); bogen(90, 90); feld(90, 1.45, () => quer(5, 16, 1.5));
        punkt(); schleife(9.5, 1); bogen(85, 80); feld(88, 1.45, h => schlaege(h, 5, 15)); roehre(150); punkt(); sprung(27, 21); bogen(90, 95);
        feld(98, 1.6, () => { dreher(20, 2, 1.2); dreher(52, 2, -1.1); dreher(84, 3, 0.9); reihe(6, 15, 0.45, -0.45); }); bogen(85, 80); schnecke(-350); baender(30, 4); bogen(90, 90);
        feld(96, 1.45, h => klappen(h, 5, 15)); kringel(2); bogen(85, 85); feld(100, 1.5, h => { quer(3, 16, 1.5); pressen(h, [[62, -0.5], [62, 0.5], [78, 0], [92, 0.5]]); }); bogen(90, 85);
        treppe(3); bogen(80, 75); feld(90, 1.45, h => { schlaege(h, 3, 15); quer(2, 16, 1.5, 62); }); bogen(90, 90); kisten(12); gerade(84, 1.4); punkt(); sprung(29, 21); return 60;
      },
      // Kristallhöhle: Kristalle stoßen aus dem Boden, enge Wendelbahn, viele Röhren
      kristall() {
        start(70); wendel([70, 85, 80]); feld(92, 1.45, h => schlaege(h, 5, 16)); bogen(85, 85); kringel(1); feld(92, 1.4, h => steine(h, 6, 14)); bogen(90, 90);
        punkt(); sprung(27, 21); feld(88, 1.4, () => geister(5, 15)); schnecke(350); roehre(160); bogen(85, 80); feld(90, 1.4, () => { laser(4, 19); });
        riese(12); bogen(90, 95); wellen(4); bogen(80, 75); feld(96, 1.45, h => pressen(h, [[16, -0.5], [16, 0.5], [32, 0], [48, -0.5], [48, 0.5], [64, 0], [80, 0.5]])); wendel([80, 85, 75, 85], 0.8);
        feld(96, 1.45, h => { schlaege(h, 3, 15); geister(3, 14, 62); }); bogen(90, 90); schnecke(-345); punkt(); schleife(9, -1); schleife(9.5, 1); bogen(85, 85);
        feld(94, 1.45, h => { steine(h, 3, 14); schlaege(h, 3, 14, 58); }); bogen(80, 80); punkt(); sprung(29, 21); return 60;
      },
      // Gewitter: Blitze, Sturmböen, Windräder, lange Flüge
      gewitter() {
        start(75); wind(40, 9, 3); bogen(85, 90); feld(92, 1.45, h => schlaege(h, 5, 16)); punkt(); sprung(28, 20); bogen(80, 70); sprung(26); steilkurve(170, 210); feld(100, 1.6, () => { dreher(20, 2, 1.1); dreher(52, 2, -1.1); dreher(84, 3, 0.9); reihe(6, 15, 0.45, -0.45); });
        bogen(90, 90); treppe(5); bogen(85, 85); wind(38, -10, 3); kringel(2); bogen(90, 85); schnecke(345); feld(98, 1.45, h => { schlaege(h, 3, 16); pendel(3, 16, 62); });
        bogen(85, 80); riese(12.5); bogen(90, 95); punkt(); gerade(20); turbo(0, 0); gerade(16); reihe(9, 14, 0, 0); bruecke(11, 8, 5.5); bogen(85, 85); wendel([80, 85, 80]);
        wind(34, 10, 4); bogen(90, 90); feld(100, 1.5, h => schlaege(h, 6, 15)); bogen(80, 75); punkt(); sprung(29, 21); bogen(75, 55); sprung(28, 20); punkt(); schleife(9.5, 1); punkt(); sprung(30, 21); return 60;
      },
      // Flipper: Prallpilze, Flipperarme, Kugeln, viele Loopings
      flipper() {
        start(80); feld(94, 1.55, h => bumper(h, [[16, 0], [34, -0.62], [34, 0.62], [52, 0], [70, -0.62], [70, 0.62]])); bogen(85, 90); feld(94, 1.45, h => klappen(h, 5, 16)); punkt(); schleife(9.5, 1); bogen(90, 90);
        feld(104, 1.55, h => rollen(h, 5, 12)); kringel(2); bogen(85, 85); feld(96, 1.6, h => { dreher(18, 2, 1); bumper(h, [[44, -0.62], [44, 0.62], [62, 0], [80, -0.62], [80, 0.62]]); }); bogen(90, 90); punkt(); sprung(28, 21);
        kisten(18); gerade(122, 1.5); steilkurve(170, 150); punkt(); schleife(9, -1); schleife(10, 1); bogen(90, 90); schnecke(-350); feld(100, 1.55, h => { klappen(h, 2, 16); rollen(h, 2, 16, 70); });
        bogen(85, 85); baender(32, 3); riese(12.5); bogen(90, 95); feld(90, 1.45, () => laser(4, 19)); bogen(85, 80); feld(104, 1.55, h => { bumper(h, [[14, -0.62], [14, 0.62], [32, 0]]); klappen(h, 3, 16, 54); });
        bogen(90, 90); kringel(1); bogen(80, 75); feld(96, 1.55, h => { rollen(h, 3, 13, 40); bumper(h, [[88, 0]]); }); punkt(); sprung(30, 21); return 60;
      },
      // Weltraum: geringe Anziehung, riesige Sprünge, Asteroiden, alles zusammen
      weltraum() {
        start(75); punkt(); sprung(48, 18); bogen(85, 85); feld(98, 1.5, () => quer(5, 16, 1.7)); kringel(2); bogen(90, 90); feld(92, 1.45, () => laser(5, 16)); punkt(); sprung(50, 18); bogen(80, 70);
        riese(13); bogen(90, 90); feld(104, 1.5, h => rollen(h, 5, 12)); steilkurve(180, 210); treppe(4); bogen(85, 85); feld(98, 1.6, () => { dreher(20, 2, 1.2); dreher(52, 3, -0.9); dreher(84, 2, 1.2); reihe(6, 15, 0.45, -0.45); });
        schnecke(350); roehre(180); bogen(90, 90); feld(96, 1.45, h => schlaege(h, 5, 16)); punkt(); sprung(50, 18); bogen(75, 60); sprung(48, 18); bogen(90, 95); feld(100, 1.5, () => { laser(3, 17); quer(3, 15, 1.7, 66); });
        wendel([80, 85, 80, 85], 0.8); punkt(); schleife(10, 1); schleife(10, -1); bogen(90, 90); wellen(4); bogen(85, 85); feld(104, 1.5, h => { klappen(h, 3, 14); schlaege(h, 3, 14, 60); }); bogen(80, 75); punkt(); sprung(52, 18); return 70;
      }
    };
    const aus = PLAN[name](); k.fertig(nr); return aus;
  }
  w.Plaene = { WERTE: WERTE, bauen: bauen };
})(typeof window === 'undefined' ? globalThis : window);
