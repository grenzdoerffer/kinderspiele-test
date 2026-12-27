// Bergpass mit echten Richtungen (nur Landschaften mit dem Feld "hang"; alle anderen zeichnet zeichnen.js wie bisher).
// Jedes Teilstueck hat eine Richtung im Raum (Drehung = kurve / dreh). Je Bild wird die Strasse vom eigenen Auto aus
// aufgerollt, jeder Punkt einzeln auf den Bildschirm gerechnet und alles nach Entfernung von hinten nach vorn
// gezeichnet: Fahrbahn, Stuetzmauer auf der Talseite, Felswand auf der Bergseite, niedrige Mauer, Sterne und Autos.
// Die Hoehen kommen aus den Teilstuecken. Der Blick folgt der Steigung etwa zur Haelfte.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Hang = {

  NAH: 250,              // naeher an der Kamera wird abgeschnitten (Welteinheiten)
  ZURUECK: 6,            // so viele Teilstuecke hinter der Kamera werden noch betrachtet
  STREIFEN: 32,          // breitester Texturstreifen in Bildpunkten (nahe Waende)
  STUFE: 2,            // so viele Bildpunkte duerfen Steinreihen am Streifenrand hoechstens versetzt sein

  // Die Kamera folgt dem Auto quer nur bis kurz vor den Rand (sonst klebt sie an der Wand: grob und unscharf)
  kameraQuer: function (x) {
    var g = 0.45, a = Math.abs(x);
    return a <= g ? x : (x < 0 ? -1 : 1) * (g + 0.2 * Math.tanh((a - g) / 0.2));
  },

  // Lage aller Teilstueck-Grenzen rund um das Auto in Kamerakoordinaten (X quer, Y Hoehe, Z nach vorn).
  // Der Ursprung liegt autoZ hinter dem Auto, die Blickrichtung ist die Fahrtrichtung am Auto.
  aufbauen: function (zeichner, z, position) {
    var T = Rennen.Technik, S = zeichner.strecke, teile = S.teile, N = teile.length, L = S.segLaenge, H = S.daten.hang;
    var W = Rennen.Werkzeug;
    var car = W.schleife(position, T.autoZ, S.laenge);
    var ai = Math.floor(car / L) % N, f = (car % L) / L;
    var vor = T.sichtweite, hinten = Rennen.Hang.ZURUECK;
    var anzahl = vor + hinten + 1;
    var P = zeichner.hangPunkte || (zeichner.hangPunkte = { X: [], Y: [], Z: [], R: [], D: [] });
    var X = P.X, Y = P.Y, Z = P.Z, Ri = P.R;
    var t = teile[ai], k = t.kurve / H.dreh;
    var yAuto = t.p1.welt.y + (t.p2.welt.y - t.p1.welt.y) * f;
    // Grenze i (0 ... anzahl) gehoert zum Teilstueck ai - hinten + i; Index "hinten" ist der Anfang des Auto-Teilstuecks
    // Anfang des Auto-Teilstuecks: f Teilstuecke zurueck, Richtung dort = -f * k
    var kx = Rennen.Hang.kameraQuer(z.x), x0 = kx * T.strassenBreite, mitteX = 0, mitteZ = T.autoZ;
    var r0 = -f * k, rm = r0 + f * k / 2;
    var ax = mitteX - x0 - Math.sin(rm) * f * L, az = mitteZ - Math.cos(rm) * f * L;
    var i, n, r = r0, px = ax, pz = az;
    X[hinten] = px; Z[hinten] = pz; Ri[hinten] = r;
    for (i = hinten; i < anzahl; i++) {
      n = (ai + i - hinten) % N;
      var d = teile[n].kurve / H.dreh, m = r + d / 2;
      px += Math.sin(m) * L; pz += Math.cos(m) * L; r += d;
      X[i + 1] = px; Z[i + 1] = pz; Ri[i + 1] = r;
    }
    r = r0; px = ax; pz = az;
    for (i = hinten - 1; i >= 0; i--) {
      n = (ai + i - hinten + N) % N;
      var d2 = teile[n].kurve / H.dreh, m2 = r - d2 / 2;
      px -= Math.sin(m2) * L; pz -= Math.cos(m2) * L; r -= d2;
      X[i] = px; Z[i] = pz; Ri[i] = r;
    }
    // Blick: mittlere Steigung um das Auto, zur Haelfte
    var st = S.steigung, sum = 0, w = H.blickWeit, q;
    for (q = -w; q <= w; q++) sum += st[(ai + q + N) % N] * (1 - Math.abs(q) / (w + 1));
    sum /= w + 1;
    var p = sum * H.blick * H.hoehenZug;
    for (i = 0; i <= anzahl; i++) {
      n = (ai + i - hinten + N) % N;
      var welt = i === anzahl ? teile[(n + N - 1) % N].p2.welt.y : teile[n].p1.welt.y;
      // Hoehen im Bild: nah betont, weit weg gestaucht (sonst laege die naechste Etage ausserhalb des Bildes)
      var dy = (welt - yAuto) * H.hoehenZug;
      dy = H.etage * Math.tanh(dy / H.etage);
      P.D[i] = dy;
      Y[i] = dy - T.kameraHoehe - p * (Z[i] - T.autoZ);
    }
    P.anzahl = anzahl; P.basis = (ai - hinten + N) % N; P.auto = hinten; P.anteil = f; P.blick = p;
    return P;
  },

  // 1 = Fels in voller Hoehe; kleiner fuer Stuecke in Gegenrichtung, die unter dem Auto liegen
  sichtFels: function (P, i) {
    var gegen = Math.max(0, Math.min(1, (Math.abs(P.R[i]) - 1.6) / 1.0));
    var tief = Math.max(0, Math.min(1, (-P.D[i] - 500) / 1500));
    return 1 - gegen * tief;
  },

  // Hintergrund: Himmel ueberall, Bergpanorama ueber dem Horizont, Tal darunter; beide drehen sich mit der Fahrtrichtung
  hintergrund: function (zeichner, z, horizont) {
    var ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe, f = zeichner.daten.farben;
    var B2 = Rennen.Bilder;
    var pan = B2 && B2.holen(zeichner.daten.panorama), tal = B2 && B2.holen(zeichner.daten.tal);
    var ph = Math.round(H * 0.62), pb = Math.max(B, pan ? Math.round(pan.naturalWidth * ph / pan.naturalHeight) : B);
    var C = zeichner.hangBilder;
    if (!C || C.B !== B || C.H !== H || C.stand !== zeichner.stand()) {
      C = zeichner.hangBilder = { B: B, H: H, stand: zeichner.stand(), pan: null, tal: null, wand: {} };
      if (pan) {
        // hoechstens so gross wie die Bilddatei; erst beim Zeichnen vergroessert (spart Speicher)
        var pk = Math.min(1, pan.naturalWidth / pb);
        C.pan = zeichner.neueFlaeche(Math.round(pb * pk), Math.round(ph * pk));
        C.panB = pb; C.panH = ph;
        var pc = C.pan.getContext('2d');
        pc.scale(C.pan.width / pb, C.pan.height / ph);
        pc.drawImage(pan, 0, 0, pb, ph);
        var pg = pc.createLinearGradient(0, ph * 0.84, 0, ph);
        pg.addColorStop(0, 'rgba(180,198,214,0)');
        pg.addColorStop(1, f.nebel);
        pc.fillStyle = pg;
        pc.fillRect(0, ph * 0.84, pb, ph * 0.16 + 1);
      }
      if (tal) {
        var th = Math.round(H * 0.62), tb = pb;
        var tk = Math.min(1, tal.naturalWidth / tb);
        C.tal = zeichner.neueFlaeche(Math.round(tb * tk), Math.round(th * tk));
        C.talB = tb; C.talH = th;
        var c = C.tal.getContext('2d');
        c.scale(C.tal.width / tb, C.tal.height / th);
        c.drawImage(tal, 0, 0, tb, th);
        var g = c.createLinearGradient(0, 0, 0, th * 0.2);
        g.addColorStop(0, f.nebel);
        g.addColorStop(1, 'rgba(180,198,214,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, tb, th * 0.2);
      }
    }
    var hy = Math.round(horizont);
    ctx.fillStyle = f.himmelOben;
    ctx.fillRect(0, 0, B, Math.max(0, hy - (C.pan ? C.panH : 0)) + 1);
    ctx.fillStyle = f.nebel;
    ctx.fillRect(0, Math.max(0, hy - 2), B, H - hy + 2);
    var dreh = z.richtung / (Math.PI * 2);
    function streifen(bild, y, P, h) {
      var off = Math.round(((dreh * P) % P + P) % P);
      for (var x = -off; x < B; x += P) ctx.drawImage(bild, x, y, P, h);
    }
    if (C.pan) streifen(C.pan, hy - C.panH + 2, C.panB, C.panH);
    if (C.tal) streifen(C.tal, hy, C.talB, C.talH);
    if (C.pan && zeichner.daten.himmel) Rennen.Himmelsleben.horizont(zeichner, z.zeitGesamt || 0, ((dreh * C.panB) % C.panB + C.panB) % C.panB, C.panB, hy);      // Ballons, Seilbahn, Voegel
  },

  // Wandtexturen, einmal gross und einmal halb so gross (fuer ferne Flaechen: ruhiger)
  texturen: function (zeichner) {
    var B = Rennen.Bilder, D = zeichner.daten.wand, C = zeichner.hangBilder;
    if (C.wand.fertig) return C.wand;
    var fels = B.holen(D.bilder.fels), mauer = B.holen(D.bilder.mauer), W = {};
    function halb(b, schatten) {
      var c = zeichner.neueFlaeche(b.naturalWidth || b.width, b.naturalHeight || b.height), x = c.getContext('2d');
      x.drawImage(b, 0, 0);
      if (schatten) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = schatten; x.fillRect(0, 0, c.width, c.height); }
      var liste = [c], i, k;
      for (i = 0; i < 3; i++) {                 // jede Stufe halb so gross (ruhige ferne Flaechen)
        k = zeichner.neueFlaeche(liste[i].width >> 1, liste[i].height >> 1);
        k.getContext('2d').drawImage(liste[i], 0, 0, k.width, k.height);
        liste.push(k);
      }
      return liste;
    }
    if (fels) W.fels = halb(fels, 'rgba(20,16,30,0.16)');
    if (mauer) { W.mauer = halb(mauer, null); W.stuetze = halb(mauer, 'rgba(14,12,22,0.34)'); }
    W.fertig = !!(fels && mauer);
    C.wand = W;
    return W;
  },

  zeichne: function (zeichner, z, r) {
    var G = Rennen.Hang, ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe;
    var T = Rennen.Technik, W = Rennen.Werkzeug, S = zeichner.strecke, teile = S.teile, N = teile.length, D = zeichner.daten.wand;
    var tiefe = T.kameraTiefe * (1 - 0.14 * z.turboAnteil);
    var P = G.aufbauen(zeichner, z, z.position);
    var X = P.X, Y = P.Y, Z = P.Z, Ri = P.R, anzahl = P.anzahl;
    var horizont = H / 2 + P.blick * tiefe * H / 2;
    if (!zeichner.hangBilder || !S.tunnel || !S.tunnel.length) G.hintergrund(zeichner, z, horizont);     // sonst zeichnet ihn hangtunnel.js an seiner Stelle
    var tex = G.texturen(zeichner);
    var halbW = T.strassenBreite, NAH = G.NAH;

    // Entfernung je Teilstueck (Mitte), dann in Gruppen: nah einzeln, fern zu 2, 3 oder 6 zusammen
    var liste = [], i, n, idx, lang, ende, mx, mz, dist;
    i = 0;
    while (i < anzahl) {
      idx = (P.basis + i) % N;
      dist = Math.hypot((X[i] + X[i + 1]) / 2, (Z[i] + Z[i + 1]) / 2);
      lang = dist > 90 * 200 ? 8 : dist > 50 * 200 ? 4 : dist > 24 * 200 ? 2 : 1;
      if (lang > 1) lang = Math.min(lang, lang - (idx % lang), anzahl - i);
      for (n = 1; n < lang; n++) if (teile[(idx + n) % N].tunnel !== teile[idx].tunnel) lang = n;      // nicht ueber ein Tunnelende
      ende = i + lang;
      mx = (X[i] + X[ende]) / 2; mz = (Z[i] + Z[ende]) / 2;
      // ganz hinter der Kamera: nichts
      if (Math.max(Z[i], Z[ende]) > NAH) liste.push({ a: i, b: ende, d: Math.hypot(mx, mz) + (i === P.auto ? -1 : 0), extra: null });
      i = ende;
    }

    // Autos und Sterne den Gruppen zuordnen
    var gruppeVon = [], k, l;
    for (k = 0; k < liste.length; k++) for (l = liste[k].a; l < liste[k].b; l++) gruppeVon[l] = liste[k];
    function einordnen(rel, ding) {
      var j = P.auto + Math.floor(rel);
      var gr = gruppeVon[j];
      if (!gr) return;
      ding.j = j; ding.f = rel - Math.floor(rel);
      (gr.extra || (gr.extra = [])).push(ding);
    }
    var autoStart = W.schleife(z.position, T.autoZ, S.laenge), autoI = Math.floor(autoStart / S.segLaenge);
    function relAb(weg) {            // Entfernung in Teilstuecken vom Anfang des Auto-Teilstuecks
      var pos = W.schleife(S.ziellinie * S.segLaenge, weg, S.laenge);
      var d = pos - autoI * S.segLaenge;
      d -= S.laenge * Math.round(d / S.laenge);
      return d / S.segLaenge;
    }
    if (r) {
      for (k = 0; k < r.gegner.length; k++) {
        var g = r.gegner[k], rel = relAb(g.weg);
        if (rel > -1 && rel < T.sichtweite - 2) einordnen(rel, { art: 'gegner', auto: g });
      }
      // Fahrzeuge in beide Richtungen (bergverkehr.js): auch knapp hinter dem Auto, damit keines sichtbar verschwindet
      for (k = 0; k < r.verkehr.length; k++) {
        var v = r.verkehr[k], relV = v.aktiv ? relAb(v.weg) : 1e9;
        if (relV > -P.auto && relV < T.sichtweite - 2) einordnen(relV, { art: 'fahrzeug', auto: v, rel: relV, blink: Math.floor(r.zeit * 3.2) % 2 === 0 });
      }
    }
    for (k = -1; k < T.sichtweite - 1; k++) {
      var t = teile[(autoI + k + N) % N];
      for (l = 0; l < t.sterne.length; l++) {
        var st = t.sterne[l];
        if (!z.sterneGeholt[st.id]) einordnen(k + 0.001, { art: 'stern', stern: st });
      }
      if (t.schild) einordnen(k + 0.001, { art: 'schild', teil: t });
      for (l = 0; l < t.hindernisse.length; l++) einordnen(k + 0.002, { art: 'hindernis', o: t.hindernisse[l] });
    }
    // Rampen: scheibenweise, eine je Teilstueck (ferne Teilstuecke zuerst)
    for (k = 0; k < (S.rampen ? S.rampen.length : 0); k++) {
      var ra = S.rampen[k], qr = (ra.seg - autoI + N) % N;
      if (qr > N - 20) qr -= N;
      for (l = 0; l < Rennen.Rampen.LAENGE; l++)
        if (qr + l >= -P.auto + 1 && qr + l < T.sichtweite - 2) einordnen(qr + l, { art: 'rampe', rampe: ra, scheibe: l });
    }
    liste.sort(function (a, b) { return b.d - a.d; });
    
    // Punkt auf der Strasse (quer in Welteinheiten, hoch ueber der Fahrbahn) in Kamerakoordinaten
    function ort(j, f, quer, hoch) {
      var x = X[j] + (X[j + 1] - X[j]) * f, zz = Z[j] + (Z[j + 1] - Z[j]) * f, y = Y[j] + (Y[j + 1] - Y[j]) * f;
      var ri = Ri[j] + (Ri[j + 1] - Ri[j]) * f;
      return [x + Math.cos(ri) * quer, y + (hoch || 0), zz - Math.sin(ri) * quer];
    }
    // Kamerapunkt auf den Bildschirm
    function bild(p) {
      var s = tiefe / p[2];
      return { s: s, x: B / 2 + s * p[0] * B / 2, y: H / 2 - s * p[1] * H / 2 };
    }
    // Viereck (4 Kamerapunkte) an der nahen Grenze abschneiden und fuellen
    function vier(a, b, c, d, farbe) {
      var ein = [a, b, c, d], aus = [], q, u, v, t2;
      for (q = 0; q < 4; q++) {
        u = ein[q]; v = ein[(q + 1) % 4];
        if (u[2] >= NAH) aus.push(u);
        if ((u[2] >= NAH) !== (v[2] >= NAH)) {
          t2 = (NAH - u[2]) / (v[2] - u[2]);
          aus.push([u[0] + (v[0] - u[0]) * t2, u[1] + (v[1] - u[1]) * t2, NAH]);
        }
      }
      if (aus.length < 3) return false;
      ctx.fillStyle = farbe;
      ctx.beginPath();
      for (q = 0; q < aus.length; q++) {
        var s = tiefe / aus[q][2], sx = B / 2 + s * aus[q][0] * B / 2, sy = H / 2 - s * aus[q][1] * H / 2;
        if (q) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      return true;
    }
    function punkt(i2, quer, hoch) {
      var ri = Ri[i2];
      return [X[i2] + Math.cos(ri) * quer, Y[i2] + (hoch || 0), Z[i2] - Math.sin(ri) * quer];
    }

    var f = zeichner.daten.farben;
    function stueck(gr) {
      var a = gr.a, b = gr.b, l;
      idx = (P.basis + a) % N;
      var teil = teile[idx], nebel = W.nebel(Math.max(0, gr.d) / (T.sichtweite * S.segLaenge), T.nebelDichte);
      var berg = S.wandH.berg, tief = S.wandH.tief, hoch = S.wandH.hoch;
      var ib = (P.basis + b) % N;

      // Seiten, die fernere zuerst
      var seiten = [-1, 1];
      var dl = Math.hypot(punkt(a, -halbW)[0], punkt(a, -halbW)[2]), dr = Math.hypot(punkt(a, halbW)[0], punkt(a, halbW)[2]);
      if (dr > dl) seiten = [1, -1];

      // 1. Stuetzmauer unter der Strasse (nur, wo man ihre Aussenseite sieht)
      var s2, sk, quer;
      for (s2 = 0; s2 < 2; s2++) {
        sk = seiten[s2]; quer = sk * halbW * D.abstand; var si = sk < 0 ? 0 : 1;
        var t1 = tief[si][idx], t2 = tief[si][ib];
        if (t1 < 40 && t2 < 40) continue;
        var pa = punkt(a, quer), pb = punkt(b, quer);
        // sichtbar, wenn die Kamera ausserhalb der Mauer steht
        var nx = Math.cos(Ri[a]) * sk, nz = -Math.sin(Ri[a]) * sk;
        if (nx * pa[0] + nz * pa[2] > 0) continue;
        var lage, hL = G.ART.stuetze.hoch, tMax = Math.max(t1, t2);
        for (lage = 0; lage < tMax; lage += hL)
          G.wandStueck(zeichner, tiefe, pa, pb, -Math.min(t1, lage + hL), -Math.min(t2, lage + hL), -Math.min(t1, lage), -Math.min(t2, lage), 'stuetze', tex.stuetze, idx, lang_(a, b), nebel, lage > 0);
      }

      // 2. Fahrbahn: Randstein, Asphalt, Linien, Ziel
      var hell = teil.hell;
      vier(punkt(a, -halbW * 1.1), punkt(a, halbW * 1.1), punkt(b, halbW * 1.1), punkt(b, -halbW * 1.1), hell ? f.randstein.hell : f.randstein.dunkel);
      vier(punkt(a, -halbW), punkt(a, halbW), punkt(b, halbW), punkt(b, -halbW), hell ? f.strasse.hell : f.strasse.dunkel);
      if (gr.d < 5500 && b - a === 1) G.koernung(zeichner, a, idx, ort, bild, gr.d);
      if (hell) {
        var lw = halbW / 32;
        vier(punkt(a, -lw), punkt(a, lw), punkt(b, lw), punkt(b, -lw), f.linie);
      }
      var zl, q2, zellen = 12;
      for (zl = a; zl < b; zl++) {
        var tz = teile[(P.basis + zl) % N];
        if (!tz.ziel) continue;
        for (q2 = 0; q2 < zellen; q2++) {
          var u1 = -halbW + 2 * halbW * q2 / zellen, u2 = u1 + 2 * halbW / zellen;
          vier(punkt(zl, u1), punkt(zl, u2), punkt(zl + 1, u2), punkt(zl + 1, u1), ((q2 + tz.index) & 1) ? f.ziel.dunkel : f.ziel.hell);
        }
      }
      if (nebel < 0.985) {
        ctx.globalAlpha = Math.min(0.9, 1 - nebel);
        vier(punkt(a, -halbW * 1.1), punkt(a, halbW * 1.1), punkt(b, halbW * 1.1), punkt(b, -halbW * 1.1), f.nebel);
        ctx.globalAlpha = 1;
      }

      // 3. Felswand (Bergseite) und niedrige Mauer
      for (s2 = 0; s2 < 2; s2++) {
        sk = seiten[s2]; var s3 = sk < 0 ? 0 : 1;
        // Fels eines tiefer liegenden Gegenstuecks (andere Etage) niedriger, damit man die Strasse darauf sieht
        var h1 = hoch[s3][idx] * G.sichtFels(P, a), h2 = hoch[s3][ib] * G.sichtFels(P, b);
        quer = sk * halbW * (D.abstand + 0.03);
        if (h1 > 30 || h2 > 30) G.wandStueck(zeichner, tiefe, punkt(a, quer), punkt(b, quer), 0, 0, h1, h2, 'fels', tex.fels, idx, lang_(a, b), nebel);
        quer = sk * halbW * D.abstand;
        G.wandStueck(zeichner, tiefe, punkt(a, quer), punkt(b, quer), 0, 0, D.niedrig, D.niedrig, 'mauer', tex.mauer, idx, lang_(a, b), nebel);
      }

      dinge(gr, nebel);
    }
    // 4. was in diesem Stueck faehrt und schwebt (fernes zuerst)
    function dinge(gr, nebel) {
      if (nebel === undefined) nebel = W.nebel(Math.max(0, gr.d) / (T.sichtweite * S.segLaenge), T.nebelDichte);
      var l;
      if (gr.extra) {
        gr.extra.sort(function (p1, p2) { return (p1.art === 'rampe' ? 0 : 1) - (p2.art === 'rampe' ? 0 : 1) || p2.j + p2.f - p1.j - p1.f; });
        for (l = 0; l < gr.extra.length; l++) {
          var ding = gr.extra[l];
          if (ding.art === 'rampe') G.rampe(zeichner, ding, ort, bild, vier, nebel);
          else G.ding(zeichner, z, ding, ort, bild, tiefe, nebel);
        }
      }
    }
    if (S.tunnel && S.tunnel.length)
      Rennen.Hangtunnel.zeichne({ Z: zeichner, P: P, teile: teile, L: S.segLaenge, position: z.position, tiefe: tiefe, halbW: halbW, wandH: S.wandH, tex: tex,
        punkt: punkt, vier: vier, hintergrund: function () { G.hintergrund(zeichner, z, horizont); } }, liste, stueck, dinge);
    else for (k = 0; k < liste.length; k++) stueck(liste[k]);
    // das eigene Auto liegt immer obenauf: die Wand daneben verdeckt es nie
    G.spieler(zeichner, z, P, tiefe);

    if (zeichner.funkenLage) {
      ctx.save(); ctx.setTransform(zeichner.funkenLage); Rennen.Wand.funken(ctx, z); ctx.restore();
      zeichner.funkenLage = null;
    }
    if (z.turboAnteil > 0.03) zeichner.zeichneTurboRand(z);
    function lang_(p, q) { return q - p; }
  },

  // Asphalt-Koernung: kleine helle und dunkle Flecken, Lage fest auf der Strasse (bewegt sich mit)
  koernung: function (zeichner, j, idx, ort, bild, dist) {
    var ctx = zeichner.ctx, halbW = Rennen.Technik.strassenBreite;
    var anzahl = dist < 2500 ? 32 : dist < 4000 ? 16 : 8, hell = [], dunkel = [], i, h, p, s, gr;
    for (i = 0; i < anzahl; i++) {
      h = Math.imul(idx * 97 + i + 13, -1640531535) >>> 0;
      h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
      p = ort(j, (h & 1023) / 1024, (((h >>> 10) & 1023) / 1024 * 1.92 - 0.96) * halbW);
      if (p[2] < Rennen.Hang.NAH) continue;
      s = bild(p);
      gr = Math.max(1, Math.min(4, (9 + ((h >>> 20) & 15)) * s.s * zeichner.hoehe / 2));
      ((h >>> 31) ? hell : dunkel).push(s.x, s.y, gr);
    }
    function fuelle(l, farbe) {
      if (!l.length) return;
      ctx.fillStyle = farbe;
      ctx.beginPath();
      for (var q = 0; q < l.length; q += 3) ctx.rect(l[q] - l[q + 2], l[q + 1] - l[q + 2] * 0.3, l[q + 2] * 2, l[q + 2] * 0.6);
      ctx.fill();
    }
    fuelle(hell, 'rgba(235,232,225,0.13)');
    fuelle(dunkel, 'rgba(10,8,14,0.20)');
  },

  // je Art: so viele Teilstuecke je Wiederholung der Textur, Hoehe der ganzen Textur (Welteinheiten), Farbe ohne Bild
  ART: {
    fels:    { teile: 17, hoch: 2600, farbe: '#77726c', krone: '#8d877e' },
    mauer:   { teile: 9,  hoch: 1400, farbe: '#8d7e66', krone: '#d6c9a8' },
    stuetze: { teile: 14, hoch: 2000, farbe: '#5d5446', krone: null }
  },

  // Eine senkrechte Wandflaeche zwischen den Kamerapunkten pa und pb (Fuss auf Fahrbahnhoehe + u, Oberkante + o)
  wandStueck: function (zeichner, tiefe, pa, pb, ua, ub, oa, ob, art, bild, idx, lang, nebel, unten) {
    var G = Rennen.Hang, A = G.ART[art], ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe, NAH = G.NAH;
    var u0 = 0, u1 = 1, zug = 1;
    var ax = pa[0], ay = pa[1], az = pa[2], bx = pb[0], by = pb[1], bz = pb[2];
    if (az < NAH && bz < NAH) return;
    if (az < NAH) { u0 = (NAH - az) / (bz - az); }
    if (bz < NAH) { u1 = (NAH - az) / (bz - az); }
    function ecke(u) {
      var z = az + (bz - az) * u, s = tiefe / z, x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
      var lo = (ua + (ub - ua) * u) * zug, hi = (oa + (ob - oa) * u) * zug;
      return { z: z, x: B / 2 + s * x * B / 2, yu: H / 2 - s * (y + lo) * H / 2, yo: H / 2 - s * (y + hi) * H / 2, h: hi - lo };
    }
    var L = ecke(u0), R = ecke(u1);
    if (L.x > R.x) { var tmp = L; L = R; R = tmp; var tu = u0; u0 = u1; u1 = tu; }
    var breit = R.x - L.x;
    if (R.x < 0 || L.x > B || breit < 0.3) return;
    if (Math.min(L.yo, R.yo) > H || Math.max(L.yu, R.yu) < 0) return;
    var hMax = Math.max(L.yu - L.yo, R.yu - R.yo);
    if (hMax < 0.7) return;

    ctx.beginPath();
    ctx.moveTo(L.x - 0.5, L.yo - 0.5); ctx.lineTo(R.x + 0.5, R.yo - 0.5); ctx.lineTo(R.x + 0.5, R.yu + 0.7); ctx.lineTo(L.x - 0.5, L.yu + 0.7);
    ctx.closePath();
    var gross = hMax > 9;
    if (bild && gross) {
      // Kein Zuschnitt auf die Wandform (ctx.clip): hunderte schraege Zuschnitte je Bild sind auf dem iPad sehr teuer.
      // Oberes Band mit der Neigung der Oberkante, unteres mit der der Unterkante: so stimmen die Raender auch ohne.
      // Texturlage (perspektivisch richtig) in Teilstuecken ab dem Anfang der Flaeche
      // Texturstufe nach der staerksten Verkleinerung (waagerecht bei schraegem Blick, sonst senkrecht)
      var je0 = bild[0].width / A.teile * lang * Math.abs(u1 - u0);
      var klein = Math.max(je0 / breit, bild[0].height * Math.min(1, L.h / A.hoch) / Math.max(1, L.yu - L.yo));
      var bilder = bild[klein > 6 ? 3 : klein > 3 ? 2 : klein > 1.5 ? 1 : 0];
      var tw = bilder.width, th = bilder.height, je = tw / A.teile, start = (idx % A.teile) * je, weit = je * lang;
      var x0 = Math.max(L.x, -2), x1 = Math.min(R.x, B + 2);
      // Neigung der Ober- und Unterkante; laufen sie stark auseinander, wird jeder Streifen in Baender geteilt,
      // jedes mit eigener Neigung (sonst wuerden die Steinreihen am Streifenrand treppenfoermig)
      var mOben = (R.yo - L.yo) / breit, mUnten = (R.yu - L.yu) / breit, spanne = Math.abs(mUnten - mOben);
      var fein = Math.max(1, B / 1180), STREIFEN = G.STREIFEN * fein, STUFE = G.STUFE * fein;      // auf feinen Bildschirmen gleich grosse Streifen, nicht doppelt so viele
      var baender = Math.max(1, Math.min(3, Math.ceil(spanne * STREIFEN / (2 * STUFE))));
      var schrittMax = Math.min(STREIFEN, Math.max(9 * fein, 2 * STUFE * baender / Math.max(spanne, 1e-3)));
      var streifen = Math.max(1, Math.min(Math.ceil((x1 - x0) / schrittMax), 56));
      var schritt = (x1 - x0) / streifen, i, j;
      var zl = 1 / L.z, zr = 1 / R.z;
      for (i = 0; i < streifen; i++) {
        var xa = x0 + i * schritt, xb = xa + schritt;
        var fa = (xa - L.x) / breit, fb = (xb - L.x) / breit, fm = (fa + fb) / 2;
        var pa2 = fa * zr / ((1 - fa) * zl + fa * zr), pb2 = fb * zr / ((1 - fb) * zl + fb * zr), pm = fm * zr / ((1 - fm) * zl + fm * zr);
        var va = u0 + (u1 - u0) * pa2, vb = u0 + (u1 - u0) * pb2;
        var q0 = Math.min(va, vb), q1 = Math.max(va, vb);
        // laeuft die Flaeche im Bild rueckwaerts (rechte Wand), wird die Textur gespiegelt: so schliessen die Streifen an
        var qw = Math.max(0.5, (q1 - q0) * weit), qx = u1 >= u0 ? start + q0 * weit : -(start + q1 * weit);
        qx = ((qx % tw) + tw) % tw;
        if (qx + qw > tw) qx = tw - qw;
        var yu = L.yu + (R.yu - L.yu) * fm, yo = L.yo + (R.yo - L.yo) * fm;
        var hoeheW = L.h + (R.h - L.h) * pm;
        var sh = th * Math.min(1, hoeheW / A.hoch);
        // Fels und Mauer: unten anschlagen; Stuetzmauer: oben anschlagen (haengt nach unten)
        var sy = art === 'stuetze' ? 0 : th - sh;
        var hoehe = yu - yo, bh = hoehe / baender;
        for (j = 0; j < baender; j++) {
          var vm = (j + 0.5) / baender, m = mOben + (mUnten - mOben) * vm;
          if (baender > 1) m = j === 0 ? mOben : j === baender - 1 ? mUnten : m;
          ctx.setTransform(1, m, 0, 1, xa, yo + hoehe * vm - m * schritt / 2);
          var oben = -bh / 2 - (j ? 1 : 0.5), hDest = bh + (j ? 1 : 0.5) + (j < baender - 1 ? 1 : 0.7), ym = yo + hoehe * vm;
          var von = Math.max(oben, -40 - ym), bis = Math.min(oben + hDest, H + 40 - ym);
          if (bis <= von) continue;
          var q = sh / baender / hDest;
          ctx.drawImage(bilder, qx, sy + sh * j / baender + (von - oben) * q, qw, Math.max(0.5, (bis - von) * q), 0, von, schritt + 0.7, bis - von);
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      ctx.fillStyle = A.farbe;
      ctx.fill();
    }
    if (art === 'stuetze' && gross && bild && unten) {      // untere Lagen im Schatten des Hangs
      var g = ctx.createLinearGradient(0, Math.min(L.yo, R.yo), 0, Math.max(L.yu, R.yu));
      g.addColorStop(0, 'rgba(36,40,36,0.15)');
      g.addColorStop(1, 'rgba(36,40,36,0.7)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    // Abschlusskante oben (Krone)
    if (A.krone && hMax > 2 && !unten) {
      var dl = Math.max(1, (L.yu - L.yo) * (art === 'mauer' ? 0.14 : 0.03)), dr = Math.max(1, (R.yu - R.yo) * (art === 'mauer' ? 0.14 : 0.03));
      ctx.fillStyle = A.krone;
      ctx.beginPath();
      ctx.moveTo(L.x, L.yo - 0.5); ctx.lineTo(R.x + 0.5, R.yo - 0.5); ctx.lineTo(R.x + 0.5, R.yo + dr); ctx.lineTo(L.x, L.yo + dl);
      ctx.fill();
    }
    if (nebel < 0.98) {
      ctx.globalAlpha = Math.min(0.9, 1 - nebel);
      ctx.fillStyle = zeichner.daten.farben.nebel;
      ctx.beginPath();
      ctx.moveTo(L.x - 0.5, L.yo - 1); ctx.lineTo(R.x + 0.5, R.yo - 1); ctx.lineTo(R.x + 0.5, R.yu + 0.7); ctx.lineTo(L.x - 0.5, L.yu + 0.7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  },

  // Das eigene Auto: wie in den anderen Welten, mit der Kamerahoehe ueber der Strasse
  spieler: function (zeichner, z, P, tiefe) {
    var teil = { p1: { kamera: { y: P.Y[P.auto] + (P.Y[P.auto + 1] - P.Y[P.auto]) * P.anteil } }, p2: null };
    teil.p2 = teil.p1;
    var s = tiefe / Rennen.Technik.autoZ, dx = s * (z.x - Rennen.Hang.kameraQuer(z.x)) * Rennen.Technik.strassenBreite * zeichner.breite / 2;
    zeichner.ctx.save();
    zeichner.ctx.translate(dx, 0);
    zeichner.zeichneAuto(z, teil, P.anteil, tiefe);
    zeichner.ctx.restore();
  },

  // Eine Scheibe (ein Teilstueck) einer Rampe: Seiten, Deck, Pfeile, an der Kante Balken und Wimpel
  rampe: function (zeichner, ding, ort, bild, vier, nebel) {
    var R = Rennen.Rampen, M = R.material(zeichner.daten), T = Rennen.Technik, ctx = zeichner.ctx;
    var r = ding.rampe, i = ding.scheibe, n = R.LAENGE, W = T.strassenBreite, hoch = R.BILD_HOEHE;
    var j = ding.j, h0 = hoch * i / n, h1 = hoch * (i + 1) / n;
    function p(f, u, h) { return ort(j, f, (r.x + u * R.HALB) * W, h); }
    var alpha = Math.min(1, nebel * 2.2);
    if (alpha < 1) ctx.globalAlpha = alpha;
    vier(p(0, -1.18, 2), p(0, 1.18, 2), p(1, 1.18, 2), p(1, -1.18, 2), 'rgba(0,0,0,0.22)');
    vier(p(0, -1, 0), p(0, -1, h0), p(1, -1, h1), p(1, -1, 0), M.seite);
    vier(p(0, 1, 0), p(0, 1, h0), p(1, 1, h1), p(1, 1, 0), M.seite);
    vier(p(0, -1, h0), p(0, 1, h0), p(1, 1, h1), p(1, -1, h1), i % 2 === 0 ? M.oben : M.unten);
    if (i === 1 || i === 4) {                                                        // Pfeilwinkel nach oben
      var hm = h0 + (h1 - h0) * 0.95;
      vier(p(0, -0.65, h0), p(0.95, 0, hm), p(0.95, 0.001, hm), p(0.5, -0.65, h0 + (h1 - h0) * 0.5), M.pfeil);
      vier(p(0, 0.65, h0), p(0.95, 0, hm), p(0.95, -0.001, hm), p(0.5, 0.65, h0 + (h1 - h0) * 0.5), M.pfeil);
    }
    if (i === n - 1) {
      vier(p(0.82, -1, h1 - 8), p(0.82, 1, h1 - 8), p(1, 1, h1), p(1, -1, h1), M.kante);
      [-1, 1].forEach(function (s) {
        var a = p(1, s, h1), b = p(1, s, h1 + 330);
        if (a[2] < Rennen.Hang.NAH) return;
        var sa = bild(a), sb = bild(b), stab = sa.y - sb.y;
        ctx.strokeStyle = '#2b3f5c';
        ctx.lineWidth = Math.max(1.5, sa.s * W * R.HALB * zeichner.breite / 2 * 0.07);
        ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke();
        ctx.fillStyle = '#ffd23a';
        ctx.beginPath(); ctx.moveTo(sb.x, sb.y); ctx.lineTo(sb.x + s * stab * 0.6, sb.y + stab * 0.22); ctx.lineTo(sb.x, sb.y + stab * 0.44); ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
  },

  // Bild (Fahrzeug oder Hindernis) mit dem Fuss auf der Strasse; breit in halben Fahrbahnbreiten
  aufStrasse: function (zeichner, ding, ort, bild, datei, x, breit, alpha, schatten, mindest) {
    var img = Rennen.Bilder.holen('bilder/bergpass/' + datei + '.webp');
    var T = Rennen.Technik, ctx = zeichner.ctx, B = zeichner.breite;
    var p = ort(ding.j, ding.f, x * T.strassenBreite);
    if (p[2] < Rennen.Hang.NAH + 100 || !img) return null;
    var s = bild(p), dw = breit * s.s * T.strassenBreite * B / 2;
    if (mindest) dw = Math.max(dw, mindest * B);      // auch ganz fern noch zu erkennen
    if (dw < 2) return null;
    var dh = dw * img.naturalHeight / img.naturalWidth;
    if (s.x - dw > B || s.x + dw < 0) return null;
    ctx.globalAlpha = alpha;
    if (schatten) zeichner.schatten(s.x, s.y - dw * 0.02, dw * 0.55, dw * 0.08);
    ctx.drawImage(img, s.x - dw / 2, s.y - dh, dw, dh);
    ctx.globalAlpha = 1;
    return { x: s.x, y: s.y, b: dw, h: dh };
  },

  ding: function (zeichner, z, ding, ort, bild, tiefe, nebel) {
    var ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe, T = Rennen.Technik;
    var alpha = Math.min(1, nebel * 2.2);
    if (ding.art === 'fahrzeug') {
      var v = ding.auto, A = Rennen.BergVerkehr.ARTEN[v.typ];
      // der Gegenverkehr bleibt auch im Dunst gut erkennbar, mit Schein der Lampen
      var al = v.richtung < 0 ? Math.min(1, Math.max(nebel * 3.5, (T.sichtweite - 2 - ding.rel) / 30)) : alpha;     // blendet am Rand ein
      var m = Rennen.Hang.aufStrasse(zeichner, ding, ort, bild, v.typ, v.x, A.breite * T.autoMass, al, true, v.richtung < 0 ? 0.016 : 0.01);
      if (!m) return;
      var lr = m.b * 0.07;
      if (v.richtung < 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,238,170,' + (0.5 * al).toFixed(2) + ')';
        ctx.beginPath();
        var rl = Math.max(2.6, lr);
        for (var si = -1; si <= 1; si += 2) { ctx.moveTo(m.x + si * m.b * 0.3 + rl, m.y - m.h * 0.3); ctx.arc(m.x + si * m.b * 0.3, m.y - m.h * 0.3, rl, 0, 6.2832); }
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else if (v.blinker && ding.blink) {
        ctx.fillStyle = '#ffb400';
        ctx.beginPath(); ctx.arc(m.x + v.blinker * m.b * 0.4, m.y - m.h * 0.3, Math.max(2, lr), 0, 6.2832); ctx.fill();
      }
    } else if (ding.art === 'hindernis') {
      var hi = ding.o;
      Rennen.Hang.aufStrasse(zeichner, ding, ort, bild, hi.name, hi.x, Rennen.BergVerkehr.HINDERNIS[hi.name].breite, alpha, false);
    } else if (ding.art === 'gegner') {
      var g = ding.auto, p = ort(ding.j, ding.f, g.x * T.strassenBreite);
      if (p[2] < Rennen.Hang.NAH + 100) return;
      var s = bild(p), punkt = { schirm: { x: s.x, y: s.y, gx: s.x, gy: s.y, scale: s.s } };
      var ohne = Object.create(g); ohne.x = 0; ohne.zeichenAnteil = 0;
      zeichner.zeichneGegner(ohne, { p1: punkt, p2: punkt, nebel: nebel, hinten: H * 2 }, tiefe);
    } else if (ding.art === 'stern') {
      var o = ding.stern, typ = zeichner.objekte.stern, ps = ort(ding.j, ding.f, o.x * T.strassenBreite);
      if (ps[2] < Rennen.Hang.NAH) return;
      var sc = bild(ps), wippen = Math.sin(z.zeitGesamt * 4 + o.id * 0.9);
      var dw = typ.breite * T.breitenFaktor * sc.s * T.strassenBreite * B / 2 * (1 + 0.08 * wippen);
      if (dw < 2) return;
      var lift = (0.10 + 0.025 * wippen) * sc.s * T.strassenBreite * B / 2;
      if (o.h) lift += (sc.s * (o.h + 190 + 20 * wippen) * H / 2 - dw / 2 - lift) * (1 - Rennen.Rampen.gesunken(z, o));
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.drawImage(typ.bild, sc.x - dw / 2, sc.y - lift - dw, dw, dw);
      ctx.globalAlpha = 1;
    } else {
      // Kurvenschild: Tafel ueber Autohoehe an der Aussenseite
      var t = ding.teil, D = zeichner.daten.wand;
      var pk = ort(ding.j, ding.f, t.schild.seite * (D.abstand - 0.44) * T.strassenBreite, 560);
      if (pk[2] < T.autoZ * 2.6) return;
      var q = bild(pk), halb = q.s * T.strassenBreite * B / 2, breite = 0.86 * halb;
      if (breite < 4) return;
      var img = zeichner.schildBilder[Rennen.Schilder.schluessel(t.schild)];
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.drawImage(img, 0, 0, img.width, img.height * 0.73, q.x - breite / 2, q.y - breite * 0.7, breite, breite * 0.7);
      ctx.globalAlpha = 1;
    }
  }
};
