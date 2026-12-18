# Setzt die Versionsnummer überall und hängt sie an alle Datei- und Seitenlinks (?v=...),
# damit das iPad nach jeder neuen Version alle geänderten Dateien neu lädt.
# Aufruf:  python version-setzen.py 0.9      (neue Version setzen)
#          python version-setzen.py          (nur prüfen, ändert nichts)
import re, sys, pathlib

wurzel = pathlib.Path(__file__).parent
neu = sys.argv[1] if len(sys.argv) > 1 else None
if neu and not re.fullmatch(r'\d+(\.\d+)*', neu):
    sys.exit('Ungültige Version: ' + neu)

dateien = [p for p in wurzel.rglob('*')
           if p.suffix in ('.html', '.js') and p.name != 'sw.js'
           and not any(t in p.parts for t in ('.git', '.claude'))]
fehler = []
attr = re.compile(r'''(\b(?:href|src)=")([^"#]*)(")''')

def anhaengen(m, v):
    ziel = m.group(2)
    if not ziel or re.match(r'(https?:|data:|mailto:|javascript:|//)', ziel):
        return m.group(0)
    ziel = re.sub(r'\?v=[\d.]+', '', ziel)
    return m.group(1) + ziel + '?v=' + v + m.group(3)

for p in dateien:
    text = p.read_bytes().decode('utf-8')
    alt = text
    if neu:
        text = re.sub(r'\?v=\d+(\.\d+)*', '?v=' + neu, text)
        text = re.sub(r'Version \d+(\.\d+)*', 'Version ' + neu, text)
        if p.suffix == '.html':
            text = attr.sub(lambda m: anhaengen(m, neu), text)
        if text != alt:
            p.write_bytes(text.encode('utf-8'))
    # Prüfung
    if p.suffix == '.html':
        for m in attr.finditer(text):
            z = m.group(2)
            if z and not re.match(r'(https?:|data:|mailto:|javascript:|//)', z) and '?v=' not in z:
                fehler.append('%s: Link ohne ?v=: %s' % (p.relative_to(wurzel), z))
    for m in re.finditer(r'''['"][^'"]*\.html(?!\?v=)['"]''', text):
        fehler.append('%s: .html-Link ohne ?v=: %s' % (p.relative_to(wurzel), m.group(0)))

versionen = set()
for p in dateien:
    versionen |= set(re.findall(r'\?v=(\d+(?:\.\d+)*)', p.read_text(encoding='utf-8')))
    versionen |= set(re.findall(r'Version (\d+(?:\.\d+)*)', p.read_text(encoding='utf-8')))
if len(versionen) > 1:
    fehler.append('Uneinheitliche Versionen: ' + ', '.join(sorted(versionen)))

if fehler:
    print('\n'.join(fehler)); sys.exit(1)
print('OK, Version ' + (', '.join(versionen) or '?'))
