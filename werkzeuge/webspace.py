# Bringt den veröffentlichten Stand (origin/main) auf den eigenen Webspace.
# Aufruf:  python werkzeuge/webspace.py              hochladen, was sich geändert hat, prüfen und dann umschalten
#          python werkzeuge/webspace.py zurueck      sofort wieder die vorige Fassung zeigen
#          python werkzeuge/webspace.py pruefen URL  jede Datei über das Netz abrufen und mit dem Stand vergleichen
# Oben gibt es stand-a und stand-b: Einer ist sichtbar, im anderen entsteht die neue Fassung. Umgeschaltet wird mit einer
# einzigen Datei (.htaccess), Halbfertiges sieht also niemand. Was nicht von hier stammt, bleibt unberührt.
# Der FTP-Zugang liegt nur auf diesem PC, verschlüsselt für dieses Windows-Konto. Übertragen wird nur mit TLS.
import sys
sys.stdout.reconfigure(encoding='utf-8')
import concurrent.futures, contextlib, ctypes, ctypes.wintypes, hashlib, io, json, msvcrt, os, pathlib, re, subprocess, tarfile, tempfile, threading, time
import urllib.error, urllib.request
from urllib.parse import quote

wurzel = pathlib.Path(__file__).resolve().parent.parent
KONFIG = pathlib.Path(os.environ.get('SPIELE_WEBSPACE_KONFIG') or pathlib.Path(os.environ['APPDATA']) / 'SpieleWebspace')
ZUGANG = KONFIG / 'zugang.bin'
CACERT = os.environ.get('SPIELE_WEBSPACE_CACERT', '')          # nur für die Prüfung mit dem Test-Server
QUELLE = os.environ.get('SPIELE_WEBSPACE_STAND', 'origin/main')
CURL = pathlib.Path(os.environ['SystemRoot']) / 'System32/curl.exe'
STAND = '.htstand.json'
ENDGUELTIG = {6, 9, 60, 64, 67}      # Wiederholen hilft nicht: Name, Ordner, Zertifikat, Verschlüsselung, Anmeldung
PAUSEN = [1, 3, 6, 12, 20, 30, 30]  # Sekunden vor jedem neuen Versuch
GLEICHZEITIG = 3                    # Verbindungen beim Hochladen


class Fehler(Exception):
    pass


# ---------- Zugang, verschlüsselt mit dem Windows-Konto ----------
class Blob(ctypes.Structure):
    _fields_ = [('n', ctypes.wintypes.DWORD), ('p', ctypes.POINTER(ctypes.c_char))]


def dpapi(name, daten):
    ein = Blob(len(daten), ctypes.cast(ctypes.create_string_buffer(daten, len(daten)), ctypes.POINTER(ctypes.c_char)))
    aus = Blob()
    if not getattr(ctypes.windll.crypt32, name)(ctypes.byref(ein), None, None, None, None, 1, ctypes.byref(aus)):
        raise Fehler('Der gespeicherte Zugang ist nicht lesbar. Er muss neu eingegeben werden.')
    try:
        return ctypes.string_at(aus.p, aus.n)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.cast(aus.p, ctypes.c_void_p))


def zugang_lesen():
    return json.loads(dpapi('CryptUnprotectData', ZUGANG.read_bytes()))


# ---------- FTP über curl ----------
def z(t):
    return '"' + t.replace('\\', '\\\\').replace('"', '\\"') + '"'


