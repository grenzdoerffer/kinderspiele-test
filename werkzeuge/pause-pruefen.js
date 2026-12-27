// Prüft die gemeinsame Pause (css/pause.css, js/pause.js) in jedem Spiel, Edge ohne Fenster, Node ab 22:
// Taste neben "Zurück", 64 x 52 px, nichts darunter; Taste und Leertaste halten an und lassen weiterlaufen, die Zeit
// steht dabei still und holt nichts nach; "Zurück" im Pausenbild und Esc führen zum Startbild des Spiels.
// Aufruf:  node werkzeuge/pause-pruefen.js [spiel,spiel] [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
// Neues Spiel: unten bei SPIELE eintragen.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', json: 'application/json', mp3: 'audio/mpeg' };
const GROESSEN = [[1180, 820], [844, 390], [667, 331]];
const RAENDER = { 1180: { top: 24, bottom: 20, left: 0, right: 0 }, 844: { top: 0, bottom: 21, left: 47, right: 47 }, 667: { top: 0, bottom: 0, left: 0, right: 0 } };
const klick = s => `document.querySelector(${JSON.stringify(s)}).click()`;
// start: Schritte bis ins laufende Spiel [JS, Wartezeit ms]; zeit: Spielzeit in Sekunden (läuft im Spiel, vorwärts
// oder rückwärts); amStart: wahr auf dem Startbild; zaehlt: Vorzählen in ms; ordner: Spielordner, wenn er anders heißt; mitte, darunter: Taste oben in der Mitte
// oder unter "Zurück"; hinten: Zeichenfläche des Spiels, die auch auf flachen Handys hinter der Taste liegen darf
const SPIELE = {
  daecherkatze: { start: [['localStorage.setItem("kinderspiele.daecherkatze.geschichte","1")', 1200], [klick('#strecken button'), 2500]],
    zeit: 'KatzeTest.zustand().zeit', amStart: 'KatzeTest.phase()==="start"' },
  orca: { start: [['document.body.classList.add("touch")', 100], [klick('.stufe-knopf'), 900]], zeit: 'OrcaTest.zustand().rest', amStart: 'OrcaTest.phase()==="start"' },
  frechdachse: { start: [['', 1500], [klick('#stufe-mittel'), 700]], zeit: 'FrechTest.zustand().zeit/1000', amStart: 'FrechTest.phase()==="start"' },
  ballduell: { start: [[klick('#start-knopf'), 300]], zeit: '__uhr', vorher: `window.__uhr=0;{const e=Duell.weiter;Duell.weiter=(z,dt)=>{__uhr+=dt;return e(z,dt)}}`,
    amStart: 'DuellTest.phase()==="start"', zaehlt: 2100, mitte: true },
  vierballons: { start: [[klick('[data-stufe=schwer]'), 300]], zeit: 'VierTest.zustand().rest', darunter: true, amStart: 'VierTest.phase()==="start"' },
  dreier: { start: [[klick('[data-stufe=schwer]'), 300]], zeit: 'DreierTest.zustand().rest', darunter: true, amStart: 'DreierTest.phase()==="start"' },
  sudoku: { start: [[klick('.stufe-knopf'), 400]], zeit: '(t=>+t[0]*60+ +t[1])(document.getElementById("zeit").textContent.split(":"))', grob: true, darunter: true,
    amStart: '!document.getElementById("start-schirm").hidden' },
  rhythmus: { frage: '?test=1', start: [['', 1500], [klick('.lied-knopf'), 700], [klick('#wahl-los'), 3000]], zeit: '__rhythmusTest.zeit()', amStart: '__rhythmusTest.phase()==="start"', zaehlt: 2100 },
  blechkrawall: { start: [['localStorage.setItem("kinderspiele.blechkrawall.uebung","fertig")', 100], [klick('#frei-knopf'), 300], [klick('#gegner-wahl [data-id=kralle]'), 5500]],
    zeit: 'BlechkrawallTest.spiel().zeit', amStart: '!document.getElementById("gegner-schirm").hidden', hinten: 'buehne', taste: ['KeyP', 'p', 80] },
  himmelsbahn: { start: [['new Promise(r=>{const u=setInterval(()=>{if(window.Himmelsbahn){clearInterval(u);r()}},50)})', 200], [klick('[data-strecke=grusel]'), 1500], [klick('[data-stufe=leicht]'), 1500]], zeit: 'Himmelsbahn.stand().uhr', amStart: 'Himmelsbahn.lage()==="wahl"' },
  rennen: { start: [[klick('.welt'), 100], ['new Promise(r=>{const u=setInterval(()=>{if(Rennen.Lauf.phase==="rennen"){clearInterval(u);r()}},50)})', 1200]],
    zeit: 'Rennen.Lauf.zeit', amStart: 'document.getElementById("startschirm").style.display!=="none"', zaehlt: 2100 },
  pferdesport: { start: [[klick('#sport-springen'), 200], [klick('#orte button'), 2000], ['window.dispatchEvent(new KeyboardEvent("keydown",{code:"ArrowUp",key:"ArrowUp"}))', 1200]],
    zeit: 'PferdTest.zustand().t', amStart: 'PferdTest.phase()==="start"' },
  galopprennen: { ordner: 'pferdesport', start: [[klick('#sport-galopp'), 200], [klick('#orte button'), 6500]], zeit: 'RennTest.zustand().t', amStart: 'RennTest.phase()==="start"' },
  fantasiepferde: { ordner: 'pferdesport/fantasie', start: [['new Promise(r=>{const u=setInterval(()=>{if(window.Fantasiepferde){clearInterval(u);r()}},50)})', 300], [klick('#los'), 300], [klick('[data-stufe=leicht]'), 1500]], zeit: 'Fantasiepferde.ritt().uhr', amStart: 'Fantasiepferde.lage()==="stufen"' },
  hindernisrennen: { ordner: 'pferdesport', start: [[klick('#sport-hindernis'), 200], [klick('#orte button'), 6500]], zeit: 'RennTest.zustand().t', amStart: 'RennTest.phase()==="start"' },
  modenschau: { start: [['', 2500], [klick('#zu-schau'), 600], [klick('#motto-los'), 900], [klick('#fertig'), 3500]],
    zeit: 'SCHAU.test().zeit', amStart: '!document.getElementById("start").hidden', zaehlt: 2100 },
};

