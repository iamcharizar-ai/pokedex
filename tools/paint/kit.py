"""Carpenter's and mason's shapes for the painted places, on top of brush.py. Original art; nothing is read from any picture."""
import numpy as np
from PIL import Image, ImageDraw
from brush import *
from brush import _hash
import brush
def _kept(f):
    """the same patch of noise asked for again (another hour of the same place) is not worked out again"""
    kept = {}
    def g(*a):
        key = tuple(hash(v.tobytes()) if isinstance(v, np.ndarray) else v for v in a)
        if key not in kept: kept[key] = f(*a)
        return kept[key]
    return g
_slow = brush.noise
def _quick(sx, sy, k, x=X, y=Y):
    """brush.noise, but over the whole picture the corners are worked out once each; the numbers are the same"""
    if x is not X or y is not Y: return _slow(sx, sy, k, x, y)
    u, v = X[0]/sx, Y[:, 0]/sy; i, j = np.floor(u).astype(int), np.floor(v).astype(int); u, v = u-i, v-j; u, v = (u*u*(3-2*u))[None, :], (v*v*(3-2*v))[:, None]; at = _hash(*np.meshgrid(np.arange(i[-1]+2), np.arange(j[-1]+2)), k)
    return (at[np.ix_(j, i)]*(1-u)+at[np.ix_(j, i+1)]*u)*(1-v)+(at[np.ix_(j+1, i)]*(1-u)+at[np.ix_(j+1, i+1)]*u)*v
noise = brush.noise = _kept(_quick); cells = brush.cells = _kept(brush.cells)
def fbm(sx, sy, k, n=4, x=X, y=Y): plain = x is X and y is Y; return sum((noise(sx/2**i, sy/2**i, k+i*17) if plain else noise(sx/2**i, sy/2**i, k+i*17, x, y))/2**i for i in range(n)) / sum(1/2**i for i in range(n))
brush.fbm = fbm
FULL = np.ones((H, W), bool)

def _drawn(f): im = Image.new('1', (W, H)); f(ImageDraw.Draw(im)); return np.array(im)
def rim(m, lx, ly, t=1):
    """the edge of a shape that faces the light; where the picture ends is not an edge"""
    o = np.ones_like(m); dx, dy = -lx*t, -ly*t; o[max(0, dy):H+min(0, dy), max(0, dx):W+min(0, dx)] = m[max(0, -dy):H-max(0, dy), max(0, -dx):W-max(0, dx)]; return m & ~o
brush.rim = rim
def poly(*pts): return _drawn(lambda d: d.polygon([(round(x), round(y)) for x, y in pts], fill=1))
def box(x0, y0, x1, y1): return (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)
def ell(cx, cy, rx, ry): return np.hypot((X-cx)/rx, (Y-cy)/ry) < 1
def line(pts, w=1): return _drawn(lambda d: d.line([(round(x), round(y)) for x, y in pts], fill=1, width=w))
def pool(x, y, r, p=1.6, sx=1.0, sy=1.0): """how much of a lamp's light gets here"""; return np.clip(1-np.hypot((X-x)/sx, (Y-y)/sy)/r, 0, 1)**p
def glow(c, x, y, r, col, a, p=2.2, sx=1.0, sy=1.0, n=22, m=FULL): c.add(col, m*steps(pool(x, y, r, p, sx, sy)*a, n))
def put(c, m, col, a=1.0): c.p = np.where(m[..., None], c.p*(1-a) + rgb(col)*a, c.p)
def dots(c, pts, col, a=1.0):
    for x, y in pts:
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H: c.p[y, x] = c.p[y, x]*(1-a) + rgb(col)*a
def num(i, k): """one steady random number per whole number"""; return _hash(np.floor(i), np.floor(i)*0+3, k)

def boards(u, v, w, k, seam=0.30, long=0, grain=1.0):
    """tone of planks: u runs across them, v along"""
    i = np.floor(u/w); f = u/w-i; t = (num(i, k)-0.5)*0.26 + (fbm(w*0.35, 26, k+3, 3, u, v)-0.5)*0.42*grain
    t -= seam*(f*w < 1) - 0.07*((f*w >= 1) & (f*w < 2))
    if long: q = v/long + num(i, k+9)*7; t -= seam*0.8*((q-np.floor(q))*long < 1); t += (_hash(i, np.floor(q), k+11)-0.5)*0.16
    return t
def bricks(w, h, k, x=X, y=Y, rough=1.0):
    """tone of laid stone, every stone its own, its upper edge catching light"""
    y = y + (fbm(26, 26, k, 2, x, y)-0.5)*3*rough; j = np.floor(y/h); x = x + num(j, k)*w*3 + (noise(9, 7, k+1, x, y)-0.5)*2.4*rough; i = np.floor(x/w); fx, fy = x-i*w, y-j*h
    return (_hash(i, j, k+2)-0.5)*0.34 + (fbm(4, 4, k+5, 2, x, y)-0.5)*0.22 - 0.30*((fx < 1) | (fy < 1)) + 0.12*((fy >= 1) & (fy < 2)) - 0.08*(fy >= h-1)
def bevel(c, m, cols, lx, ly, hi=-1, lo=0, ah=0.9, al=0.8, keep=None):
    """light on the edges that face it, dark on the ones that don't"""
    k = FULL if keep is None else keep
    for a, b in ((lx, 0), (0, ly)):
        if a or b: put(c, rim(m, -a, -b) & k, '#%02x%02x%02x' % tuple(int(q) for q in cols[lo]), al)
    for a, b in ((lx, 0), (0, ly)):
        if a or b: put(c, rim(m, a, b) & k, '#%02x%02x%02x' % tuple(int(q) for q in cols[hi]), ah)
