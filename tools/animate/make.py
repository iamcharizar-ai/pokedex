"""python tools/animate/make.py [--check <folder>] <form> [form ...] | --all | --backs | --shiny   Writes sprites/ani and ani-shiny GIFs from the rigs. With --check, only a picture of the parts and twelve frames."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
from rig import HERE, PAD, ROOT, frames, gif, load, masks, picture, rig_of
TINT = [(255, 60, 60), (60, 120, 255), (255, 190, 0), (210, 60, 255), (0, 200, 120), (255, 120, 200), (0, 210, 230), (150, 90, 40)]
def check(form, out):
    r = rig_of(form); a = load(form); K = 3; bg = Image.new('RGB', (124 * K * 4, 124 * K * 3), '#9db89d'); m = a.copy()
    for i, k in enumerate(masks(a, r.get('parts', []))): m[k, :3] = (m[k, :3] * 0.35 + np.array(TINT[i % 8]) * 0.65).astype(np.uint8)
    for x0, y0, x1, y1 in r.get('eyes', []): m[y0 + PAD:y1 + PAD + 1, x0 + PAD:x1 + PAD + 1] = (255, 255, 255, 255)
    f = frames(form); show = [m] + [f[i] for i in (0, 4, 8, 12, 16, 20, 24, 28, 31, 37, 42)]
    for i, q in enumerate(show): s = Image.fromarray(q).resize((124 * K, 124 * K), 0); bg.paste(s, (i % 4 * 124 * K, i // 4 * 124 * K), s)
    bg.save(os.path.join(out, form + '.png'))
def build(form):
    n = 0
    for sh in (False, True):
        if not os.path.exists(os.path.join(ROOT, 'sprites', 'static-shiny' if sh else 'static', form + '.png')): continue
        p = os.path.join(ROOT, 'sprites', 'ani-shiny' if sh else 'ani', form + '.gif'); size, k = gif(frames(form, sh), p); n += os.path.getsize(p)
    return form, size, k, n
# the library has these moving, but not in their shiny colours
NO_SHINY = ['appletun-gmax', 'chesnaught', 'falinks', 'flapple-gmax', 'noivern']
# drawn in another pose and other colours than its loop, so its own still is moved instead
OTHER = {'chesnaught': {'kind': 'heavy', 'breath': 2, 'lean': 1.2, 'eyes': []}, 'noivern': {'kind': 'fly', 'breath': 2}}
def recolour(form):
    """The normal loop in the shiny's colours: each colour becomes what it is at the same place on the shiny still; one the still does not have goes the way of its nearest."""
    a, b = (np.array(picture(os.path.join(ROOT, 'sprites', d, form + '.png'))) for d in ('static', 'static-shiny')); on = (a[..., 3] > 0) & (b[..., 3] > 0); votes = {}
    for p, q in zip(map(tuple, a[on][:, :3]), map(tuple, b[on][:, :3])): votes.setdefault(p, {}).setdefault(q, 0); votes[p][q] += 1
    to = {p: max(v, key=v.get) for p, v in votes.items()}; keys = np.array(list(to)).astype(int); g = Image.open(os.path.join(ROOT, 'sprites', 'ani', form + '.gif')); out, dur, memo = [], [], {}
    def shade(c):
        if c not in memo: k = tuple(int(v) for v in keys[((keys - np.array(c)) ** 2).sum(1).argmin()]); memo[c] = tuple(max(0, min(255, int(to[k][i]) + c[i] - k[i])) for i in range(3))
        return memo[c]
    for k in range(g.n_frames):
        g.seek(k); f = np.array(g.convert('RGBA')); u, inv = np.unique(f.reshape(-1, 4), axis=0, return_inverse=True); f = np.array([(*shade(tuple(int(v) for v in c[:3])), 255) if c[3] else (0, 0, 0, 0) for c in u], np.uint8)[inv.reshape(-1)].reshape(f.shape); out.append(f); dur.append(g.info.get('duration', 100) or 100)
    p = os.path.join(ROOT, 'sprites', 'ani-shiny', form + '.gif'); gif(out, p, dur); return os.path.getsize(p)
def back(job):
    """The view from behind breathes and leans a little: its own parts are not rigged, so it takes only how the body lives from the front's rig."""
    form, sh = job; r = rig_of(form) if os.path.exists(os.path.join(HERE, 'rigs', form + '.json')) else {}; kind = r.get('kind', 'stand'); p = os.path.join(ROOT, 'sprites', 'back-ani', form + ('-shiny' if sh else '') + '.gif')
    gif(frames(form, sh, {'kind': kind, 'breath': r.get('breath', 2), 'lean': 0 if kind in ('float', 'fly', 'coil') else 1.4 if kind == 'stand' else 0.8}, True), p); return os.path.getsize(p)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--check':
        for f in a[2:]: check(f, a[1])
    elif a[0] == '--shiny': print([recolour(f) if f not in OTHER else gif(frames(f, True, OTHER[f]), os.path.join(ROOT, 'sprites', 'ani-shiny', f + '.gif')) for f in NO_SHINY])
    elif a[0] == '--backs':
        t = os.path.join(ROOT, 'public', 'battle-art', 'index.json'); table = json.load(open(t, encoding='utf8')); made = os.path.join(HERE, 'backs.json'); mine = set(json.load(open(made))) if os.path.exists(made) else set()
        # Megas and Gigantamax forms have their own rear cycles in public/poses
        keys = [k for k, v in table.items() if (v[4] != 2 or k in mine) and '-mega' not in k and '-gmax' not in k]
        with ProcessPoolExecutor(6) as ex: n = sum(ex.map(back, [(k[:-6], True) if k.endswith('-shiny') else (k, False) for k in keys]))
        for k in keys: table[k][4] = 2
        json.dump(table, open(t, 'w', encoding='utf8'), separators=(',', ':')); json.dump(sorted(keys), open(made, 'w')); print(len(keys), 'rear views,', n // 1024, 'KB')
    else:
        fs = [x[:-5] for x in sorted(os.listdir(os.path.join(HERE, 'rigs')))] if a[0] == '--all' else a
        with ProcessPoolExecutor(6) as ex: done = list(ex.map(build, fs))
        print(len(done), 'made,', sum(d[3] for d in done) // 1024, 'KB', done[:3])
