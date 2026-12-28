// Prüft Blechkrawall zu zweit (spiele/blechkrawall/gleichlauf.js, zuzweit.js): zuerst den Rechenteil in Node (gleicher Kampf auf zwei
// Geräten, auch bei schlechtem WLAN und mit anders rundenden Browsern), dann das ganze Spiel in zwei getrennten Edge-Fenstern (ohne Anzeige)
// über die echte Verbindung. Die Vermittlung läuft dabei auf diesem PC (php), spiele-ag.de und verbinden.spiele-ag.de werden abgefangen:
// Nichts geht ins Internet. Braucht C:\Online-Spiele\SPIELE-LAUFMAPPE\verbinden\web.
// Aufruf: node werkzeuge/blechkrawall-zuzweit-pruefen.js [Ordner für Bildschirmfotos]     NUR=rechnen: nur der Rechenteil
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net'), vm = require('vm');
const { spawn } = require('child_process');
const WURZEL = path.join(__dirname, '..'), B = path.join(WURZEL, 'spiele/blechkrawall'), WEB = 'C:/Online-Spiele/SPIELE-LAUFMAPPE/verbinden/web';
const FOTOS = process.argv[2] ? path.resolve(process.argv[2]) : '';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const warte = ms => new Promise(r => setTimeout(r, ms));
let fehler = 0;
const ok = (bed, text) => { console.log((bed ? '  ok     ' : '  FEHLER ') + text); if (!bed) fehler++; };

