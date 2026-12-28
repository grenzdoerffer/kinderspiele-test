// Alle Töne im Gerät selbst erzeugt: Hufe, Flügel, Wind, Musik aus gemeinfreien Stücken (musik.js). Beginnt erst nach der ersten Berührung (iOS).
(function (w) {
  'use strict';
  let k = null, aus = null, hall = null, rausch = null, wind = null, uhr = null, naechster = 0, altPh = 0;
  function wecken() {
    if (!k) {
      const AC = w.AudioContext || w.webkitAudioContext; if (!AC) return; try { k = new AC(); } catch (e) { return; }
      const d = k.createDynamicsCompressor(); d.connect(k.destination); aus = k.createGain(); aus.gain.value = .75; aus.connect(d);
      rausch = k.createBuffer(1, k.sampleRate, k.sampleRate); const f = rausch.getChannelData(0); for (let i = 0; i < f.length; i++) f[i] = Math.random() * 2 - 1;
      const n = Math.floor(k.sampleRate * 2.4), b = k.createBuffer(2, n, k.sampleRate); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * .5; }
      const h = k.createConvolver(); h.buffer = b; hall = k.createGain(); hall.gain.value = .55; hall.connect(h); h.connect(aus);
      const q = k.createBufferSource(), wb = k.createBiquadFilter(), wg = k.createGain(); q.buffer = rausch; q.loop = true; wb.type = 'bandpass'; wb.Q.value = .8; wb.frequency.value = 300; wg.gain.value = .012; q.connect(wb); wb.connect(wg); wg.connect(aus); q.start(); wind = { b: wb, g: wg };
      musikWeg(); proben(); uhr = setInterval(musik, 180);
    }
    if (k.state !== 'running') { const p = k.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  function ton(hz, bis, dauer, laut, form, start, mitHall) {
    if (!k) return; const t = Math.max(k.currentTime, start || 0), o = k.createOscillator(), g = k.createGain(); o.type = form || 'sine'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); o.connect(g); g.connect(aus); if (mitHall) g.connect(hall); o.start(t); o.stop(t + dauer + .02);
  }
  function hauch(von, bis, dauer, laut, spitz) {
    if (!k) return; const t = k.currentTime, q = k.createBufferSource(), b = k.createBiquadFilter(), g = k.createGain(); q.buffer = rausch; q.loop = true; b.type = 'bandpass'; b.Q.value = spitz || 1; b.frequency.setValueAtTime(von, t); b.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + Math.min(.05, dauer * .3)); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); q.connect(b); b.connect(g); g.connect(aus); q.start(t, Math.random() * .7); q.stop(t + dauer + .02);
  }
  // ---------- Musik: gemeinfreie Klavierstücke auf dem Flügel, dazu leise Streicher und Harfe ----------
  const N = m => 440 * Math.pow(2, (m - 69) / 12), STUECKE = w.FantasieMusik || [], PROBEN = { C3: 48, Ds3: 51, Fs3: 54, A3: 57, C4: 60, Ds4: 63, Fs4: 66, A4: 69, C5: 72 }, probe = {}, FOLGE = { tal: ['melodie', 'die-gedanken', 'menuett', 'epistel-72', 'praeludium'], nord: ['fuer-elise', 'der-mond', 'praeludium', 'melodie'] };
  let an = true, land_ = 'tal', platz = 0, stueck = null, start = 0, zeiger = null, mus = null, bereit = false, leise = 1;
  function proben() { const l = Object.keys(PROBEN); Promise.all(l.map(n => fetch('../../../klang/klavier/' + n + '.mp3').then(a => a.arrayBuffer()).then(b => new Promise((g, f) => k.decodeAudioData(b, g, f))).then(b => { probe[PROBEN[n]] = b; }))).then(() => { bereit = true; naechster = k.currentTime + .8; }).catch(() => { bereit = false; }); }
  function taste(m, t, dauer, laut) { // Flügelton mit Pedal: klingt nach dem Loslassen lange nach
    let b = 48; for (const n in PROBEN) if (Math.abs(PROBEN[n] - m) < Math.abs(b - m)) b = PROBEN[n]; const q = k.createBufferSource(), g = k.createGain(), f = k.createBiquadFilter(), bis = t + dauer; q.buffer = probe[b]; q.playbackRate.value = Math.pow(2, (m - b) / 12); f.type = 'lowpass'; f.frequency.value = 1500 + laut * 5200; g.gain.setValueAtTime(laut, t); g.gain.setValueAtTime(laut, bis); g.gain.setTargetAtTime(0, bis, .38); q.connect(f); f.connect(g); g.connect(mus); q.start(t); q.stop(bis + 2.2);
  }
  function streicher(nrs, t, d) { for (const m of nrs) for (const v of [-6, 5]) { const o = k.createOscillator(), g = k.createGain(), f = k.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = N(m + 12); o.detune.value = v; f.type = 'lowpass'; f.frequency.value = land_ === 'nord' ? 620 : 820; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.0085, t + Math.min(1.1, d * .5)); g.gain.setValueAtTime(.0085, t + d); g.gain.linearRampToValueAtTime(0, t + d + 1.3); o.connect(f); f.connect(g); g.connect(mus); o.start(t); o.stop(t + d + 1.4); } }
  function zupf(m, t, laut) { for (const [h, l, d] of land_ === 'nord' ? [[1, 1, 2.6], [4, .22, .9]] : [[1, 1, 1.8], [2, .32, 1.0]]) { const o = k.createOscillator(), g = k.createGain(); o.type = 'sine'; o.frequency.value = N(m) * h; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut * l, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(mus); o.start(t); o.stop(t + d + .02); } }
  function musik() {
    if (!k || k.state !== 'running' || !bereit || !an || !STUECKE.length) return; const jetzt = k.currentTime;
    if (!stueck) { if (jetzt < naechster) return; const l = FOLGE[land_]; stueck = STUECKE.find(q => q.id === l[platz % l.length]); platz++; start = jetzt + .25; zeiger = { m: 0, h: 0, a: 0, z: 0 }; }
    const S = stueck.schlag, bis = jetzt + .9, wann = b => start + b * S;
    for (; zeiger.m < stueck.m.length && wann(stueck.m[zeiger.m][0]) < bis; zeiger.m++) { const [b, m, d] = stueck.m[zeiger.m], t = wann(b), betont = b % 1 === 0; if (t < jetzt - .05) continue; taste(m, t + Math.random() * .008, d * S + .25, (betont ? .62 : .52) + Math.random() * .05);
      // Verzierung: leise Oktave wie ein Echo, auf langen Tönen ein kleiner Harfenlauf
      if (d >= .5) zupf(m + 12, t + S * .5, .016); if (d >= 2) { const a = stueck.a.filter(q => q[0] <= b + .01).pop(); if (a) a[1].forEach((n, i) => [0, 12].forEach((o, j) => zupf(n + 24 + o, t + S * (.5 + (i + j * a[1].length) * .25), .013))); } }
    for (; zeiger.h < stueck.h.length && wann(stueck.h[zeiger.h][0]) < bis; zeiger.h++) { const [b, nrs, d, l] = stueck.h[zeiger.h], t = wann(b); if (t < jetzt - .05) continue; nrs.forEach((m, i) => taste(m, t + i * .012, d * S + .2, .30 * l + .05)); }
    for (; zeiger.a < stueck.a.length && wann(stueck.a[zeiger.a][0]) < bis; zeiger.a++) { const [b, nrs, d] = stueck.a[zeiger.a], t = wann(b); if (t >= jetzt - .05) streicher(nrs, t, d * S); }
    if (jetzt > wann(stueck.ende) + 3.5) { stueck = null; naechster = jetzt + 1.5; }
  }
  function musikAn(v) { an = v; if (mus) { mus.gain.cancelScheduledValues(k.currentTime); mus.gain.setTargetAtTime(v ? .62 : 0, k.currentTime, .25); } if (!v) { stueck = null; if (k) naechster = k.currentTime + 1.2; } }
  function land(n) { if (n === land_) return; land_ = n; platz = 0; stueck = null; if (k) { const t = k.currentTime; naechster = t + 2.6; if (mus && an) { const alt = mus; alt.gain.setTargetAtTime(0, t, .3); musikWeg(); mus.gain.value = .62; } } }
  function musikWeg() { mus = k.createGain(); mus.gain.value = an ? .62 : 0; mus.connect(aus); const h = k.createGain(); h.gain.value = .55; mus.connect(h); h.connect(hall); }
  const huf = (laut, weich) => { ton(115 + Math.random() * 25, 48, .10, laut, 'sine'); hauch(weich ? 420 : 900, 260, .06, laut * .5, .8); };
  let schlagUhr = 0;
  function ritt(ph, tempo, luft, schlaegt, nass, dt, stein) {
    if (!k) return; const t = k.currentTime; wind.g.gain.setTargetAtTime(.010 + Math.min(.09, tempo * tempo / 2600) + (luft ? .03 : 0), t, .2); wind.b.frequency.setTargetAtTime(260 + tempo * 34, t, .2);
    if (!luft && tempo > .4) { const l = tempo < 2.6 ? [0, .25, .5, .75] : tempo < 6.4 ? [0, .5] : [0, .12, .42, .56]; for (const p of l) if ((altPh <= p && ph > p) || (ph < altPh && (p > altPh || p < ph))) { if (nass) hauch(1400, 500, .16, .07); else huf(.10 + Math.min(.16, tempo * .012), !stein); } } altPh = ph;
    if (schlaegt) { schlagUhr -= dt; if (schlagUhr <= 0) { schlagUhr = .66; hauch(180, 620, .34, .26, .7); } } else schlagUhr = 0;
  }
  const folge = (l, ab, d, laut) => l.forEach((m, i) => ton(N(m), N(m), d, laut, 'triangle', k.currentTime + i * ab, true));
  const TOENE = {
    tipp: () => ton(520, 560, .07, .06, 'triangle'), wahl: () => folge([74, 81], .06, .5, .06), absprung: () => hauch(300, 900, .22, .12), landung: v => { huf(Math.min(.4, .12 + v * .03)); }, platsch: () => { hauch(2200, 350, .5, .3, .6); },
    kristall: () => folge([81, 86, 88, 93], .07, .9, .075), sauber: () => folge([74, 81], .08, .6, .08), gerissen: () => { ton(170, 60, .22, .3, 'triangle'); hauch(700, 200, .3, .22); }, ring: n => folge([69 + n, 76 + n, 81 + n], .06, .9, .08), rune: n => { const m = [62, 65, 69, 72, 74, 77][(n - 1) % 6]; ton(N(m), N(m), 2.2, .12, 'sine', 0, true); ton(N(m + 12), N(m + 12), 1.6, .06, 'triangle', 0, true); },
    perle: v => { const m = [74, 76, 79, 81, 84, 86, 88, 91][Math.floor(v * 40) % 8]; ton(N(m), N(m), .7, .055, 'triangle', 0, true); }, figur: () => folge([69, 74, 78], .09, .8, .07), figurFertig: () => folge([74, 78, 81, 86, 90], .08, 1.4, .09), figurNochmal: () => folge([74, 71, 69], .14, .6, .06), band: n => folge([67 + n, 74 + n, 79 + n, 83 + n], .07, 1.6, .085),
    schmilzt: () => { hauch(3200, 1700, .3, .05, 1.2); ton(N(86 + Math.random() * 8), N(80), .22, .018, 'sine', 0, true); }, eisBricht: () => { hauch(5200, 900, .4, .2, .7); folge([88, 83, 91, 95], .05, .9, .06); }, verliert: () => { ton(210, 80, .2, .22, 'triangle'); hauch(900, 260, .25, .14); }, holt: () => folge([79, 86], .07, .5, .08),
    kaut: () => { for (let i = 0; i < 3; i++) hauch(1500 + i * 260, 600, .07, .12, 1.4); ton(150, 90, .06, .08, 'triangle'); },
    ruft: () => { if (!k) return; for (let i = 0; i < 7; i++) ton(980 - i * 62 + (i % 2) * 110, 900 - i * 66, .12, .055 - i * .005, 'sawtooth', k.currentTime + i * .085, true); }, gefunden: () => { TOENE.ruft(); folge([74, 78, 81, 86], .12, 1.2, .08); },
    striegel: () => hauch(2600, 1500, .16, .05, .9), tunnel: () => hauch(160, 700, 1.1, .3, .6), beginn: () => folge([62, 69, 74], .13, 1, .1), geschafft: () => folge([62, 69, 74, 77, 81, 86], .12, 1.8, .11), verloren: () => folge([65, 62, 57], .2, 1, .08), stoss: () => ton(120, 50, .16, .25), frei: () => folge([86, 90, 93, 98], .08, 1.4, .06)
  };
  w.Klang = { wecken, ritt, land, musikAn, hoert: () => ({ an, bereit, stueck: stueck && stueck.name, zeit: k && k.currentTime, geht: k && k.state }), still: () => { if (wind) wind.g.gain.setTargetAtTime(.010, k.currentTime, .3); }, spiel: (n, v) => { if (k && TOENE[n]) TOENE[n](v); }, halt: () => { if (k && k.state === 'running') k.suspend(); } };
})(window);
