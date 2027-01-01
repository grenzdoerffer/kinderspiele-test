// Baukasten der Himmelsbahn: viele kleine Formen werden zu einem Körper verschmolzen (schnell zu zeichnen),
// dazu Oberflächen (Metall, Rauhes, Licht), gemalte Texturen und die beiden Fahrzeuge.
(function (w) {
  'use strict';
  const T = w.THREE;
  const zufall = saat => () => (saat = saat * 16807 % 2147483647) / 2147483647;

  // Sammelt Formen in zwei Töpfe: Körper (reagiert auf Licht) und Leuchtendes
  class Bau {
    constructor() { this.k = { p: [], n: [], c: [] }; this.l = { p: [], n: [], c: [] }; this.o = new T.Object3D(); this.f = new T.Color(); }
    dazu(topf, geo, farbe, ort, dreh, mass, glatt) {
      const o = this.o; o.position.set(...(ort || [0, 0, 0])); o.rotation.set(...(dreh || [0, 0, 0])); o.scale.set(...(mass || [1, 1, 1])); o.updateMatrix();
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(o.matrix); if (!glatt) g.computeVertexNormals();
      const p = g.attributes.position.array, n = g.attributes.normal.array, z = this[topf], f = this.f.set(farbe);
      for (let i = 0; i < p.length; i++) { z.p.push(p[i]); z.n.push(n[i]); }
      for (let i = 0; i < p.length; i += 3) z.c.push(f.r, f.g, f.b);
      return this;
    }
    kasten(f, b, h, t, ort, dreh) { return this.dazu('k', new T.BoxGeometry(b, h, t), f, ort, dreh); }
    rohr(f, r1, r2, h, ort, dreh, ecken) { return this.dazu('k', new T.CylinderGeometry(r1, r2, h, ecken || 12), f, ort, dreh, null, true); }
    licht(f, b, h, t, ort, dreh) { return this.dazu('l', new T.BoxGeometry(b, h, t), f, ort, dreh); }
    form(f, geo, ort, dreh, mass, glatt) { return this.dazu('k', geo, f, ort, dreh, mass, glatt); }
    leucht(f, geo, ort, dreh, mass) { return this.dazu('l', geo, f, ort, dreh, mass, true); }
    // Strebe von a nach b
    strebe(f, r, a, b, topf) {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), m = A.clone().add(B).multiplyScalar(0.5), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()), e = new T.Euler().setFromQuaternion(q);
      return this.dazu(topf || 'k', new T.CylinderGeometry(r, r, A.distanceTo(B), 6), f, m.toArray(), [e.x, e.y, e.z], null, true);
    }
    // Karosserie: Querschnitte { z, p: [[x, y], ...] } von oben Mitte nach unten Mitte, gespiegelt und kantig
    huelle(farben, schnitte) {
      const z = this.k, eck = (a, b, c, farbe) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
        this.f.set(farbe); [a, b, c].forEach(q => { z.p.push(...q); z.n.push(n[0] / l, n[1] / l, n[2] / l); z.c.push(this.f.r, this.f.g, this.f.b); });
      };
      const vier = (a, b, c, d, f, s) => { if (s > 0) { eck(a, b, c, f); eck(a, c, d, f); } else { eck(a, c, b, f); eck(a, d, c, f); } };
      const farbe = j => farben[Math.min(j, farben.length - 1)];
      [1, -1].forEach(s => {
        const P = (q, j) => [q.p[j][0] * s, q.p[j][1], q.z];
        for (let i = 0; i < schnitte.length - 1; i++) for (let j = 0; j < schnitte[i].p.length - 1; j++) vier(P(schnitte[i], j), P(schnitte[i], j + 1), P(schnitte[i + 1], j + 1), P(schnitte[i + 1], j), farbe(j), -s);
        [[schnitte[0], -s], [schnitte[schnitte.length - 1], s]].forEach(([q, r]) => { for (let j = 1; j < q.p.length - 1; j++) { const a = P(q, 0), b = P(q, j), c = P(q, j + 1); if (r > 0) eck(a, c, b, farbe(j)); else eck(a, b, c, farbe(j)); } });
      });
      return this;
    }
    fertig() {
      const mach = q => { if (!q.p.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q.c, 3)); g.computeBoundingSphere(); return g; };
      return { k: mach(this.k), l: mach(this.l) };
    }
  }

  // Oberflächen, die alle teilen
  const METALL = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.72, roughness: 0.36, side: T.DoubleSide });
  const LACK = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.24, envMapIntensity: 1.5, side: T.DoubleSide });
  const RAUH = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const LICHT = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  [METALL, LACK, RAUH, LICHT].forEach(m => { m.userData.bleibt = true; });
  function gruppe(modell, stoff) {
    const g = new T.Group();
    if (modell.k) g.add(new T.Mesh(modell.k, stoff || METALL));
    if (modell.l) g.add(new T.Mesh(modell.l, LICHT));
    return g;
  }

  function leinwand(b, h, malen, wiederholt) {
    const c = document.createElement('canvas'); c.width = b; c.height = h; malen(c.getContext('2d'), b, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    if (wiederholt) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; }
    return t;
  }
  // Nahtlos kachelbares Wolkenrauschen, 0 bis 1
  function rauschen(n, saat, stufen) {
    const r = zufall(saat), aus = new Float32Array(n * n); let summe = 0;
    for (let o = 0; o < stufen; o++) {
      const g = 4 << o, a = 1 / (1 << o), feld = Array.from({ length: g * g }, r); summe += a;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / n * g, fy = y / n * g, ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), jx = (ix + 1) % g, jy = (iy + 1) % g;
        aus[y * n + x] += a * ((feld[iy * g + ix] * (1 - su) + feld[iy * g + jx] * su) * (1 - sv) + (feld[jy * g + ix] * (1 - su) + feld[jy * g + jx] * su) * sv);
      }
    }
    for (let i = 0; i < aus.length; i++) aus[i] /= summe;
    return aus;
  }
  const schein = leinwand(64, 64, (c, n) => { const v = c.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [0.12, 0.75], [0.35, 0.22], [1, 0]].forEach(q => v.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')')); c.fillStyle = v; c.fillRect(0, 0, n, n); });
  // Lichthöfe: [x, y, z, Farbe]
  function hoefe(liste, groesse) {
    const p = [], c = [], f = new T.Color(); liste.forEach(q => { p.push(q[0], q[1], q[2]); f.set(q[3]); c.push(f.r, f.g, f.b); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return new T.Points(g, new T.PointsMaterial({ size: groesse, map: schein, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  }

  // ---------- Fahrzeuge (Blick nach -z) ----------
  // Zwei Hüllen, innen weißlich, zur Spitze hin verlöschend
  function flamme(farbe, r, l) {
    const p = [], c = [], ix = [], f = new T.Color(farbe), w = new T.Color('#ffffff'), n = 18, stufen = 8;
    [[1, 1, 0], [0.5, 0.8, 0.35]].forEach(q => { const ab = p.length / 3, o = f.clone().lerp(w, q[2]);
      for (let s = 0; s <= stufen; s++) { const t = s / stufen, ra = r * q[0] * (t < 0.15 ? 0.9 + t * 0.7 : Math.pow(1 - (t - 0.15) / 0.85, 0.8)), h = Math.pow(1 - t, 1.7) * (q[2] ? 1 : 0.6);
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; p.push(Math.cos(a) * ra, Math.sin(a) * ra, t * l * q[1]); c.push(o.r * h, o.g * h, o.b * h); if (s < stufen) { const e = ab + s * n + k, z = ab + s * n + (k + 1) % n; ix.push(e, z, e + n, z, z + n, e + n); } } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false }));
  }
  function phantom(fremd) {
    const b = new Bau(), blau = fremd ? '#6d0a4a' : '#0b2f8f', hell = fremd ? '#e0208c' : '#1c5be0', dunkel = '#10141c', stahl = '#aab4c4', cyan = fremd ? '#ff7ad2' : '#35e6ff';
    b.huelle([hell, blau, dunkel, dunkel], [
      { z: -2.45, p: [[0, 0.5], [0.3, 0.48], [0.42, 0.4], [0.36, 0.32], [0, 0.32]] },
      { z: -1.5, p: [[0, 0.68], [0.46, 0.64], [0.86, 0.5], [0.8, 0.3], [0, 0.28]] },
      { z: -0.4, p: [[0, 0.86], [0.5, 0.82], [1.02, 0.6], [0.98, 0.3], [0, 0.26]] },
      { z: 0.9, p: [[0, 0.98], [0.52, 0.94], [1.16, 0.74], [1.1, 0.34], [0, 0.28]] },
      { z: 1.9, p: [[0, 0.9], [0.5, 0.88], [1, 0.76], [0.92, 0.42], [0, 0.38]] }]);
    // Kanzel aus dunklem Glas
    b.huelle(['#05070c', '#0a0f18'], [{ z: -1.25, p: [[0, 0.72], [0.28, 0.68], [0.4, 0.6]] }, { z: -0.45, p: [[0, 1.16], [0.34, 1.08], [0.5, 0.8]] }, { z: 0.35, p: [[0, 1.24], [0.34, 1.16], [0.5, 0.88]] }, { z: 1.35, p: [[0, 1], [0.2, 0.97], [0.36, 0.9]] }]);
    [-1, 1].forEach(s => {
      // Lufteinlässe, Heckflossen, Frontflügel, Schwebekufen
      b.huelle([blau, dunkel], [{ z: -0.2, p: [[s * 1.1, 0.72], [s * 1.34, 0.6], [s * 1.3, 0.36], [s * 1.02, 0.34]] }, { z: 1.7, p: [[s * 1.05, 0.8], [s * 1.38, 0.68], [s * 1.32, 0.42], [s * 1, 0.4]] }]);
      b.kasten(dunkel, 0.24, 0.26, 0.05, [s * 1.19, 0.52, -0.21]);
      b.kasten(hell, 0.07, 0.75, 0.75, [s * 1.02, 1.12, 1.6], [-0.42, 0, s * -0.3]); b.licht(cyan, 0.09, 0.05, 0.62, [s * 1.125, 1.46, 1.76], [-0.02, 0, s * -0.3]);
      b.kasten(dunkel, 0.75, 0.05, 0.42, [s * 0.72, 0.3, -2.1], [0, s * 0.3, 0]); b.kasten(hell, 0.05, 0.24, 0.5, [s * 1.06, 0.4, -2], [0, 0, 0]);
      b.licht('#f2fbff', 0.32, 0.055, 0.06, [s * 0.42, 0.5, -2.28], [0, s * -0.72, s * -0.12]);
      b.licht(cyan, 0.04, 0.04, 2.4, [s * 1.12, 0.3, 0.1]);
      b.rohr(stahl, 0.33, 0.3, 0.7, [s * 0.5, 0.64, 2], [Math.PI / 2, 0, 0], 16).rohr('#05070c', 0.27, 0.27, 0.72, [s * 0.5, 0.64, 2.01], [Math.PI / 2, 0, 0], 16); b.leucht('#7df1ff', new T.CircleGeometry(0.24, 16), [s * 0.5, 0.64, 2.385]);
      [-1.3, 1.15].forEach(z => { b.rohr(stahl, 0.34, 0.28, 0.14, [s * 0.86, 0.24, z], null, 16); b.leucht(cyan, new T.TorusGeometry(0.29, 0.035, 6, 20), [s * 0.86, 0.17, z], [Math.PI / 2, 0, 0]); });
    });
    b.kasten(stahl, 0.1, 0.05, 1.3, [0, 1.0, 1.1]); b.licht('#ff2b3d', 1.1, 0.06, 0.05, [0, 0.86, 1.92]);
    const g = new T.Group(), kasten = gruppe(b.fertig(), LACK); g.add(kasten);
    const f = [-0.5, 0.5].map(x => { const m = flamme('#46dcff', 0.25, 1.5); m.position.set(x, 0.64, 2.4); kasten.add(m); return m; });
    return { g: g, kasten: kasten, raeder: [], radius: 1, flammen: f, funke: '#7df1ff', schwebt: true };
  }
  function brecher(fremd) {
    const b = new Bau(), rost = fremd ? '#6a1fc0' : '#d1430f', matt = '#1a1c21', stahl = '#9aa3ad', gelb = '#ffb52e';
    b.huelle([rost, rost, matt, matt], [
      { z: -1.95, p: [[0, 1.05], [0.5, 1.03], [0.66, 0.92], [0.6, 0.7], [0, 0.66]] },
      { z: -0.95, p: [[0, 1.26], [0.62, 1.22], [0.84, 1.04], [0.76, 0.66], [0, 0.6]] },
      { z: 0.4, p: [[0, 1.3], [0.7, 1.26], [0.92, 1.06], [0.84, 0.64], [0, 0.58]] },
      { z: 1.75, p: [[0, 1.34], [0.6, 1.32], [0.8, 1.12], [0.7, 0.76], [0, 0.72]] }]);
    b.huelle(['#07090d', matt], [{ z: -0.85, p: [[0, 1.26], [0.5, 1.22], [0.64, 1.16]] }, { z: -0.25, p: [[0, 1.86], [0.44, 1.82], [0.62, 1.3]] }, { z: 0.75, p: [[0, 1.88], [0.44, 1.84], [0.62, 1.32]] }, { z: 1.2, p: [[0, 1.4], [0.46, 1.38], [0.6, 1.3]] }]);
    // Überrollkäfig, Motorblock, Auspuffrohre, Rammbügel, Heckflügel
    [-1, 1].forEach(s => {
      b.strebe(stahl, 0.055, [s * 0.66, 1.2, -0.95], [s * 0.5, 1.96, -0.25]).strebe(stahl, 0.055, [s * 0.5, 1.96, -0.25], [s * 0.5, 1.98, 0.78]).strebe(stahl, 0.055, [s * 0.5, 1.98, 0.78], [s * 0.62, 1.3, 1.6]);
      b.strebe(stahl, 0.1, [s * 0.74, 1.1, 0.95], [s * 0.86, 1.95, 1.35]).strebe('#050505', 0.075, [s * 0.86, 1.9, 1.33], [s * 0.865, 1.97, 1.36]);
      b.strebe(stahl, 0.07, [s * 0.3, 0.7, -1.95], [s * 0.52, 0.55, -2.42]).strebe(stahl, 0.07, [s * 0.52, 0.55, -2.42], [s * 0.52, 1.12, -2.36]);
      b.strebe(matt, 0.06, [s * 0.5, 1.3, 1.6], [s * 0.6, 1.72, 1.9]);
      b.licht('#fff3cf', 0.26, 0.13, 0.05, [s * 0.38, 0.9, -1.97]); b.licht('#ff2418', 0.3, 0.1, 0.05, [s * 0.5, 1.12, 1.78]);
      [-1.32, 1.3].forEach(z => { b.strebe(stahl, 0.07, [s * 0.5, 0.85, z], [s * 1.12, 0.64, z]).strebe(gelb, 0.085, [s * 0.6, 1.24, z], [s * 1, 0.7, z]).strebe(matt, 0.05, [s * 0.55, 0.7, z + 0.35], [s * 1.12, 0.62, z]); });
    });
    b.strebe(stahl, 0.07, [-0.52, 1.12, -2.36], [0.52, 1.12, -2.36]).strebe(stahl, 0.07, [-0.52, 0.8, -2.4], [0.52, 0.8, -2.4]);
    b.kasten('#2b2f36', 0.5, 0.26, 0.6, [0, 1.36, -1.35]).kasten(stahl, 0.34, 0.2, 0.42, [0, 1.56, -1.35]).rohr(gelb, 0.13, 0.13, 0.3, [0, 1.6, -1.6], [Math.PI / 2, 0, 0]);
    b.kasten(rost, 2, 0.06, 0.42, [0, 1.76, 1.95], [0.22, 0, 0]).kasten(matt, 0.05, 0.34, 0.5, [-1, 1.76, 1.95]).kasten(matt, 0.05, 0.34, 0.5, [1, 1.76, 1.95]);
    b.kasten(matt, 1.1, 0.12, 0.12, [0, 2.04, -0.25]); [-0.4, -0.13, 0.13, 0.4].forEach(x => b.licht('#fff3cf', 0.19, 0.11, 0.05, [x, 2.04, -0.33]));
    const g = new T.Group(), kasten = gruppe(b.fertig(), LACK); g.add(kasten);
    const r = new Bau(); r.rohr('#121316', 0.66, 0.66, 0.52, null, [0, 0, Math.PI / 2], 20).rohr(stahl, 0.36, 0.36, 0.55, null, [0, 0, Math.PI / 2], 10).rohr(rost, 0.13, 0.13, 0.62, null, [0, 0, Math.PI / 2], 6);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; [-1, 1].forEach(s => r.kasten('#1d1f23', 0.27, 0.12, 0.13, [s * 0.14, Math.cos(a + s * 0.11) * 0.68, Math.sin(a + s * 0.11) * 0.68], [a + s * 0.11, 0, 0])); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; r.kasten('#22252b', 0.57, 0.34, 0.09, [0, Math.cos(a) * 0.18, Math.sin(a) * 0.18], [a, 0, 0]); }
    const rad = r.fertig(), raeder = [[-1.14, -1.32], [1.14, -1.32], [-1.14, 1.3], [1.14, 1.3]].map(([x, z]) => { const q = gruppe(rad, METALL); q.position.set(x, 0.74, z); g.add(q); return q; });
    const f = [-1, 1].map(s => { const m = flamme('#ff8a2a', 0.13, 0.8); m.position.set(s * 0.87, 1.98, 1.4); m.rotation.x = 0.9; kasten.add(m); return m; });
    return { g: g, kasten: kasten, raeder: raeder, lenkt: 2, radius: 0.74, flammen: f, funke: '#ffb347', schwebt: false };
  }

  // Rad: rund gedrehter Reifen mit Schultern, Felge mit Speichen, Bremsscheibe und Muttern. art: 'stollen' oder 'glatt'
  function radBauen(ra, br, art, felge) {
    const b = new Bau(), gummi = '#15161a', innen = ra * (art === 'glatt' ? 0.62 : 0.56), dreh = (farbe, punkte, n) => b.form(farbe, new T.LatheGeometry(punkte.map(q => new T.Vector2(q[0], q[1])), n || 40), null, [0, 0, Math.PI / 2], null, true), h = br / 2;
    dreh(gummi, [[innen, -h * 0.82], [innen + (ra - innen) * 0.3, -h], [ra * 0.93, -h * 0.97], [ra * 0.985, -h * 0.82], [ra, -h * 0.55], [ra, h * 0.55], [ra * 0.985, h * 0.82], [ra * 0.93, h * 0.97], [innen + (ra - innen) * 0.3, h], [innen, h * 0.82]]);
    dreh(felge, [[innen * 0.9, -h * 0.7], [innen, -h * 0.9], [innen * 1.03, -h * 0.84], [innen * 0.93, -h * 0.5], [innen * 0.9, h * 0.5], [innen * 1.03, h * 0.84], [innen, h * 0.9], [innen * 0.9, h * 0.7]]);
    [-1, 1].forEach(s => { dreh('#0a0b0e', [[0, s * h * 0.2], [innen * 0.92, s * h * 0.2]]); dreh('#c3cad4', [[innen * 0.3, s * h * 0.28], [innen * 0.68, s * h * 0.28]]); });
    const sp = art === 'glatt' ? 10 : 6;
    for (let i = 0; i < sp; i++) { const a = i / sp * Math.PI * 2; [-1, 1].forEach(s => { b.kasten(felge, 0.05, innen * 0.92, innen * (art === 'glatt' ? 0.13 : 0.24), [s * h * 0.62, Math.cos(a) * innen * 0.5, Math.sin(a) * innen * 0.5], [a, 0, s * 0.1]); b.rohr('#d9dee6', 0.018, 0.018, 0.04, [s * h * 0.72, Math.cos(a + 0.3) * innen * 0.2, Math.sin(a + 0.3) * innen * 0.2], [0, 0, Math.PI / 2], 6); }); }
    [-1, 1].forEach(s => b.rohr('#3a3f49', innen * 0.13, innen * 0.2, 0.1, [s * h * 0.72, 0, 0], [0, 0, s * -Math.PI / 2], 12));
    if (art === 'stollen') for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; [-1, 0, 1].forEach(s => { const w = a + (s ? 0.14 : 0); b.kasten('#1c1e23', br * (s ? 0.36 : 0.22), ra * 0.07, ra * 0.16, [s * br * 0.33, Math.cos(w) * ra * 1.01, Math.sin(w) * ra * 1.01], [w, s * 0.35, 0]); }); }
    else [-0.5, -0.17, 0.17, 0.5].forEach(q => dreh('#07080a', [[ra * 1.002, h * (q - 0.03)], [ra * 1.002, h * (q + 0.03)]]));
    return b.fertig();
  }

  // ---------- Fein gearbeitete Modelle: Form aus auto-<name>.js, dazu Bilder für Farbe, Metall und Relief ----------
  const roh = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const auto = {}, adresse = (document.currentScript && document.currentScript.src || '').split('?')[1] || '';
  function laden(name) {
    const m = w.Modelle[name], bild = f => new Promise((ja, nein) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.flipY = false; t.anisotropy = 4; if (f === 'farbe') t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.userData.bleibt = true; ja(t); }; i.onerror = nein; i.src = 'auto-' + name + '-' + f + '.webp' + (adresse ? '?' + adresse : ''); });
    const formen = m.teile.map(q => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Int16Array(roh(q.p)), 3, true)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(roh(q.n)), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(roh(q.u)), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(roh(q.i)), 1)); return g; });
    return Promise.all(['farbe', 'stoff', 'relief'].map(bild)).then(b => { auto[name] = { m: m, formen: formen, bilder: b }; });
  }
  // Das andere Gerät bekommt eine andere Lackfarbe: Der Farbton wird im Bild gedreht, Grau, Glas und Metall bleiben
  function autoStoff(q, dreh) {
    const s = new T.MeshStandardMaterial({ map: q.bilder[0], metalnessMap: q.bilder[1], roughnessMap: q.bilder[1], normalMap: q.bilder[2], metalness: 0.9, roughness: 1, envMapIntensity: 1.4, side: T.DoubleSide }); s.color.setScalar(1.25); s.normalScale.set(0.6, 0.6);
    s.onBeforeCompile = p => { p.uniforms.dreh = { value: dreh }; p.fragmentShader = 'uniform float dreh;\n' + p.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (texture2D(metalnessMap, vMetalnessMapUv).r < 0.2) { vec3 c = diffuseColor.rgb; float hell = max(c.r, max(c.g, c.b)), satt = hell - min(c.r, min(c.g, c.b));
        vec3 k = vec3(0.57735); float co = cos(dreh), si = sin(dreh); diffuseColor.rgb = max(vec3(0.0), c * co + cross(k, c) * si + k * dot(k, c) * (1.0 - co)); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * texelMetalness.r * 1.6;'); };
    return s;
  }
  function feinesAuto(name, o, fremd) {
    const q = auto[name], stoff = autoStoff(q, fremd ? o.fremd : 0), g = new T.Group(), kasten = new T.Group(), netz = i => { const n = new T.Mesh(q.formen[i], stoff); n.scale.setScalar(q.m.mass * (o.mass || 1)); return n; };
    const rumpf = netz(0); rumpf.position.y = o.hoch || 0; rumpf.rotation.x = o.neig || 0; kasten.add(rumpf); g.add(kasten);
    if (o.bug) { const n = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshStandardMaterial({ color: '#15171d', roughness: 0.35, metalness: 0.5 })); n.position.set(0, o.bug[0], o.bug[1]); n.scale.set(o.bug[2], o.bug[3], o.bug[4]); kasten.add(n); }
    const raeder = (q.m.raeder || []).map((r, i) => { const e = new T.Group(); e.position.set(r[0], r[1] + (o.hoch || 0), r[2]); e.add(netz(i + 1)); g.add(e); return e; });
    const radius = o.rad ? o.rad.r[0] : 1;
    if (o.rad) { const w = o.rad; w.ort.forEach((q, i) => (q[0] ? [-1, 1] : [0]).forEach(s => { const m = gruppe(radBauen(w.r[i], w.b[i], w.art, fremd ? w.felgeFremd || w.felge : w.felge), METALL), e = new T.Group(); e.add(m); e.position.set(s * q[0], w.r[i], q[1]); (o.neigung ? kasten : g).add(e); raeder.push(e); })); }
    const f = o.duesen.map(d => { const m = flamme(fremd ? o.glutFremd : o.glut, d[3], d[4]); m.position.set(d[0], d[1] + (o.hoch || 0), d[2]); kasten.add(m); return m; });
    return { g: g, kasten: kasten, raeder: raeder, lenkt: o.neigung ? 1 : 2, neigung: o.neigung, foto: o.foto, radius: o.rad ? radius : q.m.radius || 1, flammen: f, funke: fremd ? o.glutFremd : o.glut, schwebt: !raeder.length };
  }
  const AUTOS = {
    phantom: { hoch: 0.22, mass: 1.12, fremd: 1.6, glut: '#46dcff', glutFremd: '#ff7ad2', duesen: [[-0.75, 0.57, 2.45, 0.4, 1.7], [0.75, 0.57, 2.45, 0.4, 1.7]] },
    brecher: { mass: 1.16, fremd: -1.9, glut: '#ff8a2a', glutFremd: '#c08aff', duesen: [[-0.62, 0.92, 2.72, 0.11, 0.75], [-0.42, 0.92, 2.72, 0.11, 0.75], [0.42, 0.92, 2.72, 0.11, 0.75], [0.62, 0.92, 2.72, 0.11, 0.75]], rad: { art: 'stollen', felge: '#4a515d', ort: [[1.2, -1.61], [1.2, 1.51]], r: [0.6, 0.6], b: [0.44, 0.44] } },
    hornisse: { mass: 1.15, hoch: -0.08, neig: -0.046, fremd: 2.2, glut: '#ffb52e', glutFremd: '#7affc0', duesen: [[0, 1.17, 2.7, 0.4, 1.6]], rad: { art: 'glatt', felge: '#8d95a3', ort: [[1.17, -1.54], [1.19, 1.72]], r: [0.55, 0.59], b: [0.42, 0.48] } },
    nachtfalke: { hoch: 0.12, mass: 0.94, fremd: 1.9, glut: '#ff9a3c', glutFremd: '#7affc0', duesen: [[0, 0.93, 2.2, 0.44, 1.7], [-1.46, 0.86, 2.0, 0.24, 1.1], [1.46, 0.86, 2.0, 0.24, 1.1]] },
    koloss: { mass: 0.9, fremd: 1.9, glut: '#ff8a2a', glutFremd: '#7affc0', duesen: [[-0.38, 2.07, 2.12, 0.17, 1.1], [0.38, 2.07, 2.12, 0.17, 1.1]], rad: { art: 'stollen', felge: '#7d8694', ort: [[1.02, -1.47], [1.02, 1.14]], r: [0.7, 0.7], b: [0.72, 0.72] } },
    blitz: { mass: 1.12, fremd: 2.4, neigung: 2.6, glut: '#ff5ad0', glutFremd: '#7affc0', duesen: [[0.17, 2.04, 1.68, 0.11, 1.2]], rad: { art: 'glatt', felge: '#c93a9a', felgeFremd: '#4fae8c', ort: [[0, -1.59], [0, 1.5]], r: [0.67, 0.77], b: [0.3, 0.58] } },
    dreizack: { mass: 1.05, foto: 2.35, bug: [1.0, -1.0, 0.72, 0.55, 1.12], fremd: 2.6, glut: '#46dcff', glutFremd: '#ff7ad2', duesen: [[-0.49, 0.68, 1.62, 0.13, 1], [0.49, 0.68, 1.62, 0.13, 1]], rad: { art: 'glatt', felge: '#c4ccd8', ort: [[1.6, 0.14], [0, 1.57]], r: [0.72, 0.72], b: [0.46, 0.62] } },
    skarabaeus: { mass: 0.95, fremd: 2.1, glut: '#8dff5a', glutFremd: '#ffb52e', duesen: [[0, 1.27, 2.0, 0.34, 1.7]] }
  };
  const bereit = Promise.all(Object.keys(AUTOS).filter(k => w.Modelle && w.Modelle[k]).map(laden));
  const wagenBauen = (name, fremd) => auto[name] ? feinesAuto(name, AUTOS[name], fremd) : name === 'phantom' || name === 'nachtfalke' ? phantom(fremd) : brecher(fremd);

  w.Teile = { radBauen: radBauen, bereit: bereit, Bau: Bau, METALL: METALL, LACK: LACK, RAUH: RAUH, LICHT: LICHT, gruppe: gruppe, leinwand: leinwand, rauschen: rauschen, zufall: zufall, hoefe: hoefe, schein: schein, fahrzeuge: fremd => { const a = {}; Object.keys(w.Fahrt.WAGEN).forEach(k => { a[k] = wagenBauen(k, fremd); }); return a; } };
})(window);
