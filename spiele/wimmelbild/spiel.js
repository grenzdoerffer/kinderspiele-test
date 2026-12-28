// Wimmelbild: Anzeige und Bedienung. Verschieben mit einem Finger oder der Maus, Größe mit zwei Fingern, Mausrad oder + und -.
(function () {
  'use strict';
  const $ = i => document.getElementById(i), L = window.WimmelLogik, S = window.WimmelSzenen, T = window.WimmelTon, DATEN = window.WimmelDaten = {};
  const V = '?v=202612281536', B = L.B, H = L.H, cv = $('bild'), cx = cv.getContext('2d'), wartezeit = 2600;
  let szene = 'markt', stufe = null, bild = null, bilder = {}, gefunden = new Set(), tipps = 0, tippRing = null, fertig = false;
  let breite = 0, hoehe = 0, dpr = 1, zoom = 1, ox = 0, oy = 0, flug = null, wellen = [], rahmen = 0, hTimer = 0, lauf = 0, leiste = 0;
  const merke = { lies(k) { try { return localStorage.getItem('kinderspiele.wimmelbild.' + k); } catch (e) { return null; } }, setze(k, w) { try { localStorage.setItem('kinderspiele.wimmelbild.' + k, w); } catch (e) { } } };

  // Trennstellen für schmale Karten
  const TEILE = 'Quietsche-ente Schornstein-feger Garten-zwerg Hand-spiegel Nuss-knacker Lebkuchen-herz Geigen-spieler Eich-hörnchen Schild-kröte Schaukel-pferd Gummi-stiefel Regen-schirm Vogel-käfig Brief-träger Dal-matiner Flaschen-post Seepferd-chen Rettungs-ring Schreib-maschine Meeres-schild-kröte Einsiedler-krebs Perl-muschel Schwert-fisch Helm-taucher Kapitäns-mütze Schatz-truhe Schall-platte Glüh-birne Teddy-bär Flaschen-schiff Piraten-flagge Taschen-lampe Thermos-kanne Schmetter-ling Garten-schere Garten-schlauch Federball-schläger Weihnachts-mann Nacht-wächter Advents-kranz Zucker-stange Weihnachts-socke Schnee-kugel Lebkuchen-mann Schlitt-schuhe Hand-schuhe Christbaum-kugel Kakao-becher Spielzeug-zug Wellen-sittich Bügel-eisen Schnee-besen Näh-maschine Zahn-bürste Kaffee-mühle Frühstücks-ei Fliegen-klatsche Woll-knäuel Stachel-schwein Wild-schwein Ameisen-bär Fleder-maus Schatz-karte Tropen-helm Eis-verkäufer Sonnen-creme Sonnen-brille Muschel-kette Schwimm-tier Hai-flosse Kokos-drink Vogel-haus Schub-karre Bienen-korb Marien-käfer Chamä-leon Pudel-mütze Wasch-bär Schrift-rolle Hexen-kessel Kristall-kugel Geld-beutel Schach-figur Pfeil-köcher Tinten-fass Zauber-trank Kerzen-ständer Putz-roboter Kellner-roboter Weltraum-hund Weltraum-katze Ring-planet Fern-bedienung Mond-lampe Schrauben-zieher Kopf-hörer Funk-gerät'.split(' ');
  const trennbar = {}; TEILE.forEach(t => { trennbar[t.replace(/-/g, '')] = t.replace(/-/g, '\u00AD'); });

  // ---------- Startbild ----------
  function startbild() {
    lauf++; bild = null; $('spiel-schirm').hidden = true; $('start-schirm').hidden = false; $('szenen').innerHTML = ''; $('stufen').innerHTML = '';
    for (const id of Object.keys(S)) {
      const k = document.createElement('button'); k.type = 'button'; k.dataset.szene = id; k.className = id === szene ? 'an' : '';
      const i = new Image(); i.src = 'szenen/' + id + '/vorschau.webp' + V; i.alt = ''; i.draggable = false; k.append(i, S[id].name);
      k.onclick = () => { szene = id; merke.setze('szene', id); startbild(); }; $('szenen').append(k);
    }
    for (const id of Object.keys(L.STUFEN)) {
      const k = document.createElement('button'), n = +merke.lies(szene + '.' + id) || 0, s = document.createElement('small'); k.type = 'button'; k.dataset.stufe = id;
      s.textContent = n ? n + '-mal geschafft' : L.STUFEN[id].zahl + ' Dinge suchen'; k.append(L.STUFEN[id].name, s); k.onclick = () => spielen(id); $('stufen').append(k);
    }
  }
  function lade(id) {
    if (bilder[id]) return bilder[id];
    const p = 'szenen/' + id + '/';
    const liste = DATEN[id] ? Promise.resolve() : new Promise((g, s) => { const k = document.createElement('script'); k.onload = g; k.onerror = s; k.src = p + 'daten.js' + V; document.head.append(k); });
    const v = liste.then(() => { const namen = ['hintergrund']; for (let i = 0; i < DATEN[id].seiten; i++) namen.push('teile' + i);
      return Promise.all(namen.map(n => new Promise((g, s) => { const b = new Image(); b.onload = () => g(b); b.onerror = s; b.src = p + n + '.webp' + V; }))); });
    bilder = { [id]: v }; v.catch(() => { delete bilder[id]; }); return v;   // nur eine Szene im Speicher halten
  }
  async function spielen(st, saat) {
    const meins = ++lauf; stufe = st; bild = null; fertig = false; gefunden = new Set(); tipps = 0; tippRing = null; wellen = []; flug = null;
    $('start-schirm').hidden = true; $('spiel-schirm').hidden = false; $('fertig').hidden = true; $('suchliste').innerHTML = ''; cx.clearRect(0, 0, cv.width, cv.height); sage('Bild wird aufgebaut …', true);
    let b; try { b = await lade(szene); } catch (e) { if (meins === lauf) sage('Das Bild lädt nicht. Bitte noch einmal versuchen.', true); return; }
    await new Promise(r => setTimeout(r, 30)); if (meins !== lauf) return;
    const alt = (merke.lies(szene + '.zuletzt') || '').split(',').filter(Boolean);
    const neu = L.bauen(S[szene], DATEN[szene], st, saat || Math.floor(Math.random() * 1e9) + 1, alt);
    neu.b = b; bild = neu; merke.setze(szene + '.zuletzt', neu.ziele.map(o => o.t.id).concat(alt).slice(0, 24).join(','));
    listeBauen(); masse(); zoom = Math.max(kleinster(), Math.max(breite / B, hoehe / H)); ox = (B - breite / zoom) / 2; oy = (H - hoehe / zoom) / 2; grenzen(); male();
    sage('Finde ' + neu.ziele.length + ' Dinge');
  }

  // ---------- Leiste mit den gesuchten Dingen ----------
  function listeBauen() {
    const l = $('suchliste'), n = bild.ziele.length, W = window.innerWidth, HH = window.innerHeight; l.innerHTML = '';
    const cs = getComputedStyle(l), innen = W - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let reihen = 1, k; const maxH = HH < 360 ? 46 : HH < 700 ? 60 : W < 480 ? 74 : 98;
    for (; reihen < 4; reihen++) { k = Math.floor((innen + 5) / Math.ceil(n / reihen)) - 5; if (k >= (HH < 480 ? 44 : 60) || (reihen === 3)) break; }
    k = Math.min(k, 104); const mitName = k >= 66 && HH >= 700, h = Math.min(maxH, mitName ? k + 16 : k);
    for (const o of bild.ziele) {
      const b = document.createElement('button'), c = document.createElement('canvas'), t = o.t; b.type = 'button'; b.dataset.id = t.id; b.style.width = k + 'px'; b.style.height = h + 'px'; b.setAttribute('aria-label', t.name);
      const cb = k - 10, ch = h - (mitName ? 28 : 8), f = Math.min(cb / t.w, ch / t.h), d = Math.min(2, window.devicePixelRatio || 1) ; c.width = cb * d; c.height = ch * d; c.style.width = cb + 'px'; c.style.height = ch + 'px';
      const z = c.getContext('2d'); z.imageSmoothingQuality = 'high'; z.scale(d, d); z.drawImage(bild.b[t.s + 1], t.x, t.y, t.w, t.h, (cb - t.w * f) / 2, (ch - t.h * f) / 2, t.w * f, t.h * f);
      if (stufe === 'schwer') { z.globalCompositeOperation = 'source-in'; z.fillStyle = '#5a4a40'; z.fillRect(0, 0, cb, ch); b.dataset.umriss = 1; }
      b.append(c); if (mitName) { const s = document.createElement('span'); s.textContent = trennbar[t.name] || t.name; b.append(s); }
      if (gefunden.has(o)) b.className = 'da';
      b.onclick = () => sage(t.name + (gefunden.has(o) ? ' ist gefunden' : '')); l.append(b);
    }
    leiste = l.offsetHeight;
  }

  // ---------- Ansicht ----------
  function masse() {
    breite = window.innerWidth; hoehe = $('spiel-schirm').clientHeight - leiste; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(breite * dpr); cv.height = Math.round(hoehe * dpr); cv.style.width = breite + 'px'; cv.style.height = hoehe + 'px';
  }
  const kleinster = () => Math.min(breite / B, hoehe / H), GROSS = 2;
  function grenzen() {
    zoom = Math.max(kleinster(), Math.min(GROSS, zoom)); const w = breite / zoom, h = hoehe / zoom;
    // etwas über den Rand hinaus, damit nichts dauerhaft unter den Knöpfen liegt
    ox = w >= B ? (B - w) / 2 : Math.max(0, Math.min(B - w + 110 / zoom, ox)); oy = h >= H ? (H - h) / 2 : Math.max(-78 / zoom, Math.min(H - h, oy));
  }
  function zoomen(f, x, y) { const wx = ox + x / zoom, wy = oy + y / zoom; zoom = Math.max(kleinster(), Math.min(GROSS, zoom * f)); ox = wx - x / zoom; oy = wy - y / zoom; grenzen(); male(); }
  function fliege(x, y, z) { flug = { t: performance.now(), a: [ox + breite / zoom / 2, oy + hoehe / zoom / 2, zoom], b: [x, y, Math.max(kleinster(), Math.min(GROSS, z))] }; male(); }
  const male = () => { if (!rahmen) rahmen = requestAnimationFrame(zeichne); };
  const schatten = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const z = c.getContext('2d'), g = z.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(45,25,10,0.5)'); g.addColorStop(0.6, 'rgba(45,25,10,0.28)'); g.addColorStop(1, 'rgba(45,25,10,0)'); z.fillStyle = g; z.fillRect(0, 0, 64, 64); return c; })();
  function zeichne(jetzt) {
    rahmen = 0; if (!bild) return; let weiter = false; const zeit = performance.now();
    if (flug) { const p = Math.min(1, (zeit - flug.t) / 650), e = p * p * (3 - 2 * p), m = i => flug.a[i] + (flug.b[i] - flug.a[i]) * e; zoom = m(2); ox = m(0) - breite / zoom / 2; oy = m(1) - hoehe / zoom / 2; grenzen(); if (p < 1) weiter = true; else flug = null; }
    const k = zoom * dpr; cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = S[szene].leiste; cx.fillRect(0, 0, cv.width, cv.height);
    cx.setTransform(k, 0, 0, k, -ox * k, -oy * k); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.save(); cx.beginPath(); cx.rect(0, 0, B, H); cx.clip(); cx.drawImage(bild.b[0], 0, 0, B, H);
    const x1 = ox + breite / zoom, y1 = oy + hoehe / zoom;
    for (const o of bild.reihenfolge) {
      if (o.x > x1 || o.y > y1 || o.x + o.b < ox || o.y + o.h + 12 < oy) continue; const t = o.t;
      if (!o.schwimmt) cx.drawImage(schatten, o.mx - o.rx * 1.25, o.tief - o.ry * 0.9, o.rx * 2.5, o.ry * 1.6);
      if (o.sp) { cx.save(); cx.translate(o.x + o.b, o.y); cx.scale(-1, 1); cx.drawImage(bild.b[t.s + 1], t.x, t.y, t.w, t.h, 0, 0, o.b, o.h); cx.restore(); }
      else cx.drawImage(bild.b[t.s + 1], t.x, t.y, t.w, t.h, o.x, o.y, o.b, o.h);
    }
    cx.restore();
    for (const o of gefunden) { const r = Math.max(o.b, o.h) / 2 + 9, d = 3.5 / zoom; cx.beginPath(); cx.arc(o.x + o.b / 2, o.y + o.h / 2, r, 0, 7); cx.lineWidth = d * 2; cx.strokeStyle = '#fff'; cx.stroke(); cx.lineWidth = d; cx.strokeStyle = '#2c9a45'; cx.stroke(); }
    if (tippRing) { const p = (zeit - tippRing.t) / wartezeit; if (p > 2) tippRing = null; else { weiter = true; const r = tippRing.r * (1 + 0.05 * Math.sin(zeit / 130)); cx.globalAlpha = Math.min(1, (2 - p) * 3); cx.beginPath(); cx.arc(tippRing.x, tippRing.y, r, 0, 7); cx.lineWidth = 12 / zoom; cx.strokeStyle = 'rgba(74,47,29,0.6)'; cx.stroke(); cx.lineWidth = 7 / zoom; cx.strokeStyle = '#ffd34d'; cx.stroke(); cx.globalAlpha = 1; } }
    wellen = wellen.filter(w => zeit - w.t < w.d);
    for (const w of wellen) { const p = (zeit - w.t) / w.d; weiter = true; cx.globalAlpha = 1 - p;
      if (w.gut) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = w.r + p * 70 / zoom; cx.beginPath(); cx.arc(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 7 * (1 - p * 0.6) / zoom, 0, 7); cx.fillStyle = ['#ffd34d', '#ff7a59', '#5cc46a', '#4aa8e0'][i % 4]; cx.fill(); }
      else { cx.beginPath(); cx.arc(w.x, w.y, (10 + p * 18) / zoom, 0, 7); cx.lineWidth = 4 / zoom; cx.strokeStyle = '#fff'; cx.stroke(); }
      cx.globalAlpha = 1; }
    if (weiter) male();
  }

  // ---------- Suchen ----------
  function sage(t, bleibt) { const h = $('hinweis'); h.textContent = t; h.className = 'da'; clearTimeout(hTimer); if (!bleibt) hTimer = setTimeout(() => { h.className = ''; }, 2000); }
  function antippen(sx, sy) {
    if (!bild || fertig) return; const x = ox + sx / zoom, y = oy + sy / zoom, weit = Math.min(70, 22 / zoom); let best = null, bd = Infinity, schon = false;
    for (const o of bild.ziele) { const d = L.abstand(bild, o, x, y, weit); if (d === Infinity) continue; if (gefunden.has(o)) { schon = true; continue; } if (d < bd) { bd = d; best = o; } }
    const jetzt = performance.now();
    if (!best) { if (!schon) { wellen.push({ x, y, t: jetzt, d: 350 }); T.daneben(); male(); } return; }
    gefunden.add(best); if (tippRing && tippRing.o === best) tippRing = null;
    wellen.push({ x: best.x + best.b / 2, y: best.y + best.h / 2, r: Math.max(best.b, best.h) / 2, t: jetzt, d: 800, gut: true });
    const k = $('suchliste').querySelector('[data-id="' + best.t.id + '"]'); if (k) k.className = 'da';
    male();
    if (gefunden.size === bild.ziele.length) { fertig = true; T.fertig(); const s = szene + '.' + stufe; merke.setze(s, (+merke.lies(s) || 0) + 1); const m = lauf; sage(best.t.name + '!');
      setTimeout(() => { if (m !== lauf) return; $('f-text').textContent = tipps ? 'Mit ' + tipps + (tipps === 1 ? ' Tipp' : ' Tipps') : 'Ganz ohne Tipp'; $('fertig').hidden = false; }, 1100); }
    else { T.fund(); sage(best.t.name + '! Noch ' + (bild.ziele.length - gefunden.size)); }
  }
  function tipp() {
    if (!bild || fertig) return; let o = bild.ziele.find(z => !gefunden.has(z)); const enger = tippRing && tippRing.o && !gefunden.has(tippRing.o); if (enger) o = tippRing.o;
    const r = enger && tippRing.r > 100 ? Math.max(o.b, o.h) / 2 + 22 : enger ? tippRing.r : 190, mx = o.x + o.b / 2, my = o.y + o.h / 2, a = Math.random() * 6.28, v = r > 100 ? 90 : 0;
    const x = Math.max(0, Math.min(B, mx + Math.cos(a) * v)), y = Math.max(0, Math.min(H, my + Math.sin(a) * v));
    if (!(enger && r === tippRing.r)) tipps++;
    tippRing = { o, x: enger && r === tippRing.r ? tippRing.x : x, y: enger && r === tippRing.r ? tippRing.y : y, r, t: performance.now() }; T.tipp(); sage(o.t.name + ' ist im Kreis'); fliege(x, y, Math.max(zoom, Math.min(breite, hoehe) / 620));
  }

  // ---------- Finger und Maus ----------
  const f = new Map(); let weg = 0, spanne = 0, schwung = null;
  const punkt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const paar = () => { const [a, b] = [...f.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  cv.addEventListener('pointerdown', e => { if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { } if (!f.size) weg = 0; f.set(e.pointerId, punkt(e)); flug = null; if (f.size === 2) { spanne = paar(); weg = 99; } });
  cv.addEventListener('pointermove', e => {
    const a = f.get(e.pointerId); if (!a || !bild) return; const n = punkt(e);
    if (f.size === 1) { weg += Math.hypot(n.x - a.x, n.y - a.y); f.set(e.pointerId, n); if (weg > 9) { ox -= (n.x - a.x) / zoom; oy -= (n.y - a.y) / zoom; grenzen(); male(); } return; }
    f.set(e.pointerId, n); if (f.size === 2) { const p = paar(); ox -= (p.x - spanne.x) / zoom; oy -= (p.y - spanne.y) / zoom; zoomen(p.d / spanne.d, p.x, p.y); spanne = p; }
  });
  const los = e => { const a = f.get(e.pointerId); if (!a) return; f.delete(e.pointerId); if (f.size === 2) spanne = paar(); if (e.type === 'pointerup' && !f.size && weg <= 9) antippen(a.x, a.y); };
  cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (bild) { flug = null; const p = punkt(e); zoomen(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0018), p.x, p.y); } }, { passive: false });
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  document.addEventListener('touchmove', e => { if (!e.target.closest('#start-schirm')) e.preventDefault(); }, { passive: false });
  const stufig = q => bild && fliege(ox + breite / zoom / 2, oy + hoehe / zoom / 2, zoom * q);
  $('plus-knopf').onclick = () => stufig(1.6); $('minus-knopf').onclick = () => stufig(1 / 1.6);
  $('tipp-knopf').onclick = tipp; $('ende-knopf').onclick = startbild; $('nochmal-knopf').onclick = () => spielen(stufe); $('ansehen-knopf').onclick = () => { $('fertig').hidden = true; sage('Zurück führt zum Startbild'); };
  let dTimer = 0; window.addEventListener('resize', () => { clearTimeout(dTimer); dTimer = setTimeout(() => { if (!bild) return; const mx = ox + breite / zoom / 2, my = oy + hoehe / zoom / 2; f.clear(); listeBauen(); masse(); ox = mx - breite / zoom / 2; oy = my - hoehe / zoom / 2; grenzen(); male(); }, 120); });
  if (S[merke.lies('szene')]) szene = merke.lies('szene');
  startbild();
  window.WimmelTest = { spielen: (sz, st, saat) => { szene = sz; return spielen(st, saat); }, ort: i => { const o = bild.ziele[i]; let s = null, n = 0; const Z = 3, W = Math.ceil(B / Z);
      let sx = 0, sy = 0; const l = []; bild.oben.forEach((v, k) => { if (v === o.nr) { l.push([k % W, Math.floor(k / W)]); sx += k % W; sy += Math.floor(k / W); } }); sx /= l.length; sy /= l.length;
      l.sort((a, b) => Math.hypot(a[0] - sx, a[1] - sy) - Math.hypot(b[0] - sx, b[1] - sy)); const x = (l[0][0] + 0.5) * Z, y = (l[0][1] + 0.5) * Z; return { id: o.t.id, x: (x - ox) * zoom, y: (y - oy) * zoom, wx: x, wy: y }; },
    zustand: () => ({ da: !!bild, ziele: bild && bild.ziele.length, gefunden: gefunden.size, zoom, ox, oy, breite, hoehe, tipps, fertig, teile: bild && bild.liste.length }), schau: (x, y, z) => { flug = null; zoom = z; ox = x - breite / z / 2; oy = y - hoehe / z / 2; grenzen(); male(); } };
})();
