// Tunnel der Welten ohne eigenes Tunnelfeld (Hochstadt und Winterberge haben ihres in der Landschaft): Form wie der Eistunnel
// (tunnel.js, eistunnel.js), aber Fels, Erde oder Koralle statt Eis. Muss nach den Landschaften und vor bilder.js geladen werden.
// Je Welt: farben, zapfen (haengt an der Decke), kristalle (steht am Rand) und motive (Bilder in den Waenden, beim Anhalten
// mit umschau.js anzuschauen). Bild: bilder/<ordner>/tunnel-<bild>.webp; h: Hoehe, fuss: Hoehe ueber der Fahrbahn.
// Einfahrt: bilder/<ordner>/tunnel-einfahrt.webp, Oeffnung an den Stellen links, rechts, oben (Anteile des Bildes).

(function () {
  var L = window.Rennen.Landschaften;
  function teile(namen) { return namen.map(function (n) { return 'bilder/tunnel/' + n + '.webp'; }); }

  // Oeffnung im Einfahrtsbild je Ordner: links, rechts, oben (Anteile von Breite und Hoehe)
  var OEFFNUNG = { sommerwald: [0.3222, 0.6641, 0.7418], wueste: [0.311, 0.675, 0.6693], unterwasser: [0.2736, 0.7345, 0.797], planet: [0.2831, 0.7163, 0.728], korallenriff: [0.302, 0.6861, 0.6057], 'versunkene-stadt': [0.3021, 0.6972, 0.6385] };

  function hoehle(welt, ordner, zapfen, kristalle, farben, motive, mehr) {
    var o = OEFFNUNG[ordner] || [0, 0, 0], D = {
      form: 'bogen', halb: 1.75, hoch: 2.18, kaempfer: 0.464, freiDavor: 90, sternePruefen: true,
      ordner: ordner, einfahrt: { bild: 'bilder/' + ordner + '/tunnel-einfahrt.webp', links: o[0], rechts: o[1], oben: o[2] },
      zapfen: teile(zapfen), kristalle: kristalle, motive: motive, szeneAlle: 90, farben: farben
    }, k;
    for (k in mehr) D[k] = mehr[k];
    D.szenen = D.gemalt && D.gemalt.halle ? [] : motive.map(function (m) { return 'bilder/' + ordner + (D.gemalt && D.gemalt.aufWand ? '/wand-' : '/tunnel-') + m.bild + '.webp'; });
    L[welt].tunnel = D;
  }

  hoehle('sommerwald', 'sommerwald', ['wurzel1', 'wurzel2'], teile(['leuchtpilze']).concat('bilder/sommerwald/farn.webp'), {
    dunkel: '#24170f', fassade: '#5d7a35', ausfahrt: '#f4ffd8', schein: '255,205,120', fleck: 'rgba(255,220,150,0.07)',
    wand: ['#6b4a30', '#7a5535', '#5f4229', '#85603c', '#70503a', '#664628'],
    decke: ['#553a26', '#5f432b', '#4c3422', '#68492f', '#5a3f31', '#503622'],
    kante: '#3a2616', boden: '#7d6a3c', bogen: ['#ffcf7a', '#fff0c4']
  }, [
    { bild: 'dachs', h: 1.2, fuss: 0, wandHoch: 1.15, streckung: 1.5, name: 'Dachs', text: 'Dachse graben große Baue mit vielen Gängen.' },
    { bild: 'fuchs', h: 1.2, fuss: 0, wandHoch: 1.15, streckung: 1.5, name: 'Kleiner Fuchs', text: 'Im Bau schlafen die kleinen Füchse sicher und warm.' },
    { bild: 'dachse', h: 1.2, fuss: 0, wandHoch: 1.15, streckung: 1.5, name: 'Junge Dachse', text: 'Dachse polstern ihren Bau mit trockenem Laub.' },
    { bild: 'dachs2', h: 1.2, fuss: 0, wandHoch: 1.15, streckung: 1.5, name: 'Dachs', text: 'Dachse kommen meist erst in der Dämmerung heraus.' }
  ], {
    klar: 0.45, szeneAlle: 60, freiDavor: 45,
    einschnitt: { wand: 'bilder/sommerwald/einschnitt-erde.webp', saum: 'bilder/sommerwald/einschnitt-gras.webp', farbe: '#6b4a30', schatten: 'rgba(30,18,10,0.22)', huegel: 0.55 },
    gemalt: { aufWand: true, eingelassen: true, amBoden: { bilder: ['bilder/sommerwald/tunnel-igelnest.webp', 'bilder/sommerwald/tunnel-igelnest2.webp'], alle: 48, hoch: 0.24 }, wand: 'bilder/sommerwald/tunnel-erdwand.webp', kammer: 'bilder/sommerwald/tunnel-wurzelhalle.webp', saeule: 'bilder/sommerwald/tunnel-wurzelsaeule.webp', laenge: 90, kammerLaenge: 118, versatz: 0.37, saeuleQuer: 2.5, grund: ['#5a4028', '#3d2a1a'], licht: 0.62 }
  });

  // Wueste: alte unterirdische Wasserleitung (Mauersteine, Rinne mit Wasser, Lichtschaechte in der Decke, Wurzeln)
  hoehle('wueste', 'wueste', ['wurzel1', 'wurzel2'], teile(['oellampe']), {
    dunkel: '#2c1a14', fassade: '#c99a5c', ausfahrt: '#fff3d2', schein: '255,205,110', fleck: 'rgba(255,235,180,0.12)',
    wasser: '#2f8f95', glanz: '#a9ecdf',
    wand: ['#c0925a', '#cb9f66', '#b58750', '#d4ab72', '#c4975f', '#ae804b'],
    decke: ['#93683f', '#9f7348', '#875e38', '#a97c4f', '#98704a', '#7f5733'],
    kante: '#5e3d24', boden: '#cfa066', bogen: ['#5e3d24', '#dcb780']
  }, [
    { bild: 'katze', h: 2, fuss: 0.15, name: 'Steinkatzen', text: 'Im alten Ägypten waren Katzen sehr beliebt.' },
    { bild: 'kaefer', h: 1.45, fuss: 0.35, name: 'Goldkäfer', text: 'Solche Käfer waren im alten Ägypten Glücksbringer.' },
    { bild: 'kruege', h: 1.7, fuss: 0.15, name: 'Alte Krüge', text: 'In Krügen aus Ton bleibt Wasser schön kühl.' },
    { bild: 'fenneks', h: 1.6, fuss: 0.15, name: 'Wüstenfüchse', text: 'Mit ihren riesigen Ohren hören sie sogar Käfer im Sand.' },
    { bild: 'karawane', h: 1.8, fuss: 0.15, name: 'Kamele', text: 'Kamele können viele Tage ohne Wasser laufen.' }
  ], { klar: 0.45, freiDavor: 45,
    gemalt: { wand: 'bilder/wueste/tunnel-fels.webp', kammer: 'bilder/wueste/tunnel-grabkammer.webp', saeule: 'bilder/wueste/tunnel-saeule.webp', laenge: 90, kammerLaenge: 118, malerei: true, halle: 14, saeuleAlle: 15 },
    einschnitt: { wand: 'bilder/wueste/felswand.webp', farbe: '#b8703a' },
    einfahrt: { bild: 'bilder/wueste/tunnel-felsportal.webp', links: 0.3317, rechts: 0.6683, oben: 0.4187 } });

  hoehle('unterwasser', 'unterwasser', ['algen1'], teile(['leuchtkoralle']), {
    dunkel: '#07254d', fassade: '#2c5c86', ausfahrt: '#d8fbff', schein: '110,235,255', fleck: 'rgba(150,240,255,0.10)',
    wand: ['#1f5f8c', '#27709a', '#2b5a94', '#1f7d99', '#354f92', '#2a6aa6'],
    decke: ['#1c4a7c', '#235589', '#2a4582', '#1d6086', '#313f80', '#20528f'],
    kante: '#0d3560', boden: '#c9bb8c', bogen: ['#5fe0e0', '#d6fbff']
  }, [
    { bild: 'krake', h: 1.8, fuss: 0.2, name: 'Krake', text: 'Kraken haben acht Arme und drei Herzen.' },
    { bild: 'delfine', h: 1.7, fuss: 0.35, name: 'Delfine', text: 'Delfine müssen zum Atmen an die Oberfläche, genau wie wir.' },
    { bild: 'wal', h: 1.8, fuss: 0.3, name: 'Buckelwale', text: 'Buckelwale können lange Lieder singen.' },
    { bild: 'seepferdchen', h: 1.9, fuss: 0.2, name: 'Seepferdchen', text: 'Bei den Seepferdchen bekommt der Vater die Kinder.' },
    { bild: 'anglerfisch', h: 1.7, fuss: 0.3, name: 'Anglerfisch', text: 'In der dunklen Tiefsee lockt er mit seinem Licht andere Fische an.' }
  ]);

  hoehle('planet', 'planet', ['kristall1'], ['bilder/planet/kristallgruppe.webp', 'bilder/planet/kristallhaufen.webp'], {
    dunkel: '#1c1030', fassade: '#6a3530', ausfahrt: '#ffe1c8', schein: '120,240,255', fleck: 'rgba(190,140,255,0.12)',
    wand: ['#5a3350', '#6b3a52', '#4d3160', '#7a4450', '#553a6c', '#643048'],
    decke: ['#3f2a58', '#4a3064', '#382650', '#553466', '#45306e', '#3c2448'],
    kante: '#9a6fe0', boden: '#5a3038', bogen: ['#7ff4ff', '#e3bcff']
  }, [
    { bild: 'sternkarte', h: 1.8, fuss: 0.15, name: 'Sternkarte', text: 'In der Mitte leuchtet eine Sonne. Planeten kreisen um sie herum.' },
    { bild: 'fremde', h: 1.8, fuss: 0.15, name: 'Die Baumeister', text: 'Sie sind erfunden. Haben sie diesen Tunnel gebaut?' },
    { bild: 'lebensbaum', h: 1.8, fuss: 0.15, name: 'Leuchtender Baum', text: 'Dieser Baum ist erfunden. Seine Früchte leuchten im Dunkeln.' },
    { bild: 'sternenschiff', h: 1.8, fuss: 0.15, name: 'Sternenschiff', text: 'Das ist erfunden. Es sieht aus wie ein Rochen aus dem Meer.' },
    { bild: 'sterntiere', h: 1.8, fuss: 0.15, name: 'Tiere von früher', text: 'Auch sie sind erfunden. Welches hättest du gern als Freund?' }
  ], { klar: 0.45, freiDavor: 45, sternePruefen: true,
    // Bauwerk einer fremden Kultur: schwarzer Stein, Kupfer und tuerkises Licht; die runden Reliefs gehoeren zur Wand. In der Mitte eine Halle mit Sternkarte
    gemalt: { wand: 'bilder/planet/tunnel-fremdwand.webp', kammer: 'bilder/planet/tunnel-fremdhalle.webp', aufWand: true, mosaik: { unten: 0.70, hoch: 1.28 }, saeule: 'bilder/planet/tunnel-fremdsaeule.webp', laenge: 99, kammerLaenge: 118, versatz: 0, saeuleQuer: 2.6, saeuleAlle: 17, feinAb: 480, kurveScharf: true, grund: ['#4a4046', '#2b2a4a'], licht: 0.6, glatt: true },
    szeneErste: 30, szeneAlle: 60, szeneGerade: 1.1,
    einschnitt: { wand: 'bilder/planet/fremdmauer.webp', farbe: '#8a4a30', baender: 3 },
    einfahrt: { bild: 'bilder/planet/tunnel-fremdtor.webp', links: 0.3781, rechts: 0.6306, oben: 0.2817, bogen: 'bilder/planet/tunnel-fremdbogen.webp' } });

  hoehle('versunkenestadt', 'versunkene-stadt', ['algen1'], ['bilder/versunkene-stadt/leuchtpflanze.webp', 'bilder/versunkene-stadt/tonkruege.webp'], {
    dunkel: '#071a24', fassade: '#3d5a60', ausfahrt: '#c8fff4', schein: '255,215,130', fleck: 'rgba(150,255,235,0.08)',
    wand: ['#3f6468', '#4a7274', '#38595f', '#547d7a', '#456a74', '#5a7468'],
    decke: ['#2c4a54', '#33545c', '#27434e', '#3a5f62', '#30505e', '#2b4750'],
    kante: '#d0a850', boden: '#46605f', bogen: ['#ffd98a', '#fff3cf']
  }, [
    { bild: 'meereskoenig', h: 2.2, fuss: 0.1, name: 'Meereskönig', text: 'Viele alte Völker erzählten von einem König des Meeres.' },
    { bild: 'mosaik', h: 2, fuss: 0.2, name: 'Mosaik', text: 'Ein Mosaik besteht aus vielen kleinen bunten Steinen.' },
    { bild: 'taucherhelm', h: 1.8, fuss: 0.15, name: 'Taucherhelm', text: 'Früher trugen Taucher schwere Helme aus Metall.' },
    { bild: 'amphoren', h: 1.8, fuss: 0.15, name: 'Alte Krüge', text: 'In solchen Krügen fuhren Wein und Öl über das Meer.' },
    { bild: 'harfe', h: 2.1, fuss: 0.15, name: 'Goldene Harfe', text: 'Sie ist erfunden. Wer hat wohl darauf gespielt?' },
    { bild: 'segler', voll: true, h: 1.8, fuss: 0.15, name: 'Segelschiff', text: 'Früher fuhren Schiffe nur mit Wind und Rudern.' },
    { bild: 'wal', voll: true, h: 1.8, fuss: 0.15, name: 'Walmutter mit Kind', text: 'Ein Walkind bleibt lange dicht bei seiner Mutter.' },
    { bild: 'stadtfrueher', voll: true, h: 1.8, fuss: 0.15, name: 'Die Stadt früher', text: 'Das ist erfunden. So könnte die Stadt früher ausgesehen haben.' }
  ], { galerie: { unten: 0.30, oben: 1.42 }, klar: 0.45, freiDavor: 45,
    // Fliesen, Friese und ein Sternengewoelbe; die Bilder sind Mosaike in der Wand. In der Mitte eine Halle unter einer Glaskuppel mit Blick auf einen Wal
    gemalt: { wand: 'bilder/versunkene-stadt/tunnel-mosaikwand.webp', kammer: 'bilder/versunkene-stadt/tunnel-mosaikkuppel.webp', aufWand: true, mosaik: { unten: 0.70, hoch: 1.28 }, saeule: 'bilder/versunkene-stadt/tempel-saeule.webp', laenge: 100, kammerLaenge: 118, versatz: 0.37, saeuleQuer: 2.6, saeuleAlle: 17, grund: ['#6d8a86', '#2b7f92'], licht: 0.55, glatt: true },
    szeneErste: 30, szeneAlle: 45,
    einschnitt: { wand: 'bilder/versunkene-stadt/marmormauer.webp', farbe: '#93aaa4', schatten: 'rgba(0,30,40,0.22)', huegel: 0, vor: 110, schraeg: 0.04 },
    einfahrt: { bild: 'bilder/versunkene-stadt/tunnel-palast.webp', links: 0.3704, rechts: 0.6170, oben: 0.6746, bogen: 'bilder/versunkene-stadt/tunnel-mosaikbogen.webp' } });

  hoehle('korallenriff', 'korallenriff', ['algen1'], ['bilder/korallenriff/roehrenschwaemme.webp', 'bilder/korallenriff/anemone.webp', 'bilder/korallenriff/geweihkoralle.webp'], {
    dunkel: '#0f4a5c', fassade: '#d98a80', ausfahrt: '#fffbe0', schein: '255,250,200', fleck: 'rgba(255,255,220,0.12)',
    wand: ['#2f9a9c', '#e08a7c', '#3aa9a4', '#d97a94', '#2b8f9f', '#e6a070'],
    decke: ['#26808c', '#2f8f94', '#8a6a9c', '#2a8796', '#a8708e', '#23768a'],
    kante: '#ffe2c4', boden: '#e6cf9f', bogen: ['#ffb9a8', '#fff6e0']
  }, [
    { bild: 'clownfische', h: 1.8, fuss: 0.15, name: 'Clownfische', text: 'Die Anemone brennt auf der Haut. Clownfischen macht das nichts aus.' },
    { bild: 'schildkroeten', h: 1.7, fuss: 0.35, name: 'Meeresschildkröten', text: 'Zum Eierlegen kommen sie an den Strand.' },
    { bild: 'perle', h: 1.8, fuss: 0.1, name: 'Muschel mit Perle', text: 'Eine Perle wächst ganz langsam in der Muschel.' },
    { bild: 'einsiedler', h: 1.6, fuss: 0.12, name: 'Einsiedlerkrebse', text: 'Wird das Schneckenhaus zu klein, sucht der Krebs sich ein größeres.' },
    { bild: 'feuerfisch', h: 1.8, fuss: 0.3, name: 'Feuerfisch', text: 'Schön, aber giftig: Seine Stacheln fasst man nicht an.' }
  ], { klar: 0.45, freiDavor: 45, sternePruefen: true,
    gemalt: { wand: 'bilder/korallenriff/tunnel-fels.webp', kammer: 'bilder/korallenriff/tunnel-raum.webp', saeule: 'bilder/korallenriff/tunnel-saeule.webp', laenge: 90, kammerLaenge: 118, versatz: 0.37, saeuleQuer: 2.6, saeuleAlle: 22, grund: ['#86928e', '#2f7fae'], licht: 0.48 },
    einschnitt: { wand: 'bilder/korallenriff/felswand.webp', farbe: '#6f7a78', schatten: 'rgba(0,40,60,0.22)' },
    einfahrt: { bild: 'bilder/korallenriff/tunnel-felsportal.webp', links: 0.3317, rechts: 0.6683, oben: 0.4187,
      vorbau: { vor: 12, rand: 0.55, kante: 0.4, fels: 'bilder/korallenriff/tunnel-felsportal-stein.webp', schatten: '4,22,36', korallen: [
        ['bilder/korallenriff/faecherkoralle.webp', 0.32, 0.75], ['bilder/korallenriff/geweihkoralle.webp', 0.43, 0.6], ['bilder/korallenriff/anemone.webp', 0.54, 0.5], ['bilder/korallenriff/roehrenschwaemme.webp', 0.63, 0.6, 1],
        ['bilder/korallenriff/roehrenschwaemme.webp', 0.20, 0.55], ['bilder/korallenriff/geweihkoralle.webp', 0.75, 0.75, 1],
        ['bilder/korallenriff/hirnkoralle.webp', 0, 0.55], ['bilder/korallenriff/anemone.webp', 0.02, 0.7], ['bilder/korallenriff/roehrenschwaemme.webp', 1, 0.95, 1], ['bilder/korallenriff/hirnkoralle.webp', 0.98, 0.5]] } } });

  // Hochstadt: gekachelter Tunnel mit Rohren und Leuchtreklame, in der Mitte ein U-Bahnhof. Die Einfahrt steht auf der
  // Hochstrasse, darum hat sie einen Sockel (tunnel.js) und keine Felswaende davor.
  hoehle('hochstadt', 'hochstadt', [], ['bilder/hochstadt/tunnel-lampe.webp'], {
    dunkel: '#0b0d18', fassade: '#2a4a5c', ausfahrt: '#8ff6ff', schein: '120,225,255', fleck: 'rgba(140,230,255,0.08)',
    wand: ['#2f6a68', '#37736f', '#2b625f', '#3f7a75', '#336d69', '#2d6664'], decke: ['#3a3a40', '#42424a', '#36363c', '#46464e', '#3e3e44', '#38383e'],
    kante: '#14202c', boden: '#2a2f42', bogen: ['#8ff6ff', '#e6fdff']
  }, [
    { bild: 'nudeln', h: 1.6, fuss: 0.4, name: 'Nudelsuppe', text: 'In Leuchtröhren glüht Gas, zum Beispiel Neon.' },
    { bild: 'katze', h: 1.6, fuss: 0.4, name: 'Katzenschild', text: 'Reines Neon leuchtet orangerot. Andere Farben brauchen andere Gase.' },
    { bild: 'rakete', h: 1.8, fuss: 0.3, name: 'Rakete', text: 'Glasröhren werden heiß gemacht und dann in Form gebogen.' },
    { bild: 'palme', h: 1.65, fuss: 0.4, name: 'Palme', text: 'Leuchtschilder gibt es seit über hundert Jahren.' },
    { bild: 'eis', h: 1.8, fuss: 0.3, name: 'Eiswaffel', text: 'Die Waffel wird warm gerollt und wird erst beim Abkühlen knusprig.' },
    { bild: 'goldfisch', h: 1.5, fuss: 0.45, name: 'Goldfisch', text: 'Goldfische können viele Jahre alt werden.' },
    { bild: 'schirm', h: 1.7, fuss: 0.35, name: 'Regenschirm', text: 'Auf nassen Straßen spiegeln sich die Lichter der Stadt.' }
  ], { klar: 0.45, sternePruefen: true, sockel: true, szeneErste: 20, szeneAlle: 30,
    ausleger: { aussen: 1.53, unten: 0.86, hoch: 0.68 },            // Leuchtschilder ragen quer in den Tunnel, statt flach an der gewoelbten Wand zu liegen
    gemalt: { wand: 'bilder/hochstadt/tunnel-kacheln.webp', kammer: 'bilder/hochstadt/tunnel-ubahn.webp', saeule: 'bilder/hochstadt/tunnel-saeule.webp', laenge: 71, kammerLaenge: 118, versatz: 0.25, saeuleQuer: 2.45, grund: ['#4d7f7c', '#2c5a5c'], licht: 0.45, glatt: true },
    einfahrt: { bild: 'bilder/hochstadt/tunnel-kachelportal.webp', links: 0.3317, rechts: 0.6683, oben: 0.3588 } });

  // Bergpass: schmaler Strassentunnel, gezeichnet ueber hangtunnel.js; die Wand steht dort, wo auch die Mauer steht (1,07)
  hoehle('bergpass', 'bergpass', [], [], {
    dunkel: '#1d1a20', fassade: '#77726c', ausfahrt: '#f2f8ff', schein: '255,215,140', fleck: 'rgba(255,230,180,0.07)',
    wand: ['#77716a', '#837c73', '#6c6761', '#8d867b', '#736c6c', '#7f7668'],
    decke: ['#5a5552', '#645e5a', '#514d4b', '#6c6660', '#5b5558', '#554f4a'],
    kante: '#474240', boden: '#8d877e', bogen: ['#ffc874', '#fff0cc']
  }, [
    { bild: 'lore', h: 1.35, fuss: 0.2, name: 'Grubenwagen', text: 'Mit solchen Wagen holte man früher Steine aus dem Berg.' },
    { bild: 'murmeltiere', h: 1.35, fuss: 0.2, name: 'Murmeltiere', text: 'Bei Gefahr pfeift eines laut, dann verschwinden alle im Bau.' },
    { bild: 'fledermaeuse', h: 1.2, fuss: 0.4, name: 'Fledermäuse', text: 'Fledermäuse schlafen mit dem Kopf nach unten.' },
    { bild: 'bergkristall', h: 1.4, fuss: 0.15, name: 'Bergkristalle', text: 'Solche Kristalle findet man wirklich in den Alpen.' },
    { bild: 'steinboecke', h: 1.4, fuss: 0.15, name: 'Steinböcke', text: 'Steinböcke klettern an steilen Felsen.' }
  ], { halb: 1.13, hoch: 1.75, kaempfer: 0.5, saum: [[0.2, 0.05], [0.14, 0.06], [0.08, 0.08], [0.03, 0.14]], szeneErste: 30, szeneAlle: 45, einfahrt: { bild: null },
    gemalt: { wand: 'bilder/bergpass/tunnel-fels.webp', aufWand: true, laenge: 70, versatz: 0.37, grund: ['#77716a', '#4d4844'], licht: 0.62 } });
})();
