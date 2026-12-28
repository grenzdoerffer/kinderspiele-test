// Prüft Himmelsbahn zu zweit (spiele/himmelsbahn/zuzweit.js, gegner.js) in zwei getrennten Edge-Fenstern ohne Anzeige über die echte
// Verbindung. Die Vermittlung läuft dabei auf diesem PC (php), nichts geht ins Internet. Prüfaufbau wie rennen-zuzweit-pruefen.js.
// Aufruf: node werkzeuge/himmelsbahn-zuzweit-pruefen.js [Ordner für Bildschirmfotos]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net'), vm = require('vm');
const { spawn } = require('child_process');
const WURZEL = process.env.WURZEL || path.join(__dirname, '..'), WEB = 'C:/Online-Spiele/SPIELE-LAUFMAPPE/verbinden/web';
const FOTOS = process.argv[2] ? path.resolve(process.argv[2]) : '';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const warte = ms => new Promise(r => setTimeout(r, ms));
let fehler = 0;
const ok = (bed, text) => { console.log((bed ? '  ok     ' : '  FEHLER ') + text); if (!bed) fehler++; };

// ---------- 2. Zwei Fenster ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'himmel-zz-')), web = path.join(tmp, 'web');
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
    if (altesSpiel === s && p.endsWith('himmelsbahn/index.html')) inhalt = inhalt.toString().replace(/zuzweit\.js\?v=[\d.]+/, 'zuzweit.js?v=202612282139');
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
    // Zum Nachstellen von Unterbrechungen: __stumm() macht alle jetzigen Leitungen taub, __zu() schließt sie
    await f.ruf('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const P=RTCPeerConnection,alle=[],k=new Set(),tot=new WeakSet(),s=RTCDataChannel.prototype.send;
      const c=P.prototype.createDataChannel;P.prototype.createDataChannel=function(...a){if(!alle.includes(this))alle.push(this);const d=c.apply(this,a);k.add(d);d.addEventListener('message',e=>{if(tot.has(d))e.stopImmediatePropagation()});return d};
      RTCDataChannel.prototype.send=function(m){if(!tot.has(this))s.call(this,m)};
      window.__stumm=()=>k.forEach(d=>tot.add(d));window.__zu=()=>alle.forEach(p=>p.close())})()` });
    await f.ruf('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await f.ruf('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: false });
    await f.ruf('Page.navigate', { url: 'https://spiele-ag.de/spiele/himmelsbahn/' + zusatz });
    await f.bis('document.readyState === "complete" && !!window.Himmelsbahn', 20000);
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
  taste(an, code = 38) { return this.ruf('Input.dispatchKeyEvent', { type: an ? 'keyDown' : 'keyUp', windowsVirtualKeyCode: code, key: { 38: 'ArrowUp' }[code] }); }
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
  for (const z of code) await b.tipp(`#zz-tasten [data-taste="${z}"]`);
  await b.foto('03-eingabe');
  await b.tipp('#zz-verbinden');
}

const H = 'Himmelsbahn';
const imRennen = f => f.bis(H + '.zz.phase() === "rennen" && ' + H + '.zz.zeit() > 0.3', 40000);
const phase = f => f.js(H + '.zz.phase()');
// Fährt von selbst: schaut voraus, lenkt zur Mitte. faul: langsamer
const fahrer = (f, tempo) => f.js(`(()=>{const S=Strecke,r=S.neuerRahmen();Himmelsbahn.pruefer((z,e)=>{if(z.fertig)return;const b=Himmelsbahn.bahn();S.rahmen(b,Math.min(b.laenge-3,z.s+6+z.tempo*0.35),r);const a=z.f,d=(z.P[0]-r.p[0])*r.r[0]+(z.P[1]-r.p[1])*r.r[1]+(z.P[2]-r.p[2])*r.r[2];const w=-d*0.16-z.psi*1.4;e.lenk=Math.max(-1,Math.min(1,w*1.6));e.gas=z.tempo<${tempo};e.bremse=z.tempo>${tempo}+7;})})()`);
const mitschreiben = f => f.js(`(()=>{const m=window.__m=[];const alt=Gegner.neu;Gegner.neu=(...a)=>{const g=alt(...a),s=g.schritt;g.schritt=(u,d)=>{const q=s(u,d),z=Himmelsbahn.stand();if(z&&!z.fertig)m.push([Date.now(),...z.P,...q.P,z.zeit,z.stuerze]);return q};return g}})()`);
const nullen = f => f.js('window.__m.length = 0');
function bei(m, t, k) { for (let i = 1; i < m.length; i++) if (m[i][0] >= t) { const q = (t - m[i - 1][0]) / Math.max(1, m[i][0] - m[i - 1][0]); return [0, 1, 2].map(n => m[i - 1][k + n] + (m[i][k + n] - m[i - 1][k + n]) * q); } return null; }
const leer = async f => { for (const type of ['rawKeyDown', 'keyUp']) await f.ruf('Input.dispatchKeyEvent', { type, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 }); };
const zurWahl2 = async (a, b) => { ok(await a.bisDa('wahl-zurueck') && await b.bisDa('zz-wagen-phantom'), 'beide zurück, weiter verbunden'); };

