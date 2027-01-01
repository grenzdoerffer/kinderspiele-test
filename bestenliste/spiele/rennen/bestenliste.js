// Bestenliste: je Welt eine feste Rekordstrecke mit immer gleichen Gegnern, dazu die zehn besten Zeiten auf diesem Geraet.
// Kein Netzzugriff. Mehrere Spieler am selben Geraet unterscheiden sich durch Fantasienamen aus einer Auswahl.
// Das Autorennen zeigt sie mit dem gemeinsamen Baustein js/rekorde.js (eigene Namen, Link zum Verschicken), siehe mitNamen.
// Das Motorradrennen hat den Baustein noch nicht und nutzt weiter den alten Teil mit den Fantasienamen.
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
  mitNamen: function (h) {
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
      spiel: 'rennen', titel: 'Autorennen', bereiche: bereiche, wenigerIstBesser: true, fassung: B.FASSUNG,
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
  },

  // h: { starten(welt, nummer), startbild(), da() }
  neu: function (h) {
    if (window.Rekorde) return Rennen.Bestenliste.mitNamen(h);
    var B = Rennen.Bestenliste, W = Rennen.Werkzeug;
    var LISTE = 'kinderspiele.rennen.liste.', FAHRER = 'kinderspiele.rennen.fahrer';
    function el(id) { return document.getElementById(id); }
    var elListe = el('bl-liste'), elName = el('bl-namen'), elZeilen = el('bl-zeilen'), elWelten = el('bl-welten');
    var welt = Rennen.LandschaftWahl.reihenfolge[0], neueste = null, vorschlag = null;

    function lies(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    function merke(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function gueltig(a, b) { return !!(B.EIGENSCHAFTEN[a] && B.TIERE[b]); }
    function wuerfeln() {
      var n;
      do n = [Math.floor(Math.random() * B.EIGENSCHAFTEN.length), Math.floor(Math.random() * B.TIERE.length)];
      while (fahrer.concat(vorschlag ? [vorschlag] : []).some(function (f) { return f[0] === n[0] && f[1] === n[1]; }));
      return n;
    }
    var fahrer = [], alt = lies(FAHRER);
    if (Array.isArray(alt)) fahrer = alt.filter(function (f) { return Array.isArray(f) && gueltig(f[0], f[1]); }).slice(0, B.FAHRER);
    if (!fahrer.length) { fahrer = [wuerfeln()]; merke(FAHRER, fahrer); }
    function waehlen(f) {
      fahrer = [f].concat(fahrer.filter(function (x) { return x !== f; })).slice(0, B.FAHRER);
      merke(FAHRER, fahrer);
    }

    function zeiten(w) {
      var l = lies(LISTE + w);
      if (!l || l.fassung !== B.FASSUNG || !Array.isArray(l.zeiten)) return [];
      return l.zeiten.filter(function (z) { return Array.isArray(z) && z[0] > 0 && gueltig(z[1], z[2]); });
    }

    // --- Liste ---
    Rennen.LandschaftWahl.reihenfolge.forEach(function (w) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-bl', w);
      b.textContent = Rennen.Landschaften[w].name;
      b.addEventListener('click', function () { neueste = null; zeigen(w); });
      elWelten.appendChild(b);
    });
    function zeigen(w) {
      var k, b = elWelten.children, liste, e, z;
      if (w) welt = w;
      liste = zeiten(welt);
      for (k = 0; k < b.length; k++) {
        b[k].className = b[k].getAttribute('data-bl') === welt ? 'gewaehlt' : '';
        b[k].setAttribute('aria-pressed', String(!!b[k].className));
      }
      elZeilen.innerHTML = '';
      for (k = 0; k < B.PLAETZE; k++) {
        e = liste[k];
        z = document.createElement('li');
        [k + 1 + '.', e ? B.name(e[1], e[2]) : '–', e ? W.zeitText(e[0] / 1000) : ''].forEach(function (t) {
          var s = document.createElement('span'); s.textContent = t; z.appendChild(s);
        });
        z.className = !e ? 'leer' : neueste === k ? 'ich' : '';
        elZeilen.appendChild(z);
      }
      el('bl-text').textContent = liste.length ? '' : 'Hier steht noch keine Zeit. Fahr die erste!';
      el('bl-ich').textContent = B.name(fahrer[0][0], fahrer[0][1]);
      elName.style.display = 'none';
      elListe.style.display = 'flex';
    }
    function zu() { elListe.style.display = elName.style.display = 'none'; }

    // --- Wer faehrt? ---
    function namenZeigen() {
      var k = el('bl-fahrer');
      k.innerHTML = '';
      fahrer.forEach(function (f, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = B.name(f[0], f[1]);
        b.className = i ? '' : 'gewaehlt';
        b.addEventListener('click', function () { waehlen(f); zeigen(); });
        k.appendChild(b);
      });
      vorschlag = wuerfeln();
      el('bl-name').textContent = B.name(vorschlag[0], vorschlag[1]);
      elListe.style.display = 'none';
      elName.style.display = 'flex';
    }
    el('bl-anderer').addEventListener('click', function () {
      vorschlag = wuerfeln();
      el('bl-name').textContent = B.name(vorschlag[0], vorschlag[1]);
    });
    el('bl-nehmen').addEventListener('click', function () { waehlen(vorschlag); zeigen(); });
    el('bl-wer').addEventListener('click', namenZeigen);
    el('bl-namen-zurueck').addEventListener('click', function () { zeigen(); });
    el('bl-zurueck').addEventListener('click', function () { neueste = null; zu(); h.startbild(); });
    el('bl-start').addEventListener('click', function () { neueste = null; h.starten(welt, B.STRECKEN[welt]); });

    return {
      zeigen: zeigen,
      zu: zu,
      // Im Ziel: traegt die Zeit ein und gibt den Text fuer das Ergebnisbild zurueck
      fertig: function (sekunden) {
        var zeit = Math.round(sekunden * 1000), liste = zeiten(welt), k = 0;
        while (k < liste.length && liste[k][0] <= zeit) k++;
        neueste = null;
        if (k >= B.PLAETZE) return 'Diesmal nicht unter den besten ' + B.PLAETZE + '.';
        neueste = k;
        liste.splice(k, 0, [zeit, fahrer[0][0], fahrer[0][1]]);
        merke(LISTE + welt, { fassung: B.FASSUNG, zeiten: liste.slice(0, B.PLAETZE) });
        return k ? 'Platz ' + (k + 1) + ' in der Bestenliste!' : 'Neue Bestzeit! Platz 1 in der Bestenliste.';
      }
    };
  }
};
