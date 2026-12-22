// usage: node capture.js <site> [still t1,t2,...]
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const cfgs=require('./configs.js'); const site=process.argv[2]; const stills=process.argv[3];
(async()=>{
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  p.on('pageerror',e=>console.log('PAGEERR',e.message)); 
  await p.goto('http://localhost:8766/comp.html',{waitUntil:'networkidle'});
  const dur=await p.evaluate(c=>init(c),cfgs[site]);
  if(stills){
    for(const t of stills.split(',')){ await p.evaluate(t=>render(t),+t); await p.screenshot({path:`out/${site}_t${t}.jpg`,type:'jpeg',quality:88}); }
  } else {
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',`out/${site}.mp4`],{stdio:['pipe','inherit','inherit']});
    const n=Math.round(dur*30);
    for(let i=0;i<n;i++){ await p.evaluate(t=>render(t),i/30); const buf=await p.screenshot({type:'jpeg',quality:95}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); }
    ff.stdin.end(); await new Promise(r=>ff.on('close',r)); console.log(site,'done',n);
  }
  await b.close();
})();
