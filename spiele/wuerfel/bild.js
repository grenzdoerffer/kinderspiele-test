// Räumliches Bild der Würfel mit three.js: runde Kanten, Licht, Schatten auf dem Filz.
// Der Filz selbst ist der Seitenhintergrund, die Zeichenfläche darüber ist durchsichtig.
(function () {
  'use strict';
  const T = window.THREE, K = window.Koerper, W = window.Wuerfel, ARTEN = W.ARTEN;
  const FARBE = { w4: ['#F4B730', '#3A2600'], w6: ['#FFFDF6', '#1A1A1A'], w8: ['#2D74D6', '#FFFFFF'], w10: ['#CF3B3B', '#FFFFFF'], w12: ['#7B40BD', '#FFFFFF'],
    w20: ['#243247', '#FFE08A'], zehner: ['#E8702A', '#FFFFFF'], einer: ['#F3E7CF', '#5A2A08'],
    farbe: ['#FFFDF6', '#000'], muenze: ['#E9B53C', '#6B4600'], eigen: ['#BFE6F2', '#123B4A'], doppel: ['#F6EEDC', '#9B1C1C'] };
  const NEIGUNG = 0.36, WINKEL = 24;      // Blick fast von oben, damit die obere Seite gut lesbar ist
  const formen = {}, stoffe = {};
  let maler, szene, blick, licht, boden, umgebung = null, B = 1, H = 1, pxe = 100;
  const teile = [];

  // --- Körper mit runden Kanten: innerer Körper, um eine Kugel vom Radius r aufgeblasen ---
  function form(n) {
    if (formen[n]) return formen[n];
    const k = K.koerper(n), r = k.r, f = (k.h - r) / k.h, innen = k.ecken.map(e => K.mal(e, f));
    const zellen = k.seiten.length + 1, sp = Math.ceil(Math.sqrt(zellen)), ze = Math.ceil(zellen / sp);
    const pos = [], nor = [], uv = [], NS = 6, RS = 4;
    const leer = [(sp - 0.5) / sp, 1 - (ze - 0.5) / ze];                      // letzte Zelle: nur Farbe
    // Halbmesser der Beschriftungszelle: Abstand der äußeren Ecke von der Seitenmitte
    const mass = n === 2 ? k.R : Math.max.apply(null, k.seiten[0].ecken.map(i => K.laenge(K.minus(k.ecken[i], K.mal(k.seiten[0].n, k.h)))));
    const ecke = (p, nn, t) => { pos.push(p[0], p[1], p[2]); nor.push(nn[0], nn[1], nn[2]); uv.push(t[0], t[1]); };
    const drei = (a, b, c) => {                                              // [Ort, Richtung, uv], Drehsinn nach außen
      const g = K.kreuz(K.minus(b[0], a[0]), K.minus(c[0], a[0])); if (K.laenge(g) < 1e-12) return;
      const z = K.punkt(g, K.plus(K.plus(a[1], b[1]), c[1])) > 0 ? [a, b, c] : [a, c, b]; z.forEach(e => ecke(e[0], e[1], e[2]));
    };
    const zwischen = (a, b, t) => { const w = Math.acos(Math.min(1, Math.max(-1, K.punkt(a, b)))); if (w < 1e-6) return a; return K.norm(K.plus(K.mal(a, Math.sin((1 - t) * w)), K.mal(b, Math.sin(t * w)))); };
    const auf = (i, d, t) => [K.plus(innen[i], K.mal(d, r)), d, t || leer];
    function scheibe() {
      const S = 64, ri = k.R - k.h, rund = i => [Math.cos(i / S * 2 * Math.PI), 0, Math.sin(i / S * 2 * Math.PI)];
      for (let i = 0; i < S; i++) {
        const a = rund(i), b = rund(i + 1);
        k.seiten.forEach((s, si) => { const f = p => [K.plus(K.mal(p, ri), K.mal(s.n, k.h)), s.n, [((si % sp + 0.5) + p[0] * 0.48 * ri / k.R * (si ? -1 : 1) * K.kreuz(s.auf, s.n)[0] * (si ? -1 : 1)) / sp, 1 - (Math.floor(si / sp) + 0.5) / ze - p[2] * 0.48 * ri / k.R / ze]]; drei(f([0, 0, 0]), f(a), f(b)); });
        for (let j = 0; j < 8; j++) { const e = (p, w) => { const d = [p[0] * Math.sin(w), Math.cos(w), p[2] * Math.sin(w)]; return [K.plus(K.mal(p, ri), K.mal(d, k.h)), d, leer]; }, w1 = j / 8 * Math.PI, w2 = (j + 1) / 8 * Math.PI; drei(e(a, w1), e(b, w1), e(b, w2)); drei(e(a, w1), e(b, w2), e(a, w2)); }
      }
    }
    if (n === 2) scheibe(); else k.seiten.forEach((s, si) => {
      const re = K.kreuz(s.auf, s.n), cx = (si % sp + 0.5) / sp, cy = 1 - (Math.floor(si / sp) + 0.5) / ze;
      const karte = p => { const d = K.minus(p, K.mal(s.n, k.h)); return [cx + K.punkt(d, re) / mass * 0.48 / sp, cy + K.punkt(d, s.auf) / mass * 0.48 / ze]; };
      const rand = s.ecken.map(i => { const e = auf(i, s.n); e[2] = karte(e[0]); return e; });
      for (let i = 1; i < rand.length - 1; i++) drei(rand[0], rand[i], rand[i + 1]);
      s.ecken.forEach((a, i) => {
        const b = s.ecken[(i + 1) % s.ecken.length], m = k.seiten.findIndex((o, j) => j > si && o.ecken.indexOf(a) >= 0 && o.ecken.indexOf(b) >= 0);
        if (m < 0) return;
        for (let j = 0; j < NS; j++) { const d = zwischen(s.n, k.seiten[m].n, j / NS), e = zwischen(s.n, k.seiten[m].n, (j + 1) / NS); drei(auf(a, d), auf(b, d), auf(b, e)); drei(auf(a, d), auf(b, e), auf(a, e)); }
      });
    });
    if (n !== 2) k.ecken.forEach((v, i) => {
      const c = K.norm(v), u = K.norm(K.kreuz(c, Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = K.kreuz(c, u);
      const n0 = k.seiten.filter(s => s.ecken.indexOf(i) >= 0).map(s => s.n).sort((a, b) => Math.atan2(K.punkt(a, w), K.punkt(a, u)) - Math.atan2(K.punkt(b, w), K.punkt(b, u)));
      const ring = []; n0.forEach((a, j) => { for (let t = 0; t < NS; t++) ring.push(zwischen(a, n0[(j + 1) % n0.length], t / NS)); });
      ring.forEach((a, j) => { const b = ring[(j + 1) % ring.length];
        for (let t = 0; t < RS; t++) { const p = zwischen(c, a, t / RS), q = zwischen(c, b, t / RS), p2 = zwischen(c, a, (t + 1) / RS), q2 = zwischen(c, b, (t + 1) / RS); drei(auf(i, p), auf(i, p2), auf(i, q2)); drei(auf(i, p), auf(i, q2), auf(i, q)); } });
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return (formen[n] = { geo: g, sp: sp, ze: ze, mass: mass, k: k });
  }

  // --- Aufschrift: ein Bild je Art mit einer Zelle je Seite ---
  const PIPS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
  const SCHRIFT = px => '800 ' + px + 'px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif';
  const ANTEIL = { 8: 0.80, 10: 0.66, 12: 0.86, 20: 0.68 };                    // Schrifthöhe im Verhältnis zum Halbmesser
  // Münze. Kopf: das Zeichen von Eibrot Games (Ei, Dotter als Startknopf, Schnittlauch), nachgezeichnet
  // nach app/symbol/symbol.png der App. Zahl: eine große 1.
  function praegung(x, R, i, grund, hell, linie, dotter) {
    const kreis = r => { x.beginPath(); x.arc(0, 0, R * r, 0, 7); };
    x.lineJoin = x.lineCap = 'round'; x.textAlign = 'center'; x.strokeStyle = linie; x.fillStyle = linie;
    x.lineWidth = R * 0.022; kreis(0.675); x.stroke();
    if (i === 1) {
      for (let j = 0; j < 24; j++) { const w = j / 24 * 2 * Math.PI; x.beginPath(); x.arc(Math.sin(w) * R * 0.78, Math.cos(w) * R * 0.78, R * 0.028, 0, 7); x.fill(); }
      x.font = SCHRIFT(R * 1.05); const h = x.measureText('1').actualBoundingBoxAscent; x.fillText('1', 0, h / 2); return;
    }
    x.font = SCHRIFT(R * 0.15); x.textBaseline = 'alphabetic';
    [['EIBROT', 1], ['GAMES', -1]].forEach(t => { const B = 0.225; t[0].split('').forEach((b, j) => { const w = (j - (t[0].length - 1) / 2) * B; x.save(); x.rotate(t[1] * w); x.fillText(b, 0, t[1] > 0 ? -R * 0.725 : R * 0.835); x.restore(); }); });
    x.save(); const m = R * 1.2 / 802; x.scale(m, m); x.translate(-512, -504);
    x.beginPath(); x.moveTo(512, 103); x.bezierCurveTo(660, 103, 818, 380, 818, 575); x.bezierCurveTo(818, 770, 690, 905, 512, 905); x.bezierCurveTo(334, 905, 206, 770, 206, 575); x.bezierCurveTo(206, 380, 364, 103, 512, 103); x.closePath();
    x.fillStyle = hell; x.fill(); x.lineWidth = 26; x.stroke();
    x.beginPath(); x.moveTo(352, 550); x.arcTo(352, 262, 800, 552, 72); x.arcTo(810, 552, 352, 845, 72); x.arcTo(352, 845, 352, 550, 72); x.closePath();
    x.fillStyle = dotter; x.fill(); x.lineWidth = 22; x.stroke();
    x.lineWidth = 24; [[588, 330, 606, 356], [662, 372, 684, 352], [284, 522, 306, 544], [588, 768, 602, 744], [668, 716, 692, 732]].forEach(l => { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); });
    x.restore();
  }
  function stoff(art, gilt) {                                                  // gilt: nur beim Vierer, diese Zahl wird hervorgehoben
    const name = art + (gilt || ''); if (stoffe[name]) return stoffe[name];
    const n = ARTEN[art].form, F = form(n), Z = n === 2 ? 640 : n === 20 ? 256 : 320, c = document.createElement('canvas');
    c.width = F.sp * Z; c.height = F.ze * Z;
    const x = c.getContext('2d'), R = Z * 0.48; x.fillStyle = FARBE[art][0]; x.fillRect(0, 0, c.width, c.height);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const zahl = (t, px, my) => {
      x.font = SCHRIFT(px);
      const m = x.measureText(t), h = m.actualBoundingBoxAscent; x.fillText(t, 0, my + h / 2);
      // 6 und 9 bekommen einen Strich, damit man sie auf dem Kopf nicht verwechselt
      if ((t === '6' || t === '9') && F.k.seiten.length > 8) x.fillRect(-m.width * 0.42, my + h / 2 + px * 0.09, m.width * 0.84, px * 0.09);
    };
    F.k.seiten.forEach((s, i) => {
      x.save(); x.translate((i % F.sp + 0.5) * Z, (Math.floor(i / F.sp) + 0.5) * Z); x.fillStyle = FARBE[art][1];
      if (art === 'farbe') {
        const f = W.FARBEN[W.inhalt.farbe[F.k.wert[i] - 1]], a = R * 0.55; x.fillStyle = f[1]; x.beginPath(); x.moveTo(-a + 26, -a); x.arcTo(a, -a, a, a, 26); x.arcTo(a, a, -a, a, 26); x.arcTo(-a, a, -a, -a, 26); x.arcTo(-a, -a, a, -a, 26); x.closePath(); x.fill();
        if (f[0] === 'Weiß') { x.lineWidth = 5; x.strokeStyle = '#B9B4A6'; x.stroke(); }
      } else if (art === 'eigen' || art === 'doppel') {
        const t = art === 'eigen' ? W.inhalt.eigen[F.k.wert[i] - 1] : String(Math.pow(2, F.k.wert[i])); x.font = SCHRIFT(100); zahl(t, Math.min(R * 0.8, R * 0.96 / Math.max(1, x.measureText(t).width) * 100), 0);
      } else if (n === 2) {
        praegung(x, R, i, FARBE.muenze[0], '#FFFBEA', '#6B4600', '#FFA51E');
      } else if (n === 6) {
        PIPS[F.k.wert[i]].forEach(p => {
          const a = p[0] * R * 0.36, b = p[1] * R * 0.36, rr = R * 0.135, g = x.createRadialGradient(a, b - rr * 0.5, rr * 0.1, a, b, rr);
          g.addColorStop(0, '#000'); g.addColorStop(0.75, '#1d1d1d'); g.addColorStop(1, '#4a4a4a'); x.fillStyle = g; x.beginPath(); x.arc(a, b, rr, 0, 7); x.fill();
        });
      } else if (n === 4) {
        const re = K.kreuz(s.auf, s.n), mitte = K.mal(s.n, F.k.h);
        s.ecken.forEach(e => {
          const d = K.minus(F.k.ecken[e], mitte), w = F.k.eckwert[e];
          x.save(); x.rotate(Math.atan2(K.punkt(d, re), K.punkt(d, s.auf))); x.globalAlpha = gilt && gilt !== w ? 0.28 : 1;
          zahl(String(w), R * (gilt === w ? 0.52 : 0.42), -R * 0.42); x.restore();
        });
      } else { const t = ARTEN[art].text(F.k.wert[i]); zahl(t, R * ANTEIL[n] * (t.length > 1 ? 0.84 : 1), n === 10 ? R * 0.1 : 0); }
      x.restore();
    });
    let relief = null;
    if (n === 2) {   // dieselbe Zeichnung als Höhenbild, damit die Prägung im Licht wirklich erhaben wirkt
      const h = document.createElement('canvas'); h.width = c.width / 2; h.height = c.height / 2; const y = h.getContext('2d'); y.scale(0.5, 0.5); y.fillStyle = '#404040'; y.fillRect(0, 0, c.width, c.height);
      F.k.seiten.forEach((s, i) => { y.save(); y.translate((i % F.sp + 0.5) * Z, (Math.floor(i / F.sp) + 0.5) * Z); praegung(y, R, i, '#404040', '#8a8a8a', '#c8c8c8', '#ffffff'); y.restore(); });
      relief = new T.CanvasTexture(h); relief.anisotropy = 8;
    }
    const b = new T.CanvasTexture(c); b.colorSpace = T.SRGBColorSpace; b.anisotropy = 8;
    return (stoffe[name] = new T.MeshPhysicalMaterial({ map: b, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.2, metalness: n === 2 ? 0.45 : 0, envMapIntensity: n === 2 ? 1.1 : 0.7, bumpMap: relief, bumpScale: relief ? 2.2 : 1 }));
  }

  // Lichtkasten für die Spiegelung auf den Würfeln
  function kasten(m) {
    const s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1);
    const flaeche = (h, x, y, z, a, b, c) => { const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(h, h, h) })); o.position.set(x, y, z); o.scale.set(a, b, c); s.add(o); };
    const raum = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x5a6a60, side: T.BackSide })); raum.scale.set(20, 20, 20); s.add(raum);
    flaeche(5, -8, 6, -1, 0.1, 4, 7); flaeche(3, 7, 6, 3, 0.1, 4, 6); flaeche(1.6, 0, 3, 9, 9, 3, 0.1);
    const p = new T.PMREMGenerator(m), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
  }
  function beleuchten(s, m) {
    s.environment = kasten(m); s.add(new T.HemisphereLight(0xffffff, 0x2c5a41, 0.7));
    const l = new T.DirectionalLight(0xfff4e2, 1.9); l.position.set(-9, 13, 1); s.add(l); s.add(l.target); return l;
  }

  function start(leinwand) {
    try { maler = new T.WebGLRenderer({ canvas: leinwand, alpha: true, antialias: true }); } catch (e) { return false; }
    maler.shadowMap.enabled = true; maler.shadowMap.type = T.PCFSoftShadowMap;
    szene = new T.Scene(); blick = new T.PerspectiveCamera(WINKEL, 1, 1, 200);
    licht = beleuchten(szene, maler); licht.castShadow = true; licht.shadow.mapSize.set(2048, 2048); licht.shadow.radius = 5; licht.shadow.normalBias = 0.02;
    boden = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ opacity: 0.42 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; szene.add(boden);
    leinwand.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    leinwand.addEventListener('webglcontextrestored', malen);
    return true;
  }
  // Bildschirm einstellen: px = Bildpunkte je Einheit (Kantenlänge des Sechsers) in der Bildschirmmitte
  function groesse(b, h, px) {
    B = b; H = h; pxe = px;
    maler.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); maler.setSize(b, h, false);
    const weit = h / (2 * Math.tan(WINKEL * Math.PI / 360) * px); blick.aspect = b / h; blick.near = weit * 0.3; blick.far = weit * 3;
    blick.position.set(0, Math.cos(NEIGUNG) * weit, Math.sin(NEIGUNG) * weit); blick.lookAt(0, 0, 0); blick.updateProjectionMatrix(); blick.updateMatrixWorld();
    const s = licht.shadow.camera, w = Math.max(b, h) / px * 0.62 + 1; s.left = s.bottom = -w; s.right = s.top = w; s.near = 1; s.far = 40; licht.position.set(-9, 13, 1); s.updateProjectionMatrix();
  }
  // Bildschirmpunkt -> Ort auf der Höhe y über dem Tisch
  function ort(x, y, hoch) {
    const p = new T.Vector3(x / B * 2 - 1, 1 - y / H * 2, 0.5).unproject(blick).sub(blick.position), t = (hoch - blick.position.y) / p.y;
    return [blick.position.x + p.x * t, 0, blick.position.z + p.z * t];
  }
  function setzen(arten) {
    teile.forEach(m => szene.remove(m)); teile.length = 0;
    arten.forEach(a => { const m = new T.Mesh(form(ARTEN[a].form).geo, stoff(a)); m.castShadow = m.receiveShadow = true; m.userData.art = a; teile.push(m); szene.add(m); });
  }
  function lege(i, p, q) { teile[i].position.set(p[0], p[1], p[2]); teile[i].quaternion.set(q[0], q[1], q[2], q[3]); }
  function gilt(i, wert) { const a = teile[i].userData.art; if (a === 'w4') teile[i].material = stoff(a, wert); }
  function vergiss(art) { if (stoffe[art]) { stoffe[art].map.dispose(); stoffe[art].dispose(); delete stoffe[art]; } }
  function malen() { if (maler) maler.render(szene, blick); }

  // Kleine Bilder der Arten für die Auswahl, einmal gezeichnet
  function bilder(liste) {
    const c = document.createElement('canvas'), m = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }), s = new T.Scene(), k = new T.PerspectiveCamera(20, 1, 1, 50), aus = {};
    m.setSize(240, 240, false); beleuchten(s, m); k.position.set(0, 4.6, 3.6); k.lookAt(0, 0, 0);
    liste.forEach(l => {
      const g = l.arten.map((a, i) => { const f = ARTEN[a].form, o = new T.Mesh(form(f).geo, stoff(a)), q = K.ruhe(f, Math.min(6, ARTEN[a].seiten) === 6 && f === 6 ? l.zeig || 6 : l.zeig || ARTEN[a].seiten, -0.18), v = l.arten.length > 1; o.quaternion.set(q[0], q[1], q[2], q[3]); if (v) { o.position.set(i ? 0.42 : -0.4, 0, i ? 0.45 : -0.12); o.scale.setScalar(0.66); } s.add(o); return o; });
      m.render(s, k); aus[l.name] = c.toDataURL(); g.forEach(o => s.remove(o));
    });
    Object.keys(stoffe).forEach(x => { stoffe[x].needsUpdate = true; });
    m.dispose(); if (m.forceContextLoss) m.forceContextLoss();
    return aus;
  }
  window.Bild = { start: start, groesse: groesse, ort: ort, setzen: setzen, lege: lege, gilt: gilt, malen: malen, vergiss: vergiss, bilder: bilder };
})();
