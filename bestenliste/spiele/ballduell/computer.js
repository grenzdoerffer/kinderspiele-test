// Ballduell: der Computergegner, ohne Oberfläche (läuft auch in Node zum Prüfen). Regeln stehen in logik.js.
// Er schätzt nach jedem Schlag, wo der Ball ankommt, und zieht seinen Schläger wie ein Mensch mit begrenztem Tempo dorthin.
(function (wurzel) {
  'use strict';
  const D = typeof module !== 'undefined' && module.exports ? require('./logik.js') : wurzel.Duell;
  // irrt: Streuung seiner Schätzung (Feldhöhe = 100); tempo: höchstes Tempo des Schlägers je Sekunde;
  // stutzt: Sekunden, bis er reagiert; zielt: so weit außen trifft er den Ball mit Absicht (Anteil), klug: weg vom Gegner
  const STAERKE = {
    leicht: { irrt: 13, tempo: 45, stutzt: 0.35, zielt: 0.2, klug: false },
    mittel: { irrt: 7, tempo: 75, stutzt: 0.22, zielt: 0.45, klug: false },
    schwer: { irrt: 4.2, tempo: 120, stutzt: 0.12, zielt: 0.6, klug: true }
  };

  // Höhe, in der ein Ball nach einer Strecke ankommt (prallt oben und unten ab)
  function falte(y) {
    const r = D.WERTE.radius, l = 100 - 2 * r;
    y = (((y - r) % (2 * l)) + 2 * l) % (2 * l);
    return r + (y > l ? 2 * l - y : y);
  }

  function neu(seite, stufe, zufall) {
    const st = STAERKE[stufe], rnd = zufall || Math.random, gegner = D.andere(seite);
    const glocke = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    let ziel = 50, sicht = '', wartet = 0;

    function ueberlege(z) {
      const an = falte(z.ball.y + z.ball.vy * (D.kante(z, seite) - z.ball.x) / z.ball.vx);
      const weit = D.halb(z, seite) + D.WERTE.radius, strecke = Math.abs(D.kante(z, gegner) - D.kante(z, seite));
      let lage = (rnd() * 2 - 1) * st.zielt;
      if (st.klug) {                     // von mehreren Schlägen den, der am weitesten vom Gegner ankommt
        let fern = -1;
        for (let i = 0; i < 4; i++) {
          const l = (rnd() * 2 - 1) * st.zielt, d = Math.abs(falte(an + strecke * Math.tan(l * D.WERTE.winkel * Math.PI / 180)) - z.y[gegner]);
          if (d > fern) { fern = d; lage = l; }
        }
      }
      ziel = an - lage * weit + glocke() * st.irrt * (0.5 + 0.5 * z.groesse);
    }

    // Je Bild einmal aufrufen; dt in Sekunden
    return function (z, dt) {
      const kommt = z.phase === 'flug' && (z.ball.vx < 0) === (seite === 'links');
      if (kommt) {
        const jetzt = z.punkte.links + ':' + z.punkte.rechts + ':' + z.schlaege;
        if (jetzt !== sicht) { sicht = jetzt; wartet = st.stutzt; }
        if (wartet > 0 && (wartet -= dt) <= 0) ueberlege(z);
      } else ziel = 50;
      if (wartet > 0 && kommt) return;
      const weg = ziel - z.y[seite], hoechstens = (kommt ? st.tempo : st.tempo * 0.5) * dt;
      // zum Ende hin weich abbremsen
      const zug = weg * (1 - Math.exp(-dt * 9));
      D.setze(z, seite, z.y[seite] + Math.max(-hoechstens, Math.min(hoechstens, zug)));
    };
  }

  const alles = { STAERKE: STAERKE, neu: neu };
  if (typeof module !== 'undefined' && module.exports) module.exports = alles;
  else wurzel.DuellComputer = alles;
})(this);
