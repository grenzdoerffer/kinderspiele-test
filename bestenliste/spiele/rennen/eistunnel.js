// Eistunnel (tunnel.js, form 'bogen'): gewoelbte Eishoehle im Gletscher. Waende und Decke aus unregelmaessigen Eisplatten
// mit hellen Kanten, Violett in der Tiefe, Eiszapfen an der Decke, leuchtende Eiskristalle am Rand, Eisboegen statt
// Lichtringe (alle Tunnel.RING Teilstuecke: bei Turbo unter 3 je Sekunde). Alles folgt fest aus der Streckennummer des
// Teilstuecks: nichts flackert. Masse quer und in der Hoehe in halben Strassenbreiten. Kein "shadowBlur".

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Eistunnel = {

  WINKEL: [180, 150, 120, 90, 60, 30, 0],  // Ecken des Bogens
  PLATTE: 12,            // Laenge einer Eisplatte in Teilstuecken
  RAUH: 0.16,            // so weit steht eine Ecke hoechstens nach AUSSEN (nie nach innen: Sicht und Fahrbahn bleiben frei)
  ZAPFEN_ALLE: 9,        // alle so viele Teilstuecke eine Gruppe Eiszapfen (etwa zwei von drei Stellen besetzt)
  KRISTALL_ALLE: 11,
  SCHMUCK_WEIT: 80,      // weiter weg (Teilstuecke) werden Zapfen und Kristalle nicht gezeichnet (nur wenige Punkte gross)
  ZAPFEN_SPITZE: 1.25,   // tiefer haengt kein Zapfen (Kamera: 0,5 ueber der Fahrbahn)
  KRISTALL_HOCH: [0.30, 0.55],

  // ---------------------------------------------------------------------------------------------
  // Urzeittiere im Eis: unbewegte Szenen, nur Schmuck. Eine Szene steht als aufrechtes Bild an einer Stelle der
  // Strecke ausserhalb des Querschnitts; jede naehere Wandscheibe zeichnet sie, auf ihre eigene Wandflaeche
  // zugeschnitten. So liegt sie nie ueber der Fahrbahn oder in der Tunneloeffnung. Bewegung nur durchs Vorbeifahren.
  // ---------------------------------------------------------------------------------------------
  SZENE_ERSTE: 45,       // erste Szene so weit nach der Einfahrt (Teilstuecke)
  SZENE_ALLE: 40,        // Abstand der Szenen, links und rechts im Wechsel
  SZENE_ENDE: 20,        // letzte spaetestens so weit vor der Ausfahrt
  FERN: 100,             // so weit weg beginnt das Einblenden; auf derselben Seite liegen Szenen 80 auseinander
  EINBLENDEN: 25,
  DECKUNG: 0.85,         // leicht durchsichtig: wie im Eis
  INNEN: 1.75,           // innerer Rand der Wandszenen (halbe Strassenbreiten ab Strassenmitte)

  // h: Hoehe, fuss: Hoehe ueber der Fahrbahn. Breite Bilder sind niedriger, damit die ganze Szene beim Heranfahren
  // lange genug auf den Bildschirm passt. flug: ueber dem Gewoelbe. name und text stehen beim Anschauen (umschau.js) dabei;
  // die Funde (Flugzeug 1946, Ski, Handschuh, Schuh, Kerzenkaestchen) gibt es wirklich.
  SZENEN: [
    { bild: 'duell', h: 1.7, fuss: 0.12, name: 'Dreihorn und Raubsaurier', text: 'Mit seinen Hörnern konnte sich das Dreihorn gut wehren.' },
    { bild: 'mammut', h: 2.2, fuss: 0.1, name: 'Mammut in Gefahr', text: 'Die Mutter stellt sich vor ihr Junges.' },
    { bild: 'jagd', h: 1.85, fuss: 0.2, name: 'Raubkatze und Hirsch', text: 'Der Hirsch ist schnell. Ob er entkommt?' },
    { bild: 'flieger', h: 1.45, fuss: 2.2, flug: true, name: 'Flugsaurier', text: 'Flugsaurier waren keine Vögel. Ihre Flügel waren aus Haut.' },
    { bild: 'schwanzhieb', h: 1.9, fuss: 0.1, name: 'Stegosaurus', text: 'Mit den Stacheln am Schwanz konnte er sich verteidigen.' },
    { bild: 'langhals', h: 2.7, fuss: 0.1, name: 'Langhals', text: 'Mit dem langen Hals kam er an Blätter hoch oben.' },
    { bild: 'fossilien', h: 1.95, fuss: 0.15, name: 'Versteinerungen', text: 'Aus Knochen und Schneckenhäusern wurde in Millionen Jahren Stein.' },
    { bild: 'baeren', h: 2.2, fuss: 0.1, name: 'Höhlenbären', text: 'Höhlenbären waren riesig, fraßen aber vor allem Pflanzen.' },
    { bild: 'mammutherde', h: 1.9, fuss: 0.1, name: 'Mammutfamilie', text: 'Das dicke Fell hielt die Mammuts in der Eiszeit warm.' },
    { bild: 'nest', h: 1.85, fuss: 0.1, name: 'Saurier-Nest', text: 'Saurier legten Eier. Hier schlüpfen gerade die Kleinen.' },
    { bild: 'pinguine', h: 1.75, fuss: 0.1, name: 'Pinguine', text: 'Auf dem Bauch rutschen Pinguine schneller, als sie laufen.' },
    { bild: 'urpferde', h: 1.6, fuss: 0.1, name: 'Wildpferde', text: 'Wildpferde lebten schon in der Eiszeit.' },
    { bild: 'riesenhirsch', h: 2.6, fuss: 0.1, name: 'Riesenhirsch', text: 'Sein Geweih konnte über drei Meter breit werden.' },
    { bild: 'woelfe', h: 2, fuss: 0.1, name: 'Wölfe', text: 'Mit ihrem Heulen rufen sich Wölfe über weite Strecken.' },
    { bild: 'libellen', h: 2, fuss: 0.15, name: 'Riesenlibellen', text: 'Vor 300 Millionen Jahren waren manche Libellen so groß wie Möwen.' },
    { bild: 'flugzeug', h: 1.6, fuss: 0.12, name: 'Echter Fund: ein Flugzeug', text: '1946 musste ein Flugzeug auf einem Gletscher in der Schweiz notlanden. Alle wurden gerettet.' },
    { bild: 'ski', h: 2.4, fuss: 0.12, name: 'Echter Fund: alte Ski', text: 'In Norwegen lag ein Paar Ski ungefähr 1300 Jahre im Eis.' },
    { bild: 'kinderfund', h: 1.15, fuss: 0.3, name: 'Verlorene Sachen', text: 'Handschuhe, Schuhe und Kerzenkästchen taute das Eis wirklich schon frei. Das Holzpferd ist erfunden.' },
    { bild: 'rucksack', h: 1.8, fuss: 0.12, name: 'Bergsteiger-Rucksack', text: 'Was im Gletscher verschwindet, taucht oft erst nach vielen Jahren wieder auf.' },
    { bild: 'schiff', h: 2.5, fuss: 0.1, name: 'Drachenschiff', text: 'Das ist erfunden. Aber wer weiß, was noch alles im Eis steckt?' },
    { bild: 'kristalle', h: 2.2, fuss: 0.05, name: 'Kristalle', text: 'Manche Kristalle wachsen viele Tausend Jahre lang.' },
    { bild: 'truhe', h: 2.1, fuss: 0.12, name: 'Schatztruhe', text: 'Der Schatz ist erfunden. Wem hat er wohl gehört?' }
  ],

  // Andere Welten (hoehlen.js) bringen eigene Bilder mit: Feld "motive" im Tunnel der Landschaft, Dateien tunnel-<bild>.webp
  motive: function (D) { return D.motive || Rennen.Eistunnel.SZENEN; },
  pfad: function (D, art) {
    return (D.gemalt && D.gemalt.aufWand ? 'bilder/' + D.ordner + '/wand-' : D.motive ? 'bilder/' + D.ordner + '/tunnel-' : 'bilder/winterberge/eisszene-') + Rennen.Eistunnel.motive(D)[art].bild + '.webp';
  },

  // Welche Szene wo: fest aus der Lage der Tunnel; auf der ganzen Strecke keine doppelt, solange es noch andere gibt
  reihen: function (strecke) {
    var E = Rennen.Eistunnel, stapel = [], D = strecke.daten.tunnel, alle = D.szeneAlle || E.SZENE_ALLE;
    strecke.tunnel.forEach(function (tu) {
      if (D.motive) stapel = [];                         // wenige Bilder: in jedem Tunnel von vorn, so steht keines doppelt
      var arten, out = tu.szenen = [], i, s, seite = E.zahl(tu.von, 501) < 0.5 ? -1 : 1;
      if (D.gemalt && D.gemalt.halle) return;              // die Waende sind ueberall selbst bemalt
      if (D.szeneGerade) { E.gerade(strecke, tu, D).forEach(function (s, j) { nimm(s, j); }); return; }
      for (i = 0, s = D.szeneErste || E.SZENE_ERSTE; s <= tu.laenge - E.SZENE_ENDE; s += alle, i++) {
        if (D.gemalt && Math.abs(s - tu.laenge / 2) < Rennen.Tunnelwand.RAUM + 12) continue;      // im grossen Raum sind die Waende selbst bemalt
        nimm(s, i);
      }
      function nimm(s, i) {
        if (!stapel.length) {
          arten = E.motive(D).map(function (x, j) { return j; });
          while (arten.length) stapel.push(arten.splice(Math.floor(E.zahl(tu.von + out.length, 510 + arten.length) * arten.length), 1)[0]);
        }
        if (D.gemalt && D.gemalt.eingelassen) s = E.ohneLampe(strecke, tu, s, i % 2 ? -seite : seite);
        out.push({ seg: tu.von + s, art: stapel.shift(), seite: i % 2 ? -seite : seite, spiegel: E.zahl(tu.von + s, 520) < 0.5 });
      }
    });
  },

  // Ein eingelassenes Bild so verschieben (hoechstens 20 Teilstuecke), dass davor auf derselben Seite moeglichst lange keine Lampe steht
  ohneLampe: function (strecke, tu, s, seite) {
    var l = Rennen.Tunnelwand.lampen({ strecke: strecke }, tu), best = s, wert = -1, d, i, frei;
    for (d = 0; d <= 40; d++) {
      i = s + (d % 2 ? 1 : -1) * Math.ceil(d / 2);
      if (i < 24 || i > tu.laenge - 26 || Math.abs(i - tu.laenge / 2) < Rennen.Tunnelwand.RAUM + 12) continue;
      for (frei = -14; frei < 45 && l[i - frei] !== seite; frei++);
      if (frei > wert) { wert = frei; best = i; }
    }
    return best;
  },
  // Stellen fuer Bilder, die gerade gesehen werden sollen (Feld "szeneGerade": erlaubte Kruemmung): In Kurven wuerden sie sich verziehen.
  // Zuerst im Abstand szeneAlle; sind es in einem kurvigen Tunnel zu wenige, enger auf den geraden Stuecken.
  gerade: function (strecke, tu, D) {
    var E = Rennen.Eistunnel, best = 0, wert = 1e9, out;
    function biegung(s) {
      for (var i = s - 20, m = 0; i <= s + 20; i++) m = Math.max(m, Math.abs((strecke.teile[tu.von + i] || {}).kurve || 0));
      return m;
    }
    function suche(abstand, grenze) {
      for (var s = D.szeneErste || E.SZENE_ERSTE, r = []; s <= tu.laenge - E.SZENE_ENDE;) {
        var k = Math.abs(s - tu.laenge / 2) < Rennen.Tunnelwand.RAUM + 22 ? 1e8 : biegung(s);
        if (k < wert) { wert = k; best = s; }
        if (k <= grenze) { r.push(s); s += abstand; } else s += 3;
      }
      return r;
    }
    out = suche(D.szeneAlle, D.szeneGerade);
    if (out.length < 5) out = suche(45, D.szeneGerade);
    for (var g = D.szeneGerade + 0.4; out.length < 3 && g < 6; g += 0.4) out = suche(45, g);      // sehr kurvig: dann die Stellen mit der kleinsten Biegung
    return out.length ? out : [best];
  },
  szenenVon: function (strecke, tu) {
    if (!tu.szenen) Rennen.Eistunnel.reihen(strecke);
    return tu.szenen;
  },

  // Das Bild einer Szene mit feinen Rissen und kleinen Kristallen davor, einmal gezeichnet und gemerkt
  imEis: function (Z, art) {
    var E = Rennen.Eistunnel, merk = Z.eisSzenen || (Z.eisSzenen = {}), D = Z.daten.tunnel;
    if (merk[art]) return merk[art];
    var bild = Rennen.Bilder.holen(E.pfad(D, art));
    if (!bild) return null;
    var alt = Object.keys(merk);                         // hoechstens zwoelf behalten (Bildspeicher)
    if (alt.length >= 12) for (var weg = 0; weg < 6; weg++) delete merk[alt[weg]];
    var c = document.createElement('canvas'), W = c.width = bild.naturalWidth, H = c.height = bild.naturalHeight;
    var x = c.getContext('2d'), i, j, px, py, winkel, lang;
    if (D.motive) {                                      // Nische im Fels: warmer Schein hinter dem Bild, keine Risse
      x.save(); x.translate(W / 2, H / 2); x.scale(W / 2, H / 2);
      var g = x.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      g.addColorStop(0, 'rgba(' + D.farben.schein + ',0.75)'); g.addColorStop(0.6, 'rgba(' + D.farben.schein + ',0.4)'); g.addColorStop(1, 'rgba(' + D.farben.schein + ',0)');
      x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
      x.drawImage(bild, W * 0.06, H * 0.06, W * 0.88, H * 0.88);
      return (merk[art] = c);
    }
    x.drawImage(bild, 0, 0);
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (i = 0; i < 5; i++) {                            // Risse: gezackte duenne Linien mit einem Seitenast
      px = W * (0.08 + 0.21 * i + 0.1 * E.zahl(art, 600 + i)); py = H * (0.05 + 0.6 * E.zahl(art, 610 + i));
      winkel = 0.5 + 2.1 * E.zahl(art, 620 + i); lang = H * 0.11;
      x.beginPath(); x.moveTo(px, py);
      for (j = 0; j < 4; j++) {
        var w = winkel + (E.zahl(art * 9 + i, 630 + j) - 0.5) * 1.4;
        px += Math.cos(w) * lang; py += Math.sin(w) * lang;
        x.lineTo(px, py);
        if (j === 1) { x.lineTo(px + Math.cos(w - 1.1) * lang * 0.8, py + Math.sin(w - 1.1) * lang * 0.8); x.moveTo(px, py); }
      }
      x.strokeStyle = 'rgba(225,248,255,0.5)'; x.lineWidth = Math.max(1.5, H * 0.006); x.stroke();
    }
    var liste = Z.daten.tunnel.kristalle;                // Kristalle unten an den Ecken
    var stellen = [[0.04, 0.30], [0.11, 0.18], [0.95, 0.26]];
    if (art !== 3) for (i = 0; i < stellen.length; i++) {
      var k = Rennen.Bilder.holen(liste[Math.floor(E.zahl(art, 650 + i) * liste.length)]);
      if (!k) continue;
      var kh = H * stellen[i][1], kw = kh * k.naturalWidth / k.naturalHeight;
      x.globalAlpha = 0.8;
      x.drawImage(k, W * stellen[i][0] - kw / 2, H - kh, kw, kh);
    }
    return (merk[art] = c);
  },

  // Tunnel mit "klar": schon von weitem heller, damit er sich nicht erst kurz davor aufbaut
  klar: function (D, nebel) { return D.klar ? Math.pow(nebel, D.klar) : nebel; },

  // Galerie (Tunnel mit "galerie"): die Bilder haengen gerahmt flach an der Wand und laufen mit ihr in die Tiefe.
  // Jede Wandscheibe zeichnet ihren Streifen des Bildes, in schmalen Spalten, jede fuer sich perspektivisch schraeg gestellt.
  galerie: function (Z, v, a, b) {
    var E = Rennen.Eistunnel, T = Rennen.Tunnel, D = Z.daten.tunnel, G = D.galerie, ctx = Z.ctx, tu = v.teil(a).tunnel;
    var szenen = E.szenenVon(Z.strecke, tu), i, k, c, n, t0, t1, f0, f1, u0, u1, R0, R1;
    var untenQ = T.breiteBei(D, G.unten) - 0.03, obenQ = T.breiteBei(D, G.oben) - 0.03, W = Rennen.Technik.strassenBreite, S = Rennen.Technik.segmentLaenge;
    for (i = 0; i < szenen.length; i++) {
      var sz = szenen[i], von = v.teil(a).index, bild, lang;
      if (sz.seg - 40 > von + (b - a) || sz.seg + 40 < von) continue;
      bild = E.gemaelde(Z, sz.art);
      if (!bild) continue;
      lang = (G.oben - G.unten) * bild.width / bild.height * W / S;            // Laenge an der Wand in Teilstuecken
      for (k = b - 1; k >= a; k--) {
        f0 = (v.teil(k).index - sz.seg) / lang + 0.5; f1 = f0 + 1 / lang;
        if (f1 <= 0 || f0 >= 1) continue;
        var p = v.teil(k).p1.kamera, q = v.teil(k).p2.kamera;
        t0 = f0 < 0 ? -f0 * lang : 0; t1 = f1 > 1 ? 1 - (f1 - 1) * lang : 1;
        if (q.z <= T.NAH) continue;
        if (p.z + (q.z - p.z) * t0 < T.NAH) t0 = (T.NAH - p.z) / (q.z - p.z);
        if (t1 - t0 < 0.001) continue;
        R0 = T.punkt(Z, p, q, t0, v.tiefe); R1 = T.punkt(Z, p, q, t1, v.tiefe);
        var x0 = R0.x + sz.seite * untenQ * R0.w, x1 = R1.x + sz.seite * untenQ * R1.w;
        if (Math.max(x0, x1) < -R0.w * 0.2 || Math.min(x0, x1) > Z.breite + R0.w * 0.2) continue;
        n = Math.max(1, Math.min(28, Math.ceil(Math.abs(x1 - x0) / 14)));
        var fern = E.fern(k), M = Rennen.Zeichner.fein(bild, (G.oben - G.unten) * R1.w * bild.width / bild.height);
        ctx.save();
        ctx.globalAlpha = fern;
        for (c = n - 1; c >= 0; c--) {
          var ta = t0 + (t1 - t0) * c / n, tb = t0 + (t1 - t0) * (c + 1) / n;
          R0 = T.punkt(Z, p, q, ta, v.tiefe); R1 = T.punkt(Z, p, q, tb, v.tiefe);
          u0 = f0 + ta / lang; u1 = f0 + tb / lang;                            // links haengt der Bildanfang vorn, rechts hinten
          var L = sz.seite < 0 ? R0 : R1, Q = sz.seite < 0 ? R1 : R0, ua = sz.seite < 0 ? u0 : 1 - u1, ub = sz.seite < 0 ? u1 : 1 - u0;
          var lx = L.x + sz.seite * untenQ * L.w, rx = Q.x + sz.seite * untenQ * Q.w, lxo = L.x + sz.seite * obenQ * L.w, rxo = Q.x + sz.seite * obenQ * Q.w;
          var ly = L.y - G.unten * L.w, ry = Q.y - G.unten * Q.w, lyo = L.y - G.oben * L.w, ryo = Q.y - G.oben * Q.w;
          var sx = ua * M.width, sw = Math.max(0.5, (ub - ua) * M.width);
          // Parallelogramm: Mittel aus Ober- und Unterkante, Mittel aus linker und rechter Kante; etwas breiter gegen Fugen
          var ax = ((rx - lx) + (rxo - lxo)) / 2, ay = ((ry - ly) + (ryo - lyo)) / 2, bx = ((lx - lxo) + (rx - rxo)) / 2, by = ((ly - lyo) + (ry - ryo)) / 2;
          var mx = (lx + rx + lxo + rxo) / 4, my = (ly + ry + lyo + ryo) / 4, mehr = 1 + 0.7 / Math.max(1, Math.abs(ax));
          ctx.setTransform(ax, ay, bx, by, mx - ax / 2 - bx / 2, my - ay / 2 - by / 2);
          ctx.drawImage(M, sx, 0, Math.min(sw, M.width - sx), M.height, 0, 0, mehr, 1);
        }
        ctx.restore();
      }
    }
  },
  fern: function (k) { var E = Rennen.Eistunnel; return Math.max(0, Math.min(1, (E.FERN - k) / E.EINBLENDEN)); },

  // Ein Gemaelde mit Goldrahmen und Lampenlicht, einmal gezeichnet und gemerkt. Motive ohne eigenen Hintergrund stehen
  // vor dunklem Stoff; "voll" = das Bild fuellt den Rahmen ganz.
  gemaelde: function (Z, art) {
    var E = Rennen.Eistunnel, D = Z.daten.tunnel, merk = Z.gemaelde || (Z.gemaelde = {}), o = E.motive(D)[art];
    if (merk[art]) return merk[art];
    var bild = Rennen.Bilder.holen(E.pfad(D, art));
    if (!bild) return null;
    var H = 460, r = 34, v = bild.naturalWidth / bild.naturalHeight, ih = H - 2 * r, iw = Math.round(ih * Math.max(0.8, Math.min(1.5, v * (o.voll ? 1 : 1.08))));
    var c = document.createElement('canvas'), W = c.width = iw + 2 * r; c.height = H;
    var x = c.getContext('2d'), g, i, m, bw, bh;
    var gold = ['#6b4a16', '#c9973a', '#f3d683', '#b07d28', '#7a5418'];
    for (i = 0; i < gold.length; i++) { m = i * r / gold.length; x.fillStyle = gold[i]; x.fillRect(m, m, W - 2 * m, H - 2 * m); }
    x.save(); x.beginPath(); x.rect(r, r, iw, ih); x.clip();
    if (o.voll) { bh = Math.max(ih, iw / v); bw = bh * v; x.drawImage(bild, r + (iw - bw) / 2, r + (ih - bh) / 2, bw, bh); }
    else {
      g = x.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.5, W * 0.62);
      g.addColorStop(0, '#3f8a86'); g.addColorStop(1, '#123a45');
      x.fillStyle = g; x.fillRect(r, r, iw, ih);
      bh = Math.min(ih * 0.88, iw * 0.9 / v); bw = bh * v;
      x.drawImage(bild, r + (iw - bw) / 2, r + (ih - bh) / 2, bw, bh);
    }
    g = x.createRadialGradient(W / 2, r, 5, W / 2, r, H);                        // Lampe ueber dem Bild
    g.addColorStop(0, 'rgba(255,236,180,0.38)'); g.addColorStop(0.6, 'rgba(255,236,180,0.05)'); g.addColorStop(1, 'rgba(0,10,20,0.28)');
    x.fillStyle = g; x.fillRect(r, r, iw, ih); x.restore();
    x.strokeStyle = 'rgba(40,24,6,0.8)'; x.lineWidth = 3; x.strokeRect(r, r, iw, ih);
    return (merk[art] = c);
  },

  // Einmal je Bild: wo steht welche Szene auf dem Bildschirm? (v ist in jedem Bild neu)
  funde: function (Z, v) {
    if (v.funde) return v.funde;
    var E = Rennen.Eistunnel, T = Rennen.Tunnel, out = (v.funde = []);
    var N = Z.strecke.teile.length, hier = v.teil(0).index, tu = v.teil(v.von).tunnel;
    var szenen = E.szenenVon(Z.strecke, tu), i;
    for (i = 0; i < szenen.length; i++) {
      var sz = szenen[i], k = (sz.seg - hier + N) % N, o = E.motive(Z.daten.tunnel)[sz.art];
      if (k < 1 || k >= E.FERN) continue;
      var t = v.teil(k), p = t.p1.kamera;
      if (p.z <= T.NAH) continue;
      var gemalt = Z.daten.tunnel.gemalt && Z.daten.tunnel.gemalt.malerei, bild = gemalt ? Rennen.Bilder.holen(E.pfad(Z.daten.tunnel, sz.art)) : E.imEis(Z, sz.art);
      if (!bild) continue;
      var R = T.punkt(Z, p, p, 0, v.tiefe), h = o.h * R.w, w = h * bild.width / bild.height;
      var x = o.flug ? R.x + sz.seite * 0.3 * R.w - w / 2 : R.x + sz.seite * (Math.min(E.INNEN, Z.daten.tunnel.halb) * R.w + w / 2) - w / 2;
      var y = R.y - o.fuss * R.w - h;
      if (x + w < 0 || x > Z.breite || y + h < 0 || y > Z.hoehe) continue;
      out.push({ k: k, seg: sz.seg, art: sz.art, bild: bild, x: x, y: y, w: w, h: h, spiegel: sz.spiegel,
        alpha: (Z.daten.tunnel.motive ? 1 : E.DECKUNG) * Math.min(1, (E.FERN - k) / E.EINBLENDEN) });
    }
    out.sort(function (a, b) { return b.k - a.k; });     // fern zuerst
    return out;
  },

  // Die Szenen, die durch die Wandflaeche dieser Scheibe (zwischen den Boegen p bei P und q bei Q) zu sehen sind
  szenen: function (Z, v, a, b, p, q, P, Q) {
    var E = Rennen.Eistunnel, T = Rennen.Tunnel, D = Z.daten.tunnel, ctx = Z.ctx, liste = E.funde(Z, v);
    var aussen = (D.halb + E.RAUH) * P.w, oben = P.y - (D.hoch + E.RAUH) * P.w, i, j, o;
    function drin(x, y) {                                // in der Oeffnung am hinteren Ende der Scheibe?
      var br = T.breiteBei(D, Math.max(0, (Q.y - y) / Q.w));
      return br >= 0 && Math.abs(x - Q.x) <= br * Q.w;
    }
    for (i = 0; i < liste.length; i++) {
      o = liste[i];
      if (o.k < b) continue;
      // nur der Teil des Bildes, der ueberhaupt in dieser Scheibe liegen kann (das haelt den Zuschnitt billig)
      var x1 = Math.max(o.x, P.x - aussen, 0), x2 = Math.min(o.x + o.w, P.x + aussen, Z.breite);
      var y1 = Math.max(o.y, oben, 0), y2 = Math.min(o.y + o.h, P.y, Z.hoehe);
      if (x2 - x1 < 1 || y2 - y1 < 1 || (drin(x1, y1) && drin(x2, y1) && drin(x1, y2) && drin(x2, y2))) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(x1, y1, x2 - x1, y2 - y1); ctx.clip();
      ctx.beginPath();
      ctx.moveTo(P.x + p[0][0] * P.w, P.y - p[0][1] * P.w);
      for (j = 1; j < p.length; j++) ctx.lineTo(P.x + p[j][0] * P.w, P.y - p[j][1] * P.w);
      for (j = q.length - 1; j >= 0; j--) ctx.lineTo(Q.x + q[j][0] * Q.w, Q.y - q[j][1] * Q.w);
      ctx.closePath(); ctx.clip();
      ctx.globalAlpha = o.alpha;
      if (D.gemalt && D.gemalt.malerei) { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = o.alpha * 0.9; }      // wie auf den Fels gemalt
      if (o.spiegel) { ctx.translate(2 * o.x + o.w, 0); ctx.scale(-1, 1); }
      ctx.drawImage(o.bild, o.x, o.y, o.w, o.h);
      ctx.restore();                                     // setzt auch Deckung und Spiegelung zurueck
    }
  },

  zahl: function (a, b) {                  // feste Zahl 0..1
    var h = Math.imul(a * 73856093 ^ b * 19349663, -1640531535);
    h ^= h >>> 15; h = Math.imul(h, 0x2545F491);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  },

  // Ecken des Querschnitts [quer, hoch] ohne Rauheit, links unten bis rechts unten
  ecken: function (D) {
    if (D._ecken) return D._ecken;
    var E = Rennen.Eistunnel, H = D.halb, K = D.kaempfer * D.hoch, liste = [[-H, 0]], i, a;
    for (i = 0; i < E.WINKEL.length; i++) {
      a = E.WINKEL[i] * Math.PI / 180;
      liste.push([H * Math.cos(a), K + (D.hoch - K) * Math.sin(a)]);
    }
    liste.push([H, 0]);
    return (D._ecken = liste);
  },

  // Ecken an der Teilstueckgrenze m: nach aussen verschoben, zwischen zwei Stuetzstellen weich (in jeder Aufloesung gleich)
  rauh: function (D, m) {
    var E = Rennen.Eistunnel, ecken = E.ecken(D), k = Math.floor(m / E.PLATTE), f = m / E.PLATTE - k;
    var K = D.kaempfer * D.hoch, out = [], i, r, e, dx, dy, l;
    for (i = 0; i < ecken.length; i++) {
      e = ecken[i];
      r = E.RAUH * (E.zahl(k, i) * (1 - f) + E.zahl(k + 1, i) * f);
      dx = e[0]; dy = Math.max(0, e[1] - K); l = Math.sqrt(dx * dx + dy * dy) || 1;
      out.push([e[0] + r * dx / l, e[1] + (e[1] > 0 ? r * dy / l : 0)]);
    }
    return out;
  },

  // Glatter Bogen (Einfahrt, Ausfahrt) in den laufenden Pfad
  umriss: function (ctx, P, D, weiter) {
    var w = P.w * weiter, H = D.halb, K = D.kaempfer * D.hoch, x = P.x, y = P.y;
    ctx.moveTo(x - H * w, y);
    ctx.lineTo(x - H * w, y - K * P.w);
    ctx.ellipse(x, y - K * P.w, H * w, (D.hoch - K) * w, 0, Math.PI, 2 * Math.PI);
    ctx.lineTo(x + H * w, y);
  },

  // Wo Kristalle die Sicht auf Hindernisse, Sterne oder Schilder stoeren wuerden, stehen keine (teile[n].kristallZu:
  // 1 = links, 2 = rechts, 3 = beide). Gleiche Rechnung wie Tunnel.sicht.
  freihalten: function (strecke) {
    var teile = strecke.teile, N = teile.length, W = Rennen.Technik.strassenBreite, T = Rennen.Tunnel;
    var E = Rennen.Eistunnel, F = strecke.daten.tunnel, innen = F.halb - E.KRISTALL_HOCH[1] * 0.5 - 0.04;
    function strahl(ziel, u, hoch, weit, start) {
      var c = (ziel - weit + N) % N, xs = [], ys = [], x = 0, dx = 0, k, t, f, q;
      for (k = 0; k <= weit; k++) {
        t = teile[(c + k) % N];
        xs[k] = x; ys[k] = t.p1.welt.y; x += dx; dx += t.kurve;
      }
      var y0 = ys[0] + Rennen.Technik.kameraHoehe, y1 = ys[weit] + hoch, x0 = start * W, x1 = xs[weit] + u * W;
      for (k = 1; k < weit; k++) {
        f = k / weit; q = (x0 + (x1 - x0) * f - xs[k]) / W;
        if (Math.abs(q) > innen && (y0 + (y1 - y0) * f - ys[k]) / W < E.KRISTALL_HOCH[1] + 0.05)
          teile[(c + k) % N].kristallZu |= q < 0 ? 1 : 2;
      }
    }
    strecke.tunnel.forEach(function (tu) {
      var i, j, k, n, t, dinge;
      for (i = 0; i < tu.laenge + 59; i++) {
        n = (tu.von + i) % N; t = teile[n]; dinge = [];
        for (j = 0; t.hindernisse && j < t.hindernisse.length; j++) dinge.push([t.hindernisse[j].x, 120]);
        for (j = 0; t.sterne && j < t.sterne.length; j++) dinge.push([t.sterne[j].x, 150]);
        if (t.schild) dinge.push([t.schild.seite * T.SCHILD_SICHT, 450]);
        for (j = 0; j < dinge.length; j++)
          for (k = -1; k <= 1; k++) { strahl(n, dinge[j][0], dinge[j][1], 60, k * 0.67); strahl(n, dinge[j][0], dinge[j][1], 25, k * 0.67); }
      }
    });
  },

  // Pflaster einer Scheibe aus "anzahl" Teilstuecken: Plattenreihe fuer Plattenreihe, auch wenn die Scheibe in der Ferne lang ist.
  // So sind die Platten im Tunnel so weit zu sehen wie draussen. Sehr ferne Reihen (unter einem Drittel Bildpunkt) entfallen, sie wuerden nur flimmern.
  pflaster: function (Z, P, Q, index, anzahl, PL, toene, fuge) {
    var bis = index + anzahl, n, m, A = P, C, r, w, g;
    for (n = index; n < bis; n = m, A = C) {
      m = Math.min(bis, (Math.floor(n / PL.laenge) + 1) * PL.laenge);
      if (m === bis) C = Q;
      else {                                                 // Zwischenstelle: 1/w laeuft gleichmaessig mit der Entfernung
        r = (m - index) / anzahl; w = 1 / ((1 - r) / P.w + r / Q.w); g = P.w === Q.w ? r : (P.w - w) / (P.w - Q.w);
        C = { x: P.x + (Q.x - P.x) * g, y: P.y + (Q.y - P.y) * g, w: w };
      }
      if (A.y - C.y < 0.35) continue;
      Z.platten(A.x, A.y, A.w, C.x, C.y, C.w, n, { laenge: PL.laenge, anzahl: PL.anzahl, breite: PL.breite, quer: PL.quer / (m - n), toene: toene, fuge: fuge });
    }
  },

  // Eine Scheibe: Boden, Eisplatten mit hellen Kanten; dann Eisboegen, Zapfen und Kristalle (fern zuerst)
  scheibe: function (Z, v, a, b) {
    var T = Rennen.Tunnel, E = Rennen.Eistunnel, ctx = Z.ctx, D = Z.daten.tunnel, F = D.farben;
    var cache = Z.tunnelFarben || (Z.tunnelFarben = {});
    var e = T.enden(Z, v, a, b);
    if (!e) return;
    var P = e[0], Q = e[1], t = v.teil(a), nebel = E.klar(D, t.nebel), index = t.index, ende = v.teil(b - 1).index + 1;
    var p = E.rauh(D, index), q = E.rauh(D, ende), n = p.length, i, k;
    function f(hex, neb) { return T.farbe(cache, hex, neb === undefined ? nebel : neb, F.dunkel); }
    function X(R, c) { return R.x + c[0] * R.w; }
    function Y(R, c) { return R.y - c[1] * R.w; }

    // Boden: Schnee, Piste mit Kanten und Spuren; im Dunkel weniger stark als die Waende (Hindernisse bleiben klar)
    var sf = Z.daten.farben, piste = Z.daten.piste, hell = 0.45 + 0.55 * nebel;
    var rand = piste && !piste.steine ? piste.kante : t.hell ? sf.randstein.hell : sf.randstein.dunkel;
    function band(u1, u2) {                                    // Streifen laengs in den laufenden Pfad
      ctx.moveTo(P.x + u1 * P.w, P.y); ctx.lineTo(P.x + u2 * P.w, P.y);
      ctx.lineTo(Q.x + u2 * Q.w, Q.y); ctx.lineTo(Q.x + u1 * Q.w, Q.y);
      ctx.closePath();
    }
    function streifen(u1, u2, farbe) { ctx.fillStyle = farbe; ctx.beginPath(); band(u1, u2); ctx.fill(); }
    var breit = D.halb + E.RAUH;
    ctx.fillStyle = f(F.boden, hell); ctx.beginPath(); band(-breit, -1.07); band(1.07, breit); ctx.fill();
    if (F.wasser && !D.gemalt) {                                       // alte Wasserleitung: links und rechts eine Rinne, in der Wasser fliesst
      streifen(-breit, -1.22, f(F.wasser, hell)); streifen(1.22, breit, f(F.wasser, hell));
      if ((index + 3000 - Math.floor((Z.zeitBild || 0) * 14)) % 11 < 3) { streifen(-1.62, -1.40, f(F.glanz, hell)); streifen(1.34, 1.52, f(F.glanz, hell)); }
      streifen(-1.24, -1.17, f(F.kante, hell)); streifen(1.17, 1.24, f(F.kante, hell));
    }
    ctx.fillStyle = f(rand, hell); ctx.beginPath(); band(-1.08, -0.99); band(0.99, 1.08); ctx.fill();
    streifen(-1, 1, f(t.hell ? sf.strasse.hell : sf.strasse.dunkel, hell));
    if (piste && piste.linie) { ctx.fillStyle = f(piste.linie, hell); ctx.beginPath(); band(-1.04, -0.98); band(0.98, 1.04); ctx.fill(); }
    var belag = Z.daten.belag ? Rennen.Belag.zeichne(Z, P.x, P.y, P.w, Q.x, Q.y, Q.w, index, b - a) : 0;      // gemalte Fahrbahn wie draussen
    if (belag && hell < 0.99) { ctx.globalAlpha = belag * (1 - hell); streifen(-1.25, 1.25, F.dunkel); ctx.globalAlpha = 1; }
    if (piste && piste.neon) Z.neonLinien(P.x, P.y, P.w, Q.x, Q.y, Q.w, t, piste.neon);
    var hs = Z.daten.hochstrasse;                            // Hochstadt: Neonlinien laufen an Ein- und Ausfahrt ohne Sprung weiter
    if (hs) {
      Rennen.Hochstrasse.rand(ctx, P.x, P.y, P.w, Q.x, Q.y, Q.w, hs.neon);
      if (t.hell && a < 90) Rennen.Hochstrasse.spuren(ctx, P.x, P.y, P.w, Q.x, Q.y, Q.w, hs.neon);
    }
    var PL = Z.daten.platten;                                // Pflaster wie draussen, im Dunkeln dunkler
    if (PL && P.w > 9) E.pflaster(Z, P, Q, index, b - a, PL, PL.toene.map(function (h) { return f(h, hell); }), f(PL.fuge, hell));
    if (!piste && !PL && !hs && t.hell) for (i = 1; i < Rennen.Technik.spuren; i++) { k = -1 + 2 * i / Rennen.Technik.spuren; streifen(k - 0.03, k + 0.03, f(sf.linie, hell)); }
    if (piste && piste.rillen.length && P.w > 70 && belag < 1) {                                            // alle Spuren in einem Zug
      ctx.fillStyle = f(piste.rille, hell); ctx.beginPath();
      for (i = 0; i < piste.rillen.length; i++) band(piste.rillen[i] - piste.rillenBreite, piste.rillen[i] + piste.rillenBreite);
      ctx.fill();
    }

    if (D.gemalt) {                                       // gemalte Waende (tunnelwand.js)
      var pq = Rennen.Tunnelwand.zeichne(Z, v, a, b, P, Q, nebel);
      if (a < E.FERN && !D.ausleger && !D.gemalt.aufWand) E.szenen(Z, v, a, b, pq[0], pq[1], P, Q);
      for (k = b - 1; k >= a; k--) Rennen.Tunnelwand.schmuck(Z, v, k);
      ctx.globalAlpha = 1;
      return;
    }

    // Eisplatten: jede Flaeche wechselt ihre Farbe versetzt, so entsteht ein unregelmaessiges Muster
    for (i = 0; i < n - 1; i++) {
      var platte = Math.floor((index + i * 5) / E.PLATTE);
      var liste = i < 1 || i > n - 3 ? F.wand : F.decke;
      ctx.fillStyle = f(liste[Math.floor(E.zahl(platte, i + 20) * liste.length)]);
      ctx.beginPath();
      ctx.moveTo(X(P, p[i]), Y(P, p[i])); ctx.lineTo(X(P, p[i + 1]), Y(P, p[i + 1]));
      ctx.lineTo(X(Q, q[i + 1]), Y(Q, q[i + 1])); ctx.lineTo(X(Q, q[i]), Y(Q, q[i]));
      ctx.closePath(); ctx.fill();
      // Lichtflecken im Eis: eigene, kuerzere und versetzte Flaechen
      if (a < 24 && E.zahl(Math.floor((index + i * 7) / 6), i + 40) < 0.22) {
        ctx.fillStyle = F.fleck || 'rgba(190,240,255,0.14)';
        ctx.fill();
      }
    }

    if (D.quader) E.fugen(Z, v, a, b, p, q, P, Q, nebel);
    if (a < E.FERN) { if (D.galerie) E.galerie(Z, v, a, b); else E.szenen(Z, v, a, b, p, q, P, Q); }

    // helle Kanten: laengs an den Ecken, quer am Anfang jeder Platte
    ctx.beginPath();
    for (i = 1; i < n - 1; i++) {
      if (i % 2 === 0 && i !== 1 && i !== n - 2) continue;
      ctx.moveTo(X(P, p[i]), Y(P, p[i])); ctx.lineTo(X(Q, q[i]), Y(Q, q[i]));
    }
    for (k = a; k < b; k++) {
      var tk = v.teil(k).index;
      for (i = 0; i < n - 1; i++) {
        if ((tk + i * 5) % E.PLATTE !== 0) continue;
        var kam = v.teil(k).p1.kamera;
        if (kam.z <= T.NAH) continue;
        var R = T.punkt(Z, kam, kam, 0, v.tiefe), r = k === a ? p : E.rauh(D, tk);
        ctx.moveTo(X(R, r[i]), Y(R, r[i])); ctx.lineTo(X(R, r[i + 1]), Y(R, r[i + 1]));
      }
    }
    ctx.strokeStyle = F.kante;
    ctx.globalAlpha = 0.55 * Math.min(1, nebel * 1.3);
    ctx.lineWidth = Math.max(0.8, Math.min(P.w * 0.014, 5));
    ctx.stroke();
    ctx.globalAlpha = 1;

    for (k = b - 1; k >= a; k--) E.schmuck(Z, v, k);
    ctx.globalAlpha = 1;
  },

  // Was am Teilstueck k haengt oder steht
  schmuck: function (Z, v, k) {
    var T = Rennen.Tunnel, E = Rennen.Eistunnel, D = Z.daten.tunnel, teil = v.teil(k), n = teil.index;
    var bogen = n % T.RING === 0, zapfen = !bogen && n % E.ZAPFEN_ALLE === 3, kristall = n % E.KRISTALL_ALLE === 0;
    if (k > E.SCHMUCK_WEIT) zapfen = kristall = false;
    zapfen = zapfen && D.zapfen.length > 0; kristall = kristall && D.kristalle.length > 0;
    var schacht = D.schacht && n % D.schacht === 12 && k < 150;
    if (!bogen && !zapfen && !kristall && !schacht) return;
    var kam = teil.p1.kamera;
    if (kam.z <= T.NAH) return;
    var R = T.punkt(Z, kam, kam, 0, v.tiefe), B = Z.breite;
    if (R.w > B * 3) return;
    var alpha = Math.min(1, teil.nebel * 1.6);
    if (schacht) E.schacht(Z, R, D, alpha);
    if (bogen) E.bogen(Z, R, D, n, E.klar(D, teil.nebel));
    if (zapfen && E.zahl(n, 1) < 0.7) {
      var anzahl = 1 + Math.floor(E.zahl(n, 2) * 3), i, u, lang, oben, bild, seite = E.zahl(n, 3) < 0.5 ? -1 : 1;
      for (i = 0; i < anzahl; i++) {
        u = seite * (1.15 - i * 0.55 - E.zahl(n, 4 + i) * 0.25);
        oben = D.kaempfer * D.hoch + (D.hoch - D.kaempfer * D.hoch) * Math.sqrt(1 - (u / D.halb) * (u / D.halb)) + 0.1;
        lang = Math.min(oben - E.ZAPFEN_SPITZE, 0.34 + E.zahl(n, 7 + i) * 0.5);
        bild = Rennen.Bilder.holen(D.zapfen[Math.floor(E.zahl(n, 10 + i) * D.zapfen.length)]);
        E.stueck(Z, bild, R.x + u * R.w, R.y - oben * R.w, lang * R.w, false, E.zahl(n, 13 + i) < 0.5, alpha);
      }
    }
    if (kristall) for (var s = -1; s <= 1; s += 2) {
      if (E.zahl(n, 30 + s) < 0.25 || (teil.kristallZu & (s < 0 ? 1 : 2))) continue;
      var hoch = E.KRISTALL_HOCH[0] + E.zahl(n, 33 + s) * (E.KRISTALL_HOCH[1] - E.KRISTALL_HOCH[0]);
      var bk = Rennen.Bilder.holen(D.kristalle[Math.floor(E.zahl(n, 36 + s) * D.kristalle.length)]);
      var x = R.x + s * (D.halb - hoch * 0.26 - 0.01) * R.w, g = hoch * R.w * 1.1;
      if (x + g < 0 || x - g > B) continue;
      if (g > 8 && k < 45) {
        Z.ctx.globalAlpha = alpha * 0.8;
        Z.ctx.drawImage(E.schein(Z), x - g * 0.7, R.y - hoch * R.w * 0.45 - g * 0.6, 1.4 * g, 1.2 * g);
        Z.ctx.globalAlpha = 1;
      }
      E.stueck(Z, bk, x, R.y, hoch * R.w, true, E.zahl(n, 39 + s) < 0.5, alpha);
    }
  },

  // Mauerfugen (Tunnel mit "quader"): Steinlagen laengs, Stossfugen versetzt; die Decke in Ringen. Nur in der Naehe.
  FUGEN_WEIT: 60,
  FUGE: 6,               // Laenge eines Steins in Teilstuecken
  fugen: function (Z, v, a, b, p, q, P, Q, nebel) {
    var E = Rennen.Eistunnel, T = Rennen.Tunnel, D = Z.daten.tunnel, ctx = Z.ctx, n = p.length, i, k, l, f, R, r, kam, tk, lagen, x0, y0, x1, y1;
    if (a >= E.FUGEN_WEIT) return;
    ctx.beginPath();
    for (i = 0; i < n - 1; i++) {
      lagen = i === 0 || i === n - 2 ? 4 : 2;
      for (l = 0; l < lagen; l++) {
        f = l / lagen;
        ctx.moveTo(P.x + (p[i][0] + (p[i + 1][0] - p[i][0]) * f) * P.w, P.y - (p[i][1] + (p[i + 1][1] - p[i][1]) * f) * P.w);
        ctx.lineTo(Q.x + (q[i][0] + (q[i + 1][0] - q[i][0]) * f) * Q.w, Q.y - (q[i][1] + (q[i + 1][1] - q[i][1]) * f) * Q.w);
      }
    }
    for (k = a; k < b; k++) {
      tk = v.teil(k).index;
      if (tk % (E.FUGE / 2) !== 0) continue;
      kam = v.teil(k).p1.kamera;
      if (kam.z <= T.NAH) continue;
      R = T.punkt(Z, kam, kam, 0, v.tiefe); r = E.rauh(D, tk);
      for (i = 0; i < n - 1; i++) {
        lagen = i === 0 || i === n - 2 ? 4 : 2;
        for (l = 0; l < lagen; l++) {
          if ((tk / (E.FUGE / 2) + l + i) % 2) continue;
          x0 = r[i][0] + (r[i + 1][0] - r[i][0]) * l / lagen; y0 = r[i][1] + (r[i + 1][1] - r[i][1]) * l / lagen;
          x1 = r[i][0] + (r[i + 1][0] - r[i][0]) * (l + 1) / lagen; y1 = r[i][1] + (r[i + 1][1] - r[i][1]) * (l + 1) / lagen;
          ctx.moveTo(R.x + x0 * R.w, R.y - y0 * R.w); ctx.lineTo(R.x + x1 * R.w, R.y - y1 * R.w);
        }
      }
    }
    ctx.strokeStyle = D.farben.kante;
    ctx.globalAlpha = 0.42 * Math.min(1, nebel * 1.3) * Math.min(1, (E.FUGEN_WEIT - a) / 20);
    ctx.lineWidth = Math.max(0.8, Math.min(P.w * 0.010, 4));
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // Lichtschacht in der Decke (alte Wasserleitung): heller Kegel bis zum Boden
  schacht: function (Z, R, D, alpha) {
    var ctx = Z.ctx, w = R.w, oben = R.y - (D.hoch + 0.05) * w;
    if (w > Z.breite * 1.5) return;
    ctx.fillStyle = D.farben.ausfahrt;
    ctx.globalAlpha = 0.13 * alpha;
    ctx.beginPath(); ctx.moveTo(R.x - 0.28 * w, oben); ctx.lineTo(R.x + 0.28 * w, oben); ctx.lineTo(R.x + 0.85 * w, R.y); ctx.lineTo(R.x - 0.65 * w, R.y); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(R.x - 0.16 * w, oben); ctx.lineTo(R.x + 0.16 * w, oben); ctx.lineTo(R.x + 0.55 * w, R.y); ctx.lineTo(R.x - 0.35 * w, R.y); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.9 * alpha;
    ctx.beginPath(); ctx.ellipse(R.x, oben, 0.30 * w, 0.07 * w, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  },

  // Bild mit fester Hoehe hoehe (Bildpunkte): unten = steht auf y, sonst haengt es ab y
  stueck: function (Z, bild, x, y, hoehe, unten, spiegel, alpha) {
    if (!bild || hoehe < 6) return;
    var ctx = Z.ctx, w = hoehe * bild.naturalWidth / bild.naturalHeight, oben = unten ? y - hoehe : y;
    if (x + w < 0 || x - w > Z.breite || oben > Z.hoehe || oben + hoehe < 0) return;
    bild = Rennen.Eistunnel.klein(Z, bild, hoehe);
    ctx.globalAlpha = alpha;
    if (spiegel) {
      ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1);
      ctx.drawImage(bild, -w / 2, oben, w, hoehe);
      ctx.restore();
    } else ctx.drawImage(bild, x - w / 2, oben, w, hoehe);
    ctx.globalAlpha = 1;
  },

  // Kleine Fassungen der Bilder, einmal gezeichnet und gemerkt (stark verkleinertes Zeichnen kostet sonst jedes Mal Zeit)
  klein: function (Z, bild, hoehe) {
    var stufe = hoehe <= 56 ? 56 : hoehe <= 128 ? 128 : 0;
    if (!stufe) return bild;
    var merk = Z.eisKlein || (Z.eisKlein = {}), key = bild.src + stufe, c = merk[key];
    if (c) return c;
    c = document.createElement('canvas');
    c.height = stufe; c.width = Math.round(stufe * bild.naturalWidth / bild.naturalHeight);
    c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
    return (merk[key] = c);
  },

  // weicher Schein hinter den Kristallen, einmal gezeichnet und gemerkt
  schein: function (Z) {
    if (Z.eisSchein) return Z.eisSchein;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    var farbe = Z.daten.tunnel.farben.schein || '115,205,255';
    g.addColorStop(0, 'rgba(' + farbe + ',0.55)');
    g.addColorStop(0.5, 'rgba(' + farbe + ',0.22)');
    g.addColorStop(1, 'rgba(' + farbe + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (Z.eisSchein = c);
  },

  // Sanft leuchtender Eisbogen: breiter schwacher Schein, heller Kern; in der Ferne blasser statt duenner
  bogen: function (Z, R, D, n, nebel) {
    var ctx = Z.ctx, E = Rennen.Eistunnel, F = D.farben;
    var breit = Math.min(R.w * 0.11, Z.breite * 0.022) * (D.rippe || 1), alpha = Math.min(1, nebel * 1.4) * Math.min(1, breit / 1.5);
    if (alpha < 0.03) return;
    var r = E.rauh(D, n), i;
    ctx.beginPath();
    ctx.moveTo(R.x + r[0][0] * 0.99 * R.w, R.y);
    for (i = 1; i < r.length; i++) ctx.lineTo(R.x + r[i][0] * 0.99 * R.w, R.y - r[i][1] * 0.99 * R.w);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = F.bogen[0];
    ctx.globalAlpha = alpha * 0.28;
    ctx.lineWidth = Math.max(3, breit * 1.8);
    ctx.stroke();
    ctx.strokeStyle = F.bogen[1];
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = Math.max(1.5, breit * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineJoin = 'miter';
  },

  // Rand der Ausfahrt: weicher heller Saum (nichts blendet)
  ausfahrt: function (Z, v, ende) {
    var ctx = Z.ctx, T = Rennen.Tunnel, D = Z.daten.tunnel, i;
    var saum = D.saum || [[0.34, 0.10], [0.2, 0.18], [0.09, 0.45]];
    ctx.strokeStyle = D.farben.ausfahrt;
    for (i = 0; i < saum.length; i++) {
      T.umriss(ctx, ende, true, D);
      ctx.globalAlpha = saum[i][1];
      ctx.lineWidth = Math.max(2, ende.w * saum[i][0]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
};
