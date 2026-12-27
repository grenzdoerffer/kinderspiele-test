// Prüft Blechkrawall in der echten Oberfläche (Edge ohne Fenster) mit echten Mehrfach-Berührungen, dazu
// Übung, ganzer Kampf, Sieg und Niederlage, Zurück, Tastatur, Knopfgrößen, Verdeckung, Wischen, Kachel und
// Bildschirmfotos. Braucht Node ab 22 und Edge. Dauert einige Minuten.
// Aufruf:  node werkzeuge/blechkrawall-oberflaeche-pruefen.js [Ordner für Fotos] -> "GESAMT: OK"
// Live prüfen: Umgebungsvariable LIVE=https://spiele-ag.de/spiele/blechkrawall/ setzen.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..');
const fotos = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'bk-fotos-'));
fs.mkdirSync(fotos, { recursive: true });
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp' };
const server = http.createServer((q, a) => {
  let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  let daten;
  try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
  a.end(daten);
});

let ws, nr = 0, fehler = 0, letzte = 'Beginn';
const offen = new Map(), konsole = [], netz = [];
const sag = (name, ok, mehr) => { letzte = name; if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description + ' in ' + ausdruck.slice(0, 80));
  return r.result.value;
}
async function bis(ausdruck, was, ms) {
  for (const ende = Date.now() + (ms || 15000); Date.now() < ende; await warte(100)) if (await js(ausdruck)) return;
  throw new Error('Zeit abgelaufen: ' + was);
}
async function groesse(w, h, touch) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!touch });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: !!touch, maxTouchPoints: 5 });
  await warte(300);
}
async function foto(name) {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(fotos, name + '.png'), Buffer.from(r.data, 'base64'));
}
async function laden(url) {
  await cdp('Page.navigate', { url });
  await warte(300);
  await bis('document.readyState==="complete" && !!window.BlechkrawallTest && BK.Bild.bereit(BlechkrawallTest.arena(),[localStorage.getItem("kinderspiele.blechkrawall.roboter")||"bo"])', 'Start ' + url);
}

// Finger: Liste der aufliegenden Punkte, wie ein echtes Touch-Gerät sie meldet
const finger = new Map();
const punkte = () => [...finger].map(([id, p]) => ({ x: p.x, y: p.y, id }));
async function auf(id, p) { finger.set(id, p); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte() }); }
async function zieh(id, p) { finger.set(id, p); await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte() }); }
// (touchEnd nennt die Finger, die losgelassen werden)
async function ab(id) { const p = finger.get(id); finger.delete(id); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: p.x, y: p.y, id }] }); }
async function alleAb() { if (!finger.size) return; finger.clear(); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
const mitte = sel => js(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,l:r.left,t:r.top,r:r.right,b:r.bottom}})()`);
const kn = n => mitte(`[data-knopf="${n}"]`);
const E = () => js('(()=>{const e=BK.Steuerung.eingabe;return {links:e.links,rechts:e.rechts,hoch:e.hoch,runter:e.runter}})()');
const F = () => js('(()=>{const s=BlechkrawallTest.spiel();const f=s.kaempfer[0];return {x:f.x,y:f.y,aktion:f.aktion,duckt:f.duckt,an:[...document.querySelectorAll(".knopf.an")].map(k=>k.dataset.knopf)}})()');
const nichts = e => !e.links && !e.rechts && !e.hoch && !e.runter;
// Kampf ohne Umweg starten. geg 'still'/'schnell' ist der frühere Prüfstand (ohne Runden) für die Bedienung.
const ARTEN = ['bo', 'kralle', 'bimmel', 'kuppel', 'lux', 'nebelhorn'];
const alleLaden = () => js(`BK.Bild.laden('dock',${JSON.stringify(ARTEN)}).then(()=>1)`);
async function starte(rob, geg, gegen) {
  gegen = gegen || (rob === 'kralle' ? 'bo' : 'kralle');
  await js(`(async()=>{BlechkrawallTest.beende();document.querySelector('#roboter-wahl [data-id=${rob}]').click();
    await BK.Bild.laden('dock',['${rob}','${gegen}']);BlechkrawallTest.starte('${gegen}','dock');
    const s=BlechkrawallTest.spiel();s.modus='pruefstand';s.gefahr=null;s.gegner='${geg}';s.phase='kampf';s.ki=[null,null];s.autoDeckung=false;})()`);
  await warte(300);
}
const S = () => js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return null;const [a,b]=s.kaempfer;return {modus:s.modus,phase:s.phase,runde:s.runde,punkte:s.punkte,zeit:s.zeitRest,schritt:s.uebung&&s.uebung.schritt,erledigt:s.uebung&&s.uebung.erledigt,abstand:b.x-a.x,ich:a.aktion,er:b.aktion,erTreffer:b.getroffen,sieger:s.sieger,akku:[a.akku,b.akku],decken:a.decken}})()`);
const sichtbar = id => js(`!document.getElementById('${id}').hidden`);
const puls = () => js(`[...document.querySelectorAll('.knopf.puls')].map(k=>k.dataset.knopf).join()`);
const text = id => js(`document.getElementById('${id}').textContent`);
// Umriss beider Roboter liegt ganz im sichtbaren Bild (gemessen während des Spiels)
const imBild = () => js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return true;const v=BK.Bild.sicht(),r=document.getElementById('buehne').getBoundingClientRect();
  return s.kaempfer.every(f=>{const o=BK.Posen.umriss(BK.ROBOTER[f.art],f);const q=[v.X(o.l),v.X(o.r),v.Y(o.o),v.Y(o.u)],gut=q[0]>=-1&&q[1]<=r.width+1&&q[2]>=-1&&q[3]<=r.height+1;if(!gut&&!window.__raus)window.__raus=[f.art,f.aktion,q.map(Math.round),r.width,r.height,v.m,f.x,f.y].join(' ');return gut});})()`);
// Köpfe und Akkuleisten überdecken sich nicht
const unterLeisten = () => js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return true;const v=BK.Bild.sicht(),b=document.getElementById('buehne').getBoundingClientRect();
  const teile=[...document.querySelectorAll('.akku, #uhr, #ende-knopf')].filter(e=>getComputedStyle(e).visibility!=='hidden').map(e=>e.getBoundingClientRect());
  return s.kaempfer.every(f=>{const o=BK.Posen.umriss(BK.ROBOTER[f.art],f);const l=b.left+v.X(o.l),r=b.left+v.X(o.r),t=b.top+v.Y(o.o);
    return teile.every(q=>q.right<=l+2||q.left>=r-2||q.bottom<=t+2);});})()`);

// Die Übung mit den Fingern durchspielen; macht Fotos von jedem Schritt
async function uebungSpielen(k, name) {
  const gesehen = [];
  let rechts = false, links = false, letzter = -1;
  for (let i = 0; i < 700; i++) {
    const s = await S();
    if (!s || s.modus !== 'uebung') break;
    if (s.schritt !== letzter) {
      if (rechts) { await ab(1); rechts = false; }
      letzter = s.schritt; await warte(1500);
      gesehen.push({ schritt: letzter, puls: await puls(), text: await text('hinweis-text') });
      if (name) await foto(name + '-schritt' + (letzter + 1));
      continue;
    }
    if (s.schritt !== 2) {
      const p = await puls();
      if (p === 'rechts' && !rechts) { await auf(1, k.rechts); rechts = true; }
      else if (p !== 'rechts' && rechts) { await ab(1); rechts = false; }
      if ((p === 'schlag' || p === 'tritt' || p === 'spezial') && s.ich === 'frei') { await auf(2, k[p]); await ab(2); await warte(250); }
    } else {
      // warten, bis er ausholt, dann weg
      if (!links && (await puls()) === 'links') { await auf(3, k.links); links = true; await warte(700); if (name) await foto(name + '-ausholen'); }
      if (links && s.erledigt >= 0) { await warte(120); if (name) await foto(name + '-gedeckt'); await ab(3); links = false; }
      else if (links && (await S() || {}).er === 'frei') { await ab(3); links = false; }
    }
    await warte(60);
  }
  await alleAb();
  return gesehen;
}

// Ein ganzer Kampf, mit den Fingern gespielt: herangehen und abwechselnd schlagen und treten
async function kampfSpielen(k, name, tatenlos) {
  let rechts = false, n = 0, ok = true, leisten = true;
  const bilder = {};
  const halt = async () => { if (rechts) { await ab(1); rechts = false; } };
  for (let i = 0; i < 2500; i++) {
    const s = await S();
    if (!s || s.phase === 'fertig') break;
    if (i % 5 === 0) { ok = ok && await imBild(); leisten = leisten && await unterLeisten(); }
    if (s.phase === 'bereit' && !bilder.bereit) { bilder.bereit = await text('ansage'); if (name) await foto(name + '-zaehlen'); }
    if (s.phase === 'rundenende' && !bilder.ende) { await halt(); await warte(1200); bilder.ende = await text('ansage'); bilder.aktionen = await S(); if (name) await foto(name + '-rundenende'); continue; }
    if (s.phase === 'kampf') {
      if (i > 60 && !bilder.kampf) { bilder.kampf = true; if (name) await foto(name + '-kampf'); }
      if (!tatenlos) {
        if (s.abstand > 105 && !rechts) { await auf(1, k.rechts); rechts = true; }
        else if (s.abstand <= 105) await halt();
        if (s.ich === 'frei' && s.abstand <= 130) { const w = n++ % 3 === 2 ? k.tritt : k.schlag; await auf(2, w); await ab(2); }
      }
    } else await halt();
    await warte(tatenlos ? 200 : 40);
  }
  await halt();
  bilder.imBild = ok; bilder.leisten = leisten;
  return bilder;
}

// Beide Arten am Rand: hinsetzen, springen, jubeln - nichts darf aus dem Bild oder unter die Leisten
async function messeRand(w, h) {
  await alleLaden();
  for (const [rob, was] of ARTEN.flatMap(a => [[a, 'sitzen'], [a, 'sprung'], [a, 'jubel']])) {
    for (const seite of [1, -1]) {
      await starte(rob, 'still');
      await js(`(()=>{const s=BlechkrawallTest.spiel(),[a,b]=s.kaempfer;
        if(${seite}>0){a.x=260;b.x=430;}else{a.x=-430;b.x=-260;}
        const f=${seite}>0?b:a, g=${seite}>0?a:b;
        // der gewählte Roboter gehört an den Rand
        const art=BlechkrawallTest.spiel().kaempfer[0].art; f.art=art; g.art=art==='kralle'?'bo':'kralle';
        f.x=${seite}*(450-BK.ROBOTER[f.art].breite);
        if('${was}'==='sitzen'){f.aktion='sitzen';f.t=0;} else if('${was}'==='jubel'){f.aktion='jubel';f.t=0;} else {f.vy=BK.ROBOTER[f.art].sprung;f.y=0.01;g.vy=BK.ROBOTER[g.art].sprung;g.y=0.01;}
      })()`);
      let gut = true;
      for (let i = 0; i < 8; i++) { await warte(90); gut = gut && await imBild() && await unterLeisten(); }
      if (!gut) sag(w + 'x' + h + ': ' + rob + ' ' + was + ' am ' + (seite > 0 ? 'rechten' : 'linken') + ' Rand ganz im Bild', false);
      if (seite > 0 && was === 'sitzen') { if (was === 'sitzen') await warte(500); await foto('rand-' + rob + '-' + was + '-' + w + 'x' + h); }
    }
  }
  sag(w + 'x' + h + ': Sitzen, Springen und Jubeln am Rand ganz im Bild und unter den Leisten', true);
}

