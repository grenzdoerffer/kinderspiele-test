// Prüfreiter für pferderennen-pruefen.js und hindernisrennen-pruefen.js: lenkt das eigene Pferd mit denselben Knöpfen wie die Spielerin.
// Er sucht sich alle 0,25 s eine Stelle auf der Bahn und hält dann "links" oder "rechts", bis er dort ist.
'use strict';
function lenker(R, st, ich, art) {
  const W = R.WERTE, B = st.strecke;
  let ziel = ich.q, uhr = 0;
  return function (dt) {
    uhr -= dt;
    if (ich.zeit !== null || ich.raus) { R.lenken(st, 0); return; }
    if (uhr <= 0) {
      uhr = 0.25;
      const imBogen = B.stellen.some((b) => ich.x > b[0] - 90 && ich.x < b[1] - 15), schnell = ich.gas && !ich.leer ? 16.4 : 14;
      let beste = 1e9;
      for (let d = -6; d <= 6; d += 0.5) {
        const q = ich.q + d;
        if (q < W.rand || q > W.breite - W.rand) continue;
        let k = Math.abs(d) * 0.15 + (Math.abs(q - ziel) > 0.6 ? 0.2 : 0);
        if (imBogen && art !== 'wild') k += R.vonInnen(st, q) * 0.35;
        for (const o of st.pferde) {
          if (o === ich || o.raus || o.halt > 0) continue;
          const dx = o.x - ich.x, dq = Math.abs(o.q - q);
          if (Math.abs(dx) < W.mindest + 0.6) { if (dq < 1.3) k += 20; if ((o.q - ich.q) * d > 0 && Math.abs(o.q - ich.q) < Math.abs(d)) k += 20; }
          else if (dx > 0 && dx < 14 && dq < 1.3) {
            if (o.v < schnell - 0.1 && dx < 9) k += (14 - dx) * 0.3;
            else if (art === 'profi' && dq < 0.9 && dx < W.windWeit) k -= 1.6;
          }
        }
        if (k < beste) { beste = k; ziel = q; }
      }
    }
    const weg = ziel - ich.q, halt = Math.abs(ich.vq) * ich.vq / (2 * W.lenkZug);
    R.lenken(st, Math.abs(weg) < 0.2 ? 0 : weg - halt > 0.05 ? 1 : weg - halt < -0.05 ? -1 : 0);
  };
}
module.exports = { lenker };
