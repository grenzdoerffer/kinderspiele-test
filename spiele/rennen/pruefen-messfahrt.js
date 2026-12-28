// Messfahrt fuer das iPad (nur Pruefwerkzeug, im Spiel NICHT geladen): faehrt am Bergpass immer dieselben Stellen ab, laesst
// dabei Teile des Bildes weg und zeigt am Ende eine Tabelle zum Abfotografieren. Sendet nichts.
// Seite: pruefen-messfahrt.html (aus index.html erzeugt mit  python spiele/rennen/pruefen-messfahrt-bauen.py)
(function () {
  'use strict';
  var R = window.Rennen, T = R.Technik, NUMMER = 13074, MERK = 'kinderspiele.rennen.messfahrt.3';
  var i, alle = document.body.children;
  function el(t, stil, text) { var e = document.createElement(t); e.style.cssText = stil; if (text) e.textContent = text; document.body.appendChild(e); return e; }
  var kinder = [];
  for (i = 0; i < alle.length; i++) if (alle[i].tagName !== 'SCRIPT') { kinder.push(alle[i]); alle[i].style.display = 'none'; }
  var c = el('canvas', 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1'), halt = el('div', 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1'), g2 = el('canvas', 'display:block;width:100%;height:100%');
  halt.appendChild(g2);
  var zeile = el('div', 'position:fixed;left:0;right:0;bottom:0;padding:10px;background:rgba(0,0,0,.65);color:#fff;font:600 20px system-ui,sans-serif;text-align:center;z-index:9');
  var tafel = el('div', 'position:fixed;left:0;top:0;right:0;bottom:0;background:#fff;color:#111;font:600 20px system-ui,sans-serif;overflow:auto;padding:14px 20px;z-index:10;box-sizing:border-box');
  var Z, ZA, ZN, S, L, breite = 1024, an = {}, ergebnis = [], aus = {}, wo = 'strasse', letzterFehler = '';
  window.onerror = function (m, u, z) { letzterFehler = String(m).slice(0, 90) + ' (' + String(u).split('/').pop().split('?')[0] + ':' + z + ')'; if (tafel.style.display !== 'none') zeile.textContent = 'FEHLER ' + letzterFehler; };
  try { breite = parseInt(localStorage.getItem('kinderspiele.rennen.bildbreite.2'), 10) || 0; } catch (e) {}
  var schirm = Math.round(Math.max(innerWidth, innerHeight) * (window.devicePixelRatio || 1));
  if (!breite) breite = Math.min(2048, schirm);

  function start() {
    tafel.innerHTML = '<h1 style="margin:10px 0">Messfahrt Bergpass</h1><p id="mf-text">Bilder werden geladen ...</p>' + alt();
    var land = R.LandschaftWahl.fuer(NUMMER), daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(NUMMER, land, R.Daten.sommer), land);
    S = R.Strecke.bauen(daten, T); var regeln = R.Niveau.regeln(10); R.Inhalte.setzen(S, daten, regeln);
    R.Bilder.laden(R.Bilder.pfade(land), null, function () {
      L = R.Rennlauf.neu(S, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 });
      R.GLLeinwand.aus = true; ZA = new R.Zeichner(c, S);                       // alte Art
      R.GLLeinwand.aus = false; ZN = new R.Zeichner(g2, S);                     // neue Art
      [ZA, ZN].forEach(function (z) { z.spielerAuto = L.auto; z.groesse(breite, Math.round(breite * innerHeight / innerWidth)); z.vorwaermen(); z.probefahrt(L); });
      document.getElementById('mf-text').innerHTML = 'Das Auto fährt gut eine Minute von allein, das Bild darf dabei ruckeln. Bitte so lange nichts antippen. Danach erscheint eine Tabelle.';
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

  // art 'dauer': freie Fahrt mit Tempo 120, zaehlt Stillstaende. 'echt': feste Bilder, wartet auf jedes fertig gemalte Bild.
  // (Der Browser legt Zeichenbefehle nur in eine Schlange; ohne Warten sieht man nicht, wie lange das Malen wirklich dauert.)
  var WEG = [1000, 1900], TU = [1200, 1360], FREI = [1420, 1620], VOLL = Math.min(2048, schirm);      // Tunnel: 1161 bis 1389
  var LISTE = [
    ['Fahrt 15 Sekunden: alte Art', 'dauer', WEG, 0, 0], ['Fahrt 15 Sekunden: neue Art', 'dauer', WEG, 1, 0], ['Fahrt 15 Sekunden: neue Art, scharf', 'dauer', WEG, 1, VOLL],
    ['Tunnel: alte Art', 'echt', TU, 0, 0], ['Tunnel: neue Art', 'echt', TU, 1, 0], ['Tunnel: neue Art, scharf', 'echt', TU, 1, VOLL],
    ['Draußen: alte Art', 'echt', FREI, 0, 0], ['Draußen: neue Art', 'echt', FREI, 1, 0], ['Draußen: neue Art, scharf', 'echt', FREI, 1, VOLL]
  ];
  function merken(offen) { try { localStorage.setItem(MERK, JSON.stringify({ offen: offen, werte: ergebnis })); } catch (e) {} }

  var probe = document.createElement('canvas'), px; probe.width = probe.height = 1; px = probe.getContext('2d');
  function warten() {                                // liest einen Bildpunkt zurueck: geht erst, wenn alles davor gemalt ist
    var gl = Z.ctx.gl;
    if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return; }
    px.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); px.getImageData(0, 0, 1, 1);
  }
  function naechste(n) {
    if (n >= LISTE.length) { merken(''); fertig(); return; }
    var V = LISTE[n], dauer = V[1] === 'dauer', b = V[4] || breite;
    merken(V[0]);
    zeile.textContent = 'Messung ' + (n + 1) + ' von ' + LISTE.length + ': ' + V[0];
    Z = V[3] ? ZN : ZA; c.style.display = V[3] ? 'none' : 'block'; halt.style.display = V[3] ? 'block' : 'none';
    if (V[3] && Z.ctx === Z.ctx2d) { ergebnis.push([V[0], 'geht nicht', '-', R.GLLeinwand.grund, '-']); naechste(n + 1); return; }
    if (Z.breite !== b) { Z.groesse(b, Math.round(b * innerHeight / innerWidth)); Z.probefahrt(L); }
    function bild(p) { fahre(V[2][0] + (V[2][1] - V[2][0]) * p); }
    var BILDER = 90, nr = -10, zeit = [], rech = 0, t0 = 0, vorher = 0, lang = 0, ort = 0, still = 0, stand = 0;
    function weiter(z) { ergebnis.push(z); setTimeout(function () { naechste(n + 1); }, 1200); }       // Pause: Schlange leeren
    function mittel() { return zeit.reduce(function (x, y) { return x + y; }, 0) / zeit.length; }
    requestAnimationFrame(function lauf(jetzt) {
      var a = performance.now(), m;
      if (dauer) {
        if (!t0) t0 = vorher = jetzt;
        var weg = (jetzt - t0) / 1000 * 60, w = V[2][1] - V[2][0], hier = Math.round(V[2][0] + weg % w), d = jetzt - vorher;
        if (d > 0) zeit.push(d); if (d > lang) { lang = d; ort = hier; } if (d > 60) { still++; stand += d; } vorher = jetzt;
        if (jetzt - t0 > 15000) { weiter([V[0], (mittel()).toFixed(1), Math.round(lang) + (lang > 60 ? ' bei ' + ort : ''), still + (still ? ' (' + (stand / 1000).toFixed(1) + ' s)' : ''), (rech / zeit.length).toFixed(1)]); return; }
        bild(weg % w / w); rech += performance.now() - a;
      } else {
        bild(Math.max(0, nr) / BILDER); m = performance.now(); warten();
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

  function tabelle(w) {
    var s = 'padding:3px 12px;white-space:pre;border-bottom:1px solid #bbb;text-align:right';
    return '<table style="border-collapse:collapse;font:600 18px system-ui,sans-serif;width:100%"><tr>' + ['Bergpass, alt gegen neu', 'ms je Bild', 'längstes ms', 'Stillstände', 'Rechnen ms'].map(function (t, k) { return '<th style="' + s + (k ? '' : ';text-align:left') + '">' + t + '</th>'; }).join('') + '</tr>' +
      w.map(function (z) { var f = z[1] <= 17 ? '#1f8a4c' : z[1] <= 25 ? '#a86400' : '#b00020'; return '<tr>' + z.map(function (t, k) { return '<td style="' + s + (k ? '' : ';text-align:left') + (k === 1 ? ';font-size:21px;color:' + f : '') + '">' + t + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  }
  function fertig() {
    c.style.display = halt.style.display = 'none'; zeile.style.display = 'none'; kinder.forEach(function (k) { k.style.display = 'none'; });
    tafel.style.display = 'block';
    tafel.innerHTML = '<div style="font-size:24px;margin-bottom:6px">Fertig. Bitte diese Tabelle fotografieren.</div>' + tabelle(ergebnis) +
      '<div style="margin-top:8px;font-size:16px">Bildbreite ' + breite + ', Bildschirm ' + schirm + (letzterFehler ? ', FEHLER ' + letzterFehler : '') + '</div>';
    window.messfahrtFertig = ergebnis;
  }
  start();
})();
