// Kurvenschilder: vor jeder Kurve steht aussen am Strassenrand ein Schild mit ">" (normale Kurve)
// oder ">>" (scharfe Kurve), die Pfeile zeigen in Kurvenrichtung. Die Schilder sind nur ein Hinweis: sie stehen in
// einem eigenen Feld (teil.schild), nicht bei den Randobjekten. So werden sie nie gespiegelt oder ausgeduennt, und
// Hindernisse, Sterne und das Fahren kennen sie nicht. Ab welcher Staerke eine Kurve scharf ist, steht nur in
// strecke-zufall.js (ZAHLEN.engAb). Welches Material eine Welt nimmt, steht in ihrer Landschaft (Feld "schild").

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Schilder = {

  VORLAUF: 60,        // Teilstuecke vor Kurvenbeginn (rund 1 Sekunde bei Hoechsttempo)
  VORLAUF_SCHARF: 90, // vor scharfen Kurven frueher, damit Zeit zum Bremsen bleibt (Bergpass: stattdessen ein zweites Schild)
  BREITE: 0.8,        // Schildbreite in halben Strassenbreiten; die Hoehe (mit Pfosten) ist gleich gross
  VERSATZ: 1.62,      // Mitte des Schilds neben der Strassenmitte (Innenkante 1,22: neben Randstein und Leuchtmarken)
  FREI_DAVOR: 40,     // in diesem Bereich vor dem Schild (Teilstuecke) und
  FREI_DANACH: 3,
  FREI_BIS: 2.3,      // bis zu diesem Abstand von der Mitte weichen Randobjekte auf der Schildseite

  // Schilder in die gebaute Strecke setzen. Benutzt keine Zufallszahlen.
  setzen: function (strecke, daten) {
    var S = Rennen.Schilder, teile = strecke.teile, N = teile.length;
    var engAb = Rennen.Zufallsstrecke.ZAHLEN.engAb;
    var start = 0, i, a, n;
    strecke.schilder = [];
    for (i = 0; i < daten.abschnitte.length; i++) {
      a = daten.abschnitte[i];
      if (a[3] !== 0) {
        n = ((start - (!daten.wand && Math.abs(a[3]) >= engAb ? S.VORLAUF_SCHARF : S.VORLAUF)) % N + N) % N;
        var richtung = a[3] > 0 ? 1 : -1;              // 1 = Rechtskurve
        var schild = { seg: n, kurvenStart: start, richtung: richtung, seite: -richtung, scharf: Math.abs(a[3]) >= engAb };
        teile[n].schild = schild;
        strecke.schilder.push(schild);
        S.freiraeumen(teile, daten, schild);
        if (daten.wand && schild.scharf) {       // vor einer Kehre zusaetzlich frueher warnen
          var frueh = ((start - 2 * S.VORLAUF + 10) % N + N) % N;
          if (!teile[frueh].schild) {
            teile[frueh].schild = { seg: frueh, kurvenStart: start, richtung: richtung, seite: -richtung, scharf: true, frueh: true };
            strecke.schilder.push(teile[frueh].schild);
          }
        }
      }
      start += a[0] + a[1] + a[2];
    }
  },

  // Randobjekte, die das Schild verdecken wuerden, weichen (kurz davor auf derselben Seite, nah an der Strasse)
  freiraeumen: function (teile, daten, schild) {
    var S = Rennen.Schilder, N = teile.length, q, t;
    function bleibt(o) {
      if (o.versatz * schild.seite <= 0) return true;
      var typ = daten.objekte[o.name];
      return Math.abs(o.versatz) - typ.breite * (o.groesse || 1) / 2 >= S.FREI_BIS;
    }
    for (q = -S.FREI_DAVOR; q <= S.FREI_DANACH; q++) {
      t = teile[((schild.seg + q) % N + N) % N];
      if (t.objekte.length) t.objekte = t.objekte.filter(bleibt);
    }
  },

  // ---------------------------------------------------------------------------
  // Zeichnen (je Welt einmal in kleine Bilder; keine Bilddateien)
  // ---------------------------------------------------------------------------

  // Schluessel eines Bildes: Richtung und Zahl der Pfeile
  schluessel: function (schild) { return (schild.richtung > 0 ? 'r' : 'l') + (schild.scharf ? 2 : 1); },

  bilder: function (material) {
    var S = Rennen.Schilder, ergebnis = {};
    [-1, 1].forEach(function (richtung) {
      [false, true].forEach(function (scharf) {
        var c = document.createElement('canvas');
        c.width = c.height = 256;
        S.zeichnen(c.getContext('2d'), material, richtung, scharf);
        ergebnis[S.schluessel({ richtung: richtung, scharf: scharf })] = c;
      });
    });
    return ergebnis;
  },

  // Pfeilform: ueberall gleich, nur die Farben wechseln
  pfeile: function (c, richtung, scharf, farbe, rand, schein) {
    var mitten = scharf ? [-48, 48] : [0], mitteY = 98, halbB = 30, halbH = 52;
    function weg() {
      var i, x;
      c.beginPath();
      for (i = 0; i < mitten.length; i++) {
        x = 128 + mitten[i];
        c.moveTo(x - richtung * halbB, mitteY - halbH);
        c.lineTo(x + richtung * halbB, mitteY);
        c.lineTo(x - richtung * halbB, mitteY + halbH);
      }
    }
    c.save();
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
    weg(); c.strokeStyle = rand; c.lineWidth = 42; c.stroke();
    if (schein) { c.shadowColor = schein; c.shadowBlur = 18; }
    weg(); c.strokeStyle = farbe; c.lineWidth = 29; c.stroke();
    c.restore();
  },

  // Tafel als Vieleck (Punkte [x, y])
  flaeche: function (c, punkte, farbe, rand, dicke) {
    var i;
    c.beginPath();
    c.moveTo(punkte[0][0], punkte[0][1]);
    for (i = 1; i < punkte.length; i++) c.lineTo(punkte[i][0], punkte[i][1]);
    c.closePath();
    c.fillStyle = farbe;
    c.fill();
    if (rand) { c.strokeStyle = rand; c.lineWidth = dicke; c.lineJoin = 'round'; c.stroke(); }
  },

  linie: function (c, punkte, farbe, dicke) {
    var i;
    c.beginPath();
    c.moveTo(punkte[0][0], punkte[0][1]);
    for (i = 1; i < punkte.length; i++) c.lineTo(punkte[i][0], punkte[i][1]);
    c.strokeStyle = farbe;
    c.lineWidth = dicke;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  },

  kreis: function (c, x, y, r, farbe) {
    c.fillStyle = farbe;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  },

  pfosten: function (c, farbe, dunkel, breite) {
    var x = 128 - breite / 2;
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(128, 247, 48, 8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = farbe;
    c.fillRect(x, 150, breite, 98);
    c.fillStyle = dunkel;
    c.fillRect(x + breite * 0.62, 150, breite * 0.38, 98);
  },

  // Holzbretter mit Maserung (Sommerwald, Winterberge)
  bretter: function (c, holz, fuge, maser) {
    var S = Rennen.Schilder, i;
    S.flaeche(c, [[6, 26], [250, 22], [252, 172], [4, 175]], holz, fuge, 9);
    for (i = 1; i < 3; i++) S.linie(c, [[9, 24 + i * 50], [248, 23 + i * 50]], fuge, 4);
    for (i = 0; i < 9; i++) {
      var y = 36 + i * 15.5, x = 14 + (i * 83) % 150;
      S.linie(c, [[x, y], [x + 30, y + 2], [x + 62, y - 1]], maser, 2.5);
    }
  },

  zeichnen: function (c, material, richtung, scharf) {
    var S = Rennen.Schilder, i;

    if (material === 'holz') {
      S.pfosten(c, '#6b4522', '#4a2d13', 30);
      S.bretter(c, '#8a572a', '#45270f', 'rgba(50,25,8,0.45)');
      for (i = 0; i < 4; i++) S.kreis(c, i % 2 ? 236 : 20, i < 2 ? 38 : 158, 5, '#2c1a0a');
      S.pfeile(c, richtung, scharf, '#fff1c8', '#2a1605');

    } else if (material === 'warnung') {
      S.flaeche(c, [[10, 18], [246, 18], [250, 22], [250, 174], [246, 178], [10, 178], [6, 174], [6, 22]], '#ffcf1f', '#1b1b1f', 12);
      for (i = 0; i < 4; i++) S.kreis(c, i % 2 ? 232 : 24, i < 2 ? 36 : 160, 6, '#1b1b1f');
      S.pfeile(c, richtung, scharf, '#17171c', '#fff6d0');

    } else if (material === 'winterholz') {
      S.pfosten(c, '#4a362a', '#32231a', 30);
      S.bretter(c, '#4b3427', '#20140d', 'rgba(255,230,200,0.14)');
      S.pfeile(c, richtung, scharf, '#ffe27a', '#140b05');
      // Schneehaube mit weichen Zapfen
      c.fillStyle = '#f4f9ff';
      c.beginPath();
      c.moveTo(0, 30);
      c.quadraticCurveTo(8, 6, 52, 10); c.quadraticCurveTo(92, -4, 134, 8); c.quadraticCurveTo(190, -2, 222, 10);
      c.quadraticCurveTo(254, 10, 256, 30);
      c.quadraticCurveTo(240, 44, 224, 30); c.quadraticCurveTo(196, 22, 170, 32); c.quadraticCurveTo(150, 46, 132, 30);
      c.quadraticCurveTo(96, 20, 66, 32); c.quadraticCurveTo(46, 48, 30, 31); c.quadraticCurveTo(14, 26, 0, 30);
      c.fill();
      S.linie(c, [[14, 25], [70, 22], [130, 24], [190, 22], [242, 25]], 'rgba(150,180,215,0.55)', 3);

    } else if (material === 'blech') {
      S.pfosten(c, '#7a5b44', '#553d2c', 18);
      S.flaeche(c, [[8, 22], [120, 25], [248, 20], [251, 92], [246, 173], [130, 170], [10, 175], [5, 100]], '#dcb67a', '#7a4a26', 8);
      var rost = [[30, 40, 15], [222, 150, 22], [210, 38, 9], [44, 156, 11], [128, 34, 6], [20, 110, 7], [236, 90, 8]];
      for (i = 0; i < rost.length; i++) {
        S.kreis(c, rost[i][0], rost[i][1], rost[i][2], 'rgba(140,70,28,0.38)');
        S.kreis(c, rost[i][0] + 4, rost[i][1] + 3, rost[i][2] * 0.5, 'rgba(110,50,20,0.45)');
      }
      for (i = 0; i < 6; i++) S.linie(c, [[30 + i * 37, 44 + (i * 53) % 110], [52 + i * 37, 46 + (i * 53) % 110]], 'rgba(255,240,205,0.6)', 2);
      for (i = 0; i < 4; i++) S.kreis(c, i % 2 ? 234 : 22, i < 2 ? 36 : 158, 5, '#5a3a24');
      S.pfeile(c, richtung, scharf, '#2b130a', '#f7e4bb');

    } else if (material === 'neon') {
      S.pfosten(c, '#3a4256', '#232a3a', 18);
      c.save();
      c.shadowColor = '#38e0ff'; c.shadowBlur = 12;
      S.flaeche(c, [[30, 20], [226, 20], [248, 42], [248, 154], [226, 176], [30, 176], [8, 154], [8, 42]], '#0d1322', '#38e0ff', 8);
      c.restore();
      for (i = 0; i < 7; i++) S.linie(c, [[18, 46 + i * 18], [238, 46 + i * 18]], 'rgba(120,160,255,0.14)', 2);
      S.linie(c, [[96, 30], [160, 30]], '#c98cff', 5);
      S.linie(c, [[96, 166], [160, 166]], '#c98cff', 5);
      S.pfeile(c, richtung, scharf, '#d6ffff', '#0b5f7a', '#38e0ff');

    } else if (material === 'stein') {
      S.pfosten(c, '#66756f', '#47544f', 44);
      S.flaeche(c, [[8, 52], [28, 28], [80, 16], [150, 12], [214, 22], [244, 44], [250, 110], [244, 172], [180, 176], [90, 171], [12, 176], [6, 110]], '#77877f', '#394641', 8);
      S.flaeche(c, [[22, 40], [234, 40], [236, 158], [20, 158]], '#1d2b2a', '#4c5c55', 4);
      S.linie(c, [[40, 18], [52, 32], [44, 40]], '#394641', 3);
      S.linie(c, [[212, 158], [204, 166], [214, 175]], '#394641', 3);
      S.linie(c, [[172, 13], [180, 28], [196, 36]], '#394641', 3);
      var moos = [[20, 34, 13], [38, 24, 9], [236, 166, 14], [218, 172, 9], [14, 170, 10]];
      for (i = 0; i < moos.length; i++) S.kreis(c, moos[i][0], moos[i][1], moos[i][2], '#4f8a5c');
      S.pfeile(c, richtung, scharf, '#a9ffe6', '#0e3b35', '#35f0c0');

    } else if (material === 'treibholz') {
      S.pfosten(c, '#9c8468', '#75604a', 26);
      S.flaeche(c, [[14, 30], [66, 20], [124, 28], [186, 18], [246, 30], [238, 62], [252, 96], [240, 134], [248, 170], [180, 178], [118, 168], [56, 177], [8, 166], [18, 128], [4, 92], [16, 60]], '#cdb997', '#6f5a41', 7);
      for (i = 0; i < 8; i++) {
        var y = 42 + i * 17, x = 22 + (i * 71) % 120;
        S.linie(c, [[x, y], [x + 40, y + 4], [x + 92, y - 2]], 'rgba(110,88,62,0.45)', 3);
      }
      S.pfeile(c, richtung, scharf, '#0f2646', '#fff8e8');
      // Korallen an den Ecken
      var ast = function (x0, y0, farbe, s) {
        S.linie(c, [[x0, y0], [x0 - 2 * s, y0 - 22 * s], [x0 - 9 * s, y0 - 34 * s]], farbe, 9 * s);
        S.linie(c, [[x0 - 2 * s, y0 - 18 * s], [x0 + 10 * s, y0 - 30 * s]], farbe, 7 * s);
        S.kreis(c, x0 - 9 * s, y0 - 34 * s, 6 * s, farbe);
        S.kreis(c, x0 + 10 * s, y0 - 30 * s, 5 * s, farbe);
      };
      ast(20, 42, '#ff6f8b', 0.9);
      ast(236, 40, '#ff9a3c', 0.8);
      ast(236, 186, '#ff6f8b', 0.75);
      ast(20, 188, '#ff9a3c', 0.6);
      S.kreis(c, 112, 224, 8, '#e8e0d0');
      S.kreis(c, 142, 204, 6, '#e8e0d0');

    } else {   // schlichte Tafel (Unterwasser)
      S.pfosten(c, '#5b7f9c', '#3c5a75', 20);
      S.flaeche(c, [[20, 22], [236, 22], [248, 34], [248, 162], [236, 174], [20, 174], [8, 162], [8, 34]], '#123a63', '#8fd0ff', 8);
      for (i = 0; i < 4; i++) S.kreis(c, i % 2 ? 232 : 24, i < 2 ? 38 : 158, 5, '#8fd0ff');
      S.pfeile(c, richtung, scharf, '#ffffff', '#06182c');
    }
  }
};
