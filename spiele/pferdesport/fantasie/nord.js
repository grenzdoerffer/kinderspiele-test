// Die fünf Aufgaben im Nordlichtland: Eistanz, Eis schmelzen, Fährte im Schnee, Nordlicht reiten, Schlittenfahrt.
// Oben die Regeln (ohne Bild, werden von ritt.js aufgerufen), unten das Bild dazu (wird von spiel.js aufgerufen).
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v, misch = (a, b, t) => a + (b - a) * t, sanft = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wi = a => Math.atan2(Math.sin(a), Math.cos(a)), weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const STUFEN = {
    leicht: { figuren: ['kreis', 'herz'], treffer: 3.6, gut: 0, tanzTempo: 8, schmelz: 1.8, frost: 0, eisZeit: 0, spurTempo: 0, spurRest: 0, fohlen: 7.5, ruf: 20, band: 22, bandZeit: 0, wander: 0, flug: 9, halt: 6.2, gaben: 3, schlittenZeit: 0 },
    mittel: { figuren: ['acht', 'herz', 'blume'], treffer: 2.7, gut: .7, tanzTempo: 9, schmelz: 2.6, frost: .05, eisZeit: 190, spurTempo: 4.4, spurRest: 26, fohlen: 7, ruf: 16, band: 15, bandZeit: 24, wander: 0, flug: 10.5, halt: 4.9, gaben: 4, schlittenZeit: 75 },
    schwer: { figuren: ['acht', 'blume', 'stern', 'herz'], treffer: 2.1, gut: .8, tanzTempo: 10, schmelz: 3.4, frost: .11, eisZeit: 140, spurTempo: 6, spurRest: 15, fohlen: 6.5, ruf: 13, band: 11, bandZeit: 16, wander: 9, flug: 12, halt: 4.1, gaben: 5, schlittenZeit: 58 }
  };
  const ART = { tanz: 1, eis: 1, faehrte: 1, licht: 1, schlitten: 1 }, FIGUR = { kreis: 'Kreis', herz: 'Herz', acht: 'Acht', blume: 'Blume', stern: 'Stern' }, MITTE = { x: 0, z: 8 };

  // ---------- Figuren auf dem Eis: geschlossene Linie, alle 3 m eine Perle ----------
  const FORM = { kreis: t => [Math.cos(t) * 21, Math.sin(t) * 21], acht: t => [Math.sin(t) * 38, Math.sin(2 * t) * 17], herz: t => [27 * Math.pow(Math.sin(t), 3), -1.72 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))], blume: t => { const r = 27 * (.74 + .26 * Math.cos(4 * t)); return [Math.cos(t) * r, Math.sin(t) * r]; }, stern: t => { const r = 28 * (.80 + .20 * Math.cos(5 * t)); return [Math.sin(t) * r, -Math.cos(t) * r]; } };
  function linie(name) {
    let p = []; for (let i = 0; i < 400; i++) p.push(FORM[name](i / 400 * Math.PI * 2));
    for (let r = 0; r < (name === 'herz' ? 90 : 12); r++) p = p.map((q, i) => { const a = p[(i + 399) % 400], b = p[(i + 1) % 400]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
    let l = 0; const s = [0]; for (let i = 1; i <= 400; i++) s.push(l += Math.hypot(p[i % 400][0] - p[i - 1][0], p[i % 400][1] - p[i - 1][1])); const n = Math.round(l / 3), aus = []; for (let k = 0, i = 0; k < n; k++) { const z = k / n * l; while (s[i + 1] < z) i++; const t = (z - s[i]) / (s[i + 1] - s[i]), a = p[i], b = p[(i + 1) % 400]; aus.push({ x: MITTE.x + misch(a[0], b[0], t), z: MITTE.z + misch(a[1], b[1], t) }); } return aus;
  }
  // Die Figur beginnt dort, wo das Pferd gerade ist, und läuft in seine Richtung
  function figurStart(q, z, S) {
    const p = linie(S.figuren[q.fig]), n = p.length; let k = 0; p.forEach((a, i) => { if (weit(a, z) < weit(p[k], z)) k = i; }); const v = p[(k + 1) % n], r = p[(k + n - 1) % n], kopf = [-Math.sin(z.w), -Math.cos(z.w)], d = (v.x - r.x) * kopf[0] + (v.z - r.z) * kopf[1] >= 0 ? 1 : -1;
    q.perlen = []; for (let i = 0; i < n; i++) { const a = p[((k + d * (i + 2)) % n + n) % n]; q.perlen.push({ x: a.x, z: a.z, da: 0 }); } q.n = 0; q.ok = 0; q.name = FIGUR[S.figuren[q.fig]]; q.neu = (q.neu || 0) + 1;
  }

  // ---------- Fährte: Weg durch den Wald, der allen Bäumen ausweicht ----------
  const SPUREN = [[[-52, 165], [-74, 182], [-104, 180], [-126, 158], [-158, 162], [-184, 138], [-206, 108], [-214, 70]], [[-52, 165], [-60, 192], [-92, 208], [-128, 200], [-150, 176], [-140, 146], [-166, 122], [-198, 126]], [[-52, 165], [-84, 170], [-100, 140], [-122, 132], [-134, 160], [-164, 178], [-196, 160], [-212, 122]]];
  function spurWeg(hindernis) {
    const c = new T.CatmullRomCurve3(SPUREN[Math.floor(Math.random() * SPUREN.length)].map(p => new T.Vector3(p[0], 0, p[1]))), n = Math.round(c.getLength() / 1.15), p = c.getSpacedPoints(n);
    for (let r = 0; r < 60; r++) { for (let i = 1; i < p.length; i++) { const a = p[i], b = p[i - 1], d = p[Math.min(p.length - 1, i + 1)]; if (i < p.length - 1) { a.x += ((b.x + d.x) / 2 - a.x) * .5; a.z += ((b.z + d.z) / 2 - a.z) * .5; } for (const h of hindernis) { const dx = a.x - h.x, dz = a.z - h.z, e = Math.hypot(dx, dz), m = h.r + (r < 45 ? 3.6 : 2.2); if (e < m && e > .01) { a.x += dx / e * (m - e); a.z += dz / e * (m - e); } } } }
    return p.map((a, i) => { const b = p[Math.min(p.length - 1, i + 1)], v = p[Math.max(0, i - 1)]; return { x: a.x, z: a.z, w: Math.atan2(-(b.x - v.x), -(b.z - v.z)) }; });
  }

  // ---------- Lichtbänder ----------
  const BAENDER = [[34, 13, 70], [66, 19, 34], [66, 26, -12], [30, 32, -44], [-18, 34, -46], [-58, 30, -12], [-60, 24, 32], [-26, 18, 64]], FARBEN = ['#4dffb0', '#38d9ff', '#6a8bff', '#b06bff', '#ff62d0', '#ff7a7a', '#ffd257', '#9dff6a'];
  const BANDHOCH = 15;

  // ---------- Schlitten: Weg vom Startplatz zur Hütte am Hang ----------
  const FAHRT = [[22, 176], [10, 156], [12, 134], [34, 126], [56, 140], [82, 138], [104, 116], [128, 104], [150, 78], [154, 48]], HUETTE = { x: 154, z: 48 };

  function beginn(z, art, hindernis) {
    const S = STUFEN[z.stufe], q = { art, zeit: 0, eigen: true, S };
    if (art === 'tanz') { q.fig = 0; q.perlen = null; q.n = 0; }
    else if (art === 'eis') { const L = B.L.lampen; q.dinge = []; L.forEach((l, i) => { const m = L[i + 1]; if (i % 2 === 0) q.dinge.push({ x: l.x, z: l.z, lampe: i, eis: 1 }); else { const g = m || l, a = { x: (l.x + g.x) / 2, z: (l.z + g.z) / 2 }, r = Math.hypot(a.x, a.z), f = m ? 1 + 5 / r : 1 + 9 / r; q.dinge.push({ x: a.x * f, z: a.z * f, tier: (i - 1) / 2, eis: 1 }); } }); q.dinge.forEach(d => { d.y = Math.max(0, B.hoehe(d.x, d.z)); }); }
    else if (art === 'faehrte') { q.weg = spurWeg(hindernis); const e = q.weg[q.weg.length - 1]; q.fohlen = { x: e.x, z: e.z, w: Math.random() * 6, tempo: 0, da: false, halt: false }; q.n = 0; }
    else if (art === 'licht') { q.baender = BAENDER.map((b, i) => { const a = i ? BAENDER[i - 1] : [B.L.START.licht.x, 0, B.L.START.licht.z], n = BAENDER[(i + 1) % 8], dx = n[0] - a[0], dz = n[2] - a[2], l = Math.hypot(dx, dz); return { x: b[0], y: b[1], z: b[2], x0: b[0], z0: b[2], rx: dx / l, rz: dz / l, f: FARBEN[i], vor: null }; }); q.n = 0; q.rest = S.bandZeit * 1.6; z.kraft = 1; }
    else { const vx = Math.sin(z.w), vz = Math.cos(z.w); q.s = { x: z.x + vx * 4.6, z: z.z + vz * 4.6, w: z.w, vw: 0, kraft: 0 }; q.gaben = [0, 1, 2, 3, 4, 5].map(i => ({ i, an: true, x: 0, z: 0 })); q.wackel = 0; q.schon = 0; }
    return q;
  }

  // Vor dem Schritt des Pferdes: Tempo und Tasten passen sich der Aufgabe an
  function lenke(z, q, e, dt) {
    const S = q.S, n = { lenk: e.lenk, schneller: e.schneller, sprung: e.sprung, sprungNeu: e.sprungNeu, landen: e.landen, landenNeu: e.landenNeu }; z.getragen = q.art === 'licht';
    if (q.art === 'tanz') { if (z.eis || q.perlen) { n.sprung = n.sprungNeu = false; n.schneller = z.tempo < 5.6 || (e.schneller && z.tempo < S.tanzTempo); } }
    else if (q.art === 'eis') { q.strahl = null; const d = q.nah; if (d) { n.sprung = n.sprungNeu = false; if (e.sprung && !z.luft) { n.schneller = false; n.lenk = 0; z.tempo = Math.max(0, z.tempo - dt * 14); z.w += klemm(wi(Math.atan2(-(d.x - z.x), -(d.z - z.z)) - z.w), -dt * 1.8, dt * 1.8); q.strahl = d; } } }
    else if (q.art === 'licht') { n.schneller = z.tempo < S.flug; n.landen = n.landenNeu = false; if (!z.luft) n.sprungNeu = true; if (q.zeit < 2.2) n.sprung = true; z.kraft = 1; }
    else if (q.art === 'schlitten') { n.sprung = n.sprungNeu = false; n.schneller = e.schneller && z.tempo < 9.5; }
    return n;
  }

  function schritt(z, q, dt, ende, melde) {
    const S = q.S;
    if (q.art === 'tanz') {
      if (!q.perlen) { q.ziel = MITTE; if (z.eis && Math.hypot(z.x - MITTE.x, z.z - MITTE.z) < 62) { figurStart(q, z, S); melde('figur', q.name); } else if (q.zeit > 90) ende(false, { grund: 'zeit' }); return; }
      const P = q.perlen; for (let k = q.n; k < Math.min(P.length, q.n + 5); k++) if (weit(P[k], z) < S.treffer || (k === q.n && weit(P[k], z) < S.treffer + 1 && z.tempo < 6)) { P[k].da = 1; q.ok++; q.n = k + 1; melde('perle', k / P.length); break; }
      q.ziel = P[Math.min(P.length - 1, q.n + 1)];
      if (q.n >= P.length - 1) { const an = q.ok / P.length; if (an >= S.gut) { q.fig++; melde('figurFertig', { an, perlen: P, letzte: q.fig >= S.figuren.length }); if (q.fig >= S.figuren.length) { ende(true, { an }); return; } } else melde('figurNochmal', an); figurStart(q, z, S); q.pause = q.zeit + 1; }
      else if (q.zeit > 420) ende(false, { grund: 'zeit' });
    } else if (q.art === 'eis') {
      let nah = null, best = 9.5; for (const d of q.dinge) { if (d.eis <= 0) continue; const a = weit(d, z), r = d.lampe !== undefined ? 1.9 : 1.7; if (a < r && a > .01) { z.x = d.x + (z.x - d.x) / a * r; z.z = d.z + (z.z - d.z) / a * r; z.tempo *= 1 - Math.min(1, dt * 5); } const w_ = Math.abs(wi(Math.atan2(-(d.x - z.x), -(d.z - z.z)) - z.w)); if (a < best && w_ < 1.5 && Math.abs(z.y - d.y) < 4) { best = a; nah = d; } }
      q.nah = nah; const s = q.strahl;
      for (const d of q.dinge) { if (d.eis <= 0) continue; if (d === s) { d.eis -= dt / S.schmelz; if (d.eis <= 0) { d.eis = 0; q.nah = q.strahl = null; melde('frei', d); } } else if (d.eis < 1) d.eis = Math.min(1, d.eis + dt * S.frost); }
      const o = q.dinge.filter(d => d.eis > 0).sort((a, b) => weit(a, z) - weit(b, z)); if (!o.length) { ende(true, {}); return; } q.ziel = o[0]; if (S.eisZeit) { q.rest = S.eisZeit - q.zeit; if (q.rest <= 0) ende(false, { grund: 'zeit' }); }
    } else if (q.art === 'faehrte') {
      const f = q.fohlen, a = weit(f, z);
      if (!f.da) {
        for (let k = q.n; k < Math.min(q.weg.length, q.n + 14); k++) if (weit(q.weg[k], z) < 7) q.n = k; q.front = S.spurTempo ? Math.max(0, (q.zeit - S.spurRest) * S.spurTempo / 1.15) : 0; q.ziel = null; const w_ = weit(q.weg[q.n], z); q.ab = w_ > 13; if (q.ab) q.ziel = q.weg[Math.min(q.weg.length - 1, q.n + 3)];
        if (a < 6.5) { f.da = true; q.zeitFund = q.zeit; melde('gefunden'); } else if (q.front > q.n + 26 && q.front > 40) ende(false, { grund: 'schnee' }); else if (q.zeit > 300) ende(false, { grund: 'zeit' });
      } else {
        if (!f.halt && a > S.ruf) { f.halt = true; melde('ruft'); } else if (f.halt && a < 6) f.halt = false;
        const zx = z.x + Math.sin(z.w) * .9 + Math.cos(z.w) * 1.9, zz = z.z + Math.cos(z.w) * .9 - Math.sin(z.w) * 1.9, d = Math.hypot(zx - f.x, zz - f.z), soll = f.halt ? 0 : klemm((d - .3) * 2.6, 0, S.fohlen + 1); f.tempo += (soll - f.tempo) * Math.min(1, dt * 4); const w_ = f.halt || d < .6 ? (f.halt ? Math.atan2(-(z.x - f.x), -(z.z - f.z)) : z.w) : Math.atan2(-(zx - f.x), -(zz - f.z)); f.w += wi(w_ - f.w) * Math.min(1, dt * 5); f.x -= Math.sin(f.w) * f.tempo * dt; f.z -= Math.cos(f.w) * f.tempo * dt;
        { const dx = f.x - z.x, dz = f.z - z.z, e = Math.hypot(dx, dz); if (e < 1.25 && e > .01) { f.x += dx / e * (1.25 - e); f.z += dz / e * (1.25 - e); } }
        for (const h of z.hindernis) { const dx = f.x - h.x, dz = f.z - h.z, e = Math.hypot(dx, dz), r = h.r + .4; if (e < r && e > .01) { f.x += dx / e * (r - e); f.z += dz / e * (r - e); } }
        const heim = B.L.START.faehrte; q.ziel = f.halt ? f : heim; if (weit(z, heim) < 8 && weit(f, heim) < 13) ende(true, {}); else if (q.zeit > 480) ende(false, { grund: 'zeit' });
      }
    } else if (q.art === 'licht') {
      q.baender.forEach((b, i) => { const v = S.wander * Math.sin(q.zeit * .5 + i * 1.7) * sanft(0, 3, q.zeit); b.x = b.x0 - b.rz * v; b.z = b.z0 + b.rx * v; }); const b = q.baender[q.n], X = z.x - b.x, Z = z.z - b.z, l = X * b.rx + Z * b.rz, s = -X * b.rz + Z * b.rx, dy = z.y + 1.4 - b.y;
      if (b.vor !== null && b.vor * l <= 0 && b.vor !== l && Math.abs(s) < S.band / 2 + .8 && dy > -BANDHOCH * .42 && dy < BANDHOCH * .62) { q.n++; q.rest = S.bandZeit; melde('band', q.n); if (q.n === q.baender.length) { z.getragen = false; ende(true, {}); return; } } else b.vor = l;
      const c = q.baender[q.n]; q.ziel = { x: c.x, z: c.z, y: c.y }; if (S.bandZeit) { q.rest -= dt; if (q.rest <= 0) { z.getragen = false; ende(false, { grund: 'zeit' }); } } else if (q.zeit > 400) { z.getragen = false; ende(false, { grund: 'zeit' }); }
    } else {
      // Der Schlitten hängt an zwei Stangen: Er läuft dem Pferd nach. In schnellen Kurven rutschen die Geschenke.
      const s = q.s, hx = z.x + Math.sin(z.w) * 1.5, hz = z.z + Math.cos(z.w) * 1.5, dx = hx - s.x, dz = hz - s.z, d = Math.hypot(dx, dz) || .01, L = 3.1; if (d > L) { s.x = hx - dx / d * L; s.z = hz - dz / d * L; } else if (d < L - .5) { s.x = hx - dx / d * (L - .5); s.z = hz - dz / d * (L - .5); }
      const w_ = Math.atan2(-(hx - s.x), -(hz - s.z)), dw = wi(w_ - s.w); s.w = w_; s.vw += (dw / Math.max(dt, .001) - s.vw) * Math.min(1, dt * 6); s.kraft = z.tempo * s.vw; const g = Math.abs(s.kraft) / S.halt; q.wackel = klemm(q.wackel + (g > 1 ? (g - .85) * 1.5 : -.75) * dt, 0, 1); q.schon -= dt;
      const an = q.gaben.filter(k => k.an); if (q.wackel >= 1 && q.schon <= 0 && an.length) { const k = an[an.length - 1], r = Math.sign(s.kraft) || 1; k.an = false; k.x = s.x + Math.cos(s.w) * r * 1.5; k.z = s.z - Math.sin(s.w) * r * 1.5; k.y = B.boden(k.x, k.z, z.y + 1); k.seit = q.zeit; q.wackel = .35; q.schon = 1; melde('verliert', k.i); }
      for (const k of q.gaben) if (!k.an && q.zeit - k.seit > 1.2 && weit(k, z) < 2.6) { k.an = true; q.wackel = 0; q.schon = .8; melde('holt', k.i); }
      q.ziel = HUETTE; if (S.schlittenZeit) q.rest = S.schlittenZeit - q.zeit; const zahl = q.gaben.filter(k => k.an).length; if (weit(z, HUETTE) < 7) ende(zahl >= S.gaben, { ok: zahl, grund: 'gaben' }); else if ((S.schlittenZeit && q.rest <= 0) || q.zeit > 300) ende(false, { ok: zahl, grund: 'zeit' });
    }
  }
  const TEXT = {
    tanz: q => q.perlen ? q.name + '  ·  Figur ' + (q.fig + 1) + ' von ' + q.S.figuren.length + '  ·  ' + Math.round(q.n / q.perlen.length * 100) + ' %' : 'Reite auf das Eis',
    eis: q => q.dinge.filter(d => d.eis <= 0).length + ' von ' + q.dinge.length + ' befreit' + (q.S.eisZeit ? '  ·  noch ' + Math.ceil(Math.max(0, q.rest)) + ' s' : ''),
    faehrte: q => q.fohlen.da ? q.fohlen.halt ? 'Das Fohlen ruft dich' : 'Bring das Fohlen zum Tor' : q.ab ? 'Zurück zur Spur' : 'Folge den Hufspuren' + (q.S.spurTempo ? q.front > q.n - 8 ? '  ·  schnell, sie schneien zu' : '' : ''),
    licht: q => 'Lichtband ' + Math.min(8, q.n + 1) + ' von 8' + (q.S.bandZeit ? '  ·  noch ' + Math.ceil(Math.max(0, q.rest)) + ' s' : ''),
    schlitten: q => q.gaben.filter(k => k.an).length + ' von 6 Geschenken' + (q.S.schlittenZeit ? '  ·  noch ' + Math.ceil(Math.max(0, q.rest)) + ' s' : '') + (q.wackel > .45 ? '  ·  langsamer!' : '')
  };
  const START_TEXT = { tanz: 'Fahre die leuchtenden Figuren auf dem Eis nach', eis: 'Reite nah heran und halte „Schmelzen“', faehrte: 'Ein Fohlen hat sich verlaufen. Folge seinen Spuren', licht: 'Fliege durch alle 8 Lichtbänder', schlitten: 'Bring die Geschenke zur Hütte. Vorsicht in den Kurven!' };

  // ================= Bild =================
  const DATEN = {}; let ladung = null;
  const b64 = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
  // Figuren erst laden, wenn das Nordlichtland aufgebaut wird
  function laden(ver) {
    return ladung || (ladung = Promise.all(Object.entries(w.NordFiguren || {}).map(([n, f]) => new Promise(gut => {
      const g = new T.BufferGeometry(), p = b64(f.pos, Int16Array), q = new Float32Array(p.length); for (let i = 0; i < p.length; i++) q[i] = p[i] / 32000 * f.gr; const no = b64(f.nor, Int8Array), nf = new Float32Array(no.length); for (let i = 0; i < no.length; i++) nf[i] = no[i] / 127; const uv = b64(f.uv, Uint16Array), uf = new Float32Array(uv.length); for (let i = 0; i < uv.length; i++) uf[i] = uv[i] / 65535;
      g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(nf, 3)); g.setAttribute('uv', new T.BufferAttribute(uf, 2)); g.setIndex(new T.BufferAttribute(b64(f.tri, Uint16Array), 1));
      const b = new Image(); b.onload = b.onerror = () => { const t = new T.Texture(b); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; DATEN[n] = { g, t }; gut(); }; b.src = 'bilder/nord-' + n + '.webp' + (ver ? '?' + ver : ''); })))); 
  }
  const FELLRAU = 'float hh_(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn_(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh_(i),hh_(i+vec3(1,0,0)),f.x),mix(hh_(i+vec3(0,1,0)),hh_(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh_(i+vec3(0,0,1)),hh_(i+vec3(1,0,1)),f.x),mix(hh_(i+vec3(0,1,1)),hh_(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  function bild(welt) {
    const szene = welt.szene, G = new T.Group(), U = { uT: { value: 0 } }; szene.add(G); let q = null, teil = null, nach = [], tierBild = [];
    const v3 = (x, y, z) => new T.Vector3(x, y, z), schein = (f, r) => welt.schein(f, r), wegwerfen = g => { g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry && !o.geometry.userData.bleibt) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); }); };
    // Figur aus der Werkstatt; lauf = Beine schwingen (Fohlen)
    function figur(n, lauf) {
      const d = DATEN[n]; if (!d) return new T.Group(); d.g.userData.bleibt = true; const m = new T.MeshStandardMaterial({ map: d.t, roughness: n === 'schlitten' ? .45 : .85, metalness: 0 }), u = { uPh: { value: 0 }, uA: { value: 0 }, uN: { value: 0 } };
      if (n !== 'schlitten') m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vS;\n' + (lauf ? 'uniform float uPh,uA,uN;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;' + (lauf ? `{float bein=smoothstep(.62,.36,position.y),vo=step(position.z,0.),re=step(0.,position.x),ph=uPh*6.2832+(vo>.5?0.:3.1416)+(re>.5?3.1416:0.)*1.;float a=sin(ph)*.55*uA*bein;vec3 h=vec3(position.x,.62,vo>.5?-.26:.28);vec3 r=position-h;transformed.y=h.y+r.y*cos(a)-r.z*sin(a)*.0+max(0.,cos(ph))*.10*uA*smoothstep(.35,.05,position.y);transformed.z=position.z+(-r.y)*sin(a);float ko=smoothstep(-.34,-.62,position.z);transformed.y+=ko*(sin(uN)*.02+sin(uPh*12.566)*.025*uA);transformed.y+=abs(sin(uPh*6.2832))*.03*uA;}` : '')); s.fragmentShader = 'varying vec3 vS;\n' + FELLRAU + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{float n=vn_(vS*vec3(170.,60.,170.))*.6+vn_(vS*vec3(60.,24.,60.))*.4;diffuseColor.rgb*=.80+.40*n;}').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*vec3(.35,.5,.75);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'nordfigur' + (n === 'schlitten' ? 's' : lauf ? 'l' : 't');
      const o = new T.Mesh(d.g, m); o.castShadow = o.receiveShadow = true; o.userData.u = u; return o;
    }
    // Eisblock: durchscheinend, mit Rissen und Reif, schmilzt von oben
    const eisGeo = (() => { const g = new T.IcosahedronGeometry(1, 5), p = g.attributes.position, a = v3(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const n = B.rechnen.r2(a.x * 2.3 + 9 + a.z, a.y * 2.3 + 4 - a.z * .6), m = Math.max(Math.abs(a.x), Math.abs(a.y) * .92, Math.abs(a.z)); a.multiplyScalar(misch(1, .86 / m, .62) * (.90 + .20 * n)); p.setXYZ(i, a.x, a.y, a.z); } g.computeVertexNormals(); g.userData.bleibt = true; return g; })();
    function eisblock() {
      const u = { uE: { value: 1 }, uH: { value: 0 }, uT: U.uT }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec3 vN,vV,vP;uniform float uE;void main(){vP=position;vec3 p=position;p.y=(p.y+1.)*mix(.25,1.,uE)-1.;p.xz*=mix(.72,1.,uE)+.05*sin(p.y*9.)*(1.-uE);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: 'varying vec3 vN,vV,vP;uniform float uE,uH,uT;\n' + FELLRAU + 'void main(){vec3 V=normalize(vV),n=normalize(normalize(vN)+(vec3(vn_(vP*6.),vn_(vP*6.+7.),vn_(vP*6.+13.))-.5)*.55);float f=pow(1.-max(dot(n,V),0.),2.2);vec3 r=reflect(-V,n);float in_=vn_(vP*3.+V*1.4)*.6+vn_(vP*8.+V*2.)*.4,ri=smoothstep(.035,.0,abs(vn_(vP*2.6+V*.35)-.5))+.6*smoothstep(.03,.0,abs(vn_(vP*4.7+3.+V*.2)-.5));float reif=smoothstep(.35,1.,vP.y+(in_-.5)*.8);vec3 c=mix(vec3(.05,.22,.38),vec3(.30,.62,.82),in_);c+=vec3(.55,.80,.95)*ri*.5+vec3(.75,.95,1.)*f*.8+vec3(1.)*pow(max(dot(r,normalize(vec3(-.4,.8,.3))),0.),40.)*1.3;c=mix(c,vec3(.85,.93,1.),reif*.55*uE);c+=vec3(1.,.55,.2)*uH*(.06+.16*in_+ri*.7);gl_FragColor=vec4(c,clamp((.34-.16*uH)+.45*f+.25*ri+.3*reif*uE,0.,.93)*smoothstep(0.,.12,uE));}' });
      const o = new T.Mesh(eisGeo, m); o.renderOrder = 5; o.userData.u = u; return o;
    }
    const lichtB = welt.lichtBild, additiv = (f, a) => new T.MeshBasicMaterial({ map: lichtB, color: f, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });

    // ---------- Eistanz: Perlen als Wegweiser, zwei verflochtene Leuchtlinien aus den Hufen ----------
    const MAX = 900;
    function tanzBild() {
      const g = new T.Group(), pg = new T.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uN: { value: 0 }, uB: { value: 0 } }, vertexShader: 'attribute float aI;attribute float aD;varying vec2 v;varying float vA,vD;uniform float uN;void main(){v=uv*2.-1.;float k=aI-uN;vD=aD;vA=k<-.5?.0:k<14.?mix(1.,.30,clamp(k/14.,0.,1.)):.30;float gr=k<-.5?0.:(k<1.5?1.7:k<8.?1.15:.8);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*gr,1.);}', fragmentShader: 'varying vec2 v;varying float vA,vD;uniform float uT;void main(){float r=length(v);float a=smoothstep(1.,.0,r);a=a*a*.55+smoothstep(.50,.40,r)*.5+smoothstep(.06,.0,abs(r-.72))*.35*vA;gl_FragColor=vec4(vec3(.35,.85,1.)*a*vA*(.85+.15*sin(uT*5.)),1.);}' });
      const pe = new T.InstancedMesh(pg, pm, 140), ia = new Float32Array(140).map((_, i) => i); pg.setAttribute('aI', new T.InstancedBufferAttribute(ia, 1)); pg.setAttribute('aD', new T.InstancedBufferAttribute(new Float32Array(140), 1)); pe.frustumCulled = false; pe.renderOrder = 5; pe.count = 0; g.add(pe);
      const bg = new T.BufferGeometry(), po = new Float32Array(MAX * 2 * 2 * 3), at = new Float32Array(MAX * 2 * 2 * 3), ix = []; for (let i = 0; i < MAX - 1; i++) for (let s = 0; s < 2; s++) { const a = (s * MAX + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } bg.setAttribute('position', new T.BufferAttribute(po, 3)); bg.setAttribute('aA', new T.BufferAttribute(at, 3)); bg.setIndex(ix); bg.setDrawRange(0, 0);
      const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uL: { value: 0 }, uG: { value: 0 } }, vertexShader: 'attribute vec3 aA;varying vec3 vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vA;uniform float uT,uL,uG;vec3 reg(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}void main(){if(vA.z<.01)discard;float r=abs(vA.x),al=uL-vA.y;vec3 f=mix(vec3(.35,.9,1.),reg(vA.y*.011+.45),.55);float k=smoothstep(.34,.0,r)*1.1+pow(1.-r,2.)*.55;k*=.75+.25*sin(vA.y*1.7-uT*6.)+1.2*smoothstep(5.,0.,al)+uG*1.6;gl_FragColor=vec4(f*k*vA.z,1.);}' });
      const ba = new T.Mesh(bg, bm); ba.frustumCulled = false; ba.renderOrder = 5; g.add(ba); G.add(g); let n = 0, lx = null, weg = 0, stand = -1, glanz = 0; const M = new T.Matrix4();
      return { g, tu(z, dt) {
        if (q.perlen && stand !== q.neu) { if (stand >= 0) glanz = 1; stand = q.neu; pe.count = Math.min(140, q.perlen.length); q.perlen.forEach((p, i) => { if (i < 140) pe.setMatrixAt(i, M.makeTranslation(p.x, .05, p.z)); }); pe.instanceMatrix.needsUpdate = true; this.leeren = 1.4; }
        if (this.leeren > 0) { this.leeren -= dt; if (this.leeren <= 0) { n = 0; lx = null; bg.setDrawRange(0, 0); at.fill(0); bg.attributes.aA.needsUpdate = true; } } glanz = Math.max(0, glanz - dt * .7); bm.uniforms.uG.value = glanz; pm.uniforms.uN.value = q.n;
        if (z.eis && !(this.leeren > 0)) { const x = z.x + Math.sin(z.w) * .45, y = z.z + Math.cos(z.w) * .45; if (!lx || Math.hypot(x - lx[0], y - lx[1]) > .28) { if (lx && n < MAX) { const dx = x - lx[0], dz = y - lx[1], d = Math.hypot(dx, dz); weg += d; const nx = -dz / d, nz = dx / d; for (let s = 0; s < 2; s++) { const v = (s ? 1 : -1) * .26 * Math.cos(weg * .85), b = .15, k = (s * MAX + n) * 2; for (let e = 0; e < 2; e++) { const o = v + (e ? b : -b), i = (k + e) * 3; po[i] = x + nx * o; po[i + 1] = .035 + s * .006; po[i + 2] = y + nz * o; at[i] = e ? 1 : -1; at[i + 1] = weg; at[i + 2] = n ? 1 : 0; } } n++; bg.setDrawRange(0, (n - 1) * 12); bg.attributes.position.needsUpdate = bg.attributes.aA.needsUpdate = true; } lx = [x, y]; } }
        bm.uniforms.uL.value = weg; } };
    }
    // ---------- Eis schmelzen ----------
    const TIERE = ['fuchs', 'hase', 'eule', 'kitz'].map((n, i) => (w.NordFiguren || {})[n] ? n : ['eule', 'kitz'][i % 2]);
    function eisBild() {
      const g = new T.Group(); G.add(g); const l = q.dinge.map(d => { const e = eisblock(), t = d.lampe !== undefined ? null : figur(TIERE[d.tier]); if (t) { t.position.set(d.x, d.y, d.z); t.rotation.y = Math.atan2(d.x, d.z); g.add(t); e.scale.set(.86, .80, .86); const n = TIERE[d.tier]; if (n === 'kitz') e.scale.set(1, 1.02, 1); if (n === 'hase' || n === 'eule') e.scale.set(.62, .56, .62); } else e.scale.set(1.05, 1.95, 1.05); e.position.set(d.x, d.y + e.scale.y * .86, d.z); e.rotation.y = d.x; const s = schein('#6fd4ff', 5); s.position.set(d.x, d.y + 1.2, d.z); s.material.opacity = .3; g.add(e, s); return { d, e, t, s, h: 0, frei: 0 }; });
      const sg = new T.CylinderGeometry(.16, .035, 1, 12, 1, true); sg.translate(0, .5, 0); const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uA: { value: 0 } }, vertexShader: 'varying vec2 v;varying vec3 vN,vV;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 v;varying vec3 vN,vV;uniform float uT,uA;void main(){float k=pow(abs(dot(normalize(vN),normalize(vV))),1.4);gl_FragColor=vec4(mix(vec3(1.4,.95,.5),vec3(1.2,.55,.2),v.y)*k*uA*(1.-.6*v.y)*(.55+.2*sin(v.y*40.-uT*30.)),1.);}' }), st = new T.Mesh(sg, sm), fl = schein('#ffb060', 1.3); st.frustumCulled = false; st.renderOrder = 6; g.add(st, fl); const a = v3(), b = v3(), H = v3(0, 1, 0);
      return { g, l, tu(z, dt, haupt) {
        const s = q && q.strahl; let ziel = null; l.forEach(o => { const u = o.e.userData.u; u.uE.value = o.d.eis; o.h += ((o.d === s ? 1 : 0) - o.h) * Math.min(1, dt * 5); u.uH.value = o.h; o.e.visible = o.d.eis > 0; o.s.material.opacity = o.d.eis > 0 ? .3 : Math.max(0, o.s.material.opacity - dt * .2); if (o.d === s) ziel = o; if (o.d.eis <= 0) { o.frei += dt; if (o.t) { const t = o.frei, h = Math.max(0, Math.sin(t * 5.4)) * (t < 3.4 ? .34 : .05); o.t.position.y = o.d.y + h; o.t.rotation.y += dt * (t < 3.4 ? 2.4 * Math.max(0, Math.sin(t * 5.4)) : 0); o.t.scale.set(1 - h * .15, 1 + h * .25 - (h < .02 && t < 3.4 ? .06 : 0), 1 - h * .15); } } });
        sm.uniforms.uA.value += ((ziel ? 1 : 0) - sm.uniforms.uA.value) * Math.min(1, dt * 9); if (ziel) { a.copy(haupt); a.y += .42; a.x -= Math.sin(z.w) * .25; a.z -= Math.cos(z.w) * .25; b.set(ziel.d.x, ziel.d.y + (ziel.t ? .8 : 1.7), ziel.d.z); fl.position.copy(b).lerp(a, .16); b.sub(a); st.position.copy(a); st.scale.set(1, b.length() * .86, 1); st.quaternion.setFromUnitVectors(H, b.normalize()); if (Math.random() < dt * 26) welt.spruehen(fl.position, 2, 1.1, Math.random() < .5 ? '#ffc27a' : '#cfefff', .6, 5); } fl.material.opacity = sm.uniforms.uA.value * .55; st.visible = fl.visible = sm.uniforms.uA.value > .02; } };
    }
    // ---------- Fährte: Hufabdrücke, die langsam zuschneien, und das Fohlen ----------
    function hufBild() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.translate(64, 64); const v = g.createRadialGradient(0, 4, 20, 0, 4, 60); v.addColorStop(0, 'rgb(70,70,0)'); v.addColorStop(.72, 'rgb(60,60,0)'); v.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = v; g.fillRect(-64, -64, 128, 128); g.strokeStyle = 'rgb(255,0,0)'; g.lineWidth = 15; g.lineCap = 'round'; g.filter = 'blur(1.5px)'; g.beginPath(); g.ellipse(0, 0, 29, 35, 0, .75 * Math.PI, 2.25 * Math.PI); g.stroke(); g.fillStyle = 'rgb(200,0,0)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-11, 27); g.lineTo(11, 27); g.fill(); return new T.CanvasTexture(c); }
    function faehrteBild() {
      const g = new T.Group(); G.add(g); const W = q.weg, n = W.length * 2, pg = new T.PlaneGeometry(.66, .66); pg.rotateX(-Math.PI / 2); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { tB: { value: hufBild() }, uF: { value: -99 }, uT: U.uT }, vertexShader: 'attribute float aI;varying vec2 v;varying float vA,vI,vD;uniform float uF;void main(){v=uv;vI=aI;vA=smoothstep(0.,14.,aI-uF);vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying float vA,vI,vD;uniform sampler2D tB;uniform float uT;void main(){vec4 b=texture2D(tB,v);float a=(b.r*.85+b.g*.6)*vA*smoothstep(60.,34.,vD);vec3 c=mix(vec3(.07,.13,.30),vec3(.45,1.05,1.35),b.r*(.62+.38*sin(uT*2.5-vI*.35)));if(a<.01)discard;gl_FragColor=vec4(c,min(a,.92));}' });
      const im = new T.InstancedMesh(pg, m, n), ia = new Float32Array(n), M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Quaternion(), H = v3(0, 1, 0), no = v3(); W.forEach((p, i) => { for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, x = p.x + Math.cos(p.w) * .14 * s - Math.sin(p.w) * (k ? .5 : 0), z = p.z - Math.sin(p.w) * .14 * s - Math.cos(p.w) * (k ? .5 : 0), y = B.hoehe(x, z); no.set(B.hoehe(x - .4, z) - B.hoehe(x + .4, z), .8, B.hoehe(x, z - .4) - B.hoehe(x, z + .4)).normalize(); Q.setFromUnitVectors(H, no).multiply(Y.setFromAxisAngle(H, p.w)); im.setMatrixAt(i * 2 + k, M.compose(v3(x, y + .03, z), Q, v3(1, 1, 1))); ia[i * 2 + k] = i; } }); pg.setAttribute('aI', new T.InstancedBufferAttribute(ia, 1)); im.frustumCulled = false; im.renderOrder = 8; g.add(im);
      const f = figur('fohlen', true), s = schein('#8fd8ff', 4); s.material.opacity = .25; s.position.y = .7; const h = new T.Group(); h.add(f, s); g.add(h); let ph = 0;
      return { g, tu(z, dt) { const o = q.fohlen, u = f.userData.u; m.uniforms.uF.value = q.S.spurTempo ? q.front - 14 : -99; ph += dt * (o.tempo * .42); if (u) { u.uPh.value = ph; u.uA.value = klemm(o.tempo / 3.2, 0, 1); u.uN.value += dt * 1.6; } h.position.set(o.x, B.boden(o.x, o.z, z.y + 2), o.z); h.rotation.y = o.w; if (!o.da && Math.random() < dt * 5) welt.spruehen(v3(o.x, h.position.y + 1.2, o.z), 1, .5, '#9fe4ff', 1.4, -.4); } };
    }
    // ---------- Nordlicht: farbige Vorhänge am Himmel ----------
    function lichtBild() {
      const g = new T.Group(); G.add(g); const l = q.baender.map((b, i) => { const pg = new T.PlaneGeometry(q.S.band, BANDHOCH, 40, 1), p = pg.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setZ(k, Math.sin(x * .55 + i) * .9 + Math.sin(x * 1.3 + i * 2) * .3); } const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uF: { value: new T.Color(b.f) }, uA: { value: .3 } }, vertexShader: 'varying vec2 v;varying float vD;uniform float uT;void main(){v=uv;vec3 p=position;p.z+=sin(uT*.9+position.x*.7)*.5;vec4 q=modelViewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 v;varying float vD;uniform float uT,uA;uniform vec3 uF;\n' + FELLRAU + 'void main(){float x=v.x*26.,s=vn_(vec3(x,uT*.35,1.))*.6+vn_(vec3(x*2.7,uT*.6,5.))*.4;float hoch=.35+.6*vn_(vec3(v.x*7.,uT*.25,9.));float a=smoothstep(.0,.10,v.y)*smoothstep(hoch+.45,hoch*.35,v.y)*(.25+1.1*s*s);a+=smoothstep(.12,.05,abs(v.y-.10))*.55*(.6+.8*s);a*=smoothstep(0.,.05,v.x)*smoothstep(1.,.95,v.x);float ra=smoothstep(.018,.0,min(v.x,1.-v.x))*smoothstep(1.,.55,v.y)*smoothstep(0.,.05,v.y)*.9;vec3 c=mix(uF,uF.brg*.6+vec3(.25,.1,.45),smoothstep(.35,1.,v.y)*.55);gl_FragColor=vec4((c*a*1.25+uF*ra)*uA*smoothstep(.5,6.,vD),1.);}' });
        const o = new T.Mesh(pg, m); o.renderOrder = 10; o.frustumCulled = false; o.rotation.y = Math.atan2(b.rx, b.rz); g.add(o); return o; });
      return { g, tu(z, dt) { l.forEach((o, i) => { const b = q.baender[i], a = o.material.uniforms.uA, soll = i < q.n ? 0 : i === q.n ? 1.25 + .2 * Math.sin(U.uT.value * 4) : i === q.n + 1 ? .5 : .22; a.value += (soll - a.value) * Math.min(1, dt * 3); o.position.set(b.x, b.y, b.z); o.visible = a.value > .01; }); } };
    }
    // ---------- Schlitten mit Geschenken ----------
    const PAPIER = [['#b3202c', '#f0c76a'], ['#1f6f8f', '#f2f2ea'], ['#e8dcc4', '#b3202c'], ['#2f7a4a', '#f0c76a'], ['#6a3d8f', '#f3d9e6'], ['#c98a2c', '#fff3d6']];
    function geschenk(i) {
      const [f, b] = PAPIER[i], r = [[.52, .40, .46], [.44, .46, .42], [.50, .32, .50], [.40, .50, .40], [.46, .36, .42], [.42, .42, .42]][i], g = new T.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = f; x.fillRect(0, 0, 128, 128); x.fillStyle = b; x.globalAlpha = .34; for (let a = 0; a < 4; a++) for (let e = 0; e < 4; e++) { x.save(); x.translate(a * 32 + 16, e * 32 + 16 + (a % 2) * 8); for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.fillRect(-1, 0, 2, 9); } x.restore(); } x.globalAlpha = 1; x.fillStyle = b; x.fillRect(53, 0, 22, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      const s = new T.Shape(), k = .035, B_ = r[0] / 2 - k, D = r[2] / 2 - k; s.moveTo(-B_, -D); s.lineTo(B_, -D); s.lineTo(B_, D); s.lineTo(-B_, D); const e = new T.ExtrudeGeometry(s, { depth: r[1] - 2 * k, bevelSize: k, bevelThickness: k, bevelSegments: 4 }); e.rotateX(-Math.PI / 2); e.translate(0, k, 0); const uv = e.attributes.uv, p = e.attributes.position, no = e.attributes.normal; for (let j = 0; j < uv.count; j++) { const s_ = Math.abs(no.getX(j)) > .6 ? p.getZ(j) / r[2] : p.getX(j) / r[0]; uv.setXY(j, s_ + .5, Math.abs(no.getY(j)) > .6 ? p.getZ(j) / r[2] + .5 : p.getY(j) / r[1]); }
      const kern = new T.Mesh(e, new T.MeshStandardMaterial({ map: t, roughness: .5 })); kern.castShadow = kern.receiveShadow = true; g.add(kern); const bm = new T.MeshStandardMaterial({ color: b, roughness: .3, metalness: .15, side: T.DoubleSide }); for (const s_ of [1, -1]) { const u = new T.Mesh(new T.TorusGeometry(.085, .026, 8, 22), bm); u.scale.set(1.25, .85, 1.5); u.position.set(s_ * .09, r[1] + .05, 0); u.rotation.z = s_ * .5; u.castShadow = true; g.add(u); } const kn = new T.Mesh(new T.SphereGeometry(.04, 12, 8), bm); kn.position.y = r[1] + .03; g.add(kn); g.userData.h = r[1]; return g;
    }
    function schlittenBild() {
      const g = new T.Group(), s = figur('schlitten'); G.add(g); g.add(s); const lm = new T.MeshStandardMaterial({ color: '#4a2c18', roughness: .7 }), st = [1, -1].map(() => { const o = new T.Mesh(new T.CylinderGeometry(.024, .028, 1, 10), lm); o.castShadow = true; G.add(o); return o; }), li = schein('#ffc070', 3.2); li.position.set(0, 1.3, .3); li.material.opacity = .22; g.add(li);
      const PL = [[-.19, .46, -.42], [.20, .46, -.40], [-.17, .46, .06], [.19, .46, .06], [.02, .80, -.32], [.0, .92, .10]], ge = PL.map((p, i) => { const o = geschenk(i); o.rotation.y = (i * 1.7) % .7 - .35; G.add(o); return o; }), a = v3(), b = v3(), H = v3(0, 1, 0), nick = new T.Euler(0, 0, 0, 'YXZ'); let y = null;
      return { g, extra: [...st, ...ge], tu(z, dt) {
        const o = q.s, vx = -Math.sin(o.w), vz = -Math.cos(o.w), h1 = B.boden(o.x + vx * .9, o.z + vz * .9, z.y + 1), h2 = B.boden(o.x - vx * .9, o.z - vz * .9, z.y + 1), soll = (h1 + h2) / 2; y = y === null ? soll : misch(y, soll, Math.min(1, dt * 18)); nick.set(Math.atan2(h1 - h2, 1.8), o.w, klemm(-o.kraft * .012, -.14, .14)); g.position.set(o.x, y, o.z); g.rotation.copy(nick); g.updateMatrixWorld(true);
        ge.forEach((e, i) => { const k = q.gaben[i]; if (k.an) { a.set(...PL[i]); const wa = q.wackel * (i > 3 ? 1.5 : 1); a.x += klemm(o.kraft * .02, -.14, .14) * wa; g.localToWorld(a); e.position.copy(a); e.rotation.set(nick.x, o.w + (i * 1.7) % .7 - .35, nick.z + Math.sin(U.uT.value * 17 + i * 2) * .16 * wa - klemm(o.kraft * .02, -.2, .2) * wa); } else { const t = klemm((q.zeit - k.seit) / .7, 0, 1); a.set(k.x, k.y, k.z); b.copy(e.position); e.position.set(misch(b.x, k.x, Math.min(1, dt * 7)), t < 1 ? k.y + .9 * (1 - t) + .9 * t * (1 - t) : k.y, misch(b.z, k.z, Math.min(1, dt * 7))); e.rotation.set(0, i + t * 2.6, t < 1 ? t * 6.28 : .18); } });
        st.forEach((e, i) => { const x = i ? -.38 : .38; a.set(x, .52, -1.02); g.localToWorld(a); b.set(z.x + Math.cos(z.w) * x * 1.05 + Math.sin(z.w) * .05, z.y + .98, z.z - Math.sin(z.w) * x * 1.05 + Math.cos(z.w) * .05); e.position.copy(a).add(b).multiplyScalar(.5); b.sub(a); e.scale.set(1, b.length(), 1); e.quaternion.setFromUnitVectors(H, b.normalize()); });
        if (z.tempo > 3 && Math.random() < dt * z.tempo * 2.4) welt.spruehen(v3(o.x - vx * .9 + (Math.random() - .5), y + .08, o.z - vz * .9), 2, .5 + Math.abs(o.kraft) * .06, '#dcecff', .6, 3); } };
    }
    const BAU = { tanz: tanzBild, eis: eisBild, faehrte: faehrteBild, licht: lichtBild, schlitten: schlittenBild };
    const raus = t => { wegwerfen(t.g); (t.extra || []).forEach(wegwerfen); };
    return {
      // jedes Bild: p = laufende Aufgabe oder null
      tu(z, p, dt, haupt) { U.uT.value = (U.uT.value + dt) % 3600; const neu = p && ART[p.art] ? p : null; if (neu !== q) { if (teil) { const a = teil; teil = null; if (q.art === 'eis' || q.art === 'faehrte') nach.push({ t: a, q, rest: 7 }); else raus(a); } q = neu; if (q) { nach.splice(0).forEach(n => raus(n.t)); teil = BAU[q.art](); } } if (teil) teil.tu(z, dt, haupt); for (const n of nach) { n.rest -= dt; const merk = q; q = n.q; if (n.q.art === 'eis') n.q.strahl = null; else n.q.fohlen.tempo = 0; n.t.tu(z, dt, haupt); q = merk; } while (nach.length && nach[0].rest <= 0) raus(nach.shift().t); },
      weg() { if (teil) raus(teil); nach.splice(0).forEach(n => raus(n.t)); teil = q = null; }, figur
    };
  }
  w.Nord = { ART, STUFEN, FIGUR, FARBEN, HUETTE, FAHRT, beginn, lenke, schritt, TEXT, START_TEXT, laden, hat: n => !!DATEN[n], bild, linie };
})(window);
