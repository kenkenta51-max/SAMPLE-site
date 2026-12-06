(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  requestAnimationFrame(() => document.body.classList.add('ready'));

  /* ---------- header + mobile CTA ---------- */
  const hd = $('#hd'), mcta = $('#mcta'), fv = $('#top'), entry = $('#entry');
  const onScroll = () => {
    hd.classList.toggle('on', scrollY > 20);
    const past = scrollY > fv.offsetHeight * .7;
    const r = entry.getBoundingClientRect();
    mcta.classList.toggle('on', past && r.top > innerHeight * .6);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- shift key: 知ってる → 使える ---------- */
  const swap = $('#swap'), key = $('#shiftKey');
  function press(k) { k.classList.add('down', 'ping'); setTimeout(() => k.classList.remove('down'), 160); setTimeout(() => k.classList.remove('ping'), 700); }
  function toggleSwap(on) { swap.classList.toggle('on', on ?? !swap.classList.contains('on')); }
  key.addEventListener('click', () => { press(key); toggleSwap(); });
  if (RM) toggleSwap(true); else setTimeout(() => { press(key); toggleSwap(true); }, 1500);
  addEventListener('keydown', e => {
    if (e.key !== 'Shift' || e.repeat) return;
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if (fv.getBoundingClientRect().bottom > 0) { press(key); toggleSwap(); }
    const d = $('#day'); const r = d.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) setDay(d.dataset.state !== 'after', true);
  });

  /* ---------- FV demo: prompt → streamed answer ---------- */
  const TASKS = [
    { tag: '提案資料', q: '来週の提案資料の骨子をつくって。相手は物流会社の課長、テーマは配送コストの削減。', a: ['現状の配送コストと課題の整理', '削減の打ち手を3案で比較', '効果の試算と導入スケジュール', '次回までに確認したいこと'], was: '60分', now: '8分' },
    { tag: 'メール', q: '納期が2日遅れることを、取引先に丁寧に伝えるメールの下書きをお願い。', a: ['件名：納品日変更のお詫びとご相談', 'お詫びと、遅れる理由を簡潔に', '新しい納品日と代わりの対応案', '今後の再発防止について'], was: '15分', now: '3分' },
    { tag: 'リサーチ', q: '中小企業の生成AI導入の動向を、出典つきで5行にまとめて。', a: ['導入が進む業務の傾向', 'よく挙がる導入の壁', '成果が出ている使い方', '出典と確認日のリスト'], was: '半日', now: '30分' },
  ];
  const qEl = $('#demoQ'), aEl = $('#demoA'), list = $('#demoList'), tag = $('#demoTag'), was = $('#demoWas'), now = $('#demoNow');
  async function runDemo() {
    let i = 0;
    await sleep(1900);
    for (;;) {
      const t = TASKS[i % TASKS.length];
      tag.textContent = t.tag; was.textContent = t.was; now.textContent = '—'; list.innerHTML = ''; qEl.textContent = '';
      for (const ch of t.q) { qEl.textContent += ch; await sleep(38); }
      aEl.classList.add('thinking'); await sleep(900); aEl.classList.remove('thinking');
      for (const line of t.a) { const li = document.createElement('li'); li.textContent = line; list.appendChild(li); await sleep(380); }
      now.textContent = t.now; now.classList.remove('pop'); void now.offsetWidth; now.classList.add('pop');
      await sleep(4200); i++;
    }
  }
  if (RM) { const t = TASKS[0]; qEl.textContent = t.q; t.a.forEach(l => { const li = document.createElement('li'); li.textContent = l; list.appendChild(li); }); }
  else runDemo();

  /* ---------- reveal + counters ---------- */
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = +el.dataset.count, comma = el.hasAttribute('data-comma');
    if (RM) return;
    const t0 = performance.now();
    const step = n => { const k = clamp((n - t0) / 1600); const v = Math.round(to * ease(k)); el.textContent = comma ? v.toLocaleString('ja-JP') : v; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.rv,.statement,.loop,.doc,.trust').forEach(el => io.observe(el));

  /* ---------- worry chat ---------- */
  const chat = $('#chat');
  new IntersectionObserver(async (es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect();
    const items = $$('.chat-list li', chat), typing = $('.chat-typing', chat);
    if (RM) { items.forEach(li => li.classList.add('on')); return; }
    for (const li of items) { typing.classList.add('on'); await sleep(520); typing.classList.remove('on'); li.classList.add('on'); await sleep(260); }
  }, { threshold: .3 }).observe(chat);

  /* ---------- day timeline (shift toggle) ---------- */
  const day = $('#day'), dayKey = $('#dayKey');
  let dayTouched = false;
  function setDay(after, byUser) {
    if (byUser) dayTouched = true;
    day.dataset.state = after ? 'after' : 'before';
    dayKey.setAttribute('aria-pressed', after);
    press(dayKey);
  }
  dayKey.addEventListener('click', () => setDay(day.dataset.state !== 'after', true));
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect();
    if (RM) { setDay(true); return; }
    setTimeout(() => { if (!dayTouched) setDay(true); }, 1400);
  }, { threshold: .55 }).observe(day);

  /* ---------- deliverables: pinned horizontal scroll (PC) ---------- */
  const can = $('#can'), docs = $('#docs');
  let canOn = false;
  function setupCan() {
    canOn = innerWidth > 960 && !RM;
    can.classList.toggle('pin', canOn);
    if (!canOn) { docs.style.removeProperty('--tx'); can.style.removeProperty('--canH'); return; }
    const dist = Math.max(0, docs.scrollWidth - innerWidth);
    can.style.setProperty('--canH', (innerHeight + dist) + 'px');
    can.dataset.dist = dist;
    scrollCan();
  }
  function scrollCan() {
    if (!canOn) return;
    const r = can.getBoundingClientRect(), dist = +can.dataset.dist;
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    docs.style.setProperty('--tx', (-dist * p).toFixed(1) + 'px');
  }
  addEventListener('scroll', scrollCan, { passive: true });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(setupCan, 150); });
  addEventListener('load', setupCan); setupCan();
  // reveal docs when they enter horizontally
  const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: .4 });
  $$('.doc').forEach(d => dio.observe(d));

  /* ---------- roadmap progress ---------- */
  const road = $('#road'), fill = $('#roadFill'), steps = $$('.steps li'), phases = $$('#phases li');
  function scrollRoad() {
    const r = road.getBoundingClientRect(), mid = innerHeight * .55;
    const p = clamp((mid - r.top) / r.height);
    fill.style.setProperty('--p', (p * 100).toFixed(1) + '%');
    let ph = 1;
    steps.forEach(li => { const on = li.getBoundingClientRect().top < mid; li.classList.toggle('on', on); if (on) ph = +li.dataset.ph; });
    phases.forEach(x => x.classList.toggle('on', +x.dataset.ph === ph));
  }
  addEventListener('scroll', scrollRoad, { passive: true }); scrollRoad();

  /* ---------- flow steps ---------- */
  const fl = $('#fl');
  new IntersectionObserver(async (es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect();
    for (const li of $$('li', fl)) { li.classList.add('on'); if (!RM) await sleep(380); }
  }, { threshold: .4 }).observe(fl);

  /* ---------- entry swap ---------- */
  const swap2 = $('#swap2');
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); setTimeout(() => swap2.classList.add('on'), RM ? 0 : 700); }, { threshold: .6 }).observe(swap2);

  /* ---------- form (demo) ---------- */
  const fDate = $('#fDate');
  (() => { const d = new Date(); let n = 0; while (n < 6) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w === 2 || w === 4 || w === 6) { const o = document.createElement('option'); const t = w === 6 ? '10:00' : '20:00'; o.value = `${d.getMonth() + 1}/${d.getDate()} ${t}`; o.textContent = `${d.getMonth() + 1}月${d.getDate()}日（${'日月火水木金土'[w]}）${t}〜`; fDate.appendChild(o); n++; } } })();
  const form = $('#form'), done = $('#formDone');
  const rules = {
    fName: v => v.trim() ? '' : 'お名前を入力してください。',
    fMail: v => !v.trim() ? 'メールアドレスを入力してください。' : (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形式をご確認ください。'),
    fDate: v => v ? '' : '希望の日時を選んでください。',
  };
  function check(id) {
    const el = $('#' + id), msg = id === 'fAgree' ? (el.checked ? '' : '個人情報の取り扱いへの同意が必要です。') : rules[id](el.value);
    el.setAttribute('aria-invalid', !!msg); $(`.err[data-for="${id}"]`).textContent = msg; return !msg;
  }
  // errors appear on blur, and clear as soon as the field is fixed (so the layout does not jump under the next click)
  ['fName', 'fMail', 'fDate'].forEach(id => {
    const el = $('#' + id);
    el.addEventListener('blur', () => { if (el.value || el.getAttribute('aria-invalid') === 'true') check(id); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(id); });
    el.addEventListener('change', () => { if (el.getAttribute('aria-invalid') === 'true') check(id); });
  });
  $('#fAgree').addEventListener('change', () => check('fAgree'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = ['fName', 'fMail', 'fDate', 'fAgree'].map(check).every(Boolean);
    if (!ok) { $('[aria-invalid="true"]', form)?.focus(); done.classList.remove('on'); return; }
    done.textContent = `${$('#fName').value.trim()} さま、${fDate.options[fDate.selectedIndex].text}の説明会で受け付けました（見本サイトのため、実際には送信されません）。`;
    done.classList.add('on');
  });

  /* ---------- legal dialogs ---------- */
  const DLG = {
    commerce: ['特定商取引法に基づく表記', '販売事業者・所在地・連絡先・支払方法・提供時期・返金条件は、正式情報の受領後に掲載します（公開前に必ず差し替え）。'],
    privacy: ['個人情報保護方針', 'ポートフォリオ用の仮表示です。公開前に正式な方針へ差し替えます。このページのフォームは、入力内容を送信・保存しません。'],
    contact: ['お問い合わせ', 'support@skillshift-ai.jp（架空のアドレスです）'],
  };
  const dlg = $('#dlg');
  $$('[data-dlg]').forEach(b => b.addEventListener('click', () => { const [t, body] = DLG[b.dataset.dlg]; $('#dlgT').textContent = t; $('#dlgB').textContent = body; dlg.showModal(); }));
  $('#dlgX').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();


/* v2: parallax for ⇧ graphics */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = [...document.querySelectorAll('[data-par]')];
  let tick = false;
  const run = () => {
    tick = false;
    const vh = innerHeight;
    els.forEach(el => {
      const host = el.closest('section') || el.parentElement;
      const r = host.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const c = r.top + r.height / 2 - vh / 2;
      el.style.setProperty('--py', (c * parseFloat(el.dataset.par)).toFixed(1) + 'px');
    });
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run); run();
  /* reveal for elements that only need an .in class */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 });
  document.querySelectorAll('.guarantee, .rs li').forEach(el => io.observe(el));
})();
