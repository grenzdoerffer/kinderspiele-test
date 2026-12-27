// Liederheft: zeigt Inhaltsverzeichnis und je Lied eine große Ansicht. Kein Netz, kein Ton.
(function () {
  var verz = document.getElementById('verzeichnis');
  var ansicht = document.getElementById('ansicht');
  var aktuell = -1;

  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text != null) e.textContent = text;
    return e;
  }

  function liedKnoten(l, mitUeberschrift) {
    var box = el('article', 'lied');
    box.appendChild(el('h2', null, l.nr + '. ' + l.titel));
    if (l.von) box.appendChild(el('p', 'von', 'Text von: ' + l.von));
    l.strophen.forEach(function (s) {
      var p = el('p', 'strophe');
      s.forEach(function (z) { p.appendChild(el('span', null, z)); });
      box.appendChild(p);
    });
    return box;
  }
  window.liedKnoten = liedKnoten;

  function liste() {
    var ol = document.getElementById('liste');
    LIEDER.forEach(function (l, i) {
      var li = el('li');
      var a = el('a');
      a.href = '#' + l.id;
      a.appendChild(el('span', 'nr', l.nr + '.'));
      a.appendChild(el('span', null, l.titel));
      a.addEventListener('click', function (ev) { ev.preventDefault(); zeige(i); });
      li.appendChild(a);
      ol.appendChild(li);
    });
  }

  function zeige(i) {
    aktuell = i;
    var l = LIEDER[i];
    var inhalt = document.getElementById('lied');
    inhalt.innerHTML = '';
    inhalt.appendChild(liedKnoten(l));
    document.getElementById('zahl').textContent = l.nr + ' von ' + LIEDER.length;
    document.getElementById('vor').disabled = i === 0;
    document.getElementById('weiter').disabled = i === LIEDER.length - 1;
    verz.hidden = true; ansicht.hidden = false;
    history.replaceState(null, '', '#' + l.id);
    window.scrollTo(0, 0);
  }

  function zumVerzeichnis() {
    aktuell = -1;
    ansicht.hidden = true; verz.hidden = false;
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }

  document.getElementById('vor').addEventListener('click', function () { if (aktuell > 0) zeige(aktuell - 1); });
  document.getElementById('weiter').addEventListener('click', function () { if (aktuell < LIEDER.length - 1) zeige(aktuell + 1); });
  document.getElementById('zurueck-lied').addEventListener('click', zumVerzeichnis);
  document.addEventListener('keydown', function (ev) {
    if (aktuell < 0) return;
    if (ev.key === 'ArrowRight' && aktuell < LIEDER.length - 1) zeige(aktuell + 1);
    else if (ev.key === 'ArrowLeft' && aktuell > 0) zeige(aktuell - 1);
    else if (ev.key === 'Escape') zumVerzeichnis();
  });

  liste();
  function route() {
    var id = location.hash.slice(1);
    for (var i = 0; i < LIEDER.length; i++) if (LIEDER[i].id === id) { zeige(i); return; }
    if (aktuell >= 0) zumVerzeichnis();
  }
  window.addEventListener('hashchange', route);
  route();
})();
