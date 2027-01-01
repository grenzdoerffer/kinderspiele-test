// VERBINDEN: direkte Verbindung zwischen zwei bis vier Geräten im selben WLAN (WebRTC-Datenkanäle).
// Stern: Alle verbinden sich mit dem Gerät, das den Code erstellt (Gerät 1). Es reicht Nachrichten weiter
// und bestimmt, von wem eine Nachricht kommt. Unabhängig von jeder Seite, damit Spiele sie benutzen können.
// Kein STUN, kein TURN, keine Kamera, kein Mikrofon. Die Vermittlung tauscht nur die Verbindungsdaten.
// Ins Netz geht erst etwas, wenn einladen() oder beitreten() aufgerufen wird.
// Mindestens: iPadOS/iOS 14.5, Chrome und Edge 80, Android ab 7 mit Chrome 80.
//
//   const v = Verbindung.neu({
//     hoechstens: 4,                 // 2, 3 oder 4 Geräte (gilt nur für Gerät 1), ohne Angabe 2
//     beiCode(code, sekunden) {},    // Gerät 1: Code anzeigen
//     beiCodeZu(grund) {},           // Gerät 1: Code gilt nicht mehr: 'voll', 'abgelaufen', 'weg'
//     beiVerbunden(nummer) {},       // Gerät 2 bis 4: verbunden, eigene Nummer
//     beiTeilnehmer(nummern) {},     // Liste hat sich geändert, z. B. [1, 2, 3]
//     beiDazu(nummer) {},            // ein Gerät kam dazu
//     beiWeg(nummer, grund) {},      // grund: 'beendet' oder 'verloren' (nur bei Gerät 1); ein Gerät ist weg (Gerät 2 bis 4; geht Gerät 1, kommt beiFehler)
//     beiLos(nummern) {},            // die Gruppe ist geschlossen
//     beiNachricht(daten, von) {},   // von = Nummer des Absenders
//     beiFehlversuch(art) {},        // Gerät 1: ein Beitritt kam nicht zustande ('direkt'), die Gruppe bleibt
//     beiFehler(art) {},             // Ende: 'vermittlung', 'code', 'gesperrt', 'direkt', 'verloren'
//     halten: true,                  // Unterbrechungen überstehen (siehe unten), ohne Angabe aus. Auf allen Geräten gleich.
//     beiUnterbrochen(nummer) {},    // nur mit halten: dieses Gerät antwortet gerade nicht, es wird gesucht
//     beiWieder(nummer) {},          // nur mit halten: es ist wieder da
//   });
//
// halten: true (ab geschlossener Gruppe): Antwortet ein Gerät nicht (Bildschirm gesperrt, andere App, WLAN-Aussetzer), bleibt die Gruppe
// bis zu HALTEN_MS bestehen. Lebt die alte Leitung wieder auf, geht es dort weiter. Sonst verbinden sich die Geräte von selbst neu: Gerät 1
// holt dafür im Voraus alle zwei Minuten einen Ersatzcode und schickt ihn über die bestehende Leitung, zu sehen ist er nie. Ein geheimes
// Merkwort je Gerät stellt sicher, dass nur dieses Gerät seinen Platz zurückbekommt. sendenSicher() geht dabei nicht verloren: Nachrichten
// werden gezählt, bestätigt und nach der Unterbrechung nachgeliefert. Beendet jemand absichtlich (schliessen(), Seite verlassen), kommt sofort
// beiWeg oder beiFehler('beendet'). Der Bildschirm bleibt an, solange die Gruppe besteht (ab iPadOS/iOS 16.4, als App ab 18.4, sonst wie bisher).
//
//   v.einladen();  oder  v.beitreten('1234');
//   v.los();                  Gerät 1: Gruppe schließen (ab zwei Geräten)
//   v.senden(daten);          schnell an alle anderen, Verlorenes wird nicht wiederholt
//   v.sendenSicher(daten);    kommt an, in der richtigen Reihenfolge
//   v.senden(daten, 3);       nur an Gerät 3 (beide Arten)
//   v.nummer();  v.teilnehmer();  v.schliessen();
// Jedes Objekt ist für genau eine Gruppe. Nach einem Fehler ein neues anlegen.
'use strict';
const Verbindung = (() => {
  const ADRESSE = 'https://verbinden.spiele-ag.de/';
  const SAMMELN_MS = 3000;      // höchstens so lange Adressen sammeln
  const DIREKT_MS = 20000;      // so lange dürfen die Geräte brauchen, um sich zu erreichen
  const STILLE_MS = 5000;       // so lange ohne Nachricht: Verbindung verloren (mit "halten": unterbrochen)
  const HALTEN_MS = 170000;     // so lange wird ein verschwundenes Gerät gesucht (der Ersatzcode gilt mindestens so lange)
  const ERSATZ_MS = 130000;     // so oft holt Gerät 1 einen neuen Ersatzcode (er gilt 300 Sekunden)
  const PLATZ_MS = 21500;       // so lange hält die Vermittlung einen Platz frei, auf den niemand geantwortet hat (dort 20 Sekunden)
  const VERSUCHE = 9;           // so oft darf ein Gerät einen Ersatzcode benutzen (die Vermittlung erlaubt 10)

  function neu(wahl) {
    const rufe = wahl || {};
    const adresse = rufe.adresse || ADRESSE;
    const hoechstens = [2, 3, 4].indexOf(rufe.hoechstens) >= 0 ? rufe.hoechstens : 2;
    const glieder = new Map();              // Nummer -> Verbindung zu diesem Gerät (bei Gerät 2 bis 4 nur zu Gerät 1)
    let rolle = '', nummer = 0, liste = [], zu = false, geschlossen = false;
    let offen = null;                       // {code, schluessel} solange der Code auf der Vermittlung liegt
    let taktUhr = 0, letzterTakt = 0, frageUhr = 0, fragtGerade = false, gleichNochmal = false, aussetzer = 0, ende = 0;
    const uhren = [];
    const halten = !!rufe.halten;
    const anwaerter = new Set();            // neue Leitungen für ein Gerät, das gerade fehlt
    let ersatz = [], ersatzCode = null, ersatzUm = 0, holtErsatz = false, suchtGerade = false, wach = null;

    const spaeter = (f, ms) => { const u = setTimeout(f, ms); uhren.push(u); return u; };
    const ruf = (name, a, b) => { if (rufe[name]) rufe[name](a, b); };

    async function frage(daten) {
      const abbruch = new AbortController();
      const u = setTimeout(() => abbruch.abort(), 8000);
      try {
        const r = await fetch(adresse, {
          method: 'POST', body: JSON.stringify(daten), headers: { 'Content-Type': 'text/plain' },
          cache: 'no-store', credentials: 'omit', referrerPolicy: 'origin', signal: abbruch.signal,
          keepalive: daten.a === 'abbrechen',
        });
        const j = await r.json();
        if (r.ok) return j;
        throw { art: j.fehler === 'code' ? 'code' : j.fehler === 'gesperrt' ? 'gesperrt' : 'vermittlung' };
      } catch (e) {
        throw e && e.art ? e : { art: 'vermittlung' };
      } finally {
        clearTimeout(u);
      }
    }

    function codeLoeschen() {
      if (!offen) return;
      const o = offen; offen = null;
      clearTimeout(frageUhr);
      frage({ a: 'abbrechen', code: o.code, schluessel: o.schluessel }).catch(() => {});
    }

    function abraeumen() {
      uhren.splice(0).forEach(clearTimeout);
      glieder.forEach(g => clearTimeout(g.uhr));
      clearTimeout(frageUhr);
      clearInterval(taktUhr);
      codeLoeschen();
      ersatz.splice(0).forEach(ersatzLoeschen);
      anwaerter.forEach(g => g.pc.close());
      anwaerter.clear();
      document.removeEventListener('visibilitychange', wachBleiben);
      window.removeEventListener('pagehide', schliessen);
      if (wach) { wach.release().catch(() => {}); wach = null; }
    }

    function fehler(art) {
      if (zu) return;
      zu = true;
      abraeumen();
      glieder.forEach(g => g.pc.close());
      ruf('beiFehler', art);
    }

    // ---------- eine Verbindung ----------
    function glied(nr, kennung, istNeu) {
      const pc = new RTCPeerConnection({ iceServers: [] });
      const g = {
        nr, kennung, pc, da: false, zuletzt: 0, uhr: 0,
        fehlt: 0, marke: '', aus: 0, rein: 0, quittiert: 0, post: [],     // nur mit halten
        schnell: pc.createDataChannel('schnell', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }),
        sicher: pc.createDataChannel('sicher', { negotiated: true, id: 1 }),
      };
      const meins = () => !zu && (glieder.get(g.nr) === g || anwaerter.has(g));
      for (const k of [g.schnell, g.sicher]) {
        k.onopen = () => { if (meins()) pruefeOffen(g); };
        k.onclose = () => { if (meins() && g.da) gliedStill(g); };
        k.onmessage = e => { if (meins()) empfangen(g, k === g.sicher, e); };
      }
      pc.oniceconnectionstatechange = pc.onconnectionstatechange = () => {
        if (meins() && (pc.iceConnectionState === 'failed' || pc.connectionState === 'failed')) gliedStill(g);
      };
      if (istNeu) anwaerter.add(g); else glieder.set(nr, g);
      return g;
    }

    function verwerfen(g) {
      glieder.delete(g.nr);
      clearTimeout(g.uhr);
      g.pc.close();
    }

    // ---------- Unterbrechungen überstehen (halten) ----------
    const zufall = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => ('0' + b.toString(16)).slice(-2)).join('');
    const ersatzLoeschen = e => { frage({ a: 'abbrechen', code: e.code, schluessel: e.schluessel }).catch(() => {}); };

    function wachBleiben() {
      if (zu || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
      navigator.wakeLock.request('screen').then(w => { if (zu) w.release().catch(() => {}); else wach = w; }).catch(() => {});
    }

    function haltenBeginnt() {
      if (!halten) return;
      window.addEventListener('pagehide', schliessen);
      document.addEventListener('visibilitychange', wachBleiben);
      wachBleiben();
    }

    // Die Leitung schweigt oder ist zu
    function gliedStill(g) {
      if (anwaerter.has(g)) { anwaerter.delete(g); g.pc.close(); return; }
      if (!halten || !geschlossen || !g.da) return gliedWeg(g);
      if (g.fehlt) return;
      g.fehlt = Date.now();
      ruf('beiUnterbrochen', g.nr);
      if (zu) return;
      if (rolle === 'erstes') suchen();
      else neuVerbinden(g);
    }

    function wiederDa(g) {
      g.fehlt = 0;
      g.zuletzt = performance.now();
      ruf('beiWieder', g.nr);
    }

    // Die neue Leitung nimmt den Platz der alten ein. quittung = so weit hat das andere Gerät die sicheren Nachrichten schon
    function umhaengen(alt, g, quittung) {
      anwaerter.delete(g);
      clearTimeout(g.uhr);
      const fehlte = alt.fehlt;
      Object.assign(g, { nr: alt.nr, marke: alt.marke, aus: alt.aus, rein: alt.rein, quittiert: alt.quittiert, post: alt.post, da: true, zuletzt: performance.now() });
      glieder.set(g.nr, g);
      alt.pc.close();
      if (rolle === 'erstes') roh(g, true, { du: g.nr, wieder: 1, q: g.rein });
      quittieren(g, quittung);
      g.post.forEach(m => roh(g, true, m));
      if (rolle === 'erstes') ersatzUm = 0;            // der benutzte Ersatzcode ist verbraucht
      if (fehlte) wiederDa(g);
    }

    function quittieren(g, q) {
      if (typeof q !== 'number') return;
      g.quittiert = Math.max(g.quittiert, q);
      while (g.post.length && g.post[0].s <= g.quittiert) g.post.shift();
    }

    // Sichere Nachricht: mit halten gezählt und aufgehoben, bis das andere Gerät sie bestätigt
    function sicher(g, m) {
      if (halten && geschlossen) { m = Object.assign({ s: ++g.aus }, m); g.post.push(m); }
      roh(g, true, m);
    }

    // Gerät 1: rechtzeitig einen neuen Ersatzcode holen. Der alte wird erst gelöscht, wenn alle den neuen haben.
    async function ersatzPflegen() {
      const neuster = ersatz[ersatz.length - 1], alle = Array.from(glieder.values());
      if (ersatz.length > 1 && alle.every(g => g.quittiert >= (neuster.nach[g.nr] || 0))) ersatz.splice(0, ersatz.length - 1).forEach(ersatzLoeschen);
      if (holtErsatz || Date.now() < ersatzUm || alle.some(g => g.fehlt)) return;
      holtErsatz = true;
      try {
        const n = await frage({ a: 'neu', hoechstens }), e = { code: n.code, schluessel: n.schluessel, bis: Date.now() + n.gueltig * 1000, da: [], nach: {} };
        if (zu) return ersatzLoeschen(e);
        ersatz.push(e);
        glieder.forEach(g => {
          if (!g.marke) g.marke = zufall();
          sicher(g, { ersatz: { code: e.code, marke: g.marke, rest: n.gueltig * 1000 } });
          e.nach[g.nr] = g.aus;
        });
        ersatzUm = Date.now() + ERSATZ_MS;
      } catch (x) {
        ersatzUm = Date.now() + 10000;
      } finally {
        holtErsatz = false;
      }
    }

    // Gerät 1: Solange jemand fehlt, bei den Ersatzcodes nachsehen
    async function suchen() {
      if (suchtGerade) return;
      suchtGerade = true;
      while (!zu && Array.from(glieder.values()).some(g => g.fehlt)) {
        for (const e of ersatz.slice()) {
          try {
            const w = await frage({ a: 'warten', code: e.code, schluessel: e.schluessel, da: e.da });
            if (zu) return;
            if (w.voll) ersatz = ersatz.filter(x => x !== e);
            else w.neue.forEach(n => wiederAnnehmen(n, e));
          } catch (x) {
            if (x.art === 'code') ersatz = ersatz.filter(y => y !== e);
          }
        }
        await new Promise(f => setTimeout(f, 1000));
      }
      suchtGerade = false;
    }

    async function wiederAnnehmen(anfrage, e) {
      if (Array.from(anwaerter).some(g => g.kennung === anfrage.kennung)) return;
      const g = glied(0, anfrage.kennung, true);
      g.uhr = setTimeout(() => { if (anwaerter.has(g)) gliedStill(g); }, DIREKT_MS);
      try {
        await g.pc.setRemoteDescription({ type: 'offer', sdp: anfrage.angebot });
        await g.pc.setLocalDescription(await g.pc.createAnswer());
        await gesammelt(g.pc);
        if (zu || !anwaerter.has(g)) return;
        await frage({ a: 'antwort', code: e.code, schluessel: e.schluessel, nummer: anfrage.nummer, kennung: g.kennung, antwort: g.pc.localDescription.sdp });
      } catch (x) {
        if (!zu && anwaerter.has(g)) gliedStill(g);
      }
    }

    // Gerät 2 bis 4: mit dem Ersatzcode neu verbinden, bis eine der beiden Leitungen steht
    async function neuVerbinden(alt) {
      const pause = ms => new Promise(f => setTimeout(f, ms)), weiter = () => !zu && glieder.get(1) === alt && alt.fehlt;
      await pause(1000);
      let platzFrei = 0, abgelehnt = 0;                // schläft Gerät 1 noch, bleibt der eigene Platz bis platzFrei belegt
      for (let versuch = 0; weiter() && versuch < VERSUCHE;) {
        if (Date.now() < platzFrei) { await pause(500); continue; }
        if (!ersatzCode || Date.now() > ersatzCode.bis || Date.now() - alt.fehlt > HALTEN_MS) break;
        const g = glied(1, '', true), code = ersatzCode.code;
        try {
          await g.pc.setLocalDescription(await g.pc.createOffer());
          await gesammelt(g.pc);
          if (!weiter()) { gliedStill(g); break; }
          let h;
          try {
            h = await frage({ a: 'beitreten', code, angebot: g.pc.localDescription.sdp });
          } catch (e) {
            if (e.art === 'gesperrt' || (e.art === 'code' && ++abgelehnt >= 2)) versuch = VERSUCHE;
            if (e.art === 'code') platzFrei = Date.now() + PLATZ_MS;
            throw e;
          }
          versuch++;
          platzFrei = Date.now() + PLATZ_MS;
          let antwort = null;
          for (; weiter() && !antwort && Date.now() < platzFrei - 2500;) {
            await pause(1000);
            if (weiter()) antwort = (await frage({ a: 'abholen', code, gast: h.gast })).antwort;
          }
          if (antwort && weiter()) {
            await g.pc.setRemoteDescription({ type: 'answer', sdp: antwort });
            for (let i = 0; i < 80 && weiter() && anwaerter.has(g); i++) await pause(100);
          }
        } catch (e) {
          if (weiter()) await pause(1500);             // nach dem Aufwachen ist das Netz oft noch nicht da
        }
        if (anwaerter.has(g)) gliedStill(g);
      }
      if (!weiter()) return;
      await pause(8000);                               // letzte Hoffnung: die alte Leitung
      if (weiter()) fehler('verloren');
    }

    function gliedWeg(g, absicht) {
      if (rolle === 'zweites') return fehler(absicht && halten ? 'beendet' : nummer ? 'verloren' : 'direkt');
      verwerfen(g);
      if (g.da) {
        neueListe();
        ruf('beiWeg', g.nr, absicht ? 'beendet' : 'verloren');
        nachsehenBald();
      } else {
        ruf('beiFehlversuch', 'direkt');
        // Niemand mehr da und kein Code mehr: es kann niemand mehr kommen.
        if (!offen && !geschlossen && !glieder.size) fehler('code');
      }
    }

    function roh(g, sicher, m) {
      const k = g && (sicher ? g.sicher : g.schnell);
      if (!zu && k && k.readyState === 'open') k.send(JSON.stringify(m));
    }

    function takten() {
      if (taktUhr) return;
      letzterTakt = performance.now();
      haltenBeginnt();
      taktUhr = setInterval(() => {
        const jetzt = performance.now();
        // Hat die eigene Uhr geschlafen (Seite im Hintergrund), wird nicht sofort geurteilt.
        if (jetzt - letzterTakt > 2500) glieder.forEach(g => { g.zuletzt = jetzt; });
        letzterTakt = jetzt;
        for (const g of Array.from(glieder.values())) {
          if (zu) return;
          if (!g.da) continue;
          if (g.fehlt && rolle === 'erstes' && Date.now() - g.fehlt > HALTEN_MS) { gliedWeg(g); continue; }
          if (jetzt - g.zuletzt > STILLE_MS) gliedStill(g);
          if (!zu) roh(g, false, halten ? { puls: 1, q: g.rein } : { puls: 1 });
        }
        if (!zu && halten && geschlossen && rolle === 'erstes' && glieder.size) ersatzPflegen();
      }, 1000);
    }

    function pruefeOffen(g) {
      if (anwaerter.has(g)) {
        const alt = glieder.get(1);
        if (rolle === 'zweites' && alt && g.schnell.readyState === 'open' && g.sicher.readyState === 'open') roh(g, true, { wieder: alt.marke, q: alt.rein });
        return;
      }
      if (g.da || g.schnell.readyState !== 'open' || g.sicher.readyState !== 'open') return;
      if (rolle === 'zweites') return;                 // Gerät 2 bis 4 warten auf die Liste von Gerät 1
      if (geschlossen) return verwerfen(g);
      g.da = true;
      clearTimeout(g.uhr);
      g.zuletzt = performance.now();
      takten();
      roh(g, true, { du: g.nr, liste: [1].concat(verbundene()) });
      neueListe(g.nr);
      ruf('beiDazu', g.nr);
      nachsehenBald();
    }

    const verbundene = () => Array.from(glieder.values()).filter(g => g.da).map(g => g.nr).sort();

    // Gerät 1: Liste neu bilden und an alle schicken (außer an den, der sie gerade bekommen hat).
    function neueListe(ausser) {
      liste = [1].concat(verbundene());
      glieder.forEach(g => { if (g.da && g.nr !== ausser) roh(g, true, { liste }); });
      ruf('beiTeilnehmer', liste.slice());
    }

    const weitergeben = (g, zuverlaessig, m) => { if (zuverlaessig) sicher(g, m); else roh(g, false, m); };

    function empfangen(g, sicher, ereignis) {
      let m;
      try { m = JSON.parse(ereignis.data); } catch (e) { return; }
      if (!m || typeof m !== 'object') return;
      if (anwaerter.has(g)) {
        const alt = rolle === 'zweites' ? glieder.get(1) : Array.from(glieder.values()).find(a => a.marke && a.marke === m.wieder);
        if (alt && m.wieder) umhaengen(alt, g, m.q); else gliedStill(g);
        return;
      }
      g.zuletzt = performance.now();
      if (m.ende) return gliedWeg(g, true);
      if (g.fehlt) wiederDa(g);                        // die alte Leitung lebt wieder
      if ('q' in m) quittieren(g, m.q);
      if (m.s) {
        if (m.s <= g.rein) return;                     // schon bekommen
        g.rein = m.s;
      }
      if (m.ersatz) { g.marke = m.ersatz.marke; ersatzCode = { code: m.ersatz.code, bis: Date.now() + m.ersatz.rest }; return; }
      if (rolle === 'erstes') {
        // Von den anderen zählen nur Daten und Ziel. Den Absender bestimmt Gerät 1 selbst.
        if (!g.da || !('n' in m)) return;
        if (m.an === undefined) glieder.forEach(z => { if (z !== g && z.da) weitergeben(z, sicher, { n: m.n, v: g.nr }); });
        else if (m.an !== 1) {
          const z = glieder.get(m.an);
          if (z && z !== g && z.da) weitergeben(z, sicher, { n: m.n, v: g.nr });
          return;
        }
        ruf('beiNachricht', m.n, g.nr);
      } else if (m.du) {
        nummer = m.du;
        liste = m.liste;
        g.da = true;
        clearTimeout(g.uhr);
        uhren.splice(0).forEach(clearTimeout);
        takten();
        ruf('beiVerbunden', nummer);
        ruf('beiTeilnehmer', liste.slice());
      } else if (m.liste) {
        const alt = liste;
        liste = m.liste;
        if (m.los) geschlossen = true;
        for (const n of liste) if (alt.indexOf(n) < 0) ruf('beiDazu', n);
        for (const n of alt) if (liste.indexOf(n) < 0) ruf('beiWeg', n);
        ruf('beiTeilnehmer', liste.slice());
        if (m.los) ruf('beiLos', liste.slice());
      } else if ('n' in m && nummer) {
        ruf('beiNachricht', m.n, m.v);
      }
    }

    // Erst alle Adressen sammeln, dann die Beschreibung einmal übergeben.
    function gesammelt(pc) {
      return new Promise(fertig => {
        if (pc.iceGatheringState === 'complete') return fertig();
        const u = setTimeout(fertig, SAMMELN_MS);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') { clearTimeout(u); fertig(); }
        };
      });
    }

    // ---------- Gerät 1 ----------
    async function einladen() {
      rolle = 'erstes';
      nummer = 1;
      liste = [1];
      try {
        const n = await frage({ a: 'neu', hoechstens });
        offen = { code: n.code, schluessel: n.schluessel };
        if (zu) return codeLoeschen();
        ende = Date.now() + n.gueltig * 1000;
        ruf('beiCode', n.code, n.gueltig);
        frageUhr = setTimeout(nachsehen, 1000);
      } catch (e) {
        fehler(e && e.art ? e.art : 'vermittlung');
      }
    }

    // Der Code gilt nicht mehr, ohne dass Gerät 1 ihn löschen müsste.
    function codeVorbei(grund) {
      offen = null;
      clearTimeout(frageUhr);
      if (grund !== 'voll' && !glieder.size) return fehler(grund === 'weg' ? 'vermittlung' : 'code');
      ruf('beiCodeZu', grund);
    }

    function nachsehenBald() {
      if (!offen) return;
      if (fragtGerade) { gleichNochmal = true; return; }
      clearTimeout(frageUhr);
      frageUhr = setTimeout(nachsehen, 0);
    }

    async function nachsehen() {
      if (zu || !offen || fragtGerade) return;
      fragtGerade = true;
      const o = offen;
      try {
        const w = await frage({ a: 'warten', code: o.code, schluessel: o.schluessel, da: verbundene() });
        aussetzer = 0;
        if (zu || offen !== o) return;
        if (w.voll) return codeVorbei('voll');
        for (const n of w.neue) annehmen(n);
      } catch (e) {
        if (zu || offen !== o) return;
        if (e.art === 'code') return codeVorbei(verbundene().length === hoechstens - 1 ? 'voll' : 'abgelaufen');
        if (++aussetzer >= 5) return codeVorbei('weg');
      } finally {
        fragtGerade = false;
      }
      if (Date.now() > ende + 2000) return codeVorbei('abgelaufen');
      clearTimeout(frageUhr);
      frageUhr = setTimeout(nachsehen, gleichNochmal ? 0 : 1000);
      gleichNochmal = false;
    }

    // Ein Gerät möchte dazu: eigene Verbindung aufbauen und antworten.
    async function annehmen(anfrage) {
      const alt = glieder.get(anfrage.nummer);
      if (alt) {
        if (alt.da || alt.kennung === anfrage.kennung) return;
        verwerfen(alt);                                // der Platz wurde inzwischen neu vergeben
      }
      const g = glied(anfrage.nummer, anfrage.kennung);
      const meins = () => !zu && glieder.get(g.nr) === g;
      g.uhr = setTimeout(() => { if (meins() && !g.da) gliedWeg(g); }, DIREKT_MS);
      try {
        await g.pc.setRemoteDescription({ type: 'offer', sdp: anfrage.angebot });
        await g.pc.setLocalDescription(await g.pc.createAnswer());
        await gesammelt(g.pc);
        if (!meins() || !offen) return;
        await frage({ a: 'antwort', code: offen.code, schluessel: offen.schluessel,
          nummer: g.nr, kennung: g.kennung, antwort: g.pc.localDescription.sdp });
      } catch (e) {
        if (!meins() || g.da) return;
        if (!e || !e.art) gliedWeg(g);                 // unbrauchbare Verbindungsdaten
        else if (e.art === 'code') verwerfen(g);       // der Platz ist schon wieder frei
      }
    }

    function los() {
      if (zu || rolle !== 'erstes' || geschlossen || liste.length < 2) return false;
      geschlossen = true;
      codeLoeschen();
      glieder.forEach(g => { if (!g.da) verwerfen(g); });
      glieder.forEach(g => roh(g, true, { los: 1, liste }));
      ruf('beiLos', liste.slice());
      return true;
    }

    // ---------- Gerät 2 bis 4 ----------
    async function beitreten(code) {
      rolle = 'zweites';
      try {
        const g = glied(1);
        await g.pc.setLocalDescription(await g.pc.createOffer());
        await gesammelt(g.pc);
        if (zu) return;
        const h = await frage({ a: 'beitreten', code: String(code), angebot: g.pc.localDescription.sdp });
        if (zu) return;
        spaeter(() => fehler('direkt'), DIREKT_MS);
        let fehlt = 0;
        const abholen = async () => {
          if (zu || g.da) return;
          try {
            const w = await frage({ a: 'abholen', code: String(code), gast: h.gast });
            fehlt = 0;
            if (zu) return;
            if (w.antwort) return await g.pc.setRemoteDescription({ type: 'answer', sdp: w.antwort }).catch(() => fehler('direkt'));
          } catch (e) {
            if (zu || g.da) return;
            if (e.art === 'code') return fehler('code');
            if (++fehlt >= 5) return fehler('vermittlung');
          }
          spaeter(abholen, 1000);
        };
        spaeter(abholen, 1000);
      } catch (e) {
        fehler(e && e.art ? e.art : 'direkt');
      }
    }

    function senden(zuverlaessig, daten, an) {
      if (rolle === 'zweites') { if (glieder.get(1)) weitergeben(glieder.get(1), zuverlaessig, { n: daten, an }); }
      else glieder.forEach(g => { if (g.da && (an === undefined || an === g.nr)) weitergeben(g, zuverlaessig, { n: daten, v: 1 }); });
    }

    function schliessen() {
      if (zu) return;
      glieder.forEach(g => { if (g.da) roh(g, true, { ende: 1 }); });
      zu = true;
      abraeumen();
      const alle = Array.from(glieder.values());
      setTimeout(() => alle.forEach(g => g.pc.close()), 300);
    }

    // Nur Art und Anzahl der Adressen, nie die Adressen selbst.
    function adressen(beschreibung) {
      const zahl = {};
      let anzahl = 0;
      for (const z of (beschreibung ? beschreibung.sdp : '').split('\r\n')) {
        if (z.indexOf('a=candidate:') !== 0) continue;
        const t = z.split(' ');
        const art = /\.local$/i.test(t[4]) ? 'verborgener Name (.local)' : t[4].indexOf(':') >= 0 ? 'IPv6' : 'IPv4';
        const name = art + ', ' + t[2].toUpperCase() + ', ' + t[7];
        zahl[name] = (zahl[name] || 0) + 1;
        anzahl++;
      }
      return { anzahl, arten: Object.keys(zahl).map(k => zahl[k] + ' × ' + k) };
    }

    function einzelheiten() {
      return {
        rolle,
        nummer,
        verbindungen: Array.from(glieder.values()).sort((a, b) => a.nr - b.nr).map(g => ({
          nummer: g.nr,
          verbindung: g.pc.connectionState || '-',
          ice: g.pc.iceConnectionState,
          kanaele: g.schnell.readyState + ' / ' + g.sicher.readyState,
          eigene: adressen(g.pc.localDescription),
          andere: adressen(g.pc.remoteDescription),
        })),
      };
    }

    return {
      einladen, beitreten, los, schliessen, einzelheiten,
      nummer: () => nummer,
      teilnehmer: () => liste.slice(),
      senden: (daten, an) => senden(false, daten, an),
      sendenSicher: (daten, an) => senden(true, daten, an),
    };
  }

  return { neu };
})();
