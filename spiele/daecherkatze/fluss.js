// Zeichnung der Welt "Am Fluss": Wasser, Teile im Fluss, Pfützen, Spritzer, Mühle, Morgenlicht.
// Nur Zeichnen; die Regeln stehen in logik.js. Keine Weichzeichner, nur wenige bewegte Linien.
(function (ziel) {
  'use strict';
  const TAU = Math.PI * 2;
  const B = () => ziel.KatzeBilder;
  const wahl = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- Abdunkeln vor Sonnenaufgang ----------
  // Je Bild eine abgedunkelte Fassung, nur neu gerechnet, wenn sich das Licht um eine Stufe ändert.
  // So wird jedes Teil nur einmal je Bild gezeichnet.
  const STUFEN_LICHT = 20;
  const getoent = new Map();
  function fassung(img, dunkel) {
    const stufe = Math.round(Math.min(1, dunkel) * STUFEN_LICHT);
    if (!stufe) return img;
    let e = getoent.get(img);
    if (!e) {
      e = { bild: document.createElement('canvas'), stufe: 0 };
      e.bild.width = img.width; e.bild.height = img.height;
      getoent.set(img, e);
    }
    if (e.stufe !== stufe) {
      const c = e.bild.getContext('2d');
      c.globalCompositeOperation = 'copy'; c.drawImage(img, 0, 0);
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(16,26,72,' + 0.55 * stufe / STUFEN_LICHT + ')'; c.fillRect(0, 0, img.width, img.height);
      e.stufe = stufe;
    }
    return e.bild;
  }
  // wie drawImage, abgedunkelt mit der Stärke "dunkel"
  function male(c, img, dunkel, a, b, d, e, f, g, h, i) {
    const q = fassung(img, dunkel);
    if (i === undefined) c.drawImage(q, a, b, d, e); else c.drawImage(q, a, b, d, e, f, g, h, i);
  }

  // Der Himmel: Nacht und Morgen einmal in Bildschirmgröße gemischt, dann nur noch verschoben
  let himmelBild = null, himmelStand = '';
  function himmel(c, nachtBild, tagBild, morgen, x, y, W, H, px) {
    const stufe = Math.round(Math.min(1, morgen) * 50), bw = Math.round(W * px), bh = Math.round(H * px);
    const stand = stufe + ':' + bw + 'x' + bh;
    if (stand !== himmelStand) {
      if (!himmelBild) himmelBild = document.createElement('canvas');
      if (himmelBild.width !== bw || himmelBild.height !== bh) { himmelBild.width = bw; himmelBild.height = bh; }
      const h = himmelBild.getContext('2d', { alpha: false });
      if (stufe < 50) h.drawImage(nachtBild, 0, 0, bw, bh);
      if (stufe > 0) { h.globalAlpha = stufe / 50; h.drawImage(tagBild, 0, 0, bw, bh); h.globalAlpha = 1; }
      himmelStand = stand;
    }
    c.drawImage(himmelBild, Math.round(x * px) / px, Math.round(y * px) / px, bw / px, bh / px);
  }

  const mische = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';

  // ---------- Wasser ----------
  // nur in den Lücken zwischen den Ufern, halb durchsichtig: Bootsrümpfe und Steine schimmern unten durch
  // Ufer: So weit weicht die Erde in dieser Tiefe hinter die Graskante zurück. Oben hängt das Gras über, darunter ist der Rand
  // unregelmäßig. Nur fürs Auge, die Trittfläche bleibt gleich.
  function einzug(d, seite, tief) {
    const n = d.x * 0.013 + seite * 2.7, voll = Math.min(1, tief / 34);
    return Math.max(1, voll * (13 + 5 * Math.sin(tief / 31 + n) + 3.5 * Math.sin(tief / 13 + n * 3.1) + 2 * Math.sin(tief / 6.1 + n * 1.7)));
  }
  function uferLinie(c, d, seite, von, bis, erste) {
    const n = Math.max(1, Math.ceil(Math.abs(bis - von) / 5));
    for (let i = 0; i <= n; i++) {
      const y = von + (bis - von) * i / n, e = einzug(d, seite, Math.max(0, y - d.y - 12)), x = seite ? d.x + d.b - e : d.x + e;
      if (erste && !i) c.moveTo(x, y); else c.lineTo(x, y);
    }
  }
  function uferForm(c, d, oben, unten) {
    const u = Math.max(oben + 1, unten);
    c.beginPath(); uferLinie(c, d, 0, oben, u, true); uferLinie(c, d, 1, u, oben); c.closePath();
  }
  // Die Erde wird nach unten und zu den Rändern hin dunkler, dicht unter dem Gras liegt dessen Schatten
  function uferSchatten(c, d, x0, x1, oben, unten) {
    if (unten <= oben) return;
    let g = c.createLinearGradient(0, oben, 0, oben + 300);
    g.addColorStop(0, 'rgba(12,10,16,.55)'); g.addColorStop(0.14, 'rgba(12,10,16,.06)'); g.addColorStop(1, 'rgba(12,10,16,.5)');
    c.fillStyle = g; c.fillRect(x0, oben, x1 - x0, unten - oben);
    for (const seite of [0, 1]) {
      const a = seite ? d.x + d.b : d.x, e = seite ? a - 64 : a + 64;
      g = c.createLinearGradient(a, 0, e, 0); g.addColorStop(0.15, 'rgba(12,10,16,.6)'); g.addColorStop(1, 'rgba(12,10,16,0)');
      c.fillStyle = g; c.fillRect(Math.min(a, e), oben, 64, unten - oben);
    }
  }

  function wasser(c, s, links, rechts, unten, zeit, m) {
    const wy = s.wasser;
    const g = c.createLinearGradient(0, wy, 0, wy + 260);
    g.addColorStop(0, mische([44, 78, 128], [142, 178, 196], m)); g.addColorStop(1, mische([18, 32, 68], [52, 96, 130], m));
    let x = links, vor = null;
    const luecken = [];
    for (const d of s.daecher) {
      if (d.art !== 'ufer' || d.x + d.b <= links || d.x >= rechts) continue;
      if (d.x > x) luecken.push([x, d.x, vor, d]);
      x = Math.max(x, d.x + d.b); vor = d;
    }
    if (x < rechts) luecken.push([x, rechts, vor, null]);
    if (unten <= wy) return;
    for (const [a0, b0, von, bis] of luecken) {
      // das Wasser schmiegt sich an die unregelmäßigen Ufer
      const a = von ? a0 - einzug(von, 1, Math.max(0, wy - von.y - 12)) : a0, b = bis ? b0 + einzug(bis, 0, Math.max(0, wy - bis.y - 12)) : b0;
      c.globalAlpha = 0.86; c.fillStyle = g; c.beginPath();
      if (von) uferLinie(c, von, 1, wy, unten, true); else { c.moveTo(a, wy); c.lineTo(a, unten); }
      if (bis) uferLinie(c, bis, 0, unten, wy); else { c.lineTo(b, unten); c.lineTo(b, wy); }
      c.closePath(); c.fill(); c.globalAlpha = 1;
      // Oberfläche und drei Reihen kleiner Wellen
      c.strokeStyle = 'rgba(220,235,255,0.55)'; c.lineWidth = 2.5; c.beginPath();
      for (let u = a; ; u += 22) {
        const v = Math.min(u, b), y = wy + Math.sin(v / 38 + zeit * 2.2) * 2;
        if (u === a) c.moveTo(v, y); else c.lineTo(v, y);
        if (u >= b) break;
      }
      c.stroke();
      c.strokeStyle = 'rgba(200,225,255,0.22)'; c.lineWidth = 2; c.beginPath();
      for (let r = 0; r < 3; r++) {
        const y = wy + 24 + r * 34, schritt = 130 + r * 30, weg = zeit * (14 - r * 9);
        for (let u = Math.floor((a - weg) / schritt) * schritt + weg + r * 47; u < b - 34; u += schritt) {
          if (u < a) continue;
          c.moveTo(u, y); c.quadraticCurveTo(u + 17, y - 4, u + 34, y);
        }
      }
      c.stroke();
    }
  }

  // ---------- Teile im Fluss ----------
  const BILD = { stein: ['stein-a', 'stein-b'], rose: ['seerose'], stamm: ['baumstamm'], boot: ['ruderboot'], floss: ['floss'], hausboot: ['hausboot'], steg: ['steg'] };
  function teil(c, m, p, nr, zeit, dunkel) {
    const namen = BILD[m.art];
    if (!namen) return;
    const name = namen[nr % namen.length], img = B().bild(name), mass = B().MASSE[name];
    if (!img) { c.fillStyle = '#7a6a55'; c.fillRect(p.x, p.y, p.b, 16); return; }
    const k = m.art === 'hausboot' ? p.b / 430 : p.b / mass.b;
    const x = m.art === 'hausboot' ? p.x - 64 * k : p.x;
    male(c, img, dunkel, x, p.y - mass.tritt * k, mass.b * k, mass.h * k);
    if (m.art === 'stamm') {                       // helle Ringe wandern: so sieht man, wohin er rollt
      c.fillStyle = 'rgba(255,235,200,0.45)';
      for (let i = 0; i < 4; i++) {
        const u = ((i / 4 + zeit * m.roll / p.b) % 1 + 1) % 1;
        c.fillRect(p.x + 8 + u * (p.b - 18), p.y + 1, 4, 9);
      }
    }
  }
  function schilf(c, s, links, rechts, dunkel) {
    const img = B().bild('schilf'), m = B().MASSE.schilf;
    if (!img) return;
    for (const d of s.daecher) {
      if (d.art !== 'ufer' || d.x + d.b < links - 200 || d.x > rechts) continue;
      if (d.y !== 0 || d.x + d.b > s.zielX) continue;
      male(c, img, dunkel, d.x + d.b - m.b * 0.75, d.y + 8 - m.h, m.b, m.h);
    }
  }

  function pfuetzen(c, s, links, rechts, zeit, m) {
    for (const p of s.pfuetzen) {
      if (p.x + p.b < links || p.x > rechts) continue;
      const x = p.x + p.b / 2, y = p.y + 3;
      c.fillStyle = mische([92, 118, 176], [186, 206, 226], m); c.globalAlpha = 0.85;
      c.beginPath(); c.ellipse(x, y, p.b / 2, 6, 0, 0, TAU); c.fill();
      c.globalAlpha = 0.6; c.strokeStyle = '#e8f0ff'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x - p.b * 0.28 + Math.sin(zeit * 1.4) * 5, y - 1); c.lineTo(x - p.b * 0.05, y - 1); c.moveTo(x + p.b * 0.12, y + 2); c.lineTo(x + p.b * 0.26, y + 2); c.stroke();
      c.globalAlpha = 1;
    }
  }
  function spuren(c, liste, jetzt) {
    for (const t of liste) {
      const rest = 1 - (jetzt - t.t) / 4;
      if (rest <= 0) continue;
      c.globalAlpha = 0.55 * Math.min(1, rest * 2); c.fillStyle = '#1d2c55';
      c.beginPath(); c.ellipse(t.x, t.y + 1, 6, 2.6, 0, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  // Tropfen und Wellenringe (die Liste führt spiel.js)
  function spritzer(c, tropfen, ringe) {
    for (const t of tropfen) {
      c.fillStyle = t.gold ? '#ffd45a' : '#d5e8ff';
      c.globalAlpha = Math.max(0, Math.min(1, t.rest * 2.5));
      c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.fill();
    }
    c.strokeStyle = '#d5e8ff'; c.lineWidth = 2;
    for (const r of ringe) {
      c.globalAlpha = Math.max(0, 0.7 * (1 - r.t));
      c.beginPath(); c.ellipse(r.x, r.y, 14 + r.t * 60, 3 + r.t * 9, 0, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function strudel(c, x, y, zeit, staerke) {
    c.strokeStyle = '#e4f0ff'; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const w = zeit * 7 + i * TAU / 3;
      c.globalAlpha = 0.8 * staerke;
      c.beginPath(); c.ellipse(x, y + 3, 34 + i * 13, 8 + i * 3, 0, w, w + 2.3); c.stroke();
    }
    c.globalAlpha = 1;
  }

  // ---------- Mühlrad ----------
  const radLage = s => ({ x: s.daecher[s.daecher.length - 1].x + 40, y: s.turmY - 62 });
  function muehlrad(c, s, winkel, dunkel) {
    const img = B().bild('muehlrad'), m = B().MASSE.muehlrad, p = radLage(s);
    if (!img) return;
    c.save(); c.translate(p.x, p.y); c.rotate(winkel);
    male(c, img, dunkel, -m.b / 2, -m.h / 2, m.b, m.h);
    c.restore();
  }

  // ---------- Himmel: Morgen und Sonnenaufgang (in Bildschirm-Einheiten) ----------
  function sonne(c, b, h, horizont, auf) {
    if (auf <= 0) return;
    const x = b * 0.14, y = horizont + 50 - auf * Math.max(150, horizont * 0.62);
    const g = c.createRadialGradient(x, y, 0, x, y, 240);
    g.addColorStop(0, 'rgba(255,236,160,' + 0.85 * auf + ')'); g.addColorStop(0.3, 'rgba(255,190,90,' + 0.35 * auf + ')'); g.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = g; c.fillRect(x - 240, y - 240, 480, 480);
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(x, y, 40, 0, TAU); c.fill();
    const gold = c.createLinearGradient(0, 0, 0, h);
    gold.addColorStop(0, 'rgba(255,200,90,' + 0.1 * auf + ')'); gold.addColorStop(0.65, 'rgba(255,170,70,' + 0.3 * auf + ')'); gold.addColorStop(1, 'rgba(255,170,70,0)');
    c.fillStyle = gold; c.fillRect(0, 0, b, h);
  }

  ziel.KatzeFluss = { male: male, himmel: himmel, wasser: wasser, teil: teil, schilf: schilf, pfuetzen: pfuetzen, spuren: spuren, spritzer: spritzer, strudel: strudel, muehlrad: muehlrad, radLage: radLage, sonne: sonne, uferForm: uferForm, uferSchatten: uferSchatten, wahl: wahl };
})(window);