const LAGE = `(() => { const k = document.getElementById('pause-knopf'); if (!k || k.hidden) return { fehler: 'keine Pause-Taste' };
  const q = k.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, drunter = [];
  const da = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || !r.height || s.visibility === 'hidden') return false;
    for (let n = e; n; n = n.parentElement) if (getComputedStyle(n).opacity === '0') return false; return true; };
  for (const e of document.querySelectorAll('body *')) { if (e === k || e.contains(k) || !da(e)) continue;
    const r = e.getBoundingClientRect(); let kasten = [];
    if (/^(BUTTON|A|IMG|CANVAS|SVG)$/i.test(e.tagName)) { if (r.width < vw * 0.7 || r.height < vh * 0.6) kasten = [r]; }
    else for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); kasten.push(...g.getClientRects()); }
    if (kasten.some(b => b.right > q.left + 1 && b.left < q.right - 1 && b.bottom > q.top + 1 && b.top < q.bottom - 1)) drunter.push(e.id || String(e.className) || e.tagName); }
  const frei = [[6, 6], [58, 6], [6, 46], [58, 46]].every(([x, y]) => document.elementFromPoint(q.left + x, q.top + y) === k);
  return { ist: [q.left, q.top, q.width, q.height].map(v => Math.round(v * 10) / 10), drunter, frei, vw }; })()`;

