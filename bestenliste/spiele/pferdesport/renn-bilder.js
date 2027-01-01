// Bilder fürs Galopprennen. Alles wird vor dem Start geladen (Landschaft, Bahn und die sechs Pferde mit
// eingefärbtem Trikot, verkleinert auf den Maßstab), im Rennen wird nichts nachgeladen.
(function (wurzel) {
  'use strict';
  const D = wurzel.RennDaten, V = '?v=202701011427';
  const URL = function (name) { return 'bilder/' + name + '.webp' + V; };
  const GRUND = ['renn-sattel-fern_park', 'renn-sattel-gras1', 'renn-sattel-baum0', 'renn-sattel-baum1', 'renn-sattel-busch'];
  let umgebung = {}, pferde = null, nummer = 0, geholt = 0, noetig = 1;   // die letzten beiden fürs Ladebild

  function laden(name) {
    return new Promise(function (gut, schlecht) {
      const b = new Image();
      b.onload = function () {
        if (b.decode) {                              // entpacken, aber nie länger als 3 s darauf warten
          setTimeout(function () { gut(b); }, 3000);
          b.decode().then(function () { gut(b); }, function () { gut(b); });
        } else gut(b);
      };
      b.onerror = function () { schlecht(new Error(name)); };
      b.src = URL(name);
    });
  }
  function flaeche(b, h) { const cv = document.createElement('canvas'); cv.width = b; cv.height = h; return cv; }
  function weg(bild) { bild.onload = bild.onerror = null; bild.removeAttribute('src'); }

  // Trikot (Graustufen) einfärben: Grauwert mal Farbe durch 255, Deckkraft bleibt.
  function faerben(grau, farbe, b, h) {
    const cv = flaeche(b, h), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(grau, 0, 0, b, h);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = 'rgb(' + farbe.join(',') + ')';
    c.fillRect(0, 0, b, h);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(grau, 0, 0, b, h);
    return cv;
  }

  // Vorschaubild auf dem Startbild (nur eine Zelle)
  const klein = {};
  function vorschau(cv, pferd, trikot, sprung) {
    const hole = function (n) { return klein[n] || (klein[n] = laden(n)); };
    const marke = pferd + '/' + trikot.id, art = sprung ? '-sprung' : '';
    cv.dataset.soll = marke;
    return Promise.all([hole('renn-klein-' + pferd + art), hole('renn-klein-' + pferd + art + '-trikot')]).then(function (b) {
      if (cv.dataset.soll !== marke) return;
      const zw = D.zelle[0], zh = D.zelle[1];
      cv.width = zw; cv.height = zh;
      const c = cv.getContext('2d');
      c.clearRect(0, 0, zw, zh);
      c.drawImage(b[0], 0, 0);
      const t = faerben(b[1], trikot.farbe, zw, zh);
      c.drawImage(t, 0, 0); t.width = 0;
    });
  }

  function freigeben() {
    nummer++;
    if (pferde) pferde.boegen.forEach(function (b) { b.cv.width = 0; b.cv.height = 0; });
    pferde = null;
    umgebung = {};
  }

  // paare: sechs { pferd, trikot } (Objekte aus RennDaten), das eigene zuerst. k = Gerätepixel je Bildpixel.
  // kulisse: Name aus RennBild.KULISSEN, ihre Bilder werden nur für diese Bahn geladen
  function bereit(paare, k, kulisse) {
    const dazu = kulisse ? wurzel.RennBild.KULISSEN[kulisse].bilder.map(function (n) { return 'kulisse-' + kulisse + '-' + n; }) : [];
    Object.keys(umgebung).forEach(function (n) { if (n.indexOf('kulisse-') === 0 && dazu.indexOf(n) < 0) delete umgebung[n]; });
    const UMGEBUNG = GRUND.concat(dazu);
    k = Math.max(0.35, Math.min(1, Math.round(k * 20) / 20));
    const schluessel = paare.map(function (p) { return p.pferd.id + '-' + p.trikot.id; }).join(',') + '/' + k;
    if (pferde && pferde.schluessel === schluessel && UMGEBUNG.every(function (n) { return umgebung[n]; })) return Promise.resolve();
    const nr = ++nummer;
    if (pferde) pferde.boegen.forEach(function (b) { b.cv.width = 0; b.cv.height = 0; });
    pferde = null;
    const boegen = [];
    const fehlt = UMGEBUNG.filter(function (n) { return !umgebung[n]; });
    geholt = 0; noetig = fehlt.length + 2 * paare.length;
    let kette = Promise.all(fehlt.map(function (n) {
      return laden(n).then(function (b) { if (nr === nummer) { umgebung[n] = b; geholt++; } });
    }));
    // Nacheinander, damit nie alle großen Bilder gleichzeitig entpackt im Speicher liegen.
    paare.forEach(function (paar) {
      kette = kette.then(function () {
        return Promise.all([laden('renn-' + paar.pferd.id), laden('renn-' + paar.pferd.id + '-trikot')]);
      }).then(function (b) {
        if (nr !== nummer) throw new Error('überholt');
        const zb = Math.round(D.zelle[0] * k), zh = Math.round(D.zelle[1] * k), zeilen = D.bilder / D.spalten;
        const cv = flaeche(zb * D.spalten, zh * zeilen), c = cv.getContext('2d');
        c.imageSmoothingQuality = 'high';
        const t = faerben(b[1], paar.trikot.farbe, b[1].naturalWidth, b[1].naturalHeight);
        for (let i = 0; i < D.bilder; i++) {
          const sx = (i % D.spalten) * D.zelle[0], sy = Math.floor(i / D.spalten) * D.zelle[1];
          const dx = (i % D.spalten) * zb, dy = Math.floor(i / D.spalten) * zh;
          c.drawImage(b[0], sx, sy, D.zelle[0], D.zelle[1], dx, dy, zb, zh);
          c.drawImage(t, sx, sy, D.zelle[0], D.zelle[1], dx, dy, zb, zh);
        }
        t.width = 0; b.forEach(weg); geholt += 2;
        boegen.push({ cv: cv, zb: zb, zh: zh, pferd: paar.pferd, trikot: paar.trikot });
      });
    });
    return kette.then(function () {
      if (nr !== nummer) throw new Error('überholt');
      pferde = { schluessel: schluessel, k: k, boegen: boegen };
    }, function (e) {
      boegen.forEach(function (b) { b.cv.width = 0; });
      throw e;
    });
  }

  wurzel.RennBilder = { bereit: bereit, anteil: function () { return geholt / noetig; }, freigeben: freigeben, vorschau: vorschau, url: URL,
    umgebung: function () { return umgebung; }, pferde: function () { return pferde && pferde.boegen; } };
})(this);
