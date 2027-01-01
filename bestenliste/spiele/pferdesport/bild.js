// Zeichnung vom Springreiten aus der Reitersicht (WebGL 1, auch auf älteren Geräten ab iPadOS 9): Himmel und Boden je Bildpunkt,
// Hindernisse, Zaun und Wegmarkierung als Körper, Pflanzen als Bilder, davor der Pferdekopf (12 Bilder, eines je Galoppteil).
// Liest nur den Stand aus logik.js, keine Regeln. Ein Ort ist: Eintrag in ORT und FW, drei Bilder-Listen in BEDARF, Pflanzen in kante().
(function(wurzel){'use strict';
const R=wurzel.Ritt,AUGE=2.35,V_='?v=202701011427',cv=document.getElementById('buehne');
const ORT={turnier:{fern:.42,zaun:[.97,.98,.96],dunst:[.72,.82,.9],dichte:.0022},strand:{fern:.4,zaun:[.62,.43,.27],dunst:[.82,.87,.88],dichte:.0022},winter:{fern:.5,zaun:[.45,.31,.22],dunst:[.86,.86,.92],dichte:.004},rom:{fern:.38,dunst:[.78,.85,.88],dichte:.0016,streif:.11},
palmen:{fern:.4,weit:2,zaun:[.97,.98,.97],dunst:[.84,.9,.92],dichte:.0014},berg:{fern:.36,weit:2,boden:'rom',zaun:[.97,.97,.95],dunst:[.74,.82,.88],dichte:.0014,streif:.11},halle:{fern:.6,dunst:[.05,.05,.09],dichte:.0035}};
// weit: das Fernbild zeigt weit x 90 Grad, danach gespiegelt; boden: Boden eines anderen Orts mitbenutzen; ohne zaun zeichnet KULISSE den Rand
const IMMER=['sicht','hecke','mauer','blumen'],BEDARF={turnier:['fern_turnier','boden_turnier','busch','baum0','baum1'],strand:['fern_strand','boden_strand','gras'],winter:['fern_winter','boden_winter','tanne'],rom:['fern_rom','boden_rom','rom_pinie0','rom_pinie1','rom_zypresse','rom_publikum','rom_stein'],palmen:['fern_palmen','boden_palmen','mb_palme0','mb_palme1','mb_publikum'],berg:['fern_berg','boden_rom','cg_fichte','cg_espe','cg_publikum','cg_blumen'],halle:['fern_halle','boden_halle','ha_publikum','cg_blumen']};
const FELL={fuchs:[0,0,0],rappe:[.015,.34,1],schimmel:[.42,1.25,1]},JACKE={rot:[0,0,0,0],blau:[.13,.27,.62,1],gruen:[.10,.40,.24,1]};
let gl=null,PH,PM,PB,AN,viereck,pfBuf,dynBuf,wegBuf,W=1,H=1,B={},st=null,ort='turnier',aussehen={pferd:'fuchs',reiterin:'rot'},tot=false,auftrag=0;
function prog(v,f){const p=gl.createProgram();for(const[t,q]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(t);gl.shaderSource(s,'precision highp float;'+q);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);gl.attachShader(p,s)}gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
function aufbauen(){B={};szene=null;wegFuer=null;
// Himmel und Boden: ein Strahl je Bildpunkt
PH=prog('attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=vec4(q,0.,1.);}',
'varying vec2 v;uniform float ga;uniform vec3 vor,re,ob,auge,dunst;uniform vec2 f;uniform float hz;uniform float streif,weit;uniform sampler2D fern,boden;void main(){vec3 r=vor+re*v.x*f.x+ob*(v.y-hz)*f.y;float l=length(r.xz);float w=r.y/l;const float K=-.021;vec4 c;float cg=cos(ga),sg=sin(ga);float a=(ga+atan(r.x*cg-r.z*sg,r.x*sg+r.z*cg))/(1.5708*weit);vec3 him=texture2D(fern,vec2(a,1.-(w-K)/HOEHE),-.6).rgb;float t=auge.y/max(-r.y,.0005);vec2 p=auge.xz+r.xz*t;vec3 bo=texture2D(boden,p*.21).rgb;vec3 b2=texture2D(boden,p*.037).rgb;bo=bo*.62+b2*.38;float e=t*l;bo*=1.+streif*clamp(sin(p.x*.7854)*6.,-1.,1.)*exp(-e*.012);bo=mix(bo,dunst,1.-exp(-e*.0035));c.rgb=mix(bo,him,smoothstep(K-.004,K,w));gl_FragColor=vec4(c.rgb,1.);}'.replace('HOEHE','hoehe').replace('uniform float hz;','uniform float hz,hoehe;'));
PM=prog('attribute vec3 o;attribute vec2 t;attribute vec3 c;uniform mat4 m;uniform vec3 schub;uniform vec3 auge;varying vec2 u;varying vec3 k;varying float e;void main(){vec3 p=o+schub;u=t;k=c;e=distance(p,auge);gl_Position=m*vec4(p,1.);}',
'varying vec2 u;varying vec3 k;varying float e;uniform sampler2D b;uniform vec3 dunst;uniform float dichte;void main(){vec4 c=texture2D(b,u);if(c.a<.08)discard;c.rgb*=k;c.rgb=mix(c.rgb,dunst*c.a,1.-exp(-e*dichte));gl_FragColor=c;}');
PB=prog('attribute vec2 q;uniform vec4 ziel,quelle;uniform float dreh,seite;varying vec2 u;varying float z;void main(){z=q.x;vec2 p=ziel.xy+q*ziel.zw;u=quelle.xy+vec2(q.x*.5+.5,.5-q.y*.5)*quelle.zw;gl_Position=vec4(p,0.,1.);}',// Fell (Mitte) und Ärmel (außen) werden umgefärbt: fell = [Grundhelligkeit, Verstärkung, wie stark], jacke = Farbe, w = wie stark
 'varying vec2 u;varying float z;uniform sampler2D b;uniform vec3 fell;uniform vec4 jacke;void main(){vec4 c=texture2D(b,u);if(c.a>.01){vec3 f=c.rgb/c.a;float l=dot(f,vec3(.35,.45,.2)),m=max(f.r,.01);if(abs(z)<.42){float s=smoothstep(.10,.38,(f.r-f.b)/m)*smoothstep(.04,.13,l)*fell.z;f=mix(f,vec3(fell.x+fell.y*l)*vec3(1.,.99,.97),s);}else{float s=smoothstep(.3,.55,(f.r-f.g)/m)*jacke.w;f=mix(f,jacke.rgb*(.25+1.05*m),s);}c.rgb=clamp(f,0.,1.)*c.a;}gl_FragColor=c;}');
AN=gl.getExtension('EXT_texture_filter_anisotropic');
viereck=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,viereck);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);

pfBuf=gl.createBuffer();dynBuf=gl.createBuffer();wegBuf=gl.createBuffer();
const fl=(r,g,b,a)=>{const z=document.createElement('canvas');z.width=z.height=2;const c=z.getContext('2d');c.fillStyle='rgba('+[r,g,b,a]+')';c.fillRect(0,0,2,2);return textur(z,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,false)};B.weiss=fl(255,255,255,1);{const z=document.createElement('canvas');z.width=z.height=64;const c=z.getContext('2d'),v=c.createRadialGradient(32,32,1,32,32,32);v.addColorStop(0,'rgba(255,255,255,1)');v.addColorStop(.16,'rgba(255,250,235,.95)');v.addColorStop(.3,'rgba(255,240,210,.3)');v.addColorStop(1,'rgba(255,235,200,0)');c.fillStyle=v;c.fillRect(0,0,64,64);B.glanz=textur(z,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,true)}B.halb=fl(255,255,255,.6);
 {const z=document.createElement('canvas');z.width=z.height=512;const c=z.getContext('2d');c.textAlign='center';c.textBaseline='middle';for(let i=0;i<16;i++){const x=i%4*128+64,y=Math.floor(i/4)*128+64;c.fillStyle='#fff';c.beginPath();c.arc(x,y,58,0,7);c.fill();c.lineWidth=7;c.strokeStyle='#14243a';c.stroke();c.fillStyle='#14243a';c.font='700 '+(i==15?46:70)+'px "Trebuchet MS",sans-serif';c.fillText(i==15?'Ziel':i+1,x,y+4)}B.zahlen=textur(z,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,true);B.voll=fl(255,255,255,.72)}
 {const z=document.createElement('canvas');z.width=z.height=64;const c=z.getContext('2d'),v=c.createRadialGradient(32,32,4,32,32,32);v.addColorStop(0,'rgba(255,255,255,.45)');v.addColorStop(.5,'rgba(255,255,255,.32)');v.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=v;c.fillRect(0,0,64,64);B.rund=textur(z,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,true)}}
