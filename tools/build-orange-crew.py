# The five leaders of the Orange Islands have no pictures in the sprite set. Each is made here from one of the road's trainers (public/trainers), its palette
# turned to the leader's own type, so no two people in the game look the same.   python tools/build-orange-crew.py
import colorsys, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'trainers')

def turn(rules):
    """rules: (hue from, hue to, new hue, saturation times, value times); hues 0-360. First match wins; near-greys and skin are only touched by a rule for them."""
    def f(p):
        r, g, b, a = p
        if a == 0: return p
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); H = h * 360
        for test, hue, sat, val in rules:
            if test(H, s, v):
                q = colorsys.hsv_to_rgb((hue / 360) % 1, max(0, min(1, sat(s) if callable(sat) else s * sat)), max(0, min(1, v * val)))
                return tuple(round(x * 255) for x in q) + (a,)
        return p
    return f
span = lambda lo, hi, smin=0.25, vmin=0.16, vmax=1.0: (lambda H, s, v: (lo <= H <= hi if lo <= hi else H >= lo or H <= hi) and s >= smin and vmin <= v <= vmax)
grey = lambda vmin, vmax: (lambda H, s, v: s < 0.2 and vmin <= v <= vmax)
dark = lambda vmax, smin=0.2: (lambda H, s, v: v <= vmax and v > 0.13 and s >= smin)

CREW = {
    # name: (from, rules)
    'cissy': ('lass', [(span(45, 75), 184, 1.0, 0.95), (dark(0.5, 0.35), 8, 1.15, 1.25), (grey(0.45, 0.88), 205, lambda s: 0.55, 0.95)]),
    'danny': ('pokemonranger', [(span(345, 14, 0.55), 202, 0.75, 1.12), (span(40, 60, 0.4), 28, 0.9, 0.62)]),
    'rudy': ('acetrainer', [(span(190, 215, 0.45, 0.45), 96, 0.55, 0.42), (span(18, 40, 0.6, 0.6), 140, 0.72, 0.86), (span(215, 250, 0.2, 0.16, 0.6), 160, 0.9, 1.05)]),
    'luana': ('veteranf', [(dark(0.36, 0.12), 262, lambda s: 0.55, 1.75), (grey(0.14, 0.5), 268, lambda s: 0.5, 1.45), (span(345, 15, 0.5, 0.3), 312, 0.85, 1.15)]),
    'drake': ('blackbelt', [(span(40, 75, 0.05, 0.62), 226, lambda s: 0.52, 0.72), (grey(0.62, 1.0), 226, lambda s: 0.4, 0.8), (span(50, 90, 0.2, 0.16, 0.6), 28, 1.6, 1.6), (span(340, 12, 0.6), 44, 1.0, 1.2)]),
}
for name, (src, rules) in CREW.items():
    im = Image.open(os.path.join(ROOT, src + '.png')).convert('RGBA')
    im.putdata([turn(rules)(p) for p in im.getdata()])
    im.save(os.path.join(ROOT, name + '.png'))
print('made', ', '.join(CREW))
