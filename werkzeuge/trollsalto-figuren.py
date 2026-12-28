# Baut die beiden Trolle aus Rechenformeln (keine fremden Vorlagen) und schreibt spiele/trollsalto/troll-a.bin, troll-b.bin
# und masse.json (Schwerpunkt, Trägheit). Aufruf: python werkzeuge/trollsalto-figuren.py [a|b]
import json, pathlib, sys
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
ZIEL = pathlib.Path(__file__).resolve().parent.parent / 'spiele/trollsalto'
H = 0.0162
LO = np.array([-1.0, -1.14, -0.84]); HI = np.array([1.0, 1.24, 0.80])
N = np.ceil((HI - LO) / H).astype(int) + 1
X, Y, Z = np.meshgrid(*[LO[i] + H * np.arange(N[i], dtype=np.float32) for i in range(3)], indexing='ij')
X = X.astype(np.float32); Y = Y.astype(np.float32); Z = Z.astype(np.float32); AX = np.abs(X)
rng = np.random.default_rng(7)

def rauschfeld(zellen):
    f = gaussian_filter(rng.standard_normal((48, 48, 48)).astype(np.float32), 0.8, mode='wrap'); f /= f.std()
    return lambda x, y, z: map_coordinates(f, [np.asarray(x) * zellen % 48, np.asarray(y) * zellen % 48, np.asarray(z) * zellen % 48], order=1, mode='grid-wrap')
R1, R2, R3 = rauschfeld(5), rauschfeld(12), rauschfeld(28)
n1, n2, n3 = R1(X, Y, Z), R2(X, Y, Z), R3(X, Y, Z)

def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def kugel(c, r, x=None): x = X if x is None else x; return np.sqrt((x - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) - r
def ei(c, r, x=None):
    x = X if x is None else x
    a, b, d = (x - c[0]), (Y - c[1]), (Z - c[2])
    k0 = np.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); k1 = np.sqrt((a / r[0] ** 2) ** 2 + (b / r[1] ** 2) ** 2 + (d / r[2] ** 2) ** 2) + 1e-6
    return k0 * (k0 - 1) / k1
def stab(a, b, ra, rb, x=None):              # Stab mit zwei Radien
    x = X if x is None else x; a = np.array(a, float); b = np.array(b, float); v = b - a
    t = np.clip(((x - a[0]) * v[0] + (Y - a[1]) * v[1] + (Z - a[2]) * v[2]) / (v @ v), 0, 1)
    return np.sqrt((x - a[0] - t * v[0]) ** 2 + (Y - a[1] - t * v[1]) ** 2 + (Z - a[2] - t * v[2]) ** 2) - (ra + (rb - ra) * t)
def kette(pkt, rad, x=None, k=0.02):
    d = None
    for i in range(len(pkt) - 1):
        s = stab(pkt[i], pkt[i + 1], rad[i], rad[i + 1], x); d = s if d is None else smin(d, s, k)
    return d
def kasten(c, h, r):
    q = [np.abs(X - c[0]) - h[0] + r, np.abs(Y - c[1]) - h[1] + r, np.abs(Z - c[2]) - h[2] + r]
    return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

