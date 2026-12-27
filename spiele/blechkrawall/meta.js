// Liga, Freischalten, Schrauben und Werkstatt: reine Regeln ohne Oberfläche. Gespeichert wird nur auf dem
// Gerät, über den "speicher" { hole(schluessel), setze(schluessel, text) }. Fehlende oder kaputte Werte
// gelten als "noch nichts" und blockieren nie.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  const LOHN = { sieg: 5, niederlage: 2 };
  const KOSTEN = [3, 5, 8];
  // je = Zuwachs je Schritt
  const AUSBAU = {
    kraft:  { name: 'Kraft',  text: 'Schläge treffen härter', je: 0.07 },
    tempo:  { name: 'Tempo',  text: 'Läuft und springt schneller', je: 0.06 },
    panzer: { name: 'Panzer', text: 'Treffer kosten weniger Akku', je: 0.06 },
    akku:   { name: 'Akku',   text: 'Hält länger durch', je: 8 }
  };
  const VON_ANFANG = ['bo', 'kralle'];
  const LIGA = ['bimmel', 'kuppel', 'lux', 'kralle', 'nebelhorn'];
  const ARENEN_REIHE = ['dock', 'schrott', 'mole', 'dock', 'schrott'];

  // Die fünf Kämpfe: wer selbst einer der Gegner ist, trifft an dessen Stelle auf Bo
  const gegner = art => LIGA.map((g, i) => ({ art: g === art ? 'bo' : g, arena: ARENEN_REIHE[i] }));

  // Ausbaustufen { kraft: 0..3, ... } in Faktoren für die Regeln
  function plus(stufen) {
    const n = k => stufen && stufen[k] > 0 ? Math.min(3, stufen[k]) : 0;
    return {
      kraft: 1 + AUSBAU.kraft.je * n('kraft'), tempo: 1 + AUSBAU.tempo.je * n('tempo'),
      panzer: 1 - AUSBAU.panzer.je * n('panzer'), akku: BK.WERTE.akku + AUSBAU.akku.je * n('akku')
    };
  }

  function neu(speicher) {
    const hole = k => { const v = speicher.hole(k); return typeof v === 'string' ? v : ''; };
    const zahl = k => { const v = parseInt(hole(k), 10); return v > 0 && v < 1e6 ? v : 0; };
    const setze = (k, v) => speicher.setze(k, String(v));

    const schrauben = () => zahl('schrauben');
    function lohn(sieg) {
      const n = sieg ? LOHN.sieg : LOHN.niederlage;
      setze('schrauben', schrauben() + n);
      return n;
    }

    function ausbau(art) {
      const t = hole('ausbau.' + art).split(','), o = {};
      Object.keys(AUSBAU).forEach((k, i) => { const v = parseInt(t[i], 10); o[k] = v > 0 ? Math.min(3, v) : 0; });
      return o;
    }
    const preis = (art, was) => { const n = ausbau(art)[was]; return n < 3 ? KOSTEN[n] : null; };
    function kaufe(art, was) {
      const p = preis(art, was);
      if (p === null || schrauben() < p || !frei(art)) return false;
      const a = ausbau(art); a[was]++;
      setze('schrauben', schrauben() - p);
      setze('ausbau.' + art, Object.keys(AUSBAU).map(k => a[k]).join(','));
      return true;
    }

    const farbe = art => { const f = hole('farbe.' + art); return BK.FARBEN && Object.prototype.hasOwnProperty.call(BK.FARBEN, f) ? f : 'original'; };
    const setzeFarbe = (art, f) => setze('farbe.' + art, f);

    // Freigeschaltet: in der Liga besiegt, oder schon früher mit ihm gewonnen
    function frei(art) {
      if (VON_ANFANG.indexOf(art) >= 0) return true;
      if (hole('freigeschaltet').split(',').indexOf(art) >= 0) return true;
      return Object.keys(BK.STUFEN).some(s => zahl('siege.' + art + '.' + s) > 0);
    }
    function schalteFrei(art) {
      if (frei(art)) return false;
      setze('freigeschaltet', hole('freigeschaltet').split(',').filter(Boolean).concat(art).join(','));
      return true;
    }

    // Laufende Liga eines Roboters: "stufe:kampf" (kampf 0..4). Eine auf der früheren ersten Stufe geht auf der heutigen ersten weiter.
    function liga(art) {
      const [s, k] = hole('liga.' + art).split(':'), kampf = parseInt(k, 10), stufe = s === 'leicht' ? 'mittel' : s;
      return Object.prototype.hasOwnProperty.call(BK.STUFEN, stufe) && kampf >= 0 && kampf < 5 ? { stufe: stufe, kampf: kampf } : null;
    }
    const beginne = (art, stufe) => setze('liga.' + art, stufe + ':0');
    const abbrechen = art => setze('liga.' + art, '');

    // Ein Ligakampf ist zu Ende. Niederlage: derselbe Kampf bleibt.
    function ergebnis(art, sieg) {
      const stand = liga(art), aus = { neuFrei: null, geschafft: false };
      if (!stand || !sieg) return aus;
      const wer = gegner(art)[stand.kampf].art;
      if (schalteFrei(wer)) aus.neuFrei = wer;
      if (stand.kampf >= 4) {
        aus.geschafft = true;
        setze('liga.' + art, '');
        setze('ligasieg.' + art + '.' + stand.stufe, zahl('ligasieg.' + art + '.' + stand.stufe) + 1);
      } else setze('liga.' + art, stand.stufe + ':' + (stand.kampf + 1));
      return aus;
    }

    return { schrauben: schrauben, lohn: lohn, ausbau: ausbau, preis: preis, kaufe: kaufe, farbe: farbe, setzeFarbe: setzeFarbe,
      frei: frei, liga: liga, beginne: beginne, abbrechen: abbrechen, ergebnis: ergebnis, ligaSiege: (art, s) => zahl('ligasieg.' + art + '.' + s) };
  }

  BK.Meta = { neu: neu, gegner: gegner, plus: plus, LOHN: LOHN, KOSTEN: KOSTEN, AUSBAU: AUSBAU };
  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
