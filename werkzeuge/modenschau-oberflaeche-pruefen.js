// Spielt die Modenschau in der echten Oberfläche (Edge ohne Fenster): alle drei Stufen perfekt, dazu Zurück, Pause, Lookbook und alte Looks. Für alle Mottos auf iPad quer, Handy quer und PC:
// Knöpfe verdecken die Figur nicht, nichts ragt aus dem Bild. Braucht Node ab 22 und Edge.
// Ein Wächter prüft in jedem Bild des Laufs: Figur nie gedreht, gespiegelt oder gestaucht (nur leichte Neigung),
// Kopf und Füße im Bild, kein sichtbarer Bildpunkt über einem Knopf.
// Aufruf:  node werkzeuge/modenschau-oberflaeche-pruefen.js [Ordner für Bildschirmfotos] -> "GESAMT: OK"
// Schneller in drei Teilen gleichzeitig: Umgebungsvariable TEIL=a, TEIL=b oder TEIL=c (ohne: alles nacheinander).
// Live prüfen: Umgebungsvariable LIVE=https://…/ setzen (der Vergleich mit 1.4 bleibt lokal gezeichnet).
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn, execFileSync } = require('child_process');
const wurzel = path.join(__dirname, '..');
const fotos = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'ms-fotos-'));
fs.mkdirSync(fotos, { recursive: true });
const teil = t => !process.env.TEIL || process.env.TEIL === t;
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
// Stand vor dem Spiel (Version 1.4) zum Vergleich alter Looks
const ALT = '836b620';
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', json: 'application/json' };
const server = http.createServer((q, a) => {
  let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
  if (p.endsWith('/')) p += 'index.html';
  let daten;
  try {
    if (p.startsWith('alt/')) daten = execFileSync('git', ['show', ALT + ':' + p.slice(4)], { cwd: wurzel, maxBuffer: 3e7 });
    else daten = fs.readFileSync(path.join(wurzel, p));
  } catch (e) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
  a.end(daten);
});

let ws, nr = 0, fehler = 0;
const offen = new Map(), konsole = [];
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description + ' in ' + ausdruck.slice(0, 80));
  return r.result.value;
}
async function bis(ausdruck, was, ms) {
  for (const ende = Date.now() + (ms || 20000); Date.now() < ende; await warte(100)) if (await js(ausdruck)) return;
  throw new Error('Zeit abgelaufen: ' + was);
}
async function groesse(w, h) { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await warte(350); }
async function foto(name) {
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  fs.writeFileSync(path.join(fotos, name + '.jpg'), Buffer.from(r.data, 'base64'));
}
async function laden(url) {
  await cdp('Page.navigate', { url });
  await warte(300);
  await bis('document.readyState==="complete" && !!document.getElementById("zu-gestalten") && !document.getElementById("zu-gestalten").disabled', 'Start ' + url);
}
const klick = id => js(`document.getElementById('${id}').click()`);
const beginnen = async stufe => { await js(`document.querySelector('[data-stufe=${stufe}]').click()`); await klick('zu-schau'); };

