// Wimmelbild: baut aus den Teilen einer Szene ein Suchbild. Reine Rechnung ohne Anzeige, läuft auch in Node (werkzeuge/wimmelbild-pruefen.js).
// Jedes Teil hat eine grobe Maske (Zellen von 3 Einheiten). "oben" merkt je Zelle, welches Teil ganz vorn liegt.
// So ist für jedes Teil genau bekannt, wie viel davon zu sehen ist.
(function (g) {
  'use strict';
  const B = 2400, H = 1594, Z = 3, SB = Math.ceil(B / Z), SH = Math.ceil(H / Z);
  const STUFEN = {
    leicht: { name: 'Leicht', zahl: 6, groesse: 1.25, von: 0.93, bis: 1, abstand: 75 },
    mittel: { name: 'Mittel', zahl: 10, groesse: 1, von: 0.65, bis: 0.97, abstand: 60 },
    schwer: { name: 'Schwer', zahl: 15, groesse: 0.82, von: 0.45, bis: 0.8, abstand: 48 }
  };
  const MIN = { g: 0.3, p: 0.6, t: 0.65, f: 0.5, z: 0.6 };
  const zufall = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bits = t => { if (!t.bits) { const s = atob(t.maske); t.bits = new Uint8Array(t.mb * t.mh); for (let i = 0; i < t.bits.length; i++) t.bits[i] = s.charCodeAt(i >> 3) >> (7 - (i & 7)) & 1; } return t.bits; };

  function bauen(szene, daten, stufenName, saat, meiden) {
    const st = STUFEN[stufenName], r = zufall(saat), D = daten.dichte, teil = {}, liste = [], oben = new Int16Array(SB * SH).fill(-1);
    daten.teile.forEach(t => { teil[t.id] = t; });
    const zw = (a, b) => a + r() * (b - a), aus = l => l[Math.floor(r() * l.length)];
    const misch = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

    // Zellen eines Teils an seiner Stelle; die Maske wird auf seine Größe gestreckt
    function zellen(o) {
      const t = o.t, m = bits(t), x0 = Math.round(o.x / Z), y0 = Math.round(o.y / Z), b = Math.max(1, Math.round(o.b / Z)), h = Math.max(1, Math.round(o.h / Z)), l = [];
      let alle = 0;
      for (let j = 0; j < h; j++) { const mj = Math.min(t.mh - 1, Math.floor((j + 0.5) * t.mh / h)) * t.mb;
        for (let i = 0; i < b; i++) { let mi = Math.min(t.mb - 1, Math.floor((i + 0.5) * t.mb / b)); if (o.sp) mi = t.mb - 1 - mi;
          if (!m[mj + mi]) continue; alle++;
          const x = x0 + i, y = y0 + j; if (x >= 0 && y >= 0 && x < SB && y < SH) l.push(y * SB + x); } }
      o.alle = alle; return l;
    }
    function neu(t, mx, unten, f, schwimmt) {
      f = f || 1; const b = t.w / D * f, h = t.h / D * f, sp = r() < 0.5, l = t.fuss[0] * f, re = t.fuss[1] * f;
      const fm = (l + re) / 2, versatz = sp ? b - fm : fm, rx = Math.max(6, (re - l) / 2);
      return { t, b, h, sp, x: mx - versatz, y: unten - h, tief: unten, mx, rx, ry: Math.min(40, Math.max(6, rx * 0.35)), schwimmt: !!schwimmt };
    }
    const engFuss = (a, b, luft) => Math.abs(a.mx - b.mx) < a.rx + b.rx + luft && Math.abs(a.tief - b.tief) < a.ry + b.ry + luft * 0.4;
    const engFrei = (a, b, k) => Math.abs(a.x + a.b / 2 - b.x - b.b / 2) < (a.b + b.b) / 2 * k && Math.abs(a.y + a.h / 2 - b.y - b.h / 2) < (a.h + b.h) / 2 * k;

    // Setzt ein Teil, wenn es selbst und alles dahinter genug zu sehen bleibt
    function setzen(o, von, bis, luft) {
      if (o.x < 4 || o.x + o.b > B - 4 || o.y < 4 || o.tief > H - 6) if (o.t.art !== 'g' || o.mx < 0 || o.mx > B || o.tief > H - 6) return false;
      const ding = o.t.art === 'z';
      for (const a of liste) {
        if (a.schwimmt || o.schwimmt ? engFrei(a, o, ding || a.t.art === 'z' ? 0.85 : 0.72) && (a.schwimmt === o.schwimmt || ding || a.t.art === 'z' ? !(ding && a.t.art === 'g') : r() < 0.7) : engFuss(a, o, luft || 0)) return false;
        if (ding && a.t.art === 'z' && Math.abs(a.mx - o.mx) < 60 && Math.abs(a.y + a.h / 2 - o.y - o.h / 2) < 60) return false;
      }
      const c = zellen(o), nr = liste.length; let sicht = 0; const weg = new Map();
      for (const k of c) { const v = oben[k]; if (v < 0 || liste[v].tief <= o.tief) { sicht++; if (v >= 0) weg.set(v, (weg.get(v) || 0) + 1); } }
      const teilSicht = sicht / o.alle;
      if (teilSicht < von || teilSicht > (bis || 1)) return false;
      if (ding && sicht < 22) return false;
      for (const [v, n] of weg) if (liste[v].sicht - n < liste[v].min * liste[v].alle) return false;
      if (ding && !hebtSichAb(o, c)) return false;
      for (const k of c) { const v = oben[k]; if (v < 0 || liste[v].tief <= o.tief) oben[k] = nr; }
      for (const [v, n] of weg) liste[v].sicht -= n;
      o.sicht = sicht; o.min = Math.max(MIN[o.t.art], ding || o.t.name ? von : 0); if (ding) o.min = Math.min(von, teilSicht) ; liste.push(o); return true;
    }
    // Farbe rundherum muss sich vom Ding unterscheiden, sonst wäre es nicht fair
    function hebtSichAb(o, c) {
      const da = new Set(c), f = o.t.farbe; let n = 0, summe = 0;
      for (const k of c) for (const s of [-2, 2, -2 * SB, 2 * SB]) { const q = k + s; if (q < 0 || q >= oben.length || da.has(q)) continue;
        const v = oben[q], u = v < 0 ? szene.grund : liste[v].t.farbe; n++; summe += Math.abs(u[0] - f[0]) + Math.abs(u[1] - f[1]) + Math.abs(u[2] - f[2]); }
      return n > 0 && summe / n > 60;
    }
    const w = { B, H, r, zw, aus, misch, teil, liste, neu, setzen, art: a => daten.teile.filter(t => t.art === a),
      versuche(n, wie, von, bis, luft) { for (let i = 0; i < n; i++) { const o = wie(i); if (o && setzen(o, von, bis, luft)) return o; } return null; } };

    // Was wird gesucht? Zuletzt gesuchte Dinge kommen nach hinten.
    const kann = daten.teile.filter(t => t.name && (stufenName !== 'leicht' || t.leicht || t.art === 't' || t.art === 'p'));
    const alt = new Set(meiden || []), gross = t => t.art !== 'z';
    let wahl = misch(kann.filter(t => !alt.has(t.id))).concat(misch(kann.filter(t => alt.has(t.id))));
    const maxGross = stufenName === 'leicht' ? 3 : stufenName === 'mittel' ? 3 : 2; let ng = 0;
    wahl = wahl.filter(t => !gross(t) || ++ng <= maxGross).slice(0, st.zahl + 6);
    const ziele = new Set(wahl.slice(0, st.zahl).map(t => t.id));

    szene.aufbau(w, ziele);
    // Dinge: zuerst die gesuchten, dann der Rest als Beiwerk
    const orte = f => t => { const p = szene.ort(w, t); return neu(t, p[0], p[1], f, p[2]); };
    const reste = misch(w.art('z').filter(t => !ziele.has(t.id)));
    for (const id of ziele) { const t = teil[id]; if (t.art !== 'z') continue;
      const wie = orte(st.groesse); if (!(w.versuche(500, () => wie(t), st.von, st.bis) || w.versuche(1500, () => wie(t), st.von, 1))) ziele.delete(id); }
    for (const t of reste) { const wie = orte(st.groesse * 0.95), o = w.versuche(60, () => wie(t), 0.6, 1);
      if (o && ziele.size < st.zahl && t.name && (stufenName !== 'leicht' || t.leicht) && o.sicht / o.alle >= st.von) ziele.add(t.id); }
    // Reicht es in einer engen Szene noch nicht, bekommen die übrigen Dinge etwas kleiner eine zweite Runde
    if (ziele.size < st.zahl) for (const t of misch(kann.filter(t => t.art === 'z' && !liste.some(o => o.t === t)))) { if (ziele.size >= st.zahl) break; const wie = orte(Math.min(1, st.groesse)); if (w.versuche(1500, () => wie(t), st.von, 1)) ziele.add(t.id); }
    for (const id of [...ziele]) if (!liste.some(o => o.t.id === id)) ziele.delete(id);
    liste.forEach((o, i) => { o.nr = i; });
    return { B, H, liste, oben, stufe: stufenName, saat, reihenfolge: liste.slice().sort((a, b) => a.tief - b.tief || a.nr - b.nr), ziele: misch([...ziele]).map(id => liste.find(o => o.t.id === id)) };
  }
  // Abstand (in Einheiten) vom Punkt zum nächsten sichtbaren Stück eines Teils, höchstens "weit"
  function abstand(bild, o, x, y, weit) {
    const cx = Math.floor(x / Z), cy = Math.floor(y / Z), n = Math.ceil(weit / Z); let best = Infinity;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = cx + i, b = cy + j;
      if (a >= 0 && b >= 0 && a < SB && b < SH && bild.oben[b * SB + a] === o.nr) best = Math.min(best, Math.hypot(i, j) * Z); }
    return best <= weit ? best : Infinity;
  }
  g.WimmelLogik = { bauen, abstand, STUFEN, B, H };
})(typeof window === 'undefined' ? globalThis : window);
