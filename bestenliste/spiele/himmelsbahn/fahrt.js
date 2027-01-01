// Fahrgefühl und Regeln der Himmelsbahn, ohne Grafik und Ton.
// Auf der Bahn wird in Bahnkoordinaten gerechnet (s entlang, x quer), im Sprung frei im Raum.
(function (w) {
  'use strict';
  const S = w.Strecke, G0 = 22;

  // Alle Fahrzeuge fahren genau gleich (Wunsch vom 28.12.2026): Es gibt nur diesen einen Satz Werte. Unterschiede dürfen nur im Bild und im Ton stehen.
  const WERTE = Object.freeze({ kraft: 18, spitze: 30, haft: 4.5, lenk: 2.05, ausrichten: 1.8, radius: 1.15 });
  const VOLL = 10, ZUEND = 2;      // so viele Kristalle füllen den Turbo, so viele Sekunden schiebt er
  const WAGEN = { phantom: WERTE, brecher: WERTE, hornisse: WERTE, nachtfalke: WERTE, koloss: WERTE, dreizack: WERTE, blitz: WERTE, skarabaeus: WERTE };
  const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const grenze = (v, a, b) => v < a ? a : v > b ? b : v;

  // Gefährliche Stellen eines Hindernisses zur Zeit t: { s, x, h, vs, vx, r }
  function koepfe(h, t) {
    const w = h.tempo * t + h.phase, k = { s: h.s, x: h.x, h: 1.1, vs: 0, vx: 0, r: h.r };
    if (h.art === 'dreh') {
      const liste = [];
      for (let i = 0; i < h.n; i++) {
        const a = w + i * 2 * Math.PI / h.n, c = Math.cos(a), q = Math.sin(a);
        liste.push({ s: h.s + h.r * c, x: h.x + h.r * q, h: 1.2, vs: -h.r * h.tempo * q, vx: h.r * h.tempo * c, a: a, r: 1.35 });
      }
      return liste;
    }
    if (h.art === 'pendel') {
      const a = h.weite * Math.sin(w), l = 9.5;
      k.x = l * Math.sin(a); k.h = 11 - l * Math.cos(a); k.vx = l * Math.cos(a) * h.weite * h.tempo * Math.cos(w); k.a = a; k.r = 1.35;
    } else if (h.art === 'geist' || h.art === 'taxi') {
      k.x = h.weite * Math.sin(w); k.vx = h.weite * h.tempo * Math.cos(w); k.h = 1.3;
    } else if (h.art === 'stampf') {
      const q = (Math.sin(w) + 1) / 2;                 // meistens oben, kurz und schnell unten
      k.h = 1.2 + 7.5 * Math.min(1, q * 2.2);
    } else if (h.art === 'laser') k.an = Math.sin(w) > 0;
    else if (h.art === 'schlag') { k.an = Math.sin(w) > 0.35; k.warn = !k.an && Math.sin(w) > -0.45 && Math.cos(w) > 0; }   // erst Warnung, dann Einschlag
    else if (h.art === 'rolle') {                    // rollt dem Wagen auf seiner Spur entgegen
      k.s = h.s + h.l / 2 - ((h.v * h.tempo * t + h.phase * 9) % h.l); k.vs = -h.v * h.tempo; k.h = h.r;
    } else if (h.art === 'klappe') {                 // Arm, der von der Seite auf die Bahn schwingt
      const a = 0.2 + 1.15 * (1 + Math.sin(w)) / 2, va = 0.575 * h.tempo * Math.cos(w), liste = [];
      for (let i = 1; i < 5; i++) { const l = h.lang * i / 4; liste.push({ s: h.s + l * Math.cos(a) - h.lang * 0.5, x: h.x - h.seite * l * Math.sin(a), h: 1, vs: -l * Math.sin(a) * va, vx: -h.seite * l * Math.cos(a) * va, r: 0.75, a: a }); }
      return liste;
    }
    return [k];
  }
  // ---------- Von einer Straße auf eine andere springen ----------
  // Raster der Bahn, damit im Flug schnell gefunden wird, welche Straße in der Nähe liegt
  const FELD = 14, raster = new WeakMap();
  function felder(b) {
    let g = raster.get(b);
    if (!g) {
      raster.set(b, g = new Map());
      for (let i = 0; i < b.n; i += 3) {
        if (b.luecke[i] || b.loop[i] || b.u[3 * i + 1] < 0.6) continue;
        const k = Math.floor(b.p[3 * i] / FELD) * 4096 + Math.floor(b.p[3 * i + 2] / FELD);
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(i);
      }
    }
    return g;
  }
  const lf = S.neuerRahmen();
  // Geht es auf dem Weg von A nach B von oben durch eine Straße, die weiter vorn liegt als ab? Dann { s, x }, sonst null
  function durchstoss(b, A, B, ab, spiel) {
    const g = felder(b), X = Math.floor(B[0] / FELD), Z = Math.floor(B[2] / FELD);
    let best = -1, nah = 1e9;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of g.get((X + i) * 4096 + Z + j) || []) {
      if (q * b.DS < ab + 40) continue;
      const e = 3 * q, dy = B[1] - b.p[e + 1]; if (dy > 6 || dy < -8) continue;
      const d = (B[0] - b.p[e]) ** 2 + (B[2] - b.p[e + 2]) ** 2 + dy * dy;
      if (d < nah) { nah = d; best = q; }
    }
    if (best < 0) return null;
    let s = best * b.DS;
    for (let j = 0; j < 2; j++) { S.rahmen(b, s, lf); s += (B[0] - lf.p[0]) * lf.t[0] + (B[1] - lf.p[1]) * lf.t[1] + (B[2] - lf.p[2]) * lf.t[2]; s = grenze(s, 2, b.laenge - 2); }
    S.rahmen(b, s, lf);
    if (b.luecke[lf.i] || b.loop[lf.i] || s < ab + 40) return null;
    const hoehe = P => (P[0] - lf.p[0]) * lf.u[0] + (P[1] - lf.p[1]) * lf.u[1] + (P[2] - lf.p[2]) * lf.u[2];
    const x = (B[0] - lf.p[0]) * lf.r[0] + (B[1] - lf.p[1]) * lf.r[1] + (B[2] - lf.p[2]) * lf.r[2];
    return hoehe(B) <= 0 && hoehe(A) > -0.01 && Math.abs(x) < lf.breite / 2 + 0.3 + spiel ? { s: s, x: x } : null;
  }
  // Fliegt der Wagen von P mit V auf eine Straße zu? Mit Lenken in der Luft lässt sich ein Stück ausgleichen.
  function flugziel(b, P, V, ab, lenkbar) {
    const G = b.g || G0;
    let A = P.slice(), v = V[1];
    for (let t = 0.05; t < 3.2; t += 0.05) {
      v -= G * 0.05;
      const B = [A[0] + V[0] * 0.05, A[1] + v * 0.05, A[2] + V[2] * 0.05], l = durchstoss(b, A, B, ab, lenkbar ? 2.2 * t * t : 0);
      if (l) return l;
      A = B;
    }
    return null;
  }

  // ---------- Schubsen zu zweit ----------
  // z ist das eigene Fahrzeug, q das andere. Beide Geräte rechnen dasselbe, nur mit vertauschten Rollen.
  const LANG = 3.9, BREIT = 2.4, UEBER_PLANKE = 3.2;
  const greifbar = z => z.modus !== 'fall' && !z.frei && !(z.schutz > 0) && !z.fertig;
  function beruehrung(z, q) {
    if (!greifbar(z) || !greifbar(q) || Math.abs(z.h - q.h) > 1.8) return null;
    const ds = z.s - q.s, dx = z.x - q.x, ps = LANG - Math.abs(ds), px = BREIT - Math.abs(dx);
    return ps > 0 && px > 0 ? { ds: ds, dx: dx, ps: ps, px: px, quer: px < ps } : null;
  }
  // Was ein Zusammenstoß mit beiden macht: { ich: [dvs, dvx], er: [dvs, dvx], wucht, opfer: [ich, er] }, null bei bloßem Anlehnen
  function aufprall(z, q, b) {
    if (b.quer) {
      const r = Math.sign(b.dx) || Math.sign(b.ds) || 1, va = (q.vx - z.vx) * r;
      if (va < 1) return null;
      const ich = Math.max(0, -z.vx * r), er = Math.max(0, q.vx * r), teil = ich / (ich + er || 1);      // Wer hineinfährt, schubst: Der andere fliegt weiter
      const v = t => 1.5 + va * (0.4 + 0.5 * (1 - t));
      return { ich: [0, r * Math.min(8, v(teil))], er: [0, -r * Math.min(8, v(1 - teil))], wucht: va, opfer: [teil <= 0.5, teil >= 0.5] };
    }
    const r = Math.sign(b.ds) || 1, va = (q.vs - z.vs) * r;
    if (va < 1.5) return null;
    const seite = b.dx / BREIT * Math.min(6, va * 0.5), l = va * 0.6;
    return { ich: [r * Math.min(10, l), seite], er: [-r * Math.min(10, l), -seite], wucht: va, opfer: [r > 0, r < 0] };
  }
  // Fahrzeuge stecken nie ineinander: Jedes Gerät schiebt sein eigenes um die Hälfte heraus
  function trennen(z, b, dt) {
    if (z.modus !== 'bahn') return;
    if (b.quer) z.x += (Math.sign(b.dx) || Math.sign(b.ds) || 1) * b.px * 0.5 * Math.min(1, 14 * dt);
    else z.s = Math.max(2, z.s + (Math.sign(b.ds) || 1) * b.ps * 0.5 * Math.min(1, 10 * dt));
  }

  // ---------- Wippe und Zielwand ----------
  // Höhe des Bretts über der Bahn an der Stelle s. a: Neigung, anfangs liegt das vordere Ende unten
  const brettHoehe = (w, a, s) => Math.tan(w.neigung) * w.l / 2 + Math.tan(a) * (s - w.s - w.l / 2);
  const brettBei = (bahn, s) => { for (let i = 0; i < bahn.wippen.length; i++) if (s >= bahn.wippen[i].s && s <= bahn.wippen[i].s + bahn.wippen[i].l) return i; return -1; };
  // Neigt den Querschnitt mit dem Brett, der Ort des Wagens bleibt gleich
  function kippen(f, a, h) {
    const c = Math.cos(a), q = Math.sin(a);
    for (let k = 0; k < 3; k++) { const t = f.t[k], u = f.u[k]; f.t[k] = t * c + u * q; f.u[k] = u * c - t * q; f.p[k] += (u - f.u[k]) * h; }
  }
  // Das andere Fahrzeug steht auf demselben Brett wie im eigenen Bild
  function aufWippe(z, q) {
    if (q.modus !== 'bahn') return;
    const i = brettBei(z.bahn, q.s);
    if (i < 0) {
      const p = z.bahn.sonder[q.f.i] && boden(z.bahn, q.s, q.x, z.uhr, z, 0.6); if (!p) return;
      for (let k = 0; k < 3; k++) q.P[k] += q.f.u[k] * (p.h - q.h);
      q.h = p.h; kippen(q.f, p.a, p.h); neigen(q.f, p.q, q.x, p.h); return;
    }
    const w = z.bahn.wippen[i], a = z.wippen[i].a, h = brettHoehe(w, a, q.s);
    for (let k = 0; k < 3; k++) q.P[k] += q.f.u[k] * (h - q.h);
    q.h = h; kippen(q.f, a, h);
  }
  // Mitte der Zielwand zur Zeit t
  const wandOrt = (q, t) => q.weite * Math.sin(q.tempo * t + q.phase);

  // ---------- Eigener Boden: Platten, Bobbahn, wogende Straße ----------
  const nahAm = (s, a, b, w) => { const q = Math.max(0, Math.min(1, Math.min(s - a, b - s) / w)); return q * q * (3 - 2 * q); };
  // Wie weit eine Falltür offen ist (0 bis 1): Sie klappt auf, wenn der Wagen näher als 38 m ist
  const tuerAuf = (q, s) => q.auf ? grenze((38 - (q.s - s)) / 13, 0, 1) : 0;
  const plattenX = (q, t) => q.art === 'fahrt' ? q.weite * Math.sin(q.tempo * t + q.phase) : 0;
  const wegDa = (q, t) => Math.cos(q.tempo * t + q.phase);          // unter WEG_AB ist die Platte verschwunden
  const WEG_AB = -0.7;
  const einsinken = d => 1.15 * Math.max(0, d - 0.35) ** 2;
  // Boden an der Stelle s, x zur Zeit t: { h, a (Neigung längs), q (Neigung quer), vx, p }, null wenn dort nichts ist
  function boden(b, s, x, t, z, spiel) {
    for (const q of b.rinnen) if (s >= q.von && s <= q.bis) {
      const halb = b.breite[Math.floor(s / b.DS)] / 2, r = grenze(x / halb, -1, 1), H = 0.43 * halb * nahAm(s, q.von, q.bis, 16);
      return { h: H * r * r, a: 0, q: Math.atan(2 * H * r / halb), vx: 0, rinne: true };
    }
    for (const q of b.wogen) if (s >= q.von && s <= q.bis) {
      const halb = b.breite[Math.floor(s / b.DS)] / 2; if (Math.abs(x) > halb + spiel) return null;
      const e = nahAm(s, q.von, q.bis, 24), w = woge(q, s, t);
      return { h: e * (w.h + x * Math.tan(w.q)), a: Math.atan(e * w.a), q: e * w.q, vx: 0 };
    }
    for (const q of b.fach[Math.floor(s / 8)] || []) {
      if (s < q.s || s > q.s + q.l) continue;
      const m = plattenX(q, t); if (x < q.von + m - spiel || x > q.bis + m + spiel) continue;
      if (q.art === 'tuer' && tuerAuf(q, z ? z.s : s) > 0.4) continue;
      if (q.art === 'weg' && wegDa(q, t) < WEG_AB) continue;
      const tief = q.art === 'scholle' ? einsinken(z && z.last[q.nr] || 0) : 0; if (tief > 2) continue;
      return { h: q.art === 'scholle' ? 0.3 * Math.sin(1.4 * t + q.phase) - tief : 0, a: 0, q: 0, vx: q.art === 'fahrt' ? q.weite * q.tempo * Math.cos(q.tempo * t + q.phase) : 0, p: q };
    }
    return null;
  }
  // Welle längs und seitliches Neigen an der Stelle s zur Zeit t
  function woge(q, s, t) {
    const k = 2 * Math.PI / 46, p = k * (s - q.von - 11 * t) + q.nr, r = 2 * Math.PI / 63 * (s - q.von) - 1.1 * t;
    return { h: q.hoch * Math.sin(p), a: q.hoch * k * Math.cos(p), q: q.neig * Math.sin(r) };
  }
  // Neigt den Querschnitt quer, der Ort des Wagens bleibt gleich
  function neigen(f, w, x, h) {
    const c = Math.cos(w), q = Math.sin(w);
    for (let k = 0; k < 3; k++) { const r = f.r[k], u = f.u[k]; f.r[k] = r * c + u * q; f.u[k] = u * c - r * q; f.p[k] += (r - f.r[k]) * x + (u - f.u[k]) * h; }
  }
  // Für Prüffahrer: liegt an dieser Stelle eine Plattenreihe, aber keine Platte unter x?
  const loch = (b, s, x, t, z) => !!(b.fach[Math.floor(s / 8)] || []).some(q => s >= q.s && s <= q.s + q.l) && !boden(b, s, x, t, z, -1);

  function neu(bahn, art) {
    const W = WAGEN[art], R = bahn.regeln, f = S.neuerRahmen(), G = bahn.g || G0, haft = W.haft * (bahn.haft || 1);
    const z = {
      modus: 'bahn', s: bahn.start, x: 0, h: 0, vs: 0, vx: 0, psi: 0, lenk: 0, tempo: 0, quer: 0, turbo: 0,
      P: [0, 0, 0], V: [0, 0, 0], zeit: 0, uhr: 0, kaputt: {}, punkt: -1, fallzeit: 0, ruhe: 0, sterne: bahn.sterne.map(() => false),
      gesammelt: 0, ladung: 0, zuendungen: 0, stuerze: 0, fertig: false, rutsch: 0, schutz: 0, drueber: false, luftzeit: 0, frei: false, ab: 0, hAlt: 0, wippen: bahn.wippen.map(w => ({ a: w.neigung, v: 0 })), brett: -1, platte: false, hP: 0, last: {}, fremd: null, blick: 0, rampe: null, f: f, art: art, bahn: bahn, ereignisse: []
    };
    const melde = (n, wert) => z.ereignisse.push({ n: n, wert: wert });

    function inWelt() {
      for (let k = 0; k < 3; k++) {
        z.P[k] = f.p[k] + f.r[k] * z.x + f.u[k] * z.h;
        z.V[k] = f.t[k] * z.vs + f.r[k] * z.vx;
      }
    }
    function abheben(hoch) {
      inWelt();
      for (let k = 0; k < 3; k++) z.V[k] += f.u[k] * hoch;
      z.modus = 'luft'; z.brett = -1; z.platte = false; z.luftzeit = 0; z.frei = false; z.ab = z.s; z.hAlt = z.h; z.blick = 0; z.rampe = null;
    }
    // Neben der Straße: Liegt eine andere darunter, fliegt der Wagen weiter, sonst ist es ein Sturz
    function verfehlt(grund) {
      if (z.modus === 'bahn') abheben(0);
      if (!flugziel(bahn, z.P, z.V, z.ab, true)) return fallen(grund);
      z.frei = true;
    }
    function aufsetzen(l) {
      const weit = l.s - z.ab, hinab = -z.V[1];
      z.s = l.s; S.rahmen(bahn, z.s, f);
      z.x = grenze(l.x, -f.breite / 2 + 0.4, f.breite / 2 - 0.4); z.h = 0; z.modus = 'bahn'; z.frei = z.drueber = false; z.ruhe = Math.max(z.ruhe, 0.6);
      const v = Math.hypot(mal(z.V, f.t), mal(z.V, f.r));
      z.vs = Math.max(mal(z.V, f.t), v * 0.55); z.vx = mal(z.V, f.r) * 0.45;      // der Wagen dreht sich in Fahrtrichtung
      z.psi = grenze(Math.atan2(z.vx, z.vs), -0.5, 0.5); z.tempo = z.vs; z.turbo = 1.1;   // Belohnung: Schub nach der Landung
      while (z.punkt + 1 < bahn.punkte.length && z.s > bahn.punkte[z.punkt + 1].s) z.punkt++;
      melde('landung', Math.min(16, hinab)); melde('abkuerzung', weit);
    }
    function fallen(grund) {
      if (z.modus === 'bahn') inWelt();
      if (grund === 'luecke' && bahn.sonder[f.i]) grund = 'loch';
      z.modus = 'fall'; z.brett = -1; z.platte = false; z.fallzeit = 0; z.frei = false; z.rampe = null; z.stuerze++;
      melde('sturz', grund);
    }
    function zurueckAufDieBahn() {
      z.s = z.punkt < 0 ? bahn.start : bahn.punkte[z.punkt].s;
      z.x = z.h = z.vx = z.psi = z.lenk = z.turbo = 0; z.last = {};
      z.vs = z.punkt < 0 ? 0 : 14;
      z.modus = 'bahn'; z.ruhe = 1; z.rutsch = 0; z.schutz = 2; z.drueber = false;
      S.rahmen(bahn, z.s, f); inWelt();
      z.uhr += 0.45 * (z.stuerze % 4);               // sonst trifft man nach jedem Neustart im selben Takt auf dieselbe Presse
      melde('weiter');
    }

    function aufDerBahn(dt, e) {
      let c = Math.cos(z.psi), q = Math.sin(z.psi);
      let vor = z.vs * c + z.vx * q, quer = -z.vs * q + z.vx * c;
      const schwung = z.turbo > 0 ? 38 : W.spitze;
      if (z.turbo > 0) { z.turbo -= dt; vor += (38 - vor) * Math.min(1, 7 * dt); }
      if (e.bremse) vor = vor > 0 ? Math.max(0, vor - 34 * dt) : Math.max(-7, vor - 12 * dt);
      else if (e.gas) vor += (vor < schwung ? W.kraft * (1 - Math.max(0, vor) / (schwung * 1.12)) : -(vor - schwung) * 0.5) * dt;
      else vor -= grenze(vor, -1, 1) * (3 + Math.abs(vor) * 0.12) * dt;
      quer *= Math.exp(-(z.rutsch > 0 ? Math.min(haft, 1.6) : haft) * dt);      // nach einem Schubs halten die Reifen kurz schlechter

      z.lenk += grenze(e.lenk - z.lenk, -7 * dt, 7 * dt);
      const wirkt = grenze(vor / 9, -1, 1);
      let dreh = z.lenk * W.lenk * wirkt;
      if (dreh * z.psi > 0) dreh *= Math.max(0, 1 - Math.abs(z.psi) / 0.95);      // niemand dreht aus Versehen um
      // Ohne Lenken richtet sich der Wagen nach der Bahn aus
      z.psi += (dreh - z.psi * W.ausrichten * (1 - Math.abs(z.lenk)) * Math.min(1, Math.abs(vor) / 6)) * dt;
      c = Math.cos(z.psi); q = Math.sin(z.psi);
      z.vs = vor * c - quer * q; z.vx = vor * q + quer * c;
      z.tempo = vor; z.quer = quer;

      // Schwerkraft entlang der Bahn (im Looping halbiert) und Fliehkraft in Kurven
      const imLoop = bahn.loop[f.i];
      z.vs -= G * (imLoop ? 0.5 : 0.8) * f.t[1] * dt;
      if (imLoop !== 2) z.vx -= G * 0.6 * f.r[1] * dt * Math.min(1, Math.abs(vor) / 6);
      const flieh = f.kg * z.vs * (imLoop ? 0 : 1 - R.folge);
      z.psi -= flieh * dt;
      z.vx -= flieh * z.vs * dt;
      // Wind drückt zur Seite, Förderbänder ziehen oder bremsen
      for (const q of bahn.zonen) if (z.s > q.s && z.s < q.s + q.l) {
        if (q.art === 'wind') { z.vx += q.kraft * dt; z.psi *= Math.exp(-0.3 * dt); }
        else if (z.x > q.von * f.breite / 2 && z.x < q.bis * f.breite / 2) z.vs += (q.kraft > 0 ? Math.max(0, 36 - z.vs) * 1.4 : -Math.max(0, z.vs - 13) * 1.3) * dt;
      }

      // Drehscheiben nehmen den Wagen mit, die Abschussrampe reißt ihn nach vorn
      for (const q of bahn.scheiben) { const d = z.s - q.s; if (d * d + z.x * z.x < q.r * q.r) { z.s -= q.tempo * z.x * dt; z.x += q.tempo * d * dt; z.psi += q.tempo * 0.3 * dt; } }
      for (const q of bahn.schuesse) if (z.s > q.s && z.s < q.s + q.l + 20 && z.vs > 1) { if (z.s < q.s + 3 && z.vs < 45) melde('schuss'); z.vs += Math.max(0, 54 - z.vs) * 5 * dt; z.turbo = 0; }
      z.s += z.vs * dt / Math.max(0.4, 1 - f.kg * z.x);
      z.x += z.vx * dt;
      if (z.s < 2) { z.s = 2; z.vs = Math.max(0, z.vs); }
      S.rahmen(bahn, z.s, f);

      // Sprungrampe: hebt den Wagen an und wirft ihn am Ende über den Rand hinaus
      const q0 = z.rampe; z.rampe = null; z.h = 0;
      for (const q of bahn.absprung) {
        const d = z.s - q.s;
        if (d < 0 || d > q.l + 2 || (!q0 && d > 2) || Math.abs(z.x - q.x) > q.b / 2 + 0.3) continue;
        z.h = q.hoch * Math.min(1, d / q.l);
        if (d >= q.l) {
          abheben(z.vs * q.hoch / q.l);
          for (let k = 0; k < 3; k++) z.V[k] += f.r[k] * z.vs * q.dreh;      // die Rampe zeigt schräg nach außen
          z.frei = true; melde('absprung'); return;
        }
        z.rampe = q;
      }
      if (q0 && !z.rampe) { z.h = q0.hoch * grenze((z.s - q0.s) / q0.l, 0, 1); return abheben(0); }
      const halb = f.breite / 2;
      if (bahn.rand[f.i]) { anschlag(halb); if (z.modus !== 'bahn') return; }
      if (bahn.sonder[f.i] || z.platte) {
        const p = boden(bahn, z.s, z.x, z.uhr, z, 0.3);
        if (p) {
          if (p.rinne) { anschlag(halb); if (z.modus !== 'bahn') return; }
          z.x += p.vx * dt; if (p.p && p.p.art === 'scholle') z.last[p.p.nr] = (z.last[p.p.nr] || 0) + dt;
          z.hP = z.platte ? z.hP + (p.h - z.hP) * Math.min(1, 25 * dt) : p.h; z.platte = true;
          z.h = z.hP; kippen(f, p.a, z.h); neigen(f, p.q, z.x, z.h); return;
        }
        if (z.platte) { z.platte = false; if (z.hP > 0.35 || bahn.luecke[f.i]) { z.h = z.hP; return abheben(0); } }
      }
      const i = brettBei(bahn, z.s), alt = z.brett;
      if (i >= 0) {
        const w = bahn.wippen[i], q = z.wippen[i], h = brettHoehe(w, q.a, z.s);
        if (Math.abs(z.x) > w.b / 2 + 0.25) { z.h = h; return abheben(0); }
        if (alt < 0) { z.brett = i; z.brettH = 0; if (h > 0.8) q.v = Math.max(q.v, 4); }      // steht das vordere Ende noch oben, drückt der Wagen es hinunter
        z.brettH = Math.abs(h - z.brettH) > 0.8 ? z.brettH + (h - z.brettH) * Math.min(1, 14 * dt) : h;
        z.h = z.brettH; kippen(f, q.a, z.h); return;
      }
      if (alt >= 0) {                                // vom Ende des Bretts: liegt es noch oben, geht es in die Luft
        const w = bahn.wippen[alt], q = z.wippen[alt], hinten = z.s > w.s + w.l / 2, h = brettHoehe(w, q.a, hinten ? w.s + w.l : w.s);
        z.brett = -1;
        if (h > 0.35) { z.h = h; kippen(f, q.a, h); return abheben(q.v * w.l / 2 * (hinten ? 1 : -1)); }
      }
      if (bahn.luecke[f.i]) return abheben(0);
      if (Math.abs(z.x) > halb + 0.25) return verfehlt('rand');
      const druck = G * f.u[1] + f.kn * z.vs * z.vs;
      if (imLoop === 1 && f.u[1] < 0.1 && druck < -3) return fallen('loop');
      if (!imLoop && druck < -7) abheben(0);
    }
    function anschlag(halb) {
      const m = halb - W.radius;
      if (Math.abs(z.x) <= m) return;
      const seite = Math.sign(z.x);
      if (z.rutsch > 0 && z.modus === 'bahn' && z.vx * seite > UEBER_PLANKE && !bahn.loop[f.i]) {      // kräftig geschubst: über die Leitplanke
        z.vx = seite * Math.max(6.5, z.vx * seite); z.drueber = true; melde('planke'); return abheben(4.5);
      }
      if (z.vx * seite > 3) melde('rand', Math.abs(z.vx));
      z.x = seite * m;
      if (z.vx * seite > 0) { z.vx *= -0.35; z.vs *= 0.985; }
      if (z.psi * seite > 0) z.psi *= 0.8;
    }

    function inDerLuft(dt, e) {
      z.luftzeit += dt;
      z.lenk += grenze(e.lenk - z.lenk, -7 * dt, 7 * dt);
      z.psi *= Math.exp(-1.5 * dt);
      z.V[1] -= G * dt;
      if (!z.frei) for (const q of bahn.zonen) if (q.art === 'wind' && z.s > q.s && z.s < q.s + q.l) for (let k = 0; k < 3; k++) z.V[k] += f.r[k] * q.kraft * dt;
      const von = z.P.slice();
      if (z.frei) {                                  // im freien Flug lenkt man quer zur Flugrichtung
        const l = Math.hypot(z.V[0], z.V[2]) || 1, a = -z.V[2] / l, b = z.V[0] / l;
        z.V[0] += a * z.lenk * 5 * dt; z.V[2] += b * z.lenk * 5 * dt;
        for (let k = 0; k < 3; k++) z.P[k] += z.V[k] * dt;
      } else for (let k = 0; k < 3; k++) { z.V[k] += f.r[k] * z.lenk * 9 * dt; z.P[k] += z.V[k] * dt; }
      const d = [0, 0, 0];
      if (z.frei) S.rahmen(bahn, z.s, f);
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 3; k++) d[k] = z.P[k] - f.p[k];
        z.s = grenze(z.s + mal(d, f.t), 2, bahn.laenge - 2);
        S.rahmen(bahn, z.s, f);
      }
      for (let k = 0; k < 3; k++) d[k] = z.P[k] - f.p[k];
      z.x = mal(d, f.r); z.h = mal(d, f.u);
      z.vs = mal(z.V, f.t); z.vx = mal(z.V, f.r); z.tempo = z.vs; z.quer = 0;
      if (z.frei) {
        const l = durchstoss(bahn, von, z.P, z.ab, 0);
        if (l) return aufsetzen(l);
        const eigene = z.h <= 0 && z.hAlt > 0 && !bahn.luecke[f.i] && Math.abs(z.x) < f.breite / 2 + 0.3;
        z.hAlt = z.h;
        if (!eigene) {
          z.blick -= dt;
          if (z.h < -0.3 && z.blick <= 0) { z.blick = 0.1; if (!flugziel(bahn, z.P, z.V, z.ab, true)) fallen('rand'); }
          // Der Wagen zeigt in Flugrichtung, nicht mehr entlang der alten Straße
          const l = Math.hypot(z.V[0], z.V[2]) || 1, n = Math.max(-0.25, z.V[1] / 70), c = Math.sqrt(1 - n * n), tx = z.V[0] / l, tz = z.V[2] / l;
          f.t = [tx * c, n, tz * c]; f.r = [-tz, 0, tx]; f.u = [-tx * n, c, -tz * n]; z.tempo = z.vs = l; z.vx = 0;
          return;
        }
        z.frei = false;
      }
      const halb = f.breite / 2;
      if (bahn.rand[f.i] && !z.drueber && !bahn.luecke[f.i] && z.h < 4 && Math.abs(z.x) > halb - W.radius && Math.abs(z.x) < halb + 1) {
        anschlag(halb);
        const v = mal(z.V, f.u), h = z.h;
        inWelt();
        for (let k = 0; k < 3; k++) z.V[k] += f.u[k] * v;
        z.h = h;
      }
      const i = brettBei(bahn, z.s);
      if (i >= 0) {
        const w = bahn.wippen[i], q = z.wippen[i], h = brettHoehe(w, q.a, z.s);
        if (z.h <= h && z.h > h - 1.8 && Math.abs(z.x) < w.b / 2 + 0.3) {
          melde('landung', Math.min(12, Math.max(3, -mal(z.V, f.u)))); z.modus = 'bahn'; z.brett = i; z.h = z.brettH = h; z.drueber = false; kippen(f, q.a, h); return;
        }
      }
      const p = bahn.sonder[f.i] ? boden(bahn, z.s, z.x, z.uhr, z, 0.3) : null;
      if (p && z.h <= p.h && z.h > p.h - 1.8) {
        const hinab = -mal(z.V, f.u); if (hinab > 2.5) melde('landung', Math.min(12, hinab));
        z.modus = 'bahn'; z.platte = true; z.h = z.hP = p.h; z.drueber = false; kippen(f, p.a, p.h); neigen(f, p.q, z.x, p.h); return;
      }
      if (bahn.luecke[f.i]) { if (z.h < (bahn.sonder[f.i] ? -5 : -9)) verfehlt('luecke'); return; }
      if (z.h > 0) return;
      const hinab = mal(z.V, f.u);
      if (z.h > -1.8 && Math.abs(z.x) < halb + 0.3) {
        z.h = 0; z.modus = 'bahn'; z.drueber = false;
        if (hinab < -2.5) melde('landung', -hinab);
      } else verfehlt(Math.abs(z.x) > halb ? 'rand' : 'luecke');
    }

    // Die Bretter kippen dorthin, wo das Gewicht steht. Ohne Fahrzeug legt sich das vordere Ende wieder hin.
    function wippen(dt) {
      for (let i = 0; i < bahn.wippen.length; i++) {
        const w = bahn.wippen[i], q = z.wippen[i]; let last = 0, da = false;
        if (Math.abs(z.s - w.s) > 400) { q.a = w.neigung; q.v = 0; continue; }
        for (const e of [z, z.fremd]) if (e && e.modus === 'bahn' && e.s >= w.s && e.s <= w.s + w.l) { const d = (e.s - w.s) / w.l * 2 - 1; da = true; last += d + Math.sign(d) * 0.3; }
        q.v += (da ? -last * 5.5 : 1.8) * dt; q.a += q.v * dt;
        if (Math.abs(q.a) > w.neigung) {
          q.a = Math.sign(q.a) * w.neigung;
          if (q.v * q.a > 0) { if (Math.abs(q.v) > 0.35 && z.brett === i) melde('wippe', Math.abs(q.v)); q.v *= -0.15; }
        }
      }
    }
    // Wand mit Loch: hindurch gibt es Schub, daneben geht es zurück zum Kontrollpunkt. Am Lochrand rutscht man noch hinein.
    function zielwand(vorher) {
      for (const q of bahn.ziele) {
        if (vorher >= q.s || z.s < q.s || z.modus === 'fall' || z.frei) continue;
        const dx = z.x - q.x - wandOrt(q, z.uhr), dh = z.h + 0.8 - q.h, e = Math.hypot(dx, dh / 1.15);
        if (e < q.r + (R.nach || 0)) {
          if (e > q.r - 0.9) { const m = (e - q.r + 0.9) / e; for (let k = 0; k < 3; k++) { z.P[k] -= f.r[k] * dx * m; z.V[k] = z.V[k] * 0.85 - f.r[k] * Math.sign(dx) * 2; } melde('rand', 4); }
          const mehr = Math.max(0, 32 - z.vs); for (let k = 0; k < 3; k++) z.V[k] += f.t[k] * mehr;      // Schub: Wer trifft, kommt auch drüben an
          z.V[1] = Math.max(z.V[1], -1); z.turbo = 1.1; melde('treffer');
        } else {
          for (let k = 0; k < 3; k++) { z.P[k] -= f.t[k] * 1.6; z.V[k] -= f.t[k] * z.vs * 1.25; }
          z.V[1] = Math.max(2, z.V[1]); melde('hammer', 8); fallen('ziel');
        }
        return;
      }
    }
    function hindernisse() {
      if (z.ruhe > 0) return;
      for (let i = 0; i < bahn.hammer.length; i++) {
        const h = bahn.hammer[i];
        if (Math.abs(h.s - z.s) > 14 + (h.l || 0) / 2 || z.kaputt[i]) continue;
        if (h.art === 'laser') {
          const halb = f.breite / 2;
          if (Math.abs(h.s - z.s) < 0.9 && z.h < 2 && z.x > h.von * halb && z.x < h.bis * halb && koepfe(h, z.uhr)[0].an) {
            bremsen(0.4); z.ruhe = 0.8; melde('zapp'); return;
          }
          continue;
        }
        if (h.art === 'schlag') {
          if (Math.hypot(h.s - z.s, h.x - z.x) < h.r + 0.6 && z.h < 4 && koepfe(h, z.uhr)[0].an) { bremsen(0.45); z.ruhe = 1; melde('schlag'); return; }
          continue;
        }
        const treffer = koepfe(h, z.uhr), fest = h.art === 'stein', prall = h.art === 'bumper';
        if (h.art === 'dreh') treffer.push({ s: h.s, x: h.x, h: 1, vs: 0, vx: 0, r: 0.7, mast: true });
        for (const k of treffer) {
          if (k.h - 1.4 > z.h + 1.6 || z.h > k.h + 1.6) continue;
          let ds = z.s - k.s, dx = z.x - k.x;
          const a = Math.hypot(ds, dx) || 0.01;
          if (a > k.r + W.radius) continue;
          if (h.art === 'kiste') { z.kaputt[i] = true; bremsen(0.88); melde('platz', i); return; }
          if (h.art === 'geist') { bremsen(0.5); z.ruhe = 0.9; melde('geist'); return; }
          ds /= a; dx /= a;
          const auf = (z.vs - k.vs) * ds + (z.vx - k.vx) * dx;      // Tempo aufeinander zu ist negativ
          const sanft = fest || k.mast, wucht = prall ? 8.5 : sanft ? Math.max(4, -auf * 0.4) : Math.max(R.stoss, Math.min(R.stoss * 1.5, -auf * 0.6));
          const vn = z.vs * ds + z.vx * dx;
          z.vs += ds * (wucht - vn); z.vx += dx * (wucht - vn);
          z.ruhe = 0.45; z.turbo = 0;
          if (prall) z.prall = { i: i };
          melde(prall ? 'prall' : 'hammer', wucht);
          if (z.modus === 'bahn') abheben(sanft ? 1.5 : prall ? 2.5 : 5);
          return;
        }
      }
    }
    function bremsen(rest) {
      z.vs *= rest; z.vx *= rest; if (rest < 0.8) z.turbo = 0;
      if (z.modus === 'luft') for (let k = 0; k < 3; k++) z.V[k] *= rest;
    }
    // e: { gas, bremse, lenk -1..1 }
    function schritt(dt, e) {
      z.uhr += dt;                                   // Hämmer laufen immer weiter
      if (z.ruhe > 0) z.ruhe -= dt;
      if (z.rutsch > 0) z.rutsch -= dt;
      if (z.schutz > 0) z.schutz -= dt;
      wippen(dt); const vorher = z.s;
      if (z.modus === 'fall') {
        z.fallzeit += dt;
        z.V[1] -= G * 1.2 * dt;
        for (let k = 0; k < 3; k++) z.P[k] += z.V[k] * dt;
        if (z.fallzeit > 0.85) zurueckAufDieBahn();
      } else if (z.modus === 'bahn') { aufDerBahn(dt, e); if (z.modus === 'bahn') inWelt(); } else inDerLuft(dt, e);
      if (bahn.ziele.length) zielwand(vorher);
      if (z.fertig) return;
      z.zeit += dt;
      if (z.modus === 'fall') return;
      hindernisse();
      // Selbst gezündeter Turbo: erst mit voller Anzeige, nur auf der Straße
      if (e.turbo && z.ladung >= VOLL && z.modus === 'bahn') { z.ladung = 0; z.zuendungen++; z.turbo = ZUEND; melde('zuend'); }
      for (const p of bahn.schub) {
        if (z.modus === 'bahn' && z.turbo < 0.6 && z.s > p.s && z.s < p.s + p.l && Math.abs(z.x - p.x) < p.b / 2 + 0.5 && z.vs > 0) {
          if (z.turbo <= 0) melde('turbo');
          z.turbo = 1.1;
        }
      }
      bahn.sterne.forEach((o, i) => {
        if (z.sterne[i] || Math.abs(o.s - z.s) > 2 || Math.abs(o.x - z.x) > 2.5 || Math.abs(o.h - 1.2 - z.h) > 4) return;
        z.sterne[i] = true; z.gesammelt++; melde('stern', i);
        if (z.ladung < VOLL && ++z.ladung === VOLL) melde('voll');
      });
      while (z.punkt + 1 < bahn.punkte.length && z.modus === 'bahn' && z.s > bahn.punkte[z.punkt + 1].s) { z.punkt++; melde('punkt', z.punkt); }
      if (z.s > bahn.ziel && z.modus === 'bahn') { z.fertig = true; melde('ziel'); }
    }
    S.rahmen(bahn, z.s, f); inWelt();
    z.schritt = schritt;
    // Schubs vom anderen Fahrzeug: dvs entlang der Bahn, dvx quer, opfer: wurde geschubst und rutscht
    z.schubs = (dvs, dvx, wucht, opfer) => {
      if (z.modus === 'fall' || z.frei || z.fertig) return false;
      z.vs += dvs; z.vx += dvx;
      if (z.modus === 'luft') for (let k = 0; k < 3; k++) z.V[k] += f.t[k] * dvs + f.r[k] * dvx;
      if (opfer) z.rutsch = 0.9; else z.psi *= 0.3;      // Wer schubst, fängt sich in Fahrtrichtung
      if (dvs < -3) z.turbo = 0;
      melde('schubs', wucht);
      return true;
    };
    z.stelle = x => { z.x = x; inWelt(); };         // Startplatz nebeneinander
    return z;
  }

  w.Fahrt = { VOLL: VOLL, neu: neu, koepfe: koepfe, flugziel: flugziel, beruehrung: beruehrung, aufprall: aufprall, trennen: trennen, aufWippe: aufWippe, brettHoehe: brettHoehe, wandOrt: wandOrt, boden: boden, loch: loch, woge: woge, tuerAuf: tuerAuf, plattenX: plattenX, wegDa: wegDa, WEG_AB: WEG_AB, einsinken: einsinken, nahAm: nahAm, WAGEN: WAGEN };
})(typeof window === 'undefined' ? globalThis : window);
