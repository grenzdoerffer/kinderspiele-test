# Rechnet die Bildteile der Wimmelbilder mit der lokalen Bild-KI (ComfyUI, Z-Image Turbo) in den Ordner roh/ (nicht im Repository).
# Aufruf: python werkzeuge/wimmelbild-erzeugen.py <szene> [kennung ...] [--saat N] [--n Anzahl]     Vorhandene Bilder werden übersprungen.
import importlib.util, json, pathlib, sys, time, urllib.parse, urllib.request
hier = pathlib.Path(__file__).resolve().parent
sp = importlib.util.spec_from_file_location('kat', hier / 'wimmelbild-katalog.py'); kat = importlib.util.module_from_spec(sp); sp.loader.exec_module(kat)
U = 'http://127.0.0.1:8188'
def ruf(p, d=None): return urllib.request.urlopen(urllib.request.Request(U + p, data=json.dumps(d).encode() if d else None, headers={'Content-Type': 'application/json'}), timeout=120).read()
def auftrag(name, text, b, h, n, saat):
    g = {"m": ["UNETLoader", {"unet_name": "z_image_turbo_bf16.safetensors", "weight_dtype": "default"}], "s": ["ModelSamplingAuraFlow", {"model": ["m", 0], "shift": 3.0}],
         "clip": ["CLIPLoader", {"clip_name": "qwen_3_4b.safetensors", "type": "lumina2", "device": "default"}], "vae": ["VAELoader", {"vae_name": "ae.safetensors"}],
         "pos": ["CLIPTextEncode", {"text": text, "clip": ["clip", 0]}], "neg": ["ConditioningZeroOut", {"conditioning": ["pos", 0]}],
         "leer": ["EmptySD3LatentImage", {"width": b, "height": h, "batch_size": n}],
         "k": ["KSampler", {"model": ["s", 0], "seed": saat, "steps": 8, "cfg": 1.0, "sampler_name": "res_multistep", "scheduler": "simple", "positive": ["pos", 0], "negative": ["neg", 0], "latent_image": ["leer", 0], "denoise": 1.0}],
         "bilder": ["VAEDecode", {"samples": ["k", 0], "vae": ["vae", 0]}], "raus": ["SaveImage", {"images": ["bilder", 0], "filename_prefix": "wimmelbild/" + name}]}
    return json.loads(ruf('/prompt', {"front": vorn, "prompt": {k: {"class_type": v[0], "inputs": v[1]} for k, v in g.items()}}))['prompt_id']
vorn = "--vorn" in sys.argv; arg = [a for a in sys.argv[1:] if a != "--vorn"]; opt = {'--saat': 11, '--n': 1}
for o in list(opt):
    if o in arg: i = arg.index(o); opt[o] = int(arg[i + 1]); del arg[i:i + 2]
szene, nur = arg[0], arg[1:]
ziel = hier.parent / 'roh' / szene; ziel.mkdir(parents=True, exist_ok=True)
liste = []
for teil in ('', '-haeuser', '-oben', '-oben2', '-oben3'):
    if szene + teil in kat.HINTER and (not nur or 'hintergrund' + teil in nur): liste.append(('hintergrund' + teil, *kat.HINTER[szene + teil]))
for d in kat.SZENEN[szene]:
    if 'von' not in d and (not nur or d['id'] in nur):
        gross = d['art'] == 'g'; liste.append((d['id'], kat.STIL % (d['text'], d['grund']), 1024 if gross else 768, 1024 if gross else 768))
offen = [(n, t, b, h) for n, t, b, h in liste if not (ziel / f"{n}-{opt['--saat']}-0.png").exists()]
def frei():                                                          # Grafikkarte wird geteilt: hinten anstellen, nur Fantasiepferde haben Vorrang
    q = json.loads(ruf('/queue')); return 'fantasiepferde' not in json.dumps(q['queue_running'] + q['queue_pending'])
t0 = time.time(); gewartet = 0
for s in range(0, len(offen), 3):                                    # kleine Gruppen, damit andere dazwischenkommen
    while not vorn and not frei(): time.sleep(1); gewartet += 1
    for name, i in [(n, auftrag(n, t, b, h, 1 if b > 1100 else opt['--n'], opt['--saat'])) for n, t, b, h in offen[s:s + 3]]:
        while True:
            h = json.loads(ruf('/history/' + i))
            if i in h: break
            time.sleep(0.3)
        if h[i]['status']['status_str'] == 'error': print('FEHLER', name); continue
        for k, f in enumerate(h[i]['outputs']['raus']['images']):
            (ziel / f"{name}-{opt['--saat']}-{k}.png").write_bytes(ruf('/view?' + urllib.parse.urlencode({'filename': f['filename'], 'subfolder': f['subfolder'], 'type': 'output'})))
print(len(offen), 'Aufträge in', round(time.time() - t0), 's, davon gewartet', gewartet, 's')