class Ftp:
    def __init__(self, zugang):
        self.g = zugang
        self.basis = 'ftp://' + zugang['server'] + '/' + ''.join(quote(t) + '/' for t in zugang['ordner'].split('/') if t)

    def url(self, rel):
        return self.basis + quote(rel)

    def lauf(self, zeilen, zeit=900, tls12=True):
        # Benutzer und Passwort gehen nur über die Standardeingabe an curl
        k = ['user = ' + z(self.g['name'] + ':' + self.g['passwort']), 'ssl-reqd', 'silent', 'show-error', 'verbose', 'fail-early',
             'connect-timeout = 20', 'speed-limit = 1', 'speed-time = 60']
        if tls12:       # mit TLS 1.3 brechen manche FTP-Server Übertragungen ab ("450 Transfer aborted. Link to file server lost")
            k.append('tls-max = 1.2')
        if CACERT:
            k += ['cacert = ' + z(CACERT), 'ssl-revoke-best-effort']
        r = subprocess.run([str(CURL), '-K', '-'], input='\n'.join(k + zeilen).encode('utf-8'), capture_output=True, timeout=zeit)
        # Aus dem Verlauf nur die Antworten des Servers ("< 530 ..."); was wir senden, auch das Passwort, fliegt sofort weg.
        antworten = [t[2:].strip() for t in r.stderr.decode('utf-8', 'replace').splitlines() if re.match(r'< [45]\d\d[ -]', t)]
        return r.returncode, r.stdout, antworten[-1] if antworten else ''

    def pruefe(self, erg):
        code, aus, err = erg
        if code:
            text = {6: 'Der Server wurde nicht gefunden. Stimmt der Servername?', 7: 'Keine Verbindung zum Server.', 28: 'Der Server antwortet nicht.',
                    9: 'Den Ordner auf dem Webspace gibt es nicht.', 60: 'Das Zertifikat des Servers passt nicht. Servernamen genau wie bei all-inkl eintragen.',
                    64: 'Der Server bietet keine Verschlüsselung an.', 67: 'Der Server lehnt Benutzername oder Passwort ab.'}.get(code, 'Die Übertragung ist abgebrochen.')
            raise Fehler('%s (curl %d)%s' % (text, code, '\nWörtliche Antwort des Servers: ' + err if err else ''))
        return aus

    def beharrlich(self, zeilen, sagen=None):
        """Wie lauf(), wiederholt aber abgebrochene Übertragungen."""
        for i, pause in enumerate(PAUSEN + [0]):
            erg = self.lauf(zeilen, tls12=i % 3 != 2)
            if erg[0] in ENDGUELTIG | {0} or erg[0] == 78 and erg[2].startswith('550'):
                break
            time.sleep(pause)
        return erg

    def namen(self):
        aus = self.pruefe(self.beharrlich(['list-only', 'url = ' + z(self.basis)])).decode('utf-8', 'replace')
        return [n for n in (t.strip().rsplit('; ', 1)[-1].rsplit('/', 1)[-1] for t in aus.splitlines()) if n not in ('', '.', '..')]

    def holen(self, rel):
        erg = self.beharrlich(['url = ' + z(self.url(rel))])
        return None if erg[0] == 9 or erg[0] == 78 and erg[2].startswith('550') else self.pruefe(erg)

    def senden(self, paare, angekommen=lambda rel: None, sagen=lambda t: None):
        """Schickt Dateien. Bricht etwas ab, geht es mit der ersten nicht bestätigten Datei weiter."""
        offen, versuch = list(paare), 0
        while offen:
            zeilen = ['ftp-create-dirs', 'write-out = "%{urlnum} %{exitcode}\\n"']
            for datei, rel in offen:
                zeilen += ['upload-file = ' + z(str(datei).replace('\\', '/')), 'url = ' + z(self.url(rel))]
            erg = self.lauf(zeilen, tls12=versuch % 3 != 2)
            gut = {int(a) for a, b in (t.split() for t in erg[1].decode().splitlines() if len(t.split()) == 2) if b == '0'}
            for n in sorted(gut):
                angekommen(offen[n][1])
            offen = [p for n, p in enumerate(offen) if n not in gut]
            if not offen:
                return
            versuch = 0 if gut else versuch + 1       # kommt etwas voran, zählt es nicht als Fehlversuch
            if erg[0] in ENDGUELTIG or versuch > len(PAUSEN):
                self.pruefe(erg)
                raise Fehler('Die Übertragung ist unvollständig.')
            sagen('Verbindung unterbrochen, mache gleich weiter ...')
            time.sleep(PAUSEN[max(versuch - 1, 0)])

    def groessen(self, ordner):
        """Dateigrößen je Ordner, so wie der Server sie nennt. Alle Ordner über eine Verbindung."""
        with tempfile.TemporaryDirectory(prefix='spiele-web-') as t:
            zeilen = ['request = "MLSD"']
            for i, o in enumerate(ordner):
                zeilen += ['url = ' + z(self.url(o + '/')), 'output = ' + z('%s/%d' % (t.replace('\\', '/'), i))]
            self.pruefe(self.beharrlich(zeilen))
            alle = {}
            for i, o in enumerate(ordner):
                p = pathlib.Path(t) / str(i)
                alle[o] = {}
                for zeile in p.read_text(encoding='utf-8', errors='replace').splitlines() if p.exists() else []:
                    fakten, _, name = zeile.strip().partition(' ')
                    m = re.search(r'(?:^|;)size=(\d+)', fakten, re.I)
                    if m:
                        alle[o][name] = int(m[1])
            return alle

    def umbenennen(self, von, nach):
        vor = '/'.join(t for t in self.g['ordner'].split('/') if t)
        vor += '/' if vor else ''
        self.pruefe(self.beharrlich(['list-only', 'output = "NUL"', 'url = ' + z('ftp://' + self.g['server'] + '/'),
                                     'quote = ' + z('RNFR ' + vor + von), 'quote = ' + z('RNTO ' + vor + nach)]))

    def loeschen(self, rels):
        vor = '/'.join(t for t in self.g['ordner'].split('/') if t)
        self.pruefe(self.beharrlich(['list-only', 'output = "NUL"', 'url = ' + z('ftp://' + self.g['server'] + '/')]
                              + ['quote = ' + z('*DELE ' + (vor + '/' if vor else '') + r) for r in rels]))


