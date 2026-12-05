/* DOODLE & DOUGH — FV
   落書き（静止画）→ 変身の動画（6秒）→ 完成写真。スクロールは使わない。
   動画の最初のコマ＝落書き、最後のコマ＝完成写真なので、切り替えに継ぎ目が出ない。
   動画に合わせて、ロゴ「DOODLE」に色がぬられ、背景のクレヨンのたれが本物のフロスティングに変わる。
   動画が使えないときは、落書き → 完成写真をCSSの切り替えだけで見せる。
   完成後は、黄色い紙の上にクレヨンで落書きできる。 */
(() => {
  const root = document.documentElement;
  const fv = document.getElementById('fv');
  if (!fv) return;
  let vid = fv.querySelector('.hero-video');
  const replay = fv.querySelector('.replay');
  const setState = s => { if (s) fv.dataset.state = s; else delete fv.dataset.state; };
  const setFill = p => fv.style.setProperty('--wm', p);
  let timer = 0, raf = 0;

  const REAL_AT = 1.5, FILL_FROM = 0.9, FILL_LEN = 2.0, STEPS = 11;   // 動画の中の時刻（秒）

  const done = () => { clearTimeout(timer); cancelAnimationFrame(raf); fv.classList.add('is-real'); setFill(1); setState('done'); };

  // 動画を使わない切り替え（読み込み失敗・自動再生不可・データ節約時）
  function reveal() {
    if (fv.dataset.state === 'done' || fv.dataset.state === 'reveal') return;
    clearTimeout(timer); cancelAnimationFrame(raf);
    setState('reveal'); fv.classList.add('is-real'); setFill(1);
    timer = setTimeout(done, 1500);
  }

  function dropVideo() {
    if (!vid) return;
    vid.pause(); vid.remove(); vid = null;
  }

  // 動画の進み具合に合わせて、ロゴをぬり、背景を本物にする
  function follow() {
    if (!vid || fv.dataset.state !== 'video') return;
    const t = vid.currentTime;
    if (t >= REAL_AT) fv.classList.add('is-real');
    const p = Math.max(0, Math.min(1, (t - FILL_FROM) / FILL_LEN));
    setFill(Math.round(p * STEPS) / STEPS);            // 少しずつ、手でぬる感じに
    raf = requestAnimationFrame(follow);
  }

  function playVideo() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    fv.classList.remove('is-real'); setFill(0); scribble.clear();
    setState(null);
    if (!vid) { timer = setTimeout(reveal, 900); return; }   // 動画なし：落書きを一度見せてから切り替える
    try { vid.currentTime = 0; } catch (e) {}
    // 3秒たっても再生が始まらなければ、動画をあきらめて写真に切り替える
    timer = setTimeout(() => { if (fv.dataset.state !== 'video') reveal(); }, 3000);
    const pr = vid.play();
    if (pr) pr.catch(() => { if (fv.dataset.state !== 'video') reveal(); });
  }

  // ---------- 黄色い紙に落書き（完成後・マウスはなぞるだけ、スマホは指を動かすだけ） ----------
  const scribble = (() => {
    const cv = document.getElementById('fvScribble'), host = fv.querySelector('.fv-sticky');
    const noop = { clear() {} };
    if (!cv || !window.Crayon) return noop;
    const ctx = cv.getContext('2d');
    const COLORS = ['#2D5BFF', '#2FA36B', '#FF7A1A', '#8E63E6', '#E0352B', '#8A5A2B'];
    let scale = 1, last = null, lastT = 0, ci = 0, seed = 1, fade = 0;
    function size() { const b = host.getBoundingClientRect(); scale = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(b.width * scale); cv.height = Math.round(b.height * scale); }
    function clear() { clearTimeout(fade); ctx.clearRect(0, 0, cv.width, cv.height); cv.classList.remove('is-fading'); last = null; }
    function draw(cx, cy) {
      if (fv.dataset.state !== 'done' || root.classList.contains('is-reduced')) return;
      const b = host.getBoundingClientRect(), p = [(cx - b.left) * scale, (cy - b.top) * scale], now = performance.now();
      if (cv.classList.contains('is-fading')) clear();
      if (!last || now - lastT > 260 || Math.hypot(p[0] - last[0], p[1] - last[1]) > 220 * scale) { last = p; ci = (ci + 1) % COLORS.length; }
      else if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) { Crayon.stroke(ctx, [last, p], { color: COLORS[ci], w: 13 * scale, press: .85, seed: seed++ }); last = p; fv.classList.add('has-scribble'); }
      lastT = now;
      clearTimeout(fade);
      // 手を止めてしばらくすると、すっと消える
      fade = setTimeout(() => { cv.classList.add('is-fading'); fade = setTimeout(clear, 1300); }, 2600);
    }
    size(); addEventListener('resize', () => { size(); });
    host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') draw(e.clientX, e.clientY); });
    host.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) draw(t.clientX, t.clientY); }, { passive: true });
    host.addEventListener('touchend', () => { last = null; }, { passive: true });
    host.addEventListener('pointerleave', () => { last = null; });
    return { clear };
  })();

  // 動きを減らす設定：完成写真を静止で見せる（CSS側で動画・落書きを隠す）
  if (root.classList.contains('is-reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('is-reduced');
    dropVideo();
    fv.classList.add('is-real'); setFill(1);
    setState('done');
    return;
  }

  // 画像の読み込みに失敗していたら、動画も使わない
  const c = navigator.connection;
  if (root.classList.contains('img-fallback') || (c && (c.saveData || /(^|-)2g/.test(c.effectiveType || '')))) dropVideo();

  if (vid) {
    vid.addEventListener('playing', () => { clearTimeout(timer); setState('video'); cancelAnimationFrame(raf); follow(); });
    vid.addEventListener('ended', done);
    vid.addEventListener('error', () => { dropVideo(); reveal(); }, true);
    // 画面の外にあるときやタブが裏にあるときは止める
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && vid && fv.dataset.state === 'video') vid.pause();
      else if (!document.hidden && vid && fv.dataset.state === 'video' && vid.paused) vid.play().catch(reveal);
    });
  }

  replay && replay.addEventListener('click', playVideo);

  playVideo();

  // 検証・収録用
  window.__fv = { play: playVideo, reveal, done, get state() { return fv.dataset.state || 'doodle'; } };
})();