// Zieht den Look in der Oberfläche an, wie es ein Kind tun würde: Reiter, Kachel, Farbpunkt.
const ANZIEHEN = `window.anziehen = z => {
  const L = ATELIER.L, knopf = (wo, text) => [...document.querySelectorAll(wo)].find(k => k.textContent === text);
  const REITER = { frisur: 'Frisur', kopfschmuck: 'Kopf', oberteil: 'Oberteil', unterteil: 'Unterteil', kleid: 'Kleid', schuhe: 'Schuhe', brille: 'Extras', kette: 'Extras', ohrringe: 'Extras', ruecken: 'Extras', tasche: 'Extras' };
  document.querySelector('[data-bereich=anziehen]').click();
  L.GRUPPEN.forEach(g => {
    if (!z[g]) return;
    const T = L.teilVon[z[g]];
    knopf('#reiter button', REITER[g]).click();
    if (REITER[g] === 'Extras') {
      const m = (TEILE.find(t => t[1] === T.name && t[0] === g)[3] || {}).sorte, n = { brille: m, kette: m }[g] || g;
      const e = document.querySelector('[data-klappe=' + n + ']');
      if (e.getAttribute('aria-expanded') !== 'true') e.click();
    } else document.querySelector('#sorten button').click();
    const k = [...document.querySelectorAll('.teil[data-gruppe=' + g + ']')].find(k => k.textContent === T.name);
    if (k.getAttribute('aria-pressed') !== 'true') k.click();
    const f = knopf('#farbreihe .farbe', L.farbe[z[g]]);
    if (f) f.click();
  });
  document.querySelector('[data-bereich=schminken]').click();
  L.ARTEN.forEach(a => {
    if (!z[a].farbe) return;
    knopf('#reiter button', SCHMINKE.ARTEN[a].name).click();
    knopf('#auswahl .farbe', SCHMINKE.farbe(a, z[a].farbe)[1]).click();
    knopf('#staerken button', ['zart', 'mittel', 'kräftig'][z[a].staerke]).click();
  });
  document.querySelector('[data-bereich=anziehen]').click();
};
window.musterFuer = () => { const r = SCHAU.test().runde, L = ATELIER.L;
  for (let i = 0; i < 4000; i++) { const a = L.aufgabe(r.motto, r.stufe);
    if (r.wuensche.every(w => L.erfuellt(w, a.muster))) return a.muster; }
  return null; };
// Tippt jede Pose genau im Takt
window.spielen = () => { const erledigt = new Set(); const tick = () => {
  const t = SCHAU.test(); if (!t.lauf) return; if (!t.lauf.plan) return requestAnimationFrame(tick);
  t.lauf.plan.posen.forEach((p, i) => {
    const k = t.lauf.knoepfe[p.spur], e = typ => k.dispatchEvent(new PointerEvent(typ, { pointerId: 1, bubbles: true, cancelable: true }));
    if (!erledigt.has(i) && t.zeit >= p.zeit - 0.012) { erledigt.add(i); e('pointerdown'); if (!p.halten) e('pointerup'); }
    if (p.halten && !erledigt.has('l' + i) && t.zeit >= p.zeit + p.halten) { erledigt.add('l' + i); e('pointerup'); }
  });
  requestAnimationFrame(tick); }; tick(); };
window.ausserhalb = wo => [...document.querySelectorAll(wo)].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map(e => e.id || e.className || e.tagName);
// Springt im Lauf an die Stelle t (Sekunden)
window.springen = t => { const l = SCHAU.test().lauf; l.t0 -= t - SCHAU.test().zeit; };
// Schaut bei jedem Bild auf die Figur: Form (auch jeder Knochen der Gelenke), Lage zum Bildschirm und zu den
// Knöpfen (nach den sichtbaren Bildpunkten) und ob der aufgesetzte Fuß beim Gehen stehen bleibt
window.waechter = () => {
  const w = window.wache = { bilder: 0, gang: 0, form: 0, rand: 0, knopf: 0, neigung: 0, knochen: 0, nah: 0, links: 0, rechts: 0, hand: 0, bein: 0, huefte: 0,
    rutsch: 0, fussbilder: 0, schritte: 0, ueber: [0, 0, 0, 0], licht: false, glitzer: 0, dunkel: 0 };
  const klein = document.createElement('canvas'); klein.width = 162; klein.height = 206;
  const kg = klein.getContext('2d', { willReadFrequently: true });
  let fest = null, punkte = null, anker = {};
  const tick = () => {
    const t = SCHAU.test(); if (window.wache !== w || !t.lauf) return;
    requestAnimationFrame(tick);
    const h = document.getElementById('lauf-huelle'), c = document.getElementById('lauf-figur'), gl = document.getElementById('lauf-gang');
    const l = t.lauf;
    if (!l.plan || h.style.visibility === 'hidden' || !h.style.transform) return;
    const H = new DOMMatrix(getComputedStyle(h).transform), geht = !gl.hidden && !!l.knochen, bild = geht ? gl : c;
    const M = new DOMMatrix(getComputedStyle(bild).transform);
    w.bilder++; if (geht) w.gang++;
    if (Math.abs(M.a - M.d) > 1e-4 || Math.abs(M.b + M.c) > 1e-4 || Math.abs(M.a * M.a + M.b * M.b - 1) > 1e-3 || Math.abs(H.a - H.d) > 1e-4 || H.a <= 0 || H.b || H.c || !H.is2D || !M.is2D) w.form++;
    w.neigung = Math.max(w.neigung, Math.abs(Math.atan2(M.b, M.a) * 180 / Math.PI));
    // Sichtbare Bildpunkte: links und rechts je Zeile (bei der gehenden Figur in jedem Bild neu)
    if (geht || !punkte) {
      kg.clearRect(0, 0, 162, 206); kg.drawImage(bild, 0, 0, 162, 206);
      const d = kg.getImageData(0, 0, 162, 206).data; punkte = [];
      for (let y = 0; y < 206; y++) { let a = -1, b = -1; for (let x = 0; x < 162; x++) if (d[(y * 162 + x) * 4 + 3] > 40) { if (a < 0) a = x; b = x; }
        if (a >= 0) punkte.push([a / 162, y / 206], [(b + 1) / 162, y / 206]); }
    }
    const r = h.getBoundingClientRect(), bw = bild.offsetWidth, bh = bild.offsetHeight, s = r.width / h.offsetWidth;
    const links = r.left + bild.offsetLeft * s;
    const k = [...document.querySelectorAll('.takt, #lauf .leiste .zurueck-knopf')].map(e => e.getBoundingClientRect());
    let raus = false, drauf = false;
    for (const [u, v] of punkte) {
      const x = links + u * bw * s, y = r.top + v * bh * s;
      if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) raus = true;
      // um wie viel Punkte höchstens: links, oben, rechts, unten
      w.ueber = [Math.max(w.ueber[0], -x), Math.max(w.ueber[1], -y), Math.max(w.ueber[2], x - innerWidth), Math.max(w.ueber[3], y - innerHeight)];
      if (k.some(q => x > q.left && x < q.right && y > q.top && y < q.bottom)) drauf = true;
    }
    if (raus) w.rand++; if (drauf) w.knopf++;
    if (geht) {
      // Kein Knochen spiegelt oder staucht: Rumpf und Kopf starr, Arme und Beine nur wenig gestreckt
      l.knochen.forEach((m, i) => {
        const det = m[0] * m[3] - m[1] * m[2], quer = Math.hypot(m[1], m[3]);
        let ok = det > 0;
        if (i < 3) ok = ok && Math.abs(det - 1) < 1e-6 && Math.abs(Math.atan2(m[2], m[0])) < 14 * Math.PI / 180;
        else if (i === 11 || i === 14) ok = ok && m[0] === 1 && !m[1] && !m[2] && m[3] > 0.7 && m[3] < 1.3;
        else if (i !== 5 && i !== 8 && i !== 15) ok = ok && det > 0.65 && det < 1.3 && quer < 1.3;
        else ok = ok && Math.abs(det - 1) < 1e-6;
        if (!ok) w.knochen++;
      });
      // Aufgesetzter Fuß: Sohlenpunkt unter dem Knöchel in Bildschirmpunkten, je Schritt verglichen.
      // Anfang und Ende des Gangs (Anlaufen, Beisetzen) zählen nicht.
      const b = l.stellung.ph + 3; // Schlag des gezeichneten Bildes, nicht die Uhr beim Messen
      if (b >= 3.5 && b <= 10) {
        const schritt = Math.min(6, Math.floor(b - 3)), seite = schritt % 2 ? 1 : -1, m = l.knochen[seite < 0 ? 11 : 14];
        const X = 648 + seite * 50, Y = GANG.SOHLE;
        const gx = links + (m[0] * X + m[1] * Y + m[4]) / GANG.BREITE * bw * s, gy = r.top + (m[2] * X + m[3] * Y + m[5] - GANG.OBEN) / GANG.HOCH * bh * s;
        if (!anker[schritt]) { anker[schritt] = [gx, gy]; w.schritte++; }
        else { w.rutsch = Math.max(w.rutsch, Math.hypot(gx - anker[schritt][0], gy - anker[schritt][1])); w.fussbilder++; }
      }
      w.links = Math.min(w.links, l.pose.s); w.rechts = Math.max(w.rechts, l.pose.s);
      w.hand = Math.max(w.hand, Math.abs(l.pose.a)); w.bein = Math.max(w.bein, Math.abs(l.pose.v)); w.huefte = Math.max(w.huefte, Math.abs(l.pose.h));
    }
    w.nah = Math.max(w.nah, l.blick.nah);
    if (document.getElementById('scheinwerfer').classList.contains('an')) w.licht = true;
    w.glitzer = Math.max(w.glitzer, document.getElementById('glitzer').children.length);
    w.dunkel = Math.max(w.dunkel, +document.getElementById('dunkel').style.opacity);
  }; tick(); };`;

