// Ablauf der Himmelsbahn: Startbild, Fahrt, Pause, Ergebnis, Tasten und Bestwerte.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), K = window.Klang;
  const SPEICHER = 'himmelsbahn-2', ALT = 'himmelsbahn-1', STUFEN = ['leicht', 'mittel', 'schwer'];
  let merk = { wagen: 'phantom', strecke: 'grusel', best: {} };
  try { const m = JSON.parse(localStorage.getItem(SPEICHER)); if (m && m.best) merk = m;
    else { const a = JSON.parse(localStorage.getItem(ALT)); if (a && a.best) Object.keys(a.best).forEach(k => { merk.best['wolken-' + k.replace('wanne', 'phantom').replace('don' + 'ut', 'brecher')] = a.best[k]; }); } } catch (e) { /* ohne Speicher geht es auch */ }
  if (!window.Fahrt.WAGEN[merk.wagen]) merk.wagen = 'phantom';
  // Bestzeiten gelten je Strecke und Stufe, egal mit welchem Fahrzeug. Ältere Zeiten standen je Fahrzeug da: Die schnellste zählt.
  Object.keys(merk.best).forEach(k => { const m = k.match(/^(.+)-(phantom|brecher)$/); if (m && !(merk.best[m[1]] <= merk.best[k])) merk.best[m[1]] = merk.best[k]; });
  if (!window.Strecke.NAMEN.includes(merk.strecke)) merk.strecke = 'grusel';
  const sichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(merk)); } catch (e) { /* dann eben nicht */ } };
  const zahl = t => t.toFixed(1).replace('.', ',');
  // Ab einer Minute 2:05,3 statt 125,3
  const uhrzeit = t => t < 60 ? zahl(t) : Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + zahl(Math.floor(t * 10 + 0.01) / 10 % 60);
  const satz = t => uhrzeit(t) + (t < 60 ? ' s' : ' min');

  let welt = null, lage = 'start', stufe = null, gebaut = '', z = null, bahn = null, uhr = 0, zuletzt = 0, zz = null, zweit = false, dichte = Math.min(2, window.devicePixelRatio || 1);
  const messen = location.hash === '#messen';

  // ---------- Bildschirme ----------
  function zeige(neu) {
    lage = neu;
    $('start').hidden = neu !== 'start'; $('wahl').hidden = neu !== 'wahl'; $('spiel').hidden = neu !== 'spiel'; $('ergebnis').hidden = neu !== 'ergebnis';
  }
  function startbild() {
    loslassen(); K.fahrtEndet(); pause.spielt(false);
    zeige('start'); z = null; zweit = false; welt.ohneWagen();
    // drei Striche je Strecke: leicht, mittel, schwer schon geschafft
    document.querySelectorAll('[data-strecke]').forEach(b => { const da = STUFEN.map(s => merk.best[b.dataset.strecke + '-' + s]); b.querySelectorAll('u').forEach((u, i) => u.classList.toggle('da', da[i])); });
  }
  // Zweite Ebene: Fahrzeug und Stufe für die gewählte Strecke
  function wahlbild() {
    loslassen(); K.fahrtEndet(); pause.spielt(false);
    zeige('wahl'); z = null; zweit = false; welt.ohneWagen();
    const karte = $('strecke-' + merk.strecke); $('wahl-name').textContent = karte.querySelector('b').textContent; $('wahl-info').textContent = karte.dataset.info;
    wagenZeigen(); $('liste-knopf').hidden = zz.an();
    STUFEN.forEach(s => { const t = merk.best[merk.strecke + '-' + s]; $('stufe-' + s).querySelector('span').textContent = zz.an() ? 'Start für beide' : t ? 'Bestzeit ' + satz(t) : 'noch keine Bestzeit'; });
  }
  const wagenZeigen = () => document.querySelectorAll('[data-wagen]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wagen === merk.wagen)));
  function bahnFuer(s) {
    stufe = s;
    const n = merk.strecke + '-' + s;
    if (gebaut === n) return;
    $('sterne').querySelector('svg').style.fill = window.Deko.WELTEN[merk.strecke].kristall;
    gebaut = n; bahn = window.Strecke.bauen(s, merk.strecke); welt.bauen(bahn);
  }
  // Bauen dauert einen Moment: erst die Meldung zeigen, dann rechnen
  let baut = false;
  function mitMeldung(s, danach) {
    if (gebaut === merk.strecke + '-' + s) { stufe = s; return danach(); }
    baut = true; $('laden').hidden = false;
    setTimeout(() => { bahnFuer(s); baut = false; $('laden').hidden = true; zuletzt = 0; danach(); }, 60);
  }
  function losfahren(s) {
    if (baut) return;
    K.wecken();
    if (zz.an()) { if (lage === 'ergebnis') zz.nochmal(); else zz.starten(merk.strecke, s); return; }
    mitMeldung(s, () => losJetzt(s));
  }
  function losJetzt(s) {
    bahnFuer(s); welt.toreNeu();
    z = window.Fahrt.neu(bahn, merk.wagen);
    welt.waehle(merk.wagen); welt.kameraNeu(); loslassen();
    $('sternzahl').textContent = '0'; ladungZeigen(); $('zeit').textContent = '0,0'; anzeigeAlt = ''; tempoAlt = -1;
    $('abstand').hidden = $('weg-er').hidden = !zweit; zaehlAlt = '';
    zeige('spiel'); pauseWahl.vorzaehlen = zweit ? 3 : 0; pause.spielt(true); K.fahrtBeginnt(merk.wagen); if (!zweit) { K.spiel('weiter'); ruf('Los'); }
    zuletzt = 0;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function ergebnis() {
    pause.spielt(false); loslassen(); K.fahrtEndet();
    const n = merk.strecke + '-' + stufe, t = Math.round(z.zeit * 10) / 10, alt = merk.best[n], neu = !alt || t < alt;
    if (neu) { merk.best[n] = t; sichern(); }
    $('nochmal').hidden = false; $('e-liste-knopf').hidden = zweit;
    if (zweit) return ergebnisZuZweit(t);
    $('urteil').textContent = neu && alt ? 'Neue Bestzeit' : 'Im Ziel';
    $('werte').textContent = satz(t) + ' · ' + z.gesammelt + ' von ' + bahn.sterne.length + ' Kristallen';
    $('best').textContent = neu && alt ? 'Vorher ' + satz(alt) : 'Bestzeit ' + satz(merk.best[n]);
    zeige('ergebnis');
    rekorde.fertig(n, Math.round(t * 10), merk.wagen);
  }
  // Zu zweit wird das Ergebnis aufgefrischt, sobald auch das andere Fahrzeug im Ziel ist
  function ergebnisZuZweit(t) {
    const e = zz.ergebnis();
    $('urteil').textContent = e.titel;
    $('werte').textContent = satz(t) + ' · ' + z.gesammelt + ' von ' + bahn.sterne.length + ' Kristallen';
    $('best').textContent = e.zeit !== null ? 'Das andere Fahrzeug: ' + satz(e.zeit) + (e.text ? '. ' + e.text : '') : e.text;
    $('nochmal').hidden = !e.knopf;
    if (lage !== 'ergebnis') zeige('ergebnis');
  }
  let rufUhr = 0;
  function ruf(text, lang) { $('ruf').textContent = text; $('ruf').className = lang ? 'da lang' : 'da'; clearTimeout(rufUhr); rufUhr = setTimeout(() => { $('ruf').className = lang ? 'lang' : ''; }, lang ? 2600 : 900); }
  const zurueck = () => { if (zz.an()) zz.zurueck(); else wahlbild(); };

  // ---------- Tasten: mehrere Finger, jeder darf auf eine andere Taste rutschen ----------
  const finger = new Map(), tasten = new Set();
  const TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'bremse', KeyS: 'bremse', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyT: 'turbo' };
  const felder = Array.from(document.querySelectorAll('.taste'));
  const an = t => tasten.has(t) || Array.from(finger.values()).includes(t);
  const malen = () => felder.forEach(f => f.classList.toggle('an', an(f.dataset.t)));
  function loslassen() { finger.clear(); tasten.clear(); malen(); }
  // Auch knapp neben einer Taste zählt noch
  function feldBei(x, y) {
    let best = null, weit = 34;
    felder.forEach(f => {
      if (f.hidden) return;
      const r = f.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < weit) { weit = d; best = f.dataset.t; }
    });
    return best;
  }
  const imSpiel = e => lage === 'spiel' && !pause.steht() && !(e.target.closest && e.target.closest('button'));
  window.addEventListener('pointerdown', e => {
    K.wecken();
    if (!imSpiel(e)) return;
    finger.set(e.pointerId, feldBei(e.clientX, e.clientY)); malen();
  });
  window.addEventListener('pointermove', e => { if (finger.has(e.pointerId)) { finger.set(e.pointerId, feldBei(e.clientX, e.clientY)); malen(); } });
  ['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => { if (finger.delete(e.pointerId)) malen(); }));
  document.addEventListener('touchmove', e => { if (lage === 'spiel') e.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', e => { if (lage === 'spiel' && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'contextmenu', 'dblclick', 'selectstart'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  window.addEventListener('touchend', K.wecken);
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    K.wecken();
    if (lage === 'spiel') {
      if (TASTEN[e.code]) { e.preventDefault(); tasten.add(TASTEN[e.code]); malen(); }
      else if (e.key === 'Escape' && !e.repeat) zurueck();
    } else if (e.repeat) return;
    else if (lage === 'zz') zz.tasteAn(e);
    else if (lage === 'start') { if (e.key === 'Escape' && zz.an()) zz.zurueck(); }
    else if (lage === 'wahl') { if (e.key === 'Escape') startbild(); }
    else if (lage === 'ergebnis') {
      if (e.key === 'Escape') zurueck();
      else if (e.key === ' ' || (e.key === 'Enter' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); losfahren(stufe); }
    }
  });
  window.addEventListener('keyup', e => { if (TASTEN[e.code]) { tasten.delete(TASTEN[e.code]); malen(); } });
  window.addEventListener('blur', () => { loslassen(); if (lage === 'spiel') pause.anhalten(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (lage === 'spiel') pause.anhalten(); else K.halt(); } });

  const pauseWahl = {
    nach: $('ende'),
    anhalten: () => { loslassen(); K.halt(); $('pause-hinweis').textContent = ''; if (zweit) zz.anhalten(); },
    darfWeiter: () => !zweit || zz.darfWeiter(),
    weiter: () => { zuletzt = 0; K.wecken(); },
    zurueck: () => { K.wecken(); zurueck(); }
  };
  const pause = window.Pause.neu(pauseWahl);
  { const p = document.createElement('p'); p.id = 'pause-hinweis'; $('pause').appendChild(p); }
  $('ende').addEventListener('click', zurueck);
  $('ergebnis-zurueck').addEventListener('click', zurueck);
  if ($('menue-knopf')) $('menue-knopf').addEventListener('click', e => { if (zz && zz.an()) { e.preventDefault(); zz.zurueck(); } });
  // Zu zweit: was der Ablauf in zuzweit.js vom Spiel braucht
  zz = window.ZuZweit.neu({
    wagen: () => merk.wagen,
    gueltig: (n, s) => window.Strecke.NAMEN.includes(n) && STUFEN.includes(s),
    weg: () => { if (!welt) return; loslassen(); K.fahrtEndet(); pause.spielt(false); z = null; zweit = false; welt.ohneWagen(); wagenZeigen(); zeige('zz'); },
    startbild: () => startbild(), wahlbild: () => wahlbild(),
    status: t => document.querySelectorAll('.zz-status').forEach(p => { p.hidden = false; p.textContent = t; }),
    einzeln: () => document.querySelectorAll('.zz-status').forEach(p => { p.hidden = true; }),
    laden: (n, s, fertig) => { merk.strecke = n; sichern(); $('zz-gleich-text').textContent = $('strecke-' + n).querySelector('b').textContent + ', ' + { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }[s]; setTimeout(() => { bahnFuer(s); zuletzt = 0; fertig(); }, 80); },
    losfahren: x => { zweit = true; losJetzt(stufe); z.stelle(x); return bahn; },
    meldung: t => ruf(t, true),
    ergebnis: () => { if (lage === 'ergebnis' && z) ergebnis(); },
    pauseAn: () => pause.anhalten(), pauseWeiter: () => pause.weiter(), pauseText: t => { $('pause-hinweis').textContent = t; }
  });
  // Bestenliste mit Namen (js/rekorde.js), nur allein gefahren: je Strecke und Stufe eine Liste, Werte in Zehntelsekunden.
  // Alle Fahrzeuge fahren gleich (WERTE in fahrt.js), das Fahrzeug steht nur dabei.
  const STUFE = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' };
  const rekorde = window.Rekorde.neu({
    spiel: 'himmelsbahn', titel: 'Himmelsbahn', wenigerIstBesser: true, min: 50, max: 35999, text: w => satz(w / 10),
    gruppen: window.Strecke.NAMEN.map(n => ({ titel: $('strecke-' + n).querySelector('b').textContent, bereiche: STUFEN.reduce((b, s) => { b[n + '-' + s] = STUFE[s]; return b; }, {}) })),
    zusatz: Array.from(document.querySelectorAll('#wahl [data-wagen]')).reduce((b, k) => { b[k.dataset.wagen] = k.querySelector('b').textContent; return b; }, {}),
    alt: b => merk.best[b] > 0 ? [[Math.round(merk.best[b] * 10), '']] : [],
    starten: b => { const i = b.lastIndexOf('-'); merk.strecke = b.slice(0, i); sichern(); losfahren(b.slice(i + 1)); },
    da: () => lage === 'ergebnis' && !zweit
  });
  $('liste-knopf').addEventListener('click', () => { if (!baut && !zz.an()) rekorde.zeigen(merk.strecke + '-' + (stufe || 'leicht')); });
  $('e-liste-knopf').addEventListener('click', () => rekorde.zeigen(merk.strecke + '-' + stufe));
  $('wahl-zurueck').addEventListener('click', () => { K.wecken(); K.spiel('tipp'); startbild(); });
  $('nochmal').addEventListener('click', () => losfahren(stufe));
  document.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => { if (welt) losfahren(b.dataset.stufe); }));
  document.querySelectorAll('[data-strecke]').forEach(b => b.addEventListener('click', () => { if (!welt || baut) return; merk.strecke = b.dataset.strecke; sichern(); K.wecken(); K.spiel('tipp'); mitMeldung('leicht', wahlbild); }));
  document.querySelectorAll('[data-wagen]').forEach(b => b.addEventListener('click', () => { if (!welt) return; merk.wagen = b.dataset.wagen; sichern(); K.wecken(); K.spiel('tipp'); if (lage === 'zz') wagenZeigen(); else wahlbild(); }));

  // ---------- Ereignisse der Fahrt ----------
  const STURZ = { loop: 'Mehr Tempo!', luecke: 'Mehr Tempo!', rand: 'Abgestürzt', loch: 'Ins Leere!', ziel: 'Daneben!' };
  const SPLITTER = { grusel: ['#e0671a', '#ffc02e', '#8a3408'], wueste: ['#7a5230', '#a8794a', '#e0b070'], dschungel: ['#7a5230', '#a8794a', '#5a9440'], eis: ['#c9f0fc', '#8fd6ea', '#ffffff'], stahlwerk: ['#b8401c', '#ff8a2a', '#c3cbd6'] };
  // Was aus dem Boden oder vom Himmel kommt: Wort und Farben je Welt
  const SCHLAG = { tiefsee: ['Geysir!', '#2ad0e8'], vulkan: ['Heiß!', '#ff5a14'], stahlwerk: ['Heiß!', '#ff8a2a'], kristall: ['Autsch!', '#ff5fb8'], gewitter: ['Blitz!', '#a8d0ff'], weltraum: ['Plasma!', '#4d9dff'] };
  function ereignis(e) {
    if (e.n === 'stern') { $('sternzahl').textContent = z.gesammelt; ladungZeigen(); K.spiel('stern', z.gesammelt); welt.splitter(bahn.sterne[e.wert].P, 6, 9); return; }
    if (e.n === 'platz') { const h = bahn.hammer[e.wert]; welt.splitter(window.Strecke.ort(bahn, h.s, h.x, 1), 14, 16, SPLITTER[bahn.name] || ['#19e3ff', '#ff2fa8', '#ffffff']); }
    if (e.n === 'voll') { ladungZeigen(); K.spiel('punkt'); return ruf('Turbo bereit!'); }
    if (e.n === 'zuend') { ladungZeigen(); K.spiel('turbo'); welt.stoss(3, 0.12); welt.splitter(z.P, 18, 14, ['#ffb347', '#fff2cf', '#ff6a1a']); return ruf('Turbo!'); }
    K.spiel(e.n, e.wert);
    if (e.n === 'sturz') ruf(STURZ[e.wert]);
    else if (e.n === 'punkt') { welt.tor(e.wert); ruf('Kontrollpunkt'); }
    else if (e.n === 'hammer') { welt.stoss(6, 0.3); welt.splitter(z.P, 12, 13, ['#ffb347', '#fff2cf', '#ff6a1a']); }
    else if (e.n === 'absprung') ruf('Flieg!');
    else if (e.n === 'treffer') { ruf('Volltreffer!'); welt.splitter([0, 1, 2].map(k => z.P[k] + z.f.t[k] * 8), 26, 16); }
    else if (e.n === 'schuss') { ruf('Abschuss!'); welt.stoss(5, 0.2); welt.splitter(z.P, 20, 14); }
    else if (e.n === 'wippe') welt.stoss(3, 0.1);
    else if (e.n === 'abkuerzung') { bahn.punkte.forEach((q, i) => { if (q.s < z.s) welt.tor(i); }); ruf('Abkürzung! ' + Math.round(e.wert / 10) * 10 + ' m'); welt.splitter(z.P, 24, 15); }
    else if (e.n === 'zapp') { ruf('Laser!'); welt.stoss(2, 0.35); welt.splitter(z.P, 14, 12, ['#ff2a5e', '#ffffff']); }
    else if (e.n === 'schlag') { const q = SCHLAG[bahn.name] || ['Erwischt!', '#ffffff']; ruf(q[0]); welt.stoss(4, 0.35); welt.splitter(z.P, 16, 13, [q[1], '#ffffff']); }
    else if (e.n === 'prall') { welt.stoss(3, 0.12); welt.splitter(z.P, 8, 12, ['#ff2f6a', '#19e3ff', '#ffb02e']); }
    else if (e.n === 'schubs') { welt.stoss(2, Math.min(0.3, 0.08 + e.wert * 0.02)); welt.splitter(z.P, Math.min(16, 5 + Math.round(e.wert)), 11, ['#ffd27a', '#ffffff', '#ff8a2a']); }
    else if (e.n === 'planke') welt.splitter(z.P, 14, 12, ['#ffb347', '#fff2cf']);
    else if (e.n === 'geist') { ruf('Erwischt!'); welt.stoss(1, 0.2); welt.splitter(z.P, 10, 7, ['#9fe8dc', '#eafffb']); }
    else if (e.n === 'landung') welt.stoss(e.wert, e.wert > 12 ? 0.12 : 0);
    else if (e.n === 'weiter') welt.kameraNeu();
    else if (e.n === 'ziel') { if (zweit) zz.imZiel(Math.round(z.zeit * 10) / 10); welt.splitter([z.P[0], z.P[1] + 4, z.P[2]], 80, 24); setTimeout(() => { if (lage === 'spiel' && z && z.fertig) ergebnis(); }, 1300); }
  }

  // ---------- Takt ----------
  let anzeigeAlt = '', tempoAlt = -1, langsam = 0, bilder = 0, summe = 0, rechen = 0;
  const eingabe = { gas: false, bremse: false, lenk: 0, turbo: false };
  // Balken unter den Kristallen. Ist er voll, erscheint die Taste.
  function ladungZeigen() { const n = z ? z.ladung : 0, voll = n >= window.Fahrt.VOLL; $('ladung').firstElementChild.style.width = n / window.Fahrt.VOLL * 100 + '%'; $('ladung').classList.toggle('voll', voll); $('turbo').hidden = !voll; }
  function bewege(dt) {
    eingabe.gas = an('gas') && !z.fertig; eingabe.bremse = an('bremse') || z.fertig;
    eingabe.lenk = z.fertig ? 0 : (an('rechts') ? 1 : 0) - (an('links') ? 1 : 0);
    if (pruefer) pruefer(z, eingabe);
    eingabe.turbo = an('turbo') && !z.fertig;
    if (pruefer && pruefer.turbo) eingabe.turbo = pruefer.turbo(z);
    z.gas = eingabe.gas;
    const n = Math.max(1, Math.ceil(dt * 120 - 0.01));
    for (let i = 0; i < n; i++) {
      if (z.fertig && z.tempo <= 0.5) eingabe.bremse = false;
      z.schritt(dt / n, eingabe);
      if (z.ereignisse.length) z.ereignisse.splice(0).forEach(ereignis);
    }
  }
  let pruefer = null, zaehlAlt = '', abstandUm = 0;
  function zaehlen(t) {
    if (t > 0.8) return;
    const n = t >= 0 ? 'Los' : -t > zz.ZAEHLEN ? '' : String(Math.ceil(-t / (zz.ZAEHLEN / 3)));
    if (n === zaehlAlt) return;
    zaehlAlt = n;
    if (n) { ruf(n); K.spiel(n === 'Los' ? 'weiter' : 'tipp'); }
  }
  function abstand(q) {
    $('weg-er').hidden = $('abstand').hidden = !q;
    if (!q) return;
    $('weg-er').style.left = Math.min(100, q.s / bahn.ziel * 100).toFixed(1) + '%';
    if (Date.now() - abstandUm < 200) return;
    abstandUm = Date.now();
    const d = Math.round(q.s - z.s);
    $('abstand').textContent = Math.abs(d) < 4 ? 'gleichauf' : Math.abs(d) + (d > 0 ? ' m vor dir' : ' m hinter dir');
  }
  function takt(jetzt) {
    requestAnimationFrame(takt);
    const roh = zuletzt ? (jetzt - zuletzt) / 1000 : 1 / 60, dt = Math.min(0.05, roh);
    zuletzt = jetzt;
    if (pause.steht() && zweit && !$('pause-weiter').hidden) zz.anhalten();      // auch während 3, 2, 1 wieder angehalten
    if (pause.steht() || baut) return;
    const a = performance.now();
    if (lage === 'spiel') {
      if (zweit) {                                    // Fahrzeit nach der gemeinsamen Uhr, vor dem Start wird gezählt
        const t = zz.zeit();
        zaehlen(t);
        const weiter = z.fertig ? dt : zz.schritt();
        if (weiter > 0) bewege(weiter);
        const q = zz.nachher(z, dt);
        if (z.ereignisse.length) z.ereignisse.splice(0).forEach(ereignis);      // ein Schubs
        welt.zeige(z, dt); welt.zeigeFremd(q, z, dt); abstand(q);
      } else { bewege(dt); welt.zeige(z, dt); }
      welt.belebe(z.uhr, dt, z);
      const t = uhrzeit(z.zeit), kmh = Math.round(Math.abs(z.tempo) * 6.5 / 5) * 5; if (kmh !== tempoAlt) { tempoAlt = kmh; $('tempo').firstElementChild.textContent = kmh; } if (t !== anzeigeAlt) { anzeigeAlt = t; $('zeit').textContent = t; $('weg').firstElementChild.style.transform = 'scaleX(' + Math.min(1, z.s / bahn.ziel).toFixed(3) + ')'; }
      K.fahrt(z.tempo, z.modus !== 'bahn', Math.abs(z.quer), eingabe.gas);
    } else {
      uhr += dt;
      if (lage !== 'ergebnis') welt.rundflug(uhr);
      welt.belebe(z ? z.uhr + uhr : uhr, dt, z);
    }
    welt.male();
    rechen += performance.now() - a;
    // Läuft es zu langsam, wird das Bild etwas gröber gerechnet
    if (roh < 0.2) { bilder++; summe += roh; }
    if (bilder === 45) {
      const mittel = summe / bilder;
      langsam = mittel > 0.0205 ? langsam + 1 : 0;
      if (langsam >= 2 && dichte > 1) { dichte = Math.max(1, dichte - 0.35); langsam = 0; anpassen(); }
      if (messen) { $('messen').hidden = false; $('messen').textContent = Math.round(1 / mittel) + ' Bilder/s, Rechnen ' + (rechen / bilder).toFixed(1) + ' ms, Feinheit ' + dichte.toFixed(2) + ', Teile ' + welt.zahlen().calls + ', Dreiecke ' + welt.zahlen().triangles; }
      bilder = 0; summe = rechen = 0;
    }
  }
  function anpassen() { welt.groesse(window.innerWidth, window.innerHeight, dichte); }
  window.addEventListener('resize', () => { if (welt) anpassen(); });

  // ---------- Aufbau ----------
  const modelle = window.Teile.bereit.catch(() => { /* dann fahren die einfachen Modelle */ });
  setTimeout(() => modelle.then(() => {
    try { welt = window.Welt.neu($('bild')); } catch (e) {
      $('laden').textContent = 'Dieses Gerät kann das 3D-Bild leider nicht zeigen.';
      document.querySelectorAll('.schirm button').forEach(b => { b.disabled = true; });
      return;
    }
    bahnFuer('leicht');
    const fotos = welt.bilder();
    document.querySelectorAll('[data-wagen]').forEach(b => { b.querySelector('img').src = fotos[b.dataset.wagen]; });
    anpassen(); if (zz.vonAuswahl) zz.oeffnen(); else { startbild(); rekorde.bereit(); }
    $('laden').hidden = true;
    window.Himmelsbahn = { zz: zz, stand: () => z, lage: () => lage, pruefer: f => { pruefer = f; }, zahlen: () => welt.zahlen(), bahn: () => bahn, versetze: s => { z.s = s; z.x = z.h = z.vx = z.psi = 0; z.vs = 25; z.modus = 'bahn'; window.Strecke.rahmen(bahn, s, z.f); for (let i = 0; i < bahn.punkte.length; i++) if (bahn.punkte[i].s < s) z.punkt = i; welt.kameraNeu(); } };
    requestAnimationFrame(takt);
  }), 30);
})();
