// Messfahrt fuer das iPad (nur Pruefwerkzeug, im Spiel NICHT geladen): faehrt am Bergpass immer dieselben Stellen ab, laesst
// dabei Teile des Bildes weg und zeigt am Ende eine Tabelle zum Abfotografieren. Sendet nichts.
// Seite: pruefen-messfahrt.html (aus index.html erzeugt mit  python spiele/rennen/pruefen-messfahrt-bauen.py)
(function () {
  'use strict';
  var R = window.Rennen, T = R.Technik, NUMMER = 13074, MERK = 'kinderspiele.rennen.messfahrt.2';
  var i, alle = document.body.children;
  function el(t, stil, text) { var e = document.createElement(t); e.style.cssText = stil; if (text) e.textContent = text; document.body.appendChild(e); return e; }
  var kinder = [];
  for (i = 0; i < alle.length; i++) if (alle[i].tagName !== 'SCRIPT') { kinder.push(alle[i]); alle[i].style.display = 'none'; }
  var c = el('canvas', 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1'), g2 = el('canvas', 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1');
  var zeile = el('div', 'position:fixed;left:0;right:0;bottom:0;padding:10px;background:rgba(0,0,0,.65);color:#fff;font:600 20px system-ui,sans-serif;text-align:center;z-index:9');
  var tafel = el('div', 'position:fixed;left:0;top:0;right:0;bottom:0;background:#fff;color:#111;font:600 20px system-ui,sans-serif;overflow:auto;padding:14px 20px;z-index:10;box-sizing:border-box');
  var Z, S, L, breite = 1024, an = {}, ergebnis = [], aus = {}, wo = 'strasse', letzterFehler = '';
  window.onerror = function (m, u, z) { letzterFehler = String(m).slice(0, 90) + ' (' + String(u).split('/').pop().split('?')[0] + ':' + z + ')'; if (tafel.style.display !== 'none') zeile.textContent = 'FEHLER ' + letzterFehler; };
  try { breite = parseInt(localStorage.getItem('kinderspiele.rennen.bildbreite.2'), 10) || 0; } catch (e) {}
  var schirm = Math.round(Math.max(innerWidth, innerHeight) * (window.devicePixelRatio || 1));
  if (!breite) breite = Math.min(2048, schirm);

  function start() {
    tafel.innerHTML = '<h1 style="margin:10px 0">Messfahrt Bergpass</h1><p id="mf-text">Bilder werden geladen ...</p>' + alt();
    var land = R.LandschaftWahl.fuer(NUMMER), daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(NUMMER, land, R.Daten.sommer), land);
    S = R.Strecke.bauen(daten, T); var regeln = R.Niveau.regeln(10); R.Inhalte.setzen(S, daten, regeln);
    R.Bilder.laden(R.Bilder.pfade(land), null, function () {
      Z = new R.Zeichner(c, S); L = R.Rennlauf.neu(S, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 }); Z.spielerAuto = L.auto;
      Z.groesse(breite, Math.round(breite * innerHeight / innerWidth)); Z.probefahrt(L);           // wie im Spiel vor dem Start
      haken();
      document.getElementById('mf-text').innerHTML = 'Das Auto fährt knapp eine Minute von allein, das Bild darf dabei ruckeln. Bitte so lange nichts antippen. Danach erscheint eine Tabelle.';
      var k = document.createElement('button'); k.textContent = 'Messfahrt starten';
      k.style.cssText = 'font:700 28px system-ui,sans-serif;padding:22px 36px;border-radius:16px;border:0;background:#1f8a4c;color:#fff';
      k.id = 'mf-los'; k.onclick = function () { tafel.style.display = 'none'; naechste(0); };
      document.getElementById('mf-text').parentNode.insertBefore(k, document.getElementById('mf-text').nextSibling);
    });
  }
  function alt() {                                    // letzte, vielleicht abgebrochene Messung
    try { var a = JSON.parse(localStorage.getItem(MERK) || 'null'); if (a && a.offen) return '<p style="color:#b00020">Die letzte Messfahrt brach ab bei: ' + a.offen + '</p>' + tabelle(a.werte); } catch (e) {}
    return '';
  }

  // Zeichenbefehle nach Verursacher, einzeln abschaltbar
  function haken() {
    var x = Z.ctx, P = Object.getPrototypeOf(x), malen = x.drawImage, H = R.Hang;
    function weg() { return aus.alles || aus[wo]; }
    x.fill = function () { if (!weg()) P.fill.apply(x, arguments); };
    x.stroke = function () { if (!weg()) P.stroke.apply(x, arguments); };
    x.fillRect = function (a, b, d, e) { if (!weg()) P.fillRect.call(x, a, b, d, e); };
    x.drawImage = function () { if (!weg()) malen.apply(x, arguments); };
    function huelle(O, name, was) { var f = O[name]; O[name] = function () { var v = wo; wo = typeof was === 'function' ? was(arguments) : was; try { return f.apply(this, arguments); } finally { wo = v; } }; }
    huelle(H, 'hintergrund', 'hintergrund'); huelle(H, 'wandStueck', function (a) { return a[8] === 'fels' ? 'fels' : 'mauer'; });
    huelle(H, 'ding', 'autos'); huelle(H, 'spieler', 'autos'); huelle(R.Himmelsleben, 'horizont', 'himmel');
    huelle(R.Tunnelwand, 'flaeche', 'wandbild'); huelle(R.Tunnelwand, 'schatten', 'licht'); huelle(R.Tunnelwand, 'schmuck', 'schmuck'); huelle(R.Eistunnel, 'szenen', 'schmuck');
  }

  // Name, Bereich, was fehlt, Breite
  // art 'dauer': freie Fahrt mit Tempo 120, zaehlt Stillstaende. 'echt': feste Bilder, wartet auf jedes fertig gemalte Bild.
  // (Der Browser legt Zeichenbefehle nur in eine Schlange; ohne Warten sieht man nicht, wie lange das Malen wirklich dauert.)
  var TU = [1100, 1400], TH = [1200, 1360], FREI = [1420, 1620], DRAUSSEN = ['hintergrund', 'himmel', 'mauer', 'fels'];
  var LISTE = [
    ['Tunnel 10 Sekunden, wie im Spiel', 'dauer', TU, [], 1, 0], ['Tunnel 10 Sekunden, mit Warten', 'dauer', TU, [], 1, 1],
    ['Tunnel: alles', 'echt', TH, [], 1], ['   ohne Wandbild', 'echt', TH, ['wandbild'], 1], ['   ohne Licht und Schatten', 'echt', TH, ['licht'], 1],
    ['   ohne Lampen und Bilder', 'echt', TH, ['schmuck'], 1], ['   ohne Blick nach draußen', 'echt', TH, DRAUSSEN, 1],
    ['Draußen: alles', 'echt', FREI, [], 1], ['   ohne Mauern und Fels', 'echt', FREI, ['mauer', 'fels'], 1],
    ['Nichts malen', 'echt', TH, ['alles'], 1], ['Tunnel, halbe Bildbreite', 'echt', TH, [], 0.5], ['Neue Art: 1300 Flächen', 'gl', 1300, 0], ['   5000 Flächen, volle Schärfe', 'gl', 5000, 1]
  ];
  function merken(offen) { try { localStorage.setItem(MERK, JSON.stringify({ offen: offen, werte: ergebnis })); } catch (e) {} }

  var probe = document.createElement('canvas'), px; probe.width = probe.height = 1; px = probe.getContext('2d');
  function warten(gl3) {                             // liest einen Bildpunkt zurueck: geht erst, wenn alles davor gemalt ist
    if (gl3) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return; }
    px.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); px.getImageData(0, 0, 1, 1);
  }
  function naechste(n) {
    if (n >= LISTE.length) { merken(''); fertig(); return; }
    var V = LISTE[n], istGl = V[1] === 'gl', dauer = V[1] === 'dauer', b, bild, hoehe = innerHeight / innerWidth;
    merken(V[0].trim());
    zeile.textContent = 'Messung ' + (n + 1) + ' von ' + LISTE.length + ': ' + V[0];
    c.style.display = istGl ? 'none' : 'block'; g2.style.display = istGl ? 'block' : 'none';
    aus = {}; wo = 'strasse';
    if (istGl) {
      b = V[3] ? Math.min(2360, schirm) : breite; g2.width = b; g2.height = Math.round(b * hoehe);
      bild = glBauen(V[2]);
      if (!bild) { ergebnis.push([V[0], '-', '-', '-', '-']); naechste(n + 1); return; }
    } else {
      b = Math.round(breite * V[4]); if (Z.breite !== b) Z.groesse(b, Math.round(b * hoehe));
      V[3].forEach(function (k) { aus[k] = true; });
      bild = function (p) { fahre(V[2][0] + (V[2][1] - V[2][0]) * p); };
    }
    var BILDER = 90, nr = -10, zeit = [], rech = 0, t0 = 0, vorher = 0, lang = 0, ort = 0, still = 0, stand = 0;
    function weiter(z) { ergebnis.push(z); setTimeout(function () { naechste(n + 1); }, 700); }       // Pause: Schlange leeren
    function mittel() { return zeit.reduce(function (x, y) { return x + y; }, 0) / zeit.length; }
    requestAnimationFrame(function lauf(jetzt) {
      var a = performance.now(), m;
      if (dauer) {
        if (!t0) t0 = vorher = jetzt;
        var weg = (jetzt - t0) / 1000 * 60, w = V[2][1] - V[2][0], hier = Math.round(V[2][0] + weg % w), d = jetzt - vorher;
        if (d > 0) zeit.push(d); if (d > lang) { lang = d; ort = hier; } if (d > 60) { still++; stand += d; } vorher = jetzt;
        if (jetzt - t0 > 10000) { weiter([V[0], (mittel()).toFixed(1), Math.round(lang) + (lang > 60 ? ' bei ' + ort : ''), still + (still ? ' (' + (stand / 1000).toFixed(1) + ' s)' : ''), (rech / zeit.length).toFixed(1)]); return; }
        bild(weg % w / w); rech += performance.now() - a; if (V[5]) warten(false);
      } else {
        bild(Math.max(0, nr) / BILDER); m = performance.now(); warten(istGl);
        if (nr >= 0) { rech += m - a; m = performance.now() - a; zeit.push(m); if (m > lang) lang = m; }
        if (++nr >= BILDER) { weiter([V[0], mittel().toFixed(1), Math.round(lang), '', (rech / BILDER).toFixed(1)]); return; }
      }
      requestAnimationFrame(lauf);
    });
  }

  function fahre(seg) {
    var z = L.spieler, SL = T.segmentLaenge;
    z.position = seg * SL; z.weg = z.position + T.autoZ - S.ziellinie * SL; z.tempo = T.hoechstTempo; z.zeitGesamt = L.zeit = 3 + seg / 60;
    z.x = 0.45; z.richtung = seg / 100;
    L.gegner.forEach(function (g, k) { g.weg = z.weg + (5 + k * 5) * SL; g.x = k % 2 ? 0.45 : -0.45; });
    Z.zeichne(z, L);
  }

  // Neue Zeichenart (WebGL): aehnlich viele Flaechen mit Felsbild, jedes Bild neu berechnet, in einem Zug gemalt
  var gl, prog, puffer, orte;
  function glBauen(zahl) {
    if (!gl) {
      gl = g2.getContext('webgl', { alpha: false, antialias: true, depth: false });
      if (!gl) return null;
      var sh = function (art, q) { var s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec4 p;attribute vec2 t;varying vec2 v;void main(){v=t;gl_Position=p;}'));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D b;void main(){gl_FragColor=vec4(texture2D(b,v).rgb,1.);}'));
      gl.linkProgram(prog); gl.useProgram(prog);
      var f = document.createElement('canvas'); f.width = f.height = 1024; f.getContext('2d').drawImage(R.Bilder.holen(S.daten.wand.bilder.fels), 0, 0, 1024, 1024);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, puffer);
      orte = [gl.getAttribLocation(prog, 'p'), gl.getAttribLocation(prog, 't')];
      gl.enableVertexAttribArray(orte[0]); gl.enableVertexAttribArray(orte[1]);
      gl.vertexAttribPointer(orte[0], 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(orte[1], 2, gl.FLOAT, false, 24, 16);
    }
    gl.viewport(0, 0, g2.width, g2.height);
    var RINGE = Math.ceil(zahl / 13), d = new Float32Array(RINGE * 13 * 36), hv = g2.width / g2.height;
    return function (p) {                              // eine Roehre aus Fels, durch die man faehrt: von hinten nach vorn uebermalt
      var o = 0, weg = p * 60, r, k, q, z1, z2, a1, a2, T6 = [0, 1, 2, 1, 3, 2];
      for (r = RINGE - 1; r >= 0; r--) {
        z1 = r * 60 / RINGE + 0.15; z2 = (r + 1) * 60 / RINGE + 0.15;
        for (k = 0; k < 13; k++) {
          a1 = k / 13 * 6.2832; a2 = (k + 1) / 13 * 6.2832;
          for (q = 0; q < 6; q++) {
            var e = T6[q], w = e & 1 ? a2 : a1, zz = e & 2 ? z2 : z1;
            d[o++] = Math.cos(w); d[o++] = Math.sin(w) * hv; d[o++] = 0; d[o++] = zz; d[o++] = w / 3.1416; d[o++] = (zz + weg) / 4;
          }
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, o / 6);
    };
  }

  function tabelle(w) {
    var s = 'padding:3px 12px;white-space:pre;border-bottom:1px solid #bbb;text-align:right';
    return '<table style="border-collapse:collapse;font:600 18px system-ui,sans-serif;width:100%"><tr>' + ['Bergpass, zweite Messung', 'ms je Bild', 'längstes ms', 'Stillstände', 'Rechnen ms'].map(function (t, k) { return '<th style="' + s + (k ? '' : ';text-align:left') + '">' + t + '</th>'; }).join('') + '</tr>' +
      w.map(function (z) { var f = z[1] <= 17 ? '#1f8a4c' : z[1] <= 25 ? '#a86400' : '#b00020'; return '<tr>' + z.map(function (t, k) { return '<td style="' + s + (k ? '' : ';text-align:left') + (k === 1 ? ';font-size:21px;color:' + f : '') + '">' + t + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  }
  function fertig() {
    c.style.display = g2.style.display = 'none'; zeile.style.display = 'none'; kinder.forEach(function (k) { k.style.display = 'none'; });
    tafel.style.display = 'block';
    tafel.innerHTML = '<div style="font-size:24px;margin-bottom:6px">Fertig. Bitte diese Tabelle fotografieren.</div>' + tabelle(ergebnis) +
      '<div style="margin-top:8px;font-size:16px">Bildbreite ' + breite + ', Bildschirm ' + schirm + (letzterFehler ? ', FEHLER ' + letzterFehler : '') + '</div>';
    window.messfahrtFertig = ergebnis;
  }
  start();
})();
