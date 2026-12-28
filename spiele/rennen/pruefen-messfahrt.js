// Messfahrt fuer das iPad (nur Pruefwerkzeug, im Spiel NICHT geladen): faehrt in jeder Welt immer dieselben Stellen ab und zeigt am Ende eine Tabelle zum Abfotografieren. Sendet nichts.
// Seite: pruefen-messfahrt.html (aus index.html erzeugt mit  python spiele/rennen/pruefen-messfahrt-bauen.py)
(function () {
  'use strict';
  var R = window.Rennen, T = R.Technik, NUMMER = 13074, MERK = 'kinderspiele.rennen.messfahrt.9';
  var i, alle = document.body.children;
  function el(t, stil, text) { var e = document.createElement(t); e.style.cssText = stil; if (text) e.textContent = text; document.body.appendChild(e); return e; }
  var kinder = [];
  for (i = 0; i < alle.length; i++) if (alle[i].tagName !== 'SCRIPT') { kinder.push(alle[i]); alle[i].style.display = 'none'; }
  var c = el('canvas', 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1'), halt = el('div', 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1'), g2 = el('canvas', 'display:block;width:100%;height:100%');
  halt.appendChild(g2);
  var zeile = el('div', 'position:fixed;left:0;right:0;bottom:0;padding:10px;background:rgba(0,0,0,.65);color:#fff;font:600 20px system-ui,sans-serif;text-align:center;z-index:9');
  var tafel = el('div', 'position:fixed;left:0;top:0;right:0;bottom:0;background:#fff;color:#111;font:600 20px system-ui,sans-serif;overflow:auto;padding:14px 20px;z-index:10;box-sizing:border-box');
  var Z, ZA, ZN, S, L, breite = 1024, an = {}, ergebnis = [], aus = {}, wo = '', letzterFehler = '', lauf = 0, plan = [], stelle = 0;
  window.onerror = function (m, u, z) { letzterFehler = String(m).slice(0, 90) + ' (' + String(u).split('/').pop().split('?')[0] + ':' + z + ')'; if (tafel.style.display !== 'none') zeile.textContent = 'FEHLER ' + letzterFehler; };
  function sagen(t) { wo = t; zeile.textContent = 'Messung ' + (stelle + 1) + ' von ' + plan.length + ': ' + t; }
  try { breite = parseInt(localStorage.getItem('kinderspiele.rennen.bildbreite.3'), 10) || 0; } catch (e) {}
  var schirm = Math.round(Math.max(innerWidth, innerHeight) * (window.devicePixelRatio || 1));
  if (!breite) breite = Math.min(2048, schirm);

  // Startseite: alles auf einmal oder jede Welt einzeln. Fertige Werte bleiben gespeichert, auch wenn die Seite haengt oder neu laedt.
  function start() {
    var a = null; try { a = JSON.parse(localStorage.getItem(MERK) || 'null'); } catch (e) {}
    if (a) ergebnis = a.werte || [];
    menue(a && a.offen ? 'Zuletzt abgebrochen bei: ' + a.offen : '');
  }
  function menue(hinweis) {
    tafel.style.display = 'block'; halt.style.display = 'none'; zeile.style.display = 'none';
    tafel.innerHTML = '<h1 style="margin:6px 0;font-size:26px">Messfahrt 14.30</h1><p style="margin:4px 0 8px">Die erste Taste misst alle Welten, etwa fünf Minuten. Bitte dabei nichts antippen. Jede Welt geht auch einzeln.</p>' +
      (hinweis ? '<p style="color:#b00020;margin:4px 0 8px">' + hinweis + '</p>' : '') + '<div id="mf-tasten"></div>' + (ergebnis.length ? tabelle(ergebnis) : '') +
      '<div style="margin-top:8px;font-size:15px">Bildschirm ' + schirm + (letzterFehler ? ', FEHLER ' + letzterFehler : '') + '</div>';
    function taste(text, id, gross, was) {
      var k = document.createElement('button'); k.textContent = text; if (id) k.id = id;
      k.style.cssText = 'font:700 ' + (gross ? 24 : 18) + 'px system-ui,sans-serif;padding:' + (gross ? '16px 28px' : '13px 16px') + ';margin:0 8px 8px 0;border-radius:14px;border:0;color:#fff;background:' + (gross ? '#1f8a4c' : '#355c8a');
      k.onclick = was; document.getElementById('mf-tasten').appendChild(k);
    }
    taste('Alle Welten messen', 'mf-los', true, function () { ergebnis = []; los(LISTE); });
    var fehlt = LISTE.filter(function (v) { return !ergebnis.some(function (z) { return z[0] === v[0] && z[1] === v[1] && z[3].toFixed; }); });
    if (ergebnis.length && fehlt.length) taste('Nur die fehlenden messen', 'mf-rest', true, function () { los(fehlt); });
    document.getElementById('mf-tasten').appendChild(document.createElement('br'));
    function kurz(v) { return v[0].replace(VOLLNAME, ''); }
    var namen = []; LISTE.forEach(function (v) { if (v[0].indexOf(KONTROLLE) && namen.indexOf(kurz(v)) < 0) namen.push(kurz(v)); });
    namen.forEach(function (n) { taste(n, '', false, function () { los(LISTE.filter(function (v) { return kurz(v) === n; })); }); });
  }
  function los(liste) { plan = liste; letzterFehler = ''; tafel.style.display = 'none'; zeile.style.display = 'block'; stelle = 0; naechste(0); }

  // Welt laden wie im Spiel: die Bilder der vorigen Welt werden vorher freigegeben
  function welt(nummer, meine, weiter) {
    var land = R.LandschaftWahl.fuer(nummer), pfade = R.Bilder.pfade(land), name = plan[stelle][0];
    R.Bilder.nurBehalten(pfade); sagen(name + ', Bilder laden');
    R.Bilder.laden(pfade, function (n, g) { if (meine === lauf) sagen(name + ', Bild ' + n + ' von ' + g); }, function () {
      if (meine !== lauf) return;
      var daten, regeln, schritte = [['Strecke bauen', function () {
        daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nummer, land, R.Daten.sommer), land); regeln = R.Niveau.regeln(10);
        S = R.Strecke.bauen(daten, T); R.Inhalte.setzen(S, daten, regeln);
        L = R.Rennlauf.neu(S, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 });
      }], ['Bilder vorbereiten', function () {
        jetztWelt = 0;
        if (!ZN) { ZN = new R.Zeichner(g2, S); ZN.spielerAuto = L.auto; ZN.groesse(VOLL, Math.round(VOLL * innerHeight / innerWidth)); }
        else { ZN.spielerAuto = L.auto; ZN.streckeSetzen(S); }
      }], ['Bilder in den Grafikspeicher', function () { ZN.vorwaermen(); }], ['Probefahrt', function () { ZN.probefahrt(L); jetztWelt = nummer; }]];
      (function dran(k) {                             // jeder Schritt einzeln und vorher angesagt: haengt es, sieht man wo
        if (meine !== lauf) return;
        if (k >= schritte.length) { weiter(); return; }
        sagen(name + ', ' + schritte[k][0]); merken(name + ', ' + schritte[k][0]);
        setTimeout(function () { if (meine === lauf && versuchen(schritte[k][1])) dran(k + 1); }, 60);
      })(0);
    });
  }
  function versuchen(f) { try { f(); return true; } catch (e) { fehlschlag(String(e && e.message || e)); return false; } }
  function eintragen(w) {                             // alten Wert derselben Messung ersetzen, sofort sichern
    ergebnis = ergebnis.filter(function (z) { return !(z[0] === w[0] && z[1] === w[1]); }).concat([w]);
    merken('');
  }
  function fehlschlag(grund) {
    var V = plan[stelle]; letzterFehler = V[0] + ', ' + wo.replace(V[0] + ', ', '') + ': ' + grund.slice(0, 110);
    lauf++; eintragen([V[0], V[1], V[3], 'Fehler', '', 0, '-']);
    setTimeout(function () { naechste(stelle + 1); }, 800);
  }

  // art 'dauer': freie Fahrt mit Tempo 120, zaehlt Stillstaende. 'tunnel' und 'runde': feste Stellen, wartet auf jedes fertig gemalte Bild.
  // (Der Browser legt Zeichenbefehle nur in eine Schlange; ohne Warten sieht man nicht, wie lange das Malen wirklich dauert.)
  var VOLL = 2048, GANZ = schirm > VOLL ? schirm : 2360, jetztWelt = 0, VOLLNAME = ', volle Schärfe', KONTROLLE = 'Kontrolle ', LISTE = [[KONTROLLE + 'Anfang', 'tunnel', NUMMER, VOLL], ['Fahrt', 'dauer', NUMMER, GANZ]];      // Name, Art, Strecke, Bildbreite
  [['Bergpass', NUMMER], ['Wüste', 3015], ['Winterberge', 3002], ['Sommerwald', 3300], ['Versunkene Stadt', 8535], ['Hochstadt', 11501], ['Roter Planet', 3007], ['Korallenriff', 10001]].forEach(function (w, k) {
    if (k === 4) LISTE.push([KONTROLLE + 'Mitte', 'tunnel', NUMMER, VOLL]);      // dieselbe Szene am Anfang, in der Mitte und am Ende: zeigt, ob das iPad unterwegs langsamer wird
    [['', VOLL], [VOLLNAME, GANZ]].forEach(function (g) { ['tunnel', 'runde'].forEach(function (a) { LISTE.push([w[0] + g[0], a, w[1], g[1]]); }); });      // jede Welt in beiden Schaerfen, ohne neu zu laden
  });
  LISTE.push([KONTROLLE + 'Ende', 'tunnel', NUMMER, VOLL]);
  function merken(offen) { try { localStorage.setItem(MERK, JSON.stringify({ offen: offen, werte: ergebnis })); } catch (e) {} }

  var probe = document.createElement('canvas'), px; probe.width = probe.height = 1; px = probe.getContext('2d');
  function warten() {                                // liest einen Bildpunkt zurueck: geht erst, wenn alles davor gemalt ist
    var gl = Z.ctx.gl;
    if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return; }
    px.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); px.getImageData(0, 0, 1, 1);
  }
  function naechste(n) {
    var meine = ++lauf, V = plan[n], dauer, b;
    if (!V) { merken(''); fertig(); return; }
    stelle = n; dauer = V[1] === 'dauer'; b = V[3];
    sagen(V[0]); merken(V[0]);
    setTimeout(function () { if (meine === lauf) fehlschlag('nach 60 Sekunden nicht fertig'); }, 60000);
    if (jetztWelt !== V[2]) { welt(V[2], meine, function () { setTimeout(function () { if (meine === lauf) versuchen(function () { messen(n, V, dauer, b, meine); }); }, 600); }); return; }
    versuchen(function () { messen(n, V, dauer, b, meine); });
  }
  function messen(n, V, dauer, b, meine) {
    sagen(V[0] + ', ' + (dauer ? 'Fahrt' : V[1] === 'tunnel' ? 'Tunnel' : 'Runde')); merken(wo);
    Z = ZN; halt.style.display = 'block';
    if (Z.breite !== b) { Z.groesse(b, Math.round(b * innerHeight / innerWidth)); Z.probefahrt(L); }
    if (Z.ctx === Z.ctx2d) { fehlschlag('alte Zeichenart, ' + R.GLLeinwand.grund); return; }
    var N = S.teile.length, tu = S.tunnel && S.tunnel[0], von = 900, bis = 2700;
    if (V[1] === 'runde') { von = 0; bis = N; }
    if (V[1] === 'tunnel') { von = tu.von - 20; bis = tu.von + tu.laenge; }
    function bild(p) { fahre(Math.floor(von + (bis - von) * p) % N); }
    var BILDER = V[1] === 'runde' ? 150 : 80, nr = -10, zeit = [], rech = 0, t0 = 0, vorher = 0, lang = 0, ort = 0, still = 0, stand = 0, sprung = 0, alt = 0;
    function weiter(z) { eintragen([V[0], V[1], b].concat(z)); lauf++; setTimeout(function () { naechste(n + 1); }, 800); }       // Pause: Schlange leeren
    function mittel() { return zeit.reduce(function (x, y) { return x + y; }, 0) / zeit.length; }
    requestAnimationFrame(function takt(jetzt) { if (meine === lauf) versuchen(function () { schritt(jetzt, takt); }); });
    function schritt(jetzt, takt) {
      var a = performance.now(), m;
      if (dauer) {
        if (!t0) t0 = vorher = jetzt;
        var weg = (jetzt - t0) / 1000 * 60, w = bis - von, hier = Math.round(von + weg % w), d = jetzt - vorher;
        if (d > 0) zeit.push(d); if (hier < alt || zeit.length < 2) sprung = 4; alt = hier;      // Beginn und Ruecksprung von 2700 auf 900 gibt es im Spiel nicht: die vier Bilder danach zaehlen nicht
        if (sprung) sprung--; else if (d > lang) { lang = d; ort = hier; } if (d > 60 && !sprung) { still++; stand += d; } vorher = jetzt;
        if (jetzt - t0 > 30000) { weiter([mittel(), lang, ort, rech / zeit.length, still, stand]); return; }
        bild(weg % w / w); rech += performance.now() - a;
      } else {
        var p = Math.max(0, nr) / BILDER;
        if (V[1] === 'runde') { bild(p); warten(); a = performance.now(); }      // weiter Sprung: einmal vorab, damit nur das Malen zaehlt
        bild(p); m = performance.now(); warten();
        if (nr >= 0) { rech += m - a; m = performance.now() - a; zeit.push(m); if (m > lang) { lang = m; ort = Math.floor(von + (bis - von) * p); } }
        if (++nr >= BILDER) { weiter([mittel(), lang, ort, rech / BILDER]); return; }
      }
      if (Z.ctx === Z.ctx2d) throw new Error('alte Zeichenart, ' + R.GLLeinwand.grund);
      requestAnimationFrame(takt);
    }
  }

  function fahre(seg) {
    var z = L.spieler, SL = T.segmentLaenge;
    z.position = seg * SL; z.weg = z.position + T.autoZ - S.ziellinie * SL; z.tempo = T.hoechstTempo; z.zeitGesamt = L.zeit = 3 + seg / 60;
    z.x = 0.45; z.richtung = seg / 100;
    L.gegner.forEach(function (g, k) { g.weg = z.weg + (5 + k * 5) * SL; g.x = k % 2 ? 0.45 : -0.45; });
    Z.zeichne(z, L);
  }

  function tabelle(w) {
    var s = 'padding:2px 12px;white-space:pre;border-bottom:1px solid #bbb;text-align:right', zeilen = [], je = {}, kopf = '', gleich = [];
    (w || []).forEach(function (z) {
      if (z[0].indexOf(KONTROLLE) === 0) { gleich.push(z[0].slice(KONTROLLE.length) + ' ' + (z[3].toFixed ? z[3].toFixed(1) + ' ms' : z[3])); return; }
      if (z[1] === 'dauer') { kopf = 'Bergpass 14.30, Fahrt 30 Sekunden: ' + (z[3].toFixed ? z[3].toFixed(1) + ' ms, längstes ' + Math.round(z[4]) + ' ms bei ' + z[5] + ', Stillstände ' + z[7] : z[3]); return; }
      if (!je[z[0]]) zeilen.push(je[z[0]] = { name: z[0], breite: z[2] });
      je[z[0]][z[1]] = z;
    });
    function zelle(t, links, farbe) { return '<td style="' + s + (links ? ';text-align:left' : '') + (farbe ? ';font-size:21px;color:' + farbe : '') + '">' + t + '</td>'; }
    function werte(z) {
      if (!z) return zelle('') + zelle('');
      if (!z[3].toFixed) return zelle(z[3]) + zelle(z[4]);
      return zelle(z[3].toFixed(1), false, z[3] <= 12 ? '#1f8a4c' : z[3] <= 16 ? '#a86400' : '#b00020') + zelle(Math.round(z[4]) + ' bei ' + z[5]);
    }
    return '<div style="margin:4px 0 8px">' + kopf + (gleich.length ? '<br>Immer dieselbe Szene: ' + gleich.join(', ') : '') + '</div><table style="border-collapse:collapse;font:600 18px system-ui,sans-serif;width:100%"><tr>' +
      ['Welt', 'Breite', 'Tunnel ms', 'längstes', 'Runde ms', 'längstes', 'Rechnen'].map(function (t, k) { return '<th style="' + s + (k ? '' : ';text-align:left') + '">' + t + '</th>'; }).join('') + '</tr>' +
      zeilen.map(function (o) { var r = o.runde; return '<tr>' + zelle(o.name, true) + zelle(o.breite) + werte(o.tunnel) + werte(r) + zelle(r && r[6].toFixed ? r[6].toFixed(1) : '') + '</tr>'; }).join('') + '</table>';
  }
  function fertig() {
    menue(''); window.messfahrtFertig = ergebnis;
    var h = document.createElement('div'); h.style.cssText = 'font-size:24px;margin-bottom:6px'; h.textContent = 'Fertig. Bitte diese Seite fotografieren.'; tafel.insertBefore(h, tafel.firstChild);
    tafel.appendChild(document.getElementById('mf-tasten'));      // Tabelle nach oben, damit sie auf ein Foto passt
  }
  start();
})();
