# Prüft die Dächerkatze in der echten Oberfläche (Edge ohne Fenster): Startbild, Zurück, Tasten, nachgestellte Berührungen,
# Anzeige, Leben, Erzählkarten, Turmtür, Ergebnis mit Sternen und Bestzeit, Speichern (auch wenn es nicht geht), Kachel auf der Startseite.
# Ob die Strecke zu schaffen ist, prüft werkzeuge/daecherkatze-pruefen.js.
# Aufruf:  python werkzeuge/daecherkatze-oberflaeche-pruefen.py               -> muss "GESAMT: OK" melden
# Ganzer Durchlauf beider Welten und Bildschirmfotos: werkzeuge/daecherkatze-durchlauf-pruefen.js
import html, os, pathlib, re, shutil, subprocess, sys, tempfile

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/daecherkatze'
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

VOR = """<script>window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};
try{localStorage.clear()}catch(e){}
if(location.hash==='#ohnespeicher'){Object.defineProperty(window,'localStorage',{get(){throw new Error('gesperrt')}});}</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>KatzeTest, L=[]; let jetzt=0; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+innerWidth+'x'+innerHeight+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,hz){for(let i=0;i<n;i++){jetzt+=1000/(hz||60);__f(jetzt);}}
const taste=(t,code)=>{const e=new KeyboardEvent(t,{code:code,key:code,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const mitte=id=>{const k=$(id).getBoundingClientRect();return [k.left+k.width/2,k.top+k.height/2];};
const zeiger=(t,nr,x,y,ziel)=>{const e=new PointerEvent(t,{pointerId:nr,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,pointerType:'touch'});(ziel||window).dispatchEvent(e);return e;};
const laufen=(t,id)=>{const m=mitte(id);zeiger(t,11,m[0],m[1],$('lauf-feld'));};
const sprung=t=>{const m=mitte('k-sprung');zeiger(t,12,m[0],m[1],t==='pointerdown'?$('k-sprung'):window);};
const sichtbar=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5;};
"""
SKRIPT = GEMEINSAM + r"""
const ALLE=Promise.all(Object.values(STRECKEN).map(s=>KatzeBilder.lade(s)));   // vor "load" angefordert: die Seite wartet darauf
addEventListener('load',async()=>{ await ALLE;
try{
const ohne=location.hash==='#ohnespeicher';
bild(3);
// Karten weiterblättern, bis keine mehr kommt
const karten=()=>{ let n=0; while(T().phase()==='karte'&&n<6){ bild(30); $('karte-weiter').click(); bild(2); n++; } return n; };
const waehle=(w,st)=>{ $('stufe-'+st).click(); $('k-'+w).click(); };
const starte=(w,st)=>{ waehle(w,st); bild(2); return karten(); };
const ganz=()=>['karte-weiter','karte-ueber','ende-knopf','karte-text'].every(i=>sichtbar($(i)));
// ---------- Geschichte ----------
waehle('strecke1','mittel'); bild(2);
sag('erster Start: Karte 1, alles ganz sichtbar', T().phase()==='karte'&&T().karte()===0&&ganz()&&/Licht ist aus/.test($('karte-text').textContent));
$('karte-weiter').click(); bild(2); sag('sofortiges Tippen überblättert noch nicht', T().karte()===0);
bild(30); $('karte').click(); bild(2); sag('Tippen auf die Karte geht weiter', T().karte()===1&&ganz());
$('ende-knopf').click(); bild(2); sag('Zurück von der Karte: Startbild', T().phase()==='start'&&$('karte').hidden);
waehle('strecke1','mittel'); bild(30); sag('abgebrochene Geschichte kommt wieder', T().phase()==='karte'&&T().karte()===0);
$('karte-ueber').click(); bild(2); sag('Überspringen startet das Spiel', T().phase()==='spiel'); $('ende-knopf').click();
waehle('strecke1','mittel'); bild(2); sag('zweiter Start ohne Karten', T().phase()==='spiel'); $('ende-knopf').click();
$('geschichte-knopf').click(); bild(2); sag('Knopf Geschichte zeigt Karte 1', T().phase()==='karte'&&T().karte()===0&&sichtbar($('karte-ueber')));
const gezeigt=karten(); sag('Geschichte: drei Karten, dann Startbild', gezeigt===3&&T().phase()==='start', gezeigt);
waehle('strecke2','mittel'); bild(2); sag('Hafen direkt: vorher Karte 4', T().phase()==='karte'&&/Hinter der Tür/.test($('karte-text').textContent)&&ganz());
taste('keydown','Escape'); sag('Escape von der Karte: Startbild', T().phase()==='start');
sag('Startbild: Erklärung nur vor dem ersten Ziel', !$('erklaerung').hidden&&sichtbar($('erklaerung')));
const knoepfe=['menue-knopf','geschichte-knopf','k-strecke1','k-strecke2','k-strecke3','k-strecke4','stufe-mittel','stufe-schwer','stufe-meister'];
sag('Startbild: vier Welten, drei Stufen und Zurück ganz sichtbar, ohne Scrollen, große Flächen', knoepfe.every(i=>sichtbar($(i))&&$(i).getBoundingClientRect().height>=50)&&$('start-schirm').scrollHeight<=innerHeight+1&&sichtbar(document.querySelector('#start-schirm h1')));
sag('Stufen heißen Leicht, Mittel, Schwer', $('stufen').innerText.split(/\s+/).join()==='Leicht,Mittel,Schwer');
sag('Musik-Knopf im Pausenbild', $('musik-knopf').parentElement===$('pause'));
sag('Startbild: Satz zum Doppelsprung', /Doppelsprung/.test($('start-schirm').innerText));
sag('Alle Bilder geladen', ['katze','dachkante','stegkante','uhrturm','leuchtturm','wand-holz-licht','riesenrad-an','station','budenkante-an','karte-7-riesenrad','muehle','muehlrad','hausboot','karte-8-fluss','karte-9-sonnenaufgang'].every(n=>KatzeBilder.bild(n)));
sag('Startbild: Wort "iPad" kommt nicht vor', !/ipad/i.test(document.body.innerText));
sag('Startbild: Zurück führt zur Auswahl Geschicklichkeit', /\.\.\/\.\.\/geschicklichkeit\/index\.html\?v=/.test($('menue-knopf').getAttribute('href')));
for(const w of ['strecke1','strecke2','strecke3','strecke4']) for(const [st,leben] of w==='strecke4'?[['mittel',4],['schwer',3],['meister',2]]:[['mittel',3],['schwer',2],['meister',1]]){
  const fluss=w==='strecke4';
  starte(w,st); bild(3); let z=T().zustand(), s=T().strecke();
  sag(st+': ein Tipp startet', T().phase()==='spiel'&&T().stufe()===st&&s.stufe===st&&T().welche()===w);
  sag(st+': Anzeige Glühwürmchen und Leben', $('a-licht').textContent==='0/15'&&sichtbar($('a-licht'))&&(leben?$('a-leben').textContent==='●'.repeat(leben):$('a-leben-feld').hidden));
  const ids=['k-links','k-rechts','k-sprung','ende-knopf'];
  const k=$('a-licht').parentElement.getBoundingClientRect(), e=$('ende-knopf').getBoundingClientRect();
  sag(st+': Knöpfe sichtbar, Anzeige überlappt Zurück nicht', ids.every(i=>sichtbar($(i)))&&k.left>e.right);
  const x0=z.x; laufen('pointerdown','k-rechts'); bild(30); sprung('pointerdown'); bild(10);
  sag(st+': Laufen und Springen mit zwei Fingern', z.x>x0+100&&!z.boden); sprung('pointerup'); bild(60);
  // erstes Glühwürmchen einsammeln, dann hinunterfallen
  const g=s.gluehwuerm[0]; z.x=g.x-(fluss?0:10); z.y=g.y+(fluss?10:20); z.boden=false; z.vy=0; bild(fluss?1:3); z.x=fluss?200:Math.max(200,z.x-200); z.y=s.startY; z.boden=true; z.wasser=false; z.nass=false; z.vx=0; bild(2);
  sag(st+': Glühwürmchen wird gezählt', z.anzahl>=1&&$('a-licht').textContent===z.anzahl+'/15', $('a-licht').textContent);
  laufen('pointerup','k-rechts');
  // am Fluss: statt abzustürzen fällt die Katze ins Wasser (Mittel und Schwer: ein Leben)
  const nassX=fluss?s.daecher[1].x+s.daecher[1].b+45:0;
  const hatte=z.anzahl, fall=()=>{ if(fluss){ z.x=nassX; z.y=s.wasser-2; z.vx=0; z.vy=200; z.wasser=false; z.nass=false; z.wasserZeit=0; z.griff=null; z.puffer=0; } else z.y=2000; z.boden=false; z.auf=-1; z.gnade=0; bild(4); };
  if(fluss&&!leben){ fall(); sag(st+': im Wasser darf man so lange bleiben, wie man will', T().phase()==='spiel'&&z.stuerze===0&&z.wasser); z.wasser=false; z.nass=false; z.wasserZeit=0; z.boden=true; z.y=s.startY; z.x=200; }
  else fall();
  if(leben){ sag(st+': Absturz kostet ein Leben, Glühwürmchen bleiben', z.leben===leben-1&&z.anzahl===hatte&&$('a-leben').textContent.startsWith('●'.repeat(leben-1)+'○'));
    for(let i=1;i<leben;i++) fall();
    sag(st+': ohne Leben "Leider abgestürzt" oder "Zu oft nass geworden"', $('aus-titel').textContent===(fluss?'Zu oft nass geworden':'Leider abgestürzt')&&T().phase()==='verloren'&&!$('aus-schirm').hidden&&sichtbar($('wieder-knopf'))&&sichtbar($('zurueck2-knopf')));
    $('wieder-knopf').click(); bild(2); z=T().zustand(); sag(st+': Nochmal nach Absturz ohne Karten', T().phase()==='spiel');
    sag(st+': Nochmal beginnt von vorn', T().phase()==='spiel'&&z.leben===leben&&z.anzahl===0&&z.x<200);
  } else if(!fluss){ for(let i=0;i<9;i++) fall(); sag(st+': beliebig viele Versuche', T().phase()==='spiel'&&z.stuerze===10&&z.anzahl===hatte); }
  // Laterne, Ziel und Ergebnis
  z=T().zustand(); s=T().strecke();
  const l=s.laternen[0]; z.x=l.x-20; z.y=l.y; z.boden=true; laufen('pointerdown','k-rechts'); bild(20); laufen('pointerup','k-rechts');
  sag(st+': Laterne geht an', z.laterne>=0);
  if(!fluss||leben){ z.leben=leben+1; fall(); if(fluss){ sag(st+': nur ein Leben weg', z.leben===leben&&z.wasser); z.griff=null; z.x=nassX+30; z.wasserZeit=99; bild(2); sag(st+': die Strömung kostet kein zweites', z.leben===leben); } sag(st+': weiter an der Laterne', Math.abs(z.x-s.laternen[z.laterne].x)<1); }
  if(st!=='mittel'&&fluss) z.baeder=2;
  if(st==='mittel'){ z.stuerze=0; z.baeder=0; z.gesammelt=z.gesammelt.map(()=>true); z.anzahl=15; }
  z.x=s.zielX-40; z.y=s.turmY; z.boden=true; z.wasser=false; z.nass=false; z.zeit=75; laufen('pointerdown','k-rechts'); bild(30); laufen('pointerup','k-rechts');
  sag(st+': am Turm geht die Katze in die Tür, Zurück bleibt da', T().phase()==='fest'&&$('ziel-schirm').hidden&&sichtbar($('ende-knopf')));
  bild(500);
  if(w==='strecke1'){
    sag(st+': nach dem Uhrturm ohne Ergebnisbild Karte 4', T().phase()==='karte'&&/Hinter der Tür/.test($('karte-text').textContent));
    karten(); z=T().zustand();
    sag(st+': Hafen startet in derselben Stufe mit vollen Leben', T().phase()==='spiel'&&T().welche()==='strecke2'&&T().stufe()===st&&z.leben===T().strecke().leben&&z.anzahl===0);
    $('ende-knopf').click();
  } else if(w==='strecke2'){
    sag(st+': nach dem Leuchtturm Karte 5', T().phase()==='karte'&&/Doch da ist noch eine Tür/.test($('karte-text').textContent));
    bild(30); $('karte-weiter').click(); bild(2);
    sag(st+': dann Karte 6', T().phase()==='karte'&&/Weck das Riesenrad/.test($('karte-text').textContent));
    karten(); z=T().zustand();
    sag(st+': Rummelplatz startet in derselben Stufe mit vollen Leben', T().phase()==='spiel'&&T().welche()==='strecke3'&&T().stufe()===st&&z.leben===T().strecke().leben&&z.anzahl===0);
    $('ende-knopf').click();
  } else if(w==='strecke3'){
    sag(st+': nach dem Riesenrad Karte 7', T().phase()==='karte'&&$('karte-text').textContent==='Das Riesenrad leuchtet wieder! Nur die Sonne schläft noch.');
    bild(30); $('karte-weiter').click(); bild(2);
    sag(st+': dann Karte 8', T().phase()==='karte'&&$('karte-text').textContent==='Hüpf über den Fluss zur alten Mühle. Und keine Angst vor nassen Pfoten!');
    karten(); z=T().zustand();
    sag(st+': Am Fluss startet in derselben Stufe mit vollen Leben', T().phase()==='spiel'&&T().welche()==='strecke4'&&T().stufe()===st&&z.leben===T().strecke().leben&&z.anzahl===0);
    $('ende-knopf').click();
  } else {
    sag(st+': nach der Mühle Karte 9', T().phase()==='karte'&&$('karte-text').textContent==='Guten Morgen! Die Sonne ist da, und alles leuchtet wieder. Danke, kleine Katze!');
    karten();
    const feld=k=>document.querySelector('.e-welt '+k).textContent;
    sag(st+': Ergebnis zeigt "Im Wasser" statt Abstürze', /Im Wasser: \d ×/.test(document.querySelector('.e-welt').textContent)&&!/Abstürze/.test(document.querySelector('.e-welt').textContent));
    sag(st+': Ergebnis nur mit dem Fluss', T().phase()==='ziel'&&document.querySelectorAll('.e-welt').length===1&&['nochmal-knopf','zurueck-knopf','e-welten'].every(i=>sichtbar($(i)))&&/\/15/.test(feld('.e-licht'))&&feld('.e-best')==='neu!', $('e-welten').innerText.replace(/\n/g,' '));
    sag(st+': Sterne im Ergebnis', feld('.gross-sterne')===(st==='mittel'?'★★★':'★☆☆'));
    $('zurueck-knopf').click();
  }
  bild(2);
  sag(st+': Zurück zum Startbild, Sterne dort sichtbar', T().phase()==='start'&&$('sterne-'+w).textContent===(st==='mittel'?'★★★':'★☆☆'));
  if(!ohne) sag(w+' '+st+': gespeichert', localStorage.getItem('kinderspiele.daecherkatze.sterne.'+w+'.'+st)===(st==='mittel'?'7':'1')&&+localStorage.getItem('kinderspiele.daecherkatze.bestzeit.'+w+'.'+st)>70);
}
// Sterne bleiben aus früheren Läufen; beide Welten im Ergebnis
const insZiel=()=>{ const z=T().zustand(), s=T().strecke(); z.stuerze=2; z.x=s.zielX-30; z.y=s.turmY; z.boden=true; z.wasser=false; z.zeit=99; laufen('pointerdown','k-rechts'); bild(30); laufen('pointerup','k-rechts'); bild(500); karten(); };
starte('strecke1','mittel'); insZiel(); insZiel(); insZiel(); insZiel();
const welten=[...document.querySelectorAll('.e-welt h2')].map(x=>x.textContent).join();
sag('aus der Altstadt gekommen: Ergebnis zeigt alle vier Welten, ganz sichtbar', T().phase()==='ziel'&&welten==='Altstadt,Hafen,Rummelplatz,Am Fluss'&&['nochmal-knopf','zurueck-knopf','e-welten'].every(i=>sichtbar($(i)))&&sichtbar(document.querySelector('#ziel-schirm h1')), welten);
const erste=document.querySelector('.e-welt');
sag('Sterne bleiben, Bestzeit bleibt die bessere', erste.querySelector('.gross-sterne').textContent==='★☆☆'&&erste.querySelector('.e-best').textContent!=='neu!');
$('nochmal-knopf').click(); bild(2); sag('Nochmal: ohne Karten wieder ab der Altstadt', T().phase()==='spiel'&&T().welche()==='strecke1');
$('ende-knopf').click(); sag('Startbild behält drei Sterne', $('sterne-strecke1').textContent==='★★★'&&$('erklaerung').hidden);
// Goldfalter: Leben dazu (auch über die volle Zahl), Eintrag im Ergebnis
starte('strecke1','mittel'); { const z=T().zustand(), s=T().strecke(); z.falter=s.falter.length-1; z.falterSeit=-99; const p=s.falter[z.falter]; z.x=p.x; z.y=p.y+20; z.boden=false; z.vy=0; bild(2);
sag('Goldfalter gefangen: ein Leben mehr', z.falterDa&&z.leben===4&&$('a-leben').textContent==='●●●●'); }
$('ende-knopf').click(); bild(2);
// Tasten
const e1=taste('keydown','Space'); taste('keyup','Space'); bild(2); sag('Leertaste startet', T().phase()==='spiel'&&e1.defaultPrevented);
z=T().zustand(); taste('keydown','ArrowRight'); bild(30); taste('keydown','ArrowUp'); bild(8); sag('Pfeiltasten laufen und springen', z.x>200&&!z.boden); taste('keyup','ArrowUp'); taste('keyup','ArrowRight');
taste('keydown','Escape'); sag('Zurück aus dem Spiel: Startbild', T().phase()==='start');
for(const was of ['contextmenu','dblclick','touchmove','selectstart']){ const e=new Event(was,{bubbles:true,cancelable:true}); $('buehne').dispatchEvent(e); sag(was+' wird abgefangen', e.defaultPrevented); }
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag('keine Programmfehler'+(location.hash?' (ohne Speichern)':''), __err.length===0, __err.join(';'));
$('aus').textContent='@@'+L.join('\n')+'@@';
});
"""
HOCH = GEMEINSAM + r"""
bild(3); sag('Hochformat (schmal): Hinweis quer halten', !$('quer-hinweis').hidden);
$('aus').textContent='@@'+L.join('\n')+'@@';
"""
# Fenstergröße mit Rahmen, damit die sichtbare Fläche 1180x820, 1366x768 und 844x390 misst
GROESSEN = ('1204,912', '1390,860', '868,482')


