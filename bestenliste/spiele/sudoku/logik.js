'use strict';

// Die Kennungen hängen an den Bestzeiten und bleiben. Nur die Namen sind aufgerückt, als das alte Leicht (4×4) wegfiel.
var STUFEN = {
  mittel:  { name: 'Leicht', groesse: 6, kastenHoehe: 2, kastenBreite: 3, vorgaben: 18 },
  schwer:  { name: 'Mittel', groesse: 9, kastenHoehe: 3, kastenBreite: 3, vorgaben: 36 },
  meister: { name: 'Schwer', groesse: 9, kastenHoehe: 3, kastenBreite: 3, vorgaben: 28 }
};

function gruppen(stufe) {
  var n = stufe.groesse, h = stufe.kastenHoehe, b = stufe.kastenBreite;
  var g = [];
  for (var i = 0; i < n; i++) {
    var zeile = [], spalte = [], kasten = [];
    for (var k = 0; k < n; k++) {
      zeile.push(i * n + k);
      spalte.push(k * n + i);
      var z = Math.floor(i / h) * h + Math.floor(k / b);
      var s = (i % h) * b + (k % b);
      kasten.push(z * n + s);
    }
    g.push(zeile, spalte, kasten);
  }
  return g;
}

function konflikteMit(feld, n, h, b) {
  var g = [];
  for (var i = 0; i < n; i++) {
    var zeile = [], spalte = [], kasten = [];
    for (var k = 0; k < n; k++) {
      zeile.push(i * n + k);
      spalte.push(k * n + i);
      var z = Math.floor(i / h) * h + Math.floor(k / b);
      var s = (i % h) * b + (k % b);
      kasten.push(z * n + s);
    }
    g.push(zeile, spalte, kasten);
  }
  var m = new Set();
  g.forEach(function (gr) {
    gr.forEach(function (x) {
      gr.forEach(function (y) {
        if (x !== y && feld[x] && feld[x] === feld[y]) m.add(x);
      });
    });
  });
  return Array.from(m).sort(function (a, b) { return a - b; });
}

function konflikte(feld, stufeId) {
  var stufe = STUFEN[stufeId];
  var g = gruppen(stufe);
  var m = new Set();
  g.forEach(function (gr) {
    gr.forEach(function (x) {
      gr.forEach(function (y) {
        if (x !== y && feld[x] && feld[x] === feld[y]) m.add(x);
      });
    });
  });
  return Array.from(m).sort(function (a, b) { return a - b; });
}

function fertig(feld, stufeId) {
  var n = STUFEN[stufeId].groesse;
  for (var i = 0; i < n * n; i++) {
    if (!feld[i]) return false;
  }
  return konflikte(feld, stufeId).length === 0;
}

function loeseEinfach(raetsel, stufeId) {
  var n = STUFEN[stufeId].groesse;
  var f = raetsel.slice();
  var g = gruppen(STUFEN[stufeId]);
  var weiter = true;
  while (weiter) {
    weiter = false;
    var kann = f.map(function (v, i) {
      if (v) return [];
      var l = [];
      for (var z = 1; z <= n; z++) {
        var conflict = false;
        g.forEach(function (gr) {
          if (gr.includes(i)) {
            gr.forEach(function (j) {
              if (f[j] === z) conflict = true;
            });
          }
        });
        if (!conflict) l.push(z);
      }
      return l;
    });
    var i = kann.findIndex(function (l) { return l.length === 1; });
    if (i >= 0) { f[i] = kann[i][0]; weiter = true; continue; }
    for (var gi = 0; gi < g.length && !weiter; gi++) {
      var gr = g[gi];
      for (var zv = 1; zv <= n && !weiter; zv++) {
        var orte = [];
        for (var oi = 0; oi < gr.length; oi++) {
          if (kann[gr[oi]].indexOf(zv) >= 0) orte.push(gr[oi]);
        }
        if (orte.length === 1) { f[orte[0]] = zv; weiter = true; }
      }
    }
  }
  return f;
}

function voll(stufeId, zufall, z) {
  var n = stufeId.groesse;
  var z2 = z || 0;
  var f = new Array(n * n);
  var ok = false;
  function bt(pos) {
    if (pos === n * n) { ok = true; return; }
    if (ok) return;
    var vals = [];
    for (var v = 1; v <= n; v++) vals.push(v);
    for (var i = vals.length - 1; i > 0; i--) {
      var j = Math.floor(zufall() * (i + 1));
      var tmp = vals[i]; vals[i] = vals[j]; vals[j] = tmp;
    }
    for (var vi = 0; vi < vals.length && !ok; vi++) {
      f[pos] = vals[vi];
      if (!konflikteMit(f, n, stufeId.kastenHoehe, stufeId.kastenBreite).length) {
        bt(pos + 1);
      }
    }
    if (!ok) f[pos] = 0;
  }
  bt(0);
  return f;
}

function neu(stufeId, zufall) {
  if (zufall === undefined || zufall === null) zufall = Math.random;
  var stufe = STUFEN[stufeId];
  var n = stufe.groesse;
  var anzahl = stufe.vorgaben;
  while (true) {
    var loesung = voll(stufe, zufall);
    var pos = [];
    var total = n * n;
    for (var i = 0; i < total; i++) pos.push(i);
    for (var i = pos.length - 1; i > 0; i--) {
      var j = Math.floor(zufall() * (i + 1));
      var tmp = pos[i]; pos[i] = pos[j]; pos[j] = tmp;
    }
    var raetsel = loesung.slice();
    var removed = 0;
    for (var pi = 0; pi < pos.length; pi++) {
      if (total - removed === anzahl) break;
      var p = pos[pi];
      var saved = raetsel[p];
      raetsel[p] = 0;
      var test = loeseEinfach(raetsel, stufeId);
      if (test.join() === loesung.join()) {
        removed++;
      } else {
        raetsel[p] = saved;
      }
    }
    if (total - removed === anzahl) {
      return { raetsel: raetsel, loesung: loesung };
    }
  }
}

var Sudoku = {
  STUFEN: STUFEN,
  neu: neu,
  konflikte: konflikte,
  fertig: fertig
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Sudoku;
} else {
  window.Sudoku = Sudoku;
}