def post(c, x0, x1, y0, y1, cols, lt, k, lx=1, rimc=None, ra=0.9):
    """a standing timber, round-shouldered, lit from one side"""
    wob = (noise(9, 40, k)-0.5)*2; m = (X >= x0+wob) & (X < x1+wob) & (Y >= y0) & (Y < y1); u = (X-x0)/(x1-x0); u = u if lx > 0 else 1-u
    c.fill(m, cols, lt + (u-0.6)*0.35 + (fbm(2.4, 34, k+1, 3)-0.5)*0.6, 0.35)
    if rimc: e = rim(m, lx, 0); q = noise(4, 17, k+2); put(c, e, rimc, ra*0.35); put(c, e & (q > 0.36), rimc, ra*0.8); put(c, shift(e, -lx, 0) & (q > 0.62), rimc, ra*0.5)
    return m
def beam(c, x0, x1, y0, y1, cols, lt, k, ly=1, rimc=None, ra=0.9):
    wob = (noise(50, 9, k)-0.5)*2; m = (Y >= y0+wob) & (Y < y1+wob) & (X >= x0) & (X < x1); u = (Y-y0)/(y1-y0); u = u if ly > 0 else 1-u
    c.fill(m, cols, lt + (u-0.6)*0.35 + (fbm(38, 2.4, k+1, 3)-0.5)*0.6, 0.35)
    if rimc: e = rim(m, 0, ly); q = noise(17, 4, k+2); put(c, e, rimc, ra*0.35); put(c, e & (q > 0.36), rimc, ra*0.8); put(c, shift(e, 0, -ly) & (q > 0.62), rimc, ra*0.5)
    return m
def lantern(c, x, y, w, h, metal, lit=True, top=None, cool=('#33507a', '#6d93b4', '#cfe6ee')):
    """a hanging lantern; y is the top of its glass"""
    x, y = int(x), int(y); hw = w//2
    if top is not None: put(c, box(x, top, x+1, y-6) & ((Y.astype(int)-top) % 3 < 2), metal[1])
    put(c, box(x-1, y-7, x+2, y-5), metal[2])
    for j in range(4): q = max(1, int(hw*(0.35+j*0.27))); put(c, box(x-q, y-4+j, x+q+1, y-3+j), metal[1]); put(c, box(x-q, y-4+j, x-q+max(1, q//2), y-3+j), metal[3])
    for yy in range(y, y+h):
        for xx in range(x-hw+1, x+hw):
            d = np.hypot((xx-x)/hw, (yy-y-h*0.58)/(h*0.62)); col = (['#fffdf0', '#fff0b4', '#ffd268', '#f79a3a'][int(np.clip(d*4, 0, 3))] if lit else cool[int(np.clip(2.6-(xx-x+hw)/w*2-(yy-y)/h, 0, 2))]); c.p[yy, xx] = rgb(col)
    for xx in (x-hw, x+hw): c.p[y:y+h, xx] = rgb(metal[2] if xx < x else metal[1])
    put(c, box(x-hw-1, y+h, x+hw+2, y+h+1), metal[2]); put(c, box(x-hw, y+h+1, x+hw+1, y+h+2), metal[0])
def bottle(c, x, y, h, cols, w=3):
    """stands on y"""
    n = max(1, h//3); put(c, box(x, y-h+n, x+w, y), cols[0]); put(c, box(x+w//2, y-h, x+w//2+1, y-h+n), cols[0]); c.p[y-h+n:y-1, x] = rgb(cols[1]); 
    if h > 5: c.p[y-h+n+1, x] = rgb(cols[2])
def mug(c, x, y, cols): put(c, box(x, y-5, x+4, y), cols[1]); put(c, box(x, y-5, x+1, y), cols[2]); put(c, box(x+4, y-4, x+5, y-1), cols[0]); put(c, box(x, y-6, x+4, y-5), cols[3])
def motes(c, m, k, many, col, a=(0.3, 0.9)):
    """dust, sparks or rain-specks, only where m is"""
    r = np.random.default_rng(k); ys, xs = np.nonzero(m)
    if len(ys):
        for i in r.integers(0, len(ys), many): c.p[ys[i], xs[i]] = c.p[ys[i], xs[i]]*(1-(t := r.uniform(*a))) + rgb(col)*t
def shade(c, col, cx, cy, rx, ry, start, a, n=9): c.glaze(FULL, col, steps(np.clip(np.hypot((X-cx)/rx, (Y-cy)/ry)-start, 0, 1)*a, n))
def hexes(r): return ['#%02x%02x%02x' % tuple(int(q) for q in a) for a in r]
def barrel(c, x, y, w, h, cols, lt, k, lx=1, hoop='#1c1226', rimc=None):
    """stands on y, x is its middle"""
    v = (Y-(y-h))/h; r = w/2*(0.84+0.16*np.sin(np.clip(v, 0, 1)*np.pi)); m = (np.abs(X-x) < r) & (v >= 0) & (v < 1); u = (X-x)/r; a = np.arcsin(np.clip(u, -1, 1))
    c.fill(m, cols, lt + u*lx*0.24 + boards(a*6+40, Y, 2.4, k, 0.22)*0.8, 0.35)
    for q in (0.14, 0.32, 0.68, 0.86): b = m & (np.abs(v-q-0.02*(1-u*u)) < 0.035); c.fill(b, ramp(hoop, '#5a5468', '#c8b49c'), lt*0.5+0.1+u*lx*0.3, 0.3)
    top = ell(x, y-h, w*0.42, max(2, w*0.10)); c.fill(top, cols, lt+0.2+boards(X, Y, 4, k+1, 0.2), 0.3)
    if rimc: e = rim(m, lx, 0); put(c, e & (noise(4, 7, k) > 0.3), rimc, 0.8)
    return m