def troll(art):
    B = art == 'b'; T = {}
    # Rumpf
    rumpf = smin(ei((0, -0.10, 0.12), (0.50, 0.43, 0.46)), ei((0, 0.24, -0.02), (0.43, 0.34, 0.33)), 0.16)
    haut = smin(rumpf, ei((0, 0.40, 0.02), (0.30, 0.2, 0.26)), 0.1)
    # Kopf
    K = smin(ei((0, 0.72, 0.03), (0.36, 0.31, 0.33)), ei((0, 0.54, 0.11), (0.35, 0.20, 0.29)), 0.09)
    K = smin(K, stab((0.0, 0.775, 0.345), (0.25, 0.80, 0.25), 0.055, 0.062, AX), 0.05)      # Brauenwulst
    K = smin(K, ei((0.215, 0.575, 0.27), (0.125, 0.10, 0.10), AX), 0.05)                      # Wangen
    K = smax(K, -kugel((0.135, 0.705, 0.375), 0.088, AX), 0.035)                             # Augenhöhlen
    K = smin(K, stab((0.15, 0.625, 0.325), (0.235, 0.645, 0.28), 0.022, 0.018, AX), 0.03)  # Tränensack
    nase = smin(stab((0, 0.74, 0.32), (0, 0.63, 0.47), 0.055, 0.10), ei((0, 0.60, 0.50), (0.145, 0.13, 0.13)), 0.05)
    nase = smin(nase, ei((0.115, 0.575, 0.44), (0.07, 0.06, 0.075), AX), 0.035)
    nase = smax(nase, -ei((0.062, 0.495, 0.505), (0.030, 0.045, 0.035), AX), 0.02)
    K = smin(K, nase, 0.035)
    mundY = 0.418 + 1.9 * AX ** 2                                                      # breites Grinsen
    spalt = np.maximum(np.abs(Y - mundY) - 0.024 * np.clip(1.15 - (AX / 0.26) ** 2, 0, 1), AX - 0.25)
    K = smin(K, stab((0, 0.366, 0.365), (0.17, 0.425, 0.30), 0.034, 0.02, AX), 0.03)     # Unterlippe
    K = smax(K, -np.maximum(spalt, -(Z - 0.22)), 0.018)
    K = smin(K, ei((0, 0.325, 0.27), (0.13, 0.085, 0.10)), 0.05)                               # Kinn
    for w in ((0.10, 0.66, 0.585, .018), (-0.245, 0.60, 0.352, .024), (0.20, 0.39, 0.315, .02), (-0.16, 0.875, 0.30, .022)): K = smin(K, kugel(w[:3], w[3]), 0.012)
    ohrw = 0.35 * (AX - 0.33)
    ohr = ei((0.50, 0.70 + (0.03 if B else 0), -0.02), (0.235, 0.135, 0.055), AX) ; ohr = smin(ohr, stab((0.36, 0.70, 0), (0.705, 0.795, -0.045), 0.06, 0.022, AX), 0.05)
    ohr = smax(ohr, -ei((0.49, 0.705, 0.052), (0.17, 0.085, 0.048), AX), 0.025)
    ohr = np.where((X > 0) == B, smax(ohr, -kugel((0.575, 0.86, -0.03), 0.055, AX), 0.015), ohr)   # Kerbe im Ohr
    K = smin(K, ohr, 0.045)
    haut = smin(haut, K, 0.05)
    # Arme, Hände
    arm = kette([(0.36, 0.30, 0.0), (0.585, 0.12, -0.02), (0.68, 0.16, 0.20)], [0.125, 0.092, 0.075], AX, 0.05)
    hand = ei((0.705, 0.185, 0.275), (0.075, 0.085, 0.085), AX)
    for (a, b, c) in (((0.70, 0.225, 0.33), (0.685, 0.285, 0.405), (0.655, 0.325, 0.42)), ((0.735, 0.19, 0.345), (0.735, 0.225, 0.435), (0.71, 0.265, 0.465)), ((0.745, 0.145, 0.335), (0.755, 0.15, 0.425), (0.73, 0.185, 0.465))):
        hand = smin(hand, kette([a, b, c], [0.034, 0.033, 0.025], AX, 0.012), 0.018)
    hand = smin(hand, kette([(0.655, 0.205, 0.27), (0.60, 0.265, 0.31), (0.60, 0.315, 0.335)], [0.036, 0.032, 0.026], AX, 0.012), 0.02)
    arm = smin(arm, hand, 0.03); haut = smin(haut, arm, 0.05)
    # Füße mit Zehen
    fuss = smin(ei((0.335, -0.90, 0.09), (0.165, 0.115, 0.29), AX), kugel((0.33, -0.90, -0.19), 0.122, AX), 0.06)
    fuss = smin(fuss, stab((0.28, -0.62, -0.03), (0.32, -0.86, -0.05), 0.13, 0.115, AX), 0.08)
    zehen = ((0.225, 0.37, 0.068), (0.32, 0.385, 0.056), (0.408, 0.355, 0.050), (0.475, 0.30, 0.045))
    for zx, zz, zr in zehen: fuss = smin(fuss, ei((zx, -1.015 + zr, zz), (zr, zr * 0.95, zr * 1.25), AX), 0.018)
    fuss = smax(fuss, -(Y + 1.02), 0.03); haut = smin(haut, fuss, 0.04)
    haut = smax(haut, -ei((0, -0.13, 0.60), (0.028, 0.036, 0.05)), 0.03)                       # Nabel
    haut = haut + 0.006 * n1 + 0.0035 * np.abs(n2) + 0.0012 * n3
    T['haut'] = haut
    # Hose
    hose = smin(ei((0, -0.40, 0.0), (0.455, 0.27, 0.42)), stab((0.24, -0.45, 0.0), (0.285, -0.70, -0.02), 0.22, 0.175, AX), 0.09)
    hose = smin(hose, smax(rumpf - 0.022, Y + 0.31, 0.02), 0.03)
    falten = 0.010 * np.sin(38 * (Y + 0.25 * AX) + 2.5 * n1) * np.clip((-0.42 - Y) * 4, 0, 1)
    saum = -0.755 + 0.018 * np.sin(23 * np.arctan2(Z + .02, AX - .285)) + 0.012 * n2
    hose = smax(hose + falten + 0.004 * n1, saum - Y, 0.015); hose = smax(hose, Y + 0.285, 0.02)
    T['hose'] = hose
    flick = smax(hose - 0.012, np.maximum(np.abs(X - (-0.27)) - 0.095, np.maximum(np.abs(Y + 0.60) - 0.085, -(Z - 0.03))), 0.012); T['flicken'] = flick
    # Weste, vorne offen
    offen = 0.12 + 0.30 * np.clip(0.42 - Y, 0, 1) ** 0.8
    weste = rumpf - 0.032 + 0.005 * n1 + 0.0025 * np.sin(20 * Y + 3 * n1)
    weste = smin(weste, smax(stab((0.34, 0.31, 0.0), (0.44, 0.23, -0.01), 0.155, 0.155, AX), AX - 0.45 - 0.012 * n2, 0.02), 0.03)
    weste = smax(weste, -np.maximum(AX - offen, -Z), 0.018); weste = smax(weste, Y - 0.40, 0.02); weste = smax(weste, -0.27 - 0.03 * np.sin(17 * np.arctan2(X, Z)) * .6 - Y, 0.015)
    weste = np.maximum(weste, -(rumpf - 0.004)); T['weste'] = weste
    # Seil als Gürtel
    rr = ei((0, -0.30, 0.09), (0.492, 1.2, 0.452)); win = np.arctan2(X, Z - 0.09)
    seil = np.sqrt((rr * 1.0) ** 2 + (Y + 0.30) ** 2) - 0.034 - 0.007 * np.sin(46 * win + 95 * (Y + 0.30)); 
    seil = np.minimum(seil, kette([(0.05, -0.31, 0.555), (0.09, -0.43, 0.545), (0.075, -0.53, 0.50)], [0.022, 0.019, 0.026]) - 0.004 * np.sin(110 * Y)); seil = np.minimum(seil, kugel((0.05, -0.305, 0.555), 0.047)); T['seil'] = seil
    # Rucksack mit Deckel, Schnalle, Schlafrolle, Trägern
    pack = kasten((0, -0.02, -0.47), (0.27, 0.32, 0.155), 0.08) + 0.006 * n1; pack = np.minimum(pack, kasten((0, -0.17, -0.605), (0.15, 0.10, 0.05), 0.035))
    T['pack'] = pack
    deckel = kasten((0, 0.17, -0.49), (0.285, 0.14, 0.165), 0.07) + 0.004 * n1; deckel = smax(deckel, -(pack - 0.004), 0.004); T['deckel'] = np.minimum(deckel, np.minimum(kasten((0.13, 0.02, -0.635), (0.022, 0.13, 0.016), 0.01), kasten((-0.13, 0.02, -0.635), (0.022, 0.13, 0.016), 0.01)))
    T['schnalle'] = np.minimum(*[np.maximum(kasten((s, 0.0, -0.652), (0.036, 0.034, 0.012), 0.01), -kasten((s, 0.0, -0.66), (0.02, 0.018, 0.05), 0.004)) for s in (0.13, -0.13)])
    spir = np.sqrt((Y - 0.405) ** 2 + (Z + 0.47) ** 2); rolle = np.maximum(spir - 0.118, AX - 0.31) ; rolle = smax(spir - 0.118 - 0.004 * n2, AX - 0.31 + 0.010 * np.sin(spir * 190 + np.arctan2(Y - .405, Z + .47)), 0.02); T['rolle'] = rolle
    T['riemen'] = np.minimum(np.maximum(spir - 0.128, np.abs(AX - 0.17) - 0.022), np.maximum(np.maximum(rumpf - 0.058, -(rumpf - 0.02)), np.maximum(np.abs(AX - 0.285 + 0.05 * np.clip(Z, -1, 1)) - 0.036, np.maximum(Y - 0.6, -0.08 - Y))))
    # Schwanz
    schw = kette([(0.0, -0.42, -0.36), (0.09, -0.56, -0.43), (0.22, -0.60, -0.40), (0.34, -0.53, -0.38)], [0.05, 0.038, 0.032, 0.03]); T['haut'] = smin(T['haut'], schw, 0.03)
    quaste = ei((0.385, -0.47, -0.36), (0.065, 0.095, 0.06)) + 0.013 * np.sin(60 * X + 40 * Z + 6 * n1)
    # Haare: Moos und Zotteln (a), graue Mähne mit Pilz (b)
    str_ = np.sin(70 * np.arctan2(X, -(Z - 0.05)) + 3.0 * n1)
    if not B:
        haar = ei((0, 0.80, -0.05), (0.365, 0.265, 0.315)); haar = smax(haar, -(Y - 0.70 + 0.9 * np.clip(Z + 0.02, 0, 1) * -1.0 + 0.16 * np.clip(-Z, 0, 0.4) * 2), 0.03); haar = smax(haar, Z - 0.17 - 0.03 * n2, 0.03)
        haar = haar - 0.016 * n2 - 0.010 * n3 - 0.01
        haar = smin(haar, stab((0, 0.96, -0.18), (0, 1.045, -0.31), 0.10, 0.065), 0.05)
    else:
        haar = ei((0, 0.79, -0.06), (0.375, 0.25, 0.325)); haar = smax(haar, 0.60 - Y - 0.25 * np.clip(-Z, 0, 1) * 0.6, 0.03); haar = smax(haar, Z - 0.13 + 0.25 * AX, 0.03)
        haar = smin(haar, kugel((0, 1.02, -0.31), 0.105), 0.05)
        haar = haar + 0.013 * str_ - 0.006
        for s in (1, -1):                                                             # geflochtener Bart
            pass
        bart = kette([(0.075, 0.315, 0.335), (0.10, 0.20, 0.455), (0.105, 0.08, 0.565)], [0.06, 0.052, 0.022], AX); haar = np.minimum(haar, bart + 0.011 * np.sin(62 * Y + 3 * np.sign(X - 0.1) * AX * 20))
    brau = stab((0.055, 0.815, 0.392), (0.255, 0.86 if not B else 0.845, 0.30), 0.026, 0.020, AX) + 0.009 * np.sin(95 * AX + 60 * Y)
    T['haar'] = np.minimum(haar, np.minimum(quaste, brau))
    # Hörner, Hauer, Nägel
    horn = kette([(0.20, 0.90, 0.17), (0.31, 0.99, 0.21), (0.375, 1.075, 0.25)], [0.066, 0.05, 0.030], AX) + 0.004 * np.sin(120 * Y)
    horn = np.minimum(horn, kette([(0.125, 0.435, 0.345), (0.14, 0.485, 0.372), (0.133, 0.525, 0.372)], [0.024, 0.02, 0.009], AX))
    for zx, zz, zr in zehen: horn = np.minimum(horn, ei((zx, -1.0 + zr * 1.45, zz + zr * 0.72), (zr * 0.62, zr * 0.42, zr * 0.6), AX))
    T['horn'] = horn
    # Pilze und Blatt
    hut = lambda c, r: np.maximum(ei(c, (r, r * 0.72, r)), c[1] - 0.012 - Y)
    if not B:
        T['pilz'] = np.minimum(hut((-0.20, 0.285 + 0.21, -0.235 - .02), 0.075), hut((-0.285, 0.47, -0.16), 0.05)); T['stiel'] = np.minimum(stab((-0.18, 0.40, -0.25), (-0.20, 0.50, -0.255), 0.022, 0.018), stab((-0.27, 0.38, -0.16), (-0.285, 0.47, -0.16), 0.016, 0.013))
    else:
        T['pilz'] = np.minimum(hut((0.19, 0.985, -0.10), 0.075), hut((0.27, 0.93, -0.15), 0.052)); T['stiel'] = np.minimum(stab((0.16, 0.90, -0.10), (0.19, 0.99, -0.10), 0.022, 0.018), stab((0.25, 0.86, -0.15), (0.27, 0.93, -0.15), 0.016, 0.013))
    return T

