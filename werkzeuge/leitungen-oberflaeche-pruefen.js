// Spielt "Leitungen verbinden" in Edge mit nachgestellten Fingern auf sechs Bildschirmgrößen (Node ab 22):
// tippen, Von vorn, Hilfe, Lösen, Stern, Wege von und zu "Denksport".
// Aufruf:  node werkzeuge/leitungen-oberflaeche-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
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
const stand = () => js('LeitungTest.zustand()');
const foto = async n => { if (fotos) fs.writeFileSync(path.join(fotos, wo + '-' + n + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };

(async () => {
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1); if (!p || p.endsWith('/')) p += 'index.html';
    try { const d = fs.readFileSync(path.join(wurzel, p)); a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' }); a.end(d); } catch (e) { a.writeHead(404); a.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = 'http://127.0.0.1:' + server.address().port + '/', profil = fs.mkdtempSync(path.join(os.tmpdir(), 'br-profil-'));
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
      await cdp('Page.navigate', { url: basis + 'denksport/' }); await warte(600);
      await js('localStorage.clear()'); await foto('denksport');
      await knopf('a[href*=leitungen]'); await warte(600); await foto('start');
      for (const stufe of ['leicht', 'mittel', 'schwer']) {
        await knopf('[data-stufe=' + stufe + ']');
        let z = await stand();
        const kasten = await js(`['garten','zaehler','werkzeug','ende-knopf'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return[i,r.left,r.top,r.right,r.bottom]})`);
        for (const a of kasten) { soll(a[1] >= (rand.left || 0) && a[2] >= (rand.top || 0) && a[3] <= w - (rand.right || 0) && a[4] <= h - (rand.bottom || 0), stufe + ': ' + a[0] + ' ragt hinaus ' + a.slice(1).map(Math.round));
          for (const b of kasten) if (a[0] < b[0] && !/hausdach|dachhaus/.test(a[0] + b[0]) && a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]) soll(false, stufe + ': ' + a[0] + ' überdeckt ' + b[0]); }
        await foto(stufe);
        const einmal = v => (v << 1 & 15) | v >> 3;
        await knopf('.t[data-i="0"]'); soll((await stand()).feld[0] === einmal(z.feld[0]), stufe + ': Tipp');
        await knopf('#vorn-knopf'); soll((await stand()).feld.join() === z.anfang.join(), stufe + ': Von vorn');
        if (stufe === 'mittel') { await knopf('#hilfe-knopf'); z = await stand(); const f = z.fest.indexOf(true); soll(f >= 0 && z.feld[f] === z.ziel[f], 'Hilfe'); await foto('hilfe'); await knopf('.t[data-i="' + f + '"]'); soll((await stand()).feld[f] === z.ziel[f], 'festes Rohr dreht sich'); }
        for (let i = 0; i < z.n * z.n && (await stand()).laeuft; i++) for (let v = z.feld[i], q = 0; v !== z.ziel[i] && q < 4; q++, v = einmal(v)) await knopf('.t[data-i="' + i + '"]');
        z = await stand(); soll(!z.laeuft, stufe + ': nicht gelöst');
        await warte(2100); await foto('ergebnis-' + stufe);
        soll(/Ohne Hilfe/.test(await js(`document.getElementById('e-stern').textContent`)) === (stufe !== 'mittel'), stufe + ': Stern');
        await knopf('#weiter-knopf'); soll((await stand()).laeuft, 'Nächster Garten'); await knopf('#ende-knopf');
      }
      soll(/1 Garten, 1 Stern/.test(await js(`document.querySelector('[data-stufe=schwer]').textContent`)) && /1 Garten, 0 Sterne/.test(await js(`document.querySelector('[data-stufe=mittel]').textContent`)), 'Zählung');
      await knopf('#menue-knopf'); await warte(400); soll(await js('location.pathname') === '/denksport/index.html', 'Zurück führt nicht zu Denksport');
    }
    soll(!laut.length, 'Fehler im Spiel: ' + laut[0]);
  } catch (e) { fehler++; console.log('FEHLER ' + wo + ': ' + e.stack); }
  finally { edge.kill(); server.close(); console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK'); setTimeout(() => process.exit(fehler ? 1 : 0), 300); }
})();
