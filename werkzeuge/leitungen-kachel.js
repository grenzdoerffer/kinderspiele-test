// Zeichnet die Kachel für "Leitungen verbinden" als HTML (720 x 960), daraus macht Edge ein Bild.
// Aufruf:  node werkzeuge/leitungen-kachel.js <Ordner>   -> leitungen.html
'use strict';
const fs = require('fs'), path = require('path');
const seiten = { 1: 'V-4', 2: 'H104', 4: 'V104', 8: 'H-4' };
const rohr = (s, nass) => { const p = [1, 2, 4, 8].filter(b => s & b).map(b => 'M50 50' + seiten[b]).join(''); return `<path d="${p}" stroke="${nass ? '#1c6fb8' : '#6f7690'}" stroke-width="36" stroke-linejoin="round"/><path d="${p}" stroke="${nass ? '#45b6f5' : '#c3c9d8'}" stroke-width="23" stroke-linejoin="round"/>`; };
const blume = f => '<circle cx="50" cy="50" r="27" fill="#5fae4a"/>' + [0, 60, 120, 180, 240, 300].map(w => `<ellipse cx="50" cy="26" rx="14" ry="19" fill="${f}" transform="rotate(${w} 50 50)"/>`).join('') + '<circle cx="50" cy="50" r="13" fill="#ffe27a"/>';
const brunnen = '<circle cx="50" cy="50" r="37" fill="#8b93a8"/><circle cx="50" cy="50" r="29" fill="#45b6f5"/><path d="M50 27Q68 52 50 69Q32 52 50 27Z" fill="#fff"/>';
const netz = [[4, blume('#ff6fa3')], [6, ''], [8, blume('#ffb52e')], [3, ''], [13, brunnen], [4, blume('#a774ea')], [2, blume('#ff7a55')], [11, ''], [9, '']];
const g = netz.map(([s, m], i) => `<svg x="${88 + i % 3 * 184}" y="${108 + Math.floor(i / 3) * 184}" width="176" height="176" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="15" fill="#d9f3c4"/>${rohr(s, true)}${m}</svg>`).join('');
fs.writeFileSync(path.join(process.argv[2], 'leitungen.html'), `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#8fd6fb"/><stop offset=".5" stop-color="#dff5ff"/><stop offset=".5" stop-color="#a9dc83"/><stop offset="1" stop-color="#4f9e45"/></linearGradient><filter id="s"><feDropShadow dy="14" stdDeviation="14" flood-color="#2d4a22" flood-opacity=".45"/></filter></defs><rect width="720" height="960" fill="url(#g)"/><rect x="66" y="86" width="588" height="588" rx="44" fill="#8a6242" filter="url(#s)"/>${g}</svg>`);
