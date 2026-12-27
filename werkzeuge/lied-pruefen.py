# Prüfwerkzeug für Liedeinträge des Rhythmusspiels.
# Die Zahlen und das Urteil kommen von diesem Programm, nicht von der KI, die das Lied schreibt.
#
# Aufruf (im Ordner C:\Online-Spiele\SPIELE-RHYTHMUS):
#   python werkzeuge/lied-pruefen.py DATEI [--soll "E4:1 E4:1 ..." | --soll-datei NOTEN.txt]
#                                    [--lied ID] [--bericht BERICHT.md] [--ohne-automat]
#
#   DATEI          Lied-Datei (Format wie lieder.js: const LIEDER = [ { ... } ];), genau ein Eintrag.
#   --soll         Vorgegebene Notenliste ("Ton:Länge ..."); jede Abweichung der Melodie wird einzeln genannt.
#   --lied ID      Nur für fertige Lieder im Spiel (spiele/rhythmus/lieder.js): prüft diesen einen Eintrag
#                  der Sammlung. Die Regel "nur ein Eintrag" gilt dann nicht.
#   --bericht      Prüft den Dateinamen des Berichts (JJJJ-MM-TT_HHMM_kurzer-titel.md, heutiges Datum).
#   --ohne-automat Überspringt den Durchlauf im Spiel (dann gilt das Ergebnis nicht als vollständig).
#
# Geprüft wird jedes Lied in allen Stufen aus STUFEN (spiele/rhythmus/lieder.js), derzeit "5 Tasten"
# und Klavier: Zuordnung und "@Spur"-Angaben je Tastenzahl, Spielbarkeit und Automat je Stufe.
# Stufe Klavier (klaviatur: true): keine Zuordnung und keine Spurregeln; der Automat tippt die Klaviertasten
# an und muss jede Note mit "super" treffen.
#
# Ausgabe: Zeilen mit "OK:", "WARNUNG:", "FEHLER:", "ZAHL:" und am Ende "GESAMT: OK" oder "GESAMT: NICHT OK".
# Beendet sich mit 0 nur bei "GESAMT: OK". Braucht Python 3 und Microsoft Edge oder Chrome (nur zum Lesen
# der Datei und für den Automaten, nichts wird veröffentlicht oder verändert).
import argparse, datetime, http.server, json, os, pathlib, re, shutil, socketserver, subprocess
import sys, tempfile, threading, time, urllib.parse

WURZEL = pathlib.Path(__file__).resolve().parent.parent
SPIEL_LIEDER = WURZEL / 'spiele' / 'rhythmus' / 'lieder.js'
LIED_KEY = 'kinderspiele.rhythmus.lied'
STUFE_KEY = 'kinderspiele.rhythmus.stufe'
STROPHEN_KEY = 'kinderspiele.rhythmus.strophen'
ERLAUBT = {'id', 'name', 'tempo', 'einzaehlen', 'zuordnung', 'begleitung', 'melodie', 'hintergrund', 'text', 'gruppe', 'linke'}
OPTIONAL = {'hintergrund', 'text', 'gruppe', 'linke'}   # darf fehlen
HINTERGRUENDE = {'sterne', 'winter'}   # müssen in spiele/rhythmus/hintergruende.js gezeichnet werden
BEG_ERLAUBT = {'stil', 'akkorde', 'takt', 'auftakt', 'pedal'}
STILE = {'feierlich', 'flott', 'wiegend', 'linke-hand'}   # 'wiegend' = Wiegenlied im 3/4-Takt, verlangt takt 3
TON = re.compile(r'^([CDEFGAHB]#?)(\d)$')
NOTE = re.compile(r'^([CDEFGAHB]#?\d):(\d+(?:\.\d+)?)(?:@(\d=\d(?:,\d=\d)*))?$')
LINKE = re.compile(r'^(P|[CDEFGAHB]#?\d(?:\+[CDEFGAHB]#?\d)*):(\d+(?:\.\d+)?)$')   # linke Hand, P = Pause, + = zugleich
AKKORD = re.compile(r'^([CDEFGAHB])(#|b)?(m)?(7)?:(\d+(?:\.\d+)?)$')
BERICHT = re.compile(r'^(\d{4})-(\d{2})-(\d{2})_(\d{4})_[a-z0-9]+(-[a-z0-9]+)*\.md$')
MAX_ANTEIL = 0.45          # eine Spur darf höchstens etwa so viele Noten tragen
MIN_ABSTAND = 0.25         # Sekunden zwischen zwei Tipps derselben Taste (4 pro Sekunde)

zeilen = []
def ok(t): zeilen.append('OK: ' + t)
def fehler(t): zeilen.append('FEHLER: ' + t)
def warn(t): zeilen.append('WARNUNG: ' + t)
def zahl(t): zeilen.append('ZAHL: ' + t)
def hinweis(t): zeilen.append('HINWEIS: ' + t)
def zaehle(prefix): return sum(1 for z in zeilen if z.startswith(prefix))
def zahlfmt(x): return ('%g' % round(x, 3)).replace('.', ',')

# ---------- Server und Browser ----------
LESEN_HTML = '''<!DOCTYPE html><meta charset="utf-8"><body><script>
function senden(o){ fetch('/__ergebnis', {method:'POST', body: JSON.stringify(o)}); }
window.onerror = function (m, q, z) { senden({fehler: String(m) + ' (Zeile ' + z + ')'}); };
</script><script src="/spiele/rhythmus/lieder.js"></script><script>
try { senden({lieder: JSON.parse(JSON.stringify(LIEDER)), stufen: JSON.parse(JSON.stringify(STUFEN))}); } catch (e) { senden({fehler: 'LIEDER nicht gefunden: ' + e.message}); }
</script>'''

