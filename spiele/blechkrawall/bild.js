// Zeichnung: Hintergrund, Roboter aus starren Einzelteilen, Funken, Schrauben, Rauch.
// Liest nur den Zustand der Regeln, ändert dort nichts. Die Teile sind
// Bilder und hängen an den Gelenkpunkten der Regeln (siehe "strecke").
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const TAU = Math.PI * 2;

  let cv = null, g = null, himmel = null, welt = null, dpr = 1, breite = 0, hoehe = 0, m = 1, mx = 0, boden = 0;
  let funken = [], schrauben = [], rauch = [], ringe = [], schilde = [], rufe = [], deckte = [false, false];
  let ruck = 0, uhr = 0, kam = null, mass = null, hoch = 300;
  let hell = -1;                           // Blendlicht: ein einziges weiches Aufhellen (Sekunden seit Beginn)
  let gleich = false, getoent = false;     // gleich gegen gleich: der Gegner bekommt eine andere Farbe
  // So weit reicht der vorgezeichnete Hintergrund (Welteinheiten)
  const WELT = { l: -900, r: 900, u: -60, o: 420 };

  // oben: Höhe, die die Leisten brauchen; seite: Rand links und rechts, in den kein Roboter soll
  function groesse(canvas, oben, seite, arten, welche) {
    arena = BK.ARENEN[welche] ? welche : 'dock';
    gleich = arten[0] === arten[1];
    cv = canvas; g = cv.getContext('2d');
    dpr = Math.min(2, wurzel.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    breite = Math.max(1, r.width); hoehe = Math.max(1, r.height);
    cv.width = Math.round(breite * dpr); cv.height = Math.round(hoehe * dpr);
    mass = { breite: breite, hoehe: hoehe, oben: oben, seite: seite };
    hoch = BK.Kamera.bauhoehe(arten);
    kam = BK.Kamera.neu();
    const scharf = Math.min(2.2, Math.max(1, (hoehe - oben) / (hoch + 22) * dpr));
    if (!welt || welt.scharf < scharf || welt.arena !== arena) malWelt(scharf);
    himmel = g.createLinearGradient(0, 0, 0, hoehe);
    himmel.addColorStop(0, '#0d2a33'); himmel.addColorStop(0.65, '#1b4a52'); himmel.addColorStop(1, '#2b5a58');
  }

  const X = x => mx + x * m;
  const Y = y => boden - y * m;

  function leeren() { funken = []; schrauben = []; rauch = []; ringe = []; schilde = []; rufe = []; deckte = [false, false]; ruck = 0; hell = -1; }

  // ---- Hintergrund: Trockendock am Abend (einmal gezeichnet, dann nur verschoben und vergrößert) ----
  function malWelt(scharf) {
    welt = document.createElement('canvas'); welt.scharf = scharf; welt.arena = arena;
    welt.width = Math.round((WELT.r - WELT.l) * scharf); welt.height = Math.round((WELT.o - WELT.u) * scharf);
    const c = welt.getContext('2d'); c.scale(scharf, scharf);
    const W = BK.WERTE.arenaBreite;
    const fx = k => k - WELT.l, fy = k => WELT.o - k;
    // Gemalter Hintergrund, leicht abgedunkelt, damit die Roboter davor gut zu sehen sind
    c.imageSmoothingQuality = 'high';
    c.drawImage(bilder[BK.ARENEN[arena].bild], 0, 0, WELT.r - WELT.l, WELT.o - WELT.u);
    c.fillStyle = 'rgba(6,24,30,0.18)'; c.fillRect(0, 0, WELT.r - WELT.l, WELT.o - WELT.u);
    // Poller am Rand des Kampffelds
    for (const x of [-W / 2 - 16, W / 2 + 16]) {
      c.fillStyle = '#101c22'; c.fillRect(fx(x - 9), fy(30), 18, 30);
      c.fillStyle = '#a8752c'; c.fillRect(fx(x - 11), fy(36), 22, 8);
    }
  }

  // ---- Grundformen ----
  function kreis(x, y, r, farbe, rand, dicke) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = farbe; g.fill();
    if (rand) { g.strokeStyle = rand; g.lineWidth = dicke || 2; g.stroke(); }
  }
  // ---- Roboter ----
  function zeichneRoboter(f, i) {
    const R = BK.ROBOTER[f.art], sk = BK.Posen.skelett(R, f.pose);
    const zittern = (f.aktion === 'getroffen' && f.t < 0.1) ? Math.sin(uhr * 140) * 3.5 : 0;
    const P = p => ({ x: p.x * m, y: -p.y * m });   // um den Fußpunkt, nach rechts schauend
    // Schatten
    const s = Math.max(0.45, 1 - f.y / 320);
    g.fillStyle = 'rgba(5,15,18,0.38)';
    g.beginPath(); g.ellipse(X(f.x), Y(0) + 2 * m, R.breite * 1.25 * m * s, 6 * m * s, 0, 0, TAU); g.fill();
    g.globalAlpha = f.schutz > 0 && Math.floor(uhr * 16) % 2 ? 0.8 : 1;
    g.save(); g.translate(X(f.x) + zittern * m, Y(f.y)); g.scale(f.richtung, 1); g.imageSmoothingQuality = 'high';
    getoent = gleich && i === 1;      // gleich gegen gleich: der Gegner in einer anderen Farbe
    lack = i === 0 ? eigene : andere;
    if (R.anlauf && f.anlauf >= R.anlauf.zeit) schwungStriche(R);
    if (R.bild === 'boje') boje(f, R, sk, P); else if (R.bild === 'kran') kran(f, R, sk, P); else gemalt(f, R, sk);
    g.restore();
    getoent = false; lack = 'original';
    g.globalAlpha = 1;
  }

  // ---- Bildteile ----
  // Jedes Teil hängt an seinen Gelenkpunkten (BK.TEILE, siehe teile.js). Gezeichnet wird nach rechts
  // schauend um den Fußpunkt des Roboters; zeichneRoboter spiegelt das Ganze.
  const VERSION = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  const bilder = {}, dunkel = {}, andersHell = {}, andersDunkel = {};
  let arena = 'dock';
  const grund = {};       // je Bild: lädt gerade oder ist fertig
  // Bricht die Verbindung kurz ab, wird jedes Bild noch bis zu dreimal geholt
  function lade(name, versuch) {
    const nr = versuch || 1;
    return new Promise((gut, schlecht) => {
      const b = new Image(); b.onload = () => { bilder[name] = b; gut(); };
      b.onerror = () => { if (nr > 3) schlecht(new Error(name)); else setTimeout(() => lade(name, nr + 1).then(gut, schlecht), 400 * nr); };
      b.src = 'bilder/' + name + '.webp?' + (VERSION || 'v') + (nr > 1 ? '&n=' + nr : '');
    });
  }
  const einmal = name => {
    if (!grund[name]) { grund[name] = lade(name); grund[name].catch(() => { grund[name] = null; }); }   // beim nächsten Versuch neu
    return grund[name];
  };
  function flaeche(b) {
    const c = document.createElement('canvas'); c.width = b.naturalWidth || b.width; c.height = b.naturalHeight || b.height;
    const z = c.getContext('2d'); z.drawImage(b, 0, 0);
    return c;
  }
  // Arm und Bein auf der abgewandten Seite: dieselben Bilder, abgedunkelt
  function abdunkeln(b) {
    const c = flaeche(b), z = c.getContext('2d');
    z.globalCompositeOperation = 'source-atop'; z.fillStyle = 'rgba(8,30,40,0.46)'; z.fillRect(0, 0, c.width, c.height);
    return c;
  }
  // Farbe des Gegners bei gleich gegen gleich: violett. Trägt man selbst Violett oder Blau, gelb.
  const TOENE = { violett: ['#b98cff', '#7a2cff'], gelb: ['#ffe45c', '#ffc400'] };
  const gegenTon = () => eigene === 'violett' || eigene === 'blau' ? 'gelb' : 'violett';
  function faerben(b, ton) {
    const c = flaeche(b), z = c.getContext('2d');
    z.globalCompositeOperation = 'multiply'; z.fillStyle = TOENE[ton][0]; z.fillRect(0, 0, c.width, c.height);
    z.globalCompositeOperation = 'color'; z.globalAlpha = 0.45; z.fillStyle = TOENE[ton][1]; z.fillRect(0, 0, c.width, c.height);
    z.globalCompositeOperation = 'destination-in'; z.globalAlpha = 1; z.drawImage(b, 0, 0);
    return c;
  }
  const teileVon = art => Object.keys(BK.TEILE).filter(n => n.indexOf(art + '-') === 0);
  // Die Teile der beiden Roboter und das Hintergrundbild der Arena
  function laden(id, arten) {
    const a = BK.ARENEN[id] ? id : 'dock', namen = [];
    for (const art of arten || []) namen.push(...teileVon(art));
    return Promise.all(namen.concat('magnet', BK.ARENEN[a].bild).map(einmal)).then(() => {
      for (const n of namen) if (!dunkel[n]) dunkel[n] = abdunkeln(bilder[n]);
      if (arten && arten[0] === arten[1]) for (const n of teileVon(arten[0])) for (const t in TOENE) {
        const k = t + ':' + n;
        if (!andersHell[k]) { andersHell[k] = faerben(bilder[n], t); andersDunkel[k] = abdunkeln(andersHell[k]); }
      }
    });
  }
  const istBereit = (id, arten) => !!bilder[BK.ARENEN[BK.ARENEN[id] ? id : 'dock'].bild] && !!bilder.magnet &&
    (arten || []).every(art => teileVon(art).every(n => dunkel[n])) &&
    (!arten || arten[0] !== arten[1] || teileVon(arten[0]).every(n => Object.keys(TOENE).every(t => andersDunkel[t + ':' + n])));
  // Eigene Farbe aus der Werkstatt: je Farbe einmal ausgerechnet und behalten
  let eigene = 'original', andere = 'original', lack = 'original';
  const gefaerbt = {};
  function male(art, farbe) {
    if (!BK.FARBEN[farbe] || !BK.FARBEN[farbe].rgb) return;
    for (const n of teileVon(art)) {
      const k = n + ':' + farbe;
      if (gefaerbt[k] || !bilder[n]) continue;
      const c = flaeche(bilder[n]), z = c.getContext('2d', { willReadFrequently: true }), d = z.getImageData(0, 0, c.width, c.height);
      BK.Farbe.umfaerben(d.data, art, farbe);
      z.putImageData(d, 0, 0);
      gefaerbt[k] = { hell: c, dunkel: abdunkeln(c) };
    }
  }
  // Farbe der Spielerin (Kämpfer 0) ab jetzt, zu zweit auch die von Kämpfer 1
  function farbe(art, name, art2, name2) {
    eigene = name || 'original'; male(art, eigene);
    andere = (art2 && name2) || 'original'; if (art2) male(art2, andere);
  }
  function q(name, hinten) {
    if (getoent) return (hinten ? andersDunkel : andersHell)[gegenTon() + ':' + name];
    const g2 = gefaerbt[name + ':' + lack];
    if (g2) return hinten ? g2.dunkel : g2.hell;
    return (hinten ? dunkel : bilder)[name];
  }

  // Teil zwischen zwei Gelenken: die Länge folgt den Gelenken, die Breite (in Welteinheiten) bleibt.
  function strecke(name, a, b, breit, hinten) {
    const T = BK.TEILE[name], vx = T.q[0] - T.p[0], vy = T.q[1] - T.p[1], l = Math.hypot(vx, vy);
    g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    g.scale(Math.max(0.5, Math.hypot(b.x - a.x, b.y - a.y)) / l, breit * m / T.b);
    g.rotate(-Math.atan2(vy, vx)); g.translate(-T.p[0], -T.p[1]);
    g.drawImage(q(name, hinten), 0, 0); g.restore();
  }
  // Teil an einem Punkt, gedreht, mit fester Breite
  function setze(name, a, winkel, breit, hinten, danach) {
    const T = BK.TEILE[name], k = breit * m / T.b;
    g.save(); g.translate(a.x, a.y); g.rotate(winkel); g.scale(k, k); g.translate(-T.p[0], -T.p[1]);
    g.drawImage(q(name, hinten), 0, 0);
    if (danach) danach(T);
    g.restore();
  }
  const winkel = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const benommen = f => f.aktion === 'sitzen' || f.aktion === 'umgeworfen' || f.blind > 0 || (f.aktion === 'getroffen' && f.t < 0.18);
  function zugekniffen(x, y, r, dick, farbe) {
    g.strokeStyle = farbe; g.lineWidth = dick; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.6); g.lineTo(x + r * 0.5, y); g.lineTo(x - r * 0.6, y + r * 0.6); g.stroke();
  }

  function boje(f, R, sk, P) {
    const bein = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      strecke('bo-feder', a, n, 15, hinten); strecke('bo-feder', n, e, 15, hinten);
      const kipp = f.y > 0 || f.aktion === 'tritt' ? Math.max(-0.7, Math.min(0.5, -(b.ende.y - R.fuss * 0.5) * 0.012)) : 0;
      setze('bo-stiefel', { x: e.x, y: e.y - 15 * m }, kipp, 29, hinten);
    };
    const rohr = (a, b, hinten) => {
      for (const [d, c] of hinten ? [[8, '#0f1f27'], [5.5, '#43545d']] : [[8, '#1c2a31'], [5.5, '#8495a0'], [2, '#c9d6dd']]) {
        g.strokeStyle = c; g.lineWidth = d * m; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    };
    const arm = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      rohr(a, n, hinten); rohr(n, e, hinten);
      kreis(n.x, n.y, 5 * m, hinten ? '#33434b' : '#5d6d77', '#1c2a31', 1.2 * m);
      const w = winkel(n, e), T = BK.TEILE['bo-handschuh'], k = 35 / T.b;
      setze('bo-handschuh', { x: e.x - Math.cos(w) * 18 * m, y: e.y - Math.sin(w) * 18 * m }, w, T.b * k, hinten);
    };
    arm(sk.hArm, true); bein(sk.hBein, true); bein(sk.vBein, false);
    // Rumpf: die Boje, wird beim Ducken flacher und breiter
    const mitte = P({ x: (sk.huefte.x + sk.schulter.x) / 2, y: (sk.huefte.y + sk.schulter.y) / 2 + 3 });
    const hoch = Math.min(1, sk.stauchen + 0.06), T = BK.TEILE['bo-rumpf'], k = R.rumpfR * 2.04 * m / T.h;
    g.save(); g.translate(mitte.x, mitte.y); g.rotate(sk.neigung); g.scale(k * (1 + (1 - hoch) * 0.45), k * hoch);
    g.drawImage(q('bo-rumpf'), -T.p[0], -T.p[1]); g.restore();
    // Kopf
    const kp = P(sk.kopf);
    setze('bo-kopf', kp, sk.kopfKipp, 38, false, t => {
      if (f.akku <= 0) { g.fillStyle = 'rgba(20,50,35,0.8)'; g.beginPath(); g.arc(t.lampe[0], t.lampe[1], 27, 0, TAU); g.fill(); }
      if (benommen(f)) {
        g.fillStyle = '#efe2cd'; g.beginPath(); g.ellipse(t.auge[0], t.auge[1], 43, 57, 0, 0, TAU); g.fill();
        zugekniffen(t.auge[0] + 3, t.auge[1], 40, 13, '#23303a');
      }
    });
    if (f.akku > 0) {
      const w = sk.kopfKipp, x = kp.x + (Math.cos(w) * -11 + Math.sin(w) * 27) * m, y = kp.y + (Math.sin(w) * -11 - Math.cos(w) * 27) * m;
      const lg = g.createRadialGradient(x, y, 1, x, y, 15 * m);
      lg.addColorStop(0, 'rgba(120,255,150,0.5)'); lg.addColorStop(1, 'rgba(120,255,150,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(x, y, 15 * m, 0, TAU); g.fill();
    }
    arm(sk.vArm, false);
  }

  function kran(f, R, sk, P) {
    const bein = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      strecke('kralle-unterschenkel', n, e, 21, hinten);
      const kipp = f.y > 0 || f.aktion === 'tritt' ? Math.max(-0.7, Math.min(0.5, -(b.ende.y - R.fuss * 0.5) * 0.008)) : 0;
      setze('kralle-fuss', { x: e.x, y: e.y - 12 * m }, kipp, 42, hinten);
      strecke('kralle-oberschenkel', a, n, 24, hinten);
    };
    bein(sk.hBein, true);
    // Gegengewichts-Arm
    const ha = sk.hArm, he = P(ha.ende);
    strecke('kralle-oberarm', P(ha.start), P(ha.knick), 13, true); strecke('kralle-unterarm', P(ha.knick), he, 12, true);
    setze('kralle-gewicht', he, 0, 22, true);
    bein(sk.vBein, false);
    // Hals, Rumpf, Kopf
    const h = P(sk.huefte), s = P(sk.schulter), kp = P(sk.kopf);
    g.strokeStyle = '#2a2622'; g.lineWidth = 10 * m; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(kp.x, kp.y); g.stroke();
    strecke('kralle-rumpf', s, h, 37, false);
    setze('kralle-kopf', kp, sk.kopfKipp, 37, false, t => {
      if (f.akku <= 0) { g.fillStyle = 'rgba(40,25,20,0.75)'; g.beginPath(); g.arc(t.lampe[0], t.lampe[1], 20, 0, TAU); g.fill(); }
      if (benommen(f)) {
        g.fillStyle = f.akku > 0 ? '#58c9d6' : '#39636b'; g.save(); g.translate(t.auge[0], t.auge[1]); g.rotate(0.08); g.fillRect(-43, -52, 88, 96); g.restore();
        zugekniffen(t.auge[0] - 19, t.auge[1] + 2, 19, 9, '#1c2a31'); zugekniffen(t.auge[0] + 24, t.auge[1] + 6, 19, 9, '#1c2a31');
      }
    });
    // langer Greifarm
    const va = sk.vArm, a = P(va.start), n = P(va.knick), e = P(va.ende);
    strecke('kralle-oberarm', a, n, 22, false); strecke('kralle-unterarm', n, e, 20, false);
    setze('kralle-greifer', { x: e.x - Math.cos(winkel(n, e)) * 3 * m, y: e.y - Math.sin(winkel(n, e)) * 3 * m }, winkel(n, e), 37, false);
  }

  // Die Roboter aus gemalten Teilen: Lage kommt aus BK.Posen.glieder, hier wird nur gezeichnet
  function gemalt(f, R, sk) {
    for (const teil of BK.Posen.glieder(R, f, sk)) {
      const name = f.art + '-' + teil.n, t = teil.m;
      g.save(); g.scale(m, m); g.transform(t[0], t[1], t[2], t[3], t[4], t[5]);
      g.drawImage(q(name, teil.hinten), 0, 0);
      if (teil.n === 'kopf') gesicht(f, R, BK.TEILE[name]);
      g.restore();
    }
  }
  // Augen zukneifen beim Treffer, dunkel bei leerem Akku
  function gesicht(f, R, t) {
    const x = t.auge[0], y = t.auge[1], r = R.auge.r;
    if (f.akku <= 0) { g.fillStyle = 'rgba(20,25,30,0.72)'; g.beginPath(); g.ellipse(x, y, r, r * 1.1, 0, 0, TAU); g.fill(); }
    if (benommen(f)) {
      if (f.akku > 0) { g.fillStyle = R.auge.farbe; g.beginPath(); g.ellipse(x, y, r, r * 1.05, 0, 0, TAU); g.fill(); }
      zugekniffen(x, y, r * 0.7, r * 0.22, '#1c2a31');
    }
  }
  // Fahrtwind hinter einem Roboter, der Anlauf hat (nach rechts schauend gezeichnet)
  function schwungStriche(R) {
    g.strokeStyle = 'rgba(255,240,180,0.85)'; g.lineCap = 'round'; g.lineWidth = 3 * m;
    for (let i = 0; i < 3; i++) {
      const y = -(R.hueft * 0.7 + i * R.rumpf * 0.42) * m, k = (uhr * 3 + i * 0.37) % 1, x = -(R.breite + 8 + k * 16) * m;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - (26 - 14 * k) * m, y); g.stroke();
    }
  }

  // ---- Effekte ----
  function zufall(a, b) { return a + Math.random() * (b - a); }

  function ereignis(e, kaempfer) {
    const R = BK.ROBOTER[e.art];
    if (e.typ === 'spezial') {
      rufe = rufe.filter(s => s.wer !== e.wer);
      rufe.push({ wer: e.wer, t: 0, text: R.spezial.name + '!', farbe: 'rgb(' + FARBE[e.art] + ')', dauer: 1.2, gross: 1.5 });
    } else if (e.typ === 'spezialLos') {
      if (e.art2 === 'lux') hell = 0;
      if (e.art2 === 'kuppel' || e.art2 === 'nebelhorn') ruck = 7;
      if (e.art2 === 'bo') spritz(e.x, 50, 18, 260, 0);
    } else if (e.typ === 'spezialTreffer') {
      for (let i = 0; i < 24; i++) {
        const w = zufall(0, TAU), v = zufall(0.4, 1) * 320;
        funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0, d: zufall(0.2, 0.45), dick: 3.5, farbe: i % 3 ? 'rgb(' + FARBE[e.art2] + ')' : '#ffffff' });
      }
      for (let i = 0; i < 6; i++) schrauben.push({ x: e.x, y: e.y, vx: zufall(-220, 220), vy: zufall(180, 440), w: zufall(0, 6), dw: zufall(-14, 14), t: 0, gross: 1.1 });
      ringe.push({ x: e.x, y: e.y, t: 0, farbe: FARBE[e.art2], r: 90 });
      if (e.art2 === 'bo') spritz(e.x, 70, 26, 300, 0);
      ruck = 9;
    } else if (e.typ === 'treffer') {
      // Bo: kleine helle Funken, wenig Schrauben. Kralle: große Funken, viele Schrauben, das Bild wackelt.
      const schwer = !!R.wucht;
      for (let i = 0; i < R.funken + (e.stark ? 4 : 0); i++) {
        const w = zufall(0, TAU), v = zufall(0.4, 1) * R.funkenTempo;
        funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0, d: zufall(0.14, schwer ? 0.45 : 0.24),
          dick: schwer ? 4.5 : 2, farbe: schwer ? (i % 3 ? '#ffb020' : '#ffe680') : (i % 3 ? '#fff6c0' : '#ffffff') });
      }
      for (let i = 0; i < R.schrauben; i++) schrauben.push({ x: e.x, y: e.y, vx: zufall(-220, 220), vy: zufall(150, 420), w: zufall(0, 6), dw: zufall(-14, 14), t: 0, gross: schwer ? 1.35 : 0.9 });
      ringe.push({ x: e.x, y: e.y, t: 0, farbe: '255,240,170', r: schwer ? 70 : 28 });
      ruck = R.wackeln;
      if (e.anlauf) {
        ringe.push({ x: e.x, y: e.y, t: 0, farbe: '255,255,255', r: 80 });
        rufe = rufe.filter(s => s.wer !== e.wer); rufe.push({ wer: e.wer, t: 0, text: 'Mit Anlauf!', farbe: '#ffe28a' });
        ruck = 8;
      }
    } else if (e.typ === 'konter') {
      ringe.push({ x: e.x, y: e.y, t: 0, farbe: '127,228,255', r: 95 }, { x: e.x, y: e.y, t: 0, farbe: '255,255,255', r: 55 });
      for (let i = 0; i < 16; i++) { const w = zufall(0, TAU), v = zufall(0.5, 1) * 300; funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0, d: zufall(0.2, 0.4), dick: 3.5, farbe: i % 2 ? '#7fe4ff' : '#ffffff' }); }
      rufe = rufe.filter(s => s.wer !== e.wer); rufe.push({ wer: e.wer, t: 0, text: 'Abgewehrt!', farbe: '#9cecff' });
      ruck = Math.max(ruck, 6);
    } else if (e.typ === 'nass') {
      spritz(e.x, 40, 34, 330, e.dir * 160);
      ruck = 5;
    } else if (e.typ === 'gepackt') {
      const f = kaempfer[e.wer];
      for (let i = 0; i < 14; i++) { const w = zufall(0, TAU); funken.push({ x: f.x, y: 150, vx: Math.cos(w) * 220, vy: Math.sin(w) * 220, t: 0, d: 0.3, dick: 3, farbe: '#7fe4ff' }); }
      for (let i = 0; i < 4; i++) schrauben.push({ x: f.x + zufall(-50, 50), y: 6, vx: zufall(-30, 30), vy: zufall(520, 700), w: 0, dw: zufall(-14, 14), t: 0, gross: 1 });
    } else if (e.typ === 'gefahr') {
      if (e.art2 === 'sturm') {
        const r = -e.dir * BK.WERTE.arenaBreite / 2;
        for (let i = 0; i < 5; i++) spritz(r + e.dir * (20 + i * 32), 60, 16, 380, e.dir * 200);
        ruck = 8;
      }
    } else if (e.typ === 'gedeckt') {
      decke(1 - e.wer, kaempfer);
      for (let i = 0; i < 7; i++) { const w = zufall(0, TAU); funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * 130, vy: Math.sin(w) * 130, t: 0, d: 0.2, dick: 3, farbe: '#7fd0ff' }); }
      if (R.wucht) ruck = R.wackeln * 0.4;
    } else if (e.typ === 'landung' || (e.typ === 'schritt' && R.wucht)) {
      const f = kaempfer[e.wer], schwer = !!R.wucht;
      for (const d of [-1, 1]) rauch.push({ x: f.x + d * (schwer ? 30 : 20), y: 4, vx: d * 45, vy: 12, r: schwer ? 9 : 6, t: 0, d: 0.4, farbe: '190,200,190' });
      if (schwer) ruck = Math.max(ruck, e.typ === 'landung' ? 6 : 2.2);
    }
  }

  // Wassertropfen und Gischt
  function spritz(x, y, menge, kraft, schub) {
    for (let i = 0; i < menge; i++) {
      const w = zufall(0.15, Math.PI - 0.15), v = zufall(0.3, 1) * kraft;
      funken.push({ x: x + zufall(-18, 18), y: zufall(4, y), vx: Math.cos(w) * v + schub, vy: Math.sin(w) * v, t: 0, d: zufall(0.35, 0.8), dick: zufall(1.5, 4), farbe: i % 3 ? '#bfe6ee' : '#ffffff' });
    }
    for (let i = 0; i < menge / 5; i++) rauch.push({ x: x + zufall(-22, 22), y: zufall(6, y), vx: schub * 0.4, vy: zufall(20, 70), r: zufall(8, 16), t: 0, d: 0.7, farbe: '205,232,238' });
  }

  // Blauer Schild leuchtet auf, dazu klein "Gedeckt!"
  function decke(wer) {
    const alt = schilde.find(s => s.wer === wer);
    if (alt && alt.t < 0.25) return;
    schilde = schilde.filter(s => s.wer !== wer); rufe = rufe.filter(s => s.wer !== wer);
    schilde.push({ wer: wer, t: 0 }); rufe.push({ wer: wer, t: 0 });
  }

  function effekte(dt, kaempfer) {
    uhr += dt; ruck *= Math.exp(-14 * dt);
    for (let i = 0; i < 2; i++) { if (kaempfer[i].decken && !deckte[i]) decke(i); deckte[i] = kaempfer[i].decken; }
    for (const f of kaempfer) if (f.aktion === 'sitzen' && Math.random() < dt * 9)
      rauch.push({ x: f.x + zufall(-10, 10), y: BK.ROBOTER[f.art].hueft * 0.45 + 24, vx: zufall(-6, 6), vy: zufall(25, 45), r: zufall(5, 9), t: 0, d: 1.5, farbe: '150,160,165' });
    for (const p of funken) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 500 * dt; }
    for (const p of schrauben) {
      p.t += dt; p.vy -= 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.w += p.dw * dt;
      if (p.y < 4) { p.y = 4; p.vy *= -0.4; p.vx *= 0.6; p.dw *= 0.5; }
    }
    for (const p of rauch) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 10 * dt; }
    for (const p of ringe) p.t += dt;
    for (const p of schilde) p.t += dt;
    for (const p of rufe) p.t += dt;
    if (hell >= 0) { hell += dt; if (hell > 0.9) hell = -1; }
    funken = funken.filter(p => p.t < p.d); schrauben = schrauben.filter(p => p.t < 1.1);
    rauch = rauch.filter(p => p.t < p.d); ringe = ringe.filter(p => p.t < 0.18);
    schilde = schilde.filter(p => p.t < 0.5); rufe = rufe.filter(p => p.t < (p.dauer || 0.8));
  }

  // Schild: ein Bogen vor dem Roboter, so hoch wie er selbst
  function schild(f, staerke) {
    const R = BK.ROBOTER[f.art], h = (R.hueft + R.rumpf + R.kopfAbstand + R.kopfR) * (f.duckt ? 0.65 : 1);
    const x = X(f.x + f.richtung * (R.breite * 0.35)), y = Y(f.y + h * 0.56), rx = (R.breite + 22) * m, ry = h * 0.56 * m;
    const von = f.richtung > 0 ? -1.15 : Math.PI - 1.15, bis = von + 2.3;
    g.lineCap = 'round';
    for (const [dick, farbe] of [[18, 'rgba(70,170,255,'], [7, 'rgba(150,220,255,'], [2.5, 'rgba(240,252,255,']]) {
      g.strokeStyle = farbe + (staerke * (dick > 10 ? 0.35 : 0.9)).toFixed(3) + ')'; g.lineWidth = dick * m;
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, von, bis); g.stroke();
    }
    g.fillStyle = 'rgba(90,185,255,' + (staerke * 0.16).toFixed(3) + ')';
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, von, bis); g.closePath(); g.fill();
  }

  // ---- Spezialangriffe: alles wird aus dem Zustand der Regeln gezeichnet (nichts flackert) ----
  const FARBE = { bo: '120,215,255', kralle: '255,160,60', bimmel: '255,226,90', kuppel: '95,224,210', lux: '255,240,190', nebelhorn: '255,190,110' };
  const rgba = (f, a) => 'rgba(' + FARBE[f.art] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  const brust = R => R.hueft + R.rumpf * 0.5;

  // Ankündigung: Schein um den Roboter, Funken sammeln sich, am Boden ist zu sehen, wie weit es reicht
  function spezialHinten(f) {
    if (f.aktion !== 'spezial' || f.los) return;
    const R = BK.ROBOTER[f.art], D = R.spezial, k = Math.min(1, f.t / f.tHit), an = Math.min(1, f.t / 0.15);
    const H = BK.WERTE.arenaBreite / 2, ende = Math.max(-H, Math.min(H, f.x + f.richtung * D.weite));
    const von = D.art === 'front' && D.wirkung === 'umwerfen' ? Math.max(-H, f.x - D.weite) : f.x;
    g.fillStyle = rgba(f, 0.34 * an);
    g.fillRect(Math.min(X(von), X(ende)), Y(-3), Math.abs(X(ende) - X(von)), 11 * m);
    g.fillStyle = rgba(f, 0.8 * an);
    g.fillRect(Math.min(X(von), X(f.x + (ende - f.x) * k)), Y(-6), Math.abs(X(f.x + (ende - f.x) * k) - X(von)), 4 * m);
    const hoch2 = R.hueft + R.rumpf + R.kopfAbstand, x = X(f.x), y = Y(f.y + brust(R));
    const v = g.createRadialGradient(x, y, 4, x, y, hoch2 * 0.8 * m);
    v.addColorStop(0, rgba(f, 0.55 * k)); v.addColorStop(1, rgba(f, 0));
    g.fillStyle = v; g.beginPath(); g.arc(x, y, hoch2 * 0.8 * m, 0, TAU); g.fill();
    for (let i = 0; i < 10; i++) {
      const w = i * TAU / 10 + f.t * 1.5, r = hoch2 * (0.95 - ((f.t * 1.6 + i * 0.13) % 1) * 0.7);
      kreis(x + Math.cos(w) * r * m, y + Math.sin(w) * r * m * 0.8, (2.5 + 2.5 * k) * m, rgba(f, 0.9 * an));
    }
  }

  function spezialVorn(f, ziel) {
    if (f.aktion !== 'spezial' || !f.los) return;
    const R = BK.ROBOTER[f.art], D = R.spezial, dt = f.t - f.tHit, dir = f.richtung;
    const staerke = f.getroffen ? Math.max(0, Math.min(1, (f.tEnde - f.t) / D.nach)) : 1;
    const weit = Math.min(D.weite, R.breite + (D.tempo || 0) * dt), x = f.x + dir * weit;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (f.art === 'bo') {                    // drehende Wassersäule
      for (let i = 0; i < 6; i++) {
        const y = 6 + i * 13, rx = 14 + i * 5, w = uhr * 16 + i * 1.1;
        g.strokeStyle = rgba(f, 0.9 * staerke); g.lineWidth = 7 * m;
        g.beginPath(); g.ellipse(X(x + Math.sin(w) * 5), Y(y), rx * m, 7 * m, 0, w, w + 4.4); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,' + (0.8 * staerke).toFixed(3) + ')'; g.lineWidth = 2 * m;
        g.beginPath(); g.ellipse(X(x + Math.sin(w) * 5), Y(y), rx * m, 7 * m, 0, w + 0.6, w + 2.2); g.stroke();
      }
    } else if (f.art === 'kralle') {         // Greifer am Seil, holt sich den Gegner
      const nah = f.getroffen ? Math.abs(ziel.x - f.x) - BK.ROBOTER[ziel.art].breite * 0.5 : weit;
      const spitze = f.x + dir * Math.max(R.breite, Math.min(weit, nah)), y = brust(R) * 0.85;
      g.globalAlpha = staerke;
      g.strokeStyle = '#2a2622'; g.lineWidth = 9 * m; g.beginPath(); g.moveTo(X(f.x + dir * 40), Y(y + 6)); g.lineTo(X(spitze), Y(y)); g.stroke();
      g.strokeStyle = rgba(f, 1); g.lineWidth = 5 * m; g.stroke();
      for (const o of [1, -1]) {
        g.strokeStyle = '#2a2622'; g.lineWidth = 12 * m;
        g.beginPath(); g.moveTo(X(spitze), Y(y)); g.quadraticCurveTo(X(spitze + dir * 16), Y(y + o * 34), X(spitze + dir * 34), Y(y + o * 14)); g.stroke();
        g.strokeStyle = rgba(f, 1); g.lineWidth = 7 * m; g.stroke();
      }
      g.globalAlpha = 1;
    } else if (f.art === 'bimmel') {         // Fahrtwind und Funken an den Füßen
      for (let i = 0; i < 6; i++) {
        const y = 14 + i * 24, k = (uhr * 4 + i * 0.29) % 1, a = f.x - dir * (R.breite + 6 + k * 40);
        g.strokeStyle = rgba(f, 0.85 * staerke); g.lineWidth = 4 * m;
        g.beginPath(); g.moveTo(X(a), Y(y)); g.lineTo(X(a - dir * (46 - 24 * k)), Y(y)); g.stroke();
      }
      if (!f.getroffen) for (let i = 0; i < 4; i++) kreis(X(f.x - dir * zufall(0, 40)), Y(zufall(0, 14)), zufall(1.5, 3.5) * m, '#fff1b0');
    } else if (f.art === 'kuppel') {         // Ring am Boden nach beiden Seiten
      for (const [dick, a] of [[20, 0.3], [9, 0.85], [3, 1]]) {
        g.strokeStyle = dick === 3 ? 'rgba(240,255,252,' + staerke.toFixed(3) + ')' : rgba(f, a * staerke); g.lineWidth = dick * m;
        g.beginPath(); g.ellipse(X(f.x), Y(6), weit * m, Math.min(46, 8 + weit * 0.18) * m, 0, 0, TAU); g.stroke();
      }
    } else if (f.art === 'nebelhorn') {      // Schallbögen
      for (let i = 0; i < 4; i++) {
        const a = weit - i * 34;
        if (a < R.breite) continue;
        g.strokeStyle = rgba(f, (0.95 - i * 0.2) * staerke); g.lineWidth = (12 - i * 2) * m;
        const mitte = X(f.x + dir * (a - 60)), von = dir > 0 ? -0.95 : Math.PI - 0.95;
        g.beginPath(); g.ellipse(mitte, Y(68), 60 * m, 72 * m, 0, von, von + 1.9); g.stroke();
      }
    } else {                                 // Lux: weicher Lichtkegel
      const y = R.hueft + R.rumpf + R.kopfAbstand, a = f.x + dir * D.weite;
      const v = g.createLinearGradient(X(f.x), 0, X(a), 0);
      v.addColorStop(0, rgba(f, 0.6 * staerke)); v.addColorStop(1, rgba(f, 0.08 * staerke));
      g.fillStyle = v; g.beginPath(); g.moveTo(X(f.x + dir * 14), Y(y + 10)); g.lineTo(X(a), Y(y + 80)); g.lineTo(X(a), Y(-10)); g.lineTo(X(f.x + dir * 14), Y(y - 10)); g.closePath(); g.fill();
    }
  }

  // Geblendet: kleine Sterne kreisen über dem Kopf
  function sterne(f) {
    if (!(f.blind > 0)) return;
    const R = BK.ROBOTER[f.art], y = BK.Posen.umriss(R, f).o + 8;
    for (let i = 0; i < 4; i++) {
      const w = uhr * 4 + i * TAU / 4, x = X(f.x + Math.cos(w) * 26), yy = Math.max(mass.oben + 8, Y(y + Math.sin(w) * 7));
      g.strokeStyle = '#ffe98a'; g.lineWidth = 2.5 * m; g.beginPath();
      g.moveTo(x - 6 * m, yy); g.lineTo(x + 6 * m, yy); g.moveTo(x, yy - 6 * m); g.lineTo(x, yy + 6 * m); g.stroke();
    }
  }

  // ---- Gefahren der Arenen (Regeln in gefahr.js) ----
  // Pfeile am Boden: hier kommt gleich etwas, in diese Richtung
  function pfeile(x, dir, zahl, staerke, farbe) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < zahl; i++) {
      const k = (uhr * 2.4 + 1 - i / zahl) % 1, xx = x + dir * i * 34;
      g.strokeStyle = 'rgba(' + farbe + ',' + (staerke * (0.35 + 0.65 * k)).toFixed(3) + ')'; g.lineWidth = 7 * m;
      g.beginPath(); g.moveTo(X(xx - dir * 9), Y(-1)); g.lineTo(X(xx + dir * 7), Y(-9)); g.lineTo(X(xx - dir * 9), Y(-17)); g.stroke();
    }
  }
  const puls = () => 0.65 + 0.35 * Math.sin(uhr * 11);

  function gefahrHinten(ge, kaempfer) {
    if (!ge || ge.phase === 'ruhe') return;
    const G = BK.GEFAHREN[ge.art], H = BK.WERTE.arenaBreite / 2, an = ge.phase === 'warnung' ? Math.min(1, ge.t / 0.3) : 1;
    if (ge.art === 'magnet') {
      const zu = ge.phase === 'warnung' ? Math.min(1, ge.t / (G.warnung * 0.55)) : 1, weg = ge.phase === 'aktiv' ? Math.max(0, (ge.t - G.halten) / (G.dauer - G.halten)) : 0;
      // über einem großen Roboter, der dranhängt, sitzt die Scheibe höher
      let unten = G.unten;
      for (const f of kaempfer) if (f.aktion === 'haengt' && BK.ROBOTER[f.art].bild === 'glieder') unten = Math.max(unten, BK.Posen.umriss(BK.ROBOTER[f.art], f).o - 14);
      const y = unten + 260 * (1 - zu * (2 - zu)) + 260 * weg * weg;
      ge.bildY = y;
      const an2 = ge.phase === 'warnung' ? 0.18 + 0.3 * zu * puls() : weg ? 0 : 0.6;
      if (an2) {
        // Lichtkegel und Kreis am Boden zeigen genau den Bereich, in dem man gepackt wird
        const v = g.createLinearGradient(0, Y(y), 0, Y(0));
        v.addColorStop(0, 'rgba(90,215,255,' + an2.toFixed(3) + ')'); v.addColorStop(1, 'rgba(90,215,255,' + (an2 * 0.35).toFixed(3) + ')');
        g.fillStyle = v; g.beginPath(); g.moveTo(X(ge.x - 40), Y(y)); g.lineTo(X(ge.x + 40), Y(y)); g.lineTo(X(ge.x + G.breite + 8), Y(0)); g.lineTo(X(ge.x - G.breite - 8), Y(0)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(140,235,255,' + Math.min(1, an2 * 1.8).toFixed(3) + ')'; g.lineWidth = 4 * m;
        g.beginPath(); g.ellipse(X(ge.x), Y(0), (G.breite + 8) * m, 9 * m, 0, 0, TAU); g.stroke();
      }
      const b = bilder.magnet, br = 128 * m, ho = br * b.naturalHeight / b.naturalWidth, wackel = ge.phase === 'aktiv' && !weg ? Math.sin(uhr * 40) * 1.2 * m : 0;
      g.strokeStyle = '#1d1a1c'; g.lineWidth = 3.4 * m; g.beginPath(); g.moveTo(X(ge.x) + wackel, Y(y) - ho + 2); g.lineTo(X(ge.x) + wackel, Y(y) - ho - 400 * m); g.stroke();
      g.drawImage(b, X(ge.x) - br / 2 + wackel, Y(y) - ho, br, ho);
    } else if (ge.art === 'sturm' && ge.phase === 'warnung') {
      const l = -ge.dir * H, r = l + ge.dir * G.zone;
      g.fillStyle = 'rgba(120,205,225,' + (0.32 * an * puls()).toFixed(3) + ')';
      g.beginPath(); g.moveTo(X(l - ge.dir * 90), Y(12)); g.lineTo(X(r - ge.dir * 6), Y(12)); g.lineTo(X(r + ge.dir * 6), Y(-20)); g.lineTo(X(l - ge.dir * 90), Y(-20)); g.closePath(); g.fill();
      pfeile(l + ge.dir * 26, ge.dir, 4, 0.95 * an, '225,248,255');
      if (Math.random() < 0.5) spritz(l + ge.dir * zufall(0, G.zone), 60 + 40 * ge.t, 2, 150 + 70 * ge.t, 0);
    }
  }

  // Wasserwand: Kamm bei x, läuft in Richtung dir, hinten flach auslaufend
  function wasser(x, dir, hoch2, lang, staerke) {
    const v = g.createLinearGradient(0, Y(hoch2), 0, Y(-22));
    v.addColorStop(0, 'rgba(214,243,247,' + (0.95 * staerke).toFixed(3) + ')'); v.addColorStop(0.3, 'rgba(92,176,190,' + (0.86 * staerke).toFixed(3) + ')'); v.addColorStop(1, 'rgba(22,82,98,' + (0.8 * staerke).toFixed(3) + ')');
    g.fillStyle = v;
    g.beginPath(); g.moveTo(X(x + dir * 22), Y(-20));
    g.quadraticCurveTo(X(x + dir * 4), Y(hoch2 * 0.35), X(x + dir * 26), Y(hoch2 * 0.8));
    g.quadraticCurveTo(X(x + dir * 14), Y(hoch2 * 1.12), X(x - dir * 14), Y(hoch2));
    for (let i = 1; i <= 8; i++) {
      const k = i / 8, h = hoch2 * Math.pow(1 - k, 1.7) + Math.sin(uhr * 13 + i * 1.7) * 2.6 * (1 - k);
      g.lineTo(X(x - dir * (14 + lang * k)), Y(Math.max(-16, h - 4 * k)));
    }
    g.lineTo(X(x - dir * (14 + lang)), Y(-20)); g.closePath(); g.fill();
    // Strömung: helle Linien, die im Wasser nach vorn ziehen
    g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const k = 0.12 + i * 0.12, h = hoch2 * Math.pow(1 - k, 1.7) * (0.35 + 0.4 * ((i * 0.37) % 1)), l = 16 + (i * 13) % 22, zug = (uhr * 90 + i * 17) % 26;
      g.strokeStyle = 'rgba(225,247,250,' + (0.42 * staerke * (1 - k * 0.6)).toFixed(3) + ')'; g.lineWidth = 2.2 * m;
      const xx = x - dir * (14 + lang * k) + dir * zug;
      g.beginPath(); g.moveTo(X(xx), Y(h - 6)); g.quadraticCurveTo(X(xx + dir * l * 0.5), Y(h - 1), X(xx + dir * l), Y(h + 3)); g.stroke();
    }
    // Schaumkamm
    for (let i = 0; i < 9; i++) kreis(X(x + dir * (20 - i * 7) + Math.sin(uhr * 17 + i) * 2), Y(hoch2 * (0.92 + 0.1 * Math.sin(i * 1.9 + uhr * 9)) - i * 1.6), (6.5 - i * 0.45) * m, 'rgba(245,253,255,' + (0.9 * staerke).toFixed(3) + ')');
  }

  function gefahrVorn(ge) {
    if (!ge || ge.phase === 'ruhe') return;
    const G = BK.GEFAHREN[ge.art], H = BK.WERTE.arenaBreite / 2;
    if (ge.art === 'welle') {
      if (ge.phase === 'warnung') {
        // Pfeile am Bildrand, damit man sie auch bei naher Ansicht sieht
        const rand = kam.cx - ge.dir * (breite / 2 / m - 26), x = ge.dir > 0 ? Math.max(rand, -H - 40) : Math.min(rand, H + 40);
        pfeile(x, ge.dir, 5, Math.min(1, ge.t / 0.25), '150,230,245');
        g.fillStyle = 'rgba(120,205,220,' + (0.35 * puls()).toFixed(3) + ')';
        g.fillRect(Math.min(X(x - ge.dir * 60), X(x + ge.dir * 120 * ge.t)), Y(-19), Math.abs(120 * ge.t + 60) * m, 5 * m);
      } else {
        const aus = Math.min(1, (G.dauer - ge.t) / 0.3);
        wasser(ge.x, ge.dir, 44, 210, aus);
        if (Math.random() < 0.7) spritz(ge.x + ge.dir * 14, 40, 2, 170, ge.dir * 260);
      }
    } else if (ge.art === 'sturm' && ge.phase === 'aktiv') {
      const k = Math.min(1, ge.t / 0.16), ab = Math.max(0, (ge.t - 0.3) / (G.dauer - 0.3));
      wasser(-ge.dir * H + ge.dir * (G.zone * (0.35 + 0.65 * k) + 60 * ab), ge.dir, 175 * k * Math.pow(1 - ab, 1.6) + 6, G.zone + 120, 1 - ab * 0.9);
    }
  }

  function zeichne(spiel, dt) {
    if (!g) return;
    if (spiel.still <= 0) effekte(dt, spiel.kaempfer); else effekte(dt * 0.15, spiel.kaempfer);
    const boxen = spiel.kaempfer.map(f => BK.Posen.umriss(BK.ROBOTER[f.art], f));
    BK.Kamera.schritt(kam, dt, boxen, mass, hoch);
    m = kam.m; mx = breite / 2 - kam.cx * m; boden = kam.boden;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = himmel; g.fillRect(0, 0, breite, hoehe);
    g.save();
    if (ruck > 0.4) g.translate(Math.sin(uhr * 90) * ruck * m, Math.cos(uhr * 117) * ruck * 0.6 * m);
    g.drawImage(welt, X(WELT.l), Y(WELT.o), (WELT.r - WELT.l) * m, (WELT.o - WELT.u) * m);
    gefahrHinten(spiel.gefahr, spiel.kaempfer);
    // Wer gerade angreift, liegt vorne
    const vorn = ['schlag', 'tritt', 'spezial'].includes(spiel.kaempfer[1].aktion) ? 1 : 0;
    for (const f of spiel.kaempfer) spezialHinten(f);
    zeichneRoboter(spiel.kaempfer[1 - vorn], 1 - vorn);
    zeichneRoboter(spiel.kaempfer[vorn], vorn);
    for (let i = 0; i < 2; i++) { spezialVorn(spiel.kaempfer[i], spiel.kaempfer[1 - i]); sterne(spiel.kaempfer[i]); }
    gefahrVorn(spiel.gefahr);
    for (const s of schilde) schild(spiel.kaempfer[s.wer], 1 - s.t / 0.5);
    for (const p of rauch) kreis(X(p.x), Y(p.y), p.r * m, 'rgba(' + p.farbe + ',' + (0.45 * (1 - p.t / p.d)).toFixed(3) + ')');
    for (const p of schrauben) {
      g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.w); g.scale(p.gross, p.gross); g.globalAlpha = Math.min(1, (1.1 - p.t) * 3);
      g.fillStyle = '#c3ccd4'; g.strokeStyle = '#3a434b'; g.lineWidth = 1;
      g.beginPath(); g.rect(-2 * m, -5 * m, 4 * m, 10 * m); g.fill(); g.stroke();
      g.beginPath(); g.rect(-4.5 * m, -7.5 * m, 9 * m, 4 * m); g.fill(); g.stroke();
      g.restore(); g.globalAlpha = 1;
    }
    for (const p of ringe) {
      const k = p.t / 0.18;
      g.strokeStyle = 'rgba(' + p.farbe + ',' + (1 - k).toFixed(3) + ')'; g.lineWidth = 5 * m * (1 - k) + 1;
      g.beginPath(); g.arc(X(p.x), Y(p.y), p.r * (0.3 + 0.7 * k) * m, 0, TAU); g.stroke();
    }
    for (const p of funken) {
      g.strokeStyle = p.farbe; g.lineWidth = p.dick * m; g.lineCap = 'round';
      g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(p.x - p.vx * 0.025), Y(p.y - p.vy * 0.025)); g.stroke();
    }
    for (const p of rufe) {
      const f = spiel.kaempfer[p.wer], R = BK.ROBOTER[f.art], b = BK.Posen.umriss(R, f);
      const groesse = Math.max(15, 17 * m) * (p.gross || 1), y = Math.max(mass.oben + groesse * 0.6, Y(b.o) - groesse * 0.5);
      g.font = '800 ' + groesse.toFixed(0) + 'px ui-rounded, system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.globalAlpha = Math.max(0, Math.min(1, ((p.dauer || 0.8) - p.t) * 4));
      const text = p.text || 'Gedeckt!', halb = g.measureText(text).width / 2 + 4, tx = Math.max(halb, Math.min(breite - halb, X(f.x)));
      g.strokeStyle = '#0a2533'; g.lineWidth = 5; g.strokeText(text, tx, y);
      g.fillStyle = p.farbe || '#9fdcff'; g.fillText(text, tx, y);
      g.globalAlpha = 1;
    }
    g.restore();
    // Blendlicht: höchstens ein weiches Aufhellen (in 0,3 s heller, dann langsam zurück)
    if (hell >= 0) {
      const a = 0.38 * (hell < 0.3 ? hell / 0.3 : 1 - (hell - 0.3) / 0.6);
      g.fillStyle = 'rgba(255,248,220,' + Math.max(0, a).toFixed(3) + ')'; g.fillRect(0, 0, breite, hoehe);
    }
  }

  // Für die Prüfung: nur diesen Roboter auf eine leere Fläche zeichnen (misst, ob der Umriss stimmt)
  function figurAuf(flaeche, f, mm, nullX, nullY, alsGegner) {
    const alt = [g, m, mx, boden];
    g = flaeche.getContext('2d'); m = mm; mx = nullX; boden = nullY;
    g.clearRect(0, 0, flaeche.width, flaeche.height);
    const schatten = f.y, war = gleich;
    if (alsGegner) gleich = true;
    zeichneRoboter(f, alsGegner ? 1 : 0);
    gleich = war;
    [g, m, mx, boden] = alt;
    return schatten;
  }

  // Werkstatt: der Roboter (Kämpfer 0, in seiner Farbe) so groß wie möglich auf einer eigenen Fläche
  function vorschau(c, art) {
    const r = c.getBoundingClientRect(), dpi = Math.min(2, window.devicePixelRatio || 1), R = BK.ROBOTER[art];
    c.width = Math.max(1, Math.round(r.width * dpi)); c.height = Math.max(1, Math.round(r.height * dpi));
    const f = BK.Logik.neu(art, 'still').kaempfer[0];
    f.x = 0; f.pose = BK.Posen.grundPose(R, 0);
    const o = BK.Posen.umriss(R, f), mm = Math.min(c.width / (o.r - o.l + 10), c.height / (o.o + 16));
    figurAuf(c, f, mm, c.width / 2 - (o.l + o.r) / 2 * mm, c.height - 9 * mm);
  }

  BK.Bild = { farbe: farbe, vorschau: vorschau, laden: laden, bereit: istBereit, groesse: groesse, zeichne: zeichne, ereignis: ereignis, leeren: leeren, figurAuf: figurAuf, sicht: () => ({ X: X, Y: Y, m: m }) };
})(typeof window !== 'undefined' ? window : globalThis);
