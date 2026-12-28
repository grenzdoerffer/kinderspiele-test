// Prüft die Auswahlseiten "Rennen", "Geschicklichkeit" und "Multiplayer" (Ordner zuzweit) in Edge ohne Fenster mit nachgestellten Fingern auf sechs Bildschirmgrößen
// (Node ab 22): Kacheln und Namen passen, jede Kachel öffnet ihr Spiel, "Zurück" geht immer genau eine Stufe zurück,
// gespeicherte Bestwerte bleiben, Rennen zu zweit und Würfel führen zu "Multiplayer" zurück.
// Aufruf:  node werkzeuge/gruppen-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..'), fotos = process.argv[2];
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json' };
const GROESSEN = [[1180, 820, 'ipad-quer', {}], [820, 1180, 'ipad-hoch', {}], [844, 390, 'handy-quer', { left: 47, right: 47, bottom: 21 }], [390, 844, 'handy-hoch', { top: 47, bottom: 34 }], [667, 331, 'klein-quer', {}], [375, 600, 'klein-hoch', {}]];
const warte = ms => new Promise(r => setTimeout(r, ms));
let ws, nr = 0, fehler = 0, wo = '';
const offen = {}, laut = [];
const cdp = (method, params) => new Promise((g, s) => { offen[++nr] = [g, s]; ws.send(JSON.stringify({ id: nr, method, params: params || {} })); });
const js = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
const soll = (ok, t) => { if (!ok) { fehler++; console.log('FEHLER ' + wo + ': ' + t); } };
const finger = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const tipp = async (x, y) => { await finger('touchStart', x, y); await finger('touchEnd'); };
const knopf = async s => { const p = await js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return{x,y,b:r.width,h:r.height,trifft:e.contains(document.elementFromPoint(x,y))}})()`); soll(p.trifft, s + ' verdeckt'); soll(Math.min(p.b, p.h) >= 43, s + ' zu klein: ' + p.b + 'x' + p.h); await tipp(p.x, p.y); await warte(30); };
const foto = async n => { if (fotos) fs.writeFileSync(path.join(fotos, wo + '-' + n + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };

(async () => {
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1); if (!p || p.endsWith('/')) p += 'index.html';
    try { const d = fs.readFileSync(path.join(wurzel, p)); a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' }); a.end(d); } catch (e) { a.writeHead(404); a.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = 'http://127.0.0.1:' + server.address().port + '/', profil = fs.mkdtempSync(path.join(os.tmpdir(), 'gp-profil-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
    ws = new WebSocket((await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find(z => z.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    ws.onmessage = m => { const d = JSON.parse(m.data); if (offen[d.id]) { d.error ? offen[d.id][1](new Error(d.error.message)) : offen[d.id][0](d.result); delete offen[d.id]; } else if (d.method === 'Runtime.exceptionThrown') laut.push(d.params.exceptionDetails.exception.description); };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    for (const [w, h, name, rand] of GROESSEN) {
      if (process.env.NUR && !name.startsWith(process.env.NUR)) continue; wo = name;
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
      await cdp('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...rand } });
      const da = async (p, t) => { for (let i = 0; i < 40; i++) { try { if (await js('location.pathname + document.readyState') === p + 'complete') break; } catch (e) { } await warte(100); } await warte(250); soll(await js('location.pathname') === p, t + ': ' + await js('location.pathname')); };
      const passt = async (seite, muss) => {
        const m = await js(`(()=>{const k=[...document.querySelectorAll('.kachel')].filter(e=>e.offsetWidth),z=document.querySelector('a.zurueck-knopf'),b=z&&z.getBoundingClientRect(),me=document.getElementById('menue');
          const eng=k.filter(e=>{const g=document.createRange();g.selectNodeContents(e.querySelector('.name'));return g.getBoundingClientRect().width>e.offsetWidth*.94}).map(e=>e.textContent.trim());
          return{n:k.length,breite:k[0].offsetWidth,eng,wisch:me.scrollHeight-me.clientHeight,seitlich:k.some(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth}),bilder:k.every(e=>e.querySelector('img').naturalWidth>0),
          zeilen:new Set([...document.querySelectorAll('#titel span:not(.luecke)')].map(e=>e.offsetTop)).size,titel:!!b&&[...document.querySelectorAll('#titel span')].some(e=>{const r=e.getBoundingClientRect();return r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top})}})()`);
        console.log(wo + ' ' + seite + ': ' + JSON.stringify(m));
        soll(m.n === muss, m.n + ' Kacheln auf ' + seite); soll(!m.eng.length, 'Name zu breit: ' + m.eng); soll(m.bilder, 'Bild fehlt auf ' + seite); soll(!m.seitlich, 'Kachel ragt hinaus: ' + seite);
        soll(!m.titel, 'Titel unter "Zurück"'); if (seite !== 'start') { soll(m.zeilen === 1, 'Titel bricht um'); soll(m.wisch <= 0, seite + ' muss gewischt werden: ' + m.wisch); }
        await foto(seite);
      };
      await cdp('Page.navigate', { url: basis + 'index.html' }); await da('/index.html', 'Startseite'); await js('localStorage.setItem("pruefwert", "bleibt")');
      await passt('start', 9);
      for (const [gruppe, spiele] of [['rennen', ['rennen', 'himmelsbahn']], ['geschicklichkeit', ['daecherkatze', 'orca', 'seifenblasen']]]) {
        const seite = '/' + gruppe + '/index.html';
        await knopf('a[href^="' + gruppe + '/"]'); await da(seite, 'Startseite öffnet ' + gruppe); await passt(gruppe, spiele.length);
        for (const s of spiele) {
          await knopf('a[href*="spiele/' + s + '/"]'); await da('/spiele/' + s + '/', 'Kachel ' + s); await warte(s === 'himmelsbahn' ? 2500 : 900); await foto(s);
          const dreh = gruppe === 'geschicklichkeit' && w < h && w < 500, lage = (b, k) => cdp('Emulation.setDeviceMetricsOverride', { width: b, height: k, deviceScaleFactor: 1, mobile: true });
          if (dreh) { await lage(h, w); await warte(400); }     // dort steht hochkant nur "Bitte das Gerät quer halten"
          await knopf(s === 'rennen' ? '#start-zurueck' : '#menue-knopf'); await da(seite, 'Zurück aus ' + s);
          if (dreh) { await lage(w, h); await warte(200); }
        }
        await knopf('.zurueck-knopf'); await da('/index.html', 'Zurück aus ' + gruppe);
      }
      await knopf('a[href^="zuzweit/"]'); await da('/zuzweit/index.html', 'Multiplayer'); await passt('multiplayer', 10);
      await knopf('a[href*="spiele/wuerfel/"]'); await da('/spiele/wuerfel/', 'Kachel Würfel'); await warte(600); await knopf('#menue-knopf'); await da('/zuzweit/index.html', 'Zurück aus den Würfeln'); await knopf('a[href*="spiele/rennen/"]'); await da('/spiele/rennen/', 'Rennen zu zweit'); await warte(900);
      await knopf('#zz-start-zurueck'); await da('/zuzweit/index.html', 'Zurück aus dem Rennen zu zweit'); await knopf('.zurueck-knopf'); await da('/index.html', 'Zurück aus Multiplayer');
      soll(await js('localStorage.getItem("pruefwert")') === 'bleibt', 'Speicher verändert');
    }
    soll(!laut.length, 'Fehler im Spiel: ' + laut[0]);
  } catch (e) { fehler++; console.log('FEHLER ' + wo + ': ' + e.stack); }
  finally { edge.kill(); server.close(); console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK'); setTimeout(() => process.exit(fehler ? 1 : 0), 300); }
})();