let ws, nr = 0, fehler = 0;
const offen = new Map();
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description.split('\n')[0]);
  return r.result.value;
}
async function taste(code, key, vk) {
  for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: vk });
}
let pausenTaste = ['Space', ' ', 32];       // Blechkrawall: P
const leer = () => taste(...pausenTaste);
async function tipp(wahl) {
  const [x, y] = await js(`(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector(${JSON.stringify(wahl)}).getBoundingClientRect())`);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function lauf() {
  const nur = (process.argv[2] || '').split(',').filter(Boolean), fotos = process.argv[3];
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1), daten;
    if (p.endsWith('/')) p += 'index.html';
    try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
    a.end(daten);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-profil-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
    const ziele = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    const ausnahmen = [];
    ws.onmessage = m => { const d = JSON.parse(m.data), o = offen.get(d.id); if (d.method === 'Runtime.exceptionThrown') ausnahmen.push(d.params.exceptionDetails.exception.description.split('\n')[0]);
      if (o) { offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); } };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    for (const [name, s] of Object.entries(SPIELE)) {
      pausenTaste = s.taste || ['Space', ' ', 32];
      if (nur.length && !nur.includes(name)) continue;
      for (const [w, h] of GROESSEN) {
        const wo = name + ' ' + w + 'x' + h, rand = RAENDER[w], probleme = [];
        const sag = (was, ok, dazu) => { if (!ok) probleme.push(was + (dazu === undefined ? '' : ' (' + dazu + ')')); };
        const foto = async was => { if (fotos) fs.writeFileSync(path.join(fotos, `${name}-${was}-${w}.jpg`), Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 75 })).data, 'base64')); };
        const zeit = () => js(s.zeit), offenBild = () => js('!document.getElementById("pause").hidden');
        const beginnen = async () => { for (const [schritt, dauer] of s.start) { if (schritt) await js(schritt); await warte(dauer); } };
        // steht die Zeit, und läuft sie danach ohne Sprung weiter?
        const steht = async was => { await warte(250); const a = await zeit(); await warte(1300); const b = await zeit(); sag(was + ': Pausenbild fehlt', await offenBild()); sag(was + ': Zeit läuft weiter', Math.abs(b - a) < 0.02, b - a); return b; };
        const laeuft = async (was, vorher) => { await warte((s.zaehlt || 0) + 1500); const d = Math.abs(await zeit() - vorher); sag(was + ': Pausenbild noch da', !await offenBild()); sag(was + ': Zeit falsch', d > (s.grob ? 0.9 : 0.8) && d < 2.2, d); };
        try {
          ausnahmen.length = 0;
          await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
          await cdp('Emulation.setSafeAreaInsetsOverride', { insets: rand });
          await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/spiele/' + (s.ordner || name) + '/' + (s.frage || '') });
          await warte(700); await js('localStorage.clear()');
          sag('Taste schon auf dem Startbild', await js('document.getElementById("pause-knopf").hidden || !document.getElementById("pause-knopf").offsetParent && getComputedStyle(document.getElementById("pause-knopf")).position!=="fixed"'));
          if (s.vorher) await js(s.vorher);
          await beginnen();
          const m = await js(LAGE);
          if (m.fehler) sag(m.fehler, false);
          else {
            const soll = [s.mitte ? m.vw / 2 - 32 : rand.left + (s.darunter ? 10 : 132), rand.top + (s.darunter ? 72 : 10), 64, 52];
            sag('Lage', m.ist.every((v, i) => Math.abs(v - soll[i]) < 0.7), m.ist + ' statt ' + soll);
            const drunter = m.drunter.filter(n => n !== s.hinten); sag('darunter', !drunter.length, drunter.join()); sag('verdeckt', m.frei);
          }
          await foto('spiel');
          await tipp('#pause-knopf'); let z = await steht('Taste'); await foto('pause');
          await tipp('#pause-weiter');
          if (s.zaehlt) { await warte(400); await foto('zaehlt'); sag('zählt nicht vor', await js('document.getElementById("pause-text").textContent==="3"')); }
          await laeuft('Weiter', z);
          await leer(); z = await steht('Leertaste'); await leer(); await laeuft('Leertaste zurück', z);
          if (s.zaehlt) { await leer(); await warte(200); await leer(); await warte(500); await leer(); await steht('Leertaste beim Vorzählen'); } else { await leer(); await warte(200); }
          await tipp('#pause-zurueck'); await warte(400);
          sag('Zurück führt nicht zum Startbild', await js(s.amStart) && !await offenBild() && await js('document.getElementById("pause-knopf").hidden'));
          await beginnen(); await leer(); await warte(300); sag('zweites Spiel: Pause', await offenBild());
          await taste('Escape', 'Escape', 27); await warte(400); sag('Esc führt nicht zum Startbild', await js(s.amStart) && !await offenBild());
          sag('Fehler im Spiel', !ausnahmen.length, ausnahmen.join(' | '));
        } catch (e) { probleme.push(e.message); }
        if (probleme.length) { fehler += probleme.length; console.log('FEHLER ' + wo + ': ' + probleme.join(' | ')); } else console.log('ok     ' + wo);
      }
    }
  } finally {
    edge.kill(); server.close();
    console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
    setTimeout(() => process.exit(fehler ? 1 : 0), 300);
  }
}
lauf();
