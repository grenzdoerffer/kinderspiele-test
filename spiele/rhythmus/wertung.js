// Wertung im Rhythmusspiel: Punkte, Sterne, Krone, Rekord je Lied und Stufe.
// Pro Note gibt es 0 Punkte (daneben oder verpasst), 1 (gut) oder 2 (super).
// Sterne ab 50 %, 75 % und 90 % der Höchstzahl, die Krone nur bei 100 %.
// Rekorde liegen nur auf dem Gerät (localStorage), je Lied, Stufe und Strophenzahl, und
// zählen nur für zu Ende gespielte Lieder.
const Wertung = (function () {
  'use strict';

  const PROZENT = [50, 75, 90];
  const REKORD_KEY = 'kinderspiele.rhythmus.rekord.';
  const GOLD = '#FFC93C', GOLD_RAND = '#E0902A', LEER = 'rgba(255,255,255,0.28)', LEER_RAND = 'rgba(255,255,255,0.5)';

  function sterne(punkte, max) {
    let n = 0;
    if (max > 0) PROZENT.forEach(function (p) { if (punkte * 100 >= p * max) n++; });
    return n;
  }
  function krone(punkte, max) { return max > 0 && punkte === max; }

  function punktText(d) { return d + (d === 1 ? ' Punkt' : ' Punkte'); }
  // Was fehlt bis zum nächsten Ziel (Stern oder Krone)?
  function ziel(punkte, max) {
    if (krone(punkte, max)) return 'Perfekt: alles Super!';
    const n = sterne(punkte, max);
    if (n >= 3) return 'Noch ' + punktText(max - punkte) + ' bis zur Krone';
    const noetig = Math.ceil(max * PROZENT[n] / 100);
    return 'Noch ' + punktText(noetig - punkte) + ' bis zum ' + (n + 1) + '. Stern';
  }

  // ---------- Rekord (nur auf dem Gerät) ----------
  // Eine Strophe behält den bisherigen Schlüssel, ab zwei hängt die Zahl hinten dran.
  function schluessel(liedId, stufeId, strophen) {
    return REKORD_KEY + liedId + '.' + stufeId + (strophen > 1 ? '.' + strophen : '');
  }
  function rekordLesen(liedId, stufeId, strophen) {
    try {
      const w = localStorage.getItem(schluessel(liedId, stufeId, strophen));
      const z = w === null ? NaN : parseInt(w, 10);
      return isNaN(z) ? null : z;
    } catch (e) { return null; }
  }
  // Gibt { neu, alt } zurück. Gespeichert wird nur eine echte Verbesserung (mehr als 0 Punkte).
  function rekordSpeichern(liedId, stufeId, punkte, strophen) {
    const alt = rekordLesen(liedId, stufeId, strophen);
    const neu = punkte > 0 && (alt === null || punkte > alt);
    if (neu) { try { localStorage.setItem(schluessel(liedId, stufeId, strophen), String(punkte)); } catch (e) { /* ignorieren */ } }
    return { neu: neu, alt: alt };
  }

  // ---------- Bilder (selbst gezeichnet, SVG) ----------
  const STERN = '50,4 62,36 96,38 69,59 79,93 50,74 21,93 31,59 4,38 38,36';
  function sternSvg(voll, px, hell) {
    return '<svg class="stern-bild" viewBox="0 0 100 100" width="' + px + '" height="' + px + '" aria-hidden="true">' +
      '<polygon points="' + STERN + '" fill="' + (voll ? GOLD : hell ? '#DDE3EC' : LEER) + '" stroke="' + (voll ? GOLD_RAND : hell ? '#B8C2D1' : LEER_RAND) +
      '" stroke-width="6" stroke-linejoin="round"/>' +
      (voll ? '<polygon points="50,18 57,38 50,44 43,38" fill="#fff" opacity="0.55"/>' : '') + '</svg>';
  }
  function kroneSvg(px) {
    return '<svg class="krone-bild" viewBox="0 0 100 80" width="' + px + '" height="' + (px * 0.8) + '" aria-hidden="true">' +
      '<polygon points="8,70 8,22 30,44 50,10 70,44 92,22 92,70" fill="' + GOLD + '" stroke="' + GOLD_RAND +
      '" stroke-width="5" stroke-linejoin="round"/>' +
      '<rect x="8" y="62" width="84" height="12" rx="4" fill="' + GOLD_RAND + '"/>' +
      '<circle cx="8" cy="20" r="6" fill="#EE6C4D"/><circle cx="50" cy="8" r="6" fill="#6CB4EE"/><circle cx="92" cy="20" r="6" fill="#EE6C4D"/>' +
      '<circle cx="30" cy="62" r="3.5" fill="#fff"/><circle cx="50" cy="62" r="3.5" fill="#fff"/><circle cx="70" cy="62" r="3.5" fill="#fff"/></svg>';
  }

  // Große Anzeige im Ergebnisschirm: Sterne (nacheinander aufpoppend) und ggf. die Krone.
  function ergebnisZeigen(sterneBox, kroneBox, punkte, max) {
    const n = sterne(punkte, max);
    let html = '';
    for (let i = 0; i < 3; i++) {
      html += '<span class="stern' + (i < n ? ' voll' : '') + '" style="animation-delay:' + (0.25 + i * 0.4) + 's">' + sternSvg(i < n, 104) + '</span>';
    }
    sterneBox.innerHTML = html;
    kroneBox.innerHTML = krone(punkte, max)
      ? '<span class="kroene" style="animation-delay:' + (0.25 + 3 * 0.4) + 's">' + kroneSvg(96) + '</span>' : '';
  }

  // Kleine Anzeige auf einem Lied-Knopf und in der Auswahl: beste Sterne oder Krone.
  // werte = Liste aus { r: Rekord oder null, max: Höchstzahl }; gezeigt wird der beste.
  function kleinZeigen(box, werte) {
    let r = null, max = 1;
    werte.forEach(function (w) { if (w.r !== null && (r === null || w.r / w.max > r / max)) { r = w.r; max = w.max; } });
    if (r !== null && krone(r, max)) { box.innerHTML = kroneSvg(30); box.title = 'Krone'; return; }
    const n = r === null ? 0 : sterne(r, max);
    let html = '';
    for (let i = 0; i < 3; i++) html += sternSvg(i < n, 22, true);
    box.innerHTML = html;
    box.title = n + ' Sterne';
  }

  return {
    sterne: sterne, krone: krone, ziel: ziel,
    rekordLesen: rekordLesen, rekordSpeichern: rekordSpeichern,
    ergebnisZeigen: ergebnisZeigen, kleinZeigen: kleinZeigen
  };
})();
