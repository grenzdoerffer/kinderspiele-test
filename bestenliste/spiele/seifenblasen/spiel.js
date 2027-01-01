// Oberfläche von "Seifenblasen": zeichnen, zielen, schießen. Die Regeln stehen in logik.js.
(function () {
  'use strict';
  const B = window.Blasen, Ton = window.Ton;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=202701011427';
  const STUFE_KEY = 'kinderspiele.seifenblasen.stufe';
  const REKORD_KEY = 'kinderspiele.seifenblasen.rekord.';
  const TEMPO = 48;                                    // Einheiten je Sekunde
  const SEITE = 130;                                   // so viele Pixel bleiben links und rechts mindestens frei
  const TAUSCH = { x: B.START.x - 4.6, y: B.START.y }; // Platz der nächsten Blase

  // Jede Farbe hat ihr eigenes Zeichen, damit man sie nicht nur an der Farbe erkennt.
  const FARBEN = [
    { farbe: '#f4476b', zeichen: 'herz' },
    { farbe: '#f7c325', zeichen: 'stern' },
    { farbe: '#2fb865', zeichen: 'dreieck' },
    { farbe: '#2f8fe6', zeichen: 'tropfen' },
    { farbe: '#9a5fe8', zeichen: 'mond' },
    { farbe: '#f8822a', zeichen: 'viereck' }
  ];

  const canvas = $('buehne'), ctx = canvas.getContext('2d');
  let W = 0, H = 0, s = 10, x0 = 0, y0 = 0, dpr = 1;
  let bilder = [];
  let st = null, phase = 'start';                      // start | spiel | ende
  let stufeId = lesen(STUFE_KEY) || 'mittel';
  if (!B.STUFEN[stufeId]) stufeId = 'mittel';
  let ziel = null, finger = null;                      // Zielrichtung und aktive Berührung
  let flug = null, teile = [], schub = 0, endeIn = 0, wackel = 0, warRekord = false;

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(k, w); } catch (e) { /* ignorieren */ } }
  const rekord = function (id) { return parseInt(lesen(REKORD_KEY + id), 10) || 0; };

  // ---------- Blasen als fertige Bildchen ----------
  function zeichen(c, art, r) {
    c.beginPath();
    if (art === 'herz') {
      c.moveTo(0, r * 0.8);
      c.bezierCurveTo(-r * 1.3, -r * 0.05, -r * 0.6, -r * 1.05, 0, -r * 0.35);
      c.bezierCurveTo(r * 0.6, -r * 1.05, r * 1.3, -r * 0.05, 0, r * 0.8);
    } else if (art === 'stern') {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? r * 0.45 : r;
        c.lineTo(Math.cos(a) * l, Math.sin(a) * l);
      }
    } else if (art === 'dreieck') {
      c.moveTo(0, -r * 0.9); c.lineTo(r * 0.92, r * 0.68); c.lineTo(-r * 0.92, r * 0.68);
    } else if (art === 'tropfen') {
      c.moveTo(0, -r);
      c.bezierCurveTo(r * 0.3, -r * 0.45, r * 0.7, -r * 0.05, r * 0.7, r * 0.3);
      c.arc(0, r * 0.3, r * 0.7, 0, Math.PI);
      c.bezierCurveTo(-r * 0.7, -r * 0.05, -r * 0.3, -r * 0.45, 0, -r);
    } else if (art === 'mond') {
      c.arc(0, 0, r * 0.9, Math.PI * 0.35, Math.PI * 1.65);
      c.bezierCurveTo(-r * 0.2, -r * 0.45, -r * 0.2, r * 0.45, r * 0.41, r * 0.8);
    } else {
      const a = r * 0.72;
      c.rect(-a, -a, 2 * a, 2 * a);
    }
    c.closePath();
  }

  function blasenbild(art, radius) {
    const g = document.createElement('canvas');
    const d = Math.ceil(radius * 2) + 2;
    g.width = g.height = d;
    const c = g.getContext('2d');
    c.translate(d / 2, d / 2);
    const r = radius * 0.96;
    const v = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    v.addColorStop(0, '#ffffff');
    v.addColorStop(0.28, art.farbe + 'cc');
    v.addColorStop(0.8, art.farbe);
    v.addColorStop(1, art.farbe + 'd0');
    c.fillStyle = v;
    c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.fill();
    c.lineWidth = r * 0.07; c.strokeStyle = 'rgba(30,40,90,0.35)'; c.stroke();
    c.lineWidth = r * 0.07; c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.beginPath(); c.arc(0, 0, r * 0.82, Math.PI * 0.15, Math.PI * 0.5); c.stroke();
    zeichen(c, art.zeichen, r * 0.52);
    c.lineJoin = 'round'; c.lineWidth = r * 0.16; c.strokeStyle = 'rgba(30,30,80,0.55)'; c.stroke();
    c.fillStyle = '#fff'; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath(); c.ellipse(-r * 0.5, -r * 0.56, r * 0.2, r * 0.11, -0.7, 0, 2 * Math.PI); c.fill();
    return g;
  }

  // ---------- Größe ----------
  function groesse() {
    const k = canvas.getBoundingClientRect();
    W = k.width; H = k.height;
    if (!W || !H) return;
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    s = Math.max(4, Math.min((W - 2 * SEITE) / B.BREITE, (H - 8) / B.HOEHE));
    x0 = (W - s * B.BREITE) / 2;
    y0 = (H - s * B.HOEHE) / 2;
    bilder = FARBEN.map(function (f) { return blasenbild(f, s * dpr); });
    const seite = Math.floor(x0 - 8);
    $('links').style.width = seite + 'px';
    $('rechts').style.width = seite + 'px';
  }

  // ---------- Ablauf ----------
  function anzeigen() {
    if (!st) return;
    $('punkte').textContent = st.punkte;
    $('rekord').textContent = rekord(st.id);
    $('rekord-tafel').classList.toggle('ohne-rekord', !rekord(st.id));
    $('stufe-name').textContent = st.stufe.name;
    const z = $('zaehler');
    z.textContent = '';
    for (let i = 0; i < st.stufe.fehler; i++) {
      const p = document.createElement('i');
      if (i >= st.stufe.fehler - st.fehl) p.className = 'weg';
      z.appendChild(p);
    }
  }

  function leeren() { flug = null; teile = []; schub = 0; endeIn = 0; wackel = 0; ziel = null; finger = null; }

  function los() {
    Ton.wecken();
    leeren();
    st = B.neu(stufeId);
    phase = 'spiel';
    $('start-schirm').hidden = true;
    $('ergebnis-schirm').hidden = true;
    groesse();
    anzeigen();
  }

  function zumStart() {
    leeren();
    st = null;
    phase = 'start';
    $('ergebnis-schirm').hidden = true;
    $('start-schirm').hidden = false;
    stufenZeigen();
  }

  function ergebnisZeigen() {
    const gewonnen = st.ende === 'gewonnen';
    $('e-titel').textContent = gewonnen ? 'Gewonnen!' : 'Fast geschafft!';
    $('e-text').textContent = gewonnen ? 'Alle Blasen sind weg. Super gemacht!' : 'Die Blasen sind unten angekommen. Gleich nochmal?';
    $('e-punkte').textContent = st.punkte;
    $('e-rekord').textContent = warRekord ? 'Neuer Rekord!' : rekord(st.id) ? 'Rekord: ' + rekord(st.id) : 'noch kein Rekord';
    $('ergebnis-schirm').hidden = false;
    if (gewonnen) Ton.gewonnen(); else Ton.verloren();
  }

  function schiessen(winkel) {
    if (phase !== 'spiel' || flug || st.ende) return;
    const bahn = B.flug(st, winkel);
    flug = { pfad: bahn.pfad, zelle: bahn.zelle, i: 1, x: bahn.pfad[0].x, y: bahn.pfad[0].y, f: st.aktuell };
    Ton.schuss();
  }

  function zerplatzen(b, warte) {
    teile.push({ art: 'platz', x: b.x, y: b.y, f: b.f, t: -warte });
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + Math.random();
      teile.push({ art: 'tropfen', x: b.x, y: b.y, f: b.f, vx: Math.cos(a) * (4 + 4 * Math.random()), vy: Math.sin(a) * (4 + 4 * Math.random()), t: -warte });
    }
  }

  function ankommen() {
    const zelle = flug.zelle;
    flug = null;
    const erg = B.setzen(st, zelle);
    if (erg.geplatzt.length) {
      erg.geplatzt.forEach(function (b, i) { zerplatzen(b, i * 0.055); });
      Ton.platzen(erg.geplatzt.length);
    } else {
      wackel = 0.25;
      Ton.landen();
    }
    if (erg.gefallen.length) {
      erg.gefallen.forEach(function (b) { teile.push({ art: 'fall', x: b.x, y: b.y, f: b.f, vx: (Math.random() - 0.5) * 5, vy: -3 - 4 * Math.random(), t: 0 }); });
      Ton.fallen();
    }
    if (erg.neueReihe) schub = B.mitte(st, 1, 0).y - B.mitte(st, 0, 0).y;
    if (st.ende) {
      phase = 'ende';
      endeIn = 1.1;
      warRekord = st.punkte > rekord(st.id);
      if (warRekord) merken(REKORD_KEY + st.id, st.punkte);
      rekorde.fertig(st.id, st.punkte, '', 2300);          // das Schlussbild kommt erst nach 1,1 Sekunden
    }
    anzeigen();
  }

  function schritt(dt) {
    if (flug) {
      let weg = TEMPO * dt;
      while (flug && weg > 0) {
        const p = flug.pfad[flug.i];
        const l = Math.hypot(p.x - flug.x, p.y - flug.y);
        if (l > weg) {
          flug.x += (p.x - flug.x) * weg / l;
          flug.y += (p.y - flug.y) * weg / l;
          weg = 0;
        } else {
          weg -= l; flug.x = p.x; flug.y = p.y; flug.i++;
          if (p.prall) Ton.abprall();
          if (flug.i >= flug.pfad.length) ankommen();
        }
      }
    }
    teile.forEach(function (t) {
      t.t += dt;
      if (t.t < 0 || t.art === 'platz') return;
      t.vy += (t.art === 'fall' ? 42 : 14) * dt;
      t.x += t.vx * dt; t.y += t.vy * dt;
    });
    teile = teile.filter(function (t) { return t.art === 'fall' ? t.y < B.HOEHE + 3 : t.t < (t.art === 'platz' ? 0.22 : 0.45); });
    schub = Math.max(0, schub - dt * 5);
    wackel = Math.max(0, wackel - dt);
    if (endeIn > 0) {
      endeIn -= dt;
      if (endeIn <= 0) ergebnisZeigen();
    }
  }

  // ---------- Zeichnen ----------
  function blase(f, x, y, groesserAls) {
    const r = s * (groesserAls || 1) * (bilder[f].width / (2 * s * dpr));
    ctx.drawImage(bilder[f], x0 + x * s - r, y0 + y * s - r, 2 * r, 2 * r);
  }

  function zielLinie() {
    const bahn = B.flug(st, ziel);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([0.1, s * 0.9]);
    ctx.lineWidth = Math.max(4, s * 0.3);
    ctx.strokeStyle = 'rgba(40,60,130,0.6)';
    ctx.beginPath();
    bahn.pfad.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](x0 + p.x * s, y0 + p.y * s); });
    ctx.stroke();
    ctx.setLineDash([]);
    const m = B.mitte(st, bahn.zelle.z, bahn.zelle.s);
    ctx.lineWidth = 3;
    ctx.strokeStyle = FARBEN[st.aktuell].farbe;
    ctx.beginPath(); ctx.arc(x0 + m.x * s, y0 + m.y * s, s * 0.85, 0, 2 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  function zeichnen(zeit) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!st) return;
    // Spielfeld: helle Scheibe, unten die Linie
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const ecke = Math.min(18, s);
    ctx.moveTo(x0 + ecke, y0);
    ctx.arcTo(x0 + B.BREITE * s, y0, x0 + B.BREITE * s, y0 + B.HOEHE * s, ecke);
    ctx.arcTo(x0 + B.BREITE * s, y0 + B.HOEHE * s, x0, y0 + B.HOEHE * s, ecke);
    ctx.arcTo(x0, y0 + B.HOEHE * s, x0, y0, ecke);
    ctx.arcTo(x0, y0, x0 + B.BREITE * s, y0, ecke);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    const eng = st.zeilen.length >= B.MAXREIHEN - 1;
    ctx.save();
    ctx.setLineDash([s * 0.6, s * 0.5]);
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.strokeStyle = eng ? 'rgba(230,60,80,' + (0.6 + 0.4 * Math.sin(zeit * 5)) + ')' : 'rgba(60,80,150,0.4)';
    ctx.beginPath(); ctx.moveTo(x0 + 2, y0 + B.LINIE * s); ctx.lineTo(x0 + B.BREITE * s - 2, y0 + B.LINIE * s); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, B.BREITE * s, B.HOEHE * s); ctx.clip();
    const stoss = wackel > 0 ? -Math.sin(wackel / 0.25 * Math.PI) * 0.12 : 0;
    B.blasen(st).forEach(function (b) {
      const m = B.mitte(st, b.z, b.s);
      blase(b.f, m.x, m.y - schub + stoss);
    });
    if (ziel !== null && !flug && phase === 'spiel') zielLinie();

    teile.forEach(function (t) {
      if (t.art === 'platz') {
        if (t.t < 0) { blase(t.f, t.x, t.y); return; }
        ctx.globalAlpha = Math.max(0, 1 - t.t / 0.22);
        blase(t.f, t.x, t.y, 1 + 2.2 * t.t);
      } else if (t.art === 'tropfen') {
        if (t.t < 0) return;
        ctx.globalAlpha = Math.max(0, 1 - t.t / 0.45);
        ctx.fillStyle = FARBEN[t.f].farbe;
        ctx.beginPath(); ctx.arc(x0 + t.x * s, y0 + t.y * s, s * 0.2, 0, 2 * Math.PI); ctx.fill();
      } else {
        blase(t.f, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    });

    // Nächste Blase mit Tausch-Pfeilen, aktuelle Blase auf ihrem Platz
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(x0 + TAUSCH.x * s, y0 + TAUSCH.y * s, s * 1.3, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(x0 + B.START.x * s, y0 + B.START.y * s, s * 1.3, 0, 2 * Math.PI); ctx.fill();
    pfeile((TAUSCH.x + B.START.x) / 2, B.START.y);
    if (!st.ende) {
      blase(st.naechste, TAUSCH.x, TAUSCH.y, 0.82);
      if (flug) blase(flug.f, flug.x, flug.y);
      else blase(st.aktuell, B.START.x, B.START.y);
    }
    ctx.restore();
  }

  function pfeile(x, y) {
    const px = x0 + x * s, py = y0 + y * s;
    ctx.save();
    ctx.strokeStyle = 'rgba(50,80,150,0.7)';
    ctx.lineWidth = Math.max(2, s * 0.2); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [1, -1].forEach(function (r) {
      ctx.beginPath();
      ctx.moveTo(px - r * s * 0.7, py - r * s * 0.35);
      ctx.lineTo(px + r * s * 0.7, py - r * s * 0.35);
      ctx.lineTo(px + r * s * 0.3, py - r * s * 0.7);
      ctx.stroke();
    });
    ctx.restore();
  }

  // ---------- Zielen mit Finger oder Maus ----------
  function ort(e) {
    const k = canvas.getBoundingClientRect();
    return { x: (e.clientX - k.left - x0) / s, y: (e.clientY - k.top - y0) / s };
  }
  // Nur oberhalb der Abschussstelle wird gezielt; weiter unten ist der Schuss abgebrochen.
  function winkelZu(p) {
    if (p.y > B.START.y - 1.3) return null;
    return B.begrenzen(Math.atan2(B.START.y - p.y, p.x - B.START.x));
  }
  function aufTausch(p) {
    const weit = Math.max(1.9, 30 / s);
    return Math.hypot(p.x - TAUSCH.x, p.y - TAUSCH.y) < weit || Math.hypot(p.x - B.START.x, p.y - B.START.y) < 1.4;
  }

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    Ton.wecken();
    if (finger || phase !== 'spiel' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = ort(e);
    finger = { id: e.pointerId, tausch: aufTausch(p) };
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
    ziel = finger.tausch ? null : winkelZu(p);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!finger || e.pointerId !== finger.id) return;
    const p = ort(e);
    if (finger.tausch && !aufTausch(p)) finger.tausch = false;   // vom Tauschfeld hochgezogen: zielen
    ziel = finger.tausch ? null : winkelZu(p);
  });
  canvas.addEventListener('pointerup', function (e) {
    if (!finger || e.pointerId !== finger.id) return;
    const p = ort(e), tausch = finger.tausch && aufTausch(p);
    finger = null; ziel = null;
    if (phase !== 'spiel' || flug) return;
    if (tausch) { B.tauschen(st); Ton.abprall(); return; }
    const w = winkelZu(p);
    if (w !== null) schiessen(w);
  });
  canvas.addEventListener('pointercancel', function (e) {
    if (finger && e.pointerId === finger.id) { finger = null; ziel = null; }
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---------- Startbild ----------
  // Ein Tipp auf eine Stufe startet sofort. Die zuletzt gespielte ist umrandet.
  function stufenZeigen() {
    const wahl = $('stufe-wahl');
    wahl.textContent = '';
    Object.keys(B.STUFEN).forEach(function (id) {
      const k = document.createElement('button');
      k.className = 'stufe-knopf' + (id === stufeId ? ' gewaehlt' : '');
      k.dataset.id = id;
      k.textContent = B.STUFEN[id].name;
      const klein = document.createElement('small');
      klein.textContent = B.STUFEN[id].farben + ' Farben' + (B.STUFEN[id].reihen > 7 ? ', mehr Reihen' : '');
      k.appendChild(klein);
      const best = document.createElement('small');
      best.textContent = (rekord(id) ? 'Rekord ' + rekord(id) : 'noch kein Rekord');
      k.appendChild(best);
      k.addEventListener('click', function () { stufeId = id; merken(STUFE_KEY, id); los(); });
      wahl.appendChild(k);
    });
  }

  // Bestenliste mit Namen (js/rekorde.js)
  const rekorde = window.Rekorde.neu({
    spiel: 'seifenblasen', titel: 'Seifenblasen', bereiche: Object.keys(B.STUFEN).reduce(function (b, id) { b[id] = B.STUFEN[id].name; return b; }, {}),
    text: function (w) { return w === 1 ? '1 Punkt' : w + ' Punkte'; }, min: 1, max: 999999,
    alt: function (id) { return rekord(id) ? [[rekord(id), '']] : []; },
    starten: function (id) { stufeId = id; los(); },
    da: function () { return !$('ergebnis-schirm').hidden; }
  });
  ['liste-knopf', 'e-liste-knopf'].forEach(function (k) { $(k).addEventListener('click', function () { rekorde.zeigen(stufeId); }); });

  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });

  // ---------- Hochkant-Hinweis und Schleife ----------
  let hochkant = false, letzte = 0;
  function formPruefen() {
    // Die Fensterform entscheidet: nur hochkant UND schmal kommt der Hinweis.
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    $('quer-hinweis').hidden = !hochkant;
    finger = null; ziel = null;
    groesse();
  }
  window.addEventListener('resize', formPruefen);
  window.addEventListener('orientationchange', function () { setTimeout(formPruefen, 200); });

  function bild(t) {
    const dt = letzte ? Math.min(0.05, (t - letzte) / 1000) : 0;
    letzte = t;
    if (!hochkant) { schritt(dt); zeichnen(t / 1000); }
    requestAnimationFrame(bild);
  }

  stufenZeigen();
  formPruefen();
  requestAnimationFrame(bild);
  rekorde.bereit();

  // Nur zum Prüfen am Rechner.
  window.SeifenblasenTest = {
    zustand: function () { return { st: st, phase: phase, fliegt: !!flug, ziel: ziel, masse: { s: s, x0: x0, y0: y0 } }; },
    schiessen: schiessen,
    vor: function (sek) { for (let t = 0; t < sek; t += 0.02) schritt(0.02); zeichnen(0); }
  };
})();
