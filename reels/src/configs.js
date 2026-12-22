// one continuous recording of the real site per video (frames in seq/<site>/)
const BASE='kenkenta51-max.github.io/SAMPLE-site/sites/';
const mk=(site,tab,frames,accent,spill,dir)=>({single:true,tab,url:BASE+site+'/',brand:'',brandEn:'',back:'',accent,spill,pins:[],
  title:{kick:'',text:'',font:'"Noto Sans JP"',grad:'linear-gradient(#fff,#fff)'},
  scenes:[{hero:true,seq:{dir:'seq/'+(dir||site)+'/',count:frames,w:1440,h:750,start:1},len:frames/30,kb:{z0:1,z1:1}}]});
module.exports={
 'yorukado':mk('yorukado','喫茶 夜角 — 夜に立ち寄る、角の喫茶店',765,'#c9a36a','#a8703a'),
 'sakuhi-furisode':mk('sakuhi-furisode','振袖 咲日 — SAKUHI FURISODE ATELIER',675,'#d9566a','#d8b79a'),
 'kurahaus-sample':mk('kurahaus-sample','KURAHAUS｜百年、育つ家。',630,'#c8a070','#c79a62'),
 'suiu-matcha':mk('suiu-matcha','翠雨 SUIU｜抹茶菓子',720,'#9fbf3a','#6f8f3a'),
 'izakaya-rokushoukai':mk('izakaya-rokushoukai','居酒屋 緑青海｜〆のとんこつラーメン',720,'#d8472f','#c2532a'),
 'tsumugi-terrace':mk('tsumugi-terrace','つむぎテラス｜3Dフロアガイド',540,'#f2c46d','#6a5a3a','tsu'),
};
