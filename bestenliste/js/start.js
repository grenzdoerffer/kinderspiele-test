// Startseite: Spiele, die allein und zu zweit gehen, fragen beim Antippen kurz nach (Kachel mit data-zweit).
// "Zu zweit" öffnet dieselbe Adresse mit &zuzweit, so wie früher die Seite "Multiplayer".
(function () {
  'use strict';
  var wahl = document.getElementById('wahl'), allein = document.getElementById('wahl-allein'), zweit = document.getElementById('wahl-zweit'), von = null;
  function zu() { wahl.hidden = true; if (von) von.focus({ preventScroll: true }); von = null; }
  document.getElementById('kacheln').addEventListener('click', function (e) {
    var k = e.target.closest('.kachel[data-zweit]');
    if (!k) return;
    e.preventDefault();
    von = k;
    document.getElementById('wahl-titel').textContent = k.querySelector('.name').textContent;
    allein.href = k.href;
    zweit.href = k.href + '&zuzweit';
    zweit.querySelector('small').textContent = k.dataset.zweit;
    wahl.hidden = false;
    allein.focus({ preventScroll: true });
  });
  document.getElementById('wahl-zu').addEventListener('click', zu);
  wahl.addEventListener('click', function (e) { if (e.target === wahl) zu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !wahl.hidden) zu(); });
  window.addEventListener('pageshow', function () { wahl.hidden = true; });   // nach "Zurück" steht wieder die Startseite da
})();
