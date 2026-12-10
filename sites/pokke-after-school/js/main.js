/* ポッケ放課後クラブ — 名前のついた靴箱 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const hhmm = m => `${Math.floor(m / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`;

  /* ---------- header / menu ---------- */
  const hd = $('#hd'), menuBtn = $('#menuBtn'), gnav = $('#gnav');
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', open);
    gnav.classList.toggle('is-open', open);
    menuBtn.querySelector('.sr-only').textContent = open ? 'メニューを閉じる' : 'メニューを開く';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  gnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && gnav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

  /* ---------- 日本時間 ---------- */
  const jst = () => { const d = new Date(Date.now() + (9 * 60 + new Date().getTimezoneOffset()) * 60000); return d.getHours() * 60 + d.getMinutes(); };
  const nowM = jst();
  const live = nowM >= 850 && nowM < 1140;

  /* ================= FV ================= */
  const fv = $('#top'), pin = $('#fvPin'), geta = $('#geta'), board = $('#board');
  const canvas = $('#paper'), ctx = canvas.getContext('2d');
  const range = $('#clock'), clockEl = $('#nowClock'), labelEl = $('#nowLabel'), bye = $('#boardBye');

  const SLOTS = [[0, 'げこう・おむかえ'], [870, 'ただいま'], [900, 'しゅくだいの時間'], [940, 'おやつの時間'], [970, 'そとあそびの時間'], [1020, 'じゆうな時間'], [1080, 'おむかえの時間'], [1140, 'またあした']];
  const slotOf = m => SLOTS.reduce((a, s) => (m >= s[0] ? s[1] : a), SLOTS[0][1]);

  const SVG = {
    uwabaki: '<svg viewBox="0 0 120 70" aria-hidden="true"><g><path d="M6 52c0-14 8-22 22-22h8c6 0 10 6 18 6s10 4 10 10v8c0 4-3 6-7 6H12c-4 0-6-3-6-8z" fill="#fbf8ef"/><path d="M6 52c0 5 2 8 6 8h45c4 0 7-2 7-6v-4H6z" fill="#2f5bd6"/><path d="M18 34h18" stroke="#d8d1bd" stroke-width="3"/></g><g transform="translate(54 4)"><path d="M6 52c0-14 8-22 22-22h8c6 0 10 6 18 6s10 4 10 10v8c0 4-3 6-7 6H12c-4 0-6-3-6-8z" fill="#fbf8ef"/><path d="M6 52c0 5 2 8 6 8h45c4 0 7-2 7-6v-4H6z" fill="#2f5bd6"/></g></svg>',
    bag: '<svg viewBox="0 0 120 110" aria-hidden="true"><rect x="22" y="10" width="76" height="92" rx="16" fill="#c2412f"/><path d="M22 30c0-12 8-20 20-20h36c12 0 20 8 20 20v30H22z" fill="#d9573f"/><rect x="52" y="54" width="16" height="12" rx="3" fill="#e9c56b"/><path d="M30 18h60" stroke="#ad3526" stroke-width="3"/></svg>',
    hat: '<svg viewBox="0 0 120 90" aria-hidden="true"><ellipse cx="60" cy="70" rx="52" ry="12" fill="#e9b520"/><path d="M24 68c0-30 14-48 36-48s36 18 36 48z" fill="#f6c933"/><path d="M26 58h68" stroke="#d29c12" stroke-width="5"/></svg>'
  };
  // 靴箱のマス＝ページの目次。開いたマスの札から各セクションへ飛べる
  const KIDS = [
    { n: 'はると', img: 'randoseru-rack', cap: 'ただいま', t: [870, 1050], say: 'ただいまー！', to: '#about', go: 'ポッケのこと' },
    { n: 'ゆい', img: 'homework', cap: 'しゅくだい', t: [900, 1080], say: 'さんすう、あと2ページ', to: '#staff', go: 'スタッフ' },
    { n: 'あおい', img: 'walk-pickup', cap: 'おむかえ', t: [850, 1020], say: '黄色いぼうし、かぶった？', to: '#safety', go: '送迎と安全' },
    { n: 'めい', img: 'ground-dusk', cap: 'そとあそび', t: [945, 1065], say: 'おにごっこ、まぜて！', to: '#play', go: 'あそび' },
    { n: 'そうた', img: 'snack', cap: 'おやつ', t: [940, 1110], say: 'きょうのおやつ、なに？', to: '#day', go: '一日の流れ' },
    { n: 'りく', img: 'craft', cap: 'つくる日', t: [950, 1125], say: '段ボールの家、窓つけた', to: '#play', go: 'あそび', pc: 1 },
    { n: 'こはる', img: 'reading', cap: 'ごろごろ', t: [1010, 1095], say: 'この本、つづきはあした', to: '#place', go: 'ポッケのなか', pc: 1 },
    { n: 'つむぎ', img: 'uwabaki-hands', cap: 'うわばきに', t: [880, 1040], say: 'なわとび、30回とべた', to: '#place', go: 'げんかん・靴箱', pc: 1 },
    { n: 'いつき', img: 'shoes', cap: '名札の靴箱', t: [890, 1100], say: '名札、じぶんで書いたよ', to: '#price', go: '料金・入会', pc: 1 },
    { kimi: 1 },
    { n: 'ひなた', img: 'card-touch', cap: 'カードでタッチ', t: [955, 1125], say: 'あしたも、くるね', to: '#safety', go: '帰りの手わたし', pc: 1 },
    { n: 'れん', img: 'staff', cap: '公園でどんぐり', t: [958, 1070], say: 'どんぐり、ポケットに入れた', to: '#news', go: 'ポッケだより', pc: 1 }
  ];
  const DOORS = ['#e7bb78', '#ecc589', '#e2b06c', '#e9c07e'];
  const cubbies = [];
  KIDS.forEach((k, i) => {
    const el = document.createElement(k.kimi ? 'a' : 'div');
    el.className = 'cubby' + (k.pc ? ' pc-only' : '') + (k.kimi ? ' kimi' : '');
    const r = ((i * 37) % 7 - 3) * .8;
    if (k.kimi) {
      el.href = '#visit';
      el.setAttribute('aria-label', 'あいている靴箱：見学の予約へ');
      el.innerHTML = `<span class="cubby-in"><span class="kimi-say">きみの靴箱、<br>あいてるよ<span>見学にくる？</span></span></span><span class="door" aria-hidden="true"><i></i></span><span class="nametag" style="--r:${r}deg">きみの名前</span>`;
      k.t = [860, 9999];
    } else {
      const inner = k.img ? `<img src="assets/img/${k.img}-s.webp" alt="" width="480" height="320" decoding="async">` : SVG[k.svg];
      el.innerHTML = `<span class="cubby-in">${inner}</span><button class="cubby-btn" type="button" aria-pressed="false" aria-label="${k.n}の靴箱（${hhmm(k.t[0])} ${k.cap}）"></button><span class="door" aria-hidden="true"><i></i></span><a class="cubby-cap" href="${k.to}"><span><b>${hhmm(k.t[0])}</b>${k.cap}</span><em>${k.go} →</em></a><span class="nametag" style="--r:${r}deg" aria-hidden="true">${k.n}</span>`;
      el.querySelector('.door').style.setProperty('--dc', DOORS[i % 4]);
    }
    geta.appendChild(el);
    cubbies.push({ el, k, auto: false, open: false, btn: el.querySelector('.cubby-btn'), cap: el.querySelector('.cubby-cap') });
  });

  const setOpen = (c, open, burst) => {
    if (c.open === open) return;
    c.open = open;
    c.el.classList.toggle('open', open);
    if (c.btn) c.btn.setAttribute('aria-pressed', open);
    if (burst && visibleCubby(c)) {
      const p = centerOf(c.el);
      if (open) puff(p.x, p.y, W < 760 ? 10 : 16, 1);
      else puff(p.x, p.y, 4, 0);
    }
  };
  const visibleCubby = c => c.el.offsetParent !== null;
  const centerOf = el => {
    const a = el.getBoundingClientRect(), b = pin.getBoundingClientRect();
    return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, h: a.height, top: a.top - b.top };
  };

  let curT = live ? nowM : 960, base = curT, touched = false;
  range.addEventListener('input', () => { touched = true; }, true);
  range.addEventListener('pointerdown', () => { touched = true; });
  const setTime = (t, burst) => {
    curT = t;
    const m = Math.round(t / 5) * 5;
    clockEl.textContent = hhmm(Math.min(m, 1140));
    labelEl.textContent = t >= 1135 ? 'またあした' : slotOf(t);
    if (!live && !touched && t === base) labelEl.insertAdjacentHTML('beforeend', '<small class="now-note">（16時ごろのようす）</small>');
    range.value = t;
    range.style.setProperty('--fill', ((t - 850) / 290 * 100) + '%');
    // 空の色：16時までは昼、17時台で夕焼け、19時で藍
    const tod = t < 960 ? 0 : t < 1080 ? (t - 960) / 120 * .6 : .6 + (Math.min(t, 1140) - 1080) / 60 * .35;
    pin.style.setProperty('--tod', tod.toFixed(3));
    range.setAttribute('aria-valuetext', `${hhmm(m)} ${slotOf(t)}`);
    bye.classList.toggle('on', t >= 1130);
    cubbies.forEach(c => {
      const a = t >= c.k.t[0] && t < c.k.t[1];
      if (a !== c.auto) { c.auto = a; setOpen(c, a, burst); }
    });
  };

  /* ---------- 紙の切れはし（物理） ---------- */
  let W = 0, H = 0, dpr = 1, floorY = 0, MAX = 260;
  const P = [];
  const COLS = ['#f3c33c', '#e0533b', '#2f53c6'];
  const resize = () => {
    const r = pin.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, W < 760 ? 1.75 : 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = geta.getBoundingClientRect();
    floorY = g.bottom - r.top + (W < 760 ? 4 : 6);
    MAX = Math.round(clamp(W * H / 4200, 110, 300) * .72 * (dpr > 1.8 && W < 760 ? .8 : 1));
  };
  // ちぎったノートの切れはしが主役。色紙は黄・赤・青の3色だけ
  const make = (x, y, vx, vy) => {
    const k = Math.random();
    const type = k < .72 ? 1 : k < .92 ? 0 : 3;
    const s = W < 760 ? .82 : Math.min(1.6, Math.max(1, W / 1600)); // 大きいモニターでは紙片も少し大きく
    const w = (type === 1 ? rnd(22, 36) : rnd(8, 13)) * s;
    const h = (type === 1 ? rnd(12, 19) : w * rnd(.75, 1.05)) * s;
    const teeth = [];
    for (let j = 0; j <= 6; j++) teeth.push(rnd(0, 3.2));
    return { x, y, vx, vy, a: rnd(0, 6.28), va: rnd(-5, 5), f: rnd(0, 6.28), fv: rnd(5, 11), w, h, type, teeth,
      c: type === 1 ? (Math.random() < .85 ? '#fffdf4' : '#fdf1c4') : COLS[(Math.random() * COLS.length) | 0], rest: false, born: performance.now(), sway: rnd(30, 70) };
  };
  const trim = () => {
    while (P.length > MAX) {
      let idx = P.findIndex(p => p.rest);
      if (idx < 0) idx = 0;
      P.splice(idx, 1);
    }
  };
  function puff(x, y, n, up) {
    for (let i = 0; i < n; i++) {
      const ang = up ? rnd(-Math.PI * .95, -Math.PI * .05) : rnd(0, Math.PI);
      const sp = up ? rnd(180, 520) : rnd(30, 90);
      P.push(make(x + rnd(-20, 20), y + rnd(-20, 20), Math.cos(ang) * sp, Math.sin(ang) * sp - (up ? 60 : 0)));
    }
    trim(); wake();
  }

  const ptr = { x: -999, y: -999, vx: 0, vy: 0, t: 0, in: false };
  let scrollWind = 0;
  const G = 520, DRAG = 4.2;
  function step(dt, now) {
    const pr = 110, pr2 = pr * pr;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
      if (ptr.in && d2 < pr2) {
        const f = 1 - Math.sqrt(d2) / pr, sp = Math.hypot(ptr.vx, ptr.vy);
        if (sp > 60) {
          p.vx += ptr.vx * f * 2.2 * dt + dx * f * 2;
          p.vy += ptr.vy * f * 2.2 * dt - Math.abs(ptr.vx) * f * 1.6 * dt;
          p.va += rnd(-8, 8) * f; if (p.rest) { p.rest = false; p.vy -= 60 * f; }
        }
      }
      if (scrollWind && (!p.rest || Math.random() < .4)) { p.rest = false; p.vy -= scrollWind * rnd(.4, 1.2); p.vx += rnd(-1, 1) * Math.abs(scrollWind) * .5; }
      if (p.rest) continue;
      p.f += p.fv * dt;
      const c = Math.cos(p.f);
      p.vy += G * dt * (.55 + .45 * Math.abs(c));
      p.vx += Math.sin(p.f * .5) * p.sway * dt * 3;
      const k = Math.exp(-DRAG * dt * (.6 + .4 * Math.abs(Math.sin(p.f))));
      p.vx *= k; p.vy *= k;
      p.a += p.va * dt; p.va *= Math.exp(-.6 * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 4) { p.x = 4; p.vx = Math.abs(p.vx) * .4; }
      if (p.x > W - 4) { p.x = W - 4; p.vx = -Math.abs(p.vx) * .4; }
      const fl = floorY - p.h * .2;
      if (p.y > fl) {
        p.y = fl;
        if (p.vy < 90) { p.rest = true; p.vx = 0; p.vy = 0; p.f = Math.round(p.f / Math.PI) * Math.PI; p.va = 0; }
        else { p.vy *= -.22; p.vx *= .5; }
      }
    }
    scrollWind *= .5; if (Math.abs(scrollWind) < 1) scrollWind = 0;
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], c = Math.cos(p.f), back = c < 0;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, Math.max(.08, Math.abs(c)));
      ctx.globalAlpha = back ? .82 : 1;
      ctx.fillStyle = p.c;
      if (p.type === 0) { ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); if (back) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } }
      else if (p.type === 1) {
        const hw = p.w / 2, hh = p.h / 2, n = p.teeth.length - 1;
        ctx.beginPath(); ctx.moveTo(-hw + p.teeth[0], -hh);
        ctx.lineTo(hw - p.teeth[n], -hh);
        for (let j = 0; j <= n; j++) ctx.lineTo(hw - p.teeth[j], -hh + (p.h / n) * j);
        for (let j = n; j >= 0; j--) ctx.lineTo(-hw + p.teeth[j] * .8, -hh + (p.h / n) * j);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(70,40,10,.18)'; ctx.lineWidth = .6; ctx.stroke();
        ctx.strokeStyle = 'rgba(47,83,198,.5)'; ctx.lineWidth = .9;
        ctx.beginPath();
        for (let yy = -hh + 4; yy < hh - 1; yy += 5) { ctx.moveTo(-hw + 3, yy); ctx.lineTo(hw - 3, yy); }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(224,83,59,.6)'; ctx.beginPath(); ctx.moveTo(-hw + 7, -hh); ctx.lineTo(-hw + 7, hh); ctx.stroke();
      } else if (p.type === 2) { ctx.beginPath(); ctx.moveTo(0, -p.h / 2); ctx.lineTo(p.w / 2, p.h / 2); ctx.lineTo(-p.w / 2, p.h / 2); ctx.closePath(); ctx.fill(); }
      else if (p.type === 3) { ctx.beginPath(); ctx.arc(0, 0, p.w * .42, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-p.w * .12, -p.w * .12, p.w * .12, 0, 6.283); ctx.fill(); }
      else { ctx.globalAlpha = .7; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      ctx.restore();
    }
  }

  let raf = 0, last = 0, inView = true, ambientT = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
    if (now - ambientT > 900 && P.filter(p => !p.rest).length < 14 && !reduce) {
      ambientT = now; P.push(make(rnd(0, W), -20, rnd(-20, 20), rnd(20, 60))); trim();
    }
    ptr.vx *= .86; ptr.vy *= .86;
    step(dt, now); draw();
    if (inView && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!reduce && !raf && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(es => { inView = es[0].isIntersecting; wake(); }).observe(pin);

  /* pointer */
  pin.addEventListener('pointermove', e => {
    const b = pin.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, now = performance.now();
    const dt = Math.max(8, now - ptr.t) / 1000;
    if (ptr.in) { ptr.vx = ptr.vx * .5 + ((x - ptr.x) / dt) * .5; ptr.vy = ptr.vy * .5 + ((y - ptr.y) / dt) * .5; }
    ptr.x = x; ptr.y = y; ptr.t = now; ptr.in = true;
    wake();
  }, { passive: true });
  pin.addEventListener('pointerleave', () => { ptr.in = false; });

  /* cubby interaction */
  const memo = (c, text) => {
    const p = centerOf(c.el), m = document.createElement('span');
    m.className = 'memo'; m.textContent = text;
    const x = clamp(p.x, 90, W - 90);
    m.style.left = x + 'px'; m.style.top = (p.top + 6) + 'px'; m.style.setProperty('--r', rnd(-5, 5).toFixed(1) + 'deg');
    pin.appendChild(m);
    setTimeout(() => m.remove(), reduce ? 2000 : 2700);
  };
  cubbies.forEach(c => {
    if (fine) {
      c.el.addEventListener('pointerenter', () => c.el.classList.add('peek'));
      c.el.addEventListener('pointerleave', () => c.el.classList.remove('peek'));
    }
    if (c.k.kimi) { c.el.addEventListener('click', () => { const p = centerOf(c.el); puff(p.x, p.y, 26, 1); }); return; }
    c.btn.addEventListener('click', () => {
      const open = !c.open;
      setOpen(c, open, true);
      if (open) memo(c, c.k.say);
    });
  });

  /* slider */
  let scrollP = 0;
  range.addEventListener('input', () => {
    const t = +range.value;
    if (scrollP < .03) base = t;
    setTime(t, true);
  });

  /* scroll → 放課後がすぎていく */
  let lastY = scrollY, ticking = false;
  const toneSecs = [...document.querySelectorAll('[data-tone]')];
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    const solid = y > fv.offsetHeight - innerHeight - 10;
    hd.classList.toggle('is-solid', solid);
    let tone = 'day';
    if (solid) for (const s of toneSecs) { if (s.getBoundingClientRect().top <= 70) tone = s.dataset.tone; else break; }
    if (tone !== hd.dataset.tone) hd.dataset.tone = tone;
    const span = Math.max(1, fv.offsetHeight - innerHeight);
    scrollP = clamp(y / span);
    pin.style.setProperty('--dusk', (scrollP * .95).toFixed(3));
    if (opened) {
      const t = scrollP < .03 ? base : base + (1140 - base) * Math.pow((scrollP - .03) / .97, 1.15);
      if (Math.abs(t - curT) > .5) setTime(t, true);
    }
    const dy = y - lastY; lastY = y;
    if (y < span + innerHeight && !reduce) { scrollWind = clamp(scrollWind + dy * 9, -900, 900); wake(); }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* opener */
  let opened = false;
  const start = () => {
    resize();
    if (reduce) {
      document.body.classList.add('is-ready');
      opened = true; setTime(base, false);
      for (let i = 0; i < Math.min(50, MAX); i++) { const p = make(rnd(10, W - 10), floorY - 2, 0, 0); p.rest = true; p.f = 0; P.push(p); }
      draw();
      onScroll();
      return;
    }
    setTime(850, false);
    document.body.classList.add('is-ready');
    const t0 = performance.now() + 250, dur = 2500;
    for (let i = 0; i < 18; i++) P.push(make(rnd(0, W), rnd(-H * .6, -20), rnd(-30, 30), rnd(10, 60)));
    wake();
    const run = now => {
      const k = clamp((now - t0) / dur), e = 1 - Math.pow(1 - k, 2.2);
      if (now >= t0) setTime(850 + (base - 850) * e, true);
      if (k < 1) requestAnimationFrame(run);
      else { opened = true; setTime(base, false); onScroll(); }
    };
    requestAnimationFrame(run);
  };
  let rT = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      const old = floorY; resize();
      P.forEach(p => { if (p.rest) p.y += floorY - old; if (p.x > W) p.x = W - 6; });
      if (reduce) draw();
      if (innerWidth !== lastW) { lastW = innerWidth; }
    }, 150);
  });
  start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const o = floorY; resize(); P.forEach(p => { if (p.rest) p.y += floorY - o; }); });

  /* ================= 一日の流れ タブ ================= */
  const tabs = $$('.day-tabs [role=tab]');
  const selectTab = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      selectTab(n); n.focus();
    });
  });
  if (live) {
    const rows = $$('#tt-w tbody tr');
    let hit = null;
    rows.forEach(r => { const [h, m] = r.querySelector('th').textContent.split(':').map(Number); if (h * 60 + m <= nowM) hit = r; });
    if (hit) { hit.classList.add('now'); hit.querySelector('th').insertAdjacentHTML('beforeend', '<small class="sr-only">（いまごろ）</small>'); }
  }

  /* ================= 写真・紙のあらわれ ================= */
  const rv = $$('.photo, .pin, .pin-note, .notebook, .plan, .route, .week, .scene, .cutout');
  if ('IntersectionObserver' in window && !reduce) {
    rv.forEach(el => el.classList.add('rv'));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* ================= 料金シミュレーター ================= */
  const calc = $('#calc'), extN = $('#extN'), total = $('#calcTotal');
  let ext = 0;
  const yen = n => n.toLocaleString('ja-JP');
  const recalc = () => {
    const course = +calc.querySelector('input[name=course]:checked').value;
    const sib = calc.sib.checked ? .9 : 1;
    const sum = Math.round(course * sib) + ext * 600 + (calc.car.checked ? 3000 : 0);
    extN.textContent = ext; total.textContent = yen(sum);
  };
  calc.addEventListener('change', recalc);
  $$('[data-step]', calc).forEach(b => b.addEventListener('click', () => { ext = clamp(ext + +b.dataset.step, 0, 20); recalc(); }));
  recalc();

  /* ================= 見学フォーム（デモ） ================= */
  const form = $('#visitForm'), msg = $('#formMsg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fName = form.elements['name'], fMail = form.elements['mail'];
    const bad = [fName, fMail].filter(f => !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)));
    [fName, fMail].forEach(f => f.setAttribute('aria-invalid', bad.includes(f)));
    if (bad.length) { msg.className = 'form-msg err'; msg.textContent = 'お名前と、メールアドレスを確認してください。'; bad[0].focus(); return; }
    msg.className = 'form-msg';
    msg.textContent = 'ありがとうございます。これはデザインサンプルのため、実際には送信していません。（本来は2営業日以内に、スタッフからご連絡します）';
    form.reset();
  });
})();
