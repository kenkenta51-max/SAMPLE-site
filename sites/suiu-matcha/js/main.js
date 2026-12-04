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

  document.documentElement.classList.add('js');
  const rnd = Math.random, TAU = Math.PI * 2;
  const COL_L = ['#f4f7e4', '#d9e6ac', '#b4cf74', '#8fb04f'];   // 暗い面に降る粉
  const COL_D = ['#3f5f2a', '#5f7f33', '#7c9e3f', '#9dbb58'];   // 明るい面に降る粉

  /* ---------- カーソル ---------- */
  const cursor = $('.cursor');
  if (fine && cursor) {
    let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
    const dot = cursor.firstElementChild, ring = cursor.lastElementChild;
    addEventListener('pointermove', e => {
      cx = e.clientX; cy = e.clientY;
      const el = e.target.closest ? e.target : null;
      cursor.classList.toggle('is-link', !!(el && el.closest('a,button,.tick,input')));
      cursor.classList.toggle('is-sift', !!(el && el.closest('.fv-stage,.sift,.mill,[data-brush],[data-cut]') && !el.closest('a,button')));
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
  const tones = $$('[data-tone]');
  let lastY = 0;
  function setMenu(open) {
    gnav.classList.toggle('is-open', open); header.classList.toggle('is-menu', open);
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  gnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* =========================================================
     降る・積もる：ページ全体に降りつづける粉と、場面の床に積もる粉
     ========================================================= */
  const dust = $('#dust'), dctx = dust.getContext('2d');
  const BIN = 3, floors = $$('[data-floor]').map((el, i) => ({ el, h: null, y: 0, vis: false, seed: i * 97 + 13 }));
  let DW = 0, DH = 0, dparts = [], dustOn = false, dustRun = false;
  let season = { speed: 1, size: 1, snow: 0 };
  let gx = -999, gy = -999, gvx = 0, gvy = 0, gMoved = 0;
  const hash = n => { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); };
  function sizeDust() {
    DW = innerWidth; DH = innerHeight;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    dust.width = DW * d; dust.height = DH * d; dctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.ceil(DW / BIN) + 2;
    floors.forEach(f => {
      f.h = new Float32Array(n);
      for (let i = 0; i < n; i++) f.h[i] = Math.max(2, 10 + 8 * Math.sin(i * .021 + f.seed) + 6 * Math.sin(i * .057 + f.seed * 2) + 4 * Math.sin(i * .13 + f.seed * 3) + hash(i + f.seed) * 3);
    });
  }
  function puff(x, y, n, spread, vx, vy) {
    for (let i = 0; i < n && dparts.length < 700; i++) dparts.push({ x: x + (rnd() - .5) * spread, y: y + (rnd() - .5) * spread * .5, vx: vx + (rnd() - .5) * 1.6, vy: vy - rnd() * 1.5, c: (rnd() * 4) | 0, sz: 1 + rnd() * 2, amb: false });
  }
  addEventListener('pointermove', e => { gvx = e.clientX - gx; gvy = e.clientY - gy; gx = e.clientX; gy = e.clientY; gMoved = 6; }, { passive: true });
  function dustFrame(t) {
    if (!dustRun) return;
    dctx.clearRect(0, 0, DW, DH);
    if (dparts.length < Math.min(230, DW * .14) && rnd() < Math.min(.42, DW * .0003) * season.speed) dparts.push({ x: rnd() * DW, y: -4, vx: (rnd() - .5) * .3, vy: .5 + rnd() * .8, c: (rnd() * 4) | 0, sz: (1 + rnd() * 1.8) * season.size, amb: true });
    for (const f of floors) { f.y = f.el.getBoundingClientRect().top; f.vis = f.y > -4 && f.y < DH + 80; }
    const bands = []; for (const el of tones) { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < DH && el.dataset.tone === 'light') bands.push(r.top, r.bottom); }
    // 払う
    if (gMoved > 0) {
      gMoved--;
      const sp = Math.min(1, Math.hypot(gvx, gvy) / 14 + .25), R = 38;
      for (const f of floors) {
        if (!f.vis || gy < f.y - 84 || gy > f.y + 16) continue;
        const b0 = Math.max(0, ((gx - R) / BIN) | 0), b1 = Math.min(f.h.length - 1, ((gx + R) / BIN) | 0);
        for (let b = b0; b <= b1; b++) {
          const dx = Math.abs(b * BIN - gx), top = f.y - f.h[b];
          if (gy < top - 26) continue;
          const dh = Math.min(f.h[b] - 1, 3 * (1 - dx / R) * sp);
          if (dh > 0) { f.h[b] -= dh; if (dh > .5 && rnd() < .45) puff(b * BIN, top, 1, 4, gvx * .25, -1 - rnd() * 2); }
        }
      }
    }
    const term = 2.4 * season.speed + .6;
    for (let i = dparts.length - 1; i >= 0; i--) {
      const p = dparts[i];
      p.vy += .04 * season.speed; if (p.amb && p.vy > term) p.vy = term;
      p.vx *= .985; p.x += p.vx + Math.sin(t * .0012 + i) * .18 * (1 + season.snow); p.y += p.vy;
      let dead = p.y > DH + 6 || p.x < -20 || p.x > DW + 20;
      if (!dead && p.vy > 0) for (const f of floors) {
        if (!f.vis) continue;
        const b = Math.round(p.x / BIN); if (b < 0 || b >= f.h.length) continue;
        const surf = f.y - f.h[b];
        if (p.y >= surf && p.y - p.vy <= surf + 8) {
          if (f.h[b] < 58) { f.h[b] += .34; if (b > 0) f.h[b - 1] += .17; if (b < f.h.length - 1) f.h[b + 1] += .17; }
          dead = true; break;
        }
      }
      if (dead) { dparts.splice(i, 1); continue; }
      let onLight = false; for (let b = 0; b < bands.length; b += 2) if (p.y > bands[b] && p.y < bands[b + 1]) { onLight = true; break; }
      dctx.fillStyle = onLight ? COL_D[p.c] : season.snow && p.amb && p.c < 2 ? '#f4f7e4' : (p.c < 2 ? COL_L[p.c + 1] : COL_L[p.c]);
      dctx.fillRect(p.x, p.y, p.sz, p.sz);
    }
    for (const f of floors) {
      if (!f.vis) continue;
      const h = f.h, n = h.length;
      for (let i = 0; i < n - 1; i++) { const d = h[i] - h[i + 1]; if (d > 1.7) { h[i] -= .3; h[i + 1] += .3; } else if (d < -1.7) { h[i] += .3; h[i + 1] -= .3; } }
      dctx.fillStyle = '#86a84f'; dctx.beginPath(); dctx.moveTo(0, f.y + 1);
      for (let i = 0; i < n; i++) dctx.lineTo(i * BIN, f.y - h[i]);
      dctx.lineTo(DW, f.y + 1); dctx.closePath(); dctx.fill();
      for (let k = 0; k < 4; k++) {
        dctx.fillStyle = ['#d9e6ac', '#b4cf74', '#6f9340', '#5f7f33'][k];
        for (let i = k; i < n; i += 2) {
          const r1 = hash(i * 3.1 + f.seed + k * 17), r2 = hash(i * 7.3 + f.seed * 3 + k * 29);
          dctx.fillRect(i * BIN + r2 * 3, f.y - h[i] * (k === 0 ? 1.02 : r1) - (k === 0 ? r2 * 2 : 0), 1.7, 1.7);
        }
      }
    }
    requestAnimationFrame(dustFrame);
  }
  function setDust() {
    const should = dustOn && !document.hidden && !reduce;
    if (should && !dustRun) { dustRun = true; requestAnimationFrame(dustFrame); }
    else if (!should && dustRun) { dustRun = false; dctx.clearRect(0, 0, DW, DH); }
  }
  document.addEventListener('visibilitychange', setDust);

  /* ---------- 降る：見出しは粉が降って文字になる ---------- */
  function splitTitle(h) {
    const label = h.textContent.replace(/\s+/g, '');
    const nodes = [...h.childNodes]; h.textContent = ''; h.setAttribute('aria-label', label);
    nodes.forEach(n => {
      if (n.nodeType === 3) [...n.textContent.trim()].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true'); h.appendChild(s); });
      else h.appendChild(n);
    });
  }
  function powderTitle(h) {
    if (reduce) { h.classList.add('is-inked'); return; }
    const head = h.closest('.scene-head'), tone = h.closest('[data-tone]').dataset.tone;
    const hr = head.getBoundingClientRect(), tr = h.getBoundingClientRect();
    const padT = 190, pad = 26, cw = Math.ceil(tr.width + pad * 2), ch = Math.ceil(tr.height + padT + pad);
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const cv = document.createElement('canvas'); cv.className = 'powder-cv';
    cv.style.cssText = `left:${tr.left - hr.left - pad}px;top:${tr.top - hr.top - padT}px;width:${cw}px;height:${ch}px`;
    cv.width = cw * d; cv.height = ch * d; head.appendChild(cv);
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
    const cs = getComputedStyle(h), fs = parseFloat(cs.fontSize), vertical = cs.writingMode.startsWith('vertical');
    const off = document.createElement('canvas'); off.width = cw; off.height = ch;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff';
    $$('.ch', h).forEach(s => {
      const r = s.getBoundingClientRect(); let x = r.left - tr.left + pad + r.width / 2, y = r.top - tr.top + padT + r.height / 2;
      if (vertical && '、。'.includes(s.textContent)) { x += fs * .6; y -= fs * .6; }
      o.fillText(s.textContent, x, y);
    });
    const data = o.getImageData(0, 0, cw, ch).data; let area = 0;
    for (let i = 3; i < data.length; i += 16) if (data[i] > 128) area += 4;
    const step = Math.max(1.6, Math.sqrt(area / (innerWidth < 760 ? 1500 : 2600))), ps = [], cols = tone === 'light' ? COL_D : COL_L;
    for (let y = padT - 4; y < ch; y += step) for (let x = 0; x < cw; x += step) {
      const xi = Math.round(x + (rnd() - .5) * step), yi = Math.round(y + (rnd() - .5) * step);
      if (xi < 0 || yi < 0 || xi >= cw || yi >= ch || data[(yi * cw + xi) * 4 + 3] < 129) continue;
      ps.push({ ax: xi, ay: yi, x: xi + (rnd() - .5) * 50, y: -10 - rnd() * 150, vx: 0, vy: 0, c: (rnd() * 4) | 0, sz: step * (.8 + rnd() * .6), delay: rnd() * 700 + (1 - xi / cw) * 500 });
    }
    const t0 = performance.now(); let inked = false;
    (function frame(now) {
      const t = now - t0; c.clearRect(0, 0, cw, ch);
      const k = t < 1900 ? .02 : .09, dm = t < 1900 ? .88 : .78;
      for (const p of ps) {
        if (t < p.delay) continue;
        p.vx += (p.ax - p.x) * k; p.vy += (p.ay - p.y) * k; p.vx *= dm; p.vy *= dm; p.x += p.vx; p.y += p.vy;
        c.fillStyle = cols[p.c]; c.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
      }
      if (t > 2500 && !inked) { inked = true; h.classList.add('is-inked'); cv.style.opacity = 0; }
      if (t < 3700) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  const titles = $$('[data-powder]'); titles.forEach(splitTitle);
  const titleIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; titleIO.unobserve(e.target);
    const h = e.target, go = () => powderTitle(h);
    document.fonts && document.fonts.load ? Promise.race([document.fonts.load(`500 40px "Shippori Mincho"`, h.getAttribute('aria-label')), new Promise(r => setTimeout(r, 1500))]).then(go, go) : go();
  }), { threshold: .35 });
  titles.forEach(h => titleIO.observe(h));

  /* ---------- 降る：本文・図版 ---------- */
  const fallIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); fallIO.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: .1 });
  $$('[data-fall]').forEach(el => { const sib = [...el.parentElement.children].filter(c => c.hasAttribute('data-fall')); if (!el.style.getPropertyValue('--i') && sib.length > 1 && !el.closest('.notes')) el.style.setProperty('--i', Math.min(4, sib.indexOf(el))); fallIO.observe(el); });
  $$('[data-rain]').forEach(el => { [...el.children].forEach((p, i) => p.style.setProperty('--i', i)); fallIO.observe(el); });

  /* ---------- 払う：粉をかぶった写真 ---------- */
  $$('[data-brush]').forEach(fig => {
    const cv = $('canvas', fig); if (reduce) { cv.remove(); return; }
    const c = cv.getContext('2d'); let w = 0, h = 0, done = false, timer = 0, lx = null, ly = null;
    function paint() {
      const r = cv.getBoundingClientRect(); w = cv.width = Math.round(r.width); h = cv.height = Math.round(r.height);
      c.fillStyle = '#7c9e3f'; c.fillRect(0, 0, w, h);
      const n = w * h / 10;
      for (let i = 0; i < n; i++) { c.fillStyle = (i & 1 ? COL_L : COL_D)[(rnd() * 4) | 0]; c.globalAlpha = .35 + rnd() * .5; const s = 1 + rnd() * 2.6; c.fillRect(rnd() * w, rnd() * h, s, s); }
      c.globalAlpha = 1;
    }
    function erase(x, y, r) {
      c.globalCompositeOperation = 'destination-out';
      const g = c.createRadialGradient(x, y, r * .25, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
    }
    function sweep() {
      if (done) return; done = true; const t0 = performance.now(), D = 1700;
      (function f(now) {
        const q = (now - t0) / D, x = -80 + (w + 160) * q;
        for (let y = -20; y < h + 40; y += 34) erase(x + Math.sin(y * .02 + q * 6) * 50, y, 90);
        if (rnd() < .6) { const r = cv.getBoundingClientRect(); puff(r.left + x, r.top + rnd() * h, 2, 20, 2.5, -1); }
        if (q < 1) requestAnimationFrame(f); else cv.style.opacity = 0;
      })(t0);
    }
    const arm = ms => { clearTimeout(timer); timer = setTimeout(sweep, ms); };
    cv.addEventListener('pointermove', e => {
      if (done) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (lx !== null) { const dist = Math.hypot(x - lx, y - ly), n = Math.max(1, (dist / 18) | 0); for (let i = 1; i <= n; i++) erase(lerp(lx, x, i / n), lerp(ly, y, i / n), 62); }
      lx = x; ly = y; if (rnd() < .5) puff(e.clientX, e.clientY, 2, 30, (rnd() - .5) * 3, -1.5); arm(3200);
    });
    cv.addEventListener('pointerleave', () => { lx = ly = null; });
    paint(); fig._repaint = () => { if (!done) paint(); };
    new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); arm(2800); } }, { threshold: .5 }).observe(fig);
  });

  /* ---------- 石臼 ---------- */
  const mill = $('#mill'), millCv = $('#millCanvas');
  let millAng = 0, millVel = .0025, millTotal = 0, millDrag = false, millLast = 0, millVis = false;
  (function drawMill() {
    const m = millCv.getContext('2d'), S = millCv.width, R = S / 2; m.translate(R, R);
    m.fillStyle = '#6f9340'; m.beginPath(); m.arc(0, 0, R, 0, TAU); m.fill();
    for (let i = 0; i < 5200; i++) { const a = rnd() * TAU, r = R * (.9 + rnd() * .1); m.fillStyle = COL_L[(rnd() * 4) | 0]; m.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2.4, 2.4); }
    const sr = R * .915, g = m.createRadialGradient(-R * .2, -R * .25, R * .1, 0, 0, sr); g.addColorStop(0, '#666e68'); g.addColorStop(1, '#343a36');
    m.fillStyle = g; m.beginPath(); m.arc(0, 0, sr, 0, TAU); m.fill();
    m.save(); m.beginPath(); m.arc(0, 0, sr, 0, TAU); m.clip();
    for (let i = 0; i < 16000; i++) { m.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.16)'; m.fillRect((rnd() - .5) * S, (rnd() - .5) * S, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let s = 0; s < 8; s++) {
      m.save(); m.rotate(s * TAU / 8); m.beginPath(); m.moveTo(0, 0); m.arc(0, 0, sr, 0, TAU / 8); m.closePath(); m.clip();
      for (let j = 0; j < 9; j++) { const y = j * sr * .085 + 6; m.strokeStyle = 'rgba(0,0,0,.42)'; m.lineWidth = 3.4; m.beginPath(); m.moveTo(0, y); m.lineTo(sr, y); m.stroke(); m.strokeStyle = 'rgba(255,255,255,.07)'; m.lineWidth = 1.2; m.beginPath(); m.moveTo(0, y + 3); m.lineTo(sr, y + 3); m.stroke(); }
      m.restore();
    }
    m.restore();
    m.strokeStyle = 'rgba(255,255,255,.14)'; m.lineWidth = 5; m.beginPath(); m.arc(0, 0, sr - 3, 0, TAU); m.stroke();
    m.fillStyle = '#0b100c'; m.beginPath(); m.arc(0, 0, R * .1, 0, TAU); m.fill();
    m.strokeStyle = '#b08d57'; m.lineWidth = 2; m.beginPath(); m.arc(0, 0, R * .1, 0, TAU); m.stroke();
    const px = sr * .8, wg = m.createRadialGradient(px - 6, -6, 2, px, 0, R * .075); wg.addColorStop(0, '#c9a878'); wg.addColorStop(1, '#6b5237');
    m.fillStyle = 'rgba(0,0,0,.4)'; m.beginPath(); m.arc(px + 5, 7, R * .075, 0, TAU); m.fill();
    m.fillStyle = wg; m.beginPath(); m.arc(px, 0, R * .07, 0, TAU); m.fill();
    const ph = new Image(); ph.onload = () => { m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, S, S); m.drawImage(ph, 0, 0, S, S); }; ph.src = 'assets/img/milltop.webp';
  })();
  const millTurns = $('#millTurns'), millGram = $('#millGram');
  const angAt = e => { const r = mill.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  mill.addEventListener('pointerdown', e => { millDrag = true; millLast = angAt(e); mill.setPointerCapture(e.pointerId); mill.classList.add('is-used'); });
  mill.addEventListener('pointermove', e => {
    if (!millDrag) return; const a = angAt(e); let d = a - millLast; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    millLast = a; millAng += d; millTotal += Math.abs(d); millVel = lerp(millVel, d, .5);
  });
  const millUp = () => { millDrag = false; };
  mill.addEventListener('pointerup', millUp); mill.addEventListener('pointercancel', millUp);
  mill.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); millVel += e.key === 'ArrowRight' ? .09 : -.09; mill.classList.add('is-used'); } });
  new IntersectionObserver(es => { millVis = es[0].isIntersecting; if (millVis) requestAnimationFrame(millFrame); }).observe(mill);
  function millFrame() {
    if (!millVis) return;
    const used = mill.classList.contains('is-used');
    if (!millDrag) { millAng += millVel; if (used) { millTotal += Math.abs(millVel); millVel *= .972; if (Math.abs(millVel) < .0004) millVel = 0; } }
    millCv.style.transform = `rotate(${millAng}rad)`;
    const sp = Math.abs(millVel);
    if (sp > .004 && !reduce) {
      const r = mill.getBoundingClientRect(), n = Math.min(4, 1 + sp * 30) | 0;
      for (let i = 0; i < n; i++) { const a = rnd() * TAU; puff(r.left + r.width / 2 + Math.cos(a) * r.width * .49, r.top + r.height / 2 + Math.sin(a) * r.height * .49, 1, 4, Math.cos(a) * .8, Math.sin(a) * .8 + .5); }
    }
    millTurns.textContent = Math.floor(millTotal / TAU);
    millGram.textContent = (millTotal / TAU * .012).toFixed(3);
    requestAnimationFrame(millFrame);
  }

  /* ---------- 石臼の時計 ---------- */
  const gauge = $('#gauge'), gaugeNum = $('#gaugeNum'), pageT0 = performance.now();
  const grams = () => (performance.now() - pageT0) / 1000 * 40 / 3600 + millTotal / TAU * .012;
  const kan = n => { const k = '〇一二三四五六七八九'; if (n < 10) return k[n]; if (n < 20) return '十' + (n % 10 ? k[n % 10] : ''); return k[(n / 10) | 0] + '十' + (n % 10 ? k[n % 10] : ''); };
  const doneMill = $('#doneMill'), gaugeLeft = $('#gaugeLeft');
  function tickGauge() {
    const g = grams(); gaugeNum.textContent = g.toFixed(2);
    { const m = Math.ceil((4 - g) / 40 * 60); gaugeLeft.textContent = g >= 4 ? 'モンブランひとつ分、碾けました' : `モンブランひとつ分まで、あと${kan(m)}分`; }
    if (doneMill && !doneMill.closest('[hidden]')) {
      if (g >= 4) doneMill.innerHTML = `このページを開いてから、石臼が碾いたのは ${g.toFixed(2)} グラム。<br>モンブランひとつ分、碾けました。`;
      else { const s = Math.ceil((4 - g) / 40 * 3600), mm = Math.floor(s / 60), ss = s % 60; doneMill.innerHTML = `このページを開いてから、石臼が碾いたのは ${g.toFixed(2)} グラム。<br>モンブランひとつ分（四グラム）まで、あと${mm ? kan(mm) + '分' : ''}${kan(ss)}秒。`; }
    }
  }
  setInterval(tickGauge, 250);

  /* ---------- 品書き：巻物・濃さ・切る ---------- */
  const maki = $('#shina'), makiTrack = $('#makiTrack'), makiBar = $('#makiBar');
  let makiDist = 0;
  function layoutMaki() {
    if (innerWidth <= 900) { maki.style.height = ''; makiDist = 0; makiTrack.style.transform = ''; return; }
    makiTrack.style.transform = ''; makiDist = Math.max(0, makiTrack.scrollWidth - innerWidth);
    maki.style.height = innerHeight + makiDist + 'px';
  }
  const koi = $('#koiRange'), koiOut = $('#koiOut'), tz = $$('.tanzaku');
  const KOI_SAY = ['', 'さらりと。お茶を飲むように。', 'やわらかく。はじめての方に。', 'ほどよく。迷ったら、ここ。', 'しっかり。苦みが好きな方に。', 'とことん。店主は、ここです。'];
  function setKoi() {
    const v = +koi.value; maki.style.setProperty('--k', [0, 0, 0, 0, .66, .97][v]); maki.style.setProperty('--kg', [0, 0, .06, .16, .3, .1][v]); maki.dataset.tone = v >= 4 ? 'dark' : 'light';
    koiOut.textContent = KOI_SAY[v]; let best = null, bd = 9;
    tz.forEach(el => { const d = Math.abs(+el.dataset.koi - v); el.style.order = d; el.classList.toggle('is-dim', d >= 2); el.classList.remove('is-rec'); if (d < bd) { bd = d; best = el; } });
    best.classList.add('is-rec'); onScrollRest();
  }
  koi.addEventListener('input', setKoi);
  $$('[data-cut]').forEach(el => {
    let x = 112, raf = 0, cut = false; const btn = $('.cut-btn', el);
    const set = v => { x = v; el.style.setProperty('--x', v.toFixed(1)); };
    function to(target) {
      cancelAnimationFrame(raf); const from = x, t0 = performance.now(); el.classList.add('is-cutting');
      (function f(now) { const q = clamp((now - t0) / 650); set(lerp(from, target, easeIO(q))); if (q < 1) raf = requestAnimationFrame(f); else el.classList.remove('is-cutting'); })(t0);
      cut = target < 50; btn.textContent = cut ? '戻す' : '切る';
    }
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.target === btn) return; cancelAnimationFrame(raf); const r = el.getBoundingClientRect(); el.classList.add('is-cutting'); set(clamp((e.clientX - r.left) / r.width * 100, -14, 112)); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') to(x < 50 ? -14 : 112); });
    btn.addEventListener('click', e => { e.stopPropagation(); to(cut ? 112 : -14); });
    el.addEventListener('click', e => { if (e.target !== btn && !fine) to(cut ? 112 : -14); });
  });

  /* ---------- 暦 ---------- */
  const SEKKI = [['小寒', 1, 5], ['大寒', 1, 20], ['立春', 2, 4], ['雨水', 2, 19], ['啓蟄', 3, 5], ['春分', 3, 20], ['清明', 4, 4], ['穀雨', 4, 20], ['立夏', 5, 5], ['小満', 5, 21], ['芒種', 6, 5], ['夏至', 6, 21], ['小暑', 7, 7], ['大暑', 7, 22], ['立秋', 8, 7], ['処暑', 8, 23], ['白露', 9, 7], ['秋分', 9, 23], ['寒露', 10, 8], ['霜降', 10, 23], ['立冬', 11, 7], ['小雪', 11, 22], ['大雪', 12, 7], ['冬至', 12, 21]];
  const DISH = [
    { key: '冬', name: '焼き餅の抹茶ぜんざい', price: '880', img: 'assets/img/s_winter.webp', alt: '焼き餅と小豆をのせた抹茶ぜんざい', say: '冬は、点てた抹茶をそのまま椀に張ります。餅は注文を聞いてから焼くので、五分ください。焦げ目は、わざとです。', fx: { speed: .5, size: 1.5, snow: 1 } },
    { key: '春', name: '翠の桜餅', price: '480', img: 'assets/img/s_spring.webp', alt: '抹茶をふった道明寺の桜餅', say: '新茶がまだ届かない春は、去年の茶を片側にだけふります。葉は塩漬け。一緒に食べるかどうかは、毎年お客さんと揉めます。', fx: { speed: 1, size: 1, snow: 0 } },
    { key: '夏', name: 'あずき抹茶かき氷', price: '880', img: 'assets/img/kakigori.webp', alt: 'あずき抹茶かき氷', say: '碾きたての新茶で、蜜をつくります。氷は、口に入れる前に消えるくらい薄く。頭が痛くなったら、ごめんなさい。', fx: { speed: 1.75, size: .8, snow: 0 } },
    { key: '秋', name: '口切りの栗モンブラン', price: '1,080', img: 'assets/img/s_autumn.webp', alt: '栗をのせた濃茶のモンブラン', say: '蔵で夏を越した茶は、秋に角が取れます。壺の封を切る十一月が、茶の正月。栗は、てっぺんにひとつだけ。', fx: { speed: .85, size: 1.15, snow: 0 } }
  ];
  const seasonOf = i => (i >= 2 && i <= 7 ? 1 : i >= 8 && i <= 13 ? 2 : i >= 14 && i <= 19 ? 3 : 0);
  const now = new Date(), yy = now.getFullYear();
  let curIdx = 23; SEKKI.forEach((s, i) => { if (now >= new Date(yy, s[1] - 1, s[2])) curIdx = i; });
  const nx = SEKKI[(curIdx + 1) % 24]; let nxDate = new Date(yy, nx[1] - 1, nx[2]); if (nxDate < now) nxDate = new Date(yy + 1, nx[1] - 1, nx[2]);
  const daysTo = Math.ceil((nxDate - now) / 864e5);
  const ringSvg = $('#ringSvg'), NS = 'http://www.w3.org/2000/svg', mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  ringSvg.appendChild(mk('circle', { class: 'orbit', r: 158 })); ringSvg.appendChild(mk('circle', { class: 'orbit', r: 150 }));
  const ticks = SEKKI.map((s, i) => {
    const a = (-90 + i * 15) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    const g = mk('g', { class: 'tick' + (i === curIdx ? ' is-today' : ''), tabindex: 0, role: 'button', 'aria-label': `${s[0]}（${s[1]}月${s[2]}日ごろ）の季節を見る` });
    g.appendChild(mk('circle', { cx: cs * 180, cy: sn * 180, r: 24, fill: 'transparent' }));
    g.appendChild(mk('line', { x1: cs * 150, y1: sn * 150, x2: cs * 164, y2: sn * 164 }));
    const tx = mk('text', { x: cs * 190, y: sn * 190, 'text-anchor': 'middle', 'dominant-baseline': 'central' }); tx.textContent = s[0]; g.appendChild(tx);
    if (i === curIdx) g.appendChild(mk('circle', { class: 'today-dot', cx: cs * 154, cy: sn * 154, r: 4.5 }));
    const pick = () => showSeason(seasonOf(i), i); g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    ringSvg.appendChild(g); return g;
  });
  const dishFig = $('.ring-dish'), dishImg = $('#dishImg');
  function showSeason(si, sel) {
    const d = DISH[si], isNow = sel === curIdx;
    $('#today').textContent = isNow ? `${kan(now.getMonth() + 1)}月${kan(now.getDate())}日` : `${d.key}を、覗いています`;
    $('#sekki').textContent = isNow ? `${SEKKI[curIdx][0]}　${daysTo <= 4 ? 'まもなく' + nx[0] : nx[0] + 'まで' + kan(daysTo) + '日'}` : `${SEKKI[sel][0]}のころ`;
    $('#dishName').textContent = d.name; $('#dishSay').textContent = d.say; $('#dishPrice').textContent = d.price;
    if (!dishImg.src.endsWith(d.img)) { dishImg.src = d.img; dishFig.classList.remove('is-swap'); void dishFig.offsetWidth; dishFig.classList.add('is-swap'); }
    dishImg.alt = d.alt; dishFig.classList.toggle('is-photo', !!d.photo);
    ticks.forEach((g, i) => { g.classList.toggle('is-season', seasonOf(i) === si); g.classList.toggle('is-sel', i === sel); });
    season = d.fx;
  }
  showSeason(seasonOf(curIdx), curIdx);

  /* ---------- 包む：風呂敷 ---------- */
  const tsu = $('#tsutsumu'), furo = $('#furo');
  function setFuro(vh) {
    let u;
    if (innerWidth > 900) { const r = tsu.getBoundingClientRect(); u = clamp(-r.top / (r.height - vh)); }
    else { const r = furo.getBoundingClientRect(); u = clamp((vh * .78 - r.top) / (vh * .55)); }
    if (reduce) u = 1;
    const s = furo.style; s.setProperty('--u', u.toFixed(3));
    s.setProperty('--ut', easeIO(seg(u, .05, .5)).toFixed(3)); s.setProperty('--ur', easeIO(seg(u, .17, .62)).toFixed(3));
    s.setProperty('--ub', easeIO(seg(u, .29, .74)).toFixed(3)); s.setProperty('--ul', easeIO(seg(u, .41, .86)).toFixed(3));
  }

  /* ---------- 席 ---------- */
  const SEATS = ['一番。入口にいちばん近い席です。急ぎの方に。', '二番。花がよく見えます。花は毎朝、裏の山から。', '三番。絞り口の正面。モンブランを絞るところが見えます。', '四番。店主の正面です。話しかけられます。すみません。', '五番。石臼にいちばん近い席。碾く音がします。', '六番。窓の席。雨の日は、ここがいちばんいい。', '七番。柱の陰。おひとりの方に人気です。', '八番。いちばん奥。長居する方の席です。'];
  const seatBtns = $$('#seatGroup button'), seatNote = $('#seatNote'), seatBtn = $('#seatBtn');
  seatBtns.forEach((b, i) => b.addEventListener('click', () => {
    seatBtns.forEach(o => o.setAttribute('aria-checked', o === b)); seatNote.textContent = SEATS[i]; seatBtn.textContent = `${'一二三四五六七八'[i]}番の席で予約する`;
    const r = b.getBoundingClientRect(); puff(r.left + r.width / 2, r.top, 14, 30, 0, -2);
  }));

  /* ---------- 仕上げ：最後のひとさじ ---------- */
  const sift = $('#sift'), scv = $('#siftCanvas'), sctx = scv.getContext('2d'), simg = $('#siftImg');
  const siftBar = $('#siftBar'), siftDone = $('#siftDone'), GOAL = 1500;
  let sw = 0, sd = 1, mask = null, dep = null, dctx2 = null, sfall = [], scount = 0, sVis = false, sRun = false, sEnded = false;
  function siftSize() {
    const r = sift.getBoundingClientRect(); sw = Math.round(r.width); if (!sw) return;
    sd = Math.min(window.devicePixelRatio || 1, 2); scv.width = scv.height = sw * sd;
    dep = document.createElement('canvas'); dep.width = dep.height = sw * sd; dctx2 = dep.getContext('2d'); dctx2.setTransform(sd, 0, 0, sd, 0, 0);
    const m = document.createElement('canvas'); m.width = m.height = sw; const mc = m.getContext('2d', { willReadFrequently: true });
    const iw = sw * .68, ih = iw * simg.naturalHeight / simg.naturalWidth;
    try { mc.drawImage(simg, sw * .16, sw * .22, iw, ih); const dt = mc.getImageData(0, 0, sw, sw).data; mask = new Uint8Array(sw * sw); for (let i = 0; i < mask.length; i++) mask[i] = dt[i * 4 + 3]; } catch (err) { mask = null; }
    sfall = []; scount = 0; siftBar.style.transform = 'scaleX(0)';
  }
  function siftSpawn(x, y, n) { for (let i = 0; i < n && sfall.length < 900; i++) sfall.push({ x: x + (rnd() - .5) * 52, y: y + rnd() * 10, vx: (rnd() - .5) * .5, vy: .4 + rnd(), travel: 3 + rnd() * rnd() * 80, inn: 0, c: (rnd() * 4) | 0, sz: 1.2 + rnd() * 1.6 }); }
  function siftFrame() {
    if (!sVis) { sRun = false; return; }
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, scv.width, scv.height); sctx.drawImage(dep, 0, 0); sctx.setTransform(sd, 0, 0, sd, 0, 0);
    for (let i = sfall.length - 1; i >= 0; i--) {
      const p = sfall[i]; p.vy += .06; p.x += p.vx; p.y += p.vy;
      const xi = p.x | 0, yi = p.y | 0, a = mask && xi >= 0 && yi >= 0 && xi < sw && yi < sw ? mask[yi * sw + xi] : 0;
      let stick = false;
      if (a > 120) { p.inn += p.vy; if (p.inn >= p.travel) stick = true; } else if (p.inn > 0) { stick = true; p.y -= p.vy; }
      if (stick) { dctx2.globalAlpha = .9; dctx2.fillStyle = COL_L[p.c]; dctx2.fillRect(p.x, p.y, p.sz, p.sz); scount++; sfall.splice(i, 1); continue; }
      if (p.y > sw + 4) { sfall.splice(i, 1); continue; }
      sctx.fillStyle = COL_L[p.c]; sctx.fillRect(p.x, p.y, p.sz, p.sz);
    }
    siftBar.style.transform = `scaleX(${clamp(scount / GOAL)})`;
    if (scount >= GOAL && !sEnded) { sEnded = true; siftDone.hidden = false; sift.classList.add('is-done'); tickGauge(); const r = sift.getBoundingClientRect(); puff(r.left + r.width / 2, r.top + r.height * .3, 60, 200, 0, -3); }
    requestAnimationFrame(siftFrame);
  }
  const siftAt = e => { const r = sift.getBoundingClientRect(); sift.classList.add('is-used'); siftSpawn(e.clientX - r.left, e.clientY - r.top, 7); };
  sift.addEventListener('pointermove', siftAt); sift.addEventListener('pointerdown', siftAt);
  $('#siftAuto').addEventListener('click', () => {
    sift.classList.add('is-used'); const t0 = performance.now();
    (function f(now) { const q = (now - t0) / 4200; siftSpawn(sw * (.5 + Math.sin(q * 16) * .28), sw * (.12 + Math.sin(q * 5) * .05), 9); if (q < 1 && !sEnded) requestAnimationFrame(f); })(t0);
  });
  $('#siftAgain').addEventListener('click', () => { sEnded = false; siftDone.hidden = true; sift.classList.remove('is-done', 'is-used'); siftSize(); });
  new IntersectionObserver(es => { sVis = es[0].isIntersecting; if (sVis && !sRun) { sRun = true; if (!mask) siftSize(); requestAnimationFrame(siftFrame); } }).observe(sift);
  if (simg.complete) siftSize(); else simg.addEventListener('load', siftSize);

  /* ---------- スクロール ---------- */
  function layoutCraft() { sizeDust(); layoutMaki(); siftSize(); $$('[data-brush]').forEach(f => f._repaint && f._repaint()); }
  function onScrollRest() {
    const y = scrollY, vh = innerHeight, fvEnd = fv.offsetTop + fv.offsetHeight - vh;
    header.classList.toggle('is-hide', y > fvEnd + 200 && y > lastY && !gnav.classList.contains('is-open'));
    lastY = y;
    let light = false;
    for (const el of tones) { const r = el.getBoundingClientRect(); if (r.top < 48 && r.bottom > 48) { light = el.dataset.tone === 'light'; break; } }
    header.classList.toggle('is-light', light);
    gauge.classList.toggle('is-on', y > fvEnd + vh * .5);
    dustOn = y > fvEnd - vh * .1; setDust();
    if (makiDist) {
      const r = maki.getBoundingClientRect(), q = clamp(-r.top / (r.height - vh));
      makiTrack.style.transform = `translate3d(${q * makiDist}px,0,0)`; makiBar.style.transform = `scaleX(${q})`;
    }
    setFuro(vh);
  }
  setKoi();
  addEventListener('load', () => { layoutCraft(); onScrollRest(); });
  layoutCraft(); onScrollRest();
})();
