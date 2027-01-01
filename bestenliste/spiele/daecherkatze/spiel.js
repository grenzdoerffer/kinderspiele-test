// Oberfläche der Dächerkatze: Bildschirme, Knöpfe und Tasten, Kamera, Bildschleife.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const K = window.Katze, STRECKEN = window.STRECKEN, REIHE = Object.keys(STRECKEN);
  const NAMEN = { mittel: 'Leicht', schwer: 'Mittel', meister: 'Schwer' };          // an den Kennungen hängen die Rekorde
  let welche = REIHE[0], stufe = 'mittel', strecke = K.bauen(STRECKEN[welche], stufe);
  const buehne = $('buehne'), c = buehne.getContext('2d');

  let phase = 'start';                       // start | spiel | fest (Katze geht in die Tür) | karte | ziel | verloren
  let fest = 0;
  let z = K.neuerZustand(strecke);
  let sicht = { b: 900, h: 560, m: 1, px: 1, maxFuss: 420 };
  const kamera = { x: 0, y: 0 };
  let standY = 0;
  let festZeit = 0;
  // Auftritt am Turm, Licht beim Ankommen, Ergebnisse dieses Durchlaufs
  let auftritt = null, strahl = 0, hell = 0, laufStart = welche, ergebnisse = [];
  let karten = null;                         // { liste, nr, danach, seit }
  let vorher = { x: z.x, y: z.y }, letzte = null, uhr = 0, stoss = 0, blass = 1;
  let an = [];                               // wann welche Laterne anging (für die Fenster)
  // Am Fluss: Tropfen, Wellenringe, nasse Pfotenspuren, Morgenlicht und Mühlrad
  let tropfen = [], ringe = [], spuren = [], spurX = 0, morgen = 0, aufgang = 0, radWinkel = 0, radTempo = 0, radTropf = 0, vogel = 3;
  const BILDER = window.KatzeBilder;
  BILDER.fertig = BILDER.lade(STRECKEN[welche]);
  const TON = window.KatzeTon;
  const SCHRITTLAENGE = 32;                  // Weg je Laufbild (wie in bild.js)
  let musikWelt = welche, neuerStern = false;

  // ---------- Speichern (das Spiel läuft auch, wenn das nicht geht) ----------
  const SCHLUESSEL = 'kinderspiele.daecherkatze.';
  const merk = {};
  function holen(k) {
    try { const v = localStorage.getItem(SCHLUESSEL + k); if (v !== null) return v; } catch (e) { /* nicht möglich */ }
    return merk[k] === undefined ? null : merk[k];
  }
  function sichern(k, v) {
    merk[k] = String(v);
    try { localStorage.setItem(SCHLUESSEL + k, String(v)); } catch (e) { /* nicht möglich */ }
  }
  if (NAMEN[holen('stufe')]) stufe = holen('stufe');
  const musikKnopf = $('musik-knopf');
  function musikZeigen() {
    const an = holen('musik') !== 'aus';
    musikKnopf.setAttribute('aria-checked', an);
    TON.musikAn(an);
  }
  musikKnopf.addEventListener('click', () => { sichern('musik', holen('musik') === 'aus' ? 'an' : 'aus'); musikZeigen(); });
  musikZeigen();
  // Kleiner Klang für die Knöpfe (die Karten haben ihr eigenes Umblättern)
  document.addEventListener('click', e => {
    const k = e.target.closest('button, a.gross, a.zurueck-knopf');
    if (k && !k.closest('#karte')) TON.klang('knopf');
  }, true);

  // Sterne als drei Bits: 1 = Ziel, 2 = alle Glühwürmchen, 4 = ohne Absturz
  const sterne = (w, st) => (parseInt(holen('sterne.' + w + '.' + st), 10) || 0) & 7;
  const sternText = bits => [1, 2, 4].map(b => bits & b ? '★' : '☆').join('');

  // ---------- Eingaben ----------
  const tasten = {};                         // Tastatur
  const finger = new Map();                  // Zeiger-Nummer -> 'links' | 'rechts' | 'sprung'
  const eingabe = { links: false, rechts: false, sprung: false, druck: false };
  const feld = $('lauf-feld'), kLinks = $('k-links'), kRechts = $('k-rechts'), kSprung = $('k-sprung');

  function lesen() {
    const an = was => { for (const v of finger.values()) if (v === was) return true; return false; };
    eingabe.links = !!tasten.ArrowLeft || an('links');
    eingabe.rechts = !!tasten.ArrowRight || an('rechts');
    eingabe.sprung = !!tasten.ArrowUp || an('sprung');
    kLinks.classList.toggle('gedrueckt', eingabe.links);
    kRechts.classList.toggle('gedrueckt', eingabe.rechts);
    kSprung.classList.toggle('gedrueckt', eingabe.sprung);
  }
  function allesLos() {
    Object.keys(tasten).forEach(k => delete tasten[k]);
    finger.clear(); eingabe.druck = false; lesen();
  }

  // Der linke Daumen darf von ◀ nach ▶ rutschen: es zählt, auf welcher Seite der Mitte er ist.
  function seite(x) {
    const l = kLinks.getBoundingClientRect(), r = kRechts.getBoundingClientRect();
    return x < (l.right + r.left) / 2 ? 'links' : 'rechts';
  }
  function fange(el, id) { try { el.setPointerCapture(id); } catch (e) { /* nachgestellte Zeiger */ } }
  feld.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault(); fange(feld, e.pointerId);
    finger.set(e.pointerId, seite(e.clientX)); lesen();
  });
  feld.addEventListener('pointermove', e => {
    if (!finger.has(e.pointerId)) return;
    finger.set(e.pointerId, seite(e.clientX)); lesen();
  });
  kSprung.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault(); fange(kSprung, e.pointerId);
    finger.set(e.pointerId, 'sprung'); eingabe.druck = true; lesen();
  });
  const loslassen = e => { if (finger.delete(e.pointerId)) lesen(); };
  window.addEventListener('pointerup', loslassen);
  window.addEventListener('pointercancel', loslassen);

  const SPIELTASTEN = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];          // die Leertaste ist Pause (js/pause.js)
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); if (phase !== 'start') zeige('start'); else location.href = $('menue-knopf').href; return; }
    if (phase !== 'spiel') {
      if (phase !== 'fest' && (e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') {
        e.preventDefault();
        if (!e.repeat) { if (phase === 'karte') weiter(); else if (phase === 'start') starten(welche, stufe); else if (phase === 'ziel') nochmal(); else los(welche, stufe); }
      }
      return;
    }
    if (!SPIELTASTEN.includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat && e.code === 'ArrowUp') eingabe.druck = true;
    tasten[e.code] = true; lesen();
  });
  window.addEventListener('keyup', e => { if (tasten[e.code]) { delete tasten[e.code]; lesen(); } });
  window.addEventListener('blur', allesLos);
  document.addEventListener('visibilitychange', () => { allesLos(); letzte = null; });

  // Halten und schnelles Tippen: kein Zoomen, Scrollen, Markieren oder Menü
  const nein = e => e.preventDefault();
  ['contextmenu', 'selectstart', 'dblclick', 'gesturestart', 'gesturechange', 'dragstart'].forEach(n => document.addEventListener(n, nein));
  document.addEventListener('touchmove', nein, { passive: false });
  [buehne, $('steuer')].forEach(el => {
    el.addEventListener('touchstart', nein, { passive: false });
    el.addEventListener('touchend', nein, { passive: false });
  });

  // ---------- Bildschirme ----------
  const imSpiel = () => phase === 'spiel';
  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: () => { allesLos(); TON.pause(true); },
    weiter: () => { letzte = null; TON.pause(false); },
    zurueck: () => zeige('start')
  });
  $('pause').appendChild(musikKnopf);           // Musik an oder aus stellt man im Pausenbild
  function zeige(neu) {
    phase = neu;
    if (neu === 'start') { fest1 = false; wartet = 0; if (ladebild) ladebild.weg(); }
    allesLos(); document.activeElement && document.activeElement.blur();
    $('start-schirm').hidden = neu !== 'start';
    $('ziel-schirm').hidden = neu !== 'ziel';
    $('aus-schirm').hidden = neu !== 'verloren';
    $('steuer').hidden = neu !== 'spiel';
    $('ende-knopf').hidden = neu !== 'spiel' && neu !== 'fest' && neu !== 'karte';
    $('karte').hidden = neu !== 'karte';
    if (neu !== 'karte') karten = null;
    $('kurz-sterne').hidden = true;
    $('anzeige').hidden = neu !== 'spiel' && neu !== 'fest';
    if (neu === 'start') { sterneZeigen(); neuAnfangen(); ergebnisse = []; }
    if (neu !== 'karte' && neu !== 'fest') musikWelt = welche;
    const imLauf = neu === 'spiel' || neu === 'fest';
    if (!imLauf) TON.fuelle(0);
    TON.pause(false);
    TON.musik(musikWelt, !imLauf);
    pause.spielt(neu === 'spiel');
    messen();
  }
  // Stufe für alle Welten, darunter je Welt eine Bildkachel: ein Tipp startet
  for (const st of Object.keys(NAMEN)) {
    const knopf = document.createElement('button');
    knopf.type = 'button'; knopf.id = 'stufe-' + st; knopf.className = st; knopf.textContent = NAMEN[st];
    knopf.addEventListener('click', () => { stufe = st; sichern('stufe', st); sterneZeigen(); });
    $('stufen').appendChild(knopf);
  }
  REIHE.forEach((w, i) => {
    const knopf = document.createElement('button');
    knopf.type = 'button'; knopf.id = 'k-' + w; knopf.className = 'welt';
    knopf.innerHTML = '<img src="bilder/kachel-' + (i + 1) + '.webp" alt="" draggable="false"><span class="welt-name"></span><small id="sterne-' + w + '">☆☆☆</small>';
    knopf.children[1].textContent = STRECKEN[w].name;
    knopf.addEventListener('click', () => starten(w, stufe));
    $('strecken').appendChild(knopf);
  });
  function sterneZeigen() {
    for (const w of REIHE) $('sterne-' + w).textContent = sternText(sterne(w, stufe));
    for (const st of Object.keys(NAMEN)) $('stufe-' + st).setAttribute('aria-pressed', st === stufe);
    $('erklaerung').hidden = REIHE.some(w => Object.keys(K.STUFEN).some(st => sterne(w, st)));   // nur bis zum ersten Ziel
  }
  // Bestzeit-Fahrt: immer dieselbe Strecke (strecke.js), nur diese eine Welt, ohne Erzählkarten. Nur sie zählt für die Bestenliste,
  // denn die wechselnden Strecken sind bis zu 13 % verschieden schnell (werkzeuge/daecherkatze-vergleichbar-pruefen.js).
  let fest1 = false;
  const naechste = () => fest1 ? undefined : REIHE[REIHE.indexOf(welche) + 1];
  function flussLeeren() { tropfen = []; ringe = []; spuren = []; aufgang = 0; radWinkel = 0; radTempo = 0; }
  function neuAnfangen() {
    flussLeeren(); morgen = 0;
    z = K.neuerZustand(strecke); vorher = { x: z.x, y: z.y }; stoss = 0; blass = 1; fest = 0; letzte = null; an = []; auftritt = null; strahl = 0; hell = 0; festZeit = 0;
    kameraSetzen(); anzeigen();
  }
  // erst die Bilder der Welt laden, dann weiter
  let wartet = 0, ladebild = null;
  function bereit(w, tun) {
    if (BILDER.geladen(STRECKEN[w])) return tun();
    if (wartet) return;
    const nr = wartet = ++auftrag;
    ladebild = window.Ladebild.eibrot({ saetze: ['Die Dachziegel werden gezählt.', 'Die Katze putzt sich noch schnell.', 'Der Mond wird angeknipst.', 'Alle Schornsteine kurz mal still halten!', 'Die Laternen werden abgestaubt.', 'Neun Leben? Wir zählen lieber nach.'],
      ort: $('spiel'), ebene: 8, anteil: () => BILDER.anteil(STRECKEN[w]), zurueck: () => zeige('start') });
    BILDER.lade(STRECKEN[w]).then(() => { if (wartet !== nr) return; wartet = 0; ladebild.fertig(); tun(); });
  }
  let auftrag = 0;
  const kartenVon = (w, art) => (STRECKEN[w].welt && STRECKEN[w].welt.karten && STRECKEN[w].welt.karten[art]) || [];
  // Vom Startbild: je nach Welt kommt vorher die Geschichte
  function starten(w, st) {
    bereit(w, () => {
      fest1 = false; laufStart = w; ergebnisse = []; stufe = st;
      const erste = holen('geschichte') ? [] : kartenVon(w, 'erste');
      if (erste.length) return erzaehlen(erste, () => { sichern('geschichte', 1); los(w, st); }, w);
      erzaehlen(kartenVon(w, 'davor'), () => los(w, st), w);
    });
  }
  // Jeder Durchgang bekommt eine andere, vorab geprüfte Strecke; die zuletzt gespielten kommen vorerst nicht wieder
  function neueStrecke(w, st) {
    if (fest1) return STRECKEN[w];
    const alle = (window.KATZE_GEPRUEFT[w] || {})[st] || [], k = 'zuletzt.' + w + '.' + st;
    const zuletzt = (holen(k) || '').split(',').map(Number), frei = alle.filter(n => !zuletzt.includes(n));
    const liste = frei.length ? frei : alle, nr = liste[Math.floor(Math.random() * liste.length)];
    if (nr === undefined) return STRECKEN[w];
    sichern(k, [nr].concat(zuletzt.filter(n => n > 0 && n !== nr)).slice(0, Math.floor(alle.length * 0.6)).join(','));
    return window.KatzeMischen.mischen(STRECKEN, w, st, nr) || STRECKEN[w];
  }
  function los(w, st) {
    bereit(w, () => {
      welche = w; stufe = st; strecke = K.bauen(neueStrecke(w, st), st); neuAnfangen(); zeige('spiel'); neuAnfangen();
    });
  }
  function bestzeitFahren(w, st) { bereit(w, () => { fest1 = true; laufStart = w; ergebnisse = []; los(w, st); }); }
  function nochmal() { ergebnisse = []; los(laufStart, stufe); }          // ohne Karten

  // ---------- Erzählkarten ----------
  function erzaehlen(liste, danach, welt) {
    if (!liste.length) return danach();
    musikWelt = welt;
    const k = { liste: liste, nr: 0, danach: danach, seit: 0 };
    zeige('karte'); karten = k; karteZeigen();
  }
  function karteZeigen() {
    const k = karten.liste[karten.nr], img = $('karte-bild'), bild = BILDER.bild(k.bild);
    karten.seit = uhr;
    TON.klang('karte');
    img.hidden = !bild;
    if (bild) img.src = bild.src;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';          // Bewegung neu beginnen
    $('karte-text').textContent = k.text;
  }
  // kurz gesperrt, damit ein Tipp aus dem Spiel nicht gleich die Karte überblättert
  const karteReif = () => phase === 'karte' && karten && uhr - karten.seit > 0.4;
  function weiter() {
    if (!karteReif()) return;
    if (++karten.nr < karten.liste.length) karteZeigen(); else karten.danach();
  }
  $('karte').addEventListener('click', e => { if (e.target.closest('#karte-ueber')) { if (karteReif()) karten.danach(); } else weiter(); });
  $('geschichte-knopf').addEventListener('click', () => bereit(REIHE[0], () => erzaehlen(REIHE.flatMap(w => kartenVon(w, 'erste')), () => zeige('start'), REIHE[0])));

  // Bestenliste mit Namen (js/rekorde.js): je Welt und Stufe, Werte in Hundertstelsekunden
  const rekorde = window.Rekorde.neu({
    spiel: 'daecherkatze', titel: 'Dächerkatze', wenigerIstBesser: true, min: 1000, max: 359999, text: w => zeitText(w / 100 + 0.0001),
    gruppen: REIHE.map(w => ({ titel: STRECKEN[w].name, bereiche: Object.keys(NAMEN).reduce((b, st) => { b[w + '-' + st] = NAMEN[st]; return b; }, {}) })), alleGruppen: true,
    alt: b => { const t = parseFloat(holen('bestzeit.' + b.replace('-', '.'))); return t > 0 ? [[Math.round(t * 100), '']] : []; },
    starten: b => { const t = b.split('-'); bestzeitFahren(t[0], t[1]); },
    da: () => phase === 'ziel', startText: 'Start', hinweis: 'Hier ist die Strecke immer gleich. Schaffst du sie schneller?'
  });
  ['liste-knopf', 'e-liste-knopf'].forEach(k => $(k).addEventListener('click', () => rekorde.zeigen(welche + '-' + stufe)));
  $('bestzeit-knopf').addEventListener('click', () => bestzeitFahren(welche, stufe));
  $('nochmal-knopf').addEventListener('click', nochmal);
  $('wieder-knopf').addEventListener('click', () => los(welche, stufe));
  $('zurueck-knopf').addEventListener('click', () => zeige('start'));
  $('zurueck2-knopf').addEventListener('click', () => zeige('start'));
  $('ende-knopf').addEventListener('click', () => zeige('start'));

  function anzeigen() {
    $('a-licht').textContent = z.anzahl + '/' + strecke.gluehwuerm.length;
    $('a-leben-feld').hidden = !strecke.leben;
    $('a-leben').textContent = strecke.leben ? '●'.repeat(z.leben) + '○'.repeat(Math.max(0, strecke.leben - z.leben)) : '';
  }
  // Leben verloren oder geschenkt: die Anzeige hüpft kurz
  function lebenZucken() {
    const feld = $('a-leben-feld');
    if (feld.animate) feld.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 500 });
  }
  function zeitText(t) {
    const zehntel = Math.floor(t * 10), min = Math.floor(zehntel / 600);
    const sek = ((zehntel % 600) / 10).toFixed(1).replace('.', ',');
    return min ? min + ' min ' + sek + ' s' : sek + ' s';
  }
  function geschafft() {
    const fluss = strecke.wasser !== null;          // dort heißt der dritte Stern "Trocken geblieben"
    const neu = 1 | (z.anzahl === strecke.gluehwuerm.length ? 2 : 0) | (z.stuerze === 0 && !(fluss && z.baeder) ? 4 : 0);
    const name = welche + '.' + stufe;
    neuerStern = (neu & ~sterne(welche, stufe)) !== 0;
    sichern('sterne.' + name, sterne(welche, stufe) | neu);
    const alt = parseFloat(holen('bestzeit.' + name));
    const best = !(alt > 0) || z.zeit < alt;
    if (best) sichern('bestzeit.' + name, z.zeit.toFixed(2));
    ergebnisse = ergebnisse.filter(e => e.welche !== welche);
    ergebnisse.push({ welche: welche, sterne: neu, licht: z.anzahl + '/' + strecke.gluehwuerm.length, stuerze: z.stuerze, baeder: fluss ? z.baeder : null, falter: z.falterDa, zeit: zeitText(z.zeit), best: best ? 'neu!' : zeitText(alt) });
  }
  function ausZeigen() {
    const fluss = strecke.wasser !== null;
    $('aus-titel').textContent = fluss ? 'Zu oft nass geworden' : 'Leider abgestürzt';
    $('aus-text').textContent = fluss ? 'Die Katze trocknet ihr Fell. Gleich noch einmal?' : 'Die Katze ruht sich kurz aus. Gleich noch einmal?';
    zeige('verloren');
  }
  function ergebnisZeigen() {
    $('e-stufe').textContent = 'Stufe ' + NAMEN[stufe];
    $('e-welten').innerHTML = ergebnisse.map(e => '<div class="e-welt" data-welt="' + e.welche + '"><h2>' + STRECKEN[e.welche].name + '</h2>' +
      '<div class="gross-sterne">' + sternText(e.sterne) + '</div>' +
      '<p>Glühwürmchen <b class="e-licht">' + e.licht + '</b> · ' + (e.baeder === null ? 'Abstürze <b class="e-stuerze">' + e.stuerze + '</b>' : 'Im Wasser: <b class="e-baeder">' + e.baeder + ' ×</b>') + '<br>Zeit <b class="e-zeit">' + e.zeit + '</b> · Bestzeit <b class="e-best">' + e.best + '</b>' + (e.falter ? '<br><b class="e-falter">Goldfalter gefangen!</b>' : '') + '</p></div>').join('');
    $('bestzeit-knopf').hidden = $('e-hinweis').hidden = fest1;
    zeige('ziel');
    if (fest1) rekorde.fertig(welche + '-' + stufe, Math.round(z.zeit * 100));
  }

  // ---------- Vom Nachthimmel zum Morgen ----------
  // folgt dem Fortschritt weich (auch zurück und nach einem Neustart an der Lampe)
  function tagSchritt(dt) {
    const soll = Math.max(0, Math.min(1, (z.x - strecke.startX) / (strecke.zielX - strecke.startX))) * 0.82;
    morgen += (soll - morgen) * (1 - Math.exp(-dt * 1.5));
    vogel -= dt;
    if (morgen > 0.6 && vogel <= 0) { TON.klang('vogel'); vogel = 6 - morgen * 4 + Math.random() * 3; }
  }
  // Am Ziel: das Mühlrad läuft an und spritzt, die Sonne geht auf
  function muehleSchritt(dt, t) {
    morgen = Math.min(1, morgen + dt * 0.12);
    aufgang = Math.max(aufgang, Math.min(1, (t - GEHEN) / 3.8));
    if (t > HINEIN) radTempo = Math.min(1.1, radTempo + dt * 0.6);
    vogel -= dt;
    if (t > 2 && vogel <= 0) { TON.klang('vogel'); vogel = 0.7 + Math.random(); }
    radTropf -= dt;
    if (radTempo > 0.4 && radTropf <= 0) {
      radTropf = 0.08;
      const p = window.KatzeFluss.radLage(strecke);
      spritz(p.x - 110, strecke.wasser - 4, 3, 330, 190); spritz(p.x - 142, p.y, 1, 90, 60);
      if (Math.random() < 0.25) ring(p.x - 110, strecke.wasser);
    }
  }

  // ---------- Spritzer und Spuren ----------
  function spritz(x, y, n, hoch, breit) {
    for (let i = 0; i < n && tropfen.length < 160; i++) {
      tropfen.push({ x: x + (Math.random() - 0.5) * 30, y: y, vx: (Math.random() - 0.5) * breit, vy: -hoch * (0.35 + Math.random() * 0.65), r: 1.5 + Math.random() * 2.5, rest: 0.5 + Math.random() * 0.4 });
    }
  }
  function funkeln(x, y) {
    for (let i = 0; i < 26; i++) { const w = i / 26 * Math.PI * 2, v = 120 + Math.random() * 160; tropfen.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 160, r: 2 + Math.random() * 2.5, rest: 0.6 + Math.random() * 0.4, gold: true }); }
  }
  function ring(x, y) { if (ringe.length < 12) ringe.push({ x: x, y: y, t: 0 }); }
  function nassEreignis(was) {
    const wy = strecke.wasser;
    if (was === 'platsch') { spritz(z.x, wy, 30, 460, 260); ring(z.x, wy); }
    else if (was === 'paddeln') { spritz(z.x - z.richtung * 24, wy, 3, 150, 80); ring(z.x - z.richtung * 16, wy); }
    else if (was === 'schuettel') spritz(z.x, z.y - 30, 18, 240, 260);
    else if (was === 'patsch') spritz(z.x, z.y, 6, 170, 140);
    else if (was === 'klatsch') spritz(z.x, z.y, 18, 300, 260);
  }
  function nassSchritt(dt) {
    for (let i = tropfen.length - 1; i >= 0; i--) {
      const t = tropfen[i];
      t.rest -= dt; t.vy += 1200 * dt; t.x += t.vx * dt; t.y += t.vy * dt;
      if (t.rest <= 0) tropfen.splice(i, 1);
    }
    for (let i = ringe.length - 1; i >= 0; i--) { ringe[i].t += dt * 1.4; if (ringe[i].t >= 1) ringe.splice(i, 1); }
    // nasse Pfoten hinterlassen für ein paar Sekunden Spuren
    if (strecke.wasser !== null && z.boden && z.nassBis > z.zeit && Math.abs(z.x - spurX) > 34 && !strecke.pfuetzen.some(p => z.x >= p.x && z.x <= p.x + p.b && z.y === p.y)) {
      spurX = z.x;
      if (z.auf < 0) spuren.push({ x: z.x, y: z.y, t: z.zeit });
      if (spuren.length > 40) spuren.shift();
    }
  }

  // ---------- Am Ziel: in die Tür, Lichter an, dann weiter ----------
  const GEHEN = 0.7, HINEIN = 1.4;
  function auftrittBeginnen() {
    auftritt = { x0: z.x, y0: z.y, x: z.x, y: z.y, lauf: z.lauf, haltung: 'laufen', groesse: 1, alpha: 1 };
  }
  function auftrittSchritt(dt) {
    festZeit += dt;
    const t = festZeit, a = auftritt, turmX = window.KatzeBild.turmMitte(strecke);
    const mass = BILDER.MASSE[strecke.welt && strecke.welt.turm] || {};
    const anteil = (von, bis) => Math.max(0, Math.min(1, (t - von) / (bis - von)));
    const vx = a.x;
    const tuerX = turmX + (mass.versatz || 0);
    a.x = a.x0 + (tuerX - a.x0) * anteil(0, GEHEN);
    const rein = anteil(GEHEN, HINEIN);
    a.y = a.y0 + (strecke.turmY - a.y0) * anteil(0, GEHEN) - (mass.tuer || 0) * rein;
    a.lauf += Math.abs(a.x - vx) + (t < HINEIN ? 90 * dt : 0);
    TON.pfoten(a.lauf, SCHRITTLAENGE, t < GEHEN);
    // durch die Tür: zur Musik der nächsten Welt überblenden
    if (t > HINEIN && naechste() && musikWelt !== naechste()) { musikWelt = naechste(); TON.musik(musikWelt, false); }
    a.groesse = 1 - 0.45 * rein; a.alpha = 1 - rein * rein;
    fest = anteil(HINEIN, HINEIN + 1.4);
    const welt = strecke.welt || {}, n = naechste();
    strahl = welt.strahl ? anteil(HINEIN, HINEIN + 1) : 0;
    hell = n && !welt.strahl ? anteil(3.2, 4.2) : 0;
    if (n) BILDER.lade(STRECKEN[n]);                // die nächste Welt schon holen
    const sterneDa = t > HINEIN + 0.2 && t < 3.3;
    $('kurz-sterne').hidden = !sterneDa;
    if (sterneDa && neuerStern) { neuerStern = false; TON.klang('stern'); }
    if (sterneDa) $('kurz-sterne').textContent = sternText(ergebnisse[ergebnisse.length - 1].sterne);
    // Kamera: Turm in die Mitte, so hoch, dass das Licht oben zu sehen ist
    if (t > GEHEN) {
      const k = 1 - Math.exp(-dt * 2.5);
      kamera.x += (turmX - sicht.b * (welt.fluss ? 0.66 : 0.5) - kamera.x) * k;    // an der Mühle bleibt links Platz für die Sonne
      kamera.y += (Math.min(kamera.y, strecke.turmY - (mass.lampe || 260) - 70) - kamera.y) * k;
    }
    // Leuchtturm kürzer, das Riesenrad etwas länger
    if (welt.fluss) muehleSchritt(dt, t);
    if (t > (welt.fluss ? 6.8 : welt.rad ? 6 : welt.strahl ? 3.8 : 4.5)) {
      if (fest1) return ergebnisZeigen();
      const danach = kartenVon(welche, 'danach');
      if (n) bereit(n, () => erzaehlen(danach.concat(kartenVon(n, 'davor')), () => { los(n, stufe); hell = 1; blass = 0; }, n));
      else erzaehlen(danach, ergebnisZeigen, welche);
    }
  }

  // ---------- Größe und Kamera ----------
  const quer = () => window.innerWidth >= window.innerHeight;
  function messen() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (buehne.width !== Math.round(w * dpr) || buehne.height !== Math.round(h * dpr)) {
      buehne.width = Math.round(w * dpr); buehne.height = Math.round(h * dpr);
    }
    const m = Math.min(w / 900, h / 560);
    // Die Pfoten bleiben immer über den Knöpfen (auch wenn diese gerade ausgeblendet sind)
    const steuer = $('steuer'), war = steuer.hidden;
    steuer.hidden = false;
    const oben = Math.min(kLinks.getBoundingClientRect().top, kSprung.getBoundingClientRect().top);
    steuer.hidden = war;
    sicht = { b: w / m, h: h / m, m: m, px: m * dpr, maxFuss: (oben - 8) / m };
    $('quer-hinweis').hidden = !(!quer() && w < 600);
  }
  const fussSoll = () => Math.min(sicht.h * 0.66, sicht.maxFuss - 10);
  function kameraSetzen() {
    kamera.x = z.x - sicht.b * 0.35; kamera.y = z.y - fussSoll(); standY = z.y;
  }
  function kameraFolgen(dt, x, y) {
    const zx = x - sicht.b * (z.richtung > 0 ? 0.35 : 0.65);
    kamera.x += (zx - kamera.x) * (1 - Math.exp(-dt * 3));
    kamera.x = Math.min(x - sicht.b * 0.3, Math.max(x - sicht.b * 0.7, kamera.x));
    if (z.boden) standY = y;
    const grund = z.wasser ? strecke.wasser - 24 : z.boden ? y : standY;
    kamera.y += (grund - fussSoll() - kamera.y) * (1 - Math.exp(-dt * 3.5));
    // nie hinter den Knöpfen und nie oben hinaus
    kamera.y = Math.min(y - 80, Math.max(y - sicht.maxFuss, kamera.y));
  }
  window.addEventListener('resize', () => { allesLos(); messen(); kameraSetzen(); });

  // ---------- Schleife ----------
  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = letzte === null ? 0 : Math.min(0.25, Math.max(0, (jetzt - letzte) / 1000));
    letzte = jetzt;
    if (pause.steht()) return;                    // das Bild bleibt stehen
    uhr += dt;
    const laeuft = phase === 'spiel' && $('quer-hinweis').hidden;
    if (laeuft) {
      let rest = Math.min(z.rest + dt, 0.25);
      const S = K.WERTE.SCHRITT;
      let neuZeigen = false;
      while (rest >= S - 1e-9 && !z.fertig && !z.verloren) {
        vorher.x = z.x; vorher.y = z.y;
        const fall = z.vy;
        K.schritt(z, eingabe, strecke); eingabe.druck = false; rest -= S;
        TON.ziegel(z, K.WERTE.WACKELN);
        for (const was of z.ereignisse) {
          TON.ereignis(was, { staerke: Math.max(0, Math.min(1, (fall - 300) / 600)), glocken: !!strecke.welt && strecke.welt.turm === 'uhrturm' });
          if (was === 'feder') stoss = 1;
          if (strecke.wasser !== null) nassEreignis(was);
          if (was === 'stroemung') { vorher.x = z.x; vorher.y = z.y; blass = 0; neuZeigen = true; tropfen = []; ringe = []; spuren = []; }
          if (was === 'absturz') { vorher.x = z.x; vorher.y = z.y; blass = 0; neuZeigen = true; }
          if (was === 'licht') neuZeigen = true;
          if (was === 'leben') { neuZeigen = true; lebenZucken(); }
          if (was === 'falter') { neuZeigen = true; lebenZucken(); funkeln(z.x, z.y - 40); }
          if (was === 'laterne') an[z.laterne] = uhr;
        }
        z.ereignisse.length = 0;
      }
      z.rest = rest;
      nassSchritt(dt);
      if (strecke.wasser !== null) tagSchritt(dt);
      TON.pfoten(z.lauf, SCHRITTLAENGE, z.boden && Math.abs(z.vx) > 30);
      TON.fuelle(strecke.wasser === null ? z.laterne + 1 : morgen < 0.25 ? 0 : morgen < 0.55 ? 1 : 2);     // mit dem Licht voller
      if (neuZeigen) anzeigen();
      if (z.verloren) ausZeigen();
      else if (z.fertig) { geschafft(); tropfen = []; auftrittBeginnen(); festZeit = 0; zeige('fest'); }
    }
    if (phase === 'fest') auftrittSchritt(dt);
    else hell = Math.max(0, hell - dt / 1.3);
    if (phase === 'karte') return;                // die Karte deckt alles zu
    radWinkel += radTempo * dt;
    if (phase === 'fest') nassSchritt(dt);
    stoss = Math.max(0, stoss - dt * 4);
    blass = Math.min(1, blass + dt * 3);
    // zwischen den Rechenschritten weich zeichnen
    const a = laeuft ? Math.min(1, z.rest / K.WERTE.SCHRITT) : 1;
    const x = vorher.x + (z.x - vorher.x) * a, y = vorher.y + (z.y - vorher.y) * a;
    if (phase === 'spiel') kameraFolgen(dt, x, y); else if (phase === 'start') kameraSetzen();
    c.setTransform(sicht.px, 0, 0, sicht.px, 0, 0);
    window.KatzeBild.welt(c, { strecke: strecke, zustand: z, kx: kamera.x, ky: kamera.y, b: sicht.b, h: sicht.h, x: x, y: y, zeit: uhr, stoss: stoss, blass: blass, fest: fest, px: sicht.px, an: an, auftritt: auftritt, strahl: strahl, hell: hell,
      morgen: morgen, aufgang: aufgang, rad: radWinkel, tropfen: tropfen, ringe: ringe, spuren: spuren });
  }

  zeige('start');
  BILDER.fertig.then(messen);
  rekorde.bereit();
  requestAnimationFrame(bild);

  // für die Prüfung der Oberfläche
  window.KatzeTest = {
    phase: () => phase, karte: () => karten && karten.nr, festZeit: () => festZeit, zustand: () => z, strecke: () => strecke, eingabe: () => eingabe, stufe: () => stufe, welche: () => welche, anzeigen: anzeigen,
    // Lage der Katze auf dem Bildschirm (Rechteck in Bildpunkten)
    katze: () => ({
      links: (z.x - 30 - kamera.x) * sicht.m, rechts: (z.x + 30 - kamera.x) * sicht.m,
      oben: (z.y - 58 - kamera.y) * sicht.m, unten: (z.y - kamera.y) * sicht.m
    })
  };
})();
