// Zeichnet die Randobjekte (Baeume, Buesche) einmal in kleine Bilder, aus glatten Formen.
// Welche Objekte es gibt und wie sie aussehen (Farben, Groesse), steht in den Streckendaten.
// Neue Arten (zum Beispiel Eiszapfen oder Palmen fuer andere Strecken) kommen hier hinzu.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Objekte = {

  BILD_BREITE: 256,

  // Aus der Beschreibung (Streckendaten) fertige Bilder machen.
  erzeuge: function (beschreibungen) {
    var ergebnis = {};
    var name, b, bild, ctx, zeichner;
    for (name in beschreibungen) {
      if (!beschreibungen.hasOwnProperty(name)) continue;
      b = beschreibungen[name];
      // Mehrere Bilder zur Auswahl (Hindernisse): jedes geladene wird eine Variante; fehlen alle, bleibt die gezeichnete Form
      var varianten = Rennen.Objekte.varianten(b);
      if (varianten.length) {
        ergebnis[name] = { bild: varianten[0].bild, breite: b.breite, hoehe: varianten[0].hoehe, verhaeltnis: varianten[0].verhaeltnis, varianten: varianten };
        continue;
      }
      // Objekt aus einer Bilddatei (nur wenn geladen, sonst die gezeichnete Form "art")
      var foto = Rennen.Bilder && Rennen.Bilder.holen(b.bild);
      if (foto && b.blatt) {          // Bildfolge (bewegung.js): alle Bilder liegen in einem Raster
        var zeilen = Math.ceil(b.blatt.bilder / b.blatt.spalten);
        bild = document.createElement('canvas');
        bild.width = foto.naturalWidth; bild.height = foto.naturalHeight;
        bild.getContext('2d').drawImage(foto, 0, 0);
        var form = (foto.naturalHeight / zeilen) / (foto.naturalWidth / b.blatt.spalten);
        ergebnis[name] = { bild: bild, breite: b.breite, hoehe: b.breite * form, verhaeltnis: form, schatten: b.schatten, schattenFarbe: b.schattenFarbe,
                           blatt: { spalten: b.blatt.spalten, zeilen: zeilen, bilder: b.blatt.bilder, tempo: b.blatt.tempo } };
        continue;
      }
      if (foto) {
        var hoehe = b.breite * foto.naturalHeight / foto.naturalWidth, gesamt = hoehe + (b.schweben || 0);
        bild = document.createElement('canvas');
        bild.width = Math.min(Math.max(Rennen.Objekte.BILD_BREITE, Math.round(b.breite * 400)), foto.naturalWidth);
        bild.height = Math.round(bild.width * gesamt / b.breite);
        bild.getContext('2d').drawImage(foto, 0, 0, bild.width, Math.round(bild.width * hoehe / b.breite));
        ergebnis[name] = { bild: bild, breite: b.breite, hoehe: gesamt, verhaeltnis: gesamt / b.breite, schatten: b.schatten, rauch: b.rauch, fluegel: b.fluegel };
        continue;
      }
      zeichner = Rennen.Objekte.arten[b.art];
      bild = document.createElement('canvas');
      bild.width = Rennen.Objekte.BILD_BREITE;
      bild.height = Math.round(Rennen.Objekte.BILD_BREITE * b.hoehe / b.breite);
      ctx = bild.getContext('2d');
      zeichner(ctx, bild.width, bild.height, b);
      ergebnis[name] = { bild: bild, breite: b.breite, hoehe: b.hoehe, verhaeltnis: b.hoehe / b.breite };
    }
    return ergebnis;
  },

  // Zusammengesetzte Hindernisse ("aufbau"): je Variante mehrere Bilder [Pfad, Mitte, Breite] (Anteile der
  // Hindernisbreite), unten buendig, das erste hinten. Der Leuchtrand ("schein") wird nur hier einmal gezeichnet,
  // nie im laufenden Rennen.
  aufgebaut: function (b) {
    var liste = [], W = Math.round(b.breite * 600), rand = Math.round(W * 0.05);
    (b.aufbau || []).forEach(function (teile) {
      var fotos = teile.map(function (t) { return Rennen.Bilder && Rennen.Bilder.holen(t[0]); });
      if (fotos.some(function (f) { return !f; })) return;
      var hoch = 0, innen = W - 2 * rand;
      var masse = teile.map(function (t, i) {
        var w = t[2] * innen, h = w * fotos[i].naturalHeight / fotos[i].naturalWidth;
        hoch = Math.max(hoch, h);
        return { x: rand + t[1] * innen - w / 2, w: w, h: h };
      });
      var roh = document.createElement('canvas'), bild = document.createElement('canvas');
      roh.width = bild.width = W;
      roh.height = bild.height = Math.ceil(hoch) + rand + 2;
      var r = roh.getContext('2d'), c = bild.getContext('2d'), i;
      masse.forEach(function (m, i) { r.drawImage(fotos[i], m.x, roh.height - 2 - m.h, m.w, m.h); });
      c.shadowColor = b.schein;
      c.shadowBlur = rand * 0.8;
      for (i = 0; i < 3; i++) c.drawImage(roh, 0, 0);
      var hoehe = b.breite * bild.height / W;
      liste.push({ bild: bild, hoehe: hoehe, verhaeltnis: hoehe / b.breite });
    });
    return liste;
  },

  varianten: function (b) {
    // "aufbruch": [Pfad, Mass]: Felsen, die aus der Fahrbahn brechen. Das Bild ist um "Mass" breiter als das Hindernis, weil die
    // gekippten Strassenplatten ringsum nur Aussehen sind; die Felsen selbst sind so breit wie die Trefferflaeche.
    var auf = (b.aufbruch || []).map(function (t) {
      var foto = Rennen.Bilder && Rennen.Bilder.holen(t[0]);
      return foto && { bild: foto, mal: t[1], hoehe: b.breite * t[1] * foto.naturalHeight / foto.naturalWidth, verhaeltnis: foto.naturalHeight / foto.naturalWidth };
    }).filter(Boolean);
    if (auf.length) return auf;
    var liste = Rennen.Objekte.aufgebaut(b);
    if (liste.length) return liste;
    (b.bilder || []).forEach(function (pfad) {
      var foto = Rennen.Bilder && Rennen.Bilder.holen(pfad);
      if (!foto) return;
      if (b.liegt) { liste.push({ bild: foto, hoehe: b.hoehe, verhaeltnis: b.hoehe / b.breite, liegt: b.liegt }); return; }      // flach auf der Strasse (schlagloch.js)
      // nicht hoeher als "hoechstens", damit ein hohes Bild (Bogen) nicht zu viel verdeckt
      var hoehe = Math.min(b.breite * foto.naturalHeight / foto.naturalWidth, b.hoechstens || 9);
      var bild = document.createElement('canvas');
      bild.width = Math.min(Math.round(b.breite * 1200), foto.naturalWidth);
      bild.height = Math.round(bild.width * hoehe / b.breite);
      bild.getContext('2d').drawImage(foto, 0, 0, bild.width, bild.height);
      // "rollt": Bilder, die hereinrollen (bewegung.js), mit ihrer Groesse im Verhaeltnis zur Breite des Hindernisses
      liste.push({ bild: bild, hoehe: hoehe, verhaeltnis: hoehe / b.breite, rollt: b.rollt && b.rollt[pfad] || 0 });
    });
    return liste;
  },

  schatten: function (ctx, w, h, breite) {
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 7, w * breite, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  kreis: function (ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },

  arten: {

    laubbaum: function (ctx, w, h, b) {
      var K = Rennen.Objekte;
      K.schatten(ctx, w, h, 0.33);
      // Stamm
      ctx.fillStyle = b.stamm;
      ctx.beginPath();
      ctx.moveTo(w * 0.43, h - 8);
      ctx.lineTo(w * 0.46, h * 0.50);
      ctx.lineTo(w * 0.54, h * 0.50);
      ctx.lineTo(w * 0.57, h - 8);
      ctx.closePath();
      ctx.fill();
      // Krone: dunkle Grundform, helle Kuppen oben links
      var kreise = [
        [0.50, 0.33, 0.40], [0.27, 0.43, 0.26], [0.73, 0.43, 0.26],
        [0.50, 0.17, 0.27], [0.35, 0.25, 0.24], [0.65, 0.26, 0.24]
      ];
      var i, k;
      ctx.fillStyle = b.krone;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * k[0], h * k[1] * 1.02, w * k[2]);
      }
      ctx.fillStyle = b.kroneHell;
      ctx.globalAlpha = 0.65;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * (k[0] - 0.05), h * (k[1] - 0.035), w * k[2] * 0.72);
      }
      ctx.globalAlpha = 1;
    },

    tanne: function (ctx, w, h, b) {
      var K = Rennen.Objekte;
      K.schatten(ctx, w, h, 0.30);
      ctx.fillStyle = b.stamm;
      ctx.fillRect(w * 0.45, h * 0.80, w * 0.10, h * 0.20 - 8);
      var stufen = [[0.02, 0.38, 0.30], [0.22, 0.56, 0.40], [0.42, 0.80, 0.50]];
      var i, s, oben, unten, halb;
      ctx.lineJoin = 'round';
      for (i = 0; i < stufen.length; i++) {
        s = stufen[i];
        oben = h * s[0];
        unten = h * s[1];
        halb = w * s[2] * 0.98;
        // dunkle Seite (ganze Form)
        ctx.fillStyle = b.nadeln;
        ctx.strokeStyle = b.nadeln;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(w / 2, oben + 5);
        ctx.lineTo(w / 2 + halb - 5, unten - 5);
        ctx.lineTo(w / 2 - halb + 5, unten - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // helle Seite (linke Haelfte)
        ctx.fillStyle = b.nadelnHell;
        ctx.beginPath();
        ctx.moveTo(w / 2, oben + 5);
        ctx.lineTo(w / 2, unten - 5);
        ctx.lineTo(w / 2 - halb + 5, unten - 5);
        ctx.closePath();
        ctx.fill();
      }
    },

    busch: function (ctx, w, h, b) {
      var K = Rennen.Objekte;
      K.schatten(ctx, w, h, 0.42);
      var kreise = [[0.30, 0.62, 0.30], [0.70, 0.62, 0.30], [0.50, 0.46, 0.36]];
      var i, k;
      ctx.fillStyle = b.farbe;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * k[0], h * k[1], w * k[2] * 0.8);
      }
      ctx.fillStyle = b.hell;
      ctx.globalAlpha = 0.6;
      for (i = 0; i < kreise.length; i++) {
        k = kreise[i];
        K.kreis(ctx, w * (k[0] - 0.04), h * (k[1] - 0.06), w * k[2] * 0.5);
      }
      ctx.globalAlpha = 1;
    }
  }
};

