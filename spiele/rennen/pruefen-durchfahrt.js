// Pruefwerkzeug (wird im Spiel NICHT geladen): Ist jede Strecke durchfahrbar?
// Ein Ausweich-Fahrer kennt alle Hindernisse, faehrt Vollgas (nur vor engen Kurven bremst er) und lenkt mit dem echten Lenktempo (mit Abzug fuer die
// Traegheit der Lenkung und mit der Schubkraft der Kurven). Er plant rueckwaerts vom Horizont, wo er sicher durchkommt.
// Auf keiner Strecke darf er einen harten Treffer (Fels, Baumstamm) haben. Fehlschlaege werden mit Nummer und Stelle gemeldet.
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-durchfahrt.js [Anzahl Nummern] [Niveau] [ohne]
//   "ohne" schaltet die Durchfahrtsregel beim Setzen der Hindernisse ab (Zustand vor der Aenderung, zum Vergleich).
// Geprueft werden die feste Sommerstrecke und die Nummern 1000, 1018, 1036 ... (verteilt ueber alle vierstelligen).
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, W = R.Werkzeug, Z = R.Zufallsstrecke, land = R.Landschaften[process.env.LANDSCHAFT || 'sommerwald'];
const anzahl = parseInt(process.argv[2] || '500', 10);
const niveau = process.argv[3] !== undefined ? parseFloat(process.argv[3]) : 10;     // 10 = die meisten Hindernisse

const FAHRER = {
  lenkAbzug: [0.4, 0.55, 0.7, 0.85],   // der Fahrer plant erst mit nur 40 Prozent des Lenktempos (er lenkt frueh, die Lenkung braucht einen Augenblick),
                                  // geht es so nicht, mit 55, 70, zuletzt mit 85 Prozent
  rand: 0.95,           // weiter als das nach aussen plant er nicht
  luft: 0.06,           // so viel Luft haelt er zu Hindernissen
  verstaerkung: 40,     // stufenlose Lenkung (wie beim Kippen): Abstand zum Ziel mal 40, hoechstens voll
  schmalste: 0.08,      // schmalere freie Streifen (fuer die Mitte des Autos) nutzt er nicht
  voraus: 6,            // er lenkt auf die Stelle zu, an der er in so vielen Teilstuecken (0,1 s) sein soll (gleicht das Nachhinken der Lenkung aus)
  kurveTempo: 0.7,      // in Kurven faehrt er hoechstens so schnell, dass die Fliehkraft ihn nicht an den Rand drueckt (0,7 = vorsichtig)
  horizont: 110,        // so viele Teilstuecke plant er voraus
  daempfung: 2,       // Bremse gegen Schwingen: seitliche Geschwindigkeit (je Sekunde) mal diesen Wert
  rutschNachwirkung: 3, // Treffer bis so viele Sekunden nach einem Rutschen auf einer Pfuetze gelten als Pfuetzenfolge (siehe unten)
  takt: 3               // plant alle 3 Bilder neu
};

