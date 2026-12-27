// Gleichlauf: derselbe Kampf auf zwei Geräten. Beide rechnen alles, und zwar aus denselben Knopfdrücken in
// denselben Schritten. Darum entscheidet jeder Treffer auf beiden Geräten gleich, es gibt nie zwei Meinungen.
// Ein eigener Knopfdruck gilt erst "verzug" Schritte später. Bis dahin ist er beim anderen Gerät angekommen.
// Fehlt etwas vom anderen Gerät, steht der Kampf kurz still, es wird nie geraten.
// Verlorene Nachrichten machen nichts: jede enthält alles, was das andere Gerät noch nicht bestätigt hat.
// Voraussetzung: die Regeln benutzen kein Math.sin, .exp, .hypot usw., weil Browser dort in der letzten Stelle
// abweichen dürfen (siehe posen.js). Als Netz darunter vergleicht Gerät 2 regelmäßig eine Prüfsumme und
// übernimmt bei Abweichung den Stand von Gerät 1.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const DRUECK = { schlag: 16, tritt: 32, sprung: 64, spezial: 128 };
  const PAUSE = 256, WEITER = 512, ALLES = 1023;
  const PRUEFEN = 60;            // Schritte zwischen zwei Prüfsummen
  const MEHR = 240;              // höchstens so viele Schritte in einer Nachricht

  function maske(ein) {
    let m = (ein.links ? 1 : 0) + (ein.rechts ? 2 : 0) + (ein.runter ? 4 : 0) + (ein.hoch ? 8 : 0);
    for (const k of ein.drueck || []) m |= DRUECK[k] || 0;
    return m;
  }
  function eingabe(m) {
    const d = [];
    for (const k in DRUECK) if (m & DRUECK[k]) d.push(k);
    return { links: !!(m & 1), rechts: !!(m & 2), runter: !!(m & 4), hoch: !!(m & 8), drueck: d };
  }

  // Alles, was den Kampf ausmacht, als Text (ohne die Meldungen für Bild und Ton)
  const alsText = s => JSON.stringify(s, (k, v) => k === 'ereignisse' || k === 'rest' ? undefined : v);
  function summe(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  // s: Kampf aus Logik.neuDuell, ich: 0 (links) oder 1 (rechts)
  function neu(s, ich, verzug) {
    const dt = BK.WERTE.schritt;
    const meine = new Array(verzug).fill(0), fern = new Array(verzug).fill(0);
    let tick = 0, rest = 0, bestaetigt = 0, vorrat = verzug, seinVorrat = verzug, wunsch = 0, wunschBei = -1;
    let steht = 0, stockungen = 0, allein = false, abweichung = false, summen = {}, letzte = null, fremde = null;

    function rechne() {
      const m = meine[tick], f = fern[tick], zusammen = m | f;
      if (zusammen & PAUSE) s.pause = true; else if (zusammen & WEITER) s.pause = false;
      if (!s.pause) BK.Logik.schritt(s, eingabe(ich === 0 ? m : f), eingabe(ich === 0 ? f : m));
      tick++;
      if (tick % PRUEFEN === 0) {
        letzte = [tick, summe(alsText(s))];
        summen[tick] = letzte[1];
        delete summen[tick - 20 * PRUEFEN];
        vergleiche();
      }
    }
    function vergleiche() {
      if (fremde && fremde[0] in summen && summen[fremde[0]] !== fremde[1]) abweichung = true;
    }

    // So viele Schritte, wie in "sekunden" passen und wie vom anderen Gerät schon da sind
    function vorruecken(sekunden, ein) {
      if (allein) while (fern.length < tick + 60) fern.push(0);
      vorrat += (fern.length - tick - vorrat) * 0.05;
      // Wer voraus ist, hat weniger Vorrat als der andere und geht ein wenig langsamer, bis es ausgeglichen ist
      const voraus = allein ? 0 : Math.max(0, seinVorrat - vorrat - 1);
      rest += Math.min(sekunden, 0.1) * (1 - Math.min(0.1, voraus * 0.02));
      let n = 0;
      while (rest >= dt - 1e-9) {
        if (tick >= fern.length) {
          if (!steht) stockungen++;
          steht += sekunden; rest = Math.min(rest, dt);
          if (ein.drueck.length > 1) ein.drueck.splice(0, ein.drueck.length - 1);
          return n;
        }
        while (meine.length <= tick + verzug) { if (wunsch) wunschBei = meine.length; meine.push(maske(ein) | wunsch); ein.drueck.length = 0; wunsch = 0; }
        rechne();
        rest -= dt; n++;
      }
      if (n) steht = 0;
      return n;
    }

    // b: erster Schritt in e, q: so weit habe ich deine Knöpfe, r: mein Vorrat, p: Prüfsumme
    function paket() {
      return { b: bestaetigt, e: meine.slice(bestaetigt, bestaetigt + MEHR), q: fern.length, r: Math.round(vorrat * 10) / 10, p: letzte };
    }
    function empfange(m) {
      if (!Number.isInteger(m.b) || !Array.isArray(m.e) || m.b < 0 || m.b > fern.length || fern.length > tick + 5000) return false;
      for (let i = fern.length - m.b; i < m.e.length; i++) {
        if (!Number.isInteger(m.e[i])) return false;
        fern.push(m.e[i] & ALLES);
      }
      if (Number.isInteger(m.q) && m.q > bestaetigt && m.q <= meine.length) bestaetigt = m.q;
      if (Number.isFinite(m.r)) seinVorrat += (m.r - seinVorrat) * 0.2;
      if (Array.isArray(m.p)) { fremde = m.p; vergleiche(); }
      return true;
    }

    // Stand von Gerät 1 übernehmen und bis zum eigenen Schritt noch einmal nachrechnen
    function uebernimm(t, text) {
      const ziel = Math.max(tick, t), meldungen = s.ereignisse, war = s.phase;
      if (!Number.isInteger(t) || t < 0 || t > fern.length) return false;
      while (meine.length < ziel) meine.push(0);
      Object.assign(s, JSON.parse(text));
      s.ereignisse = [];
      tick = t; summen = {}; letzte = null; fremde = null; abweichung = false;
      while (tick < ziel && tick < fern.length) rechne();
      s.ereignisse = meldungen;
      if (s.phase === 'fertig' && war !== 'fertig') meldungen.push({ typ: 'ende', wer: s.sieger, art: s.kaempfer[s.sieger].art });
      return true;
    }

    return {
      vorruecken: vorruecken, paket: paket, empfange: empfange, uebernimm: uebernimm,
      stand: () => ({ t: tick, s: alsText(s) }),
      pause: an => { wunsch = an ? PAUSE : WEITER; },      // hält beide Geräte im selben Schritt an, zu sehen an s.pause
      pauseOffen: () => !!wunsch || tick <= wunschBei,     // der eigene Wunsch ist noch nicht ausgeführt
      allein: () => { allein = true; },                    // das andere Gerät ist weg (nur noch zu Ende jubeln)
      steht: () => steht, stockungen: () => stockungen, abweichung: () => abweichung, tick: () => tick
    };
  }

  // Wie viele Schritte Verzug passen zu diesen gemessenen Laufzeiten (hin und zurück, Millisekunden)?
  function verzugFuer(zeiten) {
    if (!zeiten.length) return 9;
    const z = zeiten.slice().sort((a, b) => a - b), hin = z[Math.floor((z.length - 1) * 0.9)] / 2;
    return Math.max(6, Math.min(14, Math.ceil(hin / 1000 / BK.WERTE.schritt) + 4));
  }

  BK.Gleichlauf = { neu: neu, verzugFuer: verzugFuer, maske: maske, eingabe: eingabe };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
