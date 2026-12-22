// usage: node rec.js <site> [probe]   -> records seq/<site>/%04d.jpg following scripts/<site>.js
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const site=process.argv[2]; const probe=process.argv[3]==='probe';
const sc=require('./scripts/'+site+'.js');
const W=1440,H=750,FPS=30;
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const easeIO=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
(async()=>{
  const b=await chromium.launch({args:sc.gl?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:[]});
  const ctx=await b.newContext({viewport:{width:W,height:H},timezoneId:'Asia/Tokyo',locale:'ja-JP',deviceScaleFactor:1});
  const p=await ctx.newPage();
  p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
  await p.addInitScript(fs.readFileSync('vt2.js','utf8'));
  await p.goto(sc.url,{waitUntil:'load'});
  await p.evaluate(()=>document.fonts.ready);
  const inject=async()=>{
  await p.addStyleTag({content:'html{scroll-behavior:auto!important}#__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;margin:0}#__rip{position:fixed;left:0;top:0;z-index:2147483646;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid rgba(255,255,255,.95);box-shadow:0 0 0 1px rgba(0,0,0,.35);opacity:0}'});
    await p.evaluate(()=>{const c=document.createElement('div');c.id='__cur';c.innerHTML='<svg width="26" height="26" viewBox="0 0 26 26"><path d="M4 2 L4 21 L9.2 16.4 L12.6 24 L16 22.5 L12.7 15 L19.5 15 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';document.documentElement.appendChild(c);const r=document.createElement('div');r.id='__rip';document.documentElement.appendChild(r);});
  };
  await inject();
  if(sc.setup) await sc.setup(p);
  for(let i=0;i<Math.round((sc.pre||0)*FPS);i++) await p.evaluate(dt=>__step(dt),1000/FPS);
  const out=path.join('seq',site); fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out,{recursive:true});
  // state
  let cur={x:W*0.62,y:H*0.6}, scrollY=0, rip=null;
  const active=[]; const tweens=[]; // {from,to,t0,dur,apply,ez}
  const api={
    p, W, H,
    y:()=>scrollY,
    scroll:(to,dur,ez)=>{ tweens.push({k:'s',from:null,to,dur,ez:ez||easeIO}); },
    move:(x,y,dur)=>{ tweens.push({k:'c',from:null,to:{x,y},dur}); },
    async at(sel,dx=0,dy=0){ const r=await p.locator(sel).first().boundingBox(); if(!r) throw new Error('no box '+sel); return {x:r.x+r.width/2+dx,y:r.y+r.height/2+dy,r}; },
    async moveTo(sel,dur,dx,dy){ const q=await api.at(sel,dx,dy); api.move(q.x,q.y,dur); },
    async click(){ rip={x:cur.x,y:cur.y,t:0}; await p.mouse.click(cur.x,cur.y); },
    async down(){ rip={x:cur.x,y:cur.y,t:0}; await p.mouse.down(); }, async up(){ await p.mouse.up(); },
    jump(y){ scrollY=y; for(let i=active.length-1;i>=0;i--) if(active[i].k==='s') active.splice(i,1); },
    async navClick(){ rip=null; await Promise.all([p.waitForNavigation({waitUntil:'load'}), p.mouse.click(cur.x,cur.y)]); await p.evaluate(()=>document.fonts.ready); await inject(); api.jump(0); for(let i=0;i<8;i++) await p.evaluate(dt=>__step(dt),1000/FPS); },
    async top(sel){ return await p.evaluate(s=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().top+scrollY:null},sel); },
  };
  const ev=sc.timeline(api); // array of [timeSec, async fn]
  ev.sort((a,b)=>a[0]-b[0]);
  const N=Math.round(sc.dur*FPS); let ei=0;
  for(let f=0;f<N;f++){
    const t=f/FPS;
    while(ei<ev.length&&ev[ei][0]<=t+1e-6){ const before=tweens.length; try{ await ev[ei][1](api); }catch(e){ console.log('EV FAIL t='+ev[ei][0],e.message.slice(0,120)); } for(const tw of tweens.splice(0)){ tw.t0=t; tw.from=tw.k==='s'?scrollY:{...cur}; for(let i=active.length-1;i>=0;i--) if(active[i].k===tw.k) active.splice(i,1); active.push(tw);} ei++; }
    for(let i=active.length-1;i>=0;i--){ const tw=active[i]; const u=Math.min(1,(t-tw.t0)/tw.dur); 
      if(tw.k==='s'){ scrollY=tw.from+(tw.to-tw.from)*tw.ez(u); }
      else { const e=ease(u); cur={x:tw.from.x+(tw.to.x-tw.from.x)*e,y:tw.from.y+(tw.to.y-tw.from.y)*e}; }
      if(u>=1) active.splice(i,1); }
    await p.mouse.move(cur.x,cur.y);
    if(!sc.noScroll) await p.evaluate(y=>window.scrollTo(0,y),scrollY);
    let rs=null; if(rip){ rip.t+=1/FPS; const u=rip.t/0.45; if(u>=1) rip=null; else rs={x:rip.x,y:rip.y,s:0.4+u*1.1,o:1-u}; }
    await p.evaluate(([c,rs])=>{const e=document.getElementById('__cur'); e.style.transform=`translate(${c.x-4}px,${c.y-2}px)`; const r=document.getElementById('__rip'); if(rs){r.style.transform=`translate(${rs.x}px,${rs.y}px) scale(${rs.s})`; r.style.opacity=rs.o;} else r.style.opacity=0;},[cur,rs]);
    await p.evaluate(dt=>__step(dt),1000/FPS);
    if(sc.settle) await p.waitForTimeout(sc.settle);
    if(!probe || f%15===0) await p.screenshot({path:path.join(out,String(probe?f/15+1:f+1).padStart(4,'0')+'.jpg'),type:'jpeg',quality:93});
    if(f%90===0) console.log(site,'frame',f,'/',N);
  }
  await b.close(); console.log(site,'rec done',N);
})();
