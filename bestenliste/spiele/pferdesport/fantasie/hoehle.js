// Die Kristallhöhle: Decke, Tropfsteine, leuchtende Kristalle und Pilze. Alles aus Formeln, keine Bilder nötig.
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, { klemm, misch, sanft, r2 } = B.rechnen, v3 = (x, y, z) => new T.Vector3(x, y, z), WEIT = 400;
  const TON = [[.06, .42, 1.0], [.42, .14, 1.0], [1.0, .12, .46], [.04, .85, .52], [1.0, .42, .07]];
  // Fester Würfel: Die Höhle sieht jedes Mal gleich aus
  let saat = 1; const rnd = () => (saat = saat * 16807 % 2147483647) / 2147483647, um = (a, b) => a + (b - a) * rnd();
  // ---------- Plan: wo steht was ----------
  let plan = null;
  function planen() {
    if (plan) return plan; saat = 90210; const L = B.L, k = [], s = [], p = [], T0 = L.TORE[0], weg = (l, x, z, r) => l.some(o => Math.hypot(o.x - x, o.z - z) < r + (o.r || 0));
    const F = L.frei = w.HoehlenSpiele.frei(), gut = (x, z, wegab) => B.wegWeite(x, z) > wegab && !F.some(q => (!q.strahl || wegab > 5.2) && Math.hypot(q.x - x, q.z - z) < q.r + wegab - 3.6) && Math.hypot(x - T0.x, z - T0.z) > 24 && !L.KRISTALLE.some(q => Math.hypot(q[0] - x, q[1] - z) < 5);
    const neu = L.punkte.pop(); // der Weg zum Küstentor kam später dazu: erst wie bisher verteilen, dann freiräumen
    k.push({ x: L.SEE.x, z: L.SEE.z, y: B.hoehe(L.SEE.x, L.SEE.z), h: 15, r: 6, ton: 0, n: 15, ton2: 1 });
    for (let i = 0, v = 0; i < 40 && v < 6000; v++) { const a = um(0, 6.283), d = i < 13 ? um(118, 137) : Math.sqrt(rnd()) * 128, x = Math.cos(a) * d, z = Math.sin(a) * d, y = B.hoehe(x, z), h = i < 13 ? um(8, 14) : i < 20 ? um(5, 8) : um(1.6, 3.6); if (y < .5 || !gut(x, z, 4 + h * .42) || weg(k, x, z, 5 + h * .8)) continue; const ton = Math.floor(rnd() * 5); k.push({ x, z, y, h, r: h * .34, ton, ton2: (ton + (rnd() < .5 ? 0 : 1)) % 5, n: Math.round(5 + h * .7), innen: i < 13 }); i++; }
    for (let i = 0, v = 0; i < 15 && v < 3000; v++) { const a = um(0, 6.283), d = um(58, 126), x = Math.cos(a) * d, z = Math.sin(a) * d, y = B.hoehe(x, z), r = um(1.3, 2.4); if (y < .6 || !gut(x, z, 6.5) || weg(k, x, z, 5) || weg(s, x, z, 13)) continue; s.push({ x, z, y, r }); i++; }
    for (let i = 0, v = 0; i < 34 && v < 5000; v++) { const x = um(-130, 130), z = um(-130, 130), y = B.hoehe(x, z), e = i < 9 ? um(3.2, 6) : um(.35, 1.3); if (Math.hypot(x, z) > 134 || y < .45 || (i > 18 && y > 3.2 && v < 3500) || !gut(x, z, 3.4 + e * .5) || weg(k, x, z, 2 + e) || weg(s, x, z, 2.5 + e) || weg(p, x, z, 4 + e)) continue; p.push({ x, z, y, h: e, ton: i % 3, r: e * .2 }); i++; }
    L.punkte.push(neu); const T1 = L.TORE[1], platz = l => l.filter(o => Math.hypot(o.x - T1.x, o.z - T1.z) > 17 + o.r && !neu.some(q => Math.hypot(o.x - q.x, o.z - (q.z === undefined ? q.y : q.z)) < 4.5 + o.r));
    return plan = { k: platz(k), s: platz(s), p: platz(p) };
  }
  // ---------- Farbiges Licht der Kristalle: einmal gerechnet, dann nur noch nachgesehen ----------
  let feld = null; const FN = 200;
  function lichtfeld() {
    if (feld) return feld; const P = planen(), d = new Float32Array(FN * FN * 4), q = [];
    P.k.forEach(o => { const a = TON[o.ton], b = TON[o.ton2]; q.push([o.x, o.z, a.map((v, i) => (v + b[i]) / 2), .35 + o.h * .16, 2.2 + o.h * .75]); }); P.p.forEach(o => q.push([o.x, o.z, [[.15, .85, .75], [1, .55, .25], [.65, .4, 1]][o.ton], .3 + o.h * .15, 1.6 + o.h * .9]));
    q.push(...w.HoehlenSpiele.lichter());
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) { const x = (i + .5) / FN * WEIT - WEIT / 2, z = (j + .5) / FN * WEIT - WEIT / 2, k = (j * FN + i) * 4; for (const o of q) { const e = ((o[0] - x) ** 2 + (o[1] - z) ** 2) / (o[4] * o[4]); if (e > 60) continue; const f = o[3] / ((1 + e) * (1 + e * .35)); d[k] += o[2][0] * f; d[k + 1] += o[2][1] * f; d[k + 2] += o[2][2] * f; } }
    const h = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) h[i] = T.DataUtils.toHalfFloat(d[i]);
    const t = new T.DataTexture(h, FN, FN, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    return feld = { t, bei(x, z, f) { const i = klemm(Math.floor((x / WEIT + .5) * FN), 0, FN - 1), j = klemm(Math.floor((z / WEIT + .5) * FN), 0, FN - 1), k = (j * FN + i) * 4; return f.setRGB(d[k], d[k + 1], d[k + 2]); } };
  }
  // Rechenzeilen für raue Flächen: Licht kommt aus der Richtung, in der das Feld heller wird
  const KOPF = 'uniform sampler2D tGl;\n', GLUT = `{vec2 gu=vP.xz/${WEIT}.+.5;vec3 g0=texture2D(tGl,gu).rgb;vec3 lu=vec3(.4);float gx=dot(texture2D(tGl,gu+vec2(.009,0.)).rgb-texture2D(tGl,gu-vec2(.009,0.)).rgb,lu),gz=dot(texture2D(tGl,gu+vec2(0.,.009)).rgb-texture2D(tGl,gu-vec2(0.,.009)).rgb,lu);
    vec3 ri=normalize(vec3(gx,.25*length(g0)*(vP.y>16.?-1.:1.)+.02,gz)),wn=inverseTransformDirection(normal,viewMatrix);totalEmissiveRadiance+=diffuseColor.rgb*g0*(.45+1.1*max(dot(wn,ri),0.))*mix(2.6,.8,smoothstep(7.,34.,vP.y));}`;

  // ---------- Formen ----------
  function sammler() {
    const p = [], n = [], c = [], a = [], A = v3(), C = v3();
    return { dreieck(q0, q1, q2, f, t0, t1, t2) { A.subVectors(q1, q0); C.subVectors(q2, q0); A.cross(C).normalize(); for (const q of [q0, q1, q2]) { p.push(q.x, q.y, q.z); n.push(A.x, A.y, A.z); c.push(...f); } a.push(t0, t1, t2); }, geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(a, 1)); return g; } };
  }
  // Ein Kristall: sechs ungleiche Seiten, schräg angeschliffene Spitze
  function prisma(S, fuss, ri, l, r, f) {
    const q = new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), ri), P = (x, y, z) => v3(x, y, z).applyQuaternion(q).add(fuss), un = [], ob = [], dr = rnd() * 6; const kn = .74 + rnd() * .1, sp = P(um(-.25, .25) * r, l, um(-.25, .25) * r);
    for (let i = 0; i < 6; i++) { const a = dr + i / 6 * 6.283 + um(-.16, .16), e = r * um(.86, 1.12); un.push(P(Math.cos(a) * e * .82, 0, Math.sin(a) * e * .82)); ob.push(P(Math.cos(a) * e, l * (kn + um(-.05, .05)), Math.sin(a) * e)); }
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; S.dreieck(un[i], ob[i], un[j], f, 0, .8, 0); S.dreieck(un[j], ob[i], ob[j], f, 0, .8, .8); S.dreieck(ob[i], sp, ob[j], f, .8, 1, .8); }
  }
  function gruppe(S, o, hoch) {
    const f = [TON[o.ton], TON[o.ton2]];
    for (let i = 0; i < o.n; i++) { const a = i * 2.4 + rnd(), t = i / o.n, e = i ? (.25 + .75 * Math.sqrt(t)) * o.r : 0, nei = i ? .18 + t * .75 : .06, l = o.h * (i ? misch(.80, .26, t) * um(.75, 1.15) : 1), x = o.x + Math.cos(a) * e, z = o.z + Math.sin(a) * e, y = hoch === undefined ? B.hoehe(x, z) - .5 : hoch + .8; prisma(S, v3(x, y, z), v3(Math.cos(a) * nei, hoch === undefined ? 1 : -1, Math.sin(a) * nei).normalize(), l, l * um(.085, .13), f[rnd() < .68 ? 0 : 1].map(v => v * um(.85, 1.1))); }
  }
  // Tropfstein: unregelmäßige Ringe, dünner werdend
  function zapfen(l, x, y, z, r, h, unten) { const n = 11, m = 14, p = [], ix = [], sx = um(-.06, .06) * h, sz = um(-.06, .06) * h, z0 = rnd() * 90; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const t = j / n, a = i % m / m * 6.283, e = r * (Math.pow(1 - t, 1.35) * .96 + .025) * (1 + .22 * (r2(Math.cos(a) * 1.4 + z0, Math.sin(a) * 1.4 + t * 6) - .5) * 2) * (1 + .13 * Math.sin(t * h * 2.2 + z0)); p.push(x + Math.cos(a) * e + sx * t * t, y + (unten ? 1 : -1) * t * h, z + Math.sin(a) * e + sz * t * t); if (j < n && i < m) { const k = j * (m + 1) + i; unten ? ix.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2) : ix.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } l.push([p, ix]); }
  function saeule(l, x, z, r, u, o) { const n = 20, m = 20, p = [], ix = [], z0 = rnd() * 90; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const t = j / n, a = i % m / m * 6.283, e = r * (.72 + 1.5 * Math.pow(Math.abs(t * 2 - 1), 3.2)) * (1 + .34 * (r2(Math.cos(a) * 1.7 + z0, Math.sin(a) * 1.7 + t * 5) - .5) * 2 + .05 * Math.sin(a * 7 + z0)); p.push(x + Math.cos(a) * e + Math.sin(t * 4 + z0) * .5, misch(u, o, t), z + Math.sin(a) * e + Math.cos(t * 3 + z0) * .5); if (j < n && i < m) { const k = j * (m + 1) + i; ix.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); } } l.push([p, ix]); }
  const eines = l => { const p = [], ix = []; for (const [a, b] of l) { const k = p.length / 3; for (const v of a) p.push(v); for (const v of b) ix.push(v + k); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  // Pilz: Stiel, Hut und Lamellen; aP sagt, was leuchtet
  function pilzGeo(flach) {
    const p = [], ix = [], ap = [], m = 22, ringe = [[.13, 0, 0], [.085, .12, 0], [.07, .4, 0], [.065, .66, 0], [.07, .72, 0], [.10, .72, 2], [.30, .69, 2], [.47, .645, 2], [.50, .64, 1], [.49, .68, 1], [.42, .78, 1], [.30, .87, 1], [.15, .93, 1], [.001, .95, 1]].map(([r, y, k]) => [flach || y < .6 ? r : r * .74, flach || k !== 1 ? y : .64 + (y - .64) * 1.75, k]);
    ringe.forEach(([r, y, k], j) => { for (let i = 0; i <= m; i++) { const a = i % m / m * 6.283, e = r * (k ? 1 + .04 * Math.sin(a * 3 + 1) : 1); p.push(Math.cos(a) * e, y + (k ? .012 * Math.sin(a * 2) : 0), Math.sin(a) * e); ap.push(k); if (i < m && j < ringe.length - 1) { const q = j * (m + 1) + i; ix.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(ap, 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // ---------- Alles in die Szene ----------
  function bau(o) {
    const { szene, stoff, hindernis, schein, UZ, R, ZR, L } = o, P = planen(), netz = (g, m, sch) => { const q = new T.Mesh(g, m); q.castShadow = !!sch; q.receiveShadow = true; szene.add(q); return q; };
    saat = 5150; o.boden.material.dispose(); o.boden.material = stoff('fels', '#7d7391', .16, { beule: 1.1, hoehlenboden: 1 });
    // Decke
    { const n = 150, W = 420, p = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n - .5) * W, z = (j / n - .5) * W; p.push(x, L.decke(x, z), z); if (i < n && j < n) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } netz(eines([[p, ix]]), stoff('fels', '#675d80', .10, { beule: 1.2, seiten: 1 })); }
    // Tropfsteine und Säulen
    const st = []; P.s.forEach(q => { saeule(st, q.x, q.z, q.r, q.y - 1, L.decke(q.x, q.z) + 1); hindernis.push({ x: q.x, z: q.z, r: q.r * 1.25, y: q.y }); });
    for (let i = 0; i < 230; i++) { const a = um(0, 6.283), d = Math.sqrt(rnd()) * 150, x = Math.cos(a) * d, z = Math.sin(a) * d, h = Math.pow(rnd(), 2.2) * 11 + 1.2; if (Math.hypot(x - L.SEE.x, z - L.SEE.z) < 9) continue; const gl = L.frei.find(q => q.bahn && Math.hypot(q.x - x, q.z - z) < 6); if (gl && L.decke(x, z) - h < gl.bahn + 7) continue; zapfen(st, x, L.decke(x, z) + .6, z, .22 + h * .105, Math.min(h, L.decke(x, z) - B.hoehe(x, z) - 8), false); }
    for (let i = 0, v = 0; i < 80 && v < 4000; v++) { const a = um(0, 6.283), d = um(40, 142), x = Math.cos(a) * d, z = Math.sin(a) * d, y = B.hoehe(x, z), h = Math.pow(rnd(), 2) * (d > 110 ? 6.5 : 3.2) + .5; if (y < -1.5 || B.wegWeite(x, z) < 4.5 + h * .3 || L.frei.some(q => (!q.strahl || h > 3) && Math.hypot(q.x - x, q.z - z) < q.r + h * .2) || L.TORE.some(t => Math.hypot(x - t.x, z - t.z) < 20) || P.k.concat(P.s, P.p).some(q => Math.hypot(q.x - x, q.z - z) < 2.6 + q.r)) continue; zapfen(st, x, y - .4, z, .3 + h * .19, h, true); if (h > 1.1) hindernis.push({ x, z, r: .3 + h * .15, y }); i++; }
    netz(eines(st), stoff('fels', '#8b80a0', .22, { beule: .9 }), 1);
    // Kristalle: am Boden, dazu kleine Gruppen an der Decke
    const S = sammler(); P.k.forEach(q => { gruppe(S, q); hindernis.push({ x: q.x, z: q.z, r: q.r * .9 + .3, y: q.y }); if (q.h > 4.5) { const l = schein(new T.Color(...TON[q.ton]), q.h * 2.6); l.position.set(q.x, q.y + q.h * .45, q.z); l.material.opacity = .22; szene.add(l); } });
    for (let i = 0; i < 26; i++) { const a = um(0, 6.283), d = um(12, 125), x = Math.cos(a) * d, z = Math.sin(a) * d, h = um(2, 5.5); gruppe(S, { x, z, h, r: h * .32, n: 7, ton: i % 5, ton2: (i + 1) % 5 }, L.decke(x, z)); }
    const kristallStoff = uA => { const km = new T.MeshStandardMaterial({ vertexColors: true, roughness: .10, metalness: .05, envMapIntensity: 1.5 }); km.onBeforeCompile = s => { s.uniforms.uA = uA; s.uniforms.uT = UZ; s.uniforms.tRa = ZR; s.vertexShader = 'attribute float aT;varying float vT;varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;vP=position;');
      s.fragmentShader = 'varying float vT;varying vec3 vP;uniform float uT,uA;\n' + R + s.fragmentShader.replace('#include <color_fragment>', 'vec3 kf=vColor;diffuseColor.rgb=kf*.30+.03;').replace('#include <emissivemap_fragment>', `{vec3 V=normalize(vViewPosition);float nv=abs(dot(normal,V)),wo=vn(vP*.9+V*1.6),ad=1.-abs(vn(vP*vec3(1.7,.55,1.7)+V*.9+7.)*2.-1.);float he=.10+.42*vT*vT+.40*wo*wo+.24*pow(ad,14.)+.40*pow(1.-nv,3.);he*=.92+.08*sin(uT*.8+vP.x*.21+vP.z*.17);he=he*(1.+uA*1.1)+max(uA,0.)*.55;totalEmissiveRadiance+=mix(kf,vec3(.75,.9,1.),clamp(.02+.16*pow(ad,14.)+.22*pow(1.-nv,4.)+.10*vT*vT+.12*max(uA,0.),0.,.5))*he*1.15;}`); }; return km; };
    netz(S.geo(), kristallStoff({ value: 0 }), 1);
    // Küstentor: Kristalle in den Farben des Abendhimmels verschließen den Bogen und ziehen sich beim Öffnen einzeln zurück
    { const t = L.TORE[1], R_ = Math.hypot(t.x, t.z), ax = t.x / R_, az = t.z / R_, uA = { value: -.35 }, m = kristallStoff(uA), FA = [[1, .20, .07], [1, .40, .05], [.95, .10, .20], [.55, .12, .70]], st_ = [];
      const setz = (q, y, l, dq, dy, len, r, f) => { const s = sammler(); prisma(s, v3(0, 0, 0), v3(dq * -az, dy, dq * ax).normalize(), len, r, FA[f % 4]); const g = new T.Mesh(s.geo(), m); g.position.set(t.x + ax * l - az * q, t.h + y, t.z + az * l + ax * q); g.castShadow = true; g.userData.v = st_.length * .618 % 1; szene.add(g); st_.push(g); };
      const bg = q => 3.2 + Math.sqrt(Math.max(.2, 31 - q * q)); for (let i = 0; i < 13; i++) { const q = -5.1 + i * .85, h = bg(q); setz(q, -.5, 1.5 + (i % 3) * .6, um(-.12, .12) - q * .02, 1, h * (i % 2 ? .60 : .84), um(.52, .72), i); if (i % 2) setz(q, h + .5, 1.8 + (i % 4) * .35, um(-.10, .10), -1, h * .60, um(.42, .60), i + 1); }
      for (let i = 0; i < 16; i++) { const q = um(-5.2, 5.2); setz(q, -.3, um(.5, 1.2), um(-.5, .5), 1, um(1, 2.6), um(.18, .32), i + 2); }
      const l1 = schein('#ff9a5c', 20), l2 = schein('#ffcf8a', 9); l1.position.set(t.x + ax * 3, t.h + 4.5, t.z + az * 3); l2.position.copy(l1.position); szene.add(l1, l2);
      L.riegel = a => { t.zu = a < 1; uA.value = -.35 + .95 * Math.sin(Math.min(1, a) * Math.PI); st_.forEach(g => { const e = Math.max(0, Math.min(1, a * 1.7 - g.userData.v * .7)), s = 1 - e * e * (3 - 2 * e); g.visible = s > .01; g.scale.set(.35 + .65 * s, Math.max(.01, s), .35 + .65 * s); }); l1.material.opacity = .30 * (1 - a) + .14; l2.material.opacity = .30 * (1 - a) + .7 * Math.sin(Math.min(1, a) * Math.PI); }; }
    w.HoehlenSpiele.bau(Object.assign({}, o, { HW: { sammler, prisma, eins: w.Pferd.zusammen, kristallStoff } }));
    // Leuchtpilze: große einzeln, kleine in Gruppen
    const PF = ['#23b8a4', '#e8823a', '#8a63e8'], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), F = new T.Color(), liste = [[], []];
    P.p.forEach((q, i) => { const n = q.h > 3 ? 4 : 9; for (let k = 0; k < n; k++) { const a = k * 2.4 + i, e = k ? (.5 + k * .28) * (.35 + q.h * .42) : 0, x = q.x + Math.cos(a) * e, z = q.z + Math.sin(a) * e, y = B.hoehe(x, z); if (y < .15 || B.wegWeite(x, z) < 2.4) continue; const h = q.h * (k ? um(.22, .6) : 1); liste[(i + (k % 4 === 3)) % 2].push([x, y - h * .03, z, h, PF[q.ton]]); } if (q.h > 2) hindernis.push({ x: q.x, z: q.z, r: q.h * .14, y: q.y }); });
    const pm = new T.MeshStandardMaterial({ roughness: .5 }); pm.onBeforeCompile = s => { s.uniforms.uT = UZ; s.uniforms.tRa = ZR; s.vertexShader = 'attribute float aP;varying float vPi;varying vec3 vL,vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPi=aP;vL=position;vW=instanceMatrix[3].xyz;');
      s.fragmentShader = 'varying float vPi;varying vec3 vL,vW;uniform float uT;\n' + R + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pf=diffuseColor.rgb;float hu=step(.5,vPi)*step(vPi,1.5),la=step(1.5,vPi),wi=atan(vL.z,vL.x),ra=length(vL.xz);float tu=hu*smoothstep(.60,.70,vn(vec3(vL.xz*15.+vW.xz,1.)));diffuseColor.rgb=mix(vec3(.62,.58,.52),pf*.7,hu);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.92,.8),tu);`).replace('#include <emissivemap_fragment>', `{float pu=.85+.15*sin(uT*1.1+vW.x+vW.z);totalEmissiveRadiance+=pf*pu*(la*(1.0+.7*smoothstep(.2,.9,.5+.5*sin(wi*34.)))+hu*(.16+.42*smoothstep(.30,.50,ra)+tu*.9)+(1.-hu)*(1.-la)*.22*smoothstep(.2,.7,vL.y));}`); };
    liste.forEach((l, i) => { const m = new T.InstancedMesh(pilzGeo(!i), pm, l.length); l.forEach((q, j) => { E.set(um(-.13, .13), rnd() * 6.28, um(-.13, .13)); M.compose(v3(q[0], q[1], q[2]), Q.setFromEuler(E), v3(q[3], q[3] * um(.85, 1.15), q[3])); m.setMatrixAt(j, M); m.setColorAt(j, F.set(q[4])); }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; szene.add(m); });
    // Lichtstrahl von oben auf den großen Kristall im See
    { const g = new T.CylinderGeometry(4.5, 11, 58, 40, 1, true), m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { tRa: ZR, uT: UZ }, vertexShader: 'varying vec3 vN,vV;varying vec2 vU;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 vN,vV;varying vec2 vU;uniform float uT;' + R + 'void main(){float k=pow(abs(dot(normalize(vN),normalize(vV))),2.6);float s=.55+.6*vn(vec3(vU.x*22.,uT*.10,1.))*vn(vec3(vU.x*9.,uT*.16,4.));gl_FragColor=vec4(vec3(.42,.62,1.)*k*s*.17*smoothstep(0.,.25,vU.y)*mix(.7,1.2,vU.y),1.);}' })); m.position.set(L.SEE.x, 28, L.SEE.z); m.renderOrder = 8; m.frustumCulled = false; szene.add(m); }
  }
  w.Hoehle = { bau, lichtfeld, KOPF, GLUT };
})(window);
