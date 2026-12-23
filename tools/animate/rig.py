"""Puts a still sprite in motion, part by part: a body that breathes, tails and arms that swing on their joints, wings that beat, flames that lick, eyes that blink.

What moves is written by hand for each Pokemon in tools/animate/rigs/<form>.json (see README.md beside this file). The shiny uses the same rig. Everything is
sampled from the sprite's own pixels, on its own grid: nothing is blurred and no colour is invented.
"""
import io, json, math, os
from functools import lru_cache
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
N, MS, PAD = 48, 100, 14
TAU = math.pi * 2

def rig_of(form):
    with open(os.path.join(HERE, 'rigs', form + '.json'), encoding='utf8') as f: return json.load(f)

def picture(path):
    """A PNG, its colour profile left out: one of the sprites carries a broken one."""
    b = open(path, 'rb').read(); o, i = b[:8], 8
    while i < len(b):
        n = int.from_bytes(b[i:i + 4], 'big') + 12
        if b[i + 4:i + 8] != b'iCCP': o += b[i:i + n]
        i += n
    return Image.open(io.BytesIO(o)).convert('RGBA')

def load(form, shiny=False, back=False):
    a = np.array(picture(os.path.join(ROOT, 'public', 'battle-art', form + ('-shiny' if shiny else '') + '.png') if back else os.path.join(ROOT, 'sprites', 'static-shiny' if shiny else 'static', form + '.png')))
    if a.shape[:2] != (96, 96): b = np.zeros((96, 96, 4), np.uint8); y, x = (96 - a.shape[0]) // 2, (96 - a.shape[1]) // 2; b[y:y + a.shape[0], x:x + a.shape[1]] = a; a = b
    soft = ((a[..., 3] > 0) & (a[..., 3] < 255)).sum()
    if soft > 40 or len(np.unique(a[a[..., 3] > 0], axis=0)) > 90:  # a drawing shrunk without care: hard edges and few colours again
        on = a[..., 3] >= 120; rgb = Image.fromarray(a[..., :3]); q = np.array(rgb.quantize(26, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')) if not on.any() else None
        strip = Image.fromarray(a[..., :3][on][None]); pal = strip.quantize(26, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); q = np.array(pal.convert('RGB'))[0]
        a = np.zeros_like(a); a[on, :3] = q; a[on, 3] = 255
        # the edge is inked, as every other sprite's is
        up = np.pad(on, 1); edge = on & ~(up[:-2, 1:-1] & up[2:, 1:-1] & up[1:-1, :-2] & up[1:-1, 2:]); a[edge, :3] = (a[edge, :3] * 0.42).astype(np.uint8)
    a[a[..., 3] < 128] = 0; a[a[..., 3] >= 128, 3] = 255
    return np.pad(a, ((PAD, PAD), (PAD, PAD), (0, 0)))

def pack(a): return a[..., 0].astype(np.uint32) | a[..., 1].astype(np.uint32) << 8 | a[..., 2].astype(np.uint32) << 16 | a[..., 3].astype(np.uint32) << 24
def unpack(p): return np.stack([(p >> s & 255).astype(np.uint8) for s in (0, 8, 16, 24)], -1)

def scale3x(p):
    """Scale3x: three times the size with its corners kept clean, so a turned part does not tear. The middle of each block is the pixel itself."""
    q = np.pad(p, 1, mode='edge'); A, B, C, D, E, F, G, H, I = (q[j:j + p.shape[0], i:i + p.shape[1]] for j in range(3) for i in range(3))
    db, bf, dh, hf = D == B, B == F, D == H, H == F; nh, nv = D != F, B != H; o = np.repeat(np.repeat(p, 3, 0), 3, 1); w = np.where
    o[0::3, 0::3] = w(db & nh & nv, D, E); o[0::3, 1::3] = w((db & nh & nv & (E != C)) | (bf & nh & nv & (E != A)), B, E); o[0::3, 2::3] = w(bf & nh & nv, F, E)
    o[1::3, 0::3] = w((db & nh & nv & (E != G)) | (dh & nh & nv & (E != A)), D, E); o[1::3, 2::3] = w((bf & nh & nv & (E != I)) | (hf & nh & nv & (E != C)), F, E)
    o[2::3, 0::3] = w(dh & nh & nv, D, E); o[2::3, 1::3] = w((dh & nh & nv & (E != I)) | (hf & nh & nv & (E != G)), H, E); o[2::3, 2::3] = w(hf & nh & nv, F, E)
    return o

def inside(poly, shape):
    ys, xs = np.mgrid[0:shape[0], 0:shape[1]]; r = np.zeros(shape, bool); n = len(poly)
    for i in range(n):
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % n]
        if y0 == y1: continue
        r ^= ((ys < y0) != (ys < y1)) & (xs < (x1 - x0) * (ys - y0) / (y1 - y0) + x0)
    return r

def regions(on, ink, rgb=None):
    """Patches: joined pixels with no ink between them and, given colours, no hard change of colour."""
    lab = np.zeros(on.shape, int); k = 0; free = on & ~ink
    for y, x in zip(*np.nonzero(free)):
        if lab[y, x]: continue
        k += 1; stack = [(y, x)]; lab[y, x] = k
        while stack:
            j, i = stack.pop()
            for v, u in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                if free[v, u] and not lab[v, u] and (rgb is None or abs(rgb[v, u] - rgb[j, i]).sum() < 150): lab[v, u] = k; stack.append((v, u))
    return lab, k

def grow(m):
    q = np.pad(m, 1); return m | q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]

