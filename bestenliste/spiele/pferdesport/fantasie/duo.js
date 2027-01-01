// Gemeinsame Aufgaben für zwei Pferde, nur die Regeln. Kennt kein Bild und keine Verbindung.
// Gerät 1 rechnet (schritt), Gerät 2 bekommt den Stand s als einfache Daten und zeigt dasselbe.
(function (w) {
  'use strict';
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
  const ARTEN = ['tor', 'sterne', 'faehrte', 'formation'];
  const NAME = { tor: 'Das Sternentor', sterne: 'Sterne fangen', faehrte: 'Das verlorene Fohlen', formation: 'Flug zu zweit' };
  const KURZ = { tor: 'Stellt euch gleichzeitig auf zwei Steine', sterne: 'Einer fliegt, einer sucht am Boden', faehrte: 'Jeder sieht nur die halbe Spur', formation: 'Fliegt nebeneinander durch die Ringe' };
  const FARBE = { tor: '#c9a2ff', sterne: '#ffd98a', faehrte: '#9ff0c0', formation: '#7cc4ff' };
  const STUFEN = {
    leicht: { halt: 14, paare: 3, sterne: 6, sternZeit: 0, griff: 5.2, spuren: 5, ring: 5.2, abstand: 6, gut: 4 },
    mittel: { halt: 6, paare: 4, sterne: 8, sternZeit: 300, griff: 4.4, spuren: 7, ring: 4.4, abstand: 3.5, gut: 5 },
    schwer: { halt: 1.2, paare: 5, sterne: 10, sternZeit: 260, griff: 3.6, spuren: 9, ring: 3.6, abstand: 2, gut: 6 }
  };
  // Orte im grünen Tal
  const TREFF = { tor: [18, 160], sterne: [60, 166], faehrte: [84, 172], formation: [0, 142] };
  const PAARE = [[[4, 170], [32, 170]], [[0, 147], [50, 152]], [[-20, 174], [72, 174]], [[-34, 150], [84, 150]], [[-34, 186], [108, 172]]], TOR = [36, 160];
  const STERNE = [[60, 146, 15], [14, 158, 17], [84, 178, 16], [108, 152, 18], [36, 178, 20], [-20, 164, 17], [120, 168, 21], [74, 142, 19], [2, 172, 22], [98, 134, 20]];
  const WEG = [[84, 172], [110, 182], [130, 164], [108, 148], [130, 130], [112, 110], [134, 98], [148, 122], [122, 142], [96, 130]];
  const boden = (x, z) => w.Welt.hoehe(x, z), weit = (p, x, z) => Math.hypot(p.x - x, p.z - z);

  // Zu jedem Himmelsring zwei nebeneinander: links Gerät 1, rechts Gerät 2
  let ringe = null; function ringPaare() {
    if (ringe) return ringe; const L = w.Welt.LAENDER.tal, R = L.RINGE;
    return ringe = R.map((p, i) => { const a = i ? R[i - 1] : [TREFF.formation[0], 14, TREFF.formation[1]], b = R[i + 1] || p, l1 = Math.hypot(p[0] - a[0], p[2] - a[2]) || 1, l2 = Math.hypot(b[0] - p[0], b[2] - p[2]) || 1, dx = (p[0] - a[0]) / l1 + (b[0] - p[0]) / l2, dz = (p[2] - a[2]) / l1 + (b[2] - p[2]) / l2, l = Math.hypot(dx, dz) || 1, X = dx / l, Z = dz / l; return { r: [[p[0] + Z * 6.2, p[1], p[2] - X * 6.2], [p[0] - Z * 6.2, p[1], p[2] + X * 6.2]], d: [X, 0, Z] }; });
  }

  const neu = (art, stufe, id) => ({ id, art, stufe, lage: 'treff', da: [0, 0], n: 0, zeit: 0, lade: 0, hell: [0, 0], wer: [-1, -1], offen: 0, durch: [0, 0], flieger: 0, boden: 0, bx: 0, bz: 0, gut: 0, rest: 0, warte: 0 });
  // Wohin fällt der Stern? Ein trockener, ebener Platz in der Nähe
  function fallort(s) { const e = STERNE[s.n]; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, d = 15 + Math.random() * 11, x = e[0] + Math.cos(a) * d, z = e[1] + Math.sin(a) * d, h = boden(x, z); if (h > 3 && Math.abs(boden(x + 3, z) - h) < 1.2 && Math.abs(boden(x, z + 3) - h) < 1.2 && z < 192 && !w.Welt.imStall(x, z, 3)) { s.bx = x; s.bz = z; return; } } s.bx = e[0]; s.bz = e[1]; }

  // P: die beiden Pferde [{ x, y, z, luft, tempo }], null = gerade nicht dabei (Pause, Stall, andere Welt)
  function schritt(s, dt, P, melde) {
    if (s.lage === 'ende') return; const S = STUFEN[s.stufe], da = !!(P[0] && P[1]); s.warte = da ? 0 : 1; if (!da) return;
    const ende = (gut, grund) => { s.lage = 'ende'; melde(gut ? 'geschafft' : 'verloren', { art: s.art, zeit: s.zeit, gut: s.gut, grund: grund || '' }); };
    if (s.lage === 'treff') { const t = TREFF[s.art]; P.forEach((p, i) => { s.da[i] = weit(p, t[0], t[1]) < 9 ? 1 : 0; }); if (s.da[0] && s.da[1]) { s.lage = 'laeuft'; s.zeit = 0; s.rest = s.art === 'sterne' ? S.sternZeit : 0; melde('los', s.art); if (s.art === 'faehrte') melde('spur', 0); } return; }
    s.zeit += dt;
    if (s.art === 'tor') {
      if (s.offen) { P.forEach((p, i) => { if (!s.durch[i] && weit(p, TOR[0], TOR[1]) < 3.4) { s.durch[i] = 1; melde('durch', i); } }); if (s.durch[0] && s.durch[1]) ende(true); return; }
      PAARE[s.n].forEach((q, k) => { const i = P.findIndex(p => weit(p, q[0], q[1]) < 3.6 && p.y - boden(q[0], q[1]) < 2.4); if (i >= 0) { if (s.hell[k] <= 0) melde('stein', k); s.hell[k] = S.halt; s.wer[k] = i; } else s.hell[k] = Math.max(0, s.hell[k] - dt); });
      const beide = s.hell[0] > 0 && s.hell[1] > 0 && s.wer[0] !== s.wer[1]; s.lade = klemm(s.lade + (beide ? dt / 1.3 : -dt), 0, 1);
      if (s.lade >= 1) { s.n++; s.lade = 0; s.hell = [0, 0]; s.wer = [-1, -1]; if (s.n >= S.paare) { s.offen = 1; melde('torAuf', s.n); } else melde('paar', s.n); }
    } else if (s.art === 'sterne') {
      const e = STERNE[s.n]; if (S.sternZeit) { s.rest -= dt; if (s.rest <= 0) { ende(false, 'zeit'); return; } }
      if (!s.boden) { const p = P[s.flieger], y = boden(e[0], e[1]) + e[2]; if (Math.hypot(p.x - e[0], p.y + 1.4 - y, p.z - e[1]) < S.griff) { s.boden = 1; fallort(s); melde('stern', s.n); } }
      else if (weit(P[1 - s.flieger], s.bx, s.bz) < S.griff - .8 && P[1 - s.flieger].y - boden(s.bx, s.bz) < 3) { s.n++; s.boden = 0; if (s.n >= S.sterne) { melde('gefangen', s.n); ende(true); return; } if (s.n === S.sterne / 2) { s.flieger = 1; melde('wechsel', s.n); } else melde('gefangen', s.n); }
    } else if (s.art === 'faehrte') {
      const q = WEG[s.n + 1], nah = P.map(p => weit(p, q[0], q[1]) < 9); s.da = nah.map(Number);
      if (s.n + 1 >= S.spuren) { s.lade = klemm(s.lade + (nah[0] && nah[1] && P[0].tempo < 3 && P[1].tempo < 3 ? dt / 2 : -dt), 0, 1); if (s.lade >= 1) ende(true); }
      else if (nah[0] && nah[1]) { s.n++; melde(s.n + 1 >= S.spuren ? 'letzte' : 'spur', s.n); }
    } else {
      const q = ringPaare()[s.n]; P.forEach((p, i) => { const r = q.r[i], X = p.x - r[0], Y = p.y + 1.3 - r[1], Z = p.z - r[2], t = X * q.d[0] + Z * q.d[2], quer = Math.hypot(X - t * q.d[0], Y, Z - t * q.d[2]), v = (schritt.vor || (schritt.vor = {})), k = s.id + '_' + s.n + '_' + i; if (!s.durch[i] && v[k] !== undefined && v[k] * t <= 0 && quer < S.ring) { s.durch[i] = s.zeit; melde('ring', { i, n: s.n }); } v[k] = t; });
      if (s.durch[0] && s.durch[1]) { const g = Math.abs(s.durch[0] - s.durch[1]) <= S.abstand; if (g) s.gut++; s.n++; s.durch = [0, 0]; if (s.n === 8) { melde(g ? 'zusammen' : 'getrennt', s.gut); ende(s.gut >= S.gut, 'getrennt'); } else melde(g ? 'zusammen' : 'getrennt', s.gut); }
      else if (s.zeit > 600) ende(false, 'zeit');
    }
  }

  // Wohin soll Gerät i? { x, z, y } oder null, wenn es selbst suchen muss
  function ziel(s, i, p) {
    if (s.lage === 'ende') return null; if (s.lage === 'treff') return { x: TREFF[s.art][0], z: TREFF[s.art][1] };
    if (s.art === 'tor') { if (s.offen) return { x: TOR[0], z: TOR[1] }; const q = PAARE[s.n], k = q.findIndex((e, n) => s.hell[n] > 0 && s.wer[n] === i), n = k >= 0 ? k : s.hell[0] > 0 && s.wer[0] !== i ? 1 : s.hell[1] > 0 && s.wer[1] !== i ? 0 : p && weit(p, q[0][0], q[0][1]) > weit(p, q[1][0], q[1][1]) ? 1 : 0; return { x: q[n][0], z: q[n][1] }; }
    if (s.art === 'sterne') { const e = STERNE[s.n]; if (i === s.flieger) return s.boden ? null : { x: e[0], z: e[1], y: boden(e[0], e[1]) + e[2] }; return s.boden && s.stufe === 'leicht' ? { x: s.bx, z: s.bz } : null; }
    if (s.art === 'faehrte') { const q = WEG[s.n + 1]; return siehtSpur(s, i) && s.stufe !== 'schwer' ? { x: q[0], z: q[1] } : null; }
    const r = ringPaare()[s.n].r[i]; return s.durch[i] ? null : { x: r[0], z: r[2], y: r[1] };
  }
  const siehtSpur = (s, i) => s.n % 2 === i;
  // Auf Leicht sehen beide die gefallenen Sterne, sonst nur, wer oben fliegt: Dann muss man sich helfen
  const siehtStern = (s, i) => !!s.boden && (s.stufe === 'leicht' || i === s.flieger);
  function text(s, i, freund) {
    const S = STUFEN[s.stufe], uhr = s.rest > 0 ? '  ·  noch ' + Math.floor(s.rest / 60) + ':' + String(Math.floor(s.rest % 60)).padStart(2, '0') : '';
    if (s.warte) return freund + ' ist gerade nicht dabei'; if (s.lage === 'treff') return s.da[i] ? 'Warte auf ' + freund : 'Trefft euch an der Lichtsäule';
    if (s.art === 'tor') return s.offen ? (s.durch[i] ? 'Warte auf ' + freund : 'Reite durch das Sternentor') : s.wer[0] === i && s.hell[0] > 0 || s.wer[1] === i && s.hell[1] > 0 ? 'Bleib stehen, bis ' + freund + ' auch steht' : 'Reite auf einen Stein  ·  ' + (s.n + 1) + ' von ' + S.paare;
    if (s.art === 'sterne') return (i === s.flieger ? (s.boden ? (s.stufe === 'leicht' ? freund + ' holt den Stern' : 'Sag ' + freund + ', wo der Stern liegt') : 'Flieg zum Stern') : s.boden ? (s.stufe === 'leicht' ? 'Hol den Stern' : 'Frag ' + freund + ', wo der Stern liegt') : freund + ' fliegt zum Stern') + '  ·  ' + s.n + ' von ' + S.sterne + uhr;
    if (s.art === 'faehrte') return s.n + 1 >= S.spuren && s.da[i] ? 'Bleibt beide ruhig stehen' : s.da[i] ? 'Warte auf ' + freund : (siehtSpur(s, i) ? 'Du siehst die Spur, führe ' + freund : freund + ' sieht die Spur, reite mit') + '  ·  ' + (s.n + 1) + ' von ' + S.spuren;
    return s.durch[i] ? 'Warte auf ' + freund : 'Dein Ring ist ' + (i ? 'türkis' : 'violett') + '  ·  ' + (s.n + 1) + ' von 8, ' + s.gut + ' zusammen';
  }
  const traegt = (s, i) => s.lage === 'laeuft' && (s.art === 'formation' || (s.art === 'sterne' && i === s.flieger));
  w.Duo = { ARTEN, NAME, KURZ, FARBE, STUFEN, TREFF, PAARE, TOR, STERNE, WEG, ringPaare, neu, schritt, ziel, text, siehtSpur, siehtStern, traegt };
})(window);
