// Spielt Ballduell in der echten Oberfläche (Edge ohne Fenster, Node ab 22) mit zwei gleichzeitigen Berührungen:
// ganze Spiele in allen neun Stufen-Kombinationen, ruhender Ballen und weitere Finger, Zurück beim Ziehen,
// der Weg Startseite > Zu zweit > Ballduell und zurück, Startseite ohne Wischen.
// Aufruf:  node werkzeuge/ballduell-oberflaeche-pruefen.js [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', json: 'application/json' };
const fotos = process.argv[2];

let ws, nr = 0, fehler = 0;
const offen = new Map(), seitenfehler = [], netz = [];
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description.split('\n')[0]);
  return r.result.value;
}
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };

// Berührungen: alle liegenden Finger werden bei jedem Ereignis mitgeschickt
const liegen = new Map();
const punkte = () => [...liegen].map(([id, p]) => ({ id, x: p[0], y: p[1] }));
async function auf(id, x, y) { liegen.set(id, [x, y]); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte() }); }
async function zieh(neu) { for (const [id, x, y] of neu) liegen.set(id, [x, y]); await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte() }); }
async function ab(id) { liegen.delete(id); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: punkte() }); }
const rechteck = s => js(`(() => { const r = document.querySelector(${JSON.stringify(s)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; })()`);
async function tipp(s) { const r = await rechteck(s); await auf(9, r.x, r.y); await warte(40); await ab(9); await warte(120); }

// Das Spiel läuft nur, wenn der Automat Bilder weiterschaltet (im Browser-Takt von 1/60 s)
const UHR = `(() => { if (!location.pathname.includes('ballduell')) return; let f = null, t = 0;
  window.requestAnimationFrame = x => { f = x; };
  window.bilder = n => { for (let i = 0; i < n && f; i++) { t += 1000 / 60; const x = f; f = null; x(t); } }; })();`;

let basis;
async function oeffne(pfad, w, h) {
  if (w) await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  liegen.clear();
  await cdp('Page.navigate', { url: basis + pfad });
  await warte(600);
}
const wo = () => js('location.pathname');
async function foto(name) {
  if (!fotos) return;
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  fs.writeFileSync(path.join(fotos, name + '.jpg'), Buffer.from(r.data, 'base64'));
}

// Testspieler am Bildschirm: zielt auf die vorausberechnete Ankunft, mit Fehler und begrenztem Tempo
const BLICK = `(() => { const z = DuellTest.zustand(); if (!z) return null; const m = DuellTest.mass(), aus = { phase: z.phase, sicht: z.punkte.links + ':' + z.punkte.rechts + ':' + z.schlaege, m: m, w: innerWidth, y: {}, an: {}, halb: {} };
  for (const s of ['links', 'rechts']) { aus.y[s] = z.y[s]; aus.halb[s] = Duell.halb(z, s);
    if (z.phase === 'flug' && (z.ball.vx < 0) === (s === 'links')) { const t = (Duell.kante(z, s) - z.ball.x) / z.ball.vx, r = Duell.WERTE.radius, l = 100 - 2 * r;
      let y = z.ball.y + z.ball.vy * t; y = (((y - r) % (2 * l)) + 2 * l) % (2 * l); aus.an[s] = r + (y > l ? 2 * l - y : y); } }
  return aus; })()`;

