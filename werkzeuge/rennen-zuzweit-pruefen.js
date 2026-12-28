// Prüft das Rennen zu zweit (spiele/rennen/zuzweit.js, fernautos.js): zuerst den Rechenteil in Node, dann das ganze Spiel in zwei
// getrennten Edge-Fenstern (ohne Anzeige) über die echte Verbindung. Die Vermittlung läuft dabei auf diesem PC (php), die
// Adressen spiele-ag.de und verbinden.spiele-ag.de werden abgefangen: Nichts geht ins Internet.
// Braucht C:\Online-Spiele\SPIELE-LAUFMAPPE\verbinden\web. Aufruf: node werkzeuge/rennen-zuzweit-pruefen.js [Ordner für Bildschirmfotos | lang]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net'), vm = require('vm');
const { spawn } = require('child_process');
const WURZEL = path.join(__dirname, '..'), R = path.join(WURZEL, 'spiele/rennen'), WEB = 'C:/Online-Spiele/SPIELE-LAUFMAPPE/verbinden/web';
const LANG = process.argv[2] === 'lang';
const FOTOS = !LANG && process.argv[2] ? path.resolve(process.argv[2]) : '';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const warte = ms => new Promise(r => setTimeout(r, ms));
let fehler = 0, groessteNachricht = 0;
const ok = (bed, text) => { console.log((bed ? '  ok     ' : '  FEHLER ') + text); if (!bed) fehler++; };