// ---------------------------------------------------------------------------
// Hindernisse und Sterne (selbst gezeichnete glatte Formen)
// ---------------------------------------------------------------------------

// Glatte, geschlossene Form durch die Punkte (Mittelpunkte der Kanten mit Kurven).
Rennen.Objekte.blob = function (ctx, pts) {
  var n = pts.length, i, a, b, mx, my;
  ctx.beginPath();
  mx = (pts[n - 1][0] + pts[0][0]) / 2;
  my = (pts[n - 1][1] + pts[0][1]) / 2;
  ctx.moveTo(mx, my);
  for (i = 0; i < n; i++) {
    a = pts[i];
    b = pts[(i + 1) % n];
    ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  ctx.closePath();
};

Rennen.Objekte.arten.fels = function (ctx, w, h, b) {
  var K = Rennen.Objekte, p, g;
  K.schatten(ctx, w, h, 0.46);
  p = [[0.06, 0.93], [0.03, 0.62], [0.20, 0.26], [0.46, 0.05], [0.76, 0.14], [0.96, 0.52], [0.95, 0.93]];
  var s = p.map(function (q) { return [q[0] * w, q[1] * (h - 6)]; });
  K.blob(ctx, s);
  g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.45, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = b.dunkel;
  ctx.stroke();
  // Glanz und kleine Kerben
  ctx.save();
  K.blob(ctx, s);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(w * 0.36, h * 0.28, w * 0.20, h * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,60,0.35)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.55, h * 0.45); ctx.lineTo(w * 0.62, h * 0.62); ctx.lineTo(w * 0.57, h * 0.78);
  ctx.moveTo(w * 0.25, h * 0.62); ctx.lineTo(w * 0.33, h * 0.74);
  ctx.stroke();
  ctx.restore();
};

