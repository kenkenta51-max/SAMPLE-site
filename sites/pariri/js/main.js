(() => {
  'use strict';

  const PRICE = 180;
  const SET_PRICE = 480;
  const FLAVORS = [
    { id: 'usushio', name: 'うす塩', color: '#1f4fa8', deep: '#10295c', desc: '瀬戸内の塩だけ。いもの甘みが、いちばんわかる味です。' },
    { id: 'norishio', name: 'のり塩', color: '#1d6b3c', deep: '#0d3a1f', desc: '青のりとあおさを二重にかけました。袋を開けると磯の香り。' },
    { id: 'ume', name: '梅かつお', color: '#b3123f', deep: '#6d0a26', desc: '紀州の梅のすっぱさに、かつお節のうまみを重ねました。' },
    { id: 'wasabi', name: 'わさび', color: '#5f8f1c', deep: '#2f4a0b', desc: '安曇野の本わさび。鼻にツンと来て、すっと消えます。' },
    { id: 'shoyu', name: '醤油バター', color: '#a8571a', deep: '#5a2b08', desc: '焦がした醤油に、北海道のバター。手が止まらない甘じょっぱさ。' },
    { id: 'yuzu', name: '柚子こしょう', color: '#c79a00', deep: '#6e5200', desc: '九州の柚子こしょう。さわやかな香りのあとに、ぴりっと辛い。' },
  ];
  const CUTS = [
    { name: 'うす切り', desc: '1.2ミリ。軽くて、口の中でぱりっと割れます。', m: [95, 30, 60] },
    { name: '厚切り', desc: '2.4ミリ。ざくっと噛めて、いもの味が濃く残ります。', m: [45, 95, 55] },
    { name: '波切り', desc: '波の谷に味がたまります。濃い味が好きな人に。', m: [65, 70, 100] },
  ];
  const img = (id) => `assets/bag-${id}.webp`;
  const $ = (s, r = document) => r.querySelector(s);
  const yen = (n) => n.toLocaleString('ja-JP') + '円';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 読み込み ---------- */
  const loader = $('#loader');
  const loaderCount = $('#loaderCount');
  let loaded = false;
  let count = 0;
  const finishLoad = () => {
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    setTimeout(() => loader.remove(), 1000);
  };
  const tick = () => {
    const cap = loaded ? 100 : 88;
    count = Math.min(cap, count + (loaded ? 4 : 2));
    loaderCount.textContent = count;
    if (count >= 100) return setTimeout(finishLoad, 250);
    setTimeout(tick, 28);
  };
  if (reduced) { finishLoad(); } else { tick(); }
  addEventListener('load', () => { loaded = true; });
  setTimeout(() => { loaded = true; }, 4000);

  /* ---------- お知らせ（下に出る小さな表示） ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (text) => {
    toastEl.textContent = text;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2200);
  };

  /* ---------- カート ---------- */
  const cart = [];   // { key, name, sub, price, qty, color, img }
  const cartEl = $('#cart');
  const cartOpenBtn = $('#cartOpen');
  const addToCart = (item) => {
    const found = cart.find((c) => c.key === item.key);
    if (found) found.qty += 1; else cart.push({ ...item, qty: 1 });
    renderCart();
    cartOpenBtn.classList.remove('is-bump');
    void cartOpenBtn.offsetWidth;
    cartOpenBtn.classList.add('is-bump');
    toast(`${item.name}を カートに入れました`);
  };
  const addFlavor = (f) => addToCart({ key: f.id, name: f.name, sub: '1袋 60g', price: PRICE, color: f.color, img: img(f.id) });
  const renderCart = () => {
    const list = $('#cartList');
    list.innerHTML = '';
    cart.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'cart__item';
      li.innerHTML = `
        <span class="cart__thumb" style="--cc:${c.color}"><img src="${c.img}" alt=""></span>
        <span><span class="cart__item-name">${c.name}</span><br><span class="cart__item-sub">${c.sub}・${yen(c.price)}</span></span>
        <span class="cart__qty">
          <button type="button" data-d="-1" aria-label="${c.name}を1つ減らす">−</button>
          <span aria-label="数量">${c.qty}</span>
          <button type="button" data-d="1" aria-label="${c.name}を1つ増やす">＋</button>
        </span>`;
      li.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        c.qty += Number(b.dataset.d);
        if (c.qty <= 0) cart.splice(cart.indexOf(c), 1);
        renderCart();
      }));
      list.appendChild(li);
    });
    const qty = cart.reduce((s, c) => s + c.qty, 0);
    $('#cartCount').textContent = qty;
    $('#cartTotal').textContent = yen(cart.reduce((s, c) => s + c.qty * c.price, 0));
    $('#cartEmpty').hidden = cart.length > 0;
    $('#cartOrder').disabled = cart.length === 0;
    $('#cartMsg').textContent = '';
  };
  const openCart = () => { cartEl.hidden = false; document.body.classList.add('is-locked'); $('.cart__close').focus(); };
  const closeCart = () => { cartEl.hidden = true; document.body.classList.remove('is-locked'); cartOpenBtn.focus(); };
  cartOpenBtn.addEventListener('click', openCart);
  cartEl.querySelectorAll('[data-cart-close]').forEach((b) => b.addEventListener('click', closeCart));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cartEl.hidden) closeCart(); });
  $('#cartOrder').addEventListener('click', () => {
    $('#cartMsg').textContent = 'ここから先はデモです。実際の注文や支払いは行いません。';
  });
  renderCart();

  /* ---------- 味のカルーセル ---------- */
  const hero = $('#hero');
  const stage = $('#heroStage');
  const N = FLAVORS.length;
  let active = 2;
  const bags = FLAVORS.map((f, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hero__bag';
    b.innerHTML = `<img src="${img(f.id)}" alt="" width="800" height="1200" draggable="false">`;
    b.addEventListener('click', () => { if (!dragged) go(i, true); });
    stage.appendChild(b);
    return b;
  });
  const layout = () => {
    const mobile = innerWidth <= 820;
    const step = mobile ? 40 : 17;      // 画面の幅に対する、となりの袋までの距離
    bags.forEach((b, i) => {
      let d = i - active;
      if (d > N / 2) d -= N;
      if (d < -N / 2) d += N;
      const a = Math.abs(d);
      b.style.setProperty('--x', `${d * step}vw`);
      b.style.setProperty('--y', `${-a * a * (mobile ? 6 : 12)}px`);
      b.style.setProperty('--r', `${d * 7}deg`);
      b.style.setProperty('--s', a === 0 ? 1.12 : Math.max(0.5, 0.78 - (a - 1) * 0.14));
      b.style.setProperty('--o', a > 2.5 ? 0 : 1);
      b.style.setProperty('--z', 10 - Math.round(a));
      b.classList.toggle('is-active', a === 0);
      b.setAttribute('aria-label', a === 0 ? `${FLAVORS[i].name}（表示中）` : `${FLAVORS[i].name}を表示`);
      b.tabIndex = a > 2.5 ? -1 : 0;
    });
  };
  const paint = () => {
    const f = FLAVORS[active];
    document.documentElement.style.setProperty('--c', f.color);
    document.documentElement.style.setProperty('--c-deep', f.deep);
    const name = $('#heroName');
    const desc = $('#heroDesc');
    name.textContent = f.name;
    desc.textContent = f.desc;
    [name, desc].forEach((el) => { el.classList.remove('is-swap'); void el.offsetWidth; el.classList.add('is-swap'); });
    $('#heroNum').textContent = String(active + 1).padStart(2, '0');
    const storyBag = $('#storyBag');
    storyBag.src = img(f.id);
    storyBag.alt = `ぱりり ${f.name}味の袋`;
    document.querySelector('meta[name="theme-color"]').content = f.color;
    layout();
  };
  let auto = !reduced;
  let timer;
  const schedule = () => { clearInterval(timer); if (auto) timer = setInterval(() => go(active + 1), 3800); };
  function go(i, byUser) {
    active = (i + N) % N;
    paint();
    if (byUser) schedule();
  }
  $('#heroPrev').addEventListener('click', () => go(active - 1, true));
  $('#heroNext').addEventListener('click', () => go(active + 1, true));
  $('#heroAdd').addEventListener('click', () => addFlavor(FLAVORS[active]));
  const autoBtn = $('#heroAuto');
  const paintAuto = () => { autoBtn.textContent = `自動めくり ${auto ? '入' : '切'}`; autoBtn.setAttribute('aria-pressed', auto); };
  autoBtn.addEventListener('click', () => { auto = !auto; paintAuto(); schedule(); });
  hero.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(active - 1, true);
    if (e.key === 'ArrowRight') go(active + 1, true);
  });
  // 横になぞって切り替え
  let startX = null;
  let dragged = false;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; dragged = false; });
  addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) { dragged = true; go(active + (dx < 0 ? 1 : -1), true); setTimeout(() => { dragged = false; }, 50); }
  });
  addEventListener('resize', layout);
  // 画面の外にあるときは自動めくりを止める
  new IntersectionObserver(([en]) => { if (en.isIntersecting) schedule(); else clearInterval(timer); }, { threshold: 0.3 }).observe(hero);
  paintAuto();
  paint();

  /* ---------- はじまり：舞うチップス ---------- */
  const chipsBox = $('#storyChips');
  const rand = (a, b) => a + Math.random() * (b - a);
  const chips = [];
  const chipCount = innerWidth <= 820 ? 12 : 22;
  for (let i = 0; i < chipCount; i++) {
    const depth = rand(0.3, 1);
    const s = document.createElement('span');
    s.className = 'story__chip';
    s.style.cssText = `--w:${Math.round(depth * 120)}px;--l:${rand(-4, 96).toFixed(1)}%;--t:${rand(0, 92).toFixed(1)}%;--op:${(0.35 + depth * 0.65).toFixed(2)};--rot:${Math.round(rand(0, 360))}deg;--b:${depth < 0.5 ? 2 : 0}px;--d:${rand(3, 7).toFixed(1)}s`;
    s.innerHTML = '<img src="assets/chip.webp" alt="" loading="lazy">';
    chipsBox.appendChild(s);
    chips.push({ el: s, depth });
  }
  const story = $('#story');
  const storyBag = $('#storyBag');
  let ticking = false;
  const onScroll = () => {
    if (ticking || reduced) return;
    ticking = true;
    requestAnimationFrame(() => {
      const r = story.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        const p = (innerHeight - r.top) / (innerHeight + r.height);   // 0〜1
        chips.forEach((c) => c.el.style.setProperty('--py', `${(0.5 - p) * 420 * c.depth}px`));
        storyBag.style.setProperty('--tilt', `${-10 + p * 14}deg`);
      }
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 味の一覧 ---------- */
  const grid = $('#lineupGrid');
  FLAVORS.forEach((f) => {
    const li = document.createElement('li');
    li.className = 'card';
    li.style.setProperty('--cc', f.color);
    li.innerHTML = `
      <img class="card__img" src="${img(f.id)}" alt="ぱりり ${f.name}味の袋" loading="lazy" width="800" height="1200">
      <h3 class="card__name">${f.name}</h3>
      <p class="card__desc">${f.desc}</p>
      <div class="card__foot">
        <span class="card__price">${yen(PRICE)}</span>
        <button class="card__add" type="button" aria-label="${f.name}をカートに入れる">カートに入れる</button>
      </div>`;
    $('.card__add', li).addEventListener('click', () => addFlavor(f));
    grid.appendChild(li);
  });

  /* ---------- 3袋セット ---------- */
  const picked = [];
  const slotsEl = $('#setSlots');
  const pickerEl = $('#setPicker');
  const setAdd = $('#setAdd');
  const renderSet = () => {
    slotsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const f = picked[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (f ? ' is-filled' : '');
      if (f) {
        b.style.setProperty('--cc', f.color);
        b.innerHTML = `<img src="${img(f.id)}" alt="">`;
        b.setAttribute('aria-label', `${i + 1}袋目 ${f.name}。押すと外します`);
        b.addEventListener('click', () => { picked.splice(i, 1); renderSet(); });
      } else {
        b.textContent = `${i + 1}袋目`;
        b.disabled = true;
      }
      slotsEl.appendChild(b);
    }
    pickerEl.querySelectorAll('.pick').forEach((p) => {
      const n = picked.filter((f) => f.id === p.dataset.id).length;
      const badge = $('.pick__n', p);
      badge.textContent = n;
      badge.classList.toggle('is-on', n > 0);
    });
    const left = 3 - picked.length;
    setAdd.disabled = left > 0;
    setAdd.textContent = left > 0 ? `あと${left}袋 選んでください` : '3袋セットをカートに入れる';
  };
  FLAVORS.forEach((f) => {
    const li = document.createElement('li');
    li.innerHTML = `<button class="pick" type="button" data-id="${f.id}" style="--cc:${f.color}" aria-label="${f.name}をセットに入れる">
        <img src="${img(f.id)}" alt="" loading="lazy" width="800" height="1200"><span>${f.name}</span><span class="pick__n" aria-hidden="true">0</span></button>`;
    $('.pick', li).addEventListener('click', () => {
      if (picked.length >= 3) return toast('3袋そろっています。左の袋を押すと外せます');
      picked.push(f);
      renderSet();
    });
    pickerEl.appendChild(li);
  });
  setAdd.addEventListener('click', () => {
    const names = picked.map((f) => f.name);
    addToCart({ key: 'set-' + picked.map((f) => f.id).sort().join('-'), name: '3袋セット', sub: names.join('・'), price: SET_PRICE, color: picked[0].color, img: img(picked[0].id) });
    picked.length = 0;
    renderSet();
  });
  renderSet();

  /* ---------- 切り方 ---------- */
  const cutBags = $('#cutBags');
  const cutPos = [[8, -16], [26, 9], [44, -6], [62, 12], [80, -10], [96, 14]];
  const cutEls = FLAVORS.map((f, i) => {
    const s = document.createElement('span');
    s.className = 'cut__bag';
    s.style.cssText = `--l:${cutPos[i][0]}%;--r:${cutPos[i][1]}deg;--d:${4 + (i % 3)}s`;
    s.innerHTML = `<img src="${img(f.id)}" alt="" loading="lazy" width="800" height="1200">`;
    cutBags.appendChild(s);
    return s;
  });
  const tabs = [...document.querySelectorAll('.cut__tab')];
  const setCut = (n) => {
    const c = CUTS[n];
    tabs.forEach((t, i) => { t.classList.toggle('is-active', i === n); t.setAttribute('aria-selected', i === n); });
    $('#cutName').textContent = c.name;
    $('#cutDesc').textContent = c.desc;
    ['A', 'B', 'C'].forEach((k, i) => { $('#meter' + k).style.width = c.m[i] + '%'; });
    cutEls.forEach((el, i) => el.style.setProperty('--r', `${cutPos[i][1] * (n === 1 ? -1 : 1) + (n === 2 ? (i % 2 ? 10 : -10) : 0)}deg`));
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => setCut(i)));
  setCut(0);

  /* ---------- お知らせ登録（デモ） ---------- */
  $('#newsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#newsMail');
    const msg = $('#newsMsg');
    if (!input.value.trim() || !input.checkValidity()) {
      msg.textContent = 'メールアドレスを「name@example.com」の形で入れてください。';
      input.focus();
      return;
    }
    msg.textContent = '登録の画面はここまでです。デモのため、メールアドレスは送信・保存していません。';
    input.value = '';
  });
})();
