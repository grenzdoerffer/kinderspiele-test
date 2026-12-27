// Prüft die Dächerkatze mit den echten Spielregeln: Sprung, 60/120 Bilder, geübter Automat (mit allen Glühwürmchen),
// Automat wie ein Kind (Quoten je Stufe), Doppelsprung-Mauern, Festhängen und Rücksetzpunkte.
// Aufruf:  node werkzeuge/daecherkatze-pruefen.js        -> muss "GESAMT: OK" melden (einige Minuten)
const path = require('path');
const K = require(path.join(__dirname, '..', 'spiele', 'daecherkatze', 'logik.js'));
const STRECKEN = require(path.join(__dirname, '..', 'spiele', 'daecherkatze', 'strecke.js'));
const W = K.WERTE, DT = W.SCHRITT, STUFEN = Object.keys(K.STUFEN);
const beginn = Date.now();
let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const zufall = saat => () => (saat = (saat * 48271) % 2147483647) / 2147483647;
const eing = () => ({ links: false, rechts: false, sprung: false, druck: false });

// ---------- Sprung und Bildraten ----------
const flach = K.bauen({ name: 'flach', zielAb: 90000, teile: [{ b: 100000 }] });
function hoehe(bild, halten, doppelNach, halten2) {
  const z = K.neuerZustand(flach), e = eing();
  let t = 0, oben = 0, doppelt = false;
  e.sprung = e.druck = true;
  while (t < 2) {
    const dt = bild();
    e.sprung = t < halten - 1e-9 || (doppelt && t < doppelNach + halten2);
    if (doppelNach && !doppelt && t >= doppelNach - 1e-9) { doppelt = true; e.sprung = e.druck = true; }
    K.vorlaufen(z, dt, e, flach);
    t += dt;
    oben = Math.max(oben, -z.y);
  }
  return oben;
}
const B60 = () => 1 / 60, B120 = () => 1 / 120;
const ruckel = saat => { const r = zufall(saat); return () => r() < 0.1 ? 0.05 + r() * 0.07 : 1 / 60; };
const g60 = hoehe(B60, 0.6), k60 = hoehe(B60, 0.1);
sag('Erster Sprung unverändert: lang 152, 0,1 s deutlich kleiner', Math.abs(g60 - 152) < 0.5 && g60 / k60 > 1.6, 'lang ' + g60.toFixed(0) + ', kurz ' + k60.toFixed(0));
sag('Sprunghöhe gleich bei 60, 120 Bildern und Rucklern', Math.abs(g60 - hoehe(B120, 0.6)) < 0.5 && Math.abs(g60 - hoehe(ruckel(7), 0.6)) < 0.5 && Math.abs(k60 - hoehe(B120, 0.1)) < 0.5);
const dk = hoehe(B60, 0.1, 0.25, 0.02), dl = hoehe(B60, 0.1, 0.25, 0.8);
sag('Doppelsprung geht immer voll hoch, egal wie kurz gedrückt', Math.abs(dk - dl) < 0.5, 'kurz ' + dk.toFixed(0) + ' / lang ' + dl.toFixed(0));

// Bewegte Plattformen: gleiche Eingaben bei 60 und 120 Bildern
{
  const s = K.bauen({ name: 'korb', zielAb: 9000, teile: [{ b: 300 }, { l: 600, b: 600, korb: { ab: 120, b: 200, achse: 'x', weg: 80, periode: 3 } }] });
  const sy = K.bauen({ name: 'korb2', zielAb: 9000, teile: [{ b: 300 }, { l: 600, b: 600, korb: { ab: 20, b: 200, achse: 'y', weg: 60, periode: 3 } }] });
  const lauf = (st, hz) => {
    const z = K.neuerZustand(st), e = eing(), spur = [];
    z.x = st.stege[0].x + 100; z.y = K.lage(st.stege[0], 0).y; z.auf = 0;
    for (let i = 1; i <= hz * 4; i++) {
      K.vorlaufen(z, 1 / hz, e, st);
      if (i % (hz / 2) === 0) spur.push([z.x.toFixed(2), z.y.toFixed(2), z.boden].join());
    }
    return { spur: spur.join(';'), z: z };
  };
  for (const [name, st] of [['seitlich', s], ['auf und ab', sy]]) {
    const a = lauf(st, 60), b = lauf(st, 120), m = st.stege[0], p = K.lage(m, a.z.zeit);
    sag('Plattform ' + name + ': trägt die Katze mit, gleich bei 60 und 120 Bildern', a.spur === b.spur && a.z.boden && a.z.auf === 0 && Math.abs(a.z.y - p.y) < 0.01 && Math.abs((a.z.x - p.x) - 100) < 0.5 && a.z.stuerze === 0);
  }
}

