// Hochstrasse (Welt "Hochstadt"): Glasraender mit Metalltraegern und Spiegelungen, Neonstreifen, Pfeilwinkel
// und Lichter in der Tiefe. Nur Aussehen: Fahren, Hindernisse und Gegner wissen nichts davon.
// Masse quer in halben Strassenbreiten ab der Mitte, Laengen in Teilstuecken. Alles schmale Vierecke, kein "shadowBlur".
// Was sich mitbewegt, kommt hoechstens alle ABSTAND Teilstuecke: bei Turbo (77 je Sekunde) unter 3 je Sekunde.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Hochstrasse = {

  ABSTAND: 26,           // Quertraeger, Pfosten und Pfeilwinkel
  SPIEGELUNG: 52,        // schraege Spiegelungen: abwechselnd links und rechts
  INNEN: 1.075,          // Glas beginnt neben der Asphaltkante
  PFEIL: 7,              // Laenge eines Pfeilwinkels
  PFEILE: 4,             // Winkel je Abschnitt
  ABSCHNITTE: 3,         // hoechstens so viele je Runde

  // Spart Zeichenzeit: Was der nahe Asphalt gleich ohnehin deckend uebermalt (Himmel, Tiefe, Haeuser), wird dort
  // gar nicht erst gezeichnet. Der ausgesparte Umriss liegt knapp innerhalb der Fahrbahn. true = ctx.restore() noetig.
  ohneFahrbahn: function (ctx, teile, B, H) {
    var stellen = [0, 2, 4, 7, 11, 16, 24, 34], links = [], rechts = [], i, t, p;
    for (i = 0; i < stellen.length && stellen[i] < teile.length; i++) {
      t = teile[stellen[i]];
      if (t.tunnel) break;
      p = t.p1.schirm;
      links.push([p.x - p.w * 0.97, p.y]);
      rechts.push([p.x + p.w * 0.97, p.y]);
    }
    if (links.length < 2) return false;
    var umriss = links.concat(rechts.reverse());
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, B, H);
    ctx.moveTo(umriss[0][0], umriss[0][1]);
    for (i = 1; i < umriss.length; i++) ctx.lineTo(umriss[i][0], umriss[i][1]);
    ctx.closePath();
    ctx.clip('evenodd');
    return true;
  },

  // Vier Ecken eines Streifens zwischen den Querlagen u..v (nah) und s..t (fern) in den laufenden Pfad
  ecken: function (ctx, x1, y1, w1, x2, y2, w2, u, v, s, t) {
    ctx.moveTo(x1 + w1 * u, y1);
    ctx.lineTo(x1 + w1 * v, y1);
    ctx.lineTo(x2 + w2 * t, y2);
    ctx.lineTo(x2 + w2 * s, y2);
    ctx.closePath();
  },

  // Beide Seiten gespiegelt in einem Zug fuellen
  paar: function (ctx, x1, y1, w1, x2, y2, w2, u, v, farbe) {
    var H = Rennen.Hochstrasse;
    ctx.fillStyle = farbe;
    ctx.beginPath();
    H.ecken(ctx, x1, y1, w1, x2, y2, w2, -v, -u, -v, -u);
    H.ecken(ctx, x1, y1, w1, x2, y2, w2, u, v, u, v);
    ctx.fill();
  },

  // Raender eines Teilstuecks: klares Glas, Traeger aussen und quer, Spiegelungen. Unter dem Glas wird nichts gefuellt.
  glas: function (ctx, x1, y1, w1, x2, y2, w2, teil, HS) {
    var H = Rennen.Hochstrasse, G = HS.glas, a = Math.min(1, teil.nebel * 2), innen = H.INNEN, aussen = HS.planke;
    if (a < 0.04) return;
    ctx.globalAlpha = a;
    H.paar(ctx, x1, y1, w1, x2, y2, w2, innen, aussen, G.scheibe);
    if (w1 > 40) H.paar(ctx, x1, y1, w1, x2, y2, w2, innen, innen + 0.022, G.kante);   // fern unsichtbar, spart Zeit

    // Quertraeger: fern werden sie blasser statt duenner (nichts flimmert)
    if (teil.index % H.ABSTAND === 0) {
      var hoch = y1 - y2, d = Math.min(1, (hoch - 0.7) / 2.5);
      if (d > 0) {
        var x3 = x2, w3 = w2, y3 = y1 - hoch;
        ctx.globalAlpha = a * d;
        H.paar(ctx, x1, y1, w1, x3, y3, w3, innen, aussen, G.traeger);
        H.paar(ctx, x1, y1, w1, x3, y1 - hoch * 0.2, w3, innen, aussen, G.glanz);
      }
    }

    // wenige helle, schraege Spiegelungen, sie laufen mit der Strasse mit
    var k = teil.index % H.SPIEGELUNG;
    if (k < 6 && w1 > 12) {
      var seite = Math.floor(teil.index / H.SPIEGELUNG) % 2 ? 1 : -1, u = 1.12 + k * 0.065, v = u + 0.065;
      ctx.globalAlpha = a * Math.min(1, (w1 - 12) / 40);
      ctx.fillStyle = G.spiegelung;
      ctx.beginPath();
      H.ecken(ctx, x1, y1, w1, x2, y2, w2, seite * u, seite * (u + 0.07), seite * v, seite * (v + 0.07));
      H.ecken(ctx, x1, y1, w1, x2, y2, w2, seite * (u + 0.1), seite * (u + 0.122), seite * (v + 0.1), seite * (v + 0.122));
      ctx.fill();
    }

    // Traeger aussen, unter der Leitplanke
    ctx.globalAlpha = a;
    H.paar(ctx, x1, y1, w1, x2, y2, w2, aussen, aussen + 0.085, G.rahmen);
    if (w1 > 40) H.paar(ctx, x1, y1, w1, x2, y2, w2, aussen - 0.008, aussen + 0.018, G.glanz);
    ctx.globalAlpha = 1;
  },

  // Neonlinien an beiden Asphaltkanten (auch im Tunnel): weicher Schein und heller Kern
  rand: function (ctx, x1, y1, w1, x2, y2, w2, N) {
    var H = Rennen.Hochstrasse, k, u, farben, h1, h2;
    for (k = -1; k <= 1; k += 2) {
      u = k * 1.035;
      farben = k < 0 ? N.links : N.rechts;
      if (w1 > 14) {
        ctx.fillStyle = farben[0];
        ctx.beginPath();
        H.ecken(ctx, x1, y1, w1, x2, y2, w2, u - 0.105, u + 0.105, u - 0.105, u + 0.105);
        H.ecken(ctx, x1, y1, w1, x2, y2, w2, u - 0.058, u + 0.058, u - 0.058, u + 0.058);
        ctx.fill();
      }
      // Kern nie schmaler als etwa ein Bildpunkt, sonst flimmert er in der Ferne
      h1 = Math.max(0.027 * w1, 0.7); h2 = Math.max(0.027 * w2, 0.7);
      ctx.fillStyle = farben[1];
      ctx.beginPath();
      ctx.moveTo(x1 + u * w1 - h1, y1); ctx.lineTo(x1 + u * w1 + h1, y1);
      ctx.lineTo(x2 + u * w2 + h2, y2); ctx.lineTo(x2 + u * w2 - h2, y2);
      ctx.closePath(); ctx.fill();
    }
  },

  // Die beiden Spurlinien als kurze Neonstriche (nur auf den hellen Teilstuecken)
  spuren: function (ctx, x1, y1, w1, x2, y2, w2, N) {
    var H = Rennen.Hochstrasse, n = Rennen.Technik.spuren, sp, u;
    for (sp = 1; sp < n; sp++) {
      u = -1 + 2 * sp / n;
      if (w1 > 20) {
        ctx.fillStyle = N.spur[0];
        ctx.beginPath();
        H.ecken(ctx, x1, y1, w1, x2, y2, w2, u - 0.04, u + 0.04, u - 0.04, u + 0.04);
        ctx.fill();
      }
      ctx.fillStyle = N.spur[1];
      ctx.beginPath();
      H.ecken(ctx, x1, y1, w1, x2, y2, w2, u - 0.013, u + 0.013, u - 0.013, u + 0.013);
      ctx.fill();
    }
  },

  // Leuchtender Pfeilwinkel in der mittleren Spur, Spitze in Fahrtrichtung
  pfeil: function (ctx, x1, y1, w1, x2, y2, w2, teil, N) {
    var H = Rennen.Hochstrasse, a = Math.min(1, (w1 - 20) / 50), L = H.PFEIL;
    if (a <= 0) return;
    var u = 0.25 * (1 - teil.pfeil / L), v = 0.25 * (1 - (teil.pfeil + 1) / L), b = 0.075;
    ctx.globalAlpha = a;
    ctx.fillStyle = N.pfeil;
    ctx.beginPath();
    H.ecken(ctx, x1, y1, w1, x2, y2, w2, -u - b, -u, -v - b, -v);
    H.ecken(ctx, x1, y1, w1, x2, y2, w2, u, u + b, v, v + b);
    ctx.fill();
    ctx.globalAlpha = 1;
  },

  // Abschnitte mit Pfeilwinkeln festlegen: nur gerade Stuecke ohne Hindernis, Kurvenschild, Rampe, Tunnel und Ziel.
  // Nach Hindernissen, Rampen und Tunneln (inhalte.js). Ohne Zufall: gleiche Strecke, gleiche Stellen.
  pfeileSetzen: function (strecke, daten) {
    var H = Rennen.Hochstrasse, teile = strecke.teile, N = teile.length, i, k, n;
    for (n = 0; n < N; n++) teile[n].pfeil = -1;
    strecke.pfeile = [];
    if (!daten.hochstrasse) return;
    var rampe = [];
    var weit = Rennen.Tunnel ? Rennen.Tunnel.SPRUNG : 130;
    for (i = 0; strecke.rampen && i < strecke.rampen.length; i++)
      for (k = -30; k <= weit; k++) rampe[(strecke.rampen[i].seg + k + N) % N] = true;
    function frei(t, n) {
      return Math.abs(t.kurve) < 0.6 && !(t.hindernisse && t.hindernisse.length) && !t.schild && !t.tunnel && !t.ziel && !rampe[n];
    }
    function passt(s, lang) {
      for (var q = -8; q < lang + 8; q++) { var m = (s + q + N) % N; if (!frei(teile[m], m)) return false; }
      return true;
    }
    function abstand(a, b) { var d = Math.abs(a - b); return Math.min(d, N - d); }
    var anzahl, lang, s, j, nah;
    for (anzahl = H.PFEILE; anzahl >= 2; anzahl--) {
      lang = (anzahl - 1) * H.ABSTAND + H.PFEIL;
      // ueber die Runde verteilen: je Drittel ab seinem Anfang die erste passende Stelle
      for (j = 0; j < H.ABSCHNITTE * 2 && strecke.pfeile.length < H.ABSCHNITTE; j++) {
        var von = Math.floor(((j % H.ABSCHNITTE) + (j >= H.ABSCHNITTE ? 0.5 : 0) + 0.15) * N / H.ABSCHNITTE);
        for (k = 0; k < N / H.ABSCHNITTE / 2; k++) {
          s = (von + k) % N;
          for (nah = false, i = 0; i < strecke.pfeile.length; i++) if (abstand(s, strecke.pfeile[i].von) < 420) nah = true;
          if (!nah && passt(s, lang)) { strecke.pfeile.push({ von: s, lang: lang, anzahl: anzahl }); break; }
        }
      }
      if (strecke.pfeile.length >= 2) break;
    }
    strecke.pfeile.forEach(function (a) {
      for (var w = 0; w < a.anzahl; w++)
        for (var q = 0; q < H.PFEIL; q++) teile[(a.von + w * H.ABSTAND + q) % N].pfeil = q;
    });
  },

  // Haeuserbild nach unten verlaengern: das untere Stueck gespiegelt anhaengen (nahtlos) und im Dunst verschwinden lassen
  VERLAENGERN: 1.55,
  haus: function (bild, dunst) {
    var B = bild.width, H = bild.height, ganz = Math.round(H * Rennen.Hochstrasse.VERLAENGERN);
    var c = document.createElement('canvas');
    c.width = B; c.height = ganz;
    var x = c.getContext('2d');
    var schnitt = Math.floor(H * 0.78), stueck = Math.floor(H * 0.26), y = schnitt, gespiegelt = true;   // darunter ist das Bild ausgeblendet
    x.drawImage(bild, 0, 0, B, schnitt, 0, 0, B, schnitt);
    while (y < ganz) {
      x.save();
      if (gespiegelt) { x.translate(0, y + stueck); x.scale(1, -1); x.drawImage(bild, 0, schnitt - stueck, B, stueck, 0, 0, B, stueck); }
      else x.drawImage(bild, 0, schnitt - stueck, B, stueck, 0, y, B, stueck);
      x.restore();
      y += stueck; gespiegelt = !gespiegelt;
    }
    // nach unten in den Dunst: erst einfaerben, dann ausblenden
    var g = x.createLinearGradient(0, H * 0.75, 0, ganz);
    g.addColorStop(0, 'rgba(36,44,80,0)');
    g.addColorStop(1, dunst);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = g;
    x.fillRect(0, H * 0.75, B, ganz - H * 0.75);
    g = x.createLinearGradient(0, H * 1.15, 0, ganz);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = g;
    x.fillRect(0, H * 1.15, B, ganz - H * 1.15);
    return c;
  },

  // Weiche Lichtflecke (verschwommene Lichter tief unten), einmal gezeichnet
  FARBEN: ['255,190,110', '120,225,255', '255,120,215', '255,230,170'],
  flecke: function () {
    return Rennen.Hochstrasse.FARBEN.map(function (rgb) {
      var c = document.createElement('canvas');
      c.width = c.height = 32;
      var x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(' + rgb + ',0.95)');
      g.addColorStop(0.25, 'rgba(' + rgb + ',0.55)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 32, 32);
      return c;
    });
  },

  // Unbewegte Lichter in den unteren Teil des Blicks in die Tiefe, damit dort keine leere Flaeche bleibt
  tiefeLichter: function (x, breite, hoehe, flecke) {
    var i, r, n = Math.round(breite / 11);
    for (i = 0; i < n; i++) {
      r = 2 + ((i * 0.3819) % 1) * 7;
      x.globalAlpha = 0.2 + ((i * 0.7548) % 1) * 0.35;
      x.drawImage(flecke[i % flecke.length], ((i * 0.6180339) % 1) * breite - r, (0.3 + 0.7 * ((i * 0.5698403) % 1)) * hoehe - r, r * 2, r * 2);
    }
    x.globalAlpha = 1;
  },

  // Tiefer stehende Haeuser unter der Strasse: ihre Daecher liegen unterhalb der Fahrbahn, man sieht sie durch das Glas.
  // Lage fest aus der Nummer, sie laufen mit. Gezeichnet mit den Haeusern, also vor der Strasse.
  keller: function (Z, t, halb, alpha) {
    if (t.index % 9 !== 0) return;
    var h = Math.imul(t.index + 77, -1640531535) >>> 0, arten = Z.daten.stadt.tuerme;
    var name = arten[h % arten.length], typ = Z.objekte[name], seite = (t.index / 9) % 2 ? 1 : -1;
    var dw = typ.breite * (0.75 + (h >>> 8 & 255) / 255 * 0.45) * halb;
    if (dw < Z.breite * 0.012) return;
    var u = 1.25 + (h >>> 16 & 255) / 255 * 1.5, oben = t.p1.schirm.y + (0.45 + (h >>> 24 & 255) / 255 * 1.1) * halb;
    var x = t.p1.schirm.x + seite * u * halb - dw / 2, dh = dw * typ.verhaeltnis * Rennen.Hochstrasse.VERLAENGERN;
    if (x > Z.breite || x + dw < 0 || oben > Z.hoehe || oben + dh < 0) return;
    Z.ctx.globalAlpha = alpha * 0.9;
    Z.bildAn(Z.stadtBilder[name][2], (h >>> 5 & 1) === 1, 1, x, oben, dw, dh);
    Z.ctx.globalAlpha = 1;
  },

  // Ein mitlaufendes Licht unter der Strasse bei einem Teilstueck (Lage fest aus der Nummer)
  licht: function (Z, t, halb, alpha) {
    if (t.index % 7 !== 0) return;
    var h = Math.imul(t.index + 1, -1640531535) >>> 0;
    var seite = (h >>> 3 & 1) ? 1 : -1, u = 1.2 + (h >>> 8 & 255) / 255 * 2.4, tief = 0.8 + (h >>> 16 & 255) / 255 * 2.6;
    var r = Math.min(halb * 0.085, Z.breite * 0.016);
    if (r < 1.5) return;
    var x = t.p1.schirm.x + seite * u * halb, y = t.p1.schirm.y + tief * halb;
    if (x + r < 0 || x - r > Z.breite || y - r > Z.hoehe || y + r < 0) return;
    Z.ctx.globalAlpha = 0.75 * alpha * Math.min(1, (r - 1.5) / 2);
    Z.ctx.drawImage(Z.lichtFlecke[(h >>> 26) % Z.lichtFlecke.length], x - r, y - r, r * 2, r * 2);
    Z.ctx.globalAlpha = 1;
  }
};
