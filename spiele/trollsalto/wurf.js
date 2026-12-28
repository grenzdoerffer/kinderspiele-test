// TROLLSALTO, Wurf: echte Fallbewegung zweier starrer Körper aus Kugeln, komplett vorausberechnet und dann abgespielt.
// Bleibt ein Troll unklar liegen (angelehnt, auf dem anderen), rechnet das Programm denselben Wurf mit neuem Zufall noch einmal.
'use strict';
(function () {
  // Kugeln je Figur: x, y, z, Radius (gemessen an der Figur; y oben, z nach vorn)
  // Schwerpunkt etwas tiefer als bei der leeren Figur: Er hat schwere Füße
  const S = [0, -0.10, 0.0], J = [0.33, 0.135, 0.33];
  const paar = (x, y, z, r) => [[x, y, z, r], [-x, y, z, r]];
  const KUGELN = [
    ...paar(0.24, -0.945, 0.37, 0.068), ...paar(0.462, -0.965, 0.31, 0.050), ...paar(0.33, -0.90, -0.19, 0.115), ...paar(0.38, -0.90, 0.05, 0.11),
    [0, -0.36, -0.02, 0.44], [0, -0.10, 0.12, 0.45], ...paar(0.12, -0.10, 0.10, 0.42), [0, 0.24, -0.02, 0.36],
    [0, 0.70, 0.03, 0.34], [0, 0.60, 0.50, 0.135], ...paar(0.62, 0.755, -0.03, 0.075), ...paar(0.705, 0.20, 0.32, 0.10), ...paar(0.60, 0.13, 0, 0.09),
    ...paar(0.375, 1.075, 0.25, 0.035), [0, 1.03, -0.31, 0.085],
    ...paar(0.20, -0.27, -0.555, 0.07), ...paar(0.20, 0.22, -0.575, 0.075), ...paar(0.24, 0.405, -0.47, 0.12), ...paar(0.13, 0.0, -0.61, 0.05),
    [0.385, -0.47, -0.36, 0.07], ...paar(0.25, -0.70, -0.02, 0.17)
  ].map(k => [k[0] - S[0], k[1] - S[1], k[2] - S[2], k[3]]);
  const RAND = 3.2, DT = 1 / 240, G = 17, NK = KUGELN.length;
  const drehen = (q, v, o) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); o[0] = v[0] + w * a + y * c - z * b; o[1] = v[1] + w * b + z * a - x * c; o[2] = v[2] + w * c + x * b - y * a; return o; };
  function koerper(p, v, w, q) { return { p, v, w, q, k: KUGELN.map(() => [0, 0, 0]), I: new Float64Array(9), ruhe: 0 }; }
  function stand(b) {
    for (let i = 0; i < NK; i++) drehen(b.q, KUGELN[i], b.k[i]);
    const e = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) { const a = [0, 0, 0]; a[i] = 1; drehen(b.q, a, e[i]); }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.I[r * 3 + c] = e[0][r] * e[0][c] / J[0] + e[1][r] * e[1][c] / J[1] + e[2][r] * e[2][c] / J[2];
  }
  const mal = (I, x, y, z) => [I[0] * x + I[1] * y + I[2] * z, I[3] * x + I[4] * y + I[5] * z, I[6] * x + I[7] * y + I[8] * z];
  function stoss(b, r, jx, jy, jz) { b.v[0] += jx; b.v[1] += jy; b.v[2] += jz; const d = mal(b.I, r[1] * jz - r[2] * jy, r[2] * jx - r[0] * jz, r[0] * jy - r[1] * jx); b.w[0] += d[0]; b.w[1] += d[1]; b.w[2] += d[2]; }
  function masse(b, r, n) { const c = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]], d = mal(b.I, c[0], c[1], c[2]); return 1 + c[0] * d[0] + c[1] * d[1] + c[2] * d[2]; }
  const tempo = (b, r, n) => (b.v[0] + b.w[1] * r[2] - b.w[2] * r[1]) * n[0] + (b.v[1] + b.w[2] * r[0] - b.w[0] * r[2]) * n[1] + (b.v[2] + b.w[0] * r[1] - b.w[1] * r[0]) * n[2];

  function rechne(start, federn) {
    const B = start.map(s => koerper(s.p.slice(), s.v.slice(), s.w.slice(), s.q.slice())), spur = [], klopfer = [];
    let schritt = 0, letzterTon = [-1, -1], beruehrt = false;
    B.forEach(stand);
    for (; schritt < 240 * 9; schritt++) {
      const K = [];
      for (let j = 0; j < 2; j++) {
        const b = B[j]; b.v[1] -= G * DT; b.boden = 0; b.nah = [];
        for (let i = 0; i < NK; i++) {
          const k = b.k[i], r = KUGELN[i][3], y = b.p[1] + k[1] - r;
          if (y < 0.03) b.nah.push([k[0], k[2]]);
          if (y < 0.004) { K.push({ a: b, j, r: [k[0], k[1] - r, k[2]], n: [0, 1, 0], t: -y }); b.boden++; }
          const x = b.p[0] + k[0], z = b.p[2] + k[2], d = Math.hypot(x, z);
          if (d > RAND - r && b.p[1] + k[1] < 1.2) { const nx = -x / d, nz = -z / d; K.push({ a: b, j, r: [k[0] - nx * r, k[1], k[2] - nz * r], n: [nx, 0, nz], t: d - RAND + r, glatt: 1 }); }
        }
      }
      beruehrt = false;
      const [a, b] = B, dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2];
      if (dx * dx + dy * dy + dz * dz < 6.6) for (let i = 0; i < NK; i++) for (let l = 0; l < NK; l++) {
        const p = a.k[i], q = b.k[l], ex = dx + q[0] - p[0], ey = dy + q[1] - p[1], ez = dz + q[2] - p[2], rs = KUGELN[i][3] + KUGELN[l][3], dd = ex * ex + ey * ey + ez * ez;
        if (dd < (rs + 0.012) * (rs + 0.012)) { beruehrt = true; if (dd < rs * rs && dd > 1e-8) { const d = Math.sqrt(dd), n = [-ex / d, -ey / d, -ez / d], ra = KUGELN[i][3], rb = KUGELN[l][3]; K.push({ a, b, j: 0, r: [p[0] - n[0] * ra, p[1] - n[1] * ra, p[2] - n[2] * ra], s: [q[0] + n[0] * rb, q[1] + n[1] * rb, q[2] + n[2] * rb], n, t: rs - d }); } }
      }
      for (const c of K) {
        c.u = tempo(c.a, c.r, c.n) - (c.b ? tempo(c.b, c.s, c.n) : 0); c.m = masse(c.a, c.r, c.n) + (c.b ? masse(c.b, c.s, c.n) : 0); c.j0 = 0;
        c.ziel = (c.u < -0.7 ? -c.u * federn : 0) + Math.min(1.2, Math.max(0, c.t - 0.006) * 22);
        if (c.u < -1.1 && (letzterTon[c.j] < 0 || schritt - letzterTon[c.j] > 14)) { letzterTon[c.j] = schritt; klopfer.push([schritt * DT, Math.min(1, -c.u / 7), c.b ? 1 : 0]); }
      }
      for (let it = 0; it < 10; it++) for (const c of K) {
        const un = tempo(c.a, c.r, c.n) - (c.b ? tempo(c.b, c.s, c.n) : 0), alt = c.j0; c.j0 = Math.max(0, alt + (c.ziel - un) / c.m); const d = c.j0 - alt, n = c.n;
        stoss(c.a, c.r, n[0] * d, n[1] * d, n[2] * d); if (c.b) stoss(c.b, c.s, -n[0] * d, -n[1] * d, -n[2] * d);
        const f = v => [v.v[0], v.v[1], v.v[2]], pv = (o, r) => [o.v[0] + o.w[1] * r[2] - o.w[2] * r[1], o.v[1] + o.w[2] * r[0] - o.w[0] * r[2], o.v[2] + o.w[0] * r[1] - o.w[1] * r[0]];
        const g = pv(c.a, c.r); if (c.b) { const h = pv(c.b, c.s); g[0] -= h[0]; g[1] -= h[1]; g[2] -= h[2]; }
        const gn = g[0] * n[0] + g[1] * n[1] + g[2] * n[2], tx = g[0] - gn * n[0], ty = g[1] - gn * n[1], tz = g[2] - gn * n[2], tl = Math.hypot(tx, ty, tz);
        if (tl > 1e-5) {
          const e = [tx / tl, ty / tl, tz / tl], mt = masse(c.a, c.r, e) + (c.b ? masse(c.b, c.s, e) : 0), jt = Math.min(tl / mt, (c.glatt ? 0.1 : 0.55) * c.j0 * 0.5);
          stoss(c.a, c.r, -e[0] * jt, -e[1] * jt, -e[2] * jt); if (c.b) stoss(c.b, c.s, e[0] * jt, e[1] * jt, e[2] * jt);
        }
      }
      let still = true;
      for (const b of B) {
        if (b.boden) { const s = Math.hypot(...b.w), d = Math.max(0, 1 - (0.35 + (s < 1.2 ? 2.4 : 0.5)) * DT); b.w[0] *= d; b.w[1] *= d; b.w[2] *= d; }
        for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * DT;
        const [x, y, z, w] = b.q, h = DT / 2, [u, v, t] = b.w;
        const q = [x + h * (u * w + v * z - t * y), y + h * (v * w + t * x - u * z), z + h * (t * w + u * y - v * x), w + h * (-u * x - v * y - t * z)], l = Math.hypot(...q); b.q = q.map(k => k / l); stand(b);
        b.ruhe = Math.hypot(...b.v) < 0.06 && Math.hypot(...b.w) < 0.08 ? b.ruhe + 1 : 0; if (b.ruhe < 50) still = false;
      }
      if (schritt % 4 === 0) spur.push([...B[0].p, ...B[0].q, ...B[1].p, ...B[1].q]);
      if (still) break;
    }
    return { spur, klopfer, dauer: schritt * DT, still: schritt < 240 * 9, beruehrt, B };
  }
  // Steht der Troll von allein? Schwerpunkt muss sicher über der Auflagefläche liegen.
  function standfest(b) {
    const w = b.nah.map(p => Math.atan2(p[1], p[0])).sort((x, y) => x - y); if (w.length < 3) return false;
    for (let i = 0; i < 36; i++) { const x = Math.cos(i / 36 * 6.2832), z = Math.sin(i / 36 * 6.2832); if (Math.max(...b.nah.map(p => p[0] * x + p[1] * z)) < 0.025) return false; }
    return true;
  }
  // Lage aus der Richtung bestimmen: Welche Seite der Figur zeigt nach oben?
  const oben = q => { const [x, y, z, w] = q; return [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)]; };
  const T = { KUGELN, RAND, rechne, oben, standfest };
  // So hält die Hand die Trolle vor dem Wurf: aufrecht, leicht zueinander gedreht
  T.HAND = [-1, 1].map(s => ({ p: [s * 1.0, 2.9, 3.0], q: [0, Math.sin(-s * 0.14), 0, Math.cos(-s * 0.14)] }));
  // kraft 0..1 und drall -1..1 stellt der Spieler ein: Kraft = Weite, Höhe und Tempo des Saltos, Drall = Schraube und Bogen zur Seite.
  // Der Rest bleibt Zufall, damit keine Einstellung eine Lage sicher macht (Zählung in werkzeuge/trollsalto-pruefen.js).
  T.start = (kraft, drall, z) => [-1, 1].map((s, i) => ({
    p: T.HAND[i].p, q: T.HAND[i].q,
    v: [s * 0.25 + drall * 1.1 + (z() - 0.5) * 0.9, 2.2 + kraft * 2.6 + z() * 0.7, -2.5 - kraft * 2.1 - z() * 0.6],
    w: [-3 - kraft * 7 + (z() - 0.5) * 21, drall * 9 + (z() - 0.5) * 12, -drall * 7 + (z() - 0.5) * 18]
  }));
  // Lage erkennen: Es gibt genau diese Ruhelagen (gemessen). Passt keine eindeutig, gilt der Wurf nicht und wird neu gerechnet.
  const RUHE = [['seite', 0.82, 0.09, 0.57], ['seite', -0.81, 0, 0.59], ['seite', -0.93, 0.18, 0.31], ['bauch', 0.25, 0.08, -0.965], ['bauch', -0.25, 0.08, -0.965], ['bauch', 0, 0.1, -0.995], ['ruecken', 0, 0.12, 0.993], ['ruecken', 0.29, 0.05, 0.955], ['ruecken', -0.29, 0.05, 0.955], ['lehnt', 0, 0.46, 0.888], ['stand', 0, 1, 0], ['kopf', 0, -1, 0]];
  T.lage = q => { const u = oben(q); let name = null, best = 0; for (const r of RUHE) { const c = (u[0] * r[1] + u[1] * r[2] + u[2] * r[3]) / Math.hypot(r[1], r[2], r[3]); if (c > best) { best = c; name = r[0]; } } return best > 0.985 ? name : null; };
  T.versuch = (kraft, drall, z) => {       // ein Rechenversuch, null = Lage nicht eindeutig
    const e = rechne(T.start(kraft, drall, z), 0.32), l = e.B.map(b => T.lage(b.q));
    return e.still && l[0] && l[1] && e.B.every(standfest) ? { spur: e.spur, klopfer: e.klopfer, dauer: e.dauer, lagen: l, kuscheln: e.beruehrt } : null;
  };
  T.wurf = (kraft, drall, z) => { for (let n = 1; ; n++) { const w = T.versuch(kraft, drall, z); if (w) { w.versuche = n; return w; } if (n > 200) return { spur: [], klopfer: [], dauer: 0, lagen: [null, null], kuscheln: false, versuche: n, unklar: true }; } };
  if (typeof module !== 'undefined') module.exports = T; else (window.TS = window.TS || {}).Wurf = T;
})();
