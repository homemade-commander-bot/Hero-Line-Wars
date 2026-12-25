"""python3 make.py            -> atlas assets/icons/icons.webp + icons.json (cache/ holds finished icons; --force redraws all)
python3 make.py id id ...   -> contact sheet shots/icons.jpg (or --out x.jpg) at 128 px and at HUD size"""
import glob, hashlib, importlib, json, os, sys, time
import numpy as np, cv2
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); os.chdir(H)
import kit
for f in sorted(glob.glob('*.py')):
    if f[:-3] not in ('kit', 'props', 'make', 'sheet'): importlib.import_module(f[:-3])
a = sys.argv[1:]; out = 'shots/icons.jpg'
if '--out' in a: i = a.index('--out'); out = a[i + 1]; del a[i:i + 2]
def sheet(ids):
    cols = min(8, len(ids)); C = 128 + 12; rows = -(-len(ids) // cols); im = np.full((rows * (C + 62), cols * C, 3), 24, np.uint8)
    for k, i in enumerate(ids):
        t = time.time(); p = kit.REG[i]().render(); y, x = (k // cols) * (C + 62) + 6, (k % cols) * C + 6; im[y:y + 128, x:x + 128] = p; q = cv2.resize(p, (44, 44), interpolation=cv2.INTER_AREA); im[y + 134:y + 178, x:x + 44] = q; cv2.putText(im, i[:15], (x + 48, y + 160), 0, .32, (200, 200, 200), 1, cv2.LINE_AA)
    os.makedirs(os.path.dirname(out), exist_ok=True); cv2.imwrite(out, im[..., ::-1], [1, 93]); print(out, len(ids), 'icons')
CACHE = os.path.join(H, 'cache'); force = '--force' in a; a = [x for x in a if x != '--force']
def draw(i):
    f = os.path.join(CACHE, i + '.png')
    if os.path.exists(f) and not force: return cv2.imread(f)[..., ::-1]
    try: p = kit.REG[i]().render()
    except Exception as e: print('FAILED', i, str(e)[:160]); return np.zeros((128, 128, 3), np.uint8)
    os.makedirs(CACHE, exist_ok=True); cv2.imwrite(f, p[..., ::-1]); return p
if a:
    bad = [i for i in a if i not in kit.REG]
    if bad: sys.exit('unknown: ' + ' '.join(bad))
    sheet(a)
else:
    ids = sorted(kit.REG); n = 12; s = 128; rows = -(-len(ids) // n); at = np.zeros((rows * s, n * s, 3), np.uint8)
    for k, i in enumerate(ids): at[k // n * s:k // n * s + s, k % n * s:k % n * s + s] = draw(i)
    d = os.path.join(H, '..', '..', 'assets', 'icons'); os.makedirs(d, exist_ok=True); cv2.imwrite(os.path.join(d, 'icons.webp'), at[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88]); json.dump({'map': {i: k for k, i in enumerate(ids)}, 'n': n, 's': s}, open(os.path.join(d, 'icons.json'), 'w')); print(len(ids), 'icons', os.path.getsize(os.path.join(d, 'icons.webp')) // 1024, 'KB')
