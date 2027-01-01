// Eibrot fürs Ladebild: Ei kochen, pellen, Graubrot schmieren, belegen, Schnittlauch.
// Aussehen: css/eibrot.css, Bilder: bilder/eibrot/ (aus dem App-Symbol zerlegt mit werkzeuge/eibrot/zerlegen.py).
//   const e = window.Eibrot.neu(element);
//   e.stand(0.4)   Fortschritt von 0 bis 1;   e.satz()   passender Satz zum Schritt, jedes Mal ein anderer
(function () {
  'use strict';
  const src = document.currentScript.src, ORDNER = src.replace(/js\/eibrot\.js.*$/, 'bilder/eibrot/'), an = src.includes('?') ? src.slice(src.indexOf('?')) : '';
  const EI = 'M230 3C338 3 456 200 456 352C456 498 356 594 230 594C104 594 4 498 4 352C4 200 122 3 230 3Z', ZACK = 'L395 300L340 352L285 296L230 350L175 296L120 352L65 300';
  const SCHALE = '<radialGradient id="eb-sch" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#f7d9b8"/><stop offset=".55" stop-color="#e3ad7c"/><stop offset="1" stop-color="#b87a4b"/></radialGradient>';
  const svg = (klasse, box, inhalt) => '<svg class="' + klasse + '" viewBox="' + box + '" aria-hidden="true">' + inhalt + '</svg>', bild = (n, klasse) => '<img class="eb-' + (klasse || n) + '" src="' + ORDNER + n + '.webp' + an + '" alt="" draggable="false">';
  const BROT = 'M200 40C304 36 396 96 394 196C392 288 330 330 200 332C70 330 8 288 6 196C4 96 96 36 200 40Z';
  const INNEN = 'M200 57C294 54 377 108 375 194C373 272 318 313 200 315C82 313 27 272 25 194C23 108 106 54 200 57Z';
  const BUTTER = 'M92 116C132 90 168 104 204 92C246 82 290 92 318 118C350 142 338 176 350 204C348 246 318 270 280 272C240 290 206 276 170 286C128 288 84 276 66 246C44 222 62 190 52 166C56 140 72 126 92 116Z';
  // Krume vom Graubrot: viele kleine dunkle Poren, an festen Stellen
  const POREN = Array.from({ length: 46 }, (_, i) => { const w = i * 2.4, a = Math.sqrt((i + .5) / 46); return '<ellipse cx="' + Math.round(200 + 158 * a * Math.cos(w)) + '" cy="' + Math.round(186 + 112 * a * Math.sin(w)) + '" rx="' + (2 + i * 7 % 5) + '" ry="' + (2 + i * 5 % 3) + '" fill="' + (i % 4 ? '#94784f' : '#e0cda9') + '" opacity=".6"/>'; }).join('');
  const HTML = '<div class="eb-brot">' + svg('', '0 0 400 380', '<defs><linearGradient id="eb-k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d5c33"/><stop offset="1" stop-color="#57331a"/></linearGradient><linearGradient id="eb-i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cbb592"/><stop offset="1" stop-color="#ab926c"/></linearGradient></defs><path d="' + BROT + '" transform="translate(0 14)" fill="#38200f"/><path d="' + BROT + '" fill="url(#eb-k)"/><path d="' + INNEN + '" fill="url(#eb-i)"/>' + POREN)
      + '<div class="eb-butter">' + svg('', '0 0 400 380', '<g transform="translate(28 24) scale(.86)"><path d="' + BUTTER + '" transform="translate(0 5)" fill="#dba93a"/><path d="' + BUTTER + '" fill="#ffe287"/><path d="M94 142Q200 112 308 138M80 196Q200 168 326 192M96 250Q204 224 306 246" fill="none" stroke="#fff3bd" stroke-width="13" stroke-linecap="round" opacity=".85"/></g>') + '</div></div>'
    + '<div class="eb-messer"><div>' + svg('', '0 0 260 70', '<path d="M4 34C4 14 26 8 60 10L168 14L168 48L40 52C18 52 4 48 4 34Z" fill="#dfe8ec"/><path d="M8 38C14 50 30 52 40 52L168 48L168 38Z" fill="#a9b9c1"/><rect x="164" y="8" width="92" height="46" rx="20" fill="#b5522f"/><rect x="172" y="14" width="74" height="12" rx="6" fill="#dd7d55"/><path d="M6 44C40 62 80 60 112 50L40 52Z" fill="#ffe287"/>') + '</div></div>'
    + '<div class="eb-ei"><div class="eb-wippe">' + bild('ei', 'weiss') + bild('dotter') + '<div class="eb-streu">' + bild('kraut') + '</div>'
      + svg('eb-schale eb-unten', '0 0 460 597', '<defs>' + SCHALE + '</defs><path d="M5 330' + 'L65 300L120 352L175 296L230 350L285 296L340 352L395 300L455 330C462 498 356 594 230 594C104 594 -2 498 5 330Z" fill="url(#eb-sch)"/>')
      + svg('eb-schale eb-oben', '0 0 460 597', '<path d="M5 330L65 300L120 352L175 296L230 350L285 296L340 352L395 300L455 330C450 190 338 3 230 3C122 3 10 190 5 330Z" fill="url(#eb-sch)"/><path d="M120 130Q150 70 200 48" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" opacity=".5"/>') + '</div></div>'
    + '<div class="eb-topf">' + svg('', '0 0 400 300', '<defs><linearGradient id="eb-t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f08a5b"/><stop offset=".5" stop-color="#d9532f"/><stop offset="1" stop-color="#9c3219"/></linearGradient></defs><rect x="4" y="104" width="70" height="34" rx="17" fill="#9c3219"/><rect x="326" y="104" width="70" height="34" rx="17" fill="#7d2612"/><path d="M50 62H350V226C350 266 322 286 286 286H114C78 286 50 266 50 226Z" fill="url(#eb-t)"/><rect x="36" y="46" width="328" height="34" rx="17" fill="#f3a27c"/><path d="M84 110V214" stroke="#ffd0b5" stroke-width="16" stroke-linecap="round" opacity=".65"/>') + '<i></i><i></i><i></i><i></i></div>'
    + '<div class="eb-dampf"><i></i><i></i><i></i></div>';
  const SAETZE = [
    ['Das Ei wird gekocht.', 'Das Wasser blubbert schon.', 'Weich oder hart? Genau richtig.'],
    ['Das Ei wird gepellt.', 'Schale ab, Ei raus.', 'Vorsicht, heiß!'],
    ['Das Graubrot wird geschmiert.', 'Butter bis an den Rand.', 'Wer hat das Messer versteckt?', 'Toastbrot? Niemals.'],
    ['Das Ei zieht aufs Brot um.', 'Achtung, das Ei landet.', 'Jetzt bloß nicht wackeln.'],
    ['Noch etwas Schnittlauch …', 'Eine Prise Paprika.', 'Das Auge isst mit.', 'Nicht vor dem Spielen aufessen!']
  ];
  window.Eibrot = {
    neu(ort) {
      const e = document.createElement('div'), zuletzt = []; let schritt = 0;
      e.className = 'eb'; e.dataset.s = '0'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = HTML; ort.appendChild(e);
      return {
        // Fünf gleich lange Schritte, am Ende liegt das fertige Eibrot da
        stand(w) { const s = Math.min(4, Math.floor(w * 5)); if (s <= schritt) return false; schritt = s; e.dataset.s = String(s); for (let i = 1; i <= s; i++) e.classList.add('ab' + i); return true; },
        satz() { const l = SAETZE[schritt]; let n; do n = Math.floor(Math.random() * l.length); while (n === zuletzt[schritt]); zuletzt[schritt] = n; return l[n]; }
      };
    }
  };
})();
