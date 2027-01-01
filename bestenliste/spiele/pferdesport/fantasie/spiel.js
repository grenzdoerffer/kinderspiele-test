// Ablauf: Stall mit Gestaltung, Stufenwahl, Ausritt. Gespeichert wird nur auf diesem Gerät.
(function () {
  'use strict';
  const T = window.THREE, P = window.Pferd, W = P.WAHL, K = window.Klang, R = window.Ritt, B = window.Welt, N = window.Nord, $ = id => document.getElementById(id), klemm = (v, a, b) => v < a ? a : v > b ? b : v, zufall = l => l[Math.floor(Math.random() * l.length)];
  const messen = location.hash === '#messen'; let lage = 'laden', welt = null, pferd = null, r = null, zuletzt = 0, dichte = Math.min(window.devicePixelRatio || 1, 2), uhr = 0;

  const HEIM = B.LAENDER.tal.STALL; let wechsel = false, unterwegs = null, sparsamAn = false;

  // ---------- Speichern ----------
  const ORT = 'kinderspiele.fantasiepferde', VORLAGE = { name: 'Silberwind', fell: 2, zeichen: 7, muster: 'seide', abz: 'ohne', auge: 0, maehne: 'wallend', schweif: 'wallend', mfarbe: 1, mfarbe2: 1, horn: 'spirale', hfarbe: 0, fluegel: 'feder', ffarbe: 11, ffarbe2: 1, sattel: 'mond', sfarbe: 1, reiter: 'stern', kopfputz: 'ohne', kette: 'ohne', beine: 'ohne', schfarbe: 3, spur: 'ohne' };
  let merk = { pferde: [Object.assign({}, VORLAGE)], wahl: 0, frei: {}, kristalle: [], best: {}, sicht: 'reiter' };
  try { const g = JSON.parse(localStorage.getItem(ORT)); if (g && Array.isArray(g.pferde) && g.pferde.length) { merk = Object.assign(merk, g); merk.pferde = g.pferde.map(p => Object.assign({}, VORLAGE, p)); merk.wahl = klemm(g.wahl | 0, 0, g.pferde.length - 1); } } catch (e) { /* ohne Speicher spielbar */ }
  // Bis zu drei Fohlen: merk.fohlen ist das gewählte, merk.herde sind alle. Ältere Spielstände kennen nur merk.fohlen.
  { const h = merk.herde = Array.isArray(merk.herde) ? merk.herde.filter(f => f && typeof f === 'object').slice(0, 3) : [], i = klemm(merk.foNr | 0, 0, Math.max(0, h.length - 1)); if (merk.leer) { h.splice(i, 1); if (h.length) { merk.leer = false; merk.fohlen = h[0]; } else delete merk.fohlen; merk.foNr = 0; } else if (merk.fohlen) { h[i] = merk.fohlen; merk.foNr = i; } else if (h.length) { merk.fohlen = h[i]; merk.foNr = i; } }
  // Belohnungen aus den früheren Aufgaben im Nordlichtland bleiben erhalten
  for (const [a, n] of [['nord-sprung', 'nord-schlitten'], ['nord-ringe', 'nord-tanz'], ['nord-runen', 'nord-eis']]) if (merk.frei[a]) merk.frei[n] = true;
  const sichern = () => { try { localStorage.setItem(ORT, JSON.stringify(merk)); } catch (e) { /* voll oder gesperrt */ } };
  const D = () => merk.pferde[merk.wahl];
  const SCHLOSS = { 'muster:sprenkel': ['fohlen-gross', 'Sprenkel gibt es, wenn dein Fohlen groß geworden ist.'], 'muster:tupfen': ['fohlen-gross', 'Tupfen gibt es, wenn dein Fohlen groß geworden ist.'], 'sattel:drache': ['sprung', 'Der Drachenpanzer wartet am Ende des Sprungpfads.'], 'fluegel:licht': ['ringe', 'Die Lichtflügel gibt es für alle Himmelsringe.'], 'horn:kristall': ['runen', 'Die Kristallkrone gibt es, wenn alle Runen leuchten.'], 'maehne:feuer': ['kristalle', 'Flammen gibt es für 6 Lichtkristalle.'], 'schweif:feuer': ['kristalle', 'Flammen gibt es für 6 Lichtkristalle.'], 'sattel:winter': ['nord-schlitten', 'Die Winterdecke gibt es für die Schlittenfahrt im Nordlichtland.'], 'spur:freund': ['duo', 'Freundschaftsfunken gibt es, wenn ihr zu zweit alle vier gemeinsamen Aufgaben geschafft habt.'], 'spur:eis': ['nord-tanz', 'Eisfunken gibt es für den Eistanz im Nordlichtland.'], 'spur:polar': ['nord-licht', 'Die Nordlichtspur gibt es für den Ritt durchs Nordlicht.'], 'spur:klang': ['hoehle-klang', 'Klangfunken gibt es für die Klangkristalle in der Kristallhöhle.'], 'hfarbe:7': ['hoehle-strahl', 'Das Lichtkristall-Horn gibt es für den Lichtstrahl in der Kristallhöhle.'], 'spur:meer': ['kueste-wellen', 'Meeresleuchten gibt es für das Wellenrennen an der Abendküste.'], 'hfarbe:8': ['kueste-lichter', 'Das Horn in Abendrot gibt es für die Lichter im Meer an der Abendküste.'], 'kopfputz:muscheln': ['kueste-schild', 'Den Muschelkranz gibt es für die kleinen Schildkröten an der Abendküste.'], 'kopfputz:lampe': ['hoehle-lore', 'Die Grubenlampe gibt es für die Lorenfahrt in der Kristallhöhle.'], 'kopfputz:nordlicht': ['nord-eis', 'Die Nordlichtkrone gibt es, wenn im Nordlichtland alles Eis geschmolzen ist.'] };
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
    { n: 'Reiter', bild: [2.25, .14, 5.0, 1.72, -.15], t: [['form', 'reiter', 'Wer reitet?'], ['form', 'sattel', 'Sattel'], ['farbe', 'sfarbe', 'Farbe des Sattels', 'sfarbe']] },
    { n: 'Schmuck', bild: [2.45, .10, 4.2, 1.42, -.45], t: [['form', 'kopfputz', 'Am Kopf'], ['form', 'kette', 'Um den Hals'], ['form', 'beine', 'An den Beinen'], ['farbe', 'schfarbe', 'Farbe', 'haar'], ['form', 'spur', 'Zauberspur beim Reiten']] },
    { n: 'Name', bild: [2.45, .12, 4.4, 1.6, -.4], t: null }, { n: 'Pferde', bild: [2.05, .16, 5.6, 1.25, 0], t: null }, { n: 'Fohlen', bild: [1.85, .10, 3.75, .84, 0], t: null }];
  let offen = 0; const STALLWINKEL = -1.45, kam = { az: 2.05, el: .16, d: 5.6, y: 1.25, z: 0, f: 0, v: 1 }, soll = Object.assign({}, kam);
  const mache = (art, o, eltern) => { const e = document.createElement(art); Object.keys(o).forEach(n => { if (n in e) e[n] = o[n]; else e.setAttribute(n, o[n]); }); if (eltern) eltern.appendChild(e); return e; };
  REITER.forEach((t, i) => { const b = mache('button', { type: 'button', textContent: t.n, role: 'tab', id: 'reiter-' + i }, $('reiter')); b.addEventListener('click', () => { K.spiel('tipp'); if (striegelt && (i === 1 || i === 2)) haarOrt(i); else { striegeln(false); oeffne(i); } }); });
  function oeffne(i) { offen = i; const b = REITER[i].bild; Object.assign(soll, { az: b[0], el: b[1], d: b[2], y: b[3], z: b[4], f: i === 9 && hatFohlen() ? 1 : 0 }); $('titel').textContent = soll.f ? MF().name : D().name; [...$('reiter').children].forEach((e, k) => e.setAttribute('aria-selected', k === i)); $('auswahl').scrollTop = 0; maleAuswahl(); }
  function setze(feld, wert) { const s = zu(feld, wert); if (s) { hinweis(s); return; } D()[feld] = wert; K.spiel('wahl'); kleide(); sichern(); markiere(); if (feld === 'muster') maleAuswahl(); }
  function kleide() { pferd.kleide(D()); pflegeZeigen(); if (offen !== 9) $('titel').textContent = D().name; }
  function markiere() { document.querySelectorAll('#auswahl [data-feld]').forEach(b => b.setAttribute('aria-pressed', String(D()[b.dataset.feld]) === b.dataset.wert)); }
  function maleAuswahl() {
    const a = $('auswahl'), t = REITER[offen], hoch = a.scrollTop; a.textContent = '';
    if (t.t) t.t.forEach(([art, feld, titel, liste]) => {
      mache('h3', { textContent: titel }, a);
      if (art === 'form') { const g = mache('div', { className: 'formen' }, a); W[feld].forEach(([wert, text]) => { const b = mache('button', { type: 'button', textContent: text, className: zu(feld, wert) ? 'zu' : '' }, g); b.dataset.feld = feld; b.dataset.wert = wert; b.addEventListener('click', () => setze(feld, wert)); }); }
      else { const l = liste === '*' ? (['runen', 'sterne', 'nord'].includes(D().muster) ? 'haar' : 'fell') : liste, g = mache('div', { className: 'farben' }, a); W[l].forEach((f, i) => { const b = mache('button', { type: 'button', 'aria-label': f[0] }, g); b.style.background = l === 'hfarbe' && f[2] === 1 ? `linear-gradient(135deg,#fff8,${f[1]} 35%,${f[1]} 60%,#0005),${f[1]}` : f[1]; b.dataset.feld = feld; b.dataset.wert = i; if (zu(feld, i)) b.className = 'zu'; b.addEventListener('click', () => setze(feld, i)); }); }
    });
    else if (t.n === 'Fohlen') maleFohlen(a);
    else if (t.n === 'Name') {
      mache('h3', { textContent: 'So heißt dein Pferd' }, a); const e = mache('input', { id: 'name', type: 'text', maxLength: 18, value: D().name, autocomplete: 'off', spellcheck: false, 'aria-label': 'Name' }, a); e.setAttribute('autocorrect', 'off'); e.addEventListener('input', () => { D().name = e.value.trim() || 'Namenlos'; $('titel').textContent = D().name; sichern(); }); e.addEventListener('keydown', q => { if (q.key === 'Enter') e.blur(); });
      const b = mache('button', { type: 'button', className: 'breit', id: 'wuerfeln', textContent: 'Anderer Fantasiename' }, a); b.addEventListener('click', () => { D().name = neuerName(); e.value = D().name; $('titel').textContent = D().name; K.spiel('wahl'); sichern(); });
    } else {
      const g = mache('div', { className: 'pferde' }, a); merk.pferde.forEach((p, i) => { const b = mache('button', { type: 'button', 'aria-pressed': i === merk.wahl }, g); if (p.bild) mache('img', { src: p.bild, alt: '' }, b); mache('span', { textContent: p.name }, b); b.addEventListener('click', () => { knipse(); merk.wahl = i; sichern(); K.spiel('wahl'); kleide(); maleAuswahl(); }); });
      if (merk.pferde.length < 8) mache('button', { type: 'button', className: 'breit', id: 'neues', textContent: 'Neues Pferd' }, a).addEventListener('click', () => { knipse(); merk.pferde.push(Object.assign({}, VORLAGE)); merk.wahl = merk.pferde.length - 1; wuerfle(); maleAuswahl(); });
      if (D().stern) mache('button', { type: 'button', className: 'breit', id: 'fo-klein', textContent: D().name + ' wieder klein machen' }, a).addEventListener('click', schrumpfen);
      if (merk.pferde.length > 1) { let sicher = false; const b = mache('button', { type: 'button', className: 'breit', id: 'abgeben', textContent: D().name + ' freilassen' }, a); b.addEventListener('click', () => { if (!sicher) { sicher = true; b.textContent = 'Wirklich? Noch einmal tippen'; return; } merk.pferde.splice(merk.wahl, 1); merk.wahl = Math.max(0, merk.wahl - 1); sichern(); kleide(); maleAuswahl(); }); }
    }
    a.scrollTop = hoch; markiere();
  }
  function wuerfle() { delete D().pflege;
    const d = D(), f = feld => zufall(W[feld].filter(e => !zu(feld, e[0])))[0], c = l => Math.floor(Math.random() * W[l].length);
    ['muster', 'abz', 'maehne', 'schweif'].forEach(n => { d[n] = f(n); }); d.horn = Math.random() < .85 ? zufall(W.horn.slice(1).filter(e => !zu('horn', e[0])))[0] : 'ohne'; d.fluegel = Math.random() < .8 ? zufall(W.fluegel.slice(1).filter(e => !zu('fluegel', e[0])))[0] : 'ohne'; d.sattel = zufall(W.sattel.slice(1).filter(e => !zu('sattel', e[0])))[0];
    d.fell = c('fell'); do d.zeichen = c('fell'); while (d.zeichen === d.fell); d.mfarbe = c('haar'); d.mfarbe2 = c('haar'); d.ffarbe = Math.random() < .5 ? d.mfarbe : c('haar'); d.ffarbe2 = Math.random() < .6 ? d.mfarbe2 : c('haar'); do d.hfarbe = c('hfarbe'); while (zu('hfarbe', d.hfarbe)); d.sfarbe = c('sfarbe'); for (const n of ['kopfputz', 'kette', 'beine', 'spur']) d[n] = Math.random() < .55 ? f(n) : 'ohne'; d.schfarbe = c('haar'); d.auge = c('auge'); d.name = neuerName(); K.spiel('wahl'); kleide(); sichern();
  }
  function knipse() { try { const alt = Object.assign({}, kam); Object.assign(kam, { az: 2.15, el: .14, d: 5.2, y: 1.3, z: 0, f: 0 }); stallKamera(0, true); welt.male(); const c = document.createElement('canvas'), q = $('bild'), s = Math.min(q.width / 4, q.height / 3); c.width = 240; c.height = 180; c.getContext('2d').drawImage(q, (q.width - s * 4) / 2, (q.height - s * 3) / 2, s * 4, s * 3, 0, 0, 240, 180); D().bild = c.toDataURL('image/jpeg', .75); Object.assign(kam, alt); sichern(); } catch (e) { /* ohne Bild */ } }
  function musikKnopf() { const v = merk.musik !== false; $('musik').setAttribute('aria-checked', v); K.musikAn(v); }
  $('musik').addEventListener('click', () => { merk.musik = merk.musik === false; sichern(); K.wecken(); musikKnopf(); }); musikKnopf();
  $('zufall').addEventListener('click', () => { if (offen === 9 && hatFohlen()) foWuerfle(); else wuerfle(); maleAuswahl(); });
  let hinweisUhr = 0; function hinweis(t, ms) { $('hinweis').textContent = t; $('hinweis').hidden = false; K.spiel('tipp'); clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => { $('hinweis').hidden = true; }, ms || 2600); }
  const mitte = new T.Vector3();
  function stallKamera(dt, ohneVersatz) {
    const q = 1 - Math.exp(-dt * 4.5); if (dt) for (const n of ['az', 'el', 'd', 'y', 'z', 'f', 'v']) kam[n] += (soll[n] - kam[n]) * q;
    const k = welt.kamera, b = innerWidth, h = bildHoehe(), hoch = h > b && b <= 760, bank = lage !== 'stall' || ohneVersatz ? 0 : hoch ? 0 : (h <= 520 ? 342 : 408) * kam.v, unten = lage === 'stall' && hoch && !ohneVersatz ? h * .5 * kam.v : 0, seite = Math.min(1.6, (b - bank) / (h - unten)), dz = kam.d * Math.max(1, (hoch ? 1.62 : 1.28) / seite), d = Math.min(dz, 6.5), az = kam.az + STALLWINKEL;
    mitte.set(Math.sin(STALLWINKEL) * kam.z, kam.y, Math.cos(STALLWINKEL) * kam.z).add(pferd.g.position); if (kam.f > .001) { mitte.x += (FO.x - pferd.g.position.x) * kam.f; mitte.z += (FO.z - pferd.g.position.z) * kam.f; }
    // Steht das Pferd zwischen Kamera und Fohlen, macht es Platz
    { const px = pferd.g.position.x - FO.x, pz = pferd.g.position.z - FO.z; pferd.g.visible = kam.f < .4 || lage !== 'stall' || (Math.sin(az) * px + Math.cos(az) * pz) / Math.hypot(px, pz) < .45; }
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
  function haarBei(x, y, weit) { const f = new Map(), b = innerWidth, h = bildHoehe(); for (const [m, i, z] of haarPunkte()) { m.getVertexPosition(i, hv); hv.applyMatrix4(m.matrixWorld).project(welt.kamera); if (hv.z > 1) continue; const d = Math.hypot((hv.x * .5 + .5) * b - x, (.5 - hv.y * .5) * h - y); if (d < weit) f.set(z, Math.max(f.get(z) || 0, 1 - d / weit * .6)); } return f; }
  function strich(id, x, y) {
    const a = buerste.get(id), w = Math.hypot(x - a.x, y - a.y); if (w < 7) return; if (offen === 9) { a.x = x; a.y = y; a.weg += w; $('buerste').style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + klemm((x - a.x0) * .06, -14, 14) + 'deg)'; foStrich(a, x, y, w); return; } const p = pflege(), f = haarBei(x, y, 80), vor = p.every(v => v > .97); a.x = x; a.y = y; a.weg += w; $('buerste').style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + klemm((x - a.x0) * .06, -14, 14) + 'deg)';
    f.forEach((g, z) => { pferd.pflege[z] = p[z] = Math.min(1, p[z] + Math.min(w, 60) / MATT * g); }); if (!f.size || a.weg < 70) return; a.weg = 0; K.spiel('striegel');
    hv.set(x / innerWidth * 2 - 1, 1 - y / bildHoehe() * 2, .5).unproject(welt.kamera).sub(welt.kamera.position).normalize().multiplyScalar(kam.d * .82).add(welt.kamera.position); welt.spruehen(hv, 3, .25, '#ffe9b0', .7, .3);
    const fertig = l => l.every(v => v > .97); if (!vor && fertig(p)) { K.spiel('frei'); hinweis('Mähne und Schweif glänzen!'); welt.spruehen(hv, 60, .9, '#ffe3a0', 1.6, .5); } sichern();
  }
  function striegeln(an) { striegelt = an; $('striegel').setAttribute('aria-pressed', an); $('striegel').lastElementChild.textContent = an ? 'Fertig' : 'Striegeln'; $('striegelort').hidden = !an; if (!an) { buerste.clear(); $('buerste').hidden = true; } }
  const HAARSICHT = { 1: [2.12, .10, 2.15, 1.42, -.52], 2: [.42, .10, 2.7, 1.05, .82] }; function haarOrt(i) { if (offen !== i) oeffne(i); const b = HAARSICHT[i]; Object.assign(soll, { az: b[0], el: b[1], d: b[2], y: b[3], z: b[4] }); $('striegelort').textContent = i === 1 ? 'Zum Schweif' : 'Zur Mähne'; }
  $('striegelort').addEventListener('click', () => { K.spiel('tipp'); haarOrt(offen === 1 ? 2 : 1); });
  $('striegel').addEventListener('click', () => {
    if (striegelt) { K.spiel('tipp'); striegeln(false); sichern(); return; } if (offen === 9) { if (!hatFohlen()) { hinweis('Hier wohnt noch kein Fohlen'); return; } K.spiel('wahl'); striegeln(true); $('striegelort').hidden = true; hinweis('Streiche mit dem Finger über ' + MF().name); return; } const t = pferd.haarTeile(); if (!t[0] && !t[1]) { hinweis('Diese Frisur braucht keinen Striegel. Nimm eine wallende Mähne.'); return; }
    K.spiel('wahl'); striegeln(true); haarOrt(t[0] && (offen !== 2 || !t[1]) ? 1 : 2); hinweis('Streiche mit dem Finger über das Haar');
  });

  // Drehen mit dem Finger, Abstand mit zwei Fingern oder Mausrad
  const zieh = new Map();
  $('bild').addEventListener('pointerdown', e => {
    if (lage !== 'stall' || wandel) return; if (striegelt && !zieh.size && !buerste.size) { buerste.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, weg: 0 }); $('buerste').style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; $('buerste').hidden = false; return; }
    if (buerste.size) { for (const [id, a] of buerste) zieh.set(id, [a.x, a.y]); buerste.clear(); $('buerste').hidden = true; }
    zieh.set(e.pointerId, [e.clientX, e.clientY]); });
  window.addEventListener('pointermove', e => { if (buerste.has(e.pointerId)) { strich(e.pointerId, e.clientX, e.clientY); return; } const a = zieh.get(e.pointerId); if (!a || lage !== 'stall') return; if (zieh.size === 1) { soll.az = kam.az -= (e.clientX - a[0]) * .008; soll.el = kam.el = klemm(kam.el + (e.clientY - a[1]) * .005, -.08, 1.1); } else { const o = [...zieh.entries()].find(q => q[0] !== e.pointerId)[1], v = Math.hypot(a[0] - o[0], a[1] - o[1]), n = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (n > 10) soll.d = kam.d = klemm(kam.d * v / n, 1.8, 11); } a[0] = e.clientX; a[1] = e.clientY; });
  $('bild').addEventListener('wheel', e => { if (lage === 'stall') { e.preventDefault(); soll.d = klemm(soll.d * (e.deltaY > 0 ? 1.1 : .9), 1.8, 11); } }, { passive: false });

  // ---------- Bildschirme ----------
  function zeige(n) { lage = n; striegeln(false); $('stall').hidden = n !== 'stall'; $('stufen').hidden = n !== 'stufen'; $('ritt').hidden = n !== 'ritt'; K.stall(n !== 'ritt'); if (zz) zz.lage(); if (n !== 'ritt') { pause.spielt(false); loslassen(); K.still(); $('meldung').className = ''; } }
  function stall() { foEnde(); zeige('stall'); foStall(); restWeg(); $('los').textContent = unterwegs ? 'Weiterreiten' : 'Losreiten'; if (r) { r = null; spielteile(null); } pferd.g.position.set(HEIM.x, HEIM.h + .13, HEIM.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); oeffne(offen); foRuf(); }
  // Beim Betreten des Stalls: Ist es gewachsen, oder gibt es etwas Neues?
  function foRuf() { if (offen !== 9 && waechst()) hinweis(MF().name + ' ist gewachsen! Schau bei „Fohlen“ nach.', 5200); else if (offen !== 9 && hatFohlen() && !merk.foAufgaben) hinweis('Neu: ' + MF().name + ' hat eigene Aufgaben. Schau bei „Fohlen“ nach.', 6000); }
  // Vom Ausritt direkt in den Stall, aus den anderen Welten mit Überblendung
  function heimreiten() { if (r && r.klein) { foHeim(); return; } unterwegs = null; if (B.L.name !== 'tal') { const alt = r; r = null; if (alt) alt.abbrechen(); zeige('stall'); $('stall').hidden = true; dunkel(B.LAENDER.tal.titel, () => { land('tal'); heim(); stall(); }); return; } stall(); }
  function stufenwahl() { unterwegs = null; zeige('stufen'); }
  // ---------- Fohlen ----------
  // Das gerettete Fohlen wohnt im Stall und kommt beim Ausritt mit. Es wächst nur durchs Spielen und wird nie krank oder traurig.
  const FO = { x: HEIM.x - .7, z: HEIM.z - 4.5, w: -2.35 }, FONAMEN = ['Flöckchen', 'Pünktchen', 'Wölkchen', 'Sternchen', 'Krümel', 'Schneeglanz', 'Fünkchen', 'Tautropfen', 'Mondflocke', 'Eiszapfen', 'Lichtlein', 'Hoppel'];
  const hatFohlen = () => !!merk.frei['nord-faehrte'] && !merk.leer, fuell = f => { for (const [n, v] of [['name', 'Flöckchen'], ['satt', .3], ['glanz', .25], ['treu', 0], ['mit', true], ['ritte', 0], ['runden', 0], ['frisch', false], ['mag', Math.floor(Math.random() * 3)]]) if (f[n] === undefined) f[n] = v; if (!f.lern) f.lern = { trab: 0, spring: 0, flug: 0 }; f.look = f.look || Object.assign({}, Fohlen.AUSSEHEN.start); if (!f.aufg) { f.aufg = {}; const n = zaehl(f); if (n >= 9 || f.gross) f.frueh = true; else if (n) f.ab = [Math.max(f.gr || 0, n / 9), n]; } if (f.gr === undefined) f.gr = wuchsVon(f); return f; }, MF = () => { const f = merk.fohlen = merk.fohlen || {}; if (!merk.herde.includes(f)) { merk.herde.push(f); merk.foNr = merk.herde.length - 1; } return fuell(f); };
  // Was das Fohlen gerade übt: Kennung, Name, Tipp, Meldung am Ziel
  const LERNEN = [['trab', 'Traben', 'Reite mit ihm zusammen los.', 'Es läuft jetzt neben dir'], ['spring', 'Springen', 'Spring mit deinem Pferd, es macht mit.', 'Und kleine Flügel sind ihm gewachsen!'], ['flug', 'Fliegen', 'Flieg langsam, es flattert hinterher.', 'Es fliegt jetzt mit dir']], lektion = () => LERNEN.find(q => MF().lern[q[0]] < 1);
  let fohlen = null, foSpeichern = 0;
  // Groß wird es, wenn es alles kann, dreimal mit ausgeritten ist und dreimal satt und sauber war
  const VOLL = 3, gelernt = f => LERNEN.filter(q => (f || MF()).lern[q[0]] >= 1).length, FS = window.FohlenSpiele, geuebt = f => FS.ARTEN.filter(n => f.aufg[n]).length, reif = f => { f = f || MF(); return gelernt(f) === 3 && f.ritte >= VOLL && f.runden >= VOLL && (f.frueh || geuebt(f) === 3); }, zaehl = f => LERNEN.filter(q => f.lern[q[0]] >= 1).length + Math.min(VOLL, f.ritte) + Math.min(VOLL, f.runden) + (f.frueh ? 0 : geuebt(f)), wuchsVon = f => { if (f.frueh) return zaehl(f) / 9; const [b, n] = f.ab || [0, 0]; return b + (1 - b) * Math.max(0, zaehl(f) - n) / (12 - n); }, wuchs = () => wuchsVon(MF());
  // f.gr ist die Größe, die man schon gesehen hat. Gewachsen wird nur im Stall, vor den Augen des Kindes.
  const PLAETZE = 3, foMass = w_ => 1 + .34 * w_, cm = w_ => Math.round(97 * foMass(w_)), waechst = () => hatFohlen() && wuchs() > MF().gr + .001;
  // Gestalt anlegen, sobald es gerettet ist; im Stall steht es neben dem Pferd, beim Ausritt läuft es mit
  function foDa() { if (!hatFohlen() || !N.hat('fohlen')) return null; if (!fohlen) { const f = Fohlen.gestalt(); if (!f) return null; fohlen = { f, b: null, r: null, essen: null, kau: 0, k: 0, latte: messlatte() }; welt.szene.add(f.g, fohlen.latte.g); f.setzeStaub(1 - MF().glanz); f.kleide(MF().look); foStall(); } return fohlen; }
  // Messlatte an der Stallwand: Der goldene Zeiger steht auf der Höhe des Rückens, jede frühere Größe bleibt als Strich stehen
  function messlatte() {
    const H = 1.7, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 160; c.height = 1360; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const g = new T.Group(), holz = new T.MeshStandardMaterial({ color: '#7a5532', roughness: .8 }), b = new T.Mesh(new T.BoxGeometry(.21, H + .03, .025), holz), v = new T.Mesh(new T.PlaneGeometry(.20, H), new T.MeshStandardMaterial({ map: t, roughness: .75 })), gold = new T.MeshStandardMaterial({ color: '#e2b04a', roughness: .35, metalness: .6 }), z = new T.Group(), s = new T.Mesh(new T.BoxGeometry(.25, .014, .02), gold), k = new T.Mesh(new T.ConeGeometry(.026, .05, 4), gold); b.position.y = v.position.y = H / 2; v.position.z = .0135; k.rotation.z = Math.PI / 2; k.position.x = .15; z.add(s, k); z.position.z = .026; g.add(b, v, z); g.traverse(o => { o.castShadow = o.receiveShadow = true; });
    const az = STALLWINKEL + REITER[9].bild[0]; g.position.set(FO.x - Math.sin(az) * .62 - Math.cos(az) * .78, HEIM.h + .13, FO.z - Math.cos(az) * .62 + Math.sin(az) * .78); g.rotation.y = az; let alt = '';
    return { g, zeige(w_, marken) { z.position.y = .97 * foMass(w_); const n = marken.join(); if (n === alt) return; alt = n; const y = m => c.height * (1 - m / H); x.fillStyle = '#e6d2a8'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(120,84,44,.18)'; for (let i = 0; i < 26; i++) { x.beginPath(); const q = i * 6.4; x.moveTo(q, 0); x.bezierCurveTo(q + 7 * Math.sin(i * 2.1), 450, q - 6 * Math.sin(i), 900, q + 3, c.height); x.stroke(); }
      x.fillStyle = '#4b3018'; x.font = '600 50px Georgia, serif'; x.textBaseline = 'middle'; for (let i = 1; i < 34; i++) { const h = i * .05, zehn = i % 2 === 0; x.fillRect(0, y(h) - (zehn ? 2 : 1), zehn ? 46 : 26, zehn ? 4 : 2); if (zehn) x.fillText(String(i * 5), 56, y(h)); } x.fillStyle = '#c0476c'; for (const m of marken) x.fillRect(0, y(.97 * foMass(m)) - 4, 50, 8); t.needsUpdate = true; } };
  }
  // Anderes Fohlen an den Platz stellen
  function foNeu() { if (!fohlen || !hatFohlen()) { if (fohlen) { fohlen.f.g.visible = false; fohlen.latte.g.visible = false; } return; } const o = fohlen, f = MF(); if (o.essen && o.essen.g.parent) { welt.szene.remove(o.essen.g); wegwerfen(o.essen.g); } o.essen = null; o.zuletzt = null; o.waechst = null; o.f.setzeStaub(1 - f.glanz); o.f.kleide(f.look); o.f.g.scale.setScalar(foMass(f.gr)); foStall(); }
  function foWahl(i) { if (!merk.herde[i] || merk.herde[i] === merk.fohlen || wandel) return; striegeln(false); foKleid = false; merk.foNr = i; merk.fohlen = merk.herde[i]; sichern(); foNeu(); K.spiel('wahl'); $('titel').textContent = MF().name; maleAuswahl(); }
  // Hat es etwas geschafft, wächst es beim nächsten Besuch sichtbar
  function foWachsen(dt) {
    const o = fohlen, f = MF(), ziel = wuchs(); o.latte.g.visible = lage === 'stall' && !!B.L.STALL; f.marken = f.marken || [f.gr]; if (!wandel) { o.latte.zeige(f.gr, f.marken); o.f.g.scale.setScalar(foMass(f.gr)); } $('reiter-9').classList.toggle('neu', offen !== 9 && (ziel > f.gr + .001 || !merk.foAufgaben));
    if (wandel || lage !== 'stall' || offen !== 9 || o.essen || kam.f < .93 || (ziel <= f.gr && !o.waechst)) return;
    if (!o.waechst) { o.waechst = { von: f.gr, bis: ziel, t: 0, funken: 0 }; K.spiel('ruft'); } const w_ = o.waechst; w_.t += dt; const s = klemm((w_.t - .5) / 2.6, 0, 1); f.gr = w_.von + (w_.bis - w_.von) * s * s * (3 - 2 * s);
    if (s < 1) { w_.funken += dt * 34; while (w_.funken > 1) { w_.funken--; const a = Math.random() * 6.2832; welt.spruehen(pos.set(FO.x + Math.cos(a) * .7, HEIM.h + .2 + Math.random() * .5, FO.z + Math.sin(a) * .7), 1, .2, Math.random() < .5 ? '#ffe08a' : '#ffc2d8', 1.5, -1.3); } return; }
    f.gr = w_.bis; f.marken.push(f.gr); if (f.marken.length > 10) f.marken.shift(); o.waechst = null; sichern(); K.spiel('frei'); hinweis(f.name + ' ist ' + Math.max(1, cm(w_.bis) - cm(w_.von)) + ' cm gewachsen!', 4200); const e = $('fo-cm'); if (e) e.textContent = cm(f.gr) + ' cm';
  }
  function foStall() { if (!fohlen || !hatFohlen()) return; const g = fohlen.f.g; fohlen.b = fohlen.r = null; fohlen.f.hatFluegel = MF().lern.spring >= 1; fohlen.f.offen = fohlen.f.luft = fohlen.f.schwimmt = 0; g.position.set(FO.x, HEIM.h + .13, FO.z); g.rotation.set(0, FO.w, 0); g.visible = !!B.L.STALL; for (const n of ['uK', 'uD', 'uS']) fohlen.f.u[n].value = 0; }
  function stallFohlen(dt) {
    const o = foDa(); if (!o) return; if (o.b) foStall(); foWachsen(dt); Fohlen.gang(o.f, 0, dt); const u = o.f.u; let k = 0;
    if (o.essen) { const e = o.essen; e.t += dt; k = e.t < 3.6 ? .52 : 0; const biss = Math.min(3, Math.floor(Math.max(0, e.t - .9) / .8)); if (biss > e.biss) { e.biss = biss; K.spiel('kaut'); foMaul(pos, .02); welt.spruehen(pos, 9, .5, e.farbe, .7, 5); e.g.scale.setScalar(Math.max(.001, 1 - biss * .34)); } if (e.t > .7 && e.t < 3.5) k += .035 * Math.sin(e.t * 11); if (e.biss >= 3 && e.g.parent) { welt.szene.remove(e.g); wegwerfen(e.g); } if (e.t > 4.1) { o.essen = null; } else if (e.g.parent) { foMaul(e.g.position, .05); } }
    o.k += (k - o.k) * Math.min(1, dt * 5); u.uK.value = o.k; u.uD.value += ((o.essen ? 0 : .22 * Math.sin(uhr * .31) + .12 * Math.sin(uhr * .83)) - u.uD.value) * Math.min(1, dt * 2);
  }
  // Stelle vor dem Maul, passend zur Neigung des Halses
  function foMaul(v, vor) { const g = fohlen.f.g, k = fohlen.f.u.uK.value * 1.05, c = Math.cos(-k), s = Math.sin(-k), y = .06, z = -.60 - vor; v.set(0, .90 + y * c - z * s, -.16 + y * s + z * c); return g.localToWorld(v); }
  const FUTTER = [['Apfel', '#e2452f'], ['Möhre', '#f08a24'], ['Heu', '#d8b95c']];
  function futterBild(i) { const g = new T.Group(), st = (f, r) => new T.MeshStandardMaterial({ color: f, roughness: r });
    if (i === 0) { const k = new T.SphereGeometry(.045, 20, 14), p = k.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), r = Math.hypot(x, z) / .045; p.setY(j, y * .92 - (y > 0 ? .012 * (1 - r) * (1 - r) : -.008 * (1 - r))); } k.computeVertexNormals(); g.add(new T.Mesh(k, st('#c8281c', .32))); const s = new T.Mesh(new T.CylinderGeometry(.003, .004, .03, 6), st('#5a3a1c', .8)); s.position.y = .046; const b = new T.Mesh(new T.SphereGeometry(.018, 8, 6), st('#4f8f34', .6)); b.scale.set(1, .15, .5); b.position.set(.016, .054, 0); g.add(s, b); }
    else if (i === 1) { const k = new T.Mesh(new T.ConeGeometry(.024, .17, 14, 6), st('#e8761c', .55)); k.rotation.x = Math.PI / 2; k.position.z = -.05; g.add(k); for (let j = 0; j < 7; j++) { const a = j * .9, l = new T.Mesh(new T.ConeGeometry(.006, .09, 5), st('#4f9a3a', .7)); l.position.set(Math.cos(a) * .012, Math.sin(a) * .012, -.17); l.rotation.set(-Math.PI / 2 + Math.sin(a) * .35, 0, Math.cos(a) * .35); g.add(l); } }
    else for (let j = 0; j < 46; j++) { const h = new T.Mesh(new T.CylinderGeometry(.0022, .0022, .13 + Math.random() * .07, 4), st(['#d8b95c', '#c5a548', '#b8b25a'][j % 3], .9)); h.position.set((Math.random() - .5) * .05, (Math.random() - .5) * .045, (Math.random() - .5) * .03); h.rotation.set((Math.random() - .5) * .7, 0, Math.PI / 2 + (Math.random() - .5) * .8); g.add(h); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  const foTreu = (n, f) => { f = f || MF(); f.treu = Math.min(100, f.treu + n); };
  function fuettern(i) { const o = foDa(), f = MF(); if (!o || o.essen) return; if (f.satt > .95) { hinweis(f.name + ' ist satt. Nach einem Ausritt hat es wieder Hunger.'); return; }
    const g = futterBild(i); foMaul(g.position, .05); g.rotation.y = FO.w; welt.szene.add(g); o.essen = { g, t: 0, biss: 0, farbe: FUTTER[i][1] }; const lieb = f.mag === i; f.satt = Math.min(1, f.satt + (lieb ? .45 : .3)); foTreu(lieb ? 2 : 1); sichern(); foWerte(); K.spiel('wahl');
    setTimeout(() => { if (lage !== 'stall' || !fohlen) return; if (lieb) { K.spiel('ruft'); hinweis(FUTTER[i][0] + ' mag ' + f.name + ' am liebsten!'); foMaul(pos, 0); welt.spruehen(pos, 40, .8, '#ffb3cf', 1.5, -.5); } }, 3300); }
  // Striegeln: Der Staub verschwindet genau dort, wo die Bürste streicht
  function foStrich(a, x, y, w) { const o = fohlen; if (!o) return; const st = o.f.staub, m = o.f.leib, p = m.geometry.attributes.position, n = m.geometry.attributes.normal, b = innerWidth, h = bildHoehe(), k = welt.kamera; m.updateWorldMatrix(true, false); const v = new T.Vector3(), q = m.worldToLocal(v.copy(k.position)).clone(), M = new T.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse).multiply(m.matrixWorld); let traf = 0;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i); if ((q.x - px) * n.getX(i) + (q.y - py) * n.getY(i) + (q.z - pz) * n.getZ(i) < -.05) continue; v.set(px, py, pz).applyMatrix4(M); const d = Math.hypot((v.x * .5 + .5) * b - x, (.5 - v.y * .5) * h - y); if (d < 78) { traf++; st.array[i] = Math.max(0, st.array[i] - Math.min(w, 60) / 210 * (1 - d / 78 * .6)); } }
    if (!traf) return; st.needsUpdate = true; if (a.weg < 70) return; a.weg = 0; K.spiel('striegel'); hv.set(x / b * 2 - 1, 1 - y / h * 2, .5).unproject(k).sub(k.position).normalize().multiplyScalar(kam.d * .86).add(k.position); welt.spruehen(hv, 4, .3, '#c9a877', .8, .6);
    const f = MF(), vor = f.glanz; f.glanz = o.f.reinheit(); if (f.glanz > .93 && vor <= .93) { f.glanz = 1; o.f.setzeStaub(0); K.spiel('frei'); foTreu(3); hinweis(f.name + ' glänzt wie frischer Schnee!'); welt.spruehen(hv, 70, 1, '#dff4ff', 1.7, .4); } sichern(); foWerte(); }
  const herzen = () => 1 + Math.min(4, Math.floor(MF().treu / 20));
  // Fehlen noch Herzen, steht hier genau der nächste Schritt
  function herzTipp(f) {
    const n = 5 - herzen(); if (!n) return 'Alle Herzen sind rot. ' + f.name + ' hat dich sehr lieb!'; const s = n === 1 ? 'Noch 1 Herz. ' : 'Noch ' + n + ' Herzen. ';
    if (f.satt <= .95) return s + 'Füttere ' + f.name + '. Sein Lieblingsfutter zählt doppelt.'; if (f.glanz <= .93) return s + 'Striegle ' + f.name + ', bis das Fell glänzt.'; if (!f.mit) return s + 'Nimm ' + f.name + ' beim Ausritt mit.';
    return s + 'Reitet zusammen aus und sammelt Lichtkristalle. Danach kannst du wieder füttern und striegeln.';
  }
  function foWerte() { const f = MF(); if (!f.frisch && f.satt > .9 && f.glanz > .93) { f.frisch = true; f.runden++; sichern(); if (f.runden <= VOLL && lage === 'stall' && offen === 9) setTimeout(() => { if (lage === 'stall' && offen === 9 && !wandel && hatFohlen()) maleAuswahl(); }, 60); } for (const [n, v] of [['satt', f.satt], ['glanz', f.glanz]]) { const e = $('fo-' + n); if (e) e.style.transform = 'scaleX(' + klemm(v, .02, 1).toFixed(2) + ')'; } const h = $('fo-herz'); if (h) { [...h.children].forEach((e, i) => e.classList.toggle('voll', i < herzen())); h.setAttribute('aria-label', herzen() + ' von 5 Herzen'); const t = $('fo-tipp'); if (t) t.textContent = herzTipp(f); } }
  // Aussehen des Fohlens: dieselben Farben wie beim großen Pferd, dazu Schmuck für den Hals
  let foKleid = false;
  function foKleide() { const o = foDa(); if (o) o.f.kleide(MF().look); sichern(); document.querySelectorAll('#auswahl [data-fo]').forEach(b => b.setAttribute('aria-pressed', String(MF().look[b.dataset.fo]) === b.dataset.wert)); }
  function maleFohlenKleid(a, f) {
    const A = Fohlen.AUSSEHEN, l = f.look, setz = (n, v) => { l[n] = v; K.spiel('wahl'); foKleide(); if (n === 'muster' || n === 'schmuck') maleAuswahl(); };
    const teil = (titel, n, liste, form) => { mache('h3', { textContent: titel }, a); const g = mache('div', { className: form ? 'formen' : 'farben' }, a); A[liste].forEach((e, i) => { const v = form ? e[0] : i, b = mache('button', form ? { type: 'button', textContent: e[1] } : { type: 'button', 'aria-label': e[0] }, g); if (!form) b.style.background = e[1]; b.dataset.fo = n; b.dataset.wert = v; b.addEventListener('click', () => setz(n, v)); }); };
    teil('Fell', 'fell', 'fell'); teil('Zeichnung', 'muster', 'muster', true); if (l.muster !== 'ohne') teil('Farbe der Zeichnung', 'zeichen', 'fell'); teil('Mähne und Schweif', 'mfarbe', 'haar'); teil('Haarspitzen', 'mfarbe2', 'haar'); teil('Schmuck', 'schmuck', 'schmuck', true); if (l.schmuck !== 'ohne') teil('Farbe des Schmucks', 'schfarbe', 'haar'); foKleide();
  }
  function foWuerfle() { const A = Fohlen.AUSSEHEN, l = MF().look, c = n => Math.floor(Math.random() * A[n].length); l.fell = c('fell'); do l.zeichen = c('fell'); while (l.zeichen === l.fell); l.muster = zufall(A.muster)[0]; l.mfarbe = c('haar'); l.mfarbe2 = c('haar'); l.schmuck = zufall(A.schmuck)[0]; l.schfarbe = c('haar'); foKleid = true; K.spiel('wahl'); foKleide(); }
  function maleFohlen(a) {
    if (merk.leer) { mache('h3', { textContent: merk.grossName + ' ist jetzt groß' }, a); mache('p', { className: 'text', textContent: 'Du findest es unter „Pferde“ und kannst auf ihm reiten. Hier ist wieder Platz: Im Nordlichtland wartet bei „Fährte im Schnee“ ein neues Fohlen auf dich. Unter „Pferde“ kannst du ' + merk.grossName + ' auch wieder klein machen.' }, a); return; }
    if (!hatFohlen()) { mache('h3', { textContent: 'Noch ist dieser Platz leer' }, a); mache('p', { className: 'text', textContent: 'Im Nordlichtland hat sich ein Fohlen verlaufen. Folge dort den Hufspuren im Schnee und bring es nach Hause. Dann wohnt es hier bei dir.' }, a); return; }
    const f = MF(); foDa(); mache('h3', { textContent: 'Deine Fohlen' }, a); const pl = mache('div', { className: 'formen drei plaetze' }, a);
    for (let i = 0; i < PLAETZE; i++) { const q = merk.herde[i] && fuell(merk.herde[i]), b = mache('button', { type: 'button', id: 'fo-platz-' + i, className: q ? '' : 'frei', 'aria-pressed': q === f }, pl), A = Fohlen.AUSSEHEN; if (q) { mache('i', {}, b).style.background = 'linear-gradient(135deg,' + A.fell[q.look.fell][1] + ' 50%,' + A.haar[q.look.mfarbe][1] + ' 50%)'; mache('span', { textContent: q.name }, b); } else b.textContent = 'Platz frei'; b.addEventListener('click', () => { if (q) foWahl(i); else hinweis('Im Nordlichtland findest du bei „Fährte im Schnee“ noch ein Fohlen.', 4600); }); }
    if (merk.herde.length > 1) mache('p', { className: 'text tipp', textContent: 'Allein kannst du alle mitnehmen. Zu zweit kommt nur das Fohlen mit, das hier gewählt ist.' }, a);
    const wahl = mache('div', { className: 'formen umschalt' }, a); [['Pflegen', false], ['Gestalten', true]].forEach(([t, v]) => mache('button', { type: 'button', textContent: t, id: v ? 'fo-gestalten' : 'fo-pflegen', 'aria-pressed': foKleid === v }, wahl).addEventListener('click', () => { foKleid = v; striegeln(false); K.spiel('tipp'); a.scrollTop = 0; maleAuswahl(); }));
    if (foKleid) { maleFohlenKleid(a, f); return; }
    maleAufgaben(a, f); mache('h3', { textContent: 'So heißt dein Fohlen' }, a); const e = mache('input', { id: 'foname', className: 'namensfeld', type: 'text', maxLength: 14, value: f.name, autocomplete: 'off', spellcheck: false, 'aria-label': 'Name des Fohlens' }, a); e.setAttribute('autocorrect', 'off'); e.addEventListener('input', () => { f.name = e.value.trim() || 'Fohlen'; $('titel').textContent = f.name; sichern(); }); e.addEventListener('keydown', q => { if (q.key === 'Enter') e.blur(); });
    mache('button', { type: 'button', className: 'breit', id: 'fowurf', textContent: 'Anderer Name' }, a).addEventListener('click', () => { let n = f.name; while (n === f.name) n = zufall(FONAMEN); f.name = e.value = n; $('titel').textContent = n; K.spiel('wahl'); sichern(); });
    const w_ = mache('div', { className: 'werte' }, a); for (const [n, t] of [['satt', 'Satt'], ['glanz', 'Sauber']]) { const z = mache('div', {}, w_); mache('span', { textContent: t }, z); mache('i', { id: 'fo-' + n }, mache('b', {}, z)); } const z = mache('div', {}, w_); mache('span', { textContent: 'Freundschaft' }, z); const hz = mache('div', { id: 'fo-herz', role: 'img' }, z); for (let i = 0; i < 5; i++) hz.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15 2 11.500 2 7.800 2 4.900 4.200 3 6.800 3 9 3 11 4.300 12 6.300 13 4.300 15 3 17.200 3 19.800 3 22 4.900 22 7.800 22 11.500 19 15 12 21Z"/></svg>'); mache('p', { className: 'text tipp', id: 'fo-tipp' }, a);
    mache('h3', { textContent: 'Das lernt ' + f.name }, a); const le = mache('div', { className: 'werte lernen' }, a), nun = lektion(); for (const [n, t] of LERNEN) { const z = mache('div', { id: 'lern-' + n }, le); mache('span', { textContent: t }, z); if (f.lern[n] >= 1) mache('em', { textContent: 'gelernt' }, z); else mache('i', {}, mache('b', {}, z)).style.transform = 'scaleX(' + Math.max(.02, f.lern[n]).toFixed(2) + ')'; }
    mache('p', { className: 'text', textContent: nun ? (nun[0] === 'flug' && D().fluegel === 'ohne' ? 'Zum Fliegen braucht auch dein Pferd Flügel.' : nun[1] + ': ' + nun[2]) : f.name + ' kann schon alles.' }, a);
    mache('h3', { textContent: 'So wird ' + f.name + ' groß' }, a); { const z = mache('div', {}, mache('div', { className: 'werte lernen' }, a)); mache('span', { textContent: 'Jetzt' }, z); mache('em', { id: 'fo-cm', textContent: cm(f.gr) + ' cm' }, z); } const gr = mache('div', { className: 'werte lernen', id: 'fo-gross' }, a); for (const [t, n] of [['Alles gelernt', gelernt()], ['Mit ausgeritten', f.ritte], ['Satt und sauber', f.runden]].concat(f.frueh ? [] : [['Eigene Aufgaben', geuebt(f)]])) { const z = mache('div', {}, gr); mache('span', { textContent: t }, z); mache('em', { textContent: n >= VOLL ? 'geschafft' : n + ' von ' + VOLL }, z); }
    if (reif() || f.gross) { mache('p', { className: 'text', textContent: f.gross ? f.name + ' war schon einmal groß. Lass es noch einmal wachsen oder mach es gleich wieder groß.' : f.name + ' ist bereit. Du entscheidest, wann. Es behält Namen, Fell und Schmuck.' }, a); mache('button', { type: 'button', className: 'breit gold', id: 'fo-wandel', textContent: f.name + ' wird groß' }, a).addEventListener('click', wandeln); } else if (f.frisch && f.runden < VOLL) mache('p', { className: 'text', textContent: 'Nach dem nächsten Ausritt kannst du es wieder pflegen.' }, a);
    mache('h3', { textContent: 'Füttern' }, a); const g = mache('div', { className: 'formen drei' }, a); FUTTER.forEach((q, i) => { const b = mache('button', { type: 'button', textContent: q[0], id: 'futter-' + i }, g); b.addEventListener('click', () => { striegeln(false); fuettern(i); }); });
    mache('h3', { textContent: 'Beim Ausritt' }, a); if (merk.herde.length > 1) { mache('p', { className: 'text tipp', textContent: 'Tippe an, wer mitkommt.' }, a); const mg = mache('div', { className: 'mitkommen' }, a); merk.herde.forEach((q, i) => { fuell(q); const m = mache('button', { type: 'button', id: 'fomit-' + i }, mg); mache('span', { textContent: q.name }, m); const t = mache('em', {}, m), male = () => { t.textContent = q.mit ? 'Kommt mit' : 'Bleibt im Stall'; m.setAttribute('aria-pressed', q.mit); }; male(); m.addEventListener('click', () => { q.mit = !q.mit; K.spiel('tipp'); male(); sichern(); }); }); }
    else { const m = mache('button', { type: 'button', className: 'breit', id: 'fomit' }, a), male = () => { m.textContent = f.mit ? 'Kommt mit' : 'Bleibt im Stall'; m.setAttribute('aria-pressed', f.mit); }; male(); m.addEventListener('click', () => { f.mit = !f.mit; K.spiel('tipp'); male(); sichern(); }); } foWerte();
  }
  // ---------- Eigene Aufgaben: Das Kind lenkt das Fohlen selbst über die Wiese (fohlen-spiele.js) ----------
  const FSTUFEN = [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['schwer', 'Schwer']], STERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.800l2.900 5.900 6.500.900-4.700 4.600 1.100 6.500L12 17.600l-5.800 3.100 1.100-6.500L2.600 9.600l6.500-.900Z"/></svg>'; let foBild = null, foUhr = 0, foJubel = 0, foArt = '';
  function maleAufgaben(a, f) {
    if (!merk.foAufgaben) { merk.foAufgaben = true; sichern(); $('hinweis').hidden = true; } mache('h3', { textContent: 'Aufgaben für ' + f.name }, a); mache('p', { className: 'text tipp', textContent: 'Hier lenkst du ' + f.name + ' selbst.' }, a); const s = mache('div', { className: 'formen drei', id: 'fo-stufe' }, a); FSTUFEN.forEach(([n, t]) => { const b = mache('button', { type: 'button', textContent: t, 'aria-pressed': (merk.foStufe || 'leicht') === n }, s); b.dataset.s = n; b.addEventListener('click', () => { merk.foStufe = n; sichern(); K.spiel('tipp'); [...s.children].forEach(e => e.setAttribute('aria-pressed', e === b)); }); });
    for (const n of FS.ARTEN) { const st = f.aufg[n], b = mache('button', { type: 'button', className: 'aufgabe' + (st ? ' ok' : ''), id: 'aufgabe-' + n }, a), t = mache('span', {}, b); mache('b', { textContent: FS.NAME[n] }, t); mache('small', { textContent: st ? 'Geschafft: ' + FSTUFEN[st - 1][1].toLowerCase() : FS.KURZ[n] }, t); b.insertAdjacentHTML('beforeend', STERN); b.addEventListener('click', () => foSpiel(n)); }
  }
  function foSpiel(art) {
    const o = foDa(); if (!o || wandel || wechsel) return; if (zz.an()) { hinweis('Das geht nur allein. Beende zuerst das Reiten zu zweit.', 4200); return; } K.wecken(); $('hinweis').hidden = true; foArt = art; const p = FS.ort(art);
    aufbrechen(merk.foStufe || 'leicht', { fluegel: false, horn: false }, { x: p.x, z: p.z, w: p.w, fohlen: art }); r.foFell = MF().look.fell; foBild = FS.bild(welt, r); foUhr = foJubel = 0; foStall(); o.essen = null; o.latte.g.visible = false; o.f.g.scale.setScalar(foMass(MF().gr)); o.f.g.visible = true; K.spiel('beginn'); melde(FS.NAME[art], FS.START_TEXT[art], 4600);
  }
  function foEnde() { $('augenzu').classList.remove('zu'); if (foBild) foBild.weg(); foBild = null; if (welt) FS.raeume(welt.hindernis); $('fo-fertig').hidden = true; $('ritt').classList.remove('klein'); }
  function foHeim() { foEnde(); K.spiel('tipp'); offen = 9; stall(); }
  $('fo-heim').addEventListener('click', foHeim); $('fo-nochmal').addEventListener('click', () => foSpiel(foArt)); $('fo-weiter').addEventListener('click', () => { const n = foNaechste(); if (n) foSpiel(n); else foHeim(); });
  const foNaechste = () => FS.ARTEN.find(n => n !== foArt && !MF().aufg[n]);
  // Meldungen aus den Aufgaben. Gibt true zurück, wenn hier schon alles gesagt ist
  function foEreignis(e) {
    const v = e.wert, f = MF(); if (e.n === 'stall' || e.n === 'rand' || e.n === 'brauche') return true;
    if (e.n === 'falter') { K.spiel('fang', { i: v.i, seite: 1 }); welt.spruehen(pos.set(v.x, v.y, v.z), 34, 1.5, FS.FARBEN[v.i % 6], 1.1, .2); return true; }
    if (e.n === 'huepfOk') { K.spiel('sauber'); welt.spruehen(pos.set(v.x, r.y + .6, v.z), 30, 1.8, '#ffd98a', .9, 1); return true; }
    if (e.n === 'huepfUm') { K.spiel('gerissen'); if (r.pr) melde('Gestreift', 'Tippe kurz vor dem Stamm auf Sprung', 1600); return true; }
    if (e.n === 'freundRuft') { K.spiel('ruft'); return true; }
    if (e.n === 'entdeckt') { K.spiel('gefunden'); if (!v.letzt) melde('Gefunden!', 'Gleich wieder Augen zu', 1600); welt.spruehen(pos.set(v.x, v.y + 1, v.z), 50, 1.6, '#ffb3cf', 1.3, -.3); return true; }
    if (e.n === 'augenzu') { finger.clear(); malen(); $('augenzu').lastElementChild.textContent = ''; $('augenzu').classList.add('zu'); return true; }
    if (e.n === 'zaehlt') { $('augenzu').lastElementChild.textContent = v; K.spiel('tipp'); return true; }
    if (e.n === 'augenauf') { $('augenzu').classList.remove('zu'); K.spiel('ruft'); return true; }
    if (e.n === 'geschafft') {
      const st = FSTUFEN.findIndex(q => q[0] === r.stufe) + 1, neu = !f.aufg[v.art]; f.aufg[v.art] = Math.max(st, f.aufg[v.art] || 0); foTreu(neu ? 6 : 2); f.frisch = false; sichern(); K.spiel('geschafft', 0); foUhr = 2.6; foJubel = 1.885;
      melde('Geschafft!', neu && !f.frueh ? (geuebt(f) === 3 ? f.name + ' kann jetzt alle drei Aufgaben. Im Stall wächst es weiter' : f.name + ' wächst dafür im Stall ein Stück') : v.von ? v.ok + ' von ' + v.von + ' übersprungen' : zahl(v.zeit) + ' Sekunden', 6000); welt.spruehen(pos.set(r.x, r.y + 1.8, r.z), 130, 4, '#ffe08a', 1.9); return true;
    }
    if (e.n === 'verloren') { if (v.grund === 'ab') { foHeim(); return true; } K.spiel('verloren'); foUhr = 1.8; melde(v.grund === 'zeit' ? 'Die Zeit ist um' : 'Fast geschafft', v.grund === 'holz' ? v.ok + ' von ' + v.von + ' übersprungen. Du brauchst ' + FS.STUFEN[r.stufe].holzOk : 'Versuch es gleich noch einmal', 5200); return true; }
    return false;
  }
  function foRittBild(dt) {
    const o = fohlen, f = o.f; f.hatFluegel = MF().lern.spring >= 1; f.offen = r.luft && f.hatFluegel ? .75 : 0; f.luft = r.luft ? .6 : 0; f.schwimmt = r.schwimmt ? 1 : 0; Fohlen.gang(f, Math.max(r.tempo, r.rueck, Math.abs(r.lenk) > .3 ? 1 : 0), dt); f.u.uK.value += (0 - f.u.uK.value) * Math.min(1, dt * 5); f.u.uD.value += (-r.lenk * .35 - f.u.uD.value) * Math.min(1, dt * 5);
    if (foJubel > 0) { foJubel -= dt; f.g.position.y += Math.abs(Math.sin(foJubel * 5)) * .32; }
    if (foBild) foBild.tu(r, dt); if (foUhr > 0 && (foUhr -= dt) <= 0) { $('fo-weiter').hidden = !foNaechste() || !MF().aufg[foArt]; $('fo-nochmal').classList.toggle('gold', $('fo-weiter').hidden); $('fo-fertig').hidden = false; }
  }
  // ---------- Großwerden: Lichter steigen auf, das Fohlen wächst, und aus dem Licht tritt ein eigenes Pferd ----------
  let wandel = null;
  function grossesPferd(f) {
    const l = f.look, A = Fohlen.AUSSEHEN, fe = i => i ? i - 1 : 12, ha = i => i > 1 ? i - 2 : 14 + i, nah = h => { const c = new T.Color(h), q = new T.Color(); let b = 0, w_ = 9; W.haar.forEach((e, i) => { q.set(e[1]); const d = Math.hypot(q.r - c.r, q.g - c.g, q.b - c.b); if (d < w_) { w_ = d; b = i; } }); return b; };
    const neu = Object.assign({}, VORLAGE, { name: f.name, stern: true, fell: fe(l.fell), muster: { ohne: 'sprenkel', tupfen: 'tupfen', schecke: 'schecke', streifen: 'flamme', sterne: 'sterne' }[l.muster], zeichen: l.muster === 'ohne' ? 7 : l.muster === 'sterne' ? nah(A.fell[l.fell][1]) : fe(l.zeichen), mfarbe: ha(l.mfarbe), mfarbe2: ha(l.mfarbe2), horn: 'ohne', fluegel: 'feder', ffarbe: 11, ffarbe2: ha(l.mfarbe), sattel: 'ohne', kopfputz: l.schmuck === 'schleife' ? 'schleife' : 'ohne', kette: { glocke: 'glocken', tuch: 'tuch', blumen: 'blumen' }[l.schmuck] || 'ohne', schfarbe: ha(l.schfarbe), pflege: Array(16).fill(1) });
    // War es schon einmal groß, kommt es mit Sattel, Horn und allem zurück; nur was am Fohlen geändert wurde, ist neu
    const g = f.gross, v = f.vorher; if (g) { const p = Object.assign({}, VORLAGE, g, { name: f.name }), nimm = (wenn, felder) => { if (!v || wenn.some(n => v[n] !== l[n])) felder.forEach(n => { p[n] = neu[n]; }); }; nimm(['fell'], ['fell']); nimm(['muster', 'zeichen'], ['muster', 'zeichen']); nimm(['mfarbe'], ['mfarbe']); nimm(['mfarbe2'], ['mfarbe2']); nimm(['schmuck', 'schfarbe'], ['kopfputz', 'kette', 'schfarbe']); p.alsFohlen = ohne(f); return p; }
    neu.alsFohlen = ohne(f); return neu;
  }
  const ohne = f => { const q = JSON.parse(JSON.stringify(f)); delete q.gross; delete q.vorher; return q; };
  // Aus dem großen Pferd wird wieder das Fohlen, mit allem, was es gelernt hat. Neue Farben des großen Pferdes nimmt es mit.
  function kleinesFohlen(p) {
    const f = p.alsFohlen ? JSON.parse(JSON.stringify(p.alsFohlen)) : { treu: 60, satt: .7, glanz: 1, lern: { trab: 1, spring: 1, flug: 1 } }; delete f.gr; delete f.marken; delete f.ab; Object.assign(f, { name: p.name, mit: true, ritte: 0, runden: 0, frisch: false }); fuell(f); f.lern = { trab: 1, spring: 1, flug: 1 }; f.gr = wuchsVon(f);
    const l = f.look, A = Fohlen.AUSSEHEN, war = grossesPferd({ name: '', look: l }), nah = (liste, h) => { const c = new T.Color(h), q = new T.Color(); let b = 0, w_ = 9; A[liste].forEach((e, i) => { q.set(e[1]); const d = Math.hypot(q.r - c.r, q.g - c.g, q.b - c.b); if (d < w_) { w_ = d; b = i; } }); return b; }, fe = i => nah('fell', W.fell[i][1]), ha = i => nah('haar', W.haar[i][1]);
    if (p.muster !== war.muster || p.zeichen !== war.zeichen) { l.muster = { sprenkel: 'ohne', seide: 'ohne', tupfen: 'tupfen', schecke: 'schecke', flamme: 'streifen', sterne: 'sterne' }[p.muster] || 'sterne'; l.zeichen = ['runen', 'sterne', 'nord'].includes(p.muster) ? nah('fell', W.haar[p.zeichen][1]) : fe(p.zeichen); }
    if (p.fell !== war.fell) l.fell = fe(p.fell); if (p.mfarbe !== war.mfarbe) l.mfarbe = ha(p.mfarbe); if (p.mfarbe2 !== war.mfarbe2) l.mfarbe2 = ha(p.mfarbe2); if (p.kette !== war.kette || p.kopfputz !== war.kopfputz) l.schmuck = { glocken: 'glocke', tuch: 'tuch', blumen: 'blumen' }[p.kette] || (p.kopfputz === 'schleife' ? 'schleife' : 'ohne'); if (p.schfarbe !== war.schfarbe) l.schfarbe = ha(p.schfarbe);
    f.gross = Object.assign({}, p); delete f.gross.bild; delete f.gross.alsFohlen; f.vorher = Object.assign({}, l); return f;
  }
  function schrumpfen() {
    if (wandel || !D().stern) return; if (merk.pferde.length < 2) { hinweis('Zum Reiten brauchst du noch ein zweites Pferd. Tippe auf „Neues Pferd“.', 4600); return; } if (merk.herde.length >= PLAETZE) { hinweis('Hier wohnen schon drei Fohlen. Lass zuerst eines groß werden.', 4600); return; }
    striegeln(false); K.spiel('beginn'); foKleid = false; wandel = { t: 0, neu: null, klein: true, funken: 0, name: D().name }; $('stall').classList.add('wandel'); Object.assign(soll, { az: 1.95, el: .08, d: 5, y: 1.25, z: 0, f: 0, v: 0 });
  }
  function wandeln() {
    const o = foDa(); if (!o || wandel || !(reif() || MF().gross)) return; striegeln(false); knipse(); K.spiel('beginn'); foKleid = false; wandel = { t: 0, neu: null, funken: 0, g0: foMass(MF().gr), name: MF().name }; $('stall').classList.add('wandel'); Object.assign(soll, { az: 1.75, el: .10, d: 3.4, y: .85, z: 0, f: 1, v: 0 });
  }
  // Rückweg: Das große Pferd wird im Licht kleiner, und das Fohlen steht wieder da
  function kleinSchritt(dt) {
    const w_ = wandel; w_.t += dt; const t = w_.t, s = klemm(t / 3.2, 0, 1), licht = $('licht'), p = pferd.g; soll.az += dt * .12; const funke = (m, r_, h) => { while (w_.funken > 1) { w_.funken--; const a = Math.random() * 6.2832; welt.spruehen(pos.set(m.x + Math.cos(a) * r_, HEIM.h + .3 + Math.random() * h, m.z + Math.sin(a) * r_), 1, .25, ['#ffe08a', '#bfeaff', '#ffffff'][Math.floor(Math.random() * 3)], 1.5, -.9); } };
    if (!w_.neu) {
      p.scale.setScalar(1 - .34 * s * s); w_.funken += dt * (14 + 60 * s); funke(p.position, 1.3, 1.8); licht.style.opacity = klemm((t - 2.3) / .9, 0, 1); if (t < 3.35) return;
      const f = kleinesFohlen(D()); merk.pferde.splice(merk.wahl, 1); merk.wahl = Math.max(0, merk.wahl - 1); merk.herde.push(f); merk.foNr = merk.herde.length - 1; merk.fohlen = f; merk.leer = false; merk.frei['nord-faehrte'] = true; w_.neu = true; p.scale.setScalar(1); sichern(); offen = 9; kleide(); foDa(); foNeu(); Object.assign(soll, { az: 1.85, el: .10, d: 4.2, y: .84, z: 0, f: 1 }); Object.assign(kam, soll); K.spiel('geschafft', 0); return;
    }
    licht.style.opacity = klemm(1 - (t - 3.75) / 1.3, 0, 1); if (t < 6.4) { w_.funken += dt * 26; funke(FO, .8, 1.1); }
    if (t > 4.4 && !w_.text) { w_.text = true; K.spiel('ruft'); hinweis(w_.name + ' ist wieder klein!', 4200); }
    if (t > 7.4) { wandel = null; soll.v = 1; licht.style.opacity = 0; $('stall').classList.remove('wandel'); oeffne(9); }
  }
  function wandelSchritt(dt) {
    if (wandel.klein) { kleinSchritt(dt); return; }
    const w_ = wandel, o = fohlen; w_.t += dt; const t = w_.t, s = klemm(t / 3.2, 0, 1), licht = $('licht'); soll.az += dt * (w_.neu ? .10 : .22);
    if (!w_.neu) {
      const g = o.f.g; g.scale.setScalar(w_.g0 + (1.66 - w_.g0) * s * s); o.latte.g.visible = false; w_.funken += dt * (14 + 70 * s);
      while (w_.funken > 1) { w_.funken--; const a = uhr * 3.4 + Math.random() * 6.2832, q = 1.15 - .45 * s; welt.spruehen(pos.set(FO.x + Math.cos(a) * q, HEIM.h + .2 + Math.random() * 1.3, FO.z + Math.sin(a) * q), 1, .25, ['#ffe08a', '#bfeaff', '#ffffff'][Math.floor(Math.random() * 3)], 1.5, -1.6); }
      licht.style.opacity = klemm((t - 2.3) / .9, 0, 1); if (t < 3.35) return;
      const f = MF(); merk.pferde.push(grossesPferd(f)); merk.wahl = merk.pferde.length - 1; merk.herde.splice(merk.herde.indexOf(f), 1); merk.foNr = 0; merk.leer = !merk.herde.length; merk.grossName = f.name; merk.frei['fohlen-gross'] = true; if (merk.leer) delete merk.fohlen; else merk.fohlen = merk.herde[0]; w_.neu = true; g.visible = false; g.scale.setScalar(1); foNeu(); sichern(); offen = 8; kleide(); Object.assign(soll, { az: 1.95, el: .08, d: 5, y: 1.25, z: 0, f: 0 }); Object.assign(kam, soll); K.spiel('geschafft', 0); return;
    }
    licht.style.opacity = klemm(1 - (t - 3.75) / 1.3, 0, 1); if (t < 7) { w_.funken += dt * 26; while (w_.funken > 1) { w_.funken--; const p = pferd.g.position, a = Math.random() * 6.2832; welt.spruehen(pos.set(p.x + Math.cos(a) * 1.3, p.y + .3 + Math.random() * 1.9, p.z + Math.sin(a) * 1.3), 1, .3, Math.random() < .5 ? '#ffe08a' : '#dff4ff', 1.6, -.6); } }
    if (t > 4.4 && !w_.text) { w_.text = true; K.spiel('ruft'); hinweis(w_.name + ' ist jetzt groß!'); clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => { $('hinweis').hidden = true; }, 4200); }
    if (t > 8.2) { wandel = null; soll.v = 1; licht.style.opacity = 0; $('stall').classList.remove('wandel'); knipse(); oeffne(8); }
  }
  // Ein neues Fohlen zieht ein, solange im Stall noch einer der drei Plätze frei ist
  function einziehen() {
    if (!merk.frei['nord-faehrte']) return ''; if (hatFohlen()) MF(); if (merk.herde.length >= PLAETZE) return ''; const f = fuell({}), belegt = merk.herde.concat(merk.pferde).map(q => q.name).concat(merk.grossName); do f.name = zufall(FONAMEN); while (belegt.includes(f.name)); const erstes = !merk.herde.length; merk.herde.push(f);
    if (erstes) { merk.leer = false; merk.foNr = 0; merk.fohlen = f; foKleid = false; if (fohlen) { foNeu(); fohlen.f.g.visible = false; } } sichern(); return erstes ? 'Das neue Fohlen heißt ' + f.name : f.name + ' wohnt jetzt auch in deinem Stall';
  }

  // Ausritt: neben dem Pferd herlaufen, bei einem nahen Kristall anstupsen und vorauslaufen
  // Allein kommen auch die anderen Fohlen mit, zu zweit nur das gewählte
  let rest = [];
  const restWeg = () => rest.forEach(o => { o.f.g.visible = false; o.b = null; o.wer = null; });
  function restBauen() { if (!hatFohlen() || !N.hat('fohlen')) return; while (rest.length < merk.herde.length - 1) { const f = Fohlen.gestalt(true); if (!f) return; f.g.visible = false; welt.szene.add(f.g); rest.push({ f, b: null, r: null, wer: null, reihe: rest.length + 1 }); } }
  function restRitt(dt) {
    const liste = zz.an() || r.klein || !hatFohlen() || (r.pr && r.pr.art === 'faehrte') ? [] : merk.herde.filter(f => f !== merk.fohlen && fuell(f).mit); if (!liste.length) { if (rest.some(o => o.wer)) restWeg(); return; } restBauen();
    // Wer schon läuft, behält seinen Platz
    for (const o of rest) if (o.wer && !liste.includes(o.wer)) { o.wer = null; o.b = null; o.f.g.visible = false; } for (const f of liste) if (!rest.some(o => o.wer === f)) { const o = rest.find(q => !q.wer); if (o) { o.wer = f; o.b = null; } }
    for (const o of rest) { const f = o.wer; if (!f) continue;
      if (!o.b || o.r !== r) { if (o.r !== r) o.weg = 0; o.r = r; o.f.kleide(f.look); o.f.setzeStaub(1 - f.glanz); o.f.g.scale.setScalar(foMass(f.gr)); o.b = Fohlen.begleiter(o.f, r, f.lern, o.reihe); o.tuer = r.innen; o.f.g.visible = true; if (r.innen) { o.b.x = HEIM.x + (o.reihe === 1 ? 3.1 : -3.1); o.b.z = HEIM.z - 14.5; o.b.y = B.boden(o.b.x, o.b.z, 999); o.b.w = Math.PI + (o.reihe === 1 ? .5 : -.5); } }
      // Beim Losreiten warten sie vor dem Stall
      if (o.tuer) { if (r.innen) { o.b.zeit += dt; o.b.steht += dt; o.b.zeige(dt); continue; } o.tuer = false; }
      foLauf(o, f, dt); }
    const alle = rest.filter(o => o.b).map(o => o.b); if (fohlen && fohlen.b && fohlen.r === r) alle.push(fohlen.b); alle.forEach(b => { b.andere = alle; });
  }
  function foRitt(dt) { foHaupt(dt); restRitt(dt); }
  function foHaupt(dt) {
    const o = foDa(), f = o && MF(); if (!o) return; const da = f.mit && !(r.pr && r.pr.art === 'faehrte'); if (!da) { if (B.L.STALL && !f.mit) { if (o.b) foStall(); stallFohlen(dt); } else { o.f.g.visible = false; o.b = null; } return; }
    if (!o.b || o.r !== r) { if (o.r !== r && o.zuletzt !== r) { o.zuletzt = r; o.weg = 0; } o.r = r; o.f.g.scale.setScalar(foMass(f.gr)); o.latte.g.visible = false; o.b = Fohlen.begleiter(o.f, r, f.lern); o.tipp = 0; if (r.innen) { o.b.x = FO.x; o.b.z = FO.z; o.b.w = FO.w; o.b.y = HEIM.h + .1; } o.f.g.visible = true; }
    if (r.pr && r.pr.art === 'lore' && r.pr.ein >= 1) { HS.platzKlein(r.pr, o.f.g); o.f.offen = o.f.luft = o.f.schwimmt = 0; Fohlen.gang(o.f, 0, dt); Object.assign(o.b, { x: r.x + 1.5, z: r.z, y: r.y, w: r.w, tempo: 0 }); return; }
    if (o.b.andere && zz.an()) o.b.andere = null; foLauf(o, f, dt);
  }
  function foLauf(o, f, dt) {
    const b = o.b, n = Math.max(1, Math.ceil(dt * 45)); for (let i = 0; i < n; i++) b.schritt(dt / n); b.zeige(dt);
    if (r.tempo > 2 && o.weg >= 0 && (o.weg += dt) > 60) { o.weg = -1; f.ritte++; f.frisch = false; foTreu(4, f); sichern(); if (reif(f) && !r.pr) melde(f.name + ' ist bereit zum Großwerden', 'Besuche es im Stall', 5200); }
    if (r.tempo > 2) { const v = f.glanz; f.satt = Math.max(0, f.satt - dt / 420); f.glanz = Math.max(0, f.glanz - dt / 420); if (Math.floor(v * 25) !== Math.floor(f.glanz * 25)) o.f.setzeStaub(1 - f.glanz); if ((foSpeichern += dt) > 20) { foSpeichern = 0; sichern(); } }
    // Einmal je Ausritt ein kurzer Tipp, was das Fohlen gerade lernt
    if (!r.pr && !zz.aufgabe() && !wechsel && !r.innen && o === fohlen && o.tipp >= 0 && (o.tipp += dt) > 14 && !b.kristall()) { o.tipp = -1; const q = lektion(); if (q) melde(f.name + ' übt das ' + q[1], q[0] === 'flug' && !r.kann.fluegel ? 'Dafür braucht dein Pferd Flügel aus dem Stall' : q[2], 4200); }
    if (b.fliegt && Math.random() < dt * 14) welt.spruehen(hilf.set(b.x, b.y + .8, b.z), 2, .5, '#cfeaff', .9, -.2);
    if (b.schwimmt && b.tempo > 1.5 && Math.random() < dt * 12) welt.spruehen(hilf.set(b.x, .05, b.z), 3, .8, '#dff4ff', .5, 8);
    if (b.ereignisse.length) b.ereignisse.splice(0).forEach(e => { if (e.n === 'stupst') { if (zz.aufgabe()) return; K.spiel('ruft'); melde(f.name + ' stupst dich an', 'Ein Lichtkristall ist ganz in der Nähe', 3400); } else if (e.n === 'freut') { foTreu(2, f); sichern(); K.spiel('ruft'); welt.spruehen(hilf.set(b.x, b.y + 1.1, b.z), 40, 1.3, '#ffb3cf', 1.4, -.4); } else if (e.n === 'lernt') { const q = LERNEN.find(l => l[0] === e.v); foTreu(6, f); sichern(); K.spiel('frei'); melde(f.name + ' kann ' + q[1].toLowerCase() + '!', q[3], 5200); welt.spruehen(hilf.set(b.x, b.y + 1, b.z), 110, 2.2, '#ffe08a', 1.8, -.3); } else if (e.n === 'da') welt.spruehen(hilf.set(b.x, b.y + .7, b.z), 40, 1.4, '#9fe4ff', 1, -.3); });
  }
  const foZiel = () => fohlen && fohlen.b && fohlen.r === r && !r.pr ? fohlen.b.kristall() : null;
  function heim() { tonWeg(); pferd.g.position.set(HEIM.x, HEIM.h + .13, HEIM.z); pferd.g.rotation.set(0, STALLWINKEL, 0); pferd.hornGlut(0); K.land('tal'); }
  $('los').addEventListener('click', () => { K.wecken(); K.spiel('wahl'); knipse(); if (unterwegs) weiterreiten(); else if (zz.stufe()) losreiten(zz.stufe()); else stufenwahl(); });
  $('stufen-zurueck').addEventListener('click', () => { K.spiel('tipp'); stall(); });
  document.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => losreiten(b.dataset.stufe)));
  // Bestenliste mit Namen (js/rekorde.js) für die drei Aufgaben im Tal, allein geritten: Dort stehen Hürden, Ringe und Lichter immer gleich.
  // Ohne Liste: Aufgaben mit Zufall (Fährte, Welle, Klang, Strahl, Lore), Aufgaben in den Welten hinter den Toren (ein Link würde sie vorwegnehmen), Fohlen, zu zweit.
  const TAL = ['sprung', 'ringe', 'runen'];
  const rekorde = window.Rekorde.neu({
    spiel: 'fantasiepferde', ordner: 'pferdesport/fantasie', titel: 'Fantasiepferde', wenigerIstBesser: true, min: 20, max: 4000, text: w => zahl(w / 10) + ' s', alleGruppen: true,
    gruppen: TAL.map(a => ({ titel: B.LAENDER.tal.NAME[a], bereiche: { [a + '-leicht']: 'Leicht', [a + '-mittel']: 'Mittel', [a + '-schwer']: 'Schwer' } })),
    alt: b => { const [a, s] = b.split('-'), t = (merk.best[s] || {})[a]; return t > 0 ? [[Math.round(t * 10), '']] : []; },
    // Herausforderung: gleich auf der richtigen Stufe losreiten, ein Stück vor dem Startplatz der Aufgabe
    starten: b => { const [a, s] = b.split('-'), d = D(), Z = R.START[a], L0 = B.L.start, w = Math.atan2(L0.x - Z.x, L0.z - Z.z); K.wecken(); $('hinweis').hidden = true;
      aufbrechen(s, { fluegel: d.fluegel !== 'ohne', horn: d.horn !== 'ohne' }, a === 'runen' ? undefined : { x: Z.x + Math.sin(w) * 12, z: Z.z + Math.cos(w) * 12, w }); melde(NAME[a], 'Reite zu den Lichtsäulen', 4200); },
    da: () => lage === 'ritt' && r && !r.pr
  });
  $('liste-knopf').addEventListener('click', () => { K.spiel('tipp'); rekorde.zeigen(); }); let listeOffen = false;
  $('ende').addEventListener('click', heimreiten);
  $('umstylen').addEventListener('click', () => { if (!r || wechsel) return; K.spiel('wahl'); unterwegs = r; r = null; r_aus(); stall(); });
  function r_aus() { spielteile(null); pferd.hornGlut(0); tonWeg(); }
  function tonWeg() { if (sichtVorher !== null) { merk.sicht = sichtVorher; sichtVorher = null; sichern(); } if (nordTon.f) { nordTon.f = null; nordTon.a = 0; pferd.haarTon(null, 0); } }
  function weiterreiten() { const d = D(); r = unterwegs; unterwegs = null; Object.assign(r.kann, { fluegel: d.fluegel !== 'ohne', horn: d.horn !== 'ohne' }); r.abbrechen(); r.x = HEIM.x; r.z = HEIM.z - 2; r.y = HEIM.h + .06; r.w = r.gl = 0; r.tempo = 0; spielteile(r); teile.k.forEach((k, i) => { if (r.geholt.has(i)) k.visible = false; }); zeige('ritt'); pause.spielt(true); anfahrt = 0; kamNeu = true; knoepfe(d); K.land('tal'); }
  const pause = window.Pause.neu({ nach: $('ende'), anhalten: () => { loslassen(); K.halt(); zz.pause(true); }, weiter: () => { zuletzt = 0; K.wecken(); zz.pause(false); }, zurueck: () => { K.wecken(); heimreiten(); } }); $('pause-zurueck').textContent = $('ende').textContent;

  // ---------- Zu zweit ----------
  // Zum anderen Pferd reisen, auch in eine andere Welt
  // Freier Platz neben dem anderen Pferd; ist dort keiner, geht es am Eingang der Welt los
  function platzBei(p) {
    const y = B.hoehe(p.x, p.z); for (const d of [3.4, 5, 7.5]) for (let i = 0; i < 8; i++) { const a = p.w + Math.PI / 2 + i * Math.PI / 4 * (i % 2 ? 1 : -1), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (B.imStall(x, z, 1.5) || B.imTunnel(x, z) || Math.abs(B.hoehe(x, z) - y) > d * .5 || welt.hindernis.some(h => h.r > 0 && !h.freund && Math.hypot(h.x - x, h.z - z) < h.r + 1.3)) continue; return { x, z, w: p.w }; }
    const g = B.L.STALL ? null : B.L.TORE[0]; if (!g) return { x: B.L.start.x, z: B.L.start.z, w: B.L.start.w }; const l = Math.hypot(g.x, g.z), ax = g.x / l, az = g.z / l; return { x: g.x + ax * 5, z: g.z + az * 5, w: Math.atan2(ax, az) };
  }
  function hin(land_, x, z, w_, freund) {
    if (!r || wechsel || lage !== 'ritt') return; if (r.pr) r.aufhoeren(); const kann = r.kann, stufe = r.stufe; wechsel = true;
    N.laden().then(() => dunkel(B.LAENDER[land_].titel, () => { if (lage !== 'ritt') return; const neu = B.L.name !== land_; if (neu) land(land_); if (B.L.weite) { welt.weite.sofort(x, z); if (!merk.weite) { merk.weite = true; sichern(); } } const eng = B.imStall(x, z, 1.5) || B.imTunnel(x, z), o = freund ? platzBei({ x, z, w: w_ }) : eng && B.L.STALL ? { x: B.L.start.x, z: B.L.start.z, w: B.L.start.w } : { x, z, w: w_ }; aufbrechen(stufe, kann, o); if (r.y < B.hoehe(r.x, r.z)) r.y = B.hoehe(r.x, r.z); K.land(land_); if (neu) vorwaermen(); }));
  }
  function gewonnen(art, stufe, zeit) {
    const alles = merk.duo = merk.duo || {}, b = alles[stufe] = alles[stufe] || {}, alt = b[art], neu = !alt || zeit < alt; if (neu) b[art] = zeit; sichern(); const fertig = window.Duo.ARTEN.every(a => Object.values(alles).some(q => q && q[a])), t = fertig ? freischalten('duo', 'Freundschaftsfunken') : '';
    melde('Zusammen geschafft!', window.Duo.NAME[art] + ', ' + Math.floor(zeit / 60) + ':' + String(Math.floor(zeit % 60)).padStart(2, '0') + (t ? '. ' + t : neu && alt ? '. Neue Bestzeit!' : ''), 6000);
  }
  var zz = window.FantasieZuZweit.neu({ D, r: () => r, welt: () => welt, lage: () => lage, stufe: () => r ? r.stufe : '', losreiten, hin, melde, klang: (n, m) => K.spiel(n, m), wort: hinweis, gewonnen, loslassen: () => loslassen(),
    // Das eigene Fohlen für das andere Gerät: Aussehen und Größe, dazu wo es gerade läuft
    klein: () => hatFohlen() && MF().mit ? Object.assign({}, MF().look, { gr: Math.round(MF().gr * 100) / 100, gl: Math.round(MF().glanz * 10) / 10 }) : null, kleinMass: foMass,
    kleinOrt: () => { const o = fohlen, b = o && o.b; if (!b || o.r !== r || !o.f.g.visible) return null; const g = o.f.g, u = o.f.u; return [g.position.x, g.position.y, g.position.z, g.rotation.y, g.rotation.x, b.huepf > 0 ? Math.max(3, b.tempo) : b.tempo, u.uK.value, u.uD.value, u.uS.value, o.f.offen, o.f.luft, (o.f.schwimmt ? 1 : 0) | (o.f.hatFluegel ? 2 : 0)]; } });

  // ---------- Tasten ----------
  const finger = new Map(), tasten = new Set(), felder = [...document.querySelectorAll('.taste')], TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'schneller', KeyW: 'schneller', Enter: 'sprung', KeyX: 'sprung', KeyE: 'sprung', ArrowDown: 'rueck', KeyS: 'rueck', KeyL: 'landen' };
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
    if (lage === 'ritt') { if (TASTEN[e.code]) { e.preventDefault(); tasten.add(TASTEN[e.code]); malen(); } else if (e.code === 'KeyC' && !e.repeat) sichtWechsel(); else if (/^(Digit|Numpad)[123]$/.test(e.code) && !gangFeld.hidden) { if (!e.repeat) gangWahl(GAENGE[e.code.slice(-1) - 1]); } else if (e.key === 'Escape' && !e.repeat) heimreiten(); } else if (lage === 'stufen' && e.key === 'Escape' && !e.repeat) stall();
  });
  window.addEventListener('keyup', e => { if (TASTEN[e.code]) { tasten.delete(TASTEN[e.code]); malen(); } });
  window.addEventListener('blur', () => { loslassen(); if (lage === 'ritt') pause.anhalten(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sichern(); if (lage === 'ritt') pause.anhalten(); K.halt(); } });
  // Ein zweiter Finger löst im Browser kein "click" aus. Diese Knöpfe wirken deshalb schon beim Berühren, der Klick danach zählt nicht noch einmal.
  function sofort(e, tu) { let zuletzt_ = -1e9; e.addEventListener('pointerdown', q => { if (q.button > 0) return; zuletzt_ = performance.now(); tu(q); }); e.addEventListener('click', q => { if (q.detail === 0 || performance.now() - zuletzt_ > 1500) tu(q); }); }
  const gangFeld = $('gangart'), GAENGE = ['schritt', 'trab', 'galopp'], gangMalen = () => gangFeld.querySelectorAll('button').forEach(b => { const an_ = b.dataset.g === (merk.gangart || 'galopp'); b.classList.toggle('an', an_); b.setAttribute('aria-pressed', an_); });
  function gangWahl(g) { if (merk.gangart !== g) { merk.gangart = g; sichern(); K.spiel('tipp'); } gangMalen(); } sofort(gangFeld, e => { const b = e.target.closest('button'); if (b) gangWahl(b.dataset.g); }); gangMalen();
  window.addEventListener('keydown', e => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0 && lage === 'ritt' && !pause.steht()) gangWahl(GAENGE[i]); });
  function sichtWechsel() { blickVor(); merk.sicht = merk.sicht === 'reiter' ? 'aussen' : 'reiter'; sichern(); K.spiel('tipp'); } sofort($('sicht'), sichtWechsel); $('aufhoeren').addEventListener('click', () => { if (zz.aufgabe()) zz.abbrechen(); else if (r && r.pr) r.aufhoeren(); });

  // ---------- Dinge in der Welt ----------
  let teile = null, nordBild = null; const FARBE = { falter: '#ffb23e', huepf: '#7fe08a', versteck: '#ffb3cf', sprung: '#ffb65c', ringe: '#7cc4ff', runen: '#7af0c8', tanz: '#7cd8ff', eis: '#ffb65c', faehrte: '#e6ecff', licht: '#6dffb4', schlitten: '#ff8a7a', klang: '#6fb8ff', strahl: '#ffe9a0', lore: '#ffb65c', wellen: '#4fe6d2', lichter: '#ffb45c', schild: '#b6e07a' }, NAME = {}, HS = window.HoehlenSpiele, KU = window.KuestenSpiele, SP = () => r && r.klein ? FS : B.L.hoehle ? HS : B.L.abend ? KU : N;
  function festeTeile() {
    teile = { k: [], ringe: [], h: [], t: {} }; Object.assign(NAME, B.L.NAME);
    const S = R.START; if (B.L.eigen) for (const n in S) teile.t[n] = welt.tor(S[n].x, S[n].z, S[n].ry, B.hoehe(S[n].x, S[n].z), FARBE[n]); else { const t0 = B.L.PFAD.getTangentAt(0); welt.tor(S.sprung.x, S.sprung.z, Math.atan2(t0.x, t0.z), B.hoehe(S.sprung.x, S.sprung.z), FARBE.sprung); welt.tor(S.ringe.x, S.ringe.z, 0, B.hoehe(S.ringe.x, S.ringe.z), FARBE.ringe); }
    teile.s = {}; for (const n in S) teile.s[n] = welt.lichtsaeule(S[n].x, B.hoehe(S[n].x, S[n].z) - 1, S[n].z, 1.5, 46, FARBE[n]);
    teile.ziel = welt.lichtsaeule(0, 0, 0, .45, 26, '#ffd98a', .32); teile.ziel.visible = false; teile.runen = R.RUNEN.map(q => welt.runenstein(q.x, q.z));
    R.KRISTALLE.forEach(q => { const g = welt.kristall(new T.Vector3(q.x, q.y, q.z)); g.visible = false; teile.k.push(g); });
  }
  const wegwerfen = g => { welt.szene.remove(g); g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); };
  function spielteile(s) {
    teile.h.forEach(h => welt.szene.remove(h.g)); teile.ringe.forEach(q => wegwerfen(q.g)); if (nordBild) nordBild.weg(); teile.h = []; teile.ringe = []; teile.k.forEach((k, i) => { k.visible = !!s && !s.geholt.has(i); }); teile.ziel.visible = false; for (const n in teile.s) teile.s[n].visible = !!s; if (!s) return;
    teile.h = s.huerden.map(h => welt.huerde(h.x, h.z, h.ry, h.y, h.art, h.h)); teile.ringe = R.RINGE.map((p, i) => { const a = i ? R.RINGE[i - 1] : [R.START.ringe.x, 8, R.START.ringe.z]; const q = welt.ring(new T.Vector3(...p), new T.Vector3(p[0] - a[0], p[1] - a[1], p[2] - a[2]).normalize(), s.S.ring); q.g.visible = false; return q; });
  }
  // Landschaft aufbauen und durch den Tunnel wechseln
  function land(name) { if (welt) { teile.ringe.forEach(q => wegwerfen(q.g)); if (nordBild) nordBild.weg(); nordBild = null; fohlen = null; rest = []; if (zz) zz.vorLand(); welt.entsorge(pferd.g); } B.waehle(name); welt = B.neu($('bild')); welt.szene.add(pferd.g); pferd.male(welt.maler); if (zz) zz.nachLand(); if (name === 'nord') { nordBild = N.bild(welt); torT = merk.eistor ? 1 : 0; welt.eistorAuf(torT); } if (name === 'hoehle') { nordBild = HS.bild(welt); torT = merk.kuestentor ? 1 : 0; welt.eistorAuf(torT); } if (name === 'kueste') nordBild = KU.bild(welt); festeTeile(); spielteile(null); maleKarte(); anpassen(); if (sparsamAn) welt.sparsam(); }
  // Grobes und feines Pferd und die ganze Landschaft vorab zur Grafikkarte bringen, solange das Bild noch verdeckt ist
  function vorrat() { foDa(); restBauen(); if (nordBild && nordBild.figur && !nordBild.vorrat) { const v = nordBild.vorrat = new T.Group(); v.visible = false; for (const n of ['fuchs', 'eule', 'kitz', 'fohlen', 'schlitten']) if (N.hat(n)) v.add(nordBild.figur(n)); welt.szene.add(v); } }
  function vorwaermen() { vorrat(); pferd.abstand(9); welt.aufwaermen(); pferd.abstand(0); welt.aufwaermen(); }
  // Beim Start dasselbe in Portionen, dazwischen zeigt das Ladebild den Fortschritt
  async function anwaermen(zeige) { const n = 14; vorrat(); pferd.abstand(9); for (let k = 0; k < n; k++) { await zeige(k / n); welt.aufwaermen([k, n]); } await zeige(1); vorwaermen(); }

  // Das Eistor im Nordlichtland: geht auf, wenn alle fünf Aufgaben geschafft und alle zwölf Kristalle gefunden sind
  let torT = 0, torUhr = 0; const ALLE5 = ['tanz', 'eis', 'faehrte', 'licht', 'schlitten'], KS = () => B.L.weite ? [] : B.L.name === 'tal' ? merk.kristalle : B.L.name === 'nord' ? (merk.kristalleNord = merk.kristalleNord || []) : B.L.name === 'kueste' ? (merk.kristalleKueste = merk.kristalleKueste || []) : (merk.kristalleHoehle = merk.kristalleHoehle || []);
  // Zwei Tore mit gleicher Regel: Eistor (Nordlichtland zur Höhle) und Kristalltor (Höhle zur Abendküste)
  const TOR = { nord: { merk: 'eistor', auf: ['Das Eistor schmilzt!', 'Der Weg in die Kristallhöhle ist frei'], zu: 'Das Eistor ist zugefroren', ruf: 'Reite jetzt zum großen Eistor', weg: 'Reite zum Eistor', f: ['#bfeaff', '#c9a2ff'] }, hoehle: { merk: 'kuestentor', auf: ['Das Kristalltor öffnet sich!', 'Der Weg zur Abendküste ist frei'], zu: 'Das Kristalltor ist verschlossen', ruf: 'Reite jetzt zum Kristalltor', weg: 'Reite zum Kristalltor', f: ['#ffb27a', '#ff8aa0'] } }, tor = () => TOR[B.L.name], torOrt = () => { if (B.L.name === 'nord') return B.L.HOEHLE; const t = B.L.TORE[1], l = Math.hypot(t.x, t.z); return { x: t.x, z: t.z, h: t.h, sx: t.x / l * .6, sz: t.z / l * .6 }; };
  const torFehlt = () => B.L.name === 'nord' ? [ALLE5.filter(n => !Object.values(merk.best).some(b => b && b['nord-' + n])).length, 12 - new Set(merk.kristalleNord || []).size] : [['klang', 'strahl', 'lore'].filter(n => !(merk.frei || {})['hoehle-' + n]).length, 12 - new Set(merk.kristalleHoehle || []).size], torBereit = () => !!tor() && !merk[tor().merk] && torFehlt().every(n => !n);
  function torSchritt(dt) {
    const to = tor(); if (!to || merk[to.merk]) return; if (torT >= 1) { if (torBereit()) { merk[to.merk] = true; sichern(); } return; } const gast = zz.dahinter(); /* das andere Pferd ist schon hinter dem Tor: Es lässt auch dieses durch, freigespielt ist es damit noch nicht */ const H_ = torOrt(), nord = B.L.name === 'nord', d = Math.hypot(r.x - H_.x, r.z - H_.z); torUhr -= dt; if (torT > 0 || (d < 42 && !r.pr && (gast || torBereit()))) {
      if (!torT) { K.spiel('eisBricht'); melde(to.auf[0], to.auf[1], 5200); } const alt = torT; torT = Math.min(1, torT + dt / 3.6); welt.eistorAuf(torT);
      if (Math.random() < dt * 26) { const q = (Math.random() - .5) * 11; welt.spruehen(nord ? pos.set(H_.x + q, H_.h + Math.random() * 9, H_.z - 5.6) : pos.set(H_.x + H_.sx - H_.sz / .6 * q, H_.h + Math.random() * 8, H_.z + H_.sz + H_.sx / .6 * q), 12, 2.6, to.f[Math.random() < .5 ? 0 : 1], 1.2, 5); }; if (Math.floor(alt * 5) !== Math.floor(torT * 5)) K.spiel(torT < 1 ? 'schmilzt' : 'geschafft'); if (torT >= 1 && torBereit()) { merk[to.merk] = true; sichern(); }
    } else if (d < 19 && torUhr <= 0 && !r.pr && !torBereit()) { torUhr = 14; const [a, k] = torFehlt(); melde(to.zu, 'Es fehlen noch ' + [a && (a === 1 ? '1 Aufgabe' : a + ' Aufgaben'), k && (k === 1 ? '1 Kristall' : k + ' Kristalle')].filter(Boolean).join(' und '), 4600); }
  }
  // Wegweiser in der Höhle: zeigt der Reihe nach auf die Aufgaben, die noch nie geschafft wurden
  const hoehlenZiel = () => { if (r && r.klein) return null; if (B.L.name === 'tal' && !merk.weite) { const P = B.L.PORTAL; return { x: P.x, z: P.z, text: 'Neu: Reite durch das Portal' }; } if (!B.L.hoehle && !B.L.abend) return null; const n = (B.L.abend ? ['schild', 'wellen', 'lichter'] : ['klang', 'strahl', 'lore']).find(a => !(merk.frei || {})[(B.L.abend ? 'kueste-' : 'hoehle-') + a]); return n ? { x: B.L.START[n].x, z: B.L.START[n].z, name: B.L.NAME[n] } : null; };
  const torRuf = () => { if (torBereit() && !torT) setTimeout(() => { if (r && torBereit() && !torT) melde('Alles geschafft!', tor().ruf, 5600); }, 6200); };
  function dunkel(text, tu) { wechsel = true; const d = $('dunkel'); d.textContent = text; d.className = 'da'; setTimeout(() => requestAnimationFrame(() => { tu(); zuletzt = 0; setTimeout(() => { d.className = ''; wechsel = false; }, 60); }), 520); }
  // Portale und die wachsende Welt (weite.js)
  let bildZeit = 0; const messung = $('wachsmessung');
  function weiteSchritt(dt) {
    const we = welt.weite; if (B.L.weite) weiteKarte(); { const da = B.L.weite && !we.ruf.an && !r.innen && Math.hypot(r.x - we.P.x, r.z - we.P.z) > 70; if ($('heim').hidden === da) $('heim').hidden = !da; }
    if (!wechsel && !r.pr && we.portal(r, dt)) { we.sperre(); K.spiel('tunnel'); if (we.P.nach === 'weite') hin('weite', B.LAENDER.weite.start.x, B.LAENDER.weite.start.z, 0); else { const P = B.LAENDER.tal.PORTAL; hin('tal', P.x - Math.sin(P.ry) * 7, P.z - Math.cos(P.ry) * 7, P.ry); } return; }
    we.tu(r, dt, bildZeit, (n, s) => { if (n === 'waechst') { K.spiel('tunnel'); melde(s.t, s.u, 4600); } else { K.spiel('geschafft'); melde(n === 'wolke' ? 'Gelandet auf der Wolke!' : 'Gelandet auf der Insel!', '', 3000); }
    });
    if (messung && B.L.weite && we.fertig() && we.mess.s > we.mess.ende) { we.mess.ende = we.mess.s + 3; const m = we.mess, t = 'Messung: ' + Math.round(m.n / m.s) + ' Bilder pro Sekunde, längster Halt ' + m.lang.toFixed(2).replace('.', ',') + ' Sekunden'; if (messung.textContent !== t) messung.textContent = t; messung.hidden = false; }
  }
  // Runde Karte der wachsenden Welt: Der Reiter bleibt in der Mitte, das Bild wird zeilenweise im Hintergrund nachgemalt
  const WK = { n: 116, m: 900, zeile: 0, x: 0, z: 0, nx: 0, nz: 0, bild: null, c: null, da: false };
  function weiteKarte() {
    const n = WK.n; if (!WK.c) { WK.c = document.createElement('canvas'); WK.c.width = WK.c.height = n; WK.bild = WK.c.getContext('2d').createImageData(n, n); } const F_ = B.L.fern, e = WK.m * 1.3 / n; if (!WK.zeile) { WK.nx = r.x; WK.nz = r.z; }
    for (let q = 0; q < 2; q++, WK.zeile++) for (let i = 0; i < n; i++) { const x = WK.nx + (i - n / 2) * e, z = WK.nz + (WK.zeile - n / 2) * e, h = F_(x, z), k = (WK.zeile * n + i) * 4, l = h < -.2 ? 1 : klemm(1 + (h - F_(x - 6, z + 6)) * .05, .62, 1.45), c = h < -6 ? [32, 72, 96] : h < -.2 ? [48, 112, 128] : h < 1.8 ? [186, 166, 122] : h < 40 ? [74 + h, 104 + h * .5, 52 + h * .5] : h < 66 ? [140, 134, 126] : [226, 232, 240]; for (let p = 0; p < 3; p++) WK.bild.data[k + p] = c[p] * l; WK.bild.data[k + 3] = 255; }
    if (WK.zeile >= n) { WK.zeile = 0; WK.x = WK.nx; WK.z = WK.nz; WK.c.getContext('2d').putImageData(WK.bild, 0, 0); WK.da = true; }
  }
  function karteWeite(g) {
    const q = 280 / WK.m, X = x => 140 + (x - r.x) * q, Z = z => 140 + (z - r.z) * q; g.fillStyle = 'rgb(32,72,96)'; g.fillRect(0, 0, 280, 280); if (WK.da) { const s = WK.m * 1.3 * q; g.drawImage(WK.c, X(WK.x) - s / 2, Z(WK.z) - s / 2, s, s); }
    for (const o of B.L.INSELN) { g.fillStyle = o.wolke ? 'rgba(255,255,255,.92)' : 'rgba(228,190,235,.92)'; g.beginPath(); g.arc(X(o.x), Z(o.z), Math.max(5, o.r * q * 1.1), 0, 7); g.fill(); }
    const P = welt.weite.P, tor_ = (x, y) => { const bogen = (b, h) => { g.beginPath(); g.moveTo(x - b, y + h); g.lineTo(x - b, y - 2); g.arc(x, y - 2, b, Math.PI, 0); g.lineTo(x + b, y + h); g.closePath(); }; bogen(14, 14); g.lineJoin = 'round'; g.strokeStyle = '#11161c'; g.lineWidth = 6; g.stroke(); g.fillStyle = P.f; g.fill(); bogen(7, 14); g.fillStyle = '#1b2430'; g.fill(); }, rand_ = (x, z) => { const l = Math.hypot(X(x) - 140, Z(z) - 140), f = Math.min(1, 114 / (l || 1)); tor_(140 + (X(x) - 140) * f, 140 + (Z(z) - 140) * f); }; rand_(P.x, P.z); if (welt.weite.ruf.an) rand_(welt.weite.ruf.x, welt.weite.ruf.z);
    g.save(); g.translate(140, 140); g.rotate(-r.w); g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  $('heim').addEventListener('click', () => { if (!r || !welt.weite || !B.L.weite) return; $('heim').hidden = true; K.spiel('tunnel'); welt.weite.rufe(r); melde('Ein Portal öffnet sich', 'Reite oder fliege hindurch', 3200); });
  function reise(t) {
    const kann = r.kann, stufe = r.stufe, von = B.L.name; r.abbrechen(); K.spiel('tunnel');
    wechsel = true; N.laden().then(() => dunkel(t.name, () => { if (von === 'kueste') merk.kuestentor = true; /* wer von dort kommt, findet das Tor offen */ land(t.nach); const g = B.L.TORE.find(q => q.nach === von) || B.L.TORE[0], l = Math.hypot(g.x, g.z), ax = g.x / l, az = g.z / l; if (lage !== 'ritt') return; aufbrechen(stufe, kann, { x: g.x + ax * 5, z: g.z + az * 5, w: Math.atan2(ax, az), tempo: 6 }); K.land(t.nach); melde(B.L.titel, t.nach === 'nord' ? (von === 'tal' ? 'Fünf Lichtsäulen, fünf neue Abenteuer' : '') : t.nach === 'hoehle' || t.nach === 'kueste' ? (hoehlenZiel() ? 'Drei neue Aufgaben warten. Folge dem Pfeil!' : 'Alle drei Aufgaben sind geschafft') : '', 4600); vorwaermen(); }));
  }
  // Karte einmal malen
  const kartenGrund = document.createElement('canvas'); let kartenBild = null, kartenZeile = 999; /* von, bis: nur einzelne Zeilen, damit es beim Reiten nicht hakt */ function maleKarte(von = 0, bis = 280) { if (B.L.weite) { WK.zeile = 0; WK.da = false; } $('heim').hidden = true; if (B.L.weite) return; const n = 280; if (kartenGrund.width !== n) kartenGrund.width = kartenGrund.height = n; const g = kartenGrund.getContext('2d'), b = kartenBild = kartenBild || g.createImageData(n, n); for (let j = von; j < bis; j++) for (let i = 0; i < n; i++) { const x = (i / n - .5) * (B.L.karte || 640), z = (j / n - .5) * (B.L.karte || 640), h = B.hoehe(x, z), l = klemm(1 + (h - B.hoehe(x - 5, z + 5)) * .07, .6, 1.5), schnee = B.L.nacht, c = B.L.hoehle ? (h < -.2 ? [30, 110, 140] : h < 14 ? [92 + h * 3, 82 + h * 3, 122 + h * 3] : [34, 30, 52]) : schnee ? (h < -.2 ? [92, 150, 178] : h < 42 ? [196 - h, 208 - h, 226 - h * .6] : [128, 138, 160]) : h < -.2 ? [38, 82, 104] : h < 1.8 ? [170, 150, 108] : h < 42 ? [74 + h, 96 + h * .6, 52 + h * .5] : [150, 148, 145], k = (j * n + i) * 4; for (let q = 0; q < 3; q++) b.data[k + q] = c[q] * (h < -.2 ? 1 : l); b.data[k + 3] = 255; } if (bis < n) return; g.putImageData(b, 0, 0); g.fillStyle = 'rgba(190,170,215,.75)'; B.L.INSELN.forEach(o => { g.beginPath(); g.arc(140 + o.x * n / 640, 140 + o.z * n / 640, o.r * n / 640, 0, 7); g.fill(); }); }
  // Beim Eistanz zeigt die runde Karte die ganze Figur: Gold ist noch zu reiten, Türkis ist geschafft
  function figurKarte(g, p) {
    const P = p.perlen; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const o of P) { a = Math.min(a, o.x); b = Math.max(b, o.x); c = Math.min(c, o.z); d = Math.max(d, o.z); } const q = 184 / Math.hypot(b - a, d - c) * 1.06, X = x => 140 + (x - (a + b) / 2) * q, Z = z => 140 + (z - (c + d) / 2) * q, zug = (von, bis, f, w) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); for (let i = von; i <= bis; i++) { const o = P[i % P.length]; g[i === von ? 'moveTo' : 'lineTo'](X(o.x), Z(o.z)); } g.stroke(); };
    g.fillStyle = '#14304a'; g.fillRect(0, 0, 280, 280); g.lineJoin = g.lineCap = 'round'; zug(0, P.length, '#0a1624', 20); zug(0, P.length, '#f0a92e', 11); if (p.n) zug(0, p.n, '#4fe3d2', 11); else { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(P[0].x), Z(P[0].z), 13, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.arc(140, 140, 124, 0, 7); g.clip(); const l = Math.hypot(X(r.x) - 140, Z(r.z) - 140), f = Math.min(1, 116 / (l || 1)); g.translate(140 + (X(r.x) - 140) * f, 140 + (Z(r.z) - 140) * f); g.rotate(-r.w); g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -22); g.lineTo(14, 15); g.lineTo(0, 7); g.lineTo(-14, 15); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  function karte() {
    const g = $('karte').getContext('2d'), q = 280 / (B.L.karte || 640), X = x => 140 + x * q, punkt = (x, z, f, a) => { g.fillStyle = f; g.strokeStyle = '#11161c'; g.lineWidth = 2; g.beginPath(); g.arc(X(x), X(z), a, 0, 7); g.fill(); g.stroke(); }; if (B.L.weite) return karteWeite(g); if (r.pr && r.pr.art === 'tanz' && r.pr.perlen) return figurKarte(g, r.pr); if (B.L.hoehle && r.pr && HS.karte(g, r, r.pr)) return; g.drawImage(kartenGrund, 0, 0);
    if (B.L.STALL) { const x = X(B.L.STALL.x), y = X(B.L.STALL.z); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 17, y - 3); g.lineTo(x + 12, y - 3); g.lineTo(x + 12, y + 13); g.lineTo(x - 12, y + 13); g.lineTo(x - 12, y - 3); g.lineTo(x - 17, y - 3); g.closePath(); g.strokeStyle = '#11161c'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#ffd98a'; g.fill(); g.fillStyle = '#7a3f1c'; g.fillRect(x - 5, y + 2, 10, 11); }
    R.KRISTALLE.forEach((k, i) => { if (!r.geholt.has(i)) punkt(k.x, k.z, '#c9ecff', 4.5); }); for (const n in R.START) punkt(R.START[n].x, R.START[n].z, FARBE[n], 9); if (r.pr && r.pr.ziel) punkt(r.pr.ziel.x, r.pr.ziel.z, '#fff', 8);
    // Tore zu den anderen Welten: kleiner Torbogen in der Farbe der Welt, noch verschlossen in Grau
    for (const t of B.L.TORE) { const l = Math.hypot(t.x, t.z) * q, f = Math.min(1, 116 / l), x = 140 + t.x * q * f, y = 140 + t.z * q * f, bogen = (b, h) => { g.beginPath(); g.moveTo(x - b, y + h); g.lineTo(x - b, y - 2); g.arc(x, y - 2, b, Math.PI, 0); g.lineTo(x + b, y + h); g.closePath(); }; bogen(14, 14); g.lineJoin = 'round'; g.strokeStyle = '#11161c'; g.lineWidth = 6; g.stroke(); g.fillStyle = t.zu ? '#9aa3ad' : t.f; g.fill(); bogen(7, 14); g.fillStyle = '#1b2430'; g.fill(); }
    zz.karte(g, X);
    g.save(); g.translate(X(r.x), X(r.z)); g.rotate(-r.w); g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  // ---------- Ausritt ----------
  let meldUhr = 0, anfahrt = 0, sprungAlt = false, landenAlt = false, hornGlut = 0, kamP = new T.Vector3(), kamZ = new T.Vector3(), kamNeu = true, neig = [0, 0], fern = 0;
  function melde(t, u, dauer) { const m = $('meldung'); m.firstElementChild.textContent = t; m.lastElementChild.textContent = u || ''; m.className = 'da'; clearTimeout(meldUhr); meldUhr = setTimeout(() => { m.className = ''; }, dauer || 2600); }
  function losreiten(stufe) { const d = D(); K.wecken(); $('hinweis').hidden = true; aufbrechen(stufe, { fluegel: d.fluegel !== 'ohne', horn: d.horn !== 'ohne' }, zz.platz()); if (!zz.stufe()) melde(d.name, d.fluegel !== 'ohne' ? 'Fliegen: tippen zum Springen, halten zum Steigen' : 'Reite zu den Lichtsäulen', 4200); }
  function aufbrechen(stufe, kann, ort) {
    foEnde(); const d = D(); r = R.neu(stufe, kann, welt.hindernis, ort); $('ritt').classList.toggle('klein', r.klein); if (tor() && !merk[tor().merk]) KS().forEach(i => r.geholt.add(i)); spielteile(r); teile.runen.forEach(q => q.an(0)); zeige('ritt'); pause.spielt(true); $('umstylen').hidden = !r.innen; anfahrt = 0; kamNeu = true; neig = [0, 0]; sprungAlt = landenAlt = false; hornGlut = 0; blickVor(); $('landen').hidden = true; knoepfe(r.klein ? { fluegel: 'ohne' } : d); if (r.klein) teile.k.forEach(k => { k.visible = false; }); $('kristalle').hidden = !!B.L.weite; kartenZeile = 999; if (messung) messung.hidden = true; $('kristalle').textContent = r.geholt.size + ' von 12 Kristallen'; auftragAlt = ''; $('auftrag').textContent = '';
    if (!merk.geschaut && !r.klein) { const q = r; setTimeout(() => { if (r === q && !r.pr && !merk.geschaut && !pause.steht()) melde('Umschauen', 'Mit dem Finger über das Bild ziehen', 4000); }, 5200); }
  }
  function knoepfe(d) { const f = d.fluegel !== 'ohne'; tasteAlt = ''; $('sprung').hidden = false; $('sprung').firstElementChild.textContent = f ? 'Fliegen' : 'Sprung'; $('kraft').hidden = !(r.S.kraft && f); }
  const zahl = v => v.toFixed(1).replace('.', ',');
  function freischalten(n, text) { if (merk.frei[n]) return ''; merk.frei[n] = true; sichern(); setTimeout(() => K.spiel('frei'), 900); return 'Neu im Stall: ' + text; }
  const GEWINN = { sprung: 'Drachenpanzer', ringe: 'Lichtflügel', runen: 'Kristallkrone', 'nord-schlitten': 'Winterdecke', 'nord-tanz': 'Eisfunken', 'nord-eis': 'Nordlichtkrone', 'nord-licht': 'Nordlichtspur', 'nord-faehrte': 'Das Fohlen wohnt jetzt bei dir', 'hoehle-klang': 'Klangfunken', 'hoehle-strahl': 'Horn aus Lichtkristall', 'hoehle-lore': 'Grubenlampe', 'kueste-wellen': 'Meeresleuchten', 'kueste-lichter': 'Horn in Abendrot', 'kueste-schild': 'Muschelkranz' };
  const nordTon = { f: null, a: 0 };
  const pos = new T.Vector3();
  function ereignis(e) {
    if (r.klein && foEreignis(e)) return; const v = e.wert; pos.set(r.x, r.y, r.z); K.spiel(e.n === 'frei' ? 'eisBricht' : v && v.grund === 'ab' ? 'tipp' : e.n, e.n === 'geschafft' || e.n === 'verloren' ? 0 : v);
    if (e.n === 'kristall') { const k = teile.k[v]; k.visible = false; welt.spruehen(k.position, 60, 3.2, '#9fdcff', 1.2); const ks = KS(); if (!ks.includes(v)) { ks.push(v); sichern(); } const n = r.geholt.size; $('kristalle').textContent = n + ' von 12 Kristallen'; let t = ''; if (merk.kristalle.length >= 6) t = freischalten('kristalle', 'Flammenmähne und Flammenschweif'); if (n === 12) melde(B.L.hoehle ? 'Alle Höhlenkristalle!' : 'Alle Lichtkristalle!', t, 5000); else if (t) melde('Lichtkristalle', t, 5000); torRuf(); }
    else if (e.n === 'beginn') { const S = r.S; melde(NAME[v], B.L.eigen ? SP().START_TEXT[v] : v === 'sprung' ? 'Überspringe die 7 Hürden' + (S.zeit ? ' in ' + S.zeit + ' Sekunden' : '') : v === 'ringe' ? 'Fliege durch alle 8 Ringe' : 'Bringe alle 6 Steine zum Leuchten', B.L.eigen ? 4600 : 3400); welt.spruehen(pos.setY(r.y + 1.5), 50, 3, FARBE[v], 1); }
    else if (e.n === 'brauche') melde(NAME[v], v === 'ringe' || v === 'lichter' ? 'Dafür braucht dein Pferd Flügel.' : 'Dafür braucht dein Pferd ein Horn.', 3600);
    else if (e.n === 'tunnel') reise(v);
    else if (e.n === 'figur') melde(v, 'Folge dem goldenen Weg', 2200);
    else if (e.n === 'klang') { nordBild.blitz(v); const p = HS.klangPlatz(v); welt.spruehen(pos.set(p.x, B.hoehe(p.x, p.z) + 3, p.z), 22, 1.6, HS.HEX[v], 1.1, -.5); }
    else if (e.n === 'hoerzu') melde('Hör gut zu', 'Merk dir die Reihenfolge', 1800);
    else if (e.n === 'nachreiten') melde('Jetzt du!', 'Reite zu den Kristallen', 1900);
    else if (e.n === 'melodieFertig') { melde('Richtig!', 'Die nächste Melodie ist einen Ton länger', 1900); welt.spruehen(pos.setY(r.y + 2), 70, 3, '#ffe9a0', 1.3, .4); }
    else if (e.n === 'falsch') melde('Das war ein anderer Kristall', 'Hör noch einmal zu', 2200);
    else if (e.n === 'trifft') { if (r.pr) melde('Getroffen!', 'Reite zum nächsten Kristall', 2400); welt.spruehen(pos.set(r.x, r.y + 2.6, r.z), 60, 2.6, '#fff0c0', 1.2, .2); }
    else if (e.n === 'fang') welt.spruehen(pos.setY(r.y + 1.7), 12, 1.8, v.seite < 0 ? HS.HEX[0] : v.seite ? HS.HEX[4] : HS.HEX[2], .6, 1);
    else if (e.n === 'welleLos') melde('Los!', 'Hol die Leuchtwelle ein', 1500);
    else if (e.n === 'muschel') welt.spruehen(pos.set(v.x, r.y + 1.3, v.z), 26, 2.4, '#ffc9b8', .9, 1);
    else if (e.n === 'laterne') { if (r.pr) melde('Es leuchtet!', 'Flieg zum nächsten Felsen', 2200); welt.spruehen(pos.set(v.x, v.y + 1.8, v.z), 80, 3, '#ffbe6a', 1.4, -.6); }
    else if (e.n === 'kind') welt.spruehen(pos.set(v.x, B.hoehe(v.x, v.z) + .6, v.z), 7, .7, '#e6ffb0', .9, -.6);
    else if (e.n === 'imMeer') { if (r.pr) melde(r.pr.n + ' von ' + r.pr.k.length + ' im Meer', '', 1300); welt.spruehen(pos.set(v.x, .1, v.z), 26, 1.7, '#dffcff', .8, 6); }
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
    else if (e.n === 'platsch') welt.spruehen(pos.setY(.1 + Math.max(0, r.y + B.flussTief(r.x, r.z))), 60, 3, '#dff4ff', .8, 9);
    else if (e.n === 'landung') { if (v > 3) welt.spruehen(pos.setY(r.y + .1), 16, 1.4, '#8d7a58', .6, 3); }
    else if (e.n === 'geschafft') {
      if (v.art === 'strahl') { nachblick = 4.6; const A = HS.ausgang(); ['#ff5f5f', '#ffb04a', '#fff06a', '#6aff8a', '#5fc0ff', '#b57aff'].forEach((f, i) => setTimeout(() => { if (B.L.hoehle) welt.spruehen(hilf.set(A.x, A.y, A.z - 2), 45, 5, f, 2.2, .5); }, 700 + i * 260)); } if (v.art === 'klang') { const q = r; v.folge.forEach((f, i) => setTimeout(() => { if (r === q && B.L.hoehle && !pause.steht()) { nordBild.blitz(f); K.spiel('klang', f); } }, 1500 + i * 260)); }
      const b = (merk.best[r.stufe] = merk.best[r.stufe] || {}), art = (B.L.hoehle ? 'hoehle-' : B.L.nacht ? 'nord-' : B.L.abend ? 'kueste-' : '') + v.art, alt = b[art], neu = !alt || v.zeit < alt; if (neu) b[art] = v.zeit; sichern(); const t = (art === 'nord-faehrte' && einziehen()) || freischalten(art, GEWINN[art]);
      if (!r.klein && !zz.stufe() && TAL.includes(art)) rekorde.fertig(art + '-' + r.stufe, Math.round(v.zeit * 10), '', 3400);
      melde(NAME[v.art] + ' geschafft', (v.art === 'sprung' ? v.ok + ' von 7 sauber, ' : v.art === 'schlitten' ? v.ok + ' von 6 Geschenken, ' : v.art === 'lore' ? v.ok + ' von ' + v.von + ' Kristallen' : '') + (v.art === 'lore' ? '' : zahl(v.zeit) + ' Sekunden') + (t ? '. ' + t : neu && alt && v.art !== 'lore' ? '. Neue Bestzeit!' : ''), 6000); welt.spruehen(pos.setY(r.y + 2.5), 160, 6, FARBE[v.art], 2); torRuf();
    } else if (e.n === 'verloren' && v.grund === 'ab') melde('Abgebrochen', 'Du kannst frei weiterreiten', 2600);
    else if (e.n === 'verloren') melde(v.grund === 'zeit' ? 'Die Zeit ist um' : 'Fast geschafft', v.art === 'sprung' ? v.ok + ' von 7 sauber, du brauchst ' + r.S.sauber : v.grund === 'gaben' ? 'Nur ' + v.ok + ' Geschenke, du brauchst ' + N.STUFEN[r.stufe].gaben : v.grund === 'lore' ? v.ok + ' von ' + v.von + ' Kristallen, du brauchst ' + Math.ceil(v.von * HS.STUFEN[r.stufe].anteil) : v.grund === 'welle' ? 'Die Welle war schneller. Sammle Muscheln, sie machen dich flink' : v.grund === 'klang' ? 'Die Melodie war schwer. Versuch es gleich noch einmal' : v.grund === 'schnee' ? 'Die Spur ist zugeschneit. Versuch es gleich noch einmal' : 'Versuch es gleich noch einmal', 3800);
  }
  let auftragAlt = '', kartenUhr = 0; const eingabe = { schneller: false, lenk: 0, sprung: false, sprungNeu: false, rueck: false, landen: false, landenNeu: false }; let pruefer = null;
  const zf = new T.Vector3(), hilf = new T.Vector3();
  // Außenkamera um das Pferd herum: geglätteter Platz, gedreht um den Blick des Fingers, nie im Boden
  const platz = new T.Vector3(), schauV = new T.Vector3(), schauN = new T.Vector3(); let schauW = 0, nachblick = 0;
  // Kamera bleibt im Stall oder im Tunnel, wenn das Pferd drin ist, und sonst draußen
  function drinnenBleiben(p) {
    const S = B.L.STALL, M = B.STALLMASS;
    if (S && r.innen) { const vorn = S.z - M.z, imTor = Math.abs(p.x - S.x) < M.tor - .5; p.x = klemm(p.x, S.x - M.x + .5, S.x + M.x - .5); if (!imTor) p.z = Math.max(p.z, vorn + .5); p.z = Math.min(p.z, S.z + M.z - .5); p.y = klemm(p.y, S.h + .5, p.z < vorn + .4 ? S.h + 4.6 : S.h + 4.9); }
    else if (S && B.imStall(p.x, p.z, .4) && p.y < B.dach(p.x) + .6) { if (Math.abs(r.x - S.x) < M.tor && r.z < S.z) { p.x = klemm(p.x, S.x - M.x + .5, S.x + M.x - .5); p.y = Math.min(p.y, S.h + 4.4); } else p.y = B.dach(p.x) + .8; }
    const t = B.imTunnel(r.x, r.z), u = B.imTunnel(p.x, p.z); if (u && u.l > -1 && p.y < u.t.h + 14) { const T_ = u.t, R_ = Math.hypot(T_.x, T_.z), ax = T_.x / R_, az = T_.z / R_, q = (p.x - T_.x) * -az + (p.z - T_.z) * ax, k = klemm(q, -4, 4) - q; p.x += -az * k; p.z += ax * k; p.y = Math.min(p.y, T_.h + 5.4); } return p;
  }
  let felsZug = 1, felsAuf = 1.1, kamHub = 0, zugV = 0;
  // Bodenhöhe für die Kamera: unter einer Steilwand zählt der Boden oben auf dem Fels nicht
  function kamBoden(x, z) { const h = B.hoehe(x, z); if (!B.L.fels) return Math.max(0, h); const s = B.rechnen.sanft(3, 6, h - r.y) * B.rechnen.sanft(5, 1, B.L.kante(x, z)); return Math.max(0, h - (h - r.y + 1) * s); }
  function blickPlatz(dt) {
    const y = r.y + 1.75, dx = kamP.x - r.x, dy = kamP.y - y, dz = kamP.z - r.z, c = Math.cos(blick.az), s = Math.sin(blick.az), flach = Math.hypot(dx, dz) || .001, weit = Math.hypot(flach, dy), h0 = Math.atan2(dy, flach), h = klemm(h0 - blick.el, Math.min(h0, -.3), 1.3), q = weit * Math.cos(h) / flach;
    platz.set(r.x + (dx * c + dz * s) * q, y + weit * Math.sin(h), r.z + (dz * c - dx * s) * q); { const hub = Math.max(0, kamBoden(platz.x, platz.z) + .7 - platz.y); if (B.L.fels) { kamHub += (hub - kamHub) * (1 - Math.exp(-dt * 12)); platz.y += kamHub; } else platz.y += hub; } if (B.L.decke) platz.y = Math.min(platz.y, B.L.decke(platz.x, platz.z) - 1.4); drinnenBleiben(platz);
    if (B.L.fels) { // Fels zwischen Pferd und Kamera: Kamera rückt heran, dafür etwas höher
      const X = platz.x - r.x, Y = platz.y - y - .8, Z = platz.z - r.z; felsAuf += ((B.L.fels(r.x, y + 1.9, r.z) > 1 ? 1.1 : 0) - felsAuf) * (1 - Math.exp(-dt * 5));
      const frei = t => B.L.fels(r.x + X * t, y + .8 + felsAuf + (Y - felsAuf) * t, r.z + Z * t); let t = .12; while (t < 1 && frei(Math.min(1, t + .08)) > .9) t = Math.min(1, t + .08); if (t < 1) { let a = t, b = Math.min(1, t + .08); for (let i = 0; i < 4; i++) { const m = (a + b) / 2; frei(m) > .9 ? a = m : b = m; } t = a; }
      { const w = t < felsZug ? 11 + 7 * B.rechnen.sanft(.6, .1, frei(felsZug)) : 2.6, d = felsZug - t, m = (zugV + w * d) * dt, e = Math.exp(-w * dt); zugV = (zugV - w * m) * e; felsZug = t + (d + m) * e; if (felsZug > 1) { felsZug = 1; zugV = 0; } } if (felsZug < .995) platz.set(r.x + X * felsZug, y + .8 + Y * felsZug + (1 - felsZug) * felsAuf, r.z + Z * felsZug); }
    return platz;
  }
  function rittBild(dt) {
    pferd.g.visible = true; const pr0 = r.pr;
    const kl = r.klein, v = r.tempo, g = kl ? fohlen.f.g : pferd.g, sx = Math.sin(r.w), cz = Math.cos(r.w); g.position.set(r.x, r.y, r.z);
    const inLore = r.pr && r.pr.art === 'lore' ? r.pr : null, vorn = r.luft ? 0 : Math.max(-1.32, B.boden(r.x - sx * .55, r.z - cz * .55, r.y + .5)), hint = r.luft ? 0 : Math.max(-1.32, B.boden(r.x + sx * .7, r.z + cz * .7, r.y + .5)), nk = r.luft ? (r.fliegt ? klemm(r.vy * .035, -.2, .22) : 0) : klemm(Math.atan2(vorn - hint, 1.25), -.55, .55), rk = -r.lenk * klemm(v / 14, 0, 1) * (r.fliegt ? .42 : .11), q = 1 - Math.exp(-dt * 9); neig[0] += (nk - neig[0]) * q; neig[1] += (rk - neig[1]) * q; if (inLore) { neig[0] = inLore.nick + inLore.hoch * .20; neig[1] = inLore.roll * 1.3; } g.rotation.set(neig[0], r.w, neig[1], 'YXZ');
    if (kl) { pferd.bewege(dt, { tempo: 0 }); foRittBild(dt); } else pferd.bewege(dt, { tempo: inLore ? (inLore.ein < 1 ? 3 : 0) : r.luft ? v : Math.max(v, r.rueck, Math.abs(r.lenk) > .3 ? 1.1 : 0), rueck: !r.luft && r.rueck > .1, dreh: r.lenk, luft: r.luft, steigt: r.vy, fliegt: r.fliegt, schlaegt: r.schlaegt, schwimmt: r.schwimmt }); g.updateMatrixWorld(true);
    { const t0 = r.luft ? 0 : klemm(-r.y, 0, 1.32), t = t0 || r.luft ? t0 : B.flussTief(r.x, r.z); welt.bugwelle(r.x, r.z, r.w, t0 > .05 ? klemm(t0 / 1.1, 0, 1) : 0, v); if (t > .1 && t < 1.2 && v > 2 && Math.random() < dt * (4 + v * 2)) welt.spruehen(hilf.set(r.x - sx * .5, t0 ? .05 : r.y + t, r.z - cz * .5), 5, 1 + v * .12, '#dff4ff', .55, 9); if (r.wind) welt.spruehen(hilf.set(r.x + (Math.random() - .5) * 1.6, r.y + Math.random() * 1.8, r.z + (Math.random() - .5) * 1.6), 2, .5, Math.random() < .5 ? '#ffd98a' : '#bfe4ff', 1.3, -1.5); }
    // Kamera: Schwenk von außen in die Reitersicht
    anfahrt = Math.min(1, anfahrt + dt / 2.6); const innen = merk.sicht === 'reiter' && !kl, zielF = innen ? (anfahrt * anfahrt * (3 - 2 * anfahrt)) : 0; fern += ((zielF) - fern) * (1 - Math.exp(-dt * 3.4)); if (kamNeu) fern = 0;
    const s = 1 - fern, b = kl ? 0 : Math.sin(pferd.takt() * 6.283) * klemm((v - 5) / 8, 0, 1) * (r.luft ? 0 : .035) + (r.luft || r.schwimmt ? 0 : .024 * B.rechnen.sanft(2, 3.4, v) * (1 - B.rechnen.sanft(5.2, 7.6, v)) * Math.sin(pferd.takt() * 12.566) + .009 * B.rechnen.sanft(.3, 1.2, v) * (1 - B.rechnen.sanft(1.9, 3.4, v)) * Math.sin(pferd.takt() * 12.566)), hoch = innerHeight > innerWidth, ab = kl ? (hoch ? 5.4 : 4.1) + v * .09 : (hoch ? 6.9 : 5.2) + v * .10 + nordKam.x;
    // Blick kehrt nach dem Loslassen beim Reiten von selbst nach vorn zurück; im Stehen bleibt er
    if (!blick.finger.size) { blick.uhr -= dt; if (blick.uhr <= 0 && v > 1.5) { const m = Math.exp(-dt * 3); blick.az *= m; blick.el *= m; } }
    // Reiterplatz folgt der Neigung nur gedämpft, damit das Bild ruhig bleibt
    const aP = hilf.set(r.x + sx * ab, r.y + (kl ? 2.05 : 2.65) + nordKam.y - r.vy * (r.fliegt ? .08 : 0), r.z + cz * ab); aP.x += Math.cos(r.w) * nordKam.s; aP.z -= Math.sin(r.w) * nordKam.s; aP.y = Math.max(aP.y, kamBoden(aP.x, aP.z) + .9); if (kamNeu) kamP.copy(aP); kamP.lerp(aP, 1 - Math.exp(-dt * 6)); kamNeu = false; const ax = blickPlatz(dt);
    const k = welt.kamera, iy = r.y + 2.66 + b + Math.sin(neig[0]) * -.2; k.position.set(ax.x * s + (r.x + sx * .42) * fern, ax.y * s + iy * fern, ax.z * s + (r.z + cz * .42) * fern); if (fern > .985) k.position.set(r.x + sx * .42, iy, r.z + cz * .42);
    const weit = 1.6 + fern * 6 + nordKam.x * .4, bs = Math.sin(r.w + blick.az), bc = Math.cos(r.w + blick.az); zf.set(r.x - bs * weit, r.y + (kl ? 1.05 : 1.75) * s + fern * (1.75 + Math.cos(blick.az) * (Math.sin(neig[0]) * 5.2 + (r.fliegt ? -.7 : 0)) + Math.tan(blick.el) * 7.6), r.z - bc * weit); k.up.set(0, 1, 0); if (fern > .5) k.up.set(Math.cos(r.w) * -Math.sin(neig[1] * .5), 1, Math.sin(r.w) * Math.sin(neig[1] * .5)); { const q = pferd.reiter(); if (q) q.zeig(fern < .55); } k.clearViewOffset(); k.fov = (hoch ? 74 : 56) + fern * 12 + klemm(v - 8, 0, 8) * .7; k.lookAt(zf); k.updateProjectionMatrix();
    // Aufgaben in der Höhle: fester Blick auf die Klangkristalle oder den Lichtstrahl
    { nachblick = Math.max(0, nachblick - dt); const sc = !B.L.hoehle ? null : pr0 && pr0.eigen ? HS.schau(r, pr0) : nachblick > 0 ? HS.schauEnde() : null; schauW = klemm(schauW + (sc ? dt : -dt) / .7, 0, 1); if (sc) { if (schauW < .05) { schauV.set(...sc.von); schauN.set(...sc.nach); } const f_ = 1 - Math.exp(-dt * 5); schauV.lerp(hilf.set(...sc.von), f_); schauN.lerp(hilf.set(...sc.nach), f_); } if (schauW > 0) { const t = schauW * schauW * (3 - 2 * schauW); k.position.lerp(schauV, t); k.up.set(0, 1, 0); k.lookAt(zf.lerp(schauN, t)); k.updateMatrixWorld(); } }
    welt.licht(g.position, 17);
    // Teile
    teile.k.forEach((e, i) => { if (e.visible) { e.rotation.y = uhr * .9 + i; e.position.y = e.userData.y + Math.sin(uhr * 1.6 + i) * .14; } });
    r.huerden.forEach((h, i) => { const e = teile.h[i]; if (h.um && !e.fall) e.fall = .001; if (!h.um && e.fall) { e.fall = 0; e.ob.position.set(0, e.oy, 0); e.ob.rotation.set(0, 0, 0); } if (e.fall && e.fall < 1) { e.fall = Math.min(1, e.fall + dt * 1.9); const t = e.fall; e.ob.position.set(0, e.oy + .4 * t - (e.oy + .25) * t * t, .9 * t); e.ob.rotation.x = t * 2.3; e.ob.rotation.z = t * .12; } });
    const pr = r.pr, ringe = pr && pr.art === 'ringe'; teile.ringe.forEach((e, i) => { e.g.visible = !!ringe && i >= pr.n; if (e.g.visible) { const jetzt = i === pr.n; e.m.emissiveIntensity = jetzt ? .75 + .3 * Math.sin(uhr * 4) : .08; e.i.opacity = jetzt ? .16 + .05 * Math.sin(uhr * 3) : .03; } });
    r.runen.forEach((q, i) => { const e = teile.runen[i], a = e.a || 0, n = q.an ? (pr && pr.art === 'runen' && pr.rest < 5 ? .55 + .45 * Math.sin(uhr * 11) : 1) : 0; e.a = a + (n - a) * Math.min(1, dt * 6); e.an(e.a); });
    if (welt.weite) weiteSchritt(dt); if (nordBild) nordBild.tu(r, pr, dt, pferd.haupt()); nordAnzeige(pr, dt); if (!kl) foRitt(dt); torSchritt(dt);
    hornGlut = Math.max(pr && pr.art === 'runen' ? .8 : pr && pr.strahl ? 2.6 : pr && pr.nah ? .9 : 0, hornGlut - dt * 1.6); pferd.hornGlut(hornGlut); for (const n in teile.s) teile.s[n].visible = !pr && !kl && !zz.aufgabe(); /* an der Küste steht die Kamera weiter hinten: das Starttor macht Platz */ if (B.L.abend) for (const n in teile.t) if (teile.t[n]) teile.t[n].visible = !pr || pr.art !== n; teile.ziel.visible = !!(pr && pr.ziel && !kl && pr.art !== 'ringe' && pr.art !== 'licht' && !(pr.art === 'strahl' && pr.nah) && !(pr.art === 'tanz' && pr.perlen && pr.n)); if (teile.ziel.visible) { const o = pr.art === 'tanz' && pr.perlen ? pr.perlen[0] : pr.ziel; teile.ziel.position.set(o.x, B.hoehe(o.x, o.z) + 12, o.z); }
    // Anzeige
    { const weg = r.fliegt || !!(r.pr && r.pr.eigen && !r.klein); if ($('rueck').hidden !== weg) { $('rueck').hidden = weg; malen(); } }
    const ohneLanden = r.getragen && !!r.pr; if (!ohneLanden && $('landen').hidden === r.fliegt) { $('landen').hidden = !r.fliegt; malen(); } if (ohneLanden) $('landen').hidden = true; $('landen').classList.toggle('wirkt', r.landet);
    const duo = zz.aufgabe(); let t = duo ? zz.text() : ''; if (duo) { /* gemeinsame Aufgabe */ } else if (pr && pr.eigen) t = SP().TEXT[pr.art](pr); else if (pr) { const S = r.S; t = pr.art === 'sprung' ? pr.ok.size + ' von 7 sauber  ·  ' + (S.zeit ? 'noch ' + Math.ceil(Math.max(0, S.zeit - pr.zeit)) + ' s' : Math.floor(pr.zeit) + ' s') : pr.art === 'ringe' ? 'Ring ' + (pr.n + 1) + ' von 8' + (S.ringZeit ? '  ·  noch ' + Math.ceil(Math.max(0, pr.rest)) + ' s' : '') : r.runen.filter(q => q.an).length + ' von ' + r.runen.length + ' Steinen' + '  ·  noch ' + Math.ceil(Math.max(0, pr.rest)) + ' s'; }
    const fz = duo ? null : foZiel(), hz = !pr && !duo ? hoehlenZiel() : null, tz = !pr && !duo && !fz && !torT && torBereit() ? torOrt() : null, zl = duo ? zz.ziel(r) : pr ? pr.ziel : hz || fz || tz; if (hz && !t) t = hz.text || 'Aufgabe: ' + hz.name; else if (fz && !t) t = 'Folge ' + MF().name; else if (tz && !t) t = tor().weg; if (t !== auftragAlt) { auftragAlt = t; $('auftrag').textContent = t; } $('pfeil').hidden = !zl; if ($('aufhoeren').hidden === !!(pr || duo)) $('aufhoeren').hidden = !(pr || duo); if (zl) { const w = Math.atan2(-(zl.x - r.x), -(zl.z - r.z)) - r.w; $('pfeil').firstElementChild.style.transform = 'rotate(' + (-w * 57.3).toFixed(0) + 'deg)'; }
    if (r.S.kraft) $('kraft').firstElementChild.style.transform = 'scaleX(' + r.kraft.toFixed(2) + ')'; kartenUhr -= dt; if (kartenUhr <= 0) { kartenUhr = .1; karte(); }
    if (!kl) zauberspur(v, dt, sx, cz); zz.bild(dt);
    if (!kl && pferd.design().muster === 'sterne' && v > 8 && Math.random() < dt * 14) welt.spruehen(hilf.set(r.x + sx, r.y + 1.2, r.z + cz), 1, .6, '#cfc4ff', 1.2, .4);
    if (inLore) { loreWeg += v * dt; if (loreWeg > 2.4) { loreWeg = 0; K.spiel('gleis'); } } K.ritt(kl ? fohlen.f.u.uPh.value % 1 : r.rueck > .1 ? 1 - pferd.takt() : pferd.takt(), inLore ? 0 : Math.max(v, r.rueck), r.luft || r.schwimmt, r.schlaegt, r.nass, dt, B.L.hoehle || Math.hypot(r.x - HEIM.x, r.z - HEIM.z) < 9);
  }
  // Taste und Mähne passen sich den Aufgaben im Nordlichtland an
  let stille = false, loreWeg = 0, tasteAlt = '', schmilzt = 0, sichtVorher = null; const nordKam = { x: 0, y: 0, s: 0 }, KAM = { tanz: [4.2, 4.4], schlitten: [5.2, 2.1], licht: [2.4, .5], faehrte: [2.3, .7], klang: [3.4, 2.6], lore: [3.2, 2.1], strahl: [1.4, .7], wellen: [3.4, 1.7], schild: [6.2, 4.4], lichter: [1.2, .5] };
  function nordAnzeige(pr, dt) {
    const f = r.kann.fluegel || r.getragen, art = pr && pr.eigen ? pr.art : ''; let t = art === 'eis' && pr.nah ? 'Schmelzen' : art === 'licht' ? 'Steigen' : f ? 'Fliegen' : 'Sprung'; const ht = art && SP().taste ? SP().taste(pr) : '', weg = (art === 'tanz' && (r.eis || !!pr.perlen)) || art === 'schlitten' || ht === null; if (ht) t = ht;
    if (t + weg !== tasteAlt) { tasteAlt = t + weg; $('schneller').hidden = art === 'lore'; $('sprung').firstElementChild.textContent = t; $('sprung').hidden = weg; $('sprung').classList.toggle('wirkt', t === 'Schmelzen' || t === 'Drehen'); }
    // Beim Tanzen, Ziehen und mit dem Fohlen sieht man von außen mehr; danach gilt wieder die eigene Sicht
    const aussen = art === 'tanz' || art === 'eis' || art === 'schlitten' || art === 'licht' || !!(art && (B.L.hoehle || B.L.abend)) || (art === 'faehrte' && pr.fohlen.da); if (aussen && !pr.sicht) { pr.sicht = true; if (sichtVorher === null) sichtVorher = merk.sicht; merk.sicht = 'aussen'; } else if (!art && sichtVorher !== null) { merk.sicht = sichtVorher; sichtVorher = null; sichern(); }
    const ka = (art === 'tanz' && !r.eis) || (art === 'faehrte' && !pr.fohlen.da) ? null : KAM[art], f_ = 1 - Math.exp(-dt * 1.8); nordKam.x += ((ka ? ka[0] : 0) - nordKam.x) * f_; nordKam.y += ((ka ? ka[1] : 0) - nordKam.y) * f_;
    nordKam.s += ((art === 'eis' && pr.nah && r.tempo < 4 ? 3.6 : 0) - nordKam.s) * f_;
    if (pr && pr.strahl) { schmilzt -= dt; if (schmilzt <= 0) { schmilzt = art === 'strahl' ? .12 : .26; K.spiel(art === 'strahl' ? 'dreht' : 'schmilzt'); } }
    { const still = art === 'klang'; if (still !== stille) { stille = still; K.leiser(still); } }
    if (nordTon.f) { if (art !== 'licht' && nordTon.an) { nordTon.an = false; nordTon.rest = 12; } if (!nordTon.an) nordTon.rest -= dt; nordTon.a = klemm(nordTon.a + (nordTon.an || nordTon.rest > 0 ? 1.4 : -.5) * dt, 0, .92); pferd.haarTon(nordTon.f, nordTon.a); if (nordTon.a <= 0) nordTon.f = null; }
  }
  // Zauberspur: Funken an den Hufen, im Flug unter dem Bauch
  let spurRest = 0; const BOGEN = ['#ff5f5f', '#ffb04a', '#fff06a', '#6aff8a', '#5fc0ff', '#b57aff'];
  function zauberspur(v, dt, sx, cz) { const s = D().spur; if (s === 'ohne' || v < 2.5) return; spurRest += dt * Math.min(46, 10 + v * 3); while (spurRest > 1) { spurRest--; const q = Math.random(), a = (Math.random() - .5) * .5; hilf.set(r.x + sx * (.7 + q) + cz * a, r.y + (r.fliegt ? .5 : .12) + Math.random() * .3, r.z + cz * (.7 + q) - sx * a); welt.spruehen(hilf, 1, .35, s === 'glitzer' ? '#ffcf5a' : s === 'blueten' ? (Math.random() < .5 ? '#ff8fc4' : '#ffd9ec') : s === 'eis' ? (Math.random() < .5 ? '#8fe6ff' : '#ffffff') : s === 'klang' ? HS.HEX[Math.floor(Math.random() * 6)] : s === 'freund' ? ['#ffd98a', '#c9a2ff', '#ff8fc4'][Math.floor(Math.random() * 3)] : s === 'meer' ? ['#39e6d0', '#7ff7ea', '#2f9dff'][Math.floor(Math.random() * 3)] : s === 'polar' ? N.FARBEN[Math.floor(uhr * 1.5 + Math.random() * 2) % 5] : BOGEN[Math.floor(uhr * 5) % 6], 1.5, s === 'blueten' ? .15 : -.1); } }
  function rittSchritt(dt) {
    eingabe.schneller = an('schneller'); eingabe.lenk = (an('rechts') ? 1 : 0) - (an('links') ? 1 : 0); eingabe.sprung = an('sprung'); eingabe.rueck = an('rueck') && !(r.pr && r.pr.eigen && !r.klein); eingabe.landen = an('landen') || (tasten.has('rueck') && r.fliegt); if (pruefer) pruefer(r, eingabe); eingabe.sprungNeu = eingabe.sprung && !sprungAlt; sprungAlt = eingabe.sprung; eingabe.landenNeu = eingabe.landen && !landenAlt; landenAlt = eingabe.landen;
    r.gangart = merk.gangart || 'galopp'; const gw = !!r.pr || r.luft || r.schwimmt; if (gangFeld.hidden !== gw) gangFeld.hidden = gw;
    zz.rechne(dt); const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n && r; i++) { r.schritt(dt / n, eingabe); eingabe.sprungNeu = eingabe.landenNeu = false; if (r.ereignisse.length) r.ereignisse.splice(0).forEach(e => { if (r) ereignis(e); }); }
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
    requestAnimationFrame(takt); if (halb && lage === 'ritt' && zuletzt && jetzt - zuletzt < 28) return; const roh = bildZeit = zuletzt ? (jetzt - zuletzt) / 1000 : 1 / 60, dt = Math.min(.05, roh); zuletzt = jetzt; if (pause.steht()) return;
    if (lage === 'ritt' && rekorde.offen() !== listeOffen) { listeOffen = !listeOffen; if (listeOffen) { loslassen(); K.halt(); } else K.wecken(); } if (listeOffen && lage === 'ritt') return;     // beim Namen eintragen steht das Pferd
    const a = performance.now(); uhr += dt;
    if (lage === 'ritt') { if (!wechsel) { rittSchritt(dt); zausen(dt); } if (r && lage === 'ritt') rittBild(dt); }
    else if (!wechsel) { pferd.bewege(dt, { tempo: 0, zeigt: lage === 'stall' && (REITER[offen].n === 'Flügel' || (wandel && wandel.neu && !wandel.klein && wandel.t > 4.2 && wandel.t < 7.2)) ? .92 : 0 }); if (wandel) wandelSchritt(dt); if (lage === 'stufen') { soll.az += dt * .07; Object.assign(soll, { el: .13, d: 6.4, y: 1.4, z: 0, f: 0 }); } stallKamera(dt); stallFohlen(dt); welt.licht(pferd.g.position, 7); }
    welt.fussSchatten(0, pferd.g, pferd.g.visible); if (fohlen) welt.fussSchatten(1, fohlen.f.g, fohlen.f.g.visible); schaerfe(); welt.belebe(dt); pferd.abstand(lage === 'ritt' ? welt.kamera.position.distanceTo(pferd.g.position) : 0); welt.male(); rechen += performance.now() - a;
    if (roh < .2) { bilder++; summe += roh; }
    if (bilder >= 40) { const m = summe / bilder; rechenM = rechen / bilder; tempoRegeln(m); if (messen) { const z = welt.zahlen(); $('messen').hidden = false; $('messen').textContent = Math.round(1 / m) + ' Bilder/s, Rechnen ' + (rechen / bilder).toFixed(1) + ' ms, Feinheit ' + dichte.toFixed(1) + ', Dreiecke ' + z.triangles; } bilder = 0; summe = rechen = 0; }
  }
  // Als App meldet iPadOS die Höhe manchmal ohne die Uhrzeit-Leiste, dann bliebe unten ein leerer Streifen: Bild bis zum Rand ziehen
  function bildHoehe() { const quer = innerWidth > innerHeight, sb = quer ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), sh = quer ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height), f = sh - innerHeight; return navigator.standalone && Math.abs(sb - innerWidth) < 2 && f > 0 && f <= 60 ? sh : innerHeight; }
  function anpassen() { const h = bildHoehe(); $('bild').style.height = h === innerHeight ? '' : h + 'px'; welt.groesse(innerWidth, h, dichte); } window.addEventListener('resize', () => { if (welt) anpassen(); });
  // Ladebild (lade.js): vor jeder langen Rechnung erst den neuen Stand zeigen
  const lade = window.FantasieLade; let wach = false; const gemalt = s => new Promise(f => { lade.stand(s); lade.gemalt(f); });
  B.laden(lade.bild).then(() => gemalt(.4)).then(() => { pferd = P.neu(); return gemalt(.43); }).then(() => {
    land('tal'); wach = true; kleide(); stall(); Object.assign(kam, soll); lade.stand(.5);
    return Promise.all([P.bereit(), Promise.race([N.laden(), new Promise(f => setTimeout(f, 15000))])]);
  }).then(() => anwaermen(x => gemalt(.5 + .5 * x))).then(() => {
    window.Fantasiepferde = { freundBild: () => { const f = foBild && foBild.freund(); return f && f.g; }, zz: () => zz, pferd: () => pferd, lage: () => lage, laternen: () => nordBild && nordBild.laternen ? nordBild.laternen() : [], fohlen: () => fohlen, rest: () => rest, stallblick: k => { Object.assign(soll, k); }, ritt: () => r, merk: () => merk, pruefer: f => { pruefer = f; }, kleide: d => { Object.assign(D(), d); kleide(); maleAuswahl(); }, sicht: s => { merk.sicht = s; }, zahlen: () => welt.zahlen(), blick: () => ({ az: blick.az, el: blick.el, n: blick.finger.size }), kamera: () => welt.kamera, land: n => { land(n); if (n === 'tal') heim(); }, reise: t => reise(t || B.L.TORE[0]), welt: () => welt, rechnen: () => rechenM, spar: () => sparsamAn, halb: () => halb, ruhigesTempo: an => { halbErlaubt = an; if (!an && halb) { halb = false; gedeckelt = 0; langsam = 0; versuch = 1; rittD = 1.1; } } };
    lade.fertig(); requestAnimationFrame(takt); zz.beginnt(); if (lage === 'stall' && !/zuzweit/.test(location.search) && !rekorde.bereit()) foRuf();
  }).catch(e => { console.error(e.stack || e); lade.text(/^Bild fehlt/.test(e.message) || wach ? 'Es fehlt ein Bild. Bitte die Seite neu laden.' : 'Dieses Gerät kann das 3D-Bild leider nicht zeigen.'); });
})();
