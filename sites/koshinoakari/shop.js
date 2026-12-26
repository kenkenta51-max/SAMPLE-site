const order=$('#order');
const home=$('#home');
const cartKey='koshi-basket-v1';
let basket=items.map(()=>0);
try{
 const stored=JSON.parse(localStorage.getItem(cartKey));
 if(Array.isArray(stored)) basket=basket.map((_,i)=>Number.isInteger(stored[i]) && stored[i]>0?Math.min(99,stored[i]):0);
}catch{}
let gift='',signature='',wrap=false;
const formatDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dates=[];
for(let i=4;i<=30;i++){
 const date=new Date();
 date.setDate(date.getDate()+i);
 const day=formatDate(date);
 if(!['12-31','01-01','01-02','01-03'].includes(day.slice(5))) dates.push(day);
}
function saveCart(){
 document.body.classList.toggle('filled',basket.some(Boolean));
 try{localStorage.setItem(cartKey,JSON.stringify(basket))}catch{}
 document.querySelectorAll('.qty').forEach(node=>node.textContent=basket.reduce((a,b)=>a+b,0));
}
saveCart();
function addItem(i){
 completed=false;
 if(detail.open){finishZoom();detail.close()}
 basket[i]=Math.min(99,basket[i]+1);
 saveCart();
 location.hash='cart';
}
$('#add').onclick=()=>addItem(selected);
items.forEach(({name,ids,price,text},i)=>{
 const card=document.createElement('div');
 if(text){
  card.innerHTML=pack(ids)+'<h3>'+name+'</h3><p>'+text+'</p><div>'+ids.map(j=>wines[j][0]).join(' ＋ ')+'</div><button class="buy">'+yen(price)+'　カートに入れる</button>';
  card.querySelector('button').onclick=()=>addItem(i);
  $('#pairs').append(card);
 }else{
  card.innerHTML='<button>'+pack(ids)+'<span>'+wines[i][7]+'<strong>'+name+'</strong>'+wines[i][4]+'　／　'+wines[i][5]+'</span><span>'+yen(price)+'　›</span></button>';
  card.querySelector('button').onclick=()=>{
   window.scrollTo({top:0,behavior:'instant'});
   move(i,false);
   show(i);
  };
  $('#singles').append(card);
 }
});
function summary(edit){
 let subtotal=0,boxes=0,rows='';
 basket.forEach((n,i)=>{
  if(!n)return;
  const item=items[i];
  subtotal+=n*item.price;
  if(i<5 && (wrap||gift))boxes+=330*n;
  rows+='<div class="entry">'+pack(item.ids)+'<div>'+item.name+'<p>720ml × '+item.ids.length+'本　'+yen(item.price)+'</p>'+
   (edit?'<button data-less="'+i+'" aria-label="'+item.name+'を減らす">−</button> '+n+' <button data-more="'+i+'" aria-label="'+item.name+'を増やす" '+(n===99?'disabled':'')+'>＋</button>':'数量 '+n)+'</div><span>'+yen(item.price*n)+'</span></div>';
 });
 return rows+'<p>商品計 '+yen(subtotal)+'　単品の箱代 '+yen(boxes)+'　送料 ¥880</p><h3>合計　'+yen(subtotal+boxes+880)+'（税込）</h3>';
}
const checkout=document.createElement('form');
checkout.innerHTML='<p>デモ用の架空情報でお試しください。入力内容は送信されません。</p>'+
 '<label>ご依頼主<input required name="sender" value="富山 太郎" maxlength="40"></label>'+
 '<label>お届け先のお名前<input required name="recipient" value="越中 花子" maxlength="40"></label>'+
 '<label>郵便番号<input name="zip" required pattern="[0-9]{3}-?[0-9]{4}" value="000-0000"></label>'+
 '<label>ご住所<input name="address" required value="富山県富山市 架空町1-2-3" maxlength="120"></label>'+
 '<label>お届け希望日<select name="day">'+dates.map(d=>'<option>'+d+'</option>').join('')+'</select></label>'+
 '<p>12月31日〜1月3日は配送休止です。お支払いはデモ決済です。</p>'+
 '<label><input type="checkbox" required name="age"> 注文者とお届け先の方はともに20歳以上です</label><button class="buy">注文内容を確認する</button>';
