// Vier Ballons: Bildschirme, Berührungen und Zeichnung. Regeln stehen in logik.js.
(function () {
  'use strict';
  const V = window.Vier, T = window.Ton;
  const $ = id => document.getElementById(id);
  const FARBE = { rot: ['#ff8a5c', '#e8552f', '#b9360f'], blau: ['#6fa2ff', '#2563d9', '#143f9c'] };
  const buehne = $('buehne'), g = buehne.getContext('2d');
  const karten = {};
  document.querySelectorAll('.karte').forEach(k => { karten[k.dataset.farbe] = k; });

  let phase = 'start';                 // start | spiel | ergebnis
  let z = null, stufe = 'mittel';
  let siege = { rot: 0, blau: 0 }, beginnt = 'rot';
  let w = 0, h = 0, dichte = 1;
  let feld = { x: 0, y: 0, c: 0 };     // linke obere Ecke der Röhren und Kantenlänge eines Felds
  let wahl = null, finger = null;      // gewählte Röhre; Finger, der sie gerade wählt
  let flug = null;                     // steigender Ballon { zug, t, dauer }
  let stupser = null;                  // eben angekommener Ballon { zug, t }
  let gefahr = [], konfetti = [], hinweis = null, tick = 0;
  let uhr = 0, letzte = 0, hintergrund = null, ballon = {};

  // ---------- Maße ----------
  const sicher = (() => {
    const e = document.createElement('div');
    e.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);top:env(safe-area-inset-top,0px);bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(e);
    return () => { const r = e.getBoundingClientRect(); return { l: r.left, o: r.top, r: r.right, u: r.bottom }; };
  })();
  const DACH = 0.34;                   // Höhe des Dachs über den Röhren, in Feldern
  const UNTEN = 1.12;                  // Platz für den wartenden Ballon

  function einteilen() {
    const s = sicher(), sp = z ? z.spalten : 7, re = z ? z.reihen : 6, hoch = re + DACH + UNTEN;
    if (w > h) {
      const seite = 138;               // links und rechts mindestens so breit wie "Zurück"
      const c = Math.min((s.u - s.o - 12) / hoch, (s.r - s.l - 2 * seite - 12) / sp);
      const bw = c * sp;
      feld = { c: c, x: (s.l + s.r - bw) / 2, y: s.o + (s.u - s.o - c * hoch) / 2 + c * DACH };
      const kb = Math.min(230, feld.x - s.l - 20), oben = s.o + 134, kh = Math.min(260, s.u - oben - 8);
      const ky = Math.max(oben, s.o + (s.u - s.o - kh) / 2);
      lege(karten.rot, feld.x - 10 - kb, ky, kb, kh);
      lege(karten.blau, feld.x + bw + 10, ky, kb, kh);
    } else {
      const oben = s.o + 78, kh = 152;
      const c = Math.min((s.r - s.l - 20) / sp, (s.u - oben - kh - 20) / hoch);
      const bw = c * sp, rest = s.u - oben - kh - 20 - c * hoch;
      feld = { c: c, x: (s.l + s.r - bw) / 2, y: oben + rest / 2 + c * DACH };
      const kb = Math.min(300, (s.r - s.l - 30) / 2), ky = feld.y + c * (re + UNTEN) + 10, m = (s.l + s.r) / 2;
      lege(karten.rot, m - 5 - kb, ky, kb, kh);
      lege(karten.blau, m + 5, ky, kb, kh);
    }
  }
  function lege(k, x, y, b, ho) { k.style.left = x + 'px'; k.style.top = y + 'px'; k.style.width = b + 'px'; k.style.height = ho + 'px'; }

  function groesse() {
    w = window.innerWidth; h = window.innerHeight;
    dichte = Math.min(window.devicePixelRatio || 1, 2);
    buehne.width = Math.round(w * dichte); buehne.height = Math.round(h * dichte);
    loslassen();
    aufbauen();
  }
  function aufbauen() {
    einteilen();
    hintergrund = himmel();
    ballon = { rot: ballonBild('rot', feld.c), blau: ballonBild('blau', feld.c) };
    zeichne();
  }

  // ---------- Vorgezeichnete Bilder ----------
  function leinwand(b, ho) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(b * dichte); c.height = Math.ceil(ho * dichte);
    const k = c.getContext('2d'); k.scale(dichte, dichte);
    return [c, k];
  }
  function rund(k, x, y, b, ho, r) {
    k.beginPath(); k.moveTo(x + r, y);
    k.arcTo(x + b, y, x + b, y + ho, r); k.arcTo(x + b, y + ho, x, y + ho, r);
    k.arcTo(x, y + ho, x, y, r); k.arcTo(x, y, x + b, y, r); k.closePath();
  }
  function wolke(k, x, y, r) {
    k.beginPath();
    [[-1.3, 0.15, 0.6], [-0.5, -0.25, 0.85], [0.45, -0.1, 0.75], [1.2, 0.2, 0.55]].forEach(p => { k.moveTo(x + p[0] * r + p[2] * r, y + p[1] * r); k.arc(x + p[0] * r, y + p[1] * r, p[2] * r, 0, 7); });
    k.fill();
  }
  function himmel() {
    const [c, k] = leinwand(w, h), v = k.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, '#a9dcfa'); v.addColorStop(0.65, '#dff1fb'); v.addColorStop(1, '#fff0dc');
    k.fillStyle = v; k.fillRect(0, 0, w, h);
    k.fillStyle = 'rgba(255,255,255,0.6)';
    const r = Math.min(w, h) * 0.09;
    wolke(k, w * 0.12, h * 0.86, r); wolke(k, w * 0.9, h * 0.12, r * 0.9); wolke(k, w * 0.86, h * 0.9, r * 1.2); wolke(k, w * 0.3, h * 0.2, r * 0.7);
    if (z) roehren(k);
    return c;
  }
  // Glasröhren unter einem Dach: oben zu, unten offen
  function roehren(k) {
    const c = feld.c, x = feld.x, y = feld.y, hoch = c * z.reihen;
    for (let s = 0; s < z.spalten; s++) {
      const rx = x + s * c + c * 0.03, rb = c * 0.94;
      k.fillStyle = 'rgba(255,255,255,0.55)';
      k.beginPath(); k.moveTo(rx, y + hoch); k.lineTo(rx, y + rb * 0.4); k.arcTo(rx, y, rx + rb / 2, y, rb * 0.4);
      k.arcTo(rx + rb, y, rx + rb, y + rb, rb * 0.4); k.lineTo(rx + rb, y + hoch); k.closePath(); k.fill();
      k.lineWidth = Math.max(1.5, c * 0.035); k.strokeStyle = 'rgba(122,79,208,0.42)';
      k.beginPath(); k.moveTo(rx, y); k.lineTo(rx, y + hoch); k.moveTo(rx + rb, y); k.lineTo(rx + rb, y + hoch); k.stroke();
      k.fillStyle = 'rgba(122,79,208,0.12)';
      for (let r = 0; r < z.reihen; r++) { k.beginPath(); k.arc(x + (s + 0.5) * c, y + (r + 0.5) * c, c * 0.15, 0, 7); k.fill(); }
    }
    k.fillStyle = '#7a4fd0'; rund(k, x - c * 0.08, y - c * (DACH - 0.04), c * (z.spalten + 0.16), c * (DACH + 0.02), c * 0.15); k.fill();
    k.fillStyle = 'rgba(255,255,255,0.28)'; rund(k, x + c * 0.08, y - c * (DACH - 0.1), c * (z.spalten - 0.16), c * 0.07, c * 0.035); k.fill();
  }
  // Rot trägt ein Herz, Blau einen Stern: auch ohne Farbe zu unterscheiden. Das Bild ist 1,4 Felder hoch (Schnur).
  function ballonBild(farbe, c) {
    const [b, k] = leinwand(c, c * 1.4), f = FARBE[farbe], m = c / 2, y = c * 0.46, rx = c * 0.4, ry = c * 0.43;
    k.strokeStyle = 'rgba(58,42,99,0.55)'; k.lineWidth = Math.max(1, c * 0.025);
    k.beginPath(); k.moveTo(m, c * 0.94); k.bezierCurveTo(m + c * 0.14, c * 1.05, m - c * 0.14, c * 1.18, m, c * 1.32); k.stroke();
    k.fillStyle = f[2]; k.beginPath(); k.moveTo(m, c * 0.86); k.lineTo(m - c * 0.07, c * 0.965); k.lineTo(m + c * 0.07, c * 0.965); k.closePath(); k.fill();
    const v = k.createRadialGradient(m - rx * 0.35, y - ry * 0.4, c * 0.03, m, y, ry * 1.1);
    v.addColorStop(0, f[0]); v.addColorStop(0.55, f[1]); v.addColorStop(1, f[2]);
    k.fillStyle = v; k.beginPath(); k.ellipse(m, y, rx, ry, 0, 0, 7); k.fill();
    k.fillStyle = 'rgba(255,255,255,0.92)'; k.beginPath();
    const q = c * 0.165;
    if (farbe === 'rot') {
      k.moveTo(m, y + q * 1.15);
      k.bezierCurveTo(m - q * 2, y - q * 0.1, m - q * 0.95, y - q * 1.55, m, y - q * 0.5);
      k.bezierCurveTo(m + q * 0.95, y - q * 1.55, m + q * 2, y - q * 0.1, m, y + q * 1.15);
    } else for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? q * 0.58 : q * 1.25;
      k[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    k.closePath(); k.fill();
    k.fillStyle = 'rgba(255,255,255,0.55)'; k.beginPath(); k.ellipse(m - rx * 0.48, y - ry * 0.55, c * 0.055, c * 0.1, 0.6, 0, 7); k.fill();
    return b;
  }
  const male = (farbe, x, y, c) => g.drawImage(ballon[farbe], x, y, c || feld.c, (c || feld.c) * 1.4);

  // ---------- Bildschirme ----------
  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: loslassen,
    weiter: () => { letzte = 0; },
    zurueck: () => zeige('start')
  });
  function zeige(neu) {
    phase = neu;
    pause.spielt(neu === 'spiel');
    $('start-schirm').hidden = neu !== 'start';
    $('ende-knopf').hidden = neu === 'start';
    ['rot', 'blau'].forEach(f => { karten[f].hidden = neu === 'start'; });
    loslassen();
    if (neu === 'start') { z = null; konfetti = []; if (w) aufbauen(); }
  }
  function los() {
    T.wecken();
    z = V.neu(stufe, beginnt);
    beginnt = V.andere(beginnt);       // wer anfängt, wechselt mit jeder Runde
    wahl = flug = stupser = hinweis = null; gefahr = []; konfetti = []; letzte = 0; tick = 0;
    zeige('spiel'); aufbauen(); beschrifte();
  }
  function beschrifte() {
    ['rot', 'blau'].forEach(f => {
      const k = karten[f], aus = phase === 'ergebnis';
      k.classList.toggle('dran', aus ? z.sieger === f : z.dran === f);
      k.querySelector('.siege').textContent = siege[f];
      k.querySelector('.lage').textContent = aus ? (z.sieger ? (z.sieger === f ? 'Gewonnen!' : 'Gut gespielt!') : 'Unentschieden')
        : z.dran === f ? 'Du bist dran' : hinweis === f ? 'Zeit vorbei' : '';
      k.querySelector('.uhr').hidden = aus || !V.STUFEN[z.stufe].zeit;
      k.querySelector('.uhr i').style.transform = 'scaleX(' + (z.dran === f ? Math.max(0, z.rest / V.STUFEN[z.stufe].zeit) : 1) + ')';
      k.querySelector('.nochmal').hidden = !aus;
    });
  }
  function schluss() {
    if (z.sieger) { siege[z.sieger]++; T.sieg(); streue(); } else T.gleich();
    zeige('ergebnis'); beschrifte();
    // "Nochmal" erst nach einem Augenblick, damit ein schneller zweiter Tipp nichts auslöst
    const runde = z, knoepfe = document.querySelectorAll('.nochmal');
    knoepfe.forEach(k => { k.disabled = true; });
    setTimeout(() => { if (z === runde) knoepfe.forEach(k => { k.disabled = false; }); }, 900);
  }

  Object.keys(V.STUFEN).forEach(k => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stufe-knopf'; b.dataset.stufe = k;
    b.innerHTML = '<b>' + V.STUFEN[k].name + '</b><small>' + V.STUFEN[k].text + '</small>';
    b.addEventListener('click', () => { stufe = k; siege = { rot: 0, blau: 0 }; beginnt = 'rot'; los(); });
    $('stufen').appendChild(b);
  });
  document.querySelectorAll('.nochmal').forEach(k => k.addEventListener('click', los));
  $('ende-knopf').addEventListener('click', () => zeige('start'));

  // ---------- Spielen ----------
  const bereit = () => phase === 'spiel' && z && !z.ende && !flug && !pause.steht();
  function steigen(s) {
    if (!bereit()) return;
    const zug = V.setze(z, s);
    if (!zug) { T.voll(); return; }
    const weit = z.reihen - zug.reihe;
    flug = { zug: zug, t: 0, dauer: 0.22 + 0.05 * weit };
    hinweis = null; gefahr = []; tick = 0;
    T.steigen(zug.farbe, flug.dauer);
    if (!z.ende) beschrifte();
  }
  function angekommen() {
    T.anstossen(flug.zug.farbe);
    stupser = { zug: flug.zug, t: 0 }; flug = null;
    if (z.ende) return schluss();
    if (V.STUFEN[z.stufe].warnen) gefahr = V.gefahr(z);
  }

  // Finger auf eine Röhre: Sie leuchtet. Beim Loslassen steigt der Ballon. Neben das Feld gezogen: nichts passiert.
  function loslassen() { finger = null; wahl = null; }
  function roehreBei(x, y) {
    const s = Math.floor((x - feld.x) / feld.c);
    return z && s >= 0 && s < z.spalten && y > feld.y - feld.c * 0.5 && y < feld.y + feld.c * (z.reihen + UNTEN) ? s : null;
  }
  buehne.addEventListener('pointerdown', e => {
    T.wecken();
    if (!bereit() || finger !== null || e.button > 0) return;
    const s = roehreBei(e.clientX, e.clientY);
    if (s === null) return;
    e.preventDefault(); finger = e.pointerId; wahl = s;
  });
  window.addEventListener('pointermove', e => {
    if (e.pointerId === finger || (finger === null && e.pointerType === 'mouse' && bereit())) wahl = roehreBei(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', e => {
    if (e.pointerId !== finger) return;
    const s = roehreBei(e.clientX, e.clientY);
    finger = null;
    if (e.pointerType !== 'mouse') wahl = null;
    if (s !== null) steigen(s);
  });
  window.addEventListener('pointercancel', e => { if (e.pointerId === finger) loslassen(); });
  window.addEventListener('blur', loslassen);
  ['touchstart', 'touchmove'].forEach(a => buehne.addEventListener(a, e => e.preventDefault(), { passive: false }));
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause.anhalten(); });

  // PC: Pfeile wählen, Pfeil hoch oder Enter lässt steigen, Zahlen direkt, Esc = Zurück, Leertaste = Pause (js/pause.js)
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (phase === 'start') location.href = $('menue-knopf').getAttribute('href'); else zeige('start'); return; }
    if (phase !== 'spiel' || e.repeat && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    T.wecken();
    const n = z.spalten;
    if (e.key === 'ArrowLeft') wahl = wahl === null ? Math.floor((n - 1) / 2) : (wahl + n - 1) % n;
    else if (e.key === 'ArrowRight') wahl = wahl === null ? Math.floor(n / 2) : (wahl + 1) % n;
    else if (e.key === 'ArrowUp' || e.key === 'Enter') { if (wahl === null) wahl = Math.floor(n / 2); else steigen(wahl); }
    else if (e.key >= '1' && e.key <= String(n)) steigen(+e.key - 1);
    else return;
    e.preventDefault();
  });

  // ---------- Zeichnung ----------
  function streue() {
    for (let i = 0; i < 70; i++) konfetti.push({ x: w * Math.random(), y: -20 - h * 0.5 * Math.random(), v: h * (0.35 + 0.3 * Math.random()), a: 6 * Math.random(),
      f: ['#ffc61a', '#7a4fd0', '#2fbf71', FARBE[z.sieger][1]][i % 4] });
  }
  function zeichne() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(hintergrund, 0, 0);
    g.setTransform(dichte, 0, 0, dichte, 0, 0);
    if (!z) {                          // Startbild: ein paar Ballons schweben am Rand
      const c = Math.min(w, h) * 0.17;
      const platz = w > h && h > 600 ? [[0.05, 0.42, 'rot'], [0.12, 0.8, 'blau'], [0.88, 0.28, 'blau'], [0.94, 0.62, 'rot']]
        : w > h ? [[0.92, 0.17, 'blau']] : [[0.72, 0.09, 'rot'], [0.88, 0.13, 'blau']];
      platz.forEach((p, i) =>
        male(p[2], w * p[0] - c / 2, h * p[1] - c / 2 + Math.sin(uhr * 1.3 + i * 1.7) * c * 0.1, c));
      return;
    }
    const c = feld.c, X = s => feld.x + s * c, Y = r => feld.y + r * c, ruhig = phase === 'spiel';
    if (ruhig && wahl !== null && !flug) {
      const geht = V.frei(z, wahl);
      g.fillStyle = !geht ? 'rgba(58,42,99,0.16)' : z.dran === 'rot' ? 'rgba(232,85,47,0.24)' : 'rgba(37,99,217,0.22)';
      g.fillRect(X(wahl) + c * 0.03, Y(0), c * 0.94, c * z.reihen);
      if (geht) { g.globalAlpha = 0.4; male(z.dran, X(wahl), Y(z.feld[wahl].length)); g.globalAlpha = 1; }
    }
    // Von unten nach oben, damit die Schnur hinter dem nächsten Ballon verschwindet
    const inLinie = (s, r) => z.linie.some(f => f[0] === s && f[1] === r);
    for (let r = 0; r < z.reihen; r++) for (let s = 0; s < z.spalten; s++) {
      const f = z.feld[s][r];
      if (!f || (flug && flug.zug.spalte === s && flug.zug.reihe === r)) continue;
      let y = Y(r);
      if (stupser && stupser.zug.spalte === s && stupser.zug.reihe === r) y += Math.sin(stupser.t * 18) * Math.exp(-stupser.t * 8) * c * 0.12;
      if (!ruhig && z.sieger) {
        if (inLinie(s, r)) continue;
        g.globalAlpha = 0.32;
      }
      male(f, X(s), y); g.globalAlpha = 1;
    }
    if (!ruhig) z.linie.forEach(([s, r], i) => {
      const gr = c * (1.04 + 0.07 * Math.sin(uhr * 5 - i * 0.6));
      g.strokeStyle = '#ffc61a'; g.lineWidth = c * 0.08;
      g.beginPath(); g.arc(X(s) + c / 2, Y(r) + c * 0.47, c * 0.47, 0, 7); g.stroke();
      male(z.sieger, X(s) + (c - gr) / 2, Y(r) + (c - gr) / 2, gr);
    });
    if (ruhig && !flug && z.letzter) {
      g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, c * 0.05);
      g.beginPath(); g.ellipse(X(z.letzter.spalte) + c / 2, Y(z.letzter.reihe) + c * 0.46, c * 0.42, c * 0.45, 0, 0, 7); g.stroke();
    }
    if (ruhig) gefahr.forEach(f => {   // gewinnt hier jemand sofort? Beide Farben: zwei Ringe
      g.strokeStyle = FARBE[f.farbe][1]; g.lineWidth = c * 0.07; g.globalAlpha = 0.65 + 0.35 * Math.sin(uhr * 5);
      g.beginPath(); g.arc(X(f.spalte) + c / 2, Y(f.reihe) + c / 2, c * (f.farbe === 'rot' ? 0.38 : 0.28), 0, 7); g.stroke(); g.globalAlpha = 1;
    });
    if (flug) {
      const t = Math.min(1, flug.t / flug.dauer), weg = 1 - (1 - t) * (1 - t), von = Y(z.reihen) + c * 0.06, nach = Y(flug.zug.reihe);
      male(flug.zug.farbe, X(flug.zug.spalte), von + (nach - von) * weg);
    } else if (ruhig) {                // wartender Ballon unter der gewählten Röhre, sonst in der Mitte
      const s = wahl !== null ? wahl : (z.spalten - 1) / 2;
      male(z.dran, X(s), Y(z.reihen) + c * (0.08 + 0.03 * Math.sin(uhr * 3)));
    }
    konfetti.forEach(p => { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.f; g.fillRect(-5, -8, 10, 16); g.restore(); });
  }

  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = letzte ? Math.min((jetzt - letzte) / 1000, 0.05) : 0;
    letzte = jetzt;
    if (pause.steht()) return;
    uhr += dt;
    konfetti.forEach(p => { p.y += p.v * dt; p.a += dt * 3; });
    konfetti = konfetti.filter(p => p.y < h + 20);
    if (stupser && (stupser.t += dt) > 0.7) stupser = null;
    if (flug) { flug.t += dt; if (flug.t >= flug.dauer) angekommen(); }
    else if (phase === 'spiel' && V.STUFEN[z.stufe].zeit) {
      const wer = z.dran;
      if (V.zeit(z, dt)) {
        T.vorbei(); hinweis = wer; loslassen(); beschrifte();
        if (z.verpasst >= 2) { z.verpasst = 0; pause.anhalten(); }   // niemand spielt mehr
      } else {
        const s = Math.ceil(z.rest);
        if (s <= 3 && s !== tick) T.tick();
        tick = s;
        karten[wer].querySelector('.uhr i').style.transform = 'scaleX(' + z.rest / V.STUFEN[z.stufe].zeit + ')';
      }
    }
    zeichne();
  }

  window.addEventListener('resize', groesse);
  window.addEventListener('pageshow', () => { letzte = 0; groesse(); });
  zeige('start');
  groesse();
  requestAnimationFrame(bild);

  // Nur zum Prüfen
  window.VierTest = { phase: () => phase, zustand: () => z, feld: () => feld, wahl: () => wahl, ballonBild: ballonBild };
})();