Rennen.Objekte.arten.stamm = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, y0 = h * 0.12, y1 = h * 0.88, i;
  K.schatten(ctx, w, h, 0.46);
  // Rinde
  g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.5, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.07, y0 + 8);
  ctx.quadraticCurveTo(w * 0.07, y0, w * 0.15, y0);
  ctx.lineTo(w * 0.85, y0);
  ctx.quadraticCurveTo(w * 0.93, y0, w * 0.93, y0 + 8);
  ctx.lineTo(w * 0.93, y1 - 8);
  ctx.quadraticCurveTo(w * 0.93, y1, w * 0.85, y1);
  ctx.lineTo(w * 0.15, y1);
  ctx.quadraticCurveTo(w * 0.07, y1, w * 0.07, y1 - 8);
  ctx.closePath();
  ctx.fill();
  // Rindenstriche
  ctx.strokeStyle = b.dunkel;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w * (0.22 + i * 0.14), y0 + (y1 - y0) * 0.25);
    ctx.lineTo(w * (0.27 + i * 0.14), y0 + (y1 - y0) * 0.75);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Schnittflaechen an beiden Enden
  ctx.fillStyle = b.schnitt;
  ctx.strokeStyle = b.dunkel;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(w * 0.075, h * 0.5, w * 0.05, (y1 - y0) / 2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w * 0.925, h * 0.5, w * 0.05, (y1 - y0) / 2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w * 0.075, h * 0.5, w * 0.02, (y1 - y0) * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
};

Rennen.Objekte.arten.pfuetze = function (ctx, w, h, b) {
  var g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(1, b.farbe);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.52, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.52, w * 0.40, h * 0.34, 0, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(w * 0.55, h * 0.55, w * 0.22, h * 0.18, 0, Math.PI * 0.1, Math.PI * 0.8);
  ctx.stroke();
};

Rennen.Objekte.arten.stern = function (ctx, w, h, b) {
  var cx = w / 2, cy = h * 0.52, ra = w * 0.44, ri = w * 0.2, i, a, r, g;
  ctx.beginPath();
  for (i = 0; i < 10; i++) {
    a = -Math.PI / 2 + i * Math.PI / 5;
    r = (i % 2 === 0) ? ra : ri;
    if (i === 0) ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    else ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath();
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.5, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = w * 0.09;
  ctx.strokeStyle = b.dunkel;
  ctx.stroke();
  ctx.lineWidth = w * 0.05;
  ctx.strokeStyle = b.farbe;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(cx - w * 0.08, cy - h * 0.12, w * 0.05, 0, Math.PI * 2);
  ctx.fill();
};

// ---------------------------------------------------------------------------
// Das Auto von hinten, in Farben. Zeichenflaeche: Mitte unten bei (0, 0), Karosserie 100 Einheiten breit.
// pal: { oben, unten, dach }. vs: Verschiebung des Fahrerhauses beim Lenken (-4 bis 4).
// ---------------------------------------------------------------------------
Rennen.Objekte.rundRechteck = function (ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// Die drei Formen. Alle haben dieselbe Breite der Karosserie (100 Einheiten) und passen in dasselbe Bild
// (von -64 bis 64 seitlich, von -100 bis 5 hoch). Die Trefferflaeche im Spiel ist fuer alle gleich.
Rennen.Objekte.auto = function (ctx, pal, bremst, vs, form) {
  var O = Rennen.Objekte;
  if (form === 'gelaende') O.autoGelaende(ctx, pal, bremst, vs);
  else if (form === 'klein') O.autoKlein(ctx, pal, bremst, vs);
  else O.autoFlitzer(ctx, pal, bremst, vs);
};

// Rotes Licht, beim Bremsen heller mit Schein
Rennen.Objekte.lichter = function (ctx, bremst, x, y, w, h, r, rund) {
  var rr = Rennen.Objekte.rundRechteck;
  if (bremst) {
    ctx.fillStyle = 'rgba(255,70,60,0.35)';
    if (rund) { ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * 0.85, 0, Math.PI * 2); ctx.fill(); }
    else { rr(ctx, x - 5, y - 5, w + 10, h + 10, r + 4); ctx.fill(); }
    ctx.fillStyle = '#ff6a5e';
  } else ctx.fillStyle = '#a3131b';
  if (rund) { ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); ctx.fill(); }
  else { rr(ctx, x, y, w, h, r); ctx.fill(); }
};

Rennen.Objekte.glas = function (ctx) {
  var gs = ctx.createLinearGradient(0, -90, 0, -40);
  gs.addColorStop(0, '#b9dcef');
  gs.addColorStop(1, '#6fa6c9');
  return gs;
};

