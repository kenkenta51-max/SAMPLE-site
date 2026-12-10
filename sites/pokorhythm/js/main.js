/* ぽこりずむ — カップから飛び出す6本の木の板 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  const NOTE_NAMES = ['ド', 'レ', 'ミ', 'ソ', 'ラ', 'ド'];
  const NOTE_COLORS = ['#fbf1dc', '#e8442f', '#f4c430', '#79bf8f', '#f6b98f', '#fbf1dc'];
  const FREQS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const INK = '#1f3a2c';

  /* =========================================================
     音（Web Audio）— 初期はオフ
     ========================================================= */
  const S = { ctx: null, on: false, out: null, noise: null };
  const toggles = $$('[data-sound-toggle]');
  function ensureCtx() {
    if (S.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    S.ctx = new AC();
    const comp = S.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    S.out = S.ctx.createGain(); S.out.gain.value = .55;
    S.out.connect(comp); comp.connect(S.ctx.destination);
    const len = S.ctx.sampleRate * .5;
    S.noise = S.ctx.createBuffer(1, len, S.ctx.sampleRate);
    const d = S.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  async function setSound(on) {
    if (on) {
      if (!ensureCtx()) { toast('このブラウザでは音を鳴らせません'); return; }
      try { await S.ctx.resume(); } catch (e) { /* noop */ }
      S.on = S.ctx.state === 'running';
    } else S.on = false;
    toggles.forEach(b => {
      b.setAttribute('aria-pressed', String(S.on));
      b.querySelector('.sound-label').textContent = S.on ? '音 オン' : '音 オフ';
      b.setAttribute('aria-label', S.on ? '音をオフにする' : '音をオンにする');
    });
  }
  toggles.forEach(b => b.addEventListener('click', () => setSound(!S.on)));
  setSound(false);
  async function wantSound() { if (!S.on) await setSound(true); return S.on; }

  function env(t, peak, dec, attack = .004) {
    const g = S.ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dec);
    g.connect(S.out);
    return g;
  }
  function osc(type, f, t, dur, dest) {
    const o = S.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + .05); return o;
  }
  function noiseHit(t, dur, peak, type, freq, q = 1) {
    const src = S.ctx.createBufferSource(); src.buffer = S.noise;
    const f = S.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    src.connect(f); f.connect(env(t, peak, dur, .002));
    src.start(t, Math.random() * .3); src.stop(t + dur + .02);
  }
  function mokkin(freq, vel = 1, delay = 0) {
    if (!S.on) return;
    const t = S.ctx.currentTime + delay, v = clamp(vel, .05, 1.2);
    osc('sine', freq, t, 1.2, env(t, .32 * v, 1.1));
    osc('sine', freq * 3.93, t, .3, env(t, .09 * v, .22));
    osc('triangle', freq * 9.2, t, .1, env(t, .03 * v, .07));
    noiseHit(t, .03, .08 * v, 'bandpass', 2400, 2);
  }
  function taiko(i, vel = 1, delay = 0) {
    if (!S.on) return;
    const t = S.ctx.currentTime + delay, v = clamp(vel, .05, 1.2);
    const f = [98, 110, 131, 147, 175, 196][i] || 120;
    const o = S.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .09);
    o.connect(env(t, .6 * v, .5, .003)); o.start(t); o.stop(t + .55);
    noiseHit(t, .07, .22 * v, 'lowpass', 1200);
  }
  function shaker(i, vel = 1, delay = 0) {
    if (!S.on) return;
    const t = S.ctx.currentTime + delay, v = clamp(vel, .05, 1.2);
    const f = 4200 + i * 700;
    noiseHit(t, .09, .22 * v, 'bandpass', f, 1.4);
    noiseHit(t + .07, .07, .13 * v, 'bandpass', f * 1.15, 1.4);
  }
  function kakon() {
    if (!S.on) return;
    const t = S.ctx.currentTime;
    osc('sine', 1180, t, .12, env(t, .3, .1));
    osc('sine', 820, t + .09, .16, env(t + .09, .34, .14));
    noiseHit(t, .03, .12, 'bandpass', 3000, 3);
  }
  const play = { mokkin: (i, v, d) => mokkin(FREQS[i], v, d), taiko, shaker };

  /* =========================================================
     ヘッダー・メニュー
     ========================================================= */
  const header = $('#header'), menuBtn = $('#menuBtn'), gnav = $('#gnav');
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    gnav.classList.toggle('open', open);
  });
  $$('a', gnav).forEach(a => a.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', 'false'); gnav.classList.remove('open');
  }));

  /* =========================================================
     FV — カップと6本の板（物理＋粒子）
     ========================================================= */
  const fv = $('.fv'), stage = $('#fvStage'), cupEl = $('#cup');
  const back = $('#fvBack'), fx = $('#fvFx');
  const bctx = back.getContext('2d'), fctx = fx.getContext('2d');
  const toastEl = $('#fvToast');
  let W = 0, H = 0, dpr = 1, mobile = false, compact = false;
  const cup = { x: 0, top: 0, w: 0, h: 0, bottom: 0, tilt: 0, y: 0 };
  let mode = 'mokkin', scrollP = 0, tNow = 0, started = 0;
  const sticks = [];
  const parts = [];
  let maxParts = 500;
  const ptr = { x: -999, y: -999, inside: false, down: false, last: -1, swing: 0, vx: 0, vy: 0, t: 0 };
  let lastInteract = 0, lastHint = -1, lastTick = 0, fontReady = false;

  for (let i = 0; i < 6; i++) {
    sticks.push({ i, rise: 0, vr: 0, ang: 0, va: 0, target: 0, flash: 0, hits: [], flight: null, hover: 0,
      jitter: rnd(-.02, .02), lastTick: 0, out: 0, focus: false });
  }

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function layout() {
    const r = stage.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    mobile = W < 640; compact = W <= 1024;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 2 : 1.75);
    dpr = Math.min(dpr, Math.max(1, Math.sqrt(6e6 / Math.max(1, W * H))));   // 大きいモニターでCanvasが重くならないよう、総画素数に上限
    [back, fx].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const heroEl = $('.fv-hero');
    if (heroEl) stage.style.setProperty('--heroH', heroEl.offsetHeight + 'px');   // スマホ・タブレット：ラベルの下に操作ボタンを置く
    cup.w = cupEl.offsetWidth; cup.h = cupEl.offsetHeight;
    cup.x = cupEl.offsetLeft;               // translateX(-50%) なので offsetLeft = 中心
    cup.top = cupEl.offsetTop; cup.bottom = cup.top + cup.h;
    const modes = $('.fv-modes');
    const tipEl = $('.fv-tip');
    const topLimit = mobile ? modes.offsetTop + modes.offsetHeight + 96 : compact ? Math.max(modes.offsetTop + modes.offsetHeight, tipEl ? tipEl.offsetTop + tipEl.offsetHeight : 0) + 56 : Math.max(96, H * .13);
    const avail = Math.max(120, cup.top - topLimit);
    const inner = cup.w * .86, slot = inner / 6;
    const lens = [1, .93, .86, .8, .74, .68];
    sticks.forEach((s, i) => {
      s.slot = slot;
      s.w = mobile ? slot * .72 : slot * .7;
      s.L = avail * lens[i] + 46;
      s.bx = cup.x + (i - 2.5) * slot;
      s.by = cup.top + 46;            // 支点はカップの中
      s.a0 = (i - 2.5) * (mobile ? .028 : .055) + s.jitter * (mobile ? .5 : 1);
      s.hidden = -(s.L + 30);
    });
    maxParts = Math.round(clamp(W * H / 2600, 160, 520));
  }

  /* --- カップの回転（DOMと同じ変換をCanvasにも） --- */
  function cupTransform(ctx) {
    ctx.translate(0, cup.y);
    ctx.translate(cup.x, cup.bottom); ctx.rotate(cup.tilt); ctx.translate(-cup.x, -cup.bottom);
  }
  function toCup(x, y) { // ステージ座標 → カップ座標（逆変換）
    y -= cup.y;
    const dx = x - cup.x, dy = y - cup.bottom, c = Math.cos(-cup.tilt), s = Math.sin(-cup.tilt);
    return [cup.x + dx * c - dy * s, cup.bottom + dx * s + dy * c];
  }
  function fromCup(x, y) {
    const dx = x - cup.x, dy = y - cup.bottom, c = Math.cos(cup.tilt), s = Math.sin(cup.tilt);
    return [cup.x + dx * c - dy * s, cup.bottom + dx * s + dy * c + cup.y];
  }
  function stickPose(s) {
    const e = s.out;
    let rise = s.rise + e * (H * 1.25);
    let a = s.a0 + s.ang + e * (s.i - 2.5) * .22;
    let ox = 0, oy = 0;
    if (s.flight) {
      const f = clamp(s.flight.t / s.flight.dur);
      oy = -4 * f * (1 - f) * H * .5;
      ox = Math.sin(f * Math.PI) * s.flight.dir * W * .05;
      a += ease(f) * Math.PI * 4 * s.flight.dir;
    }
    return { rise, a, ox, oy };
  }
  // 板の上端・下端（ステージ座標）
  function stickSeg(s) {
    const p = stickPose(s);
    const sin = Math.sin(p.a), cos = Math.cos(p.a);
    const ax = s.bx + p.ox, ay = s.by + p.oy;
    const len = s.L + p.rise;
    let top = [ax + sin * len, ay - cos * len];
    let bot = [ax + sin * (len - s.L + 40), ay - cos * (len - s.L + 40)];
    if (s.flight) { // 回転中は中心まわり
      const cx = ax + sin * (len - s.L / 2), cy = ay - cos * (len - s.L / 2);
      top = [cx + sin * s.L / 2, cy - cos * s.L / 2]; bot = [cx - sin * s.L / 2, cy + cos * s.L / 2];
    }
    return [fromCup(...top), fromCup(...bot)];
  }

  /* --- 描画：板 --- */
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.round(clamp(c * k, 0, 255));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }
  function drawStick(ctx, s) {
    const p = stickPose(s);
    const col = NOTE_COLORS[s.i];
    const w = s.w, L = s.L;
    ctx.save();
    if (s.flight) {
      const sin = Math.sin(s.a0), cos = Math.cos(s.a0);
      const len = L + p.rise;
      ctx.translate(s.bx + p.ox + sin * (len - L / 2), s.by + p.oy - cos * (len - L / 2));
      ctx.rotate(p.a); ctx.translate(0, L / 2);
    } else {
      ctx.translate(s.bx, s.by); ctx.rotate(p.a); ctx.translate(0, -p.rise);
    }
    const sq = 1 + s.flash * .07;
    ctx.scale(sq, 1 / sq);
    ctx.lineWidth = mobile ? 3 : 4; ctx.strokeStyle = INK;
    const top = -L, labelY = top + w * .55;
    if (mode === 'mokkin') {
      roundRect(ctx, -w / 2, top, w, L + 10, w * .26);
      ctx.fillStyle = col; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.09)'; ctx.fillRect(w / 2 - w * .16, top, w * .16, L + 10);
      ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.fillRect(-w / 2, top, w, w * .12);
      ctx.strokeStyle = 'rgba(120,70,20,.13)'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        const gx = -w * .3 + k * w * .19;
        ctx.beginPath(); ctx.moveTo(gx, top); ctx.bezierCurveTo(gx + 6, top + L * .3, gx - 6, top + L * .6, gx + 3, top + L); ctx.stroke();
      }
      ctx.restore();
      ctx.lineWidth = mobile ? 3 : 4; ctx.strokeStyle = INK;
      roundRect(ctx, -w / 2, top, w, L + 10, w * .26); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, top + L * .26, Math.max(4, w * .09), 0, Math.PI * 2);
      ctx.fillStyle = '#c9a24a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    } else if (mode === 'taiko') {
      const br = w * .5, sw = w * .24;
      roundRect(ctx, -sw / 2, top + br, sw, L, sw / 2);
      ctx.fillStyle = '#e2b57b'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, top + br, br, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = mobile ? 3 : 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(-br * .3, top + br * .7, br * .28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
    } else {
      const cw = w * .86;
      roundRect(ctx, -cw / 2, top, cw, L + 10, cw / 2);
      ctx.fillStyle = '#fbf1dc'; ctx.fill();
      ctx.save(); ctx.clip();
      const bandY = top + L * .3;
      ctx.fillStyle = '#e8442f'; ctx.fillRect(-cw / 2, bandY, cw, cw * .42);
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(-cw / 2, bandY - 3, cw, 3); ctx.fillRect(-cw / 2, bandY + cw * .42, cw, 3);
      const dots = ['#e8442f', '#f4c430', '#79bf8f'];
      for (let k = 0; k < 9; k++) {
        const dx = ((k * 37 + s.i * 13) % 100) / 100 - .5, dy = ((k * 53 + s.i * 7) % 100) / 100;
        ctx.beginPath(); ctx.arc(dx * cw * .8, top + cw * .6 + dy * L * .7 + (dy > .25 ? cw * .5 : 0), cw * .07, 0, Math.PI * 2);
        ctx.fillStyle = dots[k % 3]; ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(cw / 2 - cw * .16, top, cw * .16, L + 10);
      ctx.restore();
      ctx.lineWidth = mobile ? 3 : 4; roundRect(ctx, -cw / 2, top, cw, L + 10, cw / 2); ctx.stroke();
    }
    // 音名
    ctx.fillStyle = 'rgba(31,58,44,.62)';
    ctx.font = `900 ${Math.round(clamp(w * .3, 11, 19))}px "M PLUS Rounded 1c", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (mode !== 'taiko') ctx.fillText(NOTE_NAMES[s.i], 0, labelY);
    else ctx.fillText(NOTE_NAMES[s.i], 0, top + w * .5);
    if (s.flash > .01) {
      ctx.globalAlpha = s.flash * .5; ctx.fillStyle = '#fff';
      roundRect(ctx, -w / 2, top, w, L * .5, w * .26); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (s.focus) {
      ctx.strokeStyle = '#e8442f'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
      roundRect(ctx, -w / 2 - 8, top - 8, w + 16, L * .6, w * .3); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawBack() {
    bctx.clearRect(0, 0, W, H);
    bctx.save(); cupTransform(bctx);
    // カップの口（奥）
    bctx.beginPath();
    bctx.ellipse(cup.x, cup.top + 8, cup.w * .5, mobile ? 18 : 26, 0, Math.PI, 0);
    bctx.fillStyle = '#123f2a'; bctx.fill();
    bctx.lineWidth = 5; bctx.strokeStyle = INK; bctx.stroke();
    // 飛んでいない板
    sticks.forEach(s => { if (!s.flight) drawStick(bctx, s); });
    bctx.restore();
  }

  /* --- 粒子 --- */
  function spawn(type, x, y, o = {}) {
    if (parts.length >= maxParts) parts.splice(0, parts.length - maxParts + 1);
    parts.push(Object.assign({ type, x, y, vx: 0, vy: 0, r: 5, life: 5, age: 0, rot: rnd(0, 6.28), vrot: rnd(-8, 8), col: '#f4c430' }, o));
  }
  function burst(s, vel, x, y) {
    const col = NOTE_COLORS[s.i] === '#fbf1dc' ? '#f4c430' : NOTE_COLORS[s.i];
    const n = Math.round((mobile ? 5 : 8) + vel * 6);
    for (let k = 0; k < n; k++) {
      const a = rnd(-Math.PI * .95, -Math.PI * .05), sp = rnd(260, 620) * (.6 + vel * .5);
      if (mode === 'shaker') spawn('seed', x, y, { vx: Math.cos(a) * sp * 1.1, vy: Math.sin(a) * sp, r: rnd(2.5, 4), col: '#d9a464', life: rnd(3, 5) });
      else spawn(k % 3 === 0 ? 'note' : 'dot', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(4, 8), col: k % 4 === 3 ? '#fbf1dc' : col, life: rnd(4, 7) });
    }
    const chips = Math.round(2 + vel * 4);
    for (let k = 0; k < chips; k++) {
      const a = rnd(-Math.PI, 0), sp = rnd(150, 420);
      spawn('chip', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(4, 7), col: k % 2 ? '#e2b57b' : '#c58a4a', life: rnd(3, 5) });
    }
    if (mode === 'taiko') {
      spawn('ring', x, y, { r: 10, life: .7, col });
      spawn('ring', x, y, { r: 4, life: .9, col: INK });
    }
  }
  const ONO = {
    mokkin: ['ぽこっ', 'ぽん', 'ぽこ', 'ぽろん', 'ぴこっ', 'ぽこぽこ'],
    taiko: ['どん', 'とんっ', 'とん', 'とと', 'たんっ', 'とんとん'],
    shaker: ['しゃかっ', 'しゃら', 'しゃか', 'しゃっ', 'しゃかしゃか', 'しゃら']
  };
  function onomatopoeia(txt, x, y, col, size) {
    const half = txt.length * size * .5, hh = size * .7;
    const sr = stage.getBoundingClientRect();
    let minY = header.getBoundingClientRect().bottom - sr.top + hh + 50;
    if (compact) minY = Math.max(minY, $('.fv-modes').getBoundingClientRect().bottom - sr.top + hh + (mobile ? 96 : 40));
    y = Math.max(y, minY);
    x = clamp(x, half + 8, W - half - 8);
    if (!compact) {
      // 左のラベル（商品説明）と右の操作説明に、文字が重ならないようにずらす
      ['.fv-hero', '.fv-lead'].forEach(sel => {
        const b = $(sel).getBoundingClientRect();
        if (!b.width) return;
        const bl = b.left - sr.left, br = b.right - sr.left, bt = b.top - sr.top, bb = b.bottom - sr.top;
        if (x + half > bl - 10 && x - half < br + 10 && y + hh > bt && y - hh < bb) x = (bl + br) / 2 < W / 2 ? br + 10 + half : bl - 10 - half;
      });
    }
    spawn('text', x, y, { txt, vx: rnd(-30, 30), vy: -80, life: 1.15, col, size, rot: rnd(-.25, .25), vrot: 0 });
  }

  /* --- 叩く --- */
  function hit(i, vel = .8, side = 0, opts = {}) {
    const s = sticks[i];
    if (!s || s.out > .3) return;
    const now = performance.now();
    lastInteract = now;
    if (!opts.demo) {
      stage.classList.add('played');
      play[mode](i, .45 + vel * .55);
      if (!S.on && now - lastHint > 4000) {
        if (lastHint < 0) toast('いまは音がオフです。右上の「音」で鳴らせます');
        lastHint = now;
        toggles.forEach(b => { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); });
      }
    }
    if (reduce) { s.flash = 1; renderStatic(); setTimeout(() => { s.flash = 0; renderStatic(); }, 160); return; }
    s.vr += 320 + vel * 300;
    s.va += (side || rnd(-1, 1)) * (1.2 + vel * 1.6);
    s.flash = 1;
    const [top] = stickSeg(s);
    burst(s, vel, top[0], top[1]);
    const col = NOTE_COLORS[i] === '#fbf1dc' ? '#f4c430' : NOTE_COLORS[i];
    onomatopoeia(ONO[mode][i], top[0] + rnd(-10, 10), top[1] - 34, col, (mobile ? 22 : 30) + vel * 10);
    const k = $$('.fv-keys kbd')[i];
    if (k) { k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 140); }
    if (opts.demo) return;
    s.hits = s.hits.filter(t => now - t < 1100); s.hits.push(now);
    if (s.hits.length >= 3 && !s.flight) { s.hits = []; launch(s); }
  }
  function launch(s) {
    s.flight = { t: 0, dur: 1.45, dir: s.i < 3 ? -1 : 1 };
    onomatopoeia('ぽーん！', stickSeg(s)[0][0], stickSeg(s)[0][1] - 40, '#e8442f', mobile ? 30 : 42);
    if (S.on) { const t0 = S.ctx.currentTime; for (let k = 0; k < 4; k++) mokkin(FREQS[s.i] * Math.pow(2, k / 3), .4, k * .06); }
  }
  function land(s) {
    s.flight = null; s.vr = -260; s.va = rnd(-2, 2);
    cupEl.classList.remove('shake'); void cupEl.offsetWidth; cupEl.classList.add('shake');
    kakon();
    const [x, y] = fromCup(s.bx, cup.top);
    for (let k = 0; k < 16; k++) {
      const a = rnd(-Math.PI, 0), sp = rnd(200, 560);
      spawn('chip', x + rnd(-20, 20), y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(4, 8), col: k % 2 ? '#e2b57b' : '#c58a4a', life: rnd(3, 5) });
    }
    onomatopoeia('かこん！', x, y - 60, '#fbf1dc', mobile ? 28 : 38);
  }

  function pick(x, y) {
    let best = -1, bd = 1e9;
    sticks.forEach((s, i) => {
      if (s.flight || s.out > .2) return;
      const [a, b] = stickSeg(s);
      const vx = a[0] - b[0], vy = a[1] - b[1], l2 = vx * vx + vy * vy || 1;
      const t = clamp(((x - b[0]) * vx + (y - b[1]) * vy) / l2, 0, 1.12);
      const px = b[0] + vx * t, py = b[1] + vy * t;
      const d = Math.hypot(x - px, y - py) - s.w / 2;
      if (d < bd) { bd = d; best = i; }
    });
    return bd < (mobile ? 14 : 10) ? best : -1;
  }

  /* --- ポインター --- */
  function localPt(e) { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  stage.addEventListener('pointermove', e => {
    const [x, y] = localPt(e), now = performance.now();
    const dt = Math.max(1, now - ptr.t) / 1000;
    ptr.vx = (x - ptr.x) / dt; ptr.vy = (y - ptr.y) / dt; ptr.t = now;
    ptr.x = x; ptr.y = y;
    ptr.inside = !e.target.closest('button,a');
    if (ptr.down) {
      const i = pick(x, y);
      if (i >= 0 && i !== ptr.last) {
        const sp = Math.hypot(ptr.vx, ptr.vy);
        hit(i, clamp(sp / 2200, .3, 1), Math.sign(ptr.vx) || 1);
        ptr.last = i;
      } else if (i < 0) ptr.last = -1;
    }
  });
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button,a')) return;
    const [x, y] = localPt(e);
    ptr.x = x; ptr.y = y; ptr.down = true; ptr.swing = 1;
    const i = pick(x, y);
    if (i >= 0) {
      const [a] = stickSeg(sticks[i]);
      hit(i, .85, x < a[0] ? 1 : -1);
      ptr.last = i;
    } else ptr.last = -1;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => stage.addEventListener(t, e => {
    ptr.down = false; ptr.last = -1;
    if (t === 'pointerleave') ptr.inside = false;
  }));
  if (fine) stage.style.cursor = 'none';

  /* --- キーボード・支援技術 --- */
  const KEYS = ['a', 's', 'd', 'f', 'g', 'h'];
  window.addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    const i = KEYS.indexOf(e.key.toLowerCase());
    if (i >= 0 && scrollP < .35 && fvVisible) hit(i, .8);
  });
  $$('.fv-notes button').forEach(b => {
    const i = +b.dataset.note;
    b.addEventListener('click', () => hit(i, .8));
    b.addEventListener('focus', () => { sticks[i].focus = true; if (reduce) renderStatic(); });
    b.addEventListener('blur', () => { sticks[i].focus = false; if (reduce) renderStatic(); });
  });

  /* --- 中身の入れかえ --- */
  const modeBtns = $$('.fv-modes button');
  modeBtns.forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.mode;
    if (m === mode) return;
    modeBtns.forEach(x => x.setAttribute('aria-checked', String(x === b)));
    lastInteract = performance.now();
    if (reduce) { mode = m; renderStatic(); play[mode](2, .7); return; }
    sticks.forEach(s => { s.target = s.hidden; });
    setTimeout(() => {
      mode = m;
      sticks.forEach((s, i) => setTimeout(() => {
        s.target = 0; s.vr = 700; s.va = rnd(-1.5, 1.5);
        play[mode](i, .4);
        const [top] = stickSeg(s); burst(s, .2, top[0], top[1] + 30);
      }, i * 90));
    }, 380);
  }));

  /* --- 開幕 --- */
  function intro() {
    stage.classList.add('is-ready');
    setTimeout(() => stage.classList.add('is-live'), 3200);
    setTimeout(() => stage.classList.add('tip-on'), reduce ? 0 : 4400);
    if (reduce) { sticks.forEach(s => { s.rise = 0; s.target = 0; }); renderStatic(); return; }
    sticks.forEach(s => { s.rise = s.hidden; s.target = s.hidden; });
    sticks.forEach((s, i) => setTimeout(() => {
      s.target = 0; s.vr = 980 + i * 30; s.va = rnd(-1.6, 1.6); s.flash = 1;
      play[mode](i, .35);
      const [x, y] = fromCup(s.bx, cup.top);
      for (let k = 0; k < 7; k++) {
        const a = rnd(-Math.PI * .85, -Math.PI * .15), sp = rnd(240, 520);
        spawn(k % 2 ? 'chip' : 'dot', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(3, 6), col: k % 2 ? '#c58a4a' : (NOTE_COLORS[i] === '#fbf1dc' ? '#f4c430' : NOTE_COLORS[i]), life: rnd(3, 5) });
      }
      if (i === 5) { const tp = $('.fv-tip'); const ty = tp ? tp.offsetTop + tp.offsetHeight + (mobile ? 40 : 60) : 0; onomatopoeia('ぽこぽこぽんっ', cup.x + W * .02, Math.max(cup.top - sticks[0].L - 40, ty), '#e8442f', mobile ? 26 : 38); }
    }, 420 + i * 270));
    lastInteract = performance.now() + 3500;
  }

  /* --- 物理ステップ --- */
  function step(dt) {
    const t = performance.now();
    // 放置中は、ときどき自分で鳴る（音オフ時の見本）
    if (!S.on && t - lastInteract > 5200 && scrollP < .1) {
      lastInteract = t - 2600;
      const i = (Math.random() * 6) | 0;
      hit(i, .5, 0, { demo: true });
    }
    sticks.forEach(s => {
      // カーソルに寄りかかる
      let lean = 0, lift = 0;
      if (ptr.inside && !s.flight) {
        const [top] = stickSeg(s);
        const dx = top[0] - ptr.x, dy = top[1] - ptr.y, d = Math.hypot(dx, dy);
        if (d < 220) { lean = clamp(dx / 220, -1, 1) * .07 * (1 - d / 220); lift = (1 - d / 220) * 10; }
      }
      const ka = 140, ca = 7.5, kr = 170, cr = 13;
      for (let n = 0; n < 2; n++) {
        const h = dt / 2;
        s.va += (-ka * (s.ang - lean) - ca * s.va) * h; s.ang += s.va * h;
        s.vr += (-kr * (s.rise - s.target - lift) - cr * s.vr) * h; s.rise += s.vr * h;
      }
      s.flash *= Math.pow(.02, dt);
      if (s.flight) { s.flight.t += dt; if (s.flight.t >= s.flight.dur) land(s); }
      // スクロールで1本ずつ飛び出す
      s.out = ease(clamp((scrollP - .06 - s.i * .07) / .32));
    });
    // 粒子
    const g = 1500;
    const segs = sticks.map(s => (s.out > .5 ? null : stickSeg(s)));
    const [cl] = fromCup(cup.x - cup.w / 2, cup.top), [cr] = fromCup(cup.x + cup.w / 2, cup.top);
    const rimY = cup.top + cup.y;
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.age += dt;
      if (p.age > p.life) { parts.splice(k, 1); continue; }
      if (p.type === 'ring') continue;
      if (p.type === 'text') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= Math.pow(.25, dt); continue; }
      const px = p.x, py = p.y;
      p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
      // 床
      if (p.y > H - p.r) { p.y = H - p.r; p.vy *= -.45; p.vx *= .82; p.vrot *= .7; }
      if (p.x < p.r || p.x > W - p.r) { p.x = clamp(p.x, p.r, W - p.r); p.vx *= -.6; }
      // カップのふち（上面に着地）
      if (p.x > cl && p.x < cr && p.y + p.r > rimY && py + p.r <= rimY + 2) { p.y = rimY - p.r; p.vy *= -.5; p.vx *= .9; }
      else if (p.x > cl && p.x < cr && p.y > rimY) { // カップの側面
        p.x = (p.x - cl < cr - p.x) ? cl - p.r : cr + p.r; p.vx *= -.5;
      }
      // 板にぶつかって弾む（音の粒が別の板を鳴らす）
      if (p.type === 'chip') continue;
      for (let j = 0; j < 6; j++) {
        const sg = segs[j]; if (!sg) continue;
        const s = sticks[j], [a, b] = sg;
        const vx = a[0] - b[0], vy = a[1] - b[1], l2 = vx * vx + vy * vy || 1;
        const t2 = clamp(((p.x - b[0]) * vx + (p.y - b[1]) * vy) / l2);
        const qx = b[0] + vx * t2, qy = b[1] + vy * t2;
        let nx = p.x - qx, ny = p.y - qy; const d = Math.hypot(nx, ny), rr = s.w / 2 + p.r;
        if (d < rr && d > .001) {
          nx /= d; ny /= d;
          p.x = qx + nx * rr; p.y = qy + ny * rr;
          const vn = p.vx * nx + p.vy * ny;
          if (vn < 0) {
            p.vx -= 1.7 * vn * nx; p.vy -= 1.7 * vn * ny;
            if (-vn > 420 && t2 > .55) {
              s.va += -nx * .9; s.flash = Math.max(s.flash, .35);
              if (S.on && t - s.lastTick > 140 && t - lastTick > 45) {
                s.lastTick = t; lastTick = t; play[mode](j, .12);
              }
            }
          }
        }
      }
    }
  }

  /* --- 描画：手前（粒子・擬音・ばちカーソル） --- */
  function drawNote(ctx, p, a) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot) * .4); ctx.globalAlpha = a;
    ctx.fillStyle = p.col; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.15, p.r * .85, -.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.r, -1); ctx.lineTo(p.r, -p.r * 3.2); ctx.quadraticCurveTo(p.r * 2.4, -p.r * 2.6, p.r * 2, -p.r * 1.4); ctx.stroke();
    ctx.restore();
  }
  function drawFx() {
    fctx.clearRect(0, 0, W, H);
    // 飛んでいる板は手前に
    sticks.forEach(s => { if (s.flight) { fctx.save(); cupTransform(fctx); drawStick(fctx, s); fctx.restore(); } });
    for (const p of parts) {
      const a = clamp((p.life - p.age) / .6);
      if (p.type === 'note') drawNote(fctx, p, a);
      else if (p.type === 'dot' || p.type === 'seed') {
        fctx.globalAlpha = a; fctx.fillStyle = p.col; fctx.strokeStyle = INK; fctx.lineWidth = p.type === 'seed' ? 1.5 : 2;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fctx.fill(); fctx.stroke(); fctx.globalAlpha = 1;
      } else if (p.type === 'chip') {
        fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.globalAlpha = a;
        fctx.fillStyle = p.col; fctx.beginPath(); fctx.moveTo(-p.r, -p.r * .35); fctx.lineTo(p.r, -p.r * .5); fctx.lineTo(p.r * .7, p.r * .45); fctx.lineTo(-p.r * .8, p.r * .3); fctx.closePath(); fctx.fill();
        fctx.restore();
      } else if (p.type === 'ring') {
        const f = p.age / p.life;
        fctx.save(); fctx.beginPath(); fctx.rect(0, 0, W, cup.top + cup.y - 6); fctx.clip();
        fctx.globalAlpha = 1 - f; fctx.strokeStyle = p.col; fctx.lineWidth = 5 * (1 - f) + 1;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.r + f * 110, 0, Math.PI * 2); fctx.stroke(); fctx.globalAlpha = 1;
        fctx.restore();
      } else if (p.type === 'text' && fontReady) {
        const f = p.age / p.life, sc = f < .15 ? .6 + f / .15 * .5 : 1.1 - (f - .15) * .12;
        fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.scale(sc, sc); fctx.globalAlpha = clamp((1 - f) * 3);
        fctx.font = `${Math.round(p.size)}px "Rampart One"`; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
        fctx.lineJoin = 'round'; fctx.lineWidth = 7; fctx.strokeStyle = INK; fctx.strokeText(p.txt, 0, 0);
        fctx.fillStyle = p.col; fctx.fillText(p.txt, 0, 0);
        fctx.restore();
      }
    }
    fctx.globalAlpha = 1;
    // ばちのカーソル
    if (fine && ptr.inside && scrollP < .5) {
      ptr.swing *= .82;
      const ang = -.75 + ptr.swing * .5;
      fctx.save(); fctx.translate(ptr.x, ptr.y); fctx.rotate(ang);
      fctx.lineWidth = 3; fctx.strokeStyle = INK;
      roundRect(fctx, -5, 8, 10, 120, 5); fctx.fillStyle = '#e2b57b'; fctx.fill(); fctx.stroke();
      fctx.beginPath(); fctx.arc(0, 0, 15, 0, Math.PI * 2); fctx.fillStyle = '#f3ead8'; fctx.fill(); fctx.stroke();
      fctx.beginPath(); fctx.arc(-5, -5, 5, 0, Math.PI * 2); fctx.fillStyle = 'rgba(255,255,255,.8)'; fctx.fill();
      fctx.restore();
    }
  }

  /* --- スクロール --- */
  function onScroll() {
    const r = fv.getBoundingClientRect();
    const span = Math.max(1, fv.offsetHeight - innerHeight);
    scrollP = clamp(-r.top / span);
    header.classList.toggle('is-solid', scrollY > innerHeight * .6);
    if (reduce) return;
    cup.tilt = -ease(clamp((scrollP - .1) / .7)) * .14;
    cup.y = ease(clamp((scrollP - .4) / .6)) * 40;
    cupEl.style.setProperty('--tilt', (cup.tilt * 180 / Math.PI).toFixed(2) + 'deg');
    cupEl.style.setProperty('--cupY', cup.y.toFixed(1) + 'px');
    stage.style.setProperty('--out', scrollP.toFixed(3));
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* --- ループ --- */
  let raf = 0, last = 0, fvVisible = true;
  function frame(now) {
    raf = 0;
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
    step(dt); drawBack(); drawFx();
    if (fvVisible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function startLoop() { if (!raf && !reduce && fvVisible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function renderStatic() { drawBack(); drawFx(); }
  new IntersectionObserver(es => { fvVisible = es[0].isIntersecting; startLoop(); }, { threshold: 0 }).observe(fv);
  document.addEventListener('visibilitychange', startLoop);
  let rT;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { layout(); onScroll(); if (reduce) renderStatic(); }, 120); });

  function boot() {
    layout(); onScroll(); intro(); startLoop();
  }
  const fontsP = document.fonts && document.fonts.load ? Promise.all([
    document.fonts.load('30px "Rampart One"', 'ぽこっ'), document.fonts.load('900 16px "M PLUS Rounded 1c"', 'ドレミソラ')
  ]) : Promise.resolve();
  Promise.race([fontsP, new Promise(r => setTimeout(r, 1200))]).then(() => { fontReady = true; layout(); if (reduce) renderStatic(); });
  requestAnimationFrame(boot);

  /* =========================================================
     見出しに刺さる板（ページ全体がメロディになる）
     ========================================================= */
  const pegs = $$('.peg');
  const pegIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const p = e.target; pegIO.unobserve(p);
    p.classList.add('is-in');
    setTimeout(() => mokkin(FREQS[+p.dataset.peg], .35), 380);
  }), { threshold: .9, rootMargin: '0px 0px -12% 0px' });
  pegs.forEach(p => {
    if (reduce) p.classList.add('is-in'); else pegIO.observe(p);
    p.addEventListener('click', async () => {
      await wantSound();
      mokkin(FREQS[+p.dataset.peg], .9);
      p.classList.remove('is-in', 'hit'); void p.offsetWidth; p.style.opacity = 1; p.classList.add('hit');
    });
  });

  /* =========================================================
     リズム盤（8拍シーケンサー）
     ========================================================= */
  const ROWS = [
    { k: 'm', n: 4, label: 'ラ' }, { k: 'm', n: 3, label: 'ソ' }, { k: 'm', n: 2, label: 'ミ' },
    { k: 'm', n: 1, label: 'レ' }, { k: 'm', n: 0, label: 'ド' },
    { k: 't', label: 'たいこ', short: 'とん', col: '#e8442f' }, { k: 's', label: 'シェイカー', short: 'しゃか', col: '#ffffff' }
  ];
  const PRESETS = {
    walk: ['........', '....x...', '..x...x.', '........', 'x.......', 'x...x...', '..x...x.'],
    rain: ['x.......', '.x...x..', '..x...x.', '...x...x', '....x...', 'x.......', 'xxxxxxxx'],
    party: ['...x....', '..x.x...', '.x...x..', '......x.', 'x......x', 'x.x.x.x.', '.x.x.x.x'],
    clear: ['........', '........', '........', '........', '........', '........', '........']
  };
  const board = $('#board');
  const grid = ROWS.map(() => Array(8).fill(false));
  const cells = [];
  board.appendChild(Object.assign(document.createElement('span'), { className: 'beat corner' }));
  const beats = [];
  for (let c = 0; c < 8; c++) {
    const b = document.createElement('span'); b.className = 'beat'; b.textContent = c + 1; b.setAttribute('aria-hidden', 'true');
    b.style.setProperty('--c', c + 2);
    board.appendChild(b); beats.push(b);
  }
  ROWS.forEach((row, r) => {
    const sep = r === 5 ? ' sep' : '';
    const lab = document.createElement('div'); lab.className = 'rl' + sep; lab.setAttribute('role', 'rowheader');
    lab.style.setProperty('--r', r + 2);
    const col = row.k === 'm' ? NOTE_COLORS[row.n] : row.col;
    lab.innerHTML = `<i style="background:${col}"></i><b>${row.k === 'm' ? 'もっきん ' + row.label : row.label}</b><small aria-hidden="true">${row.short || row.label}</small>`;
    if (r === 5) { const dv = document.createElement('span'); dv.className = 'divider'; dv.setAttribute('aria-hidden', 'true'); board.appendChild(dv); }
    lab.setAttribute('aria-label', row.k === 'm' ? 'もっきん ' + row.label : row.label);
    board.appendChild(lab);
    cells[r] = [];
    for (let c = 0; c < 8; c++) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cell' + sep; b.style.setProperty('--cc', col);
      b.style.setProperty('--r', r + 2); b.style.setProperty('--c', c + 2);
      b.setAttribute('aria-label', `${row.k === 'm' ? 'もっきん' + row.label : row.label} ${c + 1}拍目`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        grid[r][c] = !grid[r][c]; paintCell(r, c);
        if (grid[r][c]) sound(r, .7);
      });
      board.appendChild(b); cells[r][c] = b;
    }
  });
  function paintCell(r, c) { const b = cells[r][c]; b.classList.toggle('on', grid[r][c]); b.setAttribute('aria-pressed', String(grid[r][c])); }
  function sound(r, v) { const row = ROWS[r]; if (row.k === 'm') mokkin(FREQS[row.n], v); else if (row.k === 't') taiko(1, v); else shaker(2, v); }
  function loadPreset(name) { PRESETS[name].forEach((str, r) => [...str].forEach((ch, c) => { grid[r][c] = ch === 'x'; paintCell(r, c); })); }
  loadPreset('walk');
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => loadPreset(b.dataset.preset)));
  let bpm = 100, seqTimer = 0, col = -1, nextAt = 0;
  $$('[data-tempo]').forEach(b => b.addEventListener('click', () => {
    bpm = +b.dataset.tempo; $$('[data-tempo]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
  }));
  const seqBtn = $('#seqPlay');
  function tick() {
    col = (col + 1) % 8;
    beats.forEach((b, i) => b.classList.toggle('now', i === col));
    cells.forEach((row, r) => row.forEach((b, c) => {
      b.classList.toggle('col-now', c === col);
      if (c === col && grid[r][c]) { sound(r, .75); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    }));
    const iv = 60000 / bpm / 2;
    nextAt += iv;
    seqTimer = setTimeout(tick, Math.max(10, nextAt - performance.now()));
  }
  function stopSeq() {
    clearTimeout(seqTimer); seqTimer = 0; col = -1;
    beats.forEach(b => b.classList.remove('now')); cells.flat().forEach(b => b.classList.remove('col-now'));
    seqBtn.setAttribute('aria-pressed', 'false'); seqBtn.querySelector('.txt').textContent = '鳴らす';
  }
  seqBtn.addEventListener('click', async () => {
    if (seqTimer) { stopSeq(); return; }
    await wantSound();
    seqBtn.setAttribute('aria-pressed', 'true'); seqBtn.querySelector('.txt').textContent = 'とめる';
    nextAt = performance.now(); tick();
  });
  new IntersectionObserver(es => { if (!es[0].isIntersecting && seqTimer) stopSeq(); }).observe($('#play'));

  /* =========================================================
     楽器ごとの試聴
     ========================================================= */
  $$('[data-listen]').forEach(b => b.addEventListener('click', async () => {
    await wantSound();
    const k = b.dataset.listen;
    if (k === 'mokkin') [0, 2, 3, 5, 4, 3, 2, 0].forEach((n, i) => mokkin(FREQS[n], .8, i * .17));
    if (k === 'taiko') [[1, 0], [1, .3], [3, .45], [1, .6], [0, .9]].forEach(([n, d]) => taiko(n, .9, d));
    if (k === 'shaker') [0, .15, .3, .45, .6, .68, .75, .9].forEach((d, i) => shaker(i % 4, i % 2 ? .6 : 1, d));
  }));

  /* =========================================================
     調律の体験
     ========================================================= */
  const tuneBar = $('#tuneBar'), needle = $('#tuneNeedle'), read = $('#tuneRead');
  const cutBtn = $('#tuneCut');
  let cents = 0, cuts = 0;
  function tuneReset() { cents = -Math.round(rnd(52, 78)); cuts = 0; cutBtn.disabled = false; tuneShow(); }
  function tuneShow() {
    needle.style.transform = `rotate(${clamp(cents, -100, 100) * .82}deg)`;
    tuneBar.style.setProperty('--bw', (92 - cuts * 1.6) + '%');
    const ok = Math.abs(cents) <= 10, over = cents > 10;
    tuneBar.classList.toggle('ok', ok); tuneBar.classList.toggle('over', over);
    if (ok) read.textContent = `ぴったり！（${cents >= 0 ? '+' : ''}${cents}セント）この板は出荷できます`;
    else if (over) { read.textContent = `削りすぎ。ドより ${cents}セント高い（この板は使えません）`; cutBtn.disabled = true; }
    else read.textContent = `いまの音：ドより ${-cents}セント低い`;
  }
  async function tuneTap() {
    await wantSound();
    mokkin(FREQS[0] * Math.pow(2, cents / 1200), .9);
    tuneBar.classList.remove('tap'); void tuneBar.offsetWidth; tuneBar.classList.add('tap');
  }
  $('#tuneTap').addEventListener('click', tuneTap);
  cutBtn.addEventListener('click', () => { cuts++; cents += Math.round(rnd(13, 24)); tuneShow(); tuneTap(); });
  $('#tuneReset').addEventListener('click', tuneReset);
  tuneReset();

  /* =========================================================
     名入れプレビュー
     ========================================================= */
  const eIn = $('#engraveName'), eOut = $('#engraveOut');
  function engrave() {
    const v = eIn.value.trim();
    eOut.textContent = v || 'なまえ';
    eOut.className = 'eng-out ' + ($('input[name="efont"]:checked') || { value: 'maru' }).value;
  }
  eIn.addEventListener('input', engrave);
  $$('input[name="efont"]').forEach(r => r.addEventListener('change', engrave));

  /* =========================================================
     注文（デモ）
     ========================================================= */
  const order = $('#order');
  const yen = n => n.toLocaleString('ja-JP');
  function calc() {
    const items = $$('input[name="item"]:checked', order);
    let sub = items.reduce((a, b) => a + +b.value, 0);
    if (items.length && $('input[name="engrave"]', order).checked) sub += 880;
    const ship = sub === 0 ? 0 : sub >= 11000 ? 0 : 660;
    $('#oShip').textContent = sub === 0 ? '—' : ship ? '660円' : '無料';
    $('#oTotal').textContent = yen(sub + ship);
    return { items, total: sub + ship };
  }
  order.addEventListener('change', calc); calc();
  order.addEventListener('submit', e => {
    e.preventDefault();
    const { items, total } = calc();
    $('#oMsg').textContent = items.length
      ? `デザインサンプルのため、実際の注文はされません（${items.map(i => i.dataset.name).join('・')}／合計${yen(total)}円）。`
      : '商品をひとつ以上選んでください。';
  });

  /* =========================================================
     このページのメロディ
     ========================================================= */
  const mBtn = $('#melodyBtn');
  mBtn.addEventListener('click', async () => {
    await wantSound();
    const is = $$('.pegs i', mBtn);
    is.forEach((el, k) => {
      const n = +el.dataset.n, d = k * .32 + (k === 7 ? .16 : 0);
      mokkin(FREQS[n], .85, d);
      setTimeout(() => { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 260); }, d * 1000);
    });
  });
})();
