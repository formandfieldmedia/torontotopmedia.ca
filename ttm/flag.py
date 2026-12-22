# Spot colour for the hero: the Canadian flag in FIP red (235,45,55; Treasury Board FIP colour values), the rest of the frame stays monochrome.
import sys
from PIL import Image, ImageFilter
import numpy as np
src, out = sys.argv[1], sys.argv[2]
g = Image.open(src).convert('L'); L = np.array(g).astype(np.float32)
H, W = L.shape
x0, x1, y0, y1 = 895, 1072, 312, 492          # flag area, left of the pole (pole at x 1074-1079)
m = np.zeros_like(L)
reg = L[y0:y1, x0:x1]
lo, hi = float(sys.argv[3]) if len(sys.argv)>3 else 88.0, float(sys.argv[4]) if len(sys.argv)>4 else 116.0                          # darker than lo: red cloth; lighter than hi: white cloth or sky
m[y0:y1, x0:x1] = np.clip((hi - reg) / (hi - lo), 0, 1)
mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
m = np.array(mi).astype(np.float32) / 255
red = np.array([235, 45, 55], np.float32)
sel = m > 0.6
ref = np.percentile(L[sel], 90) if sel.any() else 100
s = (L / ref)[..., None]
col = np.where(s <= 1, red * s, red + (255 - red) * np.clip(s - 1, 0, 1) * 0.6)
gray = np.repeat(L[..., None], 3, 2)
res = gray * (1 - m[..., None]) + col * m[..., None]
Image.fromarray(np.clip(res, 0, 255).astype(np.uint8), 'RGB').save(out, quality=95)
print('ref', ref, 'masked px', int(sel.sum()))