AUTOMAT_HTML = '''<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><script>
const q = new URLSearchParams(location.search);
function senden(o){ fetch('/__ergebnis', {method:'POST', body: JSON.stringify(o)}); }
const warte = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
async function lauf() {
  localStorage.setItem(%s, q.get('id'));
  localStorage.setItem(%s, q.get('stufe'));
  localStorage.setItem(%s, q.get('strophen'));
  const TASTEN = JSON.parse(q.get('tasten'));
  const f = document.createElement('iframe');
  f.style.cssText = 'border:0;width:100vw;height:100vh';
  f.src = '/spiele/rhythmus/index.html?test=1';
  document.body.appendChild(f);
  await new Promise(function (r) { f.onload = r; });
  const w = f.contentWindow, d = f.contentDocument;
  const T = w.__rhythmusTest;
  // Ein Tipp auf die Liedkachel öffnet die Auswahl, "Spielen" startet; sind die Töne noch nicht geladen, startet das Spiel danach selbst.
  const kachel = d.querySelector('.lied-knopf[data-id="' + q.get('id') + '"]');
  if (!kachel) return senden({fehler: 'Liedkachel fehlt'});
  kachel.click();
  // Danach die Auswahl (Hand, Tempo): kurz warten, sie nimmt Doppeltipps nicht an.
  await warte(500);
  d.getElementById('wahl-los').click();
  let t = 0;
  while (T.phase() !== 'spiel' && t++ < 700) await warte(50);
  if (T.phase() !== 'spiel') return senden({fehler: 'Spiel startete nicht'});
  const noten = T.noten();
  const klavier = q.get('klavier') === '1';
  const getippt = new Array(noten.length).fill(false);
  const ende = Date.now() + parseFloat(q.get('max')) * 1000;
  while (T.phase() === 'spiel' && Date.now() < ende) {
    const z = T.zeit();
    for (let i = 0; i < noten.length; i++) {
      if (!getippt[i] && z >= noten[i].zeit) {
        getippt[i] = true;
        if (klavier) {
          const k = d.querySelector('.ktaste[data-nr="' + noten[i].spur + '"]');
          if (!k) return senden({fehler: 'Klaviertaste ' + noten[i].spur + ' fehlt'});
          const o = {bubbles: true, pointerType: 'touch', pointerId: i + 1};
          k.dispatchEvent(new w.PointerEvent('pointerdown', o));
          k.dispatchEvent(new w.PointerEvent('pointerup', o));
          continue;
        }
        w.dispatchEvent(new w.KeyboardEvent('keydown', {key: TASTEN[noten[i].spur]}));
        w.dispatchEvent(new w.KeyboardEvent('keyup', {key: TASTEN[noten[i].spur]}));
      }
    }
    await warte(1);
  }
  if (T.phase() === 'spiel') { await warte(500); }
  senden({
    phase: T.phase(), stufe: T.stufe(), anzahl: noten.length, getippt: getippt.filter(Boolean).length,
    ergebnisse: noten.map(function (n) { return n.ergebnis; }), spuren: noten.map(function (n) { return n.spur; }),
    punkte: T.punkte(), fehler_im_spiel: w.__fehler || [],
    max: +d.getElementById('e-max').textContent, strophe: d.getElementById('strophe').textContent,
    rekorde: Object.keys(w.localStorage).filter(function (k) { return k.indexOf('.rekord.') > 0; })
  });
}
lauf().catch(function (e) { senden({fehler: String(e)}); });
</script>''' % (json.dumps(LIED_KEY), json.dumps(STUFE_KEY), json.dumps(STROPHEN_KEY))

FEHLERFANG = ('<script>window.__fehler=[];window.addEventListener("error",function(e){__fehler.push(String(e.message))});'
              'window.addEventListener("unhandledrejection",function(e){__fehler.push(String(e.reason))});</script>')

class Server:
    def __init__(self, lieder_js):
        self.lieder_js = lieder_js
        self.ergebnis = None
        self.ereignis = threading.Event()
        outer = self
        class H(http.server.SimpleHTTPRequestHandler):
            def __init__(s, *a, **k): super().__init__(*a, directory=str(WURZEL), **k)
            def log_message(s, *a): pass
            def end_headers(s):
                s.send_header('Cache-Control', 'no-store'); super().end_headers()
            def _senden(s, typ, text):
                b = text.encode('utf-8')
                s.send_response(200); s.send_header('Content-Type', typ + '; charset=utf-8')
                s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
            def do_GET(s):
                pfad = s.path.split('?')[0]
                if pfad == '/__lesen.html': return s._senden('text/html', LESEN_HTML)
                if pfad == '/__automat.html': return s._senden('text/html', AUTOMAT_HTML)
                if pfad == '/spiele/rhythmus/lieder.js': return s._senden('application/javascript', outer.lieder_js)
                if pfad == '/spiele/rhythmus/index.html':
                    t = (WURZEL / 'spiele/rhythmus/index.html').read_text(encoding='utf-8')
                    return s._senden('text/html', t.replace('<head>', '<head>' + FEHLERFANG, 1))
                return super().do_GET()
            def do_POST(s):
                n = int(s.headers.get('Content-Length', 0))
                try: outer.ergebnis = json.loads(s.rfile.read(n).decode('utf-8'))
                except Exception as e: outer.ergebnis = {'fehler': 'Antwort unlesbar: %s' % e}
                s.send_response(204); s.end_headers(); outer.ereignis.set()
        class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
            daemon_threads = True
        self.httpd = S(('127.0.0.1', 0), H)
        self.port = self.httpd.server_address[1]
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
    def stop(self): self.httpd.shutdown()

def browser_finden():
    for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
              r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
              r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe']:
        if os.path.exists(p): return p
    return shutil.which('msedge') or shutil.which('chrome')

