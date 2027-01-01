// Die drei Aufgaben an der Abendküste: Wellenrennen, Lichter im Meer, Schildkröten zum Meer führen.
// Oben die Regeln (ohne Bild, werden von ritt.js aufgerufen), unten das Bild dazu (wird von spiel.js aufgerufen).
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v, sanft = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wi = a => Math.atan2(Math.sin(a), Math.cos(a)), weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), v3 = (x, y, z) => new T.Vector3(x, y, z);
  const STUFEN = {
    leicht: { welle: 7.4, vorsprung: 26, schub: 3.5, lichter: 4, lichtZeit: 0, nester: 1, kinder: 4, ruf: 11, kindZeit: 0, irrt: 0 },
    mittel: { welle: 10.6, vorsprung: 28, schub: 3.5, lichter: 5, lichtZeit: 130, nester: 2, kinder: 6, ruf: 8.5, kindZeit: 150, irrt: .35 },
    schwer: { welle: 13.7, vorsprung: 22, schub: 3.5, lichter: 6, lichtZeit: 105, nester: 3, kinder: 8, ruf: 7, kindZeit: 140, irrt: .7 }
  };
  const ART = { wellen: 1, lichter: 1, schild: 1 }, ZIEL_Z = -74, NESTER = [[34, 120], [31, 96], [33, 146]];
  const ufer = z => B.L.ufer(z), zielPlatz = () => ({ x: ufer(ZIEL_Z) + 9, z: ZIEL_Z });
  // Laterne: etwas neben der Mitte, damit das Pferd Platz zum Landen hat
  const laterne = i => { const [x, z, r] = B.L.KLIPPEN[i], a = i * 1.9 + .6, q = r * .48, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; return { i, x: X, z: Z, y: B.boden(X, Z, 999), mx: x, mz: z, r }; };

  function beginn(z, art, hindernis) {
    const S = STUFEN[z.stufe], q = { art, zeit: 0, eigen: true, S };
    if (art === 'wellen') {
      q.wz = z.z - S.vorsprung; q.v = 0; q.n = 0; q.schub = 0; q.los = false; q.m = [];
      for (let Z = z.z - 18, i = 0; Z > ZIEL_Z + 12; Z -= 21, i++) { let s = [6, 11, 7.5, 13, 8, 12][i % 6] + Math.random() * 1.5; for (let k = 0; k < 6 && hindernis.some(h => Math.hypot(h.x - ufer(Z) - s, h.z - Z) < h.r + 3); k++) s = 5 + Math.random() * 10; q.m.push({ x: ufer(Z) + s, z: Z, i }); }
    } else if (art === 'lichter') { q.l = B.L.KLIPPEN.map((_, i) => laterne(i)); q.soll = S.lichter; q.n = 0; }
    else {
      q.k = []; for (let i = 0; i < S.kinder; i++) { const N = NESTER[i % S.nester], a = i * 2.4, r = .7 + .28 * i; q.k.push({ x: ufer(N[1]) + N[0] + Math.cos(a) * r, z: N[1] + Math.sin(a) * r, w: Math.PI / 2 + (Math.random() - .5), v: 0, ph: Math.random() * 6, da: false, folgt: false, irr: Math.random() * 6, a: 1 }); } q.n = 0;
    }
    return q;
  }
  // Ohne Flügel kommt kein Pferd auf die Felsen
  const fehlt = (art, kann) => art === 'lichter' && !kann.fluegel ? 'Dafür braucht dein Pferd Flügel.' : '';

  function lenke(z, q, e) {
    const n = Object.assign({}, e);
    if (q.art === 'wellen') { n.sprung = n.sprungNeu = false; if (q.zeit < 1.2) { n.schneller = false; z.tempo = 0; } }
    // Bei den Schildkröten geht das Pferd von selbst langsam
    else if (q.art === 'schild') { n.sprung = n.sprungNeu = false; const d = Math.min(...q.k.filter(k => !k.da).map(k => weit(k, z)), 99); if (d < 13) { n.schneller = e.schneller && z.tempo < 2.7; if (z.tempo > 3.2) z.tempo -= Math.min(z.tempo - 3.2, .11); } }
    return n;
  }

  function schritt(z, q, dt, ende, melde) {
    const S = q.S;
    if (q.art === 'wellen') {
      const Z = zielPlatz(); q.ziel = Z; if (q.zeit < 1.2) return; if (!q.los) { q.los = true; melde('welleLos'); }
      q.v += (S.welle - q.v) * Math.min(1, dt * .9); q.wz -= q.v * dt; q.vor = q.wz - z.z;
      for (const m of q.m) if (!m.da && weit(m, z) < 2.8) { m.da = true; q.n++; q.schub = 1.8; melde('muschel', m); }
      if (q.schub > 0) { q.schub -= dt; if (z.boden > -.6) z.tempo = Math.max(z.tempo, z.S.max + S.schub); }
      if (z.z <= ZIEL_Z) { const s = z.x - ufer(ZIEL_Z); if (s > -9 && s < 34) { ende(q.wz > z.z, { grund: 'welle', ok: q.n }); return; } }
      if (q.wz < ZIEL_Z) ende(false, { grund: 'welle' });
    } else if (q.art === 'lichter') {
      const o = q.l.filter(l => !l.an); for (const l of o) if (!z.luft && Math.hypot(z.x - l.mx, z.z - l.mz) < l.r * 1.15 && z.y > l.y - 1.2) { l.an = true; q.n++; melde('laterne', l); if (q.n === q.soll) { ende(true, {}); return; } }
      q.ziel = null; let d = 1e9; for (const l of q.l) if (!l.an) { const e = weit(l, z); if (e < d) { d = e; q.ziel = { x: l.mx, z: l.mz }; } }
      if (S.lichtZeit) { q.rest = S.lichtZeit - q.zeit; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } else if (q.zeit > 480) ende(false, { grund: 'zeit' });
    } else {
      let fern = null, fd = 0; q.folgen = 0;
      for (const k of q.k) {
        const s = k.x - ufer(k.z); if (k.da) { // schwimmt hinaus und taucht ab
          k.w += wi(Math.PI / 2 - k.w) * Math.min(1, dt * 2); k.v += (1.9 - k.v) * dt; k.a = klemm(k.a - dt * .16, 0, 1); }
        else {
          const d = weit(k, z), warm = d < S.ruf * (k.folgt ? 1.15 : 1); if (warm && !k.folgt) { k.folgt = true; if (!k.kennt) { k.kennt = true; melde('kind', k); } } else if (!warm) k.folgt = false; k.irr += dt;
          let soll = k.w, v = 0; if (s < 5.5) { soll = Math.PI / 2; v = 1.5; } else if (k.folgt) { soll = Math.atan2(-(z.x - k.x), -(z.z - k.z)) + S.irrt * Math.sin(k.irr * 1.3); v = d > 2.4 ? 1.85 : 0; }
          for (const o of q.k) if (o !== k && !o.da) { const e = weit(o, k); if (e < 1 && e > .01) { k.x += (k.x - o.x) / e * dt * .8; k.z += (k.z - o.z) / e * dt * .8; } }
          k.w += klemm(wi(soll - k.w), -2.6 * dt, 2.6 * dt); k.v += (v - k.v) * Math.min(1, dt * 4); if (k.folgt || s < 5.5) q.folgen++; else if (d > fd) { fd = d; fern = k; }
          if (s < -3.5) { k.da = true; q.n++; melde('imMeer', k); }
        }
        k.x -= Math.sin(k.w) * k.v * dt; k.z -= Math.cos(k.w) * k.v * dt; k.ph += k.v * dt * 5;
      }
      if (q.n === q.k.length) { ende(true, {}); return; }
      const offen = q.k.filter(k => !k.da && k.x - ufer(k.z) >= 5.5); q.ziel = q.folgen && !(fern && q.folgen < offen.length && !offen.some(k => k.folgt)) || !fern ? (offen.length ? { x: ufer(z.z) - 2, z: z.z, meer: true } : null) : fern; if (fern && !offen.some(k => k.folgt)) q.ziel = fern;
      if (S.kindZeit) { q.rest = S.kindZeit - q.zeit; if (q.rest <= 0) ende(false, { grund: 'zeit' }); } else if (q.zeit > 480) ende(false, { grund: 'zeit' });
    }
  }
  const TEXT = {
    wellen: q => !q.los ? 'Gleich geht es los' : (q.vor > 0 ? 'Du führst mit ' + Math.round(q.vor) + ' m' : 'Noch ' + Math.max(1, Math.round(-q.vor)) + ' m bis zur Welle') + '  ·  ' + q.n + (q.n === 1 ? ' Muschel' : ' Muscheln'),
    lichter: q => q.n + ' von ' + q.soll + ' Lichtern' + (q.S.lichtZeit ? '  ·  noch ' + Math.ceil(Math.max(0, q.rest === undefined ? q.S.lichtZeit : q.rest)) + ' s' : ''),
    schild: q => q.n + ' von ' + q.k.length + ' im Meer' + (q.S.kindZeit ? '  ·  noch ' + Math.ceil(Math.max(0, q.rest === undefined ? q.S.kindZeit : q.rest)) + ' s' : '')
  };
  const START_TEXT = { wellen: 'Überhole die Leuchtwelle vor dem Ziel! Muscheln machen dich flink', lichter: 'Lande auf den Felsen im Meer und zünde die Laternen an', schild: 'Reite langsam zum Wasser, die kleinen Schildkröten folgen dir' };
  const taste = q => q.art === 'lichter' ? '' : null;

  // ================= Bild =================
  function schildkroete() {
    const F = new T.Color(), eins = l => { const g = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color']) { const t = l.map(q => q.attributes[n].array), a = new Float32Array(t.reduce((s, q) => s + q.length, 0)); let o = 0; t.forEach(q => { a.set(q, o); o += q.length; }); g.setAttribute(n, new T.BufferAttribute(a, 3)); } return g; }, teil = (g, f, ff) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { F.set(f); if (ff) ff(F, p.getX(i), p.getY(i), p.getZ(i)); c.set([F.r, F.g, F.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
    // Panzer: flache Kuppel mit Feldern, dunklen Fugen und hellem Rand
    const felder = []; for (let i = -2; i <= 2; i++) felder.push([0, i * .21]); for (const s of [-1, 1]) for (let i = -1.5; i <= 1.5; i++) felder.push([s * .21, i * .22]); const pa = new T.SphereGeometry(1, 56, 28, 0, 6.2832, 0, Math.PI / 2); pa.scale(.36, .23, .47); { const p = pa.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = felder.map(f => Math.hypot(x - f[0], (z - f[1]) * 1.05)).sort((a, b) => a - b), fu = sanft(.045, .0, d[1] - d[0]); p.setY(i, p.getY(i) - fu * .022); } pa.computeVertexNormals(); }
    const koerper = [teil(pa, '#7f9446', (c, x, y, z) => { const d = felder.map(f => Math.hypot(x - f[0], (z - f[1]) * 1.05)).sort((a, b) => a - b); c.lerp(new T.Color('#d9c37c'), .6 * sanft(.14, .0, d[0])); c.lerp(new T.Color('#445427'), .7 * sanft(.03, 0, d[1] - d[0])); c.lerp(new T.Color('#f2e6b0'), sanft(.05, .0, y) * .8); }), teil(new T.SphereGeometry(1, 28, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(.355, .07, .465), '#e2d6a2')];
    const kopf = [teil(new T.SphereGeometry(.115, 22, 16).scale(.92, .88, 1.2).translate(0, .11, -.60), '#9bb074', (c, x, y) => c.lerp(new T.Color('#e6dfb4'), sanft(.12, .04, y) * .8)), teil(new T.CylinderGeometry(.065, .085, .2, 14).rotateX(Math.PI / 2).translate(0, .08, -.47), '#a3b67e')];
    for (const s of [-1, 1]) { kopf.push(teil(new T.SphereGeometry(.030, 14, 10).translate(s * .082, .145, -.655), '#120e0b')); kopf.push(teil(new T.SphereGeometry(.010, 8, 6).translate(s * .100, .158, -.675), '#ffffff')); }
    const flosse = (l, b) => { const g = new T.SphereGeometry(1, 20, 10); g.scale(l, .024, b); g.translate(l * .9, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / l; p.setZ(i, p.getZ(i) + x * x * l * .22); } g.computeVertexNormals(); return teil(g, '#8fa768', (c, x, y, z) => c.lerp(new T.Color('#d9d6a0'), .35 + .35 * Math.sin(x * 60) * Math.sin(z * 60 + 1))); };
    return { koerper: eins(koerper.concat(kopf)), vorn: flosse(.21, .078), hinten: flosse(.11, .06) };
  }
  function bild(welt) {
    const szene = welt.szene, G = new T.Group(), a = v3(), M = new T.Matrix4(), Q = new T.Quaternion(), H = v3(0, 1, 0); szene.add(G); let q = null, uhr = 0, fest = 0, letzte = null; const U = { uT: { value: 0 }, uA: { value: 0 } };
    // Leuchtwelle: rollt quer zum Ufer den Strand entlang, oben überschlagend, innen türkis leuchtend
    const NX = 46, NP = 26, LANG = 30, form = []; for (let i = 0; i <= NP; i++) { const t = i / NP; form.push(t < .62 ? [3.4 - 4.2 * t / .62, 2.75 * Math.pow(sanft(0, 1, t / .62), 1.25)] : [-.8 - Math.sin((t - .62) / .38 * 2.75) * 1.2, 1.75 + Math.cos((t - .62) / .38 * 2.75) * 1.0]); }
    const wg = new T.BufferGeometry(); { const p = [], u = [], ix = []; for (let j = 0; j <= NX; j++) for (let i = 0; i <= NP; i++) { p.push(j / NX, form[i][1], form[i][0]); u.push(j / NX, i / NP); if (j < NX && i < NP) { const k = j * (NP + 1) + i; ix.push(k, k + 1, k + NP + 1, k + 1, k + NP + 2, k + NP + 1); } } wg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); wg.setIndex(ix); wg.computeVertexNormals(); }
    const wm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: Object.assign({ uN: { value: Array.from({ length: 16 }, () => 0) } }, U),
      vertexShader: `uniform float uT;varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;float e=smoothstep(0.,.22,uv.x)*smoothstep(1.,.70,uv.x),h=e*(.82+.18*sin(uv.x*17.+uT*2.1));vec3 p=position;p.x=(uv.x-.72)*${LANG.toFixed(1)};p.y=p.y*h-.25;p.z=p.z*(.45+.55*h)+sin(uv.x*9.+uT*1.4)*.35;vec4 q=modelMatrix*vec4(p,1.);vP=q.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `uniform float uT,uA;varying vec2 vU;varying vec3 vN,vP;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
        void main(){vec3 V=normalize(cameraPosition-vP);float f=pow(1.-abs(dot(normalize(vN),V)),2.),e=smoothstep(0.,.16,vU.x)*smoothstep(1.,.80,vU.x);vec2 s=vec2(vU.x*34.,vU.y*7.-uT*2.6);float w_=n2(s)*.6+n2(s*2.3+4.)*.4,st=n2(vec2(vU.x*90.,vU.y*3.-uT*1.8));
        float kamm=smoothstep(.55,.80,vU.y+(w_-.5)*.28),fuss=smoothstep(.14,.0,vU.y-(w_-.5)*.1);vec3 c=mix(vec3(.004,.05,.09),vec3(.01,.34,.38),smoothstep(.0,.60,vU.y));c+=vec3(.02,.75,.62)*pow(st,6.)*.55*smoothstep(.1,.5,vU.y)+vec3(.95,.45,.25)*f*.30;float sch=clamp(kamm*(.25+.9*w_*w_)+fuss*.5*w_,0.,1.);c=mix(c,vec3(.86,.78,.74),sch);gl_FragColor=vec4(c,uA*e*mix(.80,.97,sch));}` });
    const welle = new T.Mesh(wg, wm); welle.frustumCulled = false; welle.renderOrder = 7; welle.visible = false; G.add(welle);
    const glanz = [0, 1, 2].map(() => { const s = welt.schein('#39e6d0', 11); s.visible = false; G.add(s); return s; });
    // Muscheln: große Fächer, die sich drehen und leuchten
    const mg = (() => { const p = [], ix = [], n = 40, m = 8; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n - .5) * 2.5, t = j / m, ri = Math.cos(i / n * Math.PI * 18), r = t * (.62 + .022 * ri * t) * (1 - .10 * Math.pow(Math.abs(u) / 1.25, 4)); p.push(Math.sin(u) * r, Math.cos(u) * r - .22, Math.sin(t * 2.5) * .15 + ri * .045 * t); if (i < n && j < m) { const k = i * (m + 1) + j; ix.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
    const mm = new T.InstancedMesh(mg, new T.MeshPhysicalMaterial({ color: '#ff9d86', roughness: .32, side: T.DoubleSide, emissive: '#ff6a4a', emissiveIntensity: .18, clearcoat: .7 }), 16); mm.count = 0; mm.frustumCulled = false; mm.castShadow = true; G.add(mm);
    // Ziel: zwei hohe Fahnen am Strand
    const zi = new T.Group(); { const Z = zielPlatz(), st = new T.MeshStandardMaterial({ color: '#e9dcc3', roughness: .7 }), fa = new T.MeshStandardMaterial({ color: '#ff8a5c', roughness: .8, side: T.DoubleSide, emissive: '#ff6a3c', emissiveIntensity: .25 }); for (const s of [-8, 9]) { const x = Z.x + s, y = B.hoehe(x, Z.z), m = new T.Mesh(new T.CylinderGeometry(.07, .10, 6.4, 10).translate(0, 3, 0), st), g = new T.PlaneGeometry(.95, 3.6, 8, 20); g.translate(.52, 4.2, 0); const f = new T.Mesh(g, fa); m.position.set(x, y, Z.z); f.position.copy(m.position); m.castShadow = f.castShadow = true; f.userData.g = g.attributes.position.array.slice(); zi.add(m, f); } G.add(zi); }
    // Laternen auf den Felsen: Steinschale mit Flamme
    const schale = new T.LatheGeometry([[.001, -.3], [.42, -.3], [.30, .15], [.16, .55], [.17, .82], [.52, 1.06], [.58, 1.20], [.50, 1.20], [.40, 1.08], [.001, 1.04]].map(p => new T.Vector2(p[0], p[1])), 28), ss = new T.MeshStandardMaterial({ color: '#8f8272', roughness: .85 }), fg = new T.PlaneGeometry(1.3, 2.1); fg.translate(0, .8, 0);
    const lam = B.L.KLIPPEN.map((_, i) => { const l = laterne(i), g = new T.Group(), s = new T.Mesh(schale, ss); s.castShadow = s.receiveShadow = true; const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, uniforms: { uT: U.uT, uA: { value: 0 }, uP: { value: i * 3.1 } }, vertexShader: 'varying vec2 vU;uniform float uA;void main(){vU=uv;vec4 c=modelMatrix*vec4(0.,position.y*(.4+.6*uA),0.,1.);vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));c.xyz+=r*position.x;gl_Position=projectionMatrix*viewMatrix*c;}', fragmentShader: 'varying vec2 vU;uniform float uT,uA,uP;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}void main(){float y=vU.y,x=(vU.x-.5)*2.;x+=(n2(vec2(x*2.+uP,y*3.-uT*3.4))-.5)*.75*y;float b=.52*pow(1.-y,.65)*smoothstep(-.02,.16,y)+.02,d=smoothstep(b,b*.15,abs(x)),k=smoothstep(b*.7,0.,abs(x))*smoothstep(.75,.1,y);gl_FragColor=vec4((vec3(1.,.36,.07)*d+vec3(.75,.55,.2)*k)*.85*uA,1.);}' }); const f = new T.Mesh(fg, m); f.position.y = 1.02; f.frustumCulled = false; f.renderOrder = 8; const h = welt.schein('#ffb060', 9); h.position.y = 1.9; h.material.opacity = 0; g.add(s, f, h); g.scale.setScalar(.85); g.position.set(l.x, l.y, l.z); G.add(g); return { g, m, h, a: 0, an: false, f }; });
    // Regenbogenfarbenes Leuchten am Leuchtturm, wenn alle Lichter brennen
    const T_ = B.L.TURM, turm = welt.schein('#ffe0a0', 60); turm.position.set(T_.x, B.hoehe(T_.x, T_.z) + 21, T_.z); turm.visible = false; G.add(turm);
    // Schildkröten
    const sk = schildkroete(), sm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), kinder = Array.from({ length: 8 }, () => { const g = new T.Group(), k = new T.Mesh(sk.koerper, sm), fl = []; k.castShadow = true; g.add(k); for (const [geo, x, z] of [[sk.vorn, .25, -.28], [sk.hinten, .22, .34]]) for (const s of [-1, 1]) { const h = new T.Group(), m = new T.Mesh(geo, sm); m.castShadow = true; m.scale.x = 1; h.add(m); h.position.set(s * x, .07, z); h.scale.x = s; g.add(h); fl.push(h); } sm.side = T.DoubleSide; g.scale.setScalar(.92); g.visible = false; G.add(g); return { g, k, fl }; });
    const nester = NESTER.map(N => { const x = ufer(N[1]) + N[0], g = new T.Group(), sand = new T.MeshStandardMaterial({ color: '#bfa594', roughness: 1, vertexColors: true }), ei = new T.MeshStandardMaterial({ color: '#fbf3e4', roughness: .6, side: T.DoubleSide }), m = new T.CircleGeometry(2.6, 60, 0, 6.2832), p = [], ix = [], c = []; m.dispose(); for (let i = 0; i <= 14; i++) for (let j = 0; j <= 48; j++) { const r = i / 14 * 2.7, a = j / 48 * 6.2832, u = 1.35 + .16 * Math.sin(a * 3 + N[1]) + .08 * Math.sin(a * 7), h = .20 * Math.exp(-Math.pow((r - u) / .42, 2)) * (1 + .10 * Math.sin(a * 5 + i * .3)) - .02 * (r / 2.7), X = Math.cos(a) * r, Z = Math.sin(a) * r, d = r < u ? .62 + .38 * r / u : 1; p.push(X, B.hoehe(x + X, N[1] + Z) - B.hoehe(x, N[1]) + h + (i === 14 ? -.08 : .012), Z); c.push(d, d, d); if (i < 14 && j < 48) { const k = i * 49 + j; ix.push(k, k + 1, k + 49, k + 1, k + 50, k + 49); } } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); sg.setAttribute('color', new T.Float32BufferAttribute(c, 3)); sg.setIndex(ix); sg.computeVertexNormals(); const sa = new T.Mesh(sg, sand); sa.receiveShadow = true; g.add(sa); for (let i = 0; i < 7; i++) { const e = new T.Mesh(new T.SphereGeometry(.13, 16, 9, 0, 6.2832, 0, 1.35 + .3 * Math.sin(i * 5)), ei), a = i * 2.4 + N[1], r = .35 + .13 * i, X = Math.cos(a) * r, Z = Math.sin(a) * r; e.position.set(X, B.hoehe(x + X, N[1] + Z) - B.hoehe(x, N[1]) + .06, Z); e.rotation.set(2.2 + i, i * 1.7, .4 * i); e.castShadow = true; g.add(e); } g.position.set(x, B.hoehe(x, N[1]), N[1]); g.visible = false; G.add(g); return g; });
    const aus = () => { welle.visible = zi.visible = false; glanz.forEach(s => { s.visible = false; }); mm.count = 0; kinder.forEach(k => { k.g.visible = false; }); nester.forEach(n => { n.visible = false; }); }; aus();
    return {
      figur: null, feier: null, blitz() {}, laternen: () => lam.map(l => !!l.an),
      weg() { q = letzte = null; fest = 0; turm.visible = false; lam.forEach(l => { l.an = false; }); aus(); },
      tu(z, p, dt) {
        uhr += dt; U.uT.value = uhr % 3600; const neu = p && ART[p.art] ? p : null;
        if (neu !== q) { if (q && q.art === 'schild' && q.n === q.k.length) letzte = { k: q.k, t: 5 }; else letzte = null; if (q && q.art === 'lichter') { if (q.n === q.soll) { fest = 16; lam.forEach(l => { l.an = true; }); } else lam.forEach(l => { l.an = false; }); } if (neu && neu.art === 'lichter') { fest = 0; lam.forEach(l => { l.an = false; }); } q = neu; aus(); }
        // Laternen
        if (q && q.art === 'lichter') q.l.forEach(l => { lam[l.i].an = !!l.an; }); else if (!p && z && !z.luft) B.L.KLIPPEN.forEach(([x, k, r], i) => { if (lam[i].an || Math.hypot(z.x - x, z.z - k) > r * 1.15) return; const l = laterne(i); if (z.y < l.y - 1.2) return; lam[i].an = true; z.ereignisse.push({ n: 'laterne', wert: l }); if (lam.every(o => o.an)) fest = 16; }); lam.forEach(l => { l.a += ((l.an ? 1 : 0) - l.a) * Math.min(1, dt * 3); l.f.visible = l.h.visible = l.a > .02; l.m.uniforms.uA.value = l.a; l.h.material.opacity = l.a * (.34 + .06 * Math.sin(uhr * 11 + l.g.position.x) + .06 * Math.sin(uhr * 17)); if (l.a > .5 && Math.random() < dt * 3) welt.spruehen(a.copy(l.g.position).setY(l.g.position.y + 2), 1, .5, '#ffb050', 1.2, -1.4); });
        fest = Math.max(0, fest - dt); turm.visible = fest > 0; if (fest > 0) { const k = klemm(fest / 3, 0, 1) * sanft(16, 15, fest); turm.material.opacity = k * (.75 + .25 * Math.sin(uhr * 5)); if (Math.random() < dt * 7 * k) welt.spruehen(turm.position, 34, 9, ['#ff6f5f', '#ffb04a', '#fff06a', '#6affa0', '#5fc0ff', '#c79aff'][Math.floor(Math.random() * 6)], 2.4, 1.2); }
        if (q && q.art === 'wellen') {
          const an = klemm(q.zeit * .8, 0, 1); zi.visible = welle.visible = true; const x = ufer(q.wz), dx = ufer(q.wz - 3) - ufer(q.wz + 3); welle.position.set(x - 4, Math.max(.0, B.hoehe(x - 1, q.wz)), q.wz); welle.rotation.y = Math.atan2(dx, 6) * .8; U.uA.value = an;
          glanz.forEach((s, i) => { s.visible = true; s.position.set(x - 14 + i * 7, 1.1, q.wz - .3); s.material.opacity = an * (.34 + .10 * Math.sin(uhr * 4 + i * 2)); }); if (q.los && Math.random() < dt * 34) welt.spruehen(a.set(x - 17 + Math.random() * 20, 1.9, q.wz - .6), 3, 2.2, Math.random() < .5 ? '#e8fff8' : '#58f0dc', .8, 7);
          let n = 0; for (const m of q.m) if (!m.da) { Q.setFromAxisAngle(H, uhr * 1.8 + m.i); M.compose(a.set(m.x, B.hoehe(m.x, m.z) + 1.15 + .12 * Math.sin(uhr * 3 + m.i), m.z), Q, v3(1.5, 1.5, 1.5)); mm.setMatrixAt(n++, M); } mm.count = n; mm.instanceMatrix.needsUpdate = true;
          zi.children.forEach((f, i) => { if (!(i % 2)) return; const g0 = f.userData.g, p_ = f.geometry.attributes.position; for (let k = 0; k < p_.count; k++) { const u = g0[k * 3] / .95; p_.setZ(k, Math.sin(u * 4 - uhr * 5 + g0[k * 3 + 1]) * .16 * u); } p_.needsUpdate = true; });
        }
        // Schildkröten
        if (letzte) { letzte.t -= dt; for (const k of letzte.k) { k.w += wi(Math.PI / 2 - k.w) * Math.min(1, dt * 2); k.v += (1.9 - k.v) * dt; k.x -= Math.sin(k.w) * k.v * dt; k.z -= Math.cos(k.w) * k.v * dt; k.ph += k.v * dt * 5; k.a = Math.max(0, k.a - dt * .2); } if (letzte.t <= 0) { letzte = null; aus(); } }
        const K = q && q.art === 'schild' ? q.k : letzte ? letzte.k : null; if (K) {
          if (q) nester.forEach((n, i) => { n.visible = i < q.S.nester; });
          kinder.forEach((t, i) => { const k = K[i]; t.g.visible = !!k && k.a > .02; if (!k) return; const h = B.hoehe(k.x, k.z), tief = h < -.12; t.g.position.set(k.x, tief ? -.13 - (1 - k.a) * .55 + .03 * Math.sin(uhr * 2 + i) : h + .03, k.z); t.g.rotation.set(0, k.w, .07 * Math.sin(k.ph) * (tief ? .4 : 1), 'YXZ'); const s = Math.sin(k.ph), c = Math.cos(k.ph), st = klemm(k.v, 0, 1); [[0, s, c], [1, -s, -c], [2, -s, -c], [3, s, c]].forEach(([j, a_, b_]) => { t.fl[j].rotation.set(0, (j < 2 ? .35 : .5) * a_ * st * (j % 2 ? -1 : 1) - (j > 1 ? .5 : 0) * (j % 2 ? 1 : -1), .10 + .25 * Math.max(0, b_) * st); }); });
        }
      }
    };
  }
  const frei = () => { const l = []; for (let z = 204; z > ZIEL_Z - 14; z -= 5) l.push({ x: ufer(z) + 9, z, r: 9 }); for (const n in B.L.START) l.push({ x: B.L.START[n].x, z: B.L.START[n].z, r: 6 }); for (const N of NESTER) for (let s = 0; s <= N[0]; s += 6) l.push({ x: ufer(N[1]) + s, z: N[1], r: 5 }); return l; };
  w.KuestenSpiele = { frei, ART, STUFEN, NESTER, ZIEL_Z, beginn, fehlt, lenke, schritt, TEXT, START_TEXT, taste, bild, karte: () => false, laterne, zielPlatz };
})(window);
