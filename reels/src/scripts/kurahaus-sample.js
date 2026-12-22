module.exports={
  url:'http://localhost:8765/SAMPLE-site/sites/kurahaus-sample/', dur:21,
  timeline:(a)=>[
    [0.3, a=>a.move(620,430,1.0)],
    [1.6, a=>a.scroll(3512+150,8.6,x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2)],
    [10.4, a=>a.moveTo('a.modelhouse-item__image >> nth=0',0.6)],
    [11.1, a=>a.navClick()],
    [11.7, a=>a.scroll(1700,4.4)],
    [11.8, a=>a.move(900,400,1.0)],
    [16.3, a=>a.moveTo('header a[href$="/reserve/"] >> nth=0',0.6)],
    [17.0, a=>a.navClick()],
    [17.6, a=>a.scroll(650,3.0)],
  ],
};