def job_anlegen(p):
    """Windows: bindet den Browser an einen Job. Alle seine Folgeprozesse gehören dazu (auch wenn Edge
    sich selbst neu startet), und Windows beendet sie, sobald der Job geschlossen wird, auch dann,
    wenn dieses Werkzeug hart abgebrochen wird. -> Griff zum Job oder None."""
    if os.name != 'nt': return None
    import ctypes
    from ctypes import wintypes
    class BASIS(ctypes.Structure):
        _fields_ = [('a', ctypes.c_int64), ('b', ctypes.c_int64), ('flags', wintypes.DWORD),
                    ('c', ctypes.c_size_t), ('d', ctypes.c_size_t), ('e', wintypes.DWORD),
                    ('f', ctypes.c_size_t), ('g', wintypes.DWORD), ('h', wintypes.DWORD)]
    class GRENZEN(ctypes.Structure):
        _fields_ = [('basis', BASIS), ('io', ctypes.c_uint64 * 6), ('speicher', ctypes.c_size_t * 4)]
    k = ctypes.WinDLL('kernel32', use_last_error=True)
    k.CreateJobObjectW.restype = wintypes.HANDLE
    k.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
    k.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    k.CloseHandle.argtypes = [wintypes.HANDLE]
    job = k.CreateJobObjectW(None, None)
    g = GRENZEN(); g.basis.flags = 0x2000   # KILL_ON_JOB_CLOSE
    if (job and k.SetInformationJobObject(job, 9, ctypes.byref(g), ctypes.sizeof(g))
            and k.AssignProcessToJobObject(job, int(p._handle))):
        return job
    print('HINWEIS: Test-Browser konnte nicht an einen Job gebunden werden (Fehler %d)' % ctypes.get_last_error())
    if job: k.CloseHandle(job)
    return None

def job_schliessen(job):
    if job:
        import ctypes
        from ctypes import wintypes
        k = ctypes.WinDLL('kernel32'); k.CloseHandle.argtypes = [wintypes.HANDLE]; k.CloseHandle(job)

