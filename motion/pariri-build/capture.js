// 1コマずつ撮って動画にする： node capture.js index（横長）／ node capture.js vertical（縦長） [確認する秒,秒,... 出力先]
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const FPS = 30, W = 4, name = process.argv[2] || 'index', vert = name === 'vertical', only = process.argv[3] && process.argv[3].split(',').map(Number);
(async () => {
  const dir = process.argv[4] || fs.mkdtempSync(path.join(os.tmpdir(), 'cap-'));
  const b = await chromium.launch(), errs = [];
  const open = async () => { const p = await b.newPage({ viewport: vert ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + path.join(__dirname, name + '.html') + '?capture'); await p.waitForFunction('window.READY', null, { timeout: 20000 }).catch(() => { throw new Error(errs.join() || 'not ready') }); return p; };
  const pages = await Promise.all(Array.from({ length: only ? 1 : W }, open));
  if (!only) fs.writeFileSync(path.join(__dirname, 'events.json'), JSON.stringify(await pages[0].evaluate('EV')));
  const n = only ? only.length : Math.round(await pages[0].evaluate('DUR') * FPS); let i = 0;
  await Promise.all(pages.map(async p => { while (i < n) { const f = i++; await p.evaluate(t => new Promise(r => { render(t); requestAnimationFrame(() => r()) }), only ? only[f] : f / FPS); await p.screenshot({ path: path.join(dir, String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 95 }); } }));
  await b.close(); if (errs.length) console.log('ERR', errs);
  if (!only) execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(__dirname, vert ? 'pariri-build-vertical.mp4' : 'pariri-build.mp4')], { stdio: 'inherit' });
  console.log(n, 'frames', dir);
})();
