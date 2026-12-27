// Ballduell: Bildschirme, Berührungen und Zeichnung. Regeln stehen in logik.js.
(function () {
  'use strict';
  const D = window.Duell, T = window.Ton;
  const $ = id => document.getElementById(id);
  const SEITEN = ['links', 'rechts'];
  const FARBE = { links: '#e8552f', rechts: '#2563d9' };
  const SPEICHER = 'kinderspiele.ballduell.';
  const buehne = $('buehne'), g = buehne.getContext('2d');
  const schirme = { start: $('start-schirm'), ergebnis: $('ergebnis-schirm') };
  const zurueckZiel = $('menue-knopf').getAttribute('href');

  let phase = 'start';            // start | spiel | ergebnis
  let z = null;                   // Zustand aus logik.js
  let breitePx = 0, hoehePx = 0, mass = 1;   // mass: Pixel je Feldeinheit
  let letzte = 0, blitz = { links: 0, rechts: 0 }, meldung = null;
  const finger = new Map();       // pointerId -> { seite, y, anker, bewegt }
  const fuehrt = { links: null, rechts: null };

  const lies = (k, ersatz) => { try { return localStorage.getItem(SPEICHER + k) || ersatz; } catch (e) { return ersatz; } };
  const merke = (k, w) => { try { localStorage.setItem(SPEICHER + k, w); } catch (e) { } };
  const stufe = {};
  SEITEN.forEach(s => { const w = lies('stufe.' + s, 'leicht'); stufe[s] = D.STUFEN[w] ? w : 'leicht'; });
  const rekord = () => parseInt(lies('ballwechsel', '0'), 10) || 0;

  // ---------- Maße ----------
  const sicher = (() => {
    const e = document.createElement('div');
    e.style.cssText = 'position:fixed;visibility:hidden;left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);top:0;height:0';
    document.body.appendChild(e);
    return () => { const r = e.getBoundingClientRect(); return Math.max(r.left, window.innerWidth - r.right, 0); };
  })();
  // Die Schläger sitzen weit innen (die Hand bleibt außen) und nie unter dem Zurück-Knopf
  function randPx() { return Math.max(breitePx * 0.15, sicher() + 10 + 112 + 14); }

  function groesse() {
    breitePx = window.innerWidth; hoehePx = window.innerHeight;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    buehne.width = Math.round(breitePx * d); buehne.height = Math.round(hoehePx * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    mass = hoehePx / 100;
    if (z && breitePx > hoehePx) D.andereBreite(z, breitePx / mass, randPx() / mass);
    $('quer-hinweis').hidden = breitePx >= hoehePx;
    finger.clear(); fuehrt.links = fuehrt.rechts = null;
    zeichne();
  }

  // ---------- Bildschirme ----------
  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: () => { finger.clear(); fuehrt.links = fuehrt.rechts = null; },
    weiter: () => { letzte = 0; },
    zurueck: () => zeige('start'),
    vorzaehlen: 3                 // beide sollen die Hände wieder am Schläger haben
  });
  function zeige(neu) {
    phase = neu;
    pause.spielt(neu === 'spiel');
    schirme.start.hidden = neu !== 'start';
    schirme.ergebnis.hidden = neu !== 'ergebnis';
    $('ende-knopf').hidden = neu !== 'spiel';
    finger.clear(); fuehrt.links = fuehrt.rechts = null;
    if (neu === 'start') { z = null; const r = rekord(); $('rekord').textContent = r ? 'Längster Ballwechsel: ' + r : 'Längster Ballwechsel: noch kein Rekord'; }
    zeichne();
  }

  function los() {
    T.wecken();
    z = D.neu({ breite: breitePx / mass, rand: randPx() / mass, links: stufe.links, rechts: stufe.rechts });
    meldung = null; blitz = { links: 0, rechts: 0 }; letzte = 0;
    zeige('spiel');
  }

  function schluss() {
    const neuerRekord = z.laengster > rekord();
    if (neuerRekord) merke('ballwechsel', z.laengster);
    schirme.ergebnis.querySelectorAll('.platz').forEach(p => {
      const s = p.dataset.seite;
      p.querySelector('.urteil').textContent = z.sieger === s ? 'Gewonnen!' : 'Gut gespielt!';
      p.querySelector('.stand').textContent = z.punkte[s] + ' : ' + z.punkte[D.andere(s)];
      p.querySelector('.wechsel').textContent = (neuerRekord ? 'Neuer Rekord! ' : 'Längster Ballwechsel: ') + (neuerRekord ? z.laengster + ' Schläge' : z.laengster);
    });
    // "Nochmal" erst nach einem Augenblick, damit ein noch ziehender Finger nichts auslöst
    const knoepfe = schirme.ergebnis.querySelectorAll('.nochmal');
    knoepfe.forEach(k => { k.disabled = true; });
    setTimeout(() => knoepfe.forEach(k => { k.disabled = false; }), 900);
    zeige('ergebnis');
  }

  document.querySelectorAll('#start-schirm .platz').forEach(p => {
    const s = p.dataset.seite, box = p.querySelector('.stufen');
    Object.keys(D.STUFEN).forEach(k => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'stufe-knopf'; b.dataset.stufe = k; b.textContent = D.STUFEN[k].name;
      b.classList.toggle('gewaehlt', stufe[s] === k);
      b.addEventListener('click', () => {
        T.wecken();
        stufe[s] = k; merke('stufe.' + s, k);
        box.querySelectorAll('button').forEach(e => e.classList.toggle('gewaehlt', e === b));
      });
      box.appendChild(b);
    });
  });
  $('start-knopf').addEventListener('click', los);
  schirme.ergebnis.querySelectorAll('.nochmal').forEach(k => k.addEventListener('click', los));
  $('zurueck-knopf').addEventListener('click', () => zeige('start'));
  $('quer-zurueck').addEventListener('click', () => { if (phase === 'start') location.href = zurueckZiel; else zeige('start'); });

  // Zurück im laufenden Spiel: nur ein kurzer, ruhiger Tipp auf den Knopf selbst zählt. Ein Finger, der beim
  // Ziehen dort vorbeikommt oder auf dem Knopf liegen bleibt, und ein Tipp mitten im Ziehen derselben Seite
  // lösen nichts aus.
  (function () {
    const k = $('ende-knopf');
    let tipp = null;
    k.addEventListener('pointerdown', e => {
      const chef = finger.get(fuehrt.links);
      tipp = chef && e.timeStamp - chef.bewegt < 400 ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp };
    });
    k.addEventListener('click', e => {
      const ok = e.detail === 0 ||    // Tastatur
        (tipp && Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) < 16 && e.timeStamp - tipp.t < 700);
      tipp = null;
      if (ok) zeige('start');
    });
    k.addEventListener('pointercancel', () => { tipp = null; });
  })();

  // ---------- Berührungen ----------
  // Jede Bildschirmhälfte hat höchstens einen führenden Finger. Ein weiterer Finger oder Handballen übernimmt
  // erst, wenn er sich deutlich bewegt und der führende Finger gerade stillhält.
  const SCHWELLE = 12, STILL = 150;
  const nachFeld = y => y / mass;

  function beginn(e) {
    T.wecken();
    if (phase !== 'spiel' || !z || e.target !== buehne) return;
    e.preventDefault();
    const seite = e.clientX < breitePx / 2 ? 'links' : 'rechts';
    finger.set(e.pointerId, { seite: seite, y: e.clientY, anker: e.clientY, bewegt: e.timeStamp });
    if (fuehrt[seite] === null) { fuehrt[seite] = e.pointerId; D.setze(z, seite, nachFeld(e.clientY)); }
  }
  function zug(e) {
    const f = finger.get(e.pointerId);
    if (!f || phase !== 'spiel' || !z) return;
    const vorher = f.y;
    f.y = e.clientY;
    if (fuehrt[f.seite] !== e.pointerId) {
      const chef = finger.get(fuehrt[f.seite]);
      if (Math.abs(f.y - f.anker) < SCHWELLE || (chef && e.timeStamp - chef.bewegt < STILL)) return;
      fuehrt[f.seite] = e.pointerId;
    }
    if (Math.abs(f.y - vorher) > 0.5) f.bewegt = e.timeStamp;
    D.setze(z, f.seite, nachFeld(f.y));
  }
  function ende(e) {
    const f = finger.get(e.pointerId);
    if (!f) return;
    finger.delete(e.pointerId);
    if (fuehrt[f.seite] !== e.pointerId) return;
    fuehrt[f.seite] = null;
    // Übrig gebliebene Finger dieser Seite fangen neu an: Der Schläger springt nicht zu einem ruhenden Ballen
    finger.forEach(a => { if (a.seite === f.seite) a.anker = a.y; });
  }
  window.addEventListener('pointerdown', beginn, { passive: false });
  window.addEventListener('pointermove', zug, { passive: true });
  window.addEventListener('pointerup', ende);
  window.addEventListener('pointercancel', ende);
  window.addEventListener('blur', () => { finger.clear(); fuehrt.links = fuehrt.rechts = null; });
  // iOS: kein Wischen, Zoomen oder Lupe auf der Spielfläche
  ['touchstart', 'touchmove'].forEach(a => buehne.addEventListener(a, e => e.preventDefault(), { passive: false }));
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- Zeichnung ----------
  function rund(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  // Text, der vom Spieler dieser Seite aus aufrecht steht
  function gedreht(text, seite, x, y, groessePx, farbe) {
    g.save();
    g.translate(x, y); g.rotate(seite === 'links' ? Math.PI / 2 : -Math.PI / 2);
    g.font = '900 ' + Math.round(groessePx) + 'px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = groessePx * 0.16; g.strokeStyle = '#fff';
    g.strokeText(text, 0, 0, hoehePx * 0.92);
    g.fillStyle = farbe; g.fillText(text, 0, 0, hoehePx * 0.92);
    g.restore();
  }

  function zeichne() {
    const w = breitePx, h = hoehePx;
    g.fillStyle = '#ffe1d6'; g.fillRect(0, 0, w / 2, h);
    g.fillStyle = '#dbe8ff'; g.fillRect(w / 2, 0, w / 2, h);
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(6, h * 0.014);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, h * 0.17, 0, Math.PI * 2); g.stroke();
    if (!z) return;

    const klein = Math.min(h, w * 0.6);
    SEITEN.forEach(s => {
      const punkteX = s === 'links' ? w * 0.36 : w * 0.64;
      gedreht(z.punkte[s] + ' : ' + z.punkte[D.andere(s)], s, punkteX, h / 2, klein * 0.13, FARBE[s]);

      const x = D.mitteX(z, s) * mass, halb = D.halb(z, s) * mass, b = D.WERTE.breit * mass, y = z.y[s] * mass;
      g.fillStyle = 'rgba(58,42,99,0.18)'; rund(x - b / 2 + 2, y - halb + 5, b, halb * 2, b / 2); g.fill();
      g.fillStyle = FARBE[s]; rund(x - b / 2, y - halb, b, halb * 2, b / 2); g.fill();
      g.lineWidth = blitz[s] > 0 ? 6 : 3; g.strokeStyle = '#fff'; g.stroke();
    });

    if (z.phase !== 'pause' && z.phase !== 'ende') {
      const x = z.ball.x * mass, y = z.ball.y * mass, r = D.WERTE.radius * mass;
      g.fillStyle = 'rgba(58,42,99,0.2)'; g.beginPath(); g.arc(x + 3, y + 5, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffc61a'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#3a2a63'; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.32, y - r * 0.34, r * 0.26, 0, Math.PI * 2); g.fill();
    }

    const anfang = z.punkte.links + z.punkte.rechts === 0 && z.phase === 'warten';
    SEITEN.forEach(s => {
      const x = s === 'links' ? w * 0.25 : w * 0.75;
      if (anfang) gedreht('Zieh hoch und runter!', s, x, h / 2, klein * 0.055, '#3a2a63');
      else if (z.phase === 'pause' && meldung) gedreht(meldung === s ? 'Punkt für dich!' : 'Gleich nochmal!', s, x, h / 2, klein * 0.07, meldung === s ? FARBE[s] : '#3a2a63');
    });
  }

  // ---------- Ablauf ----------
  function ereignisse() {
    z.ereignisse.forEach(e => {
      if (e.art === 'schlag') { blitz[e.seite] = 0.15; T.schlag(e.seite); }
      else if (e.art === 'bande') T.bande();
      else if (e.art === 'punkt') { meldung = e.seite; if (z.phase !== 'ende') T.punkt(); }
      else if (e.art === 'sieg') T.sieg();
    });
    z.ereignisse.length = 0;
  }

  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = letzte ? Math.min((jetzt - letzte) / 1000, 0.05) : 0;
    letzte = jetzt;
    if (phase !== 'spiel' || !z || breitePx < hoehePx || pause.steht()) return;
    D.weiter(z, dt);
    SEITEN.forEach(s => { blitz[s] = Math.max(0, blitz[s] - dt); });
    ereignisse();
    zeichne();
    if (z.phase === 'ende') schluss();
  }

  window.addEventListener('resize', groesse);
  window.addEventListener('pageshow', () => { letzte = 0; groesse(); });
  groesse();
  zeige('start');
  requestAnimationFrame(bild);

  // Nur zum Prüfen
  window.DuellTest = { phase: () => phase, zustand: () => z, mass: () => mass, finger: () => finger.size, fuehrt: () => fuehrt };
})();