// ---------- Geübter Automat: sucht je Standplatz passende Sprünge ----------
const platz = (s, z) => {
  if (z.auf >= 0) return { id: 's' + z.auf, x: s.stege[z.auf].x, f: K.ort(z, s, z.auf, z.zeit) };
  for (let i = 1; i < s.daecher.length; i++) {
    const d = s.daecher[i];
    if (Math.abs(d.y - z.y) < 0.01 && z.x + 22 > d.x && z.x - 22 < d.x + d.b) return { id: 'd' + i, x: d.x, f: d, i: i };
  }
  return null;
};
// Abstand bis zur Kante oder bis zu einer Mauer davor
function voraus(s, z) {
  const p = platz(s, z);
  if (!p) return 1e9;
  if (p.i) {
    const n = s.daecher[p.i + 1];
    if (n && n.x - (p.f.x + p.f.b) < 1 && n.y < p.f.y - 10) return n.x - (z.x + 22);
    if (n && n.x - (p.f.x + p.f.b) < 1) return 1e9;          // Stufe hinunter
  }
  return p.f.x + p.f.b - (z.x - 22) - 44;
}
function versuch(s, z0, m) {
  const z = K.klon(z0), e = eing(), stuerze = z.stuerze, baeder = z.baeder;       // der Geübte bleibt trocken
  for (let n = Math.round(m.warten / DT); n > 0; n--) { K.schritt(z, e, s); if (z.stuerze > stuerze || z.baeder > baeder) return null; }
  e.rechts = true;
  let t = -1, weg = false, n = 0;
  while (n++ < 700) {
    if (t < 0 && m.ab !== null && (z.boden || z.gnade > 0) && voraus(s, z) <= m.ab) { t = 0; e.druck = true; }
    if (t >= 0) {
      e.sprung = t < m.halten;
      if (m.doppel && t >= m.doppel && t < m.doppel + DT) e.druck = true;
      if (m.doppel && t >= m.doppel && t < m.doppel + 0.08) e.sprung = true;
      t += DT;
    }
    K.schritt(z, e, s); e.druck = false;
    z.ereignisse.length = 0;
    if (z.stuerze > stuerze || z.baeder > baeder || z.verloren) return null;
    if (z.fertig) return z;
    if (!z.boden) weg = true;
    else if (weg) return z;
    if (!weg && n > 420) return null;
  }
  return null;
}
const MANOEVER = [];
for (const ab of [null, 9999, 420, 300, 220, 150, 90, 45, 10, -15])
  for (const halten of ab === null ? [0] : [0.09, 0.45])
    for (const doppel of ab === null ? [0] : [0, 0.18, 0.3, 0.45]) MANOEVER.push({ ab, halten, doppel });
// Am Fluss zusätzlich: spät doppelt springen (tief über dem Wasser entlang)
const SPAET = [];
for (const ab of [90, 45, 10, -15]) for (const halten of [0.09, 0.45]) for (const doppel of [0.62, 0.74]) SPAET.push({ ab, halten, doppel });
const WARTEN_DAMPF = s => z => s.dampf.some(d => d.x > z.x - 100 && d.x < z.x + 700);
const WARTEN = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0, 3.3];
const stossWind = (s, x, weit) => s.wind.some(f => f.periode && f.x > x - 100 && f.x < x + weit);
const bewegtNah = (s, x) => s.stege.some(m => m.achse && m.x > x - 400 && m.x < x + 800) || stossWind(s, x, 800);

function geuebt(s, start, breite) {
  breite = breite || 3;
  const offen = new Map(), lege = (p, z) => {
    let l = offen.get(p.id);
    if (!l) offen.set(p.id, l = { x: p.x, z: [], gesehen: new Set() });
    const k = Math.round(z.x / 60) + ':' + z.gesammelt.map(Number).join('') + ':' + (p.id[0] === 's' ? Math.round(z.zeit * 2) : 0);
    if (!l.gesehen.has(k)) { l.gesehen.add(k); l.z.push(z); }
  };
  const z0 = start || K.neuerZustand(s);
  lege(platz(s, z0), z0);
  let ziel = null, fertigBis = -1e9;
  for (;;) {
    let naechst = null;
    for (const [id, l] of offen) if (l.x > fertigBis && (!naechst || l.x < naechst[1].x)) naechst = [id, l];
    if (!naechst) break;
    const [id, l] = naechst;
    fertigBis = l.x;
    for (let runde = 0; runde < 3 && l.z.length; runde++) {
      const beste = l.z.sort((a, b) => b.anzahl - a.anzahl || a.zeit - b.zeit).splice(0, runde ? 2 : breite);
      l.z = [];
      for (const z of beste) {
        const warten = (id[0] === 's' || bewegtNah(s, z.x) || WARTEN_DAMPF(s)(z)) ? WARTEN : [0];
        for (const wa of warten) for (const m of s.wasser ? MANOEVER.concat(SPAET) : MANOEVER) {
          const r = versuch(s, z, { warten: wa, ab: m.ab, halten: m.halten, doppel: m.doppel });
          if (!r) continue;
          if (r.fertig) { if (!ziel || r.anzahl > ziel.anzahl || (r.anzahl === ziel.anzahl && r.zeit < ziel.zeit)) ziel = r; continue; }
          const p = platz(s, r);
          if (!p || p.x < l.x) continue;
          if (p.id === id && r.anzahl <= z.anzahl && r.x <= z.x + 40) continue;
          lege(p, r);
        }
      }
    }
  }
  const weit = [...offen.values()].reduce((a, l) => l.z.length || l.gesehen.size ? Math.max(a, l.x) : a, 0);
  return { ziel: ziel, weit: weit };
}

