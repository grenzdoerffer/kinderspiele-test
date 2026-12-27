// Prüft Klänge und Musik der Dächerkatze: Takte, ein Klang je Ereignis, Schleife ohne Lücke, kein Übersteuern (im Browser
// ausgerechnet), "Musik aus" nach dem Neuladen, Startbild in drei Größen, Ton erst nach Berührung und still im Hintergrund.
// Ob es schön klingt, kann nur das Ohr prüfen.
// Aufruf:  node werkzeuge/daecherkatze-ton-pruefen.js           -> muss "GESAMT: OK" melden
//          node werkzeuge/daecherkatze-ton-pruefen.js ORDNER    -> zusätzlich Bildschirmfotos vom Startbild
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const WURZEL = path.join(__dirname, '..');
const M = require(path.join(WURZEL, 'spiele/daecherkatze/musik.js'));
const STRECKEN = require(path.join(WURZEL, 'spiele/daecherkatze/strecke.js'));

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
    window.__spiele=liste=>{const echt=window.__echt||(window.__echt=Katze.schritt);let i=0;Katze.schritt=(z,e,s)=>{const w=liste[i++]||0;echt(z,{links:!!(w&1),rechts:!!(w&2),sprung:!!(w&4),druck:!!(w&8)},s)}};` });
  const lies = async js => { const r = await cdp('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
  return {
    lies, fehler,
    tippe: async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
    groesse: (w, h, dpr) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false }),
    async lade() {
      await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/spiele/daecherkatze/index.html' }); await schlaf(500);
      await lies('KatzeBilder.fertig.then(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>0))))'); await lies('__bild(3)');
    },
    async foto(datei) { await lies('Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode().catch(()=>0)))'); await schlaf(120); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(datei, Buffer.from(r.data, 'base64')); },
    async ende() { try { await cdp('Browser.close'); } catch (e) { /* schon zu */ } edge.kill(); server.close(); }
  };
}

let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const GROESSEN = { 'ipad-quer': [1180, 820, 2], 'handy-quer': [844, 390, 3], 'notebook': [1366, 768, 1] };

// ---------- Daten ----------
for (const id of Object.keys(STRECKEN)) sag('Musik vorhanden für ' + STRECKEN[id].name, !!M.MUSIK[id]);
for (const [id, d] of Object.entries(M.MUSIK)) {
  const s = M.lesen(d), summen = s.takte.map(t => t.reduce((a, x) => a + x.laenge, 0));
  sag(id + ': ' + s.takte.length + ' Takte, jeder genau ' + d.proTakt + ' lang, je ein Akkord', s.takte.length === s.akkorde.length && s.takte.length === (id === 'strecke3' || id === 'strecke4' ? 16 : 8) && summen.every(x => Math.abs(x - d.proTakt) < 1e-9), summen.join(' '));
}
sag('Tempo: Altstadt 84 Viertel, Hafen 66 punktierte Viertel je Minute', Math.abs(M.lesen(M.MUSIK.strecke1).taktDauer - 4 * 60 / 84) < 1e-9 && Math.abs(M.lesen(M.MUSIK.strecke2).taktDauer - 2 * 60 / 66) < 1e-9);
sag('Am Fluss: 4/4 mit 96 Vierteln je Minute, H ist H-Dur', Math.abs(M.lesen(M.MUSIK.strecke4).taktDauer - 4 * 60 / 96) < 1e-9 && M.lesen(M.MUSIK.strecke4).akkorde[9].toene.join() === '0,4,7' && M.lesen(M.MUSIK.strecke4).akkorde[9].grund === 11);
sag('H4 liegt unter C5, B4 einen halben Ton unter H4, B-Dur = B D F', M.midi('H4') === M.midi('C5') - 1 && M.midi('B4') === M.midi('H4') - 1 && M.lesen(M.MUSIK.strecke2).akkorde[4].toene.map(t => (10 + t) % 12).join() === '10,2,5');

// Im Browser: den fertigen Klang ausrechnen lassen (ohne Lautsprecher)
const MESSEN = `(async()=>{
  const T=KatzeTon, aus={};
  const rechne=async(sek,tun)=>{const c=new OfflineAudioContext(1,Math.ceil(sek*44100),44100), w=T.werk(c,true);tun(w);const p=(await c.startRendering()).getChannelData(0);return {p:p,w:w}};
  const spitze=(p,a,b)=>{let m=0;for(let i=a||0;i<(b||p.length);i++){const v=Math.abs(p[i]);if(!(v<=m))m=v}return m};
  // Jeder Klang einzeln
  aus.einzeln={};
  for(const n of (await rechne(.1,()=>{})).w.namen) aus.einzeln[n]=spitze((await rechne(3,w=>w.spiele(n,.05,{staerke:1,glocken:true,nr:0}))).p);
  // Schleife: zwei Durchläufe (mit und ohne Melodie) und der Anfang des nächsten
  aus.schleife={};
  for(const id of Object.keys(KatzeMusik.MUSIK)){
    const d=KatzeMusik.lesen(KatzeMusik.MUSIK[id]), sek=d.taktDauer*(2*d.takte.length+3);
    const r=await rechne(sek,w=>{w.musik(id,false);w.fuelle(0);w.planen(sek)});
    const p=r.p, f=Math.round(.25*44100);let still=0,leisest=9;
    for(let a=Math.round(2*44100);a+f<p.length;a+=f){const s=spitze(p,a,a+f);leisest=Math.min(leisest,s);if(s<.001)still++}
    const zeiten=r.w.plan.map(x=>x.t), abst=zeiten.slice(1).map((t,i)=>t-zeiten[i]);
    aus.schleife[id]={lang:2*d.takte.length+1,takte:zeiten.length,abweichung:Math.max(...abst.map(a=>Math.abs(a-d.taktDauer))),still:still,leisest:leisest,spitze:spitze(p)};
  }
  // Schlimmster Fall: volle Musik und alle Klänge dreimal gleichzeitig
  aus.voll={};
  for(const id of Object.keys(KatzeMusik.MUSIK)) aus.voll[id]=spitze((await rechne(8,w=>{w.musik(id,false);w.fuelle(2);w.planen(8);for(let k=0;k<3;k++)for(const n of w.namen)w.spiele(n,3,{staerke:1,glocken:true,nr:k})})).p);
  // Ein Klang je Ereignis
  aus.ereignis=Object.keys(T.EREIGNIS).map(e=>{const n=T.protokoll.length;T.ereignis(e,{});return [e,T.protokoll.length-n,T.protokoll[T.protokoll.length-1]]});
  const vor=T.protokoll.length, z={bruch:{3:1},zeit:1.2};
  T.ziegel(z,.7);const a=T.protokoll.length-vor;z.zeit=1.8;T.ziegel(z,.7);T.ziegel(z,.7);aus.ziegel=[a,T.protokoll.length-vor];
  return aus;
})()`;

(async () => {
  const b = await starten();
  try {
    await b.groesse(...GROESSEN['ipad-quer']); await b.lade();
    await b.lies('localStorage.clear()'); await b.lade();
    sag('vor der ersten Berührung gibt es noch keinen Ton', (await b.lies('KatzeTon.zustand()')) === 'aus');
    const r = await b.lies(MESSEN);
    const einzeln = Object.entries(r.einzeln);
    sag(einzeln.length + ' Klänge sind hörbar und nicht zu laut', einzeln.every(([, s]) => s > 0.01 && s < 0.7), einzeln.map(([n, s]) => n + ' ' + s.toFixed(2)).join(', '));
    for (const [id, s] of Object.entries(r.schleife)) {
      sag(id + ': Schleife ohne Lücke (Takte schließen genau an, keine stille Viertelsekunde)', s.takte >= s.lang && s.abweichung < 1e-6 && s.still === 0, s.takte + ' Takte, leiseste Stelle ' + s.leisest.toFixed(3));
      sag(id + ': Musik deutlich leiser als die Klänge', s.spitze < 0.6 * r.einzeln.gluehwurm && s.spitze < 0.6 * r.einzeln.tuer, 'Musik ' + s.spitze.toFixed(2) + ', Glühwürmchen ' + r.einzeln.gluehwurm.toFixed(2));
    }
    for (const [id, s] of Object.entries(r.voll)) sag(id + ': kein Übersteuern, auch wenn alles zusammenkommt', s > 0.1 && s <= 0.95, 'Spitze ' + s.toFixed(2) + ' von 1');
    sag('jedes Ereignis löst genau einen Klang aus', r.ereignis.every(e => e[1] === 1) && r.ereignis.length === 25, r.ereignis.map(e => e[0] + '>' + e[2]).join(' '));
    sag('fallender Ziegel: genau einmal Poltern', r.ziegel[0] === 0 && r.ziegel[1] === 1);

    // Im laufenden Spiel: so viele Klänge wie Ereignisse
    await b.lies("localStorage.setItem('kinderspiele.daecherkatze.geschichte','1')");
    await b.lies("__bild(30);document.getElementById('k-strecke1').click();__bild(2)");
    const spiel = await b.lies(`(()=>{const P=KatzeTon.protokoll;P.length=0;const gesehen={};const echt=Katze.schritt;
      Katze.schritt=(z,e,s)=>{echt(z,e,s);for(const w of z.ereignisse)gesehen[w]=(gesehen[w]||0)+1};
      const taste=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}));
      taste('keydown','ArrowRight');for(let i=0;i<60*40&&KatzeTest.phase()==='spiel';i++){if(i%50===0)taste('keydown','ArrowUp');if(i%50===25)taste('keyup','ArrowUp');__bild(1)}
      taste('keyup','ArrowRight');Katze.schritt=echt;
      const zahl={};P.forEach(n=>zahl[n]=(zahl[n]||0)+1);
      return {gesehen:gesehen,zahl:zahl,je:Object.entries(gesehen).map(([w,n])=>[w,n,zahl[KatzeTon.EREIGNIS[w]]||0])}})()`);
    sag('im echten Spiel: je Ereignis genau ein Klang, dazu Pfoten', spiel.je.length >= 4 && spiel.je.every(x => x[1] === x[2]) && spiel.je.every(x => x[2] > 0), spiel.je.map(x => x.join(' ')).join(', ') + ', Pfoten ' + spiel.zahl.pfote);
    await b.lies("document.getElementById('ende-knopf').click()");
    const pfoten = await b.lies(`(()=>{document.getElementById('k-strecke1').click();__bild(30);const P=KatzeTon.protokoll;P.length=0;
      const taste=t=>window.dispatchEvent(new KeyboardEvent(t,{code:'ArrowRight',bubbles:true}));
      __bild(30);const still=P.length;taste('keydown');__bild(60);taste('keyup');const n=P.filter(x=>x==='pfote').length;document.getElementById('ende-knopf').click();return [still,n]})()`);
    sag('Pfoten im Takt der Laufbilder, im Stand still', pfoten[0] === 0 && pfoten[1] >= 6 && pfoten[1] <= 10, pfoten[1] + ' in einer Sekunde Laufen');

    // Echte Berührung weckt den Ton, im Hintergrund ist er still, Ruckeln stört nicht
    await b.tippe(5, 5); await schlaf(400);
    sag('nach der ersten Berührung läuft der Ton', (await b.lies('KatzeTon.zustand()')) === 'running');
    await b.lies("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))"); await schlaf(300);
    sag('im Hintergrund ist es still', (await b.lies('KatzeTon.zustand()')) === 'suspended');
    await b.lies("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))");
    await b.tippe(5, 5); await schlaf(400);
    sag('beim nächsten Tippen läuft er wieder', (await b.lies('KatzeTon.zustand()')) === 'running');
    await b.lies('(()=>{const e=performance.now()+700;while(performance.now()<e);})()'); await schlaf(1500);
    sag('nach einem Ruckler läuft alles weiter', (await b.lies('KatzeTon.zustand()')) === 'running');

    // Musik-Knopf, Neuladen
    const knopf = () => b.lies("document.getElementById('musik-knopf').textContent");
    sag('Standard: Musik an', (await knopf()) === 'Musik an' && (await b.lies('KatzeTon.wunsch.an')) === true);
    await b.lies("document.getElementById('musik-knopf').click()");
    await b.lade();
    sag('"Musik aus" bleibt nach dem Neuladen', (await knopf()) === 'Musik aus' && (await b.lies('KatzeTon.wunsch.an')) === false && (await b.lies("localStorage.getItem('kinderspiele.daecherkatze.musik')")) === 'aus');
    for (const [g, m] of Object.entries(GROESSEN)) {
      await b.groesse(...m); await b.lade();
      const lage = await b.lies(`(()=>{const s=document.getElementById('start-schirm');const k=[...s.querySelectorAll('button,a.gross,a.zurueck-knopf,h1,#erklaerung')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect());
        return {scroll:s.scrollHeight<=innerHeight+1&&s.scrollWidth<=innerWidth+1,drin:k.every(r=>r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5),
        hoch:Math.min(...[...s.querySelectorAll('button,a.gross')].map(e=>e.getBoundingClientRect().height))}})()`);
      sag(g + ': Startbild ganz sichtbar, ohne Scrollen', lage.scroll && lage.drin && lage.hoch >= 50, JSON.stringify(lage));
      if (process.argv[2]) await b.foto(path.join(process.argv[2], g + '-start.png'));
    }
    // Ohne Audio läuft das Spiel stumm weiter
    await b.lies("window.AudioContext=window.webkitAudioContext=function(){throw new Error('kein Ton')}");
    await b.tippe(5, 5);
    await b.lies("localStorage.setItem('kinderspiele.daecherkatze.geschichte','1');__bild(30);document.getElementById('k-strecke1').click();__bild(60)");
    sag('ohne Ton läuft das Spiel normal', (await b.lies('KatzeTest.phase()')) === 'spiel' && (await b.lies('KatzeTon.zustand()')) === 'aus');
    sag('keine Programmfehler und keine fremden Zugriffe', b.fehler.length === 0, b.fehler.join('; '));
  } catch (e) { sag('AUSNAHME', false, e.stack); }
  await b.ende();
  console.log(fehler ? 'GESAMT: FEHLER' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
