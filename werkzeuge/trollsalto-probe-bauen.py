# Baut die private Probe aus dem Spielordner. Aufruf: python werkzeuge/trollsalto-probe-bauen.py <Zielordner>
import base64, pathlib, re, shutil, sys
W = pathlib.Path(__file__).resolve().parent.parent; Q = W / 'spiele/trollsalto'; Z = pathlib.Path(sys.argv[1]); Z.mkdir(parents=True, exist_ok=True)
for n in ('three.min.js', 'logik.js', 'wurf.js', 'klang.js', 'figur.js', 'szene.js', 'stil.css'): shutil.copy(Q / n, Z / n)
for a in 'ab': (Z / f'troll-{a}.js').write_text('// Figur als Text, damit die Probe-Seite sie laden kann\n(TS.ROH = TS.ROH || {}).%s = "%s";\n' % (a, base64.b64encode((Q / f'troll-{a}.bin').read_bytes()).decode()))
shutil.copy(W / 'css/zurueck.css', Z / 'zurueck.css'); s = (Q / 'spiel.js').read_text(encoding='utf-8')
(Z / 'spiel.js').write_text(re.sub(r"location\.href = '[^']*'; return;", 'return;', s), encoding='utf-8')
t = (Q / 'index.html').read_text(encoding='utf-8')
t = re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>\n|<link[^>]*leiste\.css[^>]*>\n|<div class="ios-leiste".*?</div>\n', '', t).replace('../../css/zurueck.css', 'zurueck.css').replace('<script src="logik.js', '<script src="troll-a.js"></script>\n<script src="troll-b.js"></script>\n<script src="logik.js').replace('<title>Trollsalto</title>', '<title>Probe: Trollsalto</title>\n<meta name="claude:search" content="Trollsalto, ein Wurfspiel in 3D: Zwei Waldtrolle mit Rucksack fallen auf einen Baumstumpf im Wald, ihre Lage bringt Punkte. Weiterwerfen oder sichern, allein gegen den Computer in drei Stufen oder mit beliebig vielen Spielern reihum an einem Gerät.">')
(Z / 'index.html').write_text(re.sub(r'\?v=[\d.]+', '', t), encoding='utf-8')
