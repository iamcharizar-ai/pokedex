"""A cottage at the edge of the village, late, one window lit; and that same room when the day comes, whoever is asleep in it.   python tools/paint/house.py <folder>"""
import sys
from kit import *

def night():
    c = Canvas(); mx, my = 122, 30; wx, wy = 194, 82; edge = '#8cb4d8'; warm = '#ffb84e'; shn = '#050a22'
    sky = ramp('#070a26', '#0c1438', '#142250', '#1e3668', '#305484', '#5480a4'); wood = ramp('#0c0e26', '#171a38', '#26294c', '#3c3f64', '#5c6688', '#90a4bc'); wall = ramp('#141a3c', '#212c56', '#344870', '#50698e', '#7c98b2', '#b4ccd4'); roof = ramp('#0a0c28', '#14183c', '#222852', '#343f6c', '#4e628c', '#7e9cbc'); stone = ramp('#0e1230', '#1c2448', '#303e64', '#4c6084', '#7890ac', '#b0c8d4')
    hotwall = ramp('#2a1f40', '#4e3048', '#885048', '#c88448', '#f8c468', '#fff0b0'); turf = ramp('#06142c', '#0a2038', '#103444', '#1c5052', '#347468', '#6ca888'); path = ramp('#141c40', '#243258', '#3c5074', '#5c7890', '#8cacb4', '#c4d8d0'); wood2 = ramp('#050f28', '#08182e', '#0e263c', '#16384a', '#285a5c', '#50887c'); near = ramp('#030718', '#060e22', '#0a182e', '#10263c', '#1c4048', '#3a7068')
    hot = pool(wx, wy, 74, 1.7)
    c.fill(FULL, sky, np.clip(Y/128, 0, 1)*0.72+pool(mx, my, 130, 1.3, 1.4)*0.42, 0.9); r = np.random.default_rng(31)
    band = np.clip(1-np.abs((Y-46)+(X-200)*0.24)/28, 0, 1)*fbm(28, 13, 3); c.add('#5c78bc', steps(band*0.55, 8)*(Y < 120))
    for _ in range(230):
        x, y, b = r.uniform(0, W), r.uniform(0, 112), r.random(); dots(c, [(x, y)], '#e8f2ff', 0.3+b*0.6)
        if b > 0.955: dots(c, [(x+1, y), (x-1, y), (x, y+1), (x, y-1)], '#cfe2ff', 0.45)
    glow(c, mx, my, 74, '#6c90cc', 0.50, 1.9, n=30); disc = np.hypot(X-mx, Y-my) < 9; put(c, disc, '#f6faff'); put(c, disc & ((np.hypot(X-mx+3, Y-my-2) < 2.8) | (np.hypot(X-mx-3, Y-my+3) < 1.8) | (np.hypot(X-mx-3, Y-my-5) < 1.4)), '#ccdcee')
    for cy, k, s, th in ((52, 3, 0.9, 0.60), (84, 8, 0.6, 0.57)):
        f = fbm(74*s, 20*s, k, 5)+np.clip(1-np.abs(Y-cy)/(18*s), -1, 1)*0.20; m = (f > th+0.06) & (Y < cy+(7+7*noise(20, 9, k+40, X, Y*0))*s) & ~disc; up = fbm(74*s, 20*s, k, 5, X-3, Y-4); c.fill(m, ramp('#16224c', '#263c6c', '#44648c', '#7ca0bc'), 0.40+(f-up)*4.2+pool(mx, my, 130, 1.0)*0.35, 0.5)
    def mist(y, a, t): c.glaze(FULL, '#5480a4', steps(np.clip(1-np.abs(Y-y)/t, 0, 1)*a*(0.5+0.9*fbm(60, 9, int(y), 3)), 9))
    def ridge(base, amp, k, sc, cols, t, trees=0):
        top = base-amp*(fbm(sc, 40, k, 4, X, Y*0+k*9)*1.7-0.5); a = np.abs(((X+noise(9, 9, k, X, Y*0)*4) % 7)-3.5)/3.5; m = Y > top-(1-a)*(0.4+noise(5, 5, k+1, X, Y*0))*trees; c.fill(m, cols, t-(Y-top)/55+(fbm(sc*0.4, 14, k+3)-0.5)*0.7, 0.5)
    ridge(112, 28, 11, 90, ramp('#1a2c58', '#223a68', '#2e4c78', '#40648c'), 0.55); mist(114, 0.6, 11); ridge(126, 24, 12, 60, ramp('#10224a', '#163058', '#1e4262', '#2e5c70'), 0.55, 5); mist(126, 0.55, 10); ridge(140, 18, 13, 44, wood2, 0.38, 9); mist(141, 0.35, 8)
    # garden ground
    top = 148+(fbm(30, 9, 21, 3, X, Y*0)-0.5)*5; g = Y > top; tone = 0.44+(fbm(28, 9, 22, 4)-0.5)*0.95-(Y-top)/170+pool(120, 160, 120, 1.0)*0.12; c.fill(g, turf, tone, 0.55); tf, who, _, _ = cells(6, 23, 0.45); c.fill(g & (tf < 0.24), turf, tone+(who-0.3)*0.5, 0.2)
    leaves(c, [(104, 128, 26, 24), (82, 138, 26, 20), (300, 122, 30, 28), (330, 134, 30, 24), (276, 134, 18, 18)], wood2, (-0.7, -1), 24, 4.2, 0.4, '#3c7480', 0.0, 0.05)
    def light(m, tone, cols, warmcols=hotwall, dt=0.45, lim=0.24): c.fill(m, cols, tone, dt); c.fill(m & (hot+DITH*0.24 > lim), warmcols, tone*0.45+hot*0.62-0.08, dt)
    # the wing, then the gable
    wg = box(230, 114, 294, 156); light(wg, 0.40+(fbm(14, 10, 31, 4)-0.5)*0.5-(X-230)/300, wall); ft = box(230, 148, 295, 158); c.fill(ft, stone, 0.42+bricks(9, 5, 32), 0.35)
    for x in (232, 262, 290): post(c, x, x+4, 114, 148, wood, 0.42, 33+x, -1, edge, 0.35)
    def shingles(m, t, k, x=X, y=Y): j = np.floor(y/4); i = np.floor((x+(j % 2)*3+num(j, k)*3)/6); fx, fy = (x+(j % 2)*3+num(j, k)*3) % 6, y % 4; tn = t+(np.vectorize(lambda a: a)(num(i*7+j*131, k+1))-0.5)*0.40-0.20*(fy < 1)+0.14*(fy >= 3)-0.14*(fx < 1); light(m, tn, roof, dt=0.35, lim=0.30)
    rw = poly((226, 84), (282, 84), (302, 116), (226, 116)); shingles(rw, 0.46-(X-230)/400, 41); put(c, rim(rw, 0, -1), edge, 0.8); c.glaze(box(230, 116, 294, 121), shn, FULL*0.5)
    ch = box(262, 62, 275, 92); c.fill(ch, stone, 0.48-(X-268)/30+bricks(6, 4, 43), 0.35); put(c, rim(ch, -1, 0), edge, 0.8); c.fill(box(260, 60, 277, 64), stone, 0.6-(X-268)/40, 0.3); put(c, box(260, 59, 277, 60), edge, 0.8)
    for t in range(46): x, y = 268+np.sin(t/7)*3+t*0.42, 58-t; m = np.hypot(X-x, Y-y) < 1.2+t*0.10; c.glaze(m, '#7c9cc0', FULL*max(0.02, 0.13-t*0.0026))
    fr = poly((152, 156), (152, 88), (194, 42), (236, 88), (236, 156)); light(fr, 0.46+(fbm(14, 10, 45, 4)-0.5)*0.5-(X-194)/260-np.clip((Y-120)/90, 0, 0.3), wall)
    c.fill(box(150, 146, 239, 158), stone, 0.46-(X-194)/300+bricks(9, 5, 46), 0.35)
    def timber(a, b, w, k): m = line([a, b], w) & fr; light(m, 0.46+(fbm(4, 4, k, 3)-0.5)*0.5, wood, ramp('#1c1430', '#38203a', '#6a3a3c', '#a86a40', '#e8b05c'), 0.35); put(c, rim(m, -1, 0) | rim(m, 0, -1), edge, 0.28)
    for a, b, w, k in (((154, 86), (154, 146), 5, 1), ((234, 86), (234, 146), 5, 2), ((176, 60), (176, 146), 4, 3), ((212, 60), (212, 146), 4, 4), ((150, 106), (238, 106), 5, 5), ((150, 88), (238, 88), 4, 6), ((156, 104), (174, 90), 3, 7), ((232, 104), (214, 90), 3, 8), ((172, 66), (216, 66), 4, 9), ((156, 144), (174, 110), 3, 10), ((232, 144), (214, 110), 3, 11)): timber(a, b, w, 50+k)
    # downstairs: shutters to, no lamp
    for x in (158, 217, 242, 270):
        c.fill(box(x-1, 116, x+15, 134), wood, 0.36, 0.3); gl = box(x+1, 118, x+13, 132); c.fill(gl, ramp('#070c26', '#0e1838', '#1a2c54', '#4a7094'), 0.30+0.5*(((X-x)+(Y-118)) % 13 < 3)-(Y-118)/60, 0.4); put(c, box(x+7, 118, x+8, 132) | box(x+1, 124, x+13, 125), hexes(wood)[2]); put(c, box(x-1, 116, x+15, 117), edge, 0.4); c.fill(box(x-2, 134, x+16, 136), stone, 0.6, 0.3)
        for s in (x-5, x+15): c.fill(box(s, 117, s+4, 134), ramp('#101c40', '#1c3458', '#30587c'), 0.45+0.2*(Y % 3 < 1), 0.3)
        leaves(c, [(x+3, 137, 5, 2.6), (x+10, 137, 5, 2.6)], wood2, (-0.7, -1), 60+x, 2.4, 0.5, None, 0.12); motes(c, box(x-1, 134, x+15, 138), x, 5, '#c8a4d4', (0.5, 0.8))
    # the door under its little roof
    c.fill(box(185, 118, 204, 157), wood, 0.40, 0.3); dr = box(187, 120, 202, 157) & ~((Y < 123) & (np.abs(X-194) > 5+(Y-119))); c.fill(dr, ramp('#0c1a38', '#142c4c', '#204868', '#34708c'), 0.42+boards(X, Y, 4, 61, 0.25), 0.35); dots(c, [(199, 139), (199, 140)], '#c8d4dc'); put(c, box(190, 126, 199, 131), '#0c1430'); put(c, box(194, 126, 195, 131), hexes(wood)[2])
    pr = poly((179, 116), (194, 105), (209, 116), (209, 119), (179, 119)); shingles(pr, 0.52, 62); put(c, rim(pr, 0, -1), edge, 0.8); put(c, pr & (hot > 0.30) & rim(pr, 0, -1), warm, 0.8); c.glaze(box(185, 119, 204, 123), shn, FULL*0.45)
    for x in (181, 205): put(c, box(x, 119, x+2, 155), hexes(wood)[2]); put(c, box(x, 119, x+1, 155), edge, 0.4)
    c.fill(box(180, 155, 209, 160), stone, 0.62-(X-194)/90+(noise(4, 3, 63)-0.5)*0.3, 0.3); put(c, box(180, 155, 209, 156), edge, 0.6)
    # the main roof's two slopes, deep eaves
    for s in (-1, 1):
        m = poly((194, 32), (194+s*54, 91), (194+s*54, 97), (194+s*46, 97), (194, 45)); a = (X-194)*s*0.67+(Y-32)*0.74; b_ = (X-194)*s*0.74-(Y-32)*0.67; shingles(m, 0.60 if s < 0 else 0.34, 71+s, a, b_+40); e = rim(m, s, 0) | rim(m, 0, -1); put(c, e & (noise(5, 5, 73) > 0.15), edge if s < 0 else '#4c6c98', 0.9 if s < 0 else 0.6); lo = rim(m, -s, 0) | rim(m, 0, 1); put(c, lo & (hot > 0.22), warm, 0.85); put(c, lo & (hot <= 0.22), '#050820', 0.7); c.glaze(shift(m, 0, 3) & fr & ~m, shn, FULL*0.45*(hot < 0.5))
    put(c, box(193, 25, 195, 34), hexes(wood)[3]); put(c, box(193, 25, 194, 34), edge, 0.8)
    # the one lit window
    glow(c, wx, wy, 66, '#ff8c34', 0.40, 2.4); c.fill(box(183, 70, 206, 97), ramp('#3a2030', '#7a4434', '#c88444', '#f8c870'), 0.55, 0.3); gl = box(186, 73, 203, 94); d = np.hypot((X-196)/13, (Y-86)/15); c.fill(gl, ramp('#e87c34', '#ffa844', '#ffcc64', '#ffe89c', '#fffbe0'), 1.02-d*0.72, 0.45)
    for s, x0 in ((1, 186), (-1, 203)): q = (X-x0)*s; m = gl & (q >= 0) & (q < 5-np.clip((Y-74)/7, 0, 2.4)+(Y > 90)*1); c.fill(m, ramp('#c8602c', '#f09440', '#ffc464'), 0.5+np.sin(q*2.2+Y*0.1)*0.35, 0.3)
    put(c, box(194, 73, 195, 94) | box(186, 82, 203, 83), '#7a3c30'); put(c, box(182, 96, 207, 99), '#8a5038'); put(c, box(182, 96, 207, 97), '#ffd884'); put(c, box(183, 69, 206, 70), '#ffd884', 0.8)
    dots(c, [(198, 92), (199, 92), (198, 91), (199, 91), (200, 92)], '#a04c30'); dots(c, [(199, 89), (199, 88), (200, 90), (198, 89)], '#8c5438'); leaves(c, [(188, 100, 5, 3), (196, 101, 6, 3), (203, 100, 5, 3)], ramp('#142030', '#2c3830', '#6a5c34', '#c89c48'), (0, -1), 75, 2.4, 0.5, None, 0.12)
    glow(c, wx, 84, 26, '#ffd48c', 0.42, 1.6)
    # climbing roses on the dark corner
    leaves(c, [(154, 150, 8, 8), (152, 138, 6, 8), (153, 126, 5, 8), (156, 114, 5, 7), (160, 104, 6, 5), (168, 101, 6, 4)], wood2, (-0.8, -0.6), 81, 3, 0.5, '#4c8c8c', 0.08, 0.1); motes(c, box(148, 100, 164, 154) & (noise(4, 4, 82) > 0.5), 83, 26, '#b89ccc', (0.6, 0.9))
    # the path, the beds, and the low wall with its gate standing open
    t = np.clip((Y-158)/(H-158), 0, 1); mid = 194+np.sin(t*3.4)*-10; hw = 9+34*t**1.3; ed = (X-mid)/hw+(fbm(8, 5, 84, 3)-0.5)*0.4; way = g & (np.abs(ed) < 1) & (Y > 158); sl, sw, sdx, sdy = cells(9, 85, 0.45, X/(0.55+t*0.9), Y/(0.55+t*0.75)); wl = pool(194, 176, 48, 1.2, 1.1, 0.6); tn = 0.50+(sw-0.5)*0.45-0.42*(sl > 0.66)-sdy*0.35-ed*0.10; c.fill(way, path, tn, 0.35); c.fill(way & (wl+DITH*0.3 > 0.30), ramp('#241c3c', '#4a3448', '#80584c', '#c08c5c', '#f0c484'), tn*0.70+wl*0.20-0.08, 0.5); c.add('#c87430', g*steps(wl*0.30, 10))
    for bx in ((138, 164, 24, 5), (166, 162, 12, 4), (222, 162, 14, 4), (256, 163, 28, 5), (290, 164, 14, 5)): leaves(c, [(bx[0]+i*7-bx[2]//2, bx[1]+(i % 2), 6, bx[3]) for i in range(bx[2]//6+1)], wood2, (-0.7, -1), 90+bx[0], 2.8, 0.5, '#4c8c8c', 0.08); motes(c, box(bx[0]-bx[2], bx[1]-6, bx[0]+bx[2], bx[1]+2) & (noise(5, 3, 91) > 0.45), bx[0], 14, '#d4b0e0' if bx[0] % 4 else '#f4dcb0', (0.6, 0.95))
    for x0, x1 in ((60, 150), (240, 340)):
        y0 = 176+(noise(12, 9, 92, X, Y*0)-0.5)*2; m = (X >= x0) & (X < x1) & (Y > y0) & (Y < 190+(noise(6, 9, 93, X, Y*0)-0.5)*2); c.glaze(shift(m, 3, 4) & ~m, shn, FULL*0.45); c.fill(m, stone, 0.46+bricks(10, 5, 94, rough=1.6)*1.1-(Y-176)/60, 0.35); put(c, rim(m, 0, -1), edge, 0.75); leaves(c, [(x0+(x1-x0)*q, 188+q*3, 7, 4) for q in (0.15, 0.4, 0.8)], wood2, (-0.7, -1), 95+x0, 2.8, 0.5, None, 0.05)
    for x in (150, 236): m = box(x, 168, x+9, 192); c.glaze(shift(m, 4, 3) & ~m, shn, FULL*0.45); c.fill(m, stone, 0.56-(X-x-4)/18+bricks(9, 6, 97), 0.3); put(c, rim(m, -1, 0) | rim(m, 0, -1), edge, 0.75); c.fill(box(x-1, 166, x+10, 169), stone, 0.75, 0.3); put(c, box(x-1, 165, x+10, 166), edge, 0.8)
    for i in range(5): put(c, box(228-i*3, 172+i, 230-i*3, 191+i), hexes(wood)[3]); put(c, box(228-i*3, 172+i, 229-i*3, 191+i), edge, 0.55)
    put(c, line([(216, 180), (230, 176)], 2) | line([(216, 190), (230, 186)], 2), hexes(wood)[2]); keep = ~way; blades(c, 192, 214, turf, 98, (3, 7), 420, 0.3, keep=keep)
    for _ in range(9): x, y = r.uniform(108, 276), r.uniform(120, 196); dots(c, [(x, y)], '#fff4b0'); glow(c, x, y, 6, '#b8a040', 0.35, 1.4)
    # nearest: a leaning apple tree and a hedge
    tr = np.zeros((H, W), bool); cx = 340+14*np.sin((H-Y)/60)-(H-Y)*0.02; wd = 9+14*np.clip((Y-160)/56, 0, 1)**2+2*np.sin(Y/17); tr |= np.abs(X-cx) < wd
    for pts, w in (([(352, 112), (336, 92), (308, 62), (270, 44), (244, 42)], 7), ([(342, 70), (366, 40), (384, 30)], 8), ([(310, 64), (300, 40), (306, 20)], 4), ([(338, 60), (326, 20), (330, 0)], 9)): tr |= line(pts, w)
    c.fill(tr, near, 0.38-np.clip((X-cx)/60, -0.12, 0.3)+(fbm(5, 34, 101, 4)-0.5)*0.9, 0.35); e = rim(tr, -1, 0) | (rim(tr, 0, -1) & (X < 330)); n = noise(4, 12, 102); put(c, e & (n > 0.25), edge, 0.85); warmth = pool(wx, wy, 170, 1.0); put(c, e & (n > 0.25) & (Y > 40) & (Y < 150) & (warmth > 0.22), '#e8a050', 0.75)
    leaves(c, [(384, 14, 48, 34), (330, 2, 52, 22), (284, 0, 38, 17), (390, 60, 28, 30), (306, 28, 26, 13), (268, 36, 22, 10), (350, 40, 26, 14), (246, 44, 13, 7), (250, 4, 20, 9)], near, (-0.8, -0.7), 103, 5.0, 0.44, edge, -0.02, 0.14)
    leaves(c, [(-4, 0, 54, 24), (44, -8, 40, 18), (-6, 34, 26, 22), (84, -12, 28, 15)], near, (0.7, 0.8), 105, 5.0, 0.44, edge, 0.0, 0.14); leaves(c, [(-6, 176, 42, 40), (26, 200, 40, 26), (66, 214, 34, 15), (386, 206, 38, 24), (340, 220, 34, 13), (300, 224, 26, 11)], near, (0.6, -0.9), 107, 4.6, 0.46, edge, 0.0, 0.06)
    low = FULL.copy(); low[:, 112:276] = False; blades(c, 206, 224, near, 108, (8, 19), 240, 0.35, keep=low)
    shade(c, '#030618', 192, 112, 250, 155, 0.72, 0.75)
    return c

HAIR = {'roz': ('#6c401b', True), 'wyn': ('#7a4a22', True), 'isa': ('#3a3840', False), 'sable': ('#efe9e6', False), 'dal': ('#a578b4', False), 'juno': ('#17313d', False)}
def mix(a, b, t): return hexes([rgb(a)*(1-t)+rgb(b)*t])[0]

def dawn(who):
    """the upstairs room, first light: somebody still fast asleep, the quilt pulled right up"""
    c = Canvas(); vx, vy = 190, 86; sx, sy = 180, 66; edge = '#ffd6a0'; sh = '#2c2250'
    wall = ramp('#3a3462', '#50487a', '#705f8c', '#987c96', '#c8a09c', '#f0c8a8', '#ffeccc'); wood = ramp('#251c42', '#3a2a54', '#5a3e60', '#865a64', '#bc8468', '#f0bc80', '#ffecbc'); floor = ramp('#2c2350', '#443360', '#684a6a', '#986a6c', '#d09470', '#fcca8c', '#fff2cc'); near = ramp('#120e2a', '#1c163a', '#2c204a', '#44305c', '#6c4a68'); linen = ramp('#564c84', '#7c6c9c', '#a890ac', '#d8b8b4', '#fbe0c4', '#fff8e8')
    lt = 0.30+0.26*pool(vx, 76, 170, 1.0)
    # the end wall under the slope of the roof
    ytop = np.clip(np.abs(X-vx)*0.62-46, -10, 200); roofm = Y < ytop
    c.fill(FULL, wall, lt+(fbm(34, 24, 3, 4)-0.5)*0.26+0.09*((np.abs((X+(np.floor(Y/9) % 2)*8) % 16-8)+np.abs(Y % 9-4)) < 2.2)+(noise(3, 3, 4)-0.5)*0.05-np.clip((Y-110)/150, 0, 0.2), 0.55); c.fill(Y > 116, wood, lt*0.8-0.06+boards(X, Y, 12, 5, 0.24), 0.45); c.fill((Y > 113) & (Y < 117), wood, lt+0.08+(fbm(30, 2, 6)-0.5)*0.4, 0.3); put(c, box(0, 113, W, 114), edge, 0.5)
    c.fill(roofm, wood, 0.16+0.20*pool(vx, 40, 170, 1.0)+boards(Y+np.abs(X-vx)*-0.62+300, X, 13, 7, 0.26)*0.8, 0.45); bm = (Y >= ytop) & (Y < ytop+8); c.fill(bm, wood, lt*0.8+(fbm(30, 30, 8, 3)-0.5)*0.6-(Y-ytop)/40, 0.4); put(c, rim(bm, 0, 1), edge, 0.6)
    for x in (98, 276): m = (np.abs(X-x) < 4) & (Y > ytop) & (Y < 150); c.fill(m, wood, lt*0.85+0.04+(fbm(3, 30, 9, 3)-0.5)*0.6, 0.4); put(c, rim(m, 1 if x < vx else -1, 0), edge, 0.65)
    m = box(0, 12, W, 21) & (Y > ytop+4); c.fill(m, wood, lt*0.85+(fbm(38, 3, 10, 3)-0.5)*0.6, 0.4); put(c, rim(m, 0, 1), edge, 0.6)
    # the window and the valley waking up in it
    x0, x1, y0, y1 = 146, 234, 32, 96; c.fill(box(x0-7, y0-6, x1+7, y1+7), wood, lt+0.05+(fbm(6, 6, 11)-0.5)*0.4, 0.4); bevel(c, box(x0-7, y0-6, x1+7, y1+7), wood, -1, 1, 5, 0, 0.35, 0.6); g = box(x0, y0, x1, y1)
    c.fill(g, ramp('#6c78c0', '#9c8cc8', '#d49cc0', '#f8b4a4', '#ffd098', '#ffeeb4', '#fffbe4'), 0.02+(Y-y0)/58*0.70+pool(sx, sy, 56, 1.3, 1.5)*0.50, 0.9)
    for cy, k, s in ((40, 13, 0.55), (52, 17, 0.36)): f = fbm(74*s, 20*s, k, 5)+np.clip(1-np.abs(Y-cy)/(18*s), -1, 1)*0.2; m = g & (f > 0.64) & (Y < cy+(6+7*noise(20*s, 9, k+40, X, Y*0))*s); up = fbm(74*s, 20*s, k, 5, X, Y+3); c.fill(m, ramp('#a07cb8', '#e094a8', '#ffc49c', '#fff0c8'), 0.45+(f-up)*5, 0.4)
    c.add('#fff0c0', g*steps(pool(sx, sy, 44, 1.7, 1.5)*0.5, 14)); put(c, g & (np.hypot(X-sx, Y-sy) < 5.5), '#fffef0')
    def ridge(base, amp, k, sc, cols, t, trees=0): top = base-amp*(fbm(sc, 40, k, 4, X, Y*0+k*9)*1.7-0.5); a = np.abs(((X+noise(9, 9, k, X, Y*0)*4) % 5)-2.5)/2.5; m = g & (Y > top-(1-a)*(0.4+noise(5, 5, k+1, X, Y*0))*trees); c.fill(m, ramp(*cols), t-(Y-top)/34+(fbm(sc*0.3, 9, k+3)-0.5)*0.7, 0.5); put(c, rim(m, 0, -1) & (np.abs(X-sx) < 50) & (noise(4, 4, k) > 0.4), '#fff0c0', 0.5)
    def mist(y, a, t): c.glaze(g, '#ffe0c0', steps(np.clip(1-np.abs(Y-y)/t, 0, 1)*a*(0.5+0.9*fbm(40, 9, int(y), 3)), 9))
    ridge(72, 13, 21, 50, ('#a088bc', '#c89cb8', '#f0b8ac', '#ffd8ac'), 0.55); mist(74, 0.7, 6); hl = 81-12*np.exp(-((X-216)/14)**2); m = g & (Y > hl); c.fill(m, ramp('#6c6ca0', '#8c8ca4', '#b8b89c', '#ecdc9c'), 0.5-(Y-hl)/24-(X-212)/60+(fbm(8, 5, 22)-0.5)*0.5, 0.45); put(c, rim(m, 0, -1) & (X < 218), '#fff0b8', 0.7)
    put(c, box(214, 54, 218, 70), '#7c6c98'); put(c, box(214, 54, 215, 70), '#ffe4b0'); put(c, box(213, 52, 219, 54), '#7c6c98'); put(c, box(214, 47, 218, 52), '#a894b4'); put(c, poly((213, 46), (219, 46), (216, 41)), '#7c6c98'); dots(c, [(213, 52), (214, 48), (214, 46), (215, 43)], '#fff0c8')
    ridge(84, 8, 23, 34, ('#4c5c90', '#648098', '#94a894', '#dcd08c'), 0.42, 5); mist(84, 0.6, 5); ridge(93, 5, 25, 30, ('#38507c', '#4c7480', '#80a07c', '#d0cc7c'), 0.45, 2)
    fr = box(x0-7, y1, x1+7, y1+7); c.fill(fr, wood, 0.62+(fbm(20, 2, 28)-0.5)*0.4, 0.4); put(c, box(x0-7, y1, x1+7, y1+1), '#fff4d0', 0.95); put(c, box(x0-9, y1+6, x1+9, y1+8), hexes(wood)[2]); c.glaze(box(x0-7, y1+8, x1+7, y1+13), sh, FULL*0.35)
    for m, n in ((box(188, y0, 192, y1), 1), (box(x0, 53, x1, 55), 0), (box(166, y0, 168, y1), 0), (box(212, y0, 214, y1), 0), (box(x0, 75, x1, 77), 0)): c.fill(m, wood, 0.36 if n else 0.44, 0.3); put(c, rim(m, -1, 0) & (X > sx) | rim(m, 1, 0) & (X < sx) | rim(m, 0, -1), '#fff0c0', 0.65)
    for s, e0 in ((1, x0-14), (-1, x1+14)):
        q = (X-e0)*s; bulge = 31-19*np.clip(1-np.abs(Y-74)/32, 0, 1)**1.4-2*np.sin(Y/13); m = (q >= 0) & (q < bulge) & (Y >= 27) & (Y < 108+np.sin(q*0.9)*1.5); f = q/np.maximum(8, bulge); fold = np.sin(f*21+np.sin(Y/19)*0.8); thin = np.clip((q-13)/10, 0, 1); c.fill(m, ramp('#6c5488', '#a0749c', '#d898a0', '#fcc09c', '#ffe4b4', '#fff8e0'), 0.28+thin*0.34+fold*0.20+pool(sx, sy, 90, 1.0)*0.28*thin+(noise(2, 7, 31)-0.5)*0.08, 0.45); put(c, rim(m, s, 0), '#fffbe4', 0.9); tie = m & (Y >= 73) & (Y < 77); c.fill(tie, ramp('#6a3464', '#a84c6c', '#e8846c'), 0.4+f*0.5, 0.3)
    c.fill(box(x0-22, 24, x1+22, 27), wood, 0.45, 0.3); put(c, box(x0-22, 24, x1+22, 25), edge, 0.6)
    for x in (x0-23, x1+22): put(c, ell(x, 25.5, 3, 3), hexes(wood)[4]); dots(c, [(x-1, 24)], '#fff0c0')
    # on the sill: a jar of flowers, and last night's lantern, out
    put(c, box(203, 87, 209, 96), '#7c88b4'); put(c, box(203, 87, 204, 96), '#fff4d8'); put(c, box(202, 86, 210, 87), '#c4c4d8')
    for x, y, col in ((200, 79, '#ffb0a8'), (206, 76, '#fff0c0'), (211, 80, '#e898c0'), (204, 82, '#ffd878')): put(c, line([(206, 86), (x, y)]), '#4c7470'); put(c, ell(x, y, 2.4, 2), col); dots(c, [(x, y-1)], '#fffbe8')
    lantern(c, 172, 84, 9, 10, ['#241a3c', '#4c3854', '#947064', '#ffdca0'], False, cool=('#6c6c9c', '#b0a0b8', '#ffe8c8'))
    # the floor, the window laid out on it in light, and a rag rug
    fm = Y >= 150; dd = 1/np.maximum(2, Y-vy); u = (X-vx)*dd*58; fl = lt*0.80+boards(u, dd*5600, 13, 41, 0.24, 46)*0.85-np.clip((Y-196)/160, 0, 0.1); sun = np.zeros((H, W)); at = lambda a, q: (vx+(a-vx)*(1.02+q*0.50)+4+q*10, 164+q*40); panes = ((156, 166), (168, 188), (192, 212), (214, 224))
    for a, b in panes:
        for q0, q1 in ((0.0, 0.29), (0.33, 0.63), (0.67, 1.0)): sun = np.maximum(sun, poly(at(a, q0), at(b, q0), at(b, q1), at(a, q1)))
    soft = np.maximum(sun, poly(at(154, -0.02), at(226, -0.02), at(226, 1.03), at(154, 1.03))*0.28); c.fill(fm, floor, fl+soft*0.42, 0.5); c.fill(box(0, 146, W, 151), wood, lt*0.8+(fbm(30, 2, 42)-0.5)*0.4, 0.35); put(c, box(0, 146, W, 147), edge, 0.35); c.glaze(box(0, 151, W, 154), sh, FULL*0.4)
    q = np.hypot((X-192)/62, (Y-190)/14); rm = q < 1; ringn = np.floor(q*7); c.glaze(shift(rm, 0, 2) & ~rm, sh, FULL*0.5)
    for n, cs in enumerate((('#4c3c74', '#80608c', '#c89098', '#fcd0a8'), ('#33406c', '#54688c', '#98a0a4', '#ece0b8'), ('#5c3464', '#98506c', '#dc806c', '#ffc890'))): c.fill(rm & (ringn % 3 == n), ramp(*cs), lt*0.6+0.04+soft*0.45+(fbm(4, 2, 43)-0.5)*0.5+0.12*(((np.arctan2((Y-190)/14, (X-192)/62)*20) % 1) < 0.3), 0.4)
    # a wash-stand at the left, a jug, a picture
    m = box(46, 116, 84, 152); c.fill(m, wood, lt*0.95+(fbm(30, 3, 51, 3)-0.5)*0.4+(X-66)/160, 0.4); put(c, rim(m, 1, 0), edge, 0.7); put(c, box(49, 124, 81, 125) | box(49, 136, 81, 137), hexes(wood)[0]); dots(c, [(65, 130), (66, 130), (65, 143), (66, 143)], '#ffd890'); c.fill(box(43, 113, 87, 117), wood, lt+0.24, 0.3); put(c, box(43, 113, 87, 114), edge, 0.85); m = ell(60, 107, 6, 6) | box(57, 96, 63, 104) | box(56, 95, 65, 97); c.fill(m, linen, 0.40+(X-60)/16, 0.35); put(c, rim(m, 1, 0), '#fffbe8'); m = ell(76, 110, 8, 4) & (Y > 108); c.fill(m, linen, 0.5+(X-76)/20, 0.3); put(c, box(68, 108, 85, 109), '#fff4dc')
    m = box(54, 60, 82, 82); c.fill(m, wood, lt+0.14, 0.3); put(c, rim(m, 1, 0) | rim(m, 0, 1), edge, 0.7); m = box(57, 63, 79, 79); c.fill(m, ramp('#58689c', '#8898b0', '#c8b8ac', '#f4d8a8'), 0.7-(Y-63)/22+(fbm(9, 5, 52)-0.5)*0.6, 0.4); c.fill(m & (Y > 73-4*np.sin(X/7)), ramp('#3c4c74', '#5c7c7c', '#a0a47c'), 0.6-(Y-71)/16, 0.4)
    # the bed along the wall under the window: head at the left, all of it standing back against the wall
    c.glaze(poly((110, 158), (262, 158), (266, 168), (104, 168)), sh, FULL*0.55)
    def slab(m, t, k): c.fill(m, wood, lt+t+(fbm(3, 20, k, 3)-0.5)*0.4, 0.35); put(c, rim(m, 0, -1) | rim(m, 1, 0), edge, 0.8); put(c, rim(m, -1, 0), hexes(wood)[0], 0.5)
    slab(box(112, 100, 118, 150), -0.02, 61); slab(box(108, 98, 113, 165), 0.08, 62); c.fill(box(113, 150, 256, 158), wood, lt*0.8+(fbm(30, 3, 63, 3)-0.5)*0.4, 0.35); put(c, box(113, 157, 256, 158), hexes(wood)[0])
    c.fill(box(113, 126, 254, 151), linen, 0.56-(Y-126)/60+(fbm(14, 6, 64, 3)-0.5)*0.35, 0.4); put(c, box(113, 134, 160, 135), hexes(linen)[1], 0.5)
    pw = (np.abs((X-133)/20)**2.6+np.abs((Y-123)/10.5)**2.4+(fbm(9, 7, 66, 3)-0.5)*0.35) < 1; case = ramp('#34406c', '#4c5c8c', '#6c80a8', '#94a8bc', '#c4d0cc', '#f8ecd0'); c.glaze(shift(pw, 1, 3), sh, FULL*0.4); c.fill(pw, case, 0.62-(Y-122)/26+(X-133)/110+(fbm(7, 5, 67, 3)-0.5)*0.45, 0.45); put(c, rim(pw, 0, -1), '#fff4d8', 0.85)
    # hair on the pillow, and that is all there is to see
    base, long_ = HAIR[who]; pale = rgb(base).mean() > 200; hr = [mix(base, '#1c1848', 0.62), mix(base, '#1c1848', 0.34), base, mix(base, '#ffb070', 0.24), mix(base, '#ffd8a0', 0.44)] if not pale else ['#6c6490', '#a094b0', '#d4c8d0', base, '#fffcf0']
    if rgb(base).mean() < 70: hr = [mix(base, '#0c0a24', 0.55), base, mix(base, '#6c7ca0', 0.22), mix(base, '#8c88a4', 0.36), mix(base, '#d8b8a8', 0.46)]
    hc = ramp(*hr); r = np.random.default_rng(17); hx, hy = 141, 117; a = np.arctan2(Y-hy+2, X-hx-3); m = np.hypot((X-hx)/(12.5 if long_ else 11.5), (Y-hy)/8.8)+(num(a*7+60, 71)-0.5)*(0.04 if long_ else 0.30) < 1; c.glaze(shift(m, -2, 2) & pw, sh, FULL*0.4)
    def lock(p0, p1, p2, t, w):
        """one lock of hair, thick at the root and running out to nothing"""
        n = 34
        for i in range(n+1):
            q = i/n; x = (1-q)**2*p0[0]+2*q*(1-q)*p1[0]+q*q*p2[0]; y = (1-q)**2*p0[1]+2*q*(1-q)*p1[1]+q*q*p2[1]; k = max(1, round(w*(1-q**2)))
            for j in range(k): dots(c, [(x, y+j)], hr[int(np.clip(t+1.2*np.exp(-((q-0.35)/0.18)**2)-(j == k-1), 0, 4))])
    if long_:
        # a loose fall of it over the pillow and down its near side, strand by strand
        q = np.linspace(0, 1, 70)[:, None, None]; bez = lambda p: (1-q)**3*p[0]+3*q*(1-q)**2*p[1]+3*q*q*(1-q)*p[2]+q**3*p[3]
        for i, (px, py, wd) in enumerate((((140, 112, 122, 131), (113, 115, 130, 141), 5.0), ((140, 117, 110, 127), (115, 109, 131, 148), 6.4))):
            bx, by = bez(px), bez(py); dd = np.hypot(X-bx, Y-by); n = dd.argmin(0); s_ = n/69; e = np.clip(n+1, 0, 69); f = np.clip(n-1, 0, 69); tx, ty = bx[e, 0, 0]-bx[f, 0, 0], by[e, 0, 0]-by[f, 0, 0]; w = ((X-bx[n, 0, 0])*ty-(Y-by[n, 0, 0])*tx)/np.maximum(0.01, np.hypot(tx, ty)); wide = wd*np.clip(1.02-s_**3, 0, 1)**0.8; w2 = w/np.maximum(0.8, wide/wd); tail = (dd.min(0) < wide+0.3) & (np.abs(w) < wide)
            c.glaze(shift(tail, 1, 2) & ~tail, hr[0], FULL*0.40); strand = num(w2*0.8+30, 90+i); c.fill(tail, hc, 0.36+(strand-0.5)*0.62+0.34*np.exp(-((s_-0.30-w2*0.012)/0.11)**2)+0.16*np.exp(-((s_-0.74)/0.08)**2)-0.10*s_, 0.10)
        dots(c, [(116, 121), (115, 122), (114, 124), (114, 125), (133, 139), (134, 141), (134, 142), (123, 149), (122, 148)], hr[1])
    c.fill(m, hc, 0.50-(Y-hy)/24+(X-hx)/70-(0.12 if rgb(base).mean() < 70 else 0)+(num(a*9+80, 72)-0.5)*(0.20 if long_ else 0.34)+(fbm(4, 4, 73)-0.5)*0.25+0.24*(np.abs(np.hypot((X-hx)/12, (Y-hy)/8.4)-0.62) < 0.13)*(Y < hy+1), 0.35); put(c, rim(m, 0, -1) & (X > hx-8), hr[4], 0.85)
    if not long_:
        for i in range(9): th = np.pi*(0.72+i*0.095); p = (hx+np.cos(th)*10, hy-np.sin(th)*7.5); lock(p, (p[0]-3, p[1]-1+i*0.2), (p[0]-r.uniform(3, 6), p[1]+r.uniform(-1, 3.5)), r.uniform(0.8, 2.4), 2)
    # the quilt, drawn right up over a soft shape
    prof = 125-13.5*np.exp(-((X-172)/23)**2)-9.5*np.exp(-((X-214)/30)**2)+(noise(17, 9, 70, X, Y*0)-0.5)*2; left = 146+np.clip(Y-122, -20, 40)*0.10-3.2*np.sin(np.clip((Y-110)/22, 0, 1)*np.pi)+(noise(9, 5, 75)-0.5)*1.5
    prof = np.minimum(prof, 400); prof = np.where(X < 152, np.maximum(prof, 112+(152-X)*0.5), prof); hem = 155+np.sin(X/8)*1.3; qm = (X >= left) & (X < 254) & (Y >= prof) & (Y < hem); c.glaze(shift(qm, -2, 1) & ~qm & box(118, 100, 156, 158), sh, FULL*0.45)
    v = (Y-prof)/np.maximum(8, 137-prof); over = Y > 137; bx = X+np.sin(Y/9)*1.2; by = np.where(over, 22+(Y-137), v*22); i, j = np.floor(bx/12), np.floor(by/10); pick = num(i*17+j*5, 76); slope = np.gradient(prof, axis=1)
    tn = np.where(over, 0.40-(Y-137)/90, 0.82-v*0.34)+slope*0.18+(num(i*3+j*29, 77)-0.5)*0.12+(fbm(15, 8, 78, 3)-0.5)*0.44-0.10*np.exp(-((X-192)/9)**2)*(~over)
    for n, cs in enumerate((('#443868', '#74588c', '#b888a0', '#f0bca8', '#ffe8c4'), ('#2f4470', '#4c6c90', '#889cac', '#d4ccb4', '#fff0cc'), ('#5c305c', '#984c6c', '#dc7c70', '#ffb88c', '#ffe4b8'), ('#5c5068', '#94807c', '#d0b088', '#f8d898', '#fff4c8'))): c.fill(qm & (pick >= n/4) & (pick < (n+1)/4+0.01), ramp(*cs), tn, 0.45)
    st = qm & (((bx % 12) < 1) | ((by % 10) < 1)); c.glaze(st, sh, FULL*0.36); put(c, st & (X.astype(int) % 3 == 0), '#fff0d0', 0.28); put(c, rim(qm, 0, -1), '#fff4d4', 0.95); put(c, rim(qm, 0, 1), sh, 0.6); hm = qm & (X < left+4.5); c.fill(hm, linen, 0.72-(Y-118)/70+(noise(4, 4, 79)-0.5)*0.3, 0.35); put(c, rim(hm, -1, 0), '#fffbec', 0.8); put(c, qm & (X >= left+4.5) & (X < left+5.5), sh, 0.4)
    slab(box(253, 116, 259, 165), 0.10, 65); put(c, ell(255.5, 114, 3.4, 3.4), hexes(wood)[4]); dots(c, [(256, 112), (257, 113)], '#fffbe8'); put(c, ell(110, 96, 3.4, 3.4), hexes(wood)[4]); dots(c, [(111, 95)], '#fffbe8')
    # the chair at the foot, the jacket thrown over it, the shoes kicked off
    ox = 156; c.glaze(poly((104+ox, 166), (138+ox, 166), (132+ox, 175), (98+ox, 175)), sh, FULL*0.5)
    def stick(a, b, w): m = line([(a[0]+ox, a[1]), (b[0]+ox, b[1])], w); c.fill(m, wood, lt+0.10, 0.3); put(c, rim(m, -1, 0) | rim(m, 0, -1), edge, 0.75)
    for a, b, w in (((106, 92), (108, 134), 3), ((142, 92), (140, 162), 3), ((106, 97), (142, 97), 4), ((130, 99), (130, 130), 2), ((136, 99), (136, 130), 2), ((107, 118), (141, 118), 2), ((116, 142), (115, 160), 2), ((106, 142), (105, 173), 3), ((138, 143), (139, 171), 3), ((105, 158), (138, 157), 2)): stick(a, b, w)
    for x in (106+ox, 142+ox): put(c, ell(x, 91, 2.6, 2.6), hexes(wood)[4]); dots(c, [(x-1, 90)], '#fff0c0')
    st = poly((106+ox, 131), (143+ox, 131), (144+ox, 143), (103+ox, 143)); c.fill(st, wood, lt+0.22+(fbm(12, 3, 45)-0.5)*0.5, 0.35); put(c, rim(st, -1, 0) | rim(st, 0, 1), edge, 0.6); c.fill(box(103+ox, 143, 145+ox, 146), wood, lt*0.7, 0.3)
    mir = lambda *p: poly(*[(250-x+ox, y) for x, y in p]); M = 250+ox-X; coat = ramp('#1a2048', '#28345c', '#3c5474', '#648890', '#a8c0a4', '#f0e4b8'); ct = mir((120, 95), (131, 93), (142, 94), (147, 99), (149, 118), (152, 146), (146, 150), (139, 147), (131, 150), (122, 146), (124, 126), (119, 108)); c.glaze(shift(ct, 3, 3) & st, sh, FULL*0.4); u = (M-134)/18
    c.fill(ct, coat, 0.38+u*0.22+np.sin((M+Y*0.12)*0.62+np.sin(Y/9)*1.4)*0.16+(fbm(6, 20, 46, 3)-0.5)*0.4-(Y-96)/320, 0.4); put(c, rim(ct, -1, 0) | (rim(ct, 0, -1) & (Y < 104)), '#ffe0ac', 0.9)
    lin = mir((121, 95), (131, 93), (137, 94), (131, 112), (126, 106)); c.fill(lin, ramp('#4c2850', '#84405c', '#c46c64', '#f4b080'), 0.55+(M-128)/30-(Y-96)/60, 0.35); put(c, line([(113+ox, 94), (119+ox, 112), (117+ox, 148)]), '#1a2048', 0.8); dots(c, [(114+ox, 114), (113+ox, 123), (113+ox, 132), (112+ox, 141)], '#f8d088')
    sl = mir((117, 97), (123, 97), (125, 112), (122, 128), (121, 140), (114, 140), (115, 126), (114, 110)); c.glaze(shift(sl, 2, 2), sh, FULL*0.35); c.fill(sl, coat, 0.46+(M-119)/18+np.sin(Y*0.5)*0.08, 0.35); put(c, rim(sl, -1, 0), '#ffe0ac', 0.75); put(c, rim(sl, 1, 0), '#1a2048', 0.6); put(c, sl & (Y >= 135) & (Y < 137), '#a8c0a4', 0.7)
    for x, y, s in ((229, 168, 1), (240, 171, 1)):
        m = box(x, y-6, x+5, y) | (ell(x+6, y-2.4, 6, 3) & (Y < y)); c.glaze(shift(m, -1, 2) & ~m, sh, FULL*0.55); c.fill(m, ramp('#2c1c40', '#5c3448', '#9c6050', '#e0a070'), 0.55-(Y-y+3)/16+(X-x-4)/40, 0.3); put(c, rim(m, 0, -1), '#ffe0ac', 0.8); put(c, box(x, y-1, x+12, y) & m, '#1c1434'); put(c, box(x+1, y-6, x+4, y-5), '#1c1434'); dots(c, [(x+5, y-4), (x+7, y-4)], '#fff0c8')
    # the sun in the air of the room
    beams = np.zeros((H, W))
    for a, b in panes: beams = np.maximum(beams, poly((a, y0+6), (b, y0+6), at(b, 1.0), at(a, 1.0)))
    c.add('#ffc88c', steps(beams*np.clip((Y-60)/50, 0, 1)*np.clip(1-(Y-60)/150, 0, 1)*0.17*(0.7+0.6*fbm(18, 50, 71, 3, X-Y*0.15, Y)), 12)); motes(c, (beams > 0) & (Y > 98), 72, 70, '#fff6d8', (0.3, 0.9)); glow(c, sx, sy, 100, '#ffc890', 0.26, 1.9)
    # nearest: the door we have just opened, its frame, and a hanging at the other side
    post(c, 14, 36, 0, H, near, 0.42, 81, 1, edge, 0.95); c.fill(X < 14, near, 0.22+(fbm(5, 40, 82)-0.5)*0.5, 0.4); post(c, 4, 10, 0, H, near, 0.5, 83, 1, '#6c4a68', 0.6); put(c, ell(30, 122, 3, 3), '#6c4a68'); put(c, ell(29, 121, 1.5, 1.5), edge)
    m = X > 344+np.sin(Y/21)*3-16*np.clip((40-Y)/40, 0, 1)-10*np.clip((Y-160)/56, 0, 1); fd = np.sin((X-344)*0.55+np.sin(Y/30)*1.1); c.fill(m, near, 0.42+fd*0.28+(fbm(5, 40, 86)-0.5)*0.3, 0.4); put(c, rim(m, -1, 0), edge, 0.85); m = box(306, 118, 340, 152); c.fill(m, wood, lt*0.85+boards(Y, X, 11, 87, 0.25), 0.4); put(c, rim(m, -1, 0) | rim(m, 0, -1), edge, 0.6); put(c, box(306, 122, 340, 123), hexes(wood)[0]); dots(c, [(322, 126), (323, 126)], '#ffd890')
    for x, y, w, col in ((310, 117, 22, '#6c5078'), (312, 113, 18, '#a8506c'), (311, 109, 16, '#54708c')): put(c, box(x, y-3, x+w, y+1), col); put(c, box(x, y-3, x+w, y-2), '#ffd8b0', 0.7); put(c, box(x, y-3, x+1, y+1), '#fff0d0')
    m = Y < 7+(noise(50, 9, 84, X, Y*0)-0.5)*3; c.fill(m, near, 0.42+(fbm(38, 2.4, 85, 3)-0.5)*0.7, 0.35); put(c, rim(m, 0, 1), edge, 0.7)
    shade(c, '#1c1640', 190, 110, 250, 155, 0.70, 0.7)
    return c
if __name__ == '__main__':
    for n in sys.argv[2:] or ['night', *HAIR]: (night() if n == 'night' else dawn(n)).save(f"{sys.argv[1]}/house-{'night' if n == 'night' else 'dawn-'+n}.png")
