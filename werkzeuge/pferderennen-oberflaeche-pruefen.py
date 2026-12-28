# Spielt das Galopprennen in der echten Oberfläche (Chrome oder Edge ohne Fenster): Auswahl, Knöpfe, Tasten,
# Zurück, Ergebnis, Rekord, die drei Bildebenen und die Nähte der Landschaft.
# Aufruf:  python werkzeuge/pferderennen-oberflaeche-pruefen.py [--bilder ORDNER]   -> muss "GESAMT: OK" melden
# Mit --bilder werden Bildschirmfotos von Startbild, Rennen, Endspurt, Ziel und Ergebnis abgelegt.
import concurrent.futures, html, os, pathlib, re, shutil, subprocess, sys, tempfile
sys.stdout.reconfigure(encoding='utf-8')

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/pferdesport'
browser = next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
                            r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
                if os.path.exists(p)), None) or shutil.which('chrome') or shutil.which('msedge')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

# Eigene Uhr: die Bilder werden von Hand weitergeschaltet.
VOR = """<script>window.__f=[];window.__t=0;window.requestAnimationFrame=f=>{window.__f.push(f)};performance.now=()=>window.__t;
HTMLImageElement.prototype.decode=undefined;
window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};try{localStorage.clear()}catch(e){}</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>RennTest, L=[]; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,fps){for(let i=0;i<n;i++){__t+=1000/(fps||60);const f=__f;__f=[];f.forEach(g=>g(__t));}}
const zeiger=(typ,id,ziel)=>(ziel||window).dispatchEvent(new PointerEvent(typ,{pointerId:id,bubbles:true,cancelable:true,button:0,pointerType:'touch'}));
const taste=(typ,code)=>{const e=new KeyboardEvent(typ,{code:code,key:code==='Space'?' ':code,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const Z=()=>T().zustand();
const pause=()=>new Promise(r=>setTimeout(r,20));
const warte=async()=>{for(let i=0;i<1500&&T().phase()!=='zaehlen';i++)await pause();bild(1);};
const zuOrten=()=>{if(Sport.art()!=='galopp')Sport.waehlen('galopp');if(Sport.seite()!=='ort')Sport.zeigen('ort');}, meinOrt=()=>localStorage.getItem('kinderspiele.pferdesport.galopp.ort')||'park';
const start=async(k,wo)=>{if(k)$(k).click();else{zuOrten();$('orte').querySelector('[data-id='+(wo||meinOrt())+']').click();}await warte();};
const auswahl=()=>{zuOrten();$('aussehen-knopf').click();};
const kachel=(art,id)=>document.querySelector('.kachelwahl[data-art="'+art+'"][data-id="'+id+'"]');
const stufe=id=>{zuOrten();$('stufen').querySelector('[data-id='+id+']').click();};
// Kraft einteilen wie ein kluges Kind
let an=false;
function reiten(){const s=Z();if(!s)return;const rest=800-s.pferde[0].x;
  const soll=rest<200?true:an&&s.kraft<0.55?false:!an&&s.kraft>0.8?true:an;
  if(soll!==an){an=soll;zeiger(an?'pointerdown':'pointerup',9,an?$('renn-gas'):window);}}
"""
PROBE = GEMEINSAM + r"""
(async()=>{try{
const drin=e=>{const k=e.getBoundingClientRect();return k.left>=-0.5&&k.top>=-0.5&&k.right<=innerWidth+0.5&&k.bottom<=innerHeight+0.5&&k.width>0;};
const frei=(a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top+1||y.bottom<=x.top+1;};
const alleFrei=l=>{const s=[];for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(!frei(l[i],l[j]))s.push((l[i].id||l[i].className)+'/'+(l[j].id||l[j].className));return s;};
bild(3);
sag('Zuerst die Sportarten', Sport.art()==='springen'&&!$('haupt').hidden&&$('ort-schirm').hidden&&$('start-schirm').hidden&&$('renn-start').hidden&&$('rennbahn').hidden);
localStorage.setItem('kinderspiele.pferdesport.pferd','fuchs'); localStorage.setItem('kinderspiele.pferdesport.rekord4.springen.leicht','{"fehler":4,"perfekt":3,"zeit":40}');
const vorher=JSON.stringify(Object.entries(localStorage).filter(e=>!e[0].includes('galopp')&&!e[0].includes('sportart')).sort());
$('sport-galopp').click(); bild(2);
sag('Stufen über den Orten: Leicht, Mittel, Schwer', [...$('stufen').children].map(b=>b.dataset.id+' '+b.textContent).join()==='mittel Leicht,schwer Mittel,meister Schwer'&&$('stufen').querySelector('.gewaehlt').dataset.id==='mittel');
{ const l=[$('ort-zurueck'),$('ort-titel'),$('aussehen-knopf'),...$('stufen').children,...$('orte').children,$('tipp')], n=e=>e.id||e.textContent;
sag('Orte passen ins Fenster, nichts überlappt', $('orte').children.length===10&&[...$('orte').querySelectorAll('small')].map(e=>e.textContent).join('|')==='Epsom, England|Ascot, England|Köln, Deutschland|Tokio, Japan|Louisville, USA'&&l.every(drin)&&!alleFrei(l).length, l.filter(e=>!drin(e)).map(n).join(',')+' '+alleFrei(l).join(' ')); const k=[...$('orte').children,...$('stufen').children].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().height<43.5||b.querySelector('span').scrollWidth>b.clientWidth+1); sag('Text passt in Orte und Stufen', !k.length, k.map(n).join(',')); }
sag('Voreinstellung: aus dem Sattel auf der Rennbahn', $('orte').querySelector('.gewaehlt').dataset.id==='park');
$('aussehen-knopf').click(); bild(2);
sag('Galopprennen wird gemerkt', localStorage.getItem('kinderspiele.pferdesport.sportart')==='galopp'&&$('start-schirm').hidden&&!$('renn-start').hidden);
sag('Springreiten-Bilder nicht geladen', !RittBild.geladen().length);
const kk=[...document.querySelectorAll('.kachelwahl')].filter(b=>b.offsetParent);
sag('6 Pferde, 6 Trikots, keine Orte, Stufen und kein Start (die stehen davor)', kk.length===12&&!$('renn-start-knopf').offsetParent&&!$('renn-stufen').offsetParent&&!$('renn-orte').offsetParent);
const teile=[...kk,$('renn-menue'),$('renn-vorschau'),$('renn-start').querySelector('h1')];
sag('Auswahl passt ins Fenster '+innerWidth+'x'+innerHeight, teile.every(drin), teile.filter(e=>!drin(e)).map(e=>e.id||e.textContent).join(','));
const klein=kk.filter(b=>{const k=b.getBoundingClientRect();return k.width<63.5||k.height<63.5;});
sag('Auswahlflächen mindestens 64 px', !klein.length, klein.map(b=>b.textContent+' '+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height)).join(','));
sag('nichts überlappt in der Auswahl', !alleFrei(teile).length, alleFrei(teile).join(' '));
sag('Vorschau ist groß genug', $('renn-vorschau').getBoundingClientRect().height>=innerHeight*0.3, Math.round($('renn-vorschau').getBoundingClientRect().height)+' px');
kachel('pferd','palomino').click(); kachel('trikot','violett').click(); $('renn-menue').click(); stufe('schwer');
sag('Zurück aus der Auswahl führt zu den Orten', !$('ort-schirm').hidden&&$('renn-start').hidden);
const g=n=>localStorage.getItem('kinderspiele.pferdesport.galopp.'+n);
await start(null,'seite');
sag('Auswahl unter eigenen Schlüsseln gemerkt', g('pferd')==='palomino'&&g('trikot')==='violett'&&g('ort')==='seite'&&g('stufe')==='schwer'&&localStorage.getItem('kinderspiele.pferdesport.pferd')==='fuchs');
sag('Start mit Zählen', T().phase()==='zaehlen'&&$('meldung').textContent==='3');
const pp=T().paare();
sag('Gegner bekommen die übrigen Pferde und Trikots, nichts doppelt', new Set(pp.map(p=>p.pferd.id)).size===6&&new Set(pp.map(p=>p.trikot.id)).size===6&&pp[0].pferd.id==='palomino'&&pp[0].trikot.id==='violett');
const texte=new Set(); for(let i=0;i<170;i++){bild(1);texte.add($('meldung').textContent);}
sag('3, 2, 1, Los!', ['3','2','1','Los!'].every(t=>texte.has(t))&&T().phase()==='lauf', [...texte].join(' '));
const knoepfe=[$('renn-gas'),$('bahn-hoch'),$('bahn-runter'),$('renn-ende')];
const oben=[$('renn-ende'),...$('renn-leiste').querySelectorAll('.tafel'),$('kraft'),$('strecke')];
sag('Knöpfe im Rennen mindestens 64 px und im Fenster', knoepfe.slice(0,3).every(b=>drin(b)&&b.getBoundingClientRect().width>=64&&b.getBoundingClientRect().height>=64)&&knoepfe[3].getBoundingClientRect().height>=48);
sag('Anzeige und Knöpfe überlappen nicht', !alleFrei(oben.concat(knoepfe.slice(0,3))).length, alleFrei(oben.concat(knoepfe.slice(0,3))).join(' '));
sag('Kraftbalken groß', $('kraft').getBoundingClientRect().width>=150&&$('kraft').getBoundingClientRect().height>=36, Math.round($('kraft').getBoundingClientRect().width)+' px');
bild(60);
const ich=T().lage().ich, hoch=$('bahn-hoch').getBoundingClientRect(), gas=$('renn-gas').getBoundingClientRect();
sag('eigenes Pferd links der Mitte, nicht unter den Knöpfen', ich.nx<innerWidth*0.5&&ich.x>hoch.right&&ich.x+ich.b<gas.left, Math.round(ich.x)+' bis '+Math.round(ich.x+ich.b));
sag('Gold-Pfeil und Pferd unter der Anzeige', ich.y>$('strecke').getBoundingClientRect().bottom-4, Math.round(ich.y));
// Lenken: solange gehalten wird
const s=Z(), me=s.pferde[0]; const weit=()=>s.pferde.slice(1).forEach((p,i)=>{p.x=me.x+60+i*9;}); weit(); me.q=10; me.vq=0;
const q0=me.q; zeiger('pointerdown',2,$('bahn-hoch')); bild(30); const q1=me.q; bild(30); const q2=me.q; zeiger('pointerup',2); bild(40); const q3=me.q; bild(30);
sag('▲ gehalten lenkt nach hinten, losgelassen läuft es geradeaus', q1<q0-0.4&&q2<q1-0.8&&me.q===q3&&!$('bahn-hoch').classList.contains('gedrueckt'), (q0-q3).toFixed(2)+' m');
zeiger('pointerdown',3,$('bahn-runter')); bild(40); sag('▼ lenkt nach vorn, der Knopf leuchtet', me.q>q3+0.6&&$('bahn-runter').classList.contains('gedrueckt'));
zeiger('pointerdown',4,$('bahn-hoch')); bild(60); const l1=me.lenk; zeiger('pointerup',4); bild(2); sag('zwei Finger: der letzte gilt, dann wieder der andere', l1===-1&&me.lenk===1); zeiger('pointerup',3); bild(30);
const n=s.pferde[1]; n.x=me.x; n.v=me.v; n.q=n.zq=me.q+Renn.WERTE.platz+0.005; n.vq=0; taste('keydown','ArrowDown'); bild(4);
sag('Pferd daneben: Hinweis, kein Hineinlaufen', Math.abs(n.q-me.q)>=Renn.WERTE.platz-1e-6&&!$('hinweis').hidden&&$('hinweis').textContent.includes('Pferd')); taste('keyup','ArrowDown'); bild(1);
// Windschatten
n.q=n.zq=me.q; n.x=me.x+5; n.v=me.v; bild(3);
sag('Windschatten wird angezeigt', !$('wind').hidden&&$('wind').textContent==='Windschatten'&&frei($('wind'),$('kraft')));
taste('keydown','ArrowRight'); bild(2); const g1=Z().gas; taste('keyup','ArrowRight'); bild(2); sag('Pfeil rechts = Schneller', g1&&!Z().gas);
{ taste('keydown','ArrowRight'); bild(2); taste('keydown','Space'); taste('keyup','Space'); const x=Z().pferde.map(p=>p.x).join(), t=Z().t; bild(60);
  sag('Leertaste = Pause: alle Pferde stehen, "Schneller" ist losgelassen', !$('pause').hidden&&Z().pferde.map(p=>p.x).join()===x&&Z().t===t&&!Z().gas);
  taste('keyup','ArrowRight'); taste('keydown','Space'); taste('keyup','Space'); bild(30); sag('noch einmal: weiter', $('pause').hidden&&Z().t>t); }
zeiger('pointerdown',9,$('renn-gas')); window.dispatchEvent(new Event('blur')); bild(2); sag('Fensterwechsel: nichts bleibt gedrückt', !Z().gas&&!$('renn-gas').classList.contains('gedrueckt'));
$('renn-ende').click(); sag('Zurück im Rennen führt zu den Orten, Abbruch zählt nicht', T().phase()==='start'&&!$('ort-schirm').hidden&&$('rennbahn').hidden&&g('rekord2.schwer')===null);

// Schräg von oben: ein ganzes Rennen lang Kamera, eigenes Pferd und Feld verfolgen
const E0=__err.length; await start(); bild(170);
const M=T().masse(); let vmin=99, vmax=0, spurt=false, jubel=false, plaetze=new Set(), dreh=null, dv=0, ruck=0, sum=0, links=9, rechts=0, hochY=9, tiefY=0, weg2=0, da=0, dreht0=T().lage().dreht, ab=Z().pferde[0].x;
for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){
  if(T().phase()==='lauf'){ if(i%200<100) reiten(); else if(i%200===100){an=false;zeiger('pointerup',9);} }
  bild(1); if(T().phase()==='ergebnis')break;
  const z=Z(), v=z.pferde[0].v, l=T().lage(); if(i>200&&T().phase()==='lauf'){vmin=Math.min(vmin,v);vmax=Math.max(vmax,v);} if($('meldung').textContent==='Endspurt!')spurt=true; plaetze.add($('r-platz').textContent);
  if(z.pferde[0].zeit!==null) continue;
  if(dreh!==null){const d=l.dreht-dreh; ruck=Math.max(ruck,Math.abs(d-dv)); dv=d;} dreh=l.dreht;
  const e=l.feld[0]; links=Math.min(links,e.x/M.W); rechts=Math.max(rechts,e.x/M.W); hochY=Math.min(hochY,l.ich.y); tiefY=Math.max(tiefY,e.y/M.H);
  z.pferde.forEach(p=>{const q=l.feld[p.nr], a=p.x-z.pferde[0].x; if(p.nr&&a>-4&&a<14&&p.zeit===null){da++; if(!q||q.x<0||q.x>M.W||q.y<0||q.y>M.H)weg2++;}});
}
zeiger('pointerup',9);
const soll=Renn.FLACH.stellen.reduce((n,b)=>n+(b[1]-b[0]-Renn.FLACH.weich)/Renn.FLACH.radius,0);
sag('ganzes Rennen mit wechselndem Tempo', vmax-vmin>1.5, 'Tempo '+vmin.toFixed(1)+' bis '+vmax.toFixed(1));
sag('Kamera dreht sich durch beide Bögen mit', Math.abs(Math.abs(dreh-dreht0)-soll)<0.02, (Math.abs(dreh-dreht0)*57.3).toFixed(0)+' Grad');
sag('Kamera dreht sich ruhig, ohne Ruck', ruck<0.002, (ruck*57.3).toFixed(3)+' Grad je Bild');
sag('eigenes Pferd bleibt frei im Bild, unter der Anzeige', links>0.12&&rechts<0.5&&tiefY<0.85&&hochY>$('strecke').getBoundingClientRect().bottom-4, (links*100).toFixed(0)+' bis '+(rechts*100).toFixed(0)+' % der Breite');
sag('Gegner von 4 m dahinter bis 14 m davor sind fast immer im Bild', da>100&&weg2<da*0.03, weg2+' von '+da);
sag('Boden mit WebGL', T().lage().boden==='webgl');
sag('Meldung „Endspurt!“', spurt);
sag('Ergebnis erscheint', T().phase()==='ergebnis'&&!$('renn-ergebnis').hidden);
const li=[...$('re-liste').children];
sag('Rangliste mit sechs Zeilen und Trikotfarben', li.length===6&&li.every(l=>l.querySelector('i').style.background)&&$('re-liste').querySelectorAll('.ich').length===1);
const platz=+$('re-platz').textContent.split(' ')[1];
sag('Sterne passen zum Platz', document.querySelectorAll('#re-sterne span:not(.leer)').length===Math.max(0,4-platz), 'Platz '+platz+', '+$('re-zeit').textContent);
const rek=JSON.parse(g('rekord2.schwer')||'null');
sag('Rekord je Stufe gespeichert', rek&&rek.platz===platz&&g('rekord2.mittel')===null&&g('rekord2.meister')===null);
sag('Ergebnis: Knöpfe sichtbar', drin($('renn-nochmal'))&&drin($('renn-zurueck'))&&drin(li[5]));
await start('renn-nochmal'); sag('Nochmal startet neu', T().phase()==='zaehlen'&&Z().pferde[0].x===0);
$('renn-ende').click(); await start(); for(let i=0;i<9000&&T().phase()!=='ergebnis';i++)bild(1); $('renn-zurueck').click(); sag('Zurück aus dem Ergebnis zu den Orten', T().phase()==='start'&&!$('ort-schirm').hidden&&$('rekord').textContent.startsWith('Rekord: Platz'));
$('ort-zurueck').click(); $('sport-springen').click(); bild(2);
sag('zurück zum Springreiten: Rennbilder freigegeben', !RennBilder.pferde()&&!Object.keys(RennBilder.umgebung()).length&&!$('ort-schirm').hidden&&$('ort-titel').textContent==='Springreiten');
sag('Speicher vom Springreiten unverändert', vorher===JSON.stringify(Object.entries(localStorage).filter(e=>!e[0].includes('galopp')&&!e[0].includes('sportart')).sort())&&$('rekord').textContent.startsWith('Rekord: 4'));
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
# Aus dem Sattel: alle vier Orte, Knöpfe und Tasten, Bahnwechsel, ganzes Rennen, Freigabe der Bilder
SATTEL = GEMEINSAM + r"""
(async()=>{try{
const mitte=e=>{const k=e.getBoundingClientRect();return [k.left+k.width/2,k.top+k.height/2];};
const farben=()=>{const cv=$('rennbahn'),d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,m=new Set();for(let i=0;i<d.length;i+=4*997)m.add((d[i]>>4)*256+(d[i+1]>>4)*16+(d[i+2]>>4));return m.size;};
bild(3);
for(const ort of ['turnier','strand','winter','park']){
  await start(null,ort); bild(170); zeiger('pointerdown',9,$('renn-gas')); bild(120);
  const n=RennSattel.geladen();
  sag(ort+': Rennen läuft aus dem Sattel, Bild gefüllt', T().sattel()&&T().phase()==='lauf'&&Z().pferde[0].x>10&&farben()>60, farben()+' Farben');
  sag(ort+': nur die Bilder dieses Orts geladen, keine der Ansicht von oben', n.filter(x=>x.includes('fern_')).join()==='renn-sattel-fern_'+ort&&!RennBilder.pferde()&&!Object.keys(RennBilder.umgebung()).length, n.join(' '));
  zeiger('pointerup',9); $('renn-ende').click();
}
await start(); bild(170);
const h=mitte($('bahn-hoch')), r=mitte($('bahn-runter'));
sag('◀ steht links neben ▶', h[0]<r[0]&&Math.abs(h[1]-r[1])<1&&$('bahn-hoch').textContent==='◀'&&$('bahn-runter').textContent==='▶');
const s=Z(), ich=s.pferde[0]; s.pferde.slice(1).forEach((p,i)=>{p.x=ich.x+60+i*8;});
ich.q=10; ich.vq=0; bild(1); const q0=T().lage().ich.quer; zeiger('pointerdown',2,$('bahn-hoch')); bild(40); zeiger('pointerup',2); bild(30);
sag('◀ führt im Bild nach links', ich.q<9.6&&T().lage().ich.quer<q0-0.4, (10-ich.q).toFixed(2)+' m bei '+ich.v.toFixed(1)+' m/s');
const qm=ich.q; zeiger('pointerdown',3,$('bahn-runter')); bild(40); zeiger('pointerup',3); bild(30); sag('▶ führt im Bild nach rechts', ich.q>qm+0.8);
const qa=ich.q; taste('keydown','ArrowLeft'); bild(40); taste('keyup','ArrowLeft'); bild(30); const l=ich.q; taste('keydown','ArrowRight'); bild(40); const ohne=!Z().gas; taste('keyup','ArrowRight'); bild(30);
sag('Pfeil links und rechts lenken, rechts gibt kein Tempo', l<qa-0.8&&ich.q>l+0.8&&ohne&&ich.lenk===0);
taste('keydown','ArrowUp'); bild(2); const g=Z().gas; taste('keyup','ArrowUp'); bild(2); sag('Pfeil hoch = Schneller', g&&!Z().gas);
const n=s.pferde[1]; n.x=ich.x; n.q=n.zq=ich.q+1.6; bild(2); sag('Pferd daneben wird am rechten Rand gezeigt', T().lage().neben[1]===n||T().lage().neben[1].nr===n.nr);
for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){if(T().phase()==='lauf')reiten();bild(1);}
sag('ganzes Rennen bis zum Ergebnis', T().phase()==='ergebnis'&&!!localStorage.getItem('kinderspiele.pferdesport.galopp.rekord2.mittel'));
$('renn-zurueck').click(); await start(null,'seite'); bild(5);
sag('„Von oben“: Ansicht von oben, Bilder aus dem Sattel freigegeben', !T().sattel()&&!RennSattel.geladen().length&&$('bahn-hoch').textContent==='▲'&&!!RennBilder.pferde());
$('renn-ende').click(); await start(null,'park'); $('renn-ende').click(); $('ort-zurueck').click(); $('sport-springen').click();
sag('Springreiten: alles freigegeben', !RennSattel.geladen().length&&!RennBilder.pferde());
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
# Hindernisrennen: Knöpfe, Tasten, Zählen, Hürden im Bild, ganzes Rennen, Rekord
HINDERNIS = GEMEINSAM + r"""
(async()=>{try{
const K='kinderspiele.pferdesport.', kasten=e=>e.getBoundingClientRect(), drin=e=>{const k=kasten(e);return k.left>=-0.5&&k.top>=-0.5&&k.right<=innerWidth+0.5&&k.bottom<=innerHeight+0.5&&k.width>0;};
const frei=(a,b)=>{const x=kasten(a),y=kasten(b);return x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top+1||y.bottom<=x.top+1;};
const los=async o=>{if(Sport.art()!=='hindernis')Sport.waehlen('hindernis');if(Sport.seite()!=='ort')Sport.zeigen('ort');$('orte').querySelector('[data-id='+(o||'park')+']').click();await warte();};
const tipp=c=>{taste('keydown',c);taste('keyup',c);};
bild(3); $('sport-hindernis').click();
sag('Hindernisrennen: vier Orte, drei Stufen, voreingestellt Leicht', $('ort-titel').textContent==='Hindernisrennen'&&[...$('orte').children].map(b=>b.dataset.id).join()==='park,turnier,strand,winter'&&$('stufen').querySelector('.gewaehlt').dataset.id==='leicht'&&!$('tipp').hidden);
{ const l=[$('ort-zurueck'),$('ort-titel'),$('aussehen-knopf'),...$('stufen').children,...$('orte').children,$('tipp')]; sag('Ortswahl passt', l.every(drin)&&l.every((a,i)=>l.slice(i+1).every(b=>frei(a,b)))); }
$('aussehen-knopf').click(); sag('Pferd und Farbe', !$('renn-start').hidden&&$('renn-titel').textContent==='Hindernisrennen'); $('renn-menue').click(); sag('zurück zu den Orten', !$('ort-schirm').hidden);
for(const [ort,h] of [['turnier','hecke'],['strand','reisig'],['winter','winter'],['park','reisig']]){ await los(ort); const n=RennSattel.geladen().filter(x=>x.includes('huerde')); sag(ort+': richtige Hürde geladen', T().sattel()&&n.join()==='renn-huerde-'+h, n.join()); $('renn-ende').click(); }
await los(); bild(170);
const kn=[$('renn-gas'),$('renn-sprung'),$('bahn-hoch'),$('bahn-runter'),$('renn-ende'),$('pause-knopf')];
sag('Knöpfe passen, groß genug, nichts überlappt', kn.every(drin)&&kn.slice(0,2).every(b=>kasten(b).width>=90)&&kn.every((a,i)=>kn.slice(i+1).every(b=>frei(a,b))));
sag('Hürden stehen auf der Streckenleiste', $('strecke').querySelectorAll('b').length===6);
const ich=()=>Z().pferde[0], bis=(d,f)=>{for(let i=0;i<4000&&Renn.naechste(Z(),ich())&&Renn.naechste(Z(),ich()).rest>d;i++){if(f)f();bild(1);}};
const texte=new Set(); bis(0.25,()=>{if(+$('zaehler').style.opacity)texte.add($('zaehler-zahl').textContent);});
sag('Leicht zählt 3, 2, 1, Hopp und der Knopf leuchtet', [...texte].join()==='3,2,1,Hopp'&&$('renn-sprung').classList.contains('jetzt'), [...texte].join());
sag('Zähler verdeckt weder Leiste noch Knöpfe', frei($('zaehler'),$('strecke'))&&kn.every(k=>frei($('zaehler'),k)));
zeiger('pointerdown',5,$('renn-sprung')); zeiger('pointerup',5); bild(1);
sag('Knopf „Sprung“ springt, Perfekt', ich().sprung&&ich().zahl.perfekt===1&&$('meldung').textContent==='Perfekt!'); let h=0; for(let i=0;i<70;i++){bild(1);h=Math.max(h,T().lage().flug);} sag('das Bild hebt ab und landet wieder', h>1.1&&T().lage().flug===0, h.toFixed(2)+' m');
bis(10); tipp('Enter'); sag('viel zu früh: Hinweis, kein Sprung', !ich().sprung&&$('hinweis').textContent==='Zu früh!'); bis(4.5); tipp('Enter'); bild(1); sag('Enter springt; zu früh gestreift', ich().zahl.gestreift===1); let v=ich().v; for(let i=0;i<60&&$('meldung').textContent!=='Gestreift!';i++)bild(1); sag('gestreift: Meldung und langsamer', $('meldung').textContent==='Gestreift!'&&ich().v<v-1);
for(let i=0;i<1500&&ich().zahl.verpasst<1;i++)bild(1); bild(8); sag('nicht gedrückt: verweigert, neuer Anlauf', ich().zahl.verpasst===1&&$('meldung').textContent==='Verweigert!'&&$('hinweis').textContent.startsWith('Neuer Anlauf')&&T().phase()==='lauf'&&ich().v===0);
{ const x=ich().x; for(let i=0;i<400&&ich().halt>0;i++)bild(1); const zurueck=x-ich().x; bis(0.3); tipp('Enter'); bild(60); sag('geht zurück, der zweite Versuch klappt', zurueck>13&&zurueck<14.5&&ich().huerde===3, zurueck.toFixed(1)+' m'); }
taste('keydown','ArrowUp'); bild(120); const v1=ich().v; taste('keyup','ArrowUp'); bild(60); sag('„Schneller“ loslassen: langsamer', ich().v<v1-0.5, v1.toFixed(1)+' auf '+ich().v.toFixed(1));
{ taste('keydown','Space'); taste('keyup','Space'); const t=Z().t; tipp('Enter'); bild(30); sag('Leertaste = Pause, in der Pause kein Sprung', !$('pause').hidden&&Z().t===t&&!ich().sprung); taste('keydown','Space'); taste('keyup','Space'); bild(5); sag('weiter', Z().t>t); }
$('renn-ende').click(); sag('Abbruch zählt nicht, zurück zu den Orten', !$('ort-schirm').hidden&&localStorage.getItem(K+'hindernis.rekord2.leicht')===null&&$('renn-sprung').hidden);
await los('strand'); let ab=0; for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){if(T().phase()==='lauf'){reiten();const n=Renn.naechste(Z(),ich());if(n&&n.rest<0.6&&!ich().sprung){tipp('Enter');ab++;}}bild(1);}
const rek=JSON.parse(localStorage.getItem(K+'hindernis.rekord2.leicht')||'null');
sag('ganzes Rennen: sechs perfekte Sprünge, Ergebnis nennt sie', T().phase()==='ergebnis'&&ab===6&&$('re-warten').textContent==='Sprünge: 6 perfekt', $('re-platz').textContent+' '+$('re-zeit').textContent+' '+$('re-warten').textContent);
sag('eigener Rekord, der vom Galopprennen bleibt leer', rek&&rek.platz>=1&&localStorage.getItem(K+'galopp.rekord2.mittel')===null&&localStorage.getItem(K+'hindernis.ort')==='strand');
sag('Ergebnis passt', drin($('renn-nochmal'))&&[...$('re-liste').children].every(drin)&&drin($('re-warten')));
$('renn-zurueck').click(); sag('Rekord steht bei den Orten, die Erklärung ist weg, die Regel bleibt', $('rekord').textContent.startsWith('Rekord: Platz')&&!$('tipp').textContent.includes('Streifen')&&$('tipp').textContent.includes('zweimal nicht springt'));
$('stufen').querySelector('[data-id=schwer]').click(); await los(); bild(170); let gez=false; bis(0.5,()=>{gez=gez||+$('zaehler').style.opacity>0;}); sag('Schwer: zehn Hürden, kein Zählen', Z().huerden.length===10&&!gez);
for(let i=0;i<600&&T().phase()==='lauf';i++)bild(1); sag('Schwer, nicht gesprungen: ausgeschieden', T().phase()==='ziel'&&$('meldung').textContent==='Ausgeschieden!'&&ich().raus&&$('renn-gas').hidden); bild(170);
sag('Ergebnis: ausgeschieden, kein Platz, kein Rekord, Noch einmal', T().phase()==='ergebnis'&&$('re-titel').textContent==='Ausgeschieden'&&$('re-platz').hidden&&$('re-sterne').hidden&&$('re-rekord').textContent===''&&$('renn-nochmal').textContent==='Noch einmal'&&localStorage.getItem(K+'hindernis.rekord2.schwer')===null&&$('re-liste').lastChild.textContent.includes('raus'));
sag('Ergebnis nach dem Ausscheiden passt', drin($('renn-nochmal'))&&drin($('re-zeit'))&&[...$('re-liste').children].every(drin));
$('renn-nochmal').click(); await warte(); sag('Noch einmal startet neu', T().phase()==='zaehlen'&&!ich().raus); $('renn-ende').click();
await start(); { bild(170); const l={}; let breit=new Set(),ruck=0,um=0,vor=null,dv=null; 
for(let i=0;i<4000&&ich().x<450;i++){bild(1);const g=T().lage().landschaft;breit.add(g.breite);if(vor!==null){const d=g.x-vor;if(dv!==null){ruck=Math.max(ruck,Math.abs(d-dv));if(d*dv<0&&Math.abs(d)>0.3)um++;}dv=d;}vor=g.x;}
sag('Bogen: Die Landschaft behält ihre Breite und dreht sich gleichmäßig', breit.size===1&&um===0&&ruck<innerWidth/1200, 'größter Ruck '+ruck.toFixed(2)+' px'); $('renn-ende').click(); }
await start(); { bild(170); const l={}; for(const [x,n] of [[60,'gerade'],[330,'bogen'],[510,'zwischen'],[680,'bogen2'],[960,'ziel']]){for(let i=0;i<4000&&ich().x<x;i++)bild(1);l[n]=T().lage();} const r=Z().richtung;
sag('Bahn biegt sich zweimal in dieselbe Richtung, der Zieleinlauf ist gerade', l.gerade.biegung===0&&l.bogen.biegung===r&&l.zwischen.biegung===0&&l.bogen2.biegung===r&&l.ziel.biegung===0&&Math.abs(l.ziel.dreht)<1e-6&&Math.abs(l.gerade.dreht)>2.5, 'dreht insgesamt '+(Math.abs(l.gerade.dreht)*57.3).toFixed(0)+' Grad');
sag('die Leiste zeigt beide Bögen', $('strecke').querySelectorAll('u').length===2&&(r<0?'Linksbogen!':'Rechtsbogen!')===$('hinweis').textContent); }
sag('Galopprennen danach: keine Hürden, kein Sprungknopf', !Z().huerden.length&&$('renn-sprung').hidden&&!RennSattel.geladen().some(x=>x.includes('huerde'))); $('renn-ende').click();
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
HUEGEL = GEMEINSAM + r"""
(async()=>{try{ bild(3); stufe('mittel'); await start(null,'huegel'); const k='kinderspiele.pferdesport.galopp.rekord2.', gesagt=new Set(); let ruck=0,vor=null,dv=null,schritte=0;
sag('Hügelbahn: Ansicht von oben mit echtem Verlauf, läuft links herum', !T().sattel()&&Z().strecke.id==='huegel'&&Z().richtung===-1&&$('strecke').querySelectorAll('u').length===2);
bild(170); let a0=T().lage().dreht;
for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){if(T().phase()==='lauf')reiten();bild(1);const d=T().lage().dreht;if(vor!==null){const e=d-vor;if(dv!==null)ruck=Math.max(ruck,Math.abs(e-dv));dv=e;}vor=d;if(!$('hinweis').hidden)gesagt.add($('hinweis').textContent);}
sag('Kamera dreht sich ruhig mit', ruck<0.002&&Math.abs(vor-a0)>2.5, (ruck*57.3).toFixed(3)+' Grad je Bild, zusammen '+((vor-a0)*57.3).toFixed(0)+' Grad');
sag('Bögen werden angesagt, erst rechts, dann links', [...gesagt].some(t=>t.startsWith('Rechtsbogen'))&&gesagt.has('Linksbogen!'), [...gesagt].join(' | '));
sag('ganzes Rennen mit eigenem Rekord', T().phase()==='ergebnis'&&!!localStorage.getItem(k+'huegel.mittel')&&localStorage.getItem(k+'mittel')===null, $('re-platz').textContent+' '+$('re-zeit').textContent);
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
RUNDE = GEMEINSAM + r"""
(async()=>{try{ bild(3); stufe('mittel'); await start(null,'__ORT__'); const k='kinderspiele.pferdesport.galopp.rekord2.', gesagt=new Set(); let ruck=0,vor=null,dv=null,schritte=0;
sag('Ansicht von oben mit echtem Verlauf, richtige Richtung', !T().sattel()&&Z().strecke.id==='__BAHN__'&&Z().richtung===__RI__&&$('strecke').querySelectorAll('u').length===2);
bild(170); let a0=T().lage().dreht;
for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){if(T().phase()==='lauf')reiten();bild(1);const d=T().lage().dreht;if(vor!==null){const e=d-vor;if(dv!==null)ruck=Math.max(ruck,Math.abs(e-dv));dv=e;}vor=d;if(!$('hinweis').hidden)gesagt.add($('hinweis').textContent);}
sag('Kamera dreht sich ruhig mit', ruck<0.002&&(vor-a0)*__RI__>2.5, (ruck*57.3).toFixed(3)+' Grad je Bild, zusammen '+((vor-a0)*57.3).toFixed(0)+' Grad');
sag('nur Bögen in Laufrichtung werden angesagt', [...gesagt].some(t=>t.startsWith(__RI__>0?'Rechtsbogen':'Linksbogen'))&&![...gesagt].some(t=>t.startsWith(__RI__<0?'Rechtsbogen':'Linksbogen')), [...gesagt].join(' | '));
sag('ganzes Rennen mit eigenem Rekord', T().phase()==='ergebnis'&&!!localStorage.getItem(k+'__BAHN__.mittel')&&localStorage.getItem(k+'mittel')===null, $('re-platz').textContent+' '+$('re-zeit').textContent);
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
RUNDEN = [('Dreiecksbahn', 'dreieck', 'dreieck', '1'), ('Parkbahn', 'parkbahn', 'park', '1'), ('Kirschblütenbahn', 'kirsche', 'kirsche', '-1'), ('Sandbahn', 'sand', 'sand', '-1')]
ZIELJUBEL = GEMEINSAM + r"""
(async()=>{try{ bild(3); const wann=[]; const alt=Ton.siegerjubel; Ton.siegerjubel=()=>{wann.push([Z().t,Math.min(...Z().pferde.map(p=>p.zeit===null?999:p.zeit)),Z().pferde[0].zeit===null]);alt();};
for(const [st,gas] of [['mittel',false],['mittel',true]]){ wann.length=0; stufe(st); await start(null,'park'); bild(170); an=false;
 for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){if(gas&&T().phase()==='lauf')reiten();bild(1);}
 sag('Publikum bricht genau einmal in Jubel aus, wenn der Sieger im Ziel ist'+(gas?'':', auch wenn man selbst noch reitet'), wann.length===1&&Math.abs(wann[0][0]-wann[0][1])<0.06&&(gas||wann[0][2]), wann.map(w=>w[0].toFixed(2)+' s, Sieger '+w[1].toFixed(2)+' s').join());
 $('renn-zurueck').click(); }
wann.length=0; stufe('mittel'); await start(null,'park'); bild(170); while(Z().pferde[0].x<600)bild(1); sag('vor dem Ziel kein Siegerjubel', wann.length===0); $('renn-ende').click();
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
FOTO = GEMEINSAM + r"""
(async()=>{
bild(3); auswahl(); kachel('pferd','fuchs').click(); kachel('trikot','gelb').click(); $('renn-menue').click(); stufe('schwer');
const was='__WAS__';
if(was!=='start'){ await start(); bild(170);
  const bis={rennen:260,endspurt:960,ziel:1196,ergebnis:9999}[was];
  for(let i=0;i<9000&&T().phase()!=='ergebnis';i++){ if(Z().pferde[0].x>=bis)break; if(T().phase()==='lauf')reiten(); bild(1); }
}
for(let i=0;i<150;i++)await pause();
})();
"""

def seite(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head>\n<base href="%s/">' % spiel.as_uri()).replace('<script src="daten.js', VOR + '\n<script src="daten.js')
    # Die Meldungen blenden sich sonst im Foto aus
    t = t.replace('</body>', '<script>window.addEventListener("load",function(){%s});</script>\n</body>' % skript)
    p = pathlib.Path(ordner, 'test.html'); p.write_text(t, encoding='utf-8'); return p.as_uri()

def lauf(ordner, adresse, groesse, *extra):
    return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=600000',
                           '--user-data-dir=' + str(pathlib.Path(ordner, 'profil')), '--window-size=%d,%d' % (groesse[0] + 16, groesse[1] + 95), *extra, adresse],
                          capture_output=True, timeout=560)

bilder = pathlib.Path(sys.argv[sys.argv.index('--bilder') + 1]).resolve() if '--bilder' in sys.argv else None
alles = True
with tempfile.TemporaryDirectory(prefix='renntest-', ignore_cleanup_errors=True) as ordner:
    # Die Zahlen sind die Größe der Seite (das Fenster ohne Oberfläche bekommt einen Rand dazu).
    groessen = [('Tablet quer', (1180, 820)), ('Handy quer', (844, 390))]
    if '--nur-bilder' not in sys.argv:
        klein = ('kleines Handy quer', (667, 375))
        plan = [('Oberfläche', PROBE, *g) for g in groessen + [klein, ('PC', (1920, 1000))]] + [('Aus dem Sattel', SATTEL, *g) for g in groessen] + [('Hindernisrennen', HINDERNIS, *g) for g in groessen + [klein]] + [('Hügelbahn', HUEGEL, *g) for g in groessen] + [('Zieljubel', ZIELJUBEL, *klein)] + [(r[0], RUNDE.replace('__ORT__', r[1]).replace('__BAHN__', r[2]).replace('__RI__', r[3]), *groessen[i % 2]) for i, r in enumerate(RUNDEN)]
        if '--nur' in sys.argv:                    # nur ein Teil, z. B. --nur Hügelbahn
            plan = [p for p in plan if p[0] == sys.argv[sys.argv.index('--nur') + 1]]

        def einer(p):                              # jeder Durchgang mit eigenem Ordner, drei gleichzeitig
            eigener = tempfile.mkdtemp(dir=ordner)
            d = lauf(eigener, seite(eigener, p[1]), p[3], '--dump-dom').stdout.decode('utf-8', 'replace')
            m = re.search(r'<pre id="aus">(.*?)</pre>', d, re.S)
            return html.unescape(m.group(1)) if m else 'FEHLER keine Ausgabe'
        with concurrent.futures.ThreadPoolExecutor(3) as gruppe:
            for p, text in zip(plan, gruppe.map(einer, plan)):
                alles &= 'FEHLER' not in text
                print('--- %s, %s ---\n%s' % (p[0], p[2], text), flush=True)
    if bilder:
        bilder.mkdir(parents=True, exist_ok=True)
        for name, groesse in groessen:
            for was in ['start', 'rennen', 'endspurt', 'ziel', 'ergebnis']:
                ziel = bilder / ('%s-%dx%d.png' % (was, *groesse))
                lauf(ordner, seite(ordner, FOTO.replace('__WAS__', was)), groesse, '--screenshot=' + str(ziel))
                print('Foto', ziel.name, ziel.exists(), flush=True)
print('GESAMT: OK' if alles else 'GESAMT: FEHLER')
sys.exit(0 if alles else 1)
