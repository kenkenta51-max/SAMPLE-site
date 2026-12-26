/* 喫茶 夜角 — main.js（外部ライブラリなし） */
(function () {
  'use strict';
  var doc = document.documentElement;
  var RM = doc.classList.contains('rm');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var yen = function (n) { return n.toLocaleString('ja-JP'); };

  /* ---------------- 開幕 ---------------- */
  var opening = $('#opening');
  function endOpening() { if (opening) opening.classList.add('is-done'); }
  if (opening && !RM) {
    var seen = false;
    try { seen = sessionStorage.getItem('yk-opened') === '1'; sessionStorage.setItem('yk-opened', '1'); } catch (e) {}
    if (seen) { opening.style.display = 'none'; }
    else {
      setTimeout(endOpening, 2700);
      opening.addEventListener('click', endOpening);
      window.addEventListener('keydown', endOpening, { once: true });
    }
  }

  /* ---------------- 営業状況 ---------------- */
  // 18:00〜25:00（翌1:00）営業、水曜定休。日付をまたいだ0時台は前日の営業として扱う
  function shopState(now) {
    var h = now.getHours(), m = now.getMinutes();
    var biz = new Date(now); if (h < 1) biz.setDate(biz.getDate() - 1);
    var holiday = biz.getDay() === 3;
    var minsNow = (h < 1 ? h + 24 : h) * 60 + m;
    var open = !holiday && minsNow >= 18 * 60 && minsNow < 25 * 60;
    var untilOpen = 18 * 60 - minsNow;
    return { open: open, holiday: holiday, untilOpen: untilOpen, untilClose: 25 * 60 - minsNow, lo: minsNow >= 24 * 60 + 30 };
  }
  function renderState() {
    var st = shopState(new Date());
    var status = $('#openStatus'), txt = $('.txt', status);
    var sign = $('#hangSign'), live = $('#infoLive');
    status.classList.toggle('is-open', st.open);
    sign.classList.toggle('is-closed', !st.open);
    $('#signJa').textContent = st.open ? '営業中' : '準備中';
    $('#signEn').textContent = st.open ? 'open' : 'closed';
    var msg;
    if (st.open) {
      txt.textContent = 'ただいま営業中　25:00まで';
      msg = st.lo ? 'ラストオーダーを過ぎました。灯りをひとつずつ落としています。' : 'いま、夜角には灯りがついています。閉店まであと' + Math.floor(st.untilClose / 60) + '時間' + (st.untilClose % 60) + '分。';
    } else if (st.holiday) {
      txt.textContent = '本日は定休日です';
      msg = '今夜はお休みをいただいています。また明日の夜に。';
    } else if (st.untilOpen > 0) {
      txt.textContent = '本日 18:00 開店';
      msg = st.untilOpen <= 120 ? '開店まで、あと' + st.untilOpen + '分。そろそろ灯りの準備をはじめます。' : '本日も18時に、灯りをともします。';
    } else {
      txt.textContent = '本日の営業は終了しました';
      msg = '本日の営業は終了しました。おやすみなさい。';
    }
    live.textContent = msg;
    sign.setAttribute('aria-label', (st.open ? '営業中' : '準備中') + 'の札（クリックで揺れます）');
  }
  renderState();
  setInterval(renderState, 30000);

  $('#hangSign').addEventListener('click', function () {
    var s = this; s.classList.remove('is-swing'); void s.offsetWidth; s.classList.add('is-swing');
    Sound.bell(0.5);
  });

  /* ---------------- 音（WebAudioで生成：レコードのノイズと和音、ドアベル） ---------------- */
  var Sound = (function () {
    var ctx = null, master = null, on = false, loopTimer = null, crackleNode = null, step = 0;
    function init() {
      if (ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      master.connect(lp); lp.connect(ctx.destination);
    }
    function crackle() {
      var len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var hiss = (Math.random() * 2 - 1) * 0.012;
        var pop = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.55 : 0;
        d[i] = hiss + pop;
      }
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .6;
      var g = ctx.createGain(); g.gain.value = .9;
      src.connect(bp); bp.connect(g); g.connect(master); src.start();
      return src;
    }
    // エレピ風の和音（Dbmaj9 → Bbm9 → Ebm9 → Ab13）
    var CHORDS = [[49, 56, 60, 63, 68], [46, 53, 56, 61, 65], [51, 58, 61, 65, 70], [44, 54, 58, 60, 65]];
    function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
    function note(freq, t, dur, vel) {
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o2.type = 'triangle';
      o.frequency.value = freq; o2.frequency.value = freq * 2.002;
      var g2 = ctx.createGain(); g2.gain.value = .12;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + .02);
      g.gain.exponentialRampToValueAtTime(vel * .35, t + .6);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.start(t); o2.start(t); o.stop(t + dur + .1); o2.stop(t + dur + .1);
    }
    function bar() {
      if (!on) return;
      var t = ctx.currentTime + .05, c = CHORDS[step % CHORDS.length];
      note(mtof(c[0] - 12), t, 3.6, .1);
      c.slice(1).forEach(function (n, i) { note(mtof(n), t + i * .045 + (step % 2 ? .3 : 0), 3.2, .045); });
      if (step % 2 === 0) note(mtof(c[4] + 12), t + 1.6, 1.4, .02);
      step++;
      loopTimer = setTimeout(bar, 3200);
    }
    function start() {
      init(); if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      on = true;
      crackleNode = crackle();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(.55, ctx.currentTime, .6);
      setTimeout(bar, 900);
    }
    function stop() {
      if (!ctx) return; on = false; clearTimeout(loopTimer);
      master.gain.setTargetAtTime(0, ctx.currentTime, .25);
      var n = crackleNode; setTimeout(function () { try { n && n.stop(); } catch (e) {} }, 1200);
    }
    function bell(vol) {
      if (!on || !ctx) return;
      var t = ctx.currentTime;
      [[1568, 0], [2093, .11], [1568, .32]].forEach(function (p) {
        [1, 2.76, 5.4].forEach(function (mul, i) {
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = p[0] * mul; o.type = 'sine';
          g.gain.setValueAtTime(0, t + p[1]);
          g.gain.linearRampToValueAtTime((vol || 1) * .06 / (i + 1), t + p[1] + .005);
          g.gain.exponentialRampToValueAtTime(.0001, t + p[1] + 1.4 / (i + 1));
          o.connect(g); g.connect(ctx.destination); o.start(t + p[1]); o.stop(t + p[1] + 1.6);
        });
      });
    }
    return { toggle: function () { on ? stop() : start(); return on; }, isOn: function () { return on; }, bell: bell };
  })();

  var soundBtn = $('#soundBtn'), turntable = $('#turntable');
  function syncSound() {
    var on = Sound.isOn();
    soundBtn.setAttribute('aria-pressed', on);
    $('.sound-label', soundBtn).textContent = on ? 'レコードを止める' : 'レコードをかける';
    turntable.classList.toggle('is-playing', on);
    $('#ttDisc').setAttribute('aria-label', on ? 'レコードを止める' : 'レコードを再生する');
    $('#ttHint').textContent = on ? '針が落ちました。もう一度押すと止まります' : '盤をクリックすると、針が落ちます（音が出ます）';
  }
  soundBtn.addEventListener('click', function () { Sound.toggle(); syncSound(); });
  $('#ttDisc').addEventListener('click', function () { Sound.toggle(); syncSound(); });

  /* ---------------- 目次 ---------------- */
  var navBtn = $('#navBtn'), nav = $('#navPanel');
  function setNav(open) {
    navBtn.setAttribute('aria-expanded', open);
    if (open) { nav.hidden = false; requestAnimationFrame(function () { nav.classList.add('is-open'); }); document.body.style.overflow = 'hidden'; }
    else { nav.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(function () { if (navBtn.getAttribute('aria-expanded') === 'false') nav.hidden = true; }, 500); }
  }
  navBtn.addEventListener('click', function () { setNav(navBtn.getAttribute('aria-expanded') !== 'true'); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (navBtn.getAttribute('aria-expanded') === 'true') { setNav(false); navBtn.focus(); }
    if (!$('#receipt').hidden) closeReceipt();
  });

  /* ---------------- カーソルの灯り ---------------- */
  var lampEl = $('#lampCursor');
  var mx = innerWidth / 2, my = innerHeight / 2, lx = mx, ly = my, pointerOK = false;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    if (!pointerOK) { pointerOK = true; doc.classList.add('has-pointer'); }
    mx = e.clientX; my = e.clientY;
  }, { passive: true });

  /* ---------------- 扉（スクロールで店内へ） ---------------- */
  var door = $('#top'), stage = $('#doorStage');
  var signBoard = $('#hangSign');
  var tallPhoto = matchMedia($('.front-photo source').media);
  function measureArch() {
    var W = stage.clientWidth, H = stage.clientHeight;
    // 元画像上のガラスの内枠と、扉にかかる札の中心。object-fit:cover の切り抜き分を引く。
    var photo = tallPhoto.matches
      ? { w:941, h:1672, left:350, top:700, right:521, bottom:1017, x:487.5, y:971.5, sign:51 }
      : { w:1672, h:941, left:729, top:280, right:935, bottom:618, x:898, y:575, sign:56 };
    var width = Math.min(W, H * 2);
    var scale = Math.max(width / photo.w, H / photo.h);
    var x = (W - photo.w * scale) / 2, y = (H - photo.h * scale) / 2;
    var frame = $('#doorFrame').style;
    frame.setProperty('--t', (y + photo.top * scale) + 'px');
    frame.setProperty('--l', (x + photo.left * scale) + 'px');
    frame.setProperty('--r', (W - x - photo.right * scale) + 'px');
    frame.setProperty('--b', (H - y - photo.bottom * scale) + 'px');
    stage.style.setProperty('--focus-x', (x + (photo.left + photo.right) * scale / 2) + 'px');
    stage.style.setProperty('--focus-y', (y + (photo.top + photo.bottom) * scale / 2) + 'px');
    stage.style.setProperty('--photo-width', width + 'px');
    stage.style.setProperty('--sign-x', (x + photo.x * scale) + 'px');
    stage.style.setProperty('--sign-y', (y + photo.y * scale) + 'px');
    stage.style.setProperty('--sign-w', Math.max(52, photo.sign * scale) + 'px');
  }
  var doorBelled = false, lastP = -1;
  function updateDoor() {
    var range = door.offsetHeight - stage.clientHeight;
    var p = RM ? 0 : clamp((scrollY - door.offsetTop) / (range || 1), 0, 1);
    var e = p < .08 ? 0 : clamp((p - .08) / .8, 0, 1);
    e = e * e * (3 - 2 * e);
    if (Math.abs(e - lastP) < .0005 && lastP >= 0) return;
    lastP = e;
    signBoard.inert = e > .235;
    stage.style.setProperty('--p', e.toFixed(4));
    if (e > .3 && !doorBelled) { doorBelled = true; Sound.bell(1); }
    if (e < .05) doorBelled = false;
  }

  /* ---------------- 毎フレーム ---------------- */
  var header = $('#siteHeader'), closingLamp = $('#closing');
  var showcase = $('#showcase');
  function frame() {
    lx = lerp(lx, mx, .14); ly = lerp(ly, my, .14);
    if (pointerOK) lampEl.style.transform = 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0)';
    requestAnimationFrame(frame);
  }
  if (!RM) requestAnimationFrame(frame);

  function onScroll() {
    updateDoor();
    header.classList.toggle('is-scrolled', scrollY > 40);
    // 閉店：いちばん下に近づくほど灯りが落ちる
    var remain = document.documentElement.scrollHeight - scrollY - innerHeight;
    var g = clamp(remain / (innerHeight * .55), 0, 1);
    closingLamp.style.setProperty('--glow', (.15 + g * .85).toFixed(3));
  }
  measureArch(); updateDoor();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measureArch(); lastP = -1; onScroll(); });
  onScroll();

  /* ---------------- 出現・章ごとの処理 ---------------- */
  $$('.chapter-mark, .intro-photo, .intro-text, .roast-lab-inner, .menu-title, .menu-card, .feat, .side-card, .sweets-lead, .record-title, .tracklist, .track-view, .matchbox, .info-title, .wall-poster').forEach(function (el) { el.classList.add('reveal'); });
  var revealIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('.reveal').forEach(function (el) { revealIO.observe(el); });

  // 壱：一行ずつ灯りがともる
  var lineIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { en.target.classList.toggle('is-lit', en.isIntersecting || en.boundingClientRect.top < 0); });
  }, { rootMargin: '0px 0px -38% 0px' });
  $$('#introLead .ln').forEach(function (el) { if (RM) el.classList.add('is-lit'); else lineIO.observe(el); });

  // 動画：画面内のときだけ再生
  var vidIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; if (!RM) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      else v.pause();
    });
  }, { rootMargin: '200px 0px' });
  $$('video[data-lazyvideo], .door-smoke').forEach(function (v) { vidIO.observe(v); });
  if (RM) $$('.door-smoke').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });

  /* ---------------- 弐：焙煎度 ---------------- */
  var ROAST = [
    { max: 25, name: '浅煎り', note: '柑橘や紅茶のような、明るい酸味。軽やかで、朝に向いた味です。', acid: 90, bitter: 20, body: 30 },
    { max: 50, name: '中煎り', note: 'ナッツとミルクチョコレート。酸味と苦味がちょうど釣り合います。', acid: 60, bitter: 45, body: 55 },
    { max: 74, name: '中深煎り', note: 'キャラメル、焼いたアーモンド。ミルクを合わせても負けない強さ。', acid: 35, bitter: 68, body: 72 },
    { max: 101, name: '深煎り　— 夜角の焙煎 —', note: 'カカオ、黒糖、焦がしたナッツ。苦味の奥に甘さが残り、プリンと合わせると驚くほど丸くなります。', acid: 12, bitter: 88, body: 92 }
  ];
  var range = $('#roastRange'), roastImg = $('#roastImg');
  function updateRoast() {
    var v = +range.value, t = v / 100, r = ROAST.filter(function (x) { return v < x.max; })[0];
    roastImg.style.filter = 'brightness(' + lerp(1.75, .72, t).toFixed(2) + ') saturate(' + lerp(.75, 1.05, t).toFixed(2) + ') sepia(' + lerp(.55, .05, t).toFixed(2) + ') contrast(' + lerp(.9, 1.15, t).toFixed(2) + ')';
    $('#roastTemp').textContent = Math.round(lerp(196, 232, t)) + '℃';
    $('#rrName').textContent = r.name; $('#rrNote').textContent = r.note;
    $('#barAcid').style.width = r.acid + '%'; $('#barBitter').style.width = r.bitter + '%'; $('#barBody').style.width = r.body + '%';
    range.setAttribute('aria-valuetext', r.name.replace(/　.*/, '') + '（' + Math.round(lerp(196, 232, t)) + '℃）');
  }
  range.addEventListener('input', updateRoast); updateRoast();

  /* ---------------- 参：一杯ができるまで ---------------- */
  var cupNum = $('#cupNum');
  var stepIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) {
      if (!en.isIntersecting) return;
      $$('.cup-step').forEach(function (s) { s.classList.toggle('is-on', s === en.target); });
      var n = en.target.getAttribute('data-step');
      if (cupNum.textContent !== n) {
        cupNum.classList.add('is-swap');
        setTimeout(function () { cupNum.textContent = n; cupNum.classList.remove('is-swap'); }, 220);
      }
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  $$('.cup-step').forEach(function (s) { stepIO.observe(s); });

  /* ---------------- 肆：お品書きと伝票 ---------------- */
  var items = {}, order = {};
  var linesEl = $('#slipLines'), totalEl = $('#slipTotal'), emptyEl = $('#slipEmpty'), payBtn = $('#slipPay');
  var slip = $('#slip'), fab = $('#slipFab');
  $$('.menu-list li').forEach(function (li) {
    var id = li.dataset.id;
    items[id] = { name: li.dataset.name, price: +li.dataset.price };
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mi-add'; b.textContent = '＋';
    b.setAttribute('aria-label', li.dataset.name + '（' + li.dataset.price + '円）を伝票に書く');
    b.addEventListener('click', function () {
      order[id] = (order[id] || 0) + 1;
      b.classList.remove('is-pop'); void b.offsetWidth; b.classList.add('is-pop');
      renderSlip(id);
    });
    li.appendChild(b);
  });
  function calc() {
    var lines = [], total = 0;
    Object.keys(order).forEach(function (id) {
      var q = order[id]; if (!q) return;
      lines.push({ id: id, name: items[id].name, q: q, sum: items[id].price * q });
      total += items[id].price * q;
    });
    var sets = Math.min(order.blend || 0, order.purin || 0);
    if (sets) { lines.push({ id: 'set', name: '夜角セット割', q: sets, sum: -50 * sets, set: true }); total -= 50 * sets; }
    return { lines: lines, total: total, count: lines.filter(function (l) { return !l.set; }).reduce(function (a, l) { return a + l.q; }, 0) };
  }
  function renderSlip(changed) {
    var c = calc();
    var prev = {}; $$('li', linesEl).forEach(function (li) { prev[li.dataset.id] = li.dataset.q; });
    linesEl.innerHTML = '';
    c.lines.forEach(function (l) {
      var li = document.createElement('li');
      li.dataset.id = l.id; li.dataset.q = l.q;
      if (l.set) li.className = 'is-set';
      if (prev[l.id] === String(l.q)) li.style.animation = 'none';
      li.innerHTML = '<span>' + l.name + (l.q > 1 ? ' <span class="q">×' + l.q + '</span>' : '') + '</span><span>' + (l.sum < 0 ? '−' + yen(-l.sum) : yen(l.sum)) + '</span>';
      if (!l.set) {
        var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕';
        x.setAttribute('aria-label', l.name + 'をひとつ消す');
        x.addEventListener('click', function () { order[l.id]--; renderSlip(); });
        li.appendChild(x);
      } else li.appendChild(document.createElement('span'));
      linesEl.appendChild(li);
    });
    totalEl.textContent = yen(c.total);
    emptyEl.hidden = c.lines.length > 0;
    payBtn.disabled = c.lines.length === 0;
    $('#fabCount').textContent = c.count; $('#fabTotal').textContent = yen(c.total);
    fab.classList.toggle('is-shown', c.count > 0 && menuVisible);
  }
  $('#slipClear').addEventListener('click', function () { order = {}; renderSlip(); });
  var menuVisible = false;
  new IntersectionObserver(function (ents) { menuVisible = ents[0].isIntersecting; renderSlip(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('#menu'));
  fab.addEventListener('click', function () {
    var open = !slip.classList.contains('is-open');
    slip.classList.toggle('is-open', open); fab.setAttribute('aria-expanded', open); fab.classList.toggle('is-close', open);
  });
  function tick() { var d = new Date(); $('#slipTime').textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  tick(); setInterval(tick, 30000);
  $('#slipNo').textContent = ('000' + (Math.floor(Math.random() * 900) + 100)).slice(-4);

  // 品名に重ねると写真が浮かぶ（マウスのみ）
  var peek = $('#menuPeek'), peekImg = $('img', peek), peekVid = $('video', peek), px = 0, py = 0, pActive = false;
  $$('.menu-list li').forEach(function (li) {
    if (!li.dataset.img && !li.dataset.video) return;
    li.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (li.dataset.video) { peek.classList.add('is-video'); if (peekVid.getAttribute('src') !== li.dataset.video) peekVid.src = li.dataset.video; if (!RM) peekVid.play().catch(function () {}); }
      else { peek.classList.remove('is-video'); peekImg.src = li.dataset.img; peekVid.pause(); }
      peek.classList.add('is-on'); pActive = true;
    });
    li.addEventListener('pointerleave', function () { peek.classList.remove('is-on'); pActive = false; peekVid.pause(); });
    li.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      var x = px + 28, y = py - 140;
      if (x + 230 > innerWidth) x = px - 250;
      peek.style.transform = 'translate3d(' + x + 'px,' + Math.max(10, y) + 'px,0) rotate(' + (((px / innerWidth) - .5) * 6).toFixed(2) + 'deg)';
    });
  });

  // お会計
  var receipt = $('#receipt'), lastFocus = null;
  payBtn.addEventListener('click', function () {
    var c = calc(); lastFocus = document.activeElement;
    $('#receiptLines').innerHTML = c.lines.map(function (l) {
      return '<li><span>' + l.name + (l.q > 1 ? ' ×' + l.q : '') + '</span><span>' + (l.sum < 0 ? '−' : '') + yen(Math.abs(l.sum)) + '円</span></li>';
    }).join('');
    $('#receiptTotal').textContent = yen(c.total) + '円';
    receipt.hidden = false; $('#receiptClose').focus();
    slip.classList.remove('is-open'); fab.classList.remove('is-close'); fab.setAttribute('aria-expanded', 'false');
  });
  function closeReceipt() { receipt.hidden = true; if (lastFocus) lastFocus.focus(); }
  $('#receiptClose').addEventListener('click', closeReceipt);
  receipt.addEventListener('click', function (e) { if (e.target === receipt) closeReceipt(); });
  receipt.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = $$('button', receipt), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $('#receiptSave').addEventListener('click', function () {
    var c = calc(), W = 600, lh = 46, H = 520 + c.lines.length * lh;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    g.fillStyle = '#faf7f0'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2a1d15'; g.textAlign = 'center';
    g.font = '800 44px "Shippori Mincho B1", serif'; g.fillText('喫 茶  夜 角', W / 2, 90);
    g.font = '24px "Klee One", serif'; g.fillStyle = '#6f5c47'; g.fillText('ごちそうさまでした。', W / 2, 136);
    var d = new Date(); g.font = '20px "Klee One", serif';
    g.fillText(d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + '  ' + $('#slipTime').textContent + '  No.' + $('#slipNo').textContent, W / 2, 172);
    g.setLineDash([6, 6]); g.strokeStyle = '#8b7562'; g.beginPath(); g.moveTo(50, 200); g.lineTo(W - 50, 200); g.stroke();
    g.textAlign = 'left'; g.fillStyle = '#2a1d15'; g.font = '28px "Klee One", serif';
    c.lines.forEach(function (l, i) {
      var y = 248 + i * lh; g.textAlign = 'left'; g.fillStyle = l.set ? '#a83a42' : '#2a1d15';
      g.fillText(l.name + (l.q > 1 ? ' ×' + l.q : ''), 60, y);
      g.textAlign = 'right'; g.fillText((l.sum < 0 ? '−' : '') + yen(Math.abs(l.sum)) + '円', W - 60, y);
    });
    var y0 = 230 + c.lines.length * lh;
    g.beginPath(); g.moveTo(50, y0); g.lineTo(W - 50, y0); g.stroke();
    g.fillStyle = '#2a1d15'; g.textAlign = 'left'; g.font = '26px "Klee One", serif'; g.fillText('合計（税込）', 60, y0 + 60);
    g.textAlign = 'right'; g.font = '500 54px "Cormorant Garamond", serif'; g.fillText(yen(c.total) + '円', W - 60, y0 + 64);
    g.textAlign = 'center'; g.font = '24px "Klee One", serif'; g.fillText('またの夜に、お待ちしております。', W / 2, y0 + 140);
    g.font = '18px "Klee One", serif'; g.fillStyle = '#8b7562'; g.fillText('※ デザインサンプルのため、実際のお店・注文ではありません', W / 2, y0 + 180);
    g.beginPath(); g.arc(W - 110, y0 + 230, 44, 0, Math.PI * 2); g.strokeStyle = 'rgba(194,31,43,.8)'; g.setLineDash([]); g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(194,31,43,.85)'; g.font = '800 40px "Shippori Mincho B1", serif'; g.fillText('済', W - 110, y0 + 244);
    var a = document.createElement('a'); a.download = 'yorukado-receipt.png'; a.href = cv.toDataURL('image/png'); a.click();
  });

  /* ---------------- 伍：甘いもの ---------------- */
  $$('[data-jiggle]').forEach(function (b) {
    b.addEventListener('click', function () { b.classList.remove('is-jiggle'); void b.offsetWidth; b.classList.add('is-jiggle'); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !b.classList.contains('is-jiggle')) b.classList.add('is-jiggle'); });
    b.addEventListener('animationend', function () { b.classList.remove('is-jiggle'); });
  });
  showcase.addEventListener('pointermove', function (e) {
    var r = showcase.getBoundingClientRect();
    showcase.style.setProperty('--sx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
  });

  /* ---------------- 陸：今夜の過ごし方 ---------------- */
  var trackView = $('#trackView'), trackImg = $('#trackImg'), trackVid = $('#trackVideo');
  $$('#tracklist button').forEach(function (b) {
    b.setAttribute('aria-pressed', b.classList.contains('is-on'));
    b.addEventListener('click', function () {
      $$('#tracklist button').forEach(function (x) { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
      $('#ttSide').textContent = b.dataset.side;
      if (b.dataset.video) {
        if (trackVid.getAttribute('src') !== b.dataset.video) trackVid.src = b.dataset.video;
        trackView.classList.add('is-video'); if (!RM) trackVid.play().catch(function () {});
      } else {
        trackView.classList.remove('is-video'); trackVid.pause();
        trackView.classList.add('is-fade');
        setTimeout(function () { trackImg.src = b.dataset.img; trackView.classList.remove('is-fade'); }, 380);
      }
    });
  });

  /* ---------------- 漆：マッチ箱 ---------------- */
  var mb = $('#matchbox'), sleeve = $('#mbSleeve');
  sleeve.addEventListener('click', function () {
    var open = !mb.classList.contains('is-open');
    mb.classList.toggle('is-open', open);
    sleeve.setAttribute('aria-expanded', open);
    $('.mb-pull', sleeve).textContent = open ? '' : '引き出す';
  });
})();
