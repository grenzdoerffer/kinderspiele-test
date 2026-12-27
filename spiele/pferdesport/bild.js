// Zeichnung vom Springreiten aus der Reitersicht (WebGL 1, auch auf älteren Geräten ab iPadOS 9): Himmel und Boden je Bildpunkt,
// Hindernisse, Zaun und Wegmarkierung als Körper, Pflanzen als Bilder, davor der Pferdekopf (12 Bilder, eines je Galoppteil).
// Liest nur den Stand aus logik.js, keine Regeln. Ein Ort ist: Eintrag in ORT und FW, drei Bilder-Listen in BEDARF, Pflanzen in kante().
(function(wurzel){'use strict';
const R=wurzel.Ritt,AUGE=2.35,V_='?v=202612271803',cv=document.getElementById('buehne');
const ORT={turnier:{fern:.42,zaun:[.97,.98,.96],dunst:[.72,.82,.9],dichte:.0022},strand:{fern:.4,zaun:[.62,.43,.27],dunst:[.82,.87,.88],dichte:.0022},winter:{fern:.5,zaun:[.45,.31,.22],dunst:[.86,.86,.92],dichte:.004}};
const IMMER=['sicht','hecke','mauer','blumen'],BEDARF={turnier:['fern_turnier','boden_turnier','busch','baum0','baum1'],strand:['fern_strand','boden_strand','gras'],winter:['fern_winter','boden_winter','tanne']};
const FELL={fuchs:[0,0,0],rappe:[.015,.34,1],schimmel:[.42,1.25,1]},JACKE={rot:[0,0,0,0],blau:[.13,.27,.62,1],gruen:[.10,.40,.24,1]};
let gl=null,PH,PM,PB,AN,viereck,pfBuf,dynBuf,wegBuf,W=1,H=1,B={},st=null,ort='turnier',aussehen={pferd:'fuchs',reiterin:'rot'},tot=false,auftrag=0;
function prog(v,f){const p=gl.createProgram();for(const[t,q]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(t);gl.shaderSource(s,'precision highp float;'+q);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);gl.attachShader(p,s)}gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
function aufbauen(){B={};szene=null;wegFuer=null;
// Himmel und Boden: ein Strahl je Bildpunkt
PH=prog('attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=vec4(q,0.,1.);}',
'varying vec2 v;uniform float ga;uniform vec3 vor,re,ob,auge,dunst;uniform vec2 f;uniform float hz;uniform sampler2D fern,boden;void main(){vec3 r=vor+re*v.x*f.x+ob*(v.y-hz)*f.y;float l=length(r.xz);float w=r.y/l;const float K=-.021;vec4 c;float cg=cos(ga),sg=sin(ga);float a=(ga+atan(r.x*cg-r.z*sg,r.x*sg+r.z*cg))/1.5708;vec3 him=texture2D(fern,vec2(a,1.-(w-K)/HOEHE),-.6).rgb;float t=auge.y/max(-r.y,.0005);vec2 p=auge.xz+r.xz*t;vec3 bo=texture2D(boden,p*.21).rgb;vec3 b2=texture2D(boden,p*.037).rgb;bo=bo*.62+b2*.38;float e=t*l;bo=mix(bo,dunst,1.-exp(-e*.0035));c.rgb=mix(bo,him,smoothstep(K-.004,K,w));gl_FragColor=vec4(c.rgb,1.);}'.replace('HOEHE','hoehe').replace('uniform float hz;','uniform float hz,hoehe;'));
PM=prog('attribute vec3 o;attribute vec2 t;attribute vec3 c;uniform mat4 m;uniform vec3 schub;uniform vec3 auge;varying vec2 u;varying vec3 k;varying float e;void main(){vec3 p=o+schub;u=t;k=c;e=distance(p,auge);gl_Position=m*vec4(p,1.);}',
'varying vec2 u;varying vec3 k;varying float e;uniform sampler2D b;uniform vec3 dunst;uniform float dichte;void main(){vec4 c=texture2D(b,u);if(c.a<.08)discard;c.rgb*=k;c.rgb=mix(c.rgb,dunst*c.a,1.-exp(-e*dichte));gl_FragColor=c;}');
PB=prog('attribute vec2 q;uniform vec4 ziel,quelle;uniform float dreh,seite;varying vec2 u;varying float z;void main(){z=q.x;vec2 p=ziel.xy+q*ziel.zw;u=quelle.xy+vec2(q.x*.5+.5,.5-q.y*.5)*quelle.zw;gl_Position=vec4(p,0.,1.);}',// Fell (Mitte) und Ärmel (außen) werden umgefärbt: fell = [Grundhelligkeit, Verstärkung, wie stark], jacke = Farbe, w = wie stark
 'varying vec2 u;varying float z;uniform sampler2D b;uniform vec3 fell;uniform vec4 jacke;void main(){vec4 c=texture2D(b,u);if(c.a>.01){vec3 f=c.rgb/c.a;float l=dot(f,vec3(.35,.45,.2)),m=max(f.r,.01);if(abs(z)<.42){float s=smoothstep(.10,.38,(f.r-f.b)/m)*smoothstep(.04,.13,l)*fell.z;f=mix(f,vec3(fell.x+fell.y*l)*vec3(1.,.99,.97),s);}else{float s=smoothstep(.3,.55,(f.r-f.g)/m)*jacke.w;f=mix(f,jacke.rgb*(.25+1.05*m),s);}c.rgb=clamp(f,0.,1.)*c.a;}gl_FragColor=c;}');
AN=gl.getExtension('EXT_texture_filter_anisotropic');
viereck=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,viereck);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);

pfBuf=gl.createBuffer();dynBuf=gl.createBuffer();wegBuf=gl.createBuffer();
const fl=(r,g,b,a)=>{const z=document.createElement('canvas');z.width=z.height=2;const c=z.getContext('2d');c.fillStyle='rgba('+[r,g,b,a]+')';c.fillRect(0,0,2,2);return textur(z,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,false)};B.weiss=fl(255,255,255,1);B.halb=fl(255,255,255,.6);
 {const z=document.createElement('canvas');z.width=z.height=512;const c=z.getContext('2d');c.textAlign='center';c.textBaseline='middle';for(let i=0;i<16;i++){const x=i%4*128+64,y=Math.floor(i/4)*128+64;c.fillStyle='#fff';c.beginPath();c.arc(x,y,58,0,7);c.fill();c.lineWidth=7;c.strokeStyle='#14243a';c.stroke();c.fillStyle='#14243a';c.font='700 '+(i==15?46:70)+'px "Trebuchet MS",sans-serif';c.fillText(i==15?'Ziel':i+1,x,y+4)}B.zahlen=textur(z,gl.CLAMP_TO_EDGE,gl.CLAMP_TO_EDGE,true);B.voll=fl(255,255,255,.72)}}