async function ganzesSpiel(links, rechts) {
  await tipp(`#start-schirm .platz.links [data-stufe=${links}]`);
  await tipp(`#start-schirm .platz.rechts [data-stufe=${rechts}]`);
  await tipp('#start-knopf');
  let s = await js(BLICK);
  if (!s) return { ok: false, mehr: 'Start ging nicht' };
  const x = { links: s.w * 0.07, rechts: s.w * 0.93 }, finger = { links: 50, rechts: 50 }, ziel = { links: 50, rechts: 50 }, sicht = {};
  await auf(1, x.links, 50 * s.m); await auf(2, x.rechts, 50 * s.m);
  let daneben = 0, schritte = 0, beideBewegt = 0, zufall = 7 + links.length * 31 + rechts.length;
  const rnd = () => (zufall = (zufall * 16807) % 2147483647) / 2147483647;
  for (; schritte < 9000 && s.phase !== 'ende'; schritte++) {
    for (const seite of ['links', 'rechts']) {
      if (s.an[seite] !== undefined && sicht[seite] !== s.sicht) { sicht[seite] = s.sicht; ziel[seite] = s.an[seite] + (rnd() * 2 - 1) * s.halb[seite] * 1.6; }
      finger[seite] += Math.max(-16, Math.min(16, ziel[seite] - finger[seite]));
      finger[seite] = Math.max(2, Math.min(98, finger[seite]));
    }
    await zieh([[1, x.links, finger.links * s.m], [2, x.rechts, finger.rechts * s.m]]);
    await js('bilder(12)');
    const n = await js(BLICK);
    if (!n) return { ok: false, mehr: 'Spiel abgebrochen' };
    for (const seite of ['links', 'rechts']) {
      const soll = Math.max(n.halb[seite], Math.min(100 - n.halb[seite], finger[seite]));
      if (n.phase !== 'ende' && Math.abs(n.y[seite] - soll) > 0.5) daneben++;
    }
    s = n;
  }
  await ab(1); await ab(2);
  await warte(100);
  const e = await js(`(() => ({ sichtbar: !document.getElementById('ergebnis-schirm').hidden, urteile: [...document.querySelectorAll('.urteil')].map(e => e.textContent).join(' / '),
    stand: [...document.querySelectorAll('.stand')].map(e => e.textContent).join(' / '), p: DuellTest.zustand().punkte, l: DuellTest.zustand().laengster }))()`);
  const ok = s.phase === 'ende' && e.sichtbar && Math.max(e.p.links, e.p.rechts) === 7 && /Gewonnen/.test(e.urteile) && !daneben;
  return { ok, mehr: e.stand + ', längster Ballwechsel ' + e.l + ', Schläger daneben: ' + daneben };
}

