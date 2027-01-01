// Verkehr: langsamere Autos, die in unsere Fahrtrichtung fahren (kein Gegenverkehr).
// Alle Zahlen stehen in schwierigkeit.js (Block "verkehr"). Alles folgt nur aus der Streckennummer:
//   - erzeuge() plant beim Setzen der Hindernisse (inhalte.js) jedes Auto: Einsatzstelle, Tempo, Spur und Spurwechsel. Alles folgt nur
//     aus der Streckennummer: dieselbe Nummer ergibt immer denselben Plan.
//   - Regel: Ein Verkehrsauto beruehrt nie die Trefferflaeche eines harten Hindernisses (Fels, Stamm, Eisblock). Dazu plant erzeuge() fuer jedes
//     Auto einen Spurplan, bei dem seine Spur (und die Zielspur eines Wechsels) frei von harten Hindernissen ist; es weicht durch Spurwechsel
//     aus (mit Blinker, langsam, nie in oder kurz vor engen Kurven).
//   - Regel: Ein Verkehrsauto verlaesst nie die Fahrbahn. Die Spuren (SPUREN) sind Anteile der halben Fahrbahnbreite (1 = Fahrbahnrand),
//     das passt damit in jeder Landschaft. Die Hindernisse stehen so dicht, dass ein Auto nicht ewig frei fahren kann: Am Ende seines freien
//     Weges ist es aus dem Spiel. Ist es dann noch zu sehen, blendet es in seiner Spur kurz aus (ausblendZeit) und trifft dabei niemanden.
//   - Eingesetzt wird ein Auto erst kurz bevor der Spieler in Sichtweite kommt (setze()): es springt nie ins Bild, und sein freier Weg
//     wird erst dann verbraucht, wenn man es auch sehen kann.
//     Danach faehrt es mit gleichbleibendem Tempo; sein Weg folgt aus der Zeit seit dem Einsetzen (Weg = Start + Tempo * Zeit).
//     Je Runde wird jedes Auto einmal eingesetzt.
// Wer ein Verkehrsauto von hinten oder der Seite trifft (und schneller ist), wird wie von einem Fels getroffen (rennlauf.js).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Verkehr = {

  SPUREN: [-0.667, 0, 0.667],   // Anteil der halben Fahrbahnbreite
  zaehler: { start: 0, spur: 0, wechselSpur: 0, wechselOrt: 0, paar: 0 },     // nur zur Diagnose: warum Kandidaten abgelehnt wurden
  UMBLICK: 80,             // Durchfahrtspruefung eines Verkehrsautos: so viele Teilstuecke davor und danach
  SCHRITT: 3,              // und so dicht wird sein Weg geprueft (Teilstuecke)
  ZEIGEN: [30, 100],       // Teilstuecke vor dem Spieler: hier wird einmal je Runde ein Spurwechsel gezeigt
  AUSBLEND: 0.6,           // Sekunden, die ein sichtbares Auto am Ende seines freien Weges zum Ausblenden braucht
  RESERVE: 25,             // Teilstuecke vor dem naechsten Hindernis, an denen der freie Weg endet (Platz zum Ausblenden)

  // Formen und gedaempfte Farben (Aussehen: objekte.js). Bewusst anders als die Rennautos: eckig oder ruhig, blasse Farben.
  FORMEN: ['lieferwagen', 'kleinbus', 'limousine'],
  FARBEN: [
    { name: 'Salbei',     oben: '#a7bba9', unten: '#78937d', dach: '#8fa893' },
    { name: 'Sand',       oben: '#d6c8a4', unten: '#ae9f7a', dach: '#c2b28d' },
    { name: 'Stahlblau',  oben: '#9db2c8', unten: '#6c86a3', dach: '#869db6' },
    { name: 'Altrosa',    oben: '#cfa8a6', unten: '#a07977', dach: '#b98f8d' }
  ],

  // Wo ist das Auto c nach dem Weg d (seit dem Einsetzen), und blinkt es? Ergebnis in out: x, xZiel (Spur, in die es wechselt), blinker (-1 links, 1 rechts, 0 aus)
  spurBei: function (c, d, out) {
    var x = c.xStart, blink = 0, ziel = c.xStart, i, w, t, wl = c.wechsel;
    for (i = 0; i < wl.length; i++) {
      w = wl[i];
      if (d < w.von - c.blinkerWeg) { ziel = x; break; }
      if (d < w.von) { blink = w.x1 > w.x0 ? 1 : -1; ziel = w.x1; x = w.x0; break; }
      if (d < w.bis) {
        t = (d - w.von) / (w.bis - w.von);
        t = t * t * (3 - 2 * t);
        x = w.x0 + (w.x1 - w.x0) * t;
        blink = w.x1 > w.x0 ? 1 : -1;
        ziel = w.x1;
        break;
      }
      x = w.x1; ziel = x;
    }
    out.x = x; out.xZiel = ziel; out.blinker = blink;
    return out;
  },

  // ---------------------------------------------------------------------------------------------
  // Planung (beim Setzen der Hindernisse)
  // ---------------------------------------------------------------------------------------------
  erzeuge: function (strecke, daten, regeln) {
    var Vk = Rennen.Verkehr, I = Rennen.Inhalte, T = Rennen.Technik, W = Rennen.Werkzeug;
    var V = regeln.verkehr;
    strecke.verkehr = [];
    strecke.verkehrPlan = null;
    if (!V || !(V.proRunde > 0) || !strecke.erlaubt) return strecke.verkehr;
    var teile = strecke.teile, N = teile.length, L = strecke.segLaenge, laenge = strecke.laenge;
    var zufall = W.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 2654435761) + 977) >>> 0);
    var erlaubt = strecke.erlaubt, hoechst = T.hoechstTempo, rand = V.hindernisRand;
    var q, w, i, k, j, o, s;

    // Gesperrt fuer ein Verkehrsauto: Spur k (0 bis 2) im Teilstueck q, wenn dort ein hartes Hindernis
    // das Auto beruehren wuerde (mit Rand; das Auto ist 260 lang, ein Hindernis wirkt auf die Teilstuecke q-3 bis q+3).
    var X = Vk.SPUREN;
    var B = [], PB = [], LEN = 2 * N + 600;
    for (k = 0; k < 3; k++) B.push(new Uint8Array(N));
    for (q = 0; q < N; q++) {
      var hl = teile[q].hindernisse;
      for (i = 0; i < hl.length; i++) {
        o = hl[i];
        if (o.wirkung !== 'hart') continue;
        for (k = 0; k < 3; k++) {
          if (Math.abs(o.x - X[k]) >= o.treffer + I.AUTO_HALB + rand) continue;
          for (w = q - 3; w <= q + 3; w++) B[k][((w % N) + N) % N] = 1;
        }
      }
    }
    // Verkehr faehrt an den Rampen vorbei: die Spur der Rampe ist dort gesperrt wie durch ein hartes Hindernis
    var rampen = strecke.rampen || [];
    for (i = 0; i < rampen.length; i++)
      for (k = 0; k < 3; k++) {
        if (Math.abs(rampen[i].x - X[k]) >= Rennen.Rampen.HALB + I.AUTO_HALB + rand) continue;
        for (w = rampen[i].seg - 6; w <= rampen[i].seg + Rennen.Rampen.LAENGE + 4; w++) B[k][((w % N) + N) % N] = 1;
      }
    // Summen ueber zwei Runden (Index mod N), damit jede Strecke mit einer Abfrage geprueft wird
    for (k = 0; k < 3; k++) {
      PB.push(new Int32Array(LEN + 1));
      for (j = 0; j < LEN; j++) PB[k][j + 1] = PB[k][j] + B[k][j % N];
    }
    // NB[k][j] = erstes gesperrtes Teilstueck ab j in Spur k
    var NB = [];
    for (k = 0; k < 3; k++) {
      NB.push(new Int32Array(LEN + 1));
      NB[k][LEN] = LEN;
      for (j = LEN - 1; j >= 0; j--) NB[k][j] = B[k][j % N] ? j : NB[k][j + 1];
    }
    var PE = new Int32Array(LEN + 1);
    for (j = 0; j < LEN; j++) PE[j + 1] = PE[j] + (erlaubt[j % N] ? 0 : 1);
    function frei(k, a, b) { return PB[k][b + 1] - PB[k][a] === 0; }
    function ortOK(a, b) { return PE[b + 1] - PE[a] === 0; }

    var JMAX = Math.min(N - 40, Math.floor(V.laengeMax * N)), INF = 1e9;
    var kost = new Float64Array((JMAX + 1) * 3), vor = new Int32Array((JMAX + 1) * 3);

    // Plan eines Autos ab Teilstueck e mit Tempo v: von Spur k0 aus so weit wie moeglich fahren (wenige Wechsel). Es bleibt immer auf der Fahrbahn.
    // Zustand (j, k): j Teilstuecke nach dem Einsetzen in Spur k. Wechsel: Blinker bl Teilstuecke, dann Wechsel ch Teilstuecke (beide Spuren frei, Ort erlaubt).
    function plane(e, v, k0, vorliebe, rausch) {
      var blinkerWeg = v * V.blinkerZeit, wechselWeg = v * V.wechselZeit;
      var bl = Math.ceil(blinkerWeg / L), ch = Math.ceil(wechselWeg / L) + 1, dauer = bl + ch;
      var j, k, k2, c0, idx, j2, best = -INF, bj = -1, bk = -1, reich, br = 0, sc;
      kost.fill(INF); vor.fill(-1);
      if (!frei(k0, e, e)) return null;
      kost[k0] = 0;
      for (j = 0; j <= JMAX; j++) {
        for (k = 0; k < 3; k++) {
          c0 = kost[j * 3 + k];
          if (c0 >= INF) continue;
          j2 = j + dauer;
          // Ende: in dieser Spur geradeaus weiter bis kurz vor das naechste harte Hindernis
          reich = Math.min(NB[k][e + j] - e, N - 40) - Vk.RESERVE;
          sc = reich - 40 * c0;
          if (sc > best && reich >= V.minLeben && reich >= j) { best = sc; bj = j; bk = k; br = reich; }
          if (j >= JMAX) continue;
          if (frei(k, e + j + 1, e + j + 1)) {                                    // weiterfahren
            idx = (j + 1) * 3 + k;
            if (c0 + (k === vorliebe ? 0 : 0.004) < kost[idx]) { kost[idx] = c0 + (k === vorliebe ? 0 : 0.004); vor[idx] = j * 3 + k; }
          }
          if (j2 > JMAX) continue;
          for (k2 = k - 1; k2 <= k + 1; k2 += 2) {                                  // Wechsel in die Nachbarspur
            if (k2 < 0 || k2 > 2) continue;
            if (!frei(k, e + j, e + j2) || !frei(k2, e + j + bl, e + j2) || !ortOK(e + j - 1, e + j2 + 4)) continue;
            idx = j2 * 3 + k2;
            if (c0 + 1 + rausch < kost[idx]) { kost[idx] = c0 + 1 + rausch; vor[idx] = j * 3 + k; }
          }
        }
      }
      if (bj < 0) return null;
      var wechsel = [], cur = bj * 3 + bk, pv, pj, pk;
      while (vor[cur] >= 0) {
        pv = vor[cur]; pj = Math.floor(pv / 3); pk = pv % 3;
        if (Math.floor(cur / 3) - pj === dauer) wechsel.unshift({ von: pj * L + blinkerWeg, bis: pj * L + blinkerWeg + wechselWeg, x0: X[pk], x1: X[cur % 3] });
        cur = pv;
      }
      if (wechsel.length > V.wechselMax) return null;
      return { leben: br, wechsel: wechsel, blinkerWeg: blinkerWeg, wechselWeg: wechselWeg, wechsel0: wechsel.length };
    }

    // Durchfahrtsregel (inhalte.js) auch mit Verkehr: Steht das Auto irgendwo auf seinem Weg (Plan p, ab Teilstueck e) wie ein hartes
    // Hindernis, muss zusammen mit den Hindernissen immer noch eine erreichbare Luecke bleiben. Geprueft wird nur in der Naehe harter
    // Hindernisse.
    var nahe = new Uint8Array(N), D = regeln.durchfahrt, kurz = null;
    if (D) {
      kurz = {}; for (q in regeln) kurz[q] = regeln[q];
      kurz.durchfahrt = {}; for (q in D) kurz.durchfahrt[q] = D[q];
      kurz.durchfahrt.umblick = Vk.UMBLICK;
      for (q = 0; q < N; q++)
        for (i = 0; i < teile[q].hindernisse.length; i++)
          if (teile[q].hindernisse[i].wirkung === 'hart') for (w = q - 12; w <= q + 12; w++) nahe[((w % N) + N) % N] = 1;
    }
    function passt(p, e, leben) {      // Ergebnis: -1 = passt, sonst der erste Weg, an dem es nicht passt
      if (!kurz) return -1;
      var d, q2, liste0, ok, ort = {};
      for (d = 0; d <= leben; d += Vk.SCHRITT * L) {
        q2 = (e + Math.floor(d / L)) % N;
        if (!nahe[q2]) continue;
        Vk.spurBei(p, d, ort);
        liste0 = teile[q2].hindernisse;
        teile[q2].hindernisse = liste0.concat([{ x: ort.x, treffer: V.treffer, wirkung: 'hart' }]);
        ok = I.durchfahrbar(strecke, kurz, q2, q2);
        teile[q2].hindernisse = liste0;
        if (!ok) return d;
      }
      return -1;
    }

    // Fuer den Spurwechsel vor den Augen des Spielers (zeigeWechsel)
    strecke.verkehrPlan = { plane: plane, frei: frei, ortOK: ortOK, passt: passt };

    var liste = [], formVersatz = Math.floor(zufall() * 3), farbVersatz = Math.floor(zufall() * Vk.FARBEN.length), n = V.proRunde;
    var tempos = [];
    for (i = 0; i < n; i++) tempos.push(V.tempo[0] + zufall() * (V.tempo[1] - V.tempo[0]));
    tempos.sort(function (a, b) { return a - b; });      // weiter vorn (spaeter eingesetzt) faehrt das schnellere Auto: so holen sich Verkehrsautos nicht untereinander ein
    var erl = [];
    for (s = 0; s < N; s++) if (erlaubt[s]) erl.push(s);
    var id, versuch, e, kk, p, bestP, bestE, bestK, bestV, lo, hi;
    for (id = 0; id < n; id++) {
      // Einsatzstelle in "ihrem" Teil der Runde, dort mit dem laengsten freien Weg
      bestP = null;
      lo = Math.floor(id * N / n); hi = Math.floor((id + 1) * N / n);
      for (versuch = 0; versuch < V.versuche; versuch++) {
        e = lo + Math.floor(zufall() * (hi - lo));
        if (!erlaubt[e % N]) continue;
        kk = Math.floor(zufall() * 3);
        p = plane(e, hoechst * tempos[id], kk, Math.floor(zufall() * 3), zufall() * 0.4);
        if (!p) continue;
        if (!bestP || p.leben > bestP.leben) { bestP = p; bestE = e; bestK = kk; }
        if (p.leben >= V.gutLeben) break;
      }
      if (!bestP) { Rennen.Verkehr.zaehler.start++; continue; }
      liste.push({
        id: liste.length, form: (id + formVersatz) % Vk.FORMEN.length, farbe: (id + farbVersatz) % Vk.FARBEN.length,
        v: hoechst * tempos[id], treffer: V.treffer, blinkerWeg: bestP.blinkerWeg, wechselWeg: bestP.wechselWeg, laenge: laenge,
        e: bestE, w0: (((bestE - strecke.ziellinie) % N + N) % N) * L + Math.floor(zufall() * L),
        xStart: X[bestK], wechsel: bestP.wechsel, leben: bestP.leben * L, wechsel0: bestP.wechsel0
      });
    }
    // Der Weg eines Autos endet vor der ersten Stelle, an der es mit den Hindernissen die Fahrbahn sperren wuerde (dort blendet es aus).
    // Nichts wird verschoben; bleibt weniger als minLeben Weg, entfaellt das Auto.
    var behalten = [], c;
    for (i = 0; i < liste.length; i++) {
      c = liste[i];
      var bad = passt(c, c.e, c.leben); if (bad >= 0) c.leben = bad - Vk.RESERVE * L; if (c.leben < V.minLeben * L) continue;
      c.wechsel = c.wechsel.filter(function (x) { return x.von - c.blinkerWeg < c.leben; });      // Wechsel nach dem Ende gibt es nicht
      c.wechsel0 = c.wechsel.length;
      c.id = behalten.length;
      behalten.push(c);
    }
    strecke.verkehr = behalten;
    return behalten;
  },

  // ---------------------------------------------------------------------------------------------
  // Im Rennen
  // ---------------------------------------------------------------------------------------------

  // Lebendige Zustaende (eines je Auto) fuer ein Rennen. aktiv = ist gerade auf der Strecke (eingesetzt).
  neu: function (strecke) {
    var liste = strecke.verkehr || [], aus = [], i, c;
    for (i = 0; i < liste.length; i++) {
      c = liste[i];
      aus.push({ id: i, art: 'verkehr', form: Rennen.Verkehr.FORMEN[c.form], farbe: c.farbe, tempo: c.v, treffer: c.treffer,
                 weg: c.w0, x: c.xStart, xZiel: c.xStart, blinker: 0, deck: 1, plan: null, aktiv: false, runde: 0, start: 0, seit: 0 });
    }
    if (aus.length) aus[Math.floor(aus.length / 2)].marke = true;      // ein Wagen der Runde mit Beklebung (marke.js)
    return aus;
  },

  // Verkehr fuer die Rennzeit t. Ein Auto wird eingesetzt, wenn sein Einsatzort knapp ausserhalb der Sichtweite des Spielers liegt
  // (hoechstens "vorlauf" Teilstuecke dahinter). Aus dem Spiel ist es, wenn es weit hinter dem Spieler ist oder sein freier Weg zu Ende ist.
  // deck = Deckkraft (1 = normal, kleiner = es blendet gerade aus und trifft niemanden).
  // Zu zweit setzt nur das fuehrende Geraet ein (vor dem vordersten Menschen) und meldet es (r.verkehrPost). Danach folgt alles aus der
  // gemeinsamen Rennzeit, also ist jedes Auto ueberall an derselben Stelle.
  setze: function (r, t) {
    var liste = r.strecke.verkehr, V = r.verkehr, i, c, z, d, dist, sp = r.spieler, T = Rennen.Technik, S = r.strecke;
    var reg = r.regeln.verkehr, sicht = (T.sichtweite + 15) * S.segLaenge, vorlauf = reg.vorlauf * S.segLaenge;
    if (!liste) return;
    var leute = r.fern ? Rennen.Rennlauf.menschen(r) : null, hinten = sp, m;
    if (leute) for (m = 0; m < leute.length; m++) {
      if (leute[m].weg > sp.weg) sp = leute[m];
      if (leute[m].weg < hinten.weg) hinten = leute[m];
    }
    var runde = Math.floor(sp.weg / S.laenge);
    for (i = 0; i < V.length; i++) {
      c = liste[i]; z = V[i];
      if (!z.aktiv) {
        if (!r.fuehrt && r.fern) continue;
        if (z.runde >= r.regeln.runden) continue;
        dist = c.w0 + z.runde * S.laenge - sp.weg;            // so weit liegt der Einsatzort vor dem Spieler
        if (dist < sicht) { z.runde++; continue; }           // schon zu nah (oder vorbei): in dieser Runde nicht einsetzen
        if (dist > sicht + vorlauf) continue;
        z.aktiv = true; z.start = t; z.deck = 1; z.plan = c;
        if (r.verkehrPost) r.verkehrPost.push({ i: i, r: z.runde, s: t });
      }
      d = c.v * (t - z.start);
      z.weg = c.w0 + z.runde * S.laenge + d;
      Rennen.Verkehr.spurBei(z.plan, d, z);
      dist = z.weg - sp.weg;
      // Einmal je Runde wechselt ein Auto gut sichtbar vor dem Spieler die Spur (wenn dort Platz ist)
      if ((r.fuehrt || !r.fern) && r.wechselGezeigt !== runde && z.deck === 1 && dist > Rennen.Verkehr.ZEIGEN[0] * S.segLaenge && dist < Rennen.Verkehr.ZEIGEN[1] * S.segLaenge) {
        if (z.blinker !== 0) r.wechselGezeigt = runde;
        else if (Rennen.Verkehr.zeigeWechsel(S, z, d)) {
          r.wechselGezeigt = runde;
          if (r.verkehrPost) r.verkehrPost.push({ i: i, d: d });
        }
      }
      c = z.plan;
      if (d > c.leben) z.deck = 1 - (d - c.leben) / (c.v * Rennen.Verkehr.AUSBLEND);
      // Aus dem Spiel: weit hinter uns, oder am Ende des freien Weges und nicht (mehr) zu sehen
      var letzter = z.weg - hinten.weg;
      if (letzter < -100 * S.segLaenge || z.deck <= 0 || (d > c.leben && Rennen.Verkehr.unsichtbar(z, leute || [sp], sicht, S.segLaenge))) {
        z.aktiv = false; z.runde++; z.blinker = 0;
      }
    }
  },

  unsichtbar: function (z, leute, sicht, L) {
    for (var k = 0; k < leute.length; k++) if (z.weg - leute[k].weg <= sicht && z.weg - leute[k].weg >= -10 * L) return false;
    return true;
  },

  // Zu zweit: Meldung des fuehrenden Geraets uebernehmen (eingesetzt oder zusaetzlicher Spurwechsel)
  melden: function (r, e) {
    var liste = r.strecke.verkehr, z = r.verkehr[e.i], c = liste && liste[e.i];
    if (!z || !c || r.bergVerkehr) return;
    if (typeof e.s === 'number' && typeof e.r === 'number') {
      z.aktiv = true; z.runde = e.r; z.start = e.s; z.deck = 1; z.plan = c; z.blinker = 0;
      Rennen.Verkehr.spurBei(c, 0, z);
      z.weg = c.w0 + z.runde * r.strecke.laenge + c.v * (r.zeit - z.start);
    } else if (z.aktiv && typeof e.d === 'number') {
      Rennen.Verkehr.spurBei(z.plan, e.d, z);
      Rennen.Verkehr.zeigeWechsel(r.strecke, z, e.d);
    }
  },

  // Zusaetzlicher Spurwechsel fuer das Auto z (Weg d seit dem Einsetzen): Blinker ab jetzt, dann in eine freie Nachbarspur. Danach wird
  // von dort aus neu geplant. Gleiche Regeln wie beim Planen (Spuren frei von harten Hindernissen, Ort erlaubt). Ergebnis: true, wenn er stattfindet.
  zeigeWechsel: function (S, z, d) {
    var P = S.verkehrPlan, Vk = Rennen.Verkehr, c = z.plan, L = S.segLaenge, N = S.teile.length, X = Vk.SPUREN;
    var k = X.indexOf(z.x), m, k2, p, i;
    if (!P || k < 0) return false;
    var bl = Math.ceil(c.blinkerWeg / L), dauer = bl + Math.ceil(c.wechselWeg / L) + 2;
    var jetzt = Math.floor(d / L), a = (c.e + jetzt) % N, b = a + dauer;
    for (m = -1; m <= 1; m += 2) {
      k2 = k + m;
      if (k2 < 0 || k2 > 2 || !P.frei(k, a, b) || !P.frei(k2, a + bl, b) || !P.ortOK((a || N) - 1, (a || N) - 1 + dauer + 5)) continue;
      p = P.plane(b % N, c.v, k2, k2, 0);
      if (!p) continue;
      var ab = (jetzt + dauer) * L, wechsel = [];
      for (i = 0; i < c.wechsel.length && c.wechsel[i].bis <= d; i++) wechsel.push(c.wechsel[i]);
      wechsel.push({ von: d + c.blinkerWeg, bis: d + c.blinkerWeg + c.wechselWeg, x0: X[k], x1: X[k2] });
      for (i = 0; i < p.wechsel.length; i++)
        wechsel.push({ von: p.wechsel[i].von + ab, bis: p.wechsel[i].bis + ab, x0: p.wechsel[i].x0, x1: p.wechsel[i].x1 });
      var neu = { id: c.id, e: c.e, v: c.v, w0: c.w0, laenge: c.laenge, treffer: c.treffer, blinkerWeg: c.blinkerWeg, wechselWeg: c.wechselWeg,
                  xStart: c.xStart, wechsel: wechsel, leben: ab + p.leben * L };
      if (P.passt(neu, c.e, neu.leben) >= 0) continue;
      z.plan = neu;
      Vk.spurBei(z.plan, d, z);
      return true;
    }
    return false;
  }
};