// Der Umriss, mit dem die Ansicht rechnet, umschließt wirklich alles Gezeichnete
async function messeUmriss() {
  await alleLaden();
  const r = await js(`(()=>{const c=document.createElement('canvas');c.width=900;c.height=700;let schlimm=0,wo='',tief=0,wt='';
    for(const art of Object.keys(BK.ROBOTER))for(const richtung of [1,-1])for(const fall of ['frei','lauf','duck','sprung','schlag','tritt','decken','getroffen','sitzen','jubel','haengt','spezial','umgeworfen']){
      const s=BK.Logik.neu(art,'still'),f=s.kaempfer[0],R=BK.ROBOTER[art];s.kaempfer[1].x=400;f.x=0;f.richtung=richtung;
      for(let t=0;t<1.2;t+=0.05){
        f.uhr=t;f.t=t;f.aktion=['schlag','tritt','getroffen','sitzen','jubel','haengt','spezial','umgeworfen'].includes(fall)?fall:'frei';f.duckt=fall==='duck';f.decken=fall==='decken';
        f.lauf=fall==='lauf'?1:0;f.phase=t*2;f.y=fall==='sprung'?40:fall==='haengt'?30:0;f.vy=fall==='sprung'?R.sprung*(1-2*t):0;
        const d=R[fall==='tritt'?'tritt':'schlag'];f.tHit=d.tHit;f.tEnde=d.tEnde;if((fall==='schlag'||fall==='tritt')&&t>d.tEnde)break;
        if(fall==='spezial')f.tHit=R.spezial.tHit;
        f.pose=BK.Posen.zielPose(R,f,(fall==='schlag'||fall==='tritt')?{x:d.reichweite,y:fall==='tritt'?d.hoehe:R.hueft+R.rumpf}:null);
        BK.Bild.figurAuf(c,f,1,450,600);
        const p=c.getContext('2d').getImageData(0,0,900,700).data,o=BK.Posen.umriss(R,f);
        let l=900,re=0,ob=700;
        for(let y=0;y<700;y++)for(let x=0;x<900;x++)if(p[(y*900+x)*4+3]>60&&!(y>596&&p[(y*900+x)*4]<20)){if(x<l)l=x;if(x>re)re=x;if(y<ob)ob=y;}
        const zuviel=Math.max((450+o.l)-l,re-(450+o.r),(600-o.o)-ob);
        if(zuviel>schlimm){schlimm=zuviel;wo=art+' '+fall+' '+t.toFixed(2);}
        // nichts im Boden: die unterste helle Zeile bei Robotern, die am Boden stehen
        if(f.y===0){let u=0;for(let y=699;y>600&&!u;y--)for(let x=0;x<900;x++){const k=(y*900+x)*4;if(p[k+3]>150&&p[k]+p[k+1]+p[k+2]>90){u=y;break;}}
          if(u-600>tief){tief=u-600;wt=art+' '+fall+' '+t.toFixed(2);}}
      }}
    return {schlimm,wo,tief,wt}})()`);
  sag('Kein Fuß und keine Hand im Boden (alle Haltungen)', r.tief <= (/^kralle (sitzen|umgeworfen)/.test(r.wt) ? 10 : 6), r.tief + ' Punkte unter der Bodenlinie ' + r.wt);
  sag('Umriss umschließt jedes gezeichnete Teil (alle Haltungen)', r.schlimm <= 2, r.schlimm.toFixed(1) + ' Punkte über den Rand ' + r.wo);
}

async function bildtafel() {
  await alleLaden();
  const url = await js(`(()=>{const faelle=['frei','lauf','schlag','tritt','decken','duck','sprung','getroffen','sitzen','jubel','haengt','spezial'],B=250,H=390;
    const gross=document.createElement('canvas');gross.width=B*faelle.length;gross.height=H*6;const z=gross.getContext('2d');z.fillStyle='#3d6570';z.fillRect(0,0,gross.width,gross.height);
    const c=document.createElement('canvas');c.width=B;c.height=H;
    Object.keys(BK.ROBOTER).forEach((art,i)=>faelle.forEach((fall,j)=>{
      const s=BK.Logik.neu(art,'still'),f=s.kaempfer[0],R=BK.ROBOTER[art];f.x=0;
      const an=fall==='schlag'||fall==='tritt',d=R[fall==='tritt'?'tritt':'schlag'];
      f.aktion=['schlag','tritt','getroffen','sitzen','jubel','haengt','spezial'].includes(fall)?fall:'frei';f.duckt=fall==='duck';f.decken=fall==='decken';
      f.lauf=fall==='lauf'?1:0;f.phase=0.62;f.y=fall==='sprung'||fall==='haengt'?30:0;f.tHit=d.tHit;f.tEnde=d.tEnde;f.t=an?d.tHit+0.02:fall==='getroffen'?0.05:0.6;f.uhr=0.4;
      if(fall==='spezial'){f.tHit=R.spezial.tHit;f.t=R.spezial.tHit+0.1;}
      f.pose=BK.Posen.zielPose(R,f,an?{x:d.reichweite,y:fall==='tritt'?d.hoehe:Math.max(R.zielMin||0,R.hueft+R.rumpf-10)}:null);
      BK.Bild.figurAuf(c,f,1,B*0.42,H-30);
      z.drawImage(c,j*B,i*H);z.fillStyle='rgba(0,0,0,0.4)';z.fillRect(j*B,i*H+H-30,B-10,2);z.fillStyle='#fff';z.font='16px sans-serif';z.fillText(art+' '+fall,j*B+6,i*H+H-8);
    }));
    return gross.toDataURL('image/png')})()`);
  fs.writeFileSync(path.join(fotos, 'haltungen.png'), Buffer.from(url.split(',')[1], 'base64'));
}

// Alle Menübilder: alles im Bild, nichts verdeckt, Zurück geht Stufe für Stufe
const ALLE_FREI = "localStorage.setItem('kinderspiele.blechkrawall.freigeschaltet','bimmel,kuppel,lux,nebelhorn')";
async function tippeAuf(sel) { const p = await mitte(sel); await auf(9, p); await ab(9); await warte(350); }
async function messeSchirm(schirm, zahl, w, h) {
  const m = await js(`(()=>{const s=document.getElementById('${schirm}'),k=[...s.querySelectorAll('button')].filter(b=>b.offsetParent!==null||getComputedStyle(b).position==='fixed'||b.classList.contains('zurueck-knopf')).map(b=>{const r=b.getBoundingClientRect();
      const oben=[[r.left+9,r.top+9],[r.right-9,r.bottom-9],[r.left+r.width/2,r.top+r.height/2]].every(([x,y])=>{const t=document.elementFromPoint(x,y);return t===b||b.contains(t)});
      return {n:b.id||b.dataset.id,l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,oben,text:b.scrollWidth<=b.clientWidth+1}});
    return {k,hoch:s.scrollHeight,sicht:s.clientHeight}})()`);
  const raus = m.k.filter(k => k.l < 0 || k.t < 0 || k.r > w + 0.5 || k.b > h + 0.5 || !k.oben || !k.text || k.h < 43.5 || k.w < 60);
  const ueber = []; for (let i = 0; i < m.k.length; i++) for (let j = i + 1; j < m.k.length; j++) { const p = m.k[i], q = m.k[j]; if (p.l < q.r - 1 && q.l < p.r - 1 && p.t < q.b - 1 && q.t < p.b - 1) ueber.push(p.n + '/' + q.n); }
  sag(w + 'x' + h + ' ' + schirm + ': alle ' + zahl + ' Knöpfe ganz im Bild, frei, nicht überlappend', m.k.length === zahl && !raus.length && !ueber.length && m.hoch <= m.sicht + 1,
    m.k.length + ' Knöpfe, ' + raus.map(k => k.n + ' ' + [k.l, k.t, k.r, k.b].map(Math.round).join(' ') + (k.text ? '' : ' Text zu breit') + (k.oben ? '' : ' verdeckt')).join('; ') + ' ' + ueber.join(' ') + ', Höhe ' + m.hoch + ' in ' + m.sicht);
  await foto('wahl-' + schirm + '-' + w + 'x' + h);
}
async function auswahl(URL, w, h) {
  await groesse(w, h, true);
  await laden(URL);
  await js(ALLE_FREI); await js("Object.keys(localStorage).filter(k=>/\\.(geschichte|liga)\\./.test(k)).forEach(k=>localStorage.removeItem(k))");
  await js(ALLE_FREI); await js("localStorage.setItem('kinderspiele.blechkrawall.schrauben','99')");
  await laden(URL);
  await messeSchirm('start-schirm', 13, w, h);
  await tippeAuf('#frei-knopf'); await messeSchirm('gegner-schirm', 8, w, h);
  await tippeAuf('#gegner-zurueck');
  sag(w + 'x' + h + ': Zurück aus der Gegnerwahl führt zum Startbild', await sichtbar('start-schirm') && !(await sichtbar('gegner-schirm')));
  await tippeAuf('#roboter-wahl [data-id=bo]'); await tippeAuf('#stufen-wahl [data-id=mittel]');
  await tippeAuf('#liga-knopf'); await messeSchirm('geschichte-schirm', 2, w, h);
  await tippeAuf('#ueberspringen-knopf'); await messeSchirm('vor-schirm', 2, w, h);
  await tippeAuf('#vor-zurueck');
  sag(w + 'x' + h + ': Zurück vom Vorstellbild führt zum Startbild, mit "Weiter" und "Neu beginnen"', await sichtbar('start-schirm') && (await text('liga-stand')) === 'Weiter mit Kampf 1 von 5 · Leicht' && await sichtbar('liga-neu'));
  await messeSchirm('start-schirm', 15, w, h);
  await tippeAuf('#liga-neu');
  await tippeAuf('#werkstatt-knopf'); await messeSchirm('werk-schirm', 18, w, h);
  await tippeAuf('#werk-zurueck');
  sag(w + 'x' + h + ': Zurück aus der Werkstatt führt zum Startbild', await sichtbar('start-schirm'));
}

