// Das Fahrzeug des anderen Geräts, ohne Grafik und Netz: Aus etwa 20 Meldungen je Sekunde wird eine ruhige Bewegung.
// Jedes Gerät rechnet nur sein eigenes Fahrzeug. Zwischen zwei Meldungen fährt das andere hier auf der Bahn oder im Flug weiter.
// Zeiten in Millisekunden der gemeinsamen Uhr (die Uhr von Gerät 1).
(function (w) {
  'use strict';
  const S = w.Strecke, MODI = ['bahn', 'luft', 'fall'], VORAUS = 0.6, WERTE = 21;
  const grenze = (v, a, b) => v < a ? a : v > b ? b : v, rund = v => Math.round(v * 1000) / 1000;

  function paket(z, um) {
    return [Math.round(um), MODI.indexOf(z.modus), z.s, z.x, z.h, z.vs, z.vx, z.psi, z.lenk, z.turbo > 0 ? 1 : 0, z.gas ? 1 : 0, z.tempo, z.quer, z.frei ? 1 : 0].concat(z.P, z.V, z.schutz > 0 ? 1 : 0).map(rund);
  }

  function neu(bahn, wagen, x) {
    const q = { art: wagen, modus: 'bahn', s: bahn.start, x: x, h: 0, vs: 0, vx: 0, psi: 0, lenk: 0, turbo: 0, gas: false, tempo: 0, quer: 0, frei: false, schutz: 0, uhr: 0, P: [0, 0, 0], V: [0, 0, 0], f: S.neuerRahmen() };
    const G = bahn.g || 22, off = [0, 0, 0];
    let m = null, da = false;

    // Lage, wie sie nach der letzten Meldung zur Zeit um sein müsste
    function rechne(um) {
      const f = q.f;
      if (m) {
        const a = grenze((um - m[0]) / 1000, 0, VORAUS);
        q.modus = MODI[m[1]]; q.h = m[4]; q.vs = m[5]; q.vx = m[6]; q.psi = m[7]; q.lenk = m[8]; q.turbo = m[9]; q.gas = !!m[10]; q.tempo = m[11]; q.quer = m[12]; q.frei = !!m[13]; q.schutz = m[20];
        q.x = m[3]; q.s = grenze(m[2] + q.vs * a, 2, bahn.laenge - 2);
        S.rahmen(bahn, q.s, f);
        if (q.modus === 'bahn') {
          q.s = grenze(m[2] + q.vs * a / Math.max(0.4, 1 - f.kg * q.x), 2, bahn.laenge - 2);
          S.rahmen(bahn, q.s, f);
          q.x = grenze(q.x + q.vx * a, -f.breite / 2, f.breite / 2);
        } else {
          const g = q.modus === 'fall' ? G * 1.2 : G;
          for (let k = 0; k < 3; k++) { q.V[k] = m[17 + k]; q.P[k] = m[14 + k] + q.V[k] * a; }
          q.P[1] -= g * a * a / 2; q.V[1] -= g * a;
          if (q.frei) {                              // freier Flug: zeigt in Flugrichtung
            const l = Math.hypot(q.V[0], q.V[2]) || 1, n = Math.max(-0.25, q.V[1] / 70), c = Math.sqrt(Math.max(0, 1 - n * n)), tx = q.V[0] / l, tz = q.V[2] / l;
            f.t = [tx * c, n, tz * c]; f.r = [-tz, 0, tx]; f.u = [-tx * n, c, -tz * n];
          }
          return;
        }
      } else S.rahmen(bahn, q.s, f);
      for (let k = 0; k < 3; k++) { q.P[k] = f.p[k] + f.r[k] * q.x + f.u[k] * q.h; q.V[k] = f.t[k] * q.vs + f.r[k] * q.vx; }
    }
    return {
      z: q,
      alter: um => m ? um - m[0] : Infinity,          // so alt ist die letzte Meldung
      empfangen(d, um) {
        if (!Array.isArray(d) || d.length !== WERTE || !d.every(v => typeof v === 'number' && isFinite(v)) || !MODI[d[1]] || (m && d[0] <= m[0])) return false;
        const war = q.P.slice();
        m = d; rechne(um);
        for (let k = 0; k < 3; k++) off[k] = da ? war[k] - q.P[k] : 0;
        if (Math.hypot(off[0], off[1], off[2]) > 14) off[0] = off[1] = off[2] = 0;      // zurück am Kontrollpunkt: springen statt gleiten
        return true;
      },
      schritt(um, dt) {
        rechne(um); q.uhr += dt; da = true;
        const a = Math.exp(-8 * dt);
        for (let k = 0; k < 3; k++) { off[k] *= a; q.P[k] += off[k]; }
        return q;
      },
      verschieben(ms) { if (m) m[0] += ms; }         // nach einer Pause
    };
  }

  // Gemeinsame Uhr: Unterschied zur Uhr von Gerät 1, die schnellste Antwort zählt
  function uhr() {
    let beste = Infinity;
    return { versatz: 0, proben: 0, probe(gesendet, fremd, empfangen) {
      const dauer = empfangen - gesendet;
      if (!(dauer >= 0) || typeof fremd !== 'number' || !isFinite(fremd)) return;
      this.proben++;
      if (dauer <= beste) { beste = dauer; this.versatz = fremd - (gesendet + empfangen) / 2; }
    } };
  }
  w.Gegner = { neu: neu, paket: paket, uhr: uhr };
})(typeof window === 'undefined' ? globalThis : window);