// ---------- 1. Rechenteil ----------
function rechenteil() {
  console.log('1. Rechenteil');
  const g = { console, Math, Float64Array, Uint8Array, document: { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) } };
  g.window = g; vm.createContext(g);
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  ['werkzeug', 'schwierigkeit', 'autos', 'strecke-daten', ...html.match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'fahren', 'inhalte', 'hoehlen', 'tunnel', 'einschnitt', 'tempelberg', 'planetleben', 'hangtunnel', 'eistunnel', 'hochstrasse', 'kunststuecke', 'rampen', 'verkehr', 'bergverkehr',
    'strecke-zufall', 'landschaften', 'niveau', 'gegner', 'fernautos', 'rennlauf'].forEach(d => vm.runInContext(fs.readFileSync(path.join(R, d + '.js'), 'utf8'), g, { filename: d }));
  const S = g.Rennen, W = S.LandschaftWahl;
  const bauen = (n, vorher) => {
    const l = W.fuer(n), d = S.Strecke.zusammen(S.Zufallsstrecke.erzeuge(n, l, S.Daten.sommer), l), s = S.Strecke.bauen(d, S.Technik);
    S.Inhalte.setzen(s, d, S.Niveau.regeln(vorher)); S.Inhalte.setzen(s, d, S.Fern.regeln());
    return { s, d };
  };
  for (const land of W.reihenfolge) {
    const n = W.nummerWuerfeln(undefined, land), a = bauen(n, 0), b = bauen(n, 10), anders = bauen(W.nummerWuerfeln(n, land), 5);
    const r = S.Rennlauf.neu(a.s, S.Fern.regeln(), 5, { form: 'flitzer', farbe: 1 }, { nummern: [1, 2], ich: 2, fuehrt: true });
    r.phase = 'rennen';
    for (let i = 0; i < 600; i++) S.Rennlauf.aktualisiere(r, { gas: true }, 1 / 60);
    ok(S.Fern.abdruck(a.s) === S.Fern.abdruck(b.s) && S.Fern.abdruck(a.s) !== S.Fern.abdruck(anders.s) && r.verkehr.length > 0 && r.ki.length === 6 && r.gegner.length === 7 && r.gegner[6].weg === -3300 && r.spieler.weg > 1000 && isFinite(r.spieler.weg),
      land + ' ' + n + ': gleiche Strecke trotz verschiedener Garage, sechs Gegner und Verkehr, ' + a.s.hindernisse.length + ' Hindernisse, ' + a.s.sterne.length + ' Sterne, ' + a.s.rampen.length + ' Rampen');
  }
  // Das eigene Auto darf nie davon abhängen, wo das andere gerade ist (auch nicht zwischen Wänden)
  for (const land of W.reihenfolge) {
    const a = bauen(W.nummerWuerfeln(undefined, land), 3);
    const [links, rechts] = [-0.7, 0.7].map(x => {
      const r = S.Rennlauf.neu(a.s, S.Fern.regeln(), 5, { form: 'flitzer', farbe: 1 }, { nummern: [1, 2], ich: 2 }), spur = [];
      r.phase = 'rennen';
      for (let i = 0; i < 1200; i++) { Object.assign(r.gegner[6], { weg: r.spieler.weg + 50, x }); S.Rennlauf.aktualisiere(r, { gas: true, links: i % 90 < 20, rechts: i % 90 > 60 }, 1 / 60); spur.push(r.spieler.weg, r.spieler.x); }
      return spur.join();
    });
    ok(links === rechts, land + ': eigenes Auto fährt gleich, egal wo das andere ist');
  }
  // Zwei Geräte fahren ein ganzes Rennen: Gerät 1 rechnet Gegner und Verkehr, Gerät 2 zeigt sie. Nachrichten brauchen 20 bis 70 ms, jede zwanzigste geht verloren.
  // wechsel: Gerät 1 fährt voraus und ist zuerst im Ziel, oder es verstummt mitten im Rennen
  for (const land of W.reihenfolge) for (const fall of ['nah', 'weit', 'stumm']) {
    const nummer = W.nummerWuerfeln(undefined, land), F = S.Fern, RL = S.Rennlauf, zf = S.Werkzeug.zufallsfolge(nummer), L = 200;
    const g = [1, 2].map(ich => { const b = bauen(nummer, 0); return { ich, r: RL.neu(b.s, F.regeln(2), nummer + 17, { form: 'flitzer', farbe: ich }, { nummern: [1, 2], ich, samen: 1, fuehrt: ich === 1 }), post: [], zeit: null }; });
    g.forEach(a => { a.r.gegner[6].farbe = 3 - a.ich; F.faerben(a.r); a.r.spieler.vorliebe = 0; a.r.phase = 'rennen'; a.vk = []; a.r.gesamtWeg = Math.min(a.r.gesamtWeg, 1400000); });
    const farben = g.map(a => a.r.ki.map(k => k.farbe).join()), tempo = fall === 'weit' ? [1, 0.8] : [0.97, 0.95];
    let kiFehler = 0, vkFehler = 0, beideVk = 0, geplatzt = 0, stoss = 0, gesehen = [0, 0], fuehrer = g[0], steckt = 0, warWeg = g.map(() => []);
    const kiAn = (a, m) => { if (!a.zeit) F.empfangenKi(a.r, m); else F.zeitenKi(a.r, m.k.map(k => k[9])); };
    for (let i = 0; i < 60 * 260 && g.some(a => !a.zeit); i++) {
      const t = i * 1000 / 60;
      for (const a of g) {
        const b = g[2 - a.ich], r = a.r, sp = r.spieler, tot = fall === 'stumm' && a.ich === 1 && t > 40000;
        a.post = a.post.filter(m => { if (m.an > t) return true; m.tu(); return false; });
        if (a.zeit || tot) { if (tot) a.zeit = a.zeit || 1e6; continue; }
        r.zeit = i / 60;
        const x = S.Gegner.waehleSpur(r, sp, { sicht: 26 }), v = Math.min(S.Technik.hoechstTempo * tempo[a.ich - 1], S.Gegner.kurvenTempo(r, sp, 40, 0.9));
        RL.schritt(r, { gas: sp.tempo < v, bremse: sp.tempo > v * 1.1, lenkAnalog: Math.max(-1, Math.min(1, (x - sp.x) * 5)) }, 1 / 60);
        r.gegner.forEach(k => { if (k.fern) F.schritt(k, t, 1 / 60); });
        if (!r.fuehrt) F.schrittKi(r, t, 1 / 60);
        const sende = (tu, sicher) => { if (sicher || zf() > 0.05) b.post.push({ an: t + 20 + zf() * 50, tu }); };
        if (r.fuehrt && r.verkehrPost.length) { const e = JSON.parse(JSON.stringify(r.verkehrPost)); r.verkehrPost = []; sende(() => e.forEach(q => S.Verkehr.melden(b.r, q)), true); }
        if (i % 3 === 0) { const p = F.paket(sp, t), k = r.fuehrt && JSON.parse(JSON.stringify(F.paketKi(r, t))); sende(() => { F.empfangen(b.r.gegner.find(q => q.fern), p); if (k) kiAn(b, k); }); if (k) groessteNachricht = Math.max(groessteNachricht, JSON.stringify(k).length); }
        if (r.phase === 'ziel') {
          a.zeit = Math.round(r.ergebnis.zeit * 1000) / 1000;
          const k = r.fuehrt ? F.zeitenPaket(r) : [], fuehrte = r.fuehrt;
          sende(() => { b.r.gegner.find(q => q.fern).ziel = true; F.zeitenKi(b.r, k); if (fuehrte) { b.r.nichtVor = a.zeit; if (!b.zeit) F.uebernehmen(b.r); } }, true);
        }
        // nichts darf im Bild auftauchen
        r.verkehr.forEach((q, n) => {
          const d = (q.weg - sp.weg) / L, kenn = q.aktiv ? q.nr || q.runde + 1 : 0;
          if (kenn && kenn !== warWeg[a.ich - 1][n]) { if (d > 0 && d < 215) geplatzt++; }
          if (kenn && d > 0 && d < 215) gesehen[a.ich - 1]++;
          warWeg[a.ich - 1][n] = kenn;
        });
        if (!r.fuehrt) r.ki.forEach(q => { if (RL.beruehrtEines(Object.assign({}, r, { gegner: [], verkehr: [] }), q)) steckt++; });
      }
      if (fall === 'stumm' && t > 41500 && !g[1].r.fuehrt) { F.uebernehmen(g[1].r); }
      if (!g[0].zeit && !g[1].zeit && t > 3000) {
        g[0].r.ki.forEach((q, n) => { kiFehler = Math.max(kiFehler, Math.abs(q.weg - g[1].r.ki[n].weg)); });
        g[0].r.verkehr.forEach((q, n) => { const p = g[1].r.verkehr[n]; if (q.aktiv && p.aktiv && (q.nr || q.runde) === (p.nr || p.runde)) beideVk++, vkFehler = Math.max(vkFehler, Math.abs(q.weg - p.weg) / L + Math.abs(q.x - p.x)); });
      }
    }
    g.forEach(a => { a.post.forEach(m => m.tu()); });
    const zeiten = g.map(a => F.zeiten(a.r)), platz = g.map((a, i) => F.platz(a.zeit, zeiten[i].concat(g[1 - i].zeit)));
    const gleich = zeiten[0].every((z, n) => z === null || z === zeiten[1][n]), vor = g[1].r.ki.filter((q, n) => q.ziel && zeiten[0][n] === null && q.zielZeit <= g[0].zeit).length;
    const passt = fall === 'stumm' ? g[1].zeit > 0 && zeiten[1].length === 6 : gleich && !vor && platz[0] !== platz[1];
    ok(farben[0] === farben[1] && !/(^|,)[12](,|$)/.test(farben[0]) && passt && kiFehler < 1500 && vkFehler < 6 && !geplatzt && gesehen[0] > 0 && (fall === 'weit' ? beideVk > 0 : gesehen[1] > 0),
      land + ' (' + fall + '): Gegner höchstens ' + (kiFehler / 360).toFixed(1) + ' m, Verkehr ' + (vkFehler * L / 360).toFixed(1) + ' m verschieden, aufgetaucht im Bild ' + geplatzt + ', Platz ' + platz.join(' und ') + ', Verkehr im Bild ' + gesehen.map(q => Math.round(q / 60) + ' s').join(' / '));
  }
  ok(groessteNachricht < 1150, 'größte Nachricht ' + groessteNachricht + ' Zeichen');
  // WLAN mit Verzögerung, Schwankung und Verlust: das gezeigte Auto bleibt dicht am echten
  let samen = 1; const zufall = S.Werkzeug.zufallsfolge(samen);
  const f = S.Fern.neu(2, 0, { weg: -300, x: 0 }); let weg = -300, tempo = 0, x = 0, post = [], groesst = 0, rueck = 0;
  for (let i = 0; i < 1800; i++) {
    const t = i * 1000 / 60; tempo = i % 600 < 400 ? Math.min(12000, tempo + 40) : Math.max(4000, tempo - 200); weg += tempo / 60; x = Math.sin(i / 60) * 0.8;
    if (i % 3 === 0 && zufall() > 0.1) post.push([t + 10 + zufall() * 90, S.Fern.paket({ weg, x, tempo, hoehe: 0, schleudern: 0, schleudernDauer: 1, drehRichtung: 1, rutschen: 0 }, t)]);
    post = post.filter(([an, p]) => { if (an > t) return true; S.Fern.empfangen(f, p); return false; });
    const alt = f.weg; S.Fern.schritt(f, t, 1 / 60); if (f.weg < alt - 1) rueck++;
    if (i > 60) groesst = Math.max(groesst, Math.abs(f.weg - weg));
  }
  ok(groesst < 700 && !rueck, 'schlechtes WLAN (bis 100 ms, 10 % Verlust): höchstens ' + (groesst / S.Fern.JE_METER).toFixed(1) + ' m daneben, fährt nie rückwärts (' + rueck + ')');
  ok(!S.Fern.empfangen(f, { a: 'p', t: 1e9, w: null }) && !S.Fern.empfangen(f, Object.assign({}, f.letztes)), 'kaputte und doppelte Nachrichten zählen nicht');
  const u = S.Fern.uhr(); u.probe(100, 5130, 160); u.probe(200, 5210, 210); u.probe(300, 5390, 400);
  ok(Math.abs(u.versatz - 5005) < 1e-9, 'gemeinsame Uhr nimmt die schnellste Antwort');
  ok(S.Fern.platz(10, [11]) === 1 && S.Fern.platz(11, [10]) === 2 && S.Fern.platz(10, [null]) === 1, 'Platz aus den Zeiten');
}

