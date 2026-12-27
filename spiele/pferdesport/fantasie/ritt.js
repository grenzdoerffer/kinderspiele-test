// Reiten, Springen, Fliegen und die drei Prüfungen. Kennt kein Bild; meldet alles über Ereignisse.
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v;
  const STUFEN = {
    leicht: { max: 10, huerde: .55, sauber: 4, zeit: 0, ring: 5, ringZeit: 0, rune: 5.5, runenZeit: 45, kraft: 0, sinkt: 2.2 },
    mittel: { max: 12, huerde: .80, sauber: 5, zeit: 58, ring: 3.9, ringZeit: 15, rune: 4.2, runenZeit: 27, kraft: 9, sinkt: 3 },
    schwer: { max: 14, huerde: 1.05, sauber: 6, zeit: 44, ring: 2.9, ringZeit: 9, rune: 3.3, runenZeit: 18, kraft: 5.5, sinkt: 4 }
  };
  const HUERDEN = [.13, .25, .37, .49, .61, .73, .86].map((u, i) => { const p = B.PFAD.getPointAt(u), t = B.PFAD.getTangentAt(u); return { x: p.x, z: p.z, ry: Math.atan2(t.x, t.z), art: [0, 2, 1, 0, 2, 1, 0][i], y: B.hoehe(p.x, p.z) }; });
  const ZIEL = B.PFAD.getPointAt(.98), RINGE = [[-10, 14, 82], [18, 20, 55], [52, 27, 30], [80, 34, -2], [76, 41, -40], [46, 49, -72], [6, 56, -84], [-18, 63, -58]];
  const RUNEN = [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283 + .3, r = i % 2 ? 11 : 18.5; return { x: B.RUINE.x + Math.cos(a) * r, z: B.RUINE.z + Math.sin(a) * r }; });
  const KRISTALLE = [[-16, 176], [48, 150], [112, 118], [-120, 60], [-205, 20], [-60, -110], [60, -150], [185, -60], [B.INSEL.x - 6, B.INSEL.z + 8, 1], [B.INSEL.x + 11, B.INSEL.z - 12, 1], [B.INSEL2.x, B.INSEL2.z, 1], [B.INSEL3.x, B.INSEL3.z, 1]].map(k => ({ x: k[0], z: k[1], y: (k[2] ? B.boden(k[0], k[1], 999) : Math.max(.2, B.hoehe(k[0], k[1]))) + 1.7, insel: !!k[2] }));
  const START = { sprung: { x: -58, z: 150 }, ringe: { x: -10, z: 116 }, runen: { x: B.RUINE.x, z: B.RUINE.z } };

  function neu(stufe, kann, hindernis) {
    const S = STUFEN[stufe], z = { x: B.STALL.x, z: B.STALL.z - 9, y: 0, w: 0, tempo: 0, vy: 0, luft: false, fliegt: false, schlaegt: false, kraft: 1, lenk: 0, nass: false, uhr: 0, luftzeit: 0, landet: false, ereignisse: [], pr: null, geholt: new Set(), huerden: HUERDEN.map(h => Object.assign({ h: S.huerde, lz: null, um: 0 }, h)), runen: RUNEN.map(r => Object.assign({ an: 0 }, r)), S, stufe };
    z.y = B.boden(z.x, z.z, 999); const melde = (n, wert) => z.ereignisse.push({ n, wert }); let hinweis = 0, randZeit = 0;
    const lokal = h => { const X = z.x - h.x, Z = z.z - h.z, c = Math.cos(h.ry), s = Math.sin(h.ry); return [X * c - Z * s, X * s + Z * c]; };
    const brauche = t => { if (z.uhr > hinweis) { hinweis = z.uhr + 9; melde('brauche', t); } };
    const ende = (gut, mehr) => { const p = z.pr; z.pr = null; z.runen.forEach(r => { r.an = gut && p.art === 'runen' ? 1 : 0; }); z.sperre = z.uhr + (gut ? 6 : 3.5); melde(gut ? 'geschafft' : 'verloren', Object.assign({ art: p.art, zeit: p.zeit }, mehr)); };

    function schritt(dt, e) {
      z.uhr += dt; z.lenk += (e.lenk - z.lenk) * Math.min(1, dt * 7);
      const vx = -Math.sin(z.w), vz = -Math.cos(z.w), hier = B.hoehe(z.x, z.z), vor = B.boden(z.x + vx * 1.6, z.z + vz * 1.6, z.y + .6), steil = z.luft ? 0 : klemm((vor - z.y) / 1.6, -1.5, 3);
      // Landen: einmal tippen, dann sinkt das Pferd von selbst und wird dabei langsamer. Neu "Fliegen" bricht ab.
      if (z.landet && (!z.fliegt || e.sprungNeu)) z.landet = false; if (e.landenNeu && z.fliegt) { z.landet = true; melde('landet'); }
      let max = S.max * (z.fliegt ? 1.12 : 1) * (z.nass ? .5 : 1) * klemm(1.05 - Math.max(0, steil) * .75, .0, 1);
      if (z.landet) max = Math.min(max, 5 + Math.max(0, z.y - z.boden) * .5);
      if (e.schneller && z.tempo < max) z.tempo = Math.min(max, z.tempo + dt * (z.luft && !z.fliegt ? 1 : 5.5)); else { const br = e.schneller ? 9 : z.fliegt ? 1.4 : z.luft ? .3 : 3.6; z.tempo = Math.max(z.fliegt ? 5 : e.schneller ? Math.min(max, z.tempo) : 0, z.tempo - dt * br); }
      if (z.fliegt && z.tempo < 5) z.tempo = Math.min(5, z.tempo + dt * 4);
      z.w -= z.lenk * dt * (z.fliegt ? 1.25 : 1.65 - .5 * z.tempo / S.max);
      let nx = z.x + vx * z.tempo * dt, nz = z.z + vz * z.tempo * dt;
      // Bäume, Säulen, Felsen: seitlich vorbeischieben
      for (const h of hindernis) { if (Math.abs(h.x - nx) > 5 || Math.abs(h.z - nz) > 5 || Math.abs(h.y - z.y) > 5.5) continue; for (const o of [1.0, -.4]) { const dx = nx + vx * o - h.x, dz = nz + vz * o - h.z, d = Math.hypot(dx, dz), r = h.r + .38; if (d < r && d > .001) { nx += dx / d * (r - d); nz += dz / d * (r - d); if (o > 0) { const fr = -(dx * vx + dz * vz) / d; if (fr > .75 && z.tempo > 5) melde('stoss'); z.tempo *= 1 - Math.max(0, fr) * Math.min(1, dt * 7); } } } }
      // schwebende Inseln von unten und von der Seite
      for (const o of [B.INSEL, B.INSEL2, B.INSEL3]) { const ti = o.h - z.y; if (ti < .9 || ti > o.r * 1.5) continue; const r = o.r * (1 - ti / (o.r * 1.5)) + 1.4, dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz); if (d < r) { nx = o.x + dx / d * r; nz = o.z + dz / d * r; } }
      const d = Math.hypot(nx, nz); if (d > 292) { nx *= 292 / d; nz *= 292 / d; if (z.uhr > randZeit) { randZeit = z.uhr + 8; melde('rand'); } }
      z.x = nx; z.z = nz;
      const g0 = B.boden(nx, nz, z.y), g = Math.max(g0, -1.0), warNass = z.nass; z.boden = g; z.nass = !z.luft && g0 < -.45;
      if (z.nass && !warNass) melde('platsch');
      if (e.sprungNeu && (!z.luft || (z.kuppe && z.luftzeit < .3))) { /* bergauf nimmt das Pferd den Anstieg mit */ z.luft = true; z.kuppe = false; z.vy = 6.5 + klemm(steil, 0, .4) * z.tempo; z.luftzeit = 0; z.nass = false; melde('absprung'); }
      if (z.luft) {
        z.luftzeit += dt; z.schlaegt = false;
        if (z.landet) { z.vy += (-klemm((z.y - z.boden) * .9, 1.3, 9) - z.vy) * Math.min(1, dt * 3.5); if (S.kraft) z.kraft = Math.min(1, z.kraft + dt * .03); }
        else if (kann.fluegel && e.sprung && (z.luftzeit > .24) && (z.kraft > 0 || !S.kraft)) { if (!z.fliegt) { z.fliegt = true; melde('fliegt'); } z.schlaegt = true; const ziel = klemm((90 - z.y) * .6, -2, 5.4); z.vy += (ziel - z.vy) * Math.min(1, dt * 4); if (S.kraft) z.kraft = Math.max(0, z.kraft - dt / S.kraft); }
        else if (z.fliegt) { z.vy += (-S.sinkt - z.vy) * Math.min(1, dt * 1.7); if (S.kraft) z.kraft = Math.min(1, z.kraft + dt * .03); }
        else z.vy -= 14 * dt;
        z.y += z.vy * dt;
        if (z.y <= g) { z.y = g; z.luft = z.fliegt = z.schlaegt = z.landet = false; melde(g0 < -.45 ? 'platsch' : 'landung', -z.vy); z.vy = 0; }
      } else { if (z.y - g > .7) { z.luft = z.kuppe = true; z.vy = 0; z.luftzeit = 0; } else z.y += (g - z.y) * Math.min(1, dt * 22); z.kraft = Math.min(1, z.kraft + dt * .4); }

      KRISTALLE.forEach((k, i) => { if (!z.geholt.has(i) && Math.hypot(k.x - z.x, k.z - z.z) < 2.5 && Math.abs(k.y - .3 - (z.y + 1.2)) < 3) { z.geholt.add(i); melde('kristall', i); } });
      // Hürden
      const p = z.pr;
      z.huerden.forEach((h, i) => {
        if (Math.abs(h.x - z.x) > 12 || Math.abs(h.z - z.z) > 12) { h.lz = null; return; }
        const [lx, lz] = lokal(h); if (h.lz !== null && !h.um && h.lz * lz <= 0 && h.lz !== lz && Math.abs(lx) < 3.7) { const frei = z.y - h.y > h.h - .28; if (!frei) { h.um = 1; z.tempo *= .5; melde('gerissen', i); } else melde('sauber', i); if (p && p.art === 'sprung' && lz > h.lz) { p.war.add(i); if (frei) p.ok.add(i); } } h.lz = lz;
      });
      if (p) p.zeit += dt;
      const bereit = !p && z.uhr > (z.sperre || 0), nah = (q, r) => Math.hypot(q.x - z.x, q.z - z.z) < r;
      if (bereit && nah(START.sprung, 3.4)) { z.huerden.forEach(h => { h.um = 0; h.lz = null; }); z.pr = { art: 'sprung', zeit: 0, war: new Set(), ok: new Set() }; melde('beginn', 'sprung'); }
      else if (bereit && nah(START.ringe, 3.4)) { if (!kann.fluegel) brauche('ringe'); else { z.pr = { art: 'ringe', zeit: 0, n: 0, rest: S.ringZeit, vor: null }; z.kraft = 1; melde('beginn', 'ringe'); } }
      else if (bereit || (p && p.art === 'runen')) for (const r of z.runen) if (nah(r, S.rune) && z.y - B.RUINE.h < 5) { if (!kann.horn) { brauche('runen'); break; } if (r.an > 0) { continue; } if (!z.pr) { z.runen.forEach(q => { q.an = 0; }); z.pr = { art: 'runen', zeit: 0, rest: S.runenZeit }; melde('beginn', 'runen'); } r.an = 1; melde('rune', z.runen.filter(q => q.an).length); }
      const q = z.pr;
      if (q && q.art === 'sprung') {
        const n = q.ok.size; let naechste = 0; while (naechste < 7 && q.war.has(naechste)) naechste++; q.ziel = naechste < 7 ? z.huerden[naechste] : ZIEL;
        if (nah(ZIEL, 6)) { const zeitOk = !S.zeit || q.zeit <= S.zeit; ende(n >= S.sauber && zeitOk, { ok: n, grund: zeitOk ? 'huerden' : 'zeit' }); }
        else if ((S.zeit && q.zeit > S.zeit) || q.zeit > 240) ende(false, { ok: n, grund: 'zeit' });
      } else if (q && q.art === 'ringe') {
        const r = RINGE[q.n], a = q.n ? RINGE[q.n - 1] : [START.ringe.x, 8, START.ringe.z], ri = new T.Vector3(r[0] - a[0], r[1] - a[1], r[2] - a[2]).normalize(), v = new T.Vector3(z.x - r[0], z.y + 1.3 - r[1], z.z - r[2]), t = v.dot(ri), quer = Math.sqrt(Math.max(0, v.lengthSq() - t * t));
        if (q.vor !== null && q.vor * t <= 0 && quer < S.ring) { q.n++; q.vor = null; z.kraft = 1; q.rest = S.ringZeit; melde('ring', q.n); if (q.n === RINGE.length) ende(true, {}); } else q.vor = t;
        if (z.pr) { q.ziel = { x: RINGE[q.n][0], z: RINGE[q.n][2], y: RINGE[q.n][1] }; if (S.ringZeit && q.zeit > (q.n ? 0 : 8)) { q.rest -= dt; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } else if (q.zeit > 400) ende(false, { grund: 'zeit' }); }
      } else if (q && q.art === 'runen') { q.rest -= dt; const o = z.runen.filter(r => !r.an); if (!o.length) ende(true, {}); else { o.sort((a, b) => Math.hypot(a.x - z.x, a.z - z.z) - Math.hypot(b.x - z.x, b.z - z.z)); q.ziel = o[0]; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } }
    }
    z.schritt = schritt; z.abbrechen = () => { z.pr = null; }; return z;
  }
  w.Ritt = { neu, STUFEN, HUERDEN, RINGE, RUNEN, KRISTALLE, START, ZIEL };
})(window);
