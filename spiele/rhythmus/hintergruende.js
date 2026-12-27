// Hintergründe für die Lieder (selbst gezeichnet, glatte Formen, ohne Bilddateien).
// Ein Lied wählt seinen Hintergrund mit dem Feld "hintergrund" in lieder.js.
// Neuer Hintergrund: unten in HINTERGRUENDE eine Art eintragen mit
//   bauen(b, h)     zeichnet die ruhige Grundfläche einmal in ein Bild (b mal h Pixel)
//   animiere(g, t, b, h, mitte)  zeichnet das Bewegte darüber (t = Sekunden, mitte = Mitte des Spielfelds)
// und den Namen in werkzeuge/lied-pruefen.py bei HINTERGRUENDE ergänzen.
//
// Die Bewegung hängt nur an der Bildschirm-Zeit und hat nichts mit der Audio-Uhr oder der
// Trefferwertung zu tun. Sie läuft mit höchstens 30 Bildern pro Sekunde und kostet wenig.
(function () {
  'use strict';

  const TWO_PI = Math.PI * 2;

  // Immer gleiche Zufallsfolge, damit der Hintergrund bei jedem Start gleich aussieht.
  function zufall(samen) {
    let s = samen >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function flaeche(b, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(b));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  // Fünfzackiger Stern mit weich gerundeten Spitzen, Mittelpunkt (0, 0).
  function sternPfad(g, r) {
    const innen = r * 0.47;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const w = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 === 0 ? r : innen;
      const x = Math.cos(w) * rr, y = Math.sin(w) * rr;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }

  // ---------------------------------------------------------------------------
  // Ode an die Freude: Kreis aus zwölf goldenen Sternen auf tiefem Blau
  // ---------------------------------------------------------------------------
  const sterne = {
    stern: null,       // Bild eines goldenen Sterns mit Leuchten, einmal gezeichnet
    kleine: [],

    bauen: function (b, h) {
      const bild = flaeche(b, h);
      const g = bild.getContext('2d');
      const v = g.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, '#071240');
      v.addColorStop(0.55, '#10296b');
      v.addColorStop(1, '#1b3f8f');
      g.fillStyle = v;
      g.fillRect(0, 0, b, h);
      // sanftes Leuchten in der Mitte
      const m = g.createRadialGradient(b * 0.5, h * 0.45, 0, b * 0.5, h * 0.45, Math.max(b, h) * 0.6);
      m.addColorStop(0, 'rgba(90,130,230,0.35)');
      m.addColorStop(1, 'rgba(90,130,230,0)');
      g.fillStyle = m;
      g.fillRect(0, 0, b, h);

      // goldener Stern (mit weichem Schein), 256 Pixel
      const S = 256, st = flaeche(S, S), c = st.getContext('2d');
      const schein = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      schein.addColorStop(0, 'rgba(255,214,100,0.55)');
      schein.addColorStop(1, 'rgba(255,214,100,0)');
      c.fillStyle = schein;
      c.fillRect(0, 0, S, S);
      c.save();
      c.translate(S / 2, S / 2 + 4);
      c.lineJoin = 'round';
      sternPfad(c, S * 0.27);
      const gold = c.createLinearGradient(0, -S * 0.27, 0, S * 0.22);
      gold.addColorStop(0, '#ffe58a');
      gold.addColorStop(1, '#f2a91f');
      c.fillStyle = gold;
      c.strokeStyle = '#f7c548';
      c.lineWidth = 14;
      c.stroke();
      c.fill();
      // heller Kern
      sternPfad(c, S * 0.14);
      c.fillStyle = 'rgba(255,248,205,0.55)';
      c.fill();
      c.restore();
      sterne.stern = st;

      // kleine Hintergrundsterne
      const z = zufall(7);
      sterne.kleine = [];
      for (let i = 0; i < 46; i++) {
        sterne.kleine.push({
          x: z() * b, y: z() * h, r: 0.8 + z() * 1.8,
          phase: z() * TWO_PI, tempo: 0.8 + z() * 1.6
        });
      }
      return bild;
    },

    animiere: function (g, t, b, h, mitte) {
      let i, k;
      g.fillStyle = '#fff';
      for (i = 0; i < sterne.kleine.length; i++) {
        k = sterne.kleine[i];
        g.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * k.tempo + k.phase));
        g.beginPath();
        g.arc(k.x, k.y, k.r, 0, TWO_PI);
        g.fill();
      }
      g.globalAlpha = 1;
      // zwölf Sterne im Kreis
      const R = Math.min(mitte.breite * 0.5, mitte.hoehe * 0.5) * 0.80;
      const gr = Math.min(mitte.breite, mitte.hoehe) * (modusMenue ? 0.19 : 0.30);   // Größe des Bildes mit Schein
      for (i = 0; i < 12; i++) {
        const w = -Math.PI / 2 + i * TWO_PI / 12;
        const f = 0.5 + 0.5 * Math.sin(t * 1.5 + i * 0.9);
        const gx = mitte.x + Math.cos(w) * R, gy = mitte.y + Math.sin(w) * R;
        const s = gr * (0.92 + 0.12 * f);
        g.globalAlpha = 0.78 + 0.22 * f;
        g.drawImage(sterne.stern, gx - s / 2, gy - s / 2, s, s);
      }
      g.globalAlpha = 1;
    }
  };

  // ---------------------------------------------------------------------------
  // Jingle Bells: verschneite Winterlandschaft in der Dämmerung, fallende Flocken
  // ---------------------------------------------------------------------------
  const winter = {
    flocken: [],

    tanne: function (g, x, boden, hoehe, schnee) {
      const breite = hoehe * 0.62;
      g.fillStyle = '#4a3328';
      g.fillRect(x - hoehe * 0.035, boden - hoehe * 0.14, hoehe * 0.07, hoehe * 0.16);
      g.lineJoin = 'round';
      const stufen = [[0.08, 0.50, 0.48], [0.30, 0.72, 0.68], [0.50, 0.92, 0.88]];
      for (let i = 0; i < stufen.length; i++) {
        const s = stufen[i];
        const oben = boden - hoehe + hoehe * s[0];
        const unten = boden - hoehe * (1 - s[1]) - hoehe * 0.02;
        const halb = breite * s[2] / 1.0 * 0.5;
        g.fillStyle = '#1d4a4f';
        g.strokeStyle = '#1d4a4f';
        g.lineWidth = hoehe * 0.03;
        g.beginPath();
        g.moveTo(x, oben);
        g.lineTo(x + halb, unten);
        g.lineTo(x - halb, unten);
        g.closePath();
        g.fill();
        g.stroke();
        if (schnee) {
          // Schnee oben auf jeder Stufe, weiche Kappe
          g.fillStyle = '#f4f8ff';
          g.beginPath();
          g.moveTo(x, oben - hoehe * 0.005);
          g.lineTo(x + halb * 0.62, oben + (unten - oben) * 0.62);
          g.quadraticCurveTo(x + halb * 0.2, oben + (unten - oben) * 0.52, x, oben + (unten - oben) * 0.66);
          g.quadraticCurveTo(x - halb * 0.3, oben + (unten - oben) * 0.5, x - halb * 0.62, oben + (unten - oben) * 0.62);
          g.closePath();
          g.fill();
        }
      }
    },

    haus: function (g, x, boden, u) {
      // kleines Haus mit warm leuchtendem Fenster, u = Größeneinheit
      g.fillStyle = '#f3e6d6';
      g.beginPath();
      g.roundRect ? g.roundRect(x - 4.2 * u, boden - 4.0 * u, 8.4 * u, 4.0 * u, u * 0.3) : g.rect(x - 4.2 * u, boden - 4.0 * u, 8.4 * u, 4.0 * u);
      g.fill();
      g.fillStyle = '#b6403d';
      g.beginPath();
      g.moveTo(x - 5.2 * u, boden - 3.7 * u);
      g.lineTo(x, boden - 7.2 * u);
      g.lineTo(x + 5.2 * u, boden - 3.7 * u);
      g.closePath();
      g.fill();
      g.fillStyle = '#fbfdff';   // Schnee auf dem Dach
      g.beginPath();
      g.moveTo(x - 5.2 * u, boden - 3.7 * u);
      g.lineTo(x, boden - 7.2 * u);
      g.lineTo(x + 5.2 * u, boden - 3.7 * u);
      g.quadraticCurveTo(x + 3.4 * u, boden - 4.5 * u, x + 1.8 * u, boden - 4.0 * u);
      g.quadraticCurveTo(x + 0.2 * u, boden - 4.9 * u, x - 1.6 * u, boden - 4.1 * u);
      g.quadraticCurveTo(x - 3.2 * u, boden - 4.7 * u, x - 5.2 * u, boden - 3.7 * u);
      g.closePath();
      g.fill();
      // Fenster mit Schein
      const sch = g.createRadialGradient(x - 1.6 * u, boden - 2.3 * u, 0, x - 1.6 * u, boden - 2.3 * u, 3.2 * u);
      sch.addColorStop(0, 'rgba(255,214,120,0.65)');
      sch.addColorStop(1, 'rgba(255,214,120,0)');
      g.fillStyle = sch;
      g.fillRect(x - 5 * u, boden - 5.5 * u, 6.8 * u, 6.4 * u);
      g.fillStyle = '#ffd36e';
      g.fillRect(x - 2.5 * u, boden - 3.1 * u, 1.8 * u, 1.6 * u);
      g.fillRect(x + 1.2 * u, boden - 3.1 * u, 1.8 * u, 1.6 * u);
      g.fillStyle = '#8a5a3a';
      g.fillRect(x - 0.45 * u, boden - 2.2 * u, 0.9 * u, 2.2 * u);
    },

    bauen: function (b, h) {
      const bild = flaeche(b, h);
      const g = bild.getContext('2d');
      const z = zufall(21);
      // Dämmerungshimmel
      const v = g.createLinearGradient(0, 0, 0, h * 0.62);
      v.addColorStop(0, '#1e2a6b');
      v.addColorStop(0.45, '#6a5aa8');
      v.addColorStop(0.8, '#e59aa8');
      v.addColorStop(1, '#ffd2b0');
      g.fillStyle = v;
      g.fillRect(0, 0, b, h);
      // erste Sterne und ein heller Mond
      g.fillStyle = '#fff';
      for (let i = 0; i < 26; i++) {
        g.globalAlpha = 0.35 + z() * 0.5;
        g.beginPath();
        g.arc(z() * b, z() * h * 0.34, 0.8 + z() * 1.3, 0, TWO_PI);
        g.fill();
      }
      g.globalAlpha = 1;
      const mx = b * 0.8, my = h * 0.17, mr = Math.min(b, h) * 0.055;
      const ms = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3);
      ms.addColorStop(0, 'rgba(255,245,220,0.45)');
      ms.addColorStop(1, 'rgba(255,245,220,0)');
      g.fillStyle = ms;
      g.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
      g.fillStyle = '#fff6e0';
      g.beginPath();
      g.arc(mx, my, mr, 0, TWO_PI);
      g.fill();

      // Hügel von hinten nach vorn
      const hz = h * 0.58;
      function huegel(farbe, farbe2, grund, amp, wellen, ph) {
        const l = g.createLinearGradient(0, hz + grund - amp * 2, 0, h);
        l.addColorStop(0, farbe);
        l.addColorStop(1, farbe2);
        g.fillStyle = l;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= b; x += 4) {
          const y = hz + grund - amp * (0.5 + 0.5 * Math.sin(TWO_PI * (wellen * x / b + ph)));
          g.lineTo(x, y);
        }
        g.lineTo(b, h);
        g.closePath();
        g.fill();
      }
      huegel('#cfd9f2', '#e6edfb', h * 0.02, h * 0.06, 1.3, 0.1);
      // Haus und Bäume auf dem mittleren Hügel
      huegel('#dbe5f8', '#f1f5fd', h * 0.10, h * 0.05, 1.0, 0.55);
      const u = Math.max(5, Math.min(b, h) * 0.014);
      winter.haus(g, b * 0.33, hz + h * 0.085, u);
      for (let i = 0; i < 7; i++) {
        const tx = b * (0.05 + 0.9 * (i + z() * 0.5) / 7);
        if (Math.abs(tx - b * 0.33) < u * 7) continue;
        winter.tanne(g, tx, hz + h * 0.10 + z() * h * 0.03, h * (0.12 + z() * 0.05), true);
      }
      huegel('#eef3fc', '#ffffff', h * 0.22, h * 0.05, 1.6, 0.3);
      for (let i = 0; i < 5; i++) {
        const tx = b * (0.08 + 0.84 * (i + z() * 0.6) / 5);
        winter.tanne(g, tx, hz + h * 0.30 + z() * h * 0.05, h * (0.20 + z() * 0.08), true);
      }
      // Ganz vorn: weicher weißer Schnee
      huegel('#ffffff', '#e9f0fb', h * 0.36, h * 0.04, 1.1, 0.8);

      // Flocken vorbereiten
      winter.flocken = [];
      for (let i = 0; i < 70; i++) {
        winter.flocken.push({
          x: z() * b, y: z() * h, r: 1.6 + z() * 3.4,
          fall: 18 + z() * 34, schwank: 6 + z() * 16, phase: z() * TWO_PI, tempo: 0.5 + z() * 0.9
        });
      }
      return bild;
    },

    animiere: function (g, t, b, h) {
      g.fillStyle = '#fff';
      for (let i = 0; i < winter.flocken.length; i++) {
        const f = winter.flocken[i];
        const y = (f.y + f.fall * t) % (h + 12) - 6;
        const x = f.x + Math.sin(t * f.tempo + f.phase) * f.schwank;
        g.globalAlpha = 0.55 + 0.35 * (f.r / 5);
        g.beginPath();
        g.arc(x, y, f.r, 0, TWO_PI);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  };

  const HINTERGRUENDE = { sterne: sterne, winter: winter };

  // ---------------------------------------------------------------------------
  // Hintergrundbilder der Lieder (bilder/lieder/<lied-id>-hintergrund.jpeg)
  // Die gezeichneten Hintergründe oben sind nur noch der Ersatz, falls ein Bild fehlt.
  // ---------------------------------------------------------------------------
  // Version aus der Adresse dieser Datei, damit auch die Bilder neu geladen werden.
  const V = '?v=' + ((document.currentScript && document.currentScript.src.split('?v=')[1]) || '');
  const bilder = {};   // lied-id -> { img, ok, fertig, wartende }

  function bildLaden(id) {
    if (bilder[id]) return bilder[id];
    const e = { img: new Image(), ok: false, fertig: false, wartende: [] };
    const melden = function (ok) {
      e.ok = ok; e.fertig = true;
      e.wartende.splice(0).forEach(function (f) { f(); });
    };
    e.img.onload = function () { melden(true); };
    e.img.onerror = function () { melden(false); };
    e.img.src = 'bilder/lieder/' + id + '-hintergrund.jpeg' + V;
    bilder[id] = e;
    return e;
  }

  // ---------------------------------------------------------------------------
  // Steuerung: eigene Fläche hinter allem, eigene Zeichenschleife
  // ---------------------------------------------------------------------------
  let flaecheEl = null, g = null, bildB = 0, bildH = 0;
  let art = 'sterne', grund = null;
  let bild = null, gemalt = false;   // Bild des gewählten Lieds; gemalt = steht schon auf der Fläche
  let mitte = { x: 0, y: 0, breite: 0, hoehe: 0 };
  let laeuft = false, letzte = 0, modusMenue = null;
  const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function menueOffen() {
    return ['start-schirm', 'wahl-schirm', 'ergebnis-schirm'].some(function (id) { const s = document.getElementById(id); return !!s && !s.hidden; });
  }
  function messen() {
    const r = flaecheEl.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const b = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const schirmAn = menueOffen();
    if (b === bildB && h === bildH && schirmAn === modusMenue) return;
    bildB = b; bildH = h;
    flaecheEl.width = Math.round(b * d);
    flaecheEl.height = Math.round(h * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    // Mitte des Spielfelds (ohne Begleiter-Spalte), damit der Sternenkreis über den Spuren sitzt
    // Beim Start und im Ergebnis liegt der Kreis um die Auswahl (ganzes Spielfeld), im Spiel über den Spuren.
    const menue = menueOffen();
    modusMenue = menue;
    const feld = document.getElementById(menue ? 'feld' : 'buehne');
    const fr = feld ? feld.getBoundingClientRect() : r;
    mitte = { x: fr.left - r.left + fr.width / 2, y: fr.top - r.top + fr.height / 2, breite: fr.width, hoehe: fr.height };
    grund = null;
    gemalt = false;
  }

  function zeichne(t) {
    if (bild && !bild.fertig) {   // lädt noch: ruhige Farbe statt kurz etwas anderes zu zeigen
      g.fillStyle = '#142c4e';
      g.fillRect(0, 0, bildB, bildH);
      return;
    }
    if (bild && bild.ok) {   // gefüllt, rechts oben verankert; steht still, also nur einmal malen
      if (gemalt) return;
      const s = Math.max(bildB / bild.img.naturalWidth, bildH / bild.img.naturalHeight);
      const bw = bild.img.naturalWidth * s, bh = bild.img.naturalHeight * s;
      g.drawImage(bild.img, bildB - bw, 0, bw, bh);
      gemalt = true;
      return;
    }
    if (!grund) grund = HINTERGRUENDE[art].bauen(bildB, bildH);
    g.drawImage(grund, 0, 0, bildB, bildH);
    HINTERGRUENDE[art].animiere(g, t, bildB, bildH, mitte);
  }

  function schleife(jetzt) {
    if (!laeuft) return;
    requestAnimationFrame(schleife);
    if (jetzt - letzte < 33) return;   // höchstens etwa 30 Bilder pro Sekunde
    letzte = jetzt;
    messen();
    zeichne(jetzt / 1000);
  }

  window.Hintergruende = {
    start: function (canvas) {
      flaecheEl = canvas;
      g = canvas.getContext('2d');
      messen();
      zeichne(0);
      window.addEventListener('resize', function () { messen(); zeichne(performance.now() / 1000); });
      window.addEventListener('orientationchange', function () { setTimeout(function () { messen(); zeichne(performance.now() / 1000); }, 200); });
      if (!ruhig) { laeuft = true; requestAnimationFrame(schleife); }
    },
    waehle: function (name, id) {
      art = HINTERGRUENDE[name] ? name : 'sterne';
      grund = null;
      gemalt = false;
      bild = id ? bildLaden(id) : null;
      const neuMalen = function () { if (g) { gemalt = false; messen(); zeichne(performance.now() / 1000); } };
      if (bild && !bild.fertig) bild.wartende.push(neuMalen);
      neuMalen();
    },
    vorladen: function (ids) { ids.forEach(bildLaden); },
    // Ruft weiter() auf, sobald das Bild des gewählten Lieds da ist (oder fehlt), spätestens nach 4 Sekunden.
    bereit: function (weiter) {
      if (!bild || bild.fertig) { weiter(); return; }
      let gerufen = false;
      const einmal = function () { if (!gerufen) { gerufen = true; weiter(); } };
      bild.wartende.push(einmal);
      setTimeout(einmal, 4000);
    }
  };
})();
