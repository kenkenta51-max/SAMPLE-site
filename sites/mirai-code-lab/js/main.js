/* MIRAI CODE LAB — ブロックが落ちてカチッとはまるFV／遊べる迷路／体験予約デモ */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#2a5bf0', '#8a5cf6', '#ffab19', '#ffbf00', '#2f9e44', '#ff8c1a', '#0fa37f', '#ff6b93'];
  const INK = '#14214d';

  /* ---------- ドット絵 ---------- */
  const ROBO = [
    '.....k......',
    '.....y......',
    '..kkkkkkkk..',
    '.kbbbbbbbbk.',
    '.kbwwbbwwbk.',
    '.kbwkbbwkbk.',
    '.kbbbbbbbbk.',
    '.kbbbppbbbk.',
    '..kkkkkkkk..',
    '...kyyyyk...',
    '..kyyyyyyk..',
    '..kk....kk..'
  ];
  const PAL = { k: INK, b: '#2a5bf0', w: '#ffffff', y: '#ffbf00', p: '#ff6b93', s: '#f2c9a0', h: '#5a3a28', d: '#1d1a2a', g: '#14214d', e: '#0fa37f', l: '#c9d6ff', o: '#ff8c1a' };
  function drawPix(ctx, map, x, y, px, flip = false, blink = false) {
    for (let r = 0; r < map.length; r++) for (let c = 0; c < map[r].length; c++) {
      let ch = map[r][flip ? map[r].length - 1 - c : c];
      if (ch === '.') continue;
      if (blink && (r === 4 || r === 5) && (ch === 'w' || ch === 'k') && c > 1 && c < 10) ch = 'b';
      ctx.fillStyle = PAL[ch] || ch;
      ctx.fillRect(Math.round(x + c * px), Math.round(y + r * px), Math.ceil(px), Math.ceil(px));
    }
  }
  function brick(ctx, x, y, s, color) {
    const t = Math.max(2, s * .1);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    ctx.fillRect(x + 1, y + s - 1 - t, s - 2, t);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(x + s * .22, y + 1, s * .3, t * .8); // 凸の光
  }
  function coin(ctx, x, y, s, t) {
    const w = reduce ? s * .42 : s * .42 * Math.abs(Math.cos(t * 3)) + s * .08, h = s * .42;
    const cx = x + s / 2, cy = y + s / 2 + Math.sin(t * 4) * s * .05;
    ctx.fillStyle = INK; ctx.fillRect(cx - w / 2 - 2, cy - h / 2 - 2, w + 4, h + 4);
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.fillStyle = '#fff3b0'; ctx.fillRect(cx - w / 2 + 1, cy - h / 2 + 1, Math.max(1, w * .3), h * .4);
  }
  function flag(ctx, x, y, s, t) {
    ctx.fillStyle = INK; ctx.fillRect(x + s * .3, y + s * .15, s * .08, s * .72);
    const wave = Math.sin(t * 5) * s * .03;
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath(); ctx.moveTo(x + s * .38, y + s * .15); ctx.lineTo(x + s * .8, y + s * .27 + wave); ctx.lineTo(x + s * .38, y + s * .42); ctx.fill();
    ctx.fillStyle = 'rgba(20,33,77,.18)'; ctx.fillRect(x + s * .2, y + s * .84, s * .3, s * .06);
  }
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n ^= n >>> 4; n *= 0x27d4eb2d; return (n ^ (n >>> 15)) >>> 0; };

  /* ---------- ヘッダー・固定CTA ---------- */
  const hd = $('#hd'), spCta = $('#spCta'), trialSec = $('#trial');
  let trialIn = false;
  new IntersectionObserver(es => es.forEach(e => { trialIn = e.isIntersecting; onScrollUI(); }), { threshold: .05 }).observe(trialSec);
  function onScrollUI() {
    hd.classList.toggle('is-scrolled', scrollY > 30);
    spCta.classList.toggle('is-hidden', trialIn);
  }
  addEventListener('scroll', onScrollUI, { passive: true }); onScrollUI();

  /* ---------- 見出しブロックのカチッ ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.sh-blk, .course-chart').forEach(el => io.observe(el));
  $$('.cc-col').forEach(col => $$('.mb', col).reverse().forEach((m, i) => m.style.setProperty('--i', i + Number(col.dataset.c) * 2)));

  /* ======================================================
     FV
     ====================================================== */
  const fv = $('#top'), fx = $('#fvFx'), fxc = fx.getContext('2d');
  const mouth = $('#mouth');
  const blocks = $$('.stack .b').map(el => ({ el, idx: +el.dataset.b, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, mode: 'wait', landed: false, sx: 0, sy: 0, sr: 0 }));
  const B = i => blocks.find(b => b.idx === i);
  const G = 5600;
  let dpr = 1, FW = 0, FH = 0, parts = [], fvVisible = true, introDone = false, last = 0, raf = 0;

  function sizeFx() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    FW = fv.clientWidth; FH = fv.clientHeight;
    fx.width = FW * dpr; fx.height = FH * dpr;
    fxc.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const fvRect = () => fv.getBoundingClientRect();
  function burst(cx, cy, n, colors, spread = 1, up = 1) {
    if (reduce) return;
    const lim = FW < 640 ? .6 : 1;
    for (let i = 0; i < n * lim; i++) {
      const a = Math.random() * Math.PI * 2, sp = (120 + Math.random() * 380) * spread;
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7 - 260 * up, s: 3 + Math.random() * 5 | 0, c: colors[i % colors.length], life: 1, d: .7 + Math.random() * .7 });
    }
  }
  function snapFx(b) {
    const r = b.el.getBoundingClientRect(), f = fvRect();
    const y = r.top - f.top + 4, x0 = r.left - f.left;
    const col = getComputedStyle(b.el).backgroundColor;
    for (let i = 0; i < (FW < 640 ? 24 : 38); i++) {
      const left = i % 2 === 0;
      parts.push({ x: x0 + (left ? 10 : Math.min(r.width, 420) * Math.random()), y, vx: (left ? -1 : 1) * (60 + Math.random() * 240), vy: -160 - Math.random() * 380, s: 4 + Math.random() * 7 | 0, c: i % 3 ? col : '#ffffff', life: 1, d: .5 + Math.random() * .4 });
    }
    b.el.classList.remove('is-snap'); void b.el.offsetWidth; b.el.classList.add('is-snap');
  }

  // C型ブロックの口の高さ（中のブロックがはまるたびに広がる）
  let mouthSteps = [];
  function measureMouth() {
    mouth.style.height = 'auto';
    mouth.style.position = 'relative';
    const blue = B(2).el, full = mouth.offsetHeight;
    mouthSteps = [22, blue.offsetTop + blue.offsetHeight - 2, full];
  }
  function setMouth(step) { mouth.style.height = step >= 2 ? 'auto' : mouthSteps[step] + 'px'; }

  function startFall(b, delay) {
    setTimeout(() => {
      const r = b.el.getBoundingClientRect();
      b.y = -(r.bottom + 60 + Math.random() * 120);
      b.x = (Math.random() - .5) * (FW < 640 ? 120 : 320);
      b.r = (Math.random() - .5) * 50;
      const t = Math.sqrt(2 * -b.y / G);
      b.vx = -b.x / t; b.vr = -b.r / t; b.vy = 0;
      b.mode = 'fall'; b.el.style.visibility = '';
    }, delay);
  }
  function intro() {
    measureMouth();
    if (reduce) { fv.classList.add('is-ready'); introDone = true; blocks.forEach(b => b.landed = true); return; }
    blocks.forEach(b => { b.el.style.visibility = 'hidden'; });
    setMouth(0);
    [0, 1, 2, 3].forEach((i, k) => startFall(B(i), [40, 190, 380, 560][k]));
    setTimeout(() => fv.classList.add('is-ready'), 1150);
    setTimeout(() => { introDone = true; run(true); }, 1900);
  }

  function landed(b) {
    if (!b.landed) {
      b.landed = true;
      // 落ちる順番が前後しても、口は狭まらない
      if (B(3).landed) setMouth(2);
      else if (b.idx === 2) setMouth(1);
    }
    snapFx(b);
  }
  function stepBlocks(dt) {
    for (const b of blocks) {
      if (b.mode === 'fall') {
        b.vy += G * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.r += b.vr * dt;
        if (b.y >= 0) {
          b.y = 0;
          if (b.vy > 700) { b.vy = -b.vy * .22; b.vx *= .3; b.vr = -b.vr * .2; landed(b); b.bounced = true; }
          else { b.mode = 'settle'; b.vy = 0; if (!b.bounced) landed(b); b.bounced = false; }
        }
      } else if (b.mode === 'settle' || b.mode === 'spring') {
        const k = b.mode === 'spring' ? 260 : 420, c = b.mode === 'spring' ? 15 : 26;
        b.vx += (-k * b.x - c * b.vx) * dt; b.vy += (-k * b.y - c * b.vy) * dt; b.vr += (-k * b.r - c * b.vr) * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        if (Math.abs(b.x) + Math.abs(b.y) < .6 && Math.abs(b.vx) + Math.abs(b.vy) < 20 && Math.abs(b.r) < .3) {
          if (b.mode === 'spring') landed(b);
          b.x = b.y = b.r = b.vx = b.vy = b.vr = 0; b.mode = 'rest';
        }
      } else if (b.mode === 'drag') {
        const px = b.x, py = b.y;
        b.x += (b.tx - b.x) * Math.min(1, dt * 22); b.y += (b.ty - b.y) * Math.min(1, dt * 22);
        const vx = (b.x - px) / Math.max(dt, .001);
        b.r += (clamp(vx * .02, -22, 22) - b.r) * Math.min(1, dt * 10);
        b.vx = vx; b.vy = (b.y - py) / Math.max(dt, .001);
      }
    }
  }
  function applyBlocks() {
    // スクロールで、下のブロックから外れて落ちていく
    const p = reduce ? 0 : clamp(scrollY / (fv.offsetHeight * .85), 0, 1.2);
    const order = [3, 2, 1, 0];
    for (const b of blocks) {
      const k = order.indexOf(b.idx), q = clamp((p - .04 - k * .09) / .5);
      const sgn = b.idx % 2 ? 1 : -1;
      const sy = q * q * 900, sx = q * sgn * 90, sr = q * sgn * 26;
      const x = b.x + sx, y = b.y + sy, r = b.r + sr;
      b.el.style.transform = (x || y || r) ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg)` : '';
      // 落ちきる前（地面のドット絵に重なる前）に消す
      b.el.style.opacity = q > 0 ? Math.max(0, 1 - q * (b.idx < 2 ? 2.6 : 1.8)).toFixed(3) : '';
      b.el.style.visibility = q > .62 ? 'hidden' : (b.mode === 'wait' ? b.el.style.visibility : '');
    }
    stageEl.style.transform = p > 0 ? `translateY(${(-p * 70).toFixed(1)}px) rotate(${(p * 2.5).toFixed(2)}deg)` : '';
  }

  // 操作：マウスはドラッグ、タップ／クリックはジャンプ、帽子ブロックは実行
  let drag = null;
  $('#stack').addEventListener('pointerdown', e => {
    const el = e.target.closest('.b'); if (!el || !introDone) return;
    const b = blocks.find(o => o.el === el);
    drag = { b, sx: e.clientX, sy: e.clientY, bx: b.x, by: b.y, moved: false, id: e.pointerId, type: e.pointerType };
    if (e.pointerType === 'mouse') { el.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (drag.type === 'mouse' && !drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true; drag.b.mode = 'drag'; drag.b.el.classList.add('is-drag'); kick();
    }
    if (drag.moved) { drag.b.tx = drag.bx + dx; drag.b.ty = drag.by + dy; }
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const b = drag.b;
    if (drag.moved) { b.mode = 'spring'; b.el.classList.remove('is-drag'); }
    else if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 10) {
      if (b.idx === 0) run();
      else if (!reduce) { b.mode = 'fall'; b.vy = -560 - Math.random() * 140; b.vx = (Math.random() - .5) * 60; b.vr = (Math.random() - .5) * 500; b.bounced = false; }
    }
    drag = null; kick();
  }
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) { if (drag.moved) drag.b.mode = 'spring'; drag = null; } });

  /* ---------- ステージの迷路 ---------- */
  const stageEl = $('.stage'), maze = $('#maze'), mctx = maze.getContext('2d');
  const MAP = ['S..#....c#.', '.#.#.##.##.', '.#...#.....', '.####.#.##.', 'c...#.#c#..', '###.#...#.#', '.c..#.#...G'];
  const MW = 11, MH = 7;
  let walls = new Set(), coins = new Set(), START = 0, GOAL = 0, cell = 40;
  MAP.forEach((row, y) => [...row].forEach((ch, x) => {
    const i = y * MW + x;
    if (ch === '#') walls.add(i); if (ch === 'c') coins.add(i); if (ch === 'S') START = i; if (ch === 'G') GOAL = i;
  }));
  const coinsAll = new Set(coins);
  const WALLC = ['#2a5bf0', '#2a5bf0', '#8a5cf6', '#2a5bf0', '#8a5cf6', '#ffab19'];
  const wallColor = i => WALLC[hash(i * 7 + 3) % WALLC.length];
  const drops = new Map(); // 置いたかべの落下アニメ
  const robot = { c: START, x: 0, y: 0, path: [], t: 0, dir: 1, running: false, said: '', sayT: 0, trail: [] };
  const cxy = i => [(i % MW), (i / MW | 0)];
  function setRobotCell(i) { robot.c = i; const [x, y] = cxy(i); robot.x = x; robot.y = y; }
  setRobotCell(START);
  $('#coinMax').textContent = coinsAll.size;

  function bfs(from, to) {
    const prev = new Map([[from, -1]]), q = [from];
    while (q.length) {
      const c = q.shift(); if (c === to) break;
      const x = c % MW, y = c / MW | 0;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = ny * MW + nx;
        if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || walls.has(n) || prev.has(n)) continue;
        prev.set(n, c); q.push(n);
      }
    }
    if (!prev.has(to)) return null;
    const path = []; for (let c = to; c !== from; c = prev.get(c)) path.unshift(c);
    return path;
  }
  function plan(from) {
    // 近いコインから順に拾って、最後にゴールへ
    let cur = from, left = new Set(coins), out = [];
    while (left.size) {
      let best = null;
      for (const c of left) { const p = bfs(cur, c); if (p && (!best || p.length < best.length)) best = p; }
      if (!best) break;
      out = out.concat(best); cur = best[best.length - 1]; left.delete(cur);
    }
    const g = bfs(cur, GOAL);
    return g ? out.concat(g) : null;
  }
  const hint = $('#stageHint'), coinNum = $('#coinNum');
  const touch = matchMedia('(hover: none)').matches;
  const W_ = s => touch ? s.replace(/クリック/g, 'タップ') : s;
  const setHint = s => { hint.textContent = W_(s); };
  setHint(hint.textContent);
  function say(s, t = 1.6) { robot.said = s; robot.sayT = t; }
  function run(auto) {
    if (!introDone) return;
    coins = new Set(coinsAll); [...coins].forEach(c => { if (walls.has(c)) coins.delete(c); });
    setRobotCell(START); robot.trail = []; coinNum.textContent = 0;
    const p = plan(START);
    if (!p) { say('みちがない！'); setHint('ゴールへの道がふさがっているよ。かべをクリックしてどけてね'); kick(); return; }
    B(0).el.classList.remove('is-run'); void B(0).el.offsetWidth; B(0).el.classList.add('is-run');
    if (reduce) { coinNum.textContent = coinsAll.size; setRobotCell(GOAL); say('ゴール！'); setHint('コインを全部集めて、ゴールに着いたよ'); draw(0); return; }
    robot.path = p; robot.t = 0; robot.running = true; robot.step = 0;
    if (!auto) setHint('じっこう中…マスをクリックして、かべを置いてじゃましてみて');
    kick();
  }
  function stop() { robot.running = false; robot.path = []; say('ストップ'); kick(); }
  $('#runBtn').addEventListener('click', () => { if (!introDone) { introDone = true; } run(); });
  $('#stopBtn').addEventListener('click', stop);

  maze.addEventListener('click', e => {
    const r = maze.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * MW), y = Math.floor((e.clientY - r.top) / r.height * MH);
    const i = y * MW + x;
    if (i === START || i === GOAL || i === robot.c || x < 0 || y < 0 || x >= MW || y >= MH) return;
    if (walls.has(i)) { walls.delete(i); if (coinsAll.has(i) && !robot.running) coins.add(i); }
    else { walls.add(i); drops.set(i, 0); coins.delete(i); }
    const f = fvRect();
    if (!walls.has(i)) burst(r.left - f.left + (x + .5) * r.width / MW, r.top - f.top + (y + .5) * r.height / MH, 10, [wallColor(i), '#fff'], .5, .3);
    if (robot.running) {
      // 走っている途中でも道を考え直す
      const p = plan(robot.c);
      if (p) { robot.path = p; robot.t = 0; setHint('かべを置いた！ミラが別の道を考えたよ'); }
      else { robot.running = false; robot.path = []; say('みちがない！'); setHint('ゴールへの道がふさがったよ。かべをクリックしてどけてね'); }
    } else setHint(walls.has(i) ? 'かべを置いたよ。▶ じっこう で動かしてみよう' : 'かべをどけたよ');
    kick();
  });
  maze.addEventListener('pointermove', e => {
    const r = maze.getBoundingClientRect();
    maze.hoverCell = Math.floor((e.clientY - r.top) / r.height * MH) * MW + Math.floor((e.clientX - r.left) / r.width * MW);
  });
  maze.addEventListener('pointerleave', () => { maze.hoverCell = -1; });

  function sizeMaze() {
    const w = maze.clientWidth; const h = w * MH / MW;
    maze.width = Math.round(w * dpr); maze.height = Math.round(h * dpr);
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0); mctx.imageSmoothingEnabled = false;
    cell = w / MW;
  }
  const SPEED = 6.5;
  function stepRobot(dt) {
    if (robot.sayT > 0) robot.sayT -= dt;
    if (!robot.running) return;
    robot.t += dt * SPEED;
    while (robot.t >= 1 && robot.path.length) {
      robot.t -= 1;
      const n = robot.path.shift();
      const [ox] = cxy(robot.c), [nx] = cxy(n);
      if (nx !== ox) robot.dir = nx > ox ? 1 : -1;
      robot.trail.push(robot.c); if (robot.trail.length > 18) robot.trail.shift();
      robot.c = n;
      // プログラムのブロックが順番に光る
      const blk = B(robot.step++ % 2 ? 3 : 2).el; blk.classList.remove('is-run'); void blk.offsetWidth; blk.classList.add('is-run');
      if (coins.has(n)) {
        coins.delete(n); coinNum.textContent = coinsAll.size - [...coinsAll].filter(c => coins.has(c) || walls.has(c)).length;
        const r = maze.getBoundingClientRect(), f = fvRect(), [x, y] = cxy(n);
        burst(r.left - f.left + (x + .5) * cell, r.top - f.top + (y + .5) * cell, 14, ['#ffd23a', '#fff3b0', '#ff8c1a'], .6, .5);
        say('コイン！', .7);
      }
      if (n === GOAL) {
        robot.running = false; robot.path = [];
        const r = maze.getBoundingClientRect(), f = fvRect(), [x, y] = cxy(n);
        burst(r.left - f.left + (x + .5) * cell, r.top - f.top + (y + .5) * cell, 60, COLORS, 1.1, 1);
        say('ゴール！', 2.4);
        setHint('ゴール！かべを置いて、もう一度 ▶ じっこう してみよう');
      }
    }
    if (!robot.path.length) robot.t = 0;
    const [x0, y0] = cxy(robot.c);
    if (robot.path.length) { const [x1, y1] = cxy(robot.path[0]); const e = robot.t; robot.x = x0 + (x1 - x0) * e; robot.y = y0 + (y1 - y0) * e; }
    else { robot.x = x0; robot.y = y0; }
  }
  function draw(time) {
    const s = cell, W = MW * s, H = MH * s, t = time / 1000;
    mctx.fillStyle = '#f4f9ff'; mctx.fillRect(0, 0, W, H);
    mctx.fillStyle = 'rgba(20,33,77,.07)';
    for (let x = 1; x < MW; x++) mctx.fillRect(Math.round(x * s), 0, 1, H);
    for (let y = 1; y < MH; y++) mctx.fillRect(0, Math.round(y * s), W, 1);
    // 予定の道（点線）
    if (robot.running || reduce) {
      const p = robot.running ? robot.path : (plan(START) || []);
      mctx.fillStyle = 'rgba(255,107,147,.8)';
      for (const c of p) { const [x, y] = cxy(c); mctx.fillRect(x * s + s * .45, y * s + s * .45, s * .1, s * .1); }
    }
    // 足あと
    robot.trail.forEach((c, i) => { const [x, y] = cxy(c); mctx.fillStyle = `rgba(42,91,240,${.08 + i / robot.trail.length * .22})`; mctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); });
    // スタート
    { const [x, y] = cxy(START); mctx.fillStyle = 'rgba(47,158,68,.22)'; mctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6); }
    // かべ
    for (const i of walls) {
      const [x, y] = cxy(i);
      let oy = 0;
      if (drops.has(i)) { let v = drops.get(i) + 1 / 60 * 3.2; if (v >= 1) { drops.delete(i); } else drops.set(i, v); const e = Math.min(1, v); oy = -(1 - e) * (1 - e) * s * 2.2; }
      brick(mctx, x * s, y * s + oy, s, wallColor(i));
    }
    for (const c of coins) { const [x, y] = cxy(c); coin(mctx, x * s, y * s, s, t + c); }
    { const [x, y] = cxy(GOAL); flag(mctx, x * s, y * s, s, t); }
    // ホバー
    if (maze.hoverCell >= 0 && maze.hoverCell !== START && maze.hoverCell !== GOAL) {
      const [x, y] = cxy(maze.hoverCell); mctx.strokeStyle = INK; mctx.lineWidth = 2; mctx.setLineDash([4, 3]); mctx.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4); mctx.setLineDash([]);
    }
    // ミラ
    const px = s * .066, bob = robot.running ? Math.abs(Math.sin(t * 14)) * s * .06 : Math.sin(t * 2) * s * .02;
    const blink = (t % 3.2) < .12;
    drawPix(mctx, ROBO, robot.x * s + s * .1, robot.y * s + s * .08 - bob, px, robot.dir < 0, blink);
    if (robot.sayT > 0 && robot.said) {
      mctx.font = `700 ${Math.max(11, s * .34)}px "Zen Maru Gothic", sans-serif`;
      const tw = mctx.measureText(robot.said).width + 14, bx = clamp(robot.x * s + s / 2 - tw / 2, 2, W - tw - 2), by = Math.max(2, robot.y * s - s * .55);
      mctx.fillStyle = INK; mctx.fillRect(bx - 2, by - 2, tw + 4, s * .5 + 4);
      mctx.fillStyle = '#fff'; mctx.fillRect(bx, by, tw, s * .5);
      mctx.fillStyle = INK; mctx.textBaseline = 'middle'; mctx.fillText(robot.said, bx + 7, by + s * .25 + 1);
    }
  }
  function drawParts(dt) {
    fxc.clearRect(0, 0, FW, FH);
    parts = parts.filter(p => (p.life -= dt / p.d) > 0);
    for (const p of parts) {
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985;
      fxc.globalAlpha = Math.min(1, p.life * 1.6); fxc.fillStyle = p.c; fxc.fillRect(p.x | 0, p.y | 0, p.s, p.s);
    }
    fxc.globalAlpha = 1;
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now;
    stepBlocks(dt); applyBlocks(); stepRobot(dt); draw(now); drawParts(dt);
    if (fvVisible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && fvVisible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  new IntersectionObserver(es => { fvVisible = es[0].isIntersecting; if (fvVisible) kick(); }, { rootMargin: '120px' }).observe(fv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  addEventListener('scroll', () => { if (scrollY < fv.offsetHeight * 1.3) kick(); }, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { sizeFx(); sizeMaze(); setMouth(2); measureMouth(); kick(); }, 150); });

  sizeFx(); sizeMaze();
  const begin = () => { intro(); kick(); draw(0); };
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]) : Promise.resolve()).then(begin);

  /* ======================================================
     作品：ミラをゴールまで動かす（ブロックプログラミング）
     ====================================================== */
  const LEVELS = [
    { map: ['#######', '#....G#', '#.#####', '#.#####', '#S#####'], dir: 0, limit: 0, goal: 'ミラを旗まで連れていこう。まずは「まえに すすむ」から。' },
    { map: ['#######', '#S..#.#', '###.#.#', '#...#G#', '#.###.#', '#.....#'], dir: 1, limit: 0, goal: '曲がり角が5回。向きをまちがえないように。' },
    { map: ['#######', '#####G#', '####..#', '###..##', '##..###', '#S.####', '#######'], dir: 1, limit: 6, goal: 'ブロックは<b>6こ以内</b>で。同じ動きのくりかえしに気づける？' }
  ];
  const pCv = $('#pCv'), pc = pCv.getContext('2d'), progList = $('#progList'), pMsg = $('#pMsg'), goalEl = $('#playGoal');
  let lv = 0, prog = [], target = null, pState = null, pRunning = false, pTimer = 0, nid = 0;
  const NAMES = { f: 'まえに すすむ', r: 'みぎを むく ↻', l: 'ひだりを むく ↺' };
  function lvData() {
    const L = LEVELS[lv], H = L.map.length, W = L.map[0].length; let s = 0, g = 0;
    L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'S') s = y * W + x; if (ch === 'G') g = y * W + x; }));
    return { L, W, H, s, g };
  }
  function resetBot() { const { L, s, W } = lvData(); pState = { x: s % W, y: s / W | 0, d: L.dir, ax: s % W, ay: s / W | 0, ad: L.dir * 90, crash: 0, win: 0 }; }
  function count(list) { return list.reduce((n, it) => n + (it.t === 'loop' ? 1 + count(it.body) : 1), 0); }
  function setLevel(i) {
    lv = i; prog = []; target = null; stopProg(); resetBot();
    $$('.lv').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.lv === i)));
    goalEl.innerHTML = LEVELS[i].goal;
    msg('ブロックを つないでみよう', '');
    render(); sizeP();
  }
  function msg(t, cls) { pMsg.textContent = t; pMsg.className = 'play-msg' + (cls ? ' ' + cls : ''); }
  function add(t) {
    if (pRunning) return;
    const it = t === 'loop' ? { id: ++nid, t, n: 2, body: [] } : { id: ++nid, t };
    (target ? target.body : prog).push(it);
    if (t === 'loop') target = it;
    render();
    const L = LEVELS[lv];
    if (L.limit && count(prog) > L.limit) msg(`ブロックが ${count(prog)}こ。この問題は ${L.limit}こ以内だよ`, 'ng');
    else msg(`ブロック ${count(prog)}こ`, '');
  }
  function removeId(list, id) {
    const i = list.findIndex(it => it.id === id);
    if (i >= 0) { if (list[i] === target) target = null; list.splice(i, 1); return true; }
    return list.some(it => it.t === 'loop' && removeId(it.body, id));
  }
  function render() {
    const el = (list, inLoop) => {
      const frag = document.createDocumentFragment();
      for (const it of list) {
        if (it.t === 'loop') {
          const li = document.createElement('li'); li.className = 'pl-loop';
          li.innerHTML = `<span class="blk blk--ctl lp-top" data-id="${it.id}"><button type="button" class="lp-n" data-n="${it.id}" aria-label="くりかえす回数を変える（いま${it.n}回）">${it.n}</button> 回 くりかえす</span><ol class="lp-body"></ol><span class="lp-end" aria-hidden="true"></span>`;
          const body = li.querySelector('.lp-body');
          body.appendChild(el(it.body, true));
          if (target === it) {
            body.insertAdjacentHTML('beforeend', '<li class="slot-hint">ここに入るよ</li><li><button type="button" class="lp-close">くりかえしの外へ ↓</button></li>');
          }
          frag.appendChild(li);
        } else {
          const li = document.createElement('li'); li.className = 'blk blk--motion'; li.dataset.id = it.id; li.textContent = NAMES[it.t];
          li.setAttribute('role', 'button'); li.tabIndex = 0; li.setAttribute('aria-label', NAMES[it.t] + '（おすと はずす）');
          frag.appendChild(li);
        }
      }
      return frag;
    };
    progList.innerHTML = '';
    progList.appendChild(el(prog));
    if (!target) progList.insertAdjacentHTML('beforeend', '<li class="slot-hint">ここに つながる</li>');
    $('#pUndo').disabled = $('#pClear').disabled = !prog.length;
  }
  $$('.pb').forEach(b => b.addEventListener('click', () => add(b.dataset.add)));
  progList.addEventListener('click', e => {
    if (pRunning) return;
    const n = e.target.closest('.lp-n');
    if (n) { const f = (list) => { for (const it of list) { if (it.id === +n.dataset.n) return it; if (it.t === 'loop') { const r = f(it.body); if (r) return r; } } }; const it = f(prog); it.n = it.n >= 5 ? 2 : it.n + 1; render(); return; }
    if (e.target.closest('.lp-close')) { target = null; render(); return; }
    const b = e.target.closest('[data-id]'); if (!b) return;
    removeId(prog, +b.dataset.id); render(); msg(`ブロック ${count(prog)}こ`, '');
  });
  progList.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-id]')) { e.preventDefault(); e.target.click(); } });
  $('#pUndo').addEventListener('click', () => {
    if (pRunning) return;
    const lastOf = list => { const it = list[list.length - 1]; if (it && it.t === 'loop' && it.body.length && it === target) return lastOf(it.body) || it; return it; };
    const it = lastOf(prog); if (it) removeId(prog, it.id); render();
  });
  $('#pClear').addEventListener('click', () => { if (pRunning) return; prog = []; target = null; render(); resetBot(); drawP(); msg('ぜんぶ けしたよ', ''); });
  $$('.lv').forEach(b => b.addEventListener('click', () => setLevel(+b.dataset.lv)));
  $('#pRun').addEventListener('click', runProg);

  function flatten(list, out = []) {
    for (const it of list) {
      if (it.t === 'loop') { for (let k = 0; k < it.n; k++) flatten(it.body, out); }
      else out.push(it);
    }
    return out;
  }
  function stopProg() { clearTimeout(pTimer); pRunning = false; $('#pRun').disabled = false; $$('.is-now', progList).forEach(e => e.classList.remove('is-now')); }
  function runProg() {
    if (pRunning) return;
    const steps = flatten(prog), L = LEVELS[lv];
    if (!steps.length) { msg('まずは ブロックを ひとつ おしてみて', 'ng'); return; }
    if (L.limit && count(prog) > L.limit) { msg(`ブロックが ${count(prog)}こ。${L.limit}こ以内にできるかな？「くりかえす」を使ってみよう`, 'ng'); return; }
    target = null; render(); resetBot(); pRunning = true; $('#pRun').disabled = true; msg('じっこう中…', '');
    const { W, g } = lvData();
    let i = 0;
    const tick = () => {
      $$('.is-now', progList).forEach(e => e.classList.remove('is-now'));
      if (i >= steps.length) { stopProg(); msg('ゴールに とどかなかった。もう少し 先まで 進めるかな？', 'ng'); return; }
      const it = steps[i++], node = progList.querySelector(`[data-id="${it.id}"]`); if (node) node.classList.add('is-now');
      const st = pState;
      if (it.t === 'r') st.d = (st.d + 1) % 4;
      else if (it.t === 'l') st.d = (st.d + 3) % 4;
      else {
        const nx = st.x + [0, 1, 0, -1][st.d], ny = st.y + [-1, 0, 1, 0][st.d];
        const ch = LEVELS[lv].map[ny] && LEVELS[lv].map[ny][nx];
        if (!ch || ch === '#') { st.crash = 1; stopProg(); msg(`${i}こ目で かべに ぶつかった！その前で 曲がるのかも`, 'ng'); animP(); return; }
        st.x = nx; st.y = ny;
        if (ny * W + nx === g) {
          st.win = 1; stopProg(); const n = count(prog);
          msg(n <= 6 ? `クリア！ ブロック ${n}こで ゴール。` + (lv < 2 ? 'つぎの もんだいへ →' : 'くりかえしを使いこなせたね') : `クリア！ ブロック ${n}こ。「くりかえす」を使うと もっと短くなるよ`, 'ok');
          $(`.lv[data-lv="${lv}"]`).classList.add('is-clear'); animP(); return;
        }
      }
      animP();
      pTimer = setTimeout(tick, reduce ? 120 : 420);
    };
    tick();
  }
  let pRaf = 0;
  function animP() { if (!pRaf) pRaf = requestAnimationFrame(loopP); }
  function loopP() {
    pRaf = 0; const st = pState; if (!st) return;
    const k = reduce ? 1 : .22;
    st.ax += (st.x - st.ax) * k; st.ay += (st.y - st.ay) * k;
    let td = st.d * 90; while (td - st.ad > 180) td -= 360; while (td - st.ad < -180) td += 360; st.ad += (td - st.ad) * k;
    drawP();
    if (Math.abs(st.x - st.ax) + Math.abs(st.y - st.ay) + Math.abs(td - st.ad) / 90 > .01 || st.win || st.crash) {
      if (st.win) st.win = Math.min(st.win + 1, 40); if (st.crash) st.crash = Math.min(st.crash + 1, 30);
      if ((st.win && st.win < 40) || (st.crash && st.crash < 30) || Math.abs(st.x - st.ax) + Math.abs(st.y - st.ay) > .01) animP();
    }
  }
  function sizeP() {
    const { W, H } = lvData(); const w = pCv.clientWidth || 300;
    const s = Math.floor(w / W); const d = Math.min((devicePixelRatio || 1) * (pCv.currentCSSZoom || 1), 3); // 大画面で zoom 拡大されてもにじまないように
    pCv.style.aspectRatio = `${W}/${H}`;
    pCv.width = Math.round(w * d); pCv.height = Math.round(w * H / W * d);
    pc.setTransform(d, 0, 0, d, 0, 0); pc.imageSmoothingEnabled = false; pCv._s = w / W; drawP();
  }
  function drawP() {
    const { L, W, H, g } = lvData(), s = pCv._s || 40, st = pState;
    pc.fillStyle = '#f4f9ff'; pc.fillRect(0, 0, W * s, H * s);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = L.map[y][x];
      if (ch === '#') { pc.fillStyle = '#e9ecf6'; pc.fillRect(x * s, y * s, s, s); pc.fillStyle = 'rgba(20,33,77,.07)'; pc.fillRect(x * s + s * .12, y * s + s * .12, s * .76, s * .76); }
      else { if ((x + y) % 2) { pc.fillStyle = '#e4f0ff'; pc.fillRect(x * s, y * s, s, s); } }
      if (ch !== '#') {
        // 道のまわりを ブロックで ふちどる
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy]) => {
          const n = L.map[y + dy] && L.map[y + dy][x + dx];
          if (!n || n === '#') { pc.fillStyle = COLORS[hash((y + dy) * 31 + x + dx + lv * 97) % COLORS.length]; if (dx) pc.fillRect(x * s + (dx > 0 ? s - 5 : 0), y * s, 5, s); else pc.fillRect(x * s, y * s + (dy > 0 ? s - 5 : 0), s, 5); }
        });
      }
    }
    flag(pc, (g % W) * s, (g / W | 0) * s, s, performance.now() / 1000);
    if (!st) return;
    // 向きの矢印
    const cx = st.ax * s + s / 2, cy = st.ay * s + s / 2, a = st.ad * Math.PI / 180;
    pc.save(); pc.translate(cx, cy); pc.rotate(a);
    pc.fillStyle = 'rgba(255,107,147,.9)'; pc.beginPath(); pc.moveTo(0, -s * .52); pc.lineTo(s * .14, -s * .36); pc.lineTo(-s * .14, -s * .36); pc.fill();
    pc.restore();
    const shake = st.crash && st.crash < 18 ? Math.sin(st.crash * 2) * 3 : 0;
    const hop = st.win ? -Math.abs(Math.sin(st.win * .3)) * s * .2 : 0;
    drawPix(pc, ROBO, st.ax * s + s * .14 + shake, st.ay * s + s * .12 + hop, s * .06, Math.round(((st.ad % 360) + 360) % 360) === 270);
    if (st.win) { pc.font = `${s * .3}px "Dela Gothic One",sans-serif`; pc.fillStyle = INK; pc.fillText('クリア！', cx - s * .45, Math.max(s * .3, cy - s * .55)); }
  }
  addEventListener('resize', () => sizeP());
  resetBot(); setLevel(0);

  /* ---------- 講師のドット絵 ---------- */
  const AV = {
    t1: ['......hhh.......', '.....hhhhh......', '....hhhhhhhh....', '...hhhhhhhhhh...', '...hhssssssshh..', '..hhsssssssshh..', '..hhskkssskkhh..', '..hhsssssssshh..', '..hhssspppsshh..', '..hh.ssssss.hh..', '.....lssssl.....', '...lllyllyllll..', '..llllyllyllll..', '..lllllyylllll..', '..llllllllllll..', '..llllllllllll..'],
    t2: ['................', '.....dddddd.....', '....dddddddd....', '...dddddddddd...', '...ddssssssdd...', '...dssssssssd...', '..sggggssggggs..', '..sgwgssssgwgs..', '...sggsssggss...', '...ssssppsssss..', '....sssssssss...', '.....eessee.....', '...eeeeoeeeeee..', '..eeeeeoeeeeeee.', '..eeeeeeeeeeeee.', '..eeeeeeeeeeeee.']
  };
  $$('.avatar').forEach(svg => {
    const map = AV[svg.dataset.pix]; let out = '<rect width="16" height="16" fill="#24357a"/>';
    map.forEach((row, y) => [...row.padEnd(16, '.').slice(0, 16)].forEach((ch, x) => { if (ch !== '.') out += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
    svg.innerHTML += out;
  });

  /* ---------- 体験予約（デモ） ---------- */
  const grade = $('#grade'), cal = $('#cal'), slotsEl = $('#slots'), courseEl = $('#tfCourse'), result = $('#tfResult');
  const COURSE = g => g <= 2 ? { name: 'はじめるコース', slots: { 2: '16:00', 6: '9:30' } } : g <= 4 ? { name: 'つくるコース', slots: { 2: '17:20', 6: '11:00' } } : { name: 'うごかすコース', slots: { 3: '17:35', 6: '13:30' } };
  let pick = null, pickSlot = null;
  const DOW = ['日', '月', '火', '水', '木', '金', '土'];
  function buildCal() {
    const c = COURSE(+grade.value);
    courseEl.innerHTML = `体験するのは <b>${c.name}</b> のクラスです`;
    cal.innerHTML = DOW.map(d => `<span class="dow">${d}</span>`).join('');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(start.getDate() + 1);
    const lead = start.getDay();
    for (let i = 0; i < lead; i++) cal.insertAdjacentHTML('beforeend', '<span></span>');
    for (let i = 0; i < 21; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const ok = c.slots[d.getDay()];
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // 端末の日付のまま（UTCにずらさない）
      cal.insertAdjacentHTML('beforeend', `<button type="button" data-d="${key}" data-dow="${d.getDay()}" ${ok ? '' : 'disabled'} aria-pressed="${pick === key}" aria-label="${d.getMonth() + 1}月${d.getDate()}日（${DOW[d.getDay()]}）${ok ? '' : ' 開講なし'}">${d.getDate()}<small>${d.getDate() === 1 || i === 0 ? (d.getMonth() + 1) + '月' : '&nbsp;'}</small></button>`);
    }
    if (pick && !cal.querySelector(`[data-d="${pick}"]:not(:disabled)`)) { pick = null; pickSlot = null; }
    buildSlots();
  }
  function buildSlots() {
    if (!pick) { slotsEl.innerHTML = '<p class="tf-muted">先に日にちをえらんでください</p>'; return; }
    const c = COURSE(+grade.value), btn = cal.querySelector(`[data-d="${pick}"]`), t = c.slots[btn.dataset.dow];
    const full = hash(+pick.replace(/-/g, '')) % 4 === 0;
    slotsEl.innerHTML = `<button type="button" data-s="${t}" aria-pressed="${pickSlot === t}" ${full ? 'disabled' : ''}>${t}〜 ${full ? '満席' : '残り' + (1 + hash(+pick.replace(/-/g, '') + 5) % 3) + '席'}</button>`;
  }
  grade.addEventListener('change', buildCal);
  cal.addEventListener('click', e => { const b = e.target.closest('button:not(:disabled)'); if (!b) return; pick = b.dataset.d; pickSlot = null; $$('button', cal).forEach(x => x.setAttribute('aria-pressed', String(x === b))); buildSlots(); });
  slotsEl.addEventListener('click', e => { const b = e.target.closest('button:not(:disabled)'); if (!b) return; pickSlot = b.dataset.s; b.setAttribute('aria-pressed', 'true'); });
  $('#trialForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#pname').value.trim(), mail = $('#pmail').value.trim();
    const miss = [!pick && '日にち', !pickSlot && '時間', !name && 'お名前', !/^\S+@\S+\.\S+$/.test(mail) && 'メールアドレス'].filter(Boolean);
    if (miss.length) { result.className = 'tf-result ng'; result.textContent = `${miss.join('・')}を入力・選択してください。`; return; }
    const [yy, mm, dd] = pick.split('-').map(Number), d = new Date(yy, mm - 1, dd);
    result.className = 'tf-result ok';
    result.textContent = `${d.getMonth() + 1}月${d.getDate()}日 ${pickSlot}〜（${COURSE(+grade.value).name}）で受け付けた場合の画面です。これはデザインサンプルのため、実際には送信されていません。`;
  });
  buildCal();
})();
