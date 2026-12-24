"""Step 3 of the reel: puts the shots together, frame by frame, and encodes them.

What the reel says, without a word: one long recording holds many upright clips.
  0.0 s  the episode fills the frame; one lit 9:16 window sits on a host, then slides to the other
  1.8 s  the window opens, a slash of light crosses and the frame is cut into upright strips
  2.3 s  the strips come apart, turn into clips and the camera pulls back into a deep arc (scenes/wall.py)
  8.2 s  the camera stops at one clip; the window holds the centre while the world behind it is
         cut by the slash: coffee, football, desert, burger, phone
 12.1 s  one more slash and we are back in the episode, exactly where the loop starts; 14.2 s in all
Every cut leans at the angle of our mark (14 up for 10 across). The only words are the captions
that are already part of our own clips. No stock, no paid service, no sound track.

usage: reel.py <wide|tall> <work dir> <caption dir> <public/media dir> [--frames a:b[:step]] [--no-encode]   (--frames 0:0 only encodes)
<work dir> holds: clips/ (reel_clips.py), epi-<m>/ (reel_plate.py), ins-<m>-<scene>/ (scenes/wide.py), wall-<m>/ (scenes/wall.py). reel.sh runs it all."""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter
MODE, W_, CAP, OUT = sys.argv[1:5]; WIDE = MODE == 'wide'; FPS, N = 24, 340
W, H = (1600, 720) if WIDE else (720, 880)
INK = np.array([12, 20, 48], np.float32) / 255; BLUE = np.array([31, 75, 255], np.float32) / 255; PALE = np.array([188, 204, 255], np.float32) / 255
EP = dict(a=(588, 360), b=(1012, 360), s=(264, 470)) if WIDE else dict(a=(192, 400), b=(528, 400), s=(270, 480))
IN = dict(c=(800, 360), s=(264, 470)) if WIDE else dict(c=(360, 400), s=(300, 533))
WALL0, WALL1 = 56, 199; EPI0 = 50                                 # episode picture number = reel frame + 50 (and reel frame - 290 at the end)
CUTS = [(196, 'coffee'), (215, 'football'), (234, 'desert'), (253, 'burger'), (272, 'phone'), (291, None)]; WIPE = 9
FROM = {'coffee': 6, 'football': 40, 'desert': 64, 'burger': 62, 'phone': 50}   # clip picture at the cut, so the moment lands inside the window
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); SL = xx * .8137 + yy * .5812; SMAX = W * .8137 + H * .5812
ease = lambda x: (lambda x: x * x * x * (x * (6 * x - 15) + 10))(max(0., min(1., x)))
def img(p):
    a = Image.open(p).convert('RGB'); a = a if a.size == (W, H) else a.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 80, 1)); return np.asarray(a).astype(np.float32) / 255
