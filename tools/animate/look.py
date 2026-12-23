"""python tools/animate/look.py <out folder> <form> [form ...]   Each sprite eight times its size with its grid numbered, to write a rig from."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
from rig import load, PAD
out = sys.argv[1]
for f in sys.argv[2:]:
    a = load(f)[PAD:-PAD, PAD:-PAD]; K = 9; im = Image.new('RGB', (96 * K + 24, 96 * K + 16), '#9db89d'); s = Image.fromarray(a).resize((96 * K, 96 * K), 0); im.paste(s, (24, 16), s); d = ImageDraw.Draw(im, 'RGBA')
    for i in range(0, 96, 4):
        c = (0, 0, 0, 120 if i % 12 == 0 else 34); d.line([(24 + i * K, 16), (24 + i * K, 999)], fill=c); d.line([(24, 16 + i * K), (999, 16 + i * K)], fill=c)
        if i % 12 == 0: d.text((26 + i * K, 2), str(i), fill='black'); d.text((2, 18 + i * K), str(i), fill='black')
    im.save(os.path.join(out, f + '.png'))
