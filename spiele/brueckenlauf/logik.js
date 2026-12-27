// BRÜCKENLAUF, Regeln und Computergegner. Reine Rechnung ohne Bild, läuft auch in Node (werkzeuge/brueckenlauf-pruefen.js).
// Sitze: 0 unten links, 1 oben links, 2 oben rechts, 3 unten rechts. Jeder läuft im Uhrzeigersinn einmal um das Brett.
// Ort einer Figur: LAGER, 0 bis 53 (Felder seit dem eigenen Startfeld), 100 bis 113 (auf der Hängebrücke), ZIEL.
'use strict';
(function (welt) {
  const RUND = 54, HAENGE = 14, LAGER = -1, ZIEL = 99;
  const START = [8, 18, 35, 45];            // Startfeld je Sitz, gezählt ab unten links an der Brücke
  const GABEL = [5, 22, 5, 22];             // so weit ist es vom eigenen Start bis zum Wegweiser
  const HINUEBER = 27;                      // der Weg außen herum von Wegweiser zu Wegweiser

  // Ein Feld weiter. abk: am Wegweiser über die Hängebrücke
  function weiter(sitz, p, abk) {
    if (p === LAGER) return 0;
    if (p === ZIEL) return ZIEL;
    if (p >= 100) return p + 1 < 100 + HAENGE ? p + 1 : GABEL[sitz] + HINUEBER;
    if (abk && p === GABEL[sitz]) return 100;
    return p + 1 < RUND ? p + 1 : ZIEL;
  }
  // Der Name des Feldes auf dem Brett: r0 bis r53 rundherum, h0 bis h13 von links nach rechts auf der Hängebrücke
  function feld(sitz, p) {
    if (p === LAGER || p === ZIEL) return '';
    if (p >= 100) return 'h' + (START[sitz] + GABEL[sitz] === 40 ? HAENGE - 1 - (p - 100) : p - 100);
    return 'r' + (START[sitz] + p) % RUND;
  }
  function rest(sitz, p) {
    if (p === ZIEL) return 0;
    if (p === LAGER) return RUND + 1;
    if (p >= 100) return 100 + HAENGE - p + RUND - GABEL[sitz] - HINUEBER;
    return RUND - p;
  }

  function neu(sitze, figuren, erster) {
    const s = { sitze: sitze.slice(), figuren, fig: sitze.map(a => a ? Array(figuren).fill(LAGER) : []), dran: erster, phase: 'wurf', w: [1, 1], offen: [false, false], sieger: -1, nr: 0 };
    if (!s.sitze[s.dran]) s.dran = naechster(s);
    return s;
  }
  function naechster(s) { let d = s.dran; do d = (d + 1) % 4; while (!s.sitze[d]); return d; }
  const kopie = s => Object.assign({}, s, { fig: s.fig.map(f => f.slice()), w: s.w.slice(), offen: s.offen.slice() });

  // Wer steht auf diesem Feld? [[sitz, figur], ...]
  function auf(s, name) {
    const l = [];
    if (name) s.fig.forEach((fs, i) => fs.forEach((p, k) => { if (feld(i, p) === name) l.push([i, k]); }));
    return l;
  }

  function zuege(s) {
    if (s.phase !== 'zug') return [];
    const l = [], i = s.dran, gesehen = {};
    for (let w = 0; w < 2; w++) {
      if (!s.offen[w] || (w === 1 && s.offen[0] && s.w[0] === s.w[1])) continue;
      s.fig[i].forEach((von, f) => {
        if (von === ZIEL) return;
        for (const abk of von === GABEL[i] ? [false, true] : [false]) {
          const pfad = [];
          let p = von;
          for (let n = 0; n < s.w[w] && p !== ZIEL; n++) pfad.push(p = weiter(i, p, abk));
          const dort = auf(s, feld(i, p)).filter(x => !(x[0] === i && x[1] === f));
          if (dort.length > 1) continue;                                  // zwei Figuren: besetzt
          const schl = dort.length && dort[0][0] !== i ? dort[0] : null;
          l.push({ f, w, abk, von, nach: p, pfad, schl });
        }
      });
    }
    return l;
  }

  function wurf(s, a, b) {
    s.w = [a, b]; s.offen = [true, true]; s.phase = 'zug'; s.nr++;
  }
  function ziehe(s, z) {
    s.fig[s.dran][z.f] = z.nach;
    if (z.schl) s.fig[z.schl[0]][z.schl[1]] = LAGER;
    s.offen[z.w] = false; s.nr++;
    if (s.fig[s.dran].every(p => p === ZIEL)) { s.phase = 'ende'; s.sieger = s.dran; s.offen = [false, false]; }
  }
  // Beide Würfel gesetzt oder nichts geht mehr: Pasch darf noch einmal, sonst ist der Nächste dran
  function zugEnde(s) {
    const pasch = s.w[0] === s.w[1];
    s.offen = [false, false]; s.phase = 'wurf'; s.nr++;
    if (!pasch) s.dran = naechster(s);
    return pasch;
  }

  // ---------- Computergegner ----------
  // Wahrscheinlichkeit, dass ein Gegner diese Figur mit einem oder beiden Würfeln erreicht
  function gefahr(s, ich, name) {
    const weiten = {};
    s.fig.forEach((fs, i) => {
      if (i === ich) return;
      new Set(fs).forEach(von => {
        for (const abk of von === GABEL[i] ? [false, true] : [false]) {
          let p = von;
          for (let n = 1; n <= 12 && p !== ZIEL; n++) { p = weiter(i, p, abk); if (feld(i, p) === name) weiten[n] = 1; }
        }
      });
    });
    let t = 0;
    for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) if (weiten[a] || weiten[b] || weiten[a + b]) t++;
    return t / 36;
  }
  function wert(s, ich, vorsicht) {
    let v = 0;
    s.fig.forEach((fs, i) => fs.forEach(p => { v += (i === ich ? -1 : 0.55) * rest(i, p); if (i === ich && p === ZIEL) v += 6; if (i === ich && p === GABEL[i]) v += 7; }));
    if (vorsicht) {
      const wo = {};
      s.fig[ich].forEach(p => { const n = feld(ich, p); if (n) (wo[n] = wo[n] || []).push(p); });
      for (const n in wo) if (wo[n].length === 1) v -= gefahr(s, ich, n) * (RUND + 1 - rest(ich, wo[n][0])) * 0.9;
    }
    return v;
  }
  function waehle(s, stufe, zufall) {
    const l = zuege(s);
    if (!l.length) return null;
    if (stufe === 'leicht' && zufall() < 0.6) return l[Math.floor(zufall() * l.length)];
    const vorsicht = stufe === 'schwer';
    let best = null, bw = -1e9;
    for (const z of l) {
      const t = kopie(s); ziehe(t, z);
      let v = wert(t, s.dran, vorsicht);
      if (vorsicht && t.phase === 'zug') for (const z2 of zuege(t)) { const u = kopie(t); ziehe(u, z2); v = Math.max(v, wert(u, s.dran, true)); }
      v += zufall() * 0.01;
      if (v > bw) { bw = v; best = z; }
    }
    return best;
  }

  const BL = welt.BL = welt.BL || {};
  BL.Logik = { RUND, HAENGE, LAGER, ZIEL, START, GABEL, weiter, feld, rest, neu, naechster, kopie, auf, zuege, wurf, ziehe, zugEnde, gefahr, waehle };
})(typeof window !== 'undefined' ? window : globalThis);
