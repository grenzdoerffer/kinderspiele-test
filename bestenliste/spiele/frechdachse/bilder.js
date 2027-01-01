// Die gemalten Bilder: Laden, Lage im Feld 1600 x 900, Zeichnen und "was ist an diesem Punkt zu sehen".
// Orte und Groessen stammen aus der Bildlieferung (Verstecke) und aus logik.js (Figuren).
(function (wurzel) {
  'use strict';
  const V = wurzel.FrechdachseLogik.VERSTECKE;
  const HINTERGRUND = { links: -200, oben: -170, breite: 2000, hoehe: 1240 };
  const FIGUR_JE_R = 6.144;   // Kantenlaenge des Figurenbilds im Feld = r * 6,144, Mitte = x/y des Verstecks
  const POSEN = ['frech', 'guckt', 'duckt', 'getroffen'];
  const ARTEN = { dachs: 'dachs', gold: 'gold', freund: 'eichhoernchen' };
  // unten: unterhalb dieser Linie wird die Figur nie gezeichnet
  const VERSTECKE = [
    { bild: 'haus-rot',    links: 173,  oben: 364, breite: 255, hoehe: 179, unten: 454 },
    { bild: 'haus-braun',  links: 673,  oben: 364, breite: 255, hoehe: 187, unten: 458 },
    { bild: 'haus-blau',   links: 1143, oben: 342, breite: 265, hoehe: 195, unten: 440 },
    { bild: 'stand-vorne', hinten: 'stand-hinten', links: 60, oben: 414, breite: 240, hoehe: 235, theke: 568, unten: 568, innen: [90, 274] },
    { bild: 'haufen1',     links: 475,  oben: 560, breite: 290, hoehe: 146, unten: 648 },
    { bild: 'fass',        links: 965,  oben: 558, breite: 190, hoehe: 232, unten: 639 },
    { bild: 'kiste',       links: 260,  oben: 744, breite: 240, hoehe: 189, unten: 838 },
    { bild: 'haufen2',     links: 665,  oben: 746, breite: 370, hoehe: 186, unten: 858 },
    { bild: 'holz',        links: 1155, oben: 746, breite: 290, hoehe: 190, unten: 909 }
  ];
  const NAMEN = ['dorf', 'stand-hinten'].concat(VERSTECKE.map(v => v.bild));
  Object.keys(ARTEN).forEach(a => POSEN.forEach(p => NAMEN.push(ARTEN[a] + '-' + p)));

  for (let i = 1; i <= 3; i++) NAMEN.push('hamster' + i + '-lauf1', 'hamster' + i + '-lauf2', 'hamster' + i + '-ball');
  NAMEN.push('hamsterrad');
  // Hamsterraeder stehen dort, wo kein Versteck und keine Figur ist; r = Radius des Rads
  const RAEDER = [{ x: 112, y: 784, r: 78 }, { x: 1526, y: 788, r: 68 }, { x: 590, y: 812, r: 60 }];

  const bilder = {}, masken = {};
  let klein = {};   // auf Bildschirmgroesse verkleinerte Fassungen
  let faktor = 1;   // Bildschirmpunkte je Feldeinheit

  // Merkt sich, wo ein Bild deckt (in halber Aufloesung), und den Rahmen des Sichtbaren (Anteile 0..1)
  function maskeMachen(bild) {
    const b = Math.ceil(bild.naturalWidth / 2), h = Math.ceil(bild.naturalHeight / 2);
    const c = document.createElement('canvas'); c.width = b; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(bild, 0, 0, b, h);
    const d = x.getImageData(0, 0, b, h).data, a = new Uint8Array(b * h);
    let oben = h, unten = 0, links = b, rechts = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) {
      if (d[(j * b + i) * 4 + 3] <= 60) continue;
      a[j * b + i] = 1;
      if (j < oben) oben = j;
      if (j > unten) unten = j;
      if (i < links) links = i;
      if (i > rechts) rechts = i;
    }
    return { a: a, b: b, h: h, oben: oben / h, unten: (unten + 1) / h, links: links / b, rechts: (rechts + 1) / b };
  }
  // u, v: Lage im Bild als Anteil 0..1
  function deckt(name, u, v) {
    const m = masken[name];
    if (!m || u < 0 || v < 0 || u >= 1 || v >= 1) return false;
    return m.a[Math.floor(v * m.h) * m.b + Math.floor(u * m.b)] === 1;
  }

  function einBild(name) {
    return new Promise((ok, fehler) => {
      if (bilder[name]) { ok(); return; }
      const b = new Image();
      const uhr = setTimeout(() => fehler(new Error('Zeit ' + name)), 30000);
      b.onload = () => {
        clearTimeout(uhr);
        try { if (name !== 'dorf') masken[name] = maskeMachen(b); bilder[name] = b; ok(); } catch (e) { fehler(e); }
      };
      b.onerror = () => { clearTimeout(uhr); fehler(new Error('fehlt ' + name)); };
      b.src = 'bilder/' + name + '.webp?v=202701011314';
    });
  }
  // Laedt alles Fehlende. fortschritt(fertig, alle) nach jedem Bild.
  function laden(fortschritt) {
    let fertig = 0;
    return Promise.all(NAMEN.map(n => einBild(n).then(() => fortschritt(++fertig, NAMEN.length))));
  }

  function groesseSetzen(f) { faktor = f; klein = {}; }
  function verkleinert(name, breite, hoehe) {
    const b = Math.max(1, Math.round(breite * faktor)), schluessel = name + ':' + b;
    let k = klein[schluessel];
    if (!k) {
      k = klein[schluessel] = document.createElement('canvas');
      k.width = b; k.height = Math.max(1, Math.round(hoehe * faktor));
      const x = k.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(bilder[name], 0, 0, k.width, k.height);
    }
    return k;
  }
  function male(c, name, x, y, b, h) { c.drawImage(verkleinert(name, b, h), x, y, b, h); }

  // Hintergrund; (x0,y0)-(x1,y1) ist alles Sichtbare in Feld-Einheiten
  function hintergrund(c, x0, y0, x1, y1) {
    c.fillStyle = '#16203f'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (!bilder.dorf) return;
    const hb = HINTERGRUND.breite / 2, hh = HINTERGRUND.hoehe / 2, mx = HINTERGRUND.links + hb, my = HINTERGRUND.oben + hh;
    // nur bei sehr ungewoehnlichen Formaten groesser ziehen, damit keine Raender frei bleiben
    const k = Math.max(1, (mx - x0) / hb, (x1 - mx) / hb, (my - y0) / hh, (y1 - my) / hh);
    c.drawImage(bilder.dorf, mx - hb * k, my - hh * k, HINTERGRUND.breite * k, HINTERGRUND.hoehe * k);
  }

  let schattenBild = null;
  function schattenMalen(c, x, y, b, h) {
    if (!schattenBild) {
      schattenBild = document.createElement('canvas'); schattenBild.width = schattenBild.height = 128;
      const x = schattenBild.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(14,22,52,0.5)'); g.addColorStop(0.65, 'rgba(14,22,52,0.3)'); g.addColorStop(1, 'rgba(14,22,52,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    c.drawImage(schattenBild, x - b / 2, y - h / 2, b, h);
  }
  function schatten(c, i) {
    const v = VERSTECKE[i], h = v.breite * 0.2;
    schattenMalen(c, v.links + v.breite / 2, v.oben + v.hoehe - h * 0.1, v.breite * 1.16, h);
  }
  function rueckwand(c, i) {
    const v = VERSTECKE[i];
    if (v.hinten) male(c, v.hinten, v.links, v.oben, v.breite, v.hoehe);
  }
  function vorne(c, i) {
    const v = VERSTECKE[i];
    if (v.theke) male(c, v.bild, v.links, v.theke, v.breite, v.oben + v.hoehe - v.theke);
    else male(c, v.bild, v.links, v.oben, v.breite, v.hoehe);
  }

  // Wo das Figurenbild gerade steht. hoch: 0 = ganz versteckt, 1 = ganz oben
  function lage(i, typ, pose, hoch) {
    const g = V[i].r * FIGUR_JE_R, name = ARTEN[typ] + '-' + pose;
    const oben = V[i].y - g / 2;
    const weg = VERSTECKE[i].unten - (oben + (masken[name] ? masken[name].oben : 0) * g);
    return { name: name, x: V[i].x - g / 2, y: oben + (1 - hoch) * weg, g: g, unten: VERSTECKE[i].unten, innen: VERSTECKE[i].innen };
  }
  // Die Unterkante laeuft weich aus, damit neben schmalen Verstecken keine harte Kante bleibt.
  // Im Stand verschwindet alles Breite (Eichhoernchenschwanz) hinter den Pfosten.
  const AUSLAUF = 26, STREIFEN = 7;
  function figur(c, l) {
    const t = c.getTransform(), punktgenau = y => (Math.round(y * t.d + t.f) - t.f) / t.d;
    const links = l.innen ? l.innen[0] : l.x, breite = l.innen ? l.innen[1] - l.innen[0] : l.g;
    let von = l.y;
    for (let i = 0; i <= STREIFEN; i++) {
      const bis = punktgenau(l.unten - AUSLAUF + AUSLAUF * i / STREIFEN);
      if (bis > von) {
        c.save();
        c.beginPath(); c.rect(links, von, breite, bis - von); c.clip();
        if (i) c.globalAlpha = 1 - (i - 0.5) / STREIFEN;
        male(c, l.name, l.x, l.y, l.g, l.g);
        c.restore();
        von = bis;
      }
    }
  }

  // Ist an (x,y) die Figur in dieser Lage gemalt (ohne das, was davor steht)?
  function figurDeckt(l, x, y) { return y < l.unten && (!l.innen || (x >= l.innen[0] && x <= l.innen[1])) && deckt(l.name, (x - l.x) / l.g, (y - l.y) / l.g); }
  function vorneDeckt(i, x, y) {
    const v = VERSTECKE[i], oben = v.theke || v.oben, h = v.oben + v.hoehe - oben;
    return deckt(v.bild, (x - v.links) / v.breite, (y - oben) / h);
  }
  function rueckwandDeckt(i, x, y) {
    const v = VERSTECKE[i];
    return !!v.hinten && deckt(v.hinten, (x - v.links) / v.breite, (y - v.oben) / v.hoehe);
  }

  // Rad i mit seinem Hamster. dreh: Winkel des Rads, laeuft: rennt gerade, fertig: 0..1, wie gross der Schneeball schon ist
  function hamsterrad(c, i, dreh, laeuft, fertig) {
    const R = RAEDER[i], r = R.r, boden = r + 14;
    c.save(); c.translate(R.x, R.y);
    schattenMalen(c, 0, boden, r * 2.3, r * 0.42);
    c.lineCap = 'round';
    [[r * 0.17, '#2c1a10'], [r * 0.11, '#7a4a26']].forEach(p => {
      c.lineWidth = p[0]; c.strokeStyle = p[1];
      c.beginPath(); c.moveTo(-r * 0.72, boden - 4); c.lineTo(0, 0); c.lineTo(r * 0.72, boden - 4); c.stroke();
    });
    c.save(); c.rotate(dreh); male(c, 'hamsterrad', -r, -r, 2 * r, 2 * r); c.restore();
    const b = r * 1.36, h = b * 320 / 420, takt = Math.floor(Math.abs(dreh) / 0.42) % 2, hoch = laeuft && takt ? r * 0.05 : 0;
    male(c, 'hamster' + (i + 1) + '-lauf' + (laeuft && !takt ? 1 : 2), -b / 2, r * 0.76 - h - hoch, b, h);
    if (fertig > 0.04) {
      const g = r * 0.27 * Math.sqrt(fertig), y = boden + 4 - g;
      [[0, 0, 1.1, '#8fa6d6'], [0, 0, 1, '#dbe6fb'], [-0.18, -0.2, 0.72, '#fff']].forEach(p => {
        c.beginPath(); c.arc(p[0] * g, y + p[1] * g, p[2] * g, 0, Math.PI * 2); c.fillStyle = p[3]; c.fill();
      });
    }
    c.restore();
  }
  function radBei(x, y, anzahl) { return RAEDER.slice(0, anzahl).some(R => Math.hypot(x - R.x, y - R.y) < R.r + 8); }

  // Das Eichhoernchen klein fuer den Hinweis am Startbild, in ein Quadrat eingepasst
  function hinweisBild(c, seite) {
    const name = 'eichhoernchen-guckt', m = masken[name], b = bilder[name];
    const bx = m.links * b.naturalWidth, by = m.oben * b.naturalHeight;
    const bb = (m.rechts - m.links) * b.naturalWidth, bh = (m.unten - m.oben) * b.naturalHeight;
    const k = seite / Math.max(bb, bh);
    c.drawImage(b, bx, by, bb, bh, (seite - bb * k) / 2, (seite - bh * k) / 2, bb * k, bh * k);
  }

  wurzel.Bilder = {
    NAMEN: NAMEN, VERSTECKE: VERSTECKE, laden: laden, groesseSetzen: groesseSetzen,
    hintergrund: hintergrund, schatten: schatten, rueckwand: rueckwand, vorne: vorne,
    lage: lage, figur: figur, figurDeckt: figurDeckt, vorneDeckt: vorneDeckt, rueckwandDeckt: rueckwandDeckt,
    hinweisBild: hinweisBild, RAEDER: RAEDER, hamsterrad: hamsterrad, radBei: radBei
  };
})(window);
