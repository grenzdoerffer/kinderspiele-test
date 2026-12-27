# Veröffentlicht den letzten Commit auf main, auch wenn eine andere Sitzung inzwischen
# veröffentlicht hat: Stand holen, zusammenführen, prüfen, pushen, notfalls wiederholen.
# Aufruf (nach dem Commit):  python werkzeuge/veroeffentlichen.py
# Hält nur bei echten Konflikten an (Zusammenführen wird dann zurückgenommen). Nie force-push.
import sys as _s
_s.stdout.reconfigure(encoding="utf-8") if hasattr(_s.stdout,"reconfigure") else None
import os, subprocess, sys, pathlib, time

wurzel = pathlib.Path(__file__).resolve().parent.parent
remote = os.environ.get('VEROEFFENTLICHEN_REMOTE', 'origin')
zweig = os.environ.get('VEROEFFENTLICHEN_ZWEIG', 'main')
env = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')


def git(*a, zeit=60):
    r = subprocess.run(['git', *a], cwd=wurzel, env=env, capture_output=True, text=True, timeout=zeit)
    return r.returncode, (r.stdout + r.stderr).strip()


rc, out = git('status', '--porcelain', '--untracked-files=no')
if out:
    sys.exit('Ungespeicherte Änderungen vorhanden, erst committen:\n' + out)

for versuch in range(1, 9):
    rc, out = git('fetch', remote, zeit=30)
    if rc:
        sys.exit('Stand holen fehlgeschlagen (Netz oder Anmeldung?):\n' + out)
    ref = '%s/%s' % (remote, zweig)
    if git('merge-base', '--is-ancestor', ref, 'HEAD')[0] != 0:
        rc, out = git('merge', '--no-edit', ref)
        if rc:
            dateien = git('diff', '--name-only', '--diff-filter=U')[1]
            git('merge', '--abort')
            sys.exit('ECHTER KONFLIKT, angehalten (Zusammenführen zurückgenommen):\n' + dateien)
        print('Neuere Veröffentlichung von %s zusammengeführt.' % ref)
    pr = subprocess.run([sys.executable, str(wurzel / 'version-setzen.py')], cwd=wurzel, capture_output=True, text=True)
    if pr.returncode:
        sys.exit('Prüfung nach dem Zusammenführen nicht OK:\n' + pr.stdout + pr.stderr)
    rc, out = git('push', remote, 'HEAD:' + zweig, zeit=60)
    if rc == 0:
        print('Veröffentlicht (Versuch %d). %s' % (versuch, pr.stdout.strip()), flush=True)
        # GitHub ist nur die Sicherung, zu sehen ist die Seite auf dem eigenen Webspace. Dauert meist unter einer Minute.
        if remote == 'origin' and zweig == 'main':
            r = subprocess.run([sys.executable, str(wurzel / 'werkzeuge' / 'webspace.py')], cwd=wurzel)
            if r.returncode:
                sys.exit('Gesichert ist alles, aber auf der Webseite ist noch die alte Fassung. Noch einmal: python werkzeuge/webspace.py')
        sys.exit(0)
    print('Push abgelehnt (Versuch %d), hole neuen Stand …' % versuch)
    time.sleep(1)
sys.exit('Nach 8 Versuchen nicht veröffentlicht:\n' + out)
