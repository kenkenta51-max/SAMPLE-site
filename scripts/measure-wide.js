const { chromium } = require('playwright');
const sites = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  for (const W of [1920, 2560]) {
  const p = await b.newPage({ viewport: { width: W, height: 1080 } });
  for (const s of sites) {
    const path = s === 'ami-hair-atelier' ? 'sites/ami-hair-atelier/dist/' : `sites/${s}/`;
    await p.goto(`http://localhost:${process.env.PORT||18431}/${path}`, { waitUntil: 'load' });
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const W = innerWidth;
      const secs = [...document.querySelectorAll('body > section, main > section, body > header, body > footer, main > *, section')].filter((e,i,a)=>a.indexOf(e)===i && !a.some(o=>o!==e && o.contains(e) && o.tagName==='SECTION' && e.tagName==='SECTION'));
      return secs.map(sec => {
        let l = W, rr = 0;
        sec.querySelectorAll('h1,h2,h3,p,li,img,picture,figure,a,button,dl,table,canvas,svg,video').forEach(el => {
          const b = el.getBoundingClientRect();
          if (b.width < 4 || b.height < 4) return;
          const cs = getComputedStyle(el); if (cs.visibility==='hidden'||cs.opacity==='0') return;
          if (b.width >= W*0.98) return; // full-bleed bg
          l = Math.min(l, Math.max(0,b.left)); rr = Math.max(rr, Math.min(W,b.right));
        });
        const h = sec.getBoundingClientRect().height;
        return { id: (sec.id || sec.className || sec.tagName).toString().slice(0,28), h: Math.round(h), content: rr>l ? Math.round(rr-l) : 0, pct: rr>l ? Math.round((rr-l)/W*100) : 0 };
      }).filter(x => x.h > 200);
    });
    const avg = Math.round(r.reduce((a,x)=>a+x.pct*x.h,0)/Math.max(1,r.reduce((a,x)=>a+x.h,0)));
    console.log(`${W} ${s.padEnd(22)} avgContent%=${avg}  ` + r.map(x=>`${x.id}:${x.pct}`).join(' | '));
  }
  await p.close();
  }
  await b.close();
})();
