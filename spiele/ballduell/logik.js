// Ballduell: Regeln und Bewegung. Feste Rechenschritte, damit das Spiel bei jeder Bildrate gleich läuft.
// Einheiten: Das Feld ist 100 hoch, die Breite folgt dem Bildschirm. Zeiten in Sekunden.
(function (wurzel) {
  'use strict';

  // Je Seite: halbe Schlägerhöhe und wie lange der Ball AUF DIESE SEITE zu von Schläger zu Schläger braucht.
  const STUFEN = {
    leicht: { name: 'Leicht', halb: 17, flug: 2.4 },
    mittel: { name: 'Mittel', halb: 13, flug: 1.9 },
    schwer: { name: 'Schwer', halb: 9, flug: 1.45 }
  };

  const WERTE = {
    schritt: 1 / 240,
    ziel: 7,                 // Punkte zum Sieg
    radius: 2.8,             // Ball
    breit: 2.6,              // Schläger
    winkel: 50,              // größter Abflugwinkel zur Waagerechten (Grad)
    anspielWinkel: 22,
    anspielTempo: 0.55,      // der Ball kommt langsam ins Spiel
    proSchlag: 0.05,         // Zuwachs je Schlag im Ballwechsel
    hoechstTempo: 1.6,
    schrumpfAb: 14,          // ab diesem Schlag eines Ballwechsels werden beide Schläger kleiner
    schrumpfJe: 0.04,        // Anteil der vollen Größe je Schlag
    kleinste: 0.5,           // Untergrenze (Anteil der vollen Größe)
    weich: 0.12,             // Sekunden: so sanft geht die Größe zum neuen Wert
    pause: 1.1,              // nach einem Punkt
    warten: 0.6              // Ball liegt sichtbar in der Mitte
  };

  const andere = s => s === 'links' ? 'rechts' : 'links';
  const klemme = (w, a, b) => Math.max(a, Math.min(b, w));

  // zufall: Funktion wie Math.random; rand: Abstand der Schlägermitte vom Feldrand
  function neu(opt) {
    const z = {
      breite: opt.breite, rand: opt.rand,
      stufe: { links: opt.links, rechts: opt.rechts },
      y: { links: 50, rechts: 50 },
      soll: { links: 50, rechts: 50 },   // wo der Finger den Schläger haben will
      groesse: 1,                         // Anteil der vollen Schlägergröße, für beide gleich
      punkte: { links: 0, rechts: 0 },
      ball: { x: opt.breite / 2, y: 50, vx: 0, vy: 0 },
      phase: 'warten', uhr: WERTE.warten + WERTE.pause, rest: 0,
      schlaege: 0, laengster: 0, zeit: 0,
      nach: null, sieger: null, ereignisse: [],
      zufall: opt.zufall || Math.random
    };
    z.nach = z.zufall() < 0.5 ? 'links' : 'rechts';
    return z;
  }

  const halb = (z, seite) => STUFEN[z.stufe[seite]].halb * z.groesse;
  const zielGroesse = n => Math.max(WERTE.kleinste, 1 - WERTE.schrumpfJe * Math.max(0, n - WERTE.schrumpfAb + 1));
  const mitteX = (z, seite) => seite === 'links' ? z.rand : z.breite - z.rand;
  // Vorderkante des Schlägers (zur Feldmitte hin)
  const kante = (z, seite) => seite === 'links' ? z.rand + WERTE.breit / 2 : z.breite - z.rand - WERTE.breit / 2;

  // Waagerechtes Tempo des Balls in Richtung einer Seite
  function tempo(z, seite, faktor) {
    const weg = kante(z, 'rechts') - kante(z, 'links') - 2 * WERTE.radius;
    return weg / STUFEN[z.stufe[seite]].flug * faktor;
  }

  const faktor = n => Math.min(1 + WERTE.proSchlag * Math.max(0, n - 1), WERTE.hoechstTempo);

  // Schläger setzen (Mitte), wirkt sofort und bleibt im Feld
  function setze(z, seite, y) {
    z.soll[seite] = klemme(y, 0, 100);
    const h = halb(z, seite);
    z.y[seite] = klemme(z.soll[seite], h, 100 - h);
  }

  // Größe weich nachführen; die Schlägermitte bleibt dabei am Finger (und der Schläger im Feld)
  function wachsen(z) {
    const ziel = zielGroesse(z.schlaege);
    if (z.groesse === ziel) return;
    z.groesse += (ziel - z.groesse) * (1 - Math.exp(-WERTE.schritt / WERTE.weich));
    if (Math.abs(ziel - z.groesse) < 0.0005) z.groesse = ziel;
    setze(z, 'links', z.soll.links); setze(z, 'rechts', z.soll.rechts);
  }

  function andereBreite(z, breite, rand) {
    z.ball.x *= breite / z.breite;
    z.ball.vx *= (breite - 2 * rand) / (z.breite - 2 * z.rand);
    z.breite = breite; z.rand = rand;
  }

  function anspiel(z) {
    const w = (z.zufall() * 2 - 1) * WERTE.anspielWinkel * Math.PI / 180;
    const v = tempo(z, z.nach, WERTE.anspielTempo);
    z.ball.vx = z.nach === 'links' ? -v : v;
    z.ball.vy = v * Math.tan(w);
    z.phase = 'flug';
  }

  function punkt(z, seite) {
    z.punkte[seite]++;
    z.ereignisse.push({ art: 'punkt', seite: seite });
    z.schlaege = 0;
    if (z.punkte[seite] >= WERTE.ziel) {
      z.phase = 'ende'; z.sieger = seite;
      z.ereignisse.push({ art: 'sieg', seite: seite });
      return;
    }
    z.nach = andere(seite);
    z.phase = 'pause'; z.uhr = WERTE.pause;
  }

  function mitteBall(z) { z.ball.x = z.breite / 2; z.ball.y = 50; z.ball.vx = z.ball.vy = 0; }

  function schritt(z) {
    const dt = WERTE.schritt, b = z.ball, r = WERTE.radius;
    if (z.phase === 'ende') return;
    z.zeit += dt;
    wachsen(z);
    if (z.phase === 'pause') {
      z.uhr -= dt;
      if (z.uhr <= 0) { mitteBall(z); z.phase = 'warten'; z.uhr = WERTE.warten; }
      return;
    }
    if (z.phase === 'warten') {
      z.uhr -= dt;
      if (z.uhr <= 0) anspiel(z);
      return;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < r && b.vy < 0) { b.y = 2 * r - b.y; b.vy = -b.vy; z.ereignisse.push({ art: 'bande' }); }
    if (b.y > 100 - r && b.vy > 0) { b.y = 2 * (100 - r) - b.y; b.vy = -b.vy; z.ereignisse.push({ art: 'bande' }); }

    const seite = b.vx < 0 ? 'links' : 'rechts', richtung = b.vx < 0 ? -1 : 1;
    // Trefferzone: vom vorderen Rand bis zur Rückseite des Schlägers. So fliegt der Ball nie hindurch,
    // auch nicht, wenn der Finger den Schläger erst im letzten Moment heranzieht.
    const vorn = b.x + richtung * r, k = kante(z, seite), hinten = mitteX(z, seite) + richtung * WERTE.breit / 2;
    if ((vorn - k) * richtung >= 0 && (b.x - hinten) * richtung <= 0 && Math.abs(b.y - z.y[seite]) <= halb(z, seite) + r) {
      const lage = klemme((b.y - z.y[seite]) / (halb(z, seite) + r), -1, 1);
      z.schlaege++;
      z.laengster = Math.max(z.laengster, z.schlaege);
      const ziel = andere(seite), v = tempo(z, ziel, faktor(z.schlaege));
      b.x = k - richtung * r;
      b.vx = -richtung * v;
      b.vy = v * Math.tan(lage * WERTE.winkel * Math.PI / 180);
      z.ereignisse.push({ art: 'schlag', seite: seite, x: b.x, y: b.y });
    }
    if (b.x < -r) punkt(z, 'rechts');
    else if (b.x > z.breite + r) punkt(z, 'links');
  }

  // Zeit weiterlaufen lassen; rechnet in festen Schritten
  function weiter(z, dt) {
    z.rest += dt;
    while (z.rest >= WERTE.schritt - 1e-9) { z.rest -= WERTE.schritt; schritt(z); }
  }

  const api = { STUFEN, WERTE, neu, weiter, setze, halb, zielGroesse, mitteX, kante, faktor, tempo, andereBreite, andere };
  if (typeof module !== 'undefined') module.exports = api; else wurzel.Duell = api;
})(this);
