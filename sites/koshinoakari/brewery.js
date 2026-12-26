(()=>{
 const areas=[
  ['蒸米','米を蒸す釜場','精米した米を洗い、水を吸わせてから蒸します。蒸し上がった米は冷まし、麹や酒母、もろみの仕込みに使います。',-3,-2],
  ['製麹','麹を育てる麹室','温度や湿度を調整する麹室（こうじむろ）。蒸した米に麹菌を繁殖させます。麹の酵素が、米のでんぷんを糖に変えます。',3,-2],
  ['仕込み','もろみが育つ仕込蔵','酵母を育てた酒母に、麹・蒸し米・水を段階的に加えます。米が糖に変わるのと並行して、酵母が糖からアルコールをつくります。',3,2],
  ['搾り','酒と粕を分ける槽場','発酵を終えたもろみを搾り、液体の酒と酒粕に分けます。この工程を上槽（じょうそう）と呼びます。',-3,2]
 ];
 const model=$('#model'),canvas=model.querySelector('canvas');
 const map=$('#map'),stage=$('#cellar'),pins=[],tabs=[],stops=[.33,.54,.75,.96];
 const clamp01=v=>Math.min(1,Math.max(0,v));
 const ease=(v,a,b)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)};
 let fallback=false,progress=0,target=0,spin=0,active,draw=()=>{};
 function update(p){
  const i=p<.245?(p<.085?-2:-1):p<.435?0:p<.645?1:p<.855?2:3;
  stage.style.setProperty('--travel',p);
  $('#pins').hidden=fallback||p<.115||p>.19;
  model.style.cursor=p>.19?'auto':'grab';
  if(i===active)return;
  active=i;
  $('#roof').textContent=i===-2?'屋根を開く':'屋根を閉じる';
  $('#station').textContent=areas[i]?.[1]||(i===-2?'雪の季節、蔵をひらく。':'米から、一杯の酒へ。');
  $('#explain').textContent=areas[i]?.[2]||(fallback||quiet.matches?'工程を選んで、酒造りの流れをご覧ください。':i===-2?'下へスクロールすると屋根が開きます。越ノ灯の蔵で、米が酒になるまでの四つの工程を巡ります。':'そのままスクロールして、蔵の中へ。見たい工程を選んで移動することもできます。');
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  $('#tourExit').textContent=i===3?'五つの地酒を見る　↑':'見学を抜ける　↓';
  $('#tourExit').href=i===3?'#list':'#guide';
 }
 function go(p){
  spin=0;
  if(fallback||quiet.matches){progress=target=p;update(p);draw();return}
  window.scrollTo({top:scrollY+map.getBoundingClientRect().top+p*(map.offsetHeight-stage.offsetHeight),behavior:'smooth'});
  draw();
 }
 areas.forEach(([name],i)=>{
  const tab=document.createElement('button');
  tab.textContent=name;
  const pin=tab.cloneNode(true);
  tab.onclick=pin.onclick=()=>go(stops[i]);
  $('#stops').append(tab);$('#pins').append(pin);
  tabs.push(tab);pins.push(pin);
 });
 $('#reset').onclick=()=>go(.145);
 $('#roof').onclick=()=>go(active===-2?.145:0);
 update(0);
 function init(){
  const T=window.THREE;
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})||canvas.getContext('webgl',{alpha:true,antialias:true});
  if(!context||!T){
   fallback=true;map.classList.add('static');
   canvas.style.background='url(plan.webp) center / contain no-repeat';
   $('.mapTools').hidden=true;update(.145);return;
  }
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.035,110);
  const V=T.Vector3,light=new T.DirectionalLight(0xffe2c1,.72);
  light.position.set(-4,11,2);
  light.castShadow=true;
  Object.assign(light.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:30});
  light.shadow.mapSize.set(1536,1536);light.shadow.normalBias=.016;
  scene.add(light,new T.HemisphereLight(0xfff2df,0x967057,.44));
  // Seeded grain, pores and paper fibres, generated locally for file:// playback.
  const rand=T.MathUtils.seededRandom;
  rand(3456);
  function texture(kind){
   const c=document.createElement('canvas');c.width=512;c.height=512;
   const g=c.getContext('2d'),data=g.createImageData(512,512);
   for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const u=kind==='vertical'?y:x,v=kind==='vertical'?x:y;
    const r=v+3*Math.sin(u*.013+v*.027)+1.2*Math.sin(u*.04+v*.07);
    const a=kind==='rice'?130+125*rand():kind==='stone'?135+95*rand():185+40*rand()+19*Math.sin(r*.38)+13*Math.sin(r*2)+14*Math.cos(r*.072)-42*Math.pow(Math.sin(r*.71),16);
    const k=(y*512+x)*4;
    data.data[k]=data.data[k+1]=data.data[k+2]=a;data.data[k+3]=255;
   }
   g.putImageData(data,0,0);
   if(kind==='vertical')for(let x=0;x<512;x+=16){g.fillStyle='#16090199';g.fillRect(x,0,1.5,512);g.fillStyle='#ffdead45';g.fillRect(x+2,0,1,512)}
   const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex;
  }
  const grain=texture('wood'),staves=texture('vertical'),rough=texture('stone'),riceTex=texture('rice');
  const mat=(color,map=null,specular=0x171310,shininess=16)=>new T.MeshPhongMaterial({color,map,specular,shininess,bumpMap:map,bumpScale:map===riceTex ? .025 : .009});
  const wood=mat(0x653a21,grain),oak=mat(0xb47642,grain),cedar=mat(0xc2824e,staves),dark=mat(0x412216,grain);
  const iron=mat(0x252529,rough,0x878586,40),tin=mat(0x878079,rough,0xa59989,30),gold=mat(0xb37b42,null,0xffcc92,45);
  const enamel=mat(0x16444b,null,0x99adad,68),rice=mat(0xffedc9,riceTex),stone=mat(0x544b43,rough),tile=mat(0x343844,rough,0x686f84,22);
  const lit=color=>new T.MeshBasicMaterial({color});
  const paper=lit(0xffdc98),bulb=lit(0xfff1c4),fire=lit(0xef7723);
  const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,64),ball=new T.SphereGeometry(1,20,14);
  const batches=new Map();
  function part(shape,x,y,z,w,h,d,m,parent=scene){
   const obj=new T.Object3D();
   obj.position.set(x,y,z);obj.scale.set(w,h,d);
   if(!batches.has(parent))batches.set(parent,new Map());
   const batch=batches.get(parent),key=shape.id+'-'+m.id;
   if(!batch.has(key))batch.set(key,{shape,m,items:[]});
   batch.get(key).items.push(obj);return obj;
  }
  const box=(...a)=>part(cube,...a);
  const drum=(x,y,z,r,h,m,p)=>part(round,x,y,z,r,h,r,m,p);
  function glow(){
   const c=document.createElement('canvas');c.width=c.height=128;
   const g=c.getContext('2d'),a=g.createRadialGradient(64,64,0,64,64,64);
   a.addColorStop(0,'#fff');a.addColorStop(.3,'#ffffff70');a.addColorStop(1,'#ffffff00');
   g.fillStyle=a;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);
  }
  const mist=glow();
  function sprite(x,y,z,size,color,opacity){
   const s=new T.Sprite(new T.SpriteMaterial({map:mist,color,opacity,transparent:true,depthWrite:false}));
   s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);return s;
  }
  box(0,-.27,0,12.6,.5,8.6,stone);
  for(let j=0;j<32;j++)box(0,-.042,j*.25-3.875,12.2,.1,.245,j%3?wood:dark);
  for(let j=0;j<8;j++)box(0,.013,j-3.5,1.52,.04,.982,stone);
  for(const side of [-1,1]){
   const z=4*side;
   for(let x=-6;x<=6;x+=2){
    box(x,1.62,z,.2,3.24,.23,dark);
    box(x,.19,z,.25,.38,.26,iron);
    if(x===6)continue;
    box(x+1,1.62,z,1.82,3.18,.09,wood);
    for(let k=1;k<12;k++)box(x+k/6,.58,z,.024,1.16,.14,dark);
    box(x+1,2.04,z,1.65,1.46,.115,paper);
    for(let k=0;k<=10;k++)box(x+.17+k*.166,2.04,z,.032,1.49,.17,dark);
    for(let k=0;k<=5;k++)box(x+1,1.31+k*.29,z,1.72,.036,.18,dark);
   }
   for(const y of [1.2,2.86,3.21])box(0,y,z,12.4,.14,.26,dark);
   const x=6*side;
   box(x,1.6,0,.13,3.2,8,wood);
   for(let k=-4;k<=4;k++)box(x,1.6,k,.21,3.24,.13,dark);
   for(let k=0;k<3;k++)box(x,k*1.55+.1,0,.25,.16,8,dark);
   for(const a of [-4.6,-1.6,1.6,4.6]){
    const b=side*3.53;
    drum(a,2.95,b,.014,.62,iron);
    drum(a,2.58,b,.195,.075,iron);
    part(ball,a,2.46,b,.108,.14,.108,bulb);
    sprite(a,2.45,b,1.35,0xffb456,.38);
   }
   for(const a of [-3,3]){
    const lamp=new T.PointLight(0xffb069,1.35,5,1.6);
    lamp.position.set(a,2.9,side*2.3);scene.add(lamp);
   }
  }
  for(const x of [-5,-1,1,5])box(x,3.24,0,.18,.2,8.6,dark);
  // Sliding entrance, split indigo curtain and the shop's mountain crest.
  for(const side of [-1,1]){
   box(side*.78,1.33,4.17,1.55,2.66,.13,dark);
   for(let i=1;i<=12;i++)box(side*i*.125,1.3,4.25,.038,2.6,.035,wood);
   box(side*.12,1.15,4.3,.045,.28,.05,gold);
   box(side*1.65,1.46,4.25,.18,2.92,.34,wood);
  }
  box(0,2.78,4.32,3.65,.16,.58,dark);
  box(0,.01,4.38,3.55,.18,.64,stone);
  const cloth=document.createElement('canvas');cloth.width=768;cloth.height=256;
  const g=cloth.getContext('2d');
  g.fillStyle='#152734';g.fillRect(0,0,768,256);
  for(let j=0;j<768;j++){
   g.fillStyle='rgba(0,0,0,'+(.16+.12*Math.cos(j*.072)+rand()*.13)+')';g.fillRect(j,0,1,256);
  }
  g.strokeStyle=g.fillStyle='#ffe1a7';g.lineWidth=4;g.beginPath();
  g.arc(164,128,70,0,2*Math.PI);g.moveTo(105,146);g.lineTo(143,106);g.lineTo(169,140);g.lineTo(189,119);g.lineTo(219,149);g.stroke();
  g.font='108px "Yu Mincho",serif';g.textAlign='center';g.textBaseline='middle';
  Array.from('越ノ灯').forEach((c,i)=>g.fillText(c,330+145*i,137));
  for(let j=1;j<5;j++)g.clearRect(j*153,14,4,242);
  const curtain=new T.MeshBasicMaterial({map:new T.CanvasTexture(cloth),alphaTest:.5});
  part(new T.PlaneGeometry(),0,2.13,4.51,3.1,1.02,1,curtain);
  for(const z of [-3.53,3.53])box(0,3.24,z,12,.16,.14,dark);
  const ceiling=new T.Mesh(cube,dark);
  ceiling.position.y=3.48;ceiling.scale.set(12.2,.14,8.3);scene.add(ceiling);
  const steam=[];
  for(const x of [-4.45,-2.32]){
   const z=-2;
   box(x,.32,z,1.97,.64,2.12,stone);
   box(x,.29,-.925,.83,.45,.08,iron);
   box(x,.265,-.88,.65,.24,.025,fire);
   for(let k=-3;k<=3;k++)box(x+k*.09,.27,-.85,.03,.28,.04,iron);
   sprite(x,.28,-.78,1.3,0xff720d,.45);
   drum(x,.8,z,.93,.33,tin);
   drum(x,1.34,z,.815,.85,cedar);
   for(const y of [.95,1.03,1.61,1.72])drum(x,y,z,.832,.045,iron);
   part(ball,x,1.755,z,.77,.085,.77,rice);
   for(let k=0;k<18;k++)steam.push({s:sprite(x,2,z,1,0xfff6eb,.14),x,k:rand(),offset:rand()*6.28});
  }
  for(const z of [-2.94,-1.28]){
   for(const x of [1.38,5.3])for(const b of [-.46,.46])box(x,.5,z+b,.14,1,.14,wood);
   box(3.35,.39,z,4.18,.12,.16,wood);
   box(3.35,1,z,4.36,.14,1.28,oak);
   for(let j=0;j<5;j++){
    const x=1.67+j*.84;
    box(x,1.13,z,.78,.12,1.04,oak);
    box(x,1.19,z,.72,.038,.98,rice);
    for(const d of [-1,1]){
     box(x+d*.375,1.2,z,.035,.11,1.04,oak);
     box(x,1.2,z+d*.505,.78,.11,.034,oak);
     box(x,1.18,z+d*.54,.22,.042,.048,wood);
    }
   }
  }
  const hoop=new T.TorusGeometry(1,.038,8,56);
  for(const x of [1.98,3.56,5.14])for(const z of [1.15,2.88]){
   drum(x,.13,z,.56,.26,iron);
   drum(x,1,z,.682,1.68,enamel);
   for(const y of [.21,1.82])part(hoop,x,y,z,.68,.68,.68,tin).rotation.x=Math.PI/2;
   drum(x,1.845,z,.639,.02,iron);
   drum(x,1.86,z,.602,.02,rice);
   for(let j=0;j<30;j++){
    const t=rand()*6.28,r=rand()*.55,w=.016+rand()*.04;
    part(ball,x+r*Math.cos(t),1.87,z+r*Math.sin(t),w,w*.45,w,rice);
   }
   drum(x-.7,.44,z,.054,.22,tin).rotation.z=1.57;
   drum(x-.77,.51,z,.035,.14,gold);
   box(x-.77,.59,z,.04,.035,.21,gold);
   box(x-.685,1.3,z,.02,.16,.26,tin);
  }
  // Traditional press, compression beam, screw and spout.
  for(const x of [-5.12,-1.58]){
   box(x,1.14,2,.24,2.28,.39,dark);
   for(const y of [.24,1.85,2.23])box(x,y,2,.265,.09,.405,iron);
  }
  for(const z of [1.42,2.58]){
   box(-3.35,.7,z,3.3,.94,.1,oak);
   for(let j=0;j<5;j++){
    const x=-4.84+j*.75;
    box(x,.7,z,.075,1,.14,iron);
    for(const y of [.31,1.05])part(ball,x,y,z,.026,.026,.09,gold);
   }
  }
  box(-3.35,.68,2,3.24,.86,1.1,wood);
  for(let j=0;j<11;j++)box(-4.8+j*.29,1.15,2,.26,.13,1.06,rice);
  box(-3.35,1.27,2,3.12,.12,1.08,oak);
  box(-3.35,2.1,2,4.1,.29,.39,wood);
  drum(-3.35,1.63,2,.122,.68,iron);
  for(let i=0;i<11;i++)drum(-3.35,1.38+i*.054,2,.137,.018,tin);
  drum(-3.35,1.36,2,.3,.08,iron);
  drum(-2,.36,1.22,.064,.44,gold).rotation.x=1.57;
  drum(-2,.13,.96,.28,.26,cedar);drum(-2,.267,.96,.25,.02,iron);
  const roofs=[];
  for(const sign of [-1,1]){
   const roof=new T.Group();scene.add(roof);roofs.push(roof);
   roof.rotation.x=sign*.406;
   box(0,0,0,13.45,.17,4.99,tile,roof);
   for(let j=-32;j<=32;j++)drum(j*.205,.09,0,.065,5,tile,roof).rotation.x=1.571;
   for(let j=-8;j<=8;j++)box(0,.091,j*.29,13.42,.035,.052,iron,roof);
   box(0,.16,-sign*2.4,13.62,.27,.22,iron,roof);
   for(const x of [-6.65,6.65])box(x,-.09,0,.19,.28,5,wood,roof);
  }
  // One draw call per geometry and finish, including repeated joinery.
  for(const [parent,groups] of batches)for(const {shape,m,items} of groups.values()){
   const mesh=new T.InstancedMesh(shape,m,items.length);
   items.forEach((obj,i)=>{obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)});
   mesh.castShadow=parent===scene&&!m.isMeshBasicMaterial;
   mesh.receiveShadow=true;parent.add(mesh);
  }
  batches.clear();
  // Progress, camera coordinates, look-at coordinates. The aisle stays clear at x=0.
  const keys=[
   [0,7,10,16, 0,1.9,0],
   [.14,3,17,8, 0,1,0],
   [.18,1.7,14,5, 0,1,0],
   [.25,0,4.6,1.25, -1,1.1,-1.5],
   [.31,-.32,2.13,.12, -3,1.35,-2],
   [.36,-.66,2.32,-.18, -3,1.43,-2],
   [.435,0,2.12,.44, 0,1.38,-2.86],
   [.515,.52,1.95,.22, 2.86,1.19,-1.92],
   [.565,.87,1.68,-.15, 3.25,1.21,-1.75],
   [.645,.15,2.34,-.18, 3.1,1.35,0],
   [.73,.19,2.52,-.51, 2.74,1.43,1.86],
   [.77,-.15,2.2,-.12, 2.53,1.35,2],
   [.855,0,2.02,-.43, 0,1.23,3.1],
   [.94,-.42,1.63,-.24, -3,1.15,2],
   [1,-.92,1.47,-.31, -3.1,1.12,2]
  ];
  const eye=new V(),aim=new V(),point=new V();
  function cameraAt(p){
   let j=0;
   while(j<keys.length-2&&p>keys[j+1][0])j++;
   const a=keys[j],b=keys[j+1],t=.72*ease(p,a[0],b[0])+.28*clamp01((p-a[0])/(b[0]-a[0]));
   eye.fromArray(a,1).lerp(point.fromArray(b,1),t);
   aim.fromArray(a,4).lerp(point.fromArray(b,4),t);
   const outer=1-ease(p,.18,.25);
   const fit=Math.max(1,1.16/camera.aspect);
   eye.sub(aim).multiplyScalar(1+(fit-1)*outer).applyAxisAngle(new V(0,1,0),spin*outer).add(aim);
   ceiling.visible=eye.y<3.3;
   camera.position.copy(eye);camera.lookAt(aim);
   camera.fov=49+(1-outer)*Math.min(22,Math.max(0,(1.6-camera.aspect)*26));
   camera.updateProjectionMatrix();
  }
  let frame=0,lastTime=0,visible=false;
  function render(time){
   frame=0;
   if(!visible)return;
   const dt=Math.min(90,time-lastTime);lastTime=time;
   progress+=(target-progress)*(1-Math.exp(-dt/63));
   if(Math.abs(progress-target)<.00015)progress=target;
   const p=progress,lift=ease(p,.006,.112);
   update(p);
   roofs.forEach((r,i)=>{
    const sign=i?1:-1;
    r.position.set(0,4.27+lift*3.3,sign*(2.29+lift*8+lift**4*15));
    r.rotation.x=sign*(.406+.46*lift);
    r.visible=lift<1;
   });
   cameraAt(p);
   const seconds=quiet.matches?0:time*.00027;
   for(const {s,x,k,offset} of steam){
    const f=(seconds+k)%1;
    s.position.set(x+.35*Math.sin(offset+f*2),1.83+f*1.52,-2+.36*Math.cos(offset+f*3));
    s.material.opacity=.16*Math.sin(f*Math.PI);
    s.scale.setScalar(.56+f*.95);
   }
   renderer.render(scene,camera);
   if(!$('#pins').hidden)areas.forEach(([,,,x,z],i)=>{
    point.set(x,1.85,z).project(camera);
    pins[i].style.left=(point.x+1)*50+'%';pins[i].style.top=(1-point.y)*50+'%';
   });
   if(progress!==target||(!quiet.matches&&p>.09&&p<.423))draw();
  }
  draw=()=>{if(visible&&!frame)frame=requestAnimationFrame(render)};
  function sync(){
   if(quiet.matches||!map.offsetHeight)return;
   const rect=map.getBoundingClientRect();
   target=clamp01(-rect.top/Math.max(1,rect.height-stage.offsetHeight));
   if(!visible)progress=target;
   if(target>.25)spin=0;
   draw();
  }
  addEventListener('scroll',sync,{passive:true});
  quiet.addEventListener('change',()=>{active=null;update(progress);sync();draw()});
  new ResizeObserver(()=>{
   const w=model.clientWidth,h=model.clientHeight;
   if(!w||!h)return;
   renderer.setSize(w,h,false);camera.aspect=w/h;sync();draw();
  }).observe(model);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();draw()}).observe(stage);
  let last;
  canvas.onpointerdown=e=>{if(progress<.19){last=e.clientX;canvas.setPointerCapture(e.pointerId)}};
  canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId)||progress>.19)return;
   spin-=(e.clientX-last)*.009;last=e.clientX;draw();
  };
 }
 const watch=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){watch.disconnect();init()}
 },{rootMargin:'450px'});
 watch.observe(stage);
})();
