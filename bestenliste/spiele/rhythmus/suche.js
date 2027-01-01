// Suche über alle Lieder: nach Name, Komponist oder Genre.
// GENRES: Kennungen der Lieder aus lieder.js; "+gruppe" nimmt eine ganze Gruppe. Ein Lied darf mehrere Genres haben.
// Neue Lieder bitte hier eintragen, sonst findet man sie nur über den Namen.
const GENRES = [
  { id: 'klassik', name: 'Klassik', lieder: '+klavier nachtmusik bergkoenig tell donau cancan radetzky habanera ungarisch5 trepak blumen torero pizzicato fruehling badinerie csardas pomp hummelflug hochzeit beethoven5 danse tritsch vogelfaenger guten-abend' },
  { id: 'oper', name: 'Oper und Ballett', lieder: 'tell cancan habanera torero vogelfaenger blumen trepak schwanensee' },
  { id: 'tanz', name: 'Tanz', lieder: 'menuett menuettg musette walzer15 sarabande donau blumen trepak ungarisch5 tritsch pizzicato csardas choclo habanera cancan badinerie augustin washerwoman swallowtail maggie rockyroad' },
  { id: 'marsch', name: 'Marsch', lieder: 'turca radetzky gladiatoren stars pomp washington hochzeit garryowen brianboru' },
  { id: 'jazz', name: 'Jazz und Gospel', lieder: 'entertainer maple saints swing amazing' },
  { id: 'volkslied', name: 'Volkslied', lieder: '+volkslieder loreley' },
  { id: 'kinder', name: 'Kinderlied', lieder: 'haenschen-klein alle-meine-entchen alle-voegel bruder-jakob kuckuck summ maennlein fuchs hopp sternlein klappert kuckuck-esel vogelhochzeit winter-ade vogel kuchen haeschen kindlein gruen fuesse laterne hansel kuckuckbaum hut augustin row-your-boat old-macdonald london twinkle mary oldman avignon clairlune lou birthday' },
  { id: 'schlaf', name: 'Schlaflied', lieder: 'guten-abend kindlein der-mond sternlein ade abend tooraloo twinkle' },
  { id: 'welt', name: 'Aus aller Welt', lieder: 'jolly-good-fellow birthday row-your-boat old-macdonald my-bonnie mountain auld-lang-syne london twinkle susanna avignon greensleeves sailor lomond range clairlune mary clementine santalucia oldman daisy funiculi lou kalinka choclo' },
  { id: 'irisch', name: 'Irisch', lieder: '+irish' },
  { id: 'weihnachten', name: 'Weihnachten', lieder: '+weihnachten' }
];
// Weitere Wörter, unter denen man ein Lied sucht, vor allem der Komponist (Nachweise in LIZENZEN.md).
const SUCHWORTE = {
  Beethoven: 'ode fuer-elise pathetique mondschein', Mozart: 'turca ahvous nachtmusik vogelfaenger', Bach: 'menuett menuettg praeludium musette jesus badinerie',
  Petzold: 'menuett menuettg', Schumann: 'froehlicher-landmann laendern traeumerei reiter', Chopin: 'regentropfen', Schubert: 'moment brunnen',
  Tschaikowski: 'altfranz schwanensee trepak blumen', Nussknacker: 'trepak blumen', Brahms: 'guten-abend ungarisch5', 'Burgmüller': 'arabesque',
  Satie: 'gymno gnossienne', Debussy: 'clair', Grieg: 'morgen bergkoenig', 'Saint-Saëns': 'schwan danse', 'Karneval der Tiere': 'schwan', 'Dvořák': 'neuewelt',
  Liszt: 'liebestraum', Joplin: 'entertainer maple', Ragtime: 'entertainer maple', Rossini: 'tell', Strauss: 'donau radetzky pizzicato tritsch',
  Offenbach: 'cancan', Bizet: 'habanera torero', Carmen: 'habanera torero', 'Zauberflöte': 'vogelfaenger', Vivaldi: 'fruehling', 'Vier Jahreszeiten': 'fruehling',
  Sousa: 'stars washington', Elgar: 'pomp', Mendelssohn: 'hochzeit', Walzer: 'donau blumen augustin', Polka: 'tritsch pizzicato', Zirkus: 'gladiatoren'
};
const Suche = (function () {
  // Schreibweisen angleichen, damit "Fur Elise", "Fuer Elise" und "Für Elise" dasselbe finden.
  function glatt(text) {
    return text.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’‘´`\u00AD]/g, '').replace(/[aou]e/g, function (z) { return z[0]; }).replace(/ph/g, 'f').replace(/th/g, 't')
      .replace(/c/g, 'k').replace(/y/g, 'i').replace(/([a-z])\1+/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  const genres = {}, texte = {};
  LIEDER.forEach(function (l) { genres[l.id] = []; });
  GENRES.forEach(function (g) {
    g.lieder.split(' ').forEach(function (id) {
      LIEDER.forEach(function (l) { if (id === l.id || id === '+' + l.gruppe) genres[l.id].push(g.id); });
    });
  });
  LIEDER.forEach(function (l) {
    const worte = [l.name];
    GENRES.forEach(function (g) { if (genres[l.id].indexOf(g.id) >= 0) worte.push(g.name); });
    Object.keys(SUCHWORTE).forEach(function (w) { if (SUCHWORTE[w].split(' ').indexOf(l.id) >= 0) worte.push(w); });
    texte[l.id] = glatt(worte.join(' '));
  });
  // Jedes eingetippte Wort muss vorkommen: am Wortanfang, ab drei Buchstaben auch mitten im Wort.
  function passt(l, eingabe, genre) {
    if (genre && genres[l.id].indexOf(genre) < 0) return false;
    const frage = glatt(eingabe), text = texte[l.id];
    if (!frage) return !eingabe.trim();
    const eng = frage.replace(/ /g, '');
    if (eng.length > 3 && glatt(l.name).replace(/ /g, '').indexOf(eng) >= 0) return true;
    return frage.split(' ').every(function (w) { return (' ' + text).indexOf(' ' + w) >= 0 || (w.length > 2 && text.indexOf(w) >= 0); });
  }
  // Reihenfolge der Treffer: nach dem Alphabet
  const platz = {};
  LIEDER.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); }).forEach(function (l, i) { platz[l.id] = i; });
  return { passt: passt, genres: genres, platz: platz };
})();
