# Macht aus den freigestellten Motiven am Bergpass Wandmalereien: ruhige Farbflaechen, dunkle Umrisslinie, heller Kalkgrund mit
# weichem, unregelmaessigem Rand. Aufruf im Ordner spiele/rennen: python wandmalerei-bauen.py  (schreibt bilder/bergpass/wand-*.webp)
import numpy as np, cv2
from PIL import Image
B, H, RAND = 1152, 512, 58
rng = np.random.default_rng(7)
def wolke(h, w, k):
    a = sum(cv2.resize(rng.random((max(2, h // s), max(2, w // s))).astype('f4'), (w, h), interpolation=cv2.INTER_CUBIC) * g for s, g in k)
    return (a - a.min()) / (a.max() - a.min())
for n in ['lore', 'murmeltiere', 'fledermaeuse', 'bergkristall', 'steinboecke']:
    RANDX = 150 if n in ('bergkristall', 'lore') else RAND                 # schmale Motive: Kalkgrund seitlich breiter
    q = Image.open('bilder/bergpass/tunnel-%s.webp' % n).convert('RGBA'); q = q.crop(q.getbbox())
    f = min((B - 2 * RANDX) / q.width, (H - 2 * RAND) / q.height); w, h = round(q.width * f), round(q.height * f)
    B1 = w + 2 * RANDX; H1 = h + 2 * RAND
    a = np.asarray(q.resize((w, h), Image.LANCZOS)).astype('f4') / 255
    al = np.zeros((H1, B1), 'f4'); al[RAND:RAND + h, RANDX:RANDX + w] = a[..., 3]
    c = np.zeros((H1, B1, 3), 'f4'); c[RAND:RAND + h, RANDX:RANDX + w] = a[..., :3] * a[..., 3:]
    g = cv2.GaussianBlur(al, (0, 0), 6)[..., None] + 1e-3; c = c + (1 - al[..., None]) * cv2.GaussianBlur(c, (0, 0), 6) / g      # Farbe ueber den Rand ziehen
    c = np.clip(c, 0, 1)
    m = cv2.pyrMeanShiftFiltering((c * 255).astype('u1'), 9, 26).astype('f4') / 255                      # Farbflaechen wie Pinselstriche
    m = np.clip((m - 0.5) * 1.12 + 0.58, 0, 1); grau = m.mean(2, keepdims=True); m = np.clip(grau + (m - grau) * 1.15, 0, 1)
    if n == 'bergkristall':                                                 # Kristalle kuehl und hell statt braun, nur der Sockel bleibt erdig
        oben = np.clip(1.15 - (np.arange(H1)[:, None] - RAND) / h * 1.0, 0.25, 1)[..., None]; l = m.mean(2, keepdims=True) ** 0.62
        m = m * (1 - oben) + oben * (np.array([0.16, 0.30, 0.48], 'f4') * (1 - l) + np.array([0.93, 1.0, 1.08], 'f4') * l)
        m = np.clip(m, 0, 1)
    m = m * np.array([1.0, 0.955, 0.87], 'f4') * 0.93 + 0.05                                                      # Erdfarben
    k = cv2.GaussianBlur((c.mean(2) * 255).astype('u1'), (0, 0), 2.2); innen = cv2.GaussianBlur((cv2.Canny(k, 28, 70) > 0).astype('f4'), (0, 0), 1.1)
    m = m * (1 - np.clip(innen * 1.1, 0, 0.6)[..., None]) + np.array([0.20, 0.12, 0.08], 'f4') * np.clip(innen * 1.1, 0, 0.6)[..., None]
    fest = (al > 0.5).astype('u1'); aussen = cv2.dilate(fest, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype('f4'); aussen = cv2.GaussianBlur(aussen, (0, 0), 1.0)
    rand = cv2.GaussianBlur(fest.astype('f4'), (0, 0), 0.8)
    # Kalkgrund: weiter weicher Hof um das Motiv, am Rand ausgefranst
    huelle = np.zeros_like(fest); cv2.fillConvexPoly(huelle, cv2.convexHull(cv2.findNonZero(fest)), 1)
    d = cv2.distanceTransform(1 - huelle, cv2.DIST_L2, 5); w2 = wolke(H1, B1, [(70, 1), (26, 0.7), (9, 0.5), (3, 0.25)])
    x = np.minimum(np.arange(B1), np.arange(B1)[::-1])[None, :]; yy = np.minimum(np.arange(H1), np.arange(H1)[::-1])[:, None]; dx = cv2.distanceTransform(1 - huelle, cv2.DIST_L2, 5) * RAND / RANDX if RANDX > RAND else d
    d = dx
    hof = np.clip((26 - d) / 34 + 0.35 + (w2 - 0.5) * 2.4, 0, 1) * np.clip((RAND - 4 - d) / 30, 0, 1) * np.clip((x - 3) / 40, 0, 1) * np.clip((yy - 3) / 26, 0, 1) * 0.62
    kalk = np.array([0.90, 0.84, 0.70], 'f4') * (0.92 + 0.12 * wolke(H1, B1, [(30, 1), (5, 0.4)]))[..., None]
    farbe = kalk; farbe = farbe * (1 - aussen[..., None]) + np.array([0.23, 0.14, 0.09], 'f4') * aussen[..., None]; farbe = farbe * (1 - rand[..., None]) + m * rand[..., None]
    deck = np.maximum(hof, np.maximum(aussen, rand))
    if n in ('fledermaeuse', 'steinboecke'):                               # Ast und Felsen laufen an den Seiten aus, statt abgeschnitten zu enden
        aus = np.clip((x - RAND + 4 + (w2 - 0.5) * 60) / 70, 0, 1); deck = np.minimum(deck, np.maximum(aus, 0) * 1.0) if n == 'fledermaeuse' else np.where(np.arange(H1)[:, None] > H1 * 0.72, np.minimum(deck, aus), deck)
    bild = np.dstack([np.clip(farbe, 0, 1), deck]); Image.fromarray((bild * 255).astype('u1'), 'RGBA').save('bilder/bergpass/wand-%s.webp' % n, quality=84, method=6)
    print(n, B1, H1)
