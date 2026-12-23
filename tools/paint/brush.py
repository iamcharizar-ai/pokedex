"""Brushes for big painted places: shapes with a light on them, a few colours each, whole pixels. Original art; nothing is read from any picture."""
import numpy as np
from PIL import Image
W, H = 384, 216
Y, X = np.mgrid[0:H, 0:W].astype(float)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47
DITH = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]

def rgb(s): return np.array([int(s[i:i+2], 16) for i in (1, 3, 5)], float)
def ramp(*cs): return np.array([rgb(c) for c in cs])
def _hash(i, j, k):
    n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + k * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1103515245) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535
def noise(sx, sy, k, x=X, y=Y):
    u, v = x / sx, y / sy; i, j = np.floor(u), np.floor(v); u, v = u - i, v - j; u, v = u*u*(3-2*u), v*v*(3-2*v)
    return (_hash(i, j, k)*(1-u) + _hash(i+1, j, k)*u)*(1-v) + (_hash(i, j+1, k)*(1-u) + _hash(i+1, j+1, k)*u)*v
def fbm(sx, sy, k, n=4, x=X, y=Y): return sum(noise(sx/2**i, sy/2**i, k+i*17, x, y)/2**i for i in range(n)) / sum(1/2**i for i in range(n))
def cells(size, k, sq=1.0, x=X, y=Y):
    """nearest of scattered points: how far, and that point's own number. Leaves, stones, tufts."""
    u, v = x / size, y / (size * sq); i, j = np.floor(u), np.floor(v); best = np.full(x.shape, 9.0); who = np.zeros(x.shape); dx = np.zeros(x.shape); dy = np.zeros(x.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            px, py = i+a+_hash(i+a, j+b, k), j+b+_hash(i+a, j+b, k+1); d = np.hypot(u-px, v-py); m = d < best
            best = np.where(m, d, best); who = np.where(m, _hash(i+a, j+b, k+2), who); dx = np.where(m, u-px, dx); dy = np.where(m, v-py, dy)
    return best, who, dx, dy

class Canvas:
    def __init__(s): s.p = np.zeros((H, W, 3))
    def fill(s, m, colours, tone, dither=0.5):
        """tone 0 dark to 1 light, put into the few colours of a ramp"""
        n = len(colours); i = np.clip(np.floor(np.clip(tone, 0, 0.999) * n + DITH * dither), 0, n-1).astype(int); s.p = np.where(m[..., None], colours[i], s.p)
    def glaze(s, m, c, a): a = (np.clip(a, 0, 1) * m)[..., None]; s.p = s.p*(1-a) + rgb(c)*a
    def add(s, c, a): s.p = np.clip(s.p + rgb(c)*np.clip(a, 0, 1)[..., None], 0, 255)
    def save(s, f, colours=0):
        im = Image.fromarray(np.clip(s.p, 0, 255).round().astype(np.uint8))
        if colours: im = im.quantize(colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
        im.save(f); return im
def steps(a, n): return np.floor(np.clip(a, 0, 1)*n + DITH*0.9) / n
def shift(m, dx, dy):
    o = np.zeros_like(m); ys, xs = slice(max(0, dy), H+min(0, dy)), slice(max(0, dx), W+min(0, dx)); o[ys, xs] = m[max(0, -dy):H-max(0, dy), max(0, -dx):W-max(0, dx)]; return o
def rim(m, lx, ly, t=1):
    """the edge of a shape that faces the light"""
    return m & ~shift(m, -lx*t, -ly*t)

def leaves(c, blobs, colours, light, k, size=4.2, rough=0.34, edge=None, tone=0.0, gap=0.0):
    """Foliage: rounded masses, back to front, each broken into leaves that take the light by themselves."""
    whole = np.zeros((H, W), bool); L = np.array(light) / np.hypot(*light)
    d0, who, dx, dy = cells(size, k, 0.8); ragged = fbm(9, 9, k+5, 3) - 0.5
    for n, (cx, cy, rx, ry) in enumerate(blobs):
        u, v = (X-cx)/rx, (Y-cy)/ry; r = np.hypot(u, v) + ragged*rough*1.6 + (who-0.5)*rough*0.5; m = r < 1
        if gap: m &= ~((noise(7, 6, k+40+n) > 1-gap) & (r > 0.35))
        if not m.any(): continue
        lit = 0.46 - (u*L[0] + v*L[1])*0.46*-1 + (who-0.5)*0.34 + (dx*L[0]+dy*L[1])*0.34 - np.clip(r-0.75, 0, 1)*0.5 + tone
        c.fill(m, colours, lit, 0.35); whole |= m
    if edge is not None:
        e = rim(whole, int(np.sign(L[0])), int(np.sign(L[1]))) & (who > 0.25); c.p = np.where(e[..., None], rgb(edge), c.p)
    return whole
def blades(c, y0, y1, colours, k, tall=(4, 9), many=900, lean=0.3, x0=0, x1=W, keep=None, light=None):
    """Grass by the blade, nearer ones over farther ones and taller."""
    rnd = np.random.default_rng(k); ys = np.sort(rnd.uniform(y0, y1, many)); n = len(colours)
    for y in ys:
        q = (y-y0)/max(1, y1-y0); x = rnd.uniform(x0, x1); h = tall[0] + (tall[1]-tall[0])*q*rnd.uniform(0.5, 1.2); b = rnd.uniform(-1, 1)*lean + lean*0.4; t = rnd.random()
        if keep is not None and not keep[min(H-1, max(0, int(y))), int(x) % W]: continue
        for j in range(int(h)):
            f = j/max(1, h); xx = int(x + b*h*f*f); yy = int(y-j)
            if 0 <= xx < W and 0 <= yy < H: c.p[yy, xx] = colours[min(n-1, int((0.15 + f*0.7 + (t-0.5)*0.35)*n))]
