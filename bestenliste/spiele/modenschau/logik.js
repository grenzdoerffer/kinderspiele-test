// Rechenteil der Modenschau: Mottos, Wünsche, Punkte und Takt. Keine Anzeige, deshalb mit Node prüfbar
// (werkzeuge/modenschau-pruefen.js). MODE(TEILE, FARBEN, SCHMINKE.ARTEN) liefert alle Funktionen.
var MODE = function (TEILE, FARBEN, SCHMINK) {
  'use strict';
  var GRUPPEN = ['frisur', 'kopfschmuck', 'oberteil', 'unterteil', 'kleid', 'schuhe', 'brille', 'kette', 'ohrringe', 'ruecken', 'tasche'];
  var ARTEN = ['lippen', 'lid', 'rouge'];

  // ---------- Farbregeln (auch für "Zufall") ----------
  // Höchstens KRAEFTIG_HOECHSTENS Farbfamilien je Look. Was hier fehlt (Schwarz, Weiß, Creme, Perlweiß,
  // Pastell, Gold, Silber und unauffällige Schminke), passt immer. Neuer Farbname: hier einordnen.
  var KRAEFTIG_HOECHSTENS = 3;
  var FAMILIEN = {
    bunt: ['Bunt'],
    rot: ['Rot', 'Weinrot', 'Bordeaux', 'kirschrot', 'klassikrot'],
    rosa: ['Rosa', 'Pink', 'Pink-Gelb', 'Altrosa', 'Roségold', 'Rosenrot', 'rose', 'pink', 'himbeere'],
    orange: ['Koralle', 'Kupfer', 'Orange', 'Abendrot', 'koralle', 'kupfer', 'pfirsich', 'apricot', 'terrakotta'],
    gelb: ['Gelb', 'Senfgelb', 'Sonnengelb'],
    gruen: ['Grün', 'Dunkelgrün', 'Smaragd', 'Tannengrün', 'Waldgrün', 'Mint', 'smaragd'],
    blau: ['Blau', 'Dunkelblau', 'Hellblau', 'Himmelblau', 'Marine', 'Nachtblau', 'Saphir', 'Petrol', 'Türkis', 'Eisblau', 'nachtblau', 'Jeansblau', 'Meer'],
    lila: ['Violett', 'Beeren', 'Flieder', 'Lavendel', 'Lila', 'pflaume', 'beere'],
    braun: ['Braun', 'Beige', 'Champagner', 'bronze', 'zimt']
  };
  var familie = {};
  Object.keys(FAMILIEN).forEach(function (f) { FAMILIEN[f].forEach(function (n) { familie[n] = f; }); });
  // Diese Haarfarben sind natürlich und zählen nicht als kräftige Farbe.
  var NATUR_HAAR = ['Braun', 'Schwarz', 'Blond', 'Kupfer'];

  function passt(name, benutzt) {
    var f = familie[name];
    return !f || benutzt.indexOf(f) >= 0 || benutzt.length < KRAEFTIG_HOECHSTENS;
  }
  function merken(name, benutzt) {
    var f = familie[name];
    if (f && benutzt.indexOf(f) < 0) benutzt.push(f);
  }

  // ---------- Teile ----------
  var teil = {}, farbe = {}, teilVon = {}; // Datei der Ausführung → Teil, Farbname
  TEILE.forEach(function (t) {
    var e = t[3] || {};
    var T = teil[t[2]] = { gruppe: t[0], name: t[1], datei: t[2], merkmale: String(e.merkmale || '').split(' ').filter(Boolean), art: e.art || '',
      farben: (FARBEN[t[2]] || [['', '', t[2]]]).map(function (f) { return { name: f[0], datei: f[2] }; }) };
    T.farben.forEach(function (f) { teilVon[f.datei] = T; farbe[f.datei] = f.name; });
  });
  function teileVon(g) { return TEILE.filter(function (t) { return t[0] === g; }).map(function (t) { return teil[t[2]]; }); }
  function getragen(z) {
    return GRUPPEN.filter(function (g) { return z[g] && teilVon[z[g]]; }).map(function (g) { return { gruppe: g, datei: z[g], teil: teilVon[z[g]] }; });
  }
  function hat(T, merkmale) { return T.merkmale.some(function (m) { return merkmale.indexOf(m) >= 0; }); }
  function leer() {
    return { frisur: null, oberteil: null, unterteil: null, kleid: null, schuhe: null, kopfschmuck: null, brille: null, kette: null, ohrringe: null, ruecken: null, tasche: null,
      lippen: { farbe: null, staerke: 1 }, lid: { farbe: null, staerke: 1 }, rouge: { farbe: null, staerke: 1 } };
  }

  // ---------- Stufen und Mottos ----------
  // fenster/perfekt: erlaubte Abweichung vom Takt in Sekunden. An den Kennungen hängen die Bestwerte, sie bleiben.
  var STUFEN = {
    mittel: { name: 'Leicht', wuensche: 2, knoepfe: 2, posen: 12, halten: 0, fenster: 0.22, perfekt: 0.11 },
    schwer: { name: 'Mittel', wuensche: 4, knoepfe: 3, posen: 18, halten: 4, fenster: 0.16, perfekt: 0.08 },
    meister: { name: 'Schwer', wuensche: 5, knoepfe: 3, posen: 18, halten: 5, fenster: 0.13, perfekt: 0.065 }
  };
  var MOTTOS = [
    { id: 'winterball', name: 'Winterball', merkmale: ['elegant', 'glitzernd'], farben: ['blau', 'rot', 'schwarz', 'gold', 'weiss'], musik: 'elegant', schmink: ['lippen-kraeftig', 'lippen-rot', 'lid'] },
    { id: 'rockkonzert', name: 'Rockkonzert', merkmale: ['rockig', 'glitzernd'], farben: ['schwarz', 'rot', 'lila'], musik: 'rockig', schmink: ['lippen-kraeftig', 'lid'] },
    { id: 'strandtag', name: 'Strandtag', merkmale: ['sommerlich', 'sportlich'], farben: ['blau', 'gelb', 'rosa', 'weiss'], musik: 'froehlich', schmink: ['lippen-zart', 'rouge'] },
    { id: 'zirkus', name: 'Zirkus', merkmale: ['zirkus', 'glitzernd'], farben: ['rot', 'schwarz', 'blau'], musik: 'froehlich', schmink: ['lippen-kraeftig', 'lippen-rot', 'rouge'] },
    { id: 'weltraum', name: 'Weltraum', merkmale: ['futuristisch', 'glitzernd'], farben: ['blau', 'lila', 'schwarz', 'weiss'], musik: 'rockig', schmink: ['lid', 'lippen-zart'] },
    { id: 'maerchenschloss', name: 'Märchenschloss', merkmale: ['maerchenhaft', 'elegant'], farben: ['rosa', 'lila', 'blau', 'gold'], musik: 'elegant', schmink: ['lippen-zart', 'rouge', 'lid'] },
    { id: 'wilder-westen', name: 'Wilder Westen', merkmale: ['western'], farben: ['braun', 'rot', 'blau'], musik: 'rockig', schmink: ['rouge', 'lippen-zart'] },
    { id: 'schneetag', name: 'Schneetag', merkmale: ['winterlich', 'sportlich'], farben: ['weiss', 'blau', 'rot'], musik: 'elegant', schmink: ['rouge', 'lippen-zart'] },
    { id: 'filmpremiere', name: 'Filmpremiere', merkmale: ['elegant', 'glitzernd'], farben: ['gold', 'schwarz', 'rot'], musik: 'elegant', schmink: ['lippen-rot', 'lippen-kraeftig', 'lid'] },
    { id: 'maskenball', name: 'Maskenball', merkmale: ['geheimnisvoll', 'elegant'], farben: ['lila', 'blau', 'gold', 'schwarz'], musik: 'elegant', schmink: ['lippen-kraeftig', 'lid'] },
    { id: 'unterwasser', name: 'Unterwasserwelt', merkmale: ['maritim', 'glitzernd'], farben: ['blau', 'weiss', 'rosa', 'gold'], musik: 'froehlich', schmink: ['lid', 'lippen-zart'] },
    { id: 'dschungel', name: 'Dschungel', merkmale: ['abenteuerlich', 'sportlich'], farben: ['braun', 'gelb', 'weiss'], musik: 'rockig', schmink: ['rouge', 'lippen-zart'] },
    { id: 'jazzclub', name: 'Jazzclub', merkmale: ['nostalgisch', 'elegant'], farben: ['schwarz', 'gold', 'rot', 'weiss'], musik: 'froehlich', schmink: ['lippen-rot', 'lippen-kraeftig', 'lid'] },
    { id: 'kirschbluete', name: 'Kirschblütenfest', merkmale: ['blumig', 'sommerlich'], farben: ['rosa', 'weiss', 'lila'], musik: 'elegant', schmink: ['lippen-zart', 'rouge'] },
    { id: 'piratenschiff', name: 'Piratenschiff', merkmale: ['abenteuerlich', 'maritim'], farben: ['rot', 'schwarz', 'braun', 'weiss'], musik: 'rockig', schmink: ['lid', 'lippen-kraeftig'] },
    { id: 'geisterschloss', name: 'Geisterschloss', merkmale: ['geheimnisvoll', 'rockig'], farben: ['schwarz', 'lila', 'rot'], musik: 'rockig', schmink: ['lid', 'lippen-kraeftig'] }
  ];
  function motto(id) { return MOTTOS.filter(function (m) { return m.id === id; })[0]; }

  // ---------- Wünsche ----------
  var MERKMALWORT = { elegant: 'Etwas Elegantes', glitzernd: 'Etwas Glitzerndes', rockig: 'Etwas Rockiges', sommerlich: 'Etwas Sommerliches',
    winterlich: 'Etwas Winterliches', maerchenhaft: 'Etwas Märchenhaftes', futuristisch: 'Etwas aus der Zukunft', western: 'Etwas für Cowgirls',
    zirkus: 'Etwas für den Zirkus', sportlich: 'Etwas Sportliches',
    geheimnisvoll: 'Etwas Geheimnisvolles', maritim: 'Etwas vom Meer', abenteuerlich: 'Etwas für Abenteuer', nostalgisch: 'Etwas wie früher', blumig: 'Etwas mit Blumen' };
  // Eindeutige Wunschfarben: [Farbnamen, "-e Schuhe", "Etwas …"]
  var WUNSCHFARBEN = {
    rot: [['Rot', 'Weinrot', 'Bordeaux'], 'Rote', 'Rotes'], rosa: [['Rosa', 'Pink', 'Altrosa', 'Rosenrot'], 'Rosa', 'Rosafarbenes'],
    blau: [['Blau', 'Dunkelblau', 'Hellblau', 'Himmelblau', 'Nachtblau', 'Marine', 'Saphir', 'Jeansblau', 'Eisblau'], 'Blaue', 'Blaues'],
    lila: [['Violett', 'Flieder', 'Lavendel', 'Lila'], 'Lila', 'Lilafarbenes'], schwarz: [['Schwarz'], 'Schwarze', 'Schwarzes'],
    weiss: [['Weiß'], 'Weiße', 'Weißes'], gold: [['Gold'], 'Goldene', 'Goldenes'], braun: [['Braun'], 'Braune', 'Braunes'],
    gelb: [['Gelb', 'Sonnengelb', 'Senfgelb'], 'Gelbe', 'Gelbes']
  };
  var DINGE = { kleid: 'Ein Kleid', hut: 'Ein Hut', muetze: 'Eine Mütze', rock: 'Ein Rock', hose: 'Eine Hose', stiefel: 'Stiefel',
    kopfschmuck: 'Etwas für den Kopf', brille: 'Eine Brille', kette: 'Eine Kette', tasche: 'Eine Tasche',
    ohrringe: 'Ohrringe', maske: 'Eine Maske', schal: 'Etwas um den Hals', fluegel: 'Flügel', umhang: 'Ein Umhang', laterne: 'Eine Laterne' };
  var ZUBEHOER = ['brille', 'kette', 'ohrringe', 'ruecken', 'tasche'];
  var SCHMINKWUNSCH = { 'lippen-kraeftig': 'Kräftiger Lippenstift', 'lippen-zart': 'Zarter Lippenstift', 'lippen-rot': 'Roter Lippenstift', lid: 'Lidschatten', rouge: 'Rouge' };
  var ROTE_LIPPEN = ['kirschrot', 'klassikrot'];

  // Wunsch = Kennung "art:wert[:wo]"
  function wunschText(id) {
    var p = id.split(':');
    if (p[0] === 'merkmal') return MERKMALWORT[p[1]];
    if (p[0] === 'ding') return DINGE[p[1]];
    if (p[0] === 'schmink') return SCHMINKWUNSCH[p[1]];
    if (p[2] === 'schuhe') return WUNSCHFARBEN[p[1]][1] + ' Schuhe';
    return 'Etwas ' + WUNSCHFARBEN[p[1]][2];
  }
  function erfuellt(id, z) {
    var p = id.split(':'), l = getragen(z);
    if (p[0] === 'merkmal') return l.some(function (e) { return e.teil.merkmale.indexOf(p[1]) >= 0; });
    if (p[0] === 'ding') return l.some(function (e) { 
      // "Eine Brille" meint keine Maske, "Eine Kette" keinen Schal, "Eine Tasche" keine Laterne.
      return e.teil.art === p[1] || (e.gruppe === p[1] && !(e.teil.art && ZUBEHOER.indexOf(e.gruppe) >= 0));
    });
    if (p[0] === 'farbe') return l.some(function (e) {
      // "Etwas Rotes" meint Kleidung und Zubehör, nicht die Haare.
      return (p[2] ? e.gruppe === p[2] : e.gruppe !== 'frisur') && WUNSCHFARBEN[p[1]][0].indexOf(farbe[e.datei]) >= 0;
    });
    if (p[1] === 'lid' || p[1] === 'rouge') return !!z[p[1]].farbe;
    if (!z.lippen.farbe) return false;
    if (p[1] === 'lippen-rot') return ROTE_LIPPEN.indexOf(z.lippen.farbe) >= 0;
    return p[1] === 'lippen-kraeftig' ? z.lippen.staerke === 2 : z.lippen.staerke === 0;
  }

  // ---------- Aufgabe ----------
  function wahl(l, zufall) { return l[Math.floor(zufall() * l.length)]; }
  function mischen(l, zufall) {
    l = l.slice();
    for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(zufall() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; }
    return l;
  }

  // Ein Look, der zum Motto passt, vollständig ist und die Farbregeln einhält. Aus ihm werden die Wünsche
  // abgelesen: So sind sie immer gemeinsam erfüllbar.
  function muster(m, zufall) {
    for (var versuch = 0; versuch < 60; versuch++) {
      var z = leer(), benutzt = [];
      var anziehen = function (g) {
        var l = mischen(teileVon(g).filter(function (T) { return hat(T, m.merkmale); }), zufall);
        for (var i = 0; i < l.length; i++) {
          var f = l[i].farben.filter(function (f) { return passt(f.name, benutzt); });
          if (g === 'frisur') f = l[i].farben.filter(function (f) { return NATUR_HAAR.indexOf(f.name) >= 0; });
          if (!f.length) continue;
          var lieb = f.filter(function (x) { return m.farben.some(function (w) { return WUNSCHFARBEN[w][0].indexOf(x.name) >= 0; }); });
          var x = wahl(lieb.length && zufall() < 0.85 ? lieb : f, zufall);
          if (g !== 'frisur') merken(x.name, benutzt);
          z[g] = x.datei;
          return true;
        }
        return false;
      };
      if (!(zufall() < 0.4 && anziehen('kleid'))) {
        if (!(anziehen('oberteil') && anziehen('unterteil'))) { z.oberteil = z.unterteil = null; benutzt = []; if (!anziehen('kleid')) continue; }
      }
      anziehen('schuhe'); anziehen('frisur');
      mischen(['kopfschmuck', 'tasche', 'kette', 'brille', 'ohrringe', 'ruecken'], zufall).forEach(function (g) { if (getragen(z).length < 5 || zufall() < 0.5) anziehen(g); });
      m.schmink.forEach(function (s) {
        var a = s.split('-')[0];
        if (z[a].farbe) return;
        var l = SCHMINK[a].farben.filter(function (f) { return passt(f[0], benutzt) && (s !== 'lippen-rot' || ROTE_LIPPEN.indexOf(f[0]) >= 0); });
        if (!l.length) return;
        z[a] = { farbe: wahl(l, zufall)[0], staerke: s === 'lippen-kraeftig' || s === 'lippen-rot' ? 2 : s === 'lippen-zart' ? 0 : 1 };
        merken(z[a].farbe, benutzt);
      });
      if (z.schuhe && z.frisur && getragen(z).length >= 4 && farbpunkte(z) === 10) return z;
    }
    return null;
  }

  // Alle Wünsche, die der Muster-Look erfüllt und die zum Motto passen, nach Sorten
  function moegliche(m, z) {
    var l = [];
    function dazu(sorte, id) { if (erfuellt(id, z) && !l.some(function (w) { return w.id === id; })) l.push({ sorte: sorte, id: id }); }
    getragen(z).forEach(function (e) {
      e.teil.merkmale.forEach(function (x) { if (m.merkmale.indexOf(x) >= 0) dazu('merkmal', 'merkmal:' + x); });
      if (e.gruppe === 'frisur') return;
      m.farben.forEach(function (f) { dazu('farbe', 'farbe:' + f); if (e.gruppe === 'schuhe') dazu('farbe', 'farbe:' + f + ':schuhe'); });
      if (e.gruppe === 'kleid') dazu('kleidung', 'ding:kleid');
      if (e.teil.art === 'rock' || e.teil.art === 'hose') dazu('kleidung', 'ding:' + e.teil.art);
      if (e.teil.art === 'stiefel') dazu('schuhe', 'ding:stiefel');
      if (e.teil.art === 'hut' || e.teil.art === 'muetze') dazu('kopf', 'ding:' + e.teil.art);
      if (e.gruppe === 'kopfschmuck' && !e.teil.art) dazu('kopf', 'ding:kopfschmuck');
      if (ZUBEHOER.indexOf(e.gruppe) >= 0) dazu('zubehoer', 'ding:' + (e.teil.art || e.gruppe));
    });
    m.schmink.forEach(function (s) { dazu('schmink', 'schmink:' + s); });
    return l;
  }

  // Höchstens ein Wunsch je Sorte (bei "zubehoer" auch nur einer): abwechslungsreich und ohne Doppeltes.
  function aufgabe(mottoId, stufe, zufall) {
    zufall = zufall || Math.random;
    var m = motto(mottoId), n = STUFEN[stufe].wuensche;
    for (var versuch = 0; versuch < 40; versuch++) {
      var z = muster(m, zufall);
      if (!z) continue;
      var l = moegliche(m, z), sorten = mischen(['merkmal', 'farbe', 'kleidung', 'schuhe', 'kopf', 'zubehoer', 'schmink'], zufall), w = [];
      for (var i = 0; i < sorten.length && w.length < n; i++) {
        var k = l.filter(function (x) { return x.sorte === sorten[i]; });
        // "Rote Schuhe" und "Stiefel" betreffen dasselbe Teil und sind zusammen erfüllt, deshalb erlaubt.
        if (k.length) w.push(wahl(k, zufall).id);
      }
      if (w.length === n) return { motto: m.id, stufe: stufe, wuensche: w, muster: z };
    }
    return null;
  }

  // ---------- Punkte ----------
  function mottopunkte(z, mottoId, wuensche) {
    var m = motto(mottoId), l = getragen(z), passend = l.filter(function (e) { return hat(e.teil, m.merkmale); }).length;
    // Volle 4 Punkte: mindestens vier passende Teile und höchstens ein Viertel, das nicht passt. Wahllos
    // Angezogenes (nur etwa ein Drittel passt) bringt fast nichts.
    var teile = l.length ? 4 * Math.min(1, passend / 4) * Math.max(0, Math.min(1, (passend / l.length - 0.25) / 0.5)) : 0;
    var w = wuensche.length ? wuensche.filter(function (x) { return erfuellt(x, z); }).length / wuensche.length : 0;
    // Wünsche zählen voll, wenn auch der Rest zum Motto passt, sonst weniger.
    return Math.max(1, Math.min(10, Math.round(1 + 5 * w * (0.4 + 0.15 * teile) + teile)));
  }
  function familienIm(z) {
    var l = [];
    getragen(z).forEach(function (e) { if (e.gruppe !== 'frisur' || NATUR_HAAR.indexOf(farbe[e.datei]) < 0) merken(farbe[e.datei], l); });
    ARTEN.forEach(function (a) { if (z[a].farbe) merken(z[a].farbe, l); });
    return l;
  }
  function fehlt(z) {
    var l = [];
    if (!z.kleid && !(z.oberteil && z.unterteil)) l.push('kleidung');
    if (!z.schuhe && !z.kleid) l.push('schuhe'); // zum Kleid trägt die Figur immer Schuhe
    if (!z.frisur) l.push('frisur');
    if (!ARTEN.some(function (a) { return z[a].farbe; })) l.push('schminke');
    return l;
  }
  function farbpunkte(z) {
    var f = fehlt(z), n = familienIm(z).length;
    var voll = (f.indexOf('kleidung') < 0 && f.indexOf('schuhe') < 0 ? 1 : 0) + (f.indexOf('frisur') < 0 ? 1 : 0) + (f.indexOf('schminke') < 0 ? 1 : 0);
    // Harmonie zählt erst voll, wenn mindestens vier Teile getragen werden (eine leere Figur hat keine Farbwahl).
    return 1 + voll + Math.round((n <= KRAEFTIG_HOECHSTENS ? 6 : n === 4 ? 2 : 0) * Math.min(1, getragen(z).length / 4));
  }
  // t = { perfekt, gut, daneben, posen }
  function laufpunkte(t) {
    var s = (t.perfekt + 0.85 * t.gut - 0.25 * t.daneben) / t.posen;
    return 1 + Math.round(9 * Math.max(0, Math.min(1, s)));
  }
  function sterne(summe) { return summe >= 27 ? 3 : summe >= 21 ? 2 : summe >= 15 ? 1 : 0; }

  // ---------- Takt ----------
  // Ein Lauf dauert 64 Schläge: 0–10 hereinkommen, 12–54 Posen, ab 54 zurück.
  var BPM = { elegant: 100, froehlich: 108, rockig: 116 };
  var SCHLAEGE = 64, VORN = 10, ERSTE = 12, LETZTE = 53, ZURUECK = 54;
  var VORLAUF = 1.6; // so lange ist ein Ring vor seinem Takt zu sehen
  function ablauf(stufe, stimmung, zufall) {
    zufall = zufall || Math.random;
    var S = STUFEN[stufe], sek = 60 / BPM[stimmung], halte = {}, i;
    var kandidaten = [];
    for (i = 1; i < S.posen; i++) kandidaten.push(i);
    mischen(kandidaten, zufall).slice(0, S.halten).forEach(function (k) { halte[k] = true; });
    // Abstand nach einer Pose: 2 Schläge, nach einer Halte-Pose 3. Was übrig ist, wird zufällig verteilt.
    var luecke = [], summe = 0;
    for (i = 0; i < S.posen - 1; i++) { luecke.push(halte[i] ? 3 : 2); summe += luecke[i]; }
    for (var rest = LETZTE - ERSTE - (halte[S.posen - 1] ? 2 : 0) - summe; rest > 0; rest--) {
      var k = 0;
      luecke.forEach(function (x, j) { if (x - (halte[j] ? 1 : 0) < luecke[k] - (halte[k] ? 1 : 0) || (x - (halte[j] ? 1 : 0) === luecke[k] - (halte[k] ? 1 : 0) && zufall() < 0.4)) k = j; });
      luecke[k]++;
    }
    var posen = [], b = ERSTE, letzte = [];
    for (i = 0; i < S.posen; i++) {
      var spur;
      do { spur = Math.floor(zufall() * S.knoepfe); } while (S.knoepfe > 1 && letzte[0] === spur && letzte[1] === spur);
      letzte = [spur, letzte[0]];
      posen.push({ schlag: b, zeit: b * sek, spur: spur, halten: halte[i] ? 2 * sek : 0 });
      b += luecke[i] || 0;
    }
    return { bpm: BPM[stimmung], sek: sek, dauer: SCHLAEGE * sek, vorn: VORN * sek, zurueck: ZURUECK * sek, schlaege: SCHLAEGE, posen: posen };
  }

  // Wertet Tippen, Halten und Loslassen; Zeiten in Sekunden ab Beginn des Laufs.
  function Laufsteg(plan, stufe) {
    var S = STUFEN[stufe], stand = { perfekt: 0, gut: 0, daneben: 0, verpasst: 0, posen: plan.posen.length };
    plan.posen.forEach(function (p) { p.zustand = 'offen'; p.wert = null; });
    function fertig(p, wert, melden) {
      p.zustand = 'fertig'; p.wert = wert;
      stand[wert || 'verpasst']++;
      if (melden) melden.push({ pose: p, wert: wert });
    }
    return {
      stand: stand,
      tippen: function (spur, t) {
        var beste = null, ab = 9;
        plan.posen.forEach(function (p) {
          var d = Math.abs(t - p.zeit);
          if (p.spur === spur && p.zustand === 'offen' && d <= S.fenster + 1e-9 && d < ab) { beste = p; ab = d; }
        });
        if (!beste) { stand.daneben++; return null; }
        var wert = ab <= S.perfekt + 1e-9 ? 'perfekt' : 'gut';
        if (beste.halten) { beste.zustand = 'haelt'; beste.wert = wert; } else fertig(beste, wert);
        return { pose: beste, wert: wert };
      },
      loslassen: function (spur, t) {
        var l = [];
        plan.posen.forEach(function (p) {
          if (p.spur === spur && p.zustand === 'haelt') fertig(p, t >= p.zeit + p.halten - 0.3 ? p.wert : null, l);
        });
        return l;
      },
      ticken: function (t) {
        var l = [];
        plan.posen.forEach(function (p) {
          if (p.zustand === 'offen' && t > p.zeit + S.fenster) fertig(p, null, l);
          else if (p.zustand === 'haelt' && t >= p.zeit + p.halten) fertig(p, p.wert, l);
        });
        return l;
      }
    };
  }

  return { GRUPPEN: GRUPPEN, ARTEN: ARTEN, STUFEN: STUFEN, MOTTOS: MOTTOS, BPM: BPM, VORLAUF: VORLAUF, NATUR_HAAR: NATUR_HAAR,
    passt: passt, merken: merken, leer: leer, motto: motto, getragen: getragen, teile: teil, teilVon: teilVon, farbe: farbe,
    wunschText: wunschText, erfuellt: erfuellt, aufgabe: aufgabe, mottopunkte: mottopunkte, farbpunkte: farbpunkte,
    familienIm: familienIm, fehlt: fehlt, laufpunkte: laufpunkte, sterne: sterne, ablauf: ablauf, Laufsteg: Laufsteg };
};
