// Die Figur auf dem Laufsteg geht: Jede Bildebene (1296 x 1728) liegt auf einem Netz, das über Gelenke
// gebogen wird (WebGL 1, keine neuen Bilder). Die ganze Figur wird nie gedreht, gespiegelt oder gestaucht.
// GANG.start(canvas) -> { ebenen(liste), zeichne(stellung), frei(), verloren() } oder null ohne WebGL.
//   liste: [{ bild, art, hinten }], art: koerper hose rock kleid anzug schuhe oben haar kopf kette tasche ruecken
//   stellung: { ph (1 = ein Schritt), st (0 stehen, 1 gehen), ruhe, lam, pose: { h, s, a, v } }
//   oder { stand: 1 }: das ruhige Standbild beim Gestalten (Haltung nach einer Vorlage der lokalen Bild-KI)
(function (root) {
  'use strict';
  var W = 1296, H = 1728, Z = 24, MX = 648;
  var SOHLE = 1640;          // Bildzeile, auf der die Sohlen stehen
  var SCHRITT = 55;          // halbe Schrittlänge des Knöchels in Bildpunkten
  var FUSSSTRECK = 0.12;     // der vordere Fuß wirkt etwas größer
  var KNOECHELY = 1535;
  var SOHLENWEG = SCHRITT + FUSSSTRECK * (SOHLE - KNOECHELY); // so weit wandert die Sohle je Einheit z
  var OBEN = 42, HOCH = 1650; // Bildausschnitt der Zeichenfläche (ganze Breite)

  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  // Abbildung: Strecke A->B auf A2->B2, quer unverändert
  function seg(A, B, A2, B2) {
    var ux = B[0] - A[0], uy = B[1] - A[1], l = Math.hypot(ux, uy), vx = B2[0] - A2[0], vy = B2[1] - A2[1], m = Math.hypot(vx, vy), s = m / l;
    var a = ux / l, b = uy / l, c = vx / m, d = vy / m;
    var p = s * c * a + d * b, q = s * c * b - d * a, r = s * d * a - c * b, t = s * d * b + c * a;
    return [p, q, r, t, A2[0] - p * A[0] - q * A[1], A2[1] - r * A[0] - t * A[1]];
  }
  function rot(cx, cy, g, dx, dy) {
    var w = g * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
    return [c, -s, s, c, cx - c * cx + s * cy + dx, cy - s * cx - c * cy + dy];
  }
  function mal(m, n) {
    return [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
      m[0] * n[4] + m[1] * n[5] + m[4], m[2] * n[4] + m[3] * n[5] + m[5]];
  }
  function auf(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[4], m[2] * p[0] + m[3] * p[1] + m[5]]; }

  var G = { schulter: [-150, 450], ellbogen: [-220, 680], hand: [-366, 860], huefte: [-60, 900], knie: [-56, 1240], knoechel: [-50, KNOECHELY] };
  function P(n, s) { return [MX + (s < 0 ? G[n][0] : -G[n][0]), G[n][1]]; }
  var GRIFF = [275, 995]; // hier hält die linke Hand die Tasche

  // Wachstum je Schlag, bei dem der aufgesetzte Fuß stehen bleibt. k: Bildschirmpunkte je Bildpunkt bei
  // voller Größe, d: Abstand Sohle - Horizont bei voller Größe (Bildschirmpunkte).
  function lambda(k, d) { return 2 * Math.log(1 + k * SOHLENWEG / d); }

  // Fuß im Doppelschritt: p in [0, 0.5) steht (ein Schlag), sonst schwingt er vor. z: 1 vorn, etwa -1 hinten.
  // Beim Stehen folgt z genau der Größenänderung, deshalb rutscht der Fuß nicht.
  function fuss(p, lam) {
    var A = 1 / (Math.exp(lam / 2) - 1), hinten = -Math.exp(-lam / 2), e;
    if (p < 0.5) { e = Math.exp(-lam * (2 * p - 0.5)); return { z: A * (e - 1), x: e, heb: 0 }; }
    var u = sm(0, 1, (p - 0.5) * 2), x0 = Math.exp(-lam / 2), x1 = Math.exp(lam / 2);
    return { z: hinten + (1 - hinten) * u, x: x0 + (x1 - x0) * u, heb: 90 * Math.sin(2 * Math.PI * (p - 0.5)) };
  }

  // Standbild: Arme locker neben dem Körper, Gewicht auf dem im Bild rechten Bein, das andere leicht zur Seite.
  function standbild(o) {
    var B = [], gr = Math.PI / 180, m = o.weit ? 0.4 : 1; // weite Kleider neigen sich kaum, sonst ragt die Schleppe aus dem Bild
    B[0] = rot(MX, 880, -3.4 * m, o.weit ? -8 : 18, 4);
    B[1] = mal(B[0], rot(MX, 790, 5.8 * m, -12 * m, 0));
    B[2] = mal(B[1], rot(MX, 390, -4.2 * m, 0, 0));
    [-1, 1].forEach(function (s) {
      var i = s < 0 ? 3 : 6, j = s < 0 ? 9 : 12;
      var s0 = P('schulter', s), e0 = P('ellbogen', s), h0 = P('hand', s), sch = auf(B[1], s0);
      var wo = o.weit ? 13 : s < 0 ? 14 : 9, wu = o.weit ? 25 : s < 0 ? -1 : 9;
      var e = [sch[0] + s * Math.sin(wo * gr) * 240, sch[1] + Math.cos(wo * gr) * 240];
      var h = [e[0] + s * Math.sin(wu * gr) * 228, e[1] + Math.cos(wu * gr) * 228];
      var dreh = (wu - 39) * -s * 0.85;
      if (s < 0) B.taschenDreh = dreh;
      B[i] = seg(s0, e0, sch, e); B[i + 1] = seg(e0, h0, e, h);
      B[i + 2] = rot(h0[0], h0[1], dreh, h[0] - h0[0], h[1] - h0[1]);
      var u0 = P('huefte', s), k0 = P('knie', s), f0 = P('knoechel', s), hu = auf(B[0], u0);
      var f = [f0[0] + (s < 0 ? -34 : 10) * m, f0[1] + (s < 0 ? 8 : 0)];
      var kn = [(hu[0] + f[0]) / 2 + (s < 0 ? -26 : 8) * m, k0[1] + (s < 0 ? -2 : 0)];
      B[j] = seg(u0, k0, hu, kn); B[j + 1] = seg(k0, f0, kn, f);
      B[j + 2] = [1, 0, 0, 1, f[0] - f0[0], f[1] - f0[1]];
    });
    var griff = auf(B[5], GRIFF);
    B[15] = rot(GRIFF[0], GRIFF[1], 0.35 * B.taschenDreh, griff[0] - GRIFF[0], griff[1] - GRIFF[1]);
    B.kb = B.k = B.S = B.S2 = B.w = B.schwung = 0; B.C = 1; B.vorn = 1;
    return B;
  }

  // Knochen: 0 Becken, 1 Rumpf, 2 Kopf, 3/6 Oberarm, 4/7 Unterarm, 5/8 Hand, 9/12 Oberschenkel,
  // 10/13 Unterschenkel, 11/14 Fuß, 15 Tasche. Seite -1 = im Bild links.
  function haltung(o) {
    if (o.stand) return standbild(o);
    var ph = o.ph, kb = o.st, k = Math.max(kb, o.ruhe || 0), lam = o.lam || 0.16, pose = o.pose || {};
    var ph2 = pose.h || 0, ps = pose.s || 0, pa = pose.a || 0, pv = pose.v || 0;
    var w = Math.PI * ph, S = Math.sin(w), C = Math.cos(w), B = [];
    var vor = Math.abs(pv), schritt = Math.abs(ps), huefte = Math.abs(ph2);
    var gewichtX = (42 * ph2 + 56 * ps - 22 * pv) * (o.weit ? 0.4 : 1); // weite Röcke bleiben neben den Knöpfen
    B[0] = rot(MX, 880, -2.6 * S * k - 3 * ph2 - 1.2 * ps, -15 * S * k + gewichtX, -9 * Math.abs(S) * k + 7 * k + 5 * huefte);
    B[1] = mal(B[0], rot(MX, 790, 4.2 * S * k + 6 * ph2 + 2 * ps - 1.5 * pv, -10 * ph2 - 6 * ps, 0));
    B[2] = mal(B[1], rot(MX, 390, -1.8 * S * k + 0.8 * C * k - 4.5 * ph2 - 3 * pa, 0, 0));
    var gr = Math.PI / 180;
    [-1, 1].forEach(function (s) {
      var i = s < 0 ? 3 : 6, j = s < 0 ? 9 : 12, v = s * C; // v = 1: dieser Arm ist vorn (Gegenbein vorn)
      var sch = auf(B[1], P('schulter', s)), e0 = P('ellbogen', s), h0 = P('hand', s), s0 = P('schulter', s);
      var aus = Math.max(0, s * pa);                       // Hand schwungvoll nach außen
      var stemm = Math.max(0, s * ph2) * (1 - Math.min(1, Math.abs(pa) * 2)); // Hand an die Hüfte, Seite der Hüfte
      // Auch im Stehen hängen die Arme locker; in den Posen gilt die Stellung der Figur
      var ka = k + Math.max(0, 0.85 - k) * (1 - Math.min(1, aus + stemm));
      function mix(a, b) { return a + (b - a) * ka; }
      var wo = mix(17, o.weit ? 14 - 0.8 * v : 8.5 - 0.6 * v), wu = mix(39, o.weit ? 30 - 3 * v : 11 - 5.5 * v);
      var lo = 240 * mix(1, 1 - 0.02 * v * v), lu = 232 * mix(1, v > 0 ? 1 - 0.09 * v : 1 + 0.05 * v);
      if (o.tasche && s < 0) { aus *= 0.25; stemm = 0; }   // die Tasche bleibt unten
      wo += (o.weit ? 40 : 38) * aus + (o.weit ? 22 : 27) * stemm;
      wu += 68 * aus - (o.weit ? 46 : 68) * stemm;
      lu *= 1 - 0.1 * stemm;
      var e = [sch[0] + s * Math.sin(wo * gr) * lo, sch[1] + Math.cos(wo * gr) * lo];
      var h = [e[0] + s * Math.sin(wu * gr) * lu, e[1] + Math.cos(wu * gr) * lu];
      B[i] = seg(s0, e0, sch, e); B[i + 1] = seg(e0, h0, e, h);
      var haelt = o.tasche && s < 0 ? 0.35 : 1;          // die Hand mit der Tasche bewegt sich ruhiger
      var dreh = (wu - 39) * -s * 0.85 + s * (17 * Math.sin(w + (s < 0 ? 0 : Math.PI) - 0.9) + 4 * Math.sin(2 * w)) * k * (1 - stemm) * haelt
        - s * 24 * aus - s * 30 * stemm;
      if (s < 0) B.taschenDreh = dreh;
      B[i + 2] = rot(h0[0], h0[1], dreh, h[0] - h0[0], h[1] - h0[1]);
      // Bein
      var q = (o.phBein === undefined ? ph : Math.min(ph, o.phBein)) * Math.PI + (s < 0 ? 0 : Math.PI), p = ((q / (2 * Math.PI)) % 1 + 1) % 1, F = fuss(p, lam);
      var z = F.z * kb, heb = F.heb * kb;
      var hu = auf(B[0], P('huefte', s)), k0 = P('knie', s), f0 = P('knoechel', s);
      var fx = f0[0] + (MX + s * 20 * F.x - f0[0]) * kb;
      var seit = Math.max(0, s * ps), bein = Math.max(0, s * pv);
      fx += s * 150 * seit;                                       // Schritt zur Seite
      fx += (MX - s * 4 - fx) * bein;                            // ein Bein vor
      z += 0.7 * bein;
      heb += 34 * 4 * seit * (1 - Math.min(1, seit)) + 34 * 4 * bein * (1 - Math.min(1, bein));
      // Beim Anhalten setzt der hintere Fuß einmal auf
      heb += (o.setzen || 0) * (z < 0 ? 34 : 14);
      var f = [fx, f0[1] + SCHRITT * z - heb];
      var kn = [(hu[0] + f[0]) / 2 + s * (2 + heb * 0.06) - 3 * S * k - s * 16 * bein, hu[1] + (k0[1] - 900) * (1 + 0.055 * z) - heb * 0.10];
      B[j] = seg(P('huefte', s), k0, hu, kn); B[j + 1] = seg(k0, f0, kn, f);
      var fy = 1 + FUSSSTRECK * z - 0.0022 * heb;
      B[j + 2] = [1, 0, 0, fy, f[0] - f0[0], f[1] - fy * f0[1]];
    });
    var griff = auf(B[5], GRIFF); // die Tasche hängt am Griff und pendelt nur leicht
    B[15] = rot(GRIFF[0], GRIFF[1], 0.35 * B.taschenDreh + 3 * S * k + 3 * ph2, griff[0] - GRIFF[0], griff[1] - GRIFF[1]);
    B.kb = kb; B.S = S; B.C = C; B.k = k; B.w = w; B.S2 = -Math.sin(Math.PI * (ph - 0.28)); B.vorn = pv ? (pv > 0 ? 1 : -1) : (C > 0 ? -1 : 1);
    B.schwung = (o.schwung || 0);
    return B;
  }

  // Rechts von dieser Linie (gespiegelt: links davon) liegt der Arm
  var ARM = [[400, 541], [580, 521], [640, 508], [700, 497], [850, 464], [1010, 425]];
  function armlinie(y) {
    if (y <= 400) return 541;
    for (var i = 1; i < ARM.length; i++) if (y <= ARM[i][0]) { var a = ARM[i - 1], b = ARM[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
    return 0;
  }
  // Abstand vom Unterarm (Ellbogen -> Hand, gespiegelt auf die linke Seite)
  function amArm(xl, y) {
    var ax = 428, ay = 680, bx = 270, by = 885, vx = bx - ax, vy = by - ay;
    var t = Math.max(0, Math.min(1, ((xl - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(xl - ax - t * vx, y - ay - t * vy);
  }

  // Gewichte eines Punkts. arm: 0..1 (schon berechnet), bein: Seite oder 0
  function gewicht(x, y, art, bein, arm) {
    var g = [];
    function n(b, w) { if (w > 0.001) g.push(b, w); }
    if (art === 'kopf') { n(2, 1); return g; }
    if (art === 'haar') { var r0 = sm(330, 600, y); n(2, 1 - 0.75 * r0); n(1, 0.75 * r0); return g; }
    if (art === 'tasche') { var t0 = sm(965, 1110, y); n(5, 1 - t0); n(15, t0); return g; }
    var s = x < MX ? -1 : 1, xl = s < 0 ? x : 2 * MX - x;
    if (bein) {
      var j = bein < 0 ? 9 : 12, a = sm(870, 1010, y), b = sm(1190, 1290, y), c = sm(1515, 1560, y);
      n(0, 1 - a); n(j, a * (1 - b)); n(j + 1, a * b * (1 - c)); n(j + 2, a * b * c); return g;
    }
    var i = s < 0 ? 3 : 6, ax = -0.63, ay = 0.776, t = (xl - 428) * ax + (y - 680) * ay, u = (xl - 282) * ax + (y - 860) * ay;
    var f = sm(-38, 38, t), h = sm(-16, 22, u);
    n(i, arm * (1 - f)); n(i + 1, arm * f * (1 - h)); n(i + 2, arm * f * h);
    var rest = 1 - arm, kopf = art === 'koerper' || art === 'kette' ? 1 - sm(345, 425, y) : 0, r = 1 - sm(700, 880, y);
    n(2, rest * kopf); n(1, rest * (1 - kopf) * r); n(0, rest * (1 - kopf) * (1 - r));
    return g;
  }

  // Lange Ärmel eines Kleids vom Rock trennen (pixelgenau), damit beim Bewegen nichts einreißt.
  // Ergebnis: [Kleid ohne Ärmel unterhalb der Achsel, Ärmel] oder null bei kurzen Ärmeln.
  var AB = 640;
  function aermelTrennen(bild) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'); x.drawImage(bild, 0, 0, W, H);
    var von = AB - 20, hoch = 1040 - von;
    var d = x.getImageData(0, von, W, hoch), D = d.data, aus = x.createImageData(W, hoch), A = aus.data, gefunden = 0;
    for (var z = 0; z < hoch; z++) {
      var y = von + z;
      [1, -1].forEach(function (s) {
        var lauf = -1, nah = 1e9;
        for (var xl = 0; xl <= MX; xl++) {
          var px = s > 0 ? xl : W - 1 - xl, voll = xl < MX && D[(z * W + px) * 4 + 3] > 8;
          if (voll) { if (lauf < 0) { lauf = xl; nah = 1e9; } nah = Math.min(nah, amArm(xl, y)); continue; }
          if (lauf < 0) continue;
          // ein Stück, das die Mitte nicht erreicht und am Unterarm liegt
          if (xl < MX && nah < 70 && xl < armlinie(y) + 45) {
            for (var q = lauf; q < xl; q++) {
              var n = (z * W + (s > 0 ? q : W - 1 - q)) * 4;
              A[n] = D[n]; A[n + 1] = D[n + 1]; A[n + 2] = D[n + 2]; A[n + 3] = D[n + 3];
              if (y >= AB + 4) { D[n + 3] = 0; if (y > 760) gefunden++; }
            }
          }
          lauf = -1;
        }
      });
    }
    if (gefunden < 1500) return null;
    x.putImageData(d, 0, von);
    var e = document.createElement('canvas'); e.width = W; e.height = H;
    e.getContext('2d').putImageData(aus, 0, von);
    return [c, e];
  }

  // Netz einer Ebene: Teile rumpf, bein-1, bein1, arm. alpha: kleines Deckungsbild (aw x ah)
  function netz(art, alpha, aw, ah) {
    var beine = art === 'koerper' || art === 'hose' || art === 'schuhe' || art === 'anzug';
    var T = { rumpf: [], 'bein-1': [], bein1: [], arm: [] }, V = [], K = new Map();
    function deckt(x, y) {
      var i = Math.floor(x / W * aw), j = Math.floor(y / H * ah);
      return i >= 0 && j >= 0 && i < aw && j < ah && alpha[j * aw + i] > 24;
    }
    function armAnteil(x, y) {
      if (art === 'hose' || art === 'rock' || art === 'kette' || art === 'haar' || art === 'kopf' || art === 'tasche' || art === 'ruecken' || y <= 395 || y >= 1040) return 0;
      var xl = x < MX ? x : 2 * MX - x;
      var wd = y < 560 ? 46 : y < 640 ? 46 - (y - 560) * 0.5 : 6, a = sm(-wd, wd, armlinie(y) - xl);
      if (art === 'aermel') return y < 640 ? a : 1;       // ausgeschnittener langer Ärmel
      if (art === 'kleid' && y > 640) return a * (1 - sm(672, 720, y));
      return a;
    }
    function pt(x, y, b) {
      var k = x + '_' + y + '_' + b;
      if (K.has(k)) return K.get(k);
      V.push({ x: x, y: y, g: gewicht(x, y, art === 'anzug' ? 'oben' : art, b, b ? 0 : armAnteil(x, y)) });
      K.set(k, V.length - 1);
      return V.length - 1;
    }
    function voll(x, y) {
      var x0 = Math.max(0, Math.floor((x - 2) / W * aw)), x1 = Math.min(aw - 1, Math.ceil((x + Z + 2) / W * aw));
      var y0 = Math.max(0, Math.floor((y - 2) / H * ah)), y1 = Math.min(ah - 1, Math.ceil((y + Z + 2) / H * ah));
      for (var j = y0; j <= y1; j++) for (var i = x0; i <= x1; i++) if (alpha[j * aw + i] > 2) return true;
      return false;
    }
    for (var y = 0; y < H; y += Z) for (var x = 0; x < W; x += Z) {
      if (!voll(x, y)) continue;
      var mx = x + Z / 2, xl = mx < MX ? mx : 2 * MX - mx, b = 0;
      if (beine && y >= 864 && !(art !== 'schuhe' && y < 1040 && xl < armlinie(y) - 4)) b = mx < MX ? -1 : 1;
      var q = [pt(x, y, b), pt(x + Z, y, b), pt(x, y + Z, b), pt(x + Z, y + Z, b)];
      var teil = b ? 'bein' + b : 'rumpf';
      if (!b && y >= 390 && armAnteil(mx, y + Z / 2) > 0.5) teil = 'arm';
      if (art === 'tasche') teil = 'arm';
      T[teil].push(q[0], q[1], q[2], q[1], q[3], q[2]);
    }
    return { V: V, T: T, art: art };
  }

  function biege(N, B, aus) {
    var V = N.V, k = B.k, stoff = N.art === 'rock' || N.art === 'kleid' || N.art === 'ruecken', haar = N.art === 'haar';
    for (var i = 0; i < V.length; i++) {
      var v = V[i], g = v.g, X = 0, Y = 0;
      for (var j = 0; j < g.length; j += 2) {
        var m = B[g[j]], w = g[j + 1];
        X += w * (m[0] * v.x + m[1] * v.y + m[4]); Y += w * (m[2] * v.x + m[3] * v.y + m[5]);
      }
      if (stoff && v.y > 820) { // Stoff schwingt nach, Knie drücken von innen
        var t = (v.y - 820) / 760, r = (v.x - MX) / 300;
        X += k * (B.S2 * 26 * t * t * 1.4 + Math.sin(v.x / 70 + B.w * 2) * 5 * t) + k * r * 9 * t * Math.cos(B.w * 2) - B.schwung * 34 * t * t;
        Y += k * (-B.S2 * r * 13 * t + 5 * t * Math.cos(B.w * 2 + r * 2));
      }
      if (haar && v.y > 330) {
        var th = Math.min(1, (v.y - 330) / 330);
        X += k * B.S2 * 13 * th - B.schwung * 18 * th; Y += k * 4 * th * Math.cos(B.w * 2);
      }
      aus[2 * i] = X; aus[2 * i + 1] = Y;
    }
  }

  var VS = 'attribute vec2 p,q;varying vec2 u;varying vec2 o;uniform vec4 a;void main(){u=q;vec2 c=p*a.xy+a.zw;o=vec2(c.x*.5+.5,.5-c.y*.5);gl_Position=vec4(c,0.,1.);}';
  // Licht wie in 1.7: violette Schattenkanten links und rechts, warmer Schein oben
  var FS = 'precision mediump float;varying vec2 u;varying vec2 o;uniform sampler2D t;uniform float h;uniform float l;void main(){' +
    'vec4 c=texture2D(t,u);vec3 f=c.rgb*(1.-(1.-h)*smoothstep(.53,.66,u.y));float x=(o.x-.5)*1.516+.5;' +
    'float s=l*(x<.36?.26*(1.-clamp((x-.12)/.24,0.,1.)):.22*clamp((x-.68)/.2,0.,1.));' +
    'f=mix(f,vec3(.176,.071,.227)*c.a,s);' +
    'float d=length(vec2((o.x-.47)*1296./1650.,o.y-.24))/.55;float w=l*.22*clamp(1.-d,0.,1.);' +
    'f=mix(f,vec3(1.,.933,.804)*c.a,w);gl_FragColor=vec4(f,c.a);}';

  function start(cv) {
    var gl = null;
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true }); } catch (e) { gl = null; }
    if (!gl) return null;
    var weg = false, E = [], lp, lq, la, lh, ll, pr;
    function bauen() {
      function sh(typ, quelle) {
        var o = gl.createShader(typ); gl.shaderSource(o, quelle); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(o));
        return o;
      }
      pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('Programm: ' + gl.getProgramInfoLog(pr));
      gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      lp = gl.getAttribLocation(pr, 'p'); lq = gl.getAttribLocation(pr, 'q'); la = gl.getUniformLocation(pr, 'a'); lh = gl.getUniformLocation(pr, 'h'); ll = gl.getUniformLocation(pr, 'l');
      gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(lq);
    }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); weg = true; });
    cv.addEventListener('webglcontextrestored', function () { weg = false; E = []; try { bauen(); } catch (x) { weg = true; } });
    try { bauen(); } catch (e) { return null; }

    function weg1(N) {
      gl.deleteTexture(N.tex); gl.deleteBuffer(N.uv); gl.deleteBuffer(N.pb);
      Object.keys(N.ib).forEach(function (t) { gl.deleteBuffer(N.ib[t]); });
    }
    function frei() { E.forEach(weg1); E = []; }
    function ebene(e) {
      var aw = 324, ah = 432;
      var c = document.createElement('canvas'); c.width = aw; c.height = ah;
      var x = c.getContext('2d'); x.drawImage(e.bild, 0, 0, aw, ah);
      var d = x.getImageData(0, 0, aw, ah).data, al = new Uint8Array(aw * ah);
      for (var i = 0; i < al.length; i++) al[i] = d[4 * i + 3];
      c.width = c.height = 0; // Hilfsbild sofort freigeben (iPad)
      var N = netz(e.art, al, aw, ah);
      N.hinten = !!e.hinten;
      N.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, N.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e.bild);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
        .forEach(function (v) { gl.texParameteri(gl.TEXTURE_2D, v[0], v[1]); });
      var uv = new Float32Array(N.V.length * 2);
      N.V.forEach(function (v, i) { uv[2 * i] = v.x / W; uv[2 * i + 1] = v.y / H; });
      N.uv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, N.uv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      N.pos = new Float32Array(N.V.length * 2); N.pb = gl.createBuffer(); N.ib = {};
      Object.keys(N.T).forEach(function (t) {
        N.ib[t] = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, N.ib[t]);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(N.T[t]), gl.STATIC_DRAW);
      });
      // Weite Röcke: Arme weiter weg halten
      N.weit = false;
      if (e.art === 'rock' || e.art === 'kleid') {
        [880, 950, 1010].forEach(function (y) {
          var j = Math.floor(y / H * ah);
          for (var i = 0; i < Math.floor(430 / W * aw); i++) if (al[j * aw + i] > 24) { N.weit = true; break; }
        });
      }
      return N;
    }
    // Alles vorbereiten. Ebenen mit gleichem Schlüssel wie beim letzten Mal bleiben auf der Grafikkarte.
    function ebenen(liste) {
      var alt = E, neu = [], tmp = [];
      E = [];
      try {
        liste.forEach(function (e) {
          var da = e.key ? alt.filter(function (N) { return N.key === e.key; }) : [];
          if (e.bild.getContext) tmp.push(e.bild);
          if (da.length) { alt = alt.filter(function (N) { return N.key !== e.key; }); neu = neu.concat(da); return; }
          var zwei = e.art === 'kleid' ? aermelTrennen(e.bild) : null;
          (zwei ? [{ bild: zwei[0], art: 'kleid' }, { bild: zwei[1], art: 'aermel' }] : [e]).forEach(function (x) {
            var N = ebene(x);
            N.key = e.key; neu.push(N);
            if (zwei) tmp.push(x.bild);
          });
        });
      } finally {
        alt.forEach(weg1);
        E = neu;
        // Die großen Hilfsbilder liegen jetzt auf der Grafikkarte: Speicher freigeben
        tmp.forEach(function (c) { c.width = c.height = 0; });
      }
      if (gl.getError() !== gl.NO_ERROR) { frei(); throw new Error('WebGL'); }
    }
    function teil(N, t) {
      if (!N.T[t].length) return;
      gl.bindTexture(gl.TEXTURE_2D, N.tex);
      gl.bindBuffer(gl.ARRAY_BUFFER, N.pb); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, N.uv); gl.vertexAttribPointer(lq, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, N.ib[t]);
      gl.drawElements(gl.TRIANGLES, N.T[t].length, gl.UNSIGNED_SHORT, 0);
    }
    function oben(N) { return N.art === 'haar' || N.art === 'kopf' || N.art === 'tasche'; }
    function zeichne(o) {
      if (weg) return null;
      o.weit = E.some(function (N) { return N.weit; });
      o.tasche = E.some(function (N) { return N.art === 'tasche'; });
      var B = haltung(o);
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(la, 2 / W, -2 / HOCH, -1, 1 + 2 * OBEN / HOCH);
      E.forEach(function (N) { biege(N, B, N.pos); gl.bindBuffer(gl.ARRAY_BUFFER, N.pb); gl.bufferData(gl.ARRAY_BUFFER, N.pos, gl.DYNAMIC_DRAW); });
      gl.uniform1f(lh, 1); gl.uniform1f(ll, o.stand ? 0 : 1); // Bühnenlicht nur auf dem Laufsteg
      E.forEach(function (N) { if (N.hinten) { teil(N, 'rumpf'); teil(N, 'arm'); } }); // hintere Hutkrempe
      E.forEach(function (N) { if (N.art === 'koerper') teil(N, 'rumpf'); });
      [-B.vorn, B.vorn].forEach(function (s) {
        gl.uniform1f(lh, s === B.vorn ? 1 : 1 - 0.2 * Math.abs(B.C) * B.kb);
        E.forEach(function (N) { teil(N, 'bein' + s); });
      });
      gl.uniform1f(lh, 1);
      E.forEach(function (N) { if (N.art !== 'koerper' && !oben(N) && !N.hinten) teil(N, 'rumpf'); });
      E.forEach(function (N) { if (!oben(N)) teil(N, 'arm'); });
      E.forEach(function (N) { if (oben(N) && !N.hinten) { teil(N, 'rumpf'); teil(N, 'arm'); } });
      return B;
    }
    return { ebenen: ebenen, zeichne: zeichne, frei: frei, verloren: function () { return weg; }, weit: function () { return E.some(function (N) { return N.weit; }); } };
  }
  root.GANG = { start: start, haltung: haltung, lambda: lambda, fuss: fuss, SOHLE: SOHLE, OBEN: OBEN, HOCH: HOCH, BREITE: W, MX: MX };
})(this);