// Flitzer: flach und breit, schmale Kabine, grosser Heckfluegel mit Seitenplatten, weisser Streifen
Rennen.Objekte.autoFlitzer = function (ctx, pal, bremst, vs) {
  var rr = Rennen.Objekte.rundRechteck, g;
  ctx.fillStyle = '#1b1b20';                      // breite, flache Reifen
  rr(ctx, -63, -29, 20, 29, 6); ctx.fill();
  rr(ctx, 43, -29, 20, 29, 6); ctx.fill();
  g = ctx.createLinearGradient(0, -42, 0, -6);    // Karosserie
  g.addColorStop(0, pal.oben); g.addColorStop(1, pal.unten);
  ctx.fillStyle = g;
  rr(ctx, -50, -42, 100, 36, 13); ctx.fill();
  ctx.fillStyle = pal.dach;                       // flache Kabine
  ctx.lineJoin = 'round'; ctx.strokeStyle = pal.dach; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-31 + vs * 0.4, -40); ctx.lineTo(31 + vs * 0.4, -40);
  ctx.lineTo(19 + vs, -62); ctx.lineTo(-19 + vs, -62); ctx.closePath();
  ctx.stroke(); ctx.fill();
  ctx.fillStyle = Rennen.Objekte.glas(ctx);
  ctx.beginPath();
  ctx.moveTo(-24 + vs * 0.4, -43); ctx.lineTo(24 + vs * 0.4, -43);
  ctx.lineTo(15 + vs, -58); ctx.lineTo(-15 + vs, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';        // Rennstreifen
  ctx.fillRect(-5, -42, 10, 12);
  ctx.fillStyle = '#2a2a31';                      // Heckfluegel mit Stuetzen
  ctx.fillRect(-14 + vs * 0.8, -69, 6, 11); ctx.fillRect(8 + vs * 0.8, -69, 6, 11);
  rr(ctx, -58 + vs, -77, 116, 8, 4); ctx.fill();
  ctx.fillStyle = pal.unten;                      // Seitenplatten
  rr(ctx, -61 + vs, -84, 7, 24, 3); ctx.fill();
  rr(ctx, 54 + vs, -84, 7, 24, 3); ctx.fill();
  Rennen.Objekte.lichter(ctx, bremst, -45, -36, 90, 6, 3, false);   // Lichtleiste
  ctx.fillStyle = '#2a2a31';                      // Diffusor und Auspuffrohre
  rr(ctx, -52, -15, 104, 9, 4); ctx.fill();
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath(); ctx.arc(-17, -10, 5, 0, Math.PI * 2); ctx.arc(17, -10, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2a31';
  ctx.beginPath(); ctx.arc(-17, -10, 2.6, 0, Math.PI * 2); ctx.arc(17, -10, 2.6, 0, Math.PI * 2); ctx.fill();
};

// Geländewagen: hoch und kantig, grosse Raeder, Reserverad hinten, Dachtraeger
Rennen.Objekte.autoGelaende = function (ctx, pal, bremst, vs) {
  var rr = Rennen.Objekte.rundRechteck, g;
  ctx.fillStyle = '#1f1f24';                      // grosse Raeder
  rr(ctx, -60, -46, 20, 46, 8); ctx.fill();
  rr(ctx, 40, -46, 20, 46, 8); ctx.fill();
  ctx.fillStyle = '#4a4a52';
  rr(ctx, -56, -40, 12, 6, 2); ctx.fill(); rr(ctx, 44, -40, 12, 6, 2); ctx.fill();
  g = ctx.createLinearGradient(0, -62, 0, -16);   // hohe Karosserie
  g.addColorStop(0, pal.oben); g.addColorStop(1, pal.unten);
  ctx.fillStyle = g;
  rr(ctx, -50, -62, 100, 46, 6); ctx.fill();
  ctx.fillStyle = pal.dach;                       // kantiges Fahrerhaus
  rr(ctx, -42 + vs * 0.5, -82, 84, 30, 6); ctx.fill();
  ctx.fillStyle = Rennen.Objekte.glas(ctx);
  rr(ctx, -35 + vs * 0.6, -77, 70, 20, 4); ctx.fill();
  ctx.fillStyle = '#2a2a31';                      // Dachtraeger
  ctx.fillRect(-40 + vs, -87, 80, 4); ctx.fillRect(-30 + vs, -87, 4, 7); ctx.fillRect(26 + vs, -87, 4, 7);
  Rennen.Objekte.lichter(ctx, bremst, -47, -58, 10, 26, 3, false);   // hohe Ruecklichter
  Rennen.Objekte.lichter(ctx, bremst, 37, -58, 10, 26, 3, false);
  ctx.fillStyle = '#26262c';                      // Reserverad
  ctx.beginPath(); ctx.arc(0, -40, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6a6a74';
  ctx.beginPath(); ctx.arc(0, -40, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2a31';                      // Stossstange
  rr(ctx, -53, -20, 106, 9, 3); ctx.fill();
};

// Kleinwagen: kurz und rund, hohe runde Kabine, runde Ruecklichter
Rennen.Objekte.autoKlein = function (ctx, pal, bremst, vs) {
  var rr = Rennen.Objekte.rundRechteck, g;
  ctx.fillStyle = '#1f1f24';                      // kleine Raeder
  rr(ctx, -56, -26, 13, 26, 6); ctx.fill();
  rr(ctx, 43, -26, 13, 26, 6); ctx.fill();
  g = ctx.createLinearGradient(0, -46, 0, -8);    // runde Karosserie
  g.addColorStop(0, pal.oben); g.addColorStop(1, pal.unten);
  ctx.fillStyle = g;
  rr(ctx, -50, -46, 100, 38, 18); ctx.fill();
  ctx.fillStyle = pal.dach;                       // hohe runde Kabine
  rr(ctx, -35 + vs * 0.5, -86, 70, 52, 25); ctx.fill();
  ctx.fillStyle = Rennen.Objekte.glas(ctx);
  rr(ctx, -27 + vs * 0.6, -79, 54, 34, 16); ctx.fill();
  Rennen.Objekte.lichter(ctx, bremst, -43, -38, 16, 16, 8, true);   // runde Lichter
  Rennen.Objekte.lichter(ctx, bremst, 27, -38, 16, 16, 8, true);
  ctx.fillStyle = '#f6f6f6';                      // Nummernschild
  rr(ctx, -12, -28, 24, 10, 3); ctx.fill();
  ctx.fillStyle = '#2a2a31';
  rr(ctx, -44, -15, 88, 8, 4); ctx.fill();
};

// Fertiges Bild eines Gegnerautos (einmal gezeichnet, dann nur noch skaliert). 2 Pixel je Einheit.
// Das Bild ist 128 Einheiten breit und 105 hoch, der Fuss des Autos liegt 5 Einheiten ueber dem unteren Rand.
Rennen.Objekte.autoBild = function (pal, bremst, form) {
  var c = document.createElement('canvas');
  c.width = 256; c.height = 210;
  var ctx = c.getContext('2d');
  ctx.translate(128, 200);
  ctx.scale(2, 2);
  Rennen.Objekte.auto(ctx, pal, bremst, 0, form);
  return c;
};

// ---------------------------------------------------------------------------
// Weitere Arten fuer die Landschaften Winterberge und Wueste (alles selbst gezeichnete glatte Formen)
// ---------------------------------------------------------------------------

// Tanne mit Schnee: dieselbe Form wie die Tanne, auf jeder Stufe eine weisse Haube
Rennen.Objekte.arten.schneetanne = function (ctx, w, h, b) {
  var K = Rennen.Objekte;
  K.arten.tanne(ctx, w, h, b);
  var stufen = [[0.02, 0.38, 0.30], [0.22, 0.56, 0.40], [0.42, 0.80, 0.50]];
  var i, s, oben, unten, halb, mitte, bh;
  ctx.fillStyle = b.schnee;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = b.schnee;
  ctx.lineWidth = 8;
  for (i = 0; i < stufen.length; i++) {
    s = stufen[i];
    oben = h * s[0] + 5;
    unten = h * s[1] - 5;
    halb = w * s[2] * 0.98 - 5;
    bh = (unten - oben) * 0.56;                    // so weit hinunter liegt der Schnee
    mitte = halb * 0.56;
    ctx.beginPath();
    ctx.moveTo(w / 2, oben + 2);
    ctx.lineTo(w / 2 + mitte, oben + bh);
    ctx.quadraticCurveTo(w / 2 + mitte * 0.5, oben + bh * 0.82, w / 2 + mitte * 0.2, oben + bh * 1.02);
    ctx.quadraticCurveTo(w / 2, oben + bh * 0.82, w / 2 - mitte * 0.35, oben + bh * 1.0);
    ctx.quadraticCurveTo(w / 2 - mitte * 0.7, oben + bh * 0.84, w / 2 - mitte, oben + bh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
};

// Eisblock (hartes Hindernis, gleiche Groesse und Trefferflaeche wie der Fels)
Rennen.Objekte.arten.eisblock = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, s, hh = h - 6;
  K.schatten(ctx, w, h, 0.46);
  var p = [[0.08, 0.94], [0.03, 0.50], [0.24, 0.13], [0.60, 0.04], [0.90, 0.30], [0.97, 0.94]];
  s = p.map(function (q) { return [q[0] * w, q[1] * hh]; });
  ctx.beginPath();
  ctx.moveTo(s[0][0], s[0][1]);
  var i;
  for (i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  ctx.closePath();
  g = ctx.createLinearGradient(0, 0, w * 0.5, hh);
  g.addColorStop(0, b.hell);
  g.addColorStop(0.5, b.farbe);
  g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = b.rand;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';          // helle Kristallflaeche oben links
  ctx.beginPath();
  ctx.moveTo(w * 0.03, hh * 0.50); ctx.lineTo(w * 0.24, hh * 0.13); ctx.lineTo(w * 0.60, hh * 0.04); ctx.lineTo(w * 0.47, hh * 0.40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(30,100,160,0.28)';          // dunkle Flaeche rechts
  ctx.beginPath();
  ctx.moveTo(w * 0.60, hh * 0.04); ctx.lineTo(w * 0.90, hh * 0.30); ctx.lineTo(w * 0.97, hh * 0.94); ctx.lineTo(w * 0.62, hh * 0.94); ctx.lineTo(w * 0.47, hh * 0.40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';        // Glanz
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.20, hh * 0.62); ctx.lineTo(w * 0.27, hh * 0.80);
  ctx.moveTo(w * 0.33, hh * 0.58); ctx.lineTo(w * 0.36, hh * 0.66);
  ctx.stroke();
  ctx.restore();
};

// Eisflaeche (rutschen): hellblau, glatt, mit Spiegelglanz und feinen Spruengen
Rennen.Objekte.arten.eis = function (ctx, w, h, b) {
  var g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(1, b.farbe);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.52, w * 0.48, h * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = b.rand;
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';       // Spiegelglanz
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.52, w * 0.40, h * 0.34, 0, Math.PI * 1.05, Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,130,190,0.55)';        // Spruenge
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.30, h * 0.60); ctx.lineTo(w * 0.42, h * 0.48); ctx.lineTo(w * 0.52, h * 0.58); ctx.lineTo(w * 0.66, h * 0.44);
  ctx.moveTo(w * 0.52, h * 0.58); ctx.lineTo(w * 0.58, h * 0.72);
  ctx.stroke();
};

// Kaktus mit zwei Armen (b.arme false: nur der Stamm)
Rennen.Objekte.arten.kaktus = function (ctx, w, h, b) {
  var K = Rennen.Objekte, pass, i;
  K.schatten(ctx, w, h, 0.34);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function formen(breiteZuschlag) {
    ctx.lineWidth = w * 0.30 + breiteZuschlag;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h - 12); ctx.lineTo(w * 0.5, h * 0.10 + w * 0.15); ctx.stroke();
    if (b.arme === false) return;
    ctx.lineWidth = w * 0.17 + breiteZuschlag;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.64); ctx.lineTo(w * 0.20, h * 0.64); ctx.lineTo(w * 0.20, h * 0.38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.52); ctx.lineTo(w * 0.80, h * 0.52); ctx.lineTo(w * 0.80, h * 0.30); ctx.stroke();
  }
  ctx.strokeStyle = b.dunkel; formen(9);             // Umriss
  ctx.strokeStyle = b.farbe; formen(0);              // Koerper
  ctx.strokeStyle = b.hell; ctx.globalAlpha = 0.7;   // helle Seite links
  ctx.lineWidth = w * 0.06;
  ctx.beginPath(); ctx.moveTo(w * 0.43, h - 30); ctx.lineTo(w * 0.43, h * 0.17 + w * 0.15); ctx.stroke();
  if (b.arme !== false) {
    ctx.beginPath(); ctx.moveTo(w * 0.15, h * 0.62); ctx.lineTo(w * 0.15, h * 0.40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.75, h * 0.50); ctx.lineTo(w * 0.75, h * 0.32); ctx.stroke();
  }
  ctx.globalAlpha = 0.55;                            // Rippen
  ctx.strokeStyle = b.dunkel;
  ctx.lineWidth = 3;
  for (i = -1; i <= 1; i += 2) {
    ctx.beginPath(); ctx.moveTo(w * (0.5 + i * 0.06), h - 40); ctx.lineTo(w * (0.5 + i * 0.06), h * 0.20 + w * 0.15); ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

// Oelfleck (rutschen): dunkel, unregelmaessig, mit schillerndem Glanz
Rennen.Objekte.arten.oelfleck = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g;
  var p = [[0.50, 0.12], [0.80, 0.18], [0.97, 0.50], [0.82, 0.86], [0.55, 0.94], [0.30, 0.84], [0.06, 0.60], [0.18, 0.26]];
  K.blob(ctx, p.map(function (q) { return [q[0] * w, q[1] * h]; }));
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell);
  g.addColorStop(1, b.farbe);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = b.rand;
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(120,220,200,0.55)';       // Regenbogenglanz
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.5, w * 0.30, h * 0.26, 0, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,130,220,0.55)';
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.52, w * 0.22, h * 0.18, 0, Math.PI * 1.15, Math.PI * 1.6); ctx.stroke();
};

