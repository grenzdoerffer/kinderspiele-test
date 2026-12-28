// Messfahrt fuer das iPad (nur Pruefwerkzeug, im Spiel NICHT geladen): faehrt in jeder Welt immer dieselben Stellen ab und zeigt am Ende eine Tabelle zum Abfotografieren. Sendet nichts.
// Seite: pruefen-messfahrt.html (aus index.html erzeugt mit  python spiele/rennen/pruefen-messfahrt-bauen.py)
(function () {
  'use strict';
  var R = window.Rennen, T = R.Technik, NUMMER = 13074, MERK = 'kinderspiele.rennen.messfahrt.6';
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
    tafel.innerHTML = '<h1 style="margin:10px 0">Messfahrt durch alle Welten</h1><p id="mf-text">Bilder werden geladen ...</p>' + alt();
    welt(NUMMER, function () {
      document.getElementById('mf-text').innerHTML = 'Das Auto fährt etwa zwei Minuten von allein durch alle acht Welten, das Bild darf dabei ruckeln und springen. Bitte so lange nichts antippen. Danach erscheint eine Tabelle.';
      var k = document.createElement('button'); k.textContent = 'Messfahrt starten';
      k.style.cssText = 'font:700 28px system-ui,sans-serif;padding:22px 36px;border-radius:16px;border:0;background:#1f8a4c;color:#fff';
      k.id = 'mf-los'; k.onclick = function () { tafel.style.display = 'none'; naechste(0); };
      document.getElementById('mf-text').parentNode.insertBefore(k, document.getElementById('mf-text').nextSibling);
    });
  }
  // Welt laden wie im Spiel: die Bilder der vorigen Welt werden vorher freigegeben
  function welt(nummer, weiter) {
    var land = R.LandschaftWahl.fuer(nummer), pfade = R.Bilder.pfade(land);
    R.Bilder.nurBehalten(pfade);
    R.Bilder.laden(pfade, null, function () {
      var daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nummer, land, R.Daten.sommer), land), regeln = R.Niveau.regeln(10);
      S = R.Strecke.bauen(daten, T); R.Inhalte.setzen(S, daten, regeln);
      L = R.Rennlauf.neu(S, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 });
      if (!ZN) { ZN = new R.Zeichner(g2, S); ZN.spielerAuto = L.auto; ZN.groesse(VOLL, Math.round(VOLL * innerHeight / innerWidth)); }
      else { ZN.spielerAuto = L.auto; ZN.streckeSetzen(S); }
      ZN.vorwaermen(); ZN.probefahrt(L); jetztWelt = nummer;
      weiter();
    });
  }
  function alt() {                                    // letzte, vielleicht abgebrochene Messung
    try { var a = JSON.parse(localStorage.getItem(MERK) || 'null'); if (a && a.offen) return '<p style="color:#b00020">Die letzte Messfahrt brach ab bei: ' + a.offen + '</p>' + tabelle(a.werte); } catch (e) {}
    return '';
  }

  // art 'dauer': freie Fahrt mit Tempo 120, zaehlt Stillstaende. 'tunnel' und 'runde': feste Stellen, wartet auf jedes fertig gemalte Bild.
  // (Der Browser legt Zeichenbefehle nur in eine Schlange; ohne Warten sieht man nicht, wie lange das Malen wirklich dauert.)
  var VOLL = 2048, GANZ = schirm > VOLL ? schirm : 2360, jetztWelt = 0, LISTE = [['Fahrt', 'dauer', NUMMER, VOLL]];      // Name, Art, Strecke, Bildbreite
  [['Bergpass', NUMMER, VOLL], ['Bergpass, volle Schärfe', NUMMER, GANZ], ['Wüste', 3015, VOLL], ['Winterberge', 3002, VOLL], ['Sommerwald', 3300, VOLL], ['Versunkene Stadt', 8535, VOLL],
    ['Hochstadt', 11501, VOLL], ['Roter Planet', 3007, VOLL], ['Korallenriff', 10001, VOLL]].forEach(function (w) { ['tunnel', 'runde'].forEach(function (a) { LISTE.push([w[0], a, w[1], w[2]]); }); });
  function merken(offen) { try { localStorage.setItem(MERK, JSON.stringify({ offen: offen, werte: ergebnis })); } catch (e) {} }

  var probe = document.createElement('canvas'), px; probe.width = probe.height = 1; px = probe.getContext('2d');
  function warten() {                                // liest einen Bildpunkt zurueck: geht erst, wenn alles davor gemalt ist
    var gl = Z.ctx.gl;
    if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return; }
    px.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); px.getImageData(0, 0, 1, 1);
  }
  function naechste(n) {
    if (n >= LISTE.length) { merken(''); fertig(); return; }
    var V = LISTE[n], dauer = V[1] === 'dauer', b = V[3];
    merken(V[0]);
    zeile.textContent = 'Messung ' + (n + 1) + ' von ' + LISTE.length + ': ' + V[0];
    if (jetztWelt !== V[2]) { welt(V[2], function () { setTimeout(function () { naechste(n); }, 600); }); return; }
    Z = ZN; halt.style.display = 'block';
    if (Z.breite !== b) { Z.groesse(b, Math.round(b * innerHeight / innerWidth)); Z.probefahrt(L); }
    if (Z.ctx === Z.ctx2d) { ergebnis.push([V[0], V[1], b, 'geht nicht', R.GLLeinwand.grund, 0, '-']); naechste(n + 1); return; }
    var N = S.teile.length, tu = S.tunnel && S.tunnel[0], von = 900, bis = 2700;
    if (V[1] === 'runde') { von = 0; bis = N; }
    if (V[1] === 'tunnel') { von = tu.von - 20; bis = tu.von + tu.laenge; }
    function bild(p) { fahre(Math.floor(von + (bis - von) * p) % N); }
    var BILDER = V[1] === 'runde' ? 150 : 80, nr = -10, zeit = [], rech = 0, t0 = 0, vorher = 0, lang = 0, ort = 0, still = 0, stand = 0;
    function weiter(z) { ergebnis.push([V[0], V[1], b].concat(z)); setTimeout(function () { naechste(n + 1); }, 800); }       // Pause: Schlange leeren
    function mittel() { return zeit.reduce(function (x, y) { return x + y; }, 0) / zeit.length; }
    requestAnimationFrame(function lauf(jetzt) {
      var a = performance.now(), m;
      if (dauer) {
        if (!t0) t0 = vorher = jetzt;
        var weg = (jetzt - t0) / 1000 * 60, w = bis - von, hier = Math.round(von + weg % w), d = jetzt - vorher;
        if (d > 0) zeit.push(d); if (d > lang) { lang = d; ort = hier; } if (d > 60) { still++; stand += d; } vorher = jetzt;
        if (jetzt - t0 > 30000) { weiter([mittel(), lang, ort, rech / zeit.length, still, stand]); return; }
        bild(weg % w / w); rech += performance.now() - a;
      } else {
        var p = Math.max(0, nr) / BILDER;
        if (V[1] === 'runde') { bild(p); warten(); a = performance.now(); }      // weiter Sprung: einmal vorab, damit nur das Malen zaehlt
        bild(p); m = performance.now(); warten();
        if (nr >= 0) { rech += m - a; m = performance.now() - a; zeit.push(m); if (m > lang) { lang = m; ort = Math.floor(von + (bis - von) * p); } }
        if (++nr >= BILDER) { weiter([mittel(), lang, ort, rech / BILDER]); return; }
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
    var s = 'padding:4px 12px;white-space:pre;border-bottom:1px solid #bbb;text-align:right', zeilen = [], je = {}, kopf = '';
    (w || []).forEach(function (z) {
      if (z[1] === 'dauer') { kopf = 'Bergpass 14.10, Fahrt 30 Sekunden: ' + (z[3].toFixed ? z[3].toFixed(1) + ' ms, längstes ' + Math.round(z[4]) + ' ms bei ' + z[5] + ', Stillstände ' + z[7] : z[3] + ' ' + z[4]); return; }
      if (!je[z[0]]) zeilen.push(je[z[0]] = { name: z[0], breite: z[2] });
      je[z[0]][z[1]] = z;
    });
    function zelle(t, links, farbe) { return '<td style="' + s + (links ? ';text-align:left' : '') + (farbe ? ';font-size:21px;color:' + farbe : '') + '">' + t + '</td>'; }
    function werte(z) {
      if (!z) return zelle('') + zelle('');
      if (!z[3].toFixed) return zelle(z[3]) + zelle(z[4]);
      return zelle(z[3].toFixed(1), false, z[3] <= 12 ? '#1f8a4c' : z[3] <= 16 ? '#a86400' : '#b00020') + zelle(Math.round(z[4]) + ' bei ' + z[5]);
    }
    return '<div style="margin:4px 0 8px">' + kopf + '</div><table style="border-collapse:collapse;font:600 18px system-ui,sans-serif;width:100%"><tr>' +
      ['Welt', 'Breite', 'Tunnel ms', 'längstes', 'Runde ms', 'längstes', 'Rechnen'].map(function (t, k) { return '<th style="' + s + (k ? '' : ';text-align:left') + '">' + t + '</th>'; }).join('') + '</tr>' +
      zeilen.map(function (o) { var r = o.runde; return '<tr>' + zelle(o.name, true) + zelle(o.breite) + werte(o.tunnel) + werte(r) + zelle(r && r[6].toFixed ? r[6].toFixed(1) : '') + '</tr>'; }).join('') + '</table>';
  }
  function fertig() {
    c.style.display = halt.style.display = 'none'; zeile.style.display = 'none'; kinder.forEach(function (k) { k.style.display = 'none'; });
    tafel.style.display = 'block';
    tafel.innerHTML = '<div style="font-size:24px;margin-bottom:6px">Fertig. Bitte diese Tabelle fotografieren.</div>' + tabelle(ergebnis) +
      '<div style="margin-top:8px;font-size:16px">Bildschirm ' + schirm + (letzterFehler ? ', FEHLER ' + letzterFehler : '') + '</div>';
    window.messfahrtFertig = ergebnis;
  }
  start();
})();
