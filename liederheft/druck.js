// Druckansicht: alle Lieder in Heft-Reihenfolge.
(function () {
  var box = document.getElementById('alle');
  LIEDER.forEach(function (l) {
    var a = document.createElement('article');
    a.className = 'lied';
    var h = document.createElement('h2'); h.textContent = l.nr + '. ' + l.titel; a.appendChild(h);
    if (l.von) { var v = document.createElement('p'); v.className = 'von'; v.textContent = 'Text von: ' + l.von; a.appendChild(v); }
    l.strophen.forEach(function (s) {
      var p = document.createElement('p'); p.className = 'strophe';
      s.forEach(function (z) { var sp = document.createElement('span'); sp.textContent = z; p.appendChild(sp); });
      a.appendChild(p);
    });
    box.appendChild(a);
  });
  document.getElementById('drucken').addEventListener('click', function () { window.print(); });
})();
