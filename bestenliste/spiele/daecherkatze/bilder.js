// Bilder der Dächerkatze: Maße (in Spiel-Einheiten) und Laden. Fehlt ein Bild, zeichnet bild.js wie bisher per Code.
(function (ziel) {
  'use strict';
  const V = '?v=202701011427';
  // b/h = Größe in Spiel-Einheiten. tuer: Höhe des Türbodens über der Unterkante, lampe: Höhe des Leuchtfeuers.
  const MASSE = {
    'katze': { zelle: [130, 100], anker: [76, 92] },
    'dachkante': { b: 213.33, h: 40, ueber: 2 }, 'stegkante': { b: 292.17, h: 48, ueber: 1 },
    'wand-fachwerk': { b: 270, h: 300 }, 'wand-ziegel': { b: 270, h: 300 }, 'wand-blau': { b: 270, h: 300 },
    'wand-holz': { b: 270, h: 300 }, 'wand-stein': { b: 270, h: 300 },
    'laterne-aus': { b: 33.7, h: 140 }, 'laterne-an': { b: 33.9, h: 140 },
    'schiffslaterne-aus': { b: 21.2, h: 140 }, 'schiffslaterne-an': { b: 21.2, h: 140 },
    'markise': { b: 220, h: 101.1 }, 'segel': { b: 220, h: 207.4 }, 'korb': { b: 160, h: 176.5 },
    'uhrturm': { b: 128.6, h: 520, tuer: 0, lampe: 330 }, 'leuchtturm': { b: 165.6, h: 470, tuer: 17, lampe: 405 },
    'budenkante-aus': { b: 160.28, h: 46, ueber: 1 }, 'budenkante-an': { b: 160.28, h: 46, ueber: 1 },
    'kugellampe-aus': { b: 27.3, h: 140 }, 'kugellampe-an': { b: 27.3, h: 140 },
    'trampolin': { b: 220, h: 40.8, tritt: 7 }, 'gondel': { b: 160, h: 67.3, tritt: 9 },
    // Ziel im Rummel: Station mit Tür (versatz: Türmitte gegen Bildmitte), dahinter das Riesenrad
    'station': { b: 200.4, h: 190, tuer: 0, lampe: 480, versatz: -2 },
    'dampfrohr': { b: 20, h: 61.9 }, 'taube': { zelle: 80, boden: 76, mitte: [40, 50] },
    // Am Fluss (tritt: Trittfläche unter der Bildoberkante)
    'graskante': { b: 242.7, h: 43.8, ueber: 9 }, 'wand-erde': { b: 270, h: 300 },
    'lampion-aus': { b: 73.8, h: 150 }, 'lampion-an': { b: 73.8, h: 150, licht: [58.9, 31.9] },
    'stein-a': { b: 150, h: 44.2, tritt: 6 }, 'stein-b': { b: 150, h: 38.5, tritt: 5 }, 'seerose': { b: 130, h: 20.8, tritt: 9 },
    'baumstamm': { b: 230, h: 29.2, tritt: 5 }, 'ruderboot': { b: 240, h: 41.2, tritt: 9 }, 'floss': { b: 230, h: 31.5, tritt: 6 },
    'hausboot': { b: 560, h: 103.8, tritt: 6 }, 'steg': { b: 520, h: 60.8, tritt: 5 }, 'schilf': { b: 165.8, h: 120 },
    'muehle': { b: 370.4, h: 330, tuer: 0, lampe: 300, versatz: 9.5 }, 'muehlrad': { b: 300, h: 300 },
    'riesenrad-aus': { b: 560, h: 554.2, nabe: [283, 244], kranz: 272 }, 'riesenrad-an': { b: 560, h: 554.2 }
  };
  const bilder = {};
  const laeuft = {};
  function laden(name, endung) {
    if (laeuft[name]) return laeuft[name];
    bilder[name] = null;
    return laeuft[name] = new Promise(fertig => {
      const i = new Image();
      i.onload = () => { bilder[name] = i; fertig(); };
      i.onerror = () => fertig();
      i.src = 'bilder/' + name + '.' + (endung || 'webp') + V;
    });
  }
  // Bilder einer Welt erst laden, wenn sie gebraucht wird (samt Katze und ihren Erzählkarten)
  const welten = new Map();                      // Strecke -> { versprechen, ganz }
  function lade(strecke) {
    let e = welten.get(strecke);
    if (e) return e.versprechen;
    welten.set(strecke, e = { ganz: false, n: 0, alle: 1 });
    const w = strecke.welt, liste = [laden('katze')];
    if (w) {
      [w.hintergrund, w.kante, w.kanteAn, w.korb, w.feder, w.turm].concat(w.laterne, w.rad || [], w.dinge || []).forEach(n => { if (n) liste.push(laden(n)); });
      w.waende.forEach(n => { liste.push(laden(n)); if (!w.fluss) liste.push(laden(n + '-licht')); });
      if (w.tag) liste.push(laden(w.tag));
      Object.values(w.karten || {}).forEach(k => k.forEach(karte => liste.push(laden(karte.bild))));
    }
    e.alle = liste.length; liste.forEach(p => p.then(() => { e.n++; }));
    const alles = Promise.all(liste);
    // hängt ein Bild, geht es nach 8 Sekunden auch ohne weiter
    const notfalls = new Promise(f => setTimeout(f, 8000));
    return e.versprechen = Promise.race([alles, notfalls]).then(() => { e.ganz = true; });
  }
  const geladen = strecke => { const e = welten.get(strecke); return !!e && e.ganz; };
  const anteil = strecke => { const e = welten.get(strecke); return e ? e.n / e.alle : 0; };   // fürs Ladebild
  const api = { MASSE: MASSE, bild: n => bilder[n] || null, lade: lade, geladen: geladen, anteil: anteil };
  ziel.KatzeBilder = api;
})(window);
