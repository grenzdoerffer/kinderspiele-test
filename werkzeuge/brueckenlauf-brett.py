# Malt das Spielbrett vom Brückenlauf (nur Rechnung, keine fremden Bilder). Braucht node, numpy, scipy, Pillow.
# Aufruf: python werkzeuge/brueckenlauf-brett.py      -> spiele/brueckenlauf/brett.webp (3504 x 2120)
import json, math, pathlib, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as weich, zoom
W = pathlib.Path(__file__).resolve().parent.parent / 'spiele' / 'brueckenlauf'
D = json.loads(subprocess.run(['node', str(W / 'brett.js')], capture_output=True, text=True, timeout=20).stdout)
S = 2; B, H = D['B'] * S, D['H'] * S
rng = np.random.default_rng(7)
Y, X = np.mgrid[0:H, 0:B].astype(np.float32) / S
def rauschen(gross, okt=5, halt=.5):
    a = np.zeros((H, B), np.float32); st = 1.; su = 0
    for o in range(okt):
        g = max(2, gross / 2**o * S); n = rng.random((int(H / g) + 4, int(B / g) + 4)).astype(np.float32)
        a += st * zoom(n, (g, g), order=3)[:H, :B] if False else st * np.asarray(Image.fromarray(n).resize((int(n.shape[1] * g), int(n.shape[0] * g)), Image.BICUBIC))[:H, :B]
        su += st; st *= halt
    return a / su
