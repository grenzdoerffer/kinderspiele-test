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

  // Die Kamera folgt dem Auto quer immer mit demselben Anteil. So wandert das Auto auf dem Bildschirm gleichmaessig von der
  // Mitte bis zur Mauer. (Frueher folgte sie bis 0,45 ganz und blieb dann fast stehen: Das Auto schoss das letzte Stueck zur Mauer.)
  // An der Mauer steht die Kamera so weit weg wie vorher, sonst klebte sie an der Wand.
  KAMERA_FOLGT: 0.76,
  kameraQuer: function (x) { return Rennen.Hang.KAMERA_FOLGT * x; },

  // Lage aller Teilstueck-Grenzen rund um das Auto in Kamerakoordinaten (X quer, Y Hoehe, Z nach vorn).
  // Der Ursprung liegt autoZ hinter dem Auto, die Blickrichtung ist die Fahrtrichtung am Auto.
  aufbauen: function (zeichner, z, position) {
    var T = Rennen.Technik, S = zeichner.strecke, teile = S.teile, N = teile.length, L = S.segLaenge, H = S.daten.hang;
    var W = Rennen.Werkzeug;
    var car = W.schleife(position, T.autoZ, S.laenge);
    var ai = Math.floor(car / L) % N, f = (car % L) / L;
    var vor = Rennen.Hang.WEIT, hinten = Rennen.Hang.ZURUECK;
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

  WEIT: 300,             // so viele Teilstuecke voraus: die Strasse hinter der naechsten Kehre gehoert dazu
  KLAR: 1.1,             // Dunst nach echter Entfernung: ferne Strasse bleibt klar erkennbar
  // Wie klar man ein Stueck sieht (1 = ganz klar); die letzten 50 Teilstuecke verschwinden weich im Dunst
  sicht: function (gr, S) {
    var W = Rennen.Werkzeug, G = Rennen.Hang, ende = Math.max(0, Math.min(1, (G.WEIT - gr.b) / 50));
    return W.nebel(Math.max(0, gr.d) / (220 * S.segLaenge), G.KLAR) * (0.12 + 0.88 * ende);
  },

  // 1 = Fels in voller Hoehe; kleiner fuer Stuecke in Gegenrichtung, die unter dem Auto liegen
  sichtFels: function (P, i) {
    var gegen = Math.max(0, Math.min(1, (Math.abs(P.R[i]) - 1.6) / 1.0));
    var tief = Math.max(0, Math.min(1, (-P.D[i] - 500) / 1500));
    return 1 - gegen * tief;
  },

  veraltet: function (zeichner) {
    var C = zeichner.hangBilder;
    return !C || C.B !== zeichner.breite || C.H !== zeichner.hoehe || C.stand !== zeichner.stand();
  },

  // Hintergrund: Himmel ueberall, Bergpanorama ueber dem Horizont, Tal darunter; beide drehen sich mit der Fahrtrichtung
  hintergrund: function (zeichner, z, horizont) {
    var ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe, f = zeichner.daten.farben;
    var B2 = Rennen.Bilder;
    var pan = B2 && B2.holen(zeichner.daten.panorama), tal = B2 && B2.holen(zeichner.daten.tal);
    var ph = Math.round(H * 0.62), pb = Math.max(B, pan ? Math.round(pan.naturalWidth * ph / pan.naturalHeight) : B);
    var C = zeichner.hangBilder;
    if (Rennen.Hang.veraltet(zeichner)) {
      if (C) { zeichner.hergeben([C.pan, C.tal]); for (var alt in C.wand) zeichner.hergeben(C.wand[alt]); }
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
    // sonst zeichnet ihn hangtunnel.js an seiner Stelle. Veraltete Bilder zuerst ersetzen: Dabei werden auch die alten Wandbilder freigegeben
    if (G.veraltet(zeichner) || !S.tunnel || !S.tunnel.length) G.hintergrund(zeichner, z, horizont);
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
        if (rel > -1 && rel < Rennen.Hang.WEIT - 2) einordnen(rel, { art: 'gegner', auto: g });
      }
      // Fahrzeuge in beide Richtungen (bergverkehr.js): auch knapp hinter dem Auto, damit keines sichtbar verschwindet
      for (k = 0; k < r.verkehr.length; k++) {
        var v = r.verkehr[k], relV = v.aktiv ? relAb(v.weg) : 1e9;
        if (relV > -P.auto && relV < Rennen.Hang.WEIT - 2) einordnen(relV, { art: 'fahrzeug', auto: v, rel: relV, blink: Math.floor(r.zeit * 3.2) % 2 === 0 });
      }
    }
    for (k = -1; k < Rennen.Hang.WEIT - 1; k++) {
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
        if (qr + l >= -P.auto + 1 && qr + l < Rennen.Hang.WEIT - 2) einordnen(qr + l, { art: 'rampe', rampe: ra, scheibe: l });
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
    function vier(a, b, c, d, farbe, dicht) {      // dicht: die ferne Kante (c, d) knapp verlaengern, damit zwischen zwei Stuecken nichts durchblitzt
      var ein = [a, b, c, d], aus = [], q, u, v, t2, vx = 0, vy = 0;
      if (dicht && Math.min(a[2], b[2], c[2], d[2]) > 0) {
        vx = ((c[0] / c[2] + d[0] / d[2]) - (a[0] / a[2] + b[0] / b[2])) * tiefe * B / 4;
        vy = -((c[1] / c[2] + d[1] / d[2]) - (a[1] / a[2] + b[1] / b[2])) * tiefe * H / 4;
        t2 = Math.sqrt(vx * vx + vy * vy) || 1; vx *= 0.9 / t2; vy *= 0.9 / t2;
      }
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
        if (dicht && (aus[q] === c || aus[q] === d)) { sx += vx; sy += vy; }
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
    // Oberseite der niedrigen Mauer: einzelne Decksteine, nah mit Fugen, fern in einem Stueck
    function mauerkrone(gr, sk, nebel) {
      var n = gr.b - gr.a > 1 || gr.d > 5000 ? 1 : 2, i0 = (P.basis + gr.a) % N, innen = sk * halbW * (D.abstand - 0.012), aussen = sk * halbW * (D.abstand + 0.075), q;
      function p(u, quer) {
        var o = u <= 0 ? punkt(gr.a, quer) : u >= 1 ? punkt(gr.b, quer) : null, x, y;
        if (!o) { x = punkt(gr.a, quer); y = punkt(gr.b, quer); o = [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u, x[2] + (y[2] - x[2]) * u]; }
        o[1] += D.niedrig * G.rau(i0 + u * (gr.b - gr.a), G.RAU.mauer) + 6;
        return o;
      }
      for (q = 0; q < n; q++) {
        var fuge = n > 1 ? 0.03 : 0, u1 = q / n, u2 = (q + 1) / n, ton = G.DECKSTEIN[Math.floor(G.zufall(i0 * 2 + q + (sk > 0 ? 5000 : 0)) * G.DECKSTEIN.length)];
        if (gr.b - gr.a > 1) ton = G.DECKSTEIN[0];
        if (fuge) vier(p(u1, innen), p(u1, aussen), p(u2, aussen), p(u2, innen), G.dunst('#77705f', nebel, f.nebel), true);
        vier(p(u1 + fuge, innen), p(u1 + fuge, aussen), p(u2, aussen), p(u2, innen), G.dunst(ton, nebel, f.nebel), true);
      }
    }
    function stueck(gr) {
      var a = gr.a, b = gr.b, l;
      idx = (P.basis + a) % N;
      var teil = teile[idx], nebel = Rennen.Hang.sicht(gr, S);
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
      function farbig(x) { return G.dunst(x, nebel, f.nebel); }                    // Dunst gleich in die Farbe gemischt: keine durchsichtigen Schichten, keine Querstriche
      var rs = farbig(hell ? f.randstein.hell : f.randstein.dunkel);
      vier(punkt(a, -halbW * 1.1), punkt(a, -halbW * 0.99), punkt(b, -halbW * 0.99), punkt(b, -halbW * 1.1), rs, true);
      vier(punkt(a, halbW * 0.99), punkt(a, halbW * 1.1), punkt(b, halbW * 1.1), punkt(b, halbW * 0.99), rs, true);
      vier(punkt(a, -halbW), punkt(a, halbW), punkt(b, halbW), punkt(b, -halbW), farbig(f.strasse.hell), true);
      if (gr.d < 8000) for (s2 = 0; s2 < G.SPUREN.length; s2 += 2)                     // abgefahrene Radspuren: laengs, ruhig
        vier(punkt(a, halbW * G.SPUREN[s2]), punkt(a, halbW * G.SPUREN[s2 + 1]), punkt(b, halbW * G.SPUREN[s2 + 1]), punkt(b, halbW * G.SPUREN[s2]), farbig(f.strasse.dunkel), true);
      var lw = Math.max(halbW / 32, 0.7 * Math.max(NAH, gr.d) / (tiefe * B / 2)), lz;        // fern nie duenner als gut ein Bildpunkt
      for (lz = a; lz < b; lz++) if (teile[(P.basis + lz) % N].hell)                         // jeder Strich einzeln, auch in der Ferne
        vier(punkt(lz, -lw), punkt(lz, lw), punkt(lz + 1, lw), punkt(lz + 1, -lw), farbig(f.linie), true);
      var zl, q2, zellen = 12;
      for (zl = a; zl < b; zl++) {
        var tz = teile[(P.basis + zl) % N];
        if (!tz.ziel) continue;
        for (q2 = 0; q2 < zellen; q2++) {
          var u1 = -halbW + 2 * halbW * q2 / zellen, u2 = u1 + 2 * halbW / zellen;
          vier(punkt(zl, u1), punkt(zl, u2), punkt(zl + 1, u2), punkt(zl + 1, u1), farbig(((q2 + tz.index) & 1) ? f.ziel.dunkel : f.ziel.hell));
        }
      }
      // 3. Felswand (Bergseite) und niedrige Mauer
      for (s2 = 0; s2 < 2; s2++) {
        sk = seiten[s2]; var s3 = sk < 0 ? 0 : 1;
        // Fels eines tiefer liegenden Gegenstuecks (andere Etage) niedriger, damit man die Strasse darauf sieht
        var h1 = hoch[s3][idx] * G.sichtFels(P, a), h2 = hoch[s3][ib] * G.sichtFels(P, b);
        quer = sk * halbW * (D.abstand + 0.03);
        if (h1 > 30 || h2 > 30) G.wandStueck(zeichner, tiefe, punkt(a, quer), punkt(b, quer), 0, 0, h1, h2, 'fels', tex.fels, idx, lang_(a, b), nebel, false, G.RAU.fels);
        quer = sk * halbW * D.abstand;
        G.wandStueck(zeichner, tiefe, punkt(a, quer), punkt(b, quer), 0, 0, D.niedrig, D.niedrig, 'mauer', tex.mauer, idx, lang_(a, b), nebel, false, G.RAU.mauer);
        mauerkrone(gr, sk, nebel);
      }

      dinge(gr, nebel);
    }
    // 4. was in diesem Stueck faehrt und schwebt (fernes zuerst)
    function dinge(gr, nebel) {
      if (nebel === undefined) nebel = Rennen.Hang.sicht(gr, S);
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

  // Farbe mit Dunst gemischt (gemerkt, in 50 Stufen)
  dunst: function (farbe, nebel, ziel) {
    if (nebel >= 0.985) return farbe;
    var G = Rennen.Hang, a = Math.round(Math.min(0.9, 1 - nebel) * 50), k = farbe + a, m = G.dunstMerk || (G.dunstMerk = {}), i, out = [];
    if (m[k]) return m[k];
    for (i = 1; i < 7; i += 2) out.push(Math.round(parseInt(farbe.substr(i, 2), 16) * (1 - a / 50) + parseInt(ziel.substr(i, 2), 16) * a / 50));
    return (m[k] = 'rgb(' + out.join(',') + ')');
  },

  // Unregelmaessige Oberkante, fest an der Strecke (s in Teilstuecken): je Art [Abstand der Stuetzstellen, Anteil, ...], nur nach unten
  RAU: { fels: [5.3, 0.17, 1.7, 0.11], mauer: [0.5, 0.05] },
  SPUREN: [-0.76, -0.6, -0.4, -0.24, 0.24, 0.4, 0.6, 0.76],      // von, bis (halbe Strassenbreiten)
  DECKSTEIN: ['#b9ae96', '#c6bca4', '#aba089', '#bfb39a', '#b2a994'],
  zufall: function (n) { var h = Math.imul((n | 0) + 7919, -1640531535); h = Math.imul(h ^ (h >>> 15), -2048144777); h ^= h >>> 13; return (h >>> 0) / 4294967296; },
  rau: function (s, art) {
    var G = Rennen.Hang, w = 1, i, k, t;
    for (i = 0; i < art.length; i += 2) { t = s / art[i]; k = Math.floor(t); t -= k; w -= art[i + 1] * (G.zufall(k + i * 9000) * (1 - t) + G.zufall(k + 1 + i * 9000) * t); }
    return w;
  },

  // je Art: so viele Teilstuecke je Wiederholung der Textur, Hoehe der ganzen Textur (Welteinheiten), Farbe ohne Bild
  ART: {
    fels:    { teile: 17, hoch: 2600, farbe: '#77726c', krone: '#7d8259' },
    mauer:   { teile: 9,  hoch: 1400, farbe: '#8d7e66', krone: null },
    stuetze: { teile: 14, hoch: 2000, farbe: '#5d5446', krone: null }
  },

  // Eine senkrechte Wandflaeche zwischen den Kamerapunkten pa und pb (Fuss auf Fahrbahnhoehe + u, Oberkante + o).
  // Gefuellt wird mit dem Bild als Muster, je Feld zwei Dreiecke (so passt alles nahtlos aneinander). Fuer das iPad ist das viel
  // leichter als frueher hunderte schraeg gestellte Bildstreifen. rau: unregelmaessige Oberkante (siehe RAU)
  wandStueck: function (zeichner, tiefe, pa, pb, ua, ub, oa, ob, art, bild, idx, lang, nebel, unten, rau) {
    var G = Rennen.Hang, A = G.ART[art], ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe, NAH = G.NAH;
    var ax = pa[0], ay = pa[1], az = pa[2], bx = pb[0], by = pb[1], bz = pb[2], k, n;
    if (az < NAH && bz < NAH) return;
    function ecke(u) {
      var z = az + (bz - az) * u, s = tiefe / z, x = ax + (bx - ax) * u, y = ay + (by - ay) * u, lo = ua + (ub - ua) * u, hi = oa + (ob - oa) * u;
      if (rau) hi = lo + (hi - lo) * G.rau(idx + u * lang, rau);
      return { u: u, s: s, y: y, lo: lo, hi: hi, x: B / 2 + s * x * B / 2, yu: H / 2 - s * (y + lo) * H / 2, yo: H / 2 - s * (y + hi) * H / 2 };
    }
    // Feste Teilung (1, 2, 4 oder 8 Felder je Stueck): nah fein, sonst waere das Bild verzerrt
    var kurz = Math.max(NAH, Math.min(az, bz)), weit = Math.max(az, bz), hPx = tiefe / kurz * Math.max(oa - ua, ob - ub) * H / 2;
    if (hPx < 0.7) return;
    n = weit / kurz > 1.3 ? 8 : weit / kurz > 1.12 ? 4 : weit / kurz > 1.05 || (rau && hPx > 25) ? 2 : 1;
    if (hPx < 25) n = 1;
    var u0 = az < NAH ? (NAH - az) / (bz - az) : 0, u1 = bz < NAH ? (NAH - az) / (bz - az) : 1, c = [ecke(u0)];
    for (k = 1; k < n; k++) if (k / n > u0 + 1e-4 && k / n < u1 - 1e-4) c.push(ecke(k / n));
    c.push(ecke(u1)); n = c.length - 1;
    var L = c[0], R = c[n], breit = Math.abs(R.x - L.x);
    if (Math.max(L.x, R.x) < 0 || Math.min(L.x, R.x) > B || breit < 0.3) return;
    if (Math.min(L.yo, R.yo) > H || Math.max(L.yu, R.yu) < 0) return;
    var sinn = R.x >= L.x ? 1 : -1, gross = hPx > 9;

    function umriss() {                                          // ganzer Umriss, einen halben Bildpunkt groesser
      ctx.beginPath();
      for (k = 0; k <= n; k++) { var x = c[k].x + (k === 0 ? -0.5 : k === n ? 0.5 : 0) * sinn; if (k) ctx.lineTo(x, c[k].yo - 0.5); else ctx.moveTo(x, c[k].yo - 0.5); }
      for (k = n; k >= 0; k--) ctx.lineTo(c[k].x + (k === 0 ? -0.5 : k === n ? 0.5 : 0) * sinn, c[k].yu + 0.7);
      ctx.closePath();
    }
    if (bild && gross) {
      // Bildstufe nach der staerksten Verkleinerung (waagerecht bei schraegem Blick, sonst senkrecht)
      var klein = Math.max(bild[0].width / A.teile * lang * (u1 - u0) / breit, bild[0].height / A.hoch / (tiefe / weit * H / 2));
      var bd = bild[klein > 6 ? 3 : klein > 3 ? 2 : klein > 1.5 ? 1 : 0], tw = bd.width, th = bd.height, je = tw / A.teile, start = (idx % A.teile) * je;
      ctx.fillStyle = bd.muster || (bd.muster = ctx.createPattern(bd, 'repeat'));
      var tx = function (e) { return start + e.u * je * lang; };
      var tu = function (e) { return art === 'stuetze' ? th * Math.min(1, (e.hi - e.lo) / A.hoch) : th; };       // Stuetzmauer haengt nach unten, sonst steht das Bild auf dem Boden
      var to = function (e) { return art === 'stuetze' ? 0 : th * (1 - Math.min(1, (e.hi - e.lo) / A.hoch)); };
      var fuelle = function (x1, y1, a1, b1, x2, y2, a2, b2, x3, y3, a3, b3) {      // Muster so legen, dass drei Punkte stimmen
        var d = (a2 - a1) * (b3 - b1) - (a3 - a1) * (b2 - b1);
        if (Math.abs(d) < 1e-6) return;
        var m11 = ((x2 - x1) * (b3 - b1) - (x3 - x1) * (b2 - b1)) / d, m21 = ((x3 - x1) * (a2 - a1) - (x2 - x1) * (a3 - a1)) / d;
        var m12 = ((y2 - y1) * (b3 - b1) - (y3 - y1) * (b2 - b1)) / d, m22 = ((y3 - y1) * (a2 - a1) - (y2 - y1) * (a3 - a1)) / d;
        if (Math.abs(m11 * m22 - m12 * m21) < 1e-9) return;
        ctx.setTransform(m11, m12, m21, m22, x1 - m11 * a1 - m21 * b1, y1 - m12 * a1 - m22 * b1);
        ctx.fill();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      };
      for (k = 0; k < n; k++) {
        var p = c[k], q = c[k + 1];
        if (Math.max(p.x, q.x) < -1 || Math.min(p.x, q.x) > B + 1) continue;
        var pu = tu(p), po = to(p), qu = tu(q), qo = to(q), px = tx(p), qx = tx(q), w = 0.6 * sinn;
        // Verzerrung klein halten: laeuft das Feld stark auseinander, in mehrere Lagen teilen (hoechstens 5)
        var lagen = Math.max(1, Math.min(5, Math.ceil(Math.abs((p.yu - p.yo) - (q.yu - q.yo)) / 9))), l;
        for (l = 0; l < lagen; l++) {
          var f1 = l / lagen, f2 = (l + 1) / lagen, py1 = p.yu + (p.yo - p.yu) * f1, py2 = p.yu + (p.yo - p.yu) * f2, qy1 = q.yu + (q.yo - q.yu) * f1, qy2 = q.yu + (q.yo - q.yu) * f2;
          if (Math.max(py1, qy1) < 0 || Math.min(py2, qy2) > H) continue;
          var pt1 = pu + (po - pu) * f1, pt2 = pu + (po - pu) * f2, qt1 = qu + (qo - qu) * f1, qt2 = qu + (qo - qu) * f2;
          ctx.beginPath(); ctx.moveTo(p.x - w, py1 + 0.7); ctx.lineTo(p.x - w, py2 - 0.5); ctx.lineTo(q.x + w, qy2 - 0.5); ctx.lineTo(q.x + w, qy1 + 0.7); ctx.closePath();
          fuelle(p.x, py1, px, pt1, p.x, py2, px, pt2, q.x, qy2, qx, qt2);
          // zweites Dreieck nur, wenn es sichtbar anders liegt
          if (Math.abs((py1 - py2) - (qy1 - qy2)) < 1.2) continue;
          ctx.beginPath(); ctx.moveTo(p.x - w, py1 + 0.7); ctx.lineTo(q.x + w, qy2 - 0.5); ctx.lineTo(q.x + w, qy1 + 0.7); ctx.closePath();
          fuelle(p.x, py1, px, pt1, q.x, qy2, qx, qt2, q.x, qy1, qx, qt1);
        }
      }
    } else {
      umriss(); ctx.fillStyle = G.dunst(A.farbe, nebel, zeichner.daten.farben.nebel); ctx.fill();
    }
    if (art === 'stuetze' && gross && bild && unten) {      // untere Lagen im Schatten des Hangs
      umriss();
      var g = ctx.createLinearGradient(0, Math.min(L.yo, R.yo), 0, Math.max(L.yu, R.yu));
      g.addColorStop(0, 'rgba(36,40,36,0.15)');
      g.addColorStop(1, 'rgba(36,40,36,0.7)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    if (nebel < 0.98 && gross && bild) {
      umriss();
      ctx.globalAlpha = Math.min(0.9, 1 - nebel);
      ctx.fillStyle = zeichner.daten.farben.nebel;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Bewuchs auf der Felskante, unregelmaessig dick
    if (A.krone && rau && gross) {
      ctx.fillStyle = G.dunst(A.krone, nebel, zeichner.daten.farben.nebel);
      ctx.beginPath();
      for (k = 0; k <= n; k++) ctx.lineTo(c[k].x + (k === 0 ? -0.5 : k === n ? 0.5 : 0) * sinn, c[k].yo - 0.8);
      for (k = n; k >= 0; k--) ctx.lineTo(c[k].x + (k === 0 ? -0.5 : k === n ? 0.5 : 0) * sinn, c[k].yo + c[k].s * H / 2 * (12 + 90 * G.zufall(Math.round((idx + c[k].u * lang) * 8) + 333)));
      ctx.fill();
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
      var al = v.richtung < 0 ? Math.min(1, Math.max(nebel * 3.5, (Rennen.Hang.WEIT - 2 - ding.rel) / 30)) : alpha;     // blendet am Rand ein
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
      if (t.tunnel) { Rennen.Hangtunnel.schild(zeichner, t, function (quer, hoch) { return ort(ding.j, ding.f, quer * T.strassenBreite, hoch * T.strassenBreite); }, bild, alpha); return; }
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
