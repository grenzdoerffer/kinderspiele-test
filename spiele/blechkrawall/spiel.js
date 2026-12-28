// Oberfläche: Startbild (Roboter, Stufe, Liga, Freier Kampf, Werkstatt), Gegnerwahl, Kampf in Runden,
// Ergebnis, Zurück, Bildschleife. Die Regeln für Liga und Werkstatt stehen in meta.js.
(function () {
  'use strict';
  const BK = window.BK, $ = id => document.getElementById(id);
  const SPEICHER = 'kinderspiele.blechkrawall.';
  // Fällt der Speicher aus, merkt sich das Spiel alles bis zum Schließen
  const ersatz = {};
  const hole = k => { if (k in ersatz) return ersatz[k]; try { return localStorage.getItem(SPEICHER + k); } catch (e) { return null; } };
  const merke = (k, v) => { try { localStorage.setItem(SPEICHER + k, v); delete ersatz[k]; } catch (e) { ersatz[k] = String(v); } };
  const lies = (k, gueltig, sonst) => { const v = hole(k); return v !== null && Object.prototype.hasOwnProperty.call(gueltig, v) ? v : sonst; };
  const siege = (art, stufe) => Math.max(0, parseInt(hole('siege.' + art + '.' + stufe), 10) || 0);
  const meta = BK.Meta.neu({ hole: hole, setze: merke });
  const geschichte = BK.Geschichte.neu({ hole: hole, setze: merke });
  let folge = [], bildNr = 0, folgeSieger = 'bo', folgeEnde = null, blaettern = 0;

  let roboter = lies('roboter', BK.ROBOTER, 'bo');
  if (!meta.frei(roboter)) roboter = 'bo';
  let stufe = lies('stufe', BK.WAHLSTUFEN, 'mittel');
  // Der allererste Kampf ist im Dock: dort steht auch die Übung davor, und alles ist schon geladen
  const loseArena = () => { if (hole('uebung') !== 'fertig') return 'dock'; const alle = Object.keys(BK.ARENEN); return alle[Math.floor(Math.random() * alle.length)]; };
  let arena = loseArena();
  const GEGNER = Object.assign({}, BK.ROBOTER, { zufall: { name: 'Zufall' } });
  let gegner = 'zufall';
  let werk = roboter;                 // welcher Roboter gerade in der Werkstatt steht
  let spiel = null, rahmen = 0, zuletzt = 0, gequert = false;
  let duell = null, ich = 0;           // zu zweit: { gl, farben }, ich = 1 kämpft rechts
  let kontext = 'frei', danach = null, ansageBis = 0, ansageUhr = 0, freiAb = 0, nachSieg = null;
  const SCHIRME = ['start-schirm', 'gegner-schirm', 'vor-schirm', 'geschichte-schirm', 'sieger-schirm', 'werk-schirm', 'zz-start', 'zz-verbunden', 'zz-code', 'zz-eingabe', 'zz-wahl'];
  const SCHRAUBE = '<i class="schraube"></i>';
  const mehrzahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele);

  function knoepfe(box, liste, gewaehlt, text, waehle, gesperrt, warum) {
    box.textContent = '';
    for (const id in liste) {
      const b = document.createElement('button'), zu = gesperrt ? gesperrt(id) : false;
      b.type = 'button'; b.className = 'wahl' + (id === gewaehlt ? ' gewaehlt' : '') + (zu ? ' gesperrt' : ''); b.dataset.id = id;
      b.setAttribute('aria-pressed', id === gewaehlt);
      if (zu) b.setAttribute('aria-disabled', 'true');
      b.innerHTML = text(liste[id], id, zu);
      b.addEventListener('click', () => { if (!zu) waehle(id); else if (warum) warum(id); });
      box.appendChild(b);
    }
  }
  const kopf = id => '<i class="zeichen ' + id + '">' + (id === 'zufall' ? '?' : '') + '</i>';

  // Welches Bild liegt offen? Jedes wird beim Öffnen frisch gefüllt.
  function zeige(welches) {
    BK.Kino.halt();
    for (const id of SCHIRME) $(id).hidden = id !== welches;
    if (!welches) return;
    if (welches === 'start-schirm') BK.Vollbild.hinaus();
    if (fuelle[welches]) fuelle[welches]();
    $(welches).scrollTop = 0;
  }

  // Wen die Bilder vorab laden: die eigenen und die des nächsten Gegners
  const vorab = (wo, arten) => BK.Bild.laden(wo || arena, arten || (gegner === 'zufall' ? [roboter] : [roboter, gegner])).catch(() => {});

  const fuelle = {
    'zz-wahl'() { zuzweit.fuelle(); },
    // Startbild: Roboter und Stufe, darunter gleich die Liga und der freie Kampf
    'start-schirm'() {
      const stand = meta.liga(roboter);
      knoepfe($('roboter-wahl'), BK.ROBOTER, roboter, (r, id) => kopf(id) + '<b>' + r.name + '</b>',
        id => { roboter = id; merke('roboter', id); zeige('start-schirm'); }, id => !meta.frei(id),
        id => { $('roboter-text').textContent = BK.ROBOTER[id].name + ': in der Liga besiegen'; });
      $('roboter-text').textContent = BK.ROBOTER[roboter].name + ': ' + BK.ROBOTER[roboter].beschreibung;
      knoepfe($('stufen-wahl'), BK.WAHLSTUFEN, stufe,
        (s, id) => { const n = meta.ligaSiege(roboter, id); return '<b>' + s.name + '</b><small>' + (n ? mehrzahl(n, 'Pokal', 'Pokale') : 'noch kein Pokal') + '</small>'; },
        id => { stufe = id; merke('stufe', id); zeige('start-schirm'); });
      // eine laufende Liga behält ihre Stufe, deshalb steht sie im Knopf
      $('liga-stand').textContent = stand ? 'Weiter mit Kampf ' + (stand.kampf + 1) + ' von 5 · ' + BK.STUFEN[stand.stufe].name : 'Fünf Kämpfe bis zum Pokal';
      $('liga-neu').hidden = !stand;
      $('liga-geschichte').hidden = !geschichte.gesehen().length;
      $('start-schrauben').innerHTML = meta.schrauben() + ' ' + SCHRAUBE;
      $('start-schrauben').setAttribute('aria-label', mehrzahl(meta.schrauben(), 'Schraube', 'Schrauben'));
      vorab();
    },
    // Freier Kampf: ein Tipp auf den Gegner startet, die Arena wird ausgelost
    'gegner-schirm'() {
      knoepfe($('gegner-wahl'), GEGNER, '', (r, id) => kopf(id) + '<b>' + r.name + '</b><small>' + (r.beschreibung || 'Lass dich überraschen') + '</small>',
        id => { gegner = id; starte('frei', $('gegner-wahl').querySelector('[data-id=' + id + '] b')); });
      vorab();
    },
    'vor-schirm'() {
      const stand = meta.liga(roboter), k = BK.Meta.gegner(roboter)[stand.kampf], R = BK.ROBOTER[k.art];
      $('vor-titel').textContent = 'Kampf ' + (stand.kampf + 1) + ' von 5';
      $('vor-bild').className = 'zeichen riesig ' + k.art;
      $('vor-name').textContent = R.name;
      $('vor-arena').textContent = BK.ARENEN[k.arena].name + ' · ' + BK.STUFEN[stand.stufe].name;
      vorab(k.arena, [roboter, k.art]);
      const naechster = BK.Meta.gegner(roboter)[stand.kampf + 1];
      BK.Kino.zeige($('vor-schirm'), { id: k.art, ersatz: $('vor-bild'), danach: naechster ? naechster.art : 'morgen' });
      geschichte.merke(k.art);
    },
    'geschichte-schirm'() { zeigeBild(); },
    'sieger-schirm'() {
      $('sieger-bild').className = 'zeichen riesig ' + roboter;
      $('sieger-text').textContent = BK.ROBOTER[roboter].name + ' hat alle fünf Kämpfe gewonnen.';
      $('sieger-neu').textContent = nachSieg && nachSieg.neuFrei ? BK.ROBOTER[nachSieg.neuFrei].name + ' ist jetzt dabei!' : '';
    },
    'werk-schirm'() {
      if (!meta.frei(werk)) werk = 'bo';
      $('werk-schrauben').innerHTML = SCHRAUBE + meta.schrauben();
      knoepfe($('werk-roboter'), BK.ROBOTER, werk, (r, id) => kopf(id) + '<b>' + r.name + '</b>',
        id => { werk = id; zeige('werk-schirm'); }, id => !meta.frei(id));
      const stufen = meta.ausbau(werk), box = $('werk-ausbau');
      box.textContent = '';
      for (const was in BK.Meta.AUSBAU) {
        const A = BK.Meta.AUSBAU[was], p = meta.preis(werk, was), zeile = document.createElement('div');
        zeile.className = 'ausbau';
        zeile.innerHTML = '<span><b>' + A.name + '</b><small>' + A.text + '</small></span><s>' +
          [0, 1, 2].map(i => '<i' + (i < stufen[was] ? ' class="an"' : '') + '></i>').join('') + '</s>';
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.id = was;
        b.innerHTML = p === null ? 'Fertig' : p + ' ' + SCHRAUBE;
        b.disabled = p === null || meta.schrauben() < p;
        b.setAttribute('aria-label', p === null ? A.name + ' voll ausgebaut' : A.name + ' verbessern für ' + p + ' Schrauben');
        b.addEventListener('click', () => { if (meta.kaufe(werk, was)) { BK.Ton.spiele('richtig', 1); zeige('werk-schirm'); } });
        zeile.appendChild(b);
        box.appendChild(zeile);
      }
      knoepfe($('werk-farben'), BK.FARBEN, meta.farbe(werk),
        f => '<i style="background:' + (f.rgb ? 'rgb(' + f.rgb + ')' : 'conic-gradient(#d0302e,#f0bc20,#389e4a,#2e6cd8,#8c4eca,#d0302e)') + '"></i><b>' + f.name + '</b>',
        id => { meta.setzeFarbe(werk, id); zeige('werk-schirm'); });
      zeigeFigur(werk);
    }
  };

  // Eine Bilderfolge der Geschichte. "danach" kommt nach dem letzten Bild und beim Überspringen.
  function erzaehle(bilder, sieger, danach) {
    folge = bilder; bildNr = 0; folgeSieger = sieger; folgeEnde = danach;
    zeige('geschichte-schirm');
  }
  function zeigeBild() {
    const id = folge[bildNr];
    blaettern = Date.now() + 350;       // ein Doppeltipp überspringt kein Bild
    BK.Kino.zeige($('geschichte-schirm'), { id: id, sieger: folgeSieger, farbe: meta.farbe(folgeSieger), danach: folge[bildNr + 1] });
    geschichte.merke(id);
  }
  // Tippen: erst den ganzen Text, dann das nächste Bild
  function weiterblaettern() {
    if (Date.now() < blaettern) return;
    if (BK.Kino.allesZeigen()) { blaettern = Date.now() + 350; return; }
    if (++bildNr < folge.length) zeigeBild(); else folgeEnde();
  }
  // Vor dem ersten Ligakampf kommt einmal die Vorgeschichte
  function zumKampfbild() {
    if (!geschichte.vorgeschichteFehlt()) return zeige('vor-schirm');
    erzaehle(BK.Geschichte.VORGESCHICHTE, roboter, () => { geschichte.vorgeschichteFertig(); zeige('vor-schirm'); });
  }

  // Der Roboter in der Werkstatt, in seiner Farbe
  let figurNr = 0;
  function zeigeFigur(art) {
    const c = $('werk-bild'), nr = ++figurNr, farbe = meta.farbe(art);
    c.dataset.gezeigt = '';
    BK.Bild.laden(arena, [art]).then(() => {
      if (nr !== figurNr || $('werk-schirm').hidden) return;
      BK.Bild.farbe(art, farbe);
      BK.Bild.vorschau(c, art);
      c.dataset.gezeigt = art + ':' + farbe;
    }).catch(() => {});
  }

  function hochkant() { return window.innerHeight > window.innerWidth; }

  // Bildgröße: oben frei für die Leisten; reicht der Zurück-Knopf tiefer, bleibt auch seitlich Platz
  const ort = () => spiel && spiel.gefahr ? spiel.gefahr.arena : 'dock';
  function passeAn() {
    if (!spiel) return;
    const oben = $('feld').getBoundingClientRect().top;
    const leisten = Math.max(...[...document.querySelectorAll('.akku')].map(a => a.getBoundingClientRect().bottom), $('uhr').getBoundingClientRect().bottom) - oben;
    const knopf = ($('pause-knopf').hidden ? $('ende-knopf') : $('pause-knopf')).getBoundingClientRect();
    const frei = Math.ceil(leisten) + 6;
    BK.Bild.groesse($('buehne'), frei, knopf.bottom - oben > frei ? Math.ceil(knopf.right) + 4 : 8, spiel.kaempfer.map(f => f.art), ort());
  }

  function pruefeLage() {
    const h = hochkant() && spiel !== null;
    $('quer-hinweis').hidden = !hochkant();
    if (h !== gequert) { gequert = h; BK.Steuerung.loslassen(); }
    passeAn();
    BK.Kino.passeAn();
    if (!$('werk-schirm').hidden) zeigeFigur(werk);
  }

  function ansage(text, sekunden) {
    $('ansage').textContent = text;
    ansageBis = text && sekunden ? ansageUhr + sekunden : 0;
  }

  function puls(knopf) {
    for (const el of document.querySelectorAll('.knopf')) el.classList.toggle('puls', el.dataset.knopf === knopf);
  }

  // Die Bilder laden schon auf den Auswahlbildern. Ist man schneller, steht kurz "Lädt ..." im Knopf.
  let laedt = false;
  function oeffne(neuesSpiel, knopf, gefragt) {
    BK.Ton.wecken();
    if (laedt) return;
    // Am PC ins Vollbild. Fragt der Browser um Erlaubnis, beginnt der Kampf erst nach der Antwort.
    const frage = gefragt ? null : BK.Vollbild.hinein();
    if (frage) {
      const text = knopf.textContent, da = SCHIRME.find(id => !$(id).hidden);
      laedt = true; knopf.textContent = 'Oben „Zulassen“ anklicken';
      frage.then(() => { laedt = false; knopf.textContent = text; if (!da || !$(da).hidden) oeffne(neuesSpiel, knopf, true); });
      return;
    }
    const wo = neuesSpiel.gefahr ? neuesSpiel.gefahr.arena : 'dock', arten = neuesSpiel.kaempfer.map(f => f.art);
    if (BK.Bild.bereit(wo, arten)) { zeigeKampf(neuesSpiel); return; }
    laedt = true;
    const alt = knopf.textContent, w = setTimeout(() => { knopf.textContent = 'Lädt ...'; }, 150);
    const fertig = () => { clearTimeout(w); knopf.textContent = alt; laedt = false; };
    // Wer während des Ladens zurückgeht, bekommt keinen Kampf mehr
    const offen = SCHIRME.find(id => !$(id).hidden);
    const nochDa = () => !offen || !$(offen).hidden;
    BK.Bild.laden(wo, arten).then(() => { fertig(); if (nochDa()) zeigeKampf(neuesSpiel); }, () => { fertig(); knopf.textContent = 'Nochmal versuchen'; });
  }

  let vollVersucht = false;                 // je Kampf nur einmal
  function zeigeKampf(neuesSpiel, zuZweit) {
    vollVersucht = BK.Vollbild.voll();
    spiel = neuesSpiel; duell = zuZweit || null; ich = duell ? duell.ich : 0;
    zeige(null); $('ergebnis').hidden = true; $('kampf').hidden = false; $('ende-knopf').hidden = false;
    const uebung = spiel.modus === 'uebung', meins = spiel.kaempfer[0].art;
    if (duell) BK.Bild.farbe(meins, duell.farben[0], spiel.kaempfer[1].art, duell.farben[1]);
    else BK.Bild.farbe(meins, meta.farbe(meins));
    $('zz-stockt').hidden = true;
    $('zz-seite').hidden = !duell; $('zz-seite').className = ich ? 'rechts' : 'links';
    $('zz-seite').textContent = 'Das bist du!';
    $('hinweis').hidden = !uebung;
    $('uhr').style.visibility = uebung ? 'hidden' : '';
    $('spezial-knopf').classList.remove('bereit');
    for (let i = 0; i < 2; i++) {
      $('name' + i).textContent = nameVon(i) + (duell && i === ich ? ' (du)' : '');
      $('name' + i).closest('.akku').classList.toggle('ich', !!duell && i === ich);
      $('akku' + i).dataset.wert = ''; $('funken' + i).dataset.wert = '';
      $('punkte' + i).hidden = uebung;
    }
    ansage(''); puls(null);
    BK.Bild.leeren();
    passeAn();
    BK.Steuerung.start();
    pause.spielt(true);
    if (uebung) uebungsText();
    anzeigen();
    zuletzt = 0;
    cancelAnimationFrame(rahmen);
    rahmen = requestAnimationFrame(bild);
  }

  // gleich gegen gleich: der Gegner heißt "Bo 2"
  const nameVon = i => BK.ROBOTER[spiel.kaempfer[i].art].name + (i && spiel.kaempfer[0].art === spiel.kaempfer[1].art ? ' 2' : '');
  const saat = () => (Date.now() % 100000) + 1;
  function gegnerArt() {
    if (gegner !== 'zufall') return gegner;
    const alle = Object.keys(BK.ROBOTER);
    return alle[Math.floor(Math.random() * alle.length)];
  }

  // Ein Kampf: frei (eigene Wahl) oder der nächste der Liga. Der Ausbau wirkt in beiden,
  // nur die Liga-Gegner sind im selben Maß ausgebaut.
  function starteKampf(knopf) {
    const stand = kontext === 'liga' ? meta.liga(roboter) : null;
    if (kontext === 'liga' && !stand) { beende(); return; }
    const k = stand ? BK.Meta.gegner(roboter)[stand.kampf] : { art: gegnerArt(), arena: arena };
    const s = BK.Logik.neuKampf(roboter, stand ? stand.stufe : stufe, saat(), null, k.arena, k.art);
    const plus = BK.Meta.plus(meta.ausbau(roboter));
    BK.Logik.ausbau(s, 0, plus);
    if (stand) BK.Logik.ausbau(s, 1, plus);
    oeffne(s, knopf || $('frei-knopf'));
  }
  function starteUebung(weiter, knopf) {
    danach = weiter;
    const s = BK.Logik.neuUebung(roboter, saat());
    BK.Logik.ausbau(s, 0, BK.Meta.plus(meta.ausbau(roboter)));
    oeffne(s, knopf || $('frei-knopf'));
  }
  // Vor dem allerersten Kampf kommt die Übung
  function starte(art, knopf) {
    kontext = art;
    if (hole('uebung') === 'fertig') starteKampf(knopf); else starteUebung(() => starteKampf(knopf), knopf);
  }

  function uebungVorbei() {
    merke('uebung', 'fertig');
    const weiter = danach;
    danach = null;
    if (weiter) weiter(); else beende();
  }

  // Zurück aus Kampf und Ergebnis: eine Stufe, dorthin, wo der Kampf gestartet wurde
  function raeumeAb() {
    cancelAnimationFrame(rahmen);
    spiel = null; danach = null; duell = null; ich = 0;
    BK.Steuerung.stopp();
    pause.spielt(false); $('zz-pause').hidden = true;
    puls(null); ansage('');
    $('kampf').hidden = true; $('ergebnis').hidden = true;
  }
  function beende() {
    const zuZweit = !!duell;
    raeumeAb();
    if (zuZweit) { zuzweit.zurueck(); return; }
    zeige(kontext === 'liga' ? (meta.liga(roboter) ? 'vor-schirm' : 'start-schirm') : 'gegner-schirm');
  }

  const TEXTE = ['1 von 4: Tipp auf „Schlag“!', '2 von 4: Jetzt „Tritt“!', '3 von 4: Lauf weg, wenn er zuschlägt. Dann deckst du dich.', '4 von 4: Deine Leiste ist voll. Tipp auf „Spezial“!'];
  function uebungsText(text) { $('hinweis-text').textContent = text || TEXTE[spiel.uebung.schritt]; }

  // Welcher Knopf soll in der Übung pulsieren?
  function uebungsPuls() {
    const u = spiel.uebung, a = spiel.kaempfer[0], b = spiel.kaempfer[1];
    if (u.erledigt >= 0 || u.fertig) return puls(null);
    if (u.schritt === 2) return puls((b.aktion === 'schlag' || b.aktion === 'tritt') && !b.getroffen ? 'links' : null);
    const art = u.schritt === 0 ? 'schlag' : u.schritt === 1 ? 'tritt' : 'spezial';
    const weit = art === 'spezial' ? BK.ROBOTER[a.art].spezial.weite * 0.9 : BK.ROBOTER[a.art][art].reichweite + BK.ROBOTER[b.art].breite * 0.55 - 8;
    puls(b.x - a.x > weit ? 'rechts' : art);
  }

  function punkte(i) {
    const n = BK.WERTE.siegRunden, el = $('punkte' + i), wert = String(spiel.punkte ? spiel.punkte[i] : 0);
    if (el.dataset.wert === wert && el.childElementCount === n) return;
    el.dataset.wert = wert; el.textContent = '';
    for (let k = 0; k < n; k++) {
      const p = document.createElement('i');
      // die Punkte füllen sich von außen zur Mitte
      if (i === 0 ? k < +wert : n - 1 - k < +wert) p.className = 'gewonnen';
      el.appendChild(p);
    }
  }

  function anzeigen() {
    for (let i = 0; i < 2; i++) {
      const f = spiel.kaempfer[i], p = Math.max(0, f.akku / f.plus.akku * 100), el = $('akku' + i), w = p.toFixed(1);
      if (el.dataset.wert !== w) {
        el.dataset.wert = w; el.style.width = w + '%';
        el.className = p > 50 ? 'voll' : p > 25 ? 'halb' : 'knapp';
      }
      punkte(i);
      const fu = $('funken' + i), teil = Math.min(1, f.funken / BK.WERTE.funkenVoll), ft = (teil * 100).toFixed(1);
      if (fu.dataset.wert !== ft) { fu.dataset.wert = ft; fu.style.width = ft + '%'; fu.className = teil >= 1 ? 'voll' : ''; }
    }
    $('spezial-knopf').classList.toggle('bereit', BK.Spezial.bereit(spiel.kaempfer[ich]));
    if (duell) {
      const ruht = pause.steht(), weg = zuzweit.fehlt(), text = weg ? 'Das andere Gerät ist kurz weg. Es wird gesucht.' : 'Pause für beide Geräte';
      if ($('zz-pause').hidden === ruht) $('zz-pause').hidden = !ruht;
      if ($('zz-pause').textContent !== text) $('zz-pause').textContent = text;
      if ($('pause-weiter').disabled !== weg) $('pause-weiter').disabled = weg;
      const seite = spiel.phase !== 'bereit' || spiel.runde > 1;
      if ($('zz-seite').hidden !== seite) $('zz-seite').hidden = seite;
      // kurze Aussetzer merkt man kaum, erst ein längerer bekommt einen Hinweis
      const wartet = spiel.phase !== 'fertig' && !ruht && duell.gl.steht() > 0.4;
      if ($('zz-stockt').hidden === wartet) $('zz-stockt').hidden = !wartet;
    }
    const zeit = spiel.modus === 'kampf' ? String(Math.ceil(spiel.zeitRest - 1e-6)) : '';
    if ($('uhr').textContent !== zeit) $('uhr').textContent = zeit;
  }

  // Ergebnis: Schrauben, Siege und der Liga-Fortschritt werden hier sofort gespeichert
  function zeigeErgebnis() {
    if (duell) { zuzweit.zuEnde(); ergebnisZuZweit(); } else ergebnisAllein();
    pause.spielt(false); $('zz-pause').hidden = true;
    ansage(''); $('ergebnis').hidden = false; $('ende-knopf').hidden = true;
    BK.Steuerung.stopp();
    // kurz warten, damit ein noch hämmernder Daumen nicht sofort weiterdrückt
    freiAb = Date.now() + 500;
  }
  // Zu zweit: keine Schrauben, keine gezählten Siege. Wird neu gefüllt, wenn das andere Gerät geht.
  function ergebnisZuZweit() {
    const grund = zuzweit.grund();
    $('ergebnis-titel').textContent = spiel.sieger === ich ? 'Gewonnen!' : 'Knapp verloren';
    $('ergebnis-stand').textContent = 'Runden ' + spiel.punkte[ich] + ' : ' + spiel.punkte[1 - ich];
    $('ergebnis-lohn').textContent = grund;
    $('nochmal-knopf').textContent = 'Nochmal'; $('nochmal-knopf').hidden = !!grund;
  }
  function ergebnisAllein() {
    const gewonnen = spiel.sieger === 0, meins = spiel.kaempfer[0].art;
    if (gewonnen) merke('siege.' + meins + '.' + spiel.stufe, siege(meins, spiel.stufe) + 1);
    const lohn = meta.lohn(gewonnen);
    nachSieg = kontext === 'liga' ? meta.ergebnis(meins, gewonnen) : null;
    $('ergebnis-titel').textContent = gewonnen ? 'Gewonnen!' : 'Knapp verloren';
    $('ergebnis-stand').textContent = 'Runden ' + spiel.punkte[0] + ' : ' + spiel.punkte[1];
    $('ergebnis-lohn').innerHTML = '+' + lohn + ' ' + SCHRAUBE + (nachSieg && nachSieg.neuFrei ? ' · ' + BK.ROBOTER[nachSieg.neuFrei].name + ' ist jetzt dabei!' : '');
    $('nochmal-knopf').textContent = kontext === 'liga' && gewonnen ? 'Weiter' : 'Nochmal';
    $('nochmal-knopf').hidden = false;
  }

  function nochmal() {
    if (Date.now() < freiAb || !spiel) return;
    if (duell) return zuzweit.nochmal();
    if (kontext === 'liga' && spiel.sieger === 0) {          // weiter: nächster Gegner oder das Siegerbild
      const geschafft = nachSieg && nachSieg.geschafft;
      cancelAnimationFrame(rahmen); spiel = null; BK.Steuerung.stopp();
      $('kampf').hidden = true; $('ergebnis').hidden = true;
      if (!geschafft) return zeige('vor-schirm');
      geschichte.merkeSieger(roboter);
      erzaehle(['morgen'], roboter, () => zeige('sieger-schirm'));
    } else starteKampf($('nochmal-knopf'));
  }

  function reagiere(e) {
    BK.Bild.ereignis(e, spiel.kaempfer);
    // Treffer und Gedeckt klingen nach dem, der trifft; alles andere nach dem eigenen Roboter
    BK.Ton.spiele(e.art2 && e.typ !== 'spezialTreffer' && e.typ !== 'spezialDaneben' ? e.typ + '-' + e.art2 : e.typ === 'spezialTreffer' ? 'treffer' : e.typ, BK.ROBOTER[e.art].ton);
    // Beim allerersten Mal mit voller Leiste: einmal erklären
    if (e.typ === 'spezialBereit' && e.wer === ich && hole('spezialhinweis') !== 'gezeigt') { merke('spezialhinweis', 'gezeigt'); ansage('Spezial ist bereit!', 2); }
    if (e.anlauf) BK.Ton.spiele('anlauf', 1);
    if (e.typ === 'warnung') ansage(BK.GEFAHREN[e.art2].ruf, 1.3);
    else if (e.typ === 'zaehl') ansage(String(e.zahl));
    else if (e.typ === 'los') ansage('Los!', 0.7);
    else if (e.typ === 'runde') ansage('');
    else if (e.typ === 'rundenende') {
      const vorweg = spiel.zeitAbgelaufen ? 'Zeit! ' : '';
      ansage(vorweg + (e.sieger < 0 ? 'Gleichstand – nochmal!' : 'Runde für ' + (duell && e.sieger === ich ? 'dich' : nameVon(e.sieger)) + '!'));
    } else if (e.typ === 'ende') zeigeErgebnis();
    else if (e.typ === 'richtig') uebungsText('Richtig!');
    else if (e.typ === 'nochmal') uebungsText('Fast! Halte den Pfeil ◀, wenn er ausholt.');
    else if (e.typ === 'uebungSchritt') uebungsText();
  }

  function bild(jetzt) {
    if (!spiel) return;
    rahmen = requestAnimationFrame(bild);
    const dt = zuletzt ? Math.min(0.1, (jetzt - zuletzt) / 1000) : 1 / 60;
    zuletzt = jetzt;
    if (hochkant() || document.hidden) return;
    if (!duell && pause.steht()) { BK.Bild.zeichne(spiel, 0); return; }
    if (!pause.steht()) ansageUhr += dt;
    if (ansageBis && ansageUhr >= ansageBis) ansage('');
    if (duell) { duell.gl.vorruecken(dt, BK.Steuerung.eingabe); zuzweit.nachBild(); pauseFolgt(); }
    else BK.Logik.takt(spiel, dt, BK.Steuerung.eingabe);
    const liste = spiel.ereignisse.splice(0);
    for (const e of liste) {
      if (e.typ === 'uebungFertig') { uebungVorbei(); return; }
      reagiere(e);
    }
    BK.Bild.zeichne(spiel, spiel.pause ? 0 : dt);
    anzeigen();
    if (spiel.modus === 'uebung') uebungsPuls();
  }

  // Auch als zweiter Finger (während ein Pfeil gedrückt ist), dann kommt kein "click"
  function tipp(el, tue) {
    el.addEventListener('click', tue);
    el.addEventListener('touchend', e => {
      const t = e.changedTouches[0], r = el.getBoundingClientRect();
      if (e.cancelable) e.preventDefault();
      if (t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom) tue();
    });
  }

  // Pause (js/pause.js). Allein steht nur die Bildschleife. Zu zweit geht der Wunsch über den Gleichlauf an beide Geräte,
  // und jedes zeigt das Pausenbild, sobald der gemeinsame Kampf wirklich steht.
  let folgt = false;
  const pause = window.Pause.neu({
    nach: $('ende-knopf'),
    anhalten: () => { BK.Steuerung.loslassen(); if (duell && !folgt) duell.gl.pause(true); },
    weiter: () => { BK.Steuerung.loslassen(); if (duell && !folgt) duell.gl.pause(false); },
    zurueck: () => { if (spiel) beende(); },
    darfWeiter: () => !hochkant() && !(duell && zuzweit.fehlt()),
    taste: { code: 'KeyP', text: 'oder Taste P' }          // die Leertaste ist hier der Spezialangriff
  });
  function pauseFolgt() {
    if (spiel.phase === 'fertig' || duell.gl.pauseOffen() || !!spiel.pause === pause.steht()) return;
    folgt = true;
    if (spiel.pause) pause.anhalten(); else pause.weiter();
    folgt = false;
  }

  // Zu zweit an zwei Geräten. Einstieg ist die Seite "Zu zweit" (Adresse mit &zuzweit), dorthin führt auch "Zurück".
  const zuzweit = BK.ZuZweit.neu({
    zeige: zeige, offen: () => SCHIRME.find(id => !$(id).hidden), hole: hole, merke: merke, farbe: meta.farbe, knoepfe: knoepfe, kopf: kopf,
    laden: BK.Bild.laden,
    kampf: d => { kontext = 'duell'; zeigeKampf(d.spiel, d); },
    anhalten: () => pause.anhalten(),
    schluss: raeumeAb,
    ergebnis: () => { if (duell && spiel) ergebnisZuZweit(); },
    start: () => { location.href = '../../zuzweit/index.html?v=202612281418'; }
  });

  const klick = (id, tue) => $(id).addEventListener('click', tue);
  BK.Steuerung.init($('kampf'));
  // Startbild
  klick('liga-knopf', () => { if (!meta.liga(roboter)) meta.beginne(roboter, stufe); zumKampfbild(); });
  klick('liga-neu', () => { meta.abbrechen(roboter); zeige('start-schirm'); });
  klick('liga-geschichte', () => erzaehle(geschichte.gesehen(), geschichte.sieger(), () => zeige('start-schirm')));
  klick('frei-knopf', () => { arena = loseArena(); zeige('gegner-schirm'); });
  klick('werkstatt-knopf', () => { werk = roboter; zeige('werk-schirm'); });
  // Zurück: immer genau eine Stufe
  klick('menue-knopf', () => { location.href = '../../index.html?v=202612281418'; });
  klick('gegner-zurueck', () => zeige('start-schirm'));
  klick('vor-zurueck', () => zeige('start-schirm'));
  klick('geschichte-zurueck', () => zeige('start-schirm'));
  klick('ueberspringen-knopf', () => folgeEnde());
  klick('geschichte-schirm', e => { if (!e.target.closest('button')) weiterblaettern(); });
  klick('vor-schirm', e => { if (!e.target.closest('button')) BK.Kino.allesZeigen(); });
  klick('sieger-zurueck', () => zeige('start-schirm'));
  klick('werk-zurueck', () => zeige('start-schirm'));
  klick('fertig-knopf', () => { if (Date.now() >= freiAb) beende(); });
  tipp($('ende-knopf'), () => { if (spiel) beende(); });
  tipp($('weiter-knopf'), () => { if (spiel && spiel.modus === 'uebung') uebungVorbei(); });
  // Losspielen
  klick('vor-start', () => starte('liga', $('vor-start')));
  klick('nochmal-knopf', nochmal);
  window.addEventListener('keydown', e => {
    if (e.code !== 'Escape') return;
    e.preventDefault();
    if (spiel) return beende();
    const offen = SCHIRME.find(id => !$(id).hidden);
    if (offen) $(offen).querySelector('.zurueck-knopf').click();
  });
  window.addEventListener('pointerdown', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('touchend', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('keydown', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('resize', pruefeLage);
  window.addEventListener('orientationchange', () => setTimeout(pruefeLage, 250));
  document.addEventListener('visibilitychange', () => { zuletzt = 0; if (document.hidden) pause.anhalten(); });
  // Am PC: Liegt ein anderes Fenster oder das Startmenü vorn, oder wurde das Vollbild verlassen, macht der Kampf Pause
  window.addEventListener('blur', () => setTimeout(() => {
    if (spiel && !document.hasFocus() && !window.matchMedia('(pointer: coarse)').matches) pause.anhalten();
  }, 30));
  document.addEventListener('fullscreenchange', () => { if (spiel && !document.fullscreenElement) pause.anhalten(); });
  // Zu zweit beginnt der Kampf ohne eigenen Klick: Dann geht es mit dem ersten Tastendruck ins Vollbild
  window.addEventListener('keydown', e => { if (duell && !vollVersucht && e.code !== 'Escape') { vollVersucht = true; BK.Vollbild.hinein(); } });
  if (/[?&]zuzweit\b/.test(location.search)) zuzweit.oeffnen(); else zeige('start-schirm');
  pruefeLage();

  // Für die Prüfungen
  vorab();
  window.BlechkrawallTest = { spiel: () => spiel, starte: (wen, wo) => { kontext = 'frei'; if (wen) gegner = wen; if (wo) arena = wo; starteKampf(); }, arena: () => arena, uebung: () => { kontext = 'frei'; starteUebung(null); }, beende: beende, meta: meta, duell: () => duell, zuzweit: zuzweit, pause: pause };
})();
