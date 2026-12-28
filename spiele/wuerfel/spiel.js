// Oberfläche: Standard sind 1 bis 6 normale Würfel. Seltenere Arten liegen hinter "Weitere Würfel".
// Einzelne Würfel lassen sich durch Antippen festhalten.
(function () {
  'use strict';
  const W = window.Wuerfel, K = window.Koerper, ARTEN = W.ARTEN;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../zuzweit/index.html?v=202612282109';
  const KEY = 'kinderspiele.wuerfel.anzahl', KEY_ZULETZT = 'kinderspiele.wuerfel.zuletzt';
  // Auswahl: "hundert" sind zwei zehnseitige Würfel, die zusammen 1 bis 100 ergeben
  const WAHL = [
    { name: 'w12', text: '12 Seiten', kurz: '12er', arten: ['w12'] }, { name: 'w20', text: '20 Seiten', kurz: '20er', arten: ['w20'] },
    { name: 'w10', text: '10 Seiten', kurz: '10er', arten: ['w10'] }, { name: 'w8', text: '8 Seiten', kurz: '8er', arten: ['w8'] },
    { name: 'w4', text: '4 Seiten', kurz: '4er', arten: ['w4'] }, { name: 'w6', text: '6 Seiten', kurz: '6er', arten: ['w6'] },
    { name: 'hundert', text: '1 bis 100', kurz: '1 bis 100', arten: ['zehner', 'einer'], hoechstens: 1 }];
  let n = 5, arten = [], werte = [], fest = [], plaetze = [], lagen = [], gewuerfelt = false, normal = true;
  let lauf = null, raeumlich = false, satz = {}, zuletzt = [], bilder = null;

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignorieren */ } }
  const s0 = parseInt(lesen(KEY), 10); if (s0 >= 1 && s0 <= 6) n = s0;
  const anzahlIn = function (s) { return WAHL.reduce(function (a, w) { return a + (s[w.name] || 0) * w.arten.length; }, 0); };
  function sauber(s) {
    const aus = {};
    if (s && typeof s === 'object') WAHL.forEach(function (w) { const z = Math.floor(Number(s[w.name])); if (z >= 1 && z <= (w.hoechstens || W.MAX)) aus[w.name] = z; });
    const a = anzahlIn(aus); return a >= 1 && a <= W.MAX ? aus : null;
  }
  try { const z = JSON.parse(lesen(KEY_ZULETZT) || '[]'); if (Array.isArray(z)) zuletzt = z.map(sauber).filter(Boolean).slice(0, 4); } catch (e) { /* ignorieren */ }

  const partner = function (i) { return arten[i] === 'zehner' ? i + 1 : arten[i] === 'einer' ? i - 1 : -1; };

  function beschriften(i) {
    const el = $('tisch').children[i], t = ARTEN[arten[i]].text(werte[i]);
    el.dataset.wert = werte[i];
    el.firstChild.textContent = t;
    el.setAttribute('aria-label', 'Würfel ' + ARTEN[arten[i]].name + ' mit ' + t + (fest[i] ? ', festgehalten' : ''));
  }

  function texte() {
    const t = W.teile(arten, werte), h = fest.filter(Boolean).length, m = arten.length;
    const hundert = arten.length === 2 && arten[0] === 'zehner';
    $('summe').textContent = gewuerfelt ? t.reduce(function (a, b) { return a + b; }, 0) : '';
    $('zeile').textContent = gewuerfelt ? (hundert ? ARTEN.zehner.text(werte[0]) + ' und ' + ARTEN.einer.text(werte[1]) : t.length > 1 ? t.join(' + ') : '')
      : (m > 1 && !hundert ? 'Würfel antippen, um ihn festzuhalten' : 'Tippen zum Würfeln');
    $('frei').hidden = h === 0;
    $('wuerfeln').disabled = h === m;
    $('wuerfeln').textContent = h === m ? 'Alle festgehalten' : 'Würfeln';
  }

  // Plätze: so viele Reihen (1 oder 2), dass die Würfel möglichst groß sind
  function anordnen() {
    const r = $('tisch').getBoundingClientRect(), m = arten.length; if (!m || r.width < 10) return;
    const BREIT = 1.62, HOCH = normal ? 1.62 : 2.0; let best = null;
    for (let z = 1; z <= Math.min(2, m); z++) {
      const sp = Math.ceil(m / z), g = Math.min(r.width / (sp * BREIT), r.height / (z * HOCH), 210); if (!best || g > best.g * 1.04) best = { g: g, z: z, sp: sp };
    }
    const g = best.g; if (raeumlich) window.Bild.groesse(window.innerWidth, window.innerHeight, g);
    plaetze = [];
    for (let i = 0; i < m; i++) {
      const z = Math.floor(i / best.sp), inz = Math.min(best.sp, m - z * best.sp), s = i - z * best.sp;
      const x = r.left + r.width / 2 + (s - (inz - 1) / 2) * g * BREIT, y = r.top + r.height / 2 + (z - (best.z - 1) / 2) * g * HOCH - (normal ? 0 : g * 0.17);
      const p = raeumlich ? window.Bild.ort(x, y, K.koerper(ARTEN[arten[i]].form).h) : [0, 0, 0];
      // hintere Reihe rollt von oben herein, vordere von unten: so rollt niemand durch festgehaltene Würfel
      plaetze.push({ x: x, y: y, p: p, r: best.z === 2 && z === 0 ? 1 : -1 });
      const el = $('tisch').children[i], b = g * 1.5;
      el.style.width = el.style.height = b + 'px'; el.style.left = x - r.left - b / 2 + 'px'; el.style.top = y - r.top - b / 2 + 'px'; el.style.fontSize = Math.max(16, Math.min(30, g * 0.24)) + 'px';
    }
    if (lauf === null) liegen();
  }
  function lege(i, b) { const p = plaetze[i].p; if (raeumlich) window.Bild.lege(i, [p[0] + b.p[0], b.p[1], p[2] + b.p[2]], b.q); }
  function liegen() {
    if (!raeumlich) return;
    lagen.forEach(function (q, i) { lege(i, { p: [0, K.koerper(ARTEN[arten[i]].form).h, 0], q: q }); window.Bild.gilt(i, gewuerfelt ? werte[i] : 0); });
    window.Bild.malen();
  }

  function aufbauen(neu) {
    arten = neu; werte = []; fest = []; lagen = []; gewuerfelt = false;
    const tisch = $('tisch'); tisch.textContent = ''; tisch.classList.toggle('normal', normal && raeumlich); tisch.classList.add('neu');
    arten.forEach(function (a, i) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'wuerfel';
      el.appendChild(document.createElement('span'));
      el.addEventListener('click', function () { antippen(i); });
      tisch.appendChild(el);
      werte.push(W.wurf(ARTEN[a].seiten)); fest.push(false);
      lagen.push(K.ruhe(ARTEN[a].form, werte[i], ((i * 37) % 5 - 2) * 0.05));
      beschriften(i);
    });
    if (raeumlich) window.Bild.setzen(arten);
    Array.prototype.forEach.call($('anzahl').children, function (b, i) { b.setAttribute('aria-pressed', String(normal && i + 1 === n)); });
    $('weitere').setAttribute('aria-pressed', String(!normal));
    $('ansage').textContent = '';
    texte(); anordnen(); vorrat();
  }
  function anzahlSetzen(k) {
    if (lauf !== null) return;
    n = k; normal = true; merken(KEY, String(n));
    const a = []; for (let i = 0; i < n; i++) a.push('w6');
    aufbauen(a);
  }
  function satzSetzen(s) {
    satz = Object.assign({}, s); normal = false;
    const a = []; WAHL.forEach(function (w) { for (let i = 0; i < (s[w.name] || 0); i++) a.push.apply(a, w.arten); });
    const kennung = JSON.stringify(sauber(s));
    zuletzt = [sauber(s)].concat(zuletzt.filter(function (z) { return JSON.stringify(z) !== kennung; })).slice(0, 4);
    merken(KEY_ZULETZT, JSON.stringify(zuletzt));
    aufbauen(a);
  }

  // Bei einem einzigen Würfel (oder nur "1 bis 100") gibt es nichts festzuhalten: Antippen würfelt.
  function antippen(i) {
    const p = partner(i);
    if (arten.length === 1 || (arten.length === 2 && p >= 0)) { wuerfeln(); return; }
    if (lauf !== null || !gewuerfelt) return;
    [i, p].forEach(function (j) { if (j < 0) return; fest[j] = !fest[j]; $('tisch').children[j].classList.toggle('fest', fest[j]); beschriften(j); });
    texte();
  }
  function freigeben() {
    if (lauf !== null) return;
    fest = fest.map(function () { return false; });
    werte.forEach(function (w, i) { $('tisch').children[i].classList.remove('fest'); beschriften(i); });
    texte();
  }

  function fertig() {
    lauf = null; gewuerfelt = true;
    werte.forEach(function (w, i) { beschriften(i); });
    $('tisch').classList.remove('rollt', 'neu');
    texte(); liegen(); vorrat();
    $('ansage').textContent = 'Gewürfelt: ' + W.teile(arten, werte).join(', ') + '. Summe ' + $('summe').textContent;
  }

  // Wurfbahnen aussuchen, bei denen sich die Würfel unterwegs nicht durchdringen
  function bahnen(lose) {
    const aus = [];
    lose.forEach(function (i) {
      const f = ARTEN[arten[i]].form; let best = null, bw = 1e9;
      for (let v = 0; v < 6 && bw > 0; v++) {
        const b = K.nimm(f, plaetze[i].r); if (!b) break;
        let w = 0; const start = Math.floor(Math.random() * 7), bahn = { i: i, b: b, start: start };
        aus.forEach(function (o) { for (let t = 0; t < 100; t += 3) { const x = stelle(bahn, t), y = stelle(o, t), d = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); if (d < 1.25) w += 1.25 - d; } });
        plaetze.forEach(function (p, j) { if (j === i || !fest[j]) return; for (let t = 0; t < 100; t += 3) { const x = stelle(bahn, t), d = Math.hypot(x[0] - p.p[0], x[1] - 0.5, x[2] - p.p[2]); if (d < 1.25) w += 1.25 - d; } });
        if (w < bw) { bw = w; best = bahn; }
      }
      if (best) aus.push(best);
    });
    return aus;
  }
  function stelle(o, t) { const b = o.b[Math.max(0, Math.min(o.b.length - 1, t - o.start))].p, p = plaetze[o.i].p; return [p[0] + b[0], b[1], p[2] + b[2]]; }

  function wuerfeln() {
    if (lauf !== null) return;           // noch am Rollen: weiteres Tippen zählt nicht
    const lose = fest.map(function (f, i) { return f ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (!lose.length) return;
    lose.forEach(function (i) { werte[i] = W.wurf(ARTEN[arten[i]].seiten); });   // Ergebnis steht sofort fest, die Bewegung ist nur Schau
    if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* ignorieren */ } }
    const ruhig = !raeumlich || window.matchMedia('(prefers-reduced-motion: reduce)').matches, wege = ruhig ? [] : bahnen(lose);
    if (wege.length < lose.length) { lose.forEach(function (i) { lagen[i] = K.ruhe(ARTEN[arten[i]].form, werte[i], Math.random() * 0.2 - 0.1); }); fertig(); return; }
    $('summe').textContent = ''; $('zeile').textContent = ''; $('tisch').classList.add('rollt');
    let ende = 0;
    wege.forEach(function (o) {
      const f = ARTEN[arten[o.i]].form; o.g = K.drehung(f, o.b[o.b.length - 1].q, werte[o.i]);
      lagen[o.i] = K.qmal(o.b[o.b.length - 1].q, o.g); ende = Math.max(ende, o.start + o.b.length); window.Bild.gilt(o.i, 0);
    });
    let t0 = null;
    lauf = 1;
    const bild = function (jetzt) {
      if (t0 === null) t0 = jetzt;
      const t = (jetzt - t0) * 0.06;     // 60 Bilder je Sekunde, unabhängig vom Bildschirm
      if (t >= ende) { fertig(); return; }
      wege.forEach(function (o) { const s = Math.max(0, Math.min(o.b.length - 1, t - o.start)), a = o.b[Math.floor(s)], b = o.b[Math.ceil(s)], f = s % 1; lege(o.i, { p: a.p.map(function (x, k) { return x + (b.p[k] - x) * f; }), q: K.qmal(mische(a.q, b.q, f), o.g) }); });
      window.Bild.malen(); lauf = requestAnimationFrame(bild);
    };
    lauf = requestAnimationFrame(bild);
  }
  function mische(a, b, t) { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map(function (x, i) { return x * (1 - t) + b[i] * s * t; }), l = Math.hypot(q[0], q[1], q[2], q[3]); return q.map(function (x) { return x / l; }); }

  // Nächste Würfe in Ruhe vorbereiten, je Zeitscheibe eine Bahn
  let fuellt = null;
  function vorrat() {
    clearTimeout(fuellt); if (!raeumlich) return;
    fuellt = setTimeout(function () {
      if (lauf !== null) return;
      const da = {}; for (let i = 0; i < arten.length; i++) { const f = ARTEN[arten[i]].form, k = f + '|' + plaetze[i].r; if (da[k]) continue; da[k] = 1; if (K.auffuellen(f, plaetze[i].r)) { vorrat(); return; } }
    }, 15);
  }

  // --- Auswahl der selteneren Würfel ---
  let wahl = {}, geaendert = false;
  function auswahlAuf() {
    if (lauf !== null) return;
    wahl = normal ? {} : Object.assign({}, satz); geaendert = false;
    if (!bilder && raeumlich) { try { bilder = window.Bild.bilder(WAHL); } catch (e) { bilder = {}; } WAHL.forEach(function (w, i) { if (bilder[w.name]) $('arten').children[i].querySelector('img').src = bilder[w.name]; }); }
    $('auswahl').hidden = false; $('spiel').hidden = true; auswahlZeigen(); $('auswahl').scrollTop = 0;
  }
  function auswahlZu(werfen) {
    const s = sauber(wahl);
    $('auswahl').hidden = true; $('spiel').hidden = false;
    if (s && (werfen || geaendert)) satzSetzen(s); else if (!s && !normal) anzahlSetzen(n); else anordnen();
    if (werfen) wuerfeln();
  }
  function auswahlZeigen() {
    const voll = anzahlIn(wahl);
    WAHL.forEach(function (w, i) {
      const el = $('arten').children[i], z = wahl[w.name] || 0;
      el.classList.toggle('an', z > 0); el.querySelector('b').textContent = z ? z + ' ×' : '';
      el.querySelector('.plus').disabled = voll + w.arten.length > W.MAX || z >= (w.hoechstens || W.MAX); el.querySelector('.minus').hidden = !z;
    });
    $('hinweis').textContent = voll === 0 ? 'Tippe an, was du brauchst.' : voll >= W.MAX ? 'Mehr als ' + W.MAX + ' Würfel passen nicht auf den Tisch.' : voll === 1 ? '1 Würfel' : voll + ' Würfel';
    $('los').disabled = $('leeren').disabled = voll === 0;
    const z = $('zuletzt'); z.textContent = ''; z.hidden = !zuletzt.length;
    if (zuletzt.length) z.appendChild(document.createTextNode('Zuletzt:'));
    zuletzt.forEach(function (s) {
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = WAHL.filter(function (w) { return s[w.name]; }).map(function (w) { return (s[w.name] > 1 ? s[w.name] + ' × ' : '') + w.kurz; }).join(' + ');
      b.addEventListener('click', function () { wahl = Object.assign({}, s); geaendert = true; auswahlZu(false); });
      z.appendChild(b);
    });
  }
  WAHL.forEach(function (w) {
    const el = document.createElement('div'); el.className = 'art';
    const p = document.createElement('button'), m = document.createElement('button'), img = document.createElement('img'), t = document.createElement('span'), b = document.createElement('b');
    p.type = m.type = 'button'; p.className = 'plus'; m.className = 'minus'; img.alt = ''; img.draggable = false; t.textContent = w.text; m.textContent = '−'; m.setAttribute('aria-label', w.text + ' weniger');
    p.appendChild(img); p.appendChild(t); el.appendChild(p); el.appendChild(b); el.appendChild(m);
    p.addEventListener('click', function () { wahl[w.name] = (wahl[w.name] || 0) + 1; geaendert = true; auswahlZeigen(); });
    m.addEventListener('click', function () { wahl[w.name]--; if (!wahl[w.name]) delete wahl[w.name]; geaendert = true; auswahlZeigen(); });
    $('arten').appendChild(el);
  });
  $('weitere').addEventListener('click', auswahlAuf);
  $('auswahl-zurueck').addEventListener('click', function () { auswahlZu(false); });
  $('los').addEventListener('click', function () { auswahlZu(true); });
  $('leeren').addEventListener('click', function () { wahl = {}; geaendert = true; auswahlZeigen(); });

  for (let i = 1; i <= 6; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = i;
    b.setAttribute('aria-label', i + ' Würfel');
    b.addEventListener('click', function () { anzahlSetzen(i); });
    $('anzahl').appendChild(b);
  }
  $('wuerfeln').addEventListener('click', wuerfeln);
  $('frei').addEventListener('click', freigeben);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', anordnen);
  raeumlich = !!window.THREE && window.Bild.start($('bild'));
  document.body.classList.toggle('flach', !raeumlich);
  window.WuerfelTest = { stand: function () { return { arten: arten, werte: werte, fest: fest, rollt: lauf !== null, abgelesen: lagen.map(function (q, i) { return K.ablesen(ARTEN[arten[i]].form, q); }) }; }, raeumlich: raeumlich };
  anzahlSetzen(n);
})();
