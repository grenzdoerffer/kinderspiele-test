// Gegner passen sich an: Jeder Stellplatz der Garage hat ein Niveau (0 bis 10).
// - regeln(n) baut daraus die Werte fuer ein Rennen (Tempo, Fehler, Sicht der Gegner, Hindernisse).
// - bewerten(r) macht aus Platz und Zeitabstand am Ziel eine Zahl rho.
// - nachRennen(n, rho) gibt das neue Niveau fuer das naechste Rennen. Nur dort wird angepasst.
// Alle Zahlen stehen in schwierigkeit.js (Block "niveau").

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Niveau = {

  begrenze: function (n) {
    var N = Rennen.Schwierigkeit.niveau;
    if (typeof n !== 'number' || isNaN(n)) return N.start;
    return Math.max(N.min, Math.min(N.max, n));
  },

  // Wert zwischen a (Niveau 0) und b (Niveau 10)
  zwischen: function (par, n) {
    var N = Rennen.Schwierigkeit.niveau, t = (n - N.min) / (N.max - N.min);
    return par[0] + (par[1] - par[0]) * t;
  },

  // Die Werte fuer ein Rennen bei Niveau n (Kopie von "mittel", dann angepasst)
  regeln: function (n) {
    var S = Rennen.Schwierigkeit, N = S.niveau, V = Rennen.Niveau;
    n = V.begrenze(n);
    var basis = S.stufen.mittel, r = {}, k;
    for (k in basis) if (basis.hasOwnProperty(k)) r[k] = basis[k];
    var tempo = V.zwischen(N.tempo, n), fehl = V.zwischen(N.uebersehen, n);
    // Mittleres Tempo wie bei "mittel", die Gegner breiter gestreut (so springt der Platz weniger stark)
    var mitte = 0, m = basis.gegnerTempo.length;
    for (k = 0; k < m; k++) mitte += basis.gegnerTempo[k] / m;
    r.gegnerTempo = basis.gegnerTempo.map(function (v, i) {
      return Math.min(N.tempoMax, mitte * tempo * (1 + N.streuung * ((m - 1) / 2 - i) / (m - 1)));
    });
    r.gegnerUebersehen = basis.gegnerUebersehen.map(function (v) { return Math.min(0.75, v * fehl); });
    var sicht = Math.min(1, n / N.sichtBis);
    r.gegnerSicht = Math.round(N.sicht[0] + (N.sicht[1] - N.sicht[0]) * sicht);
    var hart = Math.min(1, n / N.hindernisBis);
    r.hindernisseProRunde = Math.round(N.hindernisse[0] + (N.hindernisse[1] - N.hindernisse[0]) * hart);
    r.hartTempoRest = N.hartTempoRest[0] + (N.hartTempoRest[1] - N.hartTempoRest[0]) * hart;
    r.schleuderZeit = N.schleuderZeit[0] + (N.schleuderZeit[1] - N.schleuderZeit[0]) * hart;
    r.niveau = n;
    return r;
  },

  // Werte holen und Hindernisse und Sterne der Strecke dazu neu setzen
  vorbereiten: function (strecke, daten, n) {
    var r = Rennen.Niveau.regeln(n);
    Rennen.Inhalte.setzen(strecke, daten, r);
    return r;
  },

  // Nach dem Zieleinlauf des Spielers (die anderen fahren noch): alle Gegner mit ihrer Zeit, schnellster zuerst: [{ gegner, zeit }].
  // Fertige Gegner zaehlen mit ihrer Zeit, die anderen mit der Zeit, die sie bei ihrem Reisetempo noch brauchen.
  gegnerZeiten: function (r) {
    var T = Rennen.Technik;
    return r.gegner.map(function (g) {
      return { gegner: g, zeit: g.ziel ? g.zielZeit : r.zeit + (r.gesamtWeg - g.weg) / Math.max(T.hoechstTempo * g.vf * 0.97, g.tempo * 0.5) };
    }).sort(function (a, b) { return a.zeit - b.zeit; });
  },

  // Platz und Zeitabstand als eine Zahl: rho, 0 bis 8
  bewerten: function (r) {
    var N = Rennen.Schwierigkeit.niveau, mein = r.ergebnis.zeit;
    var zeiten = Rennen.Niveau.gegnerZeiten(r).map(function (z) { return z.zeit; });
    var k = 0;
    while (k < zeiten.length && zeiten[k] < mein) k++;       // so viele sind schneller
    var u;
    if (k === 0) u = 1 - Math.min(1, (zeiten[0] - mein) / (N.siegSpanne * zeiten[0]));
    else if (k === zeiten.length) u = Math.min(1, (mein - zeiten[k - 1]) / (N.letzterSpanne * zeiten[k - 1]));
    else u = (mein - zeiten[k - 1]) / Math.max(1e-6, zeiten[k] - zeiten[k - 1]);
    return k + Math.max(0, Math.min(1, u));
  },

  // Neues Niveau nach einem beendeten Rennen
  nachRennen: function (n, rho) {
    var N = Rennen.Schwierigkeit.niveau, V = Rennen.Niveau;
    n = V.begrenze(n);
    var f = rho - N.ziel;
    if (Math.abs(f) <= N.toterBereich) return n;
    var aend;
    if (f < 0) aend = Math.min(N.maxHoch, (-f - N.toterBereich) * N.hoch + 0.0);
    else aend = -Math.min(N.maxRunter, (f - N.toterBereich) * N.runter);
    return V.begrenze(n + aend);
  }
};
