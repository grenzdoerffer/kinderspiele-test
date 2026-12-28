// Die Landschaften als Zahlen: Höhen, Wege, Orte der Prüfungen. Kennt kein Bild; gezeichnet wird in welt.js.
(function (w) {
  'use strict';
  const T = w.THREE, V2 = l => new T.CatmullRomCurve3(l.map(p => new T.Vector3(p[0], 0, p[1])));
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v, misch = (a, b, t) => a + (b - a) * t, sanft = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const GR = 760, N = 220, ZELLE = GR / N;
  const hz = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const r2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return misch(misch(hz(i, j), hz(i + 1, j), u), misch(hz(i, j + 1), hz(i + 1, j + 1), u), v); };
  const fb = (x, y) => r2(x, y) * .53 + r2(x * 2.1 + 7, y * 2.1 + 3) * .27 + r2(x * 4.3 + 1, y * 4.3 + 9) * .13 + r2(x * 8.7, y * 8.7) * .07;
  const STALLMASS = { x: 8.5, z: 10.5, first: 10, traufe: 5.3, tor: 2.6 };

  const LAENDER = {
    tal: {
      titel: 'Das grüne Tal', wasser: true,
      STALL: { x: 0, z: 215, h: 21 }, SEE: { x: 30, z: 0, r: 88 }, RUINE: { x: 165, z: 85, h: 17 }, INSELN: [{ x: 20, z: -45, h: 60, r: 30 }, { x: 92, z: 38, h: 40, r: 12 }, { x: -62, z: 40, h: 34, r: 10 }], SCHLOSS: { x: -205, z: -262, h: 78 },
      TORE: [{ nach: 'nord', x: -62, z: -272, h: 15, name: 'Nordlichtland', f: '#8fe6ff' }], start: { x: 0, z: 212.5, w: 0 },
      PFAD: V2([[-58, 150], [-88, 122], [-128, 108], [-172, 92], [-198, 48], [-190, 0], [-158, -38], [-116, -58], [-78, -78]]),
      wege: [[[0, 206], [0, 196], [-14, 178], [-34, 162], [-58, 150]], [[0, 206], [2, 194], [22, 174], [62, 142], [110, 112], [146, 92]], [[-78, -78], [-74, -120], [-80, -170], [-70, -225], [-62, -285]]], BACH: V2([[92, -345], [84, -300], [96, -255], [72, -205], [80, -150], [58, -105], [48, -80]]),
      art: [0, 2, 1, 0, 2, 1, 0], RINGE: [[-10, 14, 82], [18, 20, 55], [52, 27, 30], [80, 34, -2], [76, 41, -40], [46, 49, -72], [6, 56, -84], [-18, 63, -58]],
      START: { sprung: { x: -58, z: 150 }, ringe: { x: -10, z: 116 }, runen: { x: 165, z: 85 } }, lichter: L => [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283 + .3, r = i % 2 ? 11 : 18.5; return { x: L.RUINE.x + Math.cos(a) * r, z: L.RUINE.z + Math.sin(a) * r }; }), horn: true, zeitFaktor: 1,
      KRISTALLE: [[-16, 176], [48, 150], [112, 118], [-120, 60], [-205, 20], [-60, -110], [60, -150], [185, -60], [14, -37, 1], [31, -57, 1], [92, 38, 1], [-62, 40, 1]],
      NAME: { sprung: 'Sprungpfad', ringe: 'Himmelsringe', runen: 'Runenlicht' },
      roh(x, z, L) {
        let h = 3.5 + fb(x * .0085 + 5, z * .0085 + 2) * 24 - 5 + (fb(x * .035, z * .035) - .5) * 3.2;
        h += 14 * sanft(60, 230, z) * sanft(170, 30, Math.abs(x)); h += rand(x, z);
        const s = Math.hypot((x - L.SEE.x) / 1.12, z - L.SEE.z) + (fb(x * .02, z * .02) - .5) * 42, t = sanft(L.SEE.r + 34, L.SEE.r - 14, s); h = misch(h, -7, t);
        if (s > L.SEE.r - 6 && h < 1) h = Math.max(h, misch(-1.5, 1.2, sanft(L.SEE.r - 6, L.SEE.r + 10, s)));
        return h;
      }
    },
    nord: {
      titel: 'Nordlichtland', nacht: true, eis: true,
      SEE: { x: 0, z: 10, r: 96 }, INSELN: [], TORE: [{ nach: 'tal', x: 0, z: 272, h: 16, name: 'Das grüne Tal', f: '#ffd98a' }], start: { x: 0, z: 258, w: 0 },
      PFAD: V2([[-52, 165], [-96, 150], [-140, 116], [-182, 70], [-196, 14], [-176, -42], [-142, -88], [-98, -118], [-52, -132]]),
      wege: [[[0, 285], [0, 240], [-8, 210], [-30, 182], [-52, 165]], [[-8, 210], [6, 170], [8, 128], [4, 106]], [[8, 128], [70, 136], [130, 100], [158, 40], [150, -30], [110, -92], [40, -128], [-52, -132]]],
      // Hier gibt es keine Hürden und Ringe, sondern fünf eigene Aufgaben (nord.js)
      eigen: true, art: [], RINGE: [], START: { tanz: { x: 4, z: 108, ry: 0 }, eis: { x: 70, z: 136, ry: 1.5 }, faehrte: { x: -52, z: 165, ry: .9 }, licht: { x: -70, z: 136, ry: -.6 }, schlitten: { x: 22, z: 176, ry: .5 } }, lichter: () => [[70, 136], [112, 116], [146, 76], [159, 22], [148, -36], [114, -86], [66, -118], [8, -132]].map(p => { const r = Math.hypot(p[0], p[1]); return { x: p[0] * (1 + 2.6 / r), z: p[1] * (1 + 2.6 / r) }; }), horn: false, zeitFaktor: 1.7,
      KRISTALLE: [[-20, 196], [30, 60], [-44, -20], [0, 0], [60, -50], [-120, 40], [-206, 40], [180, 90], [196, -70], [10, -180], [-120, -160], [90, 190]],
      NAME: { tanz: 'Eistanz', eis: 'Eis schmelzen', faehrte: 'Fährte im Schnee', licht: 'Nordlicht reiten', schlitten: 'Schlittenfahrt' }, HOEHLE: { x: 0, z: -205, h: 14 },
      roh(x, z, L) {
        let h = 5 + fb(x * .009 + 15, z * .009 + 22) * 22 - 4 + (fb(x * .03 + 8, z * .03) - .5) * 3.4 + rand(x + 900, z + 300, Math.hypot(x, z)) * .62;
        const s = Math.hypot(x / 1.08, z - L.SEE.z) + (fb(x * .02 + 4, z * .02 + 6) - .5) * 40, t = sanft(L.SEE.r + 40, L.SEE.r - 10, s); return misch(h, -4, t);
      }
    }
  };
  function rand(x, z, d) { d = d === undefined ? Math.hypot(x, z) : d; const g = 1 - Math.abs(r2(x * .013 + 3, z * .013 + 8) * 2 - 1), g2 = 1 - Math.abs(r2(x * .034 + 1, z * .034) * 2 - 1), g3 = r2(x * .08, z * .08); return sanft(255, 372, d) * (56 + 92 * g * g + 34 * g2 * g + 10 * g3); }

  const H = new Float32Array((N + 1) * (N + 1)), W = new Float32Array((N + 1) * (N + 1)), nah = (l, x, z) => { let m = 1e9; for (const p of l) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); };
  let L = null;
  const B = w.Welt = { GR, N, ZELLE, H, W, STALLMASS, rechnen: { klemm, misch, sanft, r2, fb }, LAENDER };
  B.wegWeite = (x, z) => Math.min(...L.punkte.map(l => nah(l, x, z))); B.bachWeite = (x, z) => L.bach ? nah(L.bach, x, z) : 999;
  // Landschaft wählen: füllt die Höhenkarte neu
  B.waehle = name => {
    L = B.L = LAENDER[name]; L.name = name; L.punkte = [L.PFAD.getSpacedPoints(160)].concat(L.wege.map(l => V2(l).getSpacedPoints(70))); L.bach = L.BACH ? L.BACH.getSpacedPoints(120) : null;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = i * ZELLE - GR / 2, z = j * ZELLE - GR / 2, k = j * (N + 1) + i; let h = L.roh(x, z, L);
      for (const p of [[L.STALL, 17, 44], [L.RUINE, 26, 52], [L.SCHLOSS, 30, 62], [L.HOEHLE, 16, 34]]) if (p[0]) { const e = Math.hypot(x - p[0].x, z - p[0].z); h = misch(h, p[0].h, sanft(p[2], p[1], e)); }
      for (const t of L.TORE) { const r = Math.hypot(t.x, t.z), ax = t.x / r, az = t.z / r, l = (x - t.x) * ax + (z - t.z) * az, q = Math.abs((x - t.x) * -az + (z - t.z) * ax); h = misch(h, t.h, sanft(-46, -14, l) * sanft(26, 21, l) * sanft(l > -2 ? 13 : 24, l > -2 ? 8.4 : 10, q)); if (l > 1 && l < 34 && q > 9) h = Math.max(h, t.h + (9 + 12 * r2(x * .11, z * .11)) * sanft(9, 17, q) * sanft(-2, 9, l)); if (l > 21) h = Math.max(h, t.h + 16 * sanft(21, 25, l) * sanft(30, 16, q)); }
      H[k] = h; const e = Math.hypot(x, z) < 312 ? B.wegWeite(x, z) : 99; W[k] = sanft(5.5, 1.8, e);
      if (L.bach && Math.hypot(x, z) < 380) { const b = nah(L.bach, x, z); H[k] -= 1.7 * sanft(8, 3, b) * sanft(1, 4, h); }
    }
    for (let r = 0; r < 5; r++) { const a = H.slice(); for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * (N + 1) + i, q = Math.min(1, W[k] * 1.4); if (q > 0) H[k] = misch(a[k], (a[k - 1] + a[k + 1] + a[k - N - 1] + a[k + N + 1]) / 4, q * .8); } }
    L.lampen = L.lichter(L); if (w.Ritt) w.Ritt.ort(); return L;
  };
  const hoehe = B.hoehe = (x, z) => {
    const u = klemm((x + GR / 2) / ZELLE, 0, N - .001), v = klemm((z + GR / 2) / ZELLE, 0, N - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (N + 1) + i;
    return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + N + 1] - H[k]) * b : H[k + N + 2] + (H[k + N + 1] - H[k + N + 2]) * (1 - a) + (H[k + 1] - H[k + N + 2]) * (1 - b);
  };
  B.inselTop = (o, x, z) => { const e = Math.hypot(x - o.x, z - o.z) / o.r; return o.h + 1.6 * (1 - e * e) + (r2(x * .15, z * .15) - .5) * 1.2; };
  B.inselRand = (o, a) => o.r * (.84 + .16 * r2(Math.cos(a) * 1.6 + o.h, Math.sin(a) * 1.6));
  // Stall: drinnen? Dachhöhe über einem Punkt
  B.imStall = (x, z, rand_) => !!L.STALL && Math.abs(x - L.STALL.x) < STALLMASS.x + (rand_ || 0) && Math.abs(z - L.STALL.z) < STALLMASS.z + (rand_ || 0);
  B.dach = x => L.STALL.h + STALLMASS.first + .3 - Math.abs(x - L.STALL.x) * (STALLMASS.first - STALLMASS.traufe) / STALLMASS.x;
  B.imTunnel = (x, z) => { for (const t of L.TORE) { const r = Math.hypot(t.x, t.z), l = ((x - t.x) * t.x + (z - t.z) * t.z) / r, q = Math.abs((x - t.x) * -t.z + (z - t.z) * t.x) / r; if (l > -6 && q < 5.5) return { t, l, q }; } return null; };
  // Boden unter einem Punkt; y entscheidet, ob man auf einer Insel, dem Stalldach oder dem Eis steht
  B.boden = (x, z, y) => {
    for (const o of L.INSELN) { const e = Math.hypot(x - o.x, z - o.z); if (e < B.inselRand(o, Math.atan2(z - o.z, x - o.x)) - .3) { const t = B.inselTop(o, x, z); if (y > t - 1.4) return t; } }
    if (L.STALL && B.imStall(x, z, .9)) { const d = B.dach(x); if (y > d - 1.6) return d; if (B.imStall(x, z, 0)) return L.STALL.h + .06; }
    const h = hoehe(x, z); return L.eis && h < 0 ? 0 : h;
  };
})(window);
