// Prüft das Galopprennen zu zweit (spiele/pferdesport/renn-duell.js, renn-zuzweit.js): zuerst den Rechenteil in Node mit
// schlechtem Netz, dann das Spiel in zwei getrennten Edge-Fenstern (ohne Anzeige) über die echte Verbindung. Die Vermittlung
// läuft dabei auf diesem PC (php), spiele-ag.de und verbinden.spiele-ag.de werden abgefangen: Nichts geht ins Internet.
// Braucht C:\Online-Spiele\SPIELE-LAUFMAPPE\verbinden\web. Aufruf: node werkzeuge/pferderennen-zuzweit-pruefen.js [Ordner für Bildschirmfotos | lang]
// "lang" (etwa 4 Minuten) prüft nur, was geschieht, wenn ein Gerät für immer verschwindet.
// Mehrere Fensterpaare prüfen gleichzeitig verschiedene Abläufe, zusammen etwa zwei Minuten (ein Rennen dauert knapp anderthalb Minuten).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net');
const { spawn } = require('child_process');
const WURZEL = path.join(__dirname, '..'), P = path.join(WURZEL, 'spiele/pferdesport'), WEB = 'C:/Online-Spiele/SPIELE-LAUFMAPPE/verbinden/web';
const R = require(path.join(P, 'renn-logik.js')), Duell = require(path.join(P, 'renn-duell.js'));
const LANG = process.argv[2] === 'lang';
const FOTOS = !LANG && process.argv[2] ? path.resolve(process.argv[2]) : '';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const warte = ms => new Promise(r => setTimeout(r, ms));
let fehler = 0;
const ok = (bed, text) => { console.log((bed ? '  ok     ' : '  FEHLER ') + text); if (!bed) fehler++; };

