// Der Fahrer lenkt mit: In der Kurve neigt sich der Helm zur Innenseite, Schultern und Arme drehen mit dem Lenkrad.
// Kein eigenes Bild noetig: Die Stelle mit dem Fahrer wird aus dem fertigen Fahrzeugbild weich verschoben.
// Angaben je Welt im Feld fahrzeuge.fahrer, alles in Bildpunkten des grauen Fahrzeugbildes:
//   feld:  [links, oben, rechts, unten]  nur hier bewegt sich etwas (z. B. die Heckscheibe)
//   offen: true = ueber dem Feld ist freie Luft (sonst wird der Rand weitergemalt, z. B. hinter einer Scheibe)
//   helme: [{ x, y, rx, ry, rand, hals, kipp, schub, tief }]  Mitte, Halbachsen, weicher Rand, Drehpunkt (Hoehe), Kippwinkel, Versatz, Absenken
//   arme:  { x, y, rx, ry, rand, hoch, schub }  Schultern und Haende: aussen um "hoch" auf und ab, alles um "schub" zur Seite

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Fahrer = (function () {
  var STUFEN = 6;          // Haltungen je Seite beim eigenen Fahrzeug
  var MERKEN = 36;         // so viele fertige Haltungen bleiben hoechstens im Speicher
  var liste = [];

  // 1 in der Ellipse, nach aussen weich auf 0
  function gewicht(x, y, t) {
    var dx = (x - t.x) / t.rx, dy = (y - t.y) / t.ry, r = Math.sqrt(dx * dx + dy * dy);
    if (r <= 1) return 1;
    r = (r - 1) * Math.min(t.rx, t.ry) / t.rand;
    return r >= 1 ? 0 : 1 - r * r * (3 - 2 * r);
  }

  function quelle(bild, A) {
    if (bild.fahrerQuelle !== undefined) return bild.fahrerQuelle;
    var L = bild.lage, f = A.feld, q = null;
    if (L) {
      var x = Math.round(L.x + f[0] * L.sx), y = Math.max(0, Math.round(L.y + f[1] * L.sy));
      var w = Math.round((f[2] - f[0]) * L.sx), h = Math.round((f[3] - f[1]) * L.sy);
      try { q = { x: x, y: y, w: w, h: h, daten: bild.getContext('2d').getImageData(x, y, w, h) }; } catch (e) { q = null; }
    }
    return (bild.fahrerQuelle = q);
  }

  function rechnen(bild, A, k) {
    var q = quelle(bild, A);
    if (!q) return bild;
    var L = bild.lage, w = q.w, h = q.h, d = q.daten.data;
    var c = document.createElement('canvas');
    c.width = bild.width; c.height = bild.height;
    var ctx = c.getContext('2d'), neu = ctx.createImageData(w, h), n = neu.data;
    var i, j, m, o = 0, x, y, g, vx, vy, t, si, co, a, p, u, v, x0, y0, fx, fy, w00, w10, w01, w11, a0, a1, a2, a3, al;
    var helme = A.helme.map(function (t) {
      a = k * t.kipp;
      return { t: t, si: Math.sin(a), co: Math.cos(a), schub: k * (t.schub || 0), tief: Math.abs(k) * (t.tief || 0) };
    });
    for (j = 0; j < h; j++) {
      y = (q.y + j - L.y) / L.sy;
      for (i = 0; i < w; i++, o += 4) {
        x = (q.x + i - L.x) / L.sx;
        vx = vy = 0;
        t = A.arme;
        if (t && (g = gewicht(x, y, t))) {
          vx = g * k * (t.schub || 0);
          vy = g * k * t.hoch * Math.max(-1, Math.min(1, (x - t.x) / t.rx));
        }
        for (m = 0; m < helme.length; m++) {
          t = helme[m].t;
          g = gewicht(x, y, t);
          if (!g) continue;
          si = helme[m].si; co = helme[m].co;
          u = x - helme[m].schub - t.x; v = y - helme[m].tief - t.hals;
          vx += (x - (t.x + u * co + v * si) - vx) * g;            // im Helm gilt nur die Helmbewegung
          vy += (y - (t.hals - u * si + v * co) - vy) * g;
        }
        if (!vx && !vy) { n[o] = d[o]; n[o + 1] = d[o + 1]; n[o + 2] = d[o + 2]; n[o + 3] = d[o + 3]; continue; }
        u = Math.max(0, Math.min(w - 1.001, i - vx * L.sx));
        v = j - vy * L.sy;
        if (A.offen && v < 2) {                                     // ueber dem Feld ist Luft; nur der Helm selbst (hinter dem Buegel) wird ergaenzt
          t = A.helme[0];
          x0 = (x - vx - t.x) / (t.rx - 5); y0 = (y - vy - t.y) / (t.ry - 1);
          if (x0 * x0 + y0 * y0 > 1) continue;
          v = 2;
        }
        v = Math.max(0, Math.min(h - 1.001, v));
        x0 = u | 0; y0 = v | 0; fx = u - x0; fy = v - y0;
        p = (y0 * w + x0) * 4;
        w00 = (1 - fx) * (1 - fy); w10 = fx * (1 - fy); w01 = (1 - fx) * fy; w11 = fx * fy;
        a0 = d[p + 3] * w00; a1 = d[p + 7] * w10; a2 = d[p + w * 4 + 3] * w01; a3 = d[p + w * 4 + 7] * w11;
        al = a0 + a1 + a2 + a3;
        if (al < 0.5) continue;
        for (m = 0; m < 3; m++) n[o + m] = (d[p + m] * a0 + d[p + 4 + m] * a1 + d[p + w * 4 + m] * a2 + d[p + w * 4 + 4 + m] * a3) / al;
        n[o + 3] = al;
      }
    }
    ctx.drawImage(bild, 0, 0);
    ctx.putImageData(neu, q.x, q.y);
    return c;
  }

  // Fahrzeugbild mit der Haltung k (-1 = ganz links, 1 = ganz rechts)
  function haltung(bild, F, k, stufen) {
    var A = F && F.fahrer, n, alt;
    stufen = stufen || STUFEN;
    n = Math.round(Math.max(-1, Math.min(1, k)) * stufen) * (STUFEN / stufen);
    if (!A || !n || !bild || !bild.lage) return bild;
    var p = bild.haltungen || (bild.haltungen = {});
    if (!p[n]) {
      p[n] = rechnen(bild, A, n / STUFEN);
      if (p[n] !== bild) {
        liste.push([p, n]);
        if (liste.length > MERKEN) { alt = liste.shift(); delete alt[0][alt[1]]; }
      }
    }
    return p[n];
  }

  // Wie weit ein anderes Fahrzeug gerade einlenkt: aus der Kurve und aus der Bewegung zur Seite, etwas geglaettet
  var lage = new WeakMap();
  function lenkung(g, strecke) {
    var vor = Object.getPrototypeOf(g), echt = vor === Object.prototype || !vor ? g : vor;
    var m = lage.get(echt), jetzt = performance.now(), T = Rennen.Technik;
    if (!m) lage.set(echt, m = { wert: 0, x: echt.x, seit: jetzt });
    var dt = Math.min(0.1, (jetzt - m.seit) / 1000);
    if (dt > 0.004) {
      var weg = strecke.ziellinie * strecke.segLaenge + echt.weg;
      var teil = strecke.teile[Math.floor((weg % strecke.laenge + strecke.laenge) % strecke.laenge / strecke.segLaenge)];
      var ziel = (teil ? teil.kurve * 0.16 : 0) + (echt.x - m.x) / dt * 1.0;
      ziel = Math.max(-1, Math.min(1, ziel || 0)) * Math.min(1, echt.tempo / (T.hoechstTempo * 0.4));
      m.wert += (ziel - m.wert) * (1 - Math.exp(-6 * dt));
      m.x = echt.x; m.seit = jetzt;
    }
    return m.wert;
  }

  return { STUFEN: STUFEN, haltung: haltung, lenkung: lenkung, quelle: quelle };
})();
