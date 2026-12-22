const lin=x=>x, io=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
module.exports={
  url:'http://localhost:8765/SAMPLE-site/sites/suiu-matcha/', dur:24, pre:0.4,
  timeline:(a)=>[
    [0.1, a=>a.move(1050,560,0.5)],
    [2.6, a=>a.move(540,330,0.9)],
    [3.6, a=>a.move(930,390,1.2)],
    [4.9, a=>a.move(700,330,0.8)],
    [5.8, a=>a.click()],
    [6.6, a=>a.scroll(2400,6.0,io)],
    [6.8, a=>a.move(1180,600,1.0)],
    [12.8, a=>a.scroll(4282,1.2)],
    [14.0, a=>a.scroll(8026-750,5.4,io)],
    [19.5, a=>a.scroll(8026+250,1.5)],
    [21.2, a=>a.scroll(11005+100,2.0)],
  ],
};
