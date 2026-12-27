#!/usr/bin/env python3
# Macht aus den Rohbildern (rohbilder/<welt>/panorama.png und objekte.png, nicht im Repository) die Bilder des Rennspiels:
#   spiele/rennen/bilder/<welt>/panorama.webp   nahtlos umlaufender Hintergrund (Raender ueberblendet)
#   spiele/rennen/bilder/<welt>/vorschau.webp   kleines Bild fuer die Welten-Kachel
#   spiele/rennen/bilder/<welt>/<objekt>.webp   sechs freigestellte Objekte
# und traegt die aus dem Panorama gemessenen Boden-, Strassen- und Dunstfarben in die Landschaftsdatei ein.
# Zusaetzlich die vier Boegen mit je sechs Objekten (rohbilder/<welt>/hindernisse|natur|schiff|ruinen.jpeg).
# Aufruf (im Projektordner):  python tools/bilder-verarbeiten.py           (alles)
#                             python tools/bilder-verarbeiten.py boegen    (nur die vier Boegen)
# Braucht Pillow, numpy und opencv-python-headless.

import io
import os
import re
import sys
import threading

import cv2
import numpy as np
from PIL import Image

ZEITLIMIT = 100  # Sekunden
WELT = 'versunkene-stadt'
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROH = os.path.join(WURZEL, 'rohbilder', WELT)
ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', WELT)
LANDSCHAFT = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-' + WELT + '.js')

# Ausschnitt des Panoramas als Anteil der Hoehe: oben etwas Wasser weg, unten endet er, wo der Sandstreifen beginnt
OBEN, UNTEN = 0.12, 0.845
SAND_AB = 0.88           # ab hier wird der Sand gemessen
PANORAMA_HOEHE = 512
# Reihenfolge im Bogen: oben links nach unten rechts
OBJEKTE = ['faecherkoralle', 'leuchtpflanze', 'felsbrocken', 'wrack', 'seeigel', 'fischschwarm']


def melde(text):
    print(text, flush=True)


def abbruch():
    melde('ABBRUCH: Zeitlimit von %d Sekunden erreicht' % ZEITLIMIT)
    os._exit(2)


def speichern(bild, pfad, hoechstens_kb):
    for q in (86, 80, 74, 68, 62, 55, 48, 40):
        puffer = io.BytesIO()
        bild.save(puffer, 'WEBP', quality=q, method=6)
        if puffer.tell() <= hoechstens_kb * 1024:
            break
    else:
        sys.exit('FEHLER: %s bleibt groesser als %d KB' % (pfad, hoechstens_kb))
    with open(pfad, 'wb') as f:
        f.write(puffer.getvalue())
    melde('  %s  %dx%d  %.0f KB (Qualitaet %d)' % (os.path.basename(pfad), bild.width, bild.height, puffer.tell() / 1024, q))
    return puffer.tell()


def farbe(rgb):
    return '#%02x%02x%02x' % tuple(int(round(max(0, min(255, v)))) for v in rgb)


def panorama(quelle=None, ziel=ZIEL, oben=OBEN, unten=UNTEN, sand_ab=SAND_AB, kb=400, kb_klein=40):
    melde('[1/3] Panorama')
    a = np.asarray(Image.open(quelle or os.path.join(ROH, 'panorama.png')).convert('RGB')).astype(np.float32)
    h = a.shape[0]
    teil = a[int(h * oben):int(h * unten)].copy()

    # Farben messen: Dunst = unterster Rand des Ausschnitts, Sand = der Streifen darunter
    nebel = np.median(teil[-int(len(teil) * 0.04):].reshape(-1, 3), axis=0)
    sand = a[int(h * sand_ab):].reshape(-1, 3)
    hell_werte = sand.mean(axis=1)
    mitte = np.median(sand, axis=0)
    sand_hell = sand[hell_werte >= np.percentile(hell_werte, 60)].mean(axis=0)
    sand_dunkel = sand[hell_werte <= np.percentile(hell_werte, 60)].mean(axis=0)

    # unten weich in den Dunst uebergehen, damit am Horizont keine Kante steht
    n = int(len(teil) * 0.10)
    t = (np.linspace(0, 1, n) ** 1.5)[:, None, None]
    teil[-n:] = teil[-n:] * (1 - t) + nebel * t

    bild = Image.fromarray(np.clip(teil, 0, 255).astype(np.uint8))
    breite = round(bild.width * PANORAMA_HOEHE / bild.height)
    bild = bild.resize((breite, PANORAMA_HOEHE), Image.LANCZOS)
    # Umlauf durch Ueberblenden: der rechte Rand wird weich ueber den linken gelegt (kein Spiegeln, alles kommt nur einmal vor)
    p = np.asarray(bild).astype(np.float32)
    ueber = int(breite * 0.11)
    t = np.linspace(0, 1, ueber)
    t = (t * t * (3 - 2 * t))[None, :, None]
    neu = p[:, :breite - ueber].copy()
    neu[:, :ueber] = p[:, breite - ueber:] * (1 - t) + p[:, :ueber] * t
    rund = Image.fromarray(np.clip(neu, 0, 255).astype(np.uint8))
    groesse = speichern(rund, os.path.join(ziel, 'panorama.webp'), kb)
    klein = bild.resize((480, round(480 * bild.height / bild.width)), Image.LANCZOS)
    groesse += speichern(klein, os.path.join(ziel, 'vorschau.webp'), kb_klein)

    weiss = np.array([255.0, 255.0, 255.0])
    farben = {
        'nebel': farbe(nebel),
        'grasHell': farbe(mitte * 0.7 + sand_hell * 0.3),
        'grasDunkel': farbe(mitte * 0.7 + sand_dunkel * 0.3),
        # Strasse deutlich dunkler als der Sand, Rand und Linien hell, damit man sie gut sieht
        'strasseHell': farbe(mitte * 0.62), 'strasseDunkel': farbe(mitte * 0.55),
        'randHell': farbe(mitte * 0.35 + weiss * 0.6), 'randDunkel': farbe(mitte * 0.7 + weiss * 0.25),
        'linie': farbe(mitte * 0.25 + weiss * 0.7),
        'oben': farbe(np.median(teil[:8].reshape(-1, 3), axis=0)),
    }
    return groesse, farben


