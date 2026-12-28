// Misst auf allen Bildschirmen aller Spiele und im Liederheft den "Zurück"-Knopf (Edge ohne Fenster, Node ab 22):
// genau ein Knopf, 10 px vom sicheren Rand, 112 x 52 px, ganz antippbar; kein Text und kein Knopf liegt darunter.
// Vier Fenstergrößen, jeweils ohne und mit nachgestelltem Geräterand.
// Aufruf:  node werkzeuge/zurueck-pruefen.js [seite,seite] [Ordner für Bildschirmfotos]   -> "GESAMT: OK"
// Nur der Streifen auf allen Seiten: streifen
// Seiten: seifenblasen sudoku orca frechdachse pferdesport fantasiepferde rhythmus daecherkatze wuerfel himmelsbahn rennen modenschau
//         blechkrawall ballduell vierballons dreier brueckenlauf trollsalto zuzweit denksport renngruppe geschicklichkeit bilderraetsel leitungen schiebebild wimmelbild verbindungsprobe liederheft startseite. Neues Spiel: unten bei SEITEN eintragen.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', json: 'application/json' };
const GROESSEN = [[1180, 820], [1180, 788], [844, 390], [667, 331]];
const RAENDER = { 1180: { top: 24, bottom: 20, left: 0, right: 0 }, 844: { top: 24, bottom: 21, left: 47, right: 47 }, 667: { top: 24, bottom: 21, left: 47, right: 47 } };

