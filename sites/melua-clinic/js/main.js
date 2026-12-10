/* MELUA CLINIC — fogged mirror FV + page interactions (no libraries) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* =========================================================
     Fogged glass
     - tex   : the condensation layer (blurred photo + milk + micro beads)
     - mask  : fog density (opaque = fogged). wiping = destination-out
     - guard : the stroke that cleared the headline; never re-fogs
     ========================================================= */
  function FogGlass() {
    const fv = $('#fv'), glass = $('#fvGlass'), canvas = $('#fogCanvas'), photo = $('#fvPhoto');
    const head = $('#fvHead'), hint = $('#fvHint'), finger = $('#fvFinger');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const mk = () => document.createElement('canvas');
    const tex = mk(), tctx = tex.getContext('2d');
    const mask = mk(), mctx = mask.getContext('2d');
    const regrow = mk(), rctx = regrow.getContext('2d');
    const brush = mk(), bctx = brush.getContext('2d');
    const trail = mk(), trctx = trail.getContext('2d');
    const steamSp = mk(), sctx = steamSp.getContext('2d');
    const MS = .5;                       // mask scale
    const FING = [-.86, -.5, -.12, .3, .7];
    let W = 0, H = 0, dpr = 1, small = false, R = 60;
    let drops = [], beads = [], steam = [];
    let raf = 0, running = false, inView = true, last = 0, start = 0, frame = 0;
    let intro = null, introDone = false, wiped = 0, hintShown = false, scrollP = 0;
    let lastPt = null, dirty = true, ambientT = 0, booted = false;

    // soft round brush (white center, soft edge)
    brush.width = brush.height = 128;
    let g = bctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.95)'); g.addColorStop(.8, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = g; bctx.fillRect(0, 0, 128, 128);
    // steam puff sprite
    steamSp.width = steamSp.height = 128;
    g = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = g; sctx.fillRect(0, 0, 128, 128);

    function photoBox() {
      // replicate object-fit:cover + object-position of the <img> inside its box
      const bw = photo.offsetWidth, bh = photo.offsetHeight, bx = photo.offsetLeft, by = photo.offsetTop;
      const iw = photo.naturalWidth || 1536, ih = photo.naturalHeight || 1024;
      const s = Math.max(bw / iw, bh / ih), w = iw * s, h = ih * s;
      const pos = getComputedStyle(photo).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      return { x: bx + (bw - w) * (pos[0] || .5), y: by + (bh - h) * (pos[1] || .5), w, h };
    }

    function buildTexture() {
      tex.width = Math.round(W * dpr); tex.height = Math.round(H * dpr);
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tctx.fillStyle = '#eef1f0'; tctx.fillRect(0, 0, W, H);
      if (photo.complete && photo.naturalWidth) {
        // cheap, portable blur: shrink hard, then enlarge in two steps
        const b = photoBox(), k = 22;
        const a = mk(); a.width = Math.max(4, Math.ceil(W / k)); a.height = Math.max(4, Math.ceil(H / k));
        const actx = a.getContext('2d'); actx.imageSmoothingQuality = 'high';
        actx.drawImage(photo, b.x / k, b.y / k, b.w / k, b.h / k);
        const m = mk(); m.width = a.width * 4; m.height = a.height * 4;
        const mc = m.getContext('2d'); mc.imageSmoothingQuality = 'high'; mc.drawImage(a, 0, 0, m.width, m.height);
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(m, 0, 0, W, H);
        if (b.y > 4) {   // photo box starts below the top (SP): feather its upper edge into the fog
          const fg = tctx.createLinearGradient(0, b.y, 0, b.y + 110);
          fg.addColorStop(0, '#eef1f0'); fg.addColorStop(1, 'rgba(238,241,240,0)');
          tctx.fillStyle = '#eef1f0'; tctx.fillRect(0, 0, W, b.y);   // blur bleed above the box caused a step
          tctx.fillStyle = fg; tctx.fillRect(0, b.y, W, 110);
        }
      }
      // milky condensation, a touch denser toward the bottom (steam gathers low)
      let lg = tctx.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, 'rgba(242,245,245,.56)'); lg.addColorStop(.6, 'rgba(240,244,244,.64)'); lg.addColorStop(1, 'rgba(246,248,248,.78)');
      tctx.fillStyle = lg; tctx.fillRect(0, 0, W, H);
      // micro beads of water: thousands of tiny lenses
      const n = Math.round(W * H / (small ? 260 : 210));
      for (let i = 0; i < n; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        const r = Math.pow(Math.random(), 3.2) * (small ? 2.6 : 3.2) + .35;
        tctx.fillStyle = 'rgba(40,80,90,.07)';
        tctx.beginPath(); tctx.arc(x, y + r * .35, r, 0, 6.283); tctx.fill();
        tctx.fillStyle = 'rgba(255,255,255,.55)';
        tctx.beginPath(); tctx.arc(x - r * .25, y - r * .3, r * .55, 0, 6.283); tctx.fill();
      }
    }

    function stamp(c, x, y, r) { c.drawImage(brush, x - r, y - r, r * 2, r * 2); }

    function wipeLine(x0, y0, x1, y1, r, guard) {
      // coordinates in CSS px
      const d = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(d / (r * .22)));
      mctx.globalCompositeOperation = 'destination-out';
      const nx = d ? -(y1 - y0) / d : 0, ny = d ? (x1 - x0) / d : 1;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, x = (x0 + (x1 - x0) * t) * MS, y = (y0 + (y1 - y0) * t) * MS;
        stamp(mctx, x, y, r * .78 * MS);
        // finger streaks: ridged, uneven edges instead of a clean cut-out
        for (let k = 0; k < FING.length; k++) {
          const o = FING[k] * r * MS;
          stamp(mctx, x + nx * o, y + ny * o, r * (k % 2 ? .24 : .3) * MS);
        }
        if (guard) stamp(rctx, x, y, r * MS * .92);
      }
      mctx.globalCompositeOperation = 'source-over';
      // water pushed to the lower edge of the stroke collects into beads, some become drips
      if (!reduce) {
        const n = Math.min(6, Math.floor(d / 14));
        for (let i = 0; i < n; i++) {
          const t = Math.random(), ang = rand(.25, 2.9);
          const bx = x0 + (x1 - x0) * t + Math.cos(ang) * r * .9, by = y0 + (y1 - y0) * t + Math.sin(ang) * r * .9;
          if (Math.random() < .2 && drops.length < 70) drops.push(newDrop(bx, by, rand(2.6, small ? 4 : 5)));
          else if (beads.length < 420) beads.push({ x: bx, y: by, r: rand(.9, 2.4), life: rand(9, 16) });
        }
      }
      dirty = true;
    }

    function newDrop(x, y, r) { return { x, y, y0: y, r, vy: 0, stick: rand(.1, .6), wob: rand(0, 6), max: rand(36, small ? 90 : 130) }; }

    function size() {
      const w = fv.clientWidth, h = fv.clientHeight;
      if (w === W && Math.abs(h - H) < 2) return false;
      W = w; H = h; small = W < 700;
      // 大きいモニター（1441px〜）は CSS 全体が比例拡大するので、拭き跡の太さも同じ倍率に。キャンバスの画素数は上限を設けて重くしない
      const zoom = Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1);
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25, Math.sqrt(4.2e6 / Math.max(1, W * H)));
      R = small ? 58 : clamp(W / 20, 56, 82 * zoom);
      fv.style.setProperty('--r', R * 2 + 'px');
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      mask.width = regrow.width = trail.width = Math.ceil(W * MS); mask.height = regrow.height = trail.height = Math.ceil(H * MS);
      mctx.fillStyle = '#000'; mctx.fillRect(0, 0, mask.width, mask.height);
      rctx.clearRect(0, 0, regrow.width, regrow.height);
      buildTexture();
      steam = Array.from({ length: small ? 7 : 13 }, () => newPuff(true));
      drops = []; beads = [];
      return true;
    }

    function newPuff(init) {
      return { x: rand(-.1, 1.1) * W, y: init ? rand(.3, 1.1) * H : H + rand(40, 160), s: rand(.6, 1.4) * (small ? 160 : 260), vy: rand(10, 26), vx: rand(-6, 6), a: rand(.12, .28), ph: rand(0, 6) };
    }

    // opening wipe = two passes:
    //  A) headline area, boustrophedon like clearing a mirror with your palm (guarded: never re-fogs)
    //  B) a broad sweep over the skin in the photo, so the subject shows from the first seconds
    function mkPath(pts, r, guard) {
      const seg = []; let L = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
      return { pts, seg, L, r, guard, done: 0, prev: pts[0] };
    }
    function introPath() {
      const c = canvas.getBoundingClientRect(), hb = head.getBoundingClientRect();
      const sx = W / c.width;
      const x = (hb.left - c.left) * sx, y = (hb.top - c.top) * sx, w = hb.width * sx, h = hb.height * sx;
      const rows = Math.max(3, Math.round(h / (R * 1.45)));
      const r = Math.max(R, (h / rows) * .78 + 10);
      const pts = [];
      for (let i = 0; i < rows; i++) {
        const yy = y + h * (i + .5) / rows + rand(-6, 6);
        const l = x - r * .3 + rand(-8, 8), rr = x + w + r * .2 + rand(-20, 30);
        if (i % 2 === 0) { pts.push([l, yy - 6], [rr, yy + 8]); } else { pts.push([rr, yy - 4], [l, yy + 6]); }
      }
      const B = small
        ? [[W * .08, H * .42], [W * .92, H * .47], [W * .12, H * .56], [W * .9, H * .63]]
        : [[W * .56, H * .2], [W * .93, H * .3], [W * .58, H * .46], [W * .96, H * .58], [W * .62, H * .74], [W * .9, H * .86]];
      return [mkPath(pts, r, true), mkPath(B, R * (small ? 1.25 : 1.55), false)];
    }
    function pointAt(p, dist) {
      let acc = 0;
      for (let i = 0; i < p.seg.length; i++) {
        if (acc + p.seg[i] >= dist) {
          const t = (dist - acc) / p.seg[i], a = p.pts[i], b = p.pts[i + 1];
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 10];
        }
        acc += p.seg[i];
      }
      return p.pts[p.pts.length - 1];
    }
    function runIntro(p, prog) {
      const target = p.L * prog;
      if (target <= p.done) return;
      let pt = p.prev;
      for (let d = Math.min(target, p.done + p.r * .6); ; d = Math.min(target, d + p.r * .6)) {
        pt = pointAt(p, d);
        wipeLine(p.prev[0], p.prev[1], pt[0], pt[1], p.r, p.guard);
        p.prev = pt; p.done = d;
        if (d >= target) break;
      }
      if (!reduce) { finger.style.transform = `translate(${pt[0]}px,${pt[1]}px)`; }
    }
    function finishIntro() {
      if (intro) intro.forEach(p => { if (p.done < p.L) runIntro(p, 1); });
      introDone = true;
      // regrow layer = full fog minus the guarded headline stroke
      const tmp = mk(); tmp.width = regrow.width; tmp.height = regrow.height;
      const tc = tmp.getContext('2d');
      tc.fillStyle = '#000'; tc.fillRect(0, 0, tmp.width, tmp.height);
      tc.globalCompositeOperation = 'destination-out'; tc.drawImage(regrow, 0, 0);
      rctx.clearRect(0, 0, regrow.width, regrow.height); rctx.drawImage(tmp, 0, 0);
      fv.classList.add('is-ready');
      finger.classList.remove('on');
      setTimeout(() => { if (!hintShown && wiped < 600) { hint.classList.add('on'); hintShown = true; } }, reduce ? 0 : 500);
    }

    function render(fogAlpha) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = fogAlpha;
      ctx.drawImage(tex, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-in';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
      // bright, short water streaks (drawn white, never cut through to the skin)
      ctx.save(); ctx.globalAlpha = .9; ctx.drawImage(trailW(), 0, 0, canvas.width, canvas.height); ctx.restore();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // beads left at the edge of a wipe
      for (const b of beads) drawDrop(b.x, b.y, b.r, clamp(b.life / 3, 0, 1));
      for (const d of drops) drawDrop(d.x, d.y, d.r, 1);
      // steam drifting in front of the glass
      for (const s of steam) {
        ctx.globalAlpha = s.a * (introDone ? .55 : 1.25);
        ctx.drawImage(steamSp, s.x - s.s / 2, s.y - s.s / 2, s.s, s.s * 1.15);
      }
      ctx.globalAlpha = 1;
    }
    const tw = mk(), twc = tw.getContext('2d');
    function trailW() {
      // tint the (black) trail alpha map to white
      if (tw.width !== trail.width || tw.height !== trail.height) { tw.width = trail.width; tw.height = trail.height; }
      twc.globalCompositeOperation = 'source-over'; twc.clearRect(0, 0, tw.width, tw.height);
      twc.drawImage(trail, 0, 0);
      twc.globalCompositeOperation = 'source-in'; twc.fillStyle = 'rgba(255,255,255,.95)'; twc.fillRect(0, 0, tw.width, tw.height);
      return tw;
    }
    function drawDrop(x, y, r, a) {
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(23,53,64,.16)';
      ctx.beginPath(); ctx.arc(x, y + r * .25, r, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.42)';
      ctx.beginPath(); ctx.arc(x, y, r * .86, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(x - r * .32, y - r * .36, r * .3, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
    }

    function step(now) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; frame++;
      const t = (now - start) / 1000;
      let fogA = 1;
      // ---- opening: steam fogs the glass (0–0.9s), then a palm wipes the headline (0.9–2.6s)
      if (!introDone) {
        fogA = .45 + .55 * ease(clamp(t / .9, 0, 1));
        if (t > .8) runIntro(intro[0], easeIO(clamp((t - .8) / 1.5, 0, 1)));
        if (t > 2.3) runIntro(intro[1], easeIO(clamp((t - 2.3) / 1.2, 0, 1)));
        if (t > .8 && t < 3.5) finger.classList.add('on');
        if (t > 2.3 && !fv.classList.contains('is-ready')) fv.classList.add('is-ready');
        if (t >= 3.5) finishIntro();
      }
      // ---- slow re-condensation (8-bit friendly: chunky steps every 10 frames)
      if (introDone && frame % 10 === 0 && scrollP < .05) {
        mctx.globalAlpha = .022; mctx.drawImage(regrow, 0, 0); mctx.globalAlpha = 1;
      }
      // ---- drips: stick-slip motion, each leaves a clear trail
      if (drops.length) {
        trctx.globalAlpha = .5;
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          if (d.r > 2.4 && d.y - d.y0 < d.max) {
            if (Math.random() < d.stick * dt * 2) d.vy = 0;
            d.vy = Math.min(d.vy + 220 * dt * (d.r / 4), 70 + d.r * 12);
            if (Math.random() < .02) d.vy *= .2;
            const oy = d.y;
            d.y += d.vy * dt; d.x += Math.sin((d.y + d.wob * 40) / 38) * .2;
            if (d.y - oy > .3) stamp(trctx, d.x * MS, d.y * MS, d.r * .45 * MS);
          } else d.r -= dt * 1.4;
          if (d.y > H + 10 || d.r < 1) drops.splice(i, 1);
        }
        trctx.globalAlpha = 1;
      }
      if (frame % 8 === 0) {   // streaks dry out
        trctx.globalCompositeOperation = 'destination-out'; trctx.globalAlpha = .06;
        trctx.fillRect(0, 0, trail.width, trail.height);
        trctx.globalCompositeOperation = 'source-over'; trctx.globalAlpha = 1;
      }
      for (let i = beads.length - 1; i >= 0; i--) { beads[i].life -= dt; if (beads[i].life <= 0) beads.splice(i, 1); }
      // ---- ambient: an occasional drop runs down by itself
      ambientT -= dt;
      if (introDone && ambientT < 0 && drops.length < 40) {
        ambientT = rand(1.6, 3.6);
        drops.push(newDrop(rand(.45, .98) * W, rand(.02, .5) * H, rand(3.2, small ? 4.4 : 5.4)));
      }
      for (const s of steam) {
        s.y -= s.vy * dt * (introDone ? 1 : 2.2); s.x += (s.vx + Math.sin(t * .6 + s.ph) * 8) * dt;
        if (s.y < -s.s) Object.assign(s, newPuff(false));
      }
      render(fogA);
      schedule();
    }
    function schedule() { if (running && !raf) raf = requestAnimationFrame(step); }
    function setRunning(v) {
      v = v && booted && inView && !document.hidden && !reduce;
      if (v === running) return;
      running = v; last = 0;
      if (v) schedule(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    // ---- pointer: mouse wipes on hover, touch wipes while dragging sideways
    function local(e) {
      const c = canvas.getBoundingClientRect();
      return [(e.clientX - c.left) * W / c.width, (e.clientY - c.top) * H / c.height];
    }
    fv.addEventListener('pointermove', e => {
      if (!introDone || scrollP > .6) return;
      if (e.pointerType !== 'mouse' && !e.isPrimary) return;
      const p = local(e);
      if (e.pointerType === 'mouse') { finger.style.transform = `translate(${p[0]}px,${p[1]}px)`; finger.classList.add('on'); }
      if (e.pointerType !== 'mouse' && e.buttons === 0 && e.pressure === 0) return;
      if (lastPt) {
        const d = Math.hypot(p[0] - lastPt[0], p[1] - lastPt[1]);
        if (d > 1) { wipeLine(lastPt[0], lastPt[1], p[0], p[1], R); wiped += d; }
      } else wipeLine(p[0], p[1], p[0] + .1, p[1], R);
      lastPt = p;
      if (wiped > 500 && hintShown) hint.classList.remove('on');
      if (reduce) render(1);
    }, { passive: true });
    fv.addEventListener('pointerdown', e => { if (!introDone) return; lastPt = local(e); wipeLine(lastPt[0], lastPt[1], lastPt[0] + .1, lastPt[1], R); if (reduce) render(1); });
    const lift = () => { lastPt = null; finger.classList.remove('on'); };
    fv.addEventListener('pointerleave', lift);
    fv.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') lastPt = null; });
    fv.addEventListener('pointercancel', lift);

    // ---- scroll: the room airs out, the fog lifts, the glass settles
    function onScroll() {
      scrollP = clamp(window.scrollY / (H * .85 || 1), 0, 1);
      canvas.style.opacity = (1 - ease(scrollP) * .96).toFixed(3);
      glass.style.transform = `scale(${(1.035 - .035 * scrollP).toFixed(4)}) translate3d(0,${(scrollP * H * .08).toFixed(1)}px,0)`;
      if (reduce && !running) { /* static */ }
    }
    addEventListener('scroll', onScroll, { passive: true });

    new IntersectionObserver(es => { inView = es[0].isIntersecting; setRunning(true); }).observe(fv);
    document.addEventListener('visibilitychange', () => setRunning(true));

    let rT = 0;
    addEventListener('resize', () => {
      clearTimeout(rT);
      rT = setTimeout(() => {
        if (size()) { intro = introPath(); if (introDone || reduce) { finishIntro(); render(1); } else start = performance.now(); }
      }, 160);
    });

    const boot = () => {
      size();
      intro = introPath();
      onScroll();
      if (reduce) { finishIntro(); render(1); return; }
      start = performance.now();
      booted = true;
      setRunning(true);
    };
    photo.addEventListener('load', () => { if (booted) { buildTexture(); render(1); } });
    const go = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
    if (photo.complete && photo.naturalWidth) go();
    else { photo.addEventListener('load', go, { once: true }); photo.addEventListener('error', go, { once: true }); }
  }

  /* =========================================================
     Small fogged panes in the body (same beads, same finger-streaked wipe as the FV)
     host: an element with backdrop blur; its CSS mask is the fog density map
     ========================================================= */
  const FING = [-.86, -.5, -.12, .3, .7];
  function brushSprite() {
    const b = document.createElement('canvas'); b.width = b.height = 96;
    const c = b.getContext('2d'), g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.95)'); g.addColorStop(.8, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 96, 96); return b;
  }
  function GlassPane(host) {
    const w = Math.max(10, host.offsetWidth), h = Math.max(10, host.offsetHeight);
    const brush = brushSprite();
    const m = document.createElement('canvas'); m.width = w; m.height = h;
    const mc = m.getContext('2d'); mc.fillStyle = '#000'; mc.fillRect(0, 0, w, h);
    const bead = document.createElement('canvas'); bead.className = 'pane-beads';
    const dpr = Math.min(devicePixelRatio || 1, 2);
    bead.width = w * dpr; bead.height = h * dpr; host.appendChild(bead);
    const bc = bead.getContext('2d'); bc.scale(dpr, dpr);
    const drop = (x, y, r) => {
      bc.fillStyle = 'rgba(23,53,64,.14)'; bc.beginPath(); bc.arc(x, y + r * .25, r, 0, 6.283); bc.fill();
      bc.fillStyle = 'rgba(255,255,255,.5)'; bc.beginPath(); bc.arc(x, y, r * .86, 0, 6.283); bc.fill();
      bc.fillStyle = 'rgba(255,255,255,.95)'; bc.beginPath(); bc.arc(x - r * .32, y - r * .36, r * .3, 0, 6.283); bc.fill();
    };
    // condensation: thousands of micro beads + a few grown drops, as on the FV glass
    for (let i = 0, n = w * h / 140; i < n; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = Math.pow(Math.random(), 3.2) * 2.6 + .35;
      bc.fillStyle = 'rgba(40,80,90,.08)'; bc.beginPath(); bc.arc(x, y + r * .35, r, 0, 6.283); bc.fill();
      bc.fillStyle = 'rgba(255,255,255,.6)'; bc.beginPath(); bc.arc(x - r * .25, y - r * .3, r * .55, 0, 6.283); bc.fill();
    }
    for (let i = 0, n = Math.round(w * h / 9000); i < n; i++) drop(Math.random() * w, Math.random() * h, rand(2.2, 4.2));
    let pend = false;
    const apply = () => {
      pend = false;
      const u = `url(${m.toDataURL()})`;
      host.style.webkitMaskImage = u; host.style.maskImage = u;
    };
    apply();
    function wipe(x0, y0, x1, y1, r) {
      const d = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(d / (r * .25)));
      const nx = d ? -(y1 - y0) / d : 0, ny = d ? (x1 - x0) / d : 1;
      mc.globalCompositeOperation = 'destination-out';
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        mc.drawImage(brush, x - r * .78, y - r * .78, r * 1.56, r * 1.56);
        for (let k = 0; k < FING.length; k++) {
          const o = FING[k] * r, rr = r * (k % 2 ? .24 : .3);
          mc.drawImage(brush, x + nx * o - rr, y + ny * o - rr, rr * 2, rr * 2);
        }
        // water pushed to the edge of the stroke collects into beads
        if (Math.random() < .35) { const a = rand(.3, 2.8); drop(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95, rand(1, 2.6)); }
      }
      mc.globalCompositeOperation = 'source-over';
      if (!pend) { pend = true; requestAnimationFrame(apply); }
    }
    // animate a palm along a polyline
    function sweep(pts, r, dur, done) {
      const seg = []; let L = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
      const at = dist => { let acc = 0; for (let i = 0; i < seg.length; i++) { if (acc + seg[i] >= dist) { const t = (dist - acc) / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } acc += seg[i]; } return pts[pts.length - 1]; };
      let prev = pts[0], doneD = 0; const t0 = performance.now();
      const tick = now => {
        const k = reduce ? 1 : clamp((now - t0) / dur, 0, 1), target = L * easeIO(k);
        while (doneD < target) { const dd = Math.min(target, doneD + r * .5), p = at(dd); wipe(prev[0], prev[1], p[0], p[1], r); prev = p; doneD = dd; }
        if (k < 1) requestAnimationFrame(tick); else if (done) done();
      };
      requestAnimationFrame(tick);
    }
    return { wipe, sweep, w, h };
  }

  function bodyGlass() {
    // 1) the total is wiped out of a fogged pane when it scrolls into view
    const fw = $('#fogwipe'), g1 = fw && $('.fogwipe-glass', fw);
    if (g1) {
      const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; io.disconnect();
        const p = GlassPane(g1), { w, h } = p, r = h * .34;
        p.sweep([[-r * .4, h * .3], [w + r * .4, h * .26], [w + r * .2, h * .72], [-r * .4, h * .78]], r, 1500);
      }, { rootMargin: '0px 0px -25% 0px' });
      io.observe(fw);
    }
    // 2) frosted partition over the doctor photo: one finger stroke already wiped, hover/drag to wipe more
    const fr = $('.doc-frost');
    if (fr) {
      const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; io.disconnect();
        const p = GlassPane(fr), { w, h } = p, r = Math.max(16, w * .13);
        p.sweep([[w * .15, h * .3], [w * .95, h * .36], [w * .3, h * .5], [w * 1.05, h * .55]], r, 1400);
        let last = null;
        fr.addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse' && !e.buttons) return;
          const b = fr.getBoundingClientRect(), x = (e.clientX - b.left) * w / b.width, y = (e.clientY - b.top) * h / b.height;
          if (last) p.wipe(last[0], last[1], x, y, r * .8); last = [x, y];
        });
        fr.addEventListener('pointerleave', () => { last = null; });
      }, { rootMargin: '0px 0px -15% 0px' });
      io.observe(fr);
    }
  }

  /* =========================================================
     Page
     ========================================================= */
  function header() {
    const hd = $('#hd'), fv = $('#fv'), fl = $('#floatCta'), res = $('#reserve');
    const on = () => {
      const y = scrollY, h = fv.offsetHeight;
      hd.classList.toggle('is-solid', y > 40);
      const r = res.getBoundingClientRect();
      fl.classList.toggle('on', y > h * .9 && r.top > innerHeight * .9);
    };
    addEventListener('scroll', on, { passive: true }); on();
    const btn = $('#menuBtn'), nav = $('#gnav');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
      nav.classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : '';
    });
    $$('a', nav).forEach(a => a.addEventListener('click', () => {
      if (btn.getAttribute('aria-expanded') === 'true') btn.click();
    }));
  }

  function reveals() {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (el.classList.contains('wipe')) el.classList.add('in');
      if (el.id === 'cycle') el.classList.add('run');
      if (el.classList.contains('steps')) el.style.setProperty('--p', '100%');
      io.unobserve(el);
    }), { rootMargin: '0px 0px -18% 0px' });
    $$('.wipe, #cycle, .steps').forEach(el => io.observe(el));
  }

  function plans() {
    const P = {
      body: { label: '全身（顔・VIOを除く）5回', total: 79800, list: '腕・ワキ・胸・お腹・背中・うなじ・ヒップ・脚（手足の甲・指を含む）' },
      vio: { label: '全身＋VIO（顔を除く）5回', total: 109800, list: '全身の範囲に加えて、VIO（ビキニライン・Iライン・Oライン）' },
      all: { label: '全身＋顔＋VIO 5回', total: 139800, list: '全身の範囲に加えて、VIOと顔（額・頬・鼻下・あご・もみあげ）' }
    };
    const plan = $('#plan'), tot = $('#prTotal'), per = $('#prPer'), lab = $('#prLabel'), list = $('#bmList');
    let cur = 79800, anim = 0;
    const fmt = n => Math.round(n).toLocaleString('ja-JP');
    $$('input[name="plan"]').forEach(r => r.addEventListener('change', () => {
      const p = P[r.value]; if (!p) return;
      plan.dataset.plan = r.value; lab.textContent = p.label; list.textContent = p.list;
      const from = cur, to = p.total, t0 = performance.now(); cancelAnimationFrame(anim);
      const tick = now => {
        const k = reduce ? 1 : clamp((now - t0) / 600, 0, 1), v = from + (to - from) * ease(k);
        cur = v;                                   // keep the live value: a mid-animation switch starts from here
        tot.textContent = fmt(v); per.textContent = fmt(v / 5);
        if (k < 1) anim = requestAnimationFrame(tick); else cur = to;
      };
      anim = requestAnimationFrame(tick);
    }));
  }

  function form() {
    const box = $('#dates'), f = $('#resForm'), done = $('#resDone');
    const wd = ['日', '月', '火', '水', '木', '金', '土'];
    const d = new Date(); let n = 0, html = '';
    d.setDate(d.getDate() + 1);
    while (n < 7) {
      if (d.getDay() !== 3) {
        const v = `${d.getMonth() + 1}/${d.getDate()}`;
        html += `<label><input type="radio" name="date" value="${v}"${n === 0 ? ' checked' : ''}><span><small>${d.getMonth() + 1}月</small><b>${d.getDate()}</b><small>${wd[d.getDay()]}曜</small></span></label>`;
        n++;
      }
      d.setDate(d.getDate() + 1);
    }
    box.innerHTML = html;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const miss = [];
      [['name', 'お名前'], ['tel', '電話番号']].forEach(([k, label]) => {
        const el = f[k], ng = !el.value.trim() || (k === 'tel' && !/^[0-9０-９\-－ ]{10,14}$/.test(el.value.trim()));
        el.setAttribute('aria-invalid', ng ? 'true' : 'false');
        if (ng) miss.push(label);
      });
      done.hidden = false;
      if (miss.length) {
        done.className = 'res-err';
        done.textContent = `${miss.join('と')}を入力してください（電話番号は数字とハイフンで10〜14桁）。`;
        f[miss[0] === 'お名前' ? 'name' : 'tel'].focus();
        return;
      }
      done.className = 'res-done';
      const date = (f.querySelector('input[name="date"]:checked') || {}).value || '';
      done.textContent = `${date} ${f.time.value} で受け付けました……と表示するデモです。このサンプルでは実際の予約・送信は行われません。`;
    });
  }

  header(); reveals(); plans(); form(); bodyGlass(); FogGlass();
})();
