// Geräusche im Gerät selbst erzeugt: Hufe, Flügel, Wind. Die Musik sind eigene Aufnahmen gemeinfreier Stücke (Ordner musik). Beginnt erst nach der ersten Berührung (iOS).
(function (w) {
  'use strict';
  let k = null, aus = null, hall = null, rausch = null, wind = null, uhr = null, altPh = 0;
  function wecken() {
    if (!k) {
      const AC = w.AudioContext || w.webkitAudioContext; if (!AC) return; try { k = new AC(); } catch (e) { return; }
      const d = k.createDynamicsCompressor(); d.connect(k.destination); aus = k.createGain(); aus.gain.value = .75; aus.connect(d);
      rausch = k.createBuffer(1, k.sampleRate, k.sampleRate); const f = rausch.getChannelData(0); for (let i = 0; i < f.length; i++) f[i] = Math.random() * 2 - 1;
      const n = Math.floor(k.sampleRate * 2.4), b = k.createBuffer(2, n, k.sampleRate); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * .5; }
      const h = k.createConvolver(); h.buffer = b; hall = k.createGain(); hall.gain.value = .55; hall.connect(h); h.connect(aus);
      const q = k.createBufferSource(), wb = k.createBiquadFilter(), wg = k.createGain(); q.buffer = rausch; q.loop = true; wb.type = 'bandpass'; wb.Q.value = .8; wb.frequency.value = 300; wg.gain.value = .012; q.connect(wb); wb.connect(wg); wg.connect(aus); q.start(); wind = { b: wb, g: wg };
      musikWeg(); uhr = setInterval(musik, 180);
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
  // ---------- Musik: fünf fertige Aufnahmen (Ordner musik/), je Land eine, dazu eine für den Stall. Immer nur eine ist entpackt im Speicher ----------
  const N = m => 440 * Math.pow(2, (m - 69) / 12), STUECKE = { tal: ['gruenes-tal', 'Danny Boy'], nord: ['nordlichtland', 'Gymnopédie Nr. 1'], hoehle: ['kristallhoehle', 'Clair de lune'], kueste: ['abendkueste', 'Der Schwan'], stall: ['stall', 'Guten Abend, gut’ Nacht'] };
  const LAUT = .45, PAUSE = 4, geladen = {}, stelle = {};
  let an = true, land_ = 'tal', imStall = true, mus = null, spielt = null, holt = null, naechster = 0, fehlversuch = 0;
  const soll = () => imStall ? 'stall' : land_;
  const holen = n => geladen[n] || (geladen[n] = fetch('musik/' + STUECKE[n][0] + '.mp3?v=202701011427').then(a => { if (!a.ok) throw new Error(a.status); return a.arrayBuffer(); }).catch(e => { delete geladen[n]; throw e; }));
  // Läuft alle 180 ms: blendet ein falsches Stück aus und startet das richtige dort, wo es zuletzt aufgehört hat
  function musik() {
    if (!k || k.state !== 'running') return; const n = soll(), t = k.currentTime;
    if (spielt && (!an || spielt.n !== n)) { weg(); naechster = t + .9; }
    if (!an || spielt || holt === n || t < naechster || t < fehlversuch) return;
    holt = n; holen(n).then(b => new Promise((g, f) => k.decodeAudioData(b.slice(0), g, f))).then(b => { if (holt !== n) return; holt = null; if (an && soll() === n) start(n, b); }).catch(() => { if (holt === n) holt = null; fehlversuch = k.currentTime + 8; });
  }
  function start(n, b) {
    const q = k.createBufferSource(), g = k.createGain(), t = k.currentTime + .05, ab = stelle[n] || 0; q.buffer = b; q.connect(g); g.connect(mus); g.gain.setValueAtTime(ab ? 0 : 1, t); if (ab) g.gain.linearRampToValueAtTime(1, t + 1.6);
    const s = spielt = { n, q, g, t, ab }; q.onended = () => { q.disconnect(); g.disconnect(); if (spielt === s) { spielt = null; stelle[n] = 0; naechster = k.currentTime + PAUSE; } }; q.start(t, ab); if (n === 'stall') holen(land_).catch(() => {}); // das Stück fürs Land schon bereitlegen
  }
  function weg() { const s = spielt, t = k.currentTime, da = s.ab + t - s.t; spielt = null; stelle[s.n] = da < s.q.buffer.duration - 12 ? Math.max(0, da) : 0; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, .25); s.q.stop(t + 1.4); }
  function musikAn(v) { an = v; if (mus) { mus.gain.cancelScheduledValues(k.currentTime); mus.gain.setTargetAtTime(LAUT, k.currentTime, .25); } musik(); }
  // Für die Klangkristalle wird die Musik ganz leise
  function leiser(v) { if (mus) mus.gain.setTargetAtTime(v ? .04 : LAUT, k.currentTime, .4); }
  function land(n) { land_ = STUECKE[n] ? n : 'tal'; musik(); }
  function stall(v) { imStall = v; musik(); }
  function musikWeg() { mus = k.createGain(); mus.gain.value = LAUT; mus.connect(aus); }
  const huf = (laut, weich) => { ton(115 + Math.random() * 25, 48, .10, laut, 'sine'); hauch(weich ? 420 : 900, 260, .06, laut * .5, .8); };
  let schlagUhr = 0;
  function ritt(ph, tempo, luft, schlaegt, nass, dt, stein) {
    if (!k) return; const t = k.currentTime; wind.g.gain.setTargetAtTime(.010 + Math.min(.09, tempo * tempo / 2600) + (luft ? .03 : 0), t, .2); wind.b.frequency.setTargetAtTime(260 + tempo * 34, t, .2);
    if (!luft && tempo > .4) { const l = tempo < 2.6 ? [0, .25, .5, .75] : tempo < 6.4 ? [0, .5] : [0, .12, .42, .56]; for (const p of l) if ((altPh <= p && ph > p) || (ph < altPh && (p > altPh || p < ph))) { if (nass) hauch(1400, 500, .16, .07); else huf(.10 + Math.min(.16, tempo * .012), !stein); } } altPh = ph;
    if (land_ === 'hoehle' && Math.random() < dt * .55) { const f = 900 + Math.random() * 900; ton(f, f * 1.5, .09, .03 + Math.random() * .03, 'sine', 0, true); }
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
    klang: i => { const m = [62, 66, 69, 71, 74, 78][i]; for (const [h, l, d] of [[1, .15, 2.2], [2.0, .05, 1.5], [2.76, .035, .8], [5.4, .015, .35]]) ton(N(m) * h, N(m) * h, d, l, 'sine', 0, true); }, falsch: () => { ton(150, 110, .5, .14, 'triangle', 0, true); ton(158, 116, .5, .10, 'triangle', 0, true); }, hoerzu: () => hauch(900, 2600, .5, .03, 2), melodieFertig: () => folge([74, 78, 81, 86], .09, 1.1, .08),
    dreht: () => { ton(320 + Math.random() * 40, 300, .07, .035, 'triangle'); hauch(1400, 900, .06, .03, 2); }, trifft: n => folge([66 + n * 2, 73 + n * 2, 78 + n * 2, 85 + n * 2], .06, 1.5, .09), abfahrt: () => { hauch(300, 1400, .9, .14, .8); folge([74, 74], .16, .5, .08); }, gleis: () => { hauch(2100, 700, .05, .10, 1.6); ton(130, 70, .06, .12, 'triangle'); }, fang: d => { const m = [74, 76, 78, 81, 83, 86, 88][d.i % 7] + (d.seite ? 0 : 5); ton(N(m), N(m), .8, .085, 'triangle', 0, true); ton(N(m + 12), N(m + 12), .5, .03, 'sine', 0, true); },
    welleLos: () => { hauch(200, 1500, 1.6, .28, .5); folge([69, 76, 81], .08, .9, .08); }, muschel: m => { const t = [74, 76, 79, 81, 84, 86, 88][m.i % 7]; ton(N(t), N(t), .8, .09, 'triangle', 0, true); ton(N(t + 7), N(t + 7), .6, .04, 'sine', 0, true); }, laterne: () => { hauch(500, 2400, .5, .16, .8); folge([69, 73, 76, 81], .07, 1.2, .08); }, kind: () => ton(1250 + Math.random() * 300, 1700, .09, .035, 'sine', 0, true), imMeer: () => { hauch(1800, 500, .3, .13, .8); folge([79, 84], .08, .7, .07); },
    striegel: () => hauch(2600, 1500, .16, .05, .9), tunnel: () => hauch(160, 700, 1.1, .3, .6), beginn: () => folge([62, 69, 74], .13, 1, .1), geschafft: () => folge([62, 69, 74, 77, 81, 86], .12, 1.8, .11), verloren: () => folge([65, 62, 57], .2, 1, .08), stoss: () => ton(120, 50, .16, .25), frei: () => folge([86, 90, 93, 98], .08, 1.4, .06)
  };
  w.Klang = { wecken, leiser, ritt, land, stall, musikAn, hoert: () => ({ an, stueck: spielt && STUECKE[spielt.n][1], ort: soll(), ab: spielt && spielt.ab, zeit: k && k.currentTime, geht: k && k.state }), still: () => { if (wind) wind.g.gain.setTargetAtTime(.010, k.currentTime, .3); }, spiel: (n, v) => { if (k && TOENE[n]) TOENE[n](v); }, halt: () => { if (k && k.state === 'running') k.suspend(); } };
})(window);
