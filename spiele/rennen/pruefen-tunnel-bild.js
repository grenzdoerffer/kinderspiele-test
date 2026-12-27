// Pruefwerkzeug (wird im Spiel NICHT geladen): Tunnel im echten Zeichner (Edge ohne Fenster), ohne Angabe der
// Eistunnel der Winterberge. Andere Welt: WELT=sommerwald node ... (fuer spalt auch WELT=alle; der Bergpass zeichnet anders und ist nicht dabei).
// Aufruf (im Projektordner):
//   node spiele/rennen/pruefen-tunnel-bild.js spalt            Himmel und Landschaft in Signalfarbe: innen darf davon
//                                                              ausser durch die Ausfahrt nichts zu sehen sein
//   node spiele/rennen/pruefen-tunnel-bild.js wechsel [Ordner] alle Welten nacheinander im selben Zeichner (wie beim Spielen):
//                                                              jede muss ihre eigenen Tunnelbilder zeigen, auch nach dem Wechsel
//   node spiele/rennen/pruefen-tunnel-bild.js zeit             Zeichenzeit je Bild im Tunnel und im Freien
//   node spiele/rennen/pruefen-tunnel-bild.js runde <Ordner> [Nummer] [Beginn] [Schritt]   30 Fotos rund um den ersten Tunnel: Anfahrt, innen, von aussen
//   node spiele/rennen/pruefen-tunnel-bild.js fotos <Ordner> [Nummer]   Bildschirmfotos (iPad quer, Handy quer)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..', '..');
const art = process.argv[2] || 'spalt';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const server = http.createServer((q, a) => {
  let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
  if (p === '' || p.endsWith('/')) p += ['index', 'html'].join('.');
  let daten;
  try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
  a.end(daten);
});
let ws, nr = 0;
const offen = new Map(), konsole = [];
const warte = ms => new Promise(r => setTimeout(r, ms));
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description + ' in ' + ausdruck.slice(0, 80));
  return r.result.value;
}

