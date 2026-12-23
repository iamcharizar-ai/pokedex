"""The Lantern Rest, the inn's common room: a wet evening, and the morning after.   python tools/paint/inn.py <folder>"""
import sys
from kit import *
VX, VY = 192, 94
TIMES = {
 'evening': dict(wood=['#150d26', '#291733', '#48263a', '#78403a', '#b0683e', '#e4a050', '#ffd98c'], plaster=['#23183a', '#3b2947', '#5f4050', '#935f52', '#cc9260', '#f3cb86'], stone=['#1c1732', '#322a48', '#544459', '#83635e', '#bd8c68', '#f2c88a'],
   floor=['#170f2a', '#2b1a36', '#4a2a3e', '#7a443c', '#b26c40', '#e8a655', '#ffdf98'], frame=['#0a0719', '#130c22', '#20132c', '#35203a', '#5a3440'], edge='#ffb456', glass=['#0c1838', '#142a56', '#224674', '#3f6c98', '#7ea8c6'],
   rug=['#2a1034', '#4a1838', '#7c2a3a', '#b04a3c', '#dc7e48'], rug2=['#3a2848', '#6a4452', '#b07c58', '#ecc07a', '#ffe6a8'], metal=['#1c1226', '#4c2e38', '#96603c', '#ffce7a'], amb=0.10, day=False),
 'morning': dict(wood=['#2b2440', '#463650', '#6c4d56', '#98705c', '#c89a68', '#f0cc88', '#fff0c0'], plaster=['#565a80', '#7a7c98', '#a29ea6', '#ccbfae', '#efe0be', '#fff8dc'], stone=['#38385c', '#565878', '#7e7e92', '#a8a2a2', '#d6c8ac', '#fcedc6'],
   floor=['#2f2848', '#4b3b56', '#73545a', '#a07860', '#d2a46c', '#f8d894', '#fff6d0'], frame=['#181630', '#25203c', '#372c48', '#523e52', '#7a5a5a'], edge='#ffe6a0', glass=['#8fc4e8', '#b4dcf0', '#d8f0f2', '#fff8dc', '#fffef4'],
   rug=['#4a2a50', '#6c3650', '#9c4c54', '#cc7660', '#f0a878'], rug2=['#6a5a78', '#94808a', '#c8ac90', '#f4dcac', '#fff4d4'], metal=['#2c2844', '#5e4c58', '#a47c54', '#f6d890'], amb=0.36, day=True)}

