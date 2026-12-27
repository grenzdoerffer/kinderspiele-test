// Spielt die Dächerkatze im echten Spiel durch (Edge ohne Fenster): Karten, Altstadt, Turmtür, Karte 4, Hafen, Leuchtturm,
// Karte 5, Ergebnis – in allen drei Stufen am Stück. Die Eingaben liefert der geübte Automat aus daecherkatze-pruefen.js.
// Aufruf:  node werkzeuge/daecherkatze-durchlauf-pruefen.js                -> muss "GESAMT: OK" melden (einige Minuten)
//          node werkzeuge/daecherkatze-durchlauf-pruefen.js fotos ORDNER   -> Bildschirmfotos und Zeichenzeit
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const WURZEL = path.join(__dirname, '..');
const K = require(path.join(WURZEL, 'spiele/daecherkatze/logik.js'));
const STRECKEN = require(path.join(WURZEL, 'spiele/daecherkatze/strecke.js'));

// ---------- Eingaben vom Automaten mitschreiben ----------
function eingabenFuer(strecke, stufe) {
  const quelle = fs.readFileSync(path.join(__dirname, 'daecherkatze-pruefen.js'), 'utf8');
  const teil = quelle.slice(quelle.indexOf('const platz = '), quelle.indexOf('// ---------- Automat wie ein Kind'));
  const schreibend = Object.assign({}, K, { schritt: (z, e, s) => { z.spur = { e: (e.links ? 1 : 0) | (e.rechts ? 2 : 0) | (e.sprung ? 4 : 0) | (e.druck ? 8 : 0), vor: z.spur }; K.schritt(z, e, s); } });
  const geuebt = new Function('K', 'W', 'DT', 'eing', teil + '\nreturn geuebt;')(schreibend, K.WERTE, K.WERTE.SCHRITT, () => ({ links: false, rechts: false, sprung: false, druck: false }));
  const r = geuebt(K.bauen(STRECKEN[strecke], stufe));
  if (!r.ziel) throw new Error('Automat findet keinen Weg: ' + strecke + ' ' + stufe);
  const liste = [];
  for (let p = r.ziel.spur; p; p = p.vor) liste.push(p.e);
  return liste.reverse();
}

