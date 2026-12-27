// Prüft die Regeln vom Brückenlauf und spielt Partien Computer gegen Computer. Aufruf: node werkzeuge/brueckenlauf-pruefen.js
// Schneller: TEIL=1, TEIL=2 und TEIL=3 gleichzeitig starten (ohne TEIL läuft alles nacheinander).
'use strict';
require('../spiele/brueckenlauf/logik.js');
const L = BL.Logik;
let fehler = 0, saat = 12345;
const z = () => { saat = (Math.imul(saat, 1664525) + 1013904223) >>> 0; return (saat >>> 8) / 16777216; };
const ok = (b, t) => { console.log((b ? '  ok     ' : '  FEHLER ') + t); if (!b) fehler++; };

// Wege: jede Runde führt ins Ziel, die Brücke spart zwölf Felder, alle vier Wegweiser passen zum Brett
for (let i = 0; i < 4; i++) {
  const lauf = abk => { let p = L.LAGER, n = 0; const w = []; while (p !== L.ZIEL && n < 99) { p = L.weiter(i, p, abk); n++; w.push(L.feld(i, p)); } return { n, w }; };
  const a = lauf(false), b = lauf(true);
  const g = L.feld(i, L.GABEL[i]);
  ok(a.n === 55 && b.n === 43 && new Set(a.w).size === 55 && new Set(b.w).size === 43 && (g === 'r13' || g === 'r40'), 'Sitz ' + i + ': ' + a.n + ' Schritte außen, ' + b.n + ' über die Hängebrücke, Wegweiser ' + g);
  let gut = true; for (let p = 0; p < 54; p++) if (L.rest(i, p) !== 54 - p) gut = false;
  ok(gut && L.rest(i, 100) === 1 + L.rest(i, 101) && L.rest(i, 113) === 1 + L.rest(i, L.GABEL[i] + 27), 'Sitz ' + i + ': Restweg stimmt');
}
// Schlagen, Schutz, Wegweiser
{
  let s = L.neu(['m', '', 'm', ''], 3, 0); s.fig[0] = [0, -1, -1];
  const ziel = p => (p + 8 - 35 + 54) % 54;
  s.fig[2] = [ziel(3), ziel(5), ziel(5)]; L.wurf(s, 3, 5);
  let l = L.zuege(s).filter(x => x.f === 0);
  ok(l.length === 1 && l[0].w === 0 && l[0].schl && l[0].schl[0] === 2, 'eine fremde Figur wird geschlagen, zwei zusammen sind sicher');
  L.ziehe(s, l[0]); ok(s.fig[2][0] === L.LAGER, 'die geschlagene Figur steht wieder im Lager');
  s = L.neu(['m', '', 'm', ''], 3, 0); s.fig[0] = [5, 4, -1]; L.wurf(s, 2, 1);
  l = L.zuege(s);
  ok(l.filter(x => x.f === 0 && x.abk).length === 2 && !l.some(x => x.f === 1 && x.abk), 'nur wer auf dem Wegweiser steht, darf über die Hängebrücke');
  s.fig[0] = [53, 99, 99]; l = L.zuege(s); ok(l.every(x => x.nach === 99), 'ins Ziel geht es auch mit mehr Augen'); L.ziehe(s, l[0]); ok(s.phase === 'ende' && s.sieger === 0, 'wer alle Figuren im Ziel hat, gewinnt');
}
function partie(sitze, stufen, n, erster) {
  const s = L.neu(sitze, n, erster); let wuerfe = 0, ges = 0, wahl = 0, bruecke = 0, leer = 0;
  while (s.phase !== 'ende' && wuerfe < 5000) {
    wuerfe++; L.wurf(s, 1 + Math.floor(z() * 6), 1 + Math.floor(z() * 6));
    let zug, erste = true;
    while (s.phase === 'zug') {
      const l = L.zuege(s); if (!l.length) { if (erste) leer++; break; }
      if (erste && l.length > 1) wahl++; erste = false;
      zug = L.waehle(s, stufen[s.dran], z); if (zug.schl) ges++; if (zug.abk) bruecke++; L.ziehe(s, zug);
      for (const f of new Set(s.fig.flatMap((fs, i) => fs.map(p => L.feld(i, p))).filter(Boolean))) { const d = L.auf(s, f); if (d.length > 2 || (d.length === 2 && d[0][0] !== d[1][0])) throw new Error('Feld falsch besetzt'); }
    }
    if (s.phase !== 'ende') L.zugEnde(s);
  }
  return { s, wuerfe, ges, wahl, bruecke, leer };
}
function reihe(name, sitze, stufen, n, anz) {
  const siege = [0, 0, 0, 0]; let w = 0, g = 0, wa = 0, b = 0, le = 0, fertig = true;
  const da = [0, 1, 2, 3].filter(i => sitze[i]);
  for (let k = 0; k < anz; k++) { const r = partie(sitze, stufen, n, da[k % da.length]); if (r.s.sieger < 0) fertig = false; else siege[r.s.sieger]++; w += r.wuerfe; g += r.ges; wa += r.wahl; b += r.bruecke; le += r.leer; }
  console.log('  ' + name + ': Siege ' + siege.map(x => Math.round(x / anz * 100) + '%').join(' ') + ', Würfe ' + (w / anz).toFixed(0) + ', geschlagen ' + (g / anz).toFixed(1) + ', mit Auswahl ' + Math.round(wa / w * 100) + '%, Brücke ' + (b / anz).toFixed(1) + ', ohne Zug ' + Math.round(le / w * 100) + '%');
  ok(fertig, 'alle ' + anz + ' Partien gehen zu Ende');
  return siege.map(x => x / anz);
}
const S = 'schwer', M = 'mittel', T = 'leicht';
const teil = +process.env.TEIL || 0, an = n => !teil || teil === n;
let r;
if (an(1)) { r = reihe('zu zweit gleich stark', ['k', '', 'k', ''], [S, 0, S, 0], 3, 1500); ok(Math.abs(r[0] - 0.5) < 0.05, 'zu zweit ist es gerecht'); }
if (an(2)) { r = reihe('zu dritt', ['k', 'k', 'k', ''], [S, S, S, 0], 3, 900); ok(Math.min(r[0], r[1], r[2]) > 0.25, 'zu dritt ist es gerecht'); }
if (an(3)) { r = reihe('zu viert', ['k', 'k', 'k', 'k'], [S, S, S, S], 3, 900); ok(Math.min(...r) > 0.18, 'zu viert ist es gerecht'); }
if (an(1)) { r = reihe('schwer gegen mittel', ['k', '', 'k', ''], [S, 0, M, 0], 3, 1000); ok(r[0] > 0.53, 'schwer ist stärker als mittel'); }
if (an(1)) { r = reihe('mittel gegen leicht', ['k', '', 'k', ''], [M, 0, T, 0], 3, 1000); ok(r[0] > 0.6, 'mittel ist stärker als leicht'); }
if (an(2)) { reihe('2 Figuren', ['k', '', 'k', ''], [S, 0, S, 0], 2, 300); reihe('4 Figuren', ['k', '', 'k', ''], [S, 0, S, 0], 4, 300); }
console.log(fehler ? 'GESAMT: ' + fehler + ' FEHLER' : 'GESAMT: OK'); process.exit(fehler ? 1 : 0);