def f(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32)
def misch(a, b, t): t = t[..., None]; return a * (1 - t) + b * t
def stufe(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
# --- Wiese
n1, n2, n3 = rauschen(260), rauschen(70), rauschen(9, 3)
wiese = misch(np.broadcast_to(f('#5f8a35'), (H, B, 3)), f('#8fa845'), stufe(n1, .38, .62))
wiese = misch(wiese, f('#c0ab58'), stufe(n2 * .6 + n1 * .4, .54, .7) * .75)
wiese = misch(wiese, f('#3f6b30'), stufe(n2, .5, .3) * .6)
wiese *= (.80 + .4 * n3)[..., None]
hoehe = n1 * 90 + n2 * 26 + n3 * 1.5
# --- Fluss
mitte = D['B'] / 2 + (rauschen(330, 2) - .5) * 26
breit = 172 + (rauschen(120, 4) - .5) * 60
d = breit - np.abs(X - mitte)                       # > 0: im Wasser
ufer = stufe(d, -34, -4)
land = misch(wiese, f('#b99d68') * (.82 + .36 * n3)[..., None], ufer)
kies = rauschen(5, 2); land = misch(land, f('#8d8674'), ufer * stufe(kies, .6, .72) * .8)
hoehe = hoehe - 40 * stufe(d, -46, 6)
gy, gx = np.gradient(weich(hoehe, 2)); licht = np.clip(1 + (gx * .8 + gy * .8) * -.5, .62, 1.32)
land = land * licht[..., None]
tiefe = stufe(d, 0, 120)
wasser = misch(np.broadcast_to(f('#6fc2b4'), (H, B, 3)), f('#1f7f96'), stufe(tiefe, 0, .6)); wasser = misch(wasser, f('#125a79'), stufe(tiefe, .55, 1))
# Strömung: in Fließrichtung gestreckte Wellen
str_ = np.asarray(Image.fromarray(rng.random((H // 46, B // 9)).astype(np.float32)).resize((B, H), Image.BICUBIC))
str2 = np.asarray(Image.fromarray(rng.random((H // 22, B // 5)).astype(np.float32)).resize((B, H), Image.BICUBIC))
wasser = wasser * (.88 + .24 * str_)[..., None] + (stufe(str2 * .6 + str_ * .4, .72, .86) * 70)[..., None]
schaum = stufe(d, 16, 2) * stufe(d, -1, 2) * (.45 + .55 * stufe(str2, .3, .7))
wasser = misch(wasser, f('#f2f8f2'), np.clip(schaum, 0, 1))
bild = misch(land, wasser, stufe(d, -1.5, 1.5))
im = Image.fromarray(np.clip(bild, 0, 255).astype(np.uint8)).convert('RGBA')
P = lambda x, y: (x * S, y * S)
def legen(zeichne, unscharf=0, schatten=None):
    e = Image.new('RGBA', (B, H), (0, 0, 0, 0)); zeichne(ImageDraw.Draw(e))
    if unscharf: e = e.filter(ImageFilter.GaussianBlur(unscharf * S))
    im.alpha_composite(e); return e
def kreis(z, x, y, r, **k): z.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], **k)
F, PL, FARB = D['felder'], D['plaetze'], D['FARBEN']
hell = lambda h, t: tuple(int(max(0, min(255, c * t if t < 1 else c + (255 - c) * (t - 1)))) for c in f(h))
# --- Pfad unter den Feldern
halbL = [F['r%d' % i] for i in range(27)]; halbR = [F['r%d' % i] for i in range(27, 54)]
steg = [F['r13']] + [F['h%d' % j] for j in range(7)]; steg2 = [F['r40']] + [F['h%d' % j] for j in range(13, 6, -1)]
def wege():
    for i, p in enumerate(PL):
        s = F['r%d' % [8, 18, 35, 45][i]]; v = F['r%d' % [7, 17, 34, 44][i]]
        yield [p['lager'], s]; yield [v, p['ziel']]
maske = Image.new('L', (B, H), 0); mz = ImageDraw.Draw(maske)
for l, w in [(halbL, 70), (halbR, 70), (steg[:6], 56), (steg2[:6], 56)] + [(w, 34) for w in wege()]:
    mz.line([P(*q) for q in l], fill=255, width=w * S, joint='curve')
    for q in l: kreis(mz, *q, w / 2, fill=255)
for p in PL:
    kreis(mz, *p['lager'], 82, fill=255); kreis(mz, *p['ziel'], 74, fill=255)
m = weich(np.asarray(maske, np.float32) / 255, 7 * S) + (rauschen(26, 3) - .5) * .5
m = stufe(m, .42, .6) * stufe(d, 6, -10)
erde = f('#c9ab74') * (.78 + .44 * rauschen(14, 4))[..., None]
a = np.asarray(im.convert('RGB'), np.float32); rand = np.clip(1 - np.abs(m - .5) * 2, 0, 1) * .28
a = misch(a, erde, m * .93) * (1 - rand)[..., None]
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
# --- Brücken
def bruecke(y, halb, art):
    x0, x1 = 668, D['B'] - 668
    legen(lambda z: z.rectangle([x0 * S, (y - halb + 12) * S, x1 * S, (y + halb + 20) * S], fill=(8, 30, 40, 120)), 7)
    e = Image.new('RGBA', (B, H), (0, 0, 0, 0)); z = ImageDraw.Draw(e); x = x0
    while x < x1:
        w = rng.uniform(17, 23) if art == 'stein' else rng.uniform(12, 16); aus = rng.uniform(-3, 3)
        g = rng.uniform(.84, 1.1); basis = f('#a8a08f') if art == 'stein' else f('#9a6a3c')
        c = tuple(int(min(255, v * g)) for v in basis)
        o, u = y - halb + aus, y + halb + aus
        if art == 'stein':
            yy = o
            while yy < u - 4:
                hh = min(rng.uniform(20, 34), u - yy); g = rng.uniform(.84, 1.12); c = tuple(int(min(255, v * g)) for v in basis)
                z.rounded_rectangle([x * S, yy * S, (x + w - 1.4) * S, (yy + hh - 1.4) * S], 3 * S, fill=c); z.line([P(x + 2, yy + 1), P(x + w - 4, yy + 1)], fill=tuple(int(min(255, v * 1.16)) for v in c), width=S); yy += hh
        else:
            z.rounded_rectangle([x * S, o * S, (x + w - 2.4) * S, u * S], 2 * S, fill=c); z.line([P(x + 1.5, o + 2), P(x + 1.5, u - 2)], fill=tuple(int(min(255, v * 1.25)) for v in c), width=S)
            for _ in range(3): k = rng.uniform(x + 3, x + w - 5); z.line([P(k, o + rng.uniform(3, 20)), P(k, u - rng.uniform(3, 20))], fill=tuple(int(v * .85) for v in c), width=1)
        x += w
    im.alpha_composite(e)
    if art == 'stein':
        for yy in (y - halb - 3, y + halb + 3):
            z = ImageDraw.Draw(im); z.rounded_rectangle([(x0 - 6) * S, (yy - 7) * S, (x1 + 6) * S, (yy + 7) * S], 6 * S, fill=(120, 112, 98, 255))
            z.rounded_rectangle([(x0 - 6) * S, (yy - 7) * S, (x1 + 6) * S, (yy + 2) * S], 6 * S, fill=(196, 188, 170, 255))
            for k in np.arange(x0, x1, 26): z.line([P(k, yy - 6), P(k, yy + 6)], fill=(112, 104, 92, 255), width=S)
    else:
        for yy in (y - halb + 3, y + halb - 3):
            z = ImageDraw.Draw(im); z.line([P(x0 - 8, yy), P(x1 + 8, yy)], fill=(70, 46, 26, 255), width=5 * S); z.line([P(x0 - 8, yy - 1), P(x1 + 8, yy - 1)], fill=(206, 172, 118, 255), width=2 * S)
            for k in (x0 - 8, x1 + 8): kreis(z, k, yy, 9, fill=(74, 48, 28, 255)); kreis(z, k - 1.5, yy - 1.5, 6, fill=(156, 108, 64, 255))
bruecke(F['r0'][1], 46, 'stein'); bruecke(F['r26'][1], 46, 'stein'); bruecke(D['H'] / 2, 40, 'holz')
# --- Felder
def feld(x, y, r, grund, ring=None):
    legen_sch.append((x, y, r)); g = rng.uniform(.95, 1.03); c = np.array(f(grund)) * g
    for k in range(10):
        q = 1 - k / 10; t = .72 + .30 * min(1, k / 3)
        kreis(zf, x - k * .12, y - k * .12, r - k * .45, fill=tuple(int(min(255, v * t)) for v in c) + (255,))
    if ring: kreis(zf, x, y, r - 6, outline=ring + (255,), width=5 * S)
    zf.arc([(x - r + 3) * S, (y - r + 3) * S, (x + r - 3) * S, (y + r - 3) * S], 150, 300, fill=(255, 255, 250, 210), width=2 * S)
legen_sch = []; ebene = Image.new('RGBA', (B, H), (0, 0, 0, 0)); zf = ImageDraw.Draw(ebene)
start = {'r8': 0, 'r18': 1, 'r35': 2, 'r45': 3}
for k, (x, y) in F.items():
    if k in start:                                          # mit Pfeil in Laufrichtung
        feld(x, y, 38, FARB[start[k]], (255, 250, 236)); n = F['r%d' % (int(k[1:]) + 1)]; w = math.atan2(n[1] - y, n[0] - x); c, s = math.cos(w), math.sin(w)
        zf.polygon([P(x + a * c - b * s, y + a * s + b * c) for a, b in ((16, 0), (-8, -13), (-2, 0), (-8, 13))], fill=(255, 250, 236, 255))
    elif k in ('r13', 'r40'):
        feld(x, y, 38, '#2f7f78', (255, 246, 214)); s = 1 if k == 'r13' else -1
        zf.polygon([P(x + s * 17, y), P(x - s * 1, y - 14), P(x - s * 1, y + 14)], fill=(255, 246, 214, 255)); zf.line([P(x - s * 15, y), P(x, y)], fill=(255, 246, 214, 255), width=8 * S)
    elif k[0] == 'h': feld(x, y, 32, '#ecd9ae')
    else: feld(x, y, 35, '#efe6d0')
for i, p in enumerate(PL):
    c = FARB[i]; x, y = p['lager']; feld(x, y, 72, '#e7d3a4'); kreis(zf, x, y, 68, outline=hell(c, 1) + (255,), width=7 * S)
    x, y = p['ziel']; feld(x, y, 66, '#fff6de')
    for a in range(16): zf.arc([(x - 62) * S, (y - 62) * S, (x + 62) * S, (y + 62) * S], a * 22.5, a * 22.5 + 11.5, fill=hell(c, 1) + (255,), width=9 * S)
legen(lambda z: [kreis(z, x + 3, y + 6, r + 2, fill=(30, 20, 5, 130)) for x, y, r in legen_sch], 3.5)
im.alpha_composite(ebene)
# --- Bäume, Büsche, Felsen: nur wo nichts liegt
frei = []
def platz_ok(x, y, r):
    if abs(x - D['B'] / 2) < 212 + r or not (0 < y < D['H']): return False
    for k, (a, b) in F.items():
        if (a - x)**2 + (b - y)**2 < (r + 40)**2: return False
    for p in PL:
        for q, rr in ((p['lager'], 80), (p['ziel'], 74)):
            if (q[0] - x)**2 + (q[1] - y)**2 < (r + rr)**2: return False
        if abs(p['tisch'][0] - x) < 152 + r and abs(p['tisch'][1] - y) < 164 + r: return False
    for w in wege():
        a, b = np.array(w[0]), np.array(w[1]); t = np.clip(np.dot(np.array([x, y]) - a, b - a) / np.dot(b - a, b - a), 0, 1)
        if np.linalg.norm(a + t * (b - a) - [x, y]) < r + 14: return False
    return all((a - x)**2 + (b - y)**2 > ((r + c) * .74)**2 for a, b, c in frei)
for _ in range(60000):
    r = rng.choice([31, 26, 21, 16, 12, 9], p=[.1, .15, .2, .2, .2, .15]); x, y = rng.uniform(-8, D['B'] + 8), rng.uniform(2, D['H'] - 2)
    if platz_ok(x, y, r): frei.append((x, y, r))
    if len(frei) > 420: break
frei.sort(key=lambda t: t[2])
legen(lambda z: [kreis(z, x + r * .35, y + r * .45, r * 1.02, fill=(14, 26, 8, 150)) for x, y, r in frei], 3)
z = ImageDraw.Draw(im)
kronen = ['#3f7a35', '#2f6431', '#5a8f3a', '#2c5a35', '#c9862b', '#b7552a', '#d9a637']
for x, y, r in frei:
    if r <= 12 and rng.random() < .4:                       # Felsen
        for k in range(6): t = 1 - k / 7; kreis(z, x - k * .5, y - k * .6, r * .8 * t, fill=tuple(int(v * (.62 + .1 * k)) for v in f('#a9a59a')) + (255,))
        continue
    c = f(kronen[rng.choice(7, p=[.24, .2, .2, .14, .09, .07, .06])])
    kreis(z, x, y, r * .86, fill=tuple(int(v * .5) for v in c) + (255,))
    for k in range(int(60 + r * 9)):                         # Laub von außen nach innen, zur Sonne (oben links) heller
        q = 1 - k / (60 + r * 9); a = rng.uniform(0, 2 * math.pi); rr = r * .84 * math.sqrt(q) * rng.uniform(.7, 1.05); bx, by = math.cos(a) * rr, math.sin(a) * rr
        l = .74 + .5 * (1 - q) * .7 - (bx + by) / r * .27 + rng.uniform(-.1, .1); kreis(z, x + bx, y + by, rng.uniform(.09, .17) * r + 1, fill=tuple(int(max(0, min(255, v * l))) for v in c) + (255,))
# --- leichte Abdunklung zum Rand, damit es wie ein gemaltes Brett wirkt
a = np.asarray(im.convert('RGB'), np.float32); r = np.minimum(np.minimum(X, D['B'] - X), np.minimum(Y, D['H'] - Y)); a *= (.8 + .2 * stufe(r, 0, 26))[..., None]
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save(W / 'brett.webp', quality=84, method=5); print((W / 'brett.webp').stat().st_size // 1024, 'KB')
