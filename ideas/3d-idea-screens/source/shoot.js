const { chromium } = require('playwright');
const path = require('path');
require('fs').mkdirSync(path.join(__dirname, 'raw'), { recursive: true });
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['01','02','03','04','05','06','07','08','09'];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  for (const id of ids) {
    const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
    const errs = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + path.join(__dirname, 'scenes.html') + '?s=' + id);
    try { await p.waitForFunction('window.__ready===true', null, { timeout: 120000 }); } catch (e) { errs.push('timeout'); }
    await p.waitForTimeout(300);
    await p.locator('#stage').screenshot({ path: path.join(__dirname, 'raw', id + '.png') });
    console.log(id, errs.length ? errs.join(' | ').slice(0, 400) : 'ok');
    await p.close();
  }
  await b.close();
})();