const GROESSEN = [['ipad', 1180, 820], ['handy', 844, 390], ['pc', 1920, 1080]];
function wacheSag(name, w) {
  sag(name + ': nie gedreht, gespiegelt oder gestaucht (Figur und Gelenke)', w.bilder > 100 && w.gang === w.bilder && !w.form && !w.knochen && w.neigung < 0.01,
    w.bilder + ' Bilder mit Gelenken ' + w.gang + ', falsch ' + w.form + ', falsche Knochen ' + w.knochen);
  sag(name + ': Kopf und Füße immer im Bild, kein Knopf verdeckt', !w.rand && !w.knopf, 'außerhalb ' + w.rand + ' (' + w.ueber.map(x => Math.round(x)).join('/') + '), über Knopf ' + w.knopf);
}
const zumLaufsteg = async () => { await klick('fertig'); await bis('!!(SCHAU.test().lauf && SCHAU.test().lauf.plan)', 'Lauf startet'); };
const bilderDa = () => bis('[...document.images].every(i => !i.getAttribute("src") || (i.complete && i.naturalWidth))', 'Hintergrund');

async function lauf() {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = 'http://127.0.0.1:' + server.address().port + '/';
  const seite = process.env.LIVE || basis;
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'ms-edge-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    const portDatei = path.join(profil, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portDatei); i++) await warte(100);
    await warte(300);
    const port = fs.readFileSync(portDatei, 'utf8').split('\n')[0];
    const ziele = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener('open', r));
    ws.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      if (m.id) { const o = offen.get(m.id); offen.delete(m.id); if (m.error) o.schlecht(new Error(m.error.message)); else o.gut(m.result); }
      else if (m.method === 'Runtime.exceptionThrown') konsole.push(m.params.exceptionDetails.exception.description);
    });
    await cdp('Runtime.enable'); await cdp('Page.enable');
    await groesse(1180, 820);

    const GROSS = 'Object.assign(ATELIER.L.leer(), { kleid: "kleid-winterball--rot.webp", kopfschmuck: "kopf-cowboyhut-braun.webp", tasche: "acc-handtasche-rot.webp", frisur: "frisur-flechtzoepfe-braun.webp" })';
    if (teil('a')) {
    // ---- Alte Looks: mit Version 1.4 und jetzt gleich gezeichnet ----
    const ALTE = [{ nr: 1, look: { kleid: 'kleid-gala-rot.webp', frisur: 'frisur-locken-rot--blond.webp', schuhe: 'schuhe-pumps-rot--gold.webp', lippen: { farbe: 'kirschrot', staerke: 2 } } },
      { nr: 2, look: { oberteil: 'oberteil-lederjacke--rosa.webp', unterteil: 'unterteil-jeans-blau.webp', schuhe: 'schuhe-cowboystiefel-braun.webp', kopfschmuck: 'kopf-cowboyhut-braun.webp', tasche: 'acc-handtasche-rot.webp', frisur: 'frisur-flechtzoepfe-braun.webp', lid: { farbe: 'smaragd', staerke: 1 } } }];
    const zeichnung = async (url, ohneGelenke) => {
      // Ohne WebGL steht die Figur in der gemalten Haltung wie bis 2.1, das lässt sich Punkt für Punkt vergleichen
      const aus = ohneGelenke && await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'const a = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (n) { return n === "webgl" ? null : a.apply(this, arguments); };' });
      await laden(url);
      if (aus) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: aus.identifier });
      await js(`localStorage.setItem('kinderspiele.modenschau.looks', ${JSON.stringify(JSON.stringify(ALTE))})`);
      await klick('zu-lookbook'); await warte(2500);
      return js('[...document.querySelectorAll("#kacheln canvas")].map(c => c.toDataURL())');
    };
    const alt = await zeichnung(basis + 'alt/spiele/modenschau/index.html');
    const neu = await zeichnung(seite + 'spiele/modenschau/index.html', true), stand = await zeichnung(seite + 'spiele/modenschau/index.html');
    // Seit 2.2 fehlen in den Haarbildern feine Reste der Schulterlinie, deshalb dürfen einzelne Bildpunkte abweichen
    const anders = await js(`Promise.all(${JSON.stringify(alt.map((a, i) => [a, neu[i]]))}.map(async p => { const d = await Promise.all(p.map(async u => { const b = new Image(); b.src = u; await b.decode();
      const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }));
      let n = 0; for (let i = 0; i < d[0].length; i += 4) if ([0, 1, 2, 3].some(k => Math.abs(d[0][i + k] - d[1][i + k]) > 40)) n++; return n / (d[0].length / 4); }))`);
    sag('alte Looks sehen aus wie in 1.4', alt.length === 2 && alt[0].length > 20000 && anders.every(n => n < 0.002), anders.map(n => (n * 100).toFixed(3) + ' %').join(', '));
    sag('Lookbook zeigt die alten Looks in der natürlichen Haltung', stand.length === 2 && stand.every((b, i) => b !== neu[i] && b.length > 20000));
    await js('localStorage.clear()');

    await laden(seite + 'spiele/modenschau/index.html');
    await js(ANZIEHEN);
    for (const [n, w, h] of GROESSEN) { await groesse(w, h); await warte(500); await foto('start-' + n); sag(n + ': Startbild passt', !(await js('ausserhalb("#start button")')).length); }
    await groesse(1180, 820);
    sag('kein Hintergrund geladen, bevor ein Motto feststeht', !(await js('performance.getEntriesByType("resource").some(e => e.name.includes("laufsteg/"))')));

    // Nie zweimal hintereinander dieselbe Szenerie: nach "Zurück", nach dem Neuziehen und nach neuem Öffnen
    const folge = [];
    for (let i = 0; i < 12; i++) {
      folge.push(...await js(`(() => { const l = [], m = () => l.push(SCHAU.test().runde.motto), k = i => document.getElementById(i).click();
        for (let n = 0; n < 25; n++) { k('zu-schau'); m(); if (n % 3 === 0) { k('motto-ziehen'); m(); } if (n % 4 === 0) { k('neues-motto'); m(); }
          document.querySelector('#motto .zum-start').click(); } return l; })()`));
      await laden(seite + 'spiele/modenschau/index.html');
    }
    sag('Szenerie nie zweimal hintereinander (auch nach neuem Öffnen), alle kommen vor', folge.every((m, i) => !i || m !== folge[i - 1]) && new Set(folge).size === await js('ATELIER.L.MOTTOS.length'), folge.length + ' gezogen');
    await js('localStorage.setItem("kinderspiele.modenschau.mottos", "quatsch")'); await laden(seite + 'spiele/modenschau/index.html');
    await klick('zu-schau'); sag('unbekannter gespeicherter Wert stört nicht', await js('!!SCHAU.test().runde.motto')); await js('document.querySelector("#motto .zum-start").click()');
    await js(ANZIEHEN);

    // Freies Gestalten merken
    await klick('zu-gestalten');
    await js('anziehen(Object.assign(ATELIER.L.leer(), { kleid: "kleid-sommer-koralle.webp" }))');
    await js('document.querySelector("#gestalten .zurueck").click()');
    const freiVorher = await js('JSON.stringify(ATELIER.look())');

    // ---- Alle Mottos auf allen Größen ----
    await beginnen('meister');
    const ids = await js('ATELIER.L.MOTTOS.map(m => m.id)');
    for (const [n, w, h] of [...GROESSEN, ['flach', 667, 331]]) {
      await groesse(w, h); let schlecht = [];
      for (const id of ids) { await js(`SCHAU.motto('${id}')`); schlecht = schlecht.concat(await js('(e => e.scrollHeight > e.clientHeight + 1 ? [document.getElementById("motto-name").textContent] : [])(document.getElementById("motto-karte"))'), await js('ausserhalb("#motto-karte, #motto-karte button")')); }
      sag(n + ': Mottokarte passt mit fünf Wünschen', !schlecht.length, schlecht.join());
    }
    for (const [i, id] of ids.entries()) {
      await groesse(1180, 820);
      if (i) await klick('neues-motto');
      await js(`SCHAU.motto('${id}')`); await klick('motto-los');
      await js(`(() => { const L = ATELIER.L; let a; const bunt = ${i}; for (let k = 0; k < 300; k++) { a = L.aufgabe('${id}', 'schwer'); if (L.getragen(a.muster).length >= 5) break; } anziehen(a.muster); })()`);
      await zumLaufsteg(); await bilderDa();
      await js('springen(14)');
      for (const [n, w, h] of GROESSEN) {
        await groesse(w, h); await warte(500);
        const r = await js(`(() => { const f = document.getElementById('lauf-huelle').getBoundingClientRect();
          const k = [...document.querySelectorAll('.takt')].map(e => e.getBoundingClientRect());
          return { frei: k.every(b => b.right <= f.left + 2 || b.left >= f.right - 2), drin: !ausserhalb('.takt, #lauf .leiste .zurueck-knopf').length, kopf: f.top, h: f.height }; })()`);
        sag(n + ' ' + id + ': Knöpfe neben der Figur, alles im Bild', r.frei && r.drin && r.kopf >= 0 && r.h > h * 0.55, Math.round(r.h / h * 100) + ' % Höhe');
        await foto(n + '-' + id);
      }
      await js('springen(SCHAU.test().lauf.plan.dauer + 1)');
      await bis('!document.getElementById("jury").hidden', 'Jury');
    }
    await groesse(1180, 820);
    await js('document.querySelector("#jury .zum-start").click()');
    sag('Zurück aus dem Ergebnis: Startbild, freies Gestalten unverändert', await js('!document.getElementById("start").hidden && JSON.stringify(ATELIER.look())') === freiVorher);

    // ---- Mützen liegen über den Haaren: alle Frisuren mit allen Mützen, neben der Mütze schaut kein Haar heraus ----
    const haare = await js(`(() => { const L = ATELIER.L, liste = TEILE, raus = [], F = liste.filter(t => t[0] === 'frisur'), M = liste.filter(t => t[3] && t[3].art === 'muetze');
      const breite = (b, s) => { const c = document.createElement('canvas'); c.width = 432; c.height = 576; const g = c.getContext('2d'); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, 432, 160).data, l = [];
        for (let y = 0; y < 160; y++) { let w = 215; while (w > 0 && d[(y * 432 + (s < 0 ? 215 - w : 216 + w)) * 4 + 3] < 90) w--; l.push(w); } return l; };
      M.forEach(m => F.forEach(f => { const e = ATELIER.lagen(Object.assign(L.leer(), { frisur: f[2], kopfschmuck: m[2] }), 3), haar = e.find(x => x.art === 'haar').bild, kopf = e.find(x => x.art === 'kopf').bild;
        [-1, 1].forEach(s => { const h = breite(haar, s), k = breite(kopf, s); let rand = 0; if (k.some((w, y) => w > 20 && h[y] > (rand = Math.max(rand, w)) + 2)) raus.push(m[1] + '/' + f[1]); }); }));
      return { zahl: M.length * F.length, raus }; })()`);
    sag('Mützen liegen über den Haaren (alle Frisuren)', haare.zahl >= 27 && !haare.raus.length, haare.zahl + ' geprüft ' + haare.raus.join());
    }

    if (teil('b')) {
    if (process.env.TEIL) { await laden(seite + 'spiele/modenschau/index.html'); await js(ANZIEHEN); }
    // ---- Posen und Schluss mit weitem Kleid, großem Hut und Tasche, auf allen Größen ----
    // Dasselbe mit den größten Teilen hinter und vor der Figur (Umhang oder Flügel, Dreispitz, Federboa, Laterne)
    const NEU = f => 'Object.assign(ATELIER.L.leer(), { oberteil: "oberteil-bluse-smaragd.webp", unterteil: "unterteil-jeans-blau.webp", schuhe: "schuhe-lackstiefel-schwarz.webp", ruecken: "' + f + '", kopfschmuck: "kopf-dreispitz.webp", kette: "acc-federboa-weiss--rot.webp", ohrringe: "acc-creolen.webp", brille: "acc-maske-blau.webp", tasche: "acc-laterne.webp", frisur: "frisur-locken-rot.webp" })';
    // Der Ablauf ist zufällig; in etwa 3 von 100 fehlt eine der unten getippten Posen (kurz, kurz, halten, viermal kurz).
    // Solche Abläufe würfelt die Prüfung neu, sonst bricht sie ohne Fehler im Spiel ab.
    await js(`{ const L = ATELIER.L, echt = L.ablauf; L.ablauf = (...a) => { for (;;) { const plan = echt(...a); let i = -1; if (a[0] !== 'schwer') return plan;
      if ([false, false, true, false, false, false, false].every(h => (i = plan.posen.findIndex((p, j) => j > i && !!p.halten === h)) >= 0)) return plan; } }; }`);
    for (const [n, w, h, look] of [...GROESSEN.map(g => [...g, GROSS]), ['ipad-umhang', 1180, 820, NEU('acc-umhang-schwarz--weinrot.webp')], ['handy-schmetterling', 844, 390, NEU('acc-schmetterling-blau.webp')]]) {
      await groesse(w, h);
      await beginnen('schwer'); await klick('motto-los');
      await js('anziehen(' + look + ')');
      await zumLaufsteg(); await bilderDa(); await js('waechter()');
      // Tippt die nächste Pose der gewünschten Art (vorher an ihren Zeitpunkt springen); halten = gedrückt lassen
      await js(`window.naechste = halten => { const l = SCHAU.test().lauf, i = l.plan.posen.findIndex(p => p.zustand === 'offen' && !!p.halten === halten && p.zeit > SCHAU.test().zeit);
        const p = l.plan.posen[i], k = l.knoepfe[p.spur]; springen(p.zeit - 0.01);
        k.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true, cancelable: true }));
        if (!halten) k.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
        window.gehalten = k; return true; }`);
      await js('naechste(false)'); await warte(250); await js('naechste(false)'); await warte(600); await foto(n + '-seitschritt-rechts');
      await js('naechste(true)'); await warte(900); await foto(n + '-halten');
      await warte(500); await js('gehalten.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }))');
      await warte(700); await foto(n + '-losgelassen');
      for (let i = 0; i < 4; i++) { await js('naechste(false)'); await warte(200); }
      await warte(500); await foto(n + '-seitschritt-links');
      await js('springen(SCHAU.test().lauf.plan.zurueck + 0.2)'); await warte(1000); await foto(n + '-schluss');
      await js('springen(SCHAU.test().lauf.plan.dauer + 0.2)'); await warte(150); await foto(n + '-licht-aus');
      const wache = await js('wache');
      wacheSag(n + ' Posen', wache);
      sag(n + ': vier Posen (Hüfte, Seitschritt links und rechts, Hand, Bein), näher, Scheinwerfer, Glitzer, Licht aus',
        wache.links < -0.7 && wache.rechts > 0.7 && wache.huefte > 0.7 && wache.hand > 0.7 && wache.bein > 0.7 && wache.nah > 0.7 && wache.licht && wache.glitzer > 3 && wache.dunkel > 0.5, JSON.stringify(wache));
      await bis('!document.getElementById("jury").hidden', 'Jury');
      await js('document.querySelector("#jury .zum-start").click()');
    }

    // ---- Weites Kleid: ein ganzer Lauf in echter Zeit ----
    await groesse(1180, 820);
    await beginnen('mittel'); await klick('motto-los');
    await js('anziehen(' + GROSS + ')');
    await zumLaufsteg(); await js('waechter()'); await js('spielen()');
    await bis('!document.getElementById("jury").hidden', 'Jury', 60000);
    wacheSag('weites Kleid, ganzer Lauf', await js('wache'));
    await js('document.querySelector("#jury .zum-start").click()');

    }

    if (teil('c')) {
    if (process.env.TEIL) { await laden(seite + 'spiele/modenschau/index.html'); await js(ANZIEHEN); }
    // ---- Alle Stufen perfekt, in echter Zeit ----
    for (const [stufe, name, wuensche] of [['mittel', 'Leicht', 2], ['schwer', 'Mittel', 4], ['meister', 'Schwer', 5]]) {
      await groesse(1180, 820);
      await beginnen(stufe);
      await bilderDa(); await foto('motto-' + stufe);
      {
        const a = await js('SCHAU.test().runde.motto'); await klick('motto-ziehen');
        sag(name + ': einmal neu ziehen, ' + wuensche + ' Wünsche', await js(`SCHAU.test().runde.motto !== '${a}' && document.getElementById('motto-ziehen').hidden && document.querySelectorAll('#motto-wuensche li').length === ${wuensche}`));
      }
      await klick('motto-los');
      sag(stufe + ': Wünsche beim Gestalten sichtbar, Zufall ausgeblendet', await js('!document.getElementById("aufgabe").hidden && document.getElementById("zufall").hidden && !document.querySelector("#aufgabe .ok")'));
      await js('anziehen(musterFuer())');
      sag(stufe + ': alle Wünsche abgehakt', await js('document.querySelectorAll("#aufgabe .ok").length === SCHAU.test().runde.wuensche.length'));
      for (const [n, w, h] of GROESSEN) { await groesse(w, h); await warte(400); await foto('gestalten-' + stufe + '-' + n); sag(n + ' ' + stufe + ': Gestalten passt', !(await js('ausserhalb("#gestalten .leiste button, #aufgabe span, .tafel")')).length); }
      await groesse(1180, 820);
      await zumLaufsteg(); await js('waechter()'); await js('spielen()');
      await warte(2500); await foto('gang-' + stufe + '-hinten');
      await warte(1500); await foto('gang-' + stufe + '-mitte');
      await warte(8000); await foto('lauf-' + stufe);
      await bis('!document.getElementById("jury").hidden', 'Jury', 45000);
      const g = await js('wache');
      wacheSag(stufe + ' ganzer Lauf', g);
      sag(stufe + ': aufgesetzter Fuß rutscht nicht', g.schritte === 7 && g.fussbilder > 80 && g.rutsch < 1.5, g.schritte + ' Schritte, ' + g.fussbilder + ' Bilder, höchstens ' + g.rutsch.toFixed(2) + ' Punkte');
      await warte(5000);
      const e = await js('({ e: SCHAU.test().runde.ergebnis, s: SCHAU.test().runde.stand })');
      sag(stufe + ': perfekter Lauf gibt 30 von 30', e.e.summe === 30, JSON.stringify(e.e.punkte) + ' ' + JSON.stringify(e.s));
      sag(stufe + ': Krone und Bestwert', await js(`document.querySelector('.krone').textContent === '♛' && localStorage.getItem('kinderspiele.modenschau.rekord.${stufe}') === '30'`));
      for (const [n, w, h] of GROESSEN) { await groesse(w, h); await warte(600); await foto('jury-' + stufe + '-' + n); const a = await js('ausserhalb(".juror, .juror p, .jury-knoepfe button, #jury-fazit")'); sag(n + ' ' + stufe + ': Jury passt', !a.length, a.join()); }
      await klick('speichern-spiel');
      sag(stufe + ': Ins Lookbook', await js('document.getElementById("spiel-meldung").textContent === "Gespeichert!"'));
      // Derselbe Knopf öffnet jetzt das Lookbook, ohne noch einmal zu speichern; "Zurück" führt zum Ergebnis
      for (const [n, w, h] of GROESSEN) { await groesse(w, h); await warte(300); await foto('jury-anzeigen-' + stufe + '-' + n); sag(n + ' ' + stufe + ': Knopf "Lookbook anzeigen" passt', await js('document.getElementById("speichern-spiel").textContent === "Lookbook anzeigen"') && !(await js('ausserhalb(".jury-knoepfe button, .juror")')).length); }
      const zahl = 'JSON.parse(localStorage.getItem("kinderspiele.modenschau.looks")).length', vorher = await js(zahl);
      await klick('speichern-spiel');
      sag(stufe + ': Lookbook offen, nichts doppelt', await js('!document.getElementById("lookbook").hidden && document.querySelectorAll("#kacheln .kachel").length') === vorher && await js(zahl) === vorher);
      await js('document.querySelector("#kacheln .kachel").click()'); await js('document.querySelector("#schau .zurueck").click()');
      await js('document.querySelector("#lookbook .zurueck").click()');
      sag(stufe + ': Zurück aus dem Lookbook -> Ergebnis', await js('!document.getElementById("jury").hidden && document.querySelectorAll(".juror").length === 3 && document.getElementById("speichern-spiel").textContent === "Lookbook anzeigen"'));
      // Nochmal laufen, dann Pause und Zurück
      await groesse(1180, 820);
      await klick('nochmal'); await bis('!!(SCHAU.test().lauf && SCHAU.test().lauf.plan)', 'nochmal');
      await warte(1500);
      await js(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))`);
      await warte(300); const t1 = await js('SCHAU.test().zeit'); await warte(1500); const t2 = await js('SCHAU.test().zeit');
      await js(`delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))`);
      sag(stufe + ': im Hintergrund steht der Takt', Math.abs(t2 - t1) < 0.05 && await js('!document.getElementById("pause").hidden'), (t2 - t1).toFixed(2) + ' s');
      await klick('pause-weiter'); await warte(2100 + 1200);   // zählt 3, 2, 1
      sag(stufe + ': Weiter läuft', await js('SCHAU.test().zeit') > t2 + 0.6);
      await js('document.querySelector("#lauf .zum-start").click()');
      sag(stufe + ': Zurück aus dem Lauf -> Startbild mit Stufe und Bestwert', await js(`!SCHAU.test().lauf && !document.getElementById("start").hidden && document.getElementById('bestwert').textContent === 'Bestwert 30 von 30' && document.querySelector('#stufen [aria-pressed=true]').textContent === '${name}'`));
    }
    // ---- Ohne WebGL läuft die Schau wie in 1.7 ----
    await js('window.alteArt = HTMLCanvasElement.prototype.getContext');
    await laden(seite + 'spiele/modenschau/index.html');
    await js(ANZIEHEN);
    await js('(() => { const a = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (n) { return n === "webgl" ? null : a.apply(this, arguments); }; })()');
    sag('gewählte Stufe bleibt nach dem Neuladen', await js('document.querySelector("#stufen [aria-pressed=true]").textContent') === 'Schwer');
    await beginnen('mittel'); await klick('motto-los');
    await js('anziehen(' + GROSS + ')'); await zumLaufsteg(); await js('springen(8)'); await warte(700); await foto('ohne-webgl');
    sag('ohne WebGL: Figur wie in 1.7 sichtbar', await js('document.getElementById("lauf-gang").hidden && document.getElementById("lauf-figur").style.display !== "none" && !!document.getElementById("lauf-huelle").style.transform'));
    await js('springen(SCHAU.test().lauf.plan.dauer + 1)'); await bis('!document.getElementById("jury").hidden', 'Jury ohne WebGL');
    await laden(seite + 'spiele/modenschau/index.html');
    await js(ANZIEHEN);

    // Zufälliger Look ohne Treffer
    await beginnen('schwer'); await klick('motto-los');
    await zumLaufsteg(); await js('springen(SCHAU.test().lauf.plan.dauer + 1)'); await bis('!document.getElementById("jury").hidden', 'Jury'); await warte(4600);
    sag('leerer Look ohne Treffer bleibt unter 15', await js('SCHAU.test().runde.ergebnis.summe') < 15);
    await foto('jury-wenig');
    await js('document.querySelector("#jury .zum-start").click()');
    await klick('zu-lookbook'); await warte(1500); await foto('lookbook');
    sag('Lookbook zeigt die gespeicherten Looks', await js('document.querySelectorAll("#kacheln .kachel").length') === 3);
    await js('document.querySelector("#lookbook .zurueck").click()');
    sag('Zurück aus dem Lookbook -> Startbild', await js('!document.getElementById("start").hidden'));
    // Aus dem Ergebnis ins Lookbook, Look löschen, zurück: wieder speicherbar. Dann von dort weiter gestalten.
    await beginnen('mittel'); await klick('motto-los'); await zumLaufsteg(); await js('springen(SCHAU.test().lauf.plan.dauer + 1)'); await bis('!document.getElementById("jury").hidden', 'Jury');
    await klick('speichern-spiel'); await klick('speichern-spiel');
    await js('document.querySelector("#kacheln .kachel").click()'); await klick('loeschen'); await klick('ja'); await js('document.querySelector("#lookbook .zurueck").click()');
    sag('gelöschter Look lässt sich im Ergebnis neu speichern', await js('!document.getElementById("jury").hidden && document.getElementById("speichern-spiel").textContent === "Ins Lookbook"'));
    await klick('speichern-spiel'); await klick('speichern-spiel'); await js('document.querySelectorAll("#kacheln .kachel")[1].click()'); await klick('weiter');
    sag('Weiter gestalten aus dem Lookbook: freies Gestalten', await js('!document.getElementById("gestalten").hidden && document.getElementById("fertig").textContent === "Fertig" && !document.getElementById("zufall").hidden'));
    await klick('fertig');
    sag('Freies Gestalten: gespeicherter Look zeigt "Lookbook anzeigen"', await js('document.getElementById("speichern").textContent === "Lookbook anzeigen"'));
    await klick('speichern'); await js('document.querySelector("#lookbook .zurueck").click()');
    sag('und Zurück führt wieder zum Look', await js('!document.getElementById("schau").hidden && !document.getElementById("speichern").hidden'));
    }
    sag('keine Netzzugriffe nach außen, keine Skriptfehler', !konsole.length && !(await js('performance.getEntriesByType("resource").some(e => !e.name.startsWith(location.origin))')), konsole.join(' | '));
  } catch (e) { sag('Ablauf', false, e.message); }
  finally {
    edge.kill(); server.close();
    console.log('Bildschirmfotos: ' + fotos);
    console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
    setTimeout(() => process.exit(fehler ? 1 : 0), 500);
  }
}
lauf();