function textur(q,wx,wy,mip){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,q);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wy);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip){gl.generateMipmap(gl.TEXTURE_2D);if(AN)gl.texParameterf(gl.TEXTURE_2D,AN.TEXTURE_MAX_ANISOTROPY_EXT,8)}return t}
function groesse(){const k=cv.getBoundingClientRect();W=Math.max(1,k.width);H=Math.max(1,k.height);let D=Math.min(2,devicePixelRatio||1);if(W*D>1700)D=1700/W;const b=Math.round(W*D),h=Math.round(H*D);if(cv.width!==b||cv.height!==h){cv.width=b;cv.height=h}}
// ---------- Formen ----------
const ROT=[.82,.12,.13],WEI=[.97,.97,.95],BLA=[.1,.3,.72],GEL=[.98,.8,.16],GRU=[.12,.5,.28],HOLZ=[.6,.42,.26],ORA=[.96,.5,.1],LIL=[.5,.24,.68],TER=[.74,.3,.17],SAN=[.93,.84,.66],TUE=[.05,.66,.7],KOR=[.98,.42,.36];
const PAARE={rom:[[TER,WEI],[GRU,WEI],[GEL,TER],[BLA,WEI],[TER,SAN],[GRU,GEL],[LIL,WEI]],palmen:[[TUE,WEI],[KOR,WEI],[GEL,WEI],[TUE,GEL],[KOR,GEL],[BLA,WEI],[TUE,KOR]],berg:[[ROT,WEI],[HOLZ,WEI],[BLA,WEI],[ROT,GEL],[HOLZ,GEL],[GRU,WEI],[ORA,WEI]],halle:[[LIL,WEI],[BLA,WEI],[ROT,WEI],[LIL,GEL],[TUE,WEI],[ORA,WEI],[BLA,GEL]]};
const LICHT=(()=>{const l=[-.45,.8,-.4],n=Math.hypot(...l);return l.map(v=>v/n)})();
function Netz(){this.d=[];this.n=0}
Netz.prototype={p(x,y,z,u,v,c,h){this.d.push(x,y,z,u,v,c[0]*h,c[1]*h,c[2]*h);this.n++},
 flaeche(a,b,c,d,f,h,uv){uv=uv||[0,0,1,1];const q=[[a,uv[0],uv[3]],[b,uv[2],uv[3]],[c,uv[2],uv[1]],[a,uv[0],uv[3]],[c,uv[2],uv[1]],[d,uv[0],uv[1]]];for(const[e,u,v]of q)this.p(e[0],e[1],e[2],u,v,f,h)},
 stange(a,b,r,farben){const n=9,e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...e),t=e.map(v=>v/l);let q=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];const kr=(p,s)=>[p[1]*s[2]-p[2]*s[1],p[2]*s[0]-p[0]*s[2],p[0]*s[1]-p[1]*s[0]];let u=kr(t,q);const ul=Math.hypot(...u);u=u.map(v=>v/ul);const w=kr(t,u),m=farben.length;
  for(let i=0;i<m;i++){const s=i/m,z=(i+1)/m;for(let j=0;j<n;j++){const pt=(g,k)=>{const c=Math.cos(g*6.2832/n),d=Math.sin(g*6.2832/n);const no=[0,1,2].map(o=>u[o]*c+w[o]*d);return[[0,1,2].map(o=>a[o]+e[o]*k+no[o]*r),.5+.55*Math.max(0,no[0]*LICHT[0]+no[1]*LICHT[1]+no[2]*LICHT[2])]};
   const A=pt(j,s),B1=pt(j+1,s),C=pt(j+1,z),D1=pt(j,z),f=farben[i];for(const[x,h]of[A,B1,C,A,C,D1])this.p(x[0],x[1],x[2],.5,.5,f,h)}}},
 kasten(o,b,h,t,y,farbe,uv){// o: Rahmen {x,y,a}; Mitte seitlich b[0], Breite b[1], Hoehe y..y+h, Tiefe t um b[2]
  const c=Math.cos(o.a),s=Math.sin(o.a),P=(l,g,v)=>[o.x+c*l+s*v,g,o.y-s*l+c*v],l0=b[0]-b[1]/2,l1=b[0]+b[1]/2,v0=(b[2]||0)-t/2,v1=(b[2]||0)+t/2,y1=y+h,U=uv||[0,0,1,1],hell=(nx,nz,ny)=>.55+.5*Math.max(0,(c*nx+s*nz)*LICHT[0]+ny*LICHT[1]+(-s*nx+c*nz)*LICHT[2]);
  this.flaeche(P(l0,y,v0),P(l1,y,v0),P(l1,y1,v0),P(l0,y1,v0),farbe,Math.max(.78,hell(0,-1,0)),U);this.flaeche(P(l1,y,v1),P(l0,y,v1),P(l0,y1,v1),P(l1,y1,v1),farbe,hell(0,1,0),U);
  const uo=[U[0],U[1],U[2],U[1]+(U[3]-U[1])*t/h];this.flaeche(P(l0,y1,v0),P(l1,y1,v0),P(l1,y1,v1),P(l0,y1,v1),farbe,1.02,uo);const us=[0,U[1],t/b[1]*U[2],U[3]];this.flaeche(P(l0,y,v1),P(l0,y,v0),P(l0,y1,v0),P(l0,y1,v1),farbe,hell(-1,0,0),us);this.flaeche(P(l1,y,v0),P(l1,y,v1),P(l1,y1,v1),P(l1,y1,v0),farbe,hell(1,0,0),us)},
 fertig(){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.d),gl.STATIC_DRAW);return{b,n:this.n}}};
