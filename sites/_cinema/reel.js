/* The MP4 is only the middle of each spot. The final shot follows the live layout. */
(() => {
  'use strict';
  const root = document.getElementById('opening-reel');
  const type = root.dataset.reel;
  const edge = type === 'edge', orbit = type === 'orbit';
  const moon = type === 'moon';
  const video = root.querySelector('video');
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
    moon:  [0,150,1.7,.62,0,.95]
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
    const vw = mix(wide, Math.min(wide,w*1.47),fit);
    video.style.width = vw+'px';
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
    if (moon) moonShot(w,h,vw,end);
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
    if (moon) video.poster = new URL(type+'.webp',base).href;
  }
  video.src = new URL(type+'.mp4',base).href;
  deadline = setTimeout(finish,(head+length+tail+3)*1000);
  frame = requestAnimationFrame(tick);
})();
