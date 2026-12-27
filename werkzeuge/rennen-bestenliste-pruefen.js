// Prüft die Bestenliste des Rennens (spiele/rennen/bestenliste.js), die nur auf dem eigenen Gerät liegt.
// Läuft auf diesem PC, Edge ohne Fenster, Node ab 22, etwa 1 Minute.
// Aufruf:  node werkzeuge/rennen-bestenliste-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..'), FOTOS = process.argv[2];
if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const angefragt = [];
const server = http.createServer((q, a) => {
  angefragt.push(q.url);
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
async function lauf() {
  const adresse = 'http://127.0.0.1:' + server.address().port;
  const oeffnen = async () => { await cdp('Page.navigate', { url: adresse + '/spiele/rennen/' }); await warte(400); await bis('document.readyState === "complete" && !!(window.Rennen && Rennen.ZeichnerObjekt)'); };
  await oeffnen(); await js('localStorage.clear()'); await oeffnen();
  await js('window.netz=[];const f0=window.fetch;window.fetch=function(u){netz.push(String(u));return f0.apply(this,arguments)};1');
  const w = await js(`(()=>{const B=Rennen.Bestenliste,W=Rennen.LandschaftWahl;return W.reihenfolge.filter(w=>W.schluessel(B.STRECKEN[w])!==w)})()`);
  ok(w.length === 0, 'jede Welt hat eine passende Rekordstrecke');
  const t = id => js(`document.getElementById('${id}').textContent`), sichtbar = id => js(`getComputedStyle(document.getElementById('${id}')).display !== 'none'`);
  const voll = () => js('document.querySelectorAll("#bl-zeilen li:not(.leer)").length'), gelb = () => js('[...document.querySelectorAll("#bl-zeilen li")].findIndex(e=>e.classList.contains("ich"))');
  // haelt fest, womit jedes Rennen beginnt: Laenge, Dinge auf der Strecke, Gegner und Verkehr
  const mitschreiben = () => js(`(()=>{const R=Rennen.Rennlauf,f=R.neu;window.spur=[];R.neu=function(strecke,regeln,samen){const l=f.apply(this,arguments);
    const flach=o=>JSON.stringify(o,(k,v)=>typeof v==='function'||(v&&typeof v==='object'&&(v===strecke||v===l||v instanceof Node))?undefined:v);
    spur.push([samen,l.gesamtWeg,flach(l.gegner),flach(l.verkehr),flach(strecke.teile.map(t=>[t.kurve,t.hindernis,t.stern,t.dinge,t.objekte,t.inhalt]))].join('|'));return l};return 1})()`);
  const fahren = async zeit => {
    await bis('Rennen.Lauf.phase === "start" || Rennen.Lauf.phase === "rennen"', 30000);
    await bis('Rennen.Lauf.phase === "rennen"', 30000); await warte(300);
    await js(`(()=>{const l=Rennen.Lauf;l.zeit=${zeit};l.spieler.weg=l.gesamtWeg-500;l.spieler.tempo=9000;return 1})()`);
    await bis('Rennen.Lauf.phase === "ziel"'); await warte(900);
  };
  await foto('0-start'); await mitschreiben();
  await tipp('#pille-liste'); await warte(300);
  ok(await voll() === 0 && /noch keine Zeit/.test(await t('bl-text')) && await t('bl-ich') !== '', 'leere Liste, Name "' + await t('bl-ich') + '"');
  await tipp('[data-bl=planet]'); await tipp('#bl-start'); await fahren(150);
  ok(/Neue Bestzeit/.test(await t('ziel-warten')) && !await sichtbar('neue-strecke'), 'Ergebnis: "' + await t('ziel-warten') + '"'); await foto('1-ergebnis');
  ok(/5843/.test(await t('ziel-strecke')), 'feste Strecke: ' + await t('ziel-strecke'));
  await tipp('#nochmal'); await fahren(170); ok(/^Platz 2 /.test(await t('ziel-warten')), '"Nochmal", langsamer: "' + await t('ziel-warten') + '"');
  const sp = await js('spur'); ok(sp.length === 2 && sp[0] === sp[1] && sp[0].length > 5000, 'zweimal dieselbe Strecke mit denselben Gegnern (' + sp[0].length + ' Zeichen verglichen)');
  await tipp('#ziel-zurueck'); await warte(400);
  ok(await sichtbar('bl-liste') && !await sichtbar('startschirm') && await voll() === 2 && await gelb() === 1, '"Zurück" führt zur Liste, die neue Zeit ist gelb');
  const erster = await t('bl-ich');
  await tipp('#bl-wer'); await warte(200); const v = await t('bl-name'); await tipp('#bl-anderer'); const v2 = await t('bl-name'); ok(v !== v2, 'anderer Name');
  await tipp('#bl-nehmen'); await warte(200); ok(await t('bl-ich') === v2, 'neuer Name: ' + v2);
  await tipp('#bl-start'); await fahren(140); await tipp('#ziel-zurueck'); await warte(400);
  ok(await js('document.querySelector("#bl-zeilen li").children[1].textContent') === v2 && await gelb() === 0, 'zweite Person steht mit eigenem Namen auf Platz 1');
  await tipp('#bl-wer'); await warte(200); await foto('2-namen'); await tipp('#bl-fahrer button:nth-child(2)'); await warte(200); ok(await t('bl-ich') === erster, 'zurück zum ersten Namen');
  await tipp('[data-bl=wueste]'); await warte(200); ok(await voll() === 0, 'jede Welt hat eine eigene Liste');
  await js(`localStorage.setItem('kinderspiele.rennen.liste.planet', JSON.stringify({fassung:1,zeiten:[0,1,2,3,4,5,6,7,8,9].map(i=>[130000+i*4000,i,i*2])}))`);
  await tipp('[data-bl=planet]'); await tipp('#bl-start'); await fahren(200);
  ok(/nicht unter den besten 10/.test(await t('ziel-warten')), 'zu langsam: "' + await t('ziel-warten') + '"');
  await tipp('#nochmal'); await fahren(131); await tipp('#ziel-zurueck'); await warte(400); ok(await voll() === 10 && await gelb() === 1, 'höchstens zehn Plätze'); await foto('3-liste');
  await oeffnen(); await tipp('#pille-liste'); await tipp('[data-bl=planet]'); await warte(200); ok(await voll() === 10 && await gelb() === -1 && await t('bl-ich') === erster, 'nach dem Neuöffnen ist alles noch da');
  await js(`localStorage.setItem('kinderspiele.rennen.liste.wueste', '{kaputt')`); await tipp('[data-bl=wueste]'); await warte(200); ok(await voll() === 0, 'beschädigter Speicher stört nicht'); await tipp('[data-bl=planet]');
  for (const [b, h, n] of [[1024, 768, 'ipad'], [844, 390, 'handy'], [667, 331, 'klein'], [820, 1180, 'hoch']]) {
    await groesse(b, h); await warte(300);
    ok(await js('document.documentElement.scrollWidth <= innerWidth && document.getElementById("bl-liste").scrollWidth <= innerWidth'), n + ': nichts ragt seitlich hinaus'); await foto('4-' + n);
  }
  await groesse(1180, 820); await mitschreiben();
  await tipp('#bl-start'); await bis('Rennen.Lauf.phase === "rennen"', 30000); ok(await js('spur[0]') === sp[0], 'auch nach dem Neuöffnen dieselbe'); await tipp('#zurueck'); await warte(400);
  ok(await sichtbar('bl-liste') && await voll() === 10, 'Abbruch mit "Zurück" zählt nicht und führt zur Liste');
  await tipp('#bl-zurueck'); await warte(300); ok(await sichtbar('startschirm') && !await sichtbar('bl-liste'), '"Zurück" führt zum Startbild');
  await tipp('[data-land=sommerwald]'); await bis('Rennen.Lauf.phase === "rennen"', 30000);
  await js('(()=>{const l=Rennen.Lauf;l.spieler.weg=l.gesamtWeg-500;l.spieler.tempo=9000;return 1})()'); await bis('Rennen.Lauf.phase === "ziel"'); await warte(700);
  ok(await sichtbar('neue-strecke') && !/Bestenliste|besten/.test(await t('ziel-warten')), 'normales Rennen wie bisher'); await tipp('#ziel-zurueck'); await warte(300); ok(await sichtbar('startschirm'), 'und "Zurück" zum Startbild');
  ok(!(await js('window.netz||[]')).length && !angefragt.some(u => /^\/liste/.test(u)), 'nichts gesendet');
  ok(!konsole.length, 'keine Fehlermeldungen ' + konsole.slice(0, 3).join(' | '));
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
