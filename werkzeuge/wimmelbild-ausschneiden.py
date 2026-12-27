# Schneidet die Bildteile aus roh/<szene>/ frei und packt sie mit Hintergrund nach spiele/wimmelbild/szenen/<szene>/ (webp + daten.js).
# Aufruf: python werkzeuge/wimmelbild-ausschneiden.py <szene> [--nur-bogen]    Auswahl der Fassung je Teil: werkzeuge/wimmelbild-auswahl.json
import base64, glob, importlib.util, json, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
hier = pathlib.Path(__file__).resolve().parent; wurzel = hier.parent
sp = importlib.util.spec_from_file_location('kat', hier / 'wimmelbild-katalog.py'); kat = importlib.util.module_from_spec(sp); sp.loader.exec_module(kat)
DICHTE, ZELLE, SEITE = 1.8, 3, 2048   # Bildpunkte je Einheit; Kantenlänge einer Maskenzelle in Einheiten; Bogengröße

EIGENFARBE = {'kaktus', 'karussell', 'stand-blumen', 'stand-stoff', 'korb2', 'topf1', 'p17', 'p33', 'hund2', 'krone', 'wal', 'seehund', 'tang1', 'tang2', 'koralle1', 'gras', 'schwein', 'flusspferd'}  # hier gehört die Grundfarbe auch zum Ding
def frei(pfad):
    a = np.asarray(Image.open(pfad).convert('RGB')).astype(np.float32); H, W, _ = a.shape
    rand = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    g = np.median(rand, 0); streu = np.median(np.abs(rand - g).sum(1))
    s = np.clip((a @ g) / (g @ g), 0.3, 1.25)                       # Schatten = dunklerer Grund
    d = np.abs(a - s[..., None] * g).sum(2)
    nah = (d < 48 + streu) & (s > 0.42)
    mx = a.max(2) + 1; bunt = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / mx if g[0] > g[1] else (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) / mx
    if pathlib.Path(pfad).name.rsplit('-', 2)[0] not in EIGENFARBE: nah |= (bunt > 0.16) & (s < 1.25)   # farbiger Schatten auf dem Boden
    streng = (d < 30 + streu) & (s > 0.6)
    lab, _ = nd.label(nah)
    r = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); aussen = np.isin(lab, r[r > 0])
    l2, n2 = nd.label(streng & ~aussen)                              # eingeschlossener Grund (Henkel, zwischen Beinen)
    if n2:
        fl = nd.sum(np.ones_like(l2), l2, range(1, n2 + 1)); innen = np.isin(l2, 1 + np.flatnonzero(fl > 60)); innen = nd.binary_dilation(innen, iterations=2) & nah | innen
        aussen = aussen | innen
    m = nd.binary_opening(~aussen, iterations=1)
    l3, n3 = nd.label(nd.binary_dilation(m, iterations=2))
    if n3 > 1:
        fl = nd.sum(m, l3, range(1, n3 + 1)); m &= np.isin(l3, 1 + np.flatnonzero(fl > 0.04 * fl.max()))
    kern = nd.binary_erosion(m, iterations=3)
    idx = nd.distance_transform_edt(~kern, return_distances=False, return_indices=True)
    innenfarbe = a[idx[0], idx[1]]
    saum = nd.binary_erosion(m, iterations=1)
    nahgrund = np.clip(1 - d / 150, 0, 1)[..., None] * (m & ~kern)[..., None]   # Farbsaum des Grundes entfernen
    a = a * (1 - nahgrund) + innenfarbe * nahgrund
    a = np.where(m[..., None], a, innenfarbe)
    alpha = nd.gaussian_filter(saum.astype(np.float32), 0.8)
    im = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)
    ys, xs = np.where(alpha > 0.5)
    if not len(ys): return None
    am_rand = xs.min() < 4 or ys.min() < 4 or xs.max() > W - 5 or ys.max() > H - 5
    return Image.fromarray(im, 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)), bool(am_rand)

def klein(im, h):
    f = h * DICHTE / im.height; z = (max(1, round(im.width * f)), max(1, round(im.height * f)))
    v = im.convert('RGBa').resize(z, Image.LANCZOS).convert('RGBA'); return v
def eins(p): return p, frei(p)

