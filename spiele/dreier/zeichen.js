// Sonne und Mond als Vektorzeichnung (SVG-Text), auch für die Kachel. Verläufe stehen einmal in VERLAEUFE.
(function (wurzel) {
  'use strict';
  const strahlen = Array.from({ length: 10 }, (_, i) =>
    '<path d="M42 24 Q50 -2 58 24 Z" transform="rotate(' + i * 36 + ' 50 50)"/>').join('');
  const gesicht = (x, y, farbe, backe) =>
    '<g fill="' + farbe + '"><ellipse cx="' + (x - 9) + '" cy="' + y + '" rx="2.9" ry="3.9"/><ellipse cx="' + (x + 9) + '" cy="' + y + '" rx="2.9" ry="3.9"/></g>' +
    '<path d="M' + (x - 6) + ' ' + (y + 8) + ' q6 6.5 12 0" fill="none" stroke="' + farbe + '" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g fill="' + backe + '"><circle cx="' + (x - 15) + '" cy="' + (y + 7) + '" r="3.4"/><circle cx="' + (x + 15) + '" cy="' + (y + 7) + '" r="3.4"/></g>';
  wurzel.Zeichen = {
    VERLAEUFE: '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<radialGradient id="v-sonne" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffe98a"/><stop offset=".6" stop-color="#ffc21f"/><stop offset="1" stop-color="#ff9d0a"/></radialGradient>' +
      '<radialGradient id="v-mond" cx=".25" cy=".25" r=".95"><stop offset="0" stop-color="#8fa8ff"/><stop offset=".55" stop-color="#5570ea"/><stop offset="1" stop-color="#3448b8"/></radialGradient>' +
      '</defs></svg>',
    sonne: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#f47c12">' + strahlen + '</g>' +
      '<circle cx="50" cy="50" r="29" fill="url(#v-sonne)"/>' + gesicht(50, 47, '#7a3a05', 'rgba(244,90,40,.45)') + '</svg>',
    mond: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M62 9 A42 42 0 1 0 91 67 A35 35 0 0 1 62 9 Z" fill="url(#v-mond)"/>' +
      '<path d="M77 24 l3.4 7 7.7 1 -5.6 5.3 1.4 7.6 -6.9 -3.7 -6.9 3.7 1.4 -7.6 -5.6 -5.3 7.7 -1 Z" fill="#5570ea"/>' +
      gesicht(35, 53, '#fff', 'rgba(255,170,215,.6)') + '</svg>'
  };
})(this);
