(() => {
  const top = document.querySelector('#top');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  if (!top || location.hash || scrollY > 4 || reduce.matches || navigator.connection?.saveData ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  const images = [...top.querySelectorAll('#rail .sake .display img')];
  if (images.length !== 5 || !images[2].closest('.lit')) return;
  const film = document.createElement('div');
  film.id = 'akari-film';
  film.innerHTML = `<div class="studio"></div>
    <video muted playsinline preload="auto" aria-hidden="true" disablepictureinpicture></video>
    <div class="alpine"></div><div class="veil"></div>
    <div class="fall" aria-hidden="true"></div>
    <div class="seal" aria-hidden="true"><strong>越ノ灯</strong><small>KOSHI NO AKARI</small></div>
    <div class="ensemble" aria-hidden="true"></div>
    <button class="skip" type="button" aria-label="映像をスキップして銘柄を選ぶ">スキップ
      <svg viewBox="0 0 24 18" aria-hidden="true"><path d="M1 9h19m-7-6 7 6-7 6M23 2v14"/></svg>
    </button>`;
  const get = s => film.querySelector(s);
  const video = get('video'), seal = get('.seal'), alpine = get('.alpine'), fall = get('.fall');
  const studio = get('.studio'), veil = get('.veil'), skip = get('.skip');
  if (!video.canPlayType('video/mp4')) return;
  seal.prepend(top.querySelector('.brand svg').cloneNode(true));
  const lineup = images.map((source, i) => {
    const image = source.cloneNode(false);
    image.style.zIndex = String(3 - Math.abs(i-2));
    image.style.opacity = '0';
    get('.ensemble').append(image);
    return image;
  });
  const reflections = lineup.map(img => {
    const shine = img.cloneNode(false);
    shine.className='reflection';
    shine.style.filter='blur(2px)';
    get('.ensemble').prepend(shine);
    return shine;
  });
  let seed = 132;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const snow = Array.from({length:115}, () => {
    const i = document.createElement('i'), depth = random() ** 3;
    const size = 1 + depth * 5;
    i.style.cssText = `left:${random()*112}%;top:${random()*124-24}%;width:${size}px;height:${size}px;opacity:${.22+random()*.58};filter:blur(${depth**2*2.7}px)`;
    fall.append(i);
    return {i,depth};
  });
  const copy = [...top.querySelectorAll('header,.heading,#choice,.pager')];
  const rail = top.querySelector('#rail');
  const underlying = [...top.children].filter(el => !el.inert);
  const ac = new AbortController();
  const listen = (node, event, fun) => node.addEventListener(event, fun, {signal:ac.signal});
  let frame, requested = false, ending, timeout;
  const start = performance.now();
  const ease = n => {const v=Math.max(0,Math.min(n,1));return v*v*(3-2*v)};
  const lerp = (a,b,p) => a+(b-a)*p;
  function done() {
    if (ac.signal.aborted) return;
    const focused = document.activeElement === skip;
    ac.abort();
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    video.pause();
    film.remove();
    underlying.forEach(el => el.inert=false);
    copy.forEach(el => el.style.removeProperty('opacity'));
    rail.style.removeProperty('opacity');
    top.classList.remove('in-cinema');
    if (focused) top.querySelector('.winter-link').focus({preventScroll:true});
  }
  function place(t) {
    // Interpolate in the hero's local coordinates, including the shelf's responsive scale.
    const box = top.getBoundingClientRect(), w = box.width, h = box.height;
    const slots = images.map(img => img.getBoundingClientRect());
    const spread = ease((t-.14)/.64), land = ease((t-.93)/.93);
    const spacing = Math.min(w*.187,h*.235);
    const height = Math.min(h*.602,spacing*3.68);
    const lift = lerp(h*.5,h*.49,spread);
    const centerHeight = lerp(h*.772,height,spread);
    const blend = ease(t/.11);
    video.style.opacity = 1-ease((t-.055)/.16);
    studio.style.setProperty('--floor', (lift+centerHeight*.48)+'px');
    studio.style.opacity = 1-ease((t-.72)/1.14);
    skip.style.opacity = 1-ease((t-1.04)/.52);
    const reveal = ease((t-1.23)/.75);
    copy.forEach(el=>el.style.opacity=reveal);
    // Bring up the real shelf lighting behind the matched silhouettes.
    rail.style.opacity=ease((t-1.79)/.2);
    get('.ensemble').style.opacity=1-ease((t-1.89)/.105);
    lineup.forEach((img,i) => {
      const delta=i-2, rank=Math.abs(delta), dest=slots[i];
      const open=ease((t-.06-.092*rank)/.55);
      const size=rank===0?centerHeight:height*(1-rank*.119)*(.76+.24*open);
      const hh=lerp(size,dest.height,land);
      const ww=lerp(size*292/1008,dest.width,land);
      const x=lerp(w*.5+delta*spacing*(.46+.54*open),dest.left-box.left+dest.width*.5,land);
      const y=lerp(lift+height*rank*.042*spread,dest.top-box.top+dest.height*.5,land);
      img.style.width=ww+'px';
      img.style.height=hh+'px';
      img.style.transform=`translate3d(${x-ww/2}px,${y-hh/2}px,0)`;
      img.style.opacity=rank===0?blend:open*(rank===2?1-ease((t-.99)/.62):1);
      const shine=reflections[i];
      shine.style.width=img.style.width;
      shine.style.height=img.style.height;
      shine.style.transform=`translate3d(${x-ww/2}px,${y+hh*1.495}px,0) scaleY(-1)`;
      shine.style.opacity=.215*Number(img.style.opacity)*spread*(1-land);
      const shade=lerp(1-.074*rank,rank ? .74 : 1,land);
      img.style.filter=`brightness(${shade}) saturate(${rank ? 1-.14*land : 1}) blur(${rank ? .65*land : 0}px) drop-shadow(3px 6px 4px #0b0504b5)`;
    });
  }
  function tick(now) {
    const elapsed = (now-start)/1000;
    if (elapsed >= 1.99 && !requested) {
      requested = true;
      video.play().catch(done);
    }
    const t = video.currentTime;
    if (elapsed > 4.2 && t === 0) return done();
    if (ending == null && video.ended) ending=now;
    const end = ending == null ? 0 : (now-ending)/1000;
    const progress = (Math.min(elapsed,2)+t+end)/10;
    skip.style.setProperty('--progress',Math.min(1,progress));
    if (alpine.isConnected) {
      const fade = ease(t/.37);
      video.style.opacity = fade;
      alpine.style.opacity = (.36+.64*ease(elapsed/.92))*(1-fade);
      alpine.style.transform = `scale(${1.012+elapsed*.025})`;
      veil.style.opacity = 1-fade;
      seal.style.opacity = ease(elapsed/.62)*(1-ease((elapsed-1.63)/.58));
      seal.style.transform = `translate(-50%,${-44-6*ease(elapsed/1.27)}%)`;
      fall.style.opacity = 1-ease(t/.52);
      snow.forEach(({i,depth})=>i.style.transform=`translate3d(${-elapsed*(8+depth*18)}px,${elapsed*(10+depth*54)}px,0)`);
      if (t>.53) [seal,alpine,veil,fall].forEach(el=>el.remove());
    }
    if (end>=2) return done();
    if (ending != null) place(end);
    frame = requestAnimationFrame(tick);
  }
  top.classList.add('in-cinema','has-opening');
  underlying.forEach(el=>el.inert=true);
  top.prepend(film);
  video.muted=true;
  listen(skip,'click',done);
  listen(video,'error',done);
  listen(window,'pagehide',done);
  listen(window,'scroll',()=>{if(scrollY>5)done()});
  listen(film,'wheel',e=>{if(Math.abs(e.deltaY)>3)done()});
  let touchOrigin;
  listen(film,'touchstart',e=>{touchOrigin=e.touches[0]?.clientY});
  listen(film,'touchmove',e=>{
    if(Math.abs(e.touches[0]?.clientY-touchOrigin)>10) done();
  });
  listen(window,'hashchange',done);
  listen(reduce,'change',done);
  listen(document,'keydown',e=>{
    if (['Escape','ArrowRight','ArrowLeft','Tab'].includes(e.key)) done();
  });
  listen(document,'visibilitychange',()=>{if (document.hidden) done()});
  timeout=setTimeout(done,13600);
  video.src='akari.mp4';
  frame=requestAnimationFrame(tick);
})();
