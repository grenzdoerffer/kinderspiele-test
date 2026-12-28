// Macht die Kachel aus der echten Szene. Aufruf: node werkzeuge/trollsalto-kachel.js <Bild.png>, danach in WebP 720 x 960 wandeln.
'use strict';
const { seite } = require('./trollsalto-schau.js');
(async () => {
  const s = await seite('spiele/trollsalto/index.html', 720, 960, 2); await s.warte('window.TS&&TS.bereit');
  await s.js(`(()=>{document.querySelectorAll('body>*:not(#buehne):not(script)').forEach(e=>e.style.display='none');window.requestAnimationFrame=()=>0;const [a,b]=TS.pruef.trolle(),B=TS.pruef.bild(),k=B.kamera;
    b.position.set(0.75,0.93,0.5);b.quaternion.setFromEuler(new THREE.Euler(0,-0.35,0));b.userData.lid(-0.05);b.userData.blick(-0.25,-0.35);
    a.position.set(-0.75,2.75,0.1);a.quaternion.setFromEuler(new THREE.Euler(0.25,0.35,2.55));a.userData.lid(-0.12);
    k.fov=40;k.aspect=0.75;k.updateProjectionMatrix();k.position.set(-0.1,3.5,8.2);k.lookAt(0,1.35,0);window.kachel=()=>B.maler.render(B.welt,k);kachel();})()`);
  const u = await s.js(`(()=>{kachel();return document.getElementById('buehne').toDataURL('image/png')})()`); require('fs').writeFileSync(process.argv[2], Buffer.from(u.split(',')[1], 'base64')); console.log(s.meldungen); await s.ende();
})();
