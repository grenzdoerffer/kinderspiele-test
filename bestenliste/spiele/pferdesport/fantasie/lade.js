// Ladebild der Fantasiepferde: Falter bringen dem grauen Tal die Farbe zurück, fünf Kristalle zeigen den echten Fortschritt.
// Farbe im Bild: Programmteile bis 25 %, Bilder bis 40 %, Pferd und Tal bauen bis 50 %, Grafikkarte vorbereiten bis 100 % (spiel.js).
(function () {
  'use strict';
  const VER = (document.currentScript.src.split('?')[1] || ''), an = VER ? '?' + VER : '', ort = document.getElementById('laden');
  const KRISTALL = '<path d="M12 1l6 7-6 15L6 8z" fill="#7fe3f2"/><path d="M12 1l6 7h-6z" fill="#c9f7ff"/><path d="M12 8h6l-6 15z" fill="#48b4d6"/><path d="M12 1L6 8h6z" fill="#fff"/>';
  const lade = window.Ladebild.neu({
    ort, bild: 'karte.webp' + an, falter: 'bilder/falter.webp' + an, zeichen: KRISTALL, schluss: 'Danke fürs Warten! Das Tal ist wach.',
    saetze: ['Das Tal reckt und streckt sich …', 'Die Falter malen, so schnell sie können.', 'Die Einhörner werden noch gekämmt.', 'Jemand sucht noch seinen linken Flügel.', 'Den Blumen fällt ihre Farbe wieder ein.', 'Der Sattel wird ein letztes Mal poliert.', 'Ein Einhorn hat noch Eibrot im Bart.', 'Die Kristalle werden nach Größe sortiert.', 'Der Regenbogen hängt noch schief.', 'Psst, die Fohlen schlafen noch.']
  });
  // Ungefähre Größe der Programmteile; was hier fehlt, zählt nicht mit
  const GROSS = { 'three.min': 7, form: 13, sattel: 7, 'nord-figuren': 15, pferd: 2, welt: 1, spiel: 1 }, SUMME = 46, BILDER = 21;
  let teile = 0, bilder = 0;
  document.addEventListener('load', e => { const t = e.target; if (t.tagName !== 'SCRIPT') return; const m = /([^/]+)\.js/.exec(t.src); teile += m && GROSS[m[1]] || 0; lade.stand(.25 * Math.min(1, teile / SUMME)); }, true);
  window.FantasieLade = Object.assign({}, lade, {
    bild: () => { bilder++; lade.stand(.25 + .15 * Math.min(1, bilder / BILDER)); },
    fertig: () => { ort.className = 'geht'; lade.fertig(); setTimeout(() => { ort.hidden = true; }, 340); }
  });
})();
