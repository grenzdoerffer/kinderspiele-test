// Zeichnet die Kacheln für Bilderrätsel und Denksport als HTML (720 x 960), daraus macht Edge ein Bild.
// Aufruf:  node werkzeuge/bilderraetsel-kacheln.js <Ordner>   -> bilderraetsel.html, denksport.html
'use strict';
const fs = require('fs'), path = require('path');
const { BILDER } = require('../spiele/bilderraetsel/bilder.js');
const b = id => BILDER.find(x => x.id === id);
const seite = s => `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960" font-family="Segoe UI" font-weight="900">${s}</svg>`;
const f = b('fuchs'), z = 600 / 12;
let felder = '';
f.gitter.forEach((r, i) => [...r].forEach((c, j) => {
  if (i + j < 11) felder += `<rect x="${j * z + 2}" y="${i * z + 2}" width="${z - 4}" height="${z - 4}" rx="11" fill="${c === '#' ? '#6a4bc4' : '#fff'}"/>`;
}));
const raetsel = `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#ffcf8f"/><stop offset=".6" stop-color="#ff9fb0"/><stop offset="1" stop-color="#8f6ad8"/></linearGradient>
<clipPath id="k"><path d="M600 0V600H0Z"/></clipPath><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dy="14" stdDeviation="16" flood-color="#44306e" flood-opacity=".4"/></filter></defs>
<rect width="720" height="960" fill="url(#g)"/><g transform="translate(60 110)"><rect x="-22" y="-22" width="644" height="644" rx="46" fill="#fff" filter="url(#s)"/><rect width="600" height="600" rx="26" fill="#e2d9f3"/>
${felder}<g clip-path="url(#k)"><rect width="600" height="600" rx="26" fill="${f.grund}"/><g transform="scale(6)">${f.svg}</g></g><path d="M600 0L0 600" stroke="#fff" stroke-width="12"/></g>`;
const teil = (x, y, w, farbe, innen, dreh) => `<g transform="translate(${x} ${y}) rotate(${dreh})" filter="url(#s)"><rect x="${-w / 2}" y="${-w / 2}" width="${w}" height="${w}" rx="${w * 0.2}" fill="${farbe}"/>${innen}</g>`;
const klein = (id, w) => `<g transform="translate(${-w * 0.4} ${-w * 0.4}) scale(${w * 0.008})">${b(id).svg}</g>`;
const denk = `<defs><radialGradient id="g" cy=".4"><stop stop-color="#fff2a8"/><stop offset=".45" stop-color="#5fd0d6"/><stop offset="1" stop-color="#2f6fc0"/></radialGradient>
<linearGradient id="b" x2="0" y2="1"><stop stop-color="#fff6b8"/><stop offset="1" stop-color="#ffc21f"/></linearGradient><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dy="10" stdDeviation="10" flood-color="#143a66" flood-opacity=".4"/></filter></defs>
<rect width="720" height="960" fill="url(#g)"/>
<g stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".9">${[-150, -120, -90, -60, -30].map(w => { const r = w * Math.PI / 180; return `<path d="M${360 + 238 * Math.cos(r)} ${345 + 238 * Math.sin(r)}L${360 + 290 * Math.cos(r)} ${345 + 290 * Math.sin(r)}"/>`; }).join('')}</g>
<g filter="url(#s)"><path d="M285 560 C285 490 170 450 170 335 A190 190 0 0 1 550 335 C550 450 435 490 435 560Z" fill="url(#b)"/><rect x="285" y="560" width="150" height="34" rx="14" fill="#8794b8"/><rect x="292" y="600" width="136" height="34" rx="14" fill="#6d7aa0"/><path d="M312 640H408L384 672H336Z" fill="#566189"/></g>
<path d="M225 300 C232 245 268 212 318 202" stroke="#fff" stroke-width="20" stroke-linecap="round" fill="none"/>
<circle cx="305" cy="350" r="21" fill="#44306e"/><circle cx="415" cy="350" r="21" fill="#44306e"/><circle cx="312" cy="342" r="7" fill="#fff"/><circle cx="422" cy="342" r="7" fill="#fff"/><path d="M312 408 Q360 455 408 408" stroke="#44306e" stroke-width="13" stroke-linecap="round" fill="none"/><ellipse cx="262" cy="396" rx="24" ry="15" fill="#ff9f7a" opacity=".7"/><ellipse cx="458" cy="396" rx="24" ry="15" fill="#ff9f7a" opacity=".7"/>
${teil(118, 150, 130, '#fff', '<text y="32" text-anchor="middle" font-size="92" fill="#3466b0">7</text>', -12)}${teil(608, 170, 124, '#ffe1ea', klein('herz', 124), 12)}
${teil(120, 600, 140, '#e4f6d8', klein('pilz', 140), 10)}${teil(604, 590, 136, '#fff', '<text y="34" text-anchor="middle" font-size="96" fill="#e8436b">4</text>', -9)}`;
fs.writeFileSync(path.join(process.argv[2], 'bilderraetsel.html'), seite(raetsel));
fs.writeFileSync(path.join(process.argv[2], 'denksport.html'), seite(denk));