// ---- laeuft in der Seite ----
function seite() {
  var R = Rennen, T = R.Technik;
  var P = window.P = {};
  P.nummern = function (welt) { var l = []; for (var n = 1000; n <= 14499; n++) if (R.LandschaftWahl.schluessel(n) === welt) l.push(n); return l; };
  P.aufbau = async function (nummer, bw, bh) {
    var land = R.LandschaftWahl.fuer(nummer);
    var daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nummer, land, R.Daten.sommer), land);
    var s = R.Strecke.bauen(daten, T), regeln = R.Niveau.regeln(10);
    R.Inhalte.setzen(s, daten, regeln);
    await new Promise(function (ok) { R.Bilder.laden(R.Bilder.pfade(land), null, ok); });
    var c = document.getElementById('pruefbild');
    if (!c) { c = document.createElement('canvas'); c.id = 'pruefbild'; c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999'; document.body.appendChild(c); c.getContext('2d', { willReadFrequently: art === 'spalt' }); }
    var z = new R.Zeichner(c, s);
    z.groesse(1024, Math.max(420, Math.min(820, Math.round(1024 * bh / bw))));
    z.flach = bh < 500;
    P.z = z; P.s = s; P.lauf = R.Rennlauf.neu(s, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 });
    return s.tunnel.map(function (t) { return { von: t.von, laenge: t.laenge }; });
  };
  P.bild = function (seg, x) {
    var sp = P.lauf.spieler, N = P.s.teile.length;
    sp.position = ((seg + N) % N) * T.segmentLaenge + 7; sp.x = x || 0;
    P.lauf.zeit = 3;
    P.z.zeichne(sp, P.lauf);
  };
  // Spalt-Test: Himmel, Boden, Dunst und Randobjekte in Magenta
  P.signal = function () {
    var z = P.z, d = Object.assign({}, z.daten);
    z.daten = d;
    P.farbe = function (f) { P.f = f; d.farben = Object.assign({}, d.farben, { gras: { hell: f, dunkel: f }, nebel: f }); };
    P.farbe('#ff00ff');
    z.zeichneHintergrund = function () { this.ctx.fillStyle = P.f; this.ctx.fillRect(0, 0, this.breite, this.hoehe); };
    // Randobjekte in Magenta; die Kurvenschilder (auch im Tunnel erlaubt) bleiben
    var echt = z.bildAn, rand = Object.keys(d.objekte).map(function (k) { return z.objekte[k].bild; });
    z.bildAn = function (b, sp, a, x, y, w, h) {
      if (rand.indexOf(b) < 0) return echt.apply(this, arguments);      // Hindernisse und Schilder sind im Tunnel erlaubt
      this.ctx.fillStyle = P.f; this.ctx.fillRect(x, y, w, h);
    };
  };
  P.spalt = function (seg, x) {
    function malen(f) {
      P.farbe(f); P.z.ctx.fillStyle = f; P.z.ctx.fillRect(0, 0, P.z.breite, P.z.hoehe);   // auch nichts Stehengebliebenes
      P.bild(seg, x);
    }
    malen('#ff00ff');
    var z = P.z, B = z.breite, H = z.hoehe, TU = R.Tunnel;
    var tiefe = T.kameraTiefe, basis = R.Strecke.finde(P.s, P.lauf.spieler.position);
    var v = TU.blick(z, basis, tiefe);
    if (!v || !v.innen) return { innen: false };
    var m = P.maske || (P.maske = document.createElement('canvas'));
    m.width = B; m.height = H;
    var mx = m.getContext('2d', { willReadFrequently: true });
    if (v.ausfahrt) {
      var k = v.teil(v.bis - 1).p2.kamera, E = TU.punkt(z, k, k, 0, tiefe);
      TU.umriss(mx, E, true, z.daten.tunnel); mx.closePath(); mx.fillStyle = '#000'; mx.fill();
      mx.lineWidth = 4; mx.stroke();
    }
    var bild = z.ctx.getImageData(0, 0, B, H).data, frei = mx.getImageData(0, 0, B, H).data, i, n = 0, wo = null;
    for (i = 0; i < bild.length; i += 4)
      if (bild[i] > 190 && bild[i + 2] > 190 && bild[i + 1] < 70 && frei[i + 3] < 20) { n++; if (!wo) wo = [(i / 4) % B, Math.floor(i / 4 / B)]; }
    if (n) {
      // Gegenprobe mit Gruen: lila Korallen und Pilze sehen aus wie Magenta, ein echter Spalt wechselt die Farbe mit
      malen('#00ff00');
      var gruen = z.ctx.getImageData(0, 0, B, H).data;
      n = 0; wo = null;
      for (i = 0; i < bild.length; i += 4)
        if (bild[i] > 190 && bild[i + 2] > 190 && bild[i + 1] < 70 && frei[i + 3] < 20 && gruen[i + 1] - bild[i + 1] > 60) { n++; if (!wo) wo = [(i / 4) % B, Math.floor(i / 4 / B)]; }
    }
    return { innen: true, pixel: n, wo: wo, ausfahrt: v.ausfahrt };
  };
  // Welt wechseln, ohne einen neuen Zeichner anzulegen; dann jede Szene mit der eines frischen Zeichners vergleichen
  P.wechsel = async function (nummer) {
    var alt = P.z, falsch = [], E = R.Eistunnel, i, t;
    await P.aufbau(nummer, 1180, 820);
    var neu = P.z, s = P.s, D = s.daten.tunnel;
    if (alt) { alt.streckeSetzen(s); P.z = alt; }
    for (i = 0; i < s.tunnel.length; i++) for (t = 10; t < s.tunnel[i].laenge; t += 15) P.bild(s.tunnel[i].von + t, 0);
    if (D.form !== 'bogen') return { szenen: 0, falsch: falsch };
    var alle = E.motive(D);
    for (i = 0; i < alle.length; i++) {
      var a = E.imEis(P.z, i), b = E.imEis(neu, i);
      if (!a || !b || a.toDataURL() !== b.toDataURL()) falsch.push(alle[i].bild);
    }
    if (E.schein(P.z).toDataURL() !== E.schein(neu).toDataURL()) falsch.push('Schein');
    var sz = E.szenenVon(s, s.tunnel[0])[0];
    P.bild(sz.seg - 14, 0);
    return { szenen: alle.length, falsch: falsch };
  };
  P.zeit = function (liste, runden) {
    var i, k, t0, summe = 0, n = 0;
    for (i = 0; i < liste.length; i++) P.bild(liste[i], 0);           // vorwaermen
    for (k = 0; k < runden; k++) for (i = 0; i < liste.length; i++) {
      t0 = performance.now();
      P.bild(liste[i], [-0.7, 0, 0.7][(i + k) % 3]);
      P.z.ctx.getImageData(0, 0, 1, 1);                              // erzwingt das Zeichnen
      summe += performance.now() - t0; n++;
    }
    return summe / n;
  };
}

