// TROLLSALTO, Figuren: lädt die selbst berechneten Trolle (werkzeuge/trollsalto-figuren.py) und setzt Augen mit Lidern ein.
'use strict';
(function () {
  const T = THREE, TS = window.TS = window.TS || {};
  let koernung = null;
  function korn() {                                  // feine Hautstruktur, einmal berechnet
    if (koernung) return koernung;
    const n = 256, f = new Float32Array(n * n);
    let s = 91; const zufall = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [z, st] of [[8, 0.5], [20, 0.5], [44, 0.42], [90, 0.3]]) {
      const g = Array.from({ length: z * z }, zufall);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * z, v = y / n * z, i = u | 0, j = v | 0, a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (k, l) => g[(l % z) * z + k % z];
        f[y * n + x] += st * ((h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q);
      }
    }
    const d = new Uint8Array(n * n * 4); f.forEach((v, i) => { const w = Math.max(0, Math.min(255, (v / 1.72 - 0.25) * 2 * 255)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = w; d[i * 4 + 3] = 255; });
    koernung = new T.DataTexture(d, n, n); koernung.wrapS = koernung.wrapT = T.RepeatWrapping; koernung.magFilter = T.LinearFilter; koernung.minFilter = T.LinearMipmapLinearFilter; koernung.generateMipmaps = true; koernung.anisotropy = 4; koernung.needsUpdate = true;
    return koernung;
  }
  function stoff() {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = s => {
      s.uniforms.korn = { value: korn() };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glanz; varying float vGlanz; varying vec3 vOrt; varying vec3 vRicht;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlanz = glanz; vOrt = position; vRicht = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D korn; varying float vGlanz; varying vec3 vOrt; varying vec3 vRicht;
float hoehe(vec3 p, vec3 w) { return texture2D(korn, p.zy).r * w.x + texture2D(korn, p.xz).r * w.y + texture2D(korn, p.xy).r * w.z; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 gw = pow(abs(vRicht), vec3(4.0)); gw /= gw.x + gw.y + gw.z; float hoch = hoehe(vOrt * 1.9, gw); diffuseColor.rgb *= 0.80 + 0.40 * hoch;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vGlanz + (0.5 - hoch) * 0.25, 0.12, 1.0);')
        .replace('#include <normal_fragment_maps>', `vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx);
float dt = dot(sx, rx) * faceDirection, hx = hoehe((vOrt + dFdx(vOrt)) * 1.9, gw) - hoch, hy = hoehe((vOrt + dFdy(vOrt)) * 1.9, gw) - hoch; vec3 gr = sign(dt) * 0.0095 * (hx * rx + hy * ry); normal = normalize(abs(dt) * normal - gr);`);
    };
    return m;
  }
  function augenbild(iris) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#e9dfc4'; g.fillRect(0, 0, 256, 128);
    const x = 64, y = 64;                                         // Mitte zeigt nach vorn (+z)
    g.strokeStyle = 'rgba(150,50,30,.35)'; g.lineWidth = 0.7;
    for (let i = 0; i < 26; i++) { const w = i * 2.4; g.beginPath(); g.moveTo(x + Math.cos(w) * 46, y + Math.sin(w) * 46); g.quadraticCurveTo(x + Math.cos(w + 0.2) * 34, y + Math.sin(w + 0.2) * 34, x + Math.cos(w + 0.05) * 25, y + Math.sin(w + 0.05) * 25); g.stroke(); }
    const v = g.createRadialGradient(x, y, 3, x, y, 21); v.addColorStop(0, iris[0]); v.addColorStop(0.7, iris[1]); v.addColorStop(1, '#1c0d04');
    g.fillStyle = v; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,220,130,.4)'; for (let i = 0; i < 30; i++) { const w = i / 30 * 6.283; g.beginPath(); g.moveTo(x + Math.cos(w) * 9, y + Math.sin(w) * 9); g.lineTo(x + Math.cos(w) * 17, y + Math.sin(w) * 17); g.stroke(); }
    g.fillStyle = '#080402'; g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  async function laden(art, mitte) {
    const roh = TS.ROH ? Uint8Array.from(atob(TS.ROH[art]), c => c.charCodeAt(0)).buffer : await new Promise((ja, nein) => { const x = new XMLHttpRequest(); x.open('GET', TS.DATEI(art)); x.responseType = 'arraybuffer'; x.onload = () => x.response && x.response.byteLength > 1000 ? ja(x.response) : nein(new Error('Figur fehlt')); x.onerror = nein; x.send(); });
    const kopf = new Uint32Array(roh, 0, 2), n = kopf[0], m = kopf[1]; let o = 8;
    const p = new Uint16Array(roh, o, n * 3); o += n * 6; const idx = new Uint16Array(roh, o, m); o += m * 2; const nn = new Int8Array(roh, o, n * 3); o += n * 3; const c = new Uint8Array(roh, o, n * 4); o += n * 4; const gl = new Uint8Array(roh, o, n);
    const pos = new Float32Array(n * 3), farbe = new Uint8Array(n * 4);
    for (let i = 0; i < n * 3; i++) pos[i] = p[i] / 65535 * 2.6 - 1.3 - mitte[i % 3];
    for (let i = 0; i < n; i++) { const ao = Math.pow(c[i * 4 + 3] / 255, 0.85); for (let k = 0; k < 3; k++) farbe[i * 4 + k] = 255 * Math.pow(c[i * 4 + k] / 255, 2.1) * ao; farbe[i * 4 + 3] = 255; }
    const g = new T.BufferGeometry();
    const n4 = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) n4[i * 4 + k] = nn[i * 3 + k];
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n4, 4), 3, 0, true)); g.setAttribute('color', new T.BufferAttribute(farbe, 4, true)); g.setAttribute('glanz', new T.BufferAttribute(new Uint8Array(gl), 1, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1));
    const troll = new T.Group(), koerper = new T.Mesh(g, stoff()); koerper.castShadow = koerper.receiveShadow = true; troll.add(koerper);
    const augeM = new T.MeshStandardMaterial({ map: augenbild(art === 'a' ? ['#ffb52e', '#b55a0a'] : ['#a8d468', '#3f7a2c']), roughness: 0.08 }), lidM = new T.MeshStandardMaterial({ color: new T.Color(art === 'a' ? '#5a5f38' : '#80563d'), roughness: 0.7 });
    const lider = [], augen = [];
    for (const s of [-1, 1]) {
      const a = new T.Group(); a.position.set(s * 0.135 - mitte[0], 0.708 - mitte[1], 0.316 - mitte[2]);
      const auge = new T.Mesh(new T.SphereGeometry(0.081, 28, 20), augeM); a.add(auge); augen.push(auge);
      const lid = new T.Mesh(new T.SphereGeometry(0.0865, 24, 10, 0, 6.2832, 0, 1.5708), lidM), unten = new T.Mesh(lid.geometry, lidM); a.add(lid); a.add(unten); unten.rotation.x = Math.PI + 0.52; lider.push(lid); troll.add(a); a.rotation.y = s * 0.1; a.rotation.z = -s * 0.16;
    }
    // zu: 0 offen, 1 geschlossen; blick: Drehung der Augen
    troll.userData.lid = zu => lider.forEach(l => { l.rotation.x = -0.5 + zu * 1.0; });
    troll.userData.blick = (x, y) => augen.forEach(a => { a.rotation.y = x; a.rotation.x = y; });
    troll.userData.lid(0.1); return troll;
  }
  TS.Figur = { laden, korn };
})();