// ---------------------------------------------------------------------------
// Unterwasser: Korallenblock (hart), Algenfleck (rutschen), Koralle, Tang, Muschel
// Roter Planet: Kristall (hart und Randschmuck), Krater, Felsnadel, Staubfeld (rutschen)
// Alles glatte Flaechen mit weichem Verlauf und dunklerem Rand.
// ---------------------------------------------------------------------------

// Korallenblock (hartes Hindernis, gleiche Groesse und Trefferflaeche wie der Fels): runder Block mit Kuppen und Rillen
Rennen.Objekte.arten.korallenblock = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, hh = h - 6, i, k;
  K.schatten(ctx, w, h, 0.46);
  var kuppen = [[0.26, 0.58, 0.24], [0.50, 0.42, 0.30], [0.74, 0.58, 0.24], [0.38, 0.30, 0.18], [0.62, 0.26, 0.17]];
  function form() {
    ctx.beginPath();
    ctx.moveTo(w * 0.05, hh * 0.96);
    ctx.quadraticCurveTo(w * 0.02, hh * 0.60, w * 0.12, hh * 0.52);
    for (i = 0; i < kuppen.length; i++) { k = kuppen[i]; ctx.moveTo(w * k[0] + w * k[2], hh * k[1]); ctx.arc(w * k[0], hh * k[1], w * k[2], 0, Math.PI * 2); }
    ctx.moveTo(w * 0.05, hh * 0.96);
    ctx.lineTo(w * 0.05, hh * 0.55); ctx.lineTo(w * 0.95, hh * 0.55); ctx.lineTo(w * 0.95, hh * 0.96);
    ctx.closePath();
  }
  g = ctx.createLinearGradient(0, 0, w * 0.4, hh);
  g.addColorStop(0, b.hell); g.addColorStop(0.5, b.farbe); g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  form(); ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = b.dunkel;
  ctx.save(); form(); ctx.clip(); ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
  // Rillen wie bei einer Hirnkoralle
  ctx.save(); form(); ctx.clip();
  ctx.strokeStyle = b.dunkel; ctx.globalAlpha = 0.5; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(w * (0.14 + i * 0.13), hh * 0.80);
    ctx.bezierCurveTo(w * (0.10 + i * 0.13), hh * 0.62, w * (0.22 + i * 0.13), hh * 0.50, w * (0.17 + i * 0.13), hh * 0.30);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(w * 0.40, hh * 0.24, w * 0.14, hh * 0.07, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
};

