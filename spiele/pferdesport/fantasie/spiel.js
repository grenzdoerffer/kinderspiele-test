// Ablauf: Stall mit Gestaltung, Stufenwahl, Ausritt. Gespeichert wird nur auf diesem Gerät.
(function () {
  'use strict';
  const T = window.THREE, P = window.Pferd, W = P.WAHL, K = window.Klang, R = window.Ritt, B = window.Welt, N = window.Nord, $ = id => document.getElementById(id), klemm = (v, a, b) => v < a ? a : v > b ? b : v, zufall = l => l[Math.floor(Math.random() * l.length)];
  const messen = location.hash === '#messen'; let lage = 'laden', welt = null, pferd = null, r = null, zuletzt = 0, dichte = Math.min(window.devicePixelRatio || 1, 2), uhr = 0;

  const HEIM = B.LAENDER.tal.STALL; let wechsel = false, unterwegs = null, sparsamAn = false;

  // ---------- Speichern ----------
  const ORT = 'kinderspiele.fantasiepferde', VORLAGE = { name: 'Silberwind', fell: 2, zeichen: 7, muster: 'seide', abz: 'ohne', auge: 0, maehne: 'wallend', schweif: 'wallend', mfarbe: 1, mfarbe2: 1, horn: 'spirale', hfarbe: 0, fluegel: 'feder', ffarbe: 11, ffarbe2: 1, sattel: 'mond', sfarbe: 1, kopfputz: 'ohne', kette: 'ohne', beine: 'ohne', schfarbe: 3, spur: 'ohne' };
  let merk = { pferde: [Object.assign({}, VORLAGE)], wahl: 0, frei: {}, kristalle: [], best: {}, sicht: 'reiter' };
  try { const g = JSON.parse(localStorage.getItem(ORT)); if (g && Array.isArray(g.pferde) && g.pferde.length) { merk = Object.assign(merk, g); merk.pferde = g.pferde.map(p => Object.assign({}, VORLAGE, p)); merk.wahl = klemm(g.wahl | 0, 0, g.pferde.length - 1); } } catch (e) { /* ohne Speicher spielbar */ }
  // Belohnungen aus den früheren Aufgaben im Nordlichtland bleiben erhalten
  for (const [a, n] of [['nord-sprung', 'nord-schlitten'], ['nord-ringe', 'nord-tanz'], ['nord-runen', 'nord-eis']]) if (merk.frei[a]) merk.frei[n] = true;
  const sichern = () => { try { localStorage.setItem(ORT, JSON.stringify(merk)); } catch (e) { /* voll oder gesperrt */ } };
  const D = () => merk.pferde[merk.wahl];
  const SCHLOSS = { 'sattel:drache': ['sprung', 'Der Drachenpanzer wartet am Ende des Sprungpfads.'], 'fluegel:licht': ['ringe', 'Die Lichtflügel gibt es für alle Himmelsringe.'], 'horn:kristall': ['runen', 'Die Kristallkrone gibt es, wenn alle Runen leuchten.'], 'maehne:feuer': ['kristalle', 'Flammen gibt es für 6 Lichtkristalle.'], 'schweif:feuer': ['kristalle', 'Flammen gibt es für 6 Lichtkristalle.'], 'sattel:winter': ['nord-schlitten', 'Die Winterdecke gibt es für die Schlittenfahrt im Nordlichtland.'], 'spur:eis': ['nord-tanz', 'Eisfunken gibt es für den Eistanz im Nordlichtland.'], 'spur:polar': ['nord-licht', 'Die Nordlichtspur gibt es für den Ritt durchs Nordlicht.'], 'kopfputz:nordlicht': ['nord-eis', 'Die Nordlichtkrone gibt es, wenn im Nordlichtland alles Eis geschmolzen ist.'] };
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
    { n: 'Schmuck', bild: [2.45, .10, 4.2, 1.42, -.45], t: [['form', 'kopfputz', 'Am Kopf'], ['form', 'kette', 'Um den Hals'], ['form', 'beine', 'An den Beinen'], ['farbe', 'schfarbe', 'Farbe', 'haar'], ['form', 'spur', 'Zauberspur beim Reiten']] },
    { n: 'Name', bild: [2.45, .12, 4.4, 1.6, -.4], t: null }, { n: 'Pferde', bild: [2.05, .16, 5.6, 1.25, 0], t: null }];
  let offen = 0; const STALLWINKEL = -1.45, kam = { az: 2.05, el: .16, d: 5.6, y: 1.25, z: 0 }, soll = Object.assign({}, kam);
  const mache = (art, o, eltern) => { const e = document.createElement(art); Object.keys(o).forEach(n => { if (n in e) e[n] = o[n]; else e.setAttribute(n, o[n]); }); if (eltern) eltern.appendChild(e); return e; };
  REITER.forEach((t, i) => { const b = mache('button', { type: 'button', textContent: t.n, role: 'tab', id: 'reiter-' + i }, $('reiter')); b.addEventListener('click', () => { K.spiel('tipp'); if (striegelt && (i === 1 || i === 2)) haarOrt(i); else { striegeln(false); oeffne(i); } }); });
  function oeffne(i) { offen = i; const b = REITER[i].bild; Object.assign(soll, { az: b[0], el: b[1], d: b[2], y: b[3], z: b[4] }); [...$('reiter').children].forEach((e, k) => e.setAttribute('aria-selected', k === i)); $('auswahl').scrollTop = 0; maleAuswahl(); }
  function setze(feld, wert) { const s = zu(feld, wert); if (s) { hinweis(s); return; } D()[feld] = wert; K.spiel('wahl'); kleide(); sichern(); markiere(); if (feld === 'muster') maleAuswahl(); }
  function kleide() { pferd.kleide(D()); pflegeZeigen(); $('titel').textContent = D().name; }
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
  function wuerfle() { delete D().pflege;
    const d = D(), f = feld => zufall(W[feld].filter(e => !zu(feld, e[0])))[0], c = l => Math.floor(Math.random() * W[l].length);
    ['muster', 'abz', 'maehne', 'schweif'].forEach(n => { d[n] = f(n); }); d.horn = Math.random() < .85 ? zufall(W.horn.slice(1).filter(e => !zu('horn', e[0])))[0] : 'ohne'; d.fluegel = Math.random() < .8 ? zufall(W.fluegel.slice(1).filter(e => !zu('fluegel', e[0])))[0] : 'ohne'; d.sattel = zufall(W.sattel.slice(1).filter(e => !zu('sattel', e[0])))[0];
    d.fell = c('fell'); do d.zeichen = c('fell'); while (d.zeichen === d.fell); d.mfarbe = c('haar'); d.mfarbe2 = c('haar'); d.ffarbe = Math.random() < .5 ? d.mfarbe : c('haar'); d.ffarbe2 = Math.random() < .6 ? d.mfarbe2 : c('haar'); d.hfarbe = c('hfarbe'); d.sfarbe = c('sfarbe'); for (const n of ['kopfputz', 'kette', 'beine', 'spur']) d[n] = Math.random() < .55 ? f(n) : 'ohne'; d.schfarbe = c('haar'); d.auge = c('auge'); d.name = neuerName(); K.spiel('wahl'); kleide(); sichern();
  }
  function knipse() { try { const alt = Object.assign({}, kam); Object.assign(kam, { az: 2.15, el: .14, d: 5.2, y: 1.3, z: 0 }); stallKamera(0, true); welt.male(); const c = document.createElement('canvas'), q = $('bild'), s = Math.min(q.width / 4, q.height / 3); c.width = 240; c.height = 180; c.getContext('2d').drawImage(q, (q.width - s * 4) / 2, (q.height - s * 3) / 2, s * 4, s * 3, 0, 0, 240, 180); D().bild = c.toDataURL('image/jpeg', .75); Object.assign(kam, alt); sichern(); } catch (e) { /* ohne Bild */ } }
  function musikKnopf() { const v = merk.musik !== false; $('musik').textContent = v ? 'Musik an' : 'Musik aus'; $('musik').setAttribute('aria-pressed', v); K.musikAn(v); }
  $('musik').addEventListener('click', () => { merk.musik = merk.musik === false; sichern(); K.wecken(); musikKnopf(); }); musikKnopf();
  $('zufall').addEventListener('click', () => { wuerfle(); maleAuswahl(); });
  let hinweisUhr = 0; function hinweis(t) { $('hinweis').textContent = t; $('hinweis').hidden = false; K.spiel('tipp'); clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => { $('hinweis').hidden = true; }, 2600); }
  const mitte = new T.Vector3();
  function stallKamera(dt, ohneVersatz) {
    const q = 1 - Math.exp(-dt * 4.5); if (dt) for (const n of ['az', 'el', 'd', 'y', 'z']) kam[n] += (soll[n] - kam[n]) * q;
    const k = welt.kamera, b = innerWidth, h = innerHeight, hoch = h > b && b <= 760, bank = lage !== 'stall' || ohneVersatz ? 0 : hoch ? 0 : (h <= 520 ? 342 : 408), unten = lage === 'stall' && hoch && !ohneVersatz ? h * .5 : 0, seite = Math.min(1.6, (b - bank) / (h - unten)), dz = kam.d * Math.max(1, (hoch ? 1.62 : 1.28) / seite), d = Math.min(dz, 6.5), az = kam.az + STALLWINKEL;
    mitte.set(Math.sin(STALLWINKEL) * kam.z, kam.y, Math.cos(STALLWINKEL) * kam.z).add(pferd.g.position);
    k.position.set(mitte.x + Math.sin(az) * Math.cos(kam.el) * d, mitte.y + Math.sin(kam.el) * d, mitte.z - Math.cos(az) * -Math.cos(kam.el) * d); k.position.y = Math.max(k.position.y, HEIM.h + .45); k.fov = Math.min(80, 2 * Math.atan(Math.tan(19 * Math.PI / 180) * dz / d) * 180 / Math.PI); k.setViewOffset(b, h, bank / 2, unten / 2, b, h); k.lookAt(mitte); k.updateProjectionMatrix();
  }
  // ---------- Striegeln ----------
  // Mähne und Schweif haben je acht Felder. Jedes Feld merkt sich, wie glatt es ist: .35 zerzaust, 1 glatt und glänzend.
  const ZAUS = .35, MATT = 480; let striegelt = false, haarP = null; const buerste = new Map();
  const pflege = () => { const d = D(); if (!Array.isArray(d.pflege) || d.pflege.length !== 16) d.pflege = Array(16).fill(ZAUS); return d.pflege; };
  function pflegeZeigen() { const p = pflege(); for (let i = 0; i < 16; i++) pferd.pflege[i] = p[i]; haarP = null; }
  // Nach etwa vier Minuten Reiten ist das Haar wieder zerzaust
  function zausen(dt) { const p = pflege(); for (let i = 0; i < 16; i++) pferd.pflege[i] = p[i] = Math.max(ZAUS, p[i] - dt * (1 - ZAUS) / 240); }
  function haarPunkte() { if (haarP) return haarP; haarP = []; pferd.haarTeile().forEach(m => { if (!m) return; const a = m.geometry.attributes.aP, n = a.count, s = Math.max(1, Math.floor(n / 260)); for (let i = 0; i < n; i += s) haarP.push([m, i, Math.min(15, Math.round(a.getY(i) / 16))]); }); return haarP; }
  const hv = new T.Vector3();
  function haarBei(x, y, weit) { const f = new Map(), b = innerWidth, h = innerHeight; for (const [m, i, z] of haarPunkte()) { m.getVertexPosition(i, hv); hv.applyMatrix4(m.matrixWorld).project(welt.kamera); if (hv.z > 1) continue; const d = Math.hypot((hv.x * .5 + .5) * b - x, (.5 - hv.y * .5) * h - y); if (d < weit) f.set(z, Math.max(f.get(z) || 0, 1 - d / weit * .6)); } return f; }
  function strich(id, x, y) {
    const a = buerste.get(id), w = Math.hypot(x - a.x, y - a.y); if (w < 7) return; const p = pflege(), f = haarBei(x, y, 80), vor = p.every(v => v > .97); a.x = x; a.y = y; a.weg += w; $('buerste').style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + klemm((x - a.x0) * .06, -14, 14) + 'deg)';
    f.forEach((g, z) => { pferd.pflege[z] = p[z] = Math.min(1, p[z] + Math.min(w, 60) / MATT * g); }); if (!f.size || a.weg < 70) return; a.weg = 0; K.spiel('striegel');
    hv.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(welt.kamera).sub(welt.kamera.position).normalize().multiplyScalar(kam.d * .82).add(welt.kamera.position); welt.spruehen(hv, 3, .25, '#ffe9b0', .7, .3);
    const fertig = l => l.every(v => v > .97); if (!vor && fertig(p)) { K.spiel('frei'); hinweis('Mähne und Schweif glänzen!'); welt.spruehen(hv, 60, .9, '#ffe3a0', 1.6, .5); } sichern();
  }
  function striegeln(an) { striegelt = an; $('striegel').setAttribute('aria-pressed', an); $('striegel').lastElementChild.textContent = an ? 'Fertig' : 'Striegeln'; $('striegelort').hidden = !an; if (!an) { buerste.clear(); $('buerste').hidden = true; } }
  const HAARSICHT = { 1: [2.12, .10, 2.15, 1.42, -.52], 2: [.42, .10, 2.7, 1.05, .82] }; function haarOrt(i) { if (offen !== i) oeffne(i); const b = HAARSICHT[i]; Object.assign(soll, { az: b[0], el: b[1], d: b[2], y: b[3], z: b[4] }); $('striegelort').textContent = i === 1 ? 'Zum Schweif' : 'Zur Mähne'; }
  $('striegelort').addEventListener('click', () => { K.spiel('tipp'); haarOrt(offen === 1 ? 2 : 1); });
  $('striegel').addEventListener('click', () => {
    if (striegelt) { K.spiel('tipp'); striegeln(false); sichern(); return; } const t = pferd.haarTeile(); if (!t[0] && !t[1]) { hinweis('Diese Frisur braucht keinen Striegel. Nimm eine wallende Mähne.'); return; }
    K.spiel('wahl'); striegeln(true); haarOrt(t[0] && (offen !== 2 || !t[1]) ? 1 : 2); hinweis('Streiche mit dem Finger über das Haar');
  });

  // Drehen mit dem Finger, Abstand mit zwei Fingern oder Mausrad
  const zieh = new Map();
  $('bild').addEventListener('pointerdown', e => {
    if (lage !== 'stall') return; if (striegelt && !zieh.size && !buerste.size) { buerste.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, weg: 0 }); $('buerste').style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; $('buerste').hidden = false; return; }
    if (buerste.size) { for (const [id, a] of buerste) zieh.set(id, [a.x, a.y]); buerste.clear(); $('buerste').hidden = true; }
    zieh.set(e.pointerId, [e.clientX, e.clientY]); });
  window.addEventListener('pointermove', e => { if (buerste.has(e.pointerId)) { strich(e.pointerId, e.clientX, e.clientY); return; } const a = zieh.get(e.pointerId); if (!a || lage !== 'stall') return; if (zieh.size === 1) { soll.az = kam.az -= (e.clientX - a[0]) * .008; soll.el = kam.el = klemm(kam.el + (e.clientY - a[1]) * .005, -.08, 1.1); } else { const o = [...zieh.entries()].find(q => q[0] !== e.pointerId)[1], v = Math.hypot(a[0] - o[0], a[1] - o[1]), n = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (n > 10) soll.d = kam.d = klemm(kam.d * v / n, 1.8, 11); } a[0] = e.clientX; a[1] = e.clientY; });
  $('bild').addEventListener('wheel', e => { if (lage === 'stall') { e.preventDefault(); soll.d = klemm(soll.d * (e.deltaY > 0 ? 1.1 : .9), 1.8, 11); } }, { passive: false });

  // ---------- Bildschirme ----------
  function zeige(n) { lage = n; striegeln(false); $('stall').hidden = n !== 'stall'; $('stufen').hidden = n !== 'stufen'; $('ritt').hidden = n !== 'ritt'; if (n !== 'ritt') { pause.spielt(false); loslassen(); K.still(); $('meldung').className = ''; } }
  function stall() { zeige('stall'); $('los').textContent = unterwegs ? 'Weiterreiten' : 'Losreiten'; if (r) { r = null; spielteile(null); } pferd.g.position.set(HEIM.x, HEIM.h + .13, HEIM.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); oeffne(offen); }
  function stufenwahl() { unterwegs = null; if (B.L.name !== 'tal') { const alt = r; r = null; if (alt) alt.abbrechen(); zeige('stufen'); dunkel(B.LAENDER.tal.titel, () => { land('tal'); heim(); }); return; } if (r) { r = null; spielteile(null); pferd.g.position.set(HEIM.x, HEIM.h + .13, HEIM.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); } zeige('stufen'); }
  // Das gerettete Fohlen steht im Stall neben dem Pferd
  let fohlen = null;
  function stallFohlen(dt) {
    if (B.L.STALL && merk.frei['nord-faehrte'] && !fohlen) { fohlen = { g: null, uhr: 0 }; const f = fohlen; N.laden().then(() => { if (fohlen !== f || !B.L.STALL) return; f.g = N.bild(welt).figur('fohlen', true); f.g.position.set(HEIM.x - 2.35, HEIM.h + .13, HEIM.z - .35); f.g.rotation.y = -2.15; welt.szene.add(f.g); }); }
    if (fohlen && fohlen.g && fohlen.g.userData.u) { fohlen.uhr += dt; fohlen.g.userData.u.uN.value = fohlen.uhr * 1.3; }
  }
  function heim() { tonWeg(); pferd.g.position.set(HEIM.x, HEIM.h + .13, HEIM.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); K.land('tal'); }
  $('los').addEventListener('click', () => { K.wecken(); K.spiel('wahl'); knipse(); if (unterwegs) weiterreiten(); else stufenwahl(); });
  $('stufen-zurueck').addEventListener('click', () => { K.spiel('tipp'); stall(); });
  document.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => losreiten(b.dataset.stufe)));
  $('ende').addEventListener('click', stufenwahl);
  $('umstylen').addEventListener('click', () => { if (!r || wechsel) return; K.spiel('wahl'); unterwegs = r; r = null; r_aus(); stall(); });
  function r_aus() { spielteile(null); pferd.hornGlut(0); tonWeg(); }
  function tonWeg() { if (sichtVorher !== null) { merk.sicht = sichtVorher; sichtVorher = null; sichern(); } if (nordTon.f) { nordTon.f = null; nordTon.a = 0; pferd.haarTon(null, 0); } }
  function weiterreiten() { const d = D(); r = unterwegs; unterwegs = null; Object.assign(r.kann, { fluegel: d.fluegel !== 'ohne', horn: d.horn !== 'ohne' }); r.abbrechen(); r.x = HEIM.x; r.z = HEIM.z - 2; r.y = HEIM.h + .06; r.w = r.gl = 0; r.tempo = 0; spielteile(r); teile.k.forEach((k, i) => { if (r.geholt.has(i)) k.visible = false; }); zeige('ritt'); pause.spielt(true); anfahrt = 0; kamNeu = true; knoepfe(d); K.land('tal'); }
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
  ['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => { zieh.delete(e.pointerId); if (buerste.delete(e.pointerId)) $('buerste').hidden = true; blickLos(e.pointerId); if (finger.delete(e.pointerId)) malen(); }));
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
  let teile = null, nordBild = null; const FARBE = { sprung: '#ffb65c', ringe: '#7cc4ff', runen: '#7af0c8', tanz: '#7cd8ff', eis: '#ffb65c', faehrte: '#e6ecff', licht: '#6dffb4', schlitten: '#ff8a7a' }, NAME = {};
  function festeTeile() {
    teile = { k: [], ringe: [], h: [] }; Object.assign(NAME, B.L.NAME);
    const S = R.START; if (B.L.eigen) for (const n in S) welt.tor(S[n].x, S[n].z, S[n].ry, B.hoehe(S[n].x, S[n].z), FARBE[n]); else { const t0 = B.L.PFAD.getTangentAt(0); welt.tor(S.sprung.x, S.sprung.z, Math.atan2(t0.x, t0.z), B.hoehe(S.sprung.x, S.sprung.z), FARBE.sprung); welt.tor(S.ringe.x, S.ringe.z, 0, B.hoehe(S.ringe.x, S.ringe.z), FARBE.ringe); }
    teile.s = {}; for (const n in S) teile.s[n] = welt.lichtsaeule(S[n].x, B.hoehe(S[n].x, S[n].z) - 1, S[n].z, 1.5, 46, FARBE[n]);
    teile.ziel = welt.lichtsaeule(0, 0, 0, .45, 26, '#ffd98a', .32); teile.ziel.visible = false; teile.runen = R.RUNEN.map(q => welt.runenstein(q.x, q.z));
    R.KRISTALLE.forEach(q => { const g = welt.kristall(new T.Vector3(q.x, q.y, q.z)); g.visible = false; teile.k.push(g); });
  }
  const wegwerfen = g => { welt.szene.remove(g); g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); };
  function spielteile(s) {
    teile.h.forEach(h => welt.szene.remove(h.g)); teile.ringe.forEach(q => wegwerfen(q.g)); if (nordBild) nordBild.weg(); teile.h = []; teile.ringe = []; teile.k.forEach(k => { k.visible = !!s; }); teile.ziel.visible = false; for (const n in teile.s) teile.s[n].visible = !!s; if (!s) return;
    teile.h = s.huerden.map(h => welt.huerde(h.x, h.z, h.ry, h.y, h.art, h.h)); teile.ringe = R.RINGE.map((p, i) => { const a = i ? R.RINGE[i - 1] : [R.START.ringe.x, 8, R.START.ringe.z]; const q = welt.ring(new T.Vector3(...p), new T.Vector3(p[0] - a[0], p[1] - a[1], p[2] - a[2]).normalize(), s.S.ring); q.g.visible = false; return q; });
  }
  // Landschaft aufbauen und durch den Tunnel wechseln
  function land(name) { if (welt) { teile.ringe.forEach(q => wegwerfen(q.g)); if (nordBild) nordBild.weg(); nordBild = null; fohlen = null; welt.entsorge(pferd.g); } B.waehle(name); welt = B.neu($('bild')); welt.szene.add(pferd.g); pferd.male(welt.maler); if (B.L.eigen) nordBild = N.bild(welt); festeTeile(); spielteile(null); maleKarte(); anpassen(); if (sparsamAn) welt.sparsam(); }
  // Grobes und feines Pferd und die ganze Landschaft vorab zur Grafikkarte bringen, solange das Bild noch verdeckt ist
  function vorwaermen() { if (nordBild && !nordBild.vorrat) { const v = nordBild.vorrat = new T.Group(); v.visible = false; for (const n of ['fuchs', 'eule', 'kitz', 'fohlen', 'schlitten']) if (N.hat(n)) v.add(nordBild.figur(n)); welt.szene.add(v); } pferd.abstand(9); welt.aufwaermen(); pferd.abstand(0); welt.aufwaermen(); }
  function dunkel(text, tu) { wechsel = true; const d = $('dunkel'); d.textContent = text; d.className = 'da'; setTimeout(() => requestAnimationFrame(() => { tu(); zuletzt = 0; setTimeout(() => { d.className = ''; wechsel = false; }, 60); }), 520); }
  function reise(t) {
    const kann = r.kann, stufe = r.stufe, von = B.L.name; r.abbrechen(); K.spiel('tunnel');
    wechsel = true; N.laden().then(() => dunkel(t.name, () => { land(t.nach); const g = B.L.TORE.find(q => q.nach === von), l = Math.hypot(g.x, g.z), ax = g.x / l, az = g.z / l; if (lage !== 'ritt') return; aufbrechen(stufe, kann, { x: g.x + ax * 5, z: g.z + az * 5, w: Math.atan2(ax, az), tempo: 6 }); K.land(t.nach); melde(B.L.titel, t.nach === 'nord' ? 'Fünf Lichtsäulen, fünf neue Abenteuer' : '', 4600); vorwaermen(); }));
  }
  // Karte einmal malen
  const kartenGrund = document.createElement('canvas'); function maleKarte() { const n = 280; kartenGrund.width = kartenGrund.height = n; const g = kartenGrund.getContext('2d'), b = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / n - .5) * 640, z = (j / n - .5) * 640, h = B.hoehe(x, z), l = klemm(1 + (h - B.hoehe(x - 5, z + 5)) * .07, .6, 1.5), schnee = B.L.nacht, c = schnee ? (h < -.2 ? [92, 150, 178] : h < 42 ? [196 - h, 208 - h, 226 - h * .6] : [128, 138, 160]) : h < -.2 ? [38, 82, 104] : h < 1.8 ? [170, 150, 108] : h < 42 ? [74 + h, 96 + h * .6, 52 + h * .5] : [150, 148, 145], k = (j * n + i) * 4; for (let q = 0; q < 3; q++) b.data[k + q] = c[q] * (h < -.2 ? 1 : l); b.data[k + 3] = 255; } g.putImageData(b, 0, 0); g.fillStyle = 'rgba(190,170,215,.75)'; B.L.INSELN.forEach(o => { g.beginPath(); g.arc(140 + o.x * n / 640, 140 + o.z * n / 640, o.r * n / 640, 0, 7); g.fill(); }); }
  function karte() {
    const g = $('karte').getContext('2d'), q = 280 / 640, X = x => 140 + x * q, punkt = (x, z, f, a) => { g.fillStyle = f; g.strokeStyle = '#11161c'; g.lineWidth = 2; g.beginPath(); g.arc(X(x), X(z), a, 0, 7); g.fill(); g.stroke(); }; g.drawImage(kartenGrund, 0, 0);
    if (B.L.STALL) { const x = X(B.L.STALL.x), y = X(B.L.STALL.z); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 17, y - 3); g.lineTo(x + 12, y - 3); g.lineTo(x + 12, y + 13); g.lineTo(x - 12, y + 13); g.lineTo(x - 12, y - 3); g.lineTo(x - 17, y - 3); g.closePath(); g.strokeStyle = '#11161c'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#ffd98a'; g.fill(); g.fillStyle = '#7a3f1c'; g.fillRect(x - 5, y + 2, 10, 11); }
    R.KRISTALLE.forEach((k, i) => { if (!r.geholt.has(i)) punkt(k.x, k.z, '#c9ecff', 4.5); }); for (const n in R.START) punkt(R.START[n].x, R.START[n].z, FARBE[n], 9); if (r.pr && r.pr.ziel) punkt(r.pr.ziel.x, r.pr.ziel.z, '#fff', 8);
    g.save(); g.translate(X(r.x), X(r.z)); g.rotate(-r.w); g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  // ---------- Ausritt ----------
  let meldUhr = 0, anfahrt = 0, sprungAlt = false, landenAlt = false, hornGlut = 0, kamP = new T.Vector3(), kamZ = new T.Vector3(), kamNeu = true, neig = [0, 0], fern = 0;
  function melde(t, u, dauer) { const m = $('meldung'); m.firstElementChild.textContent = t; m.lastElementChild.textContent = u || ''; m.className = 'da'; clearTimeout(meldUhr); meldUhr = setTimeout(() => { m.className = ''; }, dauer || 2600); }
  function losreiten(stufe) { const d = D(); K.wecken(); aufbrechen(stufe, { fluegel: d.fluegel !== 'ohne', horn: d.horn !== 'ohne' }, null); melde(d.name, d.fluegel !== 'ohne' ? 'Fliegen: tippen zum Springen, halten zum Steigen' : 'Reite zu den Lichtsäulen', 4200); }
  function aufbrechen(stufe, kann, ort) {
    const d = D(); r = R.neu(stufe, kann, welt.hindernis, ort); spielteile(r); teile.runen.forEach(q => q.an(0)); zeige('ritt'); pause.spielt(true); $('umstylen').hidden = !r.innen; anfahrt = 0; kamNeu = true; neig = [0, 0]; sprungAlt = landenAlt = false; hornGlut = 0; blickVor(); $('landen').hidden = true; knoepfe(d); $('kristalle').textContent = '0 von 12 Kristallen'; auftragAlt = ''; $('auftrag').textContent = '';
    if (!merk.geschaut) { const q = r; setTimeout(() => { if (r === q && !r.pr && !merk.geschaut && !pause.steht()) melde('Umschauen', 'Mit dem Finger über das Bild ziehen', 4000); }, 5200); }
  }
  function knoepfe(d) { const f = d.fluegel !== 'ohne'; tasteAlt = ''; $('sprung').hidden = false; $('sprung').firstElementChild.textContent = f ? 'Fliegen' : 'Sprung'; $('kraft').hidden = !(r.S.kraft && f); }
  const zahl = v => v.toFixed(1).replace('.', ',');
  function freischalten(n, text) { if (merk.frei[n]) return ''; merk.frei[n] = true; sichern(); setTimeout(() => K.spiel('frei'), 900); return 'Neu im Stall: ' + text; }
  const GEWINN = { sprung: 'Drachenpanzer', ringe: 'Lichtflügel', runen: 'Kristallkrone', 'nord-schlitten': 'Winterdecke', 'nord-tanz': 'Eisfunken', 'nord-eis': 'Nordlichtkrone', 'nord-licht': 'Nordlichtspur', 'nord-faehrte': 'Das Fohlen wohnt jetzt bei dir' };
  const nordTon = { f: null, a: 0 };
  const pos = new T.Vector3();
  function ereignis(e) {
    const v = e.wert; pos.set(r.x, r.y, r.z); K.spiel(e.n === 'frei' ? 'eisBricht' : e.n, e.n === 'geschafft' || e.n === 'verloren' ? 0 : v);
    if (e.n === 'kristall') { const k = teile.k[v]; k.visible = false; welt.spruehen(k.position, 60, 3.2, '#9fdcff', 1.2); const ks = B.L.nacht ? (merk.kristalleNord = merk.kristalleNord || []) : merk.kristalle; if (!ks.includes(v)) { ks.push(v); sichern(); } const n = r.geholt.size; $('kristalle').textContent = n + ' von 12 Kristallen'; let t = ''; if (merk.kristalle.length >= 6) t = freischalten('kristalle', 'Flammenmähne und Flammenschweif'); if (n === 12) melde('Alle Lichtkristalle!', t, 5000); else if (t) melde('Lichtkristalle', t, 5000); }
    else if (e.n === 'beginn') { const S = r.S; melde(NAME[v], B.L.eigen ? N.START_TEXT[v] : v === 'sprung' ? 'Überspringe die 7 Hürden' + (S.zeit ? ' in ' + S.zeit + ' Sekunden' : '') : v === 'ringe' ? 'Fliege durch alle 8 Ringe' : 'Bringe alle 6 Steine zum Leuchten', B.L.eigen ? 4600 : 3400); welt.spruehen(pos.setY(r.y + 1.5), 50, 3, FARBE[v], 1); }
    else if (e.n === 'brauche') melde(NAME[v], v === 'ringe' ? 'Dafür braucht dein Pferd Flügel.' : 'Dafür braucht dein Pferd ein Horn.', 3600);
    else if (e.n === 'tunnel') reise(v);
    else if (e.n === 'figur') melde(v, 'Folge den Lichtpunkten', 2200);
    else if (e.n === 'perle') welt.spruehen(pos.setY(.15), 7, .9, '#8fe6ff', .8, .4);
    else if (e.n === 'figurFertig') { melde('Wunderschön!', v.letzte ? '' : 'Die nächste Figur wartet', 2200); v.perlen.forEach((q, i) => { if (i % 2) welt.spruehen(pos.set(q.x, .2, q.z), 5, 1.3, i % 4 > 1 ? '#8fe6ff' : '#d9a8ff', 1.8, -1.2); }); }
    else if (e.n === 'figurNochmal') melde('Fast!', 'Bleib näher an der Linie. Noch einmal', 2800);
    else if (e.n === 'frei') { if (v.lampe !== undefined) r.runen[v.lampe].an = 1; welt.spruehen(pos.set(v.x, v.y + 1.1, v.z), 90, 3.2, '#bfeaff', 1.1, 6); hornGlut = 2.4; }
    else if (e.n === 'gefunden') { const f = r.pr.fohlen; melde('Da ist es!', 'Reite langsam zum Tor zurück, das Fohlen folgt dir', 4600); welt.spruehen(pos.set(f.x, B.hoehe(f.x, f.z) + 1, f.z), 60, 1.8, '#ffe3a0', 1.6, -.4); }
    else if (e.n === 'ruft') melde('Warte!', 'Das Fohlen kommt nicht hinterher. Reite zu ihm', 3000);
    else if (e.n === 'band') { const f = N.FARBEN[v - 1]; nordTon.f = f; nordTon.a = 0; nordTon.an = true; welt.spruehen(pos.setY(r.y + 1.6), 110, 5, f, 1.5, 0); }
    else if (e.n === 'verliert') { melde('Oh nein!', 'Hol das Geschenk zurück oder reite weiter', 2000); }
    else if (e.n === 'holt') { melde('Wieder da!', '', 1200); welt.spruehen(pos.setY(r.y + .8), 30, 2, '#ffd98a', .9); }
    else if (e.n === 'stall') { $('umstylen').hidden = !v; if (v && r.uhr > 3) melde('Im Stall', 'Hier kannst du dein Pferd umstylen', 3000); }
    else if (e.n === 'rand') melde('Hier geht es nicht weiter', 'Suche das Tor im Berg', 2200);
    else if (e.n === 'sauber') { if (r.pr && r.pr.art === 'sprung') melde('Sauber!', '', 1000); welt.spruehen(pos.setY(r.y + .8), 26, 2, '#ffd98a', .9); }
    else if (e.n === 'gerissen') { teile.h[v].fall = .001; if (r.pr) melde('Gerissen', '', 1000); }
    else if (e.n === 'ring') { const p = R.RINGE[v - 1]; welt.spruehen(pos.set(p[0], p[1], p[2]), 70, 4.5, '#ffd98a', 1.1); }
    else if (e.n === 'rune') { hornGlut = 2.4; welt.spruehen(pferd.haupt().clone().add(pos.set(0, .5, 0)), 40, 2, '#7fe0ff', 1); }
    else if (e.n === 'gleitet') melde('Die Flügel tragen dich', 'Fliegen halten zum Steigen', 2600);
    else if (e.n === 'wind') melde('Zauberwind', 'Er trägt dein Pferd sanft hinunter', 2800);
    else if (e.n === 'schwimmt') { if (!r.schonGeschwommen) { r.schonGeschwommen = true; melde('Dein Pferd schwimmt', '', 1800); } }
    else if (e.n === 'platsch') welt.spruehen(pos.setY(.1), 60, 3, '#dff4ff', .8, 9);
    else if (e.n === 'landung') { if (v > 3) welt.spruehen(pos.setY(r.y + .1), 16, 1.4, '#8d7a58', .6, 3); }
    else if (e.n === 'geschafft') {
      const b = (merk.best[r.stufe] = merk.best[r.stufe] || {}), art = (B.L.nacht ? 'nord-' : '') + v.art, alt = b[art], neu = !alt || v.zeit < alt; if (neu) b[art] = v.zeit; sichern(); const t = freischalten(art, GEWINN[art]);
      melde(NAME[v.art] + ' geschafft', (v.art === 'sprung' ? v.ok + ' von 7 sauber, ' : v.art === 'schlitten' ? v.ok + ' von 6 Geschenken, ' : '') + zahl(v.zeit) + ' Sekunden' + (t ? '. ' + t : neu && alt ? '. Neue Bestzeit!' : ''), 6000); welt.spruehen(pos.setY(r.y + 2.5), 160, 6, FARBE[v.art], 2);
    } else if (e.n === 'verloren') melde(v.grund === 'zeit' ? 'Die Zeit ist um' : 'Fast geschafft', v.art === 'sprung' ? v.ok + ' von 7 sauber, du brauchst ' + r.S.sauber : v.grund === 'gaben' ? 'Nur ' + v.ok + ' Geschenke, du brauchst ' + N.STUFEN[r.stufe].gaben : v.grund === 'schnee' ? 'Die Spur ist zugeschneit. Versuch es gleich noch einmal' : 'Versuch es gleich noch einmal', 3800);
  }
  let auftragAlt = '', kartenUhr = 0; const eingabe = { schneller: false, lenk: 0, sprung: false, sprungNeu: false, landen: false, landenNeu: false }; let pruefer = null;
  const zf = new T.Vector3(), hilf = new T.Vector3();
  // Außenkamera um das Pferd herum: geglätteter Platz, gedreht um den Blick des Fingers, nie im Boden
  const platz = new T.Vector3();
  // Kamera bleibt im Stall oder im Tunnel, wenn das Pferd drin ist, und sonst draußen
  function drinnenBleiben(p) {
    const S = B.L.STALL, M = B.STALLMASS;
    if (S && r.innen) { const vorn = S.z - M.z, imTor = Math.abs(p.x - S.x) < M.tor - .5; p.x = klemm(p.x, S.x - M.x + .5, S.x + M.x - .5); if (!imTor) p.z = Math.max(p.z, vorn + .5); p.z = Math.min(p.z, S.z + M.z - .5); p.y = klemm(p.y, S.h + .5, p.z < vorn + .4 ? S.h + 4.6 : S.h + 4.9); }
    else if (S && B.imStall(p.x, p.z, .4) && p.y < B.dach(p.x) + .6) { if (Math.abs(r.x - S.x) < M.tor && r.z < S.z) { p.x = klemm(p.x, S.x - M.x + .5, S.x + M.x - .5); p.y = Math.min(p.y, S.h + 4.4); } else p.y = B.dach(p.x) + .8; }
    const t = B.imTunnel(r.x, r.z), u = B.imTunnel(p.x, p.z); if (u && u.l > -1 && p.y < u.t.h + 14) { const T_ = u.t, R_ = Math.hypot(T_.x, T_.z), ax = T_.x / R_, az = T_.z / R_, q = (p.x - T_.x) * -az + (p.z - T_.z) * ax, k = klemm(q, -4, 4) - q; p.x += -az * k; p.z += ax * k; p.y = Math.min(p.y, T_.h + 5.4); } return p;
  }
  function blickPlatz() {
    const y = r.y + 1.75, dx = kamP.x - r.x, dy = kamP.y - y, dz = kamP.z - r.z, c = Math.cos(blick.az), s = Math.sin(blick.az), flach = Math.hypot(dx, dz) || .001, weit = Math.hypot(flach, dy), h0 = Math.atan2(dy, flach), h = klemm(h0 - blick.el, Math.min(h0, -.3), 1.3), q = weit * Math.cos(h) / flach;
    platz.set(r.x + (dx * c + dz * s) * q, y + weit * Math.sin(h), r.z + (dz * c - dx * s) * q); platz.y = Math.max(platz.y, Math.max(0, B.hoehe(platz.x, platz.z)) + .7); return drinnenBleiben(platz);
  }
  function rittBild(dt) {
    const v = r.tempo, g = pferd.g, sx = Math.sin(r.w), cz = Math.cos(r.w); g.position.set(r.x, r.y, r.z);
    const vorn = r.luft ? 0 : Math.max(-1.32, B.boden(r.x - sx * .55, r.z - cz * .55, r.y + .5)), hint = r.luft ? 0 : Math.max(-1.32, B.boden(r.x + sx * .7, r.z + cz * .7, r.y + .5)), nk = r.luft ? (r.fliegt ? klemm(r.vy * .035, -.2, .22) : 0) : klemm(Math.atan2(vorn - hint, 1.25), -.55, .55), rk = -r.lenk * klemm(v / 14, 0, 1) * (r.fliegt ? .42 : .11), q = 1 - Math.exp(-dt * 9); neig[0] += (nk - neig[0]) * q; neig[1] += (rk - neig[1]) * q; g.rotation.set(neig[0], r.w, neig[1], 'YXZ');
    pferd.bewege(dt, { tempo: r.luft ? v : Math.max(v, Math.abs(r.lenk) > .3 ? 1.1 : 0), dreh: r.lenk, luft: r.luft, steigt: r.vy, fliegt: r.fliegt, schlaegt: r.schlaegt, schwimmt: r.schwimmt }); g.updateMatrixWorld(true);
    { const t = r.luft ? 0 : klemm(-r.y, 0, 1.32); welt.bugwelle(r.x, r.z, r.w, t > .05 ? klemm(t / 1.1, 0, 1) : 0, v); if (t > .1 && t < 1.2 && v > 2 && Math.random() < dt * (4 + v * 2)) welt.spruehen(hilf.set(r.x - sx * .5, .05, r.z - cz * .5), 5, 1 + v * .12, '#dff4ff', .55, 9); if (r.wind) welt.spruehen(hilf.set(r.x + (Math.random() - .5) * 1.6, r.y + Math.random() * 1.8, r.z + (Math.random() - .5) * 1.6), 2, .5, Math.random() < .5 ? '#ffd98a' : '#bfe4ff', 1.3, -1.5); }
    // Kamera: Schwenk von außen in die Reitersicht
    anfahrt = Math.min(1, anfahrt + dt / 2.6); const innen = merk.sicht === 'reiter', zielF = innen ? (anfahrt * anfahrt * (3 - 2 * anfahrt)) : 0; fern += ((zielF) - fern) * (1 - Math.exp(-dt * 3.4)); if (kamNeu) fern = 0;
    const s = 1 - fern, b = Math.sin(pferd.takt() * 6.283) * klemm((v - 5) / 8, 0, 1) * (r.luft ? 0 : .035), hoch = innerHeight > innerWidth, ab = (hoch ? 6.9 : 5.2) + v * .10 + nordKam.x;
    // Blick kehrt nach dem Loslassen beim Reiten von selbst nach vorn zurück; im Stehen bleibt er
    if (!blick.finger.size) { blick.uhr -= dt; if (blick.uhr <= 0 && v > 1.5) { const m = Math.exp(-dt * 3); blick.az *= m; blick.el *= m; } }
    // Reiterplatz folgt der Neigung nur gedämpft, damit das Bild ruhig bleibt
    const aP = hilf.set(r.x + sx * ab, r.y + 2.65 + nordKam.y - r.vy * (r.fliegt ? .08 : 0), r.z + cz * ab); aP.x += Math.cos(r.w) * nordKam.s; aP.z -= Math.sin(r.w) * nordKam.s; aP.y = Math.max(aP.y, Math.max(0, B.hoehe(aP.x, aP.z)) + .9); if (kamNeu) kamP.copy(aP); kamP.lerp(aP, 1 - Math.exp(-dt * 6)); kamNeu = false; const ax = blickPlatz();
    const k = welt.kamera, iy = r.y + 2.66 + b + Math.sin(neig[0]) * -.2; k.position.set(ax.x * s + (r.x + sx * .42) * fern, ax.y * s + iy * fern, ax.z * s + (r.z + cz * .42) * fern); if (fern > .985) k.position.set(r.x + sx * .42, iy, r.z + cz * .42);
    const weit = 1.6 + fern * 6 + nordKam.x * .4, bs = Math.sin(r.w + blick.az), bc = Math.cos(r.w + blick.az); zf.set(r.x - bs * weit, r.y + 1.75 * s + fern * (1.75 + Math.cos(blick.az) * (Math.sin(neig[0]) * 5.2 + (r.fliegt ? -.7 : 0)) + Math.tan(blick.el) * 7.6), r.z - bc * weit); k.up.set(0, 1, 0); if (fern > .5) k.up.set(Math.cos(r.w) * -Math.sin(neig[1] * .5), 1, Math.sin(r.w) * Math.sin(neig[1] * .5)); k.clearViewOffset(); k.fov = (hoch ? 74 : 56) + fern * 12 + klemm(v - 8, 0, 8) * .7; k.lookAt(zf); k.updateProjectionMatrix();
    welt.licht(g.position, 17);
    // Teile
    teile.k.forEach((e, i) => { if (e.visible) { e.rotation.y = uhr * .9 + i; e.position.y = e.userData.y + Math.sin(uhr * 1.6 + i) * .14; } });
    r.huerden.forEach((h, i) => { const e = teile.h[i]; if (h.um && !e.fall) e.fall = .001; if (!h.um && e.fall) { e.fall = 0; e.ob.position.set(0, e.oy, 0); e.ob.rotation.set(0, 0, 0); } if (e.fall && e.fall < 1) { e.fall = Math.min(1, e.fall + dt * 1.9); const t = e.fall; e.ob.position.set(0, e.oy + .4 * t - (e.oy + .25) * t * t, .9 * t); e.ob.rotation.x = t * 2.3; e.ob.rotation.z = t * .12; } });
    const pr = r.pr, ringe = pr && pr.art === 'ringe'; teile.ringe.forEach((e, i) => { e.g.visible = !!ringe && i >= pr.n; if (e.g.visible) { const jetzt = i === pr.n; e.m.emissiveIntensity = jetzt ? .75 + .3 * Math.sin(uhr * 4) : .08; e.i.opacity = jetzt ? .16 + .05 * Math.sin(uhr * 3) : .03; } });
    r.runen.forEach((q, i) => { const e = teile.runen[i], a = e.a || 0, n = q.an ? (pr && pr.art === 'runen' && pr.rest < 5 ? .55 + .45 * Math.sin(uhr * 11) : 1) : 0; e.a = a + (n - a) * Math.min(1, dt * 6); e.an(e.a); });
    if (nordBild) nordBild.tu(r, pr, dt, pferd.haupt()); nordAnzeige(pr, dt); if (B.L.STALL) stallFohlen(dt);
    hornGlut = Math.max(pr && pr.art === 'runen' ? .8 : pr && pr.strahl ? 2.6 : pr && pr.nah ? .9 : 0, hornGlut - dt * 1.6); pferd.hornGlut(hornGlut); for (const n in teile.s) teile.s[n].visible = !pr; teile.ziel.visible = !!(pr && pr.ziel && pr.art !== 'ringe' && pr.art !== 'licht' && !(pr.art === 'tanz' && pr.perlen)); if (teile.ziel.visible) teile.ziel.position.set(pr.ziel.x, B.hoehe(pr.ziel.x, pr.ziel.z) + 12, pr.ziel.z);
    // Anzeige
    if (!r.getragen && $('landen').hidden === r.fliegt) { $('landen').hidden = !r.fliegt; malen(); } if (r.getragen) $('landen').hidden = true; $('landen').classList.toggle('wirkt', r.landet);
    let t = ''; if (pr && pr.eigen) t = N.TEXT[pr.art](pr); else if (pr) { const S = r.S; t = pr.art === 'sprung' ? pr.ok.size + ' von 7 sauber  ·  ' + (S.zeit ? 'noch ' + Math.ceil(Math.max(0, S.zeit - pr.zeit)) + ' s' : Math.floor(pr.zeit) + ' s') : pr.art === 'ringe' ? 'Ring ' + (pr.n + 1) + ' von 8' + (S.ringZeit ? '  ·  noch ' + Math.ceil(Math.max(0, pr.rest)) + ' s' : '') : r.runen.filter(q => q.an).length + ' von ' + r.runen.length + ' Steinen' + '  ·  noch ' + Math.ceil(Math.max(0, pr.rest)) + ' s'; }
    if (t !== auftragAlt) { auftragAlt = t; $('auftrag').textContent = t; } $('pfeil').hidden = !(pr && pr.ziel); if (pr && pr.ziel) { const w = Math.atan2(-(pr.ziel.x - r.x), -(pr.ziel.z - r.z)) - r.w; $('pfeil').firstElementChild.style.transform = 'rotate(' + (-w * 57.3).toFixed(0) + 'deg)'; }
    if (r.S.kraft) $('kraft').firstElementChild.style.transform = 'scaleX(' + r.kraft.toFixed(2) + ')'; kartenUhr -= dt; if (kartenUhr <= 0) { kartenUhr = .1; karte(); }
    zauberspur(v, dt, sx, cz);
    if (pferd.design().muster === 'sterne' && v > 8 && Math.random() < dt * 14) welt.spruehen(hilf.set(r.x + sx, r.y + 1.2, r.z + cz), 1, .6, '#cfc4ff', 1.2, .4);
    K.ritt(pferd.takt(), v, r.luft || r.schwimmt, r.schlaegt, r.nass, dt, Math.hypot(r.x - HEIM.x, r.z - HEIM.z) < 9);
  }
  // Taste und Mähne passen sich den Aufgaben im Nordlichtland an
  let tasteAlt = '', schmilzt = 0, sichtVorher = null; const nordKam = { x: 0, y: 0, s: 0 }, KAM = { tanz: [4.2, 4.4], schlitten: [5.2, 2.1], licht: [2.4, .5], faehrte: [2.3, .7] };
  function nordAnzeige(pr, dt) {
    const f = r.kann.fluegel, art = pr && pr.eigen ? pr.art : '', t = art === 'eis' && pr.nah ? 'Schmelzen' : art === 'licht' ? 'Steigen' : f ? 'Fliegen' : 'Sprung', weg = (art === 'tanz' && (r.eis || !!pr.perlen)) || art === 'schlitten';
    if (t + weg !== tasteAlt) { tasteAlt = t + weg; $('sprung').firstElementChild.textContent = t; $('sprung').hidden = weg; $('sprung').classList.toggle('wirkt', t === 'Schmelzen'); }
    // Beim Tanzen, Ziehen und mit dem Fohlen sieht man von außen mehr; danach gilt wieder die eigene Sicht
    const aussen = art === 'tanz' || art === 'eis' || art === 'schlitten' || art === 'licht' || (art === 'faehrte' && pr.fohlen.da); if (aussen && !pr.sicht) { pr.sicht = true; if (sichtVorher === null) sichtVorher = merk.sicht; merk.sicht = 'aussen'; } else if (!art && sichtVorher !== null) { merk.sicht = sichtVorher; sichtVorher = null; sichern(); }
    const ka = (art === 'tanz' && !r.eis) || (art === 'faehrte' && !pr.fohlen.da) ? null : KAM[art], f_ = 1 - Math.exp(-dt * 1.8); nordKam.x += ((ka ? ka[0] : 0) - nordKam.x) * f_; nordKam.y += ((ka ? ka[1] : 0) - nordKam.y) * f_;
    nordKam.s += ((art === 'eis' && pr.nah && r.tempo < 4 ? 3.6 : 0) - nordKam.s) * f_;
    if (pr && pr.strahl) { schmilzt -= dt; if (schmilzt <= 0) { schmilzt = .26; K.spiel('schmilzt'); } }
    if (nordTon.f) { if (art !== 'licht' && nordTon.an) { nordTon.an = false; nordTon.rest = 12; } if (!nordTon.an) nordTon.rest -= dt; nordTon.a = klemm(nordTon.a + (nordTon.an || nordTon.rest > 0 ? 1.4 : -.5) * dt, 0, .92); pferd.haarTon(nordTon.f, nordTon.a); if (nordTon.a <= 0) nordTon.f = null; }
  }
  // Zauberspur: Funken an den Hufen, im Flug unter dem Bauch
  let spurRest = 0; const BOGEN = ['#ff5f5f', '#ffb04a', '#fff06a', '#6aff8a', '#5fc0ff', '#b57aff'];
  function zauberspur(v, dt, sx, cz) { const s = D().spur; if (s === 'ohne' || v < 2.5) return; spurRest += dt * Math.min(46, 10 + v * 3); while (spurRest > 1) { spurRest--; const q = Math.random(), a = (Math.random() - .5) * .5; hilf.set(r.x + sx * (.7 + q) + cz * a, r.y + (r.fliegt ? .5 : .12) + Math.random() * .3, r.z + cz * (.7 + q) - sx * a); welt.spruehen(hilf, 1, .35, s === 'glitzer' ? '#ffcf5a' : s === 'blueten' ? (Math.random() < .5 ? '#ff8fc4' : '#ffd9ec') : s === 'eis' ? (Math.random() < .5 ? '#8fe6ff' : '#ffffff') : s === 'polar' ? N.FARBEN[Math.floor(uhr * 1.5 + Math.random() * 2) % 5] : BOGEN[Math.floor(uhr * 5) % 6], 1.5, s === 'blueten' ? .15 : -.1); } }
  function rittSchritt(dt) {
    eingabe.schneller = an('schneller'); eingabe.lenk = (an('rechts') ? 1 : 0) - (an('links') ? 1 : 0); eingabe.sprung = an('sprung'); eingabe.landen = an('landen'); if (pruefer) pruefer(r, eingabe); eingabe.sprungNeu = eingabe.sprung && !sprungAlt; sprungAlt = eingabe.sprung; eingabe.landenNeu = eingabe.landen && !landenAlt; landenAlt = eingabe.landen;
    const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n && r; i++) { r.schritt(dt / n, eingabe); eingabe.sprungNeu = eingabe.landenNeu = false; if (r.ereignisse.length) r.ereignisse.splice(0).forEach(ereignis); }
  }

  // ---------- Takt ----------
  let bilder = 0, summe = 0, langsam = 0, rechen = 0, versuch = 0, vorher = 0, altD = 0, rauf = 0;
  const fein = dichte; let rechenM = 0, rittD = Math.min(fein, 1.5), stallD = fein, lageAlt = '';
  // Im Stall volle Schärfe, beim Reiten so scharf, wie es flüssig bleibt
  function schaerfe() { const l = lage === 'ritt' ? 'ritt' : 'stall', d = l === 'ritt' ? rittD : stallD; if (l !== lageAlt) { lageAlt = l; bilder = langsam = 0; summe = rechen = 0; } if (Math.abs(d - dichte) > .01) { dichte = d; anpassen(); } }
  // Aus der Zeit je Bild folgt, wie viele Bildpunkte das Gerät schafft. Zeigt es von sich aus nur 30 Bilder (Stromsparmodus), zählt das als Ziel.
  // halb: Schafft das Gerät beim Reiten keine 60 Bilder, zeigt das Spiel ruhige 30 in gleichem Abstand statt schwankender 40 bis 55. Die freie Zeit geht in Schärfe und Schmuck.
  let gedeckelt = 0, ruhig = 0, halb = false, halbErlaubt = true;
  function tempoRegeln(m) {
    const reiten = lage === 'ritt', d = reiten ? rittD : stallD, unten = reiten ? 1.1 : 1.4, setze = n => { n = Math.round(Math.max(Math.min(fein, unten), Math.min(fein, n)) * 20) / 20; if (Math.abs(n - d) < .04) return false; if (reiten) rittD = n; else stallD = n; schaerfe(); versuch = 1; return true; };
    if (versuch === 1) { versuch = 0; return; }                                        // die erste Messung nach dem Umschalten zählt nicht
    if (vorher && Math.abs(m - .0333) < .0012 && Math.abs(vorher - .0333) < .0012 && altD - d > .1) { gedeckelt = 1; langsam = 0; const z = altD; altD = d; setze(z); return; }   // gröber gemacht und trotzdem genau 30 Bilder: Deckel des Geräts
    const ziel = gedeckelt || !reiten ? .0345 : .0178, voll = gedeckelt || !reiten ? .030 : .0168; altD = d; vorher = m;
    if (reiten && !gedeckelt && halbErlaubt && m > .0190 && d < 1.12) { if (++langsam < 2) return; halb = true; gedeckelt = 1; langsam = ruhig = 0; altD = vorher = 0; versuch = 1; const q = Math.min(1.5, d * Math.sqrt(.024 / m)); if (q > d) setze(q); return; }
    if (m > ziel) { ruhig = 0; if (++langsam < 2 && m < ziel * 1.5) return; langsam = 0; if (!setze(d * Math.max(.72, Math.min(.95, Math.sqrt(voll / m) * 1.02))) && welt.sparsam && m > ziel * 1.15) { welt.sparsam(); sparsamAn = true; welt.sparsam = null; versuch = 1; } }
    else { langsam = 0; if (++ruhig >= (reiten ? 12 : 5) && d < fein - .04 && rauf < 3) { ruhig = 0; if (m < (reiten && !gedeckelt ? .0172 : .026)) { rauf++; setze(d + .1); } } }
  }
  function takt(jetzt) {
    requestAnimationFrame(takt); if (halb && lage === 'ritt' && zuletzt && jetzt - zuletzt < 28) return; const roh = zuletzt ? (jetzt - zuletzt) / 1000 : 1 / 60, dt = Math.min(.05, roh); zuletzt = jetzt; if (pause.steht()) return; const a = performance.now(); uhr += dt;
    if (lage === 'ritt') { if (!wechsel) { rittSchritt(dt); zausen(dt); } if (r && lage === 'ritt') rittBild(dt); }
    else if (!wechsel) { pferd.bewege(dt, { tempo: 0, zeigt: lage === 'stall' && REITER[offen].n === 'Flügel' ? .92 : 0 }); if (lage === 'stufen') { soll.az += dt * .07; Object.assign(soll, { el: .13, d: 6.4, y: 1.4, z: 0 }); } stallKamera(dt); stallFohlen(dt); welt.licht(pferd.g.position, 7); }
    schaerfe(); welt.belebe(dt); pferd.abstand(lage === 'ritt' ? welt.kamera.position.distanceTo(pferd.g.position) : 0); welt.male(); rechen += performance.now() - a;
    if (roh < .2) { bilder++; summe += roh; }
    if (bilder >= 40) { const m = summe / bilder; rechenM = rechen / bilder; tempoRegeln(m); if (messen) { const z = welt.zahlen(); $('messen').hidden = false; $('messen').textContent = Math.round(1 / m) + ' Bilder/s, Rechnen ' + (rechen / bilder).toFixed(1) + ' ms, Feinheit ' + dichte.toFixed(1) + ', Dreiecke ' + z.triangles; } bilder = 0; summe = rechen = 0; }
  }
  function anpassen() { welt.groesse(innerWidth, innerHeight, dichte); } window.addEventListener('resize', () => { if (welt) anpassen(); });
  B.laden().then(() => {
    try { pferd = P.neu(); land('tal'); } catch (e) { if (window.console) console.error(e); $('laden').textContent = 'Dieses Gerät kann das 3D-Bild leider nicht zeigen.'; return; }
    kleide(); stall(); Object.assign(kam, soll);
    return Promise.all([P.bereit(), Promise.race([N.laden(), new Promise(f => setTimeout(f, 15000))])]);
  }).then(ok => { if (!ok) return;
    window.Fantasiepferde = { lage: () => lage, stallblick: k => { Object.assign(soll, k); }, ritt: () => r, merk: () => merk, pruefer: f => { pruefer = f; }, kleide: d => { Object.assign(D(), d); kleide(); maleAuswahl(); }, sicht: s => { merk.sicht = s; }, zahlen: () => welt.zahlen(), blick: () => ({ az: blick.az, el: blick.el, n: blick.finger.size }), kamera: () => welt.kamera, land: n => { land(n); if (n === 'tal') heim(); }, reise: () => reise(B.L.TORE[0]), welt: () => welt, rechnen: () => rechenM, spar: () => sparsamAn, halb: () => halb, ruhigesTempo: an => { halbErlaubt = an; if (!an && halb) { halb = false; gedeckelt = 0; langsam = 0; versuch = 1; rittD = 1.1; } } };
    vorwaermen(); $('laden').hidden = true; requestAnimationFrame(takt);
  }).catch(e => { console.error(e.stack || e); $('laden').textContent = 'Es fehlt ein Bild. Bitte die Seite neu laden.'; });
})();
