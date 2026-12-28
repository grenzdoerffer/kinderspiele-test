// Tunnel am Bergpass (hang.js): nur auf geraden Beinen zwischen den Kehren, 1 oder 2 je Runde. Innen zeichnet eistunnel.js
// (Querschnitt, Bilder, Lichtbogen); hier: Lage, Felsruecken von aussen, gemauerter Torbogen und die Reihenfolge beim Zeichnen.
// Nur Aussehen: Fahren, Verkehr und Sterne wissen nichts davon.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Hangtunnel = {
  LAENGE: [100, 260],
  LANG: 160,             // ab hier passen mindestens drei Bilder hinein
  GERADE: 0.3,           // hoechste Kurvenstaerke im Tunnel
  RAND: 14,              // gerade Teilstuecke vor und nach dem Tunnel
  AUSSEN: 1.34,          // Aussenwand des Felsrueckens (halbe Strassenbreiten)
  HUELLE: 2.35,          // Hoehe des Felsrueckens

  setzen: function (strecke, daten) {
    var G = Rennen.Hangtunnel, T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, liste = [], n, von = -1, k;
    var zufall = Rennen.Werkzeug.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 3266489917) + 7177) >>> 0);
    var zu = new Uint8Array(N);
    (strecke.rampen || []).forEach(function (r) { for (var q = -20; q <= T.SPRUNG; q++) zu[(r.seg + q + N) % N] = 1; });
    for (n = 0; n <= N; n++) {
      var d = n < N ? (n - strecke.ziellinie + N) % N : 0;
      if (n < N && Math.abs(teile[n].kurve) <= G.GERADE && !zu[n] && d >= T.NACH_START && d <= N - T.VOR_ZIEL) { if (von < 0) von = n; continue; }
      if (von >= 0) { k = Math.min(G.LAENGE[1], n - von - 2 * G.RAND); if (k >= G.LAENGE[0]) liste.push({ von: von + Math.floor((n - von - k) / 2), laenge: k }); }
      von = -1;
    }
    var soll = zufall() < 0.45 ? 1 : 2, lang = liste.filter(function (t) { return t.laenge >= G.LANG; });
    if (lang.length) liste = lang;                         // kurze nur, wenn es keine langen gibt: sonst passen kaum Bilder hinein
    while (strecke.tunnel.length < soll && liste.length) {
      var t = liste.splice(Math.floor(zufall() * liste.length), 1)[0];
      if (strecke.tunnel.some(function (o) { return t.von < o.von + o.laenge + T.ZWISCHEN && o.von < t.von + t.laenge + T.ZWISCHEN; })) continue;
      t.ohneRaum = true;                                   // der Berg hat kein eigenes Bild fuer den grossen Raum: ueberall derselbe Fels
      strecke.tunnel.push(t);
      for (k = 0; k < t.laenge; k++) teile[t.von + k].tunnel = t;
    }
    strecke.tunnel.sort(function (a, b) { return a.von - b.von; });
  },

  // Gruppen (hang.js) ordnen: was zum selben Tunnel gehoert, wird am Stueck gezeichnet. gruppe(gr) zeichnet ein Stueck im Freien.
  zeichne: function (H, liste, gruppe, dinge) {
    var G = Rennen.Hangtunnel, Z = H.Z, P = H.P, teile = H.teile, N = teile.length, T = Rennen.Tunnel, ctx = Z.ctx, i, k, v, ts = [];
    var kam = teile[Math.floor(H.position / H.L) % N].tunnel;       // die Kamera ist in diesem Tunnel
    liste.forEach(function (gr) {
      var tu = teile[(P.basis + gr.a) % N].tunnel;
      if (!tu) return;
      for (i = 0; i < ts.length && ts[i].tu !== tu; i++);
      if (i === ts.length) ts.push({ tu: tu, gruppen: [] });
      ts[i].gruppen.push(gr); gr.von = ts[i];
    });
    ts.forEach(function (t) {
      t.gruppen.sort(function (a, b) { return b.a - a.a; });        // fern zuerst
      var a = t.gruppen[t.gruppen.length - 1].a, b = t.gruppen[0].b, innen = t.tu === kam;
      for (k = a; k < b; k++) {
        var p = teile[(P.basis + k) % N];
        p.p1.kamera.x = P.X[k]; p.p1.kamera.y = P.Y[k]; p.p1.kamera.z = P.Z[k];
        p.p2.kamera.x = P.X[k + 1]; p.p2.kamera.y = P.Y[k + 1]; p.p2.kamera.z = P.Z[k + 1];
      }
      t.gruppen.forEach(function (gr) {          // Dunst nach der Entfernung (nicht nach dem Weg: ueber die Kehre ist es oft nah)
        var nebel = Rennen.Hang.sicht(gr, H.Z.strecke);
        for (var q = gr.a; q < gr.b; q++) teile[(P.basis + q) % N].nebel = nebel;
      });
      t.v = { von: a, bis: b, innen: innen, tiefe: H.tiefe, teil: function (q) { return teile[(P.basis + q) % N]; } };
      t.anfang = teile[(P.basis + a) % N].index === t.tu.von;                       // Einfahrt im gezeichneten Bereich
      t.v.ausfahrt = teile[(P.basis + b - 1) % N].index === t.tu.von + t.tu.laenge - 1 && P.Z[b] > T.NAH;
    });
    var drin = ts.filter(function (t) { return t.v.innen; })[0];
    if (drin) {
      // von innen: draussen ist nur durch die Ausfahrt zu sehen
      v = drin.v;
      if (v.ausfahrt) {
        ctx.save(); G.rahmen(Z, G.punkt(Z, P, v.bis, H.tiefe));        // die Ecken um den Bogen deckt danach die dunkle Flaeche in innen() ab
        H.hintergrund();
        liste.forEach(function (gr) { if (!gr.von) gruppe(gr); });
        ctx.restore();
      }
      G.innen(H, drin, dinge);
      return;
    }
    H.hintergrund();
    for (k = 0; k < liste.length; k++) {
      if (!liste[k].von) { gruppe(liste[k]); continue; }
      v = liste[k].von;
      if (v.fertig) continue;
      // erst zeichnen, wenn das naechste Stueck dieses Tunnels an der Reihe ist
      if (liste.some(function (g, j) { return j > k && g.von === v; })) continue;
      v.fertig = true;
      G.aussen(H, v, dinge);
    }
  },

  // Zuschnitt auf ein gerades Rechteck um die Oeffnung: viel billiger als auf den Bogen
  rahmen: function (Z, R) {
    var D = Z.daten.tunnel, x1 = Math.max(0, Math.floor(R.x - D.halb * R.w)), x2 = Math.min(Z.breite, Math.ceil(R.x + D.halb * R.w)), y1 = Math.max(0, Math.floor(R.y - D.hoch * R.w)), y2 = Math.min(Z.hoehe, Math.ceil(R.y));
    Z.ctx.beginPath(); Z.ctx.rect(x1, y1, Math.max(0, x2 - x1), Math.max(0, y2 - y1)); Z.ctx.clip();
  },

  punkt: function (Z, P, i, tiefe) { var p = { x: P.X[i], y: P.Y[i], z: P.Z[i] }; return Rennen.Tunnel.punkt(Z, p, p, 0, tiefe); },

  innen: function (H, t, dinge) {
    var Z = H.Z, ctx = Z.ctx, T = Rennen.Tunnel, D = Z.daten.tunnel, v = t.v, B = Z.breite, HH = Z.hoehe, ende = null;
    v.gruppen = t.gruppen;
    ctx.fillStyle = D.farben.dunkel;
    if (v.ausfahrt) ende = Rennen.Hangtunnel.punkt(Z, H.P, v.bis, H.tiefe);
    ctx.beginPath(); ctx.rect.apply(ctx, T.grundRahmen(Z, v, ende));
    if (v.ausfahrt) { T.umriss(ctx, ende, false, D); ctx.closePath(); }
    ctx.fill('evenodd');
    if (ende) Rennen.Eistunnel.ausfahrt(Z, v, ende);
    t.gruppen.forEach(function (gr) {
      T.scheibe(Z, v, gr.a, gr.b);
      dinge(gr);
    });
  },

  // Von aussen: Felsruecken, dann durch die Einfahrt der Blick hinein, zuletzt die Torboegen
  aussen: function (H, t, dinge) {
    var G = Rennen.Hangtunnel, Z = H.Z, P = H.P, ctx = Z.ctx, T = Rennen.Tunnel, D = Z.daten.tunnel, v = t.v, b = H.halbW, NAH = T.NAH;
    var a = v.von, e = v.bis, hang = Rennen.Hang, wand = H.wandH, N = H.teile.length;
    function sieht(i, richtung) {          // zeigt das Tor am Punkt i zur Kamera? richtung 1: Einfahrt, -1: Ausfahrt
      return (P.X[i] * Math.sin(P.R[i]) + P.Z[i] * Math.cos(P.R[i])) * richtung > 0 && P.Z[i] > NAH;
    }
    // Wo die Sicht endet, laeuft der Fels sanft aus, statt abgeschnitten zu wirken
    function ruecken(i) { var u = v.ausfahrt ? 1 : Math.min(1, (e - i) / 26); return G.HUELLE * b * u * (2 - u); }
    var vorn = t.anfang && sieht(a, 1), hinten = v.ausfahrt && sieht(e, -1);
    if (hinten) G.tor(H, e, a, false);
    t.gruppen.slice().sort(function (x, y) { return y.d - x.d; }).forEach(function (gr) {
      [-1, 1].forEach(function (s) {
        var quer = s * b * G.AUSSEN, pa = H.punkt(gr.a, quer), pb = H.punkt(gr.b, quer), i1 = (P.basis + gr.a) % N, i2 = (P.basis + gr.b) % N;
        if (((pb[2] - pa[2]) * pa[0] - (pb[0] - pa[0]) * pa[2]) * s > 0) return;        // Aussenseite abgewandt
        var nebel = H.teile[i1].nebel, si = s < 0 ? 0 : 1, h1 = ruecken(gr.a), h2 = ruecken(gr.b), tief = Math.max(wand.tief[si][i1], wand.tief[si][i2]), lage, hoch = hang.ART.stuetze.hoch;
        for (lage = 0; lage < tief; lage += hoch) hang.wandStueck(Z, H.tiefe, pa, pb, -Math.min(tief, lage + hoch), -Math.min(tief, lage + hoch), -lage, -lage, 'stuetze', H.tex.stuetze, i1, gr.b - gr.a, nebel, lage > 0);
        hang.wandStueck(Z, H.tiefe, pa, pb, 0, 0, Math.max(h1, wand.hoch[si][i1]), Math.max(h2, wand.hoch[si][i2]), 'fels', H.tex.fels, i1, gr.b - gr.a, nebel);
      });
var oa = H.punkt(gr.a, -b * G.AUSSEN, ruecken(gr.a)), ob = H.punkt(gr.b, -b * G.AUSSEN, ruecken(gr.b)), dunst = H.teile[(P.basis + gr.a) % N].nebel;
      if (oa[1] > -40 && ob[1] > -40) return;                 // die Oberseite sieht man nur von oben
      var decke = [oa, H.punkt(gr.a, b * G.AUSSEN, ruecken(gr.a)), H.punkt(gr.b, b * G.AUSSEN, ruecken(gr.b)), ob];
      H.vier(decke[0], decke[1], decke[2], decke[3], '#6f7064');
      if (dunst < 0.98) { ctx.globalAlpha = Math.min(0.9, 1 - dunst); H.vier(decke[0], decke[1], decke[2], decke[3], Z.daten.farben.nebel); ctx.globalAlpha = 1; }
    });
    if (vorn) {
      // Das Tor steht quer zum Blick, der Felsruecken schraeg dazu: Luecke zwischen beiden Kanten mit Fels fuellen
      [-1, 1].forEach(function (s) {
        var pa = [P.X[a] + s * b * G.AUSSEN, P.Y[a], P.Z[a]], pb = H.punkt(a, s * b * G.AUSSEN), i1 = (P.basis + a) % N;
        if (pb[2] < NAH || (pb[0] / pb[2] - pa[0] / pa[2]) * s <= 0) return;
        var tief = wand.tief[s < 0 ? 0 : 1][i1], hoch = hang.ART.stuetze.hoch, lage, nebel = H.teile[i1].nebel;
        for (lage = 0; lage < tief; lage += hoch) hang.wandStueck(Z, H.tiefe, pa, pb, -Math.min(tief, lage + hoch), -Math.min(tief, lage + hoch), -lage, -lage, 'stuetze', H.tex.stuetze, i1, 2, nebel, lage > 0);
        hang.wandStueck(Z, H.tiefe, pa, pb, 0, 0, ruecken(a), ruecken(a), 'fels', H.tex.fels, i1, 2, nebel);
      });
      ctx.save(); G.rahmen(Z, G.punkt(Z, P, a, H.tiefe));              // die Ecken deckt danach das Tor ab
      G.innen(H, t, dinge);
      ctx.restore();
      G.tor(H, a, e, true);
    }
  },

  // Kurvenschild im Tunnel: haengt an einem Arm oben an der Wand. Die Unterkante liegt ueber der Kamera (0,5), darum verdeckt
  // es nie die Fahrbahn und was darauf steht. Masse in halben Fahrbahnbreiten: Mitte quer, Unterkante, Breite
  SCHILD: { quer: 0.58, unten: 0.88, breit: 0.6 },
  schild: function (Z, t, ort, bild, alpha) {
    var G = Rennen.Hangtunnel.SCHILD, s = t.schild.seite, ctx = Z.ctx, hoch = G.breit * 0.7, p = ort(s * G.quer, G.unten);
    if (p[2] < Rennen.Technik.autoZ * 1.3) return;
    var q = bild(p), breite = G.breit * q.s * Rennen.Technik.strassenBreite * Z.breite / 2;
    if (breite < 4) return;
    var img = Z.schildBilder[Rennen.Schilder.schluessel(t.schild)], a, b, i;
    if (alpha < 1) ctx.globalAlpha = alpha;
    for (i = 0; i < 2; i++) {                                // zwei Stangen von der Wand hinter die Tafel
      a = bild(ort(s * (G.quer + G.breit * 0.3), G.unten + hoch * (0.3 + 0.42 * i))); b = bild(ort(s * 1.14, G.unten + hoch * (0.3 + 0.42 * i)));
      ctx.lineCap = 'butt'; ctx.lineWidth = Math.max(1, breite * 0.045); ctx.strokeStyle = '#2b2d31';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.lineWidth = Math.max(0.5, breite * 0.014); ctx.strokeStyle = '#8b8f96';
      ctx.beginPath(); ctx.moveTo(a.x, a.y - breite * 0.008); ctx.lineTo(b.x, b.y - breite * 0.008); ctx.stroke();
    }
    ctx.drawImage(img, 0, 0, img.width, img.height * 0.73, q.x - breite / 2, q.y - breite * 0.7, breite, breite * 0.7);
    ctx.globalAlpha = 1;
  },

  // Tor: Felsflaeche mit Oeffnung, darum ein Bogen aus Steinen und zwei Laternen
  tor: function (H, i, gegen, offen) {
    var G = Rennen.Hangtunnel, Z = H.Z, P = H.P, ctx = Z.ctx, T = Rennen.Tunnel, D = Z.daten.tunnel, k;
    var R = G.punkt(Z, P, i, H.tiefe), w = R.w, A = G.AUSSEN, F = D.farben, K = D.kaempfer * D.hoch, hub = D.hoch - K;
    if (w < 3 || R.x + 2 * w < 0 || R.x - 2 * w > Z.breite) return;
    // so nah, dass man nur noch hineinschaut
    if (offen && T.breiteBei(D, R.y / w) * w > Math.max(R.x, Z.breite - R.x) + 2) return;
    var nebel = H.teile[(P.basis + Math.min(i, gegen > i ? i : i - 1)) % H.teile.length].nebel;
    ctx.save();
    ctx.globalAlpha = Math.min(1, nebel * 2.2);
    // Felsflaeche: oben unregelmaessig, unten bis zur Fahrbahn
    var kuppe = [[-A, 0], [-A, 2.3], [-1.12, 2.55], [-0.7, 2.62], [-0.3, 2.8], [0.2, 2.74], [0.62, 2.86], [1.05, 2.5], [A, 2.32], [A, 0]];
    ctx.beginPath();
    kuppe.forEach(function (p, j) { ctx[j ? 'lineTo' : 'moveTo'](R.x + p[0] * w, R.y - p[1] * w); });
    ctx.closePath();
    if (offen) { T.umriss(ctx, R, false, D); ctx.closePath(); }
    var bild = H.tex.fels && H.tex.fels[w > 500 ? 0 : w > 200 ? 1 : w > 90 ? 2 : 3];
    ctx.fillStyle = F.fassade; ctx.fill('evenodd');
    if (bild) {
      ctx.save(); ctx.clip('evenodd');
      var hoch = 3 * w, breit = hoch * bild.width / bild.height, x;
      for (x = R.x - A * w; x < R.x + A * w; x += breit) ctx.drawImage(bild, x, R.y - hoch, breit + 1, hoch);
      ctx.restore();
    }
    if (!offen) { T.umriss(ctx, R, true, D); ctx.closePath(); ctx.fillStyle = F.dunkel; ctx.fill(); }
    // Steine des Bogens
    var n = 15, dick = 0.17, w1, w2;
    function ecke(winkel, r) { return [R.x + Math.cos(winkel) * (D.halb + r) * w, R.y - (K + Math.sin(winkel) * (hub + r)) * w]; }
    ctx.lineWidth = Math.max(0.6, w * 0.012); ctx.strokeStyle = '#4b453f'; ctx.lineJoin = 'round';
    for (k = 0; k < n; k++) {
      w1 = Math.PI * k / n; w2 = Math.PI * (k + 1) / n;
      var r = k === 7 ? dick + 0.08 : dick, q = [ecke(w1, 0), ecke(w2, 0), ecke(w2, r), ecke(w1, r)];
      ctx.beginPath(); q.forEach(function (p, j) { ctx[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); ctx.closePath();
      ctx.fillStyle = k === 7 ? '#d9cba6' : ['#b5a78a', '#a69a80', '#c0b295'][k * 7 % 3]; ctx.fill();
      if (w > 24) ctx.stroke();
    }
    for (var s = -1; s <= 1; s += 2) {
      for (k = 0; k < 4; k++) {
        var y1 = K * k / 4, y2 = K * (k + 1) / 4;
        ctx.beginPath(); ctx.rect(R.x + (s < 0 ? -(D.halb + dick) : D.halb) * w, R.y - y2 * w, dick * w, (y2 - y1) * w);
        ctx.fillStyle = ['#a69a80', '#c0b295', '#b5a78a'][(k + (s > 0 ? 1 : 0)) % 3]; ctx.fill();
        if (w > 24) ctx.stroke();
      }
      // Laterne: ruhiges Licht
      var lx = R.x + s * 0.62 * w, ly = R.y - 2.12 * w;
      ctx.fillStyle = 'rgba(255,214,130,0.28)'; ctx.beginPath(); ctx.arc(lx, ly, 0.16 * w, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(lx, ly, 0.055 * w, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
};
