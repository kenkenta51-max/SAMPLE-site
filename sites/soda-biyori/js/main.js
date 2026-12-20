/* 扉のオープニング・注ぐ演出・味の切り替え・メニュー・営業カレンダー */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));

  /* ================= 注ぐ映像のコマを読む ================= */
  const FRAMES = 123;
  const pour = $('#pour'), stage = $('#stage');
  const canvas = $('#pourCanvas'), ctx = canvas.getContext('2d');
  const intro = $('#intro'), steps = $$('#steps li');
  const gauge = $('.pour-gauge'), pct = $('#pourPct'), bar = $('#pourBar');

  /* 1枚目 → 8コマおき → 4コマおき … の順に読む。扉は「4コマおき」までそろったら開く */
  const order = [0];
  [8, 4, 2, 1].forEach((step) => {
    for (let i = step; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
  });
  const READY = order.findIndex((i) => i % 4 !== 0 && i % 8 !== 0 && i !== 0); // 4コマおきの終わり
  let folder = '', imgs = [], loaded = 0, lastDrawn = -1;
  const onProgress = [];

  function pickFolder() { return window.innerWidth / window.innerHeight < 0.9 ? 'sp' : 'pc'; }
  function loadFrames() {
    const f = pickFolder();
    if (f === folder) return;
    folder = f; lastDrawn = -1; imgs = new Array(FRAMES); loaded = 0;
    let next = 0;
    const pump = () => {
      if (next >= order.length || f !== folder) return;
      const i = order[next++];
      const im = new Image();
      im.decoding = 'async';
      const done = (ok) => {
        if (f !== folder) return;
        if (ok) imgs[i] = im;
        loaded++; lastDrawn = -1;
        onProgress.forEach((fn) => fn(Math.min(1, loaded / READY)));
        pump();
      };
      im.onload = () => done(true);
      im.onerror = () => done(false);
      im.src = 'assets/pour/' + f + '/f' + String(i + 1).padStart(3, '0') + '.webp';
    };
    for (let k = 0; k < 6; k++) pump();
  }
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
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stage.clientWidth * dpr);
    canvas.height = Math.round(stage.clientHeight * dpr);
    lastDrawn = -1;
    loadFrames();
    readScroll();
  }

  /* ================= 扉 ================= */
  const door = $('#door');
  function openShop() {
    if (root.classList.contains('shop-open')) return;
    root.classList.add('shop-open');
    root.classList.remove('door-lock');
    try { sessionStorage.setItem('sodabiyori.opened', '1'); } catch (e) {}
    if (root.classList.contains('no-door')) {
      stage.classList.add('is-open');
      door.remove();
      return;
    }
    door.classList.add('is-opening');
    setTimeout(() => stage.classList.add('is-open'), 250);
    setTimeout(() => door.remove(), 1400);
  }
  if (root.classList.contains('no-door')) {
    openShop();
  } else {
    root.classList.add('door-lock');
    const t0 = performance.now();
    const pctEl = $('#doorPct'), barEl = $('#doorBar');
    let fired = false;
    const fire = () => {
      if (fired) return; fired = true;
      /* 一瞬で消えるチラつきを防ぐため、最低0.9秒は見せる */
      setTimeout(() => setTimeout(openShop, 400), Math.max(0, 900 - (performance.now() - t0)));
    };
    onProgress.push((r) => {
      pctEl.textContent = Math.round(r * 100);
      barEl.style.transform = 'scaleX(' + r + ')';
      if (r >= 1) fire();
    });
    $('#doorSkip').addEventListener('click', openShop);
    setTimeout(fire, 9000); // 回線が遅いときも、9秒で開ける
  }

  /* ================= スクロールで注ぐ ================= */
  let target = 0, current = 0;
  function readScroll() {
    const r = pour.getBoundingClientRect();
    target = clamp(-r.top / (r.height - window.innerHeight));
  }
  function render(p) {
    const leave = seg(p, 0.01, 0.06);
    intro.style.opacity = 1 - leave;
    intro.style.visibility = leave >= 1 ? 'hidden' : 'visible';
    stage.style.setProperty('--sl', (0.45 + 0.42 * leave).toFixed(3));
    stage.style.setProperty('--sr', (0.55 * (1 - leave)).toFixed(3));

    const f = seg(p, 0.04, 0.9);
    draw(Math.round(f * (FRAMES - 1)));
    const active = p < 0.06 ? 0 : p < 0.21 ? 1 : p < 0.55 ? 2 : p < 0.73 ? 3 : 4;
    steps.forEach((li, i) => li.classList.toggle('is-active', i + 1 === active));
    gauge.classList.toggle('is-on', p > 0.04);
    pct.textContent = Math.round(f * 100);
    bar.style.transform = 'scaleX(' + f + ')';
  }
  /* ================= 一杯の中身：スクロールで分解図になる ================= */
  const anat = $('#anatomy'), anatStage = $('#anatomyStage');
  const parts = {};
  $$('.part', anatStage).forEach((el) => { parts[el.dataset.part] = el; });
  const ASPECT = { cherry: 374 / 166, scoop: 1, ice: 267 / 295, glass: 791 / 320 };
  let aTarget = 0, aCur = -1, layout = null;
  function anatLayout() {
    const W = anatStage.clientWidth, H = anatStage.clientHeight, narrow = W < 860;
    const top = narrow ? 120 : 24, avail = H - top - 24;
    const gH = Math.min(avail * 0.5, 470), gW = gH / ASPECT.glass;
    const cx = narrow ? W * 0.3 : W * 0.58;
    const w = { glass: gW, scoop: gW * 0.8, ice: gW * 0.62, cherry: gW * 0.24 };
    const h = {}; Object.keys(w).forEach((k) => { h[k] = w[k] * ASPECT[k]; });
    /* 組み上がった形 */
    const gTop0 = top + avail - gH - avail * 0.12;
    const A = {
      glass: gTop0,
      ice: gTop0 + gH * 0.12,
      scoop: gTop0 - h.scoop + gH * 0.12,
      cherry: gTop0 - h.scoop + gH * 0.12 - h.cherry + w.cherry * 0.75,
    };
    /* ばらした形（上から さくらんぼ・アイス・氷・グラス） */
    const gap = Math.max(10, (avail - gH - h.ice - h.scoop - h.cherry) / 3.4);
    const B = { glass: top + avail - gH };
    B.ice = B.glass - gap - h.ice;
    B.scoop = B.ice - gap - h.scoop;
    B.cherry = Math.max(top - 10, B.scoop - gap - h.cherry);
    const lw = narrow ? 26 : Math.min(110, W * 0.07);
    Object.keys(parts).forEach((k) => {
      const el = parts[k];
      el.style.width = w[k] + 'px';
      el.style.left = (cx - w[k] / 2 + (k === 'cherry' ? w.glass * 0.04 : 0)) + 'px';
      $$('.tag', el).forEach((t) => {
        const side = narrow ? 'r' : (k === 'scoop' || (k === 'glass' && t.dataset.at === 'syrup')) ? 'l' : 'r';
        t.classList.remove('l', 'r'); t.classList.add(side);
        t.style.setProperty('--lw', (lw + (k === 'cherry' ? w.scoop * 0.3 : 0) + (k === 'ice' ? (w.scoop - w.ice) / 2 : 0)) + 'px');
        const at = { fizz: 0.28, syrup: 0.52, foot: 0.86 }[t.dataset.at];
        if (at) t.style.top = (at * 100) + '%';
      });
    });
    layout = { A, B };
    aCur = -1;
  }
  function anatRead() {
    const r = anat.getBoundingClientRect();
    aTarget = clamp(-r.top / (r.height - window.innerHeight));
  }
  const TAG_AT = { cherry: [0.62], scoop: [0.68], ice: [0.74], glass: [0.8, 0.86, 0.92] };
  function anatRender(p) {
    if (!layout) return;
    const e = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const k = e(seg(p, 0.12, 0.6));
    Object.keys(parts).forEach((n) => {
      const y = layout.A[n] + (layout.B[n] - layout.A[n]) * k;
      const el = parts[n];
      el.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
      if (n === 'ice') el.style.opacity = seg(p, 0.12, 0.3);
      $$('.tag', el).forEach((t, i) => t.style.setProperty('--o', seg(p, TAG_AT[n][i] - 0.06, TAG_AT[n][i]).toFixed(3)));
    });
  }

  /* ================= スクロールの見張り（注ぐ演出と分解図） ================= */
  function tick() {
    const diff = target - current;
    current = reduce || Math.abs(diff) < 0.0004 ? target : current + diff * 0.16;
    render(current);
    const ad = aTarget - aCur;
    if (aCur < 0 || reduce || Math.abs(ad) < 0.0004) {
      if (aCur !== aTarget) { aCur = aTarget; anatRender(aCur); }
    } else { aCur += ad * 0.16; anatRender(aCur); }
    requestAnimationFrame(tick);
  }
  window.addEventListener('scroll', () => { readScroll(); anatRead(); }, { passive: true });
  window.addEventListener('resize', () => { resize(); anatLayout(); anatRead(); });
  resize(); anatLayout(); anatRead();
  current = target;
  requestAnimationFrame(tick);

  /* ================= 一杯をつくる ================= */
  const FLAVORS = {
    melon: { en: 'MELON', ja: 'メロン', text: 'いちばん人気の、あの緑。静岡のメロン果汁を使った、香りのやさしい一杯です。', price: 780, m: [4, 1, 4] },
    ichigo: { en: 'ICHIGO', ja: 'いちご', text: 'とちおとめを煮つめた赤いシロップ。甘ずっぱさが、バニラアイスによく合います。', price: 820, m: [4, 3, 3] },
    blue: { en: 'BLUE HAWAII', ja: 'ブルーハワイ', text: '夏の空の色。ラムネに近いすっきりした味で、炭酸はいちばん強めです。', price: 780, m: [3, 2, 5] },
    lemon: { en: 'LEMON', ja: 'はちみつレモン', text: '瀬戸内レモンと国産はちみつ。甘さひかえめで、食事のあとにもおすすめです。', price: 820, m: [2, 4, 4] },
  };
  const cupState = { flavor: 'melon', scoop: 1, cherry: true, wafer: false };
  const tabs = $$('.flavor-tabs button');
  const giant = $('#giantName'), cup = $('#cup');
  const meters = ['#mSweet', '#mSour', '#mFizz'].map((s) => $(s));
  meters.forEach((m) => { for (let i = 0; i < 5; i++) m.appendChild(document.createElement('i')); });
  let nameTimer = null;

  function drinkName() {
    const f = FLAVORS[cupState.flavor];
    const extras = [];
    if (cupState.scoop === 2) extras.push('アイスふたつ');
    if (cupState.wafer) extras.push('ウエハースのせ');
    if (!cupState.cherry) extras.push('さくらんぼなし');
    return f.ja + (cupState.scoop === 0 ? 'ソーダ' : 'クリームソーダ') + (extras.length ? '（' + extras.join('・') + '）' : '');
  }
  function renderBuild(changedFlavor) {
    const f = FLAVORS[cupState.flavor];
    document.body.dataset.flavor = cupState.flavor;
    tabs.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.flavor === cupState.flavor)));
    $$('#scoopRow button').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.scoop === cupState.scoop)));
    $$('#topRow button').forEach((b) => b.setAttribute('aria-pressed', String(!!cupState[b.dataset.top])));
    $('.c-scoop.one', cup).classList.toggle('off', cupState.scoop < 1);
    $('.c-scoop.two', cup).classList.toggle('off', cupState.scoop < 2);
    $('.c-wafer', cup).classList.toggle('off', !cupState.wafer);
    $('.c-cherry', cup).classList.toggle('off', !cupState.cherry);
    /* さくらんぼは、いちばん上のアイス（なければ液面）にのる */
    cup.style.setProperty('--top', cupState.scoop === 2 ? '336cqw' : cupState.scoop === 1 ? '294cqw' : '236cqw');
    $('#flavorName').textContent = drinkName();
    $('#flavorText').textContent = f.text;
    const price = f.price + (cupState.scoop === 0 ? -120 : cupState.scoop === 2 ? 180 : 0) + (cupState.wafer ? 60 : 0);
    $('#flavorPrice').textContent = price.toLocaleString('ja-JP');
    meters.forEach((m, k) => $$('i', m).forEach((dot, i) => dot.classList.toggle('on', i < f.m[k])));
    if (!changedFlavor) return;
    if (reduce) { giant.textContent = f.en; return; }
    clearTimeout(nameTimer);
    giant.className = 'out';
    nameTimer = setTimeout(() => { giant.textContent = f.en; giant.className = 'in'; }, 430);
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => { if (cupState.flavor !== b.dataset.flavor) { cupState.flavor = b.dataset.flavor; renderBuild(true); } });
    b.addEventListener('keydown', (e) => {
      const d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus(); next.click();
    });
  });
  $$('#scoopRow button').forEach((b) => b.addEventListener('click', () => { cupState.scoop = +b.dataset.scoop; renderBuild(false); }));
  $$('#topRow button').forEach((b) => b.addEventListener('click', () => { cupState[b.dataset.top] = !cupState[b.dataset.top]; renderBuild(false); }));
  /* 組み立てた一杯を、予約の「最初の一杯」と備考に入れる */
  $('#buildReserve').addEventListener('click', () => {
    $('#firstDrink').value = FLAVORS[cupState.flavor].ja;
    const note = $('#fNote'), line = '最初の一杯：' + drinkName();
    if (!note.value.trim() || note.value.startsWith('最初の一杯：')) note.value = line;
  });
  renderBuild(false);

  /* ================= おしながき ================= */
  $$('.menu-board button').forEach((b, i) => {
    b.querySelector('span').style.setProperty('--d', (i * 0.07).toFixed(2) + 's');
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

  /* ================= 画面に入ったら一度だけ動かす ================= */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.25 });
  ['.menu-book', '#shop', '#reserve', '#footEmblem'].forEach((s) => { const el = $(s); if (el) io.observe(el); });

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
