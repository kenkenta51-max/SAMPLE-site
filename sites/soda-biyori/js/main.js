/* 注ぐ演出・味の切り替え・メニュー・営業カレンダー */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 注ぐ ================= */
  const pour = $('#pour');
  const liquid = $('#liquid'), surface = $('#surface'), stream = $('#stream');
  const cream = $('#cream'), cherry = $('#cherry'), straw = $('#straw');
  const cubes = $$('#ice .cube');
  const bubbleG = $('#bubbles');
  const heroCopy = $('#heroCopy');
  const steps = $$('#steps li');
  const meterNum = $('#meterNum');

  const BOTTOM = 438, SYRUP_TOP = 398, FULL = 168;
  /* 氷：落ちる順番・置き場所・回転 */
  const CUBE = [
    { x: 96, rest: 386, rot: -8, w: 52 },
    { x: 152, rest: 390, rot: 12, w: 48 },
    { x: 118, rest: 338, rot: 6, w: 50 },
    { x: 160, rest: 344, rot: -14, w: 46 },
  ];
  /* 浮いたときに、水面からどれだけ下にいるか */
  const FLOAT = [70, 58, 14, 8];

  const NS = 'http://www.w3.org/2000/svg';
  const bubbles = Array.from({ length: 16 }, (_, i) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', (1.6 + (i % 4) * 0.9).toFixed(1));
    c.setAttribute('fill', '#fff');
    bubbleG.appendChild(c);
    return { el: c, x: 96 + ((i * 53) % 108), speed: 0.22 + ((i * 7) % 10) / 28, phase: (i * 0.37) % 1 };
  });

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeBounce = (t) => {
    if (t < 0.72) return (t / 0.72) * (t / 0.72);
    const u = (t - 0.72) / 0.28;
    return 1 - Math.sin(u * Math.PI) * 0.06 * (1 - u);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  let target = 0, current = 0, level = BOTTOM, fizz = 0;

  function readScroll() {
    const r = pour.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    target = clamp(-r.top / total);
  }

  function render(p) {
    const ice = seg(p, 0.07, 0.25);
    const syrup = seg(p, 0.27, 0.40);
    const soda = seg(p, 0.42, 0.68);
    const scoop = seg(p, 0.70, 0.84);
    const top = seg(p, 0.86, 0.95);

    /* 液体の高さ */
    level = syrup < 1 ? lerp(BOTTOM, SYRUP_TOP, syrup) : lerp(SYRUP_TOP, FULL, easeOut(soda) * 0.35 + soda * 0.65);
    liquid.setAttribute('y', level);
    liquid.setAttribute('height', BOTTOM + 4 - level);
    surface.setAttribute('y', level - 1);
    surface.setAttribute('opacity', soda > 0 ? 0.55 * Math.min(1, soda * 4) * (1 - scoop * 0.6) : 0);

    /* 注がれる筋 */
    const pouring = (syrup > 0 && syrup < 1) || (soda > 0 && soda < 1);
    const t = syrup > 0 && syrup < 1 ? syrup : soda;
    const thick = pouring ? Math.sin(Math.min(1, t * 6) * Math.PI / 2) * Math.sin(Math.min(1, (1 - t) * 6) * Math.PI / 2) : 0;
    const w = (soda > 0 ? 14 : 9) * thick;
    stream.setAttribute('x', 150 - w / 2);
    stream.setAttribute('width', Math.max(0, w));
    stream.setAttribute('height', pouring ? level + 600 : 0);
    stream.setAttribute('opacity', pouring ? 0.92 : 0);
    stream.style.fill = soda > 0 ? 'var(--soda)' : 'var(--soda-deep)';

    /* 氷 */
    cubes.forEach((el, i) => {
      const c = CUBE[i];
      const t0 = seg(ice, i * 0.2, i * 0.2 + 0.4);
      const fall = lerp(-90, c.rest, easeBounce(t0));
      const floatY = level + FLOAT[i];
      const y = t0 < 1 ? fall : Math.min(c.rest, floatY);
      const lifted = c.rest - y;
      el.setAttribute('x', c.x);
      el.setAttribute('y', y);
      el.setAttribute('transform', `rotate(${c.rot + lifted * 0.05 * (i % 2 ? 1 : -1)} ${c.x + c.w / 2} ${y + c.w / 2})`);
      el.style.opacity = t0 > 0 ? 1 : 0;
    });

    /* 泡 */
    fizz = soda > 0 ? Math.min(1, soda * 3) : 0;

    /* アイス・さくらんぼ・ストロー */
    cream.setAttribute('opacity', scoop > 0 ? 1 : 0);
    cream.setAttribute('transform', `translate(0 ${lerp(-260, 0, easeBounce(scoop))})`);
    straw.setAttribute('opacity', top > 0 ? 1 : 0);
    straw.setAttribute('transform', `translate(0 ${lerp(-460, 0, easeOut(seg(top, 0, 0.6)))})`);
    cherry.setAttribute('opacity', top > 0.3 ? 1 : 0);
    cherry.setAttribute('transform', `translate(0 ${lerp(-220, 0, easeBounce(seg(top, 0.3, 1)))})`);

    /* 文章 */
    heroCopy.style.opacity = 1 - seg(p, 0.02, 0.07);
    heroCopy.style.visibility = p > 0.07 ? 'hidden' : 'visible';
    const active = p < 0.07 ? 0 : p < 0.26 ? 1 : p < 0.41 ? 2 : p < 0.69 ? 3 : p < 0.85 ? 4 : 5;
    steps.forEach((li, i) => li.classList.toggle('is-active', i + 1 === active));
    meterNum.textContent = Math.round(seg(p, 0.07, 0.95) * 100);
  }

  function tick(ms) {
    const diff = target - current;
    current = reduce || Math.abs(diff) < 0.0004 ? target : current + diff * 0.14;
    render(current);
    const time = ms / 1000;
    bubbles.forEach((b) => {
      const k = (time * b.speed + b.phase) % 1;
      b.el.setAttribute('cx', b.x + Math.sin(time * 2 + b.phase * 9) * 3);
      b.el.setAttribute('cy', lerp(BOTTOM - 6, level + 6, k));
      b.el.setAttribute('opacity', reduce ? fizz * 0.5 : fizz * 0.75 * Math.sin(k * Math.PI));
    });
    requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', readScroll);
  readScroll();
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
  function setFlavor(id) {
    const f = FLAVORS[id];
    document.body.dataset.flavor = id;
    tabs.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.flavor === id)));
    const photo = $('#flavorPhoto');
    photo.src = `assets/flavor-${id}.webp`;
    photo.alt = f.name;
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
  Object.keys(FLAVORS).forEach((id) => { new Image().src = `assets/flavor-${id}.webp`; });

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
    li.innerHTML = `<span>${d.getMonth() + 1}/${d.getDate()}（${S.WEEK[d.getDay()]}）</span><span>${closed ? 'お休み' : '11:00〜18:30'}</span>`;
    week.appendChild(li);
  }
})();
