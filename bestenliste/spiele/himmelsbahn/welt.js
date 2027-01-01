// Bild der Himmelsbahn: Kamera, Fahrzeug, Schatten, Scheinwerfer und Funken. Die Welten selbst stehen in deko.js.
(function (w) {
  'use strict';
  const T = w.THREE, S = w.Strecke, { leinwand, schein } = w.Teile;

  function neu(leinwandElement) {
    const maler = new T.WebGLRenderer({ canvas: leinwandElement, antialias: true, powerPreference: 'high-performance' });
    maler.toneMapping = T.ACESFilmicToneMapping;
    const szene = new T.Scene(), auge3 = new T.PerspectiveCamera(62, 1, 0.3, 1100);
    szene.fog = new T.Fog('#000', 100, 600);
    const himmel = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false }));
    himmel.renderOrder = -1; szene.add(himmel);

    let bahn = null, deko = null, fahrzeug = null;
    const fahrzeuge = w.Teile.fahrzeuge(); let fremde = null, fremd = null;
    const weichRund = leinwand(64, 64, (c, n) => { const v = c.createRadialGradient(32, 32, 6, 32, 32, 32); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, n, n); });
    const schatten = new T.Mesh(new T.PlaneGeometry(4.2, 5.8), new T.MeshBasicMaterial({ map: weichRund, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    szene.add(schatten); schatten.visible = false;
    // Scheinwerferkegel auf der Fahrbahn
    const strahl = new T.Mesh(new T.PlaneGeometry(8, 15), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, map: leinwand(128, 128, (c, n) => {
      [0.36, 0.64].forEach(x => { const v = c.createRadialGradient(n * x, n * 0.5, 2, n * x, n * 0.5, n * 0.36); v.addColorStop(0, 'rgba(255,240,210,.5)'); v.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = v; c.fillRect(0, 0, n, n); }); }) }));
    szene.add(strahl); strahl.visible = false;

    // Funken: Triebwerksglut, Aufprall, Kristallsplitter
    const N = 90, funken = new T.InstancedMesh(new T.OctahedronGeometry(0.11), new T.MeshBasicMaterial({ toneMapped: false }), N);
    funken.frustumCulled = false; szene.add(funken);
    const teilchen = Array.from({ length: N }, () => ({ l: 0, p: [0, 0, 0], v: [0, 0, 0], g: 1, zieh: 0 }));
    let naechstes = 0;
    const o3 = new T.Object3D(), farb = new T.Color();
    for (let i = 0; i < N; i++) funken.setColorAt(i, farb.set('#ffffff'));
    function funke(p, v, o) {
      const t = teilchen[naechstes]; t.l = o.l; t.voll = o.l; t.p = p.slice(); t.v = v; t.g = o.g || 1; t.zieh = o.zieh || 0;
      funken.setColorAt(naechstes, farb.set(o.farbe)); funken.instanceColor.needsUpdate = true;
      naechstes = (naechstes + 1) % N;
    }
    function wegwerfen(o) {
      szene.remove(o);
      o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && !m.material.userData.bleibt) { ['map', 'emissiveMap'].forEach(k => { if (m.material[k] && m.material[k] !== schein && !m.material[k].userData.bleibt) m.material[k].dispose(); }); m.material.dispose(); } if (m.isInstancedMesh) m.dispose(); });
    }
    function bauen(b) {
      if (deko) { wegwerfen(deko.welt); deko.weg(); }
      bahn = b; deko = w.Deko.bauen(b, szene, himmel, maler); szene.add(deko.welt);
    }
    function waehle(art) {
      Object.keys(fahrzeuge).forEach(k => szene.remove(fahrzeuge[k].g));
      fahrzeug = fahrzeuge[art]; fahrzeug.art = art; szene.add(fahrzeug.g); fahrzeug.feder = { h: 0, v: 0 };
    }
    const vR = new T.Vector3(), vU = new T.Vector3(), vT = new T.Vector3(), mat4 = new T.Matrix4(), quat = new T.Quaternion(), kamP = new T.Vector3(), kamU = new T.Vector3(0, 1, 0), blick = new T.Vector3();
    const kRahmen = S.neuerRahmen(); let kamNeu = true, ruckeln = 0, weite = 62;

    const ring = new T.Mesh(new T.RingGeometry(1.7, 2.3, 36), new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, toneMapped: false, fog: false, side: T.DoubleSide, depthWrite: false })); ring.visible = false; szene.add(ring);
    // Fahrzeug an seinen Platz: Lage, Federung (sie gibt nach Landungen nach), Neigung, Flammen, Räder
    function hinstellen(fahrzeug, z, dt, kamNeu) {
      const f = z.f, g = fahrzeug.g, feder = fahrzeug.feder;
      vR.set(...f.r); vU.set(...f.u); vT.set(...f.t);
      if (z.modus === 'bahn') quat.setFromRotationMatrix(mat4.makeBasis(vR, vU, vT.clone().negate()));
      else if (z.modus === 'luft') g.userData.q = quat.setFromRotationMatrix(mat4.makeBasis(vR, vU, vT.clone().negate()));
      if (z.modus === 'fall') g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0.7, 0.2, 0.68).normalize(), dt * 5));
      else {
        quat.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -z.psi));
        if (kamNeu) g.quaternion.copy(quat); else g.quaternion.slerp(quat, 1 - Math.exp(-(z.modus === 'luft' ? 7 : 22) * dt));
      }
      g.position.set(z.P[0], z.P[1], z.P[2]);
      // Federung, Neigung, Räder, mitwippender Fahrer
      const weich = fahrzeug.art === 'brecher';
      feder.v += (-feder.h * (weich ? 130 : 220) - feder.v * (weich ? 6 : 16)) * dt; feder.h += feder.v * dt;
      feder.h = Math.max(-0.4, Math.min(0.5, feder.h));
      fahrzeug.kasten.position.y = feder.h + (z.modus === 'bahn' ? Math.sin(z.uhr * 31) * 0.012 * Math.min(1, z.tempo / 10) : 0);
      fahrzeug.kasten.scale.y = 1 + feder.h * 0.35;
      const neig = z.lenk * Math.min(1, Math.abs(z.tempo) / 15);
      fahrzeug.kasten.rotation.z += ((weich ? 0.13 : 0.2) * (fahrzeug.neigung || 1) * neig - fahrzeug.kasten.rotation.z) * Math.min(1, 9 * dt);
      if (fahrzeug.schwebt) fahrzeug.kasten.position.y += 0.1 + Math.sin(z.uhr * 3.1) * 0.05;
      const schub = z.turbo > 0 ? 1.7 : z.gas ? 0.75 + Math.random() * 0.2 : 0.2; fahrzeug.flammen.forEach(m => { m.scale.set(0.8 + schub * 0.2, 0.8 + schub * 0.2, schub); });
      fahrzeug.raeder.forEach((r, i) => { r.rotation.order = 'YXZ'; r.rotation.x -= z.tempo * dt / fahrzeug.radius; r.rotation.y = i < fahrzeug.lenkt ? -z.lenk * 0.4 : 0; });
    }
    function zeige(z, dt) {
      const f = z.f;
      hinstellen(fahrzeug, z, dt, kamNeu);
      // Schatten liegt auf der Bahn
      const drueber = !z.frei && (z.brett >= 0 || z.platte || !bahn.luecke[f.i]) && z.modus !== 'fall' && Math.abs(z.x) < f.breite / 2;
      schatten.visible = drueber;
      if (drueber) {
        schatten.position.set(...[0, 1, 2].map(k => f.p[k] + f.r[k] * z.x + f.u[k] * (z.brett >= 0 || z.platte ? z.h + 0.09 : 0.09)));
        schatten.quaternion.setFromRotationMatrix(mat4.makeBasis(vR, vT, vU));
        const a = Math.max(0.35, 1 - z.h / 14); schatten.scale.setScalar(a); schatten.material.opacity = 0.62 * a;
      }
      strahl.visible = drueber && bahn.name !== 'wolken' && !bahn.loop[f.i] && z.modus === 'bahn' && z.brett < 0 && !z.platte && !bahn.luecke[Math.min(bahn.n - 1, f.i + 32)];
      if (strahl.visible) {
        S.rahmen(bahn, z.s + 9, kRahmen); const q = z.x + Math.tan(z.psi) * 9;
        strahl.position.set(...[0, 1, 2].map(k => kRahmen.p[k] + kRahmen.r[k] * q + kRahmen.u[k] * 0.1));
        strahl.quaternion.setFromRotationMatrix(mat4.makeBasis(new T.Vector3(...kRahmen.r), new T.Vector3(...kRahmen.t), new T.Vector3(...kRahmen.u)));
      }
      // Im freien Flug zeigt ein Leuchtring, wo der Wagen aufkommt
      ring.visible = false;
      if (z.frei) { const l = w.Fahrt.flugziel(bahn, z.P, z.V, z.ab, false); if (l) {
        S.rahmen(bahn, l.s, kRahmen); ring.visible = true; ring.material.color.set(deko.W.kristall);
        ring.position.set(...[0, 1, 2].map(k => kRahmen.p[k] + kRahmen.r[k] * l.x + kRahmen.u[k] * 0.15));
        ring.quaternion.setFromRotationMatrix(mat4.makeBasis(new T.Vector3(...kRahmen.r), new T.Vector3(...kRahmen.t), new T.Vector3(...kRahmen.u)));
      } }
      spuren(z, dt);
      kamera(z, dt);
    }
    // Das Fahrzeug des anderen Geräts: andere Farben, Pfeil darüber. Dicht vor der Kamera wird es durchsichtig.
    const pfeil = new T.Mesh(new T.ConeGeometry(0.55, 0.9, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#ff7ad2', transparent: true, opacity: 0.9, depthTest: false, fog: false, toneMapped: false }));
    pfeil.renderOrder = 5; pfeil.visible = false; szene.add(pfeil);
    function zeigeFremd(q, z, dt) {
      const art = q && q.art;
      if ((fremd && fremd.art) !== (art || null)) {
        if (fremd) szene.remove(fremd.g);
        fremd = null;
        if (art) {
          if (!fremde) {
            fremde = w.Teile.fahrzeuge(true);
            Object.keys(fremde).forEach(k => { const e = fremde[k], neu = new Map(); e.art = k; e.stoffe = []; e.g.traverse(m => { if (!m.material) return; if (!neu.has(m.material)) { const c = m.material.clone(); c.userData = { voll: c.opacity, klar: c.transparent }; neu.set(m.material, c); e.stoffe.push(c); } m.material = neu.get(m.material); }); });
          }
          fremd = fremde[art]; fremd.feder = { h: 0, v: 0 }; fremd.neu = true; szene.add(fremd.g);
        }
      }
      pfeil.visible = !!fremd;
      if (!fremd) return;
      hinstellen(fremd, q, dt, fremd.neu); fremd.neu = false;
      const weit = auge3.position.distanceTo(fremd.g.position), nah = Math.hypot(q.P[0] - z.P[0], q.P[1] - z.P[1], q.P[2] - z.P[2]);
      const klar = Math.max(0.12, Math.min(1, (weit - 3) / 5.5, 0.35 + nah / 4));
      fremd.stoffe.forEach(m => { const t = m.userData.klar || klar < 0.98; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = m.userData.voll * klar; });
      const g = Math.max(0.8, Math.min(9, weit / 22));
      pfeil.position.copy(fremd.g.position).addScaledVector(vU.set(...q.f.u), 2.6 + g * 0.7 + Math.sin(q.uhr * 4) * 0.12 * g); pfeil.scale.setScalar(g);
      pfeil.quaternion.setFromUnitVectors(vR.set(0, 1, 0), vU); pfeil.material.opacity = 0.9 * Math.min(1, (weit - 3) / 6);
    }
    function spuren(z, dt) {
      if (z.modus === 'fall' || dt <= 0) return;
      const viel = z.turbo > 0 ? 45 : Math.abs(z.quer) > 3 ? 34 : z.tempo > 10 ? 5 : 0;
      if (Math.random() < viel * dt) {
        const f = z.f, sx = Math.random() < 0.5 ? -0.7 : 0.7, p = [0, 1, 2].map(k => z.P[k] - f.t[k] * 1.9 + f.r[k] * sx + f.u[k] * 0.3);
        funke(p, [0, 1, 2].map(k => z.V[k] * 0.45 + f.u[k] * (1 + Math.random() * 3) + (Math.random() - 0.5) * 4), { l: 0.3 + Math.random() * 0.4, g: 0.5 + Math.random() * 0.6, zieh: 14, farbe: fahrzeug.funke });
      }
    }
    function kamera(z, dt) {
      const f = z.f, hoch = auge3.aspect < 1;
      const ab = hoch ? 12 : 9.5, hoehe = hoch ? 5.6 : 4.3;
      let zielP, zielU;
      if (z.modus === 'fall') { blick.lerp(vR.set(...z.P), Math.min(1, 8 * dt)); auge3.up.copy(kamU); auge3.lookAt(blick); return; }
      const imLoop = bahn.loop[f.i] || bahn.loop[Math.max(0, f.i - 18)];
      if (z.modus === 'bahn' && imLoop) {               // im Looping folgt die Kamera der Bahn selbst
        S.rahmen(bahn, z.s - ab + 1.5, kRahmen);
        zielP = new T.Vector3(...[0, 1, 2].map(k => kRahmen.p[k] + kRahmen.r[k] * z.x * 0.8 + kRahmen.u[k] * (hoehe - 0.6) - z.P[k]));
        zielU = vU.set(...f.u);
      } else {
        const c = Math.cos(z.psi * 0.55), q = Math.sin(z.psi * 0.55);
        zielP = new T.Vector3(...[0, 1, 2].map(k => -(f.t[k] * c + f.r[k] * q) * ab + f.u[k] * hoehe));
        if (z.modus === 'luft') zielP.y = Math.max(zielP.y, hoehe - 0.5);
        zielU = vU.set(f.u[0] * 0.6, f.u[1] * 0.6 + 0.4, f.u[2] * 0.6).normalize();
      }
      const a = kamNeu ? 1 : 1 - Math.exp(-(imLoop ? 14 : 6.5) * dt);
      kamP.lerp(zielP, a); kamU.lerp(zielU, a).normalize();
      auge3.position.set(z.P[0] + kamP.x, z.P[1] + kamP.y, z.P[2] + kamP.z);
      if (ruckeln > 0.01) { ruckeln *= Math.exp(-7 * dt); auge3.position.y += Math.sin(z.uhr * 70) * ruckeln; auge3.position.x += Math.cos(z.uhr * 57) * ruckeln; }
      const vorn = new T.Vector3(...[0, 1, 2].map(k => z.P[k] + f.t[k] * (imLoop ? 3 : 6) + f.u[k] * 1.5));
      blick.lerp(vorn, kamNeu ? 1 : 1 - Math.exp(-20 * dt)); if (kamNeu) blick.copy(vorn);
      auge3.up.copy(kamU); auge3.lookAt(blick);
      const w2 = (hoch ? 78 : 62) + Math.max(0, z.tempo - 24) * 0.9;
      weite += (w2 - weite) * Math.min(1, 4 * dt);
      if (Math.abs(auge3.fov - weite) > 0.05) { auge3.fov = weite; auge3.updateProjectionMatrix(); }
      kamNeu = false;
    }

    // Bewegliches der Welt: Hämmer, Sterne, Funken, Schubfelder
    const vornP = new T.Vector3();
    function belebe(uhr, dt, z) {
      if (z) vornP.set(z.P[0] + z.f.t[0] * 40, z.P[1], z.P[2] + z.f.t[2] * 40); else vornP.copy(auge3.position);
      deko.belebe(uhr, z, auge3.position, vornP);
      teilchen.forEach((t, i) => {
        t.l -= dt;
        if (t.l > 0) { t.v[1] -= t.zieh * dt; for (let k = 0; k < 3; k++) t.p[k] += t.v[k] * dt; o3.position.set(...t.p); o3.scale.setScalar(t.g * Math.min(1, t.l / t.voll * 2.5)); } else { o3.position.set(0, -999, 0); o3.scale.setScalar(0.0001); }
        o3.rotation.set(0, 0, 0); o3.updateMatrix(); funken.setMatrixAt(i, o3.matrix);
      });
      funken.instanceMatrix.needsUpdate = true;
    }
    function splitter(p, zahl, wucht, farben) {
      farben = farben || [deko.W.kristall, '#ffffff'];
      for (let i = 0; i < zahl; i++) funke(p.slice(), [(Math.random() - 0.5) * wucht, Math.random() * wucht, (Math.random() - 0.5) * wucht], { l: 0.8 + Math.random(), g: 0.7 + Math.random(), zieh: 12, farbe: farben[i % farben.length] });
    }
    // Startbild: langsamer Flug an der Strecke entlang
    function rundflug(uhr) {
      const s = 40 + uhr * 11 % (bahn.laenge - 260); S.rahmen(bahn, s, kRahmen);
      const hoch = 9 + Math.sin(uhr * 0.13) * 3, p = kRahmen.p.map((e, k) => e + kRahmen.t[k] * -4 + (k === 1 ? hoch : 0));
      S.rahmen(bahn, s + 42, kRahmen); auge3.position.set(...p); auge3.up.set(0, 1, 0); blick.lerp(vR.set(...kRahmen.p), kamNeu ? 1 : 0.05); kamNeu = false; auge3.lookAt(blick);
      if (auge3.fov !== 66) { auge3.fov = weite = 66; auge3.updateProjectionMatrix(); }
    }
    // Bilder der Fahrzeuge für die Auswahl, einmal mit demselben Maler aufgenommen
    function bilder() {
      const s2 = new T.Scene(), k = new T.PerspectiveCamera(28, 1.5, 0.1, 60), aus = {};
      s2.background = new T.Color('#141a26'); s2.environment = szene.environment; s2.add(new T.HemisphereLight('#dfe8ff', '#2a3040', 1.6)); const l = new T.DirectionalLight('#ffffff', 3.4); l.position.set(-2, 3, -1.6); s2.add(l);
      s2.add(new T.Mesh(new T.CircleGeometry(9, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#20283a', roughness: 0.35, metalness: 0.6 })));
      k.position.set(-6, 3.1, -7.6); k.lookAt(0, 0.85, 0.1); maler.setPixelRatio(1); maler.setSize(600, 400, false);
      Object.keys(fahrzeuge).forEach(art => { const g = fahrzeuge[art].g; g.position.set(0, 0, 0); g.quaternion.identity(); g.rotation.y = fahrzeuge[art].foto || 0; fahrzeuge[art].flammen.forEach(m => { m.scale.z = 0.4; }); s2.add(g); g.scale.setScalar(Math.min(1, 2.1 / Math.max(0.1, new T.Box3().setFromObject(fahrzeuge[art].kasten.children[0]).max.y))); maler.render(s2, k); aus[art] = leinwandElement.toDataURL('image/jpeg', 0.88); g.scale.setScalar(1); g.rotation.y = 0; s2.remove(g); g.traverse(n => { if (n.material && n.material.metalnessMap) ['map', 'metalnessMap', 'normalMap'].forEach(b => { n.material[b].dispose(); }); }); });
      return aus;
    }
    return {
      bauen: bauen, waehle: waehle, zeige: zeige, zeigeFremd: zeigeFremd, belebe: belebe, splitter: splitter, rundflug: rundflug, bilder: bilder,
      ohneWagen: () => { if (fahrzeug) szene.remove(fahrzeug.g); zeigeFremd(null); schatten.visible = strahl.visible = false; kamNeu = true; },
      tor: i => { if (deko.tore[i]) deko.tore[i].color.set('#3dff8a'); },
      toreNeu: () => deko.tore.forEach(m => m.color.set('#2f8dff')),
      stoss: (landung, wucht) => { fahrzeug.feder.v -= Math.min(5, landung * 0.3); ruckeln = Math.min(0.35, wucht || 0); },
      kameraNeu: () => { kamNeu = true; },
      groesse: (b, h, dichte) => { maler.setPixelRatio(dichte); maler.setSize(b, h, false); auge3.aspect = b / h; auge3.updateProjectionMatrix(); },
      male: () => { himmel.position.copy(auge3.position); maler.render(szene, auge3); },
      zahlen: () => ({ calls: maler.info.render.calls, triangles: maler.info.render.triangles, speicher: maler.info.memory.geometries + '+' + maler.info.memory.textures }), maler: maler
    };
  }
  w.Welt = { neu: neu };
})(window);
