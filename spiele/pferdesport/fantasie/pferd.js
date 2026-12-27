// Das Fantasiepferd: Körper mit Gelenken, Fellzeichnungen, Mähne, Schweif, Hörner, Flügel, Sättel und alle Bewegungen.
// Stall und Welt benutzen dasselbe Pferd, darum sieht es überall gleich aus. Blick nach -z, Maße in Metern.
(function (w) {
  'use strict';
  const T = w.THREE, F = w.PferdForm, KN = F.knochen;
  const F0 = c => new T.Color(c);
  const auspacken = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
  let saat = 7; const rnd = () => (saat = saat * 16807 % 2147483647) / 2147483647, um = (a, b) => a + (b - a) * rnd();
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v, misch = (a, b, t) => a + (b - a) * t, sanft = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const KP = F.kopf, amKopf = (x, l, p) => new T.Vector3(x, KP.A[0] + KP.D[0] * l + KP.P[0] * p, -(KP.A[1] + KP.D[1] * l + KP.P[1] * p));

  // ---------- Auswahl im Stall ----------
  const WAHL = {
    fell: [['Nachtschwarz', '#1a191e'], ['Rabenblau', '#1d2b4a'], ['Schimmel', '#ddd9d2'], ['Perle', '#cbb497'], ['Fuchs', '#8d431d'], ['Kastanie', '#4c2516'], ['Goldfalbe', '#b98742'], ['Nebelgrau', '#6d747d'], ['Tannengrün', '#1f4a3b'], ['Weinrot', '#5e1723'], ['Amethyst', '#46336c'], ['Eisblau', '#7ba2ba']],
    muster: [['seide', 'Seide'], ['apfel', 'Äpfel'], ['schecke', 'Schecke'], ['flamme', 'Streifen'], ['sterne', 'Sternenhimmel'], ['runen', 'Lichtlinien'], ['nord', 'Nordlicht'], ['schuppen', 'Drachenschuppen']],
    abz: [['ohne', 'Ohne'], ['stern', 'Stern'], ['blesse', 'Blesse'], ['mond', 'Mond']],
    auge: [['Braun', '#3a1c0c'], ['Bernstein', '#c47a12'], ['Eis', '#6fb4d8'], ['Smaragd', '#1f9a62'], ['Violett', '#7a4fc4'], ['Glut', '#d8401a']],
    maehne: [['wallend', 'Wallend'], ['sturm', 'Sturmwehen'], ['zopf', 'Zöpfe'], ['kamm', 'Kurzer Kamm'], ['feuer', 'Flammen']],
    schweif: [['wallend', 'Wallend'], ['hoch', 'Hochgebunden'], ['zopf', 'Zopf'], ['pfau', 'Prachtfedern'], ['feuer', 'Flammen']],
    haar: [['Schwarz', '#131216'], ['Silber', '#b9bfc8'], ['Elfenbein', '#e6d9bd'], ['Gold', '#c08a32'], ['Kupfer', '#a04a1c'], ['Mitternacht', '#1f3468'], ['Türkis', '#1c8a92'], ['Smaragd', '#1d7a4c'], ['Violett', '#6a3aa6'], ['Purpur', '#96205c'], ['Glutrot', '#c23315'], ['Eisweiß', '#cfe6f2']],
    horn: [['ohne', 'Ohne'], ['spirale', 'Einhorn'], ['widder', 'Widder'], ['geweih', 'Geweih'], ['sichel', 'Mondhörner'], ['kristall', 'Kristallkrone']],
    hfarbe: [['Perlmutt', '#e9dfd0', .15, .25, 0], ['Gold', '#d9a441', 1, .28, 0], ['Silber', '#d5dbe2', 1, .22, 0], ['Obsidian', '#1b1a22', .5, .15, 0], ['Eiskristall', '#8fd0ea', .2, .08, .35], ['Glut', '#e2541a', .2, .3, .5], ['Amethyst', '#8a55d0', .25, .1, .35]],
    fluegel: [['ohne', 'Ohne'], ['feder', 'Federn'], ['drache', 'Drache'], ['licht', 'Licht']],
    sattel: [['ohne', 'Ohne'], ['ranken', 'Waldranken'], ['krone', 'Königlich'], ['mond', 'Mondsilber'], ['drache', 'Drachenpanzer']],
    sfarbe: [['Tannengrün', '#1d4a35'], ['Königsblau', '#1d3474'], ['Purpur', '#6e1a44'], ['Weinrot', '#6b141d'], ['Nachtblau', '#141a33'], ['Leder', '#6d3d1d'], ['Violett', '#48297c'], ['Elfenbein', '#d8c9a8']]
  };
  const farbe = (l, i) => (WAHL[l][i] || WAHL[l][0])[1];

  // ---------- Rechenbausteine der Grafikkarte ----------
  const RAUSCH = `
    float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fb(vec3 p){return vn(p)*.55+vn(p*2.13+3.1)*.29+vn(p*4.4+7.7)*.16;}
    vec2 wo(vec3 p){vec3 i=floor(p),f=fract(p);vec2 m=vec2(9.);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c),q=i+g;vec3 o=vec3(hh(q),hh(q+17.3),hh(q+41.7));float d=length(g+o-f);if(d<m.x)m=vec2(d,hh(q+5.5));}return m;}
`;
  function fellStoff(U) {
    const m = new T.MeshStandardMaterial({ roughness: .52, metalness: 0, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute float ao;varying vec3 vR;varying float vAo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(position.x,position.y,-position.z);vAo=ao;');
      s.fragmentShader = 'varying vec3 vR;varying float vAo;uniform vec3 uFell,uZeichen,uHuf;uniform float uMuster,uAbz,uT;vec3 gGlut;float gRau;\n' + RAUSCH + s.fragmentShader
        .replace('#include <color_fragment>', `
          vec3 R=vR,S=vec3(abs(R.x),R.yz);vec2 kq=vec2(R.y-${KP.A[0]},R.z-${KP.A[1]});float kl=dot(kq,vec2(${KP.D[0]},${KP.D[1]})),kp=dot(kq,vec2(${KP.P[0]},${KP.P[1]}));
          float istKopf=step(1.02,R.z)*step(1.4,R.y),bein=smoothstep(.72,.34,R.y),oben=smoothstep(1.0,1.5,R.y);gGlut=vec3(0.);gRau=.52;
          vec3 F=uFell;float mu=uMuster;
          if(mu<.5){F=mix(F,F*.45,bein*.8);F*=.92+.16*oben;}
          else if(mu<1.5){vec2 c=wo(R*vec3(15.,14.5,14.)+fb(R*6.)*1.1);float ap=smoothstep(.66,.22,c.x)*(.55+.45*c.y),wo_=smoothstep(.55,.95,R.y)*(1.-istKopf*.8)*(.45+.55*smoothstep(.25,.6,fb(R*1.9+5.)));F=mix(F,mix(F*.78,mix(F,uZeichen,.78),ap),wo_);F=mix(F,F*.4,bein);}
          else if(mu<2.5){float g=fb(R*vec3(2.6,2.4,2.2)+vec3(3.7,1.2,8.4))+.05*vn(R*38.);F=mix(F,uZeichen,smoothstep(.50,.525,g));F=mix(F,uZeichen,smoothstep(.52,.46,R.y+.04*vn(R*20.)));}
          else if(mu<3.5){float q=fb(S*3.2),st=sin(R.z*25.+q*9.+R.y*4.)*.5+.5,wt=.62+.3*abs(R.y-1.25)/.5;float a=smoothstep(wt,wt+.10,st+.12*vn(S*14.));float sb=smoothstep(.60,.70,sin(R.y*62.+q*5.)*.5+.5)*step(.1,R.y);a=mix(a,sb,smoothstep(.86,.72,R.y));F=mix(F,uZeichen,a);}
          else if(mu<4.5){float n1=fb(R*2.6+4.),n2=fb(R*5.5+n1*3.);vec3 nb=mix(F*.55,uZeichen,smoothstep(.40,.85,n1*.6+n2*.55));F=mix(F*.7,nb,.85);vec2 a=wo(R*26.),b=wo(R*11.+3.);float fu=.6+.4*sin(uT*1.6+a.y*40.),fv=.65+.35*sin(uT*1.1+b.y*50.);float stn=smoothstep(.17,.03,a.x)*step(.45,a.y)*fu+smoothstep(.13,.015,b.x)*step(.35,b.y)*fv*1.6;gGlut=mix(vec3(1.),uZeichen*2.+.35,.35)*stn*1.1+uZeichen*uZeichen*smoothstep(.55,.85,n2)*.35;}
          else if(mu<5.5){vec3 q=S*vec3(1.6,2.1,2.1)+vec3(0.,1.3,.4);q+=.55*vec3(vn(q*1.7),vn(q*1.7+9.),vn(q*1.7+21.));float li=abs(fract(vn(q*1.5)*4.5)-.5),br=.055+.03*vn(S*4.);float da=smoothstep(.38,.60,vn(S*2.1+2.7))*smoothstep(.45,.75,R.y);float k=smoothstep(br,br*.35,li)*da,hof=smoothstep(.26,.03,li)*da;F=mix(F,F*.75,bein*.7);F=mix(F,uZeichen,k*.8);gGlut=uZeichen*(k*1.9+hof*.22)*(.72+.28*sin(uT*1.4+R.z*5.));}
          else if(mu<6.5){float a=R.z*2.4+R.y*1.3+fb(S*2.2+vec3(0.,0.,uT*.05))*3.2;vec3 dr=uZeichen.gbr*.8+uZeichen*.2;vec3 c=mix(uZeichen,dr,.5+.5*sin(a*1.9));float s1=pow(.5+.5*sin(a*3.1+uT*.25),2.2);F=mix(F*.8,c,s1*.85*(1.-bein*.6));gGlut=c*s1*.16;gRau=.36;}
          else{vec2 q=vec2(R.z,R.y+abs(R.x)*.35)*vec2(15.,19.);float re=floor(q.y);vec2 f=fract(vec2(q.x+.5*mod(re,2.),q.y))-vec2(.5,1.);float r1=length(f*vec2(1.,.92));float sch=smoothstep(.62,.50,r1);float rnd1=smoothstep(.40,.60,r1);float geb=smoothstep(.98,1.22,R.y+.14*fb(R*5.))*(1.-istKopf*smoothstep(.12,.26,kl));vec3 c=mix(uZeichen*1.1,uZeichen*.38,rnd1);c*=.8+.45*hh(vec3(floor(q.x+.5*mod(re,2.)),re,2.));F=mix(mix(F,F*.5,bein),c,geb);gRau=mix(.52,.26,geb);}
          float vorn=smoothstep(.0,-.03,kp)*istKopf;
          if(uAbz>.5&&uAbz<1.5){vec2 q=vec2(R.x,kl-.15);float a=atan(q.x,q.y),r=length(q);F=mix(F,vec3(.86),vorn*smoothstep(.004,-.004,r-.016-.020*pow(abs(cos(a*2.)),7.)));}
          else if(uAbz>1.5&&uAbz<2.5){float b=.026+.012*sin(kl*13.)+.006*vn(R*60.);F=mix(F,vec3(.86),vorn*smoothstep(b,b-.006,abs(R.x))*smoothstep(.02,.08,kl)*smoothstep(.56,.50,kl));}
          else if(uAbz>2.5){vec2 q=vec2(R.x,kl-.16);float a=length(q)-.032,b=length(q-vec2(.013,-.004))-.027;F=mix(F,vec3(.88),vorn*smoothstep(.003,-.003,max(a,-b)));}
          float maul=smoothstep(.44,.56,kl)*istKopf;F=mix(F,F*.38+vec3(.012,.01,.012),maul*.75);
          float nu=min(length(vec3(S.x-.054,kl-.575,kp+.012)*vec3(.7,1.,1.)),9.);F*=1.-istKopf*.85*smoothstep(.019,.008,nu);F*=1.-istKopf*.6*smoothstep(.0045,.0015,abs(kp-.044-.05*(kl-.52)))*smoothstep(.45,.48,kl);F*=.95+.10*vn(R*vec3(170.,45.,105.));
          float huf=smoothstep(.092,.082,R.y+.004*vn(R*50.));F=mix(F,uHuf*(.8+.3*vn(vec3(R.x*90.,R.y*20.,R.z*90.))),huf);gRau=mix(gRau,.3,huf);gGlut*=1.-huf;
          diffuseColor.rgb=F*mix(.42,1.,vAo*vAo);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRau+.05*vn(vR*vec3(60.,20.,40.));')
        .replace('#include <emissivemap_fragment>', 'float rd=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.5);totalEmissiveRadiance+=gGlut*vAo+(diffuseColor.rgb*.35+.015)*rd*vAo;');
    };
    return m;
  }
  function haarStoff(U) {
    const m = new T.MeshStandardMaterial({ roughness: .42, metalness: 0, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec4 aL;varying vec4 vL;uniform vec3 uZug;uniform float uT,uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vL=aL;float fx=aL.x*aL.x,ph=aL.z*6.283;if(aL.w<2.5){transformed+=uZug*fx;float wi=.018+.05*uWind;transformed+=vec3(sin(uT*(2.1+uWind*5.)+ph+aL.x*3.5),.4*sin(uT*(2.7+uWind*6.)+ph*1.7+aL.x*4.),.7*sin(uT*(1.8+uWind*5.5)+ph*2.3+aL.x*3.))*fx*wi;
        if(aL.w>.5&&aL.w<1.5)transformed+=vec3(sin(uT*7.+ph*3.+aL.x*6.),.5*sin(uT*9.+ph*5.+aL.x*5.),cos(uT*6.+ph*2.+aL.x*7.))*aL.x*.035;}`);
      s.fragmentShader = 'varying vec4 vL;uniform vec3 uHaar,uHaar2,uMetall;uniform float uT;float gMet;vec3 gGl;\n' + RAUSCH + s.fragmentShader
        .replace('#include <color_fragment>', `
          float t=vL.x,u=vL.y,id=vL.z;gMet=0.;gGl=vec3(0.);vec3 C;
          if(vL.w<.5){float st=vn(vec3(u*13.,id*91.,t*1.6)),fe=vn(vec3(u*30.,id*57.,t*2.));if(fe<smoothstep(.62,1.05,t)*.85)discard;C=mix(uHaar,uHaar2,smoothstep(.30,.95,t+(id-.5)*.35));C*=.50+.85*st;C*=.62+.38*smoothstep(0.,.25,t);}
          else if(vL.w<1.5){float fe=vn(vec3(u*7.,id*57.,t*4.-uT*3.));if(fe<smoothstep(.35,1.,t)*.9)discard;C=mix(uHaar,uHaar2,smoothstep(.0,.65,t))*(.6+.6*fe);gGl=C*C*(2.1-1.2*t)+C*.35;}
          else if(vL.w<2.5){float ki=smoothstep(.05,.02,abs(u-.5)),ba=.72+.28*sin((t*150.)+abs(u-.5)*46.);vec2 e=vec2((u-.5)*1.0,(t-.84)*3.4);float r=length(e);if(vn(vec3(t*70.+abs(u-.5)*22.,id*31.,0.))<smoothstep(.30,.52,abs(u-.5))*.95)discard;C=mix(uHaar,uHaar2,smoothstep(.45,.85,t))*ba;C=mix(C,uHaar2*1.25,smoothstep(.40,.36,r));C=mix(C,uHaar*.7,smoothstep(.28,.25,r));C=mix(C,vec3(.015,.02,.05),smoothstep(.17,.14,r));C=mix(C,uMetall*.6,ki*.8);gGl=uHaar2*uHaar2*smoothstep(.40,.36,r)*smoothstep(.24,.28,r)*.25;gMet=.25;}
          else if(vL.w<3.5){C=uMetall;gMet=1.;}
          else{float a=.5+.5*sin(u*6.283*2.+t*0.);C=mix(uHaar,uHaar2,smoothstep(.2,1.,t))*(.55+.6*vn(vec3(u*24.,t*60.,id*9.)));}
          diffuseColor.rgb=C;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.44,.25,gMet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMet;')
        .replace('#include <emissivemap_fragment>', 'float rd=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);totalEmissiveRadiance+=gGl+diffuseColor.rgb*rd*.35*(1.-gMet);');
    };
    return m;
  }

  // ---------- Haare als Strähnen ----------
  class Straehnen {
    constructor() { this.p = []; this.i = []; this.l = []; this.si = []; this.sw = []; this.z = 0; }
    // Band entlang einer Linie; seite(t) = Breitenrichtung, art: 0 Haar, 1 Flamme, 2 Feder, 3 Metall, 4 Zopf
    band(linie, breite, seite, gewicht, art, segmente, quer, wolb) {
      const n = segmente || 9, m = quer || 4, id = rnd(), basis = this.z;
      for (let k = 0; k <= n; k++) {
        const t = k / n, P = linie(t), S = seite(t, P), b = breite(t), Q = linie(Math.min(1, t + .02)), D = Q.clone().sub(linie(Math.max(0, t - .02))).normalize(), N = new T.Vector3().crossVectors(D, S).normalize();
        for (let j = 0; j <= m; j++) { const u = j / m, x = (u - .5) * 2, q = P.clone().addScaledVector(S, x * b).addScaledVector(N, (1 - x * x) * b * (wolb === undefined ? .45 : wolb)); this.punkt(q, t, u, id, art, gewicht); }
      }
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = basis + k * (m + 1) + j, b = a + m + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    rohr(linie, radius, gewicht, art, segmente, rund, flex) {
      const n = segmente, m = rund, basis = this.z, id = rnd();
      for (let k = 0; k <= n; k++) {
        const t = k / n, P = linie(t), D = linie(Math.min(1, t + .01)).sub(linie(Math.max(0, t - .01))).normalize(), A = new T.Vector3(1, 0, .01).cross(D).normalize(), Bv = D.clone().cross(A);
        for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, r = radius(t, a); this.punkt(P.clone().addScaledVector(A, Math.cos(a) * r).addScaledVector(Bv, Math.sin(a) * r), flex === undefined ? t : flex, j / m, id, art, gewicht); }
      }
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = basis + k * (m + 1) + j, b = a + m + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    punkt(q, t, u, id, art, g) { this.p.push(q.x, q.y, q.z); this.l.push(t, u, id, art); this.si.push(g[0], g[2], 0, 0); this.sw.push(g[1], 1 - g[1], 0, 0); this.z++; }
    fertig() {
      const g = new T.BufferGeometry(), f = (n, a, s, A) => g.setAttribute(n, new T.BufferAttribute(new (A || Float32Array)(a), s));
      f('position', this.p, 3); f('aL', this.l, 4); f('skinIndex', this.si, 4, Uint8Array); f('skinWeight', this.sw, 4); g.setIndex(this.i); g.computeVertexNormals(); return g;
    }
  }
  const KI = n => KN.indexOf(n), V = (x, y, f) => new T.Vector3(x, y, -f);
  const kammPunkt = q => { const u = klemm(q, 0, 1) * 24, i = Math.min(23, Math.floor(u)), t = u - i, a = F.kamm[i], b = F.kamm[i + 1]; return a.map((v, k) => misch(v, b[k], t)); };
  const halsGewicht = q => q < .5 ? [KI('hals1'), 1 - sanft(.36, .62, q), KI('hals2')] : q < .84 ? [KI('hals2'), sanft(.36, .62, q), KI('hals1')] : [KI('kopf'), sanft(.84, 1, q), KI('hals2')];
  const halsBreite = q => misch(.150, .070, Math.pow(q, .8));
  const zopfR = (t, a, r, n) => r * (.72 + .34 * Math.abs(Math.sin(t * n * Math.PI + (Math.cos(a) > 0 ? 0 : Math.PI / 2)))) ;
  const stirnlocke = (s, art, lang) => { for (let i = 0; i < 11; i++) { const x0 = um(-.022, .022), L = lang * um(.7, 1), ph = rnd() * 6; s.band(t => { const l = .0 + t * L; return amKopf(x0 + Math.sin(t * 4 + ph) * .012 + x0 * t * 1.4, l - .02, -.092 - .035 * Math.sin(Math.min(1, t * 1.6) * Math.PI * .7) + t * .010); }, t => .016 * (1 - t * .75), () => new T.Vector3(1, 0, 0), [KI('kopf'), 1, KI('hals2')], art, 7, 3); } };
  function faellt(q, seite, lang, extra, welle, ph) {          // Linie, die vom Kamm seitlich am Hals herabfällt
    const k = kammPunkt(q), W = halsBreite(q) + .014 + extra;
    return t => { const h = t * lang, tief = h * k[2]; return V(seite * (W * (1 - Math.exp(-tief / .05)) + .012 * t) + Math.sin(t * 7 + ph) * welle * t, k[0] + .012 * Math.sin(Math.min(1, t * 6) * Math.PI) - h, k[1] - .10 * h - .02 + Math.cos(t * 6 + ph) * welle * t); };
  }
  const zurSeite = new T.Vector3(0, .15, 1).normalize();
  const MAEHNE = {
    wallend(s) {
      for (let e = 0; e < 3; e++) for (let i = 0; i < 34; i++) { const q = klemm((i + rnd()) / 34, .02, .99), L = misch(.50, .30, q) * um(.75, 1.1), l = faellt(q, 1, L, e * .012, .022, rnd() * 6); s.band(l, t => .024 * (.55 + .45 * Math.sin(Math.min(1, t * 1.4 + .25) * Math.PI)) * (1 - t * .5), () => zurSeite, halsGewicht(q), 0, 10, 4); }
      stirnlocke(s, 0, .30);
    },
    sturm(s) {
      for (let i = 0; i < 100; i++) { const q = klemm(i / 100 + um(-.01, .01), .0, 1), k = kammPunkt(q), L = misch(.42, .62, q) * um(.65, 1.1), sx = um(-.10, .10), ph = rnd() * 6; s.band(t => V(sx * t + Math.sin(t * 5 + ph) * .025 * t, k[0] - .01 + k[2] * L * t * (1 - t * .72) + Math.sin(t * 6 + ph) * .02 * t, k[1] + k[3] * L * t * .9 - L * t * t * .45), t => .021 * (1 - t * .72), t => new T.Vector3(.55, .3, .6).normalize(), halsGewicht(q), 0, 10, 3); }
      stirnlocke(s, 0, .24);
    },
    zopf(s) {
      for (let i = 0; i < 9; i++) { const q = .06 + i * .108, L = misch(.40, .26, q), l = faellt(q, 1, L, .012, .0, 0), g = halsGewicht(q); s.rohr(l, (t, a) => zopfR(t, a, .021 * (1 - t * .35), 9), g, 4, 44, 8); s.rohr(t => l(.92 + t * .06), t => .021 * Math.sin((.2 + t * .6) * Math.PI), g, 3, 5, 9, .95); for (let j = 0; j < 4; j++) s.band(t => l(.98).add(V(um(-.004, .004), -t * .09, um(-.03, .03) * t)), t => .012 * (1 - t * .6), () => zurSeite, g, 0, 4, 3); }
      for (let i = 0; i < 60; i++) { const q = i / 60; s.band(faellt(q, 1, .10, .0, .0, 0), t => .020, () => zurSeite, halsGewicht(q), 0, 4, 3); }
      s.rohr(t => amKopf(0, t * .24 - .02, -.095 - .03 * Math.sin(Math.min(1, t * 1.6) * Math.PI * .7)), (t, a) => zopfR(t, a, .016 * (1 - t * .4), 7), [KI('kopf'), 1, KI('hals2')], 4, 34, 8);
    },
    kamm(s) {
      for (let i = 0; i < 150; i++) { const q = klemm(i / 150 + um(-.004, .004), 0, 1), k = kammPunkt(q), L = .125 * (.55 + .45 * Math.sin(q * Math.PI * .85 + .3)) * um(.9, 1.06), sx = um(-.022, .022); s.band(t => V(sx * (1 - t * .4), k[0] - .012 + k[2] * L * t, k[1] + k[3] * L * t + .012 * t * t), t => .013 * (1 - t * .35), () => new T.Vector3(.3, .4, .85).normalize(), halsGewicht(q), 0, 4, 2); }
    },
    feuer(s) {
      for (let i = 0; i < 110; i++) { const q = klemm(i / 110 + um(-.01, .01), 0, 1), k = kammPunkt(q), L = um(.18, .40), sx = um(-.05, .05); s.band(t => V(sx * t, k[0] - .015 + k[2] * L * t + .06 * t * t, k[1] + k[3] * L * t * 1.1 - .10 * t * t), t => .036 * Math.sin((.16 + t * .84) * Math.PI) + .002, t => new T.Vector3(.5 * Math.sin(i), .3, .8).normalize(), halsGewicht(q), 1, 8, 3); }
      stirnlocke(s, 1, .18);
    }
  };
  const SG = () => [KI('schweif'), 1, KI('becken')], schweifLinie = (x, L, aus, ph, welle) => t => { const b = 1 - Math.exp(-t * 3.2); return V(x[0] * (.42 + 1.0 * b * (1 - t * .25)) + Math.sin(t * 6 + ph) * welle * t, 1.425 + .02 * Math.sin(Math.min(1, t * 9) * Math.PI) + x[1] * .4 - L * Math.pow(t, 1.25), -.835 - aus * b + x[1] * b + Math.cos(t * 5 + ph) * welle * t); };
  const SCHWEIF = {
    wallend(s) { for (let i = 0; i < 120; i++) { const r = Math.sqrt(rnd()) * .10, a = rnd() * 6.283; s.band(schweifLinie([Math.cos(a) * r, Math.sin(a) * r], um(.75, 1.12), .20, rnd() * 6, .028), t => .026 * (.5 + .5 * Math.sin(Math.min(1, t + .25) * Math.PI)) * (1 - t * .45), () => new T.Vector3(Math.cos(a + 1.57), 0, Math.sin(a + 1.57)), SG(), 0, 11, 3); } },
    hoch(s) {
      const weg = t => { const b = 1 - Math.exp(-t * 4); return V(0, 1.40 + .20 * Math.sin(Math.min(1, t * 1.7) * Math.PI * .62) - 1.0 * Math.pow(t, 2.1), -.86 - .36 * b - .04 * t); };
      s.rohr(t => weg(t * .15), () => .056, SG(), 4, 10, 10, .1); s.rohr(t => weg(.10 + t * .06), t => .066 + .006 * Math.cos(t * 12), SG(), 3, 10, 16, .1);
      for (let i = 0; i < 110; i++) { const r = Math.sqrt(rnd()) * .13, a = rnd() * 6.283, ph = rnd() * 6, L = um(.8, 1); s.band(t => { const q = weg(.13 + t * .87 * L), o = Math.min(1, .25 + t * 2.2) * (1 - t * .3); return q.add(V(Math.cos(a) * r * o + Math.sin(t * 6 + ph) * .02 * t, Math.sin(a) * r * o * .6, Math.sin(a) * r * o * .7)); }, t => .024 * (1 - t * .6), () => new T.Vector3(Math.cos(a + 1.57), .2, Math.sin(a + 1.57)).normalize(), SG(), 0, 11, 3); }
    },
    zopf(s) {
      const weg = schweifLinie([0, 0], 1.02, .20, 0, 0); s.rohr(t => weg(t * .84), (t, a) => zopfR(t, a, .062 * (1 - t * .45), 12), SG(), 4, 90, 12);
      [.03, .34, .62, .84].forEach(p => s.rohr(t => weg(p * .84 + t * .035), t => .060 * (1 - p * .4) + .006 * Math.sin(t * Math.PI), SG(), 3, 5, 14, p)); 
      for (let i = 0; i < 26; i++) { const a = rnd() * 6.283; s.band(t => weg(.83 + t * .19).add(V(Math.cos(a) * .05 * Math.sin((.2 + t * .7) * Math.PI), 0, Math.sin(a) * .05 * Math.sin((.2 + t * .7) * Math.PI))), t => .018 * (1 - t * .5), () => new T.Vector3(Math.cos(a + 1.57), 0, Math.sin(a + 1.57)), [KI('schweif'), 1, KI('becken')], 0, 5, 3); }
    },
    pfau(s) {
      for (let e = 0; e < 2; e++) for (let i = 0; i < 9 - e * 2; i++) { const a = (i / (8 - e * 2) - .5) * (1.05 - e * .15), L = (1.28 - e * .30) * (1 - Math.abs(a) * .22); s.band(t => V(Math.sin(a) * t * L * .80, 1.41 + .24 * Math.sin(Math.min(1, t * 1.25) * Math.PI * .8) * (1 - Math.abs(a) * .35) - .62 * t * t * L + e * .03, -.88 - Math.cos(a) * t * L * .78), t => .022 + .070 * sanft(.35, .82, t) * (1 - sanft(.88, 1.06, t)), () => new T.Vector3(Math.cos(a), .10 * Math.sin(a), Math.sin(a) * -.6).normalize(), SG(), 2, 16, 6, .12); }
      for (let i = 0; i < 34; i++) { const r = .05, a = rnd() * 6.283; s.band(schweifLinie([Math.cos(a) * r, Math.sin(a) * r], um(.22, .4), .14, rnd() * 6, .02), t => .022 * (1 - t * .6), () => new T.Vector3(Math.cos(a + 1.57), 0, Math.sin(a + 1.57)), SG(), 0, 6, 3); }
    },
    feuer(s) { for (let i = 0; i < 95; i++) { const r = Math.sqrt(rnd()) * .11, a = rnd() * 6.283, L = um(.45, 1.0); s.band(t => { const b = 1 - Math.exp(-t * 3); return V(Math.cos(a) * r * (.3 + b), 1.40 + .10 * Math.sin(Math.min(1, t * 1.5) * Math.PI * .8) - .42 * L * t * t + Math.sin(a) * r * b, -.86 - .62 * L * t); }, t => .05 * Math.sin((.14 + t * .86) * Math.PI) + .003, () => new T.Vector3(Math.cos(a + 1.57), Math.sin(a + 1.57), .1).normalize(), SG(), 1, 9, 3); } }
  };

  // ---------- Feste Teile ----------
  function rohrGeo(linie, radius, n, m) {
    const p = [], ix = [], uv = []; let A = null;
    for (let k = 0; k <= n; k++) {
      const t = k / n, P = linie(t), D = linie(Math.min(1, t + .01)).sub(linie(Math.max(0, t - .01))).normalize();
      if (!A) A = Math.abs(D.x) < .8 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1); A = A.addScaledVector(D, -A.dot(D)).normalize(); const B = D.clone().cross(A);
      for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, r = radius(t, a); p.push(P.x + (A.x * Math.cos(a) + B.x * Math.sin(a)) * r, P.y + (A.y * Math.cos(a) + B.y * Math.sin(a)) * r, P.z + (A.z * Math.cos(a) + B.z * Math.sin(a)) * r); uv.push(j / m, t); }
    }
    for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = k * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const kurve = pts => { const c = new T.CatmullRomCurve3(pts); return t => c.getPoint(t); };
  const HORN = {
    spirale(neu) { const a = amKopf(0, .118, -.012), d = new T.Vector3(0, .86, -.51); neu(rohrGeo(t => a.clone().addScaledVector(d, t * .60), (t, w) => (.027 * Math.pow(1 - t, .85) + .0012) * (1 + .13 * Math.sin(w * 2 + t * 58)), 150, 18)); },
    widder(neu) { for (const s of [1, -1]) { const c = amKopf(s * .075, .045, .0); neu(rohrGeo(t => { const a = 1.35 + t * 5.0, r = .135 - .055 * t; return new T.Vector3(c.x + s * (.005 + t * .115 - .06 * Math.exp(-t * 9)), c.y + Math.sin(a) * r - .125, c.z + .075 - Math.cos(a) * -r * -1); }, (t, w) => (.040 * Math.pow(1 - t, .7) + .003) * (1 + .09 * Math.sin(t * 95) * (1 - t)), 120, 16)); } },
    geweih(neu) {
      for (const s of [1, -1]) { const a = amKopf(s * .038, .045, -.078), P = (x, y, f) => a.clone().add(V(s * x, y, f));
        const st = kurve([P(0, -.02, 0), P(.07, .13, -.07), P(.20, .30, -.14), P(.27, .50, -.08), P(.22, .68, .04)]); neu(rohrGeo(st, (t, w) => (.021 * Math.pow(1 - t, .6) + .003) * (1 + .06 * Math.sin(w * 3 + t * 20)), 40, 10));
        [[.16, [.04, .11, .17]], [.40, [.12, .17, .16]], [.62, [.14, .13, -.13]], [.80, [-.10, .14, .02]]].forEach(([t0, d]) => { const o = st(t0); neu(rohrGeo(kurve([o, o.clone().add(V(s * d[0] * .5, d[1] * .3, d[2] * .6)), o.clone().add(V(s * d[0], d[1], d[2]))]), t => (.014 - t0 * .005) * Math.pow(1 - t, .7) + .002, 14, 8)); }); }
    },
    sichel(neu) { for (const s of [1, -1]) { const a = amKopf(s * .034, .05, -.075); neu(rohrGeo(kurve([a, a.clone().add(V(s * .10, .07, -.02)), a.clone().add(V(s * .16, .22, -.03)), a.clone().add(V(s * .115, .37, .02)), a.clone().add(V(s * .03, .46, .08))]), (t, w) => .025 * Math.pow(Math.sin((.22 + t * .78) * Math.PI), .8) + .0015, 60, 14)); } },
    kristall(neu) { [[0, .09, .40, .034, 0], [.034, .06, .29, .025, .28], [-.034, .06, .29, .025, -.28], [.058, .035, .19, .019, .62], [-.058, .035, .19, .019, -.62], [.018, .13, .15, .015, .12], [-.018, .13, .15, .015, -.12]].forEach(([x, l, h, r, n]) => { const a = amKopf(x, l, -.066), d = new T.Vector3(Math.sin(n), .9 * Math.cos(n), -.38).normalize(); let g = rohrGeo(t => a.clone().addScaledVector(d, t * h), t => t < .72 ? r * (.82 + t * .3) : r * 1.036 * (1 - t) / .28 + .0004, 25, 6).toNonIndexed(); g.computeVertexNormals(); neu(g); }); }
  };
  // Haut unter dem Sattel
  const haut = (f, wi) => { const t = F.tafel, a = klemm((f + .62) / 1.24, 0, 1) * (t.af - 1), b = klemm((wi / Math.PI + 1) / 2, 0, 1) * (t.aw - 1), i = Math.min(t.af - 2, Math.floor(a)), j = Math.min(t.aw - 2, Math.floor(b)), u = a - i, v = b - j, q = (m, n) => t.d[m * t.aw + n] / 10000; return misch(misch(q(i, j), q(i, j + 1), v), misch(q(i + 1, j), q(i + 1, j + 1), v), u); };
  const aufHaut = (f, wi, o) => { const r = haut(f, wi) + o; return new T.Vector3(Math.sin(wi) * r, 1.18 + Math.cos(wi) * r, -f); };
  function tuch(nu, nv, fn) {
    const p = [], uv = [], ix = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv * 2 - 1); p.push(q.x, q.y, q.z); uv.push(i / nu, j / nv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function stoffBild(art, grund, metall) {           // u = vorn/hinten, v = rechts/links
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'), dunkel = '#' + F0(grund).multiplyScalar(.55).getHexString(), hell = '#' + F0(grund).lerp(F0('#ffffff'), .22).getHexString();
    g.fillStyle = grund; g.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)'; g.fillRect(rnd() * 512, rnd() * 1024, 1.5, 7); }
    const rahmen = (r, b, f) => { g.strokeStyle = f; g.lineWidth = b; g.strokeRect(r, r, 512 - 2 * r, 1024 - 2 * r); };
    rahmen(9, 18, metall); rahmen(26, 5, dunkel); rahmen(62, 4, metall);
    g.lineCap = 'round';
    const rund = f => { for (let y = 45; y < 1000; y += 47) { f(44, y); f(468, y); } for (let x = 91; x < 440; x += 47) { f(x, 44); f(x, 980); } };
    if (art === 'ranken') {
      rund((x, y) => { g.fillStyle = metall; g.beginPath(); g.ellipse(x, y, 5, 13, .7, 0, 7); g.fill(); });
      for (const o of [0, 1]) for (let k = 0; k < 4; k++) { const x0 = 120 + k * 90, yb = o ? 930 : 94, r = o ? -1 : 1; g.strokeStyle = metall; g.lineWidth = 5; g.beginPath(); for (let t = 0; t <= 1; t += .02) { const x = x0 + Math.sin(t * 9 + k) * 26 * (1 - t * .3), y = yb + r * t * 270; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); for (let t = .08; t < 1; t += .13) { const x = x0 + Math.sin(t * 9 + k) * 26 * (1 - t * .3), y = yb + r * t * 270, q = Math.floor(t * 7.7) % 2 ? 1 : -1; g.fillStyle = q > 0 ? hell : metall; g.beginPath(); g.ellipse(x + q * 17, y, 7, 18, q * r * .9, 0, 7); g.fill(); } }
    } else if (art === 'krone') {
      rund((x, y) => { g.fillStyle = metall; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 9, y); g.lineTo(x, y + 14); g.lineTo(x - 9, y); g.fill(); });
      for (let y = 100; y < 960; y += 74) for (let x = 105 + (Math.round((y - 100) / 74) % 2) * 37; x < 430; x += 74) { g.strokeStyle = metall; g.fillStyle = metall; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2); g.beginPath(); g.ellipse(0, -12, 4, 11, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, 25, 0, 7); g.globalAlpha = .4; g.stroke(); g.globalAlpha = 1; }
    } else if (art === 'mond') {
      rund((x, y) => { g.fillStyle = metall; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = grund; g.beginPath(); g.arc(x + 5, y - 2, 8, 0, 7); g.fill(); });
      for (let i = 0; i < 260; i++) { g.fillStyle = metall; g.globalAlpha = .3 + rnd() * .7; g.beginPath(); g.arc(80 + rnd() * 352, 80 + rnd() * 864, .8 + Math.pow(rnd(), 4) * 5, 0, 7); g.fill(); } g.globalAlpha = 1;
      for (const y of [215, 809]) { g.fillStyle = metall; g.beginPath(); g.arc(256, y, 74, 0, 7); g.fill(); g.fillStyle = grund; g.beginPath(); g.arc(286, y, 62, 0, 7); g.fill(); g.strokeStyle = metall; g.lineWidth = 3; g.beginPath(); g.arc(256, y, 96, 0, 7); g.stroke(); }
    } else {
      for (let y = 980, r = 0; y > 40; y -= 36, r++) for (let x = 75 + (r % 2) * 26; x < 445; x += 52) { const l = g.createLinearGradient(0, y - 26, 0, y + 26); l.addColorStop(0, dunkel); l.addColorStop(.8, hell); l.addColorStop(1, metall); g.fillStyle = l; g.beginPath(); g.moveTo(x - 27, y - 22); g.quadraticCurveTo(x - 26, y + 10, x, y + 28); g.quadraticCurveTo(x + 26, y + 10, x + 27, y - 22); g.fill(); }
      rund((x, y) => { g.fillStyle = metall; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const SMETALL = { ranken: '#c9983f', krone: '#e0ad45', mond: '#cfd6df', drache: '#8d8a88' };
  function sattel(art, grund, neu) {
    const me = SMETALL[art], metall = new T.MeshStandardMaterial({ color: me, metalness: 1, roughness: .27, side: T.DoubleSide }), bild = stoffBild(art, grund, me);
    const decke = new T.MeshStandardMaterial({ map: bild, roughness: .74, side: T.DoubleSide }), leder = new T.MeshStandardMaterial({ color: F0(grund).multiplyScalar(art === 'krone' ? .8 : .42), roughness: .38, side: T.DoubleSide });
    const stein = new T.MeshPhysicalMaterial({ color: { ranken: '#2fbf7a', krone: '#c21f3d', mond: '#7fc4ff', drache: '#ff6a1f' }[art], roughness: .06, metalness: .1, clearcoat: 1, emissive: { ranken: '#0c5a34', krone: '#5a0a18', mond: '#1c5a9a', drache: '#a02a00' }[art], emissiveIntensity: .7 });
    const lang = { ranken: u => 1.45 + .42 * Math.sin(u * Math.PI), krone: u => 1.72 + .10 * Math.cos(u * Math.PI * 6), mond: u => 1.40 + .48 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2))), drache: u => 1.35 + .40 * (1 - Math.abs(((u * 3) % 1) * 2 - 1)) + .12 * Math.sin(u * Math.PI) }[art];
    const vo = .185, hi = -.47;
    neu(tuch(48, 60, (u, v) => aufHaut(misch(hi, vo, u), v * lang(u), .013 + .004 * Math.sin(u * 40 + v * 9) * Math.pow(Math.abs(v), 3))), decke);
    // Rand als Kordel
    for (const s of [1, -1]) neu(rohrGeo(t => aufHaut(misch(hi, vo, t), s * lang(t), .015), (t, a) => .0065 * (1 + .25 * Math.sin(a * 2 + t * 260)), 120, 6), metall);
    // Sitz
    const sitzO = (u, v) => { const q = Math.abs(v); return .032 + .030 * Math.sin(Math.PI * klemm(q, 0, 1)) * (1 - q * .4) + (.115 * Math.exp(-Math.pow((u - 1) / .13, 2)) + (art === 'krone' ? .24 : art === 'mond' ? .13 : .17) * Math.exp(-Math.pow(u / .13, 2))) * Math.pow(Math.cos(klemm(q * 1.12, 0, 1) * Math.PI / 2), .8) - .02 * sanft(.8, 1, q); };
    neu(tuch(40, 32, (u, v) => aufHaut(misch(-.36, .125, u) , v * (.98 - .22 * Math.sin(u * Math.PI)), sitzO(u, v))), leder);
    for (const e of [0, 1]) neu(rohrGeo(t => { const v = t * 2 - 1; return aufHaut(e ? .127 : -.362, v * .98, sitzO(e, v) + .004); }, (t, a) => .010 * (1 + .18 * Math.sin(a * 2 + t * 150)), 70, 8), metall);
    // Blätter und Bügel
    for (const s of [1, -1]) {
      neu(tuch(18, 16, (u, v) => { const h = (v + 1) / 2; return aufHaut(misch(-.20 + .10 * h * h, .12 + .035 * Math.sin(h * Math.PI), u), s * misch(.62, 1.62 - .30 * Math.pow(Math.abs(u * 2 - 1), 3), h), .030 + .008 * Math.sin(u * Math.PI)); }), leder);
      neu(rohrGeo(t => { const h = 1.15 + t * .62; return aufHaut(-.02, s * Math.min(1.68, h), .045 + .03 * t).add(new T.Vector3(0, -.10 * t, 0)); }, (t, a) => .011, 12, 6), leder);
      const b = aufHaut(-.02, s * 1.68, .085), g = new T.TorusGeometry(.062, .0085, 8, 28, art === 'mond' ? Math.PI * 1.9 : Math.PI * 2); g.rotateY(Math.PI / 2); g.translate(b.x, b.y - .19, b.z); neu(g, metall); const tr = new T.BoxGeometry(.05, .012, .105); tr.translate(b.x, b.y - .245, b.z); neu(tr, metall);
    }
    // Gurt
    neu(tuch(4, 60, (u, v) => aufHaut(misch(.05, .13, u), Math.PI + v * (Math.PI - 1.3), .010)), leder);
    // Brustband mit Stein
    const B = F.band, bp = (t, h, o) => { const q = klemm(t, 0, 1) * 40, i = Math.min(39, Math.floor(q)), k = q - i, a = B[i].map((e, n) => misch(e, B[i + 1][n], k)); return new T.Vector3(a[0] + a[3] * o, a[1] + h, -(a[2] + a[5] * o)); };
    neu(tuch(60, 4, (u, v) => bp(u, v * .024, .012 - Math.abs(v) * .004)), leder);
    for (const s of [1, -1]) neu(rohrGeo(t => bp(t, s * .025, .012), () => .0045, 80, 6), metall);
    const zier = (p, r, mat) => { const g = new T.SphereGeometry(r, 16, 12); g.scale(1, 1.25, .7); g.translate(p.x, p.y, p.z); neu(g, mat); };
    zier(bp(.5, -.005, .02), .030, stein); neu(rohrGeo(t => bp(.5, 0, .018).add(new T.Vector3(Math.cos(t * 6.29) * .034, Math.sin(t * 6.29) * .042 - .005, 0)), () => .006, 30, 6), metall);
    [.12, .22, .32, .41, .59, .68, .78, .88].forEach(t => zier(bp(t, 0, .014), .011, metall));
    // Besonderheiten
    const hint = (v, h) => aufHaut(-.362, v, sitzO(0, v / .98) + h);
    if (art === 'krone') { [-.7, -.45, -.22, 0, .22, .45, .7].forEach((v, i) => { const h = .13 - Math.abs(v) * .10, a = hint(v, 0), d = new T.Vector3(Math.sin(v) * .5, 1, .22).normalize(); neu(rohrGeo(t => a.clone().addScaledVector(d, t * h), t => .012 * (1 - t) + .002, 8, 8), metall); zier(a.clone().addScaledVector(d, h), i === 3 ? .017 : .011, i % 2 ? stein : metall); }); }
    if (art === 'ranken') { for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = hint(s * (.12 + i * .2), 0), h = .17 - i * .03; neu(blatt(a, new T.Vector3(s * (.25 + i * .28), 1, .45).normalize(), h, h * .24), i % 2 ? leder : metall); } zier(aufHaut(.13, 0, sitzO(1, 0) + .018), .019, stein); }
    if (art === 'mond') { const a = hint(0, 0), sh = new T.Shape(); sh.absarc(0, 0, .15, Math.PI * 1.03, Math.PI * 1.97, false); sh.absarc(0, .062, .137, Math.PI * 1.88, Math.PI * 1.12, true); const g = new T.ExtrudeGeometry(sh, { depth: .012, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 36 }); g.translate(0, .155, 0); g.rotateX(.25); g.translate(a.x, a.y - .008, a.z); neu(g, metall); zier(a.clone().add(new T.Vector3(0, .098, .03)), .022, stein); }
    if (art === 'drache') { for (let i = 0; i < 5; i++) { const a = aufHaut(-.40 - i * .012, (i - 2) * .27, .02), d = new T.Vector3((i - 2) * .30, 1, 1.0).normalize(); neu(rohrGeo(kurve([a, a.clone().addScaledVector(d, .08), a.clone().addScaledVector(d, .15).add(new T.Vector3(0, .05, 0))]), t => .019 * (1 - t) + .001, 14, 10), metall); } zier(aufHaut(.13, 0, sitzO(1, 0) + .02), .024, stein); }
    // Quasten am Deckenrand
    if (art !== 'drache') for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const u = .06 + i * .147, a = aufHaut(misch(hi, vo, u), s * lang(u), .018); zier(a, .009, metall); neu(rohrGeo(t => a.clone().add(new T.Vector3(0, -.006 - t * .055, 0)), t => .004 + .006 * t, 4, 7), metall); }
  }
  function blatt(a, d, l, b) { const q = new T.Vector3(1, 0, 0).cross(d).normalize(), s = d.clone().cross(q).normalize(); return tuch(12, 6, (u, v) => a.clone().addScaledVector(d, u * l).addScaledVector(s, v * b * Math.pow(Math.sin(Math.min(1, u * .94 + .05) * Math.PI), .8)).addScaledVector(q, -Math.abs(v) * b * .4 + u * u * l * .18)); }

  // ---------- Flügel ----------
  function federGeo() { return tuch(9, 6, (u, v) => { const b = .5 * Math.min(1, Math.pow(u * 9, .5) * .55 + .12) * (u > .80 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - .80) / .2, 2))) : 1); return new T.Vector3(v * b * (v > 0 ? .8 : 1.15), (1 - v * v) * .05 - .16 * u * u, u); }); }
  function federStoff(U, licht) {
    const m = new T.MeshStandardMaterial(licht ? { transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, roughness: .4 } : { roughness: .55, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aF;varying vec2 vU;varying vec3 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;vF=aF;');
      s.fragmentShader = 'varying vec2 vU;varying vec3 vF;uniform vec3 uFl1,uFl2;uniform float uT;\n' + RAUSCH + s.fragmentShader.replace('#include <color_fragment>', `
        float q=abs(vU.y-.5),ki=smoothstep(.055,.02,q*(1.+vU.x));float ba=.80+.20*sin(vU.x*170.-q*120.);
        if(vn(vec3((vU.x*1.-q*.55)*42.,vF.y*31.,0.))<smoothstep(.30,.50,q)*.62*smoothstep(.15,.4,vU.x))discard;
        float sp=smoothstep(.45,.98,vU.x+(vF.x-.5)*.9);vec3 C=mix(uFl1,uFl2,sp)*ba*(.82+.36*vF.y);C*=mix(.55,1.,smoothstep(0.,.45,vU.x));C=mix(C,C*1.5+.04,ki*.6);diffuseColor.rgb=C;`)
        .replace('#include <emissivemap_fragment>', licht ? 'vec3 lc=mix(uFl1,uFl2,smoothstep(.2,1.,vU.x));float fl=.65+.35*sin(uT*1.7+vF.y*9.-vU.x*5.);totalEmissiveRadiance+=lc*(ki*.75+.10+.30*smoothstep(.36,.5,q)+.22*sp)*fl;diffuseColor.rgb*=.25;' : 'float rd=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=diffuseColor.rgb*(.06+rd*.4);');
    };
    return m;
  }
  class Fluegel {
    constructor(art, U, fellM, eltern) {
      this.art = art; this.g = new T.Group(); eltern.add(this.g); this.offen = 0; this.weg = [];
      const arm = new T.CylinderGeometry(1, 1, 1, 10, 1); arm.translate(0, .5, 0); this.weg.push(arm);
      const am = art === 'licht' ? new T.MeshStandardMaterial({ color: 0, emissive: U.uFl1.value, emissiveIntensity: .35 }) : art === 'drache' ? new T.MeshStandardMaterial({ color: F0('#000').copy(U.uFl1.value).multiplyScalar(.55), roughness: .4 }) : new T.MeshStandardMaterial({ color: U.uFl1.value, roughness: .7 });
      this.weg.push(am); this.arme = [];
      const n = art === 'drache' ? 8 : 3; for (let i = 0; i < n * 2; i++) { const m = new T.Mesh(arm, am); m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false; this.g.add(m); this.arme.push(m); }
      if (art === 'drache') {
        this.NU = 6; this.NV = 8; this.fel = 5; const pl = (this.NU + 1) * (this.NV + 1), p = new Float32Array(2 * this.fel * pl * 3), uv = [], ix = [];
        for (let k = 0; k < 2 * this.fel; k++) for (let i = 0; i <= this.NU; i++) for (let j = 0; j <= this.NV; j++) { uv.push(i / this.NU, j / this.NV); if (i < this.NU && j < this.NV) { const a = k * pl + i * (this.NV + 1) + j, b = a + this.NV + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
        const m = new T.MeshStandardMaterial({ roughness: .46, side: T.DoubleSide });
        m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;'); s.fragmentShader = 'varying vec2 vU;uniform vec3 uFl1,uFl2;\n' + RAUSCH + s.fragmentShader.replace('#include <color_fragment>', 'float ad=abs(vn(vec3(vU*vec2(5.,9.),1.))-.5);float ve=smoothstep(.05,.0,ad)*.5;diffuseColor.rgb=mix(uFl1,uFl2,smoothstep(.15,1.,vU.y))*(.75+.4*fb(vec3(vU*7.,3.)))*(1.-ve*.6);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=mix(uFl1,uFl2,vU.y)*mix(uFl1,uFl2,vU.y)*.22;'); };
        this.haut = new T.Mesh(g, m); this.haut.castShadow = true; this.haut.frustumCulled = false; this.g.add(this.haut); this.weg.push(g, m);
      } else {
        // [Glied 0..2, Lage am Glied, Winkel offen, Winkel zu, Länge, Breite, Lage übereinander, Spitzenfarbe]
        const L = this.L = [], r = (n, f) => { for (let i = 0; i < n; i++) f(i / (n - 1), i); };
        r(10, t => L.push([2, .12 + t * .88, misch(74, 6, Math.pow(t, 1.15)), misch(101, 93, t), 1.02 + .26 * Math.sin((.2 + t * .62) * Math.PI), .155, -.012 + t * .010, .62]));
        r(12, t => L.push([1, .04 + t * .98, misch(92, 76, t), misch(97, 95, t), .80 + .16 * t, .20, -.006 + t * .006, .45])); r(5, t => L.push([0, .30 + t * .7, 94, 96, .62 + .16 * t, .20, .0, .35]));
        r(9, t => L.push([2, t, misch(76, 8, Math.pow(t, 1.1)), misch(100, 94, t), .52, .13, .022 + t * .006, .40])); r(13, t => L.push([1, t, misch(92, 76, t), misch(97, 95, t), .46, .15, .024 + t * .004, .30])); r(6, t => L.push([0, .15 + t * .85, 94, 95, .42, .16, .022, .25]));
        r(10, t => L.push([2, t, misch(72, 14, t), misch(98, 94, t), .27, .095, .040, .22])); r(15, t => L.push([1, t, misch(88, 74, t), 95, .25, .105, .040, .15])); r(8, t => L.push([0, .05 + t * .95, 92, 100, .25, .12, .038, .1]));
        r(9, t => L.push([2, t, misch(58, 20, t), 94, .13, .065, .050, .1])); r(15, t => L.push([1, t, 76, 98, .13, .07, .050, .05])); r(8, t => L.push([0, t, 86, 98, .15, .085, .046, 0]));
        const g = federGeo(), n2 = L.length * 2, a = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) { a[i * 3] = L[i % L.length][7]; a[i * 3 + 1] = rnd(); a[i * 3 + 2] = 0; } g.setAttribute('aF', new T.InstancedBufferAttribute(a, 3));
        this.fed = new T.InstancedMesh(g, federStoff(U, art === 'licht'), n2); this.fed.castShadow = art !== 'licht'; this.fed.frustumCulled = false; this.g.add(this.fed); this.weg.push(g, this.fed.material);
      }
      this.setze(0, 0, 0);
    }
    frei() { this.g.parent.remove(this.g); this.weg.forEach(e => e.dispose()); }
    // offen 0 (angelegt) bis 1 (ausgebreitet), schlag -1..1, folge = nachlaufende Handschwinge
    setze(offen, schlag, folge) {
      const o = offen * offen * (3 - 2 * offen), G = Math.PI / 180, M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), P = new T.Vector3(), lang = this.art === 'drache' ? [.52, .78, .10] : [.46, .66, .46]; let ai = 0;
      for (let s = 0; s < 2; s++) {
        const sg = s ? -1 : 1, ph = [misch(-74, 24 + schlag * 34, o) * G, misch(-80, 12 + schlag * 30 - folge * 10, o) * G, misch(-84, 4 + schlag * 26 - folge * 26, o) * G], th = [misch(80, 24, o) * G, misch(-70, -14, o) * G, misch(96, 22, o) * G];
        const richt = (t, p, z) => z.set(sg * Math.cos(t) * Math.cos(p), Math.cos(t) * Math.sin(p), Math.sin(t)), norm = (p, z) => z.set(-sg * Math.sin(p), Math.cos(p), 0);
        const S = new T.Vector3(sg * misch(.17, .15, o), misch(1.44, 1.40, o), -.30), g = [S], d = []; for (let k = 0; k < 3; k++) { d.push(richt(th[k], ph[k], new T.Vector3())); g.push(g[k].clone().addScaledVector(d[k], lang[k])); } for (let k = 1; k < 4; k++) g[k].x += sg * (1 - o) * [0, .13, .15, .17][k], g[k].z += (1 - o) * .12;
        const arm = (a, b, r1) => { const m = this.arme[ai++]; Y.subVectors(b, a); const l = Y.length(); Y.divideScalar(l || 1); X.set(0, 0, 1).cross(Y); if (X.lengthSq() < .01) X.set(1, 0, 0).cross(Y); X.normalize(); Z.crossVectors(X, Y); m.matrix.makeBasis(X.multiplyScalar(r1), Y.multiplyScalar(l), Z.multiplyScalar(r1)).setPosition(a); m.matrixWorldNeedsUpdate = true; };
        arm(g[0], g[1], .028); arm(g[1], g[2], .020);
        if (this.art !== 'drache') {
          arm(g[2], g[3], .010); const n = [0, 1, 2].map(k => norm(ph[k], new T.Vector3())), L = this.L, off = s * L.length;
          for (let i = 0; i < L.length; i++) {
            const e = L[i], k = e[0]; P.lerpVectors(g[k], g[k + 1], e[1]).addScaledVector(n[k], e[6] + (i % 2) * .003);
            richt(misch(e[3], e[2], o) * G, ph[k], Z); Y.copy(n[k]); Y.addScaledVector(Z, -.03).normalize(); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X);
            const la = e[4] * misch(.92, 1, o); M.makeBasis(X.multiplyScalar(e[5] * misch(.8, 1, o)), Y.multiplyScalar(la), Z.multiplyScalar(la)).setPosition(P); this.fed.setMatrixAt(off + i, M);
          }
        } else {
          const W = g[2], spei = [[W, 2, -4, 90, 1.62], [W, 2, 22, 94, 1.52], [W, 2, 47, 98, 1.38], [W, 2, 72, 102, 1.18], [g[1], 1, 92, 99, .95], [S, 0, 97, 96, .62]].map(e => { const D = richt(misch(e[3], e[2], o) * G, ph[e[1]], new T.Vector3()), n = norm(ph[e[1]], new T.Vector3()), l = e[4] * misch(.86, 1, o); return v => e[0].clone().addScaledVector(D, l * v).addScaledVector(n, l * .10 * Math.sin(v * Math.PI) - .10 * v * v * o); });
          const p = this.haut.geometry.attributes.position; const pl = (this.NU + 1) * (this.NV + 1);
          for (let k = 0; k < this.fel; k++) for (let i = 0; i <= this.NU; i++) { const u = i / this.NU, bo = Math.sin(u * Math.PI); for (let j = 0; j <= this.NV; j++) { const v = j / this.NV * (1 - .17 * bo), a = spei[k](v), b = spei[k + 1](v); a.lerp(b, u); a.y += (.09 * o * bo * v * (schlag > 0 ? -.4 : 1.1)); a.x += sg * .03 * (1 - o) * v; const q = (s * this.fel + k) * pl + i * (this.NV + 1) + j; p.setXYZ(q, a.x, a.y, a.z); } }
          for (let k = 0; k < 5; k++) arm(spei[k](0), spei[k](1), .011); const kr = W.clone().addScaledVector(d[1], .10); arm(W, kr, .014);
        }
      }
      if (this.fed) this.fed.instanceMatrix.needsUpdate = true; else { this.haut.geometry.attributes.position.needsUpdate = true; this.haut.geometry.computeVertexNormals(); }
    }
  }

  // ---------- Pferd ----------
  const RUHE = { becken: [0, 1.22, -.52], brust: [0, 1.24, -.05], hals1: [0, 1.42, .44], hals2: [0, 1.76, .80], kopf: [0, 1.985, 1.03], schweif: [0, 1.41, -.84] };
  const BEIN = { v: [[.175, 1.20, .50], [.172, .975, .37], [.16, .505, .405], [.157, .185, .383]], h: [[.13, 1.22, -.56], [.15, .95, -.43], [.143, .575, -.785], [.143, .185, -.74]] };
  const ELTERN = { brust: 'becken', hals1: 'brust', hals2: 'hals1', kopf: 'hals2', schweif: 'becken' };
  for (const s of ['L', 'R']) for (const t of ['v', 'h']) BEIN[t].forEach((p, i) => { RUHE[t + (i + 1) + s] = [s === 'R' ? p[0] : -p[0], p[1], p[2]]; ELTERN[t + (i + 1) + s] = i ? t + i + s : t === 'v' ? 'brust' : 'becken'; });

  let koerperGeo = null;
  function koerper() {
    if (koerperGeo) return koerperGeo;
    const g = koerperGeo = new T.BufferGeometry(), a = (n, d, s, norm) => g.setAttribute(n, new T.BufferAttribute(d, s, norm));
    a('position', Float32Array.from(auspacken(F.pos, Int16Array), v => v / 12000), 3); a('normal', Float32Array.from(auspacken(F.nor, Int8Array), v => v / 127), 3);
    a('ao', Float32Array.from(auspacken(F.ao, Uint8Array), v => v / 255), 1); a('skinIndex', auspacken(F.wi, Uint8Array), 4); a('skinWeight', Float32Array.from(auspacken(F.ww, Uint8Array), v => v / 255), 4); g.setIndex(new T.BufferAttribute(auspacken(F.tri, Uint16Array), 1)); return g;
  }

  function neu() {
    const wurzel = new T.Group(), U = { uT: { value: 0 }, uFell: { value: F0('#333') }, uZeichen: { value: F0('#999') }, uHuf: { value: F0('#1c1712') }, uMuster: { value: 0 }, uAbz: { value: 0 }, uHaar: { value: F0('#111') }, uHaar2: { value: F0('#333') }, uMetall: { value: F0('#d9a441') }, uZug: { value: new T.Vector3() }, uWind: { value: 0 }, uFl1: { value: F0('#ddd') }, uFl2: { value: F0('#444') } };
    const kn = {}; KN.forEach(n => { kn[n] = new T.Bone(); kn[n].name = n; });
    KN.forEach(n => { const r = RUHE[n], e = ELTERN[n], q = e ? RUHE[e] : [0, 0, 0]; kn[n].position.set(r[0] - q[0], r[1] - q[1], -(r[2] - q[2])); (e ? kn[e] : wurzel).add(kn[n]); });
    wurzel.updateMatrixWorld(true);
    const skelett = new T.Skeleton(KN.map(n => kn[n])), fell = fellStoff(U), haar = haarStoff(U);
    const haengen = (geo, mat) => { const m = new T.SkinnedMesh(geo, mat); m.bind(skelett, new T.Matrix4()); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; wurzel.add(m); return m; };
    haengen(koerper(), fell);
    const anKnochen = n => { const g = new T.Group(), r = RUHE[n]; g.position.set(-r[0], -r[1], r[2]); kn[n].add(g); return g; };
    const amK = anKnochen('kopf'), anB = anKnochen('brust'), hornG = new T.Group(), sattelG = new T.Group(); amK.add(hornG); anB.add(sattelG);
    // Augen mit Lidern
    const augM = new T.MeshPhysicalMaterial({ roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), aU = { uAuge: { value: F0('#3a1c0c') } };
    augM.onBeforeCompile = s => { Object.assign(s.uniforms, aU); s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'varying vec3 vO;uniform vec3 uAuge;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec2 q=normalize(vO).yz;float r=length(q*vec2(1.5,1.));diffuseColor.rgb=mix(vec3(.01),uAuge*(.7+.5*sin(atan(q.x,q.y)*22.)*.3),smoothstep(.36,.42,r)*smoothstep(.95,.70,r));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.35;'); };
    for (const s of [1, -1]) {
      const c = amKopf(s * .0625, .172, -.012), a = new T.Group(); a.position.copy(c); a.rotation.set(0, s * .28, 0); a.scale.setScalar(1); amK.add(a);
      const k = new T.Mesh(new T.SphereGeometry(.0285, 20, 14), augM); a.add(k);
      const lid = new T.Mesh(rohrGeo(t => { const w = t * Math.PI * 2, y = Math.sin(w) * .0165, z = Math.cos(w) * .026; return new T.Vector3(s * (.0205 - Math.abs(z) * .22), y - z * .10, z); }, (t) => .0062 + .0030 * Math.max(0, Math.sin(t * Math.PI * 2)), 32, 8), new T.MeshStandardMaterial({ roughness: .5 })); a.add(lid); a.userData.lid = lid; (wurzel.userData.lider = wurzel.userData.lider || []).push(lid.material);
    }
    const teile = {}; let alt = {}, fl = null, stand = { ph: 0, luft: 0, flug: 0, tempo: 0, hoehe: 0, schlag: 0, zug: new T.Vector3(), nick: 0, uhr: 0, dreh: 0 };
    const frei = g => { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); while (g.children.length) g.remove(g.children[0]); };

    function kleide(d) {
      const anders = (...n) => n.some(k => alt[k] !== d[k]);
      U.uFell.value.set(farbe('fell', d.fell)); U.uZeichen.value.set(farbe('fell', d.zeichen)); if (['runen', 'sterne', 'nord'].includes(d.muster)) U.uZeichen.value.set(farbe('haar', d.zeichen)).lerp(F0('#ffffff'), .12);
      U.uMuster.value = WAHL.muster.findIndex(e => e[0] === d.muster); U.uAbz.value = WAHL.abz.findIndex(e => e[0] === d.abz); aU.uAuge.value.set(farbe('auge', d.auge));
      wurzel.userData.lider.forEach(m => m.color.copy(U.uFell.value).multiplyScalar(.45));
      U.uHaar.value.set(farbe('haar', d.mfarbe)); U.uHaar2.value.set(farbe('haar', d.mfarbe2)); U.uFl1.value.set(farbe('haar', d.ffarbe)); U.uFl2.value.set(farbe('haar', d.ffarbe2));
      for (const [n, art] of [['maehne', MAEHNE], ['schweif', SCHWEIF]]) if (anders(n)) { if (teile[n]) { wurzel.remove(teile[n]); teile[n].geometry.dispose(); } saat = 77; const s = new Straehnen(); (art[d[n]] || art.wallend)(s); teile[n] = haengen(s.fertig(), haar); }
      if (anders('horn', 'hfarbe')) { frei(hornG); if (HORN[d.horn]) { const h = WAHL.hfarbe[d.hfarbe] || WAHL.hfarbe[0]; HORN[d.horn](g => { const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: h[1], metalness: h[2], roughness: h[3], emissive: h[1], emissiveIntensity: h[4], clearcoat: .6, clearcoatRoughness: .2, side: T.DoubleSide })); m.castShadow = true; hornG.add(m); }); } }
      if (anders('sattel', 'sfarbe')) { frei(sattelG); if (d.sattel !== 'ohne') { saat = 5; const je = new Map(); sattel(d.sattel, farbe('sfarbe', d.sfarbe), (g, m) => { je.has(m) ? je.get(m).push(g) : je.set(m, [g]); }); je.forEach((l, m) => { const e = new T.Mesh(zusammen(l), m); e.castShadow = e.receiveShadow = true; sattelG.add(e); }); } }
      if (anders('fluegel', 'ffarbe')) { if (fl) fl.frei(); saat = 9; fl = d.fluegel === 'ohne' ? null : new Fluegel(d.fluegel, U, fell, anB); if (fl) fl.setze(stand.flug, 0, 0); }
      alt = Object.assign({}, d);
    }
    function hornGlut(v) { hornG.children.forEach(m => { m.material.emissiveIntensity = (WAHL.hfarbe[alt.hfarbe] || WAHL.hfarbe[0])[4] + v; }); }

    // Beine: Winkel je Glied aus Schrittlage und Tempo
    const LAGEN = [[0, .5, .25, .75], [0, .5, .5, 1], [0, .12, .42, .56]];                       // hinten L, R, vorn L, R: Schritt, Trab, Galopp
    function hufTief(art, w) { const p = BEIN[art]; let y = p[0][1], f = p[0][2], s = 0, min = 9; for (let i = 0; i < 4; i++) { s += w[i]; const nx = i < 3 ? p[i + 1] : [0, 0, p[3][2] + .125], dy = nx[1] - p[i][1], df = nx[2] - p[i][2]; if (i === 3) for (const q of [df, df - .13]) min = Math.min(min, y + dy * Math.cos(s) - q * -Math.sin(s) * 1); y += dy * Math.cos(s) + df * Math.sin(s); f += df * Math.cos(s) - dy * Math.sin(s); } return min; }
    // z: tempo, dreh (-1..1 Kurve), luft (bool), steigt (m/s), fliegt (bool), schlaegt (bool)
    function bewege(dt, z) {
      const s = stand; s.uhr += dt; U.uT.value = s.uhr % 1000; const zu = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
      s.tempo = zu(s.tempo, z.tempo, 10); s.luft = zu(s.luft, z.luft ? 1 : 0, z.luft ? 14 : 11); s.flug = zu(s.flug, z.fliegt && fl ? 1 : 0, z.fliegt ? 6 : 4.5); s.dreh = zu(s.dreh, z.dreh || 0, 5);
      const v = s.tempo, trab = sanft(1.9, 3.4, v), gal = sanft(5.2, 7.6, v), geh = sanft(.05, .6, v), schritt = misch(misch(1.75, 2.8, trab), 3.3 + v * .27, gal), haelt = misch(misch(.62, .46, trab), .27, gal);
      s.ph = (s.ph + dt * (z.luft ? .55 : v / schritt) + 1) % 1;
      const A = Math.min(.62, Math.asin(Math.min(.9, haelt * schritt / 2 / 1.17))) * geh, kf = misch(misch(.75, 1.15, trab), 1.35, gal) * geh; let tief = 9;
      ['L', 'R', 'L', 'R'].forEach((seite, i) => {
        const h = i < 2, la = misch(misch(LAGEN[0][i], LAGEN[1][i], trab), LAGEN[2][i], gal), p = (s.ph - la + 2) % 1, wi = [0, 0, 0, 0]; let u, b = 0, steht = p < haelt;
        if (steht) u = A * (1 - 2 * p / haelt); else { const q = (p - haelt) / (1 - haelt); u = -A * Math.cos(Math.PI * q); b = Math.pow(Math.sin(Math.PI * Math.pow(q, .8)), 1.15); }
        if (h) { u *= misch(1, 1.12, gal); wi[0] = u * .85 + b * .28 * kf; wi[1] = u * .15 - b * .62 * kf; wi[2] = b * .72 * kf; } else { wi[0] = u * .5 + b * .10 * kf; wi[1] = u * .5 + b * .42 * kf; wi[2] = -b * 1.22 * kf; }
        const su = wi[0] + wi[1] + wi[2]; wi[3] = steht ? -su * .9 : -b * .8 * kf - su * .35;
        if (s.luft > .01) { const pd = Math.sin(s.ph * 6.283 + i * 1.7) * .16 * s.flug, st = klemm((z.steigt || 0) / 6, -1, 1), l = h ? [-.42 - .25 * st + pd, -.10 - .35 * (1 - st) * .5, .30 + .30 * (1 - st) * .5, -.55] : [.35 + .12 * st + pd, .55 + (i === 3 ? .16 : 0) + .15 * st, -1.25 - .35 * st + (i === 3 ? .2 : 0), -.6]; for (let k = 0; k < 4; k++) wi[k] = misch(wi[k], l[k], s.luft); }
        const n = h ? 'h' : 'v'; for (let k = 0; k < 4; k++) kn[n + (k + 1) + seite].rotation.x = wi[k];
        if (steht || v < .3) tief = Math.min(tief, hufTief(n, wi));
      });
      const ziel = s.luft > .5 ? 0 : tief < 9 ? -tief : .05; s.hoehe = zu(s.hoehe, klemm(ziel, -.35, .12), 22);
      const w2 = s.ph * 6.283, ruhig = 1 - geh, at = Math.sin(s.uhr * 1.5), gl = gal * (1 - s.luft);
      kn.becken.position.y = RUHE.becken[1] + s.hoehe; kn.becken.rotation.x = gl * .075 * Math.sin(w2 + .6) + s.luft * klemm((z.steigt || 0) * .045, -.22, .38); kn.brust.rotation.x = -gl * .07 * Math.sin(w2 + .2); kn.becken.rotation.z = trab * (1 - gal) * .02 * Math.sin(w2) + (geh - trab) * .025 * Math.sin(w2); kn.brust.rotation.y = -s.dreh * .05;
      const nick = gl * .13 * Math.sin(w2 + 2.2) + (geh - trab) * .055 * Math.sin(w2 * 2) + ruhig * (.02 * at + .10 * Math.sin(s.uhr * .23) * Math.sin(s.uhr * .61)) - gal * .16 * (1 - s.luft) + s.luft * (-.06 - .12 * s.flug);
      kn.hals1.rotation.x = nick * .8; kn.hals2.rotation.x = nick * .3; kn.kopf.rotation.x = -nick * .55 + gal * .12 + s.flug * .10; const seit = -s.dreh * .20 + ruhig * .16 * Math.sin(s.uhr * .31) * Math.sin(s.uhr * .17 + 1); kn.hals1.rotation.y = seit * .7; kn.hals2.rotation.y = seit * .6; kn.kopf.rotation.y = seit * .6;
      kn.schweif.rotation.x = -.05 - gal * .55 - s.flug * .35 + .03 * Math.sin(w2 * 2) * geh; kn.schweif.rotation.y = ruhig * .22 * Math.sin(s.uhr * 1.1) * Math.max(0, Math.sin(s.uhr * .43)) + s.dreh * .22 + .05 * Math.sin(w2) * geh;
      s.zug.lerp(new T.Vector3(s.dreh * .10, (z.luft ? -(z.steigt || 0) * .022 : .012 * v * (.5 + .5 * Math.sin(w2 * 1 + 1)) * gal) + v * .012, v * .026), 1 - Math.exp(-dt * 5)); U.uZug.value.copy(s.zug); U.uWind.value = klemm(v / 13, 0, 1);
      if (fl) { const takt = z.schlaegt ? 9.5 : z.fliegt ? 1.6 : 1; s.schlag += dt * takt; const st = z.schlaegt ? 1 : .22; s.stark = zu(s.stark || 0, st, 6); const a = Math.sin(s.schlag) * s.stark, b = Math.cos(s.schlag) * s.stark; const of = Math.max(s.flug, .03 + .02 * at * ruhig + (z.zeigt || 0)); s.zeigt = zu(s.zeigt || 0, of, 5); fl.setze(klemm(Math.max(s.flug, s.zeigt), 0, 1), a * Math.max(s.flug, z.zeigt ? .4 : 0) + (z.fliegt && !z.schlaegt ? .12 : 0), b); }
    }
    const e = new T.Vector3();
    return { g: wurzel, kleide: kleide, bewege: bewege, hornGlut: hornGlut, kn: kn, hatFluegel: () => !!fl, design: () => alt, takt: () => stand.ph, haupt: () => kn.kopf.getWorldPosition(e) };
  }
  function zusammen(l) {
    let n = 0, m = 0; l = l.map(g => g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g)); l.forEach(g => { n += g.attributes.position.count; m += g.index.count; });
    const p = new Float32Array(n * 3), no = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new Uint32Array(m); let a = 0, b = 0;
    l.forEach(g => { p.set(g.attributes.position.array, a * 3); no.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, a * 2); for (let i = 0; i < g.index.count; i++) ix[b + i] = g.index.array[i] + a; a += g.attributes.position.count; b += g.index.count; g.dispose(); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  }
  w.Pferd = { neu: neu, WAHL: WAHL, RAUSCH: RAUSCH, zusammen: zusammen, rohrGeo: rohrGeo };
})(window);