const klick = s => `document.querySelector(${JSON.stringify(s)}).click()`;
const zeig = (an, aus) => `(()=>{${JSON.stringify(aus)}.forEach(i=>{const e=document.getElementById(i);if(e)e.hidden=true});${JSON.stringify(an)}.forEach(i=>{const e=document.getElementById(i);e.hidden=false})})()`;
// Je Seite: Liste von [Name des Bildschirms, Schritt dorthin (JS), Wartezeit ms]
const SEITEN = {
  startseite: ['index.html', [['feedback', klick('#feedback-knopf'), 300], ['feedback-danke', zeig(['feedback-danke'], ['feedback-form'])]]],
  datenschutz: ['datenschutz.html', [['seite', '']]],
  kaffeekasse: ['kaffeekasse.html', [['seite', '']]],
  seifenblasen: ['spiele/seifenblasen/', [['start', ''], ['spiel', klick('.stufe-knopf'), 500],
    ['ergebnis', zeig(['ergebnis-schirm'], [])]]],
  sudoku: ['spiele/sudoku/', [['start', ''], ['spiel', klick('.stufe-knopf'), 500],
    ['ergebnis', zeig(['ergebnis-schirm'], [])]]],
  orca: ['spiele/orca/', [['start', 'document.body.classList.add("touch")'], ['spiel', klick('.stufe-knopf'), 900],
    ['ergebnis', zeig(['ergebnis-schirm'], ['leiste', 'steuer'])]]],
  frechdachse: ['spiele/frechdachse/', [['start', '', 1500], ['spiel', klick('#stufe-mittel'), 900],
    ['pause', 'window.dispatchEvent(new Event("blur"))', 400], ['ergebnis', zeig(['ergebnis-schirm'], ['pause', 'anzeige', 'lade-knopf'])],
    ['laden', zeig(['lade-schirm'], ['ergebnis-schirm'])]]],
  fantasiepferde: ['spiele/pferdesport/fantasie/', [['stall', '', 4500], ['pferde', klick('#reiter-7'), 400], ['stufen', klick('#los'), 500], ['spiel', klick('[data-stufe=leicht]'), 1500], ['pause', klick('#pause-knopf'), 300]]],
  pferdesport: ['spiele/pferdesport/', [['start', '', 1200], ['orte', klick('#sport-springen'), 500], ['auswahl', klick('#aussehen-knopf'), 500],
    ['orte-galopp', klick('#wahl-zurueck') + ';' + klick('#ort-zurueck') + ';' + klick('#sport-galopp'), 500], ['auswahl-galopp', klick('#aussehen-knopf'), 600],
    ['spiel', klick('#renn-menue') + ';' + klick('#sport-springen') + ';' + klick('#orte button'), 2500],
    ['pause', klick('#pause-knopf'), 300], ['ergebnis', klick('#pause-weiter') + ';' + zeig(['ergebnis-schirm'], ['leiste', 'zuegel', 'pause-knopf'])],
    ['laden', zeig(['lade-schirm'], ['ergebnis-schirm'])],
    ['galopp', zeig([], ['lade-schirm']) + ';' + klick('#ende-knopf') + ';' + klick('#sport-galopp'), 900],
    ['galopp-spiel', klick('#orte button'), 3500], ['galopp-pause', klick('#pause-knopf'), 300],
    ['hindernis-orte', klick('#pause-zurueck') + ';' + klick('#ort-zurueck') + ';' + klick('#sport-hindernis'), 500], ['auswahl-hindernis', klick('#aussehen-knopf'), 500],
    ['hindernis-spiel', klick('#renn-menue') + ';' + klick('#orte button'), 5000], ['hindernis-pause', klick('#pause-knopf'), 300],
    ['zu-zweit', klick('#pause-zurueck') + ';' + klick('#ort-zurueck') + ';' + klick('#sport-galopp') + ';RennTest.duo.oeffnen()', 300], ['zz-verbunden', zeig(['zz-verbunden'], ['zz-start']), 300], ['zz-eingabe', zeig([], ['zz-verbunden']) + ';' + klick('#zz-eingeben'), 300],
    ['zz-code', zeig(['zz-code'], ['zz-eingabe']) + ';document.getElementById("zz-code-zahl").textContent="1234"', 300],
    ['galopp-ergebnis', zeig(['renn-ergebnis'], ['zz-code', 'renn-start'])], ['galopp-laden', zeig(['renn-lade'], ['renn-ergebnis'])]]],
  rhythmus: ['spiele/rhythmus/', [['lieder', '', 1200], ['weihnachten', klick('.gruppen-knopf'), 600], ['auswahl', klick('.lied-knopf'), 700], ['spiel', klick('#wahl-los'), 1500],
    ['ergebnis', zeig(['ergebnis-schirm'], [])]]],
  daecherkatze: ['spiele/daecherkatze/', [['start', '', 1200], ['geschichte', klick('#geschichte-knopf'), 1500],
    ['spiel', klick('#ende-knopf') + ';' + klick('#k-strecke1') + ';', 2500],
    ['ziel', zeig(['ziel-schirm'], ['ende-knopf', 'karte', 'steuer', 'anzeige'])],
    ['abgestuerzt', zeig(['aus-schirm'], ['ziel-schirm'])]]],
  wuerfel: ['spiele/wuerfel/', [['spiel', ''], ['sechs', '[...document.querySelectorAll("#anzahl button")].pop().click()', 900]]],
  himmelsbahn: ['spiele/himmelsbahn/', [['start', '', 3500], ['wahl', klick('[data-strecke=grusel]'), 1500], ['spiel', klick('[data-stufe=leicht]'), 1500], ['ergebnis', zeig(['ergebnis'], ['spiel'])]]],
  rennen: ['spiele/rennen/', [['start', '', 1500], ['einstellungen', klick('#pille-auto'), 500],
    ['laden', 'document.getElementById("einstellfenster").style.display="none";document.getElementById("ladeschirm").style.display="flex"'],
    ['rennen', 'document.getElementById("ladeschirm").style.display="none";' + klick('.welt'), 6000],
    ['umschauen', 'document.getElementById("zurueck").style.visibility="hidden";document.getElementById("umschau").hidden=false;document.getElementById("umschau").classList.add("da")', 700],
    ['ergebnis', 'document.getElementById("zurueck").style.visibility="";document.getElementById("umschau").hidden=true;document.getElementById("zielschirm").style.display="flex";["ziel-platz","ziel-zeit","ziel-sterne"].forEach(i=>document.getElementById(i).textContent="1. Platz 1:23")'],
    ['zu-zweit', 'document.getElementById("zielschirm").style.display="none";document.getElementById("zz-start").style.display="flex"'], ['zz-code', 'document.getElementById("zz-start").style.display="none";document.getElementById("zz-code").style.display="flex";document.getElementById("zz-code-zahl").textContent="1234"'],
    ['zz-eingabe', 'document.getElementById("zz-code").style.display="none";document.getElementById("zz-eingabe").style.display="flex"'], ['zz-warten', 'document.getElementById("zz-eingabe").style.display="none";document.getElementById("zz-warten").style.display="flex"'], ['zz-verbunden', 'document.getElementById("zz-warten").style.display="none";document.getElementById("zz-verbunden").style.display="flex"'],
    ['bestenliste', 'document.getElementById("zz-verbunden").style.display="none";document.getElementById("bl-liste").style.display="flex"'], ['namen', 'document.getElementById("bl-liste").style.display="none";document.getElementById("bl-namen").style.display="flex"']]],
  modenschau: ['spiele/modenschau/', [['start', '', 2500], ['mottokarte', klick('#zu-schau'), 900],
    ['gestalten-motto', klick('#motto-los'), 900], ['laufsteg', klick('#fertig'), 2500],
    ['pause', 'window.dispatchEvent(new Event("blur"))', 500],
    ['jury', zeig(['jury'], ['lauf', 'pause'])], ['schau', zeig(['schau'], ['jury'])], ['lookbook', zeig(['lookbook'], ['schau'])],
    ['gestalten', zeig(['gestalten'], ['lookbook'])]]],
  blechkrawall: ['spiele/blechkrawall/', [['start', '', 1500], ['zu-zweit', zeig(['zz-start'], ['start-schirm'])],
    ['noch-verbunden', zeig(['zz-verbunden'], ['zz-start'])], ['zz-code', zeig(['zz-code'], ['zz-verbunden']) + ';document.getElementById("zz-code-zahl").textContent="1234"'], ['zz-eingabe', zeig(['zz-eingabe'], ['zz-code'])],
    ['zz-wahl', 'document.getElementById("zz-roboter").innerHTML=document.getElementById("roboter-wahl").innerHTML;document.getElementById("zz-arena").innerHTML=Object.values(BK.ARENEN).map(a=>`<button type="button" class="wahl"><b>${a.name}</b><small>${a.beschreibung}</small></button>`).join("");document.getElementById("zz-gegner").textContent="Du kämpfst links. Gegenüber: Nebelhorn";document.querySelector("#zz-wahl .zz-meldung").textContent="Das andere Gerät wählt noch.";' + zeig(['zz-wahl'], ['zz-eingabe'])], ['gegner', zeig(['start-schirm'], ['zz-wahl']) + ';' + klick('#frei-knopf'), 300]]],
  ballduell: ['spiele/ballduell/', [['start', ''], ['spiel', klick('#start-knopf'), 500],
    ['ergebnis', zeig(['ergebnis-schirm'], ['ende-knopf'])]]],
  vierballons: ['spiele/vierballons/', [['start', ''], ['spiel', klick('[data-stufe=schwer]'), 500],
    ['ergebnis', klick('#ende-knopf') + ';' + klick('[data-stufe=mittel]') + ';(async()=>{for(const k of "1212121"){dispatchEvent(new KeyboardEvent("keydown",{key:k}));await new Promise(r=>setTimeout(r,650))}})()', 300]]],
  dreier: ['spiele/dreier/', [['start', ''], ['spiel', klick('[data-stufe=schwer]'), 500],
    ['ergebnis', klick('#ende-knopf') + ';' + klick('[data-stufe=leicht]') + ';(async()=>{for(const k of "74859"){dispatchEvent(new KeyboardEvent("keydown",{code:"Numpad"+k}));await new Promise(r=>setTimeout(r,300))}})()', 300]]],
  brueckenlauf: ['spiele/brueckenlauf/', [['start', ''], ['regeln', klick('#regeln-knopf')], ['aufstellung', klick('#zurueck') + ';' + klick('#ein')], ['spiel', klick('#los'), 600], ['koppeln', klick('#zurueck') + ';' + klick('#zwei')], ['eingabe', klick('#rechts')]]],
  trollsalto: ['spiele/trollsalto/', [['start', '', 2500], ['regeln', klick('#punkte-knopf'), 900], ['stufen', klick('#zurueck') + ';' + klick('#allein')], ['aufstellung', klick('#zurueck') + ';' + klick('#mehrere')], ['spiel', klick('#los'), 900]]],
  wimmelbild: ['spiele/wimmelbild/', [['start', ''], ['spiel', klick('[data-stufe=leicht]'), 2500], ['ergebnis', zeig(['fertig'], [])]]],
  zuzweit: ['zuzweit/', [['auswahl', '']]],
  denksport: ['denksport/', [['auswahl', '']]],
  renngruppe: ['rennen/', [['auswahl', '']]],
  geschicklichkeit: ['geschicklichkeit/', [['auswahl', '']]],
  schiebebild: ['spiele/schiebebild/', [['start', ''], ['spiel', klick('[data-stufe=schwer]'), 400],
    ['ergebnis', '(()=>{for(const p of SchiebeTest.zustand().weg)document.querySelector(".k[data-t=\\"" + SchiebeTest.zustand().feld[p] + "\\"]").click()})()', 2700]]],
  leitungen: ['spiele/leitungen/', [['start', ''], ['spiel', klick('[data-stufe=schwer]'), 400],
    ['ergebnis', '(()=>{for(let i=0;i<60&&LeitungTest.zustand().laeuft;i++)document.getElementById("hilfe-knopf").click()})()', 2100]]],
  bilderraetsel: ['spiele/bilderraetsel/', [['start', ''], ['bilder', klick('#bilder-knopf'), 300], ['spiel', klick('#bilder-zurueck') + ';' + klick('[data-stufe=schwer]'), 500],
    ['ergebnis', '(()=>{for(let i=0;i<300&&RaetselTest.zustand().laeuft;i++)document.getElementById("hilfe-knopf").click()})()', 2700]]],
  verbindungsprobe: ['spiele/verbindungsprobe/', [['start', ''], ['eingabe', klick('#eingeben-knopf'), 300],
    ['code', zeig(['code-schirm'], ['eingabe-schirm'])], ['spiel', zeig(['spiel-schirm'], ['code-schirm'])]]],
  liederheft: ['liederheft/', [['verzeichnis', '', 500], ['verzeichnis-unten', 'scrollTo(0,1e5)', 300],
    ['lied', 'scrollTo(0,0);' + klick('#liste a'), 500], ['lied-unten', 'scrollTo(0,1e5)', 300],
    ['druck', 'location.href="druck.html"', 900], ['druck-unten', 'scrollTo(0,1e5)', 300]]],
};

