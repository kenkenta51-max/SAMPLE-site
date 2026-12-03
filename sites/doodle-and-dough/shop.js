/* DOODLE & DOUGH — つくる／カート／ストーリー／デモ注文
   ※ 架空ブランドのデモ。注文・決済・送信は一切行わない（通信処理は書いていない）。 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const reduced = () => document.documentElement.classList.contains('is-reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 60) : ms));

  // ---------- 商品データ ----------
  const FLAVORS = {
    strawberry: { name: 'いちご', en: 'Strawberry', price: 600, img: 'assets/builder/donut-strawberry.webp' },
    cocoa:      { name: 'ココア', en: 'Cocoa',      price: 620, img: 'assets/builder/donut-cocoa.webp' },
    lemon:      { name: 'レモン', en: 'Lemon',      price: 600, img: 'assets/builder/donut-lemon.webp' },
    ube:        { name: '紫いも', en: 'Ube',        price: 650, img: 'assets/builder/donut-ube.webp' },
  };
  const TOPS = {
    sprinkle: { name: 'カラースプレー', price: 60,  n: 16, colors: ['#FF6FA5', '#FFD23F', '#2D5BFF', '#2FC892', '#FF7A1A', '#9B7BFF'] },
    choco:    { name: 'チョコチップ',   price: 80,  n: 12, colors: ['#4a2414'] },
    heart:    { name: 'ハートシュガー', price: 80,  n: 9,  colors: ['#FF4F8B', '#FF8FB1', '#E0352B'] },
    pearl:    { name: 'ゴールドパール', price: 100, n: 14, colors: ['#f2c94c'] },
  };
  const JUICE = 380, MAX_TOPS = 3;

  const state = { flv: 'strawberry', tops: [], juice: false };
  const cart = [];

  // ---------- 要素 ----------
  const sec = $('#flavors'), stage = $('#bStage'), donut = $('#bDonut'), dImg = $('#bDonutImg'), topsEl = $('#bTops');
  const total1 = $('#bTotal'), total2 = $('#bTotal2'), priceBox = $('.b-price'), toast = $('#bToast');
  const ctrl = $('#bCtrl'), toBox = $('#toBox'), after = $('#bAfter'), lidwrap = $('.bx-lidwrap.is-back');
  if (!sec) return;

  // 画像を先に読んでおく（切り替え時にちらつかないように）
  Object.values(FLAVORS).forEach(f => { const i = new Image(); i.src = f.img; });

  const priceOf = s => FLAVORS[s.flv].price + s.tops.reduce((a, t) => a + TOPS[t].price, 0) + (s.juice ? JUICE : 0);
  function showPrice(bump = true) {
    const p = yen(priceOf(state));
    total1.textContent = total2.textContent = p;
    const js = $('#juiceTg small');
    if (js) js.textContent = `${FLAVORS[state.flv].name}＋ジュースで、いつものセット ${yen(FLAVORS[state.flv].price + JUICE)}`;
    if (bump && !reduced()) { priceBox.classList.remove('bump'); void priceBox.offsetWidth; priceBox.classList.add('bump'); }
  }

  // ---------- トッピングの粒：フロスティングの上（ドーナツの輪）に着地 ----------
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function dropTopping(key) {
    const t = TOPS[key], r = rng([...key].reduce((a, c) => a + c.charCodeAt(0), 0) * 97 + 13);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < t.n; i++) {
      // 楕円の輪（穴をよけて、上面だけ）にばらまく
      const ang = (i / t.n) * Math.PI * 2 + r() * 0.6;
      const rad = 0.45 + r() * 0.45;
      const x = 50 + Math.cos(ang) * 36 * rad, y = 41 + Math.sin(ang) * 27 * rad;
      const el = document.createElement('i');
      el.className = `tp tp-${key}`; el.dataset.top = key;
      el.style.cssText = `--x:${x.toFixed(1)};--y:${y.toFixed(1)};--r:${Math.round(r() * 180 - 90)};--d:${Math.round(i * 35 + r() * 60)};--c:${t.colors[i % t.colors.length]}`;
      frag.appendChild(el);
    }
    topsEl.appendChild(frag);
  }
  function removeTopping(key) {
    $$(`.tp[data-top="${key}"]`, topsEl).forEach(el => {
      if (reduced()) return el.remove();
      el.classList.add('out'); el.addEventListener('animationend', () => el.remove(), { once: true });
    });
  }

  // ---------- 1 味 ----------
  $$('.flv-list button').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.flv; if (k === state.flv) return;
    state.flv = k;
    $$('.flv-list button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    sec.dataset.flv = k;
    dImg.src = FLAVORS[k].img; dImg.alt = `${FLAVORS[k].name}フロスティングのドーナツ`;
    donut.classList.remove('swap'); void donut.offsetWidth; donut.classList.add('swap');
    showPrice();
  }));

  // ---------- 2 トッピング（3つまで） ----------
  const topBtns = $$('.top-list button');
  const syncTopLimit = () => topBtns.forEach(x => { x.disabled = x.getAttribute('aria-pressed') !== 'true' && state.tops.length >= MAX_TOPS; });
  topBtns.forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.top, on = b.getAttribute('aria-pressed') === 'true';
    if (on) { state.tops = state.tops.filter(t => t !== k); removeTopping(k); }
    else { if (state.tops.length >= MAX_TOPS) return; state.tops.push(k); dropTopping(k); }
    b.setAttribute('aria-pressed', String(!on));
    syncTopLimit(); showPrice();
  }));

  // ---------- 3 ジュース ----------
  const juiceTg = $('#juiceTg');
  juiceTg.addEventListener('click', () => {
    state.juice = !state.juice;
    juiceTg.setAttribute('aria-pressed', String(state.juice));
    stage.classList.toggle('has-juice', state.juice);
    showPrice();
  });

  // ---------- 箱に詰める ----------
  let busy = false;
  function say(msg) { toast.textContent = msg; toast.classList.add('on'); }
  toBox.addEventListener('click', async () => {
    if (busy) return; busy = true;
    ctrl.classList.add('is-locked'); toBox.disabled = true;
    toast.classList.remove('on');
    stage.classList.add('packing');
    await wait(750);
    stage.classList.add('closing');
    await wait(400);
    lidwrap.style.zIndex = 6;            // ふたがドーナツの上を越えたら手前に
    await wait(600);
    stage.classList.add('packed');
    cart.push({ ...state, tops: [...state.tops], price: priceOf(state) });
    renderCart(true);
    say('箱に入れて、カートに追加しました');
    $('.b-actions').hidden = true; after.hidden = false;
    busy = false;
  });

  function unpack() {
    stage.classList.remove('packing', 'closing', 'packed');
    lidwrap.style.zIndex = '';
    toast.classList.remove('on');
    ctrl.classList.remove('is-locked'); toBox.disabled = false;
    $('.b-actions').hidden = false; after.hidden = true;
  }
  $('#bAgain').addEventListener('click', unpack);
  $('#bReset').addEventListener('click', () => {
    state.tops.forEach(removeTopping); state.tops = [];
    topBtns.forEach(x => { x.setAttribute('aria-pressed', 'false'); x.disabled = false; });
    if (state.juice) juiceTg.click();
    $('.flv-list [data-flv="strawberry"]').click();
    showPrice(false);
  });
  $$('.b-after a').forEach(a => a.addEventListener('click', unpack));

  // ---------- カート ----------
  const cartBtn = $('.hdr-cart'), cartEl = $('#cart');
  const label = it => `${FLAVORS[it.flv].name}ドーナツ${it.juice ? '＋オレンジジュース' : ''}`;
  const sub = it => it.tops.length ? it.tops.map(t => TOPS[t].name).join('・') : 'トッピングなし';
  function listHTML() {
    return cart.map((it, i) => `<li><img src="${FLAVORS[it.flv].img}" alt=""><span class="o-name">${label(it)}<small>${sub(it)}</small></span><span class="o-price">${yen(it.price)}</span><button type="button" class="o-del" data-del="${i}" aria-label="${label(it)}をカートから外す">×</button></li>`).join('');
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
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !cartEl.hidden) closeCart(); });

  // ---------- ストーリー：落書き⇔本物 ----------
  const cmp = $('#cmp');
  if (cmp) { const r = $('input', cmp); r.addEventListener('input', () => cmp.style.setProperty('--x', r.value + '%')); }

  // ---------- デモ注文（送信しない） ----------
  const times = $$('.o-times button');
  times.forEach(b => b.addEventListener('click', () => times.forEach(x => x.setAttribute('aria-checked', String(x === b)))));
  $('#oGo').addEventListener('click', () => {
    if (!cart.length) return;
    const rc = $('#receipt');
    $('#rNo').textContent = 'DEMO-' + String(Math.floor(1000 + Math.random() * 9000));
    $('#rList').innerHTML = cart.map(it => `<li><span>${label(it)}</span><span>${yen(it.price)}</span></li>`).join('');
    $('#rTotal').textContent = yen(cart.reduce((a, it) => a + it.price, 0));
    $('#rTime').textContent = $('.o-times [aria-checked=true]').textContent;
    rc.hidden = false; rc.focus({ preventScroll: true });
    rc.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
  });
  $('#rClose').addEventListener('click', () => { $('#receipt').hidden = true; });

  renderCart(); showPrice(false);
  window.__shop = { state, cart };
})();
