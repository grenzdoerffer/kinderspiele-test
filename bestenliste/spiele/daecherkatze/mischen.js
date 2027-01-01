// Mischt aus einer Welt eine neue Strecke: andere Reihenfolge, andere große Hindernisse, etwas andere Maße.
// Gleiche Nummer (saat) = gleiche Strecke. Gespielt werden nur Nummern aus strecken-geprueft.js: Dort sind Ziel, alle Lichter
// und der Goldfalter nachweislich erreichbar (werkzeuge/daecherkatze-strecken-bauen.js). Nach jeder Änderung hier, in strecke.js
// oder an den Werten in logik.js die Nummern neu bauen.
(function (ziel) {
  'use strict';
  const NR = { leicht: 0, mittel: 1, schwer: 2, meister: 3 };
  const LICHTER = 15;
  const zufall = saat => { let s = (saat * 7919 + 101) % 2147483647; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; r(); r(); r(); return r; };
  const JE_STUFE = ['l', 'b', 'dh', 'broeckel', 'wind', 'dampf', 'tauben', 'korb', 'korb2', 'warte', 'roll', 'beweg', 'segel'];

  // Ein Teil mit den festen Werten einer Stufe (Kopie, die Vorlage bleibt unberührt)
  function fest(t, nr) {
    const w = v => Array.isArray(v) ? v[Math.min(nr, v.length - 1)] : v, n = Object.assign({}, t);
    for (const k of JE_STUFE) if (n[k] !== undefined) { n[k] = w(n[k]); if (n[k] && typeof n[k] === 'object') n[k] = Object.assign({}, n[k]); }
    for (const k of ['markise', 'markise2']) if (n[k]) n[k] = { ab: w(n[k].ab), b: w(n[k].b) };
    for (const k of ['gw', 'lg', 'pf']) if (n[k]) n[k] = n[k].map(g => g.slice());
    return n;
  }
  const gross = t => !!(t.wind || t.korb || t.markise);
  const art = t => t.wind ? 'wind' : t.markise ? 'feder' : t.korb && t.korb.hub ? 'schaukel' : 'korb';
  const HINDERNIS = ['l', 'dh', 'lg', 'wind', 'korb', 'korb2', 'markise', 'markise2'];

  function passt(reihe, daten, anfang, laenge) {
    let x = anfang.b, y = 0, stufen = 0, rosen = 0, vor = anfang;
    const lampen = [], rohre = [];
    for (let i = 0; i < reihe.length; i++) {
      const t = reihe[i], ohne = !t.l && !t.mit;
      if (gross(t) && (i === 0 || gross(vor))) return false;
      if (!t.l && vor.broeckel) return false;                                  // keine Mauer hinter losen Ziegeln
      stufen = ohne ? stufen + 1 : t.mit ? stufen : 0;
      if (stufen > 2 || (ohne && t.dh > 150 && vor.dh > 150 && !vor.l)) return false;
      rosen = t.art === 'rose' ? rosen + 1 : 0;
      if (rosen > 2 || (t.art === 'stamm' && vor.art === 'stamm')) return false;
      x += t.l || 0; y -= t.dh || 0;
      if (y < -420 || y > 60) return false;
      if (t.laterne !== undefined) lampen.push(x + t.laterne * t.b);
      if (t.dampf) rohre.push(x + t.dampf.at * t.b);
      x += t.b; vor = t;
    }
    if (gross(vor)) return false;
    const a = lampen.map(l => l / laenge);
    return a.length === 2 && a[0] > 0.24 && a[0] < 0.44 && a[1] > 0.58 && a[1] < 0.81 && !rohre.some(r => r < 700 || lampen.some(l => Math.abs(l - r) < 560));
  }

  function mischen(alle, kennung, stufe, saat) {
    const daten = alle[kennung], nr = NR[stufe], r = zufall(saat), fluss = daten.wasser !== undefined;
    const zwischen = (a, b) => a + (b - a) * r(), wuerfeln = liste => liste[Math.floor(r() * liste.length)];
    const teile = daten.teile.map(t => fest(t, nr)), schluss = fluss ? 2 : 1;
    const summe = liste => liste.reduce((s, t) => s + (t.l || 0) + t.b, 0), laenge = summe(teile);
    const anfang = teile[0], ende = teile.slice(-schluss), mitte = teile.slice(1, -schluss);

    // 1. Große Hindernisse tauschen (Aufwind, Schaukel, Korb, Sprungtuch), auch aus den anderen Dächer-Welten
    const vorrat = [];
    for (const k of Object.keys(alle)) if ((alle[k].wasser !== undefined) === fluss) for (const t of alle[k].teile) { const f = fest(t, nr); if (gross(f)) vorrat.push(f); }
    const zahl = {};
    for (const t of mitte) if (gross(t)) {
      if (r() < 0.65) {
        const neu = fest(wuerfeln(vorrat.filter(v => (zahl[art(v)] || 0) < (fluss ? 2 : 1)).concat(vorrat.slice(0, 1))), nr);
        for (const k of HINDERNIS) { delete t[k]; if (neu[k] !== undefined) t[k] = neu[k]; }
      }
      zahl[art(t)] = (zahl[art(t)] || 0) + 1;
      for (const k of ['wind', 'korb', 'korb2']) if (t[k]) t[k].phase = Math.round(zwischen(0, t[k].periode && k === 'wind' ? t[k].periode : 1) * 100) / 100;
    }

    // 2. Maße leicht ändern, Lichter etwas verschieben
    const ruhig = t => !gross(t) && !t.dampf && !t.tauben && !t.mit;
    for (const t of mitte) {
      if (ruhig(t) && t.l) t.l = Math.round(t.l * zwischen(0.93, 1.03));
      if (!t.dampf && !t.tauben) t.b = Math.round(t.b * zwischen(0.92, 1.1));
      if (t.dampf) t.dampf.phase = Math.round(zwischen(0, t.dampf.periode) * 100) / 100;
      if (t.beweg) t.beweg.phase = Math.round(r() * 100) / 100;
      (t.gw || []).forEach(g => { g[0] = Math.round(Math.max(0.2, Math.min(0.85, g[0] + zwischen(-0.15, 0.15))) * 100) / 100; });
    }

    // 3. Reihenfolge mischen. Gruppen (mit: 1) bleiben zusammen
    const gruppen = [];
    for (const t of mitte) if (t.mit) gruppen[gruppen.length - 1].push(t); else gruppen.push([t]);
    let reihe = null;
    for (let v = 0; v < 4000 && !reihe; v++) {
      for (let i = gruppen.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), g = gruppen[i]; gruppen[i] = gruppen[j]; gruppen[j] = g; }
      const probe = [].concat(...gruppen);
      if (passt(probe, daten, anfang, laenge)) reihe = probe;
    }
    if (!reihe) return null;

    // 4. Gleiche Gesamtlänge wie immer, damit Bestzeiten vergleichbar bleiben
    const dehnbar = reihe.filter(t => !t.dampf && !t.tauben && !t.broeckel), breit = dehnbar.reduce((s, t) => s + t.b, 0);
    const f = Math.max(0.85, Math.min(1.18, 1 + (laenge - summe([anfang].concat(reihe, ende))) / breit));
    for (const t of dehnbar) { const alt = t.b; t.b = Math.round(t.b * f); if (t.segel) t.segel = Math.round(Math.min(t.segel, t.b - 40) * (t.b / alt > 1 ? 1 : t.b / alt)); }

    // 5. Immer gleich viele Lichter
    const neu = [anfang].concat(reihe, ende), stellen = [];
    neu.forEach(t => ['gw', 'lg'].forEach(k => (t[k] || []).forEach(g => stellen.push([t, k, g]))));
    while (stellen.length > LICHTER) { const [t, k, g] = stellen.splice(Math.floor(r() * stellen.length), 1)[0]; t[k] = t[k].filter(x => x !== g); }
    const leer = reihe.filter(t => !(t.gw && t.gw.length) && t.laterne === undefined && !t.broeckel && !t.dampf);
    for (let n = stellen.length; n < LICHTER && leer.length; n++) leer.splice(Math.floor(r() * leer.length), 1)[0].gw = [[Math.round(zwischen(0.35, 0.7) * 100) / 100, r() < 0.6 ? 25 : 115]];
    return Object.assign({}, daten, { teile: neu });
  }

  const api = { mischen: mischen };
  if (typeof module !== 'undefined') module.exports = api; else ziel.KatzeMischen = api;
})(typeof window !== 'undefined' ? window : globalThis);
