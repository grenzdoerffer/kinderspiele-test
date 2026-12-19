# Prüfwerkzeug für Liedeinträge des Rhythmusspiels.
# Die Zahlen und das Urteil kommen von diesem Programm, nicht von der KI, die das Lied schreibt.
#
# Aufruf (im Ordner C:\SPIELE):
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
# Ausgabe: Zeilen mit "OK:", "WARNUNG:", "FEHLER:", "ZAHL:" und am Ende "GESAMT: OK" oder "GESAMT: NICHT OK".
# Beendet sich mit 0 nur bei "GESAMT: OK". Braucht Python 3 und Microsoft Edge oder Chrome (nur zum Lesen
# der Datei und für den Automaten, nichts wird veröffentlicht oder verändert).
import argparse, datetime, http.server, json, os, pathlib, re, shutil, socketserver, subprocess
import sys, tempfile, threading, time

WURZEL = pathlib.Path(__file__).resolve().parent.parent
SPIEL_LIEDER = WURZEL / 'spiele' / 'rhythmus' / 'lieder.js'
LIED_KEY = 'kinderspiele.rhythmus.lied'
TASTEN = ['D', 'F', 'J', 'K']
ERLAUBT = {'id', 'name', 'tempo', 'einzaehlen', 'zuordnung', 'begleitung', 'melodie', 'hintergrund'}
OPTIONAL = {'hintergrund'}   # darf fehlen
HINTERGRUENDE = {'sterne', 'winter'}   # müssen in spiele/rhythmus/hintergruende.js gezeichnet werden
BEG_ERLAUBT = {'stil', 'akkorde', 'takt'}
STILE = {'feierlich', 'flott', 'wiegend'}   # 'wiegend' = Wiegenlied im 3/4-Takt, verlangt takt 3
TON = re.compile(r'^([CDEFGAHB])(\d)$')
NOTE = re.compile(r'^([CDEFGAHB]\d):(\d+(?:\.\d+)?)(?:@(\d))?$')
AKKORD = re.compile(r'^([CDEFGAHB])(#|b)?(m)?(7)?:(\d+(?:\.\d+)?)$')
BERICHT = re.compile(r'^(\d{4})-(\d{2})-(\d{2})_(\d{4})_[a-z0-9]+(-[a-z0-9]+)*\.md$')
SPUREN = 4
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
try { senden({lieder: JSON.parse(JSON.stringify(LIEDER))}); } catch (e) { senden({fehler: 'LIEDER nicht gefunden: ' + e.message}); }
</script>'''

AUTOMAT_HTML = '''<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><script>
const q = new URLSearchParams(location.search);
const TASTEN = %s;
function senden(o){ fetch('/__ergebnis', {method:'POST', body: JSON.stringify(o)}); }
const warte = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
async function lauf() {
  localStorage.setItem(%s, q.get('id'));
  const f = document.createElement('iframe');
  f.style.cssText = 'border:0;width:100vw;height:100vh';
  f.src = '/spiele/rhythmus/index.html?test=1';
  document.body.appendChild(f);
  await new Promise(function (r) { f.onload = r; });
  const w = f.contentWindow, d = f.contentDocument;
  let t = 0;
  while (d.getElementById('start-knopf').disabled && t++ < 300) await warte(100);
  if (d.getElementById('start-knopf').disabled) return senden({fehler: 'Start-Knopf wurde nie frei'});
  const T = w.__rhythmusTest;
  d.getElementById('start-knopf').click();
  t = 0;
  while (T.phase() !== 'spiel' && t++ < 100) await warte(50);
  if (T.phase() !== 'spiel') return senden({fehler: 'Spiel startete nicht'});
  const noten = T.noten();
  const getippt = new Array(noten.length).fill(false);
  const ende = Date.now() + parseFloat(q.get('max')) * 1000;
  while (T.phase() === 'spiel' && Date.now() < ende) {
    const z = T.zeit();
    for (let i = 0; i < noten.length; i++) {
      if (!getippt[i] && z >= noten[i].zeit) {
        getippt[i] = true;
        w.dispatchEvent(new w.KeyboardEvent('keydown', {key: TASTEN[noten[i].spur]}));
        w.dispatchEvent(new w.KeyboardEvent('keyup', {key: TASTEN[noten[i].spur]}));
      }
    }
    await warte(1);
  }
  if (T.phase() === 'spiel') { await warte(500); }
  senden({
    phase: T.phase(), anzahl: noten.length, getippt: getippt.filter(Boolean).length,
    ergebnisse: noten.map(function (n) { return n.ergebnis; }),
    punkte: T.punkte(), fehler_im_spiel: w.__fehler || []
  });
}
lauf().catch(function (e) { senden({fehler: String(e)}); });
</script>''' % (json.dumps(TASTEN), json.dumps(LIED_KEY))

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

def im_browser(srv, seite, warten):
    exe = browser_finden()
    if not exe: return {'fehler': 'Weder Edge noch Chrome gefunden'}
    srv.ergebnis = None; srv.ereignis.clear()
    profil = tempfile.mkdtemp(prefix='liedtest-')
    cmd = [exe, '--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1180,820',
           '--autoplay-policy=no-user-gesture-required', '--user-data-dir=' + profil,
           'http://127.0.0.1:%d%s' % (srv.port, seite)]
    p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        if not srv.ereignis.wait(warten): return {'fehler': 'Keine Antwort vom Browser nach %d s' % warten}
        return srv.ergebnis
    finally:
        p.terminate()
        try: p.wait(10)
        except Exception: p.kill()
        shutil.rmtree(profil, ignore_errors=True)

# ---------- Prüfungen ----------
def melodie_lesen(text):
    """-> (Liste von (ton, laenge, spur_oder_None), Liste von Fehlertexten)"""
    noten, probleme = [], []
    teile = text.split()
    if not teile: probleme.append('Melodie ist leer')
    for i, t in enumerate(teile, 1):
        m = NOTE.match(t)
        if not m: probleme.append('Note %d "%s" hat nicht die Form Ton:Länge oder Ton:Länge@Spur' % (i, t)); continue
        ton, laenge = m.group(1), float(m.group(2))
        spur = int(m.group(3)) if m.group(3) is not None else None
        if laenge <= 0: probleme.append('Note %d "%s": Länge muss größer als 0 sein' % (i, t)); continue
        if spur is not None and not (0 <= spur < SPUREN):
            probleme.append('Note %d "%s": Spur %d gibt es nicht (erlaubt 0 bis %d)' % (i, t, spur, SPUREN - 1)); continue
        noten.append((ton, laenge, spur))
    return noten, probleme

def hinweis_warn(t): hinweis('(fertiges Lied, keine Warnung) ' + t)

def lied_pruefen(l, args):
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
        noten, probleme = melodie_lesen(l['melodie'])
        for p in probleme: fehler('Melodie: ' + p)
        if not probleme: ok('Melodie lesbar: %d Noten' % len(noten))
        bs = [i for i, (ton, _, _) in enumerate(noten, 1) if ton[0] == 'B']
        if bs:
            hinweis('B ist einen Halbton tiefer als H, ist das gewollt? (Noten %s: %s)'
                    % (', '.join(str(i) for i in bs[:10]) + (' ...' if len(bs) > 10 else ''),
                       ', '.join(sorted({noten[i - 1][0] for i in bs}))))
        for i, (ton, _, _) in enumerate(noten, 1):
            if not (3 <= int(ton[1]) <= 5):
                fehler('Note %d (%s): Oktave %s liegt außerhalb von 3 bis 5 (dafür gibt es keine Klavieraufnahmen)' % (i, ton, ton[1]))
    elif 'melodie' in l: fehler('melodie muss ein Text sein')

    # Zuordnung
    karte = None
    z = l.get('zuordnung')
    if 'zuordnung' in l:
        if isinstance(z, dict) and str(SPUREN) in {str(k) for k in z} :
            karte = z.get(str(SPUREN), z.get(SPUREN))
            if not isinstance(karte, dict): fehler('zuordnung[4] muss eine Zuordnung Ton -> Spur sein'); karte = None
            else:
                schlecht = [(k, v) for k, v in karte.items() if not (TON.match(k) and isinstance(v, int) and 0 <= v < SPUREN)]
                for k, v in schlecht: fehler('zuordnung[4]: "%s": %r ist keine gültige Tonangabe oder Spur (0 bis 3)' % (k, v))
                if not schlecht: ok('Zuordnung für 4 Spuren gültig')
                if set(karte.values()) and len(set(karte.values())) < SPUREN and not schlecht:
                    warn('Zuordnung nutzt nur %d von 4 Spuren (nach Tonhöhe)' % len(set(karte.values())))
        else: fehler('zuordnung braucht einen Eintrag für 4 Spuren')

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
            ak = b.get('akkorde')
            if not isinstance(ak, str) or not ak.split(): fehler('begleitung.akkorde fehlt oder ist leer')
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

    # Zuordnung deckt alle Töne ab, Spurenliste
    spuren = []
    if noten:
        for i, (ton, laenge, spur) in enumerate(noten, 1):
            if spur is not None: spuren.append(spur)
            elif karte and ton in karte and isinstance(karte[ton], int): spuren.append(karte[ton])
            else:
                spuren.append(None)
                if karte is not None: fehler('Note %d (%s): Ton fehlt in der Zuordnung und hat kein @Spur' % (i, ton))

    # Zahlen
    if noten:
        summe = sum(n[1] for n in noten)
        zahl('Noten gesamt: %d' % len(noten))
        if None not in spuren:
            je = [spuren.count(s) for s in range(SPUREN)]
            zahl('Noten je Spur: ' + ', '.join('Spur %d (%s): %d' % (s, ['links', 'zweite', 'dritte', 'rechts'][s], je[s]) for s in range(SPUREN)))
        zahl('Melodie: %s Schläge' % zahlfmt(summe))
        if isinstance(l.get('tempo'), (int, float)) and l['tempo'] > 0:
            sek = 60.0 / l['tempo']
            ein = l['einzaehlen'] if isinstance(l.get('einzaehlen'), int) else 0
            zahl('Dauer der Melodie: %s Sekunden bei Tempo %s (mit Einzählen %s Sekunden)' % (zahlfmt(summe * sek), zahlfmt(l['tempo']), zahlfmt((summe + ein) * sek)))
        if akk_summe is not None:
            if abs(akk_summe - summe) < 1e-9: ok('Akkorde (%s Schläge) passen genau zur Melodie' % zahlfmt(akk_summe))
            elif akk_summe < summe: fehler('Akkorde enden zu früh: %s Schläge Akkorde, aber %s Schläge Melodie' % (zahlfmt(akk_summe), zahlfmt(summe)))
            else: warn('Akkorde sind länger als die Melodie: %s statt %s Schläge' % (zahlfmt(akk_summe), zahlfmt(summe)))

        # Spielbarkeit
        if None not in spuren and isinstance(l.get('tempo'), (int, float)) and l['tempo'] > 0:
            sek = 60.0 / l['tempo']
            gesamt = len(noten)
            for s in range(SPUREN):
                anteil = spuren.count(s) / gesamt
                if anteil > MAX_ANTEIL:
                    warn('Spur %d trägt %d von %d Noten (%d %%), mehr als %d %%' % (s, spuren.count(s), gesamt, round(anteil * 100), round(MAX_ANTEIL * 100)))
            start, t = [], 0.0
            for _, laenge, _ in noten: start.append(t); t += laenge
            letzte = {}
            schnell = 0
            for i in range(gesamt):
                s = spuren[i]
                if s in letzte:
                    abst = (start[i] - start[letzte[s]]) * sek
                    if abst < MIN_ABSTAND - 1e-9:
                        schnell += 1
                        warn('Note %d (%s) und Note %d (%s) liegen beide auf Spur %d, nur %s Sekunden auseinander (%s Tipps pro Sekunde, mehr als %d)'
                             % (letzte[s] + 1, noten[letzte[s]][0], i + 1, noten[i][0], s, zahlfmt(abst), zahlfmt(1 / abst), round(1 / MIN_ABSTAND)))
                letzte[s] = i
            if not zaehle('HINWEIS: (fertiges') and not schnell and all(spuren.count(s) / gesamt <= MAX_ANTEIL for s in range(SPUREN)):
                ok('Spielbarkeit: keine Spur über %d %% der Noten, keine Taste schneller als %d-mal pro Sekunde' % (round(MAX_ANTEIL * 100), round(1 / MIN_ABSTAND)))
    return noten

def soll_vergleichen(noten, soll_text):
    soll, probleme = melodie_lesen(soll_text)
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
            noten = lied_pruefen(l, args)
            soll = args.soll
            if args.soll_datei: soll = pathlib.Path(args.soll_datei).read_text(encoding='utf-8')
            if soll is not None and noten: soll_vergleichen(noten, soll)
            if args.ohne_automat: warn('Automat übersprungen (--ohne-automat): das Lied ist nicht im Spiel getestet')
            elif zaehle('FEHLER') : hinweis('Automat nicht gestartet, weil die Datei schon Fehler hat')
            else:
                dauer = (sum(n[1] for n in noten) + l['einzaehlen']) * 60.0 / l['tempo']
                a = im_browser(srv, '/__automat.html?id=%s&max=%d' % (l['id'], int(dauer + 20)), int(dauer + 90))
                automat_auswerten(a, noten)
        finally:
            srv.stop()
    ausgabe()

def spiel_lieder(srv):
    """Ids der Lieder, die schon im Spiel sind (aus der echten lieder.js, nur per Textsuche)."""
    t = SPIEL_LIEDER.read_text(encoding='utf-8')
    return [{'id': i} for i in re.findall(r"^\s*id:\s*'([^']+)'", t, re.M)]

def automat_auswerten(a, noten):
    if 'fehler' in a: fehler('Automat im Spiel: ' + a['fehler']); return
    erg = a['ergebnisse']
    treffer = [i for i, e in enumerate(erg) if e in ('super', 'gut')]
    zahl('Automat: %d von %d Noten getroffen (super %d, gut %d, daneben %d, nicht getippt %d)'
         % (len(treffer), a['anzahl'], erg.count('super'), erg.count('gut'), erg.count('daneben'), erg.count(None)))
    if a['phase'] != 'ende': fehler('Automat: das Lied lief nicht bis zum Ergebnisschirm (Phase "%s")' % a['phase'])
    schlecht = [i for i in range(len(erg)) if i not in treffer]
    for i in schlecht[:20]:
        n = noten[i] if i < len(noten) else ('?', 0, None)
        fehler('Automat: Note %d (%s) nicht getroffen (Ergebnis: %s)' % (i + 1, n[0], erg[i] or 'nicht getippt'))
    if len(schlecht) > 20: fehler('Automat: und %d weitere Noten nicht getroffen' % (len(schlecht) - 20))
    if a['fehler_im_spiel']: fehler('Automat: Fehlermeldungen im Spiel: ' + ' | '.join(a['fehler_im_spiel'][:5]))
    if not schlecht and a['phase'] == 'ende' and not a['fehler_im_spiel']:
        ok('Automat: alle %d Noten treffbar, keine Fehlermeldungen im Spiel' % a['anzahl'])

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
