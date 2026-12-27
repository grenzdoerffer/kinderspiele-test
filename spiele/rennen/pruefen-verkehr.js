// Pruefwerkzeug (wird im Spiel NICHT geladen): Stimmt der Verkehr (langsamere Autos in Fahrtrichtung)?
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-verkehr.js [Anzahl Strecken, Standard 300]
// Geprueft je Strecke: gleiche Nummer = gleicher Verkehr, Erzeugung unter 50 ms, Anzahl Autos, Tempo 45 bis 65 Prozent, Blinker mindestens 1,5 s
// vor jedem Wechsel (auch im Verlauf von spurBei), Wechsel nur auf erlaubten Stellen (nicht in oder kurz vor engen Kurven, nicht auf Kuppen ohne Sicht),
// Spurwechsel langsam (mindestens 2 s), Spuren sind Spuren, und: auf dem ganzen Weg des Autos
// beruehrt es nie die Trefferflaeche eines harten Hindernisses (Fels, Stamm, Eisblock), auch nicht in der Zielspur eines Wechsels.
// Ausserdem je Landschaft (20 Strecken): Ein Verkehrsauto ist nie neben der Fahrbahn (Mitte des Autos, Anteil muss 0 % sein), geprueft
// ueber eine volle Runde Weg und im Ablauf mit einem gedachten Fahrer; je Landschaft mindestens ein Spurwechsel je Runde im Mittel.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, Z = R.Zufallsstrecke, WL = R.LandschaftWahl, Vk = R.Verkehr;
const anzahl = parseInt(process.argv[2] || '300', 10);
const regeln = R.Niveau.regeln(8.3), V = regeln.verkehr;
let fehler = 0; const meld = {};
function fail(t) { fehler++; if (!meld[t]) { meld[t] = 0; console.log('FEHLER: ' + t); } meld[t]++; }

// Eigenes Zeitlimit (von aussen laesst sich das Skript unter Windows nicht sicher abbrechen) und alle 10 s ein Zaehler
const START = Date.now(), LIMIT = 90000; let gemeldetUm = START;
function zaehle(wo) {
  const jetzt = Date.now();
  if (jetzt - START > LIMIT) { console.log('ABBRUCH: Zeitlimit 90 s erreicht bei ' + wo + '. Kleinere Anzahl Strecken waehlen.'); process.exit(2); }
  if (jetzt - gemeldetUm >= 10000) { gemeldetUm = jetzt; console.log('  ... ' + wo + ' (' + Math.round((jetzt - START) / 1000) + ' s)'); }
}