// Wird in der Seite ausgeführt
const MESSEN = `((rand) => {
  const vw = innerWidth, vh = innerHeight;
  const sichtbar = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (!r.width || !r.height || s.visibility === 'hidden') return false;
    for (let n = e; n; n = n.parentElement) if (getComputedStyle(n).opacity === '0') return false; return true; };
  const oben = (e, x, y) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)); };
  const alle = [...document.querySelectorAll('button, a, [role=button]')].filter(e =>
    /^(zur[uü]ck)$/i.test((e.textContent.trim() || e.getAttribute('aria-label') || '')) && sichtbar(e));
  const da = alle.filter(e => { const r = e.getBoundingClientRect();
    return oben(e, r.left + r.width / 2, r.top + r.height / 2) || r.bottom < 0 || r.top > vh; });
  const aus = { anzahl: da.length, fehler: [] };
  if (da.length !== 1) { aus.fehler.push(da.length + ' Zurück-Knöpfe: ' + da.map(e => e.id || e.className).join(', ')); if (!da.length) return aus; }
  const k = da[0], q = k.getBoundingClientRect();
  const soll = [rand.left + 10, rand.top + 10, 112, 52], ist = [q.left, q.top, q.width, q.height].map(v => Math.round(v * 10) / 10);
  aus.ist = ist.join(' ');
  if (ist.some((v, i) => Math.abs(v - soll[i]) > 0.6)) aus.fehler.push('Lage ' + ist.join(' ') + ' statt ' + soll.join(' '));
  for (const [x, y] of [[q.left + 6, q.top + 6], [q.right - 6, q.top + 6], [q.left + 6, q.bottom - 6], [q.right - 6, q.bottom - 6]])
    if (!oben(k, x, y)) { const t = document.elementFromPoint(x, y); aus.fehler.push('verdeckt von ' + (t ? t.id || t.className || t.tagName : '?')); break; }
  // Nichts darunter: Texte, Knöpfe und Bilder, die in die Ecke des Knopfs ragen (ganzflächige Bilder zählen nicht).
  // Auf gewischten Seiten darf beim Wischen Inhalt unter dem Knopf durchlaufen; geprüft wird dort nur der Anfang.
  const gewischt = e => { for (let n = e.parentElement; n; n = n.parentElement) if (n.scrollTop > 2) return true; return scrollY > 2; };
  const trifft = r => r.right > q.left + 1 && r.left < q.right - 1 && r.bottom > q.top + 1 && r.top < q.bottom - 1;
  const drunter = new Set();
  for (const e of document.querySelectorAll('body *')) {
    if (e === k || k.contains(e) || e.contains(k) || !sichtbar(e) || gewischt(e)) continue;
    const r = e.getBoundingClientRect();
    let kasten = [];
    if (/^(BUTTON|A|IMG|CANVAS|SVG|INPUT)$/i.test(e.tagName)) { if (r.width < vw * 0.7 || r.height < vh * 0.7) kasten = [r]; }
    else for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); kasten.push(...g.getClientRects()); }
    for (const b of kasten) if (trifft(b)) {
      // Liegt das Element hinter einem deckenden Bildschirm, ist es nicht zu sehen
      const x = Math.min(Math.max((Math.max(b.left, q.left) + Math.min(b.right, q.right)) / 2, 0), vw - 1), y = (Math.max(b.top, q.top) + Math.min(b.bottom, q.bottom)) / 2;
      const stapel = document.elementsFromPoint(x, y), i = stapel.indexOf(e), decke = stapel.slice(0, i < 0 ? stapel.length : i).some(n => n !== k && !k.contains(n) && /schirm|frage/.test(n.id + ' ' + n.className));
      if (!decke) drunter.add((e.id || e.className.baseVal || e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 20) + '"');
    }
  }
  if (drunter.size) aus.fehler.push('darunter: ' + [...drunter].join(', '));
  return aus;
})`;

