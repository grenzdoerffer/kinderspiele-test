// Sprungaufgaben von "Orca-Sprung": Liste, Reihenfolge und Prüfung. Ohne Oberfläche und ohne Speicher.
// Eine Aufgabe zählt immer für EINEN Sprung mit sauberem Eintauchen. Alles, was in "ziel" steht, muss darin vorkommen:
// vor, rueck = Salti vorwärts/rückwärts, salto = Salti egal welche Richtung, schraube, beides = Schraubensalti,
// ring = Ringe, hoherRing, hoehe = Meter, perfekt = perfekt eintauchen.
// Die Kennungen (erstes Feld) stehen im Speicher und bleiben, die Reihenfolge darf sich ändern.
(function (wurzel) {
  'use strict';
  const T = {
    sauber: 'In der Luft mit Links oder Rechts die Nase nach unten drehen',
    schraube: 'In der Luft: Hoch oder Runter, dann Nase nach unten',
    vor: 'In der Luft: Pfeil in Schwimmrichtung halten',
    rueck: 'In der Luft: Pfeil gegen die Schwimmrichtung halten',
    beides: 'In der Luft: Seite und Hoch zusammen halten',
    ring: 'Unter dem Ring steil nach oben schwimmen',
    schwung: 'Jede saubere Landung gibt mehr Schwung',
    perfekt: 'Die Nase muss ganz genau nach vorn zeigen',
    hoch: 'Violette Ringe hängen weit oben',
    lang: 'Pfeil länger halten, rechtzeitig loslassen'
  };
  const LISTE = [
    ['start', 'Sauber eintauchen', {}, T.sauber],
    ['vor', 'Salto vorwärts', { vor: 1 }, T.vor],
    ['ring', 'Durch einen Ring', { ring: 1 }, T.ring],
    ['schraube', 'Eine Schraube', { schraube: 1 }, T.schraube],
    ['rueck', 'Salto rückwärts', { rueck: 1 }, T.rueck],
    ['schraube2', 'Zwei Schrauben', { schraube: 2 }, T.schraube],
    ['hoehe9', '9 Meter hoch', { hoehe: 9 }, T.schwung],
    ['perfekt', 'Perfekt eintauchen', { perfekt: true }, T.perfekt],
    ['schraube-ring', 'Schraube und ein Ring', { schraube: 1, ring: 1 }, T.ring],
    ['beides', 'Ein Schraubensalto', { beides: 1 }, T.beides],
    ['vor-ring', 'Salto vorwärts und ein Ring', { vor: 1, ring: 1 }, T.ring],
    ['salto-schraube', 'Salto und Schraube in einem Sprung', { salto: 1, schraube: 1 }, T.schwung],
    ['hoehe13', '13 Meter hoch', { hoehe: 13 }, T.schwung],
    ['vor2', 'Doppelsalto vorwärts', { vor: 2 }, T.lang],
    ['rueck-ring', 'Salto rückwärts und ein Ring', { rueck: 1, ring: 1 }, T.rueck],
    ['schraube3', 'Drei Schrauben', { schraube: 3 }, T.schwung],
    ['vor-perfekt', 'Salto vorwärts, perfekt eintauchen', { vor: 1, perfekt: true }, T.perfekt],
    ['hoherring', 'Durch einen hohen Ring', { hoherRing: 1 }, T.hoch],
    ['rueck2', 'Doppelsalto rückwärts', { rueck: 2 }, T.rueck],
    ['beides-ring', 'Schraubensalto und ein Ring', { beides: 1, ring: 1 }, T.beides],
    ['hoehe17', '17 Meter hoch', { hoehe: 17 }, T.schwung],
    ['vor-rueck', 'Salto vorwärts und Salto rückwärts', { vor: 1, rueck: 1 }, T.schwung],
    ['vor2-ring', 'Doppelsalto vorwärts und ein Ring', { vor: 2, ring: 1 }, T.lang],
    ['rueck-perfekt', 'Salto rückwärts, perfekt eintauchen', { rueck: 1, perfekt: true }, T.perfekt],
    ['nordlicht', 'Bis zum Nordlicht, 20 Meter', { hoehe: 20 }, T.schwung],
    ['beides2', 'Doppelter Schraubensalto', { beides: 2 }, T.beides],
    ['vor3', 'Dreifachsalto vorwärts', { vor: 3 }, T.lang],
    ['salto-hoch', 'Salto und ein hoher Ring', { salto: 1, hoherRing: 1 }, T.hoch],
    ['rueck2-ring', 'Doppelsalto rückwärts und ein Ring', { rueck: 2, ring: 1 }, T.rueck],
    ['rueck2-hoch', 'Doppelsalto rückwärts, hoher Ring, perfekt', { rueck: 2, hoherRing: 1, perfekt: true }, T.hoch]
  ].map(function (z, i) { return { id: z[0], nr: i + 1, text: z[1], ziel: z[2], tipp: z[3], punkte: 200 + 20 * i }; });

  // Sind alle geschafft, kommen ohne Ende Meisteraufgaben: die schwereren in neuer Folge, jede zweite "perfekt".
  const SCHWER_AB = 11, TOPF = LISTE.slice(SCHWER_AB);
  function meister(n) {
    const a = TOPF[(n * 7 + 3) % TOPF.length], streng = n % 2 === 1 && !a.ziel.perfekt;
    return {
      id: 'meister', meister: true, nr: LISTE.length + 1 + n, tipp: streng ? T.perfekt : a.tipp, punkte: 800,
      text: a.text + (streng ? ', perfekt' : ''), ziel: streng ? Object.assign({}, a.ziel, { perfekt: true }) : a.ziel
    };
  }

  // Stand eines Spielers: { fertig: { Kennung: 1 }, warte: { Kennung: erfolglose Runden }, meister: Anzahl }
  function stand(roh) {
    const s = roh && typeof roh === 'object' ? roh : {};
    const obj = function (o) { return o && typeof o === 'object' ? Object.assign({}, o) : {}; };
    return { fertig: obj(s.fertig), warte: obj(s.warte), meister: Math.max(0, Math.floor(Number(s.meister)) || 0) };
  }
  const anzahl = function (s) { return LISTE.filter(function (a) { return s.fertig[a.id]; }).length; };

  // Die nächste offene Aufgabe. Klappt eine zwei Runden lang nicht, rückt sie vier Plätze nach hinten,
  // damit niemand festhängt; sie kommt später wieder.
  function naechste(s) {
    let best = null, platz = 1e9;
    LISTE.forEach(function (a, i) {
      if (s.fertig[a.id]) return;
      const p = i + 4 * Math.floor((s.warte[a.id] || 0) / 2);
      if (p < platz) { platz = p; best = a; }
    });
    return best || meister(s.meister);
  }
  function abhaken(s, a) { if (a.meister) s.meister++; else { s.fertig[a.id] = 1; delete s.warte[a.id]; } }
  function nichtGeschafft(s, a) { if (!a.meister) s.warte[a.id] = (s.warte[a.id] || 0) + 1; }

  // j = was in diesem Sprung gelungen ist; ohnePerfekt: noch in der Luft, das Eintauchen steht noch aus
  function erfuellt(a, j, ohnePerfekt) {
    const z = a.ziel;
    return j.vor >= (z.vor || 0) && j.rueck >= (z.rueck || 0) && j.vor + j.rueck >= (z.salto || 0) &&
      j.schraube >= (z.schraube || 0) && j.beides >= (z.beides || 0) && j.ring >= (z.ring || 0) &&
      j.hoherRing >= (z.hoherRing || 0) && j.hoehe >= (z.hoehe || 0) && (ohnePerfekt || !z.perfekt || j.perfekt);
  }

  const Aufgaben = { LISTE: LISTE, stand: stand, anzahl: anzahl, naechste: naechste, abhaken: abhaken, nichtGeschafft: nichtGeschafft, erfuellt: erfuellt, meister: meister };
  if (typeof module !== 'undefined' && module.exports) module.exports = Aufgaben;
  else wurzel.Aufgaben = Aufgaben;
})(this);