def masks(a, parts):
    """Which pixels each part owns. A rough outline is enough: whole patches of colour mostly inside it come along, with their ink."""
    on = a[..., 3] > 0; lum = a[..., :3].astype(int) @ [30, 59, 11] / 100; ink = on & (lum < 52); lab, k = regions(on, ink, a[..., :3].astype(int)); taken = np.zeros(on.shape, bool); out = []
    size = np.bincount(lab.ravel(), minlength=k + 1)
    for p in parts:
        poly = [(x + PAD, y + PAD) for x, y in p['poly']]; box = inside(poly, on.shape); m = box & on & ~ink
        if not p.get('exact'):
            got = np.bincount(lab[box], minlength=k + 1)
            for r in range(1, k + 1):
                share = got[r] / max(1, size[r])
                if share >= 0.72: m |= lab == r
                elif share < 0.3 and got[r] < 12: m &= lab != r  # a corner of something else
        near = grow(grow(box))
        for _ in range(2): m |= ink & grow(m) & near
        m |= box & ink; m &= ~taken; taken |= m; out.append(m)
    # specks of outline left standing where a part was cut away go with the part they touch
    was, _ = regions(on, np.zeros_like(on)); now, n = regions(on & ~taken, np.zeros_like(on)); full = np.bincount(was.ravel()); size = np.bincount(now.ravel(), minlength=n + 1)
    for r in range(1, n + 1):
        cell = now == r
        if size[r] <= 14 and full[was[cell][0]] > size[r] + 14:
            touch = [int((grow(cell) & m).sum()) for m in out]
            if max(touch, default=0): out[touch.index(max(touch))] |= cell
    return out

def fill(body, holes, reach):
    """What a moved part uncovers: the body carried on under it, a few pixels and no further, so the outside stays open."""
    p = body.copy(); left = holes.copy()
    for _ in range(reach):
        q = np.pad(p, 1); best = np.zeros_like(p)
        for n in (q[2:, 1:-1], q[1:-1, 2:], q[1:-1, :-2], q[:-2, 1:-1]): best = np.where((best == 0) & (n > 0), n, best)
        # only what has the body on two sides is under the part; one side is the outside of it
        c = sum((n > 0).astype(int) for n in (q[2:, 1:-1], q[:-2, 1:-1], q[1:-1, 2:], q[1:-1, :-2])); hit = left & (best > 0) & (c >= 2); p[hit] = best[hit]; left &= ~hit
    return p

def take(big, sy, sx):
    """Sample a Scale3x picture at places given on the small grid."""
    h, w = big.shape; j = np.rint(sy * 3 + 1).astype(int); i = np.rint(sx * 3 + 1).astype(int); ok = (j >= 0) & (j < h) & (i >= 0) & (i < w); o = np.zeros(sy.shape, np.uint32); o[ok] = big[j[ok], i[ok]]; return o

def ease(s): return math.copysign(abs(s) ** 0.85, s)

