# Prüft das Liederheft gegen die Quelldatei: 12 freie Lieder, wortgleich, und keine Spur der nicht freien Einträge im Repository.
# Aufruf: python werkzeuge/liederheft-pruefen.py [QUELLDATEI]   (muss "GESAMT: OK" melden)
import sys, re, json, pathlib, subprocess, importlib.util
sys.stdout.reconfigure(encoding='utf-8')
wurzel = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('bauen', wurzel / 'werkzeuge' / 'liederheft-bauen.py')
bauen = importlib.util.module_from_spec(spec); spec.loader.exec_module(bauen)
quelle = sys.argv[1] if len(sys.argv) > 1 else bauen.QUELLE
fehler = []
alle = bauen.lesen(quelle)
frei = [e for e in alle if e['frei']]
nein = [e for e in alle if not e['frei']]
js = (wurzel / 'liederheft' / 'lieder.js').read_text(encoding='utf-8')
lieder = json.loads(js[js.index('['):js.rindex(']') + 1])
if len(lieder) != 12: fehler.append('Anzahl Lieder: %d statt 12' % len(lieder))
if len(frei) != len(lieder): fehler.append('Quelle hat %d freie, Heft %d' % (len(frei), len(lieder)))
for i, (q, l) in enumerate(zip(frei, lieder)):
    if l['nr'] != i + 1: fehler.append('Nummer %s statt %d' % (l['nr'], i + 1))
    for k in ('titel', 'id', 'art', 'von', 'strophen'):
        if q[k] != l[k]: fehler.append('Abweichung bei Lied %d (%s) im Feld %s' % (i + 1, q['titel'], k))
print('Vergleich: %d Lieder, %d Abweichungen' % (len(lieder), len(fehler)))
# Suche nach Spuren der nicht freien Einträge in allen versionierten und neuen Dateien:
# Textzeilen überall, Titel und Kennungen nur in liederheft/ (dieselben Lieder dürfen z. B. im Rhythmusspiel vorkommen)
dat = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard'], cwd=wurzel, capture_output=True, text=True, encoding='utf-8').stdout.split('\n')
freitexte = {z for e in frei for s in e['strophen'] for z in s}
namen, zeilen = [], []
for e in nein:
    namen += [e['titel'], e['id']]
    zeilen += [z for s in e['strophen'] for z in s if len(z) > 12]
namen = [s for s in dict.fromkeys(namen) if s not in freitexte]
zeilen = [s for s in dict.fromkeys(zeilen) if s not in freitexte]
treffer = 0
for d in dat:
    p = wurzel / d
    if not d or not p.is_file() or p.suffix in ('.png', '.mp3', '.ogg', '.wav', '.jpg', '.webp'): continue
    try: t = p.read_text(encoding='utf-8')
    except Exception: continue
    for s in zeilen + (namen if d.startswith('liederheft/') else []):
        if s in t:
            treffer += 1; fehler.append('Treffer in %s' % d)  # Text des Treffers bewusst nicht ausgeben
print('Suche nach %d Textzeilen (alle Dateien) und %d Titeln/Kennungen (nur liederheft/): %d Treffer' % (len(zeilen), len(namen), treffer))
print('GESAMT: ' + ('OK' if not fehler else 'FEHLER\n' + '\n'.join(fehler)))
sys.exit(1 if fehler else 0)
