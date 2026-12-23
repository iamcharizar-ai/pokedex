"""The canyon road where the cliff came down: by day and at dusk.   python tools/paint/rockfall.py <folder>"""
import sys
from kit import *
TIMES = {
 'day': dict(sky=['#3d8ad8', '#62a8e8', '#94caf0', '#cce6ee', '#fbeecb'], cloud=['#b4cce4', '#e0eaf2', '#ffffff'], far=['#8a86b0', '#b09cb4', '#d8b4ac', '#f0d0b0'], mid=['#7a4f78', '#a86876', '#d08c74', '#f0b888', '#ffe0a8'], rock=['#3e1f48', '#6a2f4c', '#9c4648', '#cc6a4a', '#ee9a5c', '#ffce88', '#fff0bc'],
   road=['#5a3454', '#8a5058', '#b8765c', '#dea06c', '#f8cc8c', '#ffeeb8'], near=['#1c1030', '#30173c', '#4e2444', '#7c3a48', '#b05a4c'], edge='#ffdf98', wood=['#2c1a34', '#54303c', '#8a5644', '#c08a58', '#f0c884', '#fff0c0'], leaf=['#24403c', '#3c6844', '#6c9444', '#b0c45c', '#ecec94'], mist='#fbe4c4', sun=(120, 34), glow='#fff2c4', shade='#3a2458', L=(-1, -1), amb=0.0, dusk=False),
 'dusk': dict(sky=['#2a2460', '#54347c', '#924a88', '#d4647c', '#fb9468', '#ffd284'], cloud=['#7a4488', '#c85c80', '#ff9c70', '#ffd890'], far=['#5e4488', '#80508c', '#aa6488', '#d88480'], mid=['#3c2866', '#5c3470', '#8a4672', '#c4646c', '#f89c68'], rock=['#1c1240', '#331a4c', '#562454', '#8a3854', '#c45a50', '#f89654', '#ffd488'],
   road=['#2c1c4c', '#4a2a58', '#74405c', '#a8605c', '#e0935e', '#ffd084'], near=['#0c0822', '#160d30', '#28143e', '#46204a', '#7c3650'], edge='#ffb060', wood=['#170e2c', '#331c3c', '#5e3444', '#9a5a48', '#e69c58', '#ffdc94'], leaf=['#181838', '#2c2c48', '#54484c', '#94744c', '#ecb05c'], mist='#ff9c7c', sun=(168, 76), glow='#ffd48c', shade='#1c1044', L=(-1, -0.5), amb=-0.07, dusk=True)}

