// Bestenliste mit Namen für Springreiten, Galopprennen und Hindernisrennen (gemeinsamer Baustein js/rekorde.js). Lädt nach spiel.js und renn-spiel.js.
// Beide Wertungen sind zweiteilig und stehen als eine Zahl in der Liste, weniger ist besser:
//   springen:            Fehler * 100 + (99 - perfekte Sprünge)          wie "besser" in logik.js
//   galopp, hindernis:   Platz * 10000000 + Zeit in Hundertstelsekunden  wie "besser" in renn-logik.js
// Galopprennen: Die erfundenen Orte teilen sich eine Liste (gleicher Bahnverlauf), jede echte Bahn hat ihre eigene, wie bei den Rekorden.
// Springreiten: Alle Parcours haben zehn Sprünge. Der Zusatz ("k3", gespiegelt "k3s") merkt sich den Parcours, damit eine Herausforderung genau diesen stellt.
(function (wurzel) {
  'use strict';
  const Sport = wurzel.Sport, R = wurzel.Renn, D = wurzel.RennDaten, $ = function (id) { return document.getElementById(id); }, TEIL = 1e7;
  const lies = function (k) { try { return JSON.parse(localStorage.getItem('kinderspiele.pferdesport.' + k)); } catch (e) { return null; } };
  const zahl = function (x) { return typeof x === 'number' && isFinite(x); };
  const ort = function (id) { return D.ORTE.filter(function (o) { return o.id === id; })[0]; };
  const zeitText = function (z) { return Math.floor(z / 6000) + ':' + String(Math.floor(z / 100) % 60).padStart(2, '0') + ',' + String(z % 100).padStart(2, '0'); };
  const wertSpringen = function (e) { return e.fehler * 100 + 99 - e.perfekt; }, wertRennen = function (e) { return e.platz * TEIL + Math.round(e.zeit * 100); };

  const wo = {}, gruppen = [];            // wo: Kennung der Liste -> { art, stufe, bahn, alt }
  const gruppe = function (titel, art, stufen, bahn, alt) {
    const b = {};
    stufen.forEach(function (s) { const k = art + (bahn ? '-' + bahn : '') + '-' + s.id; b[k] = s.name; wo[k] = { art: art, stufe: s.id, bahn: bahn, alt: alt + s.id }; });
    gruppen.push({ titel: titel, bereiche: b });
  };
  const allein = R.ALLEIN.map(function (s) { return { id: s[0], name: s[1] }; });
  gruppe('Springreiten', 'springen', wurzel.Daten.STUFEN, '', 'rekord4.springen.');
  gruppe('Galopprennen', 'galopp', allein, '', 'galopp.rekord2.');
  D.ORTE.forEach(function (o) { if (o.bahn) gruppe(['Galopprennen', o.name], 'galopp', allein, o.bahn, 'galopp.rekord2.' + o.bahn + '.'); });
  gruppe('Hindernisrennen', 'hindernis', Object.keys(R.HUERDEN).map(function (k) { return { id: k, name: R.HUERDEN[k].name }; }), '', 'hindernis.rekord2.');
  const parcours = {};
  wurzel.Kurse.forEach(function (k, i) { parcours['k' + i] = parcours['k' + i + 's'] = ''; });

  const rekorde = wurzel.Rekorde.neu({
    spiel: 'pferdesport', titel: 'Pferdesport', wenigerIstBesser: true, min: 1, max: 999999999, gruppen: gruppen, zusatz: parcours, frage: 'Kannst du das besser?',
    gueltig: function (b, w) { return wo[b].art === 'springen' ? w < 100000 && w % 100 >= 89 : w >= TEIL && w < 7 * TEIL && w % TEIL >= 2000 && w % TEIL < 60000; },
    text: function (w, b) { return wo[b].art === 'springen' ? Math.floor(w / 100) + ' Fehler, ' + (99 - w % 100) + ' perfekt' : 'Platz ' + Math.floor(w / TEIL) + ' in ' + zeitText(w % TEIL); },
    alt: function (b) {
      const e = lies(wo[b].alt);
      if (!e) return [];
      return wo[b].art === 'springen' ? (zahl(e.fehler) && zahl(e.perfekt) ? [[wertSpringen(e), '']] : []) : zahl(e.platz) && zahl(e.zeit) ? [[wertRennen(e), '']] : [];
    },
    starten: function (b) {
      const z = wo[b], m = Sport.menueVon(z.art);
      Sport.waehlen(z.art); m.waehleStufe(z.stufe);
      if (z.art === 'galopp') { const jetzt = ort(m.ort()); if ((jetzt.bahn || '') !== z.bahn) m.waehleOrt(D.ORTE.filter(function (o) { return (o.bahn || '') === z.bahn; })[0].id); }
      m.los();
    },
    da: function () { return !$('ergebnis-schirm').hidden || !$('renn-ergebnis').hidden; }
  });
  // Die Liste zu dem, was gerade gewählt ist
  const jetzt = function () {
    const art = Sport.art(), m = Sport.menueVon(art), bahn = art === 'galopp' ? ort(m.ort()).bahn : '';
    return art + (bahn ? '-' + bahn : '') + '-' + m.stufe();
  };
  ['liste-knopf', 'e-liste-knopf', 're-liste-knopf'].forEach(function (k) { $(k).addEventListener('click', function () { rekorde.zeigen(jetzt()); }); });
  wurzel.PferdeListe = {
    springen: function (stufe, erg, kurs) { rekorde.fertig('springen-' + stufe, wertSpringen(erg), kurs); },
    rennen: function (hindernis, bahn, stufe, erg) { rekorde.fertig((hindernis ? 'hindernis' : 'galopp') + (bahn ? '-' + bahn : '') + '-' + stufe, wertRennen(erg)); },
    // Läuft eine Herausforderung auf dieser Stufe? Dann ihr Parcours: [Nummer, gespiegelt]
    kurs: function (stufe) { const z = rekorde.ziel(); return z && z.bereich === 'springen-' + stufe && z.zusatz ? [parseInt(z.zusatz.slice(1), 10), /s$/.test(z.zusatz)] : null; }
  };
  if (!/[?&]zuzweit\b/.test(location.search)) rekorde.bereit();
})(window);