async function lauf() {
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
    if (p === '' || p.endsWith('/')) p += 'index.html';
    let daten;
    try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
    a.end(daten);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  basis = 'http://127.0.0.1:' + server.address().port + '/';
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-profil-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
    const ziele = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    ws.onmessage = m => {
      const d = JSON.parse(m.data), o = offen.get(d.id);
      if (o) { offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); }
      if (d.method === 'Runtime.exceptionThrown') seitenfehler.push(d.params.exceptionDetails.exception.description.split('\n')[0]);
      if (d.method === 'Network.requestWillBeSent' && !d.params.request.url.startsWith(basis) && !d.params.request.url.startsWith('data:')) netz.push(d.params.request.url);
    };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: UHR });
    await oeffne('index.html', 1180, 820);
    await js('localStorage.clear()');

    // 1. Weg von der Startseite bis ins Spiel und zurück, immer eine Stufe
    await oeffne('index.html');
    await tipp('a.kachel[href^="zuzweit/"]'); await warte(600);
    sag('Startseite > Zu zweit', /\/zuzweit\//.test(await wo()), await wo());
    await tipp('a.kachel[href*="ballduell"]'); await warte(600);
    sag('Zu zweit > Ballduell', /\/ballduell\/$/.test(await wo()), await wo());
    await tipp('#start-knopf'); await js('bilder(30)');
    sag('Ballduell > Spiel', await js('DuellTest.phase()') === 'spiel');
    await tipp('#ende-knopf'); await warte(300);
    sag('Zurück im Spiel > Startbild (nur eine Stufe)', /\/ballduell\/$/.test(await wo()) && await js('DuellTest.phase()') === 'start');
    await tipp('#menue-knopf'); await warte(600);
    sag('Zurück im Startbild > Zu zweit', /\/zuzweit\//.test(await wo()), await wo());
    await tipp('.zurueck-knopf'); await warte(600);
    sag('Zurück in Zu zweit > Startseite', /^\/(index\.html)?$/.test(await wo()), await wo());
    sag('Abbruch zählt nicht', await js(`localStorage.getItem('kinderspiele.ballduell.ballwechsel')`) === null);

    // 2. Finger
    await oeffne('spiele/ballduell/');
    await tipp('#start-knopf');
    const lage = () => js('({ l: DuellTest.zustand().y.links, r: DuellTest.zustand().y.rechts, m: DuellTest.mass() })');
    let m = (await lage()).m;
    const nah = (a, b) => Math.abs(a - b) < 0.5;
    await auf(1, 100, 30 * m); await auf(2, 1080, 70 * m);
    let y = await lage(); sag('zwei Finger: jeder Schläger springt zu seinem', nah(y.l, 30) && nah(y.r, 70), y.l.toFixed(1) + ' / ' + y.r.toFixed(1));
    await zieh([[1, 120, 60 * m], [2, 1060, 25 * m]]);
    y = await lage(); sag('zwei Finger ziehen gleichzeitig und unabhängig', nah(y.l, 60) && nah(y.r, 25), y.l.toFixed(1) + ' / ' + y.r.toFixed(1));
    await auf(3, 60, 90 * m);
    y = await lage(); sag('weiterer aufliegender Finger bewegt nichts', nah(y.l, 60));
    await zieh([[3, 62, 90.5 * m]]); y = await lage(); sag('wackelnder Ballen bewegt nichts', nah(y.l, 60));
    await zieh([[1, 120, 40 * m]]); await zieh([[3, 62, 80 * m]]);
    y = await lage(); sag('Ballen stört den ziehenden Finger nicht', nah(y.l, 40), y.l.toFixed(1));
    await ab(1); y = await lage(); sag('Finger weg: Schläger springt nicht zum Ballen', nah(y.l, 40), y.l.toFixed(1));
    await ab(3); await auf(4, 90, 92 * m); await auf(5, 200, 50 * m);
    await warte(250); await zieh([[5, 200, 65 * m]]);
    y = await lage(); sag('Ballen liegt zuerst: der bewegte Finger übernimmt', nah(y.l, 65), y.l.toFixed(1));
    await zieh([[5, 500, 65 * m]]); await zieh([[5, 900, 20 * m]]);
    y = await lage(); sag('Finger über die Mitte führt weiter nur seinen Schläger', nah(y.l, 20) && nah(y.r, 25));
    await ab(4); await ab(5); await ab(2);
    // Schrumpfen: gezeichnete Höhe = Trefferhöhe, bei voller und halber Größe
    const MESSE = `(() => { const z = DuellTest.zustand(), m = DuellTest.mass(), c = document.getElementById('buehne');
      const d = c.getContext('2d').getImageData(Math.round(Duell.mitteX(z, 'links') * m * c.width / innerWidth), 0, 1, c.height).data, rot = [];
      for (let i = 0; i < c.height; i++) if (Math.abs(d[4 * i] - 232) < 8 && Math.abs(d[4 * i + 1] - 85) < 8 && Math.abs(d[4 * i + 2] - 47) < 8) rot.push(i * innerHeight / c.height);
      return { bild: rot[rot.length - 1] - rot[0] + 1 + 3, treffer: 2 * Duell.halb(z, 'links') * m, groesse: z.groesse }; })()`;
    for (const [schlaege, soll, name] of [[0, 1, 'voll'], [30, 0.5, 'halb']]) {
      await js(`(() => { const z = DuellTest.zustand(); z.phase = 'pause'; z.uhr = 99; z.schlaege = ${schlaege}; bilder(150); })()`);
      const g = await js(MESSE);
      sag('Schläger ' + name + ': gezeichnet so groß wie die Trefferfläche', g.groesse === soll && Math.abs(g.bild - g.treffer) <= 3, g.bild.toFixed(0) + ' / ' + g.treffer.toFixed(0) + ' Pixel');
      await foto('schlaeger-' + name);
    }
    await js(`(() => { const z = DuellTest.zustand(); z.schlaege = 0; z.uhr = 1; bilder(150); })()`);
    // Zurück-Knopf beim Ziehen
    const k = await rechteck('#ende-knopf');
    await auf(1, 150, 60 * m); await zieh([[1, k.x, k.y]]); await ab(1);
    sag('Ziehen bis auf den Zurück-Knopf löst nichts aus', await js('DuellTest.phase()') === 'spiel');
    await auf(1, k.x, k.y); await zieh([[1, k.x, k.y + 150]]); await ab(1);
    sag('Ziehen vom Zurück-Knopf weg löst nichts aus', await js('DuellTest.phase()') === 'spiel');
    await auf(1, k.x, k.y); await warte(900); await ab(1); await warte(100);
    sag('lange aufliegende Hand auf dem Knopf löst nichts aus', await js('DuellTest.phase()') === 'spiel');
    await auf(1, 150, 60 * m); await zieh([[1, 150, 50 * m]]); await auf(9, k.x, k.y); await ab(9); await warte(100);
    sag('Berührung des Knopfs mitten im Ziehen löst nichts aus', await js('DuellTest.phase()') === 'spiel');
    await ab(1); await warte(450);
    await tipp('#ende-knopf');
    sag('bewusster Tipp auf Zurück geht zum Startbild', await js('DuellTest.phase()') === 'start' && /ballduell/.test(await wo()));

    // 3. Ganze Spiele in allen neun Kombinationen
    const STUFEN = ['leicht', 'mittel', 'schwer'];
    for (const links of STUFEN) for (const rechts of STUFEN) {
      await oeffne('spiele/ballduell/');
      const r = await ganzesSpiel(links, rechts);
      sag('ganzes Spiel ' + links + ' gegen ' + rechts, r.ok, r.mehr);
    }
    sag('längster Ballwechsel gemerkt', parseInt(await js(`localStorage.getItem('kinderspiele.ballduell.ballwechsel')`), 10) > 0);
    await warte(1000);
    await tipp('.platz.rechts .nochmal');
    sag('"Nochmal" startet neu', await js('DuellTest.phase()') === 'spiel' && await js('DuellTest.zustand().punkte.links + DuellTest.zustand().punkte.rechts') === 0);
    await oeffne('spiele/ballduell/');
    sag('Stufen je Seite gemerkt', await js(`[...document.querySelectorAll('.stufe-knopf.gewaehlt')].map(e => e.dataset.stufe).join()`) === 'schwer,schwer');

    // 4. Fenstergrößen: Fotos, Startseite ohne Wischen, alles sichtbar, hochkant
    for (const [w, h] of [[1180, 820], [844, 390], [1366, 768]]) {
      const n = w + 'x' + h;
      await oeffne('index.html', w, h);
      const s = await js(`(() => { const m = document.getElementById('menue'), alle = [...document.querySelectorAll('.kachel')], k = alle.filter(e => !e.hidden).map(e => e.getBoundingClientRect()), n = document.getElementById('neu-laden').getBoundingClientRect();
        return { anzahl: k.length, alle: alle.length, aus: alle.filter(e => e.hidden).map(e => e.textContent.trim()).join(), aussichtbar: alle.filter(e => e.hidden && e.getClientRects().length).length, rest: m.scrollHeight - m.clientHeight, reihen: new Set(k.map(r => Math.round(r.top))).size, breite: Math.round(k[0].width),
          draussen: k.filter(r => r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).length, verdeckt: k.filter(r => r.right > n.left && r.left < n.right && r.bottom > n.top && r.top < n.bottom).length }; })()`);
      sag(n + ' Startseite: ' + s.anzahl + ' Kacheln ohne Wischen', s.alle === 13 && (s.aus === '' || s.aus === 'Liederheft') && !s.aussichtbar && s.anzahl === (s.aus ? 12 : 13) && s.rest <= 0 && s.reihen === 2 && !s.draussen && !s.verdeckt, JSON.stringify(s));
      await foto(n + '-1-startseite');
      await oeffne('zuzweit/'); await foto(n + '-2-zuzweit');
      await oeffne('spiele/ballduell/');
      const drin = `[...document.querySelectorAll('.schirm:not([hidden]) button, .schirm:not([hidden]) a, .schirm:not([hidden]) h1, .schirm:not([hidden]) h2, .schirm:not([hidden]) p, .stand')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5); }).map(e => e.textContent.trim().slice(0, 20)).join()`;
      let raus = await js(drin); sag(n + ' Startbild: alles sichtbar', !raus, raus);
      await foto(n + '-3-startbild');
      await tipp('#start-knopf'); await js('bilder(20)'); await foto(n + '-4-spiel-anfang');
      await js('bilder(100)'); await foto(n + '-5-spiel');
      await js(`(() => { const z = DuellTest.zustand(); z.punkte.links = 6; z.punkte.rechts = 4; z.laengster = 12; z.phase = 'flug'; z.ball = { x: 3, y: 5, vx: 400, vy: 0 }; z.ball.x = z.breite - 3; DuellTest.zustand().y.rechts = 80; })()`);
      await js('bilder(10)'); await warte(1100);
      raus = await js(drin); sag(n + ' Ergebnis: alles sichtbar', await js('DuellTest.phase()') === 'ergebnis' && !raus, raus);
      await foto(n + '-6-ergebnis');
      await tipp('#zurueck-knopf');
      sag(n + ' Zurück aus dem Ergebnis > Startbild', await js('DuellTest.phase()') === 'start');
    }
    await oeffne('spiele/ballduell/', 820, 1180);
    sag('hochkant: Hinweis zum Querhalten', await js(`!document.getElementById('quer-hinweis').hidden`));
    sag('keine Fehler auf den Seiten', !seitenfehler.length, seitenfehler.join('; '));
    sag('keine Zugriffe nach außen', !netz.length, netz.join(', '));
  } catch (e) { sag('AUSNAHME', false, e.stack); } finally {
    edge.kill(); server.close();
    console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
    setTimeout(() => process.exit(fehler ? 1 : 0), 300);
  }
}
lauf();
