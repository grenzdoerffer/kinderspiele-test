// Oberflaeche der Frechdachse: Bildschirme, Beruehrungen, Anzeige, Bildschleife.
// Alle Regeln, Punkte und Zeiten stehen in logik.js.
(function () {
  'use strict';
  const L = window.FrechdachseLogik, V = L.VERSTECKE, B = window.Bilder, Ton = window.Ton;
  const $ = id => document.getElementById(id);
  const buehne = $('buehne'), c = buehne.getContext('2d');
  const hinten = document.createElement('canvas');
  const STUFEN = [['mittel', 'Leicht'], ['schwer', 'Mittel'], ['meister', 'Schwer']];   // Kennungen hängen an den Rekorden, nie ändern
  const PRAE = 'kinderspiele.frechdachse.';
  const FLUG = 120;   // ms, nur Anzeige

  let phase = 'laden';                      // laden | start | spiel | pause | ergebnis
  let geladen = false;
  const posen = new Map();                  // je Figur: 'frech' oder 'guckt', bleibt gleich
  let stufe = 'mittel', s = null;
  let sicht = { w: 1, h: 1, dpr: 1, m: 1, ox: 0, oy: 0 };
  let uhr = 0, letzte = null, wackel = 0;
  let baelle = [], spritzer = [], texte = [];
  const flocken = [];
  for (let i = 0; i < 90; i++) flocken.push({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, r: 1 + Math.random() * 2.2 });

  function lesen(k) { try { return localStorage.getItem(PRAE + k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(PRAE + k, w); } catch (e) { /* ignorieren */ } }
  function rekord(st) {
    try { const r = JSON.parse(lesen('rekord.' + st)); if (r && typeof r.punkte === 'number') return r; } catch (e) { /* kaputter Eintrag */ }
    return null;
  }
  // ---------- Lebkuchen und Hamster ----------
  const HAMSTER = ['Flitz', 'Krümel', 'Murmel'], PREISE = L.HAMSTER.preise;
  const zahl = (k, max) => Math.max(0, Math.min(max, Math.floor(+lesen(k)) || 0));
  let lebkuchen = zahl('lebkuchen', 99999), hamster = zahl('hamster', PREISE.length), hamsterVon = 'start';
  const winkel = [0, 0.9, 1.7];             // Drehung der Raeder, nur Anzeige
  let fluege = [];                          // fertige Baelle auf dem Weg zur Anzeige oben
  const LEBKUCHEN = '<svg class="lebkuchen" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#a8622c" stroke="#5c3114" stroke-width="3"/><path d="M20 7l3.4 5.6 6.4-1.2-1.2 6.4L34 21l-5.4 3.2 1.2 6.4-6.4-1.2L20 34l-3.4-4.6-6.4 1.2 1.2-6.4L6 21l5.4-3.2-1.2-6.4 6.4 1.2z" fill="none" stroke="#fff6e4" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="21" r="3.4" fill="#d8402f"/></svg>';
  const LAEUFT = i => !s || phase === 'start' || phase === 'hamster' || phase === 'ergebnis' || s.raeder[i] < L.HAMSTER.drehMs;
  function hamsterZeigen() {
    $('hamster-knopf').innerHTML = '<img src="bilder/hamster1-ball.webp?v=202701011427" alt=""><span>Hamster</span>' + LEBKUCHEN + '<b>' + lebkuchen + '</b>';
    $('hamster-knopf').classList.toggle('reicht', hamster < PREISE.length && lebkuchen >= PREISE[hamster]);
    $('vorrat').innerHTML = LEBKUCHEN + '<b>' + lebkuchen + '</b> Lebkuchen';
    $('hamster-wahl').innerHTML = HAMSTER.map((name, i) => {
      const da = i < hamster, dran = i === hamster, fehlt = PREISE[i] - lebkuchen;
      return '<div class="karte' + (da ? ' da' : '') + '"><img src="bilder/hamster' + (i + 1) + '-ball.webp?v=202701011427" alt=""><b>' + name + '</b>' +
        (da ? '<span class="dabei">Dreht für dich!</span>'
          : dran && fehlt <= 0 ? '<button type="button" id="holen-knopf">Holen ' + LEBKUCHEN + PREISE[i] + '</button>'
            : '<span class="preis">' + LEBKUCHEN + PREISE[i] + '</span><small>' + (dran ? (fehlt === 1 ? 'Noch 1 Lebkuchen' : 'Noch ' + fehlt + ' Lebkuchen') : 'Kommt nach ' + HAMSTER[i - 1]) + '</small>') + '</div>';
    }).join('');
    if ($('holen-knopf')) $('holen-knopf').addEventListener('click', holen);
  }
  function holen() {
    if (hamster >= PREISE.length || lebkuchen < PREISE[hamster]) return;
    lebkuchen -= PREISE[hamster]; hamster++;
    merken('lebkuchen', lebkuchen); merken('hamster', hamster);
    Ton.hamster();
    hamsterZeigen();
    const k = $('hamster-wahl').children[hamster - 1]; k.classList.add('neu');
  }
  function zuHamstern() { hamsterVon = phase; hamsterZeigen(); zeige('hamster'); }
  function vonHamstern() { hamsterZeigen(); if (hamsterVon === 'ergebnis') { hamsterKnopf(); zeige('ergebnis'); } else zeige('start'); }
  function hamsterKnopf() { $('e-hamster-knopf').hidden = !(hamster < PREISE.length && lebkuchen >= PREISE[hamster]); }
  const sterne = n => '<span class="stern">' + '★'.repeat(n) + '</span>' + '☆'.repeat(3 - n);

  // ---------- Groesse ----------
  function messen() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const m = Math.min(w / 1600, h / 900);
    sicht = { w: w, h: h, dpr: dpr, m: m, ox: (w - 1600 * m) / 2, oy: (h - 900 * m) / 2 };
    buehne.width = hinten.width = Math.round(w * dpr);
    buehne.height = hinten.height = Math.round(h * dpr);
    B.groesseSetzen(m * dpr);
    hintergrundMalen();
    const d = Math.round(Math.max(72, Math.min(170 * m, 140))), k = $('lade-knopf');
    k.style.width = k.style.height = d + 'px';
    k.style.fontSize = Math.max(11.5, d * 0.14) + 'px';
    // rechts am Rand, ueber dem Holzstapel: dort steht kein Versteck
    $('spiel').style.setProperty('--lade-unten', 'max(calc(var(--sb) + 8px), ' + Math.round(h - (sicht.oy + 590 * m)) + 'px)');
    $('spiel').style.setProperty('--lade', d + 'px');
    $('quer-hinweis').hidden = !(h > w && w < 600);
    zeichnen();
  }
  function feldSetzen(x) { x.setTransform(sicht.m * sicht.dpr, 0, 0, sicht.m * sicht.dpr, sicht.ox * sicht.dpr, sicht.oy * sicht.dpr); }
  function hintergrundMalen() {
    const x = hinten.getContext('2d');
    feldSetzen(x);
    B.hintergrund(x, -sicht.ox / sicht.m, -sicht.oy / sicht.m, 1600 + sicht.ox / sicht.m, 900 + sicht.oy / sicht.m);
  }

  // ---------- Zeichnen ----------
  // Wie weit die Figur oben ist (0..1) und welche Haltung sie zeigt
  function hoehe(f) {
    let p = f.zustand === 'getroffen' ? (f.alter < 380 ? 1 : (600 - f.alter) / 220) : Math.min(1, f.alter / 250, (f.lebenMs - f.alter) / 250);
    p = Math.max(0, Math.min(1, p));
    return 1 - (1 - p) * (1 - p);
  }
  const getroffenSichtbar = f => f.zustand === 'getroffen' && f.alter >= FLUG - 20;
  function haltung(f) {
    if (getroffenSichtbar(f)) return 'getroffen';
    if (f.zustand === 'ab') return 'duckt';
    let p = posen.get(f.id);
    if (!p) posen.set(f.id, p = Math.random() < 0.5 ? 'frech' : 'guckt');
    return p;
  }
  const lageVon = f => B.lage(f.versteck, f.typ, haltung(f), hoehe(f));
  function funkeln(x, y, r) {
    c.fillStyle = '#fff6c8';
    [[-1.05, -0.45, 0], [1.1, -0.75, 2.1], [0.95, 0.35, 4.2]].forEach(p => {
      const g = Math.abs(Math.sin(uhr / 260 + p[2])), s = r * (0.05 + 0.1 * g), mx = x + p[0] * r, my = y + p[1] * r;
      c.globalAlpha = 0.25 + 0.65 * g;
      c.beginPath();
      for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, q = i % 2 ? s * 0.28 : s; c[i ? 'lineTo' : 'moveTo'](mx + Math.cos(w) * q, my + Math.sin(w) * q); }
      c.fill();
    });
    c.globalAlpha = 1;
  }
  function figurMalen(f) {
    const v = V[f.versteck], l = lageVon(f);
    c.save();
    c.beginPath(); c.rect(-800, -900, 3200, 900 + l.unten); c.clip();
    if (getroffenSichtbar(f)) {
      c.translate(v.x, v.y); c.rotate(Math.sin(f.alter / 45) * 0.08 * Math.max(0, 1 - f.alter / 450)); c.translate(-v.x, -v.y);
    }
    B.figur(c, l);
    if (f.typ === 'gold') funkeln(v.x, l.y + l.g / 2, v.r);
    c.restore();
  }
  // Index des Verstecks, dessen Dachs an (x,y) zu sehen ist, sonst -1. Von vorne nach hinten.
  function dachsBei(x, y) {
    for (let i = V.length - 1; i >= 0; i--) {
      if (B.vorneDeckt(i, x, y)) return -1;
      const f = s.figuren.find(q => q.versteck === i);
      if (f && B.figurDeckt(lageVon(f), x, y)) return f.typ !== 'freund' && f.zustand !== 'getroffen' ? i : -1;
      if (B.rueckwandDeckt(i, x, y)) return -1;
    }
    return -1;
  }
  function zeichnen(ohneWetter) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(hinten, 0, 0);
    feldSetzen(c);
    const figuren = s && phase !== 'start' ? s.figuren : [];
    for (let i = 0; geladen && i < V.length; i++) {
      B.schatten(c, i);
      B.rueckwand(c, i);
      for (const f of figuren) if (f.versteck === i) figurMalen(f);
      B.vorne(c, i);
    }
    for (let i = 0; geladen && i < hamster; i++) B.hamsterrad(c, i, winkel[i], LAEUFT(i), s && s.raeder[i] !== undefined && (phase === 'spiel' || phase === 'pause') ? s.raeder[i] / L.HAMSTER.drehMs : 0);
    if (ohneWetter) return;
    for (const f of fluege) {
      const t = f.t / 420, w = t * t * (3 - 2 * t);
      punkt(f.x + (f.zx - f.x) * w, f.y + (f.zy - f.y) * w, 18 - 5 * t, '#fff');
    }
    for (const b of baelle) {
      const t = Math.min(1, b.t / FLUG), x = b.vx + (b.x - b.vx) * t, y = 920 + (b.y - 920) * t - Math.sin(t * Math.PI) * 90;
      punkt(x, y, 46 - 24 * t, '#fff'); punkt(x + 6, y + 7, (46 - 24 * t) * 0.6, '#d5e1fa');
    }
    for (const p of spritzer) {
      const t = p.t / 420;
      c.globalAlpha = Math.max(0, 1 - t * t);
      punkt(p.x, p.y, p.r * 0.45 * (1 - t * 0.5), '#fff');
      for (let i = 0; i < 10; i++) { const w = i * 0.63 + p.dreh, a = p.r * (0.35 + t * (0.8 + (i % 3) * 0.25)); punkt(p.x + Math.cos(w) * a, p.y + Math.sin(w) * a + t * t * 50, p.r * 0.16 * (1 - t * 0.6), i % 2 ? '#fff' : '#dbe7ff'); }
      c.globalAlpha = 1;
    }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const t of texte) {
      const q = t.t / 900;
      c.globalAlpha = q < 0.7 ? 1 : Math.max(0, (1 - q) / 0.3);
      c.font = '800 ' + t.gr + 'px -apple-system, system-ui, "Segoe UI", sans-serif';
      c.lineWidth = 10; c.strokeStyle = '#1a1230'; c.strokeText(t.text, t.x, t.y - q * 90);
      c.fillStyle = t.farbe; c.fillText(t.text, t.x, t.y - q * 90);
      c.globalAlpha = 1;
    }
    c.setTransform(sicht.dpr, 0, 0, sicht.dpr, 0, 0);
    c.globalAlpha = 0.65;
    for (const f of flocken) punkt((f.x + Math.sin(uhr / 1700 + f.r * 3) * 0.008) * sicht.w, f.y * sicht.h, f.r, '#fff');
    c.globalAlpha = 1;
  }
  function punkt(x, y, r, farbe) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); c.fillStyle = farbe; c.fill(); }

  // ---------- Anzeige ----------
  let stand = '';
  function anzeigen() {
    const t = L.STUFEN[s._stufe];
    const rest = Math.max(0, Math.ceil((L.DAUER_MS - s.zeit) / 1000));
    const anteil = s.laedt > 0 ? 1 - s.laedt / t.nachladeMs : 0;
    const neu = [s.punkte, rest, s.baelle, Math.round(anteil * 50)].join();
    if (neu === stand) return;
    stand = neu;
    $('punkte').textContent = s.punkte;
    $('zeit').textContent = rest;
    const voll = s.laedt > 0 ? Math.max(s.baelle, Math.floor(anteil * t.baelle)) : s.baelle;
    Array.from($('baelle').children).forEach((e, i) => { e.className = i < voll ? '' : 'weg'; });
    const leer = s.baelle === 0 && s.laedt === 0;
    $('ball-tafel').classList.toggle('leer', leer);
    $('lade-knopf').classList.toggle('leer', leer);
    $('lade-knopf').firstChild.style.height = anteil * 100 + '%';
  }
  function serieZeigen(faktor) {
    $('serie').hidden = !(faktor > 1);
    $('serie').textContent = 'x' + faktor;
    $('serie').classList.toggle('drei', faktor > 2);
  }

  // ---------- Werfen ----------
  function werfen(x, y) {
    if (phase !== 'spiel') return null;
    const vorher = s.figuren.slice();
    // Ein Tipp auf ein Hamsterrad kostet keinen Schneeball
    if (dachsBei(x, y) < 0 && B.radBei(x, y, s.raeder.length)) return null;
    // Ein Tipp auf einen sichtbaren Teil eines Dachses trifft immer: auf die Mitte seines Verstecks setzen
    const i = dachsBei(x, y);
    const e = i < 0 ? L.wurf(s, x, y) : L.wurf(s, V[i].x, V[i].y);
    if (e.art === 'leer') {
      Ton.leer();
      texte.push({ x: x, y: y, t: 0, text: 'Leer!', farbe: '#ffb08a', gr: 52 });
      return e;
    }
    if (e.art === 'laedt') { texte.push({ x: x, y: y, t: 400, text: 'Lädt …', farbe: '#cfe0ff', gr: 44 }); return e; }
    if (e.art === 'ende') return e;
    Ton.wurf();
    baelle.push({ vx: 800 + (x - 800) * 0.45, x: x, y: y, t: 0, art: e.art });
    const f = vorher.find(q => q.id === e.id);
    if (e.art === 'daneben') { Ton.daneben(); serieZeigen(1); }
    else {
      const v = V[f.versteck];
      if (e.art === 'freund') {
        Ton.freund(); serieZeigen(1); wackel = 260;
        texte.push({ x: v.x, y: v.y - v.r, t: -FLUG, text: e.punkte ? String(e.punkte).replace('-', '−') : 'Nicht!', farbe: '#ff7d6e', gr: 64 });
      } else {
        const faktor = Math.round(e.punkte / (e.art === 'gold' ? 50 : v.punkte));   // nur zur Anzeige
        if (e.art === 'gold') Ton.gold(); else Ton.treffer();
        serieZeigen(faktor);
        texte.push({ x: v.x, y: v.y - v.r, t: -FLUG, text: '+' + e.punkte, farbe: e.art === 'gold' ? '#ffd23c' : '#fff', gr: e.art === 'gold' ? 84 : 62 });
      }
    }
    anzeigen();
    return e;
  }
  function nachladen() {
    if (phase !== 'spiel') return;
    if (L.nachladen(s)) { Ton.laden(); anzeigen(); }
  }

  // ---------- Bildschirme ----------
  function zeige(neu) {
    phase = neu;
    if (document.activeElement) document.activeElement.blur();
    $('lade-schirm').hidden = neu !== 'laden';
    $('start-schirm').hidden = neu !== 'start';
    $('hamster-schirm').hidden = neu !== 'hamster';
    $('ergebnis-schirm').hidden = neu !== 'ergebnis';
    $('anzeige').hidden = neu !== 'spiel' && neu !== 'pause';
    $('lade-knopf').hidden = $('lade-hinweis').hidden = !((neu === 'spiel' || neu === 'pause') && !L.STUFEN[stufe].autoNachladen);
  }
  function effekteLoeschen() { baelle = []; spritzer = []; texte = []; fluege = []; wackel = 0; buehne.style.transform = ''; }
  function los() {
    s = L.neu(stufe, Math.random, hamster);
    effekteLoeschen(); posen.clear(); stand = ''; letzte = null;
    $('baelle').innerHTML = '<i></i>'.repeat(L.STUFEN[stufe].baelle);
    serieZeigen(1);
    zeige('spiel');
    PAUSE.spielt(true);
    anzeigen();
  }
  function zumStart() { s = null; effekteLoeschen(); wahlZeigen(); hamsterZeigen(); PAUSE.spielt(false); zeige('start'); zeichnen(); }
  function wahlZeigen() {
    STUFEN.forEach(([id, name]) => {
      const k = $('stufe-' + id), r = rekord(id);
      k.classList.toggle('gewaehlt', id === stufe);
      k.innerHTML = name + '<small>' + (r ? r.punkte + ' · ' + sterne(r.sterne) + (r.krone ? ' <span class="stern">♛</span>' : '') : 'noch kein Rekord') + '</small>';
    });
  }
  function ende() {
    const e = L.ergebnis(s), alt = rekord(stufe);
    const neu = e.punkte > 0 && (!alt || e.punkte > alt.punkte);
    merken('rekord.' + stufe, JSON.stringify({
      punkte: Math.max(e.punkte, alt ? alt.punkte : 0),
      sterne: Math.max(e.sterne, alt ? alt.sterne : 0),
      krone: e.krone || !!(alt && alt.krone)
    }));
    $('e-krone').hidden = !e.krone;
    $('e-sterne').innerHTML = sterne(e.sterne);
    $('e-punkte').textContent = e.punkte;
    $('e-text').textContent = e.getroffen + ' von ' + e.erschienen + ' Dachsen getroffen';
    $('e-rekord').hidden = !neu;
    lebkuchen = Math.min(99999, lebkuchen + e.lebkuchen); merken('lebkuchen', lebkuchen);
    $('e-lebkuchen').innerHTML = '+' + e.lebkuchen + ' ' + LEBKUCHEN;
    hamsterKnopf();
    REKORDE.fertig(stufe, e.punkte);
    Ton.ende();
    effekteLoeschen();
    PAUSE.spielt(false);
    zeige('ergebnis');
    zeichnen();
    // kurz sperren, damit ein letzter Wurf-Tipp nichts ausloest
    const knoepfe = [$('nochmal-knopf'), $('zurueck-knopf'), $('e-hamster-knopf'), $('e-liste-knopf')];
    knoepfe.forEach(k => { k.disabled = true; });
    setTimeout(() => knoepfe.forEach(k => { k.disabled = false; }), 700);
  }
  // Bestenliste mit Namen (js/rekorde.js). Der Rekord auf den Stufenknöpfen bleibt, wie er ist.
  const REKORDE = window.Rekorde.neu({
    spiel: 'frechdachse', titel: 'Frechdachse', bereiche: STUFEN.reduce((b, x) => { b[x[0]] = x[1]; return b; }, {}),
    text: w => w === 1 ? '1 Punkt' : w + ' Punkte', min: 1, max: 20000,
    alt: id => { const r = rekord(id); return r && r.punkte > 0 ? [[r.punkte, '']] : []; },
    starten: id => { stufe = id; los(); },
    da: () => phase === 'ergebnis'
  });
  const PAUSE = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: () => zeige('pause'),
    weiter: () => { letzte = null; zeige('spiel'); },
    zurueck: zumStart
  });
  const pause = PAUSE.anhalten;

  // ---------- Eingaben ----------
  function wurf(e) {
    const q = buehne.getBoundingClientRect();
    werfen((e.clientX - q.left - sicht.ox) / sicht.m, (e.clientY - q.top - sicht.oy) / sicht.m);
  }
  buehne.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault();
    wurf(e);
  });
  // Am PC: rechte Maustaste oder R wie der Knopf "Nachladen" (auf Leicht gibt es ihn nicht). Langes Drücken mit dem Finger zählt nicht.
  const ladeTaste = () => { if (!$('lade-knopf').hidden) nachladen(); };
  const maus = an => document.documentElement.classList.toggle('maus', an);      // zeigt den Hinweis; es zählt, womit zuletzt gespielt wurde
  maus(!!window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  document.addEventListener('pointerdown', e => {
    maus(e.pointerType === 'mouse');
    if (e.pointerType === 'mouse' && e.button === 2) { e.preventDefault(); ladeTaste(); }
  }, true);
  // Ist schon eine Maustaste unten, meldet der Browser die zweite nur als Bewegung
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    maus(true);
    if (e.button === 2 && e.buttons & 2) ladeTaste();
    else if (e.button === 0 && e.buttons & 1 && e.target === buehne) wurf(e);
  });
  $('lade-knopf').addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); nachladen(); });
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('nochmal-knopf').addEventListener('click', los);
  $('hamster-knopf').addEventListener('click', zuHamstern);
  $('e-hamster-knopf').addEventListener('click', zuHamstern);
  $('liste-knopf').addEventListener('click', () => REKORDE.zeigen(stufe));
  $('e-liste-knopf').addEventListener('click', () => REKORDE.zeigen(stufe));
  $('hamster-zurueck').addEventListener('click', vonHamstern);
  STUFEN.forEach(([id]) => {
    const k = document.createElement('button');
    k.className = 'stufe'; k.id = 'stufe-' + id;
    k.addEventListener('click', () => { stufe = id; merken('stufe', id); los(); });
    $('stufe-wahl').appendChild(k);
  });
  ['pointerdown', 'touchend', 'click'].forEach(n => document.addEventListener(n, () => Ton.wecken(), true));
  window.addEventListener('keydown', e => {
    if ((e.key === 'r' || e.key === 'R') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA)$/.test(e.target.nodeName)) return ladeTaste();
    if (e.code !== 'Escape') return;
    e.preventDefault();
    if (phase === 'hamster') vonHamstern();
    else if (phase !== 'start' && phase !== 'laden') zumStart(); else location.href = $('menue-knopf').href;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('pagehide', pause);
  // kein Zoomen, Scrollen, Markieren oder Menue
  const nein = e => e.preventDefault();
  ['contextmenu', 'selectstart', 'dblclick', 'gesturestart', 'gesturechange', 'dragstart'].forEach(n => document.addEventListener(n, nein));
  // Menues, die nicht auf den Bildschirm passen, lassen sich mit einem Finger wischen
  function wischbar(el) {
    for (; el && el.nodeType === 1; el = el.parentNode) if (el.classList.contains('schirm')) return el.scrollHeight > el.clientHeight + 1;
    return false;
  }
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !wischbar(e.target)) e.preventDefault(); }, { passive: false });
  buehne.addEventListener('touchstart', nein, { passive: false });
  buehne.addEventListener('touchend', nein, { passive: false });
  window.addEventListener('resize', messen);

  // ---------- Schleife ----------
  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = letzte === null ? 0 : Math.min(100, Math.max(0, jetzt - letzte));
    letzte = jetzt;
    if (phase === 'pause' || !$('quer-hinweis').hidden) return;
    uhr += dt;
    for (let i = 0; i < hamster; i++) if (LAEUFT(i)) winkel[i] -= dt * 0.0055;
    for (const f of flocken) { f.y += f.v * dt / 1000; if (f.y > 1.02) f.y = -0.02; }
    if (phase === 'spiel') {
      for (const ev of L.schritt(s, dt)) {
        if (ev.art === 'geladen') Ton.geladen();
        if (ev.art === 'gedreht') {
          Ton.gedreht();
          const R = B.RAEDER[ev.hamster], q = $('ball-tafel').getBoundingClientRect();
          fluege.push({ x: R.x, y: R.y + R.r, zx: ((q.left + q.right) / 2 - sicht.ox) / sicht.m, zy: (q.bottom - sicht.oy) / sicht.m, t: 0 });
        }
      }
      // nicht auf die Meldung 'ende' verlassen: logik.js verliert sie, wenn ein Bild ueber 90 s hinaus rechnet
      if (s.ende) { ende(); return; }
      anzeigen();
      for (const b of baelle) {
        b.t += dt;
        if (b.t >= FLUG) spritzer.push({ x: b.x, y: b.y, t: 0, r: b.art === 'daneben' ? 46 : 70, dreh: Math.random() * 6 });
      }
      fluege = fluege.filter(f => (f.t += dt) < 420);
      baelle = baelle.filter(b => b.t < FLUG);
      spritzer = spritzer.filter(p => (p.t += dt) < 420);
      texte = texte.filter(t => (t.t += dt) < 900);
      if (wackel > 0) { wackel = Math.max(0, wackel - dt); buehne.style.transform = wackel ? 'translateX(' + Math.sin(wackel / 18) * 6 + 'px)' : ''; }
    }
    zeichnen();
  }

  // ---------- Start ----------
  function hinweisMalen() {
    const w = $('warn-bild').getContext('2d');
    w.clearRect(0, 0, 128, 128);
    w.save(); w.translate(10, 10); B.hinweisBild(w, 108); w.restore();
    w.strokeStyle = '#ff5a48'; w.lineWidth = 9; w.beginPath(); w.arc(64, 64, 58, 0, Math.PI * 2); w.moveTo(23, 23); w.lineTo(105, 105); w.stroke();
  }
  // Alle Bilder vor dem Start laden
  function bilderLaden() {
    $('lade-fehler').hidden = true;
    let stand = 0;
    const ladebild = window.Ladebild.eibrot({ saetze: ['Die Dachse üben ihr Unschuldsgesicht.', 'Irgendwer kichert hinter dem Busch.', 'Die Verstecke werden neu verlost.', 'Bitte nicht gucken, wir verstecken uns noch.', 'Die Bälle werden aufgesammelt.', 'Keiner war es. Wie immer.'],
      ort: $('lade-schirm'), vor: $('lade-schirm').firstChild, anteil: () => stand, verzug: 0 });
    B.laden((fertig, alle) => { stand = fertig / alle; }).then(() => {
      geladen = true;
      hinweisMalen();
      ladebild.weg();
      zeige('start');
      messen();
      REKORDE.bereit();
    }, () => {
      ladebild.weg();
      $('lade-fehler').hidden = false;
    });
  }
  $('neu-laden-knopf').addEventListener('click', bilderLaden);

  stufe = STUFEN.some(x => x[0] === lesen('stufe')) ? lesen('stufe') : 'mittel';
  wahlZeigen();
  hamsterZeigen();
  messen();
  requestAnimationFrame(bild);
  bilderLaden();

  // nur fuer die Pruefung im Browser
  window.FrechTest = {
    phase: () => phase, zustand: () => s, sicht: () => sicht, stufe: () => stufe,
    pose: (id, p) => posen.set(id, p), poseVon: id => posen.get(id), lage: lageVon, dachsBei: dachsBei,
    vorrat: (n, h) => { lebkuchen = n; if (h !== undefined) hamster = h; merken('lebkuchen', lebkuchen); merken('hamster', hamster); hamsterZeigen(); }, lebkuchen: () => lebkuchen, hamster: () => hamster,
    zeichnen: zeichnen, anzeigen: () => { stand = ''; anzeigen(); }
  };
})();
