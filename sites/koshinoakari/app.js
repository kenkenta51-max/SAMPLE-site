const $=s=>document.querySelector(s);
const rail=$('#rail'),detail=$('#detail'),panel=$('#panel'),hero=$('#hero');
const mobile=matchMedia('(max-width:700px)'), quiet=matchMedia('(prefers-reduced-motion:reduce)');
let selected=2,center=2;
const saved=new Set();
try{JSON.parse(localStorage.getItem('koshi-real-favorites')||'[]').forEach(i=>{if(wines[i])saved.add(i)})}catch{}
function refresh(){
 const active=saved.has(selected);
 $('#likes b').textContent=saved.size;
 $('#likes').setAttribute('aria-label','お気に入り '+saved.size+'件');
 $('#save').setAttribute('aria-pressed',active);
 $('#save span').textContent=active?'お気に入りから外す':'お気に入りに追加';
}
$('#save').onclick=()=>{
 if(saved.has(selected))saved.delete(selected);else saved.add(selected);
 try{localStorage.setItem('koshi-real-favorites',JSON.stringify([...saved]))}catch{}
 refresh();
};
const choice=$('#choice');
const selector=$('#selector');
const count=i=>'0'+(i+1)+'　/　05';
const bottles=wines.map(([name,,type,,,,price],i)=>{
 const button=document.createElement('button');
 button.className='sake';
 button.innerHTML='<span class="display"><img draggable="false" alt="" src="'+i+'.webp"></span>';
 button.onclick=()=>i===center?show(i):move(i);
 rail.append(button);
 const tab=document.createElement('button');
 const compact=['立山','幻の瀧','雨晴','三笑楽','銀盤'];
 tab.innerHTML='<span class="short">'+compact[i]+'</span><span class="full">'+name+'</span><small>'+type+'　'+yen(price)+'</small>';
 tab.setAttribute('aria-label',name+' '+type+' '+yen(price));
 tab.onclick=()=>i===center?show(i):move(i);
 selector.append(tab);
 return button;
});
function move(index,smooth=true){
 const previous=center;
 center=index;
 bottles.forEach((button,i)=>{
  const position=(i-center+7)%5-2;
  const offstage=Math.abs(position)>1;
  button.dataset.position=position;
  button.inert=offstage;
  button.classList.toggle('lit',position===0);
  button.setAttribute('aria-label',wines[i][0]+(position?'を中央へ':'の詳細を見る'));
  selector.children[i].setAttribute('aria-pressed',i===center);
 });
 selector.style.setProperty('--index',center);
 const [name,,type,,,,price]=wines[index];
 choice.innerHTML='<span>'+name+'</span>　'+type+'　'+yen(price)+'　<span>詳細へ ›</span>';
 if(smooth && previous!==center && !quiet.matches){
  choice.getAnimations().forEach(a=>a.cancel());
  choice.animate([{opacity:0,filter:'blur(7px)',transform:'translateY(8px)'},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:480,easing:'ease-out'});
 }
}
choice.onclick=()=>show(center);
let drag;
rail.onpointerdown=e=>{drag=[e.clientX,e.clientY]};
rail.onpointercancel=()=>drag=null;
rail.onpointerup=e=>{
 if(!drag)return;
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
 drag=null;
 if(Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)){
  if(rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId);
  rail.addEventListener('click',event=>event.stopPropagation(),{once:true,capture:true,signal:AbortSignal.timeout(360)});
  step(dx<0?1:-1);
 }
};
for(let i=0;i<46;i++){
 const dot=document.createElement('i');
 dot.style.left=Math.random()*106+'%';
 dot.style.animationDelay=-Math.random()*16+'s';
 dot.style.animationDuration=8+Math.random()*9+'s';
 $('.flurries').append(dot);
}
window.addEventListener('resize',()=>{
 if(animations.length)finishZoom();
});
move(2,false);
refresh();
function show(i){
 if(closing) return;
 if(panel.open)panel.close();
 selected=i;
 const [name,en,type,note,taste,food,price]=wines[i];
 $('#name').innerHTML=name+'<i>'+en+'</i>';
 $('#category').textContent=wines[i][7]+'　'+type;
 $('#note').textContent=note;
 $('dl').innerHTML='<dt>味わい</dt><dd>'+taste+'</dd><dt>合う料理</dt><dd>'+food+'</dd>';
 $('#price').textContent='720 ml　 /　'+yen(price)+'（税込）';
 $('#detail output').textContent=count(i);
 document.querySelector('#source').href=wines[i][8];
 hero.src=i+'.webp';
 refresh();
 if(detail.open){
  finishZoom();
  detail.scrollTop=0;
  if(!quiet.matches){
   stage.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320});
  }
  return;
 }
 detail.showModal();
 detail.scrollTop=0;
 zoom(false);
}

