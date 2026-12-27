# Erzeugt liederheft/lieder.js aus der Quelldatei (nur Einträge mit "frei: ja", neu durchnummeriert).
# Aufruf: python werkzeuge/liederheft-bauen.py [QUELLDATEI]
import sys, re, json, pathlib
sys.stdout.reconfigure(encoding='utf-8')
QUELLE = r'C:\Online-Spiele\SPIELE-LAUFMAPPE\liederheft\Liederheft-Texte.txt'
wurzel = pathlib.Path(__file__).resolve().parent.parent


def lesen(pfad):
    t = open(pfad, encoding='utf-8').read().replace('\r\n', '\n')
    out = []
    for p in re.split(r'^### ', t, flags=re.M)[1:]:
        kopf, _, rest = p.partition('\n\n')
        z = kopf.split('\n')
        m = {k.strip(): v.strip() for k, v in (l.split(':', 1) for l in z[1:] if ':' in l)}
        titel = re.sub(r'^\d+\.\s*', '', z[0]).strip()
        strophen = [[l for l in s.split('\n')] for s in rest.strip('\n').split('\n\n') if s.strip()]
        out.append(dict(titel=titel, id=m['id'], art=m['art'], frei=m['frei'] == 'ja', von=m.get('text von', ''), strophen=strophen))
    return out


if __name__ == '__main__':
    quelle = sys.argv[1] if len(sys.argv) > 1 else QUELLE
    frei = [e for e in lesen(quelle) if e['frei']]
    lieder = [dict(nr=i + 1, id=e['id'], titel=e['titel'], art=e['art'], von=e['von'], strophen=e['strophen']) for i, e in enumerate(frei)]
    js = '// Automatisch erzeugt mit werkzeuge/liederheft-bauen.py, nicht von Hand ändern.\nvar LIEDER = ' + json.dumps(lieder, ensure_ascii=False, indent=1) + ';\n'
    (wurzel / 'liederheft' / 'lieder.js').write_text(js, encoding='utf-8', newline='\n')
    print(len(lieder), 'Lieder geschrieben')
