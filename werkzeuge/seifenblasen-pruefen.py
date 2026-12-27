# Prüft die Regeln von "Seifenblasen" und lässt den Test-Automaten jede Stufe oft spielen.
# Aufruf:  python werkzeuge/seifenblasen-pruefen.py [Spiele je Stufe]
# Braucht Microsoft Edge oder Chrome (ohne Fenster, ohne Netz). Endet mit 0 nur bei "GESAMT: OK".
import html, os, pathlib, re, shutil, subprocess, sys, tempfile

wurzel = pathlib.Path(__file__).resolve().parent.parent
anzahl = int(sys.argv[1]) if len(sys.argv) > 1 else 200
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)),
               None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

with tempfile.TemporaryDirectory(prefix='blasentest-', ignore_cleanup_errors=True) as ordner:
    seite = pathlib.Path(ordner, 'test.html')
    logik = (wurzel / 'spiele/seifenblasen/logik.js').read_text(encoding='utf-8')
    test = (wurzel / 'werkzeuge/seifenblasen-pruefen.js').read_text(encoding='utf-8')
    seite.write_text('<!DOCTYPE html><meta charset="utf-8"><pre id="aus"></pre>'
                     '<script>window.ANZAHL = %d;\n%s</script>\n<script>try {\n%s\n} catch (e) '
                     '{ document.getElementById("aus").textContent += "GESAMT: FEHLER " + e.stack; }</script>'
                     % (anzahl, logik, test), encoding='utf-8')
    lauf = subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil',
                           '--dump-dom', seite.as_uri()], capture_output=True, timeout=900)

treffer = re.search(r'<pre id="aus">(.*?)</pre>', lauf.stdout.decode('utf-8', 'replace'), re.S)
text = html.unescape(treffer.group(1)) if treffer else 'GESAMT: FEHLER (keine Ausgabe)'
sys.stdout.reconfigure(encoding='utf-8')
print(text.strip())
sys.exit(0 if 'GESAMT: OK' in text else 1)
