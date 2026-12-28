// Regeln vom Springreiten aus der Reitersicht: freies Reiten auf dem Platz, ohne Anzeige und Ton, in festen Rechenschritten.
// Lage in Metern, a = Blickrichtung (0 = +y, rechts herum positiv). Stellwerte: STUFE (je Stufe) und W (für alle).
//   STUFE: stopp = Bremsweg vor dem Scheuen, h = Höhe der Hindernisse, hilfe = Hilfe beim Geradeausreiten, lenk und weich = Lenkhilfe (Leicht, schwächer in Mittel, siehe lenkhilfe), herum = geht um falsche Sprünge herum,
//          perfekt = erlaubte Abweichung beim Absprung in s, luft = Spielraum der erlaubten Zeit, anlauf = gerade Strecke davor in m
//   W: gas, bremse = Beschleunigung, vSprung = Mindesttempo zum Springen; ohne "Schneller" lässt das Tempo von selbst nach (teil)
// Fehlerpunkte wie im echten Springen: Abwurf 4, Scheuen oder Vorbeireiten 4, je angefangene 4 s über der Zeit 1.
(function(wurzel){
const Ritt=(function(){'use strict';
const PL=[72,48],HALB=1.85,AUSSEN=2.95,PI2=Math.PI*2,mod=a=>((a%PI2)+PI2)%PI2,kurz=a=>{a=mod(a);return a>Math.PI?a-PI2:a};
const STUFE={leicht:{stopp:50,h:.88,hilfe:.5,lenk:.35,weich:1,herum:1,perfekt:.10,luft:1.35,anlauf:11},mittel:{stopp:34,h:1,hilfe:0,lenk:.2,weich:.8,perfekt:.075,luft:1.18,anlauf:11},schwer:{stopp:26,h:1.1,hilfe:0,perfekt:.055,luft:1.05,anlauf:10}};
const W={vmax:9,gas:2.4,bremse:4.5,vz:4.6,g:11,gHalten:5,halten:.3,stopp:24,vSprung:3.6};
const HOEHE={kreuz:.62,hecke:.75,planke:.78,steil:1.2,oxer:1.13,mauer:1.18};
const HOCH=a=>a=='steil'||a=='oxer'||a=='mauer';
// Kuerzester fahrbarer Weg zwischen zwei Lagen (Bogen, Gerade, Bogen)
function bogenweg(p,q,R){const re=a=>[Math.cos(a),-Math.sin(a)],erg=[];
 for(const s of[1,-1])for(const t of[1,-1]){const r1=re(p.a),r2=re(q.a),c=[p.x+s*R*r1[0],p.y+s*R*r1[1]],d=[q.x+t*R*r2[0],q.y+t*R*r2[1]],dx=d[0]-c[0],dy=d[1]-c[1],D=Math.hypot(dx,dy);let h=Math.atan2(dx,dy),l=D;
  if(s!=t){if(D<2*R)continue;l=Math.sqrt(D*D-4*R*R);h-=Math.atan2(-2*s*R,l)}
  let b1=mod(s*(h-p.a)),b2=mod(t*(q.a-h));if(b1>PI2-1e-3)b1=0;if(b2>PI2-1e-3)b2=0;erg.push({s,t,R,b1,b2,l,c,d,h,p,q,lang:R*(b1+b2)+l,dreh:b1+b2})}
 return erg}
function punkte(w,vor){const P=[],re=a=>[Math.cos(a),-Math.sin(a)],ds=.5,L=w.lang+vor;for(let u=0;u<=L;u+=ds){let x,y,a;const l1=w.R*w.b1,l2=l1+w.l;
  if(u<l1){a=w.p.a+w.s*u/w.R;const r=re(a);x=w.c[0]-w.s*w.R*r[0];y=w.c[1]-w.s*w.R*r[1]}else if(u<l2){a=w.h;const r=re(a),k=u-l1;x=w.c[0]-w.s*w.R*r[0]+Math.sin(a)*k;y=w.c[1]-w.s*w.R*r[1]+Math.cos(a)*k}
  else if(u<w.lang){a=w.h+w.t*(u-l2)/w.R;const r=re(a);x=w.d[0]-w.t*w.R*r[0];y=w.d[1]-w.t*w.R*r[1]}else{a=w.q.a;const k=u-w.lang;x=w.q.x+Math.sin(a)*k;y=w.q.y+Math.cos(a)*k}
  P.push([x,y,a])}return P}
const lage=(o,x,y)=>{const s=Math.sin(o.a),c=Math.cos(o.a),dx=x-o.x,dy=y-o.y;return[dx*c-dy*s,dx*s+dy*c]}; // [seitlich, vorwaerts]
function abstand(o,x,y){const[l,f]=lage(o,x,y);return Math.hypot(Math.max(0,Math.abs(l)-AUSSEN),f)}
function plan(von,o,alle,anlauf,winkel){let best=null;for(const A of winkel||[0])for(const kz of[anlauf,anlauf*.75])for(const R of[8,6.5,10,13]){
  const p={x:von.x,y:von.y,a:von.a+A},q={x:o.x-Math.sin(o.a)*kz,y:o.y-Math.cos(o.a)*kz,a:o.a};
  const vorn=lage(o,p.x,p.y),L=bogenweg(p,q,R);if(Math.abs(vorn[0])<1&&vorn[1]<-4&&vorn[1]>-kz-1&&Math.abs(kurz(p.a-o.a))<.2){const g=-vorn[1];L.push({s:1,t:1,R,b1:0,b2:0,l:0,c:[0,0],d:[0,0],h:p.a,p,q:{x:p.x,y:p.y,a:Math.atan2(o.x-p.x,o.y-p.y)},lang:0,dreh:0,gerade:g})}
  for(const w of L){const P=punkte(w,w.gerade||kz);let str=0;const ende=P.length-(kz+1)*2;P.forEach((e,i)=>{if(i<4)return;if(e[0]<2.5||e[1]<2.5||e[0]>PL[0]-2.5||e[1]>PL[1]-2.5)str+=6;for(const h of alle){if(h===o&&(i>=ende||w.gerade))continue;if(abstand(h,e[0],e[1])<1.6)str+=8}});
   const k=w.lang+str+w.dreh*3+(kz<anlauf?5:0)+(R<8?4:0);if(!best||k<best.k)best={k,str,P,dreh:w.dreh,lang:P.length*.5,s:w.b1*w.s+w.b2*w.t}}}
 return best}
function neu(kurs,stufe,spiegel,zuf){const sp=p=>spiegel?{x:PL[0]-p[0],y:p[1],a:-p[2]}:{x:p[0],y:p[1],a:p[2]},misch=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(zuf()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
 const f=misch(['kreuz','hecke','planke']),h=misch(['steil','oxer','mauer']),muster=[f[0],h[0],f[1],h[1],f[2],h[2],f[0],h[0],f[1],h[1],h[2],f[2]];
 const S=STUFE[stufe],hs=kurs.h.map((p,i)=>{const art=muster[i%12];return Object.assign(sp(p),{nr:i+1,art,hoch:HOCH(art),h:HOEHE[art]*S.h,w:art=='oxer'?1.05:.12,fall:-1})});
 const l=hs[hs.length-1],z=Object.assign(sp(kurs.z),{ziel:true}),s=sp(kurs.s);
 const st={stufe,S,hs,ziel:z,x:s.x,y:s.y,a:s.a,v:0,om:0,phase:0,luft:null,z:0,nr:0,scheu:0,weg:null,t:0,los:false,aus:false,abwurf:0,scheuen:0,perfekt:0,ev:[],ein:{li:0,re:0,gas:0,br:0,sp:0},durch:null,soll:0};
 let p={x:s.x,y:s.y,a:s.a},L=0;for(const o of[...hs,z]){L+=plan(p,o,hs,S.anlauf).lang;p={x:o.x+Math.sin(o.a)*2.5,y:o.y+Math.cos(o.a)*2.5,a:o.a}}st.strecke=L;st.soll=Math.round(L/5.7*S.luft+3);
 neuerWeg(st);return st}
const zielVon=st=>st.nr<st.hs.length?st.hs[st.nr]:st.ziel;
function neuerWeg(st,winkel){const o=zielVon(st);st.weg=plan({x:st.x,y:st.y,a:st.a},o,st.hs,st.S.anlauf,winkel);st.wegNr=(st.wegNr||0)+1;st.wegI=0;st.seit=st.t}
// Zeit vom Absprung bis zum hoechsten Punkt: niedrig kurz, hoch lang gehalten
const gipfel=o=>o.hoch?.3+(W.vz-W.gHalten*W.halten)/W.g:W.vz/W.g;
const idealAb=(st,o)=>Math.max(st.v,W.vSprung)*gipfel(o)+0;
function naechstes(st){const o=zielVon(st);if(o.ziel)return null;const[l,f]=lage(o,st.x,st.y),c=Math.cos(kurz(st.a-o.a));if(c<.6||f>0)return null;const quer=l-f*Math.tan(kurz(st.a-o.a));if(Math.abs(quer)>AUSSEN)return null;return{o,d:-f/c,rest:-f/c-idealAb(st,o),quer}}
const schritt=v=>1.6+.3*v;
function druck(st){if(st.aus||st.luft||st.scheu>0)return false;if(st.v<W.vSprung){st.ev.push({art:'langsam'});return false}const k=Math.min(1,.86+(st.v-W.vSprung)*.1);st.ein.sp=1;const n=naechstes(st);st.luft={t:0,vz:W.vz*k,fehl:n?n.rest:null,ziel:n&&n.rest<4?n.o:null,v:st.v};st.z=0;st.ev.push({art:'ab'});return true}
function los(st){st.ein.sp=0}
function abwurf(st,o,text){st.abwurf++;o.fall=st.t;st.ev.push({art:'abwurf',text,o})}
function geschafft(st,o,g){st.nr++;const q=st.luft;if(g===true){const e=q&&q.fehl!==null?Math.abs(q.fehl)/q.v:9,p=e<=st.S.perfekt;if(p)st.perfekt++;st.ev.push({art:p?'perfekt':'gut',o})}else abwurf(st,o,g);st.frisch=true}
function teil(st,dt){const e=st.ein;if(st.aus){st.v=Math.max(0,st.v-3*dt)}st.t+=dt;if(!st.los){if(st.v>.3){st.los=true;st.t0=st.t}}
 const ax=st.x,ay=st.y;
 if(!st.luft){
  if(st.scheu>0){st.scheu-=dt;st.v=Math.max(0,st.v-st.S.stopp*dt);const o=st.vorO,g=Math.abs(lage(o,st.x,st.y)[1]);if(!st.v&&g<2.7){st.x-=Math.sin(st.a)*1.9*dt;st.y-=Math.cos(st.a)*1.9*dt;st.phase-=.8*dt}}
  else if(!st.aus){if(e.gas)st.v=Math.min(W.vmax,st.v+W.gas*(1.35-1.1*st.v/W.vmax)*dt);else st.v=Math.max(0,st.v-(.5+.09*st.v)*dt);if(e.br)st.v=Math.max(0,st.v-W.bremse*dt)}
  let om=(e.re-e.li)*Math.min(1.25,6.2/Math.max(st.v,1));const n=naechstes(st);
  if(!om&&st.S.hilfe&&n&&n.d<14&&n.d>2&&st.v>2){const z=Math.atan2(n.o.x-st.x,n.o.y-st.y);om=Math.max(-.25,Math.min(.25,kurz(z-st.a)*3))*st.S.hilfe}else om=lenkhilfe(st,om);
  st.om+=(om-st.om)*Math.min(1,dt*(om?6:9));st.a+=st.om*dt;
  const L=schritt(st.v);let r=st.v/L;if(n&&n.rest>0&&n.rest<L*3.5&&st.v>4){const q=n.rest/L,ziel=Math.ceil(q-.001),jetzt=1-(((st.phase%1)+1)%1);let ab=jetzt+Math.round(q-jetzt);if(ab>.05)r*=Math.max(.75,Math.min(1.3,ab/q))}st.rate=r;st.phase+=r*dt;
 }else{const q=st.luft;st.om*=Math.exp(-4*dt);q.t+=dt;const g=e.sp&&q.t<W.halten?W.gHalten:W.g;st.z+=q.vz*dt-g*dt*dt/2;q.vz-=g*dt;if(q.vz>0)q.gipfel=st.z}
 const sa=Math.sin(st.a),ca=Math.cos(st.a);
 // Hindernisse
 for(const o of st.hs){const[l,f]=lage(o,st.x,st.y),dsch=Math.cos(st.a-o.a),ri=dsch>0?1:-1,vor=st.v*Math.abs(dsch),g=-f*ri-o.w/2,mild=st.S.herum&&o!==zielVon(st)?1:0; // Leicht: um einen Sprung, der nicht dran ist, geht das Pferd von selbst herum (ausweichen), statt zu scheuen
  if(g<-.01&&-g>o.w+.02)continue;const dreh=kurz(st.a-o.a-(ri<0?Math.PI:0)),quer=l+Math.tan(dreh)*(-f*ri)*ri;
  if(!st.luft&&st.durch!==o){if(Math.abs(quer)<AUSSEN&&Math.abs(l)<AUSSEN+3&&vor>.01&&Math.abs(dreh)<1.35&&g>-.01){const brems=st.v*st.v/(2*st.S.stopp);if(g<=brems+.75){
     if(st.gelandet>0&&g<1.6&&st.v>3){st.durch=o}
     else if(mild)ausweichen(st,o,l,ri,g,dt);
     else{if(st.v>.6&&st.scheu<=0){const z=o===zielVon(st)&&ri>0;st.scheu=1.7;st.vorO=o;if(z&&o.nah)st.ev.push({art:'scheu',o,text:'nochmal'});else if(z){o.nah=true;st.scheuen++;st.ev.push({art:'scheu',o,text:st.v<W.vSprung?'zu langsam':''})}else st.ev.push({art:'falsch',o});st.nachScheu=true}
      if(g<=1.0){st.v=0}}}}}
 }
 st.x+=sa*st.v*dt;st.y+=ca*st.v*dt;
 for(const o of st.hs){const[l0,f0]=lage(o,ax,ay),[l,f]=lage(o,st.x,st.y),ziel=o===zielVon(st),h=st.luft?st.z:0;
  for(const pl of[-o.w/2,o.w/2])if(f0<pl&&f>=pl){if(Math.abs(l)<=AUSSEN){if(pl<0)o.ok=true;if(Math.abs(l)>HALB-.05)o.ok='Abwurf: zu weit außen';else if(h<o.h)o.ok=o.ok===true?(st.luft&&st.luft.gipfel<o.h+.02&&o.hoch?'Abwurf: länger halten':(st.luft&&st.luft.vz>0?'Abwurf: zu spät':'Abwurf: zu früh')):o.ok;
     if(pl>0){if(ziel){geschafft(st,o,o.ok);if(!st.luft)st.v=Math.min(st.v,3.5)}else if(o.ok!==true&&o.fall<0){o.fall=st.t;st.ev.push({art:'falsch',o})}st.durch=null}}
    else if(ziel&&pl>0&&Math.abs(l)<9&&Math.cos(st.a-o.a)>.5){st.scheuen++;st.ev.push({art:'vorbei',o});st.frisch=true}}
  if(ziel&&f0>0&&f<=0&&Math.abs(l)<AUSSEN&&st.luft)st.ev.push({art:'richtung',o})}
 if(st.gelandet>0)st.gelandet-=dt;
 if(st.luft&&st.z<=0&&st.luft.t>.1){st.z=0;st.luft=null;st.gelandet=.12;st.phase=Math.round(st.phase);st.ev.push({art:'land'})}
 // Zaun
 const R=1.6;if(st.x<R||st.x>PL[0]-R||st.y<R||st.y>PL[1]-R){const nx=st.x<R?1:st.x>PL[0]-R?-1:0,ny=st.y<R?1:st.y>PL[1]-R?-1:0;st.x=Math.max(R,Math.min(PL[0]-R,st.x));st.y=Math.max(R,Math.min(PL[1]-R,st.y));if(sa*nx+ca*ny<0){st.v=Math.max(Math.min(st.v,2.2),st.v-14*dt);const z=kurz(Math.atan2(nx,ny)-st.a);st.a+=Math.sign(z)*1.4*dt*(st.v>.3||e.gas?1:0)}}
 if(!st.luft&&st.nr==st.hs.length&&!st.aus){const[l,f]=lage(st.ziel,st.x,st.y);if(f>0&&Math.abs(l)<4&&lage(st.ziel,ax,ay)[1]<=0){st.aus=true;st.zeit=st.t-st.t0;st.ev.push({art:'ziel'})}}
 {const o=zielVon(st);if(o.nah&&Math.hypot(o.x-st.x,o.y-st.y)>7)o.nah=false}
 // Wegmarkierung
 if(!st.luft&&!st.aus){if(st.nachScheu&&st.scheu<=0){st.nachScheu=false;neuerWeg(st,[1.75,-1.75])}else if(st.frisch){st.frisch=false;neuerWeg(st)}
  else{const P=st.weg.P;let b=1e9,bi=st.wegI;for(let i=Math.max(0,st.wegI-4);i<Math.min(P.length,st.wegI+16);i++){const d=Math.hypot(P[i][0]-st.x,P[i][1]-st.y);if(d<b){b=d;bi=i}}st.wegI=bi;st.neben=b;if(b>5&&st.t-st.seit>1.5&&st.v>1)neuerWeg(st)}}}
// Lenkhilfe: Richtung zum markierten Weg ein Stück voraus. Ohne Knopf dreht das Pferd langsam dorthin (höchstens lenk rad/s, zu wenig für die Bögen);
// mit Knopf dreht es wie immer, wird aber kurz vor der richtigen Richtung weicher und dreht halb so schnell darüber hinaus. Weit neben dem Weg wirkt sie nicht.
function lenkhilfe(st,om){const P=st.weg.P;if(!st.S.lenk||st.neben>5||st.v<1)return om;const p=P[Math.min(P.length-1,st.wegI+Math.round((2.2+st.v*.55)*2))],w=kurz(Math.atan2(p[0]-st.x,p[1]-st.y)-st.a);
 if(Math.abs(w)>1.3)return om;if(!om)return Math.max(-st.S.lenk,Math.min(st.S.lenk,w*2));return om*(1-st.S.weich*(1-(om*w>0?Math.min(1,.4+Math.abs(w)*2.5):.5)))}
function ausweichen(st,o,l,ri,g,dt){const s=l<0?-1:1;st.a+=s*ri*1.8*dt;st.v=Math.max(Math.min(st.v,2.4),st.v-10*dt);if(g<.6){st.v=0;st.x+=Math.cos(o.a)*s*1.6*dt;st.y-=Math.sin(o.a)*s*1.6*dt}if(!(st.t-o.hin<4))st.ev.push({art:'falsch',o});o.hin=st.t}
function weiter(st,dt){for(let r=dt;r>1e-9;){const d=Math.min(1/120,r);teil(st,d);r-=d}}
const punkteZahl=st=>st.abwurf*4+st.scheuen*4+Math.max(0,Math.ceil(((st.aus?st.zeit:st.los?st.t-st.t0:0)-st.soll)/4));
// Ergebnis: Sterne nach Fehlerpunkten, Krone für einen fehlerfreien Ritt mit mindestens 8 perfekten Sprüngen.
const sterne=f=>f===0?3:f<=4?2:f<=12?1:0,krone=st=>punkteZahl(st)===0&&st.perfekt>=8;
// Rekord: weniger Fehler, dann mehr perfekte Sprünge (die Zeit zählt nicht, die Parcours sind verschieden lang)
const besser=(a,b)=>!b||a.fehler<b.fehler||(a.fehler===b.fehler&&a.perfekt>b.perfekt);
return{sterne,krone,besser,PL,HALB,AUSSEN,STUFE,W,plan,abstand,lage,kurz,neu,weiter,druck,los,naechstes,zielVon,schritt,idealAb,punkteZahl,neuerWeg}})();
if(typeof module!=='undefined'&&module.exports)module.exports=Ritt;else wurzel.Ritt=Ritt;
})(this);
