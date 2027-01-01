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
      SEE: { x: 0, z: 10, r: 96 }, INSELN: [], TORE: [{ nach: 'tal', x: 0, z: 272, h: 16, name: 'Das grüne Tal', f: '#ffd98a' }, { nach: 'hoehle', x: 0, z: -213, h: 14, name: 'Kristallhöhle', f: '#c9a2ff', berg: true }], start: { x: 0, z: 258, w: 0 },
      PFAD: V2([[-52, 165], [-96, 150], [-140, 116], [-182, 70], [-196, 14], [-176, -42], [-142, -88], [-98, -118], [-52, -132]]),
      wege: [[[0, 285], [0, 240], [-8, 210], [-30, 182], [-52, 165]], [[-8, 210], [6, 170], [8, 128], [4, 106]], [[8, 128], [70, 136], [130, 100], [158, 40], [150, -30], [110, -92], [40, -128], [-52, -132]], [[8, -130], [2, -150], [0, -176], [0, -214]]],
      // Hier gibt es keine Hürden und Ringe, sondern fünf eigene Aufgaben (nord.js)
      eigen: true, art: [], RINGE: [], START: { tanz: { x: 4, z: 108, ry: 0 }, eis: { x: 70, z: 136, ry: 1.5 }, faehrte: { x: -52, z: 165, ry: .9 }, licht: { x: -70, z: 136, ry: -.6 }, schlitten: { x: 22, z: 176, ry: .5 } }, lichter: () => [[70, 136], [112, 116], [146, 76], [159, 22], [148, -36], [114, -86], [66, -118], [8, -132]].map(p => { const r = Math.hypot(p[0], p[1]); return { x: p[0] * (1 + 2.6 / r), z: p[1] * (1 + 2.6 / r) }; }), horn: false, zeitFaktor: 1.7,
      KRISTALLE: [[-20, 196], [30, 60], [-44, -20], [0, 0], [60, -50], [-120, 40], [-206, 40], [180, 90], [196, -70], [10, -180], [-120, -160], [90, 190]],
      NAME: { tanz: 'Eistanz', eis: 'Eis schmelzen', faehrte: 'Fährte im Schnee', licht: 'Nordlicht reiten', schlitten: 'Schlittenfahrt' }, HOEHLE: { x: 0, z: -205, h: 14 },
      roh(x, z, L) {
        let h = 5 + fb(x * .009 + 15, z * .009 + 22) * 22 - 4 + (fb(x * .03 + 8, z * .03) - .5) * 3.4 + rand(x + 900, z + 300, Math.hypot(x, z)) * .62;
        const s = Math.hypot(x / 1.08, z - L.SEE.z) + (fb(x * .02 + 4, z * .02 + 6) - .5) * 40, t = sanft(L.SEE.r + 40, L.SEE.r - 10, s); return misch(h, -4, t);
      }
    },
    // Unter dem Berg: runde Höhle mit See, die Decke steht als Formel daneben
    hoehle: {
      titel: 'Kristallhöhle', nacht: true, hoehle: true, rand: 146, karte: 330,
      SEE: { x: -8, z: -14, r: 50 }, INSELN: [], TORE: [{ nach: 'nord', x: 0, z: 150, h: 6, name: 'Nordlichtland', f: '#8fe6ff' }, { nach: 'kueste', x: -146, z: -28, h: 6, name: 'Abendküste', f: '#ffb27a' }], start: { x: 0, z: 138, w: 0 },
      PFAD: V2([[-6, 78], [-52, 62], [-84, 22], [-82, -34], [-46, -84], [10, -98], [62, -72], [82, -16], [70, 40], [32, 72], [-6, 78]]),
      wege: [[[0, 170], [0, 130], [4, 104], [-6, 78]], [[-84, 22], [-112, 34], [-124, 6]], [[10, -98], [24, -118], [58, -112]], [[-82, -34], [-108, -31], [-130, -25], [-156, -29.9]]],
      eigen: true, art: [], RINGE: [], START: { klang: { x: -27, z: 86, ry: 1.78 }, strahl: { x: -90, z: 34, ry: 2.47 }, lore: { x: 61, z: 100, ry: 0 } }, lichter: () => [], horn: false, zeitFaktor: 1, NAME: { klang: 'Klangkristalle', strahl: 'Lichtstrahl', lore: 'Lorenfahrt' },
      // Kreis der Klangkristalle (w zeigt zum Eingang), Plätze der Drehkristalle, Stützpunkte der Gleise (null = am Boden)
      BUEHNE: { x: -46, z: 90, r: 11.5, w: 1.78, h: 6.6, y: 6.6 }, KNOTEN: [[-74, 14], [58, 20], [14, -84], [-66, -50], [12, 101]],
      GLEIS: [[62, null, 91], [46, null, 92], [28, 11, 88], [4, 14.5, 83], [-22, 14.5, 64], [-34, 11, 38], [-37, 6, 14], [-34, 3, -10], [-24, 2.6, -34], [-4, 4, -52], [24, 9.5, -66], [52, 14, -86], [82, 15.5, -70], [99, 12, -36], [99, 9, 2], [94, 9.5, 36], [86, null, 62], [76, null, 84]],
      KRISTALLE: [[-30, 100], [-70, 80], [-120, 14], [-100, -50], [-60, -108], [0, -118], [58, -108], [104, -60], [112, 20], [88, 74], [30, 98], [22, -34]],
      decke(x, z) { const d = Math.hypot(x, z); return 27 + 20 * fb(x * .021 + 60, z * .021 + 9) + 5 * fb(x * .11 + 3, z * .11) + 15 * sanft(105, 0, d) - 25 * sanft(108, 172, d); },
      roh(x, z, L) {
        const d = Math.hypot(x, z), a = Math.atan2(z, x); let h = 2.2 + 9 * fb(x * .017 + 70, z * .017 + 31) + (fb(x * .07 + 2, z * .07) - .5) * 2.2;
        const s = Math.hypot((x - L.SEE.x) / 1.1, z - L.SEE.z) + (fb(x * .03 + 14, z * .03 + 6) - .5) * 26; h = misch(h, -5, sanft(L.SEE.r + 14, L.SEE.r - 12, s)); h = misch(h, 1.6, sanft(13, 7, Math.hypot(x - L.SEE.x, z - L.SEE.z)));
        return h + sanft(128, 176, d + (r2(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) - .5) * 20) * 62;
      }
    },
    // Meer im Westen, Strand, Dünen, helle Steilküste im Osten; im Norden zwei Landzungen: eine mit Felsentor, eine mit Leuchtturm
    kueste: {
      titel: 'Abendküste', abend: true, karte: 690, randVon: x => 292 + 50 * sanft(30, -40, x), /* zur See hin ist Platz, um den Leuchtturm zu schwimmen */ SEE: { x: 0, z: 0, r: 1 }, INSELN: [], TORE: [{ nach: 'hoehle', x: 158, z: 96, h: 4.4, name: 'Kristallhöhle', f: '#c9a2ff' }], start: { x: 120, z: 72, w: 1.45 },
      PFAD: V2([[56, 205], [92, 226], [136, 232], [178, 206], [204, 160], [214, 104], [206, 40], [196, -30], [186, -92], [160, -150], [150, -212], [112, -256], [60, -257], [0, -252], [-62, -246], [-104, -240]]),
      wege: [[[158, 96], [138, 84], [112, 68], [78, 58]]], eigen: true, art: [], RINGE: [], START: { wellen: { x: -15, z: 196, ry: 0 }, lichter: { x: 25, z: 18, ry: 1.57 }, schild: { x: 38, z: 108, ry: 1.57 } }, lichter: () => [], horn: false, zeitFaktor: 1, NAME: { wellen: 'Wellenrennen', lichter: 'Lichter im Meer', schild: 'Kleine Schildkröten' },
      TURM: { x: -118, z: -240, h: 17 }, BOGEN: { x: -21, z: -150, b: 10.5, h: 11 }, KLIPPEN: [[-96, -176, 9, 15], [-126, -150, 6, 9], [-74, -92, 5.4, 3.4], [-150, -196, 7, 12], [-88, 84, 5.2, 3], [-60, 170, 5.8, 4.4]],
      KRISTALLE: [[10, 40], [-21, -150], [6, -196], [60, -20], [44, 120], [-10, 200], [96, -40], [-126, -150, 1], [-96, -176, 1], [-104, -252], [200, 20], [150, 226]],
      ufer: z => -22 + 20 * Math.sin(z * .0135 + .9) + 7 * Math.sin(z * .037 + 2) - 26 * sanft(-168, -205, z) * sanft(-262, -225, z),
      // Abstand zur Felskante: negativ = auf der Steilküste
      kante(x, z) {
        const k = (ax, az, bx, bz, r0, r1) => { const dx = bx - ax, dz = bz - az, t = klemm(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) - misch(r0, r1, t); }, mi = (a, b, w_) => { const h = klemm(.5 + .5 * (b - a) / w_, 0, 1); return misch(b, a, h) - w_ * h * (1 - h); };
        let d = 126 + 16 * Math.sin(z * .017 + 1.2) - x; d = mi(d, k(170, -146, -36, -150, 26, 9), 22); d = mi(d, k(150, -270, -118, -240, 34, 25), 24); return d + (r2(x * .055 + 3, z * .055 + 8) - .5) * 11 + (r2(x * .16 + 13, z * .16) - .5) * 4;
      },
      roh(x, z, L) {
        const s = x - L.ufer(z) + (r2(x * .03, z * .03) - .5) * 5, e = L.kante(x, z); let h = s < 0 ? Math.max(-9, .046 * s) : .036 * Math.min(s, 48);
        const du = sanft(40, 74, s) * sanft(4, 24, e), k1 = 1 - Math.abs(r2(x * .021 + 4, z * .012 + 2) * 2 - 1), k2 = 1 - Math.abs(r2(x * .052 + 1, z * .034 + 7) * 2 - 1); h += du * (1.2 + 7.2 * k1 * k1 + 2.6 * k2 * k1 + 1.2 * fb(x * .09, z * .09));
        h += sanft(16, 2, e) * sanft(6, 30, s) * 1.6;
        const o = 15.5 + 7 * fb(x * .012 + 30, z * .012 + 4) + 5 * sanft(0, -90, e) + (fb(x * .05, z * .05) - .5) * 2 + 2 * sanft(40, -20, x) * sanft(-190, -165, z), hang = misch(5, 0, sanft(238, 176, z)); h = misch(h, misch(o * .55, o, sanft(262, 170, z)), sanft(-.8 + hang * 11, -5.8 - hang * 2, e));
        // Durchgang unter dem Felsentor
        const q = Math.abs(x - L.BOGEN.x - (z - L.BOGEN.z) * .12), y = sanft(14.6, 11.8, q) * sanft(34, 25, Math.abs(z - L.BOGEN.z)); return misch(h, klemm(.05 * (x - L.BOGEN.x) + .75, -.2, 1.4), y);
      }
    }
  };
  function rand(x, z, d) { d = d === undefined ? Math.hypot(x, z) : d; const g = 1 - Math.abs(r2(x * .013 + 3, z * .013 + 8) * 2 - 1), g2 = 1 - Math.abs(r2(x * .034 + 1, z * .034) * 2 - 1), g3 = r2(x * .08, z * .08); return sanft(255, 372, d) * (56 + 92 * g * g + 34 * g2 * g + 10 * g3); }

  const H = new Float32Array((N + 1) * (N + 1)), W = new Float32Array((N + 1) * (N + 1)), nah = (l, x, z) => { let m = 1e9; for (const p of l) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); };
  let L = null;
  const B = w.Welt = { GR, N, ZELLE, H, W, STALLMASS, rechnen: { klemm, misch, sanft, r2, fb }, LAENDER };
  // Der Fluss: für jeden Punkt des Laufs Wasserstand, halbe Breite, Tiefe und wie steil das Ufer ist. Das Wasser läuft immer bergab.
  let FL = null, H0 = null;
  function flussPlan() {
    FL = null; if (!L.bach) return; const n = L.bach.length, y = [], u = (i, l) => { let k = 0; while (k < l.length - 2 && i > l[k + 1][0]) k++; return misch(l[k][1], l[k + 1][1], sanft(l[k][0], l[k + 1][0], i)); };
    for (let i = 0; i < n; i++) { let v = L.roh(L.bach[i].x, L.bach[i].z, L) - .6; if (i > 44) { const t = klemm((i - 46) / 65, 0, 1), s = t + .85 * Math.sin(t * 44) / 44; v = Math.min(v, i > 111 ? 0 : 9.7 * (1 - Math.pow(klemm(s, 0, 1), 2.6)) + .02); } y.push(Math.max(0, i ? Math.min(y[i - 1], v) : v)); }
    for (let r = 0; r < 2; r++) { const a = y.slice(); for (let i = 1; i < n - 1; i++) y[i] = (a[i - 1] + 2 * a[i] + a[i + 1]) / 4; }
    FL = { p: L.bach, y, br: y.map((_, i) => u(i, [[0, 4], [38, 4.2], [45, 6.4], [52, 3.7], [92, 4.4], [103, 5], [111, 9.5], [120, 15]]) + (i > 50 && i < 102 ? .7 * Math.sin(i * .55) : 0)), t: y.map((_, i) => u(i, [[0, 1.1], [38, 1.1], [45, 1.2], [54, .8], [96, .8], [110, 1.5], [120, 2.5]])), hs: y.map((_, i) => u(i, [[0, 1.5], [40, 1.2], [50, .34], [92, .34], [104, .42], [112, .10], [120, .10]])), ls: y.map((_, i) => u(i, [[0, 1.5], [40, 1.3], [50, .5], [120, .5]])) };
  }
  B.fluss = () => FL;
  // Nächste Stelle am Fluss: Abstand zum Ufer (innen negativ), Wasserstand und die übrigen Maße
  B.flussBei = (x, z, weit = 60) => {
    if (!FL) return null; const p = FL.p; let m = weit * weit, k = -1, tt = 0; for (let i = 0; i < p.length - 1; i++) { const ax = p[i].x, az = p[i].z, dx = p[i + 1].x - ax, dz = p[i + 1].z - az, t = klemm(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < m) { m = d; k = i; tt = t; } }
    if (k < 0) return null; const w_ = l => misch(l[k], l[k + 1], tt), br = w_(FL.br), d = Math.sqrt(m); return { d, e: d - br, br, i: k + tt, y: w_(FL.y), t: w_(FL.t), hs: w_(FL.hs), ls: w_(FL.ls) };
  };
  B.flussTief = (x, z) => { const f = FL && B.flussBei(x, z, 18); return f && f.e < 1.5 ? Math.max(0, f.y - B.hoehe(x, z)) : 0; };
  B.wegWeite = (x, z) => Math.min(...L.punkte.map(l => nah(l, x, z))); B.bachWeite = (x, z) => L.bach ? nah(L.bach, x, z) : 999;
  // Landschaft wählen: füllt die Höhenkarte neu
  B.waehle = name => {
    L = B.L = LAENDER[name]; L.name = name; if (L.weite) L.INSELN = []; L.punkte = [L.PFAD.getSpacedPoints(160)].concat(L.wege.map(l => V2(l).getSpacedPoints(70))); L.bach = L.BACH ? L.BACH.getSpacedPoints(120) : null;
    if (L.oeffne) { L.oeffne(); L.lampen = []; if (w.Ritt) w.Ritt.ort(); return L; }
    const portalH = L.PORTAL ? L.roh(L.PORTAL.x, L.PORTAL.z, L) : 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = i * ZELLE - GR / 2, z = j * ZELLE - GR / 2, k = j * (N + 1) + i; let h = L.roh(x, z, L);
      for (const p of [[L.STALL, 17, 44], [L.RUINE, 26, 52], [L.SCHLOSS, 30, 62], [L.HOEHLE, 16, 34], [L.BUEHNE, 14, 26]]) if (p[0]) { const e = Math.hypot(x - p[0].x, z - p[0].z); h = misch(h, p[0].h, sanft(p[2], p[1], e)); }
      for (const t of L.TORE) { const r = Math.hypot(t.x, t.z), ax = t.x / r, az = t.z / r, l = (x - t.x) * ax + (z - t.z) * az, q = Math.abs((x - t.x) * -az + (z - t.z) * ax); h = misch(h, t.h, sanft(-46, -14, l) * sanft(26, 21, l) * sanft(l > -2 ? 13 : 24, l > -2 ? 8.4 : 10, q)); if (l > 1 && l < 34 && q > 9) h = Math.max(h, t.h + (9 + 12 * r2(x * .11, z * .11)) * sanft(9, 17, q) * sanft(-2, 9, l) * (t.berg ? sanft(44, 24, q) : 1)); if (l > 21) h = Math.max(h, t.h + 16 * sanft(21, 25, l) * sanft(30, 16, q)); if (t.berg && l > 19.5) h = Math.max(h, t.h + (24 + 14 * r2(x * .07, z * .07)) * sanft(19.5, 26, l) * sanft(58, 30, l) * sanft(44, 12, q)); }
      if (L.PORTAL) { const e = Math.hypot(x - L.PORTAL.x, z - L.PORTAL.z); if (e < 13) h = misch(h, portalH, sanft(13, 6.5, e)); }
      H[k] = h; const e = Math.hypot(x, z) < 312 ? B.wegWeite(x, z) : 99; W[k] = sanft(5.5, 1.8, e);
    }
    for (let r = 0; r < 5; r++) { const a = H.slice(); for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * (N + 1) + i, q = Math.min(1, W[k] * 1.4); if (q > 0) H[k] = misch(a[k], (a[k - 1] + a[k + 1] + a[k - N - 1] + a[k + N + 1]) / 4, q * .8); } }
    flussPlan(); H0 = null;
    if (FL) { H0 = H.slice(); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i * ZELLE - GR / 2, z = j * ZELLE - GR / 2, k = j * (N + 1) + i, f = B.flussBei(x, z); if (!f) continue;
      if (f.d < 8 && Math.hypot(x, z) < 380) H0[k] -= 1.7 * sanft(8, 3, f.d) * sanft(1, 4, H[k]);
      const h = H[k], see = f.i > 105; if (f.e < 0) { const b = f.y - f.t * (1 - (f.d / f.br) * (f.d / f.br)); H[k] = see ? Math.min(h, b) : b; continue; }
      const hi = f.y + .12 + f.hs * f.e + .012 * f.e * f.e, lo = see ? -99 : Math.min(hi, f.e < 2.5 ? f.y + .35 * f.e : f.y + .87 - (f.e - 2.5) * f.ls), q = klemm(.5 + (hi - h) / 5, 0, 1); H[k] = Math.max(lo, misch(hi, h, q) - 2.5 * q * (1 - q)); } }
    L.lampen = L.lichter(L); if (w.Ritt) w.Ritt.ort(); return L;
  };
  // Gelände wie vor dem neuen Flussbett: danach richtet sich, wo Bäume und Steine stehen, damit sie ihren Platz behalten
  B.hoeheAlt = (x, z) => H0 ? hoehe(x, z, H0) : hoehe(x, z);
  const hoehe = B.hoehe = (x, z, H_) => {
    if (L.hoehe) return L.hoehe(x, z); const H = H_ && H_.length ? H_ : B.H;
    const u = klemm((x + GR / 2) / ZELLE, 0, N - .001), v = klemm((z + GR / 2) / ZELLE, 0, N - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (N + 1) + i;
    return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + N + 1] - H[k]) * b : H[k + N + 2] + (H[k + N + 1] - H[k + N + 2]) * (1 - a) + (H[k + 1] - H[k + N + 2]) * (1 - b);
  };
  // Freistehendes Tor: Höhe des Felsens über dem Tunnel, damit man darauf landen kann
  const torDach = B.torDach = (x, z) => { if (L.dachhoehe) return L.dachhoehe(x, z); for (const t of L.TORE) if (t.berg) { const s = Math.sign(t.z), l = (z - t.z) * s, q = Math.abs(x - t.x); if (l > -.5 && l < 27 && q < 17) return t.h + 2.6 + misch(8.5, 21, sanft(-1, 12, l)) * Math.sqrt(1 - q * q / 400); } return -99; };
  B.inselTop = (o, x, z) => { const e = Math.hypot(x - o.x, z - o.z) / o.r; if (o.lokal) { x -= o.x; z -= o.z; } if (o.wolke) return o.h + 1.3 * (1 - e * e) + (r2(x * .13, z * .13) - .5) * 1.5; return o.h + 1.6 * (1 - e * e) + (r2(x * .15, z * .15) - .5) * 1.2; };
  B.inselRand = (o, a) => o.r * (.84 + .16 * r2(Math.cos(a) * 1.6 + (o.hr || o.h), Math.sin(a) * 1.6));
  // Stall: drinnen? Dachhöhe über einem Punkt
  B.imStall = (x, z, rand_) => !!L.STALL && Math.abs(x - L.STALL.x) < STALLMASS.x + (rand_ || 0) && Math.abs(z - L.STALL.z) < STALLMASS.z + (rand_ || 0);
  B.dach = x => L.STALL.h + STALLMASS.first + .3 - Math.abs(x - L.STALL.x) * (STALLMASS.first - STALLMASS.traufe) / STALLMASS.x;
  B.imTunnel = (x, z) => { for (const t of L.TORE) { const r = Math.hypot(t.x, t.z), l = ((x - t.x) * t.x + (z - t.z) * t.z) / r, q = Math.abs((x - t.x) * -t.z + (z - t.z) * t.x) / r; if (l > -6 && q < 5.5) return { t, l, q }; } return null; };
  // Boden unter einem Punkt; y entscheidet, ob man auf einer Insel, dem Stalldach oder dem Eis steht
  B.boden = (x, z, y) => {
    for (const o of L.INSELN) { const e = Math.hypot(x - o.x, z - o.z); if (e < B.inselRand(o, Math.atan2(z - o.z, x - o.x)) - .3) { const t = B.inselTop(o, x, z); if (y > t - 1.4) return t; } }
    if (L.STALL && B.imStall(x, z, .9)) { const d = B.dach(x); if (y > d - 1.6) return d; if (B.imStall(x, z, 0)) return L.STALL.h + .06; }
    // Die beiden Stufen unter dem Portal
    if (L.PORTAL) { const e = Math.hypot(x - L.PORTAL.x, z - L.PORTAL.z); if (e < 4.6) return hoehe(L.PORTAL.x, L.PORTAL.z) + (e < 3.8 ? .3 : .12); }
    const h = hoehe(x, z), td = torDach(x, z); if (td > h && y > td - 3) return td; return L.eis && h < 0 ? 0 : h;
  };
})(window);
