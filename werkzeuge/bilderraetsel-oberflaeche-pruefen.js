// Spielt das Bilderrätsel in Edge mit nachgestellten Fingern auf sechs Bildschirmgrößen (Node ab 22):
// tippen, ziehen, rückgängig, Lupe, Hilfe, Lösen, Weiterspielen nach dem Verlassen, Wege von und zu "Denksport".
// Aufruf:  node werkzeuge/bilderraetsel-oberflaeche-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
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
const stand = () => js('RaetselTest.zustand()');
const foto = async n => { if (fotos) fs.writeFileSync(path.join(fotos, wo + '-' + n + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
const mitte = (z, i) => { const m = z.M, r = Math.floor(i / z.n) - (z.lupe ? z.r * m.m : 0), s = i % z.n - (z.lupe ? z.c * m.m : 0); return [m.x + m.st + (s + 0.5) * m.z, m.y + m.st + (r + 0.5) * m.z]; };
const sichtbar = (z, i) => !z.lupe || (Math.floor(i / z.n) >= z.n / 2 ? 1 : 0) === z.r && (i % z.n >= z.n / 2 ? 1 : 0) === z.c;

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
      await knopf('a[href*=bilderraetsel]'); await warte(700);
      soll(await js('location.pathname') === '/spiele/bilderraetsel/', 'Denksport führt nicht zum Rätsel');
      await foto('start');
      for (const stufe of ['leicht', 'mittel', 'schwer']) {
        await knopf('[data-stufe=' + stufe + ']');
        let z = await stand();
        soll(z.M.z >= 38 || z.M.lupeMoeglich, stufe + ': Felder klein ohne Lupe');
        const kasten = await js(`['brett','werkzeug','ende-knopf','karte'].map(i=>document.getElementById(i)).filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return[e.id,r.left,r.top,r.right,r.bottom]})`);
        for (const a of kasten) { soll(a[1] >= (rand.left || 0) && a[2] >= (rand.top || 0) && a[3] <= w - (rand.right || 0) && a[4] <= h - (rand.bottom || 0) + 0.5, stufe + ': ' + a[0] + ' ragt hinaus ' + a.slice(1).map(Math.round));
          for (const b of kasten) if (a[0] < b[0] && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5 && a[2] < b[4] - 0.5 && b[2] < a[4] - 0.5) soll(false, stufe + ': ' + a[0] + ' überdeckt ' + b[0]); }
        soll(await js(`[...document.querySelectorAll('#werkzeug button')].every(e=>e.scrollWidth<=e.clientWidth+1)`), stufe + ': Beschriftung zu breit');
        console.log('       ' + name + ' ' + stufe + ': Felder ' + z.M.z + ' px' + (z.lupe ? ' mit Lupe, ohne ' + z.M.voll : ''));
        // Ziehen malt eine Reihe, Rückgängig nimmt sie ganz zurück
        const [x0, y0] = mitte(z, 0);
        await finger('touchStart', x0, y0); await finger('touchMove', x0 + z.M.z, y0 + 3); await finger('touchMove', x0 + 3 * z.M.z, y0 + z.M.z * 0.9); await finger('touchEnd');
        soll((await stand()).feld.slice(0, z.n + 4).join('') === '1111' + '0'.repeat(z.n), stufe + ': Ziehen');
        await knopf('#undo-knopf'); soll((await stand()).feld.every(v => !v), stufe + ': Rückgängig');
        await knopf('#leer-knopf'); await tipp(x0, y0); soll((await stand()).feld[0] === 2, stufe + ': Leer'); await tipp(x0, y0); soll((await stand()).feld[0] === 0, stufe + ': Leer weg');
        await knopf('#malen-knopf');
        if (stufe === 'leicht') { const f = z.loesung.indexOf(0); await tipp(...mitte(z, f)); await knopf('#hilfe-knopf'); z = await stand(); soll(z.feld[f] === 0 && z.hilfe, 'Hilfe entfernt falsches Feld nicht'); }
        // Lösen, zwischendurch verlassen
        let gemalt = 0;
        for (const q of [0, 1, 2, 3]) {
          z = await stand();
          if (z.lupe) { const k = await js(`(()=>{const r=document.getElementById('karte').getBoundingClientRect();return[r.left,r.top]})()`); await tipp(k[0] + 28 + 56 * (q % 2), k[1] + 28 + 56 * (q >> 1)); z = await stand(); soll(z.r === q >> 1 && z.c === q % 2, 'Karte wählt falsch'); } else if (q) break;
          for (let i = 0; i < z.n * z.n; i++) if (z.loesung[i] && z.feld[i] !== 1 && sichtbar(z, i)) {
            await tipp(...mitte(z, i));
            if (++gemalt === 20) { await foto(stufe); await knopf('#ende-knopf'); await foto('start-angefangen'); await knopf('[data-stufe=' + stufe + ']'); const y = await stand(); soll(y.id === z.id && y.feld.filter(v => v === 1).length >= 20, stufe + ': Stand nicht gemerkt'); z = { ...y, loesung: z.loesung };
              if (z.lupe) { const k = await js(`(()=>{const r=document.getElementById('karte').getBoundingClientRect();return[r.left,r.top]})()`); await tipp(k[0] + 28 + 56 * (q % 2), k[1] + 28 + 56 * (q >> 1)); z = await stand(); } }
          }
        }
        soll(!(await stand()).laeuft, stufe + ': nicht als gelöst erkannt');
        await warte(1500); if (stufe === 'schwer') await foto('enthuellung');
        await warte(1100); soll(await js(`!document.getElementById('ergebnis-schirm').hidden`), stufe + ': kein Ergebnis');
        soll(/Ohne Hilfe/.test(await js(`document.getElementById('e-satz').textContent`)) === (stufe !== 'leicht'), stufe + ': Stern falsch');
        await foto('ergebnis-' + stufe);
        await knopf('#weiter-knopf'); soll((await stand()).id !== z.id && (await stand()).laeuft, 'Nächstes Rätsel');
        await knopf('#ende-knopf');
      }
      await knopf('#bilder-knopf'); await foto('sammlung');
      soll(await js(`document.querySelectorAll('.bild svg:not(.stern)').length`) === 3 && await js(`document.querySelectorAll('.bild .stern').length`) === 2, 'Sammlung');
      soll(await js(`(e=>e.scrollWidth<=e.clientWidth)(document.getElementById('bilder-schirm'))`), 'Sammlung zu breit');
      await knopf('#bilder-zurueck'); await knopf('#menue-knopf'); await warte(400);
      soll(await js('location.pathname') === '/denksport/index.html', 'Zurück führt nicht zu Denksport');
      await cdp('Page.navigate', { url: basis }); await warte(600); await foto('startseite');
      await knopf('a[href*=denksport]'); await warte(400); soll(await js('location.pathname') === '/denksport/index.html', 'Startseite führt nicht zu Denksport');
    }
    soll(!laut.length, 'Fehler im Spiel: ' + laut[0]);
  } catch (e) { fehler++; console.log('FEHLER ' + wo + ': ' + e.stack); }
  finally { edge.kill(); server.close(); console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK'); setTimeout(() => process.exit(fehler ? 1 : 0), 300); }
})();