// ---------- 2. Zwei Fenster ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rennen-zz-')), web = path.join(tmp, 'web');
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
    if (altesSpiel === s && p.endsWith('rennen/index.html')) inhalt = inhalt.toString().replace(/zuzweit\.js\?v=[\d.]+/, 'zuzweit.js?v=202612281418');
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
    await f.ruf('Page.navigate', { url: 'https://spiele-ag.de/spiele/rennen/' + zusatz });
    await f.bis('document.readyState === "complete" && window.Rennen && !!Rennen.ZeichnerObjekt', 20000);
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
  for (const z of code) await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.foto('03-eingabe');
  await b.tipp('#zz-verbinden');
}
const platzAus = t => +(t.match(/Platz (\d+) von/) || [0, NaN])[1];
const imRennen = f => f.bis('Rennen.Lauf.fern && Rennen.Lauf.phase === "rennen"', 25000);
const kurz = (f, weg) => f.js(`Rennen.Lauf.gesamtWeg = ${weg}`);
const mitschreiben = f => f.js(`(()=>{const m=window.__m=[];(function n(){const l=Rennen.Lauf;if(l.fern&&l.phase==='rennen')m.push([performance.timeOrigin+performance.now(),l.spieler.weg,(l.gegner[6]||{weg:null}).weg,l.zeit,...l.ki.map(g=>g.weg)]);requestAnimationFrame(n)})()})()`);
function bei(m, t, k) { for (let i = 1; i < m.length; i++) if (m[i][0] >= t) { const q = (t - m[i - 1][0]) / (m[i][0] - m[i - 1][0]); return m[i - 1][k] + (m[i][k] - m[i - 1][k]) * q; } return null; }

