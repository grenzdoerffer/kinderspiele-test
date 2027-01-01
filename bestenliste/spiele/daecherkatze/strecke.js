// Die Strecken als Daten, getrennt vom Programm. Weitere Strecken = weiterer Eintrag.
// Werte dürfen [leicht, mittel, schwer, meister] sein; fehlt der letzte, gilt der davor.
// Je Teil: l = Lücke zum Dach davor, b = Breite, dh = Höhenunterschied zum Dach davor (nach oben).
// gw: Glühwürmchen auf dem Dach [Anteil der Breite, Höhe darüber]; lg: in der Lücke davor [Anteil, Höhe über dem Dach davor].
// laterne: Anteil der Breite. markise: ab = Abstand vom vorigen Dach (liegt 140 tiefer).
// welt: Name und Bilder der Welt (Ordner bilder/), siehe bilder.js. Neue Welt = neuer Eintrag mit eigenen Bildern.
// korb: bewegte Plattform in der Lücke (achse 'x' oder 'y', weg = Ausschlag, periode in Sekunden).
// Fluss (wasser = Höhe der Wasseroberfläche, Ufer bei 0): art = 'stein' | 'rose' (sinkt nach "warte" s) | 'stamm' (rollt mit "roll"/s)
//   | 'boot' | 'floss' | 'hausboot' | 'steg', mit beweg = { weg, periode, phase, wippe }, segel = Breite eines Sprungtuchs.
//   Ohne art ist das Teil ein Stück Ufer (pf: Pfützen [Anteil, Breite]). lg zählt hier als Höhe über dem Wasser.
// korb mit hub: Schaukel, die an beiden Enden um "hub" steigt. wind: Aufwind in der Lücke (ab, b = Breite, hoch = so weit über das
//   Dach davor trägt er; mit periode weht er nur "an" Sekunden lang). dampf / tauben: at = Anteil der Breite, siehe Rummelplatz.
// falter: [Anteil der Breite, Höhe] = Rastplätze des Goldfalters, erst am letzten lässt er sich fangen.
// mit: 1 = bleibt beim Mischen (mischen.js) direkt hinter dem Teil davor. Nach Änderungen hier: werkzeuge/daecherkatze-strecken-bauen.js.
// broeckel: 1 = Ziegel, die nach dem Betreten wackeln und fallen. name 'turm' = Dach mit dem Uhrturm.
(function (ziel) {
  'use strict';
  // Boote und Flöße: [leicht, mittel, schwer]
  const boot = (phase, weg) => [{ weg: 14, periode: 4.8, phase: phase, wippe: 2 }, { weg: weg || 55, periode: 3.8, phase: phase, wippe: 4 }, { weg: (weg || 55) + 25, periode: 3.3, phase: phase, wippe: 5 }];
  // Aufwind für eine Lücke der Breite l: in Schwer kommt er in Stößen
  const wind = (l, hoch, phase, an) => l.map((v, i) => ({ ab: 45, b: v - 90, hoch: hoch, an: i >= 2 ? an || 2.4 : 0, periode: i >= 2 ? 3.8 : 0, phase: phase || 0 }));
  // Schaukel in einer Lücke von [380, 430, 450]
  const schaukel = phase => [{ ab: 105, b: 170, achse: 'x', weg: 50, periode: 4.2, phase: phase, hub: 22 }, { ab: 147, b: 136, achse: 'x', weg: 95, periode: 3.6, phase: phase, hub: 45 }, { ab: 166, b: 118, achse: 'x', weg: 110, periode: 3.2, phase: phase, hub: 60 }];
  const ROSE = [1.5, 1.15, 1];
  const roll = dir => [dir * 40, dir * 70, dir * 95];
  const STRECKEN = {
    strecke1: {
      name: 'Altstadt',
      welt: { hintergrund: 'hintergrund-stadt', grund: '#0c1535', waende: ['wand-fachwerk', 'wand-ziegel', 'wand-blau'], kante: 'dachkante',
        laterne: ['laterne-aus', 'laterne-an'], feder: 'markise', korb: 'korb', turm: 'uhrturm', dinge: ['dampfrohr', 'taube'],
        // Erzählkarten: erste = beim ersten Start auf dem Gerät (und über "Geschichte"), davor = vor dieser Welt, danach = nach dem letzten Turm
        karten: { erste: [
          { bild: 'karte-1-dunkle-stadt', text: 'Das Licht ist aus! In der ganzen Stadt brennt keine Lampe mehr.' },
          { bild: 'karte-2-gluehwuermchen', text: 'Sammle die Glühwürmchen! Sie bringen das Licht zurück.' },
          { bild: 'karte-3-laterne', text: 'Zünde die Laternen an und lauf zum Uhrturm. Seine Tür führt weiter.' }
        ] } },
      zielAb: 640,
      teile: [
        { b: 900, gw: [[0.7, 25]] },
        { l: [80, 135, 145], b: [460, 375, 325], lg: [[0.5, 90]], falter: [0.7, 120] },
        { b: [400, 275, 240], dh: 45 },
        { mit: 1, b: [380, 260, 220], dh: 45 },
        { l: [110, 200, 205], b: [500, 340, 270], dh: -40, lg: [[0.5, 100]] },
        { l: [380, 560, 600], b: [380, 290, 230], gw: [[0.5, 190]], wind: wind([380, 560, 600], 120), falter: [0.5, 130] },
        { l: [100, 185, 190], b: [500, 405, 375], dh: -50, laterne: 0.35, gw: [[0.8, 25]] },
        { b: 460, dh: 45, dampf: [null, { at: 0.64, periode: 4.2 }, { at: 0.64, periode: 3.3 }] },
        { mit: 1, b: 440, dh: -45, tauben: { at: 0.5, n: 2 }, falter: [0.6, 115] },
        { l: [130, 225, 255], b: [420, 275, 200], lg: [[0.5, 110]] },
        { b: [500, 405, 355], dh: [172, 182, 192], name: 'doppel', gw: [[0.6, 25]] },
        { l: [100, 200, 205], b: [420, 285, 240], dh: -90, lg: [[0.5, 80]] },
        { l: [110, 200, 205], b: [320, 145, 130], broeckel: [0, 0, 1] },
        { l: [110, 200, 205], b: [480, 325, 270], dh: 20, gw: [[0.7, 130]] },
        { l: [380, 430, 450], b: [420, 355, 305], lg: [[0.5, 120]],
          korb: schaukel(0) },
        { l: [110, 200, 215], b: [500, 405, 375], dh: 30, laterne: 0.3, gw: [[0.75, 25]] },
        { b: 460, dh: 45, dampf: [null, null, { at: 0.64, periode: 3.3, phase: 1.2 }] },
        { mit: 1, b: 440, dh: -45, tauben: { at: 0.45, n: 3 } },
        { b: [440, 310, 270], dh: [172, 182, 194], name: 'doppel', gw: [[0.5, 25]] },
        { l: [140, 240, 270], b: [420, 275, 200], dh: -100, lg: [[0.5, 60]] },
        { l: [360, 540, 580], b: [360, 255, 215], dh: -60, gw: [[0.5, 190]], wind: wind([360, 540, 580], 100, 1.5) },
        { l: [110, 0, 0], b: [360, 265, 245], dh: [60, 176, 186], name: 'stufe' },
        { l: [100, 185, 205], b: [420, 290, 235], dh: -30, lg: [[0.5, 90]] },
        { l: [150, 240, 240], b: 1100, name: 'turm' }
      ]
    },
    strecke2: {
      name: 'Hafen',
      welt: { hintergrund: 'hintergrund-hafen', grund: '#396e79', waende: ['wand-holz', 'wand-stein', 'wand-ziegel'], kante: 'stegkante',
        laterne: ['schiffslaterne-aus', 'schiffslaterne-an'], feder: 'segel', korb: 'korb', turm: 'leuchtturm', strahl: true, dinge: ['dampfrohr', 'taube'],
        karten: {
          davor: [{ bild: 'karte-4-hafen', text: 'Hinter der Tür liegt der Hafen. Auch hier ist es dunkel. Lauf zum Leuchtturm!' }],
          danach: [{ bild: 'karte-5-alles-leuchtet', text: 'Stadt und Hafen leuchten wieder. Doch da ist noch eine Tür!' }]
        } },
      zielAb: 640,
      teile: [
        { b: 900 },
        { l: [360, 370, 380], b: [620, 420, 375], dh: -30, markise: { ab: 80, b: [220, 155, 145] }, lg: [[0.45, 60], [0.75, 120]] },
        { l: [120, 215, 215], b: [560, 405, 375], gw: [[0.8, 25]] },
        { b: 460, dh: 45, dampf: [null, { at: 0.64, periode: 4.2, phase: 1 }, { at: 0.64, periode: 3.3, phase: 1 }], falter: [0.3, 130] },
        { mit: 1, b: 440, dh: -45, tauben: { at: 0.5, n: 2 } },
        { l: [440, 560, 560], b: [380, 265, 240], lg: [[0.5, 120]], wind: wind([440, 560, 560], 120, 0, 2.8) },
        { l: [140, 300, 295], b: [420, 275, 240], gw: [[0.5, 25]],
          korb: [null, { ab: 85, b: 140, achse: 'y', weg: 55, periode: 3 }, { ab: 88, b: 120, achse: 'y', weg: 65, periode: 2.8 }] },
        { laterne: 0.4, b: [420, 290, 255], dh: [172, 184, 194], name: 'doppel', gw: [[0.6, 25]] },
        { l: [150, 255, 265], b: [360, 225, 185], dh: -70, lg: [[0.5, 90]] },
        { l: [110, 200, 205], b: [300, 145, 130], dh: -40, broeckel: [0, 0, 1], gw: [[0.5, 25]] },
        { l: [100, 185, 180], b: [300, 145, 130], broeckel: [0, 0, 1], gw: [[0.5, 130]] },
        { l: [120, 225, 230], b: [560, 390, 355], dh: 20, falter: [0.6, 120] },
        { b: 460, dh: 45, gw: [[0.5, 120]] },
        { mit: 1, b: 440, dh: -45, tauben: { at: 0.45, n: 3 }, falter: [0.5, 115] },
        { laterne: 0.35, l: [160, 265, 275], b: [360, 225, 195], lg: [[0.5, 120]] },
        { b: [300, 200, 180], dh: 55 },
        { mit: 1, b: [300, 200, 180], dh: 55, gw: [[0.5, 230]] },
        { l: [170, 280, 290], b: [420, 275, 220], dh: -120, lg: [[0.5, 40]] },
        { l: [380, 430, 450], b: [420, 290, 255], lg: [[0.5, 120]], korb: schaukel(0.3) },
        { l: [180, 280, 275], b: [380, 245, 205], dh: -30, lg: [[0.5, 130]] },
        { b: 460, dh: 45, dampf: [null, null, { at: 0.64, periode: 3.3 }] },
        { mit: 1, b: 440, dh: -45 },
        { l: [150, 240, 240], b: 1100, name: 'turm' }
      ]
    },
    strecke3: {
      name: 'Rummelplatz',
      welt: { hintergrund: 'hintergrund-rummel', grund: '#332256', waende: ['wand-streifen', 'wand-bullauge', 'wand-nachtblau'], kante: 'budenkante-aus', kanteAn: 'budenkante-an',
        laterne: ['kugellampe-aus', 'kugellampe-an'], feder: 'trampolin', korb: 'gondel', turm: 'station', rad: ['riesenrad-aus', 'riesenrad-an'], dinge: ['dampfrohr', 'taube'],
        karten: {
          davor: [{ bild: 'karte-6-rummelplatz', text: 'Hinter der Tür schläft der alte Rummelplatz. Weck das Riesenrad!' }],
          danach: [{ bild: 'karte-7-riesenrad', text: 'Das Riesenrad leuchtet wieder! Nur die Sonne schläft noch.' }]
        } },
      zielAb: 640,
      teile: [
        { b: 900, gw: [[0.7, 25]], tauben: { at: 0.6, n: 3 } },
        { l: [90, 164, 150], b: [480, 302, 300], dh: 50, lg: [[0.5, 90]] },
        { b: [360, 212, 220], dh: 55 },
        { mit: 1, b: [360, 212, 220], dh: 55, gw: [[0.5, 120]], falter: [0.5, 150] },
        { l: [110, 234, 235], b: [460, 282, 265], dh: -130, lg: [[0.5, 60]] },
        // zwei Trampoline hintereinander
        { l: [560, 664, 660], b: [560, 362, 360], lg: [[0.42, 80], [0.76, 110]],
          markise: { ab: [70, 80, 90], b: [240, 180, 160] }, markise2: { ab: [350, 370, 385], b: [240, 170, 150] } },
        { b: 450, dh: 45, dampf: [null, null, { at: 0.64, periode: 3.3, phase: 1.6 }] },
        { b: [440, 310, 270], dh: [172, 182, 194], name: 'doppel', gw: [[0.5, 25]] },
        { l: [340, 540, 560], b: [320, 232, 230], dh: -110, wind: wind([340, 540, 560], 90) },
        { l: [110, 224, 210], b: [420, 252, 250], dh: -110, laterne: 0.4 },
        // ab Mittel eine Kette aus zwei Gondeln
        { l: [130, 644, 640], b: [480, 302, 300], lg: [[0.5, 110]],
          korb: [null, { ab: 105, b: 150, achse: 'x', weg: 55, periode: 3.4 }, { ab: 110, b: 130, achse: 'x', weg: 65, periode: 3 }],
          korb2: [null, { ab: 365, b: 150, achse: 'y', weg: 50, periode: 3 }, { ab: 380, b: 130, achse: 'y', weg: 65, periode: 2.8 }] },
        { b: 460, dh: 45, dampf: [{ at: 0.62, periode: 5.2 }, { at: 0.62, periode: 4.2 }, { at: 0.62, periode: 3.3 }] },
        { mit: 1, b: 440, dh: 45, tauben: { at: 0.45, n: 3 }, falter: [0.7, 130] },
        { l: [120, 244, 230], b: [320, 112, 130], dh: -80, broeckel: [0, 0, 1], gw: [[0.5, 130]] },
        { l: [100, 214, 195], b: [420, 312, 300], dh: -60, falter: [0.6, 115] },
        { l: [360, 380, 390], b: [460, 360, 330], dh: 40, markise: { ab: 80, b: [220, 160, 150] }, lg: [[0.45, 60], [0.75, 120]], tauben: { at: 0.5, n: 2 } },
        { b: [300, 162, 180], dh: 55 },
        { mit: 1, b: [300, 162, 180], dh: 55, gw: [[0.5, 230]] },
        { l: [170, 304, 290], b: [420, 237, 230], dh: -150, lg: [[0.5, 40]] },
        { l: [140, 264, 266], b: [420, 237, 205], laterne: 0.35 },
        { b: [440, 310, 270], dh: [172, 182, 194], name: 'doppel', gw: [[0.5, 25]] },
        { l: [130, 284, 280], b: [320, 232, 220], dh: -100 },
        { l: [380, 450, 450], b: [420, 252, 255], lg: [[0.5, 120]], korb: schaukel(0.6) },
        { l: [150, 264, 240], b: 1100, name: 'turm', dampf: [null, { at: 0.3, periode: 4.2, phase: 2 }, { at: 0.3, periode: 3.3, phase: 0.8 }] }
      ]
    },
    strecke4: {
      name: 'Am Fluss',
      wasser: 60,
      leben: [0, 4, 3, 2],          // hier kostet jedes Bad eines, darum mehr als auf den Dächern
      welt: { hintergrund: 'hintergrund-fluss-nacht', tag: 'hintergrund-fluss-tag', grund: '#1b2c50', waende: ['wand-erde'], kante: 'graskante',
        laterne: ['lampion-aus', 'lampion-an'], feder: 'segel', turm: 'muehle', fluss: true,
        dinge: ['stein-a', 'stein-b', 'seerose', 'baumstamm', 'floss', 'ruderboot', 'hausboot', 'steg', 'schilf', 'muehlrad'],
        karten: {
          davor: [{ bild: 'karte-8-fluss', text: 'Hüpf über den Fluss zur alten Mühle. Und keine Angst vor nassen Pfoten!' }],
          danach: [{ bild: 'karte-9-sonnenaufgang', text: 'Guten Morgen! Die Sonne ist da, und alles leuchtet wieder. Danke, kleine Katze!' }]
        } },
      zielAb: 330,
      teile: [
        // 1. Ufer: Wiese mit Pfützen
        { b: 900, pf: [[0.62, 120]], gw: [[0.85, 30]] },
        { l: [90, 145, 120], b: [620, 520, 480], pf: [[0.3, 140]], lg: [[0.5, 150]], falter: [0.7, 120] },
        // 2. Überquerung: Steine, Seerosen, Baumstämme
        { art: 'stein', l: [95, 180, 185], b: [210, 160, 140], lg: [[0.5, 140]] },
        { art: 'stein', l: [100, 195, 195], b: [210, 155, 135] },
        { art: 'rose', l: [95, 185, 185], b: [200, 150, 130], warte: ROSE, lg: [[0.8, 24]] },
        { art: 'stein', l: [100, 195, 200], b: [210, 160, 140], gw: [[0.5, 130]] },
        { art: 'stamm', l: [110, 185, 190], b: [300, 250, 230], roll: roll(1) },
        { art: 'rose', l: [95, 185, 190], b: [200, 150, 130], warte: ROSE },
        { art: 'rose', l: [95, 180, 180], b: [200, 150, 130], warte: ROSE },
        { art: 'stein', l: [100, 195, 200], b: [220, 170, 150], lg: [[0.5, 150]] },
        { b: [560, 460, 420], l: [380, 430, 450], laterne: 0.45, pf: [[0.78, 100]], korb: schaukel(0.2), falter: [0.6, 150] },
        { art: 'stamm', l: [100, 195, 200], b: [300, 250, 230], roll: roll(-1), gw: [[0.6, 40]] },
        { art: 'rose', l: [95, 180, 185], b: [200, 150, 135], warte: ROSE },
        { art: 'stein', l: [100, 195, 205], b: [210, 160, 135], lg: [[0.8, 24]] },
        // 3. Boote und Flöße
        { art: 'boot', l: [100, 195, 195], b: [280, 240, 220], beweg: boot(0) },
        { art: 'floss', l: [100, 190, 190], b: [280, 240, 215], beweg: boot(0.45), gw: [[0.5, 30]] },
        { art: 'boot', l: [100, 200, 200], b: [270, 230, 210], beweg: boot(0.2, 65), lg: [[0.5, 160]] },
        { art: 'floss', l: [100, 195, 195], b: [300, 260, 240], beweg: boot(0.7, 30), segel: [190, 175, 120], gw: [[0.5, 280]] },
        { art: 'hausboot', l: [100, 215, 215], b: [520, 460, 430], gw: [[0.75, 30]], falter: [0.5, 115] },
        { art: 'boot', l: [100, 195, 200], b: [280, 240, 220], beweg: boot(0.55) },
        { b: [520, 430, 400], l: [420, 480, 480], laterne: 0.45, gw: [[0.8, 30]], wind: wind([420, 480, 480], 110) },
        { art: 'floss', l: [100, 200, 195], b: [280, 235, 215], beweg: boot(0.1, 65), lg: [[0.5, 150]] },
        { art: 'boot', l: [110, 205, 205], b: [270, 230, 210], beweg: boot(0.6) },
        { art: 'hausboot', l: [100, 215, 215], b: [500, 440, 420], gw: [[0.35, 30]] },
        { art: 'floss', l: [100, 195, 195], b: [280, 240, 220], beweg: boot(0.35, 60) },
        { art: 'steg', l: [90, 185, 185], b: [420, 340, 320] },
        { b: 1000, l: [80, 165, 150], name: 'turm' }
      ]
    }
  };
  if (typeof module !== 'undefined') module.exports = STRECKEN; else ziel.STRECKEN = STRECKEN;
})(typeof window !== 'undefined' ? window : globalThis);