async function lauf() {
  const a = await Fenster.neu('Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu('Gerät 2', 844, 390, '?zuzweit');
  console.log('1. Verbinden');
  ok(await a.bisDa('zz-erstellen') && await b.bisDa('zz-erstellen'), 'Einstieg über "Spiele zu zweit"');
  await a.foto('01-start'); await b.foto('01-start-handy');
  ok(!vermittlung(a).length && !vermittlung(b).length, 'bis hierher kein Netzwerkzugriff');
  await b.tipp('#zz-eingeben'); for (const z of '9999') await b.tipp(`#zz-tasten [data-taste="${z}"]`); await b.tipp('#zz-verbinden');
  ok(await b.bis('/gibt es nicht/.test(document.querySelector("#zz-eingabe .zz-meldung").textContent)'), 'falscher Code: Hinweis, Eingabe bleibt offen');
  await b.tipp('#zz-eingabe-zurueck');
  await verbinden(a, b);
  ok(await a.bisDa('strecke-neon', 20000) && await b.bisDa('zz-wagen-brecher'), 'verbunden: Gerät 1 wählt die Strecke, Gerät 2 wartet');
  await a.foto('04-strecken'); await b.foto('04-warten');
  await b.tipp('#zz-wagen-brecher'); await mitschreiben(a); await mitschreiben(b);
  console.log('2. Ganze Fahrt');
  await a.tipp('[data-strecke=wolken]'); await a.bisDa('stufe-leicht'); await warte(200); await a.foto('05-wahl'); await a.tipp('[data-wagen=phantom]');
  await fahrer(a, 26); await fahrer(b, 17);
  await a.tipp('#stufe-leicht');
  ok(await a.bis('/^[123]$/.test(document.getElementById("ruf").textContent)', 20000), 'es wird vorgezählt'); await a.foto('06-zaehlen'); await b.foto('06-zaehlen-handy');
  ok(await imRennen(a) && await imRennen(b), 'beide fahren');
  for (let i = 1; i < 6; i++) { await warte(2300); await a.foto('07-fahrt-' + i); await b.foto('07-fahrt-handy-' + i); }
  ok(/gleichauf|vor dir|hinter dir/.test(await a.text('abstand')), 'Abstand: "' + await a.text('abstand') + '" / "' + await b.text('abstand') + '"');
  await a.bis('Himmelsbahn.zz.phase() === "ziel"', 90000); await a.bisDa('ergebnis-zurueck'); await a.foto('08-erster');
  ok(/Gewonnen/.test(await a.text('urteil')) && /fährt noch/.test(await a.text('best')) && !await a.da('nochmal'), 'Erster im Ziel: "' + await a.text('urteil') + ' ' + await a.text('best') + '"');
  await b.bis('Himmelsbahn.zz.phase() === "ziel"', 90000); await b.bisDa('nochmal'); await a.bisDa('nochmal'); await b.foto('09-zweiter'); await a.foto('09-erster');
  ok(/Zweiter/.test(await b.text('urteil')) && /Fahrzeug: [\d:]+,\d/.test(await a.text('best')) && /Fahrzeug: [\d:]+,\d/.test(await b.text('best')), 'Zweiter: "' + await b.text('urteil') + ' ' + await b.text('best') + '"');
  const [ma, mb] = [await a.js('__m'), await b.js('__m')], von = Math.max(ma[0][0], mb[0][0]) + 600, bis = Math.min(ma[ma.length - 1][0], mb[mb.length - 1][0]) - 200;
  const ab = []; for (let t = von; t < bis; t += 50) for (const [x, y] of [[ma, mb], [mb, ma]]) { const p = bei(x, t, 1), q = bei(y, t, 4); ab.push(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
  ab.sort((x, y) => x - y);
  ok(bis - von > 9000 && ab[Math.floor(ab.length * 0.9)] < 2 && ab[ab.length - 1] < 15, 'das andere Fahrzeug steht dort, wo es ist: Mitte ' + ab[ab.length >> 1].toFixed(2) + ' m, 90 % unter ' + ab[Math.floor(ab.length * 0.9)].toFixed(2) + ' m, höchstens ' + ab[ab.length - 1].toFixed(1) + ' m, Stürze ' + ma[ma.length - 1][8] + '/' + mb[mb.length - 1][8]);
  let rucke = 0; for (const m of [ma, mb]) for (let i = 1; i < m.length; i++) { const d = Math.hypot(m[i][4] - m[i - 1][4], m[i][5] - m[i - 1][5], m[i][6] - m[i - 1][6]), dt = Math.max(16, m[i][0] - m[i - 1][0]) / 1000; if (d / dt > 90) rucke++; }
  ok(rucke < 6, 'ruhige Bewegung (' + rucke + ' Sprünge in ' + (ma.length + mb.length) + ' Bildern)');
  console.log('3. Nochmal, Pause');
  await b.tipp('#nochmal'); await warte(200);
  ok(await a.bis('Himmelsbahn.zz.phase() !== "ziel"') && await imRennen(a) && await imRennen(b), '"Nochmal" auf Gerät 2 startet beide');
  const lage = f => f.js('[Himmelsbahn.stand().zeit, !document.getElementById("pause").hidden]'), beide = () => Promise.all([lage(a), lage(b)]);
  const stehen = async was => { await warte(400); const x = await beide(); await warte(900); const y = await beide(); ok(y[0][1] && y[1][1] && x[0][0] === y[0][0] && x[1][0] === y[1][0], was + ': beide stehen'); return y; };
  const fahren = async (was, vor) => { await warte(3400); const u = await Promise.all([a, b].map(f => f.js('[Date.now(), Himmelsbahn.stand().zeit]'))), l = await beide(), d = u[0][1] - vor[0][0], q = Math.abs((u[0][0] - u[1][0]) / 1000 - (u[0][1] - u[1][1])); ok(!l[0][1] && !l[1][1] && d > 0.6 && d < 2 && q < 0.1, was + ': beide fahren weiter, Zeiten ' + Math.round(q * 1000) + ' ms auseinander'); };
  await warte(600); await a.tipp('#pause-knopf'); let p = await stehen('Gerät 1 drückt Pause'); await a.foto('10-pause'); await b.foto('10-pause-handy');
  await b.tipp('#pause-weiter'); await fahren('Gerät 2 drückt Weiter', p);
  await leer(b); p = await stehen('Gerät 2 drückt die Leertaste'); await leer(a); await warte(900); await leer(b); p = await stehen('während 3, 2, 1 wieder angehalten'); await leer(a); await fahren('Gerät 1 drückt die Leertaste', p);
  await a.tipp('#pause-knopf'); await warte(300); await b.tipp('#pause-zurueck');
  ok(await b.bisDa('zz-wagen-phantom'), 'Gerät 2 geht aus der Pause zurück'); await a.tipp('#pause-weiter');
  ok(await a.bis('document.getElementById("pause").hidden', 6000) && !await a.da('abstand'), 'Gerät 1 fährt allein weiter');
  console.log('4. Zurück, neue Strecken');
  await a.tipp('#ende'); await zurWahl2(a, b);
  await a.tipp('#wahl-zurueck'); ok(await a.bisDa('strecke-neon'), 'Strecke, Fahrzeug, Zurück: jede Stufe einzeln'); await a.tipp(await a.js('!!document.getElementById("menue-knopf")') ? '#menue-knopf' : 'h1');
  ok(await a.bisDa('zz-weiter'), '„Ihr seid noch verbunden“'); await a.foto('11-verbunden');
  await a.tipp('#zz-weiter');
  // Schubsen auf dem geraden Stück am Start (in der Kurve danach landet der Geschubste wieder auf der Bahn): Einer fährt rechts an der Leitplanke, der andere lenkt nach einer Weile in ihn hinein
  const merker = f => f.js(`(()=>{window.__s=[];const alt=Fahrt.neu;Fahrt.neu=(...a)=>{const z=alt(...a),s=z.schubs;z.schubs=(...d)=>{const r=s(...d);if(r)__s.push([Date.now(),...d]);return r};return z};new MutationObserver(()=>{const t=document.getElementById("ruf").textContent;if(/Runter/.test(t))window.__runter=t}).observe(document.getElementById("ruf"),{childList:true,characterData:true,subtree:true})})()`);
  const spur = (f, vorher, nachher) => f.js(`(()=>{__s.length=0;window.__runter='';Himmelsbahn.pruefer((z,e)=>{const x=z.zeit>1.8&&!__s.length?${nachher}:__s.length&&${nachher}!==${vorher}?0:${vorher};e.gas=true;e.bremse=false;const w=Math.max(-1,Math.min(1,(x-z.x)*0.5-z.psi*3));e.lenk=w})})()`);
  await merker(a); await merker(b); await a.bisDa('strecke-wolken'); await b.tipp('#zz-wagen-phantom');
  for (const [wer, ziel, name] of [[a, b, 'Gerät 1'], [b, a, 'Gerät 2']]) {
    const s = wer === a ? 1 : -1;
    await a.bisDa('strecke-wolken'); await a.tipp('#strecke-wolken'); await a.bisDa('stufe-leicht'); await warte(200);
    await spur(wer, s * 1.2, s * 12); await spur(ziel, s * 4.7, s * 4.7);
    await a.tipp('#stufe-leicht'); await imRennen(a); await imRennen(b);
    const traf = await wer.bis('__s.length > 0', 9000); await wer.foto('16-schubs-' + (s > 0 ? 1 : 2)); await warte(350); await ziel.foto('17-geschubst-' + (s > 0 ? 1 : 2));
    const [sw, sz] = [await wer.js('__s'), await ziel.js('__s')];
    ok(traf && sw.length && sz.length && Math.abs(sw[0][0] - sz[0][0]) < 150, name + ' schubst: beide spüren es, ' + (sw.length && sz.length ? Math.abs(sw[0][0] - sz[0][0]) + ' ms auseinander, Wucht ' + sw[0][3].toFixed(1) : JSON.stringify([sw, sz])));
    ok(await ziel.bis('Himmelsbahn.stand().stuerze > 0', 3000) && await wer.js('Himmelsbahn.stand().stuerze') === 0, 'das andere Fahrzeug fällt über die Leitplanke, das eigene nicht');
    ok(await wer.bis('!!window.__runter', 2000), 'Meldung: "' + await wer.js('window.__runter') + '"');
    ok(await ziel.bis('Himmelsbahn.stand().modus === "bahn" && Himmelsbahn.stand().vs > 5', 5000), 'das geschubste Fahrzeug fährt weiter');
    await warte(1200); ok((await wer.js('__s.length')) < 6 && Math.abs((await wer.js('__s.length')) - (await ziel.js('__s.length'))) < 2, 'Stöße auf beiden Geräten gleich oft: ' + await wer.js('__s.length') + ' / ' + await ziel.js('__s.length'));
    await a.js('Himmelsbahn.pruefer(null)'); await b.js('Himmelsbahn.pruefer(null)');
    await a.tipp('#ende'); await b.tipp('#ende'); await zurWahl2(a, b); await a.tipp('#wahl-zurueck');
  }
  for (const n of ['neon', 'vulkan']) {
    await a.bisDa('strecke-' + n); await a.tipp('#strecke-' + n); await a.bisDa('stufe-mittel'); await warte(200); await a.tipp('#stufe-mittel');
    ok(await imRennen(a) && await imRennen(b), n + ', Mittel: beide fahren'); await warte(4000); await a.foto('12-' + n); await b.foto('12-' + n + '-handy');
    await b.js('Himmelsbahn.versetze(Himmelsbahn.bahn().loop.findIndex(x=>x)*Himmelsbahn.bahn().DS-12)'); await a.js('Himmelsbahn.versetze(Himmelsbahn.bahn().loop.findIndex(x=>x)*Himmelsbahn.bahn().DS-28)'); await warte(1300); await a.foto('13-' + n + '-looping');
    ok(!await a.js('Himmelsbahn.zahlen().calls > 900'), n + ': ' + JSON.stringify(await a.js('Himmelsbahn.zahlen()')));
    await a.tipp('#ende'); await b.tipp('#ende'); await zurWahl2(a, b); await a.tipp('#wahl-zurueck');
  }
  // Teile mit eigenem Boden: Beide fahren darüber und sehen das andere Fahrzeug in der richtigen Höhe
  for (const [n, art] of [['eis', 'rinnen'], ['tiefsee', 'wogen'], ['vulkan', 'platten'], ['weltraum', 'platten'], ['stahlwerk', 'scheiben']]) {
    await a.bisDa('strecke-' + n); await a.tipp('#strecke-' + n); await a.bisDa('stufe-leicht'); await warte(200); await a.tipp('#stufe-leicht'); await imRennen(a); await imRennen(b); await warte(1500);
    const lauf = (f, von) => f.js(`(()=>{window.__eigen=[];window.__er=[];const q0=Himmelsbahn.bahn().${art}[0],v=q0.von&&'${art}'!=='platten'?q0.von:q0.s-(q0.r||0),l=q0.bis&&'${art}'!=='platten'?q0.bis-q0.von:(q0.l||2*q0.r);window.__bis=v+l;Himmelsbahn.versetze(v-(q0.art==='fahrt'?82:20)-${von});Himmelsbahn.pruefer((z,e)=>{const b=z.bahn;let bx=0,bw=1e9;const h=z.f.breite/2-1.2;for(let i=-6;i<=6;i++){const x=i/6*h;let w=Math.abs(x-z.x)*.4;for(let t=.1;t<2;t+=.13)if([-5,0,5].every(d=>Fahrt.loch(b,z.s+z.vs*t+d,x,z.uhr+t,z)))w+=40;if(w<bw){bw=w;bx=x;}}e.gas=!z.fertig;e.bremse=false;e.lenk=Math.max(-1,Math.min(1,((bx-z.x-z.vx*.35)*.12-z.psi)*5));const ort=(P,f)=>P[1],r=z.fremd;if(z.s>v&&z.s<v+l&&z.modus==='bahn')__eigen.push([z.s,z.P[1]]);if(r&&r.modus==='bahn'&&r.s>v+3&&r.s<v+l-3)__er.push([r.s,r.P[1]]);})})()`);
    await lauf(b, 0); await lauf(a, 14); await warte(900); await a.foto('19-' + n); await b.foto('19-' + n + '-handy');
    ok(await a.bis('Himmelsbahn.stand().s > __bis + 10', 15000) && await b.bis('Himmelsbahn.stand().s > __bis + 10', 15000), n + ', ' + art + ': beide kommen hinüber, Stürze ' + await a.js('Himmelsbahn.stand().stuerze') + ' / ' + await b.js('Himmelsbahn.stand().stuerze'));
    for (const [sieht, faehrt, name] of [[a, b, 'Gerät 1'], [b, a, 'Gerät 2']]) {
      const er = await sieht.js('__er'), ei = await faehrt.js('__eigen'); let m = 0; er.forEach(([s, h]) => { const q2 = ei.reduce((p, q) => Math.abs(q[0] - s) < Math.abs(p[0] - s) ? q : p, [1e9, 0]); m = Math.max(m, Math.abs(q2[1] - h)); });
      ok(er.length > 2 && m < 1.2, name + ' sieht das andere Fahrzeug dort, Höhe höchstens ' + m.toFixed(2) + ' m anders (' + er.length + ' Bilder)');
    }
    await a.js('Himmelsbahn.pruefer(null)'); await b.js('Himmelsbahn.pruefer(null)'); await a.tipp('#ende'); await b.tipp('#ende'); await zurWahl2(a, b); await a.tipp('#wahl-zurueck');
  }
  { // Wippe und Zielwand: Beide sehen das andere Fahrzeug auf demselben Brett und beide kommen durchs Loch
    await a.bisDa('strecke-dschungel'); await a.tipp('#strecke-dschungel'); await a.bisDa('stufe-leicht'); await warte(200); await a.tipp('#stufe-leicht'); await imRennen(a); await imRennen(b); await warte(1500);
    const lauf = (f, von) => f.js(`(()=>{window.__eigen=[];window.__er=[];window.__ev=[];const w=Himmelsbahn.bahn().wippen[0];Himmelsbahn.versetze(w.s-${von});Himmelsbahn.pruefer((z,e)=>{const q=z.bahn.ziele.find(q=>q.s>z.s&&q.s<z.s+70),x=q?q.x+Fahrt.wandOrt(q,z.uhr+(z.modus==='luft'?0.1:(q.s-z.s)/30)):0;e.gas=!z.fertig;e.bremse=false;e.lenk=Math.max(-1,Math.min(1,((x-z.x-z.vx*.35)*.12-z.psi)*5));const r=z.fremd;if(z.s>w.s-5&&z.s<w.s+w.l+5)__eigen.push([z.s,z.h]);if(r&&r.modus==='bahn'&&r.s>w.s+3&&r.s<w.s+w.l-3)__er.push([r.s,r.h]);z.ereignisse.forEach(k=>__ev.push(k.n))})})()`);
    await lauf(b, 20); await lauf(a, 34); await warte(700); await a.foto('18-wippe'); await b.foto('18-wippe-handy');
    ok(await a.bis('Himmelsbahn.stand().s > Himmelsbahn.bahn().ziele[0].s + 45', 20000) && await b.bis('Himmelsbahn.stand().s > Himmelsbahn.bahn().ziele[0].s + 45', 20000), 'Dschungel: beide über die Wippe und durch das Loch');
    for (const [sieht, faehrt, name] of [[a, b, 'Gerät 1'], [b, a, 'Gerät 2']]) {
      const er = await sieht.js('__er'), ei = await faehrt.js('__eigen'); let m = 0; er.forEach(([s, h]) => { const n = ei.reduce((p, q) => Math.abs(q[0] - s) < Math.abs(p[0] - s) ? q : p, [1e9, 0]); m = Math.max(m, Math.abs(n[1] - h)); });
      ok(er.length > 5 && m < 1.5, name + ' sieht das andere Fahrzeug auf dem Brett, Höhe höchstens ' + m.toFixed(2) + ' m anders (' + er.length + ' Bilder)');
    }
    ok(await a.js('Himmelsbahn.stand().stuerze') + await b.js('Himmelsbahn.stand().stuerze') === 0, 'kein Sturz');
    await a.js('Himmelsbahn.pruefer(null)'); await b.js('Himmelsbahn.pruefer(null)'); await a.tipp('#ende'); await b.tipp('#ende'); await zurWahl2(a, b); await a.tipp('#wahl-zurueck');
  }
  console.log('5. Unterbrechungen');
  await fahrer(a, 26); await fahrer(b, 17);
  await warte(3000); await a.tipp('#strecke-wolken'); await a.bisDa('stufe-leicht'); await warte(200); await a.tipp('#stufe-leicht'); await imRennen(a); await imRennen(b);
  await b.js('__zu()');
  ok(await a.bis('/kurz weg/.test(document.getElementById("ruf").textContent)', 9000), 'Leitung weg: Hinweis'); 
  ok(await a.bis('/wieder da/.test(document.getElementById("ruf").textContent)', 30000), 'von selbst wieder verbunden');
  await warte(500); await b.ruf('Page.navigate', { url: 'about:blank' });
  ok(await a.bis('/beendet|Verbindung ist weg/.test(document.getElementById("ruf").textContent)', 12000), 'Gerät 2 verlässt die Seite: "' + await a.text('ruf') + '"'); await a.foto('14-allein');
  ok(await a.bis('Himmelsbahn.zz.phase() === "ziel"', 90000) && await a.bisDa('ergebnis-zurueck'), 'Gerät 1 fährt allein ins Ziel: ' + await a.text('urteil') + ', ' + await a.text('best')); await a.foto('15-allein-ziel');
  await a.tipp('#ergebnis-zurueck'); ok(await a.bisDa('zz-erstellen'), 'danach zurück zu "Zu zweit"');
  console.log('6. Alte Fassung, allein');
  const c = await Fenster.neu('Alt', 1180, 820, '?zuzweit', true); await verbinden(a, c);
  ok(await a.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)', 20000), 'Hinweis bei verschiedenen Fassungen');
  const d = await Fenster.neu('Allein', 1180, 820); await d.bisDa('strecke-wolken'); await d.tipp('#strecke-wolken'); await d.bisDa('stufe-leicht'); await warte(200); await fahrer(d, 24); await d.tipp('#stufe-leicht'); await warte(1500);
  const zd = await d.js('Himmelsbahn.stand().zeit'); ok(zd > 0.8 && !await d.da('abstand') && !vermittlung(d).length, 'allein: sofort los, kein Netzwerkzugriff');
  await leer(d); await warte(300); await leer(d); await warte(500); ok(await d.js('document.getElementById("pause").hidden'), 'allein: Pause ohne Vorzählen wie bisher');
  ok(await d.bis('!document.getElementById("ergebnis").hidden', 90000) && await d.da('nochmal') && /Bestzeit/.test(await d.text('best')), 'allein: Ergebnis wie bisher');
  const alle = [a, b, c, d];
  ok(!alle.flatMap(f => f.anfragen).some(u => !/^(data:|blob:|about:|https:\/\/(verbinden\.)?spiele-ag\.de\/)/.test(u)), 'keine fremden Adressen');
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
