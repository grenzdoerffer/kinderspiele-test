// Sprachwahl oben rechts auf der Startseite; die Liste kommt aus js/sprache.js
(function () {
  'use strict';
  var kasten = document.getElementById('sprachwahl'), knopf = document.getElementById('sprache-knopf');
  function flagge(k) { return '<svg class="flagge" viewBox="0 0 30 20" aria-hidden="true">' + Sprache.alle[k].flagge + '</svg>'; }
  knopf.innerHTML = flagge(Sprache.jetzt);
  function zu() { kasten.hidden = true; knopf.focus({ preventScroll: true }); }
  Object.keys(Sprache.alle).forEach(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.lang = k; b.setAttribute('translate', 'no'); b.innerHTML = flagge(k) + '<span>' + Sprache.alle[k].name + '</span>';
    if (k === Sprache.jetzt) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', function () { if (k === Sprache.jetzt) zu(); else Sprache.setze(k); });
    kasten.firstElementChild.appendChild(b);
  });
  knopf.addEventListener('click', function () { kasten.hidden = false; kasten.querySelector('[aria-current]').focus({ preventScroll: true }); });
  kasten.addEventListener('click', function (e) { if (e.target === kasten) zu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kasten.hidden) zu(); });
})();
