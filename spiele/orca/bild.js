// Kamera, Meer, Himmel und Effekte. Alles selbst gezeichnet.
(function (wurzel) {
  'use strict';
  const O = wurzel.Orca, Figur = wurzel.Figur;
  const TAU = Math.PI * 2;
  const nah = function (a, b, rate, dt) { return a + (b - a) * (1 - Math.exp(-rate * dt)); };
  const klemmen = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const hasch = function (n) { const s = Math.sin(n * 91.7 + 13.1) * 24634.63; return s - Math.floor(s); };

  function neu(st) {
    return {
      kx: st.x, ky: st.y + 0.5, hoehe: 15, teile: [], worte: [], t: 0,
      alt: { x: st.x, y: st.y, winkel: st.winkel, rolle: st.rolle }
    };
  }

  // Vor jedem Rechenschritt merken: gezeichnet wird zwischen altem und neuem Stand.
  function merken(b, st) { b.alt.x = st.x; b.alt.y = st.y; b.alt.winkel = st.winkel; b.alt.rolle = st.rolle; }

  function teil(b, art, x, y, vx, vy, dauer, r) { if (b.teile.length < 380) b.teile.push({ art: art, x: x, y: y, vx: vx, vy: vy, t: 0, dauer: dauer, r: r }); }

  function spritzen(b, x, anzahl, kraft, ohneWelle) {
    for (let i = 0; i < anzahl; i++) {
      const a = Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = kraft * (0.35 + Math.random() * 0.75);
      teil(b, 'tropfen', x + (Math.random() - 0.5) * 2, 0.05, Math.cos(a) * v, Math.sin(a) * v, 1.6, 0.06 + Math.random() * 0.13);
    }
    if (!ohneWelle) teil(b, 'welle', x, 0, 0, 0, 0.9, kraft * 0.25);
  }

  function ereignis(b, st, e) {
    if (e.art === 'absprung') spritzen(b, st.x, 26, e.tempo * 0.55);
    else if (e.art === 'eintauchen') {
      if (!e.sprung) spritzen(b, st.x, 8, 4);
      else if (e.note === 'perfekt') {
        // schmal und edel: hoher dünner Strahl, goldene Sterne, Blasenspur
        for (let i = 0; i < 16; i++) teil(b, 'tropfen', st.x + (Math.random() - 0.5) * 0.3, 0.05, (Math.random() - 0.5) * 1.2, 6 + Math.random() * 7, 1.4, 0.07 + Math.random() * 0.07);
        for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; teil(b, 'stern', st.x, 0.6, Math.cos(a) * 7, Math.sin(a) * 7, 1.0, i % 2 ? 0.22 : 0.4); }
        for (let i = 0; i < 18; i++) teil(b, 'blase', st.x + (Math.random() - 0.5) * 0.3, -i * 0.3, st.vx * 0.15, -3 - Math.random() * 2, 1.4, 0.07 + Math.random() * 0.1);
        teil(b, 'welle', st.x, 0, 0, 0, 0.9, 1);
      } else if (e.sauber) {
        spritzen(b, st.x, 18, 6);
        for (let i = 0; i < 28; i++) teil(b, 'blase', st.x + (Math.random() - 0.5), -Math.random() * 2, (Math.random() - 0.5) * 2 + st.vx * 0.2, -Math.random() * 5, 1.4, 0.08 + Math.random() * 0.16);
      } else {
        // große Fontäne: breit, hoch und schaumig, das Bild wackelt
        spritzen(b, st.x, 90, 17);
        spritzen(b, st.x - 1.6, 35, 11, true);
        spritzen(b, st.x + 1.6, 35, 11, true);
        teil(b, 'welle', st.x, 0, 0, 0, 1.3, 7);
        for (let i = 0; i < 26; i++) teil(b, 'schaum', st.x + (Math.random() - 0.5) * 5, Math.random() * 1.2, (Math.random() - 0.5) * 3, Math.random() * 2, 0.9 + Math.random() * 0.6, 0.3 + Math.random() * 0.45);
        b.wackel = 0.5;
      }
    } else if (e.art === 'punkte') {
      b.worte.forEach(function (w) { w.dy += 1; });
      const art = e.name === 'Perfekt!' ? 'perfekt' : e.name === 'Sauber!' ? 'sauber' : '';
      b.worte.push({ text: (art === 'perfekt' ? '★ ' : '') + e.name + ' +' + e.punkte + (art === 'perfekt' ? ' ★' : ''), art: art, t: 0, dy: 0 });
    } else if (e.art === 'klatscher') {
      b.worte.push({ text: 'Platsch!', art: 'platsch', t: 0, dy: 0 });
    } else if (e.art === 'nordlicht') {
      for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; teil(b, 'stern', e.x, e.y, Math.cos(a) * 9, Math.sin(a) * 9, 1.2, i % 2 ? 0.25 : 0.45); }
    } else if (e.art === 'ring') {
      for (let i = 0; i < (e.hoch ? 26 : 16); i++) { const a = i / (e.hoch ? 26 : 16) * TAU; teil(b, 'funke', e.x, e.y, Math.cos(a) * 6, Math.sin(a) * 6, 0.7, 0.14); }
    }
  }

  // Zeit läuft weiter: Kamera folgt weich und zoomt bei hohen Sprüngen heraus.
  function weiter(b, st, dt) {
    b.t += dt;
    b.wackel = Math.max(0, (b.wackel || 0) - dt);
    const hoch = Math.max(0, st.y);
    const soll = 15 + hoch * 0.9 + (st.ort === 'wasser' ? st.tempo * 0.12 : 0);
    b.hoehe = nah(b.hoehe, soll, soll > b.hoehe ? 3.2 : 1.6, dt);
    const sollY = st.ort === 'luft' ? Math.max(1, st.y * 0.62 + Math.max(0, st.y - 12) * 0.2) : klemmen(st.y * 0.75 + 0.8, -12.5, 2);
    b.ky = nah(b.ky, sollY, 4.5, dt);
    b.kx = nah(b.kx, st.x + st.vx * 0.22, 6, dt);
    // Der Orca bleibt immer gut im Bild.
    const rand = b.hoehe * 0.36;
    b.ky = klemmen(b.ky, st.y - rand, st.y + rand);
    // seitlich enger, damit er nie hinter den Pfeilknöpfen (unten links und rechts) landet
    b.kx = klemmen(b.kx, st.x - b.hoehe * 0.2, st.x + b.hoehe * 0.2);

    if (st.ort === 'lauf' && Math.random() < dt * 60) spritzen(b, st.x - Math.cos(st.winkel) * 1.5, 2, 5, true);
    // Der Schwung wächst mit der Serie: die Blasenspur wird dichter, größer und länger (keine Zahl nötig).
    const schwung = klemmen(st.serie / 6, 0, 1);
    if (st.ort === 'wasser' && st.tempo > 8 && Math.random() < dt * st.tempo * (1.2 + 4.5 * schwung)) {
      teil(b, 'blase', st.x - Math.cos(st.kurs) * 2.4 + (Math.random() - 0.5) * (0.5 + schwung), Math.min(-0.2, st.y - Math.sin(st.kurs) * 2.4 + (Math.random() - 0.5) * (0.5 + schwung)), 0, 0.4, 1.1 + 1.5 * schwung, (0.04 + Math.random() * 0.09) * (1 + 0.9 * schwung));
    }
    // mit Serie glitzert es auch hinter ihm in der Luft
    if (st.ort === 'luft' && schwung >= 0.3 && Math.random() < dt * 90 * schwung) {
      teil(b, 'funke', st.x - st.vx * 0.05 + (Math.random() - 0.5) * 0.8, st.y - st.vy * 0.05 + (Math.random() - 0.5) * 0.8, -st.vx * 0.1, -st.vy * 0.1, 0.55, 0.07 + Math.random() * 0.09);
    }
    b.teile.forEach(function (p) {
      p.t += dt;
      if (p.art === 'tropfen') { p.vy -= 17 * dt; if (p.y < 0 && p.vy < 0) p.t = p.dauer; }
      else if (p.art === 'stern' || p.art === 'schaum') { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; }
      else if (p.art === 'blase') { p.vy = nah(p.vy, 1.4, 3, dt); p.vx = nah(p.vx, 0, 3, dt); if (p.y > -0.1) p.t = p.dauer; }
      p.x += p.vx * dt; p.y += p.vy * dt;
    });
    b.teile = b.teile.filter(function (p) { return p.t < p.dauer; });
    b.worte.forEach(function (w) { w.t += dt; });
    b.worte = b.worte.filter(function (w) { return w.t < 1.6; });
  }

  // Umrechnung Welt <-> Bildschirm
  function sicht(b, W, H) {
    const m = H / b.hoehe;
    return {
      m: m, W: W, H: H,
      px: function (x) { return W / 2 + (x - b.kx) * m; },
      py: function (y) { return H / 2 - (y - b.ky) * m; },
      wx: function (px) { return b.kx + (px - W / 2) / m; },
      wy: function (py) { return b.ky - (py - H / 2) / m; }
    };
  }

  function welle(x, t) { return Math.sin(x * 0.55 + t * 1.6) * 0.13 + Math.sin(x * 1.3 - t * 2.3) * 0.06; }

  function himmel(c, v, b) {
    const flaeche = v.py(0);
    if (flaeche <= 0) return;
    // Farbe hängt an der Höhe in der Welt: unten hell, ganz oben Nacht mit Sternen
    const g = c.createLinearGradient(0, v.py(26), 0, flaeche);
    g.addColorStop(0, '#0d1440'); g.addColorStop(0.3, '#2b3a85'); g.addColorStop(0.55, '#5f9be6'); g.addColorStop(0.85, '#a7dcf8'); g.addColorStop(1, '#e3f6ff');
    c.fillStyle = g; c.fillRect(0, 0, v.W, flaeche + v.m * 0.4);
    // Sterne
    c.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) {
      const hoehe = 11 + hasch(i) * 34, y = v.py(hoehe);
      if (y < -5 || y > flaeche) continue;
      const x = ((hasch(i + 200) * 1.3 * v.W - b.kx * v.m * 0.03) % (v.W * 1.3) + v.W * 1.3) % (v.W * 1.3) - v.W * 0.15;
      c.globalAlpha = klemmen((hoehe - 11) / 6, 0, 1) * (0.6 + 0.4 * Math.sin(b.t * 2 + i));
      const r = 1.2 + hasch(i + 400) * 2;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    // Mond, ganz oben
    if (v.py(21.5) > -v.m * 3) {
      const mx = v.W * 0.2 - b.kx * v.m * 0.01, my = v.py(21.5), mr = v.m * 1.5;
      c.fillStyle = 'rgba(235,240,255,0.18)'; c.beginPath(); c.arc(mx, my, mr * 1.9, 0, TAU); c.fill();
      c.fillStyle = '#f4f1de'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
      c.fillStyle = 'rgba(190,190,170,0.55)';
      c.beginPath(); c.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.22, 0, TAU); c.arc(mx + mr * 0.35, my + mr * 0.25, mr * 0.16, 0, TAU); c.arc(mx + mr * 0.1, my - mr * 0.5, mr * 0.12, 0, TAU); c.fill();
    }
    // Nordlicht: grün-violette Vorhänge noch weiter oben
    if (v.py(23) > 0 && v.py(41) < flaeche) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) {
        const unten = 23.5 + j * 2.4, oben = unten + 8 + j * 2;
        const lg = c.createLinearGradient(0, v.py(oben), 0, v.py(unten));
        lg.addColorStop(0, 'rgba(120,80,230,0)'); lg.addColorStop(0.55, j % 2 ? 'rgba(90,255,190,0.55)' : 'rgba(80,240,140,0.6)'); lg.addColorStop(1, 'rgba(40,200,170,0)');
        c.fillStyle = lg; c.globalAlpha = 0.75 + 0.25 * Math.sin(b.t * 0.8 + j * 2);
        c.beginPath();
        for (let px = 0; px <= v.W + 24; px += 24) { const w = Math.sin(px * 0.006 + b.t * 0.35 + j * 1.7) * 2.2 + Math.sin(px * 0.017 - b.t * 0.5 + j) * 0.8; c[px ? 'lineTo' : 'moveTo'](px, v.py(oben + w)); }
        for (let px = v.W + 24; px >= 0; px -= 24) { const w = Math.sin(px * 0.009 - b.t * 0.3 + j * 2.3) * 1.2; c.lineTo(px, v.py(unten + w)); }
        c.closePath(); c.fill();
      }
      c.restore();
    }
    // Sonne
    const sx = v.W * 0.82, sy = v.py(9.5);
    c.fillStyle = 'rgba(255,240,170,0.35)'; c.beginPath(); c.arc(sx, sy, v.m * 1.7, 0, TAU); c.fill();
    c.fillStyle = '#ffe680'; c.beginPath(); c.arc(sx, sy, v.m * 1.05, 0, TAU); c.fill();
    // Ferne Inseln
    c.fillStyle = 'rgba(90,150,185,0.55)';
    const abstand = 46;
    const links = Math.floor((b.kx * 0.8 - v.W / v.m) / abstand), rechts = Math.ceil((b.kx * 0.8 + v.W / v.m) / abstand);
    for (let i = links; i <= rechts; i++) {
      const xx = v.W / 2 + (i * abstand + hasch(i) * 20 - b.kx * 0.8) * v.m;
      const br = (5 + hasch(i + 7) * 6) * v.m;
      c.beginPath(); c.moveTo(xx - br, flaeche); c.quadraticCurveTo(xx - br * 0.2, flaeche - br * 0.55, xx + br * 0.1, flaeche - br * 0.28); c.quadraticCurveTo(xx + br * 0.5, flaeche - br * 0.45, xx + br, flaeche); c.fill();
    }
    // Wolken in zwei Ebenen
    for (let ebene = 0; ebene < 2; ebene++) {
      const tiefe = ebene ? 0.75 : 0.45, weit = ebene ? 19 : 27;
      const von = Math.floor((b.kx * tiefe - v.W / v.m) / weit) - 1, bis = Math.ceil((b.kx * tiefe + v.W / v.m) / weit) + 1;
      c.fillStyle = ebene ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.6)';
      for (let i = von; i <= bis; i++) {
        const x = v.W / 2 + (i * weit + hasch(i + ebene * 50) * 12 - b.kx * tiefe) * v.m;
        const y = v.py(6 + hasch(i * 7 + ebene) * 7);
        const r = (0.6 + hasch(i + 3) * 0.6) * v.m;
        c.beginPath();
        c.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, TAU);
        c.ellipse(x - r * 0.8, y - r * 0.4, r, r * 0.85, 0, 0, TAU);
        c.ellipse(x + r * 0.5, y - r * 0.6, r * 1.15, r, 0, 0, TAU);
        c.fill();
      }
    }
  }

  function meer(c, v, b) {
    const flaeche = v.py(0);
    if (flaeche >= v.H) return;
    const g = c.createLinearGradient(0, flaeche, 0, v.py(O.GRUND - 3));
    g.addColorStop(0, '#4fd0df'); g.addColorStop(0.25, '#2196c4'); g.addColorStop(0.65, '#135e97'); g.addColorStop(1, '#0a2f5c');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, v.H);
    for (let px = 0; px <= v.W + 14; px += 14) c.lineTo(px, v.py(welle(v.wx(px), b.t)));
    c.lineTo(v.W, v.H);
    c.closePath(); c.fill();

    // Lichtstrahlen
    const weit = 7;
    const von = Math.floor((b.kx * 0.7 - v.W / v.m) / weit) - 1, bis = Math.ceil((b.kx * 0.7 + v.W / v.m) / weit) + 1;
    const lg = c.createLinearGradient(0, flaeche, 0, v.py(-13));
    lg.addColorStop(0, 'rgba(220,255,255,0.20)'); lg.addColorStop(1, 'rgba(220,255,255,0)');
    c.fillStyle = lg;
    for (let i = von; i <= bis; i++) {
      const x = v.W / 2 + (i * weit + hasch(i) * 4 - b.kx * 0.7 + Math.sin(b.t * 0.5 + i) * 0.7) * v.m;
      const br = (0.4 + hasch(i + 9) * 1.2) * v.m;
      c.beginPath(); c.moveTo(x, flaeche); c.lineTo(x + br, flaeche); c.lineTo(x + br * 2.2 - 4 * v.m, v.py(-13)); c.lineTo(x - br - 4 * v.m, v.py(-13)); c.fill();
    }

    // Kleine Fischschwärme
    const fw = 17, f0 = Math.floor((b.kx - v.W / v.m) / fw) - 1, f1 = Math.ceil((b.kx + v.W / v.m) / fw) + 1;
    const farben = ['#ffd166', '#ff8fa3', '#b8f2c0', '#ffb067'];
    for (let i = f0; i <= f1; i++) {
      const r = hasch(i + 31) < 0.5 ? 1 : -1;
      const sx = i * fw + hasch(i + 32) * 9 + Math.sin(b.t * 0.35 + i * 2) * 3;
      const sy = -2.5 - hasch(i + 33) * 10;
      const richtung = Math.cos(b.t * 0.35 + i * 2) >= 0 ? 1 : -1;
      c.fillStyle = farben[((i % 4) + 4) % 4];
      for (let k = 0; k < 6; k++) {
        const x = v.px(sx + (hasch(k + i) - 0.5) * 3.2), y = v.py(sy + (hasch(k * 5 + i) - 0.5) * 1.8 + Math.sin(b.t * 3 + k) * 0.08);
        const l = 0.24 * v.m;
        c.beginPath(); c.ellipse(x, y, l, l * 0.5, 0, 0, TAU);
        c.moveTo(x - richtung * l * 0.7, y); c.lineTo(x - richtung * l * 1.7, y - l * 0.55); c.lineTo(x - richtung * l * 1.7, y + l * 0.55);
        c.fill();
      }
    }

    // Meeresboden mit Pflanzen
    const boden = v.py(O.GRUND - 2);
    if (boden < v.H + 3 * v.m) {
      const pw = 2.3, p0 = Math.floor((b.kx - v.W / v.m) / pw) - 1, p1 = Math.ceil((b.kx + v.W / v.m) / pw) + 1;
      c.lineCap = 'round';
      for (let i = p0; i <= p1; i++) {
        const x = v.px(i * pw + hasch(i) * 1.5), h = (1 + hasch(i + 4) * 2.6) * v.m;
        c.strokeStyle = hasch(i + 5) < 0.6 ? '#1f8a6a' : '#b5597a';
        c.lineWidth = 0.22 * v.m;
        c.beginPath(); c.moveTo(x, boden); c.quadraticCurveTo(x + Math.sin(b.t + i) * 0.7 * v.m, boden - h * 0.5, x + Math.sin(b.t + i + 1.4) * 0.6 * v.m, boden - h); c.stroke();
      }
      c.fillStyle = '#c7a867';
      c.beginPath(); c.moveTo(0, v.H);
      for (let px = 0; px <= v.W + 20; px += 20) c.lineTo(px, boden - Math.sin(v.wx(px) * 0.4) * 0.3 * v.m);
      c.lineTo(v.W, v.H); c.fill();
    }
  }

  function oberflaeche(c, v, b) {
    const f = v.py(0);
    if (f < -20 || f > v.H + 20) return;
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = Math.max(2, v.m * 0.09); c.lineCap = 'round';
    c.beginPath();
    for (let px = 0; px <= v.W + 14; px += 14) c[px ? 'lineTo' : 'moveTo'](px, v.py(welle(v.wx(px), b.t)));
    c.stroke();
  }

  function ringe(c, v, st, b, vorne) {
    const von = Math.floor(v.wx(0) / 28) - 1, bis = Math.floor(v.wx(v.W) / 28) + 1;
    for (let i = von; i <= bis; i++) {
      if (st.genommen[i] !== undefined) continue;
      const g = O.ring(st, i);
      const x = v.px(g.x), y = v.py(g.y), ry = g.r * v.m, rx = ry * 0.34;
      c.strokeStyle = g.hoch ? (vorne ? '#f3d9ff' : '#a98bff') : vorne ? '#ffd23c' : '#e8952b';
      c.lineWidth = Math.max(4, v.m * (g.hoch ? 0.34 : 0.26));
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, vorne ? -Math.PI / 2 : Math.PI / 2, vorne ? Math.PI / 2 : Math.PI * 1.5); c.stroke();
    }
  }

  function teilchen(c, v, b) {
    b.teile.forEach(function (p) {
      const rest = 1 - p.t / p.dauer, x = v.px(p.x), y = v.py(p.y);
      if (p.art === 'stern') {
        const r = p.r * v.m * (0.5 + rest);
        c.fillStyle = 'rgba(255,208,30,' + Math.min(1, rest * 1.8) + ')';
        c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = i % 2 ? r * 0.35 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); }
        c.fill();
      } else if (p.art === 'schaum') {
        c.fillStyle = 'rgba(255,255,255,' + (0.8 * rest) + ')';
        c.beginPath(); c.arc(x, y, p.r * v.m * (1.4 - rest * 0.4), 0, TAU); c.fill();
      } else if (p.art === 'blase') {
        c.strokeStyle = 'rgba(230,250,255,' + (0.75 * rest) + ')'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(x, y, p.r * v.m, 0, TAU); c.stroke();
      } else if (p.art === 'welle') {
        c.strokeStyle = 'rgba(255,255,255,' + (0.8 * rest) + ')'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(x, y, (0.8 + p.t * 6) * v.m * (0.5 + p.r * 0.2), (0.12 + p.t * 0.5) * v.m, 0, 0, TAU); c.stroke();
      } else {
        c.fillStyle = p.art === 'funke' ? 'rgba(255,215,70,' + rest + ')' : 'rgba(225,248,255,' + Math.min(1, rest * 1.6) + ')';
        c.beginPath(); c.arc(x, y, p.r * v.m, 0, TAU); c.fill();
      }
    });
  }

  function zwischen(a, neuW, k) { return a + O.wickeln(neuW - a) * k; }

  // k = Anteil zwischen letztem und aktuellem Rechenschritt (0..1)
  function zeichnen(c, W, H, st, b, k) {
    const v = sicht(b, W, H);
    c.save();
    if (b.wackel > 0) c.translate(Math.sin(b.t * 57) * b.wackel * 16, Math.cos(b.t * 43) * b.wackel * 20);
    himmel(c, v, b);
    meer(c, v, b);
    ringe(c, v, st, b, false);
    const x = b.alt.x + (st.x - b.alt.x) * k, y = b.alt.y + (st.y - b.alt.y) * k;
    Figur.zeichnen(c, {
      x: v.px(x), y: v.py(y), mass: v.m,
      winkel: zwischen(b.alt.winkel, st.winkel, k) + Math.sin(b.t * 34) * 0.3 * Math.min(1, st.schuettel || 0),
      rolle: zwischen(b.alt.rolle, st.rolle, k),
      biegung: st.biegung, phase: st.schwanz,
      schlag: st.ort === 'luft' ? 0.12 : st.ort === 'lauf' ? 0.55 : klemmen(0.18 + st.tempo * 0.012, 0, 0.45)
    });
    ringe(c, v, st, b, true);
    oberflaeche(c, v, b);
    teilchen(c, v, b);
    c.restore();

    // Namen der Kunststücke: oben; ist der Orca selbst oben, dann unten in der Mitte zwischen den Pfeilknöpfen
    const gr = Math.round(klemmen(H * 0.047, 18, 40));
    c.font = '900 ' + gr + 'px ui-rounded, system-ui, sans-serif';
    c.textAlign = 'center'; c.lineJoin = 'round';
    const worte = b.worte.slice(-2);
    const oben = gr + Math.min(104, H * 0.21);          // unter Zeit und Serie
    const platz = v.py(y) - v.m * 2.4 > oben + gr * 1.5;
    const FARBEN = { perfekt: ['#ffd21f', '#7a4300', 1.5], sauber: ['#c9ffe0', '#0d5c46', 1.2], platsch: ['#ffffff', '#c22f2f', 1.8] };
    let ty = platz ? oben : H - 14;
    (platz ? worte : worte.slice().reverse()).forEach(function (w) {
      const f = FARBEN[w.art] || ['#ffe45c', 'rgba(20,40,90,0.85)', 1];
      const g = Math.round(gr * f[2] * (w.art ? 1 + Math.max(0, 0.18 - w.t) * 2 : 1));
      if (platz && w !== worte[0]) ty += g * 1.1;
      c.font = '900 ' + g + 'px ui-rounded, system-ui, sans-serif';
      c.globalAlpha = klemmen((1.6 - w.t) / 0.4, 0, 1);
      c.lineWidth = g * 0.22; c.strokeStyle = f[1]; c.strokeText(w.text, W / 2, ty);
      c.fillStyle = f[0]; c.fillText(w.text, W / 2, ty);
      c.globalAlpha = 1;
      if (!platz) ty -= g * 1.1;
    });
    return v;
  }

  wurzel.Bild = { neu: neu, merken: merken, weiter: weiter, ereignis: ereignis, zeichnen: zeichnen, sicht: sicht };
})(this);
