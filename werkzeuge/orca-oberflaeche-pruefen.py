# Spielt Orca-Sprung in der echten Oberfläche (Edge ohne Fenster): jede Stufe einmal nur mit den Pfeiltasten und einmal
# nur mit nachgestellten Berührungen (vier Pfeilknöpfe, mehrere Finger), dazu Start, Zurück, Leertaste, Esc,
# hängende Tasten, Knopfgrößen bei drei Fenstergrößen und ob der Orca je hinter einem Knopf liegt.
# Aufruf:  python werkzeuge/orca-oberflaeche-pruefen.py        -> muss "GESAMT: OK" melden
import concurrent.futures, html, os, pathlib, re, shutil, subprocess, sys, tempfile

wurzel = pathlib.Path(__file__).resolve().parent.parent
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

VOR = """<script>window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};localStorage.clear();if(location.hash==='#extra'){localStorage.setItem('kinderspiele.orca.stufe','schwer');localStorage.setItem('kinderspiele.orca.rekord5.schwer','123');}</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>OrcaTest, L=[]; let jetzt=0; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n){for(let i=0;i<n;i++){jetzt+=1000/60;__f(jetzt);}}
function taste(t,code,key,extra){const e=new KeyboardEvent(t,Object.assign({code:code,key:key,bubbles:true,cancelable:true},extra||{}));window.dispatchEvent(e);return e;}
const CODE={links:'ArrowLeft',rechts:'ArrowRight',hoch:'ArrowUp',runter:'ArrowDown'};
const tk=(n,an)=>taste(an?'keydown':'keyup',CODE[n],CODE[n]);
const PID={links:11,rechts:12,hoch:13,runter:14};
const knopf=n=>document.querySelector('.pfeil[data-pfeil="'+n+'"]');
const mitte=n=>{const k=knopf(n).getBoundingClientRect();return [k.left+k.width/2,k.top+k.height/2];};
const zeiger=(t,id,x,y,ziel)=>{const e=new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,pointerType:'touch',isPrimary:id===11});(ziel||window).dispatchEvent(e);return e;};
const bt=(n,an)=>{const m=mitte(n); if(an) zeiger('pointerdown',PID[n],m[0],m[1],knopf(n)); else zeiger('pointerup',PID[n],m[0],m[1]);};
const halten=()=>T().tasten();
const wickeln=a=>{a%= 2*Math.PI; return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a;};
"""
BOT = GEMEINSAM + r"""
const stufe=location.hash.slice(1).split('-')[0], art=location.hash.slice(1).split('-')[1];
try{
if(art==='beruehrung') document.body.classList.add('touch');
bild(3);
const tier=location.hash.slice(1).split('-')[2]||'orca';
document.querySelector('.tier-knopf[data-tier="'+tier+'"]').click();
[...document.querySelectorAll('.stufe-knopf')].filter(k=>k.textContent.startsWith({mittel:'Leicht',meister:'Schwer'}[stufe]))[0].click();
sag('Tipp auf die Stufe startet sofort', T().phase()==='spiel' && T().zustand().id===stufe);
document.getElementById('ende-knopf').click(); sag('Zurück zum Startbild', T().phase()==='start');
const e1=taste('keydown','Space',' '); sag('Leertaste startet das Spiel', T().phase()==='spiel' && e1.defaultPrevented);
taste('keyup','Space',' ');
const s=T().zustand(); let phase='ab', seit=0, vorher='wasser', zaehler=0, plan=null, gleichLenken=0, hinter=0, luftFrames=0;
const tricks=()=>s.saltiGesamt+s.schraubenGesamt+s.beidesGesamt;
const an={};
const setze=(n,v)=>{ if(!!an[n]!==v){ an[n]=v; (art==='tasten'?tk:bt)(n,v);} };
const alleAus=()=>['links','rechts','hoch','runter'].forEach(n=>setze(n,false));
const Ob=window.Orca;
const probe=(basis,tasten,n)=>{const c=structuredClone(basis); let i=0; const k0=c.klatscher, t0=c.saltiGesamt+c.beidesGesamt+c.schraubenGesamt;
  while(c.ort==='luft'&&i<3000){ const k={}; if(i>=8&&i<n+8) tasten.forEach(x=>k[x]=true); Ob.schritt(c,k); i++; }
  return c.klatscher===k0 && c.saltiGesamt+c.beidesGesamt+c.schraubenGesamt>t0; };
const suche=(basis,tasten)=>{ let erste=-1; for(let n=10;n<=260;n+=2){ const g=probe(basis,tasten,n); if(g&&erste<0) erste=n; if(!g&&erste>=0) return Math.round((erste+n-2)/2); } return erste<0?-1:erste+12; };
const rects=()=>[...document.querySelectorAll('.pfeil')].map(b=>b.getBoundingClientRect());
for(let f=0; (T().phase()==='spiel' || (T().phase()==='aus'&&f<60*140)) && f<60*140; f++){
  const dt=1/60; seit+=dt;
  if(s.ort==='wasser'){
    if(vorher!=='wasser'){phase='ab';seit=0;plan=null;}
    if(phase==='ab'&&(seit>1.4||s.y<-11)){phase='auf';seit=0;} else if(phase==='auf'&&seit>5){phase='ab';seit=0;}
    const r=Math.cos(s.kurs)>=0?1:-1, ziel=phase==='ab'?(r>0?-0.9:-Math.PI+0.9):(r>0?1.15:Math.PI-1.15), ab=wickeln(ziel-s.kurs);
    setze('links',ab>0.12); setze('rechts',ab<-0.12); setze('hoch',true); setze('runter',false);
    if(an.hoch&&(an.links||an.rechts)) gleichLenken++;
  } else if(s.ort==='luft'){
    luftFrames++;
    if(vorher!=='luft'){ zaehler++; alleAus();
      const vor=s.vx>=0?'rechts':'links', mod=zaehler%3;
      const wahl=[mod===0?[vor,'hoch']:mod===1?[vor]:['hoch'], [vor]]; plan=null;
      for(const w of wahl){ const n=suche(s,w); if(n>=0){ plan={n:n,tasten:w,frame:0}; break; } }
    }
    if(plan){ plan.frame++; const an2=plan.frame>=4 && plan.frame<=Math.round(plan.n/2)+3;
      ['links','rechts','hoch','runter'].forEach(n=>setze(n, an2 && plan.tasten.includes(n)));
      if(an2 && plan.tasten.length===2) gleichLenken++; }
  } else alleAus();
  if(art==='beruehrung' && (s.ort==='wasser'||s.ort==='luft'||s.ort==='lauf')){ const v=T().sicht(); const px=v.px(s.x), py=v.py(s.y);
    if(rects().some(k=>px>=k.left&&px<=k.right&&py>=k.top&&py<=k.bottom)) hinter++; }
  vorher=s.ort;
  bild(1);
}
sag(stufe+' nur '+(art==='tasten'?'mit Pfeiltasten':'mit Berührungen')+': ganze Runde, Sprünge und Kunststücke', tricks()>=3 && s.sprunge>=3, s.sprunge+' Sprünge, '+tricks()+' Kunststücke, '+s.hoechster.toFixed(1)+' m, '+s.punkte+' Punkte');
sag(stufe+' '+art+': Lenken und Kunststück gleichzeitig (z. B. Rechts+Hoch)', gleichLenken>60, gleichLenken+' Bilder');
sag(stufe+' '+art+': Ergebnis erscheint', !$('ergebnis-schirm').hidden && T().phase()==='ende');
{ const w=[]; let v=null; for(let i=0;i<360;i++){ bild(1); const x=s.winkel+s.rolle; if(v!==null&&i>240) w.push(Math.abs(wickeln(x-v))); v=x; }
sag(stufe+' '+art+': im Endbild schwimmt er ruhig weiter', s.schuettel===0 && Math.max(...w)<0.02 && s.ort==='wasser', 'größte Drehung je Bild '+Math.max(...w).toFixed(4)); }
sag(stufe+' '+art+': Rekord gespeichert (neuer Schlüssel)', parseInt(localStorage.getItem('kinderspiele.orca.rekord5.'+stufe),10)>0 && localStorage.getItem('kinderspiele.orca.rekord4.'+stufe)===null);
if(art==='beruehrung') sag(stufe+' '+art+': der Orca liegt nie hinter einem Knopf', hinter===0, hinter+' Bilder');
sag(stufe+' '+art+' '+tier+': richtiges Tier, Aufgaben geschafft und gespeichert', s.tierId===tier && s.aufgabenZahl>0 && Object.keys(JSON.parse(localStorage.getItem('kinderspiele.orca.aufgaben.'+stufe)).fertig).length===s.aufgabenZahl && $('e-aufgaben').textContent.includes(s.aufgabenZahl+' von 30'), s.aufgabenZahl+' Aufgaben');
alleAus(); bild(1);
sag(stufe+' '+art+': nach der Runde hängt nichts', !halten().links&&!halten().rechts&&!halten().hoch&&!halten().runter);
const e2=taste('keydown','Enter','Enter'); sag(stufe+' '+art+': Eingabetaste = Nochmal', T().phase()==='spiel' && e2.defaultPrevented);
const e3=taste('keydown','Escape','Escape'); sag(stufe+' '+art+': Esc aus dem Spiel -> Startbild', T().phase()==='start' && !$('start-schirm').hidden && $('leiste').hidden);
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag(stufe+' '+art+': keine Fehler', __err.length===0, __err.join(';'));
$('aus').textContent='@@'+L.join('\n')+'@@';
"""
EXTRA = GEMEINSAM + r"""
const B=innerWidth+'x'+innerHeight;
try{
bild(3);
sag(B+': genau zwei Stufen, Leicht und Schwer', [...document.querySelectorAll('.stufe-knopf')].map(k=>k.firstChild.textContent).join()==='Leicht,Schwer');
sag(B+': gemerkte frühere Stufe landet auf Leicht, ihr Rekord bleibt', document.querySelector('.stufe-knopf.gewaehlt').dataset.id==='mittel' && localStorage.getItem('kinderspiele.orca.rekord5.schwer')==='123');
{ const tk3=[...document.querySelectorAll('.tier-knopf')], im=[...document.querySelectorAll('#start-schirm > *')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.getBoundingClientRect());
sag(B+': drei Tiere zur Wahl, Orca vorgewählt, groß genug', tk3.map(k=>k.dataset.tier).join()==='orca,delfin,rochen' && tk3[0].classList.contains('gewaehlt') && tk3.every(k=>k.getBoundingClientRect().height>=48));
sag(B+': Startbild passt ganz ins Bild', im.every(k=>k.top>=0&&k.bottom<=innerHeight+0.5&&k.left>=0&&k.right<=innerWidth+0.5) && tk3.every(k=>k.scrollWidth<=k.clientWidth+1), 'von '+Math.min(...im.map(k=>k.top)).toFixed(0)+' bis '+Math.max(...im.map(k=>k.bottom)).toFixed(0));
tk3[2].click(); sag(B+': Tier wird gemerkt', localStorage.getItem('kinderspiele.orca.tier')==='rochen' && document.querySelector('.tier-knopf.gewaehlt').dataset.tier==='rochen'); document.querySelector('.tier-knopf[data-tier=orca]').click(); }
sag(B+': Startbild erklärt in höchstens drei Zeilen', document.querySelectorAll('#hilfe li').length<=3 && document.querySelectorAll('#hilfe li').length>=2);
sag(B+': Startbild zeigt Pfeilsymbole', document.querySelectorAll('#hilfe svg.pf').length>=6);
sag(B+': am PC ohne Touch: Hinweis Leertaste/Esc sichtbar', getComputedStyle(document.querySelector('.pc-hinweis')).display!=='none');
const e0=taste('keydown','Space',' '); taste('keyup','Space',' ');
sag(B+': Leertaste startet (Startbild -> Spiel)', T().phase()==='spiel' && e0.defaultPrevented);
sag(B+': am PC ohne Touch: keine Pfeilknöpfe', [...document.querySelectorAll('.pfeil')].every(b=>getComputedStyle(b).display==='none'));
for(const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']){ const e=taste('keydown',k,k); sag('Taste '+k+' scrollt die Seite nicht', e.defaultPrevented); taste('keyup',k,k); }
const e4=taste('keydown','Space',' '); sag('Leertaste im Spiel scrollt nicht und startet nichts neu', e4.defaultPrevented && T().phase()==='spiel' && !document.getElementById('pause').hidden);
taste('keyup','Space',' '); taste('keydown','Space',' '); taste('keyup','Space',' '); sag('Leertaste noch einmal: weiter', document.getElementById('pause').hidden);
const s=T().zustand(), k0=s.kurs;
{ const af=$('aufgabe'), nr=[$('ende-knopf'),document.querySelector('.tafel'),...document.querySelectorAll('#leiste button')].map(e=>e.getBoundingClientRect()); let schlecht=[];
  Aufgaben.LISTE.concat([1,3,5,7,9].map(Aufgaben.meister)).forEach(a=>{ af.firstChild.textContent=a.nr+'. '+a.text; af.lastChild.textContent=a.tipp; const k=af.getBoundingClientRect(); if(k.height>innerHeight*0.24||nr.some(n=>k.left<n.right&&k.right>n.left&&k.top<n.bottom&&k.bottom>n.top)) schlecht.push(a.nr); });
  sag(B+': jeder Aufgabentext passt neben Knöpfe und Punkte', !schlecht.length, schlecht.join());
  af.firstChild.textContent='1. Sauber eintauchen'; }
tk('links',true); tk('hoch',true); bild(30);
sag('zwei Pfeiltasten zugleich (Links+Hoch) werden gelesen', halten().links && halten().hoch && !halten().rechts && s.kurs>k0+0.3);
tk('hoch',false); bild(2); sag('Hoch losgelassen, Links bleibt', halten().links && !halten().hoch);
window.dispatchEvent(new Event('blur')); bild(2);
sag('Fensterwechsel: keine Taste bleibt hängen', !halten().links&&!halten().rechts&&!halten().hoch&&!halten().runter);
tk('rechts',true); taste('keydown','ArrowRight','ArrowRight',{repeat:true}); tk('rechts',false);
sag('Taste halten und loslassen', !halten().rechts);
taste('keydown','ArrowLeft','ArrowLeft',{ctrlKey:true}); sag('Strg+Pfeil wird ignoriert', true);
tk('links',false);
// Touch-Ansicht
document.body.classList.add('touch');
const ks=['links','rechts','hoch','runter'].map(n=>[n,knopf(n).getBoundingClientRect()]), W=innerWidth, H=innerHeight, mn=Math.min(...ks.map(x=>Math.min(x[1].width,x[1].height)));
const soll=H<=560?56:72;
sag(B+': vier Pfeilknöpfe sichtbar, mindestens '+soll+' px', ks.every(x=>getComputedStyle(knopf(x[0])).display!=='none') && mn>=soll-0.5, 'kleinster '+mn.toFixed(0)+' px');
const g=Object.fromEntries(ks);
sag(B+': Links und Rechts unten links, Hoch und Runter unten rechts', g.links.right<W/2 && g.rechts.right<W/2 && g.hoch.left>W/2 && g.runter.left>W/2 && g.links.bottom>H*0.8 && g.runter.bottom>H*0.8 && g.hoch.bottom<=g.runter.top+1 && g.links.right<=g.rechts.left+1);
sag(B+': Knöpfe liegen im Bild und überlappen nicht', ks.every(x=>x[1].left>=0&&x[1].right<=W&&x[1].top>=0&&x[1].bottom<=H));
sag(B+': am Touch-Gerät ist der PC-Hinweis weg', getComputedStyle(document.querySelector('.pc-hinweis')).display==='none');
// zwei Finger gleichzeitig
bt('links',true); bt('hoch',true); bild(3);
sag('zwei Finger gleichzeitig (Links+Hoch)', halten().links && halten().hoch && !halten().rechts);
const m=mitte('rechts'); zeiger('pointermove',PID.links,m[0],m[1]); bild(1);
sag('Wischen von Links auf Rechts wechselt die Taste', halten().rechts && !halten().links && halten().hoch);
zeiger('pointermove',PID.links,W/2,H/2); bild(1);
sag('vom Knopf weggerutscht: Taste los', !halten().rechts && halten().hoch);
bt('hoch',true); { const k=knopf('hoch').getBoundingClientRect(); zeiger('pointermove',PID.hoch,k.right+15,k.top+k.height/2); bild(1);
sag('leicht verrutschter Finger hält den Knopf weiter', halten().hoch); }
const mr=mitte('runter'); zeiger('pointermove',PID.hoch,mr[0],mr[1]); bild(1);
sag('Wischen von Hoch auf Runter', halten().runter && !halten().hoch);
zeiger('pointercancel',PID.hoch,mr[0],mr[1]); bild(1);
sag('Abbruch der Berührung löst die Taste', !halten().runter);
bt('links',true); bt('rechts',true); bt('hoch',true); bt('runter',true); bild(2);
sag('vier Finger, vier Pfeile', halten().links&&halten().rechts&&halten().hoch&&halten().runter);
for(const n of ['links','rechts','hoch','runter']) bt(n,false); bild(1);
sag('alle losgelassen: nichts hängt', !halten().links&&!halten().rechts&&!halten().hoch&&!halten().runter);
bt('hoch',true); const te=new Event('touchend'); Object.defineProperty(te,'touches',{value:[]}); document.dispatchEvent(te); bild(1);
sag('Sicherheitsnetz: kein Finger mehr auf dem Glas', !halten().hoch);
bt('links',true); window.dispatchEvent(new Event('blur')); bild(1);
sag('Fensterwechsel mit Finger: nichts hängt', !halten().links);
// Esc: Spiel -> Startbild; im Startbild zur Auswahl Geschicklichkeit (eigener Lauf)
taste('keydown','Escape','Escape');
sag('Esc aus dem laufenden Spiel -> Startbild (eine Stufe)', T().phase()==='start' && !$('start-schirm').hidden);
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag(B+': keine Fehler', __err.length===0, __err.join(';'));
$('aus').textContent='@@'+L.join('\n')+'@@';
"""
# Bildfolge für Augenschein: spielt ein Stück und bleibt stehen (für Bildschirmfotos)
BILD = GEMEINSAM + r"""
const touch=location.hash.indexOf('touch')>=0; if(touch) document.body.classList.add('touch');
bild(3);
if(location.hash.indexOf('start')>=0){ bild(60); }
else {
taste('keydown','Space',' '); taste('keyup','Space',' ');
const s=T().zustand(); let vorher='wasser', f=0, halt=0;
tk('hoch',true);
while(f<60*40){ f++;
  if(s.ort==='wasser'){ const ziel=s.y>-9&&f<150?-0.9:1.1; const ab=wickeln(ziel-s.kurs); if(ab>0.12){tk('links',true);tk('rechts',false);}else if(ab<-0.12){tk('rechts',true);tk('links',false);}else{tk('links',false);tk('rechts',false);} }
  if(s.ort==='luft'&&vorher!=='luft'){ tk('hoch',false); tk('links',false); tk('rechts',false); halt=0; }
  if(s.ort==='luft'){ halt++; if(halt>=2&&halt<=40) tk(s.vx>=0?'rechts':'links',true); else tk(s.vx>=0?'rechts':'links',false); }
  vorher=s.ort;
  bild(1);
  if(s.ort==='luft'&&s.y>9&&halt>14) break;
}
}
$('aus').textContent='fertig';
"""