def im_browser(srv, seite, warten):
    exe = browser_finden()
    if not exe: return {'fehler': 'Weder Edge noch Chrome gefunden'}
    srv.ergebnis = None; srv.ereignis.clear()
    profil = tempfile.mkdtemp(prefix='liedtest-')
    cmd = [exe, '--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1180,820',
           '--autoplay-policy=no-user-gesture-required', '--user-data-dir=' + profil,
           'http://127.0.0.1:%d%s' % (srv.port, seite)]
    p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    job = job_anlegen(p)
    try:
        if not srv.ereignis.wait(warten): return {'fehler': 'Keine Antwort vom Browser nach %d s' % warten}
        return srv.ergebnis
    finally:
        # Alle Browser-Prozesse beenden: sonst bleiben sie liegen und verfälschen spätere Läufe.
        if job: job_schliessen(job)
        elif os.name == 'nt': subprocess.run(['taskkill', '/F', '/T', '/PID', str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else: p.terminate()
        try: p.wait(10)
        except Exception: p.kill()
        shutil.rmtree(profil, ignore_errors=True)

# ---------- Prüfungen ----------
def melodie_lesen(text, anzahlen=(5,)):
    """-> (Liste von (ton, laenge, eigene), Liste von Fehlertexten);
    eigene = {Tastenzahl: Spur} aus "@5=2" oder None. anzahlen = die Tastenzahlen der Stufen."""
    noten, probleme = [], []
    teile = text.split()
    if not teile: probleme.append('Melodie ist leer')
    for i, t in enumerate(teile, 1):
        m = NOTE.match(t)
        if not m:
            if re.match(r'^[CDEFGAHB]\d:\d+(?:\.\d+)?@\d$', t):
                probleme.append('Note %d "%s": "@Spur" ohne Tastenzahl gilt für alle Stufen; bitte je Tastenzahl schreiben, z. B. @5=2' % (i, t))
            else:
                probleme.append('Note %d "%s" hat nicht die Form Ton:Länge oder Ton:Länge@5=Spur' % (i, t))
            continue
        ton, laenge = m.group(1), float(m.group(2))
        if laenge <= 0: probleme.append('Note %d "%s": Länge muss größer als 0 sein' % (i, t)); continue
        eigene, schlecht = None, False
        if m.group(3) is not None:
            eigene = {}
            for kv in m.group(3).split(','):
                n, sp = (int(x) for x in kv.split('='))
                if n not in anzahlen:
                    probleme.append('Note %d "%s": für %d Tasten gibt es keine Stufe (vorhanden: %s)' % (i, t, n, ', '.join(str(a) for a in anzahlen))); schlecht = True
                elif n in eigene:
                    probleme.append('Note %d "%s": Tastenzahl %d kommt doppelt vor' % (i, t, n)); schlecht = True
                elif not (0 <= sp < n):
                    probleme.append('Note %d "%s": Spur %d gibt es bei %d Tasten nicht (erlaubt 0 bis %d)' % (i, t, sp, n, n - 1)); schlecht = True
                else: eigene[n] = sp
        if schlecht: continue
        noten.append((ton, laenge, eigene))
    return noten, probleme

def hinweis_warn(t): hinweis('(fertiges Lied, keine Warnung) ' + t)

HALBTON = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'H': 11, 'B': 10}
def halbton_nr(ton): return 60 + HALBTON[ton[0]] + (1 if '#' in ton else 0) + (int(ton[-1]) - 4) * 12
def ist_weiss(nr): return nr % 12 in (0, 2, 4, 5, 7, 9, 11)

def klavier_bereich(noten):
    """Wie im Spiel: tiefster bis höchster Ton, je eine weiße Taste Rand, mindestens 8 weiße Tasten."""
    nrs = [halbton_nr(n[0]) for n in noten]
    tief, hoch = min(nrs), max(nrs)
    a, b = tief - 1, hoch + 1
    while not ist_weiss(a): a -= 1
    while not ist_weiss(b): b += 1
    weiss = lambda: sum(1 for n in range(a, b + 1) if ist_weiss(n))
    oben = True
    while weiss() < 8:
        if oben:
            b += 1
            while not ist_weiss(b): b += 1
        else:
            a -= 1
            while not ist_weiss(a): a -= 1
        oben = not oben
    ton = lambda nr: next(t for t, _, _ in noten if halbton_nr(t) == nr)
    schwarz = sorted({n[0] for n in noten if not ist_weiss(halbton_nr(n[0]))})
    zahl('Klavier: tiefster Ton %s, höchster Ton %s, %d weiße Tasten (mit Rand), Halbtöne (schwarze Tasten): %s'
         % (ton(tief), ton(hoch), weiss(), ', '.join(schwarz) if schwarz else 'keine'))

def lied_pruefen(l, args, stufen):
    warn = hinweis_warn if args.lied else globals()['warn']  # fertige, abgenommene Lieder: Spielbarkeit nur als Hinweis
    unbekannt = set(l.keys()) - ERLAUBT
    fehlend = ERLAUBT - OPTIONAL - set(l.keys())
    if unbekannt: fehler('Unbekannte Felder im Eintrag: %s' % ', '.join(sorted(unbekannt)))
    for f in sorted(fehlend):
        if f == 'begleitung': fehler('Feld "begleitung" fehlt (altes Format, Begleitung/Akkorde sind Pflicht)')
        else: fehler('Feld "%s" fehlt' % f)
    if not (unbekannt or fehlend): ok('Alle Felder des aktuellen Formats sind da, keine fremden Felder')

    if 'hintergrund' in l:
        if l['hintergrund'] in HINTERGRUENDE: ok('Hintergrund "%s"' % l['hintergrund'])
        else: fehler('hintergrund muss einer von %s sein' % ', '.join(sorted(HINTERGRUENDE)))
    else: hinweis('Kein Feld "hintergrund": das Spiel nimmt den Standard "sterne"')
    if isinstance(l.get('id'), str) and re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', l['id']): ok('id "%s" ist gültig' % l['id'])
    elif 'id' in l: fehler('id muss aus Kleinbuchstaben, Ziffern und Bindestrichen bestehen')
    if 'gruppe' in l and not (isinstance(l['gruppe'], str) and re.search(r'^  %s: \{ name:' % re.escape(l['gruppe']), SPIEL_LIEDER.read_text(encoding='utf-8'), re.M)):
        fehler('gruppe "%s" steht nicht in GRUPPEN (spiele/rhythmus/lieder.js)' % l['gruppe'])
    if 'name' in l and not (isinstance(l['name'], str) and l['name'].strip()): fehler('name ist leer')
    t = l.get('tempo')
    if 'tempo' in l:
        if isinstance(t, (int, float)) and not isinstance(t, bool) and 40 <= t <= 200: ok('Tempo %s Schläge pro Minute' % zahlfmt(t))
        else: fehler('tempo muss eine Zahl von 40 bis 200 sein')
    e = l.get('einzaehlen')
    if 'einzaehlen' in l:
        if isinstance(e, int) and not isinstance(e, bool) and 1 <= e <= 8: ok('Einzählen: %d Schläge' % e)
        else: fehler('einzaehlen muss eine ganze Zahl von 1 bis 8 sein')

    noten, probleme = ([], [])
    if isinstance(l.get('melodie'), str):
        noten, probleme = melodie_lesen(l['melodie'], anzahlen_von(stufen))
        for p in probleme: fehler('Melodie: ' + p)
        if not probleme: ok('Melodie lesbar: %d Noten' % len(noten))
        bs = [i for i, (ton, _, _) in enumerate(noten, 1) if ton[0] == 'B']
        if bs:
            hinweis('B ist einen Halbton tiefer als H, ist das gewollt? (Noten %s: %s)'
                    % (', '.join(str(i) for i in bs[:10]) + (' ...' if len(bs) > 10 else ''),
                       ', '.join(sorted({noten[i - 1][0] for i in bs}))))
        for i, (ton, _, _) in enumerate(noten, 1):
            if not (3 <= int(ton[-1]) <= 5):
                fehler('Note %d (%s): Oktave %s liegt außerhalb von 3 bis 5 (dafür gibt es keine Klavieraufnahmen)' % (i, ton, ton[-1]))
    elif 'melodie' in l: fehler('melodie muss ein Text sein')

    # Liedtext (optional): je Strophe genau so viele Blöcke wie Noten ("|" zählt nicht)
    if 'text' in l:
        tx = l['text']
        if not (isinstance(tx, list) and tx and all(isinstance(t, str) for t in tx)):
            fehler('text muss eine nicht leere Liste von Texten sein (ein Eintrag je Strophe)')
        elif noten:
            for si, t in enumerate(tx, 1):
                bloecke = [b for b in t.split() if b != '|']
                schlecht = [b for b in bloecke if b in ('-', '~') or '|' in b]
                if schlecht: fehler('Text, Strophe %d: ungültiger Block %s' % (si, ', '.join('"%s"' % b for b in schlecht[:5])))
                if len(bloecke) != len(noten):
                    fehler('Text, Strophe %d: %d Blöcke, aber %d Noten (%s)' % (si, len(bloecke), len(noten), 'es fehlen ' + str(len(noten) - len(bloecke)) if len(bloecke) < len(noten) else str(len(bloecke) - len(noten)) + ' zu viel'))
                elif not schlecht: ok('Text, Strophe %d: %d Blöcke passen zu %d Noten' % (si, len(bloecke), len(noten)))
    else: hinweis('Kein Feld "text": das Lied wird ohne Silben gespielt')

    # Zuordnung je Stufe (Tastenzahl)
    karten = {}
    z = l.get('zuordnung')
    if 'zuordnung' in l:
        if not isinstance(z, dict): fehler('zuordnung muss je Tastenzahl eine Zuordnung Ton -> Spur enthalten')
        else:
            for sid, st in stufen.items():
                if st.get('klaviatur'): continue
                n = st['spuren']
                karte = z.get(str(n), z.get(n))
                if not isinstance(karte, dict): fehler('zuordnung braucht einen Eintrag für %d Tasten (Stufe %s)' % (n, st['name'])); continue
                schlecht = [(k, v) for k, v in karte.items() if not (TON.match(k) and isinstance(v, int) and not isinstance(v, bool) and 0 <= v < n)]
                for k, v in schlecht: fehler('zuordnung[%d]: "%s": %r ist keine gültige Tonangabe oder Spur (0 bis %d)' % (n, k, v, n - 1))
                if schlecht: continue
                karten[sid] = karte
                ok('Zuordnung für %d Tasten (%s) gültig' % (n, st['name']))
                if len(set(karte.values())) < n:
                    warn('Zuordnung für %d Tasten nutzt nur %d von %d Spuren (nach Tonhöhe)' % (n, len(set(karte.values())), n))
            bekannt = {str(n) for n in anzahlen_von(stufen)}
            for k in z:
                if str(k) not in bekannt: fehler('zuordnung hat einen Eintrag für %s Tasten, aber keine Stufe dafür' % k)

    # Begleitung
    b = l.get('begleitung')
    akk_summe = None
    if 'begleitung' in l:
        if not isinstance(b, dict): fehler('begleitung muss ein Eintrag mit stil und akkorde sein')
        else:
            u = set(b.keys()) - BEG_ERLAUBT
            if u: fehler('begleitung: unbekannte Felder %s' % ', '.join(sorted(u)))
            if b.get('stil') in STILE: ok('Begleitstil "%s"' % b['stil'])
            else: fehler('begleitung.stil muss einer von %s sein' % ', '.join(sorted(STILE)))
            if b.get('stil') == 'wiegend':
                if b.get('takt') == 3: ok('Stil "wiegend" mit takt 3')
                else: fehler('Stil "wiegend" verlangt takt 3 (hier: %r)' % (b.get('takt'),))
            if 'takt' in b and not (isinstance(b['takt'], int) and 2 <= b['takt'] <= 8): fehler('begleitung.takt muss eine ganze Zahl von 2 bis 8 sein')
            if 'auftakt' in b:
                au, tk = b['auftakt'], b.get('takt', 4)
                if type(au) is int and type(tk) is int and 0 <= au < tk: ok('Auftakt %d Schläge (takt %d)' % (au, tk))
                else: fehler('begleitung.auftakt muss eine ganze Zahl von 0 bis takt - 1 sein (hier: %r)' % (au,))
            if 'pedal' in b and not (b['pedal'] is False and 'linke' in l): fehler('begleitung.pedal gibt es nur als false und nur zusammen mit "linke"')
            ak = b.get('akkorde')
            if (b.get('stil') == 'linke-hand') != ('linke' in l): fehler('Stil "linke-hand" und das Feld "linke" gehören zusammen')
            if 'linke' in l:
                if 'akkorde' in b: fehler('begleitung.akkorde und "linke" schließen sich aus')
                teile = l['linke'].split() if isinstance(l['linke'], str) else []
                schlecht = [t for t in teile if not LINKE.match(t)]
                tief = [t for t in teile if LINKE.match(t) and t[0] != 'P' and not all(2 <= int(x[-1]) <= 5 for x in t.split(':')[0].split('+'))]
                for t in schlecht: fehler('linke: "%s" hat nicht die Form Ton:Länge oder P:Länge' % t)
                for t in tief: fehler('linke: "%s" liegt außerhalb der Oktaven 2 bis 5' % t)
                if not teile: fehler('linke ist leer')
                elif not schlecht:
                    akk_summe = sum(float(t.split(':')[1]) for t in teile)
                    ok('Linke Hand lesbar: %d Töne, zusammen %s Schläge' % (sum(1 for t in teile if t[0] != 'P'), zahlfmt(akk_summe)))
            elif not isinstance(ak, str) or not ak.split(): fehler('begleitung.akkorde fehlt oder ist leer')
            else:
                summe, schlecht = 0.0, False
                for i, t in enumerate(ak.split(), 1):
                    m = AKKORD.match(t)
                    if not m: fehler('Akkord %d "%s" hat nicht die Form Name:Schläge (z. B. C, Am, G7, F#m, Bb)' % (i, t)); schlecht = True; continue
                    if float(m.group(5)) <= 0: fehler('Akkord %d "%s": Länge muss größer als 0 sein' % (i, t)); schlecht = True; continue
                    summe += float(m.group(5))
                if not schlecht:
                    akk_summe = summe
                    ok('Akkorde lesbar: %d Akkorde, zusammen %s Schläge' % (len(ak.split()), zahlfmt(summe)))

    # Spurenliste je Stufe: "@Spur" der Note für diese Tastenzahl, sonst Zuordnung nach Tonhöhe
    spuren = {}
    if noten:
        for sid, st in stufen.items():
            if st.get('klaviatur'):
                spuren[sid] = [halbton_nr(ton) for ton, _, _ in noten]
                continue
            n, karte, liste = st['spuren'], karten.get(sid), []
            for i, (ton, laenge, eigene) in enumerate(noten, 1):
                if eigene is not None and n in eigene: liste.append(eigene[n])
                elif karte and ton in karte: liste.append(karte[ton])
                else:
                    liste.append(None)
                    if karte is not None: fehler('Note %d (%s): bei %d Tasten fehlt der Ton in der Zuordnung und hat kein @Spur' % (i, ton, n))
            spuren[sid] = liste

    # Zahlen
    if noten:
        summe = sum(n[1] for n in noten)
        zahl('Noten gesamt: %d' % len(noten))
        for sid, st in stufen.items():
            sp = spuren[sid]
            if st.get('beideHaende') or st.get('nurLinke'): continue
            if st.get('klaviatur'): klavier_bereich(noten); continue
            if None in sp: continue
            n = st['spuren']
            je = [sp.count(x) for x in range(n)]
            zahl('Noten je Spur (%s, %d Tasten): ' % (st['name'], n) + ', '.join('Spur %d: %d' % (x, je[x]) for x in range(n)))
        zahl('Melodie: %s Schläge' % zahlfmt(summe))
        if isinstance(l.get('tempo'), (int, float)) and l['tempo'] > 0:
            sek = 60.0 / l['tempo']
            ein = l['einzaehlen'] if isinstance(l.get('einzaehlen'), int) else 0
            zahl('Dauer der Melodie: %s Sekunden bei Tempo %s (mit Einzählen %s Sekunden)' % (zahlfmt(summe * sek), zahlfmt(l['tempo']), zahlfmt((summe + ein) * sek)))
        if akk_summe is not None:
            if abs(akk_summe - summe) < 1e-9: ok(('Linke Hand' if 'linke' in l else 'Akkorde') + ' (%s Schläge) passen genau zur Melodie' % zahlfmt(akk_summe))
            elif akk_summe < summe: fehler('Akkorde enden zu früh: %s Schläge Akkorde, aber %s Schläge Melodie' % (zahlfmt(akk_summe), zahlfmt(summe)))
            else: warn('Akkorde sind länger als die Melodie: %s statt %s Schläge' % (zahlfmt(akk_summe), zahlfmt(summe)))

        # Spielbarkeit je Stufe
        if isinstance(l.get('tempo'), (int, float)) and l['tempo'] > 0:
            sek = 60.0 / l['tempo']
            gesamt = len(noten)
            start, t = [], 0.0
            for _, laenge, _ in noten: start.append(t); t += laenge
            for sid, st in stufen.items():
                sp = spuren[sid]
                if st.get('klaviatur') or None in sp: continue
                n, vorher = st['spuren'], zaehle('WARNUNG') + zaehle('HINWEIS: (fertiges')
                for x in range(n):
                    anteil = sp.count(x) / gesamt
                    if anteil > MAX_ANTEIL:
                        warn('%s: Spur %d trägt %d von %d Noten (%d %%), mehr als %d %%' % (st['name'], x, sp.count(x), gesamt, round(anteil * 100), round(MAX_ANTEIL * 100)))
                letzte = {}
                for i in range(gesamt):
                    x = sp[i]
                    if x in letzte:
                        abst = (start[i] - start[letzte[x]]) * sek
                        if abst < MIN_ABSTAND - 1e-9:
                            warn('%s: Note %d (%s) und Note %d (%s) liegen beide auf Spur %d, nur %s Sekunden auseinander (%s Tipps pro Sekunde, mehr als %d)'
                                 % (st['name'], letzte[x] + 1, noten[letzte[x]][0], i + 1, noten[i][0], x, zahlfmt(abst), zahlfmt(1 / abst), round(1 / MIN_ABSTAND)))
                    letzte[x] = i
                if zaehle('WARNUNG') + zaehle('HINWEIS: (fertiges') == vorher:
                    ok('Spielbarkeit %s (%d Tasten): keine Spur über %d %% der Noten, keine Taste schneller als %d-mal pro Sekunde' % (st['name'], n, round(MAX_ANTEIL * 100), round(1 / MIN_ABSTAND)))
    return noten, spuren

def stufen_name(st):
    return '%s (Klaviertastatur)' % st['name'] if st.get('klaviatur') else '%s (%d Tasten)' % (st['name'], st['spuren'])

def anzahlen_von(stufen):
    return tuple(st['spuren'] for st in stufen.values() if not st.get('klaviatur'))

def soll_vergleichen(noten, soll_text, stufen):
    soll, probleme = melodie_lesen(soll_text, anzahlen_von(stufen))
    for p in probleme: fehler('Vorgabe (--soll): ' + p)
    if probleme: return
    abw = 0
    gemeldet = [0]
    def fehler(t):
        gemeldet[0] += 1
        if gemeldet[0] <= 25: globals()['fehler'](t)
        elif gemeldet[0] == 26: globals()['fehler']('Melodie: weitere Abweichungen werden nicht einzeln aufgelistet (Gesamtzahl siehe unten)')
    for i in range(max(len(soll), len(noten))):
        s = soll[i] if i < len(soll) else None
        n = noten[i] if i < len(noten) else None
        if s is None: fehler('Melodie: Note %d (%s:%s) steht im Lied, aber nicht in der Vorgabe' % (i + 1, n[0], zahlfmt(n[1]))); abw += 1
        elif n is None: fehler('Melodie: Note %d (%s:%s) der Vorgabe fehlt im Lied' % (i + 1, s[0], zahlfmt(s[1]))); abw += 1
        elif (s[0], s[1]) != (n[0], n[1]):
            fehler('Melodie: Note %d soll %s:%s sein, ist aber %s:%s' % (i + 1, s[0], zahlfmt(s[1]), n[0], zahlfmt(n[1]))); abw += 1
    if not abw: ok('Melodie stimmt mit der Vorgabe überein (%d Noten, Ton und Länge)' % len(soll))
    else: zahl('Abweichungen von der Vorgabe: %d (Vorgabe %d Noten, Lied %d Noten)' % (abw, len(soll), len(noten)))

def bericht_pruefen(name):
    n = pathlib.Path(name).name
    m = BERICHT.match(n)
    if not m: fehler('Berichtsname "%s" hat nicht die Form JJJJ-MM-TT_HHMM_kurzer-titel.md' % n); return
    heute = datetime.date.today()
    try: d = datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError: fehler('Berichtsname "%s": das Datum gibt es nicht' % n); return
    if int(m.group(4)[:2]) > 23 or int(m.group(4)[2:]) > 59: fehler('Berichtsname "%s": die Uhrzeit %s gibt es nicht' % (n, m.group(4))); return
    if d != heute: fehler('Berichtsname "%s": Datum %s ist nicht das heutige Datum (%s)' % (n, d.isoformat(), heute.isoformat()))
    else: ok('Berichtsname "%s" hat das heutige Datum (%s)' % (n, heute.isoformat()))

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('datei', nargs='?')
    ap.add_argument('--soll'); ap.add_argument('--soll-datei')
    ap.add_argument('--lied'); ap.add_argument('--bericht')
    ap.add_argument('--ohne-automat', action='store_true')
    ap.add_argument('--strophen', type=int, default=1, choices=(1, 2, 3, 4), help='so viele Strophen spielt der Automat')
    args = ap.parse_args()
    if not args.datei and not args.bericht: ap.error('DATEI oder --bericht angeben')
    if args.bericht: bericht_pruefen(args.bericht)
    if args.datei:
        pfad = pathlib.Path(args.datei)
        print('Prüfe: ' + str(pfad))
        if not pfad.is_file(): fehler('Datei nicht gefunden: %s' % pfad); return ausgabe()
        text = pfad.read_text(encoding='utf-8')
        spieltext = SPIEL_LIEDER.read_text(encoding='utf-8')
        if args.lied: lieder_js = text
        else: lieder_js = spieltext[:spieltext.index('const LIEDER')] + '\n' + text
        srv = Server(lieder_js)
        try:
            r = im_browser(srv, '/__lesen.html', 60)
            if 'fehler' in r: fehler('Datei lässt sich nicht als Lied-Datei lesen: ' + r['fehler']); return ausgabe()
            eintraege = r['lieder']
            stufen = r.get('stufen')
            if not isinstance(stufen, dict) or not stufen: fehler('STUFEN fehlt in der Datei oder ist leer'); return ausgabe()
            stufen = dict(sorted(stufen.items(), key=lambda kv: (bool(kv[1].get('klaviatur')), kv[1]['spuren'])))
            ok('Stufen: ' + ', '.join(stufen_name(st) for st in stufen.values()))
            if not isinstance(eintraege, list): fehler('LIEDER ist keine Liste'); return ausgabe()
            if args.lied:
                gefunden = [e for e in eintraege if e.get('id') == args.lied]
                if not gefunden: fehler('Eintrag "%s" nicht in der Sammlung (vorhanden: %s)' % (args.lied, ', '.join(str(e.get('id')) for e in eintraege))); return ausgabe()
                hinweis('Eintrag "%s" aus der Spielsammlung (%d Einträge in der Datei), die Regel "nur ein Eintrag" gilt hier nicht' % (args.lied, len(eintraege)))
                l = gefunden[0]
            else:
                if len(eintraege) != 1:
                    fehler('Die Datei muss genau einen Liedeintrag enthalten, sie enthält %d' % len(eintraege))
                    if not eintraege: return ausgabe()
                else: ok('Die Datei enthält genau einen Liedeintrag')
                l = eintraege[0]
                bekannt = {e['id'] for e in spiel_lieder(srv)}
                if l.get('id') in bekannt: hinweis('id "%s" gibt es im Spiel schon; vor dem Einbauen eine eigene id wählen oder das alte Lied ersetzen' % l.get('id'))
            noten, spuren = lied_pruefen(l, args, stufen)
            soll = args.soll
            if args.soll_datei: soll = pathlib.Path(args.soll_datei).read_text(encoding='utf-8')
            if soll is not None and noten: soll_vergleichen(noten, soll, stufen)
            if args.ohne_automat: warn('Automat übersprungen (--ohne-automat): das Lied ist nicht im Spiel getestet')
            elif zaehle('FEHLER') : hinweis('Automat nicht gestartet, weil die Datei schon Fehler hat')
            else:
                dauer = (args.strophen * sum(n[1] for n in noten) + l['einzaehlen']) * 60.0 / l['tempo']
                zahl('Automat mit %d Strophe(n): Spieldauer %d Sekunden' % (args.strophen, round(dauer)))
                for sid, st in stufen.items():
                    if st.get('beideHaende') or st.get('nurLinke'):   # beide Hände oder nur die linke, nur bei Liedern mit "linke"
                        if 'linke' not in l: continue
                        nl = beide_haende(l, noten, args.strophen, not st.get('nurLinke')); d2 = dauer / st.get('tempoFaktor', 1)
                        seite = '/__automat.html?id=%s&stufe=%s&tasten=[]&klavier=1&max=%d&strophen=%d' % (l['id'], sid, int(d2 + 20), args.strophen)
                        a = im_browser(srv, seite, min(int(d2 + 90), 600))
                        automat_auswerten(a, nl, st, sid, [halbton_nr(x[0]) for x in nl])
                        strophen_auswerten(a, l, st, sid, len(nl) // args.strophen, args.strophen)
                        continue
                    seite = '/__automat.html?id=%s&stufe=%s&tasten=%s&klavier=%d&max=%d&strophen=%d' % (l['id'], sid, urllib.parse.quote(json.dumps(st['tasten'])), bool(st.get('klaviatur')), int(dauer + 20), args.strophen)
                    a = im_browser(srv, seite, min(int(dauer + 90), 600))  # hartes Limit: 10 Minuten je Lauf
                    n = args.strophen
                    automat_auswerten(a, noten * n, st, sid, spuren[sid] * n if spuren.get(sid) is not None else None)
                    strophen_auswerten(a, l, st, sid, len(noten), n)
        finally:
            srv.stop()
    ausgabe()

def beide_haende(l, noten, strophen, mit_rechter=True):
    """Noten beider Hände nach Zeit und Tonhöhe; treffen sich beide auf einer Taste, bleibt die rechte."""
    alle, start = {}, 0.0
    for _ in range(strophen):
        t = start
        for ton, laenge, _x in noten:
            if mit_rechter: alle[(round(t, 3), halbton_nr(ton))] = (ton, laenge, None)
            t += laenge
        ende, t = t, start
        for teil in l['linke'].split():
            namen, laenge = teil.split(':')
            if namen != 'P':
                for ton in namen.split('+'): alle.setdefault((round(t, 3), halbton_nr(ton)), (ton, float(laenge), None))
            t += float(laenge)
        start = ende
    return [alle[k] for k in sorted(alle)]

def spiel_lieder(srv):
    """Ids der Lieder, die schon im Spiel sind (aus der echten lieder.js, nur per Textsuche)."""
    t = SPIEL_LIEDER.read_text(encoding='utf-8')
    return [{'id': i} for i in re.findall(r"^\s*id:\s*'([^']+)'", t, re.M)]

def strophen_auswerten(a, l, st, sid, noten_je_strophe, n):
    """Höchstpunktzahl, Strophen-Anzeige und Rekord-Schlüssel nach dem Durchlauf."""
    if 'fehler' in a: return
    name = stufen_name(st)
    soll_key = 'kinderspiele.rhythmus.rekord.%s.%s' % (l['id'], sid) + ('.%d' % n if n > 1 else '')
    soll_text = 'Strophe %d von %d' % (n, n) if n > 1 else ''
    gut = True
    for was, ist, soll in (('Notenzahl', a['anzahl'], noten_je_strophe * n), ('Höchstpunktzahl', a['max'], 2 * noten_je_strophe * n),
                           ('Strophen-Anzeige', a['strophe'], soll_text), ('Rekord-Schlüssel', a['rekorde'], [soll_key])):
        if ist != soll: fehler('Automat %s: %s ist %r statt %r' % (name, was, ist, soll)); gut = False
    if gut: ok('Automat %s: %d Strophe(n), Höchstpunktzahl %d, Rekord unter eigenem Schlüssel' % (name, n, a['max']))

def automat_auswerten(a, noten, st, sid, spurliste):
    name = stufen_name(st)
    if 'fehler' in a: fehler('Automat %s: %s' % (name, a['fehler'])); return
    if a.get('stufe') != sid: fehler('Automat %s: das Spiel lief in Stufe "%s" statt "%s"' % (name, a.get('stufe'), sid)); return
    erg = a['ergebnisse']
    treffer = [i for i, e in enumerate(erg) if e in ('super', 'gut')]
    zahl('Automat %s: %d von %d Noten getroffen (super %d, gut %d, daneben %d, nicht getippt %d)'
         % (name, len(treffer), a['anzahl'], erg.count('super'), erg.count('gut'), erg.count('daneben'), erg.count(None)))
    if a['phase'] != 'ende': fehler('Automat %s: das Lied lief nicht bis zum Ergebnisschirm (Phase "%s")' % (name, a['phase']))
    if spurliste is not None and a.get('spuren') is not None and a['spuren'] != spurliste:
        fehler('Automat %s: die Spuren im Spiel weichen von der Zuordnung ab (Spiel: %s, Werkzeug: %s)' % (name, a['spuren'][:12], spurliste[:12]))
    schlecht = [i for i in range(len(erg)) if i not in treffer]
    for i in schlecht[:20]:
        n = noten[i] if i < len(noten) else ('?', 0, None)
        fehler('Automat %s: Note %d (%s) nicht getroffen (Ergebnis: %s)' % (name, i + 1, n[0], erg[i] or 'nicht getippt'))
    if len(schlecht) > 20: fehler('Automat %s: und %d weitere Noten nicht getroffen' % (name, len(schlecht) - 20))
    if a['fehler_im_spiel']: fehler('Automat %s: Fehlermeldungen im Spiel: ' % name + ' | '.join(a['fehler_im_spiel'][:5]))
    nur_super = True
    if st.get('klaviatur') and (erg.count('super') != a['anzahl'] or a['punkte']['daneben']):
        fehler('Automat %s: nicht alles "super" (super %d von %d, daneben %d)' % (name, erg.count('super'), a['anzahl'], a['punkte']['daneben'])); nur_super = False
    if not schlecht and nur_super and a['phase'] == 'ende' and not a['fehler_im_spiel']:
        ok('Automat %s: alle %d Noten treffbar, keine Fehlermeldungen im Spiel' % (name, a['anzahl']))

def ausgabe():
    for z in zeilen: print(z)
    f, w = zaehle('FEHLER'), zaehle('WARNUNG')
    if f == 0 and w == 0:
        print('GESAMT: OK'); code = 0
    else:
        print('GESAMT: NICHT OK (%d Fehler, %d Warnungen)' % (f, w)); code = 1
    sys.exit(code)

if __name__ == '__main__':
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    try: main()
    except SystemExit: raise
    except Exception as e:
        for z in zeilen: print(z)
        print('FEHLER: Das Prüfwerkzeug selbst ist abgestürzt: %r' % (e,))
        print('GESAMT: NICHT OK (Werkzeugfehler)')
        sys.exit(2)