function textur(q,wx,wy,mip){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,q);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wx);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wy);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip){gl.generateMipmap(gl.TEXTURE_2D);if(AN)gl.texParameterf(gl.TEXTURE_2D,AN.TEXTURE_MAX_ANISOTROPY_EXT,8)}return t}
function groesse(){const k=cv.getBoundingClientRect();W=Math.max(1,k.width);H=Math.max(1,k.height);let D=Math.min(2,devicePixelRatio||1);if(W*D>1700)D=1700/W;const b=Math.round(W*D),h=Math.round(H*D);if(cv.width!==b||cv.height!==h){cv.width=b;cv.height=h}}
// ---------- Formen ----------
const ROT=[.82,.12,.13],WEI=[.97,.97,.95],BLA=[.1,.3,.72],GEL=[.98,.8,.16],GRU=[.12,.5,.28],HOLZ=[.6,.42,.26],ORA=[.96,.5,.1],LIL=[.5,.24,.68];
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
function szeneWeg(){if(szene)for(const n of szene.alle)gl.deleteBuffer(n.b);szene=null}
let szene=null;
function szeneBauen(w){szeneWeg();
 const farb=new Netz,schild=new Netz,zahl=(o,l,y,v,g,n)=>{const i=(n-1)%4,j=Math.floor((n-1)/4),q=[i/4,j/4,(i+1)/4,(j+1)/4];schild.flaeche(lage(o,l-g,y-g,v),lage(o,l+g,y-g,v),lage(o,l+g,y+g,v),lage(o,l-g,y+g,v),WEI,1,q)},hecke=new Netz,mauer=new Netz,blume=new Netz,schatten=new Netz,lose=[],PAAR=[[ROT,WEI],[BLA,WEI],[GRU,WEI],[ORA,WEI],[LIL,WEI],[BLA,GEL],[ROT,GEL]],V=1.85;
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
 const zf=ORT[ort].zaun,pfl=[],kante=(ax,ay,bx,by,nx,ny)=>{const l=Math.hypot(bx-ax,by-ay),n=Math.round(l/3);for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,A=[ax+(bx-ax)*t,ay+(by-ay)*t],E=[ax+(bx-ax)*u,ay+(by-ay)*u];farb.kasten({x:A[0],y:A[1],a:0},[0,.12],1.25,.12,0,zf);for(const y of[.6,1.15])farb.stange([A[0],y,A[1]],[E[0],y,E[1]],.05,[zf]);
   if(ort=='turnier'){if(i%2==0)pfl.push(['busch',A[0]+nx*1.4,A[1]+ny*1.4,2.9,.95]);if(i%6==2)pfl.push(['baum'+(i%12==2?0:1),A[0]+nx*(9+Math.random()*8),A[1]+ny*(9+Math.random()*8),7,7])}
   if(ort=='strand')pfl.push(['gras',A[0]+nx*(1.5+Math.random()*7),A[1]+ny*(1.5+Math.random()*7),1.8+Math.random()*1.6,.9+Math.random()*.6]);
   if(ort=='winter')for(let k=0;k<2;k++){const g=4+Math.random()*4.5;pfl.push(['tanne',A[0]+nx*(3+Math.random()*16)+Math.random()*2,A[1]+ny*(3+Math.random()*16)+Math.random()*2,g*.5,g])}}};
 kante(x0,y0,x1,y0,0,-1);kante(x1,y0,x1,y1,1,0);kante(x1,y1,x0,y1,0,1);kante(x0,y1,x0,y0,-1,0);
 const s={farb:farb.fertig(),hecke:hecke.fertig(),mauer:mauer.fertig(),blume:blume.fertig(),schatten:schatten.fertig(),schild:schild.fertig(),tor:tor.fertig(),lose,pfl};s.alle=[s.farb,s.hecke,s.mauer,s.blume,s.schatten,s.schild,s.tor,...lose];szene=s}
