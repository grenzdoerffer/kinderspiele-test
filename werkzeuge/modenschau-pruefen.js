// Prüft den Rechenteil der Modenschau. Aufruf: node werkzeuge/modenschau-pruefen.js
const fs = require('fs'), path = require('path');
const ordner = path.join(__dirname, '..', 'spiele', 'modenschau');
const quelle = ['teile.js', 'farben.js', 'schminke.js', 'logik.js'].map(n => fs.readFileSync(path.join(ordner, n), 'utf8')).join('\n');
const { TEILE, FARBEN, SCHMINKE, MODE } = new Function(quelle + '\nreturn { TEILE, FARBEN, SCHMINKE, MODE };')();
const L = MODE(TEILE, FARBEN, SCHMINKE.ARTEN);
let fehler = 0;
const melde = t => { if (fehler++ < 20) console.log('FEHLER:', t); };
let saat = 1;
const zufall = () => (saat = (saat * 48271) % 2147483647) / 2147483647;
const wahl = l => l[Math.floor(zufall() * l.length)];

const ERLAUBT = 'elegant glitzernd rockig sommerlich winterlich maerchenhaft futuristisch western zirkus sportlich geheimnisvoll maritim abenteuerlich nostalgisch blumig'.split(' ');
TEILE.forEach(t => {
  const m = String((t[3] || {}).merkmale || '').split(' ').filter(Boolean);
  if (m.length < 1 || m.length > 4 || m.some(x => !ERLAUBT.includes(x))) melde('Merkmale bei ' + t[1]);
  if (!fs.existsSync(path.join(ordner, 'bilder', t[2]))) melde('Bild fehlt ' + t[2]);
});
L.MOTTOS.forEach(m => { if (!fs.existsSync(path.join(ordner, 'bilder', 'laufsteg', m.id + '.jpg'))) melde('Hintergrund fehlt ' + m.id); });

function gueltig(z) {
  return L.GRUPPEN.every(g => !z[g] || (L.teilVon[z[g]] && L.teilVon[z[g]].gruppe === g)) && !(z.kleid && (z.oberteil || z.unterteil)) &&
    L.ARTEN.every(a => !z[a].farbe || SCHMINKE.farbe(a, z[a].farbe));
}
// Perfekter Lauf: genau im Takt tippen, Halte-Posen bis zum Ende halten
function lauf(stufe, stimmung, versatz) {
  const plan = L.ablauf(stufe, stimmung, zufall), s = L.Laufsteg(plan, stufe);
  plan.posen.forEach(p => {
    s.ticken(p.zeit + versatz - 0.001);
    s.tippen(p.spur, p.zeit + versatz);
    if (p.halten) { s.ticken(p.zeit + p.halten); s.loslassen(p.spur, p.zeit + p.halten); }
  });
  s.ticken(plan.dauer);
  return { plan, stand: s.stand };
}

const texte = new Set();
for (const stufe of ['mittel', 'schwer', 'meister']) {
  const S = L.STUFEN[stufe], haeufig = {};
  for (let i = 0; i < 10000; i++) {
    const m = L.MOTTOS[i % L.MOTTOS.length], a = L.aufgabe(m.id, stufe, zufall);
    if (!a) { melde(stufe + ' ' + m.id + ': keine Aufgabe'); continue; }
    if (a.wuensche.length !== S.wuensche || new Set(a.wuensche).size !== S.wuensche) melde('Anzahl Wünsche ' + a.wuensche);
    if (!gueltig(a.muster)) melde('Muster-Look ungültig ' + m.id);
    a.wuensche.forEach(w => { texte.add(L.wunschText(w)); haeufig[L.wunschText(w)] = (haeufig[L.wunschText(w)] || 0) + 1;
      if (!L.erfuellt(w, a.muster)) melde('nicht erfüllbar: ' + w + ' ' + m.id); if (!L.wunschText(w) || /undefined/.test(L.wunschText(w))) melde('Text ' + w); });
    const summe = L.mottopunkte(a.muster, m.id, a.wuensche) + L.farbpunkte(a.muster) + L.laufpunkte(lauf(stufe, m.musik, (zufall() - 0.5) * 2 * S.perfekt * 0.99).stand);
    if (summe !== 30) melde(stufe + ' ' + m.id + ': perfekter Lauf nur ' + summe);
  }
  console.log(stufe + ': 10000 Aufgaben geprüft' + ', ' + Object.keys(haeufig).length + ' verschiedene Wünsche');
}
console.log('Wünsche:', [...texte].sort().join(' | '));

