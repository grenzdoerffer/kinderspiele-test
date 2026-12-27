// Alle Szenen. Eine neue Szene braucht: Teile im Katalog (werkzeuge/wimmelbild-katalog.py), erzeugen, ausschneiden und hier einen Block.
// grund = mittlere Farbe des Hintergrunds, wasser = Teile schwimmen (kein Schatten), aufbau setzt die festen Teile, ort liefert Plätze für Dinge.
(function (g) {
  'use strict';
  const S = {};
  S.markt = {
    name: 'Wochenmarkt', leiste: '#e9b48c', grund: [222, 204, 170],
    aufbau(w, ziele) {
      const oben = 490, staende = w.misch(w.art('g').filter(t => t.id.startsWith('stand'))), extra = w.misch(['brunnen', 'karussell', 'wagen', 'baum1', 'baum2', 'baum1', 'baum2']);
      const gross = w.misch(staende.map(t => t.id).concat(extra, w.misch(staende.map(t => t.id)).slice(0, 5)));
      const plaetze = []; [660, 890, 1120, 1350, 1575].forEach((y, z) => { for (let i = 0; i < 6; i++) plaetze.push([200 + i * 400 + (z % 2 ? 110 : -60), y]); });
      let k = 0; for (const [x, y] of w.misch(plaetze)) { if (k >= gross.length) break;
        if (w.versuche(12, () => w.neu(w.teil[gross[k]], x + w.zw(-70, 70), Math.min(w.H - 8, y + w.zw(-30, 30))), 0.45, 1, 14)) k++; }
      const wo = () => [w.zw(30, w.B - 30), w.zw(oben, w.H - 8)];
      const viele = w.art('p').concat(w.art('t')), n = t => ziele.has(t.id) ? 0.75 : 0.6;
      for (const t of w.misch(viele).sort((a, b) => ziele.has(b.id) - ziele.has(a.id))) w.versuche(ziele.has(t.id) ? 600 : 60, () => w.neu(t, ...wo()), n(t), 1, 6);
      for (let i = 0; i < 22; i++) { const t = w.teil[w.aus(['taube', 'taube', 'spatz', 'huhn'])]; w.versuche(20, () => w.neu(t, ...wo()), 0.7, 1, 4); }
      const st = w.liste.filter(o => o.t.art === 'g');
      for (let i = 0; i < 150; i++) { const t = w.aus(w.art('f')); w.versuche(25, () => { if (w.r() < 0.35) return w.neu(t, ...wo()); const s = w.aus(st); return w.neu(t, s.mx + w.zw(-1, 1) * (s.rx + 55), s.tief + w.zw(-50, 45)); }, 0.5, 1, 1); }
    },
    ort(w) { const st = w.liste;
      if (w.r() < 0.3) return [w.zw(30, w.B - 30), w.zw(490, w.H - 8)];
      const s = w.aus(st); return [s.mx + w.zw(-1, 1) * (s.rx + 26), s.tief - w.zw(-14, 46)]; }
  };
  const BODEN = 990;
  S.wasser = {
    name: 'Unterwasser', leiste: '#1b7f9c', wasser: true, grund: [70, 150, 170],
    aufbau(w, ziele) {
      const unten = (t, l, v) => w.versuche(l, () => w.neu(w.teil[t], w.zw(30, w.B - 30), w.zw(BODEN + 40, w.H - 10)), v, 1, 4);
      const frei = (t, n, v, y0, y1) => w.versuche(n, () => { const h = t.h / 1.8; return w.neu(t, w.zw(60, w.B - 60), w.zw((y0 || 20) + h, y1 || BODEN + 60), 1, true); }, v, 1);
      w.misch(['wrack', 'felsbogen', 'burg']).forEach((id, i) => w.versuche(60, () => w.neu(w.teil[id], 420 + i * 780 + w.zw(-90, 90), w.zw(BODEN + 40, BODEN + 170)), 0.5, 1));
      ['wal', 'uboot', 'krake'].forEach(id => frei(w.teil[id], 200, 0.6, 20, 900));
      const pfl = ['koralle1', 'koralle2', 'koralle3', 'koralle4', 'fels1', 'fels2', 'tang1', 'tang2'];
      for (let i = 0; i < 58; i++) unten(pfl[i % 8], 30, 0.5);
      const steht = { taucher3: 1, nixe1: 1, hummer: 1 }, n = t => ziele.has(t.id) ? 0.75 : 0.6;
      for (const t of w.misch(w.art('p').concat(w.art('t'))).sort((a, b) => ziele.has(b.id) - ziele.has(a.id))) for (let i = 0; i < (/qualle/.test(t.id) ? 4 : 1); i++) steht[t.id] ? unten(t.id, 600, n(t)) : frei(t, 500, n(t));
      const fische = w.art('f').filter(t => /^fisch/.test(t.id)), rest = w.art('f').filter(t => !/^fisch/.test(t.id));
      for (let s = 0; s < 30; s++) { const t = fische[s % fische.length], sp = w.r() < 0.5, mx = w.zw(120, w.B - 120), my = w.zw(140, 1150);
        for (let i = 0; i < 9; i++) w.versuche(6, () => { const o = w.neu(t, mx + w.zw(-170, 170), my + w.zw(-95, 95), 1, true); if (o.sp !== sp) { o.sp = sp; } return o; }, 0.6, 1); }
      for (let i = 0; i < 110; i++) unten(w.aus(rest).id, 12, 0.5);
    },
    ort(w, t) {
      if (w.r() < 0.15) return [w.zw(40, w.B - 40), w.zw(110, BODEN), true];
      if (w.r() < 0.3) return [w.zw(30, w.B - 30), w.zw(BODEN + 20, w.H - 8)];
      const s = w.aus(w.liste); if (s.schwimmt) return [s.mx + w.zw(-1, 1) * (s.b / 2 + 15), s.tief + w.zw(-s.h, 20), true];
      return [s.mx + w.zw(-1, 1) * (s.rx + 26), s.tief - w.zw(-14, 46)]; }
  };
  // Bauplan für Szenen am Boden. boeden = Streifen [oben, unten], auf denen etwas stehen darf; reihen = Standlinien der großen Teile;
  // mehr = große Teile, die noch einmal vorkommen; beiwerk = kleine Teile, die mehrfach herumlaufen; see = Teile im Wasser mit [oben, unten].
  const land = o => {
    const flaeche = o.boeden.reduce((a, b) => a + b[1] - b[0], 0), see = o.see || { teile: [], y: [0, 0] };
    const tief = w => { let y = w.r() * flaeche; for (const b of o.boeden) { if (y < b[1] - b[0]) return b[0] + y; y -= b[1] - b[0]; } return o.boeden[0][1]; };
    const halt = (nah, y) => { for (const b of o.boeden) if (nah >= b[0] - 1 && nah <= b[1] + 1) return Math.max(b[0], Math.min(b[1], y)); return y; };
    return { name: o.name, leiste: o.leiste, grund: o.grund,
      aufbau(w, ziele) {
        const nass = new Set(see.teile), gross = w.misch(w.art('g').map(t => t.id).filter(id => !nass.has(id))).concat(w.misch(o.mehr || []));
        see.teile.forEach((id, i) => w.versuche(80, () => w.neu(w.teil[id], (i + 0.5) * w.B / see.teile.length + w.zw(-150, 150), w.zw(...see.y), see.faktor || 1, true), 0.6, 1));
        const plaetze = []; o.reihen.forEach((y, z) => { for (let i = 0; i < 6; i++) plaetze.push([200 + i * 400 + (z % 2 ? 110 : -60), y]); });
        let k = 0; for (const [x, y] of w.misch(plaetze)) { if (k >= gross.length) break;
          if (w.versuche(14, () => w.neu(w.teil[gross[k]], x + w.zw(-80, 80), halt(y, y + w.zw(-30, 30))), 0.45, 1, 14)) k++; }
        const wo = () => [w.zw(30, w.B - 30), tief(w)], n = t => ziele.has(t.id) ? 0.75 : 0.6;
        for (const t of w.misch(w.art('p').concat(w.art('t'))).sort((a, b) => ziele.has(b.id) - ziele.has(a.id))) w.versuche(ziele.has(t.id) ? 600 : 60, () => w.neu(t, ...wo()), n(t), 1, 6);
        for (let i = 0; i < (o.klein || 22); i++) { const t = w.teil[w.aus(o.beiwerk)]; w.versuche(20, () => w.neu(t, ...wo()), 0.7, 1, 4); }
        const st = w.liste.filter(a => a.t.art === 'g' && !a.schwimmt), f = w.art('f');
        const menge = (o.fuell || 150) * (ziele.size < 8 ? 0.7 : 1);   // auf Leicht liegt weniger herum
        for (let i = 0; i < menge; i++) { const t = w.aus(f); w.versuche(25, () => { if (w.r() < 0.35) return w.neu(t, ...wo()); const s = w.aus(st); return w.neu(t, s.mx + w.zw(-1, 1) * (s.rx + 55), halt(s.tief, s.tief + w.zw(-50, 45))); }, 0.5, 1, 1); }
      },
      ort(w, t) {
        if (o.nurSee === t.id) return [w.zw(60, w.B - 60), w.zw(see.y[0] - 60, see.y[1]), true];
        if (w.r() < 0.3) return [w.zw(30, w.B - 30), tief(w)];
        let s = w.aus(w.liste); if (s.schwimmt) s = w.liste[w.liste.length - 1]; if (s.schwimmt) return [w.zw(30, w.B - 30), tief(w)];
        return [s.mx + w.zw(-1, 1) * (s.rx + 26), halt(s.tief, s.tief - w.zw(-14, 46))]; }
    };
  };
  const reihen = [690, 910, 1135, 1360, 1575];
  S.hafen = land({ name: 'Hafen', leiste: '#6fb0cf', grund: [196, 190, 176], boeden: [[572, 1586]], reihen: [740, 950, 1160, 1370, 1575], see: { teile: ['segel', 'kutter1', 'kutter2', 'segel2', 'kutter3'], y: [330, 500] },
    beiwerk: ['moewe1', 'moewe1', 'taube'], mehr: ['container1', 'container2', 'netze', 'bude', 'container1', 'netze', 'lager'], fuell: 230, klein: 40 });
  S.garten = land({ name: 'Garten', leiste: '#9fc96f', grund: [150, 185, 90], boeden: [[500, 1586]], reihen, beiwerk: ['spatz', 'amsel', 'huhn', 'spatz'],
    mehr: ['apfelbaum', 'kirschbaum', 'sonnenblumen', 'beet1', 'beet2', 'beet3', 'rosenbogen', 'beet1', 'beet2', 'beet3', 'sonnenblumen'], fuell: 230, klein: 34 });
  S.weihnachten = land({ name: 'Weihnachten', leiste: '#5f7fae', grund: [222, 230, 240], boeden: [[500, 1586]], reihen, beiwerk: ['rotkehl', 'schneehase', 'rotkehl'],
    mehr: ['tanne1', 'tanne2', 'tanne1', 'tanne2', 'huette1', 'huette2', 'huette3', 'huette4', 'huette5', 'tanne2', 'tanne1', 'iglu'], fuell: 170 });
  S.haushalt = land({ name: 'Haushalt', leiste: '#e8c88a', grund: [196, 150, 100], boeden: [[382, 512], [921, 1052], [1460, 1586]], reihen: [400, 480, 940, 1020, 1478, 1560],
    beiwerk: ['kaninchen', 'kaninchen'], klein: 4, mehr: ['sessel', 'regal', 'schrank', 'tisch', 'sofa', 'bett', 'regal', 'schrank', 'klavier', 'standuhr', 'sessel', 'herd', 'aquarium', 'regal', 'schreibtisch', 'schrank'], fuell: 210 });
  S.tiere = land({ name: 'Tiere', leiste: '#c9b860', grund: [180, 175, 95], boeden: [[500, 1586]], reihen, beiwerk: ['erdmann', 'affe1', 'affe2', 'flamingo', 'antilope', 'zebra', 'schaf'], klein: 34,
    mehr: ['akazie', 'palme', 'bambus', 'giraffe', 'elefant', 'wasserloch', 'akazie', 'bambus', 'palme', 'affenfels'], fuell: 190 });
  S.strand = land({ name: 'Strand', leiste: '#69bcd0', grund: [232, 212, 160], boeden: [[530, 1586]], reihen: [720, 930, 1145, 1365, 1575], see: { teile: ['segel', 'segel2', 'kutter1'], y: [250, 400], faktor: 0.6 }, nurSee: 'hai2',
    beiwerk: ['moewe1', 'strandlaeufer', 'moewe1'], mehr: ['strandkorb', 'strandkorb2', 'sonnen1', 'sonnen2', 'strandkorb', 'strandkorb2', 'sonnen1', 'sonnen2', 'palme2', 'surfstand', 'palme2', 'burg'], fuell: 210, klein: 40 });
  S.burg = land({ name: 'Ritterburg', leiste: '#d9b27a', grund: [226, 205, 165], boeden: [[520, 1586]], reihen: [710, 925, 1140, 1360, 1575], beiwerk: ['rabe', 'huhn', 'taube', 'hase', 'rabe'], klein: 34,
    mehr: ['zelt1', 'zelt2', 'tafel', 'karren', 'baumb', 'zelt1', 'zelt2', 'baumb', 'bergfried', 'tribuene', 'karren', 'stall'], fuell: 210 });
  S.weltraum = land({ name: 'Weltraum', leiste: '#8f86c4', grund: [190, 180, 205], boeden: [[500, 1586]], reihen, beiwerk: ['schleim', 'wurm', 'sternvogel', 'schleim'], klein: 34,
    mehr: ['rakete1', 'rakete2', 'rakete3', 'rover', 'krater', 'krater', 'solar', 'tank', 'krater', 'solar', 'fahre', 'ufo', 'kioskw'], fuell: 210 });
  g.WimmelSzenen = S;
})(typeof window === 'undefined' ? globalThis : window);
