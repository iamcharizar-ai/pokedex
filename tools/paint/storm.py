"""The meadow in the storm: the fence down, one lantern in the grass, and the Waylight dark on its hill.   python tools/paint/storm.py <folder>"""
import sys
from kit import *
sky = ramp('#080a20', '#0f1534', '#1a2450', '#2c3b72', '#4c5e9a', '#8090c8', '#c4cdf0', '#fbfaff'); turf = ramp('#060d22', '#0a1a30', '#10303f', '#1c4c50', '#38766a', '#7cb89c', '#d0ecd4'); warm = ramp('#14203a', '#26383c', '#4c5234', '#847238', '#c0923e', '#eebc58', '#ffe49a'); near = ramp('#04050f', '#090b1c', '#10142c', '#1c2342', '#36426a'); rimc = '#a8b8ec'
def paint():
    c = Canvas(); lx, ly = 150, 40; hz = 116
    # thunderheads, back to front, lit from inside by the flash
    dx, dy = X-lx, Y-ly; dd = np.hypot(dx, dy)+1; ux, uy = -dx/dd, -dy/dd; fl = pool(lx, ly, 210, 1.5, 1.25, 1.0)
    c.fill(FULL, sky, 0.10+fl*0.62+(fbm(24, 14, 2, 4)-0.5)*0.5, 0.8)
    lump = lambda sx, sy, k: 0.5-cells(sx, k, sy/sx)[0]; rag = (fbm(20, 13, 3, 4)-0.5)*1.1+lump(15, 10, 4)*0.42; fine = lump(6.5, 4.6, 9)*0.8+(fbm(4, 3, 8, 2)-0.5)*0.5; r = np.random.default_rng(14)
    def heap(blobs, amb, gain, k):
        """thunderheads as heaps of round billows, each one shaded by where the flash is"""
        whole = np.zeros((H, W), bool)
        for n, (x, y, R) in enumerate(blobs):
            u, v = (X-x)/R, (Y-y)/(R*0.66); rr = np.hypot(u, v)-rag*0.58-fine*0.24; m = (rr < 1) & (Y < hz+8); L = np.array([lx-x, ly-y]); near_ = np.hypot(*L); L = L/max(1, near_)
            z = np.sqrt(np.clip(1-rr**2, 0, 1)); lam = np.clip((u*L[0]+v*L[1])*0.8+z*0.30, -0.35, 1); far = np.clip(1-near_/235, 0, 1)**1.3
            c.fill(m, sky, amb+far*gain*(0.34+lam*0.74+rag*0.42+fine*0.36)+lam*0.05-v*0.05+fine*0.13+rag*0.12, 0.6); whole |= m
        return whole
    def bank(n, y0, y1, r0, r1, skip=0): return sorted([(x, y, R) for x, y, R in ((r.uniform(-20, W+20), r.uniform(y0, y1), r.uniform(r0, r1)) for _ in range(n)) if np.hypot(x-lx, y-ly) > skip], key=lambda b: b[1] if y0 > 40 else -b[1])
    heap(bank(46, 10, 84, 16, 34), 0.13, 0.66, 1); heap(bank(26, 66, 100, 12, 24, 30), 0.10, 0.62, 2); heap(bank(40, -14, 24, 18, 36, 46), 0.07, 0.46, 3); heap(bank(34, 88, 108, 9, 18, 26), 0.09, 0.42, 4)
    # rain standing under the clouds far off
    c.glaze(Y > 70, '#5a6aa4', steps(np.clip((Y-70)/40, 0, 1)*np.clip(fbm(26, 300, 51, 3, X+Y*0.55, Y)-0.42, 0, 1)*1.5, 8)*(Y < hz+12))
    # the bolt
    r = np.random.default_rng(21); main = [(158, 36)]
    while main[-1][1] < hz-2: main.append((main[-1][0]+r.uniform(-7.5, 5.5), main[-1][1]+r.uniform(4, 9)))
    halo = np.min([np.hypot(X-x, Y-y) for a, b in zip(main, main[1:]) for x, y in (a, ((a[0]+b[0])/2, (a[1]+b[1])/2), b)], axis=0); c.add('#8a9cf0', steps(np.clip(1-halo/22, 0, 1)**2*0.75, 14))
    for i, s, ln in ((2, 1, 6), (5, -1, 6), (8, 1, 4)):
        if i < len(main):
            q = [main[i]]
            for _ in range(ln): q.append((q[-1][0]+s*r.uniform(2, 8), q[-1][1]+r.uniform(1, 7)))
            put(c, line(q), '#c8d0ff', 0.9)
    put(c, line(main, 3), '#c4ccff', 0.65); put(c, line(main, 2), '#ffffff')
    # hills behind hills, and mist between
    def mist(y, a, t): c.glaze(FULL, '#6c7cb4', steps(np.clip(1-np.abs(Y-y)/t, 0, 1)*a*(0.5+0.9*fbm(60, 9, int(y), 3)), 8))
    def ridge(base, amp, k, sc, cols, t, trees=0):
        top = base-amp*(fbm(sc, 40, k, 4, X, Y*0+k*9)*1.7-0.5); a = np.abs(((X+noise(9, 9, k, X, Y*0)*4) % 6)-3)/3; n = (1-a)*(0.4+noise(5, 5, k+1, X, Y*0))*trees; m = Y > top-n; c.fill(m, ramp(*cols), t+0.42*pool(150, 104, 130, 1.0)-(Y-top)/50+(fbm(sc*0.4, 14, k+3)-0.5)*0.5, 0.5); return m
    ridge(108, 24, 61, 90, ('#1a2450', '#263264', '#38487e', '#5c6ea6', '#94a4d4'), 0.30); mist(112, 0.55, 9); ridge(119, 17, 62, 60, ('#101a3c', '#18264c', '#243a62', '#3c5880'), 0.25, 3); mist(121, 0.5, 8)
    # the tower's hill, small and dark, with a paler tear of sky behind it
    glow(c, 240, 84, 46, '#6c80cc', 0.42, 1.6, 1.0, 0.8, m=Y < 112)
    ht = 126-26*np.exp(-((X-240)/26)**2)-3*np.exp(-((X-262)/50)**2)+(noise(5, 9, 63, X, Y*0)-0.5)*1.5; hm = Y > ht; c.fill(hm, ramp('#0a1430', '#101f40', '#1a3454', '#2c5068', '#5c8894'), 0.22+np.gradient(ht, axis=1)*-0.9*0.6-(Y-ht)/40+(fbm(9, 5, 64)-0.5)*0.4, 0.45); put(c, rim(hm, 0, -1) & (X < 244) & (X > 196), rimc, 0.6)
    tw = poly((237, 102), (238, 80), (243, 80), (244, 102)); put(c, tw, '#0c1232'); put(c, box(236, 78, 245, 80), '#0c1232'); put(c, box(237, 71, 244, 78), '#141c44'); put(c, box(238, 72, 240, 77), '#3a4a80'); put(c, poly((235, 71), (245, 71), (240, 63)), '#0c1232'); put(c, box(240, 60, 241, 64), '#0c1232'); put(c, box(234, 100, 247, 103), '#0c1232')
    for m in (line([(237, 101), (238, 81)]), line([(236, 78), (236, 79)]), line([(237, 72), (237, 77)]), line([(235, 70), (239, 64)]), line([(234, 100), (236, 100)])): put(c, m, '#c4cdf0', 0.9)
    ridge(134, 12, 65, 50, ('#070e26', '#0c1830', '#14283e', '#24444e'), 0.18, 7); mist(133, 0.42, 9)
    # the meadow: wind going over it in waves
    tp = 140 - 5*np.sin((X-40)/60) + (fbm(30, 30, 71, 3, X, Y*0)-0.5)*5; mm = Y > tp; q = np.clip((Y-tp)/(H-tp), 0, 1)
    wave = fbm(46, 9, 72, 4, X+(Y-140)*1.5, Y*(1.25-q*0.45)); px, py = 178, 176; wm = pool(px, py, 92, 1.25, 1.25, 0.50)
    tone = 0.24+(wave-0.5)*1.15+0.16*pool(150, 140, 150, 1.0)-q*0.08; c.fill(mm, turf, tone, 0.5)
    lit = mm & (wm+DITH*0.36 > 0.20); c.fill(lit, warm, 0.10+wm*0.62+(wave-0.5)*0.75, 0.6)
    put(c, rim(mm, 0, -1) & (noise(7, 5, 73) > 0.35), rimc, 0.55)
    # grass by the blade, all of it going one way
    r = np.random.default_rng(5); ys = np.sort(r.uniform(144, 222, 2300))
    for y in ys:
        q0 = (y-140)/76; x = r.uniform(-4, W+16); h = 3+8*q0*r.uniform(0.6, 1.3); yy = min(H-1, int(y)); xx = int(np.clip(x, 0, W-1)); g = wm[yy, xx]; w0 = wave[yy, xx]
        if w0 < 0.44+r.random()*0.12: continue
        cols, b = (warm, 0.20+g*0.62) if g > 0.14+r.random()*0.10 else (turf, 0.26+(w0-0.5)*0.9)
        for j in range(int(h)):
            f = j/h; a, d = int(x-h*1.25*f**1.5), int(y-h*0.62*np.sin(f*1.9))
            if 0 <= a < W and 0 <= d < H and mm[d, a]: c.p[d, a] = cols[int(np.clip((b+f*0.34+(r.random()-0.5)*0.1)*len(cols), 0, len(cols)-1))]
    # the fence, blown flat: rails on the ground, posts leaning after the wind
    def timber(a, b, w, k):
        a, b = np.array(a, float), np.array(b, float); d = (b-a)/np.hypot(*(b-a)); s = (X-a[0])*d[0]+(Y-a[1])*d[1]; t = -(X-a[0])*d[1]+(Y-a[1])*d[0]; t = np.where(d[0] < 0, -t, t); L = np.hypot(*(b-a)); m = (s >= 0+noise(2, 2, k)*3) & (s < L-noise(2, 2, k+1)*4) & (np.abs(t) < w/2)
        mx, my = (a+b)/2; g = pool(px, py, 92, 1.0, 1.25, 0.62); c.glaze(shift(m, -1, 3) & mm & ~m, '#04081c', FULL*0.6)
        c.fill(m, ramp('#0c0e26', '#1a1c3a', '#2e3054', '#4c5078', '#8088ac'), 0.30-t/w*0.5+(fbm(3, 3, k+2, 3, s/8, t*2)-0.5)*0.5, 0.35); hot = m & (g+DITH*0.2 > 0.22); c.fill(hot, ramp('#24182c', '#4e2e34', '#8a5434', '#cc8c40', '#ffd880'), 0.05+g*0.75-t/w*0.45*np.sign(1)+(fbm(3, 3, k+2, 3, s/8, t*2)-0.5)*0.5, 0.35)
        e = rim(m, 0, -1); put(c, e & ~hot, rimc, 0.7); put(c, e & hot, '#ffe6a0', 0.75)
    for a, b, w in (((64, 158), (22, 150), 4), ((112, 152), (62, 160), 3.6), ((108, 157), (58, 151), 3.4), ((166, 160), (110, 153), 3.6), ((158, 154), (106, 163), 3.4), ((226, 154), (182, 162), 3.6), ((272, 157), (222, 150), 3.6), ((330, 150), (276, 160), 4), ((322, 158), (282, 150), 3.4)): timber(a, b, w, int(a[0]))
    for a, b in (((70, 164), (52, 146)), ((116, 166), (94, 147)), ((172, 166), (158, 140)), ((230, 165), (206, 148)), ((280, 166), (270, 140)), ((338, 168), (312, 148))): timber(a, b, 6, int(a[0])+1); 
    for x, y in ((70, 165), (116, 167), (172, 167), (230, 166), (280, 167), (338, 169)): blades(c, y-1, y+5, warm if wm[y-3, x] > 0.2 else turf[:5], x, (4, 8), 16, -0.8, x-7, x+8)
    # the lantern in the grass
    qx, qy = 176, 156; glow(c, qx, qy+8, 88, '#ff9434', 0.34, 2.2, 1.25, 0.8); glow(c, qx, qy+7, 24, '#ffd080', 0.42, 1.5)
    metal = ['#160c20', '#3a2230', '#7a4a34', '#f0b060']; put(c, line([(qx-6, qy-3), (qx-5, qy-11), (qx+5, qy-11), (qx+6, qy-3)]), '#7a4a34'); lantern(c, qx, qy, 13, 15, metal); put(c, box(qx-8, qy+15, qx+9, qy+18), metal[1]); put(c, box(qx-8, qy+15, qx+9, qy+16), metal[3])
    blades(c, qy+17, qy+21, warm[2:], 7, (3, 7), 30, -0.8, qx-14, qx+16)
    # tree bent over us, its leaves streaming
    tr = np.zeros((H, W), bool); cx = 372-46*np.clip((H-Y)/216, 0, 1)**1.7-np.sin(Y/26)*2; wd = 9+15*np.clip((Y-160)/56, 0, 1)**2+4*np.clip(Y/216, 0, 1); tr |= np.abs(X-cx) < wd
    for pts, w in (([(338, 62), (308, 36), (284, 26), (258, 28)], 6), ([(334, 40), (304, 12), (262, -2)], 6), ([(346, 92), (322, 76), (302, 74), (284, 80)], 4), ([(312, 40), (292, 46), (270, 50)], 3), ([(330, 26), (352, 0)], 7)): tr |= line(pts, w)
    c.fill(tr, near, 0.40-(X-cx)/60+(fbm(5, 34, 81, 4)-0.5)*0.9, 0.35); e = rim(tr, -1, 0) | (rim(tr, 0, 1) & (X < 330)); put(c, e & (noise(4, 12, 82) > 0.28), rimc, 0.8)
    leaves(c, [(386, 20, 50, 40), (340, 2, 52, 22), (306, 8, 40, 15), (276, 6, 32, 10), (384, 70, 26, 24), (318, 34, 34, 11), (290, 38, 26, 8), (352, 60, 24, 14), (308, 72, 24, 7), (268, 27, 18, 5), (274, 51, 14, 4)], near, (-0.8, 0.8), 83, 4.6, 0.55, rimc, -0.04, 0.22)
    r = np.random.default_rng(9)
    for _ in range(90): x, y = r.uniform(250, 330), r.uniform(2, 88); L = int(r.integers(4, 13)); s = r.uniform(-0.1, 0.35); dots(c, [(x-j, y+j*s) for j in range(L)], '#0d1026' if r.random() < 0.7 else '#6474b0') if y < 20+(x-250)*0.9 else None
    # low bank at the left
    leaves(c, [(-8, 190, 44, 36), (26, 206, 40, 24), (66, 218, 36, 16), (388, 214, 40, 20), (338, 222, 34, 14)], near, (0.7, -0.9), 85, 4.4, 0.5, rimc, 0.0, 0.10)
    r = np.random.default_rng(12)
    for _ in range(300):
        x = r.choice([r.uniform(0, 104), r.uniform(292, 390)]); h = r.uniform(9, 26); y = r.uniform(204, 224); hot = np.exp(-((x-178)/90)**2)
        for j in range(int(h)): f = j/h; a, d = int(x-h*1.2*f**1.6), int(y-h*0.75*np.sin(f*1.8)); 0 <= a < W and 0 <= d < H and c.p.__setitem__((d, a), near[int(np.clip(1+f*3.2, 0, 4))] if f < 0.86 or r.random() < 0.5 else rgb(rimc if hot < 0.35 else '#e8a850'))
    # rain, nearer drops longer, and those by the lantern gold
    for n, (many, L, a) in enumerate(((620, 4, 0.30), (330, 8, 0.36), (90, 14, 0.40))):
        for _ in range(many): x, y = r.uniform(0, W+40), r.uniform(-8, H); g = np.hypot((x-174)/1.2, y-160) < 56; dots(c, [(x-j*0.42, y+j) for j in range(L)], '#ffdc98' if g else '#b4c4f0', a*r.uniform(0.6, 1.2))
    motes(c, mm & (Y > 160), 91, 60, '#c4d4f4', (0.3, 0.7))
    for _ in range(26): x, y = r.uniform(20, 300), r.uniform(60, 190); col = '#0a0e24' if y < 130 else '#8a9ac8'; dots(c, [(x, y), (x+1, y), (x+1, y-1), (x+2, y-1)], col, 0.9)
    shade(c, '#04061a', 180, 120, 250, 150, 0.74, 0.7)
    return c
if __name__ == '__main__': paint().save(f'{sys.argv[1]}/storm.png')
