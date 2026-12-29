"""Lens finish for a rendered still, then a JPEG inside a size window.
Adds what a camera would: a little glow round the lights and a soft fall-off to the corners.
usage: finish.py <in.png> <out.jpg> <width> <height> [glow 0..1] [min KB] [max KB]"""
import sys, io, os
import numpy as np
from PIL import Image, ImageFilter
src, out, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); glow = float(sys.argv[5]) if len(sys.argv) > 5 else .35
lo, hi = (int(sys.argv[6]) if len(sys.argv) > 6 else 60), (int(sys.argv[7]) if len(sys.argv) > 7 else 160)
im = Image.open(src).convert('RGB').resize((w, h), Image.LANCZOS); a = np.asarray(im).astype(np.float32) / 255
lum = a.max(2, keepdims=True); hot = Image.fromarray((np.clip(a * np.clip((lum - .82) / .18, 0, 1), 0, 1) * 255).astype(np.uint8))
g = sum(np.asarray(hot.filter(ImageFilter.GaussianBlur(w * k))).astype(np.float32) / 255 * m for k, m in ((.006, .6), (.02, .55), (.06, .5))) * glow
a = 1 - (1 - a) * (1 - np.clip(g, 0, 1))
y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; a *= (1 - .20 * np.clip((x * x + y * y - .55) / 1.45, 0, 1) ** 1.2)[..., None]
im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); best = None
for q in range(92, 58, -2):
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True, progressive=True, subsampling=0 if q > 84 else 2); best = b.getvalue()
    if len(best) <= hi * 1024: break
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); open(out, 'wb').write(best); print(os.path.basename(out), im.size, len(best) // 1024, 'KB', 'q', q, '' if len(best) >= lo * 1024 else 'below the window')
