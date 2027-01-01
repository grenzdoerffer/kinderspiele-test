// Die wachsende Welt: ein Meer ohne Rand. Es ist in Felder von 320 m geteilt, in jedem Feld liegt ein Stück Land, das aus dem Meer steigt, wenn man näher kommt.
// Um den Reiter liegen zwei Höhenkarten, eine feine und eine grobe. Sie laufen im Kreis: Reitet man weiter, wird nur der neue Streifen gerechnet.
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, { GR, N, ZELLE } = B, { klemm, misch, sanft, r2, fb } = B.rechnen, v3 = (x, y, z) => new T.Vector3(x, y, z), HF = T.DataUtils.toHalfFloat;
  const V2 = l => new T.CatmullRomCurve3(l.map(p => new T.Vector3(p[0], 0, p[1]))), REG = 320, MZ = 188, FELDER = 16, TIEF = -9, NG = 128, ZG = ZELLE * 4, GG = NG * ZG, mod = (a, n) => ((a % n) + n) % n;

  // ---------- Die Landschaft als Zahlen ----------
  const HEIMAT = { x: 0, z: 222 }, SORTEN = ['berg', 'bluete', 'himmel', 'krater', 'wald', 'nadel', 'wolken', 'tafel'];
  const heimRoh = (x, z) => { const d = Math.hypot(x / 1.12, z - 188) + (fb(x * .02 + 31, z * .02 + 7) - .5) * 46; return misch(TIEF, 2.6 + fb(x * .012 + 12, z * .012 + 40) * 9 + (fb(x * .04, z * .04 + 9) - .5) * 2.4, sanft(116, 66, d)); };
  const berg = (x, z, b) => {
    const d = Math.hypot(x - b.x, z - b.z) + (fb(x * .016 + 9, z * .016 + 3) - .5) * 44; if (d > b.r) return 0; const e = 1 - d / b.r, g1 = 1 - Math.abs(r2(x * .017 + 5, z * .017 + 2) * 2 - 1), g2 = 1 - Math.abs(r2(x * .041 + 1, z * .041 + 6) * 2 - 1), g3 = r2(x * .1, z * .1);
    return sanft(0, .22, e) * 9 + b.k * (Math.pow(e, 1.55) * (66 + 34 * g1 * g1 + 16 * g2 * g1) + sanft(.12, .5, e) * (9 * g1 * g2 + 3.4 * g3));
  };
  // Ein Feld: Sorte, Mitte, Größe und Bäume hängen nur von seiner Nummer ab, deshalb ist die Welt beim Zurückkommen dieselbe
  const felder = new Map();
  function feld(ix, iz) {
    const id = ix + '_' + iz; let f = felder.get(id); if (f) return f; const z = n => { const s = Math.sin(ix * 127.1 + iz * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };
    const art = ix || iz ? SORTEN[mod(ix + iz * 3 + 3, 8)] : 'heim', r = art === 'heim' ? 150 : art === 'berg' ? 134 + 18 * z(1) : art === 'krater' || art === 'nadel' || art === 'tafel' ? 112 + 34 * z(1) : 92 + 56 * z(1), sp = 157 - r;
    f = { id, ix, iz, art, r, mx: ix * REG, mz: iz * REG + MZ, x: ix * REG + (z(2) * 2 - 1) * sp, z: iz * REG + MZ + (z(3) * 2 - 1) * sp, k: .72 + .42 * z(4), w: z(5) * 6.283, zuf: z, baeume: null, g: 0, los: false };
    if (art === 'nadel') f.s = [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 2.39996 + f.w, d = i ? (.33 + .47 * z(i + 10)) * r : 0; return { x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d, r: i ? 9 + 8 * z(i + 20) : 19, h: i ? 16 + 38 * z(i + 30) : 52 + 14 * z(6) }; });
    felder.set(id, f); if (felder.size > 260) for (const [k, q] of felder) { if (!q.los && Math.hypot(q.mx - f.mx, q.mz - f.mz) > 2400) felder.delete(k); if (felder.size < 200) break; } return f;
  }
  const feldBei = (x, z) => feld(Math.floor(x / REG + .5), Math.floor((z - MZ) / REG + .5));
  const FORM = {
    heim: (x, z) => { let h = heimRoh(x, z); const e = Math.hypot(x - HEIMAT.x, z - HEIMAT.z); if (e < 13) h = misch(h, heimRoh(HEIMAT.x, HEIMAT.z), sanft(13, 6.5, e)); return h; },
    berg: (x, z, f) => TIEF + berg(x, z, f),
    bluete: (x, z, f, q) => misch(TIEF, 2.4 + fb(x * .013 + 12, z * .013 + 4) * 11 + (fb(x * .045, z * .045 + 9) - .5) * 2.4, sanft(.95, .62, q)),
    wald: (x, z, f, q) => misch(TIEF, 1.5 + fb(x * .015 + 2, z * .015 + 24) * 30 * sanft(1, .3, q) + 2.4 + (fb(x * .05 + 6, z * .05) - .5) * 3, sanft(.98, .66, q)),
    // Hoher Ring mit einem See darin, an einer Seite offen
    krater: (x, z, f, q) => { const a = Math.atan2(z - f.z, x - f.x), l = Math.abs(Math.atan2(Math.sin(a - f.w), Math.cos(a - f.w))), g = 1 - Math.abs(r2(x * .03 + 5, z * .03 + 2) * 2 - 1), o = sanft(.24, .62, l), ring = sanft(.99, .72, q) * sanft(.34, .56, q); return misch(misch(TIEF, -4.5, sanft(.8, .5, q)), 3 + o * (20 + 34 * g * g * f.k * 1.3 + 8 * fb(x * .06, z * .06)), ring * misch(.42, 1, o)); },
    nadel: (x, z, f, q) => { let h = misch(TIEF, -1.1 + fb(x * .03 + 8, z * .03) * 4.4, sanft(1, .72, q)); const n = (fb(x * .07, z * .07 + 5) - .5) * 13; for (const s of f.s) { const d = Math.hypot(x - s.x, z - s.z) + n; if (d < s.r + 12) h = Math.max(h, misch(h, s.h * .38, sanft(s.r + 12, s.r + 4, d)), misch(h, s.h + 2.4 * fb(x * .06, z * .06), sanft(s.r + 5, s.r - 2.5, d))); } return h; },
    tafel: (x, z, f, q) => { const n = (r2(x * .05 + 3, z * .05) - .5) * .12, p = q + n; return misch(misch(TIEF, 2 + fb(x * .02, z * .02 + 8) * 9, sanft(1, .74, q)), 26 + 9 * f.k + 6 * fb(x * .018 + 2, z * .018) , Math.max(.45 * sanft(.68, .58, p), sanft(.57, .47, p))); },
    himmel: (x, z, f, q) => misch(TIEF, 1.2 + fb(x * .02 + 9, z * .02) * 9, sanft(.62, .34, q)),
    wolken: (x, z, f, q) => misch(misch(TIEF, -2.2, sanft(.7, .5, q)), 1 + fb(x * .025 + 9, z * .025) * 8, sanft(.86, .68, q) * sanft(.36, .52, q) * sanft(.36, .54, fb(x * .012 + 40, z * .012)))
  };
  const rohIn = (x, z, f) => { const m = Math.max(Math.abs(x - f.mx), Math.abs(z - f.mz)); if (m >= 159.9) return TIEF; let q = 0; if (f.art !== 'heim' && f.art !== 'berg') { q = (Math.hypot(x - f.x, z - f.z) + (fb(x * .018 + 31, z * .018 + 7) - .5) * 52) / f.r; if (q > 1.02) return TIEF; } return misch(TIEF, FORM[f.art](x, z, f, q), sanft(159.9, 146, m)); };
  const roh = (x, z) => rohIn(x, z, feldBei(x, z));

  // Bäume eines Feldes suchen, in kleinen Portionen
  const WALD = { heim: [[2, 14, 0], [0, 16, 0]], berg: [[1, 40, 0]], bluete: [[2, 34, 1], [0, 8, 0]], wald: [[0, 40, 2], [1, 26, 0]], krater: [[1, 26, 0], [2, 10, 1]], nadel: [[2, 20, 1]], tafel: [[0, 22, 2], [2, 16, 1]], himmel: [[0, 12, 2]], wolken: [[2, 9, 1]] };
  function* pflanzen(f) {
    const l = [], raus = []; let v = 0; for (const [art, n, bunt] of WALD[f.art]) { const o = []; let i = 0; while (o.length < n && i++ < n * 9) { v++; const s = f.zuf; let x, z;
        if (f.s && f.s.length) { const t = f.s[v % 7], a = s(v + 100) * 6.283, d = Math.sqrt(s(v + 300)) * (t.r - 4); x = t.x + Math.cos(a) * d; z = t.z + Math.sin(a) * d; } else { const a = v * 2.39996 + f.w, d = f.r * Math.sqrt(.02 + .92 * s(v + 100)); x = f.x + Math.cos(a) * d; z = f.z + Math.sin(a) * d; }
        const h = rohIn(x, z, f), st = Math.hypot(rohIn(x + 2, z, f) - h, rohIn(x, z + 2, f) - h) / 2; if (v % 10 === 0) yield;
        if (h < 2.6 || h > (art === 1 ? 50 : 70) || st > (art === 1 ? .85 : .5) || (f.art !== 'nadel' && f.art !== 'himmel' && f.art !== 'wolken' && fb(x * .024 + 4, z * .024) < .40) || (f.art === 'heim' && (Math.abs(x) < 15 || Math.hypot(x - HEIMAT.x, z - HEIMAT.z) < 19)) || l.some(q => Math.hypot(q.x - x, q.z - z) < 5)) continue;
        const q = { x, z, h, s: (art === 1 ? .8 : .78) + .55 * s(v + 500), k: .95 + .22 * s(v + 700), w: v * 1.7 }; l.push(q); o.push(q); } if (o.length) raus.push([art, o, bunt ? 1 + Math.floor(s4(f) * 3) : 0]); }
    const steine = []; for (let i = 0; i < 40 && steine.length < 7; i++) { const s = f.zuf, a = s(i + 900) * 6.283, d = f.r * (.3 + .65 * s(i + 950)), x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d, h = rohIn(x, z, f); if (h > -.8 && h < 7 && !(f.art === 'heim' && Math.abs(x) < 14) && !l.some(q => Math.hypot(q.x - x, q.z - z) < 4)) steine.push({ x, z, h, s: .7 + 1.9 * Math.pow(s(i + 990), 2), k: 1, w: i }); if (i % 8 === 7) yield; }
    f.steine = steine; f.baeume = raus; f.alle = l;
  }
  const s4 = f => f.zuf(77);

  // ---------- Höhenkarten, die im Kreis laufen ----------
  function fenster(n, ze, fein) {
    const H = new Float32Array(n * n), daten = new Uint16Array(n * n * 4), tex = new T.DataTexture(daten, n, n, T.RGBAFormat, T.HalfFloatType); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.magFilter = tex.minFilter = T.LinearFilter; const o = { H, tex, i: 0, j: 0, ci: 0, cj: 0, neu: false }, n2 = n / 2;
    const punkt = (i, j, st) => { const k = mod(j + n2, n) * n + mod(i + n2, n), x = i * ze, z = j * ze, h = H[k], f = feldBei(x, z); let we = 0, wa = 0; if (f.art === 'heim' && Math.abs(x) < 20 && z > 135 && z < 226) we = sanft(5.5, 1.8, B.wegWeite(x, z)); if (f.alle) for (const b of f.alle) { const dx = b.x - x, dz = b.z - z; if (dx < 9 && dx > -9 && dz < 9 && dz > -9) wa = Math.min(1, wa + .62 * sanft(6.5 * b.s, 1, Math.hypot(dx, dz))); } daten[k * 4 + 1] = HF(sanft(.75, .45, st) * sanft(1.2, 2.6, h) * (1 - we) * sanft(66, 46, h)); daten[k * 4 + 2] = HF(we); daten[k * 4 + 3] = HF(wa); };
    // Eine Spalte (quer = false) oder Zeile rechnen; ein zeigt zur schon bekannten Seite
    const linie = (quer, a, m, ein) => { for (let q = m - n2; q < m + n2; q++) { const i = quer ? q : a, j = quer ? a : q, k = mod(j + n2, n) * n + mod(i + n2, n); H[k] = roh(i * ze, j * ze); daten[k * 4] = HF(H[k]); } if (fein) for (let q = m - n2; q < m + n2; q++) { const i = quer ? q : a, j = quer ? a : q, K = (i_, j_) => H[mod(j_ + n2, n) * n + mod(i_ + n2, n)], h = K(i, j), s = q > m - n2 ? -1 : 1; punkt(i, j, Math.hypot(h - (quer ? K(i + s, j) : K(i, j + s)), h - (quer ? K(i, j + ein) : K(i + ein, j))) / ze); } o.neu = true; };
    o.ganz = (x, z) => { o.i = o.ci = Math.round(x / ze); o.j = o.cj = Math.round(z / ze); for (let j = o.j - n2; j < o.j + n2; j++) linie(true, j, o.i, -1); };
    o.ziel = (x, z) => { const i = Math.round(x / ze), j = Math.round(z / ze); if (Math.abs(i - o.ci) > 1) o.ci = i - Math.sign(i - o.ci); if (Math.abs(j - o.cj) > 1) o.cj = j - Math.sign(j - o.cj); if (Math.abs(o.ci - o.i) > n2 || Math.abs(o.cj - o.j) > n2) o.ganz(x, z); };
    // ein Streifen weiter; false, wenn nichts mehr zu tun ist
    o.weiter = () => { const di = o.ci - o.i, dj = o.cj - o.j; if (!di && !dj) return false; if (Math.abs(di) >= Math.abs(dj)) { if (di > 0) linie(false, o.i++ + n2, o.j, -1); else linie(false, --o.i - n2, o.j, 1); } else if (dj > 0) linie(true, o.j++ + n2, o.i, -1); else linie(true, --o.j - n2, o.i, 1); return true; };
    return o;
  }
  let FE = null, GO = null;
  const L_ = B.LAENDER.weite = {
    titel: 'Die wachsende Welt', weite: true, wasser: true, rand: 1e9, karte: 900, SEE: { x: 0, z: 0, r: 1 }, INSELN: [], TORE: [], start: { x: 0, z: 204, w: 0 }, PORTAL: { x: 0, z: 222, ry: 0, nach: 'tal', bild: 'ende-tal', f: '#ffd98a' },
    PFAD: V2([[0, 216], [2, 200], [-6, 182], [4, 164], [0, 148]]), wege: [], eigen: true, art: [], RINGE: [], START: {}, lichter: () => [], horn: false, zeitFaktor: 1, KRISTALLE: [], NAME: {}, roh,
    // Höhe wie gezeichnet, aus der feinen Karte; feld.g ist der Stand des Wachsens
    hoehe(x, z) { const u = x / ZELLE, v = z / ZELLE, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, i0 = mod(i + N / 2, N), i1 = (i0 + 1) % N, j0 = mod(j + N / 2, N) * N, j1 = mod(j + 1 + N / 2, N) * N, H = FE.H, h = a + b < 1 ? H[j0 + i0] + (H[j0 + i1] - H[j0 + i0]) * a + (H[j1 + i0] - H[j0 + i0]) * b : H[j1 + i1] + (H[j1 + i0] - H[j1 + i1]) * (1 - a) + (H[j0 + i1] - H[j1 + i1]) * (1 - b); return misch(TIEF, h, feldBei(x, z).g); },
    // Höhe an jeder Stelle, auch weit weg (für die runde Karte)
    fern: (x, z) => { const f = feldBei(x, z); return f.g > .02 ? misch(TIEF, rohIn(x, z, f), f.g) : TIEF; },
    oeffne() { for (const f of felder.values()) { f.g = 0; f.los = f.fertig = false; f.lauf = null; } const h = feld(0, 0); h.g = 1; if (!h.baeume) for (const _ of pflanzen(h)); if (!FE) { FE = fenster(N, ZELLE, true); GO = fenster(NG, ZG, false); } FE.ganz(0, 204); GO.ganz(0, 204); FE.neu = GO.neu = true; }
  };
  B.LAENDER.tal.PORTAL = { x: 25, z: 189, ry: -.5, nach: 'weite', bild: 'ende-weite', f: '#bfe4ff' };

  // Rechenteile für die Grafikkarte: Höhe an einer Stelle mit Wachsen, Farben ohne Naht alle 760 m
  const FT = new T.DataTexture(new Float32Array(FELDER * FELDER), FELDER, FELDER, T.RedFormat, T.FloatType), UMI = { value: new T.Vector4(0, 0, 0, 0) }; FT.magFilter = FT.minFilter = T.NearestFilter;
  const g_ = v => { const s = String(v); return s.includes('.') ? s : s + '.'; }, HOCH = `uniform sampler2D uHg,uGr;uniform vec4 uMi;
    float hoch(vec2 p){vec2 d=abs(p-uMi.xy);float m=max(d.x,d.y);if(m>${g_(GG / 2 - ZG * 2)})return ${g_(TIEF)};float g=texelFetch(uGr,ivec2(mod(floor((p-vec2(0.,${g_(MZ)}))/${g_(REG)}+.5),${g_(FELDER)})),0).r;if(g<=0.)return ${g_(TIEF)};
      float a=m<356.?textureLod(uH,p/${g_(GR)}+${(.5 + .5 / N).toFixed(6)},0.).x:0.,b=m>320.?textureLod(uHg,p/${GG.toFixed(4)}+${(.5 + .5 / NG).toFixed(6)},0.).x:0.;return mix(${g_(TIEF)},mix(a,b,smoothstep(320.,356.,m)),g);}\n`;
  const NAHTLOS = `float vp(vec2 p,float s,float z){p=mod(p+${g_(GR / 2)},${g_(GR)})-${g_(GR / 2)};vec2 k=.5*smoothstep(40.,0.,${g_(GR / 2)}-abs(p)),t=sign(p)*${g_(GR)};float a=vn(vec3(p*s,z));if(k.x>0.)a=mix(a,vn(vec3((p-vec2(t.x,0.))*s,z)),k.x);if(k.y>0.){float b=vn(vec3((p-vec2(0.,t.y))*s,z));if(k.x>0.)b=mix(b,vn(vec3((p-t)*s,z)),k.x);a=mix(a,b,k.y);}return a;}\n`;
  w.WeiteTeile = { hochU: (u, h) => Object.assign(u, { uHg: { value: GO.tex }, uGr: { value: FT }, uMi: UMI }, h ? { uH: { value: FE.tex } } : {}), HOCH, NAHTLOS, NG, ZG, get FE() { return FE; }, get GO() { return GO; } };

  // ---------- Bild: Portal und wachsende Stücke ----------
  // k: Werkzeuge aus welt.js
  function bauen(k) {
    const L = B.L, { szene, R, UZ, ZR, TEX, stoffe, hindernis } = k, P = L.PORTAL, y0 = B.hoehe(P.x, P.z), RI = 3.1, QUELL = new T.Vector3();
    // Steinring aus einzelnen Blöcken auf zwei Stufen; mobil: ein zweites Tor, das man rufen kann
    function ring(P, y0, mobil) { const gr = new T.Group(), zeig = (ge, m) => { const q = k.zeig(ge, m); gr.add(q); return q; }, g = [], c = Math.cos(P.ry), s = Math.sin(P.ry), nBl = 23, setz = q => { q.rotateY(P.ry); q.translate(P.x, y0, P.z); g.push(q); };
      for (let i = 0; i < nBl; i++) { const a = i / nBl * 6.2832, z1 = r2(i * 3.7, 2), z2 = r2(i * 5.1, 9), q = new T.BoxGeometry(.80 + z1 * .16, 2 * Math.PI * (RI + .4) / nBl * .985, .92 + z2 * .16, 2, 2, 2), p = q.attributes.position; for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * (1 - .05 * r2(j, i)), p.getY(j) * (1 - .06 * r2(j + 9, i)) * (1 + .275 * p.getX(j)), p.getZ(j) * (1 - .06 * r2(j + 3, i))); q.computeVertexNormals(); q.translate(RI + .42 + z1 * .06, 0, 0); q.rotateZ(a); q.translate(0, RI + .12, 0); setz(q); }
      for (const [r, h] of [[4.5, .12], [3.7, .3]]) { const q = new T.CylinderGeometry(r, r + .12, h + .5, 40); q.translate(0, h / 2 - .25, 0); setz(q); } zeig(k.eins(g), stoffe.quader);
      const ran = []; for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const q = new T.PlaneGeometry(1.15, 1.9 - i * .3); q.translate(e * (RI + .3 - i * .5), RI + 1.0 + i * .75, .60); setz(q); ran.push(g.pop()); } zeig(k.eins(ran), k.bildStoff('efeu'));
      if (!mobil) for (const e of [-1, 1]) hindernis.push({ x: P.x + c * e * (RI + .5), z: P.z - s * e * (RI + .5), r: .7, y: y0 });
    const spiegel = new T.Mesh(new T.CircleGeometry(RI + .08, 56), new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: { tRa: ZR, uT: UZ, tB: { value: TEX[P.bild] }, uF: { value: new T.Color(P.f) } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vU;uniform float uT;uniform sampler2D tB;uniform vec3 uF;' + R + 'void main(){vec2 p=vU*2.-1.;float r=length(p),a=atan(p.y,p.x);vec2 q=p+.035*vec2(sin(r*9.-uT*1.1),cos(r*8.-uT*.9))*(.3+r);vec3 c=texture2D(tB,q*.47+.5).rgb*1.25;float n=vn(vec3(p*3.+vec2(cos(a+r*3.),sin(a+r*3.))*1.4,uT*.22));c=mix(c,uF*1.5,clamp(smoothstep(.62,1.,r+(n-.5)*.35)*.9+.10*n,0.,1.));gl_FragColor=vec4(c,1.);}' }));
    spiegel.position.set(P.x, y0 + RI + .12, P.z); spiegel.rotation.y = P.ry; gr.add(spiegel); { const s = k.schein(P.f, 13); s.position.set(P.x, y0 + RI, P.z); s.material.opacity = .34; gr.add(s); } szene.add(gr); return gr; }
    ring(P, y0, false); let gesperrt = 0;
    // Durchs Portal geritten? Die Sperre verhindert, dass man gleich wieder zurückfällt
    const durch = (r, P, y0) => { const dx = r.x - P.x, dz = r.z - P.z, c = Math.cos(P.ry), s = Math.sin(P.ry), q = dx * c - dz * s, l = dx * s + dz * c; return Math.abs(q) < RI - .5 && Math.abs(l) < .8 && r.y > y0 - 2 && r.y < y0 + 4.5; };
    const portal = (r, dt) => { gesperrt = Math.max(0, gesperrt - dt); return !gesperrt && (durch(r, P, y0) || (ruf.an && ruf.t >= 1 && durch(r, ruf, ruf.y))); }, ruf = { an: false, t: 0, x: 0, z: 0, y: 0, ry: 0 };
    if (!L.weite) return { portal, P, tu() {}, sperre() { gesperrt = 4; } };

    // ---------- Vorrat: alles wird beim Laden einmal gebaut und danach nur noch umgestellt ----------
    const inselBoden = k.bodenStoff('insel'), efeu = k.bildStoff('efeu'), bluh = k.bildStoff('pflanzen'), laub = [0, 1, 2].map(k.laubStoff), BUNT = [null, ['#ff9a3c', '#ffb84a', '#e8703a', '#ffd257'], ['#ffd257', '#ffe98a', '#f0c040', '#fff0b0'], ['#ffffff', '#d8f0b8', '#c4e8a0', '#f3f7c8']], BLUETEN = [null, ['#ffffff', '#fff1f5', '#ffe3ec'], ['#d9c2ff', '#c8b0ff', '#ecdcff'], ['#ffc4d6', '#ffaac4', '#ffe0e8']], MAXB = 40;
    const M4 = new T.Matrix4(), QU = new T.Quaternion(), HO = v3(0, 1, 0), PO = v3(), SK = v3(), FA = new T.Color(), stelle = (ms, orte, t, y) => { orte.forEach((o, i) => { QU.setFromAxisAngle(HO, o.w); const s = o.s * Math.max(.001, t); M4.compose(PO.set(o.x, y(o), o.z), QU, SK.set(s, s * o.k, s)); for (const m of ms) m.setMatrixAt(i, M4); }); for (const m of ms) { m.count = orte.length; m.instanceMatrix.needsUpdate = true; } };
    const wald = (art, n) => { const a = k.ARTEN[art], st = new T.InstancedMesh(a.g[0], a.r, n), bl = new T.InstancedMesh(a.g[1], laub[art], n); for (const m of [st, bl]) { m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(); m.count = 1; m.setMatrixAt(0, M4.makeTranslation(0, -60, 0)); m.setColorAt(0, FA.set('#fff')); } return [st, bl]; };
    const faerbe = (ms, art, n, b, u) => { const f = b ? (art === 2 ? BLUETEN : BUNT)[b] : k.ARTEN[art].f; for (let i = 0; i < n; i++) for (const m of ms) m.setColorAt(i, m === ms[0] ? FA.set('#fff') : FA.set(f[i % f.length]).multiplyScalar(1.15 + .4 * r2(i * 3.1, u))); ms.forEach(m => { m.instanceColor.needsUpdate = true; }); };
    const steinGeo = (() => { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = .74 + .45 * r2(x * 1.7 + 3 + z * .9, y * 1.7 + z * 1.3 + 3) + .10 * r2(x * 5 + 3, y * 5 + z * 3); p.setXYZ(i, x * r, y * r * .8, z * r); } g.computeVertexNormals(); return g; })();
    // Plätze für sechsundzwanzig Felder, je Baumart ein eigener Vorrat
    const lager = [0, 1, 2].map(art => { const l = []; for (let i = 0; i < 18; i++) { const ms = wald(art, MAXB); ms.forEach(m => { m.visible = false; szene.add(m); }); l.push(ms); } return l; }), steinLager = []; for (let i = 0; i < 26; i++) { const m = new T.InstancedMesh(steinGeo, stoffe.fels, 7); m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(); m.count = 1; m.setMatrixAt(0, M4.makeTranslation(0, -60, 0)); m.visible = false; szene.add(m); steinLager.push(m); }

    // ---------- Schwebende Inseln: drei Formen, je vier Stück ----------
    const VOR = [{ h: 46, r: 25 }, { h: 63, r: 15 }, { h: 33, r: 10.5 }].map((o, q) => { Object.assign(o, { x: 0, z: 0, lokal: true, orte: [] }); const t = k.insel(o, q + 3); for (let i = 0; i < [5, 2, 1][q]; i++) { const a = i * 2.39996 + 1, d = o.r * (.6 + .16 * r2(i * 3.3, 5)), x = Math.cos(a) * d, z = Math.sin(a) * d; o.orte.push({ x, z, y: B.inselTop(o, x, z) - .1, s: .95 + .25 * r2(i, 3), k: 1, w: i * 1.7 }); } o.teile = [[t.oben, inselBoden, 1], [t.unten, stoffe.felsInsel, 1], [k.eins(t.ranken), efeu, 1], [k.eins(t.blueten), bluh, 0]]; if (q < 2) { const a = 1.15 + q * 2, ra = B.inselRand(o, a), f = k.fall(Math.cos(a) * ra, Math.sin(a) * ra, a, B.inselTop(o, Math.cos(a) * ra, Math.sin(a) * ra) - .1, o.h + 1, q ? 2 : 3.4, q ? 4.4 : 7, .55); szene.remove(f); o.fall = [f.geometry, f.material]; } return o; });
    const inselNeu = o => { const g = new T.Group(); for (const [ge, m, s] of o.teile) { const q = new T.Mesh(ge, m); q.castShadow = !!s; q.receiveShadow = true; g.add(q); } const ms = wald(2, o.orte.length); stelle(ms, o.orte, 1, q => q.y); faerbe(ms, 2, o.orte.length, 1, 3); ms.forEach(m => { m.boundingSphere = null; m.computeBoundingSphere(); m.boundingSphere.radius += 9; g.add(m); }); const f = o.fall && new T.Mesh(...o.fall); if (f) { f.visible = false; f.frustumCulled = true; g.add(f); } g.visible = false; szene.add(g); return { g, o, f }; };
    const inselLager = [0, 1, 2].map(q => [0, 1, 2, 3].map(() => inselNeu(VOR[q])));

    // ---------- Die Wolke: weicher Boden und viele Wolkenbilder, die zum Betrachter schauen ----------
    const wo = { x: 0, z: 0, h: 62, r: 23, wolke: true, lokal: true }, WN = 104, sonne = k.SONNE, wolkenKopf = 'uniform vec3 uS,uD;uniform float uW,uT;', wU = wT => ({ tRa: ZR, uT: UZ, uW: wT, uS: { value: sonne }, uD: { value: new T.Color(k.DUNST) }, tB: { value: TEX.wolke } });
    const bg = new T.InstancedBufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); bg.setIndex([0, 1, 2, 0, 2, 3]); const ball = [];
    for (let i = 0; i < WN; i++) { const a = i * 2.39996, q = i / WN, z = (n, m) => r2(i * n + .5, m); let d, y, s; if (i < 46) { d = .84 + .2 * z(1.7, 3); y = -1.9 - 2.4 * z(2.9, 1); s = 5.4 + 3.2 * z(3.7, 8); } else if (i < 92) { d = Math.sqrt((i - 46) / 46) * .86; y = -6.4 - 5.4 * (1 - d * d) * z(5.3, 2) - 1.5; s = 7 + 4 * z(4.1, 6); } else { d = .72 + .16 * z(2.2, 6); y = .1 + .5 * z(1.3, 9); s = 2.2 + 1.5 * z(6.1, 4); } ball.push({ x: Math.cos(a) * d * wo.r, y, z: Math.sin(a) * d * wo.r, s, c: i % 4, f: z(8.3, 5) < .5 ? -1 : 1, u: .55 * z(9.7, 2) }); }
    const aO = new T.InstancedBufferAttribute(new Float32Array(WN * 4), 4), aP = new T.InstancedBufferAttribute(new Float32Array(WN * 3), 3); aO.setUsage(T.DynamicDrawUsage); aP.setUsage(T.DynamicDrawUsage); bg.setAttribute('aO', aO); bg.setAttribute('aP', aP); bg.instanceCount = WN;
    const LICHT = 'vec3 li(float hoch,float f){return mix(vec3(.50,.60,.80),mix(vec3(.80,.86,.98),vec3(1.42,1.30,1.14),hoch),clamp(f,0.,1.));}';
    const boden = (() => { const p = [], u = [], ix = [], n = 56, m = 12; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, e = j / m, r = B.inselRand(wo, a) * e * 1.08, x = wo.x + Math.cos(a) * r, z = wo.z + Math.sin(a) * r; p.push(x, B.inselTop(wo, x, z) - .06 - 2.6 * sanft(.82, 1, e), z); u.push(e, 0); if (i < n && j < m) { const q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
    bg.boundingSphere = new T.Sphere(v3(0, -5, 0), 38); const wolkeNeu = () => { const wT = { value: 0 }, baelle = new T.Mesh(bg, new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: wU(wT), vertexShader: 'attribute vec4 aO;attribute vec3 aP;' + wolkenKopf + 'varying vec2 vU,vQ;varying float vA,vF,vH;void main(){float g=clamp(uW*1.55-aP.y,0.,1.);g=g*g*(3.-2.*g);vec3 m=(modelMatrix*vec4(aO.xyz,1.)).xyz;m.y+=sin(uT*.35+aO.x)*.12;vec4 p=viewMatrix*vec4(m,1.);float s=aO.w*(.35+.65*g);p.xy+=position.xy*s;vF=-p.z;vA=g*smoothstep(2.5,10.,vF);vQ=position.xy*vec2(aP.z,1.);vU=(vec2(mod(aP.x,2.),1.-floor(aP.x/2.))+vec2(position.x*aP.z,position.y)*.496+.5)*.5;vH=clamp((aO.y+position.y*aO.w*.8+9.)/12.,0.,1.);gl_Position=projectionMatrix*p;}',
      fragmentShader: wolkenKopf + 'uniform sampler2D tB;varying vec2 vU,vQ;varying float vA,vF,vH;' + LICHT + 'void main(){vec4 c=texture2D(tB,vU);float a=c.a*vA;if(a<.01)discard;vec3 f=li(vH,(c.r-.74)/.26*.55+vH*.55)*(.86+.14*c.r);gl_FragColor=vec4(mix(f,uD,smoothstep(60.,1500.,vF)),a);}' })); baelle.renderOrder = 22;
    const flaeche = new T.Mesh(boden, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, toneMapped: false, uniforms: wU(wT), vertexShader: 'varying vec3 vP,vN_;varying float vE,vF;void main(){vP=position;vN_=normal;vE=uv.x;vec4 p=modelViewMatrix*vec4(position,1.);vF=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: wolkenKopf + 'varying vec3 vP,vN_;varying float vE,vF;' + R + LICHT + 'void main(){float n=fb(vP*vec3(.22,.4,.22)),m=fb(vP*vec3(.75,1.,.75)+n*2.),e=fb(vec3((vP.xz+uS.xz*.9)*.75,vP.y)+n*2.);vec3 f=li(1.,.52+.35*n+(m-e)*1.5);float a=smoothstep(1.,.80,vE+(m-.5)*.16)*smoothstep(.55,1.,uW)*smoothstep(1.2,4.,vF);if(a<.01)discard;gl_FragColor=vec4(mix(f,uD,smoothstep(60.,1500.,vF)),a);}' })); flaeche.renderOrder = 21; const g = new T.Group(); baelle.position.y = wo.h; g.add(baelle, flaeche); g.visible = false; szene.add(g); return { g, wT }; };
    // Alle Wolken teilen sich eine Ballenliste, geordnet für die nächste Wolke
    let sortUhr = 0; const vonK = v3(); function sortiere(m) { vonK.copy(k.kamera.position).sub(m); for (const b of ball) b.d = (b.x - vonK.x) ** 2 + (b.y - vonK.y) ** 2 + (b.z - vonK.z) ** 2; ball.sort((a, b) => b.d - a.d); ball.forEach((b, i) => { aO.setXYZW(i, b.x, b.y, b.z, b.s); aP.setXYZ(i, b.c, b.u, b.f); }); aO.needsUpdate = aP.needsUpdate = true; } sortiere(v3(0, 62, 0));
    const wolkenLager = [0, 1, 2, 3, 4, 5, 6, 7].map(wolkeNeu);

    // ---------- Wachsen ----------
    const NEUES = { berg: 'Ein Berg steigt aus dem Meer', bluete: 'Eine Blüteninsel taucht auf', himmel: 'Inseln steigen in den Himmel', krater: 'Ein Bergsee taucht auf', wald: 'Eine Waldinsel taucht auf', nadel: 'Felsentürme wachsen in die Höhe', wolken: 'Wolken ziehen auf. Du kannst darauf landen', tafel: 'Ein Tafelberg steigt aus dem Meer' }, AN = 640, AUS = 860;
    const aktiv = new Set(), gesehen = new Set(), auf = new Set(), mess = { n: 0, s: 0, lang: 0, rech: 0, ende: 0 }; let luftVor = false, uhr = 0, suchUhr = 0, meldUhr = 0, texNeu = true;
    const setzG = (f, g) => { f.g = g; FT.image.data[mod(f.iz, FELDER) * FELDER + mod(f.ix, FELDER)] = g; texNeu = true; }; FT.image.data.fill(0);
    function* wachse(f, sofort) {
      if (!f.baeume) yield* pflanzen(f); f.teile = []; const mitte = v3(f.x, 25, f.z);
      for (const [art, orte, bunt] of f.baeume) { const ms = lager[art].pop(); if (!ms) continue; faerbe(ms, art, orte.length, bunt || (art === 2 ? 1 : 0), f.ix * 3 + f.iz); stelle(ms, orte, 0, () => -20); ms.forEach(m => { m.visible = true; m.boundingSphere.center.copy(mitte); m.boundingSphere.radius = f.r + 62; }); f.teile.push([ms, orte, lager[art]]); yield; }
      if (f.steine.length) { const m = steinLager.pop(); if (m) { stelle([m], f.steine, 0, () => -20); m.visible = true; m.boundingSphere.center.copy(mitte); m.boundingSphere.radius = f.r + 40; f.teile.push([[m], f.steine, steinLager]); } }
      f.oben = []; if (f.art === 'himmel') for (let q = 0; q < 3; q++) { const t = inselLager[q].pop(); if (!t) continue; const a = f.w + q * 2.2, d = q ? 62 + 18 * f.zuf(q + 40) : 12, o = { x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d, h: t.o.h, r: t.o.r, lokal: true }; t.g.position.set(o.x, -200, o.z); t.g.visible = true; f.oben.push({ t, o, la: inselLager[q], tief: o.h + o.r * 1.9 + 6, spaet: q * .12 }); }
      if (f.art === 'wolken') for (let q = 0; q < 2; q++) { const t = wolkenLager.pop(); if (!t) continue; const a = f.w + q * 3.1, o = { x: f.x + Math.cos(a) * 48, z: f.z + Math.sin(a) * 48, h: q ? 44 : 62, hr: 62, r: 23, wolke: true, lokal: true }; t.g.position.set(o.x, o.h - 62, o.z); t.g.visible = true; t.wT.value = 0; f.oben.push({ t, o, la: wolkenLager }); }
      let t = 0; const dauer = 7.5; while (t < 1) { const dt = sofort ? 1e3 : yield 'bild'; t = Math.min(1, t + dt / dauer); setzG(f, t * t * (3 - 2 * t)); const wt = sanft(.2, 1, t); for (const [ms, orte] of f.teile) stelle(ms, orte, wt, o => misch(TIEF, o.h, f.g) - .1);
        for (const e of f.oben) if (e.o.wolke) e.t.wT.value = t; else { const u = klemm((t - e.spaet) / (1 - e.spaet), 0, 1), z = klemm(1 - Math.pow(1 - u, 2.2) * (1 + 1.2 * u), 0, 1); e.t.g.position.y = -e.tief * (1 - z); } }
      f.stoss = []; for (const [ms, orte] of f.teile) for (const o of orte) if (ms.length > 1 || o.s > .9) f.stoss.push({ x: o.x, z: o.z, r: ms.length > 1 ? .6 * o.s : o.s * .95 + .3, y: o.h });
      for (const e of f.oben) { L.INSELN.push(e.o); if (e.t.f) e.t.f.visible = true; if (e.t.o) e.t.o.orte.forEach(q => f.stoss.push({ x: e.o.x + q.x, z: e.o.z + q.z, r: .5, y: q.y })); } hindernis.push(...f.stoss); f.fertig = true;
    }
    function vergehe(f) { setzG(f, 0); f.los = f.fertig = false; f.lauf = null; aktiv.delete(f); for (const [ms, , la] of f.teile || []) { ms.forEach(m => { m.visible = false; }); la.push(la === steinLager ? ms[0] : ms); } for (const e of f.oben || []) { const i = L.INSELN.indexOf(e.o); if (i >= 0) L.INSELN.splice(i, 1); e.t.g.visible = false; if (e.t.f) e.t.f.visible = false; e.la.push(e.t); auf.delete(e.o); } if (f.stoss) { const s = new Set(f.stoss); let j = 0; for (let i = 0; i < hindernis.length; i++) if (!s.has(hindernis[i])) hindernis[j++] = hindernis[i]; hindernis.length = j; } f.teile = f.oben = f.stoss = null; }
    const beginne = f => { f.los = true; aktiv.add(f); f.lauf = wachse(f); f.bild = false; };
    // Das Heimatfeld steht von Anfang an
    { const h = feld(0, 0); h.los = true; aktiv.add(h); for (const _ of wachse(h, true)); }
    function karten() { for (const o of [FE, GO]) if (o.neu) { o.neu = false; o.tex.needsUpdate = true; } if (texNeu) { texNeu = false; FT.needsUpdate = true; } UMI.value.set(FE.i * ZELLE, FE.j * ZELLE, GO.i * ZG, GO.j * ZG); } karten();

    // ---------- Tor nach Hause rufen ----------
    const zwei = ring({ x: 0, z: 0, ry: 0, bild: P.bild, f: P.f }, 0, true); zwei.visible = false;
    function rufe(r) { const a = r.w, d = 24 + r.tempo * 1.6, x = r.x - Math.sin(a) * d, z = r.z - Math.cos(a) * d, b = Math.max(0, B.boden(x, z, r.y + 3)); Object.assign(ruf, { an: true, t: 0, x, z, ry: a, y: r.luft ? Math.max(b, r.y - 2.6) : b - .25, uhr: 0 }); zwei.position.set(x, ruf.y, z); zwei.rotation.y = a; zwei.scale.setScalar(.01); zwei.visible = true; }

    // ---------- Ablauf je Bild ----------
    const sieht = (r, f) => Math.cos(Math.atan2(-(f.x - r.x), -(f.z - r.z)) - r.w) > .6;
    const suche = r => { let best = null, wert = 1e9, n = 0; for (const f of aktiv) { if (f.lauf) n++; if (Math.hypot(f.mx - r.x, f.mz - r.z) > AUS) { vergehe(f); break; } } if (n > 3) return; const ix = Math.floor(r.x / REG + .5), iz = Math.floor((r.z - MZ) / REG + .5); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const f = feld(ix + a, iz + b), d = Math.hypot(f.x - r.x, f.z - r.z); if (f.los || d > AN) continue; const s = d < 300 ? d - 2000 : sieht(r, f) ? d : d + 1000; if (s < wert) { wert = s; best = f; } } if (best) beginne(best); };
    return { portal, P, mess, ruf, rufe, sperre() { gesperrt = 4; ruf.an = false; zwei.visible = false; }, FE, GO, feldBei, aktiv, stand: () => ({ felder: aktiv.size, baut: [...aktiv].filter(f => f.lauf).length, inseln: L.INSELN.length, frei: lager.map(l => l.length) }), fertig: () => mess.s > 25,
      // nur für Prüfungen: alles ringsum sofort fertig
      sofort(x, z) { for (const f of [...aktiv]) if (Math.hypot(f.mx - x, f.mz - z) > AUS || f.lauf) vergehe(f); const l = []; const ix = Math.floor(x / REG + .5), iz = Math.floor((z - MZ) / REG + .5); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const f = feld(ix + a, iz + b); if (!f.los && Math.hypot(f.x - x, f.z - z) <= AN) l.push(f); } for (const f of l) { f.los = true; aktiv.add(f); f.lauf = null; for (const _ of wachse(f, true)); } FE.ganz(x, z); GO.ganz(x, z); karten(); },
      tu(r, dt, bild, melde) {
        uhr += dt; if (bild < .5) { mess.n++; mess.s += bild; mess.lang = Math.max(mess.lang, mess.n > 60 ? bild : 0); } const a = performance.now(), zeit = () => performance.now() - a;
        FE.ziel(r.x, r.z); GO.ziel(r.x, r.z); while (zeit() < 1.6 && FE.weiter()); while (zeit() < 1.9 && GO.weiter());
        if (uhr > .6 && (suchUhr -= dt) <= 0) { suchUhr = .35; suche(r); }
        for (const f of aktiv) if (f.lauf) { let q; if (f.bild) q = f.lauf.next(dt); else { do q = f.lauf.next(); while (!q.done && q.value !== 'bild' && zeit() < 2.6); if (q.value === 'bild' && !gesehen.has(f.art) && uhr > meldUhr && sieht(r, f)) { gesehen.add(f.art); meldUhr = uhr + 9; melde('waechst', { t: gesehen.size < 2 ? 'Die Welt wächst!' : 'Die Welt wächst weiter', u: NEUES[f.art] }); } } f.bild = q.value === 'bild'; if (q.done) f.lauf = null; }
        karten(); mess.rech = Math.max(mess.rech, zeit());
        if ((sortUhr -= dt) <= 0) { sortUhr = .2; let n = null, d = 1e9; for (const o of L.INSELN) if (o.wolke) { const e = Math.hypot(o.x - r.x, o.z - r.z); if (e < d) { d = e; n = o; } } if (n) sortiere(PO.set(n.x, n.h, n.z)); }
        if (ruf.an) { ruf.t = Math.min(1, ruf.t + dt / 1.1); ruf.uhr += dt; zwei.scale.setScalar(Math.max(.01, sanft(0, 1, ruf.t))); if (ruf.t < 1) k.spruehen(PO.set(ruf.x, ruf.y + 3, ruf.z), 5, 3.2, '#ffe6b0', 1.2, .6); if (ruf.uhr > 45 || Math.hypot(ruf.x - r.x, ruf.z - r.z) > 110) { ruf.an = false; zwei.visible = false; } }
        if (luftVor && !r.luft) for (const o of L.INSELN) if (Math.hypot(r.x - o.x, r.z - o.z) < o.r && r.y > o.h - 2) { if (o.wolke) for (let i = 0; i < 7; i++) k.spruehen(PO.set(r.x + (Math.random() - .5) * 2.4, r.y + .3, r.z + (Math.random() - .5) * 2.4), 4, 1.3, '#ffffff', 1.1, .6); if (!auf.has(o)) { auf.add(o); melde(o.wolke ? 'wolke' : 'insel'); } } luftVor = r.luft;
      } };
  }
  w.Weite = { bauen };
})(window);
