/* 美容室 アミ — 鏡の中の髪（とかす・染める・切る） */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; };

  /* ---------- データ ---------- */
  const COLORS = [
    { id: 'chestnut', ja: 'ソフトチェスナット', la: 'Soft chestnut', hex: '#6e4029', tone: '7レベル', mood: 'やわらかく、肌になじむ',
      text: '黄みのある肌に、いちばん自然につやが出る栗色。伸びた根元との差が出にくく、2か月目もやわらかいブラウンのままです。' },
    { id: 'milktea', ja: 'ミルクティーベージュ', la: 'Milk-tea beige', hex: '#a07a57', tone: '10レベル', mood: '軽く、光に透ける',
      text: '服の色を選ばない、軽いベージュ。明るさのわりに黄色くなりにくいよう、少しだけ灰色を混ぜて仕上げます。' },
    { id: 'rose', ja: 'ローズブラウン', la: 'Rose brown', hex: '#7a3c38', tone: '8レベル', mood: '血色よく、華やかに',
      text: 'ほほの血色を拾う、赤みのあるブラウン。色が抜けると明るい赤茶になるので、3週目のトリートメントで長持ちさせます。' },
    { id: 'olive', ja: 'オリーブアッシュ', la: 'Olive ash', hex: '#5a553b', tone: '7レベル', mood: '赤みを消し、落ち着く',
      text: '日本人の髪に出やすい赤みを、緑みで打ち消す色。白・グレー・紺の服と合わせると、髪だけがほんのり柔らかく見えます。' },
    { id: 'cocoa', ja: 'ダークココア', la: 'Dark cocoa', hex: '#3e2a21', tone: '5レベル', mood: 'つやがあり、きちんと見える',
      text: '暗めでも重く見えない、深いココア色。仕事で明るくできない方や、白髪をなじませたい方の「最初の一色」に。' }
  ];
  const NATURAL = '#2a1c15';
  const fadeOf = c => [c.hex, mixHex(c.hex, '#b08a62', .28), mixHex(c.hex, '#c7a173', .5)];

  const MENUS = [
    { id: 'cut', name: 'カット', price: 6600, time: 60, color: false },
    { id: 'cutcolor', name: 'カット＋カラー', price: 13200, time: 120, color: true },
    { id: 'color', name: 'フルカラー', price: 8800, time: 90, color: true },
    { id: 'retouch', name: '根元のリタッチ', price: 6600, time: 75, color: true },
    { id: 'perm', name: 'カット＋パーマ', price: 14300, time: 150, color: false },
    { id: 'straight', name: 'カット＋縮毛矯正', price: 22000, time: 210, color: false }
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
  const state = { color: 0, menu: 1, len: 0, adds: new Set(), staff: 0 };

  /* =========================================================
     髪のシミュレーション（follow-the-leader + verlet）
     ========================================================= */
  class Hair {
    constructor(canvas, opt) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ count: 2200, countSm: 900, intro: true, cut: false, fixedLen: 1, autoComb: true }, opt);
      this.ptr = { x: -999, y: -999, px: -999, py: -999, on: false, t: 0 };
      this.cutY = 1e9; this.clips = []; this.running = false; this.visible = true;
      this.t0 = performance.now(); this.frames = 0; this.slow = 0; this.wind = 0;
      this.target = hexRGB(NATURAL); this.avg = hexRGB(NATURAL).slice();
      this.buckets = new Map();
      this.build();
    }
    build() {
      const box = this.cv.parentElement.getBoundingClientRect();
      const W = this.W = Math.max(120, Math.round(box.width)), H = this.H = Math.max(200, Math.round(box.height));
      const small = window.innerWidth < 760;
      this.dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2);
      this.cv.width = W * this.dpr; this.cv.height = H * this.dpr;
      this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      // 頭の位置（鏡の上から3割）
      const rx = this.rx = Math.min(W * .21, H * .135), ry = this.ry = rx * 1.06;
      this.hx = W * .5; this.hy = Math.max(ry * 1.35, H * .3);
      this.scale = rx / 105;
      const N = this.N = small ? 10 : 12;
      const S = this.S = Math.round((small ? this.o.countSm : this.o.count) * (this.o.mul || 1));
      this.Lmax = Math.min(H * .64, rx * 5);
      this.bobY = this.hy + ry * 1.12; this.midY = this.hy + ry * 2.05;
      this.floorY = H - 8;
      this.shY = this.hy + ry * 1.5; this.shK = .5;
      const n = S * N;
      this.X = new Float32Array(n); this.Y = new Float32Array(n); this.PX = new Float32Array(n); this.PY = new Float32Array(n);
      this.CR = new Float32Array(n); this.CG = new Float32Array(n); this.CB = new Float32Array(n);
      this.rx0 = new Float32Array(S); this.ry0 = new Float32Array(S); this.dx = new Float32Array(S); this.dy = new Float32Array(S);
      this.sl = new Float32Array(S); this.len = new Uint8Array(S); this.messy = new Float32Array(S); this.ph = new Float32Array(S);
      this.tone = new Float32Array(S); this.layer = new Uint8Array(S); this.dyeT = new Float32Array(S).fill(1e12);
            const order = [];
      for (let s = 0; s < S; s++) {
        // 頭皮全体に根元を散らす（えり足は少なめ）
        let x0, y0, th, r;
        do { th = Math.random() * Math.PI * 2; r = Math.sqrt(Math.random()); x0 = this.hx + Math.cos(th) * rx * r; y0 = this.hy + Math.sin(th) * ry * r; } while (y0 > this.hy + ry * .55 && Math.random() < .8);
        // つむじから外へ、そして下へ
        const ccx = this.hx, ccy = this.hy - ry * .45;
        let ddx = (x0 - ccx) / rx * .55, ddy = (y0 - ccy) / ry * .35 + .55;
        if (s % 10 < 3) {
          // 輪郭の毛：頭の丸みの縁から、接線に沿って下へ
          th = -Math.PI + Math.random() * Math.PI; x0 = this.hx + Math.cos(th) * rx * 1.01; y0 = this.hy + Math.sin(th) * ry * 1.01;
          const sg = Math.cos(th) >= 0 ? 1 : -1; ddx = -rx * Math.sin(th) * sg; ddy = ry * Math.cos(th) * sg + ry * .25;
        }
        const dl = Math.hypot(ddx, ddy) || 1; ddx /= dl; ddy /= dl;
        this.rx0[s] = x0; this.ry0[s] = y0; this.dx[s] = ddx; this.dy[s] = ddy;
        this.sl[s] = this.Lmax / (N - 1) * (.9 + Math.random() * .16);
        this.len[s] = N; this.messy[s] = .25 + Math.random() * .35; this.ph[s] = Math.random() * 6.28;
        this.tone[s] = .62 + Math.random() * .42;
        this.layer[s] = Math.random() < .55 ? 1 : 0;
        order.push(s);
        const base = s * N, col = this.target;
        for (let i = 0; i < N; i++) {
          const k = base + i;
          let x, y;
          if (this.o.intro && !reduce) {
            // まとめ髪の状態：上へ持ち上げてから、ほどく
            x = x0 + ddx * this.sl[s] * i * .35 + (Math.random() - .5) * 4;
            y = y0 - this.sl[s] * i * .55 * (.6 + Math.random() * .4);
          } else {
            x = x0 + ddx * this.sl[s] * Math.min(i, 2); y = y0 + ddy * this.sl[s] * Math.min(i, 2) + Math.max(0, i - 2) * this.sl[s];
          }
          this.X[k] = this.PX[k] = x; this.Y[k] = this.PY[k] = y;
          this.CR[k] = col[0]; this.CG[k] = col[1]; this.CB[k] = col[2];
        }
      }
      // 奥の層から描く
      order.sort((a, b) => this.layer[a] - this.layer[b]);
      this.order = order;
      if (!this.o.intro || reduce) { for (let i = 0; i < 160; i++) this.step(0, true); }
      if (this.o.cut === false) this.cutY = this.o.fixedLen === 1 ? this.midY : 1e9;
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
      const { N, S, X, Y, PX, PY, hx, hy, rx, ry } = this;
      const g = .75 * this.scale, damp = .9;
      const t = now * .001;
      const p = this.ptr, R = 46 * Math.max(.8, this.scale), R2 = R * R;
      let cvx = 0, cvy = 0, comb = false;
      if (p.on && now - p.t < 120) { cvx = clamp(p.x - p.px, -40, 40); cvy = clamp(p.y - p.py, -40, 40); comb = Math.abs(cvx) + Math.abs(cvy) > .3; }
      if (p.on) { p.px = lerp(p.px, p.x, .5); p.py = lerp(p.py, p.y, .5); }
            const irx = 1 / (rx * 1.04), iry = 1 / (ry * 1.04);
      const tr = this.target, cut = this.cutY, wind = this.wind;
      for (let s = 0; s < S; s++) {
        const b = s * N, L = this.sl[s], len = this.len[s];
        X[b] = this.rx0[s]; Y[b] = this.ry0[s];
        X[b + 1] = X[b] + this.dx[s] * L; Y[b + 1] = Y[b] + this.dy[s] * L;
        const dyeActive = now > this.dyeT[s];
        for (let i = 2; i < len; i++) {
          const k = b + i;
          let x = X[k], y = Y[k];
          const vx = (x - PX[k]) * damp, vy = (y - PY[k]) * damp;
          PX[k] = x; PY[k] = y;
          x += vx + (Math.sin(t * .9 + y * .012 + this.ph[s] * .3) * .018 + wind) * (i / N);
          y += vy + g;
          // 曲げの硬さ（根元ほど強い）
          const u = 1 - i / N, kb = .06 * u * u * u + .002;
          x += (2 * X[k - 1] - X[k - 2] - x) * kb; y += (2 * Y[k - 1] - Y[k - 2] - y) * kb;
          // くし
          if (comb) {
            const ddx = x - p.x, ddy = y - p.y, d2 = ddx * ddx + ddy * ddy;
            if (d2 < R2) {
              const w = 1 - Math.sqrt(d2) / R;
              x += cvx * w * .62; y += cvy * w * .62;
              this.messy[s] = Math.max(.04, this.messy[s] - .03 * w);
              const kc = .22 * w; this.CR[k] += (tr[0] - this.CR[k]) * kc; this.CG[k] += (tr[1] - this.CG[k]) * kc; this.CB[k] += (tr[2] - this.CB[k]) * kc;
            }
          }
          // 長さを保つ
          let ex = x - X[k - 1], ey = y - Y[k - 1]; const d = Math.sqrt(ex * ex + ey * ey) || 1;
          x = X[k - 1] + ex / d * L; y = Y[k - 1] + ey * L / d;
          // 頭との衝突
          // 頭の上半分は丸みに沿わせる
          X[k] = x; Y[k] = y;
          // 染まる（根元から毛先へ）
          if (dyeActive && now > this.dyeT[s] + i * 70) {
            this.CR[k] += (tr[0] - this.CR[k]) * .07; this.CG[k] += (tr[1] - this.CG[k]) * .07; this.CB[k] += (tr[2] - this.CB[k]) * .07;
          }
        }
        if (dyeActive) { this.CR[b] = this.CR[b + 2]; this.CG[b] = this.CG[b + 2]; this.CB[b] = this.CB[b + 2]; this.CR[b + 1] = this.CR[b + 2]; this.CG[b + 1] = this.CG[b + 2]; this.CB[b + 1] = this.CB[b + 2]; }
        // 切る／伸ばす
        if (this.len[s] > 3 && Y[b + this.len[s] - 1] > cut) {
          const k = b + this.len[s] - 1;
          if (!silent && this.clips.length < 1400) this.clips.push({ x: (X[k] + X[k - 1]) / 2, y: (Y[k] + Y[k - 1]) / 2, a: Math.atan2(Y[k] - Y[k - 1], X[k] - X[k - 1]), l: L * (.6 + Math.random() * .5), vx: (X[k] - PX[k]) * .5 + (Math.random() - .5) * 1.2, vy: Math.random() * .6, va: (Math.random() - .5) * .2, c: [this.CR[k], this.CG[k], this.CB[k]], rest: false, f: this.floorY - Math.random() * 16 * this.scale });
          this.len[s]--;
        } else if (this.len[s] < N && Y[b + this.len[s] - 1] + L < cut - 4) {
          const k = b + this.len[s];
          X[k] = PX[k] = X[k - 1]; Y[k] = PY[k] = Y[k - 1] + L * .6;
          this.CR[k] = this.CR[k - 1]; this.CG[k] = this.CG[k - 1]; this.CB[k] = this.CB[k - 1];
          this.len[s]++;
        }
      }
      // 平均色（頭の下地）
      for (let i = 0; i < 3; i++) this.avg[i] = lerp(this.avg[i], tr[i], .02);
      // 切った毛
      const cg = .25 * this.scale;
      for (const c of this.clips) {
        if (c.rest) continue;
        c.vy += cg; c.vx *= .97; c.vy *= .96; c.x += c.vx; c.y += c.vy; c.a += c.va;
        if (c.y >= c.f) { c.y = c.f; c.rest = true; c.a = (Math.random() - .5) * .5 + (Math.random() < .5 ? 0 : Math.PI); }
      }
      if (cut > this.H && this.clips.length) this.clips = this.clips.filter(c => !c.rest || Math.random() > .04);
    }
    draw(now) {
      const ctx = this.ctx, { W, H, N, X, Y, hx, hy, rx, ry } = this;
      ctx.clearRect(0, 0, W, H);
      // 体（首とクロス）
      const a = this.avg;
      ctx.save();
      const neckW = rx * .52;
      const ng = ctx.createLinearGradient(hx - neckW, 0, hx + neckW, 0);
      ng.addColorStop(0, '#a77f66'); ng.addColorStop(.5, '#d2ae93'); ng.addColorStop(1, '#a77f66');
      ctx.fillStyle = ng; ctx.fillRect(hx - neckW, hy + ry * .4, neckW * 2, ry * 1.2);
      const sy = hy + ry * 1.38;
      ctx.beginPath();
      ctx.moveTo(hx - neckW * 1.25, sy - ry * .08);
      ctx.bezierCurveTo(hx - rx * 1.6, sy - ry * .02, hx - rx * 2.25, sy + ry * .22, hx - rx * 2.55, sy + ry * 1.1);
      ctx.lineTo(hx - rx * 2.9, H + 4); ctx.lineTo(hx + rx * 2.9, H + 4); ctx.lineTo(hx + rx * 2.55, sy + ry * 1.1);
      ctx.bezierCurveTo(hx + rx * 2.25, sy + ry * .22, hx + rx * 1.6, sy - ry * .02, hx + neckW * 1.25, sy - ry * .08);
      ctx.quadraticCurveTo(hx, sy + ry * .12, hx - neckW * 1.25, sy - ry * .08);
      const cg = ctx.createLinearGradient(hx - rx * 2.6, 0, hx + rx * 2.6, 0);
      cg.addColorStop(0, '#cfc6b6'); cg.addColorStop(.35, '#f4efe6'); cg.addColorStop(.6, '#ebe4d8'); cg.addColorStop(1, '#bdb3a2');
      ctx.fillStyle = cg; ctx.fill();
      ctx.strokeStyle = 'rgba(120,105,85,.22)'; ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(hx + i * rx * .55, sy + ry * .5); ctx.quadraticCurveTo(hx + i * rx * .75, sy + ry * 1.5, hx + i * rx * .9, H); ctx.stroke(); }
      // 頭の下地
      ctx.beginPath(); ctx.ellipse(hx, hy, rx * 1.0, ry * 1.0, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${a[0] * .5 | 0},${a[1] * .5 | 0},${a[2] * .5 | 0})`; ctx.fill();
      ctx.restore();

      // 髪：色ごとにまとめて描く
      const B = this.buckets; for (const v of B.values()) v.length = 0;
      const tx = this._tx || (this._tx = new Float32Array(16)), ty = this._ty || (this._ty = new Float32Array(16));
      const band1 = hy - ry * .28, bw1 = 1 / (ry * .2), band2 = hy + ry * 1.5, bw2 = 1 / (ry * .5);
      const t = now * .001;
      const order = this.order;
      for (let oi = 0; oi < order.length; oi++) {
        const s = order[oi]; const b = s * N, len = this.len[s], m = this.messy[s], L = this.sl[s];
        const amp = 3.2 * this.scale * m, ph = this.ph[s];
        for (let i = 0; i < len; i++) {
          const k = b + i; let x = X[k], y = Y[k];
          if (i > 1 && amp > .2) {
            const j = i < len - 1 ? k + 1 : k, h = i < len - 1 ? k : k - 1;
            const sx = X[j] - X[h], sy2 = Y[j] - Y[h], dl = Math.hypot(sx, sy2) || 1;
            const o = Math.sin(i * 1.25 + ph + t * .4) * amp * Math.pow(i / N, .8);
            x += -sy2 / dl * o; y += sx / dl * o;
          }
          tx[i] = x; ty[i] = y;
        }
        const lay = this.layer[s], tn = this.tone[s] * (lay ? 1 : .7);
        const gloss = (1 - m) * .9 + .1;
        let cur = -1, arr = null;
        for (let i = 1; i < len - 1; i++) {
          const k = b + i, y = ty[i];
          const d1 = (y - band1) * bw1, d2 = (y - band2) * bw2;
          const sh = (Math.exp(-d1 * d1) * .55 + Math.exp(-d2 * d2) * .22) * gloss * (lay ? 1 : .5);
          let r = this.CR[k] * tn, gg = this.CG[k] * tn, bb = this.CB[k] * tn;
          r += (250 - r) * sh; gg += (236 - gg) * sh; bb += (214 - bb) * sh;
          const key = (lay << 15) | ((Math.min(255, r) >> 3) << 10) | ((Math.min(255, gg) >> 3) << 5) | (Math.min(255, bb) >> 3);
          const sx = i === 1 ? tx[0] : (tx[i - 1] + tx[i]) / 2, sy = i === 1 ? ty[0] : (ty[i - 1] + ty[i]) / 2;
          const ex = i === len - 2 ? tx[len - 1] : (tx[i] + tx[i + 1]) / 2, ey = i === len - 2 ? ty[len - 1] : (ty[i] + ty[i + 1]) / 2;
          if (key !== cur) { cur = key; arr = B.get(key); if (!arr) { arr = []; B.set(key, arr); } arr.push(0, sx, sy); }
          arr.push(1, tx[i], ty[i], ex, ey);
        }
      }
      ctx.lineCap = 'round';
      for (const lay of [0, 1]) {
        ctx.lineWidth = (lay ? .95 : 1.5) * Math.max(.85, this.scale);
        ctx.globalAlpha = lay ? .78 : .6;
        for (const [key, arr] of B) {
          if ((key >> 15) !== lay || !arr.length) continue;
          ctx.strokeStyle = `rgb(${((key >> 10) & 31) << 3},${((key >> 5) & 31) << 3},${(key & 31) << 3})`;
          ctx.beginPath();
          for (let i = 0; i < arr.length;) {
            if (arr[i] === 0) { ctx.moveTo(arr[i + 1], arr[i + 2]); i += 3; }
            else { ctx.quadraticCurveTo(arr[i + 1], arr[i + 2], arr[i + 3], arr[i + 4]); i += 5; }
          }
          ctx.stroke();
        }
      }
      // 切った毛
      if (this.clips.length) {
        ctx.globalAlpha = .85; ctx.lineWidth = 1;
        for (const c of this.clips) {
          ctx.strokeStyle = `rgb(${c.c[0] * .9 | 0},${c.c[1] * .9 | 0},${c.c[2] * .9 | 0})`;
          const ca = Math.cos(c.a) * c.l * .5, sa = Math.sin(c.a) * c.l * .5;
          ctx.beginPath(); ctx.moveTo(c.x - ca, c.y - sa); ctx.lineTo(c.x + ca, c.y + sa); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    frame(now) {
      const t0 = performance.now();
      const dt = this.lastNow ? now - this.lastNow : 16.7; this.lastNow = now;
      const n = dt > 26 ? 2 : 1;
      for (let i = 0; i < n; i++) this.step(now);
      this.draw(now);
      // 重い端末では本数を減らす
      if (++this.frames > 20 && this.frames < 140) {
        this.slow = lerp(this.slow, performance.now() - t0, .1);
        if (this.frames === 139 && this.slow > 13 && this.S > 400) { this.S = Math.round(this.S * .65); this.order = this.order.filter(s => s < this.S); }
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

  // 色のチップ
  const chips = $('#chips');
  chips.innerHTML = COLORS.map((c, i) => `<li><button type="button" class="chip" data-i="${i}" aria-pressed="false"><i style="--c:${c.hex}"></i><span><em>${c.la}</em>${c.ja}</span></button></li>`).join('');
  function setColor(i, from) {
    state.color = i;
    $$('.chip').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)));
    const c = COLORS[i];
    $('#fvColorNote').innerHTML = `<b>${c.ja}</b><span>${c.tone}</span><span>${c.mood}</span>`;
    if (from !== 'init') hair.dye(c.hex, performance.now(), reduce);
    if (reduce && from !== 'init') hair.draw(performance.now());
    syncReserve();
  }
  chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) setColor(Number(b.dataset.i)); });

  // くし
  function local(e, el) { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; }
  const glass = canvas.parentElement;
  if (!reduce) {
    glass.addEventListener('pointermove', e => {
      const [x, y] = local(e, glass);
      hair.combAt(x, y);
      if (e.pointerType === 'mouse') {
        const dx = hair.ptr.x - hair.ptr.px, dy = hair.ptr.y - hair.ptr.py;
        const ang = clamp(Math.atan2(dy, Math.abs(dx) + 6) * .6, -.7, .7);
        comb.style.transform = `translate(${x}px,${y}px) translate(-50%,-30%) rotate(${ang}rad)`;
        mirror.classList.add('is-combing');
      }
    });
    glass.addEventListener('pointerleave', () => { hair.ptr.on = false; mirror.classList.remove('is-combing'); });
    glass.addEventListener('touchmove', e => { const t = e.touches[0]; if (!t) return; const [x, y] = local(t, glass); hair.combAt(x, y); }, { passive: true });
    glass.addEventListener('touchend', () => { hair.ptr.on = false; });
  }

  // 開幕：自動でひとすじ、とかして見せる
  function autoComb(now) {
    const t = (now - hair.t0 - 1500) / 1500;
    if (t < 0 || hair.autoDone) return;
    if (t > 1 || hair.userTouched) { hair.autoDone = true; if (!hair.userTouched) hair.ptr.on = false; mirror.classList.remove('is-auto'); if (!hair.userTouched) mirror.classList.remove('is-combing'); return; }
    const e = easeIO(t);
    const x = hair.hx + Math.sin(e * Math.PI * 1.5) * hair.rx * .9;
    const y = hair.hy - hair.ry * .2 + e * (hair.Lmax * .95);
    hair.combAt(x, y);
    if (fine) { comb.style.transform = `translate(${x}px,${y}px) translate(-50%,-30%) rotate(${Math.cos(e * Math.PI * 1.5) * .35}rad)`; mirror.classList.add('is-combing', 'is-auto'); }
  }
  glass.addEventListener('pointerdown', () => { hair.userTouched = true; mirror.classList.remove('is-auto'); });
  glass.addEventListener('pointermove', () => { if (performance.now() - hair.t0 > 600) hair.userTouched = true; });

  // スクロール：長さを切る
  const ruler = $$('#ruler li');
  function readScroll() {
    const r = fv.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    fvP = clamp(-r.top / span);
    const k = easeIO(seg(fvP, .06, .86));
    const start = hair.ry0[0] !== undefined ? hair.hy - hair.ry + hair.Lmax + 30 : hair.H;
    hair.cutY = (k <= 0 || reduce) ? 1e9 : lerp(Math.min(hair.H + 10, start), hair.bobY, k);
    const shown = k > 0 && k < 1.01;
    cutline.style.transform = `translateY(${Math.min(hair.H - 2, hair.cutY)}px)`;
    cutline.classList.toggle('is-on', shown && fvP < .995);
    const len = fvP < .3 ? 0 : fvP < .62 ? 1 : 2;
    if (len !== lastLen) {
      lastLen = len;
      ruler.forEach(li => li.classList.toggle('is-on', Number(li.dataset.len) === len));
      cutLabel.textContent = ['ロング', 'ミディアム', 'ボブ'][len] + 'へ';
      state.len = [2, 1, 0][len];
      syncKarteLen(); syncReserve();
    }
    const v = scrollY - lastScroll; lastScroll = scrollY;
    if (Math.abs(v) > 2) { mirror.classList.remove('is-combing'); hair.ptr.on = false; }
    hair.wind = clamp(v * .004, -.25, .25);
    stage.style.setProperty('--p', fvP.toFixed(3));
  }

  // ループ
  let raf = 0;
  const instances = [];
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
  instances.push(hair);
  const io = new IntersectionObserver(es => es.forEach(e => { const h = instances.find(x => x.cv === e.target); if (h) { h.visible = e.isIntersecting; if (reduce && h.visible) h.draw(0); } kick(); }), { rootMargin: '80px' });
  io.observe(canvas);
  document.addEventListener('visibilitychange', kick);
  addEventListener('scroll', () => { readScroll(); kick(); if (reduce) { hair.step(0, true); hair.draw(0); } }, { passive: true });
  let rT = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      if (Math.abs(innerWidth - lastW) < 2 && window.innerWidth < 760) return; // モバイルのアドレスバー伸縮は無視
      lastW = innerWidth;
      instances.forEach(h => { const tgt = h.target; h.o.intro = false; h.build(); h.target = tgt; h.dye(rgbHex(tgt), 0, true); h.draw(performance.now()); });
      readScroll();
    }, 200);
  });
  const rgbHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

  /* =========================================================
     診断
     ========================================================= */
  const QUESTIONS = [
    { q: '手首の内側、血管は何色に見えますか？', a: [['青や紫っぽい', { olive: 2, rose: 1 }], ['緑っぽい', { chestnut: 2, milktea: 1 }], ['どちらとも言えない', { cocoa: 1, rose: 1, milktea: 1 }]] },
    { q: 'いちばんよく着る服の色は？', a: [['白・グレー・紺', { olive: 1, cocoa: 1 }], ['生成り・茶・カーキ', { chestnut: 2 }], ['くすんだピンク・ボルドー', { rose: 2 }]] },
    { q: '髪の色で、いちばん大事なことは？', a: [['伸びても根元が目立たない', { cocoa: 2, chestnut: 1 }], ['光に透けるような軽さ', { milktea: 2, olive: 1 }], ['季節ごとに変えて楽しむ', { rose: 1, milktea: 1 }]] }
  ];
  const quiz = $('#quiz'), result = $('#result');
  let qi = 0, score = {};
  let mini = null;
  function renderQuiz() {
    if (qi >= QUESTIONS.length) return showResult();
    const Q = QUESTIONS[qi];
    quiz.innerHTML = `<p class="quiz-step"><span>${qi + 1}</span>／3</p><h3 class="quiz-q">${Q.q}</h3><div class="quiz-opts">${Q.a.map((a, i) => `<button type="button" class="quiz-opt" data-a="${i}"><span class="quiz-mark">${'いろは'[i]}</span>${a[0]}</button>`).join('')}</div>${qi ? '<button type="button" class="text-btn" data-back>ひとつ前へ戻る</button>' : ''}`;
  }
  const hist = [];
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
    result.hidden = false; result.dataset.i = best;
    if (mini) { mini.dye(c.hex, performance.now(), reduce); if (reduce) mini.draw(0); }
    result.classList.remove('is-in'); void result.offsetWidth; result.classList.add('is-in');
  }
  $('#resRetry').addEventListener('click', () => { qi = 0; score = {}; hist.length = 0; result.hidden = true; renderQuiz(); if (mini) { mini.dye(NATURAL, performance.now(), reduce); if (reduce) mini.draw(0); } $('.quiz-opt', quiz).focus(); });
  $('#resReserve').addEventListener('click', () => { setColor(Number(result.dataset.i)); });
  renderQuiz();
  const miniCanvas = $('#miniCanvas');
  mini = new Hair(miniCanvas, { count: 900, countSm: 650, intro: false, cut: false, fixedLen: 1 });
  instances.push(mini);
  mini.visible = false;
  io.observe(miniCanvas);
  if (!reduce) miniCanvas.parentElement.addEventListener('pointermove', e => { const [x, y] = local(e, miniCanvas.parentElement); mini.combAt(x, y); });
  if (!reduce) miniCanvas.parentElement.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) { const [x, y] = local(t, miniCanvas.parentElement); mini.combAt(x, y); } }, { passive: true });
  miniCanvas.parentElement.addEventListener('pointerleave', () => { mini.ptr.on = false; });

  /* =========================================================
     カラー見本帳
     ========================================================= */
  $('#palRows').innerHTML = COLORS.map((c, i) => `<tr>
    <th scope="row"><span class="dot" style="--c:${c.hex}"></span><span class="pal-name">${c.ja}<em>${c.la}</em></span></th>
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
  $('#optStaff').innerHTML = STAFF.map((s, i) => `<label><input type="radio" name="kstaff" value="${i}" ${i === 0 ? 'checked' : ''}><span>${s.name}<small>${s.price ? '+' + yen(s.price) : '—'}</small></span></label>`).join('');
  function quote() {
    const m = MENUS[state.menu], l = LENGTHS[state.len];
    let price = m.price + l.price + STAFF[state.staff].price, time = m.time + (m.id === 'cut' ? 0 : l.time);
    state.adds.forEach(i => { const a = ADDS[i]; if (a.needColor && !m.color) return; price += a.price; time += a.time; });
    return { price, time };
  }
  function updateKarte() {
    const m = MENUS[state.menu];
    $$('input[name=kadd]').forEach(inp => { const a = ADDS[inp.value]; const dis = a.needColor && !m.color; inp.disabled = dis; inp.closest('label').classList.toggle('is-off', dis); });
    const { price, time } = quote();
    const pe = $('#kPrice'); pe.textContent = yen(price);
    pe.classList.remove('pop'); void pe.offsetWidth; pe.classList.add('pop');
    $('#kTime').textContent = '約' + time + '分';
    const end = 600 + time; const hh = Math.floor(end / 60), mm = String(end % 60).padStart(2, '0');
    $('#kEnd').textContent = `10:00に始めると、${hh}:${mm}ごろ仕上がります。` + (end > 18 * 60 ? '（平日は18時までに入店を）' : '');
    syncReserve();
  }
  let karteReady = false;
  function syncKarteLen() { const r = $(`input[name=klen][value="${state.len}"]`); if (r) r.checked = true; if (karteReady) updateKarte(); }
  $('#karte').addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'kmenu') state.menu = Number(t.value);
    if (t.name === 'klen') state.len = Number(t.value);
    if (t.name === 'kstaff') state.staff = Number(t.value);
    if (t.name === 'kadd') t.checked ? state.adds.add(Number(t.value)) : state.adds.delete(Number(t.value));
    updateKarte();
  });
  $('#karte').addEventListener('submit', e => e.preventDefault());

  /* =========================================================
     予約フォーム
     ========================================================= */
  const fMenu = $('#fMenu'), fColor = $('#fColor'), fStaff = $('#fStaff');
  fMenu.innerHTML = MENUS.map((m, i) => `<option value="${i}">${m.name}（${yen(m.price)}〜）</option>`).join('');
  fColor.innerHTML = '<option value="-1">色は当日相談</option>' + COLORS.map((c, i) => `<option value="${i}">${c.ja}</option>`).join('');
  fStaff.innerHTML = STAFF.map((s, i) => `<option value="${i}">${s.name}</option>`).join('');
  function syncReserve() {
    if (!fMenu) return;
    fMenu.value = state.menu; fColor.value = state.color; fStaff.value = state.staff;
    const c = COLORS[state.color];
    $('#rsSwatch').style.background = c.hex;
    $('#rsColor').textContent = c.ja;
    const q = karteReady ? quote() : { price: MENUS[state.menu].price };
    $('#rsMenu').textContent = `${MENUS[state.menu].name}／${LENGTHS[state.len].name}／${STAFF[state.staff].name}　${yen(q.price)}`;
  }
  fMenu.addEventListener('change', () => { state.menu = Number(fMenu.value); const r = $(`input[name=kmenu][value="${state.menu}"]`); if (r) r.checked = true; updateKarte(); });
  fStaff.addEventListener('change', () => { state.staff = Number(fStaff.value); const r = $(`input[name=kstaff][value="${state.staff}"]`); if (r) r.checked = true; updateKarte(); });
  fColor.addEventListener('change', () => { const v = Number(fColor.value); if (v >= 0) setColor(v); });
  const fDate = $('#fDate');
  const dAfter = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  fDate.min = dAfter(1); fDate.max = dAfter(60);
  $('#reserveForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#fError'); err.textContent = '';
    const name = $('#fName').value.trim(), tel = $('#fTel').value.trim(), date = fDate.value, time = $('#fTime').value;
    if (!date) return (err.textContent = 'ご希望日を選んでください。', fDate.focus());
    if (new Date(date + 'T12:00').getDay() === 2) return (err.textContent = '火曜日は定休日です。別の日をお選びください。', fDate.focus());
    if (!time) return (err.textContent = '時間を選んでください。', $('#fTime').focus());
    if (!name) return (err.textContent = 'お名前を入力してください。', $('#fName').focus());
    if (!/^[0-9０-９\-－ ]{10,14}$/.test(tel)) return (err.textContent = '電話番号を数字で入力してください。', $('#fTel').focus());
    const q = quote(), done = $('#fDone');
    done.hidden = false;
    done.innerHTML = `<b>${name} 様、ありがとうございます。</b><br>${date.replace(/-/g, '/')} ${time}〜　${MENUS[state.menu].name}（${LENGTHS[state.len].name}）／${fColor.value >= 0 ? COLORS[fColor.value].ja : '色は当日相談'}／${STAFF[state.staff].name}　目安 ${yen(q.price)}・約${q.time}分<br><small>これはデザインサンプルのため、実際には送信・予約されません。</small>`;
  });

  karteReady = true; updateKarte();
  setColor(0, 'init');
  // 最初の色：開幕の後にソフトチェスナットへ染める
  if (reduce) { hair.dye(COLORS[0].hex, 0, true); hair.draw(0); mini.draw(0); }
  else setTimeout(() => hair.dye(COLORS[0].hex), 900);

  readScroll();
  kick();

  /* ---------- ヘッダー・ナビ・下部ドック ---------- */
  const header = $('#header'), dock = $('#dock'), menuBtn = $('#menuBtn'), gnav = $('#gnav');
  const onScroll = () => {
    const past = scrollY > fv.offsetHeight - innerHeight * .9;
    header.classList.toggle('is-solid', scrollY > 40);
    dock.classList.toggle('is-on', past && !$('#reserve').contains(document.elementFromPoint(innerWidth / 2, innerHeight - 30)));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  menuBtn.addEventListener('click', () => { const o = menuBtn.getAttribute('aria-expanded') !== 'true'; menuBtn.setAttribute('aria-expanded', String(o)); menuBtn.setAttribute('aria-label', o ? 'メニューを閉じる' : 'メニューを開く'); document.body.classList.toggle('nav-open', o); });
  gnav.addEventListener('click', e => { if (e.target.closest('a')) { menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('nav-open'); } });

  // 見出し・写真の出現（要素ごとに変える：写真は幕が上がる）
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.len-item, .pal-photo, .person figure, .first-intro figure, .access-photo, .timeline li, .h2').forEach(el => { el.classList.add('rv'); rv.observe(el); });
})();
