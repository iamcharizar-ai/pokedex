"""The old mine the slide uncovered: props, a cart on its rails, crystals that shine by themselves, and one hand lamp.   python tools/paint/mine.py <folder>"""
import sys
from kit import *
rock = ramp('#070a1c', '#0f1530', '#1b2546', '#2c3a5c', '#465a74', '#748890', '#b4c4b4'); teal = ramp('#06122a', '#0a2440', '#0f4058', '#176a74', '#30a294', '#7ce0bc', '#dcffec'); warm = ramp('#120a20', '#2a1630', '#4e283a', '#844638', '#c47a40', '#f4b85c', '#ffe8a4')
wood = ramp('#140c20', '#2a1a2e', '#4a2e38', '#7a4c3e', '#b47c4a', '#ecbc6c', '#ffeab0'); cool = ramp('#0a1024', '#141e38', '#213450', '#335a68', '#4c9088', '#94dcb8'); near = ramp('#04050f', '#0a0c1e', '#131830', '#202a46', '#34486a'); gold, green = '#ffc060', '#5ce0c0'
def paint():
    c = Canvas(); lx, ly = 140, 84; gx, gy = 238, 122; vx, vy = 196, 102
    hot = pool(lx, ly, 150, 1.5, 1.15, 1.0); cold = np.maximum(pool(gx, gy, 142, 1.35, 1.15, 1.0), 0.85*pool(vx, vy, 60, 1.0)); 
    def lit(m, tone, dt=0.45, h=hot, g=cold, cols=(rock, warm, teal)):
        """stone takes the colour of whichever light reaches it"""
        n = DITH*0.26; c.fill(m, cols[0], 0.16+tone*0.55+0.30*(h+g), dt); c.fill(m & (h+n > 0.20) & (h+n*0.6 >= g), cols[1], 0.12+h*0.72+tone*(0.35+h*0.75), dt); c.fill(m & (g+n > 0.20) & (h+n*0.6 < g), cols[2], 0.12+g*0.66+tone*(0.35+g*0.75), dt)
    def facets(k, sc, L, sq=0.9): xx, yy = X+(fbm(16, 16, k+20, 3)-0.5)*sc, Y+(fbm(16, 16, k+21, 3)-0.5)*sc; d, w, dx, dy = cells(sc, k, sq, xx, yy); d2, w2, ex, ey = cells(sc*0.4, k+5, sq, xx, yy); return (w-0.5)*0.42+(dx*L[0]+dy*L[1])*0.55+(w2-0.5)*0.20+(ex*L[0]+ey*L[1])*0.22-0.18*(d > 0.78)
    # light comes from the lamp on the left side of things, from the crystals on the right
    Lx = np.where(hot > cold, np.sign(lx-X), np.sign(gx-X)); Ly = np.where(hot > cold, np.sign(ly-Y), np.sign(gy-Y))
    # the tunnel, going back in rings: each nearer length of wall over the farther
    def bore(rx, up, dn, k): th = np.arctan2(Y-vy, X-vx); w = 1+(noise(0.5, 1, k, th+9, Y*0)-0.5)*0.30+(noise(0.18, 1, k+1, th+9, Y*0)-0.5)*0.16; return np.hypot((X-vx)/rx, (Y-vy)/np.where(Y < vy, up, dn))/w
    c.fill(FULL, teal, 0.12+0.60*pool(vx+8, vy+2, 44, 1.0)+(fbm(8, 8, 3)-0.5)*0.4, 0.6)
    for x, y, h in ((202, 116, 12), (208, 117, 17), (213, 117, 10), (188, 117, 7), (217, 116, 7)): m = poly((x-2.5, y), (x-2, y-h*0.7), (x, y-h), (x+2, y-h*0.7), (x+2.5, y)); c.fill(m, teal, 0.80-(X-x)/9, 0.3)
    glow(c, 208, 110, 40, '#4ce0c0', 0.42, 1.6)
    def frame(x0, x1, top, bot, w, k, tl):
        """two props and a cap, wedged against the roof"""
        for x, s in ((x0, 1), (x1, -1)):
            m = poly((x-w/2+s*w*0.25, top), (x+w/2+s*w*0.25, top), (x+w/2-s*w*0.2, bot), (x-w/2-s*w*0.2, bot)); u = (X-x)/w; t = (fbm(max(1.6, w*0.22), 26, k+int(x), 3)-0.5)*0.75+tl+u*Lx*0.35; lit(m, t, 0.35, cols=(cool, wood, cool)); put(c, rim(m, 1, 0) & (cold > 0.10) & (noise(3, 9, k) > 0.25) & (X > lx), green, 0.62); put(c, rim(m, -1, 0) & (cold > 0.16) & (X > gx), green, 0.62); put(c, (rim(m, 1, 0) if x < lx else rim(m, -1, 0)) & (hot > 0.12) & (noise(3, 9, k+1) > 0.25), gold, 0.8)
        m = poly((x0-w*1.3, top-w*0.95), (x1+w*1.3, top-w*0.95+w*0.15), (x1+w*1.2, top+w*0.15), (x0-w*1.2, top)); t = (fbm(30, max(1.6, w*0.22), k+9, 3)-0.5)*0.75+tl; lit(m, t, 0.35, cols=(cool, wood, cool)); e = rim(m, 0, 1); put(c, e & (hot > cold) & (noise(9, 3, k+2) > 0.25), gold, 0.75); put(c, e & (hot <= cold) & (cold > 0.12) & (noise(9, 3, k+2) > 0.25), green, 0.6)
        for x in (x0, x1): put(c, box(int(x)-1, int(top-w*0.5), int(x)+1, int(top-w*0.5)+2), '#0a0818', 0.8)
    fy = lambda s: vy+18*s
    for n, (rx, up, dn, sc, fr) in enumerate(((30, 27, 18, 6, (172, 222, 80, 119, 4)), (50, 44, 32, 9, (152, 244, 66, 131, 6)), (84, 70, 54, 13, (118, 278, 44, 152, 9)))):
        b = bore(rx, up, dn, 31+n*7); m = b > 1; c.glaze(~m, '#06102a', FULL*0.10); lit(m, facets(51+n*9, sc, (Lx, Ly))-0.10*np.clip(1.25-b, 0, 0.25)*4, 0.45); e = m & (b < 1+1.6/rx); put(c, e & (cold > hot) & (cold > 0.2) & (noise(4, 4, 41+n) > 0.35), green, 0.5); put(c, e & (hot >= cold) & (hot > 0.2) & (noise(4, 4, 41+n) > 0.35), gold, 0.5)
        f = (Y > fr[3]-3+(noise(9, 9, 45+n)-0.5)*3) & (np.abs(X-vx) < rx*1.02) & m; lit(f, 0.02+(fbm(18, 4, 46+n, 4)-0.5)*0.9, 0.5)
        if n < 2: c.glaze(b > 0.6, '#1c5a70', steps(np.clip(1.6-b, 0, 1)*0.20, 6))
        frame(*fr, 61+n*5, 0.05)
    # the floor under us, worn smooth between the rails
    fl = Y > 150+(noise(14, 9, 71, X, Y*0)-0.5)*5+np.clip(np.abs(X-vx)-84, 0, 200)*0.10; d3, w3, dx, dy = cells(7, 72, 0.5); lit(fl, 0.06+(fbm(30, 6, 73, 4)-0.5)*0.95-0.12*np.clip((Y-190)/30, 0, 1)); st = fl & (d3 < 0.30) & (w3 > 0.62); lit(st, 0.32+dy*-0.6+dx*Lx*0.8, 0.3); put(c, shift(st, 1, 2) & fl & ~st, '#080a1c', 0.6)
    # sleepers and rails out of the dark and past our feet
    def rail(s, y): q = (y-vy)/(H-vy); return vx-6+s*(3+44*q)+34*q*q*-1
    for z in np.arange(1.0, 9.0, 0.36):
        y = vy+114/z
        if not 116 < y < 222: continue
        h = max(1, 7.5/z); m = poly((rail(-1.55, y), y), (rail(1.55, y), y+0.6), (rail(1.55, y+h), y+h), (rail(-1.55, y+h), y+h)); lit(m, 0.02+(fbm(12, 2, 81, 3)-0.5)*0.8, 0.35, cols=(cool, wood, cool)); put(c, rim(m, 0, -1) & (hot > cold), gold, 0.35); put(c, rim(m, 0, -1) & (hot <= cold), green, 0.30); put(c, rim(m, 0, 1), '#080a1c', 0.8)
    for s in (-1, 1):
        for y in range(118, H): w = max(1, int(1+4.6*(y-vy)/114)); x = int(rail(s, y)); xs = slice(x-w//2, x-w//2+w); g = hot[y, x] > cold[y, x]; c.p[y, xs] = rgb('#5c4a48' if g else '#2c5a68'); c.p[y, x-w//2 if s*1 > 0 and g else x-w//2+w-1] = rgb('#ffdc98' if g else '#8cf0d4') if (y*7) % 11 > 1 else rgb('#a88058' if g else '#3c8c8c'); w > 2 and c.p.__setitem__((y, x-w//2+w), rgb('#080a1c'))
    # crystals: tall ones by the right wall, a few across the way
    def crystal(x, y, h, w, lean, k):
        a = np.array([x, y], float); up_ = np.array([lean, -1.0]); up_ /= np.hypot(*up_); sd = np.array([-up_[1], up_[0]]); tip = a+up_*h; sh = a+up_*h*0.74; m = poly(a-sd*w*0.42, sh-sd*w*0.5, tip, sh+sd*w*0.5, a+sd*w*0.42); u = ((X-x)*sd[0]+(Y-y)*sd[1])/w; v = ((X-x)*up_[0]+(Y-y)*up_[1])/h
        face = np.where(u < -0.14, 0.72, np.where(u < 0.18, 0.48, 0.24)); ice = ramp('#0a2a4c', '#0e4c6c', '#137e8c', '#28b4a8', '#64e2c4', '#b8fae0', '#f0fff8'); cap = v > 0.74+np.abs(u)*0.1; tone = face+cap*0.14+0.30*(v-0.5)+(fbm(3, 9, 90+k, 2)-0.5)*0.22+0.12*(np.abs(v-0.45-u*0.3) < 0.03); c.fill(m, ice, tone, 0.35); put(c, rim(m, -1, 0), '#eafff4', 0.6); put(c, rim(m, 1, 0), '#0f4058', 0.6); put(c, m & (np.abs(u+0.14) < 0.5/w) & (v < 0.76), '#c4ffe8', 0.6)
    glow(c, gx, gy, 92, '#2cc8b4', 0.44, 2.0); c.glaze(ell(gx+4, 153, 46, 6), '#06102a', FULL*0.5)
    for n, a in enumerate(((228, 146, 46, 10, -0.10), (252, 148, 62, 13, 0.16), (266, 150, 40, 10, 0.42), (240, 149, 54, 12, 0.02), (218, 150, 28, 8, -0.38), (258, 153, 32, 9, 0.24), (232, 153, 30, 9, -0.18), (247, 154, 24, 8, 0.05), (274, 155, 20, 7, 0.62), (212, 154, 14, 5, -0.6), (223, 156, 13, 6, -0.1), (264, 157, 14, 6, 0.3))): crystal(*a, n)
    for n, a in enumerate(((96, 104, 20, 6, 0.9), (92, 110, 14, 5, 1.6), (104, 100, 11, 4, 0.5), (300, 60, 22, 7, -1.2), (308, 68, 16, 6, -2.2), (292, 53, 12, 5, -0.4))): crystal(*a[:2], a[2], a[3], a[4], 20+n)
    for x, y, rr in ((98, 104, 34), (300, 60, 42)): glow(c, x, y, rr, '#38d8bc', 0.34, 1.8)
    d4, w4, dx4, dy4 = cells(9, 95, 0.7); rb = (np.hypot((X-244)/42, (Y-159)/6.5)+(w4-0.5)*0.5 < 1); lit(rb, 0.10+(w4-0.5)*0.5-dy4*0.7, 0.35); put(c, rim(rb, 0, -1) & (w4 > 0.3), green, 0.6)
    # the cart, stopped for good on the bend, with a few crystals still in it
    cx = 158; c.glaze(ell(cx, 163, 32, 5), '#06081a', FULL*0.65)
    for n, a in enumerate(((146, 132, 16, 6, -0.3), (170, 132, 18, 7, 0.35), (157, 133, 22, 8, 0.05), (163, 133, 12, 6, 0.5))): crystal(*a, 30+n)
    d5, w5, dx5, dy5 = cells(6, 97, 0.8); ore = (np.hypot((X-cx)/23, (Y-133)/6)+(w5-0.5)*0.35 < 1) & (Y < 134); lit(ore & (Y > 126), 0.15+(w5-0.5)*0.6-dy5*0.6, 0.3)
    body = poly((132, 131), (184, 131), (178, 154), (138, 154)); iron = ramp('#140e24', '#2a2034', '#4c3a44', '#7c5e54', '#b88e68', '#f0c88c'); irc = ramp('#0a1228', '#14243e', '#20425a', '#2f6c78', '#58b0a4', '#b0f4d4')
    u = (X-cx)/26; lit(body, 0.10-u*0.30+(fbm(5, 7, 98, 3)-0.5)*0.55-0.18*((X-132) % 11 < 1), 0.35, cols=(irc, iron, irc)); rust = body & (fbm(9, 7, 99, 3) > 0.60); c.glaze(rust, '#a4502c', FULL*0.30)
    for y0 in (131, 150): m = body & (Y >= y0) & (Y < y0+4) | ((y0 == 131) & box(130, 130, 187, 134)); lit(m, 0.30-u*0.25, 0.3, cols=(irc, iron, irc)); put(c, rim(m, 0, -1) & (X < 172), gold, 0.75); put(c, rim(m, 0, -1) & (X >= 172), green, 0.7); put(c, rim(m, 0, 1), '#0c0a1a', 0.8)
    for x in range(136, 184, 8): dots(c, [(x, 132), (x+1, 151)], '#ffe0a0' if x < 170 else '#a4f0d4')
    put(c, rim(body, -1, 0), gold, 0.8); put(c, rim(body, 1, 0), green, 0.75)
    for x in (145, 171):
        w_ = np.hypot(X-x, Y-158); lit(w_ < 6.6, 0.12-(X-x)/16-(Y-158)/18, 0.3, cols=(irc, iron, irc)); put(c, (w_ < 6.8) & (w_ > 5.6) & (X-x+Y-158 < -2), gold, 0.75); put(c, (w_ < 4.4) & (np.abs(np.sin(np.arctan2(Y-158, X-x)*2.5))*w_ > 1.4) & (w_ > 1.8), '#0c0a1a'); dots(c, [(x, 158), (x-1, 157)], '#ffdc98')
    # pick and shovel leaning on the prop
    for a, b in (((112, 158), (124, 122)), ((108, 158), (110, 120))): put(c, line([a, b], 2), '#4a2e38'); put(c, line([(a[0]+1, a[1]), (b[0]+1, b[1])], 1), '#ecbc6c')
    put(c, line([(115, 126), (122, 121), (133, 124)], 2), '#4c5a70'); put(c, line([(115, 125), (122, 120), (133, 123)], 1), '#ffe0a8'); m = poly((106, 112), (114, 112), (114, 120), (110, 124), (106, 120)); c.fill(m, iron, 0.7-(X-110)/-14, 0.3); put(c, rim(m, 1, 0), '#ffe0a8')
    # the hand lamp on its hook
    put(c, line([(126, 56), (140, 58), (140, 66)], 1), '#7a4c3e'); glow(c, lx, ly, 104, '#ff8c34', 0.42, 2.3); glow(c, lx, ly, 30, '#ffd890', 0.55, 1.6); lantern(c, lx, 77, 11, 14, ['#1a0e1e', '#40242e', '#8a5636', '#ffce7a'], True, 60)
    # dust in both lights
    motes(c, (hot > 0.34) & (Y < 150), 101, 60, '#ffe4a8', (0.25, 0.8)); motes(c, (cold > 0.32) & (Y < 156), 102, 80, '#b4ffe4', (0.25, 0.9))
    # nearest: broken rock round the hole we look in by, and a split prop
    b = bore(150, 104, 150, 111)+0.0; ed = np.where(Y > 170, np.abs(X-vx)/(146-(Y-170)*0.2), b); m = np.maximum(b*(Y <= 170), ed*(Y > 170)) > 1; sx = np.sign(vx-X); d6, w6, dx6, dy6 = cells(19, 112, 0.9, X+(fbm(18, 18, 113, 3)-0.5)*18, Y+(fbm(18, 18, 114, 3)-0.5)*18); c.fill(m, near, 0.42+(w6-0.5)*0.42+dx6*sx*0.40+(fbm(6, 6, 115)-0.5)*0.35-0.2*(d6 > 0.8), 0.4)
    e = rim(m, 1, 0) | rim(m, -1, 0) | rim(m, 0, 1); n = noise(4, 5, 116) > 0.22; put(c, e & n & (X < 176), gold, 0.9); put(c, e & n & (X >= 176), green, 0.85); inn = (shift(e, -1, 0) | shift(e, 1, 0)) & m & (noise(4, 5, 117) > 0.6); put(c, inn & (X < 176), '#a4603c', 0.8); put(c, inn & (X >= 176), '#2c8c8c', 0.8); crk = m & (d6 > 0.70) & (d6 < 0.76) & (noise(7, 7, 118) > 0.55); put(c, crk & (X < 130), '#7a4238', 0.7); put(c, crk & (X > 250), '#1f6a74', 0.7)
    pr = poly((44, H), (60, H), (74, 0), (60, 0)); c.fill(pr, near, 0.52+(X-(60-(H-Y)*-0.065))/40+(fbm(3, 30, 121)-0.5)*0.7, 0.35); put(c, rim(pr, 1, 0) & (noise(4, 14, 122) > 0.25), gold, 0.95); put(c, shift(rim(pr, 1, 0), -1, 0) & (noise(4, 14, 123) > 0.55), gold, 0.5)
    for x, y, s in ((92, 206, 9), (76, 212, 14), (300, 208, 12), (322, 212, 16), (112, 213, 5), (284, 214, 6)): m = (np.hypot((X-x)/s, (Y-y)/(s*0.7))+(noise(5, 5, 124+x)-0.5)*0.35) < 1; c.fill(m, ramp('#0a0c1e', '#1a1a30', '#3a2838', '#6a4038') if x < vx else ramp('#0a0c1e', '#10203a', '#16405a', '#22707a'), 0.46-(Y-y)/s*0.50+(X-x)/s*0.25*(1 if x < vx else -1)+(fbm(5, 4, 125)-0.5)*0.6, 0.45); put(c, (rim(m, 0, -1) | rim(m, 1 if x < vx else -1, 0)) & (noise(3, 3, 126) > 0.2), gold if x < vx else green, 0.85)
    shade(c, '#03040f', 190, 116, 240, 150, 0.76, 0.7)
    return c
if __name__ == '__main__': paint().save(f'{sys.argv[1]}/mine.png')
