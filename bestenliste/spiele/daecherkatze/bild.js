// Zeichnet Nachthimmel, ferne Stadt, Dächer, Körbe, Ziegel, Laternen, Glühwürmchen, Uhrturm und die Katze (mit den Bildern aus bilder/, sonst per Code).
(function (ziel) {
  'use strict';
  const TAU = Math.PI * 2;
  // fester "Zufall", damit Fenster und Sterne nicht flackern
  const wahl = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  function oval(c, x, y, rx, ry, w) { c.beginPath(); c.ellipse(x, y, rx, ry, w || 0, 0, TAU); c.fill(); }
  function form(c, punkte, farbe) {
    c.fillStyle = farbe; c.beginPath(); c.moveTo(punkte[0], punkte[1]);
    for (let i = 2; i < punkte.length; i += 2) c.lineTo(punkte[i], punkte[i + 1]);
    c.closePath(); c.fill();
  }

  function himmel(c, b, h, kx) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b1230'); g.addColorStop(0.6, '#1b2a57'); g.addColorStop(1, '#33436f');
    c.fillStyle = g; c.fillRect(0, 0, b, h);
    c.fillStyle = '#dfe7ff';
    for (let i = 0; i < 90; i++) {
      const x = ((wahl(i) * 2000 - kx * 0.03) % 2000 + 2000) % 2000;
      if (x > b) continue;
      c.globalAlpha = 0.25 + wahl(i + 7) * 0.6;
      c.fillRect(x, wahl(i + 3) * h * 0.6, 2, 2);
    }
    c.globalAlpha = 0.12; c.fillStyle = '#f6efd2'; oval(c, b * 0.8, h * 0.17, 62, 62);
    c.globalAlpha = 1; oval(c, b * 0.8, h * 0.17, 34, 34);
    c.fillStyle = '#e3dab8'; oval(c, b * 0.8 - 10, h * 0.17 - 6, 7, 6); oval(c, b * 0.8 + 11, h * 0.17 + 10, 5, 4);
  }

  // Zwei Reihen ferner Giebel und Türmchen, die langsamer mitziehen
  function ferne(c, b, h, kx, ky, tiefe, breite, grund, farbe, licht, fest) {
    const versatz = kx * tiefe, erstes = Math.floor(versatz / breite) - 1;
    for (let i = erstes; i * breite - versatz < b + breite; i++) {
      const r = wahl(i + tiefe * 1000), x = i * breite - versatz;
      const oben = grund - 40 - r * 120 - ky * tiefe;
      c.fillStyle = farbe; c.fillRect(x, oben, breite + 1, h - oben);
      if (r > 0.82) {                                   // Türmchen
        c.fillRect(x + breite * 0.35, oben - 60, breite * 0.3, 62);
        form(c, [x + breite * 0.3, oben - 58, x + breite * 0.5, oben - 112, x + breite * 0.7, oben - 58], farbe);
      } else {
        form(c, [x, oben + 1, x + breite / 2, oben - 24 - wahl(i + 5) * 34, x + breite, oben + 1], farbe);
      }
      c.fillStyle = licht;
      if (wahl(i + 9) > 0.55) c.fillRect(x + breite * (0.2 + wahl(i + 2) * 0.5), oben + 24 + wahl(i + 4) * 40, 5, 8);
      if (fest > 0) {
        c.fillStyle = '#ffd27a';
        for (let k = 0; k < 9; k++) {
          if (wahl(i * 13 + k) > fest) continue;
          c.fillRect(x + 12 + (k % 3) * (breite - 32) / 2, oben + 14 + Math.floor(k / 3) * 30, 7, 11);
        }
      }
    }
  }

  function haus(c, d, nr, unten, links, rechts, hell) {
    const x = d.x, y = d.y, b = d.b;
    const fassade = ['#2a2745', '#2d2a41', '#262c48', '#31283f'][nr % 4];
    c.fillStyle = fassade; c.fillRect(x, y + 10, b, unten - y);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x, y + 34, b, 8);
    for (let fx = x + 34, i = 0; fx + 26 < x + b - 20; fx += 86, i++) {
      if (fx + 30 < links || fx > rechts) continue;
      for (let fy = y + 70, j = 0; fy < Math.min(unten, y + 520); fy += 92, j++) {
        const r = wahl(nr * 31 + i * 7 + j);
        c.fillStyle = r > 0.83 - hell(fx) * 0.85 ? (hell(fx) > 0.3 ? '#f2c163' : '#d9a954') : '#171a33';
        c.beginPath(); c.moveTo(fx, fy + 40); c.lineTo(fx, fy + 9); c.quadraticCurveTo(fx + 12, fy - 7, fx + 24, fy + 9); c.lineTo(fx + 24, fy + 40); c.closePath(); c.fill();
        c.fillStyle = fassade; c.fillRect(fx + 11, fy, 2, 40);
      }
    }
    // Dachkante mit Ziegeln: hier läuft die Katze
    c.fillStyle = '#6d3f4a'; c.fillRect(x - 4, y, b + 8, 20);
    c.fillStyle = '#56303d';
    for (let tx = x; tx < x + b - 8; tx += 24) {
      if (tx + 24 < links || tx > rechts) continue;
      c.beginPath(); c.arc(tx + 12, y + 20, 11, 0, Math.PI); c.fill();
    }
    c.fillStyle = '#b3808a'; c.fillRect(x - 4, y, b + 8, 4);
  }

  function markise(c, m, stoss) {
    const x = m.x, y = m.y, b = m.b, dell = stoss * 14;
    c.strokeStyle = '#4a4766'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x + 12, y + 8); c.lineTo(x + 12, y + 420); c.moveTo(x + b - 12, y + 8); c.lineTo(x + b - 12, y + 420); c.stroke();
    const n = 7, w = b / n, kurve = t => y + 4 * dell * t * (1 - t);
    for (let i = 0; i < n; i++) {
      const x0 = x + i * w, x1 = x0 + w, y0 = kurve(i / n), y1 = kurve((i + 1) / n);
      const farbe = i % 2 ? '#e8dcc0' : '#b5403f';
      form(c, [x0, y0, x1, y1, x1, y1 + 16, x0, y0 + 16], farbe);
      c.fillStyle = farbe; c.beginPath(); c.arc(x0 + w / 2, (y0 + y1) / 2 + 16, w / 2, 0, Math.PI); c.fill();
    }
  }

  function uhrturm(c, x, y) {
    c.fillStyle = '#3b3760'; c.fillRect(x - 75, y - 330, 150, 330);
    c.fillStyle = '#4a4675'; c.fillRect(x - 85, y - 345, 170, 18);
    form(c, [x - 90, y - 343, x, y - 480, x + 90, y - 343], '#6d3f4a');
    c.fillStyle = '#c9a85c'; c.fillRect(x - 2, y - 505, 4, 30); oval(c, x, y - 508, 7, 7);
    c.fillStyle = '#f3e3ae'; oval(c, x, y - 260, 50, 50);
    c.strokeStyle = '#2a2745'; c.lineWidth = 4;
    c.beginPath(); c.arc(x, y - 260, 50, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) {
      const w = i * TAU / 12;
      c.beginPath(); c.moveTo(x + Math.cos(w) * 39, y - 260 + Math.sin(w) * 39); c.lineTo(x + Math.cos(w) * 45, y - 260 + Math.sin(w) * 45); c.stroke();
    }
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y - 260); c.lineTo(x, y - 296); c.moveTo(x, y - 260); c.lineTo(x + 24, y - 246); c.stroke();
    c.lineCap = 'butt';
    c.fillStyle = '#e0b25a';                              // offene Tür
    c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 30, y - 55); c.quadraticCurveTo(x, y - 100, x + 30, y - 55); c.lineTo(x + 30, y); c.closePath(); c.fill();
  }

  // Lastkorb an Seilen: oben ist die Trittfläche
  function korb(c, p, hochHinaus) {
    c.strokeStyle = '#8a7a58'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(p.x + 8, p.y); c.lineTo(p.x + p.b / 2, p.y - 190); c.lineTo(p.x + p.b - 8, p.y);
    c.moveTo(p.x + p.b / 2, p.y - 190); c.lineTo(p.x + p.b / 2, hochHinaus); c.stroke();
    c.fillStyle = '#8a5f36';
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.b, p.y); c.lineTo(p.x + p.b - 14, p.y + 46); c.lineTo(p.x + 14, p.y + 46); c.closePath(); c.fill();
    c.strokeStyle = '#6a4526'; c.lineWidth = 3; c.beginPath();
    for (let i = 1; i * 18 < p.b - 14; i++) { c.moveTo(p.x + i * 18, p.y + 6); c.lineTo(p.x + i * 18 + 3, p.y + 44); }
    c.moveTo(p.x + 7, p.y + 24); c.lineTo(p.x + p.b - 7, p.y + 24); c.stroke();
    c.fillStyle = '#c9a066'; c.fillRect(p.x - 3, p.y, p.b + 6, 7);
  }

  // Lose Ziegel auf einem Balken: erst wackeln, dann fallen
  function ziegel(c, m, seit, wackeln) {
    const faellt = seit >= wackeln, weg = faellt ? (seit - wackeln) : 0;
    if (weg > 1.2) return;
    const n = Math.max(3, Math.round(m.b / 34)), w = m.b / n;
    for (let i = 0; i < n; i++) {
      const zittern = seit >= 0 && !faellt ? Math.sin(seit * 55 + i * 2) * (1 + 4 * seit / wackeln) : 0;
      const tief = faellt ? 900 * weg * weg * (0.6 + wahl(i) * 0.5) : 0;
      c.save(); c.translate(m.x + i * w + w / 2 + zittern, m.y + tief); c.rotate(faellt ? weg * (wahl(i + 4) - 0.5) * 5 : zittern * 0.01);
      c.fillStyle = i % 2 ? '#a35546' : '#8f473c'; c.fillRect(-w / 2 + 1, 0, w - 2, 18);
      c.fillStyle = '#d08a70'; c.fillRect(-w / 2 + 1, 0, w - 2, 4);
      c.restore();
    }
    if (!faellt) {
      c.fillStyle = '#4a3a3a'; c.fillRect(m.x + 6, m.y + 20, m.b - 12, 7);
      c.fillRect(m.x + 14, m.y + 27, 6, 22); c.fillRect(m.x + m.b - 20, m.y + 27, 6, 22);
    }
  }

  function schein(c, x, y, r, staerke) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,190,90,' + staerke + ')'); g.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function laterne(c, l, an) {
    c.fillStyle = '#171a2e'; c.fillRect(l.x - 3, l.y - 92, 6, 92); c.fillRect(l.x - 12, l.y - 6, 24, 6);
    c.fillStyle = an ? '#ffe7a3' : '#3b4266'; c.fillRect(l.x - 11, l.y - 118, 22, 28);
    form(c, [l.x - 17, l.y - 116, l.x, l.y - 132, l.x + 17, l.y - 116], '#171a2e');
    c.fillStyle = '#171a2e'; c.fillRect(l.x - 13, l.y - 92, 26, 5); c.fillRect(l.x - 1, l.y - 118, 2, 28);
    if (an) { c.save(); c.globalCompositeOperation = 'lighter'; schein(c, l.x, l.y - 104, 330, 0.3); schein(c, l.x, l.y - 104, 60, 0.6); c.restore(); }
  }

  function gluehwurm(c, x, y, zeit, nr) {
    const dx = Math.sin(zeit * 1.7 + nr) * 3, dy = Math.cos(zeit * 2.3 + nr * 2) * 4, puls = 0.75 + 0.25 * Math.sin(zeit * 5 + nr * 3);
    const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, 20);
    g.addColorStop(0, 'rgba(220,255,130,' + 0.75 * puls + ')'); g.addColorStop(1, 'rgba(180,255,90,0)');
    c.fillStyle = g; c.fillRect(x + dx - 20, y + dy - 20, 40, 40);
    c.fillStyle = '#f6ffc8'; oval(c, x + dx, y + dy, 4, 4);
  }

  // Die Katze, nach rechts gezeichnet, Ursprung zwischen den Pfoten
  function bein(c, x, y, fx, fy, farbe) {
    c.strokeStyle = farbe; c.lineWidth = 6.5; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + fx) / 2 - 3, (y + fy) / 2 + 2, fx, fy - 3); c.lineTo(fx + 3, fy - 3); c.stroke();
  }

  function katze(c, x, y, richtung, haltung, lauf, zeit) {
    const FELL = '#9aa1ad', DUNKEL = '#747b89', HELL = '#c3c8d1', TUCH = '#d4343c';
    c.save(); c.translate(x, y); c.scale(richtung, 1);
    const p = lauf / 17;
    let hub = 0, neig = 0, beine, schwanz, tuch;
    if (haltung === 'laufen') {
      hub = Math.abs(Math.sin(p)) * -3;
      const f = (o) => [Math.sin(p + o) * 13, -Math.max(0, Math.cos(p + o)) * 9];
      beine = [f(Math.PI), f(Math.PI + 0.9), f(0), f(0.9)];
      schwanz = [-44, -34 + Math.sin(p) * 4, -58, -30 + Math.sin(p - 1) * 5]; tuch = 1;
    } else if (haltung === 'springen') {
      neig = -0.22; beine = [[-16, -5], [-12, -2], [14, -14], [18, -10]];
      schwanz = [-42, -12, -58, -8]; tuch = 1;
    } else if (haltung === 'fallen') {
      neig = 0.16; beine = [[-4, -1], [2, 0], [10, 1], [16, 0]];
      schwanz = [-42, -44, -40, -64]; tuch = 0.6;
    } else {
      hub = Math.sin(zeit * 2.2) * 0.8; beine = [[1, 0], [4, 0], [0, 0], [3, 0]];
      schwanz = [-42, -8, -36, -38 + Math.sin(zeit * 2) * 4]; tuch = 0;
    }
    c.translate(0, -20); c.rotate(neig); c.translate(0, 20 + hub);
    // Schwanz
    c.strokeStyle = FELL; c.lineWidth = 6.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-18, -25); c.quadraticCurveTo(schwanz[0], schwanz[1], schwanz[2], schwanz[3]); c.stroke();
    bein(c, -12, -20 - hub / 2, -15 + beine[0][0], beine[0][1] - hub, DUNKEL);
    bein(c, 11, -20 - hub / 2, 10 + beine[2][0], beine[2][1] - hub, DUNKEL);
    // Rumpf
    c.fillStyle = FELL; oval(c, -1, -23, 22, 11.5, -0.04); oval(c, -13, -23, 12, 12); oval(c, 12, -25, 11, 12);
    bein(c, -15, -19, -11 + beine[1][0], beine[1][1] - hub, FELL);
    bein(c, 14, -19, 15 + beine[3][0], beine[3][1] - hub, FELL);
    // Kopf
    c.fillStyle = FELL;
    form(c, [15, -43, 15, -59, 25, -47], FELL); form(c, [24, -47, 33, -59, 34, -42], FELL);
    oval(c, 24, -38, 12, 11);
    form(c, [18, -47, 17, -54, 22, -48], '#d79aa0');
    c.fillStyle = HELL; oval(c, 31, -34, 6.5, 4.8);
    c.fillStyle = '#e8d35a'; oval(c, 28, -41, 2.9, haltung === 'stehen' && zeit % 3.4 < 0.12 ? 0.5 : 3.1);
    c.fillStyle = '#14162a'; oval(c, 28.8, -41, 1, 2.3);
    c.fillStyle = '#6b4750'; oval(c, 36.5, -36, 1.9, 1.5);
    c.strokeStyle = 'rgba(230,235,245,0.65)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(33, -34); c.lineTo(45, -37); c.moveTo(33, -32); c.lineTo(44, -30); c.stroke();
    // rotes Halstuch: Band, Zipfel vorn und wehende Enden hinten
    c.strokeStyle = TUCH; c.lineWidth = 5.5; c.beginPath(); c.moveTo(14, -35); c.quadraticCurveTo(21, -25, 30, -28); c.stroke();
    form(c, [18, -29, 29, -28, 24, -18], TUCH);
    const w = Math.sin(zeit * 14 + p) * 4 * tuch;
    form(c, [15, -35, 15 - 10 - 16 * tuch, -34 - 8 * tuch + 12 * (1 - tuch) + w, 15 - 7 - 13 * tuch, -27 - 3 * tuch + 10 * (1 - tuch) + w, 16, -30], '#b82a35');
    c.restore();
  }

  // ---------- Zeichnen mit Bildern ----------
  const B = () => ziel.KatzeBilder;
  const bi = n => B() && B().bild(n);
  let px = 1;
  const rund = v => Math.round(v * px) / px;                 // auf ganze Bildpunkte: keine Nähte

  // Bild aus dem Ausschnitt (ax, ay, ab, ah) in Einheiten; nur was in [x0, x1] x [y0, y1] liegt
  let dunkel = 0;                                            // nur am Fluss: Abdunkeln vor Sonnenaufgang
  const F = () => ziel.KatzeFluss;
  function stueck(c, img, f, ax, ay, x, y, b, h, x0, y0, x1, y1) {
    const l = Math.max(x, x0), o = Math.max(y, y0), r = Math.min(x + b, x1), u = Math.min(y + h, y1);
    if (r <= l || u <= o) return;
    const zl = rund(l), zo = rund(o), zr = rund(r), zu = rund(u);
    if (zr <= zl || zu <= zo) return;
    if (dunkel > 0) F().male(c, img, dunkel, (ax + l - x) * f, (ay + o - y) * f, (r - l) * f, (u - o) * f, zl, zo, zr - zl, zu - zo);
    else c.drawImage(img, (ax + l - x) * f, (ay + o - y) * f, (r - l) * f, (u - o) * f, zl, zo, zr - zl, zu - zo);
  }

  function hintergrundBild(c, img, o, tag) {
    const s = o.strecke, b = o.b, h = o.h;
    const H = Math.max(h * 1.1, b * 0.55), W = H * img.width / img.height;
    const teil = Math.max(0, Math.min(1, (o.kx + b * 0.35) / s.ende));
    const y = Math.min(0, Math.max(h - H, -(H - h) * 0.5 - (o.ky - (s.startY - h * 0.66)) * 0.05));
    if (tag) return F().himmel(c, img, tag, o.morgen || 0, -Math.max(0, W - b) * teil, y, W, H, o.px || 1);   // deckt alles
    c.fillStyle = s.welt.grund; c.fillRect(0, 0, b, h);
    c.drawImage(img, -Math.max(0, W - b) * teil, y, W, H);
  }

  // Wie viel Anteil der Fenster bei x leuchtet
  function fensterAnteil(o, x, fest) {
    let a = 0;
    const s = o.strecke;
    for (let i = 0; i <= o.zustand.laterne; i++) {
      const l = s.laternen[i];
      if (Math.abs(l.x - x) < 340) a = Math.max(a, 0.45 * Math.min(1, (o.zeit - (o.an && o.an[i] !== undefined ? o.an[i] : -9)) / 3));
    }
    return Math.max(a, fest * 1.01);
  }

  function hausBild(c, o, d, nr, wandName, links, rechts, unten) {
    const s = o.strecke, k = B().MASSE[s.welt.kante], kante = bi(s.welt.kante), wand = bi(wandName), licht = bi(wandName + '-licht');
    const ufer = s.wasser !== null;                // Erde reicht bis unter das Gras und hat unregelmäßige Ränder
    const x0 = Math.max(d.x, links), x1 = Math.min(d.x + d.b, rechts), oben = d.y + (ufer ? 12 : 36);
    if (x1 <= x0) return;
    if (ufer) { c.save(); F().uferForm(c, d, oben, unten); c.clip(); }
    const f = wand.width / 270, ux = d.x + (d.b % 90) / 2 - 90;
    for (let i = Math.floor((x0 - ux) / 270); ux + i * 270 < x1; i++)
      for (let j = 0; oben + j * 300 < unten; j++) stueck(c, wand, f, 0, 0, ux + i * 270, oben + j * 300, 270, 300, x0, oben, x1, unten);
    if (licht) {
      const fl = licht.width / 270;
      for (let i = Math.floor((x0 - ux) / 90); ux + i * 90 < x1; i++) {
        const anteil = fensterAnteil(o, ux + i * 90 + 45, o.fest || 0);
        if (anteil <= 0) continue;
        for (let j = 0; oben + j * 100 < unten; j++) {
          if (wahl(nr * 97 + i * 13 + j * 7.3) >= anteil) continue;
          stueck(c, licht, fl, ((i % 3) + 3) % 3 * 90, (j % 3) * 100, ux + i * 90, oben + j * 100, 90, 100, x0, oben, x1, unten);
        }
      }
    }
    if (ufer) { F().uferSchatten(c, d, x0, x1, oben, unten); c.restore(); }
    const fk = kante.width / k.b, ky = d.y - k.ueber;
    const an = s.welt.kanteAn && bi(s.welt.kanteAn);
    for (let i = Math.floor((x0 - d.x) / k.b); d.x + i * k.b < x1; i++) {
      stueck(c, kante, fk, 0, 0, d.x + i * k.b, ky, k.b, k.h, x0, ky, x1, ky + k.h);
      if (!an) continue;
      const stark = Math.min(1, fensterAnteil(o, d.x + (i + 0.5) * k.b, o.fest || 0) / 0.45);
      if (stark <= 0) continue;
      c.globalAlpha = stark;
      stueck(c, an, an.width / k.b, 0, 0, d.x + i * k.b, ky, k.b, k.h, x0, ky, x1, ky + k.h);
      c.globalAlpha = 1;
    }
  }

  // Lose Ziegel: Stücke der Dachkante
  function ziegelBild(c, o, m, seit, wackeln) {
    const name = o.strecke.welt.kante, k = B().MASSE[name], img = bi(name), f = img.width / k.b;
    const faellt = seit >= wackeln, weg = faellt ? (seit - wackeln) : 0;
    if (weg > 1.2) return;
    const n = Math.max(3, Math.round(m.b / 34)), w = m.b / n;
    if (!faellt) {
      c.fillStyle = '#2e2426'; c.fillRect(m.x + 6, m.y + k.h - 6, m.b - 12, 9);
      c.fillRect(m.x + 14, m.y + k.h, 7, 22); c.fillRect(m.x + m.b - 21, m.y + k.h, 7, 22);
    }
    for (let i = 0; i < n; i++) {
      const zittern = seit >= 0 && !faellt ? Math.sin(seit * 55 + i * 2) * (1 + 4 * seit / wackeln) : 0;
      const tief = faellt ? 900 * weg * weg * (0.6 + wahl(i) * 0.5) : 0;
      c.save(); c.translate(m.x + i * w + w / 2 + zittern, m.y - k.ueber + tief); c.rotate(faellt ? weg * (wahl(i + 4) - 0.5) * 5 : zittern * 0.01);
      c.drawImage(img, ((i * w) % (k.b - w)) * f, 0, w * f, img.height, -w / 2 + 0.6, 0, w - 1.2, k.h);
      c.restore();
    }
  }

  function seil(c, x, y0, y1, dick, farbe) {
    c.strokeStyle = farbe; c.lineWidth = dick; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
  }
  function korbBild(c, name, img, p, oben) {
    const k = p.b / 160;
    if (name === 'gondel') {                      // zwei dünne Stangen nach oben
      const m = B().MASSE[name], y = p.y - m.tritt * k;
      for (const a of [0.07, 0.93]) seil(c, p.x + a * p.b, oben, p.y + 4, 3, '#b9973f');
      c.drawImage(img, p.x, y, p.b, m.h * k);
      return;
    }
    const y = p.y - 80 * k;
    for (const a of [54.5 / 416, 359.5 / 416]) seil(c, p.x + a * p.b, oben, y + 1, 9 / 416 * p.b, '#84704c');
    c.drawImage(img, p.x, y, p.b, 176.5 * k);
  }
  // Schaukel: Brett an zwei Seilen, die sich oben an einem festen Ring treffen
  function schaukel(c, m, p, oben) {
    const rx = m.x + m.b / 2, ry = m.y - 330;
    c.strokeStyle = '#a58c5c'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(rx, Math.min(oben, ry)); c.lineTo(rx, ry); c.lineTo(p.x + 10, p.y + 3); c.moveTo(rx, ry); c.lineTo(p.x + p.b - 10, p.y + 3); c.stroke();
    c.lineCap = 'butt';
    c.fillStyle = '#d9b25a'; oval(c, rx, ry, 8, 8);
    c.fillStyle = '#5b3a22'; c.fillRect(p.x, p.y + 7, p.b, 11);
    c.fillStyle = '#9a673b'; c.fillRect(p.x, p.y, p.b, 9);
    c.fillStyle = '#d6a468'; c.fillRect(p.x, p.y, p.b, 3);
    c.fillStyle = '#d4343c'; c.fillRect(p.x + 6, p.y - 1, 9, 20); c.fillRect(p.x + p.b - 15, p.y - 1, 9, 20);
  }
  // Aufwind: Trägt er, steht eine helle Säule mit einem Polster aus liegenden Blättern an der Oberkante. Kurz davor wächst sie von
  // unten herauf und kommt genau dann oben an, wenn er trägt. In der Ruhe sinken nur wenige matte Blätter. haelt = trägt gerade die Katze
  const BLATT = ['#ffc65c', '#ff9a5a', '#d3e06a', '#ffe08a'];
  function blatt(c, x, y, gross, dreh, farbe) {
    c.save(); c.translate(x, y); c.rotate(dreh); c.scale(gross, gross);
    c.fillStyle = farbe; c.strokeStyle = 'rgba(40,20,20,.75)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, -10, 14, 0); c.quadraticCurveTo(0, 10, -14, 0); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-10, 0); c.lineTo(17, 0); c.stroke();
    c.restore();
  }
  // Leuchtende Luft mit weichen Seiten, einmal gemalt und dann gestreckt: oben hell, nach unten verlaufend
  let saeule = null;
  function saeulenBild() {
    if (saeule) return saeule;
    saeule = document.createElement('canvas'); saeule.width = saeule.height = 96;
    const g = saeule.getContext('2d'), d = g.createImageData(96, 96);
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const v = y / 95, s = Math.min(1, Math.min(x, 95 - x) / 20), w = s * s * (3 - 2 * s), i = (y * 96 + x) * 4;
      const stark = v < 0.35 ? 0.66 - 0.24 * v / 0.35 : 0.42 * (1 - (v - 0.35) / 0.65), warm = Math.max(0, 1 - v / 0.35);
      d.data[i] = 225 + 30 * warm; d.data[i + 1] = 240 + 10 * warm; d.data[i + 2] = 255 - 30 * warm; d.data[i + 3] = 255 * stark * w;
    }
    g.putImageData(d, 0, 0);
    return saeule;
  }
  function aufwind(c, f, t, zeit, unten, haelt) {
    const w = haelt ? { hoch: 1, kraft: 1 } : window.Katze.windSaeule(f, t), fuss = Math.min(unten, f.y + 260), ganz = fuss - f.oben;
    c.save();
    if (w.hoch <= 0) {
      for (let i = 0; i < 4; i++) {
        const a = (zeit * 0.12 + wahl(i + 17)) % 1;
        c.globalAlpha = 0.4 * Math.sin(Math.PI * a);
        blatt(c, f.x + (i + 0.5) * f.b / 4 + Math.sin(zeit * 1.5 + i * 2) * 14, f.y + 20 + a * (fuss - f.y - 20), 0.7, Math.sin(zeit + i) * 0.5, '#8a7f78');
      }
      c.restore(); return;
    }
    const oben = fuss - ganz * w.hoch, k = w.kraft;
    c.globalAlpha = k; c.drawImage(saeulenBild(), f.x, oben, f.b, fuss - oben);
    // helle Luftfäden ziehen in Schlangenlinien nach oben
    c.strokeStyle = '#fffbe8'; c.lineCap = 'round';
    const faeden = Math.max(3, Math.round(f.b / 55));
    for (let i = 0; i < faeden; i++) {
      const a = (zeit * (0.55 + wahl(i + 41) * 0.3) + wahl(i + 47)) % 1, y0 = fuss - a * (ganz + 70), x = f.x + f.b * (0.12 + 0.76 * (i + 0.5) / faeden);
      c.globalAlpha = 0.5 * Math.sin(Math.PI * a) * k; c.lineWidth = 2 + wahl(i + 53) * 2;
      c.beginPath();
      for (let j = 0; j <= 7; j++) { const y = Math.max(oben + 4, Math.min(fuss, y0 + j * 10)), u = x + Math.sin(y / 26 + i * 2) * 7; if (j) c.lineTo(u, y); else c.moveTo(u, y); }
      c.stroke();
    }
    // aufsteigende Blätter, liegend
    const n = Math.round(f.b / 30);
    for (let i = 0; i < n; i++) {
      const a = (zeit * (0.5 + wahl(i + 11) * 0.25) + wahl(i + 17)) % 1, y = fuss - a * ganz;
      if (y < oben) continue;
      c.globalAlpha = Math.min(1, 5 * a) * k;
      blatt(c, f.x + 14 + wahl(i + 23) * (f.b - 28), y, 0.8, Math.sin(zeit * 4 + i) * 0.22, BLATT[i % 4]);
    }
    // Polster an der Oberkante
    c.globalAlpha = k;
    const rand = c.createLinearGradient(f.x, 0, f.x + f.b, 0);
    rand.addColorStop(0, 'rgba(255,253,240,0)'); rand.addColorStop(0.12, 'rgba(255,253,240,.95)'); rand.addColorStop(0.88, 'rgba(255,253,240,.95)'); rand.addColorStop(1, 'rgba(255,253,240,0)');
    c.fillStyle = rand; c.fillRect(f.x, oben - 2, f.b, 5);
    const m = Math.max(3, Math.round(f.b / 34));
    for (let i = 0; i < m; i++) blatt(c, f.x + (i + 0.5) * f.b / m, oben + 2 + Math.sin(zeit * 6 + i * 1.7) * 3, 1.05, Math.sin(zeit * 5 + i) * 0.1, BLATT[i % 4]);
    c.restore();
  }
  // Goldfalter mit Leuchten
  function falterBild(c, x, y, zeit, sitzt) {
    const schlag = 0.35 + 0.65 * Math.abs(Math.sin(zeit * (sitzt ? 4 : 15)));
    y += Math.sin(zeit * 2.6) * 5;
    c.save(); c.globalCompositeOperation = 'lighter'; schein(c, x, y, 62, 0.55 + 0.15 * Math.sin(zeit * 4)); c.restore();
    c.save(); c.translate(x, y); c.rotate(0.15);
    for (const s of [-1, 1]) {
      c.save(); c.scale(s * schlag, 1);
      c.fillStyle = '#ffc93c'; c.beginPath(); c.moveTo(0, -3); c.bezierCurveTo(6, -24, 28, -26, 27, -10); c.bezierCurveTo(26, 0, 10, 3, 0, 2); c.fill();
      c.fillStyle = '#ff9f2e'; c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(12, 2, 22, 8, 16, 18); c.bezierCurveTo(10, 23, 2, 12, 0, 6); c.fill();
      c.fillStyle = '#fff3c0'; oval(c, 18, -13, 4, 4); oval(c, 11, 11, 2.6, 2.6);
      c.restore();
    }
    c.fillStyle = '#6a3f1c'; oval(c, 0, 1, 2.6, 10);
    c.strokeStyle = '#6a3f1c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(-3, -15, -8, -18); c.moveTo(0, -8); c.quadraticCurveTo(3, -15, 8, -18); c.stroke();
    c.restore();
  }
  function federBild(c, name, img, m, stoss, unten) {
    const tief = stoss * 9;
    if (name === 'segel') {                       // das Tuch ist genau die Sprungfläche
      const k = m.b / 171, x = m.x - 27 * k, y = m.y - 19 * k + tief;
      for (const a of [8, 212]) seil(c, x + a * k, y + 200 * k, unten, 9 * k, '#4a4038');
      c.drawImage(img, x, y, 220 * k, 207.4 * k);
    } else if (name === 'trampolin') {
      const e = B().MASSE[name], k = m.b / e.b;
      c.drawImage(img, m.x, m.y - e.tritt * k + tief, m.b, e.h * k);
    } else {
      const h = B().MASSE[name].h * m.b / B().MASSE[name].b, y = m.y + tief;
      for (const a of [0.095, 0.905]) seil(c, m.x + a * m.b, y + h - 3, unten, 4, '#232733');
      c.drawImage(img, m.x, y, m.b, h);
    }
  }

  const turmMitte = s => s.zielX + 45;
  function turmBild(c, s, img) {
    const m = B().MASSE[s.welt.turm];
    if (dunkel > 0) return F().male(c, img, dunkel, turmMitte(s) - m.b / 2, s.turmY + 2 - m.h, m.b, m.h);
    c.drawImage(img, turmMitte(s) - m.b / 2, s.turmY + 2 - m.h, m.b, m.h);
  }
  // Riesenrad hinter der Station: beim Ziel gehen die Lichter an, ein Lichtpunkt läuft um den Kranz
  function radBild(c, s, fest, zeit) {
    const namen = s.welt.rad, m = B().MASSE[namen[0]], aus = bi(namen[0]), an = bi(namen[1]);
    const x = turmMitte(s) - m.nabe[0], y = s.turmY + 2 - m.h;
    if (aus && fest < 1) c.drawImage(aus, x, y, m.b, m.h);
    if (!an || fest <= 0) return;
    c.globalAlpha = fest; c.drawImage(an, x, y, m.b, m.h); c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const w = zeit * 2.2 - i * 0.055;
      schein(c, x + m.nabe[0] + Math.cos(w) * m.kranz, y + m.nabe[1] + Math.sin(w) * m.kranz, 26 - i * 1.4, fest * (1 - i / 13));
    }
    c.restore();
  }

  // Dampfrohr mit Säule: beim Warnen nur ein paar Wölkchen, beim Stoßen hoch hinauf
  function wolke(c, x, y, r, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(240,240,255,' + a + ')'); g.addColorStop(1, 'rgba(220,220,245,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function dampfBild(c, d, t, zeit) {
    const img = bi('dampfrohr'), m = B().MASSE.dampfrohr, K = window.Katze, oben = d.y - m.h;
    if (img) c.drawImage(img, d.x - m.b / 2, d.y + 1 - m.h, m.b, m.h);
    else { c.fillStyle = '#b9973f'; c.fillRect(d.x - 8, oben, 16, m.h); }
    const phase = K.dampfPhase(d, t);
    if (phase === 'ruhe') return;
    const stark = phase === 'stoesst', n = stark ? 14 : 4, hoch = stark ? K.WERTE.DAMPF_HOCH - m.h : 34;
    for (let i = 0; i < n; i++) {
      const a = (zeit * (stark ? 2.6 : 1.1) + i / n) % 1;
      wolke(c, d.x + Math.sin(i * 2.4 + zeit * 7) * (3 + a * 12), oben - a * hoch, (stark ? 24 : 9) + a * (stark ? 14 : 7), (stark ? 0.75 : 0.5) * (1 - a * 0.6));
    }
    if (stark) wolke(c, d.x, oben + 14, 30, 0.7);                 // reicht bis auf Katzenhöhe
  }
  function taubenBild(c, f, i, seit, zeit) {
    const img = bi('taube'), m = B().MASSE.taube, K = window.Katze;
    if (!img) return;
    const z = img.height;
    for (let k = 0; k < f.n; k++) {
      const p = K.taube(f, k, seit);
      if (seit > 3) return;
      const nr = p.lage === 'fliegt' ? 3 + Math.floor(zeit * 11 + k) % 2 : p.lage === 'schreck' ? 2 : (zeit * 0.9 + k * 0.37 + i) % 1 < 0.35 ? 1 : 0;
      const x = p.x - m.zelle / 2, y = p.y - (p.lage === 'fliegt' ? m.mitte[1] + 18 : m.boden);
      c.drawImage(img, nr * z, 0, z, z, x, y, m.zelle, m.zelle);
    }
  }

  function laterneBild(c, l, name, an, hell) {
    const img = bi(name), m = B().MASSE[name];
    if (m.licht || name === 'lampion-aus') {                    // Lampion am Fluss: das Licht verblasst mit dem Tag
      F().male(c, img, dunkel, l.x - m.b / 2, l.y + 2 - m.h, m.b, m.h);
      if (an) { const x = l.x + 22, y = l.y - 116; c.save(); c.globalCompositeOperation = 'lighter'; schein(c, x, y, 260, 0.3 * hell); schein(c, x, y, 48, 0.55 * hell); c.restore(); }
      return;
    }
    c.drawImage(img, l.x - m.b / 2, l.y + 2 - m.h, m.b, m.h);
    if (an) { c.save(); c.globalCompositeOperation = 'lighter'; schein(c, l.x, l.y - 115, 260, 0.26); schein(c, l.x, l.y - 115, 48, 0.45); c.restore(); }
  }

  // Die Katze als Bilderfolge: 4 Laufbilder, 2 im Stand, Sprung, Fall. (x, y) = Mitte der Pfoten.
  const PFOTEN = [5.3, 2, 7.3, 0, 0, 0, 0, 0];       // so weit werden die Bilder gesenkt, damit die Pfoten auf der Linie stehen
  const SCHRITTLAENGE = 32;                          // Weg je Laufbild
  function katzeBild(c, img, x, y, richtung, haltung, lauf, zeit, bildNr) {
    const nr = bildNr !== undefined ? bildNr : haltung === 'laufen' ? Math.floor(lauf / SCHRITTLAENGE) % 4 : haltung === 'springen' ? 6 : haltung === 'fallen' ? 7 : zeit % 7 > 4.5 ? 5 : 4;
    const zw = img.width / 4, zh = img.height / 2;
    c.save(); c.translate(x, y); c.scale(richtung, haltung === 'stehen' ? 1 + 0.014 * Math.sin(zeit * 2.4) : 1);
    if (dunkel > 0) F().male(c, img, dunkel * 0.8, (nr % 4) * zw, Math.floor(nr / 4) * zh, zw, zh, -76, -92 + PFOTEN[nr], 130, 100);
    else c.drawImage(img, (nr % 4) * zw, Math.floor(nr / 4) * zh, zw, zh, -76, -92 + PFOTEN[nr], 130, 100);
    c.restore();
  }

  // Lichtstrahlen vom Leuchtturm
  function strahlen(c, x, y, zeit, staerke) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y);
    for (const seite of [1, -1]) {
      c.save(); c.scale(seite, 1); c.rotate(-0.05 + Math.sin(zeit * 1.3 + seite) * 0.22);
      const g = c.createLinearGradient(0, 0, 900, 0);
      g.addColorStop(0, 'rgba(255,240,180,' + 0.75 * staerke + ')'); g.addColorStop(1, 'rgba(255,230,150,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -7); c.lineTo(900, -120); c.lineTo(900, 120); c.lineTo(0, 7); c.closePath(); c.fill();
      c.restore();
    }
    schein(c, 0, 0, 90, 0.9 * staerke);
    c.restore();
  }

  // Schwimmende Katze: das Standbild, an der Wasseroberfläche abgeschnitten und wippend.
  // Beim Klettern hebt sie sich auf den Halt; kurz nach dem Platsch ist sie untergetaucht.
  function schwimmend(c, o, x) {
    const s = o.strecke, z = o.zustand, K = window.Katze, W = K.WERTE, wy = s.wasser;
    const eng = s.stroemung && z.wasserZeit > s.stroemung - W.STROEMUNG_WARNT && z.griff === null;
    const tauchen = Math.sin(Math.PI * Math.min(1, z.tauch / W.TAUCHEN)) * 40;
    let y = wy + W.TIEF + Math.sin(o.zeit * (eng ? 13 : 5)) * (eng ? 3.5 : 2.2) + tauchen, hoch = 0;
    if (z.griff !== null) {
      const f = z.griff < 0 ? s.daecher[-z.griff - 1] : K.ort(z, s, z.griff, z.zeit);
      hoch = Math.min(1, z.griffZeit / W.KLETTERN);
      y += (f.y - y) * hoch * hoch;
      x += (Math.max(f.x, Math.min(f.x + f.b, x)) - x) * hoch;
    }
    c.save(); c.beginPath(); c.rect(x - 90, y - 140, 180, Math.max(0, (hoch > 0.5 ? y + 8 : wy + 2) - (y - 140))); c.clip();
    if (bi('katze')) katzeBild(c, bi('katze'), x, y, z.richtung, 'stehen', 0, o.zeit, 5);
    else katze(c, x, y, z.richtung, 'stehen', 0, o.zeit);
    c.restore();
    c.strokeStyle = 'rgba(225,240,255,0.75)'; c.lineWidth = 2.5;            // Kräuseln um die Katze
    c.beginPath(); c.ellipse(x - z.richtung * 3, wy + 1, 34 + Math.sin(o.zeit * 9) * 3, 5, 0, 0.15, Math.PI - 0.15); c.stroke();
    if (eng) F().strudel(c, x, wy, o.zeit, Math.min(1, (z.wasserZeit - s.stroemung + W.STROEMUNG_WARNT) * 1.5));
  }

  function welt(c, o) {
    const s = o.strecke, z = o.zustand, w = s.welt, b = o.b, h = o.h, fest = o.fest || 0, K = window.Katze;
    px = o.px || 1;
    const fluss = s.wasser !== null, morgen = o.morgen || 0;
    dunkel = fluss ? Math.max(0, 1 - morgen * 1.15) : 0;
    const kx = rund(o.kx), ky = rund(o.ky);
    const hg = w && bi(w.hintergrund);
    if (hg) {
      hintergrundBild(c, hg, o, fluss && w.tag && bi(w.tag));
      if (fluss) F().sonne(c, b, h, s.wasser - ky, o.aufgang || 0);
    }
    else {
      himmel(c, b, h, kx);
      const grund = h * 0.66 + (s.startY - ky - h * 0.66) * 0.12;
      const am = Math.max(-80, Math.min(140, grund - h * 0.66));
      ferne(c, b, h, kx, 0, 0.12, 110, h * 0.66 - 40 + am * 0.3, '#1d2751', 'rgba(230,190,110,0.45)', fest);
      ferne(c, b, h, kx, 0, 0.3, 150, h * 0.66 + 40 + am * 0.5, '#182041', 'rgba(240,195,100,0.6)', fest);
    }
    if (fest > 0 && !fluss) { c.fillStyle = 'rgba(255,170,90,' + 0.16 * fest + ')'; c.fillRect(0, 0, b, h); }
    c.save(); c.translate(-kx, -ky);
    const links = kx - 340, rechts = kx + b + 340, unten = ky + h + 20;
    const nahe = [];
    s.laternen.forEach((l, i) => { if (i <= z.laterne && l.x > links - 400 && l.x < rechts + 400) nahe.push(l.x); });
    const hell = x => fest > 0 ? fest : nahe.some(lx => Math.abs(lx - x) < 320) ? 0.6 : 0;
    if (s.zielX + 340 > links && s.zielX - 260 < rechts) {
      if (w && w.rad) radBild(c, s, fest, o.zeit);
      const turm = w && bi(w.turm), lampe = turm ? B().MASSE[w.turm].lampe : 260;
      if (turm) turmBild(c, s, turm); else uhrturm(c, turmMitte(s), s.turmY);
      if (fest > 0 && !(w && w.rad) && !fluss) { c.save(); c.globalCompositeOperation = 'lighter'; schein(c, turmMitte(s), s.turmY - lampe, 420, 0.45 * fest); c.restore(); }
    }
    s.daecher.forEach((d, i) => {
      if (d.x + d.b <= links || d.x >= rechts) return;
      const wandName = w && w.waende[i % w.waende.length];
      if (w && bi(wandName) && bi(w.kante)) hausBild(c, o, d, i, wandName, kx - 2, kx + b + 2, unten);
      else haus(c, d, i, unten, links, rechts, hell);
    });
    if (fluss) {
      F().schilf(c, s, links, rechts, dunkel);
      F().pfuetzen(c, s, links, rechts, o.zeit, morgen);
      if (o.spuren) F().spuren(c, o.spuren, z.zeit);
    }
    s.stege.forEach((m, i) => {
      if (m.x + m.b + 150 < links || m.x - 150 > rechts) return;
      if (m.hub) return schaukel(c, m, K.lage(m, z.zeit), ky - 20);
      if (fluss) {
        if (m.art === 'markise') {                          // Sprungtuch auf dem Floß, unten am Deck abgeschnitten
          const img = bi('segel'), p = K.lage(m, z.zeit);
          if (!img) return markise(c, p, o.stoss);
          const k = p.b / 171;
          c.save(); c.beginPath(); c.rect(p.x - 60, p.y - 60, p.b + 120, s.wasser - p.y + 46); c.clip();
          F().male(c, img, dunkel, p.x - 27 * k, p.y - 19 * k + o.stoss * 9, 220 * k, 207.4 * k);
          c.restore();
        } else F().teil(c, m, K.ort(z, s, i, z.zeit), i, z.zeit, dunkel);
        return;
      }
      if (m.art === 'markise') { const img = w && bi(w.feder); if (img) federBild(c, w.feder, img, m, o.stoss, unten); else markise(c, m, o.stoss); }
      else if (m.art === 'korb') { const img = w && bi(w.korb); if (img) korbBild(c, w.korb, img, K.lage(m, z.zeit), ky - 20); else korb(c, K.lage(m, z.zeit), ky - 20); }
      else (w && bi(w.kante) ? (seit, wk) => ziegelBild(c, o, m, seit, wk) : (seit, wk) => ziegel(c, m, seit, wk))(z.bruch[i] === undefined ? -1 : z.zeit - z.bruch[i], K.WERTE.WACKELN);
    });
    s.laternen.forEach((l, i) => {
      if (l.x <= links || l.x >= rechts) return;
      const an = i <= z.laterne || fest > 0, name = w && w.laterne[an ? 1 : 0];
      if (name && bi(name)) laterneBild(c, l, name, an, 1 - morgen * 0.85); else laterne(c, l, an);
    });
    if (fluss) {
      F().muehlrad(c, s, o.rad || 0, dunkel);
      F().wasser(c, s, kx - 2, kx + b + 2, unten, o.zeit, morgen);
    }
    s.dampf.forEach(d => { if (d.x > links && d.x < rechts) dampfBild(c, d, z.zeit, o.zeit); });
    s.tauben.forEach((f, i) => { if (f.x > links - 200 && f.x < rechts + 200) taubenBild(c, f, i, z.aufgeflogen[i] === undefined ? -1 : z.zeit - z.aufgeflogen[i], o.zeit); });
    s.wind.forEach((f, i) => { if (f.x + f.b > links && f.x < rechts) aufwind(c, f, z.zeit, o.zeit, fluss ? s.wasser : unten, z.wind === i); });
    if (s.falter.length && !z.falterDa) { const p = K.falterOrt(z, s); if (p.x > links && p.x < rechts) falterBild(c, p.x, p.y, o.zeit, p.sitzt); }
    s.gluehwuerm.forEach((g, i) => { if (!z.gesammelt[i] && g.x > links && g.x < rechts) gluehwurm(c, g.x, g.y, o.zeit, i); });
    if (o.strahl > 0) strahlen(c, turmMitte(s), s.turmY - (w && B().MASSE[w.turm] ? B().MASSE[w.turm].lampe : 260), o.zeit, o.strahl);
    const k = o.auftritt;                       // das Spiel führt die Katze (in die Tür)
    const haltung = k ? k.haltung : !z.boden ? (z.vy < 0 ? 'springen' : 'fallen') : Math.abs(z.vx) > 30 ? 'laufen' : 'stehen';
    const x = k ? k.x : o.x, y = k ? k.y : o.y, lauf = k ? k.lauf : z.lauf, richtung = k ? 1 : z.richtung;
    c.globalAlpha = o.blass * (k ? k.alpha : 1);
    if (c.globalAlpha > 0.01) {
      c.save(); c.translate(x, y); if (k) c.scale(k.groesse, k.groesse); c.translate(-x, -y);
      if (!k && z.wasser) schwimmend(c, o, x);
      else {
        // nach dem Klettern schüttelt sie sich
        const ruettel = fluss && z.schuettel > 0 && z.boden ? Math.sin(o.zeit * 55) * 2.2 : 0;
        if (bi('katze')) katzeBild(c, bi('katze'), x + ruettel, y, richtung, haltung, lauf, o.zeit);
        else katze(c, x + ruettel, y, richtung, haltung, lauf, o.zeit);
      }
      c.restore();
    }
    c.globalAlpha = 1;
    if (fluss || (o.tropfen && o.tropfen.length)) F().spritzer(c, o.tropfen || [], o.ringe || []);
    c.restore();
    if (o.hell > 0) { c.fillStyle = 'rgba(255,229,166,' + o.hell + ')'; c.fillRect(0, 0, b, h); }
  }

  ziel.KatzeBild = { welt: welt, katze: katze, turmMitte: turmMitte };
})(window);
