// Gemeinsame Bestenliste für alle Spiele: zehn beste Ergebnisse mit Namen und "Schlag meinen Rekord" zum Verschicken.
// Alles bleibt auf diesem Gerät, kein Netzzugriff. Aussehen: css/rekorde.css. Vor spiel.js einbinden.
//
//   const rekorde = window.Rekorde.neu({
//     spiel: 'frechdachse',            // Ordnername, nur Kleinbuchstaben; steht in den Speichernamen und im Link, nie ändern
//     titel: 'Frechdachse',
//     ordner: 'pferdesport/fantasie',  // wahlweise: wenn das Spiel nicht in spiele/<spiel>/ liegt
//     bereiche: { mittel: 'Leicht' },  // je Stufe, Strecke oder Lied eine eigene Liste: Kennung (a-z, 0-9, -; nie ändern) und Anzeige
//     wenigerIstBesser: false,         // true bei Zeiten und Zügen
//     text: (w, b) => w + ' Punkte',   // Ergebnis als Text; gespeichert und verschickt werden nur ganze Zahlen
//     min: 1, max: 99999,              // was als Ergebnis möglich ist; alles andere aus einem Link wird verworfen
//     gueltig: (b, w) => true,         // wahlweise: genauer, je Liste
//     alt: b => [[420, '']],           // wahlweise: Rekorde von früher, [Wert, Name], einmalig beim ersten Mal übernommen
//     starten: (bereich, zusatz) => {},// aus Link oder Liste losspielen; kommt immer aus einem Tipp (Ton darf starten)
//     da: () => true,                  // ist das Ergebnisbild noch zu sehen? Sonst geht nach dem Spiel kein Fenster auf
//     zusatz: { leicht: 'Leicht' },    // wahlweise: Angabe je Ergebnis, die keine eigene Liste hat (Ballduell: Stufe); Anzeige '' = nur merken
//     fassung: 1,                      // wahlweise: erhöhen, wenn alte Ergebnisse nicht mehr vergleichbar sind; Listen beginnen neu
//     hinweis: 'Satz', startText: 'Start',   // wahlweise: Knopf zum Losspielen in der Liste
//     gruppen: [{ titel: 'Canyon', bereiche: { 'canyon-leicht': 'Leicht' } }],   // statt bereiche, wenn es viele Listen sind (je Strecke, je Lied):
//                                      // oben stehen nur die Listen derselben Gruppe zur Wahl, darüber ihr Titel; auch zwei: ['Lied', 'Langsam']
//     frage: 'Kannst du das besser?',  // wahlweise: Frage bei einer Herausforderung
//     alleGruppen: true,               // dazu: auch die Gruppen selbst zur Wahl stellen (nur bei wenigen)
//     zurueck: () => {}                // wahlweise: nach "Zurück" in der Liste
//   });
//   rekorde.bereit()                   einmal, sobald gespielt werden kann: zeigt die Herausforderung aus einem Link
//   rekorde.fertig(bereich, wert, zusatz, warte)   nach jedem Spiel (warte: Millisekunden bis zum Fenster, sonst 1100); trägt ein, fragt nach dem Namen; gibt den Platz zurück, 0 = nicht dabei
//   rekorde.zeigen(bereich)            Liste öffnen
//   rekorde.zu()                       alles schließen
//
// Speicher: kinderspiele.<spiel>.bestenliste.<bereich> = { f: fassung, e: [[Wert, Name, Zusatz], ...] },
//   kinderspiele.namen = [...] für alle Spiele zusammen, der letzte zuerst, höchstens zehn.
// Link: .../spiele/<spiel>/index.html#rekord=1.<spiel>.<fassung>.<bereich>.<zusatz oder ->.<wert>.<name>
//   Was hinter # steht, schickt kein Browser an den Server. Es gilt als fremd: streng geprüft, nur als reiner Text gezeigt,
//   nie gespeichert. Bei Unsinn startet das Spiel wie immer.
// Braucht iPadOS 12 (wie js/sprache.js), das Teilen-Menü 12.2; sonst wird der Link kopiert.
(function () {
  'use strict';
  const PLAETZE = 10, NAMEN = 10, LANG = 24, TIPPEN = 14, ALLE = 'kinderspiele.namen', SEITE = 'https://spiele-ag.de/spiele/';
  // Datenschutzseite neben dem Ordner js, mit derselben Versionsnummer wie dieser Baustein
  const SKRIPT = document.currentScript.src.split('?'), DATEN = SKRIPT[0].replace(/js\/rekorde\.js$/, ['datenschutz', 'html'].join('.')) + (SKRIPT[1] ? '?' + SKRIPT[1] : '');
  let tasten = null;                  // schon beim Laden angemeldet, damit es vor den Tasten des Spiels drankommt
  window.addEventListener('keydown', e => { if (tasten) tasten(e); }, true);
  const speicher = {};                // Ersatz, wenn der Browser nichts speichern darf
  const hat = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function lies(k) {
    let t = hat(speicher, k) ? speicher[k] : null;
    try { const g = localStorage.getItem(k); if (g !== null) t = g; } catch (e) { /* nur in diesem Durchlauf */ }
    try { return JSON.parse(t); } catch (e) { return null; }
  }
  function merke(k, w) {
    const t = JSON.stringify(w);
    try { localStorage.setItem(k, t); delete speicher[k]; } catch (e) { speicher[k] = t; }
  }
  // Nur sichtbare Zeichen, höchstens max lang. Gezeigt wird ein Name immer als Text, nie als HTML.
  function sauber(s, max) {
    if (typeof s !== 'string') return '';
    s = s.slice(0, 400).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff0-\uffff]/g, ' ')
      .replace(/[\u0300-\u036f]{2,}/g, '').replace(/\s+/g, ' ').trim();
    return Array.from(s).filter(z => !/^[\ud800-\udfff]$/.test(z)).slice(0, max).join('').trim();
  }
  function namen() {
    const l = lies(ALLE);
    return Array.isArray(l) ? l.map(n => sauber(n, LANG)).filter((n, i, a) => n && a.indexOf(n) === i).slice(0, NAMEN) : [];
  }
  const gleich = (a, b) => a.toLowerCase() === b.toLowerCase();
  function nachVorn(n) { merke(ALLE, [n].concat(namen().filter(x => x !== n)).slice(0, NAMEN)); }
  // Name weg, auch aus den Listen aller anderen Spiele. Die Ergebnisse selbst bleiben stehen.
  function nameLoeschen(n) {
    merke(ALLE, namen().filter(x => x !== n));
    let k = Object.keys(speicher);
    try { k = k.concat(Object.keys(localStorage)); } catch (e) { /* kein Speicher */ }
    k.filter(x => /^kinderspiele\.[a-z]+\.bestenliste\.[a-z0-9-]+$/.test(x)).forEach(x => {
      const l = lies(x);
      if (!l || !Array.isArray(l.e)) return;
      l.e.forEach(z => { if (Array.isArray(z) && z[1] === n) z[1] = ''; });
      merke(x, l);
    });
  }
  const t = s => window.Sprache ? window.Sprache.t(s) : s;
  // Zeichen, die Nachrichten-Apps am Ende eines Links gern abschneiden, mit verpacken
  const packe = s => encodeURIComponent(s).replace(/[.!'()*~_-]/g, z => '%' + z.charCodeAt(0).toString(16).toUpperCase());

  function el(art, klasse, text, tun) {
    const e = document.createElement(art);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    if (art === 'button') e.type = 'button';
    if (tun) e.addEventListener('click', tun);
    return e;
  }
  const nameEl = (art, klasse, n, tun) => { const e = el(art, klasse, n || 'ohne Namen', tun); if (n) e.setAttribute('translate', 'no'); return e; };

  function neu(o) {
    const gruppeVon = {}, leer = {};
    if (o.gruppen) { const alle = {}; o.gruppen.forEach(g => Object.keys(g.bereiche).forEach(b => { alle[b] = g.bereiche[b]; gruppeVon[b] = g; })); o = Object.assign({}, o, { bereiche: alle }); }
    const gruppe = b => gruppeVon[b] || leer, titelVon = b => [].concat(gruppe(b).titel || []);
    // Wo: "Canyon" und "Leicht" als zwei Textstücke, damit jedes für sich übersetzt wird
    const stuecke = l => { const p = el('p', 'rk-wo'); l.filter(x => x).forEach((x, i) => { if (i) p.appendChild(document.createTextNode(' · ')); p.appendChild(el('span', '', x)); }); return p; };
    const woEl = b => stuecke(titelVon(b).concat(o.bereiche[b]));
    const woText = b => titelVon(b).concat(o.bereiche[b]).filter(x => x).map(t).join(', ');
    const bereiche = Object.keys(o.bereiche), FASSUNG = o.fassung || 1;
    const KEY = b => 'kinderspiele.' + o.spiel + '.bestenliste.' + b;
    const wertOk = (w, b) => typeof w === 'number' && isFinite(w) && Math.floor(w) === w && w >= o.min && w <= o.max && (!o.gueltig || !!o.gueltig(b, w));
    const besser = (a, b) => o.wenigerIstBesser ? a < b : a > b;
    const zusatzOk = z => !!z && !!o.zusatz && hat(o.zusatz, z);
    const wertText = (w, z, b) => o.text(w, b || bereich) + (zusatzOk(z) && o.zusatz[z] ? ' · ' + o.zusatz[z] : '');
    let bereich = bereiche[0], wahl = -1, neueste = -1, ziel = null, uhr = null, zurueckZu = null;

    function ordnen(l, b) {
      return l.filter(z => Array.isArray(z) && wertOk(z[0], b)).map(z => [z[0], sauber(z[1] || '', LANG), zusatzOk(z[2]) ? z[2] : ''])
        .sort((a, b) => o.wenigerIstBesser ? a[0] - b[0] : b[0] - a[0]).slice(0, PLAETZE);
    }
    function liste(b) { const l = lies(KEY(b)); return l && l.f === FASSUNG && Array.isArray(l.e) ? ordnen(l.e, b) : []; }
    const sichern = (b, l) => merke(KEY(b), { f: FASSUNG, e: l });
    // Rekorde aus der Zeit vor der Liste: nur beim ersten Mal, die alten Speicherstände bleiben unangetastet
    if (o.alt) bereiche.forEach(b => { if (!lies(KEY(b))) { const l = ordnen(o.alt(b) || [], b); if (l.length) sichern(b, l); } });

    // ---------- Link ----------
    function link(b, e) {
      const eigen = /^https?:$/.test(location.protocol) && location.hostname !== 'localhost';
      return (eigen ? location.origin + location.pathname : SEITE + (o.ordner || o.spiel) + '/') +
        '#rekord=' + ['1', o.spiel, FASSUNG, b, e[2] || '-', e[0], packe(e[1])].join('.');
    }
    function ausLink(h) {
      const m = /^#rekord=1\.([a-z]{2,20})\.(\d{1,3})\.([a-z0-9-]{2,40})\.([a-z0-9-]{2,30}|-)\.(\d{1,9})\.(.{0,400})$/.exec(h);
      if (!m || m[1] !== o.spiel || +m[2] !== FASSUNG || !hat(o.bereiche, m[3]) || !wertOk(+m[5], m[3]) || (m[4] !== '-' && !zusatzOk(m[4]))) return null;
      let n; try { n = decodeURIComponent(m[6]); } catch (e) { return null; }
      return { bereich: m[3], zusatz: m[4] === '-' ? '' : m[4], wert: +m[5], name: sauber(n, LANG) };
    }
    if (/^#rekord=/.test(location.hash)) {
      ziel = ausLink(location.hash);
      // Name und Rekord nicht in der Adresse stehen lassen
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* bleibt stehen */ }
    }
    window.addEventListener('hashchange', () => { if (ausLink(location.hash)) location.reload(); });

    // ---------- Fenster ----------
    const schirm = el('div', 'rk'); schirm.id = 'rekorde'; schirm.hidden = true;
    document.body.appendChild(schirm);
    // Das Spiel darunter bekommt nichts mit: weder Finger noch Tasten
    const abschirmen = s => ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'selectstart', 'dblclick'].forEach(n => s.addEventListener(n, e => e.stopPropagation()));
    abschirmen(schirm);
    let daten = null;                 // offene Datenschutzseite
    tasten = e => {
      if (schirm.hidden) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (daten) datenZu(); else if (zurueckZu) zurueckZu(); }
      else if (!(daten || schirm).contains(e.target) && e.key !== 'Tab') e.preventDefault();
    };
    function zu() {
      clearTimeout(uhr); uhr = null; datenZu();
      if (schirm.contains(document.activeElement)) document.activeElement.blur();
      schirm.hidden = true; schirm.textContent = ''; zurueckZu = null;
    }
    // Datenschutzseite über Liste und Spiel legen, gleich an der Stelle "Spielstände". Das Spiel bleibt dabei offen, es geht nichts verloren.
    // Der Rahmen ist so hoch wie die Seite und gewischt wird außen: So klappt der Sprung auch auf älteren iPads.
    function datenZeigen() {
      if (daten) return;
      const d = daten = el('div', 'rk rk-schirm rk-daten'), f = el('iframe'), m = el('p', 'rk-laedt', 'Einen Moment …'), z = el('button', 'zurueck-knopf', 'Zurück', datenZu);
      d.id = 'rekorde-daten'; z.id = 'rk-daten-zurueck'; abschirmen(d);
      const fehlt = () => { clearTimeout(frist); f.hidden = true; m.hidden = false; m.textContent = 'Die Seite lässt sich gerade nicht öffnen.'; }, frist = setTimeout(fehlt, 12000);
      f.setAttribute('scrolling', 'no'); f.setAttribute('title', 'Datenschutz');
      f.addEventListener('load', () => {
        if (daten !== d) return;
        let s = null, stelle = null; try { s = f.contentDocument; stelle = s && s.getElementById('spielstaende'); } catch (e) { /* fremde Seite */ }
        if (!stelle) return fehlt();
        clearTimeout(frist);
        Array.prototype.forEach.call(s.querySelectorAll('.zurueck-knopf'), x => { x.hidden = true; });       // "Zurück" ist der Knopf außen
        Array.prototype.forEach.call(s.querySelectorAll('a'), x => { x.target = '_blank'; x.rel = 'noopener'; });
        s.addEventListener('keydown', e => { if (e.key === 'Escape') datenZu(); });
        const hoch = () => { if (daten !== d) return window.removeEventListener('resize', hoch); f.style.height = '0'; f.style.height = s.documentElement.scrollHeight + 'px'; };
        m.hidden = true; f.hidden = false; hoch(); window.addEventListener('resize', hoch);
        d.scrollTop = f.offsetTop + stelle.getBoundingClientRect().top - 76;
      });
      f.hidden = true; f.src = DATEN;        // ohne #: Sonst springt der Browser nach dem Laden selbst noch einmal, unter den Knopf
      d.appendChild(z); d.appendChild(m); d.appendChild(f); document.body.appendChild(d);
    }
    function datenZu() { if (!daten) return; const d = daten; daten = null; d.remove(); }
    // art: 'karte' (kleines Fenster über dem Spiel) oder 'seite' (ganzer Bildschirm mit "Zurück")
    function auf(art, kennung, zurueck) {
      clearTimeout(uhr); uhr = null;
      schirm.textContent = ''; schirm.className = 'rk rk-' + art + (art === 'seite' ? ' rk-schirm' : ''); schirm.setAttribute('data-bild', kennung); schirm.hidden = false; schirm.scrollTop = 0;
      zurueckZu = zurueck;
      if (art === 'seite') { const z = el('button', 'zurueck-knopf', 'Zurück', zurueck); z.id = 'rk-zurueck'; schirm.appendChild(z); }
      const k = el('div', 'rk-kasten'); schirm.appendChild(k);
      // Ein Finger, der vom Spielen noch liegt, soll nichts auslösen
      schirm.style.pointerEvents = 'none'; setTimeout(() => { schirm.style.pointerEvents = ''; }, art === 'karte' ? 500 : 0);
      return k;
    }
    const reihe = (...k) => { const r = el('div', 'rk-reihe'); k.forEach(x => x && r.appendChild(x)); return r; };
    const knopf = (id, text, tun, leise) => { const b = el('button', 'rk-knopf' + (leise ? ' leise' : ''), text, tun); b.id = id; return b; };

    // Namen antippen oder neu eintippen. fertig(name): '' heißt ohne Namen
    function namenWahl(k, vor, fertig) {
      const da = namen(), feldZeile = el('form', 'rk-feld'), feld = el('input'), meldung = el('p', 'rk-meldung', '');
      let gewaehlt = vor && da.indexOf(vor) >= 0 ? vor : da[0] || '';
      const kn = el('div', 'rk-namen');
      const zeigen = () => Array.prototype.forEach.call(kn.children, (b, i) => b.setAttribute('aria-pressed', String(da[i] === gewaehlt && !feld.value.trim())));
      da.forEach(n => kn.appendChild(nameEl('button', 'rk-name', n, () => { gewaehlt = n; feld.value = ''; feld.blur(); zeigen(); pruefen(); })));
      feld.id = 'rk-name-neu'; feld.type = 'text'; feld.maxLength = TIPPEN; feld.placeholder = da.length ? 'Neuer Name' : 'Dein Spitzname';
      feld.setAttribute('aria-label', 'Neuer Name');
      [['autocomplete', 'off'], ['autocorrect', 'off'], ['spellcheck', 'false'], ['autocapitalize', 'words'], ['enterkeyhint', 'done']].forEach(a => feld.setAttribute(a[0], a[1]));
      const ja = knopf('rk-eintragen', 'Eintragen'); ja.type = 'submit';
      const ohne = knopf('rk-ohne', 'Ohne Namen', () => fertig(''), true);
      const pruefen = () => { ja.disabled = !(feld.value.trim() || gewaehlt); meldung.textContent = ''; };
      feld.addEventListener('input', () => { zeigen(); pruefen(); });
      // Beim Tippen verdeckt die Tastatur die untere Hälfte: alles andere macht Platz
      feld.addEventListener('focus', () => schirm.classList.add('tippt'));
      feld.addEventListener('blur', () => setTimeout(() => schirm.classList.remove('tippt'), 150));
      feldZeile.addEventListener('submit', e => {
        e.preventDefault();
        const neuer = sauber(feld.value, TIPPEN);
        let n = gewaehlt;
        if (neuer) {
          n = namen().filter(x => gleich(x, neuer))[0];
          if (!n && namen().length >= NAMEN) { meldung.textContent = 'Es sind schon 10 Namen. Lösche zuerst einen.'; feld.blur(); return; }
          n = n || neuer;
        }
        if (!n) return;
        nachVorn(n); fertig(n);
      });
      feldZeile.appendChild(feld);
      feldZeile.appendChild(reihe(ja, ohne));
      if (da.length) k.appendChild(kn);
      k.appendChild(feldZeile); k.appendChild(meldung);
      if (da.length) { const w = knopf('rk-namen-auf', 'Namen löschen', () => namenZeigen(() => wer(fertig, vor, k.rkKopf)), true); w.classList.add('rk-schmal'); k.appendChild(w); }
      zeigen(); pruefen();
    }
    // kopf(kasten) malt, was darüber steht
    function wer(fertig, vor, kopf) {
      const k = auf('karte', 'name', () => fertig(null));
      k.rkKopf = kopf; kopf(k);
      k.appendChild(el('p', 'rk-frage', 'Wer hat gespielt?'));
      namenWahl(k, vor, fertig);
    }

    function zielText(e) {      // e: 1 geschlagen, 0 gleich, -1 knapp, -2 weit weg
      const w = wertText(ziel.wert, ziel.zusatz, ziel.bereich);
      return e > 0 ? (ziel.name ? 'Geschafft! Du hast den Rekord von ' + ziel.name + ' geschlagen.' : 'Geschafft! Du hast den Rekord geschlagen.')
        : e === 0 ? 'Genau gleich gut! Das Ziel war: ' + w : (e === -1 ? 'Knapp vorbei! Das Ziel war: ' : 'Noch nicht geschafft. Das Ziel war: ') + w;
    }
    function fertig(b, wert, zusatz, warte) {
      clearTimeout(uhr); uhr = null; neueste = -1;
      if (!hat(o.bereiche, b) || !wertOk(wert, b)) { if (!(ziel && ziel.bereich === b)) return 0; }
      bereich = b;
      let platz = 0, e = null, satz = '';
      if (wertOk(wert, b)) {
        const l = liste(b); let k = 0;
        while (k < l.length && !besser(wert, l[k][0])) k++;
        if (k < PLAETZE) { l.splice(k, 0, [wert, '', zusatzOk(zusatz) ? zusatz : '']); sichern(b, l.slice(0, PLAETZE)); neueste = k; platz = k + 1; }
      }
      if (ziel && ziel.bereich === b && (!ziel.zusatz || ziel.zusatz === zusatz)) {
        e = besser(wert, ziel.wert) ? 1 : wert === ziel.wert ? 0 : Math.abs(wert - ziel.wert) <= ziel.wert * 0.15 ? -1 : -2;
        satz = zielText(e);
        if (e > 0) ziel = null;
      }
      if (!platz && !satz) return 0;
      const kopf = k => {
        if (satz) k.appendChild(el('h2', 'rk-ziel', satz));
        if (platz) k.appendChild(el(satz ? 'p' : 'h2', 'rk-platz', platz === 1 ? 'Neuer Rekord! Platz 1 in der Bestenliste.' : 'Platz ' + platz + ' in der Bestenliste!'));
        k.appendChild(el('p', 'rk-wert', wertText(wert, zusatz, b)));
      };
      const nr = neueste;
      uhr = setTimeout(() => {        // erst das Ergebnisbild des Spiels wirken lassen
        uhr = null;
        if (o.da && !o.da()) return;
        if (platz) return wer(n => { if (!n) return zu(); benennen(b, nr, n); zeigen(b, nr); }, '', kopf);
        const k = auf('karte', 'ziel-ende', zu); kopf(k); k.appendChild(reihe(knopf('rk-weiter', 'Weiter', zu)));
      }, warte || 1100);
      return platz;
    }
    function benennen(b, nr, n) { const l = liste(b); if (l[nr]) { l[nr][1] = n; sichern(b, l); } }

    // ---------- Liste ----------
    function zeigen(b, nr) {
      if (b && hat(o.bereiche, b)) bereich = b;
      const l = liste(bereich);
      neueste = nr === undefined ? -1 : nr;
      if (neueste >= 0) wahl = neueste; else if (!l[wahl] || b) wahl = l.length ? 0 : -1;
      const k = auf('seite', 'liste', () => { zu(); if (o.zurueck) o.zurueck(); });
      k.appendChild(el('h1', '', 'Bestenliste'));
      const reiter = o.gruppen ? Object.keys(gruppe(bereich).bereiche) : bereiche;
      if (o.alleGruppen) {
        const r = el('div', 'rk-bereiche'), nr = reiter.indexOf(bereich);
        o.gruppen.forEach((g, i) => { const t = el('button', '', g.titel, () => { const l = Object.keys(g.bereiche); zeigen(l[nr] || l[0]); }); t.setAttribute('data-gruppe', i); t.setAttribute('aria-pressed', String(g === gruppe(bereich))); r.appendChild(t); });
        k.appendChild(r);
      } else if (o.gruppen) k.appendChild(reiter.length > 1 ? stuecke(titelVon(bereich)) : woEl(bereich));
      if (reiter.length > 1) {
        const r = el('div', 'rk-bereiche');
        reiter.forEach(x => { const t = el('button', '', o.bereiche[x], () => zeigen(x)); t.setAttribute('data-bereich', x); t.setAttribute('aria-pressed', String(x === bereich)); r.appendChild(t); });
        k.appendChild(r);
      }
      const sp = el('div', 'rk-spalten'), ol = el('ol', 'rk-zeilen'), seite = el('div', 'rk-rechts');
      for (let i = 0; i < PLAETZE; i++) {
        const e = l[i], li = el('li'), z = el(e ? 'button' : 'div', 'rk-zeile' + (e ? '' : ' leer') + (i === neueste ? ' neu' : ''));
        z.appendChild(el('span', '', i + 1 + '.'));
        z.appendChild(e ? nameEl('span', e[1] ? 'rk-wer' : 'rk-wer ohne', e[1]) : el('span', '', '–'));
        z.appendChild(el('span', 'rk-was', e ? wertText(e[0], e[2]) : ''));
        if (e) { z.setAttribute('aria-pressed', String(i === wahl)); z.addEventListener('click', () => { wahl = i; Array.prototype.forEach.call(ol.querySelectorAll('button'), (q, j) => q.setAttribute('aria-pressed', String(j === wahl))); seiteMalen(); }); }
        li.appendChild(z); ol.appendChild(li);
      }
      function seiteMalen() {
        const e = l[wahl], b = bereich, nr = wahl; seite.textContent = '';
        if (o.startText) {
          if (o.hinweis) seite.appendChild(el('p', '', o.hinweis));
          seite.appendChild(knopf('rk-start', o.startText, () => { zu(); o.starten(b, ''); }));
        }
        if (!e) { seite.appendChild(el('p', 'rk-leer', 'Hier steht noch nichts. Spiel eine Runde!')); return; }
        const teil = knopf('rk-teilen', 'Schlag meinen Rekord', () => teilen(b, l[nr], meldung)), meldung = el('p', 'rk-meldung', '');
        teil.classList.add('teilen');
        const weg = knopf('rk-loeschen', 'Eintrag löschen', () => {
          if (!weg.sicher) { weg.sicher = true; weg.textContent = 'Wirklich löschen?'; weg.classList.add('warnt'); return; }
          const x = liste(b); x.splice(nr, 1); sichern(b, x); wahl = Math.min(nr, x.length - 1); zeigen();
        }, true);
        const wen = el('p', 'rk-gewaehlt'); wen.appendChild(el('span', '', nr + 1 + '. ')); wen.appendChild(nameEl('b', '', e[1]));
        seite.appendChild(wen); seite.appendChild(teil); seite.appendChild(el('p', 'rk-klein', 'Schick den Link an jemanden, der es auch versuchen soll.')); seite.appendChild(meldung);
        const info = el('a', 'rk-info', 'Das passiert mit deinen Daten', x => { x.preventDefault(); datenZeigen(); }); info.id = 'rk-info'; info.href = DATEN + '#spielstaende'; seite.appendChild(info);
        const aendern = knopf('rk-aendern', 'Name ändern', () => wer(n => { if (n !== null) benennen(b, nr, n); zeigen(); wahl = nr; }, e[1], q => q.appendChild(el('p', 'rk-wert', wertText(e[0], e[2])))), true);
        [aendern, weg].forEach(x => x.classList.add('rk-schmal')); seite.appendChild(reihe(aendern, weg));
      }
      seiteMalen(); sp.appendChild(ol); sp.appendChild(seite); k.appendChild(sp);
      Array.prototype.forEach.call(k.querySelectorAll('.rk-bereiche [aria-pressed=true]'), akt => { if (akt.parentNode.scrollWidth > akt.parentNode.clientWidth) akt.parentNode.scrollLeft = akt.offsetLeft - 20; });
    }

    function namenZeigen(danach) {
      const k = auf('seite', 'namen', danach), da = namen();
      k.appendChild(el('h1', '', 'Namen löschen'));
      k.appendChild(el('p', '', da.length ? 'Tippe auf einen Namen. Die Ergebnisse bleiben stehen, nur ohne Namen.' : 'Es ist kein Name gespeichert.'));
      const r = el('div', 'rk-namen');
      da.forEach(n => {
        const b = nameEl('button', 'rk-name', n, () => {
          if (!b.sicher) { Array.prototype.forEach.call(r.children, x => { x.sicher = false; x.classList.remove('warnt'); }); b.sicher = true; b.classList.add('warnt'); frage.hidden = false; return; }
          nameLoeschen(n); namenZeigen(danach);
        });
        r.appendChild(b);
      });
      const frage = el('p', 'rk-meldung', 'Zum Löschen noch einmal tippen.'); frage.hidden = true;
      k.appendChild(r); k.appendChild(frage);
    }

    // ---------- Verschicken ----------
    function teilen(b, e, meldung) {
      const adresse = link(b, e), text = t('Schlag meinen Rekord!') + ' ' + t(o.titel) + ', ' + woText(b) + ': ' + t(o.text(e[0], b));
      const kopiert = () => { meldung.textContent = 'Der Link ist kopiert. Füge ihn in eine Nachricht ein.'; };
      const kopieren = () => {
        const alt = () => {
          const f = el('textarea', 'rk-kopie'); f.value = text + '\n' + adresse; f.readOnly = true; schirm.appendChild(f);
          f.select(); f.setSelectionRange(0, 9999); let gut = false; try { gut = document.execCommand('copy'); } catch (x) { /* dann zum Abschreiben zeigen */ }
          f.remove(); if (gut) kopiert(); else meldung.textContent = 'Das Kopieren hat nicht geklappt.';
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text + '\n' + adresse).then(kopiert, alt); else alt();
      };
      if (!navigator.share) return kopieren();
      navigator.share({ text: text, url: adresse }).catch(x => { if (!x || x.name !== 'AbortError') kopieren(); });
    }

    // ---------- Herausforderung ----------
    function bereit() {
      if (!ziel) return false;
      const k = auf('karte', 'ziel', () => { ziel = null; zu(); });
      k.appendChild(el('h2', 'rk-ziel', ziel.name ? ziel.name + ' fordert dich heraus!' : 'Jemand fordert dich heraus!'));
      k.appendChild(woEl(ziel.bereich));
      k.appendChild(el('p', 'rk-wert', wertText(ziel.wert, ziel.zusatz, ziel.bereich)));
      k.appendChild(el('p', 'rk-frage', o.frage ? o.frage : o.wenigerIstBesser ? 'Bist du schneller?' : 'Schaffst du mehr?'));
      k.appendChild(reihe(knopf('rk-los', 'Start', () => { const z = ziel; zu(); o.starten(z.bereich, z.zusatz); }), knopf('rk-nein', 'Nein danke', () => zurueckZu(), true)));
      return true;
    }
    return { bereit: bereit, fertig: fertig, zeigen: zeigen, zu: zu, liste: liste, offen: () => !schirm.hidden, ziel: () => ziel };
  }
  window.Rekorde = { neu: neu, namen: namen, namenVorgeben: l => { if (!lies(ALLE)) merke(ALLE, l.slice(0, NAMEN)); } };
})();
