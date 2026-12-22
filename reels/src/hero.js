const { chromium } = require('playwright');
const sites=['yorukado','sakuhi-furisode','kurahaus-sample','suiu-matcha','izakaya-rokushoukai'];
(async()=>{
  const b=await chromium.launch();
  for(const s of sites){
    const p=await b.newPage({viewport:{width:1440,height:750},deviceScaleFactor:1.5});
    await p.goto(`http://localhost:8765/SAMPLE-site/sites/${s}/`,{waitUntil:'load',timeout:60000});
    await p.waitForTimeout(6000);
    await p.screenshot({path:`hero/${s}.jpg`,type:'jpeg',quality:92});
    await p.close(); console.log(s);
  }
  await b.close();
})();
