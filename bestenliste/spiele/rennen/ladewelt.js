// Ladebild der Rennwelten: Der Blick vom Startplatz bekommt Farbe, das eigene Fahrzeug und die Mitfahrer warten davor, die Startampel zeigt den echten Fortschritt.
// Das gemeinsame Geruest steht in js/ladebild.js. Hier: Saetze und Bilder je Welt und das Ein- und Ausblenden von #ladeschirm.
var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Ladewelt = (function () {
  var src = (document.currentScript && document.currentScript.src) || '', anhang = src.indexOf('?') >= 0 ? src.slice(src.indexOf('?')) : '';
  var SAETZE = {
    bergpass: ['Die Murmeltiere räumen noch die Straße.', 'Der Gipfel wird frisch gepudert.', 'Reifen aufpumpen … pffft!', 'Einmal tief Bergluft holen.', 'Der Beifahrer packt noch Eibrote ein.', 'Die Kurven werden nachgebogen.', 'Das Echo übt noch: Übt noch, übt noch …'],
    wueste: ['Der Sand wird aus dem Motor gepustet.', 'Die Kakteen machen kurz Platz.', 'Trinkflasche voll? Gut.', 'Jemand sucht noch die Oase.', 'Die Dünen werden gekämmt.', 'Eine Fata Morgana parkt im Weg.', 'Das Eibrot schwitzt schon.'],
    winterberge: ['Die Scheibe wird freigekratzt.', 'Der Schnee wird glatt gestrichen.', 'Handschuhe an, Mütze auf!', 'Die Eiszapfen werden sortiert.', 'Der Motor möchte lieber Kakao.', 'Die Schneeflocken üben ihre Landung.', 'Das Eibrot ist leider festgefroren.'],
    sommerwald: ['Die Vögel suchen sich die besten Plätze.', 'Der Motor frühstückt noch.', 'Reifen aufpumpen … pffft!', 'Die Sonnenblumen drehen sich zu dir um.', 'Ein Eichhörnchen hat den Zündschlüssel.', 'Die Pilze halten ihre Hüte fest.', 'Picknick später, erst fahren.'],
    hochstadt: ['Die Stadt schaltet ihre Lichter an.', 'Die Drohnen fliegen sich warm.', 'Der Mond wird noch poliert.', 'Scheinwerfer putzen, Spiegel gerade rücken.', 'Die Wolken bitte einmal zur Seite.', 'Der Aufzug zum Start braucht noch.', 'Einmal unten: Eibrot. Kommt hoch.'],
    korallenriff: ['Luft anhalten … nein, doch lieber atmen.', 'Die Fische stellen sich an den Rand.', 'Die Propeller werden entknotet.', 'Eine Qualle hält das Startband.', 'Der Krebs geht zur Seite. Wie immer.', 'Der Tintenfisch winkt achtmal.', 'Das Eibrot ist leider durchgeweicht.'],
    versunkenestadt: ['Die Straße wird noch trocken gewischt.', 'Jemand sucht den Stöpsel.', 'Die Propeller werden entknotet.', 'Die Fische stellen sich an den Rand.', 'Die Statuen halten kurz die Luft an.', 'Ein Fisch zeigt den Weg. Den falschen.', 'Der Briefkasten ist voll. Mit Wasser.'],
    planet: ['Die Schwerkraft wird eingeschaltet.', 'Die Triebwerke räuspern sich.', 'Einmal kurz am Saturn vorbei …', 'Der Weltraumstaub wird weggesaugt.', 'Drei, zwei, eins … kleinen Moment.', 'Das Eibrot schwebt davon.', 'Die Außerirdischen parken um.']
  };
  var IMMER = ['Bitte gut festhalten!'];
  var SCHWEBT = { korallenriff: 1, versunkenestadt: 1, planet: 1 };
  var schirm = document.getElementById('ladeschirm'), bild = null, uhr = 0, ort = '', merk = '', wert = 0;

  // --- Aufstellung wie am Start ---------------------------------------------------------------------------
  // lade.webp zeigt den Blick beim Countdown ohne Fahrzeuge (pruefen-ladebild-bauen.js). Davor stehen das eigene Fahrzeug und die
  // Mitfahrer genau dort, wo sie gleich im Rennen stehen: dieselbe Rechnung wie beim Zeichnen des Rennens, in Anteilen der Bildgroesse.
  var FORMAT = 1180 / 820, SICHT = 851, EIGEN = 0.269;       // Bild quer durch hoch; Abstand der Kamera; Breite der eigenen Bildflaeche
  var buehne = null;
  function masse() {
    if (!buehne) return;
    var b = schirm.clientWidth || window.innerWidth, h = schirm.clientHeight || window.innerHeight, w = Math.max(b, h * FORMAT);
    buehne.style.width = w + 'px'; buehne.style.height = w / FORMAT + 'px'; buehne.style.left = (b - w) / 2 + 'px';
  }
  window.addEventListener('resize', masse);

  // Ein Fahrzeug als richtiges Bild: Es bleibt auch stehen, wenn die Grafik abstuerzt (gemalte Flaechen sind dann leer).
  // Sind seine Bilder noch nicht da, bleibt der Platz kurz leer. Nie ein Ersatzauto zeigen.
  // wer: { farbe, name, x, dz } mit dz = Vorsprung vor dem eigenen Fahrzeug, x = Versatz zur Bildmitte
  function hinstellen(L, wer, eigen, schwebt, fertig) {
    var F = L.fahrzeuge, b = EIGEN * SICHT / (SICHT + wer.dz), fuss = 0.5 + 0.47 * b / EIGEN, schmal = F && F.motorrad;
    var platz = document.createElement('div'), schatten = document.createElement('i'), wiegen = document.createElement('div'), img = new Image();
    platz.className = 'lw-platz' + (eigen ? ' da' : '');
    platz.style.cssText = 'left:' + 100 * (0.5 + 3.73 * b * wer.x - b / 2) + '%;width:' + 100 * b + '%;bottom:' + 100 * (1 - fuss - 5 / 128 * b * FORMAT) + '%';
    schatten.style.cssText = schmal ? 'left:26%;width:48%' : 'left:1.5%;width:97%';
    wiegen.className = 'lb-' + (schwebt ? 'schweben' : 'rattern');
    if (!eigen) wiegen.style.animationDelay = -wer.dz / 700 + 's';
    img.alt = ''; img.draggable = false;
    wiegen.appendChild(img); platz.appendChild(schatten); platz.appendChild(wiegen); buehne.appendChild(platz);
    function malen() {
      var c = F ? Rennen.Fahrzeuge.mobil(L, wer.farbe, false, eigen) : Rennen.Objekte.autoBild(Rennen.Autos.FARBEN[wer.farbe], false, Rennen.Autos.ERSATZ_FORM), k, w, l;
      if (!c) return false;
      if (!eigen) {                                          // klein genug fuer den Platz, mit Kennzeichen
        w = Math.min(c.width, Math.ceil(b * 2400)); k = document.createElement('canvas');
        k.width = w; k.height = Math.round(c.height * w / c.width);
        k.getContext('2d').drawImage(Rennen.Zeichner.fein(c, w), 0, 0, k.width, k.height);
        if (wer.name) {
          l = Rennen.Zeichner.kennzeichenLage(L, wer.farbe);
          k.getContext('2d').drawImage(Rennen.Zeichner.fein(Rennen.Zeichner.kennzeichen(wer.name), w * l.b / 128), w * (0.5 - l.b / 256), k.height * l.y - w * l.b / 128 * 152 / 1024, w * l.b / 128, w * l.b / 128 * 152 / 512);
        }
        c = k;
      }
      img.onload = img.onerror = function () { platz.className = 'lw-platz da'; fertig(); };
      try { img.src = c.toDataURL(); } catch (e) { fertig(); }
      return true;
    }
    var brauch = eigen || !F || !F.farbig ? Rennen.Bilder.kachelPfade(L) : [F.farbig[wer.farbe % F.farbig.length]];
    if (eigen && malen()) return;
    Rennen.Bilder.laden(brauch, null, function () { if (platz.parentNode && !malen()) fertig(); });
  }

  // mitfahrer: { farbe, name } in der Reihenfolge der Startplaetze, vorne zuerst. Der eigene Platz ist der letzte
  function aufstellen(L, farbe, mitfahrer, schwebt, fertig) {
    var lb = schirm.querySelector('.lb'), S = Rennen.Gegner.startplatz, ich = S(7, L), K = L.startblick || { mitte: ich.x, breit: 1 };
    buehne = document.createElement('div'); buehne.className = 'lw-buehne'; masse();
    lb.insertBefore(buehne, lb.querySelector('.lb-fuss'));
    mitfahrer.forEach(function (m, i) { var p = S(i, L); hinstellen(L, { farbe: m.farbe, name: m.name, x: (p.x - K.mitte) * K.breit, dz: p.weg - ich.weg }, false, schwebt, function () {}); });
    hinstellen(L, { farbe: farbe, x: (ich.x - K.mitte) * K.breit, dz: 0 }, true, schwebt, fertig);
  }

  // Nach einem Absturz der Grafik: Das graue Bild war gemalt und ist leer, an seine Stelle kommt dasselbe Bild aus der Datei
  function einfrieren() {
    var alt = schirm.querySelector('.lb canvas.lb-grau'), neu;
    if (!alt) return;
    neu = document.createElement('div');
    neu.className = 'lb-grau';
    neu.style.cssText = 'background:linear-gradient(rgba(58,66,76,.38),rgba(58,66,76,.38)),url("' + ort + '") center bottom/cover,#808080;background-blend-mode:normal,luminosity,normal';
    alt.parentNode.replaceChild(neu, alt);
  }

  function pfad(L) { return (L.kachelbild ? L.kachelbild.replace('kachel.webp', 'lade.webp') : L.vorschaubild) + anhang; }

  var W = {
    // Auf dem Startbild eins nach dem anderen holen, damit das Ladebild beim Tipp auf eine Welt sofort da ist
    vorholen: function (namen) {
      var L = Rennen.Landschaften[namen[0]], b;
      if (!namen.length) return;
      if (!L || !L.kachelbild) { W.vorholen(namen.slice(1)); return; }
      b = new Image();
      b.onload = b.onerror = function () { W.vorholen(namen.slice(1)); };
      b.src = pfad(L);
    },
    // vorher: Stand vor dem Neuladen der Seite (sichern). Das gemerkte Ladebild (index.html) liegt so lange obenauf, bis hier alles da ist
    zeigen: function (nummer, farbe, vorher, mitfahrer) {
      var name = Rennen.LandschaftWahl.schluessel(nummer), L = Rennen.LandschaftWahl.fuer(nummer), decke = vorher && document.getElementById('lade-decke'), offen = 3;
      function da() { if (--offen === 0 && decke && decke.parentNode) decke.parentNode.removeChild(decke); }
      W.weg(decke);
      ort = pfad(L); merk = ''; wert = 0;
      // Kleine Fassung im Text merken: Sie ist nach dem Neuladen sofort da, die Datei erst nach einem Augenblick
      var meins = ort, k = new Image();
      k.onload = function () {
        if (meins !== ort) return;
        var c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * k.naturalHeight / k.naturalWidth);
        try { c.getContext('2d').drawImage(k, 0, 0, c.width, c.height); merk = c.toDataURL('image/jpeg', 0.8); } catch (e) {}
        c.width = c.height = 0;
      };
      k.src = ort;
      bild = window.Ladebild.neu({
        ort: schirm, vor: decke, oben: true, zeichen: 'ampel', schluss: 'Danke fürs Warten! Bitte anschnallen.',
        bild: ort,
        saetze: (SAETZE[name] || []).concat(IMMER)
      });
      schirm.className = 'schirm';
      schirm.style.display = 'flex';
      aufstellen(L, farbe, mitfahrer || [], SCHWEBT[name] && !(L.fahrzeuge && L.fahrzeuge.motorrad), da);
      if (decke) {
        W.stand(vorher);
        setTimeout(da, 900);                                 // so lange laeuft die Farbe bis zum alten Stand
        var b = new Image(); b.onload = b.onerror = function () { setTimeout(da, 60); }; b.src = ort;
      }
    },
    einfrieren: einfrieren,
    // Das Ladebild, wie es gerade aussieht, zum Weiterzeigen nach dem Neuladen der Seite
    sichern: function () {
      var lb = schirm.querySelector('.lb');
      einfrieren();
      return lb ? { html: merk ? lb.outerHTML.split(new URL(ort, document.baseURI).href).join(merk).split(ort).join(merk) : lb.outerHTML, stand: wert } : null;
    },
    an: function () { return !!bild; },
    stand: function (s) { wert = Math.max(wert, s); if (bild) bild.stand(s); },
    text: function (t) { if (bild) bild.text(t); },
    gemalt: function (f) { if (bild) bild.gemalt(f); else f(); },
    // Das Rennen laeuft schon darunter, das Ladebild blendet kurz aus
    fertig: function () {
      if (!bild) return;
      bild.fertig(); bild = null;
      schirm.className = 'schirm geht';
      uhr = setTimeout(function () { W.weg(); }, 330);
    },
    weg: function (decke) {
      var d = document.getElementById('lade-decke');
      clearTimeout(uhr);
      if (d && d !== decke) d.parentNode.removeChild(d);
      if (bild) { bild.weg(); bild = null; }
      buehne = null;
      schirm.style.display = 'none';
    }
  };
  return W;
})();
