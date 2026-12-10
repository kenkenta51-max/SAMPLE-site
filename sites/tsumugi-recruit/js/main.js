/* 税理士法人 つむぎ相続 採用サイト
   FV：一本の藍の糸が相続関係図を縫い、担当者の写真が糸に吊られて揺れる（Verlet ロープ）
   本文：同じ糸がスクロールに合わせてページを縫い進む */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AI = '#24407f', INK = '#14213d', PAPER = '#eef3f6', MUTED = '#4f5f78', SHU = '#b4432b';

  /* ---------- header ---------- */
  const hd = $('#hd'), menuBtn = $('#menuBtn');
  const onScrollHd = () => hd.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScrollHd, { passive: true }); onScrollHd();
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.sr-only').textContent = open ? 'メニューを閉じる' : 'メニューを開く';
    hd.classList.toggle('is-open', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $('#gnav').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && hd.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

  /* ======================================================================
     FV：糸の物理演算
     ====================================================================== */
  const fv = $('#fv'), cv = $('#fvCanvas'), ctx = cv.getContext('2d'), tip = $('#fvTip');
  const photos = {};
  [['S1', 'assets/img/c-miyashita.webp'], ['S2', 'assets/img/c-saeki.webp']].forEach(([k, src]) => {
    const im = new Image(); im.src = src; photos[k] = im;
  });
  const NODE_INFO = {
    F: { label: '被相続人', sub: '父', who: '佐伯（税理士補助）', text: '通帳を10年分さかのぼると、お父さまの暮らし方が見えてきます。' },
    M: { label: '配偶者', sub: '母', who: '岡部（税理士）', text: '配偶者の税額軽減を使うかどうかは、次の相続まで計算してから決めます。' },
    C1: { label: '長女', sub: '大阪在住', who: '宮下（税理士）', text: '遠くに住む方とは、オンラインで同じ表を見ながら話します。' },
    C2: { label: '長男', sub: '実家に同居', who: '北村（土地評価）', text: '実家の土地は、現地で道路の幅と段差まで測って評価します。' },
    C3: { label: '次男', sub: '会社員', who: '宮下（税理士）', text: '「自分は何もいらない」と言う方にも、選べる案を並べます。' },
    S1: { label: '宮下 千尋', sub: '税理士・主担当', who: '2021年入社', text: '三人の納得がそろうまで、分け方を並べ直します。' },
    S2: { label: '佐伯 由衣', sub: '税理士補助', who: '2024年入社', text: '主担当の糸の先で、事実を一つずつ集めています。' }
  };

  // Z：大きいモニター（1441px〜）で CSS 全体が比例拡大する倍率。キャンバスは 1440px 基準の座標で描き、Z 倍して表示する
  let W = 0, H = 0, dpr = 1, Z = 1, mobile = false, tablet = false;
  let P = [], C = [], ropes = [], nodes = {}, fibers = [], sparks = [];
  let t0 = performance.now(), started = false, running = false, inView = true, raf = 0, acc = 0, last = 0;
  let mouse = { x: -999, y: -999, px: -999, py: -999, vx: 0, vy: 0, on: false }, grab = null, hoverKey = null;
  let scrollP = 0, scrollT = 0, lay = 0;
  const STITCH_START = 120, STITCH_DUR = 2000, DROP_AT = 2350;
  let tailVX = null, gridCv = null, box = { bx: 0, by: 0, bw: 0, bh: 0 }, whipped = false, labelBoxes = [], reachT = {}, unr = 0;

  function pt(x, y, pinned) { const p = { x, y, ox: x, oy: y, hx: x, hy: y, inv: pinned ? 0 : 1, vx: 0, vy: 0 }; P.push(p); return p; }

  function build() {
    const r = cv.getBoundingClientRect();
    Z = innerWidth > 1440 ? Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1) : 1;
    W = Math.round(r.width / Z); H = Math.round(r.height / Z);
    // 画素数の上限（大きいモニターで重くしない）
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6e6 / Math.max(1, r.width * r.height)));
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr * Z, 0, 0, dpr * Z, 0, 0);
    mobile = W < 760; tablet = !mobile && W < 1180;
    P = []; C = []; ropes = []; nodes = {};
    let bx, by, bw, bh;
    if (mobile) { bx = 44; bw = W - 88; by = 128; bh = H - 128 - 52; }
    else if (tablet) { bx = W * 0.5 + 56; bw = W - bx - Math.max(64, W * 0.07); by = 178; bh = H - 178 - 120; }
    else { bx = Math.max(W * 0.5, W - 760); bw = W - bx - Math.max(48, W * 0.05); by = 178; bh = H - 178 - 120; }
    box = { bx, by, bw, bh };
    const B = (u, v) => [bx + u * bw, by + v * bh];
    const N = (k, u, v) => { const [x, y] = B(u, v); nodes[k] = pt(x, y, true); nodes[k].key = k; return nodes[k]; };
    // 相続関係図
    N('F', .16, 0); N('M', .84, 0);
    // 画面の外から入ってくる糸の端
    nodes.O = pt(mobile ? -30 : bx + .16 * bw - 270, mobile ? by + 40 : -40, true); nodes.O.key = 'O';
    const jv0 = mobile ? .26 : .3;
    const mid = N('mid', .5, 0), J = N('J', .5, jv0), L = N('L', .08, jv0), R = N('R', .92, jv0);
    const kv = mobile ? .4 : .46, jv = mobile ? .26 : .3;
    N('C1', .08, kv); N('C2', .5, kv); N('C3', .92, kv);
    // 担当者（吊られる重り）
    const rS1 = mobile ? 31 : tablet ? 46 : 60, rS2 = mobile ? 24 : tablet ? 36 : 46;
    const s1 = B(.5, mobile ? .7 : tablet ? .8 : .77), s2 = B(.5, 1.0);
    const S1 = pt(s1[0], s1[1], false); S1.key = 'S1'; S1.r = rS1; S1.inv = .12; nodes.S1 = S1;
    const S2 = pt(s2[0], s2[1] - (mobile ? 4 : 10), false); S2.key = 'S2'; S2.r = rS2; S2.inv = .2; nodes.S2 = S2;
    const order = [
      ['O', 'F', 'lead'], ['F', 'mid', 'marry'], ['mid', 'M', 'marry'], ['mid', 'J'], ['J', 'L'], ['L', 'C1'], ['J', 'C2'], ['J', 'R'], ['R', 'C3']
    ];
    let total = 0;
    order.forEach(([a, b, kind]) => {
      const A = nodes[a], Bn = nodes[b];
      const len = Math.hypot(Bn.x - A.x, Bn.y - A.y);
      const rp = makeRope(A, Bn, len, 'tree', kind); rp.bKey = b; ropes.push(rp); total += len;
    });
    let accLen = 0;
    ropes.forEach(rp => { rp.t0 = accLen / total; accLen += rp.len; rp.t1 = accLen / total; reachT[rp.bKey] = rp.t1; });
    // 吊り糸：子どもたち → 主担当 → 補助
    ['C1', 'C2', 'C3'].forEach(k => {
      const A = nodes[k];
      const len = Math.hypot(S1.x - A.x, S1.y - A.y) - (k === 'C2' ? 0 : 0);
      ropes.push(makeRope(A, S1, len, 'hang', null, k === 'C2' ? 0 : rS1 * .0));
    });
    ropes.push(makeRope(S1, S2, Math.hypot(S2.x - S1.x, S2.y - S1.y), 'hang'));
    if (!mobile) {
      const tailEnd = pt(S2.x, S2.y + 90, false); tailEnd.inv = 1; tailEnd.tail = true; nodes.T = tailEnd;
      ropes.push(makeRope(S2, tailEnd, 90, 'tail'));
    }
    tailVX = mobile ? null : S2.x;
    window.__tsumugiTailX = mobile ? null : S2.x * Z;
    // 開幕：担当者は長男の結び目から落ちてくる
    if (!reduce && (!started || performance.now() - t0 < DROP_AT)) foldHang();
    fibersInit();
    // 方眼紙：縁は放射状にぼかす（くっきりした四角を出さない）
    gridCv = document.createElement('canvas'); gridCv.width = Math.round(W * Z); gridCv.height = Math.round(H * Z);
    { const g2 = gridCv.getContext('2d'); g2.scale(Z, Z); const g = mobile ? 18 : 24, x0 = bx - g * 3, x1 = bx + bw + g * 3, y0 = by - g * 4, y1 = by + bh + g * 2;
      g2.strokeStyle = 'rgba(43,63,146,.09)'; g2.lineWidth = 1; g2.beginPath();
      for (let x = x0; x <= x1; x += g) { g2.moveTo(x + .5, y0); g2.lineTo(x + .5, y1); }
      for (let y = y0; y <= y1; y += g) { g2.moveTo(x0, y + .5); g2.lineTo(x1, y + .5); }
      g2.stroke();
      const cx = bx + bw / 2, cy = by + bh * .42, rad = Math.max(bw, bh) * .62;
      const gr = g2.createRadialGradient(cx, cy, rad * .25, cx, cy, rad);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.6, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g2.globalCompositeOperation = 'destination-in'; g2.fillStyle = gr; g2.fillRect(0, 0, W, H); }
    if (reduce) { lay = 1; for (let i = 0; i < 400; i++) step(); draw(); }
  }

  function makeRope(A, Bn, len, type, kind) {
    const n = Math.max(3, Math.round(len / (type === 'tree' ? 18 : 16)));
    const pts = [A];
    for (let i = 1; i < n; i++) { const t = i / n; pts.push(pt(lerp(A.x, Bn.x, t), lerp(A.y, Bn.y, t), false)); }
    pts.push(Bn);
    const seg = len / n * (type === 'tree' ? 1.0 : 1.0);
    for (let i = 0; i < n; i++) C.push({ a: pts[i], b: pts[i + 1], len: seg, slack: type === 'hang' });
    return { pts, len, type, kind };
  }

  function foldHang() {
    const C2 = nodes.C2;
    ropes.forEach(rp => {
      if (rp.type === 'tree') return;
      rp.pts.forEach(p => { if (p.inv > 0) { p.x = p.ox = C2.x + (Math.random() - .5) * 2; p.y = p.oy = C2.y + 4; } });
    });
    nodes.S1.frozen = nodes.S2.frozen = true;
    ropes.forEach(rp => { if (rp.type !== 'tree') rp.pts.forEach(p => { if (p.inv > 0) p.frozen = true; }); });
  }
  function releaseHang() {
    P.forEach(p => { if (p.frozen) { p.frozen = false; p.ox = p.x; p.oy = p.y - 2; } });
  }

  function fibersInit() {
    const n = reduce ? 0 : Math.round((mobile ? 40 : 90) * clamp(W * H / (1440 * 900), .4, 1.3));
    fibers = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, a: Math.random() * 6.28, va: (Math.random() - .5) * .01,
      l: 2 + Math.random() * 6, c: Math.random() * .6, w: Math.random() < .2 ? 1.4 : .9, ph: Math.random() * 6.28
    }));
  }
  function burst(x, y, n, spd) {
    for (let i = 0; i < n && sparks.length < 260; i++) {
      const a = Math.random() * 6.28, s = (.4 + Math.random()) * spd;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .4, a: Math.random() * 6.28, va: (Math.random() - .5) * .3, l: 3 + Math.random() * 7, life: 1 });
    }
  }

  /* ----- 1ステップ（60fps 相当） ----- */
  function step() {
    const G = .38;
    const t = performance.now() - t0;
    // 尾：スクロールで下へ引かれ、ページの糸へつながる
    if (nodes.T) {
      const T = nodes.T;
      if (scrollP > .002) {
        const tx = tailVX || T.x, ty = lerp(nodes.S2.y + 90, H + 90, scrollP);
        T.inv = 0; T.x = lerp(T.x, tx, .2); T.y = lerp(T.y, ty, .25); T.ox = T.x; T.oy = T.y;
        const rp = ropes[ropes.length - 1], segLen = Math.max(90, ty - nodes.S2.y) / (rp.pts.length - 1);
        C.forEach(c => { if (rp.pts.includes(c.a) && rp.pts.includes(c.b)) c.len = segLen; });
      } else if (T.inv === 0 && grab !== T) {
        T.inv = 1; const rp = ropes[ropes.length - 1], segLen = 90 / (rp.pts.length - 1);
        C.forEach(c => { if (rp.pts.includes(c.a) && rp.pts.includes(c.b)) c.len = segLen; });
      }
    }
    for (const p of P) {
      if (p === grab) continue;
      if (p.inv === 0) {
        if (p.tail) continue;
        // 固定点（家族の結び目）はばねで元の位置へ
        p.vx = (p.vx + (p.hx - p.x) * .12) * .78; p.vy = (p.vy + (p.hy - p.y) * .12) * .78;
        p.x += p.vx; p.y += p.vy; continue;
      }
      if (p.frozen) continue;
      const vx = (p.x - p.ox) * .985, vy = (p.y - p.oy) * .985;
      p.ox = p.x; p.oy = p.y;
      p.x += vx; p.y += vy + G * (p.inv < 1 ? 1 : .6);
    }
    // 家系図の糸は「まっすぐ」に戻ろうとする（図として読める状態を保つ）
    for (const rp of ropes) {
      if (rp.type !== 'tree') continue;
      const A = rp.pts[0], Bn = rp.pts[rp.pts.length - 1], n = rp.pts.length - 1;
      for (let i = 1; i < n; i++) {
        const p = rp.pts[i]; if (p === grab) continue;
        const tx = lerp(A.x, Bn.x, i / n), ty = lerp(A.y, Bn.y, i / n);
        p.x += (tx - p.x) * .045; p.y += (ty - p.y) * .045 - .38 * .6 * .9;
        p.ox += (p.x - p.ox) * .06; p.oy += (p.y - p.oy) * .06;
      }
    }
    // マウスの風
    if (mouse.on && !grab) {
      const R = mobile ? 44 : 64, R2 = R * R;
      for (const p of P) {
        if (p.inv === 0 && p.key && p.key !== 'mid' && p.key !== 'J' && p.key !== 'L' && p.key !== 'R' && p.key !== 'O') {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 * .5) { const d = Math.sqrt(d2) || 1, f = (R * .7 - d) / R * .9; p.vx += dx / d * f + mouse.vx * .05; p.vy += dy / d * f + mouse.vy * .05; }
          continue;
        }
        if (p.inv === 0 || p.frozen) continue;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        const rr = p.r ? (R + p.r) : R;
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2) || 1, f = (rr - d) / rr;
          p.x += dx / d * f * 3.2 * (p.inv) + mouse.vx * f * .35 * p.inv;
          p.y += dy / d * f * 3.2 * (p.inv) + mouse.vy * f * .35 * p.inv;
        }
      }
    }
    if (grab) { grab.x = lerp(grab.x, mouse.x, .5); grab.y = lerp(grab.y, mouse.y, .5); if (grab.inv > 0) { grab.ox = lerp(grab.ox, grab.x, .5); grab.oy = lerp(grab.oy, grab.y, .5); } }
    // 拘束
    for (let it = 0; it < 12; it++) {
      for (const c of C) {
        const a = c.a, b = c.b;
        if (a.frozen || b.frozen) continue;
        const ia = (a === grab || a.inv === 0) ? 0 : a.inv, ib = (b === grab || b.inv === 0) ? 0 : b.inv;
        const s = ia + ib; if (!s) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || .001;
        if (d < c.len && c.slack) continue;
        const diff = (d - c.len) / d / s;
        a.x += dx * diff * ia; a.y += dy * diff * ia;
        b.x -= dx * diff * ib; b.y -= dy * diff * ib;
      }
    }
    // 吊り糸は家族の結び目より上へ跳ね上がらない（写真の裏で折れて「く」の字にはみ出さない）
    if (nodes.C2) {
      const floorY = nodes.C2.y + 2;
      for (const rp of ropes) {
        if (rp.type !== 'hang') continue;
        for (const p of rp.pts) {
          if (p.inv === 0 || p.frozen || p === grab || p.r) continue;
          const vx = p.x - p.ox, vy = p.y - p.oy; p.ox = p.x - vx * .9; p.oy = p.y - vy * .9;
          if (p.y < floorY) { p.y = floorY; p.oy = p.y; }
        }
      }
    }
    // 重り同士・ふちで止める
    const S1 = nodes.S1, S2 = nodes.S2;
    if (S1 && S2 && !S1.frozen) {
      const dx = S2.x - S1.x, dy = S2.y - S1.y, d = Math.hypot(dx, dy) || 1, m = S1.r + S2.r + 4;
      if (d < m) { const k = (m - d) / d * .5; S1.x -= dx * k; S1.y -= dy * k; S2.x += dx * k; S2.y += dy * k; }
      for (const S of [S1, S2]) {
        S.x = clamp(S.x, S.r + 4, W - S.r - 4); S.y = Math.min(S.y, H - S.r - 6);
        // 写真は家族の結び目より上へは行かない（糸が写真の裏で折れないように）
        const minY = nodes.C2.y + S.r + 14 + (S === S2 ? S1.r * .6 : 0);
        if (S.y < minY) { S.y = minY; if (S.oy < S.y) S.oy = lerp(S.oy, S.y, .5); }
      }
    }
    // 繊維
    for (const f of fibers) {
      f.ph += .01;
      f.vx += Math.cos(f.ph) * .004 + .002; f.vy += Math.sin(f.ph * .7) * .004 + .001;
      if (mouse.on) {
        const dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400) { const d = Math.sqrt(d2) || 1, k = (120 - d) / 120; f.vx += mouse.vx * .02 * k + dx / d * k * .12; f.vy += mouse.vy * .02 * k + dy / d * k * .12; f.va += (Math.random() - .5) * .02 * k; }
      }
      if (scrollP > .01) f.vy += scrollP * .05;
      f.vx *= .96; f.vy *= .96; f.va *= .99;
      f.x += f.vx; f.y += f.vy; f.a += f.va;
      if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20;
      if (f.y < -20) f.y = H + 20; if (f.y > H + 20) { f.y = -20; f.vy *= .2; }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.vx *= .95; s.vy = s.vy * .95 + .03; s.x += s.vx; s.y += s.vy; s.a += s.va; s.life -= .012;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    mouse.vx *= .7; mouse.vy *= .7;
  }

  /* ----- 描画 ----- */
  function pathRope(pts, upto, ox = 0, oy = 0) {
    const n = pts.length - 1;
    const k = upto * n, ki = Math.floor(k), kf = k - ki;
    ctx.beginPath(); ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
    let px = pts[0].x, py = pts[0].y;
    for (let i = 1; i <= Math.min(ki, n); i++) {
      const p = pts[i];
      if (i < n && i < ki) { const q = pts[i + 1]; ctx.quadraticCurveTo(p.x + ox, p.y + oy, (p.x + q.x) / 2 + ox, (p.y + q.y) / 2 + oy); }
      else ctx.lineTo(p.x + ox, p.y + oy);
      px = p.x; py = p.y;
    }
    let ex = px, ey = py;
    if (ki < n && kf > 0) { const a = pts[ki], b = pts[ki + 1]; ex = lerp(a.x, b.x, kf); ey = lerp(a.y, b.y, kf); ctx.lineTo(ex + ox, ey + oy); }
    return [ex, ey];
  }

  function draw() {
    const now = performance.now(), t = now - t0;
    ctx.clearRect(0, 0, W, H);
    const shiftY = -scrollP * (mobile ? 0 : 60);
    ctx.save(); ctx.translate(0, shiftY);
    // 繊維
    ctx.lineCap = 'round';
    for (const f of fibers) {
      ctx.strokeStyle = `rgba(43,63,146,${.08 + f.c * .22})`; ctx.lineWidth = f.w;
      const c = Math.cos(f.a) * f.l, s = Math.sin(f.a) * f.l;
      ctx.beginPath(); ctx.moveTo(f.x - c, f.y - s); ctx.quadraticCurveTo(f.x + s * .4, f.y - c * .4, f.x + c, f.y + s); ctx.stroke();
    }
    for (const s of sparks) {
      ctx.strokeStyle = `rgba(43,63,146,${s.life * .8})`; ctx.lineWidth = 1;
      const c = Math.cos(s.a) * s.l, sn = Math.sin(s.a) * s.l;
      ctx.beginPath(); ctx.moveTo(s.x - c, s.y - sn); ctx.quadraticCurveTo(s.x + sn * .5, s.y - c * .5, s.x + c, s.y + sn); ctx.stroke();
    }
    // 方眼と下書き（縫う前から図の輪郭が見えている）
    labelBoxes = [];
    unr = reduce ? 0 : clamp((scrollP - .03) / .55);
    const layD = lay * (1 - unr);
    if (!reduce) {
      const ga = .55 * (1 - unr);
      ctx.save(); ctx.globalAlpha = ga;
      if (gridCv) ctx.drawImage(gridCv, 0, 0, W, H);
      ctx.setLineDash([3, 6]); ctx.strokeStyle = 'rgba(43,63,146,.45)'; ctx.lineWidth = 1;
      for (const rp of ropes) {
        if (rp.type !== 'tree' || rp.kind === 'lead') continue;
        const A = rp.pts[0], Bn = rp.pts[rp.pts.length - 1];
        ctx.beginPath(); ctx.moveTo(A.hx, A.hy); ctx.lineTo(Bn.hx, Bn.hy); ctx.stroke();
      }
      for (const k of ['F', 'M', 'C1', 'C2', 'C3']) { const n = nodes[k]; ctx.beginPath(); ctx.arc(n.hx, n.hy, mobile ? 6 : 8, 0, 6.283); ctx.stroke(); }
      ctx.restore();
    }
    // 家系図の糸
    ctx.lineJoin = 'round';
    let needle = null;
    for (const rp of ropes) {
      if (rp.type !== 'tree') continue;
      const f = clamp((layD - rp.t0) / (rp.t1 - rp.t0));
      if (f <= 0) continue;
      ctx.strokeStyle = AI; ctx.lineWidth = mobile ? 1.4 : 1.7;
      if (rp.kind === 'lead') {
        // 開幕のあと、画面の外へ伸びる糸の端は被相続人の結び目へ引き込む
        const k = reduce ? 0 : clamp(1 - (t - DROP_AT - 500) / 900);
        if (k <= 0 || f < 1) { if (f < 1) { const e = pathRope(rp.pts, f); ctx.stroke(); needle = e; } continue; }
        const rev = rp.pts.slice().reverse(); pathRope(rev, k); ctx.stroke();
        if (k < 1 && Math.random() < .5) { const q = rev[Math.min(rev.length - 1, Math.floor(k * (rev.length - 1)))]; burst(q.x, q.y, 1, 1); }
        continue;
      }
      if (rp.kind === 'marry') {
        pathRope(rp.pts, f, 0, -2.6); ctx.stroke();
        const e = pathRope(rp.pts, f, 0, 2.6); ctx.stroke(); if (f < 1) needle = e;
      } else { const e = pathRope(rp.pts, f); ctx.stroke(); if (f < 1) needle = e; }
    }
    // 吊り糸
    const hangA = clamp(1 - unr * 1.5);
    for (const rp of ropes) {
      if (rp.type === 'tree') continue;
      if (rp.pts.some(p => p.frozen)) continue;
      ctx.globalAlpha = rp.type === 'tail' ? 1 : hangA;
      ctx.strokeStyle = rp.type === 'tail' ? 'rgba(43,63,146,.9)' : AI;
      ctx.lineWidth = rp.type === 'tail' ? 1.6 : 1.2;
      if (rp.type === 'hang' && rp.pts[0].key && rp.pts[0].key !== 'S1') ctx.setLineDash([]);
      pathRope(rp.pts, 1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // 結び目（家族）
    const fontS = mobile ? 11.5 : 13;
    for (const k of ['F', 'M', 'C1', 'C2', 'C3']) {
      const n = nodes[k], info = NODE_INFO[k];
      const appear = nodeAppear(k) * clamp((layD - (reachT[k] || 0)) / .03 + 1);
      if (appear <= 0) continue;
      const e = easeBack(appear), hov = hoverKey === k;
      const r = (mobile ? 6 : 8) * e * (hov ? 1.35 : 1);
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.283);
      ctx.fillStyle = hov ? AI : PAPER; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = AI; ctx.stroke();
      ctx.globalAlpha = clamp(appear * 1.5);
      ctx.fillStyle = INK; ctx.textAlign = 'center';
      ctx.font = `700 ${fontS + 1}px "Shippori Mincho B1", serif`;
      const above = (k === 'F' || k === 'M');
      let lx = n.x, ly = above ? n.y - (mobile ? 30 : 38) : n.y + (mobile ? 24 : 30);
      if (!above) { // 吊り糸と重ならないよう、子どもの名前は横に置く
        const side = k === 'C1' ? -1 : 1; ctx.textAlign = side < 0 ? 'right' : 'left';
        lx = n.x + side * (mobile ? 11 : 16); ly = n.y + (mobile ? 3 : 4);
      }
      { // 名札（被相続人は黒枠＝相続関係図の慣習、ほかは紙の札）
        const tw = ctx.measureText(info.label).width + 14, th = fontS + 10;
        const rx = ctx.textAlign === 'center' ? lx - tw / 2 : ctx.textAlign === 'right' ? lx - tw + 7 : lx - 7;
        const sc = easeBack(clamp(appear * 1.2));
        ctx.save(); ctx.translate(rx + tw / 2, ly - fontS - 2 + th / 2); ctx.scale(sc, sc); ctx.translate(-(rx + tw / 2), -(ly - fontS - 2 + th / 2));
        ctx.fillStyle = '#f6f9fb'; ctx.fillRect(rx, ly - fontS - 2, tw, th);
        ctx.strokeStyle = k === 'F' ? INK : '#a8bacb'; ctx.lineWidth = 1; ctx.strokeRect(rx, ly - fontS - 2, tw, th);
        ctx.restore(); ctx.fillStyle = INK;
        labelBoxes.push({ x: rx, y: ly - fontS - 2 - (above ? fontS + 4 : 0), w: tw + (k === 'M' && !mobile ? 0 : 0), h: th + fontS * (above ? 1 : 2.4) });
      }
      ctx.fillText(info.label, lx, ly + 2);
      ctx.font = `500 ${fontS - 2}px "BIZ UDPMincho", serif`; ctx.fillStyle = MUTED;
      ctx.fillText(info.sub, lx, above ? ly - fontS - 8 : ly + fontS + 4);
      // 法定相続分（糸が張り終わってから）
      if (k !== 'F') {
        const fr = k === 'M' ? '1/2' : '1/6';
        ctx.globalAlpha = clamp((lay - .98) * 50) * clamp(appear * 1.5);
        ctx.fillStyle = SHU; ctx.font = `italic 500 ${mobile ? 11 : 13}px "Shippori Mincho B1", serif`;
        if (above && tablet) { ctx.textAlign = 'center'; ctx.fillText(fr, lx, n.y + 28); ctx.font = `500 10px "BIZ UDPMincho", serif`; ctx.fillText('法定相続分', lx, n.y + 42); labelBoxes.push({ x: lx - 30, y: n.y + 12, w: 60, h: 34 }); }
        else if (above) { ctx.textAlign = mobile ? 'center' : 'left'; ctx.fillText(mobile ? fr : '法定相続分 ' + fr, mobile ? lx : lx + 22, n.y + (mobile ? 22 : 26)); if (!mobile) labelBoxes.push({ x: lx + 20, y: n.y + 10, w: 100, h: 22 }); }
        else ctx.fillText(fr, lx, ly + fontS * 2 + (mobile ? 6 : 9));
      }
      ctx.globalAlpha = 1;
    }
    // 結び目（分岐点）
    for (const k of ['mid', 'J', 'L', 'R']) {
      const n = nodes[k]; if (layD < .12) continue;
      ctx.beginPath(); ctx.arc(n.x, n.y, 2.2, 0, 6.283); ctx.fillStyle = AI; ctx.fill();
    }
    // 針
    if (needle && layD < 1 && layD > 0) {
      if (unr > 0 && Math.random() < .35) burst(needle[0], needle[1], 1, 1.2);
      const [x, y] = needle;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.7);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
      ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -25, 1.4, 3.6, 0, 0, 6.283); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // 担当者（重り）
    for (const k of ['S1', 'S2']) {
      const S = nodes[k]; if (!S || S.frozen || hangA <= 0) continue;
      ctx.globalAlpha = hangA;
      const im = photos[k], hov = hoverKey === k;
      const appear = reduce ? 1 : clamp((t - DROP_AT) / 500), r = S.r * (reduce ? 1 : easeBack(appear));
      if (r <= 0) continue;
      ctx.save();
      ctx.beginPath(); ctx.arc(S.x, S.y, r + 5, 0, 6.283); ctx.fillStyle = PAPER; ctx.fill();
      ctx.lineWidth = hov ? 2.4 : 1.6; ctx.strokeStyle = AI; ctx.stroke();
      ctx.beginPath(); ctx.arc(S.x, S.y, r, 0, 6.283); ctx.clip();
      if (im.complete && im.naturalWidth) ctx.drawImage(im, S.x - r, S.y - r, r * 2, r * 2);
      else { ctx.fillStyle = '#dfe3f0'; ctx.fill(); }
      ctx.restore();
      // 名札
      ctx.globalAlpha = clamp(appear * 1.4) * hangA;
      const info = NODE_INFO[k], tx = S.x + r + (mobile ? 10 : 16), ty = S.y + (mobile ? -2 : -4);
      const left = tx + 120 > W;
      ctx.textAlign = left ? 'right' : 'left';
      const x = left ? S.x - r - (mobile ? 10 : 16) : tx;
      ctx.fillStyle = AI; ctx.font = `700 ${mobile ? 10 : 11.5}px "BIZ UDPMincho", serif`;
      ctx.fillText(info.sub, x, ty);
      ctx.fillStyle = INK; ctx.font = `700 ${mobile ? 13 : 16}px "Shippori Mincho B1", serif`;
      ctx.fillText(info.label, x, ty + (mobile ? 16 : 21));
      labelBoxes.push({ x: left ? x - 110 : x, y: ty - 14, w: 110, h: mobile ? 34 : 42 });
      labelBoxes.push({ x: S.x - r - 6, y: S.y - r - 6, w: r * 2 + 12, h: r * 2 + 12 });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  const easeBack = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const appearAt = {};
  function nodeAppear(k) {
    if (reduce) return 1;
    // 糸が届いた時刻から開く
    const at = appearAt[k]; if (at == null) return 0;
    return clamp((performance.now() - at) / 450);
  }
  const NODE_T = { F: 0, M: .001, C1: 0, C2: 0, C3: 0 };
  function updateLay(t) {
    lay = reduce ? 1 : clamp((t - STITCH_START) / STITCH_DUR);
    lay = lay < 1 ? 1 - Math.pow(1 - lay, 1.6) * (1 - lay * 0) : 1;
    // 各ノードに糸が届いたら開く
    for (const k of ['F', 'M', 'C1', 'C2', 'C3']) {
      if (appearAt[k] == null && lay >= (reachT[k] || 0) - .001) { appearAt[k] = performance.now(); const n = nodes[k]; if (!reduce && t < 6000) burst(n.x, n.y, mobile ? 8 : 14, 1.6); }
    }
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    if (!started) { started = true; t0 = now; foldHang(); }
    const t = now - t0;
    updateLay(t);
    if (t >= DROP_AT && nodes.S1 && nodes.S1.frozen) { releaseHang(); }
    // 写真が落ちきった瞬間、糸がしなって繊維が散る
    if (!whipped && t >= DROP_AT + 330) {
      whipped = true;
      const S1 = nodes.S1; burst(S1.x, S1.y - S1.r, mobile ? 18 : 36, 2.6);
      for (const k of ['C1', 'C2', 'C3']) { const c = nodes[k]; c.vy += mobile ? 5 : 8; burst(c.x, c.y, mobile ? 5 : 10, 1.8); }
      for (const rp of ropes) if (rp.type === 'tree' && rp.kind !== 'lead') rp.pts.forEach((p, i) => { if (p.inv > 0) p.y += Math.sin(i / rp.pts.length * Math.PI) * (mobile ? 6 : 10); });
    }
    // 固定ステップ
    const dt = Math.min(64, now - (last || now)); last = now; acc += dt;
    let n = 0; while (acc >= 16.67 && n < 4) { step(); acc -= 16.67; n++; }
    if (n === 4) acc = 0;
    scrollP = lerp(scrollP, scrollT, .2);
    draw();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (reduce || running || !kicked) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  // 入力
  function local(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / Z, (e.clientY - r.top) / Z - (-scrollP * (mobile ? 0 : 60))]; }
  function pick(x, y, rad) {
    let best = null, bd = rad * rad;
    for (const k of ['S1', 'S2']) { const S = nodes[k]; if (S && !S.frozen) { const d = (S.x - x) ** 2 + (S.y - y) ** 2; if (d < (S.r + 6) ** 2) return S; } }
    for (const p of P) {
      if (p.frozen || p.key === 'mid' || p.key === 'J' || p.key === 'L' || p.key === 'R' || p.key === 'O') continue;
      const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function hoverAt(x, y) {
    let k = null;
    for (const key of ['S1', 'S2']) { const S = nodes[key]; if (S && !S.frozen && (S.x - x) ** 2 + (S.y - y) ** 2 < (S.r + 4) ** 2) k = key; }
    if (!k) for (const key of ['F', 'M', 'C1', 'C2', 'C3']) { const n = nodes[key]; if (n && (n.x - x) ** 2 + (n.y - y) ** 2 < (mobile ? 26 : 22) ** 2 && nodeAppear(key) > 0) k = key; }
    if (k !== hoverKey) { hoverKey = k; showTip(k); if (reduce) draw(); }
  }
  function showTip(k) {
    if (!k) { tip.classList.remove('is-on'); return; }
    const info = NODE_INFO[k], n = nodes[k];
    const fam = !k.startsWith('S');
    tip.innerHTML = fam ? `<b>${info.label}（${info.sub}）に向き合うとき</b>「${info.text}」<small>${info.who}</small>`
      : `<b>${info.label}　${info.sub}</b>「${info.text}」<small>${info.who}</small>`;
    const tw = Math.min(mobile ? 230 : 270, W - 24);
    tip.style.width = tw * Z + 'px';
    const th = (tip.offsetHeight / Z) || 90, sy = -scrollP * (mobile ? 0 : 60), rr = (n.r || 10) + 14;
    const cands = [[n.x + rr, n.y - 20], [n.x - rr - tw, n.y - 20], [n.x - tw / 2, n.y + rr + 8], [n.x - tw / 2, n.y - rr - th - 8], [n.x + rr, n.y + 18], [n.x - rr - tw, n.y + 18], [n.x + rr, n.y - th + 10], [n.x - rr - tw, n.y - th + 10]];
    const hit = (x, y) => labelBoxes.some(l => x < l.x + l.w && x + tw > l.x && y < l.y + l.h && y + th > l.y);
    const fit = (x, y) => x >= 8 && x + tw <= W - 8 && y + sy >= 66 && y + th + sy <= fv.offsetHeight / Z - 8;
    let best = cands.find(([x, y]) => fit(x, y) && !hit(x, y)) || cands.find(([x, y]) => fit(x, y)) || cands[0];
    tip.style.left = clamp(best[0], 8, W - tw - 8) * Z + 'px'; tip.style.top = Math.max(66, best[1] + sy) * Z + 'px';
    tip.classList.add('is-on');
  }
  let downAt = null;
  // 糸や写真をつまんだときだけ、スマホのスクロールを止める
  cv.addEventListener('touchstart', e => {
    if (reduce || !e.touches[0]) return;
    const r = cv.getBoundingClientRect(), x = (e.touches[0].clientX - r.left) / Z, y = (e.touches[0].clientY - r.top) / Z - (-scrollP * (mobile ? 0 : 60));
    if (e.cancelable && pick(x, y, 30)) e.preventDefault();
  }, { passive: false });
  cv.addEventListener('pointerdown', e => {
    const [x, y] = local(e); mouse.x = mouse.px = x; mouse.y = mouse.py = y; mouse.on = true;
    downAt = { x, y, t: performance.now() };
    if (reduce) { hoverAt(x, y); return; }
    const g = pick(x, y, e.pointerType === 'touch' ? 30 : 26);
    if (g && (e.pointerType !== 'touch' || g.r || g.key)) { grab = g; cv.classList.add('is-grab'); try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = local(e);
    mouse.vx = x - mouse.x; mouse.vy = y - mouse.y; mouse.x = x; mouse.y = y; mouse.on = true;
    if (!grab) hoverAt(x, y);
  });
  const up = e => {
    if (grab) {
      const g = grab; grab = null; cv.classList.remove('is-grab');
      if (g.inv > 0) { g.ox = g.x - mouse.vx * .8; g.oy = g.y - mouse.vy * .8; }
      burst(g.x, g.y, mobile ? 10 : 18, 2.2);
    }
    if (downAt && e && e.type === 'pointerup') {
      const [x, y] = local(e);
      if (Math.hypot(x - downAt.x, y - downAt.y) < 8) hoverAt(x, y);
    }
    downAt = null;
    if (e && e.pointerType === 'touch') { mouse.on = false; }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') { mouse.on = false; return; } if (!grab) { mouse.on = false; hoverKey = null; showTip(null); } });

  // スクロール
  const onScrollFv = () => { scrollT = clamp(scrollY / (fv.offsetHeight * .5)); };
  addEventListener('scroll', onScrollFv, { passive: true });

  // 可視判定
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; inView && !document.hidden ? start() : stop(); }, { threshold: 0 }).observe(fv);
  }
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : (inView && start()); });
  let rzT;
  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW && mobile) return; // スマホのアドレスバー伸縮では作り直さない
    lastW = innerWidth;
    clearTimeout(rzT); rzT = setTimeout(() => { build(); for (const k in appearAt) appearAt[k] = performance.now() - 1000; }, 150);
  });
  build();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (reduce) draw(); });
  photos.S1.onload = photos.S2.onload = () => { if (reduce) draw(); };
  // 書体が届いてから縫い始める（最大1.2秒待つ）
  let kicked = false;
  const kick = () => { if (kicked) return; kicked = true; start(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick);
  setTimeout(kick, 1200);

  /* ======================================================================
     ページを縫う糸
     ====================================================================== */
  const sewn = $('#sewn'), svg = $('#thread'), path = $('#threadPath'), halo = $('#threadHalo'), base = $('#threadBase'), gKn = $('#threadKnots'), needleEl = $('#needle');
  let L = 0, samples = [], knotLens = [], curLen = 0, tgtLen = 0, thRaf = 0, knotEls = [];
  function buildThread() {
    const sr = sewn.getBoundingClientRect(), top = sr.top + scrollY, w = sr.width, h = sewn.offsetHeight;
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.style.height = h + 'px';
    const wrap = $('.wrap', sewn), wl = wrap.getBoundingClientRect().left;
    const lane = Math.max(9, wl * .46), amp = Math.min(wl * .32, 34);
    const ks = $$('[data-knot]', sewn).map(el => {
      const lab = $('.sec-label', el) || el; const r = lab.getBoundingClientRect();
      return { x: lane, y: r.top + scrollY - top + r.height / 2, el, sx: wl };
    });
    const sx = innerWidth >= 760 && window.__tsumugiTailX ? window.__tsumugiTailX : lane;
    let d = `M${sx.toFixed(1)} 0`;
    let px = sx, py = 0;
    ks.forEach((k, i) => {
      const dy = k.y - py, sgn = i % 2 ? -1 : 1;
      if (i === 0 && sx !== lane) d += ` C${px} ${py + dy * .55} ${k.x + 40} ${k.y - dy * .55} ${k.x} ${k.y}`;
      else d += ` C${px + amp * sgn} ${py + dy * .4} ${k.x + amp * sgn} ${k.y - dy * .4} ${k.x} ${k.y}`;
      px = k.x; py = k.y;
    });
    path.setAttribute('d', d); base.setAttribute('d', d); halo.setAttribute('d', d);
    L = path.getTotalLength();
    samples = [];
    for (let l = 0; l <= L; l += 6) { const p = path.getPointAtLength(l); samples.push([l, p.y]); }
    // 結び目
    gKn.innerHTML = '';
    knotLens = []; knotEls = [];
    ks.forEach((k, i) => {
      const ns = 'http://www.w3.org/2000/svg';
      const st = document.createElementNS(ns, 'line');
      st.setAttribute('x1', k.x); st.setAttribute('y1', k.y); st.setAttribute('x2', k.sx - 4); st.setAttribute('y2', k.y);
      st.setAttribute('stroke', AI); st.setAttribute('class', 'thread-stitch' + (k.el.closest('[data-thread-light]') && !k.el.closest('.support-band') ? ' is-light' : '')); st.setAttribute('stroke-width', '1.2'); st.setAttribute('stroke-dasharray', '3 4');
      const c = document.createElementNS(ns, 'circle');
      const end = k.el.hasAttribute('data-knot-end');
      c.setAttribute('cx', k.x); c.setAttribute('cy', k.y); c.setAttribute('r', end ? 6 : 4); c.setAttribute('class', 'knot' + (end ? ' knot-end' : ''));
      gKn.append(st);
      // 本文側へひと針：見出しの下線、または表の罫線になる
      const sel = k.el.getAttribute('data-rule');
      const tg = sel ? $(sel, k.el.closest('.sec')) : $('.sec-title', k.el);
      if (tg) {
        let rr = tg.getBoundingClientRect(), rx = rr.left, rw = rr.width, ry;
        if (!sel) { const rg = document.createRange(); rg.selectNodeContents(tg); const tr = rg.getBoundingClientRect(); rx = tr.left; rw = Math.min(tr.width + 24, rr.width); ry = tr.bottom + 12; }
        else ry = rr.top + .75;
        ry = ry + scrollY - top;
        const br = document.createElementNS(ns, 'path');
        const vert = tg.classList.contains('sec-title') && getComputedStyle(tg).writingMode.startsWith('vertical');
        if (vert) { rx = rr.left - 14; ry = rr.top + scrollY - top; }
        const bd = vert
          ? `M${k.x} ${k.y} C${k.x} ${ry} ${k.x} ${ry} ${rx} ${ry} L${rx} ${ry + rr.height}`
          : `M${k.x} ${k.y} C${k.x} ${ry} ${k.x} ${ry} ${Math.min(rx, k.x + 30)} ${ry} L${rx + rw} ${ry}`;
        br.setAttribute('d', bd); br.setAttribute('class', 'thread-branch' + (k.el.closest('[data-thread-light]') && !k.el.closest('.support-band') ? ' is-light' : ''));
        gKn.append(br);
        const bl = br.getTotalLength(); br.style.strokeDasharray = `${bl} ${bl}`; br.style.strokeDashoffset = reduce ? 0 : bl;
        const ek = document.createElementNS(ns, 'circle');
        ek.setAttribute('cx', vert ? rx : rx + rw); ek.setAttribute('cy', vert ? ry + rr.height : ry); ek.setAttribute('r', 2.6); ek.setAttribute('class', 'thread-branch-end' + (br.classList.contains('is-light') ? ' is-light' : ''));
        gKn.append(ek);
        c.branch = br; c.branchEnd = ek;
      }
      gKn.append(c);
      knotEls.push(c);
      knotLens.push(lenAtY(k.y));
    });
    base.style.strokeDasharray = ''; path.style.strokeDasharray = halo.style.strokeDasharray = `${L} ${L}`;
    if (reduce) { curLen = tgtLen = L; renderThread(); needleEl.style.display = 'none'; return; }
    onThreadScroll(true);
  }
  function lenAtY(y) {
    let lo = 0, hi = samples.length - 1;
    // 最初に y に達するサンプル
    for (let i = 0; i < samples.length; i++) if (samples[i][1] >= y) return samples[i][0];
    return L;
  }
  function onThreadScroll(jump) {
    if (!samples.length) return;
    const top = sewn.getBoundingClientRect().top;
    const y = innerHeight * .72 - top;
    tgtLen = y <= 0 ? 0 : lenAtY(y);
    if (jump === true) curLen = tgtLen;
    if (!thRaf) thRaf = requestAnimationFrame(tickThread);
  }
  function tickThread() {
    thRaf = 0;
    curLen = lerp(curLen, tgtLen, .14);
    if (Math.abs(curLen - tgtLen) < .5) curLen = tgtLen;
    renderThread();
    if (curLen !== tgtLen) thRaf = requestAnimationFrame(tickThread);
  }
  function renderThread() {
    path.style.strokeDashoffset = halo.style.strokeDashoffset = (L - curLen).toFixed(1);
    knotEls.forEach((c, i) => {
      const on = curLen >= knotLens[i] - 2;
      c.classList.toggle('is-on', on);
      if (c.branch && on && !c.sewn) { c.sewn = true; c.branch.style.strokeDashoffset = 0; c.branchEnd.classList.add('is-on'); }
    });
    if (curLen > 1 && curLen < L - 1) {
      const p = path.getPointAtLength(curLen), q = path.getPointAtLength(Math.max(0, curLen - 4));
      const ang = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI - 90;
      needleEl.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
      needleEl.style.opacity = 1;
    } else needleEl.style.opacity = 0;
  }
  addEventListener('scroll', () => onThreadScroll(), { passive: true });
  if ('ResizeObserver' in window) { let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(buildThread, 120); }).observe(sewn); }
  else addEventListener('resize', buildThread);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildThread);
  addEventListener('load', buildThread);
  buildThread();

  /* ======================================================================
     本文のしかけ
     ====================================================================== */
  // ナビの現在地
  const navLinks = $$('.gnav ul a');
  const secs = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(ens => ens.forEach(en => {
      if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-cur', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(s => io.observe(s));
  }

  // 限られた要素だけ、順に現れる
  const groups = [$$('.flow-step'), $$('.steps li'), $$('.sel li')];
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(ens => ens.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in'); io.unobserve(en.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    groups.forEach(g => g.forEach((el, i) => { el.classList.add('rv'); el.style.transitionDelay = (i % 6) * 90 + 'ms'; io.observe(el); }));
    // ページ内リンクで一気に飛んだとき・スクロールせずに撮るスクリーンショットでも、通り過ぎた要素が消えたまま残らないように
    let rvLeft = groups.flat();
    const rvSweep = () => { rvLeft = rvLeft.filter(el => { if (el.classList.contains('is-in')) return false; if (el.getBoundingClientRect().top < innerHeight * .88) { el.classList.add('is-in'); io.unobserve(el); return false; } return true; }); if (!rvLeft.length) removeEventListener('scroll', rvSweep); };
    addEventListener('scroll', rvSweep, { passive: true }); rvSweep();
  }

  // 数字のカウント
  const counts = $$('[data-count]');
  const ledger = $('.ledger');
  if (!reduce && 'IntersectionObserver' in window && ledger) {
    counts.forEach(el => { el.textContent = '0'; });
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return; io.disconnect();
      const s = performance.now();
      const tick = now => {
        const k = clamp((now - s) / 1500), e = 1 - Math.pow(1 - k, 4);
        counts.forEach((el, i) => {
          const v = +el.dataset.count, dec = +(el.dataset.dec || 0), kk = clamp(e * 1.05 - i * .01);
          el.textContent = (v * kk).toFixed(dec);
        });
        if (k < 1) requestAnimationFrame(tick); else counts.forEach(el => { el.textContent = (+el.dataset.count).toFixed(+(el.dataset.dec || 0)); });
      };
      requestAnimationFrame(tick);
    }, { threshold: .25 });
    io.observe(ledger);
  }

  // 残業グラフ
  const ot = $('.ot-chart');
  if (ot) {
    if (reduce || !('IntersectionObserver' in window)) ot.classList.add('is-in');
    else {
      $$('.ot-bar', ot).forEach((b, i) => { b.style.transitionDelay = i * 60 + 'ms'; });
      const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { ot.classList.add('is-in'); io.disconnect(); } }, { threshold: .3 });
      io.observe(ot);
    }
  }

  // タブ（社員・募集要項）
  function tabs(list, onChange) {
    const btns = $$('[role="tab"]', list);
    const sel = (b, focus) => {
      btns.forEach(x => {
        const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls')); p.hidden = !on;
        if (on && !reduce) { p.classList.remove('is-anim'); void p.offsetWidth; p.classList.add('is-anim'); }
      });
      if (focus) b.focus();
      onChange && onChange();
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => sel(b));
      b.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); sel(btns[(i + d + btns.length) % btns.length], true); }
      });
    });
  }
  tabs($('.people-tabs')); tabs($('.guide-tabs'));

  // 1日の流れ：時間の帯をつくる
  const H0 = 8.5, H1 = 18.25;
  $$('[data-day-list]').forEach(l => {
    const bar = document.createElement('div'); bar.className = 'day-bar'; bar.setAttribute('aria-hidden', 'true');
    for (let h = 9; h <= 18; h++) { const t = document.createElement('span'); t.className = 'day-tick'; t.style.left = ((h - H0) / (H1 - H0) * 100) + '%'; t.textContent = h + '時'; bar.append(t); }
    $$('li', l).forEach((li, i) => {
      const st = getComputedStyle(li), a = parseFloat(st.getPropertyValue('--s')), b = parseFloat(st.getPropertyValue('--e'));
      const blk = document.createElement('i'); blk.className = 'day-blk' + (li.classList.contains('is-key') ? ' is-key' : '');
      blk.style.left = ((a - H0) / (H1 - H0) * 100) + '%'; blk.style.width = ((b - a) / (H1 - H0) * 100) + '%';
      blk.dataset.n = i + 1; bar.append(blk);
      li.dataset.n = i + 1;
    });
    l.prepend(bar);
  });
  const dayBars = () => $$('[data-day-list]');
  const daySw = $$('.day-switch button');
  daySw.forEach(b => b.addEventListener('click', () => {
    daySw.forEach(x => x.setAttribute('aria-checked', x === b));
    $$('[data-day-list]').forEach(l => {
      const on = l.dataset.dayList === b.dataset.day; l.hidden = !on;
      if (on && !reduce) { $$('li', l).forEach((li, i) => li.style.setProperty('--n', i)); l.classList.remove('is-anim'); void l.offsetWidth; l.classList.add('is-anim'); }
    });
  }));

  // エントリーフォーム（デモ）
  const form = $('#entryForm'), msg = $('#formMsg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.elements.name, email = form.elements.email, job = form.querySelector('input[name="job"]:checked');
    const errs = [];
    [name, email].forEach(i => i.removeAttribute('aria-invalid'));
    if (!job) errs.push('希望する職種');
    if (!name.value.trim()) { errs.push('お名前'); name.setAttribute('aria-invalid', 'true'); }
    if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) { errs.push('メールアドレス'); email.setAttribute('aria-invalid', 'true'); }
    if (errs.length) { msg.className = 'form-msg is-err'; msg.textContent = errs.join('・') + 'をご入力ください。'; return; }
    msg.className = 'form-msg is-ok';
    msg.textContent = `${name.value.trim()} さん、ありがとうございます。このページはデザインサンプルのため、実際には送信されていません（入力内容はどこにも保存されません）。`;
    const endKnot = $('.knot-end'); if (endKnot) { endKnot.style.fill = SHU; endKnot.style.stroke = SHU; }
  });
})();