def paint(t):
    c = Canvas(); P = {k: (ramp(*v) if isinstance(v, list) else v) for k, v in t.items()}; dusk, edge, amb = t['dusk'], t['edge'], t['amb']; sx, sy = t['sun']; hz = 104
    d = np.hypot((X-sx)/1.4, Y-sy); c.fill(FULL, P['sky'], np.clip(Y/hz, 0, 1)*0.86+pool(sx, sy, 90, 1.2, 1.4)*0.34, 0.9)
    for cy, k, s, th in ((22, 3, 1.0, 0.60), (52, 6, 0.62, 0.58), (74, 9, 0.36, 0.56)):
        f = fbm(70*s, 24*s, k, 5)+np.clip(1-np.abs(Y-cy)/(22*s), -1, 1)*0.20; m = (f > th+0.07) & (Y < cy+(8+7*noise(24*s, 9, k+40, X, Y*0))*s); up = fbm(70*s, 24*s, k, 5, X-3, Y-4); c.fill(m, P['cloud'], 0.46+(f-up)*4.2+(cy-Y)/(40*s)*0.35, 0.5)
    c.add(t['glow'], steps(pool(sx, sy, 92, 1.8, 1.4)*0.5, 14)); c.p = np.where((np.hypot(X-sx, Y-sy) < (10 if dusk else 7))[..., None], rgb('#fffbe4'), c.p)
    def mist(y, a, h): c.glaze(FULL, t['mist'], steps(np.clip(1-np.abs(Y-y)/h, 0, 1)*a*(0.6+0.8*fbm(60, 9, int(y), 3)), 9))
    def strata(k, x=X, y=Y):
        """layers of old sea floor, harder ones standing proud"""
        w = y+(fbm(60, 40, k, 3, x, y)-0.5)*16+(noise(7, 9, k+2, x, y)-0.5)*2; b = np.floor(w/5); return (num(b, k+4)-0.5)*0.40+(num(np.floor(w/17), k+5)-0.5)*0.26-0.16*((w % 5) < 1)
    def face(m, cols, k, sc, tone, L=P['L'], str_=1.0, dt=0.45):
        """a cliff: upright facets, each turned its own way, crossed by the strata"""
        xx = X+(fbm(18, 26, k+20, 3)-0.5)*sc*1.6; dd, who, dx, dy = cells(sc, k, 2.6, xx, Y); d2, w2, ex, _ = cells(sc*0.42, k+7, 2.2, xx, Y)
        c.fill(m, cols, tone+(who-0.5)*0.42+(dx*L[0])*0.42+(w2-0.5)*0.22+ex*L[0]*0.20+strata(k)*str_*0.75, dt); return m
    # buttes far off, then nearer
    def butte(x0, x1, y, foot, cols, k, sc, tone, talus=26):
        top = y+(noise(7, 9, k, X, Y*0)-0.5)*5+np.floor(noise(13, 9, k+1, X, Y*0)*3)*3; w = np.clip((Y-y)/9, 0, 1)*1.5+noise(9, 7, k+2)*4; m = (X > x0-w) & (X < x1+w) & (Y > top) & (Y < 150); face(m, cols, k, sc, tone, str_=0.8); tl = (Y > foot-talus*np.clip(1-np.minimum(np.abs(X-x0), np.abs(X-x1))/40*0-np.maximum(0, np.maximum(x0-X, X-x1))/talus/1.5, 0, 1)*((X > x0-40) & (X < x1+40))) & (Y < 150) & (X > x0-40) & (X < x1+40); c.fill(tl, cols, tone+0.05+(fbm(8, 5, k+5)-0.5)*0.6-(Y-foot)/80, 0.45); e = rim(m, P['L'][0], 0) | rim(m, 0, -1); put(c, e & (noise(4, 4, k+6) > 0.4), edge, 0.5); return m
    butte(62, 92, 70, 104, P['far'], 21, 9, 0.44); butte(196, 246, 66, 104, P['far'], 24, 10, 0.44); butte(150, 162, 80, 106, P['far'], 26, 6, 0.5, 16); mist(104, 0.75, 16)
    butte(236, 330, 46, 112, P['mid'], 31, 12, 0.46); mist(116, 0.6, 18)
    # the gorge, full of light and haze, and the two lips the bridge ties together
    c.fill(Y > 107+(noise(11, 9, 34, X, Y*0)-0.5)*7, P['mid'], 0.50-(Y-108)/80+strata(35)*0.5+(fbm(16, 22, 33, 4)-0.5)*0.6, 0.6); mist(118, 0.85, 22)
    lipL = np.where(X < 126+(noise(9, 8, 41)-0.5)*7-(Y-92)*0.22, 91+(noise(9, 9, 42, X, Y*0)-0.5)*3, 999); lipR = np.where(X > 212+(noise(9, 8, 43)-0.5)*7+(Y-88)*0.30, 87+(noise(9, 9, 44, X, Y*0)-0.5)*3-np.clip((X-240)/14, 0, 4)*5, 999)
    for lp, k in ((lipL, 45), (lipR, 47)): m = Y > lp; face(m, P['rock'], k, 9, 0.50+amb-np.clip((Y-lp)/90, 0, 0.4)); put(c, rim(m, 0, -1), edge, 0.85); c.fill(m & (Y < lp+3), P['road'], 0.66+amb, 0.3)
    mist(134, 0.55, 20)
    # the rope bridge
    x0, x1 = 118, 220; ya = lambda x: 91+(87-91)*(x-x0)/(x1-x0)+13*(1-((x-(x0+x1)/2)/((x1-x0)/2))**2); wd = t['wood']
    for x in range(x0, x1+1):
        y = int(round(ya(x))); top = int(round(ya(x)-9-2*np.abs((x-169)/51)**2)); on = float(np.clip(0.4+0.6*((x*7) % 5)/5, 0, 1)); c.p[y, x] = rgb(wd[3 if x % 3 else 1]); c.p[y+1, x] = rgb(wd[0]); c.p[top, x] = rgb(wd[1]); (x-x0) % 7 == 0 and dots(c, [(x, j) for j in range(top, y)], wd[1], 0.9); x % 3 == 1 and dots(c, [(x, y-1)], wd[4]); (x-x0) % 7 == 3 and dots(c, [(x, y+2)], wd[0])
    for x, y in ((x0, 91), (x1, 87)): put(c, box(x-2, y-14, x+2, y+2), wd[1]); put(c, box(x-2, y-14, x-1, y+2), wd[4]); put(c, box(x-3, y-15, x+3, y-13), wd[3])
    # the ground we stand on: the road, coming from the lip and widening
    top = 124+(fbm(26, 9, 51, 3, X, Y*0)-0.5)*7-13*np.clip((132-X)/90, 0, 1)-10*np.clip((X-250)/90, 0, 1); g = Y > top; q = np.clip((Y-118)/(H-118), 0, 1)
    c.fill(g, P['rock'], 0.52+amb+(fbm(24, 9, 52, 4)-0.5)*0.7+strata(53)*0.4-q*0.14, 0.5); mid = 150+48*q**1.2+np.sin(q*4.2)*-14; half = 19+72*q**1.25; ed = (X-mid)/half+(fbm(9, 5, 55, 3)-0.5)*0.35; way = g & (np.abs(ed) < 1)
    rut = np.abs(np.abs(ed+(fbm(30, 30, 56)-0.5)*0.15)-0.42) < 0.085; peb, pw, _, _ = cells(5, 57, 0.45); c.fill(way, P['road'], 0.62+amb+(fbm(34, 6, 58, 4)-0.5)*0.75-rut*0.15-q*0.10+0.10*pool(150, 140, 90, 1.0), 0.5); c.fill(way & (peb < 0.16) & (pw > 0.55), P['road'], 0.45+pw*0.4+amb, 0.2); put(c, shift(way & (peb < 0.16) & (pw > 0.55), 1, 1) & way, hexes(P['road'])[1], 0.5)
    put(c, way & ~shift(way, 1, 0) | (way & ~shift(way, -1, 0)), hexes(P['rock'])[2], 0.6); put(c, rim(g, 0, -1) & (noise(6, 6, 59) > 0.3), edge, 0.75)
    # the wall it fell from
    wl = X > 262+(noise(26, 22, 61)-0.5)*16-26*np.clip((Y-92)/50, 0, 1)**2+30*np.clip((24-Y)/24, 0, 1)-14*(Y > 58)*np.clip((Y-58)/12, 0, 1); wl &= Y < 170; face(wl, P['rock'], 62, 15, 0.50+amb-np.clip((X-262)/200, 0, 0.35)); e = rim(wl, -1, 0); put(c, e & (noise(4, 6, 63) > 0.25), edge, 0.9)
    scar = wl & (np.hypot((X-300-(noise(8, 8, 64)-0.5)*20)/34, (Y-66-(noise(9, 9, 65)-0.5)*20)/52) < 1); xx = X+(noise(6, 6, 66)-0.5)*4; dd, who, dx, dy = cells(12, 67, 1.7, xx, Y); c.fill(scar, P['rock'], 0.62+amb+(who-0.5)*0.55-dx*0.45-dy*0.25-0.25*(dd > 0.72), 0.35); put(c, scar & ~shift(scar, 0, -1) & (Y > 60) | (scar & ~shift(scar, 0, 1)), hexes(P['rock'])[0], 0.7)
    # the slide: a heap of slabs, big ones low, their shadow on the road
    r = np.random.default_rng(8); heap_ = []
    for _ in range(150):
        x = r.uniform(196, 352); crown = 170-70*np.clip((x-196)/76, 0, 1)**0.75; y = r.uniform(crown, 171); s = r.uniform(3.5, 8)+9*r.random()**2.5*np.clip((y-crown)/50+0.3, 0, 1); heap_.append((y, x, s))
    pile = np.zeros((H, W), bool); hx = 170-70*np.clip((X-196)/76, 0, 1)**0.75; under = (Y > hx+5) & (X > 200) & (Y < 170); c.glaze((Y > 158) & (Y < 176+(noise(9, 4, 70)-0.5)*5) & (X > 176+(Y-158)*-0.2+(noise(5, 5, 71)-0.5)*8), t['shade'], FULL*0.48); c.fill(under, P['rock'], 0.14+(fbm(5, 5, 72)-0.5)*0.3, 0.4)
    grit = fbm(4, 3, 79)-0.5
    def boulder(x, y, s, k):
        """a slab: a lit top, a front, and a side turned away"""
        a0 = r.uniform(0, 6.28); n = int(r.integers(5, 8)); pts = [(x+np.cos(a0+i*6.283/n)*s*r.uniform(0.82, 1.15)*1.15, y+np.sin(a0+i*6.283/n)*s*r.uniform(0.75, 1.05)*0.82) for i in range(n)]; m = poly(*pts)
        tilt = r.uniform(-0.35, 0.35); u, v = (X-x)/s, (Y-y)/s; ridge = v-tilt*u*1.4+0.18; sd = u-r.uniform(-0.1, 0.45)-v*0.3
        tone = np.where(ridge < 0, 0.80, np.where(sd < 0, 0.56, 0.24))+r.uniform(-0.07, 0.07)+amb+np.roll(grit, k*13, 1)*0.28+0.10*np.sin((v-tilt*u)*9+k)*(ridge > 0); c.glaze(shift(m, 2, 2) & ~m, t['shade'], FULL*0.45); c.fill(m, P['rock'], tone, 0.3); e = rim(m, -1, 0) | rim(m, 0, -1); put(c, e & (Y < y+s*0.1), edge, 0.6); put(c, rim(m, 1, 0) | rim(m, 0, 1), dark, 0.55)
    dark = hexes(P['rock'])[0]
    for n, (y, x, s) in enumerate(sorted(heap_)): boulder(x, y, s, 80+n % 40)
    for n, (x, y, s) in enumerate(((206, 164, 9), (226, 166, 14), (256, 160, 19), (190, 170, 5), (178, 166, 3), (240, 176, 7), (214, 175, 4), (166, 172, 2.5), (290, 168, 20), (200, 180, 3), (262, 182, 6))): c.glaze(ell(x+s*0.5, y+s*0.75, s*1.5, s*0.35), t['shade'], FULL*0.5); boulder(x, y, s, 130+n)
    # a tree it brought with it
    put(c, line([(232, 128), (266, 150)], 4), wd[1]); put(c, line([(231, 126), (265, 148)], 1), wd[4]); put(c, line([(240, 133), (236, 122)], 2), wd[1]); put(c, line([(250, 140), (254, 128)], 2), wd[1]); leaves(c, [(230, 122, 9, 6), (238, 118, 7, 5), (254, 125, 7, 5)], P['leaf'], P['L'], 141, 3, 0.5, edge, 0.0, 0.1)
    # the barrier: two trestles and a painted board
    c.glaze(poly((118, 168), (202, 168), (212, 175), (128, 175)), t['shade'], FULL*0.48)
    def plank(a, b, w, k, paint_=False):
        a, b = np.array(a, float), np.array(b, float); dv = (b-a)/np.hypot(*(b-a)); s = (X-a[0])*dv[0]+(Y-a[1])*dv[1]; q_ = -(X-a[0])*dv[1]+(Y-a[1])*dv[0]; m = (s >= 0) & (s < np.hypot(*(b-a))) & (np.abs(q_) < w/2); tone = 0.58+amb*1.4-q_/w*0.45*np.sign(dv[0] or 1)+(fbm(12, 1.6, k, 3, s, q_)-0.5)*0.55-0.1*(X-150)/60; c.fill(m, P['wood'], tone, 0.35)
        if paint_: st = m & (((s+q_*1.0) % 18) < 9); c.fill(st, ramp('#6a1c3a', '#a82c3c', '#dc4c40', '#ff9068') if not dusk else ramp('#3c1240', '#741c44', '#b8383e', '#ff7c50'), tone, 0.35)
        put(c, rim(m, 0, -1), edge, 0.75); put(c, rim(m, 0, 1), wd[0], 0.8)
    for x, o in ((133, -1), (187, 1)): plank((x+o*2, 141), (x+o*13, 170), 3.4, 151+x); plank((x, 126), (x, 171), 5, 152+x)
    plank((118, 135), (203, 133), 8, 155, True); plank((120, 150), (201, 151), 8, 157, True)
    for x in (133, 187): dots(c, [(x-1, 133), (x-1, 150), (x+1, 135), (x+1, 152)], wd[0]); dots(c, [(x-2, 132), (x-2, 149)], '#fff0c0')
    put(c, box(159, 137, 160, 141), wd[0]); lantern(c, 160, 144, 9, 10, [wd[0], wd[1], wd[2], '#ffd890'], dusk)
    if dusk: glow(c, 160, 149, 56, '#ff9a40', 0.42, 2.2); glow(c, 160, 149, 15, '#ffe4a0', 0.45, 1.5)
    # brush at the verges
    for x, y, k in ((84, 150, 1), (98, 166, 2), (110, 140, 3), (286, 190, 4), (300, 178, 5), (78, 184, 6)): leaves(c, [(x, y, 8+k % 3, 5), (x+7, y+2, 6, 4)], P['leaf'], P['L'], 160+k, 2.8, 0.5, edge, 0.0, 0.08); blades(c, y+2, y+7, P['leaf'], 170+k, (4, 8), 22, 0.4, x-9, x+14)
    # dust in the light
    ang = np.arctan2(Y-sy+12, X-sx); bm = np.clip(np.sin(ang*23)*0.5+np.sin(ang*37+1)*0.5, 0, 1)*pool(sx, sy, 210, 1.0)*(Y > 60)*np.clip((132-Y)/14, 0, 1); c.add(t['glow'], steps(bm*(0.24 if dusk else 0.20), 8)); motes(c, box(150, 90, 300, 170), 181, 70, t['glow'], (0.2, 0.6))
    # nearest: the canyon's own shoulder on both sides, an overhang above
    nl = X < 62-24*np.clip((Y-20)/60, 0, 1)+(noise(20, 26, 191)-0.5)*22+np.floor(noise(9, 13, 192)*3)*3+34*np.clip((18-Y)/30, 0, 1)+20*np.clip((Y-150)/66, 0, 1)**2; xx = X+(fbm(18, 26, 193, 3)-0.5)*20; dd, who, dx, dy = cells(17, 194, 2.2, xx, Y)
    c.fill(nl, P['near'], 0.40+(who-0.5)*0.36+dx*0.34+strata(195)*0.6-(40-X)/200, 0.4); e = rim(nl, 1, 0) | rim(nl, 0, -1); put(c, e & (noise(4, 7, 196) > 0.2), edge, 0.95); put(c, shift(e, -1, 0) & (noise(4, 9, 197) > 0.6), edge, 0.5)
    nr = X > 346-(noise(20, 26, 201)-0.5)*22-np.floor(noise(9, 13, 202)*3)*3-26*np.clip((16-Y)/30, 0, 1)-34*np.clip((Y-160)/56, 0, 1)**1.5; dd, who, dx, dy = cells(17, 204, 2.2, xx, Y); c.fill(nr, P['near'], 0.36+(who-0.5)*0.36-dx*0.30+strata(205)*0.6, 0.4); e = rim(nr, -1, 0) | rim(nr, 0, -1); put(c, e & (noise(4, 7, 206) > 0.3), edge, 0.85)
    leaves(c, [(20, 214, 30, 14), (60, 220, 26, 12), (368, 214, 30, 16)], P['near'], P['L'], 211, 4, 0.5, edge, 0.05, 0.1); lowk = FULL.copy(); lowk[:, 104:282] = False; blades(c, 206, 224, P['near'], 212, (8, 18), 200, 0.4, keep=lowk)
    # a bough reaching in at the top
    leaves(c, [(-4, -2, 60, 20), (54, -6, 44, 14), (92, -8, 34, 13), (18, 16, 26, 10)], P['near'], (0.6, 0.9), 215, 4.6, 0.45, edge, 0.0, 0.14)
    shade(c, t['shade'], 180, 110, 250, 155, 0.72, 0.7)
    return c
if __name__ == '__main__':
    for n in sys.argv[2:] or list(TIMES): paint(TIMES[n]).save(f'{sys.argv[1]}/rockfall-{n}.png')
