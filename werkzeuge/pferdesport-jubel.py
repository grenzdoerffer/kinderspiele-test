"""Erzeugt den Klang der Zuschauer im Pferderennen (selbst berechnet, keine Aufnahme) und misst ihn nach.

python werkzeuge/pferdesport-jubel.py          erzeugt spiele/pferdesport/klang/publikum.mp3 und jubel.mp3 (braucht numpy, scipy, ffmpeg), prüft sie
python werkzeuge/pferdesport-jubel.py pruefen  misst nur die vorhandenen Dateien nach

Jede Stimme ist einzeln gerechnet: Stimmbandton mit Obertönen, geformt durch die Resonanzen eines Vokals, die Tonhöhe steigt und fällt
wie bei einem Ruf. Alles liegt auf einem Kreis von 12 s; die Dateien enthalten davon 14 s, das Spiel wiederholt 1 s bis 13 s (ton.js).
"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt

SR, KREIS, VOR = 32000, 12, 1
N = SR * KREIS
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'spiele', 'pferdesport', 'klang')
# Resonanzen (Hz) je Vokal
VOKAL = {'a': (800, 1250, 2600), 'e': (480, 1900, 2600), 'o': (480, 850, 2500), 'u': (340, 750, 2400), 'i': (320, 2200, 2900), 'ä': (650, 1700, 2500)}
RUFE = [('u', 'u'), ('u', 'o'), ('i', 'a'), ('a', 'a'), ('e', 'e'), ('o', 'a'), ('ä', 'i'), ('a', 'o')]
z = np.random.default_rng(20261226)


def stimme(dauer, f0, von, bis, zug, rufend):
    """Eine Silbe oder ein Ruf. zug: wie weit die Stimme hochzieht (Halbtöne)."""
    n = int(dauer * SR); t = np.arange(n) / SR; u = t / dauer
    bogen = np.sin(np.pi * np.clip(u * 0.85 + 0.12, 0, 1)) ** 0.8
    zittern = np.interp(t, np.arange(0, dauer + 0.05, 0.04), z.normal(0, 0.16, len(np.arange(0, dauer + 0.05, 0.04))))
    f = f0 * 2 ** ((zug * bogen + zittern + 0.25 * np.sin(2 * np.pi * z.uniform(4.5, 6) * t)) / 12)
    phase = 2 * np.pi * np.cumsum(f) / SR
    groesse = 1 + 0.16 * np.clip((f0 - 160) / 300, 0, 1)            # Kinder und Frauen: kleinerer Mundraum
    w = np.clip((u - 0.15) / 0.5, 0, 1)
    form = [(a + (b - a) * w) * groesse for a, b in zip(VOKAL[von], VOKAL[bis])]
    aus = np.zeros(n)
    for h in range(1, int(5200 / f.min()) + 1):
        fh = h * f
        huelle = sum(g / (1 + ((fh - F) / b) ** 2) for F, b, g in zip(form, (110, 150, 230), (1, 0.7, 0.35))) + 0.03
        aus += huelle * h ** (-0.55 if rufend else -1.0) * (fh < 5200) * np.sin(h * phase + z.uniform(0, 6.283))
    an, ab = (0.05, 0.35) if rufend else (0.03, 0.4)
    aus *= np.clip(u / (an / dauer), 0, 1) ** 1.5 * np.clip((1 - u) / ab, 0, 1) ** 1.2
    return aus / (np.sqrt(np.mean(aus ** 2)) + 1e-9)


def legen(spur, s, wann, laut, seite):
    i = (int(wann * SR) + np.arange(len(s))) % N
    spur[0, i] += s * laut * np.cos(seite * np.pi / 2); spur[1, i] += s * laut * np.sin(seite * np.pi / 2)


def person():
    """Grundton, Lautstärke (Entfernung) und Platz"""
    f = [z.uniform(140, 210), z.uniform(220, 320), z.uniform(300, 420)][z.choice(3, p=[0.4, 0.4, 0.2])]
    return f, 0.25 + 0.75 * z.random() ** 2, z.uniform(0.08, 0.92)


def gemurmel(spur, leute):
    for _ in range(leute):
        f, l, s = person(); t = z.uniform(0, KREIS); ende = t + KREIS - 0.4
        while t < ende:
            for _ in range(z.integers(3, 9)):
                d = z.uniform(0.12, 0.3); v = z.choice(list(VOKAL), 2)
                legen(spur, stimme(d, f * z.uniform(0.9, 1.15), v[0], v[1], z.uniform(-2, 3), False), t, l, s); t += d * z.uniform(0.85, 1.1)
            t += z.uniform(0.2, 1.2)


def rufen(spur, leute, pause):
    for _ in range(leute):
        f, l, s = person(); t = z.uniform(0, KREIS); ende = t + KREIS - 1
        while t < ende:
            d = z.uniform(0.5, 1.7); v = RUFE[z.integers(len(RUFE))]
            legen(spur, stimme(d, f * z.uniform(1.25, 1.6), v[0], v[1], z.uniform(3, 8), True), t, l, s); t += d + z.uniform(*pause)


def klatscher(laut, l, s, t, spur):
    n = int(0.05 * SR); k = np.arange(n) / SR; f = z.uniform(700, 1500)      # hohle Hände: tiefer Knall statt Zischen
    b = sosfilt(butter(2, [f * 0.7, f * 1.45], 'band', fs=SR, output='sos'), z.normal(0, 1, n) * np.exp(-k / 0.006))
    legen(spur, b / (np.abs(b).max() + 1e-9), t, laut * l, s)


def klatschen(spur, leute, laut, takt):
    """takt: Schläge im Kreis, alle klatschen gemeinsam; 0 = jeder für sich"""
    for _ in range(leute):
        _, l, s = person(); eigen = z.integers(38, 56)
        if takt: zeiten = np.arange(takt) * KREIS / takt + z.normal(0, 0.022) + z.normal(0, 0.014, takt)
        else: zeiten = (np.arange(eigen) + z.random()) * KREIS / eigen + z.normal(0, 0.012, eigen)
        for t in zeiten: klatscher(laut * z.uniform(0.6, 1), l, s, t % KREIS, spur)


def platz(spur, hall):
    """Weite der Tribüne: kurzer Nachhall, nichts Zischendes; alles im Kreis gerechnet, darum ohne Naht"""
    n = int(1.1 * SR); k = np.arange(n) / SR; aus = []
    f = np.fft.rfftfreq(N, 1 / SR); klang = 1 / np.sqrt(1 + (f / 3600) ** 6) * (1 / np.sqrt(1 + (140 / np.maximum(f, 1)) ** 4))
    for i in (0, 1):
        r = z.normal(0, 1, n) * np.exp(-k / 0.24); r *= np.clip(k / 0.012, 0, 1); r /= np.sqrt(np.sum(r ** 2)); r = np.pad(r, (0, N - n))
        S = np.fft.rfft(spur[i])
        aus.append(np.fft.irfft((S * (1 - hall) + S * np.fft.rfft(r) * hall) * klang, N))
    aus = np.array(aus); aus /= np.sqrt(np.mean(aus ** 2))
    return np.tanh(aus * 0.1 / 0.7) * 0.7                                   # etwa -20 dB, Spitzen weich begrenzt


def zieljubel():
    """Einmaliger Ausbruch, wenn der Sieger im Ziel ist: alle rufen fast zugleich los, dazu Pfiffe und schneller Beifall; klingt in 8 s aus"""
    a = np.zeros((2, N))
    for _ in range(64):                                                       # der gemeinsame Aufschrei
        f, l, s = person(); v = [('a', 'a'), ('u', 'a'), ('o', 'o'), ('i', 'a'), ('e', 'e')][z.integers(5)]
        legen(a, stimme(z.uniform(1.2, 2.6), f * z.uniform(1.4, 1.8), v[0], v[1], z.uniform(4, 9), True), 0.02 + abs(z.normal(0, 0.16)), l, s)
    for _ in range(110):                                                      # danach einzelne Freudenrufe, immer weniger
        f, l, s = person(); v = RUFE[z.integers(len(RUFE))]
        legen(a, stimme(z.uniform(0.4, 1.4), f * z.uniform(1.3, 1.75), v[0], v[1], z.uniform(4, 9), True), 0.7 + 5.2 * z.random() ** 1.5, l * 0.9, s)
    a /= np.sqrt(np.mean(a[:, :4 * SR] ** 2))
    for _ in range(9):                                                        # Pfiffe auf den Fingern
        d = z.uniform(0.35, 0.7); u = np.arange(int(d * SR)) / SR / d; f = z.uniform(1500, 2100) * (1 + 0.35 * np.sin(np.pi * u) ** 2)
        legen(a, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u) ** 0.5, z.uniform(0.4, 4.5), z.uniform(0.25, 0.5), z.uniform(0.1, 0.9))
    for _ in range(46):                                                       # schneller Beifall
        _, l, s = person(); t = z.uniform(0.1, 0.7); ende = z.uniform(4.5, 7)
        while t < ende: klatscher(1.5 * z.uniform(0.6, 1), l, s, t, a); t += z.normal(0.19, 0.015)
    t = np.arange(N) / SR
    a *= np.interp(t, [0, 0.05, 2.8, 5, 7.2, 12], [0.6, 1, 1, 0.6, 0.0, 0.0])
    a = platz(a, 0.4); a *= 0.14 / np.sqrt(np.mean(a[:, :3 * SR] ** 2)); a = np.tanh(a / 0.75) * 0.75
    return a * np.interp(t, [0, 0.01, 7.2, 8, 12], [0, 1, 1, 0, 0])


def schreiben(name, spur, einmal=False):
    kreis = spur[:, :8 * SR] if einmal else np.concatenate([spur, spur[:, :2 * SR]], axis=1)      # 14 s aus dem Kreis
    pcm = (np.clip(kreis.T, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '80k', '-map_metadata', '-1', os.path.join(ZIEL, name)], input=pcm, check=True)


def lesen(name):
    d = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ZIEL, name), '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(d, '<f4').reshape(-1, 2).T


def pruefen():
    gut = True
    def sag(was, ok, wert):
        nonlocal gut
        gut &= bool(ok); print(('ok     ' if ok else 'FEHLER ') + was + '  (' + wert + ')')
    alt = sosfilt(butter(1, [500, 1600], 'band', fs=SR, output='sos'), z.normal(0, 1, N))       # so ungefähr klang der alte Jubel
    def zackig(x):                                                            # 1 = reines Rauschen, klein = Stimmen mit Tonhöhe
        S = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, 2048)[::1024] * np.hanning(2048))) ** 2; f = np.fft.rfftfreq(2048, 1 / SR); S = S[:, (f > 200) & (f < 2500)] + 1e-12
        return float(np.median(np.exp(np.log(S).mean(1)) / S.mean(1)))
    for name in ('publikum.mp3', 'jubel.mp3'):
        x = lesen(name); m = x.mean(0); P = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); teil = lambda a, b: P[(f >= a) & (f < b)].sum() / P.sum()
        print('---', name, os.path.getsize(os.path.join(ZIEL, name)) // 1024, 'KB, %.2f s' % (x.shape[1] / SR))
        sag('lang genug für die Schleife 1 s bis 13 s', x.shape[1] / SR > 13.2, '%.2f s' % (x.shape[1] / SR))
        sag('Stimmbereich 200 bis 2500 Hz überwiegt', teil(200, 2500) > 0.8, '%.0f %%' % (100 * teil(200, 2500)))
        sag('kaum Zischen über 4000 Hz', teil(4000, 16000) < 0.02, '%.2f %%' % (100 * teil(4000, 16000)))
        sag('Stimmen mit Tonhöhe statt Rauschen', zackig(m) < 0.75 * zackig(alt), '%.2f, altes Geräusch %.2f' % (zackig(m), zackig(alt)))
        sag('nicht übersteuert', np.abs(x).max() < 0.98, 'Spitze %.2f' % np.abs(x).max())
        a, b, n = SR, 13 * SR, 400                                            # Naht: Sprung im Vergleich zu gewöhnlichen Schritten
        d = np.abs(np.diff(m)); sprung = abs(m[b] - m[a]); sag('Naht der Schleife ohne Sprung', sprung <= np.percentile(d, 99), '%.4f, üblich bis %.4f' % (sprung, np.percentile(d, 99)))
        gleich = np.corrcoef(m[a - n:a + n], m[b - n:b + n])[0, 1]; sag('vor und nach der Naht derselbe Klang', gleich > 0.95, '%.3f' % gleich)
        d2 = np.abs(np.diff(m, 2)); sag('keine Knackser', d2.max() < 14 * np.sqrt(np.mean(d2 ** 2)), 'größter Knick %.1f-fach' % (d2.max() / np.sqrt(np.mean(d2 ** 2))))
        e = np.sqrt(np.convolve(m[a:b] ** 2, np.ones(SR // 5) / (SR // 5), 'valid')); sag('gleichmäßig genug, keine Löcher', e.min() > 0.4 * e.mean() and e.max() < 2 * e.mean(), '%.2f bis %.2f' % (e.min() / e.mean(), e.max() / e.mean()))
        h = np.sqrt((m[a:b][:(b - a) // 640 * 640].reshape(-1, 640) ** 2).mean(1)); h -= h.mean(); k = np.array([np.corrcoef(h, np.roll(h, i))[0, 1] for i in range(50, 301)])
        sag('innerhalb der 12 s wiederholt sich nichts hörbar', k.max() < 0.6, 'höchste Ähnlichkeit %.2f' % k.max())
    x = lesen('zieljubel.mp3'); m = x.mean(0); P = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); teil = lambda a, b: P[(f >= a) & (f < b)].sum() / P.sum()
    laut = lambda a, b: np.sqrt(np.mean(m[int(a * SR):int(b * SR)] ** 2)); jub = lesen('jubel.mp3').mean(0)
    print('--- zieljubel.mp3', os.path.getsize(os.path.join(ZIEL, 'zieljubel.mp3')) // 1024, 'KB, %.2f s' % (len(m) / SR))
    sag('bricht sofort los', laut(0.25, 0.75) > 0.6 * laut(1, 2.5), '%.2f' % (laut(0.25, 0.75) / laut(1, 2.5)))
    sag('klingt von selbst aus', laut(7.7, 7.95) < 0.05 * laut(1, 2.5), '%.3f' % (laut(7.7, 7.95) / laut(1, 2.5)))
    sag('Stimmen mit Tonhöhe, kaum Zischen', zackig(m[:4 * SR]) < 0.75 * zackig(alt) and teil(4000, 16000) < 0.03 and teil(200, 2500) > 0.8, '%.2f, über 4000 Hz %.2f %%' % (zackig(m[:4 * SR]), 100 * teil(4000, 16000)))
    misch = 0.9 * x[:, :3 * SR] + 0.54 * lesen('jubel.mp3')[:, SR:4 * SR]                          # im Spiel zusammen mit dem Jubel der Zielgeraden
    sag('deutlich lauter als der Jubel davor', 0.9 * laut(0.4, 2.5) > 1.5 * 0.48 * np.sqrt(np.mean(jub ** 2)), '%.1f-fach' % (0.9 * laut(0.4, 2.5) / (0.48 * np.sqrt(np.mean(jub ** 2)))))
    sag('zusammen nicht übersteuert', np.abs(misch).max() < 0.98, 'Spitze %.2f' % np.abs(misch).max())
    print('GESAMT: ' + ('OK' if gut else 'FEHLER')); return gut


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if sys.argv[1:] == ['ziel']: schreiben('zieljubel.mp3', zieljubel(), True)          # nur den Jubel im Ziel neu erzeugen
    elif sys.argv[1:] != ['pruefen']:
        a = np.zeros((2, N)); gemurmel(a, 26); a /= np.sqrt(np.mean(a ** 2)); r = np.zeros((2, N)); rufen(r, 7, (1.2, 4)); a += 0.75 * r / np.sqrt(np.mean(r ** 2))
        klatschen(a, 18, 2.2, 26); schreiben('publikum.mp3', platz(a, 0.45))
        a = np.zeros((2, N)); rufen(a, 46, (0.1, 0.9)); a /= np.sqrt(np.mean(a ** 2)); klatschen(a, 26, 1.3, 0); klatschen(a, 14, 1.6, 26); schreiben('jubel.mp3', platz(a, 0.42)); schreiben('zieljubel.mp3', zieljubel(), True)
    sys.exit(0 if pruefen() else 1)
