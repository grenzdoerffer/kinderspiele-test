// Verläufe echter Rennbahnen fürs Galopprennen, verkleinert auf 1200 m.
// Die Zahlen in dieser Datei sind aus OpenStreetMap abgeleitet: © OpenStreetMap-Mitwirkende, https://www.openstreetmap.org/copyright
// Nur diese Datei steht deshalb unter der Open Database License (ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/).
// Quelle ist im Spiel sichtbar zu nennen. Namen, Logos und Pläne der Rennbahnen werden nicht benutzt.
// k: Krümmung alle 10 m ab x = -120, in 1/100000 m (negativ = links). stellen: Bögen [Anfang, Ende, 1 rechts oder -1 links].
(function (wurzel) {
  'use strict';
  const BAHNEN = {
    // Weg 158859049, Mittellinie der Bahn, die letzten 2420 m bis zum Ziel, Maßstab 1200 : 2420
    huegel: { id: 'huegel', drehung: -1, vorteil: 0.68, stellen: [[150, 220, 1], [430, 920, -1]], von: -120, abstand: 10, k: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -125, -229, -224, -179, -106, 0, 0, 97,
      119, 125, 123, 122, 135, 166, 222, 305, 406, 501, 558, 552, 481, 370, 256, 165, 106, 72, 0, 0,
      0, 0, -66, -102, -139, -169, -189, -196, -190, -173, -153, -137, -135, -152, -190, -249, -326, -414, -497, -556,
      -577, -557, -508, -451, -407, -391, -412, -483, -598, -733, -852, -915, -903, -839, -771, -732, -730, -742, -735, -692,
      -614, -514, -413, -328, -271, -253, -273, -326, -411, -528, -672, -823, -956, -1051, -1091, -1087, -1070, -1070, -1084, -1077,
      -1007, -859, -656, -444, -267, -143, -69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 60, 69,
      0, 0, 0, 0, 0, 0, 0, 0, 0] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = BAHNEN;
  else wurzel.RennBahnen = BAHNEN;
})(this);