function netz(n,t,schub){if(!n.n)return;gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform3fv(PM.u.schub,schub||[0,0,0]);gl.bindBuffer(gl.ARRAY_BUFFER,n.b);const a=['o','t','c'].map(k=>gl.getAttribLocation(PM.p,k));gl.enableVertexAttribArray(a[0]);gl.enableVertexAttribArray(a[1]);gl.enableVertexAttribArray(a[2]);gl.vertexAttribPointer(a[0],3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(a[1],2,gl.FLOAT,false,32,12);gl.vertexAttribPointer(a[2],3,gl.FLOAT,false,32,20);gl.drawArrays(gl.TRIANGLES,0,n.n)}
const eben=(P)=>{gl.bindBuffer(gl.ARRAY_BUFFER,viereck);for(let i=0;i<3;i++)gl.disableVertexAttribArray(i);const q=gl.getAttribLocation(P.p,'q');gl.enableVertexAttribArray(q);gl.vertexAttribPointer(q,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
// Wegmarkierung und Absprungstelle, laufend neu
let wegFuer=null,wegN=0;
function dyn(N,t){gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(N.d),gl.DYNAMIC_DRAW);netz({b:dynBuf,n:N.n},t)}
const FW={turnier:[.12,.42,.95],strand:[.08,.4,.9],winter:[.1,.42,.95]};
function weg(){if(wegFuer!==st.weg){wegFuer=st.weg;const N=new Netz,P=st.weg.P,f=FW[ort];for(let i=5;i<P.length-3;i+=5){const[x,y,a]=P[i],q=(l,v)=>[x+Math.cos(a)*l+Math.sin(a)*v,.012,y-Math.sin(a)*l+Math.cos(a)*v];
   for(const s of[-1,1])N.flaeche(q(s*.62,-.5),q(s*.62,-.1),q(0,.55),q(0,.1),f,1);const e=P[Math.min(P.length-1,i+3)],g=(p,l)=>[p[0]+Math.cos(p[2])*l,.012,p[1]-Math.sin(p[2])*l];for(const s of[-1.45,1.45])N.flaeche(g(P[i],s-.08),g(P[i],s+.08),g(e,s+.08),g(e,s-.08),f,1)}
  gl.bindBuffer(gl.ARRAY_BUFFER,wegBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(N.d),gl.STATIC_DRAW);wegN=N.n}
 if(!st.aus)netz({b:wegBuf,n:wegN},B.voll);
 const o=R.zielVon(st);if(st.stufe!=='schwer'&&!o.ziel&&!st.luft){const d=R.idealAb(st,o)-.9,N=new Netz,c=Math.cos(o.a),s=Math.sin(o.a),q=(l,v)=>[o.x+c*l+s*v,.014,o.y-s*l+c*v];N.flaeche(q(-1.6,-d-.16),q(1.6,-d-.16),q(1.6,-d+.16),q(-1.6,-d+.16),[1,.76,.08],1);dyn(N,B.weiss)}}
function marke(auge,r0){const o=R.zielVon(st),e=Math.hypot(o.x-auge[0],o.y-auge[2]);if(st.aus||e<7)return;const g=Math.max(.45,e*.02),y=(o.ziel?5.4:2.75)+g,n=o.ziel?16:o.nr,i=(n-1)%4,j=Math.floor((n-1)/4),N=new Netz,q=(l,h)=>[o.x+r0[0]*l,h,o.y+r0[2]*l];N.flaeche(q(-g,y-g),q(g,y-g),q(g,y+g),q(-g,y+g),[1,.84,.3],1,[i/4,j/4,(i+1)/4,(j+1)/4]);gl.disable(gl.DEPTH_TEST);dyn(N,B.zahlen)}
let vorA=0,kopfHub=0,neig=0,wack=0;                 // Nachlauf der Kamera, Kopfhöhe, Neigung, Rütteln
function zeichne(jetzt,dt){gl.viewport(0,0,cv.width,cv.height);const w=st,p=[st.x,st.y,st.a];
 vorA+=(st.om*.3-vorA)*Math.min(1,dt*6);const bl=st.a+vorA,kurve=st.om*.75;neig+=(kurve*.10-neig)*Math.min(1,dt*5);
 const f=st.luft?{h:st.z,u:Math.min(.99,Math.max(0,.5-st.luft.vz/9.2))}:null,ph=st.phase,gang=f?0:Math.min(1,st.v/6);const wipp=Math.sin(ph*6.283)*.075*gang,hoehe=AUGE+wipp+(f?f.h*.92:0);
 const zielHub=f?(1-2*f.u)*1.0:st.scheu>0?1.5:0;kopfHub+=(zielHub-kopfHub)*Math.min(1,dt*12);wack*=Math.exp(-dt*7);
 const nick=-.02+kopfHub*.05+Math.cos(ph*6.283)*.006*gang+Math.sin(jetzt*70)*wack*.012,ga=bl;
 const cn=Math.cos(nick),sn=Math.sin(nick),cr=Math.cos(neig),sr=Math.sin(neig),sa=Math.sin(ga),ca=Math.cos(ga);
 const vor=[sa*cn,sn,ca*cn],r0=[ca,0,-sa],o0=[-sa*sn,cn,-ca*sn],re=r0.map((v,i)=>v*cr-o0[i]*sr),ob=r0.map((v,i)=>v*sr+o0[i]*cr);
 const auge=[p[0],hoehe,p[1]],br=.80*Math.max(1,W/H/1.75),fx=br,fy=br*H/W,hz=.30;
 const O=ORT[ort];gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(PH.p);let u=PH.u;gl.uniform3fv(u.vor,vor);gl.uniform3fv(u.re,re);gl.uniform3fv(u.ob,ob);gl.uniform3fv(u.auge,auge);gl.uniform3fv(u.dunst,O.dunst);gl.uniform2f(u.f,fx,fy);gl.uniform1f(u.hz,hz);gl.uniform1f(u.ga,ga);gl.uniform1f(u.hoehe,O.fern);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B['boden_'+ort]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,B['fern_'+ort]);gl.uniform1i(u.fern,0);gl.uniform1i(u.boden,1);eben(PH);
 // Kameramatrix
 const n=.25,fe=260,A=(fe+n)/(fe-n),Bz=-2*fe*n/(fe-n),d=v=>-(v[0]*auge[0]+v[1]*auge[1]+v[2]*auge[2]),dv=d(vor),dr=d(re),dobe=d(ob),m=new Float32Array(16);
 for(let i=0;i<4;i++){const R=i<3?re[i]:dr,U=i<3?ob[i]:dobe,Vv=i<3?vor[i]:dv;m[i*4]=R/fx;m[i*4+1]=U/fy+hz*Vv;m[i*4+2]=A*Vv+(i==3?Bz:0);m[i*4+3]=Vv}
 gl.useProgram(PM.p);u=PM.u;gl.uniformMatrix4fv(u.m,false,m);gl.uniform3fv(u.auge,auge);gl.uniform3fv(u.dunst,O.dunst);gl.uniform1f(u.dichte,O.dichte);gl.uniform1i(u.b,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clear(gl.DEPTH_BUFFER_BIT);
 netz(szene.schatten,B.halb);weg(auge);gl.enable(gl.DEPTH_TEST);netz(szene.farb,B.weiss);if(st.nr>=st.hs.length)netz(szene.tor,B.weiss);netz(szene.hecke,B.hecke);netz(szene.mauer,B.mauer);
 szene.lose.forEach((l,i)=>{const o=w.hs[i],t=o.fall<0?0:st.t-o.fall,g=o.art=='mauer'?o.h-.2:o.art=='kreuz'?.12:o.h-.06,y=-Math.min(g,4.9*t*t),v=o.fall<0?0:Math.min(.75,t*1.5);netz(l,B.weiss,[Math.sin(o.a)*v,y,Math.cos(o.a)*v])});
 // Pflanzen, von hinten nach vorn
 const L=[];for(const q of szene.pfl){const e=(q[1]-auge[0])*vor[0]+(q[2]-auge[2])*vor[2];if(e>.5&&e<150)L.push([e,q])}L.sort((a,b)=>b[0]-a[0]);const D=[];const grp=[];
 for(const[,q]of L){const b=q[3]/2,x=r0[0]*b,z=r0[2]*b,h=q[4],y=-.04*h,a=[q[1]-x,q[2]-z],c=[q[1]+x,q[2]+z];if(!grp.length||grp[grp.length-1][0]!=q[0])grp.push([q[0],D.length/8,0]);grp[grp.length-1][2]+=6;for(const[g,hh,uu,vv]of[[a,y,0,1],[c,y,1,1],[c,h,1,0],[a,y,0,1],[c,h,1,0],[a,h,0,0]])D.push(g[0],hh,g[1],uu,vv,1,1,1)}
 gl.bindBuffer(gl.ARRAY_BUFFER,pfBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.DYNAMIC_DRAW);const at=['o','t','c'].map(k=>gl.getAttribLocation(PM.p,k));gl.uniform3f(u.schub,0,0,0);gl.vertexAttribPointer(at[0],3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(at[1],2,gl.FLOAT,false,32,12);gl.vertexAttribPointer(at[2],3,gl.FLOAT,false,32,20);gl.depthMask(false);
 for(const[k,a,z]of grp){gl.bindTexture(gl.TEXTURE_2D,B[k]);gl.drawArrays(gl.TRIANGLES,a,z)}gl.depthMask(true);netz(szene.blume,B.blumen);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);netz(szene.schild,B.zahlen);gl.disable(gl.CULL_FACE);marke(auge,r0);
 // Pferdekopf
 gl.disable(gl.DEPTH_TEST);gl.useProgram(PB.p);gl.bindTexture(gl.TEXTURE_2D,B.sicht);gl.uniform1i(PB.u.b,0);
 const i=f?[1,2,3,3,2,2][Math.min(5,Math.floor(f.u*6))]:st.v<.15?1:Math.floor(((ph%1)+1)%1*12),hh=Math.min(W*.47,H*.72)/H*(1+kopfHub*.10),bb=1.02;
 gl.uniform4f(PB.u.ziel,-neig*.55,-1+hh-.012+Math.min(0,kopfHub)*.02,bb,hh);gl.uniform4f(PB.u.quelle,(i%3)/3,Math.floor(i/3)/4+.0008,1/3,1/4-.0016);gl.uniform3fv(PB.u.fell,FELL[aussehen.pferd]||FELL.fuchs);gl.uniform4fv(PB.u.jacke,JACKE[aussehen.reiterin]||JACKE.rot);eben(PB)}
// ---------- Laden ----------
// Nur die Bilder des gewählten Orts; beim Wechsel werden die des alten freigegeben. Während des Ritts wird nichts nachgeladen.
function laden(neuerOrt){
 if(!gl){gl=cv.getContext('webgl',{alpha:false,antialias:true});if(!gl)return Promise.reject(new Error('kein WebGL'));
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();tot=true});
  cv.addEventListener('webglcontextrestored',()=>{aufbauen();laden(ort).then(()=>{tot=false;if(st)szeneBauen(st)},()=>{})});aufbauen()}
 ort=ORT[neuerOrt]?neuerOrt:'turnier';const nr=++auftrag,brauche=IMMER.concat(BEDARF[ort]);
 Object.keys(BEDARF).forEach(o=>BEDARF[o].forEach(k=>{if(o!==ort&&B[k]){gl.deleteTexture(B[k]);delete B[k]}}));
 return Promise.all(brauche.filter(k=>!B[k]).map(k=>new Promise((g,s)=>{const i=new Image();i.onload=()=>{if(nr===auftrag&&!B[k]){const M=gl.MIRRORED_REPEAT,K=gl.CLAMP_TO_EDGE,Q=gl.REPEAT;B[k]=k.startsWith('fern')?textur(i,M,K,true):k.startsWith('boden')||k==='hecke'||k==='mauer'?textur(i,Q,Q,true):textur(i,K,K,k!=='sicht')}g()};i.onerror=()=>s(new Error(k));i.src='bilder/ritt-'+k+'.webp'+V_})))}
function freigeben(){st=null;auftrag++;if(!gl)return;szeneWeg();IMMER.concat(...Object.keys(BEDARF).map(o=>BEDARF[o])).forEach(k=>{if(B[k]){gl.deleteTexture(B[k]);delete B[k]}})}
wurzel.RittBild={laden,freigeben,groesse,
 neu:(stand,wahl)=>{st=stand;aussehen=wahl;kopfHub=neig=wack=vorA=0;wegFuer=null;szeneBauen(st)},
 zeichne:(t,dt)=>{if(!tot&&gl&&st&&szene)zeichne(t,dt)},
 ruettle:s=>{wack=s},fehler:()=>gl?gl.getError():-1,geladen:()=>Object.keys(B)};
})(this);