def blur(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
def rr(cx, cy, w, h, r):
    """distance to a rounded box (negative inside)"""
    qx = np.abs(xx + .5 - cx) - w / 2 + r; qy = np.abs(yy + .5 - cy) - h / 2 + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
def caption(key, i, cx, cy, w, h, k, base):
    """our clip's own caption, placed where it sits in the clip; k: how far it has popped in"""
    if k <= 0: return base
    c = Image.open(f'{CAP}/{key}-{i}.png').convert('RGBA'); z = w / 432 * (.90 + .10 * (1 - (1 - min(1, k)) ** 3)); cw, ch = round(432 * z), round(768 * z); c = c.resize((cw, ch), Image.LANCZOS)
    box = c.getbbox(); my = 0 if box is None else ((box[1] + box[3]) / 2 - ch / 2) * (1 - w / 432 / z); lay = Image.new('RGBA', (W, H)); lay.paste(c, (round(cx - cw / 2), round(cy - ch / 2 - my))); a = np.asarray(lay).astype(np.float32) / 255; al = a[..., 3:] * min(1, k * 1.6); return base * (1 - al) + a[..., :3] * al
def framed(pic, rects, dim, radius, stroke, inside=None, keep=.38, ink=.40):
    """the lit window: outside is darker and a touch soft, inside is the picture itself"""
    out = blur(pic, 2.2 * dim) if dim > .02 else pic; low = out * keep + INK * ink; out = out * (1 - dim) + low * dim; m = np.zeros((H, W), np.float32); st = m.copy(); sh = m.copy()
    for (cx, cy, w, h) in rects:
        d = rr(cx, cy, w, h, radius); m += np.clip(.5 - d, 0, 1); st += np.clip(1.6 - np.abs(d + .2), 0, 1); sh += np.exp(-np.maximum(d - 0, 0) / 34)
    m, st, sh = (v / len(rects) for v in (m, st, sh)); out = out * (1 - .55 * sh[..., None] * dim) + BLUE * (.16 * sh * dim)[..., None]
    return out * (1 - m[..., None]) + (pic if inside is None else inside) * m[..., None], st * stroke, m
def stroke(a, st): return a * (1 - st[..., None]) + np.array([1, 1, 1], np.float32) * st[..., None]
def slash(old, new, k0, k1, light=1.0):
    """a cut that leans like our mark, right to left; k0..k1 is the part of the move this frame covers"""
    pad = 130; a, b = (SMAX + pad - ease(k) * (SMAX + 2 * pad) for k in (k0, k1)); lo, hi = min(a, b), max(a, b) + 1; m = np.clip((SL - lo) / (hi - lo), 0, 1)[..., None]
    out = old * (1 - m) + new * m if new is not None else old; mid = (lo + hi) / 2; half = (hi - lo) / 2
    d = np.maximum(np.abs(SL - mid) - half, 0); g = (np.exp(-d / 5) * .55 + np.exp(-d / 46) * .30) * light * min(1, 34 / (half + 8))   # fast light is thin light
    return 1 - (1 - np.clip(out, 0, 1)) * (1 - np.clip(g[..., None] * (PALE * .7 + BLUE * .3), 0, 1))
def lens(a, g=.22):
    hot = a * np.clip((a.max(2, keepdims=True) - .86) / .14, 0, 1); s = blur(np.repeat(np.repeat(blur(hot[::4, ::4], 5), 4, 0), 4, 1)[:H, :W], 6); a = 1 - (1 - np.clip(a, 0, 1)) * (1 - np.clip(s * g, 0, 1)); u = (xx / W * 2 - 1) ** 2; v = (yy / H * 2 - 1) ** 2
    return a * (1 - .20 * np.clip((u * .9 + v * .7 - .55) / 1.05, 0, 1))[..., None]
def episode(f):
    """f may run below zero: the last two seconds of the loop lead into its first frame"""
    pic = img(f'{W_}/epi-{MODE}/{f + EPI0:03d}.png'); (ax, ay), (bx, by), (w, h) = EP['a'], EP['b'], EP['s']; cx0 = IN['c'][0]; rects = []; o = ease((f - 43) / 13); r = 20 * (1 - o)
    for q in range(14):
        t = f + (q - 6.5) / 14 * .6; x = cx0 + (ax - cx0) * ease((t + 38) / 20) if t < 0 else ax + (bx - ax) * ease((t - 15) / 19); s_ = ease((t + 38) / 20) if t < 0 else 1; y = IN['c'][1] + (ay - IN['c'][1]) * s_; ww = IN['s'][0] + (w - IN['s'][0]) * s_; hh = IN['s'][1] + (h - IN['s'][1]) * s_
        if o > 0: sx = (1000, 360, 400, 720) if WIDE else (540, 440, 360, 880); x, y, ww, hh = (p + (z - p) * o for p, z in zip((x, y, ww, hh), sx))
        rects.append((x, y, ww, hh))
    a, st, m = framed(pic, rects, 1 - o, max(r, .01), .92 * (1 - o)); x, y, ww, hh = rects[7]
    ka = min(1, (f + 17) / 5) * (1 - max(0, min(1, (f - 11) / 5))); kb = min(1, (f - 32) / 4) * (1 - max(0, min(1, (f - 45) / 5)))
    if ka > 0: a = caption('p04', 0, x, y, ww, hh, ka, a) if ka == 1 or f < 0 else a * (1 - ka) + caption('p04', 0, x, y, ww, hh, 1, a) * ka
    if kb > 0: a = caption('p05', 0, x, y, ww, hh, kb, a) if f < 45 else a * (1 - kb) + caption('p05', 0, x, y, ww, hh, 1, a) * kb
    return stroke(a, st)
def insert(i, f):
    """the wide set, dimmed and pushing in slowly, and our own upright clip of it, lit, in the middle"""
    c, key = CUTS[i]; (cx, cy), (w, h) = IN['c'], IN['s']; n = f - c; z = 1.02 + .05 * (n + 4) / 34; p = Image.open(f'{W_}/ins-{MODE}-{key}/000.png').convert('RGB'); p = p.transform((W, H), Image.AFFINE, (1 / z, 0, cx - cx / z, 0, 1 / z, cy - cy / z), Image.BICUBIC)
    pic = np.asarray(p).astype(np.float32) / 255; q = Image.open(f'{W_}/clips/{key}/{(FROM[key] + n) % 120:03d}.jpg').convert('RGB').resize((w, h), Image.LANCZOS); inn = pic.copy(); x, y = round(cx - w / 2), round(cy - h / 2); inn[y:y + h, x:x + w] = np.asarray(q).astype(np.float32) / 255
    return pic, framed(pic, [(cx, cy, w, h)], 1, 20, .92, inn, .60, .16)[0], inn
def wall(f):
    """a picture of the 3D take; its middle row keeps sliding after the camera has stopped (frame 194), so the clip is held in the window here"""
    a = img(f'{W_}/wall-{MODE}/{f:03d}.png'); d = max(0, f - 194) * .0052 * IN['s'][0] / .9; g = .42 * min(ease((f - 64) / 22), ease((199 - f) / 30)); a = a * (1 + g) / (1 + g * a)   # lifts the middle tones while the clips are far away
    if d <= 0: return a
    i, u = int(d), d - int(d); x = np.arange(W); return a[:, np.maximum(x - i, 0)] * (1 - u) + a[:, np.maximum(x - i - 1, 0)] * u
def frame(f):
    if f < WALL0: a = episode(f)
    elif f < CUTS[0][0]: a = wall(f)
    else:
        i = max(k for k, (c, _) in enumerate(CUTS) if f >= c); c, key = CUTS[i]; k = lambda d: ((f - c - d - .3) / WIPE, (f - c - d + .3) / WIPE)
        def full(j, g):   # outside and inside of the window, separately: the inside turns two frames later
            if j < 0: a = wall(min(g, WALL1)); return a, a
            if CUTS[j][1] is None: e = episode(g - N); return e, e
            _, o, ins = insert(j, g); return o, ins
        o1, i1 = full(i, f)
        if f - c <= WIPE + 3:
            o0, i0 = full(i - 1, f); a = slash(o0, o1, *k(0)); b = slash(i0, i1, *k(2.5), light=.6)
        else: a, b = o1, i1
        if key is not None or f - c <= WIPE + 3:
            (cx, cy), (w, h) = IN['c'], IN['s']; d = rr(cx, cy, w, h, 20); m = np.clip(.5 - d, 0, 1)[..., None]; a = a * (1 - m) + b * m; on = min(1, (f - c) / 4) if i == 0 else 1 - min(1, max(0, (f - c - 4) / 6)) if key is None else 1
            a = stroke(a, np.clip(1.6 - np.abs(d + .2), 0, 1) * .92 * on)
    if 50 <= f <= 74: a = slash(a, None, (f - 50 - .3) / 24, (f - 50 + .3) / 24, 1.25)     # the light that cuts the episode
    return lens(a)
def work(f):
    p = f'{W_}/out-{MODE}/{f:03d}.png'; Image.fromarray((np.clip(frame(f), 0, 1) * 255 + .5).astype(np.uint8)).save(p, compress_level=1); return f
def between():
    """From the point where the 3D camera only drifts, wall.py may render every second picture (EVERY=2); ffmpeg's motion estimation makes the rest."""
    D = f'{W_}/wall-{MODE}'; gone = [f for f in range(WALL0, WALL1 + 1) if not os.path.exists(f'{D}/{f:03d}.png')]
    if not gone: return
    a = gone[0] - 1; T = f'{W_}/_even-{MODE}'; subprocess.run(['rm', '-rf', T, T + 'o']); os.makedirs(T); os.makedirs(T + 'o')
    for k, f in enumerate(range(a, WALL1 + 1, 2)): os.symlink(os.path.abspath(f'{D}/{f:03d}.png'), f'{T}/{k:03d}.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '12', '-start_number', '0', '-i', f'{T}/%03d.png', '-vf', 'tpad=stop_mode=clone:stop=2,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:me=epzs:mb_size=8:search_param=48:vsbmc=1:scd=none', '-start_number', '0', f'{T}o/%03d.png'], check=True)
    for f in gone: os.replace(f'{T}o/{f - a:03d}.png', f'{D}/{f:03d}.png')
    json.dump(gone, open(f'{W_}/between-{MODE}.json', 'w')); print('in-between pictures', len(gone))
if __name__ == '__main__':
    if '--no-encode' not in sys.argv: between()
    os.makedirs(f'{W_}/out-{MODE}', exist_ok=True); r = range(N)
    if '--frames' in sys.argv: r = range(*[int(x) for x in sys.argv[sys.argv.index('--frames') + 1].split(':')])
    with Pool(int(os.environ.get("JOBS", "4"))) as p:
        for f in p.imap_unordered(work, r): pass
    print('frames', len(r))
    if '--no-encode' not in sys.argv:
        name = 'reel' if WIDE else 'reel-phone'; rate = ['-crf', os.environ.get('CRF', '22'), '-maxrate', '2600k' if WIDE else '1400k', '-bufsize', '5200k' if WIDE else '2800k']
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-start_number', '0', '-i', f'{W_}/out-{MODE}/%03d.png', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryslow', '-tune', 'animation', *rate, '-g', '48', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', '-movflags', '+faststart', f'{OUT}/{name}.mp4'], check=True)
        Image.open(f'{W_}/out-{MODE}/000.png').save(f'{OUT}/{name}.jpg', quality=86, optimize=True, progressive=True); print(name, os.path.getsize(f'{OUT}/{name}.mp4') // 1024, 'KB', os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')