// Jedes Motto muss immer fünf Wünsche auf einmal hergeben (Stufe Schwer)
L.MOTTOS.forEach(m => {
  let fehlt = 0;
  for (let i = 0; i < 500; i++) { const a = L.aufgabe(m.id, 'meister', zufall); if (!a || !a.wuensche.every(w => L.erfuellt(w, a.muster)) || L.farbpunkte(a.muster) !== 10) fehlt++; }
  if (fehlt) melde(m.id + ': fünf Wünsche ' + fehlt + ' von 500 mal nicht möglich');
  const passend = g => TEILE.filter(t => t[0] === g && m.merkmale.some(x => t[3].merkmale.split(' ').includes(x))).length;
  console.log(m.name + ': passend ' + L.GRUPPEN.map(g => g + ' ' + passend(g)).join(', '));
});

// Takt: Abstände, Anzahl, Halte-Posen, Grenzen
for (const stufe of ['mittel', 'schwer', 'meister']) for (const st of Object.keys(L.BPM)) for (let i = 0; i < 1000; i++) {
  const S = L.STUFEN[stufe], p = L.ablauf(stufe, st, zufall);
  if (p.posen.length !== S.posen || p.posen.filter(x => x.halten).length !== S.halten) melde('Anzahl Posen ' + stufe);
  p.posen.forEach((x, j) => {
    const n = p.posen[j + 1];
    if (x.spur < 0 || x.spur >= S.knoepfe) melde('Spur');
    if (x.schlag < 12 || x.zeit + x.halten > p.zurueck) melde('Pose außerhalb ' + stufe + ' ' + x.schlag);
    if (n && n.zeit - (x.zeit + x.halten) < p.sek - 1e-9) melde('Posen zu dicht ' + stufe + ' ' + st);
  });
}
for (const stufe of ['mittel', 'schwer', 'meister']) {
  const S = L.STUFEN[stufe];
  const gut = L.laufpunkte(lauf(stufe, 'rockig', S.fenster * 0.95).stand), aus = L.laufpunkte(lauf(stufe, 'rockig', S.fenster + 0.05).stand);
  if (gut !== 9 || aus !== 1) melde(stufe + ': knapp getroffen ' + gut + ', daneben ' + aus);
  const p = L.ablauf(stufe, 'elegant', zufall), s = L.Laufsteg(p, stufe);
  for (let t = 0; t < p.dauer; t += 0.1) { for (let k = 0; k < S.knoepfe; k++) { s.tippen(k, t); s.loslassen(k, t); } s.ticken(t); }
  console.log(stufe + ': wildes Dauertippen gibt ' + L.laufpunkte(s.stand) + ' Laufsteg-Punkte');
  if (L.laufpunkte(s.stand) > 3) melde('Dauertippen lohnt sich');
}

// Zufälliger Look (jede Gruppe und jede Schminke beliebig oder leer) ohne einen Treffer
for (const stufe of ['mittel', 'schwer', 'meister']) {
  let summe = 0, ab15 = 0, max = 0;
  for (let i = 0; i < 10000; i++) {
    const a = L.aufgabe(L.MOTTOS[i % L.MOTTOS.length].id, stufe, zufall), z = L.leer();
    const kleid = zufall() < 0.3;
    L.GRUPPEN.forEach(g => {
      if (g === 'kleid' ? !kleid : (kleid && (g === 'oberteil' || g === 'unterteil'))) return;
      const t = wahl([null, ...TEILE.filter(t => t[0] === g)]);
      if (t) z[g] = wahl(FARBEN[t[2]] || [['', '', t[2]]])[2];
    });
    L.ARTEN.forEach(x => { const f = wahl([null, ...SCHMINKE.ARTEN[x].farben]); z[x] = { farbe: f && f[0], staerke: Math.floor(zufall() * 3) }; });
    const p = L.mottopunkte(z, a.motto, a.wuensche) + L.farbpunkte(z) + 1;
    summe += p; if (p >= 15) ab15++; max = Math.max(max, p);
  }
  console.log(stufe + ': Zufallslook ohne Treffer im Mittel ' + (summe / 10000).toFixed(1) + ' Punkte, ' + (ab15 / 100).toFixed(1) + ' % ab 15, höchstens ' + max);
  if (summe / 10000 > 12 || ab15 > 1500) melde('Zufall zu gut ' + stufe);
}
console.log(fehler ? 'GESAMT: ' + fehler + ' Fehler' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
