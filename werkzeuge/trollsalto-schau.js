// Öffnet eine Seite im unsichtbaren Edge, führt Schritte aus und macht Bilder.
// Als Modul: const {seite} = require('./trollsalto-schau.js')
'use strict';
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const W = path.join(__dirname, '..'), ART = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
async function seite(adresse, b = 1180, h = 820, dpr = 1, wurzel = W) {
  const srv = http.createServer((q, a) => { const p = path.join(wurzel, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': ART[path.extname(p)] || 'application/octet-stream' }); a.end(d); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws0 = await new Promise((r, n) => { let t = ''; edge.stderr.on('data', d => { t += d; const m = /ws:\/\/[^\s]+/.exec(t); if (m) r(m[0]); }); setTimeout(() => n(new Error('Edge startet nicht')), 20000); });
  const ziel = (await (await fetch('http://' + new URL(ws0).host + '/json')).json()).find(t => t.type === 'page'), ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let nr = 0; const offen = {}, meldungen = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { offen[m.id](m); delete offen[m.id]; } else if (m.method === 'Runtime.exceptionThrown') meldungen.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') meldungen.push(m.params.args.map(a => a.value).join(' ')); };
  const ruf = (method, params = {}) => new Promise(r => { offen[++nr] = r; ws.send(JSON.stringify({ id: nr, method, params })); });
  await ruf('Runtime.enable'); await ruf('Page.enable'); await ruf('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: dpr, mobile: false }); await ruf('Emulation.setTouchEmulationEnabled', { enabled: true });
  await ruf('Page.navigate', { url: 'http://127.0.0.1:' + srv.address().port + '/' + adresse });
  const js = async t => { const r = await ruf('Runtime.evaluate', { expression: t, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'Fehler'); return r.result.result.value; };
  const warte = async (t, ms = 20000) => { const e = Date.now() + ms; while (Date.now() < e) { try { if (await js(t)) return true; } catch (x) { } await new Promise(r => setTimeout(r, 60)); } throw new Error('Zeit abgelaufen: ' + t + ' ' + meldungen.join('|')); };
  const bild = async (datei, art = 'png') => { const r = await ruf('Page.captureScreenshot', { format: art, quality: art === 'png' ? undefined : 88 }); fs.writeFileSync(datei, Buffer.from(r.result.data, 'base64')); };
  const groesse = (w, k) => ruf('Emulation.setDeviceMetricsOverride', { width: w, height: k, deviceScaleFactor: dpr, mobile: false });
  const ende = async () => { try { await ruf('Browser.close'); } catch (e) { } srv.close(); await new Promise(r => setTimeout(r, 300)); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } };
  return { js, warte, bild, groesse, ruf, ende, meldungen };
}
module.exports = { seite };
