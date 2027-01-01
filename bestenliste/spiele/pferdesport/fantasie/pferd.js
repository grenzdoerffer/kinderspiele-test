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
    fell: [['Nachtschwarz', '#1a191e'], ['Rabenblau', '#1d2b4a'], ['Schimmel', '#ddd9d2'], ['Perle', '#cbb497'], ['Fuchs', '#8d431d'], ['Kastanie', '#4c2516'], ['Goldfalbe', '#b98742'], ['Nebelgrau', '#6d747d'], ['Tannengrün', '#1f4a3b'], ['Weinrot', '#5e1723'], ['Amethyst', '#46336c'], ['Eisblau', '#7ba2ba'], ['Schneegrau', '#b4bccd']],
    muster: [['seide', 'Seide'], ['apfel', 'Äpfel'], ['schecke', 'Schecke'], ['flamme', 'Streifen'], ['sterne', 'Sternenhimmel'], ['runen', 'Lichtlinien'], ['nord', 'Nordlicht'], ['schuppen', 'Drachenschuppen'], ['sprenkel', 'Sprenkel'], ['tupfen', 'Tupfen']],
    abz: [['ohne', 'Ohne'], ['stern', 'Stern'], ['blesse', 'Blesse'], ['mond', 'Mond']],
    auge: [['Braun', '#3a1c0c'], ['Bernstein', '#c47a12'], ['Eis', '#6fb4d8'], ['Smaragd', '#1f9a62'], ['Violett', '#7a4fc4'], ['Glut', '#d8401a']],
    maehne: [['wallend', 'Wallend'], ['sturm', 'Sturmwehen'], ['zopf', 'Zöpfe'], ['kamm', 'Kurzer Kamm'], ['feuer', 'Flammen']],
    schweif: [['wallend', 'Wallend'], ['hoch', 'Hochgebunden'], ['zopf', 'Zopf'], ['pfau', 'Prachtfedern'], ['feuer', 'Flammen']],
    haar: [['Schwarz', '#131216'], ['Silber', '#b9bfc8'], ['Elfenbein', '#e6d9bd'], ['Gold', '#c08a32'], ['Kupfer', '#a04a1c'], ['Mitternacht', '#1f3468'], ['Türkis', '#1c8a92'], ['Smaragd', '#1d7a4c'], ['Violett', '#6a3aa6'], ['Purpur', '#96205c'], ['Glutrot', '#c23315'], ['Eisweiß', '#cfe6f2'], ['Weinrot', '#792f25'], ['Nebelblau', '#c2c0c6'], ['Gletscher', '#2f9dc0'], ['Raureif', '#c4eefa']],
    horn: [['ohne', 'Ohne'], ['spirale', 'Einhorn'], ['widder', 'Widder'], ['geweih', 'Geweih'], ['sichel', 'Mondhörner'], ['kristall', 'Kristallkrone']],
    hfarbe: [['Perlmutt', '#e9dfd0', .15, .25, 0], ['Gold', '#d9a441', 1, .28, 0], ['Silber', '#d5dbe2', 1, .22, 0], ['Obsidian', '#1b1a22', .5, .15, 0], ['Eiskristall', '#8fd0ea', .05, .20, .10], ['Glut', '#d84a16', .05, .34, .22], ['Amethyst', '#7d4cc0', .05, .24, .05], ['Lichtkristall', '#d9f4ff', .02, .10, .85], ['Abendrot', '#ff8a5a', .10, .16, .42]],
    fluegel: [['ohne', 'Ohne'], ['feder', 'Federn'], ['drache', 'Drache'], ['licht', 'Licht']],
    sattel: [['ohne', 'Ohne'], ['ranken', 'Waldranken'], ['krone', 'Königlich'], ['mond', 'Mondsilber'], ['drache', 'Drachenpanzer'], ['winter', 'Winterdecke']],
    reiter: [['ohne', 'Ohne'], ['stern', 'Sternenwanderin'], ['kristall', 'Kristallritterin']],
    kopfputz: [['ohne', 'Ohne'], ['blumen', 'Blumenkranz'], ['diadem', 'Diadem'], ['federn', 'Federbusch'], ['schleife', 'Schleife'], ['nordlicht', 'Nordlichtkrone'], ['lampe', 'Grubenlampe'], ['muscheln', 'Muschelkranz'], ['kristall', 'Kristallstern']],
    kette: [['ohne', 'Ohne'], ['blumen', 'Blumenkette'], ['perlen', 'Perlen'], ['medaillon', 'Medaillon'], ['glocken', 'Glöckchen'], ['tuch', 'Halstuch'], ['kristall', 'Kristallband']],
    beine: [['ohne', 'Ohne'], ['bandagen', 'Bandagen'], ['ringe', 'Goldreifen'], ['blumen', 'Blütenbänder'], ['kristalle', 'Kristallreifen']],
    spur: [['ohne', 'Ohne'], ['glitzer', 'Goldglitzer'], ['blueten', 'Blütenstaub'], ['bogen', 'Regenbogen'], ['eis', 'Eisfunken'], ['polar', 'Nordlichtspur'], ['klang', 'Klangfunken'], ['meer', 'Meeresleuchten'], ['freund', 'Freundschaftsfunken']],
    sfarbe: [['Tannengrün', '#1d4a35'], ['Königsblau', '#1d3474'], ['Purpur', '#6e1a44'], ['Weinrot', '#6b141d'], ['Nachtblau', '#141a33'], ['Leder', '#6d3d1d'], ['Violett', '#48297c'], ['Elfenbein', '#d8c9a8']]
  };
  const farbe = (l, i) => (WAHL[l][i] || WAHL[l][0])[1];

  // ---------- Rechenbausteine der Grafikkarte ----------
  // Zufallstabelle, einmal gerechnet: Ein Griff in die Tabelle ersetzt acht Rechnungen je Bildpunkt.
  // Rot und Grün sind dieselbe Tabelle, um eine Ebene versetzt; so liefert ein Griff beide Nachbarebenen.
  const ZR = (() => { const n = 256, a = new Float32Array(n * n), b = new Float32Array(n * n), d = new Uint16Array(n * n * 4), h = T.DataUtils.toHalfFloat; let s = 20011; const z = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n * n; i++) { a[i] = z(); b[i] = z(); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; d[i * 4] = h(a[i]); d[i * 4 + 1] = h(a[((y + 239) & 255) * n + ((x + 37) & 255)]); d[i * 4 + 2] = h(b[i]); d[i * 4 + 3] = h(b[((y + 101) & 255) * n + ((x + 53) & 255)]); }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; t.clone = () => t; const u = { value: t }; ['standard', 'physical', 'depth', 'basic'].forEach(k => { T.ShaderLib[k].uniforms.tRa = u; }); return u; })();
  const RAUSCH = `
    uniform highp sampler2D tRa;
    float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float vn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);vec2 z=textureLod(tRa,(mod(i.xy+vec2(37.,239.)*i.z,256.)+f.xy+.5)/256.,0.).rg;return mix(z.x,z.y,f.z);}
    float fb(vec3 p){return vn(p)*.55+vn(p*2.13+3.1)*.29+vn(p*4.4+7.7)*.16;}
    vec2 wo(vec3 p){vec3 i=floor(p),f=p-i;vec2 m=vec2(9.);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);ivec3 q=ivec3(i+g);vec4 o=texelFetch(tRa,ivec2(q.x+37*q.z,q.y+239*q.z)&255,0);vec3 v=g+o.rba-f;float d=dot(v,v);if(d<m.x)m=vec2(d,o.g);}m.x=sqrt(m.x);return m;}
    vec3 wo3(vec3 p){vec3 i=floor(p),f=p-i,m=vec3(9.,9.,0.);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);ivec3 q=ivec3(i+g);vec4 o=texelFetch(tRa,ivec2(q.x+37*q.z,q.y+239*q.z)&255,0);vec3 v=g+o.rba-f;float d=dot(v,v);if(d<m.x)m=vec3(d,m.x,o.g);else if(d<m.y)m.y=d;}m.xy=sqrt(m.xy);return m;}
    // Schecken: die Form der Flecken gefällt so, deshalb hier die alte Rechnung
    float vA(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fA(vec3 p){return vA(p)*.55+vA(p*2.13+3.1)*.29+vA(p*4.4+7.7)*.16;}
`;
  // Fellstrich: Haare liegen am Kopf zur Nase, am Hals und Rumpf nach hinten unten, an den Beinen nach unten
  const STRICH = `
    vec4 fellOrt(vec3 R){float k=smoothstep(-.05,.06,R.z-.75-(R.y-1.5)*.3)*smoothstep(1.10,1.20,R.y),b=smoothstep(.92,.76,R.y),h=smoothstep(.20,.42,R.z)*smoothstep(1.10,1.32,R.y)*(1.-k);return vec4(k,h,b,max(0.,1.-k-h-b));}
    const vec3 S1=vec3(0.,-.857,.514),S2=vec3(0.,-.70,-.71),S3=vec3(0.,-1.,0.),S4=vec3(0.,-.42,-.908);
`, HAARE = `
    uniform sampler2D uFellB;varying vec3 vN;
    // Haarbild entlang des Fellstrichs auflegen: seitlich gedreht je Körperteil, sonst von vorn und oben
    vec3 fellBild(vec3 R,vec4 o,vec3 g,float m){vec3 c=vec3(0.);vec2 v;
      if(g.x>.02){vec3 z=vec3(0.);
        #define SEITE(w,F) if(w>.01){v=vec2(R.y*F.z-R.z*F.y,-dot(R,F))*m;z+=w*texture2D(uFellB,v).rgb;}
        SEITE(o.x,S1) SEITE(o.y,S2) SEITE(o.z,S3) SEITE(o.w,S4) c+=g.x*z/max(.01,o.x+o.y+o.z+o.w);}
      if(g.y>.02)c+=g.y*texture2D(uFellB,vec2(R.x,R.z)*m).rgb;if(g.z>.02)c+=g.z*texture2D(uFellB,vec2(R.x,R.y)*m).rgb;return c/max(.01,g.x+g.y+g.z);}
`;
  // Zählt mit, welche Bilder noch unterwegs sind; bereit() wartet, bis alle da sind
  const LADER = new T.LoadingManager(); let offen_ = 0, warten = []; { const a = LADER.itemStart, e = LADER.itemEnd; LADER.itemStart = u => { offen_++; a(u); }; LADER.itemEnd = u => { offen_--; e(u); if (!offen_) { const l = warten; warten = []; l.forEach(f => f()); } }; }
  const bereit = () => new Promise(f => { if (!offen_) f(); else { warten.push(f); setTimeout(f, 15000); } });
  let relief = null, farbB = null;
  let fellB = null, fuchsB = null, muskelB = null;
  function fellStoff(U) {
    if (!fellB) { fellB = new T.TextureLoader(LADER).load('bilder/fell.webp'); fellB.wrapS = fellB.wrapT = T.RepeatWrapping; fellB.anisotropy = 8; }
    if (!relief) { relief = new T.TextureLoader(LADER).load('bilder/pferd-relief.webp'); relief.flipY = false; relief.anisotropy = 8; }
    if (!muskelB) { muskelB = new T.TextureLoader(LADER).load('bilder/muskeln.webp'); muskelB.anisotropy = 4; }
    if (!farbB) { farbB = new T.TextureLoader(LADER).load('bilder/pferd-farbe.webp'); farbB.flipY = false; farbB.colorSpace = T.SRGBColorSpace; farbB.anisotropy = 8; }
    const m = new T.MeshPhysicalMaterial({ roughness: .52, metalness: 0, side: T.FrontSide, shadowSide: T.DoubleSide, normalMap: relief, normalScale: new T.Vector2(1, 1), specularIntensity: .38 });
    // Muster, Abzeichen und Grundbild stehen fest im Rechenprogramm: Die Grafikkarte trägt nur die gewählte Zeichnung mit
    m.customProgramCacheKey = () => 'fell' + [U.uMuster.value, U.uAbz.value, U.uEcht.value];
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.uniforms.uFellB = { value: fellB }; s.uniforms.uMusk = { value: muskelB }; s.uniforms.uFarbe = U.uFarbe; if (!U.uFarbe.value) U.uFarbe.value = farbB;
      s.vertexShader = 'varying vec3 vN;varying vec3 vR;varying vec3 vMy;varying vec3 vMz;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(position.x,position.y,-position.z);vN=vec3(normal.x,normal.y,-normal.z);\n#ifdef USE_SKINNING\nmat3 mm_=mat3(modelViewMatrix)*mat3(skinMatrix);\n#else\nmat3 mm_=mat3(modelViewMatrix);\n#endif\nvMy=mm_*vec3(0.,1.,0.);vMz=mm_*vec3(0.,0.,-1.);');
      s.fragmentShader = `#define uMuster ${U.uMuster.value.toFixed(1)}\n#define uAbz ${U.uAbz.value.toFixed(1)}\n#define uEcht ${U.uEcht.value.toFixed(1)}\n` + 'varying vec3 vR;varying vec3 vMy;varying vec3 vMz;vec3 gMu;uniform sampler2D uFarbe,uApfel,uMusk;uniform vec3 uFell,uZeichen,uAugF,uTon;uniform float uT,uStern,uRa;float gAug;vec3 gGlut;float gRau;float gH1,gH2;vec2 gHn;\n' + RAUSCH + STRICH + HAARE + s.fragmentShader
        .replace('#include <color_fragment>', `
          vec3 R=vR,S=vec3(abs(R.x),R.yz);float weit=length(vViewPosition);vec4 fo=fellOrt(R);
          vec3 gw=pow(abs(normalize(vN)),vec3(4.));float n1=smoothstep(4.5,1.5,weit),n2=smoothstep(11.,3.,weit);vec3 f1=vec3(.5),f2=vec3(.5);if(weit<4.6)f1=fellBild(R,fo,gw,5.2);if(weit<11.2)f2=fellBild(R+.37,fo,gw,1.9);
          gH1=mix(.5,f1.b,n1);gH2=mix(.5,f2.b,n2);gHn=(f1.rg-.5)*n1*1.1+(f2.rg-.5)*n2*.7;vec2 kq=vec2(R.y-${KP.A[0]},R.z-${KP.A[1]});float kl=dot(kq,vec2(${KP.D[0]},${KP.D[1]})),kp=dot(kq,vec2(${KP.P[0]},${KP.P[1]}));
          float istKopf=fo.x,bein=smoothstep(.72,.34,R.y),oben=smoothstep(1.0,1.5,R.y);gGlut=vec3(0.);gRau=.40;
          vec3 bild=texture2D(uFarbe,vNormalMapUv).rgb;float hell=dot(bild,vec3(.3,.6,.1))/.50;vec3 F=uFell;const float mu=uMuster;
          if(mu<.5){}
          else if(mu<1.5){   // Äpfel: helle Flecken mit dunklem Netz dazwischen, der Rand zerfällt in einzelne Haare
            vec4 AK=texture2D(uApfel,vec2(vNormalMapUv.x*.5+(vR.x>0.?.5:0.),vNormalMapUv.y));vec3 c=vec3(AK.x*1.6,AK.x*1.6+AK.y*1.2,AK.z);float ha=(gH1-.5)*.85+(gH2-.5)*.60,gr=.30+.34*c.z;
            float ap=smoothstep(-.20,.34,min((c.y-c.x)*.9-.06,(gr-c.x)*1.15)+ha*.30)*(.45+.55*c.z);float wo_=smoothstep(.50,.98,R.y)*(1.-istKopf*.9)*(1.-.75*smoothstep(1.32,1.60,R.y)*smoothstep(.25,.6,R.z))*AK.w;
            float netz=smoothstep(.22,.0,c.y-c.x);vec3 fl=mix(F*1.15+.04,uZeichen*(.80+.5*F/(max(F.r,max(F.g,F.b))+.02)),.42+.30*clamp(gH1*1.6-.4,0.,1.));F=mix(F,mix(F*(.84-.20*netz),fl,clamp(ap*(.85+.6*ha),0.,1.)),wo_);}
          else if(mu<2.5){float g=fA(R*vec3(2.6,2.4,2.2)+vec3(3.7,1.2,8.4))+.05*vn(R*38.);F=mix(F,uZeichen,smoothstep(.50,.525,g));F=mix(F,uZeichen,smoothstep(.52,.46,R.y+.04*vn(R*20.)));}
          else if(mu<3.5){float q=fb(S*3.2),st=sin(R.z*25.+q*9.+R.y*4.)*.5+.5,wt=.62+.3*abs(R.y-1.25)/.5;float a=smoothstep(wt,wt+.10,st+.12*vn(S*14.));float sb=smoothstep(.60,.70,sin(R.y*62.+q*5.)*.5+.5)*step(.1,R.y);a=mix(a,sb,smoothstep(.86,.72,R.y));F=mix(F,uZeichen,a);}
          else if(mu<4.5){float n1=fb(R*2.6+4.),n2=fb(R*5.5+n1*3.);vec3 nb=mix(F*.55,uZeichen,smoothstep(.40,.85,n1*.6+n2*.55));F=mix(F*.7,nb,.85);vec2 a=wo(R*26.),b=wo(R*11.+3.);float fu=.6+.4*sin(uT*1.6+a.y*40.),fv=.65+.35*sin(uT*1.1+b.y*50.);float stn=smoothstep(.17,.03,a.x)*step(.45,a.y)*fu+smoothstep(.13,.015,b.x)*step(.35,b.y)*fv*1.6;gGlut=mix(vec3(1.),uZeichen*2.+.35,.35)*stn*1.1+uZeichen*uZeichen*smoothstep(.55,.85,n2)*.35;}
          else if(mu<5.5){vec3 q=S*vec3(1.6,2.1,2.1)+vec3(0.,1.3,.4);q+=.55*vec3(vn(q*1.7),vn(q*1.7+9.),vn(q*1.7+21.));float li=abs(fract(vn(q*1.5)*4.5)-.5),br=.055+.03*vn(S*4.);float da=smoothstep(.38,.60,vn(S*2.1+2.7))*smoothstep(.45,.75,R.y);float k=smoothstep(br,br*.35,li)*da,hof=smoothstep(.26,.03,li)*da;F=mix(F,F*.75,bein*.7);F=mix(F,uZeichen,k*.8);gGlut=uZeichen*(k*1.9+hof*.22)*(.72+.28*sin(uT*1.4+R.z*5.));}
          else if(mu<6.5){float a=R.z*2.4+R.y*1.3+fb(S*2.2+vec3(0.,0.,uT*.05))*3.2;vec3 dr=uZeichen.gbr*.8+uZeichen*.2;vec3 c=mix(uZeichen,dr,.5+.5*sin(a*1.9));float s1=pow(.5+.5*sin(a*3.1+uT*.25),2.2);F=mix(F*.8,c,s1*.85*(1.-bein*.6));gGlut=c*s1*.16;gRau=.36;}
          else if(mu>8.5){vec2 c=wo(S*10.5);float k=smoothstep(.40,.33,c.x+(gH1-.5)*.10)*step(.30-.25*smoothstep(-.1,.6,R.z),c.y)*smoothstep(.42,.66,R.y)*(1.-istKopf*.8);F=mix(F,uZeichen*(.85+.3*gH1),k);}
          else if(mu>7.5){vec2 c=wo(S*vec3(24.,21.,24.)),e=wo(S*vec3(47.,40.,47.)+4.);float gr=.20+.16*c.y,k=smoothstep(gr,gr-.10,c.x+(gH1-.5)*.12)*step(.42,c.y)+.7*smoothstep(.24,.14,e.x)*step(.55,e.y);k*=.45+.55*smoothstep(.35,.65,fb(S*3.+2.));F*=.86+.30*fb(S*4.);F=mix(F,uZeichen*(.7+.5*gH1),clamp(k,0.,1.)*.80);}
          else{vec2 q=vec2(R.z,R.y+abs(R.x)*.35)*vec2(15.,19.);float re=floor(q.y);vec2 f=fract(vec2(q.x+.5*mod(re,2.),q.y))-vec2(.5,1.);float r1=length(f*vec2(1.,.92));float sch=smoothstep(.62,.50,r1);float rnd1=smoothstep(.40,.60,r1);float geb=smoothstep(.98,1.22,R.y+.14*fb(R*5.))*(1.-istKopf*smoothstep(.12,.26,kl));vec3 c=mix(uZeichen*1.1,uZeichen*.38,rnd1);c*=.8+.45*hh(vec3(floor(q.x+.5*mod(re,2.)),re,2.));F=mix(mix(F,F*.5,bein),c,geb);gRau=mix(.52,.26,geb);}
          // Sternenglanz: feines Funkeln, das nur Pferde haben, die als Fohlen bei uns aufgewachsen sind
          if(uStern>.5){vec2 a=wo(R*30.),b=wo(R*13.+5.);float t1=pow(.5+.5*sin(uT*(1.1+a.y)+a.y*70.),5.),t2=pow(.5+.5*sin(uT*(.8+b.y)+b.y*50.),4.);gGlut+=vec3(.62,.86,1.)*(smoothstep(.13,.02,a.x)*step(.62,a.y)*t1*1.1+smoothstep(.10,.01,b.x)*step(.55,b.y)*t2*1.8)*smoothstep(.55,1.05,R.y)*(1.-istKopf*.6);}
          float vorn=smoothstep(.0,-.03,kp)*istKopf;
          if(uAbz>.5&&uAbz<1.5){vec2 q=vec2(R.x,kl-.15);float a=atan(q.x,q.y),r=length(q);F=mix(F,vec3(.86),vorn*smoothstep(.004,-.004,r-.016-.020*pow(abs(cos(a*2.)),7.)));}
          else if(uAbz>1.5&&uAbz<2.5){float b=.025+.005*(gH1-.5)+.004*vn(R*45.);F=mix(F,vec3(.86),vorn*smoothstep(b,b-.006,abs(R.x))*smoothstep(.02,.08,kl)*smoothstep(.56,.50,kl));}
          else if(uAbz>2.5){vec2 q=vec2(R.x,kl-.16);float a=length(q)-.032,b=length(q-vec2(.013,-.004))-.027;F=mix(F,vec3(.88),vorn*smoothstep(.003,-.003,max(a,-b)));}
          // Das gemalte Fell gibt Licht, Schatten, Haare und dunkle Beine; andere Farben tönen es
          float dt=min(1.45,hell);if(uEcht>1.5){float rein=1.-smoothstep(.01,.12,distance(F,uFell)),hl=dot(bild,vec3(.3,.6,.1))/.045;hl=1.3*hl/(1.+.30*hl);F=mix(F*max(hl,.13),bild*uTon,rein);}else{F*=mix(dt,dt*sqrt(dt),.5);F=mix(F,bild*1.04,uEcht*(1.-smoothstep(.02,.30,distance(F,uFell*mix(dt,dt*sqrt(dt),.5)))));}
          F*=1.+(gH1-.5)*.34+(gH2-.5)*.20;gRau=clamp(gRau+.24-.24*(gH2-.5),.45,.85);
          vec3 ap_=vec3(S.x,R.y,R.z)-vec3(${F.auge.map(v => v.toFixed(4))});float ar=length(vec2(dot(ap_.yz,vec2(.50,.86))*.80,dot(ap_.yz,vec2(.86,-.50))));gAug=smoothstep(.022,.017,ar)*smoothstep(.05,.03,abs(ap_.x))*smoothstep(.16,.07,hell);
          F=mix(F,bild,gAug);F+=uAugF*gAug*smoothstep(.017,.012,ar)*smoothstep(.004,.008,ar)*(.6+.4*sin(atan(ap_.y,ap_.z)*26.));gRau=mix(gRau,.08,gAug);
          float huf=smoothstep(.085,.070,R.y);F=mix(F,uEcht>1.5?bild*vec3(.85,.70,.52):bild,huf);if(huf>.01){vec3 hp=vec3(R.x*260.,R.y*14.,R.z*260.);float hf=vn(hp)*.6+vn(hp*vec3(2.3,1.6,2.3)+7.)*.4,hr=vn(vec3(R.x*9.,R.y*210.+vn(R*22.)*2.5,R.z*9.)),hh=clamp(R.y/.078,0.,1.);
            vec3 ho=mix(vec3(.115,.078,.054),vec3(.040,.030,.026),smoothstep(.35,.95,hh))*(.62+.62*hf)*(.84+.32*hr);ho=mix(ho,vec3(.155,.118,.088)*(.7+.5*hf),smoothstep(.20,.0,hh)*.55);ho*=mix(1.,.55,smoothstep(.80,.92,hh)*smoothstep(1.05,.94,hh));F=mix(F,ho*(.75+.5*clamp(dot(bild,vec3(.33))*9.,0.,1.)),huf*.88);gRau=mix(gRau,.40+.22*(1.-hf),huf);}gGlut*=(1.-huf)*(1.-gAug);
          gMu=(texture2D(uMusk,vec2((R.z+1.)/1.8,(R.y-.70))).rgb-.5)*smoothstep(.12,.55,abs(normalize(vN).x))*step(abs(R.z+.1),.9)*step(.7,R.y)*step(R.y,1.7);F*=clamp(1.+gMu.b*1.5,.6,1.25);
          // Dunkles Fell bekommt feine Haarlichter und zarte Äpfel, sonst wirkt es wie ein Loch im Bild
          {float du=smoothstep(.085,.02,dot(F,vec3(.3,.6,.1)))*(1.-gAug)*(1.-huf);vec2 dw=wo(S*vec3(8.5,9.5,9.5));float df=smoothstep(.62,.18,dw.x+(gH1-.5)*.18)*smoothstep(.55,1.0,R.y)*(1.-istKopf*.7);F+=du*(vec3(.0085,.0088,.0110)+F*.35)*(.45+.8*gH2+.5*gH1+1.25*df);}
          diffuseColor.rgb=F;`)
        .replace('#include <normal_fragment_maps>', `vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;
          mapN.xy*=normalScale*mix(1.15,.12,smoothstep(.72,.98,vR.y)*smoothstep(.78,.60,vR.z));mapN.xy+=gHn*.45*(1.-smoothstep(.10,.08,vR.y))*(1.-gAug);normal=normalize(normalize(tbn*mapN)-(vMz*gMu.r+vMy*gMu.g)*1.8);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRau+.05*gH1;')
        .replace('#include <emissivemap_fragment>', 'float rd=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.5),zu_r=smoothstep(.05,.3,vR.y);{vec3 oV=normalize((viewMatrix*vec4(.25,1.,.35,0.)).xyz),gN=normalize(vNormal);float mk=dot(normal-gN,oV),zu_=smoothstep(.08,.14,vR.y)*(1.-gAug);diffuseColor.rgb*=clamp(1.+1.9*mk*zu_,.5,1.6);diffuseColor.rgb*=mix(1.,.62+.36*smoothstep(-.45,.75,dot(gN,oV)),zu_);}totalEmissiveRadiance+=rd*uRa*(vec3(.10,.115,.14)+diffuseColor.rgb*.9)*zu_r+gGlut+diffuseColor.rgb*.10*rd;')
        // Seidiger Schimmer: breiter, weicher Glanz auf den gewölbten Muskeln, in der Fellfarbe getönt und von Haaren gebrochen
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {vec3 oV=normalize((viewMatrix*vec4(.25,1.,.35,0.)).xyz),Vv=normalize(vViewPosition),Hb=normalize(oV*.72+Vv),Ng=normalize(normalize(vNormal)*.62+normal*.38);float zu_=smoothstep(.10,.20,vR.y)*(1.-gAug),ha=.55+.9*gH1*.5+.45*gH2,b=max(dot(Ng,Hb),0.);
          vec3 ton=mix(vec3(1.),diffuseColor.rgb/(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)+.03),.78),Lu=reflectedLight.indirectDiffuse/(diffuseColor.rgb*.3183+.0015);
          reflectedLight.indirectSpecular+=Lu*ton*ha*zu_*(.022*pow(b,5.)+.044*pow(b,22.));
          #if NUM_DIR_LIGHTS > 0
          vec3 Li=reflectedLight.directDiffuse/(diffuseColor.rgb*.3183+.0015);float d=max(dot(Ng,normalize(directionalLights[0].direction+Vv)),0.);reflectedLight.directSpecular+=Li*ton*ha*zu_*(.012*pow(d,8.)+.034*pow(d,36.));
          #endif
          }`);
    };
    return m;
  }
  // Malt Netz und Flecken des Apfelmusters einmal auf die abgewickelte Haut: links und rechts nebeneinander, Ränder leicht verbreitert
  const RAND = { value: 0 };   // Lichtsaum um die Tiere, nur im Stall
  let apfelZ = null;
  function apfelMalen(maler) {
    if (apfelZ) return apfelZ.texture; const o = { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }, a = new T.WebGLRenderTarget(2048, 1024, { depthBuffer: false }), sz = new T.Scene(), ka = new T.Camera(), alt = maler.getRenderTarget(); apfelZ = new T.WebGLRenderTarget(2048, 1024, o); apfelZ.texture.anisotropy = 4;
    const m = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tRa: ZR }, vertexShader: 'varying vec3 R;void main(){R=vec3(position.x,position.y,-position.z);gl_Position=vec4(uv.x-(position.x>0.?0.:1.),uv.y*2.-1.,0.,1.);}', fragmentShader: 'varying vec3 R;' + RAUSCH + 'void main(){vec3 q=R*vec3(13.,12.5,12.)+vec3(fb(R*5.),fb(R*5.+9.),fb(R*5.+21.))*1.5+(vn(R*34.)-.5)*.35;vec3 c=wo3(q);gl_FragColor=vec4(c.x/1.6,(c.y-c.x)/1.2,c.z,.30+.70*smoothstep(.30,.58,fb(R*2.1+5.)));}' });
    const k = new T.Mesh(koerper(), m); k.frustumCulled = false; sz.add(k); const fa = maler.getClearColor(new T.Color()), al = maler.getClearAlpha(); maler.setClearColor('#000000', 0); maler.setRenderTarget(a); maler.clear(); maler.render(sz, ka); maler.setClearColor(fa, al); sz.remove(k);
    const b = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: a.texture } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;void main(){vec4 c=texture2D(t,v);for(int r=1;r<9&&c.a<.2;r++)for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 d=texture2D(t,v+vec2(cos(a),sin(a))*float(r)/vec2(2048.,1024.));if(d.a>c.a)c=d;}gl_FragColor=c.a<.2?vec4(.35,.25,.5,.6):c;}' })); b.frustumCulled = false; sz.add(b); maler.setRenderTarget(apfelZ); maler.render(sz, ka); maler.setRenderTarget(alt); a.dispose(); b.geometry.dispose(); b.material.dispose(); m.dispose(); return apfelZ.texture;
  }
  let haarBild = null;
  let prachtBild = null; const haarLaden = n => { const t = new T.TextureLoader(LADER).load('bilder/' + n + '.webp'); t.flipY = false; t.anisotropy = 8; return t; };
  // teil: 'kern' = deckende Haare, 'saum' = weich auslaufende Haarränder, 'schatten' = nur für den Schattenwurf
  function haarStoff(U, teil) {
    if (!haarBild) { haarBild = haarLaden('haar'); prachtBild = haarLaden('pracht'); }
    const m = teil === 'schatten' ? new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }) : new T.MeshStandardMaterial(Object.assign({ roughness: .42, metalness: 0, side: T.DoubleSide }, teil === 'saum' ? { transparent: true, depthWrite: false } : { alphaToCoverage: true }));
    m.customProgramCacheKey = () => 'haar-' + teil;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uHaarBild: { value: haarBild }, uPracht: { value: prachtBild } });
      s.vertexShader = 'attribute vec4 aL;varying vec4 vL;uniform vec3 uZug;uniform float uT,uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vL=aL;float fx=aL.x*aL.x,ph=aL.z*1.9;if(aL.w<2.5||aL.w>3.5){transformed+=uZug*fx;float wi=.018+.05*uWind;transformed+=vec3(sin(uT*(2.1+uWind*5.)+ph+aL.x*3.5),.4*sin(uT*(2.7+uWind*6.)+ph*1.7+aL.x*4.),.7*sin(uT*(1.8+uWind*5.5)+ph*2.3+aL.x*3.))*fx*wi;
        if(aL.w>.5&&aL.w<1.5)transformed+=vec3(sin(uT*7.+aL.z*19.+aL.x*6.),.5*sin(uT*9.+aL.z*31.+aL.x*5.),cos(uT*6.+aL.z*13.+aL.x*7.))*aL.x*.03;}`);
      const deck = `
          float t=vL.x,u=vL.y,id=vL.z,A=1.;vec4 hb=vec4(1.);
          if(vL.w<.5){float sn=floor(id*7.999),sp=fract(id*39.7)<.5?u:1.-u;hb=texture2D(uHaarBild,vec2((sn+clamp(sp,.012,.988))/8.,.006+t*.988));A=hb.a;}
          else if(vL.w<1.5){float fe=vn(vec3(u*3.+id*57.,id*91.,t*3.2-uT*2.6)),k=1.-abs(u-.5)*2.;hb.r=fe;A=smoothstep(.0,.55,k-.25*(1.-fe))*(1.-smoothstep(.35,1.,t+(fe-.5)*.7));}
          else if(vL.w<2.5){hb=texture2D(uPracht,vec2(clamp(u,.01,.99),1.-t*.99));A=hb.a;}
          else if(vL.w>3.5){float lg=fract(t*3.+id*7.);hb=texture2D(uHaarBild,vec2((6.08+.84*abs(u*2.-1.))/8.,.04+.5*abs(lg*2.-1.)));}
