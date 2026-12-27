// Prüft das Menü mit Unterkategorien der Modenschau auf iPad quer und hochkant, Handy und PC.
// Aufruf: node werkzeuge/modenschau-menue-pruefen.js [Ordner für Bildschirmfotos] -> "GESAMT: OK"   (LIVE=https://…/ prüft online)
const fs=require('fs'),path=require('path'),os=require('os'),http=require('http'),{spawn}=require('child_process');
const W=path.join(__dirname,'..'),fotos=process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'ms-menue-')),TYP={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',webp:'image/webp',jpg:'image/jpeg',json:'application/json'};
fs.mkdirSync(fotos,{recursive:true});
const server=http.createServer((q,a)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(path.join(W,p));a.writeHead(200,{'Content-Type':TYP[p.split('.').pop()]||'application/octet-stream'});a.end(d)}catch(e){a.writeHead(404);a.end()}});
const EDGE=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync),warte=m=>new Promise(r=>setTimeout(r,m));
server.listen(0,'127.0.0.1',async()=>{const prof=fs.mkdtempSync(path.join(os.tmpdir(),'ms-menue-edge-'));const edge=spawn(EDGE,['--headless=new','--remote-debugging-port=0','--user-data-dir='+prof,'--no-first-run','about:blank']);
try{const pd=path.join(prof,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(pd);i++)await warte(100);await warte(300);
const z=await(await fetch('http://127.0.0.1:'+fs.readFileSync(pd,'utf8').split('\n')[0]+'/json/list')).json(),ws=new WebSocket(z.find(q=>q.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let nr=0;const of=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){of.get(m.id)(m);of.delete(m.id)}});
const cdp=(method,params={})=>new Promise(r=>{const id=++nr;of.set(id,r);ws.send(JSON.stringify({id,method,params}))});
const js=async x=>{const r=await cdp('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,600));return r.result.result.value};
let fehler=0;const sag=(n,ok,m)=>{if(!ok)fehler++;console.log((ok?'ok     ':'FEHLER ')+n+(m?'  ('+m+')':''))};
const seite=process.env.LIVE||'http://127.0.0.1:'+server.address().port+'/';
const auf=async(q)=>{await cdp('Page.navigate',{url:seite+'spiele/modenschau/index.html'+q});await warte(400);for(let i=0;i<200&&!(await js('!!window.ATELIER&&!!document.getElementById("zu-gestalten")&&!document.getElementById("zu-gestalten").disabled'));i++)await warte(100)};
const foto=async n=>{const r=await cdp('Page.captureScreenshot',{format:'jpeg',quality:85});fs.writeFileSync(path.join(fotos,n+'.jpg'),Buffer.from(r.result.data,'base64'))};
const HILF=`window.T={r:n=>[...document.querySelectorAll('#reiter button')].find(k=>k.textContent===n),raus:()=>[...document.querySelectorAll('#gestalten button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>e.textContent),
eng:()=>[...document.querySelectorAll('#reiter button,#sorten button,.klappe')].filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+1||e.offsetHeight<34)).map(e=>e.textContent),box:()=>document.getElementById('auswahl').clientHeight}`;
await cdp('Page.enable');
for(const [n,w,h] of [['ipad',1180,820],['ipad-hoch',820,1180],['handy',844,390],['handy-klein',667,331],['pc',1440,900]]){
  await cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
  await auf('');await js(HILF);await js("document.getElementById('zu-gestalten').click()");for(let i=0;i<60&&!(await js("document.querySelectorAll('#reiter button').length"));i++)await warte(100);await warte(300);
  await js("document.querySelector('[data-bereich=anziehen]').click()");
  const alle=await js(`(()=>{const f=[],G={Frisur:'frisur',Kopf:'kopfschmuck',Oberteil:'oberteil',Unterteil:'unterteil',Kleid:'kleid',Schuhe:'schuhe'};
    for(const r in G){T.r(r).click();const soll=TEILE.filter(t=>t[0]===G[r]).length,ist=document.querySelectorAll('#auswahl .teil').length;if(ist!==soll)f.push(r+' alle '+ist+'/'+soll);
      let s=0;const k=document.querySelectorAll('#sorten button').length;for(let i=1;i<k;i++){document.querySelectorAll('#sorten button')[i].click();s+=document.querySelectorAll('#auswahl .teil').length}if(s!==soll||k<3)f.push(r+' Sorten '+s+'/'+soll);
      const a=T.raus(),b=T.eng();if(a.length)f.push(r+' ragt raus '+a);if(b.length)f.push(r+' zu eng '+b);if(T.box()<100)f.push(r+' Höhe '+T.box());document.querySelectorAll('#sorten button')[0].click()}
    T.r('Extras').click();let e=0;for(const d of [...document.querySelectorAll('.klappe')].map(k=>k.dataset.klappe)){let k=document.querySelector('[data-klappe='+d+']');if(k.getAttribute('aria-expanded')!=='true')k.click();if(document.querySelectorAll('.klappe[aria-expanded=true]').length!==1)f.push('Klappe '+d);e+=document.querySelectorAll('#auswahl .teil').length;const b=T.eng();if(b.length)f.push('Klappen eng '+b)}
    const soll=TEILE.filter(t=>/brille|kette|ohrringe|ruecken|tasche/.test(t[0])).length;if(e!==soll)f.push('Extras '+e+'/'+soll);if(T.raus().length)f.push('Extras ragen raus');
    if(document.getElementById('sorten').hidden!==true)f.push('Sorten bei Extras sichtbar');return f})()`);
  sag(n+': jede Kachel über Unterkategorien und Klappen erreichbar, nichts ragt heraus',!alle.length,alle.join('; '));
  await js("T.r('Oberteil').click();document.querySelectorAll('#sorten button')[2].click()");await warte(900);await foto(n+'-pullis');
  await js("T.r('Extras').click();document.querySelector('[data-klappe=ruecken]').click()");await warte(900);await foto(n+'-extras');
  await js("T.r('Looks').click()");await warte(2500);
  const l=await js(`(()=>{const f=[];for(let i=0;i<LOOKS.length;i++){document.querySelectorAll('.look')[i].click();const z=ATELIER.look();for(const g in LOOKS[i][1])if(typeof LOOKS[i][1][g]==='string'&&z[g]!==LOOKS[i][1][g])f.push(LOOKS[i][0]+' '+g);if(document.querySelectorAll('.look')[i].getAttribute('aria-pressed')!=='true')f.push(LOOKS[i][0]+' nicht markiert')}document.querySelectorAll('.look')[2].click();if(T.raus().length)f.push('ragt raus');return f})()`);
  sag(n+': 16 fertige Looks ziehen alles an',!l.length,l.join('; '));await warte(2200);await foto(n+'-looks');
}
await auf('');await js(HILF);await js("document.querySelector('[data-stufe=mittel]').click();document.getElementById('zu-schau').click()");await warte(1500);
await js("[...document.querySelectorAll('button')].filter(k=>k.offsetWidth&&/los|gestalten|weiter/i.test(k.textContent)).slice(0,1).forEach(k=>k.click())");await warte(900);
await js("document.querySelector('[data-bereich=anziehen]').click()");await foto('runde');
sag('in der Runde kein Reiter Looks',await js("document.querySelectorAll('#reiter button').length>0&&!T.r('Looks')"));
await auf('');await js(HILF);await js("document.getElementById('zu-gestalten').click()");await warte(500);await js("document.querySelector('[data-bereich=anziehen]').click()");
const farb=await js(`(()=>{const f=[],P=()=>[...document.querySelectorAll('#farbreihe .farbe')],reihe=document.getElementById('farbreihe');let mit=0,ohne=0;
  const teil=(t,wo)=>{const k=()=>[...document.querySelectorAll('.teil[data-gruppe='+t[0]+']')].find(k=>k.textContent===t[1]);if(k().getAttribute('aria-pressed')!=='true')k().click();
    const soll=(FARBEN[t[2]]||[]).filter(e=>!e[3]),n=soll.length>1?soll.length:0,ist=P().map(e=>e.textContent);n?mit++:ohne++;
    if(ist.length!==n||reihe.hidden!==!n)f.push(t[1]+' zeigt '+ist.length+' statt '+n);
    for(let i=0;i<n;i++){P()[i].click();if(ATELIER.look()[t[0]]!==soll[i][2])f.push(t[1]+' '+soll[i][0]+' wirkt nicht')}};
  const R={frisur:'Frisur',kopfschmuck:'Kopf',oberteil:'Oberteil',unterteil:'Unterteil',kleid:'Kleid',schuhe:'Schuhe'};
  for(const g in R){T.r(R[g]).click();TEILE.filter(t=>t[0]===g).forEach(t=>teil(t))}
  T.r('Extras').click();for(const d of ['maske','brille','schal','kette','ohrringe','ruecken','tasche']){const k=document.querySelector('[data-klappe='+d+']');if(k.getAttribute('aria-expanded')!=='true')k.click();
    [...document.querySelectorAll('#auswahl .teil')].map(e=>TEILE.find(t=>t[0]===e.dataset.gruppe&&t[1]===e.textContent)).forEach(t=>teil(t))}
  document.querySelector('.klappe[aria-expanded=true]').click();if(!reihe.hidden)f.push('Farben bei geschlossenen Klappen');
  T.r('Looks').click();if(!reihe.hidden)f.push('Farben bei Looks');
  if(mit+ohne!==TEILE.length)f.push('nur '+(mit+ohne)+' Teile');return [f,mit+' Teile mit, '+ohne+' ohne Farbwahl']})()`);
sag('Farbwahl nur beim sichtbaren Teil mit mehreren Farben, jeder Punkt wirkt',!farb[0].length,farb[1]+(farb[0].length?': '+farb[0].join('; '):''));
const tasche=await js(`(()=>{T.r('Extras').click();const z=(d,n)=>{const k=document.querySelector('[data-klappe='+d+']');if(k.getAttribute('aria-expanded')!=='true')k.click();const e=[...document.querySelectorAll('#auswahl .teil')].find(e=>e.textContent===n);if(e.getAttribute('aria-pressed')!=='true')e.click();return document.getElementById('farbreihe').hidden};return [z('brille','Sonnenbrille'),z('tasche','Muscheltasche')]})()`);
sag('Muscheltasche ohne Farbwahl, auch mit farbiger Sonnenbrille dazu',tasche[0]===false&&tasche[1]===true);
const da=`(()=>{const c=[...document.querySelectorAll('#gestalten canvas')].filter(c=>c.offsetHeight>innerHeight*.4)[0];if(!c)return false;const k=document.createElement('canvas');k.width=40;k.height=60;const x=k.getContext('2d');x.drawImage(c,0,0,40,60);return x.getImageData(0,0,40,60).data.filter((v,i)=>i%4===3&&v>200).length>200})()`;
let t0=Date.now();while(!(await js(da))&&Date.now()-t0<15000)await warte(100);
sag('Figur ist nach sehr vielen schnellen Wechseln wieder da',await js(da),(Date.now()-t0)+' ms');await warte(900);await foto('muscheltasche');
await js("document.querySelector('[data-klappe=brille]').click()");await warte(900);await foto('sonnenbrille');
console.log('Bildschirmfotos: '+fotos);console.log(fehler?'GESAMT: '+fehler+' FEHLER':'GESAMT: OK');process.exitCode=fehler?1:0;
}catch(e){console.log('FEHLER '+e.message);process.exitCode=1}finally{edge.kill();server.close()}process.exit()});
