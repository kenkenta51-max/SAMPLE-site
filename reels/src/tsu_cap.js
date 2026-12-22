const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1440,height:750}});
  p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,150))});
  await p.addInitScript(fs.readFileSync('vt.js','utf8'));
  await p.goto('http://localhost:8765/SAMPLE-site/sites/tsumugi-terrace/',{waitUntil:'load'});
  for(let i=0;i<70;i++){await p.evaluate(()=>__step(33.33)); await new Promise(r=>setTimeout(r,100));}
  const ev={ 78:'button.pill.solid[data-view="floor"]', 160:'button[data-floor="0"]', 235:'nav button[data-view="roof"], button[data-view="roof"]', 320:'button[data-view="street"]', 400:'button[data-view="parking"]:not(.pill)', 475:'a.brand' };
  for(let f=1;f<=540;f++){
    if(ev[f]){ try{ await p.locator(ev[f]).first().click({timeout:3000}); }catch(e){ console.log('click fail',f,e.message.slice(0,80)); } }
    await p.evaluate(()=>__step(1000/30));
    await p.screenshot({path:`seq/tsu/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:93});
    if(f%60===0)console.log('frame',f);
  }
  await b.close(); console.log('tsu done');
})();
