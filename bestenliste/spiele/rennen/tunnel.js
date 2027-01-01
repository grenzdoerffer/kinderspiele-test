// Tunnel: wo sie liegen (nur Verlauf und Streckennummer zaehlen) und wie Waende, Decke, Licht und Einfahrt aussehen.
// Welche Welt Tunnel bekommt, steht in ihrer Landschaft (Feld "tunnel"). Ohne das Feld gibt es keine Tunnel.
// Die Form kommt aus diesem Feld: halb (halbe lichte Breite), hoch (lichte Hoehe), form 'eckig' (Hochstadt, mit "ecke" =
// abgeschraegte Ecken) oder 'bogen' (Eistunnel, eistunnel.js: senkrechte Waende bis "kaempfer" * hoch, darueber halbe Ellipse).
// Aussehen allein: Fahren, Hindernisse, Sterne, Gegner und Verkehr wissen nichts vom Tunnel.
//
// Alle Masse quer und in der Hoehe in halben Strassenbreiten, gleiche Einheit in beiden Richtungen (wie die Bilder der
// Randobjekte: Pixel bleiben quadratisch), ab der Strassenmitte bzw. ueber der Fahrbahn.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Tunnel = {

  // ---------------------------------------------------------------------------------------------
  // Zahlen (Laengen in Teilstuecken)
  // ---------------------------------------------------------------------------------------------
  LAENGE: [360, 480],
  ZAHL: [1, 2],          // Tunnel je Runde
  NACH_START: 150,       // fruehestens so weit nach der Ziellinie
  VOR_ZIEL: 120,         // Ausfahrt mindestens so weit vor der Ziellinie
  SCHARF: 4,             // scharfe Kurven (wie strecke-zufall.js, ZAHLEN.engAb) nie in Einfahrt oder Tunnel
  EINFAHRT_KURVE: 2,     // rund um die Einfahrt hoechstens so stark (sonst sieht man das Innere zu spaet)
  SPRUNG: 130,           // eine Rampe endet (mit Sprung und Turbo) so weit nach ihrem Anfang; sie liegt davor oder dahinter
  ZWISCHEN: 300,         // zwischen zwei Tunneln mindestens so weit im Freien
  FREI_DAVOR: 60,        // so weit vor der Einfahrt stehen keine Haeuser (sonst ragten sie vor die Fassade)

  RING: 30,              // ein Lichtring alle so viele Teilstuecke: bei Turbo (77 je Sekunde) hoechstens 2,6 je Sekunde
  SCHILD_QUER: 1.36,     // Schildmitte im Tunnel (draussen 1,62)
  SCHILD_BREIT: 0.6,     // Schildbreite im Tunnel (draussen 0,8)
  SCHILD_SICHT: 1.2,     // diese Stelle des Schilds muss zu sehen sein
  NAH: 60,               // naeher als so (Welteinheiten) wird nicht gezeichnet

  // Tunnel fuer diese Strecke waehlen. Nach Hindernissen und Rampen (inhalte.js); benutzt eine eigene Zufallsfolge.
  setzen: function (strecke, daten) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, i, n;
    strecke.tunnel = [];
    for (n = 0; n < N; n++) { teile[n].tunnel = null; teile[n].ohneStadt = false; teile[n].frei = false; teile[n].kristallZu = 0; }
    if (!daten.tunnel) return;
    if (daten.hang) { Rennen.Hangtunnel.setzen(strecke, daten); return; }     // Bergpass
    var zufall = Rennen.Werkzeug.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 3266489917) + 7177) >>> 0);
    var soll = zufall() < 0.45 ? T.ZAHL[1] : T.ZAHL[0];
    var versuch, laenge, liste, s;
    while (strecke.tunnel.length < soll) {
      laenge = T.LAENGE[0] + Math.floor(zufall() * (T.LAENGE[1] - T.LAENGE[0] + 1));
      liste = [];
      // Findet sich keine Stelle: erst kuerzer, dann auch eine staerkere (nicht scharfe) Kurve an der Einfahrt erlauben
      for (versuch = 0; versuch < 3 && !liste.length; versuch++) {
        if (versuch) laenge = T.LAENGE[0];
        for (s = 0; s < N; s++) if (T.passtBei(strecke, s, laenge, versuch > 1 ? T.SCHARF - 0.1 : T.EINFAHRT_KURVE)) liste.push(s);
      }
      if (!liste.length) break;
      s = liste[Math.floor(zufall() * liste.length)];
      var tunnel = { von: s, laenge: laenge };
      strecke.tunnel.push(tunnel);
      for (i = 0; i < laenge; i++) teile[s + i].tunnel = tunnel;
      for (i = -T.FREI_DAVOR; i < laenge; i++) teile[(s + i + N) % N].ohneStadt = true;
      // vor der Einfahrt keine Randobjekte, wenn die Einfahrt breit ist (Gletscher)
      for (i = -(daten.tunnel.freiDavor || 0); i < 0; i++) teile[(s + i + N) % N].frei = true;
    }
    strecke.tunnel.sort(function (a, b) { return a.von - b.von; });
    if (daten.tunnel.form === 'bogen') Rennen.Eistunnel.freihalten(strecke);
  },

  // Halbe lichte Breite in der Hoehe h (in halben Strassenbreiten); -1 = darueber ist die Decke
  breiteBei: function (D, h) {
    if (h > D.hoch) return -1;
    if (D.form !== 'bogen') return D.halb;
    var k = D.kaempfer * D.hoch;
    if (h <= k) return D.halb;
    var a = (h - k) / (D.hoch - k);
    return D.halb * Math.sqrt(Math.max(0, 1 - a * a));
  },

  // Ist der Punkt (Teilstueck ziel, quer u, Hoehe in Welteinheiten) 60 Teilstuecke vorher zu sehen, wenn ab "von" (laenge
  // Teilstuecke) Tunnel ist? Verlauf wie im Zeichner: die Kurven summieren sich zur Seite. start: Lage der Kamera quer.
  // Gibt '' zurueck oder was im Weg ist. Seitenverhaeltnis 1 ist fuer die Decke der unguenstigste Fall.
  sicht: function (strecke, von, laenge, ziel, u, hoch, start) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, D = 60, W = Rennen.Technik.strassenBreite;
    var F = strecke.daten.tunnel, c = (ziel - D + N) % N, xs = [], ys = [], x = 0, dx = 0, k, t, f, y;
    for (k = 0; k <= D; k++) {
      t = teile[(c + k) % N];
      xs[k] = x; ys[k] = t.p1.welt.y; x += dx; dx += t.kurve;
    }
    var y0 = ys[0] + Rennen.Technik.kameraHoehe, y1 = ys[D] + hoch, x0 = start * W, x1 = xs[D] + u * W;
    for (k = 1; k < D; k++) {
      if ((c + k - von + N) % N >= laenge) continue;
      f = k / D; y = y0 + (y1 - y0) * f - ys[k];
      var breit = T.breiteBei(F, y / W);
      if (breit < 0) return 'Decke';
      if (Math.abs(x0 + (x1 - x0) * f - xs[k]) > (breit - 0.02) * W) return 'Wand';
    }
    return '';
  },

  // Sind alle Hindernisse und Kurvenschilder im und am Tunnel so frueh zu sehen wie im Freien?
  allesSichtbar: function (strecke, s, laenge) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, i, j, k, t, n, dinge;
    for (i = 0; i < laenge + 59; i++) {
      n = (s + i) % N; t = teile[n];
      dinge = [];
      for (j = 0; t.hindernisse && j < t.hindernisse.length; j++) dinge.push([t.hindernisse[j].x, 120]);
      if (t.schild) dinge.push([t.schild.seite * T.SCHILD_SICHT, 450]);
      for (j = 0; strecke.daten.tunnel.sternePruefen && t.sterne && j < t.sterne.length; j++) dinge.push([t.sterne[j].x, 150]);
      for (j = 0; j < dinge.length; j++)
        for (k = -1; k <= 1; k++)
          if (T.sicht(strecke, s, laenge, n, dinge[j][0], dinge[j][1], k * 0.67)) return false;
    }
    return true;
  },

  // Darf ein Tunnel dieser Laenge bei Teilstueck s beginnen?
  passtBei: function (strecke, s, laenge, einfahrtKurve) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, i, q, r;
    var d = (s - strecke.ziellinie + N) % N;
    if (d < T.NACH_START || d + laenge > N - T.VOR_ZIEL || s + laenge > N) return false;
    for (i = -40; i <= laenge + 30; i++)
      if (Math.abs(teile[(s + i + N) % N].kurve) >= T.SCHARF) return false;
    for (i = -60; i <= 40; i++)
      if (Math.abs(teile[(s + i + N) % N].kurve) > einfahrtKurve + 0.01) return false;
    for (i = 0; strecke.rampen && i < strecke.rampen.length; i++) {
      r = strecke.rampen[i];
      q = (r.seg - s + N) % N;                  // Rampenbeginn ab der Einfahrt
      if (q <= laenge + 10 || q >= N - T.SPRUNG) return false;
    }
    for (i = 0; i < strecke.tunnel.length; i++) {
      r = strecke.tunnel[i];
      if (s < r.von + r.laenge + T.ZWISCHEN && r.von < s + laenge + T.ZWISCHEN) return false;
    }
    return T.allesSichtbar(strecke, s, laenge);
  },

  // ---------------------------------------------------------------------------------------------
  // Zeichnen
  // ---------------------------------------------------------------------------------------------

  // Was ist in diesem Bild vom Tunnel zu sehen? (nach dem Projizieren). null = nichts.
  blick: function (zeichner, basis, tiefe) {
    var T = Rennen.Tunnel, S = zeichner.strecke, teile = S.teile, N = teile.length, sicht = Rennen.Technik.sichtweite;
    var n, a = -1, b, t, tunnel = null;
    if (!S.tunnel || !S.tunnel.length) return null;
    for (n = 0; n < sicht; n++) {
      t = teile[(basis.index + n) % N];
      if (t.tunnel) { a = n; tunnel = t.tunnel; break; }
    }
    if (a < 0) return null;
    for (b = a; b < sicht && teile[(basis.index + b) % N].tunnel === tunnel; b++);
    var v = {
      von: a, bis: b,                                   // Teilstuecke a bis b-1 (Abstand zur Kamera)
      innen: a === 0,                                    // die Kamera ist im Tunnel
      ausfahrt: b < sicht,                               // das Ende ist zu sehen
      teil: function (k) { return teile[(basis.index + k) % N]; },
      tiefe: tiefe, stuecke: {}
    };
    v.aussenSichtbar = !v.innen || v.ausfahrt;
    // Scheiben: nah jedes Teilstueck, fern zusammengefasst (nach der Streckennummer, damit nichts wandert)
    var k = a, e, schritt;
    while (k < b) {
      schritt = zeichner.daten.tunnel.form === 'bogen' ? (k < 8 ? 1 : k < 24 ? 2 : k < 80 ? 4 : 8)   // weniger, dafuer groessere Eisplatten
        : k < 30 ? 1 : k < 70 ? 2 : k < 130 ? 4 : 8;
      for (e = k + 1; e < b && v.teil(e).index % schritt !== 0; e++);
      v.stuecke[e - 1] = k;
      k = e;
    }
    return v;
  },

  // Querschnitt an einer Stelle: Kamerakoordinaten zu Bildschirm. f: Anteil zwischen den Punkten p und q.
  punkt: function (Z, p, q, f, tiefe) {
    var x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f, z = p.z + (q.z - p.z) * f;
    var s = tiefe / z, B = Z.breite, H = Z.hoehe;
    return { x: B / 2 + s * x * B / 2, y: H / 2 - s * y * H / 2, w: s * Rennen.Technik.strassenBreite * B / 2 };
  },

  // Vorne und hinten einer Scheibe; liegt das vordere Ende hinter der Kamera, wird es nach vorn geschoben
  enden: function (Z, v, a, b) {
    var T = Rennen.Tunnel, p = v.teil(a).p1.kamera, q = v.teil(b - 1).p2.kamera;
    if (q.z <= T.NAH) return null;
    var f = p.z < T.NAH ? (T.NAH - p.z) / (q.z - p.z) : 0;
    // hinten ein wenig laenger, damit zwischen zwei Scheiben keine feine Fuge bleibt
    return [T.punkt(Z, p, q, f, v.tiefe), T.punkt(Z, p, q, 1.03, v.tiefe)];
  },

  // Umriss der Oeffnung: von links unten ueber die Decke nach rechts unten
  umriss: function (ctx, P, neu, D, weiter) {
    var w = P.w, x = P.x, y = P.y, H = D.halb, h = D.hoch, c = D.ecke;
    if (neu) ctx.beginPath();
    if (D.form === 'bogen') { Rennen.Eistunnel.umriss(ctx, P, D, weiter || 1); return; }
    ctx.moveTo(x - H * w, y);
    ctx.lineTo(x - H * w, y - (h - c) * w);
    ctx.lineTo(x - (H - c) * w, y - h * w);
    ctx.lineTo(x + (H - c) * w, y - h * w);
    ctx.lineTo(x + H * w, y - (h - c) * w);
    ctx.lineTo(x + H * w, y);
  },

  // Farbe mit zunehmender Entfernung ins Tunneldunkel mischen (12 Stufen, gemerkt)
  farbe: function (cache, hex, nebel, dunkel) {
    var stufe = Math.round((1 - nebel) * 12);
    if (stufe <= 0) return hex;
    var key = hex + stufe, c = cache[key];
    if (c) return c;
    var t = Math.min(0.92, stufe / 12), i, a, b, out = [];
    for (i = 0; i < 3; i++) {
      a = parseInt(hex.substr(1 + i * 2, 2), 16); b = parseInt(dunkel.substr(1 + i * 2, 2), 16);
      out.push(Math.round(a + (b - a) * t));
    }
    return (cache[key] = 'rgb(' + out.join(',') + ')');
  },

  // Von innen mit sichtbarer Ausfahrt muss draussen nur das Rechteck um die Ausfahrt gezeichnet werden
  ausfahrtRahmen: function (Z, v) {
    var T = Rennen.Tunnel, p = v.teil(v.bis - 1).p2.kamera, P = T.punkt(Z, p, p, 0, v.tiefe), rand = 4 + 0.1 * P.w;
    var D = Z.daten.tunnel;
    return [P.x - D.halb * P.w - rand, P.y - D.hoch * P.w - rand, 2 * (D.halb * P.w + rand), D.hoch * P.w + 2 * rand];
  },

  // Gemalte Tunnel: Die Waende sind lueckenlos deckend. Dunkler Grund ist nur dort noetig, wo die Scheiben ein Stueck
  // weiter vorn noch offen sind; davor wird ohnehin alles uebermalt. Gibt [x, y, breite, hoehe] zurueck.
  grundRahmen: function (Z, v, ende) {
    var T = Rennen.Tunnel, D = Z.daten.tunnel, B = Z.breite, H = Z.hoehe, ganz = [0, 0, B, H], k, a = -1, p, P, r, i, x0 = 1e9, x1 = -1e9, y0;
    if (!D.gemalt || Z.ctx === Z.ctx2d) return ganz;
    for (k = v.von; v.stuecke && k < Math.min(v.bis, v.von + 26); k++) if (v.stuecke[k] !== undefined) a = v.stuecke[k];
    if (v.gruppen) v.gruppen.forEach(function (g) { if (g.a > a && g.a < v.von + 26) a = g.a; });      // Bergpass (hangtunnel.js)
    if (a <= v.von || !v.teil(a).tunnel) return ganz;
    p = v.teil(a).p1.kamera;
    if (p.z < T.NAH * 2) return ganz;
    P = T.punkt(Z, p, p, 0, v.tiefe); r = Rennen.Tunnelwand.ring(D, v.teil(a).tunnel, v.teil(a).index - v.teil(a).tunnel.von); y0 = 1e9;
    for (i = 0; i < r.length; i++) { x0 = Math.min(x0, P.x + r[i][0] * P.w); x1 = Math.max(x1, P.x + r[i][0] * P.w); y0 = Math.min(y0, P.y - r[i][1] * P.w); }
    if (ende) { x0 = Math.min(x0, ende.x - D.halb * ende.w); x1 = Math.max(x1, ende.x + D.halb * ende.w); y0 = Math.min(y0, ende.y - D.hoch * ende.w); P.y = Math.max(P.y, ende.y); }      // die Ausfahrt bleibt ausgespart, also muss sie ganz im Rahmen liegen
    x0 = Math.max(0, Math.floor(x0 - 6)); y0 = Math.max(0, Math.floor(y0 - 6)); x1 = Math.min(B, Math.ceil(x1 + 6));
    return [x0, y0, Math.max(0, x1 - x0), Math.max(0, Math.min(H, Math.ceil(P.y + 6)) - y0)];
  },

  // Von draussen: Rechteck, das ganz in der Oeffnung der Einfahrt liegt (null = zu klein, lohnt nicht). Dahinter muss draussen nichts gemalt werden
  oeffnung: function (Z, v) {
    var T = Rennen.Tunnel, D = Z.daten.tunnel, B = Z.breite, H = Z.hoehe, t = v.teil(v.von), e = t.p1.kamera, P, K, x0, x1, y0, y1;
    if (v.innen || !D.gemalt || D.form !== 'bogen' || Z.ctx === Z.ctx2d || e.z <= T.NAH) return null;
    P = T.punkt(Z, e, e, 0, v.tiefe); K = D.kaempfer * D.hoch;
    x0 = Math.max(0, Math.ceil(P.x - 0.7 * D.halb * P.w)); x1 = Math.min(B, Math.floor(P.x + 0.7 * D.halb * P.w));
    y0 = Math.max(0, Math.ceil(P.y - (K + 0.7 * (D.hoch - K)) * P.w)); y1 = Math.min(H, Math.floor(Math.min(P.y, t.hinten)));
    return (x1 - x0) * (y1 - y0) > 0.3 * B * H ? [x0, y0, x1, y1] : null;
  },

  // Bevor das erste (fernste) Stueck Tunnel gezeichnet wird: Untergrund, damit nirgends etwas durchscheint
  anfang: function (Z, v) {
    var T = Rennen.Tunnel, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, D = Z.daten.tunnel;
    var vorn, ende;
    if (!v.innen) {
      // von draussen: alles Innere nur durch die Oeffnung der Einfahrt
      var t = v.teil(v.von), e = t.p1.kamera;
      vorn = e.z > T.NAH ? T.punkt(Z, e, e, 0, v.tiefe) : null;
      v.geklemmt = false;
      if (vorn) {
        ctx.save();
        // Rechteck um die Oeffnung (schneller als der Umriss; die Ecken deckt die Fassade ab)
        var oben = vorn.y - D.hoch * vorn.w;
        var rand = D.form === 'bogen' ? 0.09 * vorn.w : 0;
        ctx.beginPath(); ctx.rect(vorn.x - D.halb * vorn.w - rand, oben - rand, 2 * D.halb * vorn.w + 2 * rand, Math.max(0, Math.min(vorn.y, t.hinten) - oben + rand)); ctx.clip();
        // beim Bogen zusaetzlich die Bogenform, sonst staenden um eine ferne, blasse Einfahrt dunkle Ecken
        var o = T.oeffnung(Z, v);                          // fuellt die Oeffnung schon den ganzen Schirm, schneidet der Bogen nichts mehr ab
        if (D.form === 'bogen' && !(o && o[0] <= 0 && o[1] <= 0 && o[2] >= B)) { T.umriss(ctx, vorn, true, D, 1.015); ctx.closePath(); ctx.clip(); }
        v.geklemmt = true;
      }
      ctx.fillStyle = D.farben.dunkel;
      var g = T.grundRahmen(Z, v);
      ctx.fillRect(g[0], g[1], g[2], g[3]);
      return;
    }
    ctx.fillStyle = D.farben.dunkel;
    if (!v.ausfahrt) {
      // Eistunnel: was die nahe Fahrbahn gleich ohnehin deckend uebermalt, wird gar nicht erst gefuellt
      var nahe = D.form === 'bogen' && v.teil(6).p1.schirm;
      if (D.gemalt && ctx !== Z.ctx2d) ctx.fillRect.apply(ctx, T.grundRahmen(Z, v)); else if (nahe && nahe.y < H) ctx.fillRect(0, 0, B, nahe.y + 1); else ctx.fillRect(0, 0, B, H);
      return;
    }
    var letztes = v.teil(v.bis - 1).p2.kamera;
    ende = T.punkt(Z, letztes, letztes, 0, v.tiefe);
    ctx.beginPath();
    ctx.rect.apply(ctx, T.grundRahmen(Z, v, ende));
    T.umriss(ctx, ende, false, D);
    ctx.closePath();
    ctx.fill('evenodd');
    if (D.form === 'bogen') { Rennen.Eistunnel.ausfahrt(Z, v, ende); return; }
    // heller Rahmen um die Ausfahrt
    T.umriss(ctx, ende, true, D);
    ctx.strokeStyle = D.farben.ausfahrt;
    ctx.lineWidth = Math.max(2, ende.w * 0.1);
    ctx.stroke();
  },

  // Eine Scheibe: Boden, Waende, Decke, Lichtstreifen; dazu Fugen und Lichtring
  scheibe: function (Z, v, a, b) {
    if (Z.daten.tunnel.form === 'bogen') { Rennen.Eistunnel.scheibe(Z, v, a, b); return; }
    var T = Rennen.Tunnel, ctx = Z.ctx, D = Z.daten.tunnel, F = D.farben, cache = Z.tunnelFarben || (Z.tunnelFarben = {});
    var e = T.enden(Z, v, a, b);
    if (!e) return;
    var P = e[0], Q = e[1], t = v.teil(a), nebel = t.nebel, H = D.halb, h = D.hoch, c = D.ecke, B = Z.breite;
    var index = t.index, i, k, u;
    function f(hex) { return T.farbe(cache, hex, nebel, F.dunkel); }
    function quad(u1, h1, u2, h2, farbe) {       // Flaeche entlang der Strecke zwischen zwei Linien (u1,h1) und (u2,h2)
      ctx.fillStyle = farbe;
      ctx.beginPath();
      ctx.moveTo(P.x + u1 * P.w, P.y - h1 * P.w);
      ctx.lineTo(P.x + u2 * P.w, P.y - h2 * P.w);
      ctx.lineTo(Q.x + u2 * Q.w, Q.y - h2 * Q.w);
      ctx.lineTo(Q.x + u1 * Q.w, Q.y - h1 * Q.w);
      ctx.closePath();
      ctx.fill();
    }
    var wechsel = Math.floor(index / 15) % 2;    // Paneele: etwa viermal je Sekunde, nur wenig Unterschied

    // Boden: Standstreifen, Fahrbahn, Leuchtlinien
    var hs = Z.daten.hochstrasse, sf = Z.daten.farben;
    quad(-H, 0, H, 0, f(t.hell ? hs.streifen.hell : hs.streifen.dunkel));
    quad(-1, 0, 1, 0, f(t.hell ? sf.strasse.hell : sf.strasse.dunkel));
    if (a < 60) for (i = 0; i < hs.spiegel.length; i++) {      // nasser Asphalt wie draussen (zeichnen.js, nassSpiegel)
      var sp = hs.spiegel[i];
      if (((index >> 2) + i * 3) % 5 === 0) continue;
      u = sp[1] * (0.7 + 0.3 * (((index >> 1) + i) % 3) / 2);
      quad(sp[0] - u, 0, sp[0] + u, 0, sp[2]);
    }
    // Neonlinien wie draussen (hochstrasse.js), damit sie an Ein- und Ausfahrt ohne Sprung weiterlaufen
    var HR = Rennen.Hochstrasse;
    HR.rand(ctx, P.x, P.y, P.w, Q.x, Q.y, Q.w, hs.neon);
    if (t.hell && a < 90) HR.spuren(ctx, P.x, P.y, P.w, Q.x, Q.y, Q.w, hs.neon);
    // Waende: Betonsockel, Metall darueber
    for (k = -1; k <= 1; k += 2) {
      quad(k * H, 0, k * H, 0.34, f(F.sockel[wechsel]));
      quad(k * H, 0.34, k * H, h - c, f(F.wand[wechsel]));
      quad(k * H, h - c, k * (H - c), h, f(F.schraege[wechsel]));
    }
    quad(-(H - c), h, H - c, h, f(F.decke[wechsel]));
    // durchlaufende Lichtstreifen: links Cyan, rechts Magenta, Deckenmitte warmes Orange
    for (k = -1; k <= 1; k += 2) {
      var licht = k < 0 ? F.cyan : F.magenta;
      quad(k * H, 0.86, k * H, 0.98, f(licht[1]));
      quad(k * H, 0.895, k * H, 0.945, f(licht[0]));
      quad(k * H, 0.30, k * H, 0.34, f(F.orange[1]));
    }
    quad(-0.14, h, 0.14, h, f(F.orange[1]));
    quad(-0.05, h, 0.05, h, f(F.orange[0]));

    // Fugen zwischen den Paneelen und Lichtring (am vorderen Ende der Teilstuecke)
    for (i = a; i < b; i++) {
      var n = v.teil(i).index;
      if (n % 15 !== 0) continue;
      var p = v.teil(i).p1.kamera;
      if (p.z <= T.NAH) continue;
      var R = T.punkt(Z, p, p, 0, v.tiefe), nebelR = v.teil(i).nebel;
      if (R.w > B * 3) continue;
      if (n % T.RING === 0) T.ring(Z, R, n % (2 * T.RING) === 0 ? F.cyan : F.magenta, nebelR);
      else {
        T.umriss(ctx, R, true, D);
        ctx.strokeStyle = T.farbe(cache, F.fuge, nebelR, F.dunkel);
        ctx.lineWidth = Math.max(1, R.w * 0.025);
        ctx.stroke();
      }
    }
  },

  // Sanfter Lichtring: breiter schwacher Schein, schmaler Kern; in der Ferne blasser statt duenner (kein Flimmern)
  ring: function (Z, P, licht, nebel) {
    var ctx = Z.ctx, T = Rennen.Tunnel;
    var breit = P.w * 0.09, alpha = Math.min(1, nebel * 1.4) * Math.min(1, breit / 1.5);
    if (alpha < 0.03) return;
    T.umriss(ctx, P, true, Z.daten.tunnel);
    ctx.strokeStyle = licht[0];
    ctx.globalAlpha = alpha * 0.22;
    ctx.lineWidth = Math.max(3, breit * 1.6);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = Math.max(1.5, breit * 0.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // Sockel unter der Einfahrt (hinter der Fahrbahn gezeichnet, sonst schwebte die Fassade ueber der Tiefe)
  sockel: function (Z, v) {
    var T = Rennen.Tunnel, ctx = Z.ctx, D = Z.daten.tunnel;
    var p = v.teil(v.von).p1.kamera;
    if (v.innen || p.z <= T.NAH || (D.form === 'bogen' && !D.sockel)) return;
    var P = T.punkt(Z, p, p, 0, v.tiefe), M = D.einfahrt, breit = 2 * D.halb / (M.rechts - M.links) * P.w;
    var x = P.x - (M.links + M.rechts) / 2 * breit;
    var g = ctx.createLinearGradient(0, P.y, 0, P.y + 1.8 * P.w);
    g.addColorStop(0, D.farben.fassade);
    g.addColorStop(1, 'rgba(29,34,58,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, P.y - 1, breit, 1.8 * P.w);
  },

  // Gemalter Bogen rund um die Oeffnung (Feld "bogen"): bleibt auch ganz nah scharf, das Fassadenbild waere dort zu grob
  BOGEN: 0.42,
  schmuckbogen: function (Z, P, pfad) {
    var W = Rennen.Tunnelwand, D = Z.daten.tunnel, r = W.ring(D, { laenge: 0, von: 0, glatt: true }, 0), v = W.hoehen(D, false), i, g = Rennen.Tunnel.BOGEN;
    var m = W.muster(Z, pfad, P.w > 500 ? 0 : P.w > 220 ? 1 : 2, P.w > 900 ? 1 : P.w > 400 ? 2 : 3), K = D.kaempfer * D.hoch, a = 1 + g / D.halb, b = 1 + g / (D.hoch - K);
    if (!m) return;
    var innen = r.map(function (c) { return [P.x + c[0] * P.w, P.y - c[1] * P.w]; }), aussen = r.map(function (c) { return [P.x + c[0] * a * P.w, P.y - (c[1] <= K ? c[1] : K + (c[1] - K) * b) * P.w]; });
    for (i = 0; i + 1 < r.length; i++) W.flaeche(Z, m, innen[i], aussen[i], innen[i + 1], aussen[i + 1], v[i] * 0.6, v[i + 1] * 0.6, 0.02, 0.98);
  },

  // Vorbau: ein Gewoelbe aus Fels ragt "vor" Teilstuecke weit vor die Einfahrt. So hat der Tunnelmund eine echte Tiefe, die sich
  // beim Naeherkommen verschiebt. Je Teilstueck ein Ring (innen, zum Tunnel hin dunkler), ganz vorn die Stirn mit rauem Rand und
  // Korallen. Der freie Raum wird nirgends enger als der Tunnel selbst. Nur Aussehen.
  vorbauRing: function (D, a) {                            // a = 0 am Tunnel, 1 vorn
    var V = D.einfahrt.vorbau, key = Math.round(a * V.vor), merk = V.ringe || (V.ringe = {}), E = Rennen.Eistunnel;
    if (merk[key]) return merk[key];
    var r = Rennen.Tunnelwand.ring(D, { laenge: 0, von: 0, glatt: true }, 0), fein = [], i, k, q, x, y, l, n;
    for (i = 0; i + 1 < r.length; i++) for (k = 0; k < 2; k++) fein.push([r[i][0] + (r[i + 1][0] - r[i][0]) * k / 2, r[i][1] + (r[i + 1][1] - r[i][1]) * k / 2]);
    fein.push(r[r.length - 1]);
    n = fein.length;
    return (merk[key] = fein.map(function (c, i) {
      l = Math.sqrt(c[0] * c[0] + c[1] * c[1]) || 1; x = c[0] / l; y = c[1] / l;
      q = a * (0.05 + 0.20 * E.zahl(i, 911)) + (a > 0 ? 0.035 * E.zahl(i * 31 + key, 913) : 0);
      y = i === 0 || i === n - 1 ? 0 : c[1] + y * q; x = c[0] + x * q;
      l = 1.72 + 0.16 * y;                                  // nie hinter die Felswaende des Einschnitts (Fuss 1,75), sonst stechen sie durch
      return [Math.max(-l, Math.min(l, x)), y];
    }));
  },
  vorbau: function (Z, v, n) {
    var T = Rennen.Tunnel, W = Rennen.Tunnelwand, E = Rennen.Eistunnel, D = Z.daten.tunnel, V = D.einfahrt.vorbau, d = v.von - n, ctx = Z.ctx, i, c;
    if (d > V.vor) return;
    var t = v.teil(n), p = t.p1.kamera, q = t.p2.kamera;
    if (q.z <= T.NAH) return;
    var f = p.z < T.NAH ? (T.NAH - p.z) / (q.z - p.z) : 0, P = T.punkt(Z, p, q, f, v.tiefe), Q = T.punkt(Z, p, q, 1.03, v.tiefe);
    var A = T.vorbauRing(D, d / V.vor), I = T.vorbauRing(D, (d - 1) / V.vor), m = W.muster(Z, V.fels, P.w > 420 ? 1 : 2, P.w > 420 ? 1 : 2);
    if (!m) return;
    function auf(R, c) { return [R.x + c[0] * R.w, R.y - c[1] * R.w]; }
    var knapp = t.hinten < P.y - 0.5, L = A.length;
    if (!V.bogen) for (V.bogen = [0], i = 1; i < L; i++) V.bogen.push(V.bogen[i - 1] + Math.sqrt(Math.pow(A[i][0] - A[i - 1][0], 2) + Math.pow(A[i][1] - A[i - 1][1], 2)) * 0.107);      // Lage im Bild: 1 = ganze Breite
    ctx.save();
    if (knapp) { ctx.beginPath(); ctx.rect(0, 0, Z.breite, Math.max(0, t.hinten)); ctx.clip(); }
    var alt = ctx.globalAlpha, dunkel = 0.62 * (1 - d / V.vor) + 0.10;
    for (i = 0; i + 1 < L; i++) {
      var a = auf(P, A[i]), b = auf(P, A[i + 1]), g = auf(Q, I[i]), h = auf(Q, I[i + 1]);
      W.flaeche(Z, m, a, g, b, h, V.bogen[i], V.bogen[i + 1], V.kante * d / V.vor, V.kante * (d - 1) / V.vor);      // laeuft ohne Naht in die Stirn weiter
      ctx.fillStyle = 'rgba(' + V.schatten + ',' + (dunkel + 0.16 * E.zahl(i + d * 3, 921)).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(h[0], h[1]); ctx.lineTo(g[0], g[1]); ctx.closePath(); ctx.fill();
    }
    if (d === V.vor && f === 0) {                          // Stirn: rauer Felsrand, darauf die Korallen
      var aussen = A.map(function (c, i) {
        var l = Math.sqrt(c[0] * c[0] + c[1] * c[1]) || 1, w = V.rand * (0.75 + 0.6 * E.zahl(i, 931));
        return [c[0] + c[0] / l * w, i === 0 || i === L - 1 ? 0 : c[1] + c[1] / l * w];
      });
      for (i = 0; i + 1 < L; i++) W.flaeche(Z, m, auf(P, A[i]), auf(P, aussen[i]), auf(P, A[i + 1]), auf(P, aussen[i + 1]), V.bogen[i], V.bogen[i + 1], V.kante, V.kante + V.rand * 0.36);
      for (var k = 1; k < 4; k++) {                         // nach aussen dunkler: der Rand geht in den Fels dahinter ueber
        ctx.beginPath();
        for (i = 0; i < L; i++) { c = auf(P, [A[i][0] + (aussen[i][0] - A[i][0]) * (1 - 0.2 * k), A[i][1] + (aussen[i][1] - A[i][1]) * (1 - 0.2 * k)]); if (i) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]); }
        for (i = L - 1; i >= 0; i--) { c = auf(P, aussen[i]); ctx.lineTo(c[0], c[1]); }
        ctx.closePath(); ctx.fillStyle = 'rgba(' + V.schatten + ',0.17)'; ctx.fill();
      }
      V.korallen.forEach(function (K) {                     // [Bild, Lage auf dem Bogen 0..1, Groesse, gespiegelt]
        var bild = Rennen.Bilder.holen(K[0]); if (!bild) return;
        var o = Math.round(K[1] * (L - 1)), s = auf(P, [(A[o][0] * 0.7 + aussen[o][0] * 0.3), (A[o][1] * 0.7 + aussen[o][1] * 0.3)]), h = K[2] * P.w, w = h * bild.naturalWidth / bild.naturalHeight;
        var fuss = K[1] < 0.06 || K[1] > 0.94, dreh = fuss ? 0 : Math.atan2(A[o][0], A[o][1] - 0.5) * 0.85;
        if (s[0] + h + w < 0 || s[0] - h - w > Z.breite || s[1] - h - w > Z.hoehe || s[1] + h + w < 0) return;
        ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(dreh); if (K[3]) ctx.scale(-1, 1);
        ctx.drawImage(Rennen.Zeichner.fein(bild, w), -w / 2, -h * 0.93, w, h); ctx.restore();
      });
    }
    ctx.globalAlpha = alt;
    ctx.restore();
  },

  // Die Einfahrt: Bild quer ueber der Strasse (nur von draussen). Ihre Oeffnung deckt sich mit dem Querschnitt.
  einfahrt: function (Z, v) {
    var T = Rennen.Tunnel, ctx = Z.ctx, D = Z.daten.tunnel, B = Z.breite, H = Z.hoehe;
    if (v.geklemmt) { ctx.restore(); v.geklemmt = false; }
    var t = v.teil(v.von), p = t.p1.kamera;
    if (p.z <= T.NAH) return;
    var P = T.punkt(Z, p, p, 0, v.tiefe);
    // so nah, dass die Oeffnung das ganze Bild fuellt: nichts mehr zu zeichnen
    var bog = D.form === 'bogen';
    if (bog ? T.breiteBei(D, P.y / P.w) * P.w > Math.max(P.x, B - P.x) + 2
            : P.x - D.halb * P.w < -2 && P.x + D.halb * P.w > B + 2 && P.y - (D.hoch - D.ecke) * P.w < -2) return;
    var M = D.einfahrt, breit = 2 * D.halb / (M.rechts - M.links) * P.w;
    var x = P.x - (M.links + M.rechts) / 2 * breit, unten = P.y, sicht = Math.min(unten, t.hinten);
    var bild = Rennen.Bilder && Rennen.Bilder.holen(M.bild);
    var alpha = Math.min(1, t.nebel * (D.klar ? 9 : 2.6));
    if (alpha < 1) ctx.globalAlpha = alpha;
    if (bild) {
      var hoch = breit * bild.naturalHeight / bild.naturalWidth, oben = unten - hoch;
      if (sicht > oben) {
        // nur den sichtbaren Ausschnitt zeichnen (nah ist das Bild viel groesser als der Bildschirm)
        var x1 = Math.max(0, x), x2 = Math.min(B, x + breit), y1 = Math.max(0, oben), y2 = Math.min(H, sicht);
        var sx = bild.naturalWidth / breit, sy = bild.naturalHeight / hoch;
        if (x2 > x1 && y2 > y1)
          ctx.drawImage(bild, (x1 - x) * sx, (y1 - oben) * sy, (x2 - x1) * sx, (y2 - y1) * sy, x1, y1, x2 - x1, y2 - y1);
      }
    } else {
      // ohne Bild: dunkle Wand mit leuchtendem Rahmen
      ctx.beginPath();
      ctx.rect(x, unten - 2.6 * P.w, breit, 2.6 * P.w);
      T.umriss(ctx, P, false, D);
      ctx.closePath();
      ctx.fillStyle = D.farben.fassade;
      ctx.fill('evenodd');
      T.umriss(ctx, P, true, D);
      ctx.strokeStyle = D.farben.cyan ? D.farben.cyan[0] : D.farben.ausfahrt;
      ctx.lineWidth = Math.max(1, P.w * 0.06);
      ctx.stroke();
    }
    if (M.bogen && sicht > 0) {
      var hinterKuppe = sicht < unten - 0.5;                  // die Einfahrt liegt tiefer als eine Kuppe davor: auch der Bogen endet dort
      if (hinterKuppe) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, B, sicht); ctx.clip(); }
      T.schmuckbogen(Z, P, M.bogen);
      if (hinterKuppe) ctx.restore();
    }
    if (alpha < 1) ctx.globalAlpha = 1;
  }
};