def frames(form, shiny=False, rig=None, back=False):
    rig = rig or rig_of(form); parts = rig.get('parts', []); shape = load(form, False, back); a = load(form, shiny, back); shape = a if back else shape; own = masks(shape, parts); src = pack(a); kind = rig.get('kind', 'stand'); breath = rig.get('breath', 2)
    on = shape[..., 3] > 0; ys, xs = np.nonzero(on); top, foot = ys.min(), ys.max(); mid = (xs.min() + xs.max()) / 2; H, W = src.shape; Y, X = np.mgrid[0:H, 0:W].astype(float)
    eyes = [[x0 + PAD, y0 + PAD, x1 + PAD, y1 + PAD] for x0, y0, x1, y1 in rig.get('eyes', [])]
    def lidded(shut):
        """The sprite with its eyes half shut or shut: drawn before anything moves, so a lid goes where its head goes."""
        q = src.copy(); total = lambda v: sum(int(v >> s & 255) for s in (0, 8, 16))
        for x0, y0, x1, y1 in eyes:
            rim = [src[j, i] for j in range(y0 - 2, y1 + 3) for i in range(x0 - 2, x1 + 3) if not (y0 <= j <= y1 and x0 <= i <= x1) and src[j, i] and total(src[j, i]) > 190]
            if not rim: continue
            v, c = np.unique(rim, return_counts=True); lid = v[c.argmax()]; dark = min(src[y0:y1 + 1, x0:x1 + 1].ravel(), key=lambda v: 999 if not v else total(v))
            low = y1 if shut == 2 else (y0 + y1) // 2; cell = q[y0:low + 1, x0:x1 + 1]; cell[cell > 0] = lid; line = q[low, x0:x1 + 1]; line[line > 0] = dark
        return q
    holes = np.zeros(src.shape, bool)
    for m in own: holes |= m
    def cut(px):
        b = np.where(holes, 0, px).astype(np.uint32)
        if own: b = fill(b, holes, max(3, rig.get('fill', 4)))
        ls = []
        for m, p in zip(own, parts):
            ax, ay = p['at'][0] + PAD, p['at'][1] + PAD; r = np.hypot(np.nonzero(m)[1] - ax, np.nonzero(m)[0] - ay); ls.append((p, scale3x(np.where(m, px, 0).astype(np.uint32)), ax, ay, max(4.0, float(r.max()) if len(r) else 4.0)))
        return b, ls
    sets = {k: cut(lidded(k) if k else src) for k in ((0, 1, 2) if eyes else (0,))}
    out = []
    for f in range(N):
        t = f / N
        rest = np.zeros_like(src)
        # a blink, twice close together, once in the loop
        body, layers = sets[{30: 1, 31: 2, 32: 1, 36: 1, 37: 2, 38: 1}.get(f, 0) if eyes else 0]
        def lay(layer):
            p, big, ax, ay, R = layer; mv = p.get('move', 'swing'); amp = p.get('amp', 5); beat = p.get('beat', 2); lag = p.get('lag', 0.18); ph = p.get('phase', 0); dx, dy = X - ax, Y - ay; r = np.hypot(dx, dy)
            wave = lambda shift=0.0: np.sin(TAU * (beat * t + ph) - shift)
            if mv in ('swing', 'flap'):
                th = np.radians(amp) * wave(lag * TAU * np.clip(r / R, 0, 1.3)) * np.clip(0.25 + r / R, 0, 1.1); c, s = np.cos(th), np.sin(th); u, v = dx * c + dy * s, -dx * s + dy * c
                if mv == 'flap': k = 1 - 0.13 * (0.5 - 0.5 * math.cos(TAU * (beat * t + ph) + 0.6)); u = u / k
                return take(big, ay + v, ax + u)
            if mv == 'flicker':  # a flame: leans and stretches more the further it is from its root, on two beats at once
                k = np.clip(r / R, 0, 1.2); lean = amp * k * (0.65 * np.sin(TAU * (beat * t + ph) - 3.2 * k) + 0.35 * np.sin(TAU * ((beat * 2 + 1) * t + ph * 2) - 5 * k)); g = 1 + 0.09 * math.sin(TAU * ((beat + 1) * t + ph)); d = p.get('dir', [0, -1]); n = math.hypot(*d); ux, uy = d[0] / n, d[1] / n
                a1 = (dx * ux + dy * uy) / g; b1 = -dx * uy + dy * ux - lean; return take(big, ay + a1 * uy + b1 * ux, ax + a1 * ux - b1 * uy)
            if mv == 'bob': d = p.get('dir', [0, 1]); q = amp * math.sin(TAU * (beat * t + ph)); return take(big, Y - round(q * d[1]), X - round(q * d[0]))
            if mv == 'sway':  # stays joined along a line: everything above (or below) the pivot leans
                k = np.clip(r / R, 0, 1.1) ** 1.3; return take(big, Y, X - amp * k * np.sin(TAU * (beat * t + ph) - lag * TAU * k))
            raise ValueError(mv)
        for l in layers:
            if l[0].get('behind'): q = lay(l); rest = np.where(q > 0, q, rest)
        rest = np.where(body > 0, body, rest)
        for l in layers:
            if not l[0].get('behind'): q = lay(l); rest = np.where(q > 0, q, rest)
        # the body: feet stay where they are, the rest rises and falls; or all of it hangs in the air
        b = 0.5 - 0.5 * math.cos(TAU * 2 * t)
        if kind in ('float', 'fly'):
            lift = round((3.2 if kind == 'fly' else 2.4) * breath / 2 * math.sin(TAU * t * (1 if kind == 'float' else 2) - (0.8 if kind == 'fly' else 0))); img = np.zeros_like(rest); s = np.clip(np.arange(H) + lift, 0, H - 1); img = rest[s]
        elif kind == 'coil':
            k = np.clip((foot - Y) / max(1, foot - top), 0, 1); img = take(scale3x(rest), foot - (foot - Y) / (1 + b * breath / max(1, foot - top)), X - 1.6 * k * np.sin(TAU * t - 3.5 * k))
        else:
            tall = max(1, foot - top); s = foot - (foot - Y) / (1 + b * breath / tall); wide = 1 + (0.012 if kind == 'heavy' else 0.007) * b * np.clip(1 - np.abs((foot - Y) / tall - 0.45) * 2, 0, 1); lean = rig.get('lean', 0) * np.clip((foot - Y) / tall, 0, 1) ** 1.6 * math.sin(TAU * t + 0.6); img = take(scale3x(rest), s, mid + (X - lean - mid) / wide)
        out.append(unpack(img))
    return out

