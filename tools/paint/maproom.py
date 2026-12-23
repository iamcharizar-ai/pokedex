"""The old professor's map room: a round tower room, a brass telescope, and the day falling in through the dome.   python tools/paint/maproom.py <folder>"""
import sys
from kit import *
from brush import _hash
wood = ramp('#231b3c', '#3e2c4a', '#694552', '#9b6b54', '#cd9d62', '#f3d28a', '#fff4c8'); plas = ramp('#35446a', '#4d6085', '#74889c', '#a8b0a8', '#dad2b0', '#fdf2cc'); dome = ramp('#1f2b50', '#2f4268', '#48627f', '#718c94', '#aebda8', '#efe4b6')
brass = ramp('#33203a', '#5e3a3c', '#8f5e38', '#c08a3c', '#e8b850', '#ffe088', '#fffbe0'); floor = ramp('#2b2546', '#453a5c', '#6c5866', '#9c7f70', '#d0ac7c', '#f8dc9c', '#fff8d8'); near = ramp('#0e0c22', '#181530', '#262040', '#3c2f4e', '#64485a'); edge = '#ffe09a'; sh = '#2a2450'
paper = ramp('#8a7480', '#bba48e', '#e6d2a4', '#fff2cc', '#fffdf0')
def paint():
    c = Canvas(); cor = 60 - ((X-192)/192)**2*20; base = 140 + ((X-192)/192)**2*22; vx, vy = 192, 92
    # daylight comes in at the slit, up and to the right, and lands on the desk and the floor to the left
    air = np.zeros((H, W)); 
    for a, b in ((0.0, 0.30), (0.36, 0.62), (0.68, 1.0)): air = np.maximum(air, poly((186+a*40, 0), (186+b*40, 0), (100+b*112, 200), (100+a*112, 200))*(0.72+0.28*(a == 0.36)))
    lt = 0.30 + 0.20*pool(170, 130, 190, 1.0) + 0.10*pool(200, 40, 120, 1.0); lt -= 0.16*np.clip((np.abs(X-192)-120)/72, 0, 1)
    # the dome: ribs that meet over our heads, and the opening
    zx, zy = 200, -46; ang = np.arctan2(X-zx, Y-zy); r = np.hypot(X-zx, (Y-zy)); rib = (ang/0.165) % 1; dm = Y < cor
    ring = (r/19) % 1; c.fill(dm, dome, lt*0.80 + 0.02 + (num(ang/0.165, 3)-0.5)*0.12 + (_hash(np.floor(ang/0.165), np.floor(r/19), 4)-0.5)*0.10 + (rib-0.5)*0.16 - 0.16*(ring < 0.07) + (fbm(12, 12, 5)-0.5)*0.22 + 0.16*pool(208, 20, 90, 1.2), 0.5)
    b = dm & (np.abs(rib-0.5) > 0.44); c.fill(b, wood, lt*0.55+0.02+(fbm(5, 20, 6)-0.5)*0.3, 0.35); put(c, rim(b, 1, 0) & (X < 200) | rim(b, -1, 0) & (X >= 200), edge, 0.42)
    slit = poly((178, -1), (238, -1), (222, 55), (188, 55)); inn = poly((183, -1), (233, -1), (218, 50), (192, 50)); c.fill(slit, brass, 0.42+(X-208)/90*-1+(fbm(3, 14, 7)-0.5)*0.3, 0.4); put(c, rim(slit, 1, 0) | rim(slit, -1, 0), '#33203a')
    c.fill(inn, ramp('#3f8fdc', '#5fabec', '#8accf6', '#bfe6fa', '#eef8f4'), 0.12+Y/64, 0.8); f = fbm(26, 13, 9, 4); cl = inn & (f+np.clip((Y-12)/90, 0, 0.3) > 0.60); c.fill(cl, ramp('#a8cdea', '#dcecf6', '#ffffff'), 0.5+(f-fbm(26, 13, 9, 4, X+3, Y-4))*5, 0.4); put(c, rim(inn, 1, 0) | rim(inn, -1, 0) | rim(inn, 0, 1), '#fff6cc', 0.8)
    # the round wall, plaster over stone, and the cornice
    wall = (Y >= cor) & (Y < base); c.fill(wall, plas, lt + 0.02 + (fbm(30, 18, 11, 4)-0.5)*0.42 - np.clip((cor+16-Y)/16, 0, 1)*0.20, 0.55)
    st = wall & (fbm(30, 20, 12, 3) + np.clip((Y-104)/60, -0.3, 0.3) > 0.60); c.fill(st, plas, lt - 0.12 + bricks(11, 7, 13), 0.4)
    co = (Y >= cor-4) & (Y < cor+4); c.fill(co, wood, lt*0.9+0.04+(fbm(30, 2, 14, 3, X, Y-cor)-0.5)*0.4, 0.35); put(c, co & (np.floor(Y-cor) == -4), edge, 0.6); put(c, co & (np.floor(Y-cor) == 3), '#231b3c', 0.8); put(c, co & (np.floor(Y-cor) == 0) & (X.astype(int) % 6 < 2), '#dfa840', 0.7)
    # shelves both sides, sunk in the wall: books, and rolls of maps in pigeonholes
    rnd = np.random.default_rng(5); bk = [('#2c3f6a', '#4c6a94', '#a8c4d0'), ('#6a2c40', '#a44a48', '#f0a878'), ('#2c5450', '#4c8468', '#b4d490'), ('#7a5630', '#b88a44', '#ffdc88'), ('#54386a', '#8460a0', '#d8b4dc'), ('#8a7a74', '#c4b094', '#fff0c8')]
    for x0, x1, tilt in ((44, 106, 1), (252, 342, -1)):
        yy = lambda y: y + (cor-60)*(1-(y-60)/80)*0.9 + (base-140)*((y-60)/80)*0.9
        s = (X >= x0) & (X < x1) & (Y >= yy(68)) & (Y < yy(137)); c.fill(s, wood, 0.10+boards(X, Y, 9, 21)*0.4, 0.4)
        rows = (84, 101, 118, 135) if x0 < 100 else (84, 101, 118, 135)
        for n, y in enumerate(rows):
            x = x0+3; holes = (n == 3) or (x0 > 200 and n == 1)
            while x < x1-5:
                dy = int(round((60-((x-192)/192)**2*20-60)*(1-(y-60)/80)*0.9 + ((x-192)/192)**2*22*((y-60)/80)*0.9)); g = y+dy; l = float(lt[min(H-1, g-6), x])
                if holes:
                    if (x-x0) % 14 < 2: put(c, box(x, g-14, x+2, g), hexes(wood)[2]); x += 1; continue
                    q = rnd.random(); cy = g-2-int(rnd.integers(0, 3))*4
                    if cy > g-14: put(c, ell(x+1.5, cy, 2.3, 2.3), hexes(paper)[1 if q < .5 else 2]); dots(c, [(x+1, cy), (x+2, cy)], '#6c5a70'); dots(c, [(x+tilt+1, cy-2)], '#fff2cc')
                    x += 4 if (x-x0) % 14 < 9 else 1
                else:
                    if rnd.random() < 0.06: x += 5; continue
                    w, h = int(rnd.integers(2, 5)), int(rnd.integers(9, 14)); cs = bk[int(rnd.integers(6))]
                    put(c, box(x, g-h, x+w, g), cs[0]); put(c, box(x, g-h, x+w-1, g) if tilt < 0 else box(x+1, g-h, x+w, g), cs[1]); put(c, box(x, g-h, x+w, g-h+1), cs[2]); w > 2 and put(c, box(x, g-h+3, x+w, g-h+4), cs[2], 0.6); x += w
            pl = (X >= x0-1) & (X < x1+1) & (np.floor(Y-yy(y)) >= 0) & (np.floor(Y-yy(y)) < 3); c.fill(pl, wood, lt+0.06+(fbm(16, 2, 23+n)-0.5)*0.4, 0.3); put(c, rim(pl, 0, -1), edge, 0.5)
            c.glaze((X >= x0) & (X < x1) & (Y >= yy(y-15)) & (Y < yy(y-9)), sh, FULL*0.42)
        for x in (x0-3, x1-1): m = (X >= x) & (X < x+4) & (Y >= yy(65)) & (Y < yy(138)); c.fill(m, wood, lt+0.05+(fbm(2, 30, 25+x)-0.5)*0.5, 0.35); put(c, rim(m, 1 if x < 192 else -1, 0), edge, 0.5)
    # the great map on the wall: a coast of our own
    mp = box(114, 70, 172, 118); c.glaze(shift(mp, -2, 3), sh, FULL*0.4); c.fill(mp, ramp('#6c94a4', '#8cb4b4', '#b4d0bc', '#d8e2c0'), 0.45+lt*0.5-0.1+(fbm(9, 9, 31)-0.5)*0.3, 0.4); wx, wy = X+(fbm(9, 9, 36, 3)-0.5)*16, Y+(fbm(9, 9, 37, 3)-0.5)*16; v = fbm(24, 20, 34, 4, wx, wy)-np.hypot((X-141)/38, (Y-94)/30)*0.24; land = mp & box(117, 73, 169, 115) & (v > 0.33); c.fill(land, ramp('#a87a58', '#d0a468', '#ecd08c', '#fff0b8'), 0.25+(v-0.33)*2.0+(noise(4, 3, 35)-0.5)*0.6, 0.4); put(c, rim(land, 1, 0) | rim(land, -1, 0) | rim(land, 0, 1) | rim(land, 0, -1), '#6a4a54', 0.75)
    put(c, mp & ((((X-114) % 12) == 0) | (((Y-70) % 12) == 0)) & ~land, '#fff8dc', 0.25); put(c, line([(128, 104), (134, 96), (143, 94), (149, 86), (156, 84)], 1) & (X.astype(int) % 3 < 2), '#c23c3c'); put(c, box(155, 82, 158, 85), '#c23c3c'); put(c, mp & ~box(116, 72, 170, 116), '#fff2cc', 0.7)
    for y in (68, 117): c.fill(box(111, y, 175, y+3), wood, lt+0.10+(Y-y)*-0.12, 0.3); put(c, box(111, y, 175, y+1), edge, 0.6)
    # floor of old boards with a compass let into it
    fm = Y >= base; d = 1/np.maximum(2, Y-vy); u = (X-vx)*d*47; fl = lt*0.9 + 0.02 + boards(u, d*5200, 10, 41, 0.22, 40)*0.8
    sun = np.zeros((H, W))
    for a, b in ((0.0, 0.30), (0.36, 0.62), (0.68, 1.0)): sun = np.maximum(sun, poly((108+a*108, 163), (108+b*108, 163), (88+b*122, 199), (88+a*122, 199)))
    fl += sun*0.34; c.fill(fm, floor, fl, 0.5); c.glaze(fm & (Y < base+4), sh, FULL*0.4)
    q = np.hypot((X-192)/80, (Y-187)/20); th = np.arctan2((Y-187)/20, (X-192)/80); inlay = ((q > 0.93) & (q < 1)) | ((q > 0.80) & (q < 0.835))
    for n, (R, wd) in enumerate(((0.78, 0.20), (0.50, 0.20))): 
        a = (th + (np.pi/4 if n else 0)) % (np.pi/2); a = np.minimum(a, np.pi/2-a); inlay |= (q < R) & (q*np.sin(a) < wd*(1-q/R)*0.75) & (q > 0.04)
    c.fill(fm & inlay, brass, fl*0.9+0.12, 0.4); half = fm & inlay & (q < 0.78) & (((th*2/np.pi*2) % 1) > 0.5); c.glaze(half, '#33203a', FULL*0.35)
    # the telescope: a brass tube on its wheel and pillar
    c.glaze(fm & ell(208, 150, 46, 5), sh, FULL*0.45)
    px, py = 224, 98; A = np.array([254., 132.]); B = np.array([188., 30.]); ax = (B-A)/np.hypot(*(B-A)); nn = np.array([-ax[1], ax[0]]); s = (X-A[0])*ax[0]+(Y-A[1])*ax[1]; t = (X-A[0])*nn[0]+(Y-A[1])*nn[1]; Lh = np.hypot(*(B-A))
    pil = (np.abs(X-px) < 4+np.clip((Y-134)/3, 0, 5)+2*((Y > 116) & (Y < 120))) & (Y > py) & (Y < 150); c.fill(pil, brass, lt+0.10-(X-px)/16+(noise(2, 20, 51)-0.5)*0.2, 0.35); bevel(c, pil, brass, -1, 0, 5, 0, 0.7, 0.8)
    for x in (-20, 18): m = poly((px-3, 140), (px+3, 140), (px+x+3, 156), (px+x-3, 156)); c.fill(m, brass, lt+0.02, 0.35); put(c, rim(m, 0, -1), '#ffdc78', 0.8)
    wh = np.hypot(X-px, Y-py-4); g = ((wh < 17) & (wh > 13)) | ((wh < 14) & (np.abs(np.sin(np.arctan2(Y-py-4, X-px)*3)) * wh < 1.6)); c.fill(g, brass, lt-0.04-(X-px+Y-py)/60, 0.35); put(c, rim(g, -1, -1), '#ffdc78', 0.55)
    rad = np.where(s < 14, 3.2, np.where(s < 44, 5.0, np.where(s < 96, 7.0, 8.6))) + 1.6*((np.abs(s-44) < 2) | (np.abs(s-96) < 2) | (np.abs(s-14) < 1.5) | (np.abs(s-70) < 1.5)) + 1.8*(s > Lh-5)
    tub = (s > 0) & (s < Lh) & (np.abs(t) < rad); q2 = t/rad; tone = 0.42+0.48*np.exp(-((q2+0.38)/0.34)**2)-0.22*(q2 > 0.40)-0.10*(q2 > 0.75)+0.10*(q2 < -0.8)+(fbm(3, 26, 52, 2, t, s)-0.5)*0.14-0.18*(np.abs(np.floor(s)-46) < 1); c.fill(tub, brass, tone*(0.80+0.24*np.clip(s/Lh, 0, 1)), 0.22); put(c, rim(tub, 1, 0) & (q2 > 0), '#33203a', 0.8)
    f2 = (s > 52) & (s < 84) & (np.abs(t+12) < 1.9); c.fill(f2, brass, 0.7-(t+12)*0.12, 0.3)
    put(c, ell(px, py+4, 4, 4), hexes(brass)[2]); put(c, ell(px-1, py+3, 2, 2), hexes(brass)[5]); put(c, ell(254, 133, 3, 3), hexes(brass)[1]); dots(c, [(253, 131), (254, 131)], '#fffbe0')
    # rolled maps in a tall basket
    for x, h, k in ((236, 26, 0), (241, 32, 1), (246, 24, 2), (251, 30, 0), (256, 25, 1)):
        m = poly((x-2, 150), (x+3, 150), (x+3+(x-246)*0.35, 150-h), (x-2+(x-246)*0.35, 150-h)); c.fill(m, paper, lt+0.18-(X-x)/12, 0.35); put(c, rim(m, 1, 0), '#6c5a70', 0.7); xt = x+(x-246)*0.35; put(c, ell(xt+0.5, 150-h, 3, 1.8), '#fff2cc'); dots(c, [(xt, 150-h), (xt+1, 150-h)], '#8a7480'); put(c, m & (np.abs(Y-(150-h*0.6)) < 1), ['#a44a48', '#4c6a94', '#b88a44'][k])
    bs = poly((229, 142), (264, 142), (260, 166), (233, 166)); c.glaze(ell(244, 166, 24, 4), sh, FULL*0.45); c.fill(bs, wood, lt+0.05-(X-246)/60+0.16*(((X//3+Y//3) % 2) == 0)-0.05, 0.3); put(c, rim(bs, 0, -1) | rim(bs, -1, 0), edge, 0.7)
    # the desk
    c.glaze(poly((104, 160), (214, 160), (206, 172), (90, 172)), sh, FULL*0.5)
    front = box(108, 137, 210, 163); c.fill(front, wood, lt-0.02+(fbm(30, 3, 61, 4)-0.5)*0.5, 0.45); 
    for x0, x1 in ((112, 138), (180, 206)):
        for y0 in (140, 148, 156): m = box(x0, y0, x1, y0+7); c.fill(m, wood, lt+0.06+(fbm(20, 2, 62+y0, 3)-0.5)*0.5, 0.4); put(c, rim(m, 0, -1), edge, 0.35); put(c, rim(m, 0, 1), '#231b3c', 0.8); put(c, box((x0+x1)//2-1, y0+3, (x0+x1)//2+2, y0+4), '#ffdc78')
    c.fill(box(142, 143, 176, 163), wood, 0.08+(Y-143)/160, 0.4); put(c, box(142, 143, 176, 144), '#231b3c')
    top = poly((114, 127), (204, 127), (214, 135), (104, 135)); c.fill(top, wood, lt+0.26+(fbm(34, 2, 63, 4)-0.5)*0.5, 0.45); c.fill(box(104, 135, 215, 138), wood, lt+0.10, 0.3); put(c, box(104, 135, 215, 136), '#fff0b8', 0.85)
    sp = poly((136, 128), (184, 128), (190, 134), (130, 134)); c.fill(sp, paper, 0.72+(fbm(8, 3, 64)-0.5)*0.5, 0.4); put(c, sp & (np.abs(fbm(12, 5, 65, 3)-0.5) < 0.025), '#a46a58', 0.8); put(c, poly((130, 134), (190, 134), (188, 141), (132, 139)), '#e6d2a4'); put(c, box(132, 135, 189, 136), '#fffdf0'); put(c, line([(132, 139), (188, 141)]), '#8a7480')
    put(c, line([(158, 131), (164, 122)], 1) | line([(168, 132), (164, 122)], 1), hexes(brass)[1]); put(c, box(163, 120, 166, 123), hexes(brass)[5])
    for x, y, w, cs in ((112, 133, 17, 1), (114, 129, 14, 0), (113, 126, 15, 3)): put(c, box(x, y-3, x+w, y), bk[cs][1]); put(c, box(x, y-1, x+w, y), bk[cs][0]); put(c, box(x+w-2, y-3, x+w, y), '#fff0c8'); put(c, box(x, y-4, x+w, y-3), bk[cs][2])
    gl = np.hypot(X-199, Y-117); m = gl < 8.5; v = fbm(8, 8, 66, 3); c.fill(m, ramp('#24406c', '#3f6c94', '#74a8b8', '#c4e4d4'), 0.5-(X-199+Y-117)/24, 0.35); c.fill(m & (v > 0.52), ramp('#5a5040', '#98844c', '#d8c070', '#fff0b0'), 0.5-(X-199+Y-117)/24, 0.35); a = (gl >= 8.5) & (gl < 10) & (X-Y < 88); put(c, a, hexes(brass)[4]); put(c, box(198, 126, 201, 130), hexes(brass)[2]); put(c, box(194, 130, 205, 132), hexes(brass)[4])
    put(c, box(207-22, 129, 207-17, 133), '#24304e'); put(c, box(185, 129, 190, 130), '#74a8b8'); put(c, line([(187, 129), (193, 115)]), '#fffdf0'); put(c, line([(192, 119), (194, 114)], 2), '#fff2cc')
    # the light itself, and its dust
    c.add('#ffe8ac', steps(air*(Y > 2)*np.clip(1.06-(Y/215), 0, 1)*0.27*(0.75+0.5*fbm(26, 60, 71, 3, X+Y*0.42, Y)), 12)); motes(c, (air > 0) & (Y > 40), 72, 90, '#fffbe0', (0.25, 0.9)); glow(c, 206, 8, 110, '#ffe8b0', 0.30, 1.8)
    # little worlds hung on threads
    for x, y, rr, cs in ((96, 60, 4, 1), (128, 44, 6, 3), (150, 30, 3, 0), (262, 40, 5, 2), (292, 54, 3, 3)): put(c, box(x, 0, x+1, y-rr), '#b89c78', 0.55); m = np.hypot(X-x, Y-y) < rr+0.4; c.fill(m, ramp(*bk[cs]), 0.45-(Y-y)/(rr*3)+(1 if x < 200 else -1)*(X-x)/(rr*3), 0.3); x == 128 and put(c, (np.hypot((X-x)/11, (Y-y-(X-x)*0.25)/2.4) < 1) & ~(np.hypot((X-x)/9, (Y-y-(X-x)*0.25)/1.4) < 1) & ~(m & (Y < y)), '#ffdc78')
    # nearest: a tall case of books with its ladder, and on the other side a curtain and a stand of charts
    cs = (X < 30) ; c.fill(cs, near, 0.35+(fbm(3, 30, 81, 3)-0.5)*0.6, 0.35)
    for y in (22, 64, 106, 148, 190):
        x = 0
        while x < 24: w, h = int(rnd.integers(4, 8)), int(rnd.integers(24, 35)); col = near[1:4]; m = box(x, y-h, min(25, x+w), y); c.fill(m, near, 0.30+rnd.random()*0.35+(X-x)/w*0.12, 0.3); put(c, m & (np.abs(Y-(y-h+5)) < 1), hexes(near)[4]); put(c, rim(m, 0, -1), '#8a6468', 0.6); x += w
        c.fill(box(0, y, 30, y+5), near, 0.6, 0.3); put(c, box(0, y, 30, y+1), edge, 0.35)
    post(c, 25, 33, 0, H, near, 0.5, 82, 1, edge, 0.9)
    for x0 in (46, 70):
        m = poly((x0, H), (x0+6, H), (x0-20+4, 0), (x0-20, 0)); c.fill(m, near, 0.55+(fbm(3, 20, 83)-0.5)*0.4, 0.3); put(c, rim(m, 1, 0) & (noise(4, 14, 84) > 0.25), edge, 0.85)
    for y in range(14, H, 22): x = 46-20*(1-y/H); m = box(int(x), y, int(x)+28, y+4); c.fill(m, near, 0.6, 0.3); put(c, rim(m, 0, -1), edge, 0.7)
    ed = 350 - 14*np.clip(1-np.abs(Y-118)/118, 0, 1)**0.6*-1 + np.sin(Y/23)*2 - 26*np.clip((40-Y)/40, 0, 1)**2 - 18*np.clip((Y-150)/66, 0, 1); cu = X > ed; fold = np.sin((X-ed)*0.62+np.sin(Y/40)*1.2); c.fill(cu, near, 0.38+fold*0.28+(fbm(5, 40, 85)-0.5)*0.3, 0.4); put(c, rim(cu, -1, 0), edge, 0.85); put(c, cu & (fold > 0.93) & (noise(3, 20, 86) > 0.5), '#8a6468', 0.6)
    for x, h, l in ((318, 52, -5), (327, 66, 2), (337, 58, 7)): m = poly((x-4, H), (x+5, H), (x+5+l, H-h), (x-4+l, H-h)); c.fill(m, near, 0.62-(X-x)/20, 0.35); put(c, rim(m, -1, 0), edge, 0.9); put(c, ell(x+l+0.5, H-h, 5, 2.4), '#b89478'); put(c, ell(x+l+0.5, H-h, 2.4, 1.1), '#181530')
    m = poly((304, 186), (352, 186), (348, H), (308, H)); c.fill(m, near, 0.5+0.2*(((X//4+Y//4) % 2) == 0)-(X-328)/90, 0.3); put(c, rim(m, 0, -1) | rim(m, -1, 0), edge, 0.85)
    shade(c, '#1c1840', 185, 105, 250, 160, 0.70, 0.75)
    return c
if __name__ == '__main__': paint().save(f'{sys.argv[1]}/maproom.png')
