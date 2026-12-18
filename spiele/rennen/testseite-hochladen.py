# Überträgt den COMMITTETEN Stand des Zweigs "rennen" in das Test-Repository
# grenzdoerffer/kinderspiele-test (GitHub Pages, eigene HTTPS-Adresse für iPad und Handy).
#
# Aufruf:  python spiele/rennen/testseite-hochladen.py
#
# - Nicht committete Änderungen werden NICHT übertragen (erst committen).
# - Die Datei CNAME wird nie übertragen (gehört zu spiele-ag.de).
# - Nur in der Kopie bekommt jeder Upload ein neues ?v=-Anhängsel (Datum und Uhrzeit),
#   damit iPad und Handy alles neu laden. Der Zweig "rennen" bleibt unverändert.
# - Es wird nur ins Test-Repo geschrieben, nie in das Repo kinderspiele.
import datetime, pathlib, re, shutil, subprocess, sys, tempfile

REPO = 'grenzdoerffer/kinderspiele-test'
URL = 'https://github.com/' + REPO + '.git'
ADRESSE = 'https://grenzdoerffer.github.io/kinderspiele-test/spiele/rennen/'
ZWEIG = 'rennen'
NIE_UEBERTRAGEN = {'CNAME'}
quelle = pathlib.Path(__file__).resolve().parents[2]
schritt_nr = [0]


def schritt(text):
    schritt_nr[0] += 1
    print('[%d/7] %s ...' % (schritt_nr[0], text), flush=True)


def git(*args, cwd=None, check=True):
    r = subprocess.run(['git'] + list(args), cwd=cwd, capture_output=True)
    if check and r.returncode != 0:
        sys.exit('FEHLER bei "git %s":\n%s' % (' '.join(args), r.stderr.decode('utf-8', 'replace')))
    return r.stdout.decode('utf-8', 'replace').strip()


schritt('Prüfe Quelle (Zweig %s, nichts Uncommittetes)' % ZWEIG)
if git('rev-parse', '--abbrev-ref', 'HEAD', cwd=quelle) != ZWEIG:
    sys.exit('FEHLER: Es ist nicht der Zweig "%s" ausgecheckt.' % ZWEIG)
offen = git('status', '--porcelain', '--', 'spiele', cwd=quelle)
if offen:
    print('Hinweis: Uncommittete Änderungen werden nicht übertragen:\n' + offen)
stand = git('rev-parse', '--short', ZWEIG, cwd=quelle)
email = git('config', 'user.email', cwd=quelle)
name = git('config', 'user.name', cwd=quelle)
if 'noreply.github.com' not in email:
    sys.exit('FEHLER: Git-Adresse ist keine noreply-Adresse.')

with tempfile.TemporaryDirectory(prefix='kinderspiele-test-') as tmp:
    tmp = pathlib.Path(tmp)
    klon = tmp / 'klon'
    rohling = tmp / 'stand'
    rohling.mkdir()

    schritt('Hole das Test-Repo von GitHub')
    git('clone', '--quiet', URL, str(klon))
    git('checkout', '-q', '-B', 'main', cwd=klon)
    git('config', 'user.name', name, cwd=klon)
    git('config', 'user.email', email, cwd=klon)

    schritt('Exportiere den Stand %s des Zweigs %s' % (stand, ZWEIG))
    tar = tmp / 'stand.tar'
    git('archive', '--format=tar', '-o', str(tar), ZWEIG, cwd=quelle)
    shutil.unpack_archive(str(tar), str(rohling), 'tar')

    schritt('Entferne CNAME und andere ausgeschlossene Dateien')
    for n in NIE_UEBERTRAGEN:
        p = rohling / n
        if p.exists():
            p.unlink()
    if (rohling / 'CNAME').exists():
        sys.exit('FEHLER: CNAME ist noch vorhanden.')

    schritt('Setze neues ?v=-Anhängsel in der Kopie')
    marke = datetime.datetime.now().strftime('%Y%m%d%H%M')
    anzahl = 0
    for p in rohling.rglob('*'):
        if p.is_file() and p.suffix in ('.html', '.js') and p.name != 'sw.js':
            text = p.read_bytes().decode('utf-8')
            neu = re.sub(r'\?v=\d+(\.\d+)*', '?v=' + marke, text)
            if neu != text:
                p.write_bytes(neu.encode('utf-8'))
                anzahl += 1
    print('      %d Dateien, Anhängsel ?v=%s' % (anzahl, marke))

    schritt('Ersetze den Inhalt des Test-Repos')
    for p in klon.iterdir():
        if p.name == '.git':
            continue
        shutil.rmtree(p) if p.is_dir() else p.unlink()
    for p in rohling.iterdir():
        ziel = klon / p.name
        shutil.copytree(p, ziel) if p.is_dir() else shutil.copy2(p, ziel)
    (klon / '.nojekyll').write_text('', encoding='utf-8')

    schritt('Committe und lade hoch')
    git('add', '-A', cwd=klon)
    if not git('status', '--porcelain', cwd=klon):
        print('      Nichts Neues.')
    else:
        git('commit', '--quiet', '-m', 'Testseite: Stand %s des Zweigs %s (?v=%s)' % (stand, ZWEIG, marke), cwd=klon)
        git('push', '--quiet', 'origin', 'HEAD', cwd=klon)

print('Fertig. Adresse: ' + ADRESSE + '?v=' + marke)
