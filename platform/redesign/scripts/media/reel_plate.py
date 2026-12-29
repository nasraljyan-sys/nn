"""The episode for the reel, 24 fps: one clean plate of the set, the moving middle laid back on it with a
soft edge, in-between frames from ffmpeg, and a slow push in. (The set and camera are still, so only the
hosts are rendered again for each picture.)
usage: reel_plate.py <wide|tall> <work dir>   reads plate-<m>/000.png and part-<m>/ (8 fps), writes epi-<m>/%03d.png"""
import os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter
M, W_ = sys.argv[1:3]; BOX = {'wide': (.26, .75, .14, .70), 'tall': (.04, .96, .28, .70)}[M]; N = 142; PUSH = .045
plate = Image.open(f'{W_}/plate-{M}/000.png').convert('RGB'); W, H = plate.size
def one(i):
    p = Image.open(f'{W_}/_part24-{M}/{i:03d}.png').convert('RGB'); x, y = round(BOX[0] * W), round((1 - BOX[3]) * H); m = Image.new('L', p.size, 0); e = 16; m.paste(255, (e, e, p.width - e, p.height - e)); m = m.filter(ImageFilter.GaussianBlur(e / 2.4))
    a = plate.copy(); a.paste(p, (x, y), m); z = 1 + PUSH * i / N; cx, cy = W / 2, H * .44
    a.transform((W, H), Image.AFFINE, (1 / z, 0, cx - cx / z, 0, 1 / z, cy - cy / z), Image.BICUBIC).save(f'{W_}/epi-{M}/{i:03d}.png', compress_level=1)
if __name__ == '__main__':
    os.makedirs(f'{W_}/_part24-{M}', exist_ok=True); os.makedirs(f'{W_}/epi-{M}', exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '8', '-start_number', '0', '-i', f'{W_}/part-{M}/%03d.png', '-vf', 'tpad=stop_mode=clone:stop=2,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1', '-frames:v', str(N), '-start_number', '0', f'{W_}/_part24-{M}/%03d.png'], check=True)
    n = len(os.listdir(f'{W_}/_part24-{M}'))
    with Pool(4) as p: p.map(one, range(n))
    print('episode', M, n)
