// Spielt "Lichter aus" in Edge mit nachgestellten Fingern auf sechs Bildschirmgrößen (Node ab 22):
// tippen, Von vorn, Hilfe, Lösen, Stern, Wege von und zu "Denksport".
// Aufruf:  node werkzeuge/lichteraus-oberflaeche-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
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
const knopf = async s => { const p = await js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return{x,y,b:r.width,h:r.height,trifft:e.contains(document.elementFromPoint(x,y))}})()`); soll(p.trifft, s + ' verdeckt'); soll(Math.min(p.b, p.h) >= 43, s + ' zu klein: ' + p.b + 'x' + p.h); await tipp(p.x, p.y); await warte(120); };
const stand = () => js('LichterTest.zustand()');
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
      await knopf('a[href*=lichteraus]'); await warte(600); await foto('start');
      // Beispielhaus: kommt beim ersten Mal von selbst, falsches Fenster schaltet nicht, danach beginnt die gewählte Stufe
      await knopf('[data-stufe=leicht]'); soll((await stand()).lehre === 1, 'kein Beispielhaus'); await foto('beispiel1');
      const frei = await js(`(()=>{const a=document.getElementById('haus').getBoundingClientRect(),b=document.getElementById('lehrer'),c=b.getBoundingClientRect();return (a.right<=c.left||a.bottom<=c.top)&&b.scrollHeight<=b.clientHeight&&c.right<=innerWidth&&c.bottom<=innerHeight})()`); soll(frei, 'Lehrer-Text passt nicht');
      await knopf('.f[data-i="4"]'); await warte(1700); soll((await stand()).lehre === 2, 'Schritt 2');
      await knopf('.f[data-i="6"]'); soll((await stand()).zuege === 0, 'falsches Fenster schaltet'); await foto('beispiel2');
      soll(await js(`(()=>{const b=document.getElementById('lehrer');return b.scrollHeight<=b.clientHeight&&b.scrollWidth<=b.clientWidth})()`), 'Hinweis passt nicht');
      await knopf('.f[data-i="2"]'); await warte(1700); { const q = await stand(); soll(!q.lehre && q.stufe === 'leicht' && q.bestens === 1, 'nach dem Beispielhaus'); }
      // Vorschau: halten zeigt Rahmen, daneben loslassen ändert nichts
      { const m = await js(`(()=>{const r=document.querySelector('.f[data-i="4"]').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()`), v = await stand();
        await finger('touchStart', m[0], m[1]); await warte(60); soll(await js(`document.querySelectorAll('.blick').length`) === 5, 'Vorschau'); await foto('vorschau');
        await finger('touchMove', 3, h - 3); await warte(60); await finger('touchEnd'); await warte(60); const u = await stand(); soll(u.stand === v.stand && !u.zuege && await js(`document.querySelectorAll('.blick').length`) === 0, 'Abbrechen'); }
      await knopf('#ende-knopf');
      for (const stufe of ['leicht', 'mittel', 'schwer']) {
        await knopf('[data-stufe=' + stufe + ']');
        let z = await stand();
        const kasten = await js(`['haus','dach','zaehler','werkzeug','ende-knopf'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return[i,r.left,r.top,r.right,r.bottom]})`);
        for (const a of kasten) { soll(a[1] >= (rand.left || 0) && a[2] >= (rand.top || 0) && a[3] <= w - (rand.right || 0) && a[4] <= h - (rand.bottom || 0), stufe + ': ' + a[0] + ' ragt hinaus ' + a.slice(1).map(Math.round));
          for (const b of kasten) if (a[0] < b[0] && !/hausdach|dachhaus/.test(a[0] + b[0]) && a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]) soll(false, stufe + ': ' + a[0] + ' überdeckt ' + b[0]); }
        await foto(stufe);
        await knopf('.f[data-i="0"]'); const y = await stand(); soll(y.zuege === 1 && y.stand === (z.stand ^ (1 | 2 | 1 << z.n)), stufe + ': Tipp'); 
        await knopf('#vorn-knopf'); soll((await stand()).stand === z.anfang && (await stand()).zuege === 0, stufe + ': Von vorn');
        if (stufe === 'mittel') { await knopf('#hilfe-knopf'); soll(await js(`document.querySelectorAll('.hilfe').length`) === 1, 'Hilfe'); await foto('hilfe'); }
        for (let i = 0; i < z.n * z.n; i++) if (z.weg >> i & 1) await knopf('.f[data-i="' + i + '"]');
        z = await stand(); soll(!z.stand && !z.laeuft && z.zuege === z.bestens, stufe + ': nicht gelöst');
        await warte(2100); await foto('ergebnis-' + stufe);
        soll(/Kürzer|Ohne Hilfe/.test(await js(`document.getElementById('e-stern').textContent`)) === (stufe !== 'mittel'), stufe + ': Stern');
        await knopf('#weiter-knopf'); soll((await stand()).laeuft, 'Nächstes Haus'); await knopf('#ende-knopf');
      }
      soll(/1 Haus, 1 Stern/.test(await js(`document.querySelector('[data-stufe=schwer]').textContent`)) && /1 Haus, 0 Sterne/.test(await js(`document.querySelector('[data-stufe=mittel]').textContent`)), 'Zählung');
      await knopf('#menue-knopf'); await warte(400); soll(await js('location.pathname') === '/denksport/index.html', 'Zurück führt nicht zu Denksport');
    }
    soll(!laut.length, 'Fehler im Spiel: ' + laut[0]);
  } catch (e) { fehler++; console.log('FEHLER ' + wo + ': ' + e.stack); }
  finally { edge.kill(); server.close(); console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK'); setTimeout(() => process.exit(fehler ? 1 : 0), 300); }
})();
