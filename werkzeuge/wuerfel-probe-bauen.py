# Baut die private Probe (für ein Artifact) aus dem Spielordner. Aufruf: python werkzeuge/wuerfel-probe-bauen.py <Zielordner>
import pathlib, re, shutil, sys
W = pathlib.Path(__file__).resolve().parent.parent; Q = W / 'spiele/wuerfel'; Z = pathlib.Path(sys.argv[1]); Z.mkdir(parents=True, exist_ok=True)
for n in ('three.min.js', 'logik.js', 'koerper.js', 'bild.js', 'wuerfel.css'): shutil.copy(Q / n, Z / n)
shutil.copy(W / 'css/zurueck.css', Z / 'zurueck.css')
t = (Q / 'index.html').read_text(encoding='utf-8')
t = re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>\n|<link[^>]*leiste\.css[^>]*>\n|<div class="ios-leiste".*?</div>\n', '', t)
t = t.replace('../../css/zurueck.css', 'zurueck.css').replace('<title>Würfel</title>', '<title>Probe: Würfel</title>\n<meta name="claude:search" content="Würfel für Brettspiele auf einem grünen Spieltisch. Räumliche Würfel mit 4, 6, 8, 10, 12 und 20 Seiten und ein Wurf von 1 bis 100, mischbar, einzeln festhaltbar, mit Summe.">')
t = re.sub(r'\?v=[\d.]+', '', t); (Z / 'index.html').write_text(t, encoding='utf-8')
(Z / 'spiel.js').write_text(re.sub(r"'\.\./\.\./zuzweit/index\.html\?v=[\d.]+'", "'#'", (Q / 'spiel.js').read_text(encoding='utf-8')), encoding='utf-8')
