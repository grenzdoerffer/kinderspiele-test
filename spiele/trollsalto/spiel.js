// TROLLSALTO, Ablauf: Bildschirme, Wurf abspielen, Spieler reihum, Computerzüge.
'use strict';
(function () {
  const TS = window.TS, L = TS.Logik, W = TS.Wurf, K = TS.Klang, $ = id => document.getElementById(id), T = THREE;
  const SCHL = 'kinderspiele.trollsalto.', lies = (k, e) => { try { const v = JSON.parse(localStorage.getItem(SCHL + k)); return v === null ? e : v; } catch (x) { return e; } }, merke = (k, v) => { try { if (v === null) localStorage.removeItem(SCHL + k); else localStorage.setItem(SCHL + k, JSON.stringify(v)); } catch (x) { } };
  let ziel = lies('ziel', 100), runde = lies('runde', [{ name: 'Spieler 1', art: 'mensch' }, { name: 'Spieler 2', art: 'mensch' }]), z = null, ton = lies('ton', true), B, trolle = [], phase = 'hand', schirm = 'start', flug = null, uhr = 0, plan = [], schnell = false, rueck = null, lauf = 0, zug = null;
  if (!L.ZIELE.includes(ziel)) ziel = 100; if (!Array.isArray(runde) || runde.length < 2) runde = [{ name: 'Spieler 1', art: 'mensch' }, { name: 'Spieler 2', art: 'mensch' }];
  // phase: hand (bereit), holt (rechnet und holt aus), fliegt, liegt, zurueck
  const spaeter = (s, f) => { const nr = lauf; plan.push({ t: uhr + s, f: () => { if (nr === lauf) f(); } }); };
  const dran = () => z && z.spieler[z.dran], mensch = () => z && dran().art === 'mensch' && z.sieger < 0;

  // ---------- Bildschirme ----------
  function zeige(name) {
    schirm = name; ['start', 'allein-wahl', 'aufstellung', 'regeln', 'ergebnis'].forEach(s => { $(s).hidden = s !== name; }); $('spiel').hidden = name !== 'spiel'; if (B && phase !== 'liegt' && phase !== 'fliegt') B.ganz(name !== 'spiel'); document.body.classList.toggle('im-spiel', name === 'spiel');
    if (name === 'start') { $('weiterspielen').hidden = !lies('partie', null); schilder(null); }
    if (name === 'aufstellung') listeZeichnen(); if (name !== 'spiel') document.querySelectorAll('.ziel').forEach(zielZeichnen);
  }
  function zielZeichnen(e) { e.textContent = ''; L.ZIELE.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p; b.className = p === ziel ? 'an' : ''; b.onclick = () => { ziel = p; merke('ziel', p); document.querySelectorAll('.ziel').forEach(zielZeichnen); K.spiele('tipp'); }; e.appendChild(b); }); }
  function listeZeichnen() {
    const e = $('liste'); e.textContent = '';
    runde.forEach((s, i) => {
      const d = document.createElement('div'); d.className = 'platz';
      if (s.art === 'mensch') { const f = document.createElement('input'); f.type = 'text'; f.maxLength = 14; f.value = s.name; f.autocomplete = 'off'; f.setAttribute('autocorrect', 'off'); f.setAttribute('aria-label', 'Name von Spieler ' + (i + 1)); f.onfocus = () => f.select(); f.oninput = () => { s.name = f.value; merke('runde', runde); }; f.onkeydown = x => { if (x.key === 'Enter') f.blur(); }; d.appendChild(f); }
      else { const b = document.createElement('button'); b.type = 'button'; b.className = 'art'; b.textContent = 'Computer: ' + L.STUFEN[s.art]; b.onclick = () => { const k = Object.keys(L.STUFEN); s.art = k[(k.indexOf(s.art) + 1) % k.length]; merke('runde', runde); listeZeichnen(); }; d.appendChild(b); }
      const w = document.createElement('button'); w.type = 'button'; w.className = 'fort'; w.textContent = '×'; w.setAttribute('aria-label', 'Entfernen'); w.disabled = runde.length < 3; w.onclick = () => { runde.splice(i, 1); merke('runde', runde); listeZeichnen(); }; d.appendChild(w); e.appendChild(d);
    });
  }
  function dazu(art) { let n = runde.length + 1; while (art === 'mensch' && runde.some(s => s.name === 'Spieler ' + n)) n++; runde.push({ name: art === 'mensch' ? 'Spieler ' + n : 'Computer', art }); merke('runde', runde); listeZeichnen(); $('los').scrollIntoView({ block: 'nearest' }); }
  function starten(spieler) {
    let c = 0; const viele = spieler.filter(s => s.art !== 'mensch').length > 1;
    beginne(L.neu(spieler.map((s, i) => ({ art: s.art, name: s.art === 'mensch' ? (s.name.trim() || 'Spieler ' + (i + 1)) : 'Computer' + (viele ? ' ' + ++c : '') })), ziel));
  }
  function beginne(stand) { lauf++; plan = []; zug = null; z = stand; schilder(null); inHand(); zeige('spiel'); reiheBauen(); sichernStand(); anDerReihe(); }
  const sichernStand = () => merke('partie', z && z.sieger < 0 ? z : null);

  // ---------- Anzeige ----------
  function reiheBauen() { const e = $('reihe'); e.textContent = ''; z.spieler.forEach(s => { const d = document.createElement('div'); d.className = 'spieler'; d.innerHTML = '<span></span><b></b><em></em><i></i>'; d.firstChild.textContent = s.name; e.appendChild(d); }); stand(); }
  function stand() {
    [...$('reihe').children].forEach((d, i) => { const s = z.spieler[i]; d.children[1].textContent = s.punkte; const offen = i === z.dran ? z.zug : 0; d.children[2].textContent = offen ? ' +' + offen : ''; d.children[3].style.width = Math.min(100, (s.punkte + offen) / z.ziel * 100) + '%'; d.classList.toggle('dran', i === z.dran); if (i === z.dran) { const r = $('reihe'); r.scrollTo({ left: d.offsetLeft - (r.clientWidth - d.offsetWidth) / 2, behavior: 'smooth' }); } });
    zahlen(z.zug, dran().punkte); knoepfe();
  }
  // Summe unten: diese Runde + gesichert = zusammen, zählt sichtbar hoch
  const zahl = {};
  function zahlen(runde, sicher) { setzeZahl('topf-zahl', runde); setzeZahl('sicher-zahl', sicher); setzeZahl('ganz-zahl', runde + sicher); $('feld-runde').classList.toggle('leer', !runde); }
  function setzeZahl(id, wert) { const v = zahl[id] || (zahl[id] = { jetzt: 0, soll: 0 }); if (wert > v.soll) { const f = $(id).parentNode; f.classList.remove('hopp'); void f.offsetWidth; f.classList.add('hopp'); } else v.jetzt = wert; v.soll = wert; $(id).textContent = Math.round(v.jetzt); }
  function zahlenLaufen(dt) { for (const id in zahl) { const v = zahl[id]; if (v.jetzt !== v.soll) { v.jetzt = Math.min(v.soll, v.jetzt + Math.max(8, (v.soll - v.jetzt) * 5) * dt); $(id).textContent = Math.floor(v.jetzt); } } }
  function knoepfe() {
    const frei = mensch() && (phase === 'hand' || phase === 'liegt' || phase === 'zurueck') && !(flug && flug.wartet) && !z.gesperrt; $('werfen').disabled = !frei; $('sichern').disabled = !frei || !z.zug;
    const s = dran(); $('sichern-text').textContent = z.zug && s.art === 'mensch' ? (s.punkte + z.zug >= z.ziel ? 'und gewinnen!' : 'dann ' + (s.punkte + z.zug) + ' von ' + z.ziel) : 'noch nichts zu sichern';
  }
  function ansage(text, art) { const e = $('ansage'); e.textContent = text; e.className = art || ''; }
  function schilder(l) { document.querySelectorAll('.schild').forEach((e, i) => { e.classList.toggle('da', !!l); if (l) { e.textContent = L.LAGEN[l[i]].name; const b = document.createElement('b'); b.textContent = L.LAGEN[l[i]].punkte; e.appendChild(b); } }); }

  // ---------- Ablauf ----------
  function anDerReihe() {
    flug = null; z.gesperrt = false; stand(); const s = dran(), rest = z.ziel - s.punkte;
    ansage(s.art === 'mensch' ? (z.spieler.length === 2 && z.spieler.some(p => p.art !== 'mensch') ? 'Du bist dran' : s.name + ' ist dran') : s.name + ' ist dran'); if (rest <= 15 && s.art === 'mensch') ansage($('ansage').textContent + ': noch ' + rest);
    if (s.art !== 'mensch') spaeter(0.9, computer);
  }
  function computer() { if (!z || z.sieger >= 0 || mensch()) return; if (!L.nochmal(z, Math.random)) { sichern(); return; } const ks = 0.25 + Math.random() * 0.7, ds = Math.random() * 1.6 - 0.8; schilder(null); ansage(dran().name + ' holt aus'); zug = { k: 0, d: 0, ks, ds, t: 0, selbst: true }; if (phase === 'liegt') inHand(true); }
  function werfen(kraft, seite) { if (phase !== 'hand' && phase !== 'liegt' && phase !== 'zurueck') return; schilder(null); ansage(''); zug = null; flug = { kraft, seite, w: null, t: 0 }; if (phase === 'liegt') inHand(true); if (phase === 'zurueck') flug.wartet = true; else phase = 'holt'; schnell = false; uhrHolt = uhr; knoepfe(); }
  let uhrHolt = 0;
  function gelandet() {
    const w = flug.w, r = L.wurf(z, w.lagen[0], w.lagen[1], w.kuscheln); phase = 'liegt'; schilder(w.lagen);
    const selten = w.lagen.some(l => l === 'stand' || l === 'kopf');
    if (r.weg) { z.gesperrt = true; ansage(r.verloren ? 'Zwei Faulpelze! ' + r.verloren + ' Punkte weg' : 'Zwei Faulpelze! Zug vorbei', 'weg'); K.spiele('weg'); L.weiter(z); z.dran = (z.dran + z.spieler.length - 1) % z.spieler.length; stand(); z.dran = (z.dran + 1) % z.spieler.length; sichernStand(); spaeter(2.4, () => { schilder(null); inHand(true); anDerReihe(); }); return; }
    ansage((r.doppelt ? 'Kuscheln! Doppelt: +' : w.lagen[0] === w.lagen[1] ? 'Zweimal ' + L.LAGEN[w.lagen[0]].name + ': +' : '+') + r.punkte, selten || r.doppelt ? 'toll' : ''); K.spiele(selten || r.doppelt ? 'gross' : 'punkte');
    sichernStand(); stand(); if (!mensch()) spaeter(schnell ? 0.7 : 1.5, computer); else { const f = flug; spaeter(2.6, () => { if (phase === 'liegt' && flug === f && mensch()) { schilder(null); inHand(true); } }); }
  }
  function sichern() {
    if (phase === 'fliegt' || phase === 'holt' || (flug && flug.wartet)) return; zug = null; const s = dran(), n = z.zug; if (!L.sichern(z)) return; K.spiele('sichern'); schilder(null); ansage(s.name + ' sichert ' + n + ' Punkte', 'toll');
    const naechster = z.dran; z.dran = z.spieler.indexOf(s); z.gesperrt = true; stand(); z.dran = naechster; sichernStand();
    if (z.sieger >= 0) spaeter(1.0, ende); else spaeter(1.3, () => { if (phase === 'liegt') inHand(true); anDerReihe(); });
  }
  function ende() {
    K.spiele('sieg'); $('sieger').textContent = z.spieler.length === 2 && z.spieler[z.sieger].art === 'mensch' && z.spieler.some(s => s.art !== 'mensch') ? 'Du hast gewonnen!' : z.spieler[z.sieger].name + ' gewinnt!';
    const e = $('rang'); e.textContent = ''; z.spieler.slice().sort((a, b) => b.punkte - a.punkte).forEach(s => { const d = document.createElement('div'), n = document.createElement('span'), p = document.createElement('b'); n.textContent = s.name; p.textContent = s.punkte; d.append(n, p); e.appendChild(d); });
    inHand(true); zeige('ergebnis');
  }
  function inHand(sanft) { rueck = sanft ? { t: 0, von: trolle.map(t => ({ p: t.position.clone(), q: t.quaternion.clone() })) } : null; phase = sanft ? 'zurueck' : 'hand'; B.ganz(schirm !== 'spiel'); if (!sanft) setzeHand(0); }
  function setzeHand(a) { trolle.forEach((t, i) => { const h = W.HAND[i], s = i ? 1 : -1; t.position.set(h.p[0], h.p[1] + Math.sin(uhr * 2.1 + i * 1.7) * 0.05 - a * 0.35, h.p[2] + a * 0.55); t.quaternion.set(...h.q); if (phase !== 'holt') t.rotateZ(Math.sin(uhr * 1.6 + i) * 0.05); else t.rotateX(-a * 0.0); t.userData.s = s; if (zug) { t.position.z += zug.k * 0.75; t.position.y -= zug.k * 0.55; t.position.x -= zug.d * 0.35; t.rotateX(-zug.k * 0.5); t.rotateY(zug.d * 0.7); t.rotateZ(-zug.d * 0.25); } }); }

  // ---------- Bild für Bild ----------
  const qa = new T.Quaternion(), qb = new T.Quaternion(), pa = new T.Vector3();
  function stelle(spur, f) { const i = Math.min(spur.length - 1, f | 0), j = Math.min(spur.length - 1, i + 1), r = Math.min(1, f - i), a = spur[i], b = spur[j]; trolle.forEach((t, k) => { const o = k * 7; t.position.set(a[o] + (b[o] - a[o]) * r, a[o + 1] + (b[o + 1] - a[o + 1]) * r, a[o + 2] + (b[o + 2] - a[o + 2]) * r); qa.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]); qb.set(b[o + 3], b[o + 4], b[o + 5], b[o + 6]); t.quaternion.copy(qa).slerp(qb, r); }); }
  function augen(dt) {
    trolle.forEach((t, i) => {
      const u = t.userData; let soll = 0.12;
      if (phase === 'fliegt') soll = -0.12; else if (phase === 'liegt' && flug && flug.w) soll = { seite: 1, bauch: 0.75, ruecken: 0.3, lehnt: 0.55, stand: -0.05, kopf: -0.12 }[flug.w.lagen[i]];
      else { u.naechst = (u.naechst || 1.5 + i) - dt; if (u.naechst < 0.14) soll = 1; if (u.naechst < 0) u.naechst = 1.5 + Math.random() * 3.5; }
      u.zu = (u.zu === undefined ? 0.12 : u.zu) + (soll - (u.zu || 0)) * Math.min(1, dt * (phase === 'liegt' ? 6 : 22)); u.lid(u.zu); const s = i ? -1 : 1; u.blick(phase === 'hand' ? s * 0.12 + Math.sin(uhr * 0.7 + i * 2) * 0.22 : 0, phase === 'hand' ? 0.05 : 0);
    });
  }
  let alt = 0, langsam = 0, dpr = Math.min(2, window.devicePixelRatio || 1), aus = 0;
  function takt(jetzt) {
    requestAnimationFrame(takt); let dt = (jetzt - alt) / 1000; if ((schirm !== 'spiel' || phase === 'hand') && dt < 0.03) return; alt = jetzt;
    if (dt > 0.036 && dt < 0.3 && phase === 'fliegt') { if (++langsam > 45 && dpr > 1) { langsam = 0; dpr = Math.max(1, dpr - 0.25); groesse(); } } dt = Math.min(dt, 0.05); schritt(dt);
  }
  function schritt(dt) {
    uhr += dt; const reif = plan.filter(p => p.t <= uhr); plan = plan.filter(p => p.t > uhr); reif.forEach(p => p.f());
    if (phase === 'zurueck') { rueck.t += dt / 0.55; const f = Math.min(1, rueck.t), e = f * f * (3 - 2 * f); setzeHand(0); trolle.forEach((t, i) => { const v = rueck.von[i]; pa.copy(t.position); qa.copy(t.quaternion); t.position.lerpVectors(v.p, pa, e); t.position.y += Math.sin(f * 3.14) * 0.7; t.quaternion.copy(v.q).slerp(qa, e); }); if (f >= 1) { phase = 'hand'; if (flug && flug.wartet) { flug.wartet = false; phase = 'holt'; uhrHolt = uhr; } if (z) knoepfe(); } }
    else if (phase === 'hand') setzeHand(0);
    else if (phase === 'holt') {                                         // je Bild ein Rechenversuch, solange holen die Trolle aus
      const f = Math.min(1, (uhr - uhrHolt) / 0.28); setzeHand(0); aus = f * f * (3 - 2 * f); trolle.forEach((t, i) => { const h = W.HAND[i]; t.position.set(h.p[0], h.p[1] - Math.sin(aus * 3.14) * 0.3, h.p[2] + Math.sin(aus * 3.14) * 0.3); });
      if (!flug.w) flug.w = W.versuch(flug.kraft, flug.seite, Math.random); if (flug.w && f >= 1) { phase = 'fliegt'; flug.t = 0; flug.k = 0; K.spiele('huii'); }
    } else if (phase === 'fliegt') {
      const w = flug.w; flug.t += dt * (schnell ? 3 : 1.12); stelle(w.spur, flug.t * 60);
      while (flug.k < w.klopfer.length && w.klopfer[flug.k][0] <= flug.t) { const k = w.klopfer[flug.k++]; K.spiele(k[2] ? 'klack' : 'plumps', k[1]); if (k[1] > 0.55) { K.spiele('uff'); const o = trolle[0].position.y < trolle[1].position.y ? 0 : 1; B.puff(trolle[o].position.x, trolle[o].position.z, k[1]); } }
      if (flug.t > 1.0) { const l = w.spur[w.spur.length - 1]; B.nah(l, l.slice(7), w.lagen.some(x => x === 'stand' || x === 'kopf')); }
      if (flug.t >= w.dauer - 0.2) { stelle(w.spur, w.spur.length); if (schirm === 'spiel') gelandet(); else inHand(true); }
    }
    if (zug && zug.selbst && phase === 'hand') { zug.t += dt / 0.75; const f = Math.min(1, zug.t), e = f * f * (3 - 2 * f); zug.k = zug.ks * e; zug.d = zug.ds * e; if (zug.t > 1.25) werfen(zug.ks, zug.ds); }
    zahlenLaufen(dt); augen(dt); B.male(dt); pfeil();
    if (phase === 'liegt' && schirm === 'spiel') { const b = window.innerWidth, h = window.innerHeight, e = [...document.querySelectorAll('.schild')], p = trolle.map((t, i) => B.aufBild([t.position.x, t.position.y, t.position.z], flug && flug.w && ['stand', 'kopf'].includes(flug.w.lagen[i]) ? 1.4 : 0.95)), o = e.map(x => [x.offsetWidth, x.offsetHeight]), y = p.map(q => Math.min(h - 190, Math.max(146, q[1] * h - 44))), x = p.map((q, i) => Math.min(b - o[i][0] - 8, Math.max(8, q[0] * b - o[i][0] / 2))); if (Math.abs(y[0] - y[1]) < 50 && x[0] < x[1] + o[1][0] + 8 && x[1] < x[0] + o[0][0] + 8) { const oben = p[0][1] < p[1][1] ? 0 : 1; y[1 - oben] = y[oben] + 54; if (y[1 - oben] > h - 190) { y[1 - oben] = h - 190; y[oben] = h - 244; } } e.forEach((k, i) => { k.style.transform = `translate(${x[i]}px, ${y[i]}px)`; }); }
  }
  // Pfeil: Länge und Farbe zeigen die Kraft, die Biegung den Drall
  function pfeil() {
    const e = $('pfeil'), da = !!zug && zug.k >= 0.08 && schirm === 'spiel'; e.classList.toggle('da', da); if (!da) return;
    const m = B.aufBild([0, 0.9, 1.4], 0), b = window.innerWidth, h = window.innerHeight, x = m[0] * b, y = m[1] * h, l = Math.min(h * 0.4, 420) * (0.3 + 0.7 * zug.k), q = zug.d * l * 0.75, ex = x + q, ey = y - l * (1 - 0.22 * Math.abs(zug.d)), cx = x - q * 0.35, cy = y - l * 0.62, w = 12 + zug.k * 12, weg = `M${x} ${y}Q${cx} ${cy} ${ex} ${ey}`, n = Math.atan2(ey - cy, ex - cx), s = w * 1.7, f = `hsl(${Math.round(88 - zug.k * 80)}, 78%, 52%)`;
    $('pfeil-weg').setAttribute('d', weg); $('pfeil-rand').setAttribute('d', weg); $('pfeil-weg').style.cssText = `stroke:${f};stroke-width:${w}`; $('pfeil-rand').style.strokeWidth = w + 8;
    const p = $('pfeil-spitze'), pk = (a, r) => (ex + Math.cos(n + a) * r) + ' ' + (ey + Math.sin(n + a) * r); p.setAttribute('d', `M${pk(0, s * 1.3)}L${pk(2.1, s)}L${pk(-2.1, s)}Z`); p.style.cssText = `fill:${f};stroke:rgba(20,14,6,.55);stroke-width:4`;
    if (!zug.selbst) { const d = Math.round(Math.abs(zug.d) * 100); ansage('Kraft ' + Math.round(zug.k * 100) + (d > 7 ? ' · Drall ' + (zug.d < 0 ? 'links ' : 'rechts ') + d : ' · gerade')); }
  }
  function groesse() { B.groesse(window.innerWidth, window.innerHeight, dpr); if (phase !== 'liegt') B.ganz(schirm !== 'spiel'); B.sprung(); }

  // ---------- Bedienung ----------
  const klick = (id, f) => { $(id).onclick = () => { K.wecken(); f(); }; };
  klick('werfen', () => { if (mensch() && !z.gesperrt) werfen(0.5, 0); }); klick('sichern', () => { if (mensch() && !z.gesperrt) sichern(); });
  klick('allein', () => { K.spiele('tipp'); zeige('allein-wahl'); }); klick('mehrere', () => { K.spiele('tipp'); zeige('aufstellung'); }); klick('punkte-knopf', () => { tabelle(); zeige('regeln'); });
  klick('ton', () => { ton = !ton; merke('ton', ton); tonZeigen(); }); klick('dazu', () => dazu('mensch')); klick('dazu-pc', () => dazu('mittel')); klick('los', () => starten(runde)); klick('nochmal', () => starten(z.spieler));
  klick('weiterspielen', () => { const p = lies('partie', null); if (p && p.spieler) beginne(p); else zeige('start'); });
  document.querySelectorAll('.stufe').forEach(b => { b.onclick = () => { K.wecken(); starten([{ name: 'Du', art: 'mensch' }, { name: 'Computer', art: b.dataset.stufe }]); }; });
  klick('zurueck', () => { if (schirm === 'start') { location.href = '../../zuzweit/index.html?v=202612282139'; return; } lauf++; plan = []; zug = null; if (phase === 'liegt' || phase === 'fliegt') inHand(true); else if (phase === 'holt') phase = 'hand'; flug = null; zeige('start'); });
  function tonZeigen() { K.schalten(ton); $('ton').textContent = ton ? 'Ton an' : 'Ton aus'; }
  // Schleuder: Finger auflegen, zurück (nach unten) ziehen, loslassen. Die Ränder gehören den Gesten des iPads.
  const buehne = $('buehne'); let finger = null; const darf = () => schirm === 'spiel' && mensch() && !z.gesperrt && (phase === 'hand' || phase === 'liegt' || phase === 'zurueck') && !(flug && flug.wartet);
  buehne.addEventListener('pointerdown', e => {
    K.wecken(); if (phase === 'fliegt') { schnell = true; return; } if (finger || !darf() || e.clientX < 24 || e.clientX > window.innerWidth - 24 || e.clientY > window.innerHeight - 30) return;
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; zug = { k: 0, d: 0 }; try { buehne.setPointerCapture(e.pointerId); } catch (x) { } if (phase === 'liegt') { schilder(null); inHand(true); } ansage('Zieh zurück und lass los');
  });
  buehne.addEventListener('pointermove', e => {
    if (!finger || e.pointerId !== finger.id || !zug) return; const weit = Math.min(230, window.innerHeight * 0.26, Math.max(110, window.innerHeight - finger.y - 34)), dy = e.clientY - finger.y, dx = e.clientX - finger.x;
    zug.k = Math.max(0, Math.min(1, (dy - 12) / (weit - 12))); const s = Math.max(0, Math.abs(dx) - 14) / Math.min(190, window.innerWidth * 0.3); zug.d = zug.k ? -Math.sign(dx) * Math.min(1, s) : 0; if (zug.k < 0.08) ansage('Zieh zurück und lass los');
  });
  function loslassen(e, werf) { if (!finger || e.pointerId !== finger.id) return; finger = null; const a = zug; zug = null; if (!a || a.selbst) return; if (werf && a.k >= 0.08 && darfWerfen()) werfen(a.k, a.d); else if (schirm === 'spiel') ansage('Nicht geworfen'); }
  const darfWerfen = () => schirm === 'spiel' && mensch() && !z.gesperrt;
  buehne.addEventListener('pointerup', e => loslassen(e, true)); buehne.addEventListener('pointercancel', e => loslassen(e, false)); document.addEventListener('gesturestart', e => e.preventDefault());
  let warteG = 0; window.addEventListener('resize', () => { clearTimeout(warteG); warteG = setTimeout(groesse, 60); });
  document.addEventListener('visibilitychange', () => { alt = performance.now(); if (!document.hidden) K.wecken(); });

  // Bildtafel der Lagen: einmal mit den echten Figuren aufgenommen
  let fotos = null; const MUSTER = { seite: [0.82, 0.09, 0.57], bauch: [0.25, 0.08, -0.965], ruecken: [0, 0.12, 0.993], lehnt: [0, 0.46, 0.888], stand: [0, 1, 0], kopf: [0, -1, 0] };
  function fotografieren() {
    const n = [252, 186], m = B.maler, r = new T.WebGLRenderTarget(n[0], n[1], { samples: 4 }), k = new T.PerspectiveCamera(25, n[0] / n[1], 0.1, 30), alteP = trolle.map(t => [t.position.clone(), t.quaternion.clone(), t.visible]); r.texture.colorSpace = T.SRGBColorSpace; fotos = {};
    trolle[1].visible = false; const t = trolle[0], pix = new Uint8Array(n[0] * n[1] * 4);
    for (const l in MUSTER) {
      const u = new T.Vector3(...MUSTER[l]).normalize(); t.quaternion.setFromUnitVectors(u, new T.Vector3(0, 1, 0)); if (l === 'kopf') t.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI);
      const kopf = new T.Vector3(0, 1, 0).applyQuaternion(t.quaternion), vorn = new T.Vector3(0, 0, 1).applyQuaternion(t.quaternion), dreh = l === 'stand' || l === 'kopf' ? Math.atan2(vorn.x, vorn.z) - 0.35 : Math.atan2(kopf.x, kopf.z) - (l === 'seite' ? 1.45 : 0.9); t.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -dreh));
      let tief = 9; for (const q of W.KUGELN) { pa.set(q[0], q[1], q[2]).applyQuaternion(t.quaternion); tief = Math.min(tief, pa.y - q[3]); } t.position.set(0, -tief, 0); k.position.set(0, 2.9, 4.6); k.fov = l === 'stand' || l === 'kopf' ? 31 : 23; k.updateProjectionMatrix(); k.lookAt(0, l === 'stand' || l === 'kopf' ? 0.98 : 0.42, 0);
      m.setRenderTarget(r); m.render(B.welt, k); m.readRenderTargetPixels(r, 0, 0, n[0], n[1], pix); const c = document.createElement('canvas'); c.width = n[0]; c.height = n[1]; const g = c.getContext('2d'), d = g.createImageData(n[0], n[1]); for (let y = 0; y < n[1]; y++) d.data.set(pix.subarray((n[1] - 1 - y) * n[0] * 4, (n[1] - y) * n[0] * 4), y * n[0] * 4);
      // Zwischenbilder kommen ohne Belichtungskurve an, deshalb hier anheben
      for (let i = 0; i < d.data.length; i += 4) { for (let j = 0; j < 3; j++) d.data[i + j] = 255 * Math.pow(d.data[i + j] / 255, 1 / 2.2) * 0.98; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); fotos[l] = c.toDataURL('image/jpeg', 0.85);
    }
    m.setRenderTarget(null); trolle.forEach((x, i) => { x.position.copy(alteP[i][0]); x.quaternion.copy(alteP[i][1]); x.visible = alteP[i][2]; }); r.dispose();
  }
  function tabelle() { if (!fotos) fotografieren(); const e = $('tabelle'); e.textContent = ''; Object.keys(L.LAGEN).reverse().forEach(k => { const l = L.LAGEN[k], d = document.createElement('div'); d.className = 'lage'; d.innerHTML = '<img alt=""><b></b><span></span><em></em>'; d.children[0].src = fotos[k]; d.children[1].textContent = l.name; d.children[2].textContent = l.satz; d.children[3].textContent = l.punkte; e.appendChild(d); }); }

  async function los() {
    try {
      B = TS.Szene.bauen(buehne); const s = [0, -0.10, 0]; trolle = await Promise.all(['a', 'b'].map(a => TS.Figur.laden(a, s))); trolle.forEach(t => B.welt.add(t)); groesse(); inHand(); B.sprung(); tonZeigen(); zeige('start'); schritt(0.016); $('laden').remove(); requestAnimationFrame(t => { alt = t; takt(t); }); TS.bereit = true;
    } catch (e) { $('laden').textContent = 'Das hat nicht geklappt. Bitte neu öffnen.'; console.error(e && e.stack || e); }
  }
  // nur für das Prüfprogramm
  TS.pruef = { stand: () => ({ phase, schirm, z, flug: flug && flug.w && { lagen: flug.w.lagen, kuscheln: flug.w.kuscheln, dauer: flug.w.dauer }, uhr }), vor(s) { for (let t = 0; t < s; t += 1 / 60) schritt(1 / 60); }, beginne, bild: () => B, trolle: () => trolle, wurf(w) { schilder(null); flug = { w, t: 0, k: 0 }; phase = 'fliegt'; } };
  los();
})();
