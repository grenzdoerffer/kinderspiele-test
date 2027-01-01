// Strecke der Himmelsbahn: aus Bauteilen (Gerade, Kurve, Rampe, Lücke, Looping) wird eine Folge von Querschnitten
// alle DS Meter: Ort p, Richtung t, Oben u, Rechts r, Breite, Lücke, Geländer. Ohne Grafik, damit sie sich prüfen lässt.
(function (w) {
  'use strict';
  const DS = 0.5, G = Math.PI / 180;
  const weich = u => u * u * (3 - 2 * u);

  // Je Stufe: Breite der Bahn, Geländer, Tempo der Hämmer, Lenkhilfe (wie stark der Wagen Kurven von selbst folgt)
  const STUFEN = {
    leicht: { breite: 13, rand: true, hammer: 0.75, folge: 0.75, stoss: 7, nach: 1.2 },
    mittel: { breite: 11, rand: false, hammer: 1, folge: 0.6, stoss: 7, nach: 0.7 },
    schwer: { breite: 8.5, rand: false, hammer: 1.25, folge: 0.45, stoss: 8, nach: 0.3 }
  };

  // Absprungstellen: Ende der Rampe und Seite (1 rechts), wie schräg die Rampe nach außen zeigt. Gesucht mit pruefung/abkuerzung.js
  // Drehrichtung der Kurven in den ersten drei Strecken (gesucht mit pruefung/wege.js, damit sich die Bahn nirgends zu nahe kommt)
  const WEGE = { wolken: '+', grusel: '+', neon: '+' };
  const ABSPRUNG = { };

  function bauen(stufe, name) {
    name = name || 'wolken';
    const st = STUFEN[stufe];
    const p = [], t = [], u = [], r = [], breite = [], luecke = [], rand = [], loop = [], farbe = [];
    const punkte = [], absprung = [], schub = [], hammer = [], sterne = [], ballons = [], tunnels = [], zonen = [], schnecken = [], wippen = [], ziele = [], platten = [], rinnen = [], wogen = [], scheiben = [], schuesse = [];
    let x = 0, y = 0, z = 0, gier = 0, nick = 0, roll = 0, b = st.breite, f = 0;
    const hier = () => p.length / 3 * DS;

    function ablegen(T, U, o) {
      const R = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]];
      p.push(x, y, z); t.push(...T); u.push(...U); r.push(...R);
      breite.push(b); luecke.push(o.luecke ? 1 : 0); rand.push(o.rand === undefined ? (st.rand ? 1 : 0) : o.rand);
      loop.push(o.loop || 0); farbe.push(f);
    }
    // l Länge, kurve Grad (rechts plus), steig Zielneigung in Grad, quer Schräglage in Grad, breite Faktor zur Grundbreite
    function stueck(l, o) {
      o = o || {};
      if (o.farbe !== undefined) f = o.farbe;
      const n = Math.round(l / DS), k = (o.kurve || 0) * G, nick0 = nick, nick1 = o.steig === undefined ? nick : o.steig * G;
      const b0 = b, b1 = st.breite * (o.breite || 1), quer = (o.quer || 0) * G, e = 0.25;
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n;
        const form = q < e ? weich(q / e) : q > 1 - e ? weich((1 - q) / e) : 1;    // Kurve beginnt und endet sanft
        gier += k * form / (1 - e) / n;
        nick = nick0 + (nick1 - nick0) * weich(q);
        roll = quer * form;
        b = b0 + (b1 - b0) * weich(Math.min(1, q * 3));
        const cp = Math.cos(nick), sp = Math.sin(nick), cy = Math.cos(gier), sy = Math.sin(gier);
        const T = [sy * cp, sp, -cy * cp], R0 = [cy, 0, sy];
        const U0 = [R0[1] * T[2] - R0[2] * T[1], R0[2] * T[0] - R0[0] * T[2], R0[0] * T[1] - R0[1] * T[0]];
        const c = Math.cos(roll), s = Math.sin(roll);
        ablegen(T, [U0[0] * c + R0[0] * s, U0[1] * c + R0[1] * s, U0[2] * c + R0[2] * s], o);
        x += T[0] * DS; y += T[1] * DS; z += T[2] * DS;
      }
    }
    // Looping: unten weiter Bogen, oben enger; rückt dabei zur Seite, damit Ein- und Ausfahrt nebeneinander liegen
    function looping(rad, seite) {
      const F = [Math.sin(gier), 0, -Math.cos(gier)], R0 = [Math.cos(gier), 0, Math.sin(gier)];
      const radius = a => rad * (1 + 1.1 * (1 + Math.cos(a)) / 2);
      let a = 0, laenge = 0;
      while (a < 2 * Math.PI) { a += DS / radius(a); laenge++; }
      a = 0;
      let alt = 0;
      for (let i = 0; i < laenge; i++) {
        const c = Math.cos(a), s = Math.sin(a), q = i / laenge, v = seite * weich(q), dv = (seite * weich((i + 1) / laenge) - v) / DS;
        const T = [F[0] * c + R0[0] * dv, s, F[2] * c + R0[2] * dv], l = Math.hypot(...T);
        x += R0[0] * (v - alt); z += R0[2] * (v - alt); alt = v;
        ablegen(T.map(e => e / l), [-F[0] * s, c, -F[2] * s], { loop: 1, rand: stufe === 'schwer' ? 0 : 1 });
        x += F[0] * c * DS; y += s * DS; z += F[2] * c * DS;
        a += DS / radius(a);
      }
      nick = 0;
    }
    const punkt = () => punkte.push({ s: hier() + 3 });
    const turbo = (d, seite) => schub.push({ s: hier() + d, l: 9, x: seite || 0, b: stufe === 'schwer' ? 4.6 : 6 });
    const stern = (d, seite, h) => sterne.push({ s: hier() + d, x: (seite || 0) * st.breite, h: h || 1.5 });

    // Korkenzieher: die Bahn dreht sich einmal um eine Achse über ihr; Magnete halten den Wagen fest
    function schraube(l, a, dreh) {
      const n = Math.round(l / DS), F = [Math.sin(gier), 0, -Math.cos(gier)], R0 = [Math.cos(gier), 0, Math.sin(gier)], o = [x, y, z];
      const ort = q => { const w = dreh * 2 * Math.PI * weich(q); return [Math.sin(w) * a, a - Math.cos(w) * a, w]; };
      for (let i = 0; i < n; i++) {
        const A = ort(i / n), B = ort((i + 1) / n), dq = (B[0] - A[0]) / DS, dh = (B[1] - A[1]) / DS, w = (A[2] + B[2]) / 2;
        x = o[0] + F[0] * i * DS + R0[0] * A[0]; y = o[1] + A[1]; z = o[2] + F[2] * i * DS + R0[2] * A[0];
        const T = [F[0] + R0[0] * dq, dh, F[2] + R0[2] * dq], len = Math.hypot(...T);
        ablegen(T.map(e => e / len), [-R0[0] * Math.sin(w), Math.cos(w), -R0[2] * Math.sin(w)], { loop: 2, rand: stufe === 'schwer' ? 0 : 1 });
      }
      x = o[0] + F[0] * l; y = o[1]; z = o[2] + F[2] * l; nick = 0;
    }
    let kurveNr = 0; const richtung = () => PLAN[name] && WEGE[name][kurveNr++ % WEGE[name].length] === '-' ? -1 : 1;
    const kurve = (l, g, steig) => { const grad = g * richtung(); stueck(l, { kurve: grad, quer: Math.sign(grad) * Math.min(20, Math.abs(grad) / l * 16), steig: steig || 0 }); };
    const gerade = (l, breit) => stueck(l, { steig: 0, breite: breit || 1 });
    // Reihe von Kristallen: Anzahl, Abstand, Querlage am Anfang und am Ende
    const reihe = (n, d, von, bis) => { for (let i = 0; i < n; i++) stern(8 + i * d, n < 2 ? von : von + (bis - von) * i / (n - 1)); };
    function sprung(weit, tief) {              // Schub, Rampe, Lücke, breite Landung
      gerade(12); turbo(0, 0); gerade(20);
      stueck(18, { steig: 18 }); stern(5, 0, 2.6); stern(weit / 2, 0, 3.2);
      stueck(weit, { steig: -(tief || 19), luecke: 1 });
      stueck(44, { steig: 0, breite: 1.35 });
    }
    // Wippe: ein Brett auf einem Bock. Hinauf, über die Mitte, dann kippt es. Wer schnell ist, fliegt vom Ende ab.
    function wippe(l) {
      const wb = { leicht: 0.68, mittel: 0.66, schwer: 0.7 }[stufe];
      gerade(24, wb); reihe(2, l / 2, 0, 0);
      wippen.push({ s: hier(), l: l, b: st.breite * wb, neigung: 0.19 });
      stueck(l, { steig: 0, luecke: 1, breite: wb }); gerade(36, 1.3);
    }
    // ---------- Bahnstücke mit eigenem Boden: platten liegen einzeln in einer Lücke, x in Metern ----------
    const leicht = stufe === 'leicht', schwer = stufe === 'schwer';
    const platte = (art, d, l, von, bis, o) => platten.push(Object.assign({ art: art, s: hier() + d, l: l, von: von, bis: bis, nr: platten.length, tempo: 1, phase: 0 }, o));
    const offen = (l, breit) => stueck(l, { steig: 0, luecke: 1, breite: breit });
    // Falltüren: Eine Hälfte klappt auf, wenn der Wagen näher kommt. Rote Ränder warnen vorher.
    function falltueren(n) {
      punkt(); const h = st.breite * 0.65; gerade(44, 1.3);
      for (let i = 0; i < n; i++) {
        const auf = (i * 7 + n) % 5 < 2 ? -1 : 1;
        platte('tuer', 0, 12, -h, 0, { auf: auf < 0 }); platte('tuer', 0, 12, 0, h, { auf: auf > 0 }); stern(6, -auf * 0.33);
        offen(12, 1.3); gerade(leicht ? 36 : 30, 1.3);
      }
    }
    // Drei Spuren aus Platten, die nacheinander kurz verschwinden
    function kristallfeld(n) {
      punkt(); gerade(30, 1.35); const h = st.breite * 0.675, l = 10, w = h * 2 / 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) platte('weg', i * l, l, -h + j * w, -h + (j + 1) * w, { tempo: (leicht ? 0.7 : schwer ? 1.2 : 0.95), phase: j * 2.094 + i * 0.1 });
      reihe(n, l, -0.3, 0.3); offen(n * l, 1.35); gerade(36, 1.35);
    }
    // Schollen auf der Lava: sinken unter dem Wagen langsam ein
    function schollen(n) {
      punkt(); gerade(16, 1.4); turbo(0, 0); gerade(20, 1.4); const h = st.breite * 0.7, w = leicht ? 0.78 : schwer ? 0.62 : 0.68, v = 1 - w, l = 15, loch = leicht ? 3 : 4;
      for (let i = 0; i < n; i++) { const m = i % 2 ? v : -v; platte('scholle', i * (l + loch) + loch, l, (m - w) * h, (m + w) * h, { phase: i * 1.7 }); stern(i * (l + loch) + loch + l / 2, m * 0.7); }
      offen(n * (l + loch) + loch, 1.4); gerade(38, 1.4);
    }
    // Der Weg teilt sich: breit mit Felsen oder schmal mit Schub und kleinen Löchern
    function gabelung(s) {
      punkt(); const h = st.breite, l = 104; gerade(40, 2);
      const spur = (d, l, a, b) => platte('fest', d, l, Math.min(s * a, s * b) * h, Math.max(s * a, s * b) * h);
      spur(0, l, 0.02, 1); [[0, 35], [41, 31], [78, 26]].forEach(q => spur(q[0], q[1], -0.98, schwer ? -0.4 : -0.34));
      const m = -0.67 * s * h; [6, 46, 82].forEach(d => { schub.push({ s: hier() + d, l: 9, x: m, b: 4.4 }); }); for (let i = 0; i < 7; i++) stern(8 + i * 14, m / st.breite);
      for (let i = 0; i < (leicht ? 4 : 6); i++) dazu('stein', 14 + i * (leicht ? 23 : 15), { x: s * h * [0.3, 0.75, 0.5, 0.25, 0.8, 0.45][i], r: 1.15 });
      offen(l, 2); gerade(44, 1.4);
    }
    // Bobbahn: hohe Wände, die Kurven haben keine eigene Schräglage. liste: [Länge, Grad]
    function bobbahn(liste, dreh) {
      punkt(); gerade(16, 1.5); turbo(0, 0); gerade(22, 1.5); const a = hier();
      liste.forEach((q, i) => { reihe(3, q[0] / 4, 0, i % 2 ? 0.3 : -0.3); stueck(q[0], { kurve: q[1] * dreh, steig: -5, luecke: 1, breite: 1.5 }); });
      rinnen.push({ von: a, bis: hier() }); gerade(40, 1.4);
    }
    // Die Straße selbst wogt auf und ab und neigt sich zur Seite
    function wogenbahn(l) { punkt(); gerade(24, 1.4); reihe(Math.floor(l / 16), 15, -0.2, 0.2); wogen.push({ von: hier(), bis: hier() + l, hoch: 1.7, neig: leicht ? 0.12 : 0.17, nr: wogen.length }); offen(l, 1.4); gerade(34, 1.4); }
    function drehscheiben(n) {
      punkt(); const r = st.breite * 0.82; gerade(26, 1.75);
      for (let i = 0; i < n; i++) { scheiben.push({ s: hier() + r + i * (2 * r + 9), r: r, tempo: (i % 2 ? -1 : 1) * (leicht ? 1.1 : schwer ? 1.7 : 1.4) }); stern(r + i * (2 * r + 9), i % 2 ? 0.35 : -0.35); }
      gerade(n * (2 * r + 9) + 12, 1.75);
    }
    // Abschussrampe: weiter Flug über eine sehr breite Landung
    function abschuss() {
      punkt(); gerade(20, 1.2); schuesse.push({ s: hier(), l: 26 }); gerade(26, 1.2); stueck(20, { steig: 24 });
      for (let i = 0; i < 5; i++) stern(10 + i * 14, 0, 2.5); stueck(84, { steig: -24, luecke: 1, breite: 1.7 }); stueck(80, { steig: 0, breite: 1.8 });
    }
    // Riesensprung über fahrende Plattformen
    function plattformen(n) {
      punkt(); gerade(12, 1.4); turbo(0, 0); gerade(20, 1.4); stueck(18, { steig: 14 }); stueck(44, { steig: -14, luecke: 1, breite: 1.6 });
      for (let i = 0; i < n; i++) {
        const w = st.breite * 0.62; platte('fahrt', 0, 46, -w, w, { weite: leicht ? 3.5 : 5, tempo: (leicht ? 0.6 : 0.8) * (i % 2 ? -1 : 1), phase: i * 1.5 + platten.length });
        turbo(20, 0); stern(12, 0); stern(36, 0); offen(46, 1.6); stueck(12, { steig: -8, luecke: 1, breite: 1.6 }); stueck(18, { steig: -16, luecke: 1, breite: 1.6 });
      }
      stueck(60, { steig: 0, breite: 1.7 });
    }
    // Sprung, bei dem der Seitenwind auch in der Luft drückt
    function windsprung(kraft) {
      gerade(12, 1.4); turbo(0, 0); gerade(20, 1.4); stueck(18, { steig: 18 }); zonen.push({ art: 'wind', s: hier(), l: 62, kraft: kraft * (schwer ? 0.8 : 1) });
      stern(4, 0, 2.6); stern(15, 0, 3); stueck(28, { steig: -19, luecke: 1, breite: 1.4 }); stueck(56, { steig: 0, breite: 1.7 });
    }
    // Zielsprung: In der Lücke steht eine Wand mit Loch. x Lage des Lochs (-1 bis 1), weite: so weit wandert die Wand hin und her
    function zielsprung(x, weite, tempo) {
      const weit = 28, br = 1.5, h = st.breite * br / 2, r = { leicht: 4.6, mittel: 4, schwer: 3.4 }[stufe];
      gerade(12, br); turbo(0, x * h * 0.5 | 0); gerade(20, br);
      stueck(18, { steig: 18, breite: br });
      const q = { s: hier() + weit * 0.55, x: x * (h - 1.5), h: 1.2, r: r, weite: (weite || 0) * (h - 2), tempo: (tempo || 1) * st.hammer, phase: ziele.length * 1.3, halb: h + 5 + (weite || 0) * h };
      if (!weite) { stern(4, q.x * 0.9 / st.breite, 2.4); stern(weit * 0.55, q.x / st.breite, 2.6); }
      ziele.push(q);
      stueck(weit, { steig: -19, luecke: 1, breite: br }); stueck(46, { steig: 0, breite: 1.5 });
    }
    function bruecke(teile, brett, loch) {     // kaputte Brücke: kurze Löcher, über die man mit Schwung hinwegkommt
      for (let i = 0; i < teile; i++) { stueck(brett, { steig: 0 }); stueck(loch, { steig: 0, luecke: 1 }); }
      gerade(24);
    }
    function schleife(rad, seite) { gerade(14); turbo(0, 0); gerade(16); reihe(3, 10, -0.2, 0.2); looping(rad, (seite || 1) * (st.breite + 6)); gerade(34); }
    const dazu = (art, d, o) => hammer.push(Object.assign({ art: art, s: hier() + d, x: 0, phase: hammer.length * 1.9, tempo: 1 }, o, { tempo: (o && o.tempo || 1) * st.hammer }));
    const tunnel = (l, bau) => { const a = hier(); bau(); tunnels.push({ von: a, bis: a + l }); };
    const B = st.breite;

    const PLAN = {
      wolken() {
        stueck(40, { farbe: 0 });
        stern(25, 0.2); stern(38, 0.25); stern(51, 0.2);
        kurve(75, 75, -4);
        stern(30, -0.2); stern(45, -0.25); stern(60, -0.2);
        f = 1; kurve(95, -115, 0);
        // Rampe über die Wolken
        punkt();
        stueck(18);
        turbo(2, 0);
        stueck(20, { steig: 0 });
        stueck(20, { steig: 19 });
        stern(6, 0, 2.6); stern(13, 0, 3.4); stern(20, 0, 2.6);
        stueck(26, { steig: -20, luecke: 1 });
        stueck(42, { steig: 0, breite: 1.35, farbe: 2 });
        stern(35, 0.2);
        kurve(70, 80, 3);
        // Looping
        punkt();
        stueck(16, { steig: 0 });
        turbo(0, 0);
        stueck(16, { farbe: 3 });
        looping(9, st.breite + 6);
        stern(12, -0.2); stern(22, 0.2);
        stueck(34, { farbe: 4 });
        // Hammerplatz
        punkt();
        stueck(14, { breite: 1.7 });
        const hs = hier();
        hammer.push({ art: 'dreh', s: hs + 18, x: 0, r: st.breite * 0.42, n: 2, tempo: 1.25 * st.hammer, phase: 0.4 });
        hammer.push({ art: 'pendel', s: hs + 42, tempo: 1.7 * st.hammer, phase: 0, weite: 1.05 });
        hammer.push({ art: 'pendel', s: hs + 54, tempo: 1.7 * st.hammer, phase: 1.6, weite: 1.05 });
        hammer.push({ art: 'dreh', s: hs + 80, x: 0, r: st.breite * 0.42, n: 3, tempo: -1.05 * st.hammer, phase: 0 });
        stern(18, 0.48); stern(48, 0); stern(80, -0.48);
        stueck(28, { breite: 1.7 });
        punkt();
        stueck(32, { breite: 1.7 });
        punkt();
        stueck(38, { breite: 1.7 });
        // Abfahrt in Bögen
        punkt();
        stueck(16, { steig: -7, farbe: 5 });
        [80, -100, 90, -70].forEach(q => { const g = q * richtung(); reihe(3, 18, 0.2, -0.2); stueck(62, { kurve: g, quer: Math.sign(g) * 18, steig: -6, breite: 1.2 }); });
        // Schlusssprung
        stueck(14, { steig: 0, farbe: 0 });
        punkt();
        stueck(14);
        turbo(0, 0);
        stueck(18);
        stueck(16, { steig: 16 });
        stern(8, 0, 3); stern(16, 0, 3);
        stueck(22, { steig: -18, luecke: 1 });
        stueck(34, { steig: 0, breite: 1.5, farbe: 1 });
        return 50;
      },
      grusel() {
        // Friedhof
        gerade(45); reihe(4, 9, 0, 0.25);
        kurve(80, 60); reihe(4, 12, -0.25, 0.2);
        [[14, -0.28], [32, 0.28], [50, -0.05], [68, 0.3], [86, -0.3]].forEach(q => dazu('stein', q[0], { x: q[1] * B * 1.4, r: 1.15 }));
        reihe(6, 15, 0.3, -0.25); gerade(105, 1.4);
        kurve(90, -95, -3); punkt(); sprung(24);
        // Kürbisfeld: alles darf platzen
        for (let i = 0; i < 16; i++) dazu('kiste', 10 + i * 6, { x: Math.sin(i * 2.3) * B * 0.55, r: 1 });
        gerade(112, 1.5); kurve(85, 75, 2);
        // Pendelbeile
        punkt(); gerade(16, 1.35);
        [16, 32, 48, 64].forEach((d, i) => dazu('pendel', d, { tempo: 1.55, phase: i * 1.2, weite: 1 })); reihe(5, 16, 0, 0);
        gerade(84, 1.35); kurve(110, -120, -4);
        // Kaputte Holzbrücke
        punkt(); gerade(22); turbo(0, 0); gerade(16); reihe(6, 14, 0, 0); bruecke(7, 9, 5); kurve(75, 80);
        // Gruft mit Geistern
        punkt(); tunnel(170, () => {
          gerade(20, 1.25); [14, 36, 58, 80].forEach((d, i) => dazu('geist', d, { tempo: 1.1 + i * 0.12, weite: B * 0.45, r: 1.2 })); reihe(7, 13, -0.25, 0.25);
          gerade(95, 1.25); kurve(55, -40);
        });
        // Falltüren am Schloss
        falltueren(4); kurve(90, 70, -3);
        // Riesenspinnen
        punkt(); gerade(14, 1.4);
        [[16, -0.3], [28, 0.3], [44, 0], [60, -0.35], [60, 0.35], [78, 0]].forEach((q, i) => dazu('stampf', q[0], { x: q[1] * B * 1.4, tempo: 1.25, phase: i * 0.7 + (q[1] > 0 ? Math.PI : 0), r: 1.7 })); reihe(6, 15, 0.3, -0.3);
        gerade(98, 1.4);
        // Schnecke in den Nebel
        punkt(); stueck(18, { steig: -7 }); { const g = richtung(); reihe(8, 24, 0.2 * g, -0.2 * g); schnecken.push({ von: hier(), bis: hier() + 215 }); stueck(215, { kurve: 350 * g, quer: 20 * g, steig: -7, breite: 1.25 }); } gerade(20);
        kurve(70, -70); falltueren(5);
        // Beile und Geister zusammen
        punkt(); gerade(12, 1.4);
        dazu('geist', 18, { tempo: 1.3, weite: B * 0.5, r: 1.2 }); dazu('pendel', 36, { tempo: 1.6, weite: 1 }); dazu('geist', 54, { tempo: 1.4, weite: B * 0.5, r: 1.2 }); dazu('pendel', 72, { tempo: 1.7, weite: 1.05, phase: 2 }); reihe(6, 14, 0, 0);
        gerade(92, 1.4); kurve(120, 130, 3); kurve(90, -90, -3);
        
        // Schmale Wendelbahn
        punkt(); [55, -80, 85, -75].forEach(q => { reihe(3, 18, 0.2, -0.2); { const g = q * richtung(); stueck(70, { kurve: g, quer: Math.sign(g) * 17, steig: -2, breite: 0.85 }); }; });
        gerade(20);
        // Lange Brücke im Mondlicht
        punkt(); gerade(20); turbo(0, 0); gerade(16); reihe(8, 14, 0, 0); bruecke(10, 8, 5.5);
        kurve(80, 65);
        punkt(); gerade(12, 1.5); dazu('dreh', 22, { r: B * 0.42, n: 2, tempo: 1.2 }); dazu('stampf', 48, { x: -B * 0.4, r: 1.7, tempo: 1.3, phase: Math.PI }); dazu('stampf', 48, { x: B * 0.4, r: 1.7, tempo: 1.3, phase: 0 }); dazu('dreh', 76, { r: B * 0.42, n: 3, tempo: -1 });
        for (let i = 0; i < 8; i++) dazu('kiste', 94 + i * 5, { x: Math.sin(i * 2.1) * B * 0.5, r: 1 });
        gerade(34, 1.5); punkt(); gerade(28, 1.5); punkt(); gerade(78, 1.5); kurve(100, -100, -4);
        punkt(); tunnel(110, () => { reihe(7, 14, 0.2, -0.2); dazu('geist', 40, { tempo: 1.5, weite: B * 0.45, r: 1.2 }); dazu('geist', 70, { tempo: 1.6, weite: B * 0.45, r: 1.2 }); gerade(50, 1.2); kurve(60, 45); });
        falltueren(5); punkt(); sprung(28, 20);
        return 60;
      },
      neon() {
        gerade(45); reihe(4, 9, 0, -0.25);
        kurve(75, -65); reihe(4, 13, 0.25, -0.2); kurve(80, 80, 3);
        // Laserschranken: abwechselnd links und rechts
        punkt(); gerade(14, 1.3);
        [18, 36, 54, 72].forEach((d, i) => { dazu('laser', d, { von: -1, bis: 0, tempo: 1.5, phase: i * 1.1 }); dazu('laser', d, { von: 0, bis: 1, tempo: 1.5, phase: i * 1.1 + Math.PI }); }); reihe(5, 18, -0.2, 0.2);
        gerade(92, 1.3); kurve(80, -70);
        // Korkenzieher
        punkt(); gerade(14); turbo(0, 0); gerade(16); reihe(5, 15, 0, 0); schraube(74, 5.5, 1); gerade(30); kurve(85, 85, -4);
        // Kreuzung mit Flugtaxis
        punkt(); gerade(14, 1.4);
        [16, 32, 48, 64, 80].forEach((d, i) => dazu('taxi', d, { tempo: 0.95 + 0.1 * (i % 3), weite: B * 1.5, r: 1.5 })); reihe(6, 15, 0.2, -0.2);
        gerade(98, 1.4); kurve(90, -100, 0); punkt(); sprung(27, 21);
        // Lichtwürfel
        for (let i = 0; i < 18; i++) dazu('kiste', 8 + i * 6, { x: Math.sin(i * 1.7) * B * 0.55, r: 1 });
        gerade(122, 1.5);
        // Pressen
        punkt(); gerade(12, 1.5);
        [[16, -0.32], [30, 0.32], [46, 0], [62, -0.32], [62, 0.32], [80, 0]].forEach((q, i) => dazu('stampf', q[0], { x: q[1] * B * 1.3, tempo: 1.5, phase: i * 0.7 + (q[1] > 0 ? Math.PI : 0), r: 1.7 })); reihe(6, 14, 0, 0);
        gerade(46, 1.5); punkt(); gerade(50, 1.5); kurve(75, 70, 2);
        // Lichttunnel mit viel Tempo
        punkt(); tunnel(230, () => { turbo(6, 0); reihe(14, 15, -0.25, 0.25); gerade(60, 1.1); kurve(60, 35); turbo(0, 0); kurve(60, -45); gerade(50); });
        kurve(90, -80, -4);
        // Drehende Lichtbalken
        punkt(); gerade(12, 1.6); dazu('dreh', 20, { r: B * 0.42, n: 2, tempo: 1.4 }); dazu('dreh', 50, { r: B * 0.42, n: 3, tempo: -1.2 }); dazu('dreh', 80, { r: B * 0.42, n: 4, tempo: 0.95 }); reihe(6, 15, 0.45, -0.45);
        gerade(34, 1.6); punkt(); gerade(66, 1.6);
        kurve(80, 75, -6); kurve(80, -80, -6);
        punkt(); gerade(14); turbo(0, 0); gerade(16); reihe(4, 16, 0, 0); schraube(70, 5.5, -1); gerade(16); turbo(0, 0); gerade(14); schraube(70, 5.5, 1); gerade(34);
        punkt(); [70, -85, 80, -70].forEach(q => { reihe(3, 18, -0.2, 0.2); { const g = q * richtung(); stueck(68, { kurve: g, quer: Math.sign(g) * 17, steig: 1, breite: 0.85 }); }; }); gerade(20);
        // Laser und Taxis zusammen
        punkt(); gerade(12, 1.45);
        dazu('laser', 20, { von: -1, bis: 0.1, tempo: 1.6 }); dazu('taxi', 38, { tempo: 1.1, weite: B * 1.5, r: 1.5 }); dazu('laser', 56, { von: -0.1, bis: 1, tempo: 1.6 }); dazu('taxi', 74, { tempo: 1.2, weite: B * 1.5, r: 1.5 }); dazu('laser', 92, { von: -0.5, bis: 0.5, tempo: 1.6 }); reihe(6, 17, 0.2, -0.2);
        gerade(54, 1.45); punkt(); gerade(54, 1.45); kurve(95, 95, 3);
        punkt(); sprung(26); kurve(60, -45);
        punkt(); gerade(12, 1.4); for (let i = 0; i < 12; i++) dazu('kiste', 8 + i * 6, { x: Math.sin(i * 2.6) * B * 0.5, r: 1 });
        dazu('stampf', 92, { x: 0, r: 1.8, tempo: 1.4 }); dazu('stampf', 110, { x: -B * 0.4, r: 1.7, tempo: 1.4, phase: 0 }); dazu('stampf', 110, { x: B * 0.4, r: 1.7, tempo: 1.4, phase: Math.PI });
        gerade(80, 1.4); punkt(); gerade(50, 1.4); kurve(100, -110, -3);
        punkt(); gerade(14); turbo(0, 0); gerade(16); reihe(5, 15, 0, 0); schraube(74, 5.5, 1); gerade(16); turbo(0, 0); gerade(14); schraube(70, 5.5, 1); gerade(34);
        punkt(); tunnel(120, () => { turbo(6, 0); reihe(8, 14, 0.2, -0.2); gerade(60, 1.1); kurve(60, 40); });
        punkt(); sprung(29, 21);
        return 60;
      }
    };
    const zusatz = w.Plaene && w.Plaene.WERTE[name] || {};
    const auslauf = PLAN[name] ? PLAN[name]() : w.Plaene.bauen(name, { B: B, stufe: stufe, st: st, hier: hier, stueck: stueck, kurve: kurve, gerade: gerade, punkt: punkt, turbo: turbo, stern: stern, reihe: reihe,
      sprung: sprung, bruecke: bruecke, schleife: schleife, schraube: schraube, looping: looping, dazu: dazu, tunnels: tunnels, zonen: zonen, schnecken: schnecken, hammer: hammer, punkte: punkte, wippe: wippe, zielsprung: zielsprung, falltueren: falltueren, kristallfeld: kristallfeld, schollen: schollen, gabelung: gabelung, bobbahn: bobbahn, wogenbahn: wogenbahn, drehscheiben: drehscheiben, abschuss: abschuss, plattformen: plattformen, windsprung: windsprung, fertig: n => { zusatz.boegen = n; } });
    const ziel = hier();
    stueck(auslauf, { steig: 0, breite: 1.5, farbe: 2 });
    // Abkürzungen: Rampe am Kurvenrand, von der man auf die Straße darunter springt. Kristalle zeigen den Weg.
    (ABSPRUNG[name] || zusatz.absprung || []).forEach(([s, seite, dreh]) => {
      const x = seite * breite[Math.round(s / DS)] * 0.27;
      absprung.push({ s: s - 9, l: 9, x: x, b: 4, hoch: 1.8, dreh: seite * dreh, seite: seite });
      [[-30, 0.4, 1.5], [-20, 0.75, 1.5], [-11, 1, 1.5], [-1, 1, 3.4]].forEach(q => sterne.push({ s: s + q[0], x: x * q[1], h: q[2] }));
    });
    // Stellen mit eigenem Boden und Platten nach Ort sortiert (Fächer zu 8 m)
    const sonder = new Uint8Array(p.length / 3), fach = [];
    const merke = (von, bis) => { for (let i = Math.max(0, Math.floor(von / DS)); i <= bis / DS; i++) sonder[i] = 1; };
    platten.forEach(q => { merke(q.s - 5, q.s + q.l + 5); for (let i = Math.floor(q.s / 8); i <= Math.floor((q.s + q.l) / 8); i++) (fach[i] = fach[i] || []).push(q); });
    rinnen.concat(wogen).forEach(q => merke(q.von, q.bis));
    const n = p.length / 3, kn = new Float32Array(n), kg = new Float32Array(n);
    for (let i = 1; i < n - 1; i++) {
      const a = 3 * (i - 1), c = 3 * (i + 1), m = 3 * i;
      for (let k = 0; k < 3; k++) {
        const d = (t[c + k] - t[a + k]) / (2 * DS);
        kn[i] += d * u[m + k]; kg[i] += d * r[m + k];
      }
    }
    for (let s = 12; s < ziel; s += 26) {
      const i = Math.round(s / DS);
      if (!luecke[i] && !loop[i] && !hammer.some(h => Math.abs(h.s - s) < 10)) ballons.push({ s: s, seite: ballons.length % 2 ? 1 : -1 });
    }
    return {
      stufe: stufe, name: name, regeln: st, tunnels: tunnels, DS: DS, n: n, laenge: n * DS, ziel: ziel, start: 8,
      p: p, t: t, u: u, r: r, breite: breite, luecke: luecke, rand: rand, loop: loop, farbe: farbe, kn: kn, kg: kg,
      g: 22 * (zusatz.schwere || 1), haft: zusatz.haft || 1, zonen: zonen, schnecken: schnecken, punkte: punkte, absprung: absprung, schub: schub, hammer: hammer, sterne: sterne, ballons: ballons, wippen: wippen, ziele: ziele,
      platten: platten, fach: fach, sonder: sonder, rinnen: rinnen, wogen: wogen, scheiben: scheiben, schuesse: schuesse
    };
  }

  // Querschnitt an der Stelle s, zwischen zwei Stützstellen gemittelt
  function rahmen(b, s, o) {
    const q = Math.max(0, Math.min(b.n - 1.001, s / b.DS)), i = Math.floor(q), a = q - i, e = 3 * i;
    const misch = (feld, ziel) => { for (let k = 0; k < 3; k++) ziel[k] = feld[e + k] * (1 - a) + feld[e + 3 + k] * a; };
    misch(b.p, o.p); misch(b.t, o.t); misch(b.u, o.u); misch(b.r, o.r);
    o.i = i;
    o.breite = b.breite[i] * (1 - a) + b.breite[i + 1] * a;
    o.kn = b.kn[i]; o.kg = b.kg[i];
    return o;
  }
  const neuerRahmen = () => ({ p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], r: [0, 0, 0], i: 0, breite: 0, kn: 0, kg: 0 });
  // Punkt auf (oder über) der Bahn in Weltkoordinaten
  function ort(b, s, x, h) {
    const f = rahmen(b, s, neuerRahmen());
    return [0, 1, 2].map(k => f.p[k] + f.r[k] * x + f.u[k] * h);
  }

  w.Strecke = { bauen: bauen, rahmen: rahmen, neuerRahmen: neuerRahmen, ort: ort, STUFEN: STUFEN, WEGE: WEGE, NAMEN: ['wolken', 'grusel', 'neon'].concat(w.Plaene ? Object.keys(w.Plaene.WERTE) : []) };
})(typeof window === 'undefined' ? globalThis : window);
