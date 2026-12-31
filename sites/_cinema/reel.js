/* The MP4 is only the middle of each spot. The final shot follows the live layout. */
(() => {
  'use strict';
  const root = document.getElementById('opening-reel');
  const type = root.dataset.reel;
  const edge = type === 'edge', orbit = type === 'orbit';
  const fruit = type === 'fruit', silk = type === 'silk', ramen = type === 'ramen', moon = type === 'moon', bake = type === 'bake';
  const video = root.querySelector('video');
  if (silk) {
    try {
      if (localStorage.getItem('sakuhi-motion') === 'off') {
        root.remove();
        return;
      }
    } catch { /* Storage is optional. */ }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || navigator.connection?.saveData || location.hash || scrollY > 4 ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward' ||
      !video.canPlayType('video/mp4')) {
    root.remove();
    return;
  }
  const base = document.currentScript.src;
  const $ = s => root.querySelector(s);
  const back = $('.reel-back'), title = $('.reel-title'), skip = $('button');
  // Title time, film frames at 24 fps, handoff time, film fade, background delay and fade.
  const [head, frames, tail, dissolve, reveal, duration] = {
    edge:  [1.24,122,1.36,.37,.38,.85],
    orbit: [1.48,120,1.67,.36,.26,1.14],
    tea:   [1.63,122,1.44,1.02,0,.95],
    fruit: [0,140,1.5,.41,.35,.92],
    silk:  [0,150,2,.28,.16,1.36],
    ramen: [0,150,1.625,.28,.18,.98],
    moon:  [0,150,1.7,.62,0,.95],
    bake:  [0,128,1.75,.4,.1,1]
  }[type];
  const length = frames / 24;
  const mix = (a,b,p) => a + (b-a)*p;
  function ease(x) {
    x = Math.min(1, Math.max(0,x));
    return x*x*(3-2*x);
  }
  const listeners = new AbortController();
  const on = (el,event,fn) => el.addEventListener(event,fn,{passive:true,signal:listeners.signal});
  let first, ending, frame, deadline, started = false, poured = false, land;
  function finish() {
    if (listeners.signal.aborted) return;
    listeners.abort();
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    video.pause();
    root.dispatchEvent(new Event('reel:finish'));
    if (ramen) document.documentElement.style.removeProperty('--curtain-rise');
    root.remove();
  }

  function align(target,w,h,progress) {
    const x = mix(w/2,target.left + target.width/2,progress);
    const y = mix(h/2,target.top + target.height/2,progress);
    land.style.left = x + 'px';
    land.style.top = y + 'px';
  }
  function shoe(w,h,vw,end) {
    const target = document.querySelector('.snp-tilt img.snp-shoe:not([aria-hidden="true"])');
    if (!target || !target.naturalWidth) return;
    if (!land) {
      land = new Image();
      land.className = 'reel-land';
      land.src = target.currentSrc || target.src;
      land.alt = '';
      root.insertBefore(land,skip);
    }
    // The final video frame has the entire 16:9 product texture centered at 800 / 1280.
    const bounds = target.getBoundingClientRect();
    const move = ease((end-.06)/1.12);
    root.classList.toggle('reel-travelling', move < 1);
    align(bounds,w,h,move);
    land.style.width = mix(vw * .625,bounds.width,move) + 'px';
    land.style.opacity = ease(end/.09)*(1-ease((end-1.19)/.16));
  }
  function windowShot(w,h,vw,end) {
    const port = document.querySelector('#porthole');
    if (!port) return;
    const inside = port.querySelector('.ph-glass img');
    if (!land) {
      land = document.createElement('div');
      land.className = 'reel-land reel-window';
      land.setAttribute('aria-hidden','true');
      land.append(inside.cloneNode(),port.querySelector('.ph-ring').cloneNode());
      root.insertBefore(land,skip);
    }
    // Match the texture in the film to the site's live drum rotation.
    const bounds = port.getBoundingClientRect();
    const move = ease((end-.04)/1.38);
    root.classList.toggle('reel-travelling', move < 1);
    align(bounds,w,h,move);
    const size = Math.exp(mix(Math.log(vw * 1420/1280/.79),Math.log(Math.max(1,bounds.width)),move));
    land.style.width = land.style.height = size+'px';
    const transform = getComputedStyle(inside).transform;
    const m = new DOMMatrix(transform === 'none' ? undefined : transform);
    const delta = Math.atan2(m.b,m.a) - 144*Math.PI/180;
    const angle = 144*Math.PI/180 + Math.atan2(Math.sin(delta),Math.cos(delta))*move;
    land.firstChild.style.transform = 'rotate('+angle+'rad)';
    land.style.opacity = ease(end/.15)*(1-ease((end-1.43)/.22));
  }
  function cupShot(w,h,vw,end) {
    const cup = document.querySelector('#fvCup');
    const photo = cup?.querySelector('img');
    if (!photo?.naturalWidth) return;
    if (!land) {
      land = new Image();
      land.src = photo.currentSrc || photo.src;
      land.alt = '';
      land.className = 'reel-land';
      root.insertBefore(land,skip);
    }
    const box = cup.getBoundingClientRect();
    const move = ease((end-.05)/1.22);
    root.classList.toggle('reel-travelling', move < 1);
    align(box,w,h,move);
    land.style.width = mix(vw*612/1280,box.width,move)+'px';
    // Match the cup's ongoing bob, including the rotation on mobile.
    const transform = getComputedStyle(photo).transform;
    const pose = new DOMMatrix(transform === 'none' ? undefined : transform);
    const angle = Math.atan2(pose.b,pose.a)*move;
    land.style.transform = 'translate(-50%,-50%) translateY('+pose.f*move+'px) rotate('+angle+'rad)';
    land.style.opacity = ease(end/.1)*(1-ease((end-1.28)/.2));
  }
  function kimonoShot(w,h,vw,end) {
    const photo = document.querySelector('.hero-dye [data-dye="shu"]');
    if (!photo?.naturalWidth) return;
    if (!land) {
      land = document.createElement('div');
      land.className = 'reel-land reel-kimono';
      const image = new Image();
      image.src = photo.currentSrc || photo.src;
      image.alt = '';
      land.append(image);
      root.insertBefore(land,skip);
    }
    // The last crop is 620px wide, centred on (1196,654) of the 1536x1024 portrait.
    // Interpolate the image and the clipping rectangle separately for the mobile layout.
    const box = photo.getBoundingClientRect();
    const [px,py] = getComputedStyle(photo).objectPosition.split(' ').map(s => parseFloat(s)/100);
    const move = ease((end-.04)/1.65);
    const scale = Math.max(box.width/photo.naturalWidth,box.height/photo.naturalHeight);
    const start = vw/620;
    const width = mix(w,box.width,move), height = mix(h,box.height,move);
    const zoom = Math.exp(mix(Math.log(start),Math.log(scale),move));
    const image = land.firstChild;
    land.style.left = box.left*move+'px';
    land.style.top = box.top*move+'px';
    land.style.width = width+'px';
    land.style.height = height+'px';
    // Keep the image covering its frame throughout the logarithmic zoom.
    const place = (size,full,centre,pos) => {
      const wanted = mix(size/2-centre*zoom,(size-full*zoom)*pos,move);
      return Math.min(0,Math.max(size-full*zoom,wanted));
    };
    image.style.width = photo.naturalWidth*zoom+'px';
    image.style.left = place(width,photo.naturalWidth,1196,px)+'px';
    image.style.top = place(height,photo.naturalHeight,654,py)+'px';
    land.style.opacity = ease(end/.1)*(1-ease((end-1.56)/.42));
  }
  function bowlShot(w,h,vw,end) {
    const bowl = document.getElementById('fvBowl');
    if (!bowl?.naturalWidth) return;
    if (!land) {
      land = new Image();
      land.src = bowl.currentSrc || bowl.src;
      land.alt = '';
      land.className = 'reel-land reel-bowl';
      root.insertBefore(land,skip);
    }
    const box = bowl.getBoundingClientRect();
    const move = ease((end-.05)/1.18);
    align(box,w,h,move);
    land.style.width = mix(vw,box.width,move)+'px';
    land.style.height = mix(vw*9/16,box.height,move)+'px';
    land.style.opacity = ease(end/.11)*(1-ease((end-1.13)/.38));
    const lift = 1-ease((end-1.07)/.55);
    document.documentElement.style.setProperty('--curtain-rise',-56*lift+'%');
  }
  function moonShot(w,h,vw,end) {
    const luna = document.querySelector('.fv-moon');
    const disc = luna?.querySelector('svg');
    if (!disc) return;
    if (!land) {
      land = document.createElement('div');
      land.className = 'reel-land reel-moon';
      land.setAttribute('aria-hidden','true');
      // Skip the page's own moonrise so the two moons share one resting place.
      luna.style.animation = 'none';
      land.append(disc.cloneNode(true));
      root.insertBefore(land,skip);
    }
    // The moon spans 40.5% of the last film frame, dead centre.
    const box = luna.getBoundingClientRect();
    const move = ease((end-.12)/1.3);
    root.classList.toggle('reel-travelling', move < 1);
    align(box,w,h,move);
    land.style.width = mix(vw*.405,box.width,move)+'px';
    land.style.opacity = ease(end/.3)*(1-ease((end-1.46)/.2));
  }
  function bakeShot(w,h,vw,end) {
    const art = document.querySelector('.hero-art');
    if (!art?.naturalWidth) return;
    if (!land) {
      land = new Image();
      land.src = art.currentSrc || art.src;
      land.alt = '';
      land.className = 'reel-land reel-bake';
      // The film replaces the page's own burst; its headline still plays afterwards.
      art.style.animation = 'none';
      document.querySelector('.hero-fx').style.display = 'none';
      root.insertBefore(land,skip);
    }
    // In the last film frame the picture is .98px per pixel at 1280 wide,
    // with the broken cake (427,724 of 887x1774) in the middle.
    const box = art.getBoundingClientRect();
    const move = ease((end-.22)/1.2), rest = 1-move, unit = vw*.98/1280;
    root.classList.toggle('reel-travelling', move < 1);
    align(box,w,h,move);
    land.style.transform = 'translate(-50%,-50%) translate('+16.5*unit*rest+'px,'+163*unit*rest+'px)';
    land.style.width = mix(887*unit,box.width,move)+'px';
    land.style.setProperty('--rest',rest);
    land.style.opacity = ease(end/.36)*(1-ease((end-1.5)/.2));
  }
  function draw(elapsed,t,end) {
    const w = root.clientWidth, h = root.clientHeight;
    const fade = title ? ease(t/.42) : 1;
    if (title) {
      const enter = ease(elapsed/(edge ? .46:.82));
      title.style.opacity = enter*(1-fade);
      title.style.transform = edge
        ? 'translateX('+(-9*(1-enter)+7*fade)+'%) scale('+(1.24-.24*enter+.2*fade)+')'
        : 'scale('+(.9+.1*enter+.16*fade)+')';
      title.querySelector('small').style.opacity = ease((elapsed-.34)/.52);
      title.firstElementChild.style.transform = orbit ? 'rotate('+(elapsed*32-27)+'deg)' : 'translateY('+(-16*(1-enter))+'px)';
    }
    const wide = Math.max(w,h*16/9);
    let fit = 0;
    if (edge) fit = ease((t-1.74)/.64);
    if (type === 'tea') fit = ease((t-2.9)/1.23);
    if (bake) {
      fit = ease((t-1.2)/1.1);
      video.classList.toggle('reel-inset',wide > w*1.47 && fit > 0);
    }
    if (fruit) {
      fit = ease((t-4.02)/1.16);
      video.classList.toggle('reel-inset',wide > w*1.47 && fit > 0);
    }
    // Leave room for the golden outline on portrait screens before moving
    // in towards the dyed fabric. The close-up fills the screen again at 4.4s.
    if (silk && wide > w*1.86) {
      fit = ease((t-.38)/1.48)*(1-ease((t-3.36)/1.04));
      video.style.setProperty('--soft-edge', (fit*13)+'%');
    }
    const vw = mix(wide, Math.min(wide,w*(silk ? 1.86 : 1.47)),fit);
    video.style.width = vw+'px';
    if (bake) root.style.setProperty('--film',vw+'px');
    video.style.opacity = fade*(1-ease(end/dissolve));
    root.style.setProperty('--played',Math.min(1,(Math.min(elapsed,head)+t+end)/(head+length+tail)));
    if (type === 'tea' && t >= 4.88 && !poured) {
      poured = true;
      document.dispatchEvent(new Event('reel:pour'));
    }
    if (!end) return;
    back.style.opacity = 1-ease((end-reveal)/duration);
    skip.style.opacity = 1-ease((end-.45)/.43);
    if (edge) shoe(w,h,vw,end);
    if (orbit) windowShot(w,h,vw,end);
    if (fruit) cupShot(w,h,vw,end);
    if (ramen) bowlShot(w,h,vw,end);
    if (silk) kimonoShot(w,h,vw,end);
    if (moon) moonShot(w,h,vw,end);
    if (bake) bakeShot(w,h,vw,end);
  }
  function tick(now) {
    first ??= now;
    const elapsed = (now-first)/1000;
    if (!started && elapsed >= head) {
      started = true;
      video.play().catch(finish);
    }
    const t = video.currentTime;
    if (t === 0 && elapsed > head+2.2) return finish();
    if (video.ended) ending ??= now;
    const end = ending == null ? 0 : (now-ending)/1000;
    if (end >= tail) return finish();
    draw(elapsed,t,end);
    frame = requestAnimationFrame(tick);
  }
  let startY;
  on(skip,'click',finish);
  on(reduced,'change',finish);
  on(video,'error',finish);
  on(window,'pagehide',finish);
  on(window,'hashchange',finish);
  on(window,'scroll',()=>{ if (scrollY>4) finish() });
  on(window,'keydown',e=>{ if (['Escape','Tab',' ','Enter','ArrowDown','PageDown'].includes(e.key)) finish() });
  on(root,'wheel',e=>{ if (Math.abs(e.deltaY)>3) finish() });
  on(root,'touchstart',e=>{ startY=e.touches[0].clientY });
  on(root,'touchmove',e=>{ if (Math.abs(e.touches[0].clientY-startY)>11) finish() });
  on(document,'visibilitychange',()=>{ if (document.hidden) finish() });
  root.hidden = false;
  video.muted = true;
  video.preload = 'auto';
  if (!title) {
    video.style.opacity = '1';
    if (fruit || silk || moon || bake) video.poster = new URL(type+'.webp',base).href;
  }
  video.src = new URL(type+'.mp4',base).href;
  deadline = setTimeout(finish,(head+length+tail+3)*1000);
  frame = requestAnimationFrame(tick);
})();
