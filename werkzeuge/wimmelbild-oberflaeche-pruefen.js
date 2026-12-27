// Spielt das Wimmelbild in Edge mit nachgestellten Fingern auf sechs Bildschirmgrößen: Start, Verschieben, Zoomen, Tipp, alles finden, Wege zurück.
// Aufruf:  node werkzeuge/wimmelbild-oberflaeche-pruefen.js [Ordner für Bildschirmfotos] [Größe]   -> "GESAMT: OK"
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..'), fotos = process.argv[2], nur = process.argv[3];
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json' };
const GROESSEN = [[1180, 820, 'ipad-quer', {}], [820, 1180, 'ipad-hoch', {}], [844, 390, 'handy-quer', { left: 47, right: 47, bottom: 21 }], [390, 844, 'handy-hoch', { top: 47, bottom: 34 }], [667, 331, 'klein-quer', {}], [375, 600, 'klein-hoch', {}]];
const warte = ms => new Promise(r => setTimeout(r, ms)); let ws, nr = 0, fehler = 0, wo = ''; const offen = {}, laut = [];
const cdp = (method, params) => new Promise((g, s) => { offen[++nr] = [g, s]; ws.send(JSON.stringify({ id: nr, method, params: params || {} })); });
const js = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
const soll = (ok, t) => { if (!ok) { fehler++; console.log('FEHLER ' + wo + ': ' + t); } };
const finger = (type, l) => cdp('Input.dispatchTouchEvent', { type, touchPoints: l.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
const tipp = async (x, y) => { await finger('touchStart', [[x, y]]); await finger('touchEnd', []); };
const knopf = async s => { const p = await js(`(()=>{const e=document.querySelector(${JSON.stringify(s)});e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return{x,y,b:r.width,h:r.height,trifft:e.contains(document.elementFromPoint(x,y))}})()`); soll(p.trifft, s + ' verdeckt'); soll(Math.min(p.b, p.h) >= 43, s + ' zu klein: ' + p.b + 'x' + p.h); await tipp(p.x, p.y); await warte(120); };
const Zst = () => js('WimmelTest.zustand()');
const foto = async n => { if (fotos) fs.writeFileSync(path.join(fotos, wo + '-' + n + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
const bis = async (x, t) => { for (let i = 0; i < 100; i++) { if (await js(x)) return; await warte(80); } soll(false, 'wartet vergeblich: ' + t); };
(async () => {
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const server = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]).slice(1); if (!p || p.endsWith('/')) p += 'index.html';
    try { const d = fs.readFileSync(path.join(wurzel, p)); a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' }); a.end(d); } catch (e) { a.writeHead(404); a.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = 'http://127.0.0.1:' + server.address().port + '/', profil = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-profil-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    let port; for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
    ws = new WebSocket((await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find(z => z.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    ws.onmessage = m => { const d = JSON.parse(m.data); if (offen[d.id]) { d.error ? offen[d.id][1](new Error(d.error.message)) : offen[d.id][0](d.result); delete offen[d.id]; } else if (d.method === 'Runtime.exceptionThrown') laut.push(d.params.exceptionDetails.exception.description); };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    for (const [w, h, name, rand] of GROESSEN) {
      if (nur && nur !== name) continue; wo = name;
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await cdp('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...rand } });
      await cdp('Page.navigate', { url: basis + 'spiele/wimmelbild/' }); await bis('document.readyState==="complete" && !!window.WimmelTest', 'Startbild'); await warte(300); await foto('0-start');
      soll(await js('document.documentElement.scrollWidth<=innerWidth'), 'Startbild zu breit');
      let runde = 0; const alleSz = ['markt', 'wasser', 'hafen', 'garten', 'weihnachten', 'haushalt', 'tiere', 'strand', 'burg', 'weltraum'], nrG = GROESSEN.findIndex(g => g[2] === name);
      const runden = [[alleSz[nrG], 'leicht'], [alleSz[(nrG + 4) % 10], 'schwer'], [alleSz[(nrG + 7) % 10], 'mittel']];
      for (const [sz, st] of runden) {
        await knopf(`[data-szene=${sz}]`); await knopf(`[data-stufe=${st}]`); await bis('WimmelTest.zustand().da', 'Bild'); await warte(2300); await foto(++runde + '-' + sz + '-' + st);
        const l = await js(`(()=>{const c=document.getElementById('suchliste').getBoundingClientRect(),b=[...document.querySelectorAll('#suchliste button')].map(e=>e.getBoundingClientRect());return{n:b.length,innen:b.every(r=>r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.top>=c.top),klein:Math.min(...b.map(r=>Math.min(r.width,r.height))),hoch:c.height/innerHeight}})()`);
        soll(l.innen, 'Suchliste ragt hinaus'); soll(l.klein >= 40, 'Karte zu klein: ' + l.klein); soll(l.hoch < 0.36, 'Suchliste zu hoch: ' + l.hoch);
        let z = await Zst(); soll(z.ziele === l.n, 'Karten passen nicht zu den Zielen');
        // zwei Finger auseinander, dann schieben; beides darf nichts "finden"
        const mx = z.breite / 2, my = z.hoehe / 2, zoom0 = z.zoom; await finger('touchStart', [[mx - 30, my], [mx + 30, my]]); for (let i = 1; i <= 6; i++) await finger('touchMove', [[mx - 30 - i * 12, my], [mx + 30 + i * 12, my]]); await finger('touchEnd', []); await warte(120);
        z = await Zst(); soll(z.zoom > zoom0 * 1.8 || z.zoom === 2, 'Zoomen wirkt nicht'); const ox = z.ox; await finger('touchStart', [[mx, my]]); for (let i = 1; i <= 6; i++) await finger('touchMove', [[mx - i * 10, my]]); await finger('touchEnd', []); await warte(120);
        z = await Zst(); soll(Math.abs(z.ox - ox - 60 / z.zoom) < 12 / z.zoom + 1, 'Schieben wirkt nicht: ' + (z.ox - ox)); soll(z.gefunden === 0, 'Schieben hat etwas gefunden');
        await knopf('#minus-knopf'); await warte(750); await knopf('#tipp-knopf'); await warte(900); if (runde === 2) await foto('4-tipp'); soll((await Zst()).tipps === 1, 'Tipp zählt nicht');
        for (let i = 0; i < l.n; i++) {
          const vor = (await Zst()).gefunden; let p = await js(`WimmelTest.ort(${i})`); await js(`WimmelTest.schau(${p.wx},${p.wy},1.1)`); await warte(60); p = await js(`WimmelTest.ort(${i})`);
          const frei = await js(`document.elementFromPoint(${p.x},${p.y})===document.getElementById('bild')`); if (!frei) { await js(`WimmelTest.schau(${p.wx + (p.x < w / 2 ? -100 : 100)},${p.wy - 80},1.6)`); await warte(60); p = await js(`WimmelTest.ort(${i})`); }
          await tipp(p.x, p.y); await warte(50); soll((await Zst()).gefunden === vor + 1, p.id + ' lässt sich nicht antippen'); if (i === 3 && runde === 2) await foto('5-gefunden'); }
        await bis('!document.getElementById("fertig").hidden', 'Ergebnis'); await foto('6-fertig');
        if (runde === 1) { await knopf('#nochmal-knopf'); await bis('WimmelTest.zustand().da && WimmelTest.zustand().gefunden===0', 'neues Bild'); } else await knopf('#ansehen-knopf');
        await knopf('#ende-knopf'); soll(await js('!document.getElementById("start-schirm").hidden'), 'Zurück führt nicht zum Startbild');
        soll(await js(`/geschafft/.test(document.querySelector('[data-stufe=${st}]').textContent)`), 'Zähler fehlt');
      }
      await js('localStorage.clear()'); console.log(name + ' durch');
    }
    soll(!laut.length, laut.join('\n'));
  } catch (e) { fehler++; console.log('ABBRUCH ' + wo + ': ' + e.stack); } finally { try { await cdp('Browser.close'); } catch (e) { } edge.kill(); server.close(); }
  console.log(fehler ? 'GESAMT: ' + fehler + ' FEHLER' : 'GESAMT: OK'); process.exit(fehler ? 1 : 0);
})();
