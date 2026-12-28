// Zeichnung vom Galopprennen schräg von oben: Die Kamera fliegt seitlich über der Bahn mit und dreht sich mit den Bögen.
// Liest nur den Zustand der Regeln. Boden mit WebGL 1 (ohne WebGL einfarbig), alles andere auf der normalen Zeichenfläche.
(function (wurzel) {
  'use strict';
  const D = wurzel.RennDaten, B = wurzel.RennBilder, R = wurzel.Renn;
  const LINKS = 0, RECHTS = R.WERTE.breite, MITTE = RECHTS / 2;   // Meter quer zur Bahn, 0 = hinteres Geländer
  const SPRUNGWEITE = 6.6;     // Meter je Galoppsprung (16 Bilder)
  const VERSATZ = [0, 0.31, 0.63, 0.19, 0.81, 0.47];   // damit die Pferde nicht im Gleichschritt laufen
  const STAND = 5;             // Bild an der Startlinie (Hufe am Boden)
  // Kamera: so weit neben dem eigenen Pferd (sie geht nur zu einem Teil mit, FOLGT), so hoch, so viel nach vorn gedreht, so weit vor dem eigenen Pferd
  const KAMERA = { weg: 26, hoch: 14, vor: 0.30, voraus: 4, neigung: 0.42 }, FOLGT = 0.62;
  const FERNE = '#6f9a4c', HOLM = ['#fbfcfa', '#b9c2bd', '#eef1ee'];
  const VON = -120, BIS = R.FLACH.laenge + 160;

  // ---------- Verlauf der Bahn in der Welt, je Meter: Ort (x, y) und Richtung a ----------
  let wx = [], wy = [], wa = [], marke = '';
  const verlaeufe = {};
  function verlauf(st) {                                    // echte Bahnen haben ihre feste Richtung, die anderen werden gespiegelt (ri)
    const B = st.strecke, id = B.id || 'flach';
    ri = B.k ? 1 : st.richtung; marke = id + ri; kul = B.kulisse || '';
    if (!verlaeufe[id]) {
      const v = verlaeufe[id] = { x: [], y: [], a: [] };
      let x = 0, y = 0, a = 0;
      for (let s = VON; s <= BIS; s++) {
        v.x.push(x); v.y.push(y); v.a.push(a);
        const k = R.kruemmung({ richtung: 1, strecke: B }, s + 0.5), m = a + k / 2;
        x += Math.cos(m); y += Math.sin(m); a += k;
      }
    }
    wx = verlaeufe[id].x; wy = verlaeufe[id].y; wa = verlaeufe[id].a;
  }
  let kul = '';                                             // Kulisse der laufenden Bahn
  let ri = 1, PX = 0, PY = 0, PA = 0;                       // Richtung der Bögen; Ergebnis von punkt()
  function punkt(quer, s) {
    const q = Math.max(0, Math.min(wx.length - 1.001, s - VON)), i = Math.floor(q), t = q - i;
    PA = ri * (wa[i] + (wa[i + 1] - wa[i]) * t);
    PX = wx[i] + (wx[i + 1] - wx[i]) * t - quer * Math.sin(PA);
    PY = ri * (wy[i] + (wy[i + 1] - wy[i]) * t) + quer * Math.cos(PA);
  }
  // Bäume und Blumen neben der Bahn, nirgends auf einem anderen Stück der Bahn
  // Kulissen nach dem Vorbild der echten Bahn. teile: Bild, quer (Meter, negativ = hinter dem Geländer links), Anfang, Länge und Höhe in Metern.
  // wald: Waldrand entlang der ganzen Bahn. baeume: jeder wievielte Baum stehen bleibt. innen: Grasbahn neben dem Sand mit eigenem Geländer.
  // Rechts herum sieht man die Außenseite mit der Tribüne, links herum die Innenseite der Bahn.
  function reihe(namen, quer, von, bis, laengen, hoch, luecke) {      // Zuschauer in lockeren Reihen am Geländer
    const r = [];
    for (let i = 0, s = von; s < bis; i++) { const j = i % namen.length; r.push([namen[j], quer - (i * 5 % 3) * 0.8, s, laengen[j], hoch[j]]); s += laengen[j] + luecke * (1 + i * 7 % 3) / 2; }
    return r;
  }
  const KULISSEN = {
    // Köln: weiße Tribüne mit zwei Etagen und grünen Säulen am Ziel, daneben eine zweite, einfachere, davor Rasen mit Publikum, ringsum Waldrand
    park: { bilder: ['tribuene', 'tribuene2', 'wald', 'publikum', 'publikum2'], baeume: 3, wald: { quer: -24, hoch: 14, laenge: 38.7 },
      teile: [['tribuene', -15, 1146, 62, 11.7], ['tribuene2', -15, 1074, 60, 9.2], ['publikum', -6.2, 1062, 11, 2.35], ['publikum2', -7.4, 1076, 11, 2.3], ['publikum', -6.4, 1090, 11, 2.35], ['publikum2', -6.2, 1105, 11, 2.3], ['publikum2', -8.6, 1118, 11, 2.3], ['publikum', -6.2, 1122, 11, 2.35],
        ['publikum2', -6.4, 1137, 11, 2.3], ['publikum', -8.8, 1146, 11, 2.35], ['publikum', -6.2, 1152, 11, 2.35], ['publikum2', -8.6, 1163, 11, 2.3], ['publikum2', -6.2, 1167, 11, 2.3], ['publikum', -6.3, 1182, 11, 2.35], ['publikum2', -8.7, 1189, 11, 2.3], ['publikum2', -6.2, 1197, 11, 2.3], ['publikum', -6.4, 1212, 11, 2.35], ['publikum2', -6.2, 1227, 11, 2.3]] },
    // Ascot: sehr lange moderne Tribüne aus Glas mit hellem Dach auf verzweigten Stützen, Gäste mit Hut und Zylinder, Wald ringsum
    dreieck: { bilder: ['tribuene', 'wald', 'publikum', 'publikum2'], baeume: 4, wald: { quer: -26, hoch: 14, laenge: 40.9 },
      teile: [['tribuene', -14, 1098, 108, 11.4]].concat(reihe(['publikum', 'publikum2'], -5.8, 1046, 1236, [9.9, 12.3], [2.3, 2.35], 2.4)) },
    // Epsom: offene Wiesenhügel im Innenraum, am Renntag Jahrmarkt, offene Doppeldeckerbusse und Familien beim Picknick
    huegel: { bilder: ['riesenrad', 'karussell', 'bus', 'zelte', 'zelte2', 'publikum', 'publikum2'], baeume: 5,
      teile: [['bus', -11, 1028, 10, 4.5], ['bus', -11.4, 1041, 10, 4.5], ['bus', -11, 1054, 10, 4.5], ['zelte', -13, 1074, 17, 5], ['karussell', -13, 1100, 10.5, 8.5], ['riesenrad', -13.5, 1120, 11.1, 11], ['zelte2', -13, 1140, 20, 4.5], ['bus', -11, 1168, 10, 4.5], ['bus', -11.4, 1181, 10, 4.5], ['karussell', -13.5, 1204, 10.5, 8.5], ['zelte', -13, 1222, 17, 5]]
        .concat(reihe(['publikum', 'publikum2'], -5.8, 1024, 1240, [15.3, 15.6], [2.2, 2.2], 5), reihe(['publikum2', 'publikum'], -7, 330, 420, [15.6, 15.3], [2.2, 2.2], 22)) },
    // Tokio: im Innenraum Rasen, Spielplatz, Großbildwand am Ziel und der berühmte alte Baum im Bogen vor der Zielgeraden
    kirsche: { bilder: ['baum', 'spielplatz', 'bildwand', 'publikum'], baeume: 1,
      teile: [['baum', -12, 604, 15.4, 11.5], ['spielplatz', -11, 968, 11, 6.5], ['spielplatz', -13, 986, 11, 6.5], ['bildwand', -12.5, 1156, 16.5, 10]]
        .concat(reihe(['publikum'], -6, 956, 1004, [15], [2.25], 3), reihe(['publikum'], -6, 1118, 1226, [15], [2.25], 4)) },
    // Louisville: neben der Sandbahn innen eine Grasbahn, dahinter Hecken, Tulpen, ein weißer Pavillon, Anzeigetafel und Gäste mit großen Hüten
    sand: { bilder: ['pavillon', 'tafel', 'hecke', 'publikum', 'publikum2', 'wald'], baeume: 0, innen: true, wald: { quer: -32, hoch: 12, laenge: 38 },
      teile: [['tafel', -20, 1100, 27, 10], ['pavillon', -17.5, 1186, 9.9, 8]].concat(reihe(['hecke'], -13.6, 1030, 1240, [11], [1.4], 0).map(function (t) { return [t[0], -13.6].concat(t.slice(2)); }), reihe(['publikum', 'publikum2'], -15, 1040, 1180, [11.4, 12.5], [2.3, 2.3], 2), reihe(['publikum2', 'publikum'], -15, 1202, 1240, [12.5, 11.4], [2.3, 2.3], 2)) }
  };
  const pflanzen = {};
  function gaerten() {
    if (pflanzen[marke]) return pflanzen[marke];
    const alle = [];
    const setze = function (quer, s, art, hoch) {
      punkt(quer, s); const x = PX, y = PY;
      for (let i = 0; i < wx.length; i += 3) {
        const dx = x - wx[i], dy = y - ri * wy[i], a = ri * wa[i], q = -dx * Math.sin(a) + dy * Math.cos(a), l = dx * Math.cos(a) + dy * Math.sin(a);
        if (Math.abs(l) < 3 && q > LINKS - 2.2 && q < RECHTS + 2.2) return;
      }
      punkt(quer, s); alle.push({ x: x, y: y, art: art, hoch: hoch, a: PA });
    };
    const K = KULISSEN[kul];
    for (let i = 0, s = VON + 10; s < BIS - 10; i++, s += 13) {
      if (K) {                                             // einzelne Bäume auf der Wiese, nie vor oder zwischen den Teilen der Kulisse
        if (K.baeume && i % K.baeume === 0 && !K.teile.some(function (t) { return s > t[2] - 24 && s < t[2] + t[3] + 24; })) { setze(LINKS - 13 - (i * 7 % 5) * (K.wald ? 1.3 : 3), s, i % 2 ? 'baum0' : 'baum1', 7 + (i * 5 % 4) * 0.7); if (!K.wald && i % 2) setze(LINKS - 34 - (i * 11 % 7) * 4, s + 5, 'baum1', 8.5 + i % 3); }
        if (!K.wald && i % 3 === 0) setze(RECHTS + 42 + (i * 5 % 6) * 5, s + 7, 'baum0', 8.5);
        continue;
      }
      setze(LINKS - 11 - (i * 7 % 5) * 3.4, s, i % 3 ? 'baum0' : 'baum1', 7.5 + (i * 5 % 4) * 0.8);
      if (i % 2) setze(LINKS - 34 - (i * 11 % 7) * 4, s + 5, 'baum1', 8.5 + i % 3);
      if (i % 3 === 0) setze(RECHTS + 42 + (i * 5 % 6) * 5, s + 7, 'baum0', 8.5);
    }
    for (let s = VON + 10; s < BIS - 10; s += 9) { if (!K || !K.innen) setze(LINKS - 3.6, s, 'busch', 1.9); setze(RECHTS + 3.6, s + 4, 'busch', 1.9); }
    return (pflanzen[marke] = alle);
  }

  // Maße für eine Fenstergröße: F = Brennweite, s = Punkte je Meter beim eigenen Pferd (für die Bildgröße der Pferde)
  function masse(W, H) {
    const F = Math.min(W, H * 1.55) * 0.92;
    return { W: W, H: H, F: F, s: F / 24, my: H * 0.52, hz: H * 0.52 - F * Math.tan(KAMERA.neigung) };
  }
  const rund = function (a, n) { return ((a % n) + n) % n; };

  // ---------- Kamera ----------
  let kx = 0, ky = 0, ca = 1, sa = 0, F = 1, mitteX = 0, my = 0;
  const cn = Math.cos(KAMERA.neigung), sn = Math.sin(KAMERA.neigung);
  let SX = 0, SY = 0, SZ = 0;                               // Ergebnis von bild(): Stelle auf dem Bildschirm und Tiefe
  function kameraSetzen(M, x, quer) {
    let a = 0, n = 0;
    for (let i = -16; i <= 40; i += 4) { punkt(0, x + i); a += PA; n++; }    // weich gemittelt, damit sich das Bild ruhig dreht
    a = a / n + KAMERA.vor;                                  // Blick quer zur Bahn, etwas nach vorn, damit man den nächsten Bogen kommen sieht
    punkt(MITTE + (quer - MITTE) * FOLGT, x + KAMERA.voraus);
    ca = Math.cos(a); sa = Math.sin(a);                      // rechts im Bild = (ca, sa), in die Tiefe = (sa, -ca)
    kx = PX - KAMERA.weg * sa; ky = PY + KAMERA.weg * ca;
    F = M.F; mitteX = M.W / 2; my = M.my;
    return a;
  }
  function bild(x, y, h) {
    const dx = x - kx, dy = y - ky, r = dx * ca + dy * sa, t = dx * sa - dy * ca, u = KAMERA.hoch - h;
    SZ = t * cn + u * sn;
    SX = mitteX + F * r / SZ; SY = my + F * (u * cn - t * sn) / SZ;
  }
  function bahnBild(quer, s, h) { punkt(quer, s); bild(PX, PY, h); }

  // ---------- Boden mit WebGL ----------
  let gl = null, glAus = false, orte = {}, glBild = null, glCv = null;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FS = 'precision highp float;varying vec2 v;uniform vec4 k;uniform vec4 g;uniform vec2 r;uniform vec3 f;uniform sampler2D b;' +
    // k: Kamera x, y, cos, sin | g: Brennweite, Mitte y, cos und sin der Neigung | r: Bildgröße
    'void main(){float a=(v.x*r.x*.5)/g.x;float d=((.5-v.y*.5)*r.y-g.y)/g.x;float n=d*g.z+g.w;if(n<.004){gl_FragColor=vec4(f,1.);return;}' +
    'float t=' + KAMERA.hoch.toFixed(2) + '/n;float q=a*t;float w=(g.z-d*g.w)*t;vec2 o=k.xy+vec2(q*k.z+w*k.w,q*k.w-w*k.z);' +
    'vec3 c=texture2D(b,o/11.).rgb*.62+texture2D(b,o.yx/37.+.3).rgb*.38;float l=texture2D(b,o/173.).g;c*=.80+.55*l;' +
    'gl_FragColor=vec4(mix(c,f,smoothstep(45.,260.,t)*.9),1.);}';
  function glStarten() {
    glCv = document.createElement('canvas');
    gl = glCv.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!gl) { glAus = true; return; }
    glCv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); glBild = null; });
    glCv.addEventListener('webglcontextrestored', programm);
    programm();
  }
  function programm() {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (q) { const s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) glAus = true; return; }
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    'kgrf'.split('').forEach(function (n) { orte[n] = gl.getUniformLocation(p, n); });
    glBild = null;
  }
  function gras(img) {
    if (glBild === img) return;
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    cv.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const x = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (x) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    cv.width = 0; glBild = img;
  }
  function boden(c, M, U) {
    const oben = Math.max(0, Math.floor(M.hz));
    c.fillStyle = FERNE; c.fillRect(0, oben, M.W, M.H - oben);
    if (!gl && !glAus) glStarten();
    if (glAus || gl.isContextLost() || !U['renn-sattel-gras1']) return;
    const g = Math.min(1.5, c.canvas.width / M.W), b = Math.round(M.W * g), h = Math.round(M.H * g);
    if (glCv.width !== b || glCv.height !== h) { glCv.width = b; glCv.height = h; }
    gras(U['renn-sattel-gras1']);
    gl.viewport(0, 0, b, h);
    gl.uniform4f(orte.k, kx, ky, ca, sa); gl.uniform4f(orte.g, M.F, M.my, cn, sn); gl.uniform2f(orte.r, M.W, M.H);
    gl.uniform3f(orte.f, 0x6f / 255, 0x9a / 255, 0x4c / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.drawImage(glCv, 0, oben * g, b, h - oben * g, 0, oben, M.W, M.H - oben);
  }

  // Viereck auf dem Boden, quer von l bis r, längs von a bis b
  function matte(c, M, l, r, a, b, farbe) {
    const n = Math.max(1, Math.ceil((b - a) / 3)), p = [];
    let drin = false;
    for (let i = 0; i <= 2 * n + 1; i++) {
      const links = i <= n;
      bahnBild(links ? l : r, a + (b - a) * (links ? i : 2 * n + 1 - i) / n, 0);
      if (SZ < 2) return;
      if (SX > -50 && SX < M.W + 50 && SY < M.H + 50) drin = true;
      p.push(SX, SY);
    }
    if (!drin) return;
    c.fillStyle = farbe; c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.fill();
  }

  // Blühender Baum: das Laub des Baumbilds rosa umgefärbt, der Stamm bleibt
  const bluehend = {};
  function bluete(art, im) {
    if (bluehend[art] && bluehend[art].von === im) return bluehend[art].cv;
    const cv = document.createElement('canvas'), w = cv.width = im.naturalWidth, h = cv.height = im.naturalHeight, g = cv.getContext('2d');
    g.drawImage(im, 0, 0);
    try {
      const d = g.getImageData(0, 0, w, h), p = d.data;
      for (let i = 0; i < p.length; i += 4) if (p[i + 3] && p[i + 1] > p[i + 2] * 1.12 && p[i + 1] >= p[i] * 0.94) {
        const l = Math.min(1, (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 150);
        p[i] = 120 + 135 * l; p[i + 1] = 60 + 135 * l; p[i + 2] = 88 + 132 * l;
      }
      g.putImageData(d, 0, 0);
    } catch (e) { /* Bild nicht lesbar (Datei direkt geöffnet): dann bleibt der Baum grün */ }
    bluehend[art] = { von: im, cv: cv };
    return cv;
  }

  // Bild als senkrechte Wand entlang der Bahn, in schmalen Streifen, damit die Perspektive stimmt. gespiegelt: für nahtlose Wiederholung
  function wand(c, M, dinge, im, quer, s0, lang, hoch, gespiegelt, gerade, fein, wippen) {
    const n = Math.max(1, Math.round(lang / fein)), iw = im.naturalWidth, ih = im.naturalHeight;
    let ax = 0, ay = 0, bx = 0, by = 0;
    if (gerade) { punkt(quer, s0); ax = PX; ay = PY; punkt(quer, s0 + lang); bx = PX; by = PY; }
    const ort = function (t) { if (gerade) bild(ax + (bx - ax) * t, ay + (by - ay) * t, 0); else bahnBild(quer, s0 + lang * t, 0); };
    ort(0); let x0 = SX, y0 = SY, z0 = SZ;
    for (let i = 0; i < n; i++) {
      ort((i + 1) / n); const x1 = SX, y1 = SY, z1 = SZ, xa = x0, ya = y0, za = z0; x0 = x1; y0 = y1; z0 = z1;
      if (za < 6 || z1 < 6 || za > 260) continue;
      const h0 = hoch * M.F / za, h1 = hoch * M.F / z1;
      if (Math.max(xa, x1) < 0 || Math.min(xa, x1) > M.W || Math.min(ya, y1) > M.H + 20 + Math.max(h0, h1) || Math.max(ya, y1) < 0 || x1 - xa < 0.5) continue;
      dinge.push([1000 + (za + z1) / 2, function () {         // liegt immer hinter allem auf der Bahn. Trapez als Scherung in halber Höhe, dadurch bleiben die Stufen unter einem Punkt
        const q = gespiegelt ? n - 1 - i : i, h = (h0 + h1) / 2, hub = wippen ? wippen * h : 0, b = x1 - xa + 0.7, v = (h1 - h0) / 4, yl = ya + v, yr = y1 - v;
        c.save(); c.transform((gespiegelt ? -1 : 1) * b / 100, (gespiegelt ? -1 : 1) * (yr - yl) / 100, 0, 1, gespiegelt ? xa + b : xa, (gespiegelt ? yr : yl) - hub);
        c.drawImage(im, q * iw / n, 0, iw / n, ih, 0, -h, 100, h); c.restore();
      }]);
    }
  }
  function gelaender(c, M, quer, s) {                       // einfaches Geländer hinten: ein Holm, Pfosten alle 4 m
    c.strokeStyle = HOLM[0]; c.lineCap = 'round'; let x0 = 0, y0 = 0, da = false;
    for (let a = VON + Math.max(0, Math.floor((s - 60 - VON) / 4)) * 4; a < Math.min(BIS - 1, s + 170); a += 4) {
      bahnBild(quer, a, 1.1); if (SZ < 6 || SZ > 260) { da = false; continue; }
      const x = SX, y = SY, d = Math.max(1, 0.1 * M.F / SZ); bahnBild(quer, a, 0);
      if (x > -80 && x < M.W + 80) { c.lineWidth = d * 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(SX, SY); c.stroke(); if (da) { c.lineWidth = d; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke(); } }
      x0 = x; y0 = y; da = true;
    }
    c.lineCap = 'butt';
  }
  function kulisse(c, M, st, U, dinge, s, uhr) {
    const K = KULISSEN[kul], hol = function (n) { return U['kulisse-' + kul + '-' + n]; }, W = K.wald, L = W && W.laenge;
    const w = W && hol('wald'), jubel = st.pferde.some(function (p) { return p.zeit !== null || p.x > st.strecke.laenge - 120; });
    if (w) for (let i = Math.max(0, Math.floor((s - 70 - VON) / L)); VON + i * L < Math.min(BIS, s + 150); i++) wand(c, M, dinge, w, K.wald.quer, VON + i * L, L, K.wald.hoch, i % 2 === 1, false, 4);
    if (K.innen) {                                          // Grasbahn mit Mähstreifen und weißem Geländer
      for (let a = VON + Math.max(0, Math.floor((s - 60 - VON) / 8)) * 8; a < Math.min(BIS - 8, s + 170); a += 8) matte(c, M, -12, -1.6, a, a + 8, rund(a / 8, 2) < 1 ? 'rgba(196,232,120,0.26)' : 'rgba(40,96,30,0.16)');
      dinge.push([999, function () { matte(c, M, -12.35, -12, s - 60, Math.min(BIS - 1, s + 170), 'rgba(16,36,12,0.30)'); gelaender(c, M, -12.2, s); }]);
    }
    K.teile.forEach(function (t, i) {
      const im = hol(t[0]); if (!im || t[2] > s + 170 || t[2] + t[3] < s - 60) return;
      const leute = t[0].indexOf('publikum') === 0;
      if (leute || t[0] === 'hecke') matte(c, M, t[1] - 0.25, t[1] + 0.3, t[2], t[2] + t[3], 'rgba(16,36,12,0.32)');
      else if (t[0].indexOf('tribuene') === 0) matte(c, M, t[1] - 0.5, t[1] + 3.2, t[2] - 3, t[2] + t[3] + 3, 'rgba(205,194,170,0.92)');      // Weg vor der Tribüne
      else matte(c, M, t[1] - 1.6, t[1] + 0.5, t[2] + t[3] * 0.06, t[2] + t[3] * 1.02, 'rgba(16,36,12,0.30)');
      wand(c, M, dinge, im, t[1], t[2], t[3], t[4], false, true, leute ? 3.7 : 2, leute && jubel ? 0.05 * Math.abs(Math.sin(uhr * 6 + i * 1.7)) : 0);
    });
  }

  const lage = R.lage;
  // Kleine Karte links oben: der ganze Verlauf mit allen Pferden, nur bei echten Bahnen
  function karte(c, M, st, xs, boegen) {
    const n = st.strecke.laenge - VON, runde = st.strecke.rund, tx = runde ? wx : wx.slice(-VON, n + 1), ty = runde ? wy : wy.slice(-VON, n + 1);
    const x0 = Math.min.apply(null, tx), x1 = Math.max.apply(null, tx), y0 = Math.min.apply(null, ty), y1 = Math.max.apply(null, ty);
    const m = Math.min(Math.min(M.W * 0.2, 210) / (x1 - x0), M.H * 0.26 / (y1 - y0)), ox = 26 - x0 * m, oy = 112 - y0 * m, i = function (x) { return Math.max(0, Math.min(wx.length - 1, Math.round(x - VON))); };
    c.fillStyle = 'rgba(20,52,34,0.62)'; c.beginPath(); c.rect(12, 98, (x1 - x0) * m + 28, (y1 - y0) * m + 28); c.fill();
    c.lineJoin = c.lineCap = 'round'; c.lineWidth = 6;
    if (runde) { c.strokeStyle = 'rgba(244,241,220,0.35)'; c.beginPath(); for (let s = 0; s < 1472; s += 6) c.lineTo(ox + wx[s] * m, oy + wy[s] * m); c.closePath(); c.stroke(); }     // der Teil der Runde, der nicht geritten wird
    c.strokeStyle = '#f4f1dc'; c.beginPath();
    for (let s = -VON; s <= n; s += 6) c.lineTo(ox + wx[s] * m, oy + wy[s] * m);
    c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#d2263c'; c.fillRect(ox + wx[n] * m - 3, oy + wy[n] * m - 9, 6, 18);
    c.font = '600 11px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(20,52,34,0.8)'; c.lineWidth = 3;
    c.strokeText('© OpenStreetMap-Mitwirkende', 14, (y1 - y0) * m + 131); c.fillText('© OpenStreetMap-Mitwirkende', 14, (y1 - y0) * m + 131);
    st.pferde.slice().reverse().forEach(function (p) {
      const j = i(xs[p.nr]), ich = p.nr === st.ich;
      c.beginPath(); c.arc(ox + wx[j] * m, oy + wy[j] * m, ich ? 7 : 4.5, 0, 7);
      c.fillStyle = 'rgb(' + boegen[p.nr].trikot.farbe.join(',') + ')'; c.fill(); c.strokeStyle = ich ? '#ffc828' : '#fff'; c.lineWidth = ich ? 3 : 1.5; c.stroke();
    });
  }
  function bildNr(nr, x) {
    if (x <= 0) return STAND;
    return Math.floor(rund(STAND / D.bilder + x / SPRUNGWEITE + VERSATZ[nr] * Math.min(1, x / 8), 1) * D.bilder) % D.bilder;
  }

  // Luftstreifen hinter dem Pferd davor, in dessen Windschatten man läuft
  function streifen(c, s, x, y, t) {
    c.lineCap = 'round'; c.lineWidth = Math.max(2, 0.05 * s);
    for (let i = 0; i < 7; i++) {
      const phase = rund(t * 2.2 + i * 0.37, 1);
      const xa = x - phase * 2.6 * s, ya = y - (0.35 + (i * 0.29) % 1.6) * s;
      c.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - phase)).toFixed(3) + ')';
      c.beginPath(); c.moveTo(xa, ya); c.lineTo(xa - (0.5 + (i % 3) * 0.25) * s, ya); c.stroke();
    }
    c.lineCap = 'butt';
  }
  // Pfeil über einer Reiterin: golden = du, blau = das andere Gerät
  function pfeil(c, f, uhr, farbe, rand) {
    const g = Math.max(9, 0.3 * f.s), mx = f.x + 0.62 * f.b, y = f.y - 0.1 * f.s + 0.08 * f.s * Math.sin(uhr * 5);
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(mx - g, y - 1.3 * g); c.lineTo(mx + g, y - 1.3 * g); c.lineTo(mx, y); c.closePath();
    c.fillStyle = farbe; c.fill();
    c.strokeStyle = rand; c.lineWidth = Math.max(2, g * 0.2); c.stroke();
  }

  // st: Zustand, rest: Zeit seit dem letzten Rechenschritt, uhr: laufende Zeit für Effekte
  // versatz (nur zu zweit): je Pferd { x, l }, kleine Verschiebung, die weich verschwindet
  function zeichnen(c, M, L, st, rest, uhr, versatz) {
    const laenge = st.strecke.laenge, U = B.umgebung(), W = M.W, H = M.H;
    const xs = st.pferde.map(function (p) { return p.x + p.v * (p.zeit === null ? R.bogenFaktor(st, p) : 1) * rest + (versatz ? versatz[p.nr].x : 0); });
    verlauf(st);
    const querVon = function (p) { return lage(p) + (versatz ? versatz[p.nr].l : 0); };
    const a = kameraSetzen(M, xs[st.ich], querVon(st.pferde[st.ich]));
    c.imageSmoothingQuality = 'medium';
    // Himmel und Landschaft am Horizont, die Breite hängt nur vom Bildschirm ab
    const f = U['renn-sattel-fern_park'];
    let fx = 0, fb = 0;
    c.fillStyle = '#cfd9de'; c.fillRect(0, 0, W, Math.max(0, M.hz) + 1);
    if (f && M.hz > 1) {
      const hoch = M.F * 0.20; fb = hoch * f.naturalWidth / (f.naturalHeight * 0.787);
      fx = -rund(a * M.F, 2 * fb);
      for (let i = 0; fx + i * fb < W; i++) {
        const x = fx + i * fb; if (x + fb < 0) continue;
        c.save(); if (i & 1) { c.translate(2 * x + fb, 0); c.scale(-1, 1); }
        c.drawImage(f, 0, 0, f.naturalWidth, f.naturalHeight * 0.787, x - 0.5, M.hz - hoch, fb + 1, hoch + 1); c.restore();
      }
    }
    boden(c, M, U);
    // Bahn: helleres Geläuf mit Mähstreifen
    for (let s = VON; s < BIS - 8; s += 8) matte(c, M, LINKS, RECHTS, s, s + 8, st.strecke.sand ? (rund(s / 8, 2) < 1 ? 'rgba(212,172,124,0.86)' : 'rgba(205,164,114,0.86)') : rund(s / 8, 2) < 1 ? 'rgba(214,240,140,0.22)' : 'rgba(150,196,84,0.10)');
    matte(c, M, LINKS, RECHTS, -0.15, 0.15, 'rgba(248,248,245,0.8)');
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) matte(c, M, LINKS + (RECHTS - LINKS) * i / 20, LINKS + (RECHTS - LINKS) * (i + 1) / 20, laenge + j * 0.8, laenge + j * 0.8 + 0.8, (i + j) & 1 ? '#23262a' : '#fafaf6');

    const dinge = [];
    if (kul) kulisse(c, M, st, U, dinge, xs[st.ich], uhr);
    gaerten().forEach(function (g) {
      bild(g.x, g.y, 0);
      if (SZ < 6 || SZ > 330 || (g.art !== 'busch' && SZ < 33)) return;
      let im = U['renn-sattel-' + g.art]; if (!im) return;
      const k = M.F / SZ, h = g.hoch * k * (g.art === 'busch' ? 1 : 1.05), b = h * im.naturalWidth / im.naturalHeight, x = SX, y = SY;
      if (x + b / 2 < 0 || x - b / 2 > W || y - h > H) return;
      if (st.strecke.blueten && g.art !== 'busch') im = bluete(g.art, im);
      const blass = g.art === 'busch' ? 1 : Math.min(1, (SZ - 33) / 5);
      dinge.push([SZ, function () {
        c.globalAlpha = blass;
        if (g.art !== 'busch') { c.fillStyle = 'rgba(20,44,16,0.30)'; c.beginPath(); c.ellipse(x + b * 0.12, y - h * 0.02, b * 0.38, b * 0.13, 0, 0, 7); c.fill(); }
        if (g.art === 'busch') {                             // das Beet liegt längs der Bahn: in der Breite verkürzt und mitgeneigt
          bild(g.x - 2 * Math.cos(g.a), g.y - 2 * Math.sin(g.a), 0); const ax = SX, ay = SY;
          bild(g.x + 2 * Math.cos(g.a), g.y + 2 * Math.sin(g.a), 0); const bx = SX, by = SY, q = bx < ax ? -1 : 1;
          c.save(); c.transform((bx - ax) * q / 100, (by - ay) * q / 100, 0, 1, x, y); c.drawImage(im, -50, -h * 0.96, 100, h); c.restore();
        } else c.drawImage(im, x - b / 2, y - h * 0.96, b, h);
        c.globalAlpha = 1;
      }]);
    });
    // Geländer in Stücken von 4 m
    [LINKS, RECHTS].forEach(function (quer) {
      for (let s = VON; s < BIS - 4; s += 4) {
        bahnBild(quer, s, 1.15); if (SZ < 3 || SZ > 300) continue;
        const x0 = SX, y0 = SY, z = SZ, k = M.F / SZ;
        bahnBild(quer, s + 4, 1.15); if (SZ < 3) continue;
        const x1 = SX, y1 = SY;
        if (Math.max(x0, x1) < -5 || Math.min(x0, x1) > W + 5 || Math.min(y0, y1) > H) continue;
        bahnBild(quer, s, 0); const fuss = SY, fussX = SX;
        dinge.push([(z + SZ) / 2 + (quer === LINKS ? 1.8 : -1.8), function () {       // hinten immer hinter, vorn immer vor den Pferden
          const d = Math.max(1, 0.11 * k);
          if (z < 150) { c.strokeStyle = 'rgba(18,40,14,0.28)'; c.lineWidth = d; c.beginPath(); c.moveTo(x0 + 0.35 * k, fuss); c.lineTo(x1 + 0.35 * k, fuss + y1 - y0); c.stroke(); c.fillStyle = HOLM[2]; c.fillRect(fussX - d * 0.4, y0, d * 0.8, fuss - y0); }
          c.lineCap = 'round'; c.strokeStyle = HOLM[1]; c.lineWidth = d * 1.25; c.beginPath(); c.moveTo(x0, y0 + d * 0.35); c.lineTo(x1, y1 + d * 0.35); c.stroke();
          c.strokeStyle = HOLM[0]; c.lineWidth = d; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.lineCap = 'butt';
        }]);
      }
    });
    // Zielbogen: zwei Pfosten, dazwischen das Banner
    const ecke = function (q, h) { bahnBild(q, laenge, h); return [SX, SY, SZ]; };
    const zl = ecke(LINKS, 0), zr = ecke(RECHTS, 0);
    if (zr[2] > 3 && zl[2] < 300) {
      const lo = ecke(LINKS, 5.4), lu = ecke(LINKS, 4.2), ro = ecke(RECHTS, 5.4), ru = ecke(RECHTS, 4.2);
      const pf = function (u, o) { const d = Math.max(2, 0.24 * M.F / u[2]); c.fillStyle = '#f8f8f2'; c.fillRect(o[0] - d / 2, o[1], d, u[1] - o[1]); };
      dinge.push([zl[2], function () { pf(zl, lo); }]);
      dinge.push([zr[2] - 0.2, function () {
        pf(zr, ro);
        c.fillStyle = '#8b1f38'; c.beginPath(); c.moveTo(lo[0], lo[1]); c.lineTo(ro[0], ro[1]); c.lineTo(ru[0], ru[1]); c.lineTo(lu[0], lu[1]); c.fill();
        c.strokeStyle = '#f2d27a'; c.lineWidth = 2; c.stroke();
        const x = (lo[0] + ru[0]) / 2, y = (lo[1] + ru[1]) / 2, b = (ro[0] - lo[0]) / 100, h = (lu[1] - lo[1] + ru[1] - ro[1]) / 2;
        c.save(); c.transform(b, (ro[1] - lo[1]) / 100, 0, 1, x, y); c.scale(1 / Math.max(b, 0.2), 1);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.max(4, h * 0.72) + 'px system-ui, sans-serif'; c.fillText('ZIEL', 0, 0); c.restore();
      }]);
    }
    const boegen = B.pferde();
    const feld = [];                                         // wo jedes Pferd auf dem Bildschirm steht
    let ich = null, anderes = null;
    st.pferde.forEach(function (p) {
      const bo = boegen && boegen[p.nr];
      if (!bo) return;
      const quer = querVon(p), x = xs[p.nr];
      bahnBild(quer, x - 3.2, 0); const hx = SX, hy = SY;
      bahnBild(quer, x - 0.6, 0); const vx = SX, vy = SY;
      bahnBild(quer, x - 1.9, 0); if (SZ < 3) return;
      const mx = SX, unten = SY, z = SZ, k = M.F / z;
      const dreh = Math.max(-0.5, Math.min(0.5, Math.atan2(vy - hy, Math.max(1, vx - hx)) * 0.8)), schmal = Math.max(0.72, Math.min(1, Math.cos(PA - Math.atan2(sa, ca))));
      const m = k / D.pixelJeMeter * 1.04, b = D.zelle[0] * m * schmal, h = D.zelle[1] * m, links = b * 0.5, boden = bo.pferd.boden * m;
      const e = { x: mx - links, y: unten - boden, b: b, h: h, s: k, nx: vx + 0.6 * k, g: unten };
      feld[p.nr] = { x: mx, y: unten };
      if (p.nr === st.ich) ich = e; else if (p.mensch) anderes = e;
      if (mx + b < 0 || mx - b > W) return;
      dinge.push([z, function () {
        c.save(); c.translate(mx, unten); c.rotate(dreh);
        c.fillStyle = 'rgba(14,36,14,0.40)'; c.beginPath(); c.ellipse(0.25 * k, 0, 1.75 * k * schmal, 0.42 * k, 0, 0, 7); c.fill();
        const i = bildNr(p.nr, x);
        c.drawImage(bo.cv, (i % D.spalten) * bo.zb, Math.floor(i / D.spalten) * bo.zh, bo.zb, bo.zh, -links, -boden, b, h);
        c.restore();
      }]);
    });
    dinge.sort(function (p, q) { return q[0] - p[0]; });
    dinge.forEach(function (d) { d[1](); });
    if (st.wind && ich) streifen(c, ich.s, ich.nx + 0.3 * ich.s, ich.g, uhr);
    if (anderes) pfeil(c, anderes, uhr, '#4fb4ff', '#123a5c');
    if (ich) pfeil(c, ich, uhr, '#ffc828', '#5a3c14');
    if (st.strecke.k && boegen) karte(c, M, st, xs, boegen);
    return { ich: ich, anderes: anderes, feld: feld, dreht: a, landschaft: { x: fx, breite: fb }, boden: gl && !glAus ? 'webgl' : 'einfach' };
  }
  function freigeben() { if (glCv) glCv.width = glCv.height = 1; }

  wurzel.RennBild = { KULISSEN: KULISSEN, masse: masse, landschaft: function () { return null; }, zeichnen: zeichnen, freigeben: freigeben, lage: lage, SPRUNGWEITE: SPRUNGWEITE };
})(this);
