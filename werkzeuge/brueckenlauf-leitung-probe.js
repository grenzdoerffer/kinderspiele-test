// BRÜCKENLAUF, Leitung nur für die private Probe auf claude.ai: Dort ist WebRTC gesperrt, deshalb laufen die Nachrichten über den
// gemeinsamen Raum der Seite. Gleiche Bedienung wie leitung.js. Jedes Gerät hält seine letzten Nachrichten gezählt bereit, so geht keine verloren.
'use strict';
window.BL_PROBE = true;
window.BL.Leitung = {
  neu(r) {
    let raum = null, zu = false, rolle = 0, nr = 0, post = [], da = null, zuletzt = 0, war = false, weg = false, uhr = 0;
    const ich = Math.random().toString(36).slice(2, 10);
    const ende = art => { if (!zu) { schliessen(); r.ende(art); } };
    const zeige = () => { if (raum) raum.presence({ rolle, ich, post: post.slice(-6), fuer: da }).catch(() => {}); };
    function schliessen() { if (zu) return; zu = true; clearTimeout(uhr); if (raum) { const x = raum; x.presence({ ende: 1 }).catch(() => {}); setTimeout(() => x.leave().catch(() => {}), 400); } }
    function leute({ peers }) {
      if (zu) return;
      const p = peers.find(q => !q.sameTab && q.presence.rolle === 3 - rolle && q.presence.ich);
      if (!p) { if (war && !weg) { weg = true; r.unterbrochen(); } return; }
      const a = p.presence;
      if (a.ende) { if (da === a.ich) ende('beendet'); return; }
      if (da !== a.ich) {                                      // neues Gerät (oder die Seite dort neu geladen)
        da = a.ich; zuletzt = 0; nr = 0; post = []; war = true; weg = false; clearTimeout(uhr); zeige(); r.verbunden(rolle);
      } else if (weg) { weg = false; zeige(); r.wieder(); }
      if (a.fuer !== ich || !Array.isArray(a.post)) return;    // gilt noch dem Gerät davor
      for (const e of a.post) if (e && e.s > zuletzt) { zuletzt = e.s; r.nachricht(e.m); if (zu) return; }
    }
    async function rein(code, meine) {
      rolle = meine;
      try {
        const room = await window.claude.use('room');
        if (!room) return ende('vermittlung');
        raum = await room.join('brueckenlauf-' + code);
        if (zu) return raum.leave();
        await raum.presence({ rolle, ich, post: [], fuer: null });
        raum.onPeers(leute, () => ende('verloren'));
        if (meine === 1) r.code(code); else uhr = setTimeout(() => { if (!war) ende('code'); }, 12000);
      } catch (e) { ende('vermittlung'); }
    }
    return { einladen: () => rein(String(1000 + Math.floor(Math.random() * 9000)), 1), beitreten: c => rein(c, 2), senden(m) { post.push({ s: ++nr, m }); if (post.length > 6) post.shift(); zeige(); }, schliessen };
  }
};
