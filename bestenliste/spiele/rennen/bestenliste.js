// Bestenliste: je Welt eine feste Rekordstrecke mit immer gleichen Gegnern, dazu die zehn besten Zeiten auf diesem Geraet.
// Kein Netzzugriff. Anzeige, eigene Namen und Link zum Verschicken: gemeinsamer Baustein js/rekorde.js, auch fuer das Motorradrennen.
// Frueher gab es Fantasienamen aus einer Auswahl; alte Zeiten behalten sie.
// Speicher (alt): kinderspiele.rennen.liste.<welt> ({ fassung, zeiten: [[Millisekunden, a, b], ...] }), kinderspiele.rennen.fahrer
// ([[a, b], ...], der erste faehrt gerade).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Bestenliste = {

  FASSUNG: 1,              // erhoehen, wenn sich Rekordstrecken, Fahrwerte oder Gegner aendern: dann beginnen die Listen neu
  NIVEAU: 5,
  SAMEN: 4711,
  PLAETZE: 10,
  FAHRER: 6,               // so viele Namen merkt sich das Geraet
  // Streckennummern: mittlere Laenge der jeweiligen Welt
  STRECKEN: { sommerwald: 8169, winterberge: 2908, wueste: 3245, unterwasser: 1799, planet: 5843, versunkenestadt: 9179, korallenriff: 11261, hochstadt: 11786, bergpass: 13520 },

  // Woerter nie umsortieren oder loeschen, nur anhaengen: gespeichert sind die Nummern
  EIGENSCHAFTEN: ['Flink', 'Mutig', 'Schlau', 'Lustig', 'Schnell', 'Fröhlich', 'Wild', 'Sanft', 'Frech', 'Bunt',
    'Golden', 'Kühn', 'Munter', 'Leis', 'Heiter', 'Tapfer', 'Stark', 'Wach', 'Klug', 'Silbern'],
  TIERE: ['r Fuchs', 'r Otter', 'r Dachs', 'r Igel', 'r Falke', 'r Luchs', 'r Panda', 'r Delfin', 'r Pinguin', 'r Biber', 'r Waschbär', 'r Tiger',
    'e Eule', 'e Katze', 'e Robbe', 'e Libelle', 'e Giraffe', 'e Möwe', 'e Schildkröte', 'e Gazelle',
    's Pony', 's Känguru', 's Eichhörnchen', 's Zebra', 's Faultier', 's Alpaka'],
  name: function (a, b) {
    var B = Rennen.Bestenliste, tier = B.TIERE[b], art = tier && tier.charAt(0);
    if (!tier || !B.EIGENSCHAFTEN[a]) return 'Unbekannt';
    return B.EIGENSCHAFTEN[a] + (art === 'e' ? 'e' : 'e' + art) + tier.slice(1);
  },

  // Gemeinsamer Baustein. Alte Zeiten samt Fantasienamen ziehen beim ersten Mal um, der alte Speicher bleibt unberuehrt.
  // h: { starten(welt, nummer), startbild(), da() }
  neu: function (h) {
    var B = Rennen.Bestenliste, W = Rennen.Werkzeug, bereiche = {}, da = [];
    function lies(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    function zeiten(w) {
      var l = lies('kinderspiele.rennen.liste.' + w);
      if (!l || l.fassung !== B.FASSUNG || !Array.isArray(l.zeiten)) return [];
      return l.zeiten.filter(function (z) { return Array.isArray(z) && B.EIGENSCHAFTEN[z[1]] && B.TIERE[z[2]]; }).map(function (z) { return [z[0], B.name(z[1], z[2])]; });
    }
    Rennen.LandschaftWahl.reihenfolge.forEach(function (w) {
      bereiche[w] = Rennen.Landschaften[w].name;
      zeiten(w).forEach(function (z) { if (da.indexOf(z[1]) < 0) da.push(z[1]); });
    });
    if (da.length) window.Rekorde.namenVorgeben(da.slice(0, B.FAHRER));
    var R = window.Rekorde.neu({
      spiel: Rennen.Motorrad ? 'motorrad' : 'rennen', titel: Rennen.Motorrad ? 'Motorradrennen' : 'Autorennen', bereiche: bereiche, wenigerIstBesser: true, fassung: B.FASSUNG,
      text: function (ms) { return W.zeitText(ms / 1000); }, min: 10000, max: 3599999,
      alt: zeiten, da: h.da, zurueck: h.startbild,
      starten: function (w) { h.startbild(); h.starten(w, B.STRECKEN[w]); },      // Startbild darunter, falls das Laden abgebrochen wird
      startText: 'Start', hinweis: 'Hier ist die Strecke immer gleich. Schaffst du sie schneller?'
    });
    return {
      zeigen: R.zeigen, zu: R.zu, bereit: R.bereit,
      fertig: function (sekunden, w) {
        var p = R.fertig(w, Math.round(sekunden * 1000));
        return !p ? 'Diesmal nicht unter den besten ' + B.PLAETZE + '.' : p > 1 ? 'Platz ' + p + ' in der Bestenliste!' : 'Neue Bestzeit! Platz 1 in der Bestenliste.';
      }
    };
  }
};
