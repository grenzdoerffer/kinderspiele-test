// Sprachen für alle Spiele. Die Spiele selbst bleiben deutsch geschrieben; auf deutschen Geräten tut diese Datei nichts.
// Sonst holt sie die Wortlisten der gewählten Sprache und ersetzt damit sichtbare Texte.
//
// Einbauen, eine Zeile im <head> vor allen anderen Skripten:
//   <script src="../../js/sprache.js" data-liste="sprache/"></script>
//   Geladen werden dann js/sprache/el.js (gemeinsam) und sprache/el.js (Liste des Spiels, geht vor).
// Neue Sprache: unten bei ALLE eintragen und je Ordner eine Datei mit ihrem Kürzel anlegen. Sonst ist nichts zu ändern.
//   rechts: true (Hebräisch, Farsi) stellt die Seite auf Schrift von rechts nach links; das Aussehen jedes Spiels dann eigens prüfen.
//   auch: weitere Kürzel, unter denen Geräte dieselbe Sprache melden, z. B. no: { name: 'Norsk', auch: ['nb', 'nn'] }.
// Wortliste:  Sprache.texte({ 'Deutsch': 'Ελληνικά', 'Runde {0} von {1}': 'Γύρος {0} από {1}' });
//   {0}, {1} stehen für Zahlen, Namen oder andere Texte der Liste. Mehrzahl rechts so (Formen nach Intl.PluralRules):
//   '{0} Punkte': '{0} {0?one:punkt;few:punkty;other:punktów}'
// Übersetzt werden: Text in der Seite, aria-label, title, placeholder, alt und Schrift auf Zeichenflächen (fillText).
//   Fragt ein Spiel textContent ab, bekommt es weiter den deutschen Text. Ausnehmen: translate="no" am Element.
//   Texte aus CSS (content) brauchen dort eine eigene Regel mit :lang(el) und so weiter.
// Wahl: gespeichert unter kinderspiele.sprache, sonst Deutsch. Ändern: Sprache.setze('el').
// Link in einer Sprache: https://spiele-ag.de/?sprache=sv stellt um und merkt sich die Wahl; geht auch bei jedem Spiel.
// Nur zum Prüfen: Sprache.fehlt() nennt Texte ohne Übersetzung.
// Braucht iPadOS 12 oder neuer.
(function () {
  'use strict';
  // name: so nennt sich die Sprache selbst; flagge: Zeichnung 30 x 20 (keine Emojis, Windows zeigt sie nicht); punkt: 1.5 statt 1,5
  var SPEICHER = 'kinderspiele.sprache', ALLE = {
    de: { name: 'Deutsch', flagge: '<path d="M0 0h30v7H0z"/><path fill="#d00" d="M0 6.7h30v7H0z"/><path fill="#ffce00" d="M0 13.3h30V20H0z"/>' },
    el: { name: 'Ελληνικά', flagge: '<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#0d5eaf" stroke-width="2.22" d="M0 1.11h30M0 5.55h30M0 10h30M0 14.44h30M0 18.88h30"/><path fill="#0d5eaf" d="M0 0h11.1v11.1H0z"/><path stroke="#fff" stroke-width="2.22" d="M5.55 0v11.1M0 5.55h11.1"/>' },
    en: { name: 'English', punkt: true, flagge: '<path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" stroke-width="1.6" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" stroke-width="6.6" d="M15 0v20M0 10h30"/><path stroke="#c8102e" stroke-width="4" d="M15 0v20M0 10h30"/>' },
    fr: { name: 'Français', flagge: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#000091" d="M0 0h10v20H0z"/><path fill="#e1000f" d="M20 0h10v20H20z"/>' },
    pl: { name: 'Polski', flagge: '<path fill="#fff" d="M0 0h30v10H0z"/><path fill="#dc143c" d="M0 10h30v10H0z"/>' },
    sv: { name: 'Svenska', flagge: '<path fill="#006aa7" d="M0 0h30v20H0z"/><path stroke="#fecc02" stroke-width="4" d="M10.5 0v20M0 10h30"/>' }
  };
  var skript = document.currentScript;
  var ATTR = ['aria-label', 'title', 'placeholder', 'alt'];

  function waehle() {
    var m = /[?&]sprache=([a-z]{2})\b/.exec(location.search), g = null;
    if (m && ALLE.hasOwnProperty(m[1])) {      // Link zum Verschicken: merken und aus der Adresse nehmen, damit die Flagge danach wieder gilt
      try { localStorage.setItem(SPEICHER, m[1]); history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])sprache=[a-z]{2}(&|$)/, function (g, a, b) { return b ? a : ''; }) + location.hash); } catch (e) { /* gilt dann nur für diesen Aufruf */ }
      return m[1];
    }
    try { g = localStorage.getItem(SPEICHER); } catch (e) { /* kein Speicher: Deutsch */ }
    if (ALLE.hasOwnProperty(g)) return g;
    return 'de';      // Voreinstellung Deutsch; umgestellt wird nur mit der Flagge
  }
  var jetzt = waehle();
  var S = window.Sprache = {
    jetzt: jetzt, alle: ALLE,
    setze: function (k) { try { localStorage.setItem(SPEICHER, k); } catch (e) { /* bleibt dann Deutsch */ } location.reload(); },
    t: function (s) { return s; }, texte: function () {}, fehlt: function () { return []; }
  };
  if (jetzt === 'de') return;

  document.documentElement.lang = jetzt;
  if (ALLE[jetzt].rechts) document.documentElement.dir = 'rtl';
  var genau = new Map(), muster = [], merk = new Map(), fehlt = new Set();
  var norm = function (s) { return s.replace(/\u00AD/g, '').replace(/\s+/g, ' ').trim(); };

  function aufnehmen(liste) {
    var neu = [];
    Object.keys(liste).forEach(function (z) {
      var de = norm(z), ziel = liste[z];
      if (!/\{\d\}/.test(de)) { genau.set(de, ziel); return; }
      var nummern = [];
      var re = de.split(/(\{\d\})/).map(function (t) {
        if (/^\{\d\}$/.test(t)) { nummern.push(t); return '(.+?)'; }
        return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      neu.push({ re: new RegExp('^' + re + '$'), nummern: nummern, ziel: ziel, fest: de.replace(/\{\d\}/g, '').length });
    });
    // Muster mit dem meisten festen Text zuerst, neuere Listen vor älteren
    muster = neu.sort(function (a, b) { return b.fest - a.fest; }).concat(muster);
    merk.clear(); fehlt.clear();
  }
  function saetze(s) {
    var l = [], ab = 0, re = /[.!?] (?=[A-ZÄÖÜ„])/g, m;
    while ((m = re.exec(s))) { l.push(s.slice(ab, m.index + 1)); ab = m.index + 2; }
    return l.concat(s.slice(ab));
  }
  var lose = [];      // Teile von Mustern, die niemand kennt, z. B. Namen
  function rest(ab) { return lose.slice(ab).join('').length; }
  function suche(s, tief) {
    if (genau.has(s)) return genau.get(s);
    if (tief > 3) return null;
    var ab = lose.length, satz = null, offen = 0;
    var teile = saetze(s), fertig = [];     // mehrere Sätze hintereinander: jeden für sich, wenn alle bekannt sind
    if (teile.length > 1) {
      for (var j = 0; j < teile.length; j++) { var x = suche(teile[j], tief + 1); if (x === null) break; fertig.push(x); }
      offen = rest(ab);
      if (fertig.length === teile.length) { satz = fertig.join(' '); if (!offen) return satz; }
      if (satz === null) lose.length = ab;
    }
    var mitte = lose.length, m2 = nachMuster(s, tief);
    if (satz === null) return m2;
    if (m2 === null || rest(mitte) >= offen) { lose.length = mitte; return satz; }     // das mit weniger offenen Teilen gewinnt
    lose.splice(ab, mitte - ab);
    return m2;
  }
  function nachMuster(s, tief) {
    for (var i = 0; i < muster.length; i++) {
      var m = muster[i].re.exec(s);
      if (!m) continue;
      var w = m.slice(1).map(function (x) { return wert(x, tief + 1); }), r = muster[i].ziel;
      muster[i].nummern.forEach(function (n, j) { r = r.split(n).join(w[j]).replace(new RegExp('\\{' + n[1] + '\\?([^}]*)\\}', 'g'), function (g, f) { return form(f, w[j]); }); });
      return r;
    }
    return null;
  }
  function form(f, zahl) {      // 'one:ζάρι;other:ζάρια'
    var k = 'other', o = {};
    f.split(';').forEach(function (x) { var p = x.indexOf(':'); o[x.slice(0, p)] = x.slice(p + 1); });
    try { k = new Intl.PluralRules(jetzt).select(Number(zahl)); } catch (e) { if (zahl === '1') k = 'one'; }
    return o.hasOwnProperty(k) ? o[k] : o.other;
  }
  function wert(s, tief) {
    if (!/[A-Za-zÄÖÜäöüß]/.test(s)) return ALLE[jetzt].punkt ? s.replace(/(\d),(\d)/g, '$1.$2') : s;
    var r = suche(s, tief);
    if (r === null && /[A-Za-zÄÖÜäöüß]{2}/.test(s) ) lose.push(s);
    return r === null ? s : r;
  }
  function t(s) {
    if (typeof s !== 'string' || !s) return s;
    if (merk.has(s)) return merk.get(s);
    var k = norm(s), r = s;
    if (/[A-Za-zÄÖÜäöüß]/.test(k)) {
      lose = [];
      var u = suche(k, 0);
      if (u !== null && fehlt.size < 3000) lose.forEach(function (x) { fehlt.add('… ' + x); });
      if (u === null) { if (/[A-Za-zÄÖÜäöüß]{2}/.test(k) && fehlt.size < 3000) fehlt.add(k); }
      else r = /^\s*/.exec(s)[0] + u + /\s*$/.exec(s)[0];
    }
    if (merk.size > 4000) merk.clear();
    merk.set(s, r);
    return r;
  }

  // ---------- Text in der Seite ----------
  var war = new WeakMap(), attrWar = new WeakMap();     // Textknoten -> { de, neu }, Element -> { attribut: neu }
  function gesperrt(e) { return !e || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/i.test(e.nodeName) || (e.closest && e.closest('[translate="no"]')); }
  function knoten(n) {
    var v = n.data, r = war.get(n);
    if (r && r.neu === v || gesperrt(n.parentNode)) return;
    if (r && v.indexOf(r.neu) === 0) v = r.de + v.slice(r.neu.length);     // beim Laden kam der Rest des Textes nach
    var u = t(v);
    if (u !== n.data) { war.set(n, { de: v, neu: u }); n.data = u; }
  }
  function attribute(e) {
    for (var i = 0; i < ATTR.length; i++) {
      var v = e.getAttribute(ATTR[i]);
      if (!v) continue;
      var r = attrWar.get(e);
      if (r && r[ATTR[i]] === v || (e.nodeName !== 'TEXTAREA' && gesperrt(e))) continue;
      var u = t(v);
      if (u === v) continue;
      if (!r) attrWar.set(e, r = {});
      r[ATTR[i]] = u; e.setAttribute(ATTR[i], u);
    }
  }
  function baum(w) {
    if (w.nodeType === 3) return knoten(w);
    if (w.nodeType !== 1) return;
    attribute(w);
    var g = document.createTreeWalker(w, 5, null, false), n;
    while ((n = g.nextNode())) if (n.nodeType === 3) knoten(n); else attribute(n);
  }
  function beobachten() {
    new MutationObserver(function (l) {
      l.forEach(function (m) {
        if (m.type === 'childList') Array.prototype.forEach.call(m.addedNodes, baum);
        else if (m.type === 'attributes') attribute(m.target);
        else if (m.target.nodeType === 3) knoten(m.target);
      });
    }).observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR });
  }

  // Setzen übersetzt sofort (damit Messungen stimmen), Lesen liefert den deutschen Text zurück
  var alt = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  Object.defineProperty(Node.prototype, 'textContent', {
    configurable: true, enumerable: alt.enumerable,
    get: function () {
      var c = this.nodeType === 1 && this.firstChild, r = c && c.nodeType === 3 && !c.nextSibling && war.get(c);
      return r && r.neu === c.data ? r.de : alt.get.call(this);
    },
    set: function (v) {
      alt.set.call(this, v);
      if (this.nodeType === 1 && this.firstChild) knoten(this.firstChild);
    }
  });

  // ---------- Schrift auf Zeichenflächen ----------
  [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (K) {
    if (K) ['fillText', 'strokeText', 'measureText'].forEach(function (f) {
      var a = K.prototype[f];
      K.prototype[f] = function (s) { var b = Array.prototype.slice.call(arguments); b[0] = t(typeof s === 'number' ? String(s) : s); return a.apply(this, b); };
    });
  });

  // ---------- Los: Wortlisten holen (hält das Laden der Seite kurz an), dann alles mitlesen, was in die Seite kommt ----------
  S.t = t;
  S.texte = aufnehmen;
  S.fehlt = function () { return Array.from(fehlt); };
  var quelle = skript.src.split('?'), an = quelle[1] ? '?' + quelle[1] : '', eigen = skript.getAttribute('data-liste');
  [quelle[0].replace(/\.js$/, '/')].concat(eigen ? [eigen] : []).forEach(function (o) { document.write('<script src="' + o + jetzt + '.js' + an + '"><\/script>'); });
  beobachten();
  document.addEventListener('DOMContentLoaded', function () { baum(document.documentElement); });
})();
