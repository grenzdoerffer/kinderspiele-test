// BRÜCKENLAUF, Ablauf und Bedienung.
// Genau ein Gerät führt (allein oder das linke iPad): Es würfelt, prüft jeden Zug und meldet jedes Ereignis samt Spielstand. Beide Geräte
// spielen dieselben Ereignisse nacheinander ab. Das rechte iPad schickt nur Wünsche ("würfeln", "diesen Zug").
'use strict';
(function () {
  const L = BL.Logik, R = BL.Brett, M = BL.Malen, K = BL.Klang, $ = i => document.getElementById(i);
  const warte = ms => new Promise(r => setTimeout(r, ms * tempo));
  const tempo = /[?&]schnell/.test(location.search) ? 0.05 : 1;                 // nur zum Prüfen am PC
  const LAGER_SPIEL = 'kinderspiele.brueckenlauf.spiel', LAGER_WAHL = 'kinderspiele.brueckenlauf.wahl';
  const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const merke = (k, w) => { try { if (w) localStorage.setItem(k, JSON.stringify(w)); else localStorage.removeItem(k); } catch (e) { /* ohne Speicher geht es auch */ } };
  const wahl = Object.assign({ figuren: 3, stufe: 'mittel', ein: ['m', '', 'k', ''], zwei: ['m', 'm', 'm', 'm'] }, lies(LAGER_WAHL) || {});

  let seite = 'ganz';          // 'ganz', 'links' oder 'rechts': welcher Teil des Bretts hier zu sehen ist
  let leitung = null, verbunden = false, fehlt = false, fuehrt = true;
  let S = null;                // der gültige Stand (nur beim führenden Gerät)
  let Z = null;                // der gezeigte Stand
  let stufe = 'mittel', schlange = [], spielt = false, lauf = 0, gewaehlt = -1, wartet = false, schirm = 'start', fernwahl = null;
  let sicht = { k: 1, x: 0, y: 0, hoch: false }, anim = null, wurfBild = null, hinweis = '';

  // ---------- Bildschirme ----------
  const SCHIRME = ['start', 'regeln', 'koppeln', 'aufstellung', 'warten', 'ergebnis'];
  function zeige(name) {
    schirm = name;
    SCHIRME.forEach(s => { $(s).hidden = s !== name; });
    document.body.classList.toggle('spielt', name === 'spiel' || name === 'ergebnis');
    if (name === 'start') { $('weiterspielen').hidden = !lies(LAGER_SPIEL); $('zurueck').hidden = !!window.BL_PROBE; } else $('zurueck').hidden = false;
    ausrichten(); zeile();
  }
  function zeile() {
    let t = '';
    if (fehlt) t = 'Das andere iPad antwortet gerade nicht. Es wird gesucht …';
    else if (schirm === 'spiel' && seite !== 'ganz' && innerWidth > innerHeight) t = 'Bitte dieses iPad hochkant hinlegen.';
    $('leiste').textContent = t;
  }

  // ---------- Lage auf dem Bildschirm ----------
  function ausrichten() {
    const b = innerWidth, h = innerHeight, rand = getComputedStyle($('flaeche')), o = 72 + (parseFloat(rand.paddingTop) || 0), u = 8 + (parseFloat(rand.paddingBottom) || 0), dpr = Math.min(2, window.devicePixelRatio || 1), c = $('oben');
    const voll = schirm !== 'spiel' && schirm !== 'ergebnis' && seite === 'ganz';
    if (c.width !== Math.round(b * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(b * dpr); c.height = Math.round(h * dpr); }
    const hoch = seite === 'ganz' && h > b;
    if (voll) { const k = hoch ? Math.max(b / R.H, h / R.B) : Math.max(b / R.B, h / R.H); sicht = { k, hoch, x: (b - k * (hoch ? R.H : R.B)) / 2, y: (h - k * (hoch ? R.B : R.H)) / 2 }; }
    else if (seite === 'ganz') { const br = hoch ? R.H : R.B, ho = hoch ? R.B : R.H, k = Math.min(b / br, (h - o - u) / ho); sicht = { k, hoch, x: (b - k * br) / 2, y: o + (h - o - u - k * ho) / 2 }; }
    else { const k = Math.min(b / R.HALB, (h - o - u) / R.H); sicht = { k, hoch: false, x: seite === 'links' ? b - k * R.HALB : -k * (R.HALB + R.SPALT), y: o + (h - o - u - k * R.H) / 2 }; }
    sicht.dpr = dpr;
    $('bild').style.transform = sicht.hoch ? 'matrix(0,' + sicht.k + ',' + -sicht.k + ',0,' + (sicht.x + sicht.k * R.H) + ',' + sicht.y + ')' : 'matrix(' + sicht.k + ',0,0,' + sicht.k + ',' + sicht.x + ',' + sicht.y + ')';
  }
  const aufsBrett = (x, y) => sicht.hoch ? [(y - sicht.y) / sicht.k, R.H - (x - sicht.x) / sicht.k] : [(x - sicht.x) / sicht.k, (y - sicht.y) / sicht.k];
  const aufSchirm = (x, y) => sicht.hoch ? [sicht.x + sicht.k * (R.H - y), sicht.y + sicht.k * x] : [sicht.x + sicht.k * x, sicht.y + sicht.k * y];

  // ---------- Führendes Gerät ----------
  function melde(e) {
    const s = L.kopie(S);
    if (leitung) leitung.senden({ t: 'e', e, s });
    if (seite === 'ganz') merke(LAGER_SPIEL, S.phase === 'ende' ? null : { s, stufe });
    schlange.push({ e, s }); abspielen();
  }
  function neuesSpiel(sitze, figuren, st) {
    stufe = st; S = L.neu(sitze, figuren, Math.floor(Math.random() * 4)); beginne(L.kopie(S));
    if (leitung) leitung.senden({ t: 'neu', s: L.kopie(S) });
    treibe();
  }
  function beginne(s) { lauf++; Z = s; schlange = []; spielt = false; gewaehlt = -1; wartet = false; anim = null; wurfBild = null; hinweis = ''; zeige('spiel'); }
  const wurfZahl = () => { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] >= 252); return 1 + a[0] % 6; };
  function tuWurf() { L.wurf(S, wurfZahl(), wurfZahl()); melde({ a: 'wurf' }); }
  function tuZug(z) { L.ziehe(S, z); melde({ a: 'zug', z }); }
  // Nach jedem gezeigten Ereignis: Computer am Zug, Zug zu Ende oder auf die Spieler warten
  async function treibe() {
    if (!fuehrt || !S || spielt || S.phase === 'ende') return;
    const l = lauf, nr = S.nr;
    if (S.phase === 'zug' && !L.zuege(S).length) {
      const leer = S.offen[0] || S.offen[1], wer = S.dran, pasch = L.zugEnde(S);
      return melde({ a: 'weiter', leer, pasch, wer });
    }
    if (S.sitze[S.dran] !== 'k') return;
    await warte(S.phase === 'wurf' ? 550 : 650);
    if (l !== lauf || nr !== S.nr || spielt) return;
    if (S.phase === 'wurf') tuWurf(); else tuZug(L.waehle(S, stufe, Math.random));
  }
  function wunschPruefen(w) {
    if (!S || w.nr !== S.nr || S.sitze[S.dran] !== 'm') return;
    if (w.a === 'wurf' && S.phase === 'wurf') tuWurf();
    else if (w.a === 'zug') { const z = L.zuege(S).find(q => q.f === w.f && q.w === w.w && q.abk === w.abk); if (z) tuZug(z); }
  }
  function wunsch(w) { const nr = w.nr = Z.nr; wartet = true; gewaehlt = -1; setTimeout(() => { if (Z && Z.nr === nr && !spielt) wartet = false; }, 3000); if (fuehrt) wunschPruefen(w); else leitung.senden({ t: 'w', w }); }

  // ---------- Ereignisse zeigen (auf beiden Geräten gleich) ----------
  async function abspielen() {
    if (spielt) return;
    spielt = true; const l = lauf;
    while (schlange.length) {
      const { e, s } = schlange.shift();
      gewaehlt = -1; wartet = false;
      if (e.a === 'wurf') await zeigeWurf(s);
      else if (e.a === 'zug') await zeigeZug(e.z);
      else if (e.a === 'weiter' && (e.leer || e.pasch)) { hinweis = e.leer ? 'Kein Zug möglich' : 'Pasch! Noch einmal'; if (e.pasch) K.spiele('pasch'); await warte(e.leer ? 1200 : 900); }
      if (l !== lauf) return;
      hinweis = ''; Z = s;
      if (s.phase === 'ende') { spielt = false; return fertig(); }
    }
    spielt = false;
    if (fernwahl && fernwahl.nr === Z.nr) gewaehlt = fernwahl.f;
    fernwahl = null; treibe();
  }
  const dauer = (ms, f) => new Promise(fertig => {
    const l = lauf, t0 = performance.now(), d = ms * tempo;
    (function bild() { if (l !== lauf) return fertig(); const t = Math.min(1, (performance.now() - t0) / d); f(t); if (t < 1) requestAnimationFrame(bild); else fertig(); })();
  });
  async function zeigeWurf(s) {
    K.spiele('wurf');
    const q = [0, 1].map(i => ({ achse: Math.random() * 6.3, drall: 9 + Math.random() * 6, gier: (Math.random() - 0.5) * 0.5, von: [i ? 150 : -150, 40 + Math.random() * 60], wert: s.w[i] }));
    wurfBild = { sitz: s.dran, q, t: 0 }; Z = Object.assign(L.kopie(Z), { w: s.w.slice(), offen: [true, true] });
    await dauer(900, t => { if (wurfBild) wurfBild.t = t; });
  }
  async function zeigeZug(z) {
    const sitz = Z.dran, l = lauf; let von = ort(Z, sitz, z.f), p = z.von;
    for (const n of z.pfad) {
      const nach = n === L.ZIEL ? zielOrt(Z, sitz) : R.felder[L.feld(sitz, n)], weit = Math.hypot(nach[0] - von[0], nach[1] - von[1]);
      await dauer(weit > 180 ? 330 : 190, t => { anim = { sitz, f: z.f, x: von[0] + (nach[0] - von[0]) * t, y: von[1] + (nach[1] - von[1]) * t, hoch: Math.sin(Math.PI * t) }; });
      if (l !== lauf) return;
      K.spiele(n === L.ZIEL ? 'ziel' : n >= 100 && n !== L.ZIEL ? 'planke' : 'schritt'); von = nach; p = n;
    }
    if (z.schl) {
      const [g, k] = z.schl, a = R.felder[L.feld(sitz, p)], b = R.platz(R.plaetze[g].lager, Z.figuren, k); K.spiele('schlag');
      const halt = anim; await dauer(620, t => { const e = t * t * (3 - 2 * t); anim = Object.assign({}, halt, { zweite: { sitz: g, f: k, x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, hoch: Math.sin(Math.PI * t) * 1.6 } }); });
    }
    if (l === lauf) anim = null;
  }
  function fertig() {
    const m = Z.sieger; K.spiele('sieg'); treibe();
    setTimeout(() => {
      if (schirm !== 'spiel' || !Z || Z.phase !== 'ende') return;
      $('sieger').textContent = R.NAMEN[m] + ' gewinnt!'; $('sieger').style.color = ['#b32520', '#1d55ad', '#8a6200', '#76329d'][m];
      $('sieger-satz').textContent = 'Alle ' + Z.figuren + ' Figuren sind im Ziel.'; zeige('ergebnis');
    }, 1300 * tempo);
  }

  // ---------- Zeichnen ----------
  function zielOrt(s, sitz) { return R.platz(R.plaetze[sitz].ziel, s.figuren, s.fig[sitz].filter(p => p === L.ZIEL).length % s.figuren); }
  function ort(s, sitz, f) {
    const p = s.fig[sitz][f];
    if (p === L.LAGER) return R.platz(R.plaetze[sitz].lager, s.figuren, f);
    if (p === L.ZIEL) return R.platz(R.plaetze[sitz].ziel, s.figuren, s.fig[sitz].slice(0, f).filter(q => q === L.ZIEL).length);
    const q = R.felder[L.feld(sitz, p)], paar = L.auf(s, L.feld(sitz, p));
    if (paar.length < 2) return q;
    return [q[0] + (paar[0][1] === f ? -13 : 13), q[1] + (paar[0][1] === f ? -7 : 7)];
  }
  const tischOrt = (sitz, x, y) => { const p = R.plaetze[sitz], v = p.dreh ? -1 : 1; return [p.tisch[0] + x * v, p.tisch[1] + y * v]; };
  const darf = () => Z && !spielt && !wartet && !fehlt && schirm === 'spiel' && Z.sitze[Z.dran] === 'm';
  // Ziele der gewählten Figur; führen beide Würfel an denselben Ort, zählt der kleinere
  function ziele() {
    const l = L.zuege(Z).filter(z => z.f === gewaehlt).sort((a, b) => Z.w[a.w] - Z.w[b.w]), da = {};
    return l.filter(z => { const n = z.nach; if (da[n]) return false; return da[n] = true; }).map(z => ({ z, o: z.nach === L.ZIEL ? R.plaetze[Z.dran].ziel : R.felder[L.feld(Z.dran, z.nach)], gross: z.nach === L.ZIEL }));
  }
  let ungerade = 0;
  function malen() {
    requestAnimationFrame(malen);
    if ((schirm !== 'spiel' && schirm !== 'ergebnis') || !Z) { if (ungerade !== -1) { const c = $('oben').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); ungerade = -1; } return; }
    ungerade = (ungerade + 1) & 1; if (ungerade && !spielt) return;              // in Ruhe reicht jedes zweite Bild
    const c = $('oben').getContext('2d'), d = sicht.dpr, k = sicht.k * d, puls = 0.5 + 0.5 * Math.sin(performance.now() / 260);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (sicht.hoch) c.setTransform(0, k, -k, 0, (sicht.x + sicht.k * R.H) * d, sicht.y * d); else c.setTransform(k, 0, 0, k, sicht.x * d, sicht.y * d);
    const an = darf(), zug = Z.phase === 'zug' ? L.zuege(Z) : [];
    for (let i = 0; i < 4; i++) {
      if (!Z.sitze[i]) continue;
      const dran = i === Z.dran && Z.phase !== 'ende', ki = Z.sitze[i] === 'k';
      let t = hinweis || (wurfBild && spielt ? '' : Z.phase === 'wurf' ? (ki ? '' : 'Tippe zum Würfeln') : ki ? '' : gewaehlt >= 0 ? 'Wohin?' : 'Wähle eine Figur');
      if (spielt && !hinweis) t = '';
      M.tisch(c, i, dran, R.NAMEN[i] + (ki ? ' (Computer)' : ''), t, dran && an && Z.phase === 'wurf' ? puls : 0);
      if (dran) for (let w = 0; w < 2; w++) {
        const u = R.plaetze[i].dreh, b = wurfBild && wurfBild.sitz === i ? wurfBild : null;
        if (b && b.t < 1) {
          const q = b.q[w], e = 1 - Math.pow(1 - b.t, 2.4), h = Math.abs(Math.cos(b.t * Math.PI * 2.5)) * (1 - b.t) * 0.9, z = tischOrt(i, q.von[0] * (1 - e) + (w ? 62 : -62) * e, q.von[1] * (1 - e));
          M.wuerfel(c, z[0], z[1], 44, q.wert, { roll: q.drall * (1 - e), achse: q.achse, hoch: h, gier: q.gier + u });
        } else { const z = tischOrt(i, w ? 62 : -62, 0); M.wuerfel(c, z[0], z[1], 44, Z.w[w], { gier: (b ? b.q[w].gier : 0) + u, matt: Z.phase === 'zug' && !Z.offen[w] && !(spielt && b && b.t < 1), hoch: an && Z.phase === 'wurf' ? puls * 0.1 : 0 }); }
      }
    }
    const beweglich = an && Z.phase === 'zug' ? new Set(zug.map(z => z.f)) : new Set();
    for (let i = 0; i < 4; i++) Z.fig[i].forEach((p, f) => {
      if (anim && ((anim.sitz === i && anim.f === f) || (anim.zweite && anim.zweite.sitz === i && anim.zweite.f === f))) return;
      const o = ort(Z, i, f), sel = i === Z.dran && f === gewaehlt;
      if (i === Z.dran && beweglich.has(f) && (gewaehlt < 0 || sel)) M.ring(c, o[0], o[1], 32 + puls * 4, sel ? '#ffe14a' : '#fffdf2', sel ? 7 : 5);
      M.figur(c, o[0], o[1], i, sel ? 0.25 : 0, R.plaetze[i].dreh);
    });
    if (an && gewaehlt >= 0) for (const q of ziele()) {
      const r = q.gross ? 62 : 36; c.fillStyle = 'rgba(255,225,74,' + (0.35 + puls * 0.3) + ')'; M.kreis(c, q.o[0], q.o[1], r); c.fill(); M.ring(c, q.o[0], q.o[1], r, '#ffe14a', 7);
      c.save(); c.translate(q.o[0], q.o[1]); c.rotate(R.plaetze[Z.dran].dreh); c.fillStyle = q.z.schl ? '#c22d1e' : '#26211b'; M.kreis(c, 0, 0, 19); c.fill(); M.schrift(c, String(Z.w[q.z.w]), 0, 1, 27, '#fff6e2', 800); c.restore();
    }
    if (anim) { M.figur(c, anim.x, anim.y, anim.sitz, anim.hoch, R.plaetze[anim.sitz].dreh); const z = anim.zweite; if (z) M.figur(c, z.x, z.y, z.sitz, z.hoch, R.plaetze[z.sitz].dreh); }
  }

  // ---------- Bedienung am Brett ----------
  function waehle(f) { gewaehlt = f; if (leitung) leitung.senden({ t: 's', f, nr: Z.nr }); }
  function tipp(x, y) {
    if (!darf()) return;
    const p = aufsBrett(x, y), weg = o => Math.hypot(o[0] - p[0], o[1] - p[1]);
    if (Z.phase === 'wurf') { const t = R.plaetze[Z.dran].tisch; if (Math.abs(p[0] - t[0]) < 150 && Math.abs(p[1] - t[1]) < 160) wunsch({ a: 'wurf' }); return; }
    if (gewaehlt >= 0) {
      const z = ziele().filter(q => weg(q.o) < (q.gross ? 80 : 52)).sort((a, b) => weg(a.o) - weg(b.o))[0];
      if (z) return wunsch({ a: 'zug', f: z.z.f, w: z.z.w, abk: z.z.abk });
    }
    let best = -1, bw = 56;
    new Set(L.zuege(Z).map(z => z.f)).forEach(f => { const w = weg(ort(Z, Z.dran, f)); if (w < bw) { bw = w; best = f; } });
    if (best !== gewaehlt) { K.spiele('schritt'); waehle(best); }
  }
  $('flaeche').addEventListener('pointerdown', e => { e.preventDefault(); tipp(e.clientX, e.clientY); });
  addEventListener('pointerdown', K.wecken, true); addEventListener('pointerup', K.wecken, true); addEventListener('touchend', K.wecken, true);
  addEventListener('resize', () => { ausrichten(); zeile(); });
  document.addEventListener('gesturestart', e => e.preventDefault());

  // ---------- Aufstellung ----------
  function aufstellen() {
    const art = seite === 'ganz' ? 'ein' : 'zwei', sitze = wahl[art], t = $('tafel'); t.textContent = '';
    R.plaetze.forEach((p, i) => {
      const b = document.createElement('button'), n = document.createElement('b'), a = document.createElement('span'), li = i < 2, ob = i === 1 || i === 2;
      b.type = 'button'; b.dataset.sitz = i; b.style[li ? 'left' : 'right'] = '4%'; b.style[ob ? 'top' : 'bottom'] = '7%'; b.style.background = ['#c22c27', '#2160bf', '#96690a', '#8038a8'][i];
      n.textContent = R.NAMEN[i]; a.textContent = sitze[i] === 'm' ? 'Mensch' : sitze[i] === 'k' ? 'Computer' : 'frei'; b.classList.toggle('frei', !sitze[i]); b.append(n, a);
      b.onclick = () => { sitze[i] = { m: 'k', k: '', '': 'm' }[sitze[i]]; aufstellen(); }; t.append(b);
    });
    const knoepfe = (wo, liste, feld) => { wo.textContent = ''; for (const [w, text] of liste) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = wahl[feld] === w ? 'an' : ''; b.onclick = () => { wahl[feld] = w; aufstellen(); }; wo.append(b); } };
    knoepfe($('figuren'), [[2, '2 (kurz)'], [3, '3 (mittel)'], [4, '4 (lang)']], 'figuren');
    knoepfe($('stufe'), [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['schwer', 'Schwer']], 'stufe');
    $('stufen-reihe').style.visibility = sitze.includes('k') ? 'visible' : 'hidden';
    const genug = sitze.filter(Boolean).length > 1 && sitze.includes('m'); $('los').disabled = !genug; $('los').textContent = genug ? 'Start' : sitze.includes('m') ? 'Es fehlt noch jemand' : 'Ein Mensch muss dabei sein'; $('los').style.opacity = genug ? 1 : 0.55;
    merke(LAGER_WAHL, wahl);
  }
  const zurAufstellung = () => { lauf++; S = Z = null; aufstellen(); zeige('aufstellung'); };
  $('los').onclick = () => neuesSpiel(wahl[seite === 'ganz' ? 'ein' : 'zwei'], wahl.figuren, wahl.stufe);
  $('ein').onclick = () => { trennen(); zurAufstellung(); };
  $('regeln-knopf').onclick = () => zeige('regeln');
  $('weiterspielen').onclick = () => { const a = lies(LAGER_SPIEL); if (!a || !a.s) return; trennen(); stufe = a.stufe; S = a.s; beginne(L.kopie(S)); treibe(); };
  $('nochmal').onclick = () => { if (fuehrt) neuesSpiel(S.sitze, S.figuren, stufe); else leitung.senden({ t: 'nochmal' }); };

  // ---------- Zwei iPads ----------
  const FEHLER = { vermittlung: 'Keine Verbindung ins Internet. Bitte WLAN prüfen und noch einmal versuchen.', code: 'Dieser Code gilt nicht (mehr). Bitte noch einmal.', gesperrt: 'Zu viele Versuche. Bitte kurz warten.', direkt: 'Die iPads finden sich nicht. Sind beide im selben WLAN?', verloren: 'Die Verbindung ist abgerissen.', beendet: 'Das andere iPad hat aufgehört.' };
  let zahl = '';
  function trennen() { if (leitung) leitung.schliessen(); leitung = null; verbunden = fehlt = false; fuehrt = true; seite = 'ganz'; }
  function koppeln(meldung) { trennen(); lauf++; S = Z = null; zahl = ''; $('seiten').hidden = false; $('code-zeigen').hidden = $('code-tippen').hidden = true; $('koppel-meldung').textContent = meldung || ''; zeige('koppeln'); }
  function neueLeitung() {
    const l = BL.Leitung.neu({
      code: c => { $('code').textContent = c; $('koppel-meldung').textContent = 'Warte auf das rechte iPad …'; },
      verbunden: nr => {
        if (l !== leitung) return;
        verbunden = true; fehlt = false; fuehrt = nr === 1; seite = fuehrt ? 'links' : 'rechts';
        if (!fuehrt) zeige('warten'); else if (S) { leitung.senden({ t: 'neu', s: L.kopie(S) }); zeile(); } else zurAufstellung();
      },
      nachricht: m => { if (l === leitung) nachricht(m); },
      unterbrochen: () => { if (l === leitung) { fehlt = true; zeile(); } }, wieder: () => { if (l === leitung) { fehlt = false; wartet = false; zeile(); } },
      ende: art => { if (l === leitung) koppeln(FEHLER[art] || FEHLER.verloren); },
    });
    return l;
  }
  function nachricht(m) {
    if (!m) return;
    if (m.t === 's') { if (Z && m.nr === Z.nr && !spielt) gewaehlt = m.f; else fernwahl = m; return; }   // zeigt dieses Gerät noch den Zug davor: merken
    if (fuehrt) { if (m.t === 'w') wunschPruefen(m.w); else if (m.t === 'nochmal' && S && S.phase === 'ende') neuesSpiel(S.sitze, S.figuren, stufe); return; }
    if (m.t === 'neu') { beginne(m.s); if (m.s.phase === 'ende') fertig(); }
    else if (m.t === 'e' && Z) { schlange.push(m); abspielen(); }
    else if (m.t === 'aufstellung') { lauf++; Z = null; zeige('warten'); }
  }
  $('zwei').onclick = () => koppeln();
  $('links').onclick = () => { $('seiten').hidden = true; $('code-zeigen').hidden = false; $('code').textContent = '····'; $('koppel-meldung').textContent = 'Code wird geholt …'; leitung = neueLeitung(); leitung.einladen(); };
  $('rechts').onclick = () => { $('seiten').hidden = true; $('code-tippen').hidden = false; zahl = ''; zahlZeigen(); $('koppel-meldung').textContent = ''; };
  const zahlZeigen = () => { $('eingabe').textContent = (zahl + '····').slice(0, 4); };
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].forEach(z => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = z; if (!z) b.style.visibility = 'hidden'; if (z === '⌫') b.setAttribute('aria-label', 'Löschen');
    b.onclick = () => { if (leitung) return; zahl = z === '⌫' ? zahl.slice(0, -1) : zahl.length < 4 ? zahl + z : zahl; zahlZeigen(); if (zahl.length === 4) { $('koppel-meldung').textContent = 'Verbinde …'; leitung = neueLeitung(); leitung.beitreten(zahl); } };
    $('ziffern').append(b);
  });

  // ---------- Zurück, immer eine Stufe ----------
  $('zurueck').onclick = () => {
    if (schirm === 'start') { location.href = '../../zuzweit/index.html?v=202612281536'; return; }
    if (schirm === 'koppeln') { if (!$('seiten').hidden) { trennen(); zeige('start'); } else koppeln(); return; }
    if (schirm === 'spiel' || schirm === 'ergebnis') {
      if (seite === 'ganz') { lauf++; S = Z = null; return zeige('start'); }
      if (fuehrt) { leitung.senden({ t: 'aufstellung' }); return zurAufstellung(); }
    }
    if (schirm === 'aufstellung' && seite === 'ganz') return zeige('start');
    if (schirm === 'regeln') return zeige('start');
    koppeln();
  };
  addEventListener('pagehide', () => { if (leitung) leitung.schliessen(); });

  // Für die Prüfprogramme: Stand lesen und wissen, wohin man tippen muss
  BL.pruefen = { stand: () => ({ schirm, seite, fuehrt, verbunden, fehlt, spielt, gewaehlt, Z, S }), wo(f) { if (!darf()) return null; const p = f === 'tisch' ? R.plaetze[Z.dran].tisch : f === 'ziel' ? (ziele()[0] || {}).o : ort(Z, Z.dran, f); return p && aufSchirm(p[0], p[1]); }, zuege: () => Z ? L.zuege(Z) : [], stelle(s) { S = s; beginne(L.kopie(S)); treibe(); } };
  zeige('start'); malen();
})();
