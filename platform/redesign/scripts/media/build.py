"""Cuts the rendered frames into the preview's placeholder clips.
usage: build.py <render dir> <work dir> <public/media dir> [key ...]"""
import json, os, subprocess, sys, wave, math, array, random
here = os.path.dirname(os.path.abspath(__file__))
R, W, OUT = sys.argv[1:4]; only = set(sys.argv[4:])
spec = json.load(open(f'{here}/clips.json')); FPS = 12; N = 60; DUR = N / FPS
os.makedirs(OUT, exist_ok=True); os.makedirs(W, exist_ok=True)

def music(path, seed):
    """A quiet, original loop: eight beats at 96 bpm fill exactly five seconds."""
    sr = 32000; n = int(sr * DUR); rnd = random.Random(seed); root = [220.0, 246.94, 196.0, 261.63, 174.61][seed % 5]
    chords = [(1, 1.2, 1.5), (0.8909, 1.1225, 1.3348)] if seed % 2 else [(1, 1.26, 1.4983), (1.3348, 1.6818, 2.0)]
    buf = [0.0] * n; beat = sr * 60 / 96
    for i in range(n):
        t = i / sr; ch = chords[0 if i < n / 2 else 1]; k = (i % (n // 2)) / (n // 2); env = min(1, k * 14) * min(1, (1 - k) * 10)
        s = sum(math.sin(2 * math.pi * root * r * t) + .35 * math.sin(2 * math.pi * root * r * 2.003 * t) for r in ch) * .05 * env * (.8 + .2 * math.sin(2 * math.pi * 3.2 * t))
        p = (i % beat) / sr; b = int(i // beat)
        if b % 2 == 0: s += .42 * math.sin(2 * math.pi * (48 * p + 3.4 * (1 - math.exp(-p * 26)))) * math.exp(-p * 9)
        q = ((i + beat / 2) % beat) / sr; s += .05 * (rnd.random() * 2 - 1) * math.exp(-q * 55)
        if b % 4 == 2: s += .10 * (rnd.random() * 2 - 1) * math.exp(-p * 22)
        buf[i] = s
    a = array.array('h', (int(max(-1, min(1, math.tanh(x * 1.2))) * 21000) for x in buf))
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.tobytes())

def frames(d): return len([x for x in os.listdir(f'{R}/{d}') if x.endswith('.png')]) if os.path.isdir(f'{R}/{d}') else 0
def inp(d, start): return ['-stream_loop', '1', '-framerate', str(FPS), '-start_number', '0', '-i', f'{R}/{d}/%03d.png'], f'trim=start_frame={start}:end_frame={start+N},setpts=PTS-STARTPTS'
def run(a): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True)

for n, (key, c) in enumerate(spec.items()):
    if only and key not in only: continue
    s = c['src']; st = c.get('start', 0); need = s.split(':')[1:] if s.startswith('split') else ['wide'] if s in ('letterbox', 'pan') else [s]
    if any(frames(x) < (96 if x == 'wide' else N) for x in need): print('waiting for', need, '->', key); continue
    args = []; f = []
    for i, x in enumerate(need): a, tr = inp(x, st); args += a; f.append(f'[{i}:v]{tr}[s{i}]')
    if s.startswith('split'): f.append('[s0]crop=432:380:0:90[u];[s1]crop=432:380:0:90[d];color=white:s=432x768:r=12[bg];[bg][u]overlay=0:0:shortest=1[m];[m][d]overlay=0:388[v]')
    elif s == 'letterbox': f.append('[s0]split[a][b];[a]scale=-2:768,crop=432:768,gblur=sigma=22,eq=brightness=-0.12[bg];[b]crop=640:480:107:0,scale=432:-2[fg];[bg][fg]overlay=0:(H-h)/2-20[v]')
    elif s == 'pan': f.append("[s0]scale=-2:768,crop=432:768:'260+min(1,max(0,(t-2)/1))*430':0[v]")
    else:
        z = c.get('zoom', 1); g = [f'scale={int(432*z)//2*2}:-2', 'crop=432:768:(iw-432)/2:(ih-768)*0.30'] if z != 1 else []
        if c.get('flip'): g.append('hflip')
        if c.get('grade'): g.append(c['grade'])
        f.append(f"[s0]{','.join(g) or 'null'}[v]")
    k = len(need); prev = 'v'
    for i, cap in enumerate(c['captions']):
        args += ['-i', f'{W}/cap/{key}-{i}.png']; f.append(f"[{prev}][{k+i}:v]overlay=0:0:enable='between(t,{cap['at']},{cap['to']-0.001})'[o{i}]"); prev = f'o{i}'
    wav = f'{W}/{key}.wav'
    if not os.path.exists(wav): music(wav, n)
    args += ['-i', wav]
    run([*args, '-filter_complex', ';'.join(f), '-map', f'[{prev}]', '-map', f"{k+len(c['captions'])}:a", '-t', str(DUR), '-r', str(FPS), '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '24', '-g', '24', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', f'{OUT}/{key}.mp4'])
    run(['-ss', '3.4', '-i', f'{OUT}/{key}.mp4', '-frames:v', '1', '-q:v', '4', f'{OUT}/{key}.jpg'])
    print('built', key, os.path.getsize(f'{OUT}/{key}.mp4') // 1024, 'KB', os.path.getsize(f'{OUT}/{key}.jpg') // 1024, 'KB')
if frames('wide') >= 96 and (not only or 'wide' in only):
    a = ['-framerate', '12', '-i', f'{R}/wide/%03d.png']
    run([*a, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '24', '-g', '24', '-movflags', '+faststart', f'{OUT}/wide.mp4'])
    run(['-i', f'{R}/wide/030.png', '-q:v', '4', f'{OUT}/wide.jpg'])
    run([*a, '-vf', "select='not(mod(n,12))',scale=160:90,tile=8x1", '-frames:v', '1', '-q:v', '4', f'{OUT}/strip.jpg'])
