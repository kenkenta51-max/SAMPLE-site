/* 冒頭の注ぐ演出・味の切り替え・メニュー・営業カレンダー */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 冒頭：窓が広がり、スクロールで注がれる ================= */
  const pour = $('#pour');
  const stage = $('.pour-stage');
  const canvas = $('#pourCanvas');
  const ctx = canvas.getContext('2d');
  const frameEl = $('#frame'), shade = $('#shade');
  const heroCopy = $('#heroCopy'), hint = $('#scrollHint'), giant = $('.giant');
  const steps = $$('#steps li');
  const bar = $('#pourBar');

  const FRAMES = 123;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* 縦長の画面では、中央を切り出した軽いコマを使う */
  let folder = '', imgs = [], W = 0, H = 0, lastDrawn = -1;
  function pickFolder() { return window.innerWidth / window.innerHeight < 0.9 ? 'sp' : 'pc'; }
  function loadFrames() {
    const f = pickFolder();
    if (f === folder) return;
    folder = f; lastDrawn = -1;
    imgs = new Array(FRAMES);
    /* 1枚目をまず出し、残りは「全体をあらく → すき間を埋める」順に読む */
    const order = [0];
    [8, 4, 2, 1].forEach((step) => {
      for (let i = step; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
    });
    let next = 0;
    const pump = () => {
      if (next >= order.length || f !== folder) return;
      const i = order[next++];
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { imgs[i] = im; lastDrawn = -1; pump(); };
      im.onerror = pump;
      im.src = 'assets/pour/' + f + '/f' + String(i + 1).padStart(3, '0') + '.webp';
    };
    for (let k = 0; k < 6; k++) pump();
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    lastDrawn = -1;
    loadFrames();
    readScroll();
  }
  /* まだ読めていないコマは、いちばん近い読み込み済みのコマで代用する */
  function nearest(i) {
    for (let d = 0; d < FRAMES; d++) {
      if (imgs[i - d]) return i - d;
      if (imgs[i + d]) return i + d;
    }
    return -1;
  }
  function draw(i) {
    const n = nearest(i);
    if (n < 0 || n === lastDrawn) return;
    lastDrawn = n;
    const im = imgs[n];
    const s = Math.max(canvas.width / im.naturalWidth, canvas.height / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }

  let target = 0, current = 0;
  function readScroll() {
    const r = pour.getBoundingClientRect();
    target = clamp(-r.top / (r.height - window.innerHeight));
  }

  function render(p) {
    /* 1. 小さなアーチ窓 → 画面いっぱい */
    const open = ease(seg(p, 0, 0.12));
    const narrow = W < 860;
    const wh = narrow ? Math.min(H * 0.46, W * 0.62 * 1.5) : H * 0.66;
    const ww = narrow ? W * 0.62 : Math.min(W * 0.27, wh * 0.62);
    const cy = narrow ? H * 0.43 : H * 0.5;
    const top = lerp(cy - wh / 2, 0, open), bottom = lerp(H - (cy + wh / 2), 0, open);
    const side = lerp((W - ww) / 2, 0, open);
    const rTop = lerp(ww / 2, 0, open), rBot = lerp(18, 0, open);
    frameEl.style.clipPath = 'inset(' + top + 'px ' + side + 'px ' + bottom + 'px ' + side + 'px round ' + rTop + 'px ' + rTop + 'px ' + rBot + 'px ' + rBot + 'px)';
    canvas.style.transform = 'translateY(' + lerp(cy - H / 2, 0, open) + 'px) scale(' + lerp(narrow ? 0.62 : 0.8, 1, open) + ')';

    const leave = seg(p, 0.015, 0.08);
    heroCopy.style.opacity = 1 - leave;
    heroCopy.style.transform = 'translateY(' + (-30 * leave) + 'px)';
    heroCopy.style.visibility = leave >= 1 ? 'hidden' : 'visible';
    hint.style.opacity = 1 - leave;
    giant.style.opacity = 1 - seg(p, 0.03, 0.11);
    giant.style.setProperty('--spread', (open * 14) + 'vw');
    shade.style.opacity = seg(p, 0.09, 0.16);

    /* 2. スクロールした分だけ、注ぐ映像を進める */
    draw(Math.round(seg(p, 0.2, 0.9) * (FRAMES - 1)));

    const active = p < 0.1 ? 0 : p < 0.23 ? 1 : p < 0.52 ? 2 : p < 0.74 ? 3 : 4;
    steps.forEach((li, i) => li.classList.toggle('is-active', i + 1 === active));
    bar.style.transform = 'scaleX(' + seg(p, 0.12, 0.92) + ')';
  }

  function tick() {
    const diff = target - current;
    current = reduce || Math.abs(diff) < 0.0004 ? target : current + diff * 0.16;
    render(current);
    requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', resize);
  resize();
  current = target;
  requestAnimationFrame(tick);

  /* ================= 味をえらぶ ================= */
  const FLAVORS = {
    melon: { en: 'MELON', name: 'メロンクリームソーダ', text: 'いちばん人気の、あの緑。静岡のメロン果汁を使った、香りのやさしい一杯です。', price: '780', m: [80, 20, 70] },
    ichigo: { en: 'STRAWBERRY', name: 'いちごクリームソーダ', text: 'とちおとめを煮つめた赤いシロップ。甘ずっぱさが、バニラアイスによく合います。', price: '820', m: [70, 55, 60] },
    blue: { en: 'BLUE HAWAII', name: 'ブルーハワイクリームソーダ', text: '夏の空の色。ラムネに近いすっきりした味で、炭酸はいちばん強めです。', price: '780', m: [60, 30, 95] },
    lemon: { en: 'HONEY LEMON', name: 'はちみつレモンクリームソーダ', text: '瀬戸内レモンと国産はちみつ。甘さひかえめで、食事のあとにもおすすめです。', price: '820', m: [45, 85, 75] },
  };
  const tabs = $$('.flavor-tabs button');
  const photo = $('#flavorPhoto');
  function setFlavor(id) {
    const f = FLAVORS[id];
    document.body.dataset.flavor = id;
    tabs.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.flavor === id)));
    const src = 'assets/flavor-' + id + '.webp';
    if (!photo.getAttribute('src').endsWith(src)) {
      photo.classList.add('is-swap');
      const im = new Image();
      im.onload = () => { photo.src = src; photo.alt = f.name; photo.classList.remove('is-swap'); };
      im.src = src;
    }
    $('#flavorEn').textContent = f.en;
    $('#flavorName').textContent = f.name;
    $('#flavorText').textContent = f.text;
    $('#flavorPrice').textContent = f.price;
    ['#mSweet', '#mSour', '#mFizz'].forEach((s, i) => { $(s).style.width = f.m[i] + '%'; });
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => setFlavor(b.dataset.flavor));
    b.addEventListener('keydown', (e) => {
      const d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus(); setFlavor(next.dataset.flavor);
    });
  });
  setFlavor('melon');
  /* ほかの味の写真を先に読んでおく */
  Object.keys(FLAVORS).forEach((id) => { new Image().src = 'assets/flavor-' + id + '.webp'; });

  /* ================= メニュー ================= */
  $$('.menu-board button').forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', String(!open));
      let d = b.nextElementSibling;
      if (!d) {
        d = document.createElement('p');
        d.className = 'menu-detail';
        d.textContent = b.dataset.detail;
        b.after(d);
      }
      d.hidden = open;
    });
  });

  /* ================= 今週の営業 ================= */
  const S = window.SodaStore;
  const week = $('#weekList');
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const closed = d.getDay() === S.CLOSED_DAY;
    const li = document.createElement('li');
    if (i === 0) li.classList.add('today');
    if (closed) li.classList.add('closed');
    li.innerHTML = '<span>' + (d.getMonth() + 1) + '/' + d.getDate() + '（' + S.WEEK[d.getDay()] + '）</span><span>' + (closed ? 'お休み' : '11:00〜18:30') + '</span>';
    week.appendChild(li);
  }
})();
