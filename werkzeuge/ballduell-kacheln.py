# Zeichnet die Platzhalter-Kachelbilder für "Zu zweit" und Ballduell (720 x 960, ohne Schrift).
# Aufruf:  python werkzeuge/ballduell-kacheln.py
import pathlib
from PIL import Image, ImageDraw

wurzel = pathlib.Path(__file__).resolve().parent.parent
F = 2                                   # doppelt zeichnen, dann verkleinern (glatte Ränder)
ROT, BLAU, GELB, LILA, WEISS = '#e8552f', '#2563d9', '#ffc61a', '#3a2a63', '#ffffff'


def neu():
    b = Image.new('RGB', (720 * F, 960 * F))
    return b, ImageDraw.Draw(b)


def p(*w):
    return [v * F for v in w]


def kreis(z, x, y, r, farbe, rand=None, breit=0):
    z.ellipse(p(x - r, y - r, x + r, y + r), fill=farbe, outline=rand, width=breit * F)


def speichere(b, ziel):
    b.resize((720, 960), Image.LANCZOS).save(wurzel / ziel, 'WEBP', quality=90)
    print(ziel)


# Ballduell: zwei Hälften, zwei Schläger, ein Ball
b, z = neu()
z.rectangle(p(0, 0, 360, 960), fill='#ffd3c4')
z.rectangle(p(360, 0, 720, 960), fill='#c9dcff')
z.rectangle(p(352, 0, 368, 960), fill=WEISS)
z.ellipse(p(210, 180, 510, 480), outline=WEISS, width=16 * F)
for x, y, farbe in ((105, 190, ROT), (615, 360, BLAU)):
    z.rounded_rectangle(p(x - 34, y - 130, x + 34, y + 130), 34 * F, fill=farbe, outline=WEISS, width=10 * F)
for i, r in enumerate((24, 34, 46)):
    kreis(z, 225 + i * 62, 450 - i * 52, r, ('#ffe9a6', '#ffdf7a', '#ffd34d')[i])
kreis(z, 430, 278, 78, GELB, LILA, 10)
kreis(z, 405, 252, 22, WEISS)
speichere(b, 'spiele/ballduell/kachel.webp')

# Zu zweit: zwei fröhliche Gesichter nebeneinander
b, z = neu()
for y in range(960):
    t = y / 959
    z.rectangle(p(0, y, 720, y + 1), fill=(int(255 - 60 * t), int(233 - 50 * t), int(214 + 36 * t)))
for x, y, r, farbe in ((235, 330, 180, ROT), (490, 385, 160, BLAU)):
    kreis(z, x, y, r, farbe, WEISS, 14)
    for dx in (-0.33, 0.33):
        kreis(z, x + dx * r, y - 0.18 * r, 0.14 * r, WEISS)
        kreis(z, x + dx * r, y - 0.15 * r, 0.075 * r, LILA)
    z.arc(p(x - 0.5 * r, y - 0.35 * r, x + 0.5 * r, y + 0.55 * r), 25, 155, fill=WEISS, width=int(0.09 * r) * F)
for x, y, r in ((110, 110, 30), (600, 150, 42), (400, 90, 20)):
    kreis(z, x, y, r, GELB)
speichere(b, 'zuzweit/kachel.webp')
