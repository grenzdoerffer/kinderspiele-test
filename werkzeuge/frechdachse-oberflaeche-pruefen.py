# Spielt Frechdachse in der echten Oberflaeche (Edge ohne Fenster): Groessen, Knoepfe, alle neun Verstecke,
# je Stufe eine ganze Runde, zwei Finger, Pause, Zurueck, Rekord.
# Aufruf:  python werkzeuge/frechdachse-oberflaeche-pruefen.py               -> muss "GESAMT: OK" melden
#          python werkzeuge/frechdachse-oberflaeche-pruefen.py fotos ORDNER  -> Bildschirmfotos zum Ansehen
import functools, html, http.server, os, pathlib, re, shutil, subprocess, sys, tempfile, threading

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/frechdachse'
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

VOR = """<script>window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};
console.error=(...a)=>__err.push(a.join(' '));</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>FrechTest, Lg=window.FrechdachseLogik, V=Lg.VERSTECKE, Z=[]; let jetzt=0;
const sag=(n,ok,mehr)=>Z.push((ok?'ok    ':'FEHLER')+' '+innerWidth+'x'+innerHeight+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n){for(let i=0;i<(n||1);i++){jetzt+=1000/60;__f(jetzt);}}
const client=(x,y)=>{const q=T().sicht();return [q.ox+x*q.m,q.oy+y*q.m];};
const zeiger=(ziel,x,y,nr)=>{const e=new PointerEvent('pointerdown',{pointerId:nr||1,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,pointerType:'touch'});ziel.dispatchEvent(e);return e;};
const tipp=(x,y,nr)=>{const p=client(x,y);return zeiger(document.elementFromPoint(p[0],p[1])||document.body,p[0],p[1],nr);};
const setze=(typ,i,pose)=>{const s=T().zustand();const f={id:1000+i,typ:typ,versteck:i,zustand:pose==='duckt'?'ab':pose==='getroffen'?'getroffen':'oben',alter:pose==='duckt'?400:pose==='getroffen'?200:400,lebenMs:pose==='duckt'?650:100000};T().pose(f.id,pose==='guckt'?'guckt':'frech');s.figuren=[f];return f;};
// wartet, bis die Bilder geladen sind
function wenn(bedingung,dann){let n=0;(function p(){if(bedingung()||n++>600)dann();else setTimeout(p,50);})();}
"""
SKRIPT = GEMEINSAM + r"""
wenn(()=>T().phase()==='start',()=>{try{
localStorage.clear(); bild(2);
const R=el=>el.getBoundingClientRect();
const ganz=el=>{const r=R(el);return r.width>0&&r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5;};
const q=T().sicht();
sag('Feld ganz sichtbar und unverzerrt', q.ox>=-0.5&&q.oy>=-0.5&&Math.abs(q.m-Math.min(innerWidth/1600,innerHeight/900))<1e-9, 'Massstab '+q.m.toFixed(3));
const startTeile=['stufe-mittel','stufe-schwer','stufe-meister','menue-knopf'];
sag('Startbild: alles sichtbar', startTeile.every(i=>ganz($(i)))&&ganz(document.querySelector('#start-schirm h1')), '');
sag('Startbild: Hinweis mit Bild', ganz($('warnung'))&&startTeile.every(i=>ganz($(i))));
sag('Version unten nicht über Knöpfen', R(document.querySelector('.version')).top>=R($('warnung')).bottom-1);
sag('Wort "iPad" kommt nicht vor', !/ipad/i.test(document.body.innerText));
sag('Startbild: Zurück führt zur Startseite', /\.\.\/\.\.\/index\.html\?v=/.test($('menue-knopf').getAttribute('href')));

// Knöpfe nie über einem Versteck
for(const st of ['mittel','schwer','meister']){
  $('stufe-'+st).click(); bild(2);
  const knoepfe=['ende-knopf','lade-knopf'].filter(i=>!$(i).hidden);
  sag(st+': Nachlade-Knopf da', !$('lade-knopf').hidden);
  sag(st+': Knöpfe ganz sichtbar', knoepfe.every(i=>ganz($(i))));
  const tafeln=Array.from($('anzeige').children).filter(e=>!e.hidden);
  sag(st+': Anzeige ganz sichtbar, nichts überlappt', tafeln.every(ganz)&&tafeln.every((a,i)=>tafeln.every((b,j)=>i>=j||R(a).right<=R(b).left+0.5||R(b).right<=R(a).left+0.5)));
  let frei=true, wo='';
  for(const el of knoepfe.map($).concat(tafeln)) for(let i=0;i<9;i++){
    const p=client(V[i].x,V[i].y), rad=V[i].r*Math.max(1.2,Lg.STUFEN[st].toleranz)*q.m, r=R(el);
    const dx=Math.max(r.left-p[0],0,p[0]-r.right), dy=Math.max(r.top-p[1],0,p[1]-r.bottom);
    if(Math.hypot(dx,dy)<rad){frei=false;wo+=el.id+'/'+i+' ';}
  }
  sag(st+': kein Knopf und keine Tafel über einer Trefferfläche', frei, wo);
  // auch nicht über dem gemalten Versteck oder einer Figur (alle Arten und Haltungen)
  const Bi=window.Bilder; let wo2='';
  for(const el of knoepfe.map($).concat(tafeln)){
    const r=R(el), rund=el.id==='lade-knopf', mx=(r.left+r.right)/2, my=(r.top+r.bottom)/2;
    for(let y=r.top+1;y<r.bottom;y+=4) for(let x=r.left+1;x<r.right;x+=4){
      if(rund&&Math.hypot(x-mx,y-my)>r.width/2) continue;
      const fx=(x-q.ox)/q.m, fy=(y-q.oy)/q.m;
      for(let i=0;i<9;i++){
        let d=Bi.vorneDeckt(i,fx,fy)||Bi.rueckwandDeckt(i,fx,fy);
        for(const typ of ['dachs','gold','freund']) for(const p of ['frech','guckt','duckt','getroffen']) d=d||Bi.figurDeckt(Bi.lage(i,typ,p,1),fx,fy);
        if(d&&!wo2.includes(el.id+'/'+i+' ')) wo2+=el.id+'/'+i+' ';
      }
    }
  }
  sag(st+': kein Knopf und keine Tafel über Versteck oder Figur', !wo2, wo2);
  $('ende-knopf').click(); sag(st+': Zurück aus dem Spiel führt zum Startbild', T().phase()==='start'&&!$('start-schirm').hidden);
}

// Alle neun Verstecke. Sichtbar = Bildpunkte, die sich mit der Figur ändern (unabhängig von den Masken im Spiel).
$('stufe-schwer').click(); bild(1); T().zustand()._naechsteZeit=1e9;
const cv=$('buehne'), cx=cv.getContext('2d');
const pixel=()=>cx.getImageData(0,0,cv.width,cv.height).data;
const anders=(a,b,x,y)=>{const k=(y*cv.width+x)*4;return Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>=24;};
const wirf=(fx,fy)=>{const s=T().zustand();s.baelle=6;s.laedt=0;tipp(fx,fy);return s.figuren[0].zustand==='getroffen';};
T().zustand().figuren=[]; T().zeichnen(true); const leer=pixel();
// Punkte im Figurenbild (768 x 768) der Haltung "guckt"
const TEILE={Ohr:[[278,300],[482,292]],Pfote:[[250,445],[503,445]],Krone:[[408,262],[392,266],[424,266]]};
// Pfoten sind nur im Bild mit erhobenen Pfoten über dem Versteck: dieses Bild antippbar zeigen
const BILD_VON={Ohr:'guckt',Krone:'guckt',Pfote:'getroffen'};
const figurPunkt=(i,px,py)=>{const l=T().lage(T().zustand().figuren[0]);return [l.x+px/768*l.g,l.y+py/768*l.g,l.unten];};
const sichtbarBei=(voll,fx,fy,unten)=>{const x=Math.round((q.ox+fx*q.m)*q.dpr),y=Math.round((q.oy+fy*q.m)*q.dpr);
  if(fy>=unten||x<3||y<3||x>=cv.width-3||y>=cv.height-3) return false;
  return [[0,0],[2,0],[-2,0],[0,2],[0,-2]].every(d=>anders(leer,voll,x+d[0],y+d[1]));};
for(const typ of ['dachs','gold']){
  for(const pose of ['frech','guckt','duckt']){
    let alle=0, gut=0, schlecht='';
    for(let i=0;i<9;i++){
      setze(typ,i,pose); T().zeichnen(true); const voll=pixel(), punkte=[];
      for(let y=4;y<cv.height-4;y+=9) for(let x=4;x<cv.width-4;x+=9){
        const fx=(x/q.dpr-q.ox)/q.m, fy=(y/q.dpr-q.oy)/q.m;
        if(Math.hypot(fx-V[i].x,fy-V[i].y)<V[i].r*3&&sichtbarBei(voll,fx,fy,1e4)) punkte.push([fx,fy]);
      }
      let n=0; for(const p of punkte){ setze(typ,i,pose); if(wirf(p[0],p[1])) n++; }
      alle+=punkte.length; gut+=n; if(punkte.length<4||n<punkte.length*(typ==='gold'?0.97:0.99)) schlecht+=i+':'+n+'/'+punkte.length+' ';
    }
    sag(typ+' '+pose+': an allen 9 Verstecken trifft ein Tipp auf sichtbare Teile', !schlecht, gut+'/'+alle+' Tipps '+schlecht);
  }
  for(const teil of (typ==='gold'?['Ohr','Pfote','Krone']:['Ohr','Pfote'])){
    let zu='', nein='', ja=0;
    for(let i=0;i<9;i++){
      const zeige=()=>{const f=setze(typ,i,'guckt'); T().pose(f.id,BILD_VON[teil]);};
      zeige(); T().zeichnen(true); const voll=pixel();
      const p=TEILE[teil].map(a=>figurPunkt(i,a[0],a[1])).filter(p=>sichtbarBei(voll,p[0],p[1],p[2]));
      if(!p.length){zu+=i+' ';continue;}
      if(p.every(a=>{zeige();return wirf(a[0],a[1]);})) ja++; else nein+=i+' ';
    }
    sag(typ+': Tipp auf '+teil+' trifft, wo '+(teil==='Krone'?'sie':'es/sie')+' zu sehen ist', !nein&&(teil==='Pfote'?ja>0:ja===9), ja+'/9 getroffen'+(zu?', verdeckt an Versteck '+zu:'')+(nein?', NICHT getroffen an '+nein:''));
  }
}
{ let ja=0, nein='';
  for(let i=0;i<9;i++){
    setze('freund',i,'guckt'); T().zeichnen(true); const voll=pixel(), p=figurPunkt(i,625,300);
    const da=sichtbarBei(voll,p[0],p[1],p[2]), draussen=Math.hypot(p[0]-V[i].x,p[1]-V[i].y)>V[i].r*Lg.STUFEN.mittel.toleranz;
    // am Stand (3) verschwindet der Schwanz hinter dem Pfosten; auch dort darf der Tipp nicht treffen
    if((da||i===3)&&draussen&&!wirf(p[0],p[1])) ja++; else nein+=i+':'+da+'/'+draussen+' ';
    setze('freund',i,'guckt'); if(!wirf(V[i].x,V[i].y)) nein+='Mitte'+i+' ';
  }
  sag('Eichhörnchen: Tipp auf den Schwanz trifft nicht, auf die Mitte schon', ja===9&&!nein, ja+'/9 '+nein);
}
// Zwei Figuren am selben Punkt: gibt es das? Dann zählt die vordere
{ let paare=0, falsch='';
  const s=T().zustand();
  const menge=[]; for(let i=0;i<9;i++){ setze('dachs',i,'guckt'); T().zeichnen(true); const voll=pixel(), m=new Set(); const l=T().lage(s.figuren[0]);
    for(let y=l.y;y<l.y+l.g;y+=4) for(let x=l.x;x<l.x+l.g;x+=4) if(sichtbarBei(voll,x,y,1e4)) m.add(Math.round(x/4)+','+Math.round(y/4)); menge.push(m); }
  for(let a=0;a<9;a++) for(let b=a+1;b<9;b++){ const g=[...menge[a]].filter(k=>menge[b].has(k)); if(!g.length) continue; paare++;
    const fa=setze('dachs',a,'guckt'), fb=setze('dachs',b,'guckt'); s.figuren=[fa,fb]; T().zeichnen(true);
    const k=g[g.length>>1].split(',').map(n=>n*4), i=T().dachsBei(k[0],k[1]); if(i!==b&&i!==-1) falsch+=a+'+'+b+':'+i+' '; }
  sag('Überlappende Figuren: die vordere zählt', !falsch, paare+' Paare überlappen '+falsch);
}
// Haltungen: beim Auftauchen und oben frech oder guckt (bleibt), beim Abtauchen duckt, getroffen
{ const s=T().zustand(), gesehen=new Set(); let gleich=true;
  for(let k=0;k<40;k++){ const f={id:2000+k,typ:'dachs',versteck:4,zustand:'auf',alter:100,lebenMs:2000}; s.figuren=[f];
    const a=T().lage(f).name; f.zustand='oben'; f.alter=900; const b=T().lage(f).name; gleich=gleich&&a===b; gesehen.add(a);
    f.zustand='ab'; f.alter=1900; gleich=gleich&&T().lage(f).name==='dachs-duckt';
    f.zustand='getroffen'; f.alter=200; gleich=gleich&&T().lage(f).name==='dachs-getroffen'; }
  sag('Haltungen wechseln richtig', gleich&&gesehen.size===2, [...gesehen].join(' / '));
  let unten=true; const Bi=window.Bilder;
  for(let i=0;i<9;i++) for(const typ of ['dachs','gold','freund']) for(const p of ['frech','guckt','duckt','getroffen']){ const l=Bi.lage(i,typ,p,0);
    for(let x=l.x;x<l.x+l.g;x+=4) for(let y=l.y;y<l.unten;y+=4) if(Bi.figurDeckt(l,x,y)) unten=false; }
  sag('Ganz abgetaucht ist nichts mehr zu sehen', unten);
}
$('ende-knopf').click();

// Zwei Finger, Knöpfe werfen nicht, Nachladen, Pause
$('stufe-mittel').click(); bild(2);
let s=T().zustand();
tipp(100,500,1); tipp(1500,500,2); sag('Zwei Finger: beide werfen', s.baelle===4);
zeiger($('ende-knopf'),10,10,3); zeiger($('lade-knopf'),...[R($('lade-knopf')).left+5,R($('lade-knopf')).top+5],4);
sag('Tipp auf Knöpfe wirft nicht, Nachladen startet', s.baelle===4&&s.laedt>0); bild(90); sag('Nachgeladen', s.baelle===6&&s.laedt===0);
for(let i=0;i<6;i++) tipp(100,500); bild(2);
sag('Leer: Knopf fällt auf', $('lade-knopf').classList.contains('leer')&&$('ball-tafel').classList.contains('leer'));
tipp(100,500); sag('Leer: Wurf ändert nichts', s.baelle===0);
const z0=s.zeit; window.dispatchEvent(new Event('blur')); bild(60);
sag('Verdeckt: Pause, Zeit steht', T().phase()==='pause'&&!$('pause').hidden&&s.zeit===z0);
tipp(800,450); sag('Pause: Tipp wirft nicht', s.baelle===0&&T().phase()==='pause'); $('pause-weiter').click(); bild(30);
sag('Nach Weiter geht es weiter', T().phase()==='spiel'&&s.zeit>z0&&s.zeit<z0+700);
$('ende-knopf').click(); sag('Abbruch zählt nicht als Rekord', localStorage.getItem('kinderspiele.frechdachse.rekord.mittel')===null);

// Je Stufe eine ganze Runde, nur mit Berührungen
for(const st of ['mittel','schwer','meister']){
  $('stufe-'+st).click(); s=T().zustand();
  let n=0, wuerfe=0, daneben=false, serie3=false;
  while(T().phase()==='spiel'&&n++<6000){
    bild(1); if(T().phase()!=='spiel') break;
    if(!$('lade-knopf').hidden&&s.baelle===0&&s.laedt===0){const r=R($('lade-knopf'));zeiger($('lade-knopf'),r.left+r.width/2,r.top+r.height/2,5);}
    if(n%4===0){const f=s.figuren.find(f=>f.zustand==='oben'&&f.typ!=='freund');
      if(f&&s.laedt===0&&s.baelle>0){tipp(V[f.versteck].x,V[f.versteck].y);wuerfe++;}}
    if($('serie').textContent==='x3'&&!$('serie').hidden) serie3=true;
  }
  const e=Lg.ergebnis(s), r=JSON.parse(localStorage.getItem('kinderspiele.frechdachse.rekord.'+st)||'null');
  sag(st+': Runde bis zum Ergebnis', T().phase()==='ergebnis'&&s.ende, (n/60).toFixed(0)+' s, '+wuerfe+' Würfe');
  sag(st+': Ergebnis stimmt', +$('e-punkte').textContent===e.punkte&&$('e-text').textContent===e.getroffen+' von '+e.erschienen+' Dachsen getroffen'&&$('e-sterne').querySelector('.stern').textContent.length===e.sterne&&$('e-krone').hidden===!e.krone&&e.punkte>0, e.punkte+' Punkte, '+e.getroffen+'/'+e.erschienen+', '+e.sterne+' Sterne, Krone '+e.krone+(serie3?', x3 gesehen':''));
  sag(st+': Rekord gespeichert und "Neuer Rekord"', !!r&&r.punkte===e.punkte&&r.sterne===e.sterne&&r.krone===e.krone&&!$('e-rekord').hidden);
  sag(st+': Ergebnis passt ins Bild', ['e-sterne','e-punkte','nochmal-knopf','zurueck-knopf','e-rekord'].every(i=>ganz($(i)))&&($('e-krone').hidden||ganz($('e-krone'))));
  $('zurueck-knopf').disabled=false; $('zurueck-knopf').click();
  sag(st+': Rekord steht am Startbild', T().phase()==='start'&&$('stufe-'+st).textContent.includes(String(e.punkte)));
}
// Das Ende kommt bei jeder Lage der Bilder zu den 10-ms-Schritten (60 Bilder je Sekunde)
{ let ok=0; for(let k=0;k<20;k++){ $('stufe-mittel').click(); const s=T().zustand(); bild(2); s.zeit=89900; for(let i=0;i<k;i++){jetzt+=0.5;__f(jetzt);} for(let i=0;i<20&&T().phase()==='spiel';i++) bild(1);
    if(T().phase()==='ergebnis') ok++; $('zurueck-knopf').disabled=false; $('zurueck-knopf').click(); }
  sag('Runde endet immer im Ergebnis', ok===20, ok+'/20'); }
// Schlechtere Runde überschreibt den Rekord nicht; Nochmal
const alt=localStorage.getItem('kinderspiele.frechdachse.rekord.mittel');
$('stufe-mittel').click(); for(let i=0;i<5600&&T().phase()==='spiel';i++) bild(1);
sag('Ohne Wurf: Rekord bleibt, kein "Neuer Rekord"', localStorage.getItem('kinderspiele.frechdachse.rekord.mittel')===alt&&$('e-rekord').hidden);
sag('Ergebnis: Knöpfe kurz gesperrt', $('nochmal-knopf').disabled);
$('nochmal-knopf').disabled=false; $('nochmal-knopf').click(); sag('Nochmal startet neu', T().phase()==='spiel'&&T().zustand().zeit<100);
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag('keine Fehler in der Konsole', __err.length===0, __err.join(';'));
$('aus').textContent='@@'+Z.join('\n')+'@@';
});
"""
# Bild fass.webp fehlt beim ersten Abruf: Meldung, Nochmal versuchen
FEHLT = GEMEINSAM + r"""
wenn(()=>!$('lade-fehler').hidden,()=>{
const ganz=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.top>=-0.5&&r.bottom<=innerHeight+0.5;};
sag('Bild fehlt: Meldung mit "Nochmal versuchen" und "Zurück"', T().phase()==='laden'&&ganz($('neu-laden-knopf'))&&ganz(document.querySelector('#lade-schirm a'))&&$('start-schirm').hidden);
$('neu-laden-knopf').click();
wenn(()=>T().phase()==='start',()=>{sag('Nochmal versuchen führt zum Startbild', T().phase()==='start'&&$('lade-schirm').hidden&&!$('start-schirm').hidden);
$('aus').textContent='@@'+Z.join('\n')+'@@';});
});
"""
BILD = GEMEINSAM + r"""
wenn(()=>T().phase()==='start',()=>{
const was=location.hash.slice(1).split('-'); localStorage.clear();
localStorage.setItem('kinderspiele.frechdachse.rekord.mittel',JSON.stringify({punkte:640,sterne:3,krone:true}));
localStorage.setItem('kinderspiele.frechdachse.rekord.mittel',JSON.stringify({punkte:420,sterne:2,krone:false}));
bild(2);
const lege=liste=>{const s=T().zustand(); s.figuren=liste.map(([i,typ,zu],k)=>({id:k+1,typ:typ,versteck:i,zustand:zu||'oben',alter:zu?250:400,lebenMs:100000}));};
if(was[0]==='start'){ $('stufe-mittel').click(); $('ende-knopf').click(); }
else if(was[0]==='ergebnis'){ $('stufe-mittel').click(); const s=T().zustand(); s.zeit=89990; s.figuren=[]; s.erschienen=40; s.getroffen=38; s.punkte=1180; bild(3); }
else if(was[0]==='pose'){ $('stufe-schwer').click(); bild(2); const s=T().zustand(); s._naechsteZeit=1e9;
  lege([0,1,2,3,4,5,6,7,8].map(i=>[i,was[1],was[2]==='duckt'?'ab':was[2]==='getroffen'?'getroffen':'oben']));
  s.figuren.forEach(f=>{T().pose(f.id,was[2]); if(was[2]==='duckt') f.lebenMs=650; if(was[2]==='getroffen') f.alter=200;}); bild(1); }
else { $('stufe-'+(was[0]==='alle'?'schwer':was[0])).click(); bild(2); const s=T().zustand(); s._naechsteZeit=1e9;
  if(was[0]==='meister') lege([[0,'dachs'],[2,'freund'],[4,'gold'],[6,'dachs'],[8,'freund']]);
  else if(was[0]==='mittel') lege([[1,'dachs'],[3,'freund'],[5,'gold'],[7,'dachs'],[8,'freund']]);
  else if(was[0]==='schwer') { lege([[0,'freund'],[2,'gold'],[3,'dachs'],[4,'freund'],[6,'dachs'],[7,'gold']]); s.serie=10; const f=s.figuren[4]; tipp(V[6].x,V[6].y); bild(14); }
  else lege([0,1,2,3,4,5,6,7,8].map(i=>[i,['dachs','gold','freund'][i%3]]));
  bild(1); T().anzeigen();
}
const img=new Image(), cv=$('buehne'); img.src=cv.toDataURL(); img.style.cssText='position:absolute;left:0;top:0;width:'+innerWidth+'px;height:'+innerHeight+'px'; cv.replaceWith(img);
});
"""