// ---------- Kulissen am Platz ----------
// Baukasten für Orte mit Vorbild: ring = Grundlinie rund um den Platz (runde Ecken), stufen = Tribüne oder Hang darauf mit Publikum.
// GRUPPEN: Bildbogen <name>_publikum, je Zeile [oben, unten, Höhe in m, Breite des ganzen Bogens in m, Schnitte zwischen den Leuten ...].
const GRUPPEN={rom:[[0,.2832,1.32,8.6,.0215,.1419,.3125,.4889,.6549,.8112,.9486],[.2842,.5664,1.32,8.6,0,.1725,.3229,.4818,.6478,.8145,.9896],[.5674,.999,2.02,8.5,0,.1725,.3405,.5365,.6979,.804,.9967]],
 mb:[[.001,.3262,1.6,8.4,,.196,.3158,.5026,.6185,.8001,.9928],[.3291,.6426,1.54,8.4,,.2012,.3229,.4772,.6576,.8073,.9902],[.6455,.9971,2.42,11.76,,.1764,.3809,.5065,.6224,.8099,.9993]],
 cg:[[.001,.4062,1.79,8.4,.0527,.2031,.3047,.5137,.6556,.8001,.9518],[.4092,.7744,1.61,8.4,,.1374,.3372,.5046,.6602,.8678,.9967],[.7773,.998,.98,8.4,,.1693,.3783,.5098,.6855,.7826,.9987]],
 ha:[[.001,.3271,1.69,8.4,,.1491,.2904,.543,.6693,.8008,.9466],[.3301,.6299,1.55,8.4,.0085,.2142,.3405,.5339,.6693,.7995,.9974],[.6328,.9971,1.89,8.4,.0247,.1986,.3418,.5352,.6608,.7995,.9967]]};
// Punkte [x, y, nach außen x, y, Seite]; Seite 0 = unten (y0), 1 = rechts, 2 = oben, 3 = links, Ecken .5
function ring(k,AB,RE){const P=[],l=k.x0-AB,r=k.x1+AB,u=k.y0-AB,o=k.y1+AB,
 gerade=(ax,ay,bx,by,nx,ny,s)=>{const n=Math.round(Math.hypot(bx-ax,by-ay)/2.6);for(let i=0;i<n;i++)P.push([ax+(bx-ax)*i/n,ay+(by-ay)*i/n,nx,ny,s])},bogen=(cx,cy,w,s)=>{for(let i=0;i<6;i++){const g=w+i/6*Math.PI/2,c=Math.cos(g),q=Math.sin(g);P.push([cx+c*RE,cy+q*RE,c,q,s])}};
 gerade(l+RE,u,r-RE,u,0,-1,0);bogen(r-RE,u+RE,-Math.PI/2,.5);gerade(r,u+RE,r,o-RE,1,0,1);bogen(r-RE,o-RE,0,1.5);gerade(r-RE,o,l+RE,o,0,1,2);bogen(l+RE,o-RE,Math.PI/2,2.5);gerade(l,o-RE,l,u+RE,-1,0,3);bogen(l+RE,u+RE,Math.PI,3.5);return P}
const aussen=(p,v,y)=>[p[0]+p[2]*v,y,p[1]+p[3]*v];
function leuteBild(L,G,a,b,ver,y,hell,t){t=t===undefined?.5:t;const j=4+Math.floor(Math.random()*(G.length-5)),q0=G[j],q1=G[j+1],w=(q1-q0)*G[3]/2,m=Math.random()<.5,n=Math.hypot(a[2]+b[2],a[3]+b[3]),nx=(a[2]+b[2])/n,ny=(a[3]+b[3])/n,cx=a[0]+(b[0]-a[0])*t+(a[2]+(b[2]-a[2])*t)*ver,cy=a[1]+(b[1]-a[1])*t+(a[3]+(b[3]-a[3])*t)*ver,f=hell*(.88+Math.random()*.16),h=G[2];
 L.flaeche([cx+ny*w,y,cy-nx*w],[cx-ny*w,y,cy+nx*w],[cx-ny*w,y+h,cy+nx*w],[cx+ny*w,y+h,cy-nx*w],[f,f,f],1,m?[q1,G[0],q0,G[1]]:[q0,G[0],q1,G[1]])}
// S = Netz der Stufen, L = Netz der Leute. o: N Stufen, H hoch, T tief, wo(p) = welche Abschnitte, reihen/steher = Zeilen im Bildbogen, frei = Anteil leerer Plätze,
// farbe [vorn, oben], hell(k) = Licht je Reihe, hang = schräger Hang statt Stufen, oben = Tiefe der letzten Stufe zusätzlich, wand = Höhe der Rückwand, dicht = zwei Gruppen je Abschnitt
function stufen(P,S,L,name,o){const G=GRUPPEN[name],wo=o.wo||(()=>true),n=P.length,F=o.farbe||[WEI,WEI],hell=o.hell||(()=>1);
 for(let k=o.N;k>=0;k--){let lang=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],A=k*o.T,y=k*o.H+(o.sockel||0),H=o.H+(k==0?o.sockel||0:0),y0=k==0?0:y,E=A+o.T+(k==o.N-1?o.oben||0:0),d=Math.hypot(b[0]-a[0]+(b[2]-a[2])*A,b[1]-a[1]+(b[3]-a[3])*A),u0=lang/4,u1=(lang+d)/4,licht=(.8+.16*(-a[2]*LICHT[0]-a[3]*LICHT[2]))*hell(k),gang=i%9==4;lang+=d;
   if(!wo(a))continue;
   if(k<o.N){if(o.hang)S.flaeche(aussen(a,A,y),aussen(b,A,y),aussen(b,E,y+H),aussen(a,E,y+H),F[1],1.02,[u0,k*.3,u1,k*.3+.3]);
    else{S.flaeche(aussen(a,A,y0),aussen(b,A,y0),aussen(b,A,y0+H),aussen(a,A,y0+H),F[0],licht,[u0,k*.2,u1,k*.2+.2]);S.flaeche(aussen(a,A,y0+H),aussen(b,A,y0+H),aussen(b,E,y0+H),aussen(a,E,y0+H),F[1],1.04*hell(k),[u0,.3+k*.2,u1,.7+k*.2]);
     if(gang){const g=y0+H-o.H/2;S.flaeche(aussen(a,A-.4,y0),aussen(b,A-.4,y0),aussen(b,A-.4,g),aussen(a,A-.4,g),F[0],licht,[u0,.1,u1,.2]);S.flaeche(aussen(a,A-.4,g),aussen(b,A-.4,g),aussen(b,A,g),aussen(a,A,g),F[1],1.04*hell(k),[u0,.3,u1,.45])}
     for(const[q,z]of[[a,P[(i+n-1)%n]],[b,P[(i+1)%n]]])if(!wo(z))S.flaeche(aussen(q,A,0),aussen(q,E,0),aussen(q,E,y0+H),aussen(q,A,y0+H),F[0],.8*hell(k),[0,0,.3,.3])}}
   if(k==o.N&&o.wand)S.flaeche(aussen(a,o.N*o.T,0),aussen(b,o.N*o.T,0),aussen(b,o.N*o.T,y+o.wand),aussen(a,o.N*o.T,y+o.wand),F[2]||F[0],licht,[u0,0,u1,1]);
   if(k==0&&o.sockel||gang&&!o.hang||k==o.N&&!o.steher||Math.random()<(k==o.N?.5:o.frei||.08))continue;
   if(k==o.N)leuteBild(L,G[o.steher],a,b,A+.7+Math.random()*.6,y,hell(k));else leuteBild(L,G[o.reihen[Math.floor(Math.random()*o.reihen.length)]],a,b,o.hang?A+.2+Math.random()*o.T*.5:A-.07,o.hang?y+.1:y,hell(k),o.dicht?.24:.5);if(o.dicht&&Math.random()>.12)leuteBild(L,G[o.reihen[Math.floor(Math.random()*o.reihen.length)]],a,b,A-.1,y,hell(k),.76)}}}
