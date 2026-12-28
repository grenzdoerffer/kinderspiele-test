// Prüft das Anschauen der Bilder im Eistunnel (spiele/rennen/umschau.js), Edge ohne Fenster, Node ab 22, etwa 1 Minute:
// Knopf nur im Tunnel, das Rennen steht, drehen mit Tasten, Knöpfen und Finger, "Nächstes Bild" zeigt jede Szene des Tunnels,
// Weiterfahren zählt 3, 2, 1 und gibt das Tempo zurück, Bremsen bis zum Stand öffnet auch, "Zurück" führt ins Rennen.
// Andere Welt: vorher WELT=sommerwald setzen (wueste, unterwasser, planet, versunkenestadt, korallenriff, bergpass).
// Aufruf:  node werkzeuge/rennen-umschau-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..'), FOTOS = process.argv[2];
if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const server = http.createServer((q, a) => {
  let p = decodeURIComponent(q.url.split('?')[0]).slice(1); if (!p || p.endsWith('/')) p += 'index.html';
  let d; try { d = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' }); a.end(d);
});
const warte = ms => new Promise(r => setTimeout(r, ms));
let ws, nr = 0, fehler = 0; const offen = new Map(), konsole = [];
const ok = (gut, was) => { if (!gut) fehler++; console.log((gut ? '   ok      ' : '   FEHLER  ') + was); };
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const js = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description + ' in ' + x.slice(0, 90)); return r.result.value; };
const bis = async (x, ms = 8000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await js(x)) return true; await warte(50); } return false; };
const KC = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Space: 32, Enter: 13, Escape: 27 };
const taste = async (code, ms = 60) => { const o = { code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: KC[code] }; await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...o }); await warte(ms); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...o }); };
const maus = (type, x, y) => cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const mitte = async w => { const r = await js(`(()=>{const e=document.querySelector(${JSON.stringify(w)}),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return [x,y,!!t&&(t===e||e.contains(t)),r.width,r.height]})()`); if (!r[2]) throw new Error(w + ' ist verdeckt oder nicht da'); return r; };
const tipp = async (w, ms = 40) => { const r = await mitte(w); await maus('mousePressed', r[0], r[1]); await warte(ms); await maus('mouseReleased', r[0], r[1]); return r; };
const groesse = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const foto = async n => { if (!FOTOS) return; const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); fs.writeFileSync(path.join(FOTOS, n + '.jpg'), Buffer.from(r.data, 'base64')); };
// Spieler an eine Stelle des ersten Tunnels setzen (Teilstuecke ab Einfahrt)
const setze = (ab, tempo) => js(`(()=>{const l=Rennen.Lauf,s=l.strecke,L=s.segLaenge;const t=s.tunnel[0];let w=(t.von+Math.min(${ab},t.laenge*0.4)-s.ziellinie)*L;if(w<0)w+=s.laenge;const p=l.spieler;p.weg=w;p.x=0;p.tempo=${tempo};p.flug=null;return 1})()`);
const test = () => js('Rennen.Umschau.test()');
const an = 'Rennen.Umschau.an()', knopfDa = '!document.getElementById("umschau-knopf").hidden';

