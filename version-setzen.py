# Eigene Versionsnummer je Spiel (und eine für die Startseite), damit mehrere Sitzungen
# gleichzeitig an verschiedenen Spielen arbeiten und veröffentlichen können.
#
# Aufruf:  python version-setzen.py rennen 6.1   (Spiel "rennen" auf 6.1)
#          python version-setzen.py start 6.1    (Startseite und ihre eigenen Dateien)
#          python version-setzen.py              (nur prüfen, ändert nichts)
#
# Wo die Nummer steht:
#  - spiele/<spiel>/version.txt  (bzw. version.txt im Hauptordner für die Startseite)
#  - alle ?v=-Anhängsel an Links der eigenen Dateien und der Text "Version X" dort
#  - auf der Startseite die Kachel des Spiels (…/spiele/<spiel>/?v=X), sonst nichts anderes
# Eine Veröffentlichung ändert so nur den Ordner des Spiels und dessen Kachel-Zeile.
# Links aus einem Spiel (auch zu ../../index.html) tragen die Nummer des Spiels.
import sys as _s
_s.stdout.reconfigure(encoding="utf-8") if hasattr(_s.stdout,"reconfigure") else None
import os, re, sys, pathlib, posixpath

wurzel = pathlib.Path(__file__).resolve().parent
SPIELE = sorted(p.name for p in (wurzel / 'spiele').iterdir() if p.is_dir())
NUM = r'\d+(?:\.\d+)*'
AUSLASSEN = {'.git', '.claude', 'werkzeuge', 'tools', 'node_modules'}
attr = re.compile(r'''(\b(?:href|src)=")([^"#]*)(")''')
anhang = re.compile(r'''([^"'\s()]*)\?v=(\d+(?:\.\d+)*)''')
extern = re.compile(r'(https?:|data:|mailto:|javascript:|//)')


def bereich(p):
    teile = p.relative_to(wurzel).parts
    if len(teile) > 2 and teile[0] == 'spiele':
        return teile[1]
    return 'start'


def versionsdatei(b):
    return (wurzel / 'version.txt') if b == 'start' else wurzel / 'spiele' / b / 'version.txt'


def lese_versionen():
    v = {}
    for b in ['start'] + SPIELE:
        f = versionsdatei(b)
        v[b] = f.read_text(encoding='utf-8').strip() if f.exists() else None
    return v


def dateien():
    for p in wurzel.rglob('*'):
        if p.suffix in ('.html', '.js') and p.name != 'sw.js' and p.is_file() \
                and not any(t in AUSLASSEN for t in p.relative_to(wurzel).parts):
            yield p


def ziel_bereich(p, ziel):
    """Welche Nummer gilt für einen Link? Aus einem Spiel: die des Spiels.
    Von der Startseite aus: die des Spiels, auf das der Link zeigt, sonst die der Startseite."""
    b = bereich(p)
    if b != 'start':
        return b
    rel = posixpath.normpath(posixpath.join(posixpath.dirname(p.relative_to(wurzel).as_posix()), ziel))
    teile = rel.split('/')
    if len(teile) >= 2 and teile[0] == 'spiele' and teile[1] in SPIELE:
        return teile[1]
    return 'start'


def main():
    args = sys.argv[1:]
    ver = lese_versionen()
    ziel_b = neu = None
    if args:
        if len(args) != 2:
            sys.exit('Aufruf: python version-setzen.py <spiel|start> X.Y   (ohne Angaben: nur prüfen)')
        ziel_b, neu = args
        if ziel_b not in ['start'] + SPIELE:
            sys.exit('Unbekanntes Spiel: %s (möglich: start, %s)' % (ziel_b, ', '.join(SPIELE)))
        if not re.fullmatch(NUM, neu):
            sys.exit('Ungültige Version: ' + neu)
        ver[ziel_b] = neu
        versionsdatei(ziel_b).write_text(neu + '\n', encoding='utf-8')

    fehler = []

    def ersetze_anhang(p, text):
        def f(m):
            soll = ver[ziel_bereich(p, m.group(1))]
            if neu and ziel_bereich(p, m.group(1)) == ziel_b:
                return m.group(1) + '?v=' + soll
            return m.group(0)
        return anhang.sub(f, text)

    for p in dateien():
        b = bereich(p)
        text = alt = p.read_bytes().decode('utf-8')
        rel = p.relative_to(wurzel).as_posix()
        if neu:
            if b == ziel_b or (b == 'start' and ziel_b != 'start'):   # auch zuzweit/ verlinkt Spiele
                text = ersetze_anhang(p, text)
                if b == ziel_b:
                    text = re.sub(r'Version ' + NUM, 'Version ' + neu, text)
                if p.suffix == '.html':
                    def anh(m):
                        z = m.group(2)
                        if not z or extern.match(z) or '?v=' in z:
                            return m.group(0)
                        if ziel_bereich(p, z) != ziel_b:
                            return m.group(0)
                        return m.group(1) + z + '?v=' + ver[ziel_b] + m.group(3)
                    text = attr.sub(anh, text)
            if text != alt:
                p.write_bytes(text.encode('utf-8'))
        # Prüfung
        for m in anhang.finditer(text):
            soll = ver[ziel_bereich(p, m.group(1))]
            if soll and m.group(2) != soll:
                fehler.append('%s: Version %s statt %s bei %s' % (rel, m.group(2), soll, m.group(1) or '?'))
        for m in re.finditer(r'Version (' + NUM + ')', text):
            if ver[b] and m.group(1) != ver[b]:
                fehler.append('%s: "Version %s" statt %s' % (rel, m.group(1), ver[b]))
        if p.suffix == '.html':
            for m in attr.finditer(text):
                z = m.group(2)
                if z and not extern.match(z) and '?v=' not in z:
                    fehler.append('%s: Link ohne ?v=: %s' % (rel, z))
        for m in re.finditer(r'''['"](?!https?:)[^'"]*\.html(?!\?v=)['"]''', text):
            fehler.append('%s: .html-Link ohne ?v=: %s' % (rel, m.group(0)))

    for b, v in ver.items():
        if not v:
            fehler.append('%s: version.txt fehlt' % ('spiele/' + b if b != 'start' else 'Hauptordner'))

    if fehler:
        print('\n'.join(fehler))
        sys.exit(1)
    print('OK, ' + ', '.join('%s %s' % (b, v) for b, v in ver.items()))


main()