// ---------- Automat wie ein Kind: oft nur kurz, mal zu früh, mal zu spät ----------
function kommtAn(s, z, halten) {              // schafft es die Katze ohne weiteren Druck auf ein Dach weiter vorn?
  const c = K.klon(z), e = eing(), von = c.x, stuerze = c.stuerze;
  e.rechts = true; e.sprung = halten; c.puffer = 0;
  for (let n = 0; n < 300; n++) {
    K.schritt(c, e, s); c.ereignisse.length = 0;
    if (c.stuerze > stuerze || c.verloren || c.wasser) return false;        // ein Bad kostet ein Leben: auch davor rettet der Doppelsprung
    if (c.fertig) return true;
    if (c.boden && c.x > von + 20) return true;
  }
  return false;
}
const VERWIRRT = +process.env.VERWIRRT || 0.26;
function kind(s, saat) {
  const r = zufall(saat * 7919 + 13), gauss = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());
  const z = K.neuerZustand(s), e = eing(), orte = [], gelernt = {}, achtet = {};
  let halten = 0, ort = null, plan = null, doppelIn = -1, entschieden = false, warte = 0, pruefIn = 0, inLuft = false;
  let nass = null;
  while (!z.fertig && !z.verloren && z.zeit < 600) {
    if (z.wasser) {
      // Im Fluss: erst erschrocken paddeln, dann weiter nach vorn (manchmal zurück), ab und zu ein Hüpfer.
      // Manchmal ist das Kind verwirrt: Es paddelt eine Weile hin und her und kommt nicht vom Fleck.
      // Die Quoten hängen stark an dieser Annahme (VERWIRRT).
      if (!nass) nass = { schreck: r() < VERWIRRT * Math.pow(0.6, z.stuerze) ? 3.6 + r() * 3.4 : 0.25 + r() * 0.8, zurueck: r() < 0.2, huepf: r() < 0.5 ? 0.3 + r() * 1.8 : 99, drin: 0 };
      nass.drin += DT;
      const los = nass.drin > nass.schreck;
      const hin = Math.floor(nass.drin / 0.45) % 2;                   // vorher: hin und her
      e.rechts = los ? !nass.zurueck : !!hin; e.links = los ? nass.zurueck : !hin;
      e.druck = los && nass.drin >= nass.huepf; e.sprung = e.druck;
      if (e.druck) { nass.huepf = nass.drin + 0.9 + r() * 1.5; halten = 0.2; entschieden = false; doppelIn = -1; }
      const vorher = z.stuerze;
      K.schritt(z, e, s);
      z.ereignisse.length = 0;
      if (ort) { gelernt[ort] = (gelernt[ort] || 0) + 1; orte.push('Bad ' + ort); }
      ort = null; plan = null;
      if (z.stuerze > vorher) { orte.push('wasser'); nass = null; halten = 0; }
      continue;
    }
    if (z.boden) nass = null;
    e.links = false;
    let druck = false, rechts = true;
    const p = z.boden ? platz(s, z) : null;
    if (p && (p.id !== ort || !plan || inLuft)) {
      inLuft = false;
      ort = p.id;
      const u = Math.pow(0.75, gelernt[p.id] || 0);   // nach einem Absturz passt das Kind besser auf
      plan = { vor: 42 + gauss() * 34 * u, wand: 8 + r() * 80, kurz: r() < 0.55, doppel: r() < 1 - 0.14 * u, spaet: r() * 0.16 };
      warte = 0;
    }
    if (p) { doppelIn = -1; entschieden = false; }
    if (!z.boden) inLuft = true;
    if (ort && (z.boden || z.gnade > 0) && plan) {
      const d = voraus(s, z), n = ort[0] === 'd' ? s.daecher[+ort.slice(1) + 1] : null;
      const mauer = n && p && p.i && n.x - (p.f.x + p.f.b) < 1 && n.y < p.f.y - 10;
      // Vor einem Korb (oder auf ihm) bleibt das Kind stehen und wartet auf einen guten Augenblick
      const faehrt = m => m.achse && (!s.wasser || m.weg > 30);
      const korbVoraus = s.wasser && ort[0] === 's' ? false : ort[0] === 's' ? s.stege[+ort.slice(1)].achse : s.stege.some(m => faehrt(m) && m.x > z.x && m.x < z.x + 420) || stossWind(s, z.x, 300);
      if (korbVoraus && d < 70) {
        pruefIn -= DT;
        if (warte <= 0 && pruefIn <= 0) {
          pruefIn = 0.1;
          const c = { warten: 0, ab: 9999, halten: 0.45, doppel: 0.3 };
          if (versuch(s, z, c)) warte = 0.04 + r() * r() * 0.45;   // Reaktionszeit
        }
        rechts = false;
        if (warte > 0) { warte -= DT; if (warte <= 0) { druck = true; plan.kurz = false; plan.doppel = true; rechts = true; warte = 0; } }
      } else if (p && (mauer ? d <= plan.wand : d <= plan.vor && d < 1e8)) druck = true;
      else if (!p && d <= plan.vor) druck = true;
      if (druck) halten = plan.kurz ? 0.08 + r() * 0.05 : 0.3 + r() * 0.2;
    } else if (!z.boden && z.luftsprung && (plan || nass)) {
      if (!plan) plan = { vor: 30, wand: 40, kurz: false, doppel: r() < 0.8, spaet: r() * 0.16 };
      if (!entschieden && z.vy > -120) {
        if (!kommtAn(s, z, halten > 0)) { entschieden = true; if (plan.doppel) doppelIn = plan.spaet; }
      }
      if (doppelIn >= 0) { doppelIn -= DT; if (doppelIn < 0) { druck = true; halten = 0.08 + r() * 0.2; } }
    }
    // Vor einem Dampfrohr bleibt das Kind meistens stehen, bis Ruhe ist
    const rohr = z.boden ? s.dampf.findIndex(d => Math.abs(d.y - z.y) < 1 && d.x - z.x > 40 && d.x - z.x < 110) : -1;
    if (rohr >= 0) {
      if (achtet[rohr] === undefined) achtet[rohr] = r() < 0.75;
      const d = s.dampf[rohr];
      if (achtet[rohr] && [0, 0.2, 0.4].some(v => K.dampfPhase(d, z.zeit + v) !== 'ruhe')) { rechts = false; druck = false; halten = 0; }
    }
    e.rechts = rechts; e.druck = druck; e.sprung = halten > 0 || druck;
    halten -= DT;
    const vorher = z.stuerze;
    K.schritt(z, e, s);
    z.ereignisse.length = 0;
    if (z.stuerze > vorher) { orte.push(ort); gelernt[ort] = (gelernt[ort] || 0) + 1; ort = null; plan = null; halten = 0; }
  }
  return { z: z, orte: orte };
}