FARBEN = {
 'a': dict(haut=(0.45, 0.47, 0.33), haut2=(0.58, 0.42, 0.29), hose=(0.43, 0.27, 0.18), flicken=(0.62, 0.47, 0.20), weste=(0.31, 0.21, 0.13), seil=(0.66, 0.53, 0.32), pack=(0.42, 0.29, 0.17), deckel=(0.51, 0.34, 0.19), schnalle=(0.78, 0.62, 0.30), rolle=(0.30, 0.37, 0.40), riemen=(0.20, 0.12, 0.07), haar=(0.24, 0.29, 0.12), horn=(0.72, 0.64, 0.47), pilz=(0.66, 0.16, 0.08), stiel=(0.86, 0.80, 0.66)),
 'b': dict(haut=(0.55, 0.40, 0.30), haut2=(0.68, 0.36, 0.28), hose=(0.22, 0.31, 0.37), flicken=(0.52, 0.22, 0.14), weste=(0.33, 0.27, 0.13), seil=(0.60, 0.49, 0.32), pack=(0.24, 0.19, 0.14), deckel=(0.32, 0.24, 0.17), schnalle=(0.62, 0.62, 0.60), rolle=(0.55, 0.24, 0.13), riemen=(0.15, 0.10, 0.07), haar=(0.58, 0.55, 0.49), horn=(0.50, 0.42, 0.33), pilz=(0.72, 0.47, 0.17), stiel=(0.84, 0.77, 0.62)),
}

