/* FLOAT WASH main.js
   1) 開幕：丸窓の中で回る泡と布きれが、無重力で漂い出てロゴを組む
   2) 操作：カーソルで泡が逃げる／丸窓をドラッグでドラムが回る
   3) スクロール：丸窓に吸い込まれ、ドラムの中のトンネルを抜けて乾燥機の光に着地
*/
(() => {
  'use strict';
  const doc = document.documentElement;
  const RM = doc.classList.contains('rm');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  /* ---------- 共通状態 ---------- */
  const state = { paused: false, visible: true, onScreen: true };
  const listeners = new Set();
  const onPauseChange = fn => listeners.add(fn);

  /* ---------- header ---------- */
  const header = $('#siteHeader');
  const setHeader = () => header.classList.toggle('solid', scrollY > innerHeight * .6 && !inJourneyChapter());
  let inJourneyChapter = () => false;

  /* ---------- pause ---------- */
  const toggle = $('#motionToggle');
  toggle.addEventListener('click', () => {
    state.paused = !state.paused;
    toggle.setAttribute('aria-pressed', String(state.paused));
    toggle.setAttribute('aria-label', state.paused ? 'アニメーションを再開' : 'アニメーションを一時停止');
    doc.classList.toggle('paused', state.paused);
    listeners.forEach(fn => fn(state.paused));
  });
  document.addEventListener('visibilitychange', () => { state.visible = !document.hidden; listeners.forEach(fn => fn(state.paused)); });

  /* =========================================================
     JOURNEY
     ========================================================= */
  const journey = $('#journey');
  const pin = $('.j-pin', journey);
  const street = $('.j-street', journey);
  const porthole = $('#porthole');
  const glassImg = $('.ph-glass img', porthole);
  const openSign = $('.open-sign');
  const tunnel = $('#tunnel'), tunnelImg = $('img', tunnel);
  const land = $('#land'), landImg = $('img', land);
  const hero = $('#hero');
  const chA = $('#chapterA'), chB = $('#chapterB');
  const hudPct = $('#hudPct'), hudBar = $('#hudBar'), hudStep = $('#hudStep');
  const canvas = $('#fx');
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, DPR = 1, jTop = 0, jLen = 1, mobile = false;
  let base = { x: 0, y: 0, d: 400 };           // 丸窓の基準位置（中心・直径）
  const ph = { x: 0, y: 0, r: 200, s: 1 };     // 今フレームの丸窓（canvasと共有＝位置ずれしない）
  const GLASS = .79;                            // 外径に対するガラス部分の比率
  let P = 0;                                    // journey progress 0..1

  function layout() {
    W = pin.clientWidth; H = pin.clientHeight;
    mobile = W <= 640;
    DPR = W > 2200 ? .5 : W > 2000 ? .6 : W > 1600 ? .85 : Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (mobile) base = { d: Math.min(W * .62, H * .33), x: W * .45, y: H * .26 };
    else if (W <= 1100 && H > W) base = { d: Math.min(W * .56, H * .36), x: W * .64, y: H * .3 };
    else if (W <= 1100) base = { d: Math.min(H * .5, W * .4), x: W * .76, y: H * .52 };
    else base = { d: Math.min(H * .68, W * .38), x: W * .735, y: H * .53 };
    porthole.style.setProperty('--pd', base.d + 'px');
    jTop = journey.offsetTop; jLen = Math.max(1, journey.offsetHeight - H);
    half = W * H > 3e6 ? 3 : W * H > 1.8e6 ? 2 : 0;
    buildTargets();
  }

  /* ---------- 進行度に応じたシーン ---------- */
  // 値が変わったときだけ style を書く（毎フレームの再計算を避ける）
  const S = (el, k, v) => { const c = el.__fw || (el.__fw = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
  const show = (el, o) => { o = Math.round(o * 1000) / 1000; S(el, 'opacity', String(o)); S(el, 'visibility', o < .01 ? 'hidden' : 'visible'); };
  const steps = [[.04, '投入前'], [.3, '給水'], [.56, '洗い'], [.68, 'すすぎ・脱水'], [.9, '乾燥'], [1.01, '取り出し']];
  let lastStep = '';
  inJourneyChapter = () => P > .02 && P < .999 && scrollY < jTop + jLen;

  function applyScene(p, openT) {
    const a = easeInOut(smooth(.02, .36, p));
    const sEnd = Math.hypot(W / 2, H / 2) * 1.06 / (base.d / 2 * GLASS);
    ph.s = lerp(1, sEnd, a * a);
    ph.x = lerp(base.x, W / 2, a);
    ph.y = lerp(base.y, H / 2, a);
    ph.r = base.d / 2 * ph.s;
    // 開幕中の丸窓の入場
    const inT = RM ? 1 : easeOut(clamp(openT / .9, 0, 1));
    const sc = ph.s * lerp(.82, 1, inT);
    S(porthole, 'transform', `translate3d(${(ph.x - base.d / 2).toFixed(1)}px,${(ph.y - base.d / 2).toFixed(1)}px,0) scale(${sc.toFixed(4)})`);
    const tunO = smooth(.3, .4, p);
    porthole.classList.toggle('big', sc > 1.6);
    S(porthole, 'opacity', String(Math.round(inT * (tunO >= 1 ? 0 : 1) * 1000) / 1000));
    S(porthole, 'visibility', tunO >= 1 ? 'hidden' : 'visible');

    // 街の写真：開幕の蛍光灯のちらつき → 吸い込みで遠ざかる
    if (!RM) {
      let o = 1;
      if (openT < 1.6) o = flicker(openT);
      o *= 1 - smooth(.17, .29, p);
      show(street, o);
      S(street, 'transform', `scale(${(1 + a * .25).toFixed(4)})`);
      const heroO = 1 - smooth(.01, .1, p);
      show(hero, heroO);
      S(hero, 'translate', `${(-80 * smooth(.01, .12, p)).toFixed(1)}px 0`);
      S(openSign, 'visibility', heroO < .01 ? 'hidden' : '');
    }
    // トンネル（ドラムの内側）
    // 着地：丸窓の形に乾燥機の光がひらく（前の場面は完全に消してから次へ）
    const landK = smooth(.64, .75, p);
    const landO = landK > 0 ? 1 : 0;
    show(tunnel, tunO * (landK >= 1 ? 0 : 1));
    S(land, 'clipPath', landK >= 1 ? 'none' : `circle(${(landK * Math.hypot(W, H) * .56).toFixed(1)}px at 50% 50%)`);
    if (tunO > 0) S(tunnelImg, 'transform', `scale(${(1.22 + smooth(.3, .76, p) * .36).toFixed(4)}) rotate(${((p - .3) * 22).toFixed(2)}deg)`);
    // 着地（乾燥機の光）
    show(land, landO);
    if (landO) S(landImg, 'transform', `scale(${(1.18 - smooth(.66, .95, p) * .18).toFixed(4)})`);
    // 章
    const aO = smooth(.4, .46, p) * (1 - smooth(.58, .63, p));
    show(chA, aO);
    if (aO > 0) S(chA, 'transform', `translate(-50%,-50%) scale(${lerp(.92, 1.06, smooth(.4, .63, p)).toFixed(4)})`);
    chA.classList.toggle('on', aO > .5);
    const bO = smooth(.76, .84, p);
    show(chB, bO);
    S(chB, 'translate', `0 ${lerp(30, 0, bO).toFixed(1)}px`);
    chB.classList.toggle('on', bO > .5);
    if (chB.inert !== (bO < .5)) { chB.setAttribute('aria-hidden', String(bO < .5)); chB.inert = bO < .5; }
    // HUD
    const min = Math.round(p * 60);
    const mt = String(min).padStart(2, '0'); if (hudPct.textContent !== mt) hudPct.textContent = mt;
    S(hudBar, 'transform', `scaleX(${p.toFixed(4)})`);
    const st = steps.find(s => p < s[0])[1];
    if (st !== lastStep) { hudStep.textContent = st; lastStep = st; }
  }
  // 蛍光灯が点くときのちらつき
  const FL = [[0, 0], [.18, 0], [.24, .55], [.3, .08], [.42, .75], [.5, .25], [.62, .9], [.7, .55], [.95, 1]];
  function flicker(t) {
    for (let i = 1; i < FL.length; i++) if (t < FL[i][0]) { const [t0, v0] = FL[i - 1], [t1, v1] = FL[i]; return t1 - t0 < .07 ? v1 : lerp(v0, v1, (t - t0) / (t1 - t0)); }
    return 1;
  }

  /* ---------- 粒子 ---------- */
  const CLOTH = ['#e9eef1', '#c9d2d8', '#8c99a3', '#2d4a6b', '#b8434f', '#c9a24a', '#f4f6f7'];
  let parts = [], targets = [], streaks = [], motes = [];
  let N = 300;
  const bubbleSprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(26, 24, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.25, 'rgba(225,246,255,.35)');
    gr.addColorStop(.8, 'rgba(160,220,245,.12)'); gr.addColorStop(.93, 'rgba(220,245,255,.75)'); gr.addColorStop(1, 'rgba(220,245,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill();
    return c;
  })();

  function makeParticles() {
    N = Math.round(clamp(W * H / 1700, 260, W > 2200 ? 480 : W > 1800 ? 620 : 820));
    parts = [];
    for (let i = 0; i < N; i++) {
      const cloth = Math.random() < .42;
      parts.push({
        cloth, col: CLOTH[(Math.random() * CLOTH.length) | 0],
        ang: Math.random() * Math.PI * 2, rad: Math.sqrt(Math.random()) * .92,   // 丸窓の中の極座標（半径比）
        w: cloth ? 3 + Math.random() * 6 : 1.2 + Math.random() * 3.2,
        h: 2 + Math.random() * 3, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 4,
        x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, delay: 0, mode: 0, alpha: 1,
        bend: (Math.random() - .5) * 1.6, wob: Math.random() * 6.28, keep: !cloth && Math.random() < .5
      });
    }
    streaks = [];
    const S = Math.round(clamp(W * H / 9000, 90, 220));
    for (let i = 0; i < S; i++) streaks.push(newStreak(true));
    motes = [];
    for (let i = 0; i < 70; i++) motes.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, v: .01 + Math.random() * .03, ph: Math.random() * 6.28 });
  }
  function newStreak(init) { return { a: Math.random() * Math.PI * 2, z: init ? Math.random() : 1, sp: .25 + Math.random() * .6, w: .6 + Math.random() * 1.6 }; }

  // ロゴの文字を点に分解して、粒子の行き先にする
  function buildTargets() {
    const logo = $('#heroLogo');
    const r = logo.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    const cs = getComputedStyle(logo);
    const fs = parseFloat(cs.fontSize);
    const ow = Math.ceil(r.width + fs * .2), oh = Math.ceil(r.height);
    if (!ow || !oh) { targets = []; return; }
    const oc = document.createElement('canvas'); oc.width = ow; oc.height = oh;
    const o = oc.getContext('2d', { willReadFrequently: true });
    o.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing;
    const m = o.measureText('FLOAT WASH');
    const asc = m.fontBoundingBoxAscent || fs * .8, desc = m.fontBoundingBoxDescent || fs * .2;
    o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
    o.fillText('FLOAT WASH', 0, (oh - (asc + desc)) / 2 + asc);
    const data = o.getImageData(0, 0, ow, oh).data;
    const gap = Math.max(3, Math.round(fs / 15));
    const pts = [];
    for (let y = 0; y < oh; y += gap) for (let x = 0; x < ow; x += gap) if (data[(y * ow + x) * 4 + 3] > 140) pts.push({ x: x + r.left - pr.left - (parseFloat(hero.style.translate) || 0), y: y + r.top - pr.top });
    // 粒子数に合わせて間引く
    targets = [];
    const step = pts.length / Math.min(pts.length, N);
    for (let i = 0; i < pts.length && targets.length < N; i += step) targets.push(pts[Math.floor(i)]);
  }

  /* ---------- 操作：ポインタとドラム ---------- */
  const ptr = { x: -9999, y: -9999, active: false };
  const drum = { ang: 0, w: .35, drag: false, lastA: 0, lastT: 0 };
  pin.addEventListener('pointermove', e => {
    const b = pin.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.active = true;
    if (drum.drag) {
      const a = Math.atan2(ptr.y - ph.y, ptr.x - ph.x);
      let d = a - drum.lastA; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      const now = performance.now(), dt = Math.max(8, now - drum.lastT) / 1000;
      drum.ang += d; drum.w = lerp(drum.w, clamp(d / dt, -14, 14), .5);
      drum.lastA = a; drum.lastT = now;
    }
  }, { passive: true });
  pin.addEventListener('pointerleave', () => { ptr.active = false; ptr.x = ptr.y = -9999; });
  porthole.addEventListener('pointerdown', e => {
    if (P > .05) return;
    drum.drag = true; porthole.classList.add('dragging');
    porthole.setPointerCapture(e.pointerId);
    const b = pin.getBoundingClientRect();
    drum.lastA = Math.atan2(e.clientY - b.top - ph.y, e.clientX - b.left - ph.x); drum.lastT = performance.now();
  });
  const endDrag = () => {
    if (!drum.drag) return;
    drum.drag = false; porthole.classList.remove('dragging');
    if (Math.abs(drum.w) < 2.5) drum.w += 6 * (drum.w < 0 ? -1 : 1); // クリックだけでも勢いよく回る
    splash(Math.abs(drum.w));
    wake();
  };
  porthole.addEventListener('pointerup', endDrag);
  porthole.addEventListener('pointercancel', endDrag);
  porthole.addEventListener('pointermove', e => {
    if (!drum.drag) return;
    const b = pin.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top;
  }, { passive: true });
  // 回転が速いと、丸窓のふちから泡が飛び出す
  function splash(power) {
    let n = Math.min(70, Math.round(power * 6));
    for (const q of parts) {
      if (!n) break;
      if (q.mode === 3 && !q.cloth && Math.random() < .5) {
        const a = Math.random() * Math.PI * 2, rr = ph.r * GLASS * .95;
        q.x = ph.x + Math.cos(a) * rr; q.y = ph.y + Math.sin(a) * rr;
        const tan = a + Math.PI / 2 * Math.sign(drum.w || 1);
        const sp = 60 + power * 28 * Math.random();
        q.vx = Math.cos(tan) * sp + Math.cos(a) * 60; q.vy = Math.sin(tan) * sp + Math.sin(a) * 60;
        q.alpha = 1; n--;
      }
    }
  }

  /* ---------- 描画ループ ---------- */
  let startAt = 0, started = false, raf = 0, t0 = 0, lastNow = 0, openT = 0, opened = RM, stage = 0, fontReady = false, scrollVel = 0, lastP = 0;
  // 大きな画面や重い端末では、描画を間引いて（1920級は1/2、2560級は1/3）ページ全体の滑らかさを保つ
  let half = 0, fc = 0, slow = 0, probe = 0;
  function frame(now) {
    raf = 0;
    if (half && (fc++ % half)) { loop(); return; }
    const raw = (now - (lastNow || now)) / 1000;
    if (!half && raw > 0) { probe++; if (raw > .028) slow++; if (probe >= 90) { half = slow > 45 ? 2 : 0; probe = slow = 0; } }
    const dt = Math.min(.05, raw); lastNow = now;
    if (!t0) t0 = now;
    if (!opened && started) openT = (now - startAt) / 1000;
    const sy = scrollY;
    P = clamp((sy - jTop) / jLen, 0, 1);
    scrollVel = lerp(scrollVel, (P - lastP) / Math.max(dt, .001), .15); lastP = P;
    // ドラムの回転（慣性で基本速度へ戻る）
    if (!drum.drag) drum.w = lerp(drum.w, .35 + P * 3, 1 - Math.pow(.25, dt));
    drum.ang += drum.w * dt;
    if (P < .41) glassImg.style.transform = `rotate(${(drum.ang % 6.2832).toFixed(4)}rad)`;
    applyScene(P, opened ? 9 : openT);
    openingStages();
    draw(dt);
    setHeader();
    loop();
  }
  function finishOpening() {
    opened = true; started = true; fontReady = true; openT = 9; stage = 3;
    doc.classList.add('stage-logo', 'stage-copy', 'stage-rest');
    parts.forEach(q => { if (q.mode < 2) { q.mode = q.keep ? 3 : 4; if (q.keep) { q.x = Math.random() * W; q.y = Math.random() * H; q.vx = q.vy = 0; } } });
  }
  function openingStages() {
    if (opened) return;
    if (P > .015) { finishOpening(); return; }
    if (stage < 1 && openT > 2.25 && fontReady) { doc.classList.add('stage-logo'); stage = 1; }
    if (stage < 2 && openT > 2.7 && fontReady) { doc.classList.add('stage-copy'); stage = 2; }
    if (stage < 3 && openT > 3.3 && fontReady) { doc.classList.add('stage-rest'); stage = 3; opened = true; }
  }
  // 開幕のロゴ集合までの時刻（フォント待ちで伸びる）
  let flyStart = 1;

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    const t = openT;
    const gr = ph.r * GLASS;                       // ガラスの半径（今フレーム）
    const zoomA = smooth(.02, .36, P);
    const tunnelA = smooth(.28, .4, P) * (1 - smooth(.62, .7, P));
    const landA = smooth(.68, .8, P);

    // --- 布きれと泡 ---
    if (zoomA < .999) {
      const fade = (1 - smooth(.12, .3, P)) * (started ? clamp(openT / .5, 0, 1) : 0);
      for (let i = 0; i < parts.length; i++) {
        const q = parts[i];
        if (q.mode === 0) {                         // 丸窓の中で渦を巻く
          q.ang += (1.6 + (1 - q.rad) * 2.4) * dt * Math.sign(drum.w || 1) * clamp(Math.abs(drum.w) / .35, 1, 4);
          q.x = ph.x + Math.cos(q.ang) * q.rad * gr; q.y = ph.y + Math.sin(q.ang) * q.rad * gr * .96;
          if (fontReady && t > flyStart && targets.length) {
            const tg = targets[i % targets.length];
            q.mode = 1; q.sx = q.x; q.sy = q.y; q.tx = tg.x; q.ty = tg.y;
            q.delay = flyStart + (i / parts.length) * .55 + Math.random() * .2; q.ft = 0;
            if (i >= targets.length * 1.6) { q.mode = 2; q.vx = (Math.random() - .5) * 90; q.vy = -20 - Math.random() * 60; }
          }
        } else if (q.mode === 1) {                  // 無重力で漂いながらロゴへ
          if (t < q.delay) { q.ang += 2.2 * dt; q.x = ph.x + Math.cos(q.ang) * q.rad * gr; q.y = ph.y + Math.sin(q.ang) * q.rad * gr; q.sx = q.x; q.sy = q.y; }
          else {
            q.ft += dt / 1.15; const k = easeInOut(clamp(q.ft, 0, 1));
            const mx = (q.sx + q.tx) / 2 + (q.sy - q.ty) * q.bend * .35, my = (q.sy + q.ty) / 2 - Math.abs(q.sx - q.tx) * .18 * (1 + q.bend);
            q.x = (1 - k) * (1 - k) * q.sx + 2 * (1 - k) * k * mx + k * k * q.tx;
            q.y = (1 - k) * (1 - k) * q.sy + 2 * (1 - k) * k * my + k * k * q.ty;
            q.rot += q.vr * dt * (1 - k);
            if (q.ft >= 1 && t > 2.55) { q.mode = 2; q.vx = (Math.random() - .5) * 26; q.vy = -8 - Math.random() * 26; }
          }
        } else {                                    // 2:ほどけて漂う 3:常駐の泡
          q.wob += dt * 1.3;
          q.vx += Math.sin(q.wob) * 3 * dt; q.vy += (q.cloth ? 2 : -4) * dt;
          if (ptr.active) {
            const dx = q.x - ptr.x, dy = q.y - ptr.y, d2 = dx * dx + dy * dy, R = mobile ? 70 : 120;
            if (d2 < R * R && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / R) * 900 * dt; q.vx += dx / d * f; q.vy += dy / d * f; }
          }
          q.vx *= 1 - .9 * dt; q.vy *= 1 - .9 * dt;
          q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt * .3;
          if (q.mode === 2) {
            if (q.cloth || !q.keep) { q.alpha -= dt * .8; if (q.alpha <= 0) { q.mode = 4; } }
            else if (t > 3.4 || opened) q.mode = 3;
          } else if (q.mode === 3) {
            if (q.y < -20) { q.y = H + 20; q.x = Math.random() * W; q.vx = 0; q.vy = -10; }
            if (q.x < -20) q.x = W + 20; else if (q.x > W + 20) q.x = -20;
            if (q.y > H + 30) q.y = -10;
          }
        }
        if (q.mode === 4 || q.alpha <= 0) continue;
        // 吸い込み中は丸窓の中心に向かって拡大
        let x = q.x, y = q.y, s = 1;
        if (zoomA > 0 && q.mode >= 2) { const z = 1 + zoomA * 2.2; x = ph.x + (x - base.x) * z; y = ph.y + (y - base.y) * z; s = z; }
        const al = q.alpha * fade;
        if (al <= .01) continue;
        ctx.globalAlpha = al;
        if (q.cloth) {
          const c = Math.cos(q.rot) * DPR, sn = Math.sin(q.rot) * DPR;
          ctx.setTransform(c, sn, -sn, c, x * DPR, y * DPR); ctx.fillStyle = q.col;
          ctx.fillRect(-q.w * s / 2, -q.h * s / 2, q.w * s, q.h * s);
          ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        } else {
          const d = q.w * 2.2 * s; ctx.drawImage(bubbleSprite, x - d / 2, y - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
    }

    // --- ドラムの中のトンネル：中心＝丸窓の中心 ---
    if (tunnelA > .01) {
      const cx = ph.x, cy = ph.y, maxR = Math.hypot(W, H) * .6;
      const speed = .25 + Math.min(2.2, Math.abs(scrollVel) * 2.6);
      ctx.lineCap = 'round';
      for (const s of streaks) {
        s.z -= dt * s.sp * speed * (state.paused ? 0 : 1);
        if (s.z <= .02) Object.assign(s, newStreak(false));
        const r1 = maxR * (.06 / s.z), r0 = maxR * (.06 / Math.min(1, s.z + .03 + speed * .05));
        if (r1 > maxR * 1.3) continue;
        const ca = Math.cos(s.a), sa = Math.sin(s.a);
        const al = tunnelA * clamp((1 - s.z) * 1.2, 0, .75);
        ctx.globalAlpha = al * .45;
        ctx.strokeStyle = '#bfefff';
        ctx.lineWidth = s.w * (1.1 - s.z) * .7;
        ctx.beginPath(); ctx.moveTo(cx + ca * r0, cy + sa * r0); ctx.lineTo(cx + ca * r1, cy + sa * r1); ctx.stroke();
        ctx.globalAlpha = al;
        const d = (3 + s.w * 5) * (1.15 - s.z); ctx.drawImage(bubbleSprite, cx + ca * r1 - d / 2, cy + sa * r1 - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    }
    // --- 開いていく丸窓のふち ---
    const lk = smooth(.64, .75, P);
    if (lk > 0 && lk < 1) {
      const rr = lk * Math.hypot(W, H) * .56;
      ctx.globalAlpha = .8 * (1 - lk * .6);
      ctx.strokeStyle = '#dfe9ee'; ctx.lineWidth = 3 + lk * 14;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, rr, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = .35; ctx.strokeStyle = '#ffcf7e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, rr + 8 + lk * 10, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // --- 乾燥機の光の中を舞う糸くず ---
    if (landA > .01) {
      ctx.fillStyle = '#ffd9a0';
      for (const m of motes) {
        if (!state.paused) { m.y -= m.v * dt; m.ph += dt; if (m.y < -.02) m.y = 1.02; }
        ctx.globalAlpha = landA * (.35 + .35 * Math.sin(m.ph * 1.7));
        ctx.beginPath(); ctx.arc((m.x + Math.sin(m.ph * .6) * .01) * W * .62, m.y * H, m.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- ループの開始・停止 ---------- */
  function shouldRun() { return !state.paused && state.visible && state.onScreen && !RM; }
  function loop() { if (!raf && shouldRun()) raf = requestAnimationFrame(frame); }
  function wake() { lastNow = 0; loop(); }
  onPauseChange(() => { if (shouldRun()) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
  new IntersectionObserver(es => { state.onScreen = es[0].isIntersecting; if (state.onScreen) wake(); }, { rootMargin: '100px' }).observe(journey);
  // 一時停止中・停止中でもスクロールで場面は進める（描画は静止）
  addEventListener('scroll', () => {
    if (!raf) {
      P = clamp((scrollY - jTop) / jLen, 0, 1);
      if (!RM) { applyScene(P, 9); if (state.paused) { ctx.clearRect(0, 0, W, H); } }
      setHeader();
    }
  }, { passive: true });

  /* ---------- 自動再生（ドラムの中へ） ---------- */
  let auto = null;
  function autoplay(from) {
    cancelAuto();
    const start = from ?? scrollY, end = jTop + jLen * .9, dur = 6000; let st = 0;
    const tick = now => {
      if (!auto) return;
      if (!st) st = now;
      const k = clamp((now - st) / dur, 0, 1);
      scrollTo({ top: start + (end - start) * easeInOut(k), behavior: 'instant' });
      if (k < 1) auto = requestAnimationFrame(tick); else auto = null;
    };
    auto = requestAnimationFrame(tick);
  }
  function cancelAuto() { if (auto) cancelAnimationFrame(auto); auto = null; }
  ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, cancelAuto, { passive: true }));
  $('#playJourney').addEventListener('click', () => { if (RM) return; autoplay(); });
  $('#replayJourney').addEventListener('click', () => {
    scrollTo({ top: jTop, behavior: 'instant' });
    if (!RM) setTimeout(() => autoplay(jTop), 80);
  });

  /* ---------- 初期化 ---------- */
  function init() {
    layout(); makeParticles();
    if (RM) { doc.classList.add('stage-logo', 'stage-copy', 'stage-rest'); applyScene(P, 9); return; }
    // フォントを待ってからロゴの点を作る（最大1.4秒）
    const fontWait = Promise.race([
      document.fonts ? document.fonts.load('400 80px "Zen Dots"').then(() => document.fonts.ready) : Promise.resolve(),
      new Promise(r => setTimeout(r, 1800))
    ]);
    fontWait.then(() => { buildTargets(); fontReady = true; flyStart = Math.max(1, openT + .1); });
    // 写真とフォントがそろってから開幕を始める（最大2.6秒待つ）
    const loaded = new Promise(r => { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); setTimeout(r, 2600); });
    Promise.all([loaded, fontWait]).then(() => { started = true; startAt = performance.now(); wake(); });
    // 途中から読み込まれた場合（リロードでスクロール位置が残っている等）は開幕を省略
    if (scrollY > jTop + 40) { opened = true; started = true; openT = 9; fontReady = true; doc.classList.add('stage-logo', 'stage-copy', 'stage-rest'); parts.forEach(q => { q.mode = q.keep ? 3 : 4; q.x = Math.random() * W; q.y = Math.random() * H; }); }
    wake();
  }
  let rT = 0;
  addEventListener('resize', () => {
    clearTimeout(rT); rT = setTimeout(() => {
      const oldW = W; layout();
      if (Math.abs(oldW - W) > 80) parts.forEach(q => { if (q.mode === 3) { q.x = Math.random() * W; q.y = Math.random() * H; } });
      if (!raf) applyScene(P, 9);
    }, 120);
  });
  // ロゴ到着後に残す泡（常駐）の初期配置
  init();

  /* =========================================================
     空き状況ボード（デモ）
     ========================================================= */
  const boardBody = $('#boardBody');
  const machines = [];
  const kinds = { w8: '8kg 洗濯乾燥', w20: '20kg 大型洗濯乾燥', d14: '14kg 乾燥', sn: 'スニーカー' };
  const plan = ['w8', 'w8', 'w8', 'w8', 'w8', 'w8', 'w20', 'w20', 'd14', 'd14', 'd14', 'd14', 'sn'];
  const init8 = [[ 'wash', 23 ], [ 'free', 0 ], [ 'dry', 9 ], [ 'wash', 41 ], [ 'free', 0 ], [ 'dry', 2 ], [ 'wash', 52 ], [ 'free', 0 ], [ 'dry', 18 ], [ 'free', 0 ], [ 'dry', 27 ], [ 'free', 0 ], [ 'wash', 6 ]];
  plan.forEach((k, i) => machines.push({ no: String(i + 1).padStart(2, '0'), pet: i === 7, kind: k, st: init8[i][0], rest: init8[i][1] }));
  const label = { free: '空き', wash: '洗濯中', dry: '乾燥中', clean: '終了・取り出し待ち' };
  const full = { w8: 60, w20: 70, d14: 30, sn: 20 };
  boardBody.innerHTML = machines.map(m => `<tr><td class="no">${m.no}</td><td class="m">${kinds[m.kind]}${m.pet ? '<small class="pet">ペット用</small>' : ''}</td><td class="s"></td><td class="rest"></td></tr>`).join('');
  const rows = $$('tr', boardBody);
  function renderBoard(flipIdx) {
    let free = 0;
    machines.forEach((m, i) => {
      const r = rows[i];
      const sHTML = `<span class="st ${m.st}">${label[m.st]}</span>`;
      const rest = m.st === 'free' || m.st === 'clean' ? '—' : `${m.rest}分`;
      if (r.cells[2].innerHTML !== sHTML) { r.cells[2].innerHTML = sHTML; if (flipIdx) r.cells[2].classList.remove('flip'), void r.offsetWidth, r.cells[2].classList.add('flip'); }
      if (r.cells[3].textContent !== rest) r.cells[3].textContent = rest;
      if (m.st === 'free') free++;
    });
    $('#sumFree').textContent = free; $('#sumBusy').textContent = machines.length - free;
  }
  renderBoard(false);
  let clock = 2 * 60 + 14, boardTimer = 0;
  function boardTick() {
    clock = (clock + 1) % 1440;
    $('#boardClock').textContent = `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`;
    machines.forEach(m => {
      if (m.st === 'wash' || m.st === 'dry') { m.rest--; if (m.rest <= 0) { m.st = 'clean'; m.rest = 0; m.wait = 2; } }
      else if (m.st === 'clean') { if (--m.wait <= 0) m.st = 'free'; }
      else if (m.st === 'free' && Math.random() < .05) { m.st = m.kind === 'd14' ? 'dry' : 'wash'; m.rest = full[m.kind]; }
    });
    renderBoard(true);
  }
  const boardEl = $('#board');
  let boardOn = false;
  const boardRun = () => { clearInterval(boardTimer); if (boardOn && !state.paused && state.visible) boardTimer = setInterval(boardTick, RM ? 6000 : 2200); };
  new IntersectionObserver(es => { boardOn = es[0].isIntersecting; boardRun(); }).observe(boardEl);
  onPauseChange(boardRun);

  /* =========================================================
     機械の大きさ比べ（タブ）
     ========================================================= */
  const COURSES = {
    8: { kind: '洗濯から乾燥まで', name: '8kg洗濯乾燥機', desc: 'ひとり暮らしの1週間分、またはTシャツ約30枚。洗剤と柔軟剤は自動で入るので、手ぶらで来られます。', amount: 'Tシャツ約30枚', time: '約60分', price: '1,000円' },
    14: { kind: '乾燥だけ', name: '14kg乾燥機', desc: '家で洗った洗濯物を、ガスの熱で一気に。バスタオル15枚ほどなら30分前後でふっくら乾きます。', amount: 'バスタオル約15枚', time: '30〜40分', price: '100円／10分' },
    20: { kind: '洗濯から乾燥まで・大物', name: '20kg大型洗濯乾燥機', desc: '毛布なら2枚、シングルの敷布団なら1枚。家族4人の3日分もまとめて回せます。8号機はペット用品専用です。', amount: '毛布2枚／布団1枚', time: '約70分', price: '1,800円' }
  };
  const tabs = $$('.planet');
  const panel = $('#coursePanel');
  function selectCourse(btn, focus) {
    tabs.forEach(b => { const on = b === btn; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    const c = COURSES[btn.dataset.course];
    panel.setAttribute('aria-labelledby', btn.id);
    $('#cpKind').textContent = c.kind; $('#cpName').textContent = c.name; $('#cpDesc').textContent = c.desc;
    $('#cpAmount').textContent = c.amount; $('#cpTime').textContent = c.time; $('#cpPrice').textContent = c.price;
    if (focus) btn.focus();
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => selectCourse(b));
    b.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); selectCourse(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* =========================================================
     料金の試算（デモ）
     ========================================================= */
  const dlg = $('#simDialog');
  const yen = n => n.toLocaleString('ja-JP') + '円';
  function calc() {
    const m = $('input[name="m"]:checked', dlg).value;
    const n = +$('#simCount').value, extra = +$('#simDry').value, shoe = $('#simShoe').checked;
    let total = 0, time = 0;
    if (m === '8') { total = 1000 * n; time = 60; }
    else if (m === '20') { total = 1800 * n; time = 70; }
    else { total = 300 * n; time = 30; }
    total += extra * 100 * n; time += extra * 10;
    if (shoe) { total += 400; time = Math.max(time, 20); }
    $('#simTotal').textContent = yen(total);
    $('#simTime').textContent = `約${time}分`;
  }
  $('#simForm').addEventListener('input', calc);
  $('#simForm').addEventListener('submit', e => e.preventDefault());
  $$('[data-sim]').forEach(b => b.addEventListener('click', () => { calc(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  setHeader();
})();
