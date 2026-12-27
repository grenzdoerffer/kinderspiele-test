// Testseite der Verbindungsprobe: Bildschirme, Zifferntasten, Gruppe, Punkte, Messen. Alles bleibt auf dem Gerät.
'use strict';
(() => {
  const TEXTE = {
    vermittlung: 'Die Vermittlung ist nicht erreichbar.',
    code: 'Diesen Code gibt es nicht oder er ist abgelaufen.',
    gesperrt: 'Zu viele falsche Codes. Bitte 10 Minuten warten.',
    direkt: 'Code gefunden, aber die Geräte erreichen sich nicht direkt.',
    verloren: 'Verbindung verloren.',
  };
  const MESSDAUER = 30000, NACHLAUF = 1000, TAKT = 1000 / 30, GERAETE = 4;
  const $ = id => document.getElementById(id);
  const SCHIRME = ['start-schirm', 'code-schirm', 'eingabe-schirm', 'spiel-schirm'];

  let v = null, schirm = 'start-schirm', eingabe = '', suche = false, codeUhr = 0;
  const weg = new Set();   // Nummern der Geräte, die weg sind
  const START = { 1: [0.3, 0.3], 2: [0.7, 0.3], 3: [0.3, 0.7], 4: [0.7, 0.7] };
  const ichWeg = () => Array.from(weg).sort().map(n => 'Gerät ' + n + ' ist weg.').join(' ');

  function zeige(id) {
    schirm = id;
    for (const s of SCHIRME) $(s).hidden = s !== id;
  }
  function melde(text, id) { $(id || schirm).querySelector('.meldung').textContent = text; }

  function schluss() {
    if (v) v.schliessen();
    v = null;
    suche = false;
    clearInterval(codeUhr);
    spielEnde();
  }
  function zumStart() {
    schluss();
    zeige('start-schirm');
  }

  function neueVerbindung() {
    schluss();
    weg.clear();
    const meine = Verbindung.neu({
      hoechstens: GERAETE,
      beiCode: (code, sekunden) => {
        if (v !== meine) return;
        $('code-zahl').textContent = code;
        const ende = Date.now() + sekunden * 1000;
        const zeit = () => {
          const rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000));
          $('code-text').textContent = 'Gib ihn auf den anderen Geräten ein. Noch ' + Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
        };
        zeit();
        codeUhr = setInterval(zeit, 500);
      },
      beiCodeZu: grund => {
        if (v !== meine) return;
        clearInterval(codeUhr);
        $('code-zahl').textContent = '';
        $('code-text').textContent = grund === 'voll' ? 'Die Gruppe ist voll.' : 'Der Code gilt nicht mehr.';
      },
      beiVerbunden: () => { if (v === meine) gruppeGast(); },
      beiTeilnehmer: nummern => {
        if (v !== meine) return;
        for (const n of nummern) weg.delete(n);
        zeigeListe(nummern);
        if (schirm === 'spiel-schirm') spielListe();
        einzelZeigen();
      },
      beiDazu: () => { if (v === meine && schirm === 'code-schirm') melde(ichWeg()); },
      beiWeg: n => {
        if (v !== meine) return;
        weg.add(n);
        melde(ichWeg());
      },
      beiLos: () => { if (v === meine) spielStart(); },
      beiNachricht: (m, von) => { if (v === meine) nachricht(m, von); },
      beiFehlversuch: art => { if (v === meine && schirm === 'code-schirm') melde(TEXTE[art]); },
      beiFehler: art => {
        if (v !== meine) return;
        suche = false;
        clearInterval(codeUhr);
        if (schirm === 'spiel-schirm') {
          spielStopp();
          $('stand').textContent = '';
          $('messen-knopf').disabled = true;
        } else if (schirm === 'code-schirm') {
          const erstes = meine.nummer() === 1;
          $('code-zahl').textContent = '';
          $('code-text').textContent = '';
          $('du').textContent = '';
          $('liste').textContent = '';
          $('warte-text').hidden = true;
          $('los-knopf').hidden = true;
          $('neu-knopf').hidden = !erstes;
        } else {
          eingabe = '';
          $('verbinden-knopf').textContent = 'Verbinden';
          zeigeEingabe();
        }
        melde(TEXTE[art]);
        einzelZeigen();
      },
    });
    v = meine;
    return meine;
  }

  // ---------- Gruppe ----------
  function zeigeListe(nummern) {
    const ich = v.nummer();
    $('du').textContent = 'Du bist Gerät ' + ich + '.';
    $('liste').textContent = '';
    for (const n of nummern) {
      const li = document.createElement('li');
      li.className = 'nr' + n;
      li.textContent = 'Gerät ' + n + (n === ich ? ' (du)' : '');
      $('liste').appendChild(li);
    }
    if (ich === 1) $('los-knopf').disabled = nummern.length < 2;
  }
  function gruppeGast() {
    suche = false;
    $('verbinden-knopf').textContent = 'Verbinden';
    zeige('code-schirm');
    melde('');
    $('gruppe-titel').textContent = 'Verbunden';
    $('code-zahl').textContent = '';
    $('code-text').textContent = '';
    $('warte-text').hidden = false;
    $('los-knopf').hidden = true;
    $('neu-knopf').hidden = true;
  }

  // ---------- Code erstellen ----------
  function erstellen() {
    const meine = neueVerbindung();
    zeige('code-schirm');
    melde('');
    $('gruppe-titel').textContent = 'Dein Code';
    $('neu-knopf').hidden = true;
    $('warte-text').hidden = true;
    $('los-knopf').hidden = false;
    $('los-knopf').disabled = true;
    $('du').textContent = '';
    $('liste').textContent = '';
    $('code-zahl').textContent = '····';
    $('code-text').textContent = 'Einen Moment …';
    meine.einladen();
  }

  // ---------- Code eingeben ----------
  function zeigeEingabe() {
    $('eingabe-zahl').textContent = (eingabe + '····').slice(0, 4);
    $('verbinden-knopf').disabled = eingabe.length !== 4 || suche;
  }
  function eingeben() {
    schluss();
    eingabe = '';
    zeige('eingabe-schirm');
    melde('');
    zeigeEingabe();
  }
  function taste(t) {
    if (suche) return;
    if (t === 'weg') eingabe = eingabe.slice(0, -1);
    else if (eingabe.length < 4) eingabe += t;
    melde('');
    zeigeEingabe();
  }
  function verbinden() {
    if (eingabe.length !== 4 || suche) return;
    const meine = neueVerbindung();
    suche = true;
    zeigeEingabe();
    melde('');
    $('verbinden-knopf').textContent = 'Verbinde …';
    meine.beitreten(eingabe);
  }

  for (const t of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'weg']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.t = t;
    b.textContent = t === 'weg' ? '⌫' : t;
    if (t === 'weg') b.setAttribute('aria-label', 'Löschen');
    b.addEventListener('click', () => taste(t));
    $('tasten').appendChild(b);
  }

  // ---------- Punkte ----------
  // Lage als Anteil am quadratischen Feld, damit sie auf jedem Gerät passt. Jedes Gerät bewegt nur seinen Punkt.
  let ich = 0, finger = null, nr = 0, sendeUhr = 0, messung = null;
  const punkte = new Map();   // Nummer -> {x, y, letzteNr, el}

  function zeichne(p) {
    p.el.style.left = p.x * 100 + '%';
    p.el.style.top = p.y * 100 + '%';
  }
  // Für jeden Teilnehmer ein Punkt, für Weggegangene keiner.
  function spielListe() {
    const nummern = v.teilnehmer();
    for (const [n, p] of punkte) if (nummern.indexOf(n) < 0) { p.el.remove(); punkte.delete(n); }
    for (const n of nummern) {
      if (punkte.has(n)) continue;
      const el = document.createElement('div');
      el.className = 'punkt nr' + n + (n === ich ? ' ich' : '');
      el.dataset.nr = n;
      el.textContent = n;
      $('feld').appendChild(el);
      punkte.set(n, { x: START[n][0], y: START[n][1], letzteNr: -1, el });
      zeichne(punkte.get(n));
    }
    $('stand').textContent = 'Du bist Gerät ' + ich + '. Zieh deinen Punkt.';
    if (!messung) $('messen-knopf').disabled = nummern.length < 2;
  }
  function ziehe(e) {
    const r = $('feld').getBoundingClientRect(), p = punkte.get(ich);
    p.x = Math.min(1, Math.max(0, (e.clientX - r.left - 3) / (r.width - 6)));
    p.y = Math.min(1, Math.max(0, (e.clientY - r.top - 3) / (r.height - 6)));
    zeichne(p);
  }
  $('feld').addEventListener('pointerdown', e => {
    if (!sendeUhr || finger !== null) return;
    e.preventDefault();
    finger = e.pointerId;
    try { $('feld').setPointerCapture(finger); } catch (f) { /* ohne Fang geht es auch */ }
    ziehe(e);
  });
  $('feld').addEventListener('pointermove', e => { if (e.pointerId === finger && sendeUhr) ziehe(e); });
  for (const art of ['pointerup', 'pointercancel']) $('feld').addEventListener(art, e => { if (e.pointerId === finger) finger = null; });

  function spielStart() {
    clearInterval(codeUhr);
    ich = v.nummer();
    finger = null; nr = 0;
    punkte.clear();
    $('feld').textContent = '';
    zeige('spiel-schirm');
    melde(ichWeg());
    $('ergebnis').hidden = true;
    $('messen-knopf').textContent = 'Messen';
    spielListe();
    sendeUhr = setInterval(sende, TAKT);
    einzelZeigen();
  }
  function spielStopp() {
    clearInterval(sendeUhr);
    sendeUhr = 0;
    finger = null;
    if (messung) { clearTimeout(messung.uhr); clearInterval(messung.anzeige); messung = null; }
    $('messen-knopf').textContent = 'Messen';
  }
  function spielEnde() {
    spielStopp();
    $('verbinden-knopf').textContent = 'Verbinden';
  }

  function sende() {
    if (!v) return;
    const jetzt = performance.now(), p = punkte.get(ich);
    if (messung && jetzt < messung.ende) messung.gesendet.set(nr, jetzt);
    v.senden({ s: nr++, x: p.x, y: p.y });
  }

  // Messwerte je anderem Gerät.
  function messGeraet(n) {
    if (!messung.geraete.has(n)) messung.geraete.set(n, { zeiten: [], beantwortet: new Set(), ankunft: [] });
    return messung.geraete.get(n);
  }

  function nachricht(m, von) {
    if (m.messen) return messStart();
    if ('r' in m) {                                   // Echo auf eine eigene Nachricht
      if (messung && messung.gesendet.has(m.r)) {
        const g = messGeraet(von);
        if (!g.beantwortet.has(m.r)) {
          g.beantwortet.add(m.r);
          g.zeiten.push(performance.now() - messung.gesendet.get(m.r));
        }
      }
      return;
    }
    v.senden({ r: m.s }, von);
    if (messung) {
      const jetzt = performance.now();
      if (jetzt < messung.ende) messGeraet(von).ankunft.push([jetzt, m.s]);
    }
    const p = punkte.get(von);
    if (!p || von === ich || m.s <= p.letzteNr) return;   // veraltet, der Punkt geht nicht zurück
    p.letzteNr = m.s;
    p.x = m.x; p.y = m.y;
    zeichne(p);
  }

  // ---------- Messen ----------
  function messStart() {
    if (messung || !sendeUhr) return;
    const start = performance.now();
    messung = { start, ende: start + MESSDAUER, gesendet: new Map(), geraete: new Map(), uhr: 0, anzeige: 0 };
    $('ergebnis').hidden = true;
    $('messen-knopf').disabled = true;
    const zeige1 = () => { $('messen-knopf').textContent = 'Messe … ' + Math.max(0, Math.ceil((messung.ende - performance.now()) / 1000)) + ' s'; };
    zeige1();
    messung.anzeige = setInterval(zeige1, 250);
    messung.uhr = setTimeout(messEnde, MESSDAUER + NACHLAUF);
  }

  function messEnde() {
    const m = messung;
    messung = null;
    clearInterval(m.anzeige);
    const andere = v.teilnehmer().filter(n => n !== ich);
    $('messen-knopf').disabled = !andere.length;
    $('messen-knopf').textContent = 'Messen';
    if (andere.length) zeigeErgebnis(andere.map(n => [n, werte(m, m.geraete.get(n) || { zeiten: [], ankunft: [] })]));
  }

  function werte(m, g) {
    const z = g.zeiten.sort((a, b) => a - b), n = z.length;
    const mitte = n ? (z[Math.floor((n - 1) / 2)] + z[Math.floor(n / 2)]) / 2 : null;
    const p95 = n ? z[Math.ceil(n * 0.95) - 1] : null;
    let luecke = 0, vorher = m.start, erste = Infinity, letzte = -Infinity;
    const da = new Set();
    for (const [t, s] of g.ankunft) {
      luecke = Math.max(luecke, t - vorher);
      vorher = t;
      da.add(s);
      erste = Math.min(erste, s);
      letzte = Math.max(letzte, s);
    }
    luecke = Math.max(luecke, m.ende - vorher);
    const verloren = da.size ? (1 - da.size / (letzte - erste + 1)) * 100 : 100;
    const urteil = mitte !== null && mitte <= 60 && luecke <= 250 ? 'Gut'
      : mitte !== null && mitte <= 150 && luecke <= 500 ? 'Geht noch' : 'Zu langsam';
    return { mitte, p95, luecke, verloren, urteil };
  }

  // Eine Spalte je anderem Gerät.
  function zeigeErgebnis(spalten) {
    const ms = w => w === null ? '–' : Math.round(w) + ' ms';
    const tabelle = document.createElement('table');
    const kopf = tabelle.createTHead().insertRow();
    kopf.appendChild(document.createElement('th')).textContent = 'Zu';
    for (const [n] of spalten) {
      const th = kopf.appendChild(document.createElement('th'));
      th.textContent = 'Gerät ' + n;
      if (ich !== 1 && n !== 1) th.appendChild(document.createElement('small')).textContent = 'über 1';
    }
    const rumpf = tabelle.createTBody();
    for (const [name, wert] of [
      ['Bewertung', e => e.urteil],
      ['Hin und zurück, mittel', e => ms(e.mitte)],
      ['95 % liegen unter', e => ms(e.p95)],
      ['Längste Lücke', e => ms(e.luecke)],
      ['Verlorene Nachrichten', e => e.verloren.toFixed(1).replace('.', ',') + ' %'],
    ]) {
      const zeile = rumpf.insertRow();
      if (name === 'Bewertung') zeile.className = 'urteil';
      zeile.insertCell().textContent = name;
      for (const [, e] of spalten) zeile.insertCell().textContent = wert(e);
    }
    $('ergebnis').textContent = '';
    $('ergebnis').appendChild(tabelle);
    $('ergebnis').hidden = false;
    $('ergebnis').scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !messung) return;
    clearTimeout(messung.uhr);
    clearInterval(messung.anzeige);
    messung = null;
    $('messen-knopf').disabled = false;
    $('messen-knopf').textContent = 'Messen';
    melde('Messung abgebrochen: Die Seite war im Hintergrund.', 'spiel-schirm');
  });

  // ---------- Einzelheiten ----------
  function browser() {
    const u = navigator.userAgent;
    const geraet = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad'
      : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Macintosh/.test(u) ? 'Mac' : 'anderes';
    const t = u.match(/(Edg|EdgA|EdgiOS|SamsungBrowser|CriOS|FxiOS|Firefox|Chrome)\/(\d+)/) || u.match(/(Version)\/([\d.]+)/);
    const namen = { Edg: 'Edge', EdgA: 'Edge', EdgiOS: 'Edge', SamsungBrowser: 'Samsung Internet', CriOS: 'Chrome', FxiOS: 'Firefox', Version: 'Safari' };
    return (t ? (namen[t[1]] || t[1]) + ' ' + t[2] : 'Safari (als App)') + ', ' + geraet;
  }
  const alsApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  let einzelText = '';
  function einzelZeigen() {
    if (!$('einzelheiten').open) return;
    const d = v ? v.einzelheiten() : null;
    const adr = a => a.anzahl ? a.anzahl + ': ' + a.arten.join('; ') : '0';
    const zeilen = [['Browser', browser()], ['Geöffnet als', alsApp() ? 'App' : 'Browserfenster']];
    if (d && d.nummer) zeilen.push(['Eigene Nummer', 'Gerät ' + d.nummer]);
    for (const g of d ? d.verbindungen : []) {
      const zu = ' (Gerät ' + g.nummer + ')';
      zeilen.push(['Verbindung' + zu, g.verbindung + ' (ICE: ' + g.ice + ', Kanäle: ' + g.kanaele + ')'],
        ['Eigene Adressen' + zu, adr(g.eigene)], ['Adressen des anderen Geräts' + zu, adr(g.andere)]);
    }
    if (!d || !d.verbindungen.length) zeilen.push(['Verbindung', 'noch keine']);
    const neu = JSON.stringify(zeilen);
    if (neu === einzelText) return;
    einzelText = neu;
    $('einzel-liste').textContent = '';
    for (const [name, wert] of zeilen) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = name;
      dd.textContent = wert;
      $('einzel-liste').append(dt, dd);
    }
  }
  $('einzelheiten').addEventListener('toggle', einzelZeigen);
  setInterval(einzelZeigen, 500);

  // ---------- Knöpfe und Tastatur ----------
  $('erstellen-knopf').addEventListener('click', erstellen);
  $('neu-knopf').addEventListener('click', erstellen);
  $('los-knopf').addEventListener('click', () => { if (v) v.los(); });
  $('eingeben-knopf').addEventListener('click', eingeben);
  $('verbinden-knopf').addEventListener('click', verbinden);
  $('messen-knopf').addEventListener('click', () => {
    if (!v || messung) return;
    melde('');
    v.sendenSicher({ messen: 1 });
    messStart();
  });
  document.querySelectorAll('button.zurueck-knopf').forEach(k => k.addEventListener('click', zumStart));
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && schirm !== 'start-schirm') return zumStart();
    if (schirm !== 'eingabe-schirm') return;
    if (/^[0-9]$/.test(e.key)) taste(e.key);
    else if (e.key === 'Backspace') taste('weg');
    else if (e.key === 'Enter') { e.preventDefault(); verbinden(); }
  });
  // Seite wird verlassen: Code auf der Vermittlung gleich löschen.
  window.addEventListener('pagehide', () => { if (v) zumStart(); });
})();