// ---------- Am Fluss: absichtlich überall ins Wasser und wieder heraus ----------
function baden(s, hz, huepfen) {
  const z = K.neuerZustand(s), e = eing(), spur = [];      // ohne Lebensgrenze
  let n = 0;
  while (!z.fertig && !z.verloren && n < hz * 400) {
    e.rechts = true;
    if (huepfen && n % (hz * 3) === 0) e.druck = true;
    e.sprung = huepfen && n % (hz * 3) < hz / 4;
    K.vorlaufen(z, 1 / hz, e, s); z.ereignisse.length = 0;
    if (++n % (hz / 2) === 0) spur.push([z.x.toFixed(1), z.y.toFixed(1), z.wasser, z.baeder].join());
  }
  return { z: z, spur: spur.join(';') };
}
// Von jeder Stelle im Wasser: wie lange schwimmt man bis zum nächsten Halt, und kommt man hinauf?
function ausstiege(s) {
  let stellen = 0, hoechstens = 0, ohne = 0, wo = 0;
  for (let x = s.startX; x < s.zielX; x += 40) {
    if (s.daecher.some(d => x + 22 > d.x && x - 22 < d.x + d.b)) continue;
    for (const t of [3, 4.1, 5.3]) {
      let beste = 1e9;
      for (const dir of [-1, 1]) {
        const z = K.neuerZustand(s), e = eing();
        z.x = x; z.zeit = t; z.wasser = true; z.boden = false; z.y = s.wasser + W.TIEF; z.nass = true; z.leben = 0;
        e.links = dir < 0; e.rechts = dir > 0;
        let griff = null, gewaehlt = false;
        for (let n = 0; n < 1200; n++) {
          K.schritt(z, e, Object.assign({}, s, { stroemung: 0 })); z.ereignisse.length = 0;
          if (griff === null && z.griff !== null) griff = n * DT;
          if (z.boden) { gewaehlt = true; break; }
        }
        if (gewaehlt) beste = Math.min(beste, griff === null ? 0 : griff);
      }
      stellen++;
      if (beste > 1e8) ohne++;
      else if (beste > hoechstens) { hoechstens = beste; wo = x; }
    }
  }
  return { stellen: stellen, hoechstens: hoechstens, ohne: ohne, wo: wo };
}

