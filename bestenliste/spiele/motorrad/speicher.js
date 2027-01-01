// Eigener Speicherbereich: Das Motorradrennen nutzt die Programme des Autorennens (../rennen), darf aber dessen
// Garage und Bestzeiten nie anfassen. Alle Namen "kinderspiele.rennen." werden hier zu "kinderspiele.motorrad.".
(function () {
  var P = window.Storage && window.Storage.prototype;
  if (!P) return;
  function um(k) { return String(k).replace(/^kinderspiele\.rennen\./, 'kinderspiele.motorrad.'); }
  var lesen = P.getItem, schreiben = P.setItem, loeschen = P.removeItem;
  P.getItem = function (k) { return lesen.call(this, um(k)); };
  P.setItem = function (k, v) { return schreiben.call(this, um(k), v); };
  P.removeItem = function (k) { return loeschen.call(this, um(k)); };
})();
