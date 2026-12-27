# Setzt die Hintergründe der weiteren Szenen zusammen: oben die Ansicht, darunter der leere Boden. Ergebnis: roh/<szene>/hintergrund-99-0.png
# Aufruf: python werkzeuge/wimmelbild-grund.py [szene ...]
import pathlib, sys
import numpy as np
from PIL import Image, ImageOps
wurzel = pathlib.Path(__file__).resolve().parent.parent / 'roh'; B, H = 2048, 1360
# je Szene: Stockwerke [Ansicht, von, bis (Anteil der Bildhöhe), Oberkante, Höhe der Ansicht, Unterkante], Verkleinerung des Bodens, Farbe der Kante
S = {
  'hafen': ([['oben', 0.0, 0.79, 0, 470, H]], 3, (120, 112, 100)),
  'garten': ([['oben', 0.0, 0.93, 0, 400, H]], 2, None),
  'weihnachten': ([['oben', 0.0, 0.95, 0, 400, H]], 1.6, None),
  'haushalt': ([['oben2', 0.0, 1, 0, 318, 446], ['oben', 0.0, 1, 460, 318, 906], ['oben3', 0.0, 1, 920, 318, H]], 3, None),
  'tiere': ([['oben', 0.0, 0.95, 0, 400, H]], 1.6, None),
  'burg': ([['oben', 0.0, 0.95, 0, 420, H]], 1.6, None),
  'weltraum': ([['oben', 0.0, 0.95, 0, 400, H]], 1.6, None),
  'strand': ([['oben', 0.0, 0.93, 0, 430, H]], 1.6, None),
}
def boden(im, teil, h):       # Boden verkleinert und gespiegelt aneinandergelegt, damit Steine und Gras zur Größe der Leute passen
    im = im.crop((int(im.width * .1), int(im.height * .1), int(im.width * .9), int(im.height * (.5 if sz == 'garten' else .97))))
    k = im.resize((round(B / teil), round(B / teil * im.height / im.width)), Image.LANCZOS); aus = Image.new('RGB', (B, h))
    for j in range(h // k.height + 1):
        for i in range(int(teil) + 1):
            t = ImageOps.mirror(k) if i % 2 else k; t = ImageOps.flip(t) if j % 2 else t; aus.paste(t, (i * k.width, j * k.height))
    return aus
for sz in sys.argv[1:] or S:
    stock, teil, kante = S[sz]; lade = lambda n: Image.open(wurzel / sz / f'hintergrund{n}-11-0.png').convert('RGB'); aus = Image.new('RGB', (B, H), (92, 62, 40)); b = lade('')
    for name, v, bis, y, hoch, unten in stock:
        o = lade('-' + name); o = o.crop((0, int(o.height * v), o.width, int(o.height * bis))).resize((B, hoch), Image.LANCZOS); bo = boden(b, teil, unten - y - hoch + 24)
        weich = Image.new('L', (B, 24)); weich.putdata([int(255 * j / 23) if not kante else 255 for j in range(24) for _ in range(B)])
        aus.paste(o, (0, y)); aus.paste(bo.crop((0, 0, B, 24)), (0, y + hoch - 24), weich); aus.paste(bo.crop((0, 24, B, bo.height)), (0, y + hoch))
        if kante: aus.paste(kante, (0, y + hoch - 30, B, y + hoch - 24)); aus.paste(tuple(min(255, c + 90) for c in kante), (0, y + hoch - 24, B, y + hoch - 8)); aus.paste(kante, (0, y + hoch - 8, B, y + hoch - 5))
    aus.save(wurzel / sz / 'hintergrund-99-0.png')
