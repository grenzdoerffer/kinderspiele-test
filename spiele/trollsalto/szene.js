// TROLLSALTO, Bühne: Baumstumpf als Wurfplatz im Wald, Licht, Kamera, Staub. Alles im Gerät berechnet.
'use strict';
(function () {
  const T = THREE, TS = window.TS, R = TS.Wurf.RAND;
  let s = 5; const z = () => (s = (s * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + z() * (b - a);
  function bild(n, malen) { const c = document.createElement('canvas'); c.width = c.height = n; malen(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  function holz(g, n) {
    const m = n / 2; g.fillStyle = '#b98a55'; g.fillRect(0, 0, n, n);
    const v = g.createRadialGradient(m, m, 0, m, m, m); v.addColorStop(0, '#8d5a30'); v.addColorStop(0.3, '#b27f4a'); v.addColorStop(0.75, '#c79a62'); v.addColorStop(1, '#8a6238'); g.fillStyle = v; g.fillRect(0, 0, n, n);
    const w1 = zw(0, 6), w2 = zw(0, 6), form = (w, r) => r * (1 + 0.035 * Math.sin(2 * w + w1) + 0.02 * Math.sin(5 * w + w2) + 0.006 * Math.sin(17 * w + r * 0.03));
    let r = 5; while (r < m * 1.06) {                                       // Jahresringe
      r += zw(4, 15) * n / 1024; g.strokeStyle = `rgba(${zw(70, 105) | 0},${zw(40, 62) | 0},${zw(18, 32) | 0},${zw(0.25, 0.6)})`; g.lineWidth = zw(0.8, 3.6) * n / 1024; g.beginPath();
      for (let i = 0; i <= 160; i++) { const w = i / 160 * 6.2832, q = form(w, r); g.lineTo(m + 10 + Math.cos(w) * q, m - 14 + Math.sin(w) * q); } g.stroke();
    }
    for (let i = 0; i < 2600; i++) { const w = zw(0, 6.283), q = Math.sqrt(z()) * m, l = zw(5, 34) * n / 1024; g.strokeStyle = z() < 0.5 ? 'rgba(70,38,16,.13)' : 'rgba(255,226,170,.10)'; g.lineWidth = zw(0.6, 2); g.beginPath(); g.moveTo(m + Math.cos(w) * q, m + Math.sin(w) * q); g.lineTo(m + Math.cos(w) * (q + l), m + Math.sin(w) * (q + l)); g.stroke(); }
    for (let i = 0; i < 9; i++) {                                              // Trockenrisse
      const w = i * 0.7 + zw(-0.2, 0.2), a = zw(0.02, 0.45) * m, b = zw(0.6, 1) * m; g.lineCap = 'round';
      for (const [f, d] of [['rgba(38,20,8,.85)', 5], ['rgba(20,9,3,.9)', 2]]) { let k = i * 3.1; g.strokeStyle = f; for (let q = a; q < b; q += 12) { const j = x => w + 0.02 * Math.sin(x * 0.03 + k); g.lineWidth = d * n / 1024 * (0.3 + 0.9 * Math.sin((q - a) / (b - a) * 3.14)); g.beginPath(); g.moveTo(m + Math.cos(j(q)) * q, m + Math.sin(j(q)) * q); g.lineTo(m + Math.cos(j(q + 12)) * (q + 12), m + Math.sin(j(q + 12)) * (q + 12)); g.stroke(); } }
    }
  }
  function boden(g, n) {
    g.fillStyle = '#2b3216'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { const f = z(); g.fillStyle = f < 0.55 ? `rgba(${zw(40, 85) | 0},${zw(58, 100) | 0},${zw(16, 34) | 0},.5)` : f < 0.8 ? `rgba(${zw(60, 110) | 0},${zw(40, 66) | 0},${zw(16, 30) | 0},.5)` : 'rgba(12,14,6,.45)'; g.beginPath(); g.ellipse(z() * n, z() * n, zw(2, 13), zw(1, 5), zw(0, 3.1), 0, 7); g.fill(); }
  }
  function rauh(x, y, zz) { return Math.sin(x * 3.1 + zz * 1.7) * 0.5 + Math.sin(x * 7.3 - zz * 5.1 + y * 4) * 0.3 + Math.sin(x * 15.7 + zz * 13.3 + y * 9) * 0.2; }
  function bauen(leinwand) {
    const m = new T.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' }); m.toneMapping = T.ACESFilmicToneMapping; m.toneMappingExposure = 1.12; m.shadowMap.enabled = true; m.shadowMap.type = T.PCFSoftShadowMap;
    const w = new T.Scene(); w.background = new T.Color('#141c10'); w.fog = new T.Fog('#1a2414', 11, 25);
    w.add(new T.HemisphereLight('#cfe3ff', '#7a6238', 1.6));
    const sonne = new T.DirectionalLight('#ffdca8', 3.6); sonne.position.set(-4.5, 9, 4.5); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); const k = sonne.shadow.camera; k.left = k.bottom = -6.2; k.right = k.top = 6.2; k.near = 1; k.far = 22; sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.02; sonne.shadow.radius = 3; w.add(sonne);
    const kante = new T.DirectionalLight('#8fb4ff', 1.1); kante.position.set(5, 4, -7); w.add(kante);
    // Schnittfläche
    const platte = new T.Mesh(new T.CircleGeometry(R + 0.22, 72), new T.MeshStandardMaterial({ map: bild(1024, holz), roughness: 0.82 })); platte.rotation.x = -Math.PI / 2; platte.receiveShadow = true; w.add(platte);
    // Rindenrand, unregelmäßig hoch
    const nu = 220, nv = 14, pos = [], farbe = [], idx = [], c = new T.Color(), profil = [[0.02, -0.02], [0.03, 0.22], [0.05, 0.42], [0.11, 0.55], [0.22, 0.60], [0.34, 0.56], [0.44, 0.42], [0.50, 0.15], [0.54, -0.25], [0.60, -0.7], [0.70, -1.15], [0.86, -1.6], [1.1, -2.0], [1.5, -2.3]];
    for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) {
      const a = i % nu / nu * 6.2832, x = Math.cos(a), y = Math.sin(a), [dr, h] = profil[j], hoch = 0.86 + 0.14 * Math.sin(a * 3 + 1) + 0.10 * Math.sin(a * 7), furche = Math.pow(Math.abs(Math.sin(a * 31 + 1.5 * Math.sin(a * 5) + h)), 0.5), n = rauh(x * 4, h * 2, y * 4);
      const r = R + 0.03 + dr + (j > 1 ? 0.035 * n : 0) + (j > 5 ? 0.09 * furche - 0.05 : 0), yy = h > 0 ? h * hoch + (j > 1 ? 0.03 * n : 0) : h; pos.push(x * r, yy, y * r);
      const moos = Math.max(0, Math.min(1, (h * hoch - 0.24) * 2.4 + n * 0.5 + 0.35 * Math.sin(a * 4 + 2))); c.set(j < 3 ? '#7a5530' : '#4b3624').multiplyScalar(0.55 + 0.55 * furche + 0.12 * n).lerp(new T.Color(n > 0.1 ? '#66782a' : '#475a1e'), moos); farbe.push(c.r, c.g, c.b);
      if (i < nu && j < nv - 1) { const q = i * nv + j; idx.push(q, q + 1, q + nv, q + nv, q + 1, q + nv + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(farbe, 3)); g.setIndex(idx); g.computeVertexNormals();
    const korn = TS.Figur.korn(); const rinde = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })); rinde.castShadow = rinde.receiveShadow = true; w.add(rinde);
    // Moospolster: viele kleine Halme auf dem Rand
    const halm = new T.ConeGeometry(0.016, 0.13, 4); halm.translate(0, 0.05, 0); const moosN = 3400, moos = new T.InstancedMesh(halm, new T.MeshStandardMaterial({ roughness: 1 }), moosN), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), G = new T.Vector3();
    for (let i = 0; i < moosN; i++) { const a = zw(0, 6.2832), q = zw(0.06, 0.42), hoch = 0.86 + 0.14 * Math.sin(a * 3 + 1) + 0.10 * Math.sin(a * 7), h = (0.58 - Math.pow(Math.abs(q - 0.24) / 0.2, 2.4) * 0.12) * hoch, da = Math.sin(a * 4 + 2) + zw(-0.8, 1.1) > 0 ? zw(0.7, 1.35) : 0.001; P.set(Math.cos(a) * (R + q), h - 0.02, Math.sin(a) * (R + q)); Q.setFromEuler(E.set(zw(-0.6, 0.6), 0, zw(-0.6, 0.6))); G.setScalar(da); moos.setMatrixAt(i, M.compose(P, Q, G)); moos.setColorAt(i, c.setHSL(zw(0.18, 0.26), zw(0.45, 0.65), zw(0.14, 0.32))); } moos.receiveShadow = true; w.add(moos);
    // Waldboden, Farne, Steine, Pilze
    const bt = bild(512, boden); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(7, 7); const erde = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: bt, roughness: 1 })); erde.rotation.x = -Math.PI / 2; erde.position.y = -2.2; w.add(erde);
    const wedel = bild(256, (q, n) => { q.clearRect(0, 0, n, n); for (let i = 0; i < 26; i++) { const y = n - 8 - i * 9.2, l = Math.sin((i + 3) / 29 * 3.1) * 88; for (const d of [-1, 1]) { q.fillStyle = `rgb(${zw(50, 82) | 0},${zw(98, 138) | 0},${zw(26, 46) | 0})`; q.beginPath(); q.moveTo(n / 2, y); q.quadraticCurveTo(n / 2 + d * l * 0.6, y - 15, n / 2 + d * l, y - 13); q.quadraticCurveTo(n / 2 + d * l * 0.5, y + 4, n / 2, y + 5); q.fill(); } } q.strokeStyle = '#4c5a20'; q.lineWidth = 3; q.beginPath(); q.moveTo(n / 2, n); q.lineTo(n / 2, 12); q.stroke(); });
    const blatt = new T.PlaneGeometry(1.1, 2.3, 1, 6), bp = blatt.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) + 1.15; bp.setY(i, y * (1 - y * 0.1)); bp.setZ(i, y * y * 0.2); } blatt.computeVertexNormals();
    const farnN = 260, farn = new T.InstancedMesh(blatt, new T.MeshStandardMaterial({ map: wedel, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9 }), farnN);
    for (let i = 0, f = null; i < farnN; i++) { if (i % 9 === 0) { const a = zw(0, 6.2832), d = zw(R + 2.0, 10.5); f = [Math.cos(a) * d, Math.sin(a) * d, zw(0.75, 1.35)]; } E.set(zw(0.5, 0.95), i % 9 / 9 * 6.28 + zw(-0.2, 0.2), 0, 'YXZ'); Q.setFromEuler(E); P.set(f[0], -2.25, f[1]); G.setScalar(f[2] * zw(0.8, 1.1)); farn.setMatrixAt(i, M.compose(P, Q, G)); farn.setColorAt(i, c.setHSL(0.24, 0.2, zw(0.45, 0.85))); } E.order = 'XYZ'; w.add(farn);
    const stein = new T.IcosahedronGeometry(1, 3), sp = stein.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), q = sp.getZ(i), f = 1 + 0.12 * rauh(x * 1.6, y, q * 1.6); sp.setXYZ(i, x * f, y * f * 0.7, q * f); } { const q = new T.Vector3(), no = stein.attributes.normal; for (let i = 0; i < sp.count; i++) { q.set(sp.getX(i), sp.getY(i) * 2, sp.getZ(i)).normalize(); no.setXYZ(i, q.x + 0.25 * rauh(q.x * 3, q.y * 3, q.z * 3), q.y, q.z + 0.25 * rauh(q.z * 3, q.x * 3, q.y * 3)); } }
    const steine = new T.InstancedMesh(stein, new T.MeshStandardMaterial({ roughness: 0.95, map: bt }), 34); for (let i = 0; i < 34; i++) { const a = zw(0, 6.28), d = zw(R + 1.7, 11); P.set(Math.cos(a) * d, -2.15, Math.sin(a) * d); Q.setFromEuler(E.set(0, zw(0, 6), 0)); G.setScalar(zw(0.2, 0.8)); steine.setMatrixAt(i, M.compose(P, Q, G)); steine.setColorAt(i, c.setHSL(0.13, zw(0.05, 0.2), zw(0.75, 1))); } w.add(steine);
    const hutF = new T.LatheGeometry([[0, 0.30], [0.12, 0.28], [0.22, 0.2], [0.28, 0.08], [0.27, 0.03], [0.1, 0.05], [0.05, 0.04]].map(p => new T.Vector2(p[0], p[1])), 28), stielF = new T.CylinderGeometry(0.045, 0.065, 0.3, 12);
    const huete = new T.InstancedMesh(hutF, new T.MeshStandardMaterial({ roughness: 0.4, side: T.DoubleSide }), 18), stiele = new T.InstancedMesh(stielF, new T.MeshStandardMaterial({ color: '#d9ccb0', roughness: 0.8 }), 18);
    for (let i = 0; i < 18; i++) { const gr = i / 3 | 0, a = [2.5, 0.35, 3.9, 5.6, 1.2, 4.7][gr] + zw(-0.11, 0.11), d = R + zw(0.18, 0.4), gz = zw(0.55, 1.2); G.setScalar(gz); Q.setFromEuler(E.set(zw(-0.2, 0.2), 0, zw(-0.2, 0.2))); P.set(Math.cos(a) * d, 0.52 + 0.27 * gz, Math.sin(a) * d); huete.setMatrixAt(i, M.compose(P, Q, G)); huete.setColorAt(i, c.set(gr % 2 ? '#b5722a' : '#9c2c14').multiplyScalar(zw(0.8, 1.1))); P.y = 0.52 + 0.14 * gz; stiele.setMatrixAt(i, M.compose(P, Q, G)); } huete.castShadow = true; w.add(huete, stiele);
    // dunkle Stämme im Hintergrund
    const st = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.8, 16, 12), new T.MeshStandardMaterial({ color: '#33281a', roughness: 1 }), 26); for (let i = 0; i < 26; i++) { const a = zw(3.0, 6.5), d = zw(10, 19); P.set(Math.cos(a) * d, 5, Math.sin(a) * d); G.set(zw(0.6, 1.5), 1, zw(0.6, 1.5)); Q.setFromEuler(E.set(zw(-0.05, 0.05), 0, zw(-0.05, 0.05))); st.setMatrixAt(i, M.compose(P, Q, G)); } w.add(st);
    // Staub
    const wolke = bild(64, q => { const v = q.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,236,200,.75)'); v.addColorStop(1, 'rgba(255,236,200,0)'); q.fillStyle = v; q.fillRect(0, 0, 64, 64); });
    const staub = Array.from({ length: 36 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: wolke, transparent: true, depthWrite: false, opacity: 0 })); p.visible = false; w.add(p); return p; }); let sn = 0;
    const kamera = new T.PerspectiveCamera(34, 1, 0.1, 60), blick = new T.Vector3(0, 0.3, 0), ort = new T.Vector3(0, 9, 9.6), zielB = blick.clone(), zielO = ort.clone(); let breit = 1;
    const B = {
      maler: m, welt: w, kamera, leiten: 0,
      groesse(b, h, dpr) { m.setPixelRatio(dpr); m.setSize(b, h, false); kamera.aspect = breit = b / h; kamera.fov = breit > 1.2 ? 36 : breit > 0.9 ? 42 : 52; kamera.updateProjectionMatrix(); },
      ganz(seite) { const x = seite && breit > 1 ? 2.0 : 0; zielB.set(x, seite && breit <= 1 ? -1.6 : breit > 1 ? 0.55 : 0.4, 0.35); zielO.set(x, 8.4, breit > 1 ? 10.2 : 10.6); },
      nah(p, q, hoch) { const x = (p[0] + q[0]) / 2, zz = (p[2] + q[2]) / 2, ab = Math.hypot(p[0] - q[0], p[2] - q[2]), d = Math.max(hoch ? 7.0 : 5.6, 3.9 + ab * 1.15) * (breit > 1 ? 1 : 1.32); zielB.set(x, hoch ? 0.95 : 0.35, zz - 0.1); zielO.set(x * 0.8, d * 0.88, zz + d * 0.95); },
      sprung() { ort.copy(zielO); blick.copy(zielB); },
      puff(x, zz, st) { for (let i = 0; i < 5; i++) { const p = staub[sn++ % staub.length], a = Math.random() * 6.28; p.visible = true; p.position.set(x + Math.cos(a) * 0.4, 0.08, zz + Math.sin(a) * 0.4); p.userData = { a, t: 0, v: 0.6 + Math.random() * st, st }; } },
      male(dt) {
        const f = 1 - Math.exp(-dt * 3.2); ort.lerp(zielO, f); blick.lerp(zielB, f); kamera.position.copy(ort); kamera.lookAt(blick);
        for (const p of staub) if (p.visible) { const u = p.userData; u.t += dt; if (u.t > 0.9) { p.visible = false; continue; } const e = Math.exp(-u.t * 3); p.position.x += Math.cos(u.a) * u.v * e * dt * 2; p.position.z += Math.sin(u.a) * u.v * e * dt * 2; p.position.y += 0.35 * dt; p.scale.setScalar(0.35 + u.t * 1.1); p.material.opacity = 0.34 * (1 - u.t / 0.9) * Math.min(1, 0.4 + u.st); }
        m.render(w, kamera);
      },
      aufBild(p, y) { const v = new T.Vector3(p[0], p[1] + y, p[2]).project(kamera); return [(v.x + 1) / 2, (1 - v.y) / 2]; }
    };
    return B;
  }
  TS.Szene = { bauen };
})();
