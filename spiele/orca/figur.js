// Zeichnet die Figur aus einem biegsamen Rückgrat. Eine zweite Figur (Delfin) ist nur ein weiterer
// Eintrag in FIGUREN mit eigenen Maßen und Farben.
(function (wurzel) {
  'use strict';

  const FIGUREN = {
    orca: {
      laenge: 4.4,
      // Halbe Dicke entlang des Körpers, von der Nase (0) bis zum Schwanzansatz (1)
      profil: [[0, 0.02], [0.03, 0.27], [0.09, 0.43], [0.18, 0.55], [0.32, 0.64], [0.46, 0.63], [0.62, 0.48], [0.76, 0.29], [0.88, 0.15], [1, 0.1]],
      haut: '#16213a', hell: '#3b4f78', dunkel: '#0b1122', bauchSchatten: '#a9bfd8', glanz: '#3d5178', bauch: '#f7fbff', fleck: '#ffffff', sattel: '#8fa0bd',
      finne: 0.98, brust: 0.95
    }
  };

  function dicke(p, u) {
    for (let i = 1; i < p.length; i++) {
      if (u <= p[i][0]) {
        const a = p[i - 1], b = p[i], k = (u - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * k;
      }
    }
    return p[p.length - 1][1];
  }

  const N = 30;

  // Rückgrat: der ganze Körper liegt auf einem Bogen, Kopf und Schwanz zur selben Seite (biegung negativ: beide hoch).
  // Punkte mit Richtung. Körper-x zeigt zur Nase, Körper-y zum Rücken (bei Rolle 0).
  function rueckgrat(f, biegung, phase, schlag) {
    const L = f.laenge, punkte = [];
    let x = 0, y = 0, a = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      punkte.push({ x: x, y: y, a: a, u: u });
      const hinten = Math.max(0, u - 0.25), vorn = Math.max(0, 0.4 - u) / 0.4;
      a = biegung * hinten * hinten * 1.9 + Math.sin(phase - u * 3.4) * schlag * hinten * hinten * 1.35
        - biegung * vorn * vorn * 0.55 + Math.sin(phase + 1.2) * schlag * vorn * 0.1;   // der Kopf geht mit
      x -= Math.cos(a) * L / N;
      y -= Math.sin(a) * L / N;
    }
    // Mitte des Körpers in den Ursprung legen
    const m = punkte[Math.round(N * 0.42)], mx = m.x, my = m.y;
    punkte.forEach(function (p) { p.x -= mx; p.y -= my; });
    return punkte;
  }

  // Punkt in Höhe n (positiv = Rückenseite der Bildebene) an der Stelle u
  function an(rg, u, n) {
    const i = Math.max(0, Math.min(N - 1, Math.floor(u * N))), k = u * N - i;
    const a = rg[i], b = rg[i + 1];
    const w = a.a + (b.a - a.a) * k;
    return { x: a.x + (b.x - a.x) * k - Math.sin(w) * n, y: a.y + (b.y - a.y) * k + Math.cos(w) * n, a: w };
  }

  // Sichtbarer Bereich eines Streifens rund um den Körper. winkel: 90° = Rücken, -90° = Bauch.
  function streifen(mitte, halb) {
    let unten = 2, oben = -2;
    for (let i = 0; i <= 24; i++) {
      const w = mitte - halb + 2 * halb * i / 24;
      if (Math.cos(w) < -0.02) continue;
      const s = Math.sin(w);
      if (s < unten) unten = s;
      if (s > oben) oben = s;
    }
    return oben < unten ? null : [unten, oben];
  }

  function band(c, f, rg, u0, u1, form) {
    c.beginPath();
    for (let i = 0; i <= 26; i++) {
      const u = u0 + (u1 - u0) * i / 26, p = an(rg, u, form(u, i / 26)[1] * dicke(f.profil, u));
      c[i ? 'lineTo' : 'moveTo'](p.x, p.y);
    }
    for (let i = 26; i >= 0; i--) {
      const u = u0 + (u1 - u0) * i / 26, p = an(rg, u, form(u, i / 26)[0] * dicke(f.profil, u));
      c.lineTo(p.x, p.y);
    }
    c.closePath();
  }

  // o: { x, y (Pixel), mass (Pixel je Meter), winkel (Welt, nach oben positiv), rolle, biegung, phase, schlag }
  function zeichnen(c, o) {
    const f = FIGUREN[o.figur || 'orca'];
    const rg = rueckgrat(f, o.biegung, o.phase, o.schlag);
    const rolle = o.rolle;
    const ruecken = Math.sin(Math.PI / 2 + rolle);      // +1 Rücken oben im Körper, -1 unten
    c.save();
    c.translate(o.x, o.y);
    c.rotate(-o.winkel);
    c.scale(o.mass, -o.mass);
    c.lineJoin = 'round'; c.lineCap = 'round';

    // Schwanzflosse: liegt quer zum Körper, von der Seite also schmal; bei gerolltem Körper sieht man sie breit
    const ende = rg[N];
    const breit = 0.5 + 0.42 * Math.abs(Math.sin(rolle)) + 0.2 * Math.abs(Math.cos(o.phase - 3.4)) * Math.min(1, o.schlag * 2);
    c.save();
    c.translate(ende.x, ende.y);
    c.rotate(ende.a + Math.sin(o.phase - 4.4) * o.schlag * 0.55);
    c.fillStyle = f.haut;
    c.beginPath();
    c.moveTo(0.18, 0.1);
    c.bezierCurveTo(-0.25, 0.14, -0.6, 0.55 * breit, -0.95, 0.72 * breit);
    c.quadraticCurveTo(-0.78, 0.25 * breit, -0.62, 0);
    c.quadraticCurveTo(-0.78, -0.25 * breit, -0.95, -0.72 * breit);
    c.bezierCurveTo(-0.6, -0.55 * breit, -0.25, -0.14, 0.18, -0.1);
    c.closePath(); c.fill();
    c.restore();

    // Flossen: erst die hinteren (vom Körper verdeckt)
    function rueckenFinne() {
      const h = ruecken * f.finne;
      const a = an(rg, 0.36, Math.sign(h || 1) * dicke(f.profil, 0.36) * 0.8 * Math.abs(ruecken));
      const b = an(rg, 0.56, Math.sign(h || 1) * dicke(f.profil, 0.56) * 0.75 * Math.abs(ruecken));
      const spitze = an(rg, 0.55, (dicke(f.profil, 0.5) * Math.abs(ruecken) + f.finne * Math.abs(ruecken)) * Math.sign(h || 1));
      const v = an(rg, 0.40, (dicke(f.profil, 0.4) + f.finne * 0.62) * ruecken);
      const hi = an(rg, 0.52, (dicke(f.profil, 0.52) + f.finne * 0.45) * ruecken);
      c.fillStyle = f.haut;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.quadraticCurveTo(v.x, v.y, spitze.x, spitze.y);
      c.quadraticCurveTo(hi.x, hi.y, b.x, b.y);
      c.closePath(); c.fill();
    }
    function brustFlosse(seite, vorn) {
      const w = -0.75 * Math.PI / 2 - 0.2 + rolle * 1;   // Ansatz schräg unten
      const hoch = Math.sin(seite > 0 ? w : Math.PI - (-0.75 * Math.PI / 2 - 0.2) + rolle);
      if ((Math.cos(seite > 0 ? w : Math.PI - (-0.75 * Math.PI / 2 - 0.2) + rolle) >= 0) !== vorn) return;
      const d = dicke(f.profil, 0.27);
      const a = an(rg, 0.22, hoch * d * 0.62), b = an(rg, 0.34, hoch * d * 0.7);
      const lang = hoch * f.brust * (1 + Math.sin(o.phase * 0.5) * 0.08);
      const s = an(rg, 0.44 + (o.brust || 0) * 0.07, hoch * d * 0.75 + lang * (0.8 - Math.abs(o.brust || 0) * 0.15));
      const k1 = an(rg, 0.24, hoch * d + lang * 0.7), k2 = an(rg, 0.40, hoch * d + lang * 0.2);
      c.fillStyle = vorn ? f.haut : '#0c1324';
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.quadraticCurveTo(k1.x, k1.y, s.x, s.y);
      c.quadraticCurveTo(k2.x, k2.y, b.x, b.y);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(150,180,225,0.55)'; c.lineWidth = 0.04; c.stroke();
    }
    brustFlosse(1, false); brustFlosse(-1, false);
    rueckenFinne();

    // Körper
    function umriss() {
      c.beginPath();
      for (let i = 0; i <= N; i++) { const p = an(rg, i / N, dicke(f.profil, i / N)); c[i ? 'lineTo' : 'moveTo'](p.x, p.y); }
      for (let i = N; i >= 0; i--) { const p = an(rg, i / N, -dicke(f.profil, i / N)); c.lineTo(p.x, p.y); }
      c.closePath();
    }
    umriss();
    const licht = Math.cos(o.winkel) >= 0 ? 1 : -1;      // Licht kommt immer von oben
    const hg = c.createLinearGradient(0, 0.7 * licht, 0, -0.7 * licht);
    hg.addColorStop(0, f.hell); hg.addColorStop(0.35, f.haut); hg.addColorStop(1, f.dunkel);
    c.fillStyle = hg; c.fill();
    c.save();
    umriss(); c.clip();

    // Heller Bauch mit dem typischen Zipfel zur Flanke
    const bauch = streifen(-Math.PI / 2 + rolle, 1.12);
    if (bauch) {
      const bg = c.createLinearGradient(0, 0.45 * licht, 0, -0.62 * licht);
      bg.addColorStop(0, f.bauch); bg.addColorStop(0.55, f.bauch); bg.addColorStop(1, f.bauchSchatten);
      c.fillStyle = bg;
      band(c, f, rg, 0.0, 0.8, function (u, k) {
        const zipfel = Math.exp(-Math.pow((u - 0.63) / 0.085, 2)) * 0.6;
        const rand = Math.max(0, Math.min(1, (0.8 - u) / 0.1));
        let a = bauch[0] * 1.3, b = bauch[1];
        if (b < 0.6) b += zipfel;                        // Bauch unten
        if (a > -0.6) { a = bauch[0] - zipfel; b = bauch[1] * 1.3; }
        const m = (a + b) / 2, h = (b - a) / 2 * (0.35 + 0.65 * rand);
        return [m - h, m + h];
      });
      c.fill();
    }
    // Sattelfleck hinter der Rückenfinne
    const sattel = streifen(Math.PI / 2 + rolle - 0.6 * Math.sign(Math.cos(rolle) || 1), 0.3);
    if (sattel) {
      c.fillStyle = f.sattel; c.globalAlpha = 0.75;
      band(c, f, rg, 0.54, 0.7, function (u, k) {
        const m = (sattel[0] + sattel[1]) / 2, h = (sattel[1] - sattel[0]) / 2 * Math.sin(Math.PI * k);
        return [m - h, m + h];
      });
      c.fill(); c.globalAlpha = 1;
    }
    // Augenfleck und Auge auf beiden Seiten; sichtbar ist die zugewandte
    [0, 1].forEach(function (s) {
      const w = s ? Math.PI - 0.42 + rolle : 0.42 + rolle;
      const vorn = Math.cos(w);
      if (vorn <= 0.08) return;
      const hoch = Math.sin(w);
      const p = an(rg, 0.175, hoch * dicke(f.profil, 0.175));
      c.fillStyle = f.fleck;
      c.beginPath(); c.ellipse(p.x, p.y, 0.3, 0.135 * vorn + 0.01, p.a + 0.14 * Math.sign(Math.cos(rolle)), 0, 7); c.fill();
      const w2 = w - 0.3 * Math.sign(Math.cos(rolle) || 1);
      const q = an(rg, 0.105, Math.sin(w2) * dicke(f.profil, 0.105) * 0.8);
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(q.x, q.y, 0.1 * Math.min(1, vorn + 0.2), 0, 7); c.fill();
      c.fillStyle = '#0a1022';
      c.beginPath(); c.arc(q.x + 0.018, q.y, 0.068 * Math.min(1, vorn + 0.2), 0, 7); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(q.x + 0.045, q.y + 0.025 * Math.sign(Math.cos(rolle) || 1), 0.022, 0, 7); c.fill();
      // freundliches Lächeln
      const hinunter = -Math.sign(Math.cos(rolle) || 1);
      const m0 = an(rg, 0.015, hinunter * 0.06), m1 = an(rg, 0.075, hinunter * dicke(f.profil, 0.075) * 0.42), m2 = an(rg, 0.15, hinunter * dicke(f.profil, 0.15) * 0.3);
      c.strokeStyle = 'rgba(40,55,95,0.8)'; c.lineWidth = 0.045;
      c.beginPath(); c.moveTo(m0.x, m0.y); c.quadraticCurveTo(m1.x, m1.y, m2.x, m2.y); c.stroke();
    });
    // Glanz auf der jeweils oberen Seite (oben in der Welt)
    const oben = Math.cos(o.winkel) >= 0 ? 1 : -1;
    c.strokeStyle = f.glanz; c.globalAlpha = 0.3;
    [0.26, 0.12].forEach(function (breite) {
    c.lineWidth = breite;
    c.beginPath();
    for (let i = 0; i <= 14; i++) {
      const u = 0.1 + 0.55 * i / 14, p = an(rg, u, oben * dicke(f.profil, u) * 0.72);
      c[i ? 'lineTo' : 'moveTo'](p.x, p.y);
    }
    c.stroke();
    });
    c.globalAlpha = 1;
    c.restore();
    umriss(); c.strokeStyle = 'rgba(150,185,235,0.35)'; c.lineWidth = 0.035; c.stroke();

    brustFlosse(1, true); brustFlosse(-1, true);
    c.restore();
  }

  wurzel.Figur = { zeichnen: zeichnen, FIGUREN: FIGUREN };
})(this);