const room=$('main');
const stage=$('.spread .display');
let animations=[];
let closing=false;

function finishZoom(){
 for(const animation of animations) animation.cancel();
 animations=[];
 room.classList.remove('zooming');
 if(closing){
  detail.close();
  closing=false;
  bottles[selected].focus({preventScroll:true});

 }
}

function zoom(back){
 closing=back;


 room.classList.add('zooming');
 move(selected,false);

 if(quiet.matches){
  finishZoom();
  return;
 }
 const source=bottles[selected].querySelector('.display').getBoundingClientRect();
 const target=stage.getBoundingClientRect();
 const bounds=room.getBoundingClientRect();
 const x=source.left+source.width/2;
 const y=source.top+source.height/2;
 const dx=target.left+target.width/2-x;
 const dy=target.top+target.height/2-y;
 const scale=target.height/source.height;
 room.style.transformOrigin=(x-bounds.x)+'px '+(y-bounds.y)+'px';
 const duration=back ? 740 : 910;
 function animate(node,frames){
  animations.push(node.animate(frames,{duration,fill:'both',direction:back?'reverse':'normal'}));
 }
 // The two layers share one focal point and easing until the mountains cover the shelf.
 const ease='cubic-bezier(.45,0,.18,1)';
 const lead=.09;
 function travel(start,end){
  return [{transform:start,offset:0,easing:'ease-out'},
          {transform:start,offset:lead,easing:ease},
          {transform:end,offset:.87},{transform:end}];
 }
 animate(room,travel('translate(0px,0px) scale(1)',
  'translate('+dx+'px,'+dy+'px) scale('+scale+')'));
 animate(stage,travel('translate('+(-dx)+'px,'+(-dy)+'px) scale('+(1/scale)+')',
  'translate(0px,0px) scale(1)'));
 animate($('.snow'),[{opacity:0},{opacity:0,offset:.36},{opacity:1,offset:.84},{opacity:1}]);
 for(const node of detail.querySelectorAll('article,.pager,.close')){
  animate(node,[{opacity:0},{opacity:0,offset:.63},{opacity:1}]);
 }
 animations[0].onfinish=finishZoom;
}

function returnToShelf(){
 if(closing) return;
 if(animations.length){
  closing=true;
  for(const animation of animations) animation.reverse();
  return;
 }
 stage.getAnimations().forEach(animation=>animation.cancel());
 zoom(true);
}
detail.oncancel=event=>{
 event.preventDefault();
 returnToShelf();
};
detail.querySelector('.close').onclick=returnToShelf;
detail.onclick=event=>{
 if(event.target===detail || event.target.matches('.spread')) returnToShelf();
};
panel.querySelector('.close').onclick=()=>panel.close();
panel.onclick=event=>{if(event.target===panel) panel.close()};
function step(d){
 if(detail.open)show((selected+d+5)%5);
 else move((center+d+5)%5);
}
document.querySelectorAll('.pager').forEach(p=>{p.firstElementChild.onclick=()=>step(-1);p.lastElementChild.onclick=()=>step(1)});
document.addEventListener('keydown',e=>{
 if(panel.open||(!detail.open && (room.offsetHeight===0 || window.scrollY>innerHeight*.6)))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
});
$('#about').onclick=()=>{
 $('#title').textContent='越ノ灯について';
 $('#content').innerHTML='<p>越ノ灯（こしのあかり）は、富山の地酒を紹介する専門店です。</p><p>富山の四つの蔵から。今夜の食卓を思い浮かべながら、棚の一本を選んでみてください。</p><p>架空のお店のデモです。銘柄は実在します。商品画像は生成イメージで、価格・包装・配送条件はデモ用です。</p>';
 panel.showModal();
};
$('#likes').onclick=()=>{
 $('#title').textContent='お気に入り';
 const list=$('#content');
 list.innerHTML=saved.size?'':'<p>まだお気に入りはありません。棚から一本選び、ハートを押して保存できます。</p>';
 saved.forEach(i=>{
  const row=document.createElement('button');
  row.className='row';
  row.innerHTML='<img src="'+i+'.webp" alt="">'+wines[i][0]+'　'+wines[i][2]+'<svg><use href="#arrow"/></svg>';
  row.onclick=()=>show(i);
  list.append(row);
 });
 panel.showModal();
};
for(let i=0;i<85;i++){
 const flake=document.createElement('i');
 flake.style.cssText='left:'+Math.random()*110+'%;opacity:'+Math.random()*.8+';animation-duration:'+(6+Math.random()*10)+'s;animation-delay:-'+Math.random()*17+'s';
 $('.snow').append(flake);
}