// Ein Ligakampf im Schnelldurchlauf: die Uhr läuft bei klarem Vorsprung ab
async function entscheide(sieg) {
  for (let i = 0; i < 400; i++) {
    const phase = await js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return 'weg';if(s.phase==='kampf'){s.ki=[null,null];s.gefahr=null;s.kaempfer[${sieg ? 1 : 0}].akku=1;s.zeitRest=0.01;}return s.phase})()`);
    if (phase === 'fertig') { await warte(650); return true; }
    await warte(120);
  }
  return false;
}

async function ligaUndWerkstatt(URL) {
  const G = k => js(`localStorage.getItem('kinderspiele.blechkrawall.${k}')`);
  await groesse(1180, 820, true);
  await laden(URL);
  await js('localStorage.clear()');
  // alter Spielstand: früher mit Lux gewonnen, dazu Unsinn im Speicher
  await js(`localStorage.setItem('kinderspiele.blechkrawall.siege.lux.leicht','2');localStorage.setItem('kinderspiele.blechkrawall.uebung','fertig');
    localStorage.setItem('kinderspiele.blechkrawall.schrauben','kaputt');localStorage.setItem('kinderspiele.blechkrawall.ausbau.bo','x,9,-1');localStorage.setItem('kinderspiele.blechkrawall.liga.bo','quatsch:99');localStorage.setItem('kinderspiele.blechkrawall.farbe.bo','pink');localStorage.setItem('kinderspiele.blechkrawall.roboter','kuppel')`);
  await cdp('Page.navigate', { url: URL }); await warte(1500);     // "Kuppel" ist noch gesperrt: es gilt Bo
  await bis('!!window.BlechkrawallTest', 'Start');
  sag('Alter und kaputter Speicher: Startbild mit 0 Schrauben', await js(`document.getElementById('start-schrauben').getAttribute('aria-label')==='0 Schrauben'`));
  sag('Am Anfang frei: Bo, Kralle und der früher siegreiche Lux', (await js(`[...document.querySelectorAll('#roboter-wahl .wahl:not(.gesperrt)')].map(b=>b.dataset.id).join()`)) === 'bo,kralle,lux'
    && (await js(`document.querySelector('#roboter-wahl .gewaehlt').dataset.id`)) === 'bo');
  await foto('gesperrt-wahl');
  await tippeAuf('#roboter-wahl [data-id=nebelhorn]');
  sag('Gesperrter Roboter lässt sich nicht wählen, der Weg zu ihm steht da', (await js(`document.querySelector('#roboter-wahl .gewaehlt').dataset.id`)) === 'bo' && (await text('roboter-text')) === 'Nebelhorn: in der Liga besiegen');
  await tippeAuf('#roboter-wahl [data-id=bo]');
  await tippeAuf('#frei-knopf');
  sag('Als Gegner sind alle wählbar', await js(`document.querySelectorAll('#gegner-wahl button:not(.gesperrt)').length===7`));
  await tippeAuf('#gegner-zurueck');

  await tippeAuf('#stufen-wahl [data-id=mittel]'); await tippeAuf('#liga-knopf');
  await tippeAuf('#ueberspringen-knopf');
  sag('Liga: erster Gegner Bimmel, vorgestellt', await sichtbar('vor-schirm') && (await text('vor-name')) === 'Bimmel' && (await text('vor-titel')) === 'Kampf 1 von 5');
  await foto('liga-vorstellung');
  await tippeAuf('#vor-start');
  await entscheide(false);
  sag('Niederlage: 2 Schrauben, "Nochmal"', (await G('schrauben')) === '2' && (await text('nochmal-knopf')) === 'Nochmal' && /\+2/.test(await text('ergebnis-lohn')));
  await tippeAuf('#nochmal-knopf');
  sag('Wiederholt wird nur dieser Kampf', (await js('BlechkrawallTest.spiel().kaempfer[1].art')) === 'bimmel' && (await G('liga.bo')) === 'mittel:0');
  await entscheide(true);
  sag('Sieg: 5 Schrauben dazu, Bimmel freigeschaltet, "Weiter"', (await G('schrauben')) === '7' && (await text('nochmal-knopf')) === 'Weiter' && /Bimmel ist jetzt dabei/.test(await text('ergebnis-lohn')) && (await G('liga.bo')) === 'mittel:1');
  await foto('liga-ergebnis');
  // Neu laden mitten in der Liga
  await laden(URL);
  sag('Nach dem Neuladen geht die Liga bei Kampf 2 weiter', (await text('liga-stand')) === 'Weiter mit Kampf 2 von 5 · Leicht');
  await tippeAuf('#stufen-wahl [data-id=meister]');
  sag('Eine laufende Liga behält ihre Stufe', (await text('liga-stand')) === 'Weiter mit Kampf 2 von 5 · Leicht');
  await tippeAuf('#stufen-wahl [data-id=mittel]');
  await tippeAuf('#liga-knopf');
  const namen = [await text('vor-name')];
  for (let i = 1; i < 5; i++) {
    await tippeAuf('#vor-start'); await entscheide(true); await tippeAuf('#nochmal-knopf');
    if (i < 4) namen.push(await text('vor-name'));
  }
  sag('Nach dem fünften Sieg zuerst das Schlussbild', await sichtbar('geschichte-schirm') && (await js(`document.getElementById('geschichte-schirm').dataset.bild`)) === 'morgen');
  await tippeAuf('#ueberspringen-knopf');
  sag('Reihenfolge: Kuppel, Lux, Kralle, Nebelhorn', namen.join() === 'Kuppel,Lux,Kralle,Nebelhorn', namen.join());
  sag('Siegerbild nach dem fünften Sieg', await sichtbar('sieger-schirm') && /Bo hat alle fünf/.test(await text('sieger-text')) && (await G('ligasieg.bo.mittel')) === '1');
  await warte(300); await foto('siegerbild');
  await tippeAuf('#sieger-zurueck');
  sag('Zurück vom Siegerbild führt zum Startbild, Liga neu startbereit, Pokal steht da', await sichtbar('start-schirm') && !(await sichtbar('liga-neu')) && await js(`/1 Pokal/.test(document.querySelector('#stufen-wahl [data-id=mittel]').textContent)`));
  sag('Alle sechs Roboter sind frei', await js(`document.querySelectorAll('#roboter-wahl .gesperrt').length===0`));
  // Zurück mitten im Ligakampf zählt nicht
  await tippeAuf('#liga-knopf'); await tippeAuf('#vor-start'); const vorher = await G('schrauben'); await tippeAuf('#ende-knopf');
  sag('Zurück aus dem Ligakampf: zum Vorstellbild, nichts gezählt', await sichtbar('vor-schirm') && (await G('schrauben')) === vorher && (await G('liga.bo')) === 'mittel:0');
  await tippeAuf('#vor-zurueck'); await tippeAuf('#liga-neu');

  // ---- Werkstatt ----
  await js(`localStorage.setItem('kinderspiele.blechkrawall.schrauben','11');localStorage.setItem('kinderspiele.blechkrawall.ausbau.bo','')`);
  await laden(URL);
  await tippeAuf('#werkstatt-knopf');
  sag('Werkstatt: die vier Sätze wortgleich', (await js(`[...document.querySelectorAll('.ausbau small')].map(e=>e.textContent).join('|')`)) === 'Schläge treffen härter|Läuft und springt schneller|Treffer kosten weniger Akku|Hält länger durch');
  await tippeAuf('#werk-ausbau [data-id=kraft]'); await tippeAuf('#werk-ausbau [data-id=kraft]');
  sag('Kaufen kostet 3, dann 5; danach reicht es nicht für 8', (await G('schrauben')) === '3' && (await G('ausbau.bo')) === '2,0,0,0' && await js(`document.querySelector('#werk-ausbau [data-id=kraft]').disabled`));
  await tippeAuf('#werk-ausbau [data-id=akku]');
  sag('Akku gekauft, 0 Schrauben, alles gesperrt', (await G('schrauben')) === '0' && await js(`[...document.querySelectorAll('#werk-ausbau button')].every(b=>b.disabled)`));
  const bild = () => js(`document.getElementById('werk-bild').toDataURL()`);
  const gesehen = new Set();
  for (const f of ['original', 'rot', 'gelb', 'blau', 'gruen', 'violett', 'weiss']) {
    await tippeAuf('#werk-farben [data-id=' + f + ']');
    await bis(`document.getElementById('werk-bild').dataset.gezeigt==='bo:${f}'`, 'Farbe ' + f);
    gesehen.add(await bild());
    await foto('werkstatt-' + f);
  }
  sag('Sieben Farben, jede sieht anders aus, kostenlos', gesehen.size >= 6 && (await G('farbe.bo')) === 'weiss' && (await G('schrauben')) === '0', gesehen.size + ' verschiedene Bilder');
  await tippeAuf('#werk-farben [data-id=blau]');
  await laden(URL);
  await tippeAuf('#werkstatt-knopf');
  sag('Nach dem Neuladen sind Farbe und Ausbau noch da', (await js(`document.querySelector('#werk-farben .gewaehlt').dataset.id`)) === 'blau' && (await js(`document.querySelectorAll('.ausbau s i.an').length`)) === 3);
  await tippeAuf('#werk-zurueck'); await tippeAuf('#roboter-wahl [data-id=bo]'); await tippeAuf('#frei-knopf'); await tippeAuf('#gegner-wahl [data-id=kralle]');
  await bis(`BlechkrawallTest.spiel()&&BlechkrawallTest.spiel().phase==='kampf'`, 'Kampf');
  sag('Ausbau wirkt im freien Kampf, Gegner bleibt normal', await js(`(()=>{const [a,b]=BlechkrawallTest.spiel().kaempfer;return a.plus.akku===BK.WERTE.akku+8 && a.plus.kraft>1.1 && b.plus.akku===BK.WERTE.akku && b.plus.kraft===1})()`));
  await warte(400); await foto('kampf-blauer-bo');
  await tippeAuf('#ende-knopf'); await tippeAuf('#gegner-zurueck');
  await tippeAuf('#liga-knopf'); await tippeAuf('#vor-start');
  await bis(`BlechkrawallTest.spiel()&&BlechkrawallTest.spiel().phase==='kampf'`, 'Ligakampf');
  sag('In der Liga ist der Gegner im selben Maß ausgebaut', await js(`(()=>{const [a,b]=BlechkrawallTest.spiel().kaempfer;return JSON.stringify(a.plus)===JSON.stringify(b.plus)&&b.plus.akku===BK.WERTE.akku+8})()`));
  await js('BlechkrawallTest.beende()');

  // ---- Alle Farben an allen Robotern, als Tafel ----
  await alleLaden();
  const url = await js(`(()=>{const farben=Object.keys(BK.FARBEN),B=190,H=300;
    const gross=document.createElement('canvas');gross.width=B*7;gross.height=H*6;const z=gross.getContext('2d');z.fillStyle='#3d6570';z.fillRect(0,0,gross.width,gross.height);
    const c=document.createElement('canvas');c.width=B;c.height=H;c.style.cssText='position:fixed;left:0;top:0;width:'+B+'px;height:'+H+'px';document.body.appendChild(c);
    Object.keys(BK.ROBOTER).forEach((art,i)=>farben.forEach((f,j)=>{BK.Bild.farbe(art,f);BK.Bild.vorschau(c,art);z.drawImage(c,j*B,i*H,B,H);z.fillStyle='#fff';z.font='15px sans-serif';z.fillText(art+' '+f,j*B+6,i*H+16);}));
    c.remove();return gross.toDataURL('image/png')})()`);
  fs.writeFileSync(path.join(fotos, 'farben.png'), Buffer.from(url.split(',')[1], 'base64'));
  sag('Farbtafel erzeugt', true);

  // ---- Gleich gegen gleich: in jeder eigenen Lackierung sieht der Gegner deutlich anders aus ----
  await js(`(async()=>{for(const a of Object.keys(BK.ROBOTER))await BK.Bild.laden('dock',[a,a]);return 1})()`);
  const paare = await js(`(()=>{const farben=Object.keys(BK.FARBEN),B=330,H=300,werte=[];
    const gross=document.createElement('canvas');gross.width=B*7;gross.height=H*6;const z=gross.getContext('2d');z.fillStyle='#3d6570';z.fillRect(0,0,gross.width,gross.height);
    const neu=()=>{const c=document.createElement('canvas');c.width=165;c.height=H;return c};
    Object.keys(BK.ROBOTER).forEach((art,i)=>farben.forEach((f,j)=>{
      BK.Bild.farbe(art,f);
      const R=BK.ROBOTER[art],k=BK.Logik.neu(art,'still').kaempfer[0];k.x=0;k.pose=BK.Posen.grundPose(R,0);
      const o=BK.Posen.umriss(R,k),mm=Math.min(165/(o.r-o.l+10),H/(o.o+30)),a=neu(),b=neu();
      for(const [c,gegner] of [[a,false],[b,true]])BK.Bild.figurAuf(c,k,mm,165/2-(o.l+o.r)/2*mm,H-9*mm,gegner);
      const p=a.getContext('2d').getImageData(0,0,165,H).data,q=b.getContext('2d').getImageData(0,0,165,H).data;
      let n=0,summe=0;for(let x=0;x<p.length;x+=4)if(p[x+3]>200){n++;summe+=Math.hypot(p[x]-q[x],p[x+1]-q[x+1],p[x+2]-q[x+2]);}
      werte.push([art,f,Math.round(summe/n)]);
      z.drawImage(a,j*B,i*H);z.drawImage(b,j*B+165,i*H);z.fillStyle='#fff';z.font='15px sans-serif';z.fillText(art+' '+f,j*B+6,i*H+16);z.fillStyle='rgba(0,0,0,0.5)';z.fillRect(j*B+B-2,i*H,2,H);
    }));
    return {werte,bild:gross.toDataURL('image/png')}})()`);
  fs.writeFileSync(path.join(fotos, 'gleich-gegen-gleich.png'), Buffer.from(paare.bild.split(',')[1], 'base64'));
  const knapp = paare.werte.slice().sort((a, b) => a[2] - b[2]);
  sag('Gleich gegen gleich: in allen 42 Lackierungen sieht der Gegner deutlich anders aus', paare.werte.length === 42 && knapp[0][2] >= 30, 'geringster Farbunterschied: ' + knapp.slice(0, 6).map(w => w.join(' ')).join(', '));
  await js('localStorage.clear()'); await js(ALLE_FREI); await js("localStorage.setItem('kinderspiele.blechkrawall.uebung','fertig')");
}

// ---- Die Geschichte der Liga ----
const TEXT = {
  fund: ['In der alten Werfthalle liegt ein kleiner Roboter.', 'Seine grüne Lampe leuchtet noch!'],
  werkstatt: ['Die ganze Nacht wird geschraubt.', 'Dann macht Bo sein Auge auf.'],
  bimmel: ['Die Werft-Liga beginnt!', 'Auf den Schienen kommt Bimmel angerauscht.'],
  kuppel: ['Auf dem Schrottplatz wartet Kuppel.', 'Den wirft so schnell nichts um.'],
  lux: ['Sturm am Leuchtturm!', 'Lux hat die längsten Beine im Hafen.'],
  kralle: ['Es regnet im Trockendock.', 'Kralle angelt sich seine Gegner.'],
  nebelhorn: ['Das Finale!', 'Nebelhorn hat noch nie verloren.'],
  bo: ['Klein, rot und frech:', 'Bo hüpft in die Arena.']
};
const NAME = { bo: 'Bo', kralle: 'Kralle', bimmel: 'Bimmel', kuppel: 'Kuppel', lux: 'Lux', nebelhorn: 'Nebelhorn' };
const schlussText = a => a === 'nebelhorn' ? ['Der Rost ist ab, der Pokal ist da.', 'Jetzt sind alle Freunde.']
  : ['Nebelhorn war nie böse, nur verrostet.', NAME[a] + ' holt den Pokal, und alle sind Freunde.'];
const KINO = () => js(`(()=>{const s=['vor-schirm','geschichte-schirm'].map(i=>document.getElementById(i)).find(e=>!e.hidden);if(!s)return null;
  const i=s.querySelector('.kino-schicht:last-child img'),c=s.querySelector('.kino-figur'),R=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}};
  return {schirm:s.id,bild:s.dataset.bild,geladen:!!i&&i.naturalWidth===1344&&i.src.includes('story-'+s.dataset.bild+'.webp'),zeilen:[...s.querySelectorAll('.kino-text p')].map(p=>p.textContent),
    figur:c&&c.dataset.gezeigt||'',kasten:c&&c.dataset.kasten||'',rahmen:R(s.querySelector('.kino-rahmen')),text:R(s.querySelector('.kino-text')),px:parseFloat(getComputedStyle(s.querySelector('.kino-text p')).fontSize),ton:BK.Ton.szeneName()}})()`);
const wartebild = () => bis(`(()=>{const s=['vor-schirm','geschichte-schirm'].map(i=>document.getElementById(i)).find(e=>!e.hidden);const i=s&&s.querySelector('.kino-schicht:last-child img');return !!i&&i.naturalWidth>0})()`, 'Geschichtsbild');
const ganz = k => k && k.geladen && k.ton === k.bild && k.zeilen.join('|') === (k.bild === 'morgen' ? '' : (TEXT[k.bild] || []).join('|'));

async function geschichte(URL) {
  const G = k => js(`localStorage.getItem('kinderspiele.blechkrawall.${k}')`);
  const S = k => `localStorage.setItem('kinderspiele.blechkrawall.${k[0]}','${k[1]}')`;
  const BILD = () => js(`['vor-schirm','geschichte-schirm'].map(i=>document.getElementById(i)).filter(e=>!e.hidden).map(e=>e.dataset.bild).join()`);
  const frisch = async () => { await js('localStorage.clear()'); await js(ALLE_FREI); await js(S(['uebung', 'fertig'])); await laden(URL); };
  await groesse(1180, 820, true);
  await laden(URL);

  // die ganze Liga mit jedem der sechs Roboter
  await frisch();
  sag('Ohne gesehene Bilder gibt es keinen Knopf "Geschichte"', await js(`(async()=>{return document.getElementById('liga-geschichte').hidden})()`));
  for (const [nr, a] of ARTEN.entries()) {
    await tippeAuf('#roboter-wahl [data-id=' + a + ']'); await tippeAuf('#liga-knopf');
    if (nr === 0) {
      for (const id of ['fund', 'werkstatt']) {
        await wartebild(); await warte(2300);
        const k = await KINO();
        sag('Vorgeschichte "' + id + '": Bild, Text wortgleich, Geräusch', k.schirm === 'geschichte-schirm' && k.bild === id && ganz(k), JSON.stringify([k.bild, k.zeilen, k.ton, k.geladen]));
        await tippeAuf('#geschichte-schirm .kino-buehne');
      }
    }
    const reihe = ['bimmel', 'kuppel', 'lux', 'kralle', 'nebelhorn'].map(g => g === a ? 'bo' : g), gesehen = [];
    let ok = true, mehr = '';
    for (let i = 0; i < 5; i++) {
      await wartebild();
      const k = await KINO();
      gesehen.push(k.bild);
      const karte = [await text('vor-titel'), await text('vor-name'), await text('vor-arena')].join(' / ');
      if (!(k.schirm === 'vor-schirm' && ganz(k) && karte.startsWith('Kampf ' + (i + 1) + ' von 5 / ' + NAME[reihe[i]] + ' / ') && / · Leicht$/.test(karte))) { ok = false; mehr += JSON.stringify([k.bild, k.zeilen, karte]); }
      await tippeAuf('#vor-start'); await entscheide(true); await tippeAuf('#nochmal-knopf');
    }
    sag(NAME[a] + ': vor jedem Kampf das richtige Bild, Kampf, Name, Arena, Stufe', ok && gesehen.join() === reihe.join(), gesehen.join() + ' ' + mehr);
    await wartebild(); await bis(`BK.Ton.szeneName()==='morgen'`, 'Schlussbild');
    if (a !== 'nebelhorn') await bis(`!!document.querySelector('#geschichte-schirm .kino-figur[data-gezeigt]')`, 'Roboter im Schlussbild');
    await warte(2300);
    const k = await KINO();
    sag(NAME[a] + ': Schlussbild mit den richtigen Sätzen, ' + (a === 'nebelhorn' ? 'ohne zweiten Roboter' : 'der eigene Roboter jubelt'),
      k.bild === 'morgen' && k.geladen && k.zeilen.join('|') === schlussText(a).join('|') && k.figur === (a === 'nebelhorn' ? '' : a + ':original'), JSON.stringify([k.zeilen, k.figur, k.kasten]));
    await tippeAuf('#geschichte-schirm .kino-buehne');
    sag(NAME[a] + ': danach das Siegerbild', await sichtbar('sieger-schirm') && (await text('sieger-text')).startsWith(NAME[a]));
    await tippeAuf('#sieger-zurueck');
  }
  sag('Alle neun Bilder sind gemerkt', (await G('geschichte.bilder')).split(',').length === 9, await G('geschichte.bilder'));

  // Vorgeschichte nur einmal, "Geschichte" zeigt alles Gesehene
  await laden(URL);
  await tippeAuf('#roboter-wahl [data-id=kralle]'); await tippeAuf('#liga-knopf');
  sag('Vorgeschichte nur einmal: die nächste Liga beginnt gleich mit dem Gegnerbild', await sichtbar('vor-schirm') && (await BILD()) === 'bimmel');
  await tippeAuf('#vor-zurueck');
  sag('Zurück vom Gegnerbild führt zum Startbild, das Geräusch ist aus', await sichtbar('start-schirm') && (await js('BK.Ton.szeneName()')) === '');
  await tippeAuf('#liga-geschichte');
  const rueck = [];
  for (let i = 0; i < 9; i++) { await warte(400); rueck.push(await BILD()); await tippeAuf('#geschichte-schirm .kino-buehne'); await warte(400); await tippeAuf('#geschichte-schirm .kino-buehne'); }
  sag('"Geschichte": alle gesehenen Bilder der Reihe nach, dann wieder das Startbild', rueck.join() === 'fund,werkstatt,bimmel,kuppel,lux,kralle,nebelhorn,bo,morgen' && await sichtbar('start-schirm'), rueck.join());
  await tippeAuf('#liga-geschichte'); await tippeAuf('#geschichte-zurueck');
  sag('Zurück aus der Geschichte führt zum Startbild', await sichtbar('start-schirm'));
  await tippeAuf('#liga-geschichte'); await tippeAuf('#ueberspringen-knopf');
  sag('Überspringen aus der Geschichte führt zum Startbild', await sichtbar('start-schirm'));

  // laufende Liga aus 7.1: Vorgeschichte kommt trotzdem, der Stand bleibt
  await frisch();
  await js(S(['liga.bo', 'mittel:2'])); await js(S(['schrauben', '13'])); await js(S(['ausbau.bo', '1,0,2,0'])); await laden(URL);
  sag('Liga aus 7.1: Kampf 3 wartet', (await text('liga-stand')) === 'Weiter mit Kampf 3 von 5 · Leicht');
  await tippeAuf('#liga-knopf');
  sag('Liga aus 7.1: zuerst die Vorgeschichte', await sichtbar('geschichte-schirm') && (await BILD()) === 'fund');
  await tippeAuf('#geschichte-zurueck');
  sag('Zurück aus der Vorgeschichte: Startbild; beim nächsten Mal kommt sie wieder', await sichtbar('start-schirm') && (await G('geschichte.vorgeschichte')) === null);
  await tippeAuf('#liga-knopf'); await tippeAuf('#ueberspringen-knopf');
  sag('Überspringen führt zum Gegnerbild, Kampf 3 von 5 gegen Lux, Stand unverändert', await sichtbar('vor-schirm') && (await BILD()) === 'lux' && (await text('vor-titel')) === 'Kampf 3 von 5'
    && (await G('liga.bo')) === 'mittel:2' && (await G('schrauben')) === '13' && (await G('ausbau.bo')) === '1,0,2,0' && (await G('geschichte.vorgeschichte')) === 'gesehen');
  await tippeAuf('#vor-start'); await entscheide(false); await tippeAuf('#nochmal-knopf');
  sag('Nach einer Niederlage führt "Nochmal" direkt in den Kampf', !!(await js('BlechkrawallTest.spiel()&&BlechkrawallTest.spiel().kaempfer[1].art==="lux"')) && await js(`document.getElementById('vor-schirm').hidden`));
  await js('BlechkrawallTest.beende()');

  // Tippen zeigt erst den ganzen Text, dann blättert es
  await frisch();
  await tippeAuf('#liga-knopf'); await warte(100);
  const vorTipp = await js(`document.querySelectorAll('#geschichte-schirm p.da').length`);
  await tippeAuf('#geschichte-schirm .kino-buehne');
  sag('Erster Tipp zeigt beide Zeilen, ohne zu blättern', vorTipp < 2 && (await js(`document.querySelectorAll('#geschichte-schirm p.da').length`)) === 2 && (await BILD()) === 'fund', 'vorher ' + vorTipp);
  await warte(100); await tippeAuf('#geschichte-schirm .kino-buehne');
  sag('Zweiter Tipp blättert weiter', (await BILD()) === 'werkstatt');

  // Bewegung reduzieren: die Bilder stehen still
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await js(S(['geschichte.bilder', 'morgen'])); await js(S(['geschichte.sieger', 'bo'])); await js(S(['farbe.bo', 'blau'])); await laden(URL);
  await tippeAuf('#liga-geschichte');
  await bis(`!!document.querySelector('.kino-figur[data-gezeigt]')`, 'Roboter'); await warte(1200);
  const eins = await js(`document.querySelector('.kino-figur').toDataURL()`); await warte(500);
  sag('Bewegung reduzieren: kein Heranfahren, der Roboter steht still', (await js(`getComputedStyle(document.querySelector('#geschichte-schirm .kino-schicht')).animationName`)) === 'none' && eins === await js(`document.querySelector('.kino-figur').toDataURL()`));
  sag('Schlussbild: der Roboter trägt die Werkstattfarbe', (await KINO()).figur === 'bo:blau');
  await cdp('Emulation.setEmulatedMedia', { features: [] });

  // fehlende Bilder halten die Liga nie auf
  await frisch();
  await cdp('Network.setBlockedURLs', { urls: ['*story-*'] });
  await tippeAuf('#liga-knopf'); await warte(2300);
  let k = await KINO();
  sag('Fehlendes Bild: Text steht trotzdem da', k.schirm === 'geschichte-schirm' && !k.geladen && k.zeilen.join('|') === TEXT.fund.join('|'));
  await tippeAuf('#geschichte-schirm .kino-buehne'); await warte(2300); await tippeAuf('#geschichte-schirm .kino-buehne'); await warte(500);
  sag('Fehlendes Gegnerbild: Kopf als Ersatz, Name und Start da', await sichtbar('vor-schirm') && await js(`!document.getElementById('vor-bild').hidden`) && (await text('vor-name')) === 'Bimmel');
  await foto('fehlendes-bild');
  await tippeAuf('#vor-start'); await bis('!!BlechkrawallTest.spiel()', 'Kampf trotz fehlendem Bild');
  sag('Fehlendes Bild: der Kampf beginnt', true);
  await js('BlechkrawallTest.beende()');
  await cdp('Network.setBlockedURLs', { urls: [] });

  // Fotos: jedes Bild in drei Größen, das Schlussbild mit allen sechs Robotern
  for (const [w, h] of [[1180, 820], [844, 390], [667, 331]]) {
    await groesse(w, h, true);
    await frisch();
    await js(S(['geschichte.bilder', 'fund,werkstatt,bimmel,kuppel,lux,kralle,nebelhorn,bo'])); await laden(URL);
    let gut = true, mehr = '';
    const messe = async (name) => {
      await wartebild(); await js('BK.Kino.allesZeigen()'); await warte(1100);
      const k = await KINO(), r = k.rahmen, f = (r.r - r.l) / 1344;
      // Text liest sich (groß genug), liegt im Bild; unter dem Bild oder höchstens im unteren Viertel
      let passt = k.px >= (h > 560 ? 22 : 16) && k.text.l >= 0 && k.text.r <= w && k.text.b <= h && (h > 560 ? k.text.t >= r.b - 1 : k.text.t >= r.t + (r.b - r.t) * 0.72);
      if (k.kasten) {
        const [l, o, re, u] = k.kasten.split(' ').map(Number), q = { l: r.l + l * f, t: r.t + o * f, r: r.l + re * f, b: r.t + u * f };
        const ueber = await js(`[...document.querySelectorAll('#geschichte-schirm .kino-text, #geschichte-schirm button')].some(e=>{const a=e.getBoundingClientRect();return a.left<${q.r}&&a.right>${q.l}&&a.top<${q.b}&&a.bottom>${q.t}})`);
        passt = passt && !ueber && l >= 800 && re <= 1165 && o >= 350;
      }
      if (!passt) { gut = false; mehr += ' ' + name + ' ' + JSON.stringify([k.px, k.text, r, k.kasten]); }
      await foto(name + '-' + w + 'x' + h);
    };
    await tippeAuf('#liga-geschichte');
    for (let i = 0; i < 8; i++) { await messe('geschichte-' + await BILD()); await warte(100); await tippeAuf('#geschichte-schirm .kino-buehne'); }
    for (const a of ARTEN) {
      await js(S(['geschichte.bilder', 'morgen'])); await js(S(['geschichte.sieger', a]));
      await tippeAuf('#liga-geschichte');
      if (a !== 'nebelhorn') await bis(`!!document.querySelector('.kino-figur[data-gezeigt]')`, 'Roboter ' + a);
      await messe('schluss-' + a); await tippeAuf('#ueberspringen-knopf');
    }
    for (const g of ['bimmel', 'kuppel', 'lux', 'kralle', 'nebelhorn', 'bo']) {
      const i = ['bimmel', 'kuppel', 'lux', 'kralle', 'nebelhorn'].indexOf(g);
      await js(S(['geschichte.vorgeschichte', 'gesehen'])); await js(S(['liga.' + (g === 'bo' ? 'bimmel' : 'bo'), 'mittel:' + Math.max(0, i)]));
      await tippeAuf('#roboter-wahl [data-id=' + (g === 'bo' ? 'bimmel' : 'bo') + ']'); await tippeAuf('#liga-knopf');
      await messe('gegner-' + g);
      const knapp = await js(`(()=>{const k=document.querySelector('.vor-karte').getBoundingClientRect(),s=document.getElementById('vor-start').getBoundingClientRect(),t=document.querySelector('#vor-schirm .kino-text').getBoundingClientRect(),z=document.getElementById('vor-zurueck').getBoundingClientRect();
        const frei=(a,b)=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1;return [k,s,t].every(a=>a.left>=0&&a.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight)&&frei(k,z)&&frei(k,s)&&frei(s,t)&&frei(k,t)})()`);
      if (!knapp) { gut = false; mehr += ' ' + g + ': Karte, Text, Start'; }
      await tippeAuf('#vor-zurueck');
    }
    sag(w + 'x' + h + ': alle Bilder fotografiert, Text groß und frei, Roboter nie verdeckt, Knöpfe ganz im Bild', gut, mehr);
  }
  await js('localStorage.clear()'); await js(ALLE_FREI); await js(S(['uebung', 'fertig']));
  await groesse(1180, 820, true);
}

// nur die Kachel auf der Startseite (auch für NUR=kachel)
async function kachel(basis) {
  for (const [w, h] of [[1180, 820], [844, 390], [667, 331]]) {
    await groesse(w, h, true);
    await cdp('Page.navigate', { url: basis + 'index.html' }); await warte(900);
    const ka = await js(`(()=>{const a=[...document.querySelectorAll('a.kachel')],k=a.find(e=>e.textContent.trim()==='Blechkrawall'),r=k.getBoundingClientRect(),i=k.querySelector('img'),q=a[0].getBoundingClientRect();k.scrollIntoView({block:'end'});return {name:k.textContent.trim(),geladen:i.complete&&i.naturalWidth===720,w:r.width,h:r.height,qw:q.width,quer:document.documentElement.scrollWidth<=innerWidth}})()`);
    sag(w + 'x' + h + ': Kachel "Blechkrawall" da, Bild geladen, gleich groß wie die anderen', ka.name === 'Blechkrawall' && ka.geladen && Math.abs(ka.w - ka.qw) < 1 && ka.quer, ka.w.toFixed(0) + ' x ' + ka.h.toFixed(0));
    await warte(300); await foto('startseite-' + w + 'x' + h);
  }
}

async function pruefen(basis) {
  const URL = basis + 'spiele/blechkrawall/';
  if (process.env.NUR === 'kachel') { await kachel(basis); return; }
  if (process.env.NUR === 'liga') { for (const [w, h] of [[1180, 820], [844, 390], [667, 331]]) await auswahl(URL, w, h); await ligaUndWerkstatt(URL); return; }
  if (process.env.NUR === 'geschichte') { await groesse(1180, 820, true); await laden(URL); await geschichte(URL); return; }
  // ---- iPad quer mit Fingern ----
  await groesse(1180, 820, true);
  await laden(URL);
  await js('localStorage.clear()'); await js(ALLE_FREI);
  await laden(URL);
  await foto('start-1180x820');
  const z = await mitte('#menue-knopf');
  sag('Zurück im Startbild: oben links, mindestens 112 x 52', z.w >= 112 && z.h >= 52 && z.l < 40 && z.t < 40, z.w.toFixed(0) + ' x ' + z.h.toFixed(0));
  sag('Startbild: sechs Roboter, drei Stufen, Versionszeile', await js(`document.querySelectorAll('#roboter-wahl button').length===6 && [...document.querySelectorAll('#stufen-wahl b')].map(b=>b.textContent).join()==='Leicht,Mittel,Schwer' && /Version \\d+\\.\\d+/.test(document.querySelector('#start-schirm .version').textContent)`));
  await js(`document.getElementById('frei-knopf').click()`);
  sag('Gegnerwahl: sechs Roboter mit ihren Sätzen, dazu "Zufall"', await js(`document.querySelectorAll('#gegner-wahl button').length===7 && document.querySelector('#gegner-wahl [data-id=zufall] b').textContent==='Zufall' && [...document.querySelectorAll('#gegner-wahl small')].map(b=>b.textContent).slice(2,6).join('|')==='Stark aus dem Anlauf|Deckt am besten|Lange Beine, starke Tritte|Riesig, langsam, bärenstark'`));
  await js(`document.getElementById('gegner-zurueck').click();document.querySelector('#roboter-wahl [data-id=kralle]').click();document.querySelector('#stufen-wahl [data-id=schwer]').click()`);
  await laden(URL);
  sag('Wahl wird lokal gemerkt', await js(`localStorage.getItem('kinderspiele.blechkrawall.roboter')==='kralle' && localStorage.getItem('kinderspiele.blechkrawall.stufe')==='schwer' && document.querySelector('#roboter-wahl .gewaehlt').dataset.id==='kralle' && document.querySelector('#stufen-wahl .gewaehlt').dataset.id==='schwer'`));
  await js(`localStorage.setItem('kinderspiele.blechkrawall.stufe','leicht')`); await laden(URL);
  sag('Alter Spielstand auf der früheren ersten Stufe: heute Leicht', await js(`document.querySelector('#stufen-wahl .gewaehlt b').textContent==='Leicht'`));
  await js(`document.querySelector('#roboter-wahl [data-id=bo]').click();document.querySelector('#stufen-wahl [data-id=mittel]').click();document.getElementById('frei-knopf').click()`);
  sag('Kein Ton vor der ersten Berührung', await js(`BK.Ton.zustand()==='aus'`));
  const tippe = tippeAuf;
  await warte(500);

  const k = {};
  if (!process.env.SCHNELL) {      // SCHNELL=1 überspringt Übung und ganze Kämpfe (nur beim Entwickeln)
  // ---- Erster Start: Übung kommt von selbst, Zurück bricht ab, ohne sie abzuhaken ----
  await tippe('#gegner-wahl [data-id=kralle]'); await bis('!!BlechkrawallTest.spiel()', 'Kampfbild');
  sag('Ton läuft nach der Berührung', await js(`BK.Ton.zustand()==='running'`));
  sag('Erster Start: zuerst die Übung, mit Überspringen', (await S()).modus === 'uebung' && await sichtbar('hinweis'));
  await tippe('#ende-knopf');
  sag('Zurück aus der Übung führt zur Gegnerwahl', await sichtbar('gegner-schirm'));
  await tippe('#gegner-wahl [data-id=kralle]'); await bis('!!BlechkrawallTest.spiel()', 'Kampfbild');
  sag('Abgebrochene Übung kommt beim nächsten Start wieder', (await S()).modus === 'uebung');
  for (const n of ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt', 'spezial']) k[n] = await kn(n);
  const gesehen = await uebungSpielen(k, 'uebung');
  sag('Übung: vier Schritte nacheinander, der vierte mit Spezial', gesehen.map(g => g.schritt).join() === '0,1,2,3' && /4 von 4/.test(gesehen[3] && gesehen[3].text), JSON.stringify(gesehen.map(g => g.schritt + ':' + g.puls)));
  sag('Übung: Satz zum Decken steht da', !!gesehen[2] && /Lauf weg, wenn er zuschlägt\. Dann deckst du dich\./.test(gesehen[2].text));
  const danach = await S();
  sag('Nach der Übung beginnt der Kampf von selbst', !!danach && danach.modus === 'kampf' && await js(`localStorage.getItem('kinderspiele.blechkrawall.uebung')==='fertig'`));

  // ---- Ganzer Kampf auf Leicht: Sieg ----
  await js(`(()=>{const g=BlechkrawallTest.spiel().kaempfer[1];g.plus.akku=30;g.akku=30})()`);      // kurzer Akku: geprüft wird der Ablauf, nicht das Können
  const sieg = await kampfSpielen(k, 'sieg-bo');
  let s = await S();
  await warte(700); await foto('ergebnis-gewonnen');
  sag('Kampf auf Leicht mit Fingern gewonnen: zwei Runden', !!s && s.phase === 'fertig' && s.sieger === 0 && s.punkte[0] === 2, JSON.stringify(s && s.punkte));
  sag('Vor der Runde wird gezählt', /[123]|Los/.test(sieg.bereit || ''), sieg.bereit);
  sag('Nach der Runde: Sieger jubelt, Verlierer sitzt', !!sieg.aktionen && sieg.aktionen.ich === 'jubel' && sieg.aktionen.er === 'sitzen', sieg.ende + ' ' + JSON.stringify(sieg.aktionen && [sieg.aktionen.ich, sieg.aktionen.er]));
  sag('iPad: die Roboter waren immer ganz im Bild und unter den Leisten', sieg.imBild && sieg.leisten, sieg.imBild + ' ' + sieg.leisten + ' ' + await js('window.__raus||""'));
  sag('Ergebnis: "Gewonnen!", Rundenstand, Nochmal, Zurück', await sichtbar('ergebnis') && (await text('ergebnis-titel')) === 'Gewonnen!' && /Runden 2 : [01]/.test(await text('ergebnis-stand')), await text('ergebnis-stand'));
  sag('Sieg wird gezählt', await js(`localStorage.getItem('kinderspiele.blechkrawall.siege.bo.mittel')==='1'`));
  await tippe('#nochmal-knopf');
  s = await S();
  sag('Nochmal startet einen neuen Kampf', !!s && s.modus === 'kampf' && s.punkte.join() === '0,0' && !(await sichtbar('ergebnis')));
  await tippe('#ende-knopf');
  sag('Zurück aus dem Kampf zählt nicht als Niederlage und führt zur Gegnerwahl', await sichtbar('gegner-schirm') && await js(`localStorage.getItem('kinderspiele.blechkrawall.siege.bo.mittel')==='1'`));

  // ---- Niederlage: auf Schwer nur dastehen ----
  await js(`document.getElementById('gegner-zurueck').click();document.querySelector('#stufen-wahl [data-id=meister]').click();document.getElementById('frei-knopf').click()`);
  await tippe('#gegner-wahl [data-id=kralle]'); await bis('!!BlechkrawallTest.spiel()', 'Kampfbild');
  sag('Übung kommt danach nicht mehr von selbst', (await S()).modus === 'kampf');
  const nied = await kampfSpielen(k, 'niederlage', true);
  await warte(700); await foto('ergebnis-verloren');
  sag('Niederlage: "Knapp verloren", Rundenstand, kein Sieg gezählt', (await text('ergebnis-titel')) === 'Knapp verloren' && /Runden [01] : 2/.test(await text('ergebnis-stand')) && await js(`localStorage.getItem('kinderspiele.blechkrawall.siege.bo.meister')===null`), await text('ergebnis-stand'));
  sag('Niederlage: immer ganz im Bild', nied.imBild && nied.leisten);
  await tippe('#fertig-knopf');
  sag('Zurück aus dem Ergebnis führt zur Gegnerwahl', await sichtbar('gegner-schirm') && !(await sichtbar('ergebnis')));

  // ---- Übung überspringen mit zweitem Finger ----
  await js('BlechkrawallTest.uebung()'); await warte(400);
  await auf(1, k.rechts); await tippe('#weiter-knopf'); await alleAb();
  sag('Überspringen (auch mit zweitem Finger) beendet die Übung', !(await S()) && await sichtbar('gegner-schirm'));
  }

  // Frische Seite: nach den vielen nachgestellten Berührungen verschluckt der Prüf-Browser sonst Wischbewegungen
  await groesse(1180, 820, true);
  await laden(URL);
  await starte('bo', 'still');
  for (const n of ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt', 'spezial']) k[n] = await kn(n);
  const feld = await mitte('#feld'), streifen = await mitte('#streifen');
  const kr = await mitte('#pfeile'), rund = ['schlag', 'tritt', 'spezial'].map(n => k[n]);
  sag('iPad: Knöpfe etwa 104 px, Steuerkreuz über 220 px', rund.every(r => r.w >= 100 && r.h >= 100) && kr.w >= 220 && kr.h >= 220, rund.map(r => r.w.toFixed(0)).join(',') + ', Kreuz ' + kr.w.toFixed(0));
  sag('Knöpfe liegen unter dem Kampfbild, nichts verdeckt', Object.values(k).every(r => r.t >= feld.b - 0.5) && streifen.t >= feld.b - 0.5);
  const ende = await mitte('#ende-knopf');
  sag('Zurück im Kampf: oben links, mindestens 112 x 52', ende.w >= 112 && ende.h >= 52 && ende.l < 40 && ende.t < 40);
  await foto('kampf-1180x820');

  // laufen und schlagen gleichzeitig
  let a = await F(), e;
  await auf(1, k.rechts); await warte(250); await auf(2, k.schlag); await warte(60);
  let b = await F();
  sag('Zwei Finger: laufen und schlagen gleichzeitig', b.aktion === 'schlag' && b.x > a.x + 20 && b.an.includes('rechts') && b.an.includes('schlag'), JSON.stringify(b));
  await warte(120); let c = await F();
  sag('Beim Schlag läuft er weiter', c.x > b.x + 5, b.x.toFixed(0) + ' -> ' + c.x.toFixed(0));
  await ab(2);
  e = await E(); sag('Schlag losgelassen, der Pfeil bleibt gedrückt', e.rechts && (await F()).an.join() === 'rechts', JSON.stringify(e));
  await ab(1);
  sag('Beide losgelassen: nichts gedrückt', nichts(await E()) && (await F()).an.length === 0);

  // Daumen rutscht von Pfeil zu Pfeil
  await auf(1, k.links);
  sag('Daumen auf Links', (await E()).links);
  await zieh(1, k.runter);
  e = await E(); sag('Rutscht auf Ducken', e.runter && !e.links, JSON.stringify(e));
  await warte(150); sag('Roboter duckt sich', (await F()).duckt);
  await zieh(1, k.rechts);
  e = await E(); sag('Rutscht auf Rechts', e.rechts && !e.runter, JSON.stringify(e));
  await zieh(1, k.runter); await zieh(1, k.hoch);
  e = await E(); await warte(120); sag('Rutscht auf Springen: Roboter springt', e.hoch && !e.runter && (await F()).y > 0);
  await js(`BlechkrawallTest.spiel().__n=0;(()=>{const s=BlechkrawallTest.spiel(),f=s.kaempfer[0];let war=f.y>0;const z=()=>{if(BlechkrawallTest.spiel()!==s)return;const l=f.y>0;if(l&&!war)s.__n++;war=l;requestAnimationFrame(z)};z()})()`);
  await warte(2600); sag('Daumen bleibt oben liegen: Roboter springt immer wieder', await js('BlechkrawallTest.spiel().__n') >= 2, await js('BlechkrawallTest.spiel().__n') + ' weitere Sprünge');
  await auf(2, k.tritt); await warte(60); { const h = await F(); sag('Daumen liegt oben, Tritt dazu: Sprungangriff', h.aktion === 'tritt' && h.y > 0, JSON.stringify(h)); } await ab(2);
  await zieh(1, { x: k.rechts.x, y: k.hoch.y });
  e = await E(); sag('Ecke neben Springen: springen und laufen zugleich', e.hoch && e.rechts, JSON.stringify(e));
  // Loslassen weit außerhalb
  // Der Daumen bleibt liegen: kleine Wege genügen, die Mitte ist neutral, über den Rand hinaus steuert er weiter
  await zieh(1, { x: kr.x, y: kr.y });
  sag('Daumen in der Mitte: nichts gedrückt', nichts(await E()));
  const wohin = async (dx, dy) => { await zieh(1, { x: kr.x + dx, y: kr.y + dy }); const e = await E(); return Object.keys(e).filter(n => e[n]).join('+'); };
  const wege = [await wohin(40, 0), await wohin(-40, 0), await wohin(0, 40), await wohin(0, -40), await wohin(-40, -40), await wohin(40, 12)];
  sag('Daumen liegt und schiebt 40 px: jede Richtung kommt an', wege.join() === 'rechts,links,runter,hoch,links+hoch,rechts', wege.join());
  await js(`(()=>{const d=BK.Steuerung.eingabe.drueck;d.length=0;return 0})()`);
  await wohin(40, -28); await wohin(40, -26); await wohin(40, -28);
  sag('An der Grenze zum Springen flackert nichts', (await js(`BK.Steuerung.eingabe.drueck.filter(d=>d==='sprung').length`)) <= 1);
  sag('Weit über den Rand gezogen: steuert weiter', await wohin(420, 10) === 'rechts');
  await zieh(1, { x: 590, y: 200 });
  sag('Finger ins Kampfbild gezogen: steuert weiter, kein Angriff', (await E()).rechts && !(await F()).an.some(n => /schlag|tritt|spezial/.test(n)));
  await ab(1);
  sag('Außerhalb losgelassen: kein hängender Knopf', nichts(await E()) && (await F()).an.length === 0);

  // Abbruch und App-Wechsel
  await auf(1, k.rechts); await auf(2, k.schlag);
  await cdp('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); finger.clear();
  sag('Abgebrochene Berührung: nichts hängt', nichts(await E()) && (await F()).an.length === 0);
  await auf(1, k.rechts);
  await js(`window.dispatchEvent(new Event('blur'))`);
  sag('App-Wechsel (blur) mit Finger auf dem Glas: nichts hängt', nichts(await E()) && (await F()).an.length === 0);
  await ab(1);
  await auf(1, k.links);
  await js(`document.dispatchEvent(new Event('visibilitychange'))`);
  sag('App-Wechsel (unsichtbar): nichts hängt', nichts(await E()));
  await alleAb();
  await warte(600);
  a = await F(); await warte(200); b = await F();
  sag('Danach steht der Roboter still', Math.abs(a.x - b.x) < 0.5);

  sag('Kein Scrollen, Vergrößern oder Markieren im Kampf', await js(`(()=>{const k=document.getElementById('kampf');return getComputedStyle(k).touchAction==='none' && getComputedStyle(document.body).userSelect==='none' && scrollY===0 && visualViewport.scale===1})()`));
  // Doppeltippen
  await auf(1, k.schlag); await ab(1); await auf(1, k.schlag); await ab(1);
  sag('Doppeltippen vergrößert nicht', await js('visualViewport.scale===1'));

  // Zurück mit dem Finger: nur eine Stufe
  await auf(1, ende); await ab(1); await warte(300);
  sag('Zurück im Kampf führt zur Gegnerwahl', await js(`!document.getElementById('gegner-schirm').hidden && document.getElementById('kampf').hidden && location.pathname.includes('blechkrawall')`));

  await starte('bo', 'still');
  await auf(1, k.rechts); await auf(2, ende); await ab(2); await warte(200);
  sag('Zurück geht auch, während ein zweiter Finger läuft', await js(`!document.getElementById('gegner-schirm').hidden`));
  await alleAb();

  // Sprungangriff abwehren: Der Gegner springt an, ein Tipp auf Schlag wirft ihn zurück (Bild, Ruf, Ton)
  await starte('bo', 'still');
  await js(`(()=>{const s=BlechkrawallTest.spiel(),f=s.kaempfer[0],g=s.kaempfer[1];f.x=-60;g.x=60;f.akku=g.akku=100;window.__k=[];const sp=BK.Ton.spiele;BK.Ton.spiele=(t,h)=>{__k.push(t);return sp(t,h)};g.y=70;g.vy=0;g.vx=0;BK.Logik.starteAngriff(s,1,'tritt',0)})()`);
  await auf(1, k.schlag); await ab(1); await warte(90); await foto('abgewehrt');
  { const r = await js('(()=>{const s=BlechkrawallTest.spiel();return {ich:s.kaempfer[0].akku,er:s.kaempfer[1].akku,x:s.kaempfer[1].x,ton:__k.join()}})()');
    sag('Sprungangriff mit einem Tipp abgewehrt: kein Schaden, Gegner getroffen, eigener Klang', r.ich === 100 && r.er < 100 && /konter/.test(r.ton), JSON.stringify(r)); }
  await alleAb();

  // ---- Tastatur am PC ----
  await groesse(1366, 768, false);
  await starte('kralle', 'still');
  const taste = (t, code, key) => js(`window.dispatchEvent(new KeyboardEvent('${t}',{code:'${code}',key:'${key}',bubbles:true,cancelable:true}))`);
  a = await F(); await taste('keydown', 'ArrowRight', 'ArrowRight'); await warte(300); await taste('keydown', 'KeyS', 's'); await warte(80); b = await F();
  sag('PC: Pfeil rechts läuft, S tritt', b.x > a.x + 20 && b.aktion === 'tritt', JSON.stringify(b));
  await taste('keyup', 'ArrowRight', 'ArrowRight'); await taste('keyup', 'KeyS', 's'); await warte(800);
  await taste('keydown', 'KeyA', 'a'); await warte(80); b = await F(); await taste('keyup', 'KeyA', 'a');
  sag('PC: A schlägt', b.aktion === 'schlag', b.aktion);
  for (const [code, was] of [['KeyF', 'schlag'], ['KeyG', 'tritt']]) {
    await bis("BlechkrawallTest.spiel().kaempfer[0].aktion==='frei'", 'frei', 5000); await warte(200);
    await taste('keydown', code, code.slice(3).toLowerCase()); await warte(80); b = await F(); await taste('keyup', code, code.slice(3).toLowerCase());
    sag('PC: ' + code + ' = ' + was, b.aktion === was, b.aktion);
  }
  await warte(1200); await js(`BlechkrawallTest.spiel().kaempfer[0].funken=BK.WERTE.funkenVoll`); await taste('keydown', 'KeyD', 'd'); await warte(80); b = await F(); await taste('keyup', 'KeyD', 'd');
  sag('PC: D löst den Spezialangriff aus', b.aktion === 'spezial', b.aktion);
  await warte(1800);
  await taste('keydown', 'ArrowUp', 'ArrowUp'); await warte(150); b = await F(); await taste('keyup', 'ArrowUp', 'ArrowUp');
  await foto('kampf-pc-1366x768');
  // Schlag, Tritt und Spezial auf Strg, Alt und Leertaste: auch zusammen mit Pfeilen, ohne Browserkürzel, nichts bleibt hängen
  const VK = { ControlLeft: ['Control', 17], AltLeft: ['Alt', 18], AltRight: ['AltGraph', 18], Space: [' ', 32], ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], KeyP: ['p', 80] };
  let mod = 0;
  const echt = (an, code) => {
    if (code === 'ControlLeft') mod = an ? mod | 2 : mod & ~2;
    if (code === 'AltLeft') mod = an ? mod | 1 : mod & ~1;
    return cdp('Input.dispatchKeyEvent', { type: an ? 'rawKeyDown' : 'keyUp', code, key: VK[code][0], windowsVirtualKeyCode: VK[code][1], modifiers: mod });
  };
  const frei = async () => { await bis("BlechkrawallTest.spiel().kaempfer[0].aktion==='frei'", 'Roboter wieder frei', 5000); await warte(150); };
  await js("window.__durch=[];for(const t of ['keydown','keyup'])window.addEventListener(t,e=>{if(!e.defaultPrevented)__durch.push(t+' '+e.code)})");
  const adresse = await js('location.href');
  for (const [code, was] of [['ControlLeft', 'schlag'], ['AltLeft', 'tritt'], ['Space', 'spezial']]) {
    await frei(); await js(`BlechkrawallTest.spiel().kaempfer[0].funken=BK.WERTE.funkenVoll`);
    await echt(true, code); await warte(80); b = await F(); await echt(false, code);
    sag('PC: ' + code + ' = ' + was, b.aktion === was, b.aktion); await warte(was === 'spezial' ? 1800 : 300);
  }
  for (const [code, was] of [['ControlLeft', 'schlag'], ['AltLeft', 'tritt']]) for (const pfeil of ['ArrowRight', 'ArrowLeft']) {
    await frei(); await echt(true, code); await warte(80); b = await F();
    const erst = b.aktion; await frei(); a = await F(); await echt(true, pfeil); await warte(300); b = await F(); await echt(false, pfeil);
    const lief = Math.abs(b.x - a.x) > 15;
    await js(`BlechkrawallTest.spiel().kaempfer[0].funken=BK.WERTE.funkenVoll`); await echt(true, 'Space'); await warte(80); const spez = (await F()).aktion; await echt(false, 'Space'); await echt(false, code);
    sag('PC: ' + code + ' gehalten, dazu ' + pfeil + ' und Leertaste', erst === was && lief && spez === 'spezial', [erst, lief, spez].join()); await warte(1800);
  }
  await frei(); await js("for(const c of ['ControlLeft','AltRight'])window.dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c==='AltRight'?'AltGraph':'Control',cancelable:true}))"); await warte(80); b = await F();
  await js("for(const c of ['ControlLeft','AltRight'])window.dispatchEvent(new KeyboardEvent('keyup',{code:c,cancelable:true}))");
  sag('PC: AltGr ist nur ein Tritt', b.aktion === 'tritt', b.aktion); await warte(300);
  await frei(); await echt(true, 'AltLeft'); await echt(true, 'ArrowRight'); await js("window.dispatchEvent(new Event('blur'))"); await warte(100); await frei();
  a = await F(); await warte(300); b = await F(); sag('PC: Fenster verliert den Fokus, nichts bleibt gedrückt', a.x === b.x && b.aktion === 'frei', JSON.stringify([a, b]));
  await echt(false, 'ArrowRight'); await echt(false, 'AltLeft');
  await echt(true, 'ControlLeft'); await echt(true, 'KeyP'); await echt(false, 'KeyP'); await echt(false, 'ControlLeft'); await warte(100);
  sag('PC: P hält an, auch bei gedrücktem Strg, Hinweis "oder Taste P"', await js("!document.getElementById('pause').hidden && document.getElementById('pause-taste').textContent==='oder Taste P'"));
  await echt(true, 'Space'); await echt(false, 'Space'); await echt(true, 'AltLeft'); await echt(false, 'AltLeft'); await warte(100);
  sag('PC: Leertaste und Alt beenden die Pause nicht', await js("!document.getElementById('pause').hidden"));
  await foto('pause-pc-1366x768'); await echt(true, 'KeyP'); await echt(false, 'KeyP'); await warte(300); b = await F();
  sag('PC: P spielt weiter, in der Pause Gedrücktes zählt nicht', await js("document.getElementById('pause').hidden") && b.aktion !== 'spezial' && b.aktion !== 'tritt', b.aktion);      // der Schlag von vor der Pause darf noch zu Ende gehen
  const durch = await js('__durch.join()');
  sag('PC: keine Taste landet beim Browser, Seite bleibt', !/Control|Alt|Arrow|KeyP|keydown Space/.test(durch.replace(/keyup (ControlLeft|KeyP|Arrow\w+)/g, '')) && adresse === await js('location.href'), durch);
  // Anderes Fenster oder Startmenü vorn: Pause, nichts bleibt gedrückt
  await echt(true, 'ArrowRight'); await js("document.hasFocus=()=>false;window.dispatchEvent(new Event('blur'))"); await warte(150);
  sag('PC: Fokus weg, der Kampf macht Pause und nichts ist gedrückt', await js("BlechkrawallTest.pause.steht()&&!BK.Steuerung.eingabe.rechts"));
  await echt(false, 'ArrowRight'); await js("delete document.hasFocus"); await echt(true, 'KeyP'); await echt(false, 'KeyP'); await warte(150);
  sag('PC: danach mit P weiter', await js("!BlechkrawallTest.pause.steht()"));
  // Vollbild mit Tastensperre: aus einem Klick heraus
  const vollbildMoeglich = await js("!!(navigator.keyboard&&navigator.keyboard.lock)&&matchMedia('(pointer: fine)').matches");
  sag('PC: Browser kann die Tastensperre', vollbildMoeglich);
  if (vollbildMoeglich) {
    await js("window.__sperre=[];const k=navigator.keyboard,l=k.lock.bind(k);k.lock=t=>{__sperre.push(t.join());return l(t)}");
    const klickHinein = () => cdp('Runtime.evaluate', { expression: 'BK.Vollbild.hinein()&&0', userGesture: true });
    await cdp('Page.bringToFront');          // nur im unsichtbaren Prüfbrowser: Vollbild braucht den Fokus der Seite
    await klickHinein(); await bis('BK.Vollbild.gesperrt()', 'Vollbild mit Sperre', 5000).catch(() => {});
    sag('PC: Vollbild, Windows-Taste, Strg, Alt, Leertaste und Esc gesperrt, Alt+Tab frei', await js("BK.Vollbild.gesperrt()&&['MetaLeft','MetaRight','ControlLeft','AltLeft','Space','Escape'].every(c=>__sperre[0].split(',').includes(c))&&!__sperre[0].includes('Tab')"), await js('__sperre.join()'));
    await warte(500); await bis("BlechkrawallTest.spiel().kaempfer[0].aktion==='frei'", 'frei', 5000); await warte(200);
    b = await js(`(async()=>{const t=(a,c,k,m)=>{const e=new KeyboardEvent(a,{code:c,key:k,metaKey:m,cancelable:true});window.dispatchEvent(e);return e.defaultPrevented};
      const w=t('keydown','MetaLeft','Meta',true);t('keydown','KeyF','f',true);await new Promise(f=>setTimeout(f,80));const r=BlechkrawallTest.spiel().kaempfer[0].aktion;t('keyup','KeyF','f',true);t('keyup','MetaLeft','Meta',false);return [w,r,BlechkrawallTest.pause.steht()]})()`);
    sag('PC: Windows-Taste im Vollbild tut nichts, der Schlag kommt trotzdem', b.join() === 'true,schlag,false', b.join());
    await foto('vollbild-pc');
    await js('document.fullscreenElement&&document.exitFullscreen()'); await warte(400);
    sag('PC: Vollbild verlassen, der Kampf macht Pause', await js("BlechkrawallTest.pause.steht()"));
    await js("BlechkrawallTest.pause.weiter()"); await klickHinein(); await warte(500);
  }
  await taste('keydown', 'Escape', 'Escape'); await warte(200);
  sag('PC: Esc im Kampf führt zur Gegnerwahl', await js(`!document.getElementById('gegner-schirm').hidden`));
  await taste('keydown', 'Escape', 'Escape'); await warte(200);
  sag('PC: Esc in der Gegnerwahl führt zum Startbild', await sichtbar('start-schirm'));
  await warte(400); sag('PC: Startbild wieder ohne Vollbild', await js('!document.fullscreenElement'));
  await foto('start-pc-1366x768');

  // ---- Handys ----
  for (const [w, h] of [[844, 390], [667, 331]]) {
    await groesse(w, h, true);
    await laden(URL);
    await auswahl(URL, w, h);
    await laden(URL);
    const wisch = await js(`(()=>{const s=document.getElementById('start-schirm');return {hoch:s.scrollHeight,sicht:s.clientHeight,ta:getComputedStyle(s).touchAction,ov:getComputedStyle(s).overflowY}})()`);
    if (wisch.hoch > wisch.sicht + 1) {
      // wirklich mit dem Finger wischen
      const x = 30; await auf(1, { x, y: h - 20 });
      for (let y = h - 40; y > 20; y -= 30) { await zieh(1, { x, y }); await warte(16); }
      await ab(1); await warte(600);
      sag(w + 'x' + h + ': Startbild ist wischbar, wenn es nicht passt', await js(`document.getElementById('start-schirm').scrollTop>5`), wisch.hoch + ' in ' + wisch.sicht);
    } else sag(w + 'x' + h + ': Startbild passt ganz', true);
    await starte('bo', 'still');
    const ks = [];
    for (const n of ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt', 'spezial']) ks.push(await kn(n));
    const fe = await mitte('#feld'), en = await mitte('#ende-knopf');
    sag(w + 'x' + h + ': Knöpfe mindestens 60 px, Kreuz mindestens 120, ganz im Bild, unter dem Kampfbild', (await mitte('#pfeile')).w >= 120 && ks.every((r, i) => (i < 4 || r.w >= 60 && r.h >= 60) && r.l >= 0 && r.r <= w && r.b <= h && r.t >= fe.b - 0.5), Math.min(...ks.map(r => r.w)).toFixed(0) + ' px, Kampfbild ' + fe.h.toFixed(0) + ' px hoch');
    let frei = true; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const p = ks[i], q = ks[j]; if (p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b) frei = false; }
    sag(w + 'x' + h + ': Knöpfe überlappen nicht', frei);
    sag(w + 'x' + h + ': Zurück mindestens 112 x 52', en.w >= 112 && en.h >= 52);
    await warte(300); await foto('kampf-' + w + 'x' + h);
    await messeRand(w, h);
    await js(`BlechkrawallTest.uebung(false)`); await warte(600);
    const hin = await mitte('#hinweis'), wk = await mitte('#weiter-knopf');
    const neben = await Promise.all(['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt', 'spezial'].map(kn));
    sag(w + 'x' + h + ': Übungstext zwischen den Knöpfen, ganz im Bild', hin.b <= h + 1 && wk.b <= h && neben.every(r => r.r <= wk.l - 14 || r.l >= wk.r + 14));
    await foto('uebung-' + w + 'x' + h);
  }
  // hochkant
  await groesse(390, 844, true);
  await warte(300);
  sag('Handy hochkant: Hinweis, quer zu halten', await js(`!document.getElementById('quer-hinweis').hidden`));
  await foto('hochkant');
  const t0 = await js('BlechkrawallTest.spiel().zeit'); await warte(400);
  sag('Hochkant steht das Spiel still', (await js('BlechkrawallTest.spiel().zeit')) === t0);
  await groesse(844, 390, true); await warte(400);
  sag('Quer geht es weiter', await js(`document.getElementById('quer-hinweis').hidden`) && (await js('BlechkrawallTest.spiel().zeit')) > t0);

  await groesse(1180, 820, true);
  await laden(URL);
  await messeRand(1180, 820);
  await messeUmriss();
  await bildtafel();
  await auswahl(URL, 1180, 820);

  // ---- Jeder Roboter im Kampf, dazu gleich gegen gleich ----
  await laden(URL);
  for (const [a, b] of ARTEN.map((a, i) => [a, ARTEN[(i + 3) % 6]]).concat([['nebelhorn', 'nebelhorn'], ['lux', 'lux'], ['kuppel', 'kuppel']])) {
    await starte(a, 'schnell', b);
    await js(`(()=>{const s=BlechkrawallTest.spiel();s.kaempfer[0].x=-90;s.kaempfer[1].x=90;})()`);
    await warte(500); await foto('kampf-' + a + '-gegen-' + b);
    let gut = true;
    for (let i = 0; i < 10; i++) { await warte(120); gut = gut && await imBild() && await unterLeisten(); }
    const n = await js(`[document.getElementById('name0').textContent,document.getElementById('name1').textContent].join()`);
    sag(a + ' gegen ' + b + ': im Bild, Namen richtig', gut && (a !== b || / 2$/.test(n)), n);
  }

  // ---- Spezialangriffe: jeder mit dem Finger ausgelöst, dazu vom Gegner ----
  for (const [w, h] of [[1180, 820], [667, 331]]) {
    await groesse(w, h, true);
    await laden(URL);
    for (const [i, a] of ARTEN.entries()) {
      const b = ARTEN[(i + 2) % 6];
      await starte(a, 'still', b);
      await js(`(()=>{const s=BlechkrawallTest.spiel();s.kaempfer[0].x=-110;s.kaempfer[1].x=90;})()`);
      const knopf = await kn('spezial');
      const matt = await js(`(()=>{const k=document.getElementById('spezial-knopf');return !k.classList.contains('bereit') && +getComputedStyle(k).opacity<0.6})()`);
      await auf(2, knopf); await ab(2); await warte(100);
      const zuFrueh = (await F()).aktion === 'frei';
      await js(`BlechkrawallTest.spiel().kaempfer[0].funken=BK.WERTE.funkenVoll`); await warte(150);
      const hell = await js(`(()=>{const k=document.getElementById('spezial-knopf');return k.classList.contains('bereit') && getComputedStyle(k).opacity==='1' && document.getElementById('funken0').style.width==='100%'})()`);
      await auf(2, knopf); await ab(2); await warte(380);
      const an = await F();
      await foto('spezial-' + a + '-ankuendigung-' + w + 'x' + h);
      await bis('(()=>{const f=BlechkrawallTest.spiel().kaempfer[0];return f.los||f.aktion!=="spezial"})()', 'los ' + a, 4000);
      await warte(a === 'kralle' || a === 'bimmel' ? 60 : 170);
      await foto('spezial-' + a + '-los-' + w + 'x' + h);
      let gut = true;
      for (let n = 0; n < 6; n++) { await warte(120); gut = gut && await imBild() && await unterLeisten(); }
      const s = await S();
      sag(w + 'x' + h + ' ' + a + ' gegen ' + b + ': Spezial gedämpft, leuchtet wenn voll, trifft per Finger', matt && zuFrueh && hell && an.aktion === 'spezial' && s.akku[1] < 100 && gut,
        JSON.stringify([matt, zuFrueh, hell, an.aktion, s.akku[1], gut]) + ' ' + await js('window.__raus||""'));
    }
  }
  await groesse(1180, 820, true);
  await laden(URL);
  for (const a of ['kralle', 'nebelhorn', 'lux']) {
    await starte('bo', 'still', a);
    await js(`(()=>{const s=BlechkrawallTest.spiel();s.kaempfer[0].x=-120;s.kaempfer[1].x=110;BK.Spezial.starte(s,1,(sp,t,wer,x)=>sp.ereignisse.push(Object.assign({typ:t,wer:wer,art:sp.kaempfer[wer].art},x||{})));})()`);
    await warte(450); await foto('spezial-gegner-' + a);
  }
  sag('Spezialangriff vom Gegner: Ankündigung fotografiert', true);
  // Der Hinweis kommt genau beim ersten Mal
  {
    const hinweis = async () => {
      await starte('bo', 'still');
      await js(`(()=>{const s=BlechkrawallTest.spiel();s.ereignisse.push({typ:'spezialBereit',wer:0,art:'bo'});})()`); await warte(150);
      return await text('ansage');
    };
    await js(`localStorage.removeItem('kinderspiele.blechkrawall.spezialhinweis')`);
    const eins = await hinweis(); await foto('hinweis-spezial'); const zwei = await hinweis();
    sag('"Spezial ist bereit!" nur beim ersten Mal', eins === 'Spezial ist bereit!' && zwei === '', eins + ' / ' + zwei);
  }

  await ligaUndWerkstatt(URL);
  await geschichte(URL);

  await kachel(basis);

  // Zurück vom Startbild zur Startseite
  await groesse(1180, 820, false);
  // ---- Arenen: Wahl, richtiges Bild, Ruf, Gefahr, alles im Bild ----
  for (const [w, h] of [[1180, 820], [844, 390]]) {
    await groesse(w, h, true);
    await laden(URL);
    for (const arena of ['dock', 'schrott', 'mole']) {
      await js(`BK.Bild.laden('${arena}',['bo'])`);
      await bis(`BK.Bild.bereit('${arena}')`, 'Bild ' + arena);
      let gut = true, gepackt = false;
      for (const rob of (w === 1180 ? ARTEN : ['kuppel', 'nebelhorn'])) {
        await js(`(async()=>{document.querySelector('#roboter-wahl [data-id=${rob}]').click();await BK.Bild.laden('${arena}',['${rob}','bo']);BlechkrawallTest.starte('bo','${arena}');const s=BlechkrawallTest.spiel();s.phase='kampf';s.ki=[null,null];s.gefahr.warte=0.1;if('${arena}'==='mole'){s.kaempfer[0].x=-400;}})()`);
        const ruf = await js(`BK.GEFAHREN[BK.ARENEN['${arena}'].gefahr].ruf`);
        await warte(700);
        sag(w + 'x' + h + ' ' + arena + ' ' + rob + ': Vorwarnung mit Ruf "' + ruf + '"', await js(`BlechkrawallTest.spiel().gefahr.arena==='${arena}' && BlechkrawallTest.spiel().gefahr.phase==='warnung' && document.getElementById('ansage').textContent==='${ruf}'`));
        await foto('arena-' + arena + '-' + rob + '-warnung-' + w + 'x' + h);
        let fotoDa = false;
        for (let i = 0; i < 50; i++) {
          await warte(80); gut = gut && await imBild() && await unterLeisten();
          const z = await js(`(()=>{const s=BlechkrawallTest.spiel();return {p:s.gefahr.phase,a:s.kaempfer.map(f=>f.aktion),k:Math.min(s.kaempfer[0].akku,s.kaempfer[1].akku)}})()`);
          if (z.a.includes('haengt') || z.k < 100) { gepackt = true; if (!fotoDa) { fotoDa = true; await warte(250); await foto('arena-' + arena + '-' + rob + '-aktiv-' + w + 'x' + h); } }
        }
        await js('BlechkrawallTest.beende()');
      }
      sag(w + 'x' + h + ' ' + arena + ': Gefahr trifft, alle Roboter bleiben ganz im Bild und unter den Leisten', gut && gepackt);
    }
    await laden(URL);
    sag(w + 'x' + h + ': jede Arena kommt beim Auslosen dran', await js(`(()=>{const a=new Set();for(let i=0;i<60;i++){document.getElementById('frei-knopf').click();a.add(BlechkrawallTest.arena());document.getElementById('gegner-zurueck').click();}return a.size===3})()`));
  }

  await laden(URL);
  await js(`document.getElementById('menue-knopf').click()`); await warte(1200);
  sag('Zurück auf dem Startbild führt zur Startseite', await js(`!/blechkrawall/.test(location.pathname) && document.title==='Spiele'`), await js('location.pathname+" "+document.title'));

  const fremd = netz.filter(u => !u.startsWith(basis) && !u.startsWith('data:'));
  sag('Keine fremden Netzwerkzugriffe', fremd.length === 0, fremd.join(' '));
  sag('Keine Fehler in der Konsole', konsole.length === 0, konsole.join(' | '));
}

(async () => {
  if (!EDGE) throw new Error('Edge nicht gefunden');
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = process.env.LIVE ? process.env.LIVE.replace(/spiele\/blechkrawall\/$/, '') : 'http://127.0.0.1:' + server.address().port + '/';
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-profil-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const edge = spawn(EDGE, ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + profil, '--autoplay-policy=user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  try {
    let ziel;
    for (let i = 0; i < 100 && !ziel; i++) { await warte(100); try { ziel = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* noch nicht da */ } }
    ws = new WebSocket(ziel.webSocketDebuggerUrl);
    await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && offen.has(d.id)) { const o = offen.get(d.id); offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); }
      else if (d.method === 'Runtime.exceptionThrown' && konsole.length < 3) konsole.push('[nach: ' + letzte + '] ' + d.params.exceptionDetails.text + ' ' + (d.params.exceptionDetails.exception || {}).description);
      else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') konsole.push(d.params.args.map(x => x.value).join(' '));
      else if (d.method === 'Network.requestWillBeSent') netz.push(d.params.request.url);
    };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
    await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await pruefen(basis);
  } catch (e) {
    sag('Ablauf', false, e.stack);
  } finally {
    edge.kill(); server.close();
  }
  console.log('Fotos: ' + fotos);
  console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
