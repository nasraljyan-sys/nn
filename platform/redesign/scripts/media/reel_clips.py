"""Step 1 of the reel: every vertical clip as a 24 fps picture sequence with its burnt-in caption.
Takes the clean Blender frames (12 fps) that build.py used, fills in the in-between frames with
ffmpeg's motion estimation, then applies the same cuts, grades and captions as build.py.
usage: reel_clips.py <render dir> <caption dir (captions.cjs)> <out dir>   -> <out dir>/<key>/%03d.jpg (120 each)"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); R, CAP, OUT = sys.argv[1:4]; spec = json.load(open(f'{here}/clips.json')); N = 60
def run(a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-threads', '1', *a], check=True)
def smooth(d):
    o = f'{OUT}/_24/{d}'
    if os.path.isdir(o) and len(os.listdir(o)) >= 118: return
    os.makedirs(o, exist_ok=True); mode = 'blend' if d == 'football' else 'mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
    run(['-framerate', '12', '-start_number', '0', '-i', f'{R}/{d}/%03d.png', '-vf', f'tpad=stop_mode=clone:stop=2,minterpolate=fps=24:mi_mode={mode}', '-frames:v', '192' if d == 'wide' else '120', '-start_number', '0', f'{o}/%03d.png'])
def clip(kv):
    key, c = kv; s = c['src']; st = c.get('start', 0) * 2; o = f'{OUT}/{key}'; os.makedirs(o, exist_ok=True)
    need = s.split(':')[1:] if s.startswith('split') else ['wide'] if s in ('letterbox', 'pan') else [s]; args = []; f = []
    for i, x in enumerate(need): args += ['-stream_loop', '1', '-framerate', '24', '-start_number', '0', '-i', f'{OUT}/_24/{x}/%03d.png']; f.append(f'[{i}:v]trim=start_frame={st}:end_frame={st + 2 * N},setpts=PTS-STARTPTS,setsar=1[s{i}]')
    if s.startswith('split'): f.append('[s0]crop=432:380:0:90[u];[s1]crop=432:380:0:90[d];color=white:s=432x768:r=24[bg];[bg][u]overlay=0:0:shortest=1[m];[m][d]overlay=0:388[v]')
    elif s == 'letterbox': f.append('[s0]split[a][b];[a]scale=-2:768,crop=432:768,gblur=sigma=22,eq=brightness=-0.12[bg];[b]crop=640:480:107:0,scale=432:-2[fg];[bg][fg]overlay=0:(H-h)/2-20[v]')
    elif s == 'pan': f.append("[s0]scale=-2:768,crop=432:768:'260+min(1,max(0,(t-2)/1))*430':0[v]")
    else:
        z = c.get('zoom', 1); g = [f'scale={int(432 * z) // 2 * 2}:-2', 'crop=432:768:(iw-432)/2:(ih-768)*0.30'] if z != 1 else []
        if c.get('flip'): g.append('hflip')
        if c.get('grade'): g.append(c['grade'])
        f.append(f"[s0]{','.join(g) or 'null'}[v]")
    prev = 'v'; k = len(need)
    for i, cap in enumerate(c['captions']): args += ['-i', f'{CAP}/{key}-{i}.png']; f.append(f"[{prev}][{k + i}:v]overlay=0:0:enable='between(t,{cap['at']},{cap['to'] - 0.001})'[o{i}]"); prev = f'o{i}'
    run([*args, '-filter_complex', ';'.join(f), '-map', f'[{prev}]', '-frames:v', str(2 * N), '-start_number', '0', '-q:v', '2', f'{o}/%03d.jpg']); print('clip', key, len(os.listdir(o)), flush=True)
src = sorted({x for c in spec.values() for x in (c['src'].split(':')[1:] if c['src'].startswith('split') else ['wide'] if c['src'] in ('letterbox', 'pan') else [c['src']])})
with ThreadPoolExecutor(4) as p: list(p.map(smooth, src)); list(p.map(clip, spec.items()))
