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
    { name: 'うす切り', desc: '軽くて、口の中でぱりっと割れます。いちばん音が高い切り方です。', mm: 1.2, wave: 0, m: [95, 30, 60] },
    { name: '厚切り', desc: 'ざくっと噛めて、いもの味が濃く残ります。', mm: 2.4, wave: 0, m: [45, 95, 55] },
    { name: '波切り', desc: '波の谷に味がたまります。濃い味が好きな人に。', mm: 1.8, wave: 1, m: [65, 70, 100] },
  ];
  const img = (id) => `assets/bag-${id}.webp`;
  const abs = (path) => new URL(path, document.baseURI).href;   // CSSの中で使う画像は、ページからの場所に直す
  const ing = (id) => `assets/ing-${id}.webp`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const yen = (n) => n.toLocaleString('ja-JP');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;

  /* ---------- 数字のドラム：変わった桁だけ、下から回って入る ---------- */
  const roll = (el, text) => {
    text = String(text);
    const old = el.dataset.v ?? el.textContent;
    if (old === text && el.children.length) return;
    el.dataset.v = text;
    const up = Number(text.replace(/\D/g, '')) >= Number(old.replace(/\D/g, ''));
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const d = document.createElement('span');
      d.className = 'roll__d';
      d.textContent = ch;
      const prev = old[old.length - text.length + i];
      if (!reduced && prev !== ch) {
        const o = document.createElement('span');
        o.className = 'roll__old';
        o.setAttribute('aria-hidden', 'true');
        o.textContent = prev ?? '';
        d.appendChild(o);
        const dir = up ? 1 : -1;
        const delay = (text.length - 1 - i) * 40;
        d.animate([{ transform: `translateY(${dir * 100}%)` }, { transform: 'translateY(0)' }], { duration: 520, delay, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
        o.animate([{ transform: `translateY(${-dir * 100}%)` }, { transform: `translateY(${-dir * 200}%)` }], { duration: 520, delay, easing: 'ease-in', fill: 'both' }).onfinish = () => o.remove();
      }
      el.appendChild(d);
    });
  };

  /* ---------- 音（ブラウザの中で作る） ---------- */
  let soundOn = true;
  let actx;
  const audio = () => {
    if (!soundOn) return null;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  };
  // かじる音：短い雑音を、高さを変えて3〜4回重ねる
  const crunch = (strength = 1) => {
    const a = audio();
    if (!a) return;
    const n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const t = a.currentTime + i * rand(0.025, 0.05);
      const len = Math.floor(a.sampleRate * rand(0.03, 0.07));
      const buf = a.createBuffer(1, len, a.sampleRate);
      const data = buf.getChannelData(0);
      for (let k = 0; k < len; k++) data[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 2.2);
      const src = a.createBufferSource();
      src.buffer = buf;
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = rand(1800, 5200);
      bp.Q.value = 0.9;
      const g = a.createGain();
      g.gain.value = 0.5 * strength * (i === 0 ? 1 : rand(0.4, 0.8));
      src.connect(bp).connect(g).connect(a.destination);
      src.start(t);
    }
  };
  // ぽん、という短い音
  const pop = (freq = 520) => {
    const a = audio();
    if (!a) return;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, a.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 1.8, a.currentTime + 0.08);
    g.gain.setValueAtTime(0.18, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.16);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.17);
  };
  const soundBtn = $('#soundBtn');
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.textContent = `音 ${soundOn ? '入' : '切'}`;
    soundBtn.setAttribute('aria-pressed', soundOn);
    if (soundOn) pop(660);
  });

  /* ---------- 紙吹雪（チップスのかけら） ---------- */
  const fx = $('#fx');
  const fctx = fx.getContext('2d');
  let parts = [];
  let fxRunning = false;
  const sizeFx = () => { const r = Math.min(devicePixelRatio || 1, 2); fx.width = innerWidth * r; fx.height = innerHeight * r; fctx.setTransform(r, 0, 0, r, 0, 0); };
  sizeFx();
  const fxLoop = () => {
    fctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
    parts.forEach((p) => {
      p.vy += 0.42; p.vx *= 0.99;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      fctx.save();
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      fctx.globalAlpha = Math.min(1, p.life / 20);
      fctx.fillStyle = p.color;
      fctx.beginPath();
      fctx.ellipse(0, 0, p.r, p.r * p.sq * Math.abs(Math.cos(p.rot * 1.3)) + 1, 0, 0, Math.PI * 2);
      fctx.fill();
      fctx.restore();
    });
    if (parts.length) requestAnimationFrame(fxLoop); else { fxRunning = false; fctx.clearRect(0, 0, innerWidth, innerHeight); }
  };
  const burst = (x, y, { count = 26, colors = ['#f2c14e', '#e8a93a', '#fbe3a1'], power = 9, size = [4, 9], up = 0.6 } = {}) => {
    if (reduced) return;
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(power * 0.3, power);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * up, r: rand(size[0], size[1]), sq: rand(0.5, 1), rot: rand(0, 6), vr: rand(-0.3, 0.3), life: rand(50, 90), color: colors[i % colors.length] });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxLoop); }
  };

  /* ---------- 読み込み ---------- */
  const loader = $('#loader');
  const loaderCount = $('#loaderCount');
  let loaded = false;
  let count = 0;
  const finishLoad = () => {
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    setTimeout(() => loader.remove(), 1100);
  };
  const tick = () => {
    count = Math.min(loaded ? 100 : 88, count + (loaded ? 4 : 2));
    loaderCount.textContent = count;
    if (count >= 100) return setTimeout(finishLoad, 250);
    setTimeout(tick, 28);
  };
  if (reduced || root.classList.contains('film-active')) {
    loader.remove();
    document.body.classList.remove('is-loading');
  } else tick();
  addEventListener('load', () => { loaded = true; });
  setTimeout(() => { loaded = true; }, 4000);

  /* ---------- 下に出る小さなお知らせ ---------- */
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
  // 袋がカートまで飛ぶ
  const flyToCart = (fromEl, src) => {
    if (reduced || !fromEl) return;
    const a = fromEl.getBoundingClientRect();
    const b = cartOpenBtn.getBoundingClientRect();
    const w = Math.min(a.width, 140);
    const g = document.createElement('img');
    g.src = src;
    g.alt = '';
    g.style.cssText = `position:fixed;left:0;top:0;width:${w}px;z-index:92;pointer-events:none;`;
    document.body.appendChild(g);
    const sx = a.left + a.width / 2 - w / 2;
    const sy = a.top + a.height / 2 - w * 0.75;
    const ex = b.left + b.width / 2 - w / 2;
    const ey = b.top + b.height / 2 - w * 0.75;
    g.animate([
      { transform: `translate(${sx}px, ${sy}px) scale(1) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${lerp(sx, ex, 0.5)}px, ${Math.min(sy, ey) - 90}px) scale(.8) rotate(-20deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${ex}px, ${ey}px) scale(.12) rotate(30deg)`, opacity: 0.6 },
    ], { duration: 720, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => g.remove();
  };
  const addToCart = (item, fromEl) => {
    const found = cart.find((c) => c.key === item.key);
    if (found) found.qty += 1; else cart.push({ ...item, qty: 1 });
    flyToCart(fromEl, item.img);
    const land = () => {
      renderCart();
      cartOpenBtn.classList.remove('is-bump');
      void cartOpenBtn.offsetWidth;
      cartOpenBtn.classList.add('is-bump');
      const b = cartOpenBtn.getBoundingClientRect();
      burst(b.left + b.width / 2, b.top + b.height / 2, { count: 22, colors: [item.color, '#f2c14e', '#fff'], power: 7 });
      pop(520);
    };
    if (reduced || !fromEl) land(); else setTimeout(land, 640);
    toast(`${item.name}を カートに入れました`);
  };
  const addFlavor = (f, fromEl) => addToCart({ key: f.id, name: f.name, sub: '1袋 60g', price: PRICE, color: f.color, img: img(f.id) }, fromEl);
  const renderCart = () => {
    const list = $('#cartList');
    list.innerHTML = '';
    cart.forEach((c, i) => {
      const li = document.createElement('li');
      li.className = 'cart__item';
      li.style.setProperty('--i', i);
      li.innerHTML = `
        <span class="cart__thumb" style="--cc:${c.color}"><img src="${c.img}" alt=""></span>
        <span><span class="cart__item-name">${c.name}</span><br><span class="cart__item-sub">${c.sub}・${yen(c.price)}円</span></span>
        <span class="cart__qty">
          <button type="button" data-d="-1" aria-label="${c.name}を1つ減らす">−</button>
          <span aria-label="数量">${c.qty}</span>
          <button type="button" data-d="1" aria-label="${c.name}を1つ増やす">＋</button>
        </span>`;
      $$('button', li).forEach((b) => b.addEventListener('click', () => {
        c.qty += Number(b.dataset.d);
        if (c.qty <= 0) cart.splice(cart.indexOf(c), 1);
        renderCart();
      }));
      list.appendChild(li);
    });
    roll($('#cartCount'), cart.reduce((s, c) => s + c.qty, 0));
    roll($('#cartTotal'), yen(cart.reduce((s, c) => s + c.qty * c.price, 0)));
    $('#cartEmpty').hidden = cart.length > 0;
    $('#cartOrder').disabled = cart.length === 0;
    $('#cartMsg').textContent = '';
  };
  const openCart = () => { cartEl.hidden = false; document.body.classList.add('is-locked'); renderCart(); $('.cart__close').focus(); };
  const closeCart = () => { cartEl.hidden = true; document.body.classList.remove('is-locked'); cartOpenBtn.focus(); };
  cartOpenBtn.addEventListener('click', openCart);
  $$('[data-cart-close]', cartEl).forEach((b) => b.addEventListener('click', closeCart));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cartEl.hidden) closeCart(); });
  $('#cartOrder').addEventListener('click', () => {
    $('#cartMsg').textContent = 'ここから先はデモです。実際の注文や支払いは行いません。';
  });
  renderCart();

  /* ---------- 傾きと光の反射（カーソルの位置で3Dに傾く） ---------- */
  const tilt = (el, target = el, max = 14) => {
    if (!fine || reduced) return;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      target.style.setProperty('--ry', `${(px - 0.5) * 2 * max}deg`);
      target.style.setProperty('--rx', `${(0.5 - py) * 2 * max}deg`);
      target.style.setProperty('--gx', `${px * 100}%`);
      target.style.setProperty('--gy', `${py * 100}%`);
      el.classList.add('is-hover');
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-hover');
      target.style.setProperty('--ry', '0deg');
      target.style.setProperty('--rx', '0deg');
    });
  };

  /* ---------- 味のカルーセル ---------- */
  const hero = $('#hero');
  const stage = $('#heroStage');
  const N = FLAVORS.length;
  let active = 2;
  let dragged = false;
  const bags = FLAVORS.map((f, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hero__bag';
    b.innerHTML = `<span class="hero__tilt"><img src="${img(f.id)}" alt="" width="800" height="1200" draggable="false"><span class="glare" style="--img:url('${abs(img(f.id))}')"></span></span>`;
    b.addEventListener('click', () => { if (dragged) return; if (i === active) addFlavor(f, b); else go(i, true); });
    tilt(b, b, 16);
    stage.appendChild(b);
    return b;
  });
  const dots = FLAVORS.map((f, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button class="hero__dot" type="button" aria-label="${f.name}"></button>`;
    li.firstChild.addEventListener('click', () => go(i, true));
    $('#heroDots').appendChild(li);
    return li.firstChild;
  });
  // frac：なぞっている途中の、袋1つぶんに対する割合
  const layout = (frac = 0) => {
    const mobile = innerWidth <= 820;
    const step = mobile ? 40 : 18;
    bags.forEach((b, i) => {
      let d = i - active - frac;
      while (d > N / 2) d -= N;
      while (d < -N / 2) d += N;
      const a = Math.abs(d);
      b.style.setProperty('--x', `${d * step}vw`);
      b.style.setProperty('--y', `${-a * a * (mobile ? 6 : 12)}px`);
      b.style.setProperty('--r', `${d * 7}deg`);
      b.style.setProperty('--s', a < 1 ? lerp(1.08, 0.78, a) : Math.max(0.5, 0.78 - (a - 1) * 0.14));
      b.style.setProperty('--o', a > 2.6 ? 0 : 1);
      b.style.setProperty('--z', 10 - Math.round(a));
      if (!frac) {
        b.classList.toggle('is-active', a === 0);
        b.setAttribute('aria-label', a === 0 ? `${FLAVORS[i].name}。押すとカートに入れます` : `${FLAVORS[i].name}を表示`);
        b.tabIndex = a > 2.6 ? -1 : 0;
      }
    });
  };
  // まわりに浮く素材
  const floatBox = $('#heroFloat');
  const floatSpots = [[6, 22, 90, 34], [16, 62, 130, 60], [30, 12, 64, 20], [70, 10, 80, 26], [82, 30, 140, 64], [90, 64, 76, 30], [74, 84, 58, 16], [22, 86, 70, 22]];
  const floats = floatSpots.slice(0, innerWidth <= 820 ? 5 : 8).map(([l, t, w, dp], i) => {
    const s = document.createElement('span');
    s.className = 'hero__ing';
    s.style.cssText = `--l:${l}%;--t:${t}%;--w:${innerWidth <= 820 ? Math.round(w * 0.6) : w}px;--dp:${dp};--d:${4 + (i % 4)}s;--b:${dp < 22 ? 2 : 0}px`;
    s.innerHTML = '<img alt="">';
    floatBox.appendChild(s);
    return s;
  });
  const paint = () => {
    const f = FLAVORS[active];
    root.style.setProperty('--c', f.color);
    root.style.setProperty('--c-deep', f.deep);
    const name = $('#heroName');
    name.setAttribute('aria-label', f.name);
    name.innerHTML = [...f.name].map((ch, i) => `<span aria-hidden="true" style="--i:${i}">${ch}</span>`).join('');
    const desc = $('#heroDesc');
    desc.textContent = f.desc;
    desc.classList.remove('is-swap'); void desc.offsetWidth; desc.classList.add('is-swap');
    roll($('#heroNum'), String(active + 1).padStart(2, '0'));
    dots.forEach((d, i) => { d.classList.toggle('is-active', i === active); d.setAttribute('aria-current', i === active); });
    floats.forEach((s, i) => {
      const im = s.firstChild;
      im.src = i % 3 === 2 ? 'assets/chip.webp' : ing(f.id);
      s.classList.remove('is-pop'); void s.offsetWidth; s.classList.add('is-pop');
      im.style.animationDelay = `${i * 50}ms, ${700 + i * 50}ms`;
    });
    $('meta[name="theme-color"]').content = f.color;
    layout();
  };
  let auto = !reduced;
  let timer;
  const schedule = () => {
    clearInterval(timer);
    if (auto && !root.classList.contains('film-active')) timer = setInterval(() => go(active + 1), 4200);
  };
  document.addEventListener('filmend', schedule, { once:true });
  function go(i, byUser) {
    active = ((i % N) + N) % N;
    paint();
    if (byUser) { schedule(); pop(440 + active * 40); }
  }
  $('#heroPrev').addEventListener('click', () => go(active - 1, true));
  $('#heroNext').addEventListener('click', () => go(active + 1, true));
  $('#heroAdd').addEventListener('click', () => addFlavor(FLAVORS[active], bags[active]));
  const autoBtn = $('#heroAuto');
  const paintAuto = () => { autoBtn.textContent = `自動めくり ${auto ? '入' : '切'}`; autoBtn.setAttribute('aria-pressed', auto); };
  autoBtn.addEventListener('click', () => { auto = !auto; paintAuto(); schedule(); });
  hero.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(active - 1, true);
    if (e.key === 'ArrowRight') go(active + 1, true);
  });
  // なぞって回す。離したときの速さで、進む数が変わる
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, t: performance.now(), lastX: e.clientX, lastT: performance.now(), v: 0, frac: 0 };
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 8) return;
    dragged = true;
    clearInterval(timer);
    stage.classList.add('is-dragging');
    const unit = innerWidth * (innerWidth <= 820 ? 0.4 : 0.18);
    drag.frac = -dx / unit;
    const now = performance.now();
    drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
    drag.lastX = e.clientX; drag.lastT = now;
    layout(drag.frac);
  });
  const endDrag = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    stage.classList.remove('is-dragging');
    if (!dragged) return;
    const steps = Math.round(d.frac - d.v * 0.9);
    go(active + (steps || (Math.abs(d.frac) > 0.25 ? Math.sign(d.frac) : 0)), true);
    setTimeout(() => { dragged = false; }, 60);
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  // カーソルの位置で、背景と素材がずれる
  if (fine && !reduced) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      hero.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
  }
  addEventListener('resize', () => { layout(); sizeFx(); });
  new IntersectionObserver(([en]) => { if (en.isIntersecting) schedule(); else clearInterval(timer); }, { threshold: 0.3 }).observe(hero);
  paintAuto();
  paint();

  /* ---------- 流れる帯（スクロールの速さで、速くなって傾く） ---------- */
  const marquee = $('#marquee');
  const rows = $$('.marquee__row', marquee).map((row, i) => {
    const words = i === 0 ? ['ぱりっ', 'ぱりり', 'ぱりぱり', 'ざくっ', 'ぱりり'] : ['うす塩', 'のり塩', '梅かつお', 'わさび', '醤油バター', '柚子こしょう'];
    const unit = words.map((w, k) => `<span>${k % 2 ? `<i>${w}</i>` : w}${i === 0 ? '<i>／</i>' : '・'}</span>`).join('');
    row.innerHTML = unit + unit + unit + unit;
    return { row, x: 0, dir: Number(row.dataset.dir) };
  });
  let lastY = scrollY;
  let vel = 0;
  const marqueeLoop = () => {
    const dy = scrollY - lastY;
    lastY = scrollY;
    vel = lerp(vel, dy, 0.12);
    rows.forEach((r) => {
      const w = r.row.scrollWidth / 4;
      r.x -= r.dir * (1.1 + Math.abs(vel) * 0.35);
      if (r.x <= -w) r.x += w;
      if (r.x > 0) r.x -= w;
      r.row.style.transform = `translateX(${r.x}px)`;
    });
    marquee.style.setProperty('--skew', clamp(vel * 0.06, -2.5, 2.5).toFixed(2));
    requestAnimationFrame(marqueeLoop);
  };
  if (!reduced) requestAnimationFrame(marqueeLoop);

  /* ---------- かじる ---------- */
  const bc = $('#biteCanvas');
  const bctx = bc.getContext('2d', { willReadFrequently: true });
  const biteStage = $('#biteStage');
  const chipImg = new Image();
  let bites = 0;
  let eaten = 0;
  const BITE_MAX = 7;
  const WORDS = ['ぱりっ', 'ぱりり', 'ざくっ', 'ぱりぱり', 'かりっ'];
  const drawChip = () => {
    bctx.globalCompositeOperation = 'source-over';
    bctx.clearRect(0, 0, 640, 640);
    bctx.save();
    bctx.translate(320, 320);
    bctx.rotate(rand(-0.4, 0.4));
    bctx.drawImage(chipImg, -300, -300, 600, 600);
    bctx.restore();
  };
  chipImg.onload = drawChip;
  chipImg.src = 'assets/chip.webp';
  const alphaAt = (x, y) => (x < 0 || y < 0 || x >= 640 || y >= 640 ? 0 : bctx.getImageData(x, y, 1, 1).data[3]);
  const biteAt = (x, y) => {
    // 押した場所にチップスがなければ、近いふちを探す
    if (alphaAt(x, y) < 40) {
      let found = null;
      for (let t = 0.05; t <= 1 && !found; t += 0.05) {
        const px = Math.round(lerp(x, 320, t));
        const py = Math.round(lerp(y, 320, t));
        if (alphaAt(px, py) > 40) found = [px, py];
      }
      if (!found) return false;
      [x, y] = found;
    }
    const R = rand(64, 82);
    const ang = Math.atan2(320 - y, 320 - x);
    bctx.globalCompositeOperation = 'destination-out';
    bctx.beginPath();
    bctx.arc(x, y, R, 0, Math.PI * 2);
    bctx.fill();
    for (let k = -3; k <= 3; k++) {   // 歯のあと
      const a = ang + k * 0.38;
      bctx.beginPath();
      bctx.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, rand(14, 20), 0, Math.PI * 2);
      bctx.fill();
    }
    const r = bc.getBoundingClientRect();
    burst(r.left + (x / 640) * r.width, r.top + (y / 640) * r.height, { count: 18, power: 6, size: [2, 6], up: 0.3 });
    return true;
  };
  const afterBite = () => {
    bites += 1;
    eaten += 1;
    crunch(1);
    roll($('#biteCount'), bites);
    const word = $('#biteWord');
    word.textContent = WORDS[(bites - 1) % WORDS.length];
    $('.bite__tate').textContent = word.textContent;
    [[word, 'is-pop'], [bc, 'is-shake'], [biteStage, 'is-hit']].forEach(([el, c]) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); });
    if (eaten >= BITE_MAX) {
      eaten = 0;
      $('#biteDone').textContent = 'ごちそうさま。もう1枚、どうぞ。';
      setTimeout(() => {
        drawChip();
        bc.classList.remove('is-shake', 'is-drop'); void bc.offsetWidth; bc.classList.add('is-drop');
        pop(380);
      }, 700);
    } else {
      $('#biteDone').textContent = '';
    }
  };
  bc.addEventListener('click', (e) => {
    const r = bc.getBoundingClientRect();
    if (biteAt(Math.round(((e.clientX - r.left) / r.width) * 640), Math.round(((e.clientY - r.top) / r.height) * 640))) afterBite();
  });
  $('#biteBtn').addEventListener('click', () => {
    for (let k = 0; k < 12; k++) {
      const a = rand(0, Math.PI * 2);
      if (biteAt(Math.round(320 + Math.cos(a) * 300), Math.round(320 + Math.sin(a) * 300))) return afterBite();
    }
    eaten = BITE_MAX - 1;
    drawChip();
    afterBite();
  });

  /* ---------- スクロールで現れる ---------- */
  const revealIO = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    revealIO.unobserve(en.target);
  }), { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach((el) => {
    const sibs = $$(':scope > [data-reveal]', el.parentElement);
    el.style.setProperty('--rd', `${sibs.indexOf(el) * 0.09}s`);
    revealIO.observe(el);
  });
  const scenes = $$('.scene');
  scenes.forEach((s) => revealIO.observe(s));

  /* ---------- スクロールに合わせた動き（写真の視差、ヘッダーの出し入れ） ---------- */
  const header = $('#header');
  let prevY = scrollY;
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      header.classList.toggle('is-hidden', y > prevY && y > innerHeight * 0.8 && cartEl.hidden);
      prevY = y;
      if (!reduced) {
        scenes.forEach((s) => {
          const r = s.getBoundingClientRect();
          if (r.bottom < 0 || r.top > innerHeight) return;
          const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
          $('img', s).style.setProperty('--p', (p * -60).toFixed(1));
        });
      }
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 味の一覧 ---------- */
  const grid = $('#lineupGrid');
  FLAVORS.forEach((f, i) => {
    const li = document.createElement('li');
    li.dataset.reveal = '';
    li.style.setProperty('--rd', `${(i % 3) * 0.08}s`);
    li.innerHTML = `<div class="card tilt" style="--cc:${f.color}">
      <img class="card__img" src="${img(f.id)}" alt="ぱりり ${f.name}味の袋" loading="lazy" width="800" height="1200">
      <h3 class="card__name">${f.name}</h3>
      <p class="card__desc">${f.desc}</p>
      <div class="card__foot">
        <span class="card__price">${yen(PRICE)}円</span>
        <button class="card__add" type="button" aria-label="${f.name}をカートに入れる">カートに入れる</button>
      </div></div>`;
    $('.card__add', li).addEventListener('click', () => addFlavor(f, $('.card__img', li)));
    tilt(li.firstChild, li.firstChild, 10);
    grid.appendChild(li);
    revealIO.observe(li);
  });
  tilt($('.news__bagwrap'), $('.news__bagwrap'), 18);
  $('.news__bagwrap').insertAdjacentHTML('beforeend', `<span class="glare" style="--img:url('${abs(img('yuzu'))}')"></span>`);

  /* ---------- 3袋セット（つかんで運ぶ／押して入れる） ---------- */
  const picked = [];
  const slotsEl = $('#setSlots');
  const pickerEl = $('#setPicker');
  const setAdd = $('#setAdd');
  const renderSet = (newIndex = -1) => {
    slotsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const f = picked[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (f ? ' is-filled' : '') + (i === newIndex ? ' is-new' : '');
      if (f) {
        b.style.setProperty('--cc', f.color);
        b.innerHTML = `<img src="${img(f.id)}" alt="">`;
        b.setAttribute('aria-label', `${i + 1}袋目 ${f.name}。押すと外します`);
        b.addEventListener('click', () => { picked.splice(i, 1); pop(300); renderSet(); });
      } else {
        b.textContent = `${i + 1}袋目`;
        b.disabled = true;
      }
      slotsEl.appendChild(b);
    }
    $$('.pick', pickerEl).forEach((p) => {
      const n = picked.filter((f) => f.id === p.dataset.id).length;
      const badge = $('.pick__n', p);
      badge.textContent = n;
      badge.classList.toggle('is-on', n > 0);
    });
    const left = 3 - picked.length;
    setAdd.disabled = left > 0;
    setAdd.textContent = left > 0 ? `あと${left}袋 選んでください` : '3袋セットをカートに入れる';
    roll($('#setAfter'), left > 0 ? picked.length * PRICE || 540 : SET_PRICE);
  };
  const addPick = (f) => {
    if (picked.length >= 3) { toast('3袋そろっています。枠の袋を押すと外せます'); return false; }
    picked.push(f);
    renderSet(picked.length - 1);
    pop(480 + picked.length * 80);
    if (picked.length === 3) {
      const r = slotsEl.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { count: 40, colors: picked.map((p) => p.color).concat('#ffd45c'), power: 11 });
    }
    return true;
  };
  FLAVORS.forEach((f) => {
    const li = document.createElement('li');
    li.innerHTML = `<button class="pick" type="button" data-id="${f.id}" data-cursor="つかむ" style="--cc:${f.color}" aria-label="${f.name}をセットに入れる">
        <img src="${img(f.id)}" alt="" loading="lazy" width="800" height="1200"><span>${f.name}</span><span class="pick__n" aria-hidden="true">0</span></button>`;
    const btn = li.firstChild;
    let d = null;
    btn.addEventListener('pointerdown', (e) => { if (!e.button) d = { x: e.clientX, y: e.clientY, ghost: null }; });
    btn.addEventListener('pointermove', (e) => {
      if (!d) return;
      if (!d.ghost) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
        btn.setPointerCapture(e.pointerId);
        d.ghost = document.createElement('img');
        d.ghost.src = img(f.id);
        d.ghost.alt = '';
        d.ghost.className = 'ghost';
        document.body.appendChild(d.ghost);
        btn.classList.add('is-lifted');
        slotsEl.classList.add('is-target');
      }
      d.ghost.style.left = `${e.clientX}px`;
      d.ghost.style.top = `${e.clientY}px`;
      d.ghost.style.setProperty('--gr', `${clamp((e.clientX - d.x) * 0.08, -22, 22)}deg`);
      const r = slotsEl.getBoundingClientRect();
      d.over = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      slotsEl.classList.toggle('is-over', d.over);
    });
    const drop = () => {
      if (!d) return;
      const { ghost, over } = d;
      d = null;
      if (!ghost) return;
      btn.dataset.dragged = '1';
      setTimeout(() => { delete btn.dataset.dragged; }, 60);
      btn.classList.remove('is-lifted');
      slotsEl.classList.remove('is-target', 'is-over');
      if (over && addPick(f)) return ghost.remove();
      // 外れたら、元の場所へ戻る
      const r = btn.getBoundingClientRect();
      ghost.animate([{ left: ghost.style.left, top: ghost.style.top }, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px`, opacity: 0.2 }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' }).onfinish = () => ghost.remove();
    };
    btn.addEventListener('pointerup', drop);
    btn.addEventListener('pointercancel', drop);
    btn.addEventListener('click', () => { if (!btn.dataset.dragged) addPick(f); });
    pickerEl.appendChild(li);
  });
  setAdd.addEventListener('click', () => {
    const names = picked.map((f) => f.name);
    addToCart({ key: 'set-' + picked.map((f) => f.id).sort().join('-'), name: '3袋セット', sub: names.join('・'), price: SET_PRICE, color: picked[0].color, img: img(picked[0].id) }, slotsEl);
    picked.length = 0;
    renderSet();
  });
  renderSet();

  /* ---------- 切り方（つまみで形が変わる。離すと近い切り方に吸いつく） ---------- */
  const range = $('#cutRange');
  const tabsEl = $('#cutTabs');
  const tabs = $$('.cut__tab');
  const cutPath = $('#cutPath');
  let cutNow = -1;
  const drawCut = (v) => {
    const a = CUTS[Math.floor(Math.min(v, 1.999))];
    const b = CUTS[Math.ceil(v)];
    const t = v - Math.floor(Math.min(v, 1.999));
    const mm = lerp(a.mm, b.mm, t);
    const wave = lerp(a.wave, b.wave, t);
    const th = mm * 16;
    const top = [];
    const bottom = [];
    for (let i = 0; i <= 60; i++) {
      const x = 40 + (520 * i) / 60;
      const u = i / 60;
      const y = 120 - Math.sin(u * Math.PI) * 46 + Math.sin(u * Math.PI * 9) * 13 * wave;
      top.push(`${x.toFixed(1)},${(y - th / 2).toFixed(1)}`);
      bottom.unshift(`${x.toFixed(1)},${(y + th / 2).toFixed(1)}`);
    }
    cutPath.setAttribute('d', `M${top.join(' L')} L${bottom.join(' L')} Z`);
    ['A', 'B', 'C'].forEach((k, i) => { $('#meter' + k).style.width = `${lerp(a.m[i], b.m[i], t)}%`; });
    tabsEl.style.setProperty('--pos', v);
    range.style.setProperty('--fill', `${(v / 2) * 100}%`);
    const n = Math.round(v);
    if (n !== cutNow) {
      cutNow = n;
      tabs.forEach((tb, i) => { tb.classList.toggle('is-active', i === n); tb.setAttribute('aria-selected', i === n); });
      $('#cutName').textContent = CUTS[n].name;
      $('#cutDesc').textContent = CUTS[n].desc;
      roll($('#cutMm'), CUTS[n].mm.toFixed(1));
    }
  };
  let cutAnim;
  const cutTo = (target) => {
    cancelAnimationFrame(cutAnim);
    tabsEl.classList.remove('is-sliding');
    if (reduced) { range.value = target; return drawCut(target); }
    const from = Number(range.value);
    const t0 = performance.now();
    const stepFn = (now) => {
      const p = clamp((now - t0) / 520, 0, 1);
      const e = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);   // 少し行きすぎて戻る
      const v = clamp(lerp(from, target, e), 0, 2);
      range.value = v;
      drawCut(v);
      if (p < 1) cutAnim = requestAnimationFrame(stepFn);
    };
    cutAnim = requestAnimationFrame(stepFn);
  };
  range.addEventListener('input', () => { cancelAnimationFrame(cutAnim); tabsEl.classList.add('is-sliding'); drawCut(Number(range.value)); });
  range.addEventListener('change', () => { cutTo(Math.round(Number(range.value))); crunch(0.5); });
  range.addEventListener('keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    cutTo(clamp(Math.round(Number(range.value)) + dir, 0, 2));
  });
  tabs.forEach((tb, i) => tb.addEventListener('click', () => { cutTo(i); crunch(0.5); }));
  drawCut(0);

  /* ---------- お知らせ登録（デモ） ---------- */
  const form = $('#newsForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#newsMail');
    const msg = $('#newsMsg');
    const btn = $('#newsBtn');
    if (!input.value.trim() || !input.checkValidity()) {
      msg.textContent = 'メールアドレスを「name@example.com」の形で入れてください。';
      form.classList.remove('is-error'); void form.offsetWidth; form.classList.add('is-error');
      input.focus();
      return;
    }
    msg.textContent = '登録の画面はここまでです。デモのため、メールアドレスは送信・保存していません。';
    input.value = '';
    btn.classList.add('is-ok');
    const r = btn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, { count: 30, colors: ['#ffd45c', '#fff', '#f2c14e'], power: 9 });
    pop(700);
    setTimeout(() => btn.classList.remove('is-ok'), 2200);
  });

  /* ---------- 追いかけるカーソルと、吸いつくボタン（マウスのときだけ） ---------- */
  if (fine && !reduced) {
    const cur = $('#cursor');
    const label = $('#cursorLabel');
    let tx = -100; let ty = -100; let cx = -100; let cy = -100;
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      cur.classList.toggle('is-on', !!t);
      if (t) label.textContent = t.dataset.cursor;
    });
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
    const curLoop = () => {
      cx = lerp(cx, tx, 0.2); cy = lerp(cy, ty, 0.2);
      cur.style.setProperty('--cx', `${cx.toFixed(1)}px`);
      cur.style.setProperty('--cy', `${cy.toFixed(1)}px`);
      requestAnimationFrame(curLoop);
    };
    curLoop();
    $$('.magnet').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--tx', `${(e.clientX - r.left - r.width / 2) * 0.25}px`);
        b.style.setProperty('--ty', `${(e.clientY - r.top - r.height / 2) * 0.35}px`);
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }
})();