async function lauf() {
  await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/spiele/rennen/' });
  await bis('document.readyState === "complete" && !!(window.Rennen && Rennen.ZeichnerObjekt)');
  await js('document.querySelector("[data-land=' + (process.env.WELT || 'winterberge') + ']").click()');
  await bis('Rennen.Lauf.phase === "rennen"', 25000);
  await setze(-60, 0); await warte(150);
  ok(!await js(knopfDa), 'vor dem Tunnel: kein Knopf');
  await setze(90, 9000); await warte(120);
  ok(await js(knopfDa), 'im Tunnel: Knopf "Bilder anschauen"'); await foto('1-fahrt');
  await setze(90, 9000);
  await tipp('#umschau-knopf');
  ok(await js(an), 'Tipp öffnet das Umschauen');
  const v = await js('[Rennen.Lauf.zeit, Rennen.Lauf.spieler.weg, Rennen.Lauf.spieler.tempo, Rennen.Lauf.gegner[0].weg]');
  await warte(1300); await foto('2-vorn');
  const a = await test();
  await taste('ArrowLeft', 500); await warte(1800);
  const l = await test(); ok(l.schau && Math.abs(l.blick + Math.PI / 2) < 0.05, 'Pfeil links: steht vor einem Bild links (' + l.schau + ')'); await foto('3-links');
  const r = await mitte('#umschau-rechts'); ok(r[3] >= 60 && r[4] >= 60, 'Drehknopf groß genug: ' + Math.round(r[3]) + ' x ' + Math.round(r[4]));
  await tipp('#umschau-rechts', 1250); await warte(2000);
  const re = await test(); ok(re.schau && re.schau !== l.schau && Math.abs(re.blick - Math.PI / 2) < 0.05, 'Knopf rechts gehalten: steht vor einem Bild rechts (' + re.schau + ')');
  await tipp('#umschau-links', 1250); await warte(2000);
  ok((await test()).schau === l.schau, 'wieder links: dasselbe Bild wie vorher');
  const b0 = (await test()).blick; await maus('mousePressed', 400, 420); for (let x = 400; x <= 760; x += 30) { await maus('mouseMoved', x, 420); await warte(16); } const b1 = (await test()).blick; await maus('mouseReleased', 760, 420);
  ok(b1 < b0 - 0.4, 'Ziehen dreht den Blick'); await warte(1500);
  const gesehen = new Set(), n = a.bilder; let ohneText = 0;
  for (let i = 0; i < n; i++) { await tipp('#umschau-naechstes'); await warte(2600); const t = await test(); gesehen.add(t.schau); if (!t.schau || !await js('document.getElementById("umschau-text").textContent.length > 10')) ohneText++; await foto('4-bild-' + (i < 10 ? '0' : '') + i + '-' + t.schau); }
  const arten = Math.min(n, await js('(Rennen.Lauf.daten && Rennen.Lauf.daten.tunnel || Rennen.Zeichner.daten.tunnel).motive.length').catch(() => n) || n);      // mehr Szenen als Motive: dann kommt eines zweimal vor
  ok(gesehen.size === arten && !ohneText, '"Nächstes Bild" zeigt alle ' + n + ' Szenen des Tunnels (' + gesehen.size + ' von ' + arten + ' verschiedenen), jede mit Text');
  // Rückwärts: Bild für Bild bis zum ersten, der Standort wandert dabei stetig nach hinten
  for (let i = 0; i < n && (await test()).nr !== n - 1; i++) { await tipp("#umschau-naechstes"); await warte(2600); }
  const zurueck = [], tz = async () => (await test()).kz; let stetig = true, sprung = 0;
  for (let i = 0; i < n + 1 && !await js('document.getElementById("umschau-voriges").disabled'); i++) {
    let k = await tz(); const start = k;
    if (i % 2) await taste('ArrowDown'); else await tipp('#umschau-voriges');
    for (let q = 0; q < 26; q++) { await warte(100); const m = await tz(); if (m > k + 0.02) stetig = false; if (i) sprung = Math.max(sprung, k - m); k = m; }
    if (k > start - 1) stetig = false;
    zurueck.push((await test()).schau); if (i < 2) await foto('4-zurueck-' + i);
  }
  ok(zurueck.length === n - 1 && new Set(zurueck).size === n - 1 && !zurueck.includes(null) && stetig, '"Voriges Bild" und Pfeil runter: rollt rückwärts durch alle ' + (n - 1) + ' früheren Bilder (' + zurueck.length + ', größter Schritt ' + sprung.toFixed(2) + ')');
  ok(await js('document.getElementById("umschau-voriges").disabled'), 'beim ersten Bild ist der Knopf blass, weiter zurück geht es nicht');
  for (const g of [[667, 375], [1024, 768], [1180, 820]]) { await groesse(g[0], g[1]); await warte(300); ok(await js('(()=>{const a=document.getElementById("umschau-gehen").getBoundingClientRect(),b=document.getElementById("umschau-drehen").getBoundingClientRect();return a.left>b.right&&a.right<=innerWidth&&[...document.querySelectorAll("#umschau-gehen button")].every(k=>k.scrollWidth<=k.clientWidth&&k.getClientRects().length===1)&&document.getElementById("umschau-voriges").offsetWidth===document.getElementById("umschau-naechstes").offsetWidth})()'), g.join(' x ') + ': Knöpfe passen nebeneinander, beide Bildknöpfe gleich groß'); await foto('4-knoepfe-' + g[0]); }
  const w = await js('[Rennen.Lauf.zeit, Rennen.Lauf.spieler.weg, Rennen.Lauf.spieler.tempo, Rennen.Lauf.gegner[0].weg]');
  ok(JSON.stringify(v) === JSON.stringify(w), 'Zeit, Auto, Tempo und Gegner stehen die ganze Zeit still');
  await groesse(844, 390); await warte(1500); for (const k of ['links', 'rechts', 'voriges', 'naechstes', 'weiter', 'zurueck']) await mitte('#umschau-' + k);
  const s = await js('(()=>{const a=document.getElementById("umschau-gehen").getBoundingClientRect(),b=document.getElementById("umschau-drehen").getBoundingClientRect(),z=document.getElementById("umschau-zurueck").getBoundingClientRect(),c=document.getElementById("umschau-schild").getBoundingClientRect();return a.left>b.right&&c.left>z.right})()');
  ok(s, 'Handy: alle Knöpfe frei, nichts überdeckt sich'); await foto('5-handy'); await groesse(1180, 820); await warte(300);
  await tipp('#umschau-weiter'); await warte(300);
  ok(!await js(an) && await js('document.getElementById("pause-text").classList.contains("zahl")'), 'Weiterfahren: es zählt 3, 2, 1');
  await bis('document.getElementById("pause").hidden'); const t2 = await js('Rennen.Lauf.spieler.tempo');
  ok(t2 > v[2] * 0.9, 'danach fährt das Auto mit dem Tempo von vorher (' + Math.round(v[2]) + ', ' + Math.round(t2) + ')');
  await setze(120, 9000); await warte(60); await taste('ArrowDown', process.env.WELT === 'bergpass' ? 2600 : 1800);
  ok(await js(an) && await js('Rennen.Lauf.spieler.tempo') > 7000, 'Bremsen bis zum Stand öffnet das Umschauen, das Tempo ist gemerkt');
  await warte(700); await taste('Space'); await warte(200); ok(!await js(an), 'Leertaste: weiterfahren');
  await bis('document.getElementById("pause").hidden');
  await setze(150, 9000); await warte(60); await tipp('#umschau-knopf'); await warte(800); await tipp('#umschau-zurueck'); await warte(200);
  ok(!await js(an) && await js('document.getElementById("startschirm").style.display === "none"'), '"Zurück" führt ins Rennen, nicht zum Startbild');
  await bis('document.getElementById("pause").hidden');
  await setze(150, 9000); await warte(60); await tipp('#umschau-knopf'); await warte(200);
  await groesse(820, 1180); await warte(500); ok(await js('getComputedStyle(document.getElementById("drehen")).display !== "none" && document.elementFromPoint(400,600).closest("#drehen") !== null'), 'hochkant: Hinweis zum Drehen liegt darüber');
  await groesse(1180, 820); await warte(500); ok(await js(an), 'wieder quer: geht weiter');
  await js('document.getElementById("umschau-bild").getContext("webgl").getExtension("WEBGL_lose_context").loseContext()'); await warte(500);
  ok(!await js(an), 'fällt die Grafik aus, geht das Rennen weiter');
  ok(!konsole.length, 'keine Skriptfehler ' + konsole.join(' | '));
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'umschau-')), port = 9800 + Math.floor(Math.random() * 300);
  const edge = spawn(EDGE, ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + profil, 'about:blank'], { stdio: 'ignore' });
  try {
    let z; for (let i = 0; i < 100 && !z; i++) { await warte(100); try { z = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* noch nicht da */ } }
    ws = new WebSocket(z.webSocketDebuggerUrl); await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && offen.has(d.id)) { const o = offen.get(d.id); offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); } else if (d.method === 'Runtime.exceptionThrown') konsole.push((d.params.exceptionDetails.exception || {}).description); };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await groesse(1180, 820);
    await lauf();
  } catch (e) { fehler++; console.log(e.stack); }
  finally { edge.kill(); server.close(); }
  console.log(fehler ? 'GESAMT: FEHLER' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