// ---------- 1. Rechenteil ----------
// Ob nach dem eigenen Ziel noch gedrückt oder gelenkt wird, ist ohne Wirkung und darf verschieden sein.
const abdruck = st => JSON.stringify([st.t, st.stufe, st.pferde.map(p => Object.assign({}, p, { gas: 0, lenk: 0, eng: 0 }))]);
// Zwei Geräte in einem nachgestellten Netz. stoer: { ms, verlust }. Liefert beide Endstände.
// sprung: undefined = Galopprennen, sonst Hindernisrennen, und so oft wird eine Hürde vergessen (Anteil)
function duell(saat, stufe, stoer, wild, wegBei, sprung) {
  const z = R.zufall(saat * 31 + 7), g = [0, 1].map(i => ({ d: Duell.neu(stufe, saat, i, sprung !== undefined), nr: -1, post: [], versatz: (z() - 0.5) * 30, naechste: 0, an: false, groesst: 0, letzte: 0, bild: 0 }));
  let t = 0, streit = 0;
  while (t < 130000 && !(g[0].d.entschieden() && g[1].d.entschieden())) {
    t += 1000 / 120;
    if (wegBei && t > wegBei) { g[0].d.allein(); }
    g.forEach((q, i) => {
      if (wegBei && i === 1 && t > wegBei) return;
      if ((q.bild += 1000 / 120) < (i ? 1000 / 60 : 1000 / 45)) return;           // verschieden schnelle Bilder
      const dt = q.bild / 1000; q.bild = 0;
      q.post = q.post.filter(([an, p]) => { if (an > t) return true; if (!q.d.empfangen(JSON.parse(p))) streit++; return false; });
      q.d.vor(Math.floor(Math.max(0, t + q.versatz) / 1000 * 60 + 1e-6), dt);
      let sofort = false;
      if (z() < wild) { q.an = !q.an; q.d.eingabe(q.an ? 1 : 0); sofort = true; }
      if (z() < wild) { q.d.eingabe([2, 3, 5][Math.floor(z() * 3)]); sofort = true; }
      const p = q.d.schau().pferde[i], h = sprung === undefined ? null : R.naechste(q.d.schau(), p);
      if (h && h.nr !== q.nr && h.rest < (h.nr % 3 - 1) * 2) { q.nr = h.nr; if (z() >= sprung) { q.d.eingabe(Duell.SPRUNG); sofort = true; } }
      if (p.halt > 0) q.nr = -1;
      q.groesst = Math.max(q.groesst, ...q.d.versatz.map(v => Math.abs(v.x)));
      if (sofort || t >= q.naechste) { q.naechste = t + 45; if (z() >= stoer.verlust) g[1 - i].post.push([t + 3 + z() * stoer.ms, JSON.stringify(q.d.paket())]); }
    });
    if (wegBei && g[0].d.entschieden()) break;
  }
  return { a: g[0].d.endstand(), b: g[1].d.endstand(), groesst: Math.max(g[0].groesst, g[1].groesst), spruenge: g[0].d.spruenge() + g[1].d.spruenge(), streit, t };
}
function rechenteil() {
  console.log('1. Rechenteil');
  for (const [name, stoer] of [['gutes WLAN (bis 20 ms)', { ms: 20, verlust: 0.01 }], ['schlechtes WLAN (bis 120 ms, 20 % Verlust)', { ms: 120, verlust: 0.2 }]]) {
    let gleich = 0, n = 0, groesst = 0, spruenge = 0, streit = 0, platz = new Set();
    for (const stufe of Object.keys(R.STUFEN)) for (let saat = 1; saat <= 40; saat++) {
      const e = duell(saat, stufe, stoer, 0.02); n++;
      if (abdruck(e.a) === abdruck(e.b) && e.a.pferde.every(p => p.zeit !== null)) gleich++;
      groesst = Math.max(groesst, e.groesst); spruenge += e.spruenge; streit += e.streit; platz.add(R.platz(e.a) + '/' + R.platz(e.b));
    }
    ok(gleich === n && !streit && platz.size > 5, name + ': ' + gleich + ' von ' + n + ' Rennen enden auf beiden Geräten bis zur letzten Stelle gleich; größter Ausgleich im Bild ' + groesst.toFixed(2) + ' m, ' + (spruenge / n).toFixed(2) + ' über 0,5 m je Rennen');
  }
  for (const [name, stoer] of [['gutes WLAN', { ms: 20, verlust: 0.01 }], ['schlechtes WLAN', { ms: 120, verlust: 0.2 }]]) {
    let gleich = 0, n = 0, raus = 0, ziel = 0, streit = 0;
    for (const stufe of Object.keys(R.HUERDEN)) for (let saat = 1; saat <= 40; saat++) {
      const e = duell(saat, stufe, stoer, 0.01, 0, 0.06); n++; streit += e.streit;
      if (abdruck(e.a) === abdruck(e.b) && e.a.huerden.length && e.a.pferde.every(p => p.zeit !== null || p.raus)) gleich++;
      e.a.pferde.slice(0, 2).forEach(p => { if (p.raus) raus++; else if (p.zeit !== null) ziel++; });
    }
    ok(gleich === n && !streit && raus > 20 && ziel > 80, 'Hindernisrennen, ' + name + ': ' + gleich + ' von ' + n + ' enden auf beiden Geräten gleich (' + ziel + ' Reiterinnen im Ziel, ' + raus + ' ausgeschieden)');
  }
  const hw = duell(3, 'schwer', { ms: 20, verlust: 0 }, 0, 20000, 0);
  ok(hw.a.pferde.every(p => p.zeit !== null), 'Hindernisrennen, ein Gerät fällt aus: sein Pferd springt von selbst weiter bis ins Ziel');
  const st = R.neu('mittel', 5, 2, 1);
  ok(st.pferde.length === 6 && st.pferde.filter(p => p.mensch).length === 2 && st.pferde.every((p, i) => st.pferde.every((q, j) => i === j || Math.abs(p.q - q.q) > R.WERTE.platz)) && st.ich === 1, 'sechs Pferde nebeneinander am Start, zwei davon reiten Menschen');
  let durch = 0, eng = 99;
  for (let saat = 1; saat <= 100; saat++) {
    const s = R.neu('leicht', saat, 2, 0), z = R.zufall(saat);
    while (!s.ende) {
      for (const nr of [0, 1]) { if (z() < 0.02) R.gas(s, z() < 0.6, nr); if (z() < 0.02) R.lenken(s, Math.floor(z() * 3) - 1, nr); }
      const vor = s.pferde.map(p => p.x); R.schritt(s);
      s.pferde.forEach((p, i) => s.pferde.forEach((q, j) => { if (i < j && Math.abs(p.q - q.q) < R.WERTE.platz - 1e-6) { eng = Math.min(eng, Math.abs(p.x - q.x)); if ((vor[i] - vor[j]) * (p.x - q.x) < 0) durch++; } }));
    }
  }
  ok(!durch && eng >= R.WERTE.mindest - 0.001, 'kein Pferd läuft in ein anderes, auch nicht in das der zweiten Reiterin (' + eng.toFixed(2) + ' m)');
  // gerecht: dieselbe Reitweise bringt beiden Plätzen im Mittel gleich viel
  let vorn = [0, 0];
  for (let saat = 1; saat <= 400; saat++) { const s = R.neu('mittel', saat, 2, 0); while (!s.ende) { for (const p of s.pferde.slice(0, 2)) R.gas(s, s.strecke.laenge - p.x < s.strecke.spurtAb || (p.gas ? p.kraft > 0.55 : p.kraft > 0.8), p.nr); R.schritt(s); } if (s.pferde[0].zeit !== s.pferde[1].zeit) vorn[s.pferde[0].zeit < s.pferde[1].zeit ? 0 : 1]++; }
  ok(Math.abs(vorn[0] - vorn[1]) < 80, 'beide Startplätze sind gleich gut (' + vorn.join(' : ') + ' bei gleicher Reitweise, sonst gleichauf)');
  const w = duell(3, 'leicht', { ms: 20, verlust: 0 }, 0.02, 20000);
  ok(w.a.pferde.every(p => p.zeit !== null), 'ein Gerät fällt aus: das Rennen geht zu Ende, das andere Pferd läuft allein ins Ziel');
  const d = Duell.neu('leicht', 1, 0); d.vor(100, 0.1);
  const schlecht = [null, {}, { t: 5, n: 1, e: [], q: 0 }, { t: 5, n: 0, e: [[9, 1]], q: 0 }, { t: 5, n: 0, e: [[3, 6]], q: 0 }, { t: 1e9, n: 0, e: [], q: 0 }, { t: 5, n: 0, e: [[4, 1], [2, 0]], q: 0 }, { t: 5, n: 0, e: [], q: 3 }, { t: 5, n: 0, e: 'x', q: 0 }];
  ok(schlecht.every(p => !d.empfangen(p)) && d.empfangen({ t: 50, n: 0, e: [[20, 1]], q: 0 }) && d.empfangen({ t: 50, n: 0, e: [[20, 1]], q: 0 }), 'kaputte Nachrichten zählen nicht, doppelte schaden nicht');
  const u = Duell.uhr(); u.probe(100, 5130, 160); u.probe(200, 5210, 210); u.probe(300, 5390, 400);
  ok(Math.abs(u.versatz - 5005) < 1e-9, 'gemeinsame Uhr nimmt die schnellste Antwort');
  const glatt = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
  ok(glatt(path.join(P, 'verbindung.js')) === glatt(path.join(WURZEL, 'spiele/rennen/verbindung.js')), 'verbindung.js ist dieselbe wie im Rennen');
  ok(!/Math\.(sin|cos|tan|pow|exp|log|sqrt|hypot|random)|\*\*/.test(glatt(path.join(P, 'renn-logik.js')).replace(/\/\/.*/g, '')), 'die Regeln benutzen nur Rechenarten, die überall gleich ausgehen');
}

