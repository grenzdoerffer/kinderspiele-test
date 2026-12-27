// Begleitung für das Rhythmusspiel: Akkorde (linke Hand), Bass und Schlagzeug,
// alles aus den Liederdaten erzeugt (lieder.js, Feld "begleitung") und selbst
// synthetisiert (kein fremdes Klangmaterial). Die Zeiten laufen über die Audio-Uhr.
const Begleitung = (function () {
  'use strict';

  // ---------- Akkorde lesen ----------
  const GRUND = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 10 };

  // "C", "Am", "G7", "F#m", "Bb" -> { wurzel (0-11), intervalle }
  function akkordLesen(name) {
    const m = /^([CDEFGAHB])(#|b)?(m)?(7)?$/.exec(name);
    if (!m) throw new Error('Unbekannter Akkord: ' + name);
    const wurzel = (GRUND[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
    const iv = [0, m[3] ? 3 : 4, 7];
    if (m[4]) iv.push(10);
    return { wurzel: wurzel, intervalle: iv };
  }

  // "C:4 G7:2 ..." -> Liste mit Startschlag und Länge in Schlägen
  function akkordeLesen(text) {
    let schlag = 0;
    return text.trim().split(/\s+/).map(function (teil) {
      const p = teil.split(':');
      const a = akkordLesen(p[0]);
      const dauer = parseFloat(p[1]);
      const r = { name: p[0], wurzel: a.wurzel, intervalle: a.intervalle, schlag: schlag, dauer: dauer };
      schlag += dauer;
      return r;
    });
  }

  // Töne als Klavier-Halbtonnummer (C4 = 60). Linke Hand eng zwischen C3 und H3,
  // damit die Melodie (ab C4) klar darüber bleibt.
  function klavierToene(a) {
    return a.intervalle.map(function (i) {
      const pc = (a.wurzel + i) % 12;
      return 48 + ((pc - 48) % 12 + 12) % 12;
    });
  }
  // Bass zwischen D2 und C3 (klingt auch auf kleinen Lautsprechern).
  function bassTon(a, quinte) {
    const pc = (a.wurzel + (quinte ? 7 : 0)) % 12;
    return 38 + ((pc - 38) % 12 + 12) % 12;
  }

  // ---------- Stile: aus Akkorden werden Ereignisse ----------
  // Ereignis: { s: Schlag, art, nr / nrs: Töne, d: Dauer in Schlägen, l: Lautstärke 0..1 }
  const STILE = {
    // Ode an die Freude: ruhig und feierlich
    feierlich: function (a, b, p, erster, ev) {
      const rest = a.schlag + a.dauer - b;
      if (erster) {
        ev.push({ s: b, art: 'akkord', nrs: klavierToene(a), d: Math.min(rest, 2), l: 0.55 });
        ev.push({ s: b, art: 'bass', nr: bassTon(a, false), d: Math.min(rest, 2), l: 0.75 });
      } else if (b - a.schlag === 2) {
        ev.push({ s: b, art: 'akkord', nrs: klavierToene(a), d: Math.min(rest, 2), l: 0.4 });
        ev.push({ s: b, art: 'bass', nr: bassTon(a, true), d: Math.min(rest, 2), l: 0.5 });
      }
      if (p === 0 || p === 2) ev.push({ s: b, art: 'kick', l: p === 0 ? 0.6 : 0.45 });
      else ev.push({ s: b, art: 'besen', l: 0.35 });
      ev.push({ s: b + 0.5, art: 'hat', l: 0.14 });
    },
    // Jingle Bells: flott, Bass auf 1 und 3, Akkorde auf 2 und 4, Schellenkranz
    flott: function (a, b, p, erster, ev) {
      const rest = a.schlag + a.dauer - b;
      if (p === 0 || p === 2) {
        ev.push({ s: b, art: 'bass', nr: bassTon(a, p === 2), d: 0.9, l: 0.8 });
        ev.push({ s: b, art: 'kick', l: p === 0 ? 0.75 : 0.6 });
      } else {
        ev.push({ s: b, art: 'akkord', nrs: klavierToene(a), d: Math.min(rest, 0.75), l: 0.5 });
        ev.push({ s: b, art: 'snare', l: 0.5 });
      }
      if (erster && p !== 1 && p !== 3 && p !== 0) {
        // Akkordwechsel mitten im Takt (auf Schlag 3): sofort anspielen
        ev.push({ s: b, art: 'akkord', nrs: klavierToene(a), d: Math.min(rest, 0.75), l: 0.5 });
      }
      ev.push({ s: b, art: 'schell', l: 0.5 });
      ev.push({ s: b + 0.5, art: 'schell', l: 0.3 });
      ev.push({ s: b + 0.5, art: 'hat', l: 0.2 });
    }
  };

  // Stille Nacht: Wiegenlied im 3/4-Takt. Schlag 1 weicher Bass, Schlag 2 und 3 leiser
  // Klavierakkord (Schlag 3 etwas leiser). Das Muster beginnt in jedem Takt neu, auch
  // wenn ein Akkord viele Takte dauert. Kein Schlagzeug. Der letzte Takt klingt ruhig aus.
  STILE.wiegend = function (a, b, p, erster, ev, ende, takt) {
    const rest = a.schlag + a.dauer - b;
    if (b >= ende - takt) {
      if (p === 0) ev.push({ s: b, art: 'bass', nr: bassTon(a, false), d: 5, l: 0.5 });
      else if (p === 1) ev.push({ s: b, art: 'akkord', nrs: klavierToene(a), d: 4, l: 0.32 });
      return;
    }
    if (p === 0 || erster) ev.push({ s: b, art: 'bass', nr: bassTon(a, false), d: Math.min(rest, 2.5), l: 0.55 });
    if (p !== 0) ev.push({ s: b, art: 'akkord', nrs: klavierToene(a), d: Math.min(rest, p === 1 ? 1.4 : 1), l: p === 1 ? 0.4 : 0.3 });
  };
  STILE.wiegend.eigenerSchluss = true;   // Schlussakkord-Regel für 4/4 gilt hier nicht

  // Ausgeschriebene linke Hand (Feld "linke"): jede Note einzeln, "P" ist eine Pause.
  // Mehrere Töne zugleich stehen mit + zusammen ("G3+H3+D4:2"). Wie mit Pedal klingt jeder Ton bis
  // zum Ende seines Takts; mit begleitung.pedal = false nur so lang wie notiert und etwas leiser.
  function linkeHand(lied, strophen, halbtonNr) {
    const takt = lied.begleitung.takt || 4, auftakt = lied.begleitung.auftakt || 0;
    const pedal = lied.begleitung.pedal !== false;
    const ev = [];
    let s = 0;
    for (let n = 0; n < strophen; n++) {
      const anfang = s;
      lied.linke.trim().split(/\s+/).forEach(function (teil) {
        const p = teil.split(':'), d = parseFloat(p[1]);
        const imTakt = (s - anfang - auftakt + takt) % takt;
        if (p[0] !== 'P') {
          const nrs = p[0].split('+').map(halbtonNr);
          const laut = (pedal ? (imTakt === 0 ? 1.3 : 1.05) : 0.9) / Math.sqrt(nrs.length);
          ev.push({ s: s, art: 'akkord', nrs: nrs, d: pedal ? Math.max(d, takt - imTakt) : d, l: laut });
        }
        s += d;
      });
    }
    return ev;
  }

  // Gesamte Begleitung eines Lieds als nach Zeit sortierte Ereignisliste.
  // Bei mehreren Strophen läuft das Muster lückenlos weiter; den Schluss gibt es nur ganz am Ende.
  function plan(lied, strophen, halbtonNr) {
    const b = lied.begleitung;
    if (!b) return [];
    if (lied.linke) return linkeHand(lied, strophen || 1, halbtonNr);
    const akkorde = akkordeLesen(b.akkorde);
    const takt = b.takt || 4;
    const auftakt = b.auftakt || 0;   // Schläge vor dem ersten vollen Takt
    const stil = STILE[b.stil] || STILE.feierlich;
    const ende = akkorde[akkorde.length - 1].schlag + akkorde[akkorde.length - 1].dauer;
    const ev = [];
    const anzahl = strophen || 1;
    for (let n = 0; n < anzahl; n++) {
      const letzte = n === anzahl - 1;
      const teil = [];
      let i = 0;
      for (let schlag = 0; schlag < ende; schlag++) {
        while (i < akkorde.length - 1 && akkorde[i].schlag + akkorde[i].dauer <= schlag) i++;
        const a = akkorde[i];
        stil(a, schlag, (schlag - auftakt + takt) % takt, a.schlag === schlag, teil, letzte ? ende : Infinity, takt);
      }
      // Schlussakkord: länger klingen lassen (Stile mit eigenem Schluss regeln das selbst)
      if (letzte && !stil.eigenerSchluss) teil.forEach(function (e) {
        if ((e.art === 'akkord' || e.art === 'bass') && e.s >= ende - 2) e.d += 2;
      });
      teil.forEach(function (e) { e.s += n * ende; ev.push(e); });
    }
    ev.sort(function (x, y) { return x.s - y.s; });
    return ev;
  }

  // ---------- Klänge (alles mit Web Audio erzeugt) ----------
  let rauschen = null;
  function rauschPuffer(ctx) {
    if (rauschen && rauschen.sampleRate === ctx.sampleRate) return rauschen;
    const n = Math.round(ctx.sampleRate * 1.5);
    rauschen = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = rauschen.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return rauschen;
  }
  function rauschQuelle(ctx, t, dauer) {
    const q = ctx.createBufferSource();
    q.buffer = rauschPuffer(ctx);
    q.start(t, Math.random() * 0.9);
    q.stop(t + dauer);
    return q;
  }
  function huelle(ctx, ziel, t, spitze, anstieg, abfall) {
    const v = ctx.createGain();
    v.gain.setValueAtTime(0.0001, t);
    v.gain.linearRampToValueAtTime(spitze, t + anstieg);
    v.gain.exponentialRampToValueAtTime(0.0001, t + anstieg + abfall);
    v.connect(ziel);
    return v;
  }

  function kick(ctx, ziel, t, l) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(170, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.11);
    const v = huelle(ctx, ziel, t, 1.1 * l, 0.003, 0.3);
    o.connect(v); o.start(t); o.stop(t + 0.36);
    // kurzes Klicken für den Anschlag
    const r = rauschQuelle(ctx, t, 0.02);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    const vc = huelle(ctx, ziel, t, 0.25 * l, 0.001, 0.015);
    r.connect(f); f.connect(vc);
  }
  function snare(ctx, ziel, t, l) {
    const r = rauschQuelle(ctx, t, 0.3);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.7;
    r.connect(f); f.connect(huelle(ctx, ziel, t, 0.85 * l, 0.002, 0.17));
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 190;
    o.connect(huelle(ctx, ziel, t, 0.5 * l, 0.002, 0.09)); o.start(t); o.stop(t + 0.15);
  }
  function besen(ctx, ziel, t, l) { // weicher Besen-Schlag, ruhiger als die Snare
    const r = rauschQuelle(ctx, t, 0.35);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.5;
    r.connect(f); f.connect(huelle(ctx, ziel, t, 0.6 * l, 0.03, 0.2));
  }
  function hat(ctx, ziel, t, l) {
    const r = rauschQuelle(ctx, t, 0.1);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    r.connect(f); f.connect(huelle(ctx, ziel, t, 0.7 * l, 0.001, 0.045));
  }
  // Schellenkranz: mehrere kleine Glöckchen, die kurz hintereinander anklingen
  function schell(ctx, ziel, t, l) {
    const TEILE = [3180, 4330, 5870, 7440];
    TEILE.forEach(function (fr, i) {
      const tt = t + i * 0.007 + Math.random() * 0.004;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr * (1 + Math.random() * 0.01);
      o.connect(huelle(ctx, ziel, tt, 0.13 * l, 0.002, 0.16 + i * 0.02));
      o.start(tt); o.stop(tt + 0.3);
    });
    const r = rauschQuelle(ctx, t, 0.2);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5500;
    r.connect(f); f.connect(huelle(ctx, ziel, t, 0.28 * l, 0.002, 0.1));
  }
  function bass(ctx, ziel, t, nr, dauer, l) {
    const fr = 261.63 * Math.pow(2, (nr - 60) / 12);
    const v = ctx.createGain();
    v.gain.setValueAtTime(0.0001, t);
    v.gain.linearRampToValueAtTime(0.9 * l, t + 0.012);
    v.gain.setTargetAtTime(0.0001, t + dauer * 0.8, 0.09);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    v.connect(f); f.connect(ziel);
    [['triangle', fr, 1], ['sine', fr * 2, 0.3]].forEach(function (x) {
      const o = ctx.createOscillator(); o.type = x[0]; o.frequency.value = x[1];
      const g = ctx.createGain(); g.gain.value = x[2];
      o.connect(g); g.connect(v);
      o.start(t); o.stop(t + dauer + 0.7);
    });
  }

  // Spielt ein Ereignis zur Audio-Zeit t. klavier(nr, start, dauerSek, laut, ziel) liefert
  // den Klavierton (aus dem Spiel, damit Samples nur einmal geladen werden).
  function spiele(ctx, ziel, e, t, sek, klavier) {
    switch (e.art) {
      case 'akkord':
        e.nrs.forEach(function (nr, i) { klavier(nr, t + i * 0.012, e.d * sek, e.l * 2.0, ziel); });
        break;
      case 'bass': bass(ctx, ziel, t, e.nr, e.d * sek, e.l); break;
      case 'kick': kick(ctx, ziel, t, e.l); break;
      case 'snare': snare(ctx, ziel, t, e.l); break;
      case 'besen': besen(ctx, ziel, t, e.l); break;
      case 'hat': hat(ctx, ziel, t, e.l); break;
      case 'schell': schell(ctx, ziel, t, e.l); break;
    }
  }

  // ---------- Raumklang: leichter Hall aus selbst erzeugtem Rauschen ----------
  function hallImpuls(ctx) {
    const sr = ctx.sampleRate;
    const n = Math.round(sr * 1.6);
    const b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let tief = 0;
      for (let i = 0; i < n; i++) {
        const x = i / sr;
        const rausch = Math.random() * 2 - 1;
        tief += (rausch - tief) * 0.35;                // Höhen etwas dämpfen
        const vor = x < 0.012 ? 0 : 1;                 // kleine Vorverzögerung
        d[i] = tief * vor * Math.pow(1 - i / n, 2.2) * Math.exp(-x * 2.4);
      }
    }
    return b;
  }

  return { plan: plan, spiele: spiele, hallImpuls: hallImpuls, akkordeLesen: akkordeLesen };
})();
