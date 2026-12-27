// Ablauf: Stall mit Gestaltung, Stufenwahl, Ausritt. Gespeichert wird nur auf diesem Gerät.
(function () {
  'use strict';
  const T = window.THREE, P = window.Pferd, W = P.WAHL, K = window.Klang, R = window.Ritt, B = window.Welt, $ = id => document.getElementById(id), klemm = (v, a, b) => v < a ? a : v > b ? b : v, zufall = l => l[Math.floor(Math.random() * l.length)];
  const messen = location.hash === '#messen'; let lage = 'laden', welt = null, pferd = null, r = null, zuletzt = 0, dichte = Math.min(window.devicePixelRatio || 1, 1.6), uhr = 0;

  // ---------- Speichern ----------
  const ORT = 'kinderspiele.fantasiepferde', VORLAGE = { name: 'Nachtfeuer', fell: 0, zeichen: 6, muster: 'runen', abz: 'ohne', auge: 2, maehne: 'wallend', schweif: 'wallend', mfarbe: 1, mfarbe2: 6, horn: 'spirale', hfarbe: 0, fluegel: 'feder', ffarbe: 1, ffarbe2: 6, sattel: 'mond', sfarbe: 4 };
  let merk = { pferde: [Object.assign({}, VORLAGE)], wahl: 0, frei: {}, kristalle: [], best: {}, sicht: 'reiter' };
  try { const g = JSON.parse(localStorage.getItem(ORT)); if (g && Array.isArray(g.pferde) && g.pferde.length) { merk = Object.assign(merk, g); merk.pferde = g.pferde.map(p => Object.assign({}, VORLAGE, p)); merk.wahl = klemm(g.wahl | 0, 0, g.pferde.length - 1); } } catch (e) { /* ohne Speicher spielbar */ }
  const sichern = () => { try { localStorage.setItem(ORT, JSON.stringify(merk)); } catch (e) { /* voll oder gesperrt */ } };
  const D = () => merk.pferde[merk.wahl];
  const SCHLOSS = { 'sattel:drache': ['sprung', 'Der Drachenpanzer wartet am Ende des Sprungpfads.'], 'fluegel:licht': ['ringe', 'Die Lichtflügel gibt es für alle Himmelsringe.'], 'horn:kristall': ['runen', 'Die Kristallkrone gibt es, wenn alle Runen leuchten.'], 'maehne:feuer': ['kristalle', 'Flammen gibt es für 6 Lichtkristalle.'], 'schweif:feuer': ['kristalle', 'Flammen gibt es für 6 Lichtkristalle.'] };
  const zu = (feld, wert) => { const s = SCHLOSS[feld + ':' + wert]; return s && !merk.frei[s[0]] ? s[1] : ''; };

  // ---------- Namen ----------
  const VORN = ['Nebel', 'Silber', 'Sturm', 'Mond', 'Dämmer', 'Funken', 'Frost', 'Abend', 'Gold', 'Schatten', 'Glut', 'Morgen', 'Kristall', 'Donner', 'Himmels', 'Saphir', 'Nacht', 'Rauch', 'Polar', 'Bernstein'], HINTEN = ['glanz', 'feder', 'lied', 'krone', 'flamme', 'seele', 'zauber', 'hauch', 'klang', 'schwinge', 'traum', 'splitter', 'feuer', 'schimmer', 'stern'], EIGEN = ['Aurelis', 'Velana', 'Orvandil', 'Isalune', 'Kaelora', 'Zephira', 'Morvanna', 'Lysandor', 'Ferelith', 'Nivaria', 'Solveia', 'Thalor', 'Elowyn', 'Quirinel'];
  const neuerName = () => { const alt = D().name; let n = alt; while (n === alt) n = Math.random() < .35 ? zufall(EIGEN) : zufall(VORN) + zufall(HINTEN); return n; };

  // ---------- Stall ----------
  const REITER = [
    { n: 'Fell', bild: [2.05, .16, 5.6, 1.25, 0], t: [['form', 'muster', 'Fellzeichnung'], ['farbe', 'fell', 'Grundfarbe', 'fell'], ['farbe', 'zeichen', 'Farbe der Zeichnung', '*'], ['form', 'abz', 'Abzeichen am Kopf'], ['farbe', 'auge', 'Augen', 'auge']] },
    { n: 'Mähne', bild: [2.35, .14, 3.6, 1.65, -.55], t: [['form', 'maehne', 'Frisur'], ['farbe', 'mfarbe', 'Haarfarbe', 'haar'], ['farbe', 'mfarbe2', 'Farbe der Spitzen', 'haar']] },
    { n: 'Schweif', bild: [.85, .16, 4.4, 1.15, .75], t: [['form', 'schweif', 'Frisur'], ['farbe', 'mfarbe', 'Haarfarbe', 'haar'], ['farbe', 'mfarbe2', 'Farbe der Spitzen', 'haar']] },
    { n: 'Hörner', bild: [2.55, .10, 2.7, 2.12, -1.05], t: [['form', 'horn', 'Form'], ['farbe', 'hfarbe', 'Stoff', 'hfarbe']] },
    { n: 'Flügel', bild: [2.3, .30, 8.2, 1.6, 0], t: [['form', 'fluegel', 'Art'], ['farbe', 'ffarbe', 'Farbe', 'haar'], ['farbe', 'ffarbe2', 'Farbe der Spitzen', 'haar']] },
    { n: 'Sattel', bild: [1.75, .32, 3.3, 1.42, -.05], t: [['form', 'sattel', 'Art'], ['farbe', 'sfarbe', 'Farbe', 'sfarbe']] },
    { n: 'Name', bild: [2.45, .12, 4.4, 1.6, -.4], t: null }, { n: 'Pferde', bild: [2.05, .16, 5.6, 1.25, 0], t: null }];
  let offen = 0; const STALLWINKEL = -1.45, kam = { az: 2.05, el: .16, d: 5.6, y: 1.25, z: 0 }, soll = Object.assign({}, kam);
  const mache = (art, o, eltern) => { const e = document.createElement(art); Object.keys(o).forEach(n => { if (n in e) e[n] = o[n]; else e.setAttribute(n, o[n]); }); if (eltern) eltern.appendChild(e); return e; };
  REITER.forEach((t, i) => { const b = mache('button', { type: 'button', textContent: t.n, role: 'tab', id: 'reiter-' + i }, $('reiter')); b.addEventListener('click', () => { K.spiel('tipp'); oeffne(i); }); });
  function oeffne(i) { offen = i; const b = REITER[i].bild; Object.assign(soll, { az: b[0], el: b[1], d: b[2], y: b[3], z: b[4] }); [...$('reiter').children].forEach((e, k) => e.setAttribute('aria-selected', k === i)); $('auswahl').scrollTop = 0; maleAuswahl(); }
  function setze(feld, wert) { const s = zu(feld, wert); if (s) { hinweis(s); return; } D()[feld] = wert; K.spiel('wahl'); kleide(); sichern(); markiere(); if (feld === 'muster') maleAuswahl(); }
  function kleide() { pferd.kleide(D()); $('titel').textContent = D().name; }
  function markiere() { document.querySelectorAll('#auswahl [data-feld]').forEach(b => b.setAttribute('aria-pressed', String(D()[b.dataset.feld]) === b.dataset.wert)); }
  function maleAuswahl() {
    const a = $('auswahl'), t = REITER[offen], hoch = a.scrollTop; a.textContent = '';
    if (t.t) t.t.forEach(([art, feld, titel, liste]) => {
      mache('h3', { textContent: titel }, a);
      if (art === 'form') { const g = mache('div', { className: 'formen' }, a); W[feld].forEach(([wert, text]) => { const b = mache('button', { type: 'button', textContent: text, className: zu(feld, wert) ? 'zu' : '' }, g); b.dataset.feld = feld; b.dataset.wert = wert; b.addEventListener('click', () => setze(feld, wert)); }); }
      else { const l = liste === '*' ? (['runen', 'sterne', 'nord'].includes(D().muster) ? 'haar' : 'fell') : liste, g = mache('div', { className: 'farben' }, a); W[l].forEach((f, i) => { const b = mache('button', { type: 'button', 'aria-label': f[0] }, g); b.style.background = l === 'hfarbe' && f[2] === 1 ? `linear-gradient(135deg,#fff8,${f[1]} 35%,${f[1]} 60%,#0005),${f[1]}` : f[1]; b.dataset.feld = feld; b.dataset.wert = i; b.addEventListener('click', () => setze(feld, i)); }); }
    });
    else if (t.n === 'Name') {
      mache('h3', { textContent: 'So heißt dein Pferd' }, a); const e = mache('input', { id: 'name', type: 'text', maxLength: 18, value: D().name, autocomplete: 'off', spellcheck: false, 'aria-label': 'Name' }, a); e.setAttribute('autocorrect', 'off'); e.addEventListener('input', () => { D().name = e.value.trim() || 'Namenlos'; $('titel').textContent = D().name; sichern(); }); e.addEventListener('keydown', q => { if (q.key === 'Enter') e.blur(); });
      const b = mache('button', { type: 'button', className: 'breit', id: 'wuerfeln', textContent: 'Anderer Fantasiename' }, a); b.addEventListener('click', () => { D().name = neuerName(); e.value = D().name; $('titel').textContent = D().name; K.spiel('wahl'); sichern(); });
    } else {
      const g = mache('div', { className: 'pferde' }, a); merk.pferde.forEach((p, i) => { const b = mache('button', { type: 'button', 'aria-pressed': i === merk.wahl }, g); if (p.bild) mache('img', { src: p.bild, alt: '' }, b); mache('span', { textContent: p.name }, b); b.addEventListener('click', () => { knipse(); merk.wahl = i; sichern(); K.spiel('wahl'); kleide(); maleAuswahl(); }); });
      if (merk.pferde.length < 8) mache('button', { type: 'button', className: 'breit', id: 'neues', textContent: 'Neues Pferd' }, a).addEventListener('click', () => { knipse(); merk.pferde.push(Object.assign({}, VORLAGE)); merk.wahl = merk.pferde.length - 1; wuerfle(); maleAuswahl(); });
      if (merk.pferde.length > 1) { let sicher = false; const b = mache('button', { type: 'button', className: 'breit', id: 'abgeben', textContent: D().name + ' freilassen' }, a); b.addEventListener('click', () => { if (!sicher) { sicher = true; b.textContent = 'Wirklich? Noch einmal tippen'; return; } merk.pferde.splice(merk.wahl, 1); merk.wahl = Math.max(0, merk.wahl - 1); sichern(); kleide(); maleAuswahl(); }); }
    }
    a.scrollTop = hoch; markiere();
  }
  function wuerfle() {
    const d = D(), f = feld => zufall(W[feld].filter(e => !zu(feld, e[0])))[0], c = l => Math.floor(Math.random() * W[l].length);
    ['muster', 'abz', 'maehne', 'schweif'].forEach(n => { d[n] = f(n); }); d.horn = Math.random() < .85 ? zufall(W.horn.slice(1).filter(e => !zu('horn', e[0])))[0] : 'ohne'; d.fluegel = Math.random() < .8 ? zufall(W.fluegel.slice(1).filter(e => !zu('fluegel', e[0])))[0] : 'ohne'; d.sattel = zufall(W.sattel.slice(1).filter(e => !zu('sattel', e[0])))[0];
    d.fell = c('fell'); do d.zeichen = c('fell'); while (d.zeichen === d.fell); d.mfarbe = c('haar'); d.mfarbe2 = c('haar'); d.ffarbe = Math.random() < .5 ? d.mfarbe : c('haar'); d.ffarbe2 = Math.random() < .6 ? d.mfarbe2 : c('haar'); d.hfarbe = c('hfarbe'); d.sfarbe = c('sfarbe'); d.auge = c('auge'); d.name = neuerName(); K.spiel('wahl'); kleide(); sichern();
  }
  function knipse() { try { const alt = Object.assign({}, kam); Object.assign(kam, { az: 2.15, el: .14, d: 5.2, y: 1.3, z: 0 }); stallKamera(0, true); welt.male(); const c = document.createElement('canvas'), q = $('bild'), s = Math.min(q.width / 4, q.height / 3); c.width = 240; c.height = 180; c.getContext('2d').drawImage(q, (q.width - s * 4) / 2, (q.height - s * 3) / 2, s * 4, s * 3, 0, 0, 240, 180); D().bild = c.toDataURL('image/jpeg', .75); Object.assign(kam, alt); sichern(); } catch (e) { /* ohne Bild */ } }
  $('zufall').addEventListener('click', () => { wuerfle(); maleAuswahl(); });
  let hinweisUhr = 0; function hinweis(t) { $('hinweis').textContent = t; $('hinweis').hidden = false; K.spiel('tipp'); clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => { $('hinweis').hidden = true; }, 2600); }
  const mitte = new T.Vector3();
  function stallKamera(dt, ohneVersatz) {
    const q = 1 - Math.exp(-dt * 4.5); if (dt) for (const n of ['az', 'el', 'd', 'y', 'z']) kam[n] += (soll[n] - kam[n]) * q;
    const k = welt.kamera, b = innerWidth, h = innerHeight, hoch = h > b && b <= 760, bank = lage !== 'stall' || ohneVersatz ? 0 : hoch ? 0 : (h <= 520 ? 342 : 408), unten = lage === 'stall' && hoch && !ohneVersatz ? h * .5 : 0, seite = Math.min(1.6, (b - bank) / (h - unten)), dz = kam.d * Math.max(1, (hoch ? 1.62 : 1.28) / seite), d = Math.min(dz, 6.5), az = kam.az + STALLWINKEL;
    mitte.set(Math.sin(STALLWINKEL) * kam.z, kam.y, Math.cos(STALLWINKEL) * kam.z).add(pferd.g.position);
    k.position.set(mitte.x + Math.sin(az) * Math.cos(kam.el) * d, mitte.y + Math.sin(kam.el) * d, mitte.z - Math.cos(az) * -Math.cos(kam.el) * d); k.position.y = Math.max(k.position.y, B.STALL.h + .45); k.fov = Math.min(80, 2 * Math.atan(Math.tan(19 * Math.PI / 180) * dz / d) * 180 / Math.PI); k.setViewOffset(b, h, bank / 2, unten / 2, b, h); k.lookAt(mitte); k.updateProjectionMatrix();
  }
  // Drehen mit dem Finger, Abstand mit zwei Fingern oder Mausrad
  const zieh = new Map();
  $('bild').addEventListener('pointerdown', e => { if (lage === 'stall') zieh.set(e.pointerId, [e.clientX, e.clientY]); });
  window.addEventListener('pointermove', e => { const a = zieh.get(e.pointerId); if (!a || lage !== 'stall') return; if (zieh.size === 1) { soll.az = kam.az -= (e.clientX - a[0]) * .008; soll.el = kam.el = klemm(kam.el + (e.clientY - a[1]) * .005, -.08, 1.1); } else { const o = [...zieh.entries()].find(q => q[0] !== e.pointerId)[1], v = Math.hypot(a[0] - o[0], a[1] - o[1]), n = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (n > 10) soll.d = kam.d = klemm(kam.d * v / n, 1.8, 11); } a[0] = e.clientX; a[1] = e.clientY; });
  $('bild').addEventListener('wheel', e => { if (lage === 'stall') { e.preventDefault(); soll.d = klemm(soll.d * (e.deltaY > 0 ? 1.1 : .9), 1.8, 11); } }, { passive: false });

  // ---------- Bildschirme ----------
  function zeige(n) { lage = n; $('stall').hidden = n !== 'stall'; $('stufen').hidden = n !== 'stufen'; $('ritt').hidden = n !== 'ritt'; if (n !== 'ritt') { pause.spielt(false); loslassen(); K.still(); $('meldung').className = ''; } }
  function stall() { zeige('stall'); if (r) { r = null; spielteile(null); } pferd.g.position.set(B.STALL.x, B.STALL.h + .13, B.STALL.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); oeffne(offen); }
  function stufenwahl() { if (r) { r = null; spielteile(null); pferd.g.position.set(B.STALL.x, B.STALL.h + .13, B.STALL.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); } zeige('stufen'); }
  $('los').addEventListener('click', () => { K.wecken(); K.spiel('wahl'); knipse(); stufenwahl(); });
  $('stufen-zurueck').addEventListener('click', () => { K.spiel('tipp'); stall(); });
  document.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => losreiten(b.dataset.stufe)));
  $('ende').addEventListener('click', stufenwahl);
  const pause = window.Pause.neu({ nach: $('ende'), anhalten: () => { loslassen(); K.halt(); }, weiter: () => { zuletzt = 0; K.wecken(); }, zurueck: () => { K.wecken(); stufenwahl(); } });

  // ---------- Tasten ----------
  const finger = new Map(), tasten = new Set(), felder = [...document.querySelectorAll('.taste')], TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'schneller', KeyW: 'schneller', Enter: 'sprung', KeyX: 'sprung', KeyE: 'sprung', ArrowDown: 'landen', KeyS: 'landen', KeyL: 'landen' };
  const an = n => tasten.has(n) || [...finger.values()].includes(n), malen = () => felder.forEach(f => f.classList.toggle('an', an(f.dataset.t))); function loslassen() { [...blick.finger.keys()].forEach(blickLos); finger.clear(); tasten.clear(); malen(); }
  function feldBei(x, y) { let best = null, weit = 32; felder.forEach(f => { if (f.hidden) return; const q = f.getBoundingClientRect(), d = Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)); if (d < weit) { weit = d; best = f.dataset.t; } }); return best; }
  const knopf = e => e.target.closest && e.target.closest('button');
  // Umschauen: Ein Finger, der neben den Tasten aufsetzt, dreht nur den Blick, auch wenn er über eine Taste rutscht.
  // Ein Finger, der auf einer Taste aufsetzt, steuert nur. So stören sich Lenken und Umschauen nie.
  const blick = { az: 0, el: 0, finger: new Map(), uhr: 0 };
  function blickLos(id) { if (!blick.finger.delete(id) || blick.finger.size) return; blick.uhr = .9; blick.az = Math.atan2(Math.sin(blick.az), Math.cos(blick.az)); }
  function blickVor() { blick.finger.clear(); blick.az = blick.el = blick.uhr = 0; }
  window.addEventListener('pointerdown', e => { K.wecken(); if (lage === 'ritt' && !pause.steht() && !knopf(e)) { const f = feldBei(e.clientX, e.clientY); if (f) { finger.set(e.pointerId, f); malen(); } else if (e.button <= 0) blick.finger.set(e.pointerId, [e.clientX, e.clientY]); } });
  window.addEventListener('pointermove', e => { const a = blick.finger.get(e.pointerId); if (!a) return; const m = klemm(3.8 / innerWidth, .0032, .0075); blick.az -= (e.clientX - a[0]) * m; blick.el = klemm(blick.el - (e.clientY - a[1]) * m * .8, -1.05, .85); a[0] = e.clientX; a[1] = e.clientY; if (!merk.geschaut && Math.abs(blick.az) > .4) { merk.geschaut = true; sichern(); } });
  window.addEventListener('pointermove', e => { if (finger.has(e.pointerId)) { finger.set(e.pointerId, feldBei(e.clientX, e.clientY)); malen(); } });
  ['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => { zieh.delete(e.pointerId); blickLos(e.pointerId); if (finger.delete(e.pointerId)) malen(); }));
  document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('#auswahl,.schirm'))) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', e => { if (lage === 'ritt' && !knopf(e)) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'contextmenu', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  window.addEventListener('touchend', K.wecken);
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; K.wecken();
    if (lage === 'ritt') { if (TASTEN[e.code]) { e.preventDefault(); tasten.add(TASTEN[e.code]); malen(); } else if (e.code === 'KeyC' && !e.repeat) sichtWechsel(); else if (e.key === 'Escape' && !e.repeat) stufenwahl(); } else if (lage === 'stufen' && e.key === 'Escape' && !e.repeat) stall();
  });
  window.addEventListener('keyup', e => { if (TASTEN[e.code]) { tasten.delete(TASTEN[e.code]); malen(); } });
  window.addEventListener('blur', () => { loslassen(); if (lage === 'ritt') pause.anhalten(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sichern(); if (lage === 'ritt') pause.anhalten(); K.halt(); } });
  function sichtWechsel() { blickVor(); merk.sicht = merk.sicht === 'reiter' ? 'aussen' : 'reiter'; sichern(); K.spiel('tipp'); } $('sicht').addEventListener('click', sichtWechsel);

  // ---------- Dinge in der Welt ----------
  let teile = null; const FARBE = { sprung: '#ffb65c', ringe: '#7cc4ff', runen: '#7af0c8' }, NAME = { sprung: 'Sprungpfad', ringe: 'Himmelsringe', runen: 'Runenlicht' };
  function festeTeile() {
    teile = { k: [], ringe: [], h: [] };
    const S = R.START; const t0 = B.PFAD.getTangentAt(0); welt.tor(S.sprung.x, S.sprung.z, Math.atan2(t0.x, t0.z), B.hoehe(S.sprung.x, S.sprung.z), FARBE.sprung); welt.tor(S.ringe.x, S.ringe.z, 0, B.hoehe(S.ringe.x, S.ringe.z), FARBE.ringe);
    teile.s = {}; for (const n of ['sprung', 'ringe', 'runen']) teile.s[n] = welt.lichtsaeule(S[n].x, B.hoehe(S[n].x, S[n].z) - 1, S[n].z, 1.5, 46, FARBE[n]);
    teile.ziel = welt.lichtsaeule(0, 0, 0, .45, 26, '#ffd98a', .32); teile.ziel.visible = false; teile.runen = R.RUNEN.map(q => welt.runenstein(q.x, q.z));
    R.KRISTALLE.forEach(q => { const g = welt.kristall(new T.Vector3(q.x, q.y, q.z)); g.visible = false; teile.k.push(g); });
  }
  const wegwerfen = g => { welt.szene.remove(g); g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); };
  function spielteile(s) {
    teile.h.forEach(h => welt.szene.remove(h.g)); teile.ringe.forEach(q => wegwerfen(q.g)); teile.h = []; teile.ringe = []; teile.k.forEach(k => { k.visible = !!s; }); teile.ziel.visible = false; for (const n in teile.s) teile.s[n].visible = !!s; if (!s) return;
    teile.h = s.huerden.map(h => welt.huerde(h.x, h.z, h.ry, h.y, h.art, h.h)); teile.ringe = R.RINGE.map((p, i) => { const a = i ? R.RINGE[i - 1] : [R.START.ringe.x, 8, R.START.ringe.z]; const q = welt.ring(new T.Vector3(...p), new T.Vector3(p[0] - a[0], p[1] - a[1], p[2] - a[2]).normalize(), s.S.ring); q.g.visible = false; return q; });
  }
  // Karte einmal malen
  const kartenGrund = document.createElement('canvas'); function maleKarte() { const n = 280; kartenGrund.width = kartenGrund.height = n; const g = kartenGrund.getContext('2d'), b = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / n - .5) * 640, z = (j / n - .5) * 640, h = B.hoehe(x, z), l = klemm(1 + (h - B.hoehe(x - 5, z + 5)) * .07, .6, 1.5), c = h < -.2 ? [38, 82, 104] : h < 1.8 ? [170, 150, 108] : h < 42 ? [74 + h, 96 + h * .6, 52 + h * .5] : [150, 148, 145], k = (j * n + i) * 4; for (let q = 0; q < 3; q++) b.data[k + q] = c[q] * (h < -.2 ? 1 : l); b.data[k + 3] = 255; } g.putImageData(b, 0, 0); g.fillStyle = 'rgba(190,170,215,.75)'; [B.INSEL, B.INSEL2, B.INSEL3].forEach(o => { g.beginPath(); g.arc(140 + o.x * n / 640, 140 + o.z * n / 640, o.r * n / 640, 0, 7); g.fill(); }); }
  function karte() {
    const g = $('karte').getContext('2d'), q = 280 / 640, X = x => 140 + x * q, punkt = (x, z, f, a) => { g.fillStyle = f; g.strokeStyle = '#11161c'; g.lineWidth = 2; g.beginPath(); g.arc(X(x), X(z), a, 0, 7); g.fill(); g.stroke(); }; g.drawImage(kartenGrund, 0, 0);
    R.KRISTALLE.forEach((k, i) => { if (!r.geholt.has(i)) punkt(k.x, k.z, '#c9ecff', 4.5); }); for (const n in R.START) punkt(R.START[n].x, R.START[n].z, FARBE[n], 9); if (r.pr && r.pr.ziel) punkt(r.pr.ziel.x, r.pr.ziel.z, '#fff', 8);
    g.save(); g.translate(X(r.x), X(r.z)); g.rotate(-r.w); g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  // ---------- Ausritt ----------
  let meldUhr = 0, anfahrt = 0, sprungAlt = false, landenAlt = false, hornGlut = 0, kamP = new T.Vector3(), kamZ = new T.Vector3(), kamNeu = true, neig = [0, 0], fern = 0;
  function melde(t, u, dauer) { const m = $('meldung'); m.firstElementChild.textContent = t; m.lastElementChild.textContent = u || ''; m.className = 'da'; clearTimeout(meldUhr); meldUhr = setTimeout(() => { m.className = ''; }, dauer || 2600); }
  function losreiten(stufe) {
    K.wecken(); const d = D(); r = R.neu(stufe, { fluegel: d.fluegel !== 'ohne', horn: d.horn !== 'ohne' }, welt.hindernis); spielteile(r); teile.runen.forEach(q => q.an(0)); zeige('ritt'); pause.spielt(true); anfahrt = 0; kamNeu = true; neig = [0, 0]; sprungAlt = landenAlt = false; hornGlut = 0; blickVor(); $('landen').hidden = true;
    $('sprung').firstElementChild.textContent = d.fluegel !== 'ohne' ? 'Fliegen' : 'Sprung'; $('kraft').hidden = !(r.S.kraft && d.fluegel !== 'ohne'); $('kristalle').textContent = '0 von 12 Kristallen'; auftragAlt = ''; $('auftrag').textContent = '';
    melde(d.name, d.fluegel !== 'ohne' ? 'Fliegen: tippen zum Springen, halten zum Steigen' : 'Reite zu den Lichtsäulen', 4200);
    if (!merk.geschaut) { const q = r; setTimeout(() => { if (r === q && !r.pr && !merk.geschaut && !pause.steht()) melde('Umschauen', 'Mit dem Finger über das Bild ziehen', 4000); }, 5200); }
  }
  const zahl = v => v.toFixed(1).replace('.', ',');
  function freischalten(n, text) { if (merk.frei[n]) return ''; merk.frei[n] = true; sichern(); setTimeout(() => K.spiel('frei'), 900); return 'Neu im Stall: ' + text; }
  const GEWINN = { sprung: 'Drachenpanzer', ringe: 'Lichtflügel', runen: 'Kristallkrone' };
  const pos = new T.Vector3();
  function ereignis(e) {
    const v = e.wert; pos.set(r.x, r.y, r.z); K.spiel(e.n, e.n === 'geschafft' || e.n === 'verloren' ? 0 : v);
    if (e.n === 'kristall') { const k = teile.k[v]; k.visible = false; welt.spruehen(k.position, 60, 3.2, '#9fdcff', 1.2); if (!merk.kristalle.includes(v)) { merk.kristalle.push(v); sichern(); } const n = r.geholt.size; $('kristalle').textContent = n + ' von 12 Kristallen'; let t = ''; if (merk.kristalle.length >= 6) t = freischalten('kristalle', 'Flammenmähne und Flammenschweif'); if (n === 12) melde('Alle Lichtkristalle!', t, 5000); else if (t) melde('Lichtkristalle', t, 5000); }
    else if (e.n === 'beginn') { const S = r.S; melde(NAME[v], v === 'sprung' ? 'Überspringe die 7 Hürden' + (S.zeit ? ' in ' + S.zeit + ' Sekunden' : '') : v === 'ringe' ? 'Fliege durch alle 8 Ringe' : 'Bringe alle 6 Steine zum Leuchten', 3400); welt.spruehen(pos.setY(r.y + 1.5), 50, 3, FARBE[v], 1); }
    else if (e.n === 'brauche') melde(NAME[v], v === 'ringe' ? 'Dafür braucht dein Pferd Flügel.' : 'Dafür braucht dein Pferd ein Horn.', 3600);
    else if (e.n === 'rand') melde('Hier endet das Tal', '', 2200);
    else if (e.n === 'sauber') { if (r.pr && r.pr.art === 'sprung') melde('Sauber!', '', 1000); welt.spruehen(pos.setY(r.y + .8), 26, 2, '#ffd98a', .9); }
    else if (e.n === 'gerissen') { teile.h[v].fall = .001; if (r.pr) melde('Gerissen', '', 1000); }
    else if (e.n === 'ring') { const p = R.RINGE[v - 1]; welt.spruehen(pos.set(p[0], p[1], p[2]), 70, 4.5, '#ffd98a', 1.1); }
    else if (e.n === 'rune') { hornGlut = 2.4; welt.spruehen(pferd.haupt().clone().add(pos.set(0, .5, 0)), 40, 2, '#7fe0ff', 1); }
    else if (e.n === 'platsch') welt.spruehen(pos.setY(.1), 60, 3, '#dff4ff', .8, 9);
    else if (e.n === 'landung') { if (v > 3) welt.spruehen(pos.setY(r.y + .1), 16, 1.4, '#8d7a58', .6, 3); }
    else if (e.n === 'geschafft') {
      const b = (merk.best[r.stufe] = merk.best[r.stufe] || {}), alt = b[v.art], neu = !alt || v.zeit < alt; if (neu) b[v.art] = v.zeit; sichern(); const t = freischalten(v.art, GEWINN[v.art]);
      melde(NAME[v.art] + ' geschafft', (v.art === 'sprung' ? v.ok + ' von 7 sauber, ' : '') + zahl(v.zeit) + ' Sekunden' + (t ? '. ' + t : neu && alt ? '. Neue Bestzeit!' : ''), 6000); welt.spruehen(pos.setY(r.y + 2.5), 160, 6, FARBE[v.art], 2);
    } else if (e.n === 'verloren') melde(v.grund === 'zeit' ? 'Die Zeit ist um' : 'Fast geschafft', v.art === 'sprung' ? v.ok + ' von 7 sauber, du brauchst ' + r.S.sauber : 'Versuch es gleich noch einmal', 3800);
  }
  let auftragAlt = '', kartenUhr = 0; const eingabe = { schneller: false, lenk: 0, sprung: false, sprungNeu: false, landen: false, landenNeu: false }; let pruefer = null;
  const zf = new T.Vector3(), hilf = new T.Vector3();
  // Außenkamera um das Pferd herum: geglätteter Platz, gedreht um den Blick des Fingers, nie im Boden
  const platz = new T.Vector3();
  function blickPlatz() {
    const y = r.y + 1.75, dx = kamP.x - r.x, dy = kamP.y - y, dz = kamP.z - r.z, c = Math.cos(blick.az), s = Math.sin(blick.az), flach = Math.hypot(dx, dz) || .001, weit = Math.hypot(flach, dy), h0 = Math.atan2(dy, flach), h = klemm(h0 - blick.el, Math.min(h0, -.3), 1.3), q = weit * Math.cos(h) / flach;
    platz.set(r.x + (dx * c + dz * s) * q, y + weit * Math.sin(h), r.z + (dz * c - dx * s) * q); platz.y = Math.max(platz.y, Math.max(0, B.hoehe(platz.x, platz.z)) + .7); return platz;
  }
  function rittBild(dt) {
    const v = r.tempo, g = pferd.g, sx = Math.sin(r.w), cz = Math.cos(r.w); g.position.set(r.x, r.y, r.z);
    const vorn = r.luft ? 0 : Math.max(-1.0, B.boden(r.x - sx * .55, r.z - cz * .55, r.y + .5)), hint = r.luft ? 0 : Math.max(-1.0, B.boden(r.x + sx * .7, r.z + cz * .7, r.y + .5)), nk = r.luft ? (r.fliegt ? klemm(r.vy * .035, -.2, .22) : 0) : klemm(Math.atan2(vorn - hint, 1.25), -.55, .55), rk = -r.lenk * klemm(v / 14, 0, 1) * (r.fliegt ? .42 : .11), q = 1 - Math.exp(-dt * 9); neig[0] += (nk - neig[0]) * q; neig[1] += (rk - neig[1]) * q; g.rotation.set(neig[0], r.w, neig[1], 'YXZ');
    pferd.bewege(dt, { tempo: r.luft ? v : Math.max(v, Math.abs(r.lenk) > .3 ? 1.1 : 0), dreh: r.lenk, luft: r.luft, steigt: r.vy, fliegt: r.fliegt, schlaegt: r.schlaegt }); g.updateMatrixWorld(true);
    // Kamera: Schwenk von außen in die Reitersicht
    anfahrt = Math.min(1, anfahrt + dt / 2.6); const innen = merk.sicht === 'reiter', zielF = innen ? (anfahrt * anfahrt * (3 - 2 * anfahrt)) : 0; fern += ((zielF) - fern) * (1 - Math.exp(-dt * 3.4)); if (kamNeu) fern = 0;
    const s = 1 - fern, b = Math.sin(pferd.takt() * 6.283) * klemm((v - 5) / 8, 0, 1) * (r.luft ? 0 : .035), hoch = innerHeight > innerWidth, ab = (hoch ? 8.4 : 6.6) + v * .10;
    // Blick kehrt nach dem Loslassen beim Reiten von selbst nach vorn zurück; im Stehen bleibt er
    if (!blick.finger.size) { blick.uhr -= dt; if (blick.uhr <= 0 && v > 1.5) { const m = Math.exp(-dt * 3); blick.az *= m; blick.el *= m; } }
    // Reiterplatz folgt der Neigung nur gedämpft, damit das Bild ruhig bleibt
    const aP = hilf.set(r.x + sx * ab, r.y + 2.9 - r.vy * (r.fliegt ? .08 : 0), r.z + cz * ab); aP.y = Math.max(aP.y, Math.max(0, B.hoehe(aP.x, aP.z)) + .9); if (kamNeu) kamP.copy(aP); kamP.lerp(aP, 1 - Math.exp(-dt * 6)); kamNeu = false; const ax = blickPlatz();
    const k = welt.kamera, iy = r.y + 2.66 + b + Math.sin(neig[0]) * -.2; k.position.set(ax.x * s + (r.x + sx * .42) * fern, ax.y * s + iy * fern, ax.z * s + (r.z + cz * .42) * fern); if (fern > .985) k.position.set(r.x + sx * .42, iy, r.z + cz * .42);
    const weit = 1.6 + fern * 6, bs = Math.sin(r.w + blick.az), bc = Math.cos(r.w + blick.az); zf.set(r.x - bs * weit, r.y + 1.75 * s + fern * (1.75 + Math.cos(blick.az) * (Math.sin(neig[0]) * 5.2 + (r.fliegt ? -.7 : 0)) + Math.tan(blick.el) * 7.6), r.z - bc * weit); k.up.set(0, 1, 0); if (fern > .5) k.up.set(Math.cos(r.w) * -Math.sin(neig[1] * .5), 1, Math.sin(r.w) * Math.sin(neig[1] * .5)); k.clearViewOffset(); k.fov = (hoch ? 74 : 56) + fern * 12 + klemm(v - 8, 0, 8) * .7; k.lookAt(zf); k.updateProjectionMatrix();
    welt.licht(g.position, 17);
    // Teile
    teile.k.forEach((e, i) => { if (e.visible) { e.rotation.y = uhr * .9 + i; e.position.y = e.userData.y + Math.sin(uhr * 1.6 + i) * .14; } });
    r.huerden.forEach((h, i) => { const e = teile.h[i]; if (h.um && !e.fall) e.fall = .001; if (!h.um && e.fall) { e.fall = 0; e.ob.position.set(0, e.oy, 0); e.ob.rotation.set(0, 0, 0); } if (e.fall && e.fall < 1) { e.fall = Math.min(1, e.fall + dt * 1.9); const t = e.fall; e.ob.position.set(0, e.oy + .4 * t - (e.oy + .25) * t * t, .9 * t); e.ob.rotation.x = t * 2.3; e.ob.rotation.z = t * .12; } });
    const pr = r.pr, ringe = pr && pr.art === 'ringe'; teile.ringe.forEach((e, i) => { e.g.visible = !!ringe && i >= pr.n; if (e.g.visible) { const jetzt = i === pr.n; e.m.emissiveIntensity = jetzt ? .75 + .3 * Math.sin(uhr * 4) : .08; e.i.opacity = jetzt ? .16 + .05 * Math.sin(uhr * 3) : .03; } });
    r.runen.forEach((q, i) => { const e = teile.runen[i], a = e.a || 0, n = q.an ? (pr && pr.art === 'runen' && pr.rest < 5 ? .55 + .45 * Math.sin(uhr * 11) : 1) : 0; e.a = a + (n - a) * Math.min(1, dt * 6); e.an(e.a); });
    hornGlut = Math.max(pr && pr.art === 'runen' ? .8 : 0, hornGlut - dt * 1.6); pferd.hornGlut(hornGlut); for (const n in teile.s) teile.s[n].visible = !pr; teile.ziel.visible = !!(pr && pr.ziel && pr.art !== 'ringe'); if (teile.ziel.visible) teile.ziel.position.set(pr.ziel.x, B.hoehe(pr.ziel.x, pr.ziel.z) + 12, pr.ziel.z);
    // Anzeige
    if ($('landen').hidden === r.fliegt) { $('landen').hidden = !r.fliegt; malen(); } $('landen').classList.toggle('wirkt', r.landet);
    let t = ''; if (pr) { const S = r.S; t = pr.art === 'sprung' ? pr.ok.size + ' von 7 sauber  ·  ' + (S.zeit ? 'noch ' + Math.ceil(Math.max(0, S.zeit - pr.zeit)) + ' s' : Math.floor(pr.zeit) + ' s') : pr.art === 'ringe' ? 'Ring ' + (pr.n + 1) + ' von 8' + (S.ringZeit ? '  ·  noch ' + Math.ceil(Math.max(0, pr.rest)) + ' s' : '') : r.runen.filter(q => q.an).length + ' von 6 Steinen  ·  noch ' + Math.ceil(Math.max(0, pr.rest)) + ' s'; }
    if (t !== auftragAlt) { auftragAlt = t; $('auftrag').textContent = t; } if (pr && pr.ziel) { const w = Math.atan2(-(pr.ziel.x - r.x), -(pr.ziel.z - r.z)) - r.w; $('pfeil').firstElementChild.style.transform = 'rotate(' + (-w * 57.3).toFixed(0) + 'deg)'; }
    if (r.S.kraft) $('kraft').firstElementChild.style.transform = 'scaleX(' + r.kraft.toFixed(2) + ')'; kartenUhr -= dt; if (kartenUhr <= 0) { kartenUhr = .1; karte(); }
    if (pferd.design().muster === 'sterne' && v > 8 && Math.random() < dt * 14) welt.spruehen(hilf.set(r.x + sx, r.y + 1.2, r.z + cz), 1, .6, '#cfc4ff', 1.2, .4);
    K.ritt(pferd.takt(), v, r.luft, r.schlaegt, r.nass, dt, Math.hypot(r.x - B.STALL.x, r.z - B.STALL.z) < 9);
  }
  function rittSchritt(dt) {
    eingabe.schneller = an('schneller'); eingabe.lenk = (an('rechts') ? 1 : 0) - (an('links') ? 1 : 0); eingabe.sprung = an('sprung'); eingabe.landen = an('landen'); if (pruefer) pruefer(r, eingabe); eingabe.sprungNeu = eingabe.sprung && !sprungAlt; sprungAlt = eingabe.sprung; eingabe.landenNeu = eingabe.landen && !landenAlt; landenAlt = eingabe.landen;
    const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n && r; i++) { r.schritt(dt / n, eingabe); eingabe.sprungNeu = eingabe.landenNeu = false; if (r.ereignisse.length) r.ereignisse.splice(0).forEach(ereignis); }
  }

  // ---------- Takt ----------
  let bilder = 0, summe = 0, langsam = 0, rechen = 0;
  function takt(jetzt) {
    requestAnimationFrame(takt); const roh = zuletzt ? (jetzt - zuletzt) / 1000 : 1 / 60, dt = Math.min(.05, roh); zuletzt = jetzt; if (pause.steht()) return; const a = performance.now(); uhr += dt;
    if (lage === 'ritt') { rittSchritt(dt); if (r) rittBild(dt); }
    else { pferd.bewege(dt, { tempo: 0, zeigt: lage === 'stall' && REITER[offen].n === 'Flügel' ? .92 : 0 }); if (lage === 'stufen') { soll.az += dt * .07; Object.assign(soll, { el: .13, d: 6.4, y: 1.4, z: 0 }); } stallKamera(dt); welt.licht(pferd.g.position, 7); }
    welt.belebe(dt); welt.male(); rechen += performance.now() - a;
    if (roh < .2) { bilder++; summe += roh; }
    if (bilder >= 40) { const m = summe / bilder; langsam = m > .0205 ? langsam + 1 : 0; if (langsam >= 2 && dichte > .8) { dichte = Math.max(.8, dichte - .2); langsam = 0; anpassen(); } else if (langsam >= 3 && welt.sparsam) { welt.sparsam(); welt.sparsam = null; langsam = 0; } if (messen) { const z = welt.zahlen(); $('messen').hidden = false; $('messen').textContent = Math.round(1 / m) + ' Bilder/s, Rechnen ' + (rechen / bilder).toFixed(1) + ' ms, Feinheit ' + dichte.toFixed(1) + ', Dreiecke ' + z.triangles; } bilder = 0; summe = rechen = 0; }
  }
  function anpassen() { welt.groesse(innerWidth, innerHeight, dichte); } window.addEventListener('resize', () => { if (welt) anpassen(); });
  setTimeout(() => {
    try { welt = B.neu($('bild')); pferd = P.neu(); } catch (e) { $('laden').textContent = 'Dieses Gerät kann das 3D-Bild leider nicht zeigen.'; return; }
    welt.szene.add(pferd.g); kleide(); festeTeile(); spielteile(null); maleKarte(); anpassen(); $('laden').hidden = true; stall(); Object.assign(kam, soll);
    window.Fantasiepferde = { lage: () => lage, ritt: () => r, merk: () => merk, pruefer: f => { pruefer = f; }, kleide: d => { Object.assign(D(), d); kleide(); maleAuswahl(); }, sicht: s => { merk.sicht = s; }, zahlen: () => welt.zahlen(), blick: () => ({ az: blick.az, el: blick.el, n: blick.finger.size }), kamera: () => welt.kamera };
    requestAnimationFrame(takt);
  }, 40);
})();