def paint(t):
    c = Canvas(); P = {k: (ramp(*v) if isinstance(v, list) and k not in ('metal',) else v) for k, v in t.items()}; day, metal = t['day'], t['metal']
    hx, hy = 196, 124; lamps = [(162, 44), (243, 50), (84, 46), (312, 42)]
    # what the light does: the fire and the lanterns, or the sun through the panes
    lt = np.full((H, W), t['amb'])
    if day: lt += 0.16*pool(130, 100, 260, 1.0) + 0.10*(Y < 60)*0 - 0.10*np.clip((X-230)/150, 0, 1)
    else:
        lt += 0.62*pool(hx, hy, 200, 1.7, 1.25, 1.0)
        for x, y in lamps: lt += 0.40*pool(x, y+6, 92, 1.7)
    lt = np.minimum(lt, 0.86)
    back = box(56, 30, 332, 141); yb = 141
    # ceiling, its joists running away from us
    ceil = (Y < 30) | (~back & (Y < VY) & (np.abs(X-VX)*(VY-30)/(VX-56) < (VY-Y))); dep = 1/np.maximum(4, VY-Y); u = (X-VX)*dep*64
    c.fill(ceil, P['wood'], lt*0.75 - 0.06 + boards(u, dep*3000, 9, 5, 0.22)*0.6, 0.5); j = np.abs(((u+17) % 34)-17) < 3.4; c.fill(ceil & j, P['wood'], lt*0.55 - 0.05 + (fbm(3, 20, 8)-0.5)*0.3, 0.4); put(c, ceil & rim(j, -1 if day else 1, 0), t['edge'], 0.30)
    # side walls and the back wall: plaster over wainscot, held by timbers
    pl = lt + (fbm(34, 22, 11, 4)-0.5)*0.42 + (noise(3, 3, 12)-0.5)*0.05
    side = ~back & ~ceil & (np.abs(X-VX) > 136); c.fill(side, P['plaster'], pl-0.10+(0.20*pool(30, 70, 60, 1.0)+0.16*pool(372, 66, 50, 1.0) if not day else 0), 0.55); c.fill(back & (Y < 104), P['plaster'], pl+0.04 - np.clip((42-Y)/22, 0, 1)*0.18, 0.55)
    w = back & (Y >= 104); c.fill(w, P['wood'], lt*0.86 - 0.05 + boards(X, Y, 8, 21, 0.24), 0.45); c.fill(side & (Y > VY+10*(np.abs(X-VX)/136)), P['wood'], lt*0.6 - 0.10 + boards(X, Y, 11, 22, 0.2), 0.45)
    beam(c, 56, 332, 101, 105, P['wood'], lt+0.10, 23, -1, t['edge'], 0.45); beam(c, 56, 332, 30, 37, P['wood'], lt*0.8, 24, 1, t['edge'], 0.35); beam(c, 56, 332, 136, 141, P['wood'], lt*0.7-0.05, 25, -1)
    for x in (56, 100, 156, 230, 326): post(c, x, x+6, 37, 136, P['wood'], lt*0.85, 30+x, 1 if x < hx else -1, t['edge'], 0.40)
    for a in ((106, 37, 118, 49), (62, 37, 74, 49)): pass
    # the windows: rain running down the blue, or the whole morning
    for wx, ww in ((112, 40), (66, 30)):
        put(c, box(wx-4, 44, wx+ww+4, 100), '#%02x%02x%02x' % tuple(int(q) for q in P['wood'][1])); g = box(wx, 48, wx+ww, 96)
        if day:
            c.fill(g, P['glass'], 0.05 + (Y-48)/60 + (fbm(16, 9, 41, 3)-0.5)*0.7, 0.6); top = 82 - 9*fbm(20, 9, 42, 3, X, Y*0); c.fill(g & (Y > top), ramp('#4f9480', '#74b47c', '#a8d47c', '#dcee9c'), 0.4+(Y-top)/22+(noise(5, 4, 43)-0.5)*0.4, 0.5)
        else:
            c.fill(g, P['glass'], 0.60 - (Y-48)/90 + (fbm(14, 10, 41, 3)-0.5)*0.8, 0.6); hill = 80 - 10*fbm(22, 9, 42, 3, X, Y*0); c.fill(g & (Y > hill), ramp('#081026', '#0e1c3a', '#183050'), 0.6-(Y-hill)/16, 0.4)
            run = g & (noise(2, 13, 44) > 0.66); put(c, run, '#7ea8c6', 0.32); r = np.random.default_rng(4+wx)
            for _ in range(ww): x, y = r.integers(wx, wx+ww), r.integers(48, 95); dots(c, [(x, y)], '#c4e0ee', 0.8); dots(c, [(x, y+1)], '#0c1838', 0.5)
            put(c, g & (Y > 88) & (noise(6, 4, 46) > 0.4), '#ffb45c', 0.16)
        for x in (wx+ww//2-1, ): put(c, box(x, 48, x+2, 96), '#%02x%02x%02x' % tuple(int(q) for q in P['wood'][2])); put(c, box(x+(1 if not day else 0), 48, x+(2 if not day else 1), 96), t['edge'], 0.45)
        put(c, box(wx, 70, wx+ww, 72), '#%02x%02x%02x' % tuple(int(q) for q in P['wood'][2])); put(c, box(wx, 71, wx+ww, 72), t['edge'], 0.35)
        fr = box(wx-4, 44, wx+ww+4, 100) & ~g; c.fill(fr, P['wood'], lt+0.10+(fbm(5, 5, 47)-0.5)*0.4, 0.4); bevel(c, box(wx-4, 44, wx+ww+4, 100), P['wood'], 1, 0, 4, 0, 0.6, 0.7)
        c.fill(box(wx-6, 97, wx+ww+6, 101), P['wood'], lt+0.28+(fbm(9, 3, 48)-0.5)*0.4, 0.4); put(c, box(wx-6, 97, wx+ww+6, 98), t['edge'], 0.6)
        # short curtains and a pot on the sill
        for s, x0 in ((1, wx-3), (-1, wx+ww+3)):
            q = (X-x0)*s; m = (q >= 0) & (q < 9-np.clip((Y-48)/9, 0, 5)+np.sin(Y/5)*0.6) & (Y >= 46) & (Y < 82); c.fill(m, P['rug'], lt+0.10+np.sin(q*1.7)*0.18+(day)*0.12, 0.4)
        put(c, box(wx-6, 45, wx+ww+6, 46), metal[2])
    leaves(c, [(120, 92, 5, 4), (124, 90, 4, 4)], ramp('#12263a', '#1e4440', '#3a6a48', '#7a9a50') if not day else ramp('#2a5a50', '#3f8a58', '#78b862', '#cce484'), (1, -0.4) if not day else (-0.6, -1), 51, 2.6, 0.5); put(c, box(119, 94, 126, 97), '#8a4a3a' if not day else '#c47a58'); put(c, box(118, 93, 127, 94), '#c87848' if not day else '#f0b080')
    # the hearth: the chimney breast, the mantel, the fire
    br = poly((166, 141), (168, 90), (173, 30), (219, 30), (224, 90), (226, 141)); uu = (X-hx)/30; c.fill(br, P['stone'], lt*0.92 + bricks(9, 6, 61) - np.abs(uu)**3*0.18 + (0 if day else -0.02), 0.45); put(c, rim(br, -1, 0), t['edge'], 0.4); put(c, rim(br, 1, 0), '#%02x%02x%02x' % tuple(int(q) for q in P['stone'][0]), 0.6)
    arch = (box(178, 114, 215, 141)) | (ell(196, 115, 18.5, 11) & (Y < 116)); ring = (box(174, 114, 219, 141)) | (ell(196, 115, 22.5, 15.5) & (Y < 116)); ang = np.arctan2(Y-115, X-196)
    c.fill(ring & ~arch, P['stone'], lt+0.10 + (num(np.where(Y < 115, ang*6, Y/5+40), 63)-0.5)*0.4 - 0.25*((np.where(Y < 115, ang*6, Y/5) % 1) < 0.16), 0.35); c.fill(arch, ramp('#0b0716', '#170c1e', '#2c1424', '#50202a') if not day else ramp('#17142c', '#231c36', '#352a42', '#4e3c4c'), 0.15+(Y-104)/60+bricks(6, 4, 64)*0.6, 0.4)
    if not day:
        f = fbm(7, 13, 65, 3, X, Y); d = np.hypot((X-hx)/15, (Y-139)/28); fl = arch & (d + (f-0.5)*0.9 < 0.95) & (Y < 138); c.fill(fl, ramp('#b83a24', '#e8642c', '#ff9a3a', '#ffcf60', '#fff4c0'), 1.05-d*1.05-(f-0.5)*0.9, 0.35)
    for x0, y0, x1, y1 in ((182, 138, 211, 135), (185, 135, 208, 139)): put(c, line([(x0, y0), (x1, y1)], 3), '#3a1c26' if not day else '#4a3a48'); put(c, line([(x0, y0-1), (x1, y1-1)], 1), '#ff9a4a' if not day else '#8a7478', 0.8)
    if day: motes(c, arch & (Y > 134), 66, 18, '#f08a50', (0.4, 0.9)); 
    c.fill(box(166, 141, 227, 147), P['stone'], lt+0.18+bricks(13, 7, 67), 0.4); put(c, box(166, 141, 227, 142), t['edge'], 0.55)
    c.fill(box(161, 86, 232, 92), P['wood'], lt+0.14+(fbm(30, 2, 68)-0.5)*0.5, 0.35); put(c, box(161, 85, 232, 86), t['edge'], 0.75 if day else 0.4); put(c, box(161, 91, 232, 92), t['edge'], 0.7 if not day else 0.1); put(c, box(163, 92, 230, 95), '#%02x%02x%02x' % tuple(int(q) for q in P['stone'][0]), 0.55)
    for x, h, cs in ((170, 9, ('#3a4a5c', '#6c8a94', '#d0e4d8')), (175, 6, ('#7a3a34', '#c06a48', '#ffc48a')), (212, 7, ('#7a3a34', '#c06a48', '#ffc48a')), (217, 10, ('#2f5048', '#5a8a64', '#c4e0a0')), (222, 7, ('#6a5a3c', '#b89450', '#ffe49a'))): bottle(c, x, 85, h, cs, 4)
    # the house sign over the mantel: a lantern on a board, no words
    c.fill(box(183, 56, 210, 79), P['wood'], lt*0.7+0.04+boards(Y, X, 6, 69, 0.2), 0.4); bevel(c, box(183, 56, 210, 79), P['wood'], 0, 1 if not day else -1, 5, 0, 0.7, 0.7); 
    e = ['#ffcf6a', '#fff2b4'] if not day else ['#e8a848', '#fff0b0']; put(c, box(193, 64, 200, 73), e[0]); put(c, box(195, 65, 198, 72), e[1]); put(c, box(194, 62, 199, 64), metal[2]); put(c, box(196, 59, 197, 62), metal[2]); put(c, box(192, 73, 201, 74), metal[2])
    for a in ((188, 65), (189, 69), (187, 72), (204, 65), (203, 69), (205, 72)): put(c, box(a[0], a[1], a[0]+2, a[1]+1), e[0], 0.8)
    # shelves behind the bar
    sh = box(238, 42, 324, 108); c.fill(sh, P['wood'], lt*0.55-0.03+boards(X, Y, 9, 71, 0.2)*0.6, 0.45); bevel(c, sh, P['wood'], 0, 1, 3, 0, 0.6, 0.8); r = np.random.default_rng(9)
    kinds = [('#23485a', '#4a8a92', '#c4f0e0'), ('#5a2436', '#a4463e', '#ffb07a'), ('#3a5030', '#7a9446', '#e4f09a'), ('#6a4a24', '#c08a3a', '#ffe08a'), ('#3a3060', '#6c5c98', '#d4c4f4')]
    for y in (60, 76, 92, 107):
        x = 241
        while x < 318:
            if r.random() < 0.10: x += 4; continue
            if r.random() < 0.22: mug(c, x, y, ['#%02x%02x%02x' % tuple(int(q) for q in P['wood'][i]) for i in (2, 4, 5, 6)]); x += 7; continue
            ww = int(r.integers(3, 5)); bottle(c, x, y, int(r.integers(7, 13)), kinds[int(r.integers(5))], ww); x += ww+int(r.integers(1, 3))
        c.glaze(box(238, y-14, 324, y), '#120a24' if not day else '#38305a', np.clip(0.52-(lt-0.2)*0.7, 0, 0.6)); c.fill(box(236, y, 326, y+3), P['wood'], lt*0.95+(fbm(20, 2, 72+y)-0.5)*0.4, 0.3); put(c, box(236, y, 326, y+1), t['edge'], 0.45)
    # floor
    fm = Y >= np.maximum(yb, VY + np.abs(X-VX)*(yb-VY)/136); d = 1/np.maximum(2, Y-VY); u = (X-VX)*d*47; fl = lt*0.92 - 0.02 + boards(u, d*5200, 11, 81, 0.26, 42)*0.85
    if not day: fl += 0.34*pool(hx, 142, 74, 1.3, 1.5, 0.8)
    if day:
        sun = np.zeros((H, W)); 
        for wx, ww in ((112, 40), (66, 30)):
            for a, b in ((0, ww//2-1), (ww//2+1, ww)):
                for q0, q1 in ((0.0, 0.46), (0.54, 1.0)):
                    at = lambda s, q: (wx+s*1.45+46+q*46, 152+q*46); sun = np.maximum(sun, poly(at(a, q0), at(b, q0), at(b, q1), at(a, q1)))
        fl += sun*0.40
    c.fill(fm, P['floor'], fl, 0.5); c.glaze(fm & (Y < yb+3), '#120a24' if not day else '#38305a', FULL*0.35)
    # a round rug in the middle, worn, for people to stand on
    q = np.hypot((X-190)/74, (Y-183)/20); rm = fm & (q < 1); base = lt*0.92+(0.30*pool(hx, 142, 80, 1.3, 1.5, 0.8) if not day else sun*0.36); rt = base*0.8+0.06+(fbm(9, 4, 84, 3)-0.5)*0.16+(noise(2, 1.5, 83)-0.5)*0.2 + (0.05 if not day else 0.02); c.fill(rm, P['rug'], rt, 0.4); band = rm & (((q > 0.84) & (q < 0.92)) | ((q > 0.52) & (q < 0.57))); c.fill(band, P['rug2'], rt+0.05, 0.4)
    star = rm & (q > 0.60) & (q < 0.81) & (np.abs(((np.arctan2((Y-183)/20, (X-190)/74)*9/np.pi) % 2)-1) < 0.62-np.abs(q-0.70)*5); c.fill(star, P['rug2'], rt-0.05, 0.4); put(c, rim(rm, 0, -1), t['edge'], 0.35); c.glaze(shift(rm, 0, 2) & ~rm, '#120a24' if not day else '#38305a', FULL*0.5)
    # the settle under the window with a little table
    for x in (108, 148): post(c, x, x+3, 118, 146, P['wood'], lt*0.9, 90+x, 1 if not day else -1, t['edge'], 0.5)
    c.glaze(box(104, 110, 157, 146), '#120a24' if not day else '#38305a', FULL*0.35); c.fill(box(106, 112, 154, 128), P['wood'], lt*0.75+0.06+boards(X, Y, 7, 91, 0.25), 0.4); put(c, box(106, 111, 154, 112), t['edge'], 0.6); c.fill(box(106, 128, 155, 133), P['rug'], lt+0.12+(noise(4, 3, 92)-0.5)*0.4, 0.4); put(c, box(106, 128, 155, 129), t['edge'], 0.4); c.fill(box(107, 133, 154, 136), P['wood'], lt*0.6, 0.4)
    for x, cc in ((110, ('#2c4a62', '#4c7c8c')), (141, ('#7c5a2c', '#c89648'))): m = box(x, 119, x+10, 129) & ~(((X == x) | (X == x+9)) & ((Y == 119))); c.fill(m, ramp(cc[0], cc[1], '#ffdc98' if not day else '#fff0c0'), lt+0.05+(X-x-5)/26*(1 if not day else -1), 0.5)
    # the bar, coming toward us
    fx = 250; top, bot = lambda x: VY+(x-VX)*(112-VY)/(fx-VX), lambda x: VY+(x-VX)*(144-VY)/(fx-VX)
    face = (X >= fx) & (Y >= top(X)) & (Y < bot(X)); dd = 47/np.maximum(1, X-VX); hh = (Y-top(X))/np.maximum(1, bot(X)-top(X)); fu = dd*300
    c.glaze(fm & (Y >= bot(X)-1) & (X >= fx-12) & (Y < bot(X+16)+5), '#120a24' if not day else '#38305a', FULL*0.5)
    c.fill(face, P['wood'], lt*0.88+(0.10 if not day else 0.05)+(fbm(6, 30, 95, 3)-0.5)*0.4-hh*0.12, 0.45); pan = face & (hh > 0.22) & (hh < 0.82) & (((fu % 34) > 5)); inner = pan; c.fill(inner, P['wood'], lt*0.72+(fbm(5, 26, 96, 3)-0.5)*0.4, 0.45); put(c, rim(inner, 0, 1) | rim(inner, 1, 0), t['edge'], 0.42); put(c, rim(inner, 0, -1) | rim(inner, -1, 0), '#%02x%02x%02x' % tuple(int(q) for q in P['wood'][0]), 0.6)
    tp = (X >= fx-4) & (Y >= 109) & (Y < top(X)+1); c.fill(tp, P['wood'], lt+0.20+(fbm(24, 2.5, 97, 4, X+Y*3, Y)-0.5)*0.55, 0.45); lip = (X >= fx-4) & (Y >= top(X)-1) & (Y < top(X)+3+(X-fx)*0.02); c.fill(lip, P['wood'], lt+0.30, 0.35); put(c, rim(lip, 0, -1), t['edge'], 0.75)
    wood = ['#%02x%02x%02x' % tuple(int(q) for q in P['wood'][i]) for i in (1, 3, 5, 6)]
    mug(c, 262, 113, wood); mug(c, 270, 115, wood); put(c, ell(293, 116, 7, 4) & (Y < 117), metal[2]); put(c, box(288, 112, 291, 115), metal[3]); put(c, box(286, 117, 301, 118), metal[0])
    # stools
    for x, y, s in ((236, 160, 8), (268, 184, 11)):
        for dx in (-s+2, 0, s-3): put(c, line([(x+dx*0.7, y-s*2), (x+dx, y+2)], 2), wood[0]); put(c, line([(x+dx*0.7-1, y-s*2), (x+dx-1, y+2)], 1), t['edge'], 0.45)
        st = ell(x, y-s*2, s, s*0.36); c.fill(shift(st, 0, 2) | st, P['wood'], lt*0.7, 0.3); c.fill(st, P['wood'], lt+0.22+(fbm(8, 2, 98)-0.5)*0.3, 0.4); put(c, rim(st, -1, 0), t['edge'], 0.7); c.glaze(ell(x+3, y+3, s*1.2, 3) & fm, '#120a24' if not day else '#38305a', FULL*0.4)
    # sun through the air
    if day:
        for wx, ww in ((112, 40), (66, 30)):
            for a, b in ((0, ww//2-1), (ww//2+1, ww)):
                m = poly((wx+a, 48), (wx+b, 48), (wx+b*1.45+92, 198), (wx+a*1.45+46, 152), (wx+a, 96)); q = np.clip(1-(Y-48)/175, 0, 1); c.add('#ffe9a8', m*steps(np.clip((Y-64)/30, 0.15, 1)*q*0.36*(0.7+0.6*fbm(18, 40, 99, 3, X-Y*0.9, Y)), 12)); motes(c, m & (Y > 60), 100+wx+a, 26, '#fffbe0', (0.3, 0.9))
        glow(c, 132, 80, 96, '#ffe0a0', 0.16)
    # lanterns, and the great beam they hang from
    near = P['frame']; bl = 0.30 + (0.25*sum(pool(x, 24, 60, 1.4) for x, _ in lamps) if not day else 0.15)
    for x, y in lamps:
        lantern(c, x, y, 11, 13, metal, not day, 20)
        if not day: glow(c, x, y+7, 74, '#ff9a3c', 0.42, 2.4); glow(c, x, y+7, 24, '#ffe0a0', 0.50, 1.6)
        else: put(c, box(x-5, y, x-4, y+13), '#fff4c8', 0.8)
    beam(c, 0, W, 5, 21, near, bl, 111, 1, t['edge'], 0.8 if not day else 0.55)
    if not day: glow(c, hx, 128, 130, '#ff7a30', 0.42, 2.0, 1.3); glow(c, hx, 130, 36, '#ffd080', 0.40, 1.5)
    for x, y, w, h in ((8, 187, 34, 46), (58, 187, 30, 40)): barrel(c, x, y, w, h, P['wood'], lt*0.55+0.04, 131+x, 1, metal[0], t['edge'])
    # nearest: a post with a coat peg each side, and the end of our own table
    post(c, 18, 44, 0, H, near, 0.42, 121, 1, t['edge'], 0.9); post(c, 344, 368, 0, H, near, 0.42, 123, -1, t['edge'], 0.9)
    for s, x in ((1, 44), (-1, 344)): m = poly((x, 58), (x+s*34, 20), (x+s*24, 20), (x, 46)); c.fill(m, near, 0.45+(fbm(6, 6, 124)-0.5)*0.5, 0.35); put(c, rim(m, 0, 1), t['edge'], 0.8)
    tb = poly((-1, 186), (84, 186), (100, 200), (-1, 200)); c.fill(tb, near, 0.62+(fbm(34, 2.5, 126, 4)-0.5)*0.9, 0.4); put(c, rim(tb, 0, -1) | rim(tb, 1, 0), t['edge'], 0.85); c.fill(box(0, 200, 100, 206), near, 0.35, 0.3); post(c, 72, 84, 206, H, near, 0.35, 127, 1, t['edge'], 0.6)
    c.fill(box(26, 189, 34, 194), near, 0.7, 0.3); put(c, box(22, 194, 39, 195), t['edge'], 0.7); put(c, box(28, 180, 32, 190), '#e8c890' if not day else '#d8ccc0'); put(c, box(31, 180, 32, 190), '#fff0c0')
    if not day: put(c, box(29, 175, 31, 180), '#fff4c0'); put(c, box(29, 173, 30, 175), '#ffb040'); glow(c, 30, 177, 46, '#ff9a40', 0.5, 2.0)
    fr = ['#%02x%02x%02x' % tuple(int(q) for q in near[i]) for i in (0, 2, 4)]; 
    for x, y in ((56, 194), (70, 191)): put(c, box(x, y-9, x+8, y), fr[1]); put(c, box(x+7, y-9, x+8, y), t['edge'], 0.8); put(c, box(x, y-10, x+8, y-9), t['edge'], 0.6); put(c, box(x-2, y-7, x, y-6) | box(x-2, y-3, x, y-2) | box(x-3, y-6, x-2, y-3), fr[2])
    shade(c, '#0a0620' if not day else '#2a2450', 195, 112, 250, 160, 0.70, 0.8)
    return c
if __name__ == '__main__':
    for n in sys.argv[2:] or list(TIMES): paint(TIMES[n]).save(f'{sys.argv[1]}/inn-{n}.png')
