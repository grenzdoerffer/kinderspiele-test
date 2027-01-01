// Hinweis auf die Kaffeekasse auf dem Schlussbild der Spiele, direkt unter "Nochmal". Kein Spiel ruft etwas davon auf,
// es genügt eine Zeile am Ende der Seite:
//   <script src="../../js/kaffeekasse.js" data-nach="#nochmal"></script>
// data-nach: Knopf oder Knopfreihe, unter der der Hinweis stehen soll (CSS-Auswahl, auch mehrere). Er ist mit dem Schlussbild
// zu sehen und geht mit ihm weg; ist der Knopf davor ausgeblendet, ist er es auch.
// data-baut="#…": Kasten, dessen Inhalt das Spiel jedes Mal neu aufbaut (Kartenrunde).
// data-frei: Auf den kleinen Karten ist kein Platz (Tic-Tac-Toe, Vier Ballons). Der Hinweis steht dann einmal in der freien Ecke
// neben dem Spielfeld, solange "Nochmal" zu sehen ist.
// Nur auf der Webseite: Überall sonst (App, andere Adressen) passiert nichts. In die App gehört diese Datei nicht. Lädt nichts nach.
(function () {
  'use strict';
  var skript = document.currentScript;
  if (!/^(www\.)?spiele-ag\.de$/.test(location.hostname) && !window.KAFFEEKASSE_PROBE) return;
  var ziel = skript.src.replace(/js\/(kaffeekasse)\.js/, '$1.' + 'html');   // die Seite neben dem Ordner js, mit derselben ?v=-Nummer
  var stil = document.createElement('style');
  stil.textContent = '.kaffeehinweis{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;box-sizing:border-box;flex:none;width:100%;max-width:460px;margin:14px auto 0;padding:9px 12px 9px 16px;border-radius:20px;' +
    'background:#fff8e8;color:#3a2a18;font:500 16px/1.3 ui-rounded,"Arial Rounded MT Bold","Segoe UI",system-ui,sans-serif;letter-spacing:normal;text-align:left;text-shadow:none;text-transform:none;-webkit-user-select:none;user-select:none}' +
    '[hidden]+.kaffeehinweis{display:none}.kaffeehinweis>span{flex:1 1 150px}' +
    '.kaffeehinweis>a{flex:none;display:flex;align-items:center;min-height:48px;padding:0 14px;border-radius:24px;background:#6b4426;color:#fff;font:inherit;font-weight:700;text-decoration:none;touch-action:manipulation;cursor:pointer}';
  stil.textContent += '.kaffeehinweis.frei{position:absolute;z-index:5;margin:0;right:calc(env(safe-area-inset-right,0px) + 10px)}.kaffeehinweis.frei[hidden]{display:none}' +
    '@media (orientation:portrait){.kaffeehinweis.frei{top:calc(env(safe-area-inset-top,0px) + 6px)}}' +
    '@media (orientation:portrait) and (max-width:699px){.kaffeehinweis.frei{top:calc(env(safe-area-inset-top,0px) + 70px);width:calc(100% - 20px);padding:6px 10px 6px 14px;font-size:15px}}' +
    '@media (orientation:landscape){.kaffeehinweis.frei{bottom:calc(env(safe-area-inset-bottom,0px) + 12px);width:190px}}' +
    '@media (orientation:landscape) and (max-height:560px){.kaffeehinweis.frei{bottom:auto;top:calc(env(safe-area-inset-top,0px) + 8px);width:auto;padding:6px}.kaffeehinweis.frei>span{display:none}}';
  stil.textContent += '@media (max-height:480px){.kaffeehinweis{margin-top:8px;padding:5px 6px 5px 14px}}';
  // Nach "Ich habe schon gespendet" (kaffeekasse.html) acht Wochen lang nichts zeigen, nur auf diesem Gerät gemerkt
  stil.textContent += '.kaffee-ruhe .kaffeehinweis{display:none!important}';
  document.head.appendChild(stil);
  function ruhe() { var bis = 0; try { bis = +localStorage.getItem('kinderspiele.kaffeekasse.ruhe-bis'); } catch (e) { /* kein Speicher: Hinweis zeigen */ } document.documentElement.classList.toggle('kaffee-ruhe', bis > Date.now()); }
  ruhe(); window.addEventListener('pageshow', ruhe);
  function neu(klasse) {
    var d = document.createElement('div'); d.className = klasse;
    d.innerHTML = '<span>Liebe Erwachsene, wenn euch das Spiel gefällt: Hier geht’s zur Kaffeekasse 😉</span><a>Kaffeekasse</a>';
    d.lastChild.href = ziel;
    return d;
  }
  if (skript.hasAttribute('data-frei')) {
    var knoepfe = Array.prototype.slice.call(document.querySelectorAll(skript.getAttribute('data-nach'))), frei = neu('kaffeehinweis frei');
    var schalten = function () { frei.hidden = !knoepfe.some(function (k) { return !k.hidden && !k.parentElement.hidden; }); };
    var waechter = new MutationObserver(schalten);
    knoepfe.forEach(function (k) { [k, k.parentElement].forEach(function (e) { waechter.observe(e, { attributes: true, attributeFilter: ['hidden'] }); }); });
    schalten(); var feld = knoepfe[0].parentElement.parentElement; feld.insertBefore(frei, feld.firstChild);
    return;
  }
  function einsetzen() {
    Array.prototype.forEach.call(document.querySelectorAll(skript.getAttribute('data-nach')), function (k) {
      if (k.nextElementSibling && k.nextElementSibling.className === 'kaffeehinweis') return;
      k.insertAdjacentElement('afterend', neu('kaffeehinweis'));
    });
  }
  einsetzen();
  var baut = skript.getAttribute('data-baut');
  if (baut) new MutationObserver(einsetzen).observe(document.querySelector(baut), { childList: true });
})();
