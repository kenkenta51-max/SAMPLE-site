/* =========================================================
   税理士法人 つむぎ相続 採用サイト — トップページ
   ========================================================= */
(function () {
  'use strict';

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- ヘッダー：スクロール時の背景 ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- スマホ用メニュー ---------- */
  var menuBtn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('global-nav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });
  window.matchMedia('(min-width: 861px)').addEventListener('change', function (e) {
    if (e.matches) setMenu(false);
  });

  /* ---------- FV（トップページのみ） ---------- */
  var fv = document.querySelector('.fv');
  if (fv) initFV();
  function initFV() {
  /* ---------- FV 見出し：2行を時間差で表示 ---------- */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { fv.classList.add('is-ready'); });
  });

  /* ---------- FV 写真列：右→左へ一定速度・緩い弧 ---------- */
  var gallery = document.querySelector('.fv__gallery');
  var track = document.querySelector('[data-gallery]');
  var toggle = document.querySelector('[data-gallery-toggle]');
  var baseCards = Array.prototype.slice.call(track.children);
  var BASE_COUNT = baseCards.length;

  var params = new URLSearchParams(location.search);
  var state = {
    speedPC: Math.max(1, Math.min(100, Number(params.get('speed')) || 28)),   // px / 秒（PC 初期値）
    speed: 28,
    offset: 0,
    paused: false,
    hovered: false, inView: true, introDone: false,
    reduced: reduceMQ.matches,
    cards: [],
    W: 0, cx: 0, cardW: 0, pitch: 0, total: 0,
    maxAngle: 20, depth: 100, last: 0, raf: 0
  };

  function mod(a, n) { return ((a % n) + n) % n; }

  function layout() {
    var prevTotal = state.total;
    var prevOffset = state.offset;

    state.W = gallery.clientWidth;
    state.cx = state.W / 2;
    state.cardW = baseCards[0].offsetWidth;
    var gap = Math.max(12, Math.round(state.cardW * 0.07));
    state.pitch = state.cardW + gap;

    // 画面幅＋余白を覆うだけのセット数を用意（継ぎ目が画面内に入らないように）
    var setWidth = state.pitch * BASE_COUNT;
    var sets = Math.max(2, Math.ceil((state.W * 1.5 + state.pitch * 2) / setWidth));
    var needed = sets * BASE_COUNT;
    while (track.children.length < needed) {
      var src = baseCards[track.children.length % BASE_COUNT];
      var clone = src.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    }
    while (track.children.length > needed) track.removeChild(track.lastElementChild);
    state.cards = Array.prototype.slice.call(track.children);
    state.total = needed * state.pitch;

    state.persp = parseFloat(getComputedStyle(gallery).perspective) || 1100;
    var mobile = state.W < 600;
    state.maxAngle = mobile ? 7 : 10;
    state.depth = 0; // 写真中心の間隔を保ち、端だけ角度をつける
    state.speed = mobile ? Math.round(state.speedPC * 0.75) : state.speedPC;

    if (!prevTotal) {
      // 初期位置：2枚目を中央に
      state.offset = mod(state.pitch * 1 - state.total / 2 + state.cardW / 2, state.total);
    } else {
      state.offset = mod(prevOffset * (state.total / prevTotal), state.total);
    }
    render();
  }

  function render() {
    var s = state;
    var start = s.cx - s.total / 2;
    var half = s.W / 2;
    for (var i = 0; i < s.cards.length; i++) {
      var x = start + mod(i * s.pitch - s.offset, s.total);
      var n = (x + s.cardW / 2 - s.cx) / half;     // 中央=0、画面端=±1
      var nc = Math.max(-1.6, Math.min(1.6, n));
      var angle = -Math.sign(nc) * Math.pow(Math.min(Math.abs(nc), 1.4), 2) * s.maxAngle;                // 外側の辺が手前に来る（内側から見た弧）
      var z = nc * nc * s.depth;
      // 手前に出た分だけ遠近で外へ広がるので、中心寄りに戻して間隔をそろえる
      x = s.cx + (x + s.cardW / 2 - s.cx) * (1 - 0.3 * z / s.persp) - s.cardW / 2;
      s.cards[i].style.transform =
        'translate3d(' + x.toFixed(2) + 'px,0,' + z.toFixed(2) + 'px) rotateY(' + angle.toFixed(3) + 'deg)';
    }
  }

  function tick(now) {
    if (!state.last) state.last = now;
    var dt = Math.min(0.05, (now - state.last) / 1000);   // タブ復帰時の飛びを防ぐ
    state.last = now;
    state.offset = mod(state.offset + state.speed * dt, state.total);
    render();
    state.raf = requestAnimationFrame(tick);
  }

  function play() {
    if (state.raf || state.paused || state.reduced || state.hovered || !state.inView || !state.introDone || document.hidden) return;
    state.last = 0;
    state.raf = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function setPaused(p) {
    state.paused = p;
    toggle.setAttribute('aria-pressed', String(p));
    toggle.querySelector('[data-gallery-label]').textContent = p ? '再開' : '停止';
    toggle.setAttribute('aria-label', p ? '写真の動きを再開' : '写真の動きを停止');
    if (p) stop(); else play();
  }
  toggle.addEventListener('click', function () { setPaused(!state.paused); });
  function syncPlayback() { stop(); play(); }
  var hoverMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  gallery.addEventListener('pointerenter', function (event) {
    if (event.pointerType !== 'mouse' || !hoverMQ.matches) return;
    state.hovered = true;
    syncPlayback();
  });
  gallery.addEventListener('pointerleave', function () {
    state.hovered = false;
    syncPlayback();
  });
  hoverMQ.addEventListener('change', function () { state.hovered = false; syncPlayback(); });
  document.addEventListener('visibilitychange', syncPlayback);

  function applyReduced() {
    state.reduced = reduceMQ.matches;
    toggle.hidden = state.reduced;
    if (state.reduced) { stop(); render(); } else { play(); }
  }
  reduceMQ.addEventListener('change', applyReduced);

  // 画面外では止める（負荷軽減）
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      state.inView = entries[0].isIntersecting;
      syncPlayback();
    }).observe(gallery);
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 120);
  });

  layout();
  applyReduced();
  setTimeout(function () { state.introDone = true; play(); }, 800);

  // 確認・調整用
  window.__tsumugiGallery = {
    state: state,
    setSpeed: function (v) { state.speedPC = v; layout(); },
    render: render,
    setPaused: setPaused
  };
  } // initFV

  /* ---------- 下部セクションの登場 ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMQ.matches) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -3% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  }
})();