// Flaches Dach auf Pfosten über einer Tribüne: vorn (v0, h0), hinten (v1, h1)
function dach(P,F,wo,v0,h0,v1,h1,farbe,pfosten){P.forEach((a,i)=>{const b=P[(i+1)%P.length];if(!wo(a))return;const u=[farbe[0]*.72,farbe[1]*.72,farbe[2]*.74];
  F.flaeche(aussen(a,v0,h0),aussen(b,v0,h0),aussen(b,v1,h1),aussen(a,v1,h1),u,1);F.flaeche(aussen(a,v0-.05,h0),aussen(b,v0-.05,h0),aussen(b,v0-.05,h0+.45),aussen(a,v0-.05,h0+.45),farbe,1);
  if(i%4==0)F.stange(aussen(a,v0+.4,0),aussen(a,v0+.4,h0),.07,[pfosten])})}
// Fahne ohne Zeichen: Mast und zwei Farbstreifen
function fahne(F,x,z,h,c,d){F.stange([x,0,z],[x,h,z],.05,[WEI]);F.flaeche([x,h-1.3,z],[x+1.5,h-1.38,z+.7],[x+1.5,h-.73,z+.7],[x,h-.65,z],c,1);F.flaeche([x,h-.65,z],[x+1.5,h-.73,z+.7],[x+1.5,h-.08,z+.7],[x,h,z],d,1)}
const baumer=(P,pfl)=>(p,art,v,h,b)=>{const[x,,z]=aussen(p,v,0);pfl.push([art,x,z,b*h,h])};
const KULISSE={
 // Vorbild Rom: niedrige Hecke, vier Steinstufen rundum, Zypressen und Pinien
 rom(k){const S=new Netz,L=new Netz,Z=Math.random,P=ring(k,3.6,7),ba=baumer(P,k.pfl),mx=(k.x0+k.x1)/2,my=(k.y0+k.y1)/2,hk=(x,y,a,l)=>k.hecke.kasten({x,y,a},[0,l,0],.8,.6,0,[1.15,1.2,1.05],[0,0,l*.8,.7]);
  hk(mx,k.y0-.3,0,k.x1-k.x0+1.2);hk(mx,k.y1+.3,0,k.x1-k.x0+1.2);hk(k.x0-.3,my,Math.PI/2,k.y1-k.y0);hk(k.x1+.3,my,Math.PI/2,k.y1-k.y0);
  stufen(P,S,L,'rom',{N:4,H:.42,T:.95,oben:1.6,reihen:[0,1],steher:2});
  P.forEach((p,i)=>{if(i%2==0)ba(p,'rom_zypresse',6.8+Z()*1.5,6+Z()*3,.27);if(i%4==1)ba(p,'rom_pinie'+(i%8==1?0:1),10.3+Z()*5,12+Z()*4,1.02);if(i%5==3)ba(p,'rom_pinie'+(i%2),19.8+Z()*10,13+Z()*4,1.05)});
  return[['rom_stein',S.fertig()],['rom_publikum',L.fertig()]]},
 // Vorbild Miami Beach: Sandplatz am Meer, weiße Tribüne mit Sonnendach zur Stadt hin, zum Meer nur Sonnenschirme und Palmen
 palmen(k){const S=new Netz,L=new Netz,Z=Math.random,P=ring(k,3.2,6),ba=baumer(P,k.pfl),land=p=>p[4]<=.5||p[4]>3||(p[4]==1&&p[1]<k.y0+26)||(p[4]==3&&p[1]<k.y0+26),c=[[.93,.95,.96],[.84,.88,.9],[.93,.95,.96]];
  stufen(P,S,L,'mb',{N:5,H:.46,T:.95,sockel:.5,wo:land,reihen:[0,1],dicht:1,farbe:c,wand:.9,hell:()=>.94});dach(P,k.farb,p=>p[4]==0,.2,5.2,6.4,6.2,[.96,.98,.98],WEI);
  P.forEach((p,i)=>{if(land(p)){if(i%3==0)ba(p,'mb_palme'+(i%2),8+Z()*4,9+Z()*4,.56);if(i%12==5)fahne(k.farb,...[0,2].map(q=>aussen(p,6.2,0)[q]),9,i%24==5?TUE:KOR,WEI)}
   else{if(Z()<.62)leuteBild(L,GRUPPEN.mb[2],p,P[(i+1)%P.length],1+Z()*7,0,1);if(i%5==1)ba(p,'mb_palme'+(i%2),4+Z()*7,8+Z()*4,.56)}});
  return[['weiss',S.fertig()],['mb_publikum',L.fertig()]]},
 // Vorbild Calgary: weißer Zaun mit Blumen, eine überdachte Tribüne, sonst Wiesenhang mit Familien, dahinter Fichten, Espen und Berge
 berg(k){const S=new Netz,W=new Netz,L=new Netz,M=new Netz,Z=Math.random,P=ring(k,3.4,9),ba=baumer(P,k.pfl),trib=p=>p[4]==0,wiese=p=>!trib(p);
  stufen(P,S,L,'cg',{N:7,H:.46,T:.95,sockel:.5,wo:trib,reihen:[0,1],dicht:1,farbe:[[.93,.92,.88],[.72,.66,.56],[.95,.94,.9]],wand:2.6,hell:()=>.93});dach(P,k.farb,trib,.1,6.6,7.4,7.8,[.13,.36,.24],WEI);
  stufen(P,W,L,'cg',{N:4,H:.36,T:1.9,oben:14,hang:1,wo:wiese,reihen:[2],frei:.3});
  blumenkante(k,M,.55,.75);
  P.forEach((p,i)=>{const hinten=p[4]>1.4&&p[4]<2.6;if(trib(p)){if(i%3==0)ba(p,'cg_fichte',11+Z()*8,12+Z()*5,.6)}else if(Z()<(hinten?.3:.75))ba(p,Z()<.6?'cg_fichte':'cg_espe',11+Z()*10,(hinten?6:9)+Z()*4,.62);
   if(i%7==3&&!trib(p))fahne(k.farb,...[0,2].map(q=>aussen(p,8.8,0)[q]),7.5,[ROT,BLA,GEL,GRU][i%4],[GEL,WEI,BLA,GEL][i%4])});
  return[['weiss',S.fertig()],['boden_rom',W.fertig()],['cg_publikum',L.fertig()],['cg_blumen',M.fertig()]]},
 // Vorbild Stuttgart: Halle am Abend, Bande mit Blumen, steile dunkle Ränge rundum, Scheinwerfer an Trägern unter dem Dach
 halle(k){const S=new Netz,L=new Netz,M=new Netz,P=ring(k,1.9,5),N=11,H=.55,T=.9,hell=q=>Math.max(.34,.78-q*.045),F=k.farb,mx=(k.x0+k.x1)/2,my=(k.y0+k.y1)/2;
  for(const[x,y,a,l]of[[mx,k.y0-.2,0,k.x1-k.x0+.6],[mx,k.y1+.2,0,k.x1-k.x0+.6],[k.x0-.2,my,Math.PI/2,k.y1-k.y0],[k.x1+.2,my,Math.PI/2,k.y1-k.y0]]){const n=Math.round(l/3);for(let i=0;i<n;i++){const o={x,y,a},m=-l/2+(i+.5)*l/n;F.kasten(o,[m,l/n,0],1.15,.14,0,i&1?[.9,.9,.94]:[.36,.2,.56]);F.kasten(o,[m,l/n,0],.08,.18,1.15,[.8,.8,.86])}}
  blumenkante(k,M,.5,.32);
  stufen(P,S,L,'ha',{N,H,T,sockel:.7,reihen:[0,1,2],dicht:1,farbe:[[.17,.18,.27],[.12,.13,.2],[.09,.09,.15]],wand:9,frei:.05,hell});
  P.forEach((a,i)=>{const b=P[(i+1)%P.length],v=N*T-.1;for(const[y,c]of[[N*H+3.6,[.55,.3,.95]],[N*H+3.8,[.75,.55,1]]])F.flaeche(aussen(a,v,y),aussen(b,v,y),aussen(b,v,y+.16),aussen(a,v,y+.16),c,1.6)});
  const Y=13.5,g=[.3,.31,.38];for(let x=k.x0+2;x<=k.x1;x+=11.3){for(const[dx,dy]of[[-.5,0],[.5,0],[0,.9]])F.stange([x+dx,Y+dy,k.y0-12],[x+dx,Y+dy,k.y1+12],.07,[g]);
   for(let z=k.y0-10;z<k.y1+11;z+=3)F.stange([x-.5,Y,z],[x,Y+.9,z+1.5],.04,[g]);for(let z=k.y0+3;z<k.y1;z+=8.4){F.kasten({x,y:z,a:0},[0,.7,0],.5,.5,Y-.65,[.16,.16,.2]);k.pfl.push(['glanz',x,z,5,5,Y-3.1])}}
  return[['weiss',S.fertig()],['ha_publikum',L.fertig()],['cg_blumen',M.fertig()]]}};