`, kopf = 'varying vec4 vL;uniform vec3 uHaar,uHaar2,uMetall;uniform float uT;uniform sampler2D uHaarBild,uPracht;float gMet;vec3 gGl;\n' + RAUSCH;
      if (teil === 'schatten') { s.fragmentShader = kopf + s.fragmentShader.replace('void main() {', 'void main() {' + deck + 'if(A<.4)discard;'); return; }
      s.fragmentShader = kopf + s.fragmentShader
        .replace('#include <color_fragment>', deck + `
          gMet=0.;gGl=vec3(0.);vec3 C;
          ${teil === 'saum' ? 'if(A<.02||vL.w>2.5)discard;diffuseColor.a=A;' : 'float ha=clamp((A-.5)/max(fwidth(A),.10)+.5,0.,1.);if(ha<.06)discard;diffuseColor.a=ha;'}
          if(vL.w<.5){float r=hb.r;C=mix(uHaar,uHaar2,smoothstep(.30,.95,t+(id*8.-floor(id*8.)-.5)*.30)*(floor(id*8.)==6.?0.:1.));C*=(.10+1.10*r*r)*(.90+.20*fract(id*17.3))*(.72+.28*smoothstep(0.,.16,t));}
          else if(vL.w<1.5){float fe=hb.r;C=mix(uHaar,uHaar2,smoothstep(.0,.75,t+(.5-abs(u-.5))*-.3+.1))*(.65+.6*fe);gGl=C*C*(2.3-1.3*t)+C*.40;}
          else if(vL.w<2.5){float ba=.12+1.05*hb.r*hb.r,kr=hb.g*(1.-hb.b);C=mix(uHaar,uHaar2,smoothstep(.35,.85,t))*ba;C=mix(C,uHaar2*1.3*ba+.03,hb.g);C=mix(C,uMetall*ba*1.1,smoothstep(.25,.5,hb.g)*(1.-smoothstep(.55,.8,hb.g))+smoothstep(.25,.5,hb.b)*(1.-smoothstep(.55,.8,hb.b)));C=mix(C,vec3(.012,.02,.07)*(1.+ba),smoothstep(.6,.9,hb.b));gGl=uHaar2*uHaar2*kr*.18;gMet=.15*hb.g;}
          else if(vL.w<3.5){C=uMetall;gMet=1.;}
          else{C=mix(uHaar,uHaar2,smoothstep(.2,1.,t))*(.10+1.05*hb.r*hb.r);}
          diffuseColor.rgb=C;`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);if(vL.w>.5&&vL.w<2.5&&!gl_FrontFacing)normal=-normal;vec3 nonPerturbedNormal=normal;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.46,.25,gMet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMet;')
        .replace('#include <emissivemap_fragment>', 'float rd=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);totalEmissiveRadiance+=gGl+diffuseColor.rgb*rd*.35*(1.-gMet)+diffuseColor.rgb*.10*(1.-gMet);');
    };
    return m;
  }

  // ---------- Haare als Strähnen ----------
  class Straehnen {
    constructor() { this.p = []; this.i = []; this.l = []; this.n = []; this.si = []; this.sw = []; this.z = 0; }
    // Band entlang einer Linie; seite(t) = Breitenrichtung, art: 0 Haar, 1 Flamme, 2 Prachtfeder, 3 Metall, 4 Zopf
    // o.sorte = Spalte im Haarbild (0-3 Locken, 4-5 locker, 6 Unterlage, 7 Bürste), o.huelle(P,t) = Richtung der gemeinsamen Oberfläche: so liegt das Licht auf dem ganzen Haar statt auf jedem Streifen
    band(linie, breite, seite, gewicht, art, segmente, quer, wolb, o) {
      o = o || {}; const n = segmente || 9, m = quer || 4, so = o.sorte === undefined ? Math.floor(rnd() * 4) : o.sorte, id = art ? rnd() : (so + .02 + .95 * rnd()) / 8, basis = this.z, fb = art ? 1 : so > 5 ? 1.1 : 2.1;
      for (let k = 0; k <= n; k++) {
        const t = k / n, P = linie(t), S = seite(t, P), b = breite(t) * fb, Q = linie(Math.min(1, t + .02)), D = Q.clone().sub(linie(Math.max(0, t - .02))).normalize(), N = new T.Vector3().crossVectors(D, S).normalize(), H = o.huelle && o.huelle(P, t).normalize(); if (H && H.dot(N) < 0) N.negate();
        for (let j = 0; j <= m; j++) { const u = j / m, x = (u - .5) * 2, q = P.clone().addScaledVector(S, x * b).addScaledVector(N, (1 - x * x) * b * (wolb === undefined ? art ? .45 : .22 : wolb)); this.punkt(q, t, u, id, art, gewicht, H && H.clone().addScaledVector(S, x * .45).normalize()); }
      }
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = basis + k * (m + 1) + j, b = a + m + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    rohr(linie, radius, gewicht, art, segmente, rund, flex) {
      const n = segmente, m = rund, basis = this.z, id = rnd(), gw = typeof gewicht === 'function' ? gewicht : () => gewicht; let A = null;
      for (let k = 0; k <= n; k++) {
        const t = k / n, P = linie(t), D = linie(Math.min(1, t + .01)).sub(linie(Math.max(0, t - .01))).normalize(); if (!A) A = new T.Vector3(1, 0, .01); A = A.addScaledVector(D, -A.dot(D)).normalize(); const Bv = D.clone().cross(A);
        for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, r = radius(t, a), N = A.clone().multiplyScalar(Math.cos(a)).addScaledVector(Bv, Math.sin(a)); this.punkt(P.clone().addScaledVector(N, r), flex === undefined ? t : typeof flex === 'function' ? flex(t) : flex, j / m, id, art, gw(t), N); }
      }
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = basis + k * (m + 1) + j, b = a + m + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    // Geflochtener Zopf: drei Stränge laufen abwechselnd über die Mitte. S = Breite, D = nach vorn zum Betrachter
    flechte(linie, r, wie, gewicht, S, D, seg, flex) {
      for (let k = 0; k < 3; k++) this.rohr(t => { const p = 6.2832 * (wie * t + k / 3), R = r(t); return linie(t).addScaledVector(S, R * .60 * Math.sin(p)).addScaledVector(D, R * .36 * Math.sin(2 * p)); }, t => r(t) * .56 * Math.min(1, .5 + t * 12), gewicht, 4, seg, 9, flex);
    }
    punkt(q, t, u, id, art, g, n) { this.p.push(q.x, q.y, q.z); n ? this.n.push(n.x, n.y, n.z) : this.n.push(9, 9, 9); this.l.push(t, u, id, art); this.si.push(g[0], g[2], 0, 0); this.sw.push(g[1], 1 - g[1], 0, 0); this.z++; }
    fertig() {
      const g = new T.BufferGeometry(), f = (n, a, s, A) => g.setAttribute(n, new T.BufferAttribute(new (A || Float32Array)(a), s));
      f('position', this.p, 3); f('aL', this.l, 4); f('skinIndex', this.si, 4, Uint8Array); f('skinWeight', this.sw, 4); g.setIndex(this.i); g.computeVertexNormals(); const n = g.attributes.normal.array; this.n.forEach((v, i) => { if (v < 5) n[i] = v; }); return g;
    }
  }
  // ---------- Einzelne Haare ----------
  // Jedes Haar ist ein eigener dünner Faden, der sich zur Kamera dreht. aH = Richtung nach außen + Seite, aL = Lage am Haar, Zufall je Haar, Zufall je Strähne, Tiefe im Haar
  // Die Stützpunkte liegen dort dichter, wo das Haar sich biegt, und bei jedem Haar etwas anders: so bleibt jeder Bogen rund
  class Faeden {
    constructor() { this.f = []; this.fn = 13; }
    faden(linie, aussen, g, id, str, tief, weit) { this.f.push([linie, aussen, g, id, str, tief, weit === undefined ? 1 : weit]); }   // weit = wie weit das Haar reicht (1 = bis ganz unten): danach richtet sich die Farbe
    fertig() {
      const FN = this.fn, NF = 26, N = this.f.length, M = (FN + 1) * 2, z = N * M, p = new Float32Array(z * 3), n = new Int8Array(z * 4), h = new Int8Array(z * 4), l = new Uint8Array(z * 4), si = new Uint8Array(z * 4), sw = new Uint8Array(z * 4), ix = new Uint32Array(N * FN * 6), D = new T.Vector3();
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), a = this.f[i]; this.f[i] = this.f[j]; this.f[j] = a; }       // gemischt: in der Ferne genügt ein Teil der Haare
      const B = v => Math.round(klemm(v, 0, 1) * 255), I = v => Math.round(klemm(v, -1, 1) * 127); let o = 0, q = 0;
      this.f.forEach(([linie, aussen, g, id, str, tief, weit]) => {
        const W = B(g[1]), R = [], w = [0], Q = [], TT = []; for (let k = 0; k <= NF; k++) R.push(linie(k / NF));
        for (let k = 1; k <= NF; k++) { let b = 0; if (k < NF) { const a = R[k - 1], c = R[k], d = R[k + 1], ux = c.x - a.x, uy = c.y - a.y, uz = c.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z; b = Math.acos(klemm((ux * vx + uy * vy + uz * vz) / (Math.sqrt((ux * ux + uy * uy + uz * uz) * (vx * vx + vy * vy + vz * vz)) + 1e-9), -1, 1)); } w.push(w[k - 1] + .045 + Math.min(b, .5)); }
        for (let k = 0, j = 0; k <= FN; k++) { const z = w[NF] * klemm((k + (k && k < FN ? (id - .5) * .9 : 0)) / FN, 0, 1); while (j < NF - 1 && w[j + 1] < z) j++; const u = klemm((z - w[j]) / (w[j + 1] - w[j]), 0, 1), a = R[Math.max(0, j - 1)], b = R[j], c = R[j + 1], d = R[Math.min(NF, j + 2)], cr = e => b[e] + .5 * u * (c[e] - a[e] + u * (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e] + u * (3 * (b[e] - c[e]) + d[e] - a[e]))); TT.push((j + u) / NF); Q.push(new T.Vector3(cr('x'), cr('y'), cr('z'))); }
        for (let k = 0; k <= FN; k++) { const P = Q[k], t = TT[k], H = aussen(P, t).normalize(); D.copy(Q[Math.min(FN, k + 1)]).sub(Q[Math.max(0, k - 1)]).normalize();
          for (let e = -1; e < 2; e += 2) { p[o * 3] = P.x; p[o * 3 + 1] = P.y; p[o * 3 + 2] = P.z; const a = o * 4; n[a] = I(D.x); n[a + 1] = I(D.y); n[a + 2] = I(D.z); h[a] = I(H.x); h[a + 1] = I(H.y); h[a + 2] = I(H.z); h[a + 3] = e * I(klemm(weit, .1, 1)); l[a] = B(t); l[a + 1] = B(id); l[a + 2] = B(str); l[a + 3] = B(typeof tief === 'function' ? tief(t) : tief); si[a] = g[0]; si[a + 1] = g[2]; sw[a] = W; sw[a + 1] = 255 - W; o++; }
          if (k < FN) { const b = o - 2; ix[q++] = b; ix[q++] = b + 1; ix[q++] = b + 2; ix[q++] = b + 1; ix[q++] = b + 3; ix[q++] = b + 2; } }
      });
      const G = new T.BufferGeometry(); G.userData.fn = FN; const A = (k, a, c, nor) => G.setAttribute(k, new T.BufferAttribute(a, c, nor)); A('position', p, 3); A('normal', n, 4, true); A('aH', h, 4, true); A('aL', l, 4, true); A('skinIndex', si, 4); A('skinWeight', sw, 4, true); G.setIndex(new T.BufferAttribute(ix, 1)); return G;
    }
  }
  function fadenStoff(U, schatten) {
    const m = schatten ? new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }) : new T.MeshStandardMaterial({ roughness: .85, metalness: 0, side: T.DoubleSide, alphaToCoverage: true });
    m.customProgramCacheKey = () => 'faden' + (schatten ? 's' : '');
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec4 aL,aH;varying vec4 vL;varying vec3 vH,vZ;varying float vPx,vBr,vWeit;uniform vec3 uZug;uniform float uT,uWind,uBildH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vL=aL;vWeit=abs(aH.w);float fx=aL.x*aL.x,ph=aL.z*11.+aL.y*.7;transformed+=uZug*fx;transformed+=vec3(sin(uT*(2.1+uWind*5.)+ph+aL.x*3.5),.4*sin(uT*(2.7+uWind*6.)+ph*1.7+aL.x*4.),.7*sin(uT*(1.8+uWind*5.5)+ph*2.3+aL.x*3.))*fx*(.014+.045*uWind);`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        mat3 bm=mat3(boneMatX)*skinWeight.x+mat3(boneMatY)*skinWeight.y;bm=mat3(modelViewMatrix)*mat3(bindMatrixInverse)*bm*mat3(bindMatrix);
        vZ=normalize(bm*normal);vH=normalize(bm*aH.xyz);float br=${schatten ? '.0050' : '.00088'}*(1.-.62*smoothstep(.5,1.,aL.x));
        ${schatten ? 'mvPosition.xyz+=normalize(cross(vZ,vec3(0.,0.,1.))+1e-5)*sign(aH.w)*br;' : 'float px=-mvPosition.z*2./(projectionMatrix[1][1]*uBildH);vPx=px;vBr=br;mvPosition.xyz+=normalize(cross(vZ,mvPosition.xyz))*sign(aH.w)*max(br,px*.55);'}
        gl_Position=projectionMatrix*mvPosition;`);
      if (schatten) return;
      s.fragmentShader = 'varying vec4 vL;varying vec3 vH,vZ;varying float vPx,vBr,vWeit;uniform vec3 uHaar,uHaar2;uniform float uStr;\n' + s.fragmentShader
        .replace('#include <color_fragment>', `
          float fern=1./(1.+vPx*260.),ti=vL.w,zu=fract(vL.z*5.17+.13),ab=mix(-.20,.52,zu),hx=vL.x*vWeit+(vL.y-.5)*.16,sp=smoothstep(ab,ab+.92,hx);
          sp=zu>.80?sp*.40:sp;if(uStr>.5)sp=(zu<.42?.02:zu<.64?.27:zu<.84?.52:.88)+(vL.y-.5)*.10;sp=clamp(sp,0.,1.);   // je Strähne eine eigene Färbung: entweder langer Verlauf mit verschiedenem Beginn oder durchgehend
         
          vec3 h1=sqrt(uHaar),h2=sqrt(uHaar2)*.95,wm=step(uHaar.b,uHaar.r)*clamp((uHaar.r-uHaar.b)*2.5,0.,1.)*vec3(1.),z1=mix(h1,h2,.26)+wm*vec3(.10,.07,-.05),z2=mix(h1,h2,.58)+wm*vec3(.10,.03,-.02);z1=mix(z1,vec3(dot(z1,vec3(.34,.5,.16)))*vec3(1.12,.97,.98),.22*wm.r);z2=mix(z2,vec3(dot(z2,vec3(.34,.5,.16)))*vec3(1.06,.98,1.02),.32*wm.r);
          vec3 C=sp<.33?mix(h1,z1,sp*3.):sp<.66?mix(z1,z2,sp*3.-1.):mix(z2,h2,min(1.,sp*3.-2.));C*=C;float mx=max(max(C.r,C.g),C.b),sa=(mx-min(min(C.r,C.g),C.b))/(mx+.001);C=mix(C,vec3(dot(C,vec3(.3,.5,.2))),.10*sa)*(1.-.14*sa*(1.-sp));   // rot geht über Kupfer und Rosé ins Helle

          C*=(1.+(vL.y-.5)*.26*fern)*(.60+.52*fract(vL.z*7.3))*mix(mix(.20,.10,fern),1.,pow(ti,1.6))*(.42+.58*smoothstep(0.,.50,vL.x));diffuseColor.rgb=C;`)
        .replace('#include <normal_fragment_begin>', 'vec3 Z=normalize(vZ),normal=normalize(vH-Z*dot(vH,Z)*.9+cross(Z,vH)*(vL.z-.5)*.7);vec3 nonPerturbedNormal=normal;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          {vec3 Li=reflectedLight.directDiffuse/(diffuseColor.rgb*.3183+.0015),Ha=normalize(directionalLights[0].direction+normalize(vViewPosition));
          float a1=dot(normalize(Z+normal*(-.10+(vL.y-.5)*.22+(vL.z-.5)*.16)),Ha),a2=dot(normalize(Z+normal*(.14+(vL.y-.5)*.30+(vL.z-.5)*.2)),Ha),s1=pow(max(0.,1.-a1*a1),45.),s2=pow(max(0.,1.-a2*a2),11.);
          vec3 Fa=diffuseColor.rgb/(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)+.05);reflectedLight.directSpecular+=Li*ti*(s1*.036*mix(vec3(1.),Fa,.45)+s2*(.030*Fa+.17*diffuseColor.rgb));}
          #endif`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.-.8*smoothstep(.80,1.,vL.x);');
    };
    return m;
  }

  // Haarstreifen: schmale gebogene Streifen mit dem Bild echter Strähnen, in mehreren Lagen von innen nach außen
  class Karten {
    constructor() { this.k = []; }
    // linie(t) Mitte, quer(t, D) Richtung der Breite, breit(t), g Knochen, art 0-7 Spalte im Bild, str Strähne, tief(t) 0 innen bis 1 außen, weit Reichweite, ts Stützstellen, lage Reihenfolge
    streifen(o) { this.k.push(o); }
    fertig() {
      const Q = 3, D = new T.Vector3(), S = new T.Vector3(), NN = new T.Vector3(), B = v => Math.round(klemm(v, 0, 1) * 255), I = v => Math.round(klemm(v, -1, 1) * 127);
      this.k.sort((a, b) => a.lage - b.lage); let z = 0, zi = 0; this.k.forEach(k => { z += k.ts.length * (Q + 1); zi += (k.ts.length - 1) * Q * 6; });
      const p = new Float32Array(z * 3), n = new Int8Array(z * 4), h = new Int8Array(z * 4), uv = new Float32Array(z * 2), l = new Uint8Array(z * 4), si = new Uint8Array(z * 4), sw = new Uint8Array(z * 4), ap = new Uint8Array(z * 2), ix = new Uint32Array(zi); let o = 0, q = 0;
      this.k.forEach(k => {
        const P = k.ts.map(t => k.linie(t, 0)), W = B(k.g[1]), m = P.length - 1, streich = P => { for (let z = 0; z < (k.glatt || 0); z++) { let v = P[0].clone(); for (let i = 1; i < m; i++) { const h = P[i].clone(); P[i].multiplyScalar(2).add(v).add(P[i + 1]).multiplyScalar(.25); v = h; } } return P; }; streich(P);
        // schmiegt sich an: jede Haarspalte der Bahn liegt für sich auf der Rundung von Hals, Stirn oder Schweif
        const X = k.eng ? Array.from({ length: Q + 1 }, (x, j) => streich(k.ts.map(t => k.linie(t, (j / Q * 2 - 1) * k.breit(t) * .5)))) : null;
        for (let i = 0; i <= m; i++) {
          const t = k.ts[i]; D.copy(P[Math.min(m, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); S.copy(k.quer(t, D)).addScaledVector(D, -D.dot(k.quer(t, D))).normalize(); if (X) S.copy(X[Q][i]).sub(X[0][i]).addScaledVector(D, -D.dot(S)).normalize(); if (k.dreh) S.applyAxisAngle(D, k.dreh * sanft(.1, .6, t)); NN.copy(S).cross(D).normalize();
          for (let j = 0; j <= Q; j++) { const u = j / Q * 2 - 1, b = k.breit(t) * .5, w = o * 3, a = o * 4, wo = k.woelb * b * (1 - u * u);
            const x = X ? X[j][i] : P[i], e = X ? 0 : u * b; p[w] = x.x + S.x * e + NN.x * wo; p[w + 1] = x.y + S.y * e + NN.y * wo; p[w + 2] = x.z + S.z * e + NN.z * wo;
            n[a] = I(D.x); n[a + 1] = I(D.y); n[a + 2] = I(D.z); const ax = NN.x + S.x * u * .55, ay = NN.y + S.y * u * .55, az = NN.z + S.z * u * .55, le = Math.hypot(ax, ay, az); h[a] = I(ax / le); h[a + 1] = I(ay / le); h[a + 2] = I(az / le);
            uv[o * 2] = (k.art + .5 + (k.kehr ? -u : u) * .5) / 8; uv[o * 2 + 1] = misch(k.v0 || 0, 1, t); l[a] = B(t); l[a + 1] = B(k.weit); l[a + 2] = B(k.str); l[a + 3] = B(k.tief(t)); ap[o * 2] = B(1 - (k.spaet || 0)); ap[o * 2 + 1] = Math.round(16 * (k.zone ? k.zone(t) : 0)); si[a] = k.g[0]; si[a + 1] = k.g[2]; sw[a] = W; sw[a + 1] = 255 - W;
            if (i < m && j < Q) { ix[q++] = o; ix[q++] = o + Q + 1; ix[q++] = o + 1; ix[q++] = o + 1; ix[q++] = o + Q + 1; ix[q++] = o + Q + 2; } o++; }
        }
      });
      const G = new T.BufferGeometry(), A = (k, a, c, nor) => G.setAttribute(k, new T.BufferAttribute(a, c, nor)); A('position', p, 3); A('normal', n, 4, true); A('aH', h, 4, true); A('aP', ap, 2); A('uv', uv, 2); A('aL', l, 4, true); A('skinIndex', si, 4); A('skinWeight', sw, 4, true); G.setIndex(new T.BufferAttribute(ix, 1));
      // für die Ferne und den Schatten: dieselben Punkte, je Streifen nur jede zweite Reihe und die beiden Ränder
      const F2 = new T.BufferGeometry(), fi = []; for (const k in G.attributes) F2.setAttribute(k, G.attributes[k]); let an = 0; this.k.forEach(k => { const m = k.ts.length - 1, w = Q + 1; for (let i = 0; i < m; i += 2) { const a = an + i * w, b = an + Math.min(m, i + 2) * w; fi.push(a, b, a + Q, a + Q, b, b + Q); } an += (m + 1) * w; }); F2.setIndex(new T.BufferAttribute(new Uint32Array(fi), 1)); G.userData.fern = F2; return G;
    }
  }
  class Tuch {
    constructor() { this.k = []; }
    // punkt(q, t), bild(q, t) Lage im Bild, g(q) Knochen, tief(q, t), weit(q), nq mal nt Felder, seite 1 oder -1
    lage(o) { this.k.push(o); }
    fertig() {
      const B = v => Math.round(klemm(v, 0, 1) * 255), I = v => Math.round(klemm(v, -1, 1) * 127), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); let z = 0, zi = 0, o = 0, x = 0; this.k.forEach(k => { z += (k.nq + 1) * (k.nt + 1); zi += k.nq * k.nt * 6; });
      const p = new Float32Array(z * 3), n = new Int8Array(z * 4), h = new Int8Array(z * 4), uv = new Float32Array(z * 2), l = new Uint8Array(z * 4), ap = new Uint8Array(z * 2), si = new Uint8Array(z * 4), sw = new Uint8Array(z * 4), ix = new Uint32Array(zi);
      this.k.forEach((k, e) => { const P = []; for (let i = 0; i <= k.nq; i++) for (let j = 0; j <= k.nt; j++) P.push(k.punkt(i / k.nq, Math.pow(j / k.nt, 1.25))); const H = (i, j) => P[klemm(i, 0, k.nq) * (k.nt + 1) + klemm(j, 0, k.nt)];
        for (let i = 0; i <= k.nq; i++) { const q = i / k.nq, g = k.g(q); for (let j = 0; j <= k.nt; j++) { const t = Math.pow(j / k.nt, 1.25), v = H(i, j), d = o * 4, m = k.bild(q, t); a.copy(H(i, j + 1)).sub(H(i, j - 1)).normalize(); b.copy(H(i + 1, j)).sub(H(i - 1, j)); c.crossVectors(b, a).normalize().multiplyScalar(k.seite || 1);
          p[o * 3] = v.x; p[o * 3 + 1] = v.y; p[o * 3 + 2] = v.z; n[d] = I(a.x); n[d + 1] = I(a.y); n[d + 2] = I(a.z); h[d] = I(c.x); h[d + 1] = I(c.y); h[d + 2] = I(c.z); uv[o * 2] = m[0]; uv[o * 2 + 1] = m[1]; l[d] = B(k.farb ? misch(k.farb[0], k.farb[1], t) : t); l[d + 1] = B(k.weit(q)); l[d + 2] = B((e + .5) / 7); l[d + 3] = B(k.tief(q, t)); ap[o * 2] = B(k.rand ? k.rand(q, t) : 1); ap[o * 2 + 1] = Math.round(16 * (k.zone ? k.zone(q, t) : 0)); si[d] = g[0]; si[d + 1] = g[2]; sw[d] = B(g[1]); sw[d + 1] = 255 - sw[d];
          if (i < k.nq && j < k.nt) { const w = k.nt + 1; ix[x++] = o; ix[x++] = o + 1; ix[x++] = o + w; ix[x++] = o + 1; ix[x++] = o + w + 1; ix[x++] = o + w; } o++; } } });
      const G = new T.BufferGeometry(), A = (k, a, c, nor) => G.setAttribute(k, new T.BufferAttribute(a, c, nor)); A('position', p, 3); A('normal', n, 4, true); A('aH', h, 4, true); A('uv', uv, 2); A('aL', l, 4, true); A('aP', ap, 2); A('skinIndex', si, 4); A('skinWeight', sw, 4, true); G.setIndex(new T.BufferAttribute(ix, 1));
      // für die Ferne: dieselben Punkte, aber nur jede zweite Reihe und Spalte
      const F2 = new T.BufferGeometry(), fi = []; for (const k in G.attributes) F2.setAttribute(k, G.attributes[k]); let an = 0; const stufen = m => { const l = []; for (let i = 0; i < m; i += 2) l.push(i); l.push(m); return l; }; this.k.forEach(k => { const w = k.nt + 1, I2 = stufen(k.nq), J2 = stufen(k.nt); for (let a = 0; a + 1 < I2.length; a++) for (let b = 0; b + 1 < J2.length; b++) { const e = an + I2[a] * w + J2[b], f = an + I2[a] * w + J2[b + 1], g = an + I2[a + 1] * w + J2[b], h = an + I2[a + 1] * w + J2[b + 1]; fi.push(e, f, g, f, h, g); } an += (k.nq + 1) * w; }); F2.setIndex(new T.BufferAttribute(new Uint32Array(fi), 1)); G.userData.fern = F2; return G;
    }
  }
  const farbfeld = x => { const i = Math.floor(x), f = sanft(.3, .7, x - i), z = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }; return misch(z(i), z(i + 1), f); };
  let straehnB = null, maehneB = null;
  function kartenStoff(U, teil, tuch) {
    if (tuch && !maehneB) { maehneB = new T.TextureLoader(LADER).load('bilder/maehne.webp'); maehneB.flipY = false; maehneB.wrapS = T.MirroredRepeatWrapping; maehneB.anisotropy = 8; }
    if (!straehnB) { straehnB = new T.TextureLoader(LADER).load('bilder/straehnen.webp'); straehnB.flipY = false; straehnB.anisotropy = 8; }
    const schatten = teil === 'schatten', saum = teil === 'saum', m = schatten ? new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }) : new T.MeshStandardMaterial({ roughness: .9, metalness: 0, side: T.DoubleSide, transparent: saum, depthWrite: !saum, forceSinglePass: true });
    m.customProgramCacheKey = () => 'karten' + teil + (tuch ? 't' : '');
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.uniforms.uSB = { value: tuch ? maehneB : straehnB };
      s.vertexShader = 'attribute vec2 aP;varying vec2 vP;uniform float uPf[16];\nattribute vec4 aL,aH;varying vec4 vL;varying vec3 vH,vZ;varying vec2 vS;uniform vec3 uZug;uniform float uT,uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float zo_=aP.y/16.;int zi_=int(zo_);vP=vec2(aP.x/255.,mix(uPf[zi_],uPf[min(zi_+1,15)],fract(zo_)));vL=aL;vS=uv;float fx=aL.x*aL.x,ph=aL.z*7.+position.z*3.;transformed+=uZug*fx;transformed.x+=sign(position.x)*length(uZug)*fx*.46*step(zo_,6.9);transformed+=vec3(sin(uT*(2.1+uWind*5.)+ph+aL.x*3.5),.4*sin(uT*(2.7+uWind*6.)+ph*1.7+aL.x*4.),.7*sin(uT*(1.8+uWind*5.5)+ph*2.3+aL.x*3.))*fx*(.012+.045*uWind);${tuch ? '' : 'transformed+=vec3(sin(aL.x*13.+aL.z*70.),.5*sin(aL.x*17.+aL.z*90.),sin(aL.x*11.+aL.z*110.))*aL.x*(1.-vP.y)*.007;'}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        mat3 bm=mat3(boneMatX)*skinWeight.x+mat3(boneMatY)*skinWeight.y;bm=mat3(modelViewMatrix)*mat3(bindMatrixInverse)*bm*mat3(bindMatrix);vZ=normalize(bm*normal);vH=normalize(bm*aH.xyz);`);
      const ZUFALL = 'varying vec2 vP;' + 'float zz(float n){return fract(sin(n*91.17)*4375.85);}float zr(float x){float i=floor(x),f=x-i;return mix(zz(i),zz(i+1.),f*f*(3.-2.*f));}\n';
      // Gestriegeltes Haar (pf = 1): statt des gespaltenen Bildrands laufen einzelne Strähnen glatt und spitz zu
      const holen = tuch ? `const vec2 GR_=vec2(2048.,1024.);float pf=vP.y;vec2 vQ=vec2(vS.x,vS.y*mix(1.,.84,pf));vec3 sb=texture2D(uSB,vQ).rgb;vec2 dx_=dFdx(vQ)*GR_,dy_=dFdy(vQ)*GR_;float lo_=max(0.,.5*log2(max(dot(dx_,dx_),dot(dy_,dy_)))),al=clamp(sb.b*(1.+lo_*.22),0.,1.)*smoothstep(0.,.02,vL.x);
        {float sx=vS.x*120.+floor(vL.z*7.)*13.+.9*sin(vL.x*4.+vS.x*20.),sc=floor(sx),sf=1.-abs(2.*(sx-sc)-1.),en=.86+.12*zr(sx*.13+40.)+.10*zz(sc);al*=mix(1.,smoothstep(-.06,.30,sf+.30-1.36*smoothstep(en-.20,en,vL.x)),pf);al*=smoothstep(0.,.5,vP.x*1.6-.6*(1.-sb.r));}` : `const vec2 GR_=vec2(2048.,2048.);vec3 sb=texture2D(uSB,vS).rgb;vec2 dx_=dFdx(vS)*GR_,dy_=dFdy(vS)*GR_;float lo_=max(0.,.5*log2(max(dot(dx_,dx_),dot(dy_,dy_)))),al=clamp(sb.b*(1.+lo_*.22),0.,1.)*smoothstep(0.,.02,vL.x);`;
      if (schatten) { s.fragmentShader = 'varying vec4 vL;varying vec2 vS;uniform sampler2D uSB;\n' + ZUFALL + s.fragmentShader.replace('#include <clipping_planes_fragment>', holen + 'if(al<.5)discard;'); return; }
      s.fragmentShader = 'varying vec4 vL;varying vec3 vH,vZ;varying vec2 vS;uniform sampler2D uSB;uniform vec3 uHaar,uHaar2;uniform float uStr;float gHaarA;\n' + ZUFALL + s.fragmentShader
        .replace('#include <color_fragment>', holen + `
          ${saum ? 'gHaarA=al*.96;if(al<.03||al>.90)discard;' : 'gHaarA=1.;if(al<.80)discard;'}
${tuch ? `float wz=vS.x+(sb.g-.5)/3.,fern=1./(1.+lo_*.5),ti=vL.w,lo=zr(wz*46.+floor(vL.z*7.)*31.),zu=clamp(zr(wz*17.+3.+floor(vL.z*7.)*13.),0.,1.),hx=vL.x*vL.y+(lo-.5)*.16+(sb.r-.5)*.16,ab=mix(.03,.34,zu),sp=smoothstep(ab,ab+.84,hx);sb.g=.86;
          if(uStr>.5)sp=(zu<.40?.02:zu<.60?.27:zu<.78?.52:.88)+(sb.r-.5)*.30;` : `          sb.g=mix(.80,sb.g,smoothstep(.45,1.,al));sb.r=mix(.52,sb.r,smoothstep(.35,.95,al));
          float fern=1./(1.+lo_*.5),ti=vL.w,zu=vL.z,ab=mix(.0,.20,zu)+(1.-vP.x)*.6,hx=vL.x*vL.y+(sb.r-.5)*.34,sp=smoothstep(ab,ab+mix(.60,.86,vP.x),hx);
          if(uStr>.5)sp=(zu<.42?.02:zu<.64?.27:zu<.84?.52:.88)+(sb.r-.5)*.30;`}
          sp=clamp(sp,0.,1.);   // je Strähne eine eigene Färbung: langer Verlauf mit verschiedenem Beginn oder durchgehend
          vec3 h1=sqrt(uHaar),h2=sqrt(uHaar2)*.95,wm=vec3(step(uHaar.b,uHaar.r)*clamp((uHaar.r-uHaar.b)*2.5,0.,1.)),z1=mix(h1,h2,.26)+wm*vec3(.10,.07,-.05),z2=mix(h1,h2,.58)+wm*vec3(.10,.03,-.02);z1=mix(z1,vec3(dot(z1,vec3(.34,.5,.16)))*vec3(1.12,.97,.98),.22*wm.r);z2=mix(z2,vec3(dot(z2,vec3(.34,.5,.16)))*vec3(1.06,.98,1.02),.32*wm.r);
          vec3 C=sp<.33?mix(h1,z1,sp*3.):sp<.66?mix(z1,z2,sp*3.-1.):mix(z2,h2,min(1.,sp*3.-2.));C*=C;
          ${tuch ? `float haar=clamp((sb.r-texture2D(uSB,vQ,3.).r)*1.1,-.5,.5)*mix(1.12,.62,pf);` : `float hq=vS.x*8.+.035*sin(vL.x*9.+vL.z*40.)+vL.z*37.,px=max(fwidth(vS.x*8.),1e-4),of=log2(clamp(.80/px,8.,220.)),o0=floor(of),oq=fract(of),f0=exp2(o0);
          float haar=mix(zr(hq*f0)*.72+zr(hq*f0*.25+7.)*.28,zr(hq*f0*2.)*.72+zr(hq*f0*.5+7.)*.28,oq)-.5;haar*=1.12*clamp(.045/px,.35,1.);   // Streifen, immer etwa zwei Bildpunkte breit`}
          float fe=clamp((sb.r-.5)*1.4+haar*.62,-1.,1.),ao=mix(.20,1.,pow(ti,1.4))*(${tuch ? .34 : .42}+${tuch ? .66 : .58}*smoothstep(-.06,.36,vL.x*vL.y+haar*.10));
          float ra=${tuch ? '0.' : 'abs(fract(vS.x*8.)-.5)*2.'};{float sg=1.-min(C.r,min(C.g,C.b))/(max(C.r,max(C.g,C.b))+.001);C=mix(vec3(dot(C,vec3(.3,.55,.15))),C,.86-.30*smoothstep(.45,.95,sg)*step(C.r,C.b))*(1.-.22*smoothstep(.45,.95,sg));}C*=${tuch ? '.70' : 'mix(1.25,1.80,sp)'}*(${tuch ? '.80+.40*lo' : '.70+.52*fract(vL.z*7.3)'})*clamp(1.+(sb.r-.5)*${tuch ? 'mix(2.5,1.9,pf)' : '2.0'}*fern+haar*${tuch ? '2.3' : '1.8'},.22,2.1)*mix(1.,.30+1.15*sb.g*sb.g,.75)*mix(1.,${tuch ? '.92' : '.58'},smoothstep(${tuch ? '.35,.9' : '.45,.95'},ra))*ao;diffuseColor.rgb=max(C,0.);`)
        .replace('#include <normal_fragment_begin>', 'vec3 Z=normalize(vZ),normal=normalize(vH);normal=normalize(normal*sign(dot(normal,normalize(vViewPosition))+.25));vec3 nonPerturbedNormal=normal;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          {vec3 Li=reflectedLight.directDiffuse/(diffuseColor.rgb*.3183+.0015),Ha=normalize(directionalLights[0].direction+normalize(vViewPosition));
          float vs=fe*.16+(vL.z-.5)*.14,a1=dot(normalize(Z+normal*(-.12+vs)),Ha),a2=dot(normalize(Z+normal*(.16+vs*1.4)),Ha),s1=pow(max(0.,1.-a1*a1),60.),s2=pow(max(0.,1.-a2*a2),13.);
          vec3 Fa=diffuseColor.rgb/(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)+.05);reflectedLight.directSpecular+=Li*ao*${tuch ? 'mix(.8,1.7,pf)*' : ''}(.4+.9*sb.g)*(s1*.085*mix(vec3(1.),Fa,.45)*max(0.,.8+haar*3.)+s2*(.060*Fa+.62*diffuseColor.rgb))${tuch ? '' : '*.42;reflectedLight.directDiffuse*=.34;{vec3 sf=vec3(.96,1.,1.22);reflectedLight.directDiffuse*=sf;reflectedLight.directSpecular*=sf;}'};}
          #endif
          {vec3 Lu=reflectedLight.indirectDiffuse/(diffuseColor.rgb*.3183+.0015),oben=normalize((viewMatrix*vec4(.25,1.,.35,0.)).xyz),Hb=normalize(oben+normalize(vViewPosition)*.9);
          float v2=fe*.20+(vL.z-.5)*.16,b1=dot(normalize(Z+normal*(-.10+v2)),Hb),b2=dot(normalize(Z+normal*(.18+v2)),Hb),q1=pow(max(0.,1.-b1*b1),44.),q2=pow(max(0.,1.-b2*b2),8.);
          vec3 Fb=diffuseColor.rgb/(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)+.05);float vo=smoothstep(-.1,.7,dot(normal,oben)*.5+.5);
          reflectedLight.indirectSpecular=Lu*${tuch ? 'mix(.8,1.7,pf)*' : ''}mix(.25,1.,ao)*vo*(q1*.052*mix(vec3(1.),Fb,.55)*max(0.,.75+haar*3.4)+q2*(.006*Fb+${tuch ? .16 : .26}*diffuseColor.rgb));}`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=gHaarA;');
    };
    return m;
  }

  // Gemeinsame Bewegung für Flammen und Prachtfedern wie beim Haar
  const WEHT = `#include <begin_vertex>
        vL=aL;vS=uv;vR_=aP.x/255.;float fx=aL.x*aL.x,ph=aL.z*7.+position.z*3.;transformed+=uZug*fx;transformed+=vec3(sin(uT*(2.1+uWind*5.)+ph+aL.x*3.5),.4*sin(uT*(2.7+uWind*6.)+ph*1.7+aL.x*4.),0.)*fx*(.010+.035*uWind);`, WK = 'attribute vec2 aP;attribute vec4 aL;varying vec4 vL;varying vec2 vS;varying float vR_;uniform vec3 uZug;uniform float uT,uWind;\n';
  function flammenStoff(U) {
    const m = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); m.customProgramCacheKey = () => 'flammen';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = WK + s.vertexShader.replace('#include <begin_vertex>', WEHT);
      s.fragmentShader = 'varying vec4 vL;varying vec2 vS;varying float vR_;uniform vec3 uHaar,uHaar2;uniform float uT;\n' + RAUSCH + s.fragmentShader.replace('#include <color_fragment>', `
        float v=vL.x*vL.y,z=vL.z*23.,u=vS.x;u+=.07*v*(vn(vec3(u*7.,v*3.-uT*1.3,z))-.5)*2.;
        float zu=vn(vec3(u*11.,uT*.45,z)),n=vn(vec3(u*17.,v*3.4-uT*2.1,z+uT*.2))*.62+vn(vec3(u*41.,v*8.-uT*3.6,z))*.28+vn(vec3(u*90.,v*15.-uT*5.,z))*.10;
        float f=1.06-v*(.62+1.05*zu)-(n-.18)*(.30+1.05*v),a=smoothstep(.10,.34,f)*smoothstep(.0,.10,vL.x)*smoothstep(0.,1.,vR_);if(a<.01)discard;
        vec3 h1=uHaar/(max(max(uHaar.r,uHaar.g),uHaar.b)+.02),h2=uHaar2/(max(max(uHaar2.r,uHaar2.g),uHaar2.b)+.02);float he=smoothstep(.12,.95,f);
        vec3 C=mix(h2*.85,h1*1.1,smoothstep(.22,.72,he));C=mix(C,h1*1.2+vec3(.75,.62,.40),smoothstep(.62,1.05,he)*.50);diffuseColor=vec4(C,a);`)
        .replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.rgb*=vL.x>=0.?diffuseColor.a*.88:0.;gl_FragColor.a=diffuseColor.a*.62;'); };
    return m;
  }
  function pfauStoff(U) {
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, transparent: true, roughness: .42, metalness: .35 }); m.customProgramCacheKey = () => 'pfau';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = WK + s.vertexShader.replace('#include <begin_vertex>', WEHT);
      s.fragmentShader = 'varying vec4 vL;varying vec2 vS;varying float vR_;uniform vec3 uHaar,uHaar2;float gA_=0.;\n' + RAUSCH + s.fragmentShader.replace('#include <color_fragment>', `
        float x=vS.x*2.-1.,ax=abs(x),v=vL.x,Lm=vL.y*1.6;vec2 d=vec2(x*.075,(v-.90)*Lm);float r=length(d*vec2(1.,d.y<0.?.72:.95))/.060;
        float ph=v*Lm*170.-ax*(9.+3.*v),b=abs(fract(ph)-.5)*2.,wf=fwidth(ph),br=mix(smoothstep(.18,.62,b),.60,clamp(wf*1.6-.3,0.,1.)),rs=vn(vec3(floor(ph)*.7,x>0.?3.:7.,vL.y*50.));
        float pr=mix(.42,.80,smoothstep(.05,.70,v))*(.75+.4*rs)*smoothstep(1.,.95,v),lose=br*smoothstep(pr,pr-.22,ax)*(1.-.35*ax),auge=smoothstep(1.06+.10*rs,.93,r)*mix(.55+.45*br,1.,smoothstep(1.,.8,r)),ki=smoothstep(.050,.020,ax)*step(v,.92);
        float al=max(max(lose*smoothstep(.0,.10,v),auge),ki);if(al<.30)discard;float faser=.72+.40*br;
        vec3 h1=max(uHaar,vec3(.02)),h2=max(uHaar2,vec3(.02)),gold=vec3(.62,.36,.07),tief=mix(h1*h1*.4,vec3(.010,.022,.10),.6);float sch=dot(normalize(vViewPosition),normalize(vNormal));sch=abs(sch);
        vec3 C=mix(h1*.8,mix(h1,h2,.25)*1.15,smoothstep(.15,.85,v));C=mix(C,C.gbr,.22*(1.-sch));C*=.55+.6*rs;C=mix(C,vec3(.72,.62,.44)*.8,ki*.8);
        if(r<1.1){vec3 E=mix(h1,h2,.35)*1.05;E=mix(E,gold,smoothstep(.90,.80,r));E=mix(E,h2*.95+vec3(0.,.03,.05),smoothstep(.72,.62,r));float hz=r*(1.+.35*smoothstep(-.2,.9,d.y/.05)*(1.-smoothstep(0.,.30,ax)));E=mix(E,tief,smoothstep(.46,.38,hz));C=mix(C,E*(1.+.5*(1.-sch)),auge);}
        C*=faser*mix(.55,1.,vL.w)*mix(.5,1.,smoothstep(0.,.25,v));diffuseColor=vec4(C,al);`); };
    return m;
  }

  const KI = n => KN.indexOf(n), V = (x, y, f) => new T.Vector3(x, y, -f);
  const kammPunkt = q => { const u = klemm(q, 0, 1) * 24, i = Math.min(23, Math.floor(u)), t = u - i, a = F.kamm[i], b = F.kamm[i + 1]; return a.map((v, k) => misch(v, b[k], t)); };
  const kammWeich = q => { const o = [0, 0]; [[-.05, 1], [-.025, 2], [0, 3], [.025, 2], [.05, 1]].forEach(([d, w]) => { const e = Math.min(q, 1 - q, .05) / .05, k = kammPunkt(q + d * e); o[0] += k[0] * w / 9; o[1] += k[1] * w / 9; }); return o; };
  const halsGewicht = q => F.kammG[Math.round(klemm(q, 0, 1) * 24)];
  const halsWeich = q => { const u = klemm(q, 0, 1) * 23.999, i = Math.floor(u), f = u - i, m = new Map(); [[F.kammG[i], 1 - f], [F.kammG[i + 1], f]].forEach(([g, w]) => { m.set(g[0], (m.get(g[0]) || 0) + g[1] * w); m.set(g[2], (m.get(g[2]) || 0) + (1 - g[1]) * w); }); const l = [...m].sort((a, b) => b[1] - a[1]); if (l.length < 2) l.push([l[0][0], 0]); return [l[0][0], l[0][1] / (l[0][1] + l[1][1]), l[1][0]]; };
  // Abstand der Haut von der Mitte: q = Lage am Kamm, h = Tiefe unter dem Kamm
  const halsHaut = (q, h) => { const a = klemm(q, 0, 1) * 23.999, b = klemm(h / .04, 0, 14.999), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, H = F.hals; return misch(misch(H[i][j], H[i][j + 1], v), misch(H[i + 1][j], H[i + 1][j + 1], v), u); };
  const aufStirn = l => { const u = klemm((l + .06) / .02, 0, F.stirn.length - 1.001), i = Math.floor(u); return misch(F.stirn[i], F.stirn[i + 1], u - i); };
  const stirnH = P => new T.Vector3(P.x * 14, -KP.P[0], KP.P[1]);
  const stirnlocke = (s, art, lang) => { if (!art) { const k = kammPunkt(.985), c = new T.CatmullRomCurve3([V(-.004, k[0] - .022, k[1] - .02), amKopf(0, -.02, aufStirn(-.02) + .012), amKopf(0, .03, aufStirn(.03) + .014), amKopf(0, .075, aufStirn(.075) + .030)]); s.rohr(t => c.getPoint(t), t => .036 * (1 - .35 * t), [KI('kopf'), 1, KI('hals2')], 4, 12, 12, .1); } for (let e = 0; e < 2; e++) for (let i = 0; i < 13; i++) { const x0 = (i / 12 - .5) * .062 + um(-.003, .003), L = lang * um(.72, 1) * (1 - Math.abs(x0) * 5), ph = x0 * 60, l0 = um(-.034, -.014); s.band(t => { const l = l0 + t * (L + .03); return amKopf(x0 * (.35 + .65 * Math.min(1, t * 5) + t * .8) + Math.sin(t * 4 + ph) * .006 * t, l, aufStirn(l) + .034 * (1 - sanft(0, .17, t)) - .007 - e * .006 - .010 * Math.sin(Math.min(1, t * 1.15) * Math.PI) + 3 * x0 * x0 * (1 + t)); }, t => .012, () => new T.Vector3(-1, 0, 0), [KI('kopf'), 1, KI('hals2')], art, 9, 3, undefined, { sorte: e && i % 3 === 0 ? 4 : i % 4, huelle: art ? undefined : stirnH }); } };
  function faellt(q, seite, lang, extra, welle, ph, weht) {          // Linie, die vom Kamm seitlich am Hals herabfällt
    const k = kammPunkt(q), we = weht === undefined ? .24 : weht;
    return t => { const h = t * lang, H = halsHaut(q - .10 * h, h); return V(seite * (H * sanft(-.02, .03, h) + (.012 + extra) * Math.min(1, .35 + t * 4) + .02 * t * t) + Math.sin(t * 5 + ph) * welle * .5 * t, k[0] + .010 * Math.sin(Math.min(1, t * 6) * Math.PI) - .016 * (1 - sanft(0, .10, t)) - h, k[1] - we * h * (.5 + .5 * t) - .01 + Math.sin(t * 5.5 + ph) * welle * Math.min(1, t * 2)); };
  }
  const zurSeite = new T.Vector3(0, .15, 1).normalize(), amHals = sg => (P, t) => new T.Vector3(sg * (.35 + t), .95 - .75 * Math.min(1, t * 3), 0);
  // Dichte Unterlage: verdeckt das Fell am Kamm auf beiden Seiten
  const unterlage = (s, lang, kurz) => {
    s.rohr(t => { const k = kammPunkt(.985 * t); return V(-.004, k[0] - .017, k[1] - .004); }, t => .032 * Math.sqrt(Math.min(1, .15 + t * 12, .15 + (1 - t) * 12)), t => halsGewicht(.985 * t), 4, 40, 10, .12);
    for (let i = 0; i < 30; i++) { const q = .015 + .97 * i / 29; s.band(faellt(q, 1, lang(q) * kurz(q), -.005, .003, i, .2), t => .030, () => zurSeite, halsGewicht(q), 0, 6, 3, .1, { sorte: 6, huelle: amHals(1) }); }
    for (let i = 0; i < 46; i++) { const q = .01 + .98 * i / 45; s.band(faellt(q, -1, um(.10, .17) * kurz(q), -.006 + (i % 3) * .003, .006, q * 9, .35), t => .024, () => zurSeite, halsGewicht(q), 0, 7, 3, .15, { sorte: i % 4, huelle: amHals(-1) }); }
  };
  // Haarmantel am Hals: wächst am Kamm nach oben, kippt im Bogen über und fällt herab
  function mantel(tu, lang, kurz, liste, w = 0, ab0 = .004) { const PI = Math.PI, U = [0]; for (let i = 1; i <= 100; i++) U.push(U[i - 1] + 1 / lang((i - .5) / 100)); const uvon = q => { const x = klemm(q, 0, 1) * 99.999, i = Math.floor(x); return misch(U[i], U[i + 1], x - i) / U[100]; };
        //  Länge, Bogen, Abstand, Tiefe, Bild ab u, Dehnung, Bild von v bis v, Seite
        liste.forEach(([la, R0, ab, ti, u0, du, v0, v1, sg, farb], e) => {
          const lin = (q0, t) => { const q = klemm(ab0 + ((sg < 0 ? .934 : .992) - ab0) * q0, 0, .995), lo = w ? .5 + .27 * Math.sin(q * 43 + e * 2.3 + sg) + .23 * Math.sin(q * 71 + e * 4.1) : 0, L = lang(q) * la * (w ? misch(.80, 1.14, lo) : misch(.90, 1.08, farbfeld(q * 13 + e * 50))) * kurz(q), R = R0 * 1.25 * misch(.8, 1, kurz(q)) * misch(w ? .22 : .62, 1, sanft(0, w ? .24 : .15, q)) * misch(.62, 1, sanft(1, .93, q)), bo = PI * R, k = kammWeich(q), ganz = bo + L, x0 = sg < 0 ? 0 : -.006, b = t * ganz, th = Math.min(1, b / bo) * PI, hh = Math.max(0, b - bo), u = hh / L, H = [-.05, -.025, 0, .025, .05].reduce((a, d) => a + halsHaut(q + d - .10 * hh, hh + .012), 0) / 5, xb = x0 + R * (1 - Math.cos(th)), xh = H + .010 + ab, wl = (farbfeld(q * 5 + 90) - .5) * .022 * sanft(.05, .5, u) + .005 * Math.sin(q * 22 + u * 3) * sanft(0, .4, u) + e % 3 * .006 * u + w * .011 * Math.sin(u * 6 + lo * 2.4 + e * 2.1) * sanft(.1, .8, u);
            return V(sg * (misch(xb, Math.max(xh, xb * (1 - sanft(0, .35, u))), sanft(.45, 1, th / PI) * sanft(-.12, .16, u)) + .020 * u * u + wl + .006), k[0] - .008 + R * Math.sin(th) - hh, k[1] - .10 * hh * (.45 + .55 * u) + .034 * Math.sin(u * 4.6 + q * 1.5 + e * .3) * sanft(0, .7, u) + w * (.017 * Math.sin(u * 6.6 + lo * 2.2 + q * 4 + e * 1.7) * sanft(.08, .7, u) - .16 * hh * sanft(.26, 0, q))); };
          tu.lage({ punkt: lin, bild: (q, t) => [u0 + du * uvon(q), misch(v0, v1, t)], g: q => halsWeich(klemm(ab0 + ((sg < 0 ? .934 : .992) - ab0) * q, 0, .995)), tief: (q, t) => ti * misch(1, .85, sanft(.9, 1, q)), weit: q => misch(.80, .92, q), farb, rand: q => Math.min(q / .045, (1 - q) / .03), zone: q => 7 * klemm(q, 0, 1), nq: w ? 80 : 64, nt: w ? 34 : 30, seite: sg });
        }); }
  // Einzelne Strähnen: jede wächst am Kamm nach oben, kippt über und fällt für sich, die Haare folgen ihr bis in die Spitze
  let kammL = 0; for (let i = 0; i < 24; i++) kammL += Math.hypot(F.kamm[i + 1][0] - F.kamm[i][0], F.kamm[i + 1][1] - F.kamm[i][1]);
  function maehnStraehnen(c, lang, kurz) {
    const n = 30, ts = Array.from({ length: n + 1 }, (x, j) => j / n);
    //  Partien: benachbarte Bahnen laufen unten zusammen, jede Partie hat eigene Länge und Welle
    const PN = 9, PA = [1, -1].map(() => Array.from({ length: PN }, (x, i) => ({ q: klemm((i + .5 + um(-.22, .22)) / PN, .02, .98), l: i % 2 ? um(.70, .88) : um(.94, 1.10), ph: um(0, 6.28), w: um(.024, .040), f: um(15, 20) })));
    //  Seite, Anzahl, Bilder, Bogen, Abstand, Tiefe, Breite, Länge von bis
    [[1, 18, [0, 1, 2], .024, .010, .50, .135, .88, 1.00], [1, 16, [3, 4, 5], .031, .022, .82, .118, .78, 1.08], [1, 13, [1, 5, 3], .036, .034, 1, .092, .60, 1.12], [1, 11, [6, 7], .039, .043, 1, .080, .70, 1.16],
      [-1, 14, [0, 1, 2], .024, .010, .55, .135, .82, .98], [-1, 14, [3, 4, 5], .031, .023, 1, .112, .66, 1.10], [-1, 8, [6, 7], .035, .033, 1, .080, .76, 1.12]].forEach(([sg, N, arten, R0, ab, ti, br, l0, l1], e) => { for (let i = 0; i < N; i++) {
      const q = klemm((i + .5 + um(-.25, .25)) / N, .012, .955), pa = PA[sg > 0 ? 0 : 1].reduce((a, b) => Math.abs(b.q - q) < Math.abs(a.q - q) ? b : a), L = lang(q) * um(l0, l1) * misch(1, pa.l, .85) * kurz(q), RQ = q => R0 * 1.2 * misch(.8, 1, kurz(q)) * misch(.22, 1, sanft(0, .24, q)) * misch(.62, 1, sanft(1, .90, q)), bo = Math.PI * RQ(q), ganz = bo + L, vz = -sg, ph = pa.ph + e * .25 + um(-.3, .3), w = pa.w * um(.8, 1.15), fr = pa.f, zg = kammWeich(pa.q)[1], nei = um(-.02, .02), da = (i % 3) * .0035, th = t => Math.min(1, t * ganz / bo) * Math.PI, aus = new T.Vector3(), str = rnd(), kv = kammWeich(q - .03), kn_ = kammWeich(q + .03), kl = Math.hypot(kn_[0] - kv[0], kn_[1] - kv[1]), Ty = (kn_[0] - kv[0]) / kl, Tf = (kn_[1] - kv[1]) / kl, Tk = V(0, Ty, Tf), ny = Math.abs(Tf), nf = -Ty * Math.sign(Tf);
      const linie = (t, dz) => { const q_ = klemm(q + dz * vz / kammL, 0, .985), k = kammWeich(q_), R = RQ(q_); const b = t * ganz, a = th(t), hh = Math.max(0, b - bo), u = hh / L, H = [-.05, -.025, 0, .025, .05].reduce((x, d) => x + halsHaut(q_ + d - .10 * hh, hh + .012), 0) / 5, xb = -.004 + R * (1 - Math.cos(a)), we = sanft(.02, .16, hh) * w * (.7 + .6 * u);
        return V(sg * (misch(xb, Math.max(H + .010 + (ab + da) * misch(.60, 1, sanft(0, .32, q_)), xb * (1 - sanft(0, .20, hh))), sanft(.45, 1, a / Math.PI) * sanft(-.07, .09, hh)) + .040 * hh * hh + .006 + .036 * sanft(.05, .55, u) * (1 + Math.sin(hh * fr * .9 + ph + 1.4))), k[0] + ny * (R * Math.sin(a) - .008) - hh, k[1] + nf * (R * Math.sin(a) - .008) - .10 * hh * (.45 + .55 * u) - .07 * hh * sanft(.26, 0, q) + (zg - k[1]) * .62 * sanft(.30, 1, u) + nei * hh - .30 * hh * sanft(.74, 1, q) + we * (Math.sin(hh * fr + ph) - Math.sin(ph) * (1 - u))); };
      c.streifen({ linie, ts, quer: (t, D) => { const a = th(t); aus.set(-sg * Math.cos(a), Math.sin(a), 0); const S = D.clone().cross(aus).normalize(), K = Tk.clone().multiplyScalar(Math.sign(Tk.dot(S)) || 1); return K.lerp(S, sanft(.02, .22, t * ganz - bo)); }, breit: t => br * misch(.50, 1, sanft(.02, .30, q)) * misch(1, .86, sanft(.3, 1, t)), g: halsWeich(q), art: arten[i % arten.length], kehr: rnd() < .5, glatt: 3, eng: 1, woelb: .05, dreh: 0, str, tief: t => misch(misch(.62, ti, sanft(.05, .4, t)), 1, .8 * sanft(.22, .04, q)), weit: L / .80, zone: () => 7 * q, spaet: .08, lage: e * 10 + rnd() });
    } });
  }
  // Schopf aus Strähnen: entspringt mittig zwischen den Ohren und fällt ungleich nach beiden Seiten
  function schopfStraehnen(c, lg) {
    const n = 20, ts = Array.from({ length: n + 1 }, (x, j) => j / n), g = [KI('kopf'), 1, KI('hals2')], O = new T.Vector3(0, -KP.P[0], KP.P[1]);
    [[5, [0, 1, 2], .006, .50, .066, .72, .95], [6, [3, 4, 5], .016, .88, .056, .62, 1.06], [6, [6, 7], .024, 1, .050, .7, 1.12]].forEach(([N, arten, hoch, ti, br, l0, l1], e) => { for (let i = 0; i < N; i++) {
      const y = klemm(((i + .5) / N * 2 - 1) + um(-.10, .10), -1, 1), L = lg * um(l0, l1) * (1 - .22 * y * y), zu = y * um(.045, .092) + um(-.012, .012), gr = Math.round((y + 1) * 1.5), ph = gr * 2.1 + e * .5 + um(-.35, .35), w = um(.009, .012), str = rnd();
      const linie = (t, dz) => { const l = -.030 + t * (L + .03), x = -dz + misch(y * .013, zu, sanft(0, .75, t)) + w * Math.sin(t * 8.5 + ph) * sanft(.08, .55, t); return amKopf(x, l, kopfHaut(x, l) - .004 - (hoch + (i % 3) * .003) * Math.sin(Math.min(1, t * 3) * Math.PI * .5) * (1 - .45 * y * y) - .006 * Math.sin(t * Math.PI)); };
      c.streifen({ linie, ts, quer: (t, D) => D.clone().cross(new T.Vector3(y * .9, O.y, O.z).normalize()), breit: t => br * misch(.50, 1, sanft(0, .35, t)), g, art: arten[i % arten.length], kehr: rnd() < .5, glatt: 3, eng: 1, woelb: .05, dreh: 0, str, tief: () => ti, weit: L / .52, zone: () => 7, spaet: .34, lage: 90 + e * 10 + rnd() });
    } });
  }
  // Schopf auf der Stirn
  function schopf(tu, lg, voll = 0) {
      [[.80, .006, .35, .10, .15, .9], [1, .013, .72, .46, .15, 1], [.90, .020, 1, .74, .13, .82]].forEach(([la, hoch, ti, u0, du, br], e) => {              // Schopf: schmal am Ansatz, die Ränder liegen am Kopf an
        tu.lage({ punkt: (q, t) => { const y = 2 * q - 1, L = lg * la * (1 - .34 * y * y) * misch(.80, 1.10, voll ? .5 + .5 * Math.sin(q * 12 + e * 2.2) : farbfeld(q * 7 + 60 + e * 9)) * (1 - voll * .30 * Math.pow(1 - Math.abs(y), 2)), l = -.024 + t * (L + .03), x = misch(y * .024, y * (.040 + voll * (.016 + .030 * t)) * br + (farbfeld(q * 5 + 20 + e * 7) - .5) * .020 * t + Math.sin(t * 4.2 + e * 1.3) * .012 * t, sanft(0, .55, t)) * misch(1, .72, sanft(.6, 1, t)); return amKopf(x + voll * .020, l, kopfHaut(x + voll * .020, l) - .003 - hoch * Math.sin(Math.min(1, t * 3.2) * Math.PI * .5) * Math.sqrt(Math.max(0, 1 - y * y)) - .007 * Math.sin(t * Math.PI) * (1 - y * y)); }, bild: (q, t) => [u0 + du * q, misch(.03, 1, t)], g: () => [KI('kopf'), 1, KI('hals2')], tief: () => ti, weit: () => .95 - voll * .30, rand: q => Math.min(q, 1 - q) / .16, zone: () => 7, nq: 18, nt: 26 });
      });
  }
  // Einzelne Linie über den Kamm und seitlich am Hals herab
  const ueber = (q, L, R, ab) => { const k = kammWeich(q), bo = Math.PI * R; return t => { const b = t * (bo + L), th = Math.min(1, b / bo) * Math.PI, hh = Math.max(0, b - bo), u = hh / L, H = halsHaut(klemm(q - .10 * hh, 0, 1), hh + .012), xb = -.006 + R * (1 - Math.cos(th)); return V(misch(xb, Math.max(H + ab, xb * (1 - sanft(0, .35, u))), sanft(.45, 1, th / Math.PI) * sanft(-.12, .16, u)) + .006, k[0] - .008 + R * Math.sin(th) - hh, k[1] - .10 * hh * (.45 + .55 * u)); }; };
  // Dreisträhniger Zopf aus Haar entlang einer Linie, unten Wickel und Quaste
  function flechtzopf(tu, linie, S, D, R, dreh, g, farb, dicke) {
    const P2 = Math.PI * 2;
    for (let k = 0; k < 3; k++) {
      const mi = t => { const p = P2 * (dreh * t + k / 3), r = R(t); return linie(t).addScaledVector(S, r * .62 * Math.sin(p)).addScaledVector(D, r * .40 * Math.sin(2 * p)); };
      tu.lage({ punkt: (q, t) => { const a = q * P2, P = mi(t), Tn = mi(Math.min(1, t + .006)).sub(mi(Math.max(0, t - .006))).normalize(), A = S.clone().addScaledVector(Tn, -S.dot(Tn)).normalize(), Bv = A.clone().cross(Tn), r = R(t) * .60 * misch(.6, 1, sanft(0, .06, t)); return P.addScaledVector(A, Math.cos(a) * r).addScaledVector(Bv, Math.sin(a) * r * .86); },
        bild: (q, t) => { const x = t * 2.2 + k * .37, z = Math.abs((x % 2) - 1); return [.08 + k * .3 + .09 * (1 - Math.abs(1 - 2 * q)), .10 + .42 * z]; }, g: () => g, weit: () => .9, farb, zone: () => 0,
        tief: (q, t) => { const a = q * P2, p = P2 * (dreh * t + k / 3), y = Math.abs(.40 * Math.sin(2 * p)) + .52 * Math.abs(Math.sin(a)); return misch(.30, 1, sanft(.35, 1, Math.hypot(.62 * Math.sin(p) + .60 * Math.cos(a), y * 1.15))); }, nq: 9, nt: 66 });
    }
    const e = linie(1), Tn = e.clone().sub(linie(.96)).normalize(), B = S.clone().cross(Tn).normalize(), rund = (a, r, l) => e.clone().addScaledVector(Tn, l).addScaledVector(S, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
    tu.lage({ punkt: (q, t) => rund(q * P2, dicke * (.74 + .12 * Math.sin(t * Math.PI) + .03 * Math.sin(t * 44)), -.012 + t * .024), bild: (q, t) => [.2 + t * .04, .15 + .35 * Math.abs((q * 4) % 2 - 1)], g: () => g, tief: (q, t) => .4 + .4 * Math.sin(t * Math.PI), weit: () => .9, farb: [farb[1], farb[1]], nq: 14, nt: 8 });
    [[.55, .9, .5], [1, 1, 1]].forEach(([ro, la, ti], j) => tu.lage({ punkt: (q, t) => { const n = Math.abs(1 - 2 * q); return rund(q * P2, dicke * ro * (.55 + .75 * Math.sin(Math.min(1, t * 1.3) * Math.PI * .62)) * (1 + .3 * (farbfeld(n * 4 + j * 9 + e.y * 50) - .5) * t), .010 + t * dicke * 4.6 * la * misch(.8, 1.05, farbfeld(n * 5 + 30 + j * 7))); }, bild: (q, t) => [.1 + .3 * j + .16 * (1 - Math.abs(1 - 2 * q)), misch(.45, 1, t)], g: () => g, tief: () => ti, weit: () => .9, farb: [farb[1], 1], nq: 14, nt: 12 }));
  }
  // Kurze stehende Haare entlang des Kamms
  const buerste = (tu, hoch) => {
      for (let e = 0; e < 7; e++) { const y = (e - 3) / 3, sg = y < 0 ? -1 : 1; tu.lage({ punkt: (Q, t) => { const q = klemm(.004 + .99 * Q, 0, 1), k = kammPunkt(q), kw = kammWeich(q), L = hoch * (.55 + .45 * Math.sin(q * Math.PI * .86 + .30)) * (1 - .30 * y * y) * misch(.94, 1.05, farbfeld(q * 40 + e * 11)); return V(y * .026 * (1 + .25 * t) * Math.min(1, .3 + Math.min(q, 1 - q) * 12), kw[0] - .016 - .010 * y * y + k[2] * (L + .016) * t, kw[1] + k[3] * (L + .016) * t - .018 * t * t); },
        bild: (q, t) => [.13 * e + 1.1 * q, misch(.70, .985, t)], g: q => halsWeich(klemm(.004 + .99 * q, 0, 1)), tief: (q, t) => misch(.35, 1, t) * misch(1, .82, 1 - Math.abs(y)), weit: () => 1, zone: q => 7 * q, nq: 64, nt: 7, seite: sg }); }
  };
  const MAEHNE = {
    wallend(s, kurz, h, c, tu) {
const lang = q => misch(.80, .70, q) * misch(.40, 1, sanft(0, .34, q)) * (1 - .34 * sanft(.40, .92, q));
      mantel(tu, q => lang(q) * misch(.10, .82, sanft(.16, .50, q)), kurz, [[.86, .011, -.006, .16, .37, .78, .02, 1, 1, [0, .30]], [.86, .011, -.006, .16, .2, .9, .02, 1, -1, [0, .30]]], 0, .20);
      maehnStraehnen(c, lang, kurz); schopfStraehnen(c, .36);
    },
    // Vom Wind nach hinten getragen: fünf Lagen, die am Kamm aufsteigen und auffächern
    sturm(s, kurz, h, c, tu) {
      mantel(tu, () => .075, kurz, [[.8, .016, .000, .30, .1, .9, .55, 1, 1, [0, .12]], [1, .022, .006, .55, .5, .9, .55, 1, 1, [0, .12]], [.8, .016, .000, .30, .3, .9, .55, 1, -1, [0, .12]], [1, .022, .006, .55, .7, .9, .55, 1, -1, [0, .12]]]);
      [[0, 0, .92, .34, .05, .7], [-.006, -.060, .98, .60, .40, -.7], [.006, .060, 1, .60, .62, .7], [-.013, -.130, .86, .95, .20, .7], [.013, .130, .88, .95, .85, -.7]].forEach(([x0, x1, la, ti, u0, du], e) => {
        const sg = x0 < 0 ? -1 : 1; tu.lage({ punkt: (Q, t) => { const q = klemm(.01 + .985 * Q, 0, 1), k = kammPunkt(q), kw = kammWeich(q), z = farbfeld(q * 8 + e * 40), y = farbfeld(q * 5 + e * 17 + 300), L = misch(.60, .56, q) * la * misch(.80, 1.10, z) * kurz(q) * misch(.75, 1, sanft(0, .2, q)), w = q * 7 + e * .8;
          return V(x0 + (x1 + (z - .5) * .05 + (sg * .02 * sanft(0, .3, t))) * Math.pow(t, .85) + .022 * Math.sin(t * 5.2 + w) * t, kw[0] - .014 + L * ((.62 + .16 * y) * t - .50 * t * t) + .030 * Math.sin(t * 5.5 + w * .7) * t, kw[1] + k[3] * L * .25 * t - L * (.10 * t + .74 * Math.pow(t, 1.5))); },
          bild: (q, t) => [u0 + du * q, misch(.02, 1, t)], g: q => halsWeich(klemm(.01 + .985 * q, 0, 1)), tief: (q, t) => misch(.55, ti, sanft(0, .4, t)), weit: () => .9, rand: q => Math.min(q, 1 - q) / .05, zone: q => 7 * q, nq: 56, nt: 28, seite: sg });
      });
      schopf(tu, .27);
    },
    // Neun geflochtene Zöpfe, das Haar läuft vom Kamm in jeden Zopf hinein
    zopf(s, kurz, h, c, tu) {
      mantel(tu, () => .085, kurz, [[.8, .015, .000, .45, .1, .9, .50, 1, -1, [0, .12]], [1, .021, .005, .9, .5, .9, .50, 1, -1, [0, .12]], [.55, .012, .000, .80, .3, .9, .1, .5, 1, [0, .05]]]);
      const N = 9, S = new T.Vector3(0, .12, 1).normalize(), D = new T.Vector3(1, 0, 0);
      for (let i = 0; i < N; i++) {
        const qc = .05 + i * .108; if (kurz(qc) < .7) continue; const L = misch(.44, .30, qc) * (1 + .06 * Math.sin(i * 2.3)), R0 = .022, ab = .024, li = ueber(qc, L, R0, ab), ga = Math.PI * R0 + L, a = (Math.PI * R0 + .040) / ga, g = halsWeich(qc);
        for (let e = 0; e < 2; e++) tu.lage({ punkt: (Q, t) => { const b = t * (Math.PI * R0 + .066) / ga, y = Q * 2 - 1, z = Math.pow(t, 1.3) * .90, q = klemm(qc + y * .056, 0, .995), P = ueber(q, L, R0 * (e ? 1.1 : .9), ab)(b), M = li(b); P.lerp(M, z); P.x += (e ? .012 : .004) * (1 - y * y) * sanft(.2, .9, t); return P; },
          bild: (Q, t) => [.1 * i + .4 * e + .13 * Q, misch(.03, .32, t)], g: Q => halsWeich(klemm(qc + (Q * 2 - 1) * .056, 0, 1)), tief: (Q, t) => (e ? 1 : .4) * misch(1, .45, Math.pow(Math.abs(Q * 2 - 1), 3) * sanft(0, .3, t)) * misch(1, .6, sanft(.8, 1, t)), weit: () => .9, farb: [0, .10], zone: () => 7 * qc, nq: 10, nt: 16 });
        flechtzopf(tu, t => li(a + t * (1 - a)), S, D, t => .0235 * (1 - t * .30), 5.6 * L / .37, g, [.10, .60], .0165);
      }
      schopf(tu, .22);
    },
    // Kurz geschorene Stehmähne: dichte Bürste, zur Mitte hin höher
    kamm(s, kurz, h, c, tu) { buerste(tu, .125); schopf(tu, .15); },
    // Flammen: kurze Mähne, aus der bewegte Feuerzungen schlagen
    feuer(s, kurz, h, c, tu, gl) {
      buerste(tu, .085); schopf(tu, .15);
      [[0, 0, 1.1], [-.014, -.05, .95], [.014, .05, .95], [-.026, -.10, .70], [.026, .10, .70]].forEach(([x0, x1, la], e) => gl.lage({ punkt: (Q, t) => { const k = kammPunkt(Q), kw = kammWeich(Q), L = .50 * la * misch(.75, 1, sanft(0, .2, Q) * sanft(1, .86, Q)); return V(x0 + x1 * t + .018 * Math.sin(Q * 14 + e * 2) * t, kw[0] - .02 + L * k[2] * t + .03 * t * t, kw[1] + k[3] * L * t * .8 - .20 * t * t); }, bild: Q => [Q * .72 + e * 3.1, 0], g: q => halsWeich(q), tief: () => 1, weit: () => 1, rand: q => Math.min(q, 1 - q) / .07, nq: 36, nt: 14 }));
    }
  };
  const SG = () => [KI('schweif'), 1, KI('becken')], [RY, RF] = F.rute;
  // Büschel um eine Achse: Haare gleichmäßig rundherum, am Ansatz geschlossen, unten spitz zulaufend
  const achse = pts => { const c = new T.CatmullRomCurve3(pts.map(p => V(0, p[0], p[1]))); return t => t <= 1 ? c.getPoint(Math.max(0, t)) : c.getPoint(1).addScaledVector(c.getTangent(1), (t - 1) * 1.0); };
  const bueschel = (s, ax, dick, n, ab) => {
    s.rohr(t => ax(ab + t * .30), t => dick(ab + t * .30) * .86 * (1 - t * .5), SG(), 4, 12, 14, t => ab * .3 + t * .2);
    for (let e = 0; e < 3; e++) { const m = [n, n, n >> 1][e]; for (let i = 0; i < m; i++) {
      const a = (i + e * .5 + um(-.2, .2)) / m * 6.2832, ro = [.72, 1, 1.14][e], L = um(.84, 1) * [.92, 1, 1.02][e], ca = Math.cos(a), sa = Math.sin(a), ph = a * 1.5 + e, w = [.010, .014, .024][e];
      s.band(t => { const q = ab + t * L * (1 - ab), r = dick(q) * ro; return ax(q).add(V(ca * r + Math.sin(t * 5.5 + ph) * w * t, sa * r * .25 * (1 - sanft(0, .4, t)), sa * r * .85 + Math.cos(t * 5 + ph) * w * t)); }, t => (e < 2 ? .030 : .018) * misch(.75, 1, sanft(0, .25, t)), () => new T.Vector3(-sa, 0, -ca), SG(), 0, 13, 3, undefined, { sorte: e < 2 ? undefined : 4 + i % 2, huelle: (P, t) => new T.Vector3(ca, .45 - .3 * t, -sa) });
    } }
  };
  const LAUF = [[RY - .040, RF + .075], [RY - .050, RF - .005], [RY - .105, RF - .080], [RY - .26, RF - .135], [RY - .52, RF - .155], [RY - .79, RF - .14], [RY - 1.03, RF - .11]];   // Ansatz unter der Kruppe, fällt gleich nach unten
  const SCHWUNG = [[RY - .040, RF + .075], [RY - .040, RF - .010], [RY - .080, RF - .105], [RY - .21, RF - .205], [RY - .43, RF - .255], [RY - .66, RF - .215], [RY - .88, RF - .200], [RY - 1.05, RF - .290]];   // mit Schwung, die Spitzen laufen nach hinten aus
  const VOLL = t => misch(.036, .088, sanft(.02, .42, t)) * (1 - .62 * sanft(.58, 1, t));
  // Schweif aus Einzelhaaren: Haare wachsen rundum aus der Rübe (bis q = ruebe) und fallen in Strähnen, die unten spitz zusammenlaufen
  const schweifHaar = (s, pts, dick, ruebe, o) => {
    o = Object.assign({ n: 88, je: 68, r0: .034, fn: 14 }, o); s.fn = o.fn; const c = achse(pts), K = 160, X = []; for (let i = 0; i <= K; i++) { const q = i / K * 1.1, P = c(q), D = c(q + .01).sub(c(q - .01 < 0 ? 0 : q - .01)).normalize(); X.push([P, new T.Vector3(1, 0, 0), D.clone().cross(new T.Vector3(1, 0, 0)).normalize()]); }
    const bei = q => { const u = klemm(q / 1.1, 0, .9999) * K, i = Math.floor(u), f = u - i; return [X[i][0].clone().lerp(X[i + 1][0], f), X[i][2].clone().lerp(X[i + 1][2], f).normalize()]; }, S = new T.Vector3(1, 0, 0), g = SG();
    for (let i = 0; i < o.n; i++) {
      const a = i * 2.39996, ro = Math.sqrt((i + .5) / o.n), ca = Math.cos(a), sa = Math.sin(a), str = rnd(), L = 1.07 - .27 * Math.pow(rnd(), 1.6) * (.35 + .65 * ro), ph = rnd() * 6.28, w = um(.022, .046), fr = um(6, 8.5), dreh = um(-.3, .3);
      for (let j = 0; j < o.je; j++) {
        const lose = rnd() < .04, b = rnd() * 6.283, rr = Math.sqrt(rnd()), dx = Math.cos(b) * rr, dz = Math.sin(b) * rr, wa = a + (rnd() - .5) * .8, q0 = ruebe * Math.pow(rnd(), .8), l = L * (1.02 - .13 * Math.pow(rnd(), 1.6)), id = rnd(), p2 = rnd() * 6.28, we = lose ? .005 : .0014, zu = lose ? 1.1 : 1, cw = Math.cos(wa), sw = Math.sin(wa);
        const tief = klemm(.16 + .58 * ro + .46 * (dx * ca + dz * sa) * (.4 + ro) + .16 * (str - .5), 0, 1);
        s.faden(t => { const q = q0 + t * (l - q0), [P, Bv] = bei(q), aus = sanft(0, .42, t), d = dick(q), R = (.0205 * (1 - sanft(.50, 1.02, t) * .90)) * zu, wx = a + dreh * t, x = misch(cw * o.r0 * sanft(-.06, .05, t), Math.cos(wx) * ro * d + dx * R + (Math.sin(q * fr + ph) - Math.sin(ph) * (1 - t)) * w * sanft(.46, .98, q) * 1.3 + Math.sin(t * 9 + p2) * we * t, aus), y = misch(sw * o.r0 * sanft(-.06, .05, t), Math.sin(wx) * ro * d + dz * R + (Math.sin(q * fr + ph * 1.7) - Math.sin(ph * 1.7) * (1 - t)) * w * sanft(.46, .98, q) * 1.8 + Math.cos(t * 8 + p2) * we * t, aus); return P.addScaledVector(S, x).addScaledVector(Bv, y); },
          (P, t) => { const [, Bv] = bei(q0 + t * (l - q0)); return new T.Vector3(misch(cw, ca + dx * .5, aus1(t)), 0, 0).addScaledVector(Bv, misch(sw, sa + dz * .5, aus1(t))).add(new T.Vector3(0, .12, 0)); }, g, id, str, t => misch(.85, tief, sanft(.05, .35, t)), l / 1.05);
      }
    }
  };
  const schweifKarten = (c, pts, dick, ruebe) => {
    const ac = achse(pts), K = 160, X = []; for (let i = 0; i <= K; i++) { const q = i / K * 1.12, P = ac(q), D = ac(q + .01).sub(ac(q - .01 < 0 ? 0 : q - .01)).normalize(); X.push([P, D.clone().cross(new T.Vector3(1, 0, 0)).normalize()]); }
    const bei = q => { const u = klemm(q / 1.12, 0, .9999) * K, i = Math.floor(u), f = u - i; return [X[i][0].clone().lerp(X[i + 1][0], f), X[i][1].clone().lerp(X[i + 1][1], f).normalize()]; }, S = new T.Vector3(1, 0, 0), g = SG(), aus = new T.Vector3();
    [[11, [0, 1], .42, .125, .30, [.90, 1.02]], [18, [0, 1, 2], .72, .120, .60, [.90, 1.06]], [24, [3, 4, 5], .96, .110, .90, [.84, 1.08]], [14, [6, 7], 1.04, .090, 1, [.88, 1.13]]].forEach(([N, arten, ro, br, ti, [l0, l1]], e) => { for (let i = 0; i < N; i++) {
      const a = (i + um(-.3, .3)) / N * 6.2832 + e * .7, gi = Math.round(a / 6.2832 * 8), ga = gi * 6.2832 / 8, gz = farbfeld((gi % 8) * 1.7 + 820), r1 = ro * um(.88, 1.1), q0 = ruebe * (e < 1 ? um(0, 1) : Math.pow(rnd(), 1.5) * .9), l = um(l0, l1) * misch(.92, 1.10, gz), dr = um(-.12, .12), fa = (a / 6.2832 + 2) % 1, ph = 3.2 * gz + um(-.2, .2), w = misch(.040, .062, farbfeld((gi % 8) * 2.3 + 700)), fr = um(7.6, 8.2), str = klemm(farbfeld((a / 6.2832 + 2) % 1 * 14 + 40) + um(-.03, .03), 0, 1), n = 25, ts = Array.from({ length: n + 1 }, (x, j) => j / n);
      const ort = (t, dz) => { const q = q0 + t * (l - q0), [P, Bv] = bei(q), of = sanft(0, .38, t), d = dick(q) * r1, rw = misch(.012 + .022 * sanft(0, .04, t), d, of), wi = a + dr * t + (ga - a) * .62 * sanft(.35, 1, t) + klemm(-dz / Math.max(rw, .02), -1.3, 1.3), we = w * sanft(.36, 1, q) * (.7 + .6 * q), x = Math.cos(wi) * rw + Math.sin(q * fr + ph) * we * 1.1, y = Math.sin(wi) * rw + Math.sin(q * fr + ph * 1.7) * we * 1.7; return P.addScaledVector(S, x).addScaledVector(Bv, y); };
      c.streifen({ linie: ort, ts, quer: (t, D) => { const [, Bv] = bei(q0 + t * (l - q0)), wi = a + dr * t; aus.copy(S).multiplyScalar(Math.cos(wi)).addScaledVector(Bv, Math.sin(wi)); return D.clone().cross(aus); }, breit: t => br * misch(.42, 1, sanft(0, .35, t)), g, art: arten[i % arten.length], kehr: rnd() < .5, glatt: 1, eng: 1, woelb: .04, dreh: 0, str, tief: t => misch(.8, ti, sanft(.05, .35, t)), weit: l / 1.08, zone: t => 8 + 7 * t, spaet: .12, lage: e * 10 + rnd() });
    } });
  };
  // Schweif als geschlossene Form: vier Mäntel um die Schweiflinie, innen dunkel, außen ungleich lang
  const schweifTuch = (tu, pts, dick, kurz, farb, innen) => {
    const ac = achse(pts), K = 160, X = []; for (let i = 0; i <= K; i++) { const q = i / K * 1.16, P = ac(q), D = ac(q + .01).sub(ac(q - .01 < 0 ? 0 : q - .01)).normalize(); X.push([P, D.clone().cross(new T.Vector3(1, 0, 0)).normalize()]); }
    const bei = q => { const u = klemm(q / 1.16, 0, .9999) * K, i = Math.floor(u), f = u - i; return [X[i][0].clone().lerp(X[i + 1][0], f), X[i][1].clone().lerp(X[i + 1][1], f).normalize()]; }, S = new T.Vector3(1, 0, 0), g = SG(), rund = (n, z, sa) => { const x = n * z, i = Math.floor(x), h = k => farbfeld(((k % z) + z) % z + sa); return misch(h(i), h(i + 1), sanft(0, 1, x - i)); };
    [[.40, .86, .28, .05, .30], [.70, .95, .52, .50, .32], [.98, 1.02, .80, .12, .36], [1.24, 1.08, 1, .56, .38]].slice(0, innen || 4).map(z => innen ? [z[0] * .55, z[1] * .72, z[2], z[3], z[4]] : z).forEach(([ro, la, ti, u0, du], e) => {
      tu.lage({ punkt: (n, t) => { const a = n * 6.2832 + e * .9, l = (kurz === .5 ? 1.06 : la) * misch(.80, 1.06, rund(n, 9, e * 30)), q = t * l, [P, Bv] = bei(q), of = sanft(0, .34, t), fa = 1 + .70 * (rund(n, 7, 200 + e * 20) - .5) * sanft(.15, .7, t) + .10 * Math.sin(a * 5 + e + t * 3) * of, rw = misch(.012 + .022 * sanft(0, .04, t) + e * .003, dick(q) * ro * fa * (1 + .55 * sanft(.55, 1, t)), of), dr = .25 * Math.sin(t * 3 + e), we = (kurz ? .012 : innen ? .030 : .062) * sanft(.28, .9, q), wp = q * 7.4 + 1.6 * rund(n, 5, 300) + e * .25, x = Math.cos(a + dr) * rw + Math.sin(wp) * we * .8, y = Math.sin(a + dr) * rw + Math.sin(wp + 1) * we * 1.25; const kr = bei(Math.max(0, q - .07))[0].add(bei(q + .07)[0]).addScaledVector(P, -2).dot(Bv) * (q < .07 ? 0 : 1); return P.addScaledVector(S, x).addScaledVector(Bv, y * kr > 0 ? y / (1 + Math.abs(kr) * 90 * Math.abs(y) / .08) : y); },
        bild: (n, t) => [u0 + du * (1 - Math.abs(1 - 2 * n)), misch(.02, 1, t)], g: () => g, tief: (n, t) => misch(.85, ti, sanft(.03, .3, t)), weit: () => .84 * la / 1.08, farb, zone: (n, t) => 8 + 7 * t, nq: 60, nt: 48 });
    });
  };
  const aus1 = t => sanft(0, .42, t);
  const VOLLH = q => misch(.042, .118, sanft(.08, .50, q)) * (1 - .46 * sanft(.60, 1.04, q));
  const VOLLS = q => misch(.046, .142, sanft(.06, .52, q)) * (1 - .52 * sanft(.62, 1.06, q));
  // Bogen aus einem Guss: gemittelte Kurve ohne Knick
  const weich = pts => { const n = pts.length, G = i => i < 0 ? [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]] : i >= n ? [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]] : pts[i], o = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < (i === n - 2 ? 5 : 4); j++) { const u = j / 4, a = G(i - 1), b = G(i), c = G(i + 1), d = G(i + 2), W = [(1 - u) ** 3 / 6, (3 * u ** 3 - 6 * u * u + 4) / 6, (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, u ** 3 / 6]; o.push([0, 1].map(e => a[e] * W[0] + b[e] * W[1] + c[e] * W[2] + d[e] * W[3])); } return o; };
  const HOCH = weich([[RY - .045, RF + .07], [RY - .005, RF - .005], [RY + .055, RF - .085], [RY + .070, RF - .180], [RY + .01, RF - .275], [RY - .12, RF - .345], [RY - .36, RF - .355], [RY - .62, RF - .325], [RY - .84, RF - .28]]);
  const SCHWEIF = {
    wallend(s, k, h, c, tu) { schweifTuch(tu, SCHWUNG, VOLLS, 0, 0, 2); schweifKarten(c, SCHWUNG, VOLLS, .10); },
    hoch(s, k, h, c, tu) { schweifTuch(tu, HOCH, VOLLH, 0, 0, 2); schweifKarten(c, HOCH, VOLLH, .10); },
    zopf(s, kurz, h, c, tu) {
      const ax = achse(LAUF), g = SG(), S = new T.Vector3(1, 0, 0), D = new T.Vector3(0, .15, 1).normalize(), bis = .80, L0 = .06, R = t => .060 * Math.min(1, .62 + t * 4) * (1 - t * .40), PI2 = Math.PI * 2;
      const stueck = (a, b) => Array.from({ length: 7 }, (x, i) => { const p = ax(misch(a, b, i / 6)); return [p.y, -p.z]; });
      schweifTuch(tu, stueck(-.01, .24), q => .046 + .012 * Math.sin(q * 3), .5, [0, .14]);                                    // Ansatz: Haare laufen in den Zopf
      for (let k = 0; k < 3; k++) {
        const mi = t => { const p = PI2 * (6.5 * t + k / 3), r = R(t); return ax(L0 + t * (bis - L0)).addScaledVector(S, r * .62 * Math.sin(p)).addScaledVector(D, r * .40 * Math.sin(2 * p)); };
        tu.lage({ punkt: (q, t) => { const a = q * PI2, P = mi(t), Tn = mi(Math.min(1, t + .004)).sub(mi(Math.max(0, t - .004))).normalize(), A = S.clone().addScaledVector(Tn, -S.dot(Tn)).normalize(), Bv = A.clone().cross(Tn), r = R(t) * .60 * misch(.75, 1, sanft(0, .04, t)) * (1 + .05 * Math.sin(a * 3 + k * 2) + .035 * Math.sin(a * 7 + t * 30)); return P.addScaledVector(A, Math.cos(a) * r).addScaledVector(Bv, Math.sin(a) * r * .86); },
          bild: (q, t) => { const x = t * 4.4 + k * .37, z = Math.abs((x % 2) - 1); return [.08 + k * .3 + .13 * (1 - Math.abs(1 - 2 * q)), .10 + .42 * z]; }, g: () => g,
          tief: (q, t) => { const a = q * PI2, p = PI2 * (6.5 * t + k / 3), x = .62 * Math.sin(p) + .60 * Math.cos(a), y = .40 * Math.sin(2 * p) - .52 * Math.sin(a), y2 = .40 * Math.sin(2 * p) + .52 * Math.sin(a); return misch(.30, 1, sanft(.35, 1.0, Math.hypot(x, Math.max(Math.abs(y), Math.abs(y2)) * 1.15))); }, weit: () => .84, farb: [.08, .62], zone: (q, t) => 8 + 6 * t, nq: 16, nt: 150 });
      }
      tu.lage({ punkt: (q, t) => { const a = q * PI2, r = .040 + .005 * Math.sin(t * Math.PI) + .0014 * Math.sin(t * 40); return ax(bis - .022 + t * .040).add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); }, bild: (q, t) => [.2 + t * .05, .15 + .35 * Math.abs((q * 4) % 2 - 1)], g: () => g, tief: (q, t) => .45 + .4 * Math.sin(t * Math.PI), weit: () => .84, farb: [.62, .62], nq: 20, nt: 10 });   // Wickel aus Haar
      schweifTuch(tu, stueck(bis - .01, bis + .30), q => .030 + .040 * Math.sin(Math.min(1, q * 1.15) * Math.PI * .75), 1, [.62, 1]);
    },
    // Schleppe aus Prachtfedern: fünf Reihen, die Augen liegen versetzt übereinander
    pfau(s, kurz, h, c, tu, gl, pf) {
      schweifTuch(tu, [[RY - .045, RF + .07], [RY - .015, RF - .01], [RY + .035, RF - .11], [RY + .04, RF - .24], [RY - .03, RF - .38], [RY - .20, RF - .50], [RY - .42, RF - .58]], q => .046 + .030 * sanft(.1, .6, q) * (1 - .5 * sanft(.7, 1, q)), .5, [0, .35]);
      [[.52, 9, 1.15], [.72, 11, 1.25], [.94, 12, 1.32], [1.16, 13, 1.34], [1.36, 13, 1.34]].reverse().forEach(([L0, n, br], e) => { for (let i = 0; i < n; i++) {
        const a = ((i + .5) / n - .5) * br + um(-.02, .02), L = L0 * (1 - Math.abs(a) * .22) * um(.96, 1.04), B = .150 * um(.94, 1.06), q = new T.Vector3(Math.cos(a * 2.2), -Math.sin(a * 2.2), Math.sin(a) * .5).normalize(), hoch = .030 + .050 * e + (i & 1) * .012, k = um(-.02, .02);
        pf.lage({ punkt: (Q, t) => { const y = Q * 2 - 1, P = V(Math.sin(a) * t * L * .80 + k * Math.sin(t * 5), RY - .02 + (.24 * Math.sin(Math.min(1, t * L * .95) * Math.PI * .8) - .60 * t * t * L * L * .78) * (1 - Math.abs(a) * .25) + hoch * sanft(0, .3, t), RF + .05 - Math.cos(a) * t * L * .80); P.addScaledVector(q, y * B * .5 * misch(.35, 1, sanft(0, .5, t))); P.y -= y * y * .014 + a * a * 1.4 * t * L; return P; }, bild: Q => [Q, 0], g: () => SG(), tief: () => (e + 1) / 5, weit: () => L / 1.6, nq: 4, nt: 22 });
      } });
    },
    feuer(s, kurz, h, c, tu, gl) {
      schweifTuch(tu, LAUF.slice(0, 6), q => VOLLH(q) * .62);
      const ac = achse(LAUF); [[.8, .92], [1.25, .98], [1.75, .86]].forEach(([ro, la], e) => gl.lage({ punkt: (n, t) => { const a = n * 6.2832 + e, q = t * la, r = .02 + VOLLH(q) * ro * sanft(0, .3, t) + .025 * Math.sin(a * 3 + e) * t; return ac(q).add(V(Math.cos(a) * r, .03 * Math.sin(t * 6 + a), Math.sin(a) * r - .05 * t)); }, bild: n => [Math.abs(1 - 2 * n) * .62 + e * 4.3, 0], g: () => SG(), tief: () => 1, weit: () => [.80, .86, .98][e], nq: 28, nt: 22 }));
    }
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
  // Kopfoberfläche seitlich der Mitte, gemessen am Pferd
  let kopfT = null; const kopfHaut = (x, l) => {
    if (!kopfT) { const p = koerper().attributes.position.array, X = 10, Lz = 26; kopfT = Array.from({ length: X }, () => new Float32Array(Lz).fill(9)); for (let i = 0; i < p.length; i += 3) { const ax = Math.abs(p[i]), y = p[i + 1] - KP.A[0], f = -p[i + 2] - KP.A[1], ll = y * KP.D[0] + f * KP.D[1], pp = y * KP.P[0] + f * KP.P[1]; if (ax > .1 || ll < -.09 || ll > .46 || pp > .10 || pp < -.2) continue; const a = Math.round(ax / .01), b = Math.round((ll + .08) / .02); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const m = a + u, n = b + v; if (m >= 0 && m < X && n >= 0 && n < Lz) kopfT[m][n] = Math.min(kopfT[m][n], pp + (Math.abs(ax - m * .01) + Math.abs(ll + .08 - n * .02)) * .35); } }
      for (let n = 0; n < Lz; n++) for (let m = 0; m < X; m++) { const mi = aufStirn(-.08 + n * .02), v = kopfT[m][n], soll = mi + 3.0 * m * m * 1e-4; kopfT[m][n] = m < 2 ? mi + (m ? 3e-4 : 0) : klemm(v > 8 ? soll : v, mi - .012, mi + .09); } }
    const a = klemm(Math.abs(x) / .01, 0, 8.999), b = klemm((l + .08) / .02, 0, 24.999), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; return misch(misch(kopfT[i][j], kopfT[i][j + 1], v), misch(kopfT[i + 1][j], kopfT[i + 1][j + 1], v), u); };
  // Wulst am Hornansatz: das Horn wächst sichtbar aus dem Kopf
  const wulst = (t, w, b) => 1 + .42 * Math.exp(-Math.pow((t - b) / (b * .55), 2)) * (1 + .22 * Math.sin(w * 7 + 1) + .14 * Math.sin(w * 13));
  const r2_ = i => { const s = Math.sin(i * 91.7 + 3.1) * 4375.85; return s - Math.floor(s); };
  const HORN = {
    spirale(neu) { const a = amKopf(0, .125, aufStirn(.125) + .030), d = new T.Vector3(0, .86, -.51).normalize(); neu(rohrGeo(t => a.clone().addScaledVector(d, t * .62), (t, w) => { const f = Math.abs(Math.sin(w + t * 46)), g = Math.pow(f, .42); return (.0245 * Math.pow(1 - t, .92) + .0009) * (.80 + .20 * g + .012 * Math.sin(w * 9 + t * 414)) * (1 + .16 * Math.exp(-t * 34)); }, 340, 40)); },
    widder(neu) { for (const s of [1, -1]) { const c = amKopf(s * .075, .045, .0); neu(rohrGeo(t => { const a = 1.35 + t * 5.0, r = .135 - .055 * t; return new T.Vector3(c.x + s * (.005 + t * .115 - .06 * Math.exp(-t * 9)), c.y + Math.sin(a) * r - .125, c.z + .075 - Math.cos(a) * -r * -1); }, (t, w) => { const x = Math.pow(t, .86) * 26 + .16 * Math.sin(w * 2 + 1), k = x - Math.floor(x); return (.049 * Math.pow(1 - t, .62) + .0025) * (1 - .10 * Math.pow(Math.abs(k * 2 - 1), 5) * (1 - t * t) + .045 * Math.sin(k * 3.14159) * (1 - t)) * (1 - .10 * Math.abs(Math.sin(w)) * (1 - t)); }, 300, 28)); } },
    geweih(neu) {
      for (const s of [1, -1]) { const a = amKopf(s * .046, .040, kopfHaut(.046, .040) + .004), P = (x, y, f) => a.clone().add(V(s * x, y, f));
        const st = kurve([P(0, -.02, 0), P(.07, .13, -.07), P(.20, .30, -.14), P(.27, .50, -.08), P(.22, .68, .04)]); neu(rohrGeo(st, (t, w) => (.021 * Math.pow(1 - t, .6) + .003) * (1 + .06 * Math.sin(w * 3 + t * 20)) * wulst(t, w, .035), 130, 24));
        [[.16, [.04, .11, .17]], [.40, [.12, .17, .16]], [.62, [.14, .13, -.13]], [.80, [-.10, .14, .02]]].forEach(([t0, d]) => { const o = st(t0), z = rohrGeo(kurve([o, o.clone().add(V(s * d[0] * .5, d[1] * .3, d[2] * .6)), o.clone().add(V(s * d[0], d[1], d[2]))]), (t, w) => ((.014 - t0 * .005) * Math.pow(1 - t, .7) + .0016) * Math.min(1, .25 + t * 14) * (1 + .30 * Math.exp(-t * 9)) * (1 + .05 * Math.sin(w * 3 + t * 9)), 48, 16), uv = z.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, t0 + .1 + uv.getY(i) * (.9 - t0)); neu(z); }); }
    },
    sichel(neu) { for (const s of [1, -1]) { const a = amKopf(s * .036, .030, kopfHaut(.036, .030) + .034); neu(rohrGeo(kurve([a, a.clone().add(V(s * .10, .07, -.02)), a.clone().add(V(s * .16, .22, -.03)), a.clone().add(V(s * .115, .37, .02)), a.clone().add(V(s * .03, .46, .08))]), (t, w) => (.025 * Math.pow(Math.sin((.22 + t * .78) * Math.PI), .8) + .0015) * wulst(t, w, .085), 150, 28)); } },
    kristall(neu) {
      const L = [[0, .09, .42, .031, 0], [.034, .06, .30, .023, .28], [-.034, .06, .28, .024, -.30], [.058, .035, .19, .018, .62], [-.058, .035, .20, .017, -.60], [.018, .13, .16, .014, .12], [-.018, .13, .13, .015, -.14], [.017, .035, .20, .013, .16], [-.015, .03, .17, .014, -.12]];
      for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 7; L.push([s * (.012 + .062 * r2_(i)), .02 + .12 * q, .035 + .05 * r2_(i + 9), .006 + .005 * r2_(i + 4), s * (.35 + .8 * r2_(i + 2))]); }
      L.forEach(([x, l, h, r, n], k) => { const a = amKopf(x, l, -.066), d = new T.Vector3(Math.sin(n), .9 * Math.cos(n), -.38 + .25 * (r2_(k + 20) - .5)).normalize(), u = k < 9 ? 6 : 5, sp = .66 + .12 * r2_(k), ka = [0, 1, 2, 3, 4, 5].map(q => .86 + .28 * r2_(k * 7 + q)); const g = rohrGeo(t => a.clone().addScaledVector(d, t * h), (t, w) => { const q = Math.round(w / 6.28319 * u) % u; return t < sp ? r * (.80 + t * .30) * ka[q] : (r * (.80 + sp * .30) * (1 - t) / (1 - sp)) * misch(ka[q], 1, (t - sp) / (1 - sp)) + .0002; }, 24, u).toNonIndexed(); g.computeVertexNormals(); const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * u); neu(g); });
    }
  };
  // Haut unter dem Sattel
  const haut = (f, wi) => { if (wi > Math.PI) wi -= 2 * Math.PI; const t = F.tafel, a = klemm((f + .62) / 1.24, 0, 1) * (t.af - 1), b = klemm((wi / Math.PI + 1) / 2, 0, 1) * (t.aw - 1), i = Math.min(t.af - 2, Math.floor(a)), j = Math.min(t.aw - 2, Math.floor(b)), u = a - i, v = b - j, q = (m, n) => t.d[m * t.aw + n] / 10000; return misch(misch(q(i, j), q(i, j + 1), v), misch(q(i + 1, j), q(i + 1, j + 1), v), u); };
  const aufHaut = (f, wi, o) => { const r = haut(f, wi) + o; return new T.Vector3(Math.sin(wi) * r, 1.18 + Math.cos(wi) * r, -f); };
  function tuch(nu, nv, fn) {
    const p = [], uv = [], ix = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv * 2 - 1); p.push(q.x, q.y, q.z); uv.push(i / nu, j / nv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function stoffBild(art, grund, metall) {           // u = vorn/hinten, v = rechts/links
    const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d'); g.scale(2, 2); const dunkel = '#' + F0(grund).multiplyScalar(.55).getHexString(), hell = '#' + F0(grund).lerp(F0('#ffffff'), .22).getHexString();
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
    } else if (art === 'winter') {
      rund((x, y) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); });
      const stern = (x, y, r) => { g.strokeStyle = metall; g.lineWidth = r * .11; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); for (const q of [.45, .7]) { g.moveTo(-r * .25, -r * (q + .2)); g.lineTo(0, -r * q); g.lineTo(r * .25, -r * (q + .2)); } g.stroke(); g.restore(); } };
      for (let y = 130, z = 0; y < 940; y += 92, z++) for (let x = 130 + (z % 2) * 62; x < 420; x += 124) stern(x, y, z % 2 ? 26 : 36);
    } else {
      for (let y = 980, r = 0; y > 40; y -= 36, r++) for (let x = 75 + (r % 2) * 26; x < 445; x += 52) { const l = g.createLinearGradient(0, y - 26, 0, y + 26); l.addColorStop(0, dunkel); l.addColorStop(.8, hell); l.addColorStop(1, metall); g.fillStyle = l; g.beginPath(); g.moveTo(x - 27, y - 22); g.quadraticCurveTo(x - 26, y + 10, x, y + 28); g.quadraticCurveTo(x + 26, y + 10, x + 27, y - 22); g.fill(); }
      rund((x, y) => { g.fillStyle = metall; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // ---------- Feine Oberflächen: Leder, Nähte, Stickerei, Kordel, Blattadern, Horn ----------
  // h() ist die Höhe in Metern; aus drei Nachbarwerten entsteht das Relief, ohne Bilder zu laden. Was kleiner als ein Bildpunkt wird, blendet aus.
  const FEIN_H = {
    leder: 'float n=abs(vn(p*380.)-.5),m=abs(vn(p*820.+3.)-.5);gK=smoothstep(.0,.16,n);return aus(700.)*(.00045*gK+.00016*smoothstep(0.,.2,m))+aus(90.)*.0009*vn(p*vec3(46.,46.,70.));',
    naht: 'float n=abs(vn(p*380.)-.5);gK=smoothstep(.0,.16,n);float ex=min(q.x,1.-q.x)*uA.x,ey=min(q.y,1.-q.y)*uA.y,e=min(ex,ey),l=ex<ey?q.y*uA.y:q.x*uA.x;float gr=exp(-pow((e-.013)/.0026,2.)),st=smoothstep(.12,.26,fract(l/.0095))*smoothstep(.95,.81,fract(l/.0095))*smoothstep(.0019,.0011,abs(e-.013));gM_=st*aus(260.);float zi=smoothstep(.019,.021,e)*smoothstep(.041,.039,e),mu=smoothstep(.15,.55,abs(sin(l*150.)*cos((e-.030)*150.)));gZ=zi*(1.-mu);return aus(700.)*.00042*gK+aus(90.)*.0009*vn(p*vec3(46.,46.,70.))-.0016*gr+.0013*st+.0022*sqrt(clamp(1.-pow(e/.006-1.,2.),0.,1.))*step(e,.012)+zi*.0011*mu;',
    stoff: 'vec3 c=texture2D(map,q).rgb;gM_=smoothstep(.05,.20,distance(sqrt(c),sqrt(uB)));vec2 g=q*uA;float w=sin(g.x*3100.)*sin(g.y*3100.),f=sin((g.x*.8+g.y*.6)*2600.);gK=mix(.5+.5*w,.5+.5*f,gM_);return aus(480.)*mix(.00016*w,.00022*f,gM_)+.0015*gM_+aus(60.)*.0006*vn(p*40.);',
    kordel: 'float a=q.x*2.+q.y*uA.x*92.,s=abs(sin(3.14159*a));gK=smoothstep(0.,.55,s);return aus(200.)*(.0026*sqrt(s)+.00025*sin(a*44.));',
    metall: 'gK=vn(p*vec3(300.,40.,300.));return aus(300.)*.00012*gK;',
    ader: 'float d=abs(q.y-.5)*2.,x=(q.x*8.-d*2.6);float a=abs(fract(x)-.5)*2.;gK=smoothstep(.02,.22,d)*smoothstep(.0,.28,1.-a);return aus(60.)*.0011*gK+aus(400.)*.0002*vn(p*300.);',
    bluete: 'float d=abs(q.y-.5)*2.;gK=.5+.5*sin(d*17.+q.x*4.+2.*vn(p*160.));return aus(300.)*.00014*gK*smoothstep(1.,.3,q.x);',
    pollen: 'gK=vn(p*420.);return aus(300.)*.0016*gK;',
    horn: 'float a=q.x*6.28318;vec3 k=vec3(cos(a)*7.,sin(a)*7.,q.y*7.);float fa=vn(k*vec3(3.,3.,1.)),fi=vn(k*vec3(8.,8.,1.6)),x=q.y*uA.x+.55*vn(vec3(cos(a),sin(a),q.y*9.)*1.6),s=abs(sin(3.14159*x)),z=1.-smoothstep(.45,.95,q.y);float ri=uA.x>.5?pow(s,.45):1.,pe=uA.y*vn(p*150.)*(1.-smoothstep(.1,.6,q.y));gK=mix(1.,ri,z)*(.70+.30*fa);gZ=fi;return .0034*ri*z*aus(60.)+aus(260.)*(.0014*fa+.0008*fi)+aus(500.)*.0005*vn(k*vec3(22.,22.,2.))+.0030*pe*aus(150.);',
    kristall: 'float e=min(fract(q.x),1.-fract(q.x));gK=fb(p*30.);gZ=e;float ri=vn(vec3(floor(q.x)*7.,q.y*46.,3.));return aus(100.)*.0004*ri*smoothstep(.80,.5,q.y);' };
  const FEIN_F = {
    leder: 'C*=(.70+.42*gK)*(.80+.40*vn(vS*28.));gR=.42+.22*(1.-gK)+.10*vn(vS*60.);',
    naht: 'C*=(.70+.42*gK)*(.80+.40*vn(vS*28.))*(1.-.45*gZ);C=mix(C,uB*1.1,gM_);gR=mix(.42+.22*(1.-gK)+.10*vn(vS*60.),.55,gM_);',
    stoff: 'C*=mix(.70+.36*gK,.62+.55*gK,gM_)*(.88+.24*vn(vS*22.));gR=mix(.92,.46,gM_);gE=gM_*.55;',
    kordel: 'C*=.30+.80*gK;gR=.40;', metall: 'C*=.82+.26*vn(vS*45.);gR=.18+.20*gK+.14*vn(vS*45.);',
    ader: 'C*=(.58+.50*gK)*(.80+.35*vF.x);', bluete: 'C*=(.90+.12*gK)*mix(.62,1.08,smoothstep(.05,.75,vF.x));C=mix(C,vec3(.62,.60,.10),smoothstep(.34,.10,vF.x)*.55);',
    pollen: 'C*=.45+.9*gK;', horn: 'float lg=smoothstep(0.,.9,vF.y),a=vF.x*6.28318,nm=1.-metalness;vec3 kf=vec3(cos(a)*3.,sin(a)*3.,vF.y*5.);float st=vn(kf*vec3(5.,5.,.5)),wo=vn(kf*vec3(1.2,1.2,1.4)+4.);vec3 hl=mix(C,vec3(dot(C,vec3(.3,.5,.2))),.45)*1.5+vec3(.10,.085,.065),du=C*C*.55+vec3(.012,.008,.007);C=mix(C,mix(du,mix(C,hl,.55),smoothstep(.22,.80,st*.65+wo*.5)),.85*nm);C*=mix(.55,1.05,lg)*(.38+.74*gK)*(.72+.52*gZ);C=mix(C,vec3(.055,.034,.024)*(.6+.8*gZ),nm*.90*smoothstep(.24,.03,vF.y+.09*(gZ-.5)));C=mix(C,hl*1.15,nm*.60*smoothstep(.62,1.,vF.y+.12*(st-.5)));gR=roughness+.30*(1.-gK)+.26*st*nm;gL=(.10+1.25*(1.-gK))*mix(.5,1.2,lg);',
    kristall: 'vec3 Vk=normalize(vViewPosition),Nk=normalize(vNormal);float co=abs(dot(Vk,Nk)),ri=pow(1.-co,3.),tf=smoothstep(.0,.85,vF.y),sm=smoothstep(.10,.55,gPx*30.);vec3 ti=vS-inverseTransformDirection(Vk,viewMatrix)*.012;float wo=fb(ti*55.),sch=vn(vec3(ti.x*70.+ti.y*120.,ti.y*26.-ti.z*40.,floor(vF.x)*5.)),ris=smoothstep(.035,.0,abs(sch-.52))*smoothstep(.45,.65,wo)*(1.-sm),ka=smoothstep(.085,.0,gZ)*(1.-sm);C=mix(C*C*.22,C*1.05+.05,smoothstep(.0,1.,tf*.85+.7*(wo-.42)));C*=.45+.75*co+.45*smoothstep(.5,.8,wo);C+=(C*.7+.12)*(ka*.75+ris*.45)+C*ri*1.1;gR=.05+.10*wo;gL=.55+2.6*smoothstep(.45,.80,wo)*(1.-tf)+1.6*ri+.8*ka;' };
  function fein(m, art, a, b, farbe2) {
    const f2 = typeof b === 'string' ? b : farbe2, U = { uA: { value: new T.Vector2(+a || 0, typeof b === 'number' ? b : 0) }, uB: { value: F0(f2 || '#ffffff') } }; m.customProgramCacheKey = () => 'fein-' + art;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vS;varying vec2 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;vF=uv;');
      s.fragmentShader = 'varying vec3 vS;varying vec2 vF;uniform vec2 uA;uniform vec3 uB;float gK=1.,gM_=0.,gZ=0.,gR=-1.,gE=0.,gL=1.,gPx=0.;\n' + RAUSCH + s.fragmentShader
        .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nfloat aus(float k){return smoothstep(.55,.18,gPx*k);}float fH(vec3 p,vec2 q){' + FEIN_H[art] + '}')
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sX=dFdx(vS),sY=dFdy(vS);vec2 qX=dFdx(vF),qY=dFdy(vF);gPx=max(length(sX),length(sY));float hX=fH(vS+sX,vF+qX),hY=fH(vS+sY,vF+qY),h0=fH(vS,vF);{vec3 C=diffuseColor.rgb;' + FEIN_F[art] + 'diffuseColor.rgb=C;}')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(gR>=0.)roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=max(metalnessFactor,gE);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 pO=-vViewPosition,aX=dFdx(pO),aY=dFdy(pO),r1=cross(aY,normal),r2=cross(normal,aX);float de=dot(aX,r1)*faceDirection;vec3 gr=sign(de)*((hX-h0)*r1+(hY-h0)*r2);normal=normalize(abs(de)*normal-gr);}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=gL;').replace('#include <opaque_fragment>', art === 'metall' ? SPIEGEL('metalnessFactor') : '#include <opaque_fragment>');
    };
    return m;
  }
  // Metall spiegelt oben Himmel, am Horizont dunkel, unten matten Boden: gibt Bügeln und Beschlägen echte Rundung
  const SPIEGEL = m => `{vec3 rW=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float ry=rW.y+.10*sin(rW.x*5.+rW.z*4.);outgoingLight*=mix(1.,.30+1.05*smoothstep(.02,.42,ry)+.42*smoothstep(-.18,-.75,ry)+.55*smoothstep(.80,.97,ry),${m});}\n#include <opaque_fragment>`;
  const SMETALL = { ranken: '#c9983f', krone: '#e0ad45', mond: '#cfd6df', drache: '#8d8a88', winter: '#dce9f6' };
  // Fein ausgearbeiteter Sattel aus der Werkstatt: Leder in der gewählten Farbe, Beschläge in Metall
  let feinGeo = null, feinBild = null;
  function feinSattel(grund, me, stein, neu) {
    const Q = w.SattelForm; if (!feinBild) { feinBild = new T.TextureLoader(LADER).load('bilder/sattel-relief.webp'); feinBild.flipY = false; feinBild.anisotropy = 8; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(auspacken(Q.pos, Int16Array), v => v / 12000), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(auspacken(Q.nor, Int8Array), v => v / 127), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(auspacken(Q.uv, Uint16Array), v => v / 65535), 2)); g.setIndex(new T.BufferAttribute(auspacken(Q.tri, Uint16Array), 1));
    const m = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .5, metalness: 0, side: T.DoubleSide, normalMap: feinBild, clearcoat: .06, clearcoatRoughness: .55 }), U = { uG: { value: F0(grund) }, uM: { value: F0(me) } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;'); s.fragmentShader = 'varying vec3 vS;uniform vec3 uG,uM;float gM,gPs,gNah,gKo;\n' + RAUSCH + s.fragmentShader
      .replace('#include <color_fragment>', 'float he=texture2D(normalMap,vNormalMapUv).b;float zo_=max(max(max(step(vS.y,1.043),step(abs(vS.z),.052)*step(vS.y,1.058)),step(abs(vS.z),.016)*step(abs(vS.y-1.125),.02)),step(vS.z,-.055)*step(1.505,vS.y));gM=smoothstep(.24,.46,he)*zo_;float fad=smoothstep(.24,.50,he)*(1.-zo_);gPs=max(length(dFdx(vS)),length(dFdy(vS)));gNah=smoothstep(.0022,.0006,gPs);float na=vn(vS*vec3(420.))*.55+vn(vS*vec3(170.))*.45,al=vn(vS*vec3(14.))*.6+vn(vS*vec3(38.))*.4,ri=smoothstep(.0,.22,he);gKo=mix(.5,na,gNah);vec3 le=(uG*.95+.006)*(.26+.98*ri)*(.66+.68*gKo)*(.86+.28*al);le=mix(le,vec3(dot(le,vec3(.3,.5,.2)))*vec3(1.25,1.08,.92),.16+.22*smoothstep(.55,.85,al)*ri);le=mix(le,mix(uM,uG*3.,.35)*.62*(.75+.5*na),fad);diffuseColor.rgb=mix(le,uM*(.34+.62*he)*(.70+.45*al),gM);')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);{vec3 e=vec3(.0009,0.,0.),q=vS*vec3(1.);float n0=vn(q*420.)*.55+vn(q*170.)*.45;vec3 gn=vec3(vn((q+e.xyy)*420.)*.55+vn((q+e.xyy)*170.)*.45,vn((q+e.yxy)*420.)*.55+vn((q+e.yxy)*170.)*.45,vn((q+e.yyx)*420.)*.55+vn((q+e.yyx)*170.)*.45)-n0;normal=normalize(normal-gn*1.05*gNah*(1.-gM));}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.46+.26*(1.-gKo),.27,gM);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM*.95;').replace('#include <opaque_fragment>', SPIEGEL('gM')); };
    neu(g, m);
    const S = Q.stein; for (const s of [1, -1]) { const g2 = new T.SphereGeometry(.019, 18, 12); g2.scale(1, 1, .55); g2.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(s * S[3], S[4], S[5]))); g2.translate(s * S[0], S[1], S[2]); neu(g2, stein); }
  }
  function sattel(art, grund, neu) {
    const me = SMETALL[art], metall = fein(new T.MeshStandardMaterial({ color: me, metalness: 1, roughness: .27, side: T.DoubleSide }), 'metall'), kordel = fein(new T.MeshStandardMaterial({ color: me, metalness: .75, roughness: .42, side: T.DoubleSide }), 'kordel', 1), zweig = fein(new T.MeshStandardMaterial({ color: me, metalness: .9, roughness: .36, side: T.DoubleSide }), 'ader'), bild = stoffBild(art, grund, me);
    const decke = fein(new T.MeshStandardMaterial({ map: bild, roughness: .82, side: T.DoubleSide }), 'stoff', .655, 1.15, grund), lm = () => new T.MeshStandardMaterial({ color: F0(grund).multiplyScalar(art === 'krone' ? .85 : .55), roughness: .5, side: T.DoubleSide }), leder = fein(lm(), 'leder'), sitzL = fein(lm(), 'naht', .485, .62, me), blattL = fein(lm(), 'naht', .30, .34, me), laub = fein(lm(), 'ader');
    const stein = new T.MeshPhysicalMaterial({ color: { ranken: '#2fbf7a', krone: '#c21f3d', mond: '#7fc4ff', drache: '#ff6a1f', winter: '#a8f0ff' }[art], roughness: .06, metalness: .1, clearcoat: 1, emissive: { ranken: '#0c5a34', krone: '#5a0a18', mond: '#1c5a9a', drache: '#a02a00', winter: '#2a9ac0' }[art], emissiveIntensity: .7 });
    const lang = { ranken: u => 1.45 + .42 * Math.sin(u * Math.PI), krone: u => 1.72 + .10 * Math.cos(u * Math.PI * 6), mond: u => 1.40 + .48 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2))), winter: u => 1.78 + .10 * Math.sin(u * Math.PI), drache: u => 1.35 + .40 * (1 - Math.abs(((u * 3) % 1) * 2 - 1)) + .12 * Math.sin(u * Math.PI) }[art];
    const vo = .185, hi = -.47;
    const sitzO = (u, v) => { const q = Math.abs(v); return .032 + .030 * Math.sin(Math.PI * klemm(q, 0, 1)) * (1 - q * .4) + (.115 * Math.exp(-Math.pow((u - 1) / .13, 2)) + (art === 'krone' ? .24 : art === 'mond' ? .13 : .17) * Math.exp(-Math.pow(u / .13, 2))) * Math.pow(Math.cos(klemm(q * 1.12, 0, 1) * Math.PI / 2), .8) - .02 * sanft(.8, 1, q); };
    const mond = art === 'mond' && w.SattelForm; if (mond) feinSattel(grund, me, stein, neu); else {
    neu(tuch(48, 60, (u, v) => aufHaut(misch(hi, vo, u), v * lang(u), .013 + .004 * Math.sin(u * 40 + v * 9) * Math.pow(Math.abs(v), 3))), decke);
    // Rand als Kordel
    for (const s of [1, -1]) neu(rohrGeo(t => aufHaut(misch(hi, vo, t), s * lang(t), .016), () => .0072, 160, 12), kordel);
    // Sitz
    neu(tuch(56, 48, (u, v) => aufHaut(misch(-.36, .125, u) , v * (.98 - .22 * Math.sin(u * Math.PI)), sitzO(u, v))), sitzL);
    for (const e of [0, 1]) neu(rohrGeo(t => { const v = t * 2 - 1; return aufHaut(e ? .127 : -.362, v * .98, sitzO(e, v) + .004); }, () => .0095, 110, 12), kordel);
    // Blätter und Bügel
    for (const s of [1, -1]) {
      neu(tuch(30, 30, (u, v) => { const h = (v + 1) / 2; return aufHaut(misch(-.20 + .10 * h * h, .12 + .035 * Math.sin(h * Math.PI), u), s * misch(.62, 1.62 - .30 * Math.pow(Math.abs(u * 2 - 1), 3), h), .030 + .008 * Math.sin(u * Math.PI)); }), blattL);
      // Bügelriemen: kommt unter dem Sitz hervor, liegt auf dem Sattelblatt, hängt dann senkrecht bis in die Öse des Bügels
      const f = -.02, k0 = aufHaut(f, s * 1.60, .050), oese = new T.Vector3(k0.x + s * .012, k0.y - .150, k0.z), w = [.70, .95, 1.2, 1.42, 1.60].map(h => aufHaut(f, s * h, .047 - .012 * sanft(.95, .70, h))).concat([k0.clone().lerp(oese, .5).add(V(s * .004, 0, 0)), oese]), rie = kurve(w), flach = (a, b) => (t, q) => 1 / Math.hypot(Math.cos(q) / a, Math.sin(q) / b);
      neu(rohrGeo(rie, flach(.0150, .0034), 44, 16), leder); neu(rohrGeo(t => rie(t).add(V(s * .0045, 0, 0)), flach(.0105, .0020), 44, 12), laub);
      const sch = rie(.62), ra = [[-.013, .016], [.013, .016], [.013, -.016], [-.013, -.016], [-.013, .016]]; neu(rohrGeo(t => { const x = t * 3.999, i = Math.floor(x), m = x - i; return sch.clone().add(V(s * .010, misch(ra[i][1], ra[i + 1][1], m), misch(ra[i][0], ra[i + 1][0], m) * 1.5)); }, () => .0028, 48, 8), metall);   // Schnalle
      // Steigbügel: Öse, geschwungene Schenkel, Trittfläche mit Einlage
      const P = (z, y) => oese.clone().add(V(0, y, z)); neu(rohrGeo(kurve([P(-.020, -.006), P(-.018, .010), P(0, .013), P(.018, .010), P(.020, -.006), P(0, -.010), P(-.020, -.006)]), () => .0045, 44, 10), metall);
      for (const e of [1, -1]) neu(rohrGeo(kurve([P(0, -.012), P(e * .024, -.020), P(e * .050, -.052), P(e * .060, -.095), P(e * .057, -.128)]), t => .0062 + .0022 * sanft(.6, 1, t), 40, 14), metall);
      const tr = new T.BoxGeometry(.052, .009, .128, 1, 1, 1); tr.translate(oese.x, oese.y - .132, oese.z); neu(tr, metall); const ei = new T.BoxGeometry(.044, .005, .104); ei.translate(oese.x, oese.y - .1265, oese.z); neu(ei, leder);
    }
    }
    // Gurt
    neu(tuch(8, 96, (u, v) => aufHaut(misch(.045, .135, u), Math.PI + v * (Math.PI - 1.15), .021 + .004 * Math.sin(u * Math.PI))), leder); for (const e of [.045, .135]) neu(rohrGeo(t => aufHaut(e, Math.PI + misch(-1, 1, t) * (Math.PI - 1.15), .021), () => .0042, 110, 8), leder);
    // Brustband mit Stein
    const B = F.band, bp = (t, h, o) => { const q = klemm(t, 0, 1) * 40, i = Math.min(39, Math.floor(q)), k = q - i, a = B[i].map((e, n) => misch(e, B[i + 1][n], k)); return new T.Vector3(a[0] + a[3] * o, a[1] + h, -(a[2] + a[5] * o)); };
    neu(tuch(60, 4, (u, v) => bp(u, v * .024, .012 - Math.abs(v) * .004)), leder);
    for (const s of [1, -1]) neu(rohrGeo(t => bp(t, s * .025, .012), () => .0050, 110, 10), kordel);
    const zier = (p, r, mat) => { const g = new T.SphereGeometry(r, 16, 12); g.scale(1, 1.25, .7); g.translate(p.x, p.y, p.z); neu(g, mat); };
    zier(bp(.5, -.005, .02), .030, stein); neu(rohrGeo(t => bp(.5, 0, .018).add(new T.Vector3(Math.cos(t * 6.29) * .034, Math.sin(t * 6.29) * .042 - .005, 0)), () => .006, 30, 6), metall);
    [.12, .22, .32, .41, .59, .68, .78, .88].forEach(t => zier(bp(t, 0, .014), .011, metall));
    // Besonderheiten
    if (mond) return;
    const hint = (v, h) => aufHaut(-.362, v, sitzO(0, v / .98) + h);
    if (art === 'krone') { [-.7, -.45, -.22, 0, .22, .45, .7].forEach((v, i) => { const h = .13 - Math.abs(v) * .10, a = hint(v, 0), d = new T.Vector3(Math.sin(v) * .5, 1, .22).normalize(); neu(rohrGeo(t => a.clone().addScaledVector(d, t * h), t => .012 * (1 - t) + .002, 8, 8), metall); zier(a.clone().addScaledVector(d, h), i === 3 ? .017 : .011, i % 2 ? stein : metall); }); }
    if (art === 'ranken') { for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = hint(s * (.12 + i * .2), 0), h = .17 - i * .03; neu(blatt(a, new T.Vector3(s * (.25 + i * .28), 1, .45).normalize(), h, h * .24), i % 2 ? laub : zweig); } zier(aufHaut(.13, 0, sitzO(1, 0) + .018), .019, stein); }
    if (art === 'mond') { const a = hint(0, 0), sh = new T.Shape(); sh.absarc(0, 0, .15, Math.PI * 1.03, Math.PI * 1.97, false); sh.absarc(0, .062, .137, Math.PI * 1.88, Math.PI * 1.12, true); const g = new T.ExtrudeGeometry(sh, { depth: .012, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 36 }); g.translate(0, .155, 0); g.rotateX(.25); g.translate(a.x, a.y - .008, a.z); neu(g, metall); zier(a.clone().add(new T.Vector3(0, .098, .03)), .022, stein); }
    if (art === 'drache') { for (let i = 0; i < 5; i++) { const a = aufHaut(-.40 - i * .012, (i - 2) * .27, .02), d = new T.Vector3((i - 2) * .30, 1, 1.0).normalize(); neu(rohrGeo(kurve([a, a.clone().addScaledVector(d, .08), a.clone().addScaledVector(d, .15).add(new T.Vector3(0, .05, 0))]), t => .019 * (1 - t) + .001, 14, 10), metall); } zier(aufHaut(.13, 0, sitzO(1, 0) + .02), .024, stein); }
    // Quasten am Deckenrand
    if (art !== 'drache') for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const u = .06 + i * .147, a = aufHaut(misch(hi, vo, u), s * lang(u), .018); zier(a, .009, metall); neu(rohrGeo(t => a.clone().add(new T.Vector3(0, -.006 - t * .055, 0)), t => .004 + .006 * t, 4, 7), metall); }
  }
  // ---------- Schmuck: Ringe liegen auf der gemessenen Oberfläche des Pferdes ----------
  // Der Kranz liegt über der Mähne: wo Haar ist, zählt dessen Außenseite
  function ueberHaar(listen, r, n, mi, ri, A, B, dicke) { const z = new Float32Array(n); listen.forEach(p => { for (let i = 0; i < p.length; i += 3) { const x = p[i] - mi.x, y = p[i + 1] - mi.y, f = p[i + 2] - mi.z; if (Math.abs(x * ri.x + y * ri.y + f * ri.z) > dicke + .02) continue; const a = x * A.x + y * A.y + f * A.z, b = x * B.x + y * B.y + f * B.z, q = Math.hypot(a, b), k = Math.round((Math.atan2(b, a) / 6.2832 + 1) * n) % n; if (q > r[k] - .02 && q < r[k] + .13) z[k] = Math.max(z[k], q + .008); } }); const h = r.slice(); for (let i = 0; i < n; i++) h[i] = Math.max(r[i], z[i], z[(i + 1) % n] - .008, z[(i + n - 1) % n] - .008); r.set(h); }
  let punkte = null;
  function umfang(mi, ri, weit, dicke, haarP) { // Abstand der Haut rund um eine Achse
    punkte = punkte || koerper().attributes.position.array; const n = 28, r = new Float32Array(n), A = Math.abs(ri.x) < .8 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0); A.addScaledVector(ri, -A.dot(ri)).normalize(); const B = ri.clone().cross(A);
    for (let i = 0; i < punkte.length; i += 3) { const x = punkte[i] - mi.x, y = punkte[i + 1] - mi.y, z = punkte[i + 2] - mi.z, h = x * ri.x + y * ri.y + z * ri.z; if (Math.abs(h) > dicke) continue; const a = x * A.x + y * A.y + z * A.z, b = x * B.x + y * B.y + z * B.z, q = Math.hypot(a, b); if (q > weit) continue; const k = Math.round((Math.atan2(b, a) / 6.2832 + 1) * n) % n; if (q > r[k]) r[k] = q; }
    let m = 0, c = 0; r.forEach(v => { if (v) { m += v; c++; } }); m = c ? m / c : weit * .5; for (let i = 0; i < n; i++) if (!r[i]) r[i] = m; if (haarP) ueberHaar(haarP, r, n, mi, ri, A, B, dicke); const g = r.map((v, i) => (r[(i + n - 1) % n] + v * 2 + r[(i + 1) % n]) / 4);
    return (t, o) => { const u = ((t % 1) + 1) % 1 * n, i = Math.floor(u), f = u - i, q = misch(g[i % n], g[(i + 1) % n], f) + o, a = u / n * 6.2832; return mi.clone().addScaledVector(A, Math.cos(a) * q).addScaledVector(B, Math.sin(a) * q); };
  }
  // Zaumzeug: Genickstück mit Kehlriemen, Stirnriemen, Backenstücke, Nasenriemen und Gebiss, alles auf der gemessenen Haut
  const GEBISS = (() => { const p = amKopf(.079, .408, .070); return [p.x, p.y, p.z]; })();
  function zaum(d, neu) {
    const Dv = new T.Vector3(0, KP.D[0], -KP.D[1]).normalize(), Pv = new T.Vector3(0, KP.P[0], -KP.P[1]).normalize(), le = fein(new T.MeshStandardMaterial({ color: '#4a2a18', roughness: .5, side: T.DoubleSide }), 'leder'), me = fein(new T.MeshStandardMaterial({ color: '#dfe4ec', metalness: 1, roughness: .24, side: T.DoubleSide }), 'metall'), st = new T.MeshPhysicalMaterial({ color: F0(farbe('sfarbe', d.sfarbe)).lerp(F0('#9fc4ff'), .45), roughness: .08, clearcoat: 1, emissive: farbe('sfarbe', d.sfarbe), emissiveIntensity: .5 });
    const ring = (l, p, r, weit) => umfang(amKopf(0, l, p), r, weit, .014), band = (U, r, von, bis, br, n) => { neu(tuch(n, 6, (u, v) => { const t = misch(von, bis, u); return U(t, .0075 - .0030 * v * v).addScaledVector(r, v * br); }), le); for (const s of [1, -1]) neu(rohrGeo(t => U(misch(von, bis, t), .0062).addScaledVector(r, s * br), () => .0021, n, 7), le); };
    const kugel = (p, r, m) => { const g = new T.SphereGeometry(r, 14, 10); g.translate(p.x, p.y, p.z); neu(g, m); }, schnalle = p => { const g = new T.TorusGeometry(.0105, .0022, 8, 20); g.scale(.8, 1.15, 1); g.rotateY(p.x > 0 ? 1.35 : -1.35); g.translate(p.x + Math.sign(p.x) * .004, p.y, p.z); neu(g, me); };
    const nn = Dv.clone().multiplyScalar(.97).addScaledVector(Pv, .243).normalize(), nase = ring(.335, .075, nn, .19); band(nase, nn, 0, 1, .0115, 72); const stirn = ring(.095, .06, Dv, .19); band(stirn, Dv, .5, 1, .0085, 48); for (let i = 0; i < 9; i++) kugel(stirn(misch(.60, .90, i / 8), .011), i === 4 ? .0085 : .0058, i % 2 ? me : st);
    const rg = Dv.clone().multiplyScalar(.72).addScaledVector(Pv, -.69).normalize(), genick = ring(.085, .125, rg, .27); band(genick, rg, 0, 1, .0085, 84);
    // Backenstücke laufen vom Genick zum Gebiss
    const LS = [.095, .15, .21, .275, .335, .392].map(l => ring(l, .060, Dv, .19)); for (const s of [0, .5]) { const w0 = s ? .5 - .045 : .045, F_ = (u, a, o) => { const x = klemm(u, 0, 1) * 5, i = Math.min(4, Math.floor(x)); return LS[i](a, o).lerp(LS[i + 1](a, o), x - i); }; neu(tuch(40, 5, (u, v) => F_(u, w0 + v * misch(.013, .019, u), .0085 - .002 * v * v)), le); for (const e of [1, -1]) neu(rohrGeo(t => F_(t, w0 + e * misch(.013, .019, t), .0075), () => .0019, 40, 7), le); schnalle(F_(.30, w0, .012)); schnalle(F_(.86, w0, .012));
      const g = GEBISS, sg = s ? -1 : 1, tr = new T.TorusGeometry(.027, .0036, 10, 34); tr.rotateY(Math.PI / 2 - sg * .25); tr.translate(sg * (g[0] + .004), g[1], g[2]); neu(tr, me); }
    neu(rohrGeo(t => new T.Vector3(misch(-1, 1, t) * (GEBISS[0] + .002), GEBISS[1], GEBISS[2]), () => .0050, 16, 9), me);
  }
  function schmuck(d, neu, haarP) { // neu(knochen, geo, stoff)
    const F_ = F0(farbe('haar', d.schfarbe)), S = (f, me, ra, gl) => new T.MeshStandardMaterial({ color: f, metalness: me || 0, roughness: ra === undefined ? .6 : ra, side: T.DoubleSide, emissive: gl ? f : '#000', emissiveIntensity: gl || 0 }), gold = S('#dba945', 1, .25), tuchM = S(F_, 0, .7), hellM = S(F_.clone().lerp(F0('#ffffff'), .55), 0, .7), mitteM = fein(S('#e2a628', 0, .8, .05), 'pollen'), bM = fein(S(F_.clone().lerp(F0('#ffffff'), .12), 0, .75), 'bluete'), bH = fein(S(F_.clone().lerp(F0('#ffffff'), .82), 0, .75), 'bluete'), blattM = fein(S('#3f6d26', 0, .7), 'ader'), perle = S('#f3ece2', .1, .18), stein = S(F_.clone().lerp(F0('#ffffff'), .15), .1, .08, .55), silber = S('#dce9f6', 1, .2);
    const kugel = (p, r, m, k) => { const g = new T.SphereGeometry(r, 12, 9); g.translate(p.x, p.y, p.z); neu(k, g, m); };
    const bluete = (p, aus, r, m, k) => { const Q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), aus.clone().normalize()), n = m === hellM ? 6 : 5, st = m === hellM ? bH : m === tuchM ? bM : m, dre = rnd() * 6;
      for (let e = 0; e < 2; e++) for (let i = 0; i < n; i++) { const w_ = (i + e * .5) / n * 6.2832 + dre, l = r * (e ? .78 : 1.16) * (.92 + .16 * rnd()), b = l * (n > 5 ? .36 : .46), auf = e ? .62 : .26; const g = tuch(8, 6, (u, v) => { const br = b * Math.pow(Math.sin(Math.min(1, u * .88 + .10) * Math.PI), .62), x = v * br, y = r * .10 + u * l * (1 - .10 * v * v * u); return new T.Vector3(x, y * (1 - .12 * auf), r * (.06 + e * .06) + auf * l * Math.sin(u * 1.5) * .62 - l * .20 * u * u * u + b * .42 * v * v * u); }); g.rotateZ(w_); g.applyQuaternion(Q); g.translate(p.x, p.y, p.z); neu(k, g, st); }
      const c = new T.SphereGeometry(r * .24, 14, 10); c.scale(1, 1, .7); c.applyQuaternion(Q); const o = p.clone().addScaledVector(aus.clone().normalize(), r * .20); c.translate(o.x, o.y, o.z); neu(k, c, mitteM); };
    const laub = (p, aus, d, l, k) => { const g = blatt(p, d.clone().addScaledVector(aus, .28).normalize(), l, l * .27); neu(k, g, blattM); };
    const kranz = (u, k, n, r, o, von, bis) => { const mi = u(0, 0).add(u(.5, 0)).multiplyScalar(.5), zu = bis === undefined; neu(k, rohrGeo(t => u(misch(von || 0, zu ? 1 : bis, t), o * .4), () => r * .13, 90, 7), blattM);
      for (let i = 0; i < n; i++) { const t = misch(von || 0, zu ? 1 - 1 / n : bis, i / (n - 1)), p = u(t, o), a = p.clone().sub(mi).normalize(), d = u(t + .01, o).sub(u(t - .01, o)).normalize(), q = a.clone().cross(d); for (const e of [1, -1]) laub(u(t + .4 / n, o * .5), a, q.clone().multiplyScalar(e).addScaledVector(d, .5 * (i % 2 ? 1 : -1)).normalize(), r * (1.5 + .4 * rnd()), k); bluete(p.addScaledVector(q, r * .28 * (i % 2 ? 1 : -1)), a, r * (.85 + .3 * rnd()), i % 2 ? tuchM : hellM, k); } };
    const reif = (u, k, o, r, m, von = 0, bis = 1) => neu(k, rohrGeo(t => u(misch(von, bis, t), o), () => r, 56, 7), m);
    const D = new T.Vector3(0, KP.D[0], -KP.D[1]).normalize(), P_ = new T.Vector3(0, KP.P[0], -KP.P[1]).normalize();
    // Kopf: Bogen über die Stirn von Ohr zu Ohr
    const bo = (a, h, o) => amKopf(Math.sin(a) * (.083 + h), .062 + o, -.012 - Math.cos(a) * (.072 + h));
    if (d.kopfputz === 'blumen') for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 3.5, p = bo(a, .012, .012 * Math.sin(i * 2)), q = bo(a, .05, 0).sub(bo(a, 0, 0)).normalize(); bluete(p, q, .031 + .008 * rnd(), i % 2 ? tuchM : hellM, 'kopf'); if (i % 3 === 1) { const g = new T.SphereGeometry(.032, 8, 6); g.scale(.4, 1.3, .3); g.rotateZ(i); const e = bo(a, .012, -.030); g.translate(e.x, e.y, e.z); neu('kopf', g, blattM); } }
    // Grubenlampe: Lederband mit Messinglampe auf der Stirn
    if (d.kopfputz === 'muscheln') { const rosa = ['#ffd2c4', '#fff0dc', '#f3a996'].map(f => S(f, .05, .28, .06)), perl = S('#fff6ee', .2, .15, .1); neu('kopf', rohrGeo(t => bo((t - .5) * 3.5, .006, .006), () => .0055, 40, 6), gold);
      for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 3.0, p = bo(a, .012, .004), q = bo(a, .05, -.012).sub(bo(a, 0, 0)).normalize(), s = (i % 2 ? .034 : .047) * (1 - Math.abs(i - 5) * .035), quer = bo(a + .1, 0, 0).sub(bo(a - .1, 0, 0)).normalize(), vor = new T.Vector3().crossVectors(quer, q).normalize(); neu('kopf', tuch(26, 5, (u, v) => { const w_ = (u - .5) * 2.4, k = (v + 1) / 2, ri = Math.cos(u * Math.PI * 16), R = k * s * (1 + .05 * ri * k); return p.clone().addScaledVector(quer, Math.sin(w_) * R).addScaledVector(q, Math.cos(w_) * R).addScaledVector(vor, (Math.sin(k * 2.4) * .28 + ri * .045 * k) * s); }), rosa[i % 3]); if (i % 2) kugel(p.clone().addScaledVector(q, .004), .0085, perl, 'kopf'); } }
    if (d.kopfputz === 'lampe') { const le = S('#4a2c18', .6, 0, 0), tief = d.horn === 'spirale' || d.horn === 'kristall' ? .082 : .012, vo = bo(0, .012, tief), n = vo.clone().sub(bo(0, -.05, tief)).normalize(), Q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), leg = (g, h, m) => { g.applyQuaternion(Q); const p = vo.clone().addScaledVector(n, h); g.translate(p.x, p.y, p.z); neu('kopf', g, m); }; for (const o of [-.004, .012, .028]) neu('kopf', rohrGeo(t => bo((t - .5) * 3.5, .006, o), () => .0085, 40, 6), le); leg(new T.CylinderGeometry(.040, .044, .014, 28), .006, gold); leg(new T.CylinderGeometry(.046, .032, .034, 28, 1, true), .030, gold); leg(new T.TorusGeometry(.046, .005, 8, 28).rotateX(Math.PI / 2), .047, gold); leg(new T.SphereGeometry(.034, 20, 12, 0, 6.2832, 0, 1.5708).scale(1, .45, 1), .036, S('#fff0cc', .15, 0, 2.6)); }
    if (d.kopfputz === 'diadem' || d.kopfputz === 'nordlicht') { const nl = d.kopfputz === 'nordlicht', me = nl ? silber : gold, st = nl ? ['#49ff9e', '#b04cff', '#4fd8ff'].map(f => S(f, .1, .08, 1.5)) : [stein, perle, stein]; for (const o of [0, .016]) neu('kopf', rohrGeo(t => bo((t - .5) * 3.5, .008, o), () => .0045, 40, 6), me); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.5, hoch = (nl ? .145 : .105) * (1 - Math.abs(i - 4) / 6.5), p = bo(a, .010, .008), q = bo(a, .05, -.018).sub(bo(a, 0, 0)).normalize(); neu('kopf', rohrGeo(t => p.clone().addScaledVector(q, t * hoch), t => .008 * (1 - t) + .0018, 6, 7), me); kugel(p.clone().addScaledVector(q, hoch), i === 4 ? .019 : .012, st[i % 3], 'kopf'); } }
    if (d.kopfputz === 'federn') { const a = amKopf(0, .005, -.085), auf = P_.clone().multiplyScalar(-1).addScaledVector(D, -.55).normalize(); neu('kopf', rohrGeo(t => a.clone().addScaledVector(auf, t * .06 - .02), t => .020 - .006 * t, 6, 12), gold); for (let i = 0; i < 7; i++) { const w_ = (i - 3) * .20, L = .46 - Math.abs(i - 3) * .045, dir = auf.clone().add(new T.Vector3(Math.sin(w_) * 1.1, 0, 0)).normalize(); neu('kopf', tuch(16, 6, (u, v) => a.clone().addScaledVector(dir, .03 + u * L).add(new T.Vector3(Math.sin(w_) * u * u * .10 + v * .038 * Math.pow(Math.sin(Math.min(1, u * .9 + .08) * Math.PI), .6) * (1 + .15 * Math.sin(u * 60)), -.10 * u * u * u, .13 * u * u + Math.abs(v) * .014))), i % 2 ? tuchM : hellM); } }
    const schleife = (p, k, g_, dreh) => { const Q = new T.Quaternion().setFromEuler(new T.Euler(...dreh)), w_ = (x, y, z) => new T.Vector3(x, y, z).multiplyScalar(g_).applyQuaternion(Q).add(p); for (const s of [1, -1]) { neu(k, tuch(18, 5, (u, v) => { const a = u * 6.2832; return w_(s * (.5 - .5 * Math.cos(a)), .34 * Math.sin(a) * (.5 - .5 * Math.cos(a)) + .0, v * .26 * (.45 + .55 * (.5 - .5 * Math.cos(a)))); }), tuchM); neu(k, tuch(10, 4, (u, v) => w_(s * (.12 + u * .42), -.1 - u * .95, .06 * Math.sin(u * 7) + v * (.10 + u * .10))), hellM); } const g = new T.SphereGeometry(.16 * g_, 12, 9); g.translate(p.x, p.y, p.z); neu(k, g, stein); };
    if (d.kopfputz === 'schleife') schleife(bo(1.15, .035, .0), 'kopf', .16, [.2, 1.2, .3]);
    // Geschliffene Kristalle in Gold: Rhombus mit acht Flächen
    const kFarbe = ['#5a22c8', '#0fa3a8', '#a04fd8', '#2b2fb8'].map(f => new T.MeshPhysicalMaterial({ color: f, roughness: .05, metalness: .1, clearcoat: 1, clearcoatRoughness: .04, flatShading: true, emissive: f, emissiveIntensity: .30 })), altgold = S('#c99a4e', 1, .3);
    const kristall = (p, aus, hoch, b, h, m, k) => { const z = aus.clone().normalize(), y = hoch.clone().addScaledVector(z, -hoch.dot(z)).normalize(), M = new T.Matrix4().makeBasis(y.clone().cross(z), y, z); const form = (s, dick, t) => { const v = [], ring = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .74 : 1; ring.push([Math.sin(a) * b * r * s, Math.cos(a) * h * r * s]); } for (let i = 0; i < 8; i++) { const a = ring[i], c = ring[(i + 1) % 8]; v.push(a[0], a[1], 0, a[0] * t, a[1] * t, dick, c[0], c[1], 0, c[0], c[1], 0, a[0] * t, a[1] * t, dick, c[0] * t, c[1] * t, dick, a[0] * t, a[1] * t, dick, 0, 0, dick * 1.12, c[0] * t, c[1] * t, dick); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); g.applyMatrix4(M); g.translate(p.x, p.y, p.z); return g; }; neu(k, form(1.24, b * .30, .90), altgold); neu(k, form(1, b * .72, .52), m); };
    if (d.kopfputz === 'kristall') for (const [l, h, b, e, q] of [[.085, .024, .025, .042, 0], [.200, .010, .020, .033, 2]]) { const p = amKopf(0, l, -.084 - h), hoch = amKopf(0, l - .03, 0).sub(amKopf(0, l + .03, 0)), aus = P_.clone().multiplyScalar(-1); kristall(p, aus, hoch, b, e, kFarbe[q], 'kopf'); }
    // Kristallband auf der Brust, liegt über dem Brustriemen des Sattels
    if (d.kette === 'kristall') { const B = F.band, bp = (t, h, o) => { const q = klemm(t, 0, 1) * 40, i = Math.min(39, Math.floor(q)), k = q - i, a = B[i].map((e, n) => misch(e, B[i + 1][n], k)); return new T.Vector3(a[0] + a[3] * o, a[1] + h, -(a[2] + a[5] * o)); }, hoehe = t => .036 + .012 * Math.exp(-Math.pow((t - .5) / .10, 2)), KN_ = 'brust', hoch = new T.Vector3(0, 1, 0);
      neu(KN_, tuch(90, 4, (t, v) => bp(t, v * hoehe(t), .024 - Math.abs(v) * .004)), S('#6b4a26', .6, .40)); for (const v of [-1, 1]) neu(KN_, rohrGeo(t => bp(t, v * hoehe(t), .022), () => .0062, 120, 8), altgold);
      for (let i = 1; i < 24; i++) { const t = i / 24; if (Math.abs(t - .5) < .055) continue; const p = bp(t, 0, .022), aus = bp(t, 0, .1).sub(p), q = bp(t + .01, 0, .02).sub(bp(t - .01, 0, .02)), eck = i % 3 === 0; kristall(p, aus, eck ? q : hoch, eck ? .019 : .0145, eck ? .032 : .0145, kFarbe[eck ? 1 : i % 2 ? 0 : 2], KN_); }
      const p = bp(.5, -.022, .030); kristall(p, bp(.5, 0, .1).sub(bp(.5, 0, 0)), hoch, .046, .078, kFarbe[0], KN_); }
    // Hals
    const hv = new T.Vector3(0, .66, -.75).normalize(); const hr = d.kette !== 'ohne' && d.kette !== 'kristall' ? umfang(new T.Vector3(0, 1.37, -.46), hv, .42, .010, d.kette === 'blumen' ? haarP : null) : null;
    if (hr) { let unten = 0, y = 9; for (let i = 0; i < 40; i++) { const p = hr(i / 40, 0); if (p.y < y) { y = p.y; unten = i / 40; } } const u = (t, o) => { const p = hr(unten + t, o), h = Math.pow(Math.cos(t * 6.2832) * .5 + .5, 3); p.y -= h * .075; p.z -= h * .020; return p; };
      if (d.kette === 'blumen') kranz(u, 'hals1', 30, .043, .016);
      if (d.kette === 'perlen') for (const [o, n, r] of [[0, 46, .0135], [.055, 50, .011]]) for (let i = 0; i < n; i++) { const t = i / n, p = u(t, .010); p.y -= o * Math.pow(Math.cos(t * 6.2832) * .5 + .5, 1.4); p.z -= o * .05; kugel(p, r, i % 6 ? perle : stein, 'hals1'); }
      if (d.kette === 'medaillon') { reif(u, 'hals1', .010, .010, tuchM); reif(u, 'hals1', .019, .004, gold); const p = u(0, .012).add(new T.Vector3(0, -.055, -.006)), g = new T.CylinderGeometry(.056, .056, .014, 32); g.rotateX(Math.PI / 2 - .08); g.translate(p.x, p.y, p.z); neu('hals1', g, gold); kugel(p.clone().add(new T.Vector3(0, .003, -.012)), .030, stein, 'hals1'); for (let i = 0; i < 10; i++) { const a = i * .6283; kugel(p.clone().add(new T.Vector3(Math.cos(a) * .046, Math.sin(a) * .044, -.010 + Math.sin(a) * .016)), .0065, perle, 'hals1'); } }
      if (d.kette === 'tuch') { reif(u, 'hals1', .014, .013, tuchM); const a = (q, v) => { const w_ = (v + 1) / 2, p = u((q - .5) * .34 * (1 - .92 * w_), .020 + .034 * Math.sin(w_ * 2.6) + .006 * Math.sin(q * 26) * (1 - w_)); p.y -= w_ * .25; p.z -= .02 * w_; return p; }; neu('hals1', tuch(26, 14, a), tuchM); for (let i = 0; i < 9; i++) { const p = a(i < 5 ? .14 + i * .18 : .2 + (i - 5) * .2, i < 5 ? -.5 : .08); p.z -= .003; kugel(p, .012, hellM, 'hals1'); } }
      if (d.kette === 'glocken') { reif(u, 'hals1', .012, .014, tuchM); for (let i = 0; i < 9; i++) { const p = u((i / 8 - .5) * .5, .026).add(new T.Vector3(0, -.03, -.004)); kugel(p, .024, gold, 'hals1'); const g = new T.TorusGeometry(.024, .003, 5, 18); g.rotateX(1.57); g.translate(p.x, p.y, p.z); neu('hals1', g, silber); } } }
    // Beine: über dem Fesselkopf
    if (d.beine !== 'ohne') for (const s of [1, -1]) for (const v of ['v', 'h']) { const a = BEIN[v][2], b = BEIN[v][3], k = v + '3' + (s > 0 ? 'R' : 'L'), pu = q => new T.Vector3(s * misch(a[0], b[0], q), misch(a[1], b[1], q), -misch(a[2], b[2], q)), ri = pu(0).sub(pu(1)).normalize();
      if (d.beine === 'bandagen') { const l = []; for (let i = 0; i <= 8; i++) l.push(umfang(pu(.24 + i * .075), ri, .085, .016)); neu(k, tuch(40, 32, (t, e) => { const x = klemm(t, 0, 1) * 8, i = Math.min(7, Math.floor(x)), q = (e + 1) / 2, o = .007 + .0035 * Math.abs(Math.sin((t * 7 + q) * Math.PI)); return l[i](q, o).lerp(l[i + 1](q, o), x - i); }), tuchM); for (const i of [0, 8]) reif(l[i], k, .011, .0045, hellM); }
      if (d.beine === 'ringe') for (const q of [.55, .62, .80]) { const u = umfang(pu(q), ri, .085, .016); reif(u, k, .006, .0075, gold); if (q === .62) for (let i = 0; i < 6; i++) kugel(u(i / 6, .014), .008, stein, k); }
      if (d.beine === 'blumen') kranz(umfang(pu(.80), ri, .085, .016), k, 9, .027, .012);
      if (d.beine === 'kristalle') { const u = umfang(pu(.78), ri, .085, .016), m = umfang(pu(.78), ri, .085, .016); reif(u, k, .006, .006, silber); for (let i = 0; i < 9; i++) { const p = u(i / 9, .009), au = p.clone().sub(pu(.78)).normalize().addScaledVector(ri, .9).normalize(), h = i % 2 ? .05 : .075; neu(k, rohrGeo(t => p.clone().addScaledVector(au, t * h), t => .009 * (t < .2 ? .6 + 2 * t : 1.25 * (1 - t)) + .0008, 8, 5), stein); } } }
  }
  function blatt(a, d, l, b) { const q = new T.Vector3(1, 0, 0).cross(d).normalize(), s = d.clone().cross(q).normalize(); return tuch(20, 12, (u, v) => a.clone().addScaledVector(d, u * l).addScaledVector(s, v * b * Math.pow(Math.sin(Math.min(1, u * .94 + .05) * Math.PI), .8)).addScaledVector(q, -Math.abs(v) * b * .4 + u * u * l * .18)); }

  // ---------- Flügel ----------
  let federBild = null;
  function federGeo(n = 9, m = 6) { return tuch(n, m, (u, v) => new T.Vector3(v * .5 * (v > 0 ? .85 : 1.1) * (.5 + .5 * sanft(0, .22, u)), (1 - v * v) * .05 - .10 * u * u, u)); }
  function federStoff(U, licht) {
    if (!federBild) { federBild = new T.TextureLoader(LADER).load('bilder/feder.webp'); federBild.anisotropy = 8; }
    const m = new T.MeshStandardMaterial(licht ? { transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .4 } : { roughness: .88, side: T.DoubleSide, alphaToCoverage: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.uniforms.uFeder = { value: federBild }; s.vertexShader = 'attribute vec3 aF;varying vec2 vU;varying vec3 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;vF=aF;');
      s.fragmentShader = 'varying vec2 vU;varying vec3 vF;uniform vec3 uFl1,uFl2,uFell;uniform float uT;uniform sampler2D uFeder;\n' + RAUSCH + s.fragmentShader.replace('#include <color_fragment>', `
        float q=abs(vU.y-.5),ki=smoothstep(.055,.02,q*(1.+vU.x));vec4 fe=texture2D(uFeder,vec2(vU.y,mix(.33,1.,vU.x)));float fa=clamp((fe.a-.5)/max(fwidth(fe.a),.12)+.5,0.,1.);float kl=1.-smoothstep(.12,.28,vF.x),fr=vn(vec3((vU.y-.5)*44.+sign(vU.y-.5)*vU.x*16.,vU.x*2.5,vF.y*30.));if(kl>.01)fa=mix(fa,min(fa,smoothstep(1.02,.92,length(vec2((vU.y-.5)*2.,max(0.,(vU.x-.38)/.62)))+.30*fr*smoothstep(.2,.6,vU.x))),kl);${licht ? 'if(fa<.08)discard;' : 'if(fa<.45)discard;'}float ba=(.46+.62*fe.r*fe.r)*mix(1.,.74,smoothstep(.20,.46,q))*(1.+.35*ki)*clamp(1.+1.3*(fe.r-.86),.80,1.15)*mix(1.,.72+.56*fr,.35+.65*kl);
        float sp=smoothstep(.45,.98,vU.x+(vF.x-.5)*.9);vec3 C=mix(uFl1,uFl2,sp)*ba*(.82+.36*vF.y);C*=mix(.62,1.,smoothstep(.12,.72,vU.x));C=mix(C,uFell*ba,vF.z);diffuseColor.rgb=C;${licht ? 'diffuseColor.a=fa*clamp(.10+.42*smoothstep(.25,.49,q)+.70*ki*(1.-.6*vU.x)+.10*fe.r,0.,.9)*mix(1.,.55,smoothstep(.55,1.,vU.x));' : 'diffuseColor.a=fa;'}`)
        .replace('#include <emissivemap_fragment>', licht ? 'vec3 lc=mix(uFl1,uFl2,smoothstep(.2,1.,vU.x));float fl=.65+.35*sin(uT*1.7+vF.y*9.-vU.x*5.);lc=mix(lc,lc/max(.08,max(lc.r,max(lc.g,lc.b))),.75);float fu=pow(max(0.,sin(vU.x*34.+vF.y*50.-uT*2.2)*sin(vF.y*90.+vU.y*20.)),14.);totalEmissiveRadiance+=lc*(.55+ki*1.5+.95*smoothstep(.30,.5,q)+.3*sp+2.*fu)*fl;diffuseColor.rgb*=.1;' : 'float rd=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=diffuseColor.rgb*(.10+rd*.10);');
    };
    return m;
  }
  // Ort neben dem Körper: f = nach vorn, w = Winkel von oben (Grad), ab = Abstand von der Haut (über dem Sattel mehr)
  const daneben = (f, w, ab, eng, sg) => { const r = haut(klemm(f, -.56, .6), w * Math.PI / 180 * sg) + ab + eng * sanft(.62, .20, f) * sanft(-.62, -.40, f), a = w * Math.PI / 180; return new T.Vector3(sg * Math.sin(a) * r, 1.18 + Math.cos(a) * r, -f); };
  // Drachenhaut einmal malen: verzweigte Adern von beiden Fingern her, feine Spannfalten. RG = Relief, B = Ader, A = Wolken
  let hautBild = null;
  function hautMalen() {
    if (hautBild) return hautBild; const W = 512, H = 1024, mal = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.lineCap = 'round'; return x; }, a = mal(), h = mal(); let z = 77; const zu = () => (z = z * 16807 % 2147483647) / 2147483647;
    a.fillStyle = '#000'; a.fillRect(0, 0, W, H); h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const y = zu() * H, x = zu() * W, l = 60 + zu() * 240, w = (zu() - .5) * .5, hell = zu() < .5; h.strokeStyle = hell ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.11)'; h.lineWidth = 2 + zu() * 7; h.beginPath(); h.moveTo(x, y); h.quadraticCurveTo(x + Math.sin(w) * l * .5 + 14 * (zu() - .5), y + l * .5, x + Math.sin(w) * l, y + l); h.stroke(); }
    const ader = (x, y, w, b, n) => { let d = w; for (let i = 0; i < n && b > .45; i++) { const l = 7 + zu() * 5; d += (zu() - .5) * .19 + (w - d) * .05; const u = x + Math.cos(d) * l, v = y + Math.sin(d) * l; for (const [c, f, br] of [[a, 'rgba(255,255,255,' + Math.min(.95, .30 + b * .16) + ')', b], [h, 'rgba(255,255,255,.20)', b * 2.2], [h, 'rgba(255,255,255,.55)', b]]) { c.strokeStyle = f; c.lineWidth = br; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); } x = u; y = v; b *= .972; if (zu() < .17 && b > .8) { const s = zu() < .5 ? 1 : -1; ader(x, y, d + s * (.45 + zu() * .5), b * .62, n - i >> 1); d -= s * .10; } } };
    for (const s of [0, 1]) for (let i = 0; i < 9; i++) { const y = 60 + (i + zu() * .6) * 98, w = .62 + zu() * .35; ader(s ? W : 0, y, s ? Math.PI - w : w, 3.0 + zu() * 1.6, 46); }
    const A = a.getImageData(0, 0, W, H).data, B = h.getImageData(0, 0, W, H).data, o = new Uint8Array(W * H * 4), G = (x, y) => B[(klemm(y, 0, H - 1) * W + (x + W) % W) * 4];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; o[i] = klemm(128 - (G(x + 1, y) - G(x - 1, y)) * 1.5, 0, 255); o[i + 1] = klemm(128 - (G(x, y + 1) - G(x, y - 1)) * 1.5, 0, 255); o[i + 2] = A[i]; o[i + 3] = 128 + 60 * Math.sin(x * .031 + 2 * Math.sin(y * .013)) * Math.sin(y * .021 + 1.7 * Math.sin(x * .024)); }
    const b = hautBild = new T.DataTexture(o, W, H); b.wrapS = T.MirroredRepeatWrapping; b.wrapT = T.ClampToEdgeWrapping; b.magFilter = T.LinearFilter; b.minFilter = T.LinearMipmapLinearFilter; b.generateMipmaps = true; b.anisotropy = 4; b.needsUpdate = true; return b;
  }
  class Fluegel {
    constructor(art, U, eltern, eng) {
      this.art = art; this.g = new T.Group(); eltern.add(this.g); this.weg = []; const dr = art === 'drache';
      // Schläuche: Arm und Finger als weiche Rohre, die jeder Bewegung folgen
      this.ro = []; let nv = 0; const ix = [], tl = [], tw = []; const schl = (n, m) => { const r = { n: n, m: m, a: nv }; for (let k = 0; k <= n; k++) for (let j = 0; j <= m; j++) { tl.push(k / n); tw.push(j / m); if (k < n && j < m) { const a = nv + k * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } nv += (n + 1) * (m + 1); this.ro.push(r); };
      for (let s = 0; s < 2; s++) { schl(18, 12); if (dr) { for (let k = 0; k < 6; k++) schl(12, 7); schl(6, 7); } }
      const ag = this.ag = new T.BufferGeometry(); ag.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); ag.setAttribute('normal', new T.BufferAttribute(new Float32Array(nv * 3), 3)); ag.setAttribute('aT', new T.Float32BufferAttribute(tl.map((t, i) => { const e = this.ro.findIndex((r, q) => i >= r.a && (q === this.ro.length - 1 || i < this.ro[q + 1].a)); const q = e % (this.ro.length / 2); return q === 7 ? 3 + t : q ? 1 + t : t; }), 1)); ag.setAttribute('aW', new T.Float32BufferAttribute(tw, 1)); ag.setIndex(ix);
      const am = new T.MeshStandardMaterial({ roughness: dr ? .42 : .7 }); am.customProgramCacheKey = () => 'arm-' + art;
      am.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute float aT,aW;varying float vT,vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;vW=aW;'); s.fragmentShader = 'varying float vT,vW;uniform vec3 uFell,uFl1,uFl2;\n' + s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb=${dr ? 'vT>2.5?mix(vec3(.10,.08,.07),vec3(.34,.29,.23),vT-3.):vT<1.?mix(uFell,uFl1*.42,smoothstep(.10,.42,vT)):mix(uFl1*.42,uFl2*.30,smoothstep(1.2,2.,vT))' : 'mix(uFell,uFl1,smoothstep(.05,.25,vT))'};${dr ? 'if(vT<2.5){vec2 q=vT<1.?vec2(vW*12.,vT*46.):vec2(vW*6.,vT*52.);float re=floor(q.y);vec2 f=vec2(fract(q.x+.5*mod(re,2.))-.5,fract(q.y));float sc=smoothstep(.62,.38,length(vec2(f.x,f.y*.62)));diffuseColor.rgb*=mix(1.,.45+.80*sc,smoothstep(.06,.3,vT)*(1.-smoothstep(.02,.06,fwidth(q.y)*.12)));}' : ''}`).replace('#include <emissivemap_fragment>', art === 'licht' ? 'totalEmissiveRadiance+=uFl1/max(.08,max(uFl1.r,max(uFl1.g,uFl1.b)))*1.1*smoothstep(.08,.35,vT);' : ''); };
      const a = new T.Mesh(ag, am); a.castShadow = a.receiveShadow = true; a.frustumCulled = false; this.g.add(a); this.weg.push(ag, am);
      if (dr) {
        this.NU = 8; this.NV = 12; this.fel = 5; const pl = (this.NU + 1) * (this.NV + 1), p = new Float32Array(2 * this.fel * pl * 3), uv = [], ix = [];
        for (let k = 0; k < 2 * this.fel; k++) for (let i = 0; i <= this.NU; i++) for (let j = 0; j <= this.NV; j++) { uv.push(i / this.NU + k, j / this.NV); if (i < this.NU && j < this.NV) { const a = k * pl + i * (this.NV + 1) + j, b = a + this.NV + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
        const m = new T.MeshStandardMaterial({ roughness: .52, side: T.DoubleSide, normalMap: hautMalen() });
        // Flughaut: feine Adern laufen von den Fingern in die Fläche, zwischen den Fingern scheint Licht durch
        m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;'); s.fragmentShader = 'varying vec2 vU;uniform vec3 uFl1,uFl2;float gD;\n' + RAUSCH + s.fragmentShader.replace('#include <color_fragment>', `
          float x=fract(vU.x),fi=min(x,1.-x),rq=fi*vU.y;vec4 ht=texture2D(normalMap,vNormalMapUv);float ve=ht.b*smoothstep(.0,.05,vU.y);
          gD=smoothstep(.0,.13,rq)*(1.-.75*ve);vec3 C=mix(uFl1*.80,uFl2*.92,smoothstep(.10,.95,vU.y+(ht.a-.5)*.35));C*=mix(.34,1.,smoothstep(.0,.075,fi*(.35+vU.y)))*(.86+.30*(ht.a-.25));C=mix(C,C*(.35+.45*C)*vec3(1.,.80,.80),ve*.75);C*=mix(1.,.55,smoothstep(.965,.995,vU.y));diffuseColor.rgb=C;`)
          .replace('#include <normal_fragment_maps>', 'vec3 mN=vec3(texture2D(normalMap,vNormalMapUv).xy*2.-1.,1.);mN.xy*=1.5;normal=normalize(tbn*mN);')
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.02+.18*gD*gD);'); };
        this.haut = new T.Mesh(g, m); this.haut.castShadow = true; this.haut.frustumCulled = false; this.g.add(this.haut); this.weg.push(g, m);
      } else {
        // [Glied 0..2, Lage am Glied, Winkel offen, Länge, Breite, Lage übereinander, Spitzenfarbe, angelegt: Ansatz f, Ansatz Winkel, Spitze f, Spitze Winkel, Breite, Lage, Fellanteil]
        const L = this.L = []; let reihe = 0; const r = (n, f) => { const e0 = L.length, v = reihe++ % 2; for (let i = 0; i < n; i++) f(i / (n - 1), i); if (reihe < 4) return; const z = L.slice(e0).map(e => e.slice(7)); for (let i = 0; i < n; i++) { const j = Math.min(n - 1, (i - v + 2 >> 1) * 2 - 2 + v + 0), q = z[Math.max(0, j)], e = L[e0 + i]; for (let k = 0; k < 7; k++) e[7 + k] = q[k]; e[11] *= 1.75; e[12] -= i !== j ? .004 : 0; } }, rund = w => .13 * Math.pow(klemm((w - 72) / 34, -1, 1), 2);
        r(10, t => L.push([2, .12 + t * .88, misch(74, 6, Math.pow(t, 1.15)), 1.02 + .26 * Math.sin((.2 + t * .62) * Math.PI), .155, -.012 + t * .010, .62, .06 - .05 * t, 100 - 12 * t, misch(-.56, -.90, t), misch(113, 98, t), .135, .004 + t * .010, 0]));
        r(14, t => L.push([1, .02 + t * 1.0, misch(94, 76, t), .80 + .16 * t, .18, -.006 + t * .006, .45, .10, misch(56, 98, t), misch(-.36, -.66, t), misch(73, 111, t), .135, .020 + t * .006, 0]));
        r(6, t => L.push([0, .22 + t * .78, 94, .60 + .18 * t, .19, .0, .35, .12, misch(47, 55, t), misch(-.26, -.38, t), misch(58, 69, t), .13, .016, 0]));
        r(9, t => L.push([2, t, misch(76, 8, Math.pow(t, 1.1)), .52, .13, .022 + t * .006, .40, .18, misch(92, 102, t), misch(-.26, -.36, t), misch(100, 109, t), .075, .030, 0]));
        r(14, t => L.push([1, t, misch(92, 76, t), .46, .14, .024 + t * .004, .30, .22 - rund(misch(52, 100, t)) * .5, misch(52, 100, t), -.12 - .12 * t, misch(59, 107, t), .080, .036 + t * .004, 0]));
        r(7, t => L.push([0, .12 + t * .88, 94, .42, .15, .022, .25, .20, misch(44, 54, t), -.10, misch(49, 59, t), .095, .034, 0]));
        r(10, t => L.push([2, t, misch(72, 14, t), .27, .095, .040, .22, .20, misch(92, 105, t), -.10 - .06 * t, misch(98, 107, t), .07, .044, 0]));
        r(16, t => L.push([1, t, misch(88, 74, t), .25, .10, .040, .15, .32 - rund(misch(46, 104, t)), misch(46, 104, t), .03 - rund(misch(46, 104, t)), misch(49, 105, t), .078, .050 + (t * 15 & 1) * .003, 0]));
        r(9, t => L.push([0, .05 + t * .95, 92, .25, .11, .038, .1, .24, misch(43, 60, t), .02, misch(46, 63, t), .075, .046, 0]));
        r(9, t => L.push([2, t, misch(58, 20, t), .13, .065, .050, .1, .34 - rund(misch(66, 102, t)), misch(66, 102, t), .17 - rund(misch(66, 102, t)), misch(68, 103, t), .050, .012, 0]));
        r(16, t => L.push([1, t, 76, .13, .07, .050, .05, .39 - rund(misch(46, 103, t)), misch(46, 103, t), .20 - rund(misch(46, 103, t)), misch(48, 104, t), .066, .056 + (t * 15 & 1) * .003, 0]));
        r(9, t => L.push([0, t, 86, .15, .085, .046, 0, .40 - rund(misch(45, 72, t)), misch(45, 72, t), .24 - rund(misch(45, 72, t)), misch(47, 73, t), .050, .012, .45]));
        r(14, t => L.push([1, t * 1.02, 60, .11, .072, .036, 0, .455 - rund(misch(47, 101, t)), misch(47, 101, t), .30 - rund(misch(47, 101, t)), misch(49, 102, t), .062, .058 + (t * 13 & 1) * .003, .35]));
        r(9, t => L.push([2, t * .9, 40, .10, .07, .030, 0, .43 - rund(misch(56, 96, t)), misch(56, 96, t), .27 - rund(misch(56, 96, t)), misch(57, 97, t), .045, .012, .2]));
        r(12, t => L.push([0, t * 1.02, 74, .12, .08, .050, 0, .50 - rund(misch(50, 98, t)), misch(50, 98, t), .36 - rund(misch(50, 98, t)), misch(51, 99, t), .062, .050 + (t * 11 & 1) * .003, .8]));
        r(8, t => L.push([0, t * .55, 100, .13, .085, .056, 0, .53 - rund(misch(56, 92, t)), misch(56, 92, t), .41 - rund(misch(56, 92, t)), misch(57, 93, t), .058, .036, 1]));
        // Deckfedern rund um den Arm: [.., Winkel um den Arm: 0 oben, 90 vorn, 180 unten]
        for (const [k, n] of [[0, 9], [1, 13], [2, 9]]) for (const [w, l, br] of [[182, .30, .11], [158, .17, .085], [128, .12, .070], [98, .11, .066], [66, .12, .068], [34, .14, .074]]) for (let i = 0; i < n; i++) { const t = (i + (w / 32 & 1) * .5) / n, m_ = k === 2 ? 1 - .45 * t : 1; L.push([k, t, 0, l * m_, br * m_, 0, 0, .40, misch(60, 96, t), .30, misch(61, 97, t), .04, -.02, k ? 0 : klemm(1 - t * 1.6, 0, 1), w]); }
        this.zit = L.map(() => [(rnd() - .5) * 5, .955 + rnd() * .09, (rnd() - .5) * .006, (rnd() - .5) * .14]);
        const g = federGeo(), n2 = L.length * 2, f = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) { const e = L[i % L.length]; f[i * 3] = e[6]; f[i * 3 + 1] = rnd(); f[i * 3 + 2] = art === 'licht' ? 0 : e[13]; } g.setAttribute('aF', new T.InstancedBufferAttribute(f, 3));
        g.userData.fern = federGeo(4, 2); g.userData.fern.setAttribute('aF', g.attributes.aF); this.weg.push(g.userData.fern); this.fed = new T.InstancedMesh(g, federStoff(U, art === 'licht'), n2); this.fed.castShadow = art !== 'licht'; this.fed.receiveShadow = true; this.fed.frustumCulled = false; this.g.add(this.fed); this.weg.push(g, this.fed.material);
      }
      this.legeAn(eng); this.setze(0, 0, 0);
    }
    frei() { this.g.parent.remove(this.g); this.weg.forEach(e => e.dispose()); }
    // Angelegte Haltung vorausrechnen; eng = Platz für den Sattel darunter
    legeAn(eng) {
      this.eng = eng; if (!this.fed) return; const M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(); this.ruhe = [];
      for (let s = 0; s < 2; s++) for (const e of this.L) { const sg = s ? -1 : 1, a = daneben(e[7], e[8], e[12] * 1.1 - (e[7] > .3 ? .022 : .012), eng, sg), b = daneben(e[9], e[10], e[12] * 1.1 + (e[7] > .3 ? .014 : .010), eng, sg), w = e[8] * Math.PI / 180; Z.subVectors(b, a); const l = Z.length(); Z.divideScalar(l); Y.set(sg * Math.sin(w), Math.cos(w) + .14, 0).normalize(); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); this.ruhe.push([a, new T.Quaternion().setFromRotationMatrix(M), new T.Vector3(e[11], Math.min(l * .5, e[11] * .9), l)]); }
    }
    schlauch(i, P, R) {
      const r = this.ro[i], p = this.ag.attributes.position.array, n = this.ag.attributes.normal.array, A = new T.Vector3(0, 0, 1), B = new T.Vector3(), D = new T.Vector3(); let o = r.a * 3;
      for (let k = 0; k <= r.n; k++) { const t = k / r.n, c = P(t), q = R(t); D.copy(P(Math.min(1, t + .02))).sub(P(Math.max(0, t - .02))).normalize(); A.addScaledVector(D, -A.dot(D)); if (A.lengthSq() < 1e-4) A.set(1, 0, 0).addScaledVector(D, -D.x); A.normalize(); B.crossVectors(D, A); for (let j = 0; j <= r.m; j++) { const w = j / r.m * 6.28319, u = Math.cos(w), v = Math.sin(w); for (const e of ['x', 'y', 'z']) { n[o] = A[e] * u + B[e] * v; p[o++] = c[e] + n[o - 1] * q; } } }
    }
    // offen 0 (angelegt) bis 1 (ausgebreitet), schlag -1..1, folge = nachlaufende Handschwinge
    setze(offen, schlag, folge) {
      const o = offen * offen * (3 - 2 * offen), G = Math.PI / 180, M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), P = new T.Vector3(), Q = new T.Quaternion(), K = new T.Vector3(), dr = this.art === 'drache', lang = dr ? [.52, .78, .10] : [.46, .66, .46], je = this.ro.length / 2;
      for (let s = 0; s < 2; s++) {
        const sg = s ? -1 : 1, ph = [24 + schlag * 34, 12 + schlag * 30 - folge * 10, 4 + schlag * 26 - folge * 26].map(v => v * G), th = [20, -12, 22].map(v => v * G);
        const richt = (t, p, z) => z.set(sg * Math.cos(t) * Math.cos(p), Math.cos(t) * Math.sin(p), Math.sin(t)), norm = (p, z) => z.set(-sg * Math.sin(p), Math.cos(p), 0);
        const g = [new T.Vector3(sg * .15, 1.38, -.30)], d = []; for (let k = 0; k < 3; k++) { d.push(richt(th[k], ph[k], new T.Vector3())); g.push(g[k].clone().addScaledVector(d[k], lang[k])); }
        const zu = [daneben(.34, 52, -.05, 0, sg), daneben(.14, 62, .0, this.eng, sg), daneben(dr ? .33 : .30, dr ? 64 : 78, dr ? .035 : .015, this.eng, sg), daneben(dr ? .36 : .02, dr ? 72 : 95, .012, this.eng, sg)];
        const c = new T.CatmullRomCurve3(g.map((q, k) => zu[k].clone().lerp(q, o))), innen = g[0].clone().add(V(-sg * .08, -.07, 0)); c.points.unshift(zu[0].clone().add(V(-sg * .04, -.02, .02)).lerp(innen, o));
        const rad = dr ? t => t < .25 ? .075 - t * .10 : misch(.050, .017, (t - .25) / .75) : t => misch(.060, .006, Math.pow(t, .7)) * misch(.55, 1, o);
        this.schlauch(s * je, t => c.getPoint(t), rad);
        if (!dr) {
          const n = [0, 1, 2].map(k => norm(ph[k], new T.Vector3())), vo = [0, 1, 2].map(k => richt(th[k] - 1.5708, ph[k], new T.Vector3())), L = this.L, off = s * L.length;
          for (let i = 0; i < L.length; i++) {
            const e = L[i], k = e[0], R = this.ruhe[off + i]; if (o < .001) { M.compose(R[0], R[1], R[2]); this.fed.setMatrixAt(off + i, M); continue; }
            const ji = this.zit[i], tt = (k + 1 + e[1]) / 4; c.getPoint(Math.min(1, tt), P);
            if (e.length > 14) { const a = e[14] * G, ca = Math.cos(a), sa = Math.sin(a), un = e[14] > 100 ? -1 : 1; Y.copy(n[k]).multiplyScalar(ca).addScaledVector(vo[k], sa); P.addScaledVector(Y, rad(Math.min(1, tt)) * .92 + .004 + ji[2]); Z.copy(n[k]).multiplyScalar(sa * un).addScaledVector(vo[k], -ca * un).addScaledVector(d[k], .42 + ji[0] * .03).normalize(); Y.addScaledVector(Z, -Y.dot(Z) - .10).normalize(); }
            else { P.addScaledVector(n[k], e[5] + (i % 2) * .003 + ji[2]); richt((e[2] + ji[0]) * G, ph[k], Z); Y.copy(n[k]).addScaledVector(Z, -.03).addScaledVector(d[k], ji[3]).normalize(); }
             X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); Q.setFromRotationMatrix(M); K.set(e[4], e[3], e[3] * ji[1]);
            if (o < .999) { P.lerpVectors(R[0], P, o); Q.slerpQuaternions(R[1], Q, o); K.lerpVectors(R[2], K, o); } this.fed.setMatrixAt(off + i, M.compose(P, Q, K));
          }
        } else {
          // [Ansatz am Arm, Glied, Winkel offen, Länge, angelegt: Spitze f, Spitze Winkel]
          const W = g[2], spei = [[2, 2, -4, 1.62, -.94, 116], [2, 2, 22, 1.52, -.96, 106], [2, 2, 47, 1.38, -.88, 95], [2, 2, 72, 1.18, -.74, 84], [1, 1, 92, .95, -.56, 72], [0, 0, 97, .62, -.40, 58]].map((e, i) => {
            const D = richt(e[2] * G, ph[e[1]], new T.Vector3()), n = norm(ph[e[1]], new T.Vector3()), A = g[e[0]], f0 = [.32, .14, .33][e[0]], w0 = [50, 58, 64][e[0]];
            return v => { const a = A.clone().addScaledVector(D, e[3] * v).addScaledVector(n, e[3] * .10 * Math.sin(v * Math.PI) - .10 * v * v); if (o > .999) return a; const b = daneben(misch(f0, e[4], v), misch(w0, e[5], Math.pow(v, .72)), (e[0] ? .030 : misch(-.045, .030, sanft(0, .22, v))) + .022 * Math.sin(v * Math.PI), this.eng, sg); return b.lerp(a, o); }; });
          const p = this.haut.geometry.attributes.position, pl = (this.NU + 1) * (this.NV + 1);
          for (let k = 0; k < this.fel; k++) for (let j = 0; j <= this.NV; j++) { const v0 = j / this.NV; for (let i = 0; i <= this.NU; i++) { const u = i / this.NU, bo = Math.sin(u * Math.PI), v = v0 * (1 - .15 * bo), a = spei[k](v), b = spei[k + 1](v); a.lerp(b, u); a.y += .09 * o * bo * v * (schlag > 0 ? -.4 : 1.1); a.x -= sg * .028 * (1 - o) * bo * v0; const q = (s * this.fel + k) * pl + i * (this.NV + 1) + j; p.setXYZ(q, a.x, a.y, a.z); } }
          for (let k = 0; k < 6; k++) this.schlauch(s * je + 1 + k, spei[k], t => misch(k < 4 ? .016 : .013, .0035, t) * (1 + .5 * Math.exp(-Math.pow((t - .36) * 16, 2)))); 
          const kr = zu[2].clone().lerp(W, o), kd = new T.Vector3(sg * .05, .05, -.10); this.schlauch(s * je + 7, t => kr.clone().addScaledVector(kd, t).add(V(0, -.05 * t * t, 0)), t => .016 * (1 - t) + .001);
        }
      }
      this.ag.attributes.position.needsUpdate = this.ag.attributes.normal.needsUpdate = true;
      if (this.fed) this.fed.instanceMatrix.needsUpdate = true; else { this.haut.geometry.attributes.position.needsUpdate = true; this.haut.geometry.computeVertexNormals(); }
    }
  }

  // ---------- Pferd ----------
  const RUHE = Object.assign({}, F.ruhe, { schweif: [0, F.rute[0] - .02, F.rute[1] + .05] }), BEIN = F.bein;
  const ELTERN = { brust: 'becken', hals1: 'brust', hals2: 'hals1', kopf: 'hals2', schweif: 'becken' };
  for (const s of ['L', 'R']) for (const t of ['v', 'h']) BEIN[t].forEach((p, i) => { RUHE[t + (i + 1) + s] = [s === 'R' ? p[0] : -p[0], p[1], p[2]]; ELTERN[t + (i + 1) + s] = i ? t + i + s : t === 'v' ? 'brust' : 'becken'; });

  // Gröbere Fassung für die Ferne: Punkte im selben kleinen Würfel (Kante z) fallen auf einen gemeinsamen zusammen.
  // Bildnähte bleiben heil: Je zusammenhängendem Bildstück behält der gemeinsame Punkt eine eigene Lage im Fellbild.
  function vergroebert(g, z) {
    const P = g.attributes.position.array, U = g.attributes.uv && g.attributes.uv.array, ix = g.index.array, n = P.length / 3, vat = new Int32Array(n), wurz = i => { while (vat[i] !== i) i = vat[i] = vat[vat[i]]; return i; }; for (let i = 0; i < n; i++) vat[i] = i;
    for (let i = 0; i < ix.length; i += 3) { const a = wurz(ix[i]); vat[wurz(ix[i + 1])] = a; vat[wurz(ix[i + 2])] = a; }
    const wuerfel = new Map(), ort = new Int32Array(n), mitte = [], ecke = new Map(), neuI = new Int32Array(n), von = [], lage = [], N = g.attributes.normal, bx = v => Math.floor(v / z + 1000);
    for (let i = 0; i < n; i++) { const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), k = ((bx(P[i * 3]) * 2048 + bx(P[i * 3 + 1])) * 2048 + bx(P[i * 3 + 2])) * 27 + (Math.round(nx * .8) + 1) * 9 + (Math.round(ny * .8) + 1) * 3 + Math.round(nz * .8) + 1; let c = wuerfel.get(k); if (c === undefined) { c = mitte.length; wuerfel.set(k, c); mitte.push([0, 0, 0, 0, -1, 1e9]); } ort[i] = c; const m = mitte[c]; m[0] += P[i * 3]; m[1] += P[i * 3 + 1]; m[2] += P[i * 3 + 2]; m[3]++; }
    // gleiche Stelle, anderer Würfel gibt es nicht; nur an Nähten mit anderer Neigung: dort zählt der zuerst gefundene Würfel
    const gleich = new Map(); for (let i = 0; i < n; i++) { const k = P[i * 3] + '_' + P[i * 3 + 1] + '_' + P[i * 3 + 2], a = gleich.get(k); if (a === undefined) gleich.set(k, i); else ort[i] = ort[a]; }
    mitte.forEach(m => { m[0] /= m[3]; m[1] /= m[3]; m[2] /= m[3]; }); const nah = (i, c) => { const m = mitte[c]; return Math.hypot(P[i * 3] - m[0], P[i * 3 + 1] - m[1], P[i * 3 + 2] - m[2]); };
    for (let i = 0; i < n; i++) { const c = ort[i], d = nah(i, c); if (d < mitte[c][5]) { mitte[c][5] = d; mitte[c][4] = i; } }
    for (let i = 0; i < n; i++) { const c = ort[i], k = wurz(i) * 1e6 + c; let e = ecke.get(k); if (e === undefined) { e = von.length; ecke.set(k, e); von.push(c); lage.push([i, 1e9]); } neuI[i] = e; const l = lage[e], d = nah(i, c); if (d < l[1]) { l[0] = i; l[1] = d; } }
    const o = new T.BufferGeometry(), dreh = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (ort[a] !== ort[b] && ort[b] !== ort[c] && ort[a] !== ort[c]) dreh.push(neuI[a], neuI[b], neuI[c]); }
    for (const k in g.attributes) { const q = g.attributes[k], s = q.itemSize, d = new q.array.constructor(von.length * s); von.forEach((c, e) => { const i = k === 'uv' ? lage[e][0] : mitte[c][4]; for (let j = 0; j < s; j++) d[e * s + j] = q.array[i * s + j]; }); o.setAttribute(k, new T.BufferAttribute(d, s, q.normalized)); }
    o.setIndex(dreh); return o;
  }

  let koerperGeo = null, koerperFern = null;
  function koerper() {
    if (koerperGeo) return koerperGeo;
    const g = koerperGeo = new T.BufferGeometry(), a = (n, d, s, norm) => g.setAttribute(n, new T.BufferAttribute(d, s, norm));
    // gespeichert ist die rechte Hälfte, die linke entsteht durch Spiegeln
    const n = F.n, dop = (d, s, wie) => { const z = new d.constructor(d.length * 2); z.set(d); for (let i = 0; i < d.length; i++) z[d.length + i] = wie ? wie(d[i], i % s) : d[i]; return z; }, sx = (v, k) => k ? v : -v;
    a('position', dop(Float32Array.from(auspacken(F.pos, Int16Array), v => v / 12000), 3, sx), 3); a('normal', dop(Float32Array.from(auspacken(F.nor, Int8Array), v => v / 127), 3, sx), 3);
    a('uv', dop(Float32Array.from(auspacken(F.uv, Uint16Array), v => v / 65535), 2), 2); a('skinIndex', dop(auspacken(F.wi, Uint8Array), 4, v => v < 6 ? v : 6 + ((v - 6) ^ 1)), 4); a('skinWeight', dop(Float32Array.from(auspacken(F.ww, Uint8Array), v => v / 255), 4), 4);
    const t = auspacken(F.tri, Uint16Array), T2 = new Uint32Array(t.length * 2); T2.set(t); for (let i = 0; i < t.length; i += 3) { T2[t.length + i] = t[i] + n; T2[t.length + i + 1] = t[i + 2] + n; T2[t.length + i + 2] = t[i + 1] + n; } g.setIndex(new T.BufferAttribute(T2, 1)); return g;
  }

  // Halsschmuck folgt der Haut: Jeder Punkt übernimmt die Bewegung der nächsten Stelle am Körper, kleine Teile bleiben dabei starr
  let hautFeld = null; function hautGewicht(l) {
    const K = koerper(), P = K.attributes.position.array, I = K.attributes.skinIndex.array, G = K.attributes.skinWeight, z = .04, bx = v => Math.floor(v / z) + 100, key = (x, y, w) => (x * 256 + y) * 256 + w;
    if (!hautFeld) { hautFeld = new Map(); for (let i = 0; i < P.length / 3; i++) { if (P[i * 3 + 1] < .9 || P[i * 3 + 2] > .1) continue; const k = key(bx(P[i * 3]), bx(P[i * 3 + 1]), bx(P[i * 3 + 2])); hautFeld.has(k) ? hautFeld.get(k).push(i) : hautFeld.set(k, [i]); } }
    const naechste = (x, y, w) => { let b = -1, d = 1e9; for (let r = 1; r < 4 && b < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const q = hautFeld.get(key(bx(x) + i, bx(y) + j, bx(w) + k)); if (q) for (const e of q) { const D = (P[e * 3] - x) ** 2 + (P[e * 3 + 1] - y) ** 2 + (P[e * 3 + 2] - w) ** 2; if (D < d) { d = D; b = e; } } } return b; };
    let n = 0; l.forEach(g => { n += g.attributes.position.count; }); const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
    for (const g of l) { const q = g.attributes.position.array; g.computeBoundingSphere(); const c = g.boundingSphere, starr = c.radius < .09 ? naechste(c.center.x, c.center.y, c.center.z) : -1; for (let i = 0; i < q.length; i += 3, o++) { const e = starr >= 0 ? starr : naechste(q[i], q[i + 1], q[i + 2]); if (e < 0) { si[o * 4] = KN.indexOf('hals1'); sw[o * 4] = 1; continue; } for (let k = 0; k < 4; k++) { si[o * 4 + k] = I[e * 4 + k]; sw[o * 4 + k] = [G.getX(e), G.getY(e), G.getZ(e), G.getW(e)][k]; } } }
    return [si, sw];
  }

  // Augäpfel: gewölbt, feucht glänzend, quer liegende Pupille wie beim Pferd; der dunkle Rand ist die Lidkante
  function augen(U) {
    const g = new T.SphereGeometry(1, 40, 28), m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .06, metalness: 0, envMapIntensity: .22 }); m.customProgramCacheKey = () => 'augapfel';
    m.onBeforeCompile = s => { s.uniforms.uAugF = U.uAugF; s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = 'varying vec3 vO;uniform vec3 uAugF;\n' + s.fragmentShader.replace('#include <color_fragment>', `
        vec2 e=vO.zy;float d=length(e),p=length((e-vec2(0.,.02))*vec2(1.75,3.1)),w=atan(e.y,e.x),fa=.72+.28*sin(w*47.+sin(w*13.)*2.);
        vec3 iris=(uAugF*1.1+vec3(.085,.034,.012))*fa*mix(.45,1.25,smoothstep(.75,-.55,e.y));vec3 C=mix(vec3(.004),iris,smoothstep(.86,1.10,p));C=mix(C,vec3(.012,.008,.006),smoothstep(.70,.86,d));
        C*=mix(1.,.10,smoothstep(.12,.50,e.y));diffuseColor.rgb=C;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.06,.5,smoothstep(.80,.92,length(vO.zy)));')
        .replace('#include <emissivemap_fragment>', 'float gl=smoothstep(.22,.05,length((vO.zy-vec2(-.14,.26))*vec2(.62,1.9)))*.22+.04*smoothstep(.30,.05,length((vO.zy-vec2(.26,-.32))*vec2(.6,1.6)));totalEmissiveRadiance+=vec3(.80,.90,1.)*gl;'); };
    return [1, -1].map(sg => { const o = new T.Mesh(g, m); o.position.set(sg * (F.auge[0] - AUGE.tief), F.auge[1] + AUGE.hoch, -F.auge[2] + AUGE.vor); o.scale.set(.021, .0235, .032); o.rotation.set(AUGE.kipp, sg * AUGE.dreh, 0); o.userData.auge = true; return o; });
  }
  const AUGE = { tief: .0135, hoch: .007, vor: -.013, kipp: -.45, dreh: .22 };

  function neu() {
    const wurzel = new T.Group(), sicht4 = new T.Vector4(), ort = new T.Vector3(), ort2 = new T.Vector3(), anteil = (m, a) => { const f = m.geometry.userData.fn * 6; m.geometry.drawRange.count = Math.round(m.geometry.index.count / f * a) * f; }, U = { uRa: RAND, uT: { value: 0 }, uStern: { value: 0 }, uBildH: { value: 900 }, uFell: { value: F0('#333') }, uZeichen: { value: F0('#999') }, uAugF: { value: F0('#000') }, uEcht: { value: 0 }, uMuster: { value: 0 }, uAbz: { value: 0 }, uHaar: { value: F0('#111') }, uHaar2: { value: F0('#333') }, uStr: { value: 0 }, uMetall: { value: F0('#d9a441') }, uFarbe: { value: null }, uApfel: { value: null }, uTon: { value: new T.Vector3(1, 1, 1) }, uPf: { value: new Array(16).fill(.35) }, uZug: { value: new T.Vector3() }, uWind: { value: 0 }, uFl1: { value: F0('#ddd') }, uFl2: { value: F0('#444') } };
    const kn = {}; KN.forEach(n => { kn[n] = new T.Bone(); kn[n].name = n; });
    KN.forEach(n => { const r = RUHE[n], e = ELTERN[n], q = e ? RUHE[e] : [0, 0, 0]; kn[n].position.set(r[0] - q[0], r[1] - q[1], -(r[2] - q[2])); (e ? kn[e] : wurzel).add(kn[n]); });
    wurzel.updateMatrixWorld(true);
    const skelett = new T.Skeleton(KN.map(n => kn[n])), fell = fellStoff(U), haar = haarStoff(U, 'kern'), saum = haarStoff(U, 'saum'), haarS = haarStoff(U, 'schatten'), fadenM = fadenStoff(U), fadenS = fadenStoff(U, true), karteM = kartenStoff(U, 'kern'), karteE = kartenStoff(U, 'saum'), karteS = kartenStoff(U, 'schatten'), tuchM = kartenStoff(U, 'kern', true), tuchE = kartenStoff(U, 'saum', true), tuchS = kartenStoff(U, 'schatten', true), flammeM = flammenStoff(U), pfauM = pfauStoff(U);
    const haengen = (geo, mat) => { const m = new T.SkinnedMesh(geo, mat); m.bind(skelett, new T.Matrix4()); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; wurzel.add(m); return m; };
    const leib = haengen(koerper(), fell);
    const anKnochen = n => { const g = new T.Group(), r = RUHE[n]; g.position.set(-r[0], -r[1], r[2]); kn[n].add(g); return g; };
    const amK = anKnochen('kopf'), anB = anKnochen('brust'), hornG = new T.Group(), sattelG = new T.Group(), zaumG = new T.Group(), schmuckG = {}; amK.add(hornG, zaumG, ...augen(U)); anB.add(sattelG);
    const teile = {}; let alt = {}, fl = null, stand = { ph: 0, luft: 0, flug: 0, tempo: 0, hoehe: 0, schlag: 0, zug: new T.Vector3(), nick: 0, uhr: 0, dreh: 0 };
    const frei = g => { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); while (g.children.length) g.remove(g.children[0]); };

    function kleide(d) {
      const anders = (...n) => n.some(k => alt[k] !== d[k]);
      U.uFell.value.set(farbe('fell', d.fell)); U.uZeichen.value.set(farbe('fell', d.zeichen)); U.uStern.value = d.stern ? 1 : 0; if (['runen', 'sterne', 'nord'].includes(d.muster)) U.uZeichen.value.set(farbe('haar', d.zeichen)).lerp(F0('#ffffff'), .12);
      const fellAlt = fell.customProgramCacheKey(); U.uMuster.value = WAHL.muster.findIndex(e => e[0] === d.muster); U.uAbz.value = WAHL.abz.findIndex(e => e[0] === d.abz); U.uAugF.value.set(farbe('auge', d.auge)).multiplyScalar(d.auge ? .55 : .10); const neuF = d.fell === 4 || d.fell === 5; U.uEcht.value = neuF ? 2 : d.fell === 2 ? 1 : 0; if (fell.customProgramCacheKey() !== fellAlt) fell.needsUpdate = true; U.uTon.value.set(...(d.fell === 4 ? [1.95, 1.62, .98] : [1.22, 1.08, .78]));
      if (neuF && !fuchsB) { fuchsB = new T.TextureLoader(LADER).load('bilder/pferd-fuchs.webp'); fuchsB.flipY = false; fuchsB.colorSpace = T.SRGBColorSpace; fuchsB.anisotropy = 8; } U.uFarbe.value = neuF ? fuchsB : farbB;
      U.uHaar.value.set(farbe('haar', d.mfarbe)); U.uHaar2.value.set(farbe('haar', d.mfarbe2)); U.uStr.value = d.straehnen ? 1 : 0; U.uFl1.value.set(farbe('haar', d.ffarbe)); U.uFl2.value.set(farbe('haar', d.ffarbe2));
      for (const [n, art] of [['maehne', MAEHNE], ['schweif', SCHWEIF]]) if (anders(n, n === 'maehne' ? 'horn' : n)) { if (teile[n]) { teile[n].forEach(m => wurzel.remove(m)); teile[n].forEach(m => { const f = m.userData.fein || m.geometry; if (f.userData.fern) f.userData.fern.dispose(); f.dispose(); }); } saat = 77; const s = new Straehnen(), wid = d.horn === 'widder'; const h = new Faeden(), c = new Karten(), tu = new Tuch(), gl = new Tuch(), pf = new Tuch(); (art[d[n]] || art.wallend)(s, q => wid ? misch(1, .26, sanft(.60, .76, q)) : 1, h, c, tu, gl, pf); const g = s.fertig(); teile[n] = [haengen(g, haar), haengen(g, saum)]; teile[n][0].customDepthMaterial = haarS; teile[n][1].castShadow = false; teile[n][1].renderOrder = 2; if (!s.z) teile[n].forEach(m => { m.visible = false; }); if (tu.k.length) { const geo = tu.fertig(), m = haengen(geo, tuchM), e = haengen(geo, tuchE); m.customDepthMaterial = tuchS; e.castShadow = false; e.renderOrder = 2; teile[n].push(m, e); } for (const [q, mat] of [[gl, flammeM], [pf, pfauM]]) if (q.k.length) { const m = haengen(q.fertig(), mat); m.renderOrder = 3; m.castShadow = m.receiveShadow = q === pf; teile[n].push(m); } if (c.k.length) { const geo = c.fertig(), m = haengen(geo, karteM), e = haengen(geo, karteE); m.customDepthMaterial = karteS; e.castShadow = false; e.renderOrder = 2; teile[n].push(m, e); } if (h.f.length) { const m = haengen(h.fertig(), fadenM); m.customDepthMaterial = fadenS; m.onBeforeRender = (r, sz, k) => { r.getCurrentViewport(sicht4); U.uBildH.value = sicht4.w; anteil(m, klemm(4.2 / (.1 + ort.setFromMatrixPosition(k.matrixWorld).distanceTo(m.getWorldPosition(ort2))), .3, 1)); };   // weiter weg genügen weniger Haare
          m.onBeforeShadow = () => anteil(m, .34); teile[n].push(m); } }
      if (anders('horn', 'hfarbe')) { frei(hornG); if (HORN[d.horn]) { const h = WAHL.hfarbe[d.hfarbe] || WAHL.hfarbe[0]; HORN[d.horn](g => { const m = new T.Mesh(g, fein(new T.MeshPhysicalMaterial({ color: h[1], metalness: h[2], roughness: h[3], emissive: h[1], emissiveIntensity: h[4], clearcoat: d.horn === 'kristall' ? 1 : .12, clearcoatRoughness: d.horn === 'kristall' ? .04 : .45, side: T.DoubleSide }), d.horn === 'kristall' ? 'kristall' : 'horn', { sichel: 24, geweih: 0, spirale: 0, widder: 0 }[d.horn] || 0, d.horn === 'geweih' ? 1 : 0)); m.castShadow = true; hornG.add(m); }); } }
      if (anders('sattel', 'sfarbe')) { frei(sattelG); if (d.sattel !== 'ohne') { saat = 5; const je = new Map(); sattel(d.sattel, farbe('sfarbe', d.sfarbe), (g, m) => { je.has(m) ? je.get(m).push(g) : je.set(m, [g]); }); je.forEach((l, m) => { const e = new T.Mesh(zusammen(l), m); e.castShadow = e.receiveShadow = true; sattelG.add(e); }); } }
      if (anders('kopfputz', 'kette', 'beine', 'schfarbe') || (d.kette === 'blumen' && anders('maehne', 'horn'))) { for (const k in schmuckG) frei(schmuckG[k]); saat = 31; const je = {}; schmuck(d, (k, g, m) => { const q = je[k] = je[k] || new Map(); q.has(m) ? q.get(m).push(g) : q.set(m, [g]); }, teile.maehne.filter(m => m.visible).map(m => (m.userData.fein || m.geometry).attributes.position.array)); for (const k in je) { const mit = k === 'hals1', z = schmuckG[k] = schmuckG[k] || (mit ? new T.Group() : anKnochen(k)); if (mit && !z.parent) wurzel.add(z); je[k].forEach((l, m) => { const hg = mit ? hautGewicht(l) : null, geo = zusammen(l); let e; if (hg) { geo.setAttribute('skinIndex', new T.BufferAttribute(hg[0], 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(hg[1], 4)); e = new T.SkinnedMesh(geo, m); e.bind(skelett, new T.Matrix4()); e.frustumCulled = false; } else e = new T.Mesh(geo, m); e.castShadow = e.receiveShadow = true; z.add(e); }); } }
      if (anders('fluegel', 'ffarbe')) { if (fl) fl.frei(); saat = 9; fl = d.fluegel === 'ohne' ? null : new Fluegel(d.fluegel, U, anB, flAb(d)); if (fl) fl.setze(stand.flug, 0, 0); } else if (fl && anders('sattel', 'reiter')) fl.legeAn(flAb(d));
      if (anders('sattel', 'sfarbe', 'reiter')) { frei(zaumG); const mit = d.sattel !== 'ohne' || (d.reiter && d.reiter !== 'ohne'); if (mit) { const je = new Map(); zaum(d, (g, m) => { je.has(m) ? je.get(m).push(g) : je.set(m, [g]); }); je.forEach((l, m) => { const e = new T.Mesh(zusammen(l), m); e.castShadow = e.receiveShadow = true; zaumG.add(e); }); } }
      alt = Object.assign({}, d); setzeReiter(d.reiter || 'ohne'); if (rei) rei.sattel(d.sattel);
    }
    // Mähne und Schweif nehmen beim Ritt durchs Nordlicht dessen Farbe an; ohne Farbe kommt die eigene zurück
    const tonF = new T.Color(), tonA = new T.Color(); function haarTon(f, a) { const x = farbe('haar', alt.mfarbe), y = farbe('haar', alt.mfarbe2); U.uHaar.value.set(x); U.uHaar2.value.set(y); if (f && a > 0) { tonF.set(f); tonA.copy(tonF).lerp(F0('#ffffff'), .35); U.uHaar.value.lerp(tonF, a); U.uHaar2.value.lerp(tonA, a); } }
    function hornGlut(v) { hornG.children.forEach(m => { m.material.emissiveIntensity = (WAHL.hfarbe[alt.hfarbe] || WAHL.hfarbe[0])[4] + v; }); }

    // Beine: Winkel je Glied aus Schrittlage und Tempo
    const LAGEN = [[0, .5, .25, .75], [0, .5, .5, 1], [0, .12, .42, .56]];                       // hinten L, R, vorn L, R: Schritt, Trab, Galopp
// Der Huf steht fest auf dem Boden und der Rumpf zieht darüber weg: Gerechnet wird rückwärts vom Fesselgelenk aus.
    // b beugt Knie und Sprunggelenk gemeinsam (kleiner 0: gestreckter als im Stand), das oberste Gelenk richtet das Bein aus
    const beuge = { h: b => [-.62 * b, .72 * b], v: b => b < 0 ? [.9 * b, 0] : [.42 * b, -1.22 * b] };
    function kette(p, w1, w2) { let y = p[1][1] - p[0][1], f = p[1][2] - p[0][2]; const g = (dy, df, s) => { y += dy * Math.cos(s) + df * Math.sin(s); f += df * Math.cos(s) - dy * Math.sin(s); }; g(p[2][1] - p[1][1], p[2][2] - p[1][2], w1); g(p[3][1] - p[2][1], p[3][2] - p[2][2], w1 + w2); return [y, f]; }
    const LANG = { h: -.50, v: -.60 }, MAXL = {}; for (const n of ['h', 'v']) { const k = kette(BEIN[n], ...beuge[n](LANG[n])); MAXL[n] = Math.hypot(k[0], k[1]); }
    function beinZu(n, dy, df) {   // Weg vom obersten Gelenk zum Fesselgelenk -> drei Winkel gegen den Stand
      const m = MAXL[n]; let d = Math.hypot(dy, df), lo = LANG[n], hi = 2.3; if (d > .975 * m) d = .975 * m + .025 * m * (1 - Math.exp(-(d - .975 * m) / (.025 * m)));
      for (let i = 0; i < 16; i++) { const b = (lo + hi) / 2, k = kette(BEIN[n], ...beuge[n](b)); if (Math.hypot(k[0], k[1]) > d) lo = b; else hi = b; }
      const w = beuge[n]((lo + hi) / 2), k = kette(BEIN[n], w[0], w[1]); let a = Math.atan2(df, -dy) - Math.atan2(k[1], -k[0]); return [a, w[0], w[1]];
    }
    // z: tempo, dreh (-1..1 Kurve), luft (bool), steigt (m/s), fliegt (bool), schlaegt (bool)
    function bewege(dt, z) {
      const s = stand; s.uhr += dt; U.uT.value = s.uhr % 1000; const zu = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
      s.tempo = zu(s.tempo, z.tempo, 10); s.luft = zu(s.luft, z.luft ? 1 : 0, z.luft ? 14 : 11); s.flug = zu(s.flug, z.fliegt && fl ? 1 : 0, z.fliegt ? 6 : 4.5); s.dreh = zu(s.dreh, z.dreh || 0, 5); s.schw = zu(s.schw || 0, z.schwimmt ? 1 : 0, 4);
      const v = s.tempo, trab = sanft(1.9, 3.4, v), gal = sanft(5.2, 7.6, v), geh = sanft(.05, .6, v), schritt = misch(misch(1.6, 2.5, trab), 1.9 + v * .30, gal);
      s.ph = (s.ph + (z.rueck ? -dt : dt) * (z.luft ? .55 : misch(v / schritt, .62 + v * .07, s.schw)) + 1) % 1;
      // Rumpf zuerst: Höhe und Neigung der Gangart, danach stellen sich die Beine darunter
      const w2 = s.ph * 6.283, ruhig = 1 - geh, at = Math.sin(s.uhr * 1.5), gl = gal * (1 - s.luft), sch = geh * (1 - trab), tr = trab * (1 - gal);
      const gang = -(.012 * sch + .030 * tr + .060 * gal) + .010 * sch * Math.cos(w2 * 2 - 1.2) - .022 * tr * Math.cos((s.ph - .19) * 12.566) + .034 * gal * Math.cos((s.ph - .86) * 6.283);
      const ziel = s.luft > .5 || s.schw > .3 ? .03 * Math.sin(w2 * 2) * s.schw : gang; s.hoehe = zu(s.hoehe, klemm(ziel, -.35, .12), 22);
      const rB = s.schw * (.10 + .025 * Math.sin(w2 * 2)) + gl * .060 * (1 - s.schw) * Math.sin(w2 + .6) + s.luft * klemm((z.steigt || 0) * .045, -.22, .38), rV = -gl * .055 * Math.sin(w2 + .2);
      kn.becken.position.y = RUHE.becken[1] + s.hoehe; kn.becken.rotation.x = rB; kn.brust.rotation.x = rV; kn.becken.rotation.z = tr * .02 * Math.sin(w2) + (geh - trab) * .025 * Math.sin(w2); kn.brust.rotation.y = -s.dreh * .05;
      const dreh2 = (y, f, r) => [y * Math.cos(r) + f * Math.sin(r), f * Math.cos(r) - y * Math.sin(r)], bk = RUHE.becken, br = RUHE.brust;
      ['L', 'R', 'L', 'R'].forEach((seite, i) => {
        const h = i < 2, n = h ? 'h' : 'v', P = BEIN[n], la = misch(misch(LAGEN[0][i], LAGEN[1][i], trab), LAGEN[2][i], gal), p = (s.ph - la + 2) % 1;
        // Stützweite: So weit zieht der Rumpf über den stehenden Huf, nie weiter, als das Bein reicht
        const weg = Math.min((h ? 1.02 : .92), misch(.62, .46, trab) * schritt), haelt = weg / schritt, W = weg * geh, ab = misch(misch(.55, .75, trab), .95, gal) * geh, fy = P[3][1], ruh = P[3][2];
        const mitte = misch(ruh, h ? -.70 : .455, geh), zehe = (q, r) => { const u = dreh2(fy, -.15, r); return [u[0], mitte + .15 + W * (.5 - q) + u[1]]; };
        let kipp, zy, zf; if (p < haelt) { const q = p / haelt; kipp = -ab * Math.pow(sanft(.52, 1.06, q), 1.3); [zy, zf] = zehe(q, kipp); }
        else {   // Schwungphase: vom Abfußen nach hinten hoch, gebeugt nach vorn, kurz vor dem Auffußen schon wieder rückwärts
          const q = (p - haelt) / (1 - haelt), k0 = -ab * Math.pow(sanft(.52, 1.06, 1), 1.3), A = zehe(1, k0), E = zehe(0, 0), m = -Math.min(schritt * (1 - haelt), .75) * geh, q2 = q * q, q3 = q2 * q, hub = (h ? misch(misch(.07, .13, trab), .20, gal) : misch(misch(.09, .18, trab), .30, gal)) * geh;
          zf = (2 * q3 - 3 * q2 + 1) * A[1] + (q3 - 2 * q2 + q) * m + (3 * q2 - 2 * q3) * E[1] + (q3 - q2) * m; const bo = Math.sin(Math.PI * Math.pow(q, h ? .85 : .78)); zy = misch(A[0], E[0], sanft(0, .9, q)) + hub * Math.pow(Math.max(0, bo), 1.25);
          kipp = k0 * (1 - sanft(0, .75, q)) - (h ? .55 : .85) * misch(.6, 1, trab) * geh * Math.pow(Math.max(0, bo), 1.2) + .10 * geh * Math.sin(Math.PI * sanft(.7, 1, q));
        }
        // oberstes Gelenk im Raum: Becken und Brust sind schon gestellt
        let o, rum; if (h) { const u = dreh2(P[0][1] - bk[1], P[0][2] - bk[2], rB); o = [bk[1] + s.hoehe + u[0], bk[2] + u[1]]; rum = rB; } else { const u = dreh2(P[0][1] - br[1], P[0][2] - br[2], rV), u2 = dreh2(br[1] - bk[1] + u[0], br[2] - bk[2] + u[1], rB); o = [bk[1] + s.hoehe + u2[0], bk[2] + u2[1]]; rum = rB + rV; }
        const gleit = h ? 0 : klemm((zf - o[1] - (ruh - P[0][2])) * .14, -.055, .055) * geh; if (!h) kn.v1L && (kn['v1' + seite].position.z = -(P[0][2] - br[2] + gleit * (1 - s.luft)));
        const wi = beinZu(n, zy - o[0], zf - o[1] - gleit); const sum = wi[0] + wi[1] + wi[2]; wi[0] -= rum; wi[3] = kipp - sum;
        if (s.luft > .01) { const pd = Math.sin(s.ph * 6.283 + i * 1.7) * .16 * s.flug, st = klemm((z.steigt || 0) / 6, -1, 1), l = h ? [-.42 - .25 * st + pd, -.10 - .35 * (1 - st) * .5, .30 + .30 * (1 - st) * .5, -.55] : [.35 + .12 * st + pd, .55 + (i === 3 ? .16 : 0) + .15 * st, -1.25 - .35 * st + (i === 3 ? .2 : 0), -.6]; for (let k = 0; k < 4; k++) wi[k] = misch(wi[k], l[k], s.luft); }
        if (s.schw > .01) { const a = (s.ph - LAGEN[1][i]) * 6.283, si = Math.sin(a), co = Math.cos(a), l = h ? [-.10 + .42 * si, -.42 - .26 * co, .62 + .34 * co, -.35 - .25 * si] : [.42 + .46 * si, .30 + .24 * si, -.95 - .72 * co, -.45 - .25 * co]; for (let k = 0; k < 4; k++) wi[k] = misch(wi[k], l[k], s.schw); }   // Paddeln
        for (let k = 0; k < 4; k++) kn[n + (k + 1) + seite].rotation.x = wi[k];
      });
      const nick = gl * .13 * Math.sin(w2 + 2.2) + (geh - trab) * .055 * Math.sin(w2 * 2) + ruhig * (.02 * at + .10 * Math.sin(s.uhr * .23) * Math.sin(s.uhr * .61)) - gal * .16 * (1 - s.luft) - s.schw * (.16 + .03 * Math.sin(w2 * 2 + 1)) + s.luft * (-.06 - .12 * s.flug);
      kn.hals1.rotation.x = nick * .8; kn.hals2.rotation.x = nick * .3; kn.kopf.rotation.x = -nick * .55 + gal * .12 + s.flug * .10 + s.schw * .06; const seit = -s.dreh * .20 + ruhig * .16 * Math.sin(s.uhr * .31) * Math.sin(s.uhr * .17 + 1); kn.hals1.rotation.y = seit * .7; kn.hals2.rotation.y = seit * .6; kn.kopf.rotation.y = seit * .6;
      kn.schweif.rotation.x = -s.schw * .75 - .02 - gal * .26 - s.flug * .10 + .03 * Math.sin(w2 * 2) * geh; kn.schweif.rotation.y = ruhig * .22 * Math.sin(s.uhr * 1.1) * Math.max(0, Math.sin(s.uhr * .43)) + s.dreh * .22 + .05 * Math.sin(w2) * geh;
      s.zug.lerp(new T.Vector3(s.dreh * .10, (z.luft ? -(z.steigt || 0) * .022 : .012 * v * (.5 + .5 * Math.sin(w2 * 1 + 1)) * gal) + v * .012, v * .026).multiplyScalar(ich.reiter && ich.reiter() ? .62 : 1), 1 - Math.exp(-dt * 5)); U.uZug.value.copy(s.zug); U.uWind.value = klemm(v / 13, 0, 1);
      if (fl) { const takt = z.schlaegt ? 9.5 : z.fliegt ? 1.6 : 1; s.schlag += dt * takt; const st = z.schlaegt ? 1 : .22; s.stark = zu(s.stark || 0, st, 6); const a = Math.sin(s.schlag) * s.stark, b = Math.cos(s.schlag) * s.stark; const of = Math.max(s.flug, .03 + .02 * at * ruhig + (z.zeigt || 0)); s.zeigt = zu(s.zeigt || 0, of, 5); fl.setze(klemm(Math.max(s.flug, s.zeigt), 0, 1), a * Math.max(s.flug, z.zeigt ? .4 : 0) + (z.fliegt && !z.schlaegt ? .12 : 0), b); }
      if (rei) rei.tu(dt, z);
    }
    const flAb = d => w.Reiter && d.reiter && d.reiter !== 'ohne' ? .165 : d.sattel === 'ohne' ? .01 : .075;   // angelegte Flügel liegen über dem Bein der Reiterin
    let rei = null; const setzeReiter = n => { if ((rei ? rei.art : 'ohne') === n) return; if (rei) rei.frei(); rei = n !== 'ohne' && w.Reiter && w.ReiterForm && w.ReiterForm[n] ? w.Reiter.neu(ich, n) : null; };
    // Weit weg genügt ein gröberes Pferd: An der Stelle eines Bildpunkts lägen sonst mehrere Dreiecke. Nah bleibt alles fein.
    let weitWeg = false; function abstand(d) { weitWeg = weitWeg ? d > 3.9 : d > 4.3; if (weitWeg && !koerperFern) { koerperFern = vergroebert(koerper(), .020); }
      const setze = (m, fern) => { const f = m.userData.fein || (m.userData.fein = m.geometry), z = weitWeg && fern ? fern : f; if (m.geometry !== z) m.geometry = z; }; setze(leib, koerperFern);
      for (const n in teile) teile[n].forEach(m => { const f = m.userData.fein || m.geometry; if (f.userData.fern) setze(m, f.userData.fern); }); if (fl && fl.fed) { const f = fl.fed.userData.fein || fl.fed.geometry; setze(fl.fed, f.userData.fern); } }
    const e = new T.Vector3();
    const ich = { stand: stand, rute: () => kn.schweif, schwung: SCHWUNG, RUHE: RUHE, gebiss: GEBISS, reiter: () => rei, abstand: abstand, male: maler => { U.uApfel.value = apfelMalen(maler); }, pflege: U.uPf.value, haarTeile: () => ['maehne', 'schweif'].map(n => (teile[n] || []).find(m => m.geometry.attributes.aP)), g: wurzel, kleide: kleide, bewege: bewege, hornGlut: hornGlut, haarTon: haarTon, kn: kn, hatFluegel: () => !!fl, design: () => alt, takt: () => stand.ph, haupt: () => kn.kopf.getWorldPosition(e) }; return ich;
  }
  function zusammen(l) {
    let n = 0, m = 0; l = l.map(g => g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g)); l.forEach(g => { n += g.attributes.position.count; m += g.index.count; });
    const p = new Float32Array(n * 3), no = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new Uint32Array(m); let a = 0, b = 0;
    l.forEach(g => { p.set(g.attributes.position.array, a * 3); no.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, a * 2); for (let i = 0; i < g.index.count; i++) ix[b + i] = g.index.array[i] + a; a += g.attributes.position.count; b += g.index.count; g.dispose(); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  }
  w.Pferd = { RAND: RAND, LADER: LADER, straehnen: () => straehnB, bereit: bereit, neu: neu, WAHL: WAHL, RAUSCH: RAUSCH, ZR: ZR, zusammen: zusammen, rohrGeo: rohrGeo };
})(window);
