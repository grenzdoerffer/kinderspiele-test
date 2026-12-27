# Baut die private Probe (für ein Artifact) aus dem Spielordner. Aufruf: python werkzeuge/brueckenlauf-probe-bauen.py <Zielordner>
import pathlib, re, shutil, sys
W = pathlib.Path(__file__).resolve().parent.parent; Q = W / 'spiele/brueckenlauf'; Z = pathlib.Path(sys.argv[1]); Z.mkdir(parents=True, exist_ok=True)
for n in ('logik.js', 'brett.js', 'klang.js', 'malen.js', 'spiel.js', 'stil.css', 'brett.webp'): shutil.copy(Q / n, Z / n)
shutil.copy(W / 'css/zurueck.css', Z / 'zurueck.css'); shutil.copy(W / 'werkzeuge/brueckenlauf-leitung-probe.js', Z / 'leitung-probe.js')
t = (Q / 'index.html').read_text(encoding='utf-8')
t = re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>\n|<link[^>]*leiste\.css[^>]*>\n|<div class="ios-leiste".*?</div>\n|<script src="verbindung\.js[^\n]*\n', '', t)
t = t.replace('../../css/zurueck.css', 'zurueck.css').replace('leitung.js', 'leitung-probe.js').replace('<title>Brückenlauf</title>', '<title>Probe: Brückenlauf</title>\n<meta name="claude:search" content="Brückenlauf, ein Würfel-Laufspiel als gemaltes Spielbrett mit Fluss und drei Brücken. Auf einem iPad allein, gegen den Computer oder zu zweit, auf zwei nebeneinander liegenden iPads zu dritt oder viert. Zwei Würfel, Figuren schlagen, Abkürzung über die Hängebrücke.">')
t = re.sub(r'\?v=[\d.]+', '', t); (Z / 'index.html').write_text(t, encoding='utf-8')
(Z / 'spiel.js').write_text(re.sub(r"'\.\./\.\./index\.html\?v=[\d.]+'", "'#'", (Z / 'spiel.js').read_text(encoding='utf-8')), encoding='utf-8')
