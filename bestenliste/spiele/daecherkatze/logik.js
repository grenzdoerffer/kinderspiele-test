// Spielregeln der Dächerkatze: Bewegung in festen Rechenschritten, ohne Oberfläche (auch für das Prüfwerkzeug).
// Maße: x nach rechts, y nach unten; (x, y) der Katze = Mitte ihrer Pfoten.
(function (ziel) {
  'use strict';

  // Alle Werte für Tempo, Sprung und Schwerkraft stehen hier.
  const WERTE = {
    SCHRITT: 1 / 120,          // Länge eines Rechenschritts in Sekunden
    TEMPO: 300,                // höchstes Lauftempo (Einheiten je Sekunde)
    BESCHLEUNIGEN: 2200,
    BREMSEN: 2800,             // nach dem Loslassen am Boden
    LUFT_BESCHLEUNIGEN: 1800,
    LUFT_BREMSEN: 1500,
    SCHWERKRAFT: 1900,
    SPRUNG: 760,               // Absprungtempo -> langer Druck etwa 152 hoch
    DOPPELSPRUNG: 700,         // etwa 129 hoch, immer voll (Loslassen kappt ihn nicht)
    LOSLASSEN: 260,            // Steigtempo des ersten Sprungs wird beim Loslassen darauf gekappt
    MIN_HALTEN: 0.07,          // so lange steigt auch der kürzeste Sprung voll
    FALLTEMPO: 900,            // höchstes Falltempo
    KANTEN_GNADE: 0.1,         // Sprung noch nach dem Verlassen der Kante
    SPRUNG_PUFFER: 0.12,       // Druck kurz vor der Landung zählt
    KANTENHILFE: 10,           // so knapp unter der Dachkante wird die Katze hinaufgehoben
    FEDER: 940,                // Absprungtempo von der Markise
    KATZE_B: 44,
    KATZE_H: 38,
    ABSTURZ: 170,              // so tief unter den Dächern ringsum geht es zurück
    WACKELN: 0.7,              // so lange wackelt ein Ziegel, bevor er fällt
    FANG: 14,                  // Fangweite für Glühwürmchen
    // Dampfrohr: erst zischt es, dann stößt es, dann ist Ruhe
    DAMPF_WARNT: 0.7,
    DAMPF_STOSST: 0.7,
    DAMPF_BREIT: 24,           // halbe Breite der Säule
    DAMPF_HOCH: 230,           // Höhe der Säule über dem Dach
    SCHUB_HOCH: 620,
    SCHUB_ZURUECK: 260,
    SCHUB_DAUER: 0.35,         // so lange lässt sich nicht lenken
    // Tauben: berührt am Boden, bremsen sie kurz
    TAUBE_SCHRECK: 0.25,
    TAUBE_BREMSE: 0.35,
    TAUBE_TEMPO: 150,
    // Aufwind: warme Luft trägt die Katze nach oben, bis zur Oberkante der Säule
    WIND_STEIGEN: 240,
    WIND_ZUG: 3600,
    WIND_WARNT: 0.8,           // so lange vorher wächst die Säule sichtbar nach oben
    WIND_ENDET: 0.8,           // so lange vorher verblasst sie, trägt aber noch
    // Goldfalter: fliegt vor der Katze her und bleibt erst an der letzten Stelle sitzen
    FALTER_NAH: 190,
    FALTER_TEMPO: 560,
    FALTER_FANG: 20,
    // Wasser (nur Strecken mit "wasser")
    SCHWIMM_TEMPO: 130,
    SCHWIMM_ZUG: 900,          // Beschleunigen im Wasser
    TIEF: 26,                  // so weit liegen die Pfoten beim Schwimmen unter der Oberfläche
    TAUCHEN: 0.45,             // kurz untergetaucht nach dem Platsch
    KLETTERN: 0.4,             // so lange braucht sie zum Hinaufklettern
    WASSER_SPRUNG: 540,        // kleiner Hüpfer aus dem Wasser, danach Doppelsprung
    SCHUETTELN: 0.6,
    STROEMUNG_WARNT: 1.5,      // so lange vorher kündigt sich die Strömung an
    GRIFF_WEITE: 5,            // so nah muss sie an einem Halt sein
    PFUETZEN_NASS: 4,          // so lange hinterlässt sie nasse Pfotenspuren
    // Seerose: sinkt, bleibt unten, taucht wieder auf
    ROSE_SINKT: 0.6,
    ROSE_UNTEN: 2.4,
    ROSE_AUF: 0.5,
    ROSE_TIEF: 60
  };
  const E = 1e-6;
  // leben 0 = unbegrenzt; ein Sturz oder ein Bad im Fluss kostet eines; stroemung: so viele Sekunden am Stück im Wasser, dann zieht sie die Katze zur letzten Lampe (0 = nie)
  const STUFEN = { leicht: { nr: 0, leben: 0, stroemung: 0 }, mittel: { nr: 1, leben: 3, stroemung: 5 }, schwer: { nr: 2, leben: 2, stroemung: 3 }, meister: { nr: 3, leben: 1, stroemung: 3 } };
  // Im Spiel heißen mittel, schwer und meister Leicht, Mittel und Schwer. leicht gibt es nur noch hier und in den Prüfungen.
  // So hoch liegt die Trittfläche über dem Wasser (Teile mit "art")
  const UEBER = { stein: 28, rose: 14, stamm: 22, boot: 25, floss: 21, hausboot: 88, steg: 40 };
  const SEGEL_HOCH = 80;       // das Sprungtuch über dem Floß
  const EIMER = 500;

  // Aus den Streckendaten werden für eine Stufe feste Lagen. Werte dürfen [leicht, mittel, schwer, meister] sein.
  function bauen(daten, stufe) {
    stufe = STUFEN[stufe] ? stufe : 'leicht';
    const nr = STUFEN[stufe].nr, w = v => Array.isArray(v) ? v[Math.min(nr, v.length - 1)] : v;     // fehlt ein Wert, gilt der letzte
    const daecher = [], stege = [], gluehwuerm = [], laternen = [], dampf = [], tauben = [], wind = [], falter = [];
    let x = 0, y = 0, turmY = 0;
    daecher.push({ x: -700, b: 700, y: -420, art: 'mauer' });    // hohe Mauer links vom Start
    const wasser = daten.wasser === undefined ? null : daten.wasser, pfuetzen = [];
    daten.teile.forEach(t => {
      const luecke = w(t.l) || 0, b = w(t.b), vorY = y;
      // Teile im Fluss (art) liegen fest über dem Wasser; das Ufer danach behält seine Höhe
      if (t.art) {
        (t.lg || []).forEach(g => gluehwuerm.push({ x: x + g[0] * luecke, y: wasser - g[1] }));
        x += luecke;
        const beweg = w(t.beweg), oben = wasser - UEBER[t.art];
        const teil = { art: t.art, x: x, b: b, y: oben };
        if (beweg) Object.assign(teil, { achse: beweg.weg ? 'x' : undefined, weg: beweg.weg || 0, periode: beweg.periode || 3, phase: beweg.phase || 0, wippe: beweg.wippe || 0 });
        if (t.art === 'stamm') teil.roll = w(t.roll);
        if (t.art === 'rose') teil.warte = w(t.warte);
        stege.push(teil);
        if (t.segel) stege.push(Object.assign({}, teil, { art: 'markise', segel: true, x: x + (b - w(t.segel)) / 2, b: w(t.segel), y: oben - SEGEL_HOCH }));
        (t.gw || []).forEach(g => gluehwuerm.push({ x: x + g[0] * b, y: oben - g[1] }));
        if (t.falter) falter.push({ x: x + t.falter[0] * b, y: oben - t.falter[1] });
        x += b;
        return;
      }
      y = vorY - (w(t.dh) || 0);
      // markise2 / korb2: eine zweite Sprungfläche oder Plattform in derselben Lücke
      for (const m of [t.markise, t.markise2]) if (m) stege.push({ art: 'markise', x: x + w(m.ab), b: w(m.b), y: vorY + 140 });
      for (const k of [t.korb, t.korb2]) {
        const korb = k && w(k);
        if (korb) stege.push({ art: 'korb', x: x + korb.ab, b: korb.b, y: vorY, achse: korb.achse, weg: korb.weg, periode: korb.periode, phase: korb.phase || 0, hub: korb.hub || 0 });
      }
      const luft = t.wind && w(t.wind);
      if (luft) wind.push({ x: x + luft.ab, b: luft.b, y: vorY, oben: vorY - luft.hoch, an: luft.an || 0, periode: luft.periode || 0, phase: luft.phase || 0 });
      (t.lg || []).forEach(g => gluehwuerm.push({ x: x + g[0] * luecke, y: vorY - g[1] }));
      x += luecke;
      const bruch = w(t.broeckel);
      const teil = { x: x, b: b, y: y, art: bruch ? 'broeckel' : wasser === null ? 'dach' : 'ufer', name: t.name };
      (bruch ? stege : daecher).push(teil);
      (t.pf || []).forEach(p => pfuetzen.push({ x: x + p[0] * b, b: p[1], y: y }));
      (t.gw || []).forEach(g => gluehwuerm.push({ x: x + g[0] * b, y: y - g[1] }));
      if (t.laterne !== undefined) laternen.push({ x: x + t.laterne * b, y: y });
      if (t.falter) falter.push({ x: x + t.falter[0] * b, y: y - t.falter[1] });
      // Dampfrohr und Tauben auf diesem Dach
      const rohr = t.dampf && w(t.dampf);
      if (rohr) dampf.push({ x: x + rohr.at * b, y: y, periode: rohr.periode, phase: rohr.phase || 0 });
      const schwarm = t.tauben && w(t.tauben);
      if (schwarm) tauben.push({ x: x + schwarm.at * b, y: y, n: schwarm.n, nah: nr ? 170 : 430 });
      if (t.name === 'turm') turmY = y;
      x += b;
    });
    const letztes = daecher[daecher.length - 1];
    const s = {
      name: daten.name, welt: daten.welt, stufe: stufe, leben: daten.leben ? w(daten.leben) : STUFEN[stufe].leben,
      daecher: daecher, stege: stege, gluehwuerm: gluehwuerm, laternen: laternen, dampf: dampf, tauben: tauben, wind: wind, falter: falter,
      taubenZier: nr === 0,                     // Leicht: die Tauben sind nur Zierde
      wasser: wasser, stroemung: wasser === null ? 0 : STUFEN[stufe].stroemung, pfuetzen: pfuetzen,
      startX: 160, startY: daecher[1].y, turmY: turmY,
      zielX: letztes.x + daten.zielAb, ende: letztes.x + letztes.b, raum: {}
    };
    // nach Abschnitten sortiert, damit jeder Rechenschritt nur die Nachbarschaft ansieht
    for (let k = -3; k <= Math.ceil(s.ende / EIMER) + 2; k++) {
      const von = k * EIMER - 500, bis = (k + 1) * EIMER + 500, drin = f => f.x < bis && f.x + (f.b || 0) + (f.weg || 0) > von - (f.weg || 0);
      const n = s.raum[k] = { d: daecher.filter(drin), st: [], g: [] };
      stege.forEach((f, i) => { if (drin(f)) n.st.push(i); });
      gluehwuerm.forEach((f, i) => { if (drin(f)) n.g.push(i); });
      if (wasser !== null) { n.linie = 1e9; continue; }       // im Fluss stürzt niemand ab
      let tief = -1e9;
      n.d.forEach(f => { if (f.art !== 'mauer' && f.y > tief) tief = f.y; });
      n.st.forEach(i => { const f = stege[i], u = f.y + (f.achse === 'y' ? f.weg : 0); if (u > tief) tief = u; });
      n.linie = tief + WERTE.ABSTURZ;
    }
    return s;
  }

  const nah = (s, x) => s.raum[Math.floor(x / EIMER)] || s.raum[0];

  // Weht der Aufwind? 'weht', 'warnt' (gleich geht es los) oder 'ruhe'. Ohne periode weht er immer.
  function windPhase(f, t) {
    if (!f.periode) return 'weht';
    const u = ((t + f.phase) % f.periode + f.periode) % f.periode;
    return u < f.an ? 'weht' : u >= f.periode - WERTE.WIND_WARNT ? 'warnt' : 'ruhe';
  }
  // Fürs Bild: wie hoch die Säule steht (1 = trägt, dazwischen = wächst gerade, 0 = Ruhe) und wie kräftig sie ist
  function windSaeule(f, t) {
    const p = windPhase(f, t);
    if (!f.periode) return { hoch: 1, kraft: 1 };
    const u = ((t + f.phase) % f.periode + f.periode) % f.periode;
    if (p === 'weht') return { hoch: 1, kraft: Math.min(1, 0.45 + 0.55 * (f.an - u) / WERTE.WIND_ENDET) };
    return p === 'warnt' ? { hoch: 1 - (f.periode - u) / WERTE.WIND_WARNT, kraft: 1 } : { hoch: 0, kraft: 0 };
  }
  // In welchem Aufwind die Katze ist (-1 = keiner). Wen er einmal trägt (z.wind), den trägt er bis hinüber, auch wenn der Stoß endet.
  function imWind(z, s) {
    if (z.wind >= 0 && !(z.x > s.wind[z.wind].x && z.x < s.wind[z.wind].x + s.wind[z.wind].b)) z.wind = -1;
    return s.wind.findIndex((f, i) => z.x > f.x && z.x < f.x + f.b && z.y > f.oben && (z.wind === i || windPhase(f, z.zeit) === 'weht'));
  }
  // Wo der Goldfalter gerade ist
  function falterOrt(z, s) {
    const ziel = s.falter[z.falter], von = s.falter[Math.max(0, z.falter - 1)];
    const weg = Math.hypot(ziel.x - von.x, ziel.y - von.y), a = weg ? Math.min(1, (z.zeit - z.falterSeit) * WERTE.FALTER_TEMPO / weg) : 1;
    return { x: von.x + (ziel.x - von.x) * a, y: von.y + (ziel.y - von.y) * a - Math.sin(Math.PI * a) * 60, sitzt: a >= 1 };
  }
  function falterSchritt(z, s) {
    if (z.falterDa || !s.falter.length) return;
    const p = falterOrt(z, s), W = WERTE;
    if (!p.sitzt) return;
    if (z.falter < s.falter.length - 1) {
      if (z.x > p.x - W.FALTER_NAH) { z.falter++; z.falterSeit = z.zeit; z.ereignisse.push('falterflug'); }
    } else if (Math.abs(p.x - z.x) < W.KATZE_B / 2 + W.FALTER_FANG && p.y > z.y - W.KATZE_H - W.FALTER_FANG && p.y < z.y + W.FALTER_FANG) {
      z.falterDa = true; z.ereignisse.push('falter');
      if (s.leben) z.leben++;                 // schenkt ein Leben
    }
  }

  // Wo ein Steg zur Zeit t ist (hub: eine Schaukel steigt an beiden Enden an)
  function lage(m, t) {
    if (!m.achse && !m.wippe) return m;
    const v = m.achse ? m.weg * Math.sin(2 * Math.PI * (t / m.periode + m.phase)) : 0;
    const w = m.wippe ? m.wippe * Math.sin(2 * Math.PI * (t / 2.3 + (m.phase || 0) + m.x / 700)) : 0;
    return m.achse === 'y' ? { x: m.x, y: m.y + v + w, b: m.b } : { x: m.x + v, y: m.y + w - (m.hub ? m.hub * (v / m.weg) * (v / m.weg) : 0), b: m.b };
  }
  // Wie tief eine Seerose gerade gesunken ist (0 = oben)
  function gesunken(z, i, t) {
    const seit = z.sink[i];
    if (seit === undefined) return 0;
    const W = WERTE, u = t - seit;
    if (u < W.ROSE_SINKT) return W.ROSE_TIEF * u / W.ROSE_SINKT;
    if (u < W.ROSE_SINKT + W.ROSE_UNTEN) return W.ROSE_TIEF;
    return Math.max(0, W.ROSE_TIEF * (1 - (u - W.ROSE_SINKT - W.ROSE_UNTEN) / W.ROSE_AUF));
  }
  // Lage eines Stegs im laufenden Spiel (mit gesunkener Seerose)
  function ort(z, s, i, t) {
    const p = lage(s.stege[i], t), tief = gesunken(z, i, t);
    return tief ? { x: p.x, y: p.y + tief, b: p.b } : p;
  }
  const da = (z, i) => (z.bruch[i] === undefined || z.zeit - z.bruch[i] < WERTE.WACKELN) && gesunken(z, i, z.zeit) < 22;

  function neuerZustand(s) {
    return {
      x: s.startX, y: s.startY, vx: 0, vy: 0, boden: true, richtung: 1,
      gnade: WERTE.KANTEN_GNADE, puffer: 0, luftsprung: true, steigt: false, seitSprung: 0,
      zeit: 0, rest: 0, fertig: false, verloren: false, stuerze: 0, leben: s.leben, lauf: 0,
      wasser: false, wasserZeit: 0, nass: false, tauch: 0, griff: null, griffZeit: 0, griffSeite: 0, baeder: 0, schuettel: 0, nassBis: 0, pfWeg: 0, paddel: 0, warnt: 0, steh: {}, sink: {},
      laterne: -1, auf: -1, bruch: {}, schub: 0, bremse: 0, dampfNr: {}, aufgeflogen: {}, angestossen: {}, gesammelt: s.gluehwuerm.map(() => false), anzahl: 0, falter: 0, falterSeit: -9, falterDa: false, getragen: false, wind: -1, ereignisse: []
    };
  }
  function klon(z) {
    const c = Object.assign({}, z);
    for (const k of ['bruch', 'dampfNr', 'aufgeflogen', 'angestossen', 'steh', 'sink']) c[k] = Object.assign({}, z[k]);
    c.gesammelt = z.gesammelt.slice(); c.ereignisse = [];
    return c;
  }

  // Zustand eines Dampfrohrs zur Zeit t: 'warnt', 'stoesst' oder 'ruhe'; dazu die Nummer des Stoßes
  const dampfTakt = (d, t) => Math.floor((t + d.phase) / d.periode);
  function dampfPhase(d, t) {
    const u = ((t + d.phase) % d.periode + d.periode) % d.periode;
    return u < WERTE.DAMPF_WARNT ? 'warnt' : u < WERTE.DAMPF_WARNT + WERTE.DAMPF_STOSST ? 'stoesst' : 'ruhe';
  }
  // Taube k eines Schwarms, "seit" Sekunden nach dem Aufschrecken (seit < 0: sitzt). Sie fliegt schräg nach oben links.
  function taube(f, k, seit) {
    const x = f.x + (k - (f.n - 1) / 2) * 34;
    if (seit < 0) return { x: x, y: f.y, lage: 'sitzt' };
    const u = seit - WERTE.TAUBE_SCHRECK - k * 0.05;
    if (u <= 0) return { x: x, y: f.y, lage: 'schreck' };
    return { x: x - (90 + k * 25) * u, y: f.y - (130 - k * 8) * u - 220 * u * u, lage: 'fliegt' };
  }

  // Dampf und Tauben: nur auf Strecken, die welche haben
  function hindernisse(z, s, dt) {
    const W = WERTE;
    s.dampf.forEach((d, i) => {
      const jetzt = dampfPhase(d, z.zeit);
      if (Math.abs(d.x - z.x) < 700 && jetzt !== dampfPhase(d, z.zeit - dt)) {
        if (jetzt === 'warnt') z.ereignisse.push('zisch'); else if (jetzt === 'stoesst') z.ereignisse.push('dampf');
      }
      if (jetzt !== 'stoesst' || z.dampfNr[i] === dampfTakt(d, z.zeit)) return;
      if (Math.abs(z.x - d.x) >= W.DAMPF_BREIT || z.y > d.y + 2 || z.y < d.y - W.DAMPF_HOCH) return;
      z.dampfNr[i] = dampfTakt(d, z.zeit);                // jeder Stoß trifft höchstens einmal
      z.vy = -W.SCHUB_HOCH; z.vx = -W.SCHUB_ZURUECK; z.schub = W.SCHUB_DAUER;
      z.boden = false; z.auf = -1; z.gnade = 0; z.steigt = false; z.luftsprung = true;
    });
    s.tauben.forEach((f, i) => {
      if (z.aufgeflogen[i] === undefined) {
        const vor = f.x - z.x;
        if (vor < f.nah && vor > -60 && z.y < f.y + 60 && z.y > f.y - 250) { z.aufgeflogen[i] = z.zeit; z.ereignisse.push('tauben'); }
        return;
      }
      if (s.taubenZier || z.angestossen[i] || !z.boden) return;      // nur am Boden: nie mitten im Sprung
      for (let k = 0; k < f.n; k++) {
        const p = taube(f, k, z.zeit - z.aufgeflogen[i]);
        if (p.lage === 'fliegt' && Math.abs(p.x - z.x) < 34 && p.y > z.y - 52 && p.y < z.y + 10) { z.angestossen[i] = true; z.bremse = W.TAUBE_BREMSE; }
      }
    });
  }

  const ueber = (x, f) => x + WERTE.KATZE_B / 2 > f.x + E && x - WERTE.KATZE_B / 2 < f.x + f.b - E;

  // Würde die Katze innerhalb der Pufferzeit ohnehin landen?
  function landetGleich(z, s) {
    if (z.vy <= 0) return false;
    const t = WERTE.SPRUNG_PUFFER;
    const weg = z.vy * t + 0.5 * WERTE.SCHWERKRAFT * t * t;
    const x = z.x + z.vx * t / 2, n = nah(s, x);
    const trifft = f => ueber(x, f) && f.y >= z.y - E && f.y - z.y <= weg;
    return n.d.some(trifft) || n.st.some(i => da(z, i) && trifft(ort(z, s, i, z.zeit)));
  }

  function springe(z, tempo, art) {
    z.vy = -tempo; z.boden = false; z.gnade = 0; z.puffer = 0; z.auf = -1;
    z.steigt = art === 'sprung'; z.seitSprung = 0;
    z.ereignisse.push(art);
  }

  function naehern(wert, soll, stufe) {
    return wert < soll ? Math.min(soll, wert + stufe) : Math.max(soll, wert - stufe);
  }

  // Worauf steht die Katze? -1 = nichts, -2 = festes Dach, sonst Nummer des Stegs
  function traeger(z, s) {
    const n = nah(s, z.x);
    for (const d of n.d) if (Math.abs(d.y - z.y) < 0.01 && ueber(z.x, d)) return -2;
    for (const i of n.st) {
      if (s.stege[i].art === 'markise' || !da(z, i)) continue;
      const p = ort(z, s, i, z.zeit);
      if (Math.abs(p.y - z.y) < 0.01 && ueber(z.x, p)) return i;
    }
    return -1;
  }

  function zurueck(z, s) {
    const l = z.laterne >= 0 ? s.laternen[z.laterne] : { x: s.startX, y: s.startY };
    z.x = l.x; z.y = l.y; z.vx = 0; z.vy = 0;
    z.boden = true; z.steigt = false; z.luftsprung = true; z.puffer = 0;
    z.gnade = WERTE.KANTEN_GNADE; z.richtung = 1; z.auf = -1; z.bruch = {};
    z.schub = 0; z.bremse = 0; z.aufgeflogen = {}; z.angestossen = {};
    z.wasser = false; z.wasserZeit = 0; z.nass = false; z.tauch = 0; z.griff = null; z.griffZeit = 0; z.schuettel = 0; z.nassBis = 0; z.warnt = 0; z.steh = {}; z.sink = {};
  }

  function sammeln(z, s, n) {
    // Glühwürmchen und Laternen
    for (const i of n.g) {
      if (z.gesammelt[i]) continue;
      const g = s.gluehwuerm[i];
      if (Math.abs(g.x - z.x) < WERTE.KATZE_B / 2 + WERTE.FANG && g.y > z.y - WERTE.KATZE_H - WERTE.FANG && g.y < z.y + WERTE.FANG) {
        z.gesammelt[i] = true; z.anzahl++; z.ereignisse.push('licht');
      }
    }
    falterSchritt(z, s);
    while (z.laterne + 1 < s.laternen.length && z.x >= s.laternen[z.laterne + 1].x) { z.laterne++; z.ereignisse.push('laterne'); }
  }

  // ---------- Wasser ----------
  const unterWasser = y => y + WERTE.TIEF;
  function eintauchen(z, s) {
    z.wasser = true; z.boden = false; z.steigt = false; z.auf = -1; z.wind = -1; z.gnade = 0; z.griff = null;
    z.y = unterWasser(s.wasser); z.vy = 0; z.vx *= 0.4; z.tauch = WERTE.TAUCHEN; z.paddel = 0; z.luftsprung = false; z.puffer = 0;
    z.ereignisse.push('platsch');
    if (z.nass) return;                       // ein Hüpfer zurück ins Wasser zählt nicht noch einmal
    z.nass = true; z.baeder++;
    // Mittel und Schwer: jedes Bad kostet sofort ein Leben, egal wie die Katze wieder herauskommt
    if (s.leben) { z.ereignisse.push('leben'); if (--z.leben <= 0) z.verloren = true; }
  }
  function trocken(z) {
    z.nass = false; z.wasserZeit = 0; z.warnt = 0; z.schuettel = WERTE.SCHUETTELN;
    z.ereignisse.push('schuettel');
  }
  // Der Halt, an dem die schwimmende Katze gerade ist: Ufer (nr < 0) oder Steg
  function halt(z, s, nr, t) { return nr < 0 ? s.daecher[-nr - 1] : ort(z, s, nr, t); }
  function beruehrt(z, f) {
    const h = WERTE.KATZE_B / 2 + WERTE.GRIFF_WEITE;
    return z.x + h > f.x && z.x - h < f.x + f.b;
  }
  function greifen(z, s, n) {
    for (const i of n.st) {
      const m = s.stege[i];
      if (m.art !== 'markise' && m.art !== 'korb' && da(z, i) && beruehrt(z, ort(z, s, i, z.zeit))) return i;
    }
    for (const d of n.d) if (d.art === 'ufer' && d.y < s.wasser && beruehrt(z, d)) return -s.daecher.indexOf(d) - 1;
    return null;
  }

  function schwimmen(z, eingabe, s, dt) {
    const W = WERTE, dir = (eingabe.rechts ? 1 : 0) - (eingabe.links ? 1 : 0);
    z.tauch = Math.max(0, z.tauch - dt);
    z.wasserZeit += dt;
    z.vx = naehern(z.vx, dir * W.SCHWIMM_TEMPO, W.SCHWIMM_ZUG * dt);
    if (dir) z.richtung = dir;
    let nx = z.x + z.vx * dt;
    const n = nah(s, nx);
    for (const d of n.d) {                   // Ufer und Mauern halten auf
      if (z.y <= d.y + E || !ueber(nx, d)) continue;
      nx = nx < d.x + d.b / 2 ? d.x - W.KATZE_B / 2 : d.x + d.b + W.KATZE_B / 2;
      z.vx = 0;
    }
    z.lauf += Math.abs(nx - z.x);
    z.x = nx;
    z.y = unterWasser(s.wasser);

    // Halt greifen; wer wegschwimmt, lässt wieder los
    if (z.griff !== null) {
      const nr = z.griff;
      if ((nr >= 0 && !da(z, nr)) || (dir && z.griffSeite && dir !== z.griffSeite)) z.griff = null;
      else if (nr >= 0) {                     // ein Boot nimmt sie mit
        const p0 = ort(z, s, nr, z.zeit - dt), p1 = ort(z, s, nr, z.zeit);
        z.x += p1.x - p0.x;
      }
    }
    if (z.griff === null) {
      const nr = greifen(z, s, n);
      if (nr !== null) {
        const f = halt(z, s, nr, z.zeit);
        const seite = z.x < f.x ? 1 : z.x > f.x + f.b ? -1 : 0;
        if (!(dir && seite && dir !== seite)) { z.griff = nr; z.griffSeite = seite; z.griffZeit = 0; z.ereignisse.push('halt'); }
      }
    }
    if (z.puffer > E && z.tauch < W.TAUCHEN - 0.15) {          // Hüpfer aus dem Wasser
      z.wasser = false; z.griff = null;
      springe(z, W.WASSER_SPRUNG, 'sprung');
      z.steigt = false; z.luftsprung = true;
      return;
    }
    z.puffer = Math.max(0, z.puffer - dt);
    if (z.griff !== null) {
      z.griffZeit += dt;
      if (z.griffZeit >= W.KLETTERN - E) {
        const nr = z.griff, f = halt(z, s, nr, z.zeit);
        z.x = Math.max(f.x, Math.min(f.x + f.b, z.x));
        z.y = f.y; z.vx = 0; z.vy = 0; z.wasser = false; z.boden = true; z.luftsprung = true; z.gnade = W.KANTEN_GNADE;
        z.auf = nr >= 0 ? nr : -1; z.griff = null;
        trocken(z);
        return;
      }
    }
    // Paddeln, Strudel und Strömung
    const eng = s.stroemung && z.wasserZeit > s.stroemung - W.STROEMUNG_WARNT;
    z.paddel -= dt;
    if (z.paddel <= 0) { z.paddel = eng ? 0.18 : 0.42; if (Math.abs(z.vx) > 20 || eng) z.ereignisse.push('paddeln'); }
    if (eng) { z.warnt -= dt; if (z.warnt <= 0) { z.warnt = 0.6; z.ereignisse.push('strudel'); } }
    if (s.stroemung && z.wasserZeit >= s.stroemung && z.griff === null) {      // wer sich festhält, ist gerettet
      z.stuerze++;
      z.ereignisse.push('stroemung');         // das Leben hat schon das Bad gekostet
      zurueck(z, s);
    }
  }

  // Pfützen auf den Wiesen: spritzen und machen die Pfoten nass, sonst nichts
  function pfuetze(z, s, landung, dt) {
    if (!z.boden) return;
    for (const p of s.pfuetzen) {
      if (z.x < p.x || z.x > p.x + p.b || Math.abs(z.y - p.y) > 0.01) continue;
      z.nassBis = z.zeit + WERTE.PFUETZEN_NASS;
      if (landung) z.ereignisse.push('klatsch');
      z.pfWeg += Math.abs(z.vx) * dt;
      if (z.pfWeg > 45) { z.pfWeg = 0; z.ereignisse.push('patsch'); }
      return;
    }
  }

  // Ein Rechenschritt. eingabe: { links, rechts, sprung (gehalten), druck (neu gedrückt) }
  function schritt(z, eingabe, s) {
    if (z.fertig || z.verloren) return;
    const W = WERTE, dt = W.SCHRITT;
    z.zeit += dt;
    if (eingabe.druck) z.puffer = W.SPRUNG_PUFFER;

    if (z.schuettel > 0) z.schuettel -= dt;
    for (const i in z.sink) if (z.zeit - z.sink[i] > W.ROSE_SINKT + W.ROSE_UNTEN + W.ROSE_AUF) delete z.sink[i];
    if (z.wasser) {
      schwimmen(z, eingabe, s, dt);
      if (z.verloren) return;
      sammeln(z, s, nah(s, z.x));
      if (z.x >= s.zielX && !z.wasser) { z.fertig = true; z.ereignisse.push('ziel'); }
      return;
    }
    if (z.nass) z.wasserZeit += dt;          // auch in der Luft nach einem Hüpfer aus dem Wasser

    // Bewegte Plattformen tragen die Katze mit
    if (z.auf >= 0 && (s.stege[z.auf].achse || s.stege[z.auf].wippe || z.sink[z.auf] !== undefined)) {
      const p0 = ort(z, s, z.auf, z.zeit - dt), p1 = ort(z, s, z.auf, z.zeit);
      z.x += p1.x - p0.x; z.y = p1.y;
      if (s.wasser !== null && z.y > s.wasser + 6) { eintauchen(z, s); return; }
    }
    if (z.boden && z.auf >= 0 && s.stege[z.auf].art === 'stamm') z.x += s.stege[z.auf].roll * dt;      // der Stamm rollt

    const dir = (eingabe.rechts ? 1 : 0) - (eingabe.links ? 1 : 0);
    if (z.schub > 0) {                       // vom Dampf geschubst: kurz nicht lenkbar
      z.schub -= dt;
    } else if (dir) {
      let a = z.boden ? W.BESCHLEUNIGEN : W.LUFT_BESCHLEUNIGEN;
      if (z.vx * dir < 0) a += z.boden ? W.BREMSEN : W.LUFT_BREMSEN;
      z.vx = naehern(z.vx, dir * W.TEMPO, a * dt);
      z.richtung = dir;
    } else {
      z.vx = naehern(z.vx, 0, (z.boden ? W.BREMSEN : W.LUFT_BREMSEN) * dt);
    }

    if (z.bremse > 0) {
      z.bremse -= dt;
      if (z.boden) z.vx = Math.max(-W.TAUBE_TEMPO, Math.min(W.TAUBE_TEMPO, z.vx));
    }

    if (z.puffer > E) {
      if (z.boden || z.gnade > E) springe(z, W.SPRUNG, 'sprung');
      else if (z.luftsprung && !landetGleich(z, s)) { z.luftsprung = false; springe(z, W.DOPPELSPRUNG, 'doppel'); }
    }
    z.puffer = Math.max(0, z.puffer - dt);

    if (z.steigt && !eingabe.sprung && z.seitSprung >= W.MIN_HALTEN) {
      if (z.vy < -W.LOSLASSEN) z.vy = -W.LOSLASSEN;
      z.steigt = false;
    }
    z.seitSprung += dt;

    // waagerecht (nur feste Häuser haben Wände)
    let nx = z.x + z.vx * dt;
    const n = nah(s, nx);
    for (const d of n.d) {
      if (z.y <= d.y + E || !ueber(nx, d)) continue;
      if (z.y - d.y <= W.KANTENHILFE && z.vy >= 0) { z.y = d.y; z.vy = 0; z.boden = true; z.auf = -1; continue; }
      nx = z.x < d.x + d.b / 2 ? d.x - W.KATZE_B / 2 : d.x + d.b + W.KATZE_B / 2;
      z.vx = 0;
    }
    z.lauf += Math.abs(nx - z.x);
    z.x = nx;

    // senkrecht
    const stand = z.boden;
    if (z.boden) {
      const t = traeger(z, s);
      if (t === -1) { z.boden = false; z.vy = 0; z.auf = -1; } else z.auf = t >= 0 ? t : -1;
    }
    if (z.boden) {
      z.gnade = W.KANTEN_GNADE; z.luftsprung = true; z.getragen = false; z.wind = -1;
    } else {
      z.gnade = Math.max(0, z.gnade - dt);
      const alt = z.vy;
      const luft = s.wind.length ? imWind(z, s) : -1;
      if (luft >= 0) z.wind = luft;
      if (luft >= 0 && z.vy > -W.WIND_STEIGEN) {
        z.vy = Math.max(-W.WIND_STEIGEN, z.vy - W.WIND_ZUG * dt);
        z.steigt = false; z.luftsprung = true;
        if (!z.getragen) { z.getragen = true; z.ereignisse.push('wind'); }
      } else z.vy = Math.min(W.FALLTEMPO, z.vy + W.SCHWERKRAFT * dt);
      const ny = z.y + (alt + z.vy) / 2 * dt;
      let auf = null, steg = -1, feder = null;
      if (z.vy >= 0) {
        for (const d of n.d) if (z.y <= d.y + E && ny >= d.y && ueber(z.x, d) && (auf === null || d.y < auf)) auf = d.y;
        for (const i of n.st) {
          const m = s.stege[i];
          if (!da(z, i)) continue;
          const bewegt = m.achse || m.wippe || z.sink[i] !== undefined;
          const vor = bewegt ? ort(z, s, i, z.zeit - dt) : m, p = bewegt ? ort(z, s, i, z.zeit) : m;
          if (z.y <= vor.y + E && ny >= p.y && ueber(z.x, p)) {
            if (m.art === 'markise') feder = p.y; else if (auf === null || p.y < auf) { auf = p.y; steg = i; }
          }
        }
      }
      if (auf !== null) {
        z.y = auf; z.vy = 0; z.boden = true; z.steigt = false; z.luftsprung = true;
        z.gnade = W.KANTEN_GNADE; z.auf = steg;
        z.ereignisse.push('landung');
      } else if (feder !== null) {
        z.y = feder; z.vy = -W.FEDER; z.steigt = false; z.luftsprung = true; z.gnade = 0;
        z.ereignisse.push('feder');
      } else {
        z.y = ny;
        if (s.wasser !== null && z.vy >= 0 && ny >= s.wasser + 8) { eintauchen(z, s); return; }
      }
    }
    if (s.wasser !== null) {
      if (z.boden && z.nass) trocken(z);      // wieder auf festem Grund
      // Seerose: wer zu lange darauf steht, bringt sie zum Sinken
      const auf = z.boden && z.auf >= 0 && s.stege[z.auf].art === 'rose' ? String(z.auf) : null;
      for (const i in z.steh) if (i !== auf) delete z.steh[i];
      if (auf !== null && z.sink[auf] === undefined) {
        z.steh[auf] = (z.steh[auf] || 0) + dt;
        if (z.steh[auf] >= s.stege[auf].warte) { z.sink[auf] = z.zeit; delete z.steh[auf]; z.ereignisse.push('sinkt'); }
      }
      if (z.boden && !stand && z.auf >= 0 && /boot|floss/.test(s.stege[z.auf].art)) z.ereignisse.push('knarren');
      pfuetze(z, s, z.boden && !stand, dt);
    }
    if (z.boden && z.auf >= 0 && s.stege[z.auf].art === 'broeckel' && z.bruch[z.auf] === undefined) {
      z.bruch[z.auf] = z.zeit; z.ereignisse.push('wackeln');
    }

    sammeln(z, s, n);

    if (s.dampf.length || s.tauben.length) hindernisse(z, s, dt);

    if (!z.boden && z.y > nah(s, z.x).linie) {
      z.stuerze++;
      z.ereignisse.push('absturz');
      if (s.leben && --z.leben <= 0) { z.verloren = true; return; }
      zurueck(z, s);
    }

    if (z.x >= s.zielX) { z.fertig = true; z.ereignisse.push('ziel'); }
  }

  // Bildzeit in feste Schritte zerlegen: gleiches Verhalten bei 60, 120 Bildern und bei Rucklern.
  function vorlaufen(z, bildZeit, eingabe, s) {
    z.rest = Math.min(z.rest + bildZeit, 0.25);
    let n = 0;
    while (z.rest >= WERTE.SCHRITT - 1e-9) {
      schritt(z, eingabe, s);
      eingabe.druck = false;
      z.rest -= WERTE.SCHRITT;
      n++;
    }
    return n;
  }

  const api = { WERTE: WERTE, STUFEN: STUFEN, bauen: bauen, neuerZustand: neuerZustand, klon: klon, schritt: schritt, vorlaufen: vorlaufen, lage: lage, ort: ort, gesunken: gesunken, da: da, traeger: traeger, dampfPhase: dampfPhase, taube: taube, windPhase: windPhase, windSaeule: windSaeule, falterOrt: falterOrt };
  if (typeof module !== 'undefined') module.exports = api; else ziel.Katze = api;
})(typeof window !== 'undefined' ? window : globalThis);
