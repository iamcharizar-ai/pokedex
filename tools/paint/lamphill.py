"""The Waylight above Dewfall, seen from under the trees: morning, evening, night, and the night it woke.   python tools/paint/lamphill.py <folder>"""
import sys
from brush import *
from brush import _hash
HOURS = {
 'morning': dict(sky=['#3f8fe0', '#5fa8ee', '#86c4f6', '#b2def9', '#d9f0f6', '#fff3d2'], cloud=['#8fb4de', '#b9d4ee', '#e4f0fa', '#ffffff'], sun=(96, 62, '#fffbe0', '#fff0b0'), light=(-0.8, -1),
   far=['#7fa9d4', '#92badd', '#a9cde4', '#c3dfe9'], hill=['#4f93a0', '#5fa9a2', '#7bbf9f', '#a3d6a0'], wood=['#1f5a5c', '#2a7360', '#3f9062', '#68b060', '#a0d066'], mist='#eaf6f4', mista=0.85,
   turf=['#1f6a4e', '#2f8a50', '#4cab4f', '#7cc850', '#b4e35c', '#e4f58a'], path=['#a8835c', '#c9a473', '#e8cb94', '#fbe9bd'], stone=['#46507a', '#6d779c', '#9aa3bd', '#cbd0da', '#f6f1e2'], roof=['#7c3a48', '#a9504c', '#d3735a', '#f0a070'], wall=['#b49a92', '#f7e8c8'],
   near=['#0b2b33', '#10403c', '#1a5a42', '#2c7a44', '#58a04a', '#a3cf58'], edge='#dcf07a', trunk=['#1a2430', '#33343c', '#5a4a44', '#8c6c52'], brass=['#5a4434', '#96713e', '#d9a94c', '#ffe7a0'], glass=['#3b4a74', '#51659a', '#87a4cc'], shade='#123a5a', rays=0.30, ray='#fff4c0', lit=False),
 'evening': dict(sky=['#3a2f6e', '#6a3f86', '#a84f86', '#e0686c', '#fb9455', '#ffd070'], cloud=['#6b4a8c', '#b05c8c', '#f0806a', '#ffcf7c'], sun=(112, 108, '#fff6cc', '#ffc860'), light=(-1, -0.45),
   far=['#8a5a94', '#a86a94', '#cc7f8c', '#ee9d80'], hill=['#5a4482', '#7a5088', '#a0638a', '#d08078'], wood=['#2c2458', '#3f2f68', '#5a3f74', '#8a5872', '#d08860'], mist='#ffb98a', mista=0.62,
   turf=['#2a2a5c', '#3d3f6a', '#5f5a6c', '#94805e', '#d8a852', '#ffe07a'], path=['#6a4a6e', '#a06a74', '#de9a72', '#ffd894'], stone=['#332c5e', '#54467c', '#80648e', '#c08c84', '#ffd092'], roof=['#4a2a5a', '#7a3a5a', '#b8544e', '#ff9a5a'], wall=['#7a5a7c', '#ffca86'],
   near=['#130f30', '#1e1840', '#2f2450', '#4a3258', '#8a4c50', '#e88c48'], edge='#ffc05a', trunk=['#150f2c', '#2a1c3c', '#54304a', '#b8644a'], brass=['#3a2440', '#8a4c44', '#e8923e', '#ffe08a'], glass=['#3a3468', '#6a5088', '#ffb070'], shade='#2a1c58', rays=0.24, ray='#ffc070', lit=False),
 'night': dict(sky=['#070b26', '#0c1538', '#13224e', '#1c3566', '#2b4f80', '#4a7698'], cloud=['#101c40', '#1a2c58', '#2c4676', '#54749c'], sun=(196, 36, '#f8fbff', '#b8d4f0'), light=(0.8, -1),
   far=['#1c3560', '#23406c', '#2c4e7a', '#3a628a'], hill=['#122a50', '#183658', '#204562', '#2f5c70'], wood=['#081a34', '#0c243e', '#12324a', '#1c4656', '#326a6c'], mist='#4a789a', mista=0.5,
   turf=['#081c36', '#0d2a42', '#14404e', '#205a58', '#388070', '#6ab08c'], path=['#22365c', '#34507a', '#4f7096', '#7c9cb4'], stone=['#111c40', '#20305a', '#38507c', '#6480a4', '#b0c8dc'], roof=['#1a1c44', '#2c2c58', '#46406c', '#6c6488'], wall=['#26365e', '#46608a'],
   near=['#030a1a', '#051224', '#081d30', '#0d2c3c', '#164450', '#2f706e'], edge='#5a9c94', trunk=['#040916', '#0a1424', '#142238', '#2c4660'], brass=['#141c38', '#2c3450', '#54587c', '#98a8bc'], glass=['#101a3a', '#1c2c54', '#3c5c88'], shade='#040a24', rays=0.0, ray='#8fb8e0', lit=False),
}
HOURS['woken'] = {**HOURS['night'], 'lit': True}