// Blumenstreifen rund um den Platz, h hoch, v vor dem Rand nach außen
function blumenkante(k,M,h,v){const q=(ax,ay,bx,by)=>{const l=Math.hypot(bx-ax,by-ay);M.flaeche([ax,0,ay],[bx,0,by],[bx,h,by],[ax,h,ay],WEI,1,[0,0,l/(h*8),1])};const s=ort=='halle'?-1:1,l=k.x0-v*s,r=k.x1+v*s,u=k.y0-v*s,o=k.y1+v*s;q(l,u,r,u);q(r,o,l,o);q(r,u,r,o);q(l,o,l,u)}
function szeneWeg(){if(szene)for(const n of szene.alle)gl.deleteBuffer(n.b);szene=null}
let szene=null;
function szeneBauen(w){szeneWeg();
 const farb=new Netz,schild=new Netz,zahl=(o,l,y,v,g,n)=>{const i=(n-1)%4,j=Math.floor((n-1)/4),q=[i/4,j/4,(i+1)/4,(j+1)/4];schild.flaeche(lage(o,l-g,y-g,v),lage(o,l+g,y-g,v),lage(o,l+g,y+g,v),lage(o,l-g,y+g,v),WEI,1,q)},hecke=new Netz,mauer=new Netz,blume=new Netz,schatten=new Netz,lose=[],PAAR=PAARE[ort]||[[ROT,WEI],[BLA,WEI],[GRU,WEI],[ORA,WEI],[LIL,WEI],[BLA,GEL],[ROT,GEL]],V=1.85;
 const lage=(o,l,y,v)=>{const c=Math.cos(o.a),s=Math.sin(o.a);return[o.x+c*l+s*v,y,o.y-s*l+c*v]};
 const streifen=(p,n)=>Array.from({length:n},(_,i)=>p[i&1]);
 const boden=(o,l0,l1,v0,v1,f)=>schatten.flaeche(lage(o,l0,.01,v0),lage(o,l1,.01,v0),lage(o,l1,.01,v1),lage(o,l0,.01,v1),f,1);
 w.hs.forEach((o,i)=>{zahl(o,-V-.52,1.62,-.12-(o.art=='oxer'?.5:0),.3,o.nr);const p=PAAR[i%7],los=new Netz,q=(y,v,wo,r)=>(wo||farb).stange(lage(o,-V,y,v),lage(o,V,y,v),r||.055,streifen(p,7));
  const reihen=o.art=='oxer'?[-.5,.5]:[0];
  for(const v of reihen)for(const s of[-1,1]){farb.kasten(o,[s*(V+.08),.12,v],1.75,.12,0,WEI);farb.kasten(o,[s*(V+.95),.1,v],1.35,.1,0,WEI);for(let y=.22;y<1.25;y+=.26)farb.kasten(o,[s*(V+.52),.78,v],.15,.05,y,p[Math.round(y/.26)&1?0:1]);farb.kasten(o,[s*(V+.52),1.05,v],.09,.5,0,WEI);boden(o,s*(V+.52)-.55,s*(V+.52)+.55,v-.1,v+.75,[.12,.12,.14]);
   if(v==reihen[0]){farb.kasten(o,[s*(V+.08),.03,v],.55,.03,1.75,WEI);const f=s>0?ROT:WEI;farb.flaeche(lage(o,s*(V+.08),2.05,v-.02),lage(o,s*(V+.08)+s*.42,2.05,v-.02),lage(o,s*(V+.08)+s*.42,2.3,v-.02),lage(o,s*(V+.08),2.3,v-.02),f,1)}}
  boden(o,-V,V,-.05-(o.art=='oxer'?.5:0),.55+(o.art=='oxer'?.5:0),[.12,.12,.14]);
  if(o.art=='kreuz'){farb.stange(lage(o,-V,.95,.04),lage(o,V,.2,.04),.055,streifen(p,7));los.stange(lage(o,-V,.2,-.08),lage(o,V,.95,-.08),.055,streifen(p,7));q(.08,-.35);blume.flaeche(lage(o,-1.6,0,-.45),lage(o,1.6,0,-.45),lage(o,1.6,.42,-.45),lage(o,-1.6,.42,-.45),WEI,1)}
  if(o.art=='steil'){q(.3,0);q(.62,0);q(.93,0);q(o.h,0,los);blume.flaeche(lage(o,-1.7,0,-.3),lage(o,1.7,0,-.3),lage(o,1.7,.48,-.3),lage(o,-1.7,.48,-.3),WEI,1)}
  if(o.art=='oxer'){q(.35,-.5);q(.72,-.5);q(o.h-.06,-.5);q(o.h,.5,los);farb.stange(lage(o,-V,.25,-.46),lage(o,V,.85,-.46),.05,streifen(p,7));hecke.kasten(o,[0,3.4,0],.4,.4,0,WEI,[0,0,4,.5])}
  if(o.art=='planke'){for(let y=.12,j=0;y<.5;y+=.24,j++)for(let k=0;k<6;k++)farb.kasten(o,[-V+(k+.5)*V/3,V/3,0],.2,.05,y,p[(k+j)&1]);q(o.h-.05,0,los)}
  if(o.art=='hecke'){hecke.kasten(o,[0,3.5,.05],.62,.55,0,[1.25,1.25,1.2],[0,0,4,.7]);q(o.h,0,los)}
  if(o.art=='mauer'){mauer.kasten(o,[0,3.6,0],o.h-.2,.42,0,WEI,[0,0,2.2,.62]);for(let k=0;k<6;k++)los.kasten(o,[-1.5+k*.6,.57,0],.2,.5,o.h-.2,k&1?p[0]:WEI)}
  lose.push(los.fertig())});
 const tor=new Netz;{const f=w.ziel;for(let i=0;i<12;i++)for(let j=0;j<2;j++)boden(f,-3+i*.5,-2.5+i*.5,j*.45,j*.45+.45,(i+j)&1?[.12,.12,.14]:WEI);for(const s of[-3.2,3.2])tor.kasten(f,[s,.2,0],3.9,.2,0,WEI);tor.kasten(f,[0,6.6,0],.75,.16,3.9,[.55,.12,.22])}
 // Zaun und Pflanzen rund um den Platz
 const x0=-.2,y0=-.2,x1=R.PL[0]+.2,y1=R.PL[1]+.2;
 const zf=ORT[ort].zaun,pfl=[],kante=(ax,ay,bx,by,nx,ny)=>{const l=Math.hypot(bx-ax,by-ay),n=Math.round(l/3);for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,A=[ax+(bx-ax)*t,ay+(by-ay)*t],E=[ax+(bx-ax)*u,ay+(by-ay)*u];if(!zf)continue;farb.kasten({x:A[0],y:A[1],a:0},[0,.12],1.25,.12,0,zf);for(const y of[.6,1.15])farb.stange([A[0],y,A[1]],[E[0],y,E[1]],.05,[zf]);
   if(ort=='turnier'){if(i%2==0)pfl.push(['busch',A[0]+nx*1.4,A[1]+ny*1.4,2.9,.95]);if(i%6==2)pfl.push(['baum'+(i%12==2?0:1),A[0]+nx*(9+Math.random()*8),A[1]+ny*(9+Math.random()*8),7,7])}
   if(ort=='strand')pfl.push(['gras',A[0]+nx*(1.5+Math.random()*7),A[1]+ny*(1.5+Math.random()*7),1.8+Math.random()*1.6,.9+Math.random()*.6]);
   if(ort=='winter')for(let k=0;k<2;k++){const g=4+Math.random()*4.5;pfl.push(['tanne',A[0]+nx*(3+Math.random()*16)+Math.random()*2,A[1]+ny*(3+Math.random()*16)+Math.random()*2,g*.5,g])}}};
 kante(x0,y0,x1,y0,0,-1);kante(x1,y0,x1,y1,1,0);kante(x1,y1,x0,y1,0,1);kante(x0,y1,x0,y0,-1,0);
 const extra=KULISSE[ort]?KULISSE[ort]({x0,y0,x1,y1,farb,hecke,pfl}):[];
 const s={farb:farb.fertig(),hecke:hecke.fertig(),mauer:mauer.fertig(),blume:blume.fertig(),schatten:schatten.fertig(),schild:schild.fertig(),tor:tor.fertig(),lose,pfl};s.alle=[s.farb,s.hecke,s.mauer,s.blume,s.schatten,s.schild,s.tor,...lose,...extra.map(e=>e[1])];s.extra=extra;szene=s}
