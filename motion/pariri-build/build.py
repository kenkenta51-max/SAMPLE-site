"""src.html に画像とフォントを埋め込み、1ファイルで動く index.html（横長）と vertical.html（縦長）を作る。"""
import base64, json, re, subprocess, pathlib, urllib.parse
H = pathlib.Path(__file__).parent
AS = H / '../../sites/pariri/assets'
src = (H / 'src.html').read_text('utf-8')
b64 = lambda b: base64.b64encode(b).decode()
assets = {p.stem: 'data:image/webp;base64,' + b64(p.read_bytes()) for p in sorted(AS.glob('*.webp')) if not p.stem.startswith('scene')}
chars = ''.join(sorted(set(re.sub(r'\s', '', src)) | set(map(chr, range(33, 127)))))
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36'
get = lambda u: subprocess.run(['curl', '-fsSL', '-m', '40', '-A', UA, u], check=True, capture_output=True).stdout
css = ''
for name, fam, ws in [('Dela', 'Dela Gothic One', [400]), ('Antique', 'Zen Antique', [400]), ('Kaku', 'Zen Kaku Gothic New', [500, 700, 900])]:
    for w in ws:
        q = 'family=' + urllib.parse.quote(fam) + (f':wght@{w}' if len(ws) > 1 else '') + '&text=' + urllib.parse.quote(chars)
        c = get('https://fonts.googleapis.com/css2?' + q).decode()
        for u in re.findall(r'url\((https:[^)]+)\)', c):
            css += f"@font-face{{font-family:{name};font-weight:{w};src:url(data:font/woff2;base64,{b64(get(u))})}}\n"
out = src.replace('/*FONTS*/', css).replace('/*ASSETS*/{}', json.dumps(assets))
(H / 'index.html').write_text(out, 'utf-8')                                          # 横長 1920x1080
(H / 'vertical.html').write_text(out.replace('/*VERTICAL*/false', 'true'), 'utf-8')  # 縦長 1080x1920
print(len(out) // 1024, 'KB')
