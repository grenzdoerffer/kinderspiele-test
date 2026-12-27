// Zeichnet die Kachel für "Lichter aus" als HTML (720 x 960), daraus macht Edge ein Bild.
// Aufruf:  node werkzeuge/lichteraus-kachel.js <Ordner>   -> lichteraus.html
'use strict';
const fs = require('fs'), path = require('path');
const bilder = fs.readFileSync(path.join(__dirname, '../spiele/lichteraus/spiel.js'), 'utf8').match(/var BILDER = \[([\s\S]*?)\n  \];/)[1];
const B = new Function('return [' + bilder + ']')();
const hell = { 0: 3, 1: 1, 4: 2, 5: 0, 7: 4 };
let f = '', s = '';
for (let i = 0; i < 9; i++) {
  const x = 150 + i % 3 * 145, y = 262 + Math.floor(i / 3) * 145, an = i in hell;
  f += `${an ? `<rect x="${x - 8}" y="${y - 8}" width="146" height="146" rx="30" fill="#ffd34d" opacity=".55" filter="url(#u)"/>` : ''}<svg x="${x}" y="${y}" width="130" height="130" viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="${an ? '#ffd34d' : '#27305f'}"/>${an ? B[hell[i]] : ''}<path d="M50 0V100M0 50H100" stroke="#fff4e2" stroke-width="4"/></svg><rect x="${x}" y="${y}" width="130" height="130" rx="19" fill="none" stroke="#fff4e2" stroke-width="10"/>`;
}
for (let i = 0, z = 11; i < 60; i++) { const r = () => (z = z * 16807 % 2147483647) / 2147483647; s += `<circle cx="${r() * 720}" cy="${r() * 620}" r="${1.5 + r() * 3}" fill="#fff" opacity="${0.4 + r() * 0.6}"/>`; }
fs.writeFileSync(path.join(process.argv[2], 'lichteraus.html'), `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">
<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#1d2358"/><stop offset="1" stop-color="#8a63b5"/></linearGradient><filter id="u" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter></defs>
<rect width="720" height="960" fill="url(#g)"/>${s}<path d="M618 42a62 62 0 1 0 40 108A72 72 0 0 1 618 42Z" fill="#ffe9a8"/>
<path d="M0 730Q360 660 720 730V960H0Z" fill="#35603f"/><rect x="126" y="236" width="468" height="490" rx="14" fill="#e8a87c"/><rect x="480" y="92" width="58" height="110" fill="#8d4b52"/>
<path d="M168 116Q174 104 190 104H530Q546 104 552 116L630 230Q636 246 618 246H102Q84 246 90 230Z" fill="#c8553d"/><path d="M144 160H576M116 204H604" stroke="#a63f2c" stroke-width="9"/>${f}</svg>`);