# ---------- Was hinauf gehört ----------
def git(*a, text=True):
    r = subprocess.run(['git', '-c', 'core.autocrlf=false', *a], cwd=wurzel, capture_output=True, timeout=120,
                       env=dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never'))
    if r.returncode:
        raise Fehler('git %s: %s' % (a[0], r.stderr.decode('utf-8', 'replace').strip()))
    return r.stdout.decode('utf-8') if text else r.stdout


def ziel_name(p):
    """Name auf dem Webspace oder None, wenn die Datei dort nichts zu suchen hat."""
    teile = p.split('/')
    if teile[0] in ('werkzeuge', 'tools') or p == 'CNAME' or any(t.startswith('.') for t in teile):
        return None
    if p.endswith(('.py', '.md')) and p != 'LIZENZEN.md' or teile[-1].startswith('pruefen'):
        return None
    return p


def soll():
    d = {}
    for e in git('ls-tree', '-r', '-z', QUELLE).split('\0'):
        if e:
            kopf, p = e.split('\t', 1)
            n = ziel_name(p)
            if n:
                d[n] = (kopf.split()[2], p)
    if 'index.html' not in d:
        raise Fehler('Im Stand %s fehlt die Startseite. Es wurde nichts hochgeladen.' % QUELLE)
    return d


def schalter(aktiv):
    return git('show', QUELLE + ':werkzeuge/webspace-htaccess.txt').replace('\r\n', '\n').replace('@@', aktiv).encode()


def aktiver(ftp):
    """'a', 'b' oder None (noch nie umgeschaltet)."""
    da = ftp.holen('.htaccess')
    if da is None:
        fremd = [n for n in ftp.namen() if n not in ('.ftpquota', 'stand-a', 'stand-b')]
        if fremd:
            raise Fehler('In diesem Ordner auf dem Webspace liegt schon etwas anderes: %s. Es wurde nichts geändert.' % ', '.join(sorted(fremd)[:8]))
        return None
    if not da.startswith(b'# SPIELESEITE:'):
        raise Fehler('Die .htaccess auf dem Webspace stammt nicht von hier. Es wurde nichts geändert.')
    m = re.search(rb'^# AKTIV: ([ab])\s*$', da, re.M)
    return m[1].decode() if m else None


def umschalten(ftp, aktiv):
    with tempfile.TemporaryDirectory(prefix='spiele-web-') as t:
        p = pathlib.Path(t) / 'h'
        p.write_bytes(schalter(aktiv))
        ftp.senden([(p, '.htneu')])
        if ftp.holen('.htneu') != p.read_bytes():
            raise Fehler('Der Schalter kam nicht vollständig an. Es wurde nicht umgeschaltet.')
        ftp.umbenennen('.htneu', '.htaccess')
        if ftp.holen('.htaccess') != p.read_bytes():
            raise Fehler('Das Umschalten hat nicht geklappt. Bitte noch einmal starten.')


def stand_lesen(ftp, slot):
    roh = ftp.holen('stand-%s/%s' % (slot, STAND))
    return json.loads(roh) if roh else {}


def hochladen(ftp, sagen=lambda t: print('  ' + t, flush=True)):
    if QUELLE == 'origin/main':
        git('fetch', '-q', 'origin')
    d = soll()
    soll_stand = {n: h for n, (h, _) in d.items()}
    aktiv = aktiver(ftp)
    if aktiv and stand_lesen(ftp, aktiv) == soll_stand and ftp.holen('.htaccess') == schalter(aktiv):
        return 'Webspace ist aktuell (%d Dateien).' % len(d)
    slot = 'b' if aktiv == 'a' else 'a'
    vor = 'stand-%s/' % slot
    ist = stand_lesen(ftp, slot)
    neu = sorted(n for n in d if ist.get(n) != d[n][0])
    weg = [n for n in ist if n not in d]
    with tempfile.TemporaryDirectory(prefix='spiele-web-') as t:
        t = pathlib.Path(t)
        with tarfile.open(fileobj=io.BytesIO(git('archive', '--format=tar', QUELLE, text=False))) as tar:
            tar.extractall(t / 'q', filter='data')
        riegel = threading.Lock()

        def merken():
            with riegel:
                (t / 'stand').write_text(json.dumps(ist), encoding='utf-8')
                ftp.senden([(t / 'stand', vor + STAND)])

        def paket(namen):
            def da(rel):
                with riegel:
                    ist[rel[len(vor):]] = d[rel[len(vor):]][0]
            ftp.senden([(t / 'q' / d[n][1], vor + n) for n in namen], da, sagen)
            return len(namen)
        ftp.loeschen([vor + '.htfertig'])
        if neu:         # was gleich ersetzt wird, gilt ab jetzt nicht mehr als vorhanden
            for n in neu:
                ist.pop(n, None)
            merken()
            # Ordner zuerst mit einer Verbindung anlegen, sonst kommen sich die Verbindungen in die Quere
            je = {}
            for n in neu:
                je.setdefault(n.rpartition('/')[0], n)
            erst = sorted(je.values())
            rest = [n for n in neu if n not in set(erst)]
            fertig = 0
            try:
                fertig += paket(erst)
                with concurrent.futures.ThreadPoolExecutor(GLEICHZEITIG) as p:
                    for k in concurrent.futures.as_completed([p.submit(paket, rest[i:i + 50]) for i in range(0, len(rest), 50)]):
                        fertig += k.result()
                        sagen('%d von %d Dateien' % (fertig, len(neu)))
            finally:            # auch nach einem Abbruch merken, was schon angekommen ist
                merken()
        # Gegenprobe über den ganzen Ordner: Stimmen die Größen auf dem Server? Was nicht stimmt, kommt noch einmal.
        for runde in range(3):
            sagen('Prüfe, ob alles vollständig angekommen ist ...')
            je = {}
            for n in d:
                je.setdefault(n.rpartition('/')[0], []).append(n)
            falsch = []
            oben = ftp.groessen([(vor + o).rstrip('/') for o in sorted(je)])
            for o, namen in sorted(je.items()):
                da = oben[(vor + o).rstrip('/')]
                falsch += [n for n in namen if da.get(n.rpartition('/')[2]) != (t / 'q' / d[n][1]).stat().st_size]
            if not falsch:
                break
            if runde == 2:
                for n in falsch:
                    ist.pop(n, None)
                merken()
                raise Fehler('%d Dateien sind unvollständig angekommen, zum Beispiel %s. Besucher sehen weiter die alte Fassung.' % (len(falsch), falsch[0]))
            sagen('%d Dateien noch einmal' % len(falsch))
            paket(falsch)
        if weg:
            ftp.loeschen([vor + n for n in weg])
            for n in weg:
                del ist[n]
            merken()
        (t / 'fertig').write_text('ok')
        ftp.senden([(t / 'fertig', vor + '.htfertig')])
    umschalten(ftp, slot)
    return 'Webspace: %d Dateien hochgeladen, %d entfernt, %d geprüft, umgeschaltet auf stand-%s.' % (len(neu), len(weg), len(d), slot)


def zurueck(ftp):
    aktiv = aktiver(ftp)
    andere = {'a': 'b', 'b': 'a'}.get(aktiv)
    # Nur auf eine vollständige Fassung: ein abgebrochenes Hochladen hinterlässt dort eine halbe
    if not andere or 'index.html' not in stand_lesen(ftp, andere) or ftp.holen('stand-%s/.htfertig' % andere) is None:
        raise Fehler('Es gibt keine vollständige vorige Fassung.')
    umschalten(ftp, andere)
    return 'Die vorige Fassung ist wieder zu sehen (stand-%s). Das nächste Hochladen bringt wieder die neueste.' % andere


# ---------- Prüfung im Netz, ohne Anmeldung ----------
class KeineUmleitung(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None


def pruefen(adresse):
    adresse = adresse.rstrip('/')
    oeffner = urllib.request.build_opener(KeineUmleitung)
    d = soll()

    def ruf(p):
        for i in range(3):
            try:
                with oeffner.open(urllib.request.Request(adresse + p, headers={'User-Agent': 'Pruefung'}), timeout=30) as a:
                    return a.status, a.read(), a.headers
            except urllib.error.HTTPError as e:
                return e.code, b'', e.headers
            except OSError:
                time.sleep(1 + i)
        return 0, b'', {}

    def eine(n):
        s, t, _ = ruf('/' + quote(n) + '?x=' + str(time.time_ns()))
        gut = s == 200 and hashlib.sha1(b'blob %d\0' % len(t) + t).hexdigest() == d[n][0]
        return None if gut else '%s: Antwort %d, Inhalt %s' % (n, s, 'anders' if s == 200 else 'fehlt')
    with concurrent.futures.ThreadPoolExecutor(8) as p:
        maengel = [m for m in p.map(eine, sorted(d)) if m]
    ordner = sorted({n[:-len('/index.html')] for n in d if n.endswith('/index.html')})
    for o in ordner:
        s, _, k = ruf('/' + o)
        if s != 301 or not (k.get('Location') or '').endswith('/' + o + '/'):
            maengel.append('/%s ohne Schrägstrich: %d %s' % (o, s, k.get('Location')))
        if ruf('/' + o + '/')[0] != 200:
            maengel.append('/%s/ öffnet nicht' % o)
    if ruf('/')[0] != 200:
        maengel.append('Startseite öffnet nicht')
    for p in ('/stand-a/index.html', '/stand-b/index.html', '/.htaccess', '/.htstand.json', '/.htneu', '/gibt-es-nicht', '/werkzeuge/webspace.py', '/CLAUDE.md', '/anmelden/daten/passwort.php'):
        s = ruf(p)[0]
        if s not in (403, 404):
            maengel.append('%s antwortet mit %d' % (p, s))
    if maengel:
        raise Fehler('%d Mängel:\n  %s' % (len(maengel), '\n  '.join(maengel[:15])))
    return 'Alle %d Dateien stimmen Byte für Byte, %d Ordner öffnen, Verstecktes bleibt verborgen.' % (len(d), len(ordner))


@contextlib.contextmanager
def allein():
    """Immer nur eine Sitzung gleichzeitig; die nächste wartet."""
    with open(pathlib.Path(tempfile.gettempdir()) / 'spiele-webspace.lock', 'a+') as sperre:
        for _ in range(600):
            try:
                sperre.seek(0)
                msvcrt.locking(sperre.fileno(), msvcrt.LK_NBLCK, 1)
                break
            except OSError:
                time.sleep(1)
        else:
            raise Fehler('Eine andere Sitzung lädt seit zehn Minuten hoch.')
        try:
            yield
        finally:
            sperre.seek(0)
            msvcrt.locking(sperre.fileno(), msvcrt.LK_UNLCK, 1)


def main():
    was = sys.argv[1] if len(sys.argv) > 1 else 'hochladen'
    if was == 'pruefen':
        return pruefen(sys.argv[2])
    if was not in ('hochladen', 'zurueck'):
        raise Fehler('Unbekannt: ' + was)
    if not ZUGANG.exists():
        raise Fehler('Auf diesem PC ist noch kein Zugang gespeichert.')
    with allein():
        return (zurueck if was == 'zurueck' else hochladen)(Ftp(zugang_lesen()))


if __name__ == '__main__':
    try:
        print(main())
    except Fehler as f:
        sys.exit('FEHLER. %s' % f)
