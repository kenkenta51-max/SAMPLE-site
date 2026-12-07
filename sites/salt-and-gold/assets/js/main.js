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

  /* ---------- 効果音（Web Audio で合成。ボタンでONにしたときだけ鳴る） ---------- */
  let sfxOn = false;
  let sfxCtx = null;
  const audio = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    sfxCtx = sfxCtx || new AC();
    if (sfxCtx.state === 'suspended') sfxCtx.resume();
    return sfxCtx;
  };
  const noise = (ac, sec) => {
    const len = Math.floor(ac.sampleRate * sec);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    return src;
  };
  const env = (ac, g, t, peak, a, r) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
  };
  const filtered = (ac, type, freq, q, t, peak, a, r, sec) => {
    const src = noise(ac, sec);
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); env(ac, g, t, peak, a, r);
    src.connect(f).connect(g).connect(ac.destination);
    src.start(t); src.stop(t + sec);
    return f;
  };
  const thump = (ac, t, from, to, peak) => {
    const o = ac.createOscillator(); const g = ac.createGain();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.18);
    env(ac, g, t, peak, 0.005, 0.25);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.3);
  };
  const SFX = [
    (ac, t) => { // ジュワッ：揚げる音
      filtered(ac, 'highpass', 2500, 0.7, t, 0.5, 0.05, 1.0, 1.1);
      for (let k = 0; k < 14; k += 1) filtered(ac, 'bandpass', 3000 + Math.random() * 4000, 2, t + Math.random() * 0.9, 0.35, 0.002, 0.03, 0.05);
    },
    (ac, t) => { thump(ac, t, 180, 50, 0.9); filtered(ac, 'bandpass', 2500, 1, t, 0.6, 0.002, 0.06, 0.1); }, // ザクッ
    (ac, t) => { filtered(ac, 'lowpass', 500, 0.8, t, 0.5, 0.25, 0.6, 1); }, // トロッ
    (ac, t) => { const f = filtered(ac, 'bandpass', 300, 0.8, t, 0.9, 0.08, 0.7, 0.9); f.frequency.exponentialRampToValueAtTime(1400, t + 0.5); thump(ac, t, 90, 40, 0.6); }, // ボッ
    (ac, t) => { for (let k = 0; k < 10; k += 1) filtered(ac, 'bandpass', 1800 + Math.random() * 2600, 0.9, t + k * 0.04 + Math.random() * 0.03, 0.6, 0.002, 0.05, 0.07); }, // ザザッ
  ];
  const slamSfx = (ac, t) => { thump(ac, t, 160, 40, 1); filtered(ac, 'lowpass', 1200, 0.7, t, 0.5, 0.005, 0.4, 0.5); };
  const playSfx = (fn) => { if (!sfxOn) return; const ac = audio(); if (ac) fn(ac, ac.currentTime + 0.01); };

  /* ---------- 0. ローディング（油の温度＝読み込み率） ---------- */
  const fvA = $('#fvVideoA');
  const fvB = $('#fvVideoB');
  const cmVideo = $('#cmVideo');
  if (MOTION) cmVideo.src = cmVideo.dataset[isSP() ? 'sp' : 'pc'];

  const open = () => {
    if (root.classList.contains('is-open')) return;
    root.classList.add('is-open');
    try { sessionStorage.setItem('sg-visited', '1'); } catch (e) { /* 保存できなくても続ける */ }
    if (MOTION) startCM(); else showHero(false);
  };

  const loader = $('#loader');
  const waitVideo = (v) => new Promise((r) => {
    if (v.readyState >= 3) r();
    else { v.addEventListener('canplaythrough', r, { once: true }); v.addEventListener('error', r, { once: true }); }
  });
  if (MOTION && !root.classList.contains('revisit')) {
    const tempEl = $('#loaderTemp');
    const barEl = $('#loaderBar');
    const jobs = [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      waitVideo(cmVideo),
      waitVideo(fvA),
      new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = 'assets/img/poster-fv.webp'; }),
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
    setTimeout(() => { done = jobs.length; }, 7000); // 読み込みが止まっても7秒で始める
  } else {
    if (loader) loader.remove();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open); else open();
  }

  /* ---------- 1. CM：5カットを効果音の文字と一緒にたたみかける ---------- */
  const fv = $('.fv');
  const cm = $('#cm');
  const cmWord = $('#cmWord');
  const cmCap = $('#cmCap');
  const cmNo = $('#cmNo');
  const cmBar = $('#cmBar');
  const fvFlash = $('#fvFlash');
  const CUES = [
    { t: 0, w: 'ジュワッ', c: '160℃→180℃、2度揚げ。' },
    { t: 1.1, w: 'ザクッ', c: '毎朝、店で手切り。' },
    { t: 2.1, w: 'トロッ', c: 'ソースとチーズで、もっと。' },
    { t: 3.2, w: 'ボッ', c: '炎で焼いて、全部のせ。' },
    { t: 4.1, w: 'ザザッ', c: 'ふりたての、塩。' },
  ];
  let cue = -1;
  let cmRunning = false;
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const flash = () => restart(fvFlash, 'is-on');
  const hit = (i) => {
    cue = i;
    cmWord.textContent = CUES[i].w;
    cmCap.textContent = CUES[i].c;
    cmNo.textContent = String(i + 1).padStart(2, '0');
    restart(cm, 'is-hit');
    if (i > 0) flash();
    playSfx(SFX[i]);
  };
  const cmLoop = () => {
    if (!cmRunning) return;
    const t = cmVideo.currentTime;
    let i = 0;
    CUES.forEach((c, k) => { if (t >= c.t) i = k; });
    if (i !== cue) hit(i);
    if (cmVideo.duration) cmBar.style.width = (t / cmVideo.duration) * 100 + '%';
    requestAnimationFrame(cmLoop);
  };
  function startCM() {
    root.classList.remove('is-hero');
    root.classList.add('is-cm');
    cue = -1;
    cm.classList.add('is-on');
    cm.setAttribute('aria-hidden', 'false');
    $('#cmSkip').tabIndex = 0;
    cmRunning = true;
    cmVideo.currentTime = 0;
    const p = cmVideo.play();
    if (p && p.catch) p.catch(() => endCM());
    requestAnimationFrame(cmLoop);
  }
  function endCM() {
    if (!cmRunning) return;
    cmRunning = false;
    restart(fv, 'is-wipe');
    playSfx(slamSfx);
    setTimeout(() => root.classList.remove('is-cm'), 700);
    setTimeout(() => {
      cm.classList.remove('is-on', 'is-hit');
      cm.setAttribute('aria-hidden', 'true');
      $('#cmSkip').tabIndex = -1;
      cmVideo.pause();
      showHero(true);
    }, 520);
    setTimeout(() => fv.classList.remove('is-wipe'), 1300);
  }
  cmVideo.addEventListener('ended', endCM);
  $('#cmSkip').addEventListener('click', endCM);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cmRunning) endCM(); });
  $('#cmReplay').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!cmVideo.src) cmVideo.src = cmVideo.dataset[isSP() ? 'sp' : 'pc'];
    startCM();
  });
  const soundBtn = $('#cmSound');
  soundBtn.addEventListener('click', () => {
    sfxOn = !sfxOn;
    soundBtn.setAttribute('aria-pressed', String(sfxOn));
    soundBtn.textContent = sfxOn ? '🔊 効果音：ON' : '🔈 効果音：OFF';
    if (sfxOn) { audio(); toast('効果音をONにしました。「CMをもう一度」で音つきで見られます。'); }
  });

  function showHero(withFlash) {
    root.classList.add('is-hero');
    if (withFlash) setTimeout(flash, 900);
    startFvVideo();
    startFvBg();
  }

  /* PCだけ：FVの背景いっぱいに流す映像 */
  function startFvBg() {
    const bg = $('#fvBg');
    if (!bg || !MOTION || isSP() || bg.src) return;
    bg.src = bg.dataset.src;
    bg.play().catch(() => {});
  }

  /* ---------- 1. メイン画面の動画：2本を重ねて継ぎ目を溶かす ---------- */
  let fvStarted = false;
  function startFvVideo() {
    if (!MOTION || fvStarted) return; // 動きを減らす設定では静止画のまま
    fvStarted = true;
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

  /* ---------- 1. メイン画面：動画からこぼれるスパイス・マウスで傾く ---------- */
  const canvas = $('#fvSpice');
  if (MOTION && canvas) {
    const ctx = canvas.getContext('2d');
    const frame = $('.fv__frame');
    const COLORS = ['#ffa514', '#c8741e', '#d3121b', '#faf6ee', '#ffb52e'];
    let W = 0, H = 0;
    const parts = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        x: x0, y: fr.top - fvr.top + Math.random() * fr.height * 0.45,
        vx: (x0 - cx) / fr.width * 2 + (Math.random() - 0.5) * 0.8,
        vy: 0.4 + Math.random() * 0.8, r: 0.8 + Math.random() * 2.4,
        c: COLORS[(Math.random() * COLORS.length) | 0], a: 0.9, life: 0,
      });
    };
    const loop = () => {
      requestAnimationFrame(loop);
      if (!visible || !root.classList.contains('is-hero')) return;
      ctx.clearRect(0, 0, W, H);
      const front = $('.fv__video.is-front');
      const t = front ? front.currentTime : 0;
      const heavy = t > 1.5 && t < 5.5; // 動画の中でスパイスが降る時間
      const max = isSP() ? 35 : 110;
      if (parts.length < max && Math.random() < (heavy ? 0.95 : 0.2)) {
        const fr = frame.getBoundingClientRect();
        const fvr = fv.getBoundingClientRect();
        spawn(fr, fvr);
        if (heavy) spawn(fr, fvr);
      }
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const p = parts[i];
        p.life += 1; p.vy += 0.025; p.x += p.vx; p.y += p.vy; p.vx *= 0.995;
        if (p.life > 160) p.a -= 0.02;
        if (p.a <= 0 || p.y > H + 10) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    requestAnimationFrame(loop);

    const tilt = $('#fvTilt');
    const wordsBack = $('.fv__words--back');
    const wordsFront = $('.fv__words--front');
    fv.addEventListener('pointermove', (e) => {
      if (isSP() || e.pointerType !== 'mouse' || cmRunning) return;
      const r = fv.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `perspective(1000px) rotateY(${nx * 10}deg) rotateX(${-ny * 8}deg)`;
      wordsBack.style.translate = `${-nx * 30}px ${-ny * 18}px`;
      wordsFront.style.translate = `${nx * 40}px ${ny * 24}px`;
    });
    fv.addEventListener('pointerleave', () => { tilt.style.transform = ''; wordsBack.style.translate = ''; wordsFront.style.translate = ''; });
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

  /* ---------- 見出しを1文字ずつに分ける ---------- */
  $$('[data-kinetic]').forEach((h) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach((chr) => {
            if (!chr.trim()) { frag.appendChild(document.createTextNode(chr)); return; }
            const s = document.createElement('span');
            s.className = 'ch'; s.textContent = chr; s.style.setProperty('--i', i); i += 1;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    h.setAttribute('aria-label', h.textContent);
    walk(h);
    $$('.ch', h).forEach((c) => c.setAttribute('aria-hidden', 'true'));
  });

  /* ---------- スクロールに連動する動き ---------- */
  const stage = $('#fvStage');
  const story = $('#story');
  const storyMedia = $$('.story__m');
  const storySteps = $$('.story__s');
  const storyDots = $$('.story__dot');
  const storyBar = $('#storyBar');
  const storyTemp = $('#storyTemp');
  const storyBig = $('#storyBig');
  const storyFlash = $('#storyFlash');
  const bands = $$('.band');
  const spOrder = $('#spOrder');
  const orderSec = $('#order');
  const TEMPS = ['', '160→180℃', '', ''];
  let scene = -1;
  const setScene = (i) => {
    if (i === scene) return;
    const before = scene;
    scene = i;
    storyMedia.forEach((m, k) => {
      m.classList.toggle('is-prev', k === before && k !== i);
      m.classList.toggle('is-active', k === i);
      const v = $('video', m);
      if (!v) return;
      if (k === i && MOTION) { v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else if (k !== before) v.pause();
    });
    setTimeout(() => storyMedia.forEach((m, k) => { if (k !== scene) { m.classList.remove('is-prev'); const v = $('video', m); if (v) v.pause(); } }), 800);
    storySteps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    storyDots.forEach((d, k) => d.classList.toggle('is-active', k <= i));
    storyTemp.textContent = TEMPS[i];
    storyBig.textContent = String(i + 1).padStart(2, '0');
    if (MOTION && before !== -1) { restart(storyBig, 'is-swap'); restart(storyFlash, 'is-on'); }
  };

  let lastY = window.scrollY;
  let dir = 1;
  let vel = 0;
  const onScroll = () => {
    const y = window.scrollY;
    dir = y >= lastY ? 1 : -1;
    vel = Math.min(40, Math.abs(y - lastY));
    lastY = y;
    const vh = window.innerHeight;
    header.classList.toggle('is-scrolled', y > 40);
    if (MOTION) stage.style.setProperty('--p', clamp(y / vh, 0, 1).toFixed(3));

    const r = story.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - vh), 0, 1);
    storyBar.style.width = p * 100 + '%';
    if (r.top < vh && r.bottom > 0) setScene(Math.min(3, Math.floor(p * 4)));
    else if (scene !== -1) { storyMedia.forEach((m) => { const v = $('video', m); if (v) v.pause(); }); }

    if (MOTION) {
      bands.forEach((b) => {
        const br = b.getBoundingClientRect();
        if (br.bottom < 0 || br.top > vh) return;
        b.style.setProperty('--bp', clamp((vh - br.top) / (vh + br.height), 0, 1).toFixed(3));
      });
    }

    const or = orderSec.getBoundingClientRect();
    spOrder.classList.toggle('is-show', y > vh * 0.8 && or.top > vh * 0.6 && root.classList.contains('is-hero'));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* 塩の粒（こだわり 04） */
  const saltFall = $('#saltFall');
  if (MOTION && saltFall) {
    for (let i = 0; i < 40; i += 1) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.animationDuration = 1.4 + Math.random() * 2 + 's';
      s.style.animationDelay = -Math.random() * 3 + 's';
      s.style.opacity = 0.4 + Math.random() * 0.6;
      saltFall.appendChild(s);
    }
  }

  /* ---------- 2. 流れる帯：2本が逆向きに流れ、スクロールの速さで加速 ---------- */
  $$('.marquee__track').forEach((track) => {
    const unit = track.firstElementChild;
    for (let i = 0; i < 5; i += 1) track.appendChild(unit.cloneNode(true));
    if (!MOTION) return;
    const base = Number(track.dataset.dir) || 1;
    let x = 0;
    let speed = 1;
    const run = () => {
      const w = unit.offsetWidth;
      const want = dir * (1 + vel * 0.25);
      speed += (want - speed) * 0.08;
      vel *= 0.94;
      x -= base * speed * (w / (18 * 60)); // 1周 約18秒
      if (x <= -w) x += w;
      if (x > 0) x -= w;
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  });

  /* ---------- 画面に入ったら表示・動画を再生 ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal, [data-kinetic]').forEach((el) => io.observe(el));
  new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { orderSec.classList.add('is-in'); obs.disconnect(); } }, { threshold: 0.3 }).observe(orderSec);

  if (MOTION) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const v = e.target;
        if (e.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
      });
    }, { threshold: 0.25 });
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
