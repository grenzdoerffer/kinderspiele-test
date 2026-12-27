// Rennen zu zweit, Rechenteil: die Autos der anderen Geraete. Jedes Geraet rechnet nur sein eigenes Auto und schickt
// etwa 20-mal je Sekunde dessen Lage. Hier entsteht daraus eine ruhige Bewegung. Keine Regeln, kein Netz, keine Oberflaeche.
// Die Computergegner (r.ki) und den Verkehr rechnet genau ein Geraet (r.fuehrt). Es schickt ihre Lage mit, die anderen zeigen sie
// genauso wie das fremde Auto. Faellt es aus oder ist es im Ziel, macht das naechste an derselben Stelle weiter (uebernehmen).
// Alle Zeiten in Millisekunden der gemeinsamen Uhr (das ist die Uhr von Geraet 1, siehe "uhr").

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Fern = {

  NIVEAU: 7.2,             // auf allen Geraeten gleich, sonst stuenden die Hindernisse verschieden
  VORAUS: 600,             // hoechstens so lange wird ohne neue Nachricht weitergerechnet
  JE_METER: 360,           // Welteinheiten (120 km/h = 12000 Einheiten je Sekunde)

  // Gleiche Bedingungen fuer alle: festes Niveau. Jeder weitere Mensch nimmt den Platz eines mittelschnellen Gegners ein.
  regeln: function (menschen) {
    var r = Rennen.Niveau.regeln(Rennen.Fern.NIVEAU), k, mitte;
    for (k = 1; k < (menschen || 2); k++) {
      mitte = Math.floor(r.gegnerTempo.length / 2);
      r.gegnerTempo.splice(mitte, 1);
      r.gegnerUebersehen.splice(mitte, 1);
    }
    return r;
  },

  // Die Menschen stehen hinter den Gegnern (ki = deren Zahl), zwei nebeneinander, bei drei oder vier kommt eine zweite Reihe dahinter
  startplatz: function (i, daten, ki) {
    var spuren = daten && daten.spurMitten || [-0.45, 0.45];
    return { weg: -300 - (Math.ceil(ki / 2) + Math.floor(i / 2)) * 1000, x: spuren[i % 2] };
  },

  // Die Gegner bekommen ueberall dieselben Farben, nie die eines Menschen
  faerben: function (r) {
    var weg = [r.auto.farbe], frei, i;
    r.gegner.forEach(function (g) { if (g.fern) weg.push(g.farbe); });
    frei = r.farbFolge.filter(function (f) { return weg.indexOf(f) < 0; });
    for (i = 0; i < r.ki.length; i++) r.ki[i].farbe = frei[i % frei.length];
  },

  // Beruehrungen mit Autos, die ein anderes Geraet rechnet: Nur das hier gerechnete Auto reagiert. Mensch und Mensch: keine Stoesse.
  kontakte: function (r) {
    function einseitig(meins, fremd) {
      if (fremd.ziel && fremd.fern) return;
      var w = fremd.weg, x = fremd.x, t = fremd.tempo, s = fremd.stoss;
      Rennen.Rennlauf.autoKontakt(r, meins, fremd);
      fremd.weg = w; fremd.x = x; fremd.tempo = t; fremd.stoss = s;
    }
    var i, k;
    for (i = 0; i < r.ki.length; i++) {
      if (!r.fuehrt) einseitig(r.spieler, r.ki[i]);
      else for (k = 0; k < r.gegner.length; k++) if (r.gegner[k].fern) einseitig(r.ki[i], r.gegner[k]);
    }
  },

  neu: function (nr, farbe, platz) {
    return {
      id: 100 + nr, nr: nr, fern: true, stoss: 0, flug: false, istSpieler: false, farbe: farbe, form: Rennen.Autos.ERSATZ_FORM,
      weg: platz.weg, x: platz.x, tempo: 0, hoehe: 0, bremst: false, lenkung: 0,
      schleudern: 0, schleudernDauer: 1, drehRichtung: 1, drehung: 0, unverwundbar: 0, rutschen: 0,
      ziel: false, letztes: null
    };
  },

  // Was das eigene Auto den anderen schickt
  paket: function (sp, jetzt) {
    function rund(x, n) { return Math.round(x * n) / n; }
    return { t: Math.round(jetzt), w: rund(sp.weg, 1), x: rund(sp.x, 1000), v: Math.round(sp.tempo), h: Math.round(sp.hoehe || 0),
             b: sp.bremst ? 1 : 0, s: rund(sp.schleudern, 100), d: sp.schleudernDauer, r: sp.drehRichtung, u: rund(sp.rutschen, 100) };
  },

  // Neue Lage merken. Verspaetete und unbrauchbare Nachrichten zaehlen nicht.
  empfangen: function (g, p) {
    var k, felder = ['t', 'w', 'x', 'v', 'h', 's', 'd', 'r', 'u'];
    for (k = 0; k < felder.length; k++) if (typeof p[felder[k]] !== 'number' || !isFinite(p[felder[k]])) return false;
    if (g.letztes && p.t <= g.letztes.t) return false;
    g.letztes = p;
    return true;
  },

  // Was das fuehrende Geraet mitschickt: k = Gegner, v = Fahrzeuge am Bergpass (der andere Verkehr folgt aus der Rennzeit, verkehr.js)
  paketKi: function (r, jetzt) {
    var R = Math.round, B = Rennen.BergVerkehr;
    return {
      t: R(jetzt),
      k: r.ki.map(function (g) {
        return [R(g.weg), R(g.x * 1000), R(g.tempo), R(g.schleudern * 100), g.schleudernDauer, g.drehRichtung, R(g.rutschen * 100),
                g.bremst ? 1 : 0, R(g.unverwundbar * 100), g.ziel ? R(g.zielZeit * 1000) : 0];
      }),
      v: !r.bergVerkehr ? [] : r.verkehr.filter(function (v) { return v.aktiv; }).map(function (v) {
        return [v.id, B.NAMEN.indexOf(v.typ), v.nr, R(v.weg), R(v.x * 1000), R(v.xZiel * 1000), R(v.tempo), v.blinker, R(v.wunsch)];
      })
    };
  },

  zahlen: function (a, n) {
    return Array.isArray(a) && a.length === n && a.every(function (z) { return typeof z === 'number' && isFinite(z); });
  },

  empfangenKi: function (r, p) {
    var F = Rennen.Fern, B = Rennen.BergVerkehr;
    if (typeof p.t !== 'number' || !Array.isArray(p.k) || !Array.isArray(p.v) || p.k.length !== r.ki.length || p.t <= (r.kiStand || 0)) return false;
    r.kiStand = p.t;
    p.k.forEach(function (a, i) {
      if (!F.zahlen(a, 10)) return;
      var g = r.ki[i];
      F.empfangen(g, { t: p.t, w: a[0], x: a[1] / 1000, v: a[2], h: 0, s: a[3] / 100, d: a[4], r: a[5], u: a[6] / 100, b: a[7] });
      g.unverwundbar = a[8] / 100;
    });
    F.zeitenKi(r, p.k.map(function (a) { return F.zahlen(a, 10) ? a[9] : 0; }));
    if (!r.bergVerkehr) return true;
    var da = {};
    p.v.forEach(function (a) {
      var v = r.verkehr[a && a[0]], typ;
      if (!F.zahlen(a, 9) || !v || !(typ = B.NAMEN[a[1]])) return;
      da[a[0]] = true;
      if (!v.aktiv || v.nr !== a[2]) {
        v.typ = typ; v.richtung = B.ARTEN[typ].richtung; v.halb = v.treffer = B.ARTEN[typ].halb; v.nr = a[2];
        v.weg = a[3]; v.x = a[4] / 1000; v.aktiv = true;
        r.berg.nr = Math.max(r.berg.nr, a[2]);
      }
      v.xZiel = a[5] / 1000; v.tempo = a[6]; v.blinker = a[7]; v.wunsch = a[8];
      v.letztes = { t: p.t, w: a[3], x: a[4] / 1000, v: a[6] };
    });
    r.verkehr.forEach(function (v) { if (!da[v.id]) v.aktiv = false; });
    return true;
  },

  // Zielzeiten der Gegner in Millisekunden (0 = faehrt noch)
  zeitenKi: function (r, zeiten) {
    if (Array.isArray(zeiten)) r.ki.forEach(function (g, i) {
      if (!(zeiten[i] > 0) || g.ziel) return;
      g.ziel = true;
      g.zielZeit = zeiten[i] / 1000;
      r.zielReihenfolge.push(g.id);
    });
  },
  zeitenPaket: function (r) { return r.ki.map(function (g) { return g.ziel ? Math.round(g.zielZeit * 1000) : 0; }); },

  // Einmal je Bild auf den Geraeten, die nicht fuehren
  schrittKi: function (r, jetzt, dt) {
    var F = Rennen.Fern, W = Rennen.Werkzeug;
    r.ki.forEach(function (g) { F.schritt(g, jetzt, dt); });
    if (r.bergVerkehr) r.verkehr.forEach(function (v) {
      var p = v.letztes;
      if (!v.aktiv || !p) return;
      var alt = W.begrenze(jetzt - p.t, 0, F.VORAUS) / 1000, fehlt;
      if (alt * 1000 < F.VORAUS) v.weg += v.richtung * p.v * dt;
      fehlt = p.w + v.richtung * p.v * alt - v.weg;
      v.weg += Math.abs(fehlt) > 4000 ? fehlt : fehlt * (1 - Math.exp(-10 * dt));
      v.x += (p.x - v.x) * (1 - Math.exp(-14 * dt));
    });
  },

  // Nach einer Pause: die letzten Nachrichten um deren Dauer juenger machen, sonst springen die Autos
  verschieben: function (r, ms) {
    r.gegner.concat(r.verkehr || []).forEach(function (a) { if (a.letztes) a.letztes.t += ms; });
    if (r.kiStand) r.kiStand += ms;
  },

  // Ab jetzt rechnet dieses Geraet die Gegner und den Verkehr, genau von dort aus, wo sie gerade zu sehen sind
  uebernehmen: function (r) {
    if (r.fuehrt) return;
    r.fuehrt = true;
    r.verkehrPost = [];
    r.ki.forEach(function (g) {
      g.zielX = g.x; g.zielTempo = g.tempo; g.entscheideIn = 0; g.stoss = 0; g.halt = false;
      if (r.zeit > 1) g.warte = 0;
    });
  },
  abgeben: function (r) {
    r.fuehrt = false;
    r.ki.forEach(function (g) { g.letztes = null; });
    r.verkehr.forEach(function (v) { v.letztes = null; });
  },

  // Einmal je Bild: das Auto dorthin bewegen, wo es jetzt sein muss (Lage plus Tempo mal Alter), kleine Fehler weich ausgleichen
  schritt: function (g, jetzt, dt) {
    var F = Rennen.Fern, W = Rennen.Werkzeug, T = Rennen.Technik, p = g.letztes;
    if (g.ziel && g.fern) {             // im Ziel: es rollt weiter und steht nicht vor der Linie im Weg
      g.tempo = Math.max(g.tempo, T.hoechstTempo * 0.6);
      g.weg += g.tempo * dt;
      g.hoehe = g.drehung = g.schleudern = g.rutschen = 0;
      g.flug = false;
      return;
    }
    if (!p) return;
    var alt = W.begrenze(jetzt - p.t, 0, F.VORAUS) / 1000, soll = p.w + p.v * alt, fehlt;
    g.tempo = alt * 1000 < F.VORAUS ? p.v : 0;
    g.weg += g.tempo * dt;
    fehlt = soll - g.weg;
    g.weg += Math.abs(fehlt) > 4000 ? fehlt : fehlt * (1 - Math.exp(-10 * dt));
    g.x += (p.x - g.x) * (1 - Math.exp(-14 * dt));
    if (g.fern) {
      g.hoehe += (p.h - g.hoehe) * (1 - Math.exp(-18 * dt));
      if (g.hoehe < 1) g.hoehe = 0;
      g.flug = g.hoehe > 0;             // in der Luft beruehrt es niemanden
    }
    g.bremst = !!p.b;
    g.rutschen = Math.max(0, p.u - alt);
    g.schleudern = Math.max(0, p.s - alt);
    var q = 1 - g.schleudern / Math.max(0.1, p.d);
    g.drehung = g.schleudern > 0 ? (p.r < 0 ? -1 : 1) * 2 * Math.PI * (1 - (1 - q) * (1 - q)) : 0;
  },

  // Ganz nah am eigenen Auto wird das andere durchscheinend: man faehrt hindurch, es gibt keine Stoesse
  deckung: function (g, sp) {
    var T = Rennen.Technik;
    return Math.abs(g.weg - sp.weg) < T.autoLaenge * 2 && Math.abs(g.x - sp.x) < T.autoBreite * 1.1 ? 0.55 : 1;
  },

  abstandText: function (g, sp) {
    var m = Math.round(Math.abs(g.weg - sp.weg) / Rennen.Fern.JE_METER);
    if (m < 3) return 'Ihr seid gleichauf';
    return 'Das andere Auto: ' + m + ' m ' + (g.weg > sp.weg ? 'vor dir' : 'hinter dir');
  },

  // Zeiten der Gegner fuer den Platz (Sekunden, wer noch faehrt: null)
  zeiten: function (r) { return Rennen.Fern.zeitenPaket(r).map(function (z) { return z ? z / 1000 : null; }); },

  // Platz aus den Zeiten (Sekunden, wer noch faehrt: null). Alle Geraete rechnen mit denselben, gerundeten Zeiten.
  platz: function (meine, andere) {
    var n = 1, i;
    for (i = 0; i < andere.length; i++) if (andere[i] !== null && andere[i] < meine) n++;
    return n;
  },

  // Fingerabdruck der Strecke: Nur wenn er ueberall gleich ist, fahren alle dieselbe
  abdruck: function (S) {
    var h = 7, i;
    function dazu(x) { h = (Math.imul(h, 31) + Math.round(x * 1000)) | 0; }
    for (i = 0; i < S.teile.length; i += 5) { dazu(S.teile[i].kurve); dazu(S.teile[i].p1.welt.y / 100); }
    S.hindernisse.concat(S.sterne, S.rampen || []).forEach(function (o) { dazu(o.seg); dazu(o.x); });
    (S.verkehr || []).forEach(function (c) { dazu(c.w0 / 100); dazu(c.v / 100); dazu(c.leben / 100); });
    (S.bergPlan || []).forEach(function (e) { dazu(e.seg); dazu(e.tempo); });
    return h;
  },

  // Gemeinsame Uhr: Geraet 1 wird gefragt, wie spaet es ist. Die schnellste Antwort ist die genaueste.
  uhr: function () {
    var beste = Infinity;
    return {
      versatz: 0, proben: 0,
      probe: function (gesendet, fremd, empfangen) {
        var dauer = empfangen - gesendet;
        if (!(dauer >= 0) || typeof fremd !== 'number' || !isFinite(fremd)) return;
        this.proben++;
        if (dauer <= beste) { beste = dauer; this.versatz = fremd - (gesendet + empfangen) / 2; }
      }
    };
  }
};