// ---------- Edge fernsteuern, mit eigenem Webserver ----------
const ARTEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json', '.png': 'image/png' };
const schlaf = ms => new Promise(r => setTimeout(r, ms));
async function starten() {
  const server = http.createServer((q, a) => {
    let p = path.join(WURZEL, decodeURIComponent(q.url.split('?')[0])); if (/[\\/]$/.test(p)) p += 'index.html';
    fs.readFile(p, (f, d) => { if (f) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'Content-Type': ARTEN[path.extname(p)] || 'application/octet-stream' }); a.end(d); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const programm = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'katzelauf-'));
  const edge = spawn(programm, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', 'about:blank']);
  let port; for (let i = 0; i < 100 && !port; i++) { await schlaf(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* noch nicht da */ } }
  const ziele = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
  const ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let nr = 0; const offen = new Map(), fehler = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { offen.get(d.id)(d); offen.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') fehler.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300));
    else if (d.method === 'Network.requestWillBeSent' && !/^(http:\/\/127\.0\.0\.1|data:|about:)/.test(d.params.request.url)) fehler.push('fremder Zugriff ' + d.params.request.url);
  };
  const cdp = (method, params) => new Promise((r, x) => { const id = ++nr; offen.set(id, d => d.error ? x(new Error(method + ' ' + d.error.message)) : r(d.result)); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
  // Die Bildschleife läuft nur, wenn die Prüfung sie weiterschaltet
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__t=0;window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};
    window.__bild=n=>{for(let i=0;i<n;i++){__t+=1000/60;__f(__t)}};
    // Eingaben aus einer Liste statt von den Knöpfen
    window.__spiele=liste=>{KatzeTest.zustand().zeit=0;const echt=window.__echt||(window.__echt=Katze.schritt);let i=0;Katze.schritt=(z,e,s)=>{const w=liste[i++]||0;echt(z,{links:!!(w&1),rechts:!!(w&2),sprung:!!(w&4),druck:!!(w&8)},s)}};` });
  const lies = async js => { const r = await cdp('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
  return {
    lies, fehler,
    groesse: (w, h, dpr) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false }),
    async lade() {
      await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/spiele/daecherkatze/index.html' }); await schlaf(500);
      await lies('Promise.all(Object.values(STRECKEN).map(s=>KatzeBilder.lade(s))).then(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>0))))'); await lies('__bild(3)');
    },
    async foto(datei) { await lies('Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode().catch(()=>0)))'); await schlaf(120); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(datei, Buffer.from(r.data, 'base64')); },
    async ende() { try { await cdp('Browser.close'); } catch (e) { /* schon zu */ } edge.kill(); server.close(); }
  };
}

let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const klick = (b, id) => b.lies(`__bild(30);document.getElementById('${id}').click();__bild(2)`);
const waehle = async (b, w, stufe) => { await klick(b, 'stufe-' + stufe); await klick(b, 'k-' + w); };
const phase = b => b.lies('KatzeTest.phase()');
const text = b => b.lies("document.getElementById('karte-text').textContent");
const bisPhase = (b, soll, hoechstens) => b.lies(`(()=>{for(let i=0;i<${hoechstens}&&KatzeTest.phase()!=='${soll}';i++)__bild(1);return KatzeTest.phase()})()`);
const alleKarten = w => STRECKEN[w].welt.karten;
const x = 'KatzeTest.zustand().x', boden = 'KatzeTest.zustand().boden', teile = 'KatzeTest.strecke().stege';
const RUMMEL_FOTOS = [
  ['trampolin', `${x}>${teile}.filter(m=>m.art==='markise')[0].x+60`],
  ['lampe-an', `KatzeTest.zustand().laterne>=0&&${boden}&&${x}>KatzeTest.strecke().laternen[0].x+110`],
  ['gondeln', `${x}>${teile}.filter(m=>m.art==='korb')[0].x+20`]
];
const FLUSS_FOTOS = [
  ['pfuetze', `${x}>KatzeTest.strecke().pfuetzen[0].x+40`],
  ['seerosen', `${boden}&&KatzeTest.zustand().auf>=0&&${teile}[KatzeTest.zustand().auf].art==='rose'`],
  ['boote', `${boden}&&KatzeTest.zustand().auf>=0&&${teile}[KatzeTest.zustand().auf].art==='floss'&&${x}>KatzeTest.strecke().laternen[0].x+1200`]
];
// Alle Strecken: die Eingaben des Automaten
const alleSpuren = stufe => Object.fromEntries(Object.keys(STRECKEN).map(w => [w, eingabenFuer(w, stufe)]));
const GROESSEN = { 'ipad-quer': [1180, 820, 2], 'handy-quer': [844, 390, 3], 'notebook': [1366, 768, 1] };

async function durchlauf(b, stufe, spur, fotos) {
  await b.lade(); await b.lies('localStorage.clear()'); await b.lade();
  const bild = async name => { if (fotos) await b.foto(fotos(name)); };
  await bild('start');
  await waehle(b, 'strecke1', stufe);
  const erste = alleKarten('strecke1').erste;
  for (let i = 0; i < erste.length; i++) {
    sag(stufe + ': Karte ' + (i + 1) + ' mit dem richtigen Text', await phase(b) === 'karte' && await text(b) === erste[i].text);
    await b.lies('__bild(60)'); await bild('karte' + (i + 1));
    await klick(b, i === 1 ? 'karte' : 'karte-weiter');          // einmal irgendwo auf die Karte tippen
  }
  sag(stufe + ': danach läuft die Altstadt', await phase(b) === 'spiel' && await b.lies('KatzeTest.welche()') === 'strecke1');
  await b.lies(`__spiele(${JSON.stringify(spur.strecke1)})`);
  if (fotos) {                                                   // bis kurz nach der ersten Laterne, dann weiter
    await b.lies('(()=>{for(let i=0;i<20000&&!(KatzeTest.zustand().laterne>=0&&KatzeTest.zustand().boden&&KatzeTest.zustand().x>KatzeTest.strecke().laternen[0].x+110);i++)__bild(1)})()');
    await bild('altstadt-laterne-an');
  }
  sag(stufe + ': Altstadt geschafft, Katze geht zur Tür', await bisPhase(b, 'fest', 20000) === 'fest');
  const zeit = await b.lies('KatzeTest.zustand().zeit');
  sag(stufe + ': Sterne und Bestzeit sofort gespeichert', await b.lies(`+localStorage.getItem('kinderspiele.daecherkatze.sterne.strecke1.${stufe}')&1`) === 1
    && Math.abs(await b.lies(`+localStorage.getItem('kinderspiele.daecherkatze.bestzeit.strecke1.${stufe}')`) - zeit) < 0.01);
  await b.lies('__bild(60)'); await bild('tuer');
  await b.lies('__bild(80)');
  sag(stufe + ': Sterne erscheinen kurz', await b.lies("!document.getElementById('kurz-sterne').hidden&&document.getElementById('kurz-sterne').textContent.includes('★')"));
  await bild('altstadt-leuchtet');
  sag(stufe + ': ohne Ergebnisbild zu Karte 4', await bisPhase(b, 'karte', 400) === 'karte' && await text(b) === alleKarten('strecke2').davor[0].text);
  sag(stufe + ': Zeit blieb an der Tür stehen', await b.lies('KatzeTest.zustand().zeit') === zeit);
  await b.lies('__bild(60)'); await bild('karte4');
  await klick(b, 'karte-weiter');
  const z = await b.lies('({p:KatzeTest.phase(),w:KatzeTest.welche(),s:KatzeTest.stufe(),leben:KatzeTest.zustand().leben,voll:KatzeTest.strecke().leben,licht:KatzeTest.zustand().anzahl})');
  sag(stufe + ': Hafen startet in derselben Stufe mit vollen Leben', z.p === 'spiel' && z.w === 'strecke2' && z.s === stufe && z.leben === z.voll && z.licht === 0, JSON.stringify(z));
  await bild('ankunft');
  await b.lies(`__spiele(${JSON.stringify(spur.strecke2)})`);
  if (fotos) {
    await b.lies('(()=>{for(let i=0;i<20000&&!(KatzeTest.zustand().laterne>=0&&KatzeTest.zustand().boden&&KatzeTest.zustand().x>KatzeTest.strecke().laternen[0].x+100);i++)__bild(1)})()');
    await bild('hafen-laterne-an');
  }
  sag(stufe + ': Hafen geschafft', await bisPhase(b, 'fest', 20000) === 'fest');
  await b.lies('__bild(160)'); await bild('leuchtturm-strahl');
  sag(stufe + ': Karte 5', await bisPhase(b, 'karte', 400) === 'karte' && await text(b) === alleKarten('strecke2').danach[0].text);
  await b.lies('__bild(60)'); await bild('karte5');
  await klick(b, 'karte-weiter');
  sag(stufe + ': Karte 6', await phase(b) === 'karte' && await text(b) === alleKarten('strecke3').davor[0].text);
  await b.lies('__bild(60)'); await bild('karte6');
  await klick(b, 'karte-weiter');
  sag(stufe + ': Rummelplatz läuft', await phase(b) === 'spiel' && await b.lies('KatzeTest.welche()') === 'strecke3');
  await b.lies(`__spiele(${JSON.stringify(spur.strecke3)})`);
  if (fotos) {
    const bis = bed => b.lies(`(()=>{for(let i=0;i<20000&&KatzeTest.phase()==='spiel'&&!(${bed});i++)__bild(1)})()`);
    for (const [name, bed] of RUMMEL_FOTOS) { await bis(bed); await bild(name); }
  }
  sag(stufe + ': Rummelplatz geschafft', await bisPhase(b, 'fest', 20000) === 'fest');
  await b.lies('__bild(250)'); await bild('riesenrad-an');
  sag(stufe + ': Karte 7', await bisPhase(b, 'karte', 500) === 'karte' && await text(b) === alleKarten('strecke3').danach[0].text);
  await b.lies('__bild(60)'); await bild('karte7-schluss');
  await klick(b, 'karte-weiter');
  sag(stufe + ': Karte 8', await phase(b) === 'karte' && await text(b) === alleKarten('strecke4').davor[0].text);
  await b.lies('__bild(60)'); await bild('karte8');
  await klick(b, 'karte-weiter');
  sag(stufe + ': Am Fluss läuft', await phase(b) === 'spiel' && await b.lies('KatzeTest.welche()') === 'strecke4');
  await b.lies(`__spiele(${JSON.stringify(spur.strecke4)})`);
  if (fotos) {
    const bis = bed => b.lies(`(()=>{for(let i=0;i<20000&&KatzeTest.phase()==='spiel'&&!(${bed});i++)__bild(1)})()`);
    for (const [name, bed] of FLUSS_FOTOS) { await bis(bed); await bild(name); }
  }
  sag(stufe + ': Am Fluss geschafft, trocken', await bisPhase(b, 'fest', 20000) === 'fest' && await b.lies('KatzeTest.zustand().baeder') === 0);
  await b.lies('__bild(330)'); await bild('muehle-sonnenaufgang');
  sag(stufe + ': Karte 9', await bisPhase(b, 'karte', 500) === 'karte' && await text(b) === alleKarten('strecke4').danach[0].text);
  await b.lies('__bild(60)'); await bild('karte9');
  await klick(b, 'karte-weiter');
  const welten = await b.lies("[...document.querySelectorAll('.e-welt h2')].map(e=>e.textContent).join()");
  sag(stufe + ': Ergebnis zeigt alle vier Welten', await phase(b) === 'ziel' && welten === 'Altstadt,Hafen,Rummelplatz,Am Fluss', welten);
  await bild('ergebnis');
  await klick(b, 'nochmal-knopf');
  sag(stufe + ': Nochmal ohne Karten ab der Altstadt', await phase(b) === 'spiel' && await b.lies('KatzeTest.welche()') === 'strecke1');
  await klick(b, 'ende-knopf');
}

// Gestellte Fotos: die Katze vor dem Dampfrohr (mitten im Stoß) und bei den auffliegenden Tauben
async function szenen(b, fotos) {
  await b.lade(); await b.lies("localStorage.clear();localStorage.setItem('kinderspiele.daecherkatze.geschichte','1')");
  await waehle(b, 'strecke3', 'mittel'); await klick(b, 'karte-weiter');
  await b.lies("(()=>{const z=KatzeTest.zustand(),d=KatzeTest.strecke().dampf[0];z.x=d.x-130;z.y=d.y;__bild(120);z.zeit=8*d.periode-d.phase+1.0;__bild(4)})()");
  await b.foto(fotos('dampf'));
  await b.lies("(()=>{const z=KatzeTest.zustand(),f=KatzeTest.strecke().tauben[1];z.x=f.x-260;z.y=f.y;z.zeit=1;z.aufgeflogen={};__bild(90);z.x=f.x-160;z.y=f.y;__bild(34)})()");
  await b.foto(fotos('tauben'));
  await klick(b, 'ende-knopf');
}

(async () => {
  const fotoOrdner = process.argv[2] === 'fotos' ? path.resolve(process.argv[3] || 'fotos') : null;
  if (fotoOrdner) fs.mkdirSync(fotoOrdner, { recursive: true });
  const b = await starten();
  try {
    if (fotoOrdner) {
      const spur = alleSpuren('mittel');
      for (const [g, m] of Object.entries(GROESSEN)) {
        await b.groesse(...m);
        await durchlauf(b, 'mittel', spur, name => path.join(fotoOrdner, g + '-' + name + '.png'));
        await szenen(b, name => path.join(fotoOrdner, g + '-' + name + '.png'));
      }
      // Zeichenzeit: jedes Bild des Spiels, mit Abholen eines Bildpunkts, damit wirklich gezeichnet ist
      for (const [g, m] of Object.entries(GROESSEN)) {
        await b.groesse(...m); await b.lade(); await b.lies("localStorage.setItem('kinderspiele.daecherkatze.geschichte','1')");
        for (const w of Object.keys(STRECKEN)) {
          await waehle(b, w, 'mittel');
          if (w !== 'strecke1') await klick(b, 'karte-weiter');
          await b.lies('KatzeBilder.lade(STRECKEN.' + w + ')');
          const t = await b.lies(`(()=>{__spiele(${JSON.stringify(spur[w])});const c=document.getElementById('buehne').getContext('2d'),echt=KatzeBild.welt,t=[];
            KatzeBild.welt=(x,o)=>{const a=performance.now();echt(x,o);c.getImageData(0,0,1,1);t.push(performance.now()-a)};
            for(let i=0;i<6000&&KatzeTest.phase()==='spiel';i++)__bild(1);KatzeBild.welt=echt;t.sort((a,b)=>a-b);
            return {n:t.length,mittel:t.reduce((a,b)=>a+b,0)/t.length,p95:t[Math.floor(t.length*.95)],max:t[t.length-1]}})()`);
          console.log('Zeichenzeit ' + g + ' ' + STRECKEN[w].name + ': im Mittel ' + t.mittel.toFixed(2) + ' ms, 95 % unter ' + t.p95.toFixed(2) + ' ms, höchstens ' + t.max.toFixed(1) + ' ms (' + t.n + ' Bilder)');
          await klick(b, 'ende-knopf');
        }
      }
    } else {
      await b.groesse(...GROESSEN['ipad-quer']);
      // Bilder einer Welt kommen erst, wenn sie gebraucht werden, aber vor ihrem Start
      await b.lade(); await b.lies('localStorage.clear()');
      const nach = await b.lies(`(async()=>{const seite=await new Promise(r=>{const f=document.createElement('iframe');f.src=location.href;f.onload=()=>r(f);document.body.appendChild(f)});
        const w=seite.contentWindow;await w.KatzeBilder.fertig;const vorher=[!!w.KatzeBilder.bild('uhrturm'),!!w.KatzeBilder.bild('riesenrad-an')];
        w.document.getElementById('k-strecke3').click();await w.KatzeBilder.lade(w.STRECKEN.strecke3);await new Promise(r=>setTimeout(r,50));
        const aus=vorher.concat(!!w.KatzeBilder.bild('riesenrad-an'),w.KatzeTest.phase());seite.remove();return aus})()`);
      sag('Bilder erst beim Gebrauch: anfangs nur die Altstadt, Rummel vor seinem Start', nach.join() === 'true,false,true,karte', nach.join());
      for (const stufe of ['mittel', 'schwer', 'meister']) await durchlauf(b, stufe, alleSpuren(stufe));
    }
    sag('keine Programmfehler und keine fremden Zugriffe', b.fehler.length === 0, b.fehler.join('; '));
  } catch (e) { sag('AUSNAHME', false, e.stack); }
  await b.ende();
  console.log(fehler ? 'GESAMT: FEHLER' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
