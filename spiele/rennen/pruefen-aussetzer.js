// Pruefwerkzeug (wird im Spiel NICHT geladen): Bildaussetzer. Faehrt zwei Runden Teilstueck fuer Teilstueck und sucht
//   a) Zeichenpunkte der Rampen weit ausserhalb des Bildes, b) einzelne Bilder, die ganz anders aussehen als das davor und danach.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-aussetzer.js [Welt oder Nummer ...]      ohne Angabe: alle Welten
'use strict';
const alle = ['sommerwald', 'winterberge', 'wueste', 'planet', 'versunkenestadt', 'korallenriff', 'hochstadt', 'bergpass', 'unterwasser'];
function pruefe() {
  P.aussetzer = function (runden) {
    var R = Rennen, z = P.z, N = P.s.teile.length, ctx = z.ctx, B = z.breite, H = z.hoehe, wild = [], blitz = [], jetzt = 0;
    var klein = document.createElement('canvas'); klein.width = 40; klein.height = 28;
    var k = klein.getContext('2d', { willReadFrequently: true }), echt = R.Rampen.zeichne, bilder = [], i, j, n;
    R.Rampen.zeichne = function () {
      var schlimm = 0, l = ctx.lineTo, a = arguments;
      ctx.lineTo = function (x, y) { if (!(y > -3 * H && y < 6 * H)) schlimm = Math.max(schlimm, Math.abs(y) || 1); return l.call(ctx, x, y); };
      try { echt.apply(this, a); } finally { delete ctx.lineTo; }
      if (schlimm) { var q = (a[1].seg - a[2] + N) % N; if (q < N / 2 && q > 4) wild.push([jetzt, q, Math.round(schlimm)]); }
    };
    function unterschied(a, b) { var s = 0; for (var i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length / 4 * 3); }
    for (n = 0; n < runden * N; n++) {
      jetzt = n;
      P.bild(n, 0, n / 60);
      k.drawImage(z.leinwand, 0, 0, 40, 28);
      bilder.push(k.getImageData(0, 0, 40, 28).data);
      if (bilder.length > 14) bilder.shift();
      // Laenge des Aussetzers 1 bis 10 Bilder: Mitte weicht stark ab, Anfang und Ende sind sich aehnlich
      if (bilder.length === 14) {
        var ra = unterschied(bilder[0], bilder[13]), m = unterschied(bilder[0], bilder[6]), e = unterschied(bilder[13], bilder[6]);
        if (Math.min(m, e) > 12 && Math.min(m, e) > 2.2 * ra) { if (!blitz.length || n - blitz[blitz.length - 1][0] > 14) blitz.push([n, Math.round(Math.min(m, e)), Math.round(ra)]); }
      }
    }
    R.Rampen.zeichne = echt;
    return { wild: wild, blitz: blitz };
  };
}
(async () => {
  const S = await require('./pruefen-seite.js').start();
  let fehler = 0;
  try {
    await S.js('(' + pruefe + ')()');
    for (const w of process.argv.length > 2 ? process.argv.slice(2) : alle) {
      const nummer = /^\d+$/.test(w) ? +w : (await S.js(`P.nummern('${w}')`))[7];
      const a = await S.js(`P.aufbau(${nummer}, 1180, 820, 400)`), e = await S.js('P.aussetzer(2)');
      const abstaende = [...new Set(e.wild.map(x => x[1]))].sort((x, y) => x - y);
      console.log(`${w} (${nummer}, ${a.teile} Teile, Rampen ${a.rampen}): wilde Rampenbilder ${e.wild.length}` + (e.wild.length ? ` in Abstand ${abstaende[0]} bis ${abstaende[abstaende.length - 1]}, Runde 1: ${e.wild.filter(x => x[0] < a.teile).length}` : '') +
        `; Blitzer ${e.blitz.length} ${JSON.stringify(e.blitz.slice(0, 12).map(b => [b[0] % a.teile, b[0] < a.teile ? 'R1' : 'R2', b[1], b[2]]))}`);
      if (e.wild.length) fehler++;
    }
    if (S.konsole.length) { fehler++; console.log(S.konsole.slice(0, 3).join('\n')); }
  } catch (e) { fehler++; console.log(e.stack); } finally { S.ende(); }
  console.log(fehler ? 'GESAMT: FEHLER' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