if __name__ == '__main__':
    szene = sys.argv[1]; dinge = kat.SZENEN[szene]; roh = wurzel / 'roh' / szene; ort = lambda d: d.get('von', szene)
    wahlpfad = hier / 'wimmelbild-auswahl.json'; wahl = json.loads(wahlpfad.read_text()) if wahlpfad.exists() else {}
    dateien = [p for d in dinge if 'von' not in d for p in sorted(glob.glob(str(roh / (d['id'] + '-[0-9]*-[0-9].png'))))]
    if '--nur-bogen' not in sys.argv:
        dateien = [p for d in dinge for p in [str(wurzel / 'roh' / ort(d) / f"{d['id']}-{wahl.get(ort(d) + '/' + d['id'], '11-0')}.png")]]
    with ProcessPoolExecutor(12) as ex: teile = dict(ex.map(eins, dateien))
    if '--nur-bogen' in sys.argv:                                     # Übersicht zum Aussuchen
        B, n = 200, 9
        for s in range(0, len(dateien), 45):
            t = dateien[s:s + 45]; bogen = Image.new('RGB', (n * B, 5 * B), (120, 170, 150)); z = ImageDraw.Draw(bogen)
            for i, p in enumerate(t):
                e = teile[p]; x, y = i % n * B, i // n * B
                if e: im = e[0].copy(); im.thumbnail((B - 8, B - 22)); bogen.paste(im, (x + 4, y + 18), im)
                z.text((x + 3, y + 3), pathlib.Path(p).stem + (' RAND' if e and e[1] else ''), fill=(255, 255, 0) if e and e[1] else (255, 255, 255))
            bogen.save(roh / f'bogen{s // 45}.jpg', quality=88)
        print(len(dateien), 'Bilder'); sys.exit()
    ziel = wurzel / 'spiele/wimmelbild/szenen' / szene; ziel.mkdir(parents=True, exist_ok=True)
    fertig = [(d, klein(teile[p][0], d['h'])) for d, p in zip(dinge, dateien)]
    seiten, aus = [], []
    x = y = zeile = 0; seite = Image.new('RGBA', (SEITE, SEITE))
    for d, im in sorted(fertig, key=lambda t: -t[1].height):
        if x + im.width > SEITE: x = 0; y += zeile + 2; zeile = 0
        if y + im.height > SEITE: seiten.append(seite); seite = Image.new('RGBA', (SEITE, SEITE)); x = y = zeile = 0
        seite.paste(im, (x, y)); a = np.asarray(im); al = a[..., 3] > 110
        b, h = im.width / DICHTE, im.height / DICHTE
        mb, mh = max(1, round(b / ZELLE)), max(1, round(h / ZELLE))
        mk = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).resize((mb, mh), Image.BOX)) > 110
        unten = np.flatnonzero(al[int(im.height * 0.86):].any(0)); f0, f1 = unten.min() / DICHTE, unten.max() / DICHTE
        o = dict(id=d['id'], art=d['art'], s=len(seiten), x=x, y=y, w=im.width, h=im.height, fuss=[round(float(f0), 1), round(float(f1), 1)],
                 farbe=[int(v) for v in a[al][:, :3].mean(0)], mb=mb, mh=mh, maske=base64.b64encode(np.packbits(mk.ravel()).tobytes()).decode())
        if d['name']: o['name'] = d['name']
        if d['leicht']: o['leicht'] = 1
        aus.append(o); x += im.width + 2; zeile = max(zeile, im.height)
    seiten.append(seite)
    for alt in ziel.glob('teile*.webp'): alt.unlink()
    for i, s in enumerate(seiten):
        bb = s.getbbox(); s.crop((0, 0, SEITE, bb[3])).save(ziel / f'teile{i}.webp', quality=84, method=6)
    Image.open(roh / f"hintergrund-{wahl.get(szene + '/hintergrund', '11-0')}.png").convert('RGB').save(ziel / 'hintergrund.webp', quality=80, method=6)
    reihe = {d['id']: i for i, d in enumerate(dinge)}; aus.sort(key=lambda o: reihe[o['id']])
    (ziel / 'daten.js').write_text('// Erzeugt von werkzeuge/wimmelbild-ausschneiden.py, nicht von Hand ändern\n(function (g) { (g.WimmelDaten = g.WimmelDaten || {})[%s] = %s; })(typeof window === "undefined" ? globalThis : window);\n' % (json.dumps(szene), json.dumps({'dichte': DICHTE, 'zelle': ZELLE, 'seiten': len(seiten), 'teile': aus}, ensure_ascii=False, separators=(',', ':'))), encoding='utf8')
    print(len(aus), 'Teile,', len(seiten), 'Bögen,', sum(f.stat().st_size for f in ziel.iterdir()) // 1024, 'KB')
