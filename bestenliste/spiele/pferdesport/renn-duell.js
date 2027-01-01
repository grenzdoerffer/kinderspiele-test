// Galopprennen und Hindernisrennen zu zweit, Rechenteil: Beide Geräte rechnen dasselbe Rennen aus Stufe, Saat und den Eingaben beider
// Reiterinnen (renn-logik.js rechnet überall gleich). Verschickt werden nur Eingaben mit der Nummer ihres Rechenschritts.
// Die eigene Eingabe wirkt sofort. Trifft eine fremde etwas später ein, wird ab dem letzten gemeinsamen Stand neu
// gerechnet und der kleine Unterschied im Bild weich ausgeglichen. Kein Netz, keine Oberfläche.
//   sicher: Stand, für den alle Eingaben bekannt sind (auf beiden Geräten gleich)
//   schau:  Stand für das Bild, dem sicheren Stand etwas voraus
(function (wurzel) {
  'use strict';
  const R = typeof module !== 'undefined' && module.exports ? require('./renn-logik.js') : wurzel.Renn;
  const GAS_AUS = 0, GAS_AN = 1, LINKS = 2, RECHTS = 3, SPRUNG = 4, GERADE = 5;   // links, rechts: gelenkt wird, bis GERADE kommt
  const ganz = function (n) { return typeof n === 'number' && n >= 0 && n < 1e6 && Math.floor(n) === n; };

  function neu(stufe, saat, ich, huerden, bahn) {
    const er = 1 - ich;
    const eingaben = [[], []];               // je Reiterin: [Schritt, Art], nach Schritten geordnet
    let sicher = R.neu(stufe, saat, 2, ich, huerden, bahn), sTick = 0, sZeiger = [0, 0];
    let schau = R.kopie(sicher), tick = 0, zeiger = [0, 0];
    let fremdBis = 0;                        // für alle Schritte davor sind die fremden Eingaben vollständig
    let bestaetigt = 0;                      // so viele eigene Eingaben hat das andere Gerät
    let nachrechnen = false, weg = false, wegAb = 0, spruenge = 0;
    const versatz = schau.pferde.map(function () { return { x: 0, l: 0 }; });

    // Rechnet st von Schritt "von" bis "bis"; z zählt mit, welche Eingaben schon verbraucht sind.
    function rechne(st, von, bis, z) {
      for (let t = von; t < bis; t++) {
        for (let nr = 0; nr < 2; nr++) {
          const l = eingaben[nr];
          while (z[nr] < l.length && l[z[nr]][0] <= t) {
            const art = l[z[nr]++][1];
            if (art === GAS_AUS || art === GAS_AN) R.gas(st, art === GAS_AN, nr);
            else if (art === SPRUNG) R.springen(st, nr);
            else R.lenken(st, art === LINKS ? -1 : art === RECHTS ? 1 : 0, nr);
          }
          if (weg && nr === er && t >= wegAb) { const h = R.naechste(st, st.pferde[er]); if (h && h.rest < 0.4) R.springen(st, er); }     // ohne Reiterin springt es von selbst
        }
        R.schritt(st);
      }
    }

    const d = {
      versatz: versatz,
      schau: function () { return schau; },
      sicher: function () { return sicher; },
      tick: function () { return tick; },
      spruenge: function () { return spruenge; },
      weg: function () { return weg; },
      eingabe: function (art) { eingaben[ich].push([tick, art]); },

      // Bis zu diesem Rechenschritt weiterrechnen (nie zurück). dt: Sekunden seit dem letzten Bild
      vor: function (bis, dt) {
        const gemeinsam = Math.min(fremdBis, tick);
        if (gemeinsam > sTick) { rechne(sicher, sTick, gemeinsam, sZeiger); sicher.ereignisse.length = 0; sTick = gemeinsam; }
        versatz.forEach(function (v) {
          const f = Math.exp(-9 * dt);
          v.x = Math.abs(v.x) < 0.002 ? 0 : v.x * f;
          v.l = Math.abs(v.l) < 0.002 ? 0 : v.l * f;
        });
        if (nachrechnen) {
          nachrechnen = false;
          const alt = schau;
          schau = R.kopie(sicher); zeiger = sZeiger.slice();
          rechne(schau, sTick, tick, zeiger);
          schau.ereignisse = alt.ereignisse;
          schau.pferde.forEach(function (p, i) {
            const dx = alt.pferde[i].x - p.x, dl = R.lage(alt.pferde[i]) - R.lage(p);
            versatz[i].x += dx; versatz[i].l += dl;
            if (Math.abs(dx) > 0.5) spruenge++;
          });
        }
        if (bis > tick) { rechne(schau, tick, bis, zeiger); tick = bis; }
        return schau;
      },

      // Alles, was das andere Gerät noch nicht bestätigt hat. Geht ein Paket verloren, steht es im nächsten wieder.
      paket: function () { return { t: tick, n: bestaetigt, e: eingaben[ich].slice(bestaetigt), q: eingaben[er].length }; },
      // Gibt false zurück, wenn das Paket unbrauchbar ist.
      empfangen: function (p) {
        const l = eingaben[er];
        if (weg || !p || !ganz(p.t) || !ganz(p.n) || !ganz(p.q) || !Array.isArray(p.e) || p.n > l.length || p.q > eingaben[ich].length) return false;
        const neue = p.e.slice(l.length - p.n);
        let zuletzt = fremdBis;
        for (let i = 0; i < neue.length; i++) {
          const e = neue[i];
          if (!Array.isArray(e) || !ganz(e[0]) || !ganz(e[1]) || e[1] > GERADE || e[0] < zuletzt || e[0] > p.t) return false;
          zuletzt = e[0];
        }
        neue.forEach(function (e) { l.push([e[0], e[1]]); if (e[0] < tick) nachrechnen = true; });
        fremdBis = Math.max(fremdBis, p.t);
        bestaetigt = Math.max(bestaetigt, p.q);
        return true;
      },
      // Das andere Gerät ist weg: sein Pferd läuft ruhig allein weiter.
      allein: function () {
        if (weg) return;
        weg = true; wegAb = fremdBis;
        eingaben[er].push([fremdBis, GAS_AUS], [fremdBis, GERADE]);
        if (fremdBis < tick) nachrechnen = true;
        fremdBis = Infinity;
      },
      // Steht das Ergebnis der beiden Reiterinnen (im Ziel oder ausgeschieden) auf beiden Geräten fest?
      entschieden: function () { const da = function (p) { return p.zeit !== null || !!p.raus; }; return da(sicher.pferde[ich]) && (weg || da(sicher.pferde[er])); },
      // Endstand vom gemeinsamen Stand aus; die Nachzügler werden zu Ende gerechnet.
      endstand: function () {
        const st = R.kopie(sicher), z = sZeiger.slice();
        for (let t = sTick; !st.ende; t++) rechne(st, t, t + 1, z);
        st.ereignisse.length = 0;
        return st;
      }
    };
    return d;
  }

  // Gemeinsame Uhr: Gerät 1 wird gefragt, wie spät es ist. Die schnellste Antwort ist die genaueste.
  function uhr() {
    let beste = Infinity;
    return {
      versatz: 0, proben: 0,
      probe: function (gesendet, fremd, empfangen) {
        const dauer = empfangen - gesendet;
        if (!(dauer >= 0) || typeof fremd !== 'number' || !isFinite(fremd)) return;
        this.proben++;
        if (dauer <= beste) { beste = dauer; this.versatz = fremd - (gesendet + empfangen) / 2; }
      }
    };
  }

  const Duell = { neu: neu, uhr: uhr, GAS_AUS: GAS_AUS, GAS_AN: GAS_AN, LINKS: LINKS, RECHTS: RECHTS, GERADE: GERADE, SPRUNG: SPRUNG };
  if (typeof module !== 'undefined' && module.exports) module.exports = Duell;
  else wurzel.RennDuell = Duell;
})(this);