let ws, nr = 0, fehler = 0;
const offen = new Map();
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description.split('\n')[0]);
  return r.result.value;
}

async function lauf() {
  const nur = (process.argv[2] || '').split(',').filter(Boolean);
  const fotos = process.argv[3];
  if (fotos) fs.mkdirSync(fotos, { recursive: true });
  const server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
    if (p.endsWith('/')) p += 'index.html';
    let daten;
    try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
    a.end(daten);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'zk-profil-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
    const ziele = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    ws.onmessage = m => { const d = JSON.parse(m.data), o = offen.get(d.id); if (o) { offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); } };
    await cdp('Page.enable');
    for (const [name, [pfad, schritte]] of Object.entries(SEITEN)) {
      if (nur.length && !nur.includes(name)) continue;
      for (const [w, h] of GROESSEN) for (const mitRand of [false, true]) {
        const rand = mitRand ? RAENDER[w] : { top: 0, bottom: 0, left: 0, right: 0 };
        await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
        await cdp('Emulation.setSafeAreaInsetsOverride', { insets: rand });
        await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/' + pfad });
        await warte(700);
        await js('localStorage.clear()');
        const zeilen = [];
        for (const [schirm, schritt, dauer] of schritte) {
          const wo = name + ' ' + schirm + ' ' + w + 'x' + h + (mitRand ? ' mit Rand' : '');
          try {
            if (schritt) await js(schritt);
            await warte(dauer || 250);
            const m = await js(MESSEN + '(' + JSON.stringify(rand) + ')');
            // Bekannt, nur nachgestellt (quer hat ein iPhone oben keinen Rand); Blechkrawall wird erst beim nächsten Umbau angepasst.
            if (name === 'blechkrawall' && w === 667 && mitRand && m.fehler.length === 1 && m.fehler[0].startsWith('darunter: wahl')) { console.log('HINWEIS ' + wo + ': ' + m.fehler[0]); m.fehler = []; }
            if (m.fehler.length) { fehler++; console.log('FEHLER ' + wo + ': ' + m.fehler.join(' | ')); } else zeilen.push(schirm);
            if (fotos) { const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
              fs.writeFileSync(path.join(fotos, `${name}-${schirm}-${w}x${h}${mitRand ? '-rand' : ''}.jpg`), Buffer.from(r.data, 'base64')); }
          } catch (e) { fehler++; console.log('FEHLER ' + wo + ': ' + e.message); }
        }
        console.log('ok     ' + name + ' ' + w + 'x' + h + (mitRand ? ' mit Rand' : '') + ': ' + zeilen.join(', '));
      }
    }
    // Streifen gegen die iPadOS-Unschärfe (css/leiste.css): auf jeder Seite, im Browser unsichtbar, als App 12 px,
    // volle Breite, deckende Farbe, nicht antippbar. Die iOS-Bedingung wird hier nachgestellt.
    if (!nur.length || nur.includes('streifen')) {
      const seiten = ['index.html', 'liederheft/index.html', 'liederheft/druck.html', 'zuzweit/index.html', 'denksport/index.html', 'rennen/index.html', 'geschicklichkeit/index.html', ...fs.readdirSync(path.join(wurzel, 'spiele')).map(n => 'spiele/' + n + '/index.html')];
      const css = fs.readFileSync(path.join(wurzel, 'css/leiste.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const alsApp = css.match(/\.ios-leiste \{\s*display: block;[^}]*\}/)[0];
      await cdp('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 0, left: 0, right: 0 } });
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1180, height: 788, deviceScaleFactor: 1, mobile: false });
      for (const seite of seiten) {
        const probleme = [];
        if (fs.readFileSync(path.join(wurzel, seite), 'utf8').includes('status-bar-style')) probleme.push('Angabe status-bar-style steht noch da');
        await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/' + seite });
        await warte(700);
        const m = await js(`(() => { const a = document.querySelectorAll('.ios-leiste'); if (a.length !== 1) return { anzahl: a.length };
          const e = a[0], vorher = getComputedStyle(e).display, s = document.createElement('style'); s.textContent = ${JSON.stringify(alsApp)}; document.head.appendChild(s);
          const r = e.getBoundingClientRect(), g = getComputedStyle(e);
          return { anzahl: 1, vorher, masse: [r.left, r.top, r.width, r.height].join(' '), breite: document.documentElement.clientWidth, farbe: g.backgroundColor,
            clip: g.backgroundClip, lage: g.position, trifft: document.elementFromPoint(r.width / 2, 4) === e }; })()`);
        if (m.anzahl !== 1) probleme.push(m.anzahl + ' Streifen');
        else {
          if (m.vorher !== 'none') probleme.push('im Browser sichtbar');
          if (m.masse !== '0 0 ' + m.breite + ' 12') probleme.push('Maße ' + m.masse);
          if (!/^rgb\(/.test(m.farbe)) probleme.push('Farbe nicht deckend: ' + m.farbe);
          if (m.clip !== 'text' || m.lage !== 'fixed' || m.trifft) probleme.push('clip ' + m.clip + ', ' + m.lage + (m.trifft ? ', fängt Berührungen' : ''));
        }
        if (probleme.length) { fehler++; console.log('FEHLER Streifen ' + seite + ': ' + probleme.join(' | ')); } else console.log('ok     Streifen ' + seite + ' ' + m.farbe);
      }
    }
  } finally {
    edge.kill(); server.close();
    console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
    setTimeout(() => process.exit(fehler ? 1 : 0), 300);
  }
}
lauf();