// Algenfleck (rutschen): flacher, unregelmaessiger Teppich aus grünem Schleim mit Halmen
Rennen.Objekte.arten.algen = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, i, x;
  var p = [[0.50, 0.12], [0.80, 0.20], [0.97, 0.52], [0.80, 0.88], [0.52, 0.94], [0.28, 0.86], [0.06, 0.58], [0.20, 0.24]];
  K.blob(ctx, p.map(function (q) { return [q[0] * w, q[1] * h]; }));
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell); g.addColorStop(1, b.farbe);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = b.rand; ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = b.halm;
  for (i = 0; i < 7; i++) {
    x = w * (0.16 + i * 0.113);
    ctx.beginPath(); ctx.moveTo(x, h * 0.72); ctx.quadraticCurveTo(x + (i % 2 ? 8 : -8), h * 0.45, x + (i % 2 ? -4 : 5), h * 0.22); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.52, w * 0.30, h * 0.24, 0, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
};

// Koralle: Faecher aus runden Aesten
Rennen.Objekte.arten.koralle = function (ctx, w, h, b) {
  var K = Rennen.Objekte, i, ast, x0 = w * 0.5, y0 = h - 8;
  K.schatten(ctx, w, h, 0.30);
  ast = [[-0.34, 0.30], [-0.18, 0.12], [0.0, 0.04], [0.18, 0.14], [0.34, 0.32], [-0.08, 0.40], [0.10, 0.44]];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  function zeichne(breite, farbe) {
    ctx.strokeStyle = farbe; ctx.lineWidth = breite;
    for (i = 0; i < ast.length; i++) {
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + w * ast[i][0] * 0.35, h * (0.65), x0 + w * ast[i][0], h * ast[i][1]);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + w * ast[i][0] * 0.55, h * 0.58);
      ctx.lineTo(x0 + w * ast[i][0] * 0.9, h * (ast[i][1] + 0.16)); ctx.stroke();
    }
  }
  zeichne(w * 0.13, b.dunkel);
  zeichne(w * 0.085, b.farbe);
  ctx.fillStyle = b.hell;
  for (i = 0; i < ast.length; i++) K.kreis(ctx, x0 + w * ast[i][0], h * ast[i][1], w * 0.06);
};

