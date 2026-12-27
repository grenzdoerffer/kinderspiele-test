// Baut spiele/bilderraetsel/bilder.js aus werkzeuge/bilderraetsel-motive.js (Edge ohne Fenster, Node ab 22):
// Jedes Motiv wird schwarz-weiß gerastert, ein Feld gilt als gemalt, wenn genug davon bedeckt ist. Genommen wird die
// Schwelle nahe 50 %, bei der das Rätsel ohne Raten lösbar ist. Gibt es keine, wird das Motiv gemeldet und muss geändert werden.
// Aufruf:  node werkzeuge/bilderraetsel-bauen.js
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..');
const B = require('../spiele/bilderraetsel/logik.js').Bilderraetsel, motive = require('./bilderraetsel-motive.js');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const warte = ms => new Promise(r => setTimeout(r, ms));

const maske = s => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="480" height="480"><rect width="100" height="100" fill="#fff"/>' + s.join('').match(/<[^>]+>/g).filter(e => /data-m/.test(e)).map(e => {
  const f = /data-m="1"/.test(e) ? '#000' : '#fff';
  return e.replace(/(fill|stroke)="#[0-9a-f]+"/g, '$1="' + f + '"');
}).join('') + '</svg>';

(async () => {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'br-profil-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', 'about:blank']);
  let schlecht = 0;
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) { await warte(100); try { port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
    const ziele = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    const ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl), offen = {};
    let nr = 0;
    await new Promise(r => ws.onopen = r);
    ws.onmessage = m => { const d = JSON.parse(m.data); if (offen[d.id]) offen[d.id](d.result); };
    const js = x => new Promise(r => { offen[++nr] = r; ws.send(JSON.stringify({ id: nr, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })); }).then(r => { if (!r.result || r.exceptionDetails) throw new Error(JSON.stringify(r)); return r.result.value; });
    const fertig = [];
    for (const m of motive) {
      const n = B.STUFEN[m.stufe].n;
      const anteil = await js(`(async()=>{const b=new Image();b.src='data:image/svg+xml,'+encodeURIComponent(${JSON.stringify(maske(m.s))});await b.decode();
        const c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,480,480).data,n=${n},a=Array(n*n).fill(0),z=480/n;
        for(let j=0;j<480;j++)for(let i=0;i<480;i++)if(d[(j*480+i)*4]<128)a[Math.floor(j/z)*n+Math.floor(i/z)]++;return a.map(v=>v/z/z)})()`);
      let gefunden = null;
      for (const ab of [0, 0.03, -0.03, 0.06, -0.06, 0.1, -0.1, 0.14, -0.14, 0.18, -0.18]) {
        const l = anteil.map(a => a >= 0.5 + ab ? 1 : 0), r = B.loesen(B.zahlen(l, n), n);
        if (!gefunden || (r.fertig && !gefunden.r.fertig)) gefunden = { l, r, ab };
        if (r.fertig) break;
      }
      const zeilen = [];
      for (let i = 0; i < n; i++) zeilen.push(gefunden.l.slice(i * n, i * n + n).map(v => v ? '#' : '.').join(''));
      if (!gefunden.r.fertig) schlecht++;
      console.log(`${m.id}: ${gefunden.r.fertig ? 'lösbar, ' + gefunden.r.runden + ' Runden' : 'NICHT OHNE RATEN LÖSBAR'}, Schwelle ${(0.5 + gefunden.ab).toFixed(2)}\n  ` +
        zeilen.map((z, i) => z.replace(/#/g, '██').replace(/\./g, '··') + (gefunden.r.fertig ? '' : '   ' + gefunden.r.feld.slice(i * n, i * n + n).map(v => '?#.'[v]).join(''))).join('\n  '));
      fertig.push({ id: m.id, stufe: m.stufe, name: m.name, grund: m.grund, runden: gefunden.r.runden, gitter: zeilen, svg: m.s.join('').replace(/<rect data-h[^>]*>/g, '').replace(/ data-m="\d"/g, '') });
    }
    const reihe = Object.keys(B.STUFEN);
    fertig.sort((a, b) => reihe.indexOf(a.stufe) - reihe.indexOf(b.stufe) || a.runden - b.runden);
    if (!schlecht) fs.writeFileSync(path.join(wurzel, 'spiele/bilderraetsel/bilder.js'), '// Erzeugt von werkzeuge/bilderraetsel-bauen.js, nicht von Hand ändern. # = gemaltes Feld, svg = fertiges Bild (100 x 100).\n' +
      '(function (w) { w.BILDER = [\n' + fertig.map(f => { delete f.runden; return '  ' + JSON.stringify(f); }).join(',\n') + '\n]; })(typeof window === \'undefined\' ? module.exports : window);\n');
    ws.close();
  } finally { edge.kill(); }
  console.log(schlecht ? 'NICHT GESCHRIEBEN: ' + schlecht + ' Motive ändern' : 'bilder.js geschrieben, ' + motive.length + ' Rätsel');
  setTimeout(() => process.exit(schlecht ? 1 : 0), 300);
})();