def netz(d):                                                       # Oberfläche aus dem Abstandsfeld (surface nets)
    s = d < 0; nx, ny, nz = d.shape
    ecken = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    zahl = sum(s[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k].astype(np.int8) for i, j, k in ecken)
    zellen = np.argwhere((zahl > 0) & (zahl < 8)); nr = -np.ones((nx - 1, ny - 1, nz - 1), np.int64); nr[tuple(zellen.T)] = np.arange(len(zellen))
    summe = np.zeros((len(zellen), 3)); anz = np.zeros(len(zellen))
    wert = {e: d[zellen[:, 0] + e[0], zellen[:, 1] + e[1], zellen[:, 2] + e[2]] for e in ecken}
    for a in ecken:
        for ax in range(3):
            if a[ax]: continue
            b = list(a); b[ax] = 1; b = tuple(b); va, vb = wert[a], wert[b]; m = (va < 0) != (vb < 0); t = va[m] / (va[m] - vb[m])
            p = np.tile(np.array(a, float), (m.sum(), 1)); p[:, ax] = t; summe[m] += p; anz[m] += 1
    P = LO + H * (zellen + summe / anz[:, None]); F = []
    for ax in range(3):
        u, v = [(1, 2), (2, 0), (0, 1)][ax]; sl = [slice(1, -1)] * 3; sl[ax] = slice(0, -1); sl2 = list(sl); sl2[ax] = slice(1, None)
        A = s[tuple(sl)]; C = s[tuple(sl2)]
        for vor, m in ((True, A & ~C), (False, ~A & C)):
            q = np.argwhere(m); off = np.ones(3, int); off[ax] = 0; q = q + off
            eu = np.zeros(3, int); eu[u] = 1; ev = np.zeros(3, int); ev[v] = 1
            q = q[(q[:, 0] < nx - 1) & (q[:, 1] < ny - 1) & (q[:, 2] < nz - 1)]
            a, b, c, e = [nr[tuple((q - o).T)] for o in (eu + ev, ev, 0 * eu, eu)]
            F.append(np.stack([a, b, c, a, c, e], 1) if vor else np.stack([a, c, b, a, e, c], 1))
    return P, np.concatenate(F).reshape(-1, 3)