async function main() {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'rt-profil-')), port = 9300 + Math.floor(Math.random() * 500);
  const argumente = ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + profil];
  if (process.env.OHNE_GPU) argumente.push('--disable-gpu');
  const edge = spawn(EDGE, argumente.concat('about:blank'), { stdio: 'ignore' });
  let fehler = 0;
  try {
    let ziel;
    for (let i = 0; i < 100 && !ziel; i++) { await warte(100); try { ziel = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* noch nicht da */ } }
    ws = new WebSocket(ziel.webSocketDebuggerUrl);
    await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && offen.has(d.id)) { const o = offen.get(d.id); offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); }
      else if (d.method === 'Runtime.exceptionThrown') konsole.push((d.params.exceptionDetails.exception || {}).description);
    };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    const groesse = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await groesse(1180, 820);
    await cdp('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/spiele/rennen/' });
    for (let i = 0; i < 100; i++) { await warte(100); if (await js('document.readyState === "complete" && !!(window.Rennen && Rennen.StreckeGebaut)')) break; }
    await js('window.art = ' + JSON.stringify(art) + '; (' + seite + ')()');
    const WELT = process.env.WELT || 'winterberge', welten = WELT === 'alle' ? ['winterberge', 'sommerwald', 'wueste', 'unterwasser', 'planet', 'versunkenestadt', 'korallenriff'] : [WELT];
    let winter = await js(`P.nummern('${welten[0]}')`);
    const GERAETE = [['ipad', 1180, 820], ['handy', 844, 390]];

    if (art === 'spalt') for (const welt of welten) {
      winter = await js(`P.nummern('${welt}')`);
      let bilder = 0, schlimm = 0, mitAusfahrt = 0;
      for (let i = 0; i < 24; i++) {
        const nummer = winter[i * 61 % winter.length], g = GERAETE[i % 2];
        await groesse(g[1], g[2]);
        const tunnel = await js(`P.aufbau(${nummer}, ${g[1]}, ${g[2]})`);
        await js('P.signal()');
        for (const t of tunnel) {
          const stellen = [];
          for (let s = t.von; s < t.von + t.laenge; s += 9) stellen.push(s);
          stellen.push(t.von + t.laenge - 2, t.von + t.laenge - 6);
          const erg = await js(`(${JSON.stringify(stellen)}).flatMap((s, i) => [-1.45, 0, 1.45].map(x => Object.assign({ s: s, x: x }, P.spalt(s, x))))`);
          for (const e of erg) {
            if (!e.innen) continue;
            bilder++; if (e.ausfahrt) mitAusfahrt++;
            if (e.pixel > 0) { schlimm++; if (schlimm <= 8) console.log('  FEHLER: Nr. ' + nummer + ' bei ' + e.s + ' x ' + e.x + ': ' + e.pixel + ' Signalpunkte, z. B. ' + e.wo); }
          }
        }
      }
      console.log('Spalt-Test ' + welt + ': ' + bilder + ' Bilder innen (davon ' + mitAusfahrt + ' mit sichtbarer Ausfahrt), 24 Strecken, iPad und Handy; mit Spalt: ' + schlimm);
      if (schlimm || !bilder) fehler++;
    }

    if (art === 'wechsel') {
      const folge = ['versunkenestadt', 'bergpass', 'sommerwald', 'winterberge', 'hochstadt', 'wueste', 'unterwasser', 'planet', 'korallenriff', 'bergpass', 'versunkenestadt'];
      const ordner = process.argv[3]; if (ordner) fs.mkdirSync(ordner, { recursive: true });
      for (let i = 0; i < folge.length; i++) {
        const nummern = await js(`P.nummern('${folge[i]}')`);
        const e = await js(`P.wechsel(${nummern[5]})`);
        console.log(folge[i] + ': ' + (e.falsch.length ? 'FEHLER, falsch: ' + e.falsch.join(', ') : 'OK, ' + e.szenen + ' eigene Bilder'));
        if (e.falsch.length) fehler++;
        if (ordner) { await warte(50); const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(ordner, String(i).padStart(2, '0') + '-' + folge[i] + '.jpg'), Buffer.from(r.data, 'base64')); }
      }
    }

    if (art === 'zeit') {
      for (const [name, w, h] of GERAETE) {
        await groesse(w, h);
        const innen = [], aussen = [];
        let summeI = 0, summeA = 0;
        for (let i = 0; i < 6; i++) {
          const tunnel = await js(`P.aufbau(${winter[i * 83 % winter.length]}, ${w}, ${h})`);
          const N = await js('P.s.teile.length');
          const a = [], b = [];
          for (const t of tunnel) for (let s = t.von; s < t.von + t.laenge - 20; s += 17) a.push(s);
          for (let s = 0; s < N; s += 61) if (tunnel.every(t => s < t.von - 230 || s > t.von + t.laenge + 10)) b.push(s);
          summeI += await js(`P.zeit(${JSON.stringify(a)}, 3)`);
          summeA += await js(`P.zeit(${JSON.stringify(b)}, 3)`);
        }
        console.log('Zeichenzeit ' + name + (process.env.OHNE_GPU ? ' (ohne Grafikkarte)' : '') + ': im Tunnel ' + (summeI / 6).toFixed(2) + ' ms, im Freien ' + (summeA / 6).toFixed(2) + ' ms');
        if (summeI > summeA) fehler++;
      }
    }

    if (art === 'fotos') {
      const ordner = process.argv[3]; fs.mkdirSync(ordner, { recursive: true });
      const nummer = parseInt(process.argv[4] || String(winter[5]), 10);
      for (const [name, w, h] of GERAETE) {
        await groesse(w, h);
        const tunnel = await js(`P.aufbau(${nummer}, ${w}, ${h})`), t = tunnel[0];
        const kurve = await js(`(()=>{let best=${t.von}+40,k=0;for(let s=${t.von}+20;s<${t.von + t.laenge}-80;s++){const c=Math.abs(P.s.teile[s+25].kurve);if(c>k){k=c;best=s;}}return best;})()`);
        const bilder = [['1-weit', t.von - 150, 0], ['2-davor', t.von - 35, 0], ['3-einfahrt', t.von - 7, 0], ['4-innen-gerade', t.von + 100, 0],
          ['5-innen-kurve', kurve, 0], ['6-vor-ausfahrt', t.von + t.laenge - 40, 0], ['7-nach-ausfahrt', t.von + t.laenge + 8, 0],
          ['8-links', t.von + 133, -1.45], ['9-rechts', t.von + 133, 1.45]];
        for (const [b, s, x] of bilder) {
          await js(`P.bild(${s}, ${x})`);
          await warte(50);
          const r = await cdp('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(ordner, name + '-' + b + '.png'), Buffer.from(r.data, 'base64'));
        }
        console.log(name + ': Nr. ' + nummer + ', Tunnel ' + JSON.stringify(t));
      }
    }
    if (art === 'runde') {
      const ordner = process.argv[3]; fs.mkdirSync(ordner, { recursive: true });
      const t = (await js(`P.aufbau(${parseInt(process.argv[4] || String(winter[5]), 10)}, 1180, 820)`))[0], N = await js('P.s.teile.length');
      for (let i = 0; i < 30; i++) {
        await js(`P.bild(${Math.round(t.von + parseInt(process.argv[5] || "-100", 10) + i * (parseInt(process.argv[6] || "0", 10) || N / 30))}, 0)`); await warte(40);
        const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
        fs.writeFileSync(path.join(ordner, String(i).padStart(2, '0') + '.jpg'), Buffer.from(r.data, 'base64'));
      }
    }
    if (konsole.length) { fehler++; console.log('Fehler in der Seite: ' + konsole.slice(0, 3).join('\n')); }
  } catch (e) {
    fehler++; console.log(e.stack);
  } finally {
    edge.kill(); server.close();
  }
  console.log(fehler ? 'GESAMT: FEHLER' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
}
main();