function bau(nr) {
  const l = WL.fuer(nr), d = R.Strecke.zusammen(Z.erzeuge(nr, l, R.Daten.sommer), l), S = R.Strecke.bauen(d, T);
  const t0 = process.hrtime.bigint(); R.Inhalte.setzen(S, d, regeln); return { S, ms: Number(process.hrtime.bigint() - t0) / 1e6, land: l.name };
}
const anzAutos = [], zeiten = [], proLand = {}, wechselZahl = [], wege = []; let mitWechsel = 0, ohneWechsel = 0, blinkerProben = 0;
const tmp = {};
for (let k = 0; k < anzahl; k++) {
  zaehle('Strecke ' + (k + 1) + ' von ' + anzahl);
  const nr = 1000 + k * 29, a = bau(nr), b = bau(nr), S = a.S, N = S.teile.length, L = S.segLaenge, laenge = S.laenge;
  zeiten.push(a.ms); anzAutos.push(S.verkehr.length); proLand[a.land] = (proLand[a.land] || 0) + S.verkehr.length;
  if (JSON.stringify(S.verkehr) !== JSON.stringify(b.S.verkehr)) fail('gleiche Nummer ergibt anderen Verkehr');
  if (S.verkehr.length < 1) fail('Strecke ohne Verkehr, Nummer ' + nr);
  S.verkehr.forEach(c => {
    const anteil = c.v / T.hoechstTempo;
    if (anteil < V.tempo[0] - 1e-9 || anteil > V.tempo[1] + 1e-9) fail('Tempo ausserhalb 45 bis 65 Prozent');
    if (c.wechsel0 > V.wechselMax) fail('mehr Ausweichwechsel als erlaubt');
    wechselZahl.push(c.wechsel0); wege.push(c.leben / L);
    if (c.wechsel0 > 0) mitWechsel++; else ohneWechsel++;
    if (c.leben / L < V.minLeben) fail('freier Weg kuerzer als minLeben');
    c.wechsel.forEach((w, i) => {
      if (c.blinkerWeg / c.v < 1.5 - 1e-9) fail('Blinker kuerzer als 1,5 s');
      if ((w.bis - w.von) / c.v < 2 - 1e-9) fail('Spurwechsel schneller als 2 s');
      Vk.spurBei(c, w.von - c.blinkerWeg - 50, tmp); if (i === 0 && tmp.blinker !== 0) fail('Blinker zu frueh an');
      Vk.spurBei(c, w.von - c.blinkerWeg + 50, tmp); if (tmp.blinker === 0) fail('Blinker nicht an, obwohl Wechsel naht');
      Vk.spurBei(c, (w.von + w.bis) / 2, tmp); if (tmp.blinker === 0) fail('Blinker waehrend des Wechsels aus');
      blinkerProben++;
      // Blinkerbeginn bis kurz nach dem Ende nur auf erlaubten Stellen
      for (let d = w.von - c.blinkerWeg - L; d <= w.bis + 4 * L; d += L) {
        const seg = (((c.e + Math.floor(d / L + 1e-6)) % N) + N) % N;
        if (!S.erlaubt[seg]) { fail('Spurwechsel in oder kurz vor enger Kurve / auf Kuppe'); if (process.env.DETAIL) console.log('  Nummer ' + nr + ' Auto ' + c.id + ' Segment ' + seg + ' e ' + c.e + ' von ' + (w.von / L).toFixed(1) + ' bis ' + (w.bis / L).toFixed(1) + ' d ' + (d / L).toFixed(1)); break; }
      }
      if ((Vk.SPUREN.indexOf(w.x0) < 0 || Vk.SPUREN.indexOf(w.x1) < 0 || Math.abs(w.x1 - w.x0) > 0.7)) fail('Wechsel nicht in die Nachbarspur');
    });
    // Nie die Trefferflaeche eines harten Hindernisses beruehren: ganzer Weg in Schritten von 20 Einheiten
    for (let d = 0; d <= c.leben + c.v * Vk.AUSBLEND; d += 20) {
      Vk.spurBei(c, d, tmp);
      const zWelt = ((((S.ziellinie * L + c.w0 + d) % laenge) + laenge) % laenge), s = Math.floor(zWelt / L);
      for (let q = -2; q <= 3; q++) {
        const teil = S.teile[((s + q) % N + N) % N];
        for (const o of teil.hindernisse) {
          if (o.wirkung !== 'hart') continue;
          let dz = o.z - zWelt; if (dz > laenge / 2) dz -= laenge; else if (dz < -laenge / 2) dz += laenge;
          if (Math.abs(dz) < T.autoLaenge && Math.abs(o.x - tmp.x) < o.treffer + T.autoHalb) { fail('Verkehrsauto beruehrt ein hartes Hindernis (Nummer ' + nr + ')'); d = 1e18; q = 9; break; }
        }
        if (d > 1e17) break;
      }
    }
  });
}
zeiten.sort((x, y) => x - y);
const mittel = anzAutos.reduce((x, y) => x + y, 0) / anzAutos.length, mw = wechselZahl.reduce((x, y) => x + y, 0) / wechselZahl.length;
// Je Landschaft: nie neben der Fahrbahn (halbe Fahrbahnbreite = 1)
const jeL = 20;
Object.keys(R.Landschaften).forEach((key, li, alle) => {
  const l = R.Landschaften[key];
  if (l.eng) return;      // Bergpass: noch kein Verkehr (geprueft in pruefen-bergpass.js)
  let autos = 0, aussen = 0, wechsel = 0, ohne = 0, blinkGesehen = 0;
  for (let k = 0; k < jeL; k++) {
    zaehle(l.name + ', Strecke ' + (k + 1) + ' von ' + jeL);
    const nr = 1000 + k * 29, d = R.Strecke.zusammen(Z.erzeuge(nr, l, R.Daten.sommer), l), S = R.Strecke.bauen(d, T);
    R.Inhalte.setzen(S, d, regeln);
    let w = 0;
    for (const c of S.verkehr) {
      autos++; w += c.wechsel.length;
      for (let weg = 0; weg <= S.laenge; weg += 100) { Vk.spurBei(c, weg, tmp); if (Math.abs(tmp.x) >= 1 || Math.abs(tmp.xZiel) >= 1) { aussen++; break; } }
    }
    wechsel += w; if (!w) ohne++;
    // Ablauf wie im Rennen (eine Runde), mit einem gedachten Fahrer, der gemaechlich faehrt (60 Prozent)
    const r = { strecke: S, regeln: regeln, spieler: { weg: 0 }, verkehr: Vk.neu(S) }, vp = T.hoechstTempo * 0.6;
    let blink = false;
    for (let t = 0; t * vp < S.laenge; t += 0.1) {
      zaehle(l.name + ', Ablauf Strecke ' + (k + 1) + ' von ' + jeL);
      r.spieler.weg = vp * t; Vk.setze(r, t);
      for (const z of r.verkehr) {
        if (!z.aktiv) continue;
        if (Math.abs(z.x) >= 1) fail('Verkehrsauto neben der Fahrbahn im Ablauf, ' + l.name + ', Nummer ' + nr);
        const vorn = (z.weg - r.spieler.weg) / S.segLaenge;
        if (z.blinker && z.deck === 1 && vorn > 0 && vorn < 100) blink = true;
        // Auch die im Rennen geaenderten Plaene beruehren nie ein hartes Hindernis
        if (z.deck === 1) {
          const Ls = S.segLaenge, zw = (((S.ziellinie * Ls + z.weg) % S.laenge) + S.laenge) % S.laenge, sg = Math.floor(zw / Ls), M = S.teile.length;
          for (let q = -2; q <= 3; q++) for (const o of S.teile[((sg + q) % M + M) % M].hindernisse) {
            let dz = o.z - zw; if (dz > S.laenge / 2) dz -= S.laenge; else if (dz < -S.laenge / 2) dz += S.laenge;
            if (o.wirkung === 'hart' && Math.abs(dz) < T.autoLaenge && Math.abs(o.x - z.x) < z.treffer + T.autoHalb) fail('Verkehrsauto beruehrt im Ablauf ein hartes Hindernis, ' + l.name + ', Nummer ' + nr);
          }
        }
      }
    }
    if (blink) blinkGesehen++;
  }
  console.log('[' + (li + 1) + '/' + alle.length + '] ' + l.name + ': neben der Fahrbahn ' + (100 * aussen / autos).toFixed(0) + ' % von ' + autos + ' Autos; Spurwechsel je Runde ' + (wechsel / jeL).toFixed(1) + ' (Runden ohne: ' + ohne + '); Runden mit nah sichtbarem Blinker: ' + blinkGesehen + '/' + jeL);
  if (aussen) fail('Verkehrsauto neben der Fahrbahn, ' + l.name);
  if (wechsel / jeL < 2) fail('weniger als 2 Spurwechsel je Runde, ' + l.name);
});
console.log('Strecken: ' + anzahl + ', Autos je Strecke im Mittel ' + mittel.toFixed(2) + ' (kleinstes ' + Math.min(...anzAutos) + ', groesstes ' + Math.max(...anzAutos) + ')');
console.log('Erzeugung (Hindernisse + Verkehr) je Strecke: Mittel ' + (zeiten.reduce((x, y) => x + y, 0) / zeiten.length).toFixed(1) + ' ms, 99 % unter ' + zeiten[Math.floor(zeiten.length * 0.99)].toFixed(1) + ' ms, laengste ' + zeiten[zeiten.length - 1].toFixed(1) + ' ms');
console.log('Freier Weg je Auto: Mittel ' + Math.round(wege.reduce((x, y) => x + y, 0) / wege.length) + ' Teilstuecke (kleinster ' + Math.round(Math.min(...wege)) + '); Ausweichwechsel je Auto: Mittel ' + mw.toFixed(1) + ' (groesster ' + Math.max(...wechselZahl) + ')');
console.log('Autos mit Spurwechsel: ' + mitWechsel + ', ohne: ' + ohneWechsel + ' (Blinker geprueft: ' + blinkerProben + ')');
console.log('Autos je Landschaft: ' + JSON.stringify(proLand));
if (zeiten[zeiten.length - 1] >= 50) fail('Erzeugung dauert 50 ms oder mehr');
if (mittel < 4) fail('im Mittel weniger als 4 Autos je Strecke');
console.log(fehler === 0 ? 'GESAMT: OK' : 'GESAMT: FEHLER (' + fehler + ')');
process.exit(fehler === 0 ? 0 : 1);
