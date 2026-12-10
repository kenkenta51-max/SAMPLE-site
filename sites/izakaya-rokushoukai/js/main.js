/* 居酒屋 緑青海 — のれん（布の物理演算・WebGL）と湯気（粒子・Canvas 2D） */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.load('100px "Yuji Boku"', '緑青海麺営業中').then(() => true) : Promise.resolve(true),
    new Promise(r => setTimeout(() => r(false), 1800))
  ]);

  /* ============================================================
     のれん：Verlet 法の布。上端を竿に留め、風・重力・手で動かす
     ============================================================ */
  const VS = `attribute vec3 aP;attribute vec2 aU;attribute vec3 aN;uniform vec2 uR;varying vec2 vU;varying vec3 vN;
  void main(){float k=1.0/(1.0-aP.z*0.0007);vec2 c=uR*0.5;vec2 p=c+(aP.xy-c)*k;
  gl_Position=vec4(p.x/uR.x*2.0-1.0,1.0-p.y/uR.y*2.0,0.0,1.0);vU=aU;vN=aN;}`;
  const FS = `precision mediump float;uniform sampler2D uT;uniform float uG;varying vec2 vU;varying vec3 vN;
  void main(){vec4 t=texture2D(uT,vU);if(t.a<0.5)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
  vec3 L=normalize(vec3(-0.35,-0.5,0.8));float d=max(dot(n,L),0.0);float s=0.38+0.72*d;
  float spec=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.0),18.0)*0.08;
  vec3 col=t.rgb*s+spec;col+=vec3(1.0,0.52,0.22)*uG*(0.06+0.16*smoothstep(0.55,1.0,vU.y))*(0.6+0.4*(1.0-d));
  gl_FragColor=vec4(col,1.0);}`;

  class Cloth {
    constructor(canvas, o) {
      this.c = canvas; this.o = o; this.t = 0; this.wind = 1; this.gust = 0; this.open = 0; this.dye = 0;
      this.ptr = { x: -9999, y: -9999, vx: 0, vy: 0, on: false, hold: 0 };
      const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
      if (!gl) throw new Error('no webgl');
      this.gl = gl;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(pr); this.pr = pr;
      this.loc = { p: gl.getAttribLocation(pr, 'aP'), u: gl.getAttribLocation(pr, 'aU'), n: gl.getAttribLocation(pr, 'aN'), r: gl.getUniformLocation(pr, 'uR'), g: gl.getUniformLocation(pr, 'uG') };
      this.bP = gl.createBuffer(); this.bU = gl.createBuffer(); this.bN = gl.createBuffer(); this.bI = gl.createBuffer();
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      this.tc = document.createElement('canvas');
      this.resize();
    }
    resize() {
      const c = this.c, o = this.o, r = { width: c.clientWidth, height: c.clientHeight };
      const W = Math.max(50, Math.round(r.width)), H = Math.max(50, Math.round(r.height));
      const mobile = innerWidth < 760;
      // 大きいモニターでは画素数に上限（布の描画を重くしない）
      this.dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.25, Math.sqrt(4.5e6 / (W * H)));
      c.width = Math.round(W * this.dpr); c.height = Math.round(H * this.dpr); this.W = W; this.H = H;
      const n = o.labels.length, x0 = W * o.inset, x1 = W * (1 - o.inset);
      const gap = Math.max(4, (x1 - x0) * 0.012);
      const pw = ((x1 - x0) - gap * (n - 1)) / n;
      const L = H * (mobile ? (o.lenSp || o.len) : o.len);
      const cols = mobile ? 7 : 8, rows = mobile ? 12 : 14;
      Object.assign(this, { n, x0, gap, pw, L, cols, rows });
      // points
      const P = []; const uv = []; const idx = [];
      for (let k = 0; k < n; k++) {
        const base = P.length, px = x0 + k * (pw + gap);
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
          const x = px + pw * i / cols, y = L * j / rows;
          P.push({ x, y, z: 0, ox: x, oy: y, oz: 0, hx: x, hy: y, pin: j === 0, k, i, j });
          uv.push((k + i / cols) / n, j / rows);
        }
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const a = base + j * (cols + 1) + i, b = a + 1, cc = a + cols + 1, d = cc + 1;
          idx.push(a, cc, b, b, cc, d);
        }
      }
      this.P = P; this.nIdx = idx.length;
      this.pos = new Float32Array(P.length * 3); this.nor = new Float32Array(P.length * 3);
      // constraints
      const C = [], row = cols + 1;
      for (let k = 0; k < n; k++) {
        const base = k * row * (rows + 1);
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
          const a = base + j * row + i;
          if (i < cols) C.push([a, a + 1, pw / cols]);
          if (j < rows) C.push([a, a + row, L / rows]);
          if (j < rows - 1) C.push([a, a + row * 2, 2 * L / rows]);
          if (i < cols - 1) C.push([a, a + 2, 2 * pw / cols]);
        }
      }
      this.C = C;
      const gl = this.gl;
      gl.viewport(0, 0, c.width, c.height);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bU); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      this.drawTexture();
    }
    drawTexture() {
      const { n, pw, L, o } = this;
      const tw = 256, th = Math.min(1024, Math.round(256 * L / pw));
      const tc = this.tc; tc.width = tw * n; tc.height = th;
      const g = tc.getContext('2d');
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < n; k++) {
        const x = k * tw, lab = o.labels[k];
        const grd = g.createLinearGradient(0, 0, 0, th);
        grd.addColorStop(0, '#24315f'); grd.addColorStop(.5, '#1d2a55'); grd.addColorStop(1, '#17214a');
        g.fillStyle = grd; g.fillRect(x, 0, tw, th);
        // 織りの筋
        for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${.02 + rnd() * .04})`; g.fillRect(x + rnd() * tw, 0, 1 + rnd() * 1.5, th); }
        for (let i = 0; i < th; i += 3) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, i, tw, 1); }
        // 乳（竿を通す袋）と裾の縫い目
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, tw, th * .055);
        g.strokeStyle = 'rgba(244,236,220,.28)'; g.setLineDash([6, 5]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x + 6, th * .065); g.lineTo(x + tw - 6, th * .065); g.moveTo(x + 6, th - 10); g.lineTo(x + tw - 6, th - 10); g.stroke(); g.setLineDash([]);
        // 染め抜き
        if (this.dye > 0) {
          const fs = Math.min(tw * .8, th * .44), cy = th * .47;
          g.save(); g.globalAlpha = this.dye; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = `400 ${fs}px "Yuji Boku","Shippori Mincho B1",serif`;
          if (lab.mon) {
            g.fillStyle = '#efe5d1'; g.beginPath(); g.arc(x + tw / 2, cy, fs * .5, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#b5302a'; g.font = `400 ${fs * .64}px "Yuji Boku","Shippori Mincho B1",serif`;
            g.fillText(lab.ch, x + tw / 2, cy + fs * .03);
          } else {
            g.fillStyle = 'rgba(239,229,209,.25)';
            for (let i = 0; i < 6; i++) g.fillText(lab.ch, x + tw / 2 + (rnd() - .5) * 3, cy + (rnd() - .5) * 3);
            g.fillStyle = '#efe5d1'; g.fillText(lab.ch, x + tw / 2, cy);
          }
          if (lab.sub) {
            g.font = `600 ${tw * .11}px "Shippori Mincho B1",serif`; g.fillStyle = 'rgba(239,229,209,.85)';
            g.fillText(lab.sub, x + tw / 2, th * .84);
          }
          g.restore();
        }
        // 端の影（布の厚み）
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, th); g.fillRect(x + tw - 2, 0, 2, th);
      }
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    }
    setPointer(x, y, on) {
      const p = this.ptr;
      if (on && p.on) { p.vx = x - p.x; p.vy = y - p.y; } else { p.vx = p.vy = 0; }
      p.x = x; p.y = y; p.on = on;
    }
    step(dt) {
      const { P, C, L, pw, n } = this; const ptr = this.ptr;
      this.t += dt; const t = this.t;
      const g = 1500, damp = .982, dt2 = dt * dt;
      const wa = (this.wind + this.gust) * 260; this.gust *= Math.pow(.25, dt);
      const R = Math.max(90, pw * .9), R2 = R * R;
      const open = this.open;
      for (const p of P) {
        if (p.pin) continue;
        const f = p.j / this.rows;
        let ax = 0, ay = g, az = 0;
        az += wa * f * (Math.sin(t * 1.3 + p.k * .9 + p.y * .008) * .7 + Math.sin(t * 2.9 + p.x * .013) * .3);
        ax += wa * .35 * f * Math.sin(t * .8 + p.k * 1.7 + p.y * .004);
        if (open > 0) {
          const side = this.n === 3 ? (p.k - 1) : (p.k < n / 2 ? -1 : 1);
          const tx = p.hx + side * open * pw * .85 * Math.pow(f, .75);
          ax += (tx - p.x) * 60 * open; az += 30 * open * f;
          if (side === 0) ay -= open * 900 * f;
        }
        if (ptr.on) {
          const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) || 1, q = 1 - d / R;
            ax += (dx / d) * q * 2800; az -= q * 300;
            p.x += clamp(ptr.vx, -30, 30) * q * .25; p.y += clamp(ptr.vy, -30, 30) * q * .08;
          }
        }
        const vx = (p.x - p.ox) * damp, vy = (p.y - p.oy) * damp, vz = (p.z - p.oz) * damp;
        p.ox = p.x; p.oy = p.y; p.oz = p.z;
        p.x += vx + ax * dt2; p.y += vy + ay * dt2; p.z += vz + az * dt2;
      }
      for (let it = 0; it < 3; it++) {
        for (const [a, b, r] of C) {
          const A = P[a], B = P[b];
          const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
          const diff = (d - r) / d * .5;
          if (A.pin && B.pin) continue;
          if (A.pin) { B.x -= dx * diff * 2; B.y -= dy * diff * 2; B.z -= dz * diff * 2; }
          else if (B.pin) { A.x += dx * diff * 2; A.y += dy * diff * 2; A.z += dz * diff * 2; }
          else { A.x += dx * diff; A.y += dy * diff; A.z += dz * diff; B.x -= dx * diff; B.y -= dy * diff; B.z -= dz * diff; }
        }
      }
      // めくれ量の上限：裾が元の高さの6割より上へ行かない（文字が裏返らない）
      for (const p of P) if (!p.pin) { const lim = p.hy * .62, mx = this.pw * (.62 + .9 * this.open) * (p.j / this.rows) + 6; if (p.x > p.hx + mx) p.x = p.hx + mx; else if (p.x < p.hx - mx) p.x = p.hx - mx; if (p.y < lim) { p.y = lim; p.oy = Math.min(p.oy, lim + 1); } if (p.z < -60) p.z = -60; if (p.z > 60) p.z = 60; }
    }
    render(glow = 1) {
      const { P, gl, cols, rows, n } = this; const pos = this.pos, nor = this.nor, row = cols + 1;
      for (let i = 0; i < P.length; i++) { const p = P[i]; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; }
      for (let k = 0; k < n; k++) {
        const base = k * row * (rows + 1);
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
          const a = base + j * row + i;
          const l = P[base + j * row + Math.max(0, i - 1)], r = P[base + j * row + Math.min(cols, i + 1)];
          const u = P[base + Math.max(0, j - 1) * row + i], d = P[base + Math.min(rows, j + 1) * row + i];
          const tx = r.x - l.x, ty = r.y - l.y, tz = r.z - l.z, bx = d.x - u.x, by = d.y - u.y, bz = d.z - u.z;
          let nx = ty * bz - tz * by, ny = tz * bx - tx * bz, nz = tx * by - ty * bx;
          const m = Math.hypot(nx, ny, nz) || 1; nor[a * 3] = nx / m; nor[a * 3 + 1] = ny / m; nor[a * 3 + 2] = nz / m;
        }
      }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const L = this.loc;
      gl.uniform2f(L.r, this.W, this.H); gl.uniform1f(L.g, glow);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bP); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bN); gl.bufferData(gl.ARRAY_BUFFER, nor, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(L.n); gl.vertexAttribPointer(L.n, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bU);
      gl.enableVertexAttribArray(L.u); gl.vertexAttribPointer(L.u, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bI);
      gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_SHORT, 0);
    }
    settle(steps, dt = 1 / 60) { for (let i = 0; i < steps; i++) this.step(dt); }
  }

  /* ============================================================
     湯気：丼の表面から立ちのぼる粒子。カーソルのまわりで渦を巻く
     ============================================================ */
  const puff = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,248,236,1)'); r.addColorStop(.4, 'rgba(255,244,228,.45)'); r.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
  })();
  class Steam {
    constructor(canvas, o) { this.c = canvas; this.g = canvas.getContext('2d'); this.o = o; this.ps = []; this.cap = 1; this.t = 0; this.ptr = { x: -9999, y: -9999, vx: 0, vy: 0, on: false }; this.rate = 1; this.comp = 0; this.resize(); }
    resize() {
      const r = this.c.getBoundingClientRect(); const mobile = innerWidth < 760;
      this.dpr = .5; // 湯気はやわらかいので半分の解像度で十分
      this.W = Math.max(10, r.width); this.H = Math.max(10, r.height);
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      this.max = Math.round(this.o.count * (mobile ? .5 : 1));
    }
    spawn(src, y0) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random());
      const s = this.o.size * (src.rx / 160 + .4);
      const em = this.o.emit;
      if (em && Math.random() < .6) { // 細い筋：決まった数か所から続けて立てる
        const e = em[(Math.random() * em.length) | 0];
        let ex = src.cx + e * src.rx * .9 + (Math.random() - .5) * 10, ey = Math.max(src.cy, (src.hem || 0) + 14) + Math.random() * src.ry * .8;
        if (src.hem && Math.random() < .45) { // のれんの隙間から
          ex = this.W * (.25 + ((Math.random() * 3) | 0) * .25) + (Math.random() - .5) * 8; ey = src.hem * (.62 + Math.random() * .4);
        }
        this.ps.push({ x: ex, y: ey, vx: 0, vy: -(40 + Math.random() * 20), age: 0, life: 2.4 + Math.random() * 1.8, s: s * (.22 + Math.random() * .16), seed: e * 40, w: true });
        return;
      }
      this.ps.push({ x: src.cx + Math.cos(a) * src.rx * rr, y: (y0 ?? src.cy + Math.sin(a) * src.ry * rr), vx: 0, vy: -(18 + Math.random() * 30), age: 0, life: 3 + Math.random() * 3.5, s: s * (.6 + Math.random() * .6), seed: Math.random() * 100 });
    }
    setPointer(x, y, on) { const p = this.ptr; if (on && p.on) { p.vx = (x - p.x); p.vy = (y - p.y); } else p.vx = p.vy = 0; p.x = x; p.y = y; p.on = on; }
    step(dt) {
      this.t += dt; const src = this.o.src(); if (!src) return;
      const want = this.max * this.rate;
      let n = 0; while (this.ps.length < want && n++ < 4) this.spawn(src);
      const P = this.ptr, R = Math.max(110, this.W * .16), R2 = R * R;
      for (let i = this.ps.length - 1; i >= 0; i--) {
        const p = this.ps[i]; p.age += dt;
        if (p.age > p.life || p.y < -p.s * 2) { this.ps.splice(i, 1); continue; }
        const sway = (Math.sin(this.t * .9 + p.seed + p.y * .012) * 16 + Math.sin(this.t * .37 + p.seed * 2) * 8) * (p.w ? .7 : 1);
        p.vx += (sway - p.vx) * dt * 1.1; p.vy += (-52 - p.vy) * dt * .5;
        if (P.on) {
          const dx = p.x - P.x, dy = p.y - P.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) || 1, q = 1 - d / R;
            p.vx += (-dy / d * 300 + dx / d * 220) * q * dt * 3; p.vy += (dx / d * 300 + dy / d * 220) * q * dt * 3;
            p.vx += P.vx * q * 2.2; p.vy += P.vy * q * 2.2;
          }
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      P.vx *= .6; P.vy *= .6;
    }
    draw(alpha = 1) {
      const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.W, this.H);
      g.globalCompositeOperation = 'source-over'; const P = this.ptr, R = Math.max(110, this.W * .16);
      for (const p of this.ps) {
        const k = p.age / p.life; const a = p.w ? Math.min(.16 * this.cap, Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k) * .3 * alpha) : Math.min(.05 * this.cap, Math.sin(Math.PI * k) * this.o.alpha * alpha * .8);
        let aa = a;
        if (p.w && this.comp > 0) { // 上ほど薄くなるマスクを、開幕だけ打ち消す
          const f = 1 - p.y / this.H, m = f < .38 ? 1 : f < .52 ? 1 - (f - .38) / .14 * .55 : f < .75 ? .45 - (f - .52) / .23 * .23 : .22 - (f - .75) / .25 * .1;
          aa = Math.min(.34, aa * (1 + (1 / Math.max(.12, m) - 1) * this.comp));
        }
        if (P.on) { const d = Math.hypot(p.x - P.x, p.y - P.y); if (d < R) aa *= .45 + .55 * d / R; }
        if (aa <= .002) continue;
        const s = p.s * (1 + k * (p.w ? 2.4 : 1.8));
        g.globalAlpha = aa; g.drawImage(puff, p.x - s / 2, p.y - s / 2, s, s);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    prewarm(sec) { for (let t = 0; t < sec; t += 1 / 30) this.step(1 / 30); }
  }

  /* ---------- 共通：表示中だけ回すループ ---------- */
  const loops = new Set();
  let raf = 0, last = 0;
  function tick(now) {
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
    for (const l of loops) if (l.visible) l.fn(dt);
    raf = requestAnimationFrame(tick);
  }
  function addLoop(el, fn) {
    const l = { visible: false, fn }; loops.add(l);
    new IntersectionObserver(es => { l.visible = es[0].isIntersecting; }, { rootMargin: '80px' }).observe(el);
    return l;
  }
  function start() { if (!raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start(); });

  /* ============================================================
     FV
     ============================================================ */
  const fv = $('#top'), door = $('#door'), doorIn = $('.door-in', door), bowl = $('#fvBowl');
  const nCv = $('#fvNoren'), sCv = $('#fvSteam'), tags = $$('#fvTags li'), hint = $('#fvHint');
  let cloth = null, steam = null, prog = 0, interacted = false, bowlK = 1;
  const bootT = performance.now();

  // 写真（object-fit:cover）上の位置 → .door-in 内の座標
  function imgPt(fx, fy) {
    const w = doorIn.clientWidth, h = doorIn.clientHeight, s = Math.max(w / 1536, h / 1024);
    const dw = 1536 * s, dh = 1024 * s, ox = (w - dw) * .5, oy = (h - dh) * .6;
    let x = ox + fx * dw, y = oy + fy * dh;
    const cx = w * .5, cy = h * .58; x = cx + (x - cx) * bowlK; y = cy + (y - cy) * bowlK;
    return [x, y, dw * bowlK];
  }

  const LABELS = [{ ch: '緑' }, { ch: '青' }, { ch: '海' }, { ch: '麺', mon: true }];
  try {
    cloth = new Cloth(nCv, { labels: LABELS, inset: .03 / 1.06 + .014, len: .56, lenSp: .5 });
  } catch (e) { door.classList.add('no-gl'); }
  steam = new Steam(sCv, {
    count: 160, size: 120, alpha: .075, emit: [-.62, -.25, .1, .42, .7],
    src: () => { const [x, y, dw] = imgPt(.495, .49); return { cx: x, cy: y, rx: dw * .2, ry: dw * .06, hem: prog < .3 ? doorIn.clientHeight * (innerWidth < 760 ? .5 : .56) : 0 }; }
  });

  fontsReady.then(() => {
    if (!cloth) return;
    if (reduce) { cloth.dye = 1; cloth.drawTexture(); cloth.render(); return; }
    const t0 = performance.now();
    const f = now => { cloth.dye = clamp((now - t0) / 900); cloth.drawTexture(); if (cloth.dye < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });

  // 開幕：竿にかかった瞬間のひと吹き
  if (cloth) {
    cloth.wind = .55;
    if (reduce) { cloth.wind = 0; cloth.open = .12; cloth.settle(300); cloth.render(); }
    else { cloth.settle(40); cloth.gust = 2.2; cloth.render(); }
  }
  if (reduce) { steam.prewarm(4); steam.draw(1.2); }
  else steam.prewarm(2.5);
  setTimeout(() => { $('.chochin')?.classList.add('is-lit'); $('.chochin-glow')?.classList.add('is-lit'); }, reduce ? 0 : 420);

  // 操作
  function toLocal(e) {
    const r = doorIn.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  const noOff = () => nCv.parentElement.offsetLeft; // のれんは扉より少し外までかかる
  function feed(e, on) {
    const [x, y] = toLocal(e);
    if (cloth) cloth.setPointer(x - noOff(), y, on);
    steam.setPointer(x, y, on);
    if (on && !interacted) { interacted = true; setTimeout(() => hint.classList.add('is-off'), 1600); }
  }
  door.addEventListener('pointermove', e => feed(e, true), { passive: true });
  door.addEventListener('pointerleave', () => { cloth?.setPointer(-9999, -9999, false); steam.setPointer(-9999, -9999, false); });
  door.addEventListener('pointerdown', e => {
    feed(e, true);
    if (cloth) cloth.gust = Math.max(cloth.gust, 1.6);
    if (e.pointerType !== 'mouse') {
      clearTimeout(feed.tm);
      feed.tm = setTimeout(() => { cloth?.setPointer(-9999, -9999, false); steam.setPointer(-9999, -9999, false); }, 1100);
    }
  }, { passive: true });

  function placeTags(show) {
    tags.forEach((li, i) => {
      const [x, y] = imgPt(+li.dataset.x, +li.dataset.y);
      const lw = li.offsetWidth, flip = x + lw > doorIn.clientWidth - 8 && x - lw > 8;
      li.classList.toggle('flip', flip);
      li.style.transform = `translate(${x}px,${y}px)` + (flip ? ' translateX(-100%)' : '');
      const on = show > i * .18 + .05;
      li.classList.toggle('on', on);
      li.style.opacity = on ? 1 : 0;
    });
  }

  function fvScroll() {
    const r = fv.getBoundingClientRect();
    prog = clamp(-r.top / Math.max(1, fv.offsetHeight - innerHeight));
    if (cloth) cloth.open = reduce ? .12 + prog * .88 : sstep(0, .5, prog);
    const lift = sstep(.3, .85, prog);
    nCv.style.transform = `translateY(${-lift * 75}%) scale(${1 + lift * .35})`;
    nCv.style.opacity = 1 - sstep(.75, 1, prog);
    bowlK = 1 + sstep(.1, .9, prog) * .16;
    bowl.style.transform = `scale(${bowlK})`;
    steam.rate = 1 + lift * .15;
    placeTags(sstep(.5, .9, prog) * 1.2);
    if (prog > .04) hint.classList.add('is-off');
    if (reduce && cloth) { cloth.settle(60); cloth.render(); }
  }
  addEventListener('scroll', fvScroll, { passive: true });

  if (!reduce) {
    addLoop(fv, dt => {
      if (cloth) {
        cloth.wind = .55 + Math.sin(cloth.t * .23) * .25;
        // 手も突風もないときは布の計算を30fpsに間引く
        const idle = !cloth.ptr.on && cloth.gust < .05 && !reduce;
        cloth.skip = idle ? !cloth.skip : false;
        if (!cloth.skip) { cloth.step(idle ? dt * 2 : dt); cloth.render(1 - prog * .5); }
      }
      // 読み込み直後の数秒は多めに立て、スクロール後半は霞にならないよう抑える
      const boot = clamp(1 - (performance.now() - bootT) / 4000);
      const late = sstep(.3, 1, prog);
      steam.rate = Math.min(1.25 + boot * .55, 1 + boot * .8 + late * .15);
      steam.cap = 1 + boot * 1.6 * (1 - late);
      steam.comp = (.55 + boot * .45) * (1 - sstep(.05, .3, prog));
      steam.step(dt); steam.draw((1.15 + boot * 1.4) * (1 - sstep(.45, 1, prog) * .5));
    });
  }

  /* ---------- 予約前ののれん（営業中） ---------- */
  const endCv = $('#endNoren'); let endCloth = null;
  try {
    endCloth = new Cloth(endCv, { labels: [{ ch: '営', sub: '十七時から' }, { ch: '業', sub: '' }, { ch: '中', sub: '翌一時まで' }], inset: 0, len: .86, lenSp: .86 });
    endCloth.wind = .5; endCloth.settle(60);
    fontsReady.then(() => { endCloth.dye = 1; endCloth.drawTexture(); endCloth.render(); });
    endCloth.render();
    const wrap = endCv.parentElement;
    const fe = (e, on) => { const r = endCv.getBoundingClientRect(); endCloth.setPointer(e.clientX - r.left, e.clientY - r.top, on); };
    wrap.addEventListener('pointermove', e => fe(e, true), { passive: true });
    wrap.addEventListener('pointerleave', () => endCloth.setPointer(-9999, -9999, false));
    wrap.addEventListener('pointerdown', e => { fe(e, true); endCloth.gust = 1.8; if (e.pointerType !== 'mouse') setTimeout(() => endCloth.setPointer(-9999, -9999, false), 1000); }, { passive: true });
    if (!reduce) addLoop(wrap, dt => { endCloth.wind = .45 + Math.sin(endCloth.t * .3) * .2; endCloth.step(dt); endCloth.render(.8); });
  } catch (e) { endCv.style.display = 'none'; }

  /* ---------- 寸胴の湯気 ---------- */
  const potCv = $('#potSteam');
  const pot = new Steam(potCv, { count: 70, size: 150, alpha: .06, src: () => ({ cx: pot.W * .5, cy: pot.H * .62, rx: pot.W * .34, ry: pot.H * .06 }) });
  const potBox = potCv.parentElement;
  potBox.addEventListener('pointermove', e => { const r = potCv.getBoundingClientRect(); pot.setPointer(e.clientX - r.left, e.clientY - r.top, true); }, { passive: true });
  potBox.addEventListener('pointerleave', () => pot.setPointer(-9999, -9999, false));
  pot.prewarm(4);
  if (reduce) pot.draw(); else addLoop(potBox, dt => { pot.step(dt); pot.draw(); });

  /* ---------- 18時間の時計 ---------- */
  const clock = $('#clock'), arc = $('#clockArc'), clockH = $('#clockH'), pts = $$('.clock-pts li', clock);
  function setClock(q) {
    arc.style.strokeDasharray = `${q * 83.333} 100`;
    clockH.textContent = Math.round(q * 18);
    pts.forEach((li, i) => li.classList.toggle('on', q >= i / 3 - .001));
  }
  setClock(1); // 既定は炊き上がった状態。画面に入ったときだけ0時間目から回す
  let clockDone = reduce;
  if (!reduce) {
    const cio = new IntersectionObserver(es => {
      if (!es[0].isIntersecting || clockDone) return; clockDone = true; cio.disconnect();
      const t0 = performance.now();
      const f = now => { const t = clamp((now - t0) / 2600); setClock(1 - Math.pow(1 - t, 2.2)); if (t < 1) requestAnimationFrame(f); };
      setClock(0); setTimeout(() => requestAnimationFrame(f), 250);
    }, { threshold: .55 });
    cio.observe(clock);
  }

  /* ---------- 比較スライダー ---------- */
  const cmp = $('#cmp'), range = $('#cmpRange');
  const setPos = v => cmp.style.setProperty('--pos', v + '%');
  range.addEventListener('input', () => setPos(range.value));
  if (!reduce) {
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return; io.disconnect();
      const t0 = performance.now();
      const f = now => {
        const t = (now - t0) / 1600; if (t >= 1 || range.dataset.touched) { if (!range.dataset.touched) { setPos(50); range.value = 50; } return; }
        const v = 50 + Math.sin(t * Math.PI * 2) * 14 * (1 - t); setPos(v.toFixed(1)); range.value = v; requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, { threshold: .5 });
    io.observe(cmp);
  }
  ['pointerdown', 'keydown', 'input', 'touchstart'].forEach(ev => range.addEventListener(ev, () => { range.dataset.touched = 1; }, { passive: true }));

  /* ---------- 全部のせ ---------- */
  const topFig = $('#topFig');
  $$('#topList button').forEach(b => {
    const on = () => {
      const pin = $(`.pin[data-k="${b.dataset.k}"]`, topFig);
      $$('#topList button').forEach(x => x.classList.toggle('on', x === b));
      $$('.pin', topFig).forEach(x => x.classList.toggle('on', x === pin));
      topFig.style.setProperty('--hx', pin.style.left); topFig.style.setProperty('--hy', pin.style.top);
      topFig.classList.add('is-focus');
    };
    b.addEventListener('mouseenter', on); b.addEventListener('focus', on); b.addEventListener('click', on);
  });
  $('#topList').addEventListener('mouseleave', () => { if (!$('#topList').contains(document.activeElement)) { topFig.classList.remove('is-focus'); $$('.on', topFig).forEach(x => x.classList.remove('on')); $$('#topList button').forEach(x => x.classList.remove('on')); } });

  /* ---------- 麺の硬さ ---------- */
  const kd = $('#katasaD');
  $$('.katasa-btns button').forEach(b => b.addEventListener('click', () => {
    $$('.katasa-btns button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    kd.textContent = b.dataset.d;
  }));

  /* ---------- 予約フォーム（デモ） ---------- */
  const form = $('#form'), msg = $('#formMsg');
  const today = new Date(); const pad = n => String(n).padStart(2, '0'); const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  form.date.min = iso(today);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const miss = [...form.querySelectorAll('[required]')].filter(x => !x.value.trim());
    if (miss.length) { msg.textContent = '未入力の項目があります。日付・時間・人数・お名前・電話番号をご確認ください。'; miss[0].focus(); return; }
    const d = new Date(form.date.value + 'T00:00');
    if (d.getDay() === 0) { msg.textContent = '日曜日は定休日です。別の日をお選びください。'; form.date.focus(); return; }
    const course = form.course.value === 'course';
    if (course && form.num.value === '1名') { msg.textContent = '飲み放題コースは2名さまからです。人数を2名以上にするか「席のみ」をお選びください。'; form.num.focus(); return; }
    if (course && form.date.value <= iso(new Date())) { msg.textContent = '飲み放題コースは前日までのご予約です。明日以降の日付か「席のみ」をお選びください。'; form.date.focus(); return; }
    const seat = { table: 'テーブル席', room: '半個室', counter: 'カウンター席' }[form.seat.value];
    msg.textContent = `デモのため送信はしていません。実際の店なら ${d.getMonth() + 1}月${d.getDate()}日 ${form.time.value}・${form.num.value.replace(/（.*）/, '')}・${seat}${course ? '・飲み放題コース' : ''}で空席を確認し、お店から確定のご連絡をします。`;
  });

  /* ---------- ヘッダー・スマホ下部バー ---------- */
  const hd = $('#hd'), bar = $('#spbar'), rsv = $('#reserve');
  function chrome() {
    hd.classList.toggle('is-solid', scrollY > 40);
    const fvEnd = fv.offsetTop + fv.offsetHeight - innerHeight * .4;
    const rr = rsv.getBoundingClientRect();
    bar.classList.toggle('on', scrollY > fvEnd && rr.top > innerHeight * .6);
  }
  addEventListener('scroll', chrome, { passive: true });

  /* ---------- リサイズ ---------- */
  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (cloth) { cloth.resize(); cloth.settle(30); cloth.render(); }
      if (endCloth) { endCloth.resize(); endCloth.settle(30); endCloth.render(); }
      steam.resize(); pot.resize(); fvScroll();
    }, 150);
  });

  fvScroll(); chrome();
  start();
})();
