module.exports={
  url:'http://localhost:8765/SAMPLE-site/sites/yorukado/', dur:25.5, pre:1.6,
  timeline:(a)=>[
    [0.1, a=>a.move(900,470,1.2)],
    [2.0, a=>a.scroll(1290,3.4)],                 // door opens, walk in
    [5.6, async a=>a.scroll((await a.top('#roastRange'))-430,1.5)],   // roasting
    [7.2, async a=>{ const q=await a.at('#roastRange'); a.move(q.r.x+q.r.width*0.82,q.y,0.5); }],
    [7.8, a=>a.down()],
    [7.85, async a=>{ const q=await a.at('#roastRange'); a.move(q.r.x+q.r.width*0.15,q.y,1.6); }],
    [9.6, a=>a.up()],
    [9.8, a=>a.scroll(4893+1700,3.2,x=>x)],      // a cup, 4 steps
    [10.0, a=>a.move(1150,520,1.0)],
    [13.1, a=>a.scroll(7374+560,1.2)],            // menu
    [14.4, a=>a.moveTo('li[data-id="blend"] button',0.6)],
    [15.1, a=>a.click()],
    [15.4, a=>a.moveTo('li[data-id="purin"] button',0.7)],
    [16.2, a=>a.click()],
    [17.1, a=>a.moveTo('#slipPay',0.7)],
    [17.9, a=>a.click()],
    [20.0, a=>a.moveTo('#receiptClose',0.5)],
    [20.6, a=>a.click()],
    [20.8, a=>a.scroll(10323+260,1.5)],           // record player
    [22.4, a=>a.moveTo('#ttDisc',0.6)],
    [23.1, a=>a.click()],
  ],
};
