// Prüft die Regeln von "Seifenblasen" und lässt einen Test-Automaten jede Stufe oft spielen.
// Aufruf:  python werkzeuge/seifenblasen-pruefen.py [Spiele je Stufe]   (läuft in Edge ohne Fenster)
const B = window.Blasen;
const console = { log: function (t) { document.getElementById('aus').textContent += t + '\n'; } };

let fehler = 0;
function pruefe(ok, text) { if (!ok) { fehler++; console.log('FEHLER: ' + text); } }

function zufallAus(saat) {                     // wiederholbarer Zufall
  return function () {
    saat = (saat + 0x6D2B79F5) | 0;
    let t = Math.imul(saat ^ (saat >>> 15), 1 | saat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Feld aus Text: eine Zeichenkette je Reihe, Ziffer = Farbe, Punkt = leer.
function feld(reihen, aktuell) {
  const st = B.neu('mittel', zufallAus(1));
  st.versatz = 0;
  st.zeilen = reihen.map(function (r, z) {
    const zeile = new Array(B.laenge(st, z)).fill(null);
    r.split('').forEach(function (c, s) { if (c !== '.') zeile[s] = +c; });
    return zeile;
  });
  st.aktuell = aktuell; st.naechste = aktuell;
  return st;
}

function lage(st) {
  const orte = B.blasen(st).map(function (b) { return B.mitte(st, b.z, b.s); });
  for (let i = 0; i < orte.length; i++) {
    pruefe(orte[i].x >= 1 - 1e-9 && orte[i].x <= B.BREITE - 1 + 1e-9 && orte[i].y >= 1 && orte[i].y <= B.HOEHE - 1, 'Blase außerhalb des Feldes');
    for (let k = i + 1; k < orte.length; k++) {
      const a = Math.hypot(orte[i].x - orte[k].x, orte[i].y - orte[k].y);
      pruefe(a >= 2 - 1e-9, 'Blasen überlappen (' + a + ')');
    }
  }
}

// ---------- Einzelne Regeln ----------
let st = feld(['00........', ], 0);
let erg = B.setzen(st, { z: 0, s: 2 });
pruefe(erg.geplatzt.length === 3 && st.ende === 'gewonnen', 'drei gleiche platzen, leeres Feld = gewonnen');

st = feld(['0.1.......'], 0);
erg = B.setzen(st, { z: 0, s: 1 });
pruefe(erg.geplatzt.length === 0 && B.blasen(st).length === 3 && st.fehl === 1, 'zwei gleiche bleiben');

st = feld(['00...3....', '.1.......', '.2........'], 0);   // 1 und 2 hängen nur an den Nullen
erg = B.setzen(st, { z: 0, s: 2 });
pruefe(erg.geplatzt.length === 3 && erg.gefallen.length === 2 && B.blasen(st).length === 1, 'lose Blasen fallen');
pruefe(st.punkte === 3 * 10 + 2 * 20, 'gefallene Blasen zählen');
pruefe(st.aktuell === 3 && st.naechste === 3, 'nur Farben, die noch im Feld sind');

st = B.neu('schwer', zufallAus(5));
const reihen = st.zeilen.length;
st.fehl = st.stufe.fehler - 1;
st.aktuell = 9;                                             // passt nirgends
erg = B.setzen(st, B.flug(st, Math.PI / 2).zelle);
pruefe(erg.neueReihe && st.zeilen.length >= reihen + 1, 'nach Fehlschüssen kommt eine neue Reihe');
lage(st);
pruefe(B.lose(st).length === 0, 'nach neuer Reihe hängt alles fest');

st = feld(['0101010101', '232323232', '0101010101', '232323232', '0101010101', '232323232', '0101010101', '232323232', '0101010101', '232323232', '0101010101'], 9);
erg = B.setzen(st, B.flug(st, Math.PI / 2).zelle);
pruefe(st.ende === 'verloren', 'Blase unter der Linie = verloren');

// ---------- Viele Schüsse, auch ganz flach ----------
const flach = [0, 0.001, B.MINWINKEL, Math.PI - B.MINWINKEL, Math.PI, -1, 4];
let schuesse = 0;
for (let lauf = 0; lauf < 600; lauf++) {
  const z = zufallAus(1000 + lauf);
  st = B.neu(['mittel', 'schwer', 'meister'][lauf % 3], z);
  for (let i = 0; i < 300 && !st.ende; i++) {
    const w = i % 2 ? flach[(lauf + i) % flach.length] : z() * Math.PI;
    const f = B.flug(st, w);
    pruefe(f.zelle !== null, 'keine Zelle gefunden');
    pruefe(f.pfad.every(function (p) { return p.x >= 1 - 1e-9 && p.x <= B.BREITE - 1 + 1e-9 && p.y >= 1 - 1e-9 && p.y <= B.HOEHE; }), 'Flugbahn verlässt das Feld');
    pruefe(f.zelle.s >= 0 && f.zelle.s < B.laenge(st, f.zelle.z), 'Zelle außerhalb');
    B.setzen(st, f.zelle);
    schuesse++;
    lage(st);
    pruefe(B.lose(st).length === 0, 'lose Blase bleibt hängen');
    if (!st.ende) {
      const da = B.farbenImFeld(st);
      pruefe(da.indexOf(st.aktuell) >= 0 && da.indexOf(st.naechste) >= 0, 'Farbe nicht mehr im Feld');
    }
    if (fehler > 20) throw new Error('zu viele Fehler');
  }
  pruefe(!!st.ende, 'Spiel endet nicht (Hänger)');
}
console.log('Zufallsschüsse geprüft: ' + schuesse);

// ---------- Test-Automat: spielt wie ein Kind ----------
// Er sucht den besten Schuss, zielt aber um einige Grad ungenau und schießt manchmal einfach drauflos.
function automat(st, z) {
  if (z() < 0.2) return { w: B.MINWINKEL + z() * (Math.PI - 2 * B.MINWINKEL), tausch: false };
  let bester = null;
  [false, true].forEach(function (tausch) {
    for (let grad = 10; grad <= 170; grad += 4) {
      const w = grad * Math.PI / 180;
      const probe = B.kopie(st);
      probe.zufall = function () { return 0.5; };
      if (tausch) B.tauschen(probe);
      const zelle = B.flug(probe, w).zelle;
      const farbe = probe.aktuell;
      const gleiche = B.nachbarn(probe, zelle.z, zelle.s).filter(function (n) { return probe.zeilen[n[0]] && probe.zeilen[n[0]][n[1]] === farbe; }).length;
      const e = B.setzen(probe, zelle);
      const wert = 10 * e.geplatzt.length + 15 * e.gefallen.length + 4 * gleiche - zelle.z;
      if (!bester || wert > bester.wert) bester = { wert: wert, w: w, tausch: tausch };
    }
  });
  bester.w += (z() + z() - 1) * 5 * Math.PI / 180;
  return bester;
}

const anzahl = window.ANZAHL;
const quote = {};
Object.keys(B.STUFEN).forEach(function (id) {
  let gewonnen = 0, summe = 0, meiste = 0;
  for (let n = 0; n < anzahl; n++) {
    const z = zufallAus(77000 + n);
    const s = B.neu(id, z);
    let i = 0;
    while (!s.ende && i < 1000) {
      const a = automat(s, z);
      if (a.tausch) B.tauschen(s);
      B.setzen(s, B.flug(s, a.w).zelle);
      i++;
    }
    pruefe(!!s.ende, id + ': Hänger in Spiel ' + n);
    if (s.ende === 'gewonnen') gewonnen++;
    summe += i; meiste = Math.max(meiste, i);
  }
  quote[id] = gewonnen / anzahl;
  console.log(id + ': ' + gewonnen + ' von ' + anzahl + ' gewonnen (' + Math.round(100 * quote[id]) + ' %), im Schnitt ' +
    Math.round(summe / anzahl) + ' Schüsse, längstes Spiel ' + meiste);
});
pruefe(quote.mittel - quote.meister >= 0.25, 'Leicht (mittel) wird nicht deutlich öfter gewonnen als Schwer (meister)');
pruefe(quote.schwer > quote.meister && quote.meister > 0, 'Schwer (meister) soll schwerer als Mittel (schwer) und trotzdem zu schaffen sein');

console.log(fehler ? 'GESAMT: ' + fehler + ' FEHLER' : 'GESAMT: OK');
