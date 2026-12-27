// Die Geschichte der Liga: gemalte Bilder mit je zwei Zeilen. Oben die Texte und was schon gesehen wurde
// (ohne Oberfläche, fürs Prüfprogramm), unten das "Kino", das ein Bild in einem Bildschirm zeigt.
// Ein fehlendes Bild hält nie auf: Text und Knöpfe sind sofort da, das Bild kommt dazu, wenn es geladen ist.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  // Reihenfolge = Reihenfolge beim Wiederansehen. Bilder: bilder/story-<id>.webp, 1344 x 768.
  BK.GESCHICHTE = {
    fund:      ['In der alten Werfthalle liegt ein kleiner Roboter.', 'Seine grüne Lampe leuchtet noch!'],
    werkstatt: ['Die ganze Nacht wird geschraubt.', 'Dann macht Bo sein Auge auf.'],
    bimmel:    ['Die Werft-Liga beginnt!', 'Auf den Schienen kommt Bimmel angerauscht.'],
    kuppel:    ['Auf dem Schrottplatz wartet Kuppel.', 'Den wirft so schnell nichts um.'],
    lux:       ['Sturm am Leuchtturm!', 'Lux hat die längsten Beine im Hafen.'],
    kralle:    ['Es regnet im Trockendock.', 'Kralle angelt sich seine Gegner.'],
    nebelhorn: ['Das Finale!', 'Nebelhorn hat noch nie verloren.'],
    bo:        ['Klein, rot und frech:', 'Bo hüpft in die Arena.'],
    morgen:    ['Nebelhorn war nie böse, nur verrostet.', '{Name} holt den Pokal, und alle sind Freunde.']
  };
  const MORGEN_NEBELHORN = ['Der Rost ist ab, der Pokal ist da.', 'Jetzt sind alle Freunde.'];
  const VORGESCHICHTE = ['fund', 'werkstatt'];

  function zeilen(id, sieger) {
    if (id !== 'morgen') return BK.GESCHICHTE[id];
    if (sieger === 'nebelhorn') return MORGEN_NEBELHORN;
    return BK.GESCHICHTE.morgen.map(z => z.replace('{Name}', BK.ROBOTER[sieger].name));
  }

  // Was schon gesehen wurde; "speicher" wie in meta.js
  function neu(speicher) {
    const hole = k => { const v = speicher.hole('geschichte.' + k); return typeof v === 'string' ? v : ''; };
    const gesehen = () => Object.keys(BK.GESCHICHTE).filter(id => hole('bilder').split(',').indexOf(id) >= 0);
    return {
      gesehen: gesehen,
      merke(id) {
        const l = gesehen();
        if (l.indexOf(id) < 0) speicher.setze('geschichte.bilder', l.concat(id).join(','));
      },
      vorgeschichteFehlt: () => hole('vorgeschichte') !== 'gesehen',
      vorgeschichteFertig: () => speicher.setze('geschichte.vorgeschichte', 'gesehen'),
      // wer zuletzt den Pokal geholt hat (für das Schlussbild beim Wiederansehen)
      merkeSieger: art => speicher.setze('geschichte.sieger', art),
      sieger: () => Object.prototype.hasOwnProperty.call(BK.ROBOTER, hole('sieger')) ? hole('sieger') : 'bo'
    };
  }

  BK.Geschichte = { neu: neu, zeilen: zeilen, VORGESCHICHTE: VORGESCHICHTE };
  if (typeof module !== 'undefined') module.exports = BK;
  if (typeof document === 'undefined') return;

  // ---------------- Kino ----------------
  const BREIT = 1344, HOCH = 768;
  // Schlussbild: hier steht der jubelnde Roboter (Bildpunkte). Bo im Maßstab 1,75, größere kleiner, damit sie
  // weder das Mädchen und Nebelhorn (links) noch den Pokal (rechts) verdecken.
  const FUSS = { x: 980, y: 705 }, MASS = 1.75, HALB = 165, GROSS = 320, TEXT_BIS = 800;
  // wohin das Bild langsam heranfährt (in Prozent)
  const ZIEL = { fund: '42% 45%', werkstatt: '55% 40%', bimmel: '50% 45%', kuppel: '50% 40%', lux: '52% 40%',
    kralle: '55% 40%', nebelhorn: '50% 35%', bo: '52% 45%', morgen: '73% 92%' };
  const VERSION = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  const pfad = id => 'bilder/story-' + id + '.webp?' + (VERSION || 'v');
  const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vorrat = {};
  function lade(id) {
    let b = vorrat[id];
    if (!b) {
      b = vorrat[id] = new Image();
      b.alt = '';
      b.addEventListener('error', () => { delete vorrat[id]; });
      b.src = pfad(id);
    }
    return b;
  }

  let offen = null, nr = 0, rahmenNr = 0, uhren = [];

  function halt() {
    nr++;
    cancelAnimationFrame(rahmenNr);
    uhren.forEach(clearTimeout); uhren = [];
    if (offen) BK.Ton.szene(null);
    offen = null;
  }

  // Bildgröße im Rahmen; auf flachen Geräten bleibt der Text links vom jubelnden Roboter
  function passeAn() {
    if (!offen) return;
    const s = offen.schirm, buehne = s.querySelector('.kino-buehne'), rahmen = s.querySelector('.kino-rahmen');
    const k = Math.min(buehne.clientWidth / BREIT, buehne.clientHeight / HOCH);
    if (!(k > 0)) return;
    rahmen.style.width = Math.floor(BREIT * k) + 'px';
    rahmen.style.height = Math.floor(HOCH * k) + 'px';
    const text = s.querySelector('.kino-text');
    text.style.maxWidth = '';
    if (offen.figur && window.innerHeight <= 560)
      text.style.maxWidth = Math.floor(rahmen.getBoundingClientRect().left + TEXT_BIS * k - text.getBoundingClientRect().left) + 'px';
  }

  // Der eigene Roboter jubelt im Schlussbild
  function jubel(schicht, art, farbe, lauf) {
    const c = document.createElement('canvas');
    c.className = 'kino-figur';
    schicht.appendChild(c);
    BK.Bild.laden('dock', [art]).then(() => {
      if (lauf !== nr) return;
      BK.Bild.farbe(art, farbe);
      const R = BK.ROBOTER[art], f = BK.Logik.neu(art, 'still').kaempfer[0];
      f.x = 0; f.aktion = 'jubel';
      const haltung = t => { f.t = t; f.uhr = t; f.pose = BK.Posen.zielPose(R, f, null); };
      let weit = 1, hoch = 1;
      for (let i = 0; i < 8; i++) {
        haltung(i * 0.07);
        const o = BK.Posen.umriss(R, f);
        weit = Math.max(weit, -o.l, o.r); hoch = Math.max(hoch, o.o);
      }
      const mm = Math.min(MASS, HALB / weit, GROSS / hoch);
      c.dataset.gezeigt = art + ':' + farbe;
      c.dataset.kasten = [FUSS.x - weit * mm, FUSS.y - hoch * mm, FUSS.x + weit * mm, FUSS.y].map(Math.round).join(' ');
      let start = 0;
      const male = jetzt => {
        if (lauf !== nr) return;
        start = start || jetzt;
        const b = c.clientWidth, dpi = Math.min(2, window.devicePixelRatio || 1), k = b * dpi / BREIT;
        if (b) {
          if (c.width !== Math.round(b * dpi)) { c.width = Math.round(b * dpi); c.height = Math.round(HOCH * k); }
          haltung(ruhig() ? 0.24 : (jetzt - start) / 1000 * 0.6);
          BK.Bild.figurAuf(c, f, mm * k, FUSS.x * k, FUSS.y * k);
        }
        rahmenNr = requestAnimationFrame(male);
      };
      rahmenNr = requestAnimationFrame(male);
    }).catch(() => {});
  }

  // Ein Bild im Bildschirm "schirm" zeigen. o: { id, sieger, farbe, danach: id des nächsten Bildes,
  // ersatz: Element, das bei fehlendem Bild erscheint }
  function zeige(schirm, o) {
    halt();
    const lauf = nr, rahmen = schirm.querySelector('.kino-rahmen');
    const figur = o.id === 'morgen' && o.sieger !== 'nebelhorn';
    offen = { schirm: schirm, id: o.id, figur: figur };
    schirm.dataset.bild = o.id;
    // das alte Bild bleibt kurz darunter liegen: weiches Überblenden
    while (rahmen.children.length > 1) rahmen.firstChild.remove();
    const schicht = document.createElement('div');
    schicht.className = 'kino-schicht';
    schicht.style.transformOrigin = ZIEL[o.id];
    rahmen.appendChild(schicht);
    if (o.ersatz) o.ersatz.hidden = true;
    const bild = lade(o.id), da = () => {
      if (lauf !== nr) return;
      schicht.insertBefore(bild, schicht.firstChild);
      schicht.classList.add('da');
      uhren.push(setTimeout(() => { while (rahmen.children.length > 1) rahmen.firstChild.remove(); }, 1000));
    };
    const fehlt = () => { if (lauf !== nr) return; schicht.classList.add('da'); if (o.ersatz) o.ersatz.hidden = false; };
    if (bild.complete && bild.naturalWidth) da();
    else { bild.addEventListener('load', da, { once: true }); bild.addEventListener('error', fehlt, { once: true }); }
    if (figur) jubel(schicht, o.sieger, o.farbe, lauf);

    const absatz = schirm.querySelectorAll('.kino-text p');
    zeilen(o.id, o.sieger).forEach((z, i) => {
      absatz[i].textContent = z;
      absatz[i].classList.remove('da');
      uhren.push(setTimeout(() => absatz[i].classList.add('da'), i ? 2000 : 250));
    });
    BK.Ton.szene(o.id);
    passeAn();
    if (o.danach) lade(o.danach);
  }

  // Steht schon alles da? Sonst zeigt ein Tipp zuerst den ganzen Text.
  function allesZeigen() {
    if (!offen) return false;
    const fehlt = offen.schirm.querySelector('.kino-text p:not(.da)');
    if (!fehlt) return false;
    offen.schirm.querySelectorAll('.kino-text p').forEach(p => p.classList.add('da'));
    return true;
  }

  BK.Kino = { zeige: zeige, halt: halt, passeAn: passeAn, allesZeigen: allesZeigen };
})(typeof window !== 'undefined' ? window : globalThis);
