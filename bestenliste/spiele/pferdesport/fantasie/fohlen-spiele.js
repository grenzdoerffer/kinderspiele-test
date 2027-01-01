// Eigene Aufgaben des Fohlens auf der Wiese im grünen Tal: Schmetterlinge fangen, Hüpfpfad, Verstecken. Das Kind lenkt dabei das Fohlen selbst.
// Oben die Regeln (ohne Bild, werden von ritt.js aufgerufen), unten das Bild dazu (wird von spiel.js aufgerufen).
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v, wi = a => Math.atan2(Math.sin(a), Math.cos(a)), weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const M = { x: 86, z: 190 }, ARTEN = ['falter', 'huepf', 'versteck'];
  const STUFEN = {
    leicht: { tempo: 6, falter: 6, falterZeit: 0, flieht: 0, hoch: 0, fang: 1.6, holz: 6, hoehe: .30, holzOk: 4, holzZeit: 0, suchen: 3, suchZeit: 0, ruf: 6 },
    mittel: { tempo: 7, falter: 8, falterZeit: 90, flieht: 1.6, hoch: 3, fang: 1.35, holz: 8, hoehe: .42, holzOk: 6, holzZeit: 45, suchen: 4, suchZeit: 110, ruf: 9 },
    schwer: { tempo: 8, falter: 10, falterZeit: 75, flieht: 2.6, hoch: 2, fang: 1.2, holz: 10, hoehe: .54, holzOk: 9, holzZeit: 34, suchen: 5, suchZeit: 95, ruf: 14 }
  };
  const NAME = { falter: 'Schmetterlinge fangen', huepf: 'Hüpfpfad', versteck: 'Verstecken spielen' };
  const START_TEXT = { falter: 'Lauf zu den Schmetterlingen. Hohe fängst du im Sprung', huepf: 'Spring über alle Baumstämme', versteck: 'Augen zu und zählen, dann such deinen Freund' };
  const KURZ = { falter: 'Fang sie auf der Wiese, hohe im Sprung.', huepf: 'Spring über die Baumstämme.', versteck: 'Such das andere Fohlen.' };
  const boden = (x, z) => B.hoehe(x, z);
  // Hüpfpfad: eine geschwungene Runde um die Wiese
  const PF = a => { const q = 15 + 2.2 * Math.sin(3 * a); return { x: M.x + Math.cos(a) * q, z: M.z + Math.sin(a) * q }; }, A0 = Math.PI / 2;
  const richtung = a => { const p = PF(a - .02), q = PF(a + .02); return Math.atan2(-(q.x - p.x), -(q.z - p.z)); };
  // Verstecke: Strohrolle, Mauer oder Bretterwand, immer hoch genug für ein ganzes Fohlen
  const VERSTECKE = [[0, -15, 0], [13, -9, 1], [16, 6, 2], [6, 15.5, 0], [-9, 13, 1], [-17, 1, 2], [-10, -11, 0]].map(([x, z, art], i) => ({ x: M.x + x, z: M.z + z, art, ry: Math.atan2(x, z) + (i % 2 ? .16 : -.16) }));
  const ZU = .8, ZAHL = .8, BIS = 5, AUF = ZU + ZAHL * BIS;            // Augen zu, bis fünf zählen, Augen auf

  function ort(art) { if (art === 'huepf') { const p = PF(A0); return { x: p.x, z: p.z, w: richtung(A0) }; } return { x: M.x, z: M.z + (art === 'falter' ? 17 : 4), w: 0 }; }

  function platzWaehlen(z, q) {
    const l = VERSTECKE.map((v, i) => i).filter(i => i !== q.wo);          // jedes Mal neu gelost, nur nie zweimal hintereinander dasselbe
    const i = l[Math.floor(Math.random() * l.length)], v = VERSTECKE[i], dx = v.x - z.x, dz = v.z - z.z; q.wo = i;
    // hinter dem Versteck, vom suchenden Fohlen aus gesehen, längs zur Wand
    const a = Math.hypot(dx, dz); return { x: v.x + dx / a * 1.15, z: v.z + dz / a * 1.15, w: v.ry + Math.PI / 2 };
  }

  function beginn(z, art) {
    const S = STUFEN[z.stufe], q = { art, zeit: 0, eigen: true, klein: true, S, n: 0 };
    if (art === 'falter') {
      q.f = []; for (let i = 0; i < S.falter; i++) { const a = i * 2.39996 + .4, r = 5 + 13 * Math.sqrt((i + .5) / S.falter), hoch = !!S.hoch && i % S.hoch === S.hoch - 1; q.f.push({ i, x: M.x + Math.cos(a) * r, z: M.z + Math.sin(a) * r - 2, hx: M.x + Math.cos(a) * r, hz: M.z + Math.sin(a) * r - 2, ph: i * 1.7, hoch, y: 0, da: false }); }
    } else if (art === 'huepf') {
      q.h = []; for (let i = 0; i < S.holz; i++) { const a = A0 + (i + 1) / (S.holz + .35) * 6.2832, p = PF(a); q.h.push({ i, x: p.x, z: p.z, ry: richtung(a), y: boden(p.x, p.z), h: S.hoehe, lz: null, war: false, ok: false }); } q.ok = 0;
    } else {
      for (const v of VERSTECKE) for (const s of [-1.1, -.4, .4, 1.1]) z.hindernis.push({ x: v.x + Math.cos(v.ry) * s, z: v.z - Math.sin(v.ry) * s, r: .42, y: boden(v.x, v.z), foSpiel: true });
      q.wo = -1; q.freund = { x: M.x + .9, z: M.z - .6, y: 0, w: Math.PI, v: 0, art: 'freut', t: -1.2, sieht: true }; q.freund.y = boden(q.freund.x, q.freund.z); q.ruf = 3;
    }
    return q;
  }
  function raeume(l) { for (let i = l.length - 1; i >= 0; i--) if (l[i].foSpiel) l.splice(i, 1); }
  const lenke = (z, q, e) => q.freund && q.freund.art === 'zaehlt' ? Object.assign({}, e, { lenk: 0, schneller: false, sprung: false, sprungNeu: false, rueck: false }) : e;

  function schritt(z, q, dt, ende, melde) {
    const S = q.S, weg = weit(z, M) > 40; q.weg = weg; q.ziel = null;
    if (q.art === 'falter') {
      let nah = 1e9, best = null; const mx = z.x - Math.sin(z.w) * .55, mz = z.z - Math.cos(z.w) * .55, my = z.y + .95;
      for (const f of q.f) {
        if (f.da) continue; const t = q.zeit * .55 + f.ph * 3; let zx = f.hx + (Math.sin(t) + .5 * Math.sin(t * 2.3)) * 1.5, zz = f.hz + (Math.cos(t * .9) + .5 * Math.sin(t * 1.7)) * 1.5;
        // Kommt das Fohlen schnell näher, weicht der Schmetterling etwas aus
        const d = Math.hypot(f.x - mx, f.z - mz); if (S.flieht && d < 4.5 && d > .01) { f.hx += (f.x - mx) / d * S.flieht * dt; f.hz += (f.z - mz) / d * S.flieht * dt; } { const a = Math.hypot(f.hx - M.x, f.hz - M.z); if (a > 19) { f.hx = M.x + (f.hx - M.x) * 19 / a; f.hz = M.z + (f.hz - M.z) * 19 / a; } }
        const k = 1 - Math.exp(-dt * 2.2); f.x += (zx - f.x) * k; f.z += (zz - f.z) * k; f.y = boden(f.x, f.z) + (f.hoch ? 2.15 : .95) + .22 * Math.sin(q.zeit * 1.9 + f.ph);
        if (Math.hypot(f.x - mx, f.z - mz) < S.fang && Math.abs(f.y - my) < .85) { f.da = true; f.ab = q.zeit; q.n++; melde('falter', f); if (q.n === q.f.length) { ende(true, {}); return; } continue; }
        if (d < nah) { nah = d; best = f; }
      }
      q.ziel = weg ? M : best; if (S.falterZeit && q.zeit > S.falterZeit) ende(false, { grund: 'zeit' });
    } else if (q.art === 'huepf') {
      const h = q.h[q.n]; q.ziel = h;
      for (const o of q.h) {
        const X = z.x - o.x, Z = z.z - o.z, c = Math.cos(o.ry), s = Math.sin(o.ry), lx = X * c - Z * s, lz = X * s + Z * c; if (Math.hypot(X, Z) > 6) { o.lz = null; continue; }
        if (o.i === q.n && o.lz !== null && o.lz * lz <= 0 && o.lz !== lz && Math.abs(lx) < 2.5) { o.war = true; o.ok = z.y - o.y > o.h - .12; q.n++; if (o.ok) q.ok++; else z.tempo *= .5; melde(o.ok ? 'huepfOk' : 'huepfUm', o); if (q.n === q.h.length) { ende(q.ok >= S.holzOk, { ok: q.ok, von: q.h.length, grund: 'holz' }); return; } }
        o.lz = lz;
      }
      if (S.holzZeit && q.zeit > S.holzZeit) ende(false, { grund: 'zeit' });
    } else {
      const f = q.freund, d = weit(f, z); q.d = d;
      if (f.art === 'steht') {
        q.ruf -= dt; if (q.ruf <= 0) { q.ruf = S.ruf; melde('freundRuft', f); }
        if (d < 2.3) { q.n++; f.art = 'freut'; f.t = 0; f.letzt = q.n >= S.suchen; melde('entdeckt', f); if (f.letzt) { ende(true, {}); return; } }
      } else if (f.art === 'freut') { f.t += dt; f.w += klemm(wi(Math.atan2(-(z.x - f.x), -(z.z - f.z)) - f.w), -dt * 7, dt * 7); if (f.t > 1.7) { f.art = 'zaehlt'; f.t = 0; f.zahl = 0; melde('augenzu'); } q.zeit -= dt; }
      else {
        // Erst wenn das Bild ganz dunkel ist, verschwindet das andere Fohlen, und beide stehen neu: das suchende in der Mitte, das andere im gelosten Versteck
        f.t += dt; q.zeit -= dt; z.tempo = 0; if (f.sieht && f.t > ZU) { f.sieht = false; z.x = M.x; z.z = M.z; z.y = boden(M.x, M.z); z.luft = false; z.vy = 0; Object.assign(f, platzWaehlen(z, q)); f.v = 0; }
        const n = Math.min(BIS, Math.floor((f.t - ZU) / ZAHL) + 1); if (f.t > ZU && n > f.zahl) { f.zahl = n; melde('zaehlt', n); }
        if (f.t > AUF) { f.art = 'steht'; f.sieht = true; q.ruf = 2.5; melde('augenauf'); }
      }
      f.y = boden(f.x, f.z); if (weg) q.ziel = M; if (S.suchZeit && q.zeit > S.suchZeit) ende(false, { grund: 'zeit' });
    }
  }
  const rest = (p, z) => z ? '  ·  noch ' + Math.ceil(Math.max(0, z - p.zeit)) + ' s' : '';
  const TEXT = {
    falter: p => p.weg ? 'Zurück zur Wiese' : p.n + ' von ' + p.f.length + ' Schmetterlingen' + rest(p, p.S.falterZeit),
    huepf: p => p.ok + ' von ' + p.h.length + ' übersprungen' + rest(p, p.S.holzZeit),
    versteck: p => p.freund.art === 'zaehlt' ? 'Dein Freund versteckt sich' : p.weg ? 'Zurück zur Wiese' : 'Gefunden: ' + p.n + ' von ' + p.S.suchen + (p.freund.art === 'steht' ? '  ·  ' + (p.d < 5.5 ? 'heiß!' : p.d < 10 ? 'warm' : p.d < 13.5 ? 'lauwarm' : 'kalt') : '') + rest(p, p.S.suchZeit)
  };

  // ---------- Bild ----------
  const FARBEN = ['#ffb23e', '#6fb8ff', '#ff86b4', '#b58cff', '#7fe08a', '#ffe06a'];
  function bild(welt, r) {
    const q = r.pr, g = new T.Group(), weg = []; welt.szene.add(g); let uhr = 0, freund = null, stoffF = null, nick = 0, schatten = null; const teile = [];
    if (q.art === 'falter') {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.5, 0, 0, .5, 1, 0, .5, 1, 0, -.5], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([.5, 1, .5, 0, 1, 0, 1, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); weg.push(geo);
      stoffF = FARBEN.map(f => { const m = new T.MeshBasicMaterial({ map: welt.falterBild, color: new T.Color(f).multiplyScalar(1.7), alphaTest: .4, side: T.DoubleSide }); weg.push(m); return m; });
      for (const f of q.f) { const o = new T.Group(), a = new T.Mesh(geo, stoffF[f.i % 6]), b = new T.Mesh(geo, stoffF[f.i % 6]), s = welt.schein(FARBEN[f.i % 6], 1.5); b.scale.x = -1; o.add(a, b); s.scale.multiplyScalar(1); g.add(o, s); teile.push({ o, a, b, s, w: 0, x: f.x, z: f.z }); }
    } else if (q.art === 'huepf') for (const h of q.h) { const e = welt.huerde(h.x, h.z, h.ry, h.y, 0, h.h); e.g.scale.x = .62; teile.push(e); }
    else {
      for (const v of VERSTECKE) { const e = welt.versteck(v.x, v.z, v.ry, boden(v.x, v.z), v.art); if (v.art) e.g.scale.set(1.24, 1.2, 1); teile.push(e); }
      freund = w.Fohlen.gestalt(); if (freund) { const l = w.Fohlen.AUSSEHEN, mein = r.foFell || 0, i = [2, 7, 5, 1].find(k => k !== mein && l.fell[k]); freund.kleide({ fell: i, muster: 'schecke', zeichen: 3 === i ? 0 : 3, mfarbe: 4, mfarbe2: 5, schmuck: 'tuch', schfarbe: 8 }); freund.setzeStaub(0); freund.g.scale.setScalar(1.06); g.add(freund.g); }
    }
    return {
      art: q.art, freund: () => freund,
      tu(r, dt) {
        uhr += dt;
        if (q.art === 'falter') q.f.forEach((f, i) => { const e = teile[i]; let x = f.x, y = f.y, z = f.z; if (f.da) { /* gefangene Schmetterlinge tanzen um das Fohlen */ const t = Math.min(1, (e.t = (e.t || 0) + dt) / .8), a = uhr * 1.5 + i * 6.2832 / q.f.length, X = r.x + Math.cos(a) * .95, Z = r.z + Math.sin(a) * .95, Y = r.y + 1.35 + .22 * Math.sin(uhr * 2.3 + i); x = f.x + (X - f.x) * t; y = f.y + (Y - f.y) * t; z = f.z + (Z - f.z) * t; }
          const dx = x - e.x, dz = z - e.z; if (Math.hypot(dx, dz) > .002) e.w += wi(Math.atan2(-dx, -dz) - e.w) * Math.min(1, dt * 5); e.x = x; e.z = z; e.o.position.set(x, y, z); e.o.rotation.set(.25, e.w, 0, 'YXZ'); e.o.scale.setScalar(f.da ? .19 : .42); const s = Math.sin(uhr * (12 + i % 3 * 2) + i) * .8 + .35; e.a.rotation.z = s; e.b.rotation.z = -s; e.s.position.set(x, y, z); e.s.visible = !f.da; });
        else if (q.art === 'huepf') q.h.forEach((h, i) => { const e = teile[i]; if (h.war && !h.ok && !(e.fall >= 1)) { e.fall = Math.min(1, (e.fall || 0) + dt * 2); const t = e.fall; e.ob.position.set(0, e.oy * (1 - t) + .3 * Math.sin(t * Math.PI), .8 * t); e.ob.rotation.x = t * 2.2; } });
        else if (freund) {
          const f = q.freund, h = f.art === 'freut' || (f.letzt && f.t < 4) ? Math.abs(Math.sin((nick += dt) * 5.2)) * .38 : (nick = 0); if (f.letzt) f.t += dt; freund.g.visible = f.sieht; { const s = f.art !== 'steht' || !!f.letzt; if (s !== schatten) { schatten = s; freund.g.traverse(o => { if (o.isMesh) { if (o.userData.wirft === undefined) o.userData.wirft = o.castShadow; o.castShadow = s && o.userData.wirft; } }); } } freund.hatFluegel = false; freund.offen = freund.luft = freund.schwimmt = 0; w.Fohlen.gang(freund, h ? 3 : f.v, dt); freund.g.position.set(f.x, f.y + h, f.z); freund.g.rotation.set(0, f.w, 0); freund.u.uK.value += ((f.art === 'steht' && !f.letzt ? .34 : 0) - freund.u.uK.value) * Math.min(1, dt * 3);
        }
      },
      weg() { welt.szene.remove(g); if (q.art !== 'falter') teile.forEach(e => { welt.szene.remove(e.g); e.g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }); weg.forEach(o => o.dispose()); raeume(welt.hindernis); }
    };
  }
  w.FohlenSpiele = { ARTEN, STUFEN, NAME, START_TEXT, KURZ, TEXT, FARBEN, MITTE: M, VERSTECKE, ort, beginn, lenke, schritt, raeume, bild };
})(window);