# Fenstergroesse mit Rahmen -> sichtbare Flaeche
GROESSEN = {'1180x820': '1204,912', '844x390': '868,482', '667x375': '691,467', '1920x1080': '1944,1172'}


SEITEN, FEHLT_EINMAL = {}, set()


class Diener(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        name = self.path.split('?')[0].rsplit('/', 1)[-1]
        if name in SEITEN:
            daten = SEITEN[name].encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(daten)))
            self.end_headers()
            self.wfile.write(daten)
        elif name in FEHLT_EINMAL:
            FEHLT_EINMAL.discard(name)
            self.send_error(404)
        else:
            super().do_GET()


diener = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Diener, directory=str(wurzel)))
threading.Thread(target=diener.serve_forever, daemon=True).start()


def edge(skript, hash_, groesse, mehr):
    with tempfile.TemporaryDirectory(prefix='dachstest-', ignore_cleanup_errors=True) as ordner:
        t = (spiel / 'index.html').read_text(encoding='utf-8')
        t = t.replace('<head>', '<head>' + VOR, 1)
        SEITEN['__test.html'] = t.replace('</body>', '<pre id="aus" hidden></pre><script>' + skript + '</script></body>')
        adresse = 'http://127.0.0.1:%d/spiele/frechdachse/__test.html#%s' % (diener.server_port, hash_)
        return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil',
                               '--window-size=' + groesse, '--virtual-time-budget=120000', *mehr, adresse], capture_output=True, timeout=900)