// Tang: drei lange, weiche Blaetter
Rennen.Objekte.arten.tang = function (ctx, w, h, b) {
  var i, x, k, y;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (k = 0; k < 2; k++) {
    for (i = 0; i < 4; i++) {
      x = w * (0.22 + i * 0.19);
      ctx.strokeStyle = k === 0 ? b.dunkel : b.farbe;
      ctx.lineWidth = k === 0 ? w * 0.15 : w * 0.095;
      ctx.beginPath(); ctx.moveTo(x, h - 4);
      for (y = 1; y <= 8; y++) ctx.lineTo(x + Math.sin(y * 0.9 + i * 1.7) * w * 0.07 * (y / 8 + 0.3), (h - 4) - (h * (0.58 + (i % 3) * 0.14) * y) / 8);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = b.hell; ctx.lineWidth = w * 0.025; ctx.globalAlpha = 0.7;
  for (i = 0; i < 4; i++) {
    x = w * (0.22 + i * 0.19);
    ctx.beginPath(); ctx.moveTo(x - 3, h - 10);
    for (y = 1; y <= 4; y++) ctx.lineTo(x - 3 + Math.sin(y * 0.9 + i * 1.7) * w * 0.07 * (y / 8 + 0.3), (h - 10) - (h * (0.58 + (i % 3) * 0.14) * y) / 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

// Muschel: Faecher mit Rippen
Rennen.Objekte.arten.muschel = function (ctx, w, h, b) {
  var K = Rennen.Objekte, i, a, g;
  K.schatten(ctx, w, h, 0.42);
  var cx = w / 2, cy = h - 10, r = Math.min(w * 0.46, h * 0.9);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * 1.92);
  ctx.closePath();
  g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  g.addColorStop(0, b.farbe); g.addColorStop(1, b.hell);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = b.dunkel; ctx.stroke();
  ctx.lineWidth = 3.5; ctx.strokeStyle = b.dunkel; ctx.globalAlpha = 0.6;
  for (i = 1; i < 6; i++) {
    a = Math.PI * (1.08 + 0.84 * i / 6);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = b.dunkel; ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.20, r * 0.10, 0, 0, Math.PI * 2); ctx.fill();
};

// Kristall: Gruppe aus sechseckigen Spitzen (hartes Hindernis "Kristallblock" und hoher Randschmuck)
Rennen.Objekte.arten.kristall = function (ctx, w, h, b) {
  var K = Rennen.Objekte, i, g, s, hh = h - 6;
  K.schatten(ctx, w, h, 0.44);
  // Spitzen: [Mitte, Breite, Hoehe, Neigung]
  var sp = [[0.50, 0.30, 0.98, 0.0], [0.26, 0.24, 0.66, -0.10], [0.76, 0.26, 0.74, 0.12], [0.12, 0.16, 0.38, -0.05], [0.90, 0.16, 0.44, 0.06]];
  // hinten zuerst: die mittlere zuletzt
  var ord = [3, 4, 1, 2, 0];
  for (i = 0; i < ord.length; i++) {
    s = sp[ord[i]];
    var x = s[0] * w, bw = s[1] * w * 0.5, top = hh * (1 - s[2]), sh = s[3] * w;
    g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
    g.addColorStop(0, b.hell); g.addColorStop(0.5, b.farbe); g.addColorStop(1, b.dunkel);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - bw, hh); ctx.lineTo(x - bw * 0.92 + sh * 0.3, top + (hh - top) * 0.22); ctx.lineTo(x + sh, top);
    ctx.lineTo(x + bw * 0.92 + sh * 0.3, top + (hh - top) * 0.22); ctx.lineTo(x + bw, hh);
    ctx.closePath(); ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = b.rand; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';          // Glanzflaeche links
    ctx.beginPath();
    ctx.moveTo(x - bw * 0.85, hh * 0.98); ctx.lineTo(x - bw * 0.78 + sh * 0.3, top + (hh - top) * 0.25); ctx.lineTo(x + sh, top);
    ctx.lineTo(x - bw * 0.2 + sh * 0.3, top + (hh - top) * 0.3); ctx.lineTo(x - bw * 0.25, hh * 0.98);
    ctx.closePath(); ctx.fill();
  }
};

// Krater: flache Mulde mit hellem Rand (Randschmuck am Boden)
Rennen.Objekte.arten.krater = function (ctx, w, h, b) {
  var g;
  ctx.fillStyle = b.dunkel;
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.56, w * 0.48, h * 0.40, 0, 0, Math.PI * 2); ctx.fill();
  g = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.9);
  g.addColorStop(0, b.farbe); g.addColorStop(1, b.hell);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.6, w * 0.39, h * 0.31, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = b.hell; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.56, w * 0.46, h * 0.37, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.50, w * 0.34, h * 0.14, 0, 0, Math.PI * 2); ctx.fill();
};

// Felsnadel: hoher, schmaler Felsturm
Rennen.Objekte.arten.felsnadel = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, hh = h - 6;
  K.schatten(ctx, w, h, 0.40);
  g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, b.hell); g.addColorStop(0.5, b.farbe); g.addColorStop(1, b.dunkel);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, hh); ctx.lineTo(w * 0.28, hh * 0.46); ctx.lineTo(w * 0.40, hh * 0.20); ctx.lineTo(w * 0.52, 0);
  ctx.lineTo(w * 0.62, hh * 0.24); ctx.lineTo(w * 0.76, hh * 0.52); ctx.lineTo(w * 0.94, hh);
  ctx.closePath(); ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = b.dunkel; ctx.stroke();
  ctx.strokeStyle = 'rgba(40,10,10,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(w * 0.50, hh * 0.18); ctx.lineTo(w * 0.52, hh * 0.52); ctx.lineTo(w * 0.60, hh * 0.80); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(w * 0.52, 0); ctx.lineTo(w * 0.42, hh * 0.22); ctx.lineTo(w * 0.32, hh * 0.50); ctx.lineTo(w * 0.46, hh * 0.46); ctx.closePath(); ctx.fill();
};

// Regenpfuetze (rutschen) auf der Hochstrasse: dunkelblaues Wasser mit hellem Rand und Neonspiegelungen
Rennen.Objekte.arten.regen = function (ctx, w, h, b) {
  var K = Rennen.Objekte, i, g;
  var p = [[0.50, 0.06], [0.80, 0.18], [0.99, 0.50], [0.84, 0.86], [0.55, 0.97], [0.24, 0.88], [0.02, 0.56], [0.18, 0.22]];
  K.blob(ctx, p.map(function (q) { return [q[0] * w, q[1] * h]; }));
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell); g.addColorStop(0.45, b.farbe); g.addColorStop(1, '#152a55');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = b.rand; ctx.stroke();
  ctx.save();
  ctx.clip();
  var streifen = [[0.24, '#4ff3ff'], [0.40, '#ff5fd2'], [0.63, '#ffb35a'], [0.76, '#4ff3ff']];
  for (i = 0; i < streifen.length; i++) {
    ctx.fillStyle = streifen[i][1];
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.ellipse(w * streifen[i][0], h * 0.55, w * 0.025, h * 0.36, 0, 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 3;
  for (i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(w * (0.36 + 0.3 * i), h * (0.42 + 0.2 * i), w * 0.11, h * 0.10, 0, 0, 6.2832); ctx.stroke(); }
  ctx.restore();
};

// Staubfeld (rutschen): flacher, weicher Staubwirbel mit feinen Ringen
Rennen.Objekte.arten.staub = function (ctx, w, h, b) {
  var K = Rennen.Objekte, g, i;
  var p = [[0.50, 0.10], [0.82, 0.22], [0.98, 0.52], [0.80, 0.88], [0.50, 0.96], [0.22, 0.84], [0.04, 0.54], [0.20, 0.20]];
  K.blob(ctx, p.map(function (q) { return [q[0] * w, q[1] * h]; }));
  g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.hell); g.addColorStop(1, b.farbe);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = b.rand; ctx.stroke();
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,230,200,0.7)'; ctx.lineWidth = 4;
  for (i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.52, w * (0.36 - i * 0.10), h * (0.30 - i * 0.08), 0, Math.PI * (1.0 + i * 0.25), Math.PI * (1.5 + i * 0.25)); ctx.stroke();
  }
};

// ---------------------------------------------------------------------------
// Verkehrsautos (langsamere Autos in Fahrtrichtung), von hinten gesehen. Eigene Formen: Lieferwagen, Kleinbus, Limousine.
// Gedaempfte Farben, dunkler Rand (so sind sie auf Schnee, Sand und Gras gut zu sehen), rote Ruecklichter, orange Blinker an den Ecken.
// blink: 0 = aus, -1 = linker Blinker leuchtet, 1 = rechter Blinker leuchtet. Gleiche Bildgroesse wie autoBild (128 x 105 Einheiten).
// ---------------------------------------------------------------------------

