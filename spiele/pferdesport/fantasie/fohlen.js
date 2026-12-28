// Das gerettete Fohlen: Gestalt mit weichem Haar, Gang, Fressen und sein Verhalten beim Ausritt
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, klemm = (v, a, b) => v < a ? a : v > b ? b : v, wi = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Kamm des Halses vom Widerrist bis zum Schopf: Lage (z, y), dazu die Schweifrübe
  const KAMM = [[-.02, .965], [-.12, .995], [-.22, 1.085], [-.32, 1.175], [-.42, 1.25], [-.52, 1.285], [-.60, 1.265], [-.645, 1.215]];
  const amKamm = t => { const q = klemm(t, 0, .9999) * (KAMM.length - 1), i = Math.floor(q), f = q - i, a = KAMM[i], b = KAMM[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const kammHoehe = z => { if (z > KAMM[0][0]) return 9; for (let i = 0; i < KAMM.length - 1; i++) if (z >= KAMM[i + 1][0]) { const a = KAMM[i], b = KAMM[i + 1]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return 9; };
  // Bewegung in der Grafikkarte: vier Beine mit Knie, Hals und Kopf, Wippen des Rumpfs
  const BIEG = `uniform float uPh,uA,uG,uN,uK,uD,uS,uT,uW;
    void drehX(inout vec3 p,inout vec3 n,vec3 h,float a){float c=cos(a),s=sin(a);vec3 r=p-h;p=h+vec3(r.x,r.y*c-r.z*s,r.y*s+r.z*c);n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);}
    void fohlen(inout vec3 p,inout vec3 n,float haar){
      vec3 o=p;float vo=step(o.z,.1),re=step(0.,o.x);
      if(haar<.5){float bein=smoothstep(.66,.44,o.y),ph=6.2832*(uPh+mix(mix(.5,0.,re),mix(0.,.5,re),vo)*(1.-uG)+uG*mix(mix(.46,.60,re),mix(0.,.14,re),vo));
        float vor=max(0.,cos(ph)),a=sin(ph)*mix(.50,.72,uG)*uA,kn=smoothstep(.37,.27,o.y)*vor*uA*mix(1.0,1.35,uG);
        drehX(p,n,vec3(o.x,.32,vo>.5?-.24:.50),-kn);drehX(p,n,vec3(o.x,.66,vo>.5?-.24:.36),a*bein);}
      float hals=smoothstep(-.06,-.46,o.z)*smoothstep(.62,.86,o.y),kopf=smoothstep(-.44,-.60,o.z)*smoothstep(.80,.90,o.y);
      drehX(p,n,vec3(0.,1.17,-.50),kopf*(uK*.22+sin(uN*.7)*.03+uS*.30));
      drehX(p,n,vec3(0.,.90,-.16),hals*(-uK*1.05+sin(uN)*.018+uA*.035*sin(uPh*12.566)+uG*uA*.10*sin(uPh*6.2832+.6)-uS*.12));
      float d=uD*hals,c=cos(d),s=sin(d);vec3 r=p-vec3(0.,0.,-.16);p=vec3(r.x*c+r.z*s,p.y,r.z*c-r.x*s-.16);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);
      p.y+=uA*mix(abs(sin(uPh*6.2832))*.035,.05+.05*sin(uPh*6.2832),uG)*smoothstep(.05,.5,o.y);drehX(p,n,vec3(0.,.7,.1),uG*uA*.09*sin(uPh*6.2832+1.2)*smoothstep(.1,.6,o.y));
      p.y+=.004*sin(uN*1.3)*smoothstep(.5,.8,o.y);
    }\n`;
  const RAU = 'float hh_(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn_(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh_(i),hh_(i+vec3(1,0,0)),f.x),mix(hh_(i+vec3(0,1,0)),hh_(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh_(i+vec3(0,0,1)),hh_(i+vec3(1,0,1)),f.x),mix(hh_(i+vec3(0,1,1)),hh_(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  let leib = null, haarG = null;
  function leibGeo(d) {
    if (leib) return leib; const g = d.g.clone(), p = g.attributes.position, uv = g.attributes.uv, n = p.count, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(d.t.image, 0, 0, 256, 256); const b = x.getImageData(0, 0, 256, 256).data, ha = new Float32Array(n);
    // Das modellierte Haar wird zur schmalen, dunklen Unterlage; darüber wachsen die Strähnen
    for (let i = 0; i < n; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = (klemm(Math.floor(uv.getY(i) * 256), 0, 255) * 256 + klemm(Math.floor(uv.getX(i) * 256), 0, 255)) * 4, blau = b[k + 2] - b[k] > 34, h = kammHoehe(Z);
      const maehne = Y > .9 && Z < 0 && Z > -.70 && Math.abs(X) < .105 && (blau || (Y > h + .012 && Math.abs(X) < .034)), schweif = Z > .5 && Y > .24 && Math.abs(X) < .16 && (blau || Z > .59 || (Y < .82 && Math.abs(X) < .055));
      if (maehne) { ha[i] = 1; const y = Math.min(Y, h + .012 + (Y - h) * .16); p.setXYZ(i, X * (Y > h - .02 ? .55 : .9), y, Z); }
      else if (schweif) { ha[i] = 1; const az = .565 + .10 * klemm((.95 - Y) / .5, 0, 1), f = Y > .88 ? .60 : .30; p.setXYZ(i, X * f, Y < .62 ? .62 + (Y - .62) * .08 : Y > .88 ? .88 + (Y - .88) * .55 : Y, az + (Z - az) * f); } }
    g.setAttribute('aH', new T.BufferAttribute(ha, 1)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(n), 1)); g.computeVertexNormals(); g.userData.bleibt = true; return leib = g;
  }
  function haarGeo() {
    if (haarG) return haarG; let saat = 7; const z_ = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, um = (a, b) => a + (b - a) * z_(), P = [], N = [], U = [], L = [], I = [], SEG = 7, v = new T.Vector3(), t = new T.Vector3(), q = new T.Vector3(), nn = new T.Vector3();
    // Strähne: Wurzel, Verlauf als Funktion, Breite, Blick der Fläche
    const straehne = (bahn, breite, aussen, tief) => { const s = Math.floor(z_() * 6), u0 = s / 8 + .006, u1 = (s + 1) / 8 - .008, a = P.length / 3, zu = z_(), kurz = um(.80, 1); for (let i = 0; i <= SEG; i++) { const f = i / SEG; bahn(f, v); bahn(Math.min(1, f + .04), t); bahn(Math.max(0, f - .04), q); t.sub(q).normalize(); nn.copy(aussen).addScaledVector(t, -aussen.dot(t)).normalize(); q.crossVectors(t, nn).normalize(); const b = breite * (1 - .72 * f * f); for (const e of [-1, 1]) { P.push(v.x + q.x * b * e / 2, v.y + q.y * b * e / 2, v.z + q.z * b * e / 2); N.push(nn.x + q.x * e * .45, nn.y + q.y * e * .45, nn.z + q.z * e * .45); U.push(e < 0 ? u0 : u1, .10 + f * .84 * kurz); L.push(f, zu, tief); } if (i) { const k = a + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } };
    const au = new T.Vector3();
    for (let i = 0; i < 620; i++) { const f = um(0, .93), [kz, ky] = amKamm(f), [vz, vy] = amKamm(f + .03), l = Math.hypot(vz - kz, vy - ky) || 1, nz = (vy - ky) / l, ny = -(vz - kz) / l, seite = i % 3 ? -1 : 1, innen = i % 5 === 0, lang = um(.105, .175) * (.72 + .5 * Math.sin(Math.min(1, f * 1.25) * Math.PI)), kipp = innen ? um(-.5, .5) : seite * um(.75, 1.75), zieh = um(-.01, .05), wel = um(0, 6.28), x0 = um(-.012, .012) + seite * .006; au.set(seite * .9, .45, .1 * um(-1, 1));
      straehne((s, o) => { const hoch = Math.sin(Math.min(1, s * 1.1) * 2.3) * lang * (innen ? .48 : .27), weg = lang * (1 - Math.cos(s * 1.75)) * .62; o.set(x0 + kipp * weg * .74 + Math.sin(s * 5 + wel) * .006 * s, ky - .008 + ny * hoch - Math.abs(kipp) * lang * s * s * .60, kz + nz * hoch + zieh * s * s + Math.cos(s * 4 + wel) * .008 * s); }, um(.015, .027), au, innen ? .75 : 1); }
    // Schopf zwischen den Ohren
    for (let i = 0; i < 80; i++) { const x0 = um(-.024, .024), lang = um(.09, .15), kipp = um(-.35, .35), wel = um(0, 6.28); au.set(kipp * .6, .5, -.85); straehne((s, o) => { o.set(x0 + kipp * lang * s * .5 + Math.sin(s * 4 + wel) * .004, 1.268 + Math.sin(s * 2.0) * .030 - lang * s * s * .80, -.585 - lang * .60 * Math.sin(s * 1.5) - .004); }, um(.012, .022), au, 1); }
    // Schweif: kurz und buschig, aus der Rübe in weichem Bogen nach unten
    for (let i = 0; i < 460; i++) { const wk = um(-1.9, 1.9), r = Math.sqrt(z_()), lang = um(.34, .56) * (1 - .15 * r), x0 = Math.sin(wk) * .030 * r, bausch = um(.05, .115) * (.4 + .6 * r), wel = um(0, 6.28), hoeh = um(-.05, .015); au.set(Math.sin(wk), .25, Math.cos(wk) * .9 + .2);
      straehne((s, o) => { const b = Math.sin(Math.min(1, s * 1.15) * 2.4) * bausch; o.set(x0 + Math.sin(wk) * b * 1.05 + Math.sin(s * 5 + wel) * .010 * s, .955 + hoeh * .5 + .045 * Math.sin(s * 3.1) - lang * Math.pow(s, 1.25), .480 + .135 * Math.sin(Math.min(1, s * 1.7) * 1.57) + Math.cos(wk) * b * .8 + .03 * s + Math.cos(s * 4 + wel) * .008 * s); }, um(.018, .036), au, r < .5 ? .7 : 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(L, 3)); g.setIndex(I); g.userData.bleibt = true; return haarG = g;
  }
  // ---------- Gestalt ----------
  function gestalt() {
    const d = w.Nord.daten('fohlen'); if (!d) return null; const u = {}; for (const n of ['uPh', 'uA', 'uG', 'uN', 'uK', 'uD', 'uS', 'uT', 'uW']) u[n] = { value: 0 }; u.uSB = { value: w.Pferd.straehnen() }; u.uH1 = { value: new T.Color('#2f9dc0') }; u.uH2 = { value: new T.Color('#c4eefa') };
    const geo = leibGeo(d), biege = (s, haar) => { Object.assign(s.uniforms, u); s.vertexShader = BIEG + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 fP=position;' + (haar ? 'fP+=vec3(sin(uT*2.3+aL.y*9.+position.z*4.),.3*sin(uT*3.1+aL.y*7.),.6*sin(uT*1.9+aL.y*5.))*aL.x*aL.x*(.010+.030*uW);fP.z+=aL.x*aL.x*uW*.10;' : '') + 'fohlen(fP,objectNormal,' + (haar ? '1.' : '0.') + ');').replace('#include <begin_vertex>', 'vec3 transformed=fP;'); };
    const m = new T.MeshStandardMaterial({ map: d.t, roughness: .82, metalness: 0 }); m.customProgramCacheKey = () => 'fohlenleib';
    m.onBeforeCompile = s => { biege(s, false); s.vertexShader = 'attribute float aH,aS;varying float vA,vT;varying vec3 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;vA=aH;vT=aS;').replace('vec3 transformed=fP;', 'vec3 transformed=fP;vS=position;vA=aH;vT=aS;'); s.fragmentShader = 'varying float vA,vT;varying vec3 vS;uniform vec3 uH1,uH2;float gSt;\n' + RAU + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n{float n=vn_(vS*vec3(190.,60.,190.))*.6+vn_(vS*vec3(70.,24.,70.))*.4;diffuseColor.rgb*=.82+.36*n;diffuseColor.rgb=mix(diffuseColor.rgb,mix(uH1,uH2,.30)*(.40+.30*n),smoothstep(.35,.65,vA));float fl=vn_(vS*9.)*.6+vn_(vS*23.)*.4;gSt=vT*smoothstep(.02,.10,dot(diffuseColor.rgb,vec3(.33)))*smoothstep(.30,.62,fl+.12)*(1.-smoothstep(.35,.65,vA));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.20,.115)*(.7+.6*n),gSt*.72);}')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.58,.95,vT);').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*vec3(.32,.42,.55);\n#include <opaque_fragment>'); };
    const h = new T.MeshStandardMaterial({ roughness: .62, metalness: 0, side: T.DoubleSide }); h.customProgramCacheKey = () => 'fohlenhaar';
    h.onBeforeCompile = s => { biege(s, true); s.vertexShader = 'attribute vec3 aL;varying vec3 vL;varying vec2 vQ;\n' + s.vertexShader.replace('vec3 transformed=fP;', 'vec3 transformed=fP;vL=aL;vQ=uv;'); s.fragmentShader = 'varying vec3 vL;varying vec2 vQ;uniform sampler2D uSB;uniform vec3 uH1,uH2;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec3 sb=texture2D(uSB,vQ).rgb;vec2 gx=dFdx(vQ)*2048.,gy=dFdy(vQ)*2048.;float lo=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy))));if(clamp(sb.b*(1.+lo*.25),0.,1.)<.55)discard;float v=clamp(vL.x*.95+(sb.r-.5)*.5+(vL.y-.5)*.45,0.,1.);diffuseColor.rgb=mix(uH1,uH2,smoothstep(.12,.92,v))*(.62+.95*(sb.r-.18))*(.80+.36*fract(vL.y*7.3))*mix(.42,1.,smoothstep(0.,.32,vL.x))*mix(.62,1.,vL.z);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'); };
    const g = new T.Group(), a = new T.Mesh(geo, m), b = new T.Mesh(haarGeo(), h); a.castShadow = a.receiveShadow = true; b.castShadow = false; b.receiveShadow = true; g.add(a, b); g.userData.u = u; g.traverse(o => { o.frustumCulled = false; });
    const st = geo.attributes.aS;
    return { g, u, leib: a, staub: st, setzeStaub(v) { st.array.fill(v); st.needsUpdate = true; }, reinheit() { let s = 0, n = 0; for (let i = 0; i < st.count; i += 3) { s += st.array[i]; n++; } return 1 - s / n; }, weg() { g.parent && g.parent.remove(g); m.dispose(); h.dispose(); } };
  }
  // Gang aus dem Tempo: Trab bis etwa 6, darüber Galopp
  function gang(f, tempo, dt) { const u = f.u, g = klemm((tempo - 5) / 2.5, 0, 1); u.uG.value += (g - u.uG.value) * Math.min(1, dt * 5); u.uA.value += (klemm(tempo / 2.6, 0, 1) - u.uA.value) * Math.min(1, dt * 8); u.uPh.value = (u.uPh.value + dt * tempo / (tempo < 5 ? 1.15 + tempo * .12 : 1.75 + (tempo - 5) * .17)) % 1000; u.uN.value += dt * 1.5; u.uT.value += dt; u.uW.value += (klemm(tempo / 10, 0, 1) - u.uW.value) * Math.min(1, dt * 3); }

  // ---------- Begleiter beim Ausritt ----------
  const WEIT = 34;
  function begleiter(f, r) {
    const o = { x: r.x + Math.sin(r.w) * 2.6 + Math.cos(r.w) * 1.6, z: r.z + Math.cos(r.w) * 2.6 - Math.sin(r.w) * 1.6, y: r.y, w: r.w, tempo: 0, art: 'folgt', zeit: 0, k: -1, ruhe: 6, huepf: 0, luft: 0, still: 0, spur: [], gesehen: {}, ereignisse: [], nick: 0, steht: 0, seite: -1 };
    const melde = (n, v) => o.ereignisse.push({ n, v }), weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    o.kristall = () => o.art === 'fuehrt' || o.art === 'stupst' ? w.Ritt.KRISTALLE[o.k] : null;
    o.herholen = () => { const l = o.spur, q_ = l.length > 14 ? l[l.length - 14] : null, q = q_ && Math.hypot(q_[0] - r.x, q_[1] - r.z) < 14 ? q_ : null; o.x = q ? q[0] : r.x + Math.sin(r.w) * 7; o.z = q ? q[1] : r.z + Math.cos(r.w) * 7; o.y = B.boden(o.x, o.z, r.y + 2); o.w = r.w; o.tempo = r.tempo; o.art = 'folgt'; melde('da'); };
    o.schritt = dt => {
      o.zeit += dt; o.ruhe -= dt; const l = o.spur, e = l[l.length - 1]; if (!e || Math.hypot(e[0] - r.x, e[1] - r.z) > .6) { l.push([r.x, r.z]); if (l.length > 60) l.shift(); }
      const sx = Math.sin(r.w), cz = Math.cos(r.w), d = weit(o, r), pr = r.pr; o.luft = r.luft && r.fliegt ? o.luft + dt : 0; let zx, zz, blickR = null, halt = false;
      if (pr || o.luft > 1.2) { halt = true; blickR = Math.atan2(-(r.x - o.x), -(r.z - o.z)); o.art = 'folgt'; o.wartete = true; }
      else if (d > 48 || (o.wartete && d > 24)) { if (!r.luft) { o.herholen(); o.wartete = false; } halt = true; } else o.wartete = false;
      const eng = (B.L.STALL && Math.hypot(r.x - B.L.STALL.x, r.z - B.L.STALL.z) < 19) || B.imTunnel(r.x, r.z) || B.imTunnel(o.x, o.z) || B.imStall(o.x, o.z, 1.5);
      // Kristall in der Nähe: erst anstupsen, dann vorauslaufen
      if (o.art === 'folgt' && !halt && !eng && !r.luft && o.ruhe < 0) { let b = WEIT; w.Ritt.KRISTALLE.forEach((k, i) => { const a = weit(k, r); if (!r.geholt.has(i) && a < b && a > 5 && Math.abs(k.y - 1.7 - r.y) < 9 && !(o.gesehen[i] > o.zeit) && Math.abs(k.y - 1.7 - Math.max(.2, B.hoehe(k.x, k.z))) < 1) { b = a; o.k = i; } }); if (b < WEIT) { o.art = 'stupst'; o.start = o.zeit; o.nick = 0; } }
      if (o.art === 'stupst') { zx = r.x - cz * 1.15 - sx * 1.0; zz = r.z + sx * 1.15 - cz * 1.0; if (!o.nick && (Math.hypot(zx - o.x, zz - o.z) < .8 || o.zeit - o.start > 3)) { o.nick = 1; melde('stupst', o.k); } if (o.nick) { o.nick += dt * 1.1; blickR = r.w - 1.0; if (o.nick > 2) { o.art = 'fuehrt'; o.start = o.zeit; o.nick = 0; } } }
      else if (o.art === 'fuehrt') { const k = w.Ritt.KRISTALLE[o.k], a = weit(k, r); if (r.geholt.has(o.k)) { o.art = 'folgt'; o.ruhe = 9; o.huepf = 1; melde('freut'); } else if (a > 60 || o.zeit - o.start > 45) { o.art = 'folgt'; o.ruhe = 12; o.gesehen[o.k] = o.zeit + 70; } const v = Math.min(8, Math.max(0, a - 1.6)), q = a || 1; zx = r.x + (k.x - r.x) / q * v; zz = r.z + (k.z - r.z) / q * v; if (Math.hypot(zx - o.x, zz - o.z) < .7 && r.tempo < 1.5) blickR = Math.atan2(-(r.x - o.x), -(r.z - o.z)); }
      if (o.art === 'folgt') { if (eng && l.length) { const q = l[Math.max(0, l.length - 6)]; zx = q[0]; zz = q[1]; } else { const vor = r.tempo > .8 ? 3.5 : 2.2, s = o.seite * 2.3; zx = r.x + cz * s - sx * vor; zz = r.z - sx * s - cz * vor; } }
      let ziel = 0; if (!halt) { const a = Math.hypot(zx - o.x, zz - o.z); o.steht = a < 1.1 && r.tempo < .8 && !r.luft ? o.steht + dt : 0; ziel = a < .35 || (o.steht && a < 1.1) ? 0 : Math.min(19, r.tempo + (a - .35) * 1.7 * (Math.cos(wi(Math.atan2(-(zx - o.x), -(zz - o.z)) - r.w)) > -.2 || a > 3 ? 1 : -.4)); ziel = Math.max(0, ziel); if (o.tempo < .3 && ziel < .5) ziel = 0; } else o.steht += dt;
      o.tempo += klemm(ziel - o.tempo, -dt * 22, dt * 13);
      const soll = o.tempo > .5 && !halt ? Math.atan2(-(zx - o.x), -(zz - o.z)) : blickR !== null ? blickR : o.w, nahe = !halt && Math.hypot(zx - o.x, zz - o.z) < 1.4 && r.tempo > 2 ? r.w : soll; o.w += klemm(wi(nahe - o.w), -dt * 6, dt * 6) * (o.tempo > .5 || blickR !== null ? 1 : .2);
      let nx = o.x - Math.sin(o.w) * o.tempo * dt, nz = o.z - Math.cos(o.w) * o.tempo * dt; if (nahe !== soll) { const f_ = Math.min(1, dt * 1.6); nx += (zx - nx) * f_ * .6; nz += (zz - nz) * f_ * .6; }
      for (const h of r.hindernis) { if (Math.abs(h.x - nx) > 5 || Math.abs(h.z - nz) > 5 || Math.abs(h.y - o.y) > 5.5) continue; const dx = nx - h.x, dz = nz - h.z, a = Math.hypot(dx, dz), q = h.r + .32; if (a < q && a > .001) { nx += dx / a * (q - a) - dz / a * dt * o.tempo * .6; nz += dz / a * (q - a) + dx / a * dt * o.tempo * .6; } }
      { const a = Math.hypot(nx - r.x, nz - r.z), q = o.art === 'stupst' ? 1.05 : 1.5; if (a < q && a > .01) { nx += (nx - r.x) / a * (q - a); nz += (nz - r.z) / a * (q - a); } }
      o.x = nx; o.z = nz; const bo = B.boden(o.x, o.z, o.y + 1.2); o.schwimmt = bo < -.74; const y = Math.max(-.74, bo); o.y += (y - o.y) * Math.min(1, dt * (y > o.y ? 16 : 9)); if (o.huepf > 0) { o.huepf -= dt * .75; }
    };
    let kopf = 0, seit = 0, neig = 0; const p = f.g;
    o.zeige = dt => {
      const u = f.u, h = o.huepf > 0 ? Math.abs(Math.sin(o.huepf * Math.PI * 3)) * .42 : 0; gang(f, o.schwimmt ? Math.max(2.4, o.tempo) : h ? Math.max(3, o.tempo) : o.tempo, dt);
      const sx = Math.sin(o.w), cz = Math.cos(o.w), a = Math.max(-.74, B.boden(o.x - sx * .35, o.z - cz * .35, o.y + 1)), b = Math.max(-.74, B.boden(o.x + sx * .4, o.z + cz * .4, o.y + 1)); neig += (klemm(Math.atan2(a - b, .75), -.6, .6) - neig) * Math.min(1, dt * 8); p.position.set(o.x, o.y + h, o.z); p.rotation.set(neig + (h ? .12 * Math.cos(o.huepf * Math.PI * 3) : 0), o.w, 0, 'YXZ');
      // Im Stehen knabbert es am Boden oder schaut zum Pferd
      const grast = o.steht > 3 && !r.pr && o.steht % 14 < 8 ? 1 : 0, zu = o.steht && !grast ? klemm(wi(Math.atan2(-(r.x - o.x), -(r.z - o.z)) - o.w), -.9, .9) : 0; kopf += (grast * (1.32 + .05 * Math.sin(o.zeit * 9)) - kopf) * Math.min(1, dt * 2.6); seit += (zu - seit) * Math.min(1, dt * 3); u.uK.value = kopf; u.uD.value = seit; u.uS.value = o.nick ? Math.max(0, Math.sin((o.nick - 1) * Math.PI * 4)) : 0; p.visible = weit(o, r) < 90;
    };
    return o;
  }
  w.Fohlen = { gestalt, gang, begleiter };
})(window);
