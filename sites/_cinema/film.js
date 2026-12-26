/* The last shot uses the actual page as a layer, so every viewport lands on its own hero. */
(() => {
  const {scene,src}=document.currentScript.dataset;
  const root=document.documentElement;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const film=document.getElementById('shop-film');
  if(!film) return;
  const video=film.querySelector('video');
  const intro=film.querySelector('.cm-intro');
  const skip=film.querySelector('button');
  const night=scene==='coffee', chips=scene==='chips';
  const head=night?1.85:chips?1.17:1.56;
  const tail=night?1.52:chips?1.63:1.54;
  const length=night?4.875:3;
  const ease=x=>{ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
  const mix=(a,b,t)=>a+(b-a)*t;
  const part=s=>film.querySelector(s);
  const bag=part('.cm-pack'), glass=part('.cm-glass'), glow=part('.cm-ember');
  const ac=new AbortController();
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:ac.signal,passive:true});
  let request,deadline,firstFrame,ending,started=false;
  function finish() {
    if(ac.signal.aborted) return;
    ac.abort();
    clearTimeout(deadline);
    cancelAnimationFrame(request);
    video.pause();
    film.remove();
    root.classList.remove('film-active');
    root.style.removeProperty('--pack-in');
    document.dispatchEvent(new Event('filmend'));
  }
  if(location.hash || scrollY>4 || media.matches || navigator.connection?.saveData ||
    performance.getEntriesByType('navigation')[0]?.type==='back_forward' || !video.canPlayType('video/mp4')){
    film.remove();
    return;
  }
  function pack(t,end) {
    const target=document.querySelector('.hero__bag.is-active img');
    if(!target || t<2.42) return;
    const r=target.getBoundingClientRect();
    const reveal=ease((t-2.42)/.58), settle=ease((end-.36)/1.02);
    const height=mix(Math.min(innerHeight*.73,innerWidth*1.03),r.height,settle);
    const width=height*r.width/r.height;
    const angle=(1-reveal)*-34+8*(1-settle);
    const x=mix(innerWidth*.5,r.left+r.width/2,settle);
    const y=mix(innerHeight*.5,r.top+r.height/2,settle);
    bag.style.width=width+'px';
    bag.style.height=height+'px';
    bag.style.transform=`translate3d(${x-width/2}px,${y-height/2}px,0) rotate(${angle}deg) scale(${.19+.81*reveal+.08*Math.sin(reveal*Math.PI)})`;
    root.style.setProperty('--pack-in',ease((end-1.33)/.13));
    bag.style.opacity=reveal*(1-ease((end-1.46)/.15));
    part('.cm-sun').style.opacity=reveal*(1-ease((end-.3)/1.05));
    video.style.opacity=(1-ease((t-2.62)/.38));
  }
  function soda(t,end) {
    if(t<2.5) return;
    const dive=ease((t-2.51)/.49);
    const arrive=ease((end-.04)/1.27);
    const stage=document.getElementById('pourCanvas').getBoundingClientRect();
    glass.style.top=stage.top*arrive+'px';
    glass.style.height=mix(innerHeight,stage.height,arrive)+'px';
    glass.style.width=mix(innerWidth,stage.width,arrive)+'px';
    glass.style.opacity=dive*(1-ease((end-1.24)/.3));
    glass.style.transform='scale('+mix(2.38,1,1-(1-arrive)**2)+')';
    video.style.opacity=1-dive;
  }
  function coffee(t,end) {
    const warm=ease((t-4.32)/.55);
    glow.style.opacity=warm*(1-ease((end-.2)/1.26));
    const arch=document.querySelector('#doorFrame');
    if(!arch || !warm) return;
    const r=arch.getBoundingClientRect();
    const move=ease(end/1.3);
    const w=mix(innerWidth,r.width,move),h=mix(innerHeight,r.height,move);
    const l=mix(0,r.left,move),top=mix(0,r.top,move);
    video.style.clipPath=`inset(${top}px ${innerWidth-l-w}px ${innerHeight-top-h}px ${l}px round ${w*.5*move}px ${w*.5*move}px 0 0)`;
    video.style.opacity=1-ease((end-.39)/.92);
  }
  function draw(elapsed,t,end){
    const fade=ease(t/.33);
    film.style.setProperty('--progress',Math.min(1,(Math.min(head,elapsed)+t+end)/(head+length+tail)));
    intro.style.opacity=1-fade;
    if(t<.5)video.style.opacity=fade;
    else if(t<2.42)video.style.opacity=1;
    if(chips) {
      intro.style.transform='scale('+(1+.08*elapsed+.42*fade)+')';
      pack(t,end);
    } else if(night) {
      coffee(t,end);
    } else {
      part('.cm-counter').style.transform='scale('+(1+.063*elapsed+1.22*fade)+')';
      soda(t,end);
    }
    if(end>0) {
      skip.style.opacity=1-ease((end-.65)/.62);
      part('.cm-ground').style.opacity=1-ease((end-.04)/.84);
    }
  }
  function play(now){
    firstFrame??=now;
    const elapsed=(now-firstFrame)/1000;
    if(!started&&elapsed>=head){started=true;video.play().catch(finish)}
    const t=video.currentTime;
    if(t===0 && elapsed>head+2.25) return finish();
    if(video.ended && ending==null)ending=now;
    const end=ending==null?0:(now-ending)/1000;
    if(end>=tail) return finish();
    draw(elapsed,t,end);
    request=requestAnimationFrame(play);
  }
  root.classList.add('film-active');
  if(night) document.getElementById('opening')?.remove();
  if(scene==='soda')root.classList.add('no-door');
  film.hidden=false;
  if(chips && document.fonts){
    const label=part('.cm-title b');
    label.classList.add('cm-fallback');
    document.fonts.load('400 70px "Dela Gothic One"','ぱりり')
      .then(faces=>{ if(faces.length) label.classList.remove('cm-fallback') })
      .catch(()=>{});
  }
  video.muted=true;
  on(skip,'click',finish);
  on(media,'change',finish);
  on(video,'error',finish);
  on(window,'pagehide',finish);
  on(window,'hashchange',finish);
  on(window,'scroll',()=>{if(scrollY>5)finish()});
  on(film,'wheel',e=>{if(Math.abs(e.deltaY)>3)finish()});
  let y;
  on(film,'touchstart',e=>y=e.touches[0]?.clientY);
  on(film,'touchmove',e=>{if(Math.abs(y-e.touches[0]?.clientY)>11)finish()});
  on(document,'visibilitychange',()=>{if(document.hidden)finish()});
  on(document,'keydown',e=>{if(['Tab','Escape','ArrowLeft','ArrowRight','Enter',' '].includes(e.key))finish()});
  deadline=setTimeout(finish,(head+length+tail+3)*1000);
  video.src=src;
  request=requestAnimationFrame(play);
})();
