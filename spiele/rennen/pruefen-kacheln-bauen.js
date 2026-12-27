// Baut die Vorschaubilder der Welten (bilder/<ordner>/kachel.webp) aus echten Spielbildern, ohne Fahrzeug (das kommt in der
// gewaehlten Farbe darueber, vorschau.js). Nach einer sichtbaren Aenderung einer Welt neu aufrufen:
//   node pruefen-kacheln-bauen.js [welt ...]      (braucht Python mit Pillow zum Verkleinern)
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const STELLEN = { sommerwald: [18045, 2700], winterberge: [3247, 2700], wueste: [3245, 1810], planet: [20000, 500], versunkenestadt: [8535, 150],
  korallenriff: [11261, 1123], hochstadt: [11501, 150], bergpass: [13001, 2700] };
(async () => {
  const S = await require('./pruefen-seite.js').start(), weg = fs.mkdtempSync(path.join(os.tmpdir(), 'kachel-'));
  try {
    await S.groesse(1180, 738);
    const wahl = process.argv.slice(2);
    for (const w of wahl.length ? wahl : Object.keys(STELLEN)) {
      const [nr, seg] = STELLEN[w], ziel = path.join(__dirname, await S.js(`Rennen.Landschaften['${w}'].kachelbild`));
      await S.js(`P.aufbau(${nr},1180,738)`);
      if (await S.js(`Rennen.LandschaftWahl.schluessel(${nr})`) !== w) throw new Error(w + ': Nummer passt nicht');
      await S.js(`Rennen.Zeichner.prototype.zeichneAuto=function(){};P.bild(${seg},0,1.3)`);
      const roh = path.join(weg, w + '.jpg');
      await S.foto(roh);
      execFileSync('python', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");i.resize((640,400),Image.LANCZOS).save(sys.argv[2],quality=82,method=6)', roh, ziel]);
      console.log(w, fs.statSync(ziel).size);
    }
  } finally { S.ende(); process.exit(); }
})();