function fahre(S, regeln, samen) {
  const N = S.teile.length, L = S.segLaenge;
  const r = R.Rennlauf.neu(S, regeln, samen), z = r.spieler;
  r.gegner = []; r.autos = [z];
  const e = { links: false, rechts: false, gas: true, bremse: false, lenkAnalog: 0 };
  // gesperrte Bereiche je Teilstueck (harte Hindernisse, die das Auto dort beruehren koennen: eines davor bis zwei dahinter (Trefferlaenge 1,3 Teilstuecke))
  // (Pfuetzen sind nicht hart, bringen das Auto aber ins Rutschen; der Fahrer umfaehrt sie, wenn es geht.)
  const gesperrt = [], mitPfuetze = [];
  for (let n = 0; n < N; n++) {
    const l = [], m = [];
    for (let k = -1; k <= 2; k++) for (const o of S.teile[(n + k + N) % N].hindernisse) {
      const b = [o.x - o.treffer - T.autoHalb - FAHRER.luft, o.x + o.treffer + T.autoHalb + FAHRER.luft];
      if (o.wirkung === 'hart') l.push(b);
      m.push(b);
    }
    gesperrt.push(l); mitPfuetze.push(m);
  }
  let pfuetzenMeiden = true;
  let dynAkt = null;       // Verkehrsautos, die der Fahrer voraussichtlich in Teilstueck k trifft (Begegnungsstelle bei gleichbleibendem Tempo)
  function frei(n, k) {      // erlaubte Bereiche (Mitte des Autos) im Teilstueck n
    let teile = [[-FAHRER.rand, FAHRER.rand]];
    const sperren = (pfuetzenMeiden ? mitPfuetze[n] : gesperrt[n]).concat(dynAkt && dynAkt[k] ? dynAkt[k] : []);
    for (const b of sperren) {
      const neu = [];
      for (const t of teile) {
        if (b[1] <= t[0] || b[0] >= t[1]) { neu.push(t); continue; }
        if (b[0] > t[0]) neu.push([t[0], b[0]]);
        if (b[1] < t[1]) neu.push([b[1], t[1]]);
      }
      teile = neu;
    }
    return teile.filter(t => t[1] - t[0] >= FAHRER.schmalste);   // ganz schmale Schlitze (z. B. am Strassenrand) nutzt er nicht
  }
  function verkehrSperren() {
    dynAkt = new Array(FAHRER.horizont + 2).fill(null);
    const plaene = r.strecke.verkehr || [], tmpS = {};
    for (let ci = 0; ci < (r.verkehr || []).length; ci++) {
      const c = r.verkehr[ci];
      if (!c.aktiv || c.deck < 1) continue;
      let d = c.weg - z.weg; d -= S.laenge * Math.round(d / S.laenge); d /= L;
      if (d < -2 || d > FAHRER.horizont) continue;
      const ratio = c.tempo / T.hoechstTempo;            // schlimmster Fall: der Fahrer faehrt gleich mit Hoechsttempo
      const km = d <= 0 ? 0 : d / (1 - ratio);            // Teilstuecke bis zur Begegnung (bei gleichem Tempo von uns)
      for (const xx of [0]) {
        // Wo ist das Auto, wenn wir es erreichen? Der Fahrer kennt den Blinker und den Wechsel und rechnet mit dem Ort zur Begegnung (nicht mit der Zielspur schon jetzt)
        let lo = Math.min(c.x, c.xZiel), hi = Math.max(c.x, c.xZiel);
        if (plaene[ci] && d > 0) {
          const pl = c.plan || plaene[ci], d0 = c.weg - pl.w0 - c.runde * S.laenge, te = km * L / T.hoechstTempo; lo = 9; hi = -9;
          for (let dt = -0.4; dt <= 0.401; dt += 0.2) { R.Verkehr.spurBei(pl, d0 + pl.v * Math.max(0, te + dt), tmpS); lo = Math.min(lo, tmpS.x); hi = Math.max(hi, tmpS.x); }
        }
        const b = [lo - c.treffer - R.Inhalte.AUTO_HALB - FAHRER.luft, hi + c.treffer + R.Inhalte.AUTO_HALB + FAHRER.luft];
        for (let k = Math.max(1, Math.floor(km) - 4); k <= Math.min(FAHRER.horizont, Math.ceil(km) + 4); k++) (dynAkt[k] = dynAkt[k] || []).push(b);
      }
    }
  }
  function plane(n0, x, nurHindernisse) {      // gibt die Zielstelle zurueck (oder null, wenn es keinen Weg gibt)
    if (nurHindernisse) dynAkt = null; else verkehrSperren();
    for (const meiden of [true, false]) {
      pfuetzenMeiden = meiden;
      for (const a of FAHRER.lenkAbzug) { const p = planeMit(n0, x, T.lenkTempo * a / 60); if (p !== null) return p; }
    }
    return null;
  }
  function verschmelze(neu) {
    neu.sort((p, q) => p[0] - q[0]);
    const m = [];
    for (const t of neu) { if (m.length && t[0] <= m[m.length - 1][1] + 1e-9) m[m.length - 1][1] = Math.max(m[m.length - 1][1], t[1]); else m.push(t.slice()); }
    return m;
  }
  function schneide(A, B) {
    const neu = [];
    for (const a of A) for (const b of B) { const von = Math.max(a[0], b[0]), bis = Math.min(a[1], b[1]); if (bis - von > 1e-6) neu.push([von, bis]); }
    return verschmelze(neu);
  }
  // Rueckwaerts: sicher[k] = Stellen im Teilstueck n0+k, von denen aus es bis zum Horizont ohne Treffer weitergeht.
  // Vorwaerts: erreichbar[k] = Stellen, die man von x aus erreichen kann. Dazwischen liegt der Korridor.
  function planeMit(n0, x, lenk) {
    const H = FAHRER.horizont, sicher = new Array(H + 2), drift = new Array(H + 2), freiL = new Array(H + 2);
    for (let k = 1; k <= H; k++) { const n = (n0 + k) % N; drift[k] = T.lenkTempo * Math.min(1, FAHRER.kurveTempo / (Math.abs(S.teile[n].kurve) * regeln.fliehkraft + 1e-9)) * S.teile[n].kurve * regeln.fliehkraft / 60; freiL[k] = frei(n, k); }   // Schub je Teilstueck, mit dem Tempo, das er dort faehrt
    sicher[H] = freiL[H];
    for (let k = H - 1; k >= 1; k--) {
      const weit = sicher[k + 1].map(q => [q[0] - lenk + drift[k], q[1] + lenk + drift[k]]);
      sicher[k] = schneide(freiL[k], verschmelze(weit));
      if (!sicher[k].length) return null;
    }
    // Weg von x aus: Schritt fuer Schritt zu dem Punkt im sicheren Streifen, der der Mitte des Streifens am naechsten liegt
    // und mit dem (kleinen) Lenktempo erreichbar ist. Da jeder Punkt aus "sicher" bis zum Horizont durchkommt, kann er nicht in eine Falle laufen.
    for (const nachsicht of [0, 0.05, 0.15]) {     // liegt das Auto schon knapp neben dem sicheren Streifen, sucht er etwas grosszuegiger
      let px = x, ok = true, kurz = null;
      for (let k = 1; k <= FAHRER.voraus && ok; k++) {
        const von = px - lenk - nachsicht * (k === 1 ? 1 : 0) - drift[k - 1 > 0 ? k - 1 : 1], bis = px + lenk + nachsicht * (k === 1 ? 1 : 0) - drift[k - 1 > 0 ? k - 1 : 1];
        let best = null, bd = 9;
        for (const t of sicher[k]) {
          const lo = Math.max(t[0], von), hi = Math.min(t[1], bis);
          if (hi - lo < 1e-9) continue;
          const mitte = (t[0] + t[1]) / 2, c = Math.max(lo, Math.min(hi, mitte));
          const dd = Math.abs(c - mitte) + 0.5 * Math.abs(c - px);
          if (dd < bd) { bd = dd; best = c; }
        }
        if (best === null) ok = false; else { px = best; if (kurz === null && dynAkt && dynAkt[k + 1]) kurz = px; }     // ein Verkehrsauto kommt gleich: der Fahrer lenkt auf den Wegpunkt davor (nicht quer durch die gesperrte Stelle)
      }
      if (ok) return px;
    }
    return null;
  }
  R.Rennlauf.starten(r);
  const fehler = [];
  const ring = [];
  let kein = false, letzterRutsch = -99, zaehler = 0, t = 0, ziel = 0, tot = 0, xAlt = z.x;
  while (r.phase !== 'ziel' && t < 400 && fehler.length === 0) {     // nach dem ersten harten Treffer ist die Strecke durchgefallen: Abbruch (sonst kann ein steckengebliebenes Auto minutenlang weiterrechnen)
    if (r.phase === 'rennen') {
      if (zaehler++ % FAHRER.takt === 0) {
        const n0 = Math.floor(W.schleife(S.ziellinie * L, z.weg, S.laenge) / L);
        let p = plane(n0, z.x);
        kein = p === null;
        if (p === null) p = plane(n0, z.x, true);      // kein Weg am Verkehr vorbei: er lenkt nach den Hindernissen allein und bremst hinter dem Auto
        if (p === null) { tot++; } else ziel = p;      // findet er keinen Weg, bleibt er beim letzten Plan
        // Vollgas; nur vor engen Kurven nimmt er wie ein guter Fahrer das Gas weg (sonst kaeme er ins Gras und wuerde langsam)
        const grenze = R.Gegner.kurvenTempo(r, z, 22, FAHRER.kurveTempo);
        e.gas = z.tempo < grenze; e.bremse = z.tempo > grenze + 600;
        // Kein Weg an einem Verkehrsauto vorbei: hinterherfahren (auf sein Tempo bremsen), bis die Luecke da ist
        if (kein && r.verkehr && r.verkehr.length) {
          let langsamstes = Infinity;
          for (const c of r.verkehr) { if (!c.aktiv) continue; let d = c.weg - z.weg; d -= S.laenge * Math.round(d / S.laenge); if (d > 0 && d < 40 * L && c.tempo < langsamstes) langsamstes = c.tempo; }
          if (langsamstes < Infinity) { e.gas = z.tempo < langsamstes * 0.95; e.bremse = z.tempo > langsamstes; }
        }
      }
      // Lenken in jedem Bild: Abstand zum Ziel, gebremst durch die seitliche Geschwindigkeit (sonst schwingt das Auto)
      e.lenkAnalog = W.begrenze((ziel - z.x) * FAHRER.verstaerkung - (z.x - xAlt) * 60 * FAHRER.daempfung, -1, 1);
      xAlt = z.x;
    } else { e.lenkAnalog = 0; xAlt = z.x; }
    if (z.rutschen > 0) letzterRutsch = t;      // war das Auto kurz vorher von einer Pfuetze ins Rutschen gekommen?
    R.Rennlauf.aktualisiere(r, e, 1 / 60); t += 1 / 60;
    for (let k = 0; k < r.ereignisse.length; k++) if (r.ereignisse[k] === 'hart') {
      const n0 = Math.floor(W.schleife(S.ziellinie * L, z.weg, S.laenge) / L);
      const runde = Math.floor(Math.max(0, z.weg) / S.laenge) + 1;
      const amVerkehr = (r.verkehr || []).some(c => { if (!c.aktiv) return false; let d = c.weg - z.weg; d -= S.laenge * Math.round(d / S.laenge); return Math.abs(d) < 2 * T.autoLaenge && Math.abs(c.x - z.x) < 0.5; });
      fehler.push({ amVerkehr, imRutschen: t - letzterRutsch < FAHRER.rutschNachwirkung, stelle: n0, runde, x: Math.round(z.x * 100) / 100, tempo: Math.round(z.tempo / T.hoechstTempo * 100) });
    }
    r.ereignisse.length = 0;
    if (process.env.SPUR) { ring.push(t.toFixed(2) + ' v' + Math.round(z.tempo / T.hoechstTempo * 100) + ' x' + z.x.toFixed(2) + ' ziel' + ziel.toFixed(2) + (kein ? ' KEIN' : '') + ' | ' + (r.verkehr || []).map(c => { if (!c.aktiv) return ""; let d = c.weg - z.weg; d -= S.laenge * Math.round(d / S.laenge); return Math.abs(d) < (process.env.WEIT ? 60000 : 4000) ? ('Auto d' + Math.round(d / L) + ' x' + c.x.toFixed(2) + '>' + c.xZiel.toFixed(2) + ' v' + Math.round(c.tempo / T.hoechstTempo * 100)) : ''; }).filter(Boolean).join('; ')); if (ring.length > 150) ring.shift(); if (fehler.length) { console.log(ring.filter((q, i) => i % 5 === 0).slice(-20).join('\n')); } }
  }
  return { fehler, tot, ok: !!r.ergebnis || fehler.length > 0, zeit: r.ergebnis ? r.ergebnis.zeit : null };
}

