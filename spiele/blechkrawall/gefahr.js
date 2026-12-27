// Gefahren der Arenen: Welle im Trockendock, Kranmagnet auf dem Schrottplatz, Sturmwelle auf der Mole.
// Reine Regeln in festen Schritten, ohne Zeichnung. Jede Gefahr kündigt sich an und trifft beide gleich.
// Sie kostet nie den letzten Rest Akku: eine Runde gewinnt man nur gegen den anderen Roboter.
// s.gefahr: art, phase ('ruhe' | 'warnung' | 'aktiv'), t (Sekunden in der Phase), x, dir, nr
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const rob = f => BK.ROBOTER[f.art];
  const halb = () => BK.WERTE.arenaBreite / 2;

  function neu(arena) {
    const A = BK.ARENEN[arena];
    return A ? { arena: arena, art: A.gefahr, phase: 'ruhe', t: 0, warte: -1, x: 0, dir: 1, nr: 0, erwischt: [false, false] } : null;
  }

  // Vor jeder Runde: alles ruhig, die erste Gefahr kommt nach der Anlaufzeit
  function ruhe(ge) { ge.phase = 'ruhe'; ge.t = 0; ge.warte = -1; ge.erwischt = [false, false]; }

  // So hoch hängt ein Roboter am Magneten: der Kopf knapp unter der Scheibe
  function hoehe(f) {
    const R = rob(f);
    return Math.max(18, BK.GEFAHREN.magnet.unten - (R.hueft + R.rumpf + R.kopfAbstand + R.kopfR * 2.2));
  }

  function loslassen(f, benommen) { BK.Spezial.unterbrochen(f); f.blind = 0; f.aktion = 'getroffen'; f.t = 0; f.benommen = benommen; f.vy = 0; f.folge = 0; }

  function kosten(f, menge) { f.akku = Math.min(f.akku, Math.max(1, f.akku - menge)); }

  function stoss(s, i, ge, G, dir, melde) {
    const f = s.kaempfer[i];
    if (f.aktion === 'sitzen' || f.aktion === 'aufstehen' || f.aktion === 'umgeworfen') return;
    kosten(f, G.schaden);
    loslassen(f, G.benommen);
    f.decken = false; f.duckt = false; f.puffer = null; f.lauf = 0;
    f.schub = dir * G.weg * BK.WERTE.reibung;
    ge.erwischt[i] = true;
    melde(s, 'nass', i, { x: f.x, y: 40, dir: dir });
  }

  function beginne(s, ge, zufall, melde) {
    const a = s.kaempfer[0], b = s.kaempfer[1];
    ge.phase = 'warnung'; ge.t = 0; ge.nr++; ge.erwischt = [false, false];
    if (ge.art === 'welle') ge.dir = zufall(s) < 0.5 ? 1 : -1;
    else if (ge.art === 'magnet') {
      // dort, wo gerade jemand steht; gerecht verteilt
      const f = zufall(s) < 0.5 ? a : b, r = halb() - 90;
      ge.x = Math.max(-r, Math.min(r, f.x));
    } else ge.dir = halb() + a.x <= halb() - b.x ? 1 : -1;     // schlägt am Rand ein, dem jemand näher ist
    melde(s, 'warnung', 0, { art2: ge.art, dir: ge.dir, x: ge.x });
  }

  function schritt(s, dt, zufall, melde) {
    const ge = s.gefahr, G = BK.GEFAHREN[ge.art], W = BK.WERTE;
    ge.t += dt;
    if (ge.phase === 'ruhe') {
      if (ge.warte < 0) ge.warte = G.pause[0] + zufall(s) * (G.pause[1] - G.pause[0]);
      // kurz vor Schluss der Runde fängt nichts Neues mehr an
      if (ge.t >= ge.warte && s.zeitRest > G.warnung + G.dauer) beginne(s, ge, zufall, melde);
      return;
    }
    if (ge.phase === 'warnung') {
      if (ge.t < G.warnung) return;
      ge.phase = 'aktiv'; ge.t = 0;
      if (ge.art === 'welle') ge.x = -ge.dir * (halb() + 60);
      melde(s, 'gefahr', 0, { art2: ge.art, dir: ge.dir, x: ge.x });
    }
    if (ge.art === 'welle') {
      ge.x += ge.dir * G.tempo * dt;
      for (let i = 0; i < 2; i++) {
        const f = s.kaempfer[i];
        if (!ge.erwischt[i] && Math.abs(f.x - ge.x) < G.breite && f.y < G.hoehe) stoss(s, i, ge, G, ge.dir, melde);
      }
    } else if (ge.art === 'sturm') {
      if (ge.t <= G.schlag) for (let i = 0; i < 2; i++) {
        const f = s.kaempfer[i];
        // dir 1: linker Rand, gespült wird nach rechts zur Mitte
        if (!ge.erwischt[i] && (halb() + f.x * ge.dir) < G.zone) stoss(s, i, ge, G, ge.dir, melde);
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const f = s.kaempfer[i];
        if (f.aktion === 'haengt') {
          f.vx = 0; f.vy = 0; f.schub = 0;
          f.y += (hoehe(f) - f.y) * (1 - BK.Posen.hoch(-9 * dt));
          if (ge.t >= G.halten) { loslassen(f, G.benommen); kosten(f, G.schaden); melde(s, 'faellt', i); }
        } else if (ge.t <= G.greifen && !ge.erwischt[i] && f.aktion !== 'sitzen' && f.aktion !== 'aufstehen' && f.aktion !== 'umgeworfen' && Math.abs(f.x - ge.x) < G.breite) {
          ge.erwischt[i] = true;
          BK.Spezial.unterbrochen(f); f.blind = 0;
          f.aktion = 'haengt'; f.t = 0; f.y = Math.max(f.y, 0.01); f.vx = 0; f.vy = 0; f.schub = 0; f.folge = 0;
          f.decken = false; f.duckt = false; f.puffer = null; f.lauf = 0;
          melde(s, 'gepackt', i);
        }
      }
    }
    if (ge.t >= G.dauer) ruhe(ge);
  }

  // Runde aus: wer noch hängt, fällt herunter
  function ende(s) {
    for (const f of s.kaempfer) if (f.aktion === 'haengt') loslassen(f, BK.GEFAHREN.magnet.benommen);
    ruhe(s.gefahr);
  }

  // Für ki.js: Was tut ein Roboter, der die Gefahr gesehen hat? Rückgabe: { lauf: -1|0|1 (Weltrichtung),
  // sprung: bool, halt: nichts Neues anfangen } oder null. Benutzt nur, was auf dem Bild zu sehen ist.
  function rat(s, f) {
    const ge = s.gefahr, G = BK.GEFAHREN[ge.art], R = rob(f);
    if (ge.art === 'welle') {
      if (ge.phase !== 'aktiv') return null;
      const an = (f.x - ge.x) * ge.dir / G.tempo;              // Sekunden, bis sie da ist
      if (an < -0.03 || an > 0.9) return null;
      const hoch = R.sprung / BK.WERTE.schwerkraft;            // in der Mitte des Sprungs soll sie durchlaufen
      return { lauf: 0, sprung: an <= hoch * 0.95, halt: true };
    }
    if (ge.art === 'magnet') {
      if (ge.phase === 'aktiv' && ge.t > G.greifen) return null;
      const d = f.x - ge.x, r = halb() - 130;
      if (Math.abs(d) > G.breite + 14) return Math.abs(d) < G.breite + 70 ? { lauf: 0, sprung: false, halt: true } : null;
      const seite = d < -4 ? -1 : d > 4 ? 1 : -f.richtung;
      return { lauf: ge.x * seite > r ? -seite : seite, sprung: false, halt: true };
    }
    if (ge.phase === 'aktiv') return null;
    return halb() + f.x * ge.dir < G.zone + 12 ? { lauf: ge.dir, sprung: false, halt: true } : null;
  }

  BK.Gefahr = { neu: neu, ruhe: ruhe, schritt: schritt, ende: ende, rat: rat, hoehe: hoehe };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