masse = {}
for art in (sys.argv[1:] or ('a', 'b')):
    T = troll(art); namen = list(T); D = np.stack([T[n] for n in namen]); d = D.min(0)
    P, F = netz(d); g = ((P - LO) / H).T; tast = lambda f, q: map_coordinates(f, ((q - LO) / H).T, order=1, mode='nearest')
    e = H * 0.9; nn = np.stack([tast(d, P + v) - tast(d, P - v) for v in np.eye(3) * e], 1); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9
    ao = np.ones(len(P))
    for w, h in ((0.55, 0.05), (0.40, 0.12), (0.30, 0.26)): ao -= w * np.clip(1 - tast(d, P + nn * h) / h, 0, 1) * 0.62
    ao = np.clip(ao, 0.16, 1)
    werte = np.stack([map_coordinates(D[i], g, order=1) for i in range(len(namen))]); beste = werte.argmin(0)
    C = np.array([FARBEN[art][n] for n in namen])[beste]; x, y, z = P.T; ax = np.abs(x); f1, f2, f3 = R1(x, y, z), R2(x, y, z), R3(x, y, z)
    hell = 1 + 0.07 * f1 + 0.07 * f2 + 0.06 * f3; ist = lambda n: beste == namen.index(n)
    mix = lambda C, m, farbe, st: np.where(m[:, None], C * (1 - st[:, None]) + np.array(farbe) * st[:, None], C)
    h = ist('haut'); rot = np.exp(-((ax * 0.8) ** 2 + (y - 0.60) ** 2 + (z - 0.52) ** 2) / 0.022) + 0.7 * np.exp(-((ax - 0.72) ** 2 + (y - .2) ** 2 + (z - .40) ** 2) / 0.012) + 0.7 * np.exp(-((ax - 0.55) ** 2 / 0.02 + (y - .72) ** 2 / 0.008)) + 0.6 * np.exp(-((ax - .22) ** 2 + (y - .58) ** 2 + (z - .34) ** 2) / .012) + 0.4 * np.exp(-((y + 1.0) ** 2) / .01 - (z - .38) ** 2 / .01)
    C = mix(C, h, FARBEN[art]['haut2'], np.clip(rot, 0, 0.85)); C = mix(C, h & (f1 * 0.6 + f2 * 0.5 > 0.95), np.array(FARBEN[art]['haut']) * 0.62, np.full(len(P), 0.55))
    C = mix(C, h & (z > 0.10) & (z < 0.62) & (ax < 0.36) & (y < 0.33) & (y > -0.3), np.array(FARBEN[art]['haut']) * 1.32 + 0.03, np.full(len(P), 0.5) * np.clip((z - .1) * 5, 0, 1))
    mund = h & (np.abs(y - (0.418 + 1.9 * ax ** 2)) < 0.034) & (ax < 0.26) & (z > 0.2) & (z < 0.42) & (ao < 0.72); C = mix(C, mund, (0.16, 0.05, 0.04), np.full(len(P), 0.85))
    rand = ist('weste') & ((np.abs(ax - (0.12 + 0.30 * np.clip(0.42 - y, 0, 1) ** 0.8)) < 0.035) & (z > 0)); C = mix(C, rand, (0.66, 0.55, 0.36), np.full(len(P), 0.75))
    if art == 'a':
        m = ist('haar') & (y > 0.6); C = mix(C, m, (0.42, 0.47, 0.13), np.clip(0.35 + 0.4 * f2, 0, 0.9))
        m = ist('weste') | ist('deckel') | ist('rolle'); C = mix(C, m & (nn[:, 1] > 0.45) & (f1 + 0.6 * f2 > 0.2), (0.28, 0.35, 0.10), np.full(len(P), 0.7))
    st = ist('rolle'); C = mix(C, st & (np.abs(np.abs(ax - 0.05) - 0.055) < 0.014), (0.75, 0.66, 0.48), np.full(len(P), 0.8))
    r = ist('hose'); C = np.where((r & (np.sin(75 * x) > 0.86))[:, None], C * 1.35, C)
    p = ist('pilz'); C = mix(C, p & (f3 + 0.8 * f2 > 1.0), (0.93, 0.88, 0.76), np.full(len(P), 0.9))
    C = mix(C, h & (y < -0.93), np.array((0.20, 0.15, 0.10)), np.clip((-0.93 - y) * 9, 0, 0.6))
    C = np.clip(C * hell[:, None], 0, 1)
    if art == 'a':
        voll = (d < 0); gew = np.ones_like(d); gew[(Y < -0.72)] = 1.5; w = voll * gew; m = w.sum(); sp = np.array([(w * q).sum() / m for q in (X, Y, Z)]); sp[0] = 0
        dx, dy, dz = X - sp[0], Y - sp[1], Z - sp[2]; J = [(w * (dy ** 2 + dz ** 2)).sum() / m, (w * (dx ** 2 + dz ** 2)).sum() / m, (w * (dx ** 2 + dy ** 2)).sum() / m, -(w * dy * dz).sum() / m]
        masse = dict(schwerpunkt=[round(float(q), 4) for q in sp], traegheit=[round(float(q), 5) for q in J])
    # Reihenfolge glätten, damit die Datei klein bleibt
    assert len(P) < 65536, len(P)
    glanz = np.array([{'schnalle': 0.25, 'horn': 0.38, 'pilz': 0.35, 'haut': 0.62, 'pack': 0.6, 'deckel': 0.55, 'riemen': 0.6}.get(n, 0.95) for n in namen])[beste]
    q = np.round((P + 1.3) / 2.6 * 65535).astype('<u2'); n8 = np.round(nn * 127).astype(np.int8)
    c8 = np.round(np.concatenate([C, ao[:, None]], 1) * 255).astype(np.uint8); g8 = np.round(glanz * 255).astype(np.uint8)
    with open(ZIEL / f'troll-{art}.bin', 'wb') as f:
        f.write(np.array([len(P), len(F) * 3], '<u4').tobytes()); f.write(q.tobytes()); f.write(F.astype('<u2').tobytes()); f.write(n8.tobytes()); f.write(c8.tobytes()); f.write(g8.tobytes())
    print(art, len(P), 'Punkte', len(F), 'Dreiecke', P.min(0).round(2), P.max(0).round(2))
if masse: print(json.dumps(masse)); (pathlib.Path(__file__).parent / 'trollsalto-masse.json').write_text(json.dumps(masse))