def lauf(name, skript=None):
    if skript:
        FEHLT_EINMAL.add('fass.webp')
    r = edge(skript or SKRIPT, '', GROESSEN[name], ['--dump-dom'])
    m = re.search(r'<pre id="aus"[^>]*>(.*?)</pre>', r.stdout.decode('utf-8', 'replace'), re.S)
    return html.unescape(m.group(1)).strip().replace('@@', '') if m and m.group(1) else 'FEHLER keine Ausgabe bei ' + name


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) > 2 and sys.argv[1] == 'fotos':
        ziel = pathlib.Path(sys.argv[2]).resolve(); ziel.mkdir(parents=True, exist_ok=True)
        for name, g in GROESSEN.items():
            for h in ('start', 'mittel', 'schwer', 'meister', 'alle', 'ergebnis'):
                edge(BILD, h, g, ['--screenshot=' + str(ziel / ('%s-%s.png' % (h, name)))])
        print('Fotos in', ziel); sys.exit(0)
    if len(sys.argv) > 2 and sys.argv[1] == 'posen':
        ziel = pathlib.Path(sys.argv[2]).resolve(); ziel.mkdir(parents=True, exist_ok=True)
        for art in ('dachs', 'gold', 'freund'):
            for pose in ('frech', 'guckt', 'duckt', 'getroffen'):
                edge(BILD, 'pose-%s-%s' % (art, pose), '1624,992', ['--screenshot=' + str(ziel / ('%s-%s.png' % (art, pose)))])
        print('Fotos in', ziel); sys.exit(0)
    text = '\n'.join([lauf(g) for g in GROESSEN] + [lauf('667x375', FEHLT)])
    gut = 'FEHLER' not in text and text.count('ok   ') >= 4 * 40
    print(text); print('GESAMT: OK' if gut else 'GESAMT: FEHLER')
    sys.exit(0 if gut else 1)