// Pause zu zweit: beide stehen, beide fahren zusammen weiter, egal wer drückt
async function pausen(a, b) {
  const lage = f => f.js('[Rennen.Lauf.zeit, !document.getElementById("pause").hidden, Rennen.Lauf.gegner.find(g => g.fern).weg, Rennen.Lauf.spieler.weg, document.getElementById("pause-weiter").hidden]');
  const beide = () => Promise.all([lage(a), lage(b)]);
  const leer = async f => { for (const type of ['rawKeyDown', 'keyUp']) await f.ruf('Input.dispatchKeyEvent', { type, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 }); };
  const steht = async was => {
    await warte(400); const x = await beide(); await warte(1200); const y = await beide();
    ok(y[0][1] && y[1][1] && x[0][0] === y[0][0] && x[1][0] === y[1][0] && x[0][2] === y[0][2], was + ': beide stehen');
    return y;
  };
  const faehrt = async (was, vorher) => {
    await warte(2100 + 1500);
    const [z, l] = [await Promise.all([a, b].map(f => f.js('[Date.now(), Rennen.Lauf.zeit]'))), await beide()];
    const d = z[0][1] - vorher[0][0], u = Math.abs((z[0][0] - z[1][0]) / 1000 - (z[0][1] - z[1][1]));
    ok(!l[0][1] && !l[1][1] && d > 0.8 && d < 2.4 && u < 0.1, was + ': beide fahren, Pause nicht mitgezählt (' + d.toFixed(2) + ' s), Rennzeiten ' + Math.round(u * 1000) + ' ms auseinander');
    ok(Math.abs(l[0][2] - l[1][3]) < 1500 && Math.abs(l[1][2] - l[0][3]) < 1500, was + ': Autos stehen auf beiden Geräten gleich');
  };
  await warte(1500);
  await a.tipp('#pause-knopf'); let v = await steht('Gerät 1 drückt Pause'); await a.foto('13-pause'); await b.foto('13-pause-handy');
  await b.tipp('#pause-weiter'); await faehrt('Gerät 2 drückt Weiter', v);
  await leer(b); v = await steht('Gerät 2 drückt die Leertaste');
  await leer(a); await warte(900); await leer(b); v = await steht('während 3, 2, 1 wieder angehalten');
  await leer(a); await faehrt('Gerät 1 drückt die Leertaste', v);
  await Promise.all([a.tipp('#pause-knopf'), b.tipp('#pause-knopf')]); v = await steht('beide drücken gleichzeitig');
  await Promise.all([a.tipp('#pause-weiter'), b.tipp('#pause-weiter')]); await faehrt('beide drücken gleichzeitig Weiter', v);
  await a.tipp('#pause-knopf'); await warte(300); await b.tipp('#pause-zurueck');
  ok(await b.bisDa('zz-farbe') && await a.js('!document.getElementById("pause").hidden'), 'Gerät 2 geht aus der Pause zurück, Gerät 1 steht noch');
  await a.tipp('#pause-weiter');
  ok(await a.bis('document.getElementById("pause").hidden && Rennen.Lauf.gegner.length === 6', 5000), 'Gerät 1 fährt allein weiter');
  await a.tipp('#zurueck'); await a.bisDa('start-zurueck');
  await a.bis('!/fährt noch/.test(document.getElementById("startstatus").textContent)');
  await a.tipp('[data-land="winterberge"]'); ok(await imRennen(a) && await imRennen(b), 'danach ein neues Rennen');
  // Bilder im Eistunnel anschauen (umschau.js): hält beide an, egal wer schaut
  const inTunnel = f => f.js('(()=>{const l=Rennen.Lauf,s=l.strecke,L=s.segLaenge;let w=(s.tunnel[0].von+90-s.ziellinie)*L;if(w<0)w+=s.laenge;l.spieler.weg=w;l.spieler.x=0;l.spieler.tempo=6000})()');
  await warte(800);
  for (const [wer, andere, name] of [[a, b, 'Gerät 1'], [b, a, 'Gerät 2']]) {
    await inTunnel(a); await inTunnel(b); await wer.bisDa('umschau-knopf'); await wer.tipp('#umschau-knopf');
    v = await steht(name + ' schaut Bilder an');
    ok(await wer.js('Rennen.Umschau.an()') && /Bilder angeschaut/.test(await andere.text('pause-hinweis')), name + ' schaut, das andere Gerät sagt es an'); await andere.foto('14-schaut-' + andere.name);
    if (wer === a) await a.tipp('#umschau-weiter'); else await andere.tipp('#pause-weiter');
    await faehrt(wer === a ? 'Gerät 1 fährt weiter' : 'Gerät 1 beendet das Anschauen von Gerät 2', v);
    ok(!await wer.js('Rennen.Umschau.an()'), name + ': das Umschauen ist zu');
  }
}

