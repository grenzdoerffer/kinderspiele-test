// Gemeinsames Geruest fuer Bildpruefungen (wird im Spiel NICHT geladen): startet Edge ohne Fenster mit der Spielseite.
// const S = await require('./pruefen-seite.js').start(); S.js(ausdruck), S.foto(datei), S.groesse(b, h), S.konsole, S.ende()
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..', '..');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const warte = ms => new Promise(r => setTimeout(r, ms));

// ---- laeuft in der Seite ----
function seite() {
  var R = Rennen, T = R.Technik, P = window.P = {};
  P.nummern = function (welt) { var l = []; for (var n = 1000; n <= 14499; n++) if (R.LandschaftWahl.schluessel(n) === welt) l.push(n); return l; };
  P.aufbau = async function (nummer, bw, bh, breite) {
    var land = R.LandschaftWahl.fuer(nummer);
    var daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nummer, land, R.Daten.sommer), land);
    var s = R.Strecke.bauen(daten, T), regeln = R.Niveau.regeln(10);
    R.Inhalte.setzen(s, daten, regeln);
    await new Promise(function (ok) { R.Bilder.laden(R.Bilder.pfade(land), null, ok); });
    var c = document.getElementById('pruefbild');
    if (!c) { c = document.createElement('canvas'); c.id = 'pruefbild'; c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999'; document.body.appendChild(c); }
    var z = new R.Zeichner(c, s), b = breite || 1024;
    z.groesse(b, Math.round(b * bh / bw));
    P.z = z; P.s = s; P.lauf = R.Rennlauf.neu(s, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 });
    z.spielerAuto = P.lauf.auto;
    return { teile: s.teile.length, rampen: s.rampen.map(function (r) { return r.seg; }), tunnel: s.tunnel.map(function (t) { return { von: t.von, laenge: t.laenge }; }) };
  };
  P.bild = function (seg, x, zeit) {
    var sp = P.lauf.spieler, N = P.s.teile.length;
    sp.position = ((seg % N + N) % N) * T.segmentLaenge + 7; sp.x = x || 0; sp.zeitGesamt = zeit || 0;
    P.lauf.zeit = 3 + (zeit || 0);
    P.z.zeichne(sp, P.lauf);
  };
}

exports.warte = warte;
exports.start = async function () {
  let ws, nr = 0;
  const offen = new Map(), konsole = [];
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
    if (p === '' || p.endsWith('/')) p += ['index', 'html'].join('.');
    let daten;
    try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
    const spaet = p.endsWith('.webp') ? +process.env.LANGSAM || 0 : 0;      // LANGSAM=3000: Bilder kommen erst nach 3 Sekunden
    if (spaet) setTimeout(() => a.end(daten), spaet); else a.end(daten);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-profil-')), port = 9300 + Math.floor(Math.random() * 500);
  const edge = spawn(EDGE, ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + profil, 'about:blank'], { stdio: 'ignore' });
  let ziel;
  for (let i = 0; i < 100 && !ziel; i++) { await warte(100); try { ziel = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* noch nicht da */ } }
  ws = new WebSocket(ziel.webSocketDebuggerUrl);
  await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && offen.has(d.id)) { const o = offen.get(d.id); offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); }
    else if (d.method === 'Runtime.exceptionThrown') konsole.push((d.params.exceptionDetails.exception || {}).description);
  };
  const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
  async function js(ausdruck) {
    const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description + ' in ' + ausdruck.slice(0, 80));
    return r.result.value;
  }
  const groesse = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await groesse(1180, 820);
  await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/spiele/rennen/' });
  for (let i = 0; i < 100; i++) { await warte(100); if (await js('document.readyState === "complete" && !!(window.Rennen && Rennen.StreckeGebaut)')) break; }
  await js('(' + seite + ')()');
  return {
    js, cdp, groesse, konsole,
    foto: async (datei, q) => { await warte(40); const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: q || 85 }); fs.writeFileSync(datei, Buffer.from(r.data, 'base64')); },
    ende: () => { edge.kill(); server.close(); }
  };
};
