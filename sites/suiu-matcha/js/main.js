/* 翠雨 SUIU — interactions */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeO = t => 1 - Math.pow(1 - t, 3);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------- FV：抹茶の粉で文字を描く ---------- */
  const fv = $('#fv'), stage = $('#fvStage'), canvas = $('#fvCanvas');
  const ctx = canvas.getContext('2d');
  const COLORS = ['#f4f7e4', '#d9e6ac', '#b4cf74', '#8fb04f'];
  let W = 0, H = 0, dpr = 1, parts = [], loose = [], B = { k: .5, cx: 0, cy: 0, ax: 0, ay: 0 };
  let pTarget = 0, p = 0, mx = 0, my = 0, tmx = 0, tmy = 0, px = -9999, py = -9999, pActive = false;
  let t0 = 0, running = false, visible = true, lastEmit = 0;

  function build() {
    const r = stage.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mobile = W < 760;
    const s = mobile ? Math.min(W * .46, H * .26) : Math.min(H * .5, W * .27);
    const g = mobile
      ? [['抹', W * .42, H * .36], ['茶', W * .62, H * .53]]
      : [['抹', W * .5 - s * .5, H * .44], ['茶', W * .5 + s * .52, H * .56]];
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.font = `800 ${s}px "Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif`;
    g.forEach(([ch, x, y]) => o.fillText(ch, x, y));
    const data = o.getImageData(0, 0, W, H).data;
    let area = 0;
    for (let i = 3; i < data.length; i += 16) if (data[i] > 128) area += 4;
    const N = mobile ? 5200 : 11000;
    const step = Math.max(2, Math.sqrt(area / N));
    // 完成形（ポスター構図）での位置
    B.k = mobile ? .62 : .5;
    B.ax = W * .5; B.ay = mobile ? H * .445 : H * .5;
    B.cx = mobile ? W * .42 : W * .47; B.cy = mobile ? H * .245 : H * .245;
    const old = parts; parts = [];
    let minX = W, maxX = 0;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
      const xi = Math.round(x + (Math.random() - .5) * step), yi = Math.round(y + (Math.random() - .5) * step);
      if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
      if (data[(yi * W + xi) * 4 + 3] > 128) {
        minX = Math.min(minX, xi); maxX = Math.max(maxX, xi);
        parts.push({ ax: xi, ay: yi, x: xi + (Math.random() - .5) * 90, y: -20 - Math.random() * H * .7, vx: 0, vy: 0,
          c: Math.random() < .5 ? 0 : Math.random() < .55 ? 1 : Math.random() < .6 ? 2 : 3,
          sz: step * (.75 + Math.random() * .7), a: Math.random() * Math.PI * 2, d: 60 + Math.random() * 220, delay: 0 });
      }
    }
    const span = Math.max(1, maxX - minX);
    parts.forEach(q => { q.delay = 500 + ((q.ax - minX) / span) * 900 + Math.random() * 1300; });
    if (old.length) parts.forEach(q => { q.delay = 0; q.x = q.ax; q.y = q.ay; });
    // 「フェア」の位置
    const cha = g[1], fx = B.cx + (cha[1] + s * .56 - B.ax) * B.k, fy = B.cy + (cha[2] - s * .62 - B.ay) * B.k;
    stage.style.setProperty('--fx', fx + 'px'); stage.style.setProperty('--fy', fy + 'px');
    if (reduce) { parts.forEach(q => { q.x = q.ax; q.y = q.ay; q.delay = 0; }); draw(performance.now()); }
  }

  function emit(x, y, n, spread, up) {
    for (let i = 0; i < n && loose.length < 900; i++) {
      loose.push({ x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread * .4,
        vx: (Math.random() - .5) * (up ? 5 : 1.2), vy: up ? -Math.random() * 4 : Math.random() * 1.5,
        c: (Math.random() * 4) | 0, sz: 1 + Math.random() * 2.2, life: 1 });
    }
  }

  function draw(now) {
    const t = now - t0;
    p = lerp(p, pTarget, .09); mx = lerp(mx, tmx, .06); my = lerp(my, tmy, .06);
    const d = easeIO(seg(p, .04, .46)), s = easeO(seg(p, .26, .74)), c = seg(p, .68, .88), m = easeIO(seg(p, .06, .62));
    const st = stage.style;
    st.setProperty('--p', p.toFixed(4)); st.setProperty('--d', d.toFixed(4)); st.setProperty('--s', s.toFixed(4)); st.setProperty('--c', c.toFixed(4));
    st.setProperty('--mx', mx.toFixed(3)); st.setProperty('--my', my.toFixed(3));

    ctx.clearRect(0, 0, W, H);
    const scat = Math.sin(Math.PI * m), k = lerp(1, B.k, m), ox = lerp(B.ax, B.cx, m), oy = lerp(B.ay, B.cy, m);
    const intro = t < 5200, sk = intro ? .016 : .07, damp = intro ? .9 : .8, R = 120, R2 = R * R;
    const buckets = [[], [], [], []];
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      if (t < q.delay) continue;
      const wob = Math.sin(t * .0012 + q.a) * scat;
      const tx = ox + (q.ax - B.ax) * k + Math.cos(q.a) * q.d * scat + wob * 14 + mx * -8;
      const ty = oy + (q.ay - B.ay) * k + Math.sin(q.a) * q.d * scat * .7 + scat * 40;
      q.vx += (tx - q.x) * sk; q.vy += (ty - q.y) * sk;
      if (pActive) {
        const dx = q.x - px, dy = q.y - py, dd = dx * dx + dy * dy;
        if (dd < R2 && dd > .01) { const f = (1 - dd / R2) * 5.5, inv = 1 / Math.sqrt(dd); q.vx += dx * inv * f; q.vy += dy * inv * f + f * .25; }
      }
      q.vx *= damp; q.vy *= damp; q.x += q.vx; q.y += q.vy;
      buckets[q.c].push(q);
    }
    for (let b = 0; b < 4; b++) {
      ctx.fillStyle = COLORS[b]; ctx.globalAlpha = b === 3 ? .9 : 1;
      const arr = buckets[b];
      for (let i = 0; i < arr.length; i++) { const q = arr[i], z = q.sz * lerp(1, .62, m); ctx.fillRect(q.x - z / 2, q.y - z / 2, z, z); }
    }
    // 降る抹茶
    if (!reduce && Math.random() < .5 && p < .9) emit(Math.random() * W, -6, 1, 10, false);
    for (let i = loose.length - 1; i >= 0; i--) {
      const q = loose[i];
      q.vy += .045; q.vx += Math.sin(t * .002 + i) * .012; q.vx *= .985; q.x += q.vx; q.y += q.vy; q.life -= .0035;
      if (q.y > H + 10 || q.life <= 0) { loose.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, q.life * 1.6) * .8; ctx.fillStyle = COLORS[q.c]; ctx.fillRect(q.x, q.y, q.sz, q.sz);
    }
    ctx.globalAlpha = 1;
    if (!document.body.classList.contains('is-settled') && t > 5200) document.body.classList.add('is-settled');
  }

  function loop(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(loop);
  }
  function setRun() {
    const should = visible && !document.hidden && !reduce;
    if (should && !running) { running = true; requestAnimationFrame(loop); }
    else if (!should) running = false;
  }
  function onScroll() {
    const r = fv.getBoundingClientRect(), total = r.height - innerHeight;
    pTarget = clamp(-r.top / total);
    if (reduce) { p = pTarget; draw(performance.now()); }
  }

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top; pActive = true;
    tmx = (px / W - .5) * 2; tmy = (py / H - .5) * 2;
    const now = performance.now();
    if (e.pointerType === 'mouse' && now - lastEmit > 24) { emit(px, py + 12, 2, 46, false); lastEmit = now; }
  });
  stage.addEventListener('pointerleave', () => { pActive = false; tmx = tmy = 0; });
  stage.addEventListener('pointerdown', e => {
    const r = stage.getBoundingClientRect();
    emit(e.clientX - r.left, e.clientY - r.top, 90, 70, true);
    if (e.pointerType !== 'mouse') { px = e.clientX - r.left; py = e.clientY - r.top; pActive = true; setTimeout(() => { pActive = false; }, 500); }
  });

  let rw = 0;
  addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; build(); layoutCraft(); onScroll(); });
  addEventListener('scroll', () => { onScroll(); onScrollRest(); }, { passive: true });
  document.addEventListener('visibilitychange', setRun);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; setRun(); }).observe(fv);

  // CMの終盤の粉を受け継ぎ、実際の見出しの粒子を中央から組み直す。
  document.addEventListener('reel:pour', () => {
    if (reduce || !parts.length || pTarget > .02) return;
    t0 = performance.now();
    for (const q of parts) {
      q.delay = Math.random() * 360;
      q.x = W * .5 + (q.ax - W * .5) * 1.45 + (Math.random() - .5) * W * .52;
      q.y = H * .55 + (Math.random() - .5) * H * .65;
      q.vx = (Math.random() - .5) * 4;
      q.vy = -Math.random() * 6;
    }
  }, { once: true });

  function start() {
    rw = innerWidth; build(); t0 = performance.now();
    document.body.classList.add('is-ready');
    onScroll(); if (pTarget > .02) { p = pTarget; parts.forEach(q => { q.delay = 0; }); }
    setRun();
  }
  const fontReady = document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load('800 120px "Shippori Mincho"', '抹茶'), new Promise(r => setTimeout(r, 2500))])
    : Promise.resolve();
  fontReady.then(start, start);

  /* ---------- カーソル ---------- */
  const cursor = $('.cursor');
  if (fine && cursor) {
    let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
    const dot = cursor.firstElementChild, ring = cursor.lastElementChild;
    addEventListener('pointermove', e => {
      cx = e.clientX; cy = e.clientY;
      const el = e.target.closest ? e.target : null;
      cursor.classList.toggle('is-link', !!(el && el.closest('a,button')));
      cursor.classList.toggle('is-sift', !!(el && el.closest('.fv-stage') && !el.closest('a,button')));
    }, { passive: true });
    (function tick() {
      rx = lerp(rx, cx, .16); ry = lerp(ry, cy, .16);
      dot.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
      ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      requestAnimationFrame(tick);
    })();
  }

  /* ---------- ヘッダー / メニュー ---------- */
  const header = $('#header'), gnav = $('#gnav'), menuBtn = $('#menuBtn');
  const lights = $$('.paper, .lineup');
  let lastY = 0;
  function setMenu(open) {
    gnav.classList.toggle('is-open', open); header.classList.toggle('is-menu', open);
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  gnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- 横スクロール（手しごと） ---------- */
  const craft = $('#craft'), track = $('#craftTrack'), bar = $('#craftBar');
  let craftDist = 0;
  function layoutCraft() {
    if (innerWidth <= 900) { craft.style.height = ''; craftDist = 0; track.style.transform = ''; return; }
    craftDist = Math.max(0, track.scrollWidth - innerWidth);
    craft.style.height = innerHeight + craftDist + 'px';
  }

  /* ---------- パララックス ---------- */
  const paras = $$('[data-parallax]');
  function onScrollRest() {
    const y = scrollY, vh = innerHeight;
    const fvEnd = fv.offsetTop + fv.offsetHeight - vh;
    header.classList.toggle('is-hide', y > fvEnd + 200 && y > lastY && !gnav.classList.contains('is-open'));
    lastY = y;
    let light = false;
    for (const el of lights) { const r = el.getBoundingClientRect(); if (r.top < 48 && r.bottom > 48) { light = true; break; } }
    header.classList.toggle('is-light', light);
    if (craftDist) {
      const r = craft.getBoundingClientRect(), q = clamp(-r.top / (r.height - vh));
      track.style.transform = `translate3d(${-q * craftDist}px,0,0)`;
      bar.style.transform = `scaleX(${q})`;
    }
    if (!reduce) for (const el of paras) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.parallax);
      el.style.translate = `0 ${off.toFixed(1)}px`;
    }
  }

  /* ---------- 表示演出 ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: .08 });
  $$('[data-reveal],[data-clip]').forEach((el, i) => { el.style.transitionDelay = (el.matches('.item') ? (i % 3) * .12 : 0) + 's'; io.observe(el); });
  // 横スクロール内の画像は横方向でも検知する
  const concept = $('#concept');
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { concept.classList.add('is-seen'); ob.disconnect(); } }, { threshold: .2 }).observe(concept);

  addEventListener('load', () => { layoutCraft(); onScrollRest(); });
  layoutCraft(); onScrollRest();
})();
