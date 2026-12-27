# Baut die Kacheln der Auswahlseiten "Rennen" und "Geschicklichkeit" aus den Kacheln ihrer Spiele.
# Aufruf:  python werkzeuge/gruppen-kacheln.py
import pathlib
from PIL import Image, ImageDraw
w = pathlib.Path(__file__).resolve().parent.parent
B, H, F = 720, 960, 3                                  # F: Kanten feiner rechnen
def bild(spiel, x, y, mass=1):
    b = Image.open(w / 'spiele' / spiel / 'kachel.webp').convert('RGB').resize((round(B * mass), round(H * mass)), Image.LANCZOS)
    aus = Image.new('RGB', (B, H)); aus.paste(b, (x, y)); return aus
def maske(malen):
    m = Image.new('L', (B * F, H * F), 0); malen(ImageDraw.Draw(m)); return m.resize((B, H), Image.LANCZOS)
def flaeche(grund, oben, punkte):
    grund.paste(oben, (0, 0), maske(lambda d: d.polygon([(x * F, y * F) for x, y in punkte], fill=255)))
def striche(grund, *linien):
    grund.paste((255, 255, 255), (0, 0), maske(lambda d: [d.line([(x * F, y * F) for x, y in l], fill=255, width=12 * F) for l in linien]))
def sichern(b, ordner):
    b.save(w / ordner / 'kachel.webp', quality=86, method=6)

r = bild('himmelsbahn', 0, -330)
flaeche(r, bild('rennen', 0, 205), [(0, 372), (B, 462), (B, H), (0, H)])
striche(r, [(-32, 368), (B + 32, 466)])
sichern(r, 'rennen')

g = bild('daecherkatze', 0, -55)
flaeche(g, bild('orca', -50, 365, 0.66), [(0, 412), (380, 428), (355, H), (0, H)])
flaeche(g, bild('seifenblasen', 345, 415, 0.62), [(380, 428), (B, 442), (B, H), (355, H)])
striche(g, [(-20, 411), (B + 20, 443)], [(380, 428), (354, H + 20)])
sichern(g, 'geschicklichkeit')
