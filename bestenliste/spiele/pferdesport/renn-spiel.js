// Oberfläche vom Galopprennen und vom Hindernisrennen (dieselben Regeln mit Hürden, nur aus dem Sattel): Startbild, Zählen, Rennen mit drei Knöpfen, Anzeige, Ergebnis.
// Allein rechnet dieses Gerät selbst (st), zu zweit kommt st aus renn-duell.js; den Ablauf dafür macht renn-zuzweit.js (duo).
(function () {
  'use strict';
  const R = window.Renn, D = window.RennDaten, Seite = window.RennBild, Sattel = window.RennSattel, B = window.RennBilder, Ton = window.Ton, Sport = window.Sport, Duell = window.RennDuell;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=202701011427';
  const VOR = 'kinderspiele.pferdesport.galopp.', HVOR = 'kinderspiele.pferdesport.hindernis.';

  function lesen(k) { try { return localStorage.getItem(VOR + k); } catch (e) { return null; } }
  function hlesen(k) { try { return localStorage.getItem(HVOR + k); } catch (e) { return null; } }
  function merken(k, w, hindernis) { try { localStorage.setItem((hindernis ? HVOR : VOR) + k, w); } catch (e) { /* ignorieren */ } }
  const finde = function (liste, id) { return liste.filter(function (e) { return e.id === id; })[0] || liste[0]; };
  const vonOben = function (id) { return id === 'seite' || !!finde(D.ORTE, id).bahn; };      // Ansicht schräg von oben
  const wahl = { pferd: finde(D.PFERDE, lesen('pferd')), trikot: finde(D.TRIKOTS, lesen('trikot')), ort: finde(D.ORTE, lesen('ort')), stufe: 'mittel', duoStufe: 'leicht', duoArt: lesen('zuzweit.art') === 'hindernis' ? 'hindernis' : 'galopp',
    hOrt: finde(D.ORTE.filter(function (o) { return !vonOben(o.id); }), hlesen('ort')), hStufe: R.HUERDEN[hlesen('stufe')] ? hlesen('stufe') : 'leicht' };
  const hin = function () { return duo && duo.an() ? duo.hindernis() : Sport.hindernis(); }, ortId = function () { return hin() ? wahl.hOrt.id : duo && duo.an() ? duo.ort() || (wahl.ort.bahn ? 'seite' : wahl.ort.id) : wahl.ort.id; };
  const kennt = function (stufen, id) { return stufen.some(function (s) { return s[0] === id; }); };
  if (kennt(R.ALLEIN, lesen('stufe'))) wahl.stufe = lesen('stufe');
  if (kennt(R.ZU_ZWEIT, lesen('zuzweit.stufe'))) wahl.duoStufe = lesen('zuzweit.stufe');
  // rekord2: seit die Pferde frei laufen und die Bahn länger und breiter ist. Die alten Werte unter "rekord." bleiben liegen, zählen aber nicht mit.
  const bahn = function () { return hin() ? undefined : finde(D.ORTE, ortId()).bahn; };           // echte Bahnen haben eigene Rekorde
  const rekordName = function (stufe, hindernis) { return 'rekord2.' + (!hindernis && bahn() ? bahn() + '.' : '') + stufe; };
  function rekord(stufe, hindernis) {
    try { const r = JSON.parse((hindernis ? hlesen : lesen)(rekordName(stufe, hindernis))); return r && typeof r.platz === 'number' && typeof r.zeit === 'number' ? r : null; } catch (e) { return null; }
  }
  function zeitText(s) {
    const z = Math.round(s * 100);
    return Math.floor(z / 6000) + ':' + String(Math.floor(z / 100) % 60).padStart(2, '0') + ',' + String(z % 100).padStart(2, '0');
  }
  const rgb = function (f) { return 'rgb(' + f.join(',') + ')'; };

  const canvas = $('rennbahn'), c = canvas.getContext('2d', { alpha: false });
  let Bild = Seite;                                // Zeichnung: Sattel (renn-sattel.js) oder schräg von oben (renn-bild.js), gleiche Aufrufe
  const imSattel = function () { return Bild === Sattel; };
  let M = null, L = null, dpr = 1, hochkant = false;
  let st = null, paare = null, phase = 'start';   // start | laden | zaehlen | lauf | ziel | ergebnis
  let rest = 0, letzte = 0, uhr = 0, zaehler = 0, zielIn = 0, ladeNr = 0;
  let duo = null, duell = null, angehalten = false, zaehlStand = -1, vorlauf = 0, gemeldet = {};
  let hufStelle = 0, feldUhr = 0, punkte = [], gezeigt = {}, lageInfo = null;
  let zuschau = -1;                                // zu zweit ausgeschieden: diesem Pferd sieht man zu

  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = canvas.getBoundingClientRect();
    if (!k.width || !k.height) return;
    const b = Math.round(k.width * dpr), h = Math.round(k.height * dpr);
    if (canvas.width !== b || canvas.height !== h) { canvas.width = b; canvas.height = h; }
    M = Bild.masse(k.width, k.height);
    L = Bild.landschaft(M);
  }
  function zeichnen() {
    if (!st || !M) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    lageInfo = Bild.zeichnen(c, M, L, st, phase === 'zaehlen' || st.ende ? 0 : rest, uhr, duell && duell.versatz, zuschau);
  }

  function meldung(text, art) {
    const m = $('meldung');
    m.className = ''; m.textContent = text;
    void m.offsetWidth;                              // Animation neu starten
    m.className = 'an ' + (art || '');
  }

  // ---------- Anzeige ----------
  function setze(id, wert, wie) { if (gezeigt[id] !== wert) { gezeigt[id] = wert; wie($(id), wert); } }
  const text = function (el, w) { el.textContent = w; };
  function anzeigen() {
    if (!gemeldet.sieger && (phase === 'lauf' || phase === 'ziel') && st.pferde.some(function (p) { return p.zeit !== null; })) { gemeldet.sieger = true; Ton.siegerjubel(); }   // egal wer gewinnt
    const ich = st.pferde[zuschau >= 0 ? zuschau : st.ich];
    setze('r-platz', R.platz(st), text);
    setze('r-rest', Math.max(0, Math.ceil(st.strecke.laenge - ich.x)), text);
    setze('kraft-fuell', Math.round(st.kraft * 200) / 2, function (el, w) { el.style.width = w + '%'; });
    setze('kraft', st.leer ? 'muede' : st.kraft < 0.3 ? 'knapp' : st.kraft < 0.55 ? 'halb' : 'voll', function (el, w) { el.className = 'nur-ich ' + w; });
    setze('kraft-wort', st.leer ? 'Müde!' : 'Kraft', text);
    setze('wind', !!st.wind && phase === 'lauf', function (el, w) { el.hidden = !w; });
    if (st.huerden.length) absprungZeigen(st.pferde[st.ich]);
    if (phase === 'lauf') st.strecke.stellen.forEach(function (b, i) {            // kurz vor jedem Bogen, beim ersten mit Erklärung
      if (gemeldet['bogen' + i] || ich.x < b[0] - 32 || ich.x > b[1]) return;
      gemeldet['bogen' + i] = true;
      hinweis(((b[2] || st.richtung) < 0 ? 'Linksbogen' : 'Rechtsbogen') + (i ? '!' : ': Innen ist der Weg kürzer!'), i ? 1300 : 2400);
    });
    st.pferde.forEach(function (p, i) { punkte[i].style.left = (Math.max(0, Math.min(1, p.x / st.strecke.laenge)) * 100).toFixed(2) + '%'; });
  }

  // Auf "Leicht" zählen Kreis und Töne die letzten Galoppsprünge bis zum Absprung, dann leuchtet der Knopf.
  let gezaehlt = 9;
  function absprungZeigen(ich) {
    const h = R.naechste(st, ich), z = h ? (h.rest - 0.5) / Sattel.SPRUNGWEITE : 99, an = st.stufe === 'leicht' && !ich.sprung && !ich.raus && !(ich.halt > 0) && phase === 'lauf' && z <= 3.02 && z > -0.45;
    setze('zaehler', an, function (el, w) { el.style.opacity = w ? 1 : 0; });
    const k = an ? Math.max(0, Math.ceil(z - 0.02)) : 9;
    sprungKnopf.classList.toggle('jetzt', k === 0);
    if (!an) { gezaehlt = 9; return; }
    setze('zaehler-zahl', k || 'Hopp', function (el, w) { el.textContent = w; el.classList.toggle('hopp', w === 'Hopp'); });
    $('zaehler-ring').style.transform = 'scale(' + (1 + Math.max(0, z) * 0.4).toFixed(3) + ')';
    if (k !== gezaehlt) { gezaehlt = k; Ton.note(0, k ? 880 : 1320, k ? 0.09 : 0.16, 0.14, 'square'); }
  }

  // ---------- Ablauf ----------
  function aussehen() {
    const r = R.zufall(Math.floor(Math.random() * 1e9));
    const misch = function (l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
    const pferde = misch(D.PFERDE.filter(function (p) { return p !== wahl.pferd; }));
    const trikots = misch(D.TRIKOTS.filter(function (t) { return t !== wahl.trikot; }));
    return [{ pferd: wahl.pferd, trikot: wahl.trikot }].concat(pferde.map(function (p, i) { return { pferd: p, trikot: trikots[i] }; }));
  }

  function los() {
    if (phase === 'laden') return;
    if (duo.an()) { Ton.wecken(); if (phase === 'ergebnis') duo.nochmal(); else duo.starten(); return; }
    laden(aussehen(), starten);
  }
  let ladebild = null;
  function laden(neuePaare, dann) {
    Ton.wecken(); Ton.publikumLaden(); Ton.jubelAus(); knoepfeZeigen(false);
    phase = 'laden'; st = null; duell = null; angehalten = false; Sport.pause.spielt(false);
    const nr = ++ladeNr;
    paare = neuePaare;
    ansichtSetzen();
    $('renn-lade').classList.add('still');
    if (ladebild) ladebild.weg();
    ladebild = window.Ladebild.eibrot({ saetze: ['Die Pferde tuscheln über dich.', 'Das Pferd kaut noch zu Ende.', 'Hufe putzen, alle vier.', 'Noch schnell eine Möhre.', 'Eins steht noch falsch herum.', 'Die Bahn wird frisch geharkt.'],
      ort: $('renn-lade'), vor: $('renn-lade').firstChild, anteil: imSattel() ? Sattel.anteil : B.anteil });
    Sport.zeigen(''); $('renn-ergebnis').hidden = true; $('renn-leiste').hidden = true;
    $('renn-lade').hidden = false; canvas.hidden = false;
    groesse();
    (imSattel() ? Sattel.bereit(paare, ortId(), duo.an() && !duo.erster() ? 1 : 0, hin()) : B.bereit(paare, M.s * dpr * 1.08 / D.pixelJeMeter, bahn() && R.BAHNEN[bahn()].kulisse)).then(function () {
      if (nr !== ladeNr) return;
      if (duo.an()) ladebild.text('Gleich geht es los ...');
      dann();
    }, function () {
      if (nr !== ladeNr) return;
      ladebild.weg(); $('renn-lade').classList.remove('still');
      $('renn-lade-text').textContent = 'Die Bilder konnten nicht geladen werden. Tippe auf „Zurück“.';
    });
  }

  // Ansicht nach der Ortswahl; die Bilder der anderen Ansicht werden freigegeben. Im Sattel lenkt man mit links und rechts, von oben mit hoch und runter.
  function ansichtSetzen() {
    Bild = vonOben(ortId()) ? Seite : Sattel;
    if (imSattel()) { B.freigeben(); Seite.freigeben(); } else Sattel.freigeben();
    $('spiel').classList.toggle('sattel', imSattel());
    $('spiel').classList.toggle('hindernis', hin());
    hoch.textContent = imSattel() ? '◀' : '▲'; runter.textContent = imSattel() ? '▶' : '▼';
  }

  // neuesDuell: nur zu zweit
  function starten(neuesDuell) {
    duell = neuesDuell || null;
    st = duell ? duell.schau() : hin() ? R.neu(wahl.hStufe, Math.floor(Math.random() * 1e9), 1, 0, true) : R.neu(wahl.stufe, Math.floor(Math.random() * 1e9), 1, 0, false, bahn());
    if (ladebild) ladebild.weg(); $('renn-lade').hidden = true;
    gemeldet = {}; zaehlStand = -1; vorlauf = 0; angehalten = false;
    Sport.pauseText(''); Sport.pause.spielt(true);
    zuschauen(-1);
    if (duell && st.huerden.length) hinweis(R.SPRUNG.NEU[st.stufe] ? 'Wer zweimal nicht springt, scheidet aus!' : 'Wer eine Hürde nicht springt, scheidet aus!', 3400);
    phase = 'zaehlen'; gelenkt = 0; rest = 0; zaehler = 0; zielIn = 0; hufStelle = 0; feldUhr = 0; gezeigt = {};
    const leiste = $('strecke');
    leiste.textContent = '';
    st.strecke.stellen.forEach(function (b) { const u = document.createElement('u'); u.style.left = (b[0] / st.strecke.laenge * 100) + '%'; u.style.width = ((b[1] - b[0]) / st.strecke.laenge * 100) + '%'; leiste.appendChild(u); });
    st.huerden.forEach(function (x) { const h = document.createElement('b'); h.style.left = (x / st.strecke.laenge * 100).toFixed(2) + '%'; leiste.appendChild(h); });
    punkte = paare.map(function (p, i) {
      const s = document.createElement('i');
      s.style.background = rgb(p.trikot.farbe);
      if (i === st.ich) s.className = 'ich';
      else if (st.pferde[i].mensch) s.className = 'anderes';
      leiste.appendChild(s);
      return s;
    });
    $('renn-leiste').hidden = false; knoepfeZeigen(true);
    $('meldung').className = ''; $('meldung').textContent = '';
    groesse(); anzeigen(); zeichnen(); schleife();
  }

  function zuschauen(nr) { zuschau = nr; $('spiel').classList.toggle('zuschau', nr >= 0); }

  // "Zurück" aus Rennen, Laden und Ergebnis
  function zurueck() { if (duo.an()) duo.zurueck(); else zumStart(); }
  function vomStart() { if (duo.an()) duo.zurueck(); else if (Sport.seite() === 'wahl') Sport.zeigen('ort'); else if (Sport.seite() === 'ort') Sport.zeigen('haupt'); else window.location.href = MENUE; }
  function zumStart() {
    st = null; duell = null; angehalten = false; phase = 'start'; ladeNr++; Sport.pause.spielt(false);
    Ton.jubelAus(); knoepfeZeigen(false);
    canvas.hidden = true;
    if (ladebild) ladebild.weg(); $('renn-lade').hidden = true; $('renn-ergebnis').hidden = true; $('renn-leiste').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    Sport.zeigen('ort');
    startZeigen();
  }

  function fertig() {
    if (duell) { st = duell.endstand(); duo.fertig(); }
    while (!st.ende) R.schritt(st);                // die Nachzügler zu Ende rechnen
    st.ereignisse.length = 0;
    phase = 'ergebnis'; knoepfeZeigen(false); Sport.pause.spielt(false);
    const ich = st.pferde[st.ich], platz = R.platz(st), sterne = R.sterne(platz), krone = R.krone(st);
    const erg = { platz: platz, zeit: ich.zeit }, huerden = st.huerden.length > 0, alt = rekord(st.stufe, huerden), raus = !!ich.raus, neuer = !duell && !raus && R.besser(erg, alt);
    if (neuer) merken(rekordName(st.stufe, huerden), JSON.stringify(erg), huerden);
    $('re-sterne').innerHTML = [0, 1, 2].map(function (i) { return i < sterne ? '<span>★</span>' : '<span class="leer">★</span>'; }).join('');
    $('re-sterne').setAttribute('aria-label', sterne + ' von 3 Sternen');
    $('re-krone').hidden = !krone;
    $('re-sterne').hidden = $('re-platz').hidden = raus;
    $('re-titel').textContent = raus ? 'Ausgeschieden' : platz === 1 ? 'Gewonnen!' : platz <= 3 ? 'Toll geritten!' : 'Im Ziel!';
    $('re-platz').textContent = 'Platz ' + platz + ' von 6';
    $('re-zeit').textContent = raus ? 'Dein Pferd ist ' + (R.SPRUNG.NEU[st.stufe] ? 'zweimal ' : '') + 'vor einer Hürde stehen geblieben.' : zeitText(ich.zeit);
    $('re-zeit').classList.toggle('satz', raus);
    if (duell) duoErgebnis();
    else {
      $('re-rekord').textContent = neuer ? 'Neuer Rekord!' : !alt ? '' : 'Rekord: Platz ' + alt.platz + ' in ' + zeitText(alt.zeit);
      $('re-warten').textContent = huerden ? sprungText(ich.zahl) : ''; $('renn-nochmal').hidden = false;
    }
    $('renn-nochmal').textContent = raus ? 'Noch einmal' : 'Nochmal';
    const liste = $('re-liste');
    liste.textContent = '';
    R.rangliste(st).forEach(function (p, i) {
      const li = document.createElement('li'), farbe = document.createElement('i'), name = document.createElement('span'), zeit = document.createElement('b'), nr = document.createElement('em');
      nr.textContent = (i + 1) + '.';
      farbe.style.background = rgb(paare[p.nr].trikot.farbe);
      name.textContent = paare[p.nr].pferd.name + (p.nr === st.ich ? ' (du)' : p.mensch ? ' (anderes Gerät)' : '');
      if (p.raus) nr.textContent = '–';
      zeit.textContent = p.raus ? 'raus' : p.zeit === null ? '–' : zeitText(p.zeit);
      if (p.nr === st.ich) li.className = 'ich'; else if (p.mensch) li.className = 'anderes';
      li.appendChild(nr); li.appendChild(farbe); li.appendChild(name); li.appendChild(zeit);
      liste.appendChild(li);
    });
    Ton.jubelAus(true); if (!raus) Ton.ziel();
    $('renn-leiste').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    $('renn-ergebnis').hidden = false; $('re-liste-knopf').hidden = !!duell;
    if (!duell && !raus) window.PferdeListe.rennen(huerden, huerden ? '' : bahn(), st.stufe, erg);
  }

  function sprungText(z) {
    return 'Sprünge: ' + [[z.perfekt, 'perfekt'], [z.gut, 'gut'], [z.gestreift, 'gestreift'], [z.verpasst, 'verweigert']].filter(function (q) { return q[0]; }).map(function (q) { return q[0] + ' ' + q[1]; }).join(', ');
  }

  // Zu zweit: wer von euch war schneller? Wird aufgefrischt, wenn das andere Gerät fertig oder weg ist.
  function duoErgebnis() {
    if (phase !== 'ergebnis' || !duell) return;
    const ich = st.pferde[st.ich], er = st.pferde[1 - st.ich], meine = ich.zeit, seine = er.zeit;
    $('re-rekord').textContent = ich.raus && er.raus ? 'Ihr seid beide ausgeschieden.' : ich.raus ? 'Das andere Gerät hat es ins Ziel geschafft.' : er.raus ? 'Das andere Gerät ist ausgeschieden.' :
      seine === null || meine < seine ? 'Du warst schneller als das andere Gerät!' : meine > seine ? 'Das andere Gerät war schneller.' : 'Ihr wart gleich schnell!';
    $('re-warten').textContent = !duo.verbunden() ? 'Die Verbindung ist weg.' : duo.fehlt() ? duo.WEG : duo.reitetNoch() ? 'Das andere Gerät reitet noch.' : st.huerden.length ? sprungText(ich.zahl) : '';
    $('renn-nochmal').hidden = !duo.verbunden() || duo.reitetNoch() || duo.fehlt();
  }

  // Zu zweit wird manches nachgerechnet; darum meldet hier der Vergleich mit dem letzten Bild, jedes nur einmal.
  function duellMelden() {
    const ich = st.pferde[st.ich], er = st.pferde[1 - st.ich];
    st.ereignisse.forEach(function (e) {
      if (e.art === 'eng') { Ton.belegt(); hinweis('Da läuft ein Pferd!'); } else sprungMelden(e);
    });
    st.ereignisse.length = 0;
    if (st.huerden.length && phase === 'lauf') {
      // Ob das Pferd ausscheidet, muss feststehen: Es zählt der Stand, den beide Geräte haben.
      if (duell.sicher().pferde[st.ich].raus) { ausgeschieden(); return; }
      if (ich.zahl.verpasst > (gemeldet.verpasst || 0) && !ich.raus) { gemeldet.verpasst = ich.zahl.verpasst; verweigert(); }
    }
    if (er.raus && !gemeldet.er && duell.sicher().pferde[er.nr].raus) { gemeldet.er = true; hinweis('Das andere Gerät ist ausgeschieden!', 2600); }
    if (ich.leer && !gemeldet.leer) hinweis('Dein Pferd ist müde – loslassen!');
    gemeldet.leer = ich.leer;
    if (ich.spurt && !gemeldet.spurt) { gemeldet.spurt = true; meldung('Endspurt!', 'perfekt'); Ton.jubelAn(0.05); }
    if (ich.zeit !== null && !gemeldet.ziel) {
      gemeldet.ziel = true;
      const platz = R.platz(st), knapp = st.pferde.some(function (p) { return p !== ich && Math.abs(p.x - ich.x) < 1.7; }) || Math.abs(er.x - ich.x) < 5;
      phase = 'ziel'; zielIn = 2.4; knoepfeZeigen(false);
      meldung(knapp ? 'Fotofinish!' : platz === 1 ? 'Sieg!' : 'Ziel!', 'perfekt');
      Ton.ziel(); Ton.jubelAn(platz <= 3 ? 0.16 : 0.1);
    }
  }

  // Hindernisrennen, allein und zu zweit gleich
  function sprungMelden(e) {
    if (e.art === 'zufrueh') hinweis('Zu früh!');
    else if (e.art === 'land') Ton.landung();
    else if (e.art === 'drueber' && e.wie === 'gestreift') { Ton.stange(); meldung('Gestreift!', 'schlecht'); }
    else if (e.art === 'ab') {
      Ton.absprung();
      if (e.wie === 'perfekt') { Ton.perfekt(); meldung('Perfekt!', 'perfekt'); } else if (e.wie === 'gut') { Ton.gut(); meldung('Gut!'); }
    }
  }
  function verweigert() { Ton.verweigert(); meldung('Verweigert!', 'schlecht'); hinweis('Neuer Anlauf! Noch einmal, und du scheidest aus.', 3000); }
  function ausgeschieden() { phase = 'ziel'; zielIn = 2.6; knoepfeZeigen(false); Ton.verweigert(); Ton.jubelAus(true); meldung('Ausgeschieden!', 'schlecht'); }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      if (e.art === 'eng') { Ton.belegt(); hinweis('Da läuft ein Pferd!'); }
      else if (e.art === 'muede') hinweis('Dein Pferd ist müde – loslassen!');
      else if (e.art === 'weigert') verweigert();
      else if (e.art === 'raus') ausgeschieden();
      else if (e.art === 'spurt') { meldung('Endspurt!', 'perfekt'); Ton.jubelAn(0.05); }
      else if (e.art !== 'ziel') sprungMelden(e);
      else {
        phase = 'ziel'; zielIn = 2.4; knoepfeZeigen(false);
        meldung(e.foto ? 'Fotofinish!' : e.platz === 1 ? 'Sieg!' : 'Ziel!', 'perfekt');
        Ton.ziel(); Ton.jubelAn(e.platz <= 3 ? 0.16 : 0.1);
      }
    }
  }
  let hinweisUhr = null;
  function hinweis(t, dauer) {
    const h = $('hinweis');
    h.textContent = t; h.hidden = false;
    clearTimeout(hinweisUhr);
    hinweisUhr = setTimeout(function () { h.hidden = true; }, dauer || 1300);
  }

  // Hufschläge: drei Schläge je Galoppsprung beim eigenen Pferd, dazu leise das Feld; Jubel wird lauter.
  function klang(dt) {
    const ich = st.pferde[zuschau >= 0 ? zuschau : st.ich];
    if (ich.raus || ich.halt > 0) return;
    const jetzt = ich.x / Bild.SPRUNGWEITE;
    [0.40, 0.52, 0.66].forEach(function (a, i) { if (Math.floor(jetzt - a) > Math.floor(hufStelle - a) && !ich.sprung) Ton.huf(i); });
    hufStelle = jetzt;
    feldUhr -= dt;
    if (feldUhr <= 0 && ich.x > 1) {
      feldUhr = 0.09 + Math.random() * 0.08;
      const nah = st.pferde.filter(function (p) { return p !== ich && Math.abs(p.x - ich.x) < 14; }).length;
      if (nah) Ton.feld(0.4 + nah * 0.15);
    }
    if ((phase === 'lauf' || zuschau >= 0) && ich.spurt) Ton.jubelAn(0.05 + 0.09 * Math.min(1, Math.max(0, (ich.x - st.strecke.laenge + st.strecke.spurtAb) / st.strecke.spurtAb)));
  }

  // Die Bildschleife läuft nur während eines Rennens.
  let laeuft = false;
  function schleife() { if (!laeuft) { laeuft = true; letzte = 0; requestAnimationFrame(takt); } }
  function takt(jetzt) {
    if (!st || phase === 'ergebnis') { laeuft = false; return; }
    const dt = letzte ? Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)) : 0;
    letzte = jetzt;
    if (duell) duellTakt(dt);
    else if (!hochkant && !document.hidden && !angehalten) {
      uhr += dt;
      if (phase === 'zaehlen') { zaehler += zaehlStand < 0 ? 0 : dt; zaehlen(); }
      else {
        rest = R.weiter(st, rest, dt);
        ereignisse();
        klang(dt);
        if (phase === 'ziel') { zielIn -= dt; if (zielIn <= 0) fertig(); }
      }
      if (phase !== 'ergebnis') { anzeigen(); zeichnen(); }
    }
    requestAnimationFrame(takt);
  }

  // 3, 2, 1, Los nach dem Stand von "zaehler" (Sekunden)
  function zaehlen() {
    const nun = Math.floor(zaehler / 0.8 + 1e-6);
    if (nun === zaehlStand || nun < 0) return;
    zaehlStand = nun;
    if (nun < 3) { meldung(String(3 - nun)); Ton.zaehl(false); return; }
    meldung('Los!', 'perfekt'); Ton.zaehl(true); phase = 'lauf';
    if (gasHalter.size > 0) gasGeben(true);
    lenkGeben();
  }
  function gasGeben(an) { if (duell) { duell.eingabe(an ? Duell.GAS_AN : Duell.GAS_AUS); duo.schicken(true); } else R.gas(st, an); }

  // Zu zweit bestimmt die gemeinsame Uhr, wie weit gerechnet wird. Das Rennen wartet nicht auf ein einzelnes Gerät.
  function duellTakt(dt) {
    duo.schicken(false);
    if (angehalten) return;
    uhr += dt;
    const zeit = duo.zeit();
    if (phase === 'zaehlen') { zaehler = Math.min(zeit, duo.ZAEHLEN); zaehlen(); }
    nachPause();
    if (phase !== 'zaehlen') {
      const lauf = Math.max(0, zeit - duo.ZAEHLEN), dtR = R.WERTE.schritt;
      st = duell.vor(Math.floor(lauf / dtR + 1e-6), dt);
      rest = Math.max(0, Math.min(dtR, lauf - duell.tick() * dtR));
      duellMelden();
      klang(dt);
      if (phase === 'ziel') {
        zielIn -= dt;
        if (zielIn <= 0 && duell.entschieden()) { fertig(); return; }
        if (zielIn <= 0 && zuschau < 0 && st.pferde[st.ich].raus) zuschauen(1 - st.ich);
        if (zielIn <= 0 && !duell.weg() && $('hinweis').hidden) hinweis(zuschau >= 0 ? 'Du schaust dem anderen Gerät zu.' : 'Das andere Pferd läuft noch ...');
      }
    }
    anzeigen(); zeichnen();
  }

  // Nach einer Pause zu zweit stehen beide Pferde noch, bis 3, 2, 1 gezählt ist.
  function nachPause() {
    const nun = phase === 'zaehlen' ? 0 : Math.min(3, Math.ceil(duo.nochWarten() / 0.7));
    if (nun === vorlauf) return;
    vorlauf = nun;
    if (nun > 0) { meldung(String(nun)); Ton.zaehl(false); } else { meldung('Los!', 'perfekt'); Ton.zaehl(true); }
  }

  // ---------- Knöpfe im Rennen ----------
  const gasKnopf = $('renn-gas'), sprungKnopf = $('renn-sprung'), hoch = $('bahn-hoch'), runter = $('bahn-runter');
  const gasHalter = new Set(), lenkHalter = new Map();              // wer gerade drückt (Finger oder Taste); beim Lenken gilt der letzte
  let gelenkt = 0;
  function gasSetzen(wer, an) {
    const war = gasHalter.size > 0;
    if (an) { if ((phase !== 'lauf' && phase !== 'zaehlen') || hochkant || angehalten) return; gasHalter.add(wer); } else gasHalter.delete(wer);
    const gibt = gasHalter.size > 0;
    gasKnopf.classList.toggle('gedrueckt', gibt);
    if (st && phase === 'lauf' && gibt !== war) gasGeben(gibt);
  }
  // Lenken, solange gehalten wird: -1 = links (von oben: hoch), 1 = rechts (von oben: runter), 0 = losgelassen
  function lenkSetzen(wer, richtung) {
    if (richtung) { if ((phase !== 'lauf' && phase !== 'zaehlen') || hochkant || angehalten) return; lenkHalter.delete(wer); lenkHalter.set(wer, richtung); } else lenkHalter.delete(wer);
    lenkGeben();
  }
  function lenkGeben() {
    const nun = Array.from(lenkHalter.values()).pop() || 0;
    hoch.classList.toggle('gedrueckt', nun < 0); runter.classList.toggle('gedrueckt', nun > 0);
    if (!st || phase !== 'lauf' || nun === gelenkt) return;
    gelenkt = nun;
    if (duell) { duell.eingabe(nun < 0 ? Duell.LINKS : nun > 0 ? Duell.RECHTS : Duell.GERADE); duo.schicken(true); } else R.lenken(st, nun);
  }
  function springen() { if (phase === 'lauf' && !hochkant && !angehalten && st.huerden.length) { if (duell) { duell.eingabe(Duell.SPRUNG); duo.schicken(true); } else { R.springen(st); ereignisse(); } } }
  function allesLos() {
    Array.from(gasHalter).forEach(function (w) { gasSetzen(w, false); });
    lenkHalter.clear(); lenkGeben();
    [hoch, runter, sprungKnopf].forEach(function (k) { k.classList.remove('gedrueckt'); });
  }
  function knoepfeZeigen(an) {
    if (!an) allesLos();
    gasKnopf.hidden = hoch.hidden = runter.hidden = !an;
    sprungKnopf.hidden = !an || !hin(); sprungKnopf.classList.remove('jetzt');
    if (!an) { $('zaehler').style.opacity = 0; gezeigt.zaehler = false; }
    if (!an) { $('wind').hidden = true; $('hinweis').hidden = true; gezeigt.wind = false; }
  }
  function knopfAn(knopf, start) {
    knopf.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      Ton.wecken();
      try { knopf.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
      knopf.classList.add('gedrueckt');
      start('p' + e.pointerId);
    });
  }
  knopfAn(gasKnopf, function (wer) { gasSetzen(wer, true); });
  knopfAn(sprungKnopf, springen);
  knopfAn(hoch, function (wer) { lenkSetzen(wer, -1); });
  knopfAn(runter, function (wer) { lenkSetzen(wer, 1); });
  const zeigerAus = function (e) {
    gasSetzen('p' + e.pointerId, false);
    lenkSetzen('p' + e.pointerId, 0);
    if (e.target === sprungKnopf) e.target.classList.remove('gedrueckt');
  };
  window.addEventListener('pointerup', zeigerAus, true);
  window.addEventListener('pointercancel', zeigerAus, true);
  const keinFinger = function (e) { if (!e.touches || e.touches.length === 0) allesLos(); };
  document.addEventListener('touchend', keinFinger);
  document.addEventListener('touchcancel', keinFinger);
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); Ton.wecken(); });

  window.addEventListener('keydown', function (e) {
    if (!Sport.rennen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (duo.schirm()) { duo.tasteAn(e); return; }
    const taste = e.code || e.key;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter'].indexOf(taste) >= 0) {       // im Rennen gehört die Leertaste der Pause
      e.preventDefault();
      if (e.repeat) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      Ton.wecken();
      if (phase === 'ergebnis' || (phase === 'start' && (duo.an() || Sport.seite() === 'haupt' || Sport.seite() === 'ort'))) {
        if (taste !== 'Enter' && taste !== 'Space') return;
        if (phase === 'start' && !duo.an() && Sport.seite() === 'haupt') Sport.zeigen('ort'); else los();
      }
      else if (hin() && (taste === 'Enter' || taste === 'NumpadEnter')) springen();
      else if (taste === (imSattel() ? 'ArrowLeft' : 'ArrowUp')) lenkSetzen('k' + taste, -1);
      else if (taste === (imSattel() ? 'ArrowRight' : 'ArrowDown')) lenkSetzen('k' + taste, 1);
      else if (taste === (imSattel() ? 'ArrowUp' : 'ArrowRight')) gasSetzen('k' + taste, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'start') vomStart(); else zurueck();
    }
  });
  window.addEventListener('keyup', function (e) {
    const taste = e.code || e.key;
    if (Sport.rennen() && /^Arrow/.test(taste)) { e.preventDefault(); gasSetzen('k' + taste, false); lenkSetzen('k' + taste, 0); }
  });
  window.addEventListener('blur', allesLos);
  window.addEventListener('pagehide', allesLos);

  // ---------- Startbild ----------
  function auswahlBauen(feld, liste, art) {
    liste.forEach(function (eintrag) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'kachelwahl ' + art; b.dataset.id = eintrag.id; b.dataset.art = art;
      if (art === 'pferd') b.appendChild(document.createElement('canvas'));
      else if (art === 'trikot') { const i = document.createElement('i'); i.style.background = rgb(eintrag.farbe); b.appendChild(i); }
      else if (art === 'ort') b.style.backgroundImage = 'url(' + B.url(eintrag.bild) + ')';
      const s = document.createElement('span'); s.textContent = eintrag.name; b.appendChild(s);
      b.addEventListener('click', function () {
        Ton.wecken();
        if (art === 'stufe') { wahl.duoStufe = eintrag.id; merken('zuzweit.stufe', eintrag.id); }
        else if (art === 'rennen') { wahl.duoArt = eintrag.id; merken('zuzweit.art', eintrag.id); }
        else if (art === 'ort' && hin()) { wahl.hOrt = eintrag; merken('ort', eintrag.id, true); }
        else { wahl[art] = eintrag; merken(art, eintrag.id); }
        if (duo.an()) duo.wahlSenden();       // den Ort wählt jedes Gerät für sich, nur echte Rennbahnen Gerät 1 für beide
        startZeigen();
      });
      feld.appendChild(b);
    });
  }
  let duoText = '';
  function startZeigen() {
    B.vorschau($('haupt-galopp'), wahl.pferd.id, wahl.trikot).catch(function () {});
    if (duo.vonAuswahl) { B.vorschau($('zz-rennen-bild'), wahl.pferd.id, wahl.trikot).catch(function () {}); $('zz-rennen').style.backgroundImage = 'url(' + B.url(wahl.ort.bild) + ')'; }
    B.vorschau($('haupt-hindernis'), wahl.pferd.id, wahl.trikot, true).catch(function () {});
    $('sport-hindernis').style.backgroundImage = 'url(' + B.url(wahl.hOrt.bild) + ')';
    $('sport-galopp').style.backgroundImage = 'url(' + B.url(wahl.ort.bild) + ')';
    if (!Sport.rennen()) return;
    if (duo.an()) Sport.zeigen('wahl');              // zu zweit gibt es nur die gemeinsame Wahl
    Array.prototype.forEach.call(document.querySelectorAll('.kachelwahl'), function (b) {
      const art = b.dataset.art;
      const gew = (art === 'stufe' ? wahl.duoStufe : art === 'rennen' ? wahl.duoArt : art === 'ort' ? ortId() : wahl[art].id) === b.dataset.id;
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
      const nr = art === 'pferd' ? D.PFERDE.indexOf(finde(D.PFERDE, b.dataset.id)) : art === 'trikot' ? D.TRIKOTS.indexOf(finde(D.TRIKOTS, b.dataset.id)) : -1;
      b.hidden = art === 'ort' && (hin() ? vonOben(b.dataset.id) : !!finde(D.ORTE, b.dataset.id).bahn && !duo.erster());      // Hürden gibt es nur aus dem Sattel, echte Bahnen wählt Gerät 1
      b.disabled = !gew && duo.belegt(art, nr);                      // hat schon das andere Gerät
      if (art === 'pferd') B.vorschau(b.querySelector('canvas'), b.dataset.id, wahl.trikot).catch(function () {});
    });
    $('renn-titel').textContent = hin() ? 'Hindernisrennen' : 'Galopprennen';
    B.vorschau($('renn-vorschau'), wahl.pferd.id, wahl.trikot, hin()).catch(function () {});
    const an = duo.an(), wartet = an && !duo.erster();
    $('renn-orte').hidden = !an || (wartet && !!bahn());                     // allein wählt man den Ort vorher (sport.js)
    $('renn-stufen').hidden = $('renn-start-knopf').hidden = !an || wartet;
    $('renn-arten').hidden = !an || wartet; $('renn-titel').hidden = an && !wartet;
    $('renn-start-knopf').disabled = an && (duo.reitetNoch() || duo.fehlt());
    $('renn-duo-stufe').textContent = wartet && R.STUFEN[duo.stufe()] ? 'Stufe: ' + R.STUFEN[duo.stufe()].name + (bahn() ? ', ' + finde(D.ORTE, ortId()).name : '') : '';
    $('renn-rekord').textContent = an ? duoText : '';
  }

  // Sportart wählen: nur deren Bilder bleiben geladen.
  function sportZeigen() {
    const rennen = Sport.rennen();
    startZeigen();
    if (!rennen) { B.freigeben(); Seite.freigeben(); Sattel.freigeben(); }
  }
  Sport.beiWechsel(sportZeigen);

  Sport.menue('galopp', {
    titel: 'Galopprennen',
    stufen: R.ALLEIN.map(function (s) { return { id: s[0], name: s[1] }; }),
    orte: D.ORTE.map(function (o) { return { id: o.id, name: o.name, zusatz: o.vorbild, url: B.url(o.bild) }; }),
    ort: function () { return wahl.ort.id; }, stufe: function () { return wahl.stufe; },
    waehleOrt: function (id) { wahl.ort = finde(D.ORTE, id); merken('ort', id); startZeigen(); },
    waehleStufe: function (id) { wahl.stufe = id; merken('stufe', id); },
    rekord: function () { const r = rekord(wahl.stufe); return r ? 'Rekord: Platz ' + r.platz + ' in ' + zeitText(r.zeit) : 'noch kein Rekord'; },
    tipp: function () { return R.ALLEIN.some(function (s) { return !!rekord(s[0]); }) ? '' : 'Halte „Schneller“, aber teile dir die Kraft ein. Halte einen Pfeil, um nach innen oder außen zu lenken. '; },
    get tasten() { return (vonOben(wahl.ort.id) ? 'Pfeil rechts ist schneller, Pfeil hoch und runter lenken' : 'Pfeil hoch ist schneller, Pfeil links und rechts lenken') + ', Leertaste macht Pause.'; },
    los: los
  });
  Sport.menue('hindernis', {
    titel: 'Hindernisrennen',
    stufen: Object.keys(R.HUERDEN).map(function (k) { return { id: k, name: R.HUERDEN[k].name }; }),
    orte: D.ORTE.filter(function (o) { return !vonOben(o.id); }).map(function (o) { return { id: o.id, name: o.name, url: B.url(o.bild) }; }),
    ort: function () { return wahl.hOrt.id; }, stufe: function () { return wahl.hStufe; },
    waehleOrt: function (id) { wahl.hOrt = finde(D.ORTE, id); merken('ort', id, true); startZeigen(); },
    waehleStufe: function (id) { wahl.hStufe = id; merken('stufe', id, true); },
    rekord: function () { const r = rekord(wahl.hStufe, true); return r ? 'Rekord: Platz ' + r.platz + ' in ' + zeitText(r.zeit) : 'noch kein Rekord'; },
    tipp: function () {
      return (Object.keys(R.HUERDEN).some(function (k) { return !!rekord(k, true); }) ? '' : 'Drücke „Sprung“, wenn der goldene Streifen unter deinem Pferd verschwindet. Halte „Schneller“, aber teile dir die Kraft ein. ') +
        (R.SPRUNG.NEU[wahl.hStufe] ? 'Wer zweimal nicht springt, scheidet aus. ' : 'Wer eine Hürde nicht springt, scheidet aus. ');
    },
    tasten: 'Enter springt, Pfeil hoch ist schneller, Pfeil links und rechts lenken, Leertaste macht Pause.',
    los: los
  });
  $('renn-start-knopf').addEventListener('click', los);
  $('renn-nochmal').addEventListener('click', los);
  $('renn-ende').addEventListener('click', zurueck);
  $('renn-zurueck').addEventListener('click', zurueck);
  $('renn-lade-zurueck').addEventListener('click', zurueck);
  $('renn-menue').addEventListener('click', vomStart);

  // Anhalten, allein oder zu zweit. Zu zweit bestimmt duo, wann beide Geräte stehen und weiterlaufen.
  function anhalten(an) {
    if (an && phase !== 'zaehlen' && phase !== 'lauf' && phase !== 'ziel') return;
    if (an) { allesLos(); Ton.jubelAus(); vorlauf = 0; }
    angehalten = an;
    if (an) Sport.pause.anhalten(); else Sport.pause.weiter();        // Pausenbild, auch wenn das andere Gerät angehalten hat
  }
  const pausenregeln = {
    anhalten: function () { if (duell) duo.anhalten(); else anhalten(true); },
    weiter: function () { angehalten = false; },
    zurueck: zurueck,
    // Zu zweit geht es erst weiter, wenn beide Geräte sich einig sind; dann ruft duo hier noch einmal "weiter".
    darfWeiter: function () {
      if (duell && duo.pausiert()) { if (!hochkant) duo.weitermachen(); return false; }
      return !!duell || !hochkant;
    }
  };
  Sport.pauseFuer('galopp', pausenregeln); Sport.pauseFuer('hindernis', pausenregeln);

  duo = window.RennZuZweit.neu({
    wahl: function () { return { p: D.PFERDE.indexOf(wahl.pferd), t: D.TRIKOTS.indexOf(wahl.trikot), s: wahl.duoStufe, h: wahl.duoArt === 'hindernis', o: wahl.duoArt !== 'hindernis' && wahl.ort.bahn ? wahl.ort.id : '' }; },
    setzen: function (p, t) { wahl.pferd = D.PFERDE[p]; wahl.trikot = D.TRIKOTS[t]; startZeigen(); },
    startbild: function (text) { duoText = text; if (phase === 'start') startZeigen(); else zumStart(); },
    einzeln: function () { if (phase === 'start') startZeigen(); else zumStart(); },
    laden: laden, losreiten: starten, hinweis: hinweis, ergebnis: duoErgebnis, anhalten: anhalten, pauseText: Sport.pauseText,
    ladeText: function (t) { if (ladebild) ladebild.text(t); }
  });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    allesLos();
    if (!canvas.hidden) { groesse(); zeichnen(); }
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { allesLos(); letzte = 0; if (document.hidden) Sport.pause.anhalten(); });

  auswahlBauen($('renn-pferde'), D.PFERDE, 'pferd');
  auswahlBauen($('renn-trikots'), D.TRIKOTS, 'trikot');
  auswahlBauen($('renn-orte'), D.ORTE, 'ort');
  auswahlBauen($('renn-stufen'), R.ZU_ZWEIT.map(function (s) { return { id: s[0], name: s[1] }; }), 'stufe');
  auswahlBauen($('renn-arten'), [{ id: 'galopp', name: 'Galopprennen' }, { id: 'hindernis', name: 'Hindernisrennen' }], 'rennen');
  Sport.zeigen('haupt');
  sportZeigen();
  formPruefen();
  if (duo.vonAuswahl) { duo.oeffnen(); duo.spielWaehlen(); }
  // Nur für das Prüfwerkzeug: Zustand ansehen.
  window.RennTest = { fertig: fertig, duo: duo, sattel: imSattel, duell: function () { return duell; }, zustand: function () { return st; }, phase: function () { return phase; }, paare: function () { return paare; },
    masse: function () { return M; }, landschaft: function () { return L; }, lage: function () { return lageInfo; } };
})();