// Verbunden bleiben: "Zurück" in jeder Reihenfolge, kurze und lange Unterbrechungen
async function halten(a, b) {
  console.log('   Verbunden bleiben');
  const codes = vermittlung(a).length;
  await a.tipp('#start-zurueck'); await b.tipp('#zz-warten-zurueck');
  ok(await a.bisDa('zz-weiter') && await b.bisDa('zz-weiter'), 'zweites "Zurück": beide sehen "Ihr seid noch verbunden"');
  await a.foto('11-noch-verbunden'); await b.foto('11-noch-verbunden-handy');
  await a.tipp('#zz-weiter'); await a.tipp('[data-land="wueste"]');
  ok(await imRennen(a) && await imRennen(b), 'Gerät 1 startet, Gerät 2 fährt aus diesem Bild heraus mit');
  await a.tipp('#zurueck');
  ok(await a.bisDa('start-zurueck') && await b.bis('Rennen.Lauf.gegner.length === 6'), 'Gerät mit dem Code geht mitten im Rennen zurück, das andere fährt weiter');
  await b.tipp('#zurueck');
  ok(await b.bisDa('zz-farbe') && await a.bis('!/fährt noch/.test(document.getElementById("startstatus").textContent)'), 'auch das andere zurück: weiter verbunden');
  const starte = async text => { await a.tipp('[data-land="planet"]'); ok(await imRennen(a) && await imRennen(b), text); };
  const beideZurueck = async () => { await a.tipp('#zurueck'); await b.tipp('#zurueck'); await a.bisDa('start-zurueck'); await b.bisDa('zz-farbe'); await warte(300); };
  await starte('nächstes Rennen ohne neuen Code');
  await pausen(a, b);
  // 1. Gerät 2 schläft 9 Sekunden mitten im Rennen, die Leitung bleibt
  await b.ruf('Debugger.enable'); b.ruf('Debugger.pause'); await warte(9000);
  ok(/kurz weg/.test(await a.text('meldung')), 'Gerät 2 schläft 9 s: Hinweis auf Gerät 1, das Rennen läuft'); await a.foto('12-kurz-weg');
  await b.ruf('Debugger.resume'); await b.ruf('Debugger.disable');
  ok(await a.bis('/wieder da/.test(document.getElementById("meldung").textContent)', 8000), 'aufgewacht: wieder da');
  await warte(1500);
  const z = await Promise.all([a, b].map(f => f.js('[Date.now(), Rennen.Lauf.zeit]')));
  ok(Math.abs((z[0][0] - z[1][0]) / 1000 - (z[0][1] - z[1][1])) < 0.1, 'Rennzeiten stimmen danach wieder überein');
  await beideZurueck();
  // 2. Leitungen tot, wie nach längerem Schlaf: neue Verbindung mit dem Ersatzcode, nichts Sicheres geht verloren
  for (const [name, tot] of [['taub', '__stumm()'], ['geschlossen', '__zu()']]) {
    await warte(3500);
    await starte('Rennen vor der Unterbrechung (' + name + ')');
    const vorher = Date.now();
    if (name === 'taub') { await b.js(tot); await a.js(tot); } else await b.js(tot);
    await a.tipp('#zurueck');                    // diese Nachricht fällt genau in die Lücke
    ok(await a.bis('/kurz weg/.test(document.body.innerText)', 9000), 'Leitung ' + name + ': Gerät 1 sucht das andere');
    ok(await b.bis('Rennen.Lauf.gegner.length === 6', 25000), 'von selbst neu verbunden nach ' + ((Date.now() - vorher) / 1000).toFixed(1) + ' s, "Zurück" wurde nachgeliefert');
    await b.tipp('#zurueck'); await b.bisDa('zz-farbe'); await a.bis('!/kurz weg|fährt noch/.test(document.getElementById("startstatus").textContent)', 8000);
  }
  await warte(3500);
  await starte('danach wieder ein gemeinsames Rennen');
  await beideZurueck();
  console.log('          Anfragen an die Vermittlung dabei: Gerät 1 ' + (vermittlung(a).length - codes));
}

