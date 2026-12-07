/* SALT & GOLD — 動きと操作 */
(() => {
  'use strict';
  const root = document.documentElement;
  const MOTION = root.classList.contains('motion');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const isSP = () => window.matchMedia('(max-width: 820px)').matches;

  /* ---------- トースト ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2800);
  };
  $$('.js-demo').forEach((b) => b.addEventListener('click', () => toast('これは制作サンプルです。地図・注文・SNSにはつながりません。')));

  /* ---------- 0. ローディング（油の温度＝読み込み率） ---------- */
  const fvA = $('#fvVideoA');
  const fvB = $('#fvVideoB');
  const open = () => {
    if (root.classList.contains('is-open')) return;
    root.classList.add('is-open');
    try { sessionStorage.setItem('sg-visited', '1'); } catch (e) { /* 保存できなくても続ける */ }
    if (MOTION) setTimeout(startFvVideo, 500); else startFvVideo();
  };

  const loader = $('#loader');
  if (MOTION && !root.classList.contains('revisit')) {
    const tempEl = $('#loaderTemp');
    const barEl = $('#loaderBar');
    const jobs = [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => { if (fvA.readyState >= 3) r(); else { fvA.addEventListener('canplaythrough', r, { once: true }); fvA.addEventListener('error', r, { once: true }); } }),
      new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = 'assets/img/poster-fv.webp'; }),
      new Promise((r) => { if (document.readyState === 'complete') r(); else window.addEventListener('load', r, { once: true }); }),
    ];
    let done = 0;
    let shown = 0;
    let finished = false;
    const started = performance.now();
    jobs.forEach((p) => p.then(() => { done += 1; }));
    const tick = () => {
      const target = (done / jobs.length) * 180;
      shown += Math.max(0.6, (target - shown) * 0.12);
      shown = Math.min(shown, target);
      tempEl.textContent = Math.round(shown);
      barEl.style.width = (shown / 180) * 100 + '%';
      if (shown >= 180 && !finished) {
        finished = true;
        loader.classList.add('is-full');
        const wait = Math.max(400, 600 - (performance.now() - started));
        setTimeout(() => { loader.classList.add('is-done'); open(); }, wait);
        setTimeout(() => loader.remove(), wait + 800);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // 読み込みが止まっても6秒で始める
    setTimeout(() => { done = jobs.length; }, 6000);
  } else {
    if (loader) loader.remove();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open); else open();
  }

  /* ---------- 1. FV 動画：2本を重ねて継ぎ目を溶かす ---------- */
  function startFvVideo() {
    if (!MOTION) return; // 動きを減らす設定では静止画のまま
    let front = fvA;
    let back = fvB;
    const FADE = 0.4;
    const play = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    front.currentTime = 0;
    play(front);
    const watch = () => {
      if (front.duration && front.currentTime > front.duration - FADE - 0.05 && back.paused) {
        back.currentTime = 0;
        play(back);
        back.classList.add('is-front');
        front.classList.remove('is-front');
        const old = front;
        setTimeout(() => { old.pause(); }, FADE * 1000 + 100);
        [front, back] = [back, front];
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }

  /* ---------- 1. FV：動画からこぼれるスパイス ---------- */
  const fv = $('.fv');
  const canvas = $('#fvSpice');
  if (MOTION && canvas) {
    const ctx = canvas.getContext('2d');
    const frame = $('.fv__frame');
    const COLORS = ['#ffa514', '#c8741e', '#d3121b', '#faf6ee', '#ffb52e'];
    let W = 0, H = 0, dpr = 1;
    const parts = [];
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = fv.clientWidth; H = fv.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(fv);
    const spawn = (fr, fvr) => {
      const x0 = fr.left - fvr.left + Math.random() * fr.width;
      const cx = fr.left - fvr.left + fr.width / 2;
      parts.push({
        x: x0,
        y: fr.top - fvr.top + Math.random() * fr.height * 0.45,
        vx: (x0 - cx) / fr.width * 1.6 + (Math.random() - 0.5) * 0.6,
        vy: 0.4 + Math.random() * 0.8,
        r: 0.8 + Math.random() * 2.2,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        a: 0.9,
        life: 0,
      });
    };
    const loop = () => {
      requestAnimationFrame(loop);
      if (!visible || !root.classList.contains('is-open')) return;
      ctx.clearRect(0, 0, W, H);
      const front = $('.fv__video.is-front');
      const t = front ? front.currentTime : 0;
      const heavy = t > 1.5 && t < 5.5; // 動画の中でスパイスが降る時間
      const max = isSP() ? 35 : 90;
      const rate = heavy ? 0.9 : 0.15;
      if (parts.length < max && Math.random() < rate) {
        const fr = frame.getBoundingClientRect();
        const fvr = fv.getBoundingClientRect();
        spawn(fr, fvr);
        if (heavy) spawn(fr, fvr);
      }
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const p = parts[i];
        p.life += 1;
        p.vy += 0.025;
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.995;
        if (p.life > 160) p.a -= 0.02;
        if (p.a <= 0 || p.y > H + 10) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    requestAnimationFrame(loop);

    /* マウスでフレームが傾き、後ろの英字が逆へずれる */
    const tilt = $('#fvTilt');
    const words = $('#fvWords');
    fv.addEventListener('pointermove', (e) => {
      if (isSP() || e.pointerType !== 'mouse') return;
      const r = fv.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `perspective(900px) rotateY(${nx * 12}deg) rotateX(${-ny * 10}deg)`;
      words.style.translate = `${-nx * 24}px ${-ny * 16}px`;
    });
    fv.addEventListener('pointerleave', () => { tilt.style.transform = ''; words.style.translate = ''; });
  }

  /* ---------- ヘッダー・メニュー ---------- */
  const header = $('#header');
  const menuBtn = $('#menuBtn');
  const nav = $('#nav');
  const setMenu = (on) => {
    nav.classList.toggle('is-open', on);
    menuBtn.setAttribute('aria-expanded', String(on));
    menuBtn.querySelector('.sr').textContent = on ? 'メニューを閉じる' : 'メニューを開く';
    document.body.style.overflow = on ? 'hidden' : '';
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

  /* ---------- スクロールに連動する動き ---------- */
  const stage = $('#fvStage');
  const story = $('#story');
  const storyMedia = $$('.story__m');
  const storySteps = $$('.story__s');
  const storyDots = $$('.story__dot');
  const storyBar = $('#storyBar');
  const storyTemp = $('#storyTemp');
  const storySticky = $('.story__sticky');
  const spOrder = $('#spOrder');
  const orderSec = $('#order');
  const TEMPS = ['', '160→180℃', '', ''];
  let scene = -1;
  const setScene = (i) => {
    if (i === scene) return;
    scene = i;
    storyMedia.forEach((m, k) => {
      m.classList.toggle('is-active', k === i);
      const v = $('video', m);
      if (!v) return;
      if (k === i && MOTION) { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
    });
    storySteps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    storyDots.forEach((d, k) => d.classList.toggle('is-active', k <= i));
    storyTemp.textContent = TEMPS[i];
    storySticky.style.setProperty('--glow', String(i / 3));
  };

  let lastY = window.scrollY;
  let dir = 1;
  const onScroll = () => {
    const y = window.scrollY;
    dir = y >= lastY ? 1 : -1;
    lastY = y;
    const vh = window.innerHeight;
    header.classList.toggle('is-scrolled', y > 40);
    if (MOTION) stage.style.setProperty('--p', clamp(y / vh, 0, 1).toFixed(3));

    const r = story.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - vh), 0, 1);
    storyBar.style.width = p * 100 + '%';
    if (r.top < vh && r.bottom > 0) setScene(Math.min(3, Math.floor(p * 4)));
    else if (scene !== -1) { storyMedia.forEach((m) => { const v = $('video', m); if (v) v.pause(); }); scene = -1; }

    const or = orderSec.getBoundingClientRect();
    spOrder.classList.toggle('is-show', y > vh * 0.8 && or.top > vh * 0.6);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* 塩の粒（こだわり 04） */
  const saltFall = $('#saltFall');
  if (MOTION && saltFall) {
    for (let i = 0; i < 28; i += 1) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.animationDuration = 1.6 + Math.random() * 2 + 's';
      s.style.animationDelay = -Math.random() * 3 + 's';
      s.style.opacity = 0.4 + Math.random() * 0.6;
      saltFall.appendChild(s);
    }
  }

  /* ---------- 2. 流れる帯：スクロールの向きで流れも変わる ---------- */
  const track = $('#marquee');
  if (track) {
    const unit = track.firstElementChild;
    for (let i = 0; i < 5; i += 1) track.appendChild(unit.cloneNode(true));
    if (MOTION) {
      let x = 0;
      let speed = 1;
      const run = () => {
        const w = unit.offsetWidth;
        speed += (dir - speed) * 0.05;
        x -= speed * (w / (20 * 60)); // 1周 約20秒
        if (x <= -w) x += w;
        if (x > 0) x -= w;
        track.style.transform = `translate3d(${x}px,0,0)`;
        requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }
  }

  /* ---------- 画面に入ったら表示・動画を再生 ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { orderSec.classList.add('is-in'); obs.disconnect(); } }, { threshold: 0.3 }).observe(orderSec);

  if (MOTION) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const v = e.target;
        if (e.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
      });
    }, { threshold: 0.3 });
    $$('video[data-autoplay]').forEach((v) => vio.observe(v));
  }

  /* ---------- 4. 音で確かめる ---------- */
  const tap = $('#soundTap');
  const sVideo = $('#soundVideo');
  const fx = $('#soundFx');
  const countEl = $('#soundCount');
  const muteBtn = $('#soundMute');
  let actx = null;
  let muted = false;
  let count = 0;
  try { count = Number(sessionStorage.getItem('sg-crunch')) || 0; } catch (e) { count = 0; }
  if (count) countEl.textContent = `今日のクランチ回数：${count}回`;
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.textContent = muted ? '音：OFF' : '音：ON';
  });
  const crunch = () => {
    if (muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = actx || new AC();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    const len = Math.floor(actx.sampleRate * 0.05);
    for (let k = 0; k < 6; k += 1) {
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = actx.createBufferSource();
      src.buffer = buf;
      const bp = actx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 2600;
      bp.Q.value = 0.9;
      const g = actx.createGain();
      const t = now + k * (0.018 + Math.random() * 0.02);
      g.gain.setValueAtTime(k === 0 ? 1.1 : 0.55 + Math.random() * 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(bp).connect(g).connect(actx.destination);
      src.start(t);
    }
  };
  const WORDS = ['サクッ！', 'カリッ！', 'ザクッ！', 'サクッ！'];
  tap.addEventListener('click', (e) => {
    crunch();
    count += 1;
    try { sessionStorage.setItem('sg-crunch', String(count)); } catch (err) { /* 保存できなくても続ける */ }
    countEl.textContent = `ナイス・クランチ！ 今日のクランチ回数：${count}回`;
    tap.classList.add('is-playing');
    sVideo.currentTime = 0;
    const p = sVideo.play(); if (p && p.catch) p.catch(() => {});
    if (!MOTION) return;
    const r = fx.getBoundingClientRect();
    const x = e.clientX && e.detail ? e.clientX - r.left : r.width / 2;
    const y = e.clientY && e.detail ? e.clientY - r.top : r.height / 2;
    const w = document.createElement('span');
    w.className = 'crunch-word';
    w.textContent = WORDS[count % WORDS.length];
    w.style.left = clamp(x - 90, -20, r.width - 160) + 'px';
    w.style.top = clamp(y - 80, 0, r.height - 60) + 'px';
    w.style.setProperty('--r', (Math.random() * 20 - 10) + 'deg');
    fx.appendChild(w);
    setTimeout(() => w.remove(), 950);
    for (let i = 0; i < 14; i += 1) {
      const c = document.createElement('i');
      c.className = 'crumb';
      c.style.left = x + 'px'; c.style.top = y + 'px';
      const a = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 90;
      c.style.setProperty('--x', Math.cos(a) * dist + 'px');
      c.style.setProperty('--y', Math.sin(a) * dist + 40 + 'px');
      c.style.setProperty('--rot', Math.random() * 360 + 'deg');
      c.style.background = Math.random() < 0.7 ? '#ffa514' : '#faf6ee';
      fx.appendChild(c);
      setTimeout(() => c.remove(), 850);
    }
  });
  sVideo.addEventListener('ended', () => tap.classList.remove('is-playing'));

  /* ---------- 5. カットを選ぶ ---------- */
  const CUTS = [
    { en: 'SHOESTRING', jp: '細切り', desc: 'カリカリが好きな人へ。ビールの相棒。', size: '5mm', tex: 'カリカリ', sauce: 'アンチョビマヨ', img: 'cut-shoestring', theme: 'black' },
    { en: 'CLASSIC', jp: '定番', desc: '外カリ、中ほく。まずはここから。', size: '10mm', tex: '外カリ・中ほく', sauce: 'ケチャップ', img: 'cut-classic', theme: 'gold' },
    { en: 'WEDGE', jp: '皮付きくし切り', desc: '芋そのものを、がっつりと。', size: '1/8カット', tex: 'ほくほく', sauce: 'サワークリーム', img: 'cut-wedge', theme: 'red' },
    { en: 'CRINKLE', jp: '波切り', desc: 'ギザギザに、ソースがよく絡む。', size: '12mm', tex: 'ザクザク', sauce: 'ハニーマスタード', img: 'cut-crinkle', theme: 'cream' },
  ];
  CUTS.forEach((c) => { const i = new Image(); i.src = `assets/img/${c.img}.webp`; }); // 先読み
  const cutSec = $('#cut');
  const cutWord = $('#cutWord');
  const cutInfo = $('#cutInfo');
  const cutFloat = $('#cutFloat');
  const cutTabs = $$('.cut__tabs button');
  let cutIndex = 0;
  const setCut = (i) => {
    if (i === cutIndex) return;
    cutIndex = i;
    const c = CUTS[i];
    cutTabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    cutSec.dataset.theme = c.theme;
    cutWord.textContent = c.en;
    cutWord.classList.remove('is-swap'); void cutWord.offsetWidth; cutWord.classList.add('is-swap');
    cutInfo.innerHTML = `<p class="cut__en">${c.en}</p><h3>${c.jp}</h3><p class="cut__desc">${c.desc}</p><dl><div><dt>太さ</dt><dd>${c.size}</dd></div><div><dt>食感</dt><dd>${c.tex}</dd></div><div><dt>合うソース</dt><dd>${c.sauce}</dd></div></dl>`;
    cutInfo.classList.remove('is-swap'); void cutInfo.offsetWidth; cutInfo.classList.add('is-swap');
    const old = $('.cut__img.is-current', cutFloat);
    const img = new Image();
    img.className = 'cut__img is-current' + (MOTION ? ' is-in' : '');
    img.src = `assets/img/${c.img}.webp`;
    img.alt = `${c.jp}のフライドポテト`;
    img.width = 768; img.height = 1152;
    cutFloat.appendChild(img);
    if (old) {
      old.classList.remove('is-current');
      if (MOTION) { old.classList.add('is-out'); setTimeout(() => old.remove(), 520); } else old.remove();
    }
  };
  cutTabs.forEach((b, k) => {
    b.tabIndex = k === 0 ? 0 : -1;
    b.addEventListener('click', () => setCut(k));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = (k + (e.key === 'ArrowRight' ? 1 : -1) + CUTS.length) % CUTS.length;
      cutTabs[n].focus(); setCut(n);
    });
  });

  /* ---------- 6. 味：粉が降って積もる ---------- */
  const FLAVORS = [
    { name: 'ソルト', desc: '3種の塩をブレンド。まずはこれ。', colors: ['#ffffff', '#f3efe6', '#e8e2d4'] },
    { name: 'のり塩', desc: '青のりの香り。和の定番。', colors: ['#3d6b2a', '#5d8c3a', '#ffffff'] },
    { name: 'トリュフ塩', desc: '香りで、ちょっといい夜に。', colors: ['#2b1d12', '#4a3521', '#ffffff'] },
    { name: 'チーズ', desc: '濃いめのチェダー。止まらない。', colors: ['#ffb52e', '#ffcf5a', '#f59a12'] },
    { name: 'カレー', desc: '12種のスパイスで、ピリッと。', colors: ['#c4561a', '#d3121b', '#e68a2e'] },
  ];
  const powder = $('#powder');
  const pctx = powder.getContext('2d');
  const grains = [];
  let powderRunning = false;
  const sizePowder = () => {
    const r = powder.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    powder.width = r.width * d; powder.height = r.height * d;
    pctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const powderLoop = () => {
    const w = powder.clientWidth; const h = powder.clientHeight;
    pctx.clearRect(0, 0, w, h);
    for (let i = grains.length - 1; i >= 0; i -= 1) {
      const g = grains[i];
      if (g.y < g.land) { g.vy += 0.12; g.y = Math.min(g.land, g.y + g.vy); g.x += g.vx; } else { g.age += 1; }
      if (g.age > 90) g.a -= 0.015;
      if (g.a <= 0) { grains.splice(i, 1); continue; }
      pctx.globalAlpha = g.a;
      pctx.fillStyle = g.c;
      pctx.fillRect(g.x, g.y, g.s, g.s);
    }
    pctx.globalAlpha = 1;
    if (grains.length) requestAnimationFrame(powderLoop); else powderRunning = false;
  };
  const dropPowder = (f) => {
    sizePowder();
    const w = powder.clientWidth; const h = powder.clientHeight;
    for (let i = 0; i < 80; i += 1) {
      grains.push({
        x: w * 0.2 + Math.random() * w * 0.6, y: -Math.random() * h * 0.5,
        vx: (Math.random() - 0.5) * 0.4, vy: Math.random() * 2,
        land: h * (0.45 + Math.random() * 0.4), s: 1.5 + Math.random() * 2.5,
        c: f.colors[(Math.random() * f.colors.length) | 0], a: 1, age: 0,
      });
    }
    if (!powderRunning) { powderRunning = true; requestAnimationFrame(powderLoop); }
  };
  const fVideo = $('#flavorVideo');
  const chips = $$('#flavorChips button');
  chips.forEach((b, k) => b.addEventListener('click', () => {
    chips.forEach((c, j) => { c.classList.toggle('is-active', j === k); c.setAttribute('aria-pressed', String(j === k)); });
    $('#flavorName').textContent = FLAVORS[k].name;
    $('#flavorDesc').textContent = FLAVORS[k].desc;
    if (MOTION) {
      fVideo.currentTime = 0;
      const p = fVideo.play(); if (p && p.catch) p.catch(() => {});
      dropPowder(FLAVORS[k]);
    }
  }));

  /* ---------- 6. ソース：小皿が周りを回る ---------- */
  const SAUCES = [
    ['ケチャップ', '完熟トマトの、王道。'],
    ['ハニーマスタード', '甘さと粒マスタードのピリッ。'],
    ['サワークリーム', 'さっぱり、ハーブを散らして。'],
    ['アンチョビマヨ', '大人のコク。ビールに合う。'],
    ['スイートチリ', '甘くて辛い、クセになる。'],
    ['はちみつバター（季節）', '冬だけの、とろける甘じょっぱ。'],
  ];
  const orbit = $('#orbit');
  const dishes = $$('.orbit__dish');
  const FRONT = Math.PI / 2; // 手前（下側）
  let angle = 0;
  let target = null;
  let hold = 0;
  let lastT = performance.now();
  let orbitVisible = false;
  new IntersectionObserver(([e]) => { orbitVisible = e.isIntersecting; }).observe(orbit);
  const placeDishes = () => {
    const R = orbit.clientWidth * 0.42;
    dishes.forEach((d, i) => {
      const a = angle + (i / dishes.length) * Math.PI * 2;
      const depth = (Math.sin(a) + 1) / 2; // 0=奥 1=手前
      const sc = 0.78 + depth * 0.32;
      d.style.transform = `translate(${Math.cos(a) * R}px, ${Math.sin(a) * R * 0.92}px) scale(${sc})`;
      d.style.zIndex = depth > 0.5 ? 6 : 4;
    });
  };
  const orbitLoop = (t) => {
    const dt = Math.min(64, t - lastT); lastT = t;
    if (orbitVisible) {
      if (target !== null) {
        const diff = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
        angle += diff * 0.1;
        if (Math.abs(diff) < 0.002) { angle = target; target = null; hold = 6000; }
      } else if (hold > 0) {
        hold -= dt;
      } else if (MOTION) {
        angle += (Math.PI * 2 / 24000) * dt; // 1周 24秒
      }
      placeDishes();
    }
    requestAnimationFrame(orbitLoop);
  };
  placeDishes();
  requestAnimationFrame(orbitLoop);
  dishes.forEach((d, i) => d.addEventListener('click', () => {
    dishes.forEach((x) => x.classList.remove('is-picked'));
    d.classList.add('is-picked');
    $('#sauceName').textContent = SAUCES[i][0];
    $('#sauceDesc').textContent = SAUCES[i][1];
    target = FRONT - (i / dishes.length) * Math.PI * 2;
    if (!MOTION) { angle = target; target = null; hold = Infinity; }
  }));
  window.addEventListener('resize', placeDishes);
})();
