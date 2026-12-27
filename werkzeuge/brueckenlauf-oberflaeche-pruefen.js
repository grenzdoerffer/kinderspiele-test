// Prüft die Oberfläche vom Brückenlauf in Edge (ohne Anzeige): TEIL=1 ein iPad, TEIL=2 zwei iPads über die echte Verbindung (Vermittlung
// läuft dabei auf diesem PC mit php, nichts geht ins Internet). Aufruf: TEIL=1 node werkzeuge/brueckenlauf-oberflaeche-pruefen.js [Ordner für Bilder] Mit LIVE=1 dasselbe an der echten Webseite.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net');
const { spawn } = require('child_process');
const WURZEL = path.join(__dirname, '..'), WEB = 'C:/Online-Spiele/SPIELE-LAUFMAPPE/verbinden/web', TEIL = +process.env.TEIL || 0;
const FOTOS = process.argv[2] ? path.resolve(process.argv[2]) : '';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const warte = ms => new Promise(r => setTimeout(r, ms));
let fehler = 0;
const ok = (bed, text) => { console.log((bed ? '  ok     ' : '  FEHLER ') + text); if (!bed) fehler++; };

// ---------- 2. Zwei Fenster ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bruecke-')), web = path.join(tmp, 'web');
const freierPort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
let ws, nr = 0, phpPort, altesSpiel = null;
const offen = new Map(), seiten = new Map();
const cdp = (method, params, sessionId) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); });
const anPhp = req => new Promise((gut, schlecht) => {
  const k = Object.assign({ Origin: 'https://spiele-ag.de' }, req.headers); delete k['Content-Length'];
  const q = http.request({ host: '127.0.0.1', port: phpPort, method: req.method, path: '/', headers: k }, a => { const t = []; a.on('data', x => t.push(x)); a.on('end', () => gut({ status: a.statusCode, kopf: a.headers, koerper: Buffer.concat(t) })); });
  q.on('error', schlecht); q.end(req.postData || '');
});
async function abgefangen(s, e) {
  const url = new URL(e.request.url);
  const antwort = (status, kopf, koerper) => cdp('Fetch.fulfillRequest', { requestId: e.requestId, responseCode: status, responseHeaders: Object.entries(kopf).map(([name, value]) => ({ name, value: String(value) })), body: Buffer.from(koerper).toString('base64') }, s.id);
  if (url.origin === 'https://spiele-ag.de') {
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const datei = path.join(WURZEL, p);
    if (!fs.existsSync(datei)) return antwort(404, {}, 'fehlt');
    let inhalt = fs.readFileSync(datei);
    return antwort(200, { 'Content-Type': TYP[datei.split('.').pop()] || 'application/octet-stream' }, inhalt);
  }
  if (url.origin === 'https://verbinden.spiele-ag.de') { const a = await anPhp(e.request); delete a.kopf['content-length']; delete a.kopf.connection; return antwort(a.status, a.kopf, a.koerper); }
  return cdp('Fetch.failRequest', { requestId: e.requestId, errorReason: 'ConnectionRefused' }, s.id);
}
class Fenster {
  static async neu(name, b, h, zusatz = '', alt = false) {
    const f = new Fenster(); f.name = name; f.anfragen = []; f.konsole = [];
    f.kontext = (await cdp('Target.createBrowserContext')).browserContextId;
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId: f.kontext, newWindow: true });
    f.id = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    seiten.set(f.id, f); if (alt) altesSpiel = f;
    for (const m of ['Network.enable', 'Runtime.enable', 'Page.enable']) await f.ruf(m);
    if (!process.env.LIVE) await f.ruf('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await f.ruf('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: false });
    // Zum Nachstellen von Unterbrechungen: __stumm() macht alle jetzigen Leitungen taub, __zu() schließt sie
    await f.ruf('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const P=RTCPeerConnection,alle=[],k=new Set(),tot=new WeakSet(),s=RTCDataChannel.prototype.send;
      const c=P.prototype.createDataChannel;P.prototype.createDataChannel=function(...a){if(!alle.includes(this))alle.push(this);const d=c.apply(this,a);k.add(d);d.addEventListener('message',e=>{if(tot.has(d))e.stopImmediatePropagation()});return d};
      RTCDataChannel.prototype.send=function(m){if(!tot.has(this))s.call(this,m)};
      window.__stumm=()=>k.forEach(d=>tot.add(d));window.__zu=()=>alle.forEach(p=>p.close())})()` });
    await f.ruf('Page.navigate', { url: 'https://spiele-ag.de/spiele/brueckenlauf/' + zusatz });
    await f.bis('document.readyState === "complete" && !!window.BL && !!BL.pruefen', 20000);
    return f;
  }
  ruf(m, p) { return cdp(m, p, this.id); }
  async js(a) { const r = await this.ruf('Runtime.evaluate', { expression: a, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(this.name + ': ' + r.exceptionDetails.exception.description.split('\n')[0]); return r.result.value; }
  async bis(a, ms = 10000) { const e = Date.now() + ms; while (Date.now() < e) { if (await this.js(a)) return true; await warte(60); } return false; }
  async tipp(wahl) {
    const [x, y, trifft] = await this.js(`(()=>{const e=document.querySelector(${JSON.stringify(wahl)});e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return [x,y,!!t&&(t===e||e.contains(t))]})()`);
    if (!trifft) throw new Error(this.name + ': ' + wahl + ' ist verdeckt oder nicht da');
    for (const type of ['mousePressed', 'mouseReleased']) await this.ruf('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  taste(an, code) { const [key, vk] = { ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], ArrowUp: ['ArrowUp', 38], KeyA: ['a', 65], KeyS: ['s', 83], KeyD: ['d', 68], Escape: ['Escape', 27], Space: [' ', 32], KeyP: ['p', 80], ControlLeft: ['Control', 17], AltLeft: ['Alt', 18] }[code]; return this.ruf('Input.dispatchKeyEvent', { type: an ? 'keyDown' : 'keyUp', windowsVirtualKeyCode: vk, code, key }); }
  async druecke(code) { await this.taste(true, code); await warte(40); await this.taste(false, code); }
  text(id) { return this.js(`document.getElementById("${id}").textContent`); }
  da(id) { return this.js(`(()=>{const e=document.getElementById("${id}"),r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===e||e.contains(t))})()`); }
  bisDa(id, ms = 15000) { return this.bis(`(()=>{const e=document.getElementById("${id}"),r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===e||e.contains(t))})()`, ms); }
  async foto(name) { if (!FOTOS) return; const r = await this.ruf('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(FOTOS, name + '.jpg'), Buffer.from(r.data, 'base64')); }
  zu() { return cdp('Target.disposeBrowserContext', { browserContextId: this.kontext }); }
}

const P = 'BL.pruefen';
const klick = async (f, x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await f.ruf('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
const text = (f, wahl, nr) => f.js(`(()=>{const b=document.querySelectorAll('${wahl}')[${nr}];b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`).then(p => klick(f, p[0], p[1]));
// Tippt wie ein Mensch: auf dem Gerät, auf dem die Stelle zu sehen ist
async function tippe(fs_, was) {
  for (const f of fs_) {
    const p = await f.js(`(()=>{const p=${P}.wo(${JSON.stringify(was)});return p&&p[0]>0&&p[0]<innerWidth&&p[1]>0&&p[1]<innerHeight?p:null})()`);
    if (p) { await klick(f, p[0], p[1]); return f; }
  }
  return null;
}
async function spielen(fs_, bis, stopp) {
  const start = Date.now(); let zuege = 0, daneben = 0, hin = {};
  while (Date.now() - start < bis) {
    const z = await fs_[0].js(`(()=>{const s=${P}.stand();return {schirm:s.schirm,phase:s.Z&&s.Z.phase,mensch:s.Z&&s.Z.sitze[s.Z.dran]==='m',spielt:s.spielt,nr:s.Z&&s.Z.nr,g:s.gewaehlt,f:${P}.zuege().map(q=>q.f)}})()`);
    if (z.schirm === 'ergebnis') break;
    if (stopp && stopp(zuege)) break;
    if (!z.mensch || z.spielt || z.phase === 'ende') { await warte(15); continue; }
    if (z.phase === 'wurf') { if (await tippe(fs_, 'tisch')) zuege++; }
    else if (z.f.length) {
      if (z.g < 0) { if (!await tippe(fs_, z.f[Math.floor(Math.random() * z.f.length)])) daneben++; else await warte(fs_.length > 1 ? 25 : 0); }
      else { const f = await tippe(fs_, 'ziel'); if (f) hin[f.name] = (hin[f.name] || 0) + 1; else daneben++; }
    }
    await warte(12);
  }
  return { zuege, daneben, hin };
}
async function einIpad() {
  console.log('Ein iPad');
  const a = await Fenster.neu('quer', 1180, 820);
  ok(await a.bis('document.getElementById("bild").complete'), 'Brett geladen'); await a.foto('1-start');
  await a.tipp('#regeln-knopf'); await a.foto('1-regeln'); ok(await a.js('(()=>{const s=document.getElementById("regeln");return s.scrollHeight<=s.clientHeight+1})()'), 'Regeln passen auf den Bildschirm'); await a.tipp('#zurueck');
  await a.tipp('#ein'); await a.foto('1-aufstellung');
  await a.tipp('#los'); ok(await a.bis(`${P}.stand().schirm==='spiel'`), 'Spiel beginnt');
  await a.js(`${P}.stelle({sitze:['m','','k',''],figuren:3,fig:[[5,12,-1],[],[30,30,-1],[]],dran:0,phase:'wurf',w:[1,1],offen:[false,false],sieger:-1,nr:0})`);
  await warte(300); await a.foto('1-wurf'); await tippe([a], 'tisch'); await warte(420); await a.foto('1-rollt'); await warte(900);
  await tippe([a], 0); await warte(200); await a.foto('1-wohin'); const vor = await a.js(`JSON.stringify(${P}.stand().Z.fig[0])`); await tippe([a], 'ziel'); await warte(1800);
  ok(await a.js(`JSON.stringify(${P}.stand().Z.fig[0])`) !== vor, 'Figur zieht nach dem Tippen'); await a.tipp('#zurueck');
  ok(await a.js('!document.getElementById("weiterspielen").hidden'), 'Zurück führt zum Startbild, Weiterspielen ist da'); await a.tipp('#weiterspielen'); ok(await a.js(`${P}.stand().Z.fig[0].join()!=='5,12,-1'`), 'Weiterspielen setzt am selben Stand fort');
  const h = await Fenster.neu('hoch', 820, 1180, '?schnell'); await h.foto('1-start-hoch'); await h.tipp('#ein'); await h.foto('1-aufstellung-hoch'); await text(h, '#tafel button', 2); await text(h, '#tafel button', 2); await h.tipp('#los'); await warte(300); await h.foto('1-hoch');
  const r = await spielen([h], 50000); ok(await h.bis(`${P}.stand().schirm==='ergebnis'`, 3000), 'ganze Partie zu zweit mit dem Finger gespielt: ' + r.zuege + ' Würfe, ' + r.daneben + ' Tipper ohne Ziel'); await h.foto('1-ergebnis');
  await h.tipp('#nochmal'); ok(await h.bis(`${P}.stand().schirm==='spiel'`), 'Nochmal beginnt neu');
  const k = await Fenster.neu('Handy', 844, 390); await k.foto('1-handy'); await k.tipp('#ein'); await k.foto('1-handy-aufstellung');
  return [a, h, k];
}
async function zweiIpads() {
  console.log('Zwei iPads');
  const a = await Fenster.neu('links', 820, 1180, '?schnell'), b = await Fenster.neu('rechts', 820, 1180, '?schnell'), beide = [a, b];
  await a.tipp('#zwei'); await b.tipp('#zwei'); await a.foto('2-koppeln'); await a.tipp('#links');
  ok(await a.bis('/^\\d{4}$/.test(document.getElementById("code").textContent)', 15000), 'Code wird gezeigt'); await a.foto('2-code');
  const code = await a.text('code'); await b.tipp('#rechts');
  for (const z of code) await text(b, '#ziffern button', z === '0' ? 10 : +z - 1); await b.foto('2-tippen');
  ok(await a.bis(`${P}.stand().schirm==='aufstellung'`, 20000) && await b.bis(`${P}.stand().schirm==='warten'`), 'verbunden, links wird aufgestellt'); await a.foto('2-aufstellung'); await a.tipp('#los');
  ok(await b.bis(`${P}.stand().schirm==='spiel'&&${P}.stand().seite==='rechts'`), 'beide zeigen ihre Hälfte');
  let r = await spielen(beide, 14000, n => n > 14); await warte(300); await a.foto('2-links'); await b.foto('2-rechts');
  const gleich = async t => ok(await b.bis('true') && await (async () => { for (let i = 0; i < 80; i++) { const [x, y] = await Promise.all(beide.map(f => f.js(`JSON.stringify(${P}.stand().Z)`))); if (x === y) return true; await warte(50); } return false; })(), t);
  await gleich('nach ' + r.zuege + ' Würfen derselbe Stand auf beiden');
  await a.js('__zu()'); ok(await a.bis(`${P}.stand().fehlt`, 12000), 'Unterbrechung wird gemeldet'); ok(await a.bis(`!${P}.stand().fehlt`, 30000) && await b.bis(`!${P}.stand().fehlt`, 15000), 'die Geräte finden sich von selbst wieder');
  r = await spielen(beide, 150000); ok(await a.bis(`${P}.stand().schirm==='ergebnis'`, 4000) && await b.bis(`${P}.stand().schirm==='ergebnis'`, 4000), 'Partie zu viert zu Ende: ' + r.zuege + ' weitere Würfe, Ziele getippt ' + JSON.stringify(r.hin) + ', ohne Ziel ' + r.daneben);
  await gleich('am Ende derselbe Stand'); await b.foto('2-ergebnis'); await b.tipp('#nochmal'); ok(await a.bis(`${P}.stand().schirm==='spiel'`) && await b.bis(`${P}.stand().schirm==='spiel'`), 'Nochmal vom rechten iPad');
  await a.tipp('#zurueck'); ok(await b.bis(`${P}.stand().schirm==='warten'`), 'Zurück links: neue Aufstellung, weiter verbunden');
  await b.tipp('#zurueck'); ok(await a.bis(`${P}.stand().schirm==='koppeln'`, 12000), 'geht das rechte iPad, meldet es das linke');
  return beide;
}
async function lauf() {
  const alle = []; if (TEIL !== 2) alle.push(...await einIpad()); if (TEIL !== 1) alle.push(...await zweiIpads());
  ok(!alle.flatMap(f => f.anfragen).some(u => !/^(data:|blob:|about:|https:\/\/(verbinden\.)?spiele-ag\.de\/)/.test(u)), 'keine fremden Adressen');
  if (TEIL !== 2) ok(!alle.slice(0, 3).flatMap(f => f.anfragen).some(u => /verbinden/.test(u)), 'an einem iPad kein Netzzugriff beim Spielen');
  ok(!alle.flatMap(f => f.konsole).length, 'keine Skriptfehler ' + alle.flatMap(f => f.konsole).join(' | '));
}

(async () => {
  if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
  fs.cpSync(WEB, web, { recursive: true, filter: q => !/(stand|geheim)\.php$|sperre\.lock$/.test(q) });
  phpPort = await freierPort();
  const php = spawn('php', ['-S', '127.0.0.1:' + phpPort, '-t', web], { stdio: 'ignore' }), profil = path.join(tmp, 'profil');
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  try {
    const datei = path.join(profil, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(datei); i++) await warte(100);
    await warte(200);
    const [port, pfad] = fs.readFileSync(datei, 'utf8').split('\n');
    ws = new WebSocket('ws://127.0.0.1:' + port + pfad);
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id) { const o = offen.get(m.id); offen.delete(m.id); if (o) m.error ? o.schlecht(new Error(m.error.message)) : o.gut(m.result); return; }
      const s = seiten.get(m.sessionId); if (!s) return;
      if (m.method === 'Fetch.requestPaused') abgefangen(s, m.params).catch(() => {});
      else if (m.method === 'Network.requestWillBeSent') s.anfragen.push(m.params.request.url);
      else if (m.method === 'Runtime.exceptionThrown') s.konsole.push(m.params.exceptionDetails.exception.description.split('\n').slice(0, 2).join(' '));
    };
    await lauf();
  } catch (e) { console.log('  FEHLER ' + e.message); for (const f of seiten.values()) if (f.konsole.length) console.log('    ' + f.name + ': ' + f.konsole.join(' | ')); fehler++; } finally {
    edge.kill(); php.kill(); await warte(1500); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log('GESAMT: ' + (fehler ? 'FEHLER (' + fehler + ')' : 'OK'));
  process.exit(fehler ? 1 : 0);
})();
