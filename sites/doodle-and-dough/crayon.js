/* DOODLE & DOUGH — クレヨン描画エンジン
   紙の目（決まった場所のへこみ）にはロウが乗らない、というクレヨンの性質を
   小さな点の集まりで再現する。サイト内の落書き（FV・箱・冷蔵庫）と、
   あらかじめ描いておいた絵（ロゴ・各味の落書き・地図）は、すべてこの同じ描き方。 */
(() => {
  const rng = seed => { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296); };
  // 紙の目：座標で決まる乱数（同じ場所は何度なぞっても同じ深さ）
  const tooth = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* 折れ線に沿ってクレヨンでなぞる
     o: { color, w(太さpx), seed, press(筆圧0-1), grain(紙の目の大きさpx) } */
  function stroke(ctx, pts, o = {}) {
    if (!pts || pts.length < 1) return;
    const w = o.w || 12, press = o.press == null ? 0.75 : o.press, g = o.grain || Math.min(3, Math.max(1.5, w * 0.11));
    const r = rng(o.seed || 7), half = w / 2, step = Math.max(0.8, w * 0.14);
    const n = Math.max(3, Math.round(w * w * 0.05 * (0.5 + press) / (g * g) * 2.6));
    ctx.save(); ctx.fillStyle = o.color || '#2B1A14';
    const dab = (cx, cy) => {
      for (let k = 0; k < n; k++) {
        const a = r() * 6.2832, d = half * Math.sqrt(r());
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        const t = tooth(x / g, y / g);
        if (t > press * (1.05 - 0.45 * (d / half))) continue;   // へこみ・ふちは乗りにくい
        ctx.globalAlpha = 0.35 + 0.6 * r() * press;
        const s = g * (0.7 + r() * 0.7);
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    };
    if (pts.length === 1) { dab(pts[0][0], pts[0][1]); ctx.restore(); return; }
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, Math.ceil(len / step));
      for (let j = 0; j < m; j++) { const t = j / m; dab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); }
    }
    ctx.restore();
  }

  // 手のふるえ：折れ線を細かく分けて、ゆっくりした揺れを足す
  function wobble(pts, amp = 3, seed = 3, seg = 14) {
    const r = rng(seed), out = [];
    let ox = (r() - .5) * amp, oy = (r() - .5) * amp;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const m = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / seg));
      for (let j = 0; j < m; j++) {
        ox += (r() - .5) * amp * 0.9 - ox * 0.18; oy += (r() - .5) * amp * 0.9 - oy * 0.18;
        const t = j / m; out.push([x0 + (x1 - x0) * t + ox, y0 + (y1 - y0) * t + oy]);
      }
    }
    const l = pts[pts.length - 1]; out.push([l[0] + ox, l[1] + oy]);
    return out;
  }
  function ellipse(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = Math.PI * 2, n = 48) {
    const c = Math.cos(rot), s = Math.sin(rot), out = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
    return out;
  }
  // ぐしゃぐしゃ塗り：行ったり来たりの1本線
  function hatch(x, y, w, h, angle = -0.5, gap = 14, seed = 5) {
    const r = rng(seed), c = Math.cos(angle), s = Math.sin(angle), cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2, out = [];
    let flip = false;
    for (let v = -R; v <= R; v += gap * (0.75 + r() * 0.5)) {
      const a = -R * (0.92 + r() * 0.12), b = R * (0.92 + r() * 0.12);
      const p = u => [cx + u * c - v * s, cy + u * s + v * c];
      out.push(flip ? p(b) : p(a), flip ? p(a) : p(b)); flip = !flip;
    }
    return out;
  }
  const path = (ctx, loops) => { ctx.beginPath(); loops.forEach(l => { l.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }); };

  /* 指・マウスで描けるキャンバスにする。戻り値: { clear(), isEmpty(), setColor(c), destroy() } */
  function pad(canvas, o = {}) {
    const ctx = canvas.getContext('2d');
    let color = o.color || '#FF6FA5', w = o.w || 10, last = null, seed = 1, dirty = false, id = null;
    const pos = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * canvas.width / b.width, (e.clientY - b.top) * canvas.height / b.height]; };
    const down = e => { if (e.button) return; id = e.pointerId; canvas.setPointerCapture && canvas.setPointerCapture(id); last = pos(e); stroke(ctx, [last], { color, w, press: .9, seed: seed++ }); dirty = true; o.onDraw && o.onDraw(); e.preventDefault(); };
    const move = e => { if (e.pointerId !== id || !last) return; const p = pos(e); stroke(ctx, [last, p], { color, w, press: .9, seed: seed++ }); last = p; e.preventDefault(); };
    const up = e => { if (e.pointerId === id) { last = null; id = null; o.onEnd && o.onEnd(); } };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.style.touchAction = 'none';
    return {
      clear() { ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = false; },
      isEmpty: () => !dirty, setColor(c) { color = c; }, setWidth(v) { w = v; },
      mark() { dirty = true; }
    };
  }

  window.Crayon = { rng, stroke, wobble, ellipse, hatch, path, pad };
})();