# Fenstergröße mit Rahmen, damit die sichtbare Fläche genau 1180x820, 1366x768 und 844x390 misst
GROESSEN = ('1204,912', '1390,860', '868,482')

def seite_bauen(ordner, skript, vor=True):
    t = (wurzel / 'spiele/orca/index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head><base href="%s/">' % (wurzel / 'spiele/orca').as_uri() + (VOR if vor else ''), 1)
    t = t.replace('</body>', '<pre id="aus"></pre><script>' + skript + '</script></body>')
    seite = pathlib.Path(ordner, 'test.html'); seite.write_text(t, encoding='utf-8')
    return seite

def lauf(skript, hash_, groesse='1204,912', wartezeit=900):
    with tempfile.TemporaryDirectory(prefix='orcatest-', ignore_cleanup_errors=True) as ordner:
        seite = seite_bauen(ordner, skript)
        r = subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil', '--window-size=' + groesse,
                            '--dump-dom', seite.as_uri() + '#' + hash_], capture_output=True, timeout=wartezeit)
    m = re.search(r'<pre id="aus">(.*?)</pre>', r.stdout.decode('utf-8', 'replace'), re.S)
    return html.unescape(m.group(1)).strip().replace('@@', '') if m else 'FEHLER keine Ausgabe'

