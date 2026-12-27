// Die Spezialangriffe (Werte je Roboter in daten.js, "spezial"). Ablauf: erst sichtbar Ankündigen (bis tHit),
// dann läuft der Angriff. Er wird genau einmal gewertet, in dem Augenblick, in dem er beim Gegner ankommt:
// drüberspringen (oder bei manchen ducken) lässt ihn vorbeigehen, Decken lässt nur wenig durch.
// Wer ankündigt, wird durch Treffer nicht unterbrochen (er verliert nur Akku), so kommt der Angriff sicher.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const rob = f => BK.ROBOTER[f.art];

  const bereit = f => f.funken >= BK.WERTE.funkenVoll;
  const laeuft = f => f.aktion === 'spezial' && !f.getroffen;
  const unberuehrbar = f => f.schutz > 0 || f.aktion === 'sitzen' || f.aktion === 'aufstehen' || f.aktion === 'umgeworfen' || f.aktion === 'haengt';

  // Ein guter Treffer oder gutes Decken füllt die Funkenleiste (nicht in der Übung)
  function funke(s, i, melde) {
    const f = s.kaempfer[i];
    if (s.modus === 'uebung' || bereit(f)) return;
    f.funken++;
    if (bereit(f)) melde(s, 'spezialBereit', i);
  }

  // So lange dauert es höchstens, bis er beim Gegner angekommen (oder verpufft) ist
  const flugzeit = D => D.art === 'blitz' ? 0 : D.weite / D.tempo;

  function starte(s, i, melde) {
    const f = s.kaempfer[i], D = rob(f).spezial;
    f.aktion = 'spezial'; f.t = 0;
    f.tHit = D.tHit + (i === 1 ? s.spezialPlus || 0 : 0);
    f.tEnde = f.tHit + flugzeit(D) + D.nach;
    f.nr++; f.getroffen = false; f.los = false; f.weit = 0; f.funken = 0;
    f.decken = false; f.duckt = false; f.puffer = null; f.lauf = 0; f.anlauf = 0; f.schwung = false;
    melde(s, 'spezial', i, { art2: f.art });
  }

  // Kommt etwas dazwischen (Arena-Gefahr) bevor er losging, bleibt die Leiste voll
  function unterbrochen(f) {
    if (f.aktion === 'spezial' && !f.los) f.funken = BK.WERTE.funkenVoll;
  }

  function fertig(f) { f.getroffen = true; f.tEnde = f.t + rob(f).spezial.nach; }

  function werte(s, i, h) {
    const W = BK.WERTE, f = s.kaempfer[i], g = s.kaempfer[1 - i], D = rob(f).spezial, Q = rob(g);
    const weg = i === 0 ? 1 : -1;       // [0] steht immer links
    const wo = { x: g.x, y: g.y + Q.hueft + Q.rumpf * 0.5, art2: f.art };
    fertig(f);
    if (unberuehrbar(g) || (D.hoehe && g.y >= D.hoehe) || (D.duckbar && g.duckt)) { h.melde(s, 'spezialDaneben', i, wo); return; }
    const gedeckt = g.decken || g.aktion === 'deckstarre';
    const schaden = D.schaden * (Q.panzer || 1) * (gedeckt ? (Q.deck || W.deckAnteil) : 1) * f.plus.kraft * g.plus.panzer;
    g.akku = Math.max(0, g.akku - schaden);
    if (s.treffer && !gedeckt) s.treffer[i]++;
    if (gedeckt) {
      h.melde(s, 'gedeckt', i, wo);
      h.funke(s, 1 - i);
      g.aktion = 'deckstarre'; g.t = 0;
      g.schub = (D.wirkung === 'ziehen' ? -60 : (D.weg || 60) * 0.5) * W.reibung * weg;
      s.still = 0.05;
    } else {
      h.melde(s, 'spezialTreffer', i, wo);
      s.still = 0.1;
      if (!laeuft(g)) {                 // wer selbst gerade ankündigt, verliert nur Akku
        g.aktion = 'getroffen'; g.t = 0; g.benommen = D.benommen; g.folge = 0; g.blind = 0;
        g.decken = false; g.duckt = false; g.puffer = null; g.lauf = 0;
        if (g.vy > 0) g.vy = 0;
        if (D.wirkung === 'schieben') g.schub = D.weg * W.reibung * weg;
        else if (D.wirkung === 'umwerfen') { g.aktion = 'umgeworfen'; g.schub = D.weg * W.reibung * weg; }
        else if (D.wirkung === 'blenden') g.blind = D.benommen;
        else if (D.wirkung === 'ziehen') {
          const zuweit = Math.max(0, Math.abs(g.x - f.x) - rob(f).breite - Q.breite - 12);
          g.schub = -zuweit * W.reibung * weg;
        } else if (D.wirkung === 'rand') {
          const rand = W.arenaBreite / 2 - Q.breite, bis = Math.max(0, weg > 0 ? rand - g.x : g.x + rand);
          g.schub = (bis * W.reibung + 30) * weg;
        }
      }
    }
    if (s.modus === 'uebung') g.akku = g.plus.akku;
    if (g.akku <= 0) h.leer(s, 1 - i);
  }

  // Nach dem Bewegen, vor dem Arena-Rand: läuft der Angriff, ist er beim Gegner angekommen?
  function schritt(s, dt, h) {
    for (let i = 0; i < 2; i++) {
      const f = s.kaempfer[i], g = s.kaempfer[1 - i];
      if (!laeuft(f) || f.t < f.tHit - 1e-9) continue;
      const D = rob(f).spezial, abstand = Math.abs(g.x - f.x);
      if (!f.los) { f.los = true; h.melde(s, 'spezialLos', i, { art2: f.art, x: f.x }); }
      if (D.art === 'blitz') {
        if (abstand <= D.weite) werte(s, i, h); else { fertig(f); h.melde(s, 'spezialDaneben', i, { art2: f.art }); }
        continue;
      }
      let da;
      if (D.art === 'ramme') {
        f.x += f.richtung * D.tempo * dt; f.weit += D.tempo * dt;
        da = Math.abs(g.x - f.x) <= rob(f).breite + rob(g).breite + 8;
      } else {
        f.weit = rob(f).breite + D.tempo * (f.t - f.tHit);
        da = f.weit >= abstand && abstand <= D.weite;
      }
      if (da) werte(s, i, h);
      else if (f.weit >= D.weite) { fertig(f); h.melde(s, 'spezialDaneben', i, { art2: f.art }); }
    }
  }

  BK.Spezial = { bereit: bereit, laeuft: laeuft, funke: funke, starte: starte, schritt: schritt, unterbrochen: unterbrochen, unberuehrbar: unberuehrbar };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
