const BASE='kenkenta51-max.github.io/SAMPLE-site/sites/';
const capTop='世界観で見せる<br>ホームページ';
const mk=(o)=>({dur:18,capTop,pins:[],...o});
const P=(a,b,c)=>[{x:250,y:430,label:a},{x:650,y:330,label:b},{x:1040,y:450,label:c}];
const scenes=(hero,hub,rooms)=>[
  {hero:true,img:hero,len:2.8,kb:{z0:1,z1:1.035}},
  {hub:true,...hub,len:3.0,no:'01 / 04'},
  {...rooms[0],len:2.8,no:'02 / 04'},
  {...rooms[1],len:2.8,no:'03 / 04'},
  {...rooms[2],len:2.8,no:'04 / 04'},
  {hub:true,...hub,len:1.8,no:'01 / 04',kb:{...(hub.kb||{}),z0:(hub.kb?.z1??1.16),z1:(hub.kb?.z0??1.04),x0:hub.kb?.x1,x1:hub.kb?.x0,y0:hub.kb?.y1,y1:hub.kb?.y0}},
  {hero:true,img:hero,len:2.0,kb:{z0:1.035,z1:1}},
];
module.exports={
 'tsumugi-terrace':mk({single:true,tab:'つむぎテラス｜3Dフロアガイド',url:BASE+'tsumugi-terrace/',brand:'',brandEn:'',accent:'#f2c46d',back:'',spill:'#6a5a3a',
   capEnd:['つむぎテラス','3Dで歩けるフロアガイド','制作サンプル（デモ）'],
   scenes:[{hero:true,seq:{dir:'seq/tsu/',count:540,w:1440,h:750,start:1},len:18,kb:{z0:1,z1:1}}]}),
 'yorukado':mk({tab:'喫茶 夜角 — 夜に立ち寄る、角の喫茶店',url:BASE+'yorukado/',brand:'喫茶 夜角',brandEn:'KISSA YORUKADO',accent:'#c9a36a',back:'店内へ戻る',spill:'#a8703a',
   capEnd:['喫茶 夜角','夜に立ち寄る、角の喫茶店','制作サンプル（デモ）'],pins:P('カウンター','焙煎','窓辺の席'),
   scenes:scenes('hero/yorukado.jpg',{img:'sites/yorukado/assets/img/window.webp',label:'店内',labelEn:'THE ROOM',kb:{z0:1.0,z1:1.1,y0:.62,y1:.5}},[
    {img:'sites/yorukado/assets/img/counter.webp',label:'カウンター',labelEn:'COUNTER',kb:{z0:1.0,z1:1.08,y0:.36,y1:.6}},
    {seq:{dir:'seq/roaster/',count:214,w:1280,h:720,start:20},label:'焙煎',labelEn:'ROASTING',kb:{z0:1.02,z1:1.1}},
    {img:'sites/yorukado/assets/img/table.webp',label:'窓辺の席',labelEn:'WINDOW SEAT',kb:{z0:1.0,z1:1.1,y0:.5,y1:.66}}])}),
 'sakuhi-furisode':mk({tab:'振袖 咲日 — SAKUHI FURISODE ATELIER',url:BASE+'sakuhi-furisode/',brand:'振袖 咲日',brandEn:'SAKUHI FURISODE ATELIER',accent:'#d9566a',back:'アトリエへ戻る',spill:'#d8b79a',
   capEnd:['振袖 咲日','わたしの、咲く日。','制作サンプル（デモ）'],pins:P('振袖をえらぶ','撮影スタジオ','思い出'),
   scenes:scenes('hero/sakuhi-furisode.jpg',{img:'hero/a5.webp',label:'アトリエ',labelEn:'ATELIER',kb:{z0:1.02,z1:1.14,x0:.42,x1:.56}},[
    {img:'hero/a0.webp',label:'振袖をえらぶ',labelEn:'COLLECTION',kb:{z0:1.02,z1:1.14,x0:.6,x1:.66,y0:.4,y1:.42}},
    {img:'hero/a7.webp',label:'撮影スタジオ',labelEn:'PHOTO STUDIO',kb:{z0:1.02,z1:1.12,y0:.4,y1:.4}},
    {img:'hero/a6.webp',label:'思い出',labelEn:'MEMORIES',kb:{z0:1.0,z1:1.06,y0:.25,y1:.7}}])}),
 'kurahaus-sample':mk({tab:'KURAHAUS｜百年、育つ家。',url:BASE+'kurahaus-sample/',brand:'KURAHAUS',brandEn:'MODEL HOUSE TOUR',accent:'#c8a070',back:'リビングへ戻る',spill:'#c79a62',font:'Inter',
   capEnd:['KURAHAUS','百年、育つ家。','制作サンプル（デモ）'],pins:P('ダイニング','中庭','ヌック'),
   scenes:scenes('hero/kurahaus-sample.jpg',{img:'sites/kurahaus-sample/assets/images/concept-hero.webp',label:'リビング',labelEn:'LIVING',kb:{z0:1.02,z1:1.16,x0:.45,x1:.55}},[
    {img:'sites/kurahaus-sample/assets/images/nakaniwa-dining.webp',label:'ダイニング',labelEn:'DINING',kb:{z0:1.02,z1:1.14,y0:.55,y1:.5}},
    {img:'sites/kurahaus-sample/assets/images/concept-garden.webp',label:'中庭',labelEn:'COURTYARD',kb:{z0:1.02,z1:1.16,x0:.4,x1:.55,y0:.55,y1:.5}},
    {img:'sites/kurahaus-sample/assets/images/nakaniwa-nook.webp',label:'ヌック',labelEn:'NOOK',kb:{z0:1.02,z1:1.14,y0:.55,y1:.5}}])}),
 'suiu-matcha':mk({tab:'翠雨 SUIU｜抹茶菓子',url:BASE+'suiu-matcha/',brand:'翠雨',brandEn:'SUIU MATCHA',accent:'#9fbf3a',back:'茶寮へ戻る',spill:'#6f8f3a',
   capEnd:['翠雨 SUIU','抹茶菓子ブランド','制作サンプル（デモ）'],pins:P('茶畑','石臼','点てる'),
   scenes:scenes('hero/suiu-matcha.jpg',{img:'sites/suiu-matcha/assets/img/saryo.webp',label:'茶寮',labelEn:'SARYO',kb:{z0:1.02,z1:1.16,x0:.45,x1:.56}},[
    {img:'sites/suiu-matcha/assets/img/field.webp',label:'茶畑',labelEn:'TEA FIELD',kb:{z0:1.04,z1:1.14,x0:.4,x1:.6}},
    {img:'sites/suiu-matcha/assets/img/mill.webp',label:'石臼',labelEn:'STONE MILL',kb:{z0:1.0,z1:1.05,y0:.25,y1:.6}},
    {img:'sites/suiu-matcha/assets/img/whisk.webp',label:'点てる',labelEn:'WHISK',kb:{z0:1.0,z1:1.05,y0:.3,y1:.62}}])}),
 'izakaya-rokushoukai':mk({tab:'居酒屋 緑青海｜〆のとんこつラーメン',url:BASE+'izakaya-rokushoukai/',brand:'居酒屋 緑青海',brandEn:'IZAKAYA ROKUSHOUKAI',accent:'#d8472f',back:'店内へ戻る',spill:'#c2532a',
   capEnd:['居酒屋 緑青海','飲んだあとの、本気の一杯。','制作サンプル（デモ）'],pins:P('厨房','半個室','乾杯'),
   scenes:scenes('hero/izakaya-rokushoukai.jpg',{img:'sites/izakaya-rokushoukai/assets/img/interior-wide.webp',label:'店内',labelEn:'INSIDE',kb:{z0:1.02,z1:1.16,x0:.45,x1:.58}},[
    {img:'sites/izakaya-rokushoukai/assets/img/kitchen-pot.webp',label:'厨房',labelEn:'KITCHEN',kb:{z0:1.02,z1:1.14,x0:.55,x1:.6}},
    {img:'sites/izakaya-rokushoukai/assets/img/room.webp',label:'半個室',labelEn:'PRIVATE ROOM',kb:{z0:1.02,z1:1.14}},
    {img:'sites/izakaya-rokushoukai/assets/img/kanpai.webp',label:'乾杯',labelEn:'KANPAI',kb:{z0:1.02,z1:1.12}}])}),
};
