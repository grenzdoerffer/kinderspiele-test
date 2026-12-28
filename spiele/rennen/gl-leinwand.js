// Schnelle Leinwand: versteht dieselben Malbefehle wie eine gewoehnliche 2D-Leinwand, malt aber mit dem Grafikchip (WebGL 2).
// Alle Flaechen eines Bildes werden gesammelt und in wenigen grossen Paketen uebergeben, alle Bilder liegen im Grafikspeicher.
// Der Zeichencode der Welten bleibt dadurch gleich. Nach jedem Bild muss fertig() aufgerufen werden.
// Mindestversion: Safari ab 15 (WebGL 2). Aeltere Geraete, Fehler oder ein Verlust des Grafikspeichers: zeichnen.js nimmt die 2D-Leinwand.
// Kann: Wege (Linien, Bogen), fill (auch evenodd), stroke, clip, Muster (wiederholt), Verlaeufe, drawImage, 'source-over' und 'lighter'.
// Kann nicht: Text, Schatten, getImageData, andere Mischarten.
(function () {
  'use strict';
  var Rennen = window.Rennen, JE = 6, HOECHST = 60000;      // Werte je Ecke; Ecken je Paket
  var VS = '#version 300 es\nin vec2 p;in vec2 t;in vec4 f;in vec4 w;uniform vec2 g;out vec2 v;out vec4 c;out vec4 a;void main(){v=t;c=f;a=w;gl_Position=vec4(p.x*g.x-1.,1.-p.y*g.y,0.,1.);}';
  // a.x: 1 = mit Bild, 0 = nur Farbe; a.y: 1 = Licht dazugeben ('lighter')
  var FS = '#version 300 es\nprecision highp float;in vec2 v;in vec4 c;in vec4 a;uniform sampler2D b;out vec4 o;void main(){vec4 x=texture(b,v,-.4);vec4 r=mix(vec4(c.rgb*c.a,c.a),x*c.a,a.x);o=vec4(r.rgb,r.a*(1.-a.y));}';

  var farben = {}, farbenZahl = 0, farbTest = null;
  function farbe(s) {                                        // Text zu [r, g, b, a], gemerkt
    var f = farben[s], m;
    if (f) return f;
    if (farbenZahl > 6000) { farben = {}; farbenZahl = 0; }
    if ((m = /^#([0-9a-f]{6})$/i.exec(s))) { m = parseInt(m[1], 16); f = [m >> 16, m >> 8 & 255, m & 255, 1]; }
    else if ((m = /^rgba?\(([^)]+)\)$/.exec(s))) { m = m[1].split(','); f = [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1]; }
    if (!f || f.some(isNaN)) {                               // seltene Schreibweisen: der Browser rechnet um
      farbTest = farbTest || document.createElement('canvas').getContext('2d');
      farbTest.fillStyle = '#000'; farbTest.fillStyle = s; m = farbTest.fillStyle;
      f = m === s ? [0, 0, 0, 1] : farbe(m);
    }
    farbenZahl++;
    return (farben[s] = f);
  }

  function Verlauf(rund, w) { this.rund = rund; this.w = w; this.stufen = []; }
  Verlauf.prototype.addColorStop = function (o, f) { this.stufen.push([o, farbe(f), f]); this.stufen.sort(function (a, b) { return a[0] - b[0]; }); };
  function Muster(bild) { this.bild = bild; }

  function Stift(leinwand, gl) {
    this.canvas = leinwand; this.gl = gl;
    this.puffer = new ArrayBuffer(HOECHST * JE * 4); this.F = new Float32Array(this.puffer); this.U = new Uint32Array(this.puffer);
    this.n = 0; this.pakete = []; this.stapel = []; this.sub = []; this.bilder = new Map(); this.schnitte = [];
    this.statistik = { ecken: 0, pakete: 0 };
    this.grund();
    this.einrichten();
  }
  var P = Stift.prototype;

  P.grund = function () {
    this.m = [1, 0, 0, 1, 0, 0]; this.fillStyle = this.strokeStyle = '#000'; this.globalAlpha = 1; this.lineWidth = 1;
    this.lineCap = 'butt'; this.lineJoin = 'miter'; this.globalCompositeOperation = 'source-over'; this.imageSmoothingEnabled = true; this.imageSmoothingQuality = 'low';
  };
  P.einrichten = function () {
    var gl = this.gl, i;
    function sh(art, q) { var s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('GL: ' + gl.getProgramInfoLog(pr));
    gl.useProgram(pr); this.masse = gl.getUniformLocation(pr, 'g');
    this.ringe = [];                                         // drei Puffer im Wechsel: der Chip liest noch, waehrend wir schon schreiben
    for (i = 0; i < 3; i++) {
      var vao = gl.createVertexArray(), b = gl.createBuffer();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, this.puffer.byteLength, gl.DYNAMIC_DRAW);
      [['p', 2, gl.FLOAT, false, 0], ['t', 2, gl.FLOAT, false, 8], ['f', 4, gl.UNSIGNED_BYTE, true, 16], ['w', 4, gl.UNSIGNED_BYTE, true, 20]].forEach(function (o) {
        var l = gl.getAttribLocation(pr, o[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, o[1], o[2], o[3], JE * 4, o[4]);
      });
      this.ringe.push([vao, b]);
    }
    this.ring = 0;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    this.schraeg = gl.getExtension('EXT_texture_filter_anisotropic');
    this.weiss = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.weiss);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    // Gemalt wird in ein eigenes Bild (vierfach geglaettet) und von dort auf die Leinwand. So laesst sich die Schaerfe von Bild zu Bild
    // stufenlos aendern, ohne dass die Leinwand oder ein Bild neu angelegt wird.
    this.endPr = gl.createProgram();
    gl.attachShader(this.endPr, sh(gl.VERTEX_SHADER, '#version 300 es\nuniform vec2 s;out vec2 v;void main(){vec2 q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);v=q*s;gl_Position=vec4(q*2.-1.,0.,1.);}'));
    gl.attachShader(this.endPr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;uniform sampler2D b;uniform vec2 h;out vec4 o;void main(){o=vec4(texture(b,min(v,h)).rgb,1.);}')); gl.linkProgram(this.endPr);
    if (!gl.getProgramParameter(this.endPr, gl.LINK_STATUS)) throw new Error('GL: Ausgabe');
    this.endS = gl.getUniformLocation(this.endPr, 's'); this.endH = gl.getUniformLocation(this.endPr, 'h'); this.leer = gl.createVertexArray(); this.pr = pr;
    this.schaerfe = 1; this.ziel = 1; this.regel = { grenze: 1, n: 0, werte: [], ruhe: 0, versuche: 0, fest: false, tief: 1 };
    this.neu();
  };

  P.flaechen = function (B, H) {                             // Zwischenbild in Leinwandgroesse
    var gl = this.gl, f = this.zw, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    if (f && f.B === B && f.H === H) return f;
    if (f) { gl.deleteFramebuffer(f.roh); gl.deleteFramebuffer(f.glatt); gl.deleteRenderbuffer(f.r); gl.deleteRenderbuffer(f.s); gl.deleteTexture(f.t); }
    f = this.zw = { B: B, H: H, roh: gl.createFramebuffer(), glatt: gl.createFramebuffer(), r: gl.createRenderbuffer(), s: gl.createRenderbuffer(), t: gl.createTexture() };
    gl.bindRenderbuffer(gl.RENDERBUFFER, f.r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, B, H);
    gl.bindRenderbuffer(gl.RENDERBUFFER, f.s); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH24_STENCIL8, B, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.roh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, f.r); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, f.s);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('GL: Zwischenbild');
    gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, B, H);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (o) { gl.texParameteri(gl.TEXTURE_2D, o[0], o[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.glatt); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0);
    return f;
  };

  // Schaerfe nachfuehren (einmal je Bild, dt in Sekunden). ziel: Vorgabe der Stelle (im Tunnel wird vieles uebermalt: weniger).
  // Kommen trotzdem Bilder zu spaet, sinkt die Grenze; laeuft es laenger ruhig, steigt sie vorsichtig wieder (hoechstens dreimal).
  P.regeln = function (dt) {
    var R = this.regel, w, mitte, spaet, soll;
    if (dt > 0 && dt < 0.1) R.werte.push(dt * 1000);
    if (R.werte.length >= 30) {
      w = R.werte.sort(function (a, b) { return a - b; }); mitte = w[15]; spaet = w.filter(function (x) { return x > Math.max(20, mitte * 1.5); }).length; R.werte = [];
      if (!R.fest && (mitte > 20 || spaet >= 4)) {
        if (R.grenze <= 0.5) { if (mitte > 20 && ++R.n > 2) { R.fest = true; R.grenze = 0.8; } }       // hilft nicht (Stromsparmodus): mittlere Schaerfe behalten
        else R.grenze = Math.max(0.5, R.grenze - 0.1);
        R.ruhe = 0;
      } else if (!spaet && ++R.ruhe >= 12 && R.grenze < 1 && !R.fest && R.versuche < 3) { R.grenze = Math.min(1, R.grenze + 0.1); R.ruhe = 0; R.versuche++; }
    }
    soll = Math.min(this.ziel, R.grenze);
    this.schaerfe += Math.max(-0.008, Math.min(0.004, soll - this.schaerfe));          // unmerklich: hoechstens 0,8 % je Bild
    R.tief = Math.min(R.tief, this.schaerfe);
  };

  // --- Zustand ---
  var FELDER = ['fillStyle', 'strokeStyle', 'globalAlpha', 'lineWidth', 'lineCap', 'lineJoin', 'globalCompositeOperation'];
  P.save = function () { var s = { m: this.m.slice(), k: this.schnitte.length }, i; for (i = 0; i < FELDER.length; i++) s[FELDER[i]] = this[FELDER[i]]; this.stapel.push(s); };
  P.restore = function () {
    var s = this.stapel.pop(), i; if (!s) return;
    this.m = s.m; for (i = 0; i < FELDER.length; i++) this[FELDER[i]] = s[FELDER[i]];
    if (s.k < this.schnitte.length) { this.schnitte.length = s.k; this.paket('zurueck', s.k); this.n4(0, 0, this.canvas.width, 0, this.canvas.width, this.canvas.height, 0, this.canvas.height); this.paket('normal', s.k); }
  };
  P.setTransform = function (a, b, c, d, e, f) { var m = this.m; m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e; m[5] = f; };
  P.resetTransform = function () { this.setTransform(1, 0, 0, 1, 0, 0); };
  P.transform = function (a, b, c, d, e, f) { var m = this.m, A = m[0], B = m[1], C = m[2], D = m[3]; m[4] += A * e + C * f; m[5] += B * e + D * f; m[0] = A * a + C * b; m[1] = B * a + D * b; m[2] = A * c + C * d; m[3] = B * c + D * d; };
  P.translate = function (x, y) { this.transform(1, 0, 0, 1, x, y); };
  P.scale = function (x, y) { this.transform(x, 0, 0, y, 0, 0); };
  P.rotate = function (w) { var c = Math.cos(w), s = Math.sin(w); this.transform(c, s, -s, c, 0, 0); };
  P.getTransform = function () { var m = this.m; return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; };
  P.createPattern = function (bild) { return new Muster(bild); };
  P.createLinearGradient = function (a, b, c, d) { return new Verlauf(false, [a, b, c, d]); };
  P.createRadialGradient = function (a, b, c, d, e, f) { return new Verlauf(true, [a, b, c, d, e, f]); };

  // --- Wege: gleich in Bildpunkten gemerkt, als flache Listen x, y, x, y ... ---
  P.beginPath = function () { this.sub = []; };
  P.moveTo = function (x, y) { var m = this.m; this.sub.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]); };
  P.lineTo = function (x, y) { var m = this.m, l = this.sub[this.sub.length - 1]; if (!l || l.zu) { this.moveTo(x, y); return; } l.push(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]); };
  P.closePath = function () { var l = this.sub[this.sub.length - 1]; if (l) l.zu = true; };
  P.rect = function (x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); };
  P.quadraticCurveTo = function (cx, cy, x, y) {
    var m = this.m, l = this.sub[this.sub.length - 1], i, t, u, N = 10; if (!l) { this.moveTo(cx, cy); l = this.sub[0]; }
    var ax = l[l.length - 2], ay = l[l.length - 1], bx = m[0] * cx + m[2] * cy + m[4], by = m[1] * cx + m[3] * cy + m[5], ex = m[0] * x + m[2] * y + m[4], ey = m[1] * x + m[3] * y + m[5];
    for (i = 1; i <= N; i++) { t = i / N; u = 1 - t; l.push(u * u * ax + 2 * u * t * bx + t * t * ex, u * u * ay + 2 * u * t * by + t * t * ey); }
  };
  P.bezierCurveTo = function (x1, y1, x2, y2, x, y) {
    var m = this.m, l = this.sub[this.sub.length - 1], i, t, u, N = 14; if (!l) { this.moveTo(x1, y1); l = this.sub[0]; }
    function X(a, b) { return m[0] * a + m[2] * b + m[4]; } function Y(a, b) { return m[1] * a + m[3] * b + m[5]; }
    var a = l[l.length - 2], b = l[l.length - 1], c = X(x1, y1), d = Y(x1, y1), e = X(x2, y2), f = Y(x2, y2), g = X(x, y), h = Y(x, y);
    for (i = 1; i <= N; i++) { t = i / N; u = 1 - t; l.push(u * u * u * a + 3 * u * u * t * c + 3 * u * t * t * e + t * t * t * g, u * u * u * b + 3 * u * u * t * d + 3 * u * t * t * f + t * t * t * h); }
  };
  P.ellipse = function (x, y, rx, ry, dreh, von, bis, links) {
    var w = bis - von, voll = Math.PI * 2, m = this.m, c = Math.cos(dreh), s = Math.sin(dreh), i, a, p, q;
    if (links ? w <= -voll : w >= voll) w = links ? -voll : voll; else if (links && w > 0) w = w % voll - voll; else if (!links && w < 0) w = w % voll + voll;
    var gross = Math.max(rx, ry) * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), N = Math.max(6, Math.min(72, Math.ceil(Math.sqrt(gross) * 4 * Math.abs(w) / voll + 4)));
    for (i = 0; i <= N; i++) {
      if (i === N && Math.abs(w) === voll) { this.closePath(); break; }
      a = von + w * i / N; p = Math.cos(a) * rx; q = Math.sin(a) * ry; p = [x + p * c - q * s, y + p * s + q * c];
      if (!i && !(this.sub.length && !this.sub[this.sub.length - 1].zu)) this.moveTo(p[0], p[1]); else this.lineTo(p[0], p[1]);
    }
  };
  P.arc = function (x, y, r, von, bis, links) { this.ellipse(x, y, r, r, 0, von, bis, links); };

  P.arcTo = function (x1, y1, x2, y2, r) {                   // Bogen in die Ecke x1,y1 (der letzte Punkt wird zurueckgerechnet)
    var m = this.m, l = this.sub[this.sub.length - 1]; if (!l) { this.moveTo(x1, y1); return; }
    var d = m[0] * m[3] - m[1] * m[2], X = l[l.length - 2] - m[4], Y = l[l.length - 1] - m[5], x0 = (m[3] * X - m[2] * Y) / d, y0 = (m[0] * Y - m[1] * X) / d;
    var ax = x0 - x1, ay = y0 - y1, bx = x2 - x1, by = y2 - y1, la = Math.sqrt(ax * ax + ay * ay), lb = Math.sqrt(bx * bx + by * by), kreuz = ax * by - ay * bx;
    if (!r || !la || !lb || Math.abs(kreuz) < 1e-6 * la * lb) { this.lineTo(x1, y1); return; }
    ax /= la; ay /= la; bx /= lb; by /= lb;
    var halb = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, t = r / Math.tan(halb), ux = ax + bx, uy = ay + by, lu = Math.sqrt(ux * ux + uy * uy), c = r / Math.sin(halb), mx = x1 + ux / lu * c, my = y1 + uy / lu * c;
    this.lineTo(x1 + ax * t, y1 + ay * t);
    this.arc(mx, my, r, Math.atan2(y1 + ay * t - my, x1 + ax * t - mx), Math.atan2(y1 + by * t - my, x1 + bx * t - mx), kreuz > 0);
  };
  // Nur fuer die Pruefskripte: Bildpunkte zuruecklesen (gleich nach dem Zeichnen, langsam)
  P.getImageData = function (x, y, w, h) {
    var gl = this.gl, d = new Uint8Array(w * h * 4), o = new Uint8ClampedArray(w * h * 4), i;
    gl.readPixels(x, this.canvas.height - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
    for (i = 0; i < h; i++) o.set(d.subarray((h - 1 - i) * w * 4, (h - i) * w * 4), i * w * 4);
    return { data: o, width: w, height: h };
  };

  // --- Farbe oder Bild der naechsten Ecken ---
  P.packe = function (f, alpha) { var a = f[3] * alpha; return ((a <= 0 ? 0 : a >= 1 ? 255 : Math.round(a * 255)) << 24 | f[2] << 16 | f[1] << 8 | f[0]) >>> 0; };
  P.fuellung = function (stil) {
    var licht = this.globalCompositeOperation === 'lighter' ? 65280 : 0, ga = this.globalAlpha, m = this.m, d, b;
    this.uv = null; this.verlauf = null;
    if (typeof stil === 'string') { this.fc = this.packe(farbe(stil), ga); this.fa = licht; return (this.fc >>> 24) > 0; }
    this.fc = this.packe([255, 255, 255, 1], ga); this.fa = licht | 255;
    if (stil instanceof Muster || stil && stil.rund) {
      b = stil.rund ? this.rundBild(stil) : stil.bild;
      if (!b || !(b.naturalWidth || b.width)) return false;
      this.textur(b, !stil.rund);
      var w = b.naturalWidth || b.width, h = b.naturalHeight || b.height, e = 0, f = 0;
      if (stil.rund) { w = this.canvas.width; h = this.canvas.height; }
      d = m[0] * m[3] - m[1] * m[2]; if (!d) return false;
      this.uv = [m[3] / d / w, -m[2] / d / w, (m[2] * m[5] - m[3] * m[4]) / d / w + e, -m[1] / d / h, m[0] / d / h, (m[1] * m[4] - m[0] * m[5]) / d / h + f];
      return ga > 0;
    }
    if (stil instanceof Verlauf && stil.stufen.length) {
      var q = stil.w, ax = m[0] * q[0] + m[2] * q[1] + m[4], ay = m[1] * q[0] + m[3] * q[1] + m[5], dx = m[0] * (q[2] - q[0]) + m[2] * (q[3] - q[1]), dy = m[1] * (q[2] - q[0]) + m[3] * (q[3] - q[1]), l = dx * dx + dy * dy;
      if (!l) return false;
      this.fa = licht; this.verlauf = { x: dx / l, y: dy / l, c: -(ax * dx + ay * dy) / l, s: stil.stufen, a: ga };
      return ga > 0;
    }
    return false;
  };
  P.rundBild = function (v) {                                // runder Verlauf ueber die ganze Leinwand: einmal klein vormalen
    if (v.bild) return v.bild;
    var c = document.createElement('canvas'), x, g, w = v.w; c.width = c.height = 256; x = c.getContext('2d'); x.scale(256 / this.canvas.width, 256 / this.canvas.height);
    g = x.createRadialGradient(w[0], w[1], w[2], w[3], w[4], w[5]); v.stufen.forEach(function (s) { g.addColorStop(s[0], s[2]); });
    x.fillStyle = g; x.fillRect(0, 0, this.canvas.width, this.canvas.height);
    return (v.bild = c);
  };

  // --- Bilder im Grafikspeicher ---
  P.textur = function (b, wieder) {
    var e = this.bilder.get(b), gl = this.gl, art = wieder ? 'w' : 'e', t;
    if (!e) this.bilder.set(b, e = {});
    t = e[art];
    if (!t) {
      t = e[art] = gl.createTexture(); this.geladen++;
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wieder ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wieder ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      if (wieder && this.schraeg) gl.texParameterf(gl.TEXTURE_2D, this.schraeg.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      this.speicher += (b.naturalWidth || b.width) * (b.naturalHeight || b.height) * 5.34;
    }
    var p = this.pakete[this.pakete.length - 1];
    if (p.t && p.t !== t) this.paket(p.art, p.k);
    this.pakete[this.pakete.length - 1].t = t;
  };
  P.vergessen = function () {                                // neue Welt: Grafikspeicher leeren
    var gl = this.gl; this.bilder.forEach(function (e) { if (e.w) gl.deleteTexture(e.w); if (e.e) gl.deleteTexture(e.e); });
    this.bilder = new Map(); this.speicher = 0; this.neu();
  };

  // --- Pakete und Ecken ---
  P.neu = function () { this.n = 0; this.pakete = [{ art: 'normal', k: 0, von: 0, t: null }]; this.schnitte = []; this.stapel = []; this.geladen = 0; };
  P.paket = function (art, k) {
    var p = this.pakete[this.pakete.length - 1];
    if (p.von === this.n) { p.art = art; p.k = k; p.t = null; } else this.pakete.push({ art: art, k: k, von: this.n, t: null });
  };
  P.ecke = function (x, y) {
    var o = this.n * JE, F = this.F, q = this.uv; if (this.n >= HOECHST) throw new Error('GL: zu viele Ecken');
    F[o] = x; F[o + 1] = y;
    if (q) { F[o + 2] = q[0] * x + q[1] * y + q[2]; F[o + 3] = q[3] * x + q[4] * y + q[5]; } else F[o + 2] = F[o + 3] = 0;
    this.U[o + 4] = this.fc; this.U[o + 5] = this.fa; this.n++;
  };
  P.dreieck = function (ax, ay, bx, by, cx, cy) {
    if (this.verlauf) { this.bunt([ax, ay, bx, by, cx, cy], 0); return; }
    this.ecke(ax, ay); this.ecke(bx, by); this.ecke(cx, cy);
  };
  P.n4 = function (a, b, c, d, e, f, g, h) { this.uv = null; this.verlauf = null; this.fc = 0xffffffff; this.fa = 0; this.dreieck(a, b, c, d, e, f); this.dreieck(a, b, e, f, g, h); };
  // Verlauf: Flaeche an den Farbstufen zerschneiden, dann stimmt die Farbe an jeder Ecke
  P.bunt = function (l, stufe) {
    var V = this.verlauf, s = V.s, i, n = l.length, teil, rest, o, t, u, k;
    function T(x, y) { return V.x * x + V.y * y + V.c; }
    for (; stufe < s.length && l.length; stufe++) {
      o = s[stufe][0]; teil = []; rest = []; n = l.length;
      for (i = 0; i < n; i += 2) {
        k = (i + 2) % n; t = T(l[i], l[i + 1]) - o; u = T(l[k], l[k + 1]) - o;
        if (t <= 0) teil.push(l[i], l[i + 1]); if (t >= 0) rest.push(l[i], l[i + 1]);
        if (t * u < 0) { var f = t / (t - u), x = l[i] + (l[k] - l[i]) * f, y = l[i + 1] + (l[k + 1] - l[i + 1]) * f; teil.push(x, y); rest.push(x, y); }
      }
      this.buntTeil(teil, stufe); l = rest;
    }
    this.buntTeil(l, stufe);
  };
  P.buntTeil = function (l, stufe) {
    var V = this.verlauf, s = V.s, i, A = s[Math.max(0, stufe - 1)], B = s[Math.min(s.length - 1, stufe)], self = this;
    function e(i) {
      var f = B[0] === A[0] ? 0 : Math.max(0, Math.min(1, (V.x * l[i] + V.y * l[i + 1] + V.c - A[0]) / (B[0] - A[0]))), a = A[1], b = B[1];
      self.fc = self.packe([Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f), a[3] + (b[3] - a[3]) * f], V.a); self.ecke(l[i], l[i + 1]);
    }
    for (i = 2; i + 3 < l.length; i += 2) { e(0); e(i); e(i + 2); }
  };

  // Vieleck in Dreiecke zerlegen (nach aussen gewoelbt: Faecher, sonst Ohren abschneiden)
  P.vieleck = function (l) {
    var n = l.length / 2, i, x, vz = 0, konkav = false, flaeche = 0;
    if (n > 3 && l[0] === l[2 * n - 2] && l[1] === l[2 * n - 1]) n--;
    if (n < 3) return;
    for (i = 0; i < n; i++) {
      var a = i * 2, b = (i + 1) % n * 2, c = (i + 2) % n * 2;
      flaeche += l[a] * l[b + 1] - l[b] * l[a + 1];
      x = (l[b] - l[a]) * (l[c + 1] - l[b + 1]) - (l[b + 1] - l[a + 1]) * (l[c] - l[b]);
      if (x > 1e-7 || x < -1e-7) { if (vz && x * vz < 0) konkav = true; vz = vz || x; }
    }
    if (!konkav) { for (i = 1; i < n - 1; i++) this.dreieck(l[0], l[1], l[2 * i], l[2 * i + 1], l[2 * i + 2], l[2 * i + 3]); return; }
    // Lange Umrisse sind hier immer Baender (hin und zurueck, etwa ein Tunnelring): Punkt i gehoert zu Punkt n-1-i
    if (n >= 12 && !(n & 1)) { this.band(l, n); return; }
    var v = [], s = flaeche > 0 ? 1 : -1, los = 0, j, gut; for (i = 0; i < n; i++) v.push(i * 2);
    i = 0;
    while (v.length > 3 && los < v.length) {
      n = v.length; i %= n; a = v[(i + n - 1) % n]; b = v[i]; c = v[(i + 1) % n];
      x = ((l[b] - l[a]) * (l[c + 1] - l[b + 1]) - (l[b + 1] - l[a + 1]) * (l[c] - l[b])) * s; gut = x > 0;
      for (j = 0; gut && j < n; j++) { var p = v[j]; if (p !== a && p !== b && p !== c && innen(l, a, b, c, p, s)) gut = false; }
      if (gut) { this.dreieck(l[a], l[a + 1], l[b], l[b + 1], l[c], l[c + 1]); v.splice(i, 1); los = 0; if (i) i--; }
      else if (x === 0) { v.splice(i, 1); los = 0; }
      else { i++; los++; }
    }
    if (v.length > 3 && !(v.length & 1)) { this.band(v.reduce(function (o, q) { o.push(l[q], l[q + 1]); return o; }, []), v.length); return; }        // Umriss kreuzt sich
    if (v.length === 3) for (i = 1; i < 2; i++) this.dreieck(l[v[0]], l[v[0] + 1], l[v[i]], l[v[i] + 1], l[v[i + 1]], l[v[i + 1] + 1]);
  };
  P.band = function (l, n) {
    for (var i = 0; i < n / 2 - 1; i++) { var a = 2 * i, b = a + 2, c = 2 * (n - 2 - i), d = c + 2; this.dreieck(l[a], l[a + 1], l[b], l[b + 1], l[c], l[c + 1]); this.dreieck(l[a], l[a + 1], l[c], l[c + 1], l[d], l[d + 1]); }
  };
  function innen(l, a, b, c, p, s) {
    var x = l[p], y = l[p + 1];
    function k(i, j) { return ((l[j] - l[i]) * (y - l[i + 1]) - (l[j + 1] - l[i + 1]) * (x - l[i])) * s; }
    return k(a, b) > 0 && k(b, c) > 0 && k(c, a) > 0;
  }
  function ausserhalb(l, B, H) {
    var i, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (i = 0; i < l.length; i += 2) { if (l[i] < x0) x0 = l[i]; if (l[i] > x1) x1 = l[i]; if (l[i + 1] < y0) y0 = l[i + 1]; if (l[i + 1] > y1) y1 = l[i + 1]; }
    return !(x1 >= 0 && x0 <= B && y1 >= 0 && y0 <= H);
  }
  // Loecher (evenodd): Umrisse erst in die Schablone (jede Lage kehrt um), dann eine Flaeche darueber
  P.schablone = function (dann) {
    var k = this.schnitte.length, uv = this.uv, V = this.verlauf, fc = this.fc, fa = this.fa, p = this.pakete[this.pakete.length - 1], t = p.t, i, j, l, B = this.canvas.width, H = this.canvas.height;
    this.paket('umkehren', k); this.uv = this.verlauf = null; this.fc = 0xffffffff; this.fa = 0;
    for (i = 0; i < this.sub.length; i++) { l = this.sub[i]; for (j = 2; j + 3 < l.length; j += 2) this.dreieck(l[0], l[1], l[j], l[j + 1], l[j + 2], l[j + 3]); }
    this.paket(dann, k); this.pakete[this.pakete.length - 1].t = t; this.uv = uv; this.verlauf = V; this.fc = fc; this.fa = fa;
    this.dreieck(0, 0, B, 0, B, H); this.dreieck(0, 0, B, H, 0, H);
  };
  P.fill = function (regel) {
    var i, B = this.canvas.width, H = this.canvas.height, l;
    if (this.sub.length === 1 && ausserhalb(this.sub[0], B, H)) return;
    if (!this.sub.length || !this.fuellung(this.fillStyle)) return;
    if (regel === 'evenodd' && this.sub.length > 1) { this.schablone('loch'); this.paket('normal', this.schnitte.length); return; }
    for (i = 0; i < this.sub.length; i++) { l = this.sub[i]; if (l.length > 5 && !ausserhalb(l, B, H)) this.vieleck(l); }
  };
  P.clip = function (regel) {
    var k = this.schnitte.length, i;
    if (regel === 'evenodd' && this.sub.length > 1) {
      this.schablone('schnittLoch'); this.paket('putzen', k); this.n4(0, 0, this.canvas.width, 0, this.canvas.width, this.canvas.height, 0, this.canvas.height);
    }
    else { this.paket('schnitt', k); this.uv = this.verlauf = null; this.fc = 0xffffffff; this.fa = 0; for (i = 0; i < this.sub.length; i++) if (this.sub[i].length > 5) this.vieleck(this.sub[i]); }
    this.schnitte.push(1); this.paket('normal', k + 1);
  };
  P.fillRect = function (x, y, w, h) { var s = this.sub; this.sub = []; this.rect(x, y, w, h); this.fill(); this.sub = s; };
  P.clearRect = function (x, y, w, h) { var f = this.fillStyle; this.fillStyle = '#000'; this.fillRect(x, y, w, h); this.fillStyle = f; };
  P.strokeRect = function (x, y, w, h) { var s = this.sub; this.sub = []; this.rect(x, y, w, h); this.stroke(); this.sub = s; };

  // Linien: Band mit spitzen Ecken, dazu runde Enden und Ecken
  P.stroke = function () {
    var m = this.m, r = this.lineWidth / 2 * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), i, j, self = this;
    var alpha = this.globalAlpha; if (r < 0.5) { this.globalAlpha *= r * 2; r = 0.5; }       // duennere Linien: blasser statt schmaler
    var ok = this.fuellung(this.strokeStyle); this.globalAlpha = alpha;
    if (!ok) return;
    function faecher(x, y, w, weite) { var N = Math.max(4, Math.min(16, Math.ceil(r))), q; for (q = 0; q < N; q++) self.dreieck(x, y, x + Math.cos(w + weite * q / N) * r, y + Math.sin(w + weite * q / N) * r, x + Math.cos(w + weite * (q + 1) / N) * r, y + Math.sin(w + weite * (q + 1) / N) * r); }
    for (i = 0; i < this.sub.length; i++) {
      var l = this.sub[i], p = [l[0], l[1]], n, zu = l.zu;
      for (j = 2; j < l.length; j += 2) if (Math.abs(l[j] - p[p.length - 2]) + Math.abs(l[j + 1] - p[p.length - 1]) > 0.01) p.push(l[j], l[j + 1]);
      if (zu && p.length > 4 && Math.abs(p[0] - p[p.length - 2]) + Math.abs(p[1] - p[p.length - 1]) < 0.01) p.length -= 2;
      n = p.length / 2; if (n < 2 || ausserhalb([Math.min.apply(null, p.filter(gerade)) - r, Math.min.apply(null, p.filter(ungerade)) - r, Math.max.apply(null, p.filter(gerade)) + r, Math.max.apply(null, p.filter(ungerade)) + r], this.canvas.width, this.canvas.height)) continue;
      var seiten = [];
      for (j = 0; j < n; j++) {
        var v = zu || j > 0 ? norm(p, (j + n - 1) % n, j) : null, w = zu || j < n - 1 ? norm(p, j, (j + 1) % n) : null; v = v || w; w = w || v;
        var x = v[0] + w[0], y = v[1] + w[1], q = x * x + y * y; q = q < 0.12 ? 1 : 2 / q; if (q > 8) q = 1;
        seiten.push([x * q * r, y * q * r]);
      }
      for (j = 0; j < (zu ? n : n - 1); j++) {
        var a = j, b = (j + 1) % n, ax = p[2 * a], ay = p[2 * a + 1], bx = p[2 * b], by = p[2 * b + 1], A = seiten[a], B = seiten[b];
        this.dreieck(ax + A[0], ay + A[1], bx + B[0], by + B[1], bx - B[0], by - B[1]); this.dreieck(ax + A[0], ay + A[1], bx - B[0], by - B[1], ax - A[0], ay - A[1]);
      }
      if (!zu && this.lineCap === 'round') { x = norm(p, 0, 1); faecher(p[0], p[1], Math.atan2(x[1], x[0]), Math.PI); x = norm(p, n - 2, n - 1); faecher(p[2 * n - 2], p[2 * n - 1], Math.atan2(x[1], x[0]), -Math.PI); }
    }
  };
  function gerade(x, i) { return !(i & 1); } function ungerade(x, i) { return i & 1; }
  function norm(p, a, b) { var x = p[2 * b] - p[2 * a], y = p[2 * b + 1] - p[2 * a + 1], l = Math.sqrt(x * x + y * y) || 1; return [-y / l, x / l]; }

  P.drawImage = function (b, sx, sy, sw, sh, x, y, w, h) {
    var n = arguments.length, bw = b.naturalWidth || b.videoWidth || b.width, bh = b.naturalHeight || b.height, m = this.m, ga = this.globalAlpha;
    if (!bw || !bh || ga <= 0) return;
    if (n === 3) { x = sx; y = sy; w = bw; h = bh; sx = sy = 0; sw = bw; sh = bh; }
    else if (n === 5) { x = sx; y = sy; w = sw; h = sh; sx = sy = 0; sw = bw; sh = bh; }
    if (!(sw && sh && w && h)) return;
    var X = [x, x + w, x + w, x], Y = [y, y, y + h, y + h], U = [sx / bw, (sx + sw) / bw, (sx + sw) / bw, sx / bw], V = [sy / bh, sy / bh, (sy + sh) / bh, (sy + sh) / bh], l = [], i, o, F = this.F, R = [0, 1, 2, 0, 2, 3];
    for (i = 0; i < 4; i++) l.push(m[0] * X[i] + m[2] * Y[i] + m[4], m[1] * X[i] + m[3] * Y[i] + m[5]);
    if (ausserhalb(l, this.canvas.width, this.canvas.height)) { this.vorladen(b); return; }
    this.textur(b, false);
    this.uv = this.verlauf = null; this.fc = this.packe([255, 255, 255, 1], ga); this.fa = 255 | (this.globalCompositeOperation === 'lighter' ? 65280 : 0);
    for (i = 0; i < 6; i++) { this.ecke(l[2 * R[i]], l[2 * R[i] + 1]); o = (this.n - 1) * JE; F[o + 2] = U[R[i]]; F[o + 3] = V[R[i]]; }
  };
  P.vorladen = function (b) { if (!this.bilder.has(b)) { this.textur(b, false); } };

  // Warten, bis der Grafikchip alles Bisherige gemalt hat
  P.abwarten = function () { var gl = this.gl; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };

  // --- Bild uebergeben ---
  P.fertig = function () {
    var gl = this.gl, i, p, bis, l = this.pakete, r, zahl = 0, B = this.canvas.width, H = this.canvas.height;
    if (gl.isContextLost()) { this.neu(); throw new Error('GL: Grafikspeicher verloren'); }
    r = this.ringe[this.ring = (this.ring + 1) % 3];
    var zw = this.flaechen(B, H), sb = Math.max(16, Math.round(B * this.schaerfe)), sh = Math.max(16, Math.round(H * this.schaerfe));
    gl.bindFramebuffer(gl.FRAMEBUFFER, zw.roh); gl.useProgram(this.pr); gl.enable(gl.BLEND);
    gl.viewport(0, 0, sb, sh); gl.uniform2f(this.masse, 2 / B, 2 / H);
    gl.stencilMask(255); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.bindVertexArray(r[0]); gl.bindBuffer(gl.ARRAY_BUFFER, r[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.F, 0, this.n * JE);
    var mit = l.some(function (q) { return q.art !== 'normal' || q.k; }), art = '', k = -1, t = null;
    if (mit) gl.enable(gl.STENCIL_TEST); else gl.disable(gl.STENCIL_TEST);
    for (i = 0; i < l.length; i++) {
      p = l[i]; bis = i + 1 < l.length ? l[i + 1].von : this.n;
      if (bis === p.von) continue;
      if (mit && (p.art !== art || p.k !== k)) {
        art = p.art; k = p.k; gl.colorMask(art === 'normal' || art === 'loch', art === 'normal' || art === 'loch', art === 'normal' || art === 'loch', false);
        // Schablone: untere 7 Bits = Tiefe der Ausschnitte, oberstes Bit = Loecher
        if (art === 'normal') { gl.stencilMask(0); gl.stencilFunc(gl.EQUAL, k, 127); }
        else if (art === 'schnitt') { gl.stencilMask(127); gl.stencilFunc(gl.EQUAL, k, 127); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); }
        else if (art === 'zurueck') { gl.stencilMask(127); gl.stencilFunc(gl.LESS, k, 127); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); }
        else if (art === 'putzen') { gl.stencilMask(128); gl.stencilFunc(gl.ALWAYS, 0, 255); gl.stencilOp(gl.ZERO, gl.ZERO, gl.ZERO); }
        else if (art === 'umkehren') { gl.stencilMask(128); gl.stencilFunc(gl.ALWAYS, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT); }
        else if (art === 'loch') { gl.stencilMask(128); gl.stencilFunc(gl.EQUAL, 128 | k, 255); gl.stencilOp(gl.ZERO, gl.ZERO, gl.ZERO); }
        else { gl.stencilMask(127); gl.stencilFunc(gl.EQUAL, 128 | k, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); }
      }
      if ((p.t || t || this.weiss) !== t) { t = p.t || this.weiss; }
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.drawArrays(gl.TRIANGLES, p.von, bis - p.von); zahl++;
    }
    // Glaetten und auf die Leinwand
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.stencilMask(255);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, zw.roh); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, zw.glatt);
    gl.blitFramebuffer(0, 0, sb, sh, 0, 0, sb, sh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, B, H); gl.useProgram(this.endPr); gl.bindVertexArray(this.leer); gl.bindTexture(gl.TEXTURE_2D, zw.t);
    gl.uniform2f(this.endS, sb / B, sh / H); gl.uniform2f(this.endH, (sb - 0.5) / B, (sh - 0.5) / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    this.statistik.ecken = this.n; this.statistik.pakete = zahl; this.statistik.geladen = this.geladen;
    this.neu(); this.grund();
  };

  // Rennen.GLLeinwand.neu(leinwand) gibt einen Stift oder null zurueck
  Rennen.GLLeinwand = {
    aus: /[?&]alteart\b/.test(location.search),              // ?alteart: zum Vergleich die 2D-Leinwand
    grund: '',
    neu: function (leinwand) {
      var gl, s;
      if (Rennen.GLLeinwand.aus) return null;
      try {
        gl = leinwand.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
        if (!gl) { Rennen.GLLeinwand.grund = 'kein WebGL 2'; return null; }
        s = new Stift(leinwand, gl); s.speicher = 0; return s;
      } catch (e) { Rennen.GLLeinwand.grund = String(e.message || e); return null; }
    }
  };
})();