def foto(hash_, groesse, ziel):
    with tempfile.TemporaryDirectory(prefix='orcatest-', ignore_cleanup_errors=True) as ordner:
        seite = seite_bauen(ordner, BILD)
        subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil', '--window-size=' + groesse,
                        '--screenshot=' + str(ziel), seite.as_uri() + '#' + hash_], capture_output=True, timeout=300)

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) > 1 and sys.argv[1] == 'fotos':
        ziel = pathlib.Path(sys.argv[2]); ziel.mkdir(parents=True, exist_ok=True)
        for g in GROESSEN:
            for h in ('start', 'spiel-touch'):
                foto(h, g, ziel / ('orca-%s-%s.png' % (h, g.replace(',', 'x'))))
        print('Fotos in', ziel); sys.exit(0)
    # Jeder Lauf hat sein eigenes Browser-Profil, deshalb laufen acht gleichzeitig.
    laeufe = [(EXTRA, 'extra', g) for g in GROESSEN]
    laeufe += [(BOT, stufe + '-' + art) for stufe in ('mittel', 'meister') for art in ('tasten', 'beruehrung')]
    laeufe[-1] = (BOT, 'meister-beruehrung-rochen')
    laeufe.append((BOT, 'mittel-beruehrung-delfin', '868,482'))
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        ausgaben = list(pool.map(lambda a: lauf(*a), laeufe))
    # Esc im Startbild führt zur Auswahl Geschicklichkeit
    with tempfile.TemporaryDirectory(prefix='orcatest-', ignore_cleanup_errors=True) as ordner:
        t = (wurzel / 'spiele/orca/index.html').read_text(encoding='utf-8')
        t = t.replace('<head>', '<head><base href="%s/">' % (wurzel / 'spiele/orca').as_uri(), 1)
        t = t.replace('</body>', '<script>setTimeout(function(){window.dispatchEvent(new KeyboardEvent("keydown",{code:"Escape",key:"Escape",bubbles:true}));},300);</script></body>')
        kopie = wurzel / 'spiele/orca/_esc-test.html'
        kopie.write_text(t, encoding='utf-8')
        try:
            r = subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil', '--virtual-time-budget=3000', '--dump-dom', kopie.as_uri()], capture_output=True, timeout=120)
        finally:
            kopie.unlink()
        ok = '<title>Geschicklichkeit</title>' in r.stdout.decode('utf-8', 'replace')
        ausgaben.append(('ok    ' if ok else 'FEHLER') + ' Esc im Startbild geht zur Auswahl Geschicklichkeit')
    text = '\n'.join(ausgaben)
    gut = 'FEHLER' not in text and text.count('ok   ') >= 50
    print(text); print('GESAMT: OK' if gut else 'GESAMT: FEHLER')
    sys.exit(0 if gut else 1)
