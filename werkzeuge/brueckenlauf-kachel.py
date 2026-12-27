# Baut die Kachel vom Brückenlauf (720 x 960) aus dem Brett und den Zeichnungen des Spiels, mit Edge ohne Fenster.
# Aufruf: python werkzeuge/brueckenlauf-kachel.py      -> spiele/brueckenlauf/kachel.webp
import pathlib, subprocess, tempfile
from PIL import Image
W = pathlib.Path(__file__).resolve().parent.parent / 'spiele' / 'brueckenlauf'
EDGE = next(p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe') if pathlib.Path(p).exists())
HTML = f'''<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><canvas width="1440" height="1920" style="width:720px;height:960px;display:block"></canvas>
<script src="{(W / 'brett.js').as_uri()}"></script><script src="{(W / 'malen.js').as_uri()}"></script><img id="b" src="{(W / 'brett.webp').as_uri()}" style="display:none"><script>
onload = () => {{ const c = document.querySelector('canvas').getContext('2d'), M = BL.Malen, z = 1440 / 600;
  c.scale(z, z); c.translate(-576, -215); c.drawImage(document.getElementById('b'), 0, 0, 1752, 1060);
  const gross = (x, y, s, h) => {{ c.save(); c.translate(x, y); c.scale(1.75, 1.75); M.figur(c, 0, 0, s, h, 0); c.restore(); }};
  gross(669, 530, 0, 0); gross(800, 530, 2, 0); gross(952, 512, 1, .55); gross(1083, 530, 3, 0);
  M.wuerfel(c, 790, 335, 62, 6, {{ gier: -.3, roll: .35, achse: .5 }}); M.wuerfel(c, 965, 350, 62, 5, {{ gier: .35, roll: .4, achse: 2.2 }}); }};
</script>'''
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    t = pathlib.Path(t); (t / 'k.html').write_text(HTML, encoding='utf-8')
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--force-device-scale-factor=2', '--window-size=720,1100', f'--user-data-dir={t / "p"}', '--virtual-time-budget=4000', f'--screenshot={t / "k.png"}', (t / 'k.html').as_uri()], timeout=60, capture_output=True)
    Image.open(t / 'k.png').convert('RGB').crop((0, 0, 1440, 1920)).resize((720, 960), Image.LANCZOS).save(W / 'kachel.webp', quality=86, method=6)
