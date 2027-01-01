// Die drei Aufgaben in der Kristallhöhle: Klangkristalle, Lichtstrahl, Lorenfahrt.
// Oben die Regeln (ohne Bild, werden von ritt.js aufgerufen), unten das Bild dazu (wird von spiel.js aufgerufen).
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v, misch = (a, b, t) => a + (b - a) * t, sanft = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wi = a => Math.atan2(Math.sin(a), Math.cos(a)), weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), v3 = (x, y, z) => new T.Vector3(x, y, z);
  const STUFEN = {
    leicht: { klang: [0, 1, 3, 5], anfang: 2, runden: 3, takt: .95, fehler: 0, hilfe: 5, knoten: [0, 1, 4], dreh: .75, breit: .075, ruhe: 0, strahlZeit: 0, lore: 11.5, reihe: [2, 4], luecke: 1.7, anteil: .5, oben: .15 },
    mittel: { klang: [0, 1, 2, 4, 5], anfang: 3, runden: 4, takt: .78, fehler: 4, hilfe: 11, knoten: [0, 1, 2, 4], dreh: .85, breit: .062, ruhe: .22, strahlZeit: 0, lore: 14, reihe: [2, 5], luecke: 1.15, anteil: .65, oben: .28 },
    schwer: { klang: [0, 1, 2, 3, 4, 5], anfang: 4, runden: 5, takt: .60, fehler: 4, hilfe: 0, knoten: [0, 1, 2, 3, 4], dreh: 1.0, breit: .046, ruhe: .30, strahlZeit: 150, lore: 17, reihe: [2, 6], luecke: .85, anteil: .8, oben: .34 }
  };
  const ART = { klang: 1, strahl: 1, lore: 1 };

  // ---------- Orte ----------
  // Klangkristalle stehen im Kreis; die Lücke zeigt zum Eingangstor
  const klangPlatz = i => { const b = B.L.BUEHNE, a = b.w + Math.PI + (i - 2.5) * .86; return { x: b.x + Math.sin(a) * b.r, z: b.z + Math.cos(a) * b.r }; };
  const knoten = i => { const q = B.L.KNOTEN[i]; return { x: q[0], z: q[1], y: B.hoehe(q[0], q[1]) + 3.1 }; };
  const quelle = () => ({ x: B.L.SEE.x, z: B.L.SEE.z, y: 9 }), ausgang = () => { const t = B.L.TORE[0]; return { x: t.x, z: t.z - 1, y: t.h + 5.2 }; }, zuW = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
  // Gleis: geschlossene Runde, nie unter dem Boden. Stützstellen im gleichen Abstand
  let gleis = null, GS = .8;
  function bahn() {
    if (gleis) return gleis; const c = new T.CatmullRomCurve3(B.L.GLEIS.map(q => v3(q[0], q[1] === null ? B.hoehe(q[0], q[2]) + .4 : q[1], q[2])), true, 'centripetal'), l = c.getLength(), n = Math.round(l / GS); c.arcLengthDivisions = 1200; c.updateArcLengths(); let p = c.getSpacedPoints(n).slice(0, n);
    for (let r = 0; r < 30; r++) { const y = p.map(q => q.y); p.forEach((q, i) => { const m = Math.max(B.hoehe(q.x, q.z), -.3) + .38; q.y = Math.max(m, (y[(i + n - 1) % n] + y[i] * 2 + y[(i + 1) % n]) / 4); }); }
    const L = n * GS; return gleis = { p, n, l: L, bei(s, a) { s = ((s % L) + L) % L / GS; const i = Math.floor(s) % n, t = s - Math.floor(s), u = p[i], v = p[(i + 1) % n]; return (a || v3()).set(misch(u.x, v.x, t), misch(u.y, v.y, t), misch(u.z, v.z, t)); } };
  }
  const RA = v3(), RB = v3();
  function lage(s) { const g = bahn(); g.bei(s - 1.1, RA); g.bei(s + 1.1, RB); const dx = RB.x - RA.x, dy = RB.y - RA.y, dz = RB.z - RA.z, h = Math.hypot(dx, dz); return { x: (RA.x + RB.x) / 2, y: (RA.y + RB.y) / 2, z: (RA.z + RB.z) / 2, w: Math.atan2(-dx, -dz), n: Math.atan2(dy, h) }; }
  // Reihen aus Lichtkristallen: links, rechts oder oben, unterschiedlich lang
  function reihen(S) {
    const l = [], L = bahn().l, ab = S.lore * .24; let s = S.lore * 2.6, alt = 0; while (s < L - S.lore * 2.4) { let seite = Math.random() < S.oben ? 0 : Math.random() < .5 ? -1 : 1; if (seite === alt && Math.random() < .7) seite = seite ? -seite : 1; alt = seite; const n = S.reihe[0] + Math.floor(Math.random() * (S.reihe[1] - S.reihe[0] + 1)); for (let i = 0; i < n && s < L - S.lore * 2.2; i++) { l.push({ s, seite, i, n, da: 0 }); s += ab; } s += S.lore * S.luecke; } return l;
  }

  function beginn(z, art) {
    const S = STUFEN[z.stufe], q = { art, zeit: 0, eigen: true, S };
    if (art === 'klang') { q.k = S.klang.map(i => Object.assign({ i, los: true }, klangPlatz(i))); q.folge = []; for (let i = 0; i < S.anfang; i++) neuerTon(q); q.i = 0; q.runde = 0; q.fehler = 0; q.phase = 'pause'; q.t = -.6; }
    else if (art === 'strahl') { q.k = S.knoten.map(knoten); const Z = q.k.concat([ausgang()]); q.k.forEach((k, i) => { k.soll = zuW(k, Z[i + 1]); k.w = k.soll + (Math.random() < .5 ? -1 : 1) * (1.2 + Math.random() * 1.3); k.weit = weit(k, Z[i + 1]); }); q.n = 0; q.ruhe = 0; q.zeig = 0; q.sinn = 1; }
    else { q.s = 0; q.v = 0; q.ab = { x: z.x, y: z.y, z: z.z, w: z.w }; q.ein = 0; q.lenk = 0; q.hoch = 0; q.dinge = reihen(S); q.ok = 0; q.e = { lenk: 0, sprung: false }; q.nick = 0; q.roll = 0; }
    return q;
  }
  function neuerTon(q) { const n = q.k.length; let k; do k = Math.floor(Math.random() * n); while (q.folge.length && k === q.folge[q.folge.length - 1]); q.folge.push(k); }

  function lenke(z, q, e, dt) {
    const n = Object.assign({}, e);
    if (q.art === 'klang') {
      n.sprung = n.sprungNeu = false; n.schneller = z.tempo < 7 && e.schneller;
      if (q.phase !== 'reiten') { const b = B.L.BUEHNE, d = Math.hypot(b.x - z.x, b.z - z.z), a = wi(zuW(z, b) - z.w); if (d > 2.2) { n.lenk = klemm(-a * 2.4, -1, 1); n.schneller = z.tempo < (Math.abs(a) > .8 ? 2.4 : Math.min(5.5, d * .9)); } else { n.lenk = 0; n.schneller = false; z.tempo = Math.max(0, z.tempo - dt * 9); } }
    } else if (q.art === 'strahl') { q.strahl = false; const d = q.nah; if (d) { n.sprung = n.sprungNeu = false; if (e.sprung && !z.luft) { n.schneller = false; n.lenk = 0; z.tempo = Math.max(0, z.tempo - dt * 14); if (!q.halt) { q.halt = true; if (z.stufe !== 'schwer') q.sinn = Math.sign(wi(d.soll - d.w)) || 1; } q.strahl = true; } else q.halt = false; } }
    else { q.e.lenk = e.lenk; q.e.sprung = e.sprung; }
    return n;
  }

  function schritt(z, q, dt, ende, melde) {
    const S = q.S;
    if (q.art === 'klang') {
      const b = B.L.BUEHNE, d = Math.hypot(b.x - z.x, b.z - z.z); q.ziel = d > b.r + 6 ? b : null; q.t += dt; q.singt = -1;
      for (const k of q.k) if (!k.los && weit(k, z) > 4.4) k.los = true;
      if (q.phase === 'pause') { if (q.t > 1.1 && d < 4) { q.phase = 'hoeren'; q.t = 0; q.j = -1; melde('hoerzu', q.runde); } }
      else if (q.phase === 'hoeren') { const j = Math.floor((q.t - .7) / S.takt); if (j !== q.j && j >= 0) { q.j = j; if (j < q.folge.length) melde('klang', q.k[q.folge[j]].i); else { q.phase = 'reiten'; q.t = 0; q.i = 0; q.k.forEach(k => { k.los = true; }); melde('nachreiten'); } } }
      else {
        const soll = q.folge[q.i]; q.hilfe = S.hilfe && q.t > S.hilfe ? q.k[soll] : null; if (q.hilfe) q.ziel = q.hilfe;
        for (let j = 0; j < q.k.length; j++) { const k = q.k[j]; if (!k.los || (q.i && j === q.folge[q.i - 1]) || weit(k, z) > (j === q.folge[q.i] ? 3.1 : 2.5) || Math.abs(wi(zuW(z, k) - z.w)) > (j === q.folge[q.i] ? .95 : .42)) continue; k.los = false; q.t = 0;
          if (j === soll) { q.i++; melde('klang', k.i); if (q.i === q.folge.length) { q.runde++; q.phase = 'pause'; q.t = -.5; if (q.runde >= S.runden) { ende(true, { ok: q.folge.length, folge: q.folge.map(f => q.k[f].i) }); return; } melde('melodieFertig', q.runde); neuerTon(q); } }
          else { q.fehler++; melde('falsch', k.i); if (S.fehler && q.fehler >= S.fehler) { ende(false, { grund: 'klang' }); return; } q.phase = 'pause'; q.t = -.2; } break; }
      }
      if (q.zeit > 480) ende(false, { grund: 'zeit' });
    } else if (q.art === 'strahl') {
      const k = q.k[q.n]; q.ziel = k; const a = weit(k, z); q.nah = a < 8.5 && Math.abs(z.y + 3 - k.y) < 5 ? k : null; if (!q.nah) q.strahl = false; q.zeig = Math.max(0, q.zeig - dt);
      if (q.strahl) k.w += q.sinn * S.dreh * dt; q.ab = Math.abs(wi(k.soll - k.w)); q.ruhe = q.ab < S.breit && a < 14 ? q.ruhe + dt : 0;
      if (q.ruhe > 0 && q.ruhe >= S.ruhe) { k.w = k.soll; k.fest = true; q.ruhe = 0; q.halt = true; q.nah = null; q.strahl = false; q.n++; q.zeig = 1.9; q.zuletzt = k; melde('trifft', q.n); if (q.n === q.k.length) { ende(true, {}); return; } }
      if (S.strahlZeit) { q.rest = S.strahlZeit - q.zeit; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } else if (q.zeit > 480) ende(false, { grund: 'zeit' });
    } else fahrt(z, q, dt, ende, melde);
  }
  // Die Lore fährt von selbst. Lehnen fängt die Kristalle an der Seite, Hoch die Kristalle oben.
  function fahrt(z, q, dt, ende, melde) {
    const S = q.S, L = bahn().l; q.lenk += (q.e.lenk - q.lenk) * Math.min(1, dt * 9); q.hoch += ((q.e.sprung ? 1 : 0) - q.hoch) * Math.min(1, dt * 8);
    if (q.ein < 1) q.ein = Math.min(1, q.ein + dt / 1.3); else { const o = lage(q.s), rest = L - q.s, soll = S.lore * (1 + klemm(-o.n * 1.5, -.28, .38)) * Math.min(1, Math.max(.12, rest / (S.lore * 1.5))); q.v += klemm(soll - q.v, -9 * dt, 5.5 * dt); if (!q.los) { q.los = true; melde('abfahrt'); } q.s += q.v * dt; }
    const o = lage(q.s), v = lage(q.s + 5), t = sanft(0, 1, q.ein), kurve = wi(v.w - o.w); q.roll += (klemm(-kurve * q.v * .035, -.16, .16) - q.lenk * .10 - q.roll) * Math.min(1, dt * 5); q.nick = o.n * t;
    const quer = q.lenk * .42; z.x = misch(q.ab.x, o.x + Math.cos(o.w) * quer, t); z.z = misch(q.ab.z, o.z - Math.sin(o.w) * quer, t); z.y = misch(q.ab.y, o.y + .62, t) + Math.sin(t * Math.PI) * 1.5 + q.hoch * .95 * t; z.w = z.gl = q.ab.w + wi(o.w - q.ab.w) * t; z.tempo = q.v; z.vy = 0; z.luft = z.fliegt = z.nass = z.schwimmt = false; z.lenk = 0; z.boden = 0; q.lage = o;
    for (const d of q.dinge) if (!d.da && q.s >= d.s) { d.da = (d.seite ? q.lenk * d.seite > .5 : q.hoch > .5) ? 1 : -1; if (d.da > 0) { q.ok++; melde('fang', d); } }
    if (q.s >= L - .5) { const r = lage(0); z.x = r.x + Math.cos(r.w) * 3.4; z.z = r.z - Math.sin(r.w) * 3.4; z.y = B.boden(z.x, z.z, r.y + 2); z.tempo = 2; const von = q.dinge.length; ende(q.ok >= Math.ceil(von * S.anteil), { ok: q.ok, von, grund: 'lore' }); }
  }
  const TEXT = {
    klang: q => q.phase === 'reiten' ? 'Runde ' + (q.runde + 1) + ' von ' + q.S.runden + '  ·  Ton ' + Math.min(q.folge.length, q.i + 1) + ' von ' + q.folge.length : q.ziel ? 'Reite zu den Klangkristallen' : 'Hör gut zu',
    strahl: q => 'Kristall ' + Math.min(q.k.length, q.n + 1) + ' von ' + q.k.length + (q.S.strahlZeit ? '  ·  noch ' + Math.ceil(Math.max(0, q.rest)) + ' s' : ''),
    lore: q => q.ein < 1 ? 'Einsteigen' : q.ok + ' von ' + q.dinge.length + ' Kristallen  ·  du brauchst ' + Math.ceil(q.dinge.length * q.S.anteil)
  };
  const START_TEXT = { klang: 'Hör dir die Melodie an und reite sie nach', strahl: 'Reite zum leuchtenden Kristall und halte „Drehen“', lore: 'Halte links, rechts oder „Hoch“, um die Kristalle zu fangen' };
  // Taste rechts: Text oder null (Taste weg)
  const taste = q => q.art === 'lore' ? 'Hoch' : q.art === 'klang' ? null : q.nah ? 'Drehen' : '';

  // Fester Blick, damit man alle Klangkristalle oder den Lichtstrahl sieht: von, nach, Stärke 0 oder 1
  // Nach dem letzten Treffer: Blick über den Drehkristall zum Ausgang
  const schauEnde = () => { const k = knoten(4), t = B.L.TORE[0]; return { von: [k.x + 5, k.y + 3.4, k.z - 6], nach: [t.x, t.h + 6, t.z] }; };
  function schau(z, q) {
    if (q.art === 'klang') { if (q.phase !== 'hoeren') return null; const b = B.L.BUEHNE, s = Math.sin(b.w), c = Math.cos(b.w); return { von: [b.x + s * 23, b.y + 12.5, b.z + c * 23], nach: [b.x - s * 3, b.y + 1.2, b.z - c * 3] }; }
    if (q.art === 'strahl') { const k = q.zeig > 0 ? q.zuletzt : q.nah && (q.strahl || z.tempo < 2.5) ? q.nah : null; if (!k) return null; const s = Math.sin(k.soll), c = Math.cos(k.soll), x = k.x + s * 9 + c * 2.6, y = k.z + c * 9 - s * 2.6; return { von: [x, Math.max(k.y + 3.6, B.hoehe(x, y) + 2), y], nach: [k.x - s * 16, k.y + .2, k.z - c * 16] }; }
    return null;
  }

  // ================= Bild: feste Dinge, stehen immer in der Höhle =================
  const FARBEN = [[.04, .50, 1.0], [.02, .85, .42], [1.0, .74, .05], [1.0, .30, .03], [1.0, .08, .42], [.48, .12, 1.0]], HEX = ['#3aa8ff', '#2fe08a', '#ffd23a', '#ff7a2a', '#ff4a9a', '#9a5cff']; let D = null;
  function bau(o) {
    const { szene, stoff, hindernis, schein, UZ, HW } = o, L = B.L; gleis = null; D = { klang: [], knoten: [], U: { uT: UZ } }; const add = (g, m) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
    const holz = stoff('holz', '#8a6240', .7, {}), stein = stoff('fels', '#8f84a6', .5, { beule: .8 }), eisen = new T.MeshStandardMaterial({ color: '#8b8792', metalness: .85, roughness: .34 }), messing = new T.MeshStandardMaterial({ color: '#c99a4a', metalness: .95, roughness: .28 }); D.eisen = eisen; D.messing = messing;
    // Klangkristalle: je eine Gruppe in eigener Farbe auf einem Steinring
    for (let i = 0; i < 6; i++) { const p = klangPlatz(i), y = B.hoehe(p.x, p.z), S = HW.sammler(), uA = { value: 0 }, g = new T.Group(); for (let j = 0; j < 6; j++) { const a = j * 1.257 + i, e = j ? .62 : 0; HW.prisma(S, v3(Math.cos(a) * e, -.35, Math.sin(a) * e), v3(Math.cos(a) * (j ? .30 : 0), 1, Math.sin(a) * (j ? .30 : 0)).normalize(), j ? 1.5 + (j * 7 % 5) * .28 : 4.3, j ? .30 : .60, FARBEN[i]); }
      const k = add(S.geo(), HW.kristallStoff(uA)); k.receiveShadow = false; const s = schein(new T.Color(...FARBEN[i]), 9); s.position.y = 2; s.material.opacity = .15; const r = add(new T.TorusGeometry(1.35, .16, 10, 44), messing); r.rotation.x = Math.PI / 2; r.position.y = .10;
      const bo = new T.Mesh(new T.CircleGeometry(4.2, 40), new T.MeshBasicMaterial({ map: o.lichtBild, color: HEX[i], transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false })); bo.rotation.x = -Math.PI / 2; bo.position.y = .16; bo.renderOrder = 3; g.add(k, s, r, bo); g.position.set(p.x, y, p.z); szene.add(g); hindernis.push({ x: p.x, z: p.z, r: 1.3, y }); D.klang.push({ g, k, s, bo, uA, a: 0, x: p.x, z: p.z, y }); }
    // Drehkristalle: Doppelspitze, liegt in zwei goldenen Reifen auf einem Steinsockel
    L.KNOTEN.forEach((_, i) => { const p = knoten(i), y = B.hoehe(p.x, p.z), g = new T.Group(), d = new T.Group(), S = HW.sammler(), uA = { value: 0 }; HW.prisma(S, v3(0, 0, .25), v3(0, 0, -1), 2.1, .46, [.22, .55, 1]); HW.prisma(S, v3(0, 0, -.25), v3(0, 0, 1), 1.6, .46, [.50, .38, 1]); const mt = [];
      const pr = []; for (const [r, h] of [[1.15, -.5], [1.12, .22], [.92, .34], [.62, .9], [.50, 1.7], [.55, 2.05], [.74, 2.2], [.74, 2.36], [0.001, 2.38]]) pr.push(new T.Vector2(r, h)); const so = add(new T.LatheGeometry(pr, 26), stein), k = add(S.geo(), HW.kristallStoff(uA)); for (const q of [-.55, .45]) { mt.push(new T.TorusGeometry(.50, .055, 10, 32).translate(0, 0, q), new T.CylinderGeometry(.05, .07, .42, 10).translate(0, -.62, q)); } mt.push(new T.CylinderGeometry(.68, .68, .07, 32).translate(0, -.72, 0)); d.add(add(HW.eins(mt), messing), k);
      const s = schein('#bfe4ff', 5); s.material.opacity = .15; d.add(s); g.add(so); g.position.set(p.x, y, p.z); d.position.set(p.x, p.y, p.z); so.position.y = 0; d.rotation.y = i * 1.3; szene.add(g, d); hindernis.push({ x: p.x, z: p.z, r: 1.15, y }); D.knoten.push({ d, uA, s, a: 0 }); });
    // Gleis: zwei Schienen, Schwellen und Holzgerüst
    const G = bahn(), n = G.n, si = [], qu = []; for (let i = 0; i < n; i++) { const o_ = lage(i * GS); si.push(o_); qu.push([Math.cos(o_.w), -Math.sin(o_.w)]); }
    { const pos = [], ix = [], pf = [[-.045, 0], [-.045, .15], [.045, .15], [.045, 0]]; for (const s of [-.62, .62]) { const a0 = pos.length / 3; for (let i = 0; i <= n; i++) { const p = si[i % n], q = qu[i % n]; for (const [x, y] of pf) pos.push(p.x + q[0] * (s + x), p.y + y, p.z + q[1] * (s + x)); } for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = a0 + i * 4 + j, b = a + 4; ix.push(a, b, a + 1, a + 1, b, b + 1); } } let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); const m = eisen.clone(); m.side = T.DoubleSide; szene.add(add(g, m)); }
    const balken = []; const bal = (a, b, d, e) => { const r = v3().subVectors(b, a), l = r.length(), g = new T.BoxGeometry(d, l, e || d); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), r.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); balken.push(g); }, at = (i, s, y) => v3(si[i].x + qu[i][0] * s, y, si[i].z + qu[i][1] * s);
    for (let i = 0; i < n; i++) { if (i % 2 === 0) { const g = new T.BoxGeometry(2.0 + (i * 7 % 5) * .05, .13, .30); g.rotateX(si[i].n); g.rotateY(si[i].w); g.translate(si[i].x, si[i].y - .06, si[i].z); balken.push(g); }
      if (i % 7 === 0) { const bo = B.hoehe(si[i].x, si[i].z), h = si[i].y - bo; if (h < 1.1 || B.wegWeite(si[i].x, si[i].z) < 3.4) continue; const j = (i + 7) % n, u = si[i].y - .14; bal(at(i, -1.15, u - .12), at(i, 1.15, u - .12), .24); for (const s of [-1, 1]) { const f = at(i, s * (.95 + h * .11), 0); f.y = B.hoehe(f.x, f.z) - .4; bal(f, at(i, s * .82, u), .24); if (bo > -1.6 && h > 1.4) hindernis.push({ x: f.x, z: f.z, r: .3, y: f.y }); if (B.wegWeite(si[j].x, si[j].z) >= 3.4 && si[j].y - B.hoehe(si[j].x, si[j].z) > 1.1) bal(at(i, s * .82, u - .16), at(j, s * .82, si[j].y - .30), .16, .2); }
        for (let y = u - 2.6, k = 0; y > bo + .8 && y > -.2; y -= 2.6, k++) { const b1 = .82 + (u - y) * .11 + .1; bal(at(i, -b1, y), at(i, b1, y), .15); bal(at(i, (k % 2 ? -1 : 1) * b1, y), at(i, (k % 2 ? 1 : -1) * (b1 - .28), Math.min(u, y + 2.6)), .11); } } }
    szene.add(add(HW.eins(balken), holz));
    // Zwei Loren: vorn das Pferd, hinten das Fohlen. Dazu ein Prellbock mit Laterne am Bahnhof
    const lore = (l, b, h) => { const g = new T.Group(), kasten = new T.Group(), li = [], ei = []; const br = (x, y, z, sx, sy, sz, rz) => { const q = new T.BoxGeometry(sx, sy, sz); if (rz) q.rotateZ(rz); q.translate(x, y, z); li.push(q); }, ba = (x, y, z, sx, sy, sz, rz) => { const q = new T.BoxGeometry(sx, sy, sz); if (rz) q.rotateZ(rz); q.translate(x, y, z); ei.push(q); };
      br(0, .52, 0, b, .10, l); const lat = 3; for (const s of [-1, 1]) for (let i = 0; i < lat; i++) { const y = .66 + (i + .5) * h / lat; br(s * (b / 2 + i * .05 + .03), y, 0, .07, h / lat - .02, l + .06, -s * .14); br(0, y, s * (l / 2 + .02), b + i * .10 + .08, h / lat - .02, .07); }
      for (const s of [-1, 1]) { for (const z of [-l / 2 + .10, 0, l / 2 - .10]) ba(s * (b / 2 + .13), .62 + h / 2, z, .05, h + .12, .11, -s * .14); ba(s * (b / 2 + .16), .68 + h, 0, .09, .06, l + .2); ba(0, .68 + h, s * (l / 2 + .04), b + .30, .06, .09); ba(s * .42, .40, 0, .12, .16, l + .1); } ba(0, .40, -l / 2 - .16, .16, .14, .26); ba(0, .40, l / 2 + .16, .16, .14, .26);
      const rad = [], R_ = new T.LatheGeometry([[.05, -.07], [.30, -.07], [.31, -.05], [.25, -.04], [.24, .06], [.18, .05], [.07, .02], [.05, .08]].map(q => new T.Vector2(q[0], q[1])), 26); R_.rotateZ(Math.PI / 2); for (const z of [-l * .31, l * .31]) { const te = []; for (const s of [-1, 1]) { const m = R_.clone(); if (s > 0) m.rotateY(Math.PI); te.push(m.translate(s * .60, 0, 0)); for (let k = 0; k < 5; k++) te.push(new T.BoxGeometry(.03, .40, .05).rotateX(k * .628).translate(s * .60, 0, 0)); } te.push(new T.CylinderGeometry(.04, .04, 1.2, 8).rotateZ(Math.PI / 2)); const a = add(HW.eins(te), D.eisen); a.position.set(0, .39, z); g.add(a); rad.push(a); }
      const hm = new T.MeshStandardMaterial({ color: o.holzBild ? '#ffd2a0' : '#8a5a32', roughness: .8, map: o.holzBild || null }), hk = add(HW.eins(li), hm), ek = add(HW.eins(ei), D.messing); kasten.add(hk, ek); g.add(kasten); szene.add(g); return { g, kasten, rad, l }; };
    D.lore = lore(2.9, 1.25, .62); D.klein = lore(2.1, 1.05, .46); const la = schein('#ffc070', 5); la.position.set(0, 1.15, -1.75); la.material.opacity = .5; const lk = add(new T.SphereGeometry(.13, 16, 12), new T.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffae50', emissiveIntensity: 2.6 })); lk.position.set(0, 1.12, -1.62); D.lore.kasten.add(la, lk); stelle(0, 0, 0);
  }
  const E = new T.Euler(0, 0, 0, 'YXZ');
  function stelle(s, roll, dreh) { [[D.lore, s, 1], [D.klein, s - 3.05, .8]].forEach(([l, a, k]) => { const o = lage(a); l.g.position.set(o.x, o.y + .13, o.z); E.set(o.n, o.w, 0); l.g.rotation.copy(E); l.kasten.rotation.z = roll * k; l.rad.forEach(r => { r.rotation.x = -dreh / .25; }); }); }

  function bild(welt) {
    const szene = welt.szene, G = new T.Group(), U = { uT: { value: 0 } }; szene.add(G); let q = null, r_ = null, fest = 0; const H = v3(0, 1, 0), a = v3(), b = v3();
    // Lichtstrahl: heller Kern, weicher Rand, wandernder Staub
    const sg = new T.CylinderGeometry(1, 1, 1, 20, 1, true); sg.translate(0, .5, 0); const strahl = () => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.FrontSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uL: { value: 1 }, uA: { value: 0 }, uF: { value: new T.Color('#fff2c8') } }, vertexShader: 'uniform float uL;varying vec3 vN,vV,vX;varying float vL;void main(){vL=uv.y*uL;vX=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));vec4 p=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*vec3(position.x,0.,position.z));vV=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 vN,vV,vX;varying float vL;uniform float uT,uA;uniform vec3 uF;void main(){vec3 V=vV-vX*dot(vV,vX);float d=abs(dot(normalize(vN),normalize(V)));float k=pow(d,14.)*1.5+pow(d,2.2)*.42;k*=.86+.14*sin(vL*1.3-uT*9.)*sin(vL*.37+uT*2.);gl_FragColor=vec4(mix(uF,vec3(1.),pow(d,16.))*k*uA,1.);}' }), o = new T.Mesh(sg, m); o.renderOrder = 9; o.frustumCulled = false; o.visible = false; G.add(o); return o; };
    const leg = (o, von, nach, dick, an) => { b.subVectors(nach, von); const l = b.length(); o.position.copy(von); o.scale.set(dick, l, dick); o.quaternion.setFromUnitVectors(H, b.normalize()); o.material.uniforms.uL.value = l; o.material.uniforms.uA.value = an; o.visible = an > .01; };
    const S = Array.from({ length: 6 }, strahl), fl = welt.schein('#fff0c0', 7); fl.visible = false; G.add(fl); const zp = [], zm = new T.Mesh(new T.TorusGeometry(1.35, .07, 10, 48), new T.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: .9, depthWrite: false })); zm.visible = false; G.add(zm);
    // Kristalle an der Bahn
    const kg = (() => { const g = new T.OctahedronGeometry(.34, 0); g.scale(.72, 1.35, .72); return g; })(), dinge = [new T.InstancedMesh(kg, new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .0, roughness: .1, metalness: .1, envMapIntensity: 1.2 }), 260)]; const dm = dinge[0]; dm.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor*(.75+1.1*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.));'); }; dm.frustumCulled = false; dm.count = 0; for (let i = 0; i < 260; i++) dm.setColorAt(i, new T.Color('#fff')); G.add(dm); const M = new T.Matrix4(), Q = new T.Quaternion(), F = new T.Color();
    const weitBis = (k, wn) => { let d = 4; const s = -Math.sin(wn), c = -Math.cos(wn); while (d < 230) { const x = k.x + s * d, z = k.z + c * d; if (B.hoehe(x, z) > k.y || B.L.decke(x, z) < k.y) break; d += 2; } return d; };
    return {
      figur: null, feier: null,
      blitz(i) { const k = D.klang[i]; if (k) k.a = 1.25; },
      weg() { q = null; r_ = null; fest = 0; S.forEach(o => { o.visible = false; }); fl.visible = zm.visible = false; dm.count = 0; stelle(0, 0, 0); D.klang.forEach(k => { k.a = 0; }); },
      tu(z, p, dt) {
        U.uT.value = (U.uT.value + dt) % 3600; if (r_ !== z) { r_ = z; q = null; fest = 0; } const neu = p && ART[p.art] ? p : null; if (neu !== q) { if (!neu && q && q.art === 'strahl' && q.n === q.k.length) fest = 14; else fest = neu && neu.art !== 'strahl' ? fest : 0; if (q && q.art === 'strahl') zp.splice(0, 9, q); q = neu; }
        // Klang
        D.klang.forEach((k, i) => { const im = q && q.art === 'klang', da = !im || q.k.some(o => o.i === i), h = im && q.hilfe && q.hilfe.i === i ? .35 + .3 * Math.sin(U.uT.value * 6) : 0; k.a = Math.max(0, k.a - dt * 1.7); const g = Math.max(k.a, h), soll = da ? g * .62 : -.55; k.uA.value += (soll - k.uA.value) * Math.min(1, dt * 22); k.s.material.opacity = klemm(.13 + g * .8, 0, 1) * (da ? 1 : .2); k.s.scale.setScalar(8 + g * 5); k.bo.material.opacity = klemm(.16 + g * .8, 0, 1) * (da ? 1 : .2); k.k.scale.setScalar(1 + .07 * Math.sin(Math.min(1, k.a) * Math.PI)); });
        // Licht: nach dem Gelingen leuchtet die ganze Kette noch eine Weile
        const L_ = q && q.art === 'strahl' ? q : fest > 0 ? zp[0] : null; if (!q || q.art !== 'strahl') fest = Math.max(0, fest - dt); const kraft = q && q.art === 'strahl' ? 1 : klemm(fest / 2, 0, 1); S.forEach(o => { o.visible = false; }); zm.visible = false; let end = null;
        D.knoten.forEach((k, i) => { let an = 0; if (L_) { const j = L_.S.knoten.indexOf(i); if (j >= 0) { const o = L_.k[j]; k.d.rotation.y = o.w; an = j <= L_.n ? 1 : 0; if (j === L_.n) an = .8 + .4 * Math.sin(U.uT.value * 5); } } k.uA.value += (an * .32 * kraft - k.uA.value) * Math.min(1, dt * 6); k.s.material.opacity = .12 + 1.1 * Math.max(0, k.uA.value); });
        if (L_) { const Qe = quelle(), n = L_.k.length, A = ausgang(); a.set(Qe.x, Qe.y, Qe.z); leg(S[0], a, v3(L_.k[0].x, L_.k[0].y, L_.k[0].z), .42, kraft); for (let j = 0; j < n; j++) { if (j > L_.n) break; const o = L_.k[j], s = -Math.sin(o.w), c = -Math.cos(o.w), Z = j < n - 1 ? L_.k[j + 1] : A; a.set(o.x + s * 1.7, o.y, o.z + c * 1.7); let e; if (o.fest) e = v3(Z.x, Z.y, Z.z); else { const d = weitBis(o, o.w); e = v3(o.x + s * d, o.y, o.z + c * d); if (L_.ab < L_.S.breit * 1.6) e.y = Z.y; end = e; } leg(S[j + 1], a, e, .42, (o.fest ? 1 : .85) * kraft); if (!o.fest) { zm.visible = true; zm.position.set(Z.x, Z.y, Z.z); zm.lookAt(o.x, o.y, o.z); zm.scale.setScalar(Math.max(1.3, weit(o, Z) / 42) * (1 + .16 * Math.sin(U.uT.value * 5))); } else if (j === n - 1) end = e; } }
        fl.visible = !!end; if (end) { fl.position.copy(end); fl.material.opacity = .75 * kraft; if (Math.random() < dt * 24) welt.spruehen(fl.position, 2, 1.1, ['#fff0c0', '#9fdcff', '#ffb3e0'][Math.floor(Math.random() * 3)], .8, .4); }
        // Lore
        if (q && q.art === 'lore') {
          stelle(q.s, q.roll, q.s); let n = 0; for (const d of q.dinge) { if (d.da > 0 || d.s < q.s - 12 || d.s > q.s + 90 || n >= 260) continue; if (!d.p) { const o = lage(d.s), s = d.seite * 1.95; d.p = [o.x + Math.cos(o.w) * s, o.y + (d.seite ? 2.25 : 4.45), o.z - Math.sin(o.w) * s]; } Q.setFromAxisAngle(H, U.uT.value * 2 + d.s); const g = d.da < 0 ? .55 : 1.12 + .08 * Math.sin(U.uT.value * 5 + d.s); M.compose(a.set(...d.p), Q, b.set(g, g, g)); dm.setMatrixAt(n, M); const f = d.seite < 0 ? FARBEN[0] : d.seite > 0 ? FARBEN[4] : FARBEN[2]; F.setRGB(...f); if (d.da < 0) F.multiplyScalar(.12); dm.setColorAt(n, F); n++; } dm.count = n; dm.instanceMatrix.needsUpdate = true; if (dm.instanceColor) dm.instanceColor.needsUpdate = true;
          if (q.v > 6 && Math.random() < dt * q.v * 1.6) { const o = q.lage, s = q.roll > 0 ? 1 : -1; welt.spruehen(a.set(o.x + Math.cos(o.w) * .62 * s, o.y + .16, o.z - Math.sin(o.w) * .62 * s), 2, .9, '#ffb04a', .4, 6); }
        } else if (dm.count) { dm.count = 0; stelle(0, 0, 0); }
      }
    };
  }
  // Runde Karte bei den Klangkristallen: zeigt Farben und was gerade klingt
  function karte(g, z, q) {
    if (q.art !== 'klang' || q.ziel && !q.hilfe) return false; const b = B.L.BUEHNE, m = 92 / b.r, X = x => 140 + (x - b.x) * m, Z = y => 140 + (y - b.z) * m; g.fillStyle = '#1b1830'; g.fillRect(0, 0, 280, 280);
    q.k.forEach(k => { const a = Math.max(0, D ? D.klang[k.i].a : 0); g.globalAlpha = .5 + .5 * Math.min(1, a + .2); g.fillStyle = a > .3 ? '#fff' : HEX[k.i]; g.beginPath(); g.arc(X(k.x), Z(k.z), 19 + a * 9, 0, 7); g.fill(); g.fillStyle = HEX[k.i]; g.beginPath(); g.arc(X(k.x), Z(k.z), 16, 0, 7); g.fill(); }); g.globalAlpha = 1;
    g.save(); g.translate(X(z.x), Z(z.z)); g.rotate(-z.w); g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -22); g.lineTo(14, 15); g.lineTo(0, 7); g.lineTo(-14, 15); g.closePath(); g.stroke(); g.fill(); g.restore(); return true;
  }
  // Platz für das Fohlen in der zweiten Lore
  function platzKlein(q, g) { const o = lage(q.s - 3.05); g.position.set(o.x, o.y + .70, o.z); E.set(o.n, o.w, q.roll * .6); g.rotation.copy(E); }
  // Freie Plätze für den Bauplan der Höhle: hier wachsen keine Kristalle, Säulen oder Pilze
  function frei() {
    const L = B.L, l = [{ x: L.BUEHNE.x, z: L.BUEHNE.z, r: L.BUEHNE.r + 4 }]; for (const n in L.START) l.push({ x: L.START[n].x, z: L.START[n].z, r: 6 }); L.KNOTEN.forEach(k => l.push({ x: k[0], z: k[1], r: 10 })); const G = bahn(); for (let i = 0; i < G.n; i += 3) l.push({ x: G.p[i].x, z: G.p[i].z, r: 3.4, bahn: G.p[i].y });
    const P = [quelle()].concat(L.KNOTEN.map((_, i) => knoten(i)), [ausgang()]); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6]]) { const n = Math.ceil(weit(P[a], P[b]) / 3); for (let i = 4; i < n; i++) { const t = i / n; l.push({ x: misch(P[a].x, P[b].x, t), z: misch(P[a].z, P[b].z, t), r: 1.5, strahl: true }); } } return l;
  }
  const lichter = () => [0, 1, 2, 3, 4, 5].map(i => { const p = klangPlatz(i); return [p.x, p.z, FARBEN[i], .75, 4.2]; });
  w.HoehlenSpiele = { ART, STUFEN, HEX, beginn, lenke, schritt, TEXT, START_TEXT, taste, schau, schauEnde, bau, bild, karte, platzKlein, frei, lichter, bahn, lage, knoten, ausgang, quelle, klangPlatz };
})(window);
