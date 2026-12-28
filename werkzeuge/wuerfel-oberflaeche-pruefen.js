// Spielt den Würfel in Edge mit nachgestellten Fingern auf sechs Bildschirmgrößen (Node ab 22).
// Aufruf:  node werkzeuge/wuerfel-oberflaeche-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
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
const stand = () => js('WuerfelTest.stand()');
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
    const ruhe = async () => { for (let i = 0; i < 100; i++) { if (!(await stand()).rollt) return; await warte(60); } soll(false, 'rollt endlos'); };
    // gezeigte Zahl, Körperlage, Aufschrift und Summe passen zusammen; nichts ragt hinaus oder überdeckt sich
    const passt = async (t, n) => {
      const z = await stand(); soll(z.arten.length === n, t + ': ' + z.arten.length + ' statt ' + n + ' Würfel');
      z.seiten.forEach((w, i) => soll(z.abgelesen[i].wert === w && z.abgelesen[i].gerade > 0.999, t + ': Würfel ' + i + ' zeigt ' + z.abgelesen[i].wert + ' statt ' + w));
      soll(await js('document.getElementById("summe").textContent === String(Wuerfel.teile(WuerfelTest.stand().arten, WuerfelTest.stand().werte).reduce((a,b)=>a+b,0))'), t + ': Summe');
      const k = await js(`[...document.querySelectorAll('.wuerfel,header button,#summe,#wuerfeln')].filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect(),q=e.className==='wuerfel'?r.width*.1:0;return[e.id||e.textContent,r.left+q,r.top+q,r.right-q,r.bottom-q]})`);
      for (const a of k) { soll(a[1] >= -1 && a[2] >= -1 && a[3] <= innen[0] + 1 && a[4] <= innen[1] + 1, t + ': ragt hinaus ' + a); for (const b of k) if (a !== b && k.indexOf(a) < k.indexOf(b) && a[1] < b[3] - 1 && b[1] < a[3] - 1 && a[2] < b[4] - 1 && b[2] < a[4] - 1) soll(false, t + ': ' + a[0] + ' überdeckt ' + b[0]); }
    };
    let innen;
    for (const [w, h, name, rand] of GROESSEN) {
      if (process.env.NUR && !name.startsWith(process.env.NUR)) continue; wo = name; innen = [w, h];
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await cdp('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...rand } });
      await cdp('Page.navigate', { url: basis + 'spiele/wuerfel/' }); await warte(900);
      await js('localStorage.clear()'); await cdp('Page.reload'); await warte(1200);
      soll(await js('WuerfelTest.raeumlich'), 'kein räumliches Bild'); await foto('start');
      soll((await stand()).arten.join() === 'w6,w6,w6,w6,w6', 'Start nicht mit normalen Würfeln');
      await knopf('#wuerfeln'); await warte(500); await foto('rollt'); await ruhe(); await passt('fünf Sechser', 5); await foto('sechser');
      await knopf('.wuerfel:nth-child(2)'); const alt = (await stand()).werte[1]; soll((await stand()).fest[1], 'Festhalten');
      for (let i = 0; i < 3; i++) { await knopf('#wuerfeln'); await ruhe(); soll((await stand()).werte[1] === alt, 'Festgehaltener geändert'); } await passt('mit Festhalten', 5); await foto('fest');
      await knopf('#frei'); await knopf('#anzahl button:nth-child(1)'); await knopf('.wuerfel'); await ruhe(); await passt('einer', 1); await foto('einer');
      await knopf('#anzahl button:nth-child(6)'); await knopf('#wuerfeln'); await ruhe(); await passt('sechs', 6);
      await knopf('#weitere'); await warte(700); await foto('auswahl'); await knopf('#auswahl-zurueck'); soll((await stand()).arten.length === 6, 'Zurück ohne Wahl ändert');
      await knopf('#weitere'); await knopf('.art:nth-child(1) .plus'); await knopf('#los'); await ruhe(); await passt('Zwölfer', 1); await foto('zwoelfer');
      await knopf('#weitere'); await knopf('#leeren'); await knopf('.art:nth-child(7) .plus'); await knopf('#los'); await ruhe(); await passt('1 bis 100', 2); await foto('hundert');
      await knopf('#weitere'); await knopf('#leeren'); for (let i = 1; i <= 7; i++) await knopf('.art:nth-child(' + i + ') .plus');
      await knopf('.art:nth-child(1) .plus'); await knopf('.art:nth-child(1) .minus'); await foto('auswahl-voll'); await knopf('#los'); await ruhe(); await passt('alle Arten', 8); await foto('alle');
      await knopf('.wuerfel:nth-child(8)'); soll((await stand()).fest.slice(6).join() === 'true,true', 'Zehner und Einer halten zusammen'); await knopf('#wuerfeln'); await warte(450); await foto('alle-rollt'); await ruhe(); await passt('alle, fest', 8);
      // besondere Würfel
      await knopf('#weitere'); await knopf('#leeren'); await knopf('.art:nth-child(8) .aendern'); await foto('farben'); await knopf('#seiten button:nth-child(2)'); await knopf('#palette button:nth-child(12)'); soll(await js('Wuerfel.inhalt.farbe[1]') === 'weiss', 'Farbe wählen'); await knopf('#aendern-zurueck');
      await knopf('.art:nth-child(10) .aendern'); await js(`(()=>{const f=document.getElementById('seite-3');f.value='Pause';f.dispatchEvent(new Event('input'))})()`); await foto('eigen'); await knopf('#aendern-zurueck'); soll(await js('Wuerfel.inhalt.eigen[2]') === 'Pause', 'Beschriften');
      for (let i = 8; i <= 11; i++) await knopf('.art:nth-child(' + i + ') .plus'); await foto('auswahl-besondere'); await knopf('#los'); await warte(450); await foto('besondere-rollt'); await ruhe();
      { const z = await stand(); z.seiten.forEach((s, i) => soll(z.abgelesen[i].wert === s && z.abgelesen[i].gerade > 0.999, 'besondere: ' + z.arten[i] + ' falsch')); soll(z.arten.join() === 'farbe,muenze,eigen,doppel', 'besondere Arten'); soll(await js('document.getElementById("summe").textContent') === '', 'keine Summe ohne Zahlen'); }
      for (const t of ['2 ×', '4 ×', '8 ×']) { await knopf('.wuerfel:nth-child(4)'); await ruhe(); soll(await js('document.querySelector(".wuerfel:nth-child(4)").textContent') === t, 'Verdoppeln ' + t); }
      await knopf('.wuerfel:nth-child(1)'); await knopf('#wuerfeln'); await ruhe(); { const z = await stand(); soll(z.fest[0] && z.werte[3] === 3, 'Verdopplungswürfel bleibt liegen'); } await foto('besondere');
      await knopf('#weitere'); await knopf('#leeren'); await knopf('.art:nth-child(9) .plus'); await knopf('#los'); await ruhe(); soll(/^(Kopf|Zahl)$/.test(await js('document.getElementById("summe").textContent')), 'Münze'); await foto('muenze');
      await cdp('Page.reload'); await warte(1000); soll(await js('Wuerfel.inhalt.farbe[1] + Wuerfel.inhalt.eigen[2]') === 'weissPause', 'Eigenes nicht gemerkt'); soll((await stand()).arten.join() === 'w6,w6,w6,w6,w6,w6', 'Neustart nicht mit normalen Würfeln');
      await knopf('#weitere'); await knopf('#zuletzt button:nth-of-type(4)'); soll((await stand()).arten.join() === 'zehner,einer', 'Zuletzt'); await knopf('#anzahl button:nth-child(2)'); soll((await stand()).arten.join() === 'w6,w6', 'zurück zu normalen');
    }
    if (laut.length) { fehler += laut.length; console.log('FEHLER Meldungen: ' + laut.slice(0, 5).join(' | ')); }
  } catch (e) { fehler++; console.log('FEHLER ' + wo + ': ' + e.stack); }
  finally { edge.kill(); server.close(); console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK'); setTimeout(() => process.exit(fehler ? 1 : 0), 300); }
})();
