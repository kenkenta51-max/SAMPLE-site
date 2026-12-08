/* 美容室 アミ — 鏡の中の髪（とかす・染める・切る） */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeO = t => 1 - Math.pow(1 - t, 3);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgbHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const mixHex = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; };

  /* ---------- データ ---------- */
  const COLORS = [
    { id: 'chestnut', ja: 'ソフトチェスナット', la: 'Soft chestnut', hex: '#6e4029', tone: '7レベル', mood: 'やわらかく、肌になじむ',
      text: '黄みのある肌に、いちばん自然につやが出る栗色。伸びた根元との差が出にくく、2か月目もやわらかいブラウンのままです。' },
    { id: 'milktea', ja: 'ミルクティーベージュ', la: 'Milk-tea beige', hex: '#a07a57', tone: '10レベル', mood: '軽く、光に透ける',
      text: '服の色を選ばない、軽いベージュ。明るさのわりに黄色くなりにくいよう、少しだけ灰色を混ぜて仕上げます。' },
    { id: 'rose', ja: 'ローズブラウン', la: 'Rose brown', hex: '#6a4441', tone: '8レベル', mood: '血色よく、華やかに',
      text: 'ほほの血色を拾う、赤みを含んだブラウン。色が抜けると明るい赤茶になるので、3週目のトリートメントで長持ちさせます。' },
    { id: 'olive', ja: 'オリーブアッシュ', la: 'Olive ash', hex: '#5a553b', tone: '7レベル', mood: '赤みを消し、落ち着く',
      text: '日本人の髪に出やすい赤みを、緑みで打ち消す色。白・グレー・紺の服と合わせると、髪だけがほんのり柔らかく見えます。' },
    { id: 'cocoa', ja: 'ダークココア', la: 'Dark cocoa', hex: '#3e2a21', tone: '5レベル', mood: 'つやがあり、きちんと見える',
      text: '暗めでも重く見えない、深いココア色。仕事で明るくできない方や、白髪をなじませたい方の「最初の一色」に。' }
  ];
  const NATURAL = '#2a1c15';
  const fadeOf = c => [c.hex, mixHex(c.hex, '#b08a62', .28), mixHex(c.hex, '#c7a173', .5)];

  const MENUS = [
    { id: 'cut', name: 'カット', price: 6600, time: 60, color: false, lenFee: true },
    { id: 'cutcolor', name: 'カット＋カラー', price: 13200, time: 120, color: true, lenFee: true },
    { id: 'color', name: 'フルカラー', price: 8800, time: 90, color: true, lenFee: true },
    { id: 'retouch', name: '根元のリタッチ', price: 6600, time: 75, color: true, lenFee: false },
    { id: 'perm', name: 'カット＋パーマ', price: 14300, time: 150, color: false, lenFee: true },
    { id: 'straight', name: 'カット＋縮毛矯正', price: 22000, time: 210, color: false, lenFee: true }
  ];
  const LENGTHS = [
    { id: 'bob', name: 'ボブ', price: 0, time: 0 },
    { id: 'mid', name: 'ミディアム', price: 1100, time: 10 },
    { id: 'long', name: 'ロング', price: 2200, time: 20 }
  ];
  const ADDS = [
    { id: 'tr', name: '集中トリートメント', price: 4400, time: 20 },
    { id: 'hl', name: '顔まわりのハイライト', price: 5500, time: 30, needColor: true },
    { id: 'spa', name: 'ヘッドスパ', price: 4950, time: 30 }
  ];
  const STAFF = [
    { id: 'none', name: '指名なし', price: 0 },
    { id: 'aoi', name: '青井', price: 1100 },
    { id: 'hasumi', name: '蓮見', price: 550 },
    { id: 'ono', name: '小野', price: 0 }
  ];
  const state = { color: 0, menu: 1, len: 2, adds: new Set(), staff: 0, lenLocked: false };

  /* =========================================================
     髪のシミュレーション（follow-the-leader + verlet）
     ========================================================= */
  class Hair {
    constructor(canvas, opt) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ count: 1400, countSm: 600, intro: true, cut: false }, opt);
      this.ptr = { x: -999, y: -999, px: -999, py: -999, on: false, t: 0 };
      this.cutY = 1e9; this.clips = []; this.visible = true; this.wind = 0;
      this.t0 = performance.now(); this.frames = 0; this.ivals = []; this.cuts = 0;
      this.target = hexRGB(NATURAL); this.avg = hexRGB(NATURAL).slice();
      this.buckets = new Map();
      this.build();
    }
    build(keepCount) {
      const box = this.cv.parentElement.getBoundingClientRect();
      const W = this.W = Math.max(120, Math.round(box.width)), H = this.H = Math.max(200, Math.round(box.height));
      const small = this.small = window.innerWidth < 760;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr);
      this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const rx = this.rx = Math.min(W * .21, H * .135), ry = this.ry = rx * 1.06;
      this.hx = W * .5; this.hy = Math.max(ry * 1.35, H * .3);
      this.scale = rx / 105;
      const N = this.N = small ? 8 : 9;
      const S = this.S = keepCount || (small ? this.o.countSm : this.o.count);
      this.Lmax = Math.min(H * .64, rx * 5);
      this.bobY = this.hy + ry * 1.3; this.midY = this.hy + ry * 2.05;
      this.floorY = H - 8;
      const n = S * N;
      this.X = new Float32Array(n); this.Y = new Float32Array(n); this.PX = new Float32Array(n); this.PY = new Float32Array(n);
      this.CR = new Float32Array(n); this.CG = new Float32Array(n); this.CB = new Float32Array(n);
      this.rx0 = new Float32Array(S); this.ry0 = new Float32Array(S); this.dx = new Float32Array(S); this.dy = new Float32Array(S);
      this.sl = new Float32Array(S); this.len = new Uint8Array(S); this.messy = new Float32Array(S); this.ph = new Float32Array(S);
      this.tone = new Float32Array(S); this.layer = new Uint8Array(S); this.dyeT = new Float32Array(S).fill(1e12);
      const order = [], col = this.target;
      for (let s = 0; s < S; s++) {
        // 頭皮全体に根元を散らす（えり足は少なめ）
        let x0, y0, th, r;
        do { th = Math.random() * Math.PI * 2; r = Math.sqrt(Math.random()); x0 = this.hx + Math.cos(th) * rx * r; y0 = this.hy + Math.sin(th) * ry * r; } while (y0 > this.hy + ry * .55 && Math.random() < .8);
        // つむじから外へ、そして下へ
        let ddx = (x0 - this.hx) / rx * .55, ddy = (y0 - (this.hy - ry * .45)) / ry * .35 + .55;
        if (s % 10 < 3) {
          // 輪郭の毛：頭の丸みの縁から、接線に沿って下へ
          th = -Math.PI + Math.random() * Math.PI; x0 = this.hx + Math.cos(th) * rx * 1.01; y0 = this.hy + Math.sin(th) * ry * 1.01;
          const sg = Math.cos(th) >= 0 ? 1 : -1; ddx = -rx * Math.sin(th) * sg; ddy = ry * Math.cos(th) * sg + ry * .25;
        }
        const dl = Math.hypot(ddx, ddy) || 1; ddx /= dl; ddy /= dl;
        this.rx0[s] = x0; this.ry0[s] = y0; this.dx[s] = ddx; this.dy[s] = ddy;
        this.sl[s] = this.Lmax / (N - 1) * (.9 + Math.random() * .16);
        this.len[s] = N; this.messy[s] = .35 + Math.random() * .4; this.ph[s] = Math.random() * 6.28;
        this.tone[s] = .62 + Math.random() * .42;
        this.layer[s] = Math.random() < .55 ? 1 : 0;
        order.push(s);
        for (let i = 0; i < N; i++) {
          const k = s * N + i;
          const x = x0 + ddx * this.sl[s] * Math.min(i, 2), y = y0 + ddy * this.sl[s] * Math.min(i, 2) + Math.max(0, i - 2) * this.sl[s];
          this.X[k] = this.PX[k] = x; this.Y[k] = this.PY[k] = y;
          this.CR[k] = col[0]; this.CG[k] = col[1]; this.CB[k] = col[2];
        }
      }
      order.sort((a, b) => this.layer[a] - this.layer[b]);
      this.order = order;
      if (!this.o.cut) this.cutY = this.midY;
      // 静かに落ち着かせてから見せる
      for (let i = 0; i < 90; i++) this.step(0, true);
      this.clips.length = 0;
    }
    dye(hex, now = performance.now(), instant = false) {
      this.target = hexRGB(hex);
      const S = this.S, cx = this.hx, cy = this.hy - this.ry;
      for (let s = 0; s < S; s++) this.dyeT[s] = now + Math.hypot(this.rx0[s] - cx, this.ry0[s] - cy) * 2.2 + Math.random() * 260;
      if (instant) {
        const n = S * this.N, [r, g, b] = this.target;
        for (let k = 0; k < n; k++) { this.CR[k] = r; this.CG[k] = g; this.CB[k] = b; }
        this.avg = this.target.slice();
      }
    }
    combAt(x, y) {
      const p = this.ptr;
      if (!p.on) { p.px = x; p.py = y; }
      p.x = x; p.y = y; p.on = true; p.t = performance.now();
    }
    step(now, silent) {
      const { N, S, X, Y, PX, PY } = this;
      const g = .75 * this.scale, damp = .9, t = now * .001;
      const p = this.ptr, R = 46 * Math.max(.8, this.scale), R2 = R * R;
      let cvx = 0, cvy = 0, comb = false;
      if (p.on && now - p.t < 120) { cvx = clamp(p.x - p.px, -40, 40); cvy = clamp(p.y - p.py, -40, 40); comb = Math.abs(cvx) + Math.abs(cvy) > .3; }
      if (p.on) { p.px = lerp(p.px, p.x, .5); p.py = lerp(p.py, p.y, .5); }
      const tr = this.target, cut = this.cutY, wind = this.wind, makeClips = this.o.cut && !silent;
      for (let s = 0; s < S; s++) {
        const b = s * N, L = this.sl[s];
        X[b] = this.rx0[s]; Y[b] = this.ry0[s];
        X[b + 1] = X[b] + this.dx[s] * L; Y[b + 1] = Y[b] + this.dy[s] * L;
        const dyeActive = now > this.dyeT[s];
        let len = this.len[s];
        for (let i = 2; i < len; i++) {
          const k = b + i;
          let x = X[k], y = Y[k];
          const vx = (x - PX[k]) * damp, vy = (y - PY[k]) * damp;
          PX[k] = x; PY[k] = y;
          x += vx + (Math.sin(t * .9 + y * .012 + this.ph[s] * .3) * .018 + wind) * (i / N);
          y += vy + g;
          const u = 1 - i / N, kb = .06 * u * u * u + .002;
          x += (2 * X[k - 1] - X[k - 2] - x) * kb; y += (2 * Y[k - 1] - Y[k - 2] - y) * kb;
          if (comb) {
            const ddx = x - p.x, ddy = y - p.y, d2 = ddx * ddx + ddy * ddy;
            if (d2 < R2) {
              const w = 1 - Math.sqrt(d2) / R;
              x += cvx * w * .62; y += cvy * w * .62;
              this.messy[s] = Math.max(.04, this.messy[s] - .04 * w);
              const kc = .22 * w; this.CR[k] += (tr[0] - this.CR[k]) * kc; this.CG[k] += (tr[1] - this.CG[k]) * kc; this.CB[k] += (tr[2] - this.CB[k]) * kc;
            }
          }
          const ex = x - X[k - 1], ey = y - Y[k - 1], d = Math.sqrt(ex * ex + ey * ey) || 1;
          x = X[k - 1] + ex / d * L; y = Y[k - 1] + ey / d * L;
          X[k] = x; Y[k] = y;
          if (dyeActive && now > this.dyeT[s] + i * 70) {
            this.CR[k] += (tr[0] - this.CR[k]) * .07; this.CG[k] += (tr[1] - this.CG[k]) * .07; this.CB[k] += (tr[2] - this.CB[k]) * .07;
          }
          // 切る：切った線より下に出た点から先は、すべて落とす
          if (y > cut) {
            if (makeClips && (this.cuts++ % (this.small ? 8 : 4) === 0) && this.clips.length < (this.small ? 120 : 260)) this.clips.push({ x, y, a: Math.atan2(ey, ex), l: L * (.5 + Math.random() * .5), vx: vx * .4 + (Math.random() - .5), vy: 1.5 * this.scale, va: (Math.random() - .5) * .2, rest: 0, f: this.floorY - Math.random() * 6 * this.scale });
            len = i; break;
          }
        }
        if (dyeActive) for (let i = 0; i < 2; i++) { this.CR[b + i] = this.CR[b + 2]; this.CG[b + i] = this.CG[b + 2]; this.CB[b + i] = this.CB[b + 2]; }
        // 伸ばす（切る線が下がったとき）
        if (len < N && Y[b + len - 1] + L < cut - 4) {
          const k = b + len;
          X[k] = PX[k] = X[k - 1]; Y[k] = PY[k] = Y[k - 1] + L * .6;
          this.CR[k] = this.CR[k - 1]; this.CG[k] = this.CG[k - 1]; this.CB[k] = this.CB[k - 1];
          len++;
        }
        this.len[s] = len;
      }
      for (let i = 0; i < 3; i++) this.avg[i] = lerp(this.avg[i], tr[i], .03);
      // 切った毛：落ちて、床で少しずつ消える
      if (this.clips.length) {
        const cg = .7 * this.scale;
        for (const c of this.clips) {
          c.age = (c.age || 0) + 1;
          if (c.rest) { c.rest++; continue; }
          c.vy += cg; c.vx *= .97; c.vy *= .985; c.x += c.vx; c.y += c.vy; c.a += c.va;
          if (c.y >= c.f) { c.y = c.f; c.rest = 1; c.a = (Math.random() - .5) * .5; }
        }
        // 床（鏡の下端）まで落ちてから、約0.6秒で消す
        this.clips = this.clips.filter(c => c.age < 240 && c.rest < 36);
      }
    }
    draw(now) {
      const ctx = this.ctx, { W, H, N, X, Y, hx, hy, rx, ry } = this;
      ctx.clearRect(0, 0, W, H);
      // 体（首とクロス）
      const a = this.avg;
      const neckW = rx * .52;
      ctx.fillStyle = '#c29e84'; ctx.fillRect(hx - neckW, hy + ry * .4, neckW * 2, ry * 1.2);
      const sy = hy + ry * 1.38;
      if (!this.cape) {
        const cg = ctx.createLinearGradient(hx - rx * 2.6, 0, hx + rx * 2.6, 0);
        cg.addColorStop(0, '#cfc6b6'); cg.addColorStop(.35, '#f4efe6'); cg.addColorStop(.6, '#ebe4d8'); cg.addColorStop(1, '#bdb3a2');
        this.cape = cg;
      }
      ctx.beginPath();
      ctx.moveTo(hx - neckW * 1.25, sy - ry * .08);
      ctx.bezierCurveTo(hx - rx * 1.6, sy - ry * .02, hx - rx * 2.25, sy + ry * .22, hx - rx * 2.55, sy + ry * 1.1);
      ctx.lineTo(hx - rx * 2.9, H + 4); ctx.lineTo(hx + rx * 2.9, H + 4); ctx.lineTo(hx + rx * 2.55, sy + ry * 1.1);
      ctx.bezierCurveTo(hx + rx * 2.25, sy + ry * .22, hx + rx * 1.6, sy - ry * .02, hx + neckW * 1.25, sy - ry * .08);
      ctx.quadraticCurveTo(hx, sy + ry * .12, hx - neckW * 1.25, sy - ry * .08);
      ctx.fillStyle = this.cape; ctx.fill();
      ctx.strokeStyle = 'rgba(120,105,85,.2)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) { ctx.moveTo(hx + i * rx * .55, sy + ry * .5); ctx.lineTo(hx + i * rx * .9, H); }
      ctx.stroke();
      // 頭：縁をぼかして、細い毛の間から硬い輪郭が見えないようにする
      {
        const hc = `${a[0] * .62 | 0},${a[1] * .62 | 0},${a[2] * .62 | 0}`;
        ctx.save(); ctx.translate(hx, hy); ctx.scale(1, ry / rx);
        const hg = ctx.createRadialGradient(0, 0, rx * .55, 0, 0, rx * 1.04);
        hg.addColorStop(0, `rgba(${hc},1)`); hg.addColorStop(.7, `rgba(${hc},.85)`); hg.addColorStop(1, `rgba(${hc},0)`);
        ctx.beginPath(); ctx.arc(0, 0, rx * 1.04, 0, Math.PI * 2); ctx.fillStyle = hg; ctx.fill(); ctx.restore();
      }

      // 髪の量感（すき間から下地が透けないよう、毛の輪郭で塗る）
      {
        const NB = 28, top = this._top || (this._top = new Float32Array(NB)), bot = this._bot || (this._bot = new Float32Array(NB));
        top.fill(1e9); bot.fill(-1e9);
        const bw = W / NB, S = this.S, show0 = this.o.intro && !reduce ? easeO(clamp((now - this.t0 - 250) / 1300)) : 1;
        for (let s = 0; s < S; s += 3) {
          const b = s * N, vis = Math.min(this.len[s], 2 + Math.ceil(show0 * (N - 2)));
          for (let i = 1; i < vis; i++) { const k = b + i, j = clamp((X[k] / bw) | 0, 0, NB - 1); if (Y[k] < top[j]) top[j] = Y[k]; if (Y[k] > bot[j]) bot[j] = Y[k]; }
        }
        // 輪郭を少しならし、両端は内側へ寄せて角を出さない
        let j0 = -1, j1 = -1;
        for (let j = 0; j < NB; j++) if (bot[j] > top[j] + 20) { if (j0 < 0) j0 = j; j1 = j; }
        const sm = this._sm || (this._sm = new Float32Array(NB));
        for (let j = 0; j < NB; j++) { if (bot[j] > top[j] + 20) { let t = 0, n = 0; for (let d = -1; d <= 1; d++) { const q = j + d; if (q >= 0 && q < NB && bot[q] > top[q] + 20) { t += bot[q]; n++; } } sm[j] = t / n; } }
        for (let j = 0; j < NB; j++) if (bot[j] > top[j] + 20) bot[j] = sm[j];
        const ex = j => (j + .5) * bw + (j === j0 ? bw * .45 : j === j1 ? -bw * .45 : 0);
        ctx.beginPath(); let started = false;
        for (let j = 0; j < NB; j++) if (bot[j] > top[j] + 20) { const x = ex(j), y = top[j] + 8; started ? ctx.lineTo(x, y) : (ctx.moveTo(x, y), started = true); }
        let maxB = 0;
        for (let j = NB - 1; j >= 0; j--) if (bot[j] > top[j] + 20) {
          const sb = Math.min(bot[j], bot[Math.max(0, j - 1)] > 0 ? bot[Math.max(0, j - 1)] : bot[j], bot[Math.min(NB - 1, j + 1)] > 0 ? bot[Math.min(NB - 1, j + 1)] : bot[j]) - 24;
          maxB = Math.max(maxB, sb); ctx.lineTo(ex(j), sb);
        }
        if (started) {
          ctx.closePath();
          const gy = ctx.createLinearGradient(0, hy - ry, 0, maxB), c = `${a[0] * .55 | 0},${a[1] * .55 | 0},${a[2] * .55 | 0}`;
          gy.addColorStop(0, `rgba(${c},.8)`); gy.addColorStop(.6, `rgba(${c},.45)`); gy.addColorStop(1, `rgba(${c},0)`);
          ctx.fillStyle = gy; ctx.fill();
        }
      }
      // 開幕：根元から毛先へ流れ出る／縮れは2秒で落ち着く
      const age = now - this.t0;
      const show = this.o.intro && !reduce ? easeO(clamp((age - 250) / 1300)) : 1;
      const calm = this.o.intro && !reduce ? lerp(1.4, .6, clamp(age / 2000)) : .6;
      // 髪：色ごとにまとめて直線で描く
      const B = this.buckets; for (const v of B.values()) v.length = 0;
      const band1 = hy - ry * .28, bw1 = 1 / (ry * .34), band2 = hy + ry * 1.5, bw2 = 1 / (ry * .8);
      const tt = now * .0004, order = this.order, S = this.S;
      for (let oi = 0; oi < order.length; oi++) {
        const s = order[oi]; if (s >= S) continue;
        const b = s * N, m = Math.min(this.messy[s], 1) * calm;
        const vis = Math.min(this.len[s], 2 + Math.ceil(show * (N - 2)));
        if (vis < 2) continue;
        const amp = 3.4 * this.scale * m, ph = this.ph[s];
        const lay = this.layer[s], tn = this.tone[s] * (lay ? 1 : .7), gloss = ((1 - Math.min(m, 1)) * .9 + .1) * (lay ? 1 : .5);
        let cur = -1, arr = null, px = X[b], py = Y[b];
        const dq = ((s * 7) % 16 - 7.5) * 1.6; // 色の段差が横じまにならないよう、毛ごとに量子化をずらす
        for (let i = 1; i < vis; i++) {
          const k = b + i;
          let x = X[k], y = Y[k];
          if (i > 1 && amp > .2) {
            const sx = x - X[k - 1], sy2 = y - Y[k - 1], dl = Math.abs(sx) + Math.abs(sy2) || 1;
            const o = Math.sin(i * 1.25 + ph + tt) * amp * (i / N);
            x += -sy2 / dl * o; y += sx / dl * o;
          }
          const d1 = (y - band1) * bw1, d2 = (y - band2) * bw2;
          const sh = (Math.exp(-d1 * d1) * .4 + Math.exp(-d2 * d2) * .14) * gloss;
          let r = this.CR[k] * tn, gg = this.CG[k] * tn, bb = this.CB[k] * tn;
          r += (250 - r) * sh; gg += (236 - gg) * sh; bb += (214 - bb) * sh;
          const key = (lay << 12) | ((clamp(r + dq, 0, 255) >> 4) << 8) | ((clamp(gg + dq, 0, 255) >> 4) << 4) | (clamp(bb + dq, 0, 255) >> 4);
          if (key !== cur) { cur = key; arr = B.get(key); if (!arr) { arr = []; B.set(key, arr); } arr.push(NaN, px, py); }
          arr.push(x, y);
          px = x; py = y;
        }
      }
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      for (const lay of [0, 1]) {
        ctx.lineWidth = 1 / this.dpr; // 1デバイスピクセルの細線（速い）
        ctx.globalAlpha = lay ? .8 : .62;
        for (const [key, arr] of B) {
          if ((key >> 12) !== lay || !arr.length) continue;
          ctx.strokeStyle = `rgb(${((key >> 8) & 15) * 17},${((key >> 4) & 15) * 17},${(key & 15) * 17})`;
          // 1本のパスが長すぎると描画が急に重くなるので、小分けにする
          ctx.beginPath(); let nseg = 0;
          for (let i = 0; i < arr.length;) {
            if (arr[i] !== arr[i]) {
              if (nseg > 240) { ctx.stroke(); ctx.beginPath(); nseg = 0; }
              ctx.moveTo(arr[i + 1], arr[i + 2]); i += 3;
            } else { ctx.lineTo(arr[i], arr[i + 1]); i += 2; nseg++; }
          }
          ctx.stroke();
        }
      }
      // 切った毛（一筆で）
      if (this.clips.length) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgb(${a[0] * .85 | 0},${a[1] * .85 | 0},${a[2] * .85 | 0})`;
        for (const [lo, hi, al] of [[0, 1, .7], [1, 14, .45], [14, 99, .18]]) {
          ctx.globalAlpha = al; ctx.beginPath();
          for (const c of this.clips) {
            const g = c.rest; if (g < lo || g >= hi) continue;
            const ca = Math.cos(c.a) * c.l * .5, sa = Math.sin(c.a) * c.l * .5;
            ctx.moveTo(c.x - ca, c.y - sa); ctx.lineTo(c.x + ca, c.y + sa);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    frame(now) {
      const dt = this.lastNow ? now - this.lastNow : 16.7; this.lastNow = now;
      if (dt > 0 && dt < 500 && now - this.t0 > 1800) this.ivals.push(dt);
      this.step(now); if (dt > 30) this.step(now);
      this.draw(now);
      // 重い端末では本数を減らす（rAF間隔の中央値で判定）
      if (this.ivals.length >= 30) {
        const v = this.ivals.slice().sort((x, y) => x - y)[15]; this.ivals.length = 0;
        if (v > 24 && this.S > 320 && !/noadapt/.test(location.search)) {
          this.S = Math.max(320, Math.round(this.S * .6));
          this.order = this.order.filter(s => s < this.S);
        }
      }
    }
  }

  /* =========================================================
     FV
     ========================================================= */
  const fv = $('#fv'), stage = $('#fvStage'), mirror = $('#mirror'), canvas = $('#hairCanvas');
  const comb = $('#comb'), cutline = $('#cutline'), cutLabel = $('#cutLabel');
  const hair = window.__hair = new Hair(canvas, { count: 2400, countSm: 1000, intro: true, cut: true });
  let fvP = 0, lastScroll = scrollY, lastLen = -1;

  const chips = $('#chips');
  chips.innerHTML = COLORS.map((c, i) => `<li><button type="button" class="chip" data-i="${i}" aria-pressed="false"><i style="--c:${c.hex}"></i><span><em>${c.la}</em>${c.ja}</span></button></li>`).join('');
  function setColor(i, from) {
    state.color = i;
    $$('.chip').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)));
    const c = COLORS[i];
    $('#fvColorNote').innerHTML = `<b>${c.ja}</b><span>${c.tone}</span><span>${c.mood}</span>`;
    if (from !== 'init') { hair.dye(c.hex, performance.now(), reduce); if (reduce) hair.draw(performance.now()); }
    syncReserve();
  }
  chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) setColor(Number(b.dataset.i)); });

  // くし
  const local = (e, el) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const glass = canvas.parentElement;
  if (!reduce) {
    glass.addEventListener('pointermove', e => {
      const [x, y] = local(e, glass);
      hair.combAt(x, y);
      if (performance.now() - hair.t0 > 600) hair.userTouched = true;
      if (e.pointerType === 'mouse') {
        const dx = hair.ptr.x - hair.ptr.px, dy = hair.ptr.y - hair.ptr.py;
        const ang = clamp(Math.atan2(dy, Math.abs(dx) + 6) * .6, -.7, .7);
        comb.style.transform = `translate(${x}px,${y}px) translate(-50%,-30%) rotate(${ang}rad)`;
        mirror.classList.add('is-combing');
      }
    });
    glass.addEventListener('pointerdown', () => { hair.userTouched = true; });
    glass.addEventListener('pointerleave', () => { hair.ptr.on = false; mirror.classList.remove('is-combing'); });
    glass.addEventListener('touchmove', e => { const t = e.touches[0]; if (!t) return; const [x, y] = local(t, glass); hair.combAt(x, y); hair.userTouched = true; }, { passive: true });
    glass.addEventListener('touchend', () => { hair.ptr.on = false; });
  }

  // 開幕：くしが自動でひとすじ、とかして見せる
  function autoComb(now) {
    const t = (now - hair.t0 - 1700) / 1300;
    if (t < 0 || hair.autoDone) return;
    if (t > 1 || hair.userTouched) { hair.autoDone = true; if (!hair.userTouched) { hair.ptr.on = false; mirror.classList.remove('is-combing'); } return; }
    const e = easeIO(t);
    const x = hair.hx + Math.sin(e * Math.PI * 1.5) * hair.rx * .9;
    const y = hair.hy - hair.ry * .2 + e * (hair.Lmax * .95);
    hair.combAt(x, y);
    if (fine) { comb.style.transform = `translate(${x}px,${y}px) translate(-50%,-30%) rotate(${Math.cos(e * Math.PI * 1.5) * .35}rad)`; mirror.classList.add('is-combing'); }
  }

  // スクロール：長さを切る（FVの中だけ）
  const ruler = $$('#ruler li');
  function readScroll() {
    const r = fv.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    fvP = clamp(-r.top / span);
    const k = easeIO(seg(fvP, .06, .86));
    const start = hair.hy - hair.ry + hair.Lmax + 30;
    hair.cutY = (k <= 0 || reduce) ? 1e9 : lerp(Math.min(hair.H + 10, start), hair.bobY, k);
    cutline.style.transform = `translateY(${Math.min(hair.H - 2, hair.cutY)}px)`;
    cutline.classList.toggle('is-on', k > 0 && fvP < .995);
    const len = reduce ? 0 : fvP < .3 ? 0 : fvP < .62 ? 1 : 2;
    const inFv = r.bottom > innerHeight * .5;
    if (len !== lastLen && inFv) {
      lastLen = len;
      ruler.forEach(li => li.classList.toggle('is-on', Number(li.dataset.len) === len));
      cutLabel.textContent = ['ロング', 'ミディアム', 'ボブ'][len] + 'へ';
      if (!state.lenLocked) { state.len = [2, 1, 0][len]; syncKarteLen(); }
    }
    const v = scrollY - lastScroll; lastScroll = scrollY;
    if (Math.abs(v) > 2) { mirror.classList.remove('is-combing'); hair.ptr.on = false; }
    hair.wind = clamp(v * .004, -.25, .25);
    stage.style.setProperty('--p', fvP.toFixed(3));
  }

  // ループ
  let raf = 0;
  const instances = [hair];
  function loop(now) {
    raf = 0;
    if (document.hidden) return;
    let any = false;
    for (const h of instances) {
      if (!h.visible) continue;
      any = true;
      if (h === hair) autoComb(now);
      h.frame(now);
    }
    hair.wind *= .9;
    if (any) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && !reduce && !document.hidden) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(es => es.forEach(e => {
    const h = instances.find(x => x.cv === e.target);
    if (h) { h.visible = e.isIntersecting; h.lastNow = 0; if (reduce && h.visible) h.draw(performance.now()); }
    kick();
  }), { rootMargin: '80px' });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { instances.forEach(h => { h.lastNow = 0; }); kick(); });
  addEventListener('scroll', () => { readScroll(); kick(); }, { passive: true });
  let rT = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      if (Math.abs(innerWidth - lastW) < 2) return; // モバイルのアドレスバー伸縮は無視
      lastW = innerWidth;
      instances.forEach(h => { const tgt = h.target; h.o.intro = false; h.build(); h.dye(rgbHex(tgt), 0, true); h.draw(performance.now()); });
      readScroll();
    }, 200);
  });

  /* =========================================================
     診断
     ========================================================= */
  const QUESTIONS = [
    { q: '手首の内側、血管は何色に見えますか？', a: [['青や紫っぽい', { olive: 2, rose: 1 }], ['緑っぽい', { chestnut: 2, milktea: 1 }], ['どちらとも言えない', { cocoa: 1, rose: 1, milktea: 1 }]] },
    { q: 'いちばんよく着る服の色は？', a: [['白・グレー・紺', { olive: 1, cocoa: 1 }], ['生成り・茶・カーキ', { chestnut: 2 }], ['くすんだピンク・ボルドー', { rose: 2 }]] },
    { q: '髪の色で、いちばん大事なことは？', a: [['伸びても根元が目立たない', { cocoa: 2, chestnut: 1 }], ['光に透けるような軽さ', { milktea: 2, olive: 1 }], ['季節ごとに変えて楽しむ', { rose: 1, milktea: 1 }]] }
  ];
  const quiz = $('#quiz'), result = $('#result'), resWait = $('#resWait');
  let qi = 0, score = {};
  const hist = [];
  const mini = new Hair($('#miniCanvas'), { count: 800, countSm: 600, intro: false, cut: false });
  mini.visible = false; instances.push(mini); io.observe(mini.cv);
  const mg = mini.cv.parentElement;
  if (!reduce) {
    mg.addEventListener('pointermove', e => { const [x, y] = local(e, mg); mini.combAt(x, y); });
    mg.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) { const [x, y] = local(t, mg); mini.combAt(x, y); } }, { passive: true });
    mg.addEventListener('pointerleave', () => { mini.ptr.on = false; });
  }
  resWait.innerHTML = '<p class="res-wait-title">この5色から選びます</p><ul>' + COLORS.map(c => `<li><span class="dot" style="--c:${c.hex}"></span>${c.ja}<small>${c.tone}</small></li>`).join('') + '</ul>';
  function renderQuiz() {
    if (qi >= QUESTIONS.length) return showResult();
    const Q = QUESTIONS[qi];
    quiz.innerHTML = `<p class="quiz-step"><span>${qi + 1}</span>／3</p><h3 class="quiz-q">${Q.q}</h3><div class="quiz-opts">${Q.a.map((a, i) => `<button type="button" class="quiz-opt" data-a="${i}"><span class="quiz-mark">${'いろは'[i]}</span>${a[0]}</button>`).join('')}</div>${qi ? '<button type="button" class="text-btn" data-back>ひとつ前へ戻る</button>' : ''}`;
  }
  quiz.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) { const add = QUESTIONS[qi].a[Number(b.dataset.a)][1]; hist.push(add); for (const k in add) score[k] = (score[k] || 0) + add[k]; qi++; renderQuiz(); const f = $('.quiz-opt', quiz); if (f) f.focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-back]')) { const add = hist.pop(); for (const k in add) score[k] -= add[k]; qi--; renderQuiz(); }
  });
  function showResult() {
    let best = 0, bv = -1;
    COLORS.forEach((c, i) => { const v = score[c.id] || 0; if (v > bv) { bv = v; best = i; } });
    const c = COLORS[best];
    quiz.innerHTML = `<p class="quiz-done">診断が終わりました。<br>鏡の中の髪を、<b>${c.ja}</b>に染めています。</p>`;
    $('#resName').textContent = c.ja; $('#resLatin').textContent = c.la;
    $('#resTone').textContent = c.tone; $('#resMood').textContent = c.mood; $('#resText').textContent = c.text;
    $('#resFade').style.background = `linear-gradient(90deg,${fadeOf(c).join(',')})`;
    result.hidden = false; resWait.hidden = true; result.dataset.i = best; quiz.closest('.diag-grid').classList.add('is-done');
    mini.dye(c.hex, performance.now(), reduce); if (reduce) mini.draw(0);
    result.classList.remove('is-in'); void result.offsetWidth; result.classList.add('is-in');
  }
  $('#resRetry').addEventListener('click', () => { qi = 0; score = {}; hist.length = 0; result.hidden = true; resWait.hidden = false; quiz.closest('.diag-grid').classList.remove('is-done'); renderQuiz(); mini.dye(NATURAL, performance.now(), reduce); if (reduce) mini.draw(0); $('.quiz-opt', quiz).focus(); });
  $('#resReserve').addEventListener('click', () => { setColor(Number(result.dataset.i)); });
  renderQuiz();

  /* =========================================================
     カラー見本帳
     ========================================================= */
  $('#palRows').innerHTML = COLORS.map((c, i) => `<tr>
    <th scope="row"><span class="pal-cell"><span class="dot" style="--c:${c.hex}"></span><span class="pal-name">${c.ja}<em>${c.la}</em></span></span></th>
    <td class="pal-tone">${c.tone}</td>
    <td><span class="fade" style="background:linear-gradient(90deg,${fadeOf(c).join(',')})" role="img" aria-label="入れた日から8週間で少しずつ明るくなる"></span></td>
    <td class="pal-mood">${c.mood}<button type="button" class="pal-try" data-try="${i}">この色で予約</button></td></tr>`).join('');
  $('#palRows').addEventListener('click', e => { const b = e.target.closest('[data-try]'); if (!b) return; setColor(Number(b.dataset.try)); $('#reserve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });

  /* =========================================================
     見積もりカルテ
     ========================================================= */
  $('#optMenu').innerHTML = MENUS.map((m, i) => `<label class="opt"><input type="radio" name="kmenu" value="${i}" ${i === state.menu ? 'checked' : ''}><span class="opt-name">${m.name}</span><span class="opt-price">${yen(m.price)}<small>${m.time}分</small></span></label>`).join('');
  $('#optLen').innerHTML = LENGTHS.map((l, i) => `<label><input type="radio" name="klen" value="${i}" ${i === state.len ? 'checked' : ''}><span>${l.name}<small>${l.price ? '+' + yen(l.price) : '追加なし'}</small></span></label>`).join('');
  $('#optAdd').innerHTML = ADDS.map((a, i) => `<label class="opt"><input type="checkbox" name="kadd" value="${i}"><span class="opt-name">${a.name}</span><span class="opt-price">+${yen(a.price)}<small>${a.time}分</small></span></label>`).join('');
  $('#optStaff').innerHTML = STAFF.map((s, i) => `<label><input type="radio" name="kstaff" value="${i}" ${i === 0 ? 'checked' : ''}><span>${s.name}<small>${s.price ? '+' + yen(s.price) : '指名料なし'}</small></span></label>`).join('');
  function quote() {
    const m = MENUS[state.menu], l = LENGTHS[state.len];
    let price = m.price + (m.lenFee ? l.price : 0) + STAFF[state.staff].price, time = m.time + (m.id === 'cut' || !m.lenFee ? 0 : l.time);
    state.adds.forEach(i => { const a = ADDS[i]; if (a.needColor && !m.color) return; price += a.price; time += a.time; });
    return { price, time };
  }
  let karteReady = false;
  function updateKarte() {
    const m = MENUS[state.menu];
    $$('input[name=kadd]').forEach(inp => { const a = ADDS[inp.value]; const dis = a.needColor && !m.color; inp.disabled = dis; inp.closest('label').classList.toggle('is-off', dis); });
    const { price, time } = quote();
    const pe = $('#kPrice'); pe.textContent = yen(price);
    pe.classList.remove('pop'); void pe.offsetWidth; pe.classList.add('pop');
    $('#kTime').textContent = '約' + time + '分';
    const end = 600 + time; const hh = Math.floor(end / 60), mm = String(end % 60).padStart(2, '0');
    $('#kEnd').textContent = `10:00に始めると、${hh}:${mm}ごろ仕上がります。` + (m.lenFee ? '' : 'リタッチは長さの追加料金がかかりません。');
    syncReserve();
  }
  function syncKarteLen() { const r = $(`input[name=klen][value="${state.len}"]`); if (r) r.checked = true; if (karteReady) updateKarte(); }
  $('#karte').addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'kmenu') state.menu = Number(t.value);
    if (t.name === 'klen') { state.len = Number(t.value); state.lenLocked = true; }
    if (t.name === 'kstaff') state.staff = Number(t.value);
    if (t.name === 'kadd') t.checked ? state.adds.add(Number(t.value)) : state.adds.delete(Number(t.value));
    updateKarte();
  });
  $('#karte').addEventListener('submit', e => e.preventDefault());

  /* =========================================================
     予約フォーム
     ========================================================= */
  const fMenu = $('#fMenu'), fColor = $('#fColor'), fStaff = $('#fStaff'), fTime = $('#fTime'), fDate = $('#fDate');
  fMenu.innerHTML = MENUS.map((m, i) => `<option value="${i}">${m.name}（${yen(m.price)}〜）</option>`).join('');
  fColor.innerHTML = '<option value="-2">なし（カラーを含まないメニュー）</option><option value="-1">色は当日相談</option>' + COLORS.map((c, i) => `<option value="${i}">${c.ja}</option>`).join('');
  fStaff.innerHTML = STAFF.map((s, i) => `<option value="${i}">${s.name}</option>`).join('');
  function syncReserve() {
    const m = MENUS[state.menu];
    fMenu.value = state.menu; fStaff.value = state.staff;
    fColor.value = m.color ? state.color : -2; fColor.disabled = !m.color;
    const c = COLORS[state.color];
    $('#rsSwatch').style.background = m.color ? c.hex : 'transparent';
    $('#rsSwatch').classList.toggle('is-none', !m.color);
    $('#rsColor').textContent = m.color ? c.ja : '色：なし';
    const q = karteReady ? quote() : { price: m.price };
    $('#rsMenu').textContent = `${m.name}／${LENGTHS[state.len].name}／${STAFF[state.staff].name}　${yen(q.price)}`;
  }
  fMenu.addEventListener('change', () => { state.menu = Number(fMenu.value); const r = $(`input[name=kmenu][value="${state.menu}"]`); if (r) r.checked = true; updateKarte(); });
  fStaff.addEventListener('change', () => { state.staff = Number(fStaff.value); const r = $(`input[name=kstaff][value="${state.staff}"]`); if (r) r.checked = true; updateKarte(); });
  fColor.addEventListener('change', () => { const v = Number(fColor.value); if (v >= 0) setColor(v); });
  const dAfter = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  fDate.min = dAfter(1); fDate.max = dAfter(60);
  const TIMES_WD = ['10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  const TIMES_WE = ['9:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  function renderTimes() {
    const d = fDate.value ? new Date(fDate.value + 'T12:00').getDay() : -1;
    const list = d === 0 || d === 6 ? TIMES_WE : TIMES_WD, cur = fTime.value;
    fTime.innerHTML = '<option value="">選ぶ</option>' + list.map(t => `<option ${t === cur ? 'selected' : ''}>${t}</option>`).join('');
  }
  fDate.addEventListener('change', renderTimes); renderTimes();
  $('#reserveForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#fError'); err.textContent = '';
    const name = $('#fName').value.trim(), tel = $('#fTel').value.trim(), date = fDate.value, time = fTime.value;
    if (!date) return (err.textContent = 'ご希望日を選んでください。', fDate.focus());
    if (new Date(date + 'T12:00').getDay() === 2) return (err.textContent = '火曜日は定休日です。別の日をお選びください。', fDate.focus());
    if (!time) return (err.textContent = '時間を選んでください。', fTime.focus());
    if (!name) return (err.textContent = 'お名前を入力してください。', $('#fName').focus());
    if (!/^[0-9０-９\-－ ]{10,14}$/.test(tel)) return (err.textContent = '電話番号を数字で入力してください。', $('#fTel').focus());
    const q = quote(), done = $('#fDone'), cv = Number(fColor.value);
    const colorTxt = cv >= 0 ? COLORS[cv].ja : cv === -1 ? '色は当日相談' : '色なし';
    done.hidden = false;
    done.innerHTML = `<b>${name.replace(/[<>&"]/g, '')} 様、ありがとうございます。</b><br>${date.replace(/-/g, '/')} ${time}〜　${MENUS[state.menu].name}（${LENGTHS[state.len].name}）／${colorTxt}／${STAFF[state.staff].name}　目安 ${yen(q.price)}・約${q.time}分<br><small>これはデザインサンプルのため、実際には送信・予約されません。</small>`;
  });

  karteReady = true; updateKarte();
  setColor(0, 'init');
  if (reduce) { hair.dye(COLORS[0].hex, 0, true); hair.draw(0); mini.draw(0); }
  else setTimeout(() => hair.dye(COLORS[0].hex), 700);
  readScroll();
  kick();

  /* ---------- ヘッダー・ナビ・下部ドック ---------- */
  const header = $('#header'), dock = $('#dock'), menuBtn = $('#menuBtn'), gnav = $('#gnav');
  let inFvArea = true, inReserve = false;
  const setDock = () => dock.classList.toggle('is-on', !inFvArea && !inReserve);
  new IntersectionObserver(es => es.forEach(e => { inReserve = e.isIntersecting; setDock(); }), { rootMargin: '0px 0px -10% 0px' }).observe($('#reserve'));
  new IntersectionObserver(es => es.forEach(e => { inFvArea = e.isIntersecting; setDock(); }), { rootMargin: '0px 0px -60% 0px' }).observe(fv);
  addEventListener('scroll', () => header.classList.toggle('is-solid', scrollY > 40), { passive: true });
  const closeNav = () => { menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'メニューを開く'); document.body.classList.remove('nav-open'); };
  addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
  matchMedia('(min-width:1001px)').addEventListener('change', e => { if (e.matches) closeNav(); });
  menuBtn.addEventListener('click', () => { const o = menuBtn.getAttribute('aria-expanded') !== 'true'; document.documentElement.style.setProperty('--hh', header.getBoundingClientRect().bottom + 'px'); menuBtn.setAttribute('aria-expanded', String(o)); menuBtn.setAttribute('aria-label', o ? 'メニューを閉じる' : 'メニューを開く'); document.body.classList.toggle('nav-open', o); });
  gnav.addEventListener('click', e => { if (e.target.closest('a')) { menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('nav-open'); } });

  // 見出し・写真の出現（写真は幕が上がる、時間軸は左から）
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.len-item, .pal-photo, .person figure, .first-intro figure, .access-photo, .timeline li, .h2').forEach(el => { el.classList.add('rv'); rv.observe(el); });
})();