def paint(h):
    c = Canvas(); P = {k: (ramp(*v) if isinstance(v, list) else v) for k, v in h.items()}; sx, sy, core, glow = h['sun']; L = h['light']; dark = h['shade'] == '#040a24'
    full = np.ones((H, W), bool); horizon = 132
    # the sky, brightest where the light is
    d = np.hypot((X-sx)/1.5, Y-sy); c.fill(full, P['sky'], np.clip(Y/horizon, 0, 1)*0.86 + np.clip(1-d/110, 0, 1)*0.34*(0.35 if dark else 1), 0.9)
    if dark:
        rnd = np.random.default_rng(7)
        for _ in range(210): x, y, b = int(rnd.uniform(0, W)), int(rnd.uniform(0, 118)**1.0), rnd.random(); c.p[y, x] = c.p[y, x]*(1-0.35-b*0.6) + rgb('#eaf4ff')*(0.35+b*0.6); (b > 0.95) and [c.p.__setitem__((min(H-1, max(0, y+j)), min(W-1, max(0, x+i))), c.p[min(H-1, max(0, y+j)), min(W-1, max(0, x+i))]*0.45 + rgb('#cfe4ff')*0.55) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        band = np.clip(1-np.abs((Y-20)-(X-60)*0.22)/26, 0, 1)*fbm(30, 14, 91); c.add('#5a78b8', steps(band*0.55, 6)*(Y < horizon))
    for r, a in ((46, 0.16), (30, 0.22), (20, 0.32)): c.glaze(d*1.0 < r*(0.7 if dark else 1), glow, np.full((H, W), a*(0.55 if dark else 1)))
    disc = np.hypot(X-sx, Y-sy); c.p = np.where((disc < (9 if dark else 11))[..., None], rgb(core), c.p)
    if dark: c.glaze((np.hypot(X-sx+3, Y-sy-2) < 3) | (np.hypot(X-sx-3, Y-sy+3) < 1.8), '#cddcec', full*0.8)
    # clouds: heaped, flat below, lit from the light's side
    for cy, k, s, th in ((34, 3, 1.0, 0.60), (70, 4, 0.7, 0.60), (98, 5, 0.42, 0.56)):
        f = fbm(74*s, 26*s, k, 5) + np.clip(1-np.abs(Y-cy)/(24*s), -1, 1)*0.20; m = (f > th+0.06) & (Y < cy+11*s) & (disc > 13)
        up = fbm(74*s, 26*s, k, 5, X+L[0]*5, Y+L[1]*5); c.fill(m, P['cloud'], 0.42 + (f-up)*4.2 + (cy-Y)/(40*s)*0.35, 0.5)
    # the valley, one ridge behind another, each paler and with mist at its foot
    def ridge(base, amp, k, sc, cols, tone=0.0, trees=0):
        top = base - amp*(fbm(sc, 40, k, 4, X, Y*0+k*9)*1.7-0.5); n = _spike(k)*trees if trees else 0; m = Y > top - n
        slope = fbm(sc*0.4, 16, k+3, 4); c.fill(m, P[cols], np.clip(0.62 - (Y-top)/46 + (slope-0.5)*0.9 + tone, 0, 1), 0.5); return m, top
    def _spike(k): a = np.abs(((X[0]*1.0 + noise(9, 9, k)[0]*4) % 6)-3)/3; return ((1-a)*(0.5+noise(5, 5, k+1)[0]))[None, :]*np.ones((H, 1))
    def mist(y, a, t): c.glaze(full, h['mist'], steps(np.clip(1-np.abs(Y-y)/t, 0, 1)*a*h['mista']*(0.6+0.8*fbm(60, 9, int(y), 3)), 7)*(Y < 175))
    ridge(112, 34, 21, 92, 'far'); mist(116, 0.75, 13); ridge(124, 26, 22, 66, 'hill', 0.05, 2.5); mist(128, 0.8, 11)
    ridge(136, 15, 23, 48, 'wood', 0.0, 6)
    # Dewfall, small, in the bend of its brook
    mist(143, 0.55, 8); m, _ = ridge(149, 5, 24, 70, 'turf', 0.05)
    for x, y, w in ((128, 143, 11), (143, 146, 9), (160, 142, 14), (178, 147, 10), (151, 151, 12), (112, 149, 9)):
        for j in range(5): q = w//2 - 0 + 1 - (4-j)//2; c.p[y-9+j, x-q:x+q+1] = P['roof'][min(3, 3 - j//2 if L[0] < 0 else j//2 + 1)]
        c.p[y-4:y+1, x-w//2:x+w//2+1] = P['wall'][0]; s = slice(x-w//2, x-w//2+3) if L[0] < 0 else slice(x+w//2-2, x+w//2+1); c.p[y-4:y+1, s] = P['wall'][1]
        for wx in (x-w//2+2, x+w//2-2): c.p[y-3:y-1, wx] = rgb('#ffd873') if (dark or sy > 100) else rgb('#4a6a90')
        if dark or sy > 100: g = np.clip(1-np.hypot(X-x, (Y-y+2)*1.3)/11, 0, 1); c.add('#ff9a40', steps(g*0.34, 4))
        c.p[y-13:y-8, x+2:x+4] = P['roof'][0]
        for t in range(12): yy, xx = y-14-t, int(x+3+np.sin(t/2.6)*1.6+t*0.35); yy > 0 and c.p.__setitem__((yy, xx), c.p[yy, xx]*0.55 + rgb(h['mist'])*0.45)
    leaves(c, [(100, 150, 9, 7), (190, 150, 10, 8), (204, 153, 12, 9), (86, 153, 12, 8), (170, 154, 7, 5), (134, 155, 6, 4)], P['wood'], L, 61, 3, 0.4, h['edge'] if not dark else None, 0.05)
    # the knoll the lamp stands on, and the way up to it
    top = 168 - 44*np.exp(-((X-262)/64)**2) - 5*np.exp(-((X-60)/70)**2) + (fbm(30, 30, 31, 3)-0.5)*5; hill = Y > top
    form = np.gradient(top, axis=1); tone = 0.50 + form*0.34*(1 if L[0] < 0 else -1)*-1 + (fbm(26, 9, 33, 4)-0.5)*0.75 - (Y-top)/110 + np.clip(1-(Y-top)/7, 0, 1)*0.22; c.fill(hill, P['turf'], tone, 0.55)
    tuft, who, _, _ = cells(6, 71, 0.45); c.fill(hill & (tuft < 0.24) & (Y > top+3), P['turf'], tone + (who-0.25)*0.55, 0.2)
    e = rim(hill, 0, -1); c.p = np.where((e & (noise(5, 5, 77) > 0.3))[..., None], rgb(h['edge'])*0.75 + c.p*0.25, c.p)
    t = np.clip((Y-128)/(H-128), 0, 1); mid = 262 - 74*t**1.1 + np.sin(t*7.2)*24*t; half = 3.2 + 25*t**1.7; edge = (X-mid)/half + (fbm(8, 5, 81, 3)-0.5)*0.55; way = hill & (np.abs(edge) < 1) & (Y > 129)
    slab, sw, sdx, sdy = cells(4+9*0.9, 83, 0.42, X/np.maximum(0.35, t*1.5+0.25), Y/np.maximum(0.4, t*1.3+0.3)); c.fill(way, P['path'], 0.55 - edge*0.25*np.sign(-L[0]) + (sw-0.5)*0.4 - (slab > 0.62)*0.45 + (fbm(18, 8, 85)-0.5)*0.5, 0.3)
    c.glaze(way & (np.abs(edge) > 0.84), h['shade'], full*0.3)
    # the Waylight: steps, a tapering tower, a lantern room
    def slabbox(x0, x1, y0, y1, taper=0, cols='stone', k=0):
        for y in range(y0, y1):
            q = (y-y0)/max(1, y1-y0); a, b = x0-taper*q, x1+taper*q
            for x in range(int(round(a)), int(round(b))): u = (x-a)/(b-a); s = (1-u if L[0] < 0 else u); s = 0.16 + s*0.72 + (_hash(np.array([x//3]), np.array([y//2]), 9+k)[0]-0.5)*0.22; s -= 0.22*((y-y0) % 8 == 7) + 0.12*(((x-int(a)) + ((y-y0)//8 % 2)*5) % 10 == 0); 0 <= y < H and 0 <= x < W and c.p.__setitem__((y, x), P[cols][int(np.clip(s, 0, 0.999)*len(P[cols]))])
        c.p[y0, int(round(x0)):int(round(x1))] = P[cols][-1]
    bx = 264; slabbox(bx-25, bx+25, 124, 130, 2); slabbox(bx-19, bx+19, 118, 124, 1); slabbox(bx-14, bx+14, 112, 118, 1); slabbox(bx-7, bx+7, 58, 112, 4)
    c.p[96:112, bx-3:bx+4] = P['stone'][0]; c.p[94:96, bx-2:bx+3] = P['stone'][0]
    for y in (72, 84): c.p[y:y+5, bx-1:bx+2] = P['stone'][0]
    slabbox(bx-12, bx+12, 53, 58); lit = h['lit']
    for y in range(31, 53):
        for x in range(bx-9, bx+10): u = (x-bx+9)/18; c.p[y, x] = (ramp('#fffbe8', '#ffe79a', '#ffc04e')[int(np.clip(abs(x-bx)/3.4, 0, 2))] if lit else P['glass'][int(np.clip((1-u if L[0] < 0 else u)*2.9 + ((x+y) % 9 == 0), 0, 2))])
    for x in (-10, -4, 3, 9): c.p[31:53, bx+x] = P['brass'][1 if x > 0 else 2]
    c.p[41, bx-10:bx+11] = P['brass'][1]; slabbox(bx-12, bx+12, 29, 31, 0, 'brass')
    for j in range(14): w = 2 + j*0.72; [c.p.__setitem__((15+j, x), P['brass'][int(np.clip((1-(x-bx+w)/(2*w) if L[0] < 0 else (x-bx+w)/(2*w))*4, 0, 3))]) for x in range(int(bx-w), int(bx+w)+1)]
    c.p[10:15, bx-1:bx+2] = P['brass'][2]; c.p[8:10, bx] = P['brass'][3]
    ivy = leaves(c, [(bx-9, 108, 7, 6), (bx-8, 99, 5, 7), (bx-6, 90, 3, 6), (bx+15, 125, 9, 4), (bx-20, 129, 8, 4)], P['wood'], L, 63, 3, 0.5, None, 0.12)
    # its shadow down the far side of the knoll
    s = (-1 if L[0] > 0 else 1); sh = hill & (np.abs((X-bx)-s*(Y-130)*2.0) < 6+(Y-130)*0.16) & (Y > 130) & (Y < 172); c.glaze(sh, h['shade'], full*0.32)
    # flowers near the path
    rnd = np.random.default_rng(12)
    for _ in range(150):
        x, y = int(rnd.uniform(4, W-4)), int(rnd.uniform(150, 204)); 
        if way[y, x] or not hill[y, x] or noise(26, 14, 88)[y, x] < 0.52: continue
        col = rgb(['#fff4c8', '#ff9ac0', '#ffd24a', '#c9a8ff'][int(rnd.integers(4))]); col = col*(0.45 if dark else 0.86 if sy > 100 else 1) + rgb(h['shade'])*(0.55 if dark else 0.14 if sy > 100 else 0); c.p[y, x] = c.p[y, x-1] = col; c.p[y-1, x] = np.minimum(255, col*1.12)
        if y > 176: c.p[y-1, x-1] = col; c.p[y+1, x] = P['turf'][1]
    # light through the leaves, before the leaves
    if h['rays']:
        ang = np.arctan2(Y-sy+30, X-sx+18); beams = np.clip(np.sin(ang*31)*0.5+np.sin(ang*47+1)*0.5, 0, 1)*np.clip(1-np.hypot(X-sx, Y-sy)/290, 0, 1)*(Y > 40); c.add(h['ray'], steps(beams*h['rays'], 6))
    if lit:
        g = np.hypot(X-bx, (Y-42)*1.05)
        c.add('#ffa848', steps(np.clip(1-g/170, 0, 1)**2.2*0.8, 12)); c.add('#ffe0a0', steps(np.clip(1-g/46, 0, 1)**1.6*0.7, 8))
        spokes = np.clip(np.sin(np.arctan2(Y-42, X-bx)*11+0.6), 0, 1)**3*np.clip(1-g/190, 0, 1); c.add('#ffc870', steps(spokes*0.22, 6))
        near = hill & (np.hypot((X-bx)/1.7, Y-128) < 62); c.add('#c87a30', near*steps(np.clip(1-np.hypot((X-bx)/1.7, Y-128)/62, 0, 1)*0.42, 6)); P['near'] = ramp('#0a0d1e', '#101628', '#1a2030', '#33303a', '#7a5638', '#e8a250'); h = {**h, 'edge': '#ffc46a'}; L = (0.8, -0.35)
        for r in range(26): a = rnd.uniform(0, 6.3); q = rnd.uniform(16, 95); x, y = int(bx+np.cos(a)*q*1.3), int(52+np.sin(a)*q*0.8); 0 < x < W-1 and 0 < y < H-1 and c.p.__setitem__((y, x), rgb('#fff0b0'))
    # what you stand under: a great leaning trunk and its leaves, nearly black, with the light caught on their edges
    trunk = np.zeros((H, W), bool); cx = 28 + 13*np.sin((H-Y)/70) + (H-Y)*0.05; wd = 13 + 16*np.clip((Y-150)/66, 0, 1)**2 + 3*np.sin(Y/19); trunk |= np.abs(X-cx) < wd
    b = 58 - (X-30)*0.20 + np.sin(X/17)*3; trunk |= (np.abs(Y-b) < np.clip(8-(X-30)*0.05, 1.5, 9)) & (X > 24) & (X < 160); trunk |= (np.abs((X-36)-(64-Y)*1.05) < 4.5) & (Y < 66) & (Y > 8)
    bark = fbm(5, 34, 95, 4); side = (X-cx)/np.maximum(1, wd); c.fill(trunk, P['trunk'], 0.34 + side*0.22 + (bark-0.5)*1.1, 0.3); e = rim(trunk, 1, 0) & (Y > 60); c.p = np.where((e | (shift(e, -1, 0) & (bark > 0.5)))[..., None], rgb(h['edge'])*0.8+c.p*0.2, c.p)
    leaves(c, [(-6, 8, 58, 34), (52, 2, 50, 26), (104, -6, 46, 24), (150, -10, 38, 21), (190, -14, 30, 19), (18, 40, 30, 17), (86, 22, 26, 13), (136, 14, 20, 10), (62, 32, 18, 10), (4, 66, 20, 14)], P['near'], (L[0]*-1 if not lit else 0.8, 0.9), 65, 5.4, 0.42, h['edge'], -0.05, 0.14)
    leaves(c, [(392, 6, 42, 40), (356, -8, 40, 24), (390, 52, 22, 26), (326, -12, 26, 17)], P['near'], (-0.9, 0.7), 67, 5.4, 0.42, h['edge'], -0.08, 0.12)
    leaves(c, [(382, 212, 44, 34), (346, 222, 34, 22), (-4, 214, 44, 26), (44, 222, 34, 16)], P['near'], (L[0] if not lit else -0.6, -1), 69, 4.8, 0.44, h['edge'], 0.02)
    lowk = np.ones((H, W), bool); lowk[:, 128:236] = False; blades(c, 205, 224, P['near'], 5, (9, 22), 330, 0.35, keep=lowk); blades(c, 214, 224, P['near'], 6, (5, 11), 120, 0.3)
    c.glaze(full, h['shade'], steps(np.clip(np.hypot((X-205)/250, (Y-110)/150)-0.72, 0, 1)*0.75, 7))
    return c
if __name__ == '__main__':
    out = sys.argv[1]; hours = sys.argv[2:] or list(HOURS)
    for n in hours: paint(dict(HOURS[n])).save(f'{out}/lamphill-{n}.png')
