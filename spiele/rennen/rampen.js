// Sprungrampen: wo sie stehen, wie der Sprung ablaeuft, und wie Rampe, Schatten und Staub aussehen.
// Springen ist freiwillig: Jede Rampe liegt auf einer Spur, daneben bleibt frei. Nur der Spieler springt.
// Die Lage folgt nur aus dem Verlauf und der Streckennummer (nicht aus Niveau oder Hindernissen).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Rampen = {

  // ---------------------------------------------------------------------------------------------
  // Zahlen (Laengen in Teilstuecken, Hoehen und Breiten in Welteinheiten bzw. halben Strassenbreiten)
  // ---------------------------------------------------------------------------------------------
  LAENGE: 8,            // so lang ist eine Rampe
  HALB: 0.3,            // halbe Breite (halbe Strassenbreite = 1)
  HOEHE: 110,           // so hoch faehrt das Auto auf der Rampe
  BILD_HOEHE: 340,      // so hoch ist die Kante gezeichnet
  ZAHL: [2, 3],         // Rampen je Runde
  SCHARF: 4,            // ab dieser Staerke ist eine Kurve scharf (wie strecke-zufall.js, ZAHLEN.engAb)
  NACH_START: 200,      // fruehestens so weit nach der Ziellinie
  VOR_ZIEL: 60,         // Landebereich endet mindestens so weit vor der Ziellinie
  ANFAHRT: 45,          // so weit vor der Rampe gerade
  GERADE: 100,          // so weit ab Rampenbeginn gerade (laengster Sprung mit Turbo)
  NACH_LANDUNG: 70,     // danach keine scharfe Kurve
  FREI_DAVOR: 25,       // ohne Hindernisse: so weit vor der Rampe ...
  LANDEBEREICH: 115,    // ... und bis so weit nach Rampenbeginn
  REICHWEITE: 0.75,     // so weit seitlich neben der Rampenspur kann man landen (Absprung am Rand + Lenken in der Luft)
  NEBEN: [-12, 20],     // direkt an der Rampe sind alle Spuren frei (Weg vorbei)
  ABSTAND: 0.22,        // Mindestabstand zweier Rampen (Anteil der Runde)

  // --- Sprung ---
  FLUG_TEMPO_MIN: 0.3,  // darunter (Anteil Hoechsttempo) rollt das Auto nur ueber die Rampe
  FLUG_TEMPO_MAX: 1.3,  // schneller zaehlt nicht mehr
  GIPFEL: 400,          // Flughoehe ueber dem geraden Absprung bei Hoechsttempo
  LUFT_LENKEN: 0.2,     // Anteil der Lenkwirkung in der Luft
  EINFEDERN: 0.45,      // Sekunden Einfedern und Staub nach der Landung
  SCHUTZ: 0.8,          // Sekunden unverwundbar nach der Landung (ohne Blinken)

  WACKLER_ZEIT: 0.6,    // Sekunden Wackeln nach einer Landung mitten in der Drehung
  WACKLER_TEMPO: 0.8,   // dabei bleibt dieser Anteil vom Tempo (einmal)

  SINKEN: 0.35,         // Sekunden, in denen die Sterne auf die Strasse sinken, wenn man nicht springt
  STERNE_BEI: [0.22, 0.36, 0.5, 0.64, 0.78],   // Sterne im Bogen (Anteil der Flugweite bei Hoechsttempo)

  // Flugdauer in Sekunden bei Tempoanteil k. In schnelleren Welten kuerzer: die Flugweite (und damit der freie Platz) bleibt gleich.
  dauer: function (k) {
    k = Math.min(k, Rennen.Rampen.FLUG_TEMPO_MAX);
    return (0.4 + 0.6 * k) * 120 / Rennen.Technik.hoechstKmh;
  },
  // Flugweite in Welteinheiten
  weite: function (tempo) {
    var R = Rennen.Rampen, k = Math.min(tempo / Rennen.Technik.hoechstTempo, R.FLUG_TEMPO_MAX);
    return k * Rennen.Technik.hoechstTempo * R.dauer(k);
  },
  // Hoehe ueber der Strasse beim Anteil p (0 bis 1) eines Sprungs mit Tempoanteil k
  hoeheBei: function (p, k) {
    var R = Rennen.Rampen;
    k = Math.min(k, R.FLUG_TEMPO_MAX);
    return R.HOEHE * (1 - p) + R.GIPFEL * Math.pow(k, 1.4) * 4 * p * (1 - p);
  },

  // ---------------------------------------------------------------------------------------------
  // Aufstellen
  // ---------------------------------------------------------------------------------------------

  // Darf eine Rampe bei Teilstueck n beginnen? (nur der Verlauf zaehlt)
  passtBei: function (strecke, n, hoehen, anfahrt) {
    var R = Rennen.Rampen, I = Rennen.Inhalte, teile = strecke.teile, N = teile.length, q, d;
    d = (n - strecke.ziellinie + N) % N;
    if (d < R.NACH_START || d > N - R.VOR_ZIEL - R.LANDEBEREICH) return false;
    for (q = -(anfahrt || R.ANFAHRT); q <= R.GERADE; q++)
      if (Math.abs(teile[(n + q + N) % N].kurve) > 0.02) return false;
    for (q = R.GERADE; q <= R.GERADE + R.NACH_LANDUNG; q++)
      if (Math.abs(teile[(n + q) % N].kurve) >= R.SCHARF) return false;
    // freie Sicht: Rampe von weitem und aus der Naehe, Landestelle (voller und langer Sprung) von der Anfahrt aus
    if (!I.sichtbarVon(strecke, n, 70, hoehen) || !I.sichtbarVon(strecke, n, 60, hoehen) || !I.sichtbarVon(strecke, n, 40, hoehen) || !I.sichtbarVon(strecke, n, 20, hoehen)) return false;
    if (!I.sichtbarVon(strecke, (n + 40) % N, 50, hoehen) || !I.sichtbarVon(strecke, (n + 65) % N, 70, hoehen)) return false;
    return true;
  },

  // Rampen waehlen: 2 oder 3, weit auseinander, jede auf einer Spur. Gleiche Streckennummer = gleiche Rampen.
  waehle: function (strecke, daten) {
    var R = Rennen.Rampen, I = Rennen.Inhalte, teile = strecke.teile, N = teile.length;
    var zufall = Rennen.Werkzeug.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 2246822519) + 4242) >>> 0);
    var hoehen = I.hoehen(strecke), soll = R.ZAHL[0] + (zufall() < 0.6 ? 1 : 0), beste = [], stufe, versuch;
    // Normalfall ist die erste Stufe. Nur wenn so keine zwei Rampen Platz finden (sehr wenige Strecken), duerfen sie
    // naeher beieinander stehen und die gerade Anfahrt kuerzer sein.
    var STUFEN = [[R.ABSTAND, R.ANFAHRT], [0.1, R.ANFAHRT], [0.08, 20]];
    for (stufe = 0; stufe < STUFEN.length && beste.length < R.ZAHL[0]; stufe++) {
      var kandidaten = [], abstand = Math.floor(N * STUFEN[stufe][0]);
      for (n = 0; n < N; n++) if (R.passtBei(strecke, n, hoehen, STUFEN[stufe][1])) kandidaten.push(n);
      for (versuch = 0; versuch < 60 && beste.length < soll; versuch++) {
        var liste = [], rest = kandidaten.slice();
        while (rest.length && liste.length < soll) {
          var w = rest[Math.floor(zufall() * rest.length)];
          liste.push(w);
          rest = rest.filter(function (k) { var d = Math.abs(k - w); return Math.min(d, N - d) >= abstand; });
        }
        if (liste.length > beste.length) beste = liste;
      }
    }
    beste.sort(function (a, b) { return a - b; });
    var spurVor = -1, rampen = [], k;
    for (i = 0; i < beste.length; i++) {
      k = Math.floor(zufall() * 3);
      if (k === spurVor) k = (k + 1 + Math.floor(zufall() * 2)) % 3;
      spurVor = k;
      j = beste[i];
      rampen.push({ id: i, seg: j, z: j * strecke.segLaenge, lippe: (j + R.LAENGE) * strecke.segLaenge, spur: k, x: I.SPUREN[k] });
    }
    return rampen;
  },

  // Nach Hindernissen und Sternen, vor dem Verkehr: Rampen setzen, Landebereiche frei raeumen, Sterne in die Luft haengen.
  setzen: function (strecke, daten) {
    var R = Rennen.Rampen, teile = strecke.teile, N = teile.length, L = strecke.segLaenge, i;
    var rampen = R.waehle(strecke, daten);
    strecke.rampen = rampen;
    // Tore ueber der Strasse (strecke.js, gasseSetzen) nicht im Sprungbereich und nicht dicht dahinter
    if (daten.gasse) rampen.forEach(function (r) {
      for (var i = -30; i <= 130; i++) {
        var t = strecke.teile[(r.seg + i + strecke.teile.length) % strecke.teile.length];
        t.objekte = t.objekte.filter(function (o) { return !o.tor; });
      }
    });
    for (i = 0; i < N; i++) teile[i].rampe = null;
    function abstandZu(seg, r) { return (seg - r.seg + N + Math.floor(N / 2)) % N - Math.floor(N / 2); }
    // Hindernisse: direkt an der Rampe alle weg, davor und im Landebereich alle, die man im Sprung erreichen kann
    function imBereich(o) {
      for (var k = 0; k < rampen.length; k++) {
        var q = abstandZu(o.seg, rampen[k]);
        if (q >= R.NEBEN[0] && q <= R.NEBEN[1]) return true;
        if (q >= -R.FREI_DAVOR && q <= R.LANDEBEREICH && Math.abs(o.x - rampen[k].x) < o.treffer + Rennen.Inhalte.AUTO_HALB + R.REICHWEITE) return true;
      }
      return false;
    }
    strecke.hindernisse = strecke.hindernisse.filter(function (o) {
      if (!imBereich(o)) return true;
      var l = teile[o.seg].hindernisse;
      l.splice(l.indexOf(o), 1);
      return false;
    });
    strecke.ereignisse = strecke.ereignisse.filter(function (e) {
      e.objekte = e.objekte.filter(function (o) { return !imBereich(o); });
      return e.objekte.length > 0;
    });
    // Sterne am Boden: nur in der Spur der Rampe und unter der Flugbahn weg
    strecke.sterne = strecke.sterne.filter(function (s) {
      for (var k = 0; k < rampen.length; k++) {
        var q = abstandZu(s.seg, rampen[k]);
        if (q >= -8 && q <= 75 && Math.abs(s.x - rampen[k].x) < 0.4) {
          var l = teile[s.seg].sterne;
          l.splice(l.indexOf(s), 1);
          return false;
        }
      }
      return true;
    });
    // Sterne im Bogen ueber der Flugbahn bei Hoechsttempo
    var voll = Rennen.Rampen.weite(Rennen.Technik.hoechstTempo), treffer = daten.sterne.art.treffer;
    for (i = 0; i < rampen.length; i++) {
      var r = rampen[i];
      teile[r.seg].rampe = r;
      R.STERNE_BEI.forEach(function (p) {
        var z = r.lippe + p * voll, seg = Math.floor(z / L) % N;
        var s = { id: 0, x: r.x, seg: seg, z: seg * L, treffer: Math.max(treffer, 0.3), h: Math.round(R.hoeheBei(p, 1)), rampe: r.id };
        teile[seg].sterne.push(s);
        strecke.sterne.push(s);
      });
    }
    for (i = 0; i < strecke.sterne.length; i++) strecke.sterne[i].id = i;
    strecke.sterneProRunde = strecke.sterne.length;
  },

  // ---------------------------------------------------------------------------------------------
  // Der Sprung (nur der Spieler). z.hoehe = Hoehe ueber der Strasse, z.flug = laufender Sprung.
  // Der Fortschritt haengt am Weg, nicht an der Zahl der Bilder: bei 30, 60 und 120 Bildern gleich weit.
  // Spaetere Kunststuecke haengen sich an z.flug (Anteil p, Weite) und an landen().
  // ---------------------------------------------------------------------------------------------
  zustandNeu: function (z) {
    z.sternRampe = -1; z.sternTief = 0;      // Sterne dieser Rampe sinken zur Strasse (0 = oben, 1 = unten)
    z.hoehe = 0; z.flug = null; z.aufRampe = null; z.landung = 0; z.schutz = 0; z.spruenge = 0;
    z.kunst = Rennen.Kunststuecke ? Rennen.Kunststuecke.neu() : null;     // Kunststuecke im Sprung (kunststuecke.js)
    z.kunstErgebnis = null; z.wackler = 0;
  },

  // Vor der Bewegung eines Schritts: Zeitgeber
  zeit: function (z, dt) {
    if (z.landung > 0) z.landung = Math.max(0, z.landung - dt);
    if (z.schutz > 0) z.schutz = Math.max(0, z.schutz - dt);
    if (z.wackler > 0) z.wackler = Math.max(0, z.wackler - dt);
  },

  // Nach der Bewegung eines Schritts: Rampe hinauf, Absprung, Flug, Landung. dt: Dauer des Schritts (fuer die Kunststuecke)
  nachFahrt: function (z, wegVorher, dt) {
    var R = Rennen.Rampen, T = Rennen.Technik, S = z.strecke, F = z.flug, i, r;
    if (F) {
      if (z.kunst && dt) {   // die Drehung laeuft nur bis zum Aufsetzen, auch mitten in einem Schritt (gleich bei jeder Bildrate)
        var schritt = z.weg - wegVorher;
        Rennen.Kunststuecke.schritt(z.kunst, schritt > 0 ? dt * Math.max(0, Math.min(1, (F.start + F.weite - wegVorher) / schritt)) : dt);
      }
      F.p = Math.min(1, (z.weg - F.start) / F.weite);
      z.hoehe = R.hoeheBei(F.p, F.k);
      if (F.p >= 1) R.landen(z);
      return;
    }
    var rampen = S.rampen;
    if (!rampen) return;
    var laenge = S.laenge, jetzt = Rennen.Werkzeug.schleife(z.zielZ, z.weg, laenge), weg = z.weg - wegVorher;
    var war = z.aufRampe;
    z.aufRampe = null;
    for (i = 0; i < rampen.length; i++) {
      r = rampen[i];
      var rein = jetzt - r.z;                          // so weit nach dem Fuss der Rampe
      rein -= laenge * Math.round(rein / laenge);
      var lang = r.lippe - r.z;
      // Absprung: die Kante in diesem Schritt ueberfahren, und vorher auf der Rampe gewesen
      if (war === r && rein >= lang) {
        var k = z.tempo / T.hoechstTempo;
        if (k >= R.FLUG_TEMPO_MIN && z.schleudern <= 0) {
          z.flug = { start: z.weg - (rein - lang), weite: R.weite(z.tempo), k: k, p: 0, rampe: r };
          z.spruenge++;
          R.nachFahrt(z, wegVorher);
          return;
        }
        continue;
      }
      if (rein >= 0 && rein < lang && Math.abs(z.x - r.x) < R.HALB + 0.03 && weg >= 0) {
        z.aufRampe = r;
        z.hoehe = R.HOEHE * rein / lang;
        return;
      }
    }
    // neben oder hinter der Rampe: sanft zurueck auf die Strasse
    if (z.hoehe > 0) z.hoehe = Math.max(0, z.hoehe - weg * 0.25);
  },

  // Sterne ueber der Rampe: Wer nicht springt (daneben vorbei, zu langsam, frueh gelandet), fuer den sinken sie auf die Strasse.
  // Gilt nur fuer die Rampe, an der man gerade ist; fuer die naechste Runde haengen sie wieder oben.
  sterneSenken: function (z, dt) {
    var R = Rennen.Rampen, S = z.strecke, L = S.segLaenge, rampen = S.rampen || [], i, q, nah = null;
    for (i = 0; i < rampen.length; i++) {
      q = Rennen.Werkzeug.schleife(z.zielZ, z.weg, S.laenge) - rampen[i].z;
      q -= S.laenge * Math.round(q / S.laenge);
      if (q >= 0 && q < R.LANDEBEREICH * L) { nah = rampen[i]; break; }
    }
    if (!nah) { z.sternRampe = -1; z.sternTief = 0; return; }
    if (z.sternRampe !== nah.id) { z.sternRampe = nah.id; z.sternTief = 0; }
    if (!z.flug && z.aufRampe !== nah) z.sternTief = Math.min(1, z.sternTief + dt / R.SINKEN);
  },
  // Wie weit ist dieser Stern gesunken? 0 = oben, 1 = auf der Strasse
  gesunken: function (z, stern) {
    return stern.rampe === z.sternRampe && z.sternRampe >= 0 ? z.sternTief : 0;
  },

  // Ist ein Sprung im Gang oder auf der Rampe noch moeglich (schnell genug, nicht am Schleudern)?
  bereit: function (z) {
    return !!z.flug || (!!z.aufRampe && z.tempo >= Rennen.Rampen.FLUG_TEMPO_MIN * Rennen.Technik.hoechstTempo && z.schleudern <= 0);
  },

  landen: function (z) {
    var R = Rennen.Rampen;
    z.flug = null;
    z.hoehe = 0;
    z.landung = R.EINFEDERN;
    z.schutz = R.SCHUTZ;
    z.gelandet = true;      // der Rennablauf meldet das und setzt es zurueck
    if (z.kunst) {
      var e = Rennen.Kunststuecke.landen(z.kunst);
      if (e.wackelig) { z.tempo *= R.WACKLER_TEMPO; z.wackler = R.WACKLER_ZEIT; }
      if (e.wackelig || e.fertig.length) z.kunstErgebnis = e;     // der Rennablauf schreibt die Sterne gut
    }
  },

  // Wo landet man? Abstand nach vorn in Welteinheiten (0 = nicht in der Luft)
  restWeite: function (z) {
    return z.flug ? Math.max(0, z.flug.start + z.flug.weite - z.weg) : 0;
  },

  // ---------------------------------------------------------------------------------------------
  // Zeichnen
  // ---------------------------------------------------------------------------------------------

  // Material je Welt (Schluessel wie bei den Kurvenschildern, landschaft.schild)
  MATERIAL: {
    holz:       { art: 'bretter', oben: '#c48a4a', unten: '#a96f34', seite: '#6b4320', fuge: '#6b4320', kante: '#fff1c8', pfeil: '#fff7dc', staub: '#c9a46a' },
    winterholz: { art: 'schnee',  oben: '#ffffff', unten: '#d5e8fb', seite: '#9dbfe3', fuge: '#b7d2f0', kante: '#e8403a', pfeil: '#2f7fd6', staub: '#ffffff' },
    blech:      { art: 'duene',   oben: '#eac06e', unten: '#d9a752', seite: '#a8712c', fuge: '#7a4a26', kante: '#fff3d0', pfeil: '#fff8e2', staub: '#f0c878' },
    neon:       { art: 'leucht',  oben: '#24345c', unten: '#141d36', seite: '#0b1022', fuge: '#38e0ff', kante: '#ff4fd8', pfeil: '#7ff6ff', staub: '#8ff0ff' },
    stein:      { art: 'platte',  oben: '#9db0a6', unten: '#7d9187', seite: '#46564f', fuge: '#46564f', kante: '#a9ffe6', pfeil: '#f0fff9', staub: '#c5d6cd' },
    treibholz:  { art: 'muschel', oben: '#ff9478', unten: '#ee6a62', seite: '#8f2f52', fuge: '#fff0e4', kante: '#fff8e8', pfeil: '#ffffff', staub: '#ffe6dc' },
    schlicht:   { art: 'schlicht', oben: '#4aa7e0', unten: '#2f7fbc', seite: '#1d527f', fuge: '#bfe6ff', kante: '#ffffff', pfeil: '#ffe27a', staub: '#cdeeff' }
  },

  material: function (daten) {
    return Rennen.Rampen.MATERIAL[daten.rampenMaterial || daten.schild] || Rennen.Rampen.MATERIAL.schlicht;
  },

  // Die Rampe r zeichnen (ein Zeichenaufruf, Scheiben von hinten nach vorn). basis = Index des ersten Teilstuecks im Bild.
  zeichne: function (zeichner, r, basis, tiefe) {
    var R = Rennen.Rampen, ctx = zeichner.ctx, H = zeichner.hoehe, S = zeichner.strecke, teile = S.teile, N = teile.length;
    var M = R.material(zeichner.daten), n = R.LAENGE, i, t, erste = -1;
    var rx = r.x, hb = R.HALB, hoch = R.BILD_HOEHE;
    for (i = 0; i < n; i++) if (teile[(r.seg + i) % N].p1.kamera.z > tiefe) { erste = i; break; }
    if (erste < 0) return;
    // Ecke: Teilstueckgrenze j (0 bis n), quer u (-1 bis 1 der Rampe), oben oder auf der Strasse
    function grenze(j, u, oben) {
      var p = j < n ? teile[(r.seg + j) % N].p1.schirm : teile[(r.seg + n - 1) % N].p2.schirm;
      var h = oben ? hoch * j / n : 0;
      return [p.x + p.w * (rx + u * hb), p.y - p.scale * h * H / 2];
    }
    function ecke(j, u, oben) {
      var g = Math.floor(j), a = grenze(g, u, oben), b;
      if (j === g) return a;
      b = grenze(g + 1, u, oben);
      return [a[0] + (b[0] - a[0]) * (j - g), a[1] + (b[1] - a[1]) * (j - g)];
    }
    function flaeche(punkte, farbe) {
      ctx.fillStyle = farbe;
      ctx.beginPath();
      ctx.moveTo(punkte[0][0], punkte[0][1]);
      for (var k = 1; k < punkte.length; k++) ctx.lineTo(punkte[k][0], punkte[k][1]);
      ctx.closePath();
      ctx.fill();
    }
    var breit = teile[(r.seg + erste) % N].p1.schirm.w * hb;
    ctx.save();
    // In der Ferne weich einblenden; was hinter einer Kuppe liegt, wird abgeschnitten
    var vorn = teile[(r.seg + erste) % N], weit = (r.seg + erste - basis + N) % N, sicht = Rennen.Technik.sichtweite - n;
    ctx.globalAlpha = Math.max(0, Math.min(1, vorn.nebel * 2.2, (sicht - weit) / 25));
    if (vorn.hinten < H) { ctx.beginPath(); ctx.rect(0, 0, zeichner.breite, Math.max(0, vorn.hinten)); ctx.clip(); }
    // Schatten auf der Strasse
    flaeche([ecke(erste, -1.18, false), ecke(erste, 1.18, false), ecke(n, 1.18, false), ecke(n, -1.18, false)], 'rgba(0,0,0,0.22)');
    for (i = n - 1; i >= erste; i--) {
      // Seitenwaende
      flaeche([ecke(i, -1, false), ecke(i, -1, true), ecke(i + 1, -1, true), ecke(i + 1, -1, false)], M.seite);
      flaeche([ecke(i, 1, false), ecke(i, 1, true), ecke(i + 1, 1, true), ecke(i + 1, 1, false)], M.seite);
      // Deck
      flaeche([ecke(i, -1, true), ecke(i, 1, true), ecke(i + 1, 1, true), ecke(i + 1, -1, true)],
        i % 2 === 0 ? M.oben : M.unten);
    }
    // Muster auf dem Deck
    ctx.strokeStyle = M.fuge;
    ctx.lineWidth = Math.max(1, breit * 0.04);
    function linie(a, b) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    if (M.art === 'bretter') for (i = -2; i <= 2; i++) linie(ecke(erste, i / 3, true), ecke(n, i / 3, true));
    else if (M.art === 'platte') { for (i = erste + 1; i < n; i++) linie(ecke(i, -1, true), ecke(i, 1, true)); linie(ecke(erste, 0.1, true), ecke(n, -0.1, true)); }
    else if (M.art === 'muschel') for (i = -4; i <= 4; i++) linie(ecke(erste, i / 9, true), ecke(n, i / 4.4, true));
    else if (M.art === 'duene') {
      for (i = erste + 1; i < n; i += 2)
        flaeche([ecke(i, -1, true), ecke(i, 1, true), ecke(i + 0.6, 1, true), ecke(i + 0.6, -1, true)], '#a96f34');
    } else if (M.art === 'leucht') {
      ctx.lineWidth = Math.max(1.5, breit * 0.07);
      linie(ecke(erste, -0.95, true), ecke(n, -0.95, true));
      linie(ecke(erste, 0.95, true), ecke(n, 0.95, true));
    }
    // zwei Winkel-Pfeile nach oben
    [1, 4].forEach(function (f) {
      if (f < erste) return;
      flaeche([ecke(f, -0.65, true), ecke(f + 1.6, 0, true), ecke(f + 3, 0, true), ecke(f + 1.4, -0.65, true)], M.pfeil);
      flaeche([ecke(f, 0.65, true), ecke(f + 1.6, 0, true), ecke(f + 3, 0, true), ecke(f + 1.4, 0.65, true)], M.pfeil);
    });
    // leuchtende Absprungkante und Wimpel an beiden Ecken (gut von weitem zu sehen)
    ctx.lineCap = 'round';
    ctx.strokeStyle = M.kante;
    ctx.lineWidth = Math.max(2, breit * 0.13);
    linie(ecke(n, -1, true), ecke(n, 1, true));
    var p = teile[(r.seg + n - 1) % N].p2.schirm, stab = p.scale * 330 * H / 2;
    [-1, 1].forEach(function (s) {
      var e = ecke(n, s, true);
      ctx.strokeStyle = '#2b3f5c';
      ctx.lineWidth = Math.max(1.5, breit * 0.07);
      linie(e, [e[0], e[1] - stab]);
      flaeche([[e[0], e[1] - stab], [e[0] + s * stab * 0.6, e[1] - stab * 0.78], [e[0], e[1] - stab * 0.56]], '#ffd23a');
    });
    ctx.restore();
  },

  // Staub, Schnee, Funken oder Blasen nach der Landung; Zeichenraum des Autos (Breite 128, Fuss bei y = 0)
  staub: function (ctx, z, daten) {
    var R = Rennen.Rampen, M = R.material(daten);
    var p = 1 - z.landung / R.EINFEDERN, i, seite, w, x, y, r;
    ctx.save();
    ctx.fillStyle = M.staub;
    for (i = 0; i < 18; i++) {
      seite = i % 2 ? 1 : -1;
      w = (i * 0.6180339) % 1;
      x = seite * (46 + p * (30 + 55 * w));
      y = -4 - Math.sin(Math.PI * Math.min(1, p * (0.8 + w * 0.5))) * (8 + 34 * ((i * 0.3819) % 1));
      r = (M.art === 'leucht' ? 3 : 6 + 7 * w) * (1 - 0.5 * p);
      ctx.globalAlpha = 0.85 * (1 - p);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }
};
