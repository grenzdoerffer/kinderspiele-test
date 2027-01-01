// Reiten, Springen, Fliegen und die drei Prüfungen. Kennt kein Bild; meldet alles über Ereignisse.
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v, TIEF = 1.32;   // ab dieser Wassertiefe schwimmt das Pferd
  const STUFEN = {
    leicht: { max: 10, huerde: .55, sauber: 4, zeit: 0, ring: 5, ringZeit: 0, rune: 5.5, runenZeit: 45, kraft: 0, sinkt: 2.2, griff: 3.2 },
    mittel: { max: 12, huerde: .80, sauber: 5, zeit: 58, ring: 3.9, ringZeit: 15, rune: 4.2, runenZeit: 27, kraft: 9, sinkt: 3, griff: 2.2 },
    schwer: { max: 14, huerde: 1.05, sauber: 6, zeit: 44, ring: 2.9, ringZeit: 9, rune: 3.3, runenZeit: 18, kraft: 5.5, sinkt: 4, griff: 1.6 }
  };
  const GANG = { schritt: 1.75, trab: 4.1 };   // Schritt im Viertakt, Trab im Zweitakt; Galopp hat keine eigene Grenze
  // Orte der gewählten Landschaft (Welt.waehle ruft ort)
  let L, HUERDEN, ZIEL, RINGE, RUNEN, KRISTALLE, START;
  function ort() {
    L = B.L; HUERDEN = (L.eigen ? [] : [.13, .25, .37, .49, .61, .73, .86]).map((u, i) => { const p = L.PFAD.getPointAt(u), t = L.PFAD.getTangentAt(u); return { x: p.x, z: p.z, ry: Math.atan2(t.x, t.z), art: L.art[i], y: B.hoehe(p.x, p.z) }; });
    ZIEL = L.PFAD.getPointAt(.98); RINGE = L.RINGE; RUNEN = L.lampen; START = L.START;
    KRISTALLE = L.KRISTALLE.map(k => ({ x: k[0], z: k[1], y: (k[2] ? B.boden(k[0], k[1], 999) : Math.max(.2, B.hoehe(k[0], k[1]))) + 1.7 }));
    Object.assign(w.Ritt, { HUERDEN, RINGE, RUNEN, KRISTALLE, START, ZIEL });
  }

  function neu(stufe, kann, hindernis, von) {
    von = von || L.start; const S = STUFEN[stufe], z = { kann, x: von.x, z: von.z, y: 0, w: von.w, gl: von.w, rueck: 0, eis: false, innen: false, tempo: von.tempo || 0, vy: 0, luft: false, fliegt: false, schlaegt: false, kraft: 1, lenk: 0, nass: false, schwimmt: false, wind: false, boden: 0, uhr: 0, luftzeit: 0, landet: false, ereignisse: [], pr: null, geholt: new Set(), huerden: HUERDEN.map(h => Object.assign({ h: S.huerde, lz: null, um: 0 }, h)), runen: RUNEN.map(r => Object.assign({ an: 0 }, r)), S, stufe, hindernis, getragen: false, fern: true, klein: !!von.fohlen };
    z.y = B.imTunnel(z.x, z.z) ? B.hoehe(z.x, z.z) : B.boden(z.x, z.z, L.STALL ? L.STALL.h + 1 : 999); z.innen = B.imStall(z.x, z.z, 0); const melde = (n, wert) => z.ereignisse.push({ n, wert }); let hinweis = 0, randZeit = 0;
    const lokal = h => { const X = z.x - h.x, Z = z.z - h.z, c = Math.cos(h.ry), s = Math.sin(h.ry); return [X * c - Z * s, X * s + Z * c]; };
    const brauche = t => { if (z.uhr > hinweis) { hinweis = z.uhr + 9; melde('brauche', t); } };
    const ende = (gut, mehr) => { const p = z.pr; z.pr = null; z.runen.forEach(r => { r.an = gut && (p.art === 'runen' || p.art === 'eis') ? 1 : 0; }); z.fern = false; z.getragen = false; z.sperre = z.uhr + (gut ? 6 : 3.5); melde(gut ? 'geschafft' : 'verloren', Object.assign({ art: p.art, zeit: p.zeit }, mehr)); };

    function schritt(dt, e) {
      const SP = z.klein ? w.FohlenSpiele : L.hoehle ? w.HoehlenSpiele : L.abend ? w.KuestenSpiele : w.Nord; if (z.pr && z.pr.eigen) e = SP.lenke(z, z.pr, e, dt); if (z.pr && z.pr.art === 'lore') { z.uhr += dt; z.pr.zeit += dt; SP.schritt(z, z.pr, dt, ende, melde); return; }
      z.uhr += dt; z.lenk += (e.lenk - z.lenk) * Math.min(1, dt * 7);
      const vx = -Math.sin(z.w), vz = -Math.cos(z.w), hier = B.hoehe(z.x, z.z), vor = B.boden(z.x + vx * 1.6, z.z + vz * 1.6, z.y + .6), steil = z.luft ? 0 : klemm((vor - z.y) / 1.6, -1.5, 3);
      // Landen: einmal tippen, dann sinkt das Pferd von selbst und wird dabei langsamer. Neu "Fliegen" bricht ab.
      if (z.landet && (!z.fliegt || e.sprungNeu)) z.landet = false; if (e.landenNeu && z.fliegt) { z.landet = true; melde('landet');
        // Felsen im Meer: Liegt einer unter oder vor dem Pferd, trägt es die Landung genau dorthin
        z.platz = null; let nah = 1e9; for (const [px, pz, r, h] of L.KLIPPEN || []) { const dx = px - z.x, dz = pz - z.z, D = Math.hypot(dx, dz), vorn = D < .5 ? 1 : (dx * vx + dz * vz) / D; if (z.y > h - .2 && D < r + 34 && (D < r + 3 || vorn > .75) && D < nah) { nah = D; z.platz = { x: px, z: pz, r, h }; } } }
      if (z.platz && (!z.landet || Math.abs(e.lenk) > .5)) z.platz = null;
      let max = S.max * (z.fliegt ? (L.weite ? 1.75 : 1.12) : 1) * (z.luft ? 1 : 1 - .58 * klemm((-z.boden - .5) / (TIEF - .5), 0, 1)) * klemm(1.05 - Math.max(0, steil) * .75, .0, 1);
      if (z.klein) max *= w.FohlenSpiele.STUFEN[stufe].tempo / S.max; const gang = !z.pr && !z.luft && !z.schwimmt && GANG[z.gangart]; if (gang) max = Math.min(max, gang);
      if (z.landet) max = Math.min(max, 5 + Math.max(0, z.y - z.boden) * .5);
      if (e.schneller && z.tempo < max) z.tempo = Math.min(max, z.tempo + dt * (z.luft && !z.fliegt ? 1 : 5.5)); else { const br = e.schneller ? (gang ? 6 : 9) : z.fliegt ? 1.4 : z.luft ? .3 : 3.6; z.tempo = Math.max(z.fliegt ? 5 : e.schneller ? Math.min(max, z.tempo) : 0, z.tempo - dt * br); }
      if (z.fliegt && z.tempo < 5) z.tempo = Math.min(5, z.tempo + dt * 4);
      // Rückwärts: erst anhalten, dann langsam im Schritt nach hinten, nicht steil bergauf
      if (e.rueck && !e.schneller && !z.luft) { z.tempo = Math.max(0, z.tempo - dt * 9); if (z.tempo < .1) { z.tempo = 0; const hi = klemm(1.05 - Math.max(0, (B.boden(z.x - vx * 1.8, z.z - vz * 1.8, z.y + .6) - z.y) / 1.8) * .75, 0, 1); z.rueck += klemm(1.7 * hi - z.rueck, -dt * 6, dt * 2.6); } } else z.rueck = Math.max(0, z.rueck - dt * 5);
      z.w -= z.lenk * dt * (z.fliegt ? 1.25 : 1.65 - .5 * z.tempo / S.max);
      // Auf dem Eis rutscht das Pferd: Die Richtung der Bewegung folgt dem Kopf nur langsam
      z.eis = !!L.eis && !z.luft && hier < -.05; const ab = Math.atan2(Math.sin(z.w - z.gl), Math.cos(z.w - z.gl)); z.gl += ab * (z.eis ? Math.min(1, dt * S.griff) : 1);
      let nx = z.x - Math.sin(z.gl) * (z.tempo - z.rueck) * dt, nz = z.z - Math.cos(z.gl) * (z.tempo - z.rueck) * dt;
      if (z.platz) { const dx = z.platz.x - z.x, dz = z.platz.z - z.z, D = Math.hypot(dx, dz); z.tempo = Math.min(Math.max(z.tempo, 6), D * 1.3 + .2); if (D > 2) { const a = Math.atan2(-dx, -dz) - z.w; z.w += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3); z.gl = z.w; } const s = Math.min(1, z.tempo * dt / Math.max(D, .01)); nx = z.x + dx * s; nz = z.z + dz * s; }
      // Bäume, Säulen, Felsen: seitlich vorbeischieben
      for (const h of hindernis) { if (Math.abs(h.x - nx) > 5 || Math.abs(h.z - nz) > 5 || Math.abs(h.y - z.y) > 5.5) continue; for (const o of z.klein ? [.5, -.4] : z.rueck > 0 ? [1.0, -.4, -1.3] : [1.0, -.4]) { const dx = nx + vx * o - h.x, dz = nz + vz * o - h.z, d = Math.hypot(dx, dz), r = h.r + .38; if (d < r && d > .001) { nx += dx / d * (r - d); nz += dz / d * (r - d); if (o > 0) { const fr = -(dx * vx + dz * vz) / d; if (fr > .75 && z.tempo > 5) melde('stoss'); z.tempo *= 1 - Math.max(0, fr) * Math.min(1, dt * 7); } } } }
      // schwebende Inseln von unten und von der Seite
      for (const o of L.INSELN) { if (o.wolke) continue; /* durch Wolken fliegt man hindurch */ const ti = o.h - z.y; if (ti < .9 || ti > o.r * 1.5) continue; const r = o.r * (1 - ti / (o.r * 1.5)) + 1.4, dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz); if (d < r) { nx = o.x + dx / d * r; nz = o.z + dz / d * r; } }
      const tu = B.imTunnel(nx, nz); if (tu) { const t = tu.t, R = Math.hypot(t.x, t.z), ax = t.x / R, az = t.z / R; if (tu.l > -1 && tu.q > 2.7 && z.y < t.h + 9) { const s = (nx - t.x) * -az + (nz - t.z) * ax, k = Math.sign(s) * 2.7 - s; nx += -az * k; nz += ax * k; } if (t.berg && z.y >= t.h + 9 && tu.l > -1 && z.y < B.torDach(nx, nz) - 3) { nx -= ax * (tu.l + 1); nz -= az * (tu.l + 1); } if (t.zu && !t.berg && tu.l > -1.6) { nx -= ax * (tu.l + 1.6); nz -= az * (tu.l + 1.6); z.tempo = Math.min(z.tempo, 2); } if (tu.l > 11 && z.y < t.h + 9 && !t.zu && !z.fort) { z.fort = true; melde('tunnel', t); } }
      const d = Math.hypot(nx, nz); const rand = L.randVon ? L.randVon(nx) : L.rand || 292; if (d > rand && !tu) { nx *= rand / d; nz *= rand / d; if (z.uhr > randZeit) { randZeit = z.uhr + 8; melde('rand'); } }
      // Steilküste: am Fels entlang gleiten statt hinein
      if (L.fels) { const y = z.y + 1.1, k_ = z.rueck > .1 ? -1.1 : .8, px = nx + vx * k_, pz = nz + vz * k_, d_ = L.fels(px, y, pz); if (d_ < 1.5 && d_ > -4) { const e_ = .7, gx = (L.fels(px + e_, y, pz) - L.fels(px - e_, y, pz)) / (2 * e_), gz = (L.fels(px, y, pz + e_) - L.fels(px, y, pz - e_)) / (2 * e_), g_ = Math.hypot(gx, gz); if (g_ > .15) {
        // weich: erst die Bewegung zur Wand hin wegnehmen, dann sanft auf Abstand schieben
        const ux = gx / g_, uz = gz / g_, zu = Math.min(0, (nx - z.x) * ux + (nz - z.z) * uz), s_ = klemm((.8 - d_) / Math.max(.5, g_), 0, .6) * (d_ < .2 ? .6 : 1 - Math.exp(-dt * 9)); const weg = -zu * B.rechnen.sanft(1.5, .7, d_) + s_; nx += ux * weg; nz += uz * weg;
        const fr = -(ux * vx + uz * vz); if (d_ < .9) { if (fr > .75 && z.tempo > 5) melde('stoss'); z.tempo *= 1 - Math.max(0, fr) * Math.min(1, dt * 4); } } } }
      // Das Fohlen allein bleibt bei seiner Wiese
      if (z.klein) { const M = w.FohlenSpiele.MITTE, a = Math.hypot(nx - M.x, nz - M.z); if (a > 42) { nx = M.x + (nx - M.x) * 42 / a; nz = M.z + (nz - M.z) * 42 / a; } }
      z.x = nx; z.z = nz;
      const g0 = B.boden(nx, nz, z.y), g = Math.max(g0, -TIEF), warNass = z.nass; z.boden = g; z.nass = !z.luft && (g0 < -.12 || (z.y < g0 + .6 && B.flussTief(nx, nz) > .2)); { const sw = !z.luft && g0 < -TIEF; if (sw && !z.schwimmt) melde('schwimmt'); z.schwimmt = sw; }
      if (z.nass && !warNass) melde('platsch');
      const innen = B.imStall(nx, nz, 0) && z.y < B.dach(nx) - 1.7; if (innen !== z.innen) { z.innen = innen; melde('stall', innen); } z.decke = innen ? L.STALL.h + 2.4 : tu && tu.l > -1 && z.y < tu.t.h + 9 ? tu.t.h + 1.6 : L.decke ? L.decke(nx, nz) - 3.6 : 0;
      if (e.sprungNeu && (!z.luft || (z.kuppe && z.luftzeit < .3))) { /* bergauf nimmt das Pferd den Anstieg mit */ z.luft = true; z.kuppe = false; z.vy = (z.klein ? 5 : z.schwimmt && !kann.fluegel ? 4.2 : 6.5) + klemm(steil, 0, .4) * z.tempo; z.schwimmt = false; z.luftzeit = 0; z.nass = false; melde('absprung'); }
      if (z.luft) {
        z.luftzeit += dt; z.schlaegt = false;
        if (z.landet) { const D = z.platz ? Math.hypot(z.platz.x - z.x, z.platz.z - z.z) : 0, sinkt = !z.platz ? klemm((z.y - z.boden) * .9, 1.3, 9) : D < z.platz.r * .45 ? klemm((z.y - z.platz.h) * 1.1, 1.3, 7) : klemm((z.y - z.platz.h - 1.8) * 1.2, -4, 7); z.vy += (-sinkt - z.vy) * Math.min(1, dt * 3.5); if (S.kraft) z.kraft = Math.min(1, z.kraft + dt * .03); }
        else if ((kann.fluegel || z.getragen) && e.sprung && (z.luftzeit > .24) && (z.kraft > 0 || !S.kraft)) { if (!z.fliegt) { z.fliegt = true; melde('fliegt'); } z.schlaegt = true; const ziel = klemm((90 - z.y) * .6, -2, 5.4); z.vy += (ziel - z.vy) * Math.min(1, dt * 4); if (S.kraft) z.kraft = Math.max(0, z.kraft - dt / S.kraft); }
        else if (z.fliegt) { z.vy += (-S.sinkt - z.vy) * Math.min(1, dt * 1.7); if (S.kraft) z.kraft = Math.min(1, z.kraft + dt * .03); }
        else if (z.wind) z.vy += (-4.5 - z.vy) * Math.min(1, dt * 2.6);
        else { z.vy -= 14 * dt; if (z.vy < -1 && z.y - g > 4.5) { /* über den Rand geritten: Flügel auf, ohne Flügel trägt der Zauberwind */ if (kann.fluegel || z.getragen) { z.fliegt = true; z.vy = Math.max(z.vy, -3); melde('fliegt'); melde('gleitet'); } else { z.wind = true; melde('wind'); } } }
        z.y += z.vy * dt; if (z.decke && z.y > z.decke) { z.y = z.decke; z.vy = Math.min(0, z.vy); }
        if (z.y <= g) { z.y = g; z.luft = z.fliegt = z.schlaegt = z.landet = z.wind = false; if (z.platz) z.tempo = Math.min(z.tempo, .6); z.platz = null; melde(g0 < -.45 ? 'platsch' : 'landung', -z.vy); z.vy = 0; }
      } else { if (z.y - g > .7) { z.luft = z.kuppe = true; z.vy = 0; z.luftzeit = 0; } else z.y += (g - z.y) * Math.min(1, dt * 22); z.kraft = Math.min(1, z.kraft + dt * .4); }

      if (!z.klein) KRISTALLE.forEach((k, i) => { if (!z.geholt.has(i) && Math.hypot(k.x - z.x, k.z - z.z) < 2.5 && Math.abs(k.y - .3 - (z.y + 1.2)) < 3) { z.geholt.add(i); melde('kristall', i); } });
      // Hürden
      const p = z.pr;
      z.huerden.forEach((h, i) => {
        if (Math.abs(h.x - z.x) > 12 || Math.abs(h.z - z.z) > 12) { h.lz = null; return; }
        const [lx, lz] = lokal(h); if (h.lz !== null && !h.um && h.lz * lz <= 0 && h.lz !== lz && Math.abs(lx) < 3.7) { const frei = z.y - h.y > h.h - .28; if (!frei) { h.um = 1; z.tempo *= .5; melde('gerissen', i); } else melde('sauber', i); if (p && p.art === 'sprung' && lz > h.lz) { p.war.add(i); if (frei) p.ok.add(i); } } h.lz = lz;
      });
      if (p) p.zeit += dt;
      const nah = (q, r) => Math.hypot(q.x - z.x, q.z - z.z) < r; if (z.aus && !Object.keys(START).some(n => nah(START[n], 8)) && !z.runen.some(q => nah(q, S.rune + 3))) z.aus = false; const bereit = !p && !z.klein && !z.aus && z.uhr > (z.sperre || 0);
      if (L.eigen) {
        if (!z.fern && !Object.keys(START).some(n => nah(START[n], 8))) z.fern = true;
        if (bereit && z.fern && !z.luft) for (const n in START) if (nah(START[n], 3.2)) { if ((n === 'eis' && !kann.horn) || (SP.fehlt && SP.fehlt(n, kann))) brauche(n); else { if (n === 'eis') z.runen.forEach(q => { q.an = 0; }); z.pr = SP.beginn(z, n, hindernis); melde('beginn', n); } break; }
      } else if (bereit && nah(START.sprung, 3.4)) { z.huerden.forEach(h => { h.um = 0; h.lz = null; }); z.pr = { art: 'sprung', zeit: 0, war: new Set(), ok: new Set() }; melde('beginn', 'sprung'); }
      else if (bereit && nah(START.ringe, 3.4)) { if (!kann.fluegel) brauche('ringe'); else { z.pr = { art: 'ringe', zeit: 0, n: 0, rest: S.ringZeit, vor: null }; z.kraft = 1; melde('beginn', 'ringe'); } }
      else if (bereit || (p && p.art === 'runen')) for (const r of z.runen) if (nah(r, S.rune) && z.y - B.hoehe(r.x, r.z) < 5) { if (L.horn && !kann.horn) { brauche('runen'); break; } if (r.an > 0) { continue; } if (!z.pr) { z.runen.forEach(q => { q.an = 0; }); z.pr = { art: 'runen', zeit: 0, rest: S.runenZeit * L.zeitFaktor }; melde('beginn', 'runen'); } r.an = 1; melde('rune', z.runen.filter(q => q.an).length); }
      const q = z.pr;
      if (q && q.eigen) SP.schritt(z, q, dt, ende, melde);
      else if (q && q.art === 'sprung') {
        const n = q.ok.size; let naechste = 0; while (naechste < 7 && q.war.has(naechste)) naechste++; q.ziel = naechste < 7 ? z.huerden[naechste] : ZIEL;
        if (nah(ZIEL, 6)) { const zeitOk = !S.zeit || q.zeit <= S.zeit; ende(n >= S.sauber && zeitOk, { ok: n, grund: zeitOk ? 'huerden' : 'zeit' }); }
        else if ((S.zeit && q.zeit > S.zeit) || q.zeit > 240) ende(false, { ok: n, grund: 'zeit' });
      } else if (q && q.art === 'ringe') {
        const r = RINGE[q.n], a = q.n ? RINGE[q.n - 1] : [START.ringe.x, 8, START.ringe.z], ri = new T.Vector3(r[0] - a[0], r[1] - a[1], r[2] - a[2]).normalize(), v = new T.Vector3(z.x - r[0], z.y + 1.3 - r[1], z.z - r[2]), t = v.dot(ri), quer = Math.sqrt(Math.max(0, v.lengthSq() - t * t));
        if (q.vor !== null && q.vor * t <= 0 && quer < S.ring) { q.n++; q.vor = null; z.kraft = 1; q.rest = S.ringZeit; melde('ring', q.n); if (q.n === RINGE.length) ende(true, {}); } else q.vor = t;
        if (z.pr) { q.ziel = { x: RINGE[q.n][0], z: RINGE[q.n][2], y: RINGE[q.n][1] }; if (S.ringZeit && q.zeit > (q.n ? 0 : 8)) { q.rest -= dt; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } else if (q.zeit > 400) ende(false, { grund: 'zeit' }); }
      } else if (q && q.art === 'runen') { q.rest -= dt; const o = z.runen.filter(r => !r.an); if (!o.length) ende(true, {}); else { o.sort((a, b) => Math.hypot(a.x - z.x, a.z - z.z) - Math.hypot(b.x - z.x, b.z - z.z)); q.ziel = o[0]; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } }
    }
    if (z.klein) z.pr = w.FohlenSpiele.beginn(z, von.fohlen);
    z.schritt = schritt; z.abbrechen = () => { z.pr = null; z.getragen = false; };
    // Auftrag aufgeben und frei weiterreiten; neu beginnt er erst, wenn das Pferd die Startplätze einmal verlassen hat
    z.aufhoeren = () => { if (z.pr) { ende(false, { grund: 'ab' }); z.aus = true; } }; return z;
  }
  w.Ritt = { neu, STUFEN, ort };
})(window);
