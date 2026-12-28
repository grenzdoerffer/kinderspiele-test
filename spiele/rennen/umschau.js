// Anschauen im Eistunnel: Das Rennen steht (Pause, spiel.js), man schaut sich im Tunnel um. Links/Rechts drehen (Tasten,
// Knoepfe oder wischen), "Nächstes Bild" geht zur naechsten Szene, "Voriges Bild" (Pfeil runter)
// rollt rueckwaerts zur vorigen; die Stelle im Rennen aendert sich dadurch nie. Gas oder "Weiterfahren" zurueck ins Rennen.
// Eigenes Bild in WebGL 1 (Safari ab 8): Ein Shader rechnet je Bildpunkt den Blick auf Waende, Gewoelbe und Boden und durch das
// Eis auf die Szenen dahinter. Der Tunnel ist hier gerade; Querschnitt, Farben und Szenen kommen aus eistunnel.js und der
// Landschaft. Ohne WebGL gibt es den Knopf nicht. Masse in halben Strassenbreiten.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Umschau = (function () {
  var TIEFE = 0.35;             // so weit hinter der Wand stecken die Szenen im Eis
  var ZURUECK = 0.95;           // so weit tritt man fuer ein Bild an die Gegenwand
  var RUECK = 4.5;              // so schnell rollt man rueckwaerts (halbe Strassenbreiten je Sekunde), auf weiten Wegen schneller
  var DREH = 2.1;               // Drehtempo (Bogenmass je Sekunde)
  var PLAETZE = 4;              // so viele Szenen zugleich im Bild
  var gl = null, geht = null, prog, spriteProg, puffer, leinwand, wurzel, el = {};
  var texturen = {}, an = false, S = null, letzte = 0, rufWeiter = null, skala = 1, langsam = 0;

  var VERTEX = 'attribute vec2 p; varying vec2 q; void main(){ q = p; gl_Position = vec4(p, 0.0, 1.0); }';
  var FRAGMENT = [
    'precision highp float;',
    'varying vec2 q;',
    'uniform vec3 C, vorn, rechts, dunkel, wand[6], decke[6];',
    'uniform vec2 weite; uniform float zeit, eis; uniform vec3 ton[7];',
    'uniform vec4 lage[4]; uniform vec4 art[4];',          // lage: Mitte z, Breite, Hoehe, Fuss; art: Seite, Spiegel, Deckung
    'uniform sampler2D b0, b1, b2, b3, wandbild;',
    'uniform vec4 gemalt; uniform vec2 lampe;',            // gemalte Waende: Laenge des Wandbilds (0 = keine), Versatz rechts, Grundlicht, Wandmalerei; Lampen: Abstand, Lage
    'const float H = 1.75, K = 1.0115, R = 1.1685;',
    'float zz(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
    'vec2 zz2(vec2 p){ return vec2(zz(p), zz(p + 57.3)); }',
    'float rausch(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(zz(i), zz(i + vec2(1, 0)), f.x), mix(zz(i + vec2(0, 1)), zz(i + vec2(1, 1)), f.x), f.y); }',
    // Eisplatten: Abstand zur Kante und Kennung der Platte
    'vec3 platten(vec2 p){ vec2 n = floor(p), f = fract(p), mg = vec2(0.0), mr = vec2(0.0); float m = 8.0;',
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + zz2(n + g) - f; float d = dot(r, r); if (d < m) { m = d; mr = r; mg = g; } }',
    '  float k = 8.0;',
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + zz2(n + g) - f, w = r - mr; if (dot(w, w) > 0.0001) k = min(k, dot(0.5 * (mr + r), normalize(w))); }',
    '  return vec3(k, n + mg); }',
    'vec3 farbeAus(float z, bool oben){ vec3 a[6]; int n = int(z * 5.99);',
    '  for (int i = 0; i < 6; i++) if (i == n) return oben ? decke[i] : wand[i]; return wand[0]; }',
    'vec4 bild(int i, vec2 u){ return i == 0 ? texture2D(b0, u) : i == 1 ? texture2D(b1, u) : i == 2 ? texture2D(b2, u) : texture2D(b3, u); }',
    'void main(){',
    '  vec3 d = normalize(vorn + rechts * q.x * weite.x + vec3(0, 1, 0) * q.y * weite.y);',
    '  float t = 1e4, s = 0.0; bool boden = false, oben = false; vec3 P;',
    '  if (d.y < 0.0) { t = -C.y / d.y; boden = true; P = C + d * t; if (abs(P.x) > H) boden = false; }',
    '  if (!boden) {',
    '    float se = d.x < 0.0 ? -1.0 : 1.0; t = abs(d.x) > 1e-5 ? (se * H - C.x) / d.x : 1e4; P = C + d * t; s = P.y;',
    '    if (P.y > K || t > 9e3) { vec2 o = vec2(C.x / H, (C.y - K) / R), v = vec2(d.x / H, d.y / R);',
    '      float a = dot(v, v), b = dot(o, v), c = dot(o, o) - 1.0; t = (-b + sqrt(max(b * b - a * c, 0.0))) / max(a, 1e-7);',
    '      P = C + d * t; oben = true; float w = atan((P.y - K) / R, abs(P.x) / H); s = K + w * 1.45; }',
    '  }',
    '  float neb = exp(-t * 0.085), nah = exp(-t * 0.16); vec3 c;',
    '  if (boden) {',
    '    float r = rausch(P.xz * 9.0) * 0.5 + rausch(P.xz * 31.0) * 0.3 + rausch(vec2(P.x * 3.0, P.z * 0.7)) * 0.2;',
    '    c = mix(ton[0], ton[1], r);',
    '    float ax = abs(P.x), sp = 0.0; sp += 1.0 - smoothstep(0.02, 0.05, abs(ax - 0.56)); sp += 1.0 - smoothstep(0.02, 0.05, abs(ax - 0.74)); sp += 1.0 - smoothstep(0.02, 0.05, abs(ax - 0.09));',
    '    c = mix(mix(c, ton[6] * (0.8 + 0.4 * r), 1.0 - smoothstep(0.99, 1.01, ax)), c, eis);',
    '    c *= 1.0 - 0.2 * sp * eis; c = mix(c, ton[2], (1.0 - 0.5 * eis) * (1.0 - smoothstep(0.02, 0.06, abs(ax - 1.04))));',
    '    float gl1 = zz(floor(P.xz * 60.0)); c += eis * step(0.988, gl1) * nah * (0.35 + 0.35 * sin(zeit * 0.9 + gl1 * 900.0));',
    '    if (gemalt.x > 0.0 && ax > 1.07) c = texture2D(wandbild, vec2(P.z / gemalt.x + 0.3, mix(0.38, 0.62, (ax - 1.07) / (H - 1.07)))).rgb;',
    '    c *= 0.62 + 0.38 * smoothstep(0.0, 0.5, H - ax);',
    '  } else {',
    '    float se = P.x < 0.0 ? -1.0 : 1.0; vec2 p = vec2(P.z * 0.95 + se * 31.7, s * 1.25);',
    '    vec3 v = platten(p); vec2 id = v.yz; float z1 = zz(id + 3.1), z2 = zz(id + 9.7);',
    '    float fein = rausch(vec2(P.z, s) * 7.0) * 0.6 + rausch(vec2(P.z, s) * 23.0) * 0.4;',
    '    c = farbeAus(z1, id.y > 0.5); c *= 0.82 + 0.3 * z2 + mix(0.7, 0.22, eis) * (fein - 0.5);',
    '    if (gemalt.x > 0.0) c = texture2D(wandbild, vec2(P.z / gemalt.x + (se > 0.0 ? gemalt.y : 0.0), 1.0 - clamp(s / 3.29, 0.004, 0.996))).rgb;',
    // Tiefe: eine zweite, verschobene Lage Platten scheint durch
    '    vec3 tief = platten(p * 1.7 + vec2(d.z * se, d.y) * 0.9 / max(abs(d.x), 0.35) + 4.0);',
    '    c += eis * vec3(0.10, 0.20, 0.24) * (1.0 - smoothstep(0.0, 0.09, tief.x)) * 0.6 * nah;',
    '    c = mix(c, vec3(0.36, 0.25, 0.62), 0.22 * eis * smoothstep(0.55, 0.0, P.y));',
    // die Szenen: Blick weiter bis zur Ebene hinter der Wand
    '    float drin = 0.0; vec2 knick = (vec2(z1, z2) - 0.5) * 0.012 * eis;',
    '    if (d.x * se > 0.0) { float tt = (se * (H + (gemalt.w > 0.5 ? 0.0 : ' + TIEFE.toFixed(2) + ')) - C.x) / d.x; vec3 B = C + d * tt; float fern = exp(-tt * 0.05);',
    '      for (int i = 0; i < 4; i++) { if (art[i].x * se < 0.5) continue; vec4 l = lage[i];',
    '        vec2 u = gemalt.w > 1.5 ? vec2(-se * (P.z - l.x) / l.y + 0.5, (s - l.w) / l.z) : vec2(-se * (B.z - l.x) / l.y + 0.5, (B.y - l.w) / l.z);',
    '        vec2 m = (u - 0.5) * 2.0; float hof = 1.0 - smoothstep(0.25, 1.35, length(m * vec2(0.95, 0.85)));',
    '        if (gemalt.w < 0.5) c = mix(c, ton[4], hof * mix(0.8, 0.62, eis) * art[i].z * fern);',
    '        u += knick; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) continue;',
    '        if (art[i].y > 0.5) u.x = 1.0 - u.x; vec4 f = bild(i, vec2(u.x, 1.0 - u.y));',
    '        vec3 fb = f.rgb / max(f.a, 0.004); if (gemalt.w > 2.5) c = mix(c, fb, f.a * art[i].z); else if (gemalt.w > 1.5) { float korn = clamp(dot(c, vec3(0.33)) * 2.4, 0.3, 1.15); c = mix(c, mix(fb, vec3(0.55, 0.52, 0.48), 0.25) * korn, f.a * 0.86 * art[i].z); } else c = gemalt.w > 0.5 ? c * mix(vec3(1.0), fb, f.a * 0.9 * art[i].z) : mix(c, fb, f.a * 0.96 * art[i].z); drin = f.a; } }',
    // Oberflaeche davor: Kanten, Reif, Glanz
    '    float kante = 1.0 - smoothstep(0.006, 0.028 + t * 0.003, v.x);',
    '    if (gemalt.x == 0.0) c = mix(c, ton[3], kante * mix(0.6 - 0.6 * drin, 0.42 - 0.26 * drin, eis));',
    '    float reif = smoothstep(0.62, 0.95, rausch(vec2(P.z, s) * 2.3 + 11.0)) * fein; c += eis * vec3(0.16, 0.2, 0.22) * reif * 0.55;',
    '    vec3 nn = normalize(vec3(-se * 1.0, oben ? -0.8 : 0.0, 0.0) + (vec3(z1, z2, zz(id + 21.0)) - 0.5) * 0.7);',
    '    float gz = pow(max(dot(reflect(d, nn), normalize(vec3(-d.x, 0.25, -d.z))), 0.0), 18.0); c += vec3(0.55, 0.75, 0.85) * gz * 0.16 * eis;',
    '    c *= 0.78 + 0.3 * smoothstep(0.0, 0.7, P.y);',
    '  }',
    '  if (gemalt.x > 0.0) { float lz = (fract((P.z + lampe.y) / lampe.x + 0.5) - 0.5) * lampe.x; c *= min(1.1, gemalt.z + 0.55 * exp(-lz * lz * 2.0)); }',
    '  vec3 ferne = mix(dunkel, ton[5], 0.45 * pow(max(abs(d.z), 0.0), 24.0));',
    '  c = mix(ferne, c, neb); c *= 1.06 - 0.16 * dot(q, q) * 0.5;',
    '  gl_FragColor = vec4(c, 1.0); }'
  ].join('\n');

  // Eiszapfen und Kristalle: Bilder, die sich zur Kamera drehen
  var SPRITE_V = 'attribute vec2 p; uniform vec4 ort; uniform vec2 mass; varying vec2 u; void main(){ u = p * 0.5 + 0.5; gl_Position = vec4(ort.xy + p * mass, 0.0, 1.0); }';
  var SPRITE_F = 'precision mediump float; varying vec2 u; uniform sampler2D b; uniform vec4 nebel; uniform float seite; void main(){ vec4 f = texture2D(b, vec2(seite > 0.0 ? u.x : 1.0 - u.x, 1.0 - u.y)); f.rgb = mix(nebel.rgb * f.a, f.rgb, nebel.a); gl_FragColor = f; }';

  function programm(v, f) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var orte = {};
    return { p: p, u: function (n) { return n in orte ? orte[n] : (orte[n] = gl.getUniformLocation(p, n)); } };
  }

  // Einmal pruefen und anlegen; false = dieses Geraet kann es nicht
  function vorbereiten() {
    if (geht !== null) return geht;
    try {
      leinwand = document.getElementById('umschau-bild');
      gl = leinwand.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
      if (!gl) return (geht = false);
      aufbauen();
      leinwand.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); texturen = {}; geht = false; if (an) rufWeiter(); });
      leinwand.addEventListener('webglcontextrestored', function () { try { aufbauen(); geht = true; } catch (e) {} });
      geht = true;
    } catch (e) { geht = false; if (window.console) console.warn('Anschauen geht nicht: ' + e.message); }
    return geht;
  }
  function aufbauen() {
    texturen = {};
    prog = programm(VERTEX, FRAGMENT);
    spriteProg = programm(SPRITE_V, SPRITE_F);
    puffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, puffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  function textur(pfad) {
    var t = texturen[pfad], b;
    if (t) return t;
    b = Rennen.Bilder.holen(pfad);
    if (!b) return null;
    t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    t.breite = b.naturalWidth; t.hoehe = b.naturalHeight;
    return (texturen[pfad] = t);
  }

  // Wandbild: auf 2048 x 1024 gebracht, denn nur solche Groessen duerfen sich in WebGL 1 wiederholen; mit Verkleinerungen gegen Flimmern
  function wandTextur(pfad) {
    var k = 'wand:' + pfad, b, c, t;
    if (texturen[k]) return texturen[k];
    b = Rennen.Bilder.holen(pfad);
    if (!b) return null;
    c = document.createElement('canvas'); c.width = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); c.height = c.width / 2;
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    return (texturen[k] = t);
  }

  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; }); }
  function szenenPfad(art) { return Rennen.Eistunnel.pfad(S.D, art); }
  function weich(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function naeher(x, ziel, zeit, dt) { return ziel + (x - ziel) * Math.exp(-dt / zeit); }

  // --- Oberflaeche ----------------------------------------------------------------------------
  function knopf(id, tun) { el[id] = document.getElementById(id); el[id].addEventListener('click', tun); }
  function halten(id, richtung) {
    var e = el[id] = document.getElementById(id);
    e.addEventListener('pointerdown', function (ev) { ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch (x) {} if (S) S.knopf = richtung; e.classList.add('an'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (a) { e.addEventListener(a, function () { if (S && S.knopf === richtung) S.knopf = 0; e.classList.remove('an'); }); });
  }
  var TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'weiter', KeyW: 'weiter', Space: 'weiter', Escape: 'weiter', Enter: 'naechstes', ArrowDown: 'voriges', KeyS: 'voriges' };
  function anschliessen() {
    if (wurzel) return;
    wurzel = document.getElementById('umschau');
    el.voriges = document.getElementById('umschau-voriges');
    el.name = document.getElementById('umschau-name');
    el.text = document.getElementById('umschau-text');
    halten('umschau-links', -1);
    halten('umschau-rechts', 1);
    knopf('umschau-voriges', voriges);
    knopf('umschau-naechstes', naechstes);
    knopf('umschau-weiter', function () { rufWeiter(); });
    knopf('umschau-zurueck', function () { rufWeiter(); });
    leinwand.addEventListener('pointerdown', function (ev) { if (!S || S.finger !== null) return; S.finger = ev.pointerId; S.fingerX = ev.clientX; S.wunsch = null; halt(); try { leinwand.setPointerCapture(ev.pointerId); } catch (x) {} });
    leinwand.addEventListener('pointermove', function (ev) {
      if (!S || S.finger !== ev.pointerId) return;
      S.blick -= (ev.clientX - S.fingerX) / window.innerWidth * 2.2;      // das Bild folgt dem Finger
      S.fingerX = ev.clientX;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (a) { leinwand.addEventListener(a, function (ev) { if (S && S.finger === ev.pointerId) { S.finger = null; einrasten(); } }); });
    window.addEventListener('blur', function () { if (S) { S.knopf = 0; S.taste = {}; } });
  }
  // Vor js/pause.js angemeldet: Solange man schaut, gehoeren die Tasten hierher
  window.addEventListener('keydown', function (ev) {
    if (!an || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = TASTEN[ev.code];
    if (!t) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (t === 'links' || t === 'rechts') { if (!ev.repeat) S.taste[t] = true; }
    else if (ev.repeat) return;
    else if (t === 'weiter') { leer = ev.code === 'Space'; if (S.alter > 0.4) rufWeiter(); }
    else if (t === 'naechstes') naechstes();
    else if (t === 'voriges') voriges();
  }, true);
  var leer = false;
  window.addEventListener('keyup', function (ev) {
    var t = TASTEN[ev.code];
    if (S && (t === 'links' || t === 'rechts') && S.taste[t]) delete S.taste[t];
    if (an || (leer && ev.code === 'Space')) { if (t) ev.preventDefault(); if (!an) leer = false; }
  }, true);

  // Losgelassen in der Naehe eines Bildes: ganz hindrehen, in Drehrichtung (richtung -1, 1 oder 0) auch von weiter weg
  function einrasten(richtung) {
    var viertel = Math.round((S.blick + (richtung || 0) * 0.45 - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
    if (Math.abs(S.blick - viertel) < (richtung ? 1.2 : 0.75)) S.wunsch = viertel;
  }
  function seiteVon(blick) { return Math.sin(blick) < 0 ? -1 : 1; }

  // Die Szene auf dieser Seite, die dem Standort am naechsten ist
  function beste(seite) {
    var b = null;
    S.bilder.forEach(function (o) { if (o.seite === seite && (!b || Math.abs(o.z - S.stand) < Math.abs(b.z - S.stand) - 0.01)) b = o; });
    return b;
  }
  // Rueckwaerts: nach vorn schauen, zum vorigen Bild zurueckrollen, dann hindrehen (bewegen). Beim ersten Bild ist Schluss.
  function vorigesBild() {
    var i, hier = S.fahrt || S.schau;
    if (hier) return S.bilder[S.bilder.indexOf(hier) - 1] || null;
    for (i = S.bilder.length - 1; i >= 0 && S.bilder[i].z > S.kz - 0.3; i--);
    return S.bilder[i] || null;
  }
  function voriges() {
    var ziel = S && vorigesBild();
    if (!ziel) return;
    S.fahrt = ziel; S.rollt = 0; S.rueck = Math.max(RUECK, (S.kz - ziel.z) / 1.3); S.schnell = true;
    S.wunsch = Math.round(S.blick / (2 * Math.PI)) * 2 * Math.PI;
  }
  // Selbst gedreht oder gewischt: hier stehen bleiben
  function halt() { if (S.fahrt) { S.fahrt = null; S.stand = S.kz; } }
  function hindrehen(ziel) {
    S.stand = ziel.z;
    S.wunsch = Math.round((S.blick - ziel.seite * Math.PI / 2) / (2 * Math.PI)) * 2 * Math.PI + ziel.seite * Math.PI / 2;
    S.schnell = true;
  }
  function naechstes() {
    if (!S) return;
    var hier = S.fahrt || S.schau, i = hier ? S.bilder.indexOf(hier) + 1 : -1;
    S.fahrt = null;
    if (i < 0) for (i = 0; i < S.bilder.length - 1 && S.bilder[i].z < S.kz - 0.5; i++);     // noch vor keinem Bild: das naechste nach vorn
    var ziel = S.bilder[i % S.bilder.length];
    if (i >= S.bilder.length) S.kz = ziel.z - 3;           // wieder von vorn
    hindrehen(ziel);
  }

  function groesse() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5) * skala;
    var b = Math.max(2, Math.round(window.innerWidth * dpr)), h = Math.max(2, Math.round(window.innerHeight * dpr));
    if (leinwand.width !== b || leinwand.height !== h) { leinwand.width = b; leinwand.height = h; }
  }

  // strecke, tu: Tunnel; seg: Standort (Teilstueck, auch mit Bruchteil); quer: Lage auf der Strasse; tempo: Teilstuecke je Sekunde
  function oeffnen(strecke, tu, seg, quer, tempo, weiter) {
    if (an || !vorbereiten()) return false;
    anschliessen();
    var F = strecke.segLaenge / Rennen.Technik.strassenBreite, D = strecke.daten.tunnel, E = Rennen.Eistunnel;
    rufWeiter = weiter;
    S = { blick: 0, wunsch: null, knopf: 0, taste: {}, finger: null, fingerX: 0, alter: 0, schau: null, titel: null, tu: tu,
      kx: Math.max(-1, Math.min(1, quer)), ky: 0.52, weit: 1, neig: 0, F: F, D: D, daten: strecke.daten };
    S.bilder = E.szenenVon(strecke, tu).map(function (o) {
      var a = E.motive(D)[o.art], b = Rennen.Bilder.holen(szenenPfad(o.art)), v = b ? b.naturalWidth / b.naturalHeight : 2;
      var breit = Math.min(4.3, (a.bild === 'kinderfund' ? 1.3 : 2) * v), hoch = breit / v;
      var MO = S.daten.tunnel.gemalt && S.daten.tunnel.gemalt.mosaik;
      if (MO && b) { hoch = MO.hoch; breit = hoch * b.naturalWidth / b.naturalHeight; }      // dieselbe Hoehe wie beim Fahren, aber von vorn gesehen unverzerrt
      return { art: o.art, z: (o.seg - tu.von) * F, seite: o.seite, spiegel: o.spiegel, da: !!b, b: breit, h: hoch, fuss: MO ? MO.unten : a.flug ? 0.45 : 0.12 };
    }).filter(function (o) { return o.da; });
    if (!S.bilder.length) { S = null; return false; }
    S.kz = (seg - tu.von) * F;
    S.rollt = Math.min(tempo * F, 6);                       // Einheiten je Sekunde: rollt sanft aus
    var ende = tu.laenge * F;
    S.kz = Math.max(0.5, Math.min(ende - 0.5, S.kz));
    S.stand = Math.max(S.bilder[0].z, Math.min(S.bilder[S.bilder.length - 1].z, S.kz + S.rollt * 0.5));
    S.schmuck = D.gemalt ? lampen(strecke, tu) : schmuck(ende);
    if (D.ausleger) S.bilder.forEach(function (o) { S.schmuck.push({ bild: szenenPfad(o.art), x: o.seite * 1.7, y: 0.12, z: o.z, h: 0.85, unten: true, seite: 1 }); });      // Leuchtschilder stehen frei
    an = true;
    wurzel.hidden = false;
    document.getElementById('zurueck').style.visibility = 'hidden';      // je Bildschirm genau ein Zurueck-Knopf
    wurzel.classList.remove('da');
    void wurzel.offsetWidth;                               // Ueberblenden von vorn
    wurzel.classList.add('da');
    letzte = performance.now(); langsam = 0;
    beschriften(null);
    zeichnen(0);
    return true;
  }

  function schliessen() {
    if (!an) return;
    an = false; S = null;
    wurzel.hidden = true;
    document.getElementById('zurueck').style.visibility = '';
    ['umschau-links', 'umschau-rechts'].forEach(function (k) { el[k].classList.remove('an'); });
    for (var k in texturen) gl.deleteTexture(texturen[k]);
    texturen = {};
  }

  // Gemalte Waende: dieselben Lampen wie im Rennen (tunnelwand.js), nie vor einem Bild
  function lampen(strecke, tu) {
    var l = Rennen.Tunnelwand.lampen({ strecke: strecke }, tu), liste = [], i, s, z;
    for (i in l) {
      if (Math.abs(l[i]) !== 1) continue;
      s = l[i]; z = i * S.F;
      if (S.bilder.every(function (o) { return o.seite !== s || Math.abs(o.z - z) > o.b / 2 + 0.3; }))
        liste.push({ bild: S.D.kristalle[0], x: s * 1.5, y: -0.02, z: z, h: 0.5, unten: true, seite: s });
    }
    return liste;
  }

  // Kristalle am Rand und Zapfen am Gewoelbe, nie vor einem Bild
  function schmuck(ende) {
    var E = Rennen.Eistunnel, liste = [], z, i;
    for (z = -6, i = 0; z < ende + 6; z += 0.8, i++) [-1, 1].forEach(function (s) {
      var frei = S.bilder.every(function (o) { return o.seite !== s || Math.abs(o.z - z) > o.b / 2 + 0.35; });
      var r = E.zahl(i, 700 + s);
      if (frei && r < 0.75 && S.D.kristalle.length) liste.push({ bild: S.D.kristalle[Math.floor(E.zahl(i, 710 + s) * S.D.kristalle.length)], x: s * (1.42 + 0.15 * r), y: -0.02, z: z, h: 0.3 + 0.4 * E.zahl(i, 720 + s), unten: true, seite: r < 0.4 ? 1 : -1 });
      if (r > 0.45 && S.D.zapfen.length) { var u = s * (0.25 + 0.85 * E.zahl(i, 730 + s)), oben = 1.0115 + 1.1685 * Math.sqrt(1 - u * u / 3.0625); liste.push({ bild: S.D.zapfen[Math.floor(E.zahl(i, 740 + s) * S.D.zapfen.length)], x: u, y: oben + 0.03, z: z + 0.3, h: 0.2 + 0.3 * E.zahl(i, 750 + s), unten: false, seite: 1 }); }
    });
    return liste;
  }

  function beschriften(o) {
    if (o === S.titel && el.name.textContent) return;
    S.titel = o;
    var a = o && Rennen.Eistunnel.motive(S.D)[o.art];
    el.name.textContent = a ? a.name : 'Schau dich um!';
    el.text.textContent = a ? a.text : 'Dreh dich nach links oder rechts. Das Rennen wartet auf dich.';
  }

  function bewegen(dt) {
    S.alter += dt;
    var dreh = S.knopf || (S.taste.rechts ? 1 : 0) - (S.taste.links ? 1 : 0);
    if (dreh) { halt(); S.wunsch = null; S.dreht = dreh; S.schnell = false; S.blick += dreh * DREH * dt; }
    else {
      if (S.dreht) { var r = S.dreht; S.dreht = 0; einrasten(r); }
      if (S.wunsch !== null && S.finger === null) S.blick = naeher(S.blick, S.wunsch, S.schnell ? 0.42 : 0.25, dt);
    }
    if (S.rollt > 0.01) { S.kz += S.rollt * dt * Math.exp(-S.alter * 2.2); }
    if (S.fahrt && Math.cos(S.blick) > 0.93) {              // erst nach vorn gedreht, dann rollen
      S.stand = S.kz = Math.max(S.fahrt.z, S.kz - S.rueck * dt * Math.min(1, 0.25 + (S.kz - S.fahrt.z) / 1.5));
      if (S.kz - S.fahrt.z < 0.4) { var da = S.fahrt; S.fahrt = null; hindrehen(da); }
    }
    var vor = !vorigesBild();
    if (el.voriges.disabled !== vor) el.voriges.disabled = vor;
    var seite = seiteVon(S.blick), zug = weich(0.3, 0.95, Math.abs(Math.sin(S.blick))), o = beste(seite);
    var asp = window.innerWidth / window.innerHeight, zx = 0, zy = 0.52, zw = asp > 1.7 ? 1.05 : 0.95, zz = S.stand;
    var flach = weich(620, 400, window.innerHeight);          // Handy: Platz fuer Schild und Knoepfe lassen
    if (o) {
      var ab = 1.75 + TIEFE + ZURUECK, bw = Math.max((o.b / 2 + 0.3) / ab, (o.h / 2 + 0.42 + 0.35 * flach) * asp / ab);
      zz = S.stand + (o.z - S.stand) * zug;
      zx = -seite * ZURUECK * zug;
      zy += (o.fuss + o.h / 2 - 0.12 + 0.2 * flach - zy) * zug;
      zw += (Math.max(0.5, Math.min(1.7, bw)) - zw) * zug;
    }
    var ruhe = weich(0, 0.9, S.alter);
    if (S.alter < 0.9 && zug < 0.05) zz = S.kz;            // beim Oeffnen zuerst ausrollen
    S.kz = naeher(S.kz, zz, zug > 0.05 ? 0.4 : 0.9, dt * ruhe);
    S.kx = naeher(S.kx, zx, 0.35, dt); S.ky = naeher(S.ky, zy, 0.35, dt); S.weit = naeher(S.weit, zw, 0.35, dt);
    S.schau = o && zug > 0.8 ? o : null;
    beschriften(S.schau);
  }

  function zeichnen(jetzt) {
    var D = S.D, F = D.farben, asp, sx = Math.sin(S.blick), cz = Math.cos(S.blick), i, u;
    groesse();
    asp = leinwand.width / leinwand.height;
    var wx = S.weit, wy = S.weit / asp, dunkel = rgb(F.dunkel);
    var nah = S.bilder.slice().sort(function (a, b) { return Math.abs(a.z - S.kz) - Math.abs(b.z - S.kz); }).slice(0, PLAETZE), lage = [], art = [];
    var tex = nah.map(function (o) { return textur(szenenPfad(o.art)); });
    gl.viewport(0, 0, leinwand.width, leinwand.height);
    gl.disable(gl.BLEND);
    gl.useProgram(prog.p); u = prog.u;
    for (i = 0; i < PLAETZE; i++) {
      var o = nah[i];
      lage.push(o ? o.z : 0, o ? o.b : 1, o ? o.h : 1, o ? o.fuss : 0);
      art.push(o && tex[i] && !D.ausleger ? o.seite : 0, o && o.spiegel ? 1 : 0, o ? 1 - weich(8, 12, Math.abs(o.z - S.kz)) : 0, 0);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex[i] || tex[0]);
      gl.uniform1i(u('b' + i), i);
    }
    var G = D.gemalt, wandTex = G && wandTextur(G.wand), abstand = Rennen.Tunnelwand.LAMPE;
    gl.activeTexture(gl.TEXTURE0 + PLAETZE);
    gl.bindTexture(gl.TEXTURE_2D, wandTex || tex[0]);
    gl.uniform1i(u('wandbild'), PLAETZE);
    gl.uniform4f(u('gemalt'), wandTex ? G.laenge * S.F : 0, G && G.versatz || 0, 0.62, wandTex ? (G.mosaik ? 3 : G.aufWand ? 2 : G.malerei ? 1 : 0) : 0);
    gl.uniform2f(u('lampe'), abstand * S.F, (S.tu.von % abstand) * S.F);
    gl.uniform4fv(u('lage[0]'), lage); gl.uniform4fv(u('art[0]'), art);
    gl.uniform3f(u('C'), S.kx, S.ky, S.kz);
    gl.uniform3f(u('vorn'), sx, 0, cz); gl.uniform3f(u('rechts'), cz, 0, -sx);
    gl.uniform2f(u('weite'), wx, wy); gl.uniform1f(u('zeit'), jetzt / 1000 % 1000);
    gl.uniform3fv(u('dunkel'), dunkel);
    var fels = !!D.motive && !(D.gemalt && D.gemalt.imEis), L = S.daten.farben, hof = fels ? D.farben.schein.split(',').map(function (x) { return x / 255; }) : [0.62, 0.90, 0.98];
    gl.uniform1f(u('eis'), fels ? 0 : 1);
    gl.uniform3fv(u('ton[0]'), [].concat.apply([], fels ? [rgb(F.boden).map(function (x) { return x * 0.75; }), rgb(F.boden), rgb(L.randstein.hell), rgb(F.kante), hof, hof, rgb(L.strasse.hell)]
      : [[0.62, 0.72, 0.89], [0.86, 0.93, 1], [0.42, 0.55, 0.75], [0.86, 0.97, 1], hof, [0.42, 0.66, 0.92], [0, 0, 0]]));
    gl.uniform3fv(u('wand[0]'), [].concat.apply([], F.wand.map(rgb))); gl.uniform3fv(u('decke[0]'), [].concat.apply([], F.decke.map(rgb)));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Zapfen und Kristalle, fern zuerst
    var liste = [];
    S.schmuck.forEach(function (o) {
      var dx = o.x - S.kx, dz = o.z - S.kz, t = dx * sx + dz * cz;
      if (t > 0.5 && t < 16) liste.push({ o: o, t: t, q: dx * cz - dz * sx });
    });
    liste.sort(function (a, b) { return b.t - a.t; });
    gl.useProgram(spriteProg.p); u = spriteProg.u;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u('b'), 0);
    liste.forEach(function (l) {
      var o = l.o, x = l.q / l.t / wx, h = o.h / l.t / wy / 2, tx, w;
      if (Math.abs(x) > 1.6) return;
      tx = textur(o.bild);
      if (!tx) return;
      w = h * tx.breite / tx.hoehe / asp;
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform4f(u('ort'), x, (o.y - S.ky) / l.t / wy + (o.unten ? h : -h), 0, 0);
      gl.uniform2f(u('mass'), w, h);
      gl.uniform4f(u('nebel'), dunkel[0], dunkel[1], dunkel[2], Math.exp(-l.t * 0.085));
      gl.uniform1f(u('seite'), o.seite);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  return {
    moeglich: vorbereiten,
    oeffnen: oeffnen,
    schliessen: schliessen,
    an: function () { return an; },
    // Einmal je Bild
    bild: function (jetzt) {
      if (!an) return;
      var dt = Math.min(0.05, Math.max(0, (jetzt - letzte) / 1000)), roh = jetzt - letzte;
      letzte = jetzt;
      if (S.alter > 1 && roh < 500) {                       // zu langsam: groeber rechnen
        langsam = langsam * 0.95 + roh * 0.05;
        if (langsam > 24 && skala > 0.5) { skala *= 0.8; langsam = 0; }
      }
      bewegen(dt);
      zeichnen(jetzt);
    },
    test: function () { return S && { nr: S.bilder.indexOf(S.schau), blick: S.blick, kz: S.kz, schau: S.schau && Rennen.Eistunnel.motive(S.D)[S.schau.art].bild, bilder: S.bilder.length, skala: skala, ms: langsam, bild: function (ms) { bewegen(ms / 1000); } }; }
  };
})();