function netz(n,t,schub){if(!n.n)return;gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform3fv(PM.u.schub,schub||[0,0,0]);gl.bindBuffer(gl.ARRAY_BUFFER,n.b);const a=['o','t','c'].map(k=>gl.getAttribLocation(PM.p,k));gl.enableVertexAttribArray(a[0]);gl.enableVertexAttribArray(a[1]);gl.enableVertexAttribArray(a[2]);gl.vertexAttribPointer(a[0],3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(a[1],2,gl.FLOAT,false,32,12);gl.vertexAttribPointer(a[2],3,gl.FLOAT,false,32,20);gl.drawArrays(gl.TRIANGLES,0,n.n)}
const eben=(P)=>{gl.bindBuffer(gl.ARRAY_BUFFER,viereck);for(let i=0;i<3;i++)gl.disableVertexAttribArray(i);const q=gl.getAttribLocation(P.p,'q');gl.enableVertexAttribArray(q);gl.vertexAttribPointer(q,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
// Wegmarkierung und Absprungstelle, laufend neu
let wegFuer=null,wegN=0;
function dyn(N,t){gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(N.d),gl.DYNAMIC_DRAW);netz({b:dynBuf,n:N.n},t)}
const FW={turnier:[.12,.42,.95],strand:[.08,.4,.9],winter:[.1,.42,.95],rom:[.42,.8,1],palmen:[.05,.36,.95],berg:[.42,.8,1],halle:[.1,.36,.95]};
function weg(){if(wegFuer!==st.weg){wegFuer=st.weg;const N=new Netz,P=st.weg.P,f=FW[ort];for(let i=5;i<P.length-3;i+=5){const[x,y,a]=P[i],q=(l,v)=>[x+Math.cos(a)*l+Math.sin(a)*v,.012,y-Math.sin(a)*l+Math.cos(a)*v];
   for(const s of[-1,1])N.flaeche(q(s*.62,-.5),q(s*.62,-.1),q(0,.55),q(0,.1),f,1);const e=P[Math.min(P.length-1,i+3)],g=(p,l)=>[p[0]+Math.cos(p[2])*l,.012,p[1]-Math.sin(p[2])*l];for(const s of[-1.45,1.45])N.flaeche(g(P[i],s-.08),g(P[i],s+.08),g(e,s+.08),g(e,s-.08),f,1)}
  gl.bindBuffer(gl.ARRAY_BUFFER,wegBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(N.d),gl.STATIC_DRAW);wegN=N.n}
 if(!st.aus)netz({b:wegBuf,n:wegN},B.voll);
 const o=R.zielVon(st);if(st.stufe!=='schwer'&&!o.ziel&&!st.luft){const d=R.idealAb(st,o)-.9,N=new Netz,c=Math.cos(o.a),s=Math.sin(o.a),q=(l,v)=>[o.x+c*l+s*v,.014,o.y-s*l+c*v];N.flaeche(q(-1.6,-d-.16),q(1.6,-d-.16),q(1.6,-d+.16),q(-1.6,-d+.16),[1,.76,.08],1);dyn(N,B.weiss)}}
function marke(auge,r0){const o=R.zielVon(st),e=Math.hypot(o.x-auge[0],o.y-auge[2]);if(st.aus||e<7)return;const g=Math.max(.45,e*.02),y=(o.ziel?5.4:2.75)+g,n=o.ziel?16:o.nr,i=(n-1)%4,j=Math.floor((n-1)/4),N=new Netz,q=(l,h)=>[o.x+r0[0]*l,h,o.y+r0[2]*l];N.flaeche(q(-g,y-g),q(g,y-g),q(g,y+g),q(-g,y+g),[1,.84,.3],1,[i/4,j/4,(i+1)/4,(j+1)/4]);gl.disable(gl.DEPTH_TEST);dyn(N,B.zahlen)}
// Zweite Ansicht "hinten": Kamera schräg hinter und über dem Pferd. Pferd und Reiterin sind ein Bild (12 Galoppteile, 6 x 2), aufrecht am Platz.
const HINTEN={fuchs:'brauner',rappe:'rappe',schimmel:'schimmel'},FARBE={rot:'#d8232a',blau:'#2f5fc4',gruen:'#2b9150'};
let ansicht='sattel',camA=0,camD=6,hintenVon='';
function reiterBild(ph,f,rx){const o=B.hinten;if(!o)return;const i=f?(f.u<.5?4:9):st.v<.15?8:Math.floor(((ph%1)+1)%1*12),N=new Netz,h=2.55,b=.545,y0=f?f.h:0,ein=f?.4*Math.sin(Math.PI*f.u):0,kn=1.05,yk=y0+kn,yu=y0+kn*ein,vk=1-kn/h,
  g=[(i%6)/6+.002,Math.floor(i/6)/2+.002],e=[1/6-.004,.5-.004],sch=neig*1.6,q=(l,y)=>[st.x+rx[0]*(l+sch*(y-y0)),y,st.y+rx[2]*(l+sch*(y-y0))],teil=(u,oo,v0,v1)=>N.flaeche(q(-b,u),q(b,u),q(b,oo),q(-b,oo),WEI,1,[g[0],g[1]+e[1]*v0,g[0]+e[0],g[1]+e[1]*v1]);
 teil(yu,yk,vk,1);teil(yk,y0+h,0,vk);dyn(N,o)}
function reiterSchatten(f){const N=new Netz,k=1-(f?Math.min(.35,f.h*.25):0),s=Math.sin(st.a),c=Math.cos(st.a),q=(l,v)=>[st.x+c*l*k+s*v*k,.02,st.y-s*l*k+c*v*k];N.flaeche(q(-.6,-1),q(.6,-1),q(.6,1.7),q(-.6,1.7),[0,0,0],1,[0,0,1,1]);dyn(N,B.rund)}
let vorA=0,kopfHub=0,neig=0,wack=0;                 // Nachlauf der Kamera, Kopfhöhe, Neigung, Rütteln
function zeichne(jetzt,dt){gl.viewport(0,0,cv.width,cv.height);const w=st,p=[st.x,st.y,st.a];
 vorA+=(st.om*.3-vorA)*Math.min(1,dt*6);const bl=st.a+vorA,kurve=st.om*.75;neig+=(kurve*.10-neig)*Math.min(1,dt*5);
 const f=st.luft?{h:st.z,u:Math.min(.99,Math.max(0,.5-st.luft.vz/9.2))}:null,ph=st.phase,gang=f?0:Math.min(1,st.v/6);const wipp=Math.sin(ph*6.283)*.075*gang,hoehe=AUGE+wipp+(f?f.h*.92:0);
 const zielHub=f?(1-2*f.u)*1.0:st.scheu>0?1.5:0;kopfHub+=(zielHub-kopfHub)*Math.min(1,dt*12);wack*=Math.exp(-dt*7);
 const hint=ansicht==='hinten';camA+=R.kurz(st.a-camA)*Math.min(1,dt*7);
 const nick0=-.02+kopfHub*.05+Math.cos(ph*6.283)*.006*gang+Math.sin(jetzt*70)*wack*.012,ga=hint?camA:bl;
 // Abstand der Kamera: höchstens so weit, dass sie nicht in Tribüne oder Bäumen steht
 {const rx=-Math.sin(ga),ry=-Math.cos(ga),bis=(v,r,m)=>Math.abs(r)<.01?9:r>0?(m+1-v)/r:(-1-v)/r,frei=Math.max(3,Math.min(6,bis(p[0],rx,R.PL[0]),bis(p[1],ry,R.PL[1])));camD+=(frei-camD)*Math.min(1,dt*5)}
 const camH=1.9+camD*.4+(f?f.h*.35:0),nick=hint?.5-Math.atan2(1.9+camD*.4,camD)+Math.sin(jetzt*70)*wack*.004:nick0;
 const cn=Math.cos(nick),sn=Math.sin(nick),cr=hint?1:Math.cos(neig),sr=hint?0:Math.sin(neig),sa=Math.sin(ga),ca=Math.cos(ga);
 const vor=[sa*cn,sn,ca*cn],r0=[ca,0,-sa],o0=[-sa*sn,cn,-ca*sn],re=r0.map((v,i)=>v*cr-o0[i]*sr),ob=r0.map((v,i)=>v*sr+o0[i]*cr);
 const auge=hint?[p[0]-sa*camD,camH,p[1]-ca*camD]:[p[0],hoehe,p[1]],br=.80*Math.max(1,W/H/1.75),fx=br,fy=br*H/W,hz=.30;
 const O=ORT[ort];gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(PH.p);let u=PH.u;gl.uniform3fv(u.vor,vor);gl.uniform3fv(u.re,re);gl.uniform3fv(u.ob,ob);gl.uniform3fv(u.auge,auge);gl.uniform3fv(u.dunst,O.dunst);gl.uniform2f(u.f,fx,fy);gl.uniform1f(u.hz,hz);gl.uniform1f(u.ga,ga);gl.uniform1f(u.hoehe,O.fern);gl.uniform1f(u.streif,O.streif||0);gl.uniform1f(u.weit,O.weit||1);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B['boden_'+(O.boden||ort)]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,B['fern_'+ort]);gl.uniform1i(u.fern,0);gl.uniform1i(u.boden,1);eben(PH);
 // Kameramatrix
 const n=.25,fe=260,A=(fe+n)/(fe-n),Bz=-2*fe*n/(fe-n),d=v=>-(v[0]*auge[0]+v[1]*auge[1]+v[2]*auge[2]),dv=d(vor),dr=d(re),dobe=d(ob),m=new Float32Array(16);
 for(let i=0;i<4;i++){const R=i<3?re[i]:dr,U=i<3?ob[i]:dobe,Vv=i<3?vor[i]:dv;m[i*4]=R/fx;m[i*4+1]=U/fy+hz*Vv;m[i*4+2]=A*Vv+(i==3?Bz:0);m[i*4+3]=Vv}
 gl.useProgram(PM.p);u=PM.u;gl.uniformMatrix4fv(u.m,false,m);gl.uniform3fv(u.auge,auge);gl.uniform3fv(u.dunst,O.dunst);gl.uniform1f(u.dichte,O.dichte);gl.uniform1i(u.b,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clear(gl.DEPTH_BUFFER_BIT);
 netz(szene.schatten,B.halb);weg(auge);if(hint)reiterSchatten(f);gl.enable(gl.DEPTH_TEST);netz(szene.farb,B.weiss);if(st.nr>=st.hs.length)netz(szene.tor,B.weiss);netz(szene.hecke,B.hecke);netz(szene.mauer,B.mauer);for(const[t,k]of szene.extra)netz(k,B[t]);
 szene.lose.forEach((l,i)=>{const o=w.hs[i],t=o.fall<0?0:st.t-o.fall,g=o.art=='mauer'?o.h-.2:o.art=='kreuz'?.12:o.h-.06,y=-Math.min(g,4.9*t*t),v=o.fall<0?0:Math.min(.75,t*1.5);netz(l,B.weiss,[Math.sin(o.a)*v,y,Math.cos(o.a)*v])});
 // Pflanzen, von hinten nach vorn
 const L=[];for(const q of szene.pfl){const e=(q[1]-auge[0])*vor[0]+(q[2]-auge[2])*vor[2];if(e>.5&&e<150)L.push([e,q])}L.sort((a,b)=>b[0]-a[0]);const D=[];const grp=[];
 for(const[,q]of L){const b=q[3]/2,x=r0[0]*b,z=r0[2]*b,y=q[5]||-.04*q[4],h=q[5]?y+q[4]:q[4],a=[q[1]-x,q[2]-z],c=[q[1]+x,q[2]+z];if(!grp.length||grp[grp.length-1][0]!=q[0])grp.push([q[0],D.length/8,0]);grp[grp.length-1][2]+=6;for(const[g,hh,uu,vv]of[[a,y,0,1],[c,y,1,1],[c,h,1,0],[a,y,0,1],[c,h,1,0],[a,h,0,0]])D.push(g[0],hh,g[1],uu,vv,1,1,1)}
 gl.bindBuffer(gl.ARRAY_BUFFER,pfBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.DYNAMIC_DRAW);const at=['o','t','c'].map(k=>gl.getAttribLocation(PM.p,k));gl.uniform3f(u.schub,0,0,0);gl.vertexAttribPointer(at[0],3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(at[1],2,gl.FLOAT,false,32,12);gl.vertexAttribPointer(at[2],3,gl.FLOAT,false,32,20);gl.depthMask(false);
 for(const[k,a,z]of grp){gl.bindTexture(gl.TEXTURE_2D,B[k]);gl.drawArrays(gl.TRIANGLES,a,z)}gl.depthMask(true);netz(szene.blume,B.blumen);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);netz(szene.schild,B.zahlen);gl.disable(gl.CULL_FACE);if(hint)reiterBild(ph,f,r0);if(!hint||!f)marke(auge,r0);
 if(hint)return;
 // Pferdekopf
 gl.disable(gl.DEPTH_TEST);gl.useProgram(PB.p);gl.bindTexture(gl.TEXTURE_2D,B.sicht);gl.uniform1i(PB.u.b,0);
 const i=f?[1,2,3,3,2,2][Math.min(5,Math.floor(f.u*6))]:st.v<.15?1:Math.floor(((ph%1)+1)%1*12),hh=Math.min(W*.47,H*.72)/H*(1+kopfHub*.10),bb=1.02;
 gl.uniform4f(PB.u.ziel,-neig*.55,-1+hh-.012+Math.min(0,kopfHub)*.02,bb,hh);gl.uniform4f(PB.u.quelle,(i%3)/3,Math.floor(i/3)/4+.0008,1/3,1/4-.0016);gl.uniform3fv(PB.u.fell,FELL[aussehen.pferd]||FELL.fuchs);gl.uniform4fv(PB.u.jacke,JACKE[aussehen.reiterin]||JACKE.rot);eben(PB)}
// ---------- Laden ----------
// Nur die Bilder des gewählten Orts; beim Wechsel werden die des alten freigegeben. Während des Ritts wird nichts nachgeladen.
// Pferd von hinten, Jacke in der gewählten Farbe darüber (Graustufen mal Farbe), als eine Textur
function hintenLaden(nr){const von=aussehen.pferd+'/'+aussehen.reiterin;if(B.hinten&&hintenVon===von)return null;
 const hol=n=>new Promise((g,s)=>{const i=new Image();i.onload=()=>g(i);i.onerror=()=>s(new Error(n));i.src='bilder/renn-hinten-'+n+'.webp'+V_});
 return Promise.all([hol(HINTEN[aussehen.pferd]||'brauner'),hol('trikot')]).then(([p,t])=>{if(nr!==auftrag)return;const blatt=i=>{const z=document.createElement('canvas');z.width=i.naturalWidth;z.height=i.naturalHeight;z.getContext('2d').drawImage(i,0,0);return z},A=blatt(p),J=blatt(t),j=J.getContext('2d');
  j.globalCompositeOperation='multiply';j.fillStyle=FARBE[aussehen.reiterin]||FARBE.rot;j.fillRect(0,0,J.width,J.height);j.globalCompositeOperation='destination-in';j.drawImage(t,0,0);A.getContext('2d').drawImage(J,0,0);
  if(B.hinten)gl.deleteTexture(B.hinten);B.hinten=textur(A,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,false);hintenVon=von;A.width=J.width=0})}
let geholt=0,noetig=1;                          // fürs Ladebild
const zaehle=p=>Promise.resolve(p).then(w=>{geholt++;return w});
function laden(neuerOrt,wahl){if(wahl)aussehen=wahl;
 if(!gl){gl=cv.getContext('webgl',{alpha:false,antialias:true});if(!gl)return Promise.reject(new Error('kein WebGL'));
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();tot=true});
  cv.addEventListener('webglcontextrestored',()=>{aufbauen();laden(ort).then(()=>{tot=false;if(st)szeneBauen(st)},()=>{})});aufbauen()}
 ort=ORT[neuerOrt]?neuerOrt:'turnier';const nr=++auftrag,brauche=IMMER.concat(BEDARF[ort]);
 Object.keys(BEDARF).forEach(o=>BEDARF[o].forEach(k=>{if(o!==ort&&B[k]){gl.deleteTexture(B[k]);delete B[k]}}));
 const fehlt=brauche.filter(k=>!B[k]);geholt=0;noetig=fehlt.length+1;
 return Promise.all([zaehle(hintenLaden(nr))].concat(fehlt.map(k=>zaehle(new Promise((g,s)=>{const i=new Image();i.onload=()=>{if(nr===auftrag&&!B[k]){const M=gl.MIRRORED_REPEAT,K=gl.CLAMP_TO_EDGE,Q=gl.REPEAT;B[k]=k.startsWith('fern')?textur(i,M,K,true):k==='rom_stein'||k==='cg_blumen'?textur(i,M,k==='cg_blumen'?K:M,true):k.startsWith('boden')||k==='hecke'||k==='mauer'?textur(i,Q,Q,true):textur(i,K,K,k!=='sicht')}g()};i.onerror=()=>s(new Error(k));i.src='bilder/ritt-'+k+'.webp'+V_})))))}
function freigeben(){st=null;auftrag++;if(!gl)return;szeneWeg();IMMER.concat('hinten',...Object.keys(BEDARF).map(o=>BEDARF[o])).forEach(k=>{if(B[k]){gl.deleteTexture(B[k]);delete B[k]}})}
wurzel.RittBild={laden,anteil:()=>geholt/noetig,freigeben,groesse,
 neu:(stand,wahl)=>{st=stand;aussehen=wahl;kopfHub=neig=wack=vorA=0;camA=st.a;camD=6;wegFuer=null;szeneBauen(st)},
 zeichne:(t,dt)=>{if(!tot&&gl&&st&&szene)zeichne(t,dt)},
 ansicht:a=>{if(a){ansicht=a;if(st)camA=st.a}return ansicht},
 ruettle:s=>{wack=s},fehler:()=>gl?gl.getError():-1,geladen:()=>Object.keys(B)};
})(this);
