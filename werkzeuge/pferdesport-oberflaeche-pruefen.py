# Spielt das Springreiten in der echten Oberfläche (Chrome oder Edge ohne Fenster): Auswahl, Zügel, Tasten, Pause,
# Zurück, Ergebnis, Rekord, Knopfgrößen und Überlappungen bei mehreren Fenstergrößen.
# Aufruf:  python werkzeuge/pferdesport-oberflaeche-pruefen.py     -> muss "GESAMT: OK" melden
import html, os, pathlib, re, shutil, subprocess, sys, tempfile
sys.stdout.reconfigure(encoding='utf-8')

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = (wurzel / 'spiele/pferdesport').resolve()
# Chrome zuerst: Edge ohne Fenster gibt auf manchen Rechnern nichts zurück.
browser = next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
                            r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
                if os.path.exists(p)), None) or shutil.which('chrome') or shutil.which('msedge')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

# Eigene Uhr: die Bilder werden von Hand weitergeschaltet, damit alles sofort und immer gleich abläuft.
VOR = """<script>window.__f=null;window.__t=0;window.requestAnimationFrame=f=>{window.__f=f};performance.now=()=>window.__t;
window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};try{localStorage.clear()}catch(e){}</script>"""
PROBE = r"""
const $=i=>document.getElementById(i), T=PferdTest, L=[]; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,fps){for(let i=0;i<n;i++){__t+=1000/(fps||60);__f(__t);}}
const zeiger=(typ,id,ziel)=>(ziel||window).dispatchEvent(new PointerEvent(typ,{pointerId:id,bubbles:true,cancelable:true,button:0,pointerType:'touch'}));
const taste=(typ,code)=>{const e=new KeyboardEvent(typ,{code:code,key:code==='Space'?' ':code,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const tipp=c=>{taste('keydown',c);taste('keyup',c);};
const Z=()=>T.zustand(), S='kinderspiele.pferdesport.';
const ort=id=>{if(Sport.art()!=='springen')Sport.waehlen('springen');if(Sport.seite()!=='ort')Sport.zeigen('ort');$('orte').querySelector('[data-id='+(id||T.wahl().ort)+']').click();};
const start=async(k,wo)=>{if(k)$(k).click();else ort(wo);for(let i=0;i<1500&&T.phase()!=='spiel';i++)await new Promise(r=>setTimeout(r,20));__t+=1;};
const figur=(art,id)=>document.querySelector('.figur[data-art="'+art+'"][data-id="'+id+'"]'), stufe=id=>$('stufen').querySelector('[data-id='+id+']');
// Prüfreiter: folgt der Wegmarkierung und drückt die echten Knöpfe
const FINGER=['links-knopf','rechts-knopf','gas-knopf','brems-knopf','sprung-knopf'], gedrueckt={}; const halte=(id,an)=>{if(!!gedrueckt[id]===!!an)return;gedrueckt[id]=an;zeiger(an?'pointerdown':'pointerup',20+FINGER.indexOf(id),an?$(id):null);};      // je Knopf ein eigener Finger
let halt=0; const frei_=()=>FINGER.forEach(i=>halte(i,false));
function reiten(ohneSprung){const st=Z(),R=Ritt;if(!st||st.aus||T.phase()!=='spiel'){frei_();return;}const P=st.weg.P,v=st.v,p=P[Math.min(P.length-1,st.wegI+Math.round((2.2+v*.55)*2))],w=R.kurz(Math.atan2(p[0]-st.x,p[1]-st.y)-st.a),n=R.naechstes(st),soll=Math.abs(w)>.9?3.5:Math.abs(w)>.4?5:5.8;
 halte('links-knopf',w<-.05);halte('rechts-knopf',w>.05);halte('gas-knopf',v<soll-.1);halte('brems-knopf',v>soll+.4);
 if(halt>0&&--halt===0)halte('sprung-knopf',false);
 if(!ohneSprung&&!halt&&n&&n.o===R.zielVon(st)&&!st.luft&&st.scheu<=0&&n.rest<=.03*v&&v>3.7){halt=n.o.hoch?24:3;halte('sprung-knopf',true);}}
function ritt(){const alt=RittBild.zeichne;RittBild.zeichne=()=>{};let i=0;for(;i<15000&&T.phase()!=='ende';i++){reiten();bild(1);}RittBild.zeichne=alt;frei_();return i;}
(async()=>{try{
bild(3);
const drin=e=>{const k=e.getBoundingClientRect();return k.left>=-0.5&&k.top>=-0.5&&k.right<=innerWidth+0.5&&k.bottom<=innerHeight+0.5&&k.width>0;};
const frei=(a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top+1||y.bottom<=x.top+1;};
const name=e=>e.id||e.textContent, paare=(l,aus)=>{const s=[];l.forEach((a,i)=>l.slice(i+1).forEach(b=>{if(!frei(a,b)&&!(aus||[]).includes(name(a)+'/'+name(b)))s.push(name(a)+'/'+name(b));}));return s;};
const eng=l=>l.filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||b.getBoundingClientRect().height<43.5).map(name).join(',');
const sichtbarOk=(was,l)=>{sag(was+' passt ins Fenster '+innerWidth+'x'+innerHeight+', nichts überlappt',l.every(drin)&&!paare(l).length,l.filter(e=>!drin(e)).map(name).join(',')+' '+paare(l).join(' '));const k=eng(l.filter(e=>e.tagName==='BUTTON'));sag(was+': Text passt in die Knöpfe, alles mindestens 44 px hoch',!k,k);};
sag('Zuerst nur die Sportarten', !$('haupt').hidden&&$('ort-schirm').hidden&&[...document.querySelectorAll('.sportkarte')].map(b=>b.textContent.trim()).join()==='Springreiten,Galopprennen,Hindernisrennen,Fantasiepferde');
sichtbarOk('Sportarten',[$('menue-knopf'),$('haupt').querySelector('h1'),...document.querySelectorAll('.sportkarte'),$('haupt').querySelector('.version')]);
$('sport-galopp').click(); sag('Galopprennen zeigt seine Orte', $('ort-titel').textContent==='Galopprennen'&&$('orte').children.length===10); $('ort-zurueck').click();
sag('Zurück von den Orten führt zu den Sportarten', !$('haupt').hidden&&$('ort-schirm').hidden);
$('sport-springen').click();
sichtbarOk('Orte',[$('ort-zurueck'),$('ort-titel'),$('aussehen-knopf'),...$('stufen').children,...$('orte').children,$('tipp')]);
sag('Erklärung steht vor dem ersten Ritt da, voreingestellt ist Leicht, sieben Orte', !$('tipp').hidden&&!$('tipp-text').hidden&&$('rekord').textContent==='noch kein Rekord'&&stufe('leicht').classList.contains('gewaehlt')&&$('orte').children.length===7&&T.phase()==='start');
$('aussehen-knopf').click();
sag('"Pferd und Farbe" öffnet die Auswahl', $('ort-schirm').hidden&&!$('start-schirm').hidden&&$('renn-start').hidden);
const startTeile=[...document.querySelectorAll('.figur'),$('wahl-zurueck'),$('start-schirm').querySelector('h1')];
sag('Auswahl passt ins Fenster, nichts überlappt', startTeile.every(drin)&&!paare(startTeile).length, startTeile.filter(e=>!drin(e)).map(name).join(',')+' '+paare(startTeile).join(' '));
sag('Auswahlflächen groß genug', document.querySelectorAll('.figur').length===6&&[...document.querySelectorAll('.figur')].every(b=>{const k=b.getBoundingClientRect();return k.width>=64&&k.height>=60;}));
const wisch=ziel=>{const e=new Event('touchmove',{bubbles:true,cancelable:true});e.touches=[{}];ziel.dispatchEvent(e);return !e.defaultPrevented;};
const fest=!wisch($('wahl-pferd')), hoch=document.createElement('div');hoch.style.cssText='min-height:2000px;grid-column:1';$('start-schirm').appendChild(hoch);
sag('Menü wischbar nur, wenn es nicht passt; die Spielfläche nie', fest&&wisch($('wahl-pferd'))&&!wisch($('buehne')));hoch.remove();
figur('pferd','rappe').click(); figur('reiterin','blau').click(); $('wahl-zurueck').click();
sag('Zurück aus der Auswahl führt zu den Orten', !$('ort-schirm').hidden&&$('start-schirm').hidden&&$('haupt-springen').src.includes('rappe-blau'));
await start(null,'strand'); bild(5);
sag('Tipp auf den Ort startet sofort, die Wahl wird gemerkt', localStorage.getItem(S+'pferd')==='rappe'&&localStorage.getItem(S+'reiterin')==='blau'&&localStorage.getItem(S+'ort')==='strand'&&T.wahl().ort==='strand');
sag('Start', T.phase()==='spiel'&&!$('zuegel').hidden&&!$('leiste').hidden, T.phase()+' '+$('lade-text').textContent);
sag('gezeichnet ohne Fehler, nur der gewählte Ort ist geladen', RittBild.fehler()===0&&RittBild.geladen().includes('fern_strand')&&!RittBild.geladen().includes('fern_turnier'), 'WebGL '+RittBild.fehler());
{ const g=$('buehne').getContext('webgl'),p=new Uint8Array(4*400),farben=new Set(); bild(1); for(let y=1;y<10;y++){g.readPixels(Math.floor($('buehne').width/2)-200,Math.floor($('buehne').height*y/10),400,1,g.RGBA,g.UNSIGNED_BYTE,p);for(let i=0;i<1600;i+=40)farben.add((p[i]>>3)+','+(p[i+1]>>3)+','+(p[i+2]>>3));} sag('das Bild ist nicht leer', farben.size>40, farben.size+' Farbtöne'); }
const zuegel=[$('links-knopf'),$('rechts-knopf'),$('gas-knopf'),$('brems-knopf'),$('sprung-knopf'),$('ansicht-knopf'),$('plan'),$('pause-knopf'),...$('leiste').children];
sag('Knöpfe, Plan und Leiste passen und überlappen nicht', zuegel.every(drin)&&!paare(zuegel).length, zuegel.filter(e=>!drin(e)).map(name).join(',')+' '+paare(zuegel).join(' '));
sag('Knöpfe sind groß genug', zuegel.slice(0,5).every(b=>{const k=b.getBoundingClientRect();return k.width>=80&&k.height>=56;}));
// Zwei Finger, Tempo, Lenken
bild(60); sag('ohne Knopf steht das Pferd, die Zeit läuft noch nicht', Z().v===0&&!Z().los);
zeiger('pointerdown',7,$('gas-knopf')); bild(100); const a0=Z().a; zeiger('pointerdown',8,$('links-knopf')); bild(40);
sag('Schneller und Lenken gleichzeitig', Z().v>3&&Z().a<a0-0.2&&$('gas-knopf').classList.contains('gedrueckt'), Z().v.toFixed(1)+' m/s');
zeiger('pointerup',8); sag('Lenken loslassen lässt "Schneller" gedrückt', Z().ein.li===0&&Z().ein.gas===1);
const v1=Z().v; zeiger('pointerup',7); bild(60); sag('Loslassen: das Pferd wird langsamer', Z().v<v1-0.5&&!$('gas-knopf').classList.contains('gedrueckt'));
zeiger('pointerdown',7,$('gas-knopf')); window.dispatchEvent(new Event('blur')); bild(2);
sag('Fensterwechsel: nichts bleibt gedrückt', !$('gas-knopf').classList.contains('gedrueckt')&&!Z().ein.gas);
// Tasten
$('ende-knopf').click(); await start(); bild(5);
taste('keydown','ArrowUp'); bild(130); const v2=Z().v; taste('keyup','ArrowUp'); sag('Pfeil hoch = schneller', v2>4&&!Z().ein.gas, v2.toFixed(1)+' m/s');
const a1=Z().a; taste('keydown','ArrowRight'); bild(20); taste('keyup','ArrowRight'); sag('Pfeil rechts lenkt', Z().a>a1+0.1);
{ const e=taste('keydown','Enter'); bild(2); sag('Enter springt', !!Z().luft&&e.defaultPrevented); taste('keyup','Enter'); }
bild(40); { taste('keydown','ArrowDown'); bild(30); const v=Z().v; taste('keyup','ArrowDown'); sag('Pfeil runter bremst', v<v2-1.5, v.toFixed(1)+' m/s'); }
taste('keydown','ArrowUp'); bild(60); taste('keyup','ArrowUp');
{ tipp('Space'); const x=Z().x,y=Z().y,z=Z().t; bild(60); sag('Leertaste = Pause: Ritt und Zeit stehen, kein Sprung', !$('pause').hidden&&Z().x===x&&Z().y===y&&Z().t===z&&!Z().luft);
  taste('keydown','ArrowUp'); bild(2); taste('keyup','ArrowUp'); sag('in der Pause wirkt keine Taste', !Z().ein.gas&&Z().t===z);
  tipp('Space'); bild(30); sag('noch einmal: weiter ohne Sprung in der Zeit', $('pause').hidden&&Z().t-z>0.4&&Z().t-z<0.6, (Z().t-z).toFixed(2)+' s'); }
$('ende-knopf').click(); sag('Zurück im Ritt führt zu den Orten, ein Abbruch zählt nicht', T.phase()==='start'&&!$('ort-schirm').hidden&&$('zuegel').hidden&&$('rekord').textContent==='noch kein Rekord');
localStorage.setItem(S+'rekord3.springen.leicht','{"fehler":0,"zeit":1}'); await start(); $('ende-knopf').click();
sag('Rekord aus dem alten Springreiten zählt nicht', $('rekord').textContent==='noch kein Rekord'&&!$('tipp-text').hidden);
// Ganzer Ritt mit den Knöpfen
await start(); const n1=ritt();
sag('ganzer Ritt nur mit den Knöpfen: Ergebnis, 0 Fehler', T.phase()==='ende'&&!$('ergebnis-schirm').hidden&&$('e-fehler').textContent==='0', $('e-zeit').textContent+', '+$('e-fehler').textContent+' Fehler, '+$('e-perfekt').textContent+' perfekt '+$('e-woher').textContent);
sag('Ergebnis passt ins Fenster', drin(document.querySelector('.karte'))&&drin($('nochmal-knopf'))&&drin($('zurueck-knopf'))&&$('zuegel').hidden);
sag('Rekord unter neuem Schlüssel, je Stufe', (r=>r&&r.fehler===0)(JSON.parse(localStorage.getItem(S+'rekord4.springen.leicht')))&&!localStorage.getItem(S+'rekord4.springen.schwer'));
tipp('Space'); for(let i=0;i<1500&&T.phase()!=='spiel';i++)await new Promise(r=>setTimeout(r,20)); sag('Leertaste im Ergebnis startet neu', T.phase()==='spiel'&&Z().nr===0);
{ RittBild.zeichne_=RittBild.zeichne;RittBild.zeichne=()=>{};let text='';for(let i=0;i<1500&&Z().scheuen<1;i++){reiten(true);bild(1);}text=$('meldung').textContent;frei_();RittBild.zeichne=RittBild.zeichne_; sag('ohne Sprung scheut das Pferd, das zählt', Z().scheuen===1&&Z().nr===0&&/scheut/.test(text)&&$('fehler').textContent==='4', text); }
$('ende-knopf').click();
sag('Ortswahl zeigt den Rekord, die Erklärung ist weg', $('rekord').textContent.startsWith('Rekord: 0')&&$('tipp-text').hidden);
stufe('schwer').click(); sag('Stufe wählen: eigener Rekord, gemerkt', $('rekord').textContent==='noch kein Rekord'&&localStorage.getItem(S+'springen.stufe')==='schwer');
figur('pferd','schimmel').click(); await start(null,'winter'); bild(3);
sag('anderer Ort: der alte ist freigegeben, die Stufe gilt', Z().stufe==='schwer'&&RittBild.geladen().includes('tanne')&&!RittBild.geladen().includes('fern_strand')&&RittBild.fehler()===0);
{ const z0=Z().t,k=S+'springen.ansicht'; sag('Beginnt mit der Ansicht von hinten', RittBild.ansicht()==='hinten'&&$('ansicht-knopf').textContent==='Reitersicht'); zeiger('pointerdown',30,$('ansicht-knopf')); zeiger('pointerup',30); bild(3); sag('Reitersicht: umgeschaltet, gemerkt, Ritt läuft weiter', RittBild.ansicht()==='sattel'&&localStorage.getItem(k)==='sattel'&&Z().t>z0&&RittBild.fehler()===0&&$('ansicht-knopf').textContent==='Von hinten'); taste('keydown','KeyA'); taste('keyup','KeyA'); bild(2); sag('Taste A schaltet zurück zur Ansicht von hinten', RittBild.ansicht()==='hinten'&&localStorage.getItem(k)==='hinten'&&RittBild.fehler()===0); }
for(const o of ['rom','palmen','berg','halle']){$('ende-knopf').click();await start(null,o);bild(3);sag('Ort '+o+' lädt und zeichnet ohne Fehler',T.wahl().ort===o&&T.phase()==='spiel'&&RittBild.fehler()===0&&RittBild.geladen().filter(k=>k.startsWith('fern_')).length===1,RittBild.geladen().length+' Bilder');}
$('ende-knopf').click(); Sport.waehlen('galopp'); sag('Galopprennen gibt die Bilder frei', !RittBild.geladen().includes('sicht')&&RittBild.fehler()===0);
Sport.waehlen('springen'); await start(); bild(3); sag('und zurück geht es wieder', T.phase()==='spiel'&&RittBild.geladen().includes('sicht')&&RittBild.fehler()===0); $('ende-knopf').click();
sag('Das Wort iPad kommt nicht vor', !/ipad/i.test([...document.querySelectorAll('.schirm,#quer-hinweis')].map(e=>e.textContent).join(' ')));
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
document.title='x'; const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""

def seite(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head>\n<base href="%s/">' % spiel.as_uri()).replace('<script src="daten.js', VOR + '\n<script src="daten.js')
    t = t.replace('</body>', '<script>window.addEventListener("load",function(){%s});</script>\n</body>' % skript)
    p = pathlib.Path(ordner, 'test.html'); p.write_text(t, encoding='utf-8'); return p.as_uri()

def lauf(ordner, adresse, groesse, *extra):
    return subprocess.run([browser, '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=600000',
                           '--user-data-dir=' + str(pathlib.Path(ordner, 'profil')), '--window-size=%d,%d' % groesse, *extra, adresse],
                          capture_output=True, timeout=180)

alles = True
with tempfile.TemporaryDirectory(prefix='pferdtest-', ignore_cleanup_errors=True) as ordner:
    # Das Fenster ohne Oberfläche ist innen etwas kleiner als angegeben; gemeldet wird die innere Größe.
    for name, groesse in [('Tablet quer', (1180, 820)), ('Handy quer', (844, 390)), ('kleines Handy quer', (667, 375)), ('PC', (1920, 1000))]:
        d = lauf(ordner, seite(ordner, PROBE), groesse, '--dump-dom').stdout.decode('utf-8', 'replace')
        m = re.search(r'<pre id="aus">(.*?)</pre>', d, re.S)
        text = html.unescape(m.group(1)) if m else 'FEHLER keine Ausgabe'
        alles &= 'FEHLER' not in text
        print('--- %s ---\n%s' % (name, text), flush=True)
print('GESAMT: OK' if alles else 'GESAMT: FEHLER')
sys.exit(0 if alles else 1)
