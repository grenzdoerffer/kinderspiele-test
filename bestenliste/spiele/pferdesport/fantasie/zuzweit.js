// Zu zweit reiten: Code erstellen oder eingeben, das andere Pferd zeigen und gemeinsame Aufgaben (Regeln in duo.js).
// Die Verbindung macht ../verbindung.js, direkt zwischen den beiden Geräten im selben WLAN. Ins Netz geht erst etwas nach einem Tipp
// auf "Code erstellen" oder "Verbinden". Gerät 1 hat den Code erstellt und rechnet die Aufgaben.
(function (w) {
  'use strict';
  const T = w.THREE, B = w.Welt, Duo = w.Duo, P = w.Pferd, $ = id => document.getElementById(id), klemm = (v, a, b) => v < a ? a : v > b ? b : v, wi = a => Math.atan2(Math.sin(a), Math.cos(a));
  const VERSION = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([\d.]+)/) || [])[1] || '';
  const SENDEN = .05, SPAET = 130;      // alle 50 ms ein Paket; das andere Pferd läuft 130 ms hinterher, dafür ruhig
  const TEXTE = {
    vermittlung: 'Das hat nicht geklappt. Ist das Internet an?', code: 'Diesen Code gibt es nicht oder er ist abgelaufen.', gesperrt: 'Zu viele falsche Codes. Bitte 10 Minuten warten.',
    direkt: 'Die Geräte finden sich nicht. Sind beide im selben WLAN? Android-Gerät dabei? Dort in den Einstellungen unter Apps, Chrome, Berechtigungen „Geräte in der Nähe“ zulassen.',
    verloren: 'Die Verbindung ist weg.', beendet: 'Das andere Gerät hat die Verbindung beendet.', version: 'Auf einem Gerät ist noch das alte Spiel. Bitte auf beiden ganz schließen und neu öffnen.'
  };
  const SCHIRME = ['zz-start', 'zz-verbunden', 'zz-code', 'zz-eingabe'], LAND = { tal: 'im grünen Tal', nord: 'im Nordlichtland', hoehle: 'in der Kristallhöhle', kueste: 'an der Abendküste', weite: 'in der wachsenden Welt' };
  const FELDER = { muster: 1, abz: 1, maehne: 1, schweif: 1, horn: 1, fluegel: 1, sattel: 1, reiter: 1, kopfputz: 1, kette: 1, beine: 1, spur: 1, fell: 'fell', zeichen: 'fell', auge: 'auge', mfarbe: 'haar', mfarbe2: 'haar', hfarbe: 'hfarbe', ffarbe: 'haar', ffarbe2: 'haar', sfarbe: 'sfarbe', schfarbe: 'haar' };

  const KLEIN = { muster: 1, schmuck: 1, fell: 'fell', zeichen: 'fell', mfarbe: 'haar', mfarbe2: 'haar', schfarbe: 'haar' };

  // spiel: { D, r, welt, lage, stufe, losreiten(stufe), hin(land, x, z, w), melde, klang, wort, gewonnen(art, stufe, zeit), stall() }
  function neu(spiel) {
    let v = null, da = false, ich = 0, fehlt = false, schirm = '', eingabe = '', suche = false, codeTakt = 0;
    let er = null, duo = null, nr = 0, meinLand = '', fernAlt = false, weltEnde = 0, kommt = 0, gesendet = 0, standUhr = 0, lookAlt = '', kleinAlt = '', lookUhr = 0, pausiert = false;
    const zahlOk = (n, m) => typeof n === 'number' && isFinite(n) && Math.abs(n) <= m;

    // ---------- Bildschirme ----------
    const zeige = id => { schirm = id; SCHIRME.forEach(s => { $(s).hidden = s !== id; }); }, melde = t => SCHIRME.forEach(s => { $(s).querySelector('.zz-meldung').textContent = t || ''; });
    const knopf = () => { $('zuzweit').textContent = da ? 'Verbunden' : 'Zu zweit'; $('zuzweit').classList.toggle('an', da); };
    function trennen() { if (v) { const a = v; v = null; a.schliessen(); } da = false; suche = false; fehlt = false; pausiert = false; clearInterval(codeTakt); aufgabeWeg(); freundWeg(); knopf(); }
    function ende(art) { const war = da, imCode = schirm === 'zz-eingabe'; trennen(); $('duo').hidden = true; if (war) { if (spiel.lage() === 'ritt') spiel.melde('Ihr seid getrennt', TEXTE[art] || TEXTE.verloren, 5000); else spiel.wort(TEXTE[art] || TEXTE.verloren, 4500); if (schirm) zeige(''); return; } if (imCode) { eingabe = ''; malen(); } else zeige('zz-start'); melde(TEXTE[art] || TEXTE.verloren); }
    function verbindungNeu() {
      trennen(); melde('');
      const m = Verbindung.neu({ hoechstens: 2, halten: true,
        beiUnterbrochen: () => { if (v === m && da) { fehlt = true; if (spiel.lage() === 'ritt') spiel.melde('Einen Moment', 'Das andere Gerät ist kurz weg und wird gesucht', 3600); } }, beiWieder: () => { if (v === m && da) { fehlt = false; lookAlt = kleinAlt = ''; if (spiel.lage() === 'ritt') spiel.melde('Wieder da!', '', 1600); } },
        beiCode: (code, sek) => { if (v !== m) return; const bis = Date.now() + sek * 1000; $('zz-code-zahl').textContent = code; const zeit = () => { const n = Math.max(0, Math.ceil((bis - Date.now()) / 1000)); $('zz-code-text').textContent = 'Gib den Code auf dem anderen Gerät ein. Noch ' + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); }; zeit(); codeTakt = setInterval(zeit, 500); },
        beiDazu: () => { if (v === m && m.nummer() === 1) m.los(); }, beiLos: () => { if (v === m) verbunden(m.nummer()); }, beiNachricht: n => { if (v === m && da && n && typeof n === 'object') nachricht(n); },
        beiFehlversuch: a => { if (v === m) melde(TEXTE[a]); }, beiWeg: (n, g) => { if (v === m && da) ende(g || 'verloren'); }, beiCodeZu: g => { if (v === m && g !== 'voll') ende('code'); }, beiFehler: a => { if (v === m) ende(a); } });
      return v = m;
    }
    function verbunden(n) { vonAuswahl = false; clearInterval(codeTakt); da = true; suche = false; ich = n - 1; er = { name: 'Dein Freund', look: null, lage: 'stall', land: 'tal', stufe: '', pause: false, q: [], ab: null, p: null, pferd: null, neig: [0, 0], ph: 0, klein: null, k: null, fohlen: null }; lookAlt = kleinAlt = ''; sicher({ a: 'hallo', v: VERSION }); sicher({ a: 'lage', l: spiel.lage(), s: spiel.stufe(), w: B.L.name }); aussehen(); zeige(''); knopf(); spiel.klang('frei'); spiel.wort('Ihr seid verbunden! Tippt beide auf Losreiten.', 5200); }
    const sicher = m => { if (v && da) v.sendenSicher(m); }, schnell = m => { if (v && da) v.senden(m); };
    function aussehen() { const d = spiel.D(), o = { name: String(d.name).slice(0, 18) }; for (const f in FELDER) o[f] = d[f]; const s = JSON.stringify(o); if (s !== lookAlt) { lookAlt = s; sicher({ a: 'look', d: o }); } const k = spiel.klein(), t = JSON.stringify(k); if (t !== kleinAlt) { kleinAlt = t; sicher({ a: 'klein', d: k }); } }

    // ---------- Nachrichten ----------
    function nachricht(m) {
      if (m.a === 'p') { const q = m.q; if (!Array.isArray(q) || q.length !== 8 || !zahlOk(m.t, 1e15) || !q.every(n => zahlOk(n, 1e6)) || !LAND[m.l]) return; const kl = Array.isArray(m.k) && m.k.length === 12 && m.k.every(n => zahlOk(n, 1e6)) ? m.k : null; const j = Date.now(), ab = j - m.t; er.ab = er.ab === null || ab < er.ab ? ab : er.ab + Math.min(1.5, (ab - er.ab) * .02); if (er.land !== m.l) { er.land = m.l; er.q.length = 0; er.p = null; } const l = er.q; if (l.length && m.t <= l[l.length - 1].t) return; l.push({ t: m.t, q, k: kl }); if (l.length > 14) l.shift(); er.zuletzt = j; return; }
      if (m.a === 'hallo') { if (m.v !== VERSION) ende('version'); return; }
      if (m.a === 'look') { const d = m.d; if (!d || typeof d !== 'object') return; const o = {}; for (const f in FELDER) { const k = FELDER[f]; if (k === 1 ? !P.WAHL[f].some(e => e[0] === d[f]) : !(Number.isInteger(d[f]) && d[f] >= 0 && d[f] < P.WAHL[k].length)) return; o[f] = d[f]; } er.name = typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 18) : 'Dein Freund'; o.name = er.name; er.look = o; freundBauen(); return; }
      if (m.a === 'klein') { const d = m.d; if (d === null) { er.klein = null; kleinWeg(); return; } if (typeof d !== 'object') return; const A = w.Fohlen.AUSSEHEN, o = {}; for (const f in KLEIN) { const k = KLEIN[f]; if (k === 1 ? !A[f].some(e => e[0] === d[f]) : !(Number.isInteger(d[f]) && d[f] >= 0 && d[f] < A[k].length)) return; o[f] = d[f]; } if (![d.gr, d.gl].every(n => zahlOk(n, 1) && n >= 0)) return; o.gr = d.gr; o.gl = d.gl; er.klein = o; kleinBauen(); return; }
      if (m.a === 'lage') { if (!LAND[m.w]) return; const war = er.lage; er.lage = m.l === 'ritt' ? 'ritt' : 'stall'; er.land = m.w; er.stufe = Duo.STUFEN[m.s] ? m.s : ''; if (er.lage !== 'ritt') { er.q.length = 0; er.p = null; er.pause = false; } if (er.lage === 'ritt' && war !== 'ritt') { if (spiel.lage() === 'ritt') { spiel.melde(er.name + ' ist da', 'Tippt auf „Gemeinsam“ für eure Aufgaben', 4200); if (ich === 1 && er.stufe && er.stufe !== spiel.stufe() && !duo) spiel.losreiten(er.stufe); } else spiel.wort(er.name + ' ist losgeritten. Komm mit!', 3600); } return; }
      if (m.a === 'folgt') { if (m.w !== B.L.name) return; kommt = Date.now(); if (spiel.lage() === 'ritt') spiel.melde(er.name + ' reitet dir hinterher', '', 2600); return; }
      if (m.a === 'pause') { er.pause = m.an === true; return; }
      if (m.a === 'wunsch') { if (ich === 0 && Duo.NAME[m.art]) beginnen(m.art); return; }
      if (m.a === 'stopp') { if (ich === 0 && duo && duo.id === m.id) abbrechen(); return; }
      if (ich === 0) return;
      if (m.a === 'duo') { const s = m.s; if (!s || !Duo.NAME[s.art] || !Duo.STUFEN[s.stufe] || !zahlOk(s.n, 20) || !zahlOk(s.id, 1e6)) return; if (duo && s.id < duo.id || s.id === fertigId) return; if (!duo || duo.id !== s.id) { if (m.e) { setze(s); } else return; } else duo = s; if (Array.isArray(m.e)) m.e.slice(0, 8).forEach(e => { if (Array.isArray(e)) ereignis(e[0], e[1]); }); }
    }
    let fertigId = 0;

    // ---------- Das andere Pferd ----------
    const F = new T.Vector3(), stumpf = new T.Frustum(), M4 = new T.Matrix4(), kugel = new T.Sphere(new T.Vector3(), 6), huelle = { x: 0, z: 0, y: 0, r: -1, freund: true }, schild = $('freund');
    function freundBauen() { if (!er.pferd) { er.pferd = P.neu(); er.pferd.male(spiel.welt().maler); er.pferd.pflege.fill(1); } er.pferd.kleide(er.look); if (!er.pferd.g.parent) spiel.welt().szene.add(er.pferd.g); er.pferd.g.visible = false; hinderAn(); }
    // Das Fohlen des anderen Pferdes
    function kleinBauen() { if (!er.fohlen) { er.fohlen = w.Fohlen.gestalt(true); if (!er.fohlen) return; er.fohlen.g.visible = false; spiel.welt().szene.add(er.fohlen.g); } er.fohlen.kleide(er.klein); er.fohlen.setzeStaub(1 - er.klein.gl); er.fohlen.g.scale.setScalar(spiel.kleinMass(er.klein.gr)); }
    function kleinWeg() { if (er && er.fohlen) { er.fohlen.weg(); er.fohlen = null; } }
    function kleinBild(dt, mein) {
      const f = er.fohlen, k = er.k, an = f && k && hier(); mein.neben = an ? { x: k[0], y: k[1], z: k[2] } : null; mein.nebenPferd = hier() ? er.p : null; if (!f) return; if (!an) { f.g.visible = false; return; }
      f.g.position.set(k[0], k[1], k[2]); f.g.rotation.set(k[4], k[3], 0, 'YXZ'); kugel.center.set(k[0], k[1] + .8, k[2]); const kd = spiel.welt().kamera.position.distanceTo(kugel.center); f.g.visible = kd > 1 && kd < 140 && stumpf.intersectsSphere(kugel); if (!f.g.visible) return;
      const fl = k[11] | 0; f.hatFluegel = !!(fl & 2); f.offen = k[9]; f.luft = k[10]; f.schwimmt = fl & 1; w.Fohlen.gang(f, Math.max(0, k[5]), dt); f.u.uK.value = k[6]; f.u.uD.value = k[7]; f.u.uS.value = k[8];
    }
    function hinderAn() { const h = spiel.welt().hindernis; if (!h.includes(huelle)) h.push(huelle); }
    function freundWeg() { schild.hidden = true; kleinWeg(); if (spiel.r()) spiel.r().neben = spiel.r().nebenPferd = null; const h = spiel.welt() && spiel.welt().hindernis; if (h) { const i = h.indexOf(huelle); if (i >= 0) h.splice(i, 1); } if (er && er.pferd) { const g = er.pferd.g, q = er.pferd.reiter(); if (q) er.pferd.kleide(Object.assign({}, er.look, { reiter: 'ohne' })); if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.isMesh && o.material) [].concat(o.material).forEach(m => m.dispose()); }); } er = null; }
    // Zwischen zwei Paketen gleichmäßig weiterziehen; fehlt eins, kurz geradeaus weiter
    function ortBerechnen() {
      const l = er.q; if (!l.length) return; const t = Date.now() - er.ab - SPAET; let i = l.length - 1; while (i > 0 && l[i - 1].t > t) i--; const b = l[i], a = l[i - 1] || b; let q, k = b.k;
      if (t >= b.t || a === b) { const e = klemm((t - b.t) / 1000, 0, .3); q = b.q.slice(); q[0] -= Math.sin(q[3]) * q[4] * e; q[2] -= Math.cos(q[3]) * q[4] * e; if (q[7] & 1) q[1] += klemm(q[6], -6, 6) * e; if (k) { k = k.slice(); k[0] -= Math.sin(k[3]) * k[5] * e; k[2] -= Math.cos(k[3]) * k[5] * e; } }
      else { const f = klemm((t - a.t) / (b.t - a.t), 0, 1); q = a.q.map((n, k) => n + (b.q[k] - n) * f); q[3] = a.q[3] + wi(b.q[3] - a.q[3]) * f; q[7] = f < .5 ? a.q[7] : b.q[7]; if (Math.hypot(b.q[0] - a.q[0], b.q[2] - a.q[2]) > 12) q = b.q.slice(); if (a.k && b.k && Math.hypot(b.k[0] - a.k[0], b.k[2] - a.k[2]) < 4) { k = a.k.map((n, i) => n + (b.k[i] - n) * f); k[3] = a.k[3] + wi(b.k[3] - a.k[3]) * f; k[11] = b.k[11]; } }
      er.k = k;
      const fl = q[7] | 0; er.p = { x: q[0], y: q[1], z: q[2], w: q[3], tempo: q[4], lenk: q[5], vy: q[6], luft: !!(fl & 1), fliegt: !!(fl & 2), schlaegt: !!(fl & 4), schwimmt: !!(fl & 8), innen: !!(fl & 16) };
    }
    const hier = () => !!(er && er.lage === 'ritt' && er.p && er.land === B.L.name);
    // Das andere Pferd ist in einer anderen Welt: Knopf zum Hinterherreiten, niemand wird ungefragt mitgenommen
    const FOLGE = { nord: 1, hoehle: 2, kueste: 3 }, fern = () => !!(er && er.lage === 'ritt' && er.land !== B.L.name), dahinter = () => da && fern() && FOLGE[er.land] > FOLGE[B.L.name];
    const fernText = () => spiel.melde(er.name + ' ist ' + LAND[er.land], (Date.now() - weltEnde < 1500 ? 'Eure Aufgabe ist beendet. ' : '') + 'Tippe auf „Hinterherreiten“', 5200);
    function folgenBild(r) {
      const f = da && fern() && !r.pr, k = $('folgen'), aus = !f || Date.now() - kommt < 6000; if (k.hidden !== aus) k.hidden = aus; if (r.pr) return; k.disabled = !!f && !er.p;
      if (meinLand !== B.L.name) { meinLand = B.L.name; fernAlt = f ? er.land : ''; return; }         // selbst losgezogen: nur der Knopf
      const jetzt = f ? er.land : ''; if (jetzt !== fernAlt) { fernAlt = jetzt; if (f) { spiel.klang('tipp'); fernText(); } }
    }
    const hinter = () => { if (!hinMoeglich()) return; spiel.klang('wahl'); $('duo').hidden = true; const p = er.p; sicher({ a: 'folgt', w: er.land }); spiel.hin(er.land, p.x, p.z, p.w, true); };
    function freundBild(dt, mein) {
      ortBerechnen(); const p = er.p, an = hier() && er.pferd; huelle.r = -1; if (!an) { if (er.pferd) er.pferd.g.visible = false; schild.hidden = true; return; }
      const wt = spiel.welt(), k = wt.kamera, g = er.pferd.g, s = Math.sin(p.w), c = Math.cos(p.w), d = Math.hypot(p.x - mein.x, p.z - mein.z); huelle.x = p.x; huelle.z = p.z; huelle.y = p.y; huelle.r = p.luft || mein.luft || p.innen || B.imTunnel(p.x, p.z) ? -1 : .75;
      const vorn = p.luft ? 0 : Math.max(-1.32, B.boden(p.x - s * .55, p.z - c * .55, p.y + .5)), hint = p.luft ? 0 : Math.max(-1.32, B.boden(p.x + s * .7, p.z + c * .7, p.y + .5)), nk = p.luft ? (p.fliegt ? klemm(p.vy * .035, -.2, .22) : 0) : klemm(Math.atan2(vorn - hint, 1.25), -.55, .55), rk = -p.lenk * klemm(p.tempo / 14, 0, 1) * (p.fliegt ? .42 : .11), f = 1 - Math.exp(-dt * 9); er.neig[0] += (nk - er.neig[0]) * f; er.neig[1] += (rk - er.neig[1]) * f;
      g.position.set(p.x, p.y, p.z); g.rotation.set(er.neig[0], p.w, er.neig[1], 'YXZ'); k.updateMatrixWorld(); M4.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); stumpf.setFromProjectionMatrix(M4); kugel.center.set(p.x, p.y + 1.4, p.z); const kd = k.position.distanceTo(kugel.center); g.visible = kd > 2.2 && kd < 260 && stumpf.intersectsSphere(kugel);
      if (g.visible) { er.pferd.bewege(dt, { rueck: p.tempo < -.1, tempo: p.luft ? p.tempo : Math.max(Math.abs(p.tempo), Math.abs(p.lenk) > .3 ? 1.1 : 0), dreh: p.lenk, luft: p.luft, steigt: p.vy, fliegt: p.fliegt, schlaegt: p.schlaegt, schwimmt: p.schwimmt }); er.pferd.abstand(kd); const q = er.pferd.reiter(); if (q) q.zeig(true); g.updateMatrixWorld(true); }
      // Namensschild über dem Pferd
      F.set(p.x, p.y + 3.5, p.z).project(k); const sicht = F.z < 1 && Math.abs(F.x) < 1.02 && F.y < 1.05 && F.y > -1 && kd > 5; schild.hidden = !sicht; if (sicht) { schild.style.transform = 'translate(-50%,-100%) translate(' + ((F.x * .5 + .5) * innerWidth).toFixed(1) + 'px,' + ((.5 - F.y * .5) * innerHeight).toFixed(1) + 'px)'; const t = er.name + (er.pause ? ' macht Pause' : fehlt ? ' wird gesucht' : d > 60 ? ', ' + Math.round(d / 10) * 10 + ' m' : ''); if (schild.textContent !== t) schild.textContent = t; }
    }

    // ---------- Gemeinsame Aufgaben ----------
    let teile = null; const PAAR = ['#a56cff', '#2fd8c8'];
    const beginnen = art => { if (ich !== 0 || !da || duo || B.L.name !== 'tal') return; const s = Duo.neu(art, spiel.stufe() || 'leicht', ++nr); setze(s); schicke([['neu', art]]); ereignis('neu', art); };
    function setze(s) { bauWeg(); duo = s; const r = spiel.r(); if (r && r.pr) r.aufhoeren(); $('duo').hidden = true; }
    function schicke(e) { if (ich === 0 && duo) (e ? sicher : schnell)({ a: 'duo', s: duo, e }); }
    const abbrechen = () => { if (!duo) return; if (ich !== 0) { sicher({ a: 'stopp', id: duo.id }); return; } const e = [['verloren', { art: duo.art, grund: 'ab' }]]; schicke(e); ereignis(e[0][0], e[0][1]); };
    function aufgabeWeg() { if (!duo && !teile) return; if (duo) fertigId = duo.id; duo = null; bauWeg(); const r = spiel.r(); if (r) { r.getragen = false; r.sperre = r.uhr + 5; } }
    function ereignis(n, e) {
      if (!duo) return; const wt = spiel.welt(), r = spiel.r(), name = er.name, wo = (x, y, z, m, f, t) => wt.spruehen(F.set(x, y, z), m, t || 3, f, 1.4, .3);
      if (n === 'neu') { spiel.klang('beginn'); spiel.melde(Duo.NAME[duo.art], Duo.KURZ[duo.art], 4600); }
      else if (n === 'los') { spiel.klang('beginn'); spiel.melde('Los geht es!', duo.art === 'sterne' ? (ich === duo.flieger ? 'Du fliegst, ' + name + ' sucht unten' : name + ' fliegt, du suchst unten') : duo.art === 'formation' ? 'Bleibt nebeneinander' : Duo.KURZ[duo.art], 3800); }
      else if (n === 'stein') spiel.klang('tipp');
      else if (n === 'paar') { spiel.klang('rune', duo.n + 1); spiel.melde('Geschafft!', 'Zu den nächsten Steinen', 2200); }
      else if (n === 'torAuf') { spiel.klang('frei'); spiel.melde('Das Sternentor ist offen!', 'Reitet beide hindurch', 3600); wo(Duo.TOR[0], B.hoehe(Duo.TOR[0], Duo.TOR[1]) + 3, Duo.TOR[1], 120, '#d9b8ff', 5); }
      else if (n === 'durch') { spiel.klang('ring', 2); wo(Duo.TOR[0], B.hoehe(Duo.TOR[0], Duo.TOR[1]) + 2, Duo.TOR[1], 50, PAAR[e === 1 ? 1 : 0]); }
      else if (n === 'stern') { const s = Duo.STERNE[duo.n]; spiel.klang('kristall'); if (s) wo(s[0], B.hoehe(s[0], s[1]) + s[2], s[1], 70, '#ffd98a'); spiel.melde('Der Stern fällt!', ich === duo.flieger ? (duo.stufe === 'leicht' ? '' : 'Sag ' + name + ', wo er liegt') : duo.stufe === 'leicht' ? 'Hol ihn dir' : name + ' weiß, wo er liegt', 2600); }
      else if (n === 'gefangen') { spiel.klang('kristall'); if (r) wo(r.x, r.y + 1.6, r.z, 30, '#ffe9a0', 2); }
      else if (n === 'wechsel') { spiel.klang('frei'); spiel.melde('Jetzt wird getauscht!', ich === duo.flieger ? 'Nun fliegst du' : 'Nun suchst du unten', 4000); }
      else if (n === 'spur') { spiel.klang('rune', duo.n + 1); spiel.melde(Duo.siehtSpur(duo, ich) ? 'Du siehst die Spur' : name + ' sieht die Spur', Duo.siehtSpur(duo, ich) ? 'Reite voraus und zeig den Weg' : 'Reite mit', 3000); }
      else if (n === 'letzte') { spiel.klang('rune', duo.n + 1); spiel.melde('Dort ist das Fohlen!', 'Reitet langsam hin und bleibt stehen', 4200); }
      else if (n === 'ring' && e) { spiel.klang('ring', klemm(e.n | 0, 0, 7)); const q = Duo.ringPaare()[klemm(e.n | 0, 0, 7)].r[e.i === 1 ? 1 : 0]; wo(q[0], q[1], q[2], 60, PAAR[e.i === 1 ? 1 : 0], 4.5); }
      else if (n === 'zusammen') { spiel.klang('sauber'); spiel.melde('Zusammen!', '', 1100); } else if (n === 'getrennt') spiel.melde('Zu weit auseinander', 'Bleibt nebeneinander', 1800);
      else if (n === 'geschafft') { const art = duo.art, s = duo.stufe, z = zahlOk(e && e.zeit, 1e5) ? e.zeit : 0; if (r) for (const f of ['#ffd98a', '#c9a2ff', '#7fe0d2']) wt.spruehen(F.set(r.x, r.y + 2.5, r.z), 70, 6, f, 2, .6); spiel.klang('geschafft'); aufgabeWeg(); spiel.gewonnen(art, s, z); }
      else if (n === 'verloren') { spiel.klang(e && e.grund === 'ab' ? 'tipp' : 'verloren'); const g = e && e.grund; aufgabeWeg(); if (g === 'welt') { weltEnde = Date.now(); if (fern() && spiel.lage() === 'ritt' && meinLand === B.L.name && B.L.name === 'tal') fernText(); else spiel.melde('Eure Aufgabe ist beendet', 'Im grünen Tal könnt ihr neu beginnen', 4200); return; } spiel.melde(g === 'ab' ? 'Abgebrochen' : g === 'zeit' ? 'Die Zeit ist um' : 'Fast geschafft', g === 'ab' ? 'Ihr könnt frei weiterreiten' : g === 'getrennt' ? 'Fliegt öfter gleichzeitig durch eure Ringe' : 'Versucht es gleich noch einmal', 3800); }
    }

    // Bilder der Aufgaben, erst beim Beginn gebaut
    const weg = g => { if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.isMesh || o.isSprite) { if (o.isMesh) o.geometry.dispose(); [].concat(o.material).forEach(m => m.dispose()); } }); };
    function bauWeg() { if (!teile) return; teile.alle.forEach(weg); const h = spiel.welt().hindernis; teile.hinder.forEach(x => { const i = h.indexOf(x); if (i >= 0) h.splice(i, 1); }); if (teile.fohlen) teile.fohlen.weg(); teile = null; }
    const leucht = (f, a) => new T.MeshBasicMaterial({ color: f, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const sternForm = () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + Math.PI / 2, q = i % 2 ? .46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 3 }); g.translate(0, 0, -.08); return g; };
    function bauen() {
      const wt = spiel.welt(), sz = wt.szene, t = teile = { art: duo.art, alle: [], hinder: [], n: -1 }, auf = o => { if (!o.parent) sz.add(o); t.alle.push(o); return o; }, t0 = Duo.TREFF[duo.art];
      t.treff = auf(wt.lichtsaeule(t0[0], B.hoehe(t0[0], t0[1]) - 1, t0[1], 2.6, 46, Duo.FARBE[duo.art], .42));
      if (duo.art === 'tor') {
        t.steine = [0, 1].map(() => { const g = new T.Group(), p = new T.Mesh(new T.CylinderGeometry(2.7, 3, .9, 48), new T.MeshStandardMaterial({ color: '#8d8799', roughness: .75 })), ri = new T.Mesh(new T.TorusGeometry(2.35, .09, 10, 72), new T.MeshStandardMaterial({ color: '#c9a2ff', emissive: '#b98cff', emissiveIntensity: .3, roughness: .4 })), st = new T.Mesh(sternForm(), new T.MeshStandardMaterial({ color: '#d9c4ff', emissive: '#b98cff', emissiveIntensity: .3, roughness: .35, metalness: .2 })); p.position.y = -.43; p.receiveShadow = true; ri.rotation.x = st.rotation.x = -Math.PI / 2; ri.position.y = .02; st.position.y = .01; st.scale.set(1.35, 1.35, .3); const sa = wt.lichtsaeule(0, 0, 0, 2.2, 14, '#a883e6', .3); sa.position.set(0, 7, 0); g.add(p, ri, st, sa); g.userData = { ri: ri.material, st: st.material, sa: sa.material.uniforms.uA, a: 0 }; return auf(g); });
        const h = wt.hindernis, n = h.length; t.tor = auf(wt.tor(Duo.TOR[0], Duo.TOR[1], .35, B.hoehe(Duo.TOR[0], Duo.TOR[1]), '#c9a2ff')); t.hinder = h.slice(n); t.vorhang = auf(new T.Mesh(new T.CircleGeometry(2.55, 48), leucht('#a878ff', 0))); t.vorhang.position.set(Duo.TOR[0], B.hoehe(Duo.TOR[0], Duo.TOR[1]) + 2.6, Duo.TOR[1]); t.vorhang.rotation.y = .35;
      } else if (duo.art === 'sterne') {
        const m = new T.MeshStandardMaterial({ color: '#ffd46a', emissive: '#ffb52e', emissiveIntensity: .75, roughness: .3, metalness: .35 }); t.stern = auf(new T.Group()); t.stern.add(new T.Mesh(sternForm(), m), wt.schein('#ffcf70', 7)); t.unten = auf(wt.lichtsaeule(0, 0, 0, 1, 22, '#ffd98a', .55)); t.flug = 1; t.von = new T.Vector3();
      } else if (duo.art === 'faehrte') {
        const huf = new T.TorusGeometry(.2, .065, 6, 20, 4.4); huf.rotateZ(-Math.PI / 2 - 2.2); huf.rotateX(-Math.PI / 2); t.spur = auf(new T.InstancedMesh(huf, new T.MeshBasicMaterial({ color: '#c8ffe0' }), 60)); t.licht = auf(new T.InstancedMesh(new T.SphereGeometry(.075, 10, 8), new T.MeshBasicMaterial({ color: '#b9ffd9' }), 60)); t.spur.frustumCulled = t.licht.frustumCulled = false;
        t.ende = auf(wt.lichtsaeule(0, 0, 0, 1.6, 30, '#9ff0c0', .5)); const f = w.Fohlen && w.Fohlen.gestalt(); if (f) { t.fohlen = f; f.g.scale.setScalar(.8); sz.add(f.g); f.g.visible = false; }
      } else t.ringe = Duo.ringPaare().map(q => q.r.map((p, i) => { const o = wt.ring(new T.Vector3(...p), new T.Vector3(...q.d), Duo.STUFEN[duo.stufe].ring); o.m.color.set(PAAR[i]); o.m.emissive.set(PAAR[i]); o.i.color.set(PAAR[i]); auf(o.g); return o; }));
    }
    const OBEN = new T.Vector3(0, 1, 0), mat = new T.Matrix4(), qu = new T.Quaternion(), eul = new T.Euler(), eins_ = new T.Vector3(1, 1, 1);
    function spurLegen(t) { const a = Duo.WEG[duo.n], b = Duo.WEG[duo.n + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, bieg = (duo.n % 2 ? 1 : -1) * Math.min(6, L * .16), n = Math.min(60, Math.floor(L / 1.1)); for (let i = 0; i < 60; i++) { if (i >= n) { mat.makeScale(0, 0, 0); t.spur.setMatrixAt(i, mat); t.licht.setMatrixAt(i, mat); continue; } const q = (i + .5) / n, c = Math.sin(q * Math.PI) * bieg + (i % 2 ? .24 : -.24), x = a[0] + dx * L * q - dz * c, z = a[1] + dz * L * q + dx * c, y = B.hoehe(x, z); eul.set(0, Math.atan2(-dx, -dz), 0); mat.compose(F.set(x, y + .16, z), qu.setFromEuler(eul), eins_); t.spur.setMatrixAt(i, mat); mat.makeTranslation(x, y + .75 + .12 * Math.sin(i * 1.7), z); t.licht.setMatrixAt(i, mat); } t.spur.instanceMatrix.needsUpdate = t.licht.instanceMatrix.needsUpdate = true; }
    let uhr = 0; function aufgabenBild(dt) {
      if (B.L.name !== 'tal') { if (teile) teile.alle.forEach(o => { o.visible = false; }); return; } if (!teile) bauen(); const t = teile, s = duo, lf = s.lage === 'laeuft', f = Math.min(1, dt * 5); uhr += dt; t.treff.visible = s.lage === 'treff';
      if (s.art === 'tor') {
        const q = Duo.PAARE[Math.min(s.n, Duo.PAARE.length - 1)]; t.steine.forEach((g, k) => { g.visible = lf && !s.offen; if (g.userData.n !== s.n) { g.userData.n = s.n; const X = q[k][0], Z = q[k][1]; F.set(B.hoehe(X - 2, Z) - B.hoehe(X + 2, Z), 4, B.hoehe(X, Z - 2) - B.hoehe(X, Z + 2)).normalize(); g.quaternion.setFromUnitVectors(OBEN, F); g.position.set(X, B.hoehe(X, Z) + .06, Z); } const u = g.userData, an = s.hell[k] > 0 ? 1 : 0; u.a += (an - u.a) * f; u.ri.emissiveIntensity = u.st.emissiveIntensity = .12 + u.a * .45 + s.lade * .3; u.sa.value = .1 + u.a * .16; });
        t.tor.visible = true; t.vorhang.material.opacity += ((s.offen ? .42 + .05 * Math.sin(uhr * 1.4) : 0) - t.vorhang.material.opacity) * Math.min(1, dt * 2); t.vorhang.visible = t.vorhang.material.opacity > .01;
      } else if (s.art === 'sterne') {
        const e = Duo.STERNE[Math.min(s.n, Duo.STERNE.length - 1)], y0 = B.hoehe(e[0], e[1]) + e[2]; if (!s.boden) { t.stern.position.set(e[0], y0 + Math.sin(uhr * 1.3) * .25, e[1]); t.flug = 0; t.stern.scale.setScalar(1.25); } else { t.flug = Math.min(1, t.flug + dt / 1.4); const q = t.flug, yb = B.hoehe(s.bx, s.bz) + 1.1; t.stern.position.set(e[0] + (s.bx - e[0]) * q, y0 + (yb - y0) * q * q, e[1] + (s.bz - e[1]) * q); t.stern.scale.setScalar(1.25 - .55 * q); }
        t.stern.rotation.y = uhr * .9; const sehe = Duo.siehtStern(s, ich); t.stern.visible = lf && (!s.boden || sehe || t.flug < .45 || !!(spiel.r() && Math.hypot(spiel.r().x - s.bx, spiel.r().z - s.bz) < (s.stufe === 'schwer' ? 9 : 15))); t.unten.visible = lf && !!s.boden && sehe && t.flug >= 1; if (t.unten.visible) t.unten.position.set(s.bx, B.hoehe(s.bx, s.bz) + 10, s.bz);
      } else if (s.art === 'faehrte') {
        if (t.n !== s.n) { t.n = s.n; spurLegen(t); } const sehe = lf && Duo.siehtSpur(s, ich); t.spur.visible = t.licht.visible = sehe; const letzte = s.n + 1 >= Duo.STUFEN[s.stufe].spuren, q = Duo.WEG[s.n + 1], ne = spiel.r() && Math.hypot(spiel.r().x - q[0], spiel.r().z - q[1]) < 14; t.ende.visible = lf && !!ne && !letzte; if (t.ende.visible) t.ende.position.set(q[0], B.hoehe(q[0], q[1]) + 14, q[1]);
        if (t.fohlen) { const g = t.fohlen.g; g.visible = lf && letzte; if (letzte) { const r = spiel.r(), y = B.hoehe(q[0], q[1]); g.position.set(q[0], y + (s.lade > .2 ? Math.abs(Math.sin(uhr * 5)) * .25 : 0), q[1]); if (r) g.rotation.y += wi(Math.atan2(-(r.x - q[0]), -(r.z - q[1])) - g.rotation.y) * Math.min(1, dt * 2); w.Fohlen.gang(t.fohlen, 0, dt); } }
      } else t.ringe.forEach((l, n) => l.forEach((o, i) => { const jetzt = lf && n === s.n && !s.durch[i]; o.g.visible = lf && n >= s.n && n < s.n + 3 && !(n === s.n && s.durch[i]); o.m.emissiveIntensity += ((jetzt ? (i === ich ? 1.1 : .5) : .12) - o.m.emissiveIntensity) * f; o.i.opacity += ((jetzt && i === ich ? .20 : .03) - o.i.opacity) * f; }));
    }

    // ---------- Je Bild ----------
    // Vor dem Reiten rechnen: Aufgabe (Gerät 1) und Zauberwind für Pferde ohne Flügel
    function rechne(dt) {
      if (!da) return; const r = spiel.r(); if (duo) { r.sperre = r.uhr + 5; const tr = Duo.traegt(duo, ich) && !r.kann.fluegel && B.L.name === 'tal'; if (r.getragen !== tr) r.getragen = tr; }
      // Reitet einer in eine andere Welt, ist die gemeinsame Aufgabe zu Ende, sonst liefe nur die Zeit ab
      if (duo && ich === 0 && (B.L.name !== 'tal' || (er.lage === 'ritt' && er.land !== 'tal'))) { const e = [['verloren', { art: duo.art, grund: 'welt' }]]; schicke(e); ereignis(e[0][0], e[0][1]); }
      if (duo && ich === 0) { const ev = [], mein = B.L.name === 'tal' ? r : null, sein = hier() && B.L.name === 'tal' && !er.pause && !fehlt && Date.now() - er.zuletzt < 1500 ? er.p : null, s = duo; Duo.schritt(s, dt, [mein, sein], (n, e) => ev.push([n, e])); if (ev.length) { schicke(ev); ev.forEach(e => ereignis(e[0], e[1])); } standUhr -= dt; if (standUhr <= 0 && duo) { standUhr = .2; schicke(null); } }
    }
    function bild(dt) {
      const g = $('gemeinsam'), r = spiel.r(), aus = !da || !!duo || !!r.pr; if (g.hidden !== aus) g.hidden = aus; folgenBild(r); if (!da) return; gesendet += dt; lookUhr -= dt; if (lookUhr <= 0) { lookUhr = 1; aussehen(); if (!$('duo').hidden) wortSchirm(); }
      if (gesendet >= SENDEN) { gesendet %= SENDEN; const f = n => Math.round(n * 1000) / 1000; schnell({ a: 'p', t: Date.now(), l: B.L.name, q: [f(r.x), f(r.y), f(r.z), f(wi(r.w)), f(r.rueck > .1 ? -r.rueck : r.tempo), f(r.lenk), f(r.vy), (r.luft ? 1 : 0) | (r.fliegt ? 2 : 0) | (r.schlaegt ? 4 : 0) | (r.schwimmt ? 8 : 0) | (r.innen ? 16 : 0)], k: (spiel.kleinOrt() || []).map(f) }); }
      freundBild(dt, r); kleinBild(dt, r); if (duo) aufgabenBild(dt);
    }

    // ---------- Knöpfe ----------
    const wortSchirm = () => { $('duo-hin').textContent = er ? 'Zu ' + er.name + ' reiten' : ''; $('duo-hin').disabled = !er || er.lage !== 'ritt' || !er.p; const t = B.L.name === 'tal', bei = er && er.lage === 'ritt' && er.land === 'tal'; document.querySelectorAll('#duo [data-duo]').forEach(b => { b.disabled = !t || !bei; }); $('duo-text').textContent = !er ? '' : er.lage !== 'ritt' ? er.name + ' ist noch im Stall.' : !t ? 'Eure gemeinsamen Aufgaben warten im grünen Tal.' : !bei ? er.name + ' ist gerade ' + LAND[er.land] + '.' : 'Such eine Aufgabe für euch beide aus.'; };
    $('zuzweit').addEventListener('click', () => { spiel.klang('tipp'); melde(''); zeige(da ? 'zz-verbunden' : 'zz-start'); });
    $('gemeinsam').addEventListener('click', () => { spiel.klang('tipp'); spiel.loslassen(); wortSchirm(); $('duo').hidden = false; });
    $('duo-zurueck').addEventListener('click', () => { spiel.klang('tipp'); $('duo').hidden = true; });
    $('duo-hin').addEventListener('click', hinter); $('folgen').addEventListener('click', () => { spiel.loslassen(); hinter(); });
    const hinMoeglich = () => er && er.lage === 'ritt' && er.p;
    document.querySelectorAll('#duo [data-duo]').forEach(b => b.addEventListener('click', () => { spiel.klang('wahl'); $('duo').hidden = true; if (ich === 0) beginnen(b.dataset.duo); else sicher({ a: 'wunsch', art: b.dataset.duo }); }));
    // Von der Startseite über "Zu zweit" geöffnet: Der Code-Schirm kommt von selbst, "Zurück" führt wieder zur Wahl
    let vonAuswahl = /[?&]zuzweit\b/.test(location.search); const auswahlWeg = '../index.html?v=202701011427';
    const zurueck = () => { spiel.klang('tipp'); if (schirm === 'zz-start' && vonAuswahl) { location.replace(auswahlWeg + '&zuzweit'); return; } if (schirm === 'zz-start' || schirm === 'zz-verbunden') zeige(''); else { trennen(); melde(''); zeige('zz-start'); } };
    SCHIRME.forEach(s => $(s + '-zurueck').addEventListener('click', zurueck)); $('zz-weiter').addEventListener('click', () => zeige('')); $('zz-trennen').addEventListener('click', () => { spiel.klang('tipp'); trennen(); melde(''); zeige('zz-start'); });
    const malen = () => { $('zz-eingabe-zahl').textContent = (eingabe + '····').slice(0, 4); $('zz-verbinden').disabled = eingabe.length !== 4 || suche; $('zz-verbinden').textContent = suche ? 'Verbinde …' : 'Verbinden'; }, taste = t => { if (suche) return; if (t === 'weg') eingabe = eingabe.slice(0, -1); else if (eingabe.length < 4) eingabe += t; melde(''); malen(); };
    const verbinde = () => { if (eingabe.length !== 4 || suche) return; const m = verbindungNeu(); suche = true; malen(); m.beitreten(eingabe); };
    $('zz-erstellen').addEventListener('click', () => { const m = verbindungNeu(); $('zz-code-zahl').textContent = '····'; $('zz-code-text').textContent = 'Einen Moment …'; zeige('zz-code'); m.einladen(); });
    $('zz-eingeben').addEventListener('click', () => { eingabe = ''; melde(''); malen(); zeige('zz-eingabe'); }); $('zz-verbinden').addEventListener('click', verbinde);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'weg'].forEach(t => { const b = document.createElement(t ? 'button' : 'span'); if (t) { b.type = 'button'; b.dataset.taste = t; b.textContent = t === 'weg' ? '⌫' : t; if (t === 'weg') b.setAttribute('aria-label', 'Löschen'); b.addEventListener('click', () => taste(t)); } $('zz-tasten').appendChild(b); });
    window.addEventListener('keydown', e => { if (!$('duo').hidden && e.key === 'Escape') { e.stopImmediatePropagation(); $('duo').hidden = true; return; } if (!schirm) return; e.stopImmediatePropagation(); if (e.repeat) return; if (e.key === 'Escape') zurueck(); else if (schirm !== 'zz-eingabe') return; else if (/^[0-9]$/.test(e.key)) taste(e.key); else if (e.key === 'Backspace') taste('weg'); else if (e.key === 'Enter') { e.preventDefault(); verbinde(); } }, true);

    return {
      dahinter, beginnt: () => { if (vonAuswahl && !da) { melde(''); zeige('zz-start'); } }, an: () => da, erster: () => ich === 0, aufgabe: () => duo, freund: () => er, schirm: () => schirm, rechne, bild, abbrechen,
      text: () => duo ? (B.L.name === 'tal' ? Duo.text(duo, ich, er.name) : 'Eure Aufgabe wartet im grünen Tal') : '', ziel: p => duo && B.L.name === 'tal' ? Duo.ziel(duo, ich, p) : null,
      lage: () => { sicher({ a: 'lage', l: spiel.lage(), s: spiel.stufe(), w: B.L.name }); }, pause: an => { if (an !== pausiert) { pausiert = an; sicher({ a: 'pause', an }); } }, stufe: () => da && er.lage === 'ritt' ? er.stufe : '', platz: () => da ? { x: B.L.start.x + (ich ? 1.7 : -1.7), z: B.L.start.z, w: B.L.start.w } : null,
      // Wechsel der Landschaft: erst alles Eigene herausnehmen, danach das andere Pferd wieder hinein
      vorLand: () => { bauWeg(); if (er && er.pferd && er.pferd.g.parent) er.pferd.g.parent.remove(er.pferd.g); if (er && er.fohlen && er.fohlen.g.parent) er.fohlen.g.parent.remove(er.fohlen.g); }, nachLand: () => { if (er && er.fohlen) { er.fohlen.g.visible = false; spiel.welt().szene.add(er.fohlen.g); } if (er && er.pferd) { spiel.welt().szene.add(er.pferd.g); er.pferd.male(spiel.welt().maler); er.pferd.g.visible = false; hinderAn(); } },
      karte: (g, X) => { if (duo && duo.lage !== 'ende') { const z = Duo.ziel(duo, ich, spiel.r()); if (z) { g.fillStyle = '#fff'; g.strokeStyle = '#11161c'; g.lineWidth = 2; g.beginPath(); g.arc(X(z.x), X(z.z), 8, 0, 7); g.fill(); g.stroke(); } } if (!hier()) return; const p = er.p; g.save(); g.translate(X(p.x), X(p.z)); g.rotate(-p.w); g.fillStyle = '#ffd98a'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    };
  }
  w.FantasieZuZweit = { neu };
})(window);
