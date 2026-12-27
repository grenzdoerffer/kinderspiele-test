# Prüft das Hochladen gegen einen Test-Server auf diesem PC, nichts geht ins Internet. Aufruf: python werkzeuge/webspace-pruefen.py
# Den echten Apache prüft "webspace.py pruefen URL".
import sys
sys.stdout.reconfigure(encoding='utf-8')
import json, os, pathlib, secrets, shutil, socket, subprocess, tempfile, time
hier = pathlib.Path(__file__).resolve().parent
ftpserver = pathlib.Path(r'C:\Online-Spiele\SPIELE-LAUFMAPPE\liederheft\hochladen\testserver.py')
tmp = pathlib.Path(tempfile.mkdtemp(prefix='webspace-'))
fehler = []


def ok(b, t):
    print(('  ok     ' if b else '  FEHLER ') + t, flush=True)
    if not b: fehler.append(t)


s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
openssl = shutil.which('openssl') or r'C:\Program Files\Git\mingw64\bin\openssl.exe'
subprocess.run([openssl, 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-keyout', str(tmp / 'a.key'), '-out', str(tmp / 'a.pem'),
                '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], check=True, capture_output=True)
oben = tmp / 'server/spiele'; oben.mkdir(parents=True)
PW = 'Ä ß"\\%€' + secrets.token_urlsafe(8)
cfg = tmp / 'cfg.json'; einst = {'cert': str(tmp / 'a.pem'), 'key': str(tmp / 'a.key'), 'user': 'test', 'pass': PW, 'log': str(tmp / 'ftp.log')}


def server(**mehr): cfg.write_text(json.dumps({**einst, **mehr}))


server()
ftp = subprocess.Popen([sys.executable, str(ftpserver), str(tmp / 'server'), str(cfg), str(PORT)], stderr=subprocess.DEVNULL)
q = tmp / 'quelle'; (q / 'werkzeuge').mkdir(parents=True)
for n in ('webspace.py', 'webspace-htaccess.txt'): shutil.copy(hier / n, q / 'werkzeuge' / n)
umg = dict(os.environ, SPIELE_WEBSPACE_KONFIG=str(tmp / 'konfig'), SPIELE_WEBSPACE_CACERT=str(tmp / 'a.pem'), SPIELE_WEBSPACE_STAND='HEAD', PYTHONDONTWRITEBYTECODE='1')
sys.dont_write_bytecode = True
os.environ.update(umg); sys.path.insert(0, str(hier)); import webspace
webspace.KONFIG.mkdir(parents=True)
webspace.ZUGANG.write_bytes(webspace.dpapi('CryptProtectData', json.dumps({'server': 'localhost:%d' % PORT, 'name': 'test', 'passwort': PW, 'ordner': 'spiele'}).encode()))


def git(*a): subprocess.run(['git', *a], cwd=q, check=True, capture_output=True)
def fassung(d, weg=()):
    for n, t in d.items(): (q / n).parent.mkdir(parents=True, exist_ok=True); (q / n).write_bytes(t)
    for n in weg: (q / n).unlink()
    git('add', '-A'); git('-c', 'user.name=t', '-c', 'user.email=t@localhost', 'commit', '-qm', 'x')
def lauf(*a):
    r = subprocess.run([sys.executable, str(q / 'werkzeuge/webspace.py'), *a], env=umg, capture_output=True, timeout=300)
    return r.returncode, (r.stdout + r.stderr).decode('utf-8', 'replace').replace('\r', '')
def aktiv():
    p = oben / '.htaccess'
    return p.read_text(encoding='utf-8').split('# AKTIV: ')[1][0] if p.exists() and '# AKTIV: ' in p.read_text(encoding='utf-8') else None
def sichtbar():
    w = oben / ('stand-' + aktiv())
    return {p.relative_to(w).as_posix(): p.read_bytes() for p in w.rglob('*') if p.is_file() and not p.name.startswith('.')}
def gesendet():
    t = (tmp / 'ftp.log').read_text(encoding='utf-8').splitlines(); return sum(' STOR ' in z for z in t)


try:
    git('init', '-q')
    v1 = {'index.html': b'eins', 'spiele/a/index.html': b'A', 'spiele/a/bild ä.webp': os.urandom(200000), 'leer.txt': b''}
    v1.update({'spiele/b/%d.js' % i: b'x' * i for i in range(1, 130)})
    fassung({**v1, 'CLAUDE.md': b'intern', 'spiele/a/pruefen-x.js': b'intern', '.gitignore': b'x'})
    fremd = oben / 'eigenes.txt'; fremd.write_text('nicht anfassen')
    c, t = lauf(); ok(c == 1 and 'schon etwas anderes' in t and not (oben / 'stand-a').exists(), 'Ein fremder Ordner bleibt unberührt')
    (oben / '.htaccess').write_text('# SPIELESEITE: alte Fassung')
    server(stoerung_alle=17); c, t = lauf(); server()
    ok(c == 0 and aktiv() == 'a' and sichtbar() == v1, 'Erstes Hochladen trotz ständiger Abbrüche (450) vollständig, Internes bleibt weg' + ('' if c == 0 else '\n' + t[-600:]))
    ok(fremd.read_text() == 'nicht anfassen', 'Vorhandene andere Dateien sind unverändert')
    c, t = lauf(); ok(c == 0 and 'aktuell' in t, 'Ohne Änderung passiert nichts')
    c, t = lauf('zurueck'); ok(c == 1 and aktiv() == 'a', 'Zurück geht nicht, solange es keine vorige Fassung gibt')
    v2 = {**v1, 'index.html': b'zwei', 'neu/x.css': b'n'}; del v2['spiele/b/5.js']
    fassung({'index.html': b'zwei', 'neu/x.css': b'n'}, ['spiele/b/5.js'])
    p = subprocess.Popen([sys.executable, str(q / 'werkzeuge/webspace.py')], env=umg, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    gut = True
    while p.poll() is None:
        try: davor = aktiv(); da = sichtbar(); danach = aktiv()
        except OSError: continue       # gerade im Austausch, Windows sperrt die Datei kurz
        if davor == danach: gut &= da == (v1 if davor == 'a' else v2)      # sonst wurde beim Nachsehen umgeschaltet
    ok(p.returncode == 0 and gut and aktiv() == 'b' and sichtbar() == v2, 'Zweite Fassung: Besucher sehen zu jeder Zeit nur die alte oder die neue')
    v3 = {**v2, 'index.html': b'drei'}; fassung({'index.html': b'drei'})
    vor = gesendet(); c, t = lauf(); n = gesendet() - vor
    ok(c == 0 and aktiv() == 'a' and sichtbar() == v3 and n < 12, 'Dritte Fassung: nur Änderungen übertragen (%d Sendungen), Gelöschtes ist weg' % n)
    c, t = lauf('zurueck'); ok(c == 0 and aktiv() == 'b' and sichtbar() == v2, 'Zurück zeigt sofort die vorige Fassung')
    c, t = lauf(); ok(c == 0 and sichtbar() == v3, 'Danach kommt wieder die neueste')
    alt = aktiv(); fassung({'index.html': b'vier', 'gross.js': os.urandom(3000000)})
    p = subprocess.Popen([sys.executable, str(q / 'werkzeuge/webspace.py')], env=umg, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    vor = gesendet()
    while gesendet() < vor + 2 and p.poll() is None: time.sleep(0.02)
    p.kill(); p.wait()
    ok(aktiv() == alt and sichtbar() == v3, 'Mitten im Hochladen abgebrochen: Besucher sehen weiter die alte Fassung')
    c, t = lauf('zurueck'); ok(c == 1 and sichtbar() == v3, 'Eine halbe Fassung lässt sich nicht einschalten')
    c, t = lauf(); ok(c == 0 and sichtbar()['index.html'] == b'vier' and len(sichtbar()) == len(v3) + 1, 'Der nächste Start macht sie fertig')
    ok('KLAR PASS' not in (tmp / 'ftp.log').read_text(encoding='utf-8') and PW not in t, 'Anmeldung nur verschlüsselt, kein Passwort in der Ausgabe')
finally:
    ftp.kill(); time.sleep(0.3); shutil.rmtree(tmp, ignore_errors=True)
print('GESAMT: ' + ('OK' if not fehler else 'FEHLER (%d)' % len(fehler))); sys.exit(bool(fehler))
