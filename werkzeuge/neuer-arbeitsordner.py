# Legt einen eigenen Arbeitsordner für ein Spiel an: eine frische Kopie des Repositorys auf main.
# Aufruf:  python werkzeuge/neuer-arbeitsordner.py orca      -> C:\Online-Spiele\SPIELE-ORCA
# Ein neues Spiel braucht danach nur seinen Ordner spiele/<name>/ (mit version.txt) und eine Kachel.
import sys as _s
_s.stdout.reconfigure(encoding="utf-8") if hasattr(_s.stdout,"reconfigure") else None
import os, re, subprocess, sys, pathlib

wurzel = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) != 2 or not re.fullmatch(r'[a-z0-9-]+', sys.argv[1]):
    sys.exit('Aufruf: python werkzeuge/neuer-arbeitsordner.py <spielname in Kleinbuchstaben>')
ziel = wurzel.parent / ('SPIELE-' + sys.argv[1].upper())
if ziel.exists():
    sys.exit('Gibt es schon: %s' % ziel)
env = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')


def git(*a, cwd=wurzel):
    r = subprocess.run(['git', *a], cwd=cwd, env=env, capture_output=True, text=True, timeout=300)
    if r.returncode:
        sys.exit('git %s: %s' % (' '.join(a), r.stderr.strip()))
    return r.stdout.strip()


url = git('remote', 'get-url', 'origin')
git('clone', '--branch', 'main', url, str(ziel), cwd=wurzel.parent)
for k in ('user.name', 'user.email'):
    w = subprocess.run(['git', 'config', k], cwd=wurzel, capture_output=True, text=True).stdout.strip()
    if w:
        git('config', k, w, cwd=ziel)
print('Angelegt: %s (Zweig main). Dort arbeiten, am Ende python werkzeuge/veroeffentlichen.py' % ziel)