checkout.autocomplete='off';
checkout.onsubmit=e=>{
 e.preventDefault();
 location.hash='review';
};
function cartPage(){
 if(!basket.some(Boolean)){
  order.innerHTML+='<p>カートは空です。</p><a class="line" href="#gifts">冬の贈り物を見る</a>';
  return;
 }
 order.innerHTML+='<div id="contents"></div><label>のし<select id="gift"><option value="">なし</option><option>御歳暮</option><option>御年賀</option><option>御礼</option></select></label>'+
 '<label id="sign">のしの名入れ（任意）<input maxlength="20" placeholder="例　富山 太郎"></label>'+
 '<label id="box"><input type="checkbox"> 単品にも化粧箱を付ける（1本330円）</label>'+
 '<p>セットは箱代込み。のしを選ぶと単品にも箱が付きます。</p><a class="buy" href="#delivery">お届け先へ進む</a><a class="line" href="#list">お買い物を続ける</a>';
 function update(){
  $('#contents').innerHTML=summary(true);
  $('#sign').hidden=!gift;
  $('#box').hidden=!basket.slice(0,5).some(Boolean);
  $('#box input').checked=wrap||!!gift;
  $('#box input').disabled=!!gift;
 }
 $('#contents').onclick=e=>{
  const {less,more}=e.target.dataset;
  if(less===undefined && more===undefined)return;
  basket[less??more]+=more===undefined?-1:1;
  saveCart();
  if(!basket.some(Boolean))route();else update();
 };
 $('#gift').value=gift;
 $('#gift').onchange=e=>{gift=e.target.value;update()};
 $('#sign input').value=signature;
 $('#sign input').oninput=e=>signature=e.target.value;
 $('#box input').onchange=e=>{wrap=e.target.checked;update()};
 update();
}
let completed=false;
function route(){
 if(detail.open){finishZoom();detail.close()}
 if(panel.open)panel.close();
 let key=location.hash.slice(1);
 const titles={cart:'カート',delivery:'お届け先',review:'ご注文の確認',done:'デモ注文が完了しました'};
 if(!Object.hasOwn(titles,key)){
  home.hidden=false;
  order.hidden=true;
  const target=document.getElementById(key==='cellar'?'map':key)||room;
  target.scrollIntoView({behavior:'instant'});
  return;
 }
 if(key==='done'&&!completed || key!=='done'&&!basket.some(Boolean))key='cart';
 if(key==='review'&&!checkout.checkValidity()) key='delivery';
 home.hidden=true;
 order.hidden=false;
 order.innerHTML='<a class="line" href="#top">← 越ノ灯　酒棚へ</a><h2>'+titles[key]+'</h2><p>架空店舗の注文デモです。決済・発送は発生しません。</p>';
 if(key==='cart')cartPage();
 if(key==='delivery'){
  order.append(checkout);
  order.insertAdjacentHTML('beforeend','<a href="#cart" class="line">カートに戻る</a>');
 }
 if(key==='review'){
  const data=new FormData(checkout);
  order.innerHTML+=summary(false)+'<p id="shipping"></p><button class="buy" id="finish">デモ注文を確定する</button><a class="line" href="#delivery">入力内容を直す</a>';
  $('#shipping').textContent=['のし　'+(gift?gift+' '+signature:'なし'),'ご依頼主　'+data.get('sender'),'お届け先　〒'+data.get('zip')+' '+data.get('address')+' '+data.get('recipient')+' 様','希望日　'+data.get('day')].join('\n');
  $('#finish').onclick=()=>{
   completed=true;
   basket.fill(0);
   saveCart();
   checkout.reset();
   gift=signature='';
   wrap=false;
   location.replace('#done');
  };
 }
 if(key==='done')order.innerHTML+='<a href="#gifts" class="line">冬の贈り物へ戻る</a>';
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
if(location.hash)route();

function scrollScene(){
 document.body.classList.toggle('away',!home.hidden && scrollY>innerHeight*.6);
}
window.addEventListener('scroll',scrollScene,{passive:true});
window.addEventListener('resize',scrollScene);
window.addEventListener('hashchange',scrollScene);
scrollScene();
const observer=new IntersectionObserver(entries=>{
 entries.forEach(({target,isIntersecting})=>{
  if(isIntersecting){target.classList.add('risen');observer.unobserve(target)}
 });
});
document.querySelectorAll('.block h2,.intro h2,#pairs h3').forEach(title=>{
 const nodes=[...title.childNodes];
 title.classList.add('lift');
 let index=0;
 for(const node of nodes){
  if(node.nodeType!==3)continue;
  node.replaceWith(...Array.from(node.textContent,char=>{
   const letter=document.createElement('span');
   letter.className='letter';
   letter.style.transitionDelay=index++*55+'ms';
   letter.textContent=char;
   return letter;
  }));
 }
 observer.observe(title);
});



