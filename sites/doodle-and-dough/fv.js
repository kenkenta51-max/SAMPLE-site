/* DOODLE & DOUGH — FV
   落書き（静止画）→ 変身の動画（6秒）→ 完成写真。スクロールは使わない。
   動画の最初のコマ＝落書き、最後のコマ＝完成写真なので、切り替えに継ぎ目が出ない。
   動画が使えないときは、落書き → 完成写真をCSSの切り替えだけで見せる。 */
(() => {
  const root = document.documentElement;
  const fv = document.getElementById('fv');
  if (!fv) return;
  let vid = fv.querySelector('.hero-video');
  const replay = fv.querySelector('.replay');
  const setState = s => { if (s) fv.dataset.state = s; else delete fv.dataset.state; };
  let timer = 0;

  const done = () => { clearTimeout(timer); setState('done'); };

  // 動画を使わない切り替え（読み込み失敗・自動再生不可・データ節約時）
  function reveal() {
    if (fv.dataset.state === 'done' || fv.dataset.state === 'reveal') return;
    clearTimeout(timer);
    setState('reveal');
    timer = setTimeout(done, 1500);
  }

  function dropVideo() {
    if (!vid) return;
    vid.pause(); vid.remove(); vid = null;
  }

  function playVideo() {
    if (!vid) { // 動画なし：落書きを一度見せてから切り替える
      setState(null);
      timer = setTimeout(reveal, 900);
      return;
    }
    setState(null);
    try { vid.currentTime = 0; } catch (e) {}
    // 3秒たっても再生が始まらなければ、動画をあきらめて写真に切り替える
    timer = setTimeout(() => { if (fv.dataset.state !== 'video') reveal(); }, 3000);
    const pr = vid.play();
    if (pr) pr.catch(() => { if (fv.dataset.state !== 'video') reveal(); });
  }

  // 動きを減らす設定：完成写真を静止で見せる（CSS側で動画・落書きを隠す）
  if (root.classList.contains('is-reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('is-reduced');
    dropVideo();
    setState('done');
    return;
  }

  // 画像の読み込みに失敗していたら、動画も使わない
  const c = navigator.connection;
  if (root.classList.contains('img-fallback') || (c && (c.saveData || /(^|-)2g/.test(c.effectiveType || '')))) dropVideo();

  if (vid) {
    vid.addEventListener('playing', () => { clearTimeout(timer); setState('video'); });
    vid.addEventListener('ended', done);
    vid.addEventListener('error', () => { dropVideo(); reveal(); }, true);
    // 画面の外にあるときやタブが裏にあるときは止める
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && vid && fv.dataset.state === 'video') vid.pause();
      else if (!document.hidden && vid && fv.dataset.state === 'video' && vid.paused) vid.play().catch(reveal);
    });
  }

  replay && replay.addEventListener('click', () => { clearTimeout(timer); playVideo(); });

  playVideo();

  // 検証・収録用
  window.__fv = { play: playVideo, reveal, done, get state() { return fv.dataset.state || 'doodle'; } };
})();
