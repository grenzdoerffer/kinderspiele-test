// Würfelkörper und Wurf als echte Bewegung (Schwerkraft, Aufprall, Reibung). Ohne Oberfläche, läuft auch in node.
// Das Ergebnis kommt NIE von hier, sondern aus logik.js: Der Körper rollt frei, danach wird er vor dem ersten Bild
// so gedreht (nur Drehungen, bei denen der Körper genau auf sich selbst fällt), dass die gezogene Zahl oben liegt.
// Achsen: y nach oben, z zum Betrachter, Quaternionen als [x, y, z, w].
(function (welt) {
  'use strict';
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mal = (a, s) => [a[0] * s, a[1] * s, a[2] * s], punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const laenge = a => Math.sqrt(punkt(a, a)), norm = a => mal(a, 1 / laenge(a));
  const qmal = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qnorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]); return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const qdreh = (q, v) => { const t = mal(kreuz(q, v), 2); return plus(plus(v, mal(t, q[3])), kreuz(q, t)); };
  const qachse = (a, w) => { const s = Math.sin(w / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(w / 2)]; };
  const qgegen = q => [-q[0], -q[1], -q[2], q[3]];
  // Drehung aus zwei rechtwinkligen Richtungspaaren: (a, b) -> (c, d)
  function qpaar(a, b, c, d) {
    const e = kreuz(a, b), f = kreuz(c, d), m = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.push(c[i] * a[j] + d[i] * b[j] + f[i] * e[j]);
    const s = m[0] + m[4] + m[8]; let q;
    if (s > 0) { const r = Math.sqrt(s + 1) * 2; q = [(m[7] - m[5]) / r, (m[2] - m[6]) / r, (m[3] - m[1]) / r, r / 4]; }
    else if (m[0] > m[4] && m[0] > m[8]) { const r = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [r / 4, (m[1] + m[3]) / r, (m[2] + m[6]) / r, (m[7] - m[5]) / r]; }
    else if (m[4] > m[8]) { const r = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / r, r / 4, (m[5] + m[7]) / r, (m[2] - m[6]) / r]; }
    else { const r = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / r, (m[5] + m[7]) / r, r / 4, (m[3] - m[1]) / r]; }
    return qnorm(q);
  }

  // --- Körper ---------------------------------------------------------------
  const G = (1 + Math.sqrt(5)) / 2;
  function ecken(n) {
    const v = [], pm = [-1, 1];
    if (n === 4) return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    if (n === 6) { for (const x of pm) for (const y of pm) for (const z of pm) v.push([x, y, z]); return v; }
    if (n === 8) return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (n === 10) {
      const c = 0.112, cos = Math.cos(Math.PI / 5), h = c * (1 + cos) / (1 - cos);   // so liegen alle vier Ecken einer Seite in einer Ebene
      for (let k = 0; k < 10; k++) v.push([Math.cos(k * Math.PI / 5), k % 2 ? -c : c, Math.sin(k * Math.PI / 5)]);
      v.push([0, h, 0], [0, -h, 0]); return v;
    }
    if (n === 12) {
      for (const x of pm) for (const y of pm) { for (const z of pm) v.push([x, y, z]); v.push([0, x / G, y * G], [x / G, y * G, 0], [y * G, 0, x / G]); }
      return v;
    }
    for (const x of pm) for (const y of pm) v.push([0, x, y * G], [x, y * G, 0], [y * G, 0, x]);
    return v;
  }
  // Umkreis und Kantenrundung: alle Würfel wirken etwa gleich groß, der Sechser hat Kantenlänge 1
  const MASS = { 4: [0.98, 0.07], 6: [Math.sqrt(3) / 2, 0.13], 8: [0.84, 0.07], 10: [0.84, 0.06], 12: [0.80, 0.06], 20: [0.82, 0.055] };

  function bauen(n) {
    let v = ecken(n); const R = Math.max.apply(null, v.map(laenge)); v = v.map(p => mal(p, MASS[n][0] / R));
    // Seiten: jede Ebene durch drei Ecken, die alle anderen auf einer Seite hat
    const seiten = [];
    for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) for (let c = b + 1; c < v.length; c++) {
      let nn = kreuz(minus(v[b], v[a]), minus(v[c], v[a])); if (laenge(nn) < 1e-9) continue;
      nn = norm(nn); let d = punkt(nn, v[a]); if (d < 0) { nn = mal(nn, -1); d = -d; }
      if (v.some(p => punkt(p, nn) > d + 1e-6) || seiten.some(s => punkt(s.n, nn) > 0.99999)) continue;
      const e = v.map((p, i) => i).filter(i => punkt(v[i], nn) > d - 1e-6);
      const m = mal(e.reduce((s, i) => plus(s, v[i]), [0, 0, 0]), 1 / e.length), u = norm(minus(v[e[0]], m)), w = kreuz(nn, u);
      e.sort((i, j) => Math.atan2(punkt(minus(v[i], m), w), punkt(minus(v[i], m), u)) - Math.atan2(punkt(minus(v[j], m), w), punkt(minus(v[j], m), u)));
      seiten.push({ n: nn, h: d, ecken: e });
    }
    const h = seiten[0].h;
    // "oben" auf jeder Seite: Richtung zu einer Ecke (Sechser: zu einer Kante, Zehner: zur Spitze)
    seiten.forEach(s => {
      const mitte = mal(s.n, s.h);
      const ziel = n === 6 ? mal(plus(v[s.ecken[0]], v[s.ecken[1]]), 0.5) : v[n === 10 ? s.ecken.find(i => i > 9) : s.ecken[0]];
      const r = minus(ziel, mitte); s.auf = norm(minus(r, mal(s.n, punkt(r, s.n))));
    });
    // Drehungen, die den Körper auf sich selbst abbilden
    const gruppe = [], gleich = q => v.every(p => { const d = qdreh(q, p); return v.some(o => laenge(minus(o, d)) < 1e-4); });
    seiten.forEach(s => {
      const k = s.ecken.length;
      for (let j = 0; j < k; j++) {
        const q = qpaar(seiten[0].n, seiten[0].auf, s.n, qdreh(qachse(s.n, j * 2 * Math.PI / k), s.auf));
        if (gleich(q)) gruppe.push(q);
      }
    });
    const K = { form: n, ecken: v, seiten: seiten, h: h, r: MASS[n][1], gruppe: gruppe, wert: [] };
    beschriften(K);
    return K;
  }

  // Zahlen verteilen: gegenüberliegende Seiten ergeben immer dieselbe Summe, große und kleine liegen gemischt.
  function beschriften(K) {
    const n = K.form, S = K.seiten;
    if (n === 4) { K.eckwert = [1, 2, 3, 4]; K.lage = {}; K.ecken.forEach((e, i) => { const s = S.find(s => s.ecken.indexOf(i) >= 0), a = mal(e, 1 / laenge(e)); K.lage[i + 1] = { oben: a, auf: norm(mal(minus(s.n, mal(a, punkt(a, s.n))), -1)) }; }); return; }
    if (n === 6) {   // 1, 2, 3 gegen den Uhrzeigersinn um ihre gemeinsame Ecke, wie bei gekauften Würfeln
      const A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      S.forEach((s, i) => A.forEach((a, k) => { const d = punkt(s.n, a); if (d > 0.9) K.wert[i] = k + 1; if (d < -0.9) K.wert[i] = 6 - k; }));
    } else {
      const gegen = S.map(s => S.findIndex(o => punkt(o.n, s.n) < -0.999)), paare = S.map((s, i) => i).filter(i => i < gegen[i]);
      const nah = S.map((s, i) => S.map((o, j) => j).filter(j => j !== i && s.ecken.filter(e => S[j].ecken.indexOf(e) >= 0).length === 2));
      let saat = 7, best = 1e9; const zufall = () => (saat = saat * 16807 % 2147483647) / 2147483647;
      for (let t = 0; t < 400; t++) {
        const w = []; const zahlen = paare.map((p, i) => i + 1).sort(() => 0);
        for (let i = zahlen.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)), x = zahlen[i]; zahlen[i] = zahlen[j]; zahlen[j] = x; }
        paare.forEach((p, i) => { const g = zufall() < 0.5; w[p] = g ? n + 1 - zahlen[i] : zahlen[i]; w[gegen[p]] = n + 1 - w[p]; });
        const k = S.reduce((s, x, i) => { const d = nah[i].reduce((a, j) => a + w[j], w[i]) / (nah[i].length + 1) - (n + 1) / 2; return s + d * d; }, 0);
        if (k < best) { best = k; K.wert = w; }
      }
    }
    K.lage = {};
    S.forEach((s, i) => { K.lage[K.wert[i]] = { oben: s.n, auf: s.auf }; });
  }
  const lager = {};
  // Münze: flache Scheibe, Seite 1 oben, Seite 2 unten; einzige Drehung in sich ist das Wenden
  const MUENZE = { form: 2, R: 0.72, h: 0.075, r: 0.075, ecken: [[0.72, 0, 0]], gruppe: [[0, 0, 0, 1], [0, 0, 1, 0]], wert: [1, 2],
    seiten: [{ n: [0, 1, 0], h: 0.075, auf: [0, 0, -1], ecken: [] }, { n: [0, -1, 0], h: 0.075, auf: [0, 0, -1], ecken: [] }], lage: { 1: { oben: [0, 1, 0], auf: [0, 0, -1] }, 2: { oben: [0, -1, 0], auf: [0, 0, -1] } } };
  const koerper = n => n === 2 ? MUENZE : lager[n] || (lager[n] = bauen(n));
  // Münzwurf: fliegt hoch, überschlägt sich, tickt noch einmal auf und kippelt aus
  function muenzbahn(richtung) {
    const M = MUENZE, flug = Math.round(zz(46, 54)), rest = 26, N = flug + rest, weit = zz(4.5, 6.5), hoch = zz(2.2, 3), seit = zz(-0.8, 0.8), dreh = Math.floor(zz(3, 6)) * 2 * Math.PI, schief = qachse([0, 1, 0], zz(-0.15, 0.15)), z = [];
    for (let i = 0; i <= N; i++) {
      const t = Math.min(1, i / flug), s = Math.max(0, (i - flug) / rest), a = i < flug ? (1 - t) * dreh + 0.3 * t : 0.3 * Math.cos(s * 13) * (1 - s) * (1 - s);
      const y = M.h + M.R * Math.abs(Math.sin(a)) + (i < flug ? 4 * hoch * t * (1 - t) + 1.2 * (1 - t) : 0.7 * Math.max(0, s * (0.45 - s)) * 4), weg = Math.pow(1 - i / N, 1.25);
      z.push({ p: [seit * weg, y, -richtung * weit * weg], q: qmal(schief, qachse([1, 0, 0], i === N ? 0 : a * -richtung)) });
    }
    return z;
  }

  // Welche Zahl gilt bei dieser Lage? (oberste Seite, beim Vierer die oberste Ecke)
  function ablesen(n, q) {
    const L = koerper(n).lage; let best = -2, wert = 0;
    Object.keys(L).forEach(w => { const y = qdreh(q, L[w].oben)[1]; if (y > best) { best = y; wert = +w; } });
    return { wert: wert, gerade: best };
  }
  // Drehung in sich selbst, die "wert" nach oben bringt und die Schrift möglichst aufrecht stellt
  function drehung(n, ende, wert) {
    const K = koerper(n), L = K.lage[wert]; let best = -9, aus = null;
    K.gruppe.forEach(g => { const q = qmal(ende, g); if (qdreh(q, L.oben)[1] < 0.99) return; const a = -qdreh(q, L.auf)[2]; if (a > best) { best = a; aus = g; } });
    return aus;
  }
  // Ruhelage ohne Wurf (am Anfang, bei "Bewegung reduzieren")
  const ruhe = (n, wert, schief) => { const L = koerper(n).lage[wert], a = schief || 0; return qpaar(L.oben, L.auf, [0, 1, 0], [Math.sin(a), 0, -Math.cos(a)]); };

  // --- Wurf -----------------------------------------------------------------
  const DT = 1 / 300, SCHWER = 34, FEDER = 0.34, REIB = 0.42, BILD = 6.5;   // Rechenschritte je Bild (1/60 s), etwas schneller als in echt: niemand will warten
  const ZAEH = { 4: 1, 6: 3, 8: 2, 10: 4, 12: 7, 20: 9 };   // Rollwiderstand des Filzes: rundere Körper rollten sonst viel zu weit
  const zz = (a, b) => a + Math.random() * (b - a);
  function versuch(n, richtung) {
    const K = koerper(n), r = K.r, innen = K.ecken.map(e => mal(e, (K.h - r) / K.h)), I = 0.42 * Math.pow(laenge(K.ecken[0]), 2) * (n === 4 ? 0.6 : 0.9);
    let p = [0, zz(1.3, 2.2), 0], v = [zz(-0.7, 0.7), zz(-1, 1.5), zz(8.5, 11) * richtung];
    let q = qnorm([zz(-1, 1), zz(-1, 1), zz(-1, 1), zz(-1, 1)]), w = [zz(9, 17) * richtung, zz(-5, 5), zz(-5, 5)];
    const bilder = []; let still = 0;
    for (let s = 0; s < 800; s++) {
      if (s >= bilder.length * BILD) bilder.push({ p: p, q: q });
      v = plus(v, [0, -SCHWER * DT, 0]);
      const k = [];
      for (const e of innen) { const a = qdreh(q, e), tief = r - (p[1] + a[1]); if (tief > 0) { const o = [a[0], a[1] - r, a[2]], vy = v[1] + kreuz(w, o)[1]; k.push({ o: o, tief: tief, soll: vy < -1.2 ? -vy * FEDER : 0, jn: 0, jx: 0, jz: 0 }); } }
      const stoss = (c, j) => { v = plus(v, j); w = plus(w, mal(kreuz(c.o, j), 1 / I)); };
      const masse = (o, a) => { const c = kreuz(o, a); return 1 / (1 + punkt(c, c) / I); };
      for (let it = 0; it < 8 && k.length; it++) for (const c of k) {
        let u = plus(v, kreuz(w, c.o)), alt = c.jn;
        c.jn = Math.max(0, alt + (c.soll + Math.max(0, c.tief - 0.004) * 30 - u[1]) * masse(c.o, [0, 1, 0])); stoss(c, [0, c.jn - alt, 0]);
        u = plus(v, kreuz(w, c.o)); const g = REIB * c.jn, ax = c.jx, az = c.jz;
        c.jx = Math.max(-g, Math.min(g, ax - u[0] * masse(c.o, [1, 0, 0]))); c.jz = Math.max(-g, Math.min(g, az - u[2] * masse(c.o, [0, 0, 1])));
        stoss(c, [c.jx - ax, 0, c.jz - az]);
      }
      if (k.length) w = mal(w, 1 - (ZAEH[n] + (laenge(w) < 4 ? 9 : 0)) * DT);
      p = plus(p, mal(v, DT)); q = qnorm(plus4(q, qmal([w[0], w[1], w[2], 0], q), DT / 2));
      still = laenge(v) < 0.25 && laenge(w) < 0.5 && k.length > 2 ? still + 1 : 0;
      if (still > 10) return { bilder: bilder, p: p, q: q };
    }
    return null;
  }
  const plus4 = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s, a[3] + b[3] * s];
  function mische(a, b, t) { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return qnorm([0, 1, 2, 3].map(i => a[i] * (1 - t) + b[i] * s * t)); }

  // Ein brauchbarer Wurf: endet flach, dauert angenehm lang, läuft ziemlich gerade, Zahl fast aufrecht.
  // Ergebnis: Bilder mit Ort relativ zum Endpunkt.
  function wurfbahn(n, richtung) {
    if (n === 2) return muenzbahn(richtung);
    const K = koerper(n), eins = K.lage[1];
    for (let t = 0; t < 400; t++) {
      const b = versuch(n, richtung); if (!b || b.bilder.length < 40 || b.bilder.length > 95) continue;
      const oben = ablesen(n, b.q); if (oben.gerade < 0.9995) continue;
      const g = drehung(n, b.q, 1); if (!g) continue;
      const a = qdreh(qmal(b.q, g), eins.auf), schief = Math.atan2(a[0], -a[2]);
      if (Math.abs(schief) > 0.3) continue;
      // ganze Bahn um die Hochachse drehen, bis nur eine kleine natürliche Schräge bleibt
      const dreh = qachse([0, 1, 0], schief + zz(-0.1, 0.1)), ende = qmal(dreh, b.q), z = [];
      const start = qdreh(dreh, minus(b.bilder[0].p, b.p));
      if (Math.abs(start[2]) < 4 || Math.abs(start[0]) > Math.abs(start[2]) * 0.3) continue;
      // letzter Rest Wackeln: in den letzten Bildern genau auf die flache Lage führen
      const o = qdreh(ende, K.lage[oben.wert].oben), ach = kreuz(o, [0, 1, 0]), l = laenge(ach);
      const flach = l > 1e-7 ? qmal(qachse(mal(ach, 1 / l), Math.asin(Math.min(1, l))), ende) : ende;
      const hoehe = K.h, N = b.bilder.length;
      b.bilder.forEach((x, i) => { const d = qdreh(dreh, minus(x.p, b.p)), f = Math.max(0, (i - (N - 9)) / 8); z.push({ p: [d[0], x.p[1] * (1 - f) + hoehe * f, d[2]], q: mische(qmal(dreh, x.q), flach, f) }); });
      z.push({ p: [0, hoehe, 0], q: flach });
      return z;
    }
    return null;
  }
  // Vorrat, damit beim Tippen nichts gerechnet werden muss
  const vorrat = {}, VORRAT = 10;
  const fach = (n, r) => vorrat[n + '|' + r] || (vorrat[n + '|' + r] = []);
  function auffuellen(n, r) { const f = fach(n, r); if (f.length >= VORRAT) return false; const b = wurfbahn(n, r); if (b) f.push(b); return !!b; }
  function nimm(n, r) { const f = fach(n, r); if (!f.length) auffuellen(n, r); return f.length ? f.splice(Math.floor(Math.random() * f.length), 1)[0] : null; }

  welt.Koerper = { koerper: koerper, ablesen: ablesen, drehung: drehung, ruhe: ruhe, wurfbahn: wurfbahn, auffuellen: auffuellen, nimm: nimm, qmal: qmal, qdreh: qdreh, plus: plus, minus: minus, mal: mal, norm: norm, kreuz: kreuz, punkt: punkt, laenge: laenge };
})(typeof window !== 'undefined' ? window : globalThis);
