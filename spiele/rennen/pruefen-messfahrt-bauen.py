# Erzeugt pruefen-messfahrt.html aus index.html: gleiche Seite, statt des Spiels laeuft die Messfahrt.
import pathlib, re
o = pathlib.Path(__file__).parent
s = (o / 'index.html').read_text(encoding='utf-8')
s, n = re.subn(r'src="spiel\.js', 'src="pruefen-messfahrt.js', s)
assert n == 1
(o / 'pruefen-messfahrt.html').write_text(s, encoding='utf-8', newline='\n')
