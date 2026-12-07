(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header & mobile CTA */
  const hd = $('#hd'), mcta = $('#mcta'), fv = $('#top'), reserve = $('#reserve');
  const onScroll = () => {
    const y = scrollY;
    hd.classList.toggle('on', y > 30);
    const pastFv = y > fv.offsetHeight * .7;
    const r = reserve.getBoundingClientRect();
    const inReserve = r.top < innerHeight * .8 && r.bottom > 0;
    mcta.classList.toggle('on', pastFv && !inReserve);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  /* video: play only when visible */
  const v = $('.movie-v');
  if (v) {
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
    else new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } v.play().catch(() => {}); }
      else v.pause();
    }, { rootMargin: '200px' }).observe(v);
  }

  /* FV light dust */
  const cv = $('#dust');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d'); let W, H, ps = [], run = true;
    const cols = ['234,162,180', '236,197,141', '169,216,198', '156,201,230', '183,163,234', '255,255,255'];
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      ps = Array.from({ length: Math.round(W * H / 16000) }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .4,
        vy: -(Math.random() * .25 + .05), vx: (Math.random() - .5) * .15,
        a: Math.random() * Math.PI * 2, c: cols[Math.floor(Math.random() * cols.length)]
      }));
    };
    const tick = () => {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.x += p.vx; p.y += p.vy; p.a += .02;
        if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
        const o = .35 + Math.sin(p.a) * .3;
        ctx.beginPath(); ctx.fillStyle = `rgba(${p.c},${o})`;
        ctx.shadowColor = `rgba(${p.c},.9)`; ctx.shadowBlur = 8;
        ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      requestAnimationFrame(tick);
    };
    size(); tick();
    addEventListener('resize', size);
    new IntersectionObserver(([e]) => { const was = run; run = e.isIntersecting; if (run && !was) tick(); }).observe(fv);
  }

  /* FV sparkles */
  const sk = $('#sparks');
  if (sk) {
    const n = innerWidth < 760 ? 14 : 24;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.className = 'spk';
      const R = Math.random;
      s.style.cssText = `left:${(innerWidth < 760 ? 4 : 40) + R() * (innerWidth < 760 ? 92 : 58)}%;top:${4 + R() * (innerWidth < 760 ? 52 : 88)}%;--s:${6 + R() * 16}px;--d:${2.4 + R() * 3}s;--dl:${R() * 4}s`;
      sk.appendChild(s);
    }
  }

  /* price count-up */
  const cnt = $('[data-count]');
  if (cnt && !reduce) {
    const to = +cnt.dataset.count, t0 = performance.now() + 900, dur = 1400;
    const step = now => {
      const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      cnt.textContent = Math.round(to * e).toLocaleString('ja-JP');
      if (k < 1) requestAnimationFrame(step);
    };
    cnt.textContent = '0'; requestAnimationFrame(step);
  }

  /* concern picker */
  const picks = $$('.pick'), bar = $('#crBar'), num = $('#crNum'), msg = $('#crMsg');
  const C = 2 * Math.PI * 86;
  const msgs = [
    'まずは、気になる悩みを<br>選んでみてください。',
    '<strong>1つ</strong>の悩みにも、<br>顔全体のケアが近道です。',
    '<strong>2つ</strong>の悩み。<br>M22なら、まとめてアプローチ。',
    '<strong>3つ</strong>の悩みが重なっています。<br>M22なら、まとめてアプローチ。',
    '<strong>4つ</strong>の悩みが重なっています。<br>だからこそ、顔全体に光を。',
    '<strong>5つ</strong>も重なった悩みに、<br>顔全体へひと筋の光を。',
    '<strong>すべて</strong>の悩みに、<br>M22がまとめてアプローチ。'
  ];
  const syncForm = () => {
    const sel = picks.filter(p => p.getAttribute('aria-pressed') === 'true').map(p => p.dataset.c);
    $$('#rfConcern input').forEach(i => { i.checked = sel.includes(i.value); });
    return sel.length;
  };
  picks.forEach(p => p.addEventListener('click', () => {
    p.setAttribute('aria-pressed', p.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    const n = syncForm();
    bar.style.strokeDashoffset = C * (1 - n / picks.length);
    num.textContent = n; msg.innerHTML = msgs[n];
  }));

  /* IPL spectrum tabs */
  const tabs = $$('.spec-tab'), pin = $('#specPin'), ray = $('#specRay');
  const depth = ['30%', '62%', '74%'];
  const select = (t, focus) => {
    tabs.forEach((x, i) => {
      const on = x === t;
      x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      const panel = $('#' + x.getAttribute('aria-controls'));
      panel.hidden = !on; panel.classList.toggle('is-on', on);
      if (on) { pin.style.left = x.dataset.pos + '%'; ray.style.left = x.dataset.pos + '%'; ray.style.height = depth[i]; }
    });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* reservation days */
  const days = $('#rfDays'), wd = ['日', '月', '火', '水', '木', '金', '土'];
  const base = new Date(); base.setHours(0, 0, 0, 0);
  for (let i = 1; i <= 7; i++) {
    const d = new Date(base); d.setDate(base.getDate() + i);
    const w = d.getDay(), cls = w === 0 ? 'sun' : w === 6 ? 'sat' : '';
    const label = `${d.getMonth() + 1}月${d.getDate()}日（${wd[w]}）`;
    days.insertAdjacentHTML('beforeend',
      `<label><input type="radio" name="day" value="${label}" ${i === 1 ? 'required' : ''} aria-label="${label}"><span class="${cls}">${wd[w]}<b>${d.getDate()}</b>${d.getMonth() + 1}月</span></label>`);
  }

  /* form submit (demo) */
  const f = $('#rf'), err = $('#rfErr'), done = $('#done'), doneTxt = $('#doneTxt');
  let last;
  f.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(f), miss = [];
    if (!fd.get('day')) miss.push('ご希望日');
    if (!fd.get('time')) miss.push('時間帯');
    if (!String(fd.get('name') || '').trim()) miss.push('お名前');
    if (!/^[0-9０-９\-－ ]{10,14}$/.test(String(fd.get('tel') || '').trim())) miss.push('電話番号');
    if (miss.length) { err.textContent = `${miss.join('・')}をご入力ください。`; return; }
    err.textContent = '';
    const cs = fd.getAll('c');
    const lines = [`${fd.get('day')} ${fd.get('time')}`, `${String(fd.get('name')).trim()} 様`];
    if (cs.length) lines.push(`ご相談内容：${cs.join('・')}`);
    doneTxt.replaceChildren(...lines.flatMap((t, i) => i ? [document.createElement('br'), t] : [t]));
    last = document.activeElement; done.hidden = false; $('#doneClose').focus();
  });
  const close = () => { done.hidden = true; last && last.focus(); };
  $('#doneClose').addEventListener('click', close);
  done.addEventListener('click', e => { if (e.target === done) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !done.hidden) close(); });
})();
