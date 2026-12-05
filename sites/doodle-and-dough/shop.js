/* DOODLE & DOUGH — ヘッダー／はじまり／メニュー／つくる／カート／デモ注文／冷蔵庫
   ※ 架空ブランドのデモ。注文・決済・送信は一切行わない（通信処理は書いていない）。
     描いた落書きも、このページの中だけで使い、どこにも送らない。 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const reduced = () => document.documentElement.classList.contains('is-reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 60) : ms));

  // ---------- ヘッダー：スクロールしたら紙の帯に／スマホのメニュー ----------
  const hdr = $('#hdr'), menuBtn = $('.hdr-menu'), nav = $('#nav');
  const onScroll = () => hdr.classList.toggle('is-solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const setMenu = open => { hdr.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く'); };
  menuBtn.addEventListener('click', () => setMenu(!hdr.classList.contains('is-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  // ---------- 商品データ ----------
  const FLAVORS = {
    strawberry: { name: 'いちご', price: 600, img: 'assets/builder/donut-strawberry.webp' },
    cocoa:      { name: 'ココア', price: 620, img: 'assets/builder/donut-cocoa.webp' },
    lemon:      { name: 'レモン', price: 600, img: 'assets/builder/donut-lemon.webp' },
    ube:        { name: '紫いも', price: 650, img: 'assets/builder/donut-ube.webp' },
  };
  const TOPS = {
    sprinkle: { name: 'カラースプレー', price: 60,  colors: ['#FF6FA5', '#FFD23F', '#2D5BFF', '#2FC892', '#FF7A1A', '#9B7BFF'] },
    choco:    { name: 'チョコチップ',   price: 80,  colors: ['#4a2414'] },
    heart:    { name: 'ハートシュガー', price: 80,  colors: ['#FF4F8B', '#FF8FB1', '#E0352B'] },
    pearl:    { name: 'ゴールドパール', price: 100, colors: ['#f2c94c'] },
  };
  const JUICE = 380, MAX_KINDS = 3, MAX_GRAINS = 40, DEFAULT_ART = 'assets/fv/doodle-donut-lines.webp';

  const state = { flv: 'strawberry', tops: [], juice: false, brush: null };
  const grains = { sprinkle: 0, choco: 0, heart: 0, pearl: 0 };
  const cart = [];

  // ---------- 要素 ----------
  const sec = $('#flavors'), stage = $('#bStage'), donut = $('#bDonut'), dImg = $('#bDonutImg'), topsEl = $('#bTops');
  const total1 = $('#bTotal'), total2 = $('#bTotal2'), priceBox = $('.b-price'), toast = $('#bToast');
  const ctrl = $('#bCtrl'), toBox = $('#toBox'), after = $('#bAfter'), lidwrap = $('.bx-lidwrap.is-back');
  if (!sec) return;

  // 画像を先に読んでおく（切り替え時にちらつかないように）
  Object.values(FLAVORS).forEach(f => { const i = new Image(); i.src = f.img; });

  const priceOf = () => FLAVORS[state.flv].price + state.tops.reduce((a, t) => a + TOPS[t].price, 0) + (state.juice ? JUICE : 0);
  function showPrice(bump = true) {
    const p = yen(priceOf());
    total1.textContent = total2.textContent = p;
    const js = $('#juiceTg small');
    if (js) js.textContent = `${FLAVORS[state.flv].name}＋ジュースで、いつものセット ${yen(FLAVORS[state.flv].price + JUICE)}`;
    if (bump && !reduced()) { priceBox.classList.remove('bump'); void priceBox.offsetWidth; priceBox.classList.add('bump'); }
  }
  let toastT = 0;
  function say(msg, keep = false) { clearTimeout(toastT); toast.textContent = msg; toast.classList.add('on'); if (!keep) toastT = setTimeout(() => toast.classList.remove('on'), 2200); }

  // ---------- 1 色（味）：クレヨンを1本ひきぬく ----------
  const flvBtns = $$('.cr');
  function setFlavor(k, quiet) {
    if (!FLAVORS[k]) return;
    flvBtns.forEach(x => x.setAttribute('aria-checked', String(x.dataset.flv === k)));
    if (k === state.flv) return;
    state.flv = k; sec.dataset.flv = k;
    dImg.src = FLAVORS[k].img; dImg.alt = `${FLAVORS[k].name}フロスティングのドーナツ`;
    donut.classList.remove('swap'); void donut.offsetWidth; donut.classList.add('swap');
    showPrice(!quiet);
  }
  flvBtns.forEach(b => b.addEventListener('click', () => setFlavor(b.dataset.flv)));

  // ---------- 2 つぶつぶ：種類をえらび、ドーナツのさわった場所に落とす ----------
  const CX = 50, CY = 41, RX = 36, RY = 27, R_IN = 0.45, R_OUT = 0.9;   // フロスティングの輪（b-donut 内の％）
  let gseed = 11;
  const rnd = () => (gseed = (gseed * 16807) % 2147483647) / 2147483647;
  const picks = $$('.top-pick'), clears = $$('.top-clear');
  function addGrain(key, x, y, delay) {
    if (grains[key] >= MAX_GRAINS) return false;
    // 輪の外・穴の中をさわったら、いちばん近いフロスティングの上へ
    let dx = (x - CX) / RX, dy = (y - CY) / RY, r = Math.hypot(dx, dy) || 0.01;
    const rr = Math.min(R_OUT, Math.max(R_IN, r)); dx *= rr / r; dy *= rr / r;
    const t = TOPS[key], el = document.createElement('i');
    el.className = `tp tp-${key}`; el.dataset.top = key;
    el.style.cssText = `--x:${(CX + dx * RX).toFixed(1)};--y:${(CY + dy * RY).toFixed(1)};--r:${Math.round(rnd() * 180 - 90)};--d:${delay | 0};--c:${t.colors[grains[key] % t.colors.length]}`;
    topsEl.appendChild(el); grains[key]++;
    return true;
  }
  function syncTops() {
    state.tops = state.tops.filter(k => grains[k] > 0);
    Object.keys(grains).forEach(k => { if (grains[k] > 0 && !state.tops.includes(k)) state.tops.push(k); });
    const full = state.tops.length >= MAX_KINDS;
    picks.forEach(b => {
      const k = b.dataset.top, used = grains[k] > 0;
      b.setAttribute('aria-pressed', String(state.brush === k));
      b.classList.toggle('is-used', used);
      b.disabled = full && !used;
    });
    clears.forEach(b => { b.hidden = !(grains[b.dataset.clear] > 0); });
    stage.classList.toggle('has-brush', !!state.brush);
  }
  function scatter(key, n) {   // ぱらぱらと、輪のあちこちに
    let ok = false;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.2832, r = R_IN + 0.06 + rnd() * (R_OUT - R_IN - 0.08);
      ok = addGrain(key, CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r, i * 45 + rnd() * 60) || ok;
    }
    return ok;
  }
  function clearTop(key) {
    $$(`.tp[data-top="${key}"]`, topsEl).forEach(el => {
      if (reduced()) return el.remove();
      el.classList.add('out'); el.addEventListener('animationend', () => el.remove(), { once: true });
    });
    grains[key] = 0; if (state.brush === key) state.brush = null;
    syncTops(); showPrice();
  }
  picks.forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.top, first = grains[k] === 0;
    if (first && state.tops.length >= MAX_KINDS) return;
    // はじめて選んだとき・もう一度押したときは、ぱらぱらと数つぶ落とす（キーボードだけでも使える）
    if (first || state.brush === k) { if (!scatter(k, first ? 5 : 4)) say('もう のらないよ'); }
    state.brush = k; syncTops(); showPrice(first);
    if (first) say('ドーナツを さわると、そこに おちるよ');
  }));
  clears.forEach(b => b.addEventListener('click', () => clearTop(b.dataset.clear)));
  $('#bTap').addEventListener('click', e => {
    if (ctrl.classList.contains('is-locked')) return;
    if (!state.brush) { say('さきに つぶつぶを えらんでね'); return; }
    const b = donut.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width * 100, y = (e.clientY - b.top) / b.height * 100;
    const first = grains[state.brush] === 0;
    let ok = false;
    for (let i = 0; i < 3; i++) ok = addGrain(state.brush, x + (i ? rnd() * 9 - 4.5 : 0), y + (i ? rnd() * 7 - 3.5 : 0), i * 50) || ok;
    if (!ok) say('もう のらないよ');
    syncTops(); if (first) showPrice();
  });

  // ---------- 3 ジュース ----------
  const juiceTg = $('#juiceTg');
  juiceTg.addEventListener('click', () => {
    state.juice = !state.juice;
    juiceTg.setAttribute('aria-pressed', String(state.juice));
    stage.classList.toggle('has-juice', state.juice);
    showPrice();
  });

  // ---------- クレヨンで描けるところ（箱のふた・冷蔵庫に貼る紙） ----------
  function setupPad(canvasSel, toolsSel, ghostSel, w) {
    const cv = $(canvasSel), tools = $(toolsSel), ghost = $(ghostSel);
    if (!cv || !window.Crayon) return null;
    const first = $('.swatches [aria-checked=true]', tools);
    const pad = Crayon.pad(cv, { color: first ? first.dataset.c : '#F0669C', w, onDraw: () => { ghost.hidden = true; } });
    $$('.swatches button', tools).forEach(b => b.addEventListener('click', () => {
      $$('.swatches button', tools).forEach(x => x.setAttribute('aria-checked', String(x === b)));
      pad.setColor(b.dataset.c);
    }));
    $('[data-padclear]', tools).addEventListener('click', () => { pad.clear(); ghost.hidden = false; });
    return { cv, isEmpty: pad.isEmpty, clear() { pad.clear(); ghost.hidden = false; }, png: () => cv.toDataURL('image/png') };
  }
  const lidPad = setupPad('#lidPad', '#lidTools', '#lidGhost', 22);

  // ---------- 箱に詰める：ふたを閉じ、上から見ると落書きが載っている ----------
  let busy = false;
  const bxArt = $('#bxArt');
  toBox.addEventListener('click', async () => {
    if (busy) return; busy = true;
    ctrl.classList.add('is-locked'); toBox.disabled = true;
    state.brush = null; syncTops();
    clearTimeout(toastT); toast.classList.remove('on');
    const art = lidPad && !lidPad.isEmpty() ? lidPad.png() : null;
    bxArt.src = art || DEFAULT_ART; bxArt.classList.toggle('is-yours', !!art);
    stage.classList.add('packing');
    await wait(750);
    stage.classList.add('closing');
    await wait(400);
    lidwrap.style.zIndex = 6;            // ふたがドーナツの上を越えたら手前に
    await wait(650);
    stage.classList.add('packed');
    cart.push({ flv: state.flv, tops: [...state.tops], juice: state.juice, price: priceOf(), art });
    renderCart(true);
    say(art ? 'らくがきつきで、カートに入れました' : '箱に入れて、カートに追加しました', true);
    $('.b-actions').hidden = true; after.hidden = false;
    busy = false;
  });

  function unpack() {
    stage.classList.remove('packing', 'closing', 'packed');
    lidwrap.style.zIndex = '';
    clearTimeout(toastT); toast.classList.remove('on');
    ctrl.classList.remove('is-locked'); toBox.disabled = false;
    $('.b-actions').hidden = false; after.hidden = true;
  }
  function resetAll() {
    Object.keys(grains).forEach(k => { if (grains[k]) clearTop(k); });
    state.brush = null; syncTops();
    if (state.juice) juiceTg.click();
    setFlavor('strawberry', true);
    lidPad && lidPad.clear();
    showPrice(false);
  }
  $('#bAgain').addEventListener('click', () => { unpack(); resetAll(); });
  $('#bReset').addEventListener('click', resetAll);
  $$('.b-after a').forEach(a => a.addEventListener('click', unpack));

  // メニューの「これでつくる」：その味をえらんだ状態で、つくる場所へ
  $$('[data-pick]').forEach(a => a.addEventListener('click', () => { if (stage.classList.contains('packed')) unpack(); setFlavor(a.dataset.pick); }));

  // ---------- カート ----------
  const cartBtn = $('.hdr-cart'), cartEl = $('#cart');
  const label = it => `${FLAVORS[it.flv].name}ドーナツ${it.juice ? '＋オレンジジュース' : ''}`;
  const sub = it => (it.tops.length ? it.tops.map(t => TOPS[t].name).join('・') : 'つぶつぶなし') + (it.art ? '・箱に落書き' : '');
  function listHTML() {
    return cart.map((it, i) => `<li><span class="o-pic"><img src="${FLAVORS[it.flv].img}" alt="">${it.art ? `<img class="o-art" src="${it.art}" alt="">` : ''}</span><span class="o-name">${label(it)}<small>${sub(it)}</small></span><span class="o-price">${yen(it.price)}</span><button type="button" class="o-del" data-del="${i}" aria-label="${label(it)}をカートから外す">×</button></li>`).join('');
  }
  function renderCart(bump = false) {
    const sum = cart.reduce((a, it) => a + it.price, 0), html = listHTML(), empty = cart.length === 0;
    for (const [l, e, t] of [['#cList', '#cEmpty', '#cTotal'], ['#oList', '#oEmpty', '#oTotal']]) {
      $(l).innerHTML = html; $(e).hidden = !empty; $(t).textContent = yen(sum);
    }
    $('b', cartBtn).textContent = cart.length;
    cartBtn.setAttribute('aria-label', `カート（${cart.length}点）`);
    $('#oGo').disabled = empty;
    if (bump && !reduced()) { cartBtn.classList.remove('bump'); void cartBtn.offsetWidth; cartBtn.classList.add('bump'); }
  }
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-del]');
    if (d) { cart.splice(+d.dataset.del, 1); renderCart(); }
  });
  let lastFocus = null;
  function openCart() { lastFocus = document.activeElement; cartEl.hidden = false; $('.cart-x', cartEl).focus(); }
  function closeCart() { cartEl.hidden = true; lastFocus && lastFocus.focus && lastFocus.focus(); }
  cartBtn.addEventListener('click', openCart);
  cartEl.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeCart(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!cartEl.hidden) closeCart(); else if (hdr.classList.contains('is-open')) setMenu(false);
  });

  // ---------- はじまり：子どもの注文をひらくと、大人の返事が出る ----------
  const notes = $$('#notes li'), pins = $$('#sheet .pin');
  function openNote(n, focus) {
    notes.forEach(li => {
      const on = li.dataset.note === n, b = $('.note', li), r = $('.reply', li);
      b.setAttribute('aria-expanded', String(on)); r.hidden = !on;
      if (on && focus) b.focus({ preventScroll: true });
    });
    pins.forEach(p => p.classList.toggle('is-on', p.dataset.note === n));
  }
  notes.forEach(li => $('.note', li).addEventListener('click', () => openNote($('.note', li).getAttribute('aria-expanded') === 'true' ? '' : li.dataset.note)));
  pins.forEach(p => p.addEventListener('click', () => openNote(p.dataset.note, true)));
  if (pins[0]) pins[0].classList.add('is-on');

  // ---------- はじまり：落書き⇔焼きあがり ----------
  const cmp = $('#cmp');
  if (cmp) { const r = $('input', cmp); r.addEventListener('input', () => cmp.style.setProperty('--x', r.value + '%')); }

  // ---------- メニュー：絵をめくる ----------
  $$('.flip').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));

  // ---------- デモ注文（送信しない） ----------
  const times = $$('.o-times button');
  times.forEach(b => b.addEventListener('click', () => times.forEach(x => x.setAttribute('aria-checked', String(x === b)))));
  $('#oGo').addEventListener('click', () => {
    if (!cart.length) return;
    const rc = $('#receipt');
    $('#rNo').textContent = 'DEMO-' + String(Math.floor(1000 + Math.random() * 9000));
    $('#rList').innerHTML = cart.map(it => `<li>${it.art ? `<img src="${it.art}" alt="箱の落書き">` : ''}<span>${label(it)}<small>${sub(it)}</small></span><b>${yen(it.price)}</b></li>`).join('');
    $('#rTotal').textContent = yen(cart.reduce((a, it) => a + it.price, 0));
    $('#rTime').textContent = $('.o-times [aria-checked=true]').textContent;
    rc.hidden = false; rc.focus({ preventScroll: true });
    rc.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
  });
  $('#rClose').addEventListener('click', () => { $('#receipt').hidden = true; });

  // ---------- しめ：描いた落書きを冷蔵庫に貼る（送信しない） ----------
  const nextPad = setupPad('#nextPad', '#nextTools', '#nextGhost', 22);
  const stick = $('#stick');
  stick && stick.addEventListener('click', () => {
    const msg = $('#stickMsg'), yours = $('#yours');
    if (!nextPad || nextPad.isEmpty()) { msg.textContent = 'まだ何も描かれていません。線1本でも、だいじょうぶです。'; return; }
    $('#yoursImg').src = nextPad.png();
    yours.hidden = false; $('#doorEmpty').hidden = true;
    yours.classList.remove('drop'); void yours.offsetWidth; yours.classList.add('drop');
    msg.textContent = '貼りました。今月の候補です。（デモのため、どこにも送信されません）';
    if (matchMedia('(max-width:899px)').matches) yours.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
  });

  renderCart(); syncTops(); showPrice(false);
  window.__shop = { state, cart, grains };
})();
