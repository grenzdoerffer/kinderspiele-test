// Die drei Welten der Himmelsbahn: Himmel, Licht, Bahn aus Stahl mit Leitlichtern, Hindernisse und Umgebung.
(function (w) {
  'use strict';
  const T = w.THREE, S = w.Strecke, F = w.Fahrt, { Bau, METALL, RAUH, LICHT, gruppe, leinwand, rauschen, zufall, hoefe } = w.Teile;

  const WELTEN = {
    wolken: { himmel: [[0, '#0f2d63'], [0.25, '#2d5fa0'], [0.4, '#c98a72'], [0.475, '#ffb05e'], [0.5, '#ffd9a0'], [0.56, '#c78f86'], [1, '#6e5a7c']], nebel: '#d9a189', nah: 160, weit: 720, sicht: 700,
      ambient: ['#c4d4ff', '#a06a5c', 1.3], sonne: ['#ffcf96', 3.4, [-0.55, 0.42, -0.72]], kante: '#ff9a3c', kante2: '#fff0d0', stahl: '#5d6673', belicht: 1.0, kristall: '#38e1ff' },
    grusel: { himmel: [[0, '#04060d'], [0.3, '#0a1424'], [0.46, '#1a3440'], [0.5, '#2d5550'], [0.6, '#122320'], [1, '#050908']], nebel: '#16302f', nah: 40, weit: 400, sicht: 400,
      ambient: ['#8fb4d6', '#4f7f6a', 1.9], sonne: ['#bcd4ff', 2.2, [0.4, 0.55, -0.7]], kante: '#57ff9a', kante2: '#57ff9a', stahl: '#3a3d42', belicht: 1.15, kristall: '#b46bff' },
    neon: { himmel: [[0, '#05030f'], [0.3, '#120a33'], [0.45, '#3a1460'], [0.5, '#8a2a78'], [0.56, '#1f0d3a'], [1, '#07040f']], nebel: '#1d1038', nah: 60, weit: 520, sicht: 500,
      ambient: ['#9a98ff', '#a04fc0', 1.8], sonne: ['#c9b8ff', 1.7, [-0.4, 0.7, 0.4]], kante: '#19e3ff', kante2: '#ff2fa8', stahl: '#343a4d', belicht: 1.15, kristall: '#ffd23c' }
  };
  const HAUT = w.Welten ? w.Welten.HAUT : {}, UMGEBUNG = w.Welten ? w.Welten.UMGEBUNG : {};
  if (w.Welten) Object.assign(WELTEN, w.Welten.WELTEN);

  function himmelBild(q, name) {
    const r = zufall(5);
    return leinwand(1024, 512, (c, b, h) => {
      const v = c.createLinearGradient(0, 0, 0, h); q.himmel.forEach(e => v.addColorStop(e[0], e[1])); c.fillStyle = v; c.fillRect(0, 0, b, h);
      if (q.sterne === undefined ? name !== 'wolken' : q.sterne) for (let i = 0; i < (q.sterne || 420); i++) { const y = Math.pow(r(), 1.3) * h * 0.46; c.fillStyle = 'rgba(220,232,255,' + (0.25 + r() * 0.7) * (1 - y / h * 1.7) + ')'; const g = r() < 0.08 ? 1.6 : 0.9; c.fillRect(r() * b, y, g, g); }
      // Schleierwolken
      const n = rauschen(256, name === 'grusel' ? 9 : 4, 5), bild = c.getImageData(0, 0, b, h), d = bild.data, f = new T.Color(q.schleier ? q.schleier : name === 'wolken' ? '#ffc58f' : name === 'grusel' ? '#5c8f8c' : '#a044b0');
      const rgb = [f.r, f.g, f.b].map(e => Math.pow(e, 1 / 2.2) * 255);
      for (let y = 60; y < 256; y++) for (let x = 0; x < b; x++) {
        const s = n[((y * 3) % 256) * 256 + (x % 256)], a = Math.max(0, s - 0.5) * 2.6 * Math.sin((y - 60) / 196 * Math.PI) * (name === 'wolken' ? 0.85 : 0.5), i = (y * b + x) * 4;
        for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - a) + rgb[k] * a;
      }
      c.putImageData(bild, 0, 0);
    });
  }
  // Tunnelwände: je Welt ein gemaltes Bild, quer einmal um die Röhre, längs alle 24 m wiederholt. glut = wie stark es aus sich selbst leuchtet, ring = Meter zwischen den Leuchtringen
  const WAND = {
    neon: { glut: 0.9, ring: 24, malen: (c, q, r) => {
      grund(c, q, '#171b30', '#222848', r, 8); [['#19e3ff', 0], ['#ff2fa8', 1]].forEach(([f, v]) => { c.strokeStyle = f; c.lineWidth = 3; c.globalAlpha = 0.8; for (let i = 0; i < 7; i++) { let x = (i + 0.5 * v + 0.2) * q / 7, y = 0; c.beginPath(); c.moveTo(x, 0); const s = (r() < 0.5 ? -1 : 1) * 22, a = 60 + r() * 150; c.lineTo(x, a); c.lineTo(x + s, a + 22); c.lineTo(x + s, a + 150); c.lineTo(x, a + 172); c.lineTo(x, q); c.stroke(); c.fillStyle = f; c.fillRect(x + s - 6, a + 80, 12, 12); } c.globalAlpha = 1; }); } },
    weltraum: { glut: 0.45, ring: 24, malen: (c, q, r) => {
      grund(c, q, '#4d566c', '#717c94', r, 8); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (r() < 0.3) { const x = i * 64 + 14, y = j * 64 + 20; c.fillStyle = '#1b2130'; c.fillRect(x, y, 36, 24); for (let k = 0; k < 3; k++) { c.fillStyle = ['#8fd0ff', '#ffd98a', '#39415a'][r() * 3 | 0]; c.fillRect(x + 5 + k * 10, y + 7, 6, 10); } } } },
    stahlwerk: { glut: 0.4, ring: 24, malen: (c, q, r) => {
      grund(c, q, '#43464c', '#5f6067', r, 4); for (let i = 0; i < 26; i++) { const x = r() * q, y = (r() * 4 | 0) * 128 + 4, l = 40 + r() * 80, v = c.createLinearGradient(0, y, 0, y + l); v.addColorStop(0, 'rgba(150,72,26,.6)'); v.addColorStop(1, 'rgba(150,72,26,0)'); c.fillStyle = v; c.fillRect(x, y, 5 + r() * 20, l); }
      c.fillStyle = '#9a9da4'; for (let i = 0; i < 4; i++) for (let k = 0; k < 16; k++) { c.fillRect(k * 32 + 13, i * 128 + 10, 6, 6); c.fillRect(i * 128 + 10, k * 32 + 13, 6, 6); } } },
    tiefsee: { glut: 0.75, ring: 24, malen: (c, q, r) => {
      c.fillStyle = '#0d4a66'; c.fillRect(0, 0, q, q); netzlicht(c, q, r, 'rgba(110,225,235,.34)', 60, 3); for (let i = 0; i < 70; i++) { c.strokeStyle = 'rgba(200,250,255,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(8 + r() * (q - 16), 8 + r() * (q - 16), 2 + r() * 6, 0, 7); c.stroke(); }
      c.fillStyle = '#08293c'; for (let i = 0; i <= 8; i++) c.fillRect(i * q / 8 - 5, 0, 10, q); c.fillRect(0, 0, q, 10); c.fillRect(0, q / 2, q, 10); } },
    eis: { glut: 0.3, ring: 48, malen: (c, q, r) => {
      facetten(c, q, r, ['#6fb4d2', '#8ccbe2', '#a5dbec', '#5a9fc2', '#7cc0da'], 7, 'rgba(240,252,255,.55)'); } },
    kristall: { glut: 0.5, ring: 48, malen: (c, q, r) => {
      facetten(c, q, r, ['#2b2052', '#3a2a72', '#4a358e', '#241a45', '#2c4f80', '#5a3a9c'], 8, 'rgba(170,140,255,.5)'); } },
    dschungel: { glut: 0.3, malen: (c, q, r) => { steine(c, q, r, ['#5c604c', '#6b6e58', '#50543f', '#747660']); for (let i = 0; i < 90; i++) klecks(c, q, r, 'rgba(70,122,46,.4)', 10 + r() * 26); } },
    grusel: { glut: 0.3, malen: (c, q, r) => { steine(c, q, r, ['#343c3e', '#3f484a', '#2b3234', '#474f50']); for (let i = 0; i < 40; i++) klecks(c, q, r, 'rgba(50,90,70,.3)', 10 + r() * 24); } }
  };
  // Platten mit Fugen, n je Seite
  function grund(c, q, f1, f2, r, n) { const g = q / n, a = new T.Color(f1), b = new T.Color(f2); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = '#' + a.clone().lerp(b, r()).getHexString(); c.fillRect(i * g, j * g, g, g); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(i * g + 2, j * g + 2, g - 4, 2); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(i * g, j * g, g, 2); c.fillRect(i * g, j * g, 2, g); } }
  // Verzogenes Gitter, das an allen Rändern wieder zusammenpasst
  function gitter(q, r, n, zack) { const p = []; for (let j = 0; j < n; j++) { p.push([]); for (let i = 0; i < n; i++) p[j].push([(r() - 0.5) * zack * q / n, (r() - 0.5) * zack * q / n]); } return (i, j) => { const v = p[(j + n) % n][(i + n) % n]; return [i * q / n + v[0], j * q / n + v[1]]; }; }
  function facetten(c, q, r, farben, n, kante) {
    const G = gitter(q, r, n, 0.75), F2 = []; for (let i = 0; i < n * n * 2; i++) F2.push(farben[r() * farben.length | 0]); c.strokeStyle = kante; c.lineWidth = 2; c.lineJoin = 'round';
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const a = G(i, j), b = G(i + 1, j), d = G(i, j + 1), e = G(i + 1, j + 1), k = (((j + n) % n) * n + (i + n) % n) * 2; [[a, b, d], [b, e, d]].forEach((t, z) => { c.fillStyle = F2[k + z]; c.beginPath(); t.forEach((v, m) => c[m ? 'lineTo' : 'moveTo'](v[0], v[1])); c.closePath(); c.fill(); c.stroke(); }); }
  }
  function netzlicht(c, q, r, farbe, zahl, breit) { const n = Math.round(Math.sqrt(zahl)), G = gitter(q, r, n, 0.9); c.strokeStyle = farbe; for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) [[1, 0], [0, 1]].forEach(([x, y]) => { const a = G(i, j), b = G(i + x, j + y); c.lineWidth = breit + (((i + n) * 7 + (j + n) * 3) % n) * 0.6; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2 + y * 14, (a[1] + b[1]) / 2 + x * 14, b[0], b[1]); c.stroke(); }); }
  function steine(c, q, r, farben) {
    c.fillStyle = '#15191a'; c.fillRect(0, 0, q, q); const n = 8, h = q / n;
    for (let j = 0; j < n; j++) { let x = 0; while (x < q) { const b = Math.min(q - x, 44 + r() * 50); if (b < 12) break; c.fillStyle = farben[r() * farben.length | 0]; c.beginPath(); const R = 7, x1 = x + 2, y1 = j * h + 2, x2 = x + b - 2, y2 = (j + 1) * h - 2; c.moveTo(x1 + R, y1); c.arcTo(x2, y1, x2, y2, R); c.arcTo(x2, y2, x1, y2, R); c.arcTo(x1, y2, x1, y1, R); c.arcTo(x1, y1, x2, y1, R); c.fill(); c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(x1 + R, y1, x2 - x1 - 2 * R, 4); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x1 + R, y2 - 6, x2 - x1 - 2 * R, 6); x += b; } }
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.14)'; c.fillRect(r() * q, r() * q, 2 + r() * 4, 2 + r() * 3); }
  }
  function klecks(c, q, r, farbe, m) { const x = m + r() * (q - 2 * m), y = m + r() * (q - 2 * m), v = c.createRadialGradient(x, y, 0, x, y, m); v.addColorStop(0, farbe); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(x - m, y - m, 2 * m, 2 * m); }
  function wandStoff(name) {
    const A = WAND[name]; if (!A) return null;
    const bild = leinwand(512, 512, (c, q) => A.malen(c, q, zufall(11)), true); bild.repeat.y = 16 / 24;
    const s = new T.MeshLambertMaterial({ map: bild, side: T.DoubleSide, emissiveMap: bild }); s.emissive.set('#ffffff').multiplyScalar(A.glut); return s;
  }
  function belag(name, W) {
    const A = W.strasse;
    const n = rauschen(256, 21, 6), r = zufall(3);
    const koernig = (c, q, farbe, staerke) => { c.fillStyle = farbe; c.fillRect(0, 0, q, q); const b = c.getImageData(0, 0, q, q), d = b.data; for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const v = (n[(y & 255) * 256 + (x & 255)] - 0.5) * staerke + (r() - 0.5) * 9, i = (y * q + x) * 4; d[i] += v; d[i + 1] += v; d[i + 2] += v; } c.putImageData(b, 0, 0); };
    const farbe = leinwand(512, 512, (c, q) => {
      if (name === 'grusel') {
        koernig(c, q, '#57504a', 70);                               // alte Bohlen mit Eisenbändern
        for (let i = 0; i < 16; i++) { const y = i * 32; c.fillStyle = 'rgba(0,0,0,' + (0.05 + r() * 0.25) + ')'; c.fillRect(0, y, q, 32); c.fillStyle = '#0d0b0a'; c.fillRect(0, y, q, 3); const x = 60 + r() * 390; c.fillRect(x, y, 3, 32); }
        [70, 426].forEach(x => { c.fillStyle = '#26282b'; c.fillRect(x, 0, 18, q); c.fillStyle = '#6d7278'; for (let i = 0; i < 16; i++) c.fillRect(x + 6, i * 32 + 13, 6, 6); });
      } else {
        koernig(c, q, A ? A.grund : name === 'neon' ? '#23273a' : '#4d5259', A ? A.korn : 34);
        if (A && A.malen) A.malen(c, q, r);
        c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.strokeRect(0, i * 128, q / 2, 128); c.strokeRect(q / 2, i * 128, q / 2, 128); }
        c.fillStyle = 'rgba(210,220,235,.4)'; for (let i = 0; i < 4; i++) [10, 246, 262, 498].forEach(x => { c.fillRect(x, i * 128 + 10, 4, 4); c.fillRect(x, i * 128 + 114, 4, 4); });
        if (A && A.linie) { c.fillStyle = A.linie; c.fillRect(26, 0, 8, q); c.fillRect(478, 0, 8, q); [168, 336].forEach(x => { c.fillRect(x, 40, 7, 150); c.fillRect(x, 296, 7, 150); }); }
        if (name === 'wolken') {
          c.fillStyle = '#e9e6dd'; c.fillRect(26, 0, 9, q); c.fillRect(477, 0, 9, q); [168, 336].forEach(x => { c.fillRect(x, 40, 8, 150); c.fillRect(x, 296, 8, 150); });
          c.fillStyle = '#d98a1c'; for (let i = 0; i < 16; i++) [0, 494].forEach(x => { c.beginPath(); c.moveTo(x, i * 32); c.lineTo(x + 18, i * 32 + 12); c.lineTo(x + 18, i * 32 + 28); c.lineTo(x, i * 32 + 16); c.fill(); });
        }
      }
      c.globalAlpha = 0.13; c.fillStyle = '#000'; [130, 360].forEach(x => { for (let i = 0; i < 26; i++) c.fillRect(x + (r() - 0.5) * 50, 0, 2 + r() * 6, q); }); c.globalAlpha = 1;
    }, true);
    const glut = name === 'neon' || (A && A.glut) ? leinwand(256, 256, (c, q) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, q, q); if (A && A.adern) { A.adern(c, q, r); return; } c.fillStyle = A ? A.glut[0] : '#1687a8'; [84, 170].forEach(x => { c.fillRect(x, 20, 3, 90); c.fillRect(x, 148, 3, 90); });
      c.fillStyle = A ? A.glut[1] : '#7a1a58'; c.fillRect(0, 0, q, 2); c.fillRect(0, 128, q, 2);
    }, true) : null;
    return { farbe: farbe, glut: glut };
  }

  function bauen(b, szene, himmel, maler) {
    const name = b.name, W = WELTEN[name], welt = new T.Group(), r = zufall(11), o3 = new T.Object3D(), lebendig = [], tore = [], sicht = [];
    // ---------- Himmel und Licht ----------
    if (himmel.material.map) himmel.material.map.dispose();
    himmel.material.map = himmelBild(W, name); himmel.material.needsUpdate = true;
    szene.fog.color.set(W.nebel); szene.fog.near = W.nah; szene.fog.far = W.weit;
    const amb = new T.HemisphereLight(...W.ambient), sonne = new T.DirectionalLight(W.sonne[0], W.sonne[1]); sonne.position.set(...W.sonne[2]); welt.add(amb, sonne);
    maler.toneMappingExposure = W.belicht;
    // Spiegelungen auf Lack und Metall: der Himmel selbst
    const pm = new T.PMREMGenerator(maler), s2 = new T.Scene(), kuppel = new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ map: himmel.material.map, side: T.BackSide }));
    s2.add(kuppel); const heller = W.hell || (name === 'wolken' ? 1.3 : 2.2); kuppel.material.color.setScalar(heller);
    [[W.kante, -30, 8], [W.kante2, 30, 8], ['#ffffff', 0, 32]].forEach(q => { const m = new T.Mesh(new T.BoxGeometry(q[1] ? 2 : 22, q[1] ? 5 : 2, 34), new T.MeshBasicMaterial({ color: new T.Color(q[0]).multiplyScalar(q[1] ? 3 : 2.2) })); m.position.set(q[1], q[2], 0); s2.add(m); });
    const umg = pm.fromScene(s2, 0.02); pm.dispose(); szene.environment = umg.texture;
    s2.traverse(m => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } });

    const rahmen = s => S.rahmen(b, s, S.neuerRahmen());
    const aufBahn = (obj, s, x, h) => {
      const f = rahmen(s), m = new T.Matrix4(); m.makeBasis(new T.Vector3(...f.r), new T.Vector3(...f.u), new T.Vector3(-f.t[0], -f.t[1], -f.t[2]));
      obj.quaternion.setFromRotationMatrix(m); obj.position.set(...[0, 1, 2].map(k => f.p[k] + f.r[k] * x + f.u[k] * h)); return f;
    };
    const matrix = (x, y, z, dreh, mass) => { o3.position.set(x, y, z); o3.rotation.set(0, dreh || 0, 0); if (Array.isArray(mass)) o3.scale.set(...mass); else o3.scale.setScalar(mass || 1); o3.updateMatrix(); return o3.matrix.clone(); };
    const matrixBahn = (s, x, h) => { aufBahn(o3, s, x, h); o3.scale.setScalar(1); o3.updateMatrix(); return o3.matrix.clone(); };
    const kugelV = new T.Vector3();
    function anmelden(m) {                  // wird nur gezeichnet, wenn es nicht im Nebel verschwindet
      welt.add(m); m.updateMatrixWorld(true); let g;
      if (m.isInstancedMesh) { m.computeBoundingSphere(); g = m.boundingSphere; } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); g = m.geometry.boundingSphere; }
      sicht.push({ m: m, p: g.center.clone().applyMatrix4(m.matrixWorld), r: g.radius * Math.max(m.scale.x, m.scale.y, m.scale.z) }); return m;
    }
    // Viele gleiche Modelle, nach Gegend gebündelt
    function viele(modell, liste, stoff, farben) {
      const felder = new Map(), weit = W.feld || 170;
      liste.forEach((m, i) => { kugelV.setFromMatrixPosition(m); const k = Math.round(kugelV.x / weit) + ',' + Math.round(kugelV.z / weit); if (!felder.has(k)) felder.set(k, []); felder.get(k).push(i); });
      felder.forEach(idx => [[modell.k, stoff || RAUH], [modell.l, LICHT]].forEach(([g, s], teil) => {
        if (!g) return;
        const m = new T.InstancedMesh(g, s, idx.length); idx.forEach((i, j) => { m.setMatrixAt(j, liste[i]); if (farben && !teil) m.setColorAt(j, farben[i]); }); anmelden(m);
      }));
    }

    // ---------- Bahn: Belag, Stahlkörper, Leitlichter, Geländer, Fachwerk ----------
    function band(topf, von, bis, form, farbe, uv) {
      const m = form.length, start = topf.p.length / 3, c = new T.Color();
      for (let i = von, q = 0; i <= bis; i++, q++) {
        const h = b.breite[i] / 2, e = 3 * i;
        for (let j = 0; j < m; j++) {
          const x = form[j][0] * h + form[j][1], y = form[j][2];
          for (let k = 0; k < 3; k++) { topf.p.push(b.p[e + k] + b.r[e + k] * x + b.u[e + k] * y); topf.n.push(0); }
          c.set(typeof farbe === 'function' ? farbe(i, j) : farbe); topf.c.push(c.r, c.g, c.b);
          if (uv) topf.t.push(j / (m - 1), i * b.DS / 16);
        }
        if (q) for (let j = 0; j < m - 1; j++) { const a = start + (q - 1) * m + j, d = a + m; topf.i.push(a, a + 1, d, a + 1, d + 1, d); }
      }
    }
    const topf = () => ({ p: [], n: [], c: [], t: [], i: [] });
    const netz = (q, stoff) => { if (!q.i.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q.c, 3)); if (q.t.length) g.setAttribute('uv', new T.Float32BufferAttribute(q.t, 2)); g.setIndex(q.i); g.computeVertexNormals(); anmelden(new T.Mesh(g, stoff)); };
    const bild = belag(name, W), haut = HAUT[name] || {}, gruft = name === 'grusel' || W.gruft;
    const fahr = new T.MeshStandardMaterial({ map: bild.farbe, roughness: W.strasse ? W.strasse.rauh : name === 'neon' ? 0.32 : name === 'grusel' ? 0.75 : 0.55, metalness: W.strasse ? W.strasse.metall : name === 'neon' ? 0.55 : 0.2, side: T.DoubleSide });
    if (bild.glut) { fahr.emissiveMap = bild.glut; fahr.emissive.set('#ffffff'); }
    else if (name === 'grusel') { fahr.emissiveMap = bild.farbe; fahr.emissive.set('#3a4a4e'); }   // sonst ist der Looping über Kopf schwarz
    const leit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
    const STUECK = 180, pfosten = [], streben = [], quer = [];
    for (let i = 0; i < b.n - 1;) {
      if (b.luecke[i]) { i++; continue; }
      let e = i; while (e < b.n - 1 && e - i < STUECK && !b.luecke[e + 1]) e++;
      if (e > i) {
        const oben = topf(), koerper = topf(), licht = topf();
        band(oben, i, e, [[-1, 0, 0], [-0.5, 0, 0], [0, 0, 0], [0.5, 0, 0], [1, 0, 0]], '#fff', true);
        band(koerper, i, e, [[1, 0.55, 0.05], [1, 0.5, -0.45], [0.8, 0, -0.75], [-0.8, 0, -0.75], [-1, -0.5, -0.45], [-1, -0.55, 0.05]], W.stahl);
        [-1, 1].forEach(s => {
          band(koerper, i, e, [[s, 0, 0], [s, s * 0.06, 0.2], [s, s * 0.5, 0.2], [s, s * 0.55, 0.05]], W.stahl);
          band(licht, i, e, [[s, s * 0.16, 0.215], [s, s * 0.36, 0.215]], s > 0 ? W.kante : W.kante2); band(licht, i, e, [[s, s * 0.565, 0.0], [s, s * 0.565, -0.16]], s > 0 ? W.kante : W.kante2);
          band(koerper, i, e, [[s * 0.55, -0.14, -2.1], [s * 0.55, 0.14, -2.1], [s * 0.55, 0.14, -2.35], [s * 0.55, -0.14, -2.35], [s * 0.55, -0.14, -2.1]], W.stahl);
        });
        // Geländer, wo die Stufe eins vorsieht
        let a = -1;
        for (let j = i; j <= e + 1; j++) {
          const ja = j <= e && b.rand[j]; if (ja && a < 0) a = j;
          if (!ja && a >= 0) { if (j - 1 > a) [-1, 1].forEach(s => { band(koerper, a, j - 1, [[s, s * 0.3, 0.62], [s, s * 0.42, 0.7], [s, s * 0.42, 1.0], [s, s * 0.3, 1.08], [s, s * 0.24, 0.85], [s, s * 0.3, 0.62]], '#9aa3ae'); band(licht, a, j - 1, [[s, s * 0.235, 0.8], [s, s * 0.235, 0.9]], W.kante2); }); a = -1; }
        }
        netz(oben, fahr); netz(koerper, METALL); netz(licht, leit);
      }
      i = e + (b.luecke[e + 1] ? 1 : e === i ? 1 : 0);
    }
    for (let i = 4; i < b.n - 8; i++) {
      if (b.luecke[i] || b.luecke[i + 6]) continue;
      if (b.rand[i] && i % 8 === 0) pfosten.push(matrixBahn(i / 2, b.breite[i] / 2 + 0.4, 0.5), matrixBahn(i / 2, -b.breite[i] / 2 - 0.4, 0.5));
      if (i % 12 === 0) {
        const h = b.breite[i] / 2;
        [-1, 1].forEach(s => { const A = new T.Vector3(...S.ort(b, i / 2, s * h * 0.55, -0.7)), B = new T.Vector3(...S.ort(b, i / 2 + 3, s * h * 0.55, -2.2)), C = new T.Vector3(...S.ort(b, i / 2 + 6, s * h * 0.55, -0.7)); streben.push([A, B], [B, C]); });
        quer.push([new T.Vector3(...S.ort(b, i / 2 + 3, -h * 0.55, -2.2)), new T.Vector3(...S.ort(b, i / 2 + 3, h * 0.55, -2.2))]);
      }
    }
    const balken = ([A, B], dick) => { o3.position.copy(A).add(B).multiplyScalar(0.5); o3.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o3.scale.set(dick, A.distanceTo(B), dick); o3.updateMatrix(); return o3.matrix.clone(); };
    viele(new Bau().kasten('#8d96a3', 0.1, 1, 0.14).fertig(), pfosten, METALL);
    viele(new Bau().rohr(W.stahl, 0.5, 0.5, 1, null, null, 5).fertig(), streben.map(q => balken(q, 0.26)).concat(quer.map(q => balken(q, 0.22))), METALL);

    // Pfeiler nach unten, wo darunter keine andere Bahn liegt
    const frei = (x, z, m) => { for (let i = 0; i < b.n; i += 10) { const dx = b.p[3 * i] - x, dz = b.p[3 * i + 2] - z; if (dx * dx + dz * dz < m * m) return false; } return true; };
    const nahAn = (x, z, s, m) => { for (let i = 0; i < b.n; i += 8) { if (Math.abs(i / 2 - s) < 40) continue; const dx = b.p[3 * i] - x, dz = b.p[3 * i + 2] - z; if (dx * dx + dz * dz < m * m) return true; } return false; };
    const pfeiler = [], masten = [], hof = [];
    for (let s = 20; s < b.laenge - 10; s += 46) { const i = s * 2; if (b.luecke[i] || b.loop[i] || b.u[3 * i + 1] < 0.9) continue; const p = S.ort(b, s, 0, -2.4); if (!nahAn(p[0], p[2], s, b.breite[i] + 4)) pfeiler.push(matrix(p[0], p[1], p[2], Math.atan2(-b.t[3 * i], -b.t[3 * i + 2]))); }
    const pf = new Bau(); pf.kasten(W.stahl, 6.6, 0.7, 1.4, [0, -0.3, 0]); [-1, 1].forEach(s => { pf.strebe(W.stahl, 0.32, [s * 2.8, -0.5, 0], [s * 1.1, -9, 0]); }); pf.kasten(W.stahl, 2.6, 1, 1.6, [0, -9, 0]).rohr(W.stahl, 0.9, 1.5, 90, [0, -54, 0], null, 8); pf.licht(W.kante2, 0.5, 0.12, 0.1, [-2.6, -0.3, 0.72]).licht(W.kante, 0.5, 0.12, 0.1, [2.6, -0.3, 0.72]);
    if (!W.schwebt) viele(pf.fertig(), pfeiler, METALL);
    const hindernisNah = s => b.hammer.some(h => Math.abs(h.s - s) < 9) || b.tunnels.some(t => s > t.von - 8 && s < t.bis + 8) || b.wippen.some(q => s > q.s - 12 && s < q.s + q.l + 12) || b.ziele.some(q => Math.abs(s - q.s) < 34);
    for (let s = 12, k = 0; s < b.laenge - 6; s += 32, k++) { const i = s * 2; if (b.luecke[i] || b.loop[i] || hindernisNah(s)) continue; const seite = k % 2 ? 1 : -1, h = b.breite[i] / 2 + 0.75; const m = matrixBahn(s, seite * h, 0); if (seite > 0) m.multiply(new T.Matrix4().makeRotationY(Math.PI)); masten.push(m); hof.push([...S.ort(b, s, seite * (h - 1.75), 6.5), name === 'grusel' ? '#ffb45a' : W.kante2]); }
    const mast = new Bau();
    if (name === 'grusel') { mast.rohr('#1c1e20', 0.08, 0.16, 7, [0, 3.3, 0]).strebe('#1c1e20', 0.07, [0, 6.7, 0], [1.75, 7.2, 0]).strebe('#1c1e20', 0.05, [0, 5.8, 0], [1.1, 7, 0]).form('#1c1e20', new T.ConeGeometry(0.4, 0.4, 6), [1.75, 7.05, 0]).kasten('#1c1e20', 0.5, 0.08, 0.5, [1.75, 6.15, 0]).leucht('#ffb45a', new T.CylinderGeometry(0.2, 0.15, 0.65, 6), [1.75, 6.5, 0]); }
    else mast.kasten('#697383', 0.22, 7, 0.3, [0, 3.2, 0]).kasten('#697383', 2.1, 0.16, 0.34, [0.95, 6.75, 0], [0, 0, 0.05]).licht(W.kante2, 1.2, 0.07, 0.26, [1.35, 6.66, 0], [0, 0, 0.05]);
    viele(mast.fertig(), masten, METALL);
    for (let i = 0; i < hof.length; i += 14) anmelden(hoefe(hof.slice(i, i + 14), 6));

    // ---------- Schubfelder und Tore ----------
    const schub = leinwand(128, 128, (c, q) => { c.fillStyle = '#0c0f16'; c.fillRect(0, 0, q, q); c.fillStyle = W.kante; [0, 64].forEach(y => { c.beginPath(); c.moveTo(10, y + 46); c.lineTo(64, y + 6); c.lineTo(118, y + 46); c.lineTo(118, y + 60); c.lineTo(64, y + 22); c.lineTo(10, y + 60); c.fill(); }); }, true); schub.repeat.y = 2;
    const schubStoff = new T.MeshBasicMaterial({ map: schub, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    lebendig.push(uhr => { schub.offset.y = -(uhr * 1.8 % 1); });
    b.schub.filter(q => !b.platten.some(p => p.art === 'fahrt' && q.s > p.s && q.s < p.s + p.l)).forEach(q => { for (let j = 0; j < 4; j++) { const m = new T.Mesh(new T.PlaneGeometry(q.b, q.l / 4 + 0.02).rotateX(-Math.PI / 2), schubStoff); aufBahn(m, q.s + q.l / 8 * (2 * j + 1), q.x, 0.07); anmelden(m); } });
    // ---------- Sprungrampen und ihre Landestelle ----------
    b.absprung.forEach(q => {
      const w = Math.atan2(q.hoch, q.l), lang = Math.hypot(q.hoch, q.l), st = new Bau(), h = q.b / 2, z0 = q.l / 2;
      st.kasten('#3b424d', q.b, 0.16, lang, [0, q.hoch / 2 - 0.1, 0], [w, 0, 0]);
      [-1, 1].forEach(e => {
        st.licht(W.kante2, 0.14, 0.2, lang, [e * h, q.hoch / 2 + 0.02, 0], [w, 0, 0]);
        for (let i = 1; i < 5; i++) st.strebe('#6b7584', 0.07, [e * (h - 0.1), 0, z0 - i * q.l / 4.2], [e * (h - 0.1), i * q.hoch / 4.2, z0 - i * q.l / 4.2]);
        st.kasten('#6b7584', 0.18, 5, 0.18, [e * (h + 0.35), 2.5, -z0]).licht(W.kante2, 0.24, 1.7, 0.24, [e * (h + 0.35), 4.1, -z0]);
      });
      // Leuchtpfeile oben zeigen nach außen
      st.kasten('#3b424d', q.b + 1, 0.22, 0.22, [0, 5, -z0]); [-1, 0, 1].forEach(i => { [-1, 1].forEach(e => st.licht(W.kristall, 0.16, 0.95, 0.12, [i * 1.25, 5.75 + e * 0.32, -z0], [0, 0, q.seite * e * 0.75])); });
      const g = gruppe(st.fertig()), feld = new T.Mesh(new T.PlaneGeometry(q.b - 0.3, lang).rotateX(-Math.PI / 2), schubStoff);
      feld.position.set(0, q.hoch / 2 + 0.02, 0); feld.rotation.x = w; g.add(feld);
      aufBahn(g, q.s + z0, q.x, 0.04); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 14 });
      const f = rahmen(q.s + q.l), v = 28, P = [0, 1, 2].map(k => f.p[k] + f.r[k] * q.x + f.u[k] * q.hoch), V = [0, 1, 2].map(k => v * (f.t[k] + f.r[k] * q.dreh + f.u[k] * q.hoch / q.l)), l = F.flugziel(b, P, V, q.s + q.l, false);
      if (l) { const L = topf(), i = Math.round(l.s / b.DS); for (let k = -3; k < 4; k++) band(L, i + k * 7, i + k * 7 + 1, [[-0.8, 0, 0.06], [0.8, 0, 0.06]], W.kristall); netz(L, leit); }
    });
    const tor = (s, ziel) => {
      const h = b.breite[Math.round(s * 2)] / 2 + 1, st = new Bau(), hoch = ziel ? 9.5 : 7.6;
      [-1, 1].forEach(e => { [-0.45, 0.45].forEach(z => { st.kasten('#7b8593', 0.2, hoch, 0.2, [e * h, hoch / 2 - 0.6, z]); st.kasten('#7b8593', 0.2, hoch, 0.2, [e * (h + 0.9), hoch / 2 - 0.6, z]); }); for (let y = 0.4; y < hoch - 1.4; y += 1.3) st.strebe('#5c6572', 0.06, [e * h, y, 0.45], [e * (h + 0.9), y + 1.3, 0.45]); });
      st.kasten('#3b424d', 2 * h + 2.2, 1.2, 1.2, [0, hoch - 0.4, 0]);
      const g = gruppe(st.fertig()), leucht = new T.MeshBasicMaterial({ color: ziel ? '#ffffff' : '#2f8dff', toneMapped: false });
      const teil = (bb, hh, x, y) => { [-0.62, 0.62].forEach(z => { const m = new T.Mesh(new T.BoxGeometry(bb, hh, 0.06), leucht); m.position.set(x, y, z); g.add(m); }); };
      teil(2 * h + 1.6, 0.14, 0, hoch - 0.95); if (!ziel) teil(2 * h + 1.6, 0.14, 0, hoch + 0.1); [-1, 1].forEach(e => teil(0.12, hoch - 1.6, e * (h - 0.14), hoch / 2 - 0.4));
      if (ziel) { const m = new T.Mesh(new T.PlaneGeometry(2 * h + 1.8, 1.9), new T.MeshBasicMaterial({ side: T.DoubleSide, map: leinwand(1024, 128, (c, q, hh) => { c.fillStyle = '#0c0f16'; c.fillRect(0, 0, q, hh); c.fillStyle = '#f4f6fa'; for (let x = 0; x < q; x += 32) for (let y = 0; y < 4; y++) if ((x / 32 + y) % 2) if (x < 320 || x > 690) c.fillRect(x, y * 32, 32, 32); c.font = 'italic 900 108px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ZIEL', q / 2, hh / 2 + 6); }) })); m.position.set(0, hoch + 1.2, 0.3); g.add(m); }
      aufBahn(g, s, 0, 0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 14 }); return leucht;
    };
    b.punkte.forEach(q => tore.push(tor(q.s))); tor(b.ziel, true);

    // ---------- Tunnel ----------
    const wand = b.tunnels.length ? wandStoff(name) : null, ringe = wand && WAND[name].ring || 24;
    b.tunnels.forEach(t => {
      const v = Math.round(t.von * 2), e = Math.round(t.bis * 2), form = []; for (let i = 0; i <= 14; i++) { const a = -0.12 + i / 14 * (Math.PI + 0.24); form.push([Math.cos(a), Math.cos(a) * 1.6, Math.sin(a) * 8.6]); }
      for (let i = v; i < e; i += 120) { const q = topf(); if (wand) { band(q, i, Math.min(e, i + 120), form, '#fff', true); netz(q, wand); continue; } band(q, i, Math.min(e, i + 120), form, W.roehre ? (k, j) => (k >> 3) % 2 ? W.roehre[0] : W.roehre[1] : name === 'grusel' ? (k, j) => ((k >> 2) + j) % 2 ? '#34393a' : '#24292b' : (k, j) => (k >> 3) % 2 ? '#1a1f33' : '#232a45'); netz(q, gruft ? RAUH : METALL); }
      const L = topf(), bogen = topf(), glanz = [];
      for (let i = v + 4; i < e - 4; i += gruft ? 44 : ringe) {
        if (gruft) { band(bogen, i, i + 3, form.map(q => [q[0] * 0.96, q[1] * 0.6, q[2] * 0.96]), '#565c5c'); [-1, 1].forEach(s => { const p = S.ort(b, i / 2 + 6, s * (b.breite[i] / 2 + 0.8), 3); glanz.push([...p, '#ff8a2c']); }); }
        else band(L, i, i + 1, form.map(q => [q[0] * 0.975, q[1] * 0.6, q[2] * 0.97]), (i / ringe | 0) % 2 ? W.kante : W.kante2);
      }
      netz(bogen, RAUH); netz(L, leit); if (glanz.length) { anmelden(hoefe(glanz, 5)); viele(new Bau().rohr('#2a2118', 0.09, 0.05, 1, [0, -0.6, 0]).leucht('#ffc266', new T.ConeGeometry(0.17, 0.55, 6), [0, 0.1, 0]).fertig(), glanz.map(q => matrix(q[0], q[1], q[2]))); }
    });

    hindernisse(); kristalle(); wippen(); zielwaende(); platten(); rinnen(); wogen(); scheiben(); schuesse();

    // ---------- Wippen: Brett auf einem Bock, die Neigung kommt aus der Fahrt ----------
    function wippen() {
      const holz = name === 'dschungel';
      b.wippen.forEach((q, i) => {
        const g = new T.Group(), hoch = Math.tan(q.neigung) * q.l / 2, h = q.b / 2, st = new Bau(), br = new Bau(), n = Math.round(q.l / 1.15), t = q.l / n;
        // Bock mit Achse und Stützen
        [-1, 1].forEach(e => { [-1, 1].forEach(v => st.strebe(holz ? '#6b4526' : W.stahl, 0.42, [e * (h + 0.6), hoch - 0.7, 0], [e * (h + 1.3), -26, v * 4.5])); st.rohr(holz ? '#8a8b78' : '#8d96a3', 0.95, 0.95, 0.5, [e * (h + 0.75), hoch - 0.7, 0], [0, 0, Math.PI / 2], 14); });
        st.rohr(holz ? '#5d4a2c' : '#4a515c', 0.5, 0.5, 2 * h + 1.6, [0, hoch - 0.7, 0], [0, 0, Math.PI / 2], 12);
        for (let k = 0; k < n; k++) br.kasten(holz ? ['#a87a48', '#96693a', '#b58a56'][k % 3] : k % 2 ? '#4d5561' : '#5a6370', q.b, 0.22, t - 0.06, [0, -0.11, q.l / 2 - (k + 0.5) * t]);
        [-0.6, 0.6].forEach(e => br.kasten(holz ? '#6b4526' : W.stahl, 0.5, 0.5, q.l - 0.4, [e * h, -0.45, 0]));
        [-1, 1].forEach(e => {
          br.licht(e > 0 ? W.kante : W.kante2, 0.2, 0.14, q.l, [e * (h - 0.05), 0.05, 0]);
          if (b.regeln.rand) { for (let k = 0; k < 6; k++) br.kasten('#6b4526', 0.2, 1.1, 0.2, [e * (h + 0.1), 0.5, q.l / 2 - 0.4 - k * (q.l - 0.8) / 5]); br.kasten(holz ? '#8a6238' : '#9aa3ae', 0.16, 0.3, q.l, [e * (h + 0.1), 0.95, 0]); }
        });
        // Leuchtbalken am Ende, damit man sieht, ob das Brett oben steht
        [-1, 1].forEach(e => br.licht(W.kristall, q.b - 0.6, 0.1, 0.35, [0, 0.03, e * (q.l / 2 - 0.4)]));
        const d = gruppe(br.fertig(), holz ? RAUH : METALL); d.position.y = hoch; g.add(gruppe(st.fertig(), holz ? RAUH : METALL), d);
        aufBahn(g, q.s + q.l / 2, 0, 0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 30 });
        lebendig.push((uhr, z) => { if (g.visible) d.rotation.x = z && z.wippen && z.wippen[i] ? z.wippen[i].a : q.neigung; });
      });
    }
    // ---------- Platten in einer Lücke: Falltüren, verschwindende Platten, Lavaschollen, Weggabelung, fahrende Plattformen ----------
    // Geschlossener Klotz entlang der Bahn zwischen den Reihen i und e, x in Metern
    function klotz(T2, i, e, v, n, o, u, farbe) {
      band(T2, i, e, [[0, v, o], [0, n, o]], farbe); band(T2, i, e, [[0, n, o], [0, n, u]], farbe); band(T2, i, e, [[0, n, u], [0, v, u]], farbe); band(T2, i, e, [[0, v, u], [0, v, o]], farbe);
      const c = new T.Color(farbe); [i, e].forEach((k, z) => { const a = T2.p.length / 3; [[v, o], [n, o], [n, u], [v, u]].forEach(([x, y]) => { for (let m = 0; m < 3; m++) { T2.p.push(b.p[3 * k + m] + b.r[3 * k + m] * x + b.u[3 * k + m] * y); T2.n.push(0); } T2.c.push(c.r, c.g, c.b); if (T2.t.length) T2.t.push(0, 0); }); if (z) T2.i.push(a, a + 1, a + 2, a, a + 2, a + 3); else T2.i.push(a, a + 2, a + 1, a, a + 3, a + 2); });
    }
    function form(q, stoff) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q.c, 3)); if (q.t.length) g.setAttribute('uv', new T.Float32BufferAttribute(q.t, 2)); g.setIndex(q.i); g.computeVertexNormals(); return new T.Mesh(g, stoff); }
    function gruppeBei(s, r, ...teile) { const g = new T.Group(); g.add(...teile); welt.add(g); sicht.push({ m: g, p: new T.Vector3(...S.ort(b, s, 0, 0)), r: r }); return g; }
    function platten() {
      if (!b.platten.length) return;
      const kiesel = fahr.clone(), warn = new T.MeshBasicMaterial({ color: '#ff5fa8', toneMapped: false });
      kiesel.color.set('#c9b2ff'); let lavaBis = -1;
      b.platten.forEach(q => {
        const i = Math.round(q.s / b.DS), e = Math.round((q.s + q.l) / b.DS), mitte = q.s + q.l / 2, L = topf(), K = topf(), O = topf(), rot = '#ff3b30', hell = q.x;
        const saum = (farbe, y) => { [[q.von, 0.22], [q.bis, -0.22]].forEach(([x, d]) => band(L, i, e, d > 0 ? [[0, x, y], [0, x + d, y]] : [[0, x + d, y], [0, x, y]], farbe)); band(L, i, i + 1, [[0, q.von, y], [0, q.bis, y]], farbe); band(L, e - 1, e, [[0, q.von, y], [0, q.bis, y]], farbe); };
        if (q.art === 'tuer') {
          const innen = Math.abs(q.von) < 0.01, h = q.bis - q.von, angel = innen ? q.bis : q.von, st = new Bau(), g = new T.Group(), d = new T.Group(), m = innen ? -h / 2 : h / 2;
          for (let k = 0; k < 8; k++) st.kasten(['#5b4634', '#4c3a2c', '#665040'][k % 3], h - 0.08, 0.2, q.l / 8 - 0.06, [m, -0.1, q.l / 2 - (k + 0.5) * q.l / 8]);
          [-0.32, 0.32].forEach(v => st.kasten('#26282b', 0.35, 0.08, q.l - 0.2, [m + v * h, 0.02, 0]));
          if (q.auf) { [-1, 1].forEach(v => { st.licht(rot, h - 0.3, 0.06, 0.22, [m, 0.06, v * (q.l / 2 - 0.25)]); st.licht(rot, 0.22, 0.06, q.l - 0.4, [m + v * (h / 2 - 0.2), 0.06, 0]); }); }
          d.add(gruppe(st.fertig(), RAUH)); d.position.x = angel; g.add(d); aufBahn(g, mitte, 0, 0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 12 });
          if (q.auf) lebendig.push((uhr, z) => { if (g.visible) d.rotation.z = (innen ? 1 : -1) * 1.5 * (z ? F.tuerAuf(q, z.s) : 0); });
          return;
        }
        if (q.art === 'weg') {
          saum('#4c3f86', -0.45); const v2 = q.von + 0.12, n2 = q.bis - 0.12, R2 = topf(); band(O, i, e, [[0, v2, 0], [0, (v2 + n2) / 2, 0], [0, n2, 0]], '#fff', true); klotz(R2, i, e, v2, n2, -0.03, -0.4, '#6d58c0');
          [[v2, 0.16], [n2, -0.16]].forEach(([x, d]) => band(R2, i, e, d > 0 ? [[0, x, 0.03], [0, x + d, 0.03]] : [[0, x + d, 0.03], [0, x, 0.03]], W.kante)); [i, e - 1].forEach(k => band(R2, k, k + 1, [[0, v2, 0.02], [0, n2, 0.02]], W.kante));
          const m = form(O, kiesel), rahm = form(R2, leit), g = gruppeBei(mitte, 10, m, rahm, form(L, leit));
          lebendig.push(uhr => { if (!g.visible) return; const c = F.wegDa(q, uhr), faellt = Math.sin(q.tempo * uhr + q.phase) > 0; m.visible = rahm.visible = c >= F.WEG_AB; m.material = faellt && c < 0.15 && uhr * 7 % 1 < 0.5 ? warn : kiesel; });
          return;
        }
        if (q.art === 'scholle') {
          klotz(K, i, e, q.von, q.bis, 0, -1.3, q.nr % 2 ? '#4a3a36' : '#55433d'); klotz(K, i + 2, e - 3, q.von + 0.7, q.bis - 0.7, 0.02, -0.6, '#6a554c'); saum('#ff8a2c', 0.03);
          const g = gruppeBei(mitte, 14, form(K, RAUH), form(L, leit)), u = rahmen(mitte).u;
          lebendig.push((uhr, z) => { if (!g.visible) return; const t = F.einsinken(z && z.last && z.last[q.nr] || 0), h = t > 6 ? -40 : 0.3 * Math.sin(1.4 * uhr + q.phase) - t; g.position.set(u[0] * h, u[1] * h, u[2] * h); });
          if (q.s > lavaBis + 12) {                 // Lava unter der ganzen Reihe
            let k = i; while (k < b.n - 1 && b.luecke[k]) k++; lavaBis = k * b.DS; const G = topf(), n2 = rauschen(64, 5, 4);
            band(G, Math.max(0, i - 10), k + 6, [-1.9, -1.3, -0.8, -0.3, 0.2, 0.7, 1.2, 1.9].map(x => [x, 0, -2.6]), (m, j) => { const w2 = n2[(m >> 2 & 63) * 64 + (j * 9 & 63)]; return w2 > 0.58 ? '#ffb02e' : w2 > 0.47 ? '#ff6a14' : w2 > 0.38 ? '#d63a08' : '#7a1c06'; }); netz(G, leit);
          } else lavaBis = Math.max(lavaBis, q.s + q.l);
          return;
        }
        // Weggabelung und fahrende Plattform
        band(O, i, e, [[0, q.von, 0], [0, (q.von + q.bis) / 2, 0], [0, q.bis, 0]], '#fff', true); klotz(K, i, e, q.von - 0.25, q.bis + 0.25, -0.03, -0.8, W.stahl);
        const schmal = q.bis - q.von < 6; [[q.von - 0.25, W.kante2], [q.bis, W.kante]].forEach(([x, f]) => band(L, i, e, [[0, x, 0.06], [0, x + 0.25, 0.06]], schmal ? W.kristall : f));
        [i, e - 1].forEach(k => band(L, k, k + 1, [[0, q.von, 0.02], [0, q.bis, 0.02]], schmal ? W.kristall : W.kante2));
        if (q.art === 'fest') { netz(O, fahr); netz(K, METALL); netz(L, leit); return; }
        for (let k = i + 6; k < e - 6; k += 16) [-0.6, 0.6].forEach(x => band(L, k, k + 5, [[0, x * q.bis - 0.9, -0.85], [0, x * q.bis + 0.9, -0.85]], W.kristall));
        const g = gruppeBei(mitte, 34, form(O, fahr), form(K, METALL), form(L, leit)), r2 = rahmen(mitte).r;
        b.schub.filter(p => p.s > q.s && p.s < q.s + q.l).forEach(p => { p.nr = q; for (let j = 0; j < 4; j++) { const m = new T.Mesh(new T.PlaneGeometry(p.b, p.l / 4 + 0.02).rotateX(-Math.PI / 2), schubStoff); aufBahn(m, p.s + p.l / 8 * (2 * j + 1), p.x, 0.07); g.add(m); } });
        lebendig.push(uhr => { if (g.visible) { const m = F.plattenX(q, uhr); g.position.set(r2[0] * m, r2[1] * m, r2[2] * m); } });
      });
    }
    // ---------- Bobbahn: gewölbte Rinne mit hohen Wänden ----------
    function rinnen() {
      b.rinnen.forEach(q => {
        const v = Math.round(q.von / b.DS), n = Math.round(q.bis / b.DS), N = 12, hoehe = (i, x) => 0.43 * b.breite[i] / 2 * F.nahAm(i * b.DS, q.von, q.bis, 16) * x * x;
        for (let a = v; a < n; a += 160) {
          const e = Math.min(n, a + 160), O = topf(), L = topf(), K = topf();
          const schale = (T2, i0, i1, x0, x1, m, tief, farbe, uv) => { const st = T2.p.length / 3; for (let i = i0, z = 0; i <= i1; i++, z++) { const h = b.breite[i] / 2; for (let j = 0; j <= m; j++) { const x = x0 + (x1 - x0) * j / m, y = hoehe(i, x) + tief; for (let k = 0; k < 3; k++) { T2.p.push(b.p[3 * i + k] + b.r[3 * i + k] * x * h + b.u[3 * i + k] * y); T2.n.push(0); } const c = new T.Color(farbe); T2.c.push(c.r, c.g, c.b); if (uv) T2.t.push(j / m, i * b.DS / 16); } if (z) for (let j = 0; j < m; j++) { const p = st + (z - 1) * (m + 1) + j, d = p + m + 1; T2.i.push(p, p + 1, d, p + 1, d + 1, d); } } };
          schale(O, a, e, -1, 1, N, 0, '#fff', true); [-1, 1].forEach(s => { schale(L, a, e, s * 1.0, s * 1.05, 1, 0.06, s > 0 ? W.kante : W.kante2); });
          for (let i = a; i < e - 2; i += 20) schale(K, i, i + 2, -1.03, 1.03, N, -0.3, W.stahl);
          netz(O, fahr); netz(L, leit); netz(K, METALL);
        }
      });
    }
    // ---------- Wogende Straße: Punkte werden jedes Bild neu gesetzt ----------
    function wogen() {
      const X = [[-1, -0.7], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1, -0.7]], LX = [[-1.05, 0.05], [-0.98, 0.09], [0.98, 0.09], [1.05, 0.05]], M = X.length;
      b.wogen.forEach(q => {
        const v = Math.round(q.von / b.DS), n = Math.round((q.bis - q.von) / 2), O = topf(), L = topf(), c1 = new T.Color(W.kante2), c2 = new T.Color(W.kante);
        for (let z = 0; z <= n; z++) { const i = v + z * 4; X.forEach(([x], j) => { O.p.push(0, 0, 0); O.c.push(1, 1, 1); O.t.push((x + 1) / 2, i * b.DS / 16); if (z && j) { const p = (z - 1) * M + j - 1; O.i.push(p, p + 1, p + M, p + 1, p + M + 1, p + M); } }); LX.forEach((e, j) => { L.p.push(0, 0, 0); const c = j < 2 ? c1 : c2; L.c.push(c.r, c.g, c.b); if (z && j % 2) { const p = (z - 1) * 4 + j - 1; L.i.push(p, p + 1, p + 4, p + 1, p + 5, p + 4); } }); }
        const mo = form(O, fahr), ml = form(L, leit), po = mo.geometry.attributes.position, no = mo.geometry.attributes.normal, pl = ml.geometry.attributes.position; mo.frustumCulled = ml.frustumCulled = false;
        const g = gruppeBei((q.von + q.bis) / 2, (q.bis - q.von) / 2 + 10, mo, ml);
        const setzen = uhr => { for (let z = 0; z <= n; z++) {
          const i = Math.min(b.n - 1, v + z * 4), s = i * b.DS, h = b.breite[i] / 2, e = F.nahAm(s, q.von, q.bis, 24), w2 = F.woge(q, s, uhr), k0 = Math.tan(w2.q) * e, a = e * w2.a, hh = e * w2.h;
          const setze = (P, idx, x, y) => { const X2 = x * h, Y = y + hh + X2 * k0; P.setXYZ(idx, b.p[3 * i] + b.r[3 * i] * X2 + b.u[3 * i] * Y, b.p[3 * i + 1] + b.r[3 * i + 1] * X2 + b.u[3 * i + 1] * Y, b.p[3 * i + 2] + b.r[3 * i + 2] * X2 + b.u[3 * i + 2] * Y); };
          X.forEach(([x, y], j) => { setze(po, z * M + j, x, y); no.setXYZ(z * M + j, b.u[3 * i] - b.t[3 * i] * a - b.r[3 * i] * k0, b.u[3 * i + 1] - b.t[3 * i + 1] * a - b.r[3 * i + 1] * k0, b.u[3 * i + 2] - b.t[3 * i + 2] * a - b.r[3 * i + 2] * k0); }); LX.forEach(([x, y], j) => setze(pl, z * 4 + j, x, y));
        } po.needsUpdate = no.needsUpdate = pl.needsUpdate = true; };
        setzen(0); lebendig.push(uhr => { if (g.visible) setzen(uhr); });
      });
    }
    // ---------- Drehscheiben ----------
    function scheiben() {
      b.scheiben.forEach(q => {
        const st = new Bau(), d = new T.Group(), g = new T.Group(), v = Math.sign(q.tempo);
        st.rohr('#4b4f57', q.r, q.r, 0.16, [0, 0, 0], null, 40).rohr('#6a6f79', q.r * 0.86, q.r * 0.86, 0.17, [0, 0.01, 0], null, 40).rohr('#3a3d44', q.r * 0.24, q.r * 0.24, 0.19, [0, 0.02, 0], null, 20);
        for (let k = 0; k < 12; k++) { const w2 = k * Math.PI / 6; st.kasten('#565a63', 0.12, 0.05, q.r * 0.56, [Math.sin(w2) * q.r * 0.55, 0.11, Math.cos(w2) * q.r * 0.55], [0, w2, 0]); }
        for (let k = 0; k < 24; k++) { const w2 = k * Math.PI / 12; st[k % 2 ? 'kasten' : 'licht'](k % 2 ? '#16181c' : '#ffb400', q.r * 0.24, 0.06, 0.8, [Math.sin(w2) * q.r * 0.93, 0.1, Math.cos(w2) * q.r * 0.93], [0, w2, 0]); }
        // Pfeile in Drehrichtung
        for (let k = 0; k < 4; k++) { const w2 = k * Math.PI / 2 + 0.26; [-1, 1].forEach(e => st.licht('#ffffff', 0.3, 0.06, 1.5, [Math.sin(w2) * (q.r * 0.6) + Math.cos(w2) * 0 + Math.sin(w2) * e * 0.5, 0.14, Math.cos(w2) * (q.r * 0.6) + Math.cos(w2) * e * 0.5], [0, w2 + Math.PI / 2 + v * e * 0.75, 0])); }
        d.add(gruppe(st.fertig(), METALL)); g.add(d); aufBahn(g, q.s, 0, 0.0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: q.r });
        lebendig.push(uhr => { if (g.visible) d.rotation.y = -(q.tempo * uhr) % (Math.PI * 2); });
      });
    }
    // ---------- Abschussrampen: Pfeile auf ganzer Breite und Leuchtbögen, durch die ein Licht läuft ----------
    function schuesse() {
      b.schuesse.forEach(q => {
        for (let j = 0; j < 16; j++) { const s = q.s + (j + 0.5) * (q.l + 16) / 16, m = new T.Mesh(new T.PlaneGeometry(b.breite[Math.round(s * 2)] * 0.7, (q.l + 16) / 16 + 0.03).rotateX(-Math.PI / 2), schubStoff); aufBahn(m, s, 0, 0.08); anmelden(m); }
        for (let k = 0; k < 6; k++) {
          const s = q.s + k * 7.5, h = b.breite[Math.round(s * 2)] / 2 + 0.7, st = new Bau(), g = new T.Group(), stoff = new T.MeshBasicMaterial({ color: W.kante, toneMapped: false });
          [-1, 1].forEach(e => st.kasten('#5b6472', 0.5, 6, 0.6, [e * h, 2.6, 0])); st.kasten('#5b6472', 2 * h + 0.5, 0.6, 0.6, [0, 5.8, 0]); g.add(gruppe(st.fertig()));
          [[0.16, 5.4, -h + 0.3, 2.7], [0.16, 5.4, h - 0.3, 2.7], [2 * h - 0.6, 0.16, 0, 5.42]].forEach(([bb, hh, x, y]) => { const m = new T.Mesh(new T.BoxGeometry(bb, hh, 0.7), stoff); m.position.set(x, y, 0); g.add(m); });
          aufBahn(g, s, 0, 0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 14 });
          lebendig.push(uhr => { if (g.visible) stoff.color.set((uhr * 9 - k) % 6 < 1.6 && uhr * 9 > k ? '#ffffff' : W.kante); });
        }
      });
    }
    // ---------- Zielwand mit Loch, im Dschungel ein steinernes Gesicht mit offenem Maul ----------
    function zielwaende() {
      const stoff = b.ziele.length && (wandStoff(name) || RAUH);
      b.ziele.forEach(q => {
        const g = new T.Group(), d = new T.Group(), H = 13, U = -8, form = new T.Shape(), loch = new T.Path(), hoch = q.r * 1.15;
        form.moveTo(-q.halb, U); form.lineTo(q.halb, U); form.lineTo(q.halb, H - 3); form.lineTo(q.halb * 0.6, H - 3); form.lineTo(q.halb * 0.6, H); form.lineTo(-q.halb * 0.6, H); form.lineTo(-q.halb * 0.6, H - 3); form.lineTo(-q.halb, H - 3); form.closePath();
        loch.absellipse(q.x, q.h, q.r, hoch, 0, Math.PI * 2, true); form.holes.push(loch);
        const geo = new T.ExtrudeGeometry(form, { depth: 1.8, bevelEnabled: false, curveSegments: 20 }), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 14, uv.getY(i) / 9.3);
        geo.translate(0, 0, -0.9); d.add(new T.Mesh(geo, stoff));
        const st = new Bau(), o = q.h + hoch;
        st.leucht(W.kristall, new T.TorusGeometry(1, 0.05, 8, 48), [q.x, q.h, 1.0], null, [q.r + 0.1, hoch + 0.1, 3]);
        [-1, 1].forEach(e => {                        // Augen und Brauen
          st.leucht('#ffc83a', new T.SphereGeometry(0.75, 14, 10), [q.x + e * 2.5, o + 2.1, 0.9], null, [1.15, 0.8, 0.5]).kasten('#3d3f35', 2.5, 0.55, 0.9, [q.x + e * 2.6, o + 3.1, 1.1], [0, 0, e * 0.22]);
          for (let k = 0; k < 2; k++) st.form('#d8d6c0', new T.ConeGeometry(0.4, 1, 4), [q.x + e * (0.75 + k * 1.3), q.h + hoch * Math.sqrt(1 - ((0.75 + k * 1.3) / q.r) ** 2) - 0.3, 0.6], [Math.PI, 0.78, 0]);
        });
        st.kasten('#5b5d50', 1.5, 1.7, 1.1, [q.x, o + 1.2, 1.1]);
        d.add(gruppe(st.fertig(), RAUH)); g.add(d);
        const fuss = new Bau(); [-1, 1].forEach(e => fuss.kasten('#66685a', 3, 60, 2.4, [e * q.halb * 0.72, U - 30, 0])); if (q.weite) fuss.kasten('#5b5d50', 2 * (q.halb + q.weite), 1, 3, [0, U - 0.4, 0]); g.add(gruppe(fuss.fertig(), RAUH));
        aufBahn(g, q.s, 0, 0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 45 });
        if (q.weite) lebendig.push(uhr => { if (g.visible) d.position.x = F.wandOrt(q, uhr); });
      });
    }

    // ---------- Hindernisse ----------
    function hindernisse() {
      const gefahr = (st, bb, hh, t, ort) => { st.kasten('#f0b400', bb, hh, t, ort); const n = Math.round(bb / 0.5); for (let i = 0; i < n; i++) st.kasten('#16181c', 0.24, hh + 0.02, t + 0.02, [ort[0] - bb / 2 + (i + 0.5) * bb / n, ort[1], ort[2]]); };
      const klinge = st => { const s = new T.Shape(); s.moveTo(-0.35, 1.3); s.lineTo(0.35, 1.3); s.quadraticCurveTo(0.6, 0.4, 1.9, 0.55); s.quadraticCurveTo(1.5, -1, 0, -1.3); s.quadraticCurveTo(-1.5, -1, -1.9, 0.55); s.quadraticCurveTo(-0.6, 0.4, -0.35, 1.3); return st.form('#8f9aa3', new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 1 }), [0, 0, -0.06]); };
      const gefahrLang = (q, l) => { for (let i = 0; i < l / 0.9 - 0.5; i++) q.kasten('#f0b400', 0.74, 0.3, 0.42, [0, 1.1, -0.5 - i * 0.9]); q.licht(W.kante, 0.76, 0.1, 0.3, [0, 1.35, -l + 0.15]); }, prallen = {};
      const modelle = {};
      const modell = (n, bau) => modelle[n] || (modelle[n] = bau(new Bau()).fertig());
      const eigen = (h, i) => { const g = new T.Group(); aufBahn(g, h.s, h.art === 'stein' || h.art === 'kiste' || h.art === 'stampf' || h.art === 'dreh' ? h.x : 0, 0); welt.add(g); sicht.push({ m: g, p: g.position.clone(), r: 14, fest: () => false }); return g; };
      const kisten = [];
      b.hammer.forEach((h, i) => {
        const halb = b.breite[Math.round(h.s * 2)] / 2;
        if (h.art === 'dreh') {
          const g = eigen(h), st = new Bau(); st.rohr('#4a515c', 0.55, 0.8, 4.4, [0, 2.2, 0], null, 10).rohr('#2a2e35', 0.8, 0.8, 0.5, [0, 4.4, 0], null, 10).licht(W.kante, 0.3, 0.12, 0.3, [0, 4.75, 0]); g.add(gruppe(st.fertig()));
          const arm = new Bau();
          for (let k = 0; k < h.n; k++) {
            const a = -k * 2 * Math.PI / h.n, c = Math.cos(a), q = Math.sin(a), P = (l, y) => [-q * l, y, -c * l];
            arm.strebe('#59616e', 0.16, P(0.4, 4.6), P(h.r, 4.2)).strebe('#59616e', 0.12, P(0.4, 4.1), P(h.r, 3.6)).strebe('#59616e', 0.17, P(h.r, 4.4), P(h.r, 1.8));
            const innen = new Bau(); if (haut.dreh) haut.dreh(innen); else if (name === 'grusel') klinge(innen); else { innen.kasten('#424955', 2.1, 1.7, 1.7); gefahr(innen, 2.14, 0.34, 1.74, [0, 0.45, 0]); if (name === 'neon') { innen.licht('#ff2f6a', 2.2, 0.12, 1.8, [0, -0.35, 0]); } }
            const f = innen.fertig(); o3.position.set(...P(h.r, 1.15)); o3.rotation.set(0, a, 0); o3.scale.setScalar(1); o3.updateMatrix();
            [['k', f.k], ['l', f.l]].forEach(([t, geo]) => { if (!geo) return; geo.applyMatrix4(o3.matrix); arm[t].p.push(...geo.attributes.position.array); arm[t].n.push(...geo.attributes.normal.array); arm[t].c.push(...geo.attributes.color.array); });
          }
          const d = gruppe(arm.fertig()); g.add(d); lebendig.push(uhr => { if (g.visible) d.rotation.y = -(h.phase + h.tempo * uhr); });
        } else if (h.art === 'pendel') {
          const g = eigen(h), st = new Bau(), rr = halb + 1.1; [-1, 1].forEach(e => { st.kasten('#4f5763', 0.6, 12, 0.7, [e * rr, 5.2, 0]).strebe('#4f5763', 0.14, [e * rr, 8.5, 0], [e * (rr - 2.6), 11, 0]); }); st.kasten('#4f5763', 2 * rr + 0.6, 0.7, 0.9, [0, 11.1, 0]); if (name !== 'grusel') gefahr(st, 2 * rr, 0.3, 0.94, [0, 11.1, 0]); g.add(gruppe(st.fertig()));
          const p = new Bau(); if (haut.pendel) haut.pendel(p); else if (name === 'grusel') { p.rohr('#3b2c20', 0.14, 0.17, 8.6, [0, -4.3, 0], null, 7); const k = new Bau(); klinge(k); const f = k.fertig().k; f.translate(0, -9.3, 0); p.k.p.push(...f.attributes.position.array); p.k.n.push(...f.attributes.normal.array); p.k.c.push(...f.attributes.color.array); } else { p.rohr('#2c3037', 0.09, 0.09, 8.4, [0, -4.2, 0], null, 6).form('#30343c', new T.SphereGeometry(1.3, 20, 14), [0, -9.5, 0], null, null, true).rohr('#f0b400', 1.33, 1.33, 0.26, [0, -9.5, 0], null, 20).kasten('#4f5763', 0.6, 0.5, 0.6, [0, -8.2, 0]); }
          const d = gruppe(p.fertig()); d.position.y = 11; g.add(d); lebendig.push(uhr => { if (g.visible) d.rotation.z = F.koepfe(h, uhr)[0].a; });
        } else if (h.art === 'stampf') {
          const g = eigen(h); let d;
          if (name === 'grusel') {
            d = gruppe(modell('spinne', st => { st.form('#0c0d10', new T.SphereGeometry(1.05, 14, 10), [0, 0.35, 0.95], null, [1, 0.85, 1.25], true).form('#121418', new T.SphereGeometry(0.62, 12, 8), [0, 0.1, -0.55], null, [1, 0.8, 1.1], true); [-1, 1].forEach(e => { for (let k = 0; k < 4; k++) { const v = -0.9 + k * 0.6; st.strebe('#14161a', 0.1, [e * 0.4, 0.15, -0.4 + k * 0.12], [e * 1.55, 1.35, v * 1.2]).strebe('#14161a', 0.075, [e * 1.55, 1.35, v * 1.2], [e * 2.25, -0.75, v * 1.9]); } st.leucht('#ff2222', new T.SphereGeometry(0.1, 6, 5), [e * 0.17, 0.3, -1.12]).leucht('#ff2222', new T.SphereGeometry(0.07, 6, 5), [e * 0.38, 0.32, -1]).strebe('#5a4632', 0.05, [e * 0.18, -0.15, -1.1], [e * 0.1, -0.55, -1.25]); }); return st.strebe('#cfd8d8', 0.025, [0, 1, 0.9], [0, 22, 0.9]); }), RAUH);
          } else {
            if (haut.stampf) d = gruppe(modell('eigen', haut.stampf), haut.stampf.stoff || RAUH); else { d = gruppe(modell('presse', st => { st.kasten('#3c4350', 3.1, 1.5, 3.1, [0, 0, 0]); gefahr(st, 3.14, 0.4, 3.14, [0, -0.35, 0]); return st.licht('#ff2f6a', 3.16, 0.1, 3.16, [0, 0.3, 0]).rohr('#aab4c4', 0.4, 0.4, 9, [0, 5.2, 0], null, 12); }));
            const st = new Bau(); [-1, 1].forEach(e => st.kasten('#4f5763', 0.5, 15, 0.6, [e * 2.3, 6.8, 0])); st.kasten('#4f5763', 5.2, 0.9, 1.4, [0, 14, 0]); g.add(gruppe(st.fertig())); }
          }
          g.add(d); const boden = new T.Mesh(new T.RingGeometry(1.5, 1.8, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3040', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })); boden.position.y = 0.08; g.add(boden);
          lebendig.push(uhr => { if (!g.visible) return; const k = F.koepfe(h, uhr)[0]; d.position.y = k.h - 0.25; boden.material.opacity = k.h < 5 ? 0.85 : 0.25; });
        } else if (h.art === 'geist' && haut.geist) {
          const g = eigen(h), d = haut.geist(gruppe, modell, T); g.add(d);
          lebendig.push(uhr => { if (!g.visible) return; const k = F.koepfe(h, uhr)[0], q = 1 + Math.sin(uhr * 4 + i) * 0.08; d.position.set(k.x, 1.6 + Math.sin(uhr * 2 + i) * 0.3, 0); d.scale.set(q, 2 - q, q); d.rotation.z = -k.vx * 0.05; });
        } else if (h.art === 'geist') {
          const g = eigen(h), stoff = new T.MeshBasicMaterial({ color: '#9fe8dc', transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, vertexColors: true }), geo = new T.CylinderGeometry(0.5, 1.45, 3.4, 18, 9, true), p = geo.attributes.position, c = [];
          for (let k = 0; k < p.count; k++) { const y = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + Math.sin(a * 5 + y) * 0.13; p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); if (y < -1.4) p.setY(k, y - Math.abs(Math.sin(a * 3.5)) * 0.9); const v = 0.15 + (y + 1.7) / 3.4 * 0.85; c.push(v, v, v); }
          geo.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const d = new T.Group(); d.add(new T.Mesh(geo, stoff));
          const kapuze = new T.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, 1.9); kapuze.setAttribute('color', new T.Float32BufferAttribute(new Array(kapuze.attributes.position.count * 3).fill(0.8), 3)); const km = new T.Mesh(kapuze, stoff); km.position.y = 1.8; km.scale.set(0.85, 1.2, 0.95); d.add(km);
          const kopf = new Bau(); kopf.form('#030605', new T.SphereGeometry(0.5, 24, 16), [0, 1.8, 0.42], null, [0.86, 1.25, 0.72]); [-1, 1].forEach(e => { kopf.leucht('#eafffb', new T.SphereGeometry(0.11, 8, 6), [e * 0.18, 1.95, 0.74], [0, 0, e * 0.5], [1.4, 0.7, 0.5]); for (let k = 0; k < 3; k++) kopf.strebe('#b8d8d2', 0.03, [e * 1.5, 0.9, 0.5], [e * (1.75 + k * 0.12), 0.35 + k * 0.1, 0.8]); kopf.strebe('#5d8a84', 0.13, [e * 0.5, 1.2, 0.1], [e * 1.5, 0.9, 0.5]); }); d.add(gruppe(kopf.fertig(), RAUH)); g.add(d);
          lebendig.push(uhr => { if (!g.visible) return; const k = F.koepfe(h, uhr)[0]; d.position.set(k.x, 1.7 + Math.sin(uhr * 2 + i) * 0.25, 0); d.rotation.z = -k.vx * 0.04; d.rotation.y = k.vx * 0.05; });
        } else if (h.art === 'taxi' && haut.taxi) {
          const g = eigen(h), d = gruppe(modell('quer', haut.taxi), haut.taxi.stoff || RAUH), art = haut.taxi.art; g.add(d);
          lebendig.push(uhr => { if (!g.visible) return; const k = F.koepfe(h, uhr)[0]; d.position.set(k.x, 1.25, 0); if (art === 'rollt') { d.rotation.z = -k.x / 1.3; d.rotation.y = 0.3; } else if (art === 'dreht') d.rotation.z = -uhr * 9; else if (art === 'taumelt') d.rotation.set(uhr * 0.9 + i, uhr * 0.7, 0); else d.rotation.y = -Math.PI / 2 * Math.max(-1, Math.min(1, k.vx * 0.5)) + Math.sin(uhr * 7 + i) * 0.12; });
        } else if (h.art === 'rolle') {
          const g = new T.Group(), d = gruppe(modell('rolle', haut.rolle || (st => w.Welten.brocken(st, '#6d6a66', '#4a4744', 5, 1.5))), haut.rolle && haut.rolle.stoff || RAUH), sch = new T.Mesh(new T.CircleGeometry(1.7, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false })); g.add(d, sch); welt.add(g); sch.position.y = 0.07 - 1.5; let alt = -1;
          lebendig.push((uhr, z) => { const k = F.koepfe(h, uhr)[0]; if (z && Math.abs(k.s - z.s) > 260) { g.visible = false; return; } g.visible = true; aufBahn(g, k.s, h.x, 1.5); d.rotation.x = -k.s / 1.5; });
        } else if (h.art === 'klappe') {
          const g = eigen(h), st = new Bau(), arm = new T.Group(); g.position.set(...S.ort(b, h.s - h.lang * 0.5, 0, 0)); (haut.pfosten || (q => q.rohr('#4a515c', 0.6, 0.8, 2.6, [0, 1.3, 0], null, 10).licht(W.kante, 0.5, 0.12, 0.5, [0, 2.7, 0])))(st);
          const p = gruppe(st.fertig()); p.position.x = h.x; g.add(p); const am = new Bau(); (haut.klappe || ((q, l) => { q.kasten('#59616e', 0.7, 0.8, l, [0, 1.1, -l / 2]); gefahrLang(q, l); }))(am, h.lang + 0.6); arm.add(gruppe(am.fertig(), haut.klappe && haut.klappe.stoff)); arm.position.x = h.x; g.add(arm);
          lebendig.push(uhr => { if (g.visible) arm.rotation.y = h.seite * F.koepfe(h, uhr)[0].a; });
        } else if (h.art === 'bumper') {
          const g = eigen(h), d = gruppe(modell('bumper' + i % 3, st => { const f = ['#ff2f6a', '#19e3ff', '#ffb02e'][i % 3]; return st.rohr('#20242e', 1.25, 1.35, 0.5, [0, 0.25, 0], null, 24).rohr('#c9d2de', 0.95, 0.95, 1.1, [0, 0.9, 0], null, 24).leucht(f, new T.TorusGeometry(1.22, 0.14, 8, 32), [0, 0.95, 0], [Math.PI / 2, 0, 0]).rohr('#2a2f3b', 1.4, 1.15, 0.4, [0, 1.6, 0], null, 24).leucht(f, new T.TorusGeometry(1, 0.09, 8, 32), [0, 1.82, 0], [Math.PI / 2, 0, 0]).leucht('#ffffff', new T.CircleGeometry(0.45, 5), [0, 1.83, 0], [-Math.PI / 2, 0, 0]); })); g.add(d); prallen[i] = 0; d.position.x = h.x;
          lebendig.push((uhr, z) => { if (z && z.prall && z.prall.i === i) { prallen[i] = uhr; z.prall = null; } const q = Math.max(0, 1 - (uhr - prallen[i]) * 4); d.scale.set(1 + (prallen[i] ? q * 0.25 : 0), 1, 1 + (prallen[i] ? q * 0.25 : 0)); });
        } else if (h.art === 'schlag') {
          const g = eigen(h), q = haut.schlag || { art: 'saeule', farbe: '#ffffff' }, rs = new T.MeshBasicMaterial({ color: q.farbe, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: T.DoubleSide }), ring = new T.Group();
          [[0.9, 1], [0.55, 0.6]].forEach(e => ring.add(new T.Mesh(new T.RingGeometry(h.r * e[0], h.r * e[1], 32).rotateX(-Math.PI / 2), rs))); ring.position.set(h.x, 0.09, 0); g.add(ring);
          const s = w.Welten.schlag(q, h.r, i); s.g.position.set(h.x, 0, 0); g.add(s.g);
          lebendig.push(uhr => { if (!g.visible) return; const k = F.koepfe(h, uhr)[0]; rs.opacity = k.an ? 0.95 : k.warn ? 0.45 + 0.45 * Math.sin(uhr * 22) : 0.16; s.zeige(k.an, uhr); });
        } else if (h.art === 'taxi') {
          const g = eigen(h), d = gruppe(modell('taxi', st => { st.huelle(['#c9a012', '#14161c', '#14161c'], [{ z: -2.2, p: [[0, 0.3], [0.6, 0.25], [0.8, 0], [0.7, -0.35], [0, -0.4]] }, { z: -0.6, p: [[0, 0.5], [0.8, 0.42], [1.1, 0], [1, -0.45], [0, -0.5]] }, { z: 2.1, p: [[0, 0.5], [0.75, 0.42], [1, 0.05], [0.9, -0.4], [0, -0.45]] }]).huelle(['#05070c'], [{ z: -1, p: [[0, 0.45], [0.7, 0.4]] }, { z: -0.3, p: [[0, 1.05], [0.6, 0.98], [0.8, 0.4]] }, { z: 0.9, p: [[0, 1.05], [0.6, 0.98], [0.8, 0.4]] }, { z: 1.6, p: [[0, 0.5], [0.7, 0.42]] }].map(q => { while (q.p.length < 3) q.p.push([0.8, 0.38]); return q; })); [-1, 1].forEach(e => st.licht('#ffffff', 0.4, 0.14, 0.06, [e * 0.5, 0.05, -2.2]).licht('#ff2020', 0.4, 0.12, 0.06, [e * 0.6, 0.15, 2.12]).licht('#ff9d2a', 0.06, 0.06, 3, [e * 1.02, -0.42, 0])); return st.licht('#ffd23c', 0.7, 0.18, 0.25, [0, 1.16, 0.3]); }), w.Teile.LACK); g.add(d);
          lebendig.push(uhr => { if (!g.visible) return; const k = F.koepfe(h, uhr)[0]; d.position.set(k.x, 1.1, 0); d.rotation.y = -Math.PI / 2 * Math.max(-1, Math.min(1, k.vx * 0.5)); });
        } else if (h.art === 'laser') {
          const g = eigen(h), st = new Bau(), a = h.von * halb, e = h.bis * halb; [a, e].forEach(x => st.kasten('#3c4350', 0.34, 3, 0.5, [x, 1.4, 0]).licht('#ff2f6a', 0.36, 0.14, 0.52, [x, 2.95, 0])); g.add(gruppe(st.fertig()));
          const m = new T.MeshBasicMaterial({ color: '#ff2a5e', transparent: true, toneMapped: false, blending: T.AdditiveBlending, depthWrite: false }), str = new T.Group();
          [0.45, 1.1, 1.75, 2.4].forEach(y => { [[0.05, 1], [0.17, 0.999]].forEach(q => { const z = new T.Mesh(new T.CylinderGeometry(q[0], q[0], e - a, 6).rotateZ(Math.PI / 2), m); z.position.set((a + e) / 2, y, 0); str.add(z); }); }); g.add(str);
          lebendig.push(uhr => { if (!g.visible) return; const an = F.koepfe(h, uhr)[0].an; m.opacity = an ? 0.85 : 0.07; });
        } else if (h.art === 'stein') {
          const g = eigen(h); g.add(haut.stein ? gruppe(modell('stein' + i % 3, st => haut.stein(st, i % 3)), haut.stein.stoff || RAUH) : gruppe(modell('grab', st => st.kasten('#4b5254', 2.1, 0.4, 1.1, [0, 0.2, 0]).form('#5d6567', (() => { const s = new T.Shape(); s.moveTo(-0.85, 0); s.lineTo(-0.85, 1.8); s.absarc(0, 1.8, 0.85, Math.PI, 0, true); s.lineTo(0.85, 0); return new T.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }); })(), [0, 0.4, -0.2]).kasten('#23282a', 0.16, 1.1, 0.06, [0, 1.75, 0.28]).kasten('#23282a', 0.7, 0.16, 0.06, [0, 1.95, 0.28])), RAUH)); g.children[0].rotation.z = (r() - 0.5) * 0.18;
        } else if (h.art === 'kiste') {
          const g = eigen(h); g.add(gruppe(haut.kiste ? modell('kiste', haut.kiste) : name === 'grusel' ? modell('kuerbis', st => { for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; st.form(k % 2 ? '#a8430c' : '#c0560f', new T.SphereGeometry(0.62, 9, 7), [Math.cos(a) * 0.48, 0.78, Math.sin(a) * 0.48], [0, -a, 0], [1, 1.2, 0.72], true); } st.rohr('#2f3a1c', 0.08, 0.15, 0.5, [0, 1.6, 0], [0.2, 0, 0.2], 6); const drei = (x, y, m, dr) => st.leucht('#ffc02e', new T.CircleGeometry(m, 3), [x, y, 1.09], [-0.08, 0, dr]); drei(-0.34, 1.05, 0.24, 0.25); drei(0.34, 1.05, 0.24, 2.9 - Math.PI * 2 / 3); for (let k = -3; k < 4; k++) drei(k * 0.17, 0.52 + Math.abs(k) * 0.06, 0.15, k % 2 ? 0.52 : -0.52); return st; }) : modell('wuerfel', st => { const q = 0.85; [-q, q].forEach(x => [-q, q].forEach(y => { st.licht('#19e3ff', 0.08, 0.08, 1.78, [x, y + 1, 0]).licht('#19e3ff', 0.08, 1.78, 0.08, [x, 1, y]).licht('#19e3ff', 1.78, 0.08, 0.08, [0, y + 1, x]); })); return st.form('#0d3f5c', new T.BoxGeometry(1.3, 1.3, 1.3), [0, 1, 0]).licht('#ff2fa8', 0.5, 0.5, 1.34, [0, 1, 0], [0, 0, 0.785]); }), haut.kiste ? haut.kiste.stoff || RAUH : name === 'grusel' ? RAUH : METALL));
          kisten.push({ g: g, i: i });
        }
      });
      lebendig.push((uhr, z) => kisten.forEach(k => { k.g.children[0].visible = !(z && z.kaputt[k.i]); if (name === 'neon' && k.g.visible) k.g.children[0].rotation.y = uhr + k.i; }));
    }

    // ---------- Energiekristalle ----------
    function kristalle() {
      const st = new T.InstancedMesh(new T.OctahedronGeometry(0.62).scale(0.72, 1.25, 0.72), new T.MeshStandardMaterial({ color: W.kristall, emissive: W.kristall, emissiveIntensity: 0.75, metalness: 0.3, roughness: 0.12, flatShading: true }), b.sterne.length);
      st.frustumCulled = false; welt.add(st); b.sterne.forEach(q => { q.P = S.ort(b, q.s, q.x, q.h); });
      const h = hoefe(b.sterne.map(q => [...q.P, W.kristall]), 3.6); h.frustumCulled = false; welt.add(h); const hp = h.geometry.attributes.position;
      lebendig.push((uhr, z) => {
        const s0 = z ? z.s : -1e9;
        b.sterne.forEach((q, i) => { const weg = z && z.sterne[i], nah = !z || Math.abs(q.s - s0) < 260; o3.position.set(...q.P); o3.rotation.set(0, uhr * 1.8 + i, 0); o3.scale.setScalar(weg || !nah ? 0.0001 : 1); o3.updateMatrix(); st.setMatrixAt(i, o3.matrix); hp.setY(i, weg || !nah ? -9999 : q.P[1]); });
        st.instanceMatrix.needsUpdate = true; hp.needsUpdate = true;
      });
    }

    // Nebel- oder Wolkenmeer unter der Bahn, wandert mit der Kamera mit
    function meer(farben, tiefe, hoehen) {
      const n = rauschen(256, 31, 5), t = leinwand(256, 256, (c, q) => { const d = c.createImageData(q, q); const A = new T.Color(farben[0]), Bf = new T.Color(farben[1]), g = e => Math.pow(e, 1 / 2.2) * 255; for (let i = 0; i < q * q; i++) { const v = Math.max(0, Math.min(1, (n[i] - 0.3) * 2.4)); d.data[4 * i] = g(A.r + (Bf.r - A.r) * v); d.data[4 * i + 1] = g(A.g + (Bf.g - A.g) * v); d.data[4 * i + 2] = g(A.b + (Bf.b - A.b) * v); d.data[4 * i + 3] = Math.max(0, Math.min(1, (n[i] - 0.36) * 4)) * 255; } c.putImageData(d, 0, 0); }, true);
      hoehen.forEach((h, k) => {
        const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(9 - k * 2, 9 - k * 2); const m = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false })); m.renderOrder = -2 + k; welt.add(m);
        // einfarbiger Grund darunter, sonst scheinen Löcher in den Wolken schwarz durch
        if (!k) { const u = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: farben[0] })); u.position.y = -1.5; m.add(u); }
        lebendig.push((uhr, z, kam) => { m.position.set(kam.x, h.fest === undefined ? kam.y - 45 : h.fest, kam.z); tt.offset.set(kam.x / 2400 * tt.repeat.x + uhr * 0.002 * (k + 1), -kam.z / 2400 * tt.repeat.y); });
      });
    }
    let yMin = 1e9; for (let i = 0; i < b.n; i++) yMin = Math.min(yMin, b.p[3 * i + 1]);
    function entlang(schritt, nah, weit, tu) { for (let s = -40; s < b.laenge + 260; s += schritt) for (const e of [-1, 1]) { const q = Math.max(1, Math.min(b.laenge - 2, s + r() * schritt)), f = rahmen(q), d = nah + r() * (weit - nah), ueber = s < 0 ? s : Math.max(0, s - b.laenge); tu(f.p[0] + f.r[0] * d * e + f.t[0] * ueber, f.p[1], f.p[2] + f.r[2] * d * e + f.t[2] * ueber, d); } }
    const wolkenBild = () => { const n = rauschen(128, 77, 5); return leinwand(128, 128, (c, q) => { const d = c.createImageData(q, q); for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const i = y * q + x, a = Math.hypot(x / 64 - 1, (y / 64 - 1) * 1.25), v = Math.max(0, Math.min(1, (n[i] * 1.5 - a * 0.95) * 2.2)), l = 190 + 65 * Math.max(0, Math.min(1, 1 - y / 100 + (n[i] - 0.5))); d.data[4 * i] = 255; d.data[4 * i + 1] = l; d.data[4 * i + 2] = l * 0.93; d.data[4 * i + 3] = v * 255; } c.putImageData(d, 0, 0); }); };
    function schwaden(anzahl, farbe, deck, groesse, lage) {
      const t = wolkenBild();
      for (let i = 0; i < anzahl; i++) { const s = r() * b.laenge, f = rahmen(s), e = r() < 0.5 ? -1 : 1, d = 38 + r() * 130, x = f.p[0] + f.r[0] * d * e, z = f.p[2] + f.r[2] * d * e; if (!frei(x, z, 34)) continue; const m = new T.Sprite(new T.SpriteMaterial({ map: t, color: farbe, transparent: true, opacity: deck, depthWrite: false, rotation: (r() - 0.5) * 0.4 })), g = groesse * (0.6 + r()); m.position.set(x, f.p[1] + lage[0] + r() * (lage[1] - lage[0]), z); m.scale.set(g * 1.9, g, 1); welt.add(m); sicht.push({ m: m, p: m.position.clone(), r: g }); }
    }
    const fels = (oben, mitte, unten, saat) => {
      const q = zufall(saat), g = new T.CylinderGeometry(0.06, 1, 1, 11, 7).toNonIndexed(), p = g.attributes.position, c = [], ruck = {}, f = new T.Color();
      for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); if (!ruck[k]) ruck[k] = [0.72 + q() * 0.55, (q() - 0.5) * 0.1]; p.setX(i, p.getX(i) * ruck[k][0]); p.setZ(i, p.getZ(i) * ruck[k][0]); if (p.getY(i) < 0.49) p.setY(i, p.getY(i) + ruck[k][1]); }
      for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 + (q() - 0.5) * 0.1; f.set(y > 0.12 ? oben : y > -0.15 ? mitte : unten).multiplyScalar(0.85 + q() * 0.3); for (let k = 0; k < 3; k++) c.push(f.r, f.g, f.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return { k: g, l: null };
    };

    // ---------- Wolkenbahn: Berggipfel im Abendlicht ----------
    function berge() {
      meer(['#8d6f8c', '#ffd2ae'], 0, [{ fest: yMin - 34 }, { fest: yMin - 27 }]);
      const listen = [[], []]; entlang(30, 45, 300, (x, y, z, d) => { const m = 28 + r() * 45; if (frei(x, z, m * 0.75 + 16)) { const h = m * (1.1 + r() * 0.9); listen[r() < 0.5 ? 0 : 1].push(matrix(x, yMin - 40 + h * 0.42, z, r() * 6, [m, h, m])); } });
      listen.forEach((l, i) => viele(fels('#e8eaf2', '#6f6570', '#4d4450', 50 + i * 9), l)); schwaden(46, '#ffd9bd', 0.8, 34, [-24, 26]);
      const s = new T.Mesh(new T.CircleGeometry(26, 32), new T.MeshBasicMaterial({ color: '#fff1cf', fog: false, toneMapped: false, depthWrite: false })), h = hoefe([[0, 0, 0, '#ffb765']], 420); welt.add(s, h); lebendig.push((uhr, z, kam) => { s.position.set(kam.x - 360, kam.y + 62, kam.z - 480); s.lookAt(kam); h.position.copy(s.position); });
    }

    // ---------- Gruselbahn: Moor, tote Bäume, Friedhöfe, Schloss, Mond, Fledermäuse ----------
    function spuk() {
      meer(['#0a1716', '#38665d'], 0, [{}, {}]); const tief = -16;
      const baum = saat => { const st = new Bau(), q = zufall(saat), ast = (a, ri, l, d, n) => { const e = [0, 1, 2].map(k => a[k] + ri[k] * l); st.strebe('#1b1a1c', d, a, e); if (n) for (let k = 0; k < (n > 2 ? 3 : 2); k++) { const v = [ri[0] + (q() - 0.5) * 1.5, ri[1] * 0.75 + (q() - 0.25) * 0.7, ri[2] + (q() - 0.5) * 1.5], g = Math.hypot(...v); ast(e, v.map(x => x / g), l * (0.62 + q() * 0.2), d * 0.6, n - 1); } }; ast([0, -9, 0], [(q() - 0.5) * 0.3, 1, (q() - 0.5) * 0.3], 11, 0.75, 4); return st.fertig(); };
      const L = [[], [], []], huegel = [], graeber = [], schloesser = [], lichter = [];
      entlang(15, 25, 90, (x, y, z) => { if (frei(x, z, 25)) L[(r() * 3) | 0].push(matrix(x, y + tief - 4 + r() * 6, z, r() * 6, 1.2 + r() * 1.3)); });
      entlang(38, 34, 150, (x, y, z) => { const m = 13 + r() * 24; if (frei(x, z, m + 10)) { huegel.push(matrix(x, y + tief - 8, z, r() * 6, [m, m * (0.7 + r() * 1.5), m])); } });
      entlang(24, 15, 34, (x, y, z) => { if (!frei(x, z, 13)) return; for (let k = 0; k < 3; k++) graeber.push(matrix(x + (r() - 0.5) * 9, y - 6.6, z + (r() - 0.5) * 9, r() * 6, 1.4)); huegel.push(matrix(x, y - 11, z, r() * 6, [9, 11, 9])); lichter.push([x, y - 2.5, z, r() < 0.5 ? '#57ff9a' : '#ff8a2c']); });
      [21, 22, 23].forEach((q, i) => viele(baum(q), L[i])); viele(fels('#25302d', '#1b2422', '#121817', 8), huegel);
      const gr = new Bau(); gr.kasten('#4b5254', 1.2, 1.9, 0.28, [0, 0.95, 0], [0.06, 0, 0.1]).kasten('#3e4547', 0.2, 1.4, 0.2, [1.8, 0.7, 0.6]).kasten('#3e4547', 0.9, 0.2, 0.2, [1.8, 1, 0.6]); viele(gr.fertig(), graeber);
      for (let i = 0; i < lichter.length; i += 16) anmelden(hoefe(lichter.slice(i, i + 16), 11));
      // Schloss: Türme mit spitzen Dächern und erleuchteten Fenstern
      const sl = new Bau(), q = zufall(6), turm = (x, z, rr, h) => { sl.rohr('#23282e', rr, rr * 1.12, h, [x, h / 2 - 12, z], null, 9).rohr('#1a1e23', rr * 1.25, rr * 1.25, 1.6, [x, h - 12, z], null, 9).form('#141620', new T.ConeGeometry(rr * 1.45, rr * 3.4, 9), [x, h - 11.2 + rr * 1.7, z]); for (let k = 0; k < 7; k++) { const a = q() * 6.28; sl.licht(q() < 0.85 ? '#ffb347' : '#7dffb0', 0.7, 1.7, 0.7, [x + Math.cos(a) * rr, h * (0.35 + q() * 0.5) - 6, z + Math.sin(a) * rr], [0, -a, 0]); } };
      sl.kasten('#1e2328', 30, 24, 18, [0, 0, 0]); [[-16, -9, 4.2, 40], [16, -9, 4.2, 36], [-16, 9, 3.6, 33], [16, 9, 4.6, 48], [0, 0, 5.4, 60], [7, -11, 2.4, 45]].forEach(t => turm(...t)); for (let k = 0; k < 9; k++) sl.licht('#ffb347', 1.1, 2.4, 18.3, [-12 + k * 3, 4 + (k % 3) * 2.4, 0]);
      let letzte = -500; entlang(60, 60, 105, (x, y, z) => { if (schloesser.length < 7 && frei(x, z, 44)) { const p = new T.Vector3(x, 0, z); if (schloesser.every(m => kugelV.setFromMatrixPosition(m).setY(0).distanceTo(p) > 380)) { schloesser.push(matrix(x, y + 2, z, r() * 6)); huegel.push(0); } } });
      viele(sl.fertig(), schloesser); viele(fels('#25302d', '#1b2422', '#121817', 14), schloesser.map(m => { kugelV.setFromMatrixPosition(m); return matrix(kugelV.x, kugelV.y - 36, kugelV.z, 0, [44, 60, 44]); }));
      schwaden(60, '#5f938a', 0.3, 30, [-15, 6]);
      // Mond
      const n = rauschen(128, 3, 5), mond = new T.Mesh(new T.CircleGeometry(56, 40), new T.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, map: leinwand(256, 256, (c, qq) => { const d = c.createImageData(qq, qq); for (let y = 0; y < qq; y++) for (let x = 0; x < qq; x++) { const v = n[(y >> 1) * 128 + (x >> 1)], l = 150 + 110 * Math.min(1, Math.max(0, (v - 0.3) * 2.2)), i = 4 * (y * qq + x); d.data[i] = l * 0.93; d.data[i + 1] = l; d.data[i + 2] = l * 0.95; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }) })), hof2 = hoefe([[0, 0, 0, '#8fd8c8']], 330); welt.add(mond, hof2);
      lebendig.push((uhr, z, kam) => { mond.position.set(kam.x + 210, kam.y + 190, kam.z - 540); mond.lookAt(kam); hof2.position.copy(mond.position); });
      // Fledermäuse
      const fl = new T.BufferGeometry(); fl.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.4, 1.7, 0.1, -0.1, 0.5, 0, 0.5, 0, 0, -0.4, -0.5, 0, 0.5, -1.7, 0.1, -0.1, 1.7, 0.1, -0.1, 1.3, 0, 0.6, 0.5, 0, 0.5, -1.7, 0.1, -0.1, -0.5, 0, 0.5, -1.3, 0, 0.6, 0, 0, -0.5, 0.2, 0, 0.6, -0.2, 0, 0.6], 3)); fl.computeVertexNormals();
      const fm = new T.InstancedMesh(fl, new T.MeshBasicMaterial({ color: '#050608', side: T.DoubleSide }), 48); welt.add(fm);
      lebendig.push(w.Welten.schwarm(b, fm, { gruppen: 8, je: 6, abstand: 44, seite: [2, 14], hoch: [8, 12], radius: [9, 9], tempo: 9, lang: 4, wippen: 1.2, neigung: 0.25, form: (i, uhr) => [0.45 + 0.75 * Math.abs(Math.sin(uhr * 9 + i)), 1, 1.1] }));
    }

    // ---------- Neonstadt: Hochhäuser, Leuchtreklamen, Verkehrsströme ----------
    function stadt() {
      meer(['#0b0620', '#4a1c70'], 0, [{}, {}]);
      const fenster = (saat, warm) => { const q = zufall(saat); return leinwand(128, 256, (c, bb, hh) => { c.fillStyle = '#0a0c18'; c.fillRect(0, 0, bb, hh); for (let y = 4; y < hh; y += 8) { const reihe = q() < 0.12; for (let x = 4; x < bb - 4; x += 8) { const z = q(); if (z > 0.52 && !reihe) continue; c.fillStyle = reihe ? '#6fdcff' : z < 0.05 ? '#ff4fb0' : z < 0.28 ? warm : '#3b4a78'; c.fillRect(x, y, 5, 4); } } }); };
      const listen = [[], [], []], farben = [[], [], []], kanten = [], schilder = [[], [], []], dach = [];
      const setze = (x, y, z, nahe) => { const m = 11 + r() * 13; if (!frei(x, z, m * 0.75 + 13)) return; const h = 90 + r() * 90 + (nahe ? 0 : 50), unten = y - 85, a = Math.round(r() * 3) * 0.4, k = (r() * 3) | 0; listen[k].push(matrix(x, unten + h / 2, z, a, [m, h, m * (0.7 + r() * 0.5)])); farben[k].push(new T.Color().setHSL(0.55 + r() * 0.35, 0.35, 0.72 + r() * 0.2)); if (r() < 0.55) kanten.push(matrix(x, unten + h, z, a, [m, 1, m])); if (r() < 0.5) dach.push([x, unten + h + 7, z, r() < 0.5 ? '#ff3040' : '#19e3ff']); if (nahe && r() < 0.6) schilder[(r() * 3) | 0].push(matrix(x, y + 4 + r() * 16, z, a, [m, m, m])); };
      entlang(21, 24, 52, (x, y, z) => setze(x, y, z, true)); entlang(26, 60, 190, (x, y, z) => setze(x, y, z, false));
      const wuerfel = new T.BoxGeometry(1, 1, 1);
      listen.forEach((l, i) => { const stoff = new T.MeshBasicMaterial({ map: fenster(40 + i, ['#ffcf7a', '#8fe9ff', '#ffa25e'][i]) }); viele({ k: wuerfel, l: null }, l, stoff, farben[i]); });
      const kr = new Bau(); [-0.5, 0.5].forEach((e, i) => { kr.licht(i ? '#19e3ff' : '#ff2fa8', 1.02, 0.5, 0.03, [0, 0, e]).licht(i ? '#19e3ff' : '#ff2fa8', 0.03, 0.5, 1.02, [e, 0, 0]); }); viele(kr.fertig(), kanten);
      const mast2 = new Bau().rohr('#20243a', 0.12, 0.3, 14, [0, 0, 0], null, 5).fertig(); viele(mast2, dach.map(q => matrix(q[0], q[1] - 7, q[2]))); for (let i = 0; i < dach.length; i += 20) anmelden(hoefe(dach.slice(i, i + 20), 9));
      // Reklame nur aus Formen, ohne Schrift und Marken
      const sch = (f1, f2, art) => { const st = new Bau(); [0, 1, 2, 3].forEach(s => { const a = s * Math.PI / 2, P = (x, y, t) => [Math.cos(a) * x + Math.sin(a) * t, y, -Math.sin(a) * x + Math.cos(a) * t], L = (f, bb, hh, x, y) => st.licht(f, bb, hh, 0.02, P(x, y, 0.515), [0, a, 0]); if (s % 2) return; if (art === 0) { [-0.3, 0.3].forEach(x => L(f1, 0.03, 0.9, x, 0)); [-0.45, 0.45].forEach(y => L(f1, 0.63, 0.03, 0, y)); [-0.2, 0, 0.2].forEach((y, i) => L(f2, 0.42 - i * 0.12, 0.09, 0, y)); } else if (art === 1) { st.leucht(f1, new T.TorusGeometry(0.3, 0.025, 6, 28), P(0, 0, 0.52), [0, a, 0]); st.leucht(f2, new T.CircleGeometry(0.19, 3), P(0, 0, 0.52), [0, a, 0.52]); } else for (let i = 0; i < 6; i++) L(i % 2 ? f1 : f2, 0.1, 0.25 + 0.55 * Math.abs(Math.sin(i * 1.7)), -0.35 + i * 0.14, 0); }); return st.fertig(); };
      [['#ff2fa8', '#19e3ff', 0], ['#19e3ff', '#ffd23c', 1], ['#a45bff', '#37ffb0', 2]].forEach((q, i) => viele(sch(...q), schilder[i]));
      // Verkehr: Lichterketten, die neben der Bahn herfliegen
      const N = 90, vm = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.35, 4), new T.MeshBasicMaterial({ toneMapped: false }), N); vm.frustumCulled = false; welt.add(vm);
      const vd = Array.from({ length: N }, (_, i) => { const s = i % 2 ? 1 : -1; vm.setColorAt(i, new T.Color(s > 0 ? '#ff4a3a' : '#fff2cf')); return { s: r() * 520, v: (18 + r() * 14) * s, x: s * (17 + (i % 3) * 3.5), y: -9 - (i % 3) * 5 }; }), vf = S.neuerRahmen();
      lebendig.push((uhr, z) => { const s0 = z ? z.s : 200; vd.forEach((e, i) => { let q = (e.s + uhr * e.v * 1.6 - s0) % 520; if (q < 0) q += 520; const s = s0 - 60 + q; if (s < 1 || s > b.laenge - 2) o3.position.set(0, -999, 0); else { S.rahmen(b, s, vf); o3.position.set(vf.p[0] + vf.r[0] * e.x, vf.p[1] + e.y, vf.p[2] + vf.r[2] * e.x); o3.rotation.set(0, Math.atan2(vf.t[0], vf.t[2]), 0); } o3.scale.setScalar(1); o3.updateMatrix(); vm.setMatrixAt(i, o3.matrix); }); vm.instanceMatrix.needsUpdate = true; });
      schwaden(30, '#7a3a9c', 0.25, 34, [-34, -8]);
    }

        zonenBild();
    // ---------- Wind und Förderbänder ----------
    function zonenBild() {
      const pfeile = (farbe, quer) => leinwand(128, 128, (c, q) => { c.clearRect(0, 0, q, q); c.fillStyle = farbe; [0, 64].forEach(y => { c.beginPath(); c.moveTo(14, y + 46); c.lineTo(64, y + 8); c.lineTo(114, y + 46); c.lineTo(114, y + 58); c.lineTo(64, y + 20); c.lineTo(14, y + 58); c.fill(); }); }, true);
      b.zonen.forEach(q => {
        const wind = q.art === 'wind', t = pfeile(wind ? W.wind || '#ffffff' : q.kraft > 0 ? '#38ff9a' : '#ff4a3a'), stoff = new T.MeshBasicMaterial({ map: t, transparent: true, opacity: wind ? 0.3 : 0.75, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
        for (let s = q.s; s < q.s + q.l - 3.9; s += 4) { const h = b.breite[Math.round((s + 2) * 2)] / 2, von = wind ? -1 : q.von, bis = wind ? 1 : q.bis, bb = (bis - von) * h - 0.5, geo = new T.PlaneGeometry(wind ? 3.9 : bb, wind ? bb : 3.9); const uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (wind ? 1 : Math.round(bb / 4)), uv.getY(i) * (wind ? Math.round(bb / 4) : 1)); geo.rotateX(-Math.PI / 2); if (wind) geo.rotateY(-Math.sign(q.kraft) * Math.PI / 2); else if (q.kraft < 0) geo.rotateY(Math.PI); const m = new T.Mesh(geo, stoff); aufBahn(m, s + 2, (von + bis) / 2 * h, 0.06); anmelden(m); }
        lebendig.push(uhr => { t.offset.y = -(uhr * (wind ? 1.6 : 1.1) % 1); });
        if (wind) {                                  // Windstreifen in der Luft
          const N = 26, im = new T.InstancedMesh(new T.BoxGeometry(3.4, 0.035, 0.035), new T.MeshBasicMaterial({ color: W.wind || '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), N), e = Array.from({ length: N }, () => [r() * q.l, r() * 26, 0.6 + r() * 4, 0.7 + r() * 0.6]); im.frustumCulled = false; welt.add(im); sicht.push({ m: im, p: new T.Vector3(...S.ort(b, q.s + q.l / 2, 0, 1)), r: 30 });
          lebendig.push(uhr => { if (!im.visible) return; e.forEach((k, i) => { aufBahn(o3, q.s + k[0], ((k[1] + uhr * 22 * k[3]) % 26 - 13) * Math.sign(q.kraft), k[2]); o3.scale.setScalar(1); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); im.instanceMatrix.needsUpdate = true; });
        }
      });
    }
    // Bauwerke über der Bahn, nur wo nichts anderes im Weg ist
    function ueberbau(schritt, modell, stoff, ab) {
      const l = []; for (let s = ab || 70; s < b.laenge - 60; s += schritt) for (let v = 0; v < 24; v += 6) { const q = s + v, i = Math.round(q * 2); let gut = b.u[3 * i + 1] > 0.93 && !hindernisNah(q) && !b.punkte.some(p => Math.abs(p.s - q) < 9) && !b.absprung.some(p => Math.abs(p.s - q) < 26) && !b.zonen.some(p => q > p.s - 6 && q < p.s + p.l + 6); for (let j = i - 24; gut && j < i + 24; j++) if (b.loop[j] || b.luecke[j]) gut = false; if (!gut) continue; const p = S.ort(b, q, 0, 0); if (nahAn(p[0], p[2], q, 26)) continue; l.push(matrixBahn(q, 0, 0)); break; }
      viele(modell, l, stoff);
    }
    if (UMGEBUNG[name]) UMGEBUNG[name]({ b, W, welt, r, S, T, lebendig, sicht, anmelden, viele, matrix, matrixBahn, meer, schwaden, fels, frei, nahAn, entlang, ueberbau, hoefe, leinwand, rauschen, zufall, Bau, METALL, RAUH, LICHT, LACK: w.Teile.LACK, gruppe, o3, yMin, amb, sonne, himmel, rahmen });
    else (name === 'wolken' ? berge : name === 'grusel' ? spuk : stadt)();
    let zaehler = 0; const weite = W.sicht;
    return {
      welt: welt, tore: tore, W: W,
      belebe: (uhr, z, kam, vorn) => {
        if (zaehler++ % 5 === 0) for (const q of sicht) q.m.visible = q.p.distanceTo(kam) - q.r < weite;
        for (const f of lebendig) f(uhr, z, kam, vorn);
      },
      weg: () => { umg.dispose(); }
    };
  }
  w.Deko = { bauen: bauen, WELTEN: WELTEN };
})(window);
