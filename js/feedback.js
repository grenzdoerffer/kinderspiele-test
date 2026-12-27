// Feedback auf der Startseite. Erst "Absenden" schickt etwas ins Netz, und zwar nur das, was im Formular steht,
// dazu die Versionsnummer des gewählten Spiels. Empfänger ist ein kleines Skript auf dem eigenen Webspace;
// die E-Mail-Adresse steht nur dort. Nötig: iPadOS 11.3 oder neuer.
(function () {
  var ZIEL = 'https://verbinden.spiele-ag.de/meldung/';
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) ZIEL = new URLSearchParams(location.search).get('feedback') || ZIEL; // nur zum Prüfen am PC
  function id(i) { return document.getElementById(i); }
  var schirm = id('feedback'), form = id('feedback-form'), danke = id('feedback-danke');
  var text = id('fb-text'), meldung = id('fb-meldung'), senden = id('fb-senden'), laeuft = false;

  // Die Spiele stehen schon in den Kacheln, hier keine zweite Liste pflegen.
  document.querySelectorAll('a.kachel:not([hidden])').forEach(function (k) {
    var name = k.querySelector('.name').textContent, v = /[?&]v=([\d.]+)/.exec(k.getAttribute('href'));
    id('fb-spiel').add(new Option(name, name + (v ? ' ' + v[1] : '')));
  });

  function zeigen(an) {
    schirm.hidden = !an;
    document.body.classList.toggle('feedback-offen', an); // blendet Menü und Knöpfe dahinter aus (feedback.css)
    if (an) { schirm.scrollTop = 0; form.hidden = false; danke.hidden = true; meldung.textContent = ''; }
    else if (document.activeElement) document.activeElement.blur();
  }
  id('feedback-knopf').addEventListener('click', function () { zeigen(true); });
  id('fb-zurueck').addEventListener('click', function () { zeigen(false); });
  id('fb-fertig').addEventListener('click', function () { zeigen(false); });

  var FEHLER = { 429: 'Gerade kamen zu viele Nachrichten. Bitte später noch einmal.', 413: 'Die Nachricht ist zu lang.' };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (laeuft) return;
    if (text.value.trim().length < 3) { meldung.textContent = 'Bitte schreib kurz, worum es geht.'; text.focus(); return; }
    laeuft = senden.disabled = true; senden.textContent = 'Sendet …'; meldung.textContent = '';
    var abbruch = new AbortController(), uhr = setTimeout(function () { abbruch.abort(); }, 20000);
    // text/plain: so fragt der Browser nicht vorher extra beim Server nach
    fetch(ZIEL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: abbruch.signal,
      body: JSON.stringify({ art: form.elements.art.value, spiel: id('fb-spiel').value, text: text.value, kontakt: id('fb-kontakt').value, webseite: id('fb-webseite').value })
    }).then(function (r) {
      if (!r.ok) throw new Error(FEHLER[r.status] || '');
      form.reset(); form.hidden = true; danke.hidden = false; schirm.scrollTop = 0;
    }).catch(function (f) {
      var eigene = Object.keys(FEHLER).some(function (k) { return FEHLER[k] === f.message; });
      meldung.textContent = eigene ? f.message : 'Das hat nicht geklappt. Bitte später noch einmal. Dein Text bleibt stehen.';
    }).then(function () {
      clearTimeout(uhr); laeuft = senden.disabled = false; senden.textContent = 'Absenden';
    });
  });
})();
