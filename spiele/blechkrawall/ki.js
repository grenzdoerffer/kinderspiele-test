// Der selbst spielende Gegner. Er drückt nur dieselben "Knöpfe" wie die Spielerin (links, rechts, hoch,
// runter, Schlag, Tritt, Sprung) und steht unter denselben Regeln. Vom Gegenüber liest er ausschließlich,
// was man sehen kann, und das um seine Reaktionszeit verspätet (spiel.verlauf, siehe logik.js "merke").
// Knopfdrücke, Puffer und Finger bekommt er nie zu sehen. Zufall nur aus spiel.zufall, daher bei jeder
// Bildrate gleich.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  function neu(profil, art) {
    // Eine Stufe kann für einen Roboter einzelne Werte abweichend setzen (profil.bo / profil.kralle)
    const p = Object.assign({}, profil, profil[art]);
    const k = { p: p, stil: Object.assign({}, BK.STIL[art], p.naehe ? { naehe: p.naehe } : null, p.lust >= 0 ? { lust: p.lust } : null) };
    zurueck(k);
    return k;
  }

  // Alles vergessen (neue Runde)
  function zurueck(k) {
    k.ruhe = 0.5; k.denk = 0; k.gehen = 0; k.folge = 0; k.art = 'schlag'; k.gesehen = -1; k.bestraft = -1;
    k.gefahrNr = -1; k.meidet = false; k.spezial = null; k.gesehenSp = -1; k.deckeSp = false;
    k.abwehr = null; k.abwehrBis = 0; k.sprungDa = false; k.wehrt = false; k.weg = 0; k.ducken = 0; k.sprungRichtung = 0;
  }

  function zufall(s) {
    s.zufall = (Math.imul(s.zufall, 1664525) + 1013904223) >>> 0;
    return s.zufall / 4294967296;
  }
  const zwischen = (s, a) => a[0] + zufall(s) * (a[1] - a[0]);

  // So, wie das Gegenüber vor "reaktion" Sekunden aussah
  function sicht(s, i, reaktion) {
    const v = s.verlauf[1 - i];
    if (!v.length) return null;
    const n = v.length - 1 - Math.round(reaktion / BK.WERTE.schritt);
    return v[Math.max(0, n)];
  }

  // Bis zu diesem Abstand trifft der eigene Angriff ungefähr
  const weite = (R, Q, art) => R[art].reichweite + Q.breite * 0.55 - 8;

  function eingabe(s, i, dt) {
    const k = s.ki[i], p = k.p, f = s.kaempfer[i], R = BK.ROBOTER[f.art], art2 = s.kaempfer[1 - i].art, Q = BK.ROBOTER[art2];
    const e = { links: false, rechts: false, hoch: false, runter: false, drueck: [] };
    const g = sicht(s, i, p.reaktion);
    if (!g || f.aktion === 'sitzen') return e;
    const hin = f.richtung > 0 ? 'rechts' : 'links', her = f.richtung > 0 ? 'links' : 'rechts';
    const abstand = Math.abs(g.x - f.x);
    const rand = BK.WERTE.arenaBreite / 2 - R.breite;
    const anDerWand = f.richtung > 0 ? f.x < -rand + 12 : f.x > rand - 12;
    const frei = f.aktion === 'frei';
    const boden = f.y <= 0;
    k.ruhe -= dt; k.denk -= dt; k.weg -= dt; k.ducken -= dt;

    // Gefahr der Arena: erst nach der Reaktionszeit bemerkt, dann einmal entschieden, ob er sie beachtet
    const ge = s.gefahr;
    if (ge && ge.phase !== 'ruhe' && (ge.phase === 'aktiv' || ge.t >= p.reaktion)) {
      if (k.gefahrNr !== ge.nr) { k.gefahrNr = ge.nr; k.meidet = zufall(s) < (p.gefahr >= 0 ? p.gefahr : 0.6); }
      const r = k.meidet ? BK.Gefahr.rat(s, f) : null;
      if (r) {
        k.folge = 0; k.abwehr = null;
        if (r.lauf) e[r.lauf > 0 ? 'rechts' : 'links'] = true;
        if (r.sprung && boden && frei) { e.drueck.push('sprung'); k.sprungRichtung = 0; }
        return e;
      }
    }

    // Spezialangriff des Gegenübers gesehen: einmal entscheiden, ob er deckt
    if (g.aktion === 'spezial' && !g.getroffen) {
      if (g.nr !== k.gesehenSp) { k.gesehenSp = g.nr; k.deckeSp = zufall(s) < (p.spezial ? p.spezial.abwehr : 0.3); }
      if (k.deckeSp) { k.folge = 0; k.abwehr = null; e[her] = true; return e; }
    }
    // Eigene Leiste voll: nach einer Weile den Spezialangriff auslösen
    if (BK.Spezial.bereit(f)) {
      const sp = p.spezial || { warte: [1, 3] };
      if (k.spezial === null) k.spezial = zwischen(s, sp.warte);
      k.spezial -= dt;
      if (k.spezial <= 0 && frei && boden) {
        const passt = abstand < R.spezial.weite * 0.9;
        // "klug": nur wenn das Gegenüber am Boden steht und getroffen werden kann (lange gewartet: dann doch)
        const gut = !sp.klug || k.spezial < -5 || (!g.schutz && g.y <= 0 && g.aktion !== 'spezial' && g.aktion !== 'aufstehen' && g.aktion !== 'sitzen');
        if (passt && gut) { e.drueck.push('spezial'); k.spezial = null; k.folge = 0; return e; }
        if (!passt) { e[hin] = true; if (k.spezial < -1.5) return e; }
      }
    } else k.spezial = null;

    // Das Gegenüber springt heran (Mensch, ab Mittel): einmal je Sprung entscheiden, ob er in den Sprung hineinschlägt
    const oft = !s.ki[1 - i] && !s.duell && BK.STUFEN_KONTER[s.stufe] || 0;
    if (oft) {
      if (g.y <= 0) { if (k.sprungDa && k.landet !== g.nr) k.wehrt = false; k.sprungDa = false; }
      else if (!k.sprungDa) { k.sprungDa = true; k.landet = g.nr; k.wehrt = zufall(s) < oft; }
      if (k.wehrt && !f.decken && f.aktion !== 'getroffen') e.wehrt = true;
      if (k.wehrt && k.sprungDa && frei && boden) {
        k.folge = 0; k.abwehr = null;
        // Er weiß nur, wie es vor seiner Reaktionszeit aussah, und rechnet die Strecke bis jetzt dazu
        if (abstand - Q.tempo * p.reaktion < Math.max(R.schlag.reichweite, Q.tritt.reichweite * 0.8) + Q.breite * 0.5) e.drueck.push('schlag');
        return e;
      }
      if (k.wehrt && f.aktion === 'schlag') return e;
    }

    const angreift = g.aktion === 'schlag' || g.aktion === 'tritt';
    const droht = angreift && !g.getroffen && g.t < g.tHit + BK.WERTE.aktiv;
    // Ein neuer Angriff ist zu sehen: einmal entscheiden, was er damit macht
    if (droht && g.nr !== k.gesehen && abstand < Q[g.aktion].reichweite + R.breite + BK.WERTE.deckWeite) {
      k.gesehen = g.nr;
      const z = zufall(s);
      k.abwehr = z < p.deck ? 'deck' : z < p.deck + p.weich ? (g.aktion === 'schlag' && zufall(s) < 0.5 ? 'duck' : 'sprung') : null;
      k.abwehrBis = s.zeit + Math.max(0.12, g.tHit - g.t) + 0.1;
      if (k.abwehr) k.folge = 0;
    }
    if (k.abwehr) {
      if (s.zeit >= k.abwehrBis || (!droht && s.zeit > k.abwehrBis - 0.08)) k.abwehr = null;
      else if (k.abwehr === 'deck') { e[her] = true; return e; }
      else if (k.abwehr === 'duck') { e.runter = true; return e; }
      else { if (frei && boden) { e.drueck.push('sprung'); e[her] = true; k.abwehr = null; k.sprungRichtung = -1; } return e; }
    }

    // Fehlschlag gesehen und nah genug: sofort bestrafen
    if (angreift && !g.getroffen && g.t > g.tHit && g.nr !== k.bestraft && abstand < weite(R, Q, 'tritt')) {
      k.bestraft = g.nr;
      if (zufall(s) < p.strafe) { k.art = abstand < weite(R, Q, 'schlag') ? 'schlag' : 'tritt'; k.folge = Math.max(1, Math.round(zwischen(s, p.folge))); k.ruhe = 0; }
    }

    // In der Luft: weiter in Sprungrichtung, in Reichweite zuschlagen
    if (!boden) {
      if (k.sprungRichtung > 0) e[hin] = true; else if (k.sprungRichtung < 0) e[her] = true;
      if (frei && k.sprungRichtung > 0 && k.ruhe <= 0 && abstand < weite(R, Q, 'tritt')) {
        e.drueck.push(zufall(s) < 0.5 ? 'tritt' : 'schlag'); k.ruhe = zwischen(s, p.pause);
      }
      return e;
    }

    // Laufende Schlagfolge: nächsten Knopf drücken, sobald es geht
    if (k.folge > 0) {
      const bis = weite(R, Q, k.art) * (1 + (p.ungenau || 0));
      if (abstand > bis) { e[hin] = true; if (abstand > bis + 100) k.folge = 0; return e; }
      if (g.schutz) { k.folge = 0; k.ruhe = zwischen(s, p.pause) * 0.5; return e; }
      if (frei) {
        e.drueck.push(k.art); k.folge--; k.art = 'schlag';
        if (k.folge === 0) {
          k.ruhe = zwischen(s, p.pause);
          if (zufall(s) < p.rueckzug) k.weg = 0.25 + zufall(s) * 0.4;
        }
      }
      return e;
    }

    // Neuen Angriff beginnen. "ungenau" (nur Prüf-Automat): schätzt den Abstand manchmal falsch.
    if (k.ruhe <= 0 && frei) {
      const art = zufall(s) < k.stil.tritt ? 'tritt' : 'schlag';
      if (abstand < weite(R, Q, art) * (1 + (p.ungenau || 0))) {
        k.art = art; k.folge = Math.max(1, Math.floor(p.folge[0] + zufall(s) * (p.folge[1] - p.folge[0] + 1)));
        return e;
      }
    }

    // Bewegen: alle 0,15 s neu überlegen, dazwischen ruhig weiter (kein Zappeln)
    if (k.denk <= 0) {
      k.denk = 0.15;
      // mit "anlauf": in der Pause weiter weg, dann mit Schwung heran
      const soll = weite(R, Q, 'schlag') * k.stil.naehe + (k.ruhe > 0.4 ? (R.anlauf ? 110 : 45) : -6);
      k.gehen = abstand > soll + 14 ? 1 : abstand < soll - 40 ? -1 : 0;
      if (abstand > weite(R, Q, 'schlag') && abstand < weite(R, Q, 'schlag') + 170 && zufall(s) < k.stil.lust * 0.15) {
        e.drueck.push('sprung'); k.sprungRichtung = 1;
        e[hin] = true;
        return e;
      }
    }
    if (p.steht && k.ruhe > 0.2 && abstand < weite(R, Q, 'schlag') + 10) return e;   // Prüf-Automat: steht in den Pausen
    let richtung = e[hin] ? 1 : k.weg > 0 ? -1 : k.gehen;
    // in der Ecke nicht weiter zurück, sondern über das Gegenüber hinweg geht nicht: stehen bleiben
    if (richtung < 0 && anDerWand) richtung = 0;
    if (richtung > 0) e[hin] = true; else if (richtung < 0) e[her] = true;
    return e;
  }

  BK.KI = { neu: neu, zurueck: zurueck, eingabe: eingabe, sicht: sicht };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
