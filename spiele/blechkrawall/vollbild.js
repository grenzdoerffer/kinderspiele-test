// Nur am PC in Chrome und Edge: Der Kampf läuft im Vollbild, und dort gehören die Windows-Taste, Strg, Alt, Leertaste und Esc
// dem Spiel (Keyboard Lock, gibt es nur im Vollbild). Alt+Tab bleibt frei, langes Esc verlässt das Vollbild immer.
// iPad, Safari und Firefox kennen die Sperre nicht: Dort passiert hier nichts.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const TASTEN = ['MetaLeft', 'MetaRight', 'ContextMenu', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'Space', 'Escape',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyP'];
  const WARTE_MS = 20000;
  const seite = document.documentElement;
  let sperre = false, fragt = false;

  const kann = () => !!(navigator.keyboard && navigator.keyboard.lock && seite.requestFullscreen) && wurzel.matchMedia('(pointer: fine)').matches;
  const voll = () => document.fullscreenElement === seite;

  // Manche Fassungen fragen einmal um Erlaubnis. Dann wartet der Kampf auf die Antwort.
  if (kann() && navigator.permissions) {
    navigator.permissions.query({ name: 'keyboard-lock' }).then(p => {
      fragt = p.state === 'prompt';
      p.onchange = () => { fragt = p.state === 'prompt'; };
    }).catch(() => {});
  }

  // Nur aus einem Klick oder Tastendruck heraus. Gibt ein Versprechen zurück, wenn der Browser erst fragt, sonst null.
  function hinein() {
    if (!kann() || voll()) return null;
    const frage = fragt;
    const a = Promise.resolve(seite.requestFullscreen({ navigationUI: 'hide' })).catch(() => {});
    const b = Promise.resolve(navigator.keyboard.lock(TASTEN)).then(() => { sperre = true; }, () => { sperre = false; });
    return frage ? Promise.race([Promise.all([a, b]), new Promise(f => setTimeout(f, WARTE_MS))]) : null;
  }
  function hinaus() {
    if (sperre) { sperre = false; navigator.keyboard.unlock(); }
    if (voll()) document.exitFullscreen().catch(() => {});
  }

  BK.Vollbild = { hinein: hinein, hinaus: hinaus, voll: voll, gesperrt: () => sperre && voll() };
})(window);
