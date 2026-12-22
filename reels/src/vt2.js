// deterministic clock: timers, rAF, Date, CSS/WAAPI animations and <video> all advance only via __step(dt)
(() => {
  const OT = window.setTimeout.bind(window), OC = window.clearTimeout.bind(window);
  let now = 0, id = 0; const q = []; let timers = [];
  const OD = Date, D0 = OD.UTC(2026, 11, 22, 11, 0, 0); // 20:00 JST
  performance.now = () => now;
  class VDate extends OD { constructor(...a) { if (a.length === 0) super(D0 + now); else super(...a); } static now() { return D0 + now; } }
  window.Date = VDate;
  window.requestAnimationFrame = cb => { q.push([++id, cb]); return id; };
  window.cancelAnimationFrame = i => { const k = q.findIndex(e => e[0] === i); if (k >= 0) q.splice(k, 1); };
  window.setTimeout = (cb, ms = 0, ...a) => { timers.push({ id: ++id, t: now + (+ms || 0), cb, a }); return id; };
  window.clearTimeout = i => { timers = timers.filter(t => t.id !== i); };
  window.setInterval = (cb, ms = 0, ...a) => { timers.push({ id: ++id, t: now + (+ms || 0), cb, a, iv: Math.max(+ms || 0, 1) }); return id; };
  window.clearInterval = window.clearTimeout;
  // videos
  const VP = HTMLMediaElement.prototype, oPlay = VP.play, oPause = VP.pause;
  VP.play = function () { this.__vp = true; if (this.__vt == null) this.__vt = this.currentTime || 0; if (this.preload === 'none') this.preload = 'auto'; return Promise.resolve(); };
  VP.pause = function () { this.__vp = false; return oPause.call(this); };
  const anims = new Map();
  function sweep(dt) {
    let list = []; try { list = document.getAnimations(); } catch (e) {}
    for (const a of list) {
      if (a.timeline && a.timeline !== document.timeline) continue;
      let st = anims.get(a);
      if (!st) { st = { t: 0, done: false }; anims.set(a, st); try { a.pause(); a.currentTime = 0; } catch (e) {} continue; }
      if (st.done) continue;
      st.t += dt;
      let end = Infinity; try { end = a.effect.getComputedTiming().endTime; } catch (e) {}
      try { if (st.t >= end) { st.done = true; a.finish(); } else a.currentTime = st.t; } catch (e) {}
    }
  }
  window.__step = async dt => {
    now += dt;
    sweep(dt);
    let guard = 0;
    while (guard++ < 50) {
      const due = timers.filter(t => t.t <= now).sort((a, b) => a.t - b.t);
      if (!due.length) break;
      for (const t of due) {
        if (t.iv) t.t += t.iv; else timers = timers.filter(x => x !== t);
        try { typeof t.cb === 'function' && t.cb(...t.a); } catch (e) { console.error(e); }
      }
    }
    const c = q.splice(0);
    for (const [, cb] of c) { try { cb(now); } catch (e) { console.error(e); } }
    sweep(0);
    const ps = [];
    for (const v of document.querySelectorAll('video')) {
      if (v.autoplay && v.__vp === undefined) { v.__vp = true; v.__vt = 0; try { oPause.call(v); } catch (e) {} }
      if (v.__vp) {
        v.__vt += dt / 1000; const d = v.duration;
        if (d && isFinite(d)) { let t = v.__vt; if (t >= d) { if (v.loop) { t = t % d; v.__vt = t; } else { t = d - 0.01; } } try { v.currentTime = t; } catch (e) {} }
      }
      if (v.seeking) ps.push(new Promise(r => { const tm = OT(r, 400); v.addEventListener('seeked', () => { OC(tm); r(); }, { once: true }); }));
    }
    if (ps.length) await Promise.all(ps);
  };
})();