Rennen.Objekte.blinkerLicht = function (ctx, x, y, w, h, an) {
  var rr = Rennen.Objekte.rundRechteck;
  if (an) {
    ctx.fillStyle = 'rgba(255,170,30,0.40)';
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb81e';
  } else ctx.fillStyle = '#8a5a16';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  if (an) { ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 1.5; ctx.stroke(); }
};

Rennen.Objekte.ruecklicht = function (ctx, x, y, w, h) {
  var rr = Rennen.Objekte.rundRechteck;
  ctx.fillStyle = '#c4161f';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,150,140,0.7)';
  rr(ctx, x + 1.5, y + 1.5, w * 0.4, h - 3, 2); ctx.fill();
};

Rennen.Objekte.verkehr = function (ctx, form, pal, blink) {
  var O = Rennen.Objekte, rr = O.rundRechteck, g, kante = '#27303c';
  function reifen(x, y, w, h) { ctx.fillStyle = '#1d1f25'; rr(ctx, x, y, w, h, 5); ctx.fill(); }
  function karosserie(x, y, w, h, r) {
    g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, pal.oben); g.addColorStop(1, pal.unten);
    ctx.fillStyle = g; rr(ctx, x, y, w, h, r); ctx.fill();
    ctx.strokeStyle = kante; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function glas(x, y, w, h) {
    var gl = ctx.createLinearGradient(0, y, 0, y + h);
    gl.addColorStop(0, '#9fb7c6'); gl.addColorStop(1, '#5c7586');
    ctx.fillStyle = gl; rr(ctx, x, y, w, h, 4); ctx.fill();
    ctx.strokeStyle = kante; ctx.lineWidth = 2; ctx.stroke();
  }
  function plakette(x, y) { ctx.fillStyle = '#f1efe6'; rr(ctx, x, y, 26, 11, 2); ctx.fill(); ctx.strokeStyle = kante; ctx.lineWidth = 1.5; ctx.stroke(); }

  if (form === 'lieferwagen') {
    // Hoher Kasten mit Hecktueren, Dachkante, zwei kleinen Fenstern
    reifen(-52, -26, 17, 26); reifen(35, -26, 17, 26);
    karosserie(-55, -96, 110, 78, 7);
    ctx.fillStyle = pal.dach; rr(ctx, -55, -96, 110, 14, 7); ctx.fill();        // Dachkante
    ctx.strokeStyle = kante; ctx.lineWidth = 3; rr(ctx, -55, -96, 110, 78, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(39,48,60,0.8)'; ctx.lineWidth = 2.5;                  // Tuerspalt und Griffe
    ctx.beginPath(); ctx.moveTo(0, -82); ctx.lineTo(0, -22); ctx.stroke();
    ctx.fillStyle = '#39414d'; rr(ctx, -8, -52, 5, 10, 2); ctx.fill(); rr(ctx, 3, -52, 5, 10, 2); ctx.fill();
    glas(-40, -80, 30, 20); glas(10, -80, 30, 20);
    ctx.fillStyle = '#3a414c'; rr(ctx, -57, -22, 114, 12, 4); ctx.fill();          // Stossstange
    plakette(-13, -36);
    O.ruecklicht(ctx, -53, -70, 9, 26); O.ruecklicht(ctx, 44, -70, 9, 26);
    O.blinkerLicht(ctx, -53, -42, 9, 11, blink < 0); O.blinkerLicht(ctx, 44, -42, 9, 11, blink > 0);
  } else if (form === 'kleinbus') {
    // Kleinbus: Hecktuer mit grosser Scheibe, Fensterband, runde Kanten
    reifen(-50, -24, 16, 24); reifen(34, -24, 16, 24);
    karosserie(-52, -88, 104, 68, 16);
    glas(-40, -80, 80, 28);                                                          // grosse Heckscheibe
    ctx.strokeStyle = 'rgba(39,48,60,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-52, -44); ctx.lineTo(52, -44); ctx.stroke();      // Zierleiste
    ctx.fillStyle = pal.dach; rr(ctx, -30, -92, 60, 8, 4); ctx.fill();               // Dachluke
    ctx.strokeStyle = kante; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#3a414c'; rr(ctx, -54, -24, 108, 11, 4); ctx.fill();
    plakette(-13, -38);
    O.ruecklicht(ctx, -50, -52, 10, 22); O.ruecklicht(ctx, 40, -52, 10, 22);
    O.blinkerLicht(ctx, -50, -28, 10, 9, blink < 0); O.blinkerLicht(ctx, 40, -28, 10, 9, blink > 0);
  } else {
    // Limousine: lang und tief, schmale Kabine mit Heckscheibe, Kofferraumdeckel, breite Ruecklichter
    reifen(-54, -22, 18, 22); reifen(36, -22, 18, 22);
    ctx.fillStyle = pal.dach; ctx.strokeStyle = kante; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-38, -50); ctx.lineTo(-27, -78); ctx.lineTo(27, -78); ctx.lineTo(38, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
    glas(-24, -74, 48, 20);
    karosserie(-58, -54, 116, 38, 11);
    ctx.strokeStyle = 'rgba(39,48,60,0.6)'; ctx.lineWidth = 2;                      // Kofferraumkante
    ctx.beginPath(); ctx.moveTo(-50, -46); ctx.lineTo(50, -46); ctx.stroke();
    ctx.fillStyle = '#3a414c'; rr(ctx, -56, -24, 112, 10, 4); ctx.fill();
    plakette(-13, -40);
    O.ruecklicht(ctx, -54, -50, 26, 9); O.ruecklicht(ctx, 28, -50, 26, 9);
    O.blinkerLicht(ctx, -54, -38, 12, 8, blink < 0); O.blinkerLicht(ctx, 42, -38, 12, 8, blink > 0);
  }
};

Rennen.Objekte.verkehrBild = function (form, pal, blink) {
  var c = document.createElement('canvas');
  c.width = 256; c.height = 210;
  var ctx = c.getContext('2d');
  ctx.translate(128, 200);
  ctx.scale(2, 2);
  Rennen.Objekte.verkehr(ctx, form, pal, blink);
  return c;
};
