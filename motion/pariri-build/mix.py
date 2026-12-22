"""BGMと効果音を動画に付ける（先に capture.js を実行）。 python mix.py
曲: "Let's Move" / Michael Ramir C.（Mixkit Stock Music Free License。曲ファイルはリポジトリに入れず、毎回ダウンロードする）"""
import json, pathlib, subprocess, tempfile
import numpy as np
H = pathlib.Path(__file__).parent; SR = 48000; E = json.loads((H / 'events.json').read_text()); rng = np.random.default_rng(4)
T = pathlib.Path(tempfile.mkdtemp()); N = int(E['dur'] * SR); t = np.arange(N) / SR
subprocess.run(['curl', '-fsSL', '-o', T / 'm.mp3', 'https://assets.mixkit.co/music/836/836.mp3'], check=True)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(16.025 - E['drop']), '-t', str(E['dur']), '-i', T / 'm.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
mus = np.frombuffer(raw, 'f4').reshape(-1, 2)[:N].astype(float); mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
db = np.interp(t, [0, E['drop'] - .7, E['drop'] - .05, E['dur']], [10, 10, 0, 0]); mus *= 10 ** (db / 20)[:, None]   # 前半は静かなので持ち上げる
fx = np.zeros((N, 2))
def put(at, w, g, pan=0):
    i = int(at * SR); w = w[:N - i]; fx[i:i + len(w)] += (w * g)[:, None] * [1 - max(0, pan), 1 + min(0, pan)]
def tone(f0, f1, d, k): x = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.exp(-x * k) * np.minimum(1, x * 900)
def band(d, a, b): n = int(d * SR); F = np.fft.rfft(rng.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR); F[(f < a) | (f > b)] = 0; w = np.fft.irfft(F, n); return w / abs(w).max()
PENTA = [523, 587, 659, 784, 880, 1047]
for i, a in enumerate(sorted(E['land'])): f = PENTA[i % 6]; put(a, tone(f * .8, f, .16, 26), .15, rng.uniform(-.5, .5)); put(a, band(.03, 900, 5000) * np.exp(-np.linspace(0, 6, int(.03 * SR))), .10)
for a in E['click']: put(a, band(.018, 1800, 8000) * np.exp(-np.linspace(0, 7, int(.018 * SR))), .28)
for a, b, n in E['type']:
    for k in range(min(n, 12)): put(a + (b - a) * k / min(n, 12), band(.012, 2500, 9000) * np.exp(-np.linspace(0, 7, int(.012 * SR))), .07, .3)
for a in E['sw']: d = .5; n = int(d * SR); put(a, band(d, 500, 5000) * np.sin(np.linspace(0, np.pi, n)) ** 2, .12)
for k in (0, .13): put(E['err'] + k, tone(311, 300, .11, 14), .16)
for k, f in enumerate((784, 1047)): put(E['fix'] + k * .07, tone(f, f, .35, 11), .16)
for k, f in enumerate((1047, 1319)): put(E['ok'] + k * .06, tone(f, f, .3, 12), .13)
for k in range(5): d = rng.uniform(.03, .07); n = int(d * SR); put(E['crunch'] + k * .04, band(d, 1500, 6500) * (1 - np.linspace(0, 1, n)) ** 2.2, .35)
mix = mus + fx; mix *= np.minimum(1, (E['dur'] - t) / .45)[:, None].clip(0); mix = np.tanh(mix * .95)
(T / 'x.raw').write_bytes(mix.astype('f4').tobytes())
inp = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', T / 'x.raw']
r = subprocess.run(['ffmpeg', '-hide_banner', *inp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
lufs = float(r.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0]); g = -14 - lufs; print('LUFS', lufs, '-> gain', round(g, 1))
for v in ('pariri-build', 'pariri-build-vertical'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', H / f'{v}.mp4', *inp, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', f'volume={g}dB,alimiter=limit=0.84:level=false', '-c:a', 'aac', '-b:a', '256k', '-ar', str(SR), '-movflags', '+faststart', H / f'{v}-bgm.mp4'], check=True)
