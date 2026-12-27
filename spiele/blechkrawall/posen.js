// Bewegungen und Gelenke. Eine Pose ist: Hüfte, Neigung des Rumpfs, Ziele für Hände und Füße.
// Arme und Beine werden daraus als zwei starre Teile mit Gelenk berechnet. Alles "lokal": x nach vorn
// (zum Gegner), y nach oben, 0 = Boden unter der Mitte. Regeln und Zeichnung benutzen dieselben Punkte.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  const misch = (a, b, k) => a + (b - a) * k;
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
  const weich = k => k * k * (3 - 2 * k);
  const P = (x, y) => ({ x: x, y: y });

  // Eigene Winkelfunktionen aus reinem Malnehmen und Zusammenzählen. Math.sin, .cos, .hypot und .exp dürfen in
  // Safari und Chrome in der letzten Stelle verschieden sein. Zu zweit (gleichlauf.js) muss aber auf beiden
  // Geräten bis zur letzten Stelle dasselbe herauskommen. Darum in den Regeln nur diese hier benutzen.
  const VIERTEL = Math.PI / 2;
  function sinus(r) { const q = r * r; return r * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210))))))); }
  function kosinus(r) { const q = r * r; return 1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90 * (1 - q / 132 * (1 - q / 182)))))); }
  function sin(w) {
    const n = Math.floor(w / VIERTEL + 0.5), r = w - n * VIERTEL, v = ((n % 4) + 4) % 4;
    return v === 0 ? sinus(r) : v === 1 ? kosinus(r) : v === 2 ? -sinus(r) : -kosinus(r);
  }
  const cos = w => sin(w + VIERTEL);
  const laenge = (x, y) => Math.sqrt(x * x + y * y);
  // e hoch x, für kleine x (Auslaufen je Rechenschritt)
  function hoch(x) { let s = 1, g = 1; for (let i = 1; i < 14; i++) { g *= x / i; s += g; } return s; }

  function mischPose(a, b, k) {
    const o = {};
    for (const n in b) {
      const v = b[n];
      if (typeof v === 'number') o[n] = misch(a[n], v, k);
      else o[n] = P(misch(a[n].x, v.x, k), misch(a[n].y, v.y, k));
    }
    return o;
  }

  // Schulter einer Pose (lokal)
  function schulter(R, p) {
    return P(p.hx + sin(p.neigung) * R.rumpf * p.stauchen, p.hy + cos(p.neigung) * R.rumpf * p.stauchen);
  }

  function grundPose(R, atem) {
    const p = {
      hx: 0, hy: R.hueft + atem, neigung: 0.05, stauchen: 1, kopf: R.kopfAbstand, kopfKipp: 0,
      vH: P(0, 0), hH: P(0, 0),
      vF: P(R.beinAbstand, R.fuss * 0.5), hF: P(-R.beinAbstand, R.fuss * 0.5)
    };
    const s = schulter(R, p), arm = R.oberarm + R.unterarm;
    p.vH = P(s.x + arm * 0.6, s.y - arm * 0.38);
    p.hH = P(s.x + arm * 0.28 * R.hinterArm, s.y - arm * 0.3 * R.hinterArm);
    return p;
  }

  // Fuß beim Laufen: erste Hälfte am Boden (wandert genau so schnell nach hinten, wie der Körper vorankommt,
  // rutscht also nicht), zweite Hälfte schwingt er nach vorn.
  function schrittFuss(R, phase, mitte) {
    const S = R.schrittweite;
    let u = phase % 1; if (u < 0) u += 1;
    if (u < 0.5) return P(mitte + S * 0.5 - S * (u / 0.5), R.fuss * 0.5);
    const v = (u - 0.5) / 0.5;
    return P(mitte - S * 0.5 + S * weich(v), R.fuss * 0.5 + sin(Math.PI * v) * S * (0.32 + 0.14 * R.wucht));
  }

  // Sprungtritt: Knie an den Bauch, dann fliegt das gestreckte Bein voran, der Oberkörper lehnt zurück, das andere Bein ist angezogen.
  // Tritt aus dem Ducken: Er bleibt unten, stützt sich hinten ab und streckt das Bein flach über den Boden.
  function trittPose(R, f, p, ziel, holen, raus, zurueck) {
    const vor = raus * (1 - zurueck), arm = R.oberarm + R.unterarm, tief = f.y <= 0, boden = R.fuss * 0.5;
    const von = p.vF;
    if (tief) {
      p.neigung += -0.1 * holen - 0.3 * vor; p.hx += -R.fuss * 0.5 * holen + R.fuss * 0.9 * vor;
      const holX = R.beinAbstand * 0.7, x = misch(misch(von.x, holX, holen), ziel.x - R.fuss, raus);
      p.vF = P(misch(x, von.x, zurueck), misch(misch(boden, ziel.y, raus), boden, zurueck));
      const s = schulter(R, p);
      p.hH = P(misch(p.hH.x, s.x - arm * 0.55, holen * (1 - zurueck)), Math.max(R.hand, misch(p.hH.y, R.hand, holen * (1 - zurueck))));
      p.vH = P(misch(p.vH.x, s.x + arm * 0.45, vor), Math.max(R.hand, misch(p.vH.y, s.y + arm * 0.1, vor)));
      return p;
    }
    p.neigung += 0.18 * holen * (1 - raus) - 0.62 * vor; p.kopfKipp += 0.4 * vor;
    const holX = R.beinAbstand * 1.3, holY = p.hy - R.oberschenkel * 0.25;
    p.vF = P(misch(misch(von.x, holX, holen), ziel.x - R.fuss, raus), misch(misch(von.y, holY, holen), ziel.y, raus));
    p.vF = P(misch(p.vF.x, von.x, zurueck), misch(p.vF.y, von.y, zurueck));
    p.hF = P(misch(p.hF.x, -R.beinAbstand * 0.5, holen), misch(p.hF.y, p.hy - R.unterschenkel * 0.75, holen));
    const s = schulter(R, p);
    p.vH = P(misch(p.vH.x, s.x + arm * 0.35, vor), misch(p.vH.y, s.y + arm * 0.55, vor));
    p.hH = P(misch(p.hH.x, s.x - arm * 0.85 * R.hinterArm, vor), misch(p.hH.y, s.y + arm * 0.05, vor));
    return p;
  }

  function angriffPose(R, f, p, ziel) {
    const W = BK.WERTE, a = f.aktion, t = f.t, tHit = f.tHit;
    const auszug = tHit - W.strecken;            // bis hier wird ausgeholt
    const holen = weich(klemm(t / Math.max(0.02, auszug * 0.85), 0, 1));
    const raus = weich(klemm((t - auszug) / W.strecken, 0, 1));
    const zurueck = weich(klemm((t - tHit - W.halten) / Math.max(0.05, f.tEnde - tHit - W.halten), 0, 1));
    const vor = raus * (1 - zurueck), aus = holen * (1 - raus);
    const s0 = schulter(R, p);
    if (a === 'tritt' && (f.y > 0 || f.tief)) return trittPose(R, f, p, ziel, holen, raus, f.y > 0 ? klemm((zurueck - 0.5) * 2, 0, 1) : zurueck);
    if (a === 'schlag') {
      // Wucht (Kralle): deutlich sichtbar ausholen, Arm hoch hinter den Kopf, Oberkörper zurück
      const holX = s0.x - R.oberarm * (0.55 + 0.2 * R.wucht), holY = s0.y - R.oberarm * 0.1 + R.oberarm * 0.75 * R.wucht;
      p.neigung += -(0.22 + 0.16 * R.wucht) * aus + 0.24 * vor;
      p.hx += -R.fuss * 0.4 * aus + R.fuss * 0.8 * vor;
      const s = schulter(R, p);
      const zielX = ziel.x - R.hand, zielY = ziel.y;
      p.vH = P(misch(misch(p.vH.x, holX, holen), zielX, raus), misch(misch(p.vH.y, holY, holen), zielY, raus));
      p.vH = P(misch(p.vH.x, s.x + (R.oberarm + R.unterarm) * 0.55, zurueck), misch(p.vH.y, s.y - (R.oberarm + R.unterarm) * 0.35, zurueck));
      p.hH = P(p.hH.x - R.oberarm * 0.35 * vor, p.hH.y);
      p.kopfKipp += 0.12 * vor;
    } else {
      const boden = R.fuss * 0.5;
      p.neigung += (0.08 + 0.14 * R.wucht) * aus - 0.34 * vor;
      p.hx += -R.fuss * 0.6 * aus + R.fuss * 0.9 * vor;
      const holX = -R.beinAbstand * (0.4 + 0.8 * R.wucht), holY = boden + R.oberschenkel * (0.55 + 0.35 * R.wucht);
      const zielX = ziel.x - R.fuss, zielY = ziel.y;
      const x = misch(misch(p.vF.x, holX, holen), zielX, raus), y = misch(misch(p.vF.y, holY, holen), zielY, raus);
      const hinX = R.beinAbstand, hinY = boden;
      p.vF = P(misch(x, hinX, zurueck), misch(y, hinY, zurueck));
      const s = schulter(R, p);
      p.vH = P(misch(p.vH.x, s.x + R.oberarm * 0.5, vor), misch(p.vH.y, s.y - R.oberarm * 0.2, vor));
      p.hH = P(misch(p.hH.x, s.x - R.oberarm * 0.9 * R.hinterArm, vor), misch(p.hH.y, s.y - R.oberarm * 0.5, vor));
    }
    return p;
  }

  // Spezialangriff: erst Schwung holen (tiefer, Arme zurück, zittern), dann nach vorn.
  function spezialPose(R, f, p) {
    const art = f.art, holen = weich(klemm(f.t / 0.3, 0, 1)), raus = f.t >= f.tHit ? weich(klemm((f.t - f.tHit) / 0.08, 0, 1)) : 0;
    const arm = R.oberarm + R.unterarm, zittern = sin(f.t * 34) * 0.025 * holen * (1 - raus);
    const tief = (art === 'kuppel' ? 0.3 : art === 'lux' ? 0.04 : 0.14) * R.hueft;
    p.hy -= tief * holen * (1 - raus * 0.8);
    p.vF = P(R.beinAbstand * (1 + 0.6 * holen), R.fuss * 0.5); p.hF = P(-R.beinAbstand * (1 + 0.6 * holen), R.fuss * 0.5);
    const vor = art === 'bimmel' ? 0.34 : art === 'lux' ? -0.1 : -0.2;
    p.neigung += vor * holen * (1 - raus) + zittern + (art === 'bimmel' ? 0.36 : art === 'lux' || art === 'kuppel' ? 0 : 0.2) * raus;
    const s = schulter(R, p);
    let v, h;
    if (art === 'kuppel') {          // Arme anziehen, dann weit auseinander
      v = P(misch(s.x + arm * 0.35, s.x + arm * 0.9, raus), misch(s.y - arm * 0.5, s.y - arm * 0.05, raus));
      h = P(misch(s.x - arm * 0.2, s.x - arm * 0.9, raus), misch(s.y - arm * 0.5, s.y - arm * 0.05, raus));
    } else if (art === 'lux') {      // Arme zur Seite, Licht an
      v = P(s.x + arm * 0.75, s.y - arm * 0.5); h = P(s.x - arm * 0.6, s.y - arm * 0.5);
    } else if (art === 'kralle') {   // Greifarm weit zurück, dann ganz nach vorn
      v = P(misch(s.x - arm * 0.3, s.x + arm * 1.05, raus), misch(s.y + arm * 0.55, s.y - arm * 0.05, raus));
      h = P(s.x - arm * 0.35, s.y - arm * 0.25);
    } else if (art === 'bimmel') {   // Schultern voran
      v = P(s.x + arm * 0.45, s.y - arm * 0.45); h = P(s.x - arm * 0.75, s.y - arm * 0.15);
    } else {                         // Bo und Nebelhorn: ausholen und nach vorn stoßen
      v = P(misch(s.x - arm * 0.45, s.x + arm * 0.95, raus), misch(s.y - arm * 0.1, s.y - arm * 0.05, raus));
      h = P(misch(s.x - arm * 0.7, s.x + arm * 0.55, raus), misch(s.y - arm * 0.05, s.y - arm * 0.3, raus));
    }
    p.vH = P(misch(p.vH.x, v.x, holen), Math.max(R.hand + 2, misch(p.vH.y, v.y, holen)));
    p.hH = P(misch(p.hH.x, h.x, holen), Math.max(R.hand + 2, misch(p.hH.y, h.y, holen)));
  }

  // Ziel-Pose eines Kämpfers. "ziel" = wohin Faust oder Fuß im Treffermoment sollen (lokal).
  function zielPose(R, f, ziel) {
    const W = BK.WERTE;
    const atem = sin(f.uhr * (f.aktion === 'frei' ? 4.2 : 0)) * R.hueft * 0.018;
    let p = grundPose(R, atem);
    const luft = f.y > 0;

    if (f.aktion === 'sitzen' || f.aktion === 'umgeworfen') {
      const hy = R.bild === 'boje' ? R.rumpfR - R.rumpf * 0.5 - 2 : R.fuss + R.rumpfR * 0.55, bein = R.oberschenkel + R.unterschenkel;
      p.hx = -R.fuss; p.hy = hy; p.neigung = -0.28; p.kopfKipp = 0.5;
      p.vF = P(bein * 0.92, R.fuss * 0.5); p.hF = P(bein * 0.72, R.fuss * 0.5);
      const s = schulter(R, p);
      p.vH = P(s.x + R.unterarm * 0.7, R.hand + 2);
      p.hH = P(s.x - R.oberarm * 0.5, R.hand + 2);
      if (R.mass) p.vH.y = p.hH.y = R.mass.hand * 0.36 + 3;
      return p;
    }

    if (f.aktion === 'jubel') {
      // beide Arme hoch, federnd
      const h = Math.abs(sin(f.t * 6.5));
      p.hy = R.hueft * (0.93 + 0.08 * h); p.neigung = -0.04; p.kopfKipp = -0.15;
      const s = schulter(R, p), arm = R.oberarm + R.unterarm;
      // kurze Arme (Bo) ganz durchstrecken und weit auseinander, sonst sieht man den Jubel nicht
      const eng = R.wucht && !R.mass, hoch = eng ? 0.5 : 1.15, weit = eng ? 0.42 : 0.85;
      p.vH = P(s.x + arm * weit, s.y + arm * (hoch + 0.12 * h));
      p.hH = P(s.x - arm * weit * R.hinterArm, s.y + arm * (hoch + 0.12 * h) * R.hinterArm);
      return p;
    }

    if (f.aktion === 'haengt') {
      // am Magneten: Arme hoch, Beine baumeln und strampeln
      const z = sin(f.uhr * 11), s = schulter(R, p), arm = R.oberarm + R.unterarm, bein = (R.oberschenkel + R.unterschenkel) * 0.92;
      p.neigung = sin(f.uhr * 3.2) * 0.07;
      p.vF = P(R.beinAbstand + z * bein * 0.16, p.hy - bein); p.hF = P(-R.beinAbstand - z * bein * 0.16, p.hy - bein * 0.96);
      p.vH = P(s.x + arm * 0.5, s.y + arm * (0.42 + 0.08 * z)); p.hH = P(s.x - arm * 0.45 * R.hinterArm, s.y + arm * (0.42 - 0.08 * z) * R.hinterArm);
      return p;
    }

    if (luft) {
      const hoch = klemm(f.vy / R.sprung, -1, 1);
      p.vF = P(R.beinAbstand * 1.6, R.fuss * 0.5 + R.unterschenkel * (0.55 + 0.25 * hoch));
      p.hF = P(-R.beinAbstand * 0.8, R.fuss * 0.5 + R.unterschenkel * (0.3 + 0.2 * hoch));
      const s = schulter(R, p);
      p.vH = P(s.x + R.oberarm, s.y + R.oberarm * 0.3 * hoch);
      p.hH = P(s.x - R.oberarm * 0.8 * R.hinterArm, s.y + R.oberarm * 0.5 * hoch);
      p.neigung = 0.08;
    } else if (f.duckt) {
      const d = R.ducken;
      p.hy = d.hueft; p.neigung = d.neigung; p.stauchen = d.stauchen; p.kopf = d.kopfAbstand; p.hx = 0;
      p.vF = P(R.beinAbstand * 1.7, R.fuss * 0.5); p.hF = P(-R.beinAbstand * 1.7, R.fuss * 0.5);
      const s = schulter(R, p);
      p.vH = P(Math.max(s.x, 0) + R.oberarm, Math.max(R.hand, s.y - R.oberarm * 0.5));
      p.hH = P(s.x + R.oberarm * 0.3, Math.max(R.hand, s.y - R.oberarm * 0.6));
    } else if (f.lauf > 0) {
      const l = f.lauf;
      const vF = schrittFuss(R, f.phase, R.beinAbstand * 0.3), hF = schrittFuss(R, f.phase + 0.5, -R.beinAbstand * 0.3);
      p.vF = P(misch(p.vF.x, vF.x, l), misch(p.vF.y, vF.y, l));
      p.hF = P(misch(p.hF.x, hF.x, l), misch(p.hF.y, hF.y, l));
      // Wucht: schwerer Gang, sackt bei jedem Aufsetzen tief ein und hebt den Fuß höher
      const tief = R.hueft * (0.035 + 0.04 * R.wucht);
      const wipp = Math.abs(sin(f.phase * Math.PI * 2)) * tief * l;
      p.hy += wipp - tief * l;
      p.vH.x += sin(f.phase * Math.PI * 2) * R.oberarm * -0.12 * l; p.hH.x += sin(f.phase * Math.PI * 2) * R.oberarm * 0.2 * l;
      p.vH.y += wipp; p.hH.y += wipp;
    } else if (f.landT > 0) {
      const k = sin(Math.PI * klemm(f.landT / 0.14, 0, 1));
      p.hy -= R.hueft * 0.16 * k; p.vH.y -= R.hueft * 0.12 * k; p.hH.y -= R.hueft * 0.12 * k;
    }

    if (f.decken) {
      const s = schulter(R, p);
      p.neigung -= 0.07;      // nur wenig: die Deckung darf nicht wie Ausweichen wirken
      p.kopfKipp = 0.25;
      // beide Arme hoch vor den Körper, wie eine Wand
      p.vH = P(s.x + R.oberarm * 0.95 + R.hand * 0.8, s.y + R.kopfAbstand * 1.25);
      p.hH = P(s.x + R.oberarm * 0.8 + R.hand * 0.6, s.y - R.oberarm * 0.55);
    }

    if (f.aktion === 'schlag' || f.aktion === 'tritt') angriffPose(R, f, p, ziel);
    if (f.aktion === 'spezial') spezialPose(R, f, p);

    if (f.aktion === 'getroffen') {
      const k = 1 - weich(klemm(f.t / (f.benommen || 0.26), 0, 1)) * 0.7;
      p.neigung -= 0.42 * k; p.kopfKipp = -0.45 * k; p.hx -= R.fuss * 0.8 * k;
      const s = schulter(R, p);
      p.vH = P(s.x + R.oberarm * 0.5, s.y + R.oberarm * 0.5 * k);
      p.hH = P(s.x - R.oberarm * 0.8 * R.hinterArm, s.y + R.oberarm * 0.2);
    }
    return p;
  }

  // Zweiteiliges Glied von a nach b. "seite" bestimmt, wohin das Gelenk zeigt.
  function gelenk(a, b, l1, l2, dehnung, seite) {
    let dx = b.x - a.x, dy = b.y - a.y, d = laenge(dx, dy);
    if (d < 1e-4) { dx = 1e-4; dy = 0; d = 1e-4; }
    let k = 1;
    if (d > l1 + l2) { k = Math.min(dehnung, d / (l1 + l2)); }
    l1 *= k; l2 *= k;
    const max = l1 + l2, min = Math.abs(l1 - l2) + 0.5;
    const dd = klemm(d, min, max), ex = dx / d, ey = dy / d;
    const x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    return {
      start: P(a.x, a.y),
      knick: P(a.x + ex * x - ey * h * seite, a.y + ey * x + ex * h * seite),
      ende: P(a.x + ex * dd, a.y + ey * dd)
    };
  }

  // Alle Gelenkpunkte in lokalen Koordinaten.
  function skelett(R, p) {
    const s = schulter(R, p), h = P(p.hx, p.hy);
    const kn = p.neigung + p.kopfKipp * 0.6;
    const kopf = P(s.x + sin(kn) * p.kopf, s.y + cos(kn) * p.kopf);
    const vS = P(s.x + R.schulterX, s.y - 4), hS = P(s.x - R.schulterX, s.y - 2);
    const arm = (von, nach, k) => gelenk(von, nach, R.oberarm * k, R.unterarm * k, R.armDehnung, -1);
    // Das Knie zeigt nach vorn; würde es dabei im Boden stecken (tief geduckt), knickt es nach hinten
    const bein = (von, nach) => {
      const g = gelenk(von, nach, R.oberschenkel, R.unterschenkel, R.beinDehnung, 1);
      return g.knick.y >= Math.min(nach.y, R.beinR) ? g : gelenk(von, nach, R.oberschenkel, R.unterschenkel, R.beinDehnung, -1);
    };
    return {
      huefte: h, schulter: s, kopf: kopf, kopfKipp: kn, neigung: p.neigung, stauchen: p.stauchen,
      vArm: arm(vS, p.vH, 1), hArm: arm(hS, p.hH, R.hinterArm),
      vBein: bein(P(h.x + R.fuss * 0.4, h.y), p.vF), hBein: bein(P(h.x - R.fuss * 0.4, h.y), p.hF)
    };
  }

  // Trefferflächen (Kapseln: zwei Punkte und Radius), lokal. Arme zählen nicht.
  function koerper(R, sk) {
    const mitte = P((sk.huefte.x + sk.schulter.x) / 2, (sk.huefte.y + sk.schulter.y) / 2);
    // Die Boje wird beim Ducken flacher und breiter, wie gezeichnet
    const hoch = Math.min(1, sk.stauchen + 0.06), quer = R.rumpfR * (1 + (1 - hoch) * 0.45 - hoch);
    const liste = [
      R.bild === 'boje'
        ? { a: P(mitte.x - Math.max(0, quer), mitte.y + 3), b: P(mitte.x + Math.max(0.1, quer), mitte.y + 3), r: R.rumpfR * hoch }
        : { a: sk.huefte, b: sk.schulter, r: R.rumpfR },
      { a: sk.kopf, b: sk.kopf, r: R.kopfR },
      { a: sk.vBein.start, b: sk.vBein.knick, r: R.beinR }, { a: sk.vBein.knick, b: sk.vBein.ende, r: R.beinR },
      { a: sk.hBein.start, b: sk.hBein.knick, r: R.beinR }, { a: sk.hBein.knick, b: sk.hBein.ende, r: R.beinR }
    ];
    return liste;
  }

  // Punkt, mit dem zugeschlagen wird (lokal).
  function schlagPunkt(R, sk, art) {
    if (art === 'schlag') return { p: sk.vArm.ende, r: R.hand };
    return { p: sk.vBein.ende, r: R.fuss };
  }

  // Die Roboter aus gemalten Teilen: wo liegt welches Bild? Liste in Zeichenreihenfolge, je Teil eine Matrix
  // [a,b,c,d,e,f] von Bildpunkten auf Welteinheiten um den Fußpunkt (y nach unten, wie auf der Zeichenfläche).
  // Zeichnung und Umriss benutzen dieselbe Liste.
  const mal = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const schiebe = (x, y) => [1, 0, 0, 1, x, y];
  const drehe = w => [cos(w), sin(w), -sin(w), cos(w), 0, 0];
  const dehne = (x, y) => [x, 0, 0, y, 0, 0];

  function glieder(R, f, sk) {
    const M = R.mass, liste = [], U = p => ({ x: p.x, y: -p.y }), teil = n => BK.TEILE[f.art + '-' + n];
    // Teil zwischen zwei Gelenken: die Länge folgt den Gelenken, die Breite bleibt
    const strecke = (n, a, b, breit, hinten) => {
      const T = teil(n), vx = T.q[0] - T.p[0], vy = T.q[1] - T.p[1], l = laenge(vx, vy);
      let m = mal(schiebe(a.x, a.y), drehe(Math.atan2(b.y - a.y, b.x - a.x)));
      m = mal(m, dehne(Math.max(0.5, laenge(b.x - a.x, b.y - a.y)) / l, breit / T.b));
      liste.push({ n: n, hinten: hinten, m: mal(mal(m, drehe(-Math.atan2(vy, vx))), schiebe(-T.p[0], -T.p[1])) });
    };
    // Teil an einem Punkt, gedreht, mit fester Breite
    const setze = (n, a, w, breit, hinten) => {
      const T = teil(n), k = breit / T.b;
      liste.push({ n: n, hinten: hinten, m: mal(mal(mal(schiebe(a.x, a.y), drehe(w)), dehne(k, k)), schiebe(-T.p[0], -T.p[1])) });
    };
    const bein = (b, hinten) => {
      const a = U(b.start), n = U(b.knick), t = teil('fuss'), hoch = (t.q[1] - t.p[1]) * M.fuss / t.b;
      const e = U({ x: b.ende.x - M.fuss * 0.12, y: b.ende.y - R.fuss * 0.5 + hoch });
      const kipp = f.y > 0 || f.aktion === 'tritt' ? klemm(-(b.ende.y - R.fuss * 0.5) * 0.008, -0.7, 0.5) : 0;
      strecke('unterschenkel', n, e, M.bein * 0.9, hinten); setze('fuss', e, kipp, M.fuss, hinten); strecke('oberschenkel', a, n, M.bein, hinten);
    };
    const arm = (b, hinten) => {
      const a = U(b.start), n = U(b.knick), e = U(b.ende), w = Math.atan2(e.y - n.y, e.x - n.x);
      strecke('oberarm', a, n, M.arm, hinten); strecke('unterarm', n, e, M.arm * 0.92, hinten);
      setze('hand', { x: e.x - cos(w) * M.hand * 0.45, y: e.y - sin(w) * M.hand * 0.45 }, w, M.hand, hinten);
    };
    arm(sk.hArm, true); bein(sk.hBein, true); bein(sk.vBein, false);
    const s = U(sk.schulter), h = U({ x: sk.huefte.x, y: sk.huefte.y - M.rumpfU });
    const kopf = () => setze('kopf', U(sk.kopf), sk.kopfKipp, M.kopfB, false);
    // beim Leuchtturm steckt der Kopf oben auf dem Turm
    if (f.art === 'lux') { kopf(); strecke('rumpf', s, h, M.rumpfB, false); } else { strecke('rumpf', s, h, M.rumpfB, false); kopf(); }
    arm(sk.vArm, false);
    return liste;
  }

  // Kasten um alles, was bild.js von diesem Kämpfer zeichnet (Weltkoordinaten), ohne Schatten.
  function umriss(R, f) {
    const sk = skelett(R, f.pose);
    const o = { l: 1e9, r: -1e9, u: 0, o: -1e9 };
    const dazu = (p, r) => {
      const x = f.x + p.x * f.richtung, y = f.y + p.y;
      o.l = Math.min(o.l, x - r); o.r = Math.max(o.r, x + r); o.o = Math.max(o.o, y + r); o.u = Math.min(o.u, y - r);
    };
    if (R.bild === 'glieder') {
      for (const g of glieder(R, f, sk)) {
        const T = BK.TEILE[f.art + '-' + g.n], m = g.m;
        for (const [u, v] of [[0, 0], [T.b, 0], [0, T.h], [T.b, T.h]]) dazu(P(m[0] * u + m[2] * v + m[4], -(m[1] * u + m[3] * v + m[5])), 0);
      }
      o.u = Math.max(o.u, f.y - R.fuss);
      if (f.aktion === 'getroffen') { o.l -= 4; o.r += 4; }
      return o;
    }
    const kran = R.bild === 'kran';
    for (const a of [sk.vArm, sk.hArm]) { dazu(a.start, 14); dazu(a.knick, 14); dazu(a.ende, R.hand * (kran ? 2.2 : 1.5)); }
    for (const b of [sk.vBein, sk.hBein]) { dazu(b.start, kran ? 14 : 10); dazu(b.knick, kran ? 14 : 10); dazu(b.ende, R.fuss * (kran ? 1.85 : 2)); }
    dazu(sk.huefte, kran ? 24 : 12); dazu(sk.schulter, kran ? 18 : 12);
    if (!kran) dazu(P((sk.huefte.x + sk.schulter.x) / 2, (sk.huefte.y + sk.schulter.y) / 2 + 3), R.rumpfR * (1 + (1 - Math.min(1, sk.stauchen + 0.06)) * 0.45) + 4);
    dazu(sk.kopf, R.kopfR * (kran ? 1.75 : 1.55));
    // Lampe über dem Kopf
    dazu(P(sk.kopf.x + sin(sk.kopfKipp) * R.kopfR * 1.2, sk.kopf.y + cos(sk.kopfKipp) * R.kopfR * 1.2), R.kopfR * (kran ? 0.35 : 1.15));
    o.u = Math.max(o.u, f.y - R.fuss);      // unter die Sohle ragt nichts
    if (f.aktion === 'getroffen') { o.l -= 4; o.r += 4; }     // bild.js lässt ihn kurz zittern
    return o;
  }

  BK.Posen = { sin: sin, cos: cos, laenge: laenge, hoch: hoch, glieder: glieder, umriss: umriss, zielPose: zielPose, skelett: skelett, koerper: koerper, schlagPunkt: schlagPunkt, mischPose: mischPose, grundPose: grundPose, klemm: klemm };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