// ---------- 2. Zwei Fenster ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reiten-zz-')), web = path.join(tmp, 'web');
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
    if (altesSpiel === s && p.endsWith('pferdesport/index.html')) inhalt = inhalt.toString().replace(/renn-zuzweit\.js\?v=[\d.]+/, 'renn-zuzweit.js?v=202612282139');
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
    await f.ruf('Page.navigate', { url: 'https://spiele-ag.de/spiele/pferdesport/' + zusatz });
    await f.bis('document.readyState === "complete" && !!window.RennTest', 20000);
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
  // Tasten der Ansicht von oben (39 Schneller, 38 und 40 Bahn); aus dem Sattel heißen sie hoch, links und rechts
  taste(an, code = 39) { code = { 39: 38, 38: 37, 40: 39 }[code] || code; return this.ruf('Input.dispatchKeyEvent', { type: an ? 'keyDown' : 'keyUp', windowsVirtualKeyCode: code, key: { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight' }[code], code: { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight' }[code] }); }
  async leer() { for (const type of ['rawKeyDown', 'keyUp']) await this.ruf('Input.dispatchKeyEvent', { type, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 }); }
  text(id) { return this.js(`document.getElementById("${id}").textContent`); }
  da(id) { return this.js(`(()=>{const e=document.getElementById("${id}"),r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===e||e.contains(t))})()`); }
  bisDa(id, ms = 15000) { return this.bis(`(()=>{const e=document.getElementById("${id}"),r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===e||e.contains(t))})()`, ms); }
  async foto(name) { if (!FOTOS) return; const r = await this.ruf('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(FOTOS, name + '.jpg'), Buffer.from(r.data, 'base64')); }
  zu() { return cdp('Target.disposeBrowserContext', { browserContextId: this.kontext }); }
}
const vermittlung = f => f.anfragen.filter(u => u.startsWith('https://verbinden.'));
const T = 'RennTest.';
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
const imRennen = f => f.bis(T + 'phase() === "lauf" && !!RennTest.duell()', 25000);
// Je Bild mitschreiben: Zeit, Rechenschritt, eigene und fremde Stelle, Ausgleich
const mitschreiben = f => f.js(`(()=>{const m=window.__m=[];(function n(){const d=RennTest.duell();if(d&&RennTest.phase()==='lauf'){const s=d.schau(),i=s.ich;m.push([performance.timeOrigin+performance.now(),d.tick(),s.pferde[i].x,s.pferde[1-i].x+d.versatz[1-i].x,s.pferde[1-i].q])}requestAnimationFrame(n)})()})()`);
function bei(m, t, k) { for (let i = 1; i < m.length; i++) if (m[i][0] >= t) { const q = (t - m[i - 1][0]) / (m[i][0] - m[i - 1][0]); return m[i - 1][k] + (m[i][k] - m[i - 1][k]) * q; } return null; }
const liste = f => f.js('[...document.querySelectorAll("#re-liste li")].map(l=>[...l.children].map(e=>e.textContent||e.style.background).join("|").replace(/ \\((du|anderes Gerät)\\)/,"")).join("\\n")');
const kachel = (art, id) => `.kachelwahl[data-art="${art}"][data-id="${id}"]`;

const verbundenes = async (name) => {
  const a = await Fenster.neu(name + ', Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu(name + ', Gerät 2', 844, 390, '?zuzweit');
  await verbinden(a, b);
  await a.bis('/Verbunden/.test(document.getElementById("renn-rekord").textContent) && document.querySelectorAll(".kachelwahl:disabled").length === 2', 20000);
  await a.tipp('#renn-start-knopf');
  ok(await imRennen(a) && await imRennen(b), name + ': beide reiten');
  return [a, b];
};
async function ganzesRennen() {
  const a = await Fenster.neu('Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu('Gerät 2', 844, 390, '?zuzweit');
  console.log('2. Verbinden');
  ok(await a.da('zz-erstellen') && await b.da('zz-erstellen'), 'Einstieg über die Seite "Zu zweit"');
  await a.foto('01-start'); await b.foto('01-start-handy');
  ok(!vermittlung(a).length && !vermittlung(b).length, 'bis hierher kein Netzwerkzugriff');
  await b.tipp('#zz-eingeben');
  for (const z of '9999') await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.tipp('#zz-verbinden');
  ok(await b.bis('/gibt es nicht/.test(document.querySelector("#zz-eingabe .zz-meldung").textContent)'), 'falscher Code: Hinweis, Eingabe bleibt offen');
  await b.tipp('#zz-eingabe-zurueck');
  await verbinden(a, b);
  ok(await a.bis('/Verbunden/.test(document.getElementById("renn-rekord").textContent)', 20000) && await b.bis('/Verbunden/.test(document.getElementById("renn-rekord").textContent)', 20000), 'verbunden, beide wählen Pferd und Trikot');
  ok(await a.bis('document.querySelectorAll(".kachelwahl:disabled").length===2') && await b.bis('document.querySelectorAll(".kachelwahl:disabled").length===2') && await a.js('document.querySelector(".kachelwahl.pferd.gewaehlt").dataset.id') !== await b.js('document.querySelector(".kachelwahl.pferd.gewaehlt").dataset.id'), 'gleiche Vorauswahl: Gerät 2 weicht aus, was das andere hat ist gesperrt');
  await a.tipp(kachel('stufe', 'mittel')); await b.tipp(kachel('pferd', 'schimmel')); await b.tipp(kachel('trikot', 'orange'));
  ok(await b.bis('document.getElementById("renn-duo-stufe").textContent==="Stufe: Mittel"') && await a.bis(`document.querySelector('${kachel('pferd', 'schimmel')}').disabled`) && !await b.da('renn-start-knopf'), 'Stufe und Start nur auf Gerät 1, Gerät 2 sieht die Stufe');
  await warte(500); await a.foto('04-wahl'); await b.foto('04-wahl-handy');

  console.log('3. Ganzes Rennen');
  await a.tipp('#renn-start-knopf');
  ok(await a.bis(T + 'phase()==="zaehlen"', 25000) && await b.bis(T + 'phase()==="zaehlen"', 5000), 'beide zählen');
  await a.taste(true);                                                        // schon beim Zählen drücken
  ok(await imRennen(a) && await imRennen(b), 'beide reiten');
  await mitschreiben(a); await mitschreiben(b);
  ok(await a.js(T + 'zustand().pferde.length') === 6 && await a.js(T + 'zustand().pferde.filter(p=>p.mensch).length') === 2, 'sechs Pferde: ihr zwei und vier Computerpferde');
  ok(await a.js('JSON.stringify(RennTest.paare().map(p=>p.pferd.id+p.trikot.id))') === await b.js('JSON.stringify(RennTest.paare().map(p=>p.pferd.id+p.trikot.id))') && await b.js(T + 'paare()[1].pferd.id+RennTest.paare()[1].trikot.id') === 'schimmelorange', 'gleiches Aussehen aller Pferde auf beiden Geräten');
  await warte(4000); await a.foto('05-rennen-1'); await b.foto('05-rennen-2');
  let gewechselt = 0;
  for (let i = 0; i < 9; i++) {
    const f = i % 2 ? a : b;
    if (i === 3) await a.taste(false);
    if (i === 4) await b.taste(true);
    if (i === 6) await a.taste(true);
    if (i === 7) await b.taste(false);
    const vor = await f.js(T + 'zustand().pferde[RennTest.zustand().ich].q');
    await f.taste(true, i % 4 < 2 ? 40 : 38); await warte(900); await f.taste(false, i % 4 < 2 ? 40 : 38);
    await warte(600);
    if (Math.abs(await f.js(T + 'zustand().pferde[RennTest.zustand().ich].q') - vor) > 0.4) gewechselt++;
  }
  ok(gewechselt > 2, gewechselt + ' von 9 Mal zur Seite gelenkt (sonst war kein Platz)');
  await a.foto('06-rennen-1'); await b.foto('06-rennen-2');
  await b.taste(true);
  console.log('4. Pause');
  await b.tipp('#pause-knopf'); await warte(500);
  ok(await a.da('pause-weiter') && await b.da('pause-weiter') && /andere Gerät hat angehalten/.test(await a.text('pause-zeile')), 'Pausenbild auf beiden Geräten'); await a.foto('09-pause-1'); await b.foto('09-pause-2');
  const steht = [await a.js(T + 'duell().tick()'), await b.js(T + 'duell().tick()')]; await warte(1500);
  ok(await a.js(T + 'duo.pausiert()') && await a.js(T + 'duell().tick()') === steht[0] && await b.js(T + 'duell().tick()') === steht[1] && Math.abs(steht[0] - steht[1]) < 15, 'Gerät 2 hält an: beide stehen (' + Math.abs(steht[0] - steht[1]) + ' Schritte auseinander)');
  await b.leer();
  ok(await a.bis('document.getElementById("meldung").textContent==="3"', 2000) && await b.bis('/^[32]$/.test(document.getElementById("meldung").textContent)', 1000) && !await a.da('pause-weiter') && !await b.da('pause-weiter'), 'Leertaste auf Gerät 2: auf beiden 3, 2, 1');
  await a.foto('10-zaehlt'); await a.leer(); await warte(400);                    // mitten im Zählen noch einmal Pause
  ok(await a.da('pause-weiter') && await b.da('pause-weiter'), 'auch beim Zählen hält Pause beide an');
  await a.tipp('#pause-weiter'); await warte(3600);
  ok(await a.js(T + 'duell().tick()') > steht[0] && await b.js(T + 'duell().tick()') > steht[1] && Math.abs(await a.js(T + 'duell().tick()') - await b.js(T + 'duell().tick()')) < 20, 'weiter: beide laufen gemeinsam weiter');
  await a.taste(true); await b.taste(true);
  ok(await a.bis('!document.getElementById("renn-ergebnis").hidden', 100000) && await b.bis('!document.getElementById("renn-ergebnis").hidden', 5000), 'beide sehen das Ergebnis'); await a.taste(false); await b.taste(false);
  await warte(400);
  const [ma, mb] = [await a.js('__m'), await b.js('__m')], von = Math.max(ma[0][0], mb[0][0]) + 200, bis = Math.min(ma[ma.length - 1][0], mb[mb.length - 1][0]) - 100;
  let schritte = 0, lage = 0;
  for (let t = von; t < bis; t += 50) { schritte = Math.max(schritte, Math.abs(bei(ma, t, 1) - bei(mb, t, 1))); lage = Math.max(lage, Math.abs(bei(ma, t, 3) - bei(mb, t, 2)), Math.abs(bei(mb, t, 3) - bei(ma, t, 2))); }
  ok(bis - von > 20000 && schritte < 8, 'gleicher Start: höchstens ' + Math.round(schritte * 1000 / 60) + ' ms auseinander');
  ok(lage < 2, 'das andere Pferd steht dort, wo es wirklich ist (höchstens ' + lage.toFixed(1) + ' m daneben)');
  const l = [await liste(a), await liste(b)];
  ok(l[0] === l[1] && l[0].split('\n').length === 6, 'Rangliste auf beiden Geräten gleich:\n           ' + l[0].replace(/rgb\([^|]*\|/g, '').split('\n').join('\n           '));
  const t = [await a.text('re-rekord'), await b.text('re-rekord')];
  ok(t.some(x => /Du warst schneller/.test(x)) && t.some(x => /andere Gerät war schneller/.test(x)), 'wer schneller war, steht dabei');
  ok(await a.js('Object.keys(localStorage).every(k=>!/rekord/.test(k))') && await b.js('Object.keys(localStorage).every(k=>!/rekord/.test(k))'), 'zählt nicht als Rekord');
  await a.foto('07-ergebnis-1'); await b.foto('07-ergebnis-2');

  console.log('5. Nochmal');
  ok(await b.bisDa('renn-nochmal'), '"Nochmal" ist da');
  await b.tipp('#renn-nochmal');
  ok(await imRennen(a) && await imRennen(b), '"Nochmal" auf Gerät 2 startet beide');
}
// Verbunden bleiben: "Zurück" in jeder Reihenfolge, Schlaf und tote Leitungen mitten im Rennen
const steht = async f => { const t = await f.js(T + 'duell().tick()'); await warte(700); return await f.js(T + 'duell().tick()') === t && f.da('pause-weiter'); };
async function halten() {
  const [a, b] = await verbundenes('Halten');
  await a.tipp('#renn-ende'); await b.tipp('#renn-ende');
  ok(await a.bisDa('renn-start-knopf') && await b.bisDa('renn-menue'), 'Halten: beide zurück zur Wahl');
  await a.tipp('#renn-menue'); await b.tipp('#renn-menue');
  ok(await a.da('zz-weiter') && await b.da('zz-weiter'), 'Halten: noch einmal "Zurück": "Ihr seid noch verbunden"'); await a.foto('11-noch-verbunden-1'); await b.foto('11-noch-verbunden-2');
  await a.tipp('#zz-weiter'); await a.tipp(kachel('stufe', 'mittel')); await warte(300);
  ok(await b.da('zz-weiter'), 'Halten: das Bild bleibt offen, wenn das andere Gerät etwas wählt');
  await a.tipp('#renn-start-knopf');
  ok(await imRennen(a) && await imRennen(b), 'Halten: Gerät 1 startet ohne neuen Code, Gerät 2 reitet aus diesem Bild heraus mit');
  await b.ruf('Debugger.enable'); b.ruf('Debugger.pause'); await warte(8000);
  ok(await steht(a) && /kurz weg/.test(await a.text('pause-zeile')), 'Halten: Gerät 2 schläft, Gerät 1 wartet in der Pause'); await a.foto('12-kurz-weg');
  await a.tipp('#pause-weiter'); await warte(300); ok(await steht(a), 'Halten: "Weiter" wirkt erst, wenn das andere Gerät wieder da ist');
  await b.ruf('Debugger.resume'); await b.ruf('Debugger.disable');
  ok(await a.bis('/wieder da/.test(document.getElementById("pause-zeile").textContent)', 8000) && await b.bisDa('pause-weiter', 5000), 'Halten: aufgewacht, wieder da');
  const weiter = async (f, text) => { await f.tipp('#pause-weiter'); await warte(3800); const t = await Promise.all([a, b].map(q => q.js(T + 'duell().tick()'))); ok(!await a.da('pause-weiter') && !await b.da('pause-weiter') && Math.abs(t[0] - t[1]) < 20, text + ' (' + Math.abs(t[0] - t[1]) + ' Schritte auseinander)'); };
  await weiter(b, 'Halten: danach laufen beide gemeinsam weiter');
  for (const [name, tot] of [['taub', '__stumm()'], ['geschlossen', '__zu()']]) {
    const vorher = Date.now();
    if (name === 'taub') { await b.js(tot); await a.js(tot); } else await b.js(tot);
    ok(await a.bis('/kurz weg/.test(document.getElementById("pause-zeile").textContent)', 9000) && await b.bis('/kurz weg/.test(document.getElementById("pause-zeile").textContent)', 9000), 'Halten: Leitung ' + name + ': beide warten');
    ok(await a.bis('/wieder da/.test(document.getElementById("pause-zeile").textContent)', 30000) && await b.bis('/wieder da/.test(document.getElementById("pause-zeile").textContent)', 5000), 'Halten: von selbst neu verbunden nach ' + ((Date.now() - vorher) / 1000).toFixed(1) + ' s');
    await weiter(a, 'Halten: es geht gemeinsam weiter');
  }
  await a.taste(true); await b.taste(true);
  ok(await a.bis('!document.getElementById("renn-ergebnis").hidden', 110000) && await b.bis('!document.getElementById("renn-ergebnis").hidden', 5000) && await liste(a) === await liste(b), 'Halten: nach allen Unterbrechungen dieselbe Rangliste'); await a.taste(false); await b.taste(false);
  await b.js('__zu()');
  ok(await a.bis('/kurz weg/.test(document.getElementById("re-warten").textContent)', 9000) && !await a.da('renn-nochmal') && await a.bis('!document.getElementById("re-warten").textContent', 30000) && await a.bisDa('renn-nochmal'), 'Halten: Unterbrechung beim Ergebnis, "Nochmal" erst danach');
}
async function lang() {
  const [a, b] = await verbundenes('Lang');
  await b.js('__stumm()'); await b.zu(); const u = Date.now();                   // erst taub, sonst meldet sich das Fenster beim Schließen ab
  ok(await a.bis('/kurz weg/.test(document.getElementById("pause-zeile").textContent)', 9000), 'Lang: Gerät 1 wartet in der Pause');
  ok(await a.bis('/Verbindung ist weg/.test(document.getElementById("pause-zeile").textContent)', 185000), 'Lang: endgültig weg nach ' + Math.round((Date.now() - u) / 1000) + ' s'); 
  await a.tipp('#pause-weiter'); await a.taste(true);
  ok(await a.bis('!document.getElementById("renn-ergebnis").hidden', 110000) && !await a.da('renn-nochmal'), 'Lang: mit "Weiter" allein ins Ziel');
}
async function aussteigen() {
  const [a, b] = await verbundenes('Aussteigen');
  await b.tipp('#renn-ende');
  ok(await b.bis('/reitet noch/.test(document.getElementById("renn-rekord").textContent)') && await b.da('renn-menue'), 'Gerät 2 steigt aus: eine Stufe zurück, weiter verbunden');
  ok(await a.bis('/aufgehört/.test(document.getElementById("hinweis").textContent)') && await a.js(T + 'phase()') === 'lauf', 'Hinweis, Gerät 1 reitet weiter');
  await a.leer(); ok(await steht(a), 'Pause auch, wenn das andere Gerät aufgehört hat'); await a.leer(); await warte(2600);
  await a.taste(true);
  ok(await a.bis('!document.getElementById("renn-ergebnis").hidden', 110000) && (await liste(a)).split('\n').length === 6, 'Gerät 1 kommt allein ins Ziel'); await a.taste(false);
  ok(await b.bis('/Gerät wählt/.test(document.getElementById("renn-rekord").textContent)'), 'Gerät 2 wartet wieder auf den Start');
  await a.tipp('#renn-zurueck');
  ok(await a.bisDa('renn-start-knopf') && await a.js(T + 'duo.verbunden()'), 'Gerät 1 zurück zur Wahl, weiter verbunden');
}
async function abbruch() {
  const [a, b] = await verbundenes('Abbruch');
  await warte(1500); await a.ruf('Page.navigate', { url: 'about:blank' });
  ok(await b.bis('/Verbindung beendet/.test(document.getElementById("hinweis").textContent)', 12000) && await b.js(T + 'phase()') === 'lauf', 'Gerät 1 verlässt die Seite: Hinweis, das Rennen läuft weiter');
  await b.taste(true);
  ok(await b.bis('!document.getElementById("renn-ergebnis").hidden', 110000) && !await b.da('renn-nochmal') && /Verbindung ist weg/.test(await b.text('re-warten')), 'allein ins Ziel, Ergebnis ohne "Nochmal"'); await b.taste(false);
  await b.foto('08-allein-im-ziel');
  await b.tipp('#renn-zurueck');
  ok(await b.bisDa('zz-erstellen'), 'danach zurück zu "Zu zweit reiten"');
}
// Hindernisrennen: Gerät 1 wählt es aus, beide springen; Gerät 2 vergisst eine Hürde, scheidet aus und schaut zu
const springer = (f, bis) => f.js(`window.__s=${bis};window.__n=-1;if(!window.__j){window.__j=1;(function n(){const s=RennTest.zustand();
  if(s&&RennTest.phase()==='zaehlen')window.__n=-1;
  if(s&&RennTest.phase()==='lauf'){const h=Renn.naechste(s,s.pferde[s.ich]);if(h&&h.rest<.5&&h.nr!==__n&&h.nr<__s){__n=h.nr;dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter'}))}}
  requestAnimationFrame(n)})()}`);
async function hindernis() {
  const a = await Fenster.neu('Hindernis, Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu('Hindernis, Gerät 2', 667, 375, '?zuzweit');
  await verbinden(a, b);
  await a.bis('/Verbunden/.test(document.getElementById("renn-rekord").textContent) && document.querySelectorAll(".kachelwahl:disabled").length === 2', 20000);
  ok(await a.da('renn-arten') && !await b.da('renn-arten'), 'Hindernis: das Rennen wählt Gerät 1');
  await a.tipp(kachel('rennen', 'hindernis')); await a.tipp(kachel('stufe', 'mittel'));
  ok(await b.bis('document.getElementById("renn-titel").textContent==="Hindernisrennen"&&document.getElementById("renn-duo-stufe").textContent==="Stufe: Mittel"') && await a.js(`document.querySelector('${kachel('ort', 'seite')}').hidden`) && await b.js(`document.querySelector('${kachel('ort', 'seite')}').hidden`), 'Hindernis: Gerät 2 sieht Hindernisrennen und Stufe, "Von oben" fehlt');
  await b.tipp(kachel('ort', 'winter')); await warte(500); await a.foto('20-hindernis-wahl-1'); await b.foto('20-hindernis-wahl-2');
  if (FOTOS) for (const [w, h] of [[667, 375], [1180, 820]]) { await a.ruf('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await warte(400); await a.foto('23-wahl-' + w); }
  ok(await a.js('(()=>{const z=document.getElementById("renn-menue").getBoundingClientRect();return [...document.querySelectorAll("#renn-arten button")].every(b=>{const r=b.getBoundingClientRect();return r.width>90&&r.height>=48&&(r.top>=z.bottom||r.left>=z.right)&&b.firstChild.scrollWidth<=b.firstChild.clientWidth+1})})()'), 'Hindernis: die Knöpfe für das Rennen sind frei und lesbar');
  await springer(a, 99); await springer(b, 3);
  await a.tipp('#renn-start-knopf');
  ok(await a.bis(T + 'phase()==="zaehlen"', 25000) && await a.bis('/scheidet aus/.test(document.getElementById("hinweis").textContent)', 3000), 'Hindernis: die Regel steht beim Zählen da');
  ok(await imRennen(a) && await imRennen(b) && await a.js(T + 'zustand().huerden.join()') === await b.js(T + 'zustand().huerden.join()') && await a.js(T + 'zustand().richtung') === await b.js(T + 'zustand().richtung') && await b.da('renn-sprung'), 'Hindernis: gleiche Hürden und Bögen, Sprungknopf ist da');
  await warte(9000); await b.leer(); await warte(500);
  ok(await steht(a) && await steht(b), 'Hindernis: Pause hält beide an'); await a.leer(); await warte(2600);
  ok(await b.bis('document.getElementById("meldung").textContent==="Ausgeschieden!"', 40000) && await b.js('document.getElementById("renn-sprung").hidden'), 'Hindernis: Gerät 2 springt nicht und scheidet aus');
  ok(await a.bis('/andere Gerät ist ausgeschieden/.test(document.getElementById("hinweis").textContent)', 3000) && await a.js(T + 'phase()') === 'lauf', 'Hindernis: Gerät 1 erfährt es und reitet weiter');
  ok(await b.bis('RennTest.lage().zuschau===true&&/schaust/.test(document.getElementById("hinweis").textContent)', 6000) && !await b.da('kraft'), 'Hindernis: Gerät 2 schaut dem anderen Pferd zu');
  await warte(3000); await a.foto('21-hindernis-1'); await b.foto('21-hindernis-2');
  ok(await a.bis('!document.getElementById("renn-ergebnis").hidden', 110000) && await b.bis('!document.getElementById("renn-ergebnis").hidden', 5000), 'Hindernis: beide sehen das Ergebnis');
  await warte(600); await a.foto('22-hindernis-1'); await b.foto('22-hindernis-2');
  const l = [await liste(a), await liste(b)];
  ok(l[0] === l[1] && /–\|.*raus$/m.test(l[0]) && await a.text('re-rekord') === 'Das andere Gerät ist ausgeschieden.' && await b.text('re-titel') === 'Ausgeschieden' && /ins Ziel geschafft/.test(await b.text('re-rekord')) && /8 perfekt|Sprünge/.test(await a.text('re-warten')), 'Hindernis: gleiche Rangliste, wer ausgeschieden ist, steht dabei (' + await a.text('re-warten') + ')');
  ok(await a.js('Object.keys(localStorage).every(k=>!/rekord/.test(k))'), 'Hindernis: zählt nicht als Rekord');
  await b.bisDa('renn-nochmal'); await springer(b, 99); await b.tipp('#renn-nochmal');
  ok(await imRennen(a) && await imRennen(b) && await b.js('!RennTest.lage().zuschau'), 'Hindernis: "Noch einmal" startet beide, beide reiten wieder selbst');
}
async function versionen() {
  const c = await Fenster.neu('Altes Spiel', 1180, 820, '?zuzweit', true);
  const b = await Fenster.neu('Neues Spiel', 844, 390, '?zuzweit');
  await verbinden(b, c);
  ok(await b.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)', 20000) && await c.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)'), 'Hinweis auf beiden, wenn ein Gerät noch die alte Version hat');
  const d = await Fenster.neu('Allein', 1180, 820);
  await d.tipp('#sport-galopp'); await d.tipp('#orte button');
  ok(await d.bis(T + 'phase()==="lauf"', 25000) && await d.js('!RennTest.duell() && RennTest.zustand().pferde.filter(p=>p.mensch).length===1') && !vermittlung(d).length, 'allein: fünf Computerpferde wie bisher, kein Netzwerkzugriff');
}
async function lauf() {
  await Promise.all((LANG ? [lang()] : [ganzesRennen(), halten(), aussteigen(), abbruch(), versionen(), hindernis()]).map(p => p.catch(e => { console.log('  FEHLER ' + e.message); fehler++; })));
  const alle = [...seiten.values()];
  ok(!alle.flatMap(f => f.anfragen).some(u => !/^(data:|blob:|about:|https:\/\/(verbinden\.)?spiele-ag\.de\/)/.test(u)), 'keine fremden Adressen');
  ok(!alle.flatMap(f => f.konsole).length, 'keine Skriptfehler ' + alle.flatMap(f => f.konsole).join(' | '));
}

(async () => {
  if (!LANG) rechenteil();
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