def objekte():
    melde('[2/3] Objekte freistellen')
    a = np.asarray(Image.open(os.path.join(ROH, 'objekte.png')).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gruen = g - np.maximum(r, b)                       # wie stark ist ein Punkt "Hintergrundgruen"
    alpha = np.clip((110 - gruen) / (110 - 30), 0, 1)  # weicher Rand
    # gruene Saeume entfernen: Gruen nie deutlich ueber Rot und Blau
    rand = cv2.dilate((alpha < 0.99).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    g = np.where(rand, np.minimum(g, np.maximum(r, b)), g)
    rgba = np.dstack([r, g, b, alpha * 255]).clip(0, 255).astype(np.uint8)

    # zusammenhaengende Flecken dem Feld (3 x 2) zuordnen, in dem ihr Schwerpunkt liegt
    maske = (alpha > 0.15).astype(np.uint8)
    anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(maske, 8)
    h, w = maske.shape
    felder = [[] for _ in OBJEKTE]
    for i in range(1, anzahl):
        if werte[i, cv2.CC_STAT_AREA] < 60:
            continue
        x, y = mitten[i]
        felder[min(1, int(y * 2 // h)) * 3 + min(2, int(x * 3 // w))].append(i)
    summe = 0
    for nr, (name, teile) in enumerate(zip(OBJEKTE, felder)):
        if not teile:
            sys.exit('FEHLER: kein Objekt im Feld %d (%s)' % (nr + 1, name))
        eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        stueck = rgba.copy()
        stueck[..., 3] = np.where(eigen, stueck[..., 3], 0)
        ys, xs = np.nonzero(stueck[..., 3] > 20)
        bild = Image.fromarray(stueck[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
        if bild.height > 512:
            bild = bild.resize((round(bild.width * 512 / bild.height), 512), Image.LANCZOS)
        if bild.width > 512:
            bild = bild.resize((512, round(bild.height * 512 / bild.width)), Image.LANCZOS)
        summe += speichern(bild, os.path.join(ZIEL, name + '.webp'), 80)
    return summe


# Boegen: Datei, Spalten, Zeilen, Objekte von oben links nach unten rechts, groesste Breite
BOEGEN = [
    ('hindernisse', 2, 3, ['saeule-quer', 'marmorbalken', 'mast-quer', 'bogen-quer', 'planken', 'gelaender'], 640),
    ('natur', 3, 2, ['roehrenkorallen', 'anemonen', 'riesenmuschel', 'felsnadel', 'seesterne', 'schildkroete'], 480),
    ('schiff', 3, 2, ['anker', 'faesser', 'schatztruhe', 'steuerrad', 'schiffsmast', 'fischernetz'], 480),
    ('ruinen', 3, 2, ['saeule', 'torbogen', 'statue', 'mauertreppe', 'tonkruege', 'saeulentruemmer'], 480),
]
OBJEKT_HOEHE = 420
OBJEKT_KB = 84           # je Bild; alle Objekte zusammen muessen unter 2 MB bleiben


def freistellen(pfad):
    a = np.asarray(Image.open(pfad).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # Hintergrundfarbe an den Ecken messen
    ecken = np.concatenate([a[:40, :40].reshape(-1, 3), a[-40:, -40:].reshape(-1, 3), a[:40, -40:].reshape(-1, 3), a[-40:, :40].reshape(-1, 3)])
    grund = np.median(ecken, axis=0)
    voll = grund[1] - max(grund[0], grund[2])
    gruen = g - np.maximum(r, b)
    alpha = np.clip((voll * 0.72 - gruen) / (voll * 0.72 - 28), 0, 1)
    # Rand um den Hintergrund: Hintergrundanteil herausrechnen und Gruenstich nehmen
    rand = cv2.dilate((alpha < 0.5).astype(np.uint8), np.ones((17, 17), np.uint8)) > 0
    anteil = np.clip(gruen / voll, 0, 0.85) * rand
    farbe = (a - anteil[..., None] * grund) / (1 - anteil[..., None])
    farbe = np.clip(farbe, 0, 255)
    r, g, b = farbe[..., 0], farbe[..., 1], farbe[..., 2]
    g = np.where(rand, np.minimum(g, r * 0.55 + b * 0.45 + 6), g)
    # ganz aussen einen Punkt abtragen und weich machen
    eng = cv2.erode(alpha, np.ones((3, 3), np.uint8))
    alpha = np.minimum(alpha, cv2.GaussianBlur(eng, (3, 3), 0))
    return np.dstack([r, g, b, alpha * 255]).clip(0, 255).astype(np.uint8), alpha


def boegen():
    melde('[Boegen] vier Boegen freistellen')
    summe, nr_gesamt = 0, 0
    for datei, spalten, zeilen, namen, breite_max in BOEGEN:
        rgba, alpha = freistellen(os.path.join(ROH, datei + '.jpeg'))
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats((alpha > 0.15).astype(np.uint8), 8)
        h, w = alpha.shape
        felder = [[] for _ in namen]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] < 150:
                continue
            x, y = mitten[i]
            felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for name, teile in zip(namen, felder):
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s in %s' % (name, datei))
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            stueck = rgba.copy()
            stueck[..., 3] = np.where(eigen, stueck[..., 3], 0)
            ys, xs = np.nonzero(stueck[..., 3] > 20)
            bild = Image.fromarray(stueck[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
            f = min(1.0, OBJEKT_HOEHE / bild.height, breite_max / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            nr_gesamt += 1
            melde('  %d/24' % nr_gesamt)
            summe += speichern(bild, os.path.join(ZIEL, name + '.webp'), OBJEKT_KB)
    alle = sum(os.path.getsize(os.path.join(ZIEL, n)) for n in os.listdir(ZIEL) if n not in ('panorama.webp', 'vorschau.webp'))
    melde('Alle Objekte zusammen: %.0f KB (Grenze 2048 KB)' % (alle / 1024))
    if alle >= 2048 * 1024:
        sys.exit('FEHLER: Objekte zusammen zu gross')


# ---------------------------------------------------------------------------------------------
# Welt "Korallenriff": Boegen auf Magenta. Aufruf: python tools/bilder-verarbeiten.py riff
# Rohbilder: rohbilder/korallenriff/panorama|tiere|riff|hindernisse.jpeg
# ---------------------------------------------------------------------------------------------
RIFF_ROH = os.path.join(WURZEL, 'rohbilder', 'korallenriff')
RIFF_ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', 'korallenriff')
RIFF_DATEI = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-korallenriff.js')
# Datei, Spalten, Zeilen, (Name, groesste Hoehe, groesste Breite) von oben links nach unten rechts
RIFF_BOEGEN = [
    ('riff', 4, 2, [('faecherkoralle', 360, 420), ('roehrenschwaemme', 320, 400), ('hirnkoralle', 260, 360), ('seetang', 340, 300),
                    ('geweihkoralle', 340, 400), ('seeigel', 220, 300), ('anemone', 280, 400), ('felsnadel', 400, 400)]),
    ('tiere', 4, 2, [('schildkroete', 260, 380), ('manta', 260, 420), ('qualle', 300, 300), ('fischschwarm', 260, 400),
                     ('seepferdchen', 300, 200), ('kugelfisch', 240, 300), ('riesenmuschel', 340, 420), ('felsbogen', 380, 440)]),
    ('hindernisse', 2, 3, [('felsbrocken', 420, 480), ('zwei-felsen', 420, 480), ('korallenbank', 420, 480),
                           ('steinbogen', 420, 480), ('muschelhaufen', 420, 480), ('steinplatte', 420, 480)]),
]
RIFF_KB, RIFF_KB_HIND = 29, 33
# wie viel Violett am Rand stehen bleiben darf (Objekte, die selbst violett oder rosa sind)
RIFF_VIOLETT = {'seeigel': 42, 'riesenmuschel': 24, 'anemone': 24, 'roehrenschwaemme': 20, 'manta': 24}
ANDERE_WELTEN = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder')


def magenta_frei(a, grund, violett, durchsichtig):
    voll = min(grund[0], grund[2]) - grund[1]
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    if durchsichtig:   # Qualle: Anteil des Hintergrunds = Durchsichtigkeit, ueberall
        anteil = np.clip(m / voll, 0, 0.93)
        alpha = np.clip((1 - m / voll) * 1.12, 0, 1)
        rand = np.ones(m.shape, bool)
    else:
        alpha = np.clip((voll * 0.80 - m) / (voll * 0.80 - 40), 0, 1)
        rand = cv2.dilate((alpha < 0.5).astype(np.uint8), np.ones((19, 19), np.uint8)) > 0
        anteil = np.clip((m - violett) / voll, 0, 0.85) * rand
    farbe = np.clip((a - anteil[..., None] * grund) / (1 - anteil[..., None]), 0, 255)
    # Rest-Violett am Rand wegnehmen (Rot und Blau nicht ueber Gruen)
    zuviel = np.maximum(np.minimum(farbe[..., 0], farbe[..., 2]) - farbe[..., 1] - violett, 0) * rand
    farbe[..., 0] -= zuviel
    farbe[..., 2] -= zuviel
    eng = cv2.erode(alpha, np.ones((3, 3), np.uint8))
    alpha = np.minimum(alpha, cv2.GaussianBlur(eng, (3, 3), 0))
    return np.dstack([farbe, alpha * 255]).clip(0, 255).astype(np.uint8), alpha


def klein_speichern(bild, pfad, kb):
    # erst Qualitaet senken (speichern), reicht das nicht, etwas kleiner machen
    while True:
        p = io.BytesIO()
        bild.save(p, 'WEBP', quality=62, method=6)
        if p.tell() <= kb * 1024:
            return speichern(bild, pfad, kb)
        bild = bild.convert('RGBa').resize((round(bild.width * 0.92), round(bild.height * 0.92)), Image.LANCZOS).convert('RGBA')


def riff():
    os.makedirs(RIFF_ZIEL, exist_ok=True)
    melde('[Riff 1/3] Panorama')
    summe, farben = panorama(os.path.join(RIFF_ROH, 'panorama.jpeg'), RIFF_ZIEL, 0.08, 0.745, 0.82, 90, 16)
    melde('[Riff 2/3] 22 Objekte freistellen')
    nr = 0
    for datei, spalten, zeilen, objekte_liste in RIFF_BOEGEN:
        a = np.asarray(Image.open(os.path.join(RIFF_ROH, datei + '.jpeg')).convert('RGB')).astype(np.float32)
        h, w = a.shape[:2]
        melde('  Bogen %s: %d x %d Pixel' % (datei, w, h))
        grund = np.median(np.concatenate([a[:40, :40], a[-40:, -40:], a[:40, -40:], a[-40:, :40]]).reshape(-1, 3), axis=0)
        grob = ((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 0.75 * (min(grund[0], grund[2]) - grund[1])).astype(np.uint8)
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(grob, 8)
        felder = [[] for _ in objekte_liste]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] >= 150:
                x, y = mitten[i]
                felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for (name, hoch, breit), teile in zip(objekte_liste, felder):
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s in %s' % (name, datei))
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            ys, xs = np.nonzero(eigen)
            y0, y1, x0, x1 = max(0, ys.min() - 12), min(h, ys.max() + 13), max(0, xs.min() - 12), min(w, xs.max() + 13)
            rgba, alpha = magenta_frei(a[y0:y1, x0:x1], grund, RIFF_VIOLETT.get(name, 10), name == 'qualle')
            rgba[..., 3] = np.where(eigen[y0:y1, x0:x1], rgba[..., 3], 0)
            ys, xs = np.nonzero(rgba[..., 3] > 20)
            bild = Image.fromarray(rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
            f = min(1.0, hoch / bild.height, breit / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            nr += 1
            melde('  %d/22' % nr)
            kb = 56 if name == 'faecherkoralle' else RIFF_KB_HIND if datei == 'hindernisse' else RIFF_KB
            summe += klein_speichern(bild, os.path.join(RIFF_ZIEL, name + '.webp'), kb)
    melde('[Riff 3/3] Farben eintragen')
    # helle, freundliche Farben: Dunst = heller Sand, Strasse ein kuehles Sandgrau, Rand weiss und korallenrot
    a = np.asarray(Image.open(os.path.join(RIFF_ROH, 'panorama.jpeg')).convert('RGB')).astype(np.float32)
    sand = np.median(a[int(a.shape[0] * 0.82):].reshape(-1, 3), axis=0)
    fern = np.median(a[int(a.shape[0] * 0.735):int(a.shape[0] * 0.745)].reshape(-1, 3), axis=0)
    strasse = sand * 0.30 + np.array([70.0, 100.0, 125.0]) * 0.70
    farben.update({'nebel': farbe(fern), 'grasHell': farbe(sand * 1.02), 'grasDunkel': farbe(sand * 0.945),
                   'strasseHell': farbe(strasse), 'strasseDunkel': farbe(strasse * 0.93),
                   'randHell': '#ffffff', 'randDunkel': '#ff8d84', 'linie': '#fff8e6'})
    eintragen(farben, RIFF_DATEI)
    alle = sum(os.path.getsize(os.path.join(d, n)) for d, _, ns in os.walk(ANDERE_WELTEN) for n in ns)
    melde('Riff: %.0f KB, Bilder aller Welten: %.0f KB (Grenze 2560 KB)' % (summe / 1024, alle / 1024))
    if alle > 2560 * 1024:
        sys.exit('FEHLER: Bilder zusammen zu gross')

# ---------------------------------------------------------------------------------------------
# Welt "Winterberge": Boegen auf Magenta. Aufruf: python tools/bilder-verarbeiten.py winter
# Rohbilder: rohbilder/winterberge/panorama|hindernisse|rand|besonderes|fahrzeuge|raupen.jpeg
# ---------------------------------------------------------------------------------------------
WINTER_ROH = os.path.join(WURZEL, 'rohbilder', 'winterberge')
WINTER_ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', 'winterberge')
WINTER_DATEI = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-winterberge.js')
# Datei, Spalten, Zeilen, (Name, groesste Hoehe, groesste Breite); Name None = Feld nicht verwenden
WINTER_BOEGEN = [
    ('hindernisse', 2, 3, [('schneefelsen', 420, 480), ('eisbloecke', 420, 480), ('baumstamm', 420, 480),
                           ('schneewehe', 420, 480), ('eisplatte', 420, 480), ('steinbogen', 420, 480)]),
    ('rand', 4, 2, [('fichte', 400, 320), ('fichtengruppe', 360, 400), ('kahlerbaum', 380, 380), ('eiskristalle', 320, 300),
                    ('schneebusch', 220, 320), ('schilf', 300, 280), ('huette', 320, 340), ('brennholz', 240, 320)]),
    ('besonderes', 4, 2, [('eisbogen', 360, 400), ('grossefichte', 420, 360), ('rentier', 320, 320), ('polarfuchs', 260, 320),
                          ('schneehase', 260, 220), ('adler', 240, 380), ('steinbock', 320, 300), ('eishoehle', 340, 380)]),
    ('fahrzeuge', 2, 3, [('mobil-grau', 420, 300), ('mobil-rot', 420, 300), ('mobil-blau', 420, 300), ('mobil-gelb', 420, 300),
                         (None, 0, 0), (None, 0, 0)]),
    ('raupen', 2, 1, [('raupe-orange', 520, 400), ('raupe-rot', 520, 400)]),
]
# Objekte auf einem rechteckigen Schneestueck: (Breite des Auslaufs an den Seiten, Tiefe unten), Anteil von Breite/Hoehe
WINTER_AUSLAUF = {'schneefelsen': (0.17, 0.17), 'eisbloecke': (0.17, 0.17), 'schneewehe': (0.20, 0.22), 'steinbogen': (0.17, 0.16),
                  'eisbogen': (0.15, 0.14, 0.12), 'eishoehle': (0.18, 0.14, 0.12), 'steinbock': (0.10, 0.10)}
# wie viel Violett am Rand stehen bleiben darf (weisses Fell und Schnee: wenig)
WINTER_VIOLETT = {'polarfuchs': 0, 'schneehase': 0, 'steinbock': 0, 'eiskristalle': 14}


def scheibe(rgba, bis, ab=8):
    """Durchscheinendes Magenta in Scheiben (obere Zeilen bis "bis") als helles Blaugrau fuellen."""
    teil = rgba[:int(rgba.shape[0] * bis)].astype(np.float32)
    r, g, b = teil[..., 0], teil[..., 1], teil[..., 2]
    ton = np.minimum(r, b) - g
    w = np.clip((ton - ab) / 14, 0, 1) * (teil[..., 3] > 60)
    w = cv2.GaussianBlur(w.astype(np.float32), (3, 3), 0)[..., None]
    hell = (0.3 * r + 0.55 * g + 0.15 * b)[..., None]
    glas = np.clip(hell * np.array([0.98, 1.08, 1.17]) + 14, 0, 255)
    teil[..., :3] = teil[..., :3] * (1 - w) + glas * w
    rgba[:int(rgba.shape[0] * bis)] = teil.clip(0, 255).astype(np.uint8)


def windschild(rgba, bis):
    """Scheibe der Schneemobile: alle hellen, blassen Stellen oben einheitlich blaugrau (nie rosa oder beige)."""
    teil = rgba[:int(rgba.shape[0] * bis)].astype(np.float32)
    rgb = teil[..., :3]
    hell = 0.3 * rgb[..., 0] + 0.55 * rgb[..., 1] + 0.15 * rgb[..., 2]
    satt = rgb.max(axis=2) - rgb.min(axis=2)
    w = np.clip((hell - 110) / 30, 0, 1) * np.clip((105 - satt) / 30, 0, 1) * (teil[..., 3] > 60)
    w = cv2.GaussianBlur(w.astype(np.float32), (3, 3), 0)[..., None]
    glas = np.clip(hell[..., None] * np.array([0.96, 1.04, 1.12]) + 4, 0, 255)
    teil[..., :3] = rgb * (1 - w) + glas * w
    rgba[:int(rgba.shape[0] * bis)] = teil.clip(0, 255).astype(np.uint8)


def auslaufen(rgba, seite, unten, ab=0.45):
    h, w = rgba.shape[:2]
    x = np.arange(w)[None, :] / max(1, w - 1)
    y = np.arange(h)[:, None] / max(1, h - 1)
    rand_x = np.minimum(x, 1 - x)
    # Seiten: nur im unteren Teil (Schneestueck), nach oben weich abnehmend
    s = np.clip(rand_x / seite, 0, 1)
    wie_tief = np.clip((y - ab) / 0.22, 0, 1)
    a = 1 - wie_tief * (1 - s * s * (3 - 2 * s))
    # unten: zur Seite hin tiefer (gerundet) und leicht wellig, damit keine gerade Linie bleibt
    tiefe = unten * (1 + 0.9 * np.clip(1 - rand_x / 0.3, 0, 1) ** 2 + 0.18 * np.sin(x * 23) + 0.10 * np.sin(x * 57))
    u = np.clip((1 - y) / tiefe, 0, 1)
    a = a * (u * u * (3 - 2 * u))
    rgba[..., 3] = (rgba[..., 3] * a).astype(np.uint8)


def winter():
    os.makedirs(WINTER_ZIEL, exist_ok=True)
    melde('[Winter 1/3] Panorama')
    summe, farben = panorama(os.path.join(WINTER_ROH, 'panorama.jpeg'), WINTER_ZIEL, 0.0, 0.83, 0.86, 90, 16)
    melde('[Winter 2/3] Objekte und Fahrzeuge freistellen')
    masken = {}
    for datei, spalten, zeilen, liste in WINTER_BOEGEN:
        a = np.asarray(Image.open(os.path.join(WINTER_ROH, datei + '.jpeg')).convert('RGB')).astype(np.float32)
        h, w = a.shape[:2]
        melde('  Bogen %s: %d x %d' % (datei, w, h))
        grund = np.median(np.concatenate([a[:40, :40], a[-40:, -40:], a[:40, -40:], a[-40:, :40]]).reshape(-1, 3), axis=0)
        grob = ((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 0.75 * (min(grund[0], grund[2]) - grund[1])).astype(np.uint8)
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(grob, 8)
        felder = [[] for _ in liste]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] >= 150:
                x, y = mitten[i]
                felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for (name, hoch, breit), teile in zip(liste, felder):
            if not name:
                continue
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s in %s' % (name, datei))
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            ys, xs = np.nonzero(eigen)
            y0, y1, x0, x1 = max(0, ys.min() - 12), min(h, ys.max() + 13), max(0, xs.min() - 12), min(w, xs.max() + 13)
            fahrzeug = datei in ('fahrzeuge', 'raupen')
            rgba, alpha = magenta_frei(a[y0:y1, x0:x1], grund, WINTER_VIOLETT.get(name, 4 if fahrzeug else 8), False)
            # ganz eingeschlossene Loecher (Gitter, Luecken) sind schon durch die Schluesselfarbe durchsichtig
            rgba[..., 3] = np.where(eigen[y0:y1, x0:x1], rgba[..., 3], 0)
            ys, xs = np.nonzero(rgba[..., 3] > 20)
            rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
            if datei == 'fahrzeuge':
                windschild(rgba, 0.29)
            if datei == 'raupen':
                scheibe(rgba, 0.45, 14)
            if name in WINTER_AUSLAUF:
                auslaufen(rgba, *WINTER_AUSLAUF[name])
            bild = Image.fromarray(rgba, 'RGBA')
            f = min(1.0, hoch / bild.height, breit / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            if name in ('mobil-grau', 'mobil-rot'):
                masken[name] = np.asarray(bild).astype(np.float32)
            kb = 62 if datei == 'raupen' else 40 if fahrzeug else 36 if datei == 'hindernisse' else 30
            summe += klein_speichern(bild, os.path.join(WINTER_ZIEL, name + '.webp'), kb)
    melde('[Winter 3/3] Lackmaske und Farben')
    # Wo das rote Schneemobil rot ist und das graue hell-grau, ist Lack: diese Stellen bekommen spaeter die gewaehlte Farbe
    g = masken['mobil-grau']
    r = np.asarray(Image.fromarray(masken['mobil-rot'].astype(np.uint8), 'RGBA').resize((g.shape[1], g.shape[0]), Image.LANCZOS)).astype(np.float32)
    rot = np.clip((r[..., 0] - np.maximum(r[..., 1], r[..., 2]) - 30) / 40, 0, 1)
    grau_rot = np.clip((g[..., 0] - np.maximum(g[..., 1], g[..., 2]) - 25) / 30, 0, 1)   # Ruecklicht bleibt rot
    lack = cv2.dilate(rot.astype(np.float32), np.ones((3, 3), np.uint8)) * (1 - grau_rot) * np.clip((g[..., :3].mean(axis=2) - 60) / 40, 0, 1)
    lack[:int(g.shape[0] * 0.27)] *= 0   # Scheibe nie einfaerben
    m = np.zeros(g.shape[:2] + (4,), np.uint8)
    m[..., :3] = 255
    m[..., 3] = (cv2.GaussianBlur(lack.astype(np.float32), (3, 3), 0) * g[..., 3]).clip(0, 255).astype(np.uint8)
    summe += speichern(Image.fromarray(m, 'RGBA'), os.path.join(WINTER_ZIEL, 'mobil-maske.webp'), 30)
    # Schneeboden passend zum Panorama, Piste etwas blauer und dunkler als der Schnee daneben
    farben.update({'nebel': '#c2cfe8', 'grasHell': '#dbe6f8', 'grasDunkel': '#d0ddf3',
                   'strasseHell': '#b3c5e4', 'strasseDunkel': '#acbfe0',
                   'randHell': '#e9f1fd', 'randDunkel': '#dfe9fa', 'linie': '#8ea4cc'})
    eintragen(farben, WINTER_DATEI)
    melde('Winterberge zusammen: %.0f KB' % (summe / 1024))



# ---------------------------------------------------------------------------------------------
# Welt "Wueste am Abend": Boegen auf Cyan. Aufruf: python tools/bilder-verarbeiten.py wueste
# Rohbilder: rohbilder/wueste/panorama|hindernisse|rand|besonderes|fahrzeuge.jpeg
# Cyan wird durch Tauschen von Rot und Gruen zu Magenta, dann greift magenta_frei().
# ---------------------------------------------------------------------------------------------
WUESTE_ROH = os.path.join(WURZEL, 'rohbilder', 'wueste')
WUESTE_ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', 'wueste')
WUESTE_DATEI = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-wueste.js')
TAUSCH = [1, 0, 2]
WUESTE_BOEGEN = [
    ('hindernisse', 3, 2, [('felsbrocken', 420, 480), ('felsbloecke', 420, 480), ('baumstamm', 420, 480),
                           ('sandhaufen', 420, 480), ('kaktusstamm', 420, 480), ('steinbruecke', 420, 480)]),
    ('rand', 4, 2, [('saeulenkaktus', 400, 320), ('kugelkakteen', 240, 320), ('agave', 260, 360), ('dornbusch', 280, 380),
                    ('trockengras', 260, 320), ('steinmaennchen', 300, 280), ('yucca', 400, 340), ('lehmmauer', 340, 380)]),
    ('besonderes', 4, 2, [('felsbogen', 400, 420), ('kamel', 340, 380), ('fennek', 300, 300), ('adler', 280, 420),
                          ('eidechse', 280, 380), ('palmen', 420, 380), ('felsturm', 420, 360), ('erdmaennchen', 300, 280)]),
    ('fahrzeuge', 3, 2, [('buggy-grau', 420, 300), ('buggy-rot', 420, 300), ('buggy-blau', 420, 300), ('buggy-gelb', 420, 300),
                         ('laster-sand', 420, 340), ('laster-rost', 420, 340)]),
]
# Sandsockel: (ab welcher Hoehe der Cyan-Schleier herausgerechnet wird, Auslauf Seiten, unten, ab)
WUESTE_SOCKEL = {'sandhaufen': (0.0, 0.18, 0.20, 0.45), 'felsbogen': (0.68, 0.14, 0.13, 0.72),
                 'felsturm': (0.72, 0.14, 0.12, 0.75), 'palmen': (0.84, 0.16, 0.08, 0.84)}
# duenne Halme, Aeste, Federn, Stacheln: keinen Rand abtragen
WUESTE_DUENN = {'dornbusch', 'trockengras', 'adler', 'saeulenkaktus', 'kugelkakteen', 'agave', 'yucca', 'palmen', 'kaktusstamm'}
WUESTE_BLAU = {'agave': 22, 'buggy-blau': 26, 'laster-sand': 14, 'laster-rost': 14, 'dornbusch': -35, 'trockengras': -35,
               'yucca': -12, 'palmen': -12, 'kugelkakteen': -4, 'saeulenkaktus': -4, 'eidechse': -12}


def schleier_weg(a, ab):
    """Bild ist schon getauscht (Hintergrund magenta). Sand/Fels hat kaum "Magenta"; alles darueber ist Hintergrundanteil."""
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    t = np.clip((m + 75) / 330, 0, 1)
    y = np.arange(a.shape[0])[:, None] / max(1, a.shape[0] - 1)
    return t * np.clip((y - ab) / 0.05 + (1 if ab <= 0 else 0), 0, 1)


def schatten_weg(a, rgba):
    """Glatte grau-violette Schattenflecken neben den Reifen (ohne Umrandung) durchsichtig machen."""
    h = a.shape[0]
    nah = (np.abs(a - np.array([70.0, 70.0, 81.0])).max(axis=2) < 16).astype(np.uint8)
    grau = a.mean(axis=2).astype(np.float32)
    streu = cv2.blur(grau * grau, (5, 5)) - cv2.blur(grau, (5, 5)) ** 2
    kern = ((nah > 0) & (streu < 9)).astype(np.uint8)
    kern[:int(h * 0.62)] = 0
    anzahl, marken, werte, _ = cv2.connectedComponentsWithStats(kern, 8)
    gut = [i for i in range(1, anzahl) if werte[i, cv2.CC_STAT_AREA] >= 250]
    if not gut:
        return 0
    flaeche = cv2.dilate(np.isin(marken, gut).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    weg = flaeche & ((np.abs(a - np.array([70.0, 70.0, 81.0])).max(axis=2) < 26) | (rgba[..., 3] < 250))
    rgba[..., 3] = np.where(weg, 0, rgba[..., 3])
    return int(weg.sum())


def wueste():
    os.makedirs(WUESTE_ZIEL, exist_ok=True)
    melde('[Wueste 1/3] Panorama')
    summe, farben = panorama(os.path.join(WUESTE_ROH, 'panorama.jpeg'), WUESTE_ZIEL, 0.05, 0.785, 0.82, 90, 16)
    melde('[Wueste 2/3] 28 Bilder freistellen')
    masken, nr = {}, 0
    for datei, spalten, zeilen, liste in WUESTE_BOEGEN:
        a = np.asarray(Image.open(os.path.join(WUESTE_ROH, datei + '.jpeg')).convert('RGB')).astype(np.float32)[..., TAUSCH]
        h, w = a.shape[:2]
        melde('  Bogen %s: %d x %d' % (datei, w, h))
        grund = np.median(np.concatenate([a[:40, :40], a[-40:, -40:], a[:40, -40:], a[-40:, :40]]).reshape(-1, 3), axis=0)
        grob = ((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 0.75 * (min(grund[0], grund[2]) - grund[1])).astype(np.uint8)
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(grob, 8)
        felder = [[] for _ in liste]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] >= 150:
                x, y = mitten[i]
                felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for (name, hoch, breit), teile in zip(liste, felder):
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s in %s' % (name, datei))
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            ys, xs = np.nonzero(eigen)
            y0, y1, x0, x1 = max(0, ys.min() - 12), min(h, ys.max() + 13), max(0, xs.min() - 12), min(w, xs.max() + 13)
            teil = a[y0:y1, x0:x1]
            rgba, alpha = magenta_frei(teil, grund, WUESTE_BLAU.get(name, 8), False)
            if name in WUESTE_DUENN:   # ohne Abtragen: alpha aus der Schluesselfarbe unveraendert
                m = np.minimum(teil[..., 0], teil[..., 2]) - teil[..., 1]
                voll = min(grund[0], grund[2]) - grund[1]
                rgba[..., 3] = (np.clip((voll * 0.80 - m) / (voll * 0.80 - 40), 0, 1) * 255).astype(np.uint8)
            rgba[..., 3] = np.where(eigen[y0:y1, x0:x1], rgba[..., 3], 0)
            if name in WUESTE_SOCKEL:
                t = schleier_weg(teil, WUESTE_SOCKEL[name][0])
                stark = t > 0.02
                rein = np.clip((teil - t[..., None] * grund) / (1 - np.minimum(t, 0.9))[..., None], 0, 255)
                rgba[..., :3] = np.where(stark[..., None], rein.astype(np.uint8), rgba[..., :3])
                rgba[..., 3] = np.where(stark, np.minimum(rgba[..., 3], (255 * (1 - t)).astype(np.uint8)), rgba[..., 3])
            rgb = rgba[..., :3][..., TAUSCH]                # zurueck tauschen
            rgba = np.dstack([rgb, rgba[..., 3]])
            if datei == 'fahrzeuge' and name.startswith('buggy'):
                melde('    Schatten entfernt: %d Punkte' % schatten_weg(teil[..., TAUSCH], rgba))
            elif datei == 'fahrzeuge':
                schatten_weg(teil[..., TAUSCH], rgba)
            ys, xs = np.nonzero(rgba[..., 3] > 20)
            rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
            if name in WUESTE_SOCKEL:
                auslaufen(rgba, *WUESTE_SOCKEL[name][1:])
            bild = Image.fromarray(rgba, 'RGBA')
            f = min(1.0, hoch / bild.height, breit / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            if name in ('buggy-grau', 'buggy-rot'):
                masken[name] = np.asarray(bild).astype(np.float32)
            nr += 1
            melde('  %d/28' % nr)
            kb = 60 if datei == 'fahrzeuge' else 40
            summe += klein_speichern(bild, os.path.join(WUESTE_ZIEL, name + '.webp'), kb)
    melde('[Wueste 3/3] Lackmaske und Farben')
    g = masken['buggy-grau']
    r = np.asarray(Image.fromarray(masken['buggy-rot'].astype(np.uint8), 'RGBA').resize((g.shape[1], g.shape[0]), Image.LANCZOS)).astype(np.float32)
    rot = np.clip((r[..., 0] - np.maximum(r[..., 1], r[..., 2]) - 30) / 40, 0, 1)
    grau_rot = np.clip((g[..., 0] - np.maximum(g[..., 1], g[..., 2]) - 25) / 30, 0, 1)   # Ruecklichter bleiben
    lack = cv2.dilate(rot.astype(np.float32), np.ones((3, 3), np.uint8)) * (1 - grau_rot) * np.clip((g[..., :3].mean(axis=2) - 60) / 40, 0, 1)
    m = np.zeros(g.shape[:2] + (4,), np.uint8)
    m[..., :3] = 255
    m[..., 3] = (cv2.GaussianBlur(lack.astype(np.float32), (3, 3), 0) * g[..., 3]).clip(0, 255).astype(np.uint8)
    summe += speichern(Image.fromarray(m, 'RGBA'), os.path.join(WUESTE_ZIEL, 'buggy-maske.webp'), 30)
    # warmer Sand; die Piste deutlich dunkler, Rand mit dunkler Linie und hell-dunklen Randsteinen
    farben.update({'nebel': '#c98a68', 'grasHell': '#e2ab6d', 'grasDunkel': '#d9a163',
                   'strasseHell': '#a97450', 'strasseDunkel': '#a16d4a',
                   'randHell': '#fff0cc', 'randDunkel': '#6e3f30', 'linie': '#d4a67c'})
    eintragen(farben, WUESTE_DATEI)
    melde('Wueste zusammen: %.0f KB' % (summe / 1024))


# ---------------------------------------------------------------------------------------------
# Welt "Roter Planet": Boegen auf Gruen. Aufruf: python tools/bilder-verarbeiten.py planet
# Rohbilder: rohbilder/planet/panorama|hindernisse|rand|besonderes|fahrzeuge.jpeg
# ---------------------------------------------------------------------------------------------
PLANET_ROH = os.path.join(WURZEL, 'rohbilder', 'planet')
PLANET_ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', 'planet')
PLANET_DATEI = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-planet.js')
# (Name, hoechste Hoehe, groesste Breite), Reihenfolge im Bogen
PLANET_BOEGEN = [
    ('hindernisse', 2, 3, [('felsbrocken', 420, 640), ('felsplatten', 420, 640), ('kristallhaufen', 420, 640),
                           ('rumpfteil', 420, 640), ('adergestein', 420, 640), ('truemmerbogen', 420, 640)]),
    ('rand', 4, 2, [('felsnadel', 420, 340), ('kristallgruppe', 340, 340), ('pilzfels', 360, 340), ('dornpflanze', 300, 340),
                    ('steinstapel', 320, 300), ('aderfels', 320, 300), ('duerrfels', 340, 300), ('sonde', 300, 280)]),
    ('besonderes', 4, 2, [('felsbogen', 400, 440), ('kristallturm', 420, 320), ('landekapsel', 320, 360), ('felsinsel', 300, 340),
                          ('qualle', 360, 280), ('schwarm', 300, 400), ('funkturm', 420, 320), ('rippenbogen', 340, 440)]),
    ('fahrzeuge', 3, 2, [('schiff-grau', 320, 320), ('schiff-rot', 320, 320), ('schiff-blau', 320, 320),
                         ('schiff-gelb', 320, 320), ('schiff-orange', 320, 320), ('schiff-weiss', 320, 320)]),
]
# duenne Teile (Gitter, Fangarme, Fluegel, Stacheln): keinen Rand abtragen
PLANET_DUENN = {'funkturm', 'schwarm', 'dornpflanze', 'sonde', 'duerrfels', 'qualle'}


def gruen_frei(a, grund, durchsichtig, abtragen):
    voll = grund[1] - max(grund[0], grund[2])
    m = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    if durchsichtig:   # Qualle: Anteil des Hintergrunds = Durchsichtigkeit (weicher Lichtschein)
        anteil = np.clip(m / voll, 0, 0.93)
        alpha = np.clip((1 - m / voll) * 1.10 - 0.04, 0, 1)
        rand = np.ones(m.shape, bool)
    else:
        alpha = np.clip((voll * 0.76 - m) / (voll * 0.76 - 30), 0, 1)
        rand = cv2.dilate((alpha < 0.5).astype(np.uint8), np.ones((19, 19), np.uint8)) > 0
        anteil = np.clip(m / voll, 0, 0.85) * rand
    farbe = np.clip((a - anteil[..., None] * grund) / (1 - anteil[..., None]), 0, 255)
    deckel = np.maximum(farbe[..., 0], farbe[..., 2])      # kein Gruen ueber Rot/Blau am Rand
    farbe[..., 1] = np.where(rand, np.minimum(farbe[..., 1], deckel), farbe[..., 1])
    if abtragen:
        eng = cv2.erode(alpha, np.ones((3, 3), np.uint8))
        alpha = np.minimum(alpha, cv2.GaussianBlur(eng, (3, 3), 0))
    return np.dstack([farbe, alpha * 255]).clip(0, 255).astype(np.uint8)


def planet():
    os.makedirs(PLANET_ZIEL, exist_ok=True)
    melde('[Planet 1/3] Panorama')
    summe, farben = panorama(os.path.join(PLANET_ROH, 'panorama.jpeg'), PLANET_ZIEL, 0.04, 0.70, 0.82, 90, 16)
    melde('[Planet 2/3] 28 Bilder freistellen')
    masken, nr = {}, 0
    for datei, spalten, zeilen, liste in PLANET_BOEGEN:
        a = np.asarray(Image.open(os.path.join(PLANET_ROH, datei + '.jpeg')).convert('RGB')).astype(np.float32)
        h, w = a.shape[:2]
        melde('  Bogen %s: %d x %d' % (datei, w, h))
        grund = np.median(np.concatenate([a[:40, :40], a[-40:, -40:], a[:40, -40:], a[-40:, :40]]).reshape(-1, 3), axis=0)
        gruen = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
        grob = (gruen < 0.6 * (grund[1] - max(grund[0], grund[2]))).astype(np.uint8)
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(grob, 8)
        felder = [[] for _ in liste]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] >= 150:
                x, y = mitten[i]
                felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for (name, hoch, breit), teile in zip(liste, felder):
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s in %s' % (name, datei))
            weit = 61 if name == 'qualle' else 9
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((weit, weit), np.uint8)) > 0
            ys, xs = np.nonzero(eigen)
            y0, y1, x0, x1 = max(0, ys.min() - 12), min(h, ys.max() + 13), max(0, xs.min() - 12), min(w, xs.max() + 13)
            rgba = gruen_frei(a[y0:y1, x0:x1], grund, name == 'qualle', name not in PLANET_DUENN)
            rgba[..., 3] = np.where(eigen[y0:y1, x0:x1], rgba[..., 3], 0)
            ys, xs = np.nonzero(rgba[..., 3] > 12)
            rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
            bild = Image.fromarray(rgba, 'RGBA')
            f = min(1.0, hoch / bild.height, breit / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            if name in ('schiff-grau', 'schiff-rot'):
                masken[name] = np.asarray(bild).astype(np.float32)
            nr += 1
            melde('  %d/28' % nr)
            summe += klein_speichern(bild, os.path.join(PLANET_ZIEL, name + '.webp'), 60 if datei == 'fahrzeuge' else 90)
    melde('[Planet 3/3] Lackmaske und Farben')
    g = masken['schiff-grau']
    r = np.asarray(Image.fromarray(masken['schiff-rot'].astype(np.uint8), 'RGBA').resize((g.shape[1], g.shape[0]), Image.LANCZOS)).astype(np.float32)
    rot = np.clip((r[..., 0] - np.maximum(r[..., 1], r[..., 2]) - 30) / 30, 0, 1) * (r[..., 1] - r[..., 2] < 38)
    lack = cv2.dilate(rot.astype(np.float32), np.ones((3, 3), np.uint8)) * np.clip((g[..., :3].mean(axis=2) - 70) / 40, 0, 1)
    yy, xx = np.mgrid[0:g.shape[0], 0:g.shape[1]] / np.array([g.shape[0], g.shape[1]])[:, None, None]
    lack[(yy > 0.76) & (np.abs(xx - 0.5) > 0.06) & (np.abs(xx - 0.5) < 0.27)] = 0      # Duesen bleiben Metall
    m = np.zeros(g.shape[:2] + (4,), np.uint8)
    m[..., :3] = 255
    m[..., 3] = (cv2.GaussianBlur(lack.astype(np.float32), (3, 3), 0) * g[..., 3]).clip(0, 255).astype(np.uint8)
    summe += speichern(Image.fromarray(m, 'RGBA'), os.path.join(PLANET_ZIEL, 'schiff-maske.webp'), 30)
    # Boden aus dem Panorama gemessen; die Fahrbahn ist dunkles Metall
    farben.update({'strasseHell': '#2b313d', 'strasseDunkel': '#262b36', 'randHell': '#151922', 'randDunkel': '#151922',
                   'linie': '#7ff4ff'})
    eintragen(farben, PLANET_DATEI)
    melde('Planet zusammen: %.0f KB' % (summe / 1024))


# ---------------------------------------------------------------------------------------------
# Welt "Sommerwald": Boegen auf Magenta mit hellrosa Leuchtschein. Aufruf: python tools/bilder-verarbeiten.py wald
# Rohbilder: rohbilder/sommerwald/panorama|hindernisse|rand|besonderes|fahrzeuge.jpeg
# ---------------------------------------------------------------------------------------------
WALD_ROH = os.path.join(WURZEL, 'rohbilder', 'sommerwald')
WALD_ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', 'sommerwald')
WALD_DATEI = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-sommerwald.js')
# Datei, Spalten, Zeilen, (Name, groesste Hoehe, groesste Breite) von oben links nach unten rechts
WALD_BOEGEN = [
    ('hindernisse', 3, 2, [('baumstamm', 420, 560), ('felsblock', 420, 480), ('strohballen', 420, 480),
                           ('baumstuempfe', 420, 480), ('holzstapel', 420, 560), ('steinmauer', 420, 560)]),
    ('rand', 4, 2, [('eiche', 420, 420), ('fichte', 420, 320), ('birken', 420, 340), ('beerenbusch', 260, 340),
                    ('farn', 240, 340), ('sonnenblumen', 340, 320), ('zaun', 230, 340), ('pilze', 220, 260)]),
    ('besonderes', 4, 2, [('hirsch', 360, 320), ('reh', 320, 300), ('fuchs', 280, 300), ('eichhoernchen', 280, 280),
                          ('hase', 280, 220), ('bussard', 280, 420), ('hochsitz', 420, 260), ('baumhaus', 420, 420)]),
    ('fahrzeuge', 3, 2, [('kart-grau', 420, 320), ('kart-rot', 420, 320), ('kart-blau', 420, 320), ('kart-gelb', 420, 320),
                         ('traktor-orange', 420, 360), ('traktor-gruen', 420, 360)]),
]
# feine Teile (Halme, Barthaare, Federn, Birkenaeste, Rohre): weicher ansetzen und nichts abtragen
WALD_DUENN = {'birken', 'farn', 'bussard', 'hase', 'eichhoernchen', 'fuchs', 'hochsitz', 'baumhaus', 'kart-grau', 'kart-rot', 'kart-blau', 'kart-gelb'}


# Drehung im Uhrzeigersinn in Grad
WALD_DREHEN = {'baumstamm': 14, 'steinmauer': 16}


def rosa_frei(a, grund, name):
    """Magenta samt hellrosa Schein entfernen. Alle Objekte haben eine dunkle Umrandung: was rosa ist, ist Hintergrund."""
    voll = min(grund[0], grund[2]) - grund[1]
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    ab, bis = (45.0, 130.0) if name in WALD_DUENN else (25.0, 85.0)
    alpha = np.clip((bis - m) / (bis - ab), 0, 1)
    rand = cv2.dilate((alpha < 0.5).astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
    anteil = np.clip(m / voll, 0, 0.8) * rand
    farbe = np.clip((a - anteil[..., None] * grund) / (1 - anteil[..., None]), 0, 255)
    # Rest-Rosa: am Rand ueberall, bei Fahrzeugen (violette Stellen an Kupplung und Sitz) im ganzen Bild
    ueberall = name.startswith(('kart', 'traktor'))
    zuviel = np.maximum(np.minimum(farbe[..., 0], farbe[..., 2]) - farbe[..., 1] - 2, 0) * (1 if ueberall else rand)
    farbe[..., 0] -= zuviel
    farbe[..., 2] -= zuviel
    if name not in WALD_DUENN:
        eng = cv2.erode(alpha, np.ones((3, 3), np.uint8))
        alpha = np.minimum(alpha, cv2.GaussianBlur(eng, (3, 3), 0))
    return np.dstack([farbe, alpha * 255]).clip(0, 255).astype(np.uint8)


def wald():
    os.makedirs(WALD_ZIEL, exist_ok=True)
    melde('[Wald 1/3] Panorama')
    summe, farben = panorama(os.path.join(WALD_ROH, 'panorama.jpeg'), WALD_ZIEL, 0.04, 0.84, 0.85, 90, 16)
    melde('[Wald 2/3] 28 Bilder freistellen')
    masken, nr = {}, 0
    for datei, spalten, zeilen, liste in WALD_BOEGEN:
        a = np.asarray(Image.open(os.path.join(WALD_ROH, datei + '.jpeg')).convert('RGB')).astype(np.float32)
        h, w = a.shape[:2]
        melde('  Bogen %s: %d x %d' % (datei, w, h))
        grund = np.median(np.concatenate([a[:40, :40], a[-40:, -40:], a[:40, -40:], a[-40:, :40]]).reshape(-1, 3), axis=0)
        grob = ((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 85).astype(np.uint8)
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(grob, 8)
        felder = [[] for _ in liste]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] >= 150:
                x, y = mitten[i]
                felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for (name, hoch, breit), teile in zip(liste, felder):
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s in %s' % (name, datei))
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            ys, xs = np.nonzero(eigen)
            y0, y1, x0, x1 = max(0, ys.min() - 12), min(h, ys.max() + 13), max(0, xs.min() - 12), min(w, xs.max() + 13)
            rgba = rosa_frei(a[y0:y1, x0:x1], grund, name)
            rgba[..., 3] = np.where(eigen[y0:y1, x0:x1], rgba[..., 3], 0)
            ys, xs = np.nonzero(rgba[..., 3] > 20)
            rgba = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
            bild = Image.fromarray(rgba, 'RGBA')
            if name in WALD_DREHEN:     # schraeg gezeichnet: flach hinlegen, damit es niedriger wird
                bild = bild.convert('RGBa').rotate(-WALD_DREHEN[name], Image.BICUBIC, expand=True).convert('RGBA')
                bild = bild.crop(bild.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
            f = min(1.0, hoch / bild.height, breit / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            if name in ('kart-grau', 'kart-rot'):
                masken[name] = np.asarray(bild).astype(np.float32)
            nr += 1
            melde('  %d/28' % nr)
            summe += klein_speichern(bild, os.path.join(WALD_ZIEL, name + '.webp'), 70 if datei == 'fahrzeuge' else 90 if datei == 'hindernisse' else 60)
    melde('[Wald 3/3] Lackmaske und Farben')
    # Wo das rote Kart rot ist (Rohre, Seitenkaesten, Lenkradnabe), bekommt das graue die gewaehlte Farbe
    g = masken['kart-grau']
    r = np.asarray(Image.fromarray(masken['kart-rot'].astype(np.uint8), 'RGBA').resize((g.shape[1], g.shape[0]), Image.LANCZOS)).astype(np.float32)
    rot = np.clip((r[..., 0] - np.maximum(r[..., 1], r[..., 2]) - 35) / 35, 0, 1)
    lack = cv2.dilate(rot.astype(np.float32), np.ones((3, 3), np.uint8)) * np.clip((g[..., :3].mean(axis=2) - 60) / 40, 0, 1)
    yy, xx = np.mgrid[0:g.shape[0], 0:g.shape[1]] / np.array([g.shape[0], g.shape[1]])[:, None, None]
    lack[(yy > 0.64) & (np.abs(xx - 0.5) > 0.30)] = 0      # Hinterreifen samt Felgen bleiben
    m = np.zeros(g.shape[:2] + (4,), np.uint8)
    m[..., :3] = 255
    m[..., 3] = (cv2.GaussianBlur(lack.astype(np.float32), (3, 3), 0) * g[..., 3]).clip(0, 255).astype(np.uint8)
    summe += speichern(Image.fromarray(m, 'RGBA'), os.path.join(WALD_ZIEL, 'kart-maske.webp'), 30)
    # Wiese aus dem Panorama gemessen; der Feldweg ist warmes Braun
    farben.update({'grasHell': '#66913c', 'grasDunkel': '#5e8837', 'strasseHell': '#a8774a', 'strasseDunkel': '#a17146', 'randHell': '#6b4a28', 'randDunkel': '#6b4a28',
                   'linie': '#c9a06c'})
    eintragen(farben, WALD_DATEI)
    # der Himmel ohne Bild bleibt hellblau (nur der Dunst am Boden ist wiesengruen)
    with open(WALD_DATEI, encoding='utf-8', newline='') as f:
        text = f.read()
    text = re.sub(r"himmelMitte: '#\w+', himmelUnten: '#\w+'", "himmelMitte: '#8cc4ea', himmelUnten: '#d9eefb'", text)
    with open(WALD_DATEI, 'w', encoding='utf-8', newline='') as f:
        f.write(text)
    melde('Sommerwald zusammen: %.0f KB' % (summe / 1024))


# ---------------------------------------------------------------------------------------------
# Welt "Hochstadt": Boegen auf Gruen. Aufruf: python tools/bilder-verarbeiten.py hochstadt
# Rohbilder: rohbilder/hochstadt/Gemini_Generated_Image_<Kennung>.jpeg
# ---------------------------------------------------------------------------------------------
HOCH_ROH = os.path.join(WURZEL, 'rohbilder', 'hochstadt')
HOCH_ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', 'hochstadt')
# Kennung, Spalten, Zeilen, (Name, groesste Hoehe, groesste Breite, KB); Name None = nicht verwenden
HOCH_BOEGEN = [
    ('addccbc3bd64a0b8', 6, 1, [('turm-glas', 640, 240, 46), ('turm-stufen', 640, 260, 52), ('turm-dreh', 640, 260, 52),
                                (None, 0, 0, 0), ('turm-rund', 640, 250, 50), ('turm-neon', 640, 240, 48)]),
    ('46e136a020b0de49', 6, 1, [('turm-spitze', 640, 200, 40), ('turm-balkon', 640, 280, 54), ('turm-ring', 640, 260, 50),
                                ('turm-wuerfel', 640, 240, 50), (None, 0, 0, 0), ('turm-segel', 640, 240, 46)]),
    ('1fa482e0b1ccfb0e', 4, 2, [(None, 0, 0, 0), ('lichtsaeule', 320, 90, 18), ('neontafel', 320, 110, 24), ('technikkasten', 240, 180, 24),
                                ('wassertank', 420, 240, 34), ('mast', 440, 160, 26), ('drohne', 220, 300, 26), ('luftschiff', 220, 340, 26)]),
    ('1dff355116183715', 2, 3, [('betonsperre', 360, 480, 34), ('bausperre', 360, 480, 34), ('kisten', 360, 480, 36),
                                ('rohre', 360, 480, 36), ('neontafel-kaputt', 360, 480, 34), ('absturzdrohne', 360, 480, 36)]),
    ('35cacd5ab208a9d5', 2, 3, [('auto-grau', 360, 380, 36), ('auto-rot', 360, 380, 36), ('auto-blau', 360, 380, 36),
                                ('auto-gelb', 360, 380, 36), ('bus', 420, 340, 40), ('lieferwagen', 420, 340, 40)]),
]
# unten abschneiden (Eingaenge) und darueber weich ausblenden: Anteile der Bildhoehe
HOCH_UNTEN = {'turm': (0.11, 0.22), 'wassertank': (0.04, 0.18), 'mast': (0.04, 0.20)}


def hoch_frei(a):
    """Gruen samt gelbgruenem Lampenschein entfernen. Alle Objekte haben eine dunkle Umrandung: was gruen
    oder gelbgruen ist und mit dem Hintergrund zusammenhaengt, ist Hintergrund."""
    grund = np.median(np.concatenate([a[:30, :30], a[-30:, -30:], a[:30, -30:], a[-30:, :30]]).reshape(-1, 3), axis=0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = g - np.maximum(r, b)
    voll = grund[1] - max(grund[0], grund[2])
    stark = m > voll * 0.62
    kandidat = stark | (m > 22) | ((g > r * 0.96) & (g - b > 55) & (g > 110))
    anzahl, marken = cv2.connectedComponents(kandidat.astype(np.uint8), 8)
    gut = np.zeros(anzahl, bool)
    gut[np.unique(marken[stark])] = True
    gut[0] = False
    hinten = gut[marken]
    # weicher Uebergang: je gruener, desto durchsichtiger
    alpha = np.where(hinten, np.clip((80 - m) / 80, 0, 0.6) * (m > 22), 1.0)
    alpha = np.where(hinten & (m <= 22), 0.0, alpha)
    rand = cv2.dilate(hinten.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
    anteil = np.clip(m / voll, 0, 0.8) * rand
    farbe = np.clip((a - anteil[..., None] * grund) / (1 - anteil[..., None]), 0, 255)
    # nirgends Gruenstich (auch in Glas und feinen Gittern); Cyan, Rosa und Orange bleiben unveraendert
    farbe[..., 1] = np.minimum(farbe[..., 1], np.maximum(farbe[..., 0], farbe[..., 2]) + 4)
    weich = cv2.GaussianBlur(alpha.astype(np.float32), (3, 3), 0)
    alpha = np.minimum(alpha, weich)
    return np.dstack([farbe, alpha * 255]).clip(0, 255).astype(np.uint8), ~hinten


def hochstadt_tiefe(a):
    """Blick in die Tiefe unter der Hochstrasse: unterer Teil des Panoramas, verschwommen, mit weichen Stadtlichtern."""
    h = a.shape[0]
    teil = a[int(h * 0.56):int(h * 0.93)].copy()
    teil = cv2.resize(teil, (1024, 256), interpolation=cv2.INTER_AREA)
    teil = cv2.GaussianBlur(teil, (0, 0), 2.6)
    zufall = np.random.RandomState(7)
    licht = np.zeros_like(teil)
    farben = [(255, 178, 90), (90, 220, 255), (255, 110, 210), (255, 220, 160)]
    for i in range(520):
        y = int(zufall.rand() ** 0.8 * 200)
        x = int(zufall.rand() * 1024)
        cv2.circle(licht, (x, y), 1 + int(y > 90 and zufall.rand() > 0.6), [float(v) for v in farben[zufall.randint(4)]], -1)
    teil = np.clip(teil + cv2.GaussianBlur(licht, (0, 0), 2.2) * 1.3, 0, 255)
    t = np.clip((np.linspace(0, 1, 256) - 0.35) / 0.65, 0, 1)[:, None, None]
    teil = teil * (1 - t) + np.array([17.0, 23.0, 50.0]) * t
    # umlaufend wie das Panorama
    ueber = 120
    t = np.linspace(0, 1, ueber)[None, :, None]
    neu = teil[:, :-ueber].copy()
    neu[:, :ueber] = teil[:, -ueber:] * (1 - t) + teil[:, :ueber] * t
    return Image.fromarray(neu.astype(np.uint8))


def hochstadt():
    os.makedirs(HOCH_ZIEL, exist_ok=True)

    def quelle(kennung):
        return os.path.join(HOCH_ROH, 'Gemini_Generated_Image_%s.jpeg' % kennung)
    melde('[Hochstadt 1/3] Panorama')
    summe, farben = panorama(quelle('efdf92dce77a1e89'), HOCH_ZIEL, 0.0, 0.62, 0.9, 150, 16)
    a = np.asarray(Image.open(quelle('efdf92dce77a1e89')).convert('RGB')).astype(np.float32)
    summe += speichern(hochstadt_tiefe(a), os.path.join(HOCH_ZIEL, 'tiefe.webp'), 50)
    melde('[Hochstadt 2/3] Objekte und Fahrzeuge freistellen')
    masken = {}
    for kennung, spalten, zeilen, liste in HOCH_BOEGEN:
        a = np.asarray(Image.open(quelle(kennung)).convert('RGB')).astype(np.float32)
        h, w = a.shape[:2]
        rgba, vorne = hoch_frei(a)
        anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(vorne.astype(np.uint8), 8)
        felder = [[] for _ in liste]
        for i in range(1, anzahl):
            if werte[i, cv2.CC_STAT_AREA] >= 150:
                x, y = mitten[i]
                felder[min(zeilen - 1, int(y * zeilen // h)) * spalten + min(spalten - 1, int(x * spalten // w))].append(i)
        for (name, hoch, breit, kb), teile in zip(liste, felder):
            if not name:
                continue
            if not teile:
                sys.exit('FEHLER: kein Objekt fuer %s' % name)
            eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            stueck = rgba.copy()
            stueck[..., 3] = np.where(eigen, stueck[..., 3], 0)
            ys, xs = np.nonzero(stueck[..., 3] > 20)
            stueck = stueck[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
            art = HOCH_UNTEN.get(name) or (HOCH_UNTEN['turm'] if name.startswith('turm') else None)
            if art:
                weg, weich = art
                stueck = stueck[:int(stueck.shape[0] * (1 - weg))].copy()
                n = int(stueck.shape[0] * weich)
                t = np.linspace(1, 0, n)
                stueck[-n:, :, 3] = (stueck[-n:, :, 3] * (t * t * (3 - 2 * t))[:, None]).astype(np.uint8)
            bild = Image.fromarray(stueck, 'RGBA')
            f = min(1.0, hoch / bild.height, breit / bild.width)
            bild = bild.convert('RGBa').resize((round(bild.width * f), round(bild.height * f)), Image.LANCZOS).convert('RGBA')
            if name in ('auto-grau', 'auto-rot'):
                masken[name] = np.asarray(bild).astype(np.float32)
            summe += klein_speichern(bild, os.path.join(HOCH_ZIEL, name + '.webp'), kb)
    melde('[Hochstadt 3/3] Lackmaske')
    # Wo das rote Auto rot ist und das graue nicht, ist Lack; Ruecklichter, Scheiben, Reifen und Schwarzes bleiben
    g = masken['auto-grau']
    r = np.asarray(Image.fromarray(masken['auto-rot'].astype(np.uint8), 'RGBA').resize((g.shape[1], g.shape[0]), Image.LANCZOS)).astype(np.float32)
    rot = np.clip((r[..., 0] - np.maximum(r[..., 1], r[..., 2]) - 30) / 30, 0, 1)
    grau_rot = np.clip((g[..., 0] - np.maximum(g[..., 1], g[..., 2]) - 25) / 30, 0, 1)
    lack = cv2.dilate(rot.astype(np.float32), np.ones((3, 3), np.uint8)) * (1 - grau_rot) * np.clip((g[..., :3].mean(axis=2) - 60) / 40, 0, 1)
    m = np.zeros(g.shape[:2] + (4,), np.uint8)
    m[..., :3] = 255
    m[..., 3] = (cv2.GaussianBlur(lack.astype(np.float32), (3, 3), 0) * g[..., 3]).clip(0, 255).astype(np.uint8)
    summe += speichern(Image.fromarray(m, 'RGBA'), os.path.join(HOCH_ZIEL, 'auto-maske.webp'), 30)
    melde('Hochstadt zusammen: %.0f KB (Grenze 1536 KB)' % (summe / 1024))
    if summe > 1536 * 1024:
        sys.exit('FEHLER: Bilder zusammen zu gross')



def tunnel():
    """Tunneleinfahrt der Hochstadt: Gruen weg, zugeschnitten und die Fensterreihen nach oben fortgesetzt
    (mit Verlauf ins Durchsichtige), damit die Fassade oben nicht abgeschnitten wirkt.
    Die Lage der Oeffnung im fertigen Bild wird ausgegeben; sie steht in landschaft-hochstadt.js (tunnel.einfahrt)."""
    a = np.asarray(Image.open(os.path.join(HOCH_ROH, 'Gemini_Generated_Image_151ec10cec5bd649.jpeg')).convert('RGB')).astype(np.float32)
    gruen = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    alpha = np.clip((110 - gruen) / 80, 0, 1)
    rgb = a.copy()
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 4)
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    links, rechts, oben, unten = 145, 2581, 248, 1262      # Inhalt ohne den gruenen Rand
    bild = rgba[oben:unten, links:rechts]
    # vier Fensterreihen (je 65,8 Punkte) mehrfach darueber; jede zweite Lage gespiegelt, damit es nicht gleich aussieht
    lage = bild[0:263]
    stapel = [lage[:, ::-1] if i % 2 == 0 else lage for i in range(3)]
    hoch = np.concatenate(stapel + [bild], axis=0).copy()
    weich = 3 * 263
    verlauf = np.clip(np.arange(weich) / (weich * 0.8), 0, 1)
    hoch[:weich, :, 3] = (hoch[:weich, :, 3] * verlauf[:, None]).astype(np.uint8)
    breite = 1440
    f = breite / hoch.shape[1]
    klein = Image.fromarray(hoch, 'RGBA').resize((breite, int(round(hoch.shape[0] * f))), Image.LANCZOS)
    speichern(klein, os.path.join(HOCH_ZIEL, 'tunnel-einfahrt.webp'), 140)
    plus = 3 * 263 - oben
    melde('  Oeffnung: links %.4f rechts %.4f oben %.4f (Anteile von Breite und Hoehe), Unterkante = Bildunterkante' % (
        (722 - links) / (rechts - links), (1965 - links) / (rechts - links), (740 + plus) / (unten + plus)))



def eintragen(farben, landschaft=LANDSCHAFT):
    melde('[3/3] Gemessene Farben in die Landschaftsdatei schreiben')
    block = ('  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)\n'
             '  farben: {\n'
             "    himmelOben: '{oben}', himmelMitte: '{nebel}', himmelUnten: '{nebel}',\n"
             "    nebel: '{nebel}',\n"
             "    wolke: '#d6fbff', wolkenAlpha: 0.04,\n"
             "    gras: {{ hell: '{grasHell}', dunkel: '{grasDunkel}' }},\n"
             "    strasse: {{ hell: '{strasseHell}', dunkel: '{strasseDunkel}' }},\n"
             "    randstein: {{ hell: '{randHell}', dunkel: '{randDunkel}' }},\n"
             "    linie: '{linie}',\n"
             "    ziel: {{ hell: '#ffffff', dunkel: '#1d1d1d' }}\n"
             '  },\n'
             '  // ENDE GEMESSEN')
    block = block.replace('  farben: {\n', '  farben: {{\n').replace('  },\n  // ENDE', '  }},\n  // ENDE').format(**farben)
    with open(landschaft, encoding='utf-8', newline='') as f:
        text = f.read()
    if '\r\n' in text:
        block = block.replace('\n', '\r\n')
    neu, n = re.subn(r'  // GEMESSEN.*?// ENDE GEMESSEN', lambda m: block, text, flags=re.S)
    if n != 1:
        sys.exit('FEHLER: Block GEMESSEN nicht gefunden')
    with open(landschaft, 'w', encoding='utf-8', newline='') as f:
        f.write(neu)
    melde('  ' + ', '.join('%s=%s' % kv for kv in farben.items()))


def main():
    uhr = threading.Timer(300 if sys.argv[1:] in (['winter'], ['wueste'], ['planet'], ['wald'], ['hochstadt']) else ZEITLIMIT, abbruch)
    uhr.daemon = True
    uhr.start()
    if sys.argv[1:] == ['wald']:
        wald()
        melde('GESAMT: OK')
        return
    if sys.argv[1:] == ['winter']:
        winter()
        melde('GESAMT: OK')
        return
    if sys.argv[1:] == ['wueste']:
        wueste()
        melde('GESAMT: OK')
        return
    if sys.argv[1:] == ['planet']:
        planet()
        melde('GESAMT: OK')
        return
    if sys.argv[1:] == ['hochstadt']:
        hochstadt()
        melde('GESAMT: OK')
        return
    if sys.argv[1:] == ['tunnel']:
        tunnel()
        melde('GESAMT: OK')
        return
    if sys.argv[1:] == ['riff']:
        riff()
        melde('GESAMT: OK')
        return
    os.makedirs(ZIEL, exist_ok=True)
    if sys.argv[1:] == ['boegen']:
        boegen()
        melde('GESAMT: OK')
        return
    summe, farben = panorama()
    summe += objekte()
    eintragen(farben)
    melde('Zusammen: %.0f KB (Grenze 1024 KB)' % (summe / 1024))
    if summe >= 1024 * 1024:
        sys.exit('FEHLER: zusammen zu gross')
    boegen()
    melde('GESAMT: OK')


if __name__ == '__main__':
    main()
