// Gemeinsames Ladebild: Ein graues Bild bekommt mit dem echten Ladefortschritt Farbe, dazu fünf Zeichen und wechselnde Sätze.
// Aussehen: css/ladebild.css. Läuft ab Safari 14.
//
//   const lade = window.Ladebild.neu({
//     ort: element,                // hierhinein kommt das Bild (füllt es ganz aus)
//     bild: 'karte.webp',          // am besten ein Bild, das schon auf der Kachel davor zu sehen war
//     saetze: ['…', '…'],          // wechseln alle paar Sekunden, der erste ist zufällig
//     schluss: 'Danke fürs Warten!',  // steht da, sobald fast alles fertig ist
//     zeichen: 'ampel',            // 'ampel' oder ein SVG-Text für eigene Zeichen
//     falter: 'bilder/falter.webp',// wahlweise: Falter und Funken an der Farbkante
//     figur: canvas, bewegung: 'rattern' | 'schweben',   // wahlweise: Figur unten in der Mitte
//     oben: true,                  // Zeichen und Satz oben statt unten
//   Ohne `bild` entsteht stattdessen ein Eibrot auf der ganzen Fläche (js/eibrot.js), nie beides zugleich.
//   });
//   lade.stand(0.4)    echter Fortschritt von 0 bis 1, geht nie zurück
//   lade.text('…')     feste Meldung statt der Sätze (Fehler, Warten auf das andere Gerät); lade.text('') hebt sie auf
//   lade.gemalt(f)     ruft f, sobald der neue Stand zu sehen ist: vor jeder langen Rechnung nutzen
//   lade.fertig()      blendet kurz aus und räumt alles weg;  lade.weg() räumt sofort weg
(function () {
  'use strict';
  const el = (art, klasse, wo) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (wo) wo.appendChild(e); return e; };

  // Graues Gegenstück einmal malen (ein Filter müsste bei jedem Bild neu gerechnet werden)
  function vergrauen(leinwand, bild) {
    const b = Math.min(1024, bild.naturalWidth), h = Math.round(b * bild.naturalHeight / bild.naturalWidth), c = leinwand.getContext('2d');
    leinwand.width = b; leinwand.height = h;
    c.drawImage(bild, 0, 0, b, h);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, b, h);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(58, 66, 76, .38)'; c.fillRect(0, 0, b, h);
  }

  function neu(o) {
    const allein = !o.bild, wurzel = el('div', 'lb sofort' + (o.oben ? ' oben' : '') + (allein ? ' eibrot' : ''));
    if (o.ebene) wurzel.style.zIndex = o.ebene;
    const grau = el('canvas', 'lb-grau', wurzel), farbe = el('div', 'lb-farbe', wurzel), bunt = el('img', '', farbe), rand = el('div', 'lb-rand', wurzel);
    bunt.alt = ''; bunt.draggable = false;
    if (o.falter) {
      [['18%', -120, 1], ['43%', -190, .68], ['62%', -70, .8]].forEach(([hoch, x, gr], i) => {
        const flug = el('div', 'lb-flug', rand), f = el('div', 'lb-falter', flug);
        flug.style.top = hoch; flug.style.animationDelay = -i * .9 + 's';
        f.style.left = x + 'px'; f.style.transform = 'rotate(' + (62 + i * 14) + 'deg) scale(' + gr + ')';
        for (let k = 0; k < 2; k++) { const u = el('u', '', f); u.style.backgroundImage = 'url("' + o.falter + '")'; u.style.animationDelay = -i * .13 + 's'; }
      });
      for (let i = 0; i < 12; i++) { const s = el('span', 'lb-funke', rand); s.style.top = 6 + (i * 37 % 84) + '%'; s.style.left = -210 + (i * 53 % 230) + 'px'; s.style.animationDelay = -(i * .31 % 1.3) + 's'; }
    }
    if (o.figur) { const f = el('div', 'lb-figur', wurzel); el('div', 'lb-' + (o.bewegung || 'schweben'), f).appendChild(o.figur); }
    const eibrot = allein ? window.Eibrot.neu(el('div', 'lb-buehne', wurzel)) : null;
    const fuss = el('div', 'lb-fuss', wurzel), reihe = el('div', 'lb-zeichen' + (o.zeichen === 'ampel' ? ' lb-ampel' : ''), fuss), satz = el('p', 'lb-satz', fuss), zeichen = [];
    reihe.setAttribute('aria-hidden', 'true'); satz.setAttribute('role', 'status');
    if (allein) reihe.remove(); else for (let i = 0; i < 5; i++) { const z = el('i', '', reihe); if (o.zeichen !== 'ampel') z.innerHTML = '<svg viewBox="0 0 24 24" opacity=".32">' + o.zeichen + '</svg>'; const b = el('b', '', z); if (o.zeichen !== 'ampel') b.innerHTML = '<svg viewBox="0 0 24 24">' + o.zeichen + '</svg>'; zeichen.push(z); }

    if (o.zurueck) { const z = el('button', 'zurueck-knopf', wurzel); z.type = 'button'; z.textContent = 'Zurück'; z.addEventListener('click', o.zurueck); }

    let wert = 0, nr = Math.floor(Math.random() * (o.saetze || []).length), koch = '', fest = '', uhr = 0, vorbei = false;
    function schreibe(t) {
      if (satz.textContent === t) return;
      if (!satz.textContent) { satz.textContent = t; return; }
      satz.classList.add('wechsel'); setTimeout(() => { satz.textContent = t; satz.classList.remove('wechsel'); }, 220);
    }
    const passend = () => fest || (!allein && wert >= .9 && o.schluss) || (koch || o.saetze[nr % o.saetze.length]);
    function lege() {
      const x = (1 - wert) * -126;   // 100 Bildbreite und 26 weicher Rand
      farbe.style.transform = 'translate3d(' + x + 'vw,0,0)'; bunt.style.transform = 'translate3d(' + -x + 'vw,0,0)'; rand.style.transform = 'translate3d(' + (113 + x) + 'vw,0,0)';
      zeichen.forEach((z, i) => z.classList.toggle('an', wert >= (i + 1) / 5 - .001));
    }
    if (allein) { grau.remove(); farbe.remove(); rand.remove(); }
    else { const b = new Image(); b.onload = () => { if (!vorbei) { vergrauen(grau, b); bunt.src = b.src; } }; b.src = o.bild; }

    lege(); schreibe(passend()); o.ort.insertBefore(wurzel, o.vor || null);
    wurzel.getBoundingClientRect(); wurzel.classList.remove('sofort');
    uhr = setInterval(() => { if (eibrot && !koch) koch = eibrot.satz(); else { koch = ''; nr++; } schreibe(passend()); }, 2600);   // beim Eibrot im Wechsel: Satz zum Spiel, Satz zum Eibrot

    const L = {
      stand(s) { s = Math.max(0, Math.min(1, s)); if (vorbei || s <= wert) return; wert = s; lege(); if (eibrot) eibrot.stand(s); if (wert >= .9) schreibe(passend()); },
      text(t) { fest = t || ''; schreibe(passend()); },
      gemalt(f) { let da = false; const los = () => { if (!da) { da = true; f(); } }; requestAnimationFrame(() => setTimeout(los, 0)); setTimeout(los, 120); },   // 120 ms: im Hintergrund kommt kein neues Bild
      weg() { if (vorbei) return; vorbei = true; clearInterval(uhr); wurzel.remove(); grau.width = grau.height = 1; bunt.removeAttribute('src'); },
      fertig() { if (vorbei) return; clearInterval(uhr); wurzel.classList.add('weg'); setTimeout(L.weg, 320); }
    };
    return L;
  }
  // Eibrot auf ganzer Fläche für alle Spiele ohne eigenes Ladebild. Erscheint erst nach `verzug` ms (sonst 200),
  // damit nichts aufblitzt, wenn alles schon da ist.
  //   const lade = Ladebild.eibrot({ ort: element, saetze: ['…'], vor: kind, ebene: 8, anteil: () => 0.4, zurueck: () => …, verzug: 200 });
  //   anteil: echter Stand von 0 bis 1, wird laufend abgefragt;  zurueck: eigener Zurück-Knopf, wenn sonst keiner zu sehen ist
  function eibrot(o) {
    let L = null, aus = false, fest = '', takt = 0;
    const frage = () => { if (L && o.anteil) L.stand(o.anteil() || 0); };
    const zeig = () => { if (aus) return; L = neu({ ort: o.ort, saetze: o.saetze, vor: o.vor, ebene: o.ebene, zurueck: o.zurueck }); if (fest) L.text(fest); frage(); if (o.anteil) takt = setInterval(frage, 100); };
    const ende = wie => { if (aus) return; aus = true; clearTimeout(uhr); clearInterval(takt); frage(); if (L) L[wie](); };
    const ms = o.verzug === undefined ? 200 : o.verzug, uhr = ms ? setTimeout(zeig, ms) : 0;
    if (!ms) zeig();
    return { stand(w) { if (L) L.stand(w); }, text(t) { fest = t || ''; if (L) L.text(fest); }, fertig() { ende('fertig'); }, weg() { ende('weg'); } };
  }
  window.Ladebild = { neu, eibrot };
})();
