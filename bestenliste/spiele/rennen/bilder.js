// Bilder der Landschaften (nur eigene Dateien vom selben Server). Beim Oeffnen der Seite nur die Bilder fuer die Kacheln,
// die uebrigen erst beim Start ihrer Welt (mit Ladebalken, vor dem Countdown), nie im laufenden Rennen.
// Ein Bild gilt erst als geladen, wenn es auch ausgepackt (dekodiert) ist. Fehlt eine Datei, bleibt es beim gezeichneten Bild.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Bilder = (function () {
  var geladen = {};     // Pfad -> fertiges Bild
  var unterwegs = {};   // Pfad -> wer wartet (damit kein Bild doppelt angefordert wird)
  // dasselbe Versionsanhaengsel wie diese Datei, damit das iPad nach einem Update auch neue Bilder holt
  var src = (document.currentScript && document.currentScript.src) || '';
  var anhang = src.indexOf('?') >= 0 ? src.slice(src.indexOf('?')) : '';

  // Auspacken: decode() (Safari ab 11.1); geht das nicht, einmal auf eine kleine Flaeche zeichnen
  function auspacken(img, fertig) {
    function ersatz() {
      try {
        var c = document.createElement('canvas');
        c.width = c.height = 4;
        c.getContext('2d').drawImage(img, 0, 0, 4, 4);
      } catch (e) {}
      fertig();
    }
    if (img.decode) img.decode().then(fertig, ersatz);
    else ersatz();
  }

  function einBild(pfad, fertig) {
    if (geladen[pfad]) { fertig(); return; }
    if (unterwegs[pfad]) { unterwegs[pfad].push(fertig); return; }
    var warten = unterwegs[pfad] = [fertig], img = new Image();
    function ende(gut) {
      if (gut) geladen[pfad] = img;
      delete unterwegs[pfad];   // nach einem Fehler beim naechsten Start neu versuchen
      warten.forEach(function (f) { f(); });
    }
    img.onload = function () { auspacken(img, function () { ende(true); }); };
    img.onerror = function () { ende(false); };
    img.src = pfad + anhang;
  }

  // Pfade ohne Doppelte und ohne leere Angaben
  function ohneDoppelte(liste) {
    return liste.filter(function (p, i) { return p && liste.indexOf(p) === i; });
  }

  var B = {
    stand: 0,   // zaehlt mit, sobald ein Schwung Bilder da (oder ausgefallen) ist
    GRENZE: 15000,   // Millisekunden; danach startet das Rennen auch ohne die fehlenden Bilder

    holen: function (pfad) { return pfad && geladen[pfad] || null; },

    // alle Bilder einer Welt
    pfade: function (L) {
      var liste = [L.panorama, L.vorschaubild, L.tiefe], n, a;
      for (n in L.objekte) liste.push(L.objekte[n].bild);
      for (n in L.hindernisse.arten) {
        a = L.hindernisse.arten[n];
        liste.push(a.bild);
        (a.aufbau || []).forEach(function (teile) { teile.forEach(function (t) { liste.push(t[0]); }); });
        liste = liste.concat(a.bilder || [], (a.aufbruch || []).map(function (t) { return t[0]; }));
      }
      if (L.wand) liste = liste.concat([L.wand.bilder.fels, L.wand.bilder.mauer]);
      if (L.tal) liste.push(L.tal);
      if (L.belag) liste.push(L.belag.bild);
      if (L.boden) liste.push(L.boden.bild);
      if (L.siedlung) { liste.push(L.siedlung.bahn.wagenBild, L.siedlung.bahn.bugHinten, L.siedlung.bahn.bugVorn, L.siedlung.bahn.traegerBild, L.siedlung.bahn.stelzeBild, L.siedlung.horizont.hafen.bild); L.siedlung.horizont.schiffe.forEach(function (s) { liste.push(s.bild); }); }
      if (Rennen.Himmelsleben) liste = liste.concat(Rennen.Himmelsleben.pfade(L));
      if (L.polarlicht) liste.push(L.polarlicht.bild);
      for (var o in L.objekte) if (L.objekte[o].fluegel) liste.push(L.objekte[o].fluegel.bild);
      if (L.bergBilder) liste = liste.concat(L.bergBilder);
      if (L.tempelberg) liste.push(L.tempelberg.tempel, L.tempelberg.saeule, L.tempelberg.schale, L.tempelberg.podest, L.tempelberg.statue, L.tempelberg.bahn.bild, L.tempelberg.platz.bild, L.tempelberg.stirnBild);
      if (L.tunnel) liste = liste.concat([L.tunnel.einfahrt.bild, L.tunnel.einfahrt.bogen, L.tunnel.einfahrt.vorbau && L.tunnel.einfahrt.vorbau.fels, L.tunnel.einschnitt && L.tunnel.einschnitt.wand, L.tunnel.einschnitt && L.tunnel.einschnitt.saum].concat(L.tunnel.gemalt ? [L.tunnel.gemalt.wand, L.tunnel.gemalt.kammer, L.tunnel.gemalt.saeule].concat(L.tunnel.gemalt.amBoden ? L.tunnel.gemalt.amBoden.bilder : []) : []), L.tunnel.zapfen || [], L.tunnel.kristalle || [], L.tunnel.szenen || [], L.tunnel.einfahrt.vorbau ? L.tunnel.einfahrt.vorbau.korallen.map(function (k) { return k[0]; }) : []);
      var F = L.fahrzeuge;
      if (F) liste = liste.concat([F.grau, F.maske], F.farbig, F.verkehr, F.marke ? [F.marke.bild] : [], F.salto ? [F.salto.grau, F.salto.maske] : []);
      return ohneDoppelte(liste);
    },

    // nur die Bilder, die auf den Kacheln zu sehen sind (vorschau.js: Hintergrund und die ersten sechs Randobjekte)
    kachelPfade: function (L) {
      return ohneDoppelte([L.kachelbild, L.fahrzeuge && L.fahrzeuge.grau, L.fahrzeuge && L.fahrzeuge.maske]);
    },
    vorschauPfade: function (landschaften) {
      var liste = [], k, L;
      for (k in landschaften) {
        L = landschaften[k];
        if (L.kachelbild) { liste = liste.concat(B.kachelPfade(L)); continue; }
        liste.push(L.vorschaubild);
        if (L.stadt) liste.push(L.tiefe, L.objekte.turmDreh.bild, L.objekte.turmGlas.bild, L.objekte.turmRing.bild, L.objekte.turmStufen.bild);
        if (L.fahrzeuge && L.fahrzeuge.kachel) liste.push(L.fahrzeuge.grau, L.fahrzeuge.maske);
        L.rand.slice(0, 6).forEach(function (r) { liste.push(L.objekte[r.objekt] && L.objekte[r.objekt].bild); });
      }
      return ohneDoppelte(liste);
    },

    // Bilder anderer Welten vergessen, damit der Speicher nicht mit jeder gespielten Welt voller wird
    nurBehalten: function (pfade) {
      for (var p in geladen) if (pfade.indexOf(p) < 0) delete geladen[p];
    },

    // fortschritt(fertige, gesamt) wahlweise; fertig() kommt genau einmal, spaetestens nach GRENZE.
    // Ist schon alles da, sofort (ohne Ladebalken).
    laden: function (pfade, fortschritt, fertig) {
      var gesamt = pfade.length, n = 0, vorbei = false, uhr = null;
      var fehlen = pfade.filter(function (p) { return !geladen[p]; });
      function schluss() {
        if (vorbei) return;
        vorbei = true;
        clearTimeout(uhr);
        B.stand++;
        fertig();
      }
      if (!fehlen.length) { fertig(); return; }              // nichts Neues: der Stand bleibt, sonst baut der Zeichner bei jedem Rennen alle Bilder noch einmal
      n = gesamt - fehlen.length;
      if (fortschritt) fortschritt(n, gesamt);
      uhr = setTimeout(schluss, B.GRENZE);
      fehlen.forEach(function (pfad) {
        einBild(pfad, function () {
          n++;
          if (!vorbei && fortschritt) fortschritt(n, gesamt);
          if (n === gesamt) schluss();
        });
      });
    }
  };
  return B;
})();
