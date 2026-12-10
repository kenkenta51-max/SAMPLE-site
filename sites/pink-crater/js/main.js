/* PINK CRATER — 月面（いちご×カカオ）の物理演算と、ページの操作 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  const PAL = {
    pink: ['#f2729f', '#f590b4', '#e25a8c', '#f8b3cb'],
    choco: ['#4a261d', '#3a1d16', '#62342a', '#7b4632'],
    cream: '#fff2e6'
  };
  const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  /* =========================================================
     Moon：二層の地面（上：いちご／下：カカオ）に円すいチョコが落ち、
     クレーターを掘り、粒が飛び散って積もる。
     ========================================================= */
  class Moon {
    constructor(canvas, o) {
      this.c = canvas;
      this.x = canvas.getContext('2d');
      this.t = document.createElement('canvas');
      this.tx = this.t.getContext('2d', { willReadFrequently: true });
      this.o = Object.assign({
        sky: PAL.cream, cw: 2, splash: 1, coneScale: 1, auto: true, autoGap: [3800, 6400], autoRange: [.5, .95],
        maxParts: 2200, maxStuck: 7, minSurf: .4, halftone: false, intro: [], pre: [], preStuck: [],
        ground: (x, W, H) => H * .7, crust: (W, H) => H * .12, zig: [20, 40, 7, 15], ghost: false, onImpact: null, rings: true
      }, o);
      this.parts = []; this.cones = []; this.stuck = []; this.rings = [];
      this.shake = 0; this.quake = 0; this.lastUser = -1e9; this.nextAuto = 0;
      this.ptr = { x: -999, y: -999, inside: false, vx: 0 };
      this.palette = [...PAL.pink, ...PAL.choco, PAL.cream];
      this.palRGB = this.palette.map(hexRGB);
      this.running = false; this.visible = true; this.t0 = performance.now(); this.introQ = [];
      this.extraPal = [];
    }

    addColors(list) {
      list.forEach(c => { if (!this.palette.includes(c)) { this.palette.push(c); this.palRGB.push(hexRGB(c)); } });
    }

    size() {
      const r = this.c.getBoundingClientRect();
      this.W = Math.max(1, Math.round(r.width)); this.H = Math.max(1, Math.round(r.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, this.W < 700 ? 2 : 1.75);
      for (const cv of [this.c, this.t]) { cv.width = Math.round(this.W * this.dpr); cv.height = Math.round(this.H * this.dpr); }
      this.x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.tx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.cols = Math.ceil(this.W / this.o.cw) + 1;
      this.minY = this.H * this.o.minSurf;
    }

    /* 地面をつくる（ギザギザの境目つき） */
    build(opts = {}) {
      this.size();
      const { W, H, o } = this, cw = o.cw;
      this.surf = new Float32Array(this.cols);
      this.bnd = new Float32Array(this.cols);
      this.floor = new Float32Array(this.cols);
      // 大きな円すいの足元は掘らない
      this.guard = null;
      for (let i = 0; i < this.cols; i++) this.surf[i] = o.ground(i * cw, W, H);
      // 境目：円すいの稜線のようなギザギザ
      const crust = o.crust(W, H);
      const pts = []; let x = -10, up = true;
      while (x < W + 60) { pts.push([x, (up ? -1 : 1) * rnd(o.zig[2], o.zig[3])]); x += rnd(o.zig[0], o.zig[1]) / 2; up = !up; }
      let k = 0;
      for (let i = 0; i < this.cols; i++) {
        const xx = i * cw;
        while (k < pts.length - 2 && pts[k + 1][0] < xx) k++;
        const a = pts[k], b = pts[k + 1], f = (xx - a[0]) / (b[0] - a[0]);
        this.bnd[i] = this.surf[i] + crust + a[1] + (b[1] - a[1]) * f;
        this.floor[i] = Math.min(H - 8, this.surf[i] + crust * (this.o.floorK || 1.9));
      }
      const t = this.tx;
      t.clearRect(0, 0, W, H);
      // いちご層
      const path = (top, bot) => {
        t.beginPath(); t.moveTo(0, top[0]);
        for (let i = 1; i < this.cols; i++) t.lineTo(i * cw, top[i]);
        if (bot) { for (let i = this.cols - 1; i >= 0; i--) t.lineTo(i * cw, bot[i]); }
        else { t.lineTo(W, H + 2); t.lineTo(0, H + 2); }
        t.closePath();
      };
      path(this.surf, this.bnd); t.fillStyle = PAL.pink[0]; t.fill();
      t.save(); t.clip();
      for (let n = 0, N = W * (crust + 20) / 260; n < N; n++) {
        const xx = Math.random() * W, i = (xx / cw) | 0, yy = rnd(this.surf[i], this.bnd[i]);
        t.fillStyle = Math.random() < .55 ? PAL.pink[1] : (Math.random() < .5 ? PAL.pink[2] : PAL.pink[3]);
        const s = rnd(1.5, 3.5); t.fillRect(xx, yy, s, s);
      }
      if (o.relief) {
        // 写真の月面に寄せる：奥へ向かう陰影と、小さなクレーターの凹み
        let top = H, bot = 0;
        for (let i = 0; i < this.cols; i++) { top = Math.min(top, this.surf[i]); bot = Math.max(bot, this.bnd[i]); }
        const g = t.createLinearGradient(0, top, 0, bot);
        g.addColorStop(0, 'rgba(120,40,70,.28)'); g.addColorStop(.35, 'rgba(120,40,70,0)'); g.addColorStop(1, 'rgba(70,20,30,.22)');
        t.fillStyle = g; t.fillRect(0, top, W, bot - top);
        for (let n = 0, N = W / 34; n < N; n++) {
          const xx = Math.random() * W, i = Math.min(this.cols - 1, (xx / cw) | 0);
          const yy = rnd(this.surf[i] + 10, this.bnd[i] - 4), r = rnd(4, 15), ry = r * rnd(.32, .45);
          t.beginPath(); t.ellipse(xx, yy, r, ry, 0, 0, Math.PI * 2); t.fillStyle = 'rgba(140,38,78,.34)'; t.fill();
          t.beginPath(); t.ellipse(xx, yy + ry * .35, r * .8, ry * .6, 0, Math.PI, Math.PI * 2); t.fillStyle = 'rgba(90,22,45,.3)'; t.fill();
          t.beginPath(); t.ellipse(xx, yy + ry * .15, r * 1.05, ry * 1.05, 0, .15, Math.PI - .15); t.strokeStyle = 'rgba(255,214,228,.45)'; t.lineWidth = 1.2; t.stroke();
        }
      }
      t.restore();
      // カカオ層
      path(this.bnd, null); t.fillStyle = o.chocoFill || PAL.choco[0]; t.fill();
      t.save(); t.clip();
      t.lineWidth = 2;
      for (let s = 1; s < 6; s++) {
        t.strokeStyle = s % 2 ? 'rgba(30,12,8,.35)' : 'rgba(123,70,50,.35)';
        t.beginPath();
        for (let i = 0; i < this.cols; i += 4) { const yy = this.bnd[i] + s * 26 + Math.sin(i * .02 + s) * 6; i ? t.lineTo(i * cw, yy) : t.moveTo(0, yy); }
        t.stroke();
      }
      for (let n = 0, N = W * H / 900; n < N; n++) {
        const xx = Math.random() * W, i = (xx / cw) | 0, yy = rnd(this.bnd[i], H);
        t.fillStyle = Math.random() < .5 ? PAL.choco[2] : PAL.choco[1];
        const s = rnd(1.5, 3); t.fillRect(xx, yy, s, s);
      }
      t.restore();
      // 地表のハイライト
      t.beginPath(); t.moveTo(0, this.surf[0] + 1);
      for (let i = 1; i < this.cols; i++) t.lineTo(i * cw, this.surf[i] + 1);
      t.strokeStyle = 'rgba(255,242,230,.55)'; t.lineWidth = 2; t.stroke();

      // 空
      this.sky = document.createElement('canvas');
      this.sky.width = this.c.width; this.sky.height = this.c.height;
      const s = this.sky.getContext('2d'); s.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (o.sky) { s.fillStyle = o.sky; s.fillRect(0, 0, W, H); }
      if (o.halftone) {
        s.fillStyle = 'rgba(242,114,159,.5)';
        const hz = typeof o.halftone === 'function' ? o.halftone(W, H) : { cx: W * .98, cy: H * .12, R: Math.min(W * .6, H), y0: 92, y1: H * .75 };
        const { cx, cy, R } = hz, g = W < 700 ? 13 : 16;
        for (let y = hz.y0; y < hz.y1; y += g) for (let x = (y / g % 2) * g / 2; x < W; x += g) {
          const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue;
          const r = (1 - d) * g * .3; if (r < .5) continue;
          s.beginPath(); s.arc(x, y, r, 0, 7); s.fill();
        }
      }
      if (o.farRidge) o.farRidge(s, W, H);
      this.parts.length = 0; this.cones.length = 0; this.rings.length = 0;
      if (!opts.keepStuck) this.stuck.length = 0;
      // 最初からあるクレーターと、刺さったままのコーン
      o.pre.forEach(p => this.impactAt(p.x * W, p.R * (W < 700 ? .7 : 1), 0, true));
      this.settle(400);
      o.preStuck.forEach(p => { const x0 = p.x * W, i = this.col(x0); this.stuck.push({ x: x0, y: this.surf[i] + 12 * p.s, rot: p.rot, s: p.s * o.coneScale, born: -1, keep: !!p.keep }); });
    }

    col(x) { return clamp((x / this.o.cw) | 0, 0, this.cols - 1); }
    surfAt(x) { return this.surf[this.col(x)]; }

    nearest(r, g, b) {
      let best = 0, bd = 1e9;
      for (let i = 0; i < this.palRGB.length; i++) {
        const p = this.palRGB[i], d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    /* クレーターを掘り、掘った土を粒にして飛ばす */
    impactAt(cx, R, power, silent) {
      const { o } = this, cw = o.cw, dpr = this.dpr;
      const i0 = this.col(cx - R), i1 = this.col(cx + R), ic = this.col(cx);
      const s0 = this.surf[ic], D = R * .5;
      let top = 1e9; for (let i = i0; i <= i1; i++) top = Math.min(top, this.surf[i]);
      const bottom = s0 + D + 2;
      const sx = Math.floor(i0 * cw * dpr), sy = Math.floor(top * dpr);
      const sw = Math.max(1, Math.ceil((i1 - i0 + 1) * cw * dpr)), sh = Math.max(1, Math.ceil((bottom - top) * dpr));
      let img = null;
      try { img = this.tx.getImageData(sx, sy, sw, sh); } catch (e) { img = null; }
      let area = 0;
      for (let i = i0; i <= i1; i++) { const dx = (i * cw - cx) / R; if (Math.abs(dx) < 1) area += Math.max(0, s0 + D * (1 - dx * dx) - this.surf[i]); }
      const budget = Math.min(silent ? 260 : (this.W < 700 ? 300 : 520), this.o.maxParts - this.parts.length);
      const prob = clamp(budget / Math.max(1, area * cw / 6), 0, 1);
      const pw = (silent ? .7 : .55 + power * .09) * o.splash;
      for (let i = i0; i <= i1; i++) {
        const dx = (i * cw + cw / 2 - cx) / R; if (Math.abs(dx) >= 1) continue;
        const b = Math.min(s0 + D * (1 - dx * dx), this.floor[i]);
        if (this.guard && this.guard(i * cw)) continue;
        if (this.surf[i] >= b) continue;
        for (let y = this.surf[i]; y < b; y += 3) {
          if (Math.random() > prob) continue;
          let ci = y > this.bnd[i] ? 4 : 0;
          if (img) {
            const px = Math.floor((i - i0) * cw * dpr + 1), py = Math.floor((y - top) * dpr + 1);
            const idx = (clamp(py, 0, sh - 1) * sw + clamp(px, 0, sw - 1)) * 4;
            if (img.data[idx + 3] > 60) ci = this.nearest(img.data[idx], img.data[idx + 1], img.data[idx + 2]);
          }
          const dir = dx === 0 ? (Math.random() < .5 ? -1 : 1) : Math.sign(dx);
          const near = 1 - Math.abs(dx) * .45;
          this.parts.push({
            x: i * cw + rnd(0, cw), y: y - 1,
            vx: dir * rnd(.6, 3.6) * pw + dx * 1.2 * pw,
            vy: -rnd(2.4, 7.2) * pw * near,
            s: Math.random() < .25 ? 3 : 2, c: ci
          });
        }
        this.tx.clearRect(i * cw, this.surf[i] - 2, cw, b - this.surf[i] + 2);
        this.surf[i] = b;
      }
      if (!silent && o.rings) for (let k = 0; k < 3; k++) this.rings.push({ x: cx, y: s0, r: R * .4, max: R * (2.4 + k * 1.1), v: 2.6 + k * .4 + power * .12, a: 1, delay: k * 9 });
      return { s0, D };
    }

    /* 円すいチョコを落とす */
    drop(x, y, s = 1, vy = 2) {
      if (this.cones.length > 12) return;
      const sc = s * this.o.coneScale;
      // 大きな円すいの上には落とさず、すぐ横にずらす
      for (const k of this.stuck) if (k.keep) {
        const half = 22 * k.s + 22 * sc;
        if (Math.abs(x - k.x) < half) x = k.x + (x < k.x ? -1 : 1) * (half + 4);
      }
      this.cones.push({ x, y: y == null ? (this.o.spawnY ? this.o.spawnY() : -4) : y, age: 0, vy, vx: rnd(-.25, .25), rot: rnd(-.35, .35), vr: rnd(-.015, .015), s: sc });
      this.wake();
    }

    rain(colors, n, size = [2, 4]) {
      for (let k = 0; k < n; k++) {
        const ci = this.palette.indexOf(colors[(Math.random() * colors.length) | 0]);
        this.parts.push({ x: rnd(this.W * .14, this.W * .86), y: rnd(-this.H * .25, 0), vx: rnd(-.4, .4), vy: rnd(0, 1.5), s: Math.round(rnd(size[0], size[1])), c: ci });
      }
      this.wake();
    }

    deposit(p) {
      const cw = this.o.cw;
      let i = this.col(p.x);
      for (let k = 0; k < 8; k++) {
        const l = i > 0 ? this.surf[i - 1] : -1, r = i < this.cols - 1 ? this.surf[i + 1] : -1, here = this.surf[i];
        const lo = l > r ? i - 1 : i + 1, lv = Math.max(l, r);
        if (lv > here + cw * 1.1) i = lo; else break;
      }
      const w = Math.max(1, Math.round(p.s / cw));
      if (this.surf[i] - p.s < this.minY) return;
      this.tx.fillStyle = this.palette[p.c];
      for (let j = 0; j < w && i + j < this.cols; j++) {
        const ii = i + j;
        this.tx.fillRect(ii * cw, this.surf[ii] - p.s, cw, p.s + .6);
        this.surf[ii] -= p.s * .92;
      }
    }

    /* 地表の粒をはね上げる（波紋・スクロール・なでる） */
    pop(i, vx, vy) {
      if (i < 0 || i >= this.cols || this.parts.length > this.o.maxParts) return;
      const cw = this.o.cw, y = this.surf[i];
      if (y > this.H - 4 || y > this.floor[i] || (this.guard && this.guard(i * cw))) return;
      const ci = y + 2 < this.bnd[i] ? (Math.random() < .7 ? 0 : 1) : (Math.random() < .7 ? 4 : 6);
      this.tx.clearRect(i * cw, y - 1, cw, 3.2);
      this.surf[i] += 2.2;
      this.parts.push({ x: i * cw + cw / 2, y: y - 2, vx, vy, s: 2, c: ci });
    }

    step(dt, now) {
      const { W, H } = this, g = .34 * dt;
      // 落下中のコーン
      for (let k = this.cones.length - 1; k >= 0; k--) {
        const c = this.cones[k];
        c.age += dt; c.vy += g * 1.1; c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt;
        const ground = this.surfAt(c.x);
        if (c.y >= ground) {
          const R = clamp((20 + c.vy * 2.1) * c.s, 16, W < 700 ? 64 : 96) * (this.o.craterK || 1);
          const { s0, D } = this.impactAt(c.x, R, c.vy, false);
          this.stuck.push({ x: c.x, y: s0 + D + 8 * c.s, rot: c.rot * .6 + rnd(-.1, .1), s: c.s, born: now });
          this.shake = Math.min(14, this.shake + c.vy * .45 * c.s);
          this.cones.splice(k, 1);
          if (this.stuck.length > this.o.maxStuck) { const k = this.stuck.findIndex(t => !t.keep); if (k >= 0) this.shatter(this.stuck.splice(k, 1)[0]); }
          this.o.onImpact && this.o.onImpact(c);
        }
      }
      // 波紋
      for (let k = this.rings.length - 1; k >= 0; k--) {
        const r = this.rings[k];
        if (r.delay > 0) { r.delay -= dt; continue; }
        r.r += r.v * dt; r.v *= Math.pow(.985, dt); r.a = 1 - r.r / r.max;
        if (r.a <= 0) { this.rings.splice(k, 1); continue; }
        if (Math.random() < .7 * r.a) for (const sgn of [-1, 1]) {
          this.pop(this.col(r.x + sgn * r.r), sgn * rnd(.2, 1), -rnd(1.2, 3.2) * r.a);
        }
      }
      // スクロールの揺れ
      if (this.quake > .3) {
        const n = Math.min(10, this.quake * .5);
        for (let k = 0; k < n; k++) this.pop((Math.random() * this.cols) | 0, rnd(-.8, .8), -rnd(1, 3.4) * Math.min(1.4, this.quake / 8));
        this.quake *= Math.pow(.86, dt);
      }
      // 粒
      const P = this.parts, px = this.ptr.x, py = this.ptr.y, pin = this.ptr.inside;
      for (let k = P.length - 1; k >= 0; k--) {
        const p = P[k];
        p.vy += g; p.vx *= .996;
        if (pin) {
          const dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
          if (d2 < 3600 && d2 > 1) { const f = (1 - d2 / 3600) * .9 * dt, inv = 1 / Math.sqrt(d2); p.vx += dx * inv * f; p.vy += dy * inv * f; }
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < -10 || p.x > W + 10 || p.y > H + 10) { P.splice(k, 1); continue; }
        if (p.vy > 0 && p.y >= this.surfAt(p.x)) { this.deposit(p); P.splice(k, 1); }
      }
      this.shake *= Math.pow(.86, dt);
      // 崖はくずれて、なだらかな斜面に戻る（砂のように）
      if (this.o.relax !== false) {
        const S = this.surf;
        for (let i = 1; i < this.cols - 1; i++) {
          if (Math.random() > .5 * dt) continue;
          if (S[i + 1] - S[i] > 6) this.pop(i, rnd(.3, .9), -rnd(.2, .8));
          else if (S[i - 1] - S[i] > 6) this.pop(i, -rnd(.3, .9), -rnd(.2, .8));
        }
      }
      // 大きな円すい：足元が掘れたら、地面に沿って沈む
      for (const k of this.stuck) {
        const hw = 14 * k.s; let sum = 0, n = 0;
        for (let x = k.x - hw; x <= k.x + hw; x += this.o.cw * 2) { sum += this.surfAt(x); n++; }
        const target = sum / n + (k.keep ? 12 : 8) * k.s;
        if (target > k.y) k.y += Math.min(target - k.y, 3 * dt);
      }
      // 何もしていない間は、ときどき空から落ちてくる
      if (this.o.auto && now > this.nextAuto) {
        if (now - this.lastUser > 5000 && this.cones.length < 2) {
          const r = this.o.autoRange; this.drop(rnd(r[0], r[1]) * W, null, rnd(.7, 1.1), rnd(1, 3));
        }
        this.nextAuto = now + rnd(this.o.autoGap[0], this.o.autoGap[1]);
      }
    }

    settle(maxSteps) {
      for (let s = 0; s < maxSteps && (this.parts.length || this.cones.length); s++) this.step(1, 0);
      this.rings.length = 0; this.shake = 0;
    }

    shatter(st) {
      const h = 64 * st.s, w = 42 * st.s;
      for (let k = 0; k < 70; k++) {
        const f = Math.random(), yy = st.y - h * f, half = w / 2 * (1 - f);
        this.parts.push({ x: st.x + rnd(-half, half), y: yy, vx: rnd(-1.6, 1.6), vy: -rnd(1, 4), s: 2, c: f > .54 ? 0 : (Math.random() < .5 ? 4 : 7) });
      }
    }

    /* 円すいチョコ：底がカカオ、先がいちご。(x,y) は底の中心 */
    drawCone(ctx, x, y, s, rot, alpha = 1) {
      const h = 64 * s, w = 44 * s, e = w * .14;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
      // 胴（カカオ）
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(0, -h); ctx.lineTo(w / 2, 0); ctx.ellipse(0, 0, w / 2, e, 0, 0, Math.PI); ctx.closePath();
      ctx.fillStyle = '#5c3024'; ctx.fill();
      // 先（いちご）とギザギザの境目
      const bh = h * .46, hw = w / 2 * (1 - bh / h), n = 4;
      ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(-hw, -bh);
      for (let k = 1; k <= n * 2; k++) ctx.lineTo(-hw + 2 * hw * (k / (n * 2)), -bh + (k % 2 ? h * .085 : 0));
      ctx.closePath(); ctx.fillStyle = PAL.pink[0]; ctx.fill();
      // 溝（放射状の筋）
      ctx.strokeStyle = 'rgba(40,14,10,.3)'; ctx.lineWidth = Math.max(.8, s * 1.1);
      for (const f of [-.3, -.1, .1, .3]) { ctx.beginPath(); ctx.moveTo(0, -h + 2); ctx.lineTo(f * w, e * Math.sqrt(1 - (2 * f) ** 2) - 1); ctx.stroke(); }
      // 光
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      ctx.beginPath(); ctx.moveTo(-1.5, -h + 4); ctx.lineTo(-w * .33, -2); ctx.lineTo(-w * .22, -1); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    draw(now) {
      const { x: ctx, W, H } = this;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const sx = this.shake > .2 ? rnd(-1, 1) * this.shake : 0, sy = this.shake > .2 ? rnd(-1, 1) * this.shake * .6 : 0;
      ctx.drawImage(this.sky, 0, 0, W, H);
      ctx.translate(sx, sy);
      for (const st of this.stuck) if (st.keep) this.drawCone(ctx, st.x, st.y, st.s, st.rot);
      for (const st of this.stuck) if (!st.keep) this.drawCone(ctx, st.x, st.y, st.s, st.rot);
      ctx.drawImage(this.t, 0, 0, W, H);
      // 波紋
      ctx.lineWidth = 2;
      for (const r of this.rings) {
        if (r.delay > 0) continue;
        ctx.strokeStyle = `rgba(255,242,230,${(r.a * .85).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, r.r, r.r * .16, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // 粒（色ごとにまとめて描く）
      const b = this.buckets || (this.buckets = []);
      for (let i = 0; i < this.palette.length; i++) (b[i] || (b[i] = [])).length = 0;
      for (const p of this.parts) b[p.c].push(p);
      for (let i = 0; i < this.palette.length; i++) {
        const a = b[i]; if (!a.length) continue;
        ctx.fillStyle = this.palette[i];
        for (const p of a) ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      // 落ちてくるコーン（残像つき）
      for (const c of this.cones) {
        const fa = Math.min(1, c.age / 7);
        for (let k = 3; k >= 1; k--) this.drawCone(ctx, c.x - c.vx * k * 2.2, c.y - c.vy * k * 2.2, c.s, c.rot, .12 * (4 - k) / 3 * fa);
        this.drawCone(ctx, c.x, c.y, c.s, c.rot, fa);
      }
      // ポインターの位置に、落とす前のコーン
      if (this.o.ghost && this.ptr.inside && fine && this.o.ghost(this.ptr.x, this.ptr.y)) {
        const gy = this.surfAt(this.ptr.x);
        if (this.ptr.y < gy - 70) {
          ctx.setLineDash([4, 6]); ctx.strokeStyle = this.o.ghostCol || 'rgba(255,242,230,.5)'; ctx.lineWidth = 1.5;
          const gs = .8 * this.o.coneScale, by = this.ptr.y + 40 * gs;
          ctx.beginPath(); ctx.moveTo(this.ptr.x, by + 8); ctx.lineTo(this.ptr.x, gy - 4); ctx.stroke(); ctx.setLineDash([]);
          this.drawCone(ctx, this.ptr.x, by, gs, Math.sin(now * .004) * .1, .9);
        }
      }
    }

    frame(now) {
      if (!this.running) return;
      const dt = clamp((now - (this.last || now)) / 16.67, .2, 2.2); this.last = now;
      while (this.introQ.length && now - this.t0 >= this.introQ[0].t) {
        const q = this.introQ.shift(); this.drop(q.x * this.W, q.y == null ? null : q.y, q.s, q.vy);
      }
      this.step(dt, now);
      this.draw(now);
      requestAnimationFrame(n => this.frame(n));
    }

    wake() {
      if (reduce) { this.settle(600); this.draw(performance.now()); return; }
      const should = this.visible && !document.hidden;
      if (should && !this.running) { this.running = true; this.last = 0; requestAnimationFrame(n => this.frame(n)); }
      else if (!should) this.running = false;
    }

    start() {
      this.build();
      this.t0 = performance.now();
      this.nextAuto = this.t0 + 3600;
      if (reduce) {
        this.o.intro.forEach(q => this.drop(q.x * this.W, this.H * .1, q.s, 12));
        this.settle(800); this.draw(performance.now()); return;
      }
      this.introQ = this.o.intro.slice();
      new IntersectionObserver(es => { this.visible = es[0].isIntersecting; this.wake(); }).observe(this.c);
      document.addEventListener('visibilitychange', () => this.wake());
      this.wake();
    }

    bindPointer(onDrop) {
      const c = this.c;
      const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener('pointermove', e => {
        const [x, y] = pos(e);
        this.ptr.vx = x - this.ptr.x; this.ptr.x = x; this.ptr.y = y; this.ptr.inside = true;
        // 地表をなでると粒がはねる
        const gy = this.surfAt(x);
        if (Math.abs(y - gy) < 26 && Math.abs(this.ptr.vx) > 2 && Math.abs(this.ptr.vx) < 200) {
          const i = this.col(x), n = Math.min(5, Math.abs(this.ptr.vx) * .2);
          for (let k = 0; k < n; k++) this.pop(i + ((Math.random() * 6) | 0) - 3, clamp(this.ptr.vx * .12, -3, 3), -rnd(1.5, 3.5));
          this.lastUser = performance.now();
        }
        this.wake();
      });
      c.addEventListener('pointerleave', () => { this.ptr.inside = false; });
      c.addEventListener('pointerdown', e => {
        const [x, y] = pos(e);
        const gy = this.surfAt(x);
        if (y < gy - 70) this.drop(x, y + 34, rnd(.85, 1.15), 1.5); else this.drop(x, null, rnd(.85, 1.15), 3);
        this.lastUser = performance.now();
        if (e.pointerType !== 'mouse') this.ptr.inside = false;
        onDrop && onDrop();
      });
    }
  }

  /* ---------- FV ---------- */
  const fv = $('#fv'), fvCanvas = $('#fvCanvas'), title = $('#fvTitle'), hint = $('#fvHint');
  const copy = $('.fv-copy');
  let fvMoon = null;
  if (fvCanvas) {
    const groundFn = (x, W, H) => {
      const mobile = W < 700;
      const cb = copy.getBoundingClientRect(), fb = fv.getBoundingClientRect();
      const copyBottom = cb.bottom - fb.top;
      let base;
      if (mobile) base = clamp(Math.max(H * .62, copyBottom + 205), H * .5, H - 200);
      else base = clamp(Math.max(H * .7, copyBottom + 70), H * .55, H - 120);
      const f = x / W;
      const tilt = mobile ? 0 : (f - .5) * -H * .05;
      return base + tilt + Math.sin(f * 7.1 + 1.3) * 9 + Math.sin(f * 17.3) * 4 + Math.sin(f * 2.3 + .4) * 14;
    };
    const mobile = innerWidth < 700;
    fvMoon = new Moon(fvCanvas, {
      ground: groundFn,
      crust: (W, H) => (W < 700 ? 64 : Math.max(80, H * .11)),
      zig: mobile ? [18, 30, 6, 12] : [24, 44, 8, 16],
      sky: null, // 空は写真（カカオの夜空）。Canvasは透明
      relief: true,
      ghost: (x, y) => { const fb = fv.getBoundingClientRect(), cb = copy.getBoundingClientRect(); return !(x < cb.right - fb.left + 30 && y < cb.bottom - fb.top + 40); },
      floorK: 1.15,
      maxParts: mobile ? 1100 : 2400, maxStuck: mobile ? 4 : 7,
      coneScale: mobile ? .78 : 1.05,
      splash: mobile ? .8 : 1,
      minSurf: mobile ? .52 : .55,
      autoRange: mobile ? [.12, .88] : [.5, .94],
      pre: mobile ? [{ x: .2, R: 46 }, { x: .82, R: 40 }] : [{ x: .27, R: 52 }, { x: .62, R: 36 }, { x: .93, R: 44 }],
      preStuck: mobile ? [{ x: .82, s: .9, rot: .28 }] : [{ x: .8, s: 2.7, rot: -.06, keep: true }, { x: .95, s: 1, rot: .3 }],
      farRidge: (s, W, H) => {
        return; // 遠景は写真（いちごの月面）に置き換え
        if (W < 700) return;
        // 遠くの月面の稜線（右半分に奥行きを足す）
        const x0 = W * .36, base = H * .95;
        const ridge = (col, top, amp, seed, step) => {
          s.beginPath(); s.moveTo(x0, base);
          let x = x0, k = 0;
          while (x < W + step) {
            const t = (x - x0) / (W - x0);
            const env = Math.sin(Math.min(1, t * 1.4) * Math.PI / 2);
            const y = H * .77 - env * (H * .05 + top + Math.sin(k * 1.7 + seed) * amp * .4) - (k % 2 ? 0 : amp * env);
            s.lineTo(x, y); x += step * (0.7 + ((k * 37 + seed * 11) % 10) / 16); k++;
          }
          s.lineTo(W, base); s.closePath(); s.fillStyle = col; s.fill();
        };
        // 夜の遠景：遠いほど暗く沈む
        ridge('rgba(74,30,46,.94)', H * .24, 26, 1, 46);
        ridge('#76304c', H * .13, 18, 3, 34);
        s.fillStyle = 'rgba(60,20,30,.35)';
        [[.62, .66, 40], [.78, .6, 28], [.9, .64, 52]].forEach(([fx, fy, r]) => { s.beginPath(); s.ellipse(W * fx, H * fy, r, r * .22, 0, 0, Math.PI * 2); s.fill(); });
      },
      intro: mobile
        ? [{ t: 80, x: .55, s: 1.45, vy: 7 }, { t: 1300, x: .26, s: .95, vy: 4 }, { t: 2000, x: .78, s: .85, vy: 4 }]
        : [{ t: 80, x: .7, s: 1.7, vy: 9 }, { t: 1250, x: .86, s: 1, vy: 7 }, { t: 1900, x: .56, s: .9, vy: 7 }],
      onImpact: () => { title.classList.remove('hit'); void title.offsetWidth; title.classList.add('hit'); }
    });
    // 見出しの上を横切らないよう、見出しの範囲では見出しの下から落とす
    const origDrop = fvMoon.drop.bind(fvMoon);
    fvMoon.drop = (x, y, s, vy) => {
      const fb = fv.getBoundingClientRect(), cb = copy.getBoundingClientRect(), hb = hint.getBoundingClientRect();
      let yy = y == null ? (innerWidth < 700 ? 0 : hb.bottom - fb.top + 50) : y;
      if (x < cb.right - fb.left + 30 && yy < cb.bottom - fb.top + 90) yy = cb.bottom - fb.top + (innerWidth < 700 ? 84 : 90);
      origDrop(x, yy, s, vy);
    };
    const placeHint = () => {};
    let drops = 0;
    const hintText = $('#fvHintText');
    const onUserDrop = () => {
      drops++;
      if (drops % 6 === 0) {
        // 6個ごとに、チョコの流星群
        for (let k = 0; k < 11; k++) fvMoon.introQ.push({ t: performance.now() - fvMoon.t0 + k * 110 + Math.random() * 80, x: innerWidth < 700 ? .08 + Math.random() * .84 : .5 + Math.random() * .46, s: rnd(.55, .85), vy: rnd(5, 9) });
        fvMoon.introQ.sort((a, b) => a.t - b.t);
        fvMoon.cones.length = Math.min(fvMoon.cones.length, 2);
        hintText.textContent = '流星群！　また6個落とすと、もう一度';
      } else hintText.textContent = `落としたチョコ ${drops}個　あと${6 - drops % 6}個で流星群`;
    };
    const startFV = () => { placeHint(); fvMoon.start(); fvMoon.bindPointer(onUserDrop); };
    (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]) : Promise.resolve()).then(startFV);

    let lastY = scrollY, rw = innerWidth;
    addEventListener('scroll', () => {
      const y = scrollY, d = Math.abs(y - lastY); lastY = y;
      if (y < innerHeight && fvMoon.surf) { fvMoon.quake = Math.min(18, fvMoon.quake + d * .08); fvMoon.shake = Math.min(6, fvMoon.shake + d * .015); fvMoon.wake(); }
    }, { passive: true });
    addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; placeHint(); fvMoon.build(); if (reduce) fvMoon.draw(0); });
  }

  /* ---------- フッターの月面 ---------- */
  const foot = $('#footCanvas');
  if (foot) {
    const fm = new Moon(foot, {
      sky: null, chocoFill: '#3a1e18', ground: (x, W, H) => H * .56 + Math.sin(x / W * 9) * 6 + Math.sin(x / W * 23) * 3,
      crust: () => 34, zig: [16, 28, 5, 10], maxParts: 900, maxStuck: innerWidth < 700 ? 4 : 9, coneScale: innerWidth < 700 ? .9 : 1.25, splash: .7, minSurf: .2,
      autoRange: [.06, .94], autoGap: [1200, 2400], intro: [{ t: 150, x: .28, s: 1, vy: 3 }, { t: 800, x: .72, s: 1.1, vy: 3 }], pre: [{ x: .15, R: 30 }, { x: .5, R: 26 }, { x: .82, R: 34 }]
    });
    let started = false;
    new IntersectionObserver(es => { if (es[0].isIntersecting && !started) { started = true; fm.start(); fm.bindPointer(); fm.lastUser = -1e9; fm.nextAuto = 0; } }, { rootMargin: '200px' }).observe(foot);
    let rw2 = innerWidth;
    addEventListener('resize', () => { if (!started || innerWidth === rw2) return; rw2 = innerWidth; fm.build(); });
  }

  /* ---------- クレーターラボ ---------- */
  const labCanvas = $('#labCanvas');
  const TOP = {
    ichigo: { colors: ['#c8243f', '#e04a5e', '#a31a33'], size: [3, 5], n: 130 },
    nibs: { colors: ['#2a140f', '#5a2f20'], size: [2, 4], n: 150 },
    whip: { colors: ['#ffffff', '#fff6ee'], size: [3, 5], n: 260 },
    vanilla: { colors: ['#fff3c9', '#f7e7b0'], size: [4, 6], n: 170 }
  };
  const PHASE = { 20: ['新月', 'しんげつ'], 30: ['三日月', 'みかづき'], 40: ['七日月', 'なのかづき'], 50: ['半月', 'はんげつ'], 60: ['十三夜', 'じゅうさんや'], 70: ['満月', 'まんげつ'] };
  const basePrice = pk => (pk >= 70 ? 680 : pk >= 40 ? 720 : 760);
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  let lab = null, labState = { pk: 50, tops: [] };
  const ratio = $('#ratio'), chips = $$('#chips input');
  function labName() {
    const [nm, rd] = PHASE[labState.pk];
    const words = labState.tops.map(v => $(`#chips input[value="${v}"]`).dataset.word);
    const price = basePrice(labState.pk) + labState.tops.reduce((a, v) => a + +$(`#chips input[value="${v}"]`).dataset.price, 0);
    return { name: nm + (words.length ? `　${words.join('・')}のせ` : ''), read: rd, price };
  }
  function labUI() {
    const pk = labState.pk;
    $('#pkOut').textContent = pk; $('#ccOut').textContent = 100 - pk;
    ratio.style.setProperty('--fill', ((pk - 20) / 50 * 100) + '%');
    ratio.setAttribute('aria-valuetext', `いちご${pk}%、カカオ${100 - pk}%`);
    const r = labName();
    $('#resultName').textContent = r.name; $('#resultRead').textContent = r.read; $('#resultPrice').textContent = yen(r.price);
    chips.forEach(c => { c.disabled = !c.checked && labState.tops.length >= 2; });
  }
  function labRebuild(rainAll) {
    if (!lab) return;
    const keep = lab.stuck.slice();
    lab.build({ keepStuck: true });
    lab.stuck = keep.slice(-3);
    labState.tops.forEach(v => { const t = TOP[v]; lab.rain(t.colors, t.n, t.size); });
    if (!rainAll) lab.settle(500);
    lab.draw(performance.now());
  }
  if (labCanvas) {
    lab = new Moon(labCanvas, {
      sky: 'rgba(255,242,230,.16)', cw: 2, auto: false, maxParts: 1600, maxStuck: 3, coneScale: .9, splash: .62, minSurf: .1, craterK: .8,
      ground: (x, W, H) => H * .2 + Math.sin(x / W * 9) * 2,
      crust: (W, H) => (H * .8) * (labState.pk / 100) - 6,
      zig: [16, 26, 5, 10],
      intro: [{ t: 300, x: .5, s: 1.1, vy: 6 }]
    });
    Object.values(TOP).forEach(t => lab.addColors(t.colors));
    let labStarted = false;
    new IntersectionObserver(es => { if (es[0].isIntersecting && !labStarted) { labStarted = true; lab.start(); lab.bindPointer(); } }, { rootMargin: '0px 0px -20% 0px' }).observe(labCanvas);
    $('#labDrop').addEventListener('click', () => { if (!labStarted) { labStarted = true; lab.start(); } lab.drop(rnd(.3, .7) * lab.W, null, rnd(.9, 1.15), 3); });
    ratio.addEventListener('input', () => { labState.pk = +ratio.value; labUI(); if (labStarted) labRebuild(false); });
    chips.forEach(c => c.addEventListener('change', () => {
      if (c.checked) {
        if (labState.tops.length >= 2) { c.checked = false; return; }
        labState.tops.push(c.value);
        if (labStarted) { const t = TOP[c.value]; lab.rain(t.colors, t.n, t.size); }
      } else {
        labState.tops = labState.tops.filter(v => v !== c.value);
        if (labStarted) labRebuild(false);
      }
      labUI();
    }));
    let rw3 = innerWidth;
    addEventListener('resize', () => { if (!labStarted || innerWidth === rw3) return; rw3 = innerWidth; labRebuild(false); });
    labUI();
  }

  /* ---------- いちごの月（月齢ぶん欠けさせる） ---------- */
  const MOON_SRC = 'assets/img/moon.webp';
  function lunaSVG(age) {
    const a = age % 29.53, th = 2 * Math.PI * a / 29.53, waxing = a < 14.77;
    const rx = Math.abs(Math.cos(th)) * 50;
    const cres = Math.cos(th) > 0; // 細い月（影が半分より多い）
    // 影：左半円＋明暗境界線（満ちていく月。欠けていく月は左右反転）
    const d = 'M50 0 A50 50 0 0 0 50 100 A' + rx.toFixed(2) + ' 50 0 0 ' + (cres ? 0 : 1) + ' 50 0Z';
    const id = 'l' + Math.random().toString(36).slice(2, 8);
    return '<svg viewBox="0 0 100 100"><defs><clipPath id="' + id + '"><circle cx="50" cy="50" r="50"/></clipPath>'
      + '<radialGradient id="' + id + 'g" cx="50%" cy="50%" r="50%"><stop offset="80%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>'
      + '<g clip-path="url(#' + id + ')"><image href="' + MOON_SRC + '" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice"/>'
      + '<circle cx="50" cy="50" r="50" fill="url(#' + id + 'g)"/>'
      + '<filter id="' + id + 'f" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6"/></filter><path d="' + d + '" fill="rgb(44,20,13)" fill-opacity=".96" filter="url(#' + id + 'f)"' + (waxing ? '' : ' transform="translate(100 0) scale(-1 1)"') + '/></g></svg>';
  }
  const drawLuna = el => { el.innerHTML = lunaSVG(+el.dataset.age); };
  $$('.luna').forEach(drawLuna);

  // 右下の小さな月：スクロールに合わせて月齢が進む
  const clock = $('#moonClock');
  if (clock) {
    const cl = $('#moonClockLuna'), ct = $('#moonClockTxt');
    const marks = $$('main > section, footer').map(sec => {
      const m = sec.querySelector('.age .luna') || sec.querySelector('.fv-moon');
      return { sec, age: m ? +m.dataset.age : 4.2 };
    });
    let shown = -1, ticking = false;
    const upd = () => {
      ticking = false;
      const mid = innerHeight * .5;
      let age = marks[0].age;
      for (let i = 0; i < marks.length; i++) {
        const r = marks[i].sec.getBoundingClientRect();
        if (r.top <= mid) {
          const next = marks[i + 1] ? marks[i + 1].age : marks[i].age;
          const f = clamp((mid - r.top) / Math.max(1, r.height), 0, 1);
          age = marks[i].age + (next - marks[i].age) * f;
        }
      }
      clock.classList.toggle('is-on', scrollY > innerHeight * .7);
      const a = Math.round(age * 2) / 2;
      if (a !== shown) { shown = a; cl.dataset.age = a; drawLuna(cl); ct.textContent = '月齢' + Math.floor(a); }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- 冬の月：粉砂糖の雪 ---------- */
  const snowC = $('#snowCanvas');
  if (snowC) {
    const sx = snowC.getContext('2d');
    let flakes = [], SW = 0, SH = 0, sOn = false, sRun = false;
    const sSize = () => {
      const r = snowC.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
      SW = r.width; SH = r.height; snowC.width = Math.round(SW * d); snowC.height = Math.round(SH * d);
      sx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(Math.min(160, SW * SH / 9000));
      flakes = Array.from({ length: n }, () => ({ x: Math.random() * SW, y: Math.random() * SH, r: rnd(.6, 2.2), v: rnd(.25, .9), w: rnd(0, 6.28) }));
    };
    const sDraw = () => {
      sx.clearRect(0, 0, SW, SH); sx.fillStyle = 'rgba(250,244,248,.75)';
      for (const f of flakes) { sx.beginPath(); sx.arc(f.x, f.y, f.r, 0, 7); sx.fill(); }
    };
    const sFrame = () => {
      if (!sOn || document.hidden) { sRun = false; return; }
      for (const f of flakes) { f.y += f.v; f.w += .01; f.x += Math.sin(f.w) * .3; if (f.y > SH + 4) { f.y = -4; f.x = Math.random() * SW; } }
      sDraw(); requestAnimationFrame(sFrame);
    };
    const sWake = () => { if (reduce) { sDraw(); return; } if (sOn && !sRun && !document.hidden) { sRun = true; requestAnimationFrame(sFrame); } };
    sSize(); sDraw();
    new IntersectionObserver(es => { sOn = es[0].isIntersecting; sWake(); }).observe(snowC);
    document.addEventListener('visibilitychange', sWake);
    let rw4 = innerWidth;
    addEventListener('resize', () => { if (innerWidth === rw4) return; rw4 = innerWidth; sSize(); sDraw(); });
  }

  /* ---------- 予約フォーム ---------- */
  const oShake = $('#oShake'), oTime = $('#oTime'), oQty = $('#oQty'), oTotal = $('#oTotal'), oLab = $('#oLabOpt');
  const PRICES = { '満月': 680, '半月': 720, '新月': 760, '雪山の月': 780 };
  let labPick = null;
  for (let m = 11 * 60; m <= 19 * 60 + 30; m += 15) {
    const o = document.createElement('option'); o.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; oTime.appendChild(o);
  }
  oTime.selectedIndex = 14;
  const labNameEl = $('#oLabName');
  const syncLabName = () => { const on = oShake.value === 'lab' && labPick; labNameEl.hidden = !on; if (on) labNameEl.textContent = `配合：${labPick.name}`; };
  oShake.addEventListener('change', () => syncLabName());
  const curPrice = () => (oShake.value === 'lab' && labPick ? labPick.price : PRICES[oShake.value] || 0);
  function total() {
    const s = $('input[name="size"]:checked').value === 'S' ? 100 : 0;
    oTotal.textContent = yen((curPrice() - s) * +oQty.value);
  }
  $$('#orderForm select, #orderForm input[name="size"]').forEach(el => el.addEventListener('change', total));
  $('#labToOrder').addEventListener('click', () => {
    labPick = labName();
    oLab.hidden = false; oLab.textContent = `ラボの配合　${yen(labPick.price)}`;
    oShake.value = 'lab'; total(); syncLabName();
  });
  $('#orderForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#oName'), msg = $('#orderMsg');
    if (!name.value.trim()) { msg.textContent = 'お名前を入れてください。'; msg.classList.add('is-err'); name.focus(); return; }
    msg.classList.remove('is-err');
    const label = oShake.value === 'lab' && labPick ? labPick.name : oShake.value;
    msg.textContent = `デモサイトのため、予約は送信されていません。（${label}　${$('input[name="size"]:checked').value}×${oQty.value}、${oTime.value}受け取り、合計${oTotal.textContent}）`;
  });
  total();

  /* ---------- 混みぐあい ---------- */
  const CROWD = {
    wd: { v: [1, 2, 3, 3, 5, 4, 3, 2, 1], note: '平日は15時台がいちばん混みます。予約すると、並ばずに受け取れます。' },
    we: { v: [2, 4, 5, 5, 5, 4, 4, 3, 2], note: '土日は13時〜15時が混みます。お昼すぎは予約がおすすめです。' }
  };
  const chart = $('#crowdChart');
  function crowd(day) {
    const d = CROWD[day], mx = Math.max(...d.v);
    chart.innerHTML = d.v.map((v, i) => `<li class="${v === mx ? 'is-peak' : ''}"><i style="--v:${v}"></i><span>${11 + i}</span></li>`).join('');
    chart.setAttribute('aria-label', `${day === 'wd' ? '平日' : '土日'}の混みぐあい。11時から19時まで、5段階で ${d.v.join('、')}`);
    chart.setAttribute('role', 'img');
    $('#crowdNote').textContent = d.note;
  }
  $$('.crowd-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.crowd-tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); crowd(b.dataset.day);
  }));
  crowd('wd');

  /* ---------- ハッシュタグをコピー ---------- */
  $('#copyTag').addEventListener('click', async () => {
    const out = $('#copyDone');
    try { await navigator.clipboard.writeText('#わたしのクレーター'); out.textContent = 'コピーしました。投稿のときに貼りつけてください。'; }
    catch (e) { out.textContent = 'コピーできませんでした。「#わたしのクレーター」と入力してください。'; }
  });

  /* ---------- ヘッダー ---------- */
  const header = $('#header'), menuBtn = $('#menuBtn'), gnav = $('#gnav');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    gnav.classList.toggle('is-open', open); document.body.style.overflow = open ? 'hidden' : '';
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('#gnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
})();