def seite_bauen(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head><base href="%s/">' % spiel.as_uri() + VOR, 1)
    t = t.replace('</body>', '<pre id="aus" hidden></pre><script>' + skript + '</script></body>')
    seite = pathlib.Path(ordner, 'test.html'); seite.write_text(t, encoding='utf-8')
    return seite


def edge(adresse, groesse, mehr, ordner):
    return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil',
                           '--window-size=' + groesse, *mehr, adresse], capture_output=True, timeout=300)


def lauf(skript, groesse, hash_=''):
    with tempfile.TemporaryDirectory(prefix='katzetest-', ignore_cleanup_errors=True) as ordner:
        r = edge(seite_bauen(ordner, skript).as_uri() + hash_, groesse, ['--dump-dom'], ordner)
    m = re.search(r'<pre id="aus"[^>]*>(.*?)</pre>', r.stdout.decode('utf-8', 'replace'), re.S)
    return html.unescape(m.group(1)).strip().replace('@@', '') if m and m.group(1) else 'FEHLER keine Ausgabe bei ' + groesse


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    ausgaben = [lauf(SKRIPT, g) for g in GROESSEN]
    ausgaben.append(lauf(SKRIPT, GROESSEN[0], '#ohnespeicher'))
    ausgaben.append(lauf(HOCH, '520,900'))
    start = (wurzel / 'geschicklichkeit/index.html').read_text(encoding='utf-8')
    ok = bool(re.search(r'href="\.\./spiele/daecherkatze/\?v=%s"' % (spiel / 'version.txt').read_text().strip(), start))
    ausgaben.append(('ok    ' if ok else 'FEHLER') + ' Kachel auf der Seite Geschicklichkeit zeigt auf die aktuelle Version')
    text = '\n'.join(ausgaben)
    gut = 'FEHLER' not in text and text.count('ok   ') >= 300
    print(text); print('GESAMT: OK' if gut else 'GESAMT: FEHLER')
    sys.exit(0 if gut else 1)
