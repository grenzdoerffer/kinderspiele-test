// Tic-Tac-Toe: Bildschirme und Berührungen. Regeln stehen in logik.js, Sonne und Mond in zeichen.js.
(function () {
  'use strict';
  const D = window.Dreier, T = window.Ton, Z = window.Zeichen;
  const $ = id => document.getElementById(id);
  const WER = ['sonne', 'mond'], brett = $('brett'), karten = {}, felder = [];
  document.querySelectorAll('.karte').forEach(k => { karten[k.dataset.wer] = k; });

  let phase = 'start';                 // start | spiel | ergebnis
  let z = null, stufe = 'leicht', siege = { sonne: 0, mond: 0 }, beginnt = 'sonne';
  let hinweis = null, tick = 0, letzte = 0, sperre = 0;
  const finger = new Map();            // Finger -> Feld, auf dem er begann

  document.body.insertAdjacentHTML('beforeend', Z.VERLAEUFE);
  $('titelbild').innerHTML = Z.sonne + Z.mond;
  WER.forEach(f => karten[f].querySelector('.kopf').insertAdjacentHTML('afterbegin', Z[f]));
  for (let i = 0; i < 9; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'feld'; b.dataset.feld = i;
    brett.appendChild(b); felder.push(b);
  }

  // ---------- Maße ----------
  const messer = document.createElement('div');
  messer.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);top:env(safe-area-inset-top,0px);bottom:env(safe-area-inset-bottom,0px)';
  document.body.appendChild(messer);
  function lege(e, x, y, b, h) { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = b + 'px'; e.style.height = h + 'px'; }

  function einteilen() {
    const s = messer.getBoundingClientRect(), m = (s.left + s.right) / 2;
    if (window.innerWidth > window.innerHeight) {
      const a = Math.min(s.height - 24, s.width - 2 * 148, 760), x = m - a / 2;
      lege(brett, x, s.top + (s.height - a) / 2, a, a);
      // Karten unter "Zurück" und Pause
      const kb = Math.min(230, x - s.left - 20), oben = s.top + 134, kh = Math.min(260, s.bottom - oben - 8);
      const ky = Math.max(oben, s.top + (s.height - kh) / 2);
      lege(karten.sonne, x - 10 - kb, ky, kb, kh);
      lege(karten.mond, x + a + 10, ky, kb, kh);
    } else {
      const oben = s.top + 78, kh = 160, a = Math.min(s.width - 20, s.bottom - oben - kh - 24, 760);
      const y = oben + (s.bottom - oben - kh - 24 - a) / 2, kb = Math.min(300, (s.width - 30) / 2);
      lege(brett, m - a / 2, y, a, a);
      lege(karten.sonne, m - 5 - kb, y + a + 14, kb, kh);
      lege(karten.mond, m + 5, y + a + 14, kb, kh);
    }
  }

  // ---------- Bildschirme ----------
  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: () => finger.clear(),
    weiter: () => { letzte = 0; },
    zurueck: () => zeige('start')
  });
  function zeige(neu) {
    phase = neu;
    pause.spielt(neu === 'spiel');
    $('start-schirm').hidden = neu !== 'start';
    [$('ende-knopf'), brett, karten.sonne, karten.mond].forEach(e => { e.hidden = neu === 'start'; });
    finger.clear();
    if (neu !== 'ergebnis') $('konfetti').textContent = '';
    if (neu === 'start') z = null; else einteilen();
  }
  function los() {
    T.wecken();
    z = D.neu(stufe, beginnt);
    beginnt = D.andere(beginnt);       // wer anfängt, wechselt mit jeder Runde
    hinweis = null; letzte = 0; tick = 0; sperre = 0;
    felder.forEach(b => { b.innerHTML = ''; });
    zeige('spiel'); beschrifte();
  }
  const NAME = { sonne: 'Sonne', mond: 'Mond' };
  function beschrifte() {
    const aus = phase === 'ergebnis', st = D.STUFEN[z.stufe], blass = aus || !st.zeigen ? null : D.geht(z, z.dran);
    brett.className = aus ? 'aus' : 'dran-' + z.dran;
    felder.forEach((b, i) => {
      b.classList.toggle('blass', i === blass);
      b.classList.toggle('sieg', z.linie.includes(i));
      b.classList.toggle('frei', !z.feld[i] && !aus);
      b.setAttribute('aria-label', 'Feld ' + (i + 1) + ': ' + (NAME[z.feld[i]] || 'frei'));
    });
    WER.forEach(f => {
      const k = karten[f];
      k.classList.toggle('dran', aus ? z.sieger === f : z.dran === f);
      k.querySelector('.siege').textContent = siege[f];
      k.querySelector('.lage').textContent = aus ? (z.sieger ? (z.sieger === f ? 'Gewonnen!' : 'Gut gespielt!') : 'Unentschieden')
        : z.dran === f ? 'Du bist dran' : hinweis === f ? 'Zeit vorbei' : '';
      k.querySelector('.uhr').hidden = aus || !st.zeit;
      k.querySelector('.uhr i').style.transform = 'scaleX(' + (z.dran === f && st.zeit ? Math.max(0, z.rest / st.zeit) : 1) + ')';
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
  function streue() {
    const f = ['#ffc21f', '#f47c12', '#5570ea', '#ff7eb6'];
    $('konfetti').innerHTML = Array.from({ length: 60 }, (_, i) => '<i style="left:' + (100 * Math.random()).toFixed(1) + '%;background:' + f[i % 4] +
      ';animation-delay:' + (0.8 * Math.random()).toFixed(2) + 's;animation-duration:' + (2 + 1.4 * Math.random()).toFixed(2) + 's"></i>').join('');
  }

  Object.keys(D.STUFEN).forEach(k => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stufe-knopf'; b.dataset.stufe = k;
    b.innerHTML = '<b>' + D.STUFEN[k].name + '</b><small>' + D.STUFEN[k].text + '</small>';
    b.addEventListener('click', () => { stufe = k; siege = { sonne: 0, mond: 0 }; beginnt = 'sonne'; los(); });
    $('stufen').appendChild(b);
  });
  document.querySelectorAll('.nochmal').forEach(k => k.addEventListener('click', los));
  $('ende-knopf').addEventListener('click', () => zeige('start'));

  // ---------- Spielen ----------
  const bereit = () => phase === 'spiel' && !z.ende && !pause.steht() && performance.now() >= sperre;
  function setzen(n) {
    if (!bereit()) return;
    const zug = D.setze(z, n);
    if (!zug) { T.voll(); return; }
    sperre = performance.now() + 250;  // ein Doppeltipp verbraucht nicht den Zug des anderen
    hinweis = null; tick = 0;
    if (zug.weg !== null) {
      const alt = felder[zug.weg].firstChild;
      alt.classList.add('weg'); setTimeout(() => alt.remove(), 260);
      T.weg();
    }
    felder[n].innerHTML = Z[zug.wer];
    T.setzen(zug.wer);
    if (z.ende) schluss(); else beschrifte();
  }

  // Gesetzt wird beim Loslassen. Vom Feld heruntergezogen: nichts passiert. Ein ruhender zweiter Finger stört nicht.
  const feldBei = e => { const t = document.elementFromPoint(e.clientX, e.clientY), b = t && t.closest('.feld'); return b ? +b.dataset.feld : null; };
  brett.addEventListener('pointerdown', e => {
    T.wecken();
    if (!bereit() || e.button > 0) return;
    const n = feldBei(e);
    if (n !== null) finger.set(e.pointerId, n);
  });
  window.addEventListener('pointerup', e => {
    if (!finger.has(e.pointerId)) return;
    const n = finger.get(e.pointerId);
    finger.delete(e.pointerId);
    if (feldBei(e) === n) setzen(n);
  });
  window.addEventListener('pointercancel', e => finger.delete(e.pointerId));
  window.addEventListener('blur', () => finger.clear());
  ['touchstart', 'touchmove'].forEach(a => brett.addEventListener(a, e => e.preventDefault(), { passive: false }));
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause.anhalten(); });

  // PC: Pfeile wählen, Enter setzt, Ziffernblock wie das Brett, Esc = Zurück, Leertaste = Pause (js/pause.js)
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (phase === 'start') location.href = $('menue-knopf').getAttribute('href'); else zeige('start'); return; }
    if (phase !== 'spiel') return;
    const block = /^Numpad([1-9])$/.exec(e.code), pfeil = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const jetzt = felder.indexOf(document.activeElement);
    if (block) { if (!e.repeat) { T.wecken(); const n = block[1] - 1; setzen((2 - Math.floor(n / 3)) * 3 + n % 3); } }
    else if (pfeil) {
      const x = jetzt < 0 ? 1 : (jetzt % 3 + pfeil[0] + 3) % 3, y = jetzt < 0 ? 1 : (Math.floor(jetzt / 3) + pfeil[1] + 3) % 3;
      felder[y * 3 + x].focus();
    } else if (e.key === 'Enter' && jetzt >= 0) { if (!e.repeat) { T.wecken(); setzen(jetzt); } }
    else return;
    e.preventDefault();
  });

  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = letzte ? Math.min((jetzt - letzte) / 1000, 0.05) : 0;
    letzte = jetzt;
    if (phase !== 'spiel' || pause.steht() || !D.STUFEN[z.stufe].zeit) return;
    const wer = z.dran;
    if (D.zeit(z, dt)) {
      T.vorbei(); hinweis = wer; tick = 0; finger.clear(); beschrifte();
      if (z.verpasst >= 2) { z.verpasst = 0; pause.anhalten(); }   // niemand spielt mehr
      return;
    }
    const s = Math.ceil(z.rest);
    if (s <= 2 && s !== tick) T.tick();
    tick = s;
    karten[wer].querySelector('.uhr i').style.transform = 'scaleX(' + z.rest / D.STUFEN[z.stufe].zeit + ')';
  }

  const neuMessen = () => { finger.clear(); if (phase !== 'start') einteilen(); };
  window.addEventListener('resize', neuMessen);
  window.addEventListener('pageshow', () => { letzte = 0; neuMessen(); });
  zeige('start');
  requestAnimationFrame(bild);

  // Nur zum Prüfen
  window.DreierTest = { phase: () => phase, zustand: () => z };
})();
