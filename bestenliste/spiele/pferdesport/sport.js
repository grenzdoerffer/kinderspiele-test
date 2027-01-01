// Startbild und Ortswahl für alle Sportarten: erst die Sportart antippen, dann den Ort, der sofort startet. Die Stufe steht darüber.
// Jede Sportart meldet sich mit Sport.menue an: { titel, orte: [{ id, name, url }], stufen: [{ id, name }], ort(), stufe(),
// waehleOrt(id), waehleStufe(id), rekord(), tipp(), tasten, los() }. Gemerkt wird die letzte Sportart, voreingestellt ist Springreiten.
// Dazu die eine Pause-Taste (js/pause.js) für alle Sportarten: Jede meldet mit pauseFuer an, was beim Anhalten geschieht.
(function (wurzel) {
  'use strict';
  const KEY = 'kinderspiele.pferdesport.sportart';
  let art = 'springen';
  try { const a = localStorage.getItem(KEY); if (a === 'galopp' || a === 'hindernis') art = a; } catch (e) { /* ignorieren */ }
  if (/[?&]zuzweit\b/.test(location.search)) art = 'galopp';     // über die Seite "Zu zweit", wird nicht gemerkt
  const hoerer = [], menues = {}, el = function (id) { return document.getElementById(id); };
  let seite = 'haupt';
  wurzel.Sport = {
    art: function () { return art; },
    rennen: function () { return art !== 'springen'; },             // Galopprennen oder Hindernisrennen (renn-spiel.js)
    hindernis: function () { return art === 'hindernis'; },
    waehlen: function (neu) {
      art = neu === 'galopp' || neu === 'hindernis' ? neu : 'springen';
      try { localStorage.setItem(KEY, art); } catch (e) { /* ignorieren */ }
      wurzel.Sport.zeigen(seite);
      hoerer.forEach(function (f) { f(art); });
    },
    // Welches Menü ist zu sehen: 'haupt' (Sportarten), 'ort' (Ort und Stufe), 'wahl' ("Pferd und Farbe" der gewählten Sportart) oder '' (keins)?
    seite: function () { return seite; },
    zeigen: function (neu) {
      seite = neu;
      el('haupt').hidden = seite !== 'haupt';
      el('start-schirm').hidden = seite !== 'wahl' || art !== 'springen';
      el('renn-start').hidden = seite !== 'wahl' || art === 'springen';
      el('ort-schirm').hidden = seite !== 'ort';
      if (seite === 'ort') wurzel.Sport.zeichnen();
    },
    menue: function (sportart, m) { menues[sportart] = m; },
    menueVon: function (sportart) { return menues[sportart]; },
    zeichnen: ortZeichnen,
    beiWechsel: function (f) { hoerer.push(f); },
    // regeln: { anhalten, weiter, zurueck, darfWeiter } wie in js/pause.js
    pauseFuer: function (sportart, regeln) { fuer[sportart] = regeln; },
    pause: null,
    pauseText: function (text) { zeile.textContent = text || ''; }          // Zeile unter "Pause", nur zu zweit
  };
  const fuer = {};

  function ortZeichnen() {
    const m = menues[art];
    if (!m || seite !== 'ort') return;
    el('ort-titel').textContent = m.titel;
    el('rekord').textContent = m.rekord();
    const reihe = function (feld, liste, gewaehlt, tipp, klasse) {
      const marke = art + '/' + feld.id;
      if (feld.dataset.marke !== marke) {
        feld.dataset.marke = marke; feld.textContent = '';
        feld.style.setProperty('--n', liste.length > 6 ? Math.ceil(liste.length / 2) : liste.length); feld.classList.toggle('zweireihig', liste.length > 6);
        liste.forEach(function (e) {
          const b = document.createElement('button'), s = document.createElement('span');
          b.type = 'button'; b.className = klasse; b.dataset.id = e.id; s.textContent = e.name; b.appendChild(s);
          if (e.zusatz) { const k = document.createElement('small'); k.textContent = e.zusatz; s.appendChild(k); }
          b.style.setProperty('--bild', 'url(' + new URL(e.url, location.href).href + ')');
          b.addEventListener('click', function () { wurzel.Ton.wecken(); tipp(e.id); });
          feld.appendChild(b);
        });
      }
      Array.prototype.forEach.call(feld.children, function (b) {
        const an = b.dataset.id === gewaehlt;
        b.classList.toggle('gewaehlt', an);
        if (klasse === 'stufenknopf') b.setAttribute('aria-pressed', an ? 'true' : 'false');
      });
    };
    reihe(el('stufen'), m.stufen, m.stufe(), function (id) { menues[art].waehleStufe(id); ortZeichnen(); }, 'stufenknopf');
    reihe(el('orte'), m.orte, m.ort(), function (id) { menues[art].waehleOrt(id); menues[art].los(); }, 'ortkarte');
    const tipp = m.tipp();                           // die Erklärung steht nur bis zum ersten Rekord da, die Tasten am PC bleiben
    el('tipp-text').textContent = tipp; el('tipp-text').hidden = !tipp;
    el('tipp-pc').textContent = m.tasten;
    el('tipp').hidden = !tipp && document.body.classList.contains('touch');
  }
  Array.prototype.forEach.call(document.querySelectorAll('.sportkarte[data-sport]'), function (b) {
    b.addEventListener('click', function () { wurzel.Ton.wecken(); wurzel.Sport.waehlen(b.dataset.sport); wurzel.Sport.zeigen('ort'); });
  });
  el('ort-zurueck').addEventListener('click', function () { wurzel.Sport.zeigen('haupt'); });
  el('aussehen-knopf').addEventListener('click', function () { wurzel.Ton.wecken(); wurzel.Sport.zeigen('wahl'); });
  const pause = wurzel.Pause.neu({
    nach: el('ende-knopf'),
    anhalten: function () { fuer[art].anhalten(); },
    weiter: function () { fuer[art].weiter(); },
    zurueck: function () { fuer[art].zurueck(); },
    darfWeiter: function () { return fuer[art].darfWeiter(); }
  });
  wurzel.Sport.pause = pause;
  el('spiel').insertBefore(el('pause-knopf'), el('haupt'));          // aus der Leiste vom Springreiten heraus, gilt für beide
  const zeile = document.createElement('p');
  zeile.id = 'pause-zeile';
  zeile.setAttribute('role', 'status');
  el('pause').insertBefore(zeile, el('pause-weiter'));
})(this);