// ---------- je Stufe ----------
const ZIELWERT = { leicht: [95, 100], mittel: [50, 75], schwer: [20, 50], meister: [5, 25] };
const eigen = { strecke3: { mittel: [45, 70], schwer: [15, 45], meister: [5, 25] }, strecke4: { mittel: [45, 70], schwer: [15, 40], meister: [5, 25] } };   // eigene Vorgaben
const nur = process.argv[2];                                             // z. B. strecke3: nur diese Strecke
const quoten = {};
for (const [kennung, daten] of Object.entries(STRECKEN).filter(e => !nur || e[0] === nur)) for (const stufe of STUFEN) {
  const soll = (eigen[kennung] || {})[stufe] || ZIELWERT[stufe];
  const s = K.bauen(daten, stufe);
  console.log('--- ' + daten.name + ', ' + stufe + ': ' + (s.daecher.length - 1) + ' Häuser, ' + s.stege.filter(m => m.achse).length + ' Körbe, ' + s.stege.filter(m => m.art === 'broeckel').length + ' Bröckelziegel, Ziel bei ' + Math.round(s.zielX));
  sag('15 Glühwürmchen, 2 Laternen (nicht am Start, nicht vor dem Turm)', s.gluehwuerm.length === 15 && s.laternen.length === 2 && s.laternen[0].x > s.zielX * 0.15 && s.laternen[1].x < s.zielX * 0.85, s.gluehwuerm.length + ' / ' + s.laternen.length + ' bei ' + s.laternen.map(l => Math.round(100 * l.x / s.zielX) + ' %').join(', '));
  const g = geuebt(s);
  sag('Geübter Automat: ohne Absturz im Ziel', !!g.ziel && g.ziel.stuerze === 0, g.ziel ? g.ziel.zeit.toFixed(0) + ' s' : 'kommt bis x=' + Math.round(g.weit));
  const fehlt = g.ziel ? s.gluehwuerm.map((q, i) => g.ziel.gesammelt[i] ? null : (i + 1) + '@' + Math.round(q.x)).filter(Boolean) : ['?'];
  sag('Geübter Automat: alle Glühwürmchen in einem Lauf', fehlt.length === 0, g.ziel ? g.ziel.anzahl + '/15' + (fehlt.length ? ', fehlt ' + fehlt.join(' ') : '') : '');

  // reine Laufzeit: schnellster fehlerfreier Lauf ohne Rücksicht auf Glühwürmchen
  const ohne = geuebt(Object.assign({}, s, { gluehwuerm: [], raum: Object.fromEntries(Object.entries(s.raum).map(([k, n]) => [k, Object.assign({}, n, { g: [] })])) }));
  sag('Reine Laufzeit 35 bis 45 Sekunden', !!ohne.ziel && ohne.ziel.zeit >= 35 && ohne.ziel.zeit <= 45, ohne.ziel ? ohne.ziel.zeit.toFixed(1) + ' s' : '-');

  const N = 300, orte = {};
  let an = 0, stuerze = 0, zeit = 0, licht = 0, baeder = 0, falterN = 0;
  for (let i = 1; i <= N; i++) {
    const k = kind(s, i);
    if (k.z.fertig) { an++; zeit += k.z.zeit; licht += k.z.anzahl; }
    if (k.z.falterDa) falterN++;
    stuerze += k.z.stuerze; baeder += k.z.baeder;
    k.orte.forEach(o => orte[o] = (orte[o] || 0) + 1);
  }
  const quote = 100 * an / N, oft = Object.entries(orte).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([o, n]) => {
    if (o === 'wasser') return 'von der Strömung: ' + n + 'x';
    if (o.startsWith('Bad ')) { const i = o.slice(5), f = o[4] === 'd' ? s.daecher[i] : s.stege[i]; return 'Bad nach ' + f.art + ' bei x=' + Math.round(f.x) + ': ' + n + 'x'; }
    const f = o[0] === 'd' ? s.daecher[+o.slice(1)] : s.stege[+o.slice(1)];
    return 'ab ' + (f.name || f.art) + ' bei ' + Math.round(100 * (f.x + f.b) / s.zielX) + ' % der Strecke: ' + n + 'x';
  });
  sag('Kind-Automat: Quote ' + soll.join(' bis ') + ' %', quote >= soll[0] && quote <= soll[1],
    quote.toFixed(0) + ' % im Ziel, ' + (stuerze / N).toFixed(1) + ' Abstürze je Lauf, ' + (an ? (zeit / an).toFixed(0) + ' s, ' + (licht / an).toFixed(0) + ' Glühwürmchen' : '-'));
  console.log('       häufigste Absturzstellen: ' + (oft.join('; ') || 'keine'));

  quoten[kennung + '.' + stufe] = quote;

  if (s.wasser !== null) {
    console.log('       Wasserbäder je Lauf des Kindes: ' + (baeder / N).toFixed(1));
    const a = ausstiege(s);
    sag('Von jeder Wasserstelle kommt man heraus' + (stufe === 'schwer' ? ', der nächste Halt ist in höchstens 2 s erschwommen' : ''),
      a.ohne === 0 && (stufe !== 'schwer' || a.hoechstens <= 2), a.stellen + ' Stellen, längstes Schwimmen ' + a.hoechstens.toFixed(2) + ' s bei x=' + a.wo + ', ohne Ausstieg ' + a.ohne);
    for (const huepfen of [false, true]) {
      const frei = Object.assign({}, s, { leben: 0 }), h = baden(frei, 60, huepfen), k = baden(frei, 120, huepfen);
      sag('Absichtlich überall ins Wasser' + (huepfen ? ' (mit Hüpfern)' : '') + ': kommt ins Ziel, gleich bei 60 und 120 Bildern',
        h.z.fertig && (huepfen || h.z.stuerze === 0) && h.spur === k.spur, h.z.baeder + ' Bäder, ' + h.z.stuerze + ' x Strömung, ' + h.z.zeit.toFixed(0) + ' s' + (h.z.fertig ? '' : ', bleibt bei x=' + Math.round(h.z.x)));
    }
    // Der gemeldete Fehler: hineinfallen, mit Hüpfer und Doppelsprung heraus. Es kostet genau ein Leben (Leicht: keines)
    {
      const m = s.stege.find(q => q.art === 'stein'), e = eing(), z = K.neuerZustand(s);
      z.x = m.x - 80; z.y = s.wasser - 40; z.boden = false; z.auf = -1; z.gnade = 0; z.luftsprung = false;
      let bad = false, n = 0;
      for (; n < 900 && !(bad && z.boden); n++) {
        bad = bad || z.wasser; e.rechts = bad; e.druck = bad && (n % 50 === 0); e.sprung = e.druck;
        K.schritt(z, e, s);
      }
      sag('Ins Wasser und mit Doppelsprung heraus: ' + (s.leben ? 'genau ein Leben weg' : 'in Leicht frei'), bad && z.boden && z.baeder === 1 && z.leben === (s.leben ? s.leben - 1 : 0) && !z.verloren, 'Leben ' + z.leben);
      const letzt = K.neuerZustand(s); letzt.leben = 1; letzt.x = m.x - 80; letzt.y = s.wasser - 40; letzt.boden = false; letzt.gnade = 0;
      for (let i = 0; i < 200; i++) K.schritt(letzt, eing(), s);
      sag('Letztes Leben im Wasser verloren: ' + (s.leben ? 'Runde zu Ende' : 'in Leicht nie'), letzt.verloren === !!s.leben);
    }
    if (s.stroemung) {
      const z = K.neuerZustand(s), e = eing(), l = s.laternen[0], x = s.stege.find(m => m.x > l.x + 500).x - 60;
      z.x = x; z.laterne = 0; z.wasser = true; z.boden = false; z.y = s.wasser + W.TIEF; z.nass = true;
      let t = 0; const ein = new Set();
      const stur = Object.assign({}, s, { stege: [], raum: Object.fromEntries(Object.entries(s.raum).map(([k, n]) => [k, Object.assign({}, n, { st: [] })])) });
      while (!z.stuerze && t < 10) { K.schritt(z, e, stur); t += DT; z.ereignisse.forEach(w => ein.add(w)); z.ereignisse.length = 0; }
      sag('Strömung nach ' + s.stroemung + ' s: weiter an der letzten Lampe, vorher Warnung, kein zweites Leben weg', Math.abs(t - s.stroemung) < 0.05 && Math.abs(z.x - l.x) < 1 && z.leben === s.leben && ein.has('strudel') && !z.wasser, t.toFixed(2) + ' s');
    }
  }

  // Dampf und Tauben: nie ein Treffer, dem man nicht ausweichen kann
  if (s.dampf.length || s.tauben.length) {
    const soll3 = kennung === 'strecke3' ? { leicht: 1, mittel: 2, schwer: 3, meister: 3 }[stufe] : { leicht: 0, mittel: 1, schwer: 2, meister: 2 }[stufe];
    sag(soll3 + ' Dampfrohr(e), 2 bis 3 Taubenschwärme mit 2 bis 3 Tauben', s.dampf.length === soll3 && s.tauben.length >= 2 && s.tauben.length <= 3 && s.tauben.every(f => f.n >= 2 && f.n <= 3), s.dampf.length + ' Rohre');
    const eng = s.dampf.filter(d => {
      const dach = s.daecher.find(h => h.y === d.y && d.x > h.x && d.x < h.x + h.b);
      return !dach || d.x - dach.x < 230 || dach.x + dach.b - d.x < 130 || [{ x: s.startX }].concat(s.laternen).some(l => Math.abs(d.x - l.x) < 500);
    });
    sag('Rohre mit Platz davor und dahinter, weit weg von Start und Laternen', eng.length === 0, eng.map(d => Math.round(d.x)).join());
    // Stehen bleiben im Dampf: geschubst, aber nicht abgestürzt; danach warten und durchlaufen
    let ok = true, durch = true;
    for (const d of s.dampf) for (const rechts of [false, true]) {
      const z = K.neuerZustand(s), e = eing();
      z.x = d.x; z.y = d.y; z.leben = s.leben; e.rechts = rechts;
      z.zeit = 5 * d.periode - d.phase + W.DAMPF_WARNT - 0.03;            // gleich stößt es, die Katze ist mittendrin
      let geschubst = false;
      for (let n = 0; n < 900 && !geschubst; n++) { K.schritt(z, e, s); geschubst = z.schub > 0; }
      let links = z.x;
      for (let n = 0; n < 100; n++) { K.schritt(z, e, s); links = Math.min(links, z.x); }
      if (!geschubst || z.stuerze || (!rechts && !(links < d.x - 40))) ok = false;
    }
    for (const d of s.dampf) for (let v = 0; v < d.periode; v += 0.45) {
      const z = K.neuerZustand(s), e = eing();
      z.x = d.x - 100; z.y = d.y; z.zeit = 20 + v;
      let los = false, getroffen = false;
      for (let n = 0; n < 1400 && z.x < d.x + 90; n++) {
        if (!los && K.dampfPhase(d, z.zeit) === 'ruhe' && K.dampfPhase(d, z.zeit - 0.02) !== 'ruhe') los = true;
        e.rechts = los; K.schritt(z, e, s); if (z.schub > 0) getroffen = true;
      }
      if (getroffen || z.stuerze || z.x < d.x + 90) durch = false;
    }
    sag('Treffer kostet kein Leben und wirft nicht vom Dach', ok);
    sag('Nach dem Stoß kommt man immer trocken vorbei (auch gerade neu gestartet)', durch);
    // Einfach durch die Tauben laufen: höchstens kurz gebremst, nie ein Absturz
    let gebremst = 0, sturz = 0;
    for (const f of s.tauben) {
      const z = K.neuerZustand(s), e = eing();
      z.x = f.x - 450; z.y = f.y; e.rechts = true;
      if (!s.daecher.some(h => h.y === f.y && z.x >= h.x - 1 && z.x < h.x + h.b)) z.x = s.daecher.find(h => h.y === f.y && f.x > h.x && f.x < h.x + h.b).x + 20;
      for (let n = 0; n < 600 && z.x < f.x + 60; n++) { K.schritt(z, e, s); if (z.bremse > 0.34) gebremst++; }
      sturz += z.stuerze;
    }
    sag(stufe === 'leicht' ? 'Leicht: die Tauben fliegen immer rechtzeitig weg' : 'Tauben bremsen höchstens kurz, kein Sturz', sturz === 0 && (stufe === 'leicht' ? gebremst === 0 : gebremst > 0), gebremst + ' x gebremst');
  }

  // Aufwind, Schaukel, Goldfalter
  {
    let ok = s.wind.length >= 1, trocken = true;
    for (const f of s.wind) {
      const z = K.neuerZustand(s), e = eing();                 // mitten hineinfallen: er trägt nach oben, ohne Absturz
      z.x = f.x + f.b / 2; z.y = f.y; z.boden = false; z.gnade = 0; z.zeit = f.periode ? 10 * f.periode - f.phase : 5;
      let oben = 1e9;
      for (let n = 0; n < 200; n++) { K.schritt(z, e, s); oben = Math.min(oben, z.y); }
      if (oben > f.oben + 5 || oben < f.oben - 60) ok = false;
      if (z.stuerze || z.baeder) trocken = false;
    }
    sag('Aufwind trägt bis zur Oberkante', ok && trocken, s.wind.length + ' Stellen');
    // Was man sieht, gilt: volle Säule genau dann, wenn er trägt; wen er trägt, den trägt er bis hinüber, auch wenn der Stoß endet
    let klar = true, hinueber = true;
    for (const f of s.wind) {
      for (let t = 0; t < 12; t += 0.05) if ((K.windSaeule(f, t).hoch === 1) !== (K.windPhase(f, t) === 'weht')) klar = false;
      if (!f.periode) continue;
      const z = K.neuerZustand(s), e = eing();
      z.x = f.x + 5; z.y = f.y; z.vx = 280; z.boden = false; z.gnade = 0; z.zeit = 10 * f.periode - f.phase + f.an - 0.1; e.rechts = true;
      for (let n = 0; n < 600 && z.x < f.x + f.b; n++) K.schritt(z, e, s);
      if (z.stuerze || z.baeder || z.x < f.x + f.b || z.y > f.y) hinueber = false;
    }
    sag('Aufwind: volle Säule genau dann, wenn er trägt', klar);
    sag('Aufwind trägt bis hinüber, auch wenn der Stoß endet', hinueber);
    sag('Eine Schaukel', s.stege.filter(m => m.hub).length === 1);
    const z = K.neuerZustand(s), e = eing();
    let flug = 0; z.leben = s.leben;
    for (const p of s.falter) for (let n = 0; n < 2400 && !z.falterDa; n++) {
      if (K.falterOrt(z, s).sitzt && s.falter[z.falter] !== p) break;
      z.x = p.x - 60 * (z.falter < s.falter.length - 1); z.y = p.y + 10; z.vy = 0; z.wasser = false;
      K.schritt(z, e, s); flug += z.ereignisse.filter(w => w === 'falterflug').length; z.ereignisse.length = 0;
      if (s.falter[z.falter] !== p) break;
      z.leben = s.leben + (z.falterDa && s.leben ? 1 : 0); z.nass = true;
    }
    sag('Goldfalter: fliegt voraus, am letzten Platz fangbar, schenkt ein Leben', s.falter.length === 3 && flug === 2 && z.falterDa && z.leben === (s.leben ? s.leben + 1 : 0), s.falter.length + ' Plätze, ' + flug + ' Flüge');
    console.log('       Kind fängt den Falter in ' + Math.round(100 * falterN / N) + ' % der Läufe');
  }

  // Doppelsprung-Mauern
  const mauern = s.daecher.map((d, i) => i).filter(i => i > 1 && s.daecher[i].x - (s.daecher[i - 1].x + s.daecher[i - 1].b) < 1 && s.daecher[i - 1].y - s.daecher[i].y > 100);
  let einfach = 0, kurzFenster = 9;
  for (const i of mauern) {
    const von = s.daecher[i - 1], oben = s.daecher[i];
    const probe = (ab, halten, zweiter, halten2) => {
      const z = K.neuerZustand(s), e = eing();
      z.x = von.x + von.b - 22 - 200; z.y = von.y; e.rechts = true;
      let t = -1;
      for (let n = 0; n < 400; n++) {
        if (t < 0 && von.x + von.b - (z.x + 22) <= ab) { t = 0; e.druck = true; }
        if (t >= 0) {
          e.sprung = t < halten;
          if (zweiter && t >= zweiter && t < zweiter + DT) e.druck = true;
          if (zweiter && t >= zweiter && t < zweiter + halten2) e.sprung = true;
          t += DT;
        }
        K.schritt(z, e, s); e.druck = false;
        if (z.boden && Math.abs(z.y - oben.y) < 0.01 && z.x + 22 > oben.x) return true;
      }
      return false;
    };
    for (let ab = -4; ab <= 200; ab += 6) for (const h of [0.05, 0.1, 0.2, 0.45, 1.5]) if (probe(ab, h, 0, 0)) einfach++;
    // zweimal kurz tippen (0,08 s): wie lang ist das Zeitfenster für den zweiten Druck?
    let best = 0, lauf = 0;
    for (let t = 0.09; t < 0.7; t += DT) { if (probe(20, 0.08, t, 0.08)) { lauf += DT; best = Math.max(best, lauf); } else lauf = 0; }
    kurzFenster = Math.min(kurzFenster, best);
  }
  sag(mauern.length + ' Doppelsprung-Mauern: mit einfachem Sprung unerreichbar', einfach === 0, einfach + ' Treffer');
  if (stufe === 'leicht') sag('Leicht: zweimal kurz tippen reicht, Zeitfenster mindestens 0,25 s', kurzFenster >= 0.25, kurzFenster.toFixed(2) + ' s');
  else console.log('       Zeitfenster bei zweimal kurzem Tippen: ' + kurzFenster.toFixed(2) + ' s');

  // Rücksetzpunkte: stehen bleiben ist sicher, und von dort geht es weiter
  const punkte = [{ x: s.startX, y: s.startY }].concat(s.laternen);
  let schlecht = [];
  punkte.forEach((l, i) => {
    const z = K.neuerZustand(s), e = eing();
    z.x = l.x; z.y = l.y; z.laterne = i - 1;
    for (let n = 0; n < 600; n++) K.schritt(z, e, s);
    e.rechts = true;
    for (let n = 0; n < 40; n++) K.schritt(z, e, s);
    if (z.stuerze || !z.boden) schlecht.push(i);
  });
  sag('Nach einem Absturz steht die Katze sicher (Start und 2 Laternen)', schlecht.length === 0, schlecht.join());
  const falsch = [];
  for (let x = s.startX + 100; x < s.zielX - 100; x += 400) {
    const z = K.neuerZustand(s), e = eing();
    z.x = x; z.y = 3000; z.boden = false; z.leben = 0;
    z.laterne = s.laternen.filter(l => l.x <= x).length - 1;
    const soll = z.laterne < 0 ? s.startX : s.laternen[z.laterne].x;
    K.schritt(z, e, Object.assign({}, s, { leben: 0 }));
    if (Math.abs(z.x - soll) > 1) falsch.push(Math.round(x));
  }
  if (s.wasser === null) sag('Nach jedem Absturz an der richtigen Laterne weiter', falsch.length === 0, falsch.slice(0, 5).join());
  // Festhängen: nach wildem Drücken muss der geübte Automat noch weiterkommen
  let fest = 0, proben = 0;
  for (let i = 1; i <= 24; i++) {
    const r = zufall(i * 104729), z = K.neuerZustand(s), e = eing();
    z.leben = 0;
    const frei = Object.assign({}, s, { leben: 0 });
    let dir = 1;
    const bis = 3 + r() * 60;
    while (z.zeit < bis && !z.fertig) {
      if (r() < 0.01) dir = r() < 0.75 ? 1 : r() < 0.5 ? -1 : 0;
      if (r() < 0.02) { e.sprung = !e.sprung; e.druck = e.sprung; }
      e.rechts = dir === 1; e.links = dir === -1;
      K.schritt(z, e, frei); e.druck = false; z.ereignisse.length = 0;
    }
    // zur Ruhe kommen
    Object.assign(e, eing());
    for (let n = 0; n < 400 && !(z.boden && z.vx === 0); n++) K.schritt(z, e, frei);
    if (z.fertig || !platz(s, z)) continue;
    proben++;
    const p = platz(s, z);
    const weiter = WARTEN.some(wa => MANOEVER.some(m => { const q = versuch(frei, z, Object.assign({ warten: wa }, m)); return q && (q.fertig || q.x > z.x + 60 || (q.x > z.x && platz(s, q) && platz(s, q).id !== p.id)); }));
    if (!weiter) fest++;
  }
  sag('Nach wildem Drücken hängt die Katze nirgends', fest === 0, proben + ' Stellen geprüft, ' + fest + ' hängen');
}
const dauer = (Date.now() - beginn) / 1000;
sag('Prüfung unter zehn Minuten', dauer < 600, dauer.toFixed(0) + ' s auf diesem Rechner');
console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