def gif(imgs, path, times=None):
    all_ = np.stack(imgs); on = all_[..., 3] > 0; ys, xs = np.nonzero(on.any(0)); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; all_ = all_[:, y0:y1, x0:x1]
    cols = np.unique(all_[all_[..., 3] > 0][:, :3], axis=0); assert len(cols) < 255, len(cols); key = {tuple(c): i + 1 for i, c in enumerate(cols)}; pal = [0, 0, 0] + [int(v) for c in cols for v in c]
    seq, dur = [], []
    for n, im in enumerate(all_):
        ms = times[n] if times else MS
        q = np.zeros(im.shape[:2], np.uint8); o = im[..., 3] > 0; p = im[..., :3].astype(int); code = p[..., 0] << 16 | p[..., 1] << 8 | p[..., 2]
        for c, i in key.items(): q[o & (code == (int(c[0]) << 16 | int(c[1]) << 8 | int(c[2])))] = i
        if seq and (q == seq[-1]).all(): dur[-1] += ms
        else: seq.append(q); dur.append(ms)
    with open(path, 'wb') as f: f.write(encode(seq, dur, pal))
    return (int(x1 - x0), int(y1 - y0)), len(seq)

def lzw(data, bits):
    """GIF's own packing, with codes no wider than the few colours need (Pillow always starts at eight bits, which makes these files half as big again)."""
    clear, end = 1 << bits, (1 << bits) + 1; out = bytearray(); acc = have = 0; size = bits + 1; table = {}; top = end + 1; acc |= clear; have = size; cur = data[0]
    for c in data[1:]:
        k = cur << 8 | c; v = table.get(k)
        if v is not None: cur = v; continue
        acc |= cur << have; have += size
        while have >= 8: out.append(acc & 255); acc >>= 8; have -= 8
        if top < 4096:
            table[k] = top; top += 1
            if top > (1 << size) and size < 12: size += 1
        else:
            acc |= clear << have; have += size; table = {}; top = end + 1; size = bits + 1
        cur = c
    acc |= cur << have; have += size
    # the reader has by now added one more entry than was counted here
    if top + 1 > (1 << size) and size < 12: size += 1
    acc |= end << have; have += size
    while have > 0: out.append(acc & 255); acc >>= 8; have -= 8
    return bytes(out)

def encode(seq, dur, pal):
    n = len(pal) // 3; bits = max(2, (n - 1).bit_length()); h, w = seq[0].shape; le = lambda v: bytes((v & 255, v >> 8)); o = bytearray(b'GIF89a' + le(w) + le(h) + bytes((0x80 | (bits - 1) << 4 | bits - 1, 0, 0)) + bytes(pal) + bytes(3 * ((1 << bits) - n)) + b'\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00')
    for q, d in zip(seq, dur):
        ys, xs = np.nonzero(q); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; c = q[y0:y1, x0:x1]
        o += b'\x21\xf9\x04\x09' + le(d // 10) + b'\x00\x00' + b'\x2c' + le(int(x0)) + le(int(y0)) + le(int(x1 - x0)) + le(int(y1 - y0)) + b'\x00' + bytes((bits,)); body = lzw(c.tobytes(), bits)
        for k in range(0, len(body), 255): b = body[k:k + 255]; o += bytes((len(b),)) + b
        o += b'\x00'
    return bytes(o + b';')