// Nur mit "lang" (etwa 7 Minuten): Ersatzcode wird erneuert, Gerät 1 schläft 40 Sekunden, Gerät 2 verschwindet für immer
async function lang() {
  const a = await Fenster.neu('Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu('Gerät 2', 844, 390, '?zuzweit');
  await verbinden(a, b);
  ok(await b.bisDa('zz-farbe', 20000), 'verbunden');
  const n = vermittlung(a).length;
  await warte(145000);
  ok(vermittlung(a).length - n < 5, 'in 145 s nur ' + (vermittlung(a).length - n) + ' Anfragen an die Vermittlung');
  await a.js('__stumm()'); await b.js('__stumm()'); await a.ruf('Debugger.enable'); a.ruf('Debugger.pause');
  await warte(40000);
  ok(/kurz weg/.test(await b.js('document.querySelector("#zz-warten .zz-meldung").textContent')) && await b.da('zz-farbe'), 'Gerät 1 schläft 40 s: Gerät 2 sucht');
  await a.ruf('Debugger.resume'); await a.ruf('Debugger.disable');
  const t = Date.now();
  ok(await b.bis('!document.querySelector("#zz-warten .zz-meldung").textContent', 45000) && await b.da('zz-farbe'), 'wieder verbunden, ' + ((Date.now() - t) / 1000).toFixed(1) + ' s nach dem Aufwachen');
  await a.bis('!document.getElementById("startstatus").textContent');
  await a.tipp('[data-land="planet"]');
  ok(await imRennen(a) && await imRennen(b), 'gemeinsames Rennen danach');
  await b.js('__stumm()'); await b.zu(); const u = Date.now();     // erst taub, sonst meldet sich das Fenster beim Schließen ab
  await a.bis('/kurz weg/.test(document.getElementById("meldung").textContent)', 9000);
  ok(await a.bis('/Verbindung ist weg/.test(document.getElementById("meldung").textContent)', 185000), 'Gerät 2 für immer weg: endgültig nach ' + Math.round((Date.now() - u) / 1000) + ' s');
  ok(!a.konsole.length && !b.konsole.length, 'keine Skriptfehler');
}

async function lauf() {
  const a = await Fenster.neu('Gerät 1', 1180, 820, '?zuzweit'), b = await Fenster.neu('Gerät 2', 844, 390, '?zuzweit');
  console.log('2. Verbinden');
  ok(await a.da('zz-erstellen') && await b.da('zz-erstellen'), 'Einstieg über die Seite "Zu zweit"');
  await a.foto('01-start'); await b.foto('01-start-handy');
  ok(!vermittlung(a).length && !vermittlung(b).length, 'bis hierher kein Netzwerkzugriff auf die Vermittlung');
  await b.tipp('#zz-eingeben');
  for (const z of '9999') await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.tipp('#zz-verbinden');
  ok(await b.bis('/gibt es nicht/.test(document.querySelector("#zz-eingabe .zz-meldung").textContent)'), 'falscher Code: Hinweis, Eingabe bleibt offen');
  await b.tipp('#zz-eingabe-zurueck');
  await verbinden(a, b);
  ok(await a.bis('/verbunden/.test(document.querySelector("#start-titel p").textContent)', 20000) && await b.bisDa('zz-farbe'), 'verbunden: Gerät 1 wählt die Welt, Gerät 2 wartet');
  await a.foto('04-weltwahl'); await b.foto('04-warten');
  await b.tipp('#zz-farbe'); await b.tipp('[data-farbe="3"]');

  for (const land of ['sommerwald', 'bergpass']) {
    console.log('3. Rennen: ' + land);
    await a.tipp(`[data-land="${land}"]`);
    ok(await imRennen(a) && await imRennen(b), 'beide fahren (offene Einstellungen gehen von selbst zu)');
    await mitschreiben(a); await mitschreiben(b);
    await kurz(a, 60000); await kurz(b, 60000);
    await a.taste(true); await warte(400); await b.taste(true);
    await warte(2500); await a.foto('05-' + land + '-1'); await b.foto('05-' + land + '-2');
    ok(/gleichauf|vor dir|hinter dir/.test(await a.text('abstand')), 'Abstand: "' + await a.text('abstand') + '" / "' + await b.text('abstand') + '"');
    ok(await a.js('Rennen.Lauf.gegner[6].farbe') === 3, 'die gewählte Farbe des anderen Autos stimmt');
    await a.bis('Rennen.Lauf.phase === "ziel"', 40000); await a.foto('06-' + land + '-erstes-im-ziel');
    await b.bis('Rennen.Lauf.phase === "ziel"', 40000); await a.taste(false); await b.taste(false); await warte(900);
    const [ma, mb] = [await a.js('__m'), await b.js('__m')], von = Math.max(ma[0][0], mb[0][0]) + 200, bis = Math.min(ma[ma.length - 1][0], mb[mb.length - 1][0]) - 100;
    let uhrFehler = 0, lage = 0;
    for (let t = von; t < bis; t += 50) { uhrFehler = Math.max(uhrFehler, Math.abs(bei(ma, t, 3) - bei(mb, t, 3))); lage = Math.max(lage, Math.abs(bei(ma, t, 2) - bei(mb, t, 1)), Math.abs(bei(mb, t, 2) - bei(ma, t, 1))); }
    ok(bis - von > 3000 && uhrFehler < 0.06, 'gleicher Start: Rennzeiten höchstens ' + Math.round(uhrFehler * 1000) + ' ms auseinander');
    let ki = 0; for (let t = von; t < bis; t += 100) for (let k = 0; k < 6; k++) ki = Math.max(ki, Math.abs(bei(ma, t, 4 + k) - bei(mb, t, 4 + k)));
    ok(ki < 1500 && await a.js('Rennen.Lauf.ki.map(g => g.farbe).join()') === await b.js('Rennen.Lauf.ki.map(g => g.farbe).join()'), 'sechs Computergegner in gleichen Farben an gleicher Stelle (höchstens ' + (ki / 360).toFixed(1) + ' m verschieden)');
    ok(lage < 1500, 'das andere Auto steht dort, wo es wirklich ist (höchstens ' + (lage / 360).toFixed(1) + ' m daneben)');
    const e = [await a.js('Rennen.Lauf.ergebnis.zeit'), await b.js('Rennen.Lauf.ergebnis.zeit')], t = [await a.text('ziel-platz'), await b.text('ziel-platz')];
    ok((e[0] < e[1]) === (platzAus(t[0]) < platzAus(t[1])) && t.every(x => / von 8$/.test(x)) && (await a.text('ziel-sterne')).includes('Platz ' + platzAus(t[1]) + ',') && (await b.text('ziel-sterne')).includes('Platz ' + platzAus(t[0]) + ','), 'Ergebnis passt: ' + e.map(x => x.toFixed(2)) + ' -> ' + t.join(' / '));
    ok(await b.da('nochmal') && await a.da('neue-strecke'), 'Knöpfe da, wenn beide im Ziel sind');
    await a.foto('07-' + land + '-ergebnis'); await b.foto('07-' + land + '-ergebnis-2');
    ok(await a.js('localStorage.getItem("kinderspiele.rennen.platz1")') === null, 'zählt nicht für die Gegner der Garage');
    if (land === 'sommerwald') {
      const alt = await a.text('ziel-strecke');
      await b.tipp('#nochmal');
      ok(await a.bis('Rennen.Lauf.phase === "rennen"', 20000) && await imRennen(b), '"Nochmal" auf Gerät 2 startet beide');
      ok(alt.includes(String(await a.js('document.getElementById("ziel-strecke").textContent.match(/\\d+/)[0]'))), 'dieselbe Strecke');
      console.log('4. Zurück');
      await b.tipp('#zurueck');
      ok(await b.bisDa('zz-farbe') && await a.bis('Rennen.Lauf.gegner.length === 6'), 'Gerät 2 steigt aus: eine Stufe zurück, auf Gerät 1 ist das Auto weg');
      ok(/aufgehört/.test(await a.text('meldung')) && await a.js('Rennen.Lauf.phase') === 'rennen', 'Hinweis, Gerät 1 fährt weiter');
      await kurz(a, 20000); await a.taste(true); await a.bis('Rennen.Lauf.phase === "ziel"', 30000); await a.taste(false); await warte(900);
      ok(platzAus(await a.text('ziel-platz')) > 0 && / von 7$/.test(await a.text('ziel-platz')) && /aufgehört/.test(await a.text('ziel-warten')), 'Ergebnis ohne das andere Auto');
      await a.tipp('#ziel-zurueck');
      ok(await a.bisDa('start-zurueck') && /verbunden/.test(await a.js('document.querySelector("#start-titel p").textContent')), 'zurück zur Weltwahl, weiter verbunden');
      await halten(a, b);
    }
  }
  console.log('5. Abbruch der Verbindung');
  await a.tipp('#neue-strecke');
  ok(await imRennen(a) && await imRennen(b), '"Neue Strecke" startet beide');
  const dreh = (width, height) => a.ruf('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await dreh(820, 1180);
  ok(await b.bis('Rennen.Lauf.fuehrt', 6000), 'Gerät 1 hochkant: Gerät 2 rechnet die Computergegner weiter');
  await warte(1500); await dreh(1180, 820); await warte(1500);
  const lage2 = f => f.js('[Rennen.Lauf.fuehrt, ...Rennen.Lauf.ki.map(g => g.weg)]'), [la, lb] = await Promise.all([lage2(a), lage2(b)]);
  ok(!la[0] && lb[0] && la.every((w, i) => !i || Math.abs(w - lb[i]) < 3000), 'wieder quer: genau ein Gerät rechnet, beide zeigen dasselbe');
  await a.ruf('Page.navigate', { url: 'about:blank' });
  ok(await b.bis('/beendet|Verbindung ist weg/.test(document.getElementById("meldung").textContent)', 12000), 'Gerät 1 verlässt die Seite: Hinweis auf Gerät 2: ' + await b.text('meldung'));
  await b.foto('08-verbindung-weg');
  const vor = await b.js('Rennen.Lauf.zeit');
  const [f, w1] = await b.js('[Rennen.Lauf.fuehrt, Rennen.Lauf.ki.map(g => g.weg)]'); await warte(1000);
  ok(f && (await b.js('Rennen.Lauf.ki.map(g => g.weg)')).every((w, i) => w > w1[i]), 'die Computergegner fahren auf Gerät 2 weiter');
  await kurz(b, 25000); await b.taste(true);
  ok(await b.bis('Rennen.Lauf.phase === "ziel"', 40000), 'das Rennen läuft allein zu Ende'); await b.taste(false); await warte(900);
  ok(await b.js('Rennen.Lauf.ergebnis.zeit') > vor && /Platz \d von 7$/.test(await b.text('ziel-platz')) && !await b.da('nochmal'), 'Ergebnis mit Platz unter sieben, die Rennzeit lief ohne Sprung weiter');
  await b.foto('09-allein-im-ziel');
  await b.tipp('#ziel-zurueck');
  ok(await b.bisDa('zz-erstellen'), 'danach zurück zu "Zu zweit fahren"');
  console.log('6. Verschiedene Versionen, allein fahren');
  const c = await Fenster.neu('Altes Spiel', 1180, 820, '?zuzweit', true);
  await verbinden(b, c);
  ok(await b.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)', 20000) && await c.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)'), 'Hinweis auf beiden, wenn ein Gerät noch die alte Version hat');
  await c.foto('10-alte-version');
  const n = vermittlung(b).length + 1, d = await Fenster.neu('Allein', 1180, 820);
  await d.tipp('[data-land="wueste"]');
  ok(await d.bis('Rennen.Lauf.phase === "rennen"', 25000) && await d.js('!Rennen.Lauf.fern && Rennen.Lauf.gegner.length === 7 && !document.getElementById("abstand").textContent') && !vermittlung(d).length && n > 0, 'allein: sieben Gegner wie bisher, kein Netzwerkzugriff');
  // Pause allein: App-Wechsel hält an, hochkant geht es nicht weiter
  const sicht = weg => d.js(`Object.defineProperty(document, 'hidden', { value: ${weg}, configurable: true }); document.dispatchEvent(new Event('visibilitychange'))`);
  const drehD = (width, height) => d.ruf('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await sicht(true); await warte(300); await sicht(false); const zd = await d.js('Rennen.Lauf.zeit'); await warte(800);
  ok(await d.js('!document.getElementById("pause").hidden && Rennen.Lauf.zeit') === zd, 'allein: nach einem App-Wechsel steht das Rennen in der Pause');
  await drehD(820, 1180); await warte(400); await d.tipp('#pause-weiter'); await warte(300);
  ok(/quer/.test(await d.text('pause-hinweis')) && await d.js('!document.getElementById("pause-weiter").hidden'), 'allein: hochkant kein Weiter, Hinweis zum Drehen');
  await drehD(1180, 820); await warte(400); await d.tipp('#pause-weiter');
  ok(await d.bis('document.getElementById("pause").hidden && Rennen.Lauf.zeit > ' + (zd + 0.3), 5000), 'allein: wieder quer geht es weiter');
  const alle = [a, b, c, d];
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
    await (LANG ? lang() : lauf());
  } catch (e) { console.log('  FEHLER ' + e.message); for (const f of seiten.values()) if (f.konsole.length) console.log('    ' + f.name + ': ' + f.konsole.join(' | ')); fehler++; } finally {
    edge.kill(); php.kill(); await warte(1500); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log('GESAMT: ' + (fehler ? 'FEHLER (' + fehler + ')' : 'OK'));
  process.exit(fehler ? 1 : 0);
})();