// ---------- 1. Rechenteil ----------
// Ein "Gerät" mit eigenen Regeln. schief: Math.sin, .exp usw. liefern in der letzten Stelle etwas anderes, wie in einem anderen Browser.
function geraet(schief) {
  const g = { console }; g.window = g; vm.createContext(g);
  if (schief) vm.runInContext(`for (const n of ['sin','cos','tan','atan','atan2','asin','acos','exp','log','pow','hypot','cbrt','sinh','cosh','tanh','expm1','log1p','log2','log10']) {
    const alt = Math[n]; Math[n] = (...a) => alt(...a) * (1 + 1e-9); }`, g);
  for (const d of ['daten', 'posen', 'gefahr', 'spezial', 'logik', 'ki', 'gleichlauf']) vm.runInContext(fs.readFileSync(path.join(B, d + '.js'), 'utf8'), g, { filename: d });
  return g.BK;
}
function folge(n) { let s = n >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// Jemand hämmert auf die Knöpfe: läuft meist nach vorn, deckt, springt, schlägt
function spielerin(zufall, vor) {
  const e = { links: false, rechts: false, hoch: false, runter: false, drueck: [] };
  return () => {
    if (zufall() < 0.08) { const z = zufall(); e.links = e.rechts = e.runter = false; if (z < 0.55) e[vor] = true; else if (z < 0.8) e[vor === 'rechts' ? 'links' : 'rechts'] = true; else if (z < 0.88) e.runter = true; }
    if (zufall() < 0.09) e.drueck.push(['schlag', 'tritt', 'schlag', 'sprung', 'spezial'][Math.floor(zufall() * 5)]);
    return e;
  };
}

// Zwei Geräte, dazwischen ein nachgestelltes WLAN. Bilder nicht im selben Takt (60 und z. B. 50 je Sekunde).
function duell(o) {
  const z = folge(o.saat), BKs = [geraet(false), geraet(true)], hz = o.hz || [60, 60], post = [];
  const s = BKs.map(b => b.Logik.neuDuell(o.arten[0], o.arten[1], o.saat, o.arena)), gl = BKs.map((b, i) => b.Gleichlauf.neu(s[i], i, o.verzug));
  const wer = [spielerin(folge(o.saat + 7), 'rechts'), spielerin(folge(o.saat + 99), 'links')], meldungen = [[], []], naechstes = [0, o.versatz || 0], pausen = [];
  let t = 0, laengste = 0, uebernahmen = 0, summeSteht = 0, fragt = -1, pausiert = false;
  for (; t < 400000; t += 1) {
    for (let k = post.length - 1; k >= 0; k--) if (post[k][0] <= t) {
      const [, an, m] = post.splice(k, 1)[0];
      if (m.stand) { if (gl[1].uebernimm(m.stand.t, m.stand.s)) uebernahmen++; fragt = -1; } else gl[an].empfange(m);
    }
    for (let i = 0; i < 2; i++) {
      if (t < naechstes[i]) continue;
      naechstes[i] += 1000 / hz[i];
      if (o.weg && t > o.weg[0] && t < o.weg[1] && i === 1) continue;
      if (o.pause && i === 1 && !pausiert && t > o.pause) { pausiert = true; gl[1].pause(true); }
      if (o.pause && i === 0 && pausiert && t > o.pause + 3000 && s[0].pause) gl[0].pause(false);
      if (o.stoere && i === 1 && t > o.stoere) { o.stoere = 0; s[1].kaempfer[0].x += 0.001; }
      const vorher = gl[i].steht();
      gl[i].vorruecken(1 / hz[i], wer[i]());
      if (gl[i].steht() > vorher) summeSteht += 1 / hz[i];
      laengste = Math.max(laengste, gl[i].steht());
      meldungen[i].push(...s[i].ereignisse.splice(0));
      if (z() >= (o.verlust || 0)) post.push([t + o.hin + z() * (o.schwankung || 0), 1 - i, JSON.parse(JSON.stringify(gl[i].paket()))]);
      if (i === 1 && gl[1].abweichung() && fragt < 0) { fragt = t; const st = gl[0].stand(); post.push([t + 2 * o.hin, 1, { stand: st }]); }
    }
    if (s[0].phase === 'fertig' && s[1].phase === 'fertig') break;
  }
  const kurz = l => l.filter(e => ['treffer', 'gedeckt', 'spezialTreffer', 'spezialDaneben', 'rundenende', 'ende', 'nass', 'gepackt'].includes(e.typ)).map(e => e.typ + e.wer).join();
  return { t, s, gl, laengste, uebernahmen, steht: summeSteht, meldungen, gleich: kurz(meldungen[0]) === kurz(meldungen[1]), zahl: kurz(meldungen[0]).split(',').length,
    fertig: s.every(x => x.phase === 'fertig'), sieger: s.map(x => x.sieger), punkte: s.map(x => x.punkte.join(':')) };
}

function rechenteil() {
  console.log('1. Rechenteil');
  const BK = geraet(false), arten = Object.keys(BK.ROBOTER), arenen = Object.keys(BK.ARENEN);
  let groesst = 0;
  for (let w = -60; w < 60; w += 0.0137) groesst = Math.max(groesst, Math.abs(BK.Posen.sin(w) - Math.sin(w)), Math.abs(BK.Posen.cos(w) - Math.cos(w)));
  ok(groesst < 1e-13 && Math.abs(BK.Posen.hoch(-0.075) - Math.exp(-0.075)) < 1e-15, 'eigene Winkelfunktionen stimmen (Abweichung ' + groesst.toExponential(1) + ')');
  for (const m of [0, 1, 2, 5, 16, 32 + 64, 255]) if (BK.Gleichlauf.maske(BK.Gleichlauf.eingabe(m)) !== m) ok(false, 'Knöpfe ' + m);
  // Jeder gegen jeden, in allen Arenen, mit zwei verschieden rundenden "Browsern"
  let alle = true, n = 0, treffer = 0, dauer = 0, schief = [], links = 0;
  arten.forEach((a, i) => arten.forEach((b, j) => {
    const r = duell({ arten: [a, b], arena: arenen[(i + j) % 3], saat: 1000 + i * 37 + j * 101, verzug: 6, hin: 5, schwankung: 15, verlust: 0.02, versatz: 7 });
    const gut = r.gleich && r.fertig && r.sieger[0] === r.sieger[1] && r.punkte[0] === r.punkte[1] && !r.uebernahmen && !r.gl[1].abweichung();
    if (!gut) schief.push(a + '/' + b); alle = alle && gut; n++; treffer += r.zahl; dauer += r.t; links += r.sieger[0] === 0 ? 1 : 0;
  }));
  ok(alle, n + ' Kämpfe (jeder gegen jeden): alle ' + treffer + ' Treffer, Deckungen und Runden auf beiden Geräten gleich, im Schnitt ' + (dauer / n / 1000).toFixed(0) + ' s ' + schief.join(' '));
  ok(links > 6 && links < 30, 'keine Seite ist im Vorteil: links gewinnt ' + links + ' von ' + n);
  const fall = (name, o, dazu) => {
    const r = duell(Object.assign({ arten: ['bo', 'kralle'], arena: 'schrott', saat: 4711, verzug: 6, hin: 5 }, o));
    ok(r.gleich && r.fertig && r.sieger[0] === r.sieger[1] && dazu(r), name + ': ' + r.zahl + ' Entscheidungen gleich, längster Stillstand ' + Math.round(r.laengste * 1000) + ' ms, zusammen ' + r.steht.toFixed(1) + ' von ' + (r.t / 1000).toFixed(0) + ' s');
    return r;
  };
  fall('gutes WLAN (18 ms hin und zurück)', { hin: 6, schwankung: 6 }, r => r.steht < 0.5);
  fall('mittleres WLAN (bis 84 ms), Verzug passend', { hin: 9, schwankung: 33, verzug: BK.Gleichlauf.verzugFuer([84]), verlust: 0.01 }, r => r.steht / r.t * 1000 < 0.02);
  fall('schlechtes WLAN (bis 200 ms, 15 % Verlust)', { hin: 20, schwankung: 80, verzug: 12, verlust: 0.15 }, r => r.laengste < 0.6);
  fall('Tablet mit 30 und PC mit 144 Bildern je Sekunde', { hz: [30, 144], hin: 8, schwankung: 10, verzug: 8 }, r => r.steht / r.t * 1000 < 0.05);
  fall('Gerät 2 fängt eine halbe Sekunde später an', { versatz: 500, hin: 6, schwankung: 6 }, r => r.steht < 1.5);
  const w = fall('Gerät 2 ist 4 s weg: Gerät 1 wartet', { weg: [9000, 13000] }, r => r.laengste > 3.5 && r.laengste < 4.5);
  ok(w.gl[0].stockungen() >= 1, 'Stillstand wird gezählt');
  const p = fall('Pause auf Gerät 2, weiter auf Gerät 1', { pause: 8000 }, r => !r.s[0].pause && !r.s[1].pause);
  const q = duell({ arten: ['bo', 'kralle'], arena: 'schrott', saat: 4711, verzug: 6, hin: 5 });
  ok(p.s[0].zeit > 5 && q.fertig, 'Pause: danach geht es weiter');
  const st = duell({ arten: ['lux', 'bimmel'], arena: 'dock', saat: 99, verzug: 6, hin: 5, stoere: 9000 });
  ok(st.uebernahmen >= 1 && st.fertig && st.sieger[0] === st.sieger[1] && st.punkte[0] === st.punkte[1] && !st.gl[1].abweichung(), 'absichtlich verfälschter Stand auf Gerät 2 wird bemerkt und berichtigt (' + st.uebernahmen + '-mal)');
  const s = BK.Logik.neuDuell('bo', 'bo', 5, 'dock'), g = BK.Gleichlauf.neu(s, 0, 6);
  ok(![{}, { b: -1, e: [] }, { b: 9, e: [1] }, { b: 6, e: ['x'] }, { b: 6, e: 'abc' }, { b: 1.5, e: [] }].some(m => g.empfange(m)) && g.empfange({ b: 0, e: new Array(8).fill(1) }), 'kaputte Nachrichten zählen nicht');
  ok(BK.Gleichlauf.verzugFuer([2, 3, 4]) === 6 && BK.Gleichlauf.verzugFuer([900]) === 14 && BK.Gleichlauf.verzugFuer([]) === 9, 'Verzug zwischen 50 und 117 ms');
  // Beide drücken nichts: Gleichstand wird wiederholt, niemand gewinnt von selbst
  const u = BK.Logik.neuDuell('bo', 'kralle', 5, null);
  for (let i = 0; i < 120 * 140; i++) BK.Logik.schritt(u, null, null);
  ok(u.punkte.join() === '0,0', 'echter Gleichstand: keiner bekommt die Runde geschenkt');
  ok(fs.readFileSync(path.join(B, 'verbindung.js'), 'utf8').replace(/\r/g, '') === fs.readFileSync(path.join(WURZEL, 'spiele/rennen/verbindung.js'), 'utf8').replace(/\r/g, ''), 'verbindung.js ist dieselbe wie im Rennen');
}
if (process.env.NUR === 'rechnen') { rechenteil(); console.log('GESAMT: ' + (fehler ? 'FEHLER (' + fehler + ')' : 'OK')); process.exit(fehler ? 1 : 0); }

// ---------- 2. Zwei Fenster ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blech-zz-')), web = path.join(tmp, 'web');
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
    if (altesSpiel === s && p.endsWith('blechkrawall/index.html')) inhalt = inhalt.toString().replace(/zuzweit\.js\?v=[\d.]+/, 'zuzweit.js?v=202612282013');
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
    await f.ruf('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await f.ruf('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: false });
    // Zum Nachstellen von Unterbrechungen: __stumm() macht alle jetzigen Leitungen taub, __zu() schließt sie
    await f.ruf('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const P=RTCPeerConnection,alle=[],k=new Set(),tot=new WeakSet(),s=RTCDataChannel.prototype.send;
      const c=P.prototype.createDataChannel;P.prototype.createDataChannel=function(...a){if(!alle.includes(this))alle.push(this);const d=c.apply(this,a);k.add(d);d.addEventListener('message',e=>{if(tot.has(d))e.stopImmediatePropagation()});return d};
      RTCDataChannel.prototype.send=function(m){if(!tot.has(this))s.call(this,m)};
      window.__stumm=()=>k.forEach(d=>tot.add(d));window.__zu=()=>alle.forEach(p=>p.close())})()` });
    await f.ruf('Page.navigate', { url: 'https://spiele-ag.de/spiele/blechkrawall/' + zusatz });
    await f.bis('document.readyState === "complete" && !!window.BlechkrawallTest', 20000);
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
const vermittlung = f => f.anfragen.filter(u => u.startsWith('https://verbinden.'));

async function verbinden(a, b) {
  await a.tipp('#zz-erstellen');
  if (!await a.bis('/^\\d{4}$/.test(document.getElementById("zz-code-zahl").textContent)')) throw new Error('kein Code: ' + await a.js('document.querySelector("#zz-start .zz-meldung").textContent'));
  await a.foto('02-code');
  const code = await a.text('zz-code-zahl');
  await b.tipp('#zz-eingeben');
  for (const z of code) await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.foto('03-eingabe');
  await b.tipp('#zz-verbinden');
}

const T = 'BlechkrawallTest';
const meldung = (f, muster, ms = 20000) => f.bis(`${muster}.test([...document.querySelectorAll('.zz:not([hidden]) .zz-meldung')].map(e=>e.textContent).join(' '))`, ms);
const kaempft = f => f.bis(`${T}.spiel() && ${T}.spiel().phase === 'kampf'`, 25000);
// Schreibt je Rechenschritt Akku, Lage und alle Meldungen mit
const mitschreiben = f => f.js(`(()=>{const m=window.__m={akku:{},x:{},ev:[],steht:0};const alt=BK.Logik.schritt;BK.Logik.schritt=function(s,a,b){const n=s.ereignisse.length;alt(s,a,b);if(!s.duell)return;const k=Math.round(s.zeit*120);m.akku[k]=s.kaempfer.map(f=>f.akku).join();m.x[k]=s.kaempfer.map(f=>f.x+'/'+f.y+'/'+f.aktion).join();for(const e of s.ereignisse.slice(n))if(/treffer|gedeckt|rundenende|ende|nass|gepackt/i.test(e.typ))m.ev.push(k+e.typ+e.wer)}})()`);
// Beide hämmern: läuft in der Seite selbst, über die echten Tastenereignisse
const haemmern = (f, vor, saat) => f.js(`(()=>{let s=${saat};const z=()=>(s=(s*16807)%2147483647)/2147483647,t=(c,an)=>window.dispatchEvent(new KeyboardEvent(an?'keydown':'keyup',{code:c}));let halt=null;clearInterval(window.__h);window.__h=setInterval(()=>{if(halt)t(halt,false);halt=z()<0.75?'${vor}':'${vor === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight'}';t(halt,true);const k=['KeyA','KeyS','KeyA','ArrowUp','KeyD'][Math.floor(z()*5)];t(k,true);setTimeout(()=>t(k,false),30)},130)})()`);
const ruhe = f => f.js('clearInterval(window.__h)');
async function vergleich(a, b, name) {
  const [ma, mb] = [await a.js('JSON.stringify(__m)'), await b.js('JSON.stringify(__m)')].map(JSON.parse);
  const k = Object.keys(ma.x).filter(i => i in mb.x), anders = k.filter(i => ma.x[i] !== mb.x[i] || ma.akku[i] !== mb.akku[i]);
  ok(k.length > 500 && !anders.length, name + ': ' + k.length + ' Rechenschritte verglichen, Lage und Akku immer genau gleich' + (anders.length ? ' (ab ' + anders[0] + ' anders)' : ''));
  const n = Math.min(ma.ev.length, mb.ev.length);
  ok(n > 0 && Math.abs(ma.ev.length - mb.ev.length) <= 2 && ma.ev.slice(0, n).join() === mb.ev.slice(0, n).join(), name + ': ' + n + ' Treffer, Deckungen und Runden gleich');
}
async function bereitUndStart(a, b) {
  await b.tipp('#zz-los');
  ok(await a.bis('!document.getElementById("zz-los").disabled'), 'Gerät 2 bereit, Gerät 1 darf starten');
  await a.tipp('#zz-los');
}

// Pause: eine Taste hält beide an, "Weiter" geht auf jedem Gerät
const imBild = f => f.js(`JSON.stringify([!document.getElementById('pause').hidden, ${T}.spiel().zeit, !document.getElementById('zz-pause').hidden && document.getElementById('zz-pause').textContent])`).then(JSON.parse);
async function pausen(a, b) {
  const steht = async text => {
    await warte(500); const p = [await imBild(a), await imBild(b)]; await warte(500); const q = [await imBild(a), await imBild(b)];
    ok(p.every(x => x[0] && /beide/.test(x[2])) && p[0][1] === p[1][1] && q[0][1] === p[0][1] && q[1][1] === p[0][1], text + ': Pausenbild auf beiden, beide stehen im selben Augenblick');
  };
  const laeuft = async text => {
    await warte(500); const p = [await imBild(a), await imBild(b)]; await warte(500); const q = [await imBild(a), await imBild(b)];
    ok(q.every((x, i) => !x[0] && !x[2] && x[1] > p[i][1]), text + ': läuft auf beiden weiter');
  };
  await a.tipp('#pause-knopf'); await steht('Pause-Taste auf Gerät 1');
  await a.foto('12-pause'); await b.foto('12-pause-handy');
  await b.tipp('#pause-weiter'); await laeuft('"Weiter" auf Gerät 2');
  await b.druecke('KeyP'); await steht('Taste P auf Gerät 2');
  await b.druecke('KeyP'); await laeuft('Taste P noch einmal');
  await Promise.all([a.druecke('KeyP'), b.druecke('KeyP')]); await steht('beide zugleich');
  await a.tipp('#pause-weiter'); await laeuft('"Weiter" auf Gerät 1');
}

// Verbunden bleiben: Schlaf und tote Leitungen mitten im Kampf, zweites "Zurück"
async function halten(a, b) {
  console.log('   Verbunden bleiben');
  const codes = vermittlung(a).length;
  await a.tipp('#zz-wahl-zurueck'); await b.tipp('#zz-wahl-zurueck');
  ok(await a.bisDa('zz-weiter') && await b.bisDa('zz-weiter'), 'zweites "Zurück": beide sehen "Ihr seid noch verbunden"');
  await a.foto('13-noch-verbunden'); await b.foto('13-noch-verbunden-handy');
  await a.tipp('#zz-weiter'); await b.tipp('#zz-weiter');
  ok(await a.bisDa('zz-roboter') && await b.bisDa('zz-roboter'), '"Weiter zu zweit": wieder bei der Roboterwahl');
  await mitschreiben(a); await mitschreiben(b);
  await bereitUndStart(a, b); await kaempft(a); await kaempft(b);
  await haemmern(a, 'ArrowRight', 5); await haemmern(b, 'ArrowLeft', 9); await warte(1500); await ruhe(a); await ruhe(b);
  const weiter = async (name, wer) => {
    ok(await a.bis('!document.getElementById("pause-weiter").disabled && !document.getElementById("pause").hidden', 25000) && await b.bis('!document.getElementById("pause-weiter").disabled && !document.getElementById("pause").hidden', 25000), name + ': wieder verbunden, beide in der Pause');
    await warte(500);
    const p = [await imBild(a), await imBild(b)];
    ok(p[0][1] === p[1][1], name + ': beide am selben Punkt');
    await wer.tipp('#pause-weiter'); await warte(700);
    const q = [await imBild(a), await imBild(b)];
    ok(q.every((x, i) => !x[0] && x[1] > p[i][1]), name + ': "Weiter" setzt beide fort');
  };
  await b.ruf('Debugger.enable'); b.ruf('Debugger.pause'); await warte(8000);
  ok(/kurz weg/.test((await imBild(a))[2]) && await a.js('document.getElementById("pause-weiter").disabled'), 'Gerät 2 schläft 8 s: Hinweis auf Gerät 1, "Weiter" gesperrt');
  await a.foto('14-kurz-weg');
  await b.ruf('Debugger.resume'); await b.ruf('Debugger.disable');
  await weiter('aufgewacht', a);
  for (const [name, tot] of [['taub', '__stumm()'], ['geschlossen', '__zu()']]) {
    await warte(3500);
    const vorher = Date.now();
    await b.js(tot); if (name === 'taub') await a.js(tot);
    ok(await a.bis('/kurz weg/.test(document.getElementById("zz-pause").textContent) && !document.getElementById("pause").hidden', 9000), 'Leitung ' + name + ': Gerät 1 sucht das andere');
    await weiter('Leitung ' + name + ' (' + ((Date.now() - vorher) / 1000).toFixed(1) + ' s)', b);
  }
  await vergleich(a, b, 'Kampf mit drei Unterbrechungen');
  // "Zurück" fällt genau in die Lücke und wird nachgeliefert
  await warte(3500); await b.js('__zu()'); await a.bis('!document.getElementById("pause").hidden', 9000);
  await a.tipp('#pause-zurueck');
  ok(await a.da('zz-roboter') && await a.js('document.getElementById("zz-los").disabled'), 'Zurück während der Suche: Roboterwahl, kein Start möglich');
  ok(await b.bisDa('zz-roboter', 25000) && await meldung(a, '/wählt noch/'), 'nach der Suche kommt das andere Gerät mit, weiter verbunden');
  console.log('          Anfragen an die Vermittlung dabei: Gerät 1 ' + (vermittlung(a).length - codes));
}

async function lauf() {
  const a = await Fenster.neu('Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu('Gerät 2', 844, 390, '?zuzweit');
  console.log('2. Verbinden');
  ok(await a.da('zz-erstellen') && await b.da('zz-erstellen'), 'von der Seite "Zu zweit" direkt zum Code');
  await a.foto('01-start'); await b.foto('01-start-handy');
  ok(!vermittlung(a).length && !vermittlung(b).length, 'bis hierher kein Netzwerkzugriff auf die Vermittlung');
  await b.tipp('#zz-eingeben');
  for (const z of '9999') await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.tipp('#zz-verbinden');
  ok(await meldung(b, '/gibt es nicht/') && await b.da('zz-tasten'), 'falscher Code: Hinweis, Eingabe bleibt offen');
  await b.tipp('#zz-eingabe-zurueck');
  await verbinden(a, b);
  ok(await a.bisDa('zz-roboter', 20000) && await b.bisDa('zz-roboter'), 'verbunden: beide wählen ihren Roboter');
  ok(await a.js('document.getElementById("zz-los").disabled'), 'Gerät 1 kann erst starten, wenn Gerät 2 bereit ist');
  await b.tipp('#zz-roboter [data-id=lux]');
  ok(await a.bis('/Lux/.test(document.getElementById("zz-gegner").textContent)'), 'Gerät 1 sieht, wen Gerät 2 nimmt');
  await a.tipp('#zz-roboter [data-id=bimmel]'); await a.tipp('#zz-arena [data-id=schrott]');
  ok(await b.bis('document.querySelector("#zz-arena .gewaehlt").dataset.id==="schrott"&&/Bimmel/.test(document.getElementById("zz-gegner").textContent)'), 'Gerät 2 sieht Arena und Gegner');
  await a.foto('04-wahl'); await b.foto('04-wahl-handy');

  console.log('3. Kampf');
  await mitschreiben(a); await mitschreiben(b);
  await bereitUndStart(a, b);
  ok(await a.bisDa('ende-knopf') && await b.bisDa('ende-knopf'), 'beide im Kampf');
  await warte(700); await a.foto('05-bereit'); await b.foto('05-bereit-handy');
  ok(await a.js('!document.getElementById("zz-seite").hidden && /du/.test(document.getElementById("name0").textContent)') && await b.js('/du/.test(document.getElementById("name1").textContent)'), 'jeder sieht, welcher Roboter seiner ist');
  await kaempft(a); await kaempft(b);
  const x = await b.js(`${T}.spiel().kaempfer[1].x`), x0 = await b.js(`${T}.spiel().kaempfer[0].x`);
  await b.taste(true, 'ArrowLeft'); await warte(500); await b.taste(false, 'ArrowLeft'); await warte(200);
  ok(await b.js(`${T}.spiel().kaempfer[1].x`) < x - 30 && await a.js(`${T}.spiel().kaempfer[1].x`) < x - 30 && await a.js(`${T}.spiel().kaempfer[0].x`) === x0, 'Gerät 2 steuert den rechten Roboter, auf beiden Geräten zu sehen');
  // Vom Tastendruck bis zur Bewegung im Bild
  const verzug = await a.js(`(async()=>{const f=${T}.spiel().kaempfer[0],n=f.nr,t=performance.now();window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyA'}));while(${T}.spiel().kaempfer[0].nr===n&&performance.now()-t<2000)await new Promise(r=>requestAnimationFrame(r));return performance.now()-t})()`);
  ok(verzug < 170, 'eigener Schlag beginnt ' + Math.round(verzug) + ' ms nach dem Tippen');
  await haemmern(a, 'ArrowRight', 11); await haemmern(b, 'ArrowLeft', 77);
  await warte(4000); await a.foto('06-kampf'); await b.foto('06-kampf-handy');
  ok(await a.bisDa('nochmal-knopf', 260000) && await b.bisDa('nochmal-knopf', 5000), 'Kampf auf beiden Geräten zu Ende');
  await ruhe(a); await ruhe(b);
  await vergleich(a, b, 'ganzer Kampf');
  const e = [await a.text('ergebnis-titel'), await b.text('ergebnis-titel')], st = [await a.text('ergebnis-stand'), await b.text('ergebnis-stand')];
  ok(e.includes('Gewonnen!') && e.includes('Knapp verloren') && st[0].match(/\d/g).join() === st[1].match(/\d/g).reverse().join(), 'Ergebnis passt zusammen: ' + e.join(' / ') + ', ' + st.join(' / '));
  ok(await a.js('Object.keys(localStorage).filter(k=>/schrauben|siege|liga/.test(k)).length') === 0, 'keine Schrauben, keine gezählten Siege');
  await a.foto('07-ergebnis'); await b.foto('07-ergebnis-handy');

  console.log('4. Nochmal, Aussetzer, Zurück');
  await warte(600);
  await b.tipp('#nochmal-knopf');
  ok(await kaempft(a) && await kaempft(b) && await b.js(`${T}.spiel().kaempfer[1].art`) === 'lux', '"Nochmal" auf Gerät 2 startet beide mit denselben Robotern');
  await b.js('window.__raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>window.__raf(t=>performance.now()<window.__bis?window.requestAnimationFrame(f):f(t));window.__bis=performance.now()+2000');
  ok(await a.bis('!document.getElementById("zz-stockt").hidden', 1800), 'Gerät 2 hängt: Hinweis auf Gerät 1');
  await a.foto('08-wartet');
  ok(await a.bis('document.getElementById("zz-stockt").hidden', 4000), 'danach geht es von selbst weiter');
  await pausen(a, b);
  // Absichtlich verfälscht: Gerät 2 holt sich den richtigen Stand
  await b.js(`${T}.spiel().kaempfer[0].akku=3;${T}.spiel().kaempfer[1].x-=5`); await warte(2500);
  ok(await b.js(`${T}.spiel().kaempfer[0].akku`) > 3 && !await b.js(`${T}.duell().gl.abweichung()`), 'verfälschter Stand auf Gerät 2 wird berichtigt');
  await b.tipp('#ende-knopf');
  ok(await b.bisDa('zz-roboter') && await a.bisDa('zz-roboter') && await meldung(a, '/zurückgegangen/'), 'Zurück im Kampf: eine Stufe zurück, das andere Gerät kommt mit, weiter verbunden');
  await a.foto('09-zurueck');
  await halten(a, b);
  await a.tipp('#zz-roboter [data-id=bo]'); await b.tipp('#zz-roboter [data-id=bo]');
  await a.js('localStorage.setItem("kinderspiele.blechkrawall.farbe.bo","gruen")');
  await a.tipp('#zz-arena [data-id=mole]');
  await a.tipp('#zz-roboter [data-id=bo]');
  await bereitUndStart(a, b);
  await kaempft(a); await kaempft(b); await warte(300);
  await a.foto('10-gleich-gegen-gleich'); await b.foto('10-gleich-gegen-gleich-handy');

  console.log('5. Abbruch der Verbindung');
  await a.zu();
  ok(await meldung(b, '/hat die Verbindung beendet/', 12000) && await b.da('zz-erstellen') && await b.js(`${T}.spiel()===null`), 'Gerät 1 schließt das Spiel: Hinweis auf Gerät 2, neuer Code möglich');
  await b.foto('11-verbindung-weg');

  console.log('6. Verschiedene Versionen, allein spielen');
  const c = await Fenster.neu('Altes Spiel', 1180, 820, '?zuzweit', true);
  await verbinden(b, c);
  ok(await meldung(b, '/alte Spiel/') && await meldung(c, '/alte Spiel/'), 'Hinweis auf beiden, wenn ein Gerät noch die alte Version hat');
  await c.tipp('#zz-start-zurueck');
  ok(await c.bis('/zuzweit\\/index/.test(location.href)'), '"Zurück" führt zur Seite "Zu zweit"');
  const d = await Fenster.neu('Allein', 1180, 820);
  await d.js('localStorage.setItem("kinderspiele.blechkrawall.uebung","fertig")');
  await d.tipp('#roboter-wahl [data-id=bo]'); await d.tipp('#frei-knopf'); await d.tipp('#gegner-wahl [data-id=kralle]');
  ok(await kaempft(d) && await d.js(`!${T}.duell() && !!${T}.spiel().ki[1]`) && !vermittlung(d).length, 'allein: Computergegner wie bisher, kein Netzwerkzugriff');
  const alle = [a, b, c, d];
  ok(!alle.flatMap(f => f.anfragen).some(u => !/^(data:|blob:|about:|https:\/\/(verbinden\.)?spiele-ag\.de\/)/.test(u)), 'keine fremden Adressen');
  ok(!alle.flatMap(f => f.konsole).length, 'keine Skriptfehler ' + alle.flatMap(f => f.konsole).join(' | '));
}

(async () => {
  rechenteil();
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
