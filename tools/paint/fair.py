"""The little night fair on the green: a striped tent, coloured lanterns, a stall of tins and a stage.   python tools/paint/fair.py <folder>"""
import sys
from kit import *
sky = ramp('#080a28', '#10143c', '#1c2254', '#30326c', '#54467c', '#8a5c80'); turf = ramp('#08142e', '#0c2238', '#143a42', '#24584a', '#4a7c50', '#8ca858'); wturf = ramp('#1c1c38', '#34343c', '#5c5838', '#987c3c', '#d8a848', '#ffdc80'); wood = ramp('#170e28', '#301c38', '#5a3240', '#905444', '#cc8850', '#f8c878', '#fff0b8'); near = ramp('#050616', '#0a0c22', '#141632', '#242044', '#483050')
red = ramp('#2c1038', '#581c44', '#942c48', '#d04a48', '#f88458', '#ffc888'); cream = ramp('#3a2c54', '#68486a', '#a87c78', '#e0b488', '#fcdca4', '#fff8d8'); teal = ramp('#10203c', '#1a3c58', '#2c6870', '#54a088', '#a4d8a0', '#ecf8c0'); edge = '#ffc068'; sh = '#0c0a28'
LAMPS = [('#d86c28', '#ffc050', '#fff4b8'), ('#b83058', '#ff7488', '#ffd8cc'), ('#1c8478', '#54dcbc', '#dcfff0'), ('#3858b8', '#78acff', '#e0f0ff'), ('#7a3ca8', '#c890ff', '#f4e0ff')]
def paint():
    c = Canvas(); ex, ey = 192, 134; hot = np.minimum(1, pool(ex, ey, 122, 1.35, 1.35, 0.95)+0.35*pool(130, 126, 60, 1.3)+0.35*pool(252, 122, 60, 1.3))
    c.fill(FULL, sky, np.clip(Y/134, 0, 1)**1.3*0.80+pool(ex, 130, 120, 1.3, 1.7)*0.22, 0.9); r = np.random.default_rng(23); band = np.clip(1-np.abs((Y-40)-(X-190)*0.20)/26, 0, 1)*fbm(28, 13, 3); c.add('#6c6cc4', steps(band*0.60, 9)*(Y < 118))
    for _ in range(300):
        x, y, b = r.uniform(0, W), r.uniform(0, 108), r.random(); dots(c, [(x, y)], '#f0f0ff' if b > 0.3 else '#ffdcb8', 0.3+b*0.6)
        if b > 0.95: dots(c, [(x+1, y), (x-1, y), (x, y+1), (x, y-1)], '#ccd4ff', 0.5)
    def ridge(base, amp, k, sc, cols, t, trees=0):
        top = base-amp*(fbm(sc, 40, k, 4, X, Y*0+k*9)*1.7-0.5); a = np.abs(((X+noise(9, 9, k, X, Y*0)*4) % 7)-3.5)/3.5; m = Y > top-(1-a)*(0.4+noise(5, 5, k+1, X, Y*0))*trees; c.fill(m, ramp(*cols), t-(Y-top)/55+(fbm(sc*0.4, 14, k+3)-0.5)*0.7, 0.5)
    def mist(y, a, t): c.glaze(FULL, '#7c5c94', steps(np.clip(1-np.abs(Y-y)/t, 0, 1)*a*(0.5+0.9*fbm(60, 9, int(y), 3)), 9))
    ridge(112, 26, 11, 90, ('#20265c', '#2c3068', '#403c78', '#5c4c84'), 0.5); mist(114, 0.6, 11); ridge(126, 22, 12, 56, ('#121a40', '#1c264c', '#2a3458', '#404864'), 0.5, 6); mist(128, 0.5, 9)
    # a few roofs of the village, gone to bed
    for x, y, w in ((60, 128, 16), (84, 131, 12), (306, 128, 18), (330, 131, 13)): put(c, poly((x-w/2-2, y-7), (x-w/2+2, y-14), (x+w/2-2, y-14), (x+w/2+2, y-7)), '#1a1c44'); put(c, box(x-w//2, y-7, x+w//2, y+6), '#262852'); put(c, box(x-w//2, y-14, x+w//2-1, y-13), '#5c5488', 0.8); dots(c, [(x-3, y-3), (x-3, y-2)], '#ffc060') if x % 4 == 0 else None
    leaves(c, [(34, 126, 24, 20), (102, 128, 14, 13), (286, 126, 16, 15), (352, 124, 28, 22)], ramp('#0a1430', '#101f3c', '#1a3048', '#2c4850'), (0.5 , -1), 14, 3.8, 0.4, None, 0.0, 0.05)
    # the green
    top = 140+(fbm(30, 9, 21, 3, X, Y*0)-0.5)*4; g = Y > top; tone = 0.36+(fbm(28, 8, 22, 4)-0.5)*0.9-(Y-top)/190; pl = pool(ex, 150, 118, 1.25, 1.2, 0.55); c.fill(g, turf, tone, 0.55); c.fill(g & (pl+DITH*0.34 > 0.20), wturf, tone*0.55+pl*0.62-0.02, 0.55)
    tf, who, _, _ = cells(6, 23, 0.45); c.fill(g & (tf < 0.24), turf, tone+(who-0.3)*0.5, 0.2); c.fill(g & (tf < 0.24) & (pl > 0.24), wturf, tone*0.55+pl*0.6+(who-0.4)*0.4, 0.2)
    t = np.clip((Y-146)/(H-146), 0, 1); ed = (X-(192+np.sin(t*3)*6))/(13+56*t**1.2)+(fbm(8, 4, 24, 3)-0.5)*0.6; way = g & (np.abs(ed) < 1) & (Y > 146); c.fill(way, ramp('#2c203c', '#4c3448', '#7c5450', '#b48458', '#ecc07c', '#fff0bc'), 0.24+(fbm(26, 5, 25, 4)-0.5)*0.7+pl*0.46, 0.55); motes(c, way, 26, 60, '#ffe0a0', (0.15, 0.4))
    # the big tent: a sweep of stripes up to a pole, lit from inside
    px, py, ev = 192, 38, 104; q = np.clip((Y-py)/(ev-py), 0, 1); hw = 3+47*q**1.45+4*q; u = (X-px)/hw; roof = (Y >= py) & (Y < ev) & (np.abs(u) < 1); an = np.arcsin(np.clip(u, -1, 1)); si = np.floor(an/np.pi*11+0.5).astype(int); drape = np.cos((an/np.pi*11+0.5) % 1*2*np.pi)
    tn = 0.32+0.36*hot+0.14*q-np.abs(u)*0.16-u*0.05+drape*-0.08+(fbm(9, 16, 31, 3)-0.5)*0.30
    c.glaze(box(140, 146, 246, 153) & ~way, sh, FULL*0.4); wm = box(px-46, ev, px+47, 149); wu = (X-px)/46.5; wa = np.arcsin(np.clip(wu, -1, 1)); wi = np.floor(wa/np.pi*11+0.5).astype(int); wt = 0.24+0.50*hot-np.abs(wu)*0.12+np.sin(wa*36)*0.06+(fbm(5, 20, 32, 3)-0.5)*0.30-np.clip((Y-140)/40, 0, 0.2)
    c.fill(wm & (wi % 2 == 0), red, wt, 0.4); c.fill(wm & (wi % 2 != 0), cream, wt, 0.4); c.glaze(wm & (Y < ev+10), sh, FULL*0.30)
    # its mouth, gold inside
    op = wm & (np.abs(X-px) < 6+np.clip((Y-110)/38, 0, 1)**0.8*11) & (Y > 110); d = np.hypot((X-px)/17, (Y-142)/34); c.fill(op, ramp('#c85c34', '#f08c3c', '#ffb850', '#ffdc80', '#fff6c8'), 0.94-d*0.78+(fbm(6, 12, 33)-0.5)*0.30, 0.5); 
    for x in (186, 198): put(c, box(x, 118, x+1, 148) & op, '#d87838', 0.5)
    for s in (-1, 1): m = wm & ((X-px)*s > 4+np.clip((Y-110)/38, 0, 1)**0.8*11) & ((X-px)*s < 11+np.clip((Y-110)/38, 0, 1)**0.8*11) & (Y > 108); c.fill(m, red if s < 0 else red, 0.62+np.sin((X-px)*1.3)*0.16-(Y-110)/160, 0.35); put(c, rim(m, -s, 0), '#ffe8a0', 0.9)
    c.fill(roof & (si % 2 == 0), red, tn, 0.45); c.fill(roof & (si % 2 != 0), cream, tn, 0.45); put(c, roof & (np.abs(drape) > 0.985) & (drape > 0) & (noise(3, 9, 34) > 0.4), '#ffdca0', 0.35); e = rim(roof, -1, 0) | rim(roof, 1, 0); put(c, e & (noise(4, 6, 35) > 0.3), edge, 0.6)
    sc = np.abs(((X-px+4) % 9)-4.5); va = (Y >= ev-2) & (Y < ev+6+np.sqrt(np.clip(20-sc**2, 0, 20))*0.9) & (np.abs(X-px) < 53); vi = np.floor((X-px+4)/9).astype(int); c.fill(va & (vi % 2 == 0), cream, 0.36+0.46*hot, 0.35); c.fill(va & (vi % 2 != 0), teal, 0.34+0.46*hot, 0.35); put(c, rim(va, 0, 1), edge, 0.75); put(c, va & (Y < ev-1), '#ffe4a8', 0.85); c.glaze(shift(va, 0, 3) & ~va & wm & ~op, sh, FULL*0.35)
    put(c, box(px, 24, px+1, 40), '#b87c50'); put(c, ell(px, 39, 3, 2.4), '#ffd080'); fl = (X > px) & (X < px+17) & (np.abs(Y-28-np.sin((X-px)/3.4)*1.4) < 4.4*(1-(X-px)/18)); c.fill(fl, red, 0.62+np.sin((X-px)/3.4)*0.25, 0.3); put(c, rim(fl, 0, 1), edge, 0.6)
    for s in (-1, 1): put(c, line([(px+s*52, 106), (px+s*64, 150)]), '#c49468', 0.75)
    def stripe_awning(x0, x1, y, h, cols, drop):
        m = poly((x0+5, y), (x1-5, y), (x1, y+h), (x0, y+h)); k = np.floor((X-(x0+x1)/2)/(5.5+(Y-y)/h*0.8)+0.5).astype(int); t_ = 0.34+0.42*hot+(Y-y)/h*0.18+(fbm(7, 5, 41+x0)-0.5)*0.25; c.fill(m & (k % 2 == 0), cols[0], t_, 0.4); c.fill(m & (k % 2 != 0), cols[1], t_, 0.4); put(c, rim(m, 0, -1), edge, 0.55); sc_ = np.abs(((X-x0) % 7)-3.5); v_ = (X >= x0) & (X < x1) & (Y >= y+h) & (Y < y+h+drop+np.sqrt(np.clip(12-sc_**2, 0, 12))*0.8); kk = np.floor((X-x0)/7).astype(int); c.fill(v_ & (kk % 2 == 0), cols[0], t_+0.05, 0.35); c.fill(v_ & (kk % 2 != 0), cols[1], t_+0.05, 0.35); put(c, rim(v_, 0, 1), edge, 0.7); return m | v_
    # the stall: tins stacked on a shelf, prizes hung behind
    c.glaze(poly((100, 152), (156, 152), (160, 158), (96, 158)), sh, FULL*0.5); bk = box(106, 104, 152, 136); c.fill(bk, wood, 0.24+0.40*pool(129, 112, 30, 1.0)+boards(X, Y, 6, 51, 0.2)*0.6, 0.4)
    for x, col in ((110, 1), (118, 2), (126, 3), (134, 4), (142, 0), (148, 2)): put(c, box(x, 108, x+1, 112), '#c49468'); m = ell(x, 114, 2.8, 2.8); c.fill(m, ramp(*LAMPS[col][:2], '#fff0c8'), 0.5-(Y-114)/8, 0.3)
    c.fill(box(108, 131, 150, 134), wood, 0.72, 0.3); put(c, box(108, 131, 150, 132), '#ffe0a0', 0.9)
    def tin(x, y, k): c.p[y-6:y, x:x+5] = rgb(['#a83c48', '#38786c', '#c08038'][k]); c.p[y-6:y, x] = rgb(['#ff9470', '#a0e0b8', '#ffe090'][k]); c.p[y-6:y, x+4] = rgb(['#5c2040', '#1c4450', '#6c4038'][k]); c.p[y-6, x:x+5] = rgb('#fff0d0'); c.p[y-1, x:x+5] = rgb('#583848'); c.p[y-4:y-2, x+1:x+4] = rgb('#f4dcb0')
    for row, n in enumerate((4, 3, 2, 1)):
        for i in range(n): tin(int(118+row*3+i*6), 131-row*6, (row+i) % 3)
    ct = box(102, 136, 156, 153); c.fill(ct, wood, 0.28+0.46*hot+boards(X, Y, 9, 52, 0.26), 0.4); pn = ct & (Y > 141); k = np.abs(((X-102) % 18)-9)+np.abs(Y-146.5)*1.2; c.fill(pn & (k < 6), teal, 0.34+0.4*hot, 0.3); put(c, pn & (k < 6) & (k > 4.6), '#ffd890', 0.6); c.fill(box(100, 133, 158, 137), wood, 0.40+0.46*hot, 0.3); put(c, box(100, 133, 158, 134), '#ffe4a8', 0.9)
    for x in (104, 109, 114): put(c, ell(x, 131.5, 2, 2), '#d05048'); dots(c, [(x, 130)], '#ffc8a0')
    for x in (102, 153): m = box(x, 98, x+3, 154); c.fill(m, wood, 0.34+0.5*hot, 0.3); put(c, rim(m, 1, 0), edge, 0.7)
    stripe_awning(97, 161, 88, 13, (cream, teal), 3)
    # the stage: boards, a painted arch, a curtain drawn shut, footlights
    c.glaze(poly((224, 154), (292, 154), (298, 161), (218, 161)), sh, FULL*0.5); arch = box(224, 88, 286, 140); c.fill(arch, wood, 0.30+0.40*hot+(fbm(4, 20, 61, 3)-0.5)*0.4, 0.4); inn = box(230, 97, 280, 140); fo = np.sin((X-255)*0.85+np.sin(Y/12)*0.5); ftl = pool(255, 142, 46, 1.0, 1.0, 1.1); c.fill(inn, red, 0.20+ftl*0.52+fo*0.20+(fbm(4, 14, 62)-0.5)*0.15, 0.4); put(c, box(255, 100, 256, 140), '#2c1038', 0.8)
    for x0_, x1_ in ((230, 247), (247, 264), (264, 281)): sw = (X >= x0_) & (X < x1_) & (Y >= 97) & (Y < 102+6*np.sin((X-x0_)/(x1_-x0_)*np.pi)); c.fill(sw, red, 0.52-(Y-97)/22+0.15*np.sin((Y-(6*np.sin((X-x0_)/(x1_-x0_)*np.pi)))*1.5), 0.35); put(c, rim(sw, 0, 1), '#ffd070', 0.95)
    pd = poly((220, 90), (255, 74), (290, 90)) | box(221, 88, 289, 94); c.fill(pd, teal, 0.30+0.42*hot+(fbm(12, 6, 63)-0.5)*0.3, 0.4); put(c, rim(pd, 0, -1), edge, 0.85); put(c, rim(pd, 0, 1), '#ffd890', 0.7); st = np.hypot(X-255, Y-84); sa = np.abs(((np.arctan2(Y-84, X-255)*5/np.pi+0.5) % 2)-1); put(c, st < 2.6+3.4*sa*(sa > 0.35), '#ffd070'); put(c, st < 1.6, '#fff6c8')
    for x in (224, 280): m = box(x, 94, x+6, 141); c.fill(m, cream, 0.26+0.42*hot+0.22*(((Y+X) % 10) < 4), 0.3); put(c, rim(m, -1 if x > 240 else 1, 0), edge, 0.6)
    fb = poly((222, 140), (288, 140), (292, 146), (218, 146)); c.fill(fb, wood, 0.44+0.42*ftl+(fbm(18, 2, 64)-0.5)*0.4, 0.4); ff = box(218, 146, 293, 156); c.fill(ff, wood, 0.22+0.40*hot+boards(X, Y, 8, 65, 0.26), 0.4); put(c, box(218, 145, 293, 147), '#ffd890', 0.8)
    for x in range(224, 290, 9): put(c, ell(x, 144, 2.4, 2), '#7a4438'); put(c, box(x-1, 141, x+2, 143), '#fff4c0'); glow(c, x, 141, 9, '#ffb050', 0.40, 1.5)
    for i in range(3): m = box(246-i*2, 150+i*3, 264+i*2, 153+i*3); c.fill(m, wood, 0.58-i*0.06, 0.3); put(c, box(246-i*2, 150+i*3, 264+i*2, 151+i*3), '#ffd890', 0.7)
    # wagon with a hooped cover at the far left, crates and barrels
    wg = (np.hypot((X-62)/26, (Y-126)/24) < 1) & (Y < 128); c.glaze(ell(62, 153, 34, 4), sh, FULL*0.5); c.fill(wg, cream, 0.12+0.42*pool(110, 118, 90, 1.0)+np.abs(np.sin((X-62)*0.36))*0.14+(fbm(8, 8, 71)-0.5)*0.3+(X-62)/160, 0.45); put(c, rim(wg, 1, 0), edge, 0.8); m = box(34, 127, 91, 141); c.fill(m, teal, 0.20+0.34*pool(110, 126, 80, 1.0)+boards(Y, X, 5, 72, 0.2), 0.4); put(c, rim(m, 0, -1) | rim(m, 1, 0), edge, 0.7)
    for x in (44, 80): d = np.hypot(X-x, Y-145); m = (d < 10) & (d > 7.4) | ((d < 9) & (np.abs(np.sin(np.arctan2(Y-145, X-x)*4))*d < 1.1)); c.fill(m, wood, 0.40+(X-x)/40+0.2*pool(110, 140, 60, 1.0), 0.3); put(c, rim(m, 1, 0) & (X > x), edge, 0.6)
    barrel(c, 306, 160, 18, 21, wood, 0.42, 73, -1, '#1c1226', edge); barrel(c, 324, 163, 18, 21, wood, 0.32, 74, -1, '#1c1226', edge); m = box(306, 128, 324, 140) ; c.fill(m, wood, 0.40+boards(Y, X, 4, 75, 0.25), 0.35); put(c, rim(m, -1, 0) | rim(m, 0, -1), edge, 0.75)
    # poles and the strings of lanterns between them and the tent
    for x in (90, 296): m = box(x, 44, x+3, 156); c.fill(m, wood, 0.26+0.3*hot+(fbm(2, 20, 76)-0.5)*0.3, 0.3); put(c, rim(m, 1 if x < 192 else -1, 0), edge, 0.6); put(c, ell(x+1, 43, 2.5, 2.5), '#ffd080')
    def string(a, b, sag, n, k, big=1.0):
        at = lambda q: (a[0]+(b[0]-a[0])*q, a[1]+(b[1]-a[1])*q+sag*4*q*(1-q)); put(c, line([at(i/40) for i in range(41)]), '#4c3454')
        for i in range(n):
            x, y = at((i+0.5)/n); x, y = int(round(x)), int(round(y))+1; lo, md, hi = LAMPS[(i*2+k) % 5]; R = 2.9*big; glow(c, x, y+4*big, 19*big, md, 0.44, 1.9); dots(c, [(x, y)], '#2c1838'); m = np.hypot((X-x)/R, (Y-y-1-R)/(R*1.12)) < 1; c.fill(m, ramp(lo, md, hi), 1.08-np.hypot((X-x)/R, (Y-y-1-R*1.1)/R)*0.85, 0.25); dots(c, [(x-1, y+1), (x, y+1), (x+1, y+1), (x, y+2+int(2.2*R))], '#5c2c40')
    string((91, 46), (192, 40), 17, 7, 0); string((192, 40), (297, 46), 17, 7, 3); string((-6, 34), (91, 46), 14, 6, 2); string((297, 46), (392, 32), 14, 6, 1)
    # the light, moths in it, sparks
    glow(c, ex, 136, 112, '#ff9440', 0.32, 2.1, 1.25); glow(c, ex, 134, 34, '#ffb870', 0.20, 1.6); glow(c, 130, 118, 42, '#ffa850', 0.24, 1.9); motes(c, box(100, 60, 284, 170) & (hot > 0.3), 81, 46, '#ffe8a8', (0.3, 0.9))
    keep = ~way; blades(c, 160, 206, wturf, 82, (2, 6), 520, 0.3, x0=70, x1=316, keep=keep & (pl > 0.22)); blades(c, 160, 212, turf, 83, (3, 7), 620, 0.3, keep=keep & (pl <= 0.22))
    for _ in range(70):
        x, y = int(r.uniform(20, 364)), int(r.uniform(158, 204))
        if not way[y, x]: dots(c, [(x, y), (x+1, y)], mix_(['#ffe0b0', '#ff9cb0', '#c8b0ff'][int(r.integers(3))], 0.25+0.7*pl[y, x]*1.5)); 
    # nearest: trees and hedge we look out from under, two lanterns hung in the leaves
    tr = np.zeros((H, W), bool); cx = 18+9*np.sin((H-Y)/62)+(H-Y)*0.03; wd = 11+15*np.clip((Y-160)/56, 0, 1)**2+2*np.sin(Y/18); tr |= np.abs(X-cx) < wd; tr |= line([(28, 74), (56, 44), (92, 22)], 7) | line([(22, 60), (10, 30), (0, 10)], 8)
    c.fill(tr, near, 0.42+np.clip((X-cx)/50, -0.2, 0.2)+(fbm(5, 34, 91, 4)-0.5)*0.9, 0.35); n = noise(4, 12, 92); put(c, (rim(tr, 1, 0) | (rim(tr, 0, 1) & (X > 34) & (Y > 26) & (X < 84))) & (n > 0.25), edge, 0.9); put(c, shift(rim(tr, 1, 0), -1, 0) & (n > 0.62), '#a86048', 0.7)
    leaves(c, [(-6, 6, 58, 34), (50, 0, 48, 23), (96, -8, 36, 16), (12, 42, 30, 15), (66, 22, 24, 10)], near, (0.8, 0.9), 93, 5.2, 0.44, edge, -0.02, 0.14); leaves(c, [(392, 4, 48, 36), (350, -6, 44, 22), (390, 50, 24, 26), (312, -12, 32, 16)], near, (-0.8, 0.9), 95, 5.2, 0.44, edge, -0.02, 0.14)
    leaves(c, [(-6, 206, 46, 30), (40, 220, 38, 17), (388, 202, 44, 32), (344, 220, 38, 18)], near, (0, -1), 97, 4.6, 0.46, edge, 0.0, 0.06); low = FULL.copy(); low[:, 108:278] = False; blades(c, 206, 224, near, 98, (8, 18), 230, 0.35, keep=low)
    shade(c, '#06061c', 192, 116, 250, 155, 0.72, 0.7)
    return c
def mix_(a, t): return hexes([rgb('#101c38')*(1-min(1, t))+rgb(a)*min(1, t)])[0]
if __name__ == '__main__': paint().save(f'{sys.argv[1]}/fair.png')
