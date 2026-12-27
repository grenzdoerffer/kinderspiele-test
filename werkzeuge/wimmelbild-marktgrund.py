# Setzt den Hintergrund des Wochenmarkts aus zwei erzeugten Bildern zusammen: Häuserreihe oben, leeres Pflaster darunter.
import pathlib
import numpy as np
from PIL import Image
r = pathlib.Path(__file__).resolve().parent.parent / 'roh/markt'; HH = 380
h = Image.open(r / 'hintergrund-haeuser-13-0.png').convert('RGB').crop((170, 207, 170 + 1706, 207 + 317)).resize((2048, HH), Image.LANCZOS)
p = Image.open(r / 'hintergrund-11-0.png').convert('RGB').crop((400, 560, 1640, 560 + 545)).resize((2048, 1360 - HH + 20), Image.LANCZOS)
b = Image.new('RGB', (2048, 1360)); b.paste(p, (0, HH - 20)); b.paste(h, (0, 0))
a = np.asarray(b).astype(float); s = np.clip((np.arange(1360) - HH) / 46, 0, 1)      # weicher Schatten der Bordsteinkante
a[HH:] *= (0.72 + 0.28 * s[HH:])[:, None, None]; Image.fromarray(a.astype('uint8')).save(r / 'hintergrund-99-0.png')