const regeln = R.Niveau.regeln(niveau);
const ohneRegel = process.argv[4] === 'ohne';      // zum Vergleich: ohne die Durchfahrtsregel (so war es vor der Aenderung)
if (ohneRegel) delete regeln.durchfahrt;
const liste = [{ name: 'feste Sommerstrecke', fuehrung: R.Daten.sommer }];
const START = parseInt(process.env.START || '0', 10);
for (let k = START; k < START + anzahl; k++) { const nr = 1000 + k * 18; liste.push({ name: 'Nummer ' + nr, fuehrung: Z.erzeuge(nr, land) }); }
let durchgefallen = 0, nichtImZiel = 0, rutschTreffer = 0;
const t0 = Date.now();
let nr_ = 0;
const ZEITLIMIT = parseFloat(process.env.ZEITLIMIT || '100') * 1000;      // Sekunden Gesamtzeit; danach Abbruch mit Meldung
for (const s of liste) {
  if (Date.now() - t0 > ZEITLIMIT) { console.log('ABBRUCH: Zeitlimit erreicht nach ' + nr_ + ' Strecken'); process.exit(2); }
  if (++nr_ % 25 === 0 || nr_ === 1) console.log('  ... Strecke ' + nr_ + ' von ' + liste.length + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  const d = R.Strecke.zusammen(s.fuehrung, land), S = R.Strecke.bauen(d, T);
  R.Inhalte.setzen(S, d, regeln);
  let x = fahre(S, regeln, 100);
  // Ein knapper Treffer kann am Pruef-Fahrer liegen (er lenkt auf die Stelle 6 Teilstuecke voraus und damit manchmal ein paar
  // Tausendstel zu frueh zurueck). Dann faehrt er die Strecke noch einmal mit mehr Abstand zu Hindernissen; kommt er durch,
  // ist die Strecke befahrbar, und es wird nur gemeldet.
  if (x.fehler.length && !x.fehler[0].imRutschen) {
    const luft = FAHRER.luft;
    FAHRER.luft = luft + 0.03;
    const y = fahre(S, regeln, 100);
    FAHRER.luft = luft;
    if (y.ok && !y.fehler.length) { console.log('HINWEIS: ' + s.name + ': knapper Treffer bei Teilstueck ' + x.fehler[0].stelle + ', mit etwas mehr Abstand ohne Treffer'); x = y; }
  }
  if (!x.ok) { nichtImZiel++; console.log('FEHLER: ' + s.name + ': nicht im Ziel'); }
  if (x.fehler.length && x.fehler[0].imRutschen) {
    // Pfuetzen sind nicht hart und duerfen den Weg nicht sperren. Rutscht das Auto aber auf eine Pfuetze, kann es kurz darauf ein Hindernis treffen;
    // das ist kein Fehler der Hindernisse, wird aber einzeln gemeldet.
    rutschTreffer++;
    console.log('HINWEIS: ' + s.name + ': harter Treffer kurz nach dem Rutschen auf einer Pfuetze, Teilstueck ' + x.fehler[0].stelle + ' (Runde ' + x.fehler[0].runde + ', Lenkstellung x=' + x.fehler[0].x + ')');
  } else if (x.fehler.length) {
    durchgefallen++;
    if (durchgefallen <= 30) console.log('FEHLER: ' + s.name + ': ' + x.fehler.length + ' harte Treffer' + (x.fehler[0].amVerkehr ? ' (am Verkehrsauto)' : ' (an Hindernis)') + ', zuerst bei Teilstueck ' + x.fehler[0].stelle + (x.tot ? ' (kein Weg geplant in ' + x.tot + ' Entscheidungen)' : '') + ' (Runde ' + x.fehler[0].runde + ', Lenkstellung x=' + x.fehler[0].x + ', Tempo ' + x.fehler[0].tempo + ' %)');
  }
}
console.log(liste.length + ' Strecken geprueft (Niveau ' + niveau + ', ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s): ' + durchgefallen + ' mit hartem Treffer (dazu ' + rutschTreffer + ' Treffer kurz nach dem Rutschen auf einer Pfuetze), ' + nichtImZiel + ' nicht im Ziel');
console.log('GESAMT: ' + (durchgefallen === 0 && nichtImZiel === 0 ? 'OK' : 'FEHLER (' + durchgefallen + ' von ' + liste.length + ' durchgefallen)'));
process.exit(durchgefallen === 0 && nichtImZiel === 0 ? 0 : 1);
